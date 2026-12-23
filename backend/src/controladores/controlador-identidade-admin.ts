import { Request, Response } from "express";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import crypto from "crypto";
import { bancoDeDados } from "../infraestrutura/banco-de-dados/conexao";
import { segredoJWT, duracaoToken, duracaoTokenAtualizacao } from "../configuracoes/ambiente";
import { RequisicaoComUsuario } from "../intermediarios/autenticacao";
import { twoFactorAuthService } from "../servicos/identidade/TwoFactorAuthService";
import { socialAuthService } from "../servicos/identidade/SocialAuthService";
import { rbacAdminService } from "../servicos/identidade/RbacAdminService";
import { passwordRecoveryDecoyService } from "../servicos/identidade/PasswordRecoveryDecoyService";
import { servicoAuditoria } from "../servicos/servico-auditoria";
import { analisarUserAgent, obterIpRequisicao, validarSenhaForte } from "../utilitarios/seguranca-acesso";
import type { ProvedorOAuth } from "../dominio/identidade/interfaces/OAuthProviderInterface";

const COOKIE_TRUSTED_DEVICE = "intervia_trusted_device";

function extrairCookie(req: Request, nome: string): string | undefined {
  const header = req.headers.cookie;
  if (!header) return undefined;
  for (const parte of header.split(";")) {
    const [k, ...v] = parte.trim().split("=");
    if (k === nome) return decodeURIComponent(v.join("="));
  }
  return undefined;
}

export async function emitirSessaoCompletaAdmin(
  usuario: { id: number; nome: string; email: string; perfil: string; roleId?: number | null },
  metodoAuth: "SENHA" | "GOOGLE" | "FACEBOOK",
  requisicao: Request,
  resposta: Response
) {
  const ip = obterIpRequisicao(requisicao);
  const userAgent = requisicao.headers["user-agent"] || "Desconhecido";
  const { dispositivo, navegador, sistemaOperacional } = analisarUserAgent(userAgent);
  const sessionId = crypto.randomUUID ? crypto.randomUUID() : crypto.randomBytes(16).toString("hex");
  const expiraEm = new Date(Date.now() + 24 * 60 * 60 * 1000);

  await bancoDeDados.usuarioSessao.create({
    data: {
      id: sessionId,
      usuarioId: usuario.id,
      ip,
      userAgent: userAgent.substring(0, 255),
      dispositivo,
      navegador,
      sistemaOperacional,
      expiraEm,
      ultimoAcesso: new Date(),
      revogado: false,
    },
  });

  await bancoDeDados.usuario.update({
    where: { id: usuario.id },
    data: {
      tentativasLogin: 0,
      bloqueadoAte: null,
      ultimoLogin: new Date(),
      ultimoIp: ip,
    },
  });

  const permInfo = await rbacAdminService.resolverPermissoesUsuario(usuario.id);
  const roleSlugEfetivo = permInfo.ctx.roleSlug || usuario.perfil || "usuario";

  const payload = {
    id: usuario.id,
    email: usuario.email,
    nome: usuario.nome,
    perfil: roleSlugEfetivo,
    sessionId,
  };

  const token = jwt.sign(payload, segredoJWT, { expiresIn: duracaoToken as any });
  const tokenAtualizacao = jwt.sign(
    { id: usuario.id, sessionId, tipo: "refresh" },
    segredoJWT,
    { expiresIn: duracaoTokenAtualizacao as any }
  );

  const isProd = process.env.NODE_ENV === "production";
  resposta.cookie("admin_token", token, {
    httpOnly: true,
    secure: isProd,
    sameSite: "lax",
    maxAge: 24 * 60 * 60 * 1000,
    path: "/",
  });

  await servicoAuditoria.registrar({
    usuarioId: usuario.id,
    usuarioNome: usuario.nome,
    usuarioEmail: usuario.email,
    roleSlug: roleSlugEfetivo,
    acao: "LOGIN_SUCESSO",
    metodoAuth,
    modulo: "AUTH",
    descricao: `Login via ${metodoAuth} concluído (${dispositivo} • ${navegador}/${sistemaOperacional}).`,
    ip,
    userAgent,
  });

  return {
    token,
    tokenAtualizacao,
    usuario: {
      id: usuario.id,
      nome: usuario.nome,
      email: usuario.email,
      perfil: roleSlugEfetivo,
      roleNome: permInfo.roleNome,
      permissoes: permInfo.mapaEfetivo,
    },
  };
}

