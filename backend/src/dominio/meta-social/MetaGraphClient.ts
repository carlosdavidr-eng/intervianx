import { VERSAO_META_GRAPH_API } from "./MetaAuthService";

export interface ContaMetaDescobertaDto {
  fbPageId: string;
  fbPageName: string;
  fbSeguidores: number;
  fbPictureUrl: string | null;
  pageAccessToken: string;
  igBusinessAccountId: string | null;
  igUsername: string | null;
  igName: string | null;
  igSeguidores: number;
  igMediaCount: number;
}

export interface MetricaDiariaMetaDto {
  fbPageId: string;
  dataReferencia: string;
  igAlcance: number;
  igImpressoes: number;
  igEngajamento: number;
  igSalvamentos: number;
  igCompartilhamentos: number;
  igCliquesSite: number;
  igNovosSeguidores: number;
  fbAlcance: number;
  fbImpressoes: number;
  fbEngajamento: number;
  fbCliquesSite: number;
  fbNovosSeguidores: number;
  origemDados?: string;
}

export interface PublicacaoMetaDto {
  fbPageId: string;
  mediaId: string;
  plataforma: "INSTAGRAM" | "FACEBOOK";
  tipoFormato: "REELS" | "CAROUSEL_ALBUM" | "IMAGE" | "VIDEO";
  legenda: string;
  permalink: string;
  thumbnailUrl?: string | null;
  alcance: number;
  impressoes: number;
  curtidas: number;
  comentarios: number;
  salvamentos: number;
  compartilhamentos: number;
  cliquesLink: number;
  taxaEngajamento: number;
  cidadeDestaque: string;
  publicadoEm: Date;
}

export interface DemografiaCidadeMetaDto {
  fbPageId: string;
  cidadeUf: string;
  seguidoresTotal: number;
  alcanceEstimado: number;
  percentualPublico: number;
  faixaEtariaDominante: string;
}

/**
 * Classe POO: MetaGraphClient
 * Cliente HTTP multi-conta para a Meta Graph API v27.0.
 * Descobre automaticamente todas as Páginas do Facebook e Contas Instagram Business
 * administradas pelo usuário e extrai métricas reais diárias, publicações e demografia.
 */
export class MetaGraphClient {
  private async fetchJsonSeguro(url: string, timeoutMs = 9000): Promise<{ ok: boolean; status: number; data: any }> {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    try {
      const res = await fetch(url, { signal: controller.signal });
      clearTimeout(timer);
      const data = await res.json().catch(() => ({}));
      return { ok: res.ok, status: res.status, data };
    } catch (err: any) {
      clearTimeout(timer);
      return { ok: false, status: 0, data: { error: { message: err?.message || "Erro de rede" } } };
    }
  }

  /**
   * Descobre TODAS as páginas do Facebook e contas Instagram Business administradas pelo token.
   */
  public async listarTodasContasAdministradas(
    userAccessToken: string
  ): Promise<{ sucessoApi: boolean; contas: ContaMetaDescobertaDto[]; erro?: string }> {
    if (!userAccessToken) {
      return { sucessoApi: false, contas: [], erro: "Token de acesso não informado." };
    }

    const fields =
      "id,name,fan_count,followers_count,access_token,picture{url},instagram_business_account{id,username,name,followers_count,media_count,profile_picture_url}";
    const url = `https://graph.facebook.com/${VERSAO_META_GRAPH_API}/me/accounts?fields=${encodeURIComponent(
      fields
    )}&limit=100&access_token=${encodeURIComponent(userAccessToken)}`;

    const res = await this.fetchJsonSeguro(url);
    if (!res.ok) {
      return {
        sucessoApi: false,
        contas: [],
        erro: res.data?.error?.message || `HTTP ${res.status}`,
      };
    }

    const paginas = Array.isArray(res.data?.data) ? res.data.data : [];
    const contas: ContaMetaDescobertaDto[] = paginas.map((p: any) => {
      const ig = p.instagram_business_account || null;
      return {
        fbPageId: String(p.id),
        fbPageName: String(p.name || `Página ${p.id}`),
        fbSeguidores: Number(p.followers_count ?? p.fan_count ?? 0),
        fbPictureUrl: p.picture?.data?.url || null,
        pageAccessToken: String(p.access_token || userAccessToken),
        igBusinessAccountId: ig?.id ? String(ig.id) : null,
        igUsername: ig?.username ? `@${String(ig.username).replace(/^@/, "")}` : null,
        igName: ig?.name ? String(ig.name) : null,
        igSeguidores: Number(ig?.followers_count ?? 0),
        igMediaCount: Number(ig?.media_count ?? 0),
      };
    });

    return { sucessoApi: true, contas };
  }

