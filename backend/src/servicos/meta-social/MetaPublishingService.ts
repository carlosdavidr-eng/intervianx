import { bancoDeDados } from "../../infraestrutura/banco-de-dados/conexao";
import {
  metaAuthService,
  VERSAO_META_GRAPH_API,
} from "../../dominio/meta-social/MetaAuthService";
import {
  metaSocialRepository,
  MetaSocialRepository,
} from "../../repositorios/MetaSocialRepository";
import {
  socialStudioRepository,
  SocialStudioRepository,
} from "../../repositorios/SocialStudioRepository";
import { googleBusinessSyncService } from "../google-business/GoogleBusinessSyncService";
import {
  sanitizadorConteudoSeo,
  SanitizadorConteudoSeo,
} from "../../dominio/seo-autonomo/sanitizador-conteudo-seo";
import { servicoAuditoria } from "../servico-auditoria";
import type { ContextoUsuarioAuditoria } from "../seo-autonomo/servico-seo-autonomo";

export interface MidiaItemStudio {
  url: string;
  tipo: "IMAGE" | "VIDEO";
  ordem?: number;
  alt?: string;
}

export interface NovoAgendamentoStudioDto {
  fbPageId: string;
  igBusinessAccountId?: string | null;
  tituloInterno: string;
  canais: string[]; // ["INSTAGRAM", "FACEBOOK"]
  formato: "FEED_IMAGEM" | "CAROUSEL" | "REELS" | "STORIES" | "TEXTO_LINK";
  legenda: string;
  hashtags?: string;
  primeiroComentario?: string;
  linkDestino?: string;
  midias: MidiaItemStudio[];
  capaReelUrl?: string;
  crossPostGbp?: boolean;
  acao?: "RASCUNHO" | "EM_APROVACAO" | "AGENDADO" | "PUBLICAR_AGORA";
  agendadoPara?: string | null;
}

/**
 * Serviço POO: MetaPublishingService
 * Orquestra criação, agendamento, publicação real na Meta Graph API v27.0
 * (Instagram Feed/Carrossel/Reels/Stories + Facebook Page + Cross-Post GBP),
 * moderação de comentários e processamento assíncrono via Cron Worker (5 min).
 */
export class MetaPublishingService {
  private readonly studioRepo: SocialStudioRepository;
  private readonly metaRepo: MetaSocialRepository;
  private readonly sanitizador: SanitizadorConteudoSeo;

  constructor(
    studioRepo: SocialStudioRepository = socialStudioRepository,
    metaRepo: MetaSocialRepository = metaSocialRepository,
    sanitizador: SanitizadorConteudoSeo = sanitizadorConteudoSeo
  ) {
    this.studioRepo = studioRepo;
    this.metaRepo = metaRepo;
    this.sanitizador = sanitizador;
  }

