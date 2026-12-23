import { bancoDeDados } from "../../infraestrutura/banco-de-dados/conexao";
import {
  ContextoAvaliacaoPermissao,
  EfeitoExcecao,
  PermissionEvaluator,
  permissionEvaluator,
} from "../../dominio/identidade/rbac/PermissionEvaluator";

interface EntradaCachePermissao {
  ctx: ContextoAvaliacaoPermissao;
  mapaEfetivo: Record<string, string[]>;
  exige2fa: boolean;
  roleNome: string;
  expiraEmMs: number;
}

const CACHE_PERMISSOES = new Map<number, EntradaCachePermissao>();
const TTL_CACHE_MS = 60 * 1000; // 60s com invalidação imediata em alterações

/**
 * Serviço de Gestão Completa RBAC + PBAC (CRUD de Perfis, Telas, Matriz, Usuários e Exceções)
 * com trava transacional anti auto-bloqueio do último Super Admin.
 */
export class RbacAdminService {
  public invalidarCache(usuarioId?: number) {
    if (usuarioId) {
      CACHE_PERMISSOES.delete(usuarioId);
    } else {
      CACHE_PERMISSOES.clear();
    }
  }

  public async resolverPermissoesUsuario(usuarioId: number): Promise<EntradaCachePermissao> {
    const cached = CACHE_PERMISSOES.get(usuarioId);
    if (cached && cached.expiraEmMs > Date.now()) {
      return cached;
    }

    const usuario = await bancoDeDados.usuario.findUnique({
      where: { id: usuarioId },
      include: {
        role: {
          include: {
            permissoes: {
              include: {
                screen: { select: { slug: true, ativo: true } },
                permission: { select: { acao: true } },
              },
            },
          },
        },
        excecoesPermissao: {
          include: {
            screen: { select: { slug: true } },
            permission: { select: { acao: true } },
          },
        },
      },
    });

    if (!usuario) {
      return {
        ctx: { roleSlug: null, permissoesPerfil: new Set(), excecoesUsuario: [] },
        mapaEfetivo: {},
        exige2fa: false,
        roleNome: "Sem Perfil",
        expiraEmMs: Date.now() + 5000,
      };
    }

    // Compatibilidade com usuários legados sem roleId (perfil === 'admin')
    const roleSlug =
      usuario.role?.slug ||
      (usuario.perfil === "admin" || usuario.perfil === "super_admin" ? "super_admin" : usuario.perfil || null);

    const permissoesPerfil = new Set<string>();
    if (usuario.role) {
      for (const rp of usuario.role.permissoes) {
        if (rp.screen?.ativo) {
          permissoesPerfil.add(PermissionEvaluator.chave(rp.screen.slug, rp.permission.acao));
        }
      }
    }

    const excecoesUsuario = usuario.excecoesPermissao.map((e) => ({
      telaSlug: e.screen.slug,
      acao: e.permission.acao,
      efeito: (e.efeito === "DENY" ? "DENY" : "ALLOW") as EfeitoExcecao,
    }));

    const ctx: ContextoAvaliacaoPermissao = {
      roleSlug,
      permissoesPerfil,
      excecoesUsuario,
    };

    const todasTelas = await bancoDeDados.adminScreen.findMany({ where: { ativo: true }, select: { slug: true } });
    const todasAcoes = await bancoDeDados.adminPermission.findMany({ select: { acao: true } });
    const todasChaves: string[] = [];
    for (const t of todasTelas) {
      for (const a of todasAcoes) {
        todasChaves.push(PermissionEvaluator.chave(t.slug, a.acao));
      }
    }

    const mapaEfetivo = permissionEvaluator.resolverMapaEfetivo(ctx, todasChaves);

    const entrada: EntradaCachePermissao = {
      ctx,
      mapaEfetivo,
      exige2fa: Boolean(usuario.role?.exige2fa),
      roleNome: usuario.role?.nome || (roleSlug === "super_admin" ? "Super Admin" : usuario.perfil || "Usuário"),
      expiraEmMs: Date.now() + TTL_CACHE_MS,
    };

    CACHE_PERMISSOES.set(usuarioId, entrada);
    return entrada;
  }

