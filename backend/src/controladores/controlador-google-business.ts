import { Request, Response } from "express";
import { RequisicaoComUsuario } from "../intermediarios/autenticacao";
import { urlFrontend } from "../configuracoes/ambiente";
import {
  GoogleBusinessAuthService,
  googleBusinessAuthService,
} from "../dominio/google-business/GoogleBusinessAuthService";
import {
  GoogleBusinessSyncService,
  googleBusinessSyncService,
} from "../servicos/google-business/GoogleBusinessSyncService";
import {
  GoogleBusinessSeoAdvisor,
  googleBusinessSeoAdvisor,
} from "../dominio/google-business/GoogleBusinessSeoAdvisor";
import { servicoSeoAutonomo } from "../servicos/seo-autonomo/servico-seo-autonomo";
import { metaInsightsSyncService } from "../servicos/meta-social/MetaInsightsSyncService";
import { validarSegredoCron } from "../utilitarios/validar-segredo-cron";

/**
 * Controlador POO: ControladorGoogleBusiness
 * Expõe endpoints administrativos para gestão bidirecional do Google Business Profile
 * (Location #10891585428540635675), fluxo OAuth 2.0, webhook de Cron Job e
 * endpoint público de avaliações verificadas para Schema.org.
 */
export class ControladorGoogleBusiness {
  private readonly authService: GoogleBusinessAuthService;
  private readonly syncService: GoogleBusinessSyncService;
  private readonly advisor: GoogleBusinessSeoAdvisor;

  constructor(
    authService: GoogleBusinessAuthService = googleBusinessAuthService,
    syncService: GoogleBusinessSyncService = googleBusinessSyncService,
    advisor: GoogleBusinessSeoAdvisor = googleBusinessSeoAdvisor
  ) {
    this.authService = authService;
    this.syncService = syncService;
    this.advisor = advisor;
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
    const dataInicio =
      typeof req.query.dataInicio === "string" && req.query.dataInicio.trim()
        ? req.query.dataInicio.trim()
        : undefined;
    const dataFim =
      typeof req.query.dataFim === "string" && req.query.dataFim.trim()
        ? req.query.dataFim.trim()
        : undefined;
    const dados = await this.syncService.obterDashboardCompleto(dias, dataInicio, dataFim);
    res.json({ sucesso: true, dados });
  };

  public exportarRelatorioCsv = async (req: RequisicaoComUsuario, res: Response): Promise<void> => {
    const dias = Math.min(365, Math.max(1, Number(req.query.dias || 30)));
    const dataInicio =
      typeof req.query.dataInicio === "string" && req.query.dataInicio.trim()
        ? req.query.dataInicio.trim()
        : undefined;
    const dataFim =
      typeof req.query.dataFim === "string" && req.query.dataFim.trim()
        ? req.query.dataFim.trim()
        : undefined;
    const { nomeArquivo, conteudoCsv } = await this.syncService.gerarRelatorioCsv(
      dias,
      dataInicio,
      dataFim
    );
    res.setHeader("Content-Type", "text/csv; charset=utf-8");
    res.setHeader("Content-Disposition", `attachment; filename="${nomeArquivo}"`);
    res.send(conteudoCsv);
  };

  public iniciarOAuth = async (req: RequisicaoComUsuario, res: Response): Promise<void> => {
    const usuarioId = req.usuario?.id || 1;
    const urlConsentimento = this.authService.gerarUrlConsentimentoOAuth(usuarioId);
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

    const validacaoState = this.authService.validarStateAssinadoHmac(state);
    if (!code || !validacaoState.valido) {
      res.redirect(`${baseFront}/admin/google-business?oauth=erro_state`);
      return;
    }

    const resultado = await this.authService.trocarCodePorTokensECifrar(
      code,
      validacaoState.usuarioId
    );

    if (!resultado.sucesso) {
      res.redirect(
        `${baseFront}/admin/google-business?oauth=erro&msg=${encodeURIComponent(resultado.mensagem)}`
      );
      return;
    }

    res.redirect(`${baseFront}/admin/google-business?oauth=sucesso`);
  };

