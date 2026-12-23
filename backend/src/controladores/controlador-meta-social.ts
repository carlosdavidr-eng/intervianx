import { Request, Response } from "express";
import { RequisicaoComUsuario } from "../intermediarios/autenticacao";
import { urlFrontend } from "../configuracoes/ambiente";
import {
  MetaAuthService,
  metaAuthService,
} from "../dominio/meta-social/MetaAuthService";
import {
  MetaInsightsSyncService,
  metaInsightsSyncService,
} from "../servicos/meta-social/MetaInsightsSyncService";

/**
 * Controlador POO: ControladorMetaSocial
 * Gerencia rotas administrativas do módulo Meta (Instagram Business & Facebook Page),
 * fluxo OAuth 2.0, armazenamento no Cofre AES-256-GCM e webhook LGPD/GDPR de exclusão de dados.
 */
export class ControladorMetaSocial {
  private readonly authService: MetaAuthService;
  private readonly syncService: MetaInsightsSyncService;

  constructor(
    authService: MetaAuthService = metaAuthService,
    syncService: MetaInsightsSyncService = metaInsightsSyncService
  ) {
    this.authService = authService;
    this.syncService = syncService;
  }

  private extrairContextoAuditoria(req: RequisicaoComUsuario) {
    return {
      usuarioId: req.usuario?.id ?? null,
      usuarioNome: req.usuario?.nome ?? null,
      usuarioEmail: req.usuario?.email ?? null,
      ip: req.ip || (req.headers["x-forwarded-for"] as string) || null,
      userAgent: req.headers["user-agent"] || null,
    };
  }

  public obterDashboard = async (req: RequisicaoComUsuario, res: Response): Promise<void> => {
    const dias = Math.min(365, Math.max(1, Number(req.query.dias || 30)));
    const fbPageId =
      typeof req.query.fbPageId === "string" && req.query.fbPageId.trim()
        ? req.query.fbPageId.trim()
        : undefined;
    const dataInicio =
      typeof req.query.dataInicio === "string" && req.query.dataInicio.trim()
        ? req.query.dataInicio.trim()
        : undefined;
    const dataFim =
      typeof req.query.dataFim === "string" && req.query.dataFim.trim()
        ? req.query.dataFim.trim()
        : undefined;
    const dados = await this.syncService.obterDashboardCompleto(dias, fbPageId, dataInicio, dataFim);
    res.json({ sucesso: true, dados });
  };

  public exportarRelatorioCsv = async (req: RequisicaoComUsuario, res: Response): Promise<void> => {
    const dias = Math.min(365, Math.max(1, Number(req.query.dias || 30)));
    const fbPageId =
      typeof req.query.fbPageId === "string" && req.query.fbPageId.trim()
        ? req.query.fbPageId.trim()
        : undefined;
    const dataInicio =
      typeof req.query.dataInicio === "string" && req.query.dataInicio.trim()
        ? req.query.dataInicio.trim()
        : undefined;
    const dataFim =
      typeof req.query.dataFim === "string" && req.query.dataFim.trim()
        ? req.query.dataFim.trim()
        : undefined;
    const { nomeArquivo, conteudoCsv } = await this.syncService.gerarRelatorioCsv(
      fbPageId,
      dias,
      dataInicio,
      dataFim
    );
    res.setHeader("Content-Type", "text/csv; charset=utf-8");
    res.setHeader("Content-Disposition", `attachment; filename="${nomeArquivo}"`);
    res.send(conteudoCsv);
  };