  /**
   * Busca série temporal diária real (Instagram + Facebook) para uma conta específica.
   * Suporta janelas de 7, 30, 90 dias ou intervalo personalizado (divide em blocos de 28 dias
   * para respeitar o limite máximo por chamada da Meta Graph API v27.0).
   */
  public async buscarMetricasDiariasConta(
    fbPageId: string,
    igBusinessAccountId: string | null,
    pageAccessToken: string,
    dias = 30,
    dataInicio?: string,
    dataFim?: string
  ): Promise<{ sucessoApi: boolean; metricas: MetricaDiariaMetaDto[] }> {
    if (!pageAccessToken) return { sucessoApi: false, metricas: [] };

    const agoraSec = Math.floor(Date.now() / 1000);
    let fimSec = agoraSec;
    let inicioSec = agoraSec - Math.min(365, Math.max(1, dias)) * 86400;

    if (dataInicio && /^\d{4}-\d{2}-\d{2}$/.test(dataInicio)) {
      const tsInicio = Math.floor(new Date(`${dataInicio}T00:00:00Z`).getTime() / 1000);
      if (Number.isFinite(tsInicio)) inicioSec = tsInicio;
    }
    if (dataFim && /^\d{4}-\d{2}-\d{2}$/.test(dataFim)) {
      const tsFim = Math.floor(new Date(`${dataFim}T23:59:59Z`).getTime() / 1000);
      if (Number.isFinite(tsFim)) fimSec = Math.min(agoraSec, tsFim);
    }
    if (inicioSec >= fimSec) {
      inicioSec = fimSec - 7 * 86400;
    }

    const mapa = new Map<string, MetricaDiariaMetaDto>();

    const garantirDia = (dataIso: string): MetricaDiariaMetaDto => {
      let item = mapa.get(dataIso);
      if (!item) {
        item = {
          fbPageId,
          dataReferencia: dataIso,
          igAlcance: 0,
          igImpressoes: 0,
          igEngajamento: 0,
          igSalvamentos: 0,
          igCompartilhamentos: 0,
          igCliquesSite: 0,
          igNovosSeguidores: 0,
          fbAlcance: 0,
          fbImpressoes: 0,
          fbEngajamento: 0,
          fbCliquesSite: 0,
          fbNovosSeguidores: 0,
          origemDados: "GRAPH_API_V27",
        };
        mapa.set(dataIso, item);
      }
      return item;
    };

    let obteveAlgum = false;

    // Divide em blocos de 28 dias (limite seguro da IG Insights API é 30 dias por chamada)
    const tamanhoBlocoSec = 28 * 86400;
    const blocos: Array<{ since: number; until: number }> = [];
    let cursor = inicioSec;
    while (cursor < fimSec && blocos.length < 14) {
      const prox = Math.min(fimSec, cursor + tamanhoBlocoSec);
      blocos.push({ since: cursor, until: prox });
      cursor = prox;
    }

    for (const bloco of blocos) {
      // 1. Instagram Daily Insights (reach, follower_count)
      if (igBusinessAccountId) {
        const urlIg = `https://graph.facebook.com/${VERSAO_META_GRAPH_API}/${encodeURIComponent(
          igBusinessAccountId
        )}/insights?metric=reach,follower_count&period=day&since=${bloco.since}&until=${bloco.until}&access_token=${encodeURIComponent(
          pageAccessToken
        )}`;
        const resIg = await this.fetchJsonSeguro(urlIg);
        if (resIg.ok && Array.isArray(resIg.data?.data)) {
          obteveAlgum = true;
          for (const serie of resIg.data.data) {
            const nome = String(serie.name || "");
            for (const v of serie.values || []) {
              const dataIso = String(v.end_time || "").slice(0, 10);
              if (!dataIso) continue;
              const dia = garantirDia(dataIso);
              const val = Number(v.value || 0);
              if (nome === "reach") {
                dia.igAlcance = val;
                dia.igImpressoes = Math.max(dia.igImpressoes, val);
              } else if (nome === "follower_count") {
                dia.igNovosSeguidores = val;
              }
            }
          }
        }
      }

      // 2. Facebook Page Daily Insights (page_views_total, page_post_engagements, page_daily_follows)
      const urlFb = `https://graph.facebook.com/${VERSAO_META_GRAPH_API}/${encodeURIComponent(
        fbPageId
      )}/insights?metric=page_views_total,page_post_engagements,page_daily_follows&period=day&since=${bloco.since}&until=${bloco.until}&access_token=${encodeURIComponent(
        pageAccessToken
      )}`;
      const resFb = await this.fetchJsonSeguro(urlFb);
      if (resFb.ok && Array.isArray(resFb.data?.data)) {
        obteveAlgum = true;
        for (const serie of resFb.data.data) {
          const nome = String(serie.name || "");
          for (const v of serie.values || []) {
            const dataIso = String(v.end_time || "").slice(0, 10);
            if (!dataIso) continue;
            const dia = garantirDia(dataIso);
            const val = Number(v.value || 0);
            if (nome === "page_views_total") {
              dia.fbImpressoes = val;
              dia.fbAlcance = Math.max(dia.fbAlcance, val);
            } else if (nome === "page_post_engagements") {
              dia.fbEngajamento = val;
            } else if (nome === "page_daily_follows") {
              dia.fbNovosSeguidores = val;
            }
          }
        }
      }
    }

    return {
      sucessoApi: obteveAlgum && mapa.size > 0,
      metricas: Array.from(mapa.values()),
    };
  }

