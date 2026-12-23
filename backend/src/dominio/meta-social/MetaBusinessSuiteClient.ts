import { VERSAO_META_GRAPH_API } from "./MetaAuthService";

export interface ItemConteudoSuiteDto {
  id: string;
  plataforma: "INSTAGRAM" | "FACEBOOK";
  tipo: "REELS" | "VIDEO" | "CAROUSEL" | "IMAGE" | "TEXT";
  legenda: string;
  thumbnailUrl: string | null;
  mediaUrl: string | null;
  permalink: string;
  publicadoEm: string;
  curtidas: number;
  comentarios: number;
  compartilhamentos: number;
}

export interface StoryAtivoSuiteDto {
  id: string;
  plataforma: "INSTAGRAM";
  mediaType: string;
  mediaUrl: string | null;
  thumbnailUrl: string | null;
  permalink: string;
  publicadoEm: string;
  horasRestantes: number;
}

export interface MencaoSuiteDto {
  id: string;
  username: string;
  mediaType: string;
  legenda: string;
  thumbnailUrl: string | null;
  mediaUrl: string | null;
  permalink: string;
  publicadoEm: string;
  curtidas: number;
  comentarios: number;
}

export interface ComentarioSuiteDto {
  id: string;
  autor: string;
  texto: string;
  criadoEm: string;
  curtidas: number;
}

/**
 * Cliente POO para a Central de Conteúdo estilo Meta Business Suite (Graph API v27.0):
 * - Posts e Reels (Instagram + Facebook Page) com miniaturas reais
 * - Stories Ativos (24h)
 * - Feed e Grade 3x3 (FB x IG)
 * - Menções e Marcações (@tags)
 * - Leitura e Resposta de Comentários ao vivo
 */
export class MetaBusinessSuiteClient {
  private async fetchJsonSeguro(
    url: string,
    init?: RequestInit,
    timeoutMs = 12000
  ): Promise<{ ok: boolean; status: number; data: any }> {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    try {
      const res = await fetch(url, { ...init, signal: controller.signal });
      const data = await res.json().catch(() => ({}));
      return { ok: res.ok, status: res.status, data };
    } catch (err: any) {
      return { ok: false, status: 0, data: { error: { message: err?.message || "timeout" } } };
    } finally {
      clearTimeout(timer);
    }
  }