export const controladorIdentidadeAdmin = {
  // =========================================================================
  // 1. STATUS DE PROVEDORES SOCIAIS (Público para a tela de login /admin)
  // =========================================================================
  async statusProvedores(_req: Request, res: Response): Promise<void> {
    res.json({ sucesso: true, dados: socialAuthService.statusProvedores() });
  },

  // =========================================================================
  // 2. RECUPERAÇÃO DE SENHA ANTI-ENUMERAÇÃO (E-mail Mascarado + Iscas)
  // =========================================================================
  async iniciarRecuperacaoMascarada(req: Request, res: Response): Promise<void> {
    const { identificador, website } = req.body || {};
    // Honeypot silencioso contra bots
    if (website) {
      res.status(400).json({ sucesso: false, erro: { codigo: "REQUISICAO_INVALIDA", mensagem: "Requisição rejeitada." } });
      return;
    }

    if (!identificador || String(identificador).trim().length < 3) {
      res.status(400).json({
        sucesso: false,
        erro: { codigo: "IDENTIFICADOR_OBRIGATORIO", mensagem: "Informe seu e-mail ou nome de usuário." },
      });
      return;
    }

    const ip = obterIpRequisicao(req);
    const resultado = await passwordRecoveryDecoyService.iniciarDesafio(String(identificador), ip);
    res.json({ sucesso: true, dados: resultado });
  },

  async confirmarRecuperacaoMascarada(req: Request, res: Response): Promise<void> {
    const { challengeId, opcaoId } = req.body || {};
    if (!challengeId || !opcaoId) {
      res.status(400).json({
        sucesso: false,
        erro: { codigo: "DADOS_INCOMPLETOS", mensagem: "Selecione uma das alternativas de e-mail para continuar." },
      });
      return;
    }

    try {
      const ip = obterIpRequisicao(req);
      const resultado = await passwordRecoveryDecoyService.confirmarOpcaoEEnviar(
        String(challengeId),
        String(opcaoId),
        ip,
        req.headers["user-agent"]
      );
      res.json({ sucesso: true, dados: resultado });
    } catch (err: any) {
      res.status(400).json({
        sucesso: false,
        erro: { codigo: "DESAFIO_INVALIDO", mensagem: err?.message || "Desafio inválido ou expirado." },
      });
    }
  },

  // =========================================================================
  // 3. VERIFICAÇÃO DE 2FA NO LOGIN (TOTP 6 dígitos ou Backup Code)
  // =========================================================================
  async verificarMfaLogin(req: Request, res: Response): Promise<void> {
    const body = req.body || {};
    const mfaChallengeToken = body.mfaChallengeToken || body.desafioMfaToken;
    const codigo = body.codigo;
    const lembrarDispositivo = body.lembrarDispositivo;
    if (!mfaChallengeToken || !codigo) {
      res.status(400).json({
        sucesso: false,
        erro: { codigo: "DADOS_INCOMPLETOS", mensagem: "Informe o código de verificação de 6 dígitos." },
      });
      return;
    }

    const desafio = twoFactorAuthService.obterDesafioMfa(String(mfaChallengeToken));
    if (!desafio) {
      res.status(401).json({
        sucesso: false,
        erro: { codigo: "DESAFIO_MFA_EXPIRADO", mensagem: "Tempo de verificação 2FA expirado. Faça login novamente." },
      });
      return;
    }

    const validacao = await twoFactorAuthService.validarCodigoLogin(desafio.usuarioId, String(codigo));
    const ip = obterIpRequisicao(req);
    const ua = req.headers["user-agent"] || "Desconhecido";

    if (!validacao.valido) {
      const tentativa = twoFactorAuthService.registrarTentativaFalhaDesafio(desafio.token);
      await servicoAuditoria.registrar({
        usuarioId: desafio.usuarioId,
        acao: "MFA_FALHA",
        modulo: "MFA",
        descricao: `Código 2FA inválido (${validacao.motivo}). Restantes: ${tentativa.restantes}.`,
        ip,
        userAgent: ua,
      });

      res.status(401).json({
        sucesso: false,
        erro: {
          codigo: tentativa.bloqueado ? "DESAFIO_MFA_BLOQUEADO" : "CODIGO_2FA_INVALIDO",
          mensagem: tentativa.bloqueado
            ? "Limite de 3 tentativas atingido. Refaça o login para gerar novo desafio."
            : validacao.motivo === "CODIGO_JA_UTILIZADO_REPLAY"
            ? "Este código já foi utilizado. Aguarde o próximo código de 30 segundos."
            : `Código 2FA incorreto. Restam ${tentativa.restantes} tentativa(s).`,
        },
      });
      return;
    }

    twoFactorAuthService.consumirDesafioMfa(desafio.token);

    const usuario = await bancoDeDados.usuario.findUnique({ where: { id: desafio.usuarioId } });
    if (!usuario || !usuario.ativo) {
      res.status(403).json({
        sucesso: false,
        erro: { codigo: "USUARIO_INATIVO", mensagem: "Conta administrativa inativa." },
      });
      return;
    }

    if (lembrarDispositivo) {
      const { dispositivo, navegador, sistemaOperacional } = analisarUserAgent(ua);
      const { tokenCookie, expiraEm } = await twoFactorAuthService.criarDispositivoConfiavel(
        usuario.id,
        `${navegador} (${sistemaOperacional} • ${dispositivo})`,
        ua,
        ip
      );
      const isProd = process.env.NODE_ENV === "production";
      res.cookie(COOKIE_TRUSTED_DEVICE, tokenCookie, {
        httpOnly: true,
        secure: isProd,
        sameSite: "strict",
        expires: expiraEm,
        path: "/",
      });
    }

    const dadosSessao = await emitirSessaoCompletaAdmin(usuario, desafio.metodoAuth, req, res);
    res.json({ sucesso: true, dados: { ...dadosSessao, tipoMfaUsado: validacao.tipoUsado } });
  },

  // =========================================================================
  // 4. LOGIN SOCIAL OAUTH 2.0 (Google PKCE & Facebook)
  // =========================================================================
  async iniciarOAuthLogin(req: Request, res: Response): Promise<void> {
    const provedor = String(req.params.provedor || "").toLowerCase() as ProvedorOAuth;
    if (provedor !== "google" && provedor !== "facebook") {
      res.status(400).json({ sucesso: false, erro: { codigo: "PROVEDOR_INVALIDO", mensagem: "Provedor OAuth inválido." } });
      return;
    }

    try {
      const { urlAutorizacao } = socialAuthService.iniciarFluxo(provedor, "LOGIN");
      res.redirect(urlAutorizacao);
    } catch (err: any) {
      const baseFrontend = (process.env.URL_FRONTEND || "https://intervia.net.br").replace(/\/+$/, "");
      res.redirect(`${baseFrontend}/admin?oauth_erro=${encodeURIComponent(err?.message || "Erro OAuth")}`);
    }
  },

  async iniciarOAuthVinculo(req: RequisicaoComUsuario, res: Response): Promise<void> {
    const provedor = String(req.params.provedor || "").toLowerCase() as ProvedorOAuth;
    if ((provedor !== "google" && provedor !== "facebook") || !req.usuarioId) {
      res.status(400).json({ sucesso: false, erro: { codigo: "PROVEDOR_INVALIDO", mensagem: "Provedor inválido." } });
      return;
    }

    try {
      const { urlAutorizacao } = socialAuthService.iniciarFluxo(provedor, "VINCULAR", req.usuarioId);
      res.json({ sucesso: true, dados: { urlAutorizacao } });
    } catch (err: any) {
      res.status(400).json({ sucesso: false, erro: { codigo: "OAUTH_NAO_CONFIGURADO", mensagem: err?.message } });
    }
  },

  async callbackOAuth(req: Request, res: Response): Promise<void> {
    const provedor = String(req.params.provedor || "").toLowerCase() as ProvedorOAuth;
    const code = String(req.query.code || "");
    const state = String(req.query.state || "");
    const erroProvedor = String(req.query.error || "");
    const baseFrontend = (process.env.URL_FRONTEND || "https://intervia.net.br").replace(/\/+$/, "");

    if (erroProvedor || !code || !state) {
      res.redirect(
        `${baseFrontend}/admin?oauth_erro=${encodeURIComponent(erroProvedor || "Autenticação social cancelada.")}`
      );
      return;
    }

    try {
      const resultado = await socialAuthService.processarCallback(provedor, code, state);
      const ip = obterIpRequisicao(req);
      const ua = req.headers["user-agent"];

      if (resultado.modo === "VINCULAR") {
        await servicoAuditoria.registrar({
          usuarioId: resultado.usuarioId,
          acao: "OAUTH_VINCULADO",
          modulo: "OAUTH",
          descricao: `Conta ${provedor.toUpperCase()} (${resultado.perfilFederado.email}) vinculada ao perfil.`,
          ip,
          userAgent: ua,
        });
        res.redirect(`${baseFrontend}/admin/perfil?oauth_vinculado=${provedor}`);
        return;
      }

      res.redirect(`${baseFrontend}/admin?oauth_code=${encodeURIComponent(resultado.oauthCode || "")}`);
    } catch (err: any) {
      await servicoAuditoria.registrar({
        acao: "OAUTH_LOGIN_NEGADO",
        modulo: "OAUTH",
        descricao: `Falha no callback ${provedor.toUpperCase()}: ${err?.message || "Erro desconhecido"}`,
        ip: obterIpRequisicao(req),
        userAgent: req.headers["user-agent"],
      });
      res.redirect(`${baseFrontend}/admin?oauth_erro=${encodeURIComponent(err?.message || "Acesso negado.")}`);
    }
  },

  async trocarCodigoOAuth(req: Request, res: Response): Promise<void> {
    const body = req.body || {};
    const oauthCode = body.oauthCode || body.codigo || body.code;
    if (!oauthCode) {
      res.status(400).json({ sucesso: false, erro: { codigo: "CODIGO_AUSENTE", mensagem: "Código OAuth ausente." } });
      return;
    }

    const troca = socialAuthService.consumirCodigoTroca(String(oauthCode));
    if (!troca) {
      res.status(401).json({
        sucesso: false,
        erro: { codigo: "CODIGO_EXPIRADO", mensagem: "Código de autenticação social expirado. Tente novamente." },
      });
      return;
    }

    const usuario = await bancoDeDados.usuario.findUnique({ where: { id: troca.usuarioId } });
    if (!usuario || !usuario.ativo) {
      res.status(403).json({ sucesso: false, erro: { codigo: "USUARIO_INATIVO", mensagem: "Conta inativa." } });
      return;
    }

    const metodo = troca.provedor === "google" ? "GOOGLE" : "FACEBOOK";
    const statusMfa = await twoFactorAuthService.obterStatusMfaUsuario(usuario.id);
    const cookieTrusted = extrairCookie(req, COOKIE_TRUSTED_DEVICE);
    const dispositivoConfiavel = statusMfa.ativo
      ? await twoFactorAuthService.validarDispositivoConfiavel(usuario.id, cookieTrusted, req.headers["user-agent"] || "")
      : false;

    // Defense in Depth: mesmo com Login Social, exige 2FA se ativo e sem dispositivo confiável
    if (statusMfa.ativo && !dispositivoConfiavel) {
      const mfaChallengeToken = twoFactorAuthService.criarDesafioMfa(usuario.id, metodo, "VERIFICAR_2FA");
      res.json({
        sucesso: true,
        dados: {
          requer2fa: true,
          mfaChallengeToken,
          desafioMfaToken: mfaChallengeToken,
          metodoAuth: metodo,
          emailMascarado: passwordRecoveryDecoyService.mascararEmail(usuario.email),
        },
      });
      return;
    }

    const dadosSessao = await emitirSessaoCompletaAdmin(usuario, metodo, req, res);
    res.json({ sucesso: true, dados: dadosSessao });
  },

  // =========================================================================
  // 5. GESTÃO DE 2FA & CONTAS VINCULADAS NO PERFIL DO USUÁRIO LOGADO
  // =========================================================================
  async obterSegurancaPerfil(req: RequisicaoComUsuario, res: Response): Promise<void> {
    if (!req.usuarioId) {
      res.status(401).json({ sucesso: false, erro: { codigo: "NAO_AUTENTICADO", mensagem: "Não autenticado." } });
      return;
    }

    const [mfa, vinculos, permInfo] = await Promise.all([
      twoFactorAuthService.obterStatusMfaUsuario(req.usuarioId),
      socialAuthService.listarVinculosUsuario(req.usuarioId),
      rbacAdminService.resolverPermissoesUsuario(req.usuarioId),
    ]);

    res.json({
      sucesso: true,
      dados: {
        mfa,
        vinculos,
        mfaAtivo: mfa.ativo,
        ativadoEm: mfa.ativadoEm,
        ultimoUsoEm: mfa.dispositivosConfiaveis[0]?.ultimoUsoEm ?? null,
        exige2faPorPerfil: permInfo.exige2fa,
        exige2faPeloPerfil: permInfo.exige2fa,
        codigosBackupRestantes: mfa.backupCodesRestantes,
        dispositivosConfiaveis: mfa.dispositivosConfiaveis,
        identidadesSociais: vinculos,
        provedoresDisponiveis: socialAuthService.statusProvedores(),
        roleNome: permInfo.roleNome,
        roleSlug: permInfo.ctx.roleSlug,
      },
    });
  },

  async iniciarAtivacaoMfa(req: RequisicaoComUsuario, res: Response): Promise<void> {
    if (!req.usuarioId || !req.usuarioEmail) {
      res.status(401).json({ sucesso: false, erro: { codigo: "NAO_AUTENTICADO", mensagem: "Não autenticado." } });
      return;
    }

    const dados = await twoFactorAuthService.iniciarAtivacao(req.usuarioId, req.usuarioEmail);
    res.json({ sucesso: true, dados });
  },

  async confirmarAtivacaoMfa(req: RequisicaoComUsuario, res: Response): Promise<void> {
    if (!req.usuarioId) {
      res.status(401).json({ sucesso: false, erro: { codigo: "NAO_AUTENTICADO", mensagem: "Não autenticado." } });
      return;
    }

    const { codigo } = req.body || {};
    try {
      const dados = await twoFactorAuthService.confirmarAtivacao(
        req.usuarioId,
        String(codigo || ""),
        obterIpRequisicao(req),
        req.headers["user-agent"]
      );
      res.json({
        sucesso: true,
        dados: {
          ...dados,
          codigosBackup: dados.backupCodes,
          mensagem: "Google Authenticator (2FA) ativado com sucesso!",
        },
      });
    } catch (err: any) {
      res.status(400).json({ sucesso: false, erro: { codigo: "CODIGO_2FA_INVALIDO", mensagem: err?.message } });
    }
  },

  async regenerarBackupCodes(req: RequisicaoComUsuario, res: Response): Promise<void> {
    if (!req.usuarioId) {
      res.status(401).json({ sucesso: false, erro: { codigo: "NAO_AUTENTICADO", mensagem: "Não autenticado." } });
      return;
    }

    const body = req.body || {};
    const codigo = body.codigo || body.codigoTotp;
    const check = await twoFactorAuthService.validarCodigoLogin(req.usuarioId, String(codigo || ""));
    if (!check.valido) {
      res.status(400).json({
        sucesso: false,
        erro: { codigo: "CODIGO_2FA_INVALIDO", mensagem: "Confirme com um código válido do Authenticator para regenerar." },
      });
      return;
    }

    const backupCodes = await twoFactorAuthService.gerarESalvarBackupCodes(req.usuarioId, 10);
    res.json({ sucesso: true, dados: { backupCodes, codigosBackup: backupCodes } });
  },

  async desativarMeuMfa(req: RequisicaoComUsuario, res: Response): Promise<void> {
    if (!req.usuarioId) {
      res.status(401).json({ sucesso: false, erro: { codigo: "NAO_AUTENTICADO", mensagem: "Não autenticado." } });
      return;
    }

    const permInfo = await rbacAdminService.resolverPermissoesUsuario(req.usuarioId);
    if (permInfo.exige2fa) {
      res.status(403).json({
        sucesso: false,
        erro: {
          codigo: "MFA_OBRIGATORIO_PERFIL",
          mensagem: "Seu perfil exige 2FA ativo por política de segurança e não pode ser desativado.",
        },
      });
      return;
    }

    await twoFactorAuthService.desativarMfa(
      req.usuarioId,
      req.usuarioId,
      obterIpRequisicao(req),
      req.headers["user-agent"]
    );
    res.json({ sucesso: true, dados: { mensagem: "2FA desativado com sucesso." } });
  },

  async revogarDispositivoConfiavel(req: RequisicaoComUsuario, res: Response): Promise<void> {
    if (!req.usuarioId) {
      res.status(401).json({ sucesso: false, erro: { codigo: "NAO_AUTENTICADO", mensagem: "Não autenticado." } });
      return;
    }
    const dispositivoId = String(req.params.id || "");
    await bancoDeDados.adminTrustedDevice.updateMany({
      where: dispositivoId === "todos" ? { usuarioId: req.usuarioId } : { id: dispositivoId, usuarioId: req.usuarioId },
      data: { revogado: true },
    });
    res.json({ sucesso: true, dados: { mensagem: "Dispositivo confiável revogado." } });
  },

  async desvincularMeuOAuth(req: RequisicaoComUsuario, res: Response): Promise<void> {
    if (!req.usuarioId) {
      res.status(401).json({ sucesso: false, erro: { codigo: "NAO_AUTENTICADO", mensagem: "Não autenticado." } });
      return;
    }
    const provedor = String(req.params.provedor || "").toLowerCase() as ProvedorOAuth;
    try {
      await socialAuthService.desvincularProvedor(req.usuarioId, provedor);
      await servicoAuditoria.registrar({
        usuarioId: req.usuarioId,
        acao: "OAUTH_DESVINCULADO",
        modulo: "OAUTH",
        descricao: `Vínculo social ${provedor.toUpperCase()} removido pelo usuário.`,
        ip: obterIpRequisicao(req),
        userAgent: req.headers["user-agent"],
      });
      res.json({ sucesso: true, dados: { mensagem: `Conta ${provedor} desvinculada.` } });
    } catch (err: any) {
      res.status(400).json({ sucesso: false, erro: { codigo: "NAO_PERMITIDO", mensagem: err?.message } });
    }
  },

  // =========================================================================
  // 6. CRUD COMPLETO DE PERFIS, MATRIZ, USUÁRIOS/EXCEÇÕES E AUDITORIA 90D
  // =========================================================================
  async listarCatalogoRbac(_req: RequisicaoComUsuario, res: Response): Promise<void> {
    const catalogo = await rbacAdminService.listarCatalogoCompleto();
    res.json({
      sucesso: true,
      dados: {
        ...catalogo,
        telas: catalogo.screens,
        acoes: catalogo.permissions,
      },
    });
  },

  async listarPerfis(_req: RequisicaoComUsuario, res: Response): Promise<void> {
    const catalogo = await rbacAdminService.listarCatalogoCompleto();
    const perfis = catalogo.roles.map((r: any) => ({
      ...r,
      sistema: r.sistemaProtegido ?? false,
      corBadge: r.slug === "super_admin" ? "#10B981" : "#2563EB",
      totalUsuarios: r._count?.usuarios ?? 0,
      totalPermissoes: r._count?.permissoes ?? r.permissoes?.length ?? 0,
    }));
    res.json({ sucesso: true, dados: { perfis } });
  },

  async obterMatrizPerfil(req: RequisicaoComUsuario, res: Response): Promise<void> {
    const roleId = Number(req.params.id);
    const itens = await bancoDeDados.adminRolePermission.findMany({
      where: { roleId },
      select: { screenId: true, permissionId: true },
    });
    res.json({ sucesso: true, dados: { matriz: itens } });
  },

  async listarExcecoesUsuario(req: RequisicaoComUsuario, res: Response): Promise<void> {
    const usuarioId = Number(req.params.id);
    const lista = await bancoDeDados.adminUserPermission.findMany({
      where: { usuarioId },
      include: { screen: true, permission: true },
      orderBy: { criadoEm: "desc" },
    });
    res.json({
      sucesso: true,
      dados: {
        excecoes: lista.map((e) => ({
          id: e.id,
          telaSlug: e.screen.slug,
          telaNome: e.screen.nome,
          acao: e.permission.acao,
          efeito: e.efeito,
          motivo: e.motivo,
        })),
      },
    });
  },

  async criarPerfil(req: RequisicaoComUsuario, res: Response): Promise<void> {
    const { nome, slug, descricao, exige2fa, duplicarDeRoleId } = req.body || {};
    if (!nome || String(nome).trim().length < 2) {
      res.status(400).json({ sucesso: false, erro: { codigo: "VALIDACAO", mensagem: "Informe o nome do perfil." } });
      return;
    }
    try {
      const criado = await rbacAdminService.criarPerfil({
        nome,
        slug,
        descricao,
        exige2fa,
        duplicarDeRoleId: duplicarDeRoleId ? Number(duplicarDeRoleId) : undefined,
      });
      await servicoAuditoria.registrar({
        usuarioId: req.usuarioId,
        usuarioNome: req.usuarioNome,
        usuarioEmail: req.usuarioEmail,
        acao: "PERFIL_CRIADO",
        modulo: "RBAC",
        telaSlug: "perfis-permissoes",
        recursoId: String(criado.id),
        descricao: `Perfil '${criado.nome}' (${criado.slug}) criado.`,
        depois: criado,
        ip: obterIpRequisicao(req),
        userAgent: req.headers["user-agent"],
      });
      res.status(201).json({ sucesso: true, dados: criado });
    } catch (err: any) {
      res.status(400).json({ sucesso: false, erro: { codigo: "ERRO_PERFIL", mensagem: err?.message } });
    }
  },

  async atualizarPerfil(req: RequisicaoComUsuario, res: Response): Promise<void> {
    const roleId = Number(req.params.id);
    const antes = await bancoDeDados.adminRole.findUnique({ where: { id: roleId } });
    try {
      const atualizado = await rbacAdminService.atualizarPerfil(roleId, req.body || {});
      await servicoAuditoria.registrar({
        usuarioId: req.usuarioId,
        usuarioNome: req.usuarioNome,
        usuarioEmail: req.usuarioEmail,
        acao: "PERFIL_ATUALIZADO",
        modulo: "RBAC",
        telaSlug: "perfis-permissoes",
        recursoId: String(roleId),
        descricao: `Perfil '${atualizado.nome}' atualizado.`,
        antes,
        depois: atualizado,
        ip: obterIpRequisicao(req),
        userAgent: req.headers["user-agent"],
      });
      res.json({ sucesso: true, dados: atualizado });
    } catch (err: any) {
      res.status(400).json({ sucesso: false, erro: { codigo: "ERRO_PERFIL", mensagem: err?.message } });
    }
  },

  async excluirPerfil(req: RequisicaoComUsuario, res: Response): Promise<void> {
    const roleId = Number(req.params.id);
    try {
      const excluido = await rbacAdminService.excluirPerfil(roleId);
      await servicoAuditoria.registrar({
        usuarioId: req.usuarioId,
        usuarioNome: req.usuarioNome,
        usuarioEmail: req.usuarioEmail,
        acao: "PERFIL_EXCLUIDO",
        modulo: "RBAC",
        telaSlug: "perfis-permissoes",
        recursoId: String(roleId),
        descricao: `Perfil '${excluido.nome}' (${excluido.slug}) excluído.`,
        antes: excluido,
        ip: obterIpRequisicao(req),
        userAgent: req.headers["user-agent"],
      });
      res.json({ sucesso: true, dados: { mensagem: "Perfil excluído com sucesso." } });
    } catch (err: any) {
      res.status(400).json({ sucesso: false, erro: { codigo: "ERRO_PERFIL", mensagem: err?.message } });
    }
  },

  async salvarMatrizPerfil(req: RequisicaoComUsuario, res: Response): Promise<void> {
    const roleId = Number(req.params.id);
    const pares = Array.isArray(req.body?.pares) ? req.body.pares : [];
    const antes = await bancoDeDados.adminRolePermission.findMany({
      where: { roleId },
      select: { screenId: true, permissionId: true },
    });
    try {
      const resultado = await rbacAdminService.salvarMatrizPerfil(roleId, pares);
      await servicoAuditoria.registrar({
        usuarioId: req.usuarioId,
        usuarioNome: req.usuarioNome,
        usuarioEmail: req.usuarioEmail,
        acao: "MATRIZ_PERMISSOES_ATUALIZADA",
        modulo: "RBAC",
        telaSlug: "perfis-permissoes",
        recursoId: String(roleId),
        descricao: `Matriz de permissões do perfil #${roleId} atualizada (${resultado.totalPermissoes} permissões).`,
        antes: { total: antes.length },
        depois: { total: resultado.totalPermissoes },
        ip: obterIpRequisicao(req),
        userAgent: req.headers["user-agent"],
      });
      res.json({ sucesso: true, dados: resultado });
    } catch (err: any) {
      res.status(400).json({ sucesso: false, erro: { codigo: "ERRO_MATRIZ", mensagem: err?.message } });
    }
  },

  async listarUsuariosAcessos(_req: RequisicaoComUsuario, res: Response): Promise<void> {
    const usuarios = await bancoDeDados.usuario.findMany({
      orderBy: { id: "asc" },
      select: {
        id: true,
        nome: true,
        email: true,
        cargo: true,
        perfil: true,
        roleId: true,
        ativo: true,
        ultimoLogin: true,
        ultimoIp: true,
        role: { select: { id: true, slug: true, nome: true, exige2fa: true } },
        mfa: { select: { ativo: true, ativadoEm: true } },
        identidadesOAuth: { select: { id: true, provedor: true, emailProvedor: true } },
        excecoesPermissao: {
          include: {
            screen: { select: { id: true, slug: true, nome: true } },
            permission: { select: { id: true, acao: true, rotulo: true } },
          },
        },
        _count: { select: { sessoes: { where: { revogado: false } } } },
      },
    });
    res.json({ sucesso: true, dados: usuarios });
  },

  async criarUsuarioAcesso(req: RequisicaoComUsuario, res: Response): Promise<void> {
    const { nome, email, senha, cargo, roleId, ativo } = req.body || {};
    if (!nome || !email || !senha) {
      res.status(400).json({
        sucesso: false,
        erro: { codigo: "DADOS_INCOMPLETOS", mensagem: "Nome, e-mail e senha são obrigatórios." },
      });
      return;
    }

    const erroSenha = validarSenhaForte(String(senha));
    if (erroSenha) {
      res.status(400).json({ sucesso: false, erro: { codigo: "SENHA_FRACA", mensagem: erroSenha } });
      return;
    }

    const emailNorm = String(email).toLowerCase().trim();
    const existente = await bancoDeDados.usuario.findUnique({ where: { email: emailNorm } });
    if (existente) {
      res.status(409).json({ sucesso: false, erro: { codigo: "EMAIL_DUPLICADO", mensagem: "Já existe um usuário com este e-mail." } });
      return;
    }

    const role = roleId ? await bancoDeDados.adminRole.findUnique({ where: { id: Number(roleId) } }) : null;
    const hash = await bcrypt.hash(String(senha), 12);

    const criado = await bancoDeDados.usuario.create({
      data: {
        nome: String(nome).trim(),
        email: emailNorm,
        senha: hash,
        cargo: cargo ? String(cargo).trim() : null,
        roleId: role?.id || null,
        perfil: role?.slug === "super_admin" ? "admin" : role?.slug || "usuario",
        ativo: ativo !== false,
      },
      select: { id: true, nome: true, email: true, cargo: true, perfil: true, roleId: true, ativo: true },
    });

    await servicoAuditoria.registrar({
      usuarioId: req.usuarioId,
      usuarioNome: req.usuarioNome,
      usuarioEmail: req.usuarioEmail,
      acao: "USUARIO_ACESSO_CRIADO",
      modulo: "RBAC",
      telaSlug: "perfis-permissoes",
      recursoId: String(criado.id),
      descricao: `Usuário '${criado.nome}' (${criado.email}) criado com perfil '${role?.nome || criado.perfil}'.`,
      depois: criado,
      ip: obterIpRequisicao(req),
      userAgent: req.headers["user-agent"],
    });

    res.status(201).json({ sucesso: true, dados: criado });
  },

  async atualizarUsuarioAcesso(req: RequisicaoComUsuario, res: Response): Promise<void> {
    const id = Number(req.params.id);
    const { nome, cargo, roleId, ativo, novaSenha } = req.body || {};

    try {
      await rbacAdminService.validarNaoRemoveUltimoSuperAdmin(
        id,
        roleId !== undefined ? (roleId ? Number(roleId) : null) : undefined,
        ativo
      );

      const antes = await bancoDeDados.usuario.findUnique({
        where: { id },
        select: { id: true, nome: true, email: true, cargo: true, roleId: true, perfil: true, ativo: true },
      });
      if (!antes) {
        res.status(404).json({ sucesso: false, erro: { codigo: "NAO_ENCONTRADO", mensagem: "Usuário não encontrado." } });
        return;
      }

      const role = roleId ? await bancoDeDados.adminRole.findUnique({ where: { id: Number(roleId) } }) : null;
      const dadosUpdate: any = {};
      if (nome !== undefined) dadosUpdate.nome = String(nome).trim();
      if (cargo !== undefined) dadosUpdate.cargo = cargo ? String(cargo).trim() : null;
      if (roleId !== undefined) {
        dadosUpdate.roleId = role?.id || null;
        dadosUpdate.perfil = role?.slug === "super_admin" ? "admin" : role?.slug || "usuario";
      }
      if (ativo !== undefined) dadosUpdate.ativo = Boolean(ativo);
      if (novaSenha) {
        const erroSenha = validarSenhaForte(String(novaSenha));
        if (erroSenha) {
          res.status(400).json({ sucesso: false, erro: { codigo: "SENHA_FRACA", mensagem: erroSenha } });
          return;
        }
        dadosUpdate.senha = await bcrypt.hash(String(novaSenha), 12);
      }

      const atualizado = await bancoDeDados.usuario.update({
        where: { id },
        data: dadosUpdate,
        select: { id: true, nome: true, email: true, cargo: true, roleId: true, perfil: true, ativo: true },
      });

      rbacAdminService.invalidarCache(id);

      await servicoAuditoria.registrar({
        usuarioId: req.usuarioId,
        usuarioNome: req.usuarioNome,
        usuarioEmail: req.usuarioEmail,
        acao: "USUARIO_ACESSO_ATUALIZADO",
        modulo: "RBAC",
        telaSlug: "perfis-permissoes",
        recursoId: String(id),
        descricao: `Acesso do usuário '${atualizado.email}' atualizado.`,
        antes,
        depois: atualizado,
        ip: obterIpRequisicao(req),
        userAgent: req.headers["user-agent"],
      });

      res.json({ sucesso: true, dados: atualizado });
    } catch (err: any) {
      res.status(400).json({ sucesso: false, erro: { codigo: "ERRO_ATUALIZACAO", mensagem: err?.message } });
    }
  },

  async excluirUsuarioAcesso(req: RequisicaoComUsuario, res: Response): Promise<void> {
    const id = Number(req.params.id);
    if (req.usuarioId === id) {
      res.status(400).json({
        sucesso: false,
        erro: { codigo: "AUTO_EXCLUSAO_BLOQUEADA", mensagem: "Você não pode excluir a própria conta administrativa." },
      });
      return;
    }

    try {
      await rbacAdminService.validarNaoRemoveUltimoSuperAdmin(id, null, false);
      const antes = await bancoDeDados.usuario.findUnique({
        where: { id },
        select: { id: true, nome: true, email: true, roleId: true, perfil: true },
      });
      if (!antes) {
        res.status(404).json({ sucesso: false, erro: { codigo: "NAO_ENCONTRADO", mensagem: "Usuário não encontrado." } });
        return;
      }

      await bancoDeDados.usuario.delete({ where: { id } });
      rbacAdminService.invalidarCache(id);

      await servicoAuditoria.registrar({
        usuarioId: req.usuarioId,
        usuarioNome: req.usuarioNome,
        usuarioEmail: req.usuarioEmail,
        acao: "USUARIO_ACESSO_EXCLUIDO",
        modulo: "RBAC",
        telaSlug: "perfis-permissoes",
        recursoId: String(id),
        descricao: `Usuário '${antes.email}' excluído permanentemente.`,
        antes,
        ip: obterIpRequisicao(req),
        userAgent: req.headers["user-agent"],
      });

      res.json({ sucesso: true, dados: { mensagem: "Usuário excluído com sucesso." } });
    } catch (err: any) {
      res.status(400).json({ sucesso: false, erro: { codigo: "ERRO_EXCLUSAO", mensagem: err?.message } });
    }
  },

  async resetarMfaUsuarioAdmin(req: RequisicaoComUsuario, res: Response): Promise<void> {
    const id = Number(req.params.id);
    await twoFactorAuthService.desativarMfa(id, req.usuarioId || id, obterIpRequisicao(req), req.headers["user-agent"]);
    res.json({ sucesso: true, dados: { mensagem: "2FA do usuário resetado com sucesso." } });
  },

  async salvarExcecaoUsuario(req: RequisicaoComUsuario, res: Response): Promise<void> {
    const usuarioId = Number(req.params.id);
    const { screenId, permissionId, efeito, motivo } = req.body || {};
    if (!screenId || !permissionId || (efeito !== "ALLOW" && efeito !== "DENY")) {
      res.status(400).json({ sucesso: false, erro: { codigo: "VALIDACAO", mensagem: "Informe tela, ação e efeito (ALLOW/DENY)." } });
      return;
    }

    const resExcecao = await rbacAdminService.salvarExcecaoUsuario({
      usuarioId,
      screenId: Number(screenId),
      permissionId: Number(permissionId),
      efeito,
      motivo,
      concedidoPorId: req.usuarioId || 0,
    });

    await servicoAuditoria.registrar({
      usuarioId: req.usuarioId,
      usuarioNome: req.usuarioNome,
      usuarioEmail: req.usuarioEmail,
      acao: "EXCECAO_PERMISSAO_SALVA",
      modulo: "RBAC",
      telaSlug: "perfis-permissoes",
      recursoId: String(usuarioId),
      descricao: `Exceção ${efeito} aplicada ao usuário #${usuarioId} (tela #${screenId}, ação #${permissionId}).`,
      depois: resExcecao,
      ip: obterIpRequisicao(req),
      userAgent: req.headers["user-agent"],
    });

    res.json({ sucesso: true, dados: resExcecao });
  },

  async removerExcecaoUsuario(req: RequisicaoComUsuario, res: Response): Promise<void> {
    const id = Number(req.params.excecaoId);
    try {
      const removida = await rbacAdminService.removerExcecaoUsuario(id);
      await servicoAuditoria.registrar({
        usuarioId: req.usuarioId,
        usuarioNome: req.usuarioNome,
        usuarioEmail: req.usuarioEmail,
        acao: "EXCECAO_PERMISSAO_REMOVIDA",
        modulo: "RBAC",
        telaSlug: "perfis-permissoes",
        recursoId: String(removida.usuarioId),
        descricao: `Exceção #${id} removida do usuário #${removida.usuarioId}.`,
        antes: removida,
        ip: obterIpRequisicao(req),
        userAgent: req.headers["user-agent"],
      });
      res.json({ sucesso: true, dados: { mensagem: "Exceção removida." } });
    } catch (err: any) {
      res.status(404).json({ sucesso: false, erro: { codigo: "NAO_ENCONTRADO", mensagem: err?.message } });
    }
  },
};
