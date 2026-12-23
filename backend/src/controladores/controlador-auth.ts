import { Request, Response } from "express";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import crypto from "crypto";
import { bancoDeDados, garantirMigracoesDDL } from "../infraestrutura/banco-de-dados/conexao";
import { segredoJWT, duracaoToken, duracaoTokenAtualizacao } from "../configuracoes/ambiente";
import { RequisicaoComUsuario } from "../intermediarios/autenticacao";
import { validacaoLogin } from "../validacoes/validacoes";
import {
  analisarUserAgent,
  obterIpRequisicao,
  validarSenhaForte,
  gerarTokenAleatorioHex,
  gerarHashSha256,
} from "../utilitarios/seguranca-acesso";
import { servicoAuditoria } from "../servicos/servico-auditoria";
import { servicoEmail } from "../servicos/servico-email";
import { twoFactorAuthService } from "../servicos/identidade/TwoFactorAuthService";
import { rbacAdminService } from "../servicos/identidade/RbacAdminService";
import { passwordRecoveryDecoyService } from "../servicos/identidade/PasswordRecoveryDecoyService";
import { emitirSessaoCompletaAdmin } from "./controlador-identidade-admin";

const DUMMY_BCRYPT_HASH = "$2a$10$CwTycUXWue0Thq9StjUM0uJ8l4G8S7A7b9e6d5c4b3a2918273645";

const MAX_TENTATIVAS_LOGIN = 5;
const MINUTOS_BLOQUEIO = 15;