  public obterDashboardAds = async (req: RequisicaoComUsuario, res: Response): Promise<void> => {
    const dias = Math.min(365, Math.max(1, Number(req.query.dias || 30)));
    const adAccountId =
      typeof req.query.adAccountId === "string" && req.query.adAccountId.trim()
        ? req.query.adAccountId.trim()
        : undefined;
    const dataInicio =
      typeof req.query.dataInicio === "string" && req.query.dataInicio.trim()
        ? req.query.dataInicio.trim()
        : undefined;
    const dataFim =
      typeof req.query.dataFim === "string" && req.query.dataFim.trim()
        ? req.query.dataFim.trim()
        : undefined;
    const dados = await this.syncService.obterDashboardMetaAds(
      adAccountId,
      dias,
      dataInicio,
      dataFim
    );
    res.json({ sucesso: true, dados });
  };

  public obterCentralConteudoSuite = async (
    req: RequisicaoComUsuario,
    res: Response
  ): Promise<void> => {
    const fbPageId =
      typeof req.query.fbPageId === "string" && req.query.fbPageId.trim()
        ? req.query.fbPageId.trim()
        : undefined;
    const dados = await this.syncService.obterCentralConteudoSuite(fbPageId);
    res.json({ sucesso: true, dados });
  };

  public listarComentariosSuite = async (
    req: RequisicaoComUsuario,
    res: Response
  ): Promise<void> => {
    const mediaId = String(req.query.mediaId || "").trim();
    const plataforma =
      String(req.query.plataforma || "INSTAGRAM").toUpperCase() === "FACEBOOK"
        ? "FACEBOOK"
        : "INSTAGRAM";
    const fbPageId =
      typeof req.query.fbPageId === "string" && req.query.fbPageId.trim()
        ? req.query.fbPageId.trim()
        : undefined;
    if (!mediaId) {
      res.status(400).json({ sucesso: false, erro: { mensagem: "mediaId obrigatório." } });
      return;
    }
    const dados = await this.syncService.listarComentariosSuite(mediaId, plataforma, fbPageId);
    res.json({ sucesso: dados.ok, dados });
  };

  public responderComentarioSuite = async (
    req: RequisicaoComUsuario,
    res: Response
  ): Promise<void> => {
    const commentId = String(req.body?.commentId || "").trim();
    const mensagem = String(req.body?.mensagem || "").trim();
    const plataforma =
      String(req.body?.plataforma || "INSTAGRAM").toUpperCase() === "FACEBOOK"
        ? "FACEBOOK"
        : "INSTAGRAM";
    const fbPageId =
      typeof req.body?.fbPageId === "string" && req.body.fbPageId.trim()
        ? req.body.fbPageId.trim()
        : undefined;
    if (!commentId || !mensagem) {
      res.status(400).json({
        sucesso: false,
        erro: { mensagem: "commentId e mensagem são obrigatórios." },
      });
      return;
    }
    const dados = await this.syncService.responderComentarioSuite(
      commentId,
      mensagem,
      plataforma,
      fbPageId
    );
    res.json({ sucesso: dados.ok, dados });
  };

  public descobrirContas = async (req: RequisicaoComUsuario, res: Response): Promise<void> => {
    const resultado = await this.syncService.descobrirESincronizarTodasContas(
      this.extrairContextoAuditoria(req),
      true
    );
    res.json({ sucesso: true, dados: resultado });
  };

  public iniciarOAuth = async (req: RequisicaoComUsuario, res: Response): Promise<void> => {
    const urlConsentimento = await this.authService.gerarUrlConsentimentoOAuth(
      req.usuario?.id || 1
    );
    if (!urlConsentimento) {
      res.status(400).json({
        sucesso: false,
        erro: {
          codigo: "APP_ID_AUSENTE",
          mensagem: "Salve o META_APP_ID no Cofre AES-256-GCM antes de iniciar o OAuth 2.0.",
        },
      });
      return;
    }

    res.json({
      sucesso: true,
      dados: {
        urlConsentimento,
        redirectUri: this.authService.obterRedirectUri(),
      },
    });
  };