  public async usuarioTemPermissao(usuarioId: number, telaSlug: string, acao: string): Promise<boolean> {
    const entrada = await this.resolverPermissoesUsuario(usuarioId);
    return permissionEvaluator.avaliar(entrada.ctx, telaSlug, acao);
  }

  public async listarCatalogoCompleto() {
    const [roles, screens, permissions] = await Promise.all([
      bancoDeDados.adminRole.findMany({
        orderBy: [{ sistemaProtegido: "desc" }, { id: "asc" }],
        include: {
          _count: { select: { usuarios: true, permissoes: true } },
          permissoes: {
            select: { screenId: true, permissionId: true },
          },
        },
      }),
      bancoDeDados.adminScreen.findMany({
        orderBy: [{ ordem: "asc" }, { id: "asc" }],
      }),
      bancoDeDados.adminPermission.findMany({
        orderBy: { id: "asc" },
      }),
    ]);

    return { roles, screens, permissions };
  }

  public async criarPerfil(dados: {
    nome: string;
    slug?: string;
    descricao?: string;
    exige2fa?: boolean;
    duplicarDeRoleId?: number;
  }) {
    const slug = (dados.slug || dados.nome)
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/[^a-z0-9]+/g, "_")
      .replace(/^_|_$/g, "")
      .slice(0, 60);

    if (!slug) throw new Error("Nome de perfil inválido.");

    const role = await bancoDeDados.adminRole.create({
      data: {
        slug,
        nome: dados.nome.trim(),
        descricao: dados.descricao?.trim() || null,
        exige2fa: Boolean(dados.exige2fa),
        sistemaProtegido: false,
        ativo: true,
      },
    });

    if (dados.duplicarDeRoleId) {
      const origem = await bancoDeDados.adminRolePermission.findMany({
        where: { roleId: dados.duplicarDeRoleId },
        select: { screenId: true, permissionId: true },
      });
      if (origem.length > 0) {
        await bancoDeDados.adminRolePermission.createMany({
          data: origem.map((o) => ({ roleId: role.id, screenId: o.screenId, permissionId: o.permissionId })),
          skipDuplicates: true,
        });
      }
    }