  public async obterCentralConteudo(
    fbPageId: string,
    igBusinessAccountId: string | null,
    pageAccessToken: string
  ): Promise<{
    sucessoApi: boolean;
    postsEReels: ItemConteudoSuiteDto[];
    storiesAtivos: StoryAtivoSuiteDto[];
    mencoes: MencaoSuiteDto[];
  }> {
    if (!pageAccessToken) {
      return { sucessoApi: false, postsEReels: [], storiesAtivos: [], mencoes: [] };
    }

    const tokenEnc = encodeURIComponent(pageAccessToken);

    const promessaIgPosts = igBusinessAccountId
      ? this.fetchJsonSeguro(
          `https://graph.facebook.com/${VERSAO_META_GRAPH_API}/${encodeURIComponent(
            igBusinessAccountId
          )}/media?fields=${encodeURIComponent(
            "id,caption,media_type,media_product_type,media_url,thumbnail_url,permalink,timestamp,like_count,comments_count"
          )}&limit=30&access_token=${tokenEnc}`
        )
      : Promise.resolve({ ok: false, status: 0, data: {} });

    const promessaFbPosts = this.fetchJsonSeguro(
      `https://graph.facebook.com/${VERSAO_META_GRAPH_API}/${encodeURIComponent(
        fbPageId
      )}/published_posts?fields=${encodeURIComponent(
        "id,message,full_picture,permalink_url,created_time,shares,reactions.summary(total_count),comments.summary(total_count),attachments{media_type}"
      )}&limit=25&access_token=${tokenEnc}`
    );

    const promessaStories = igBusinessAccountId
      ? this.fetchJsonSeguro(
          `https://graph.facebook.com/${VERSAO_META_GRAPH_API}/${encodeURIComponent(
            igBusinessAccountId
          )}/stories?fields=${encodeURIComponent(
            "id,media_type,media_url,thumbnail_url,permalink,timestamp"
          )}&limit=20&access_token=${tokenEnc}`
        )
      : Promise.resolve({ ok: false, status: 0, data: {} });

    const promessaMencoes = igBusinessAccountId
      ? this.fetchJsonSeguro(
          `https://graph.facebook.com/${VERSAO_META_GRAPH_API}/${encodeURIComponent(
            igBusinessAccountId
          )}/tags?fields=${encodeURIComponent(
            "id,caption,media_type,media_url,thumbnail_url,permalink,timestamp,username,like_count,comments_count"
          )}&limit=24&access_token=${tokenEnc}`
        )
      : Promise.resolve({ ok: false, status: 0, data: {} });

    const [resIg, resFb, resStories, resMencoes] = await Promise.all([
      promessaIgPosts,
      promessaFbPosts,
      promessaStories,
      promessaMencoes,
    ]);

    const postsEReels: ItemConteudoSuiteDto[] = [];

    if (resIg.ok && Array.isArray(resIg.data?.data)) {
      for (const m of resIg.data.data) {
        const prod = String(m.media_product_type || "").toUpperCase();
        const mtype = String(m.media_type || "").toUpperCase();
        let tipo: ItemConteudoSuiteDto["tipo"] = "IMAGE";
        if (prod === "REELS") tipo = "REELS";
        else if (mtype === "VIDEO") tipo = "VIDEO";
        else if (mtype === "CAROUSEL_ALBUM") tipo = "CAROUSEL";

        postsEReels.push({
          id: String(m.id || ""),
          plataforma: "INSTAGRAM",
          tipo,
          legenda: String(m.caption || "(Sem legenda)"),
          thumbnailUrl: m.thumbnail_url || (mtype !== "VIDEO" ? m.media_url : null) || null,
          mediaUrl: m.media_url || null,
          permalink: String(m.permalink || "https://www.instagram.com/"),
          publicadoEm: String(m.timestamp || new Date().toISOString()),
          curtidas: Number(m.like_count || 0),
          comentarios: Number(m.comments_count || 0),
          compartilhamentos: 0,
        });
      }
    }

    if (resFb.ok && Array.isArray(resFb.data?.data)) {
      for (const p of resFb.data.data) {
        const attType = String(p?.attachments?.data?.[0]?.media_type || "").toLowerCase();
        let tipo: ItemConteudoSuiteDto["tipo"] = p.full_picture ? "IMAGE" : "TEXT";
        if (attType.includes("video")) tipo = "REELS";
        else if (attType.includes("album")) tipo = "CAROUSEL";

        postsEReels.push({
          id: String(p.id || ""),
          plataforma: "FACEBOOK",
          tipo,
          legenda: String(p.message || "(Publicação sem texto)"),
          thumbnailUrl: p.full_picture || null,
          mediaUrl: p.full_picture || null,
          permalink: String(p.permalink_url || `https://www.facebook.com/${fbPageId}`),
          publicadoEm: String(p.created_time || new Date().toISOString()),
          curtidas: Number(p?.reactions?.summary?.total_count || 0),
          comentarios: Number(p?.comments?.summary?.total_count || 0),
          compartilhamentos: Number(p?.shares?.count || 0),
        });
      }
    }

    postsEReels.sort(
      (a, b) => new Date(b.publicadoEm).getTime() - new Date(a.publicadoEm).getTime()
    );

    const storiesAtivos: StoryAtivoSuiteDto[] = [];
    if (resStories.ok && Array.isArray(resStories.data?.data)) {
      const agora = Date.now();
      for (const s of resStories.data.data) {
        const pubMs = new Date(s.timestamp || agora).getTime();
        const expiraMs = pubMs + 24 * 3600 * 1000;
        const horasRestantes = Math.max(0, Math.round((expiraMs - agora) / 3600000));
        storiesAtivos.push({
          id: String(s.id || ""),
          plataforma: "INSTAGRAM",
          mediaType: String(s.media_type || "IMAGE"),
          mediaUrl: s.media_url || null,
          thumbnailUrl: s.thumbnail_url || (s.media_type !== "VIDEO" ? s.media_url : null) || null,
          permalink: String(s.permalink || "https://www.instagram.com/"),
          publicadoEm: String(s.timestamp || new Date().toISOString()),
          horasRestantes,
        });
      }
    }

    const mencoes: MencaoSuiteDto[] = [];
    if (resMencoes.ok && Array.isArray(resMencoes.data?.data)) {
      for (const t of resMencoes.data.data) {
        mencoes.push({
          id: String(t.id || ""),
          username: t.username ? `@${String(t.username).replace(/^@/, "")}` : "@usuario",
          mediaType: String(t.media_type || "IMAGE"),
          legenda: String(t.caption || ""),
          thumbnailUrl: t.thumbnail_url || (t.media_type !== "VIDEO" ? t.media_url : null) || null,
          mediaUrl: t.media_url || null,
          permalink: String(t.permalink || "https://www.instagram.com/"),
          publicadoEm: String(t.timestamp || new Date().toISOString()),
          curtidas: Number(t.like_count || 0),
          comentarios: Number(t.comments_count || 0),
        });
      }
    }

    return {
      sucessoApi: resIg.ok || resFb.ok || resStories.ok || resMencoes.ok,
      postsEReels,
      storiesAtivos,
      mencoes,
    };
  }

