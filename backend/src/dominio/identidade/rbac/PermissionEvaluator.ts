export type EfeitoExcecao = "ALLOW" | "DENY";

export interface ExcecaoPermissaoEntrada {
  telaSlug: string;
  acao: string;
  efeito: EfeitoExcecao;
}

export interface ContextoAvaliacaoPermissao {
  roleSlug: string | null;
  permissoesPerfil: Set<string>; // formato "telaSlug:acao"
  excecoesUsuario: ExcecaoPermissaoEntrada[];
}

/**
 * Motor puro de avaliação RBAC + PBAC (Zero Trust).
 * Precedência estrita:
 * 1. Super Admin -> acesso integral (exceto travas de auto-bloqueio tratadas no service).
 * 2. Exceção individual DENY -> nega mesmo que o perfil permita.
 * 3. Exceção individual ALLOW -> concede mesmo que o perfil não tenha.
 * 4. Permissão herdada do Perfil (admin_role_permissions).
 */
export class PermissionEvaluator {
  public static chave(telaSlug: string, acao: string): string {
    return `${telaSlug.toLowerCase().trim()}:${acao.toLowerCase().trim()}`;
  }

  public avaliar(ctx: ContextoAvaliacaoPermissao, telaSlug: string, acao: string): boolean {
    if (ctx.roleSlug === "super_admin") {
      return true;
    }

    const telaNorm = telaSlug.toLowerCase().trim();
    const acaoNorm = acao.toLowerCase().trim();

    const excecao = ctx.excecoesUsuario.find(
      (e) => e.telaSlug.toLowerCase().trim() === telaNorm && e.acao.toLowerCase().trim() === acaoNorm
    );

    if (excecao) {
      return excecao.efeito === "ALLOW";
    }

    return ctx.permissoesPerfil.has(PermissionEvaluator.chave(telaNorm, acaoNorm));
  }

  public resolverMapaEfetivo(
    ctx: ContextoAvaliacaoPermissao,
    todasChavesSistema: string[]
  ): Record<string, string[]> {
    const mapa: Record<string, Set<string>> = {};

    const adicionar = (tela: string, acao: string) => {
      if (!mapa[tela]) mapa[tela] = new Set<string>();
      mapa[tela].add(acao);
    };

    if (ctx.roleSlug === "super_admin") {
      for (const chave of todasChavesSistema) {
        const [tela, acao] = chave.split(":");
        if (tela && acao) adicionar(tela, acao);
      }
    } else {
      for (const chave of ctx.permissoesPerfil) {
        const [tela, acao] = chave.split(":");
        if (tela && acao) adicionar(tela, acao);
      }
      for (const exc of ctx.excecoesUsuario) {
        const tela = exc.telaSlug.toLowerCase().trim();
        const acao = exc.acao.toLowerCase().trim();
        if (exc.efeito === "ALLOW") {
          adicionar(tela, acao);
        } else if (exc.efeito === "DENY" && mapa[tela]) {
          mapa[tela].delete(acao);
        }
      }
    }

    const resultado: Record<string, string[]> = {};
    for (const [tela, setAcoes] of Object.entries(mapa)) {
      if (setAcoes.size > 0) {
        resultado[tela] = Array.from(setAcoes).sort();
      }
    }
    return resultado;
  }
}

export const permissionEvaluator = new PermissionEvaluator();