  /**
   * Busca publicações reais do Instagram (Reels, Carrosséis, Posts) com métricas por mídia.
   */
  public async buscarPublicacoesConta(
    fbPageId: string,
    igBusinessAccountId: string | null,
    pageAccessToken: string
  ): Promise<{ sucessoApi: boolean; publicacoes: PublicacaoMetaDto[]; erro?: string }> {
    if (!pageAccessToken || !igBusinessAccountId) {
      return { sucessoApi: false, publicacoes: [] };
    }

    const fields =
      "id,caption,media_type,media_product_type,permalink,thumbnail_url,media_url,timestamp,like_count,comments_count";
    const url = `https://graph.facebook.com/${VERSAO_META_GRAPH_API}/${encodeURIComponent(
      igBusinessAccountId
    )}/media?fields=${encodeURIComponent(fields)}&limit=20&access_token=${encodeURIComponent(
      pageAccessToken
    )}`;

    const res = await this.fetchJsonSeguro(url);
    if (!res.ok) {
      return {
        sucessoApi: false,
        publicacoes: [],
        erro: res.data?.error?.message || `HTTP ${res.status}`,
      };
    }

    const itens = Array.isArray(res.data?.data) ? res.data.data : [];
    const publicacoes: PublicacaoMetaDto[] = [];

    for (const item of itens) {
      const curtidas = Number(item.like_count || 0);
      const comentarios = Number(item.comments_count || 0);
      let alcance = 0;
      let salvamentos = 0;
      let compartilhamentos = 0;

      // Consulta insights individuais de alcance/salvamentos/compartilhamentos para cada mídia
      const resIns = await this.fetchJsonSeguro(
        `https://graph.facebook.com/${VERSAO_META_GRAPH_API}/${encodeURIComponent(
          item.id
        )}/insights?metric=reach,saved,shares&access_token=${encodeURIComponent(pageAccessToken)}`,
        4000
      );
      if (resIns.ok && Array.isArray(resIns.data?.data)) {
        for (const m of resIns.data.data) {
          const val = Number(m?.values?.[0]?.value || 0);
          if (m.name === "reach") alcance = val;
          else if (m.name === "saved") salvamentos = val;
          else if (m.name === "shares") compartilhamentos = val;
        }
      }

      const interacoes = curtidas + comentarios + salvamentos + compartilhamentos;
      const taxa = alcance > 0 ? Number(((interacoes / alcance) * 100).toFixed(2)) : 0;

      let formato: PublicacaoMetaDto["tipoFormato"] = "IMAGE";
      if (item.media_product_type === "REELS" || item.media_type === "VIDEO") {
        formato = "REELS";
      } else if (item.media_type === "CAROUSEL_ALBUM") {
        formato = "CAROUSEL_ALBUM";
      }

      publicacoes.push({
        fbPageId,
        mediaId: String(item.id),
        plataforma: "INSTAGRAM",
        tipoFormato: formato,
        legenda: String(item.caption || "Publicação Instagram"),
        permalink: String(item.permalink || "https://www.instagram.com/"),
        thumbnailUrl: item.thumbnail_url || item.media_url || null,
        alcance,
        impressoes: alcance,
        curtidas,
        comentarios,
        salvamentos,
        compartilhamentos,
        cliquesLink: 0,
        taxaEngajamento: taxa,
        cidadeDestaque: "Barra do Garças - MT",
        publicadoEm: item.timestamp ? new Date(item.timestamp) : new Date(),
      });
    }

    return { sucessoApi: true, publicacoes };
  }