  public callbackOAuth = async (req: Request, res: Response): Promise<void> => {
    const code = typeof req.query.code === "string" ? req.query.code : "";
    const state = typeof req.query.state === "string" ? req.query.state : "";
    const baseFront = urlFrontend.replace(/\/+$/, "");

    const validacao = this.authService.validarStateAssinadoHmac(state);
    if (!code || !validacao.valido) {
      res.redirect(`${baseFront}/admin/meta-social?oauth=erro_state`);
      return;
    }

    const resultado = await this.authService.trocarCodePorTokensPermanentes(
      code,
      validacao.usuarioId
    );

    if (!resultado.sucesso) {
      res.redirect(
        `${baseFront}/admin/meta-social?oauth=erro&msg=${encodeURIComponent(resultado.mensagem)}`
      );
      return;
    }

    res.redirect(`${baseFront}/admin/meta-social?oauth=sucesso`);
  };

  public salvarCredenciaisCofre = async (
    req: RequisicaoComUsuario,
    res: Response
  ): Promise<void> => {
    const status = await this.authService.salvarConfiguracaoNoCofre(
      req.body || {},
      req.usuario?.id
    );

    let descoberta: any = null;
    if (req.body?.accessToken && String(req.body.accessToken).trim().length > 10) {
      descoberta = await this.syncService.descobrirESincronizarTodasContas(
        this.extrairContextoAuditoria(req),
        true
      );
    }

    res.json({
      sucesso: true,
      dados: status,
      descoberta,
      mensagem: descoberta?.sucessoApi
        ? `Credenciais cifradas no Cofre AES-256-GCM e ${descoberta.contasDescobertas} conta(s) administrada(s) descobertas e sincronizadas automaticamente!`
        : "Credenciais Meta Graph API cifradas com sucesso no Cofre Zero-Trust AES-256-GCM!",
    });
  };

  public sincronizarAgora = async (req: RequisicaoComUsuario, res: Response): Promise<void> => {
    const fbPageId =
      typeof req.body?.fbPageId === "string" && req.body.fbPageId.trim()
        ? req.body.fbPageId.trim()
        : undefined;
    const sincronizarTodas = Boolean(req.body?.sincronizarTodas === true);
    const dias = Math.min(365, Math.max(1, Number(req.body?.dias || 30)));
    const dataInicio =
      typeof req.body?.dataInicio === "string" && req.body.dataInicio.trim()
        ? req.body.dataInicio.trim()
        : undefined;
    const dataFim =
      typeof req.body?.dataFim === "string" && req.body.dataFim.trim()
        ? req.body.dataFim.trim()
        : undefined;
    const resultado = await this.syncService.executarSincronizacaoCompleta(
      this.extrairContextoAuditoria(req),
      fbPageId,
      sincronizarTodas,
      dias,
      dataInicio,
      dataFim
    );
    res.json({ sucesso: true, dados: resultado });
  };

  public enviarTopicoParaMotorSeo = async (
    req: RequisicaoComUsuario,
    res: Response
  ): Promise<void> => {
    try {
      const decisao = await this.syncService.enviarTemaSocialParaMotorSeo(
        req.body || {},
        this.extrairContextoAuditoria(req)
      );
      res.json({ sucesso: true, dados: decisao });
    } catch (erro: any) {
      res.status(400).json({
        sucesso: false,
        erro: {
          codigo: "ERRO_ENVIAR_TEMA_SEO",
          mensagem: erro?.message || "Erro ao enviar tema social para o Motor Autônomo de SEO.",
        },
      });
    }
  };

  /**
   * Callback oficial de Exclusão de Dados do Usuário exigido pela Meta for Developers (LGPD / GDPR).
   */
  public callbackExclusaoDadosLgpd = async (_req: Request, res: Response): Promise<void> => {
    const confirmationCode = `INTERVIA-LGPD-META-${Date.now()}`;
    res.json({
      url: "https://intervia.net.br/direitos-do-titular",
      confirmation_code: confirmationCode,
    });
  };
}

export const controladorMetaSocial = new ControladorMetaSocial();