export const controladorAuth = {
  /**
   * POST /api/auth/login
   */
  async login(requisicao: Request, resposta: Response): Promise<void> {
    const ip = obterIpRequisicao(requisicao);
    const userAgent = requisicao.headers["user-agent"] || "Desconhecido";
    const { dispositivo, navegador, sistemaOperacional } = analisarUserAgent(userAgent);

    // Proteção contra parâmetros na query string (CWE-598)
    if (requisicao.query && Object.keys(requisicao.query).length > 0) {
      const temChaveSensivel = Object.keys(requisicao.query).some((k) =>
        ["email", "senha", "password", "token"].includes(k.toLowerCase())
      );
      if (temChaveSensivel) {
        resposta.status(400).json({
          sucesso: false,
          erro: {
            codigo: "EXPOSICAO_NA_URL_REJEITADA",
            mensagem: "Credenciais e dados sensíveis não podem ser trafegados na URL. Use o corpo da requisição.",
          },
        });
        return;
      }
    }

    const resultado = validacaoLogin.safeParse(requisicao.body);
    if (!resultado.success) {
      resposta.status(400).json({
        sucesso: false,
        erro: {
          codigo: "VALIDACAO_FALHOU",
          mensagem: "Dados de login inválidos.",
          detalhes: resultado.error.issues.map((e: any) => ({
            campo: e.path.join("."),
            mensagem: e.message,
          })),
        },
      });
      return;
    }

    const { email, senha } = resultado.data;
    let usuario;
    try {
      usuario = await bancoDeDados.usuario.findUnique({ where: { email: email.toLowerCase().trim() } });
    } catch (erroBusca: any) {
      // Auto-recuperação de schema se colunas ausentes no banco remoto
      if (
        erroBusca?.message?.includes("does not exist") ||
        erroBusca?.message?.includes("tentativas_login") ||
        erroBusca?.message?.includes("Unknown column")
      ) {
        await garantirMigracoesDDL().catch(() => {});
        usuario = await bancoDeDados.usuario.findUnique({ where: { email: email.toLowerCase().trim() } });
      } else {
        throw erroBusca;
      }
    }

    if (!usuario || !usuario.senha) {
      // Equalização de tempo (constant-time) contra Timing Attack / Enumeração
      await bcrypt.compare(senha, DUMMY_BCRYPT_HASH).catch(() => {});
      await servicoAuditoria.registrar({
        acao: "LOGIN_FALHA",
        modulo: "AUTH",
        descricao: `Tentativa de login falha para o e-mail não existente: ${email}`,
        ip,
        userAgent,
      });

      resposta.status(401).json({
        sucesso: false,
        erro: { codigo: "CREDENCIAIS_INVALIDAS", mensagem: "E-mail ou senha incorretos." },
      });
      return;
    }

    // Checar bloqueio temporário anti-força bruta
    const agora = new Date();
    if (usuario.bloqueadoAte && usuario.bloqueadoAte > agora) {
      const minutosRestantes = Math.ceil((usuario.bloqueadoAte.getTime() - agora.getTime()) / (60 * 1000));
      resposta.status(429).json({
        sucesso: false,
        erro: {
          codigo: "CONTA_BLOQUEADA_TEMPORARIAMENTE",
          mensagem: `Muitas tentativas incorretas. Conta bloqueada temporariamente. Tente novamente em ${minutosRestantes} minuto(s).`,
        },
      });
      return;
    }

    if (!usuario.ativo) {
      resposta.status(403).json({
        sucesso: false,
        erro: { codigo: "USUARIO_INATIVO", mensagem: "Esta conta de usuário foi desativada pelo administrador." },
      });
      return;
    }

    const senhaValida = await bcrypt.compare(senha, usuario.senha);

    if (!senhaValida) {
      const novasTentativas = (usuario.tentativasLogin || 0) + 1;
      let bloqueadoAte: Date | null = null;

      if (novasTentativas >= MAX_TENTATIVAS_LOGIN) {
        bloqueadoAte = new Date(Date.now() + MINUTOS_BLOQUEIO * 60 * 1000);
      }

      await bancoDeDados.usuario.update({
        where: { id: usuario.id },
        data: {
          tentativasLogin: novasTentativas,
          bloqueadoAte,
        },
      });

      await servicoAuditoria.registrar({
        usuarioId: usuario.id,
        usuarioNome: usuario.nome,
        usuarioEmail: usuario.email,
        acao: bloqueadoAte ? "CONTA_BLOQUEADA_BRUTEFORCE" : "LOGIN_FALHA",
        modulo: "AUTH",
        descricao: `Senha incorreta informada (Tentativa ${novasTentativas}/${MAX_TENTATIVAS_LOGIN}).`,
        ip,
        userAgent,
      });

      const msgErro = bloqueadoAte
        ? `Muitas tentativas incorretas. Conta bloqueada temporariamente por ${MINUTOS_BLOQUEIO} minutos.`
        : "E-mail ou senha incorretos.";

      resposta.status(401).json({
        sucesso: false,
        erro: { codigo: "CREDENCIAIS_INVALIDAS", mensagem: msgErro },
      });
      return;
    }

    // Verificar 2FA (Google Authenticator) + Dispositivo Confiável (30 dias)
    const statusMfa = await twoFactorAuthService.obterStatusMfaUsuario(usuario.id);
    if (statusMfa.ativo) {
      let cookieTrusted: string | undefined;
      if (requisicao.headers.cookie) {
        for (const parte of requisicao.headers.cookie.split(";")) {
          const [k, ...v] = parte.trim().split("=");
          if (k === "intervia_trusted_device") cookieTrusted = decodeURIComponent(v.join("="));
        }
      }
      const confiavel = await twoFactorAuthService.validarDispositivoConfiavel(usuario.id, cookieTrusted, userAgent);
      if (!confiavel) {
        const mfaChallengeToken = twoFactorAuthService.criarDesafioMfa(usuario.id, "SENHA", "VERIFICAR_2FA");
        resposta.json({
          sucesso: true,
          mensagem: "Verificação em dois fatores necessária.",
          dados: {
            requer2fa: true,
            mfaChallengeToken,
            desafioMfaToken: mfaChallengeToken,
            metodoAuth: "SENHA",
            emailMascarado: passwordRecoveryDecoyService.mascararEmail(usuario.email),
          },
        });
        return;
      }
    }

    // Login com Sucesso: emitir sessão completa com RBAC/PBAC e auditoria
    const dadosSessao = await emitirSessaoCompletaAdmin(usuario, "SENHA", requisicao, resposta);

    resposta.json({
      sucesso: true,
      mensagem: `Bem-vindo(a), ${usuario.nome}!`,
      dados: {
        ...dadosSessao,
        usuario: {
          ...dadosSessao.usuario,
          avatar: usuario.avatar,
          cargo: usuario.cargo,
        },
      },
    });
  },

  /**
   * POST /api/auth/logout
   */
  async sair(requisicao: Request, resposta: Response): Promise<void> {
    const req = requisicao as RequisicaoComUsuario;
    const sessionId = req.sessionId;
    const motivo = requisicao.body?.motivo || "LOGOUT_VOLUNTARIO";

    if (sessionId) {
      try {
        await bancoDeDados.usuarioSessao.update({
          where: { id: sessionId },
          data: { revogado: true, motivoRevogacao: motivo },
        });
      } catch (_) {}
    }

    if (req.usuarioId) {
      await servicoAuditoria.registrar({
        usuarioId: req.usuarioId,
        usuarioNome: req.usuarioNome,
        usuarioEmail: req.usuarioEmail,
        acao: motivo === "TIMEOUT_INATIVIDADE_5MIN" ? "TIMEOUT_5MIN" : "LOGOUT",
        modulo: "AUTH",
        descricao: motivo === "TIMEOUT_INATIVIDADE_5MIN"
          ? "Sessão encerrada por inatividade de 3 horas."
          : "Logout voluntário realizado.",
        ip: obterIpRequisicao(requisicao),
        userAgent: requisicao.headers["user-agent"],
      });
    }

    resposta.json({
      sucesso: true,
      mensagem: "Sessão encerrada com sucesso.",
    });
  },

  /**
   * GET /api/auth/me
   */
  async me(requisicao: Request, resposta: Response): Promise<void> {
    const req = requisicao as RequisicaoComUsuario;

    if (!req.usuarioId) {
      resposta.status(401).json({
        sucesso: false,
        erro: { codigo: "NAO_AUTORIZADO", mensagem: "Usuário não autenticado." },
      });
      return;
    }

    const usuario = await bancoDeDados.usuario.findUnique({
      where: { id: req.usuarioId },
      select: {
        id: true,
        nome: true,
        email: true,
        avatar: true,
        cargo: true,
        bio: true,
        perfil: true,
        ativo: true,
        ultimoLogin: true,
        dataCriacao: true,
      },
    });

    if (!usuario) {
      resposta.status(404).json({
        sucesso: false,
        erro: { codigo: "NAO_ENCONTRADO", mensagem: "Usuário não encontrado." },
      });
      return;
    }

    const [permInfo, statusMfa] = await Promise.all([
      rbacAdminService.resolverPermissoesUsuario(usuario.id),
      twoFactorAuthService.obterStatusMfaUsuario(usuario.id),
    ]);

    resposta.json({
      sucesso: true,
      dados: {
        ...usuario,
        sessionId: req.sessionId,
        roleSlug: permInfo.ctx.roleSlug,
        roleNome: permInfo.roleNome,
        permissoes: permInfo.mapaEfetivo,
        exige2fa: permInfo.exige2fa,
        mfaAtivo: statusMfa.ativo,
      },
    });
  },

  /**
   * POST /api/auth/alterar-senha
   */
  async alterarSenha(requisicao: Request, resposta: Response): Promise<void> {
    const req = requisicao as RequisicaoComUsuario;
    const { senhaAtual, novaSenha } = requisicao.body;

    if (!senhaAtual || !novaSenha) {
      resposta.status(400).json({
        sucesso: false,
        erro: { codigo: "DADOS_OBRIGATORIOS", mensagem: "Informe a senha atual e a nova senha." },
      });
      return;
    }

    const usuario = await bancoDeDados.usuario.findUnique({ where: { id: req.usuarioId } });
    if (!usuario || !usuario.senha) {
      resposta.status(404).json({
        sucesso: false,
        erro: { codigo: "NAO_ENCONTRADO", mensagem: "Usuário não encontrado." },
      });
      return;
    }

    const senhaCorreta = await bcrypt.compare(senhaAtual, usuario.senha);
    if (!senhaCorreta) {
      resposta.status(400).json({
        sucesso: false,
        erro: { codigo: "SENHA_INCORRETA", mensagem: "A senha atual informada está incorreta." },
      });
      return;
    }

    const validacao = validarSenhaForte(novaSenha);
    if (!validacao.valido) {
      resposta.status(400).json({
        sucesso: false,
        erro: { codigo: "SENHA_FRACA", mensagem: validacao.mensagem },
      });
      return;
    }

    const novoHash = await bcrypt.hash(novaSenha, 10);

    // Atualiza senha
    await bancoDeDados.usuario.update({
      where: { id: usuario.id },
      data: { senha: novoHash },
    });

    // Revoga todas as OUTRAS sessões abertas
    if (req.sessionId) {
      await bancoDeDados.usuarioSessao.updateMany({
        where: {
          usuarioId: usuario.id,
          id: { not: req.sessionId },
          revogado: false,
        },
        data: {
          revogado: true,
          motivoRevogacao: "SENHA_ALTERADA",
        },
      });
    }

    await servicoAuditoria.registrar({
      usuarioId: usuario.id,
      usuarioNome: usuario.nome,
      usuarioEmail: usuario.email,
      acao: "SENHA_ALTERADA",
      modulo: "AUTH",
      descricao: "Senha alterada com sucesso pelo painel. Outras sessões ativas foram desconectadas por segurança.",
      ip: obterIpRequisicao(requisicao),
      userAgent: requisicao.headers["user-agent"],
    });

    resposta.json({
      sucesso: true,
      mensagem: "Senha alterada com sucesso! Todas as outras sessões abertas foram desconectadas por segurança.",
    });
  },

  /**
   * POST /api/auth/esqueci-minha-senha (Pública)
   */
  async esqueciMinhaSenha(requisicao: Request, resposta: Response): Promise<void> {
    const { email } = requisicao.body;
    const ip = obterIpRequisicao(requisicao);
    const userAgent = requisicao.headers["user-agent"] || "Desconhecido";

    if (!email || typeof email !== "string") {
      resposta.status(400).json({
        sucesso: false,
        erro: { codigo: "EMAIL_OBRIGATORIO", mensagem: "Informe um e-mail válido." },
      });
      return;
    }

    const emailLimpo = email.toLowerCase().trim();
    const usuario = await bancoDeDados.usuario.findUnique({ where: { email: emailLimpo } });

    // Resposta padrão idêntica para evitar enumeração de contas
    const respostaPadrao = {
      sucesso: true,
      mensagem: "Se o e-mail informado estiver cadastrado, você receberá as instruções para criar uma nova senha.",
    };

    if (!usuario || !usuario.ativo) {
      resposta.json(respostaPadrao);
      return;
    }

    // Gerar token aleatório seguro (64 caracteres hex) e salvar seu hash SHA-256
    const tokenPlano = gerarTokenAleatorioHex(32);
    const tokenHash = gerarHashSha256(tokenPlano);
    const expiraEm = new Date(Date.now() + 30 * 60 * 1000); // 30 minutos

    // Invalida tokens anteriores não usados
    await bancoDeDados.tokenRecuperacaoSenha.updateMany({
      where: { usuarioId: usuario.id, usado: false },
      data: { usado: true },
    });

    // Salva novo token
    await bancoDeDados.tokenRecuperacaoSenha.create({
      data: {
        usuarioId: usuario.id,
        tokenHash,
        expiraEm,
        usado: false,
        ipSolicitacao: ip,
      },
    });

    // Dispara e-mail via Hostinger Mail API SDK
    await servicoEmail.enviarEmailRecuperacaoSenha({
      nomeDestinatario: usuario.nome,
      emailDestinatario: usuario.email,
      tokenRecuperacao: tokenPlano,
      ipSolicitacao: ip,
    });

    await servicoAuditoria.registrar({
      usuarioId: usuario.id,
      usuarioNome: usuario.nome,
      usuarioEmail: usuario.email,
      acao: "RECUPERACAO_SENHA_SOLICITADA",
      modulo: "AUTH",
      descricao: `E-mail de recuperação de senha disparado para ${usuario.email}.`,
      ip,
      userAgent,
    });

    resposta.json(respostaPadrao);
  },

  /**
   * POST /api/auth/validar-token-recuperacao (Pública)
   */
  async validarTokenRecuperacao(requisicao: Request, resposta: Response): Promise<void> {
    const { token } = requisicao.body;

    if (!token || typeof token !== "string") {
      resposta.status(400).json({
        sucesso: false,
        erro: { codigo: "TOKEN_OBRIGATORIO", mensagem: "Token de recuperação não fornecido." },
      });
      return;
    }

    const tokenHash = gerarHashSha256(token);
    const tokenRegistro = await bancoDeDados.tokenRecuperacaoSenha.findUnique({
      where: { tokenHash },
      include: { usuario: { select: { id: true, nome: true, email: true, ativo: true } } },
    });

    const agora = new Date();
    if (!tokenRegistro || tokenRegistro.usado || tokenRegistro.expiraEm < agora || !tokenRegistro.usuario.ativo) {
      resposta.status(400).json({
        sucesso: false,
        erro: {
          codigo: "TOKEN_INVALIDO_OU_EXPIRADO",
          mensagem: "Este link de recuperação é inválido ou já expirou. Solicite um novo link.",
        },
      });
      return;
    }

    resposta.json({
      sucesso: true,
      mensagem: "Token válido.",
      dados: {
        nome: tokenRegistro.usuario.nome,
        email: tokenRegistro.usuario.email,
      },
    });
  },

  /**
   * POST /api/auth/redefinir-senha-com-token (Pública)
   */
  async redefinirSenhaComToken(requisicao: Request, resposta: Response): Promise<void> {
    const { token, novaSenha } = requisicao.body;
    const ip = obterIpRequisicao(requisicao);
    const userAgent = requisicao.headers["user-agent"] || "Desconhecido";

    if (!token || !novaSenha) {
      resposta.status(400).json({
        sucesso: false,
        erro: { codigo: "DADOS_OBRIGATORIOS", mensagem: "Token e nova senha são obrigatórios." },
      });
      return;
    }

    const tokenHash = gerarHashSha256(token);
    const tokenRegistro = await bancoDeDados.tokenRecuperacaoSenha.findUnique({
      where: { tokenHash },
      include: { usuario: true },
    });

    const agora = new Date();
    if (!tokenRegistro || tokenRegistro.usado || tokenRegistro.expiraEm < agora || !tokenRegistro.usuario.ativo) {
      resposta.status(400).json({
        sucesso: false,
        erro: {
          codigo: "TOKEN_INVALIDO_OU_EXPIRADO",
          mensagem: "Este link de recuperação é inválido ou já expirou. Solicite uma nova redefinição.",
        },
      });
      return;
    }

    const validacao = validarSenhaForte(novaSenha);
    if (!validacao.valido) {
      resposta.status(400).json({
        sucesso: false,
        erro: { codigo: "SENHA_FRACA", mensagem: validacao.mensagem },
      });
      return;
    }

    const novoHash = await bcrypt.hash(novaSenha, 10);
    const usuario = tokenRegistro.usuario;

    // 1. Atualizar senha e resetar tentativas
    await bancoDeDados.usuario.update({
      where: { id: usuario.id },
      data: {
        senha: novoHash,
        tentativasLogin: 0,
        bloqueadoAte: null,
      },
    });

    // 2. Marcar token como utilizado
    await bancoDeDados.tokenRecuperacaoSenha.update({
      where: { id: tokenRegistro.id },
      data: { usado: true },
    });

    // 3. Revogar todas as sessões ativas do usuário por segurança
    await bancoDeDados.usuarioSessao.updateMany({
      where: { usuarioId: usuario.id, revogado: false },
      data: { revogado: true, motivoRevogacao: "SENHA_REDEFINIDA_POR_EMAIL" },
    });

    await servicoAuditoria.registrar({
      usuarioId: usuario.id,
      usuarioNome: usuario.nome,
      usuarioEmail: usuario.email,
      acao: "SENHA_REDEFINIDA_TOKEN",
      modulo: "AUTH",
      descricao: "Senha redefinida com sucesso através do link de e-mail. Todas as sessões anteriores foram revogadas.",
      ip,
      userAgent,
    });

    resposta.json({
      sucesso: true,
      mensagem: "Sua senha foi redefinida com sucesso! Você já pode fazer login com a nova senha.",
    });
  },

  /**
   * GET /api/admin/sessoes (Protegida)
   */
  async listarSessoes(requisicao: Request, resposta: Response): Promise<void> {
    const req = requisicao as RequisicaoComUsuario;
    const usuarioId = req.usuarioId!;
    const sessaoAtualId = req.sessionId;

    const sessoes = await bancoDeDados.usuarioSessao.findMany({
      where: { usuarioId },
      orderBy: { ultimoAcesso: "desc" },
      take: 50,
    });

    const agora = Date.now();
    const formatadas = sessoes.map((s) => {
      const expiraMs = new Date(s.expiraEm).getTime();
      const expirada = agora > expiraMs;
      const ehAtual = s.id === sessaoAtualId;

      let status = "Ativa";
      if (s.revogado) status = "Revogada";
      else if (expirada) status = "Expirada";

      return {
        id: s.id,
        ip: s.ip,
        dispositivo: s.dispositivo,
        navegador: s.navegador,
        sistemaOperacional: s.sistemaOperacional,
        criadoEm: s.criadoEm,
        ultimoAcesso: s.ultimoAcesso,
        expiraEm: s.expiraEm,
        status,
        revogado: s.revogado,
        expirada,
        atual: ehAtual,
      };
    });

    resposta.json({
      sucesso: true,
      dados: {
        totalSessoes: formatadas.length,
        totalAtivas: formatadas.filter((s) => s.status === "Ativa").length,
        sessoes: formatadas,
      },
    });
  },

  /**
   * POST /api/auth/refresh
   */
  async atualizarToken(requisicao: Request, resposta: Response): Promise<void> {
    const { tokenAtualizacao } = requisicao.body;

    if (!tokenAtualizacao) {
      resposta.status(400).json({
        sucesso: false,
        erro: { codigo: "DADOS_OBRIGATORIOS", mensagem: "Token de atualização é obrigatório." },
      });
      return;
    }

    try {
      const decodificado = jwt.verify(tokenAtualizacao, segredoJWT) as { id: number; perfil?: string; sessionId?: string };
      const usuario = await bancoDeDados.usuario.findUnique({ where: { id: decodificado.id } });

      if (!usuario || !usuario.ativo) {
        resposta.status(401).json({
          sucesso: false,
          erro: { codigo: "USUARIO_INATIVO", mensagem: "Usuário não encontrado ou desativado." },
        });
        return;
      }

      const novoToken = jwt.sign(
        { id: usuario.id, email: usuario.email, nome: usuario.nome, perfil: usuario.perfil, sessionId: decodificado.sessionId },
        segredoJWT,
        { expiresIn: duracaoToken as jwt.SignOptions["expiresIn"] }
      );

      resposta.json({
        sucesso: true,
        dados: { token: novoToken },
      });
    } catch {
      resposta.status(401).json({
        sucesso: false,
        erro: { codigo: "TOKEN_INVALIDO", mensagem: "Token de atualização inválido." },
      });
    }
  },

  /**
   * DELETE /api/admin/sessoes/:id (Protegida)
   */
  async revogarSessao(requisicao: Request, resposta: Response): Promise<void> {
    const req = requisicao as RequisicaoComUsuario;
    const idParam = requisicao.params.id;
    const sessaoId = Array.isArray(idParam) ? idParam[0] : String(idParam);
    const usuarioId = req.usuarioId!;

    const sessao = await bancoDeDados.usuarioSessao.findFirst({
      where: { id: sessaoId, usuarioId },
    });

    if (!sessao) {
      resposta.status(404).json({
        sucesso: false,
        erro: { codigo: "NAO_ENCONTRADO", mensagem: "Sessão não encontrada." },
      });
      return;
    }

    await bancoDeDados.usuarioSessao.update({
      where: { id: sessao.id },
      data: { revogado: true, motivoRevogacao: "REVOGADA_PELO_USUARIO" },
    });

    await servicoAuditoria.registrar({
      usuarioId,
      usuarioNome: req.usuarioNome,
      usuarioEmail: req.usuarioEmail,
      acao: "SESSAO_REVOGADA_MANUAL",
      modulo: "AUTH",
      descricao: `Sessão remota ${sessao.id.substring(0, 8)} (${sessao.dispositivo} / ${sessao.navegador}) desconectada manualmente.`,
      ip: obterIpRequisicao(requisicao),
      userAgent: requisicao.headers["user-agent"],
    });

    resposta.json({
      sucesso: true,
      mensagem: sessaoId === req.sessionId ? "Sua sessão atual foi desconectada." : "Dispositivo desconectado com sucesso.",
      dados: { ehSessaoAtual: sessaoId === req.sessionId },
    });
  },

  /**
   * DELETE /api/admin/sessoes/outras (Protegida)
   */
  async revogarOutrasSessoes(requisicao: Request, resposta: Response): Promise<void> {
    const req = requisicao as RequisicaoComUsuario;
    const usuarioId = req.usuarioId!;
    const sessaoAtualId = req.sessionId;

    const resultado = await bancoDeDados.usuarioSessao.updateMany({
      where: {
        usuarioId,
        id: { not: sessaoAtualId || "" },
        revogado: false,
      },
      data: {
        revogado: true,
        motivoRevogacao: "REVOGADAS_EM_MASSA",
      },
    });

    await servicoAuditoria.registrar({
      usuarioId,
      usuarioNome: req.usuarioNome,
      usuarioEmail: req.usuarioEmail,
      acao: "OUTRAS_SESSOES_REVOGADAS",
      modulo: "AUTH",
      descricao: `${resultado.count} outra(s) sessão(ões) foram desconectadas. Apenas este dispositivo permanece ativo.`,
      ip: obterIpRequisicao(requisicao),
      userAgent: requisicao.headers["user-agent"],
    });

    resposta.json({
      sucesso: true,
      mensagem: `${resultado.count} outra(s) sessão(ões) foram desconectadas com sucesso. Apenas este dispositivo permanece conectado.`,
      dados: { sessoesEncerradas: resultado.count },
    });
  },
};