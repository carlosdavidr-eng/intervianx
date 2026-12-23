import { Request, Response } from "express";
import { validarSegredoCron } from "../utilitarios/validar-segredo-cron";
import { RequisicaoComUsuario } from "../intermediarios/autenticacao";
import {
  metaPublishingService,
  MetaPublishingService,
} from "../servicos/meta-social/MetaPublishingService";
import {
  socialStudioRepository,
  SocialStudioRepository,
} from "../repositorios/SocialStudioRepository";
import {
  socialCopyIaService,
  SocialCopyIaService,
} from "../dominio/meta-social/SocialCopyIaService";

/**
 * Controlador POO: ControladorSocialStudio
 * Expõe endpoints do Intervia Social Studio (estilo mLabs + Meta Business Suite):
 * Calendário editorial, criação/agendamento/publicação multi-rede, IA de Copy/Hashtags,
 * moderação de comentários e worker de fila Cron (5 min).
 */
export class ControladorSocialStudio {
  private readonly publishingService: MetaPublishingService;
  private readonly studioRepo: SocialStudioRepository;
  private readonly copyIaService: SocialCopyIaService;

  constructor(
    publishingService: MetaPublishingService = metaPublishingService,
    studioRepo: SocialStudioRepository = socialStudioRepository,
    copyIaService: SocialCopyIaService = socialCopyIaService
  ) {
    this.publishingService = publishingService;
    this.studioRepo = studioRepo;
    this.copyIaService = copyIaService;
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

  public listarAgendamentos = async (req: RequisicaoComUsuario, res: Response): Promise<void> => {
    const fbPageId =
      typeof req.query.fbPageId === "string" && req.query.fbPageId.trim()
        ? req.query.fbPageId.trim()
        : undefined;
    const lista = await this.studioRepo.listarPorConta(fbPageId);
    res.json({
      sucesso: true,
      dados: lista.map((item) => this.publishingService.serializar(item)),
    });
  };

  public criarAgendamento = async (req: RequisicaoComUsuario, res: Response): Promise<void> => {
    try {
      const resultado = await this.publishingService.criarAgendamento(
        req.body || {},
        this.extrairContextoAuditoria(req)
      );
      res.status(201).json({ sucesso: true, dados: resultado });
    } catch (erro: any) {
      res.status(400).json({
        sucesso: false,
        erro: {
          codigo: "ERRO_CRIAR_AGENDAMENTO_SOCIAL",
          mensagem: erro?.message || "Falha ao criar/agendar publicação.",
        },
      });
    }
  };

  public publicarAgora = async (req: RequisicaoComUsuario, res: Response): Promise<void> => {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      res.status(400).json({
        sucesso: false,
        erro: { codigo: "ID_INVALIDO", mensagem: "ID do agendamento inválido." },
      });
      return;
    }

    try {
      const resultado = await this.publishingService.publicarAgendamentoAgora(
        id,
        this.extrairContextoAuditoria(req)
      );
      res.json({ sucesso: true, dados: resultado });
    } catch (erro: any) {
      res.status(400).json({
        sucesso: false,
        erro: {
          codigo: "ERRO_PUBLICAR_SOCIAL",
          mensagem: erro?.message || "Erro ao publicar agendamento.",
        },
      });
    }
  };

  public duplicarAgendamento = async (req: RequisicaoComUsuario, res: Response): Promise<void> => {
    const id = Number(req.params.id);
    try {
      const copia = await this.publishingService.duplicarAgendamento(
        id,
        this.extrairContextoAuditoria(req)
      );
      res.status(201).json({ sucesso: true, dados: copia });
    } catch (erro: any) {
      res.status(400).json({
        sucesso: false,
        erro: { codigo: "ERRO_DUPLICAR", mensagem: erro?.message || "Erro ao duplicar post." },
      });
    }
  };

  public excluirAgendamento = async (req: RequisicaoComUsuario, res: Response): Promise<void> => {
    const id = Number(req.params.id);
    await this.publishingService.excluirAgendamento(id, this.extrairContextoAuditoria(req));
    res.json({ sucesso: true });
  };

  public gerarCopyIa = async (req: RequisicaoComUsuario, res: Response): Promise<void> => {
    const sugestao = this.copyIaService.gerarCopyEHashtags({
      tema: String(req.body?.tema || "Sistemas Sob Medida e CRM WhatsApp com IA"),
      formato: String(req.body?.formato || "REELS"),
      cidadeFoco: String(req.body?.cidadeFoco || "Barra do Garças - MT"),
      contaNome: String(req.body?.contaNome || "Intervia"),
    });
    res.json({ sucesso: true, dados: sugestao });
  };

  public listarComentarios = async (req: RequisicaoComUsuario, res: Response): Promise<void> => {
    const fbPageId = String(req.query.fbPageId || "100118545834234");
    const mediaId = String(req.query.mediaId || "");
    if (!mediaId) {
      res.status(400).json({
        sucesso: false,
        erro: { codigo: "MEDIA_ID_OBRIGATORIO", mensagem: "Informe mediaId." },
      });
      return;
    }
    const dados = await this.publishingService.listarComentariosPost(fbPageId, mediaId);
    res.json({ sucesso: true, dados });
  };

  public responderComentario = async (req: RequisicaoComUsuario, res: Response): Promise<void> => {
    try {
      const resultado = await this.publishingService.responderComentario(
        String(req.body?.fbPageId || "100118545834234"),
        String(req.body?.commentId || ""),
        String(req.body?.mensagem || ""),
        this.extrairContextoAuditoria(req)
      );
      res.json({ sucesso: true, dados: resultado });
    } catch (erro: any) {
      res.status(400).json({
        sucesso: false,
        erro: {
          codigo: "ERRO_RESPONDER_COMENTARIO",
          mensagem: erro?.message || "Erro ao responder comentário.",
        },
      });
    }
  };

  /**
   * Worker autenticado (fail-closed via header) para o Cron Job de 5 em 5 minutos da Hostinger.
   */
  public processarFilaCron = async (req: Request, res: Response): Promise<void> => {
    if (!validarSegredoCron(req)) {
      res.status(401).json({
        sucesso: false,
        erro: { codigo: "NAO_AUTORIZADO", mensagem: "Segredo de Cron inválido." },
      });
      return;
    }

    const relatorio = await this.publishingService.processarFilaCron();
    res.json({ sucesso: true, dados: relatorio });
  };
}

export const controladorSocialStudio = new ControladorSocialStudio();