  public salvarTokenManualCofre = async (
    req: RequisicaoComUsuario,
    res: Response
  ): Promise<void> => {
    const refreshToken =
      typeof req.body?.refreshToken === "string" ? req.body.refreshToken.trim() : "";
    const emailConectado =
      typeof req.body?.emailConectado === "string"
        ? req.body.emailConectado.trim()
        : "intervia@gmail.com";

    if (!refreshToken || refreshToken.length < 15) {
      res.status(400).json({
        sucesso: false,
        erro: {
          codigo: "TOKEN_INVALIDO",
          mensagem: "Informe um refresh_token OAuth 2.0 válido para cifrar no Cofre AES-256-GCM.",
        },
      });
      return;
    }

    await this.authService.salvarRefreshTokenNoCofre(
      refreshToken,
      emailConectado,
      req.usuario?.id
    );
    const status = await this.authService.obterStatusConexao();
    res.json({
      sucesso: true,
      dados: status,
      mensagem: "Refresh token cifrado com sucesso no Cofre Zero-Trust AES-256-GCM.",
    });
  };

  public sincronizarAgora = async (req: RequisicaoComUsuario, res: Response): Promise<void> => {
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
      dias,
      dataInicio,
      dataFim
    );
    res.json({ sucesso: true, dados: resultado });
  };

  public criarPostagem = async (req: RequisicaoComUsuario, res: Response): Promise<void> => {
    try {
      const post = await this.syncService.criarPostagemComUtm(
        req.body || {},
        this.extrairContextoAuditoria(req)
      );
      res.status(201).json({ sucesso: true, dados: post });
    } catch (erro: any) {
      res.status(400).json({
        sucesso: false,
        erro: { codigo: "ERRO_CRIAR_POST_GBP", mensagem: erro?.message || "Erro ao criar post." },
      });
    }
  };

  public publicarUltimoArtigo = async (
    req: RequisicaoComUsuario,
    res: Response
  ): Promise<void> => {
    try {
      const resultado = await this.syncService.publicarUltimoArtigoPendenteNoGbp(
        this.extrairContextoAuditoria(req)
      );
      res.status(200).json({ sucesso: true, dados: resultado });
    } catch (erro: any) {
      res.status(400).json({
        sucesso: false,
        erro: {
          codigo: "ERRO_AUTO_POST_GBP",
          mensagem: erro?.message || "Erro ao publicar último artigo no GBP.",
        },
      });
    }
  };

  public excluirPostagem = async (req: RequisicaoComUsuario, res: Response): Promise<void> => {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      res.status(400).json({
        sucesso: false,
        erro: { codigo: "ID_INVALIDO", mensagem: "ID de postagem inválido." },
      });
      return;
    }

    await this.syncService.excluirPostagem(id, this.extrairContextoAuditoria(req));
    res.json({ sucesso: true });
  };

  public sugerirRespostaAvaliacao = async (
    req: RequisicaoComUsuario,
    res: Response
  ): Promise<void> => {
    const sugestao = this.advisor.sugerirRespostaAvaliacao({
      autorNome: String(req.body?.autorNome || "Cliente"),
      notaEstrelas: Number(req.body?.notaEstrelas || 5),
      comentario: req.body?.comentario ? String(req.body.comentario) : null,
      cidadeFoco: req.body?.cidadeFoco ? String(req.body.cidadeFoco) : undefined,
    });
    res.json({ sucesso: true, dados: { sugestao } });
  };

  public responderAvaliacao = async (req: RequisicaoComUsuario, res: Response): Promise<void> => {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      res.status(400).json({
        sucesso: false,
        erro: { codigo: "ID_INVALIDO", mensagem: "ID da avaliação inválido." },
      });
      return;
    }

    try {
      const atualizada = await this.syncService.responderAvaliacao(
        id,
        String(req.body?.respostaEmpresa || ""),
        this.extrairContextoAuditoria(req)
      );
      res.json({ sucesso: true, dados: atualizada });
    } catch (erro: any) {
      res.status(400).json({
        sucesso: false,
        erro: {
          codigo: "ERRO_RESPONDER_AVALIACAO",
          mensagem: erro?.message || "Erro ao salvar resposta da avaliação.",
        },
      });
    }
  };

  public cadastrarAvaliacao = async (req: RequisicaoComUsuario, res: Response): Promise<void> => {
    try {
      const criada = await this.syncService.cadastrarAvaliacaoVerificada(
        req.body || {},
        this.extrairContextoAuditoria(req)
      );
      res.status(201).json({ sucesso: true, dados: criada });
    } catch (erro: any) {
      res.status(400).json({
        sucesso: false,
        erro: {
          codigo: "ERRO_CADASTRAR_AVALIACAO",
          mensagem: erro?.message || "Erro ao cadastrar avaliação.",
        },
      });
    }
  };

  public alternarVisibilidadeAvaliacao = async (
    req: RequisicaoComUsuario,
    res: Response
  ): Promise<void> => {
    const id = Number(req.params.id);
    const visivelNoSite = Boolean(req.body?.visivelNoSite);
    const atualizada = await this.syncService.alternarVisibilidadeAvaliacao(
      id,
      visivelNoSite,
      this.extrairContextoAuditoria(req)
    );
    res.json({ sucesso: true, dados: atualizada });
  };

  public salvarServicoCatalogo = async (
    req: RequisicaoComUsuario,
    res: Response
  ): Promise<void> => {
    try {
      const salvo = await this.syncService.salvarServicoCatalogo(
        req.body || {},
        this.extrairContextoAuditoria(req)
      );
      res.json({ sucesso: true, dados: salvo });
    } catch (erro: any) {
      res.status(400).json({
        sucesso: false,
        erro: {
          codigo: "ERRO_SALVAR_SERVICO_GBP",
          mensagem: erro?.message || "Erro ao salvar serviço do catálogo GBP.",
        },
      });
    }
  };

  public enviarOportunidadeParaMotorSeo = async (
    req: RequisicaoComUsuario,
    res: Response
  ): Promise<void> => {
    try {
      const decisao = await this.syncService.enviarPalavraChaveParaMotorSeo(
        String(req.body?.termoBusca || ""),
        this.extrairContextoAuditoria(req)
      );
      res.json({ sucesso: true, dados: decisao });
    } catch (erro: any) {
      res.status(400).json({
        sucesso: false,
        erro: {
          codigo: "ERRO_ENVIAR_MOTOR_SEO",
          mensagem: erro?.message || "Erro ao enviar termo para o Motor Autônomo de SEO.",
        },
      });
    }
  };

  /**
   * Endpoint autenticado (fail-closed via header) para o Cron Job da Hostinger sincronizar GBP + Motor Autônomo de SEO diariamente.
   */
  public executarCronDiario = async (req: Request, res: Response): Promise<void> => {
    if (!validarSegredoCron(req)) {
      res.status(401).json({
        sucesso: false,
        erro: { codigo: "NAO_AUTORIZADO", mensagem: "Segredo de Cron inválido." },
      });
      return;
    }

    const [syncGbp, syncMeta, cicloSeo] = await Promise.all([
      this.syncService.executarSincronizacaoCompleta({
        usuarioNome: "CRON_AUTOMATICO_HOSTINGER",
      }),
      metaInsightsSyncService.executarSincronizacaoCompleta({
        usuarioNome: "CRON_AUTOMATICO_HOSTINGER",
      }),
      servicoSeoAutonomo.executarCicloAnalise(false, {
        usuarioNome: "CRON_AUTOMATICO_HOSTINGER",
      }),
    ]);

    res.json({
      sucesso: true,
      timestamp: new Date().toISOString(),
      dados: {
        gbp: {
          sucessoApiPerformance: syncGbp.sucessoApiPerformance,
          metricasAtualizadas: syncGbp.metricasAtualizadas,
          palavrasAtualizadas: syncGbp.palavrasAtualizadas,
        },
        metaSocial: {
          sucessoApi: syncMeta.sucessoApi,
          postsAtualizados: syncMeta.postsAtualizados,
          cidadesAtualizadas: syncMeta.cidadesAtualizadas,
        },
        seoAutonomo: {
          novasPropostasCriadas: cicloSeo.novasPropostasCriadas,
          snapshotsSalvos: cicloSeo.snapshotsSalvos,
        },
      },
    });
  };

  public obterAvaliacoesPublicas = async (_req: Request, res: Response): Promise<void> => {
    const dados = await this.syncService.obterAvaliacoesPublicasParaSchema();
    res.setHeader("Cache-Control", "public, max-age=300, stale-while-revalidate=900");
    res.json({ sucesso: true, dados });
  };
}

export const controladorGoogleBusiness = new ControladorGoogleBusiness();