  private montarLinkComUtm(linkDestino?: string | null, titulo?: string): string | null {
    if (!linkDestino || !linkDestino.trim()) return null;
    let url = linkDestino.trim();
    if (url.startsWith("/")) {
      url = `https://intervia.net.br${url}`;
    }
    const slug = (titulo || "social_post")
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/[^a-z0-9]+/g, "_")
      .slice(0, 32);
    const sep = url.includes("?") ? "&" : "?";
    return `${url}${sep}utm_source=meta&utm_medium=social&utm_campaign=intervia_studio&utm_content=${slug}`;
  }

  public async criarAgendamento(
    dados: NovoAgendamentoStudioDto,
    ctxUsuario?: ContextoUsuarioAuditoria
  ) {
    await this.studioRepo.garantirTabelasSocialStudio();
    await this.metaRepo.garantirTabelasESeedMeta();

    const tituloInterno = this.sanitizador.sanitizarTextoPuro(dados.tituloInterno, 150);
    const legenda = this.sanitizador.sanitizarTextoPuro(dados.legenda, 2100);
    if (!tituloInterno || !legenda) {
      throw new Error("Título interno e legenda da publicação são obrigatórios.");
    }

    const contas = await this.metaRepo.listarContasGerenciadas();
    const conta =
      contas.find((c) => c.fbPageId === dados.fbPageId) || contas[0];
    const fbPageId = conta?.fbPageId || dados.fbPageId || "100118545834234";
    const igBusinessAccountId =
      dados.igBusinessAccountId !== undefined
        ? dados.igBusinessAccountId
        : conta?.igBusinessAccountId || null;

    const canais =
      Array.isArray(dados.canais) && dados.canais.length > 0
        ? dados.canais.filter((c) => ["INSTAGRAM", "FACEBOOK"].includes(c))
        : ["INSTAGRAM", "FACEBOOK"];

    const midiasSanitizadas: MidiaItemStudio[] = Array.isArray(dados.midias)
      ? dados.midias
          .filter((m) => m && typeof m.url === "string" && m.url.trim().length > 5)
          .slice(0, 10)
          .map((m, idx) => ({
            url: m.url.trim(),
            tipo: m.tipo === "VIDEO" ? "VIDEO" : "IMAGE",
            ordem: idx + 1,
            alt: m.alt ? this.sanitizador.sanitizarTextoPuro(m.alt, 140) : undefined,
          }))
      : [];

    const acao = dados.acao || "AGENDADO";
    const statusInicial =
      acao === "PUBLICAR_AGORA"
        ? "AGENDADO"
        : acao === "RASCUNHO"
        ? "RASCUNHO"
        : acao === "EM_APROVACAO"
        ? "EM_APROVACAO"
        : "AGENDADO";

    const agendadoPara =
      acao === "PUBLICAR_AGORA"
        ? new Date()
        : dados.agendadoPara
        ? new Date(dados.agendadoPara)
        : null;

    const linkComUtm = this.montarLinkComUtm(dados.linkDestino, tituloInterno);

    const criado = await bancoDeDados.socialStudioAgendamento.create({
      data: {
        fbPageId,
        igBusinessAccountId,
        tituloInterno,
        canaisJson: JSON.stringify(canais),
        formato: dados.formato || "FEED_IMAGEM",
        legenda,
        hashtags: dados.hashtags ? this.sanitizador.sanitizarTextoPuro(dados.hashtags, 600) : null,
        primeiroComentario: dados.primeiroComentario
          ? this.sanitizador.sanitizarTextoPuro(dados.primeiroComentario, 600)
          : null,
        linkDestino: dados.linkDestino ? dados.linkDestino.trim().slice(0, 480) : null,
        linkComUtm,
        midiasJson: JSON.stringify(midiasSanitizadas),
        capaReelUrl: dados.capaReelUrl ? dados.capaReelUrl.trim().slice(0, 480) : null,
        crossPostGbp: Boolean(dados.crossPostGbp),
        status: statusInicial,
        agendadoPara,
        criadoPorId: ctxUsuario?.usuarioId || null,
      },
    });

    await servicoAuditoria.registrar({
      ...ctxUsuario,
      acao: "SOCIAL_STUDIO_CRIADO",
      modulo: "META_SOCIAL",
      descricao: `Publicação "${tituloInterno}" (${criado.formato}) salva com status ${criado.status}.`,
      detalhes: { agendamentoId: criado.id, fbPageId, canais },
    });

    if (acao === "PUBLICAR_AGORA") {
      return this.publicarAgendamentoAgora(criado.id, ctxUsuario);
    }

    return {
      agendamento: this.serializar(criado),
      publicadoImediatamente: false,
      mensagem:
        statusInicial === "AGENDADO"
          ? `Publicação "${tituloInterno}" agendada com sucesso na fila automática (Cron 5 min)!`
          : `Rascunho "${tituloInterno}" salvo com sucesso.`,
    };
  }

  public async duplicarAgendamento(id: number, ctxUsuario?: ContextoUsuarioAuditoria) {
    const orig = await this.studioRepo.buscarPorId(id);
    if (!orig) throw new Error("Agendamento não encontrado.");

    const copia = await bancoDeDados.socialStudioAgendamento.create({
      data: {
        fbPageId: orig.fbPageId,
        igBusinessAccountId: orig.igBusinessAccountId,
        tituloInterno: `${orig.tituloInterno} (Cópia)`,
        canaisJson: orig.canaisJson,
        formato: orig.formato,
        legenda: orig.legenda,
        hashtags: orig.hashtags,
        primeiroComentario: orig.primeiroComentario,
        linkDestino: orig.linkDestino,
        linkComUtm: orig.linkComUtm,
        midiasJson: orig.midiasJson,
        capaReelUrl: orig.capaReelUrl,
        crossPostGbp: orig.crossPostGbp,
        status: "RASCUNHO",
        criadoPorId: ctxUsuario?.usuarioId || null,
      },
    });

    return this.serializar(copia);
  }

  public async excluirAgendamento(id: number, ctxUsuario?: ContextoUsuarioAuditoria) {
    await this.studioRepo.garantirTabelasSocialStudio();
    await bancoDeDados.socialStudioAgendamento.delete({ where: { id } });

    await servicoAuditoria.registrar({
      ...ctxUsuario,
      acao: "SOCIAL_STUDIO_EXCLUIDO",
      modulo: "META_SOCIAL",
      descricao: `Agendamento Social Studio #${id} removido.`,
    });
  }

  /**
   * Publica um agendamento imediatamente nos canais selecionados (Instagram, Facebook e opcionalmente GBP).
   */
  public async publicarAgendamentoAgora(
    id: number,
    ctxUsuario?: ContextoUsuarioAuditoria
  ) {
    const agendamento = await this.studioRepo.buscarPorId(id);
    if (!agendamento) {
      throw new Error("Agendamento não encontrado.");
    }

    const travado = await this.studioRepo.travarParaPublicacao(id);
    if (!travado) {
      throw new Error("Esta publicação já está em processamento ou já foi publicada.");
    }

    const canais: string[] = this.parseJsonSeguro(agendamento.canaisJson, ["INSTAGRAM", "FACEBOOK"]);
    const midias: MidiaItemStudio[] = this.parseJsonSeguro(agendamento.midiasJson, []);
    const textoCompleto = [agendamento.legenda, agendamento.hashtags]
      .filter(Boolean)
      .join("\n\n");

    const credGlobal = await metaAuthService.obterCredencialDecifrada();
    const tokenConta =
      (await this.metaRepo.obterTokenDecifradoDaConta(agendamento.fbPageId)) ||
      credGlobal?.accessToken ||
      credGlobal?.userAccessToken ||
      "";

    let igMediaId: string | null = null;
    let fbPostId: string | null = null;
    let gbpPostId: string | null = null;
    const erros: string[] = [];

    // 1. Publicação no Facebook Page (Graph API v27.0)
    if (canais.includes("FACEBOOK")) {
      if (!tokenConta) {
        erros.push("Facebook: Token OAuth Meta não conectado no Cofre AES-256-GCM.");
      } else {
        const resFb = await this.publicarNoFacebook(
          agendamento.id,
          agendamento.fbPageId,
          agendamento.formato,
          textoCompleto,
          agendamento.linkComUtm || agendamento.linkDestino,
          midias,
          tokenConta
        );
        if (resFb.sucesso && resFb.postId) {
          fbPostId = resFb.postId;
        } else if (resFb.erro) {
          erros.push(`Facebook: ${resFb.erro}`);
        }
      }
    }

    // 2. Publicação no Instagram Business (Graph API v27.0 — Container 2-step)
    if (canais.includes("INSTAGRAM")) {
      if (!tokenConta || !agendamento.igBusinessAccountId) {
        erros.push("Instagram: Token OAuth ou IG Business Account ID ausente.");
      } else if (midias.length === 0) {
        erros.push("Instagram exige ao menos 1 imagem ou vídeo público HTTPS.");
      } else {
        const resIg = await this.publicarNoInstagram(
          agendamento.id,
          agendamento.igBusinessAccountId,
          agendamento.formato,
          textoCompleto,
          midias,
          agendamento.capaReelUrl,
          tokenConta
        );
        if (resIg.sucesso && resIg.mediaId) {
          igMediaId = resIg.mediaId;
        } else if (resIg.erro) {
          erros.push(`Instagram: ${resIg.erro}`);
        }
      }
    }

    // 3. Cross-Post opcional no Google Business Profile (com UTM automática)
    if (agendamento.crossPostGbp) {
      try {
        const postGbp = await googleBusinessSyncService.criarPostagemComUtm(
          {
            tipoTopico: "STANDARD",
            titulo: agendamento.tituloInterno,
            resumo: agendamento.legenda,
            ctaTipo: "LEARN_MORE",
            ctaUrlDestino: agendamento.linkDestino || "https://intervia.net.br/agendamento",
            cidadeFoco: "Barra do Garças - MT",
            imagemUrl: midias[0]?.url || null,
          },
          ctxUsuario
        );
        gbpPostId = String(postGbp.id);
      } catch (err: any) {
        erros.push(`Google Business: ${err?.message || "erro ao replicar post"}`);
      }
    }

    const algumSucesso = Boolean(igMediaId || fbPostId || gbpPostId);
    const statusFinal = algumSucesso ? "PUBLICADO" : "ERRO";

    const atualizado = await bancoDeDados.socialStudioAgendamento.update({
      where: { id: agendamento.id },
      data: {
        status: statusFinal,
        publicadoEm: algumSucesso ? new Date() : null,
        igMediaIdPublicado: igMediaId,
        fbPostIdPublicado: fbPostId,
        gbpPostIdPublicado: gbpPostId,
        ultimoErro: erros.length > 0 ? erros.join(" | ").slice(0, 1500) : null,
      },
    });

    await servicoAuditoria.registrar({
      ...ctxUsuario,
      acao: algumSucesso ? "SOCIAL_STUDIO_PUBLICADO" : "SOCIAL_STUDIO_ERRO_PUBLICACAO",
      modulo: "META_SOCIAL",
      descricao: `Publicação #${agendamento.id} ("${agendamento.tituloInterno}") finalizada com status ${statusFinal}.`,
      detalhes: { igMediaId, fbPostId, gbpPostId, erros },
    });

    return {
      agendamento: this.serializar(atualizado),
      publicadoImediatamente: algumSucesso,
      erros,
      mensagem: algumSucesso
        ? `Publicação enviada com sucesso!${erros.length > 0 ? ` Avisos: ${erros.join(" | ")}` : ""}`
        : `Não foi possível publicar na Meta API: ${erros.join(" | ")}`,
    };
  }

  /**
   * Worker acionado pelo Cron Job (a cada 5 min na Hostinger) para publicar agendamentos vencidos.
   */
  public async processarFilaCron() {
    const pendentes = await this.studioRepo.buscarPendentesParaPublicacao(new Date());
    let publicados = 0;
    let falhas = 0;

    for (const item of pendentes) {
      try {
        const res = await this.publicarAgendamentoAgora(item.id, {
          usuarioNome: "CRON_SOCIAL_STUDIO_5MIN",
        });
        if (res.publicadoImediatamente) publicados++;
        else falhas++;
      } catch {
        falhas++;
      }
    }

    return {
      processados: pendentes.length,
      publicados,
      falhas,
      timestamp: new Date().toISOString(),
    };
  }

  private async publicarNoFacebook(
    agendamentoId: number,
    fbPageId: string,
    formato: string,
    mensagem: string,
    link: string | null,
    midias: MidiaItemStudio[],
    token: string
  ): Promise<{ sucesso: boolean; postId?: string; erro?: string }> {
    try {
      const primeira = midias[0];
      let endpoint = `https://graph.facebook.com/${VERSAO_META_GRAPH_API}/${encodeURIComponent(
        fbPageId
      )}/feed`;
      const body: Record<string, string> = { access_token: token };

      if (primeira && primeira.tipo === "VIDEO") {
        endpoint = `https://graph.facebook.com/${VERSAO_META_GRAPH_API}/${encodeURIComponent(
          fbPageId
        )}/videos`;
        body.file_url = primeira.url;
        body.description = mensagem;
      } else if (primeira && primeira.tipo === "IMAGE") {
        endpoint = `https://graph.facebook.com/${VERSAO_META_GRAPH_API}/${encodeURIComponent(
          fbPageId
        )}/photos`;
        body.url = primeira.url;
        body.caption = link ? `${mensagem}\n\n🔗 ${link}` : mensagem;
      } else {
        body.message = mensagem;
        if (link) body.link = link;
      }

      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: new URLSearchParams(body),
      });
      const json = (await res.json().catch(() => ({}))) as any;

      await this.studioRepo.registrarLogExecucao({
        agendamentoId,
        canal: "FACEBOOK",
        etapa: `PUBLISH_${formato}`,
        sucesso: res.ok,
        codigoHttp: res.status,
        detalhe: json,
      });

      if (!res.ok) {
        return { sucesso: false, erro: json?.error?.message || `HTTP ${res.status}` };
      }
      return { sucesso: true, postId: String(json.post_id || json.id || "") };
    } catch (err: any) {
      return { sucesso: false, erro: err?.message || "Erro de rede Facebook API" };
    }
  }

  private async publicarNoInstagram(
    agendamentoId: number,
    igUserId: string,
    formato: string,
    caption: string,
    midias: MidiaItemStudio[],
    capaReelUrl: string | null,
    token: string
  ): Promise<{ sucesso: boolean; mediaId?: string; erro?: string }> {
    try {
      let creationId = "";

      if (formato === "CAROUSEL" && midias.length >= 2) {
        // Etapa 1: cria containers filhos
        const childrenIds: string[] = [];
        for (const item of midias.slice(0, 10)) {
          const paramsItem: Record<string, string> = {
            is_carousel_item: "true",
            access_token: token,
          };
          if (item.tipo === "VIDEO") {
            paramsItem.media_type = "VIDEO";
            paramsItem.video_url = item.url;
          } else {
            paramsItem.image_url = item.url;
          }
          const rChild = await fetch(
            `https://graph.facebook.com/${VERSAO_META_GRAPH_API}/${encodeURIComponent(igUserId)}/media`,
            { method: "POST", body: new URLSearchParams(paramsItem) }
          );
          const jChild = (await rChild.json().catch(() => ({}))) as any;
          if (!rChild.ok || !jChild.id) {
            return {
              sucesso: false,
              erro: jChild?.error?.message || "Falha ao criar item de carrossel no Instagram.",
            };
          }
          childrenIds.push(String(jChild.id));
        }

        // Etapa 2: cria container pai CAROUSEL
        const rParent = await fetch(
          `https://graph.facebook.com/${VERSAO_META_GRAPH_API}/${encodeURIComponent(igUserId)}/media`,
          {
            method: "POST",
            body: new URLSearchParams({
              media_type: "CAROUSEL",
              children: childrenIds.join(","),
              caption,
              access_token: token,
            }),
          }
        );
        const jParent = (await rParent.json().catch(() => ({}))) as any;
        if (!rParent.ok || !jParent.id) {
          return {
            sucesso: false,
            erro: jParent?.error?.message || "Falha ao criar container Carrossel.",
          };
        }
        creationId = String(jParent.id);
      } else {
        const midia = midias[0];
        const params: Record<string, string> = { access_token: token };

        if (formato === "REELS" || midia.tipo === "VIDEO") {
          params.media_type = formato === "STORIES" ? "STORIES" : "REELS";
          params.video_url = midia.url;
          if (formato !== "STORIES") {
            params.caption = caption;
            params.share_to_feed = "true";
            if (capaReelUrl) params.cover_url = capaReelUrl;
          }
        } else if (formato === "STORIES") {
          params.media_type = "STORIES";
          params.image_url = midia.url;
        } else {
          params.image_url = midia.url;
          params.caption = caption;
        }

        const rContainer = await fetch(
          `https://graph.facebook.com/${VERSAO_META_GRAPH_API}/${encodeURIComponent(igUserId)}/media`,
          { method: "POST", body: new URLSearchParams(params) }
        );
        const jContainer = (await rContainer.json().catch(() => ({}))) as any;
        await this.studioRepo.registrarLogExecucao({
          agendamentoId,
          canal: "INSTAGRAM",
          etapa: "CRIAR_CONTAINER",
          sucesso: rContainer.ok,
          codigoHttp: rContainer.status,
          detalhe: jContainer,
        });

        if (!rContainer.ok || !jContainer.id) {
          return {
            sucesso: false,
            erro: jContainer?.error?.message || `HTTP ${rContainer.status} ao criar container IG.`,
          };
        }
        creationId = String(jContainer.id);
      }

      // Polling para processamento de vídeo/Reels (até ~36s)
      if (formato === "REELS" || midias.some((m) => m.tipo === "VIDEO")) {
        for (let tentativa = 0; tentativa < 12; tentativa++) {
          await new Promise((r) => setTimeout(r, 3000));
          const rStatus = await fetch(
            `https://graph.facebook.com/${VERSAO_META_GRAPH_API}/${encodeURIComponent(
              creationId
            )}?fields=status_code,status&access_token=${encodeURIComponent(token)}`
          );
          const jStatus = (await rStatus.json().catch(() => ({}))) as any;
          if (jStatus?.status_code === "FINISHED") break;
          if (jStatus?.status_code === "ERROR") {
            return {
              sucesso: false,
              erro: `Instagram retornou status ERROR ao processar vídeo${jStatus?.status ? `: ${jStatus.status}` : "."}`,
            };
          }
        }
      }

      // Etapa Final: media_publish
      const rPublish = await fetch(
        `https://graph.facebook.com/${VERSAO_META_GRAPH_API}/${encodeURIComponent(
          igUserId
        )}/media_publish`,
        {
          method: "POST",
          body: new URLSearchParams({
            creation_id: creationId,
            access_token: token,
          }),
        }
      );
      const jPublish = (await rPublish.json().catch(() => ({}))) as any;

      await this.studioRepo.registrarLogExecucao({
        agendamentoId,
        canal: "INSTAGRAM",
        etapa: "MEDIA_PUBLISH",
        sucesso: rPublish.ok,
        codigoHttp: rPublish.status,
        detalhe: jPublish,
      });

      if (!rPublish.ok || !jPublish.id) {
        return {
          sucesso: false,
          erro: jPublish?.error?.message || `HTTP ${rPublish.status} ao publicar mídia no IG.`,
        };
      }
      return { sucesso: true, mediaId: String(jPublish.id) };
    } catch (err: any) {
      return { sucesso: false, erro: err?.message || "Erro de rede Instagram API" };
    }
  }

  /**
   * Lista comentários reais de uma publicação (Instagram ou Facebook) para moderação.
   */
  public async listarComentariosPost(fbPageId: string, mediaId: string) {
    const credGlobal = await metaAuthService.obterCredencialDecifrada();
    const token =
      (await this.metaRepo.obterTokenDecifradoDaConta(fbPageId)) ||
      credGlobal?.accessToken ||
      credGlobal?.userAccessToken ||
      "";

    if (!token) {
      return {
        conectado: false,
        comentarios: [],
        mensagem: "Conecte o token OAuth 2.0 na aba 4 para carregar comentários ao vivo.",
      };
    }

    try {
      const url = `https://graph.facebook.com/${VERSAO_META_GRAPH_API}/${encodeURIComponent(
        mediaId
      )}/comments?fields=id,text,username,from,timestamp,like_count,hidden&limit=30&access_token=${encodeURIComponent(
        token
      )}`;
      const res = await fetch(url);
      const json = (await res.json().catch(() => ({}))) as any;
      if (!res.ok) {
        return {
          conectado: false,
          comentarios: [],
          mensagem: json?.error?.message || `HTTP ${res.status}`,
        };
      }

      const lista = Array.isArray(json?.data) ? json.data : [];
      return {
        conectado: true,
        comentarios: lista.map((c: any) => ({
          id: String(c.id),
          autor: this.sanitizador.sanitizarTextoPuro(
            c.username || c.from?.name || "Usuário",
            100
          ),
          texto: this.sanitizador.sanitizarTextoPuro(c.text || c.message || "", 800),
          curtidas: Number(c.like_count || 0),
          oculto: Boolean(c.hidden),
          data: c.timestamp || null,
        })),
      };
    } catch (err: any) {
      return { conectado: false, comentarios: [], mensagem: err?.message || "Erro de rede." };
    }
  }

  /**
   * Responde a um comentário diretamente na Meta Graph API v27.0.
   */
  public async responderComentario(
    fbPageId: string,
    commentId: string,
    mensagemTexto: string,
    ctxUsuario?: ContextoUsuarioAuditoria
  ) {
    const respostaLimpa = this.sanitizador.sanitizarTextoPuro(mensagemTexto, 800);
    if (!respostaLimpa) throw new Error("Escreva uma resposta válida.");

    const credGlobal = await metaAuthService.obterCredencialDecifrada();
    const token =
      (await this.metaRepo.obterTokenDecifradoDaConta(fbPageId)) ||
      credGlobal?.accessToken ||
      credGlobal?.userAccessToken ||
      "";
    if (!token) throw new Error("Token OAuth Meta não disponível no Cofre AES-256-GCM.");

    const res = await fetch(
      `https://graph.facebook.com/${VERSAO_META_GRAPH_API}/${encodeURIComponent(commentId)}/replies`,
      {
        method: "POST",
        body: new URLSearchParams({
          message: respostaLimpa,
          access_token: token,
        }),
      }
    );
    const json = (await res.json().catch(() => ({}))) as any;
    if (!res.ok) {
      throw new Error(json?.error?.message || `Meta API retornou HTTP ${res.status}.`);
    }

    await servicoAuditoria.registrar({
      ...ctxUsuario,
      acao: "SOCIAL_STUDIO_COMENTARIO_RESPONDIDO",
      modulo: "META_SOCIAL",
      descricao: `Comentário ${commentId} respondido via Social Studio.`,
    });

    return { sucesso: true, replyId: String(json.id || "") };
  }

  public serializar(item: any) {
    return {
      ...item,
      canais: this.parseJsonSeguro(item.canaisJson, ["INSTAGRAM", "FACEBOOK"]),
      midias: this.parseJsonSeguro(item.midiasJson, []),
    };
  }

  private parseJsonSeguro<T>(raw: string | null | undefined, fallback: T): T {
    if (!raw) return fallback;
    try {
      return JSON.parse(raw) as T;
    } catch {
      return fallback;
    }
  }
}

export const metaPublishingService = new MetaPublishingService();