    this.invalidarCache();
    return role;
  }

  public async atualizarPerfil(
    roleId: number,
    dados: { nome?: string; descricao?: string | null; exige2fa?: boolean; ativo?: boolean }
  ) {
    const role = await bancoDeDados.adminRole.findUnique({ where: { id: roleId } });
    if (!role) throw new Error("Perfil não encontrado.");

    if (role.slug === "super_admin" && dados.ativo === false) {
      throw new Error("O perfil Super Admin não pode ser desativado (proteção anti auto-bloqueio).");
    }

    const atualizado = await bancoDeDados.adminRole.update({
      where: { id: roleId },
      data: {
        nome: dados.nome !== undefined ? dados.nome.trim() : role.nome,
        descricao: dados.descricao !== undefined ? dados.descricao : role.descricao,
        exige2fa: dados.exige2fa !== undefined ? Boolean(dados.exige2fa) : role.exige2fa,
        ativo: dados.ativo !== undefined ? Boolean(dados.ativo) : role.ativo,
      },
    });

    this.invalidarCache();
    return atualizado;
  }

  public async excluirPerfil(roleId: number) {
    const role = await bancoDeDados.adminRole.findUnique({
      where: { id: roleId },
      include: { _count: { select: { usuarios: true } } },
    });
    if (!role) throw new Error("Perfil não encontrado.");
    if (role.sistemaProtegido || role.slug === "super_admin") {
      throw new Error("Perfis protegidos do sistema não podem ser excluídos.");
    }
    if (role._count.usuarios > 0) {
      throw new Error(
        `Existem ${role._count.usuarios} usuário(s) vinculados a este perfil. Reatribua-os antes de excluir.`
      );
    }

    await bancoDeDados.adminRole.delete({ where: { id: roleId } });
    this.invalidarCache();
    return role;
  }

  public async salvarMatrizPerfil(
    roleId: number,
    pares: Array<{ screenId: number; permissionId: number }>
  ) {
    const role = await bancoDeDados.adminRole.findUnique({ where: { id: roleId } });
    if (!role) throw new Error("Perfil não encontrado.");

    // Proteção anti auto-bloqueio: Super Admin sempre mantém todas as permissões de perfis-permissoes
    if (role.slug === "super_admin") {
      const telaRbac = await bancoDeDados.adminScreen.findUnique({ where: { slug: "perfis-permissoes" } });
      const acoes = await bancoDeDados.adminPermission.findMany({ select: { id: true } });
      if (telaRbac) {
        const setPares = new Set(pares.map((p) => `${p.screenId}:${p.permissionId}`));
        for (const a of acoes) {
          if (!setPares.has(`${telaRbac.id}:${a.id}`)) {
            pares.push({ screenId: telaRbac.id, permissionId: a.id });
          }
        }
      }
    }

    await bancoDeDados.$transaction(async (tx) => {
      await tx.adminRolePermission.deleteMany({ where: { roleId } });
      if (pares.length > 0) {
        await tx.adminRolePermission.createMany({
          data: pares.map((p) => ({ roleId, screenId: p.screenId, permissionId: p.permissionId })),
          skipDuplicates: true,
        });
      }
    });

    this.invalidarCache();
    return { totalPermissoes: pares.length };
  }

  public async validarNaoRemoveUltimoSuperAdmin(usuarioAlvoId: number, novoRoleId?: number | null, novoAtivo?: boolean) {
    const usuario = await bancoDeDados.usuario.findUnique({
      where: { id: usuarioAlvoId },
      include: { role: true },
    });
    if (!usuario) return;

    const ehSuperAdminAtual = usuario.role?.slug === "super_admin" || (!usuario.roleId && usuario.perfil === "admin");
    if (!ehSuperAdminAtual) return;

    const perdendoSuperAdmin =
      novoAtivo === false ||
      (novoRoleId !== undefined && novoRoleId !== usuario.roleId);

    if (!perdendoSuperAdmin) return;

    const superAdminRole = await bancoDeDados.adminRole.findUnique({ where: { slug: "super_admin" } });
    if (!superAdminRole) return;

    const outrosSuperAdmins = await bancoDeDados.usuario.count({
      where: {
        id: { not: usuarioAlvoId },
        ativo: true,
        roleId: superAdminRole.id,
      },
    });

    if (outrosSuperAdmins === 0) {
      throw new Error(
        "Operação bloqueada: não é permitido remover ou desativar o último Super Admin ativo do sistema."
      );
    }
  }

  public async salvarExcecaoUsuario(dados: {
    usuarioId: number;
    screenId: number;
    permissionId: number;
    efeito: EfeitoExcecao;
    motivo?: string;
    concedidoPorId: number;
  }) {
    const res = await bancoDeDados.adminUserPermission.upsert({
      where: {
        usuarioId_screenId_permissionId: {
          usuarioId: dados.usuarioId,
          screenId: dados.screenId,
          permissionId: dados.permissionId,
        },
      },
      update: {
        efeito: dados.efeito,
        motivo: dados.motivo?.trim() || null,
        concedidoPorId: dados.concedidoPorId,
      },
      create: {
        usuarioId: dados.usuarioId,
        screenId: dados.screenId,
        permissionId: dados.permissionId,
        efeito: dados.efeito,
        motivo: dados.motivo?.trim() || null,
        concedidoPorId: dados.concedidoPorId,
      },
    });
    this.invalidarCache(dados.usuarioId);
    return res;
  }

  public async removerExcecaoUsuario(id: number) {
    const existente = await bancoDeDados.adminUserPermission.findUnique({ where: { id } });
    if (!existente) throw new Error("Exceção não encontrada.");
    await bancoDeDados.adminUserPermission.delete({ where: { id } });
    this.invalidarCache(existente.usuarioId);
    return existente;
  }
}

export const rbacAdminService = new RbacAdminService();