  public async listarComentarios(
    mediaId: string,
    plataforma: "INSTAGRAM" | "FACEBOOK",
    pageAccessToken: string
  ): Promise<{ ok: boolean; comentarios: ComentarioSuiteDto[]; erro?: string }> {
    const campos =
      plataforma === "INSTAGRAM"
        ? "id,text,username,timestamp,like_count"
        : "id,message,from,created_time,like_count";

    const res = await this.fetchJsonSeguro(
      `https://graph.facebook.com/${VERSAO_META_GRAPH_API}/${encodeURIComponent(
        mediaId
      )}/comments?fields=${encodeURIComponent(campos)}&limit=50&access_token=${encodeURIComponent(
        pageAccessToken
      )}`
    );

    if (!res.ok) {
      return {
        ok: false,
        comentarios: [],
        erro: res.data?.error?.message || `HTTP ${res.status}`,
      };
    }

    const comentarios: ComentarioSuiteDto[] = (
      Array.isArray(res.data?.data) ? res.data.data : []
    ).map((c: any) => ({
      id: String(c.id || ""),
      autor:
        plataforma === "INSTAGRAM"
          ? `@${String(c.username || "usuario").replace(/^@/, "")}`
          : String(c.from?.name || "Usuário Facebook"),
      texto: String(c.text || c.message || ""),
      criadoEm: String(c.timestamp || c.created_time || new Date().toISOString()),
      curtidas: Number(c.like_count || 0),
    }));

    return { ok: true, comentarios };
  }

  public async responderComentario(
    commentId: string,
    mensagem: string,
    plataforma: "INSTAGRAM" | "FACEBOOK",
    pageAccessToken: string
  ): Promise<{ ok: boolean; replyId?: string; erro?: string }> {
    const endpoint =
      plataforma === "INSTAGRAM"
        ? `https://graph.facebook.com/${VERSAO_META_GRAPH_API}/${encodeURIComponent(
            commentId
          )}/replies`
        : `https://graph.facebook.com/${VERSAO_META_GRAPH_API}/${encodeURIComponent(
            commentId
          )}/comments`;

    const res = await this.fetchJsonSeguro(endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        message: mensagem.trim(),
        access_token: pageAccessToken,
      }),
    });

    if (!res.ok) {
      return {
        ok: false,
        erro: res.data?.error?.message || `HTTP ${res.status}`,
      };
    }

    return { ok: true, replyId: String(res.data?.id || "") };
  }
}

export const metaBusinessSuiteClient = new MetaBusinessSuiteClient();