  /**
   * Busca demografia real por cidade do público no Instagram.
   */
  public async buscarDemografiaCidadesConta(
    fbPageId: string,
    igBusinessAccountId: string | null,
    pageAccessToken: string
  ): Promise<{ sucessoApi: boolean; cidades: DemografiaCidadeMetaDto[] }> {
    if (!pageAccessToken || !igBusinessAccountId) {
      return { sucessoApi: false, cidades: [] };
    }

    const url = `https://graph.facebook.com/${VERSAO_META_GRAPH_API}/${encodeURIComponent(
      igBusinessAccountId
    )}/insights?metric=follower_demographics&period=lifetime&metric_type=total_value&breakdown=city&access_token=${encodeURIComponent(
      pageAccessToken
    )}`;

    const res = await this.fetchJsonSeguro(url);
    if (!res.ok) return { sucessoApi: false, cidades: [] };

    const results = res.data?.data?.[0]?.total_value?.breakdowns?.[0]?.results || [];
    if (!Array.isArray(results) || results.length === 0) {
      return { sucessoApi: false, cidades: [] };
    }

    const somaTotal = results.reduce((acc: number, r: any) => acc + Number(r?.value || 0), 0);
    const cidades: DemografiaCidadeMetaDto[] = results
      .sort((a: any, b: any) => Number(b?.value || 0) - Number(a?.value || 0))
      .slice(0, 10)
      .map((r: any) => {
        const val = Number(r?.value || 0);
        return {
          fbPageId,
          cidadeUf: String(r?.dimension_values?.[0] || "Barra do Garças, MT"),
          seguidoresTotal: val,
          alcanceEstimado: val,
          percentualPublico: somaTotal > 0 ? Number(((val / somaTotal) * 100).toFixed(1)) : 0,
          faixaEtariaDominante: "35-54 anos",
        };
      });

    return { sucessoApi: true, cidades };
  }
}

export const metaGraphClient = new MetaGraphClient();
