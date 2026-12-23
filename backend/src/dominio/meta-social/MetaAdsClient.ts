import { VERSAO_META_GRAPH_API } from "./MetaAuthService";

export const META_AD_ACCOUNT_ID_PADRAO = "act_4151649198408581";

export interface ContaAnuncioMetaDto {
  id: string;
  accountId: string;
  name: string;
  status: number;
  currency: string;
  amountSpent: number;
}

export interface CampanhaMetaAdsDto {
  id: string;
  name: string;
  objective: string;
  status: string;
  effectiveStatus: string;
  dailyBudget: number;
  spend: number;
  impressions: number;
  reach: number;
  clicks: number;
  linkClicks: number;
  ctr: number;
  cpc: number;
  cpm: number;
  conversoes: number;
  custoPorResultado: number;
  detalheConversoes: Array<{ tipo: string; valor: number }>;
}

export interface SerieDiariaMetaAdsDto {
  data: string;
  rotulo: string;
  spend: number;
  impressions: number;
  reach: number;
  clicks: number;
  conversoes: number;
}

export interface DashboardMetaAdsDto {
  sucessoApi: boolean;
  precisaPermissaoAdsRead: boolean;
  erro?: string;
  adAccountIdAtivo: string;
  contasAnuncio: ContaAnuncioMetaDto[];
  periodo: {
    dataInicio: string;
    dataFim: string;
    rotulo: string;
  };
  kpis: {
    investimentoTotal: number;
    impressoesTotal: number;
    alcanceTotal: number;
    cliquesTotal: number;
    cliquesLinkTotal: number;
    ctrMedio: number;
    cpcMedio: number;
    cpmMedio: number;
    conversoesTotal: number;
    cpaMedio: number;
    campanhasAtivas: number;
  };
  serieDiaria: SerieDiariaMetaAdsDto[];
  campanhas: CampanhaMetaAdsDto[];
}

const TIPOS_ACAO_CONVERSAO = new Set([
  "schedule_total",
  "schedule_website",
  "offsite_conversion.fb_pixel_schedule",
  "lead",
  "onsite_conversion.lead_grouped",
  "offsite_conversion.fb_pixel_lead",
  "contact_total",
  "contact_website",
  "offsite_conversion.fb_pixel_custom",
]);

function extrairConversoesECliques(actions: any[] | undefined): {
  conversoes: number;
  linkClicks: number;
  detalhe: Array<{ tipo: string; valor: number }>;
} {
  if (!Array.isArray(actions)) {
    return { conversoes: 0, linkClicks: 0, detalhe: [] };
  }

  let linkClicks = 0;
  let conversoesCustom = 0;
  let conversoesPadrao = 0;
  const detalhe: Array<{ tipo: string; valor: number }> = [];

  for (const act of actions) {
    const tipo = String(act?.action_type || "");
    const valor = Number(act?.value || 0);
    if (!tipo || valor <= 0) continue;

    if (tipo === "link_click") {
      linkClicks += valor;
      continue;
    }

    if (tipo.startsWith("offsite_conversion.custom.")) {
      conversoesCustom += valor;
      detalhe.push({ tipo: tipo.replace("offsite_conversion.custom.", "custom:"), valor });
    } else if (TIPOS_ACAO_CONVERSAO.has(tipo)) {
      conversoesPadrao += valor;
      detalhe.push({ tipo, valor });
    }
  }

  // Prefere conversões custom específicas (ex: Agendamento Real Confirmado) se existirem para não contar em dobro
  const conversoes = conversoesCustom > 0 ? conversoesCustom : conversoesPadrao;
  return { conversoes, linkClicks, detalhe };
}

/**
 * Cliente POO para a Meta Marketing API v27.0 (Contas de Anúncios, Campanhas e Insights Diários).
 */
export class MetaAdsClient {
  private async fetchJsonSeguro(
    url: string,
    timeoutMs = 12000
  ): Promise<{ ok: boolean; status: number; data: any }> {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    try {
      const res = await fetch(url, { signal: controller.signal });
      const data = await res.json().catch(() => ({}));
      return { ok: res.ok, status: res.status, data };
    } catch (err: any) {
      return { ok: false, status: 0, data: { error: { message: err?.message || "timeout" } } };
    } finally {
      clearTimeout(timer);
    }
  }

  private ehErroPermissaoAds(data: any): boolean {
    const code = Number(data?.error?.code || 0);
    const msg = String(data?.error?.message || "").toLowerCase();
    return (
      code === 100 ||
      code === 200 ||
      code === 10 ||
      code === 294 ||
      msg.includes("ads_read") ||
      msg.includes("ads_management") ||
      msg.includes("permission") ||
      msg.includes("unsupported get request")
    );
  }

  public async listarContasAnuncio(userAccessToken: string): Promise<{
    ok: boolean;
    precisaPermissaoAdsRead: boolean;
    erro?: string;
    contas: ContaAnuncioMetaDto[];
  }> {
    if (!userAccessToken) {
      return {
        ok: false,
        precisaPermissaoAdsRead: false,
        erro: "Nenhum token Meta salvo no Cofre AES-256-GCM.",
        contas: [],
      };
    }

    const camposConta = encodeURIComponent(
      "id,account_id,name,account_status,currency,amount_spent"
    );
    const tokenEnc = encodeURIComponent(userAccessToken);

    // 1. Tenta /me/adaccounts (User Access Token padrão)
    let res = await this.fetchJsonSeguro(
      `https://graph.facebook.com/${VERSAO_META_GRAPH_API}/me/adaccounts?fields=${camposConta}&limit=100&access_token=${tokenEnc}`
    );

    // 2. Fallback para System User Token (/me/assigned_ad_accounts)
    if (!res.ok || !Array.isArray(res.data?.data) || res.data.data.length === 0) {
      const resAssigned = await this.fetchJsonSeguro(
        `https://graph.facebook.com/${VERSAO_META_GRAPH_API}/me/assigned_ad_accounts?fields=${camposConta}&limit=100&access_token=${tokenEnc}`
      );
      if (resAssigned.ok && Array.isArray(resAssigned.data?.data) && resAssigned.data.data.length > 0) {
        res = resAssigned;
      }
    }

    // 3. Fallback direto na conta padrão CA-intervia (act_4151649198408581)
    if (!res.ok || !Array.isArray(res.data?.data) || res.data.data.length === 0) {
      const resDireto = await this.fetchJsonSeguro(
        `https://graph.facebook.com/${VERSAO_META_GRAPH_API}/${META_AD_ACCOUNT_ID_PADRAO}?fields=${camposConta}&access_token=${tokenEnc}`
      );
      if (resDireto.ok && resDireto.data?.id) {
        res = { ok: true, status: 200, data: { data: [resDireto.data] } };
      }
    }

    if (!res.ok) {
      return {
        ok: false,
        precisaPermissaoAdsRead: this.ehErroPermissaoAds(res.data),
        erro: res.data?.error?.message || `HTTP ${res.status}`,
        contas: [],
      };
    }

    const contas: ContaAnuncioMetaDto[] = (Array.isArray(res.data?.data) ? res.data.data : []).map(
      (a: any) => ({
        id: String(a.id || `act_${a.account_id}`),
        accountId: String(a.account_id || String(a.id || "").replace(/^act_/, "")),
        name: String(a.name || a.id || "Conta de Anúncios"),
        status: Number(a.account_status || 1),
        currency: String(a.currency || "BRL"),
        amountSpent: Number(a.amount_spent || 0) / 100,
      })
    );

    return { ok: true, precisaPermissaoAdsRead: false, contas };
  }

  public async obterDashboardAnuncios(
    userAccessToken: string,
    adAccountIdSolicitado: string | undefined,
    dataInicio: string,
    dataFim: string,
    rotuloPeriodo: string
  ): Promise<DashboardMetaAdsDto> {
    const baseVazio = (
      erro?: string,
      precisaPermissaoAdsRead = false,
      contasAnuncio: ContaAnuncioMetaDto[] = [],
      adAccountIdAtivo = adAccountIdSolicitado || META_AD_ACCOUNT_ID_PADRAO
    ): DashboardMetaAdsDto => ({
      sucessoApi: false,
      precisaPermissaoAdsRead,
      erro,
      adAccountIdAtivo,
      contasAnuncio,
      periodo: { dataInicio, dataFim, rotulo: rotuloPeriodo },
      kpis: {
        investimentoTotal: 0,
        impressoesTotal: 0,
        alcanceTotal: 0,
        cliquesTotal: 0,
        cliquesLinkTotal: 0,
        ctrMedio: 0,
        cpcMedio: 0,
        cpmMedio: 0,
        conversoesTotal: 0,
        cpaMedio: 0,
        campanhasAtivas: 0,
      },
      serieDiaria: [],
      campanhas: [],
    });

    if (!userAccessToken) {
      return baseVazio("Salve um Access Token Meta com permissão ads_read no Cofre.");
    }

    const resContas = await this.listarContasAnuncio(userAccessToken);
    if (!resContas.ok) {
      return baseVazio(resContas.erro, resContas.precisaPermissaoAdsRead);
    }

    const contasAnuncio = resContas.contas;
    const normalizarAct = (id?: string) =>
      id ? (id.startsWith("act_") ? id : `act_${id}`) : "";

    const idSolicitadoNorm = normalizarAct(adAccountIdSolicitado);
    const contaAlvo =
      (idSolicitadoNorm && contasAnuncio.find((c) => c.id === idSolicitadoNorm)) ||
      contasAnuncio.find((c) => c.id === META_AD_ACCOUNT_ID_PADRAO) ||
      contasAnuncio[0];

    const adAccountIdAtivo = contaAlvo?.id || idSolicitadoNorm || META_AD_ACCOUNT_ID_PADRAO;
    const timeRange = JSON.stringify({ since: dataInicio, until: dataFim });

    const camposCampanha = `id,name,objective,status,effective_status,daily_budget,insights.time_range(${timeRange}){spend,impressions,reach,clicks,ctr,cpc,cpm,actions}`;
    const urlCampanhas = `https://graph.facebook.com/${VERSAO_META_GRAPH_API}/${encodeURIComponent(
      adAccountIdAtivo
    )}/campaigns?fields=${encodeURIComponent(camposCampanha)}&limit=50&access_token=${encodeURIComponent(
      userAccessToken
    )}`;

    const urlSerieDiaria = `https://graph.facebook.com/${VERSAO_META_GRAPH_API}/${encodeURIComponent(
      adAccountIdAtivo
    )}/insights?time_increment=1&time_range=${encodeURIComponent(
      timeRange
    )}&fields=${encodeURIComponent(
      "date_start,spend,impressions,reach,clicks,actions"
    )}&limit=120&access_token=${encodeURIComponent(userAccessToken)}`;

    const [resCampanhas, resSerie] = await Promise.all([
      this.fetchJsonSeguro(urlCampanhas, 15000),
      this.fetchJsonSeguro(urlSerieDiaria, 15000),
    ]);

    if (!resCampanhas.ok) {
      return baseVazio(
        resCampanhas.data?.error?.message || `HTTP ${resCampanhas.status} ao consultar campanhas.`,
        this.ehErroPermissaoAds(resCampanhas.data),
        contasAnuncio,
        adAccountIdAtivo
      );
    }

    const campanhas: CampanhaMetaAdsDto[] = (
      Array.isArray(resCampanhas.data?.data) ? resCampanhas.data.data : []
    ).map((c: any) => {
      const ins = c?.insights?.data?.[0] || {};
      const spend = Number(ins.spend || 0);
      const impressions = Number(ins.impressions || 0);
      const reach = Number(ins.reach || 0);
      const clicks = Number(ins.clicks || 0);
      const ctr = Number(Number(ins.ctr || 0).toFixed(2));
      const cpc = Number(Number(ins.cpc || 0).toFixed(2));
      const cpm = Number(Number(ins.cpm || 0).toFixed(2));
      const { conversoes, linkClicks, detalhe } = extrairConversoesECliques(ins.actions);
      const custoPorResultado =
        conversoes > 0 ? Number((spend / conversoes).toFixed(2)) : 0;

      return {
        id: String(c.id || ""),
        name: String(c.name || "Campanha"),
        objective: String(c.objective || "OUTCOME_LEADS"),
        status: String(c.status || "PAUSED"),
        effectiveStatus: String(c.effective_status || c.status || "PAUSED"),
        dailyBudget: Number(c.daily_budget || 0) / 100,
        spend: Number(spend.toFixed(2)),
        impressions,
        reach,
        clicks,
        linkClicks,
        ctr,
        cpc,
        cpm,
        conversoes,
        custoPorResultado,
        detalheConversoes: detalhe,
      };
    });

    // Ordena: ativas primeiro, depois maior gasto
    campanhas.sort((a, b) => {
      const aAtiva = a.effectiveStatus === "ACTIVE" ? 1 : 0;
      const bAtiva = b.effectiveStatus === "ACTIVE" ? 1 : 0;
      if (aAtiva !== bAtiva) return bAtiva - aAtiva;
      return b.spend - a.spend;
    });

    // Preenche grade diária completa de dataInicio até dataFim
    const mapaDiario = new Map<string, SerieDiariaMetaAdsDto>();
    const tsIni = new Date(`${dataInicio}T00:00:00Z`).getTime();
    const tsFim = new Date(`${dataFim}T00:00:00Z`).getTime();
    const totalDias = Math.min(366, Math.max(1, Math.round((tsFim - tsIni) / 86400000) + 1));
    for (let i = 0; i < totalDias; i++) {
      const dtIso = new Date(tsIni + i * 86400000).toISOString().slice(0, 10);
      const p = dtIso.split("-");
      mapaDiario.set(dtIso, {
        data: dtIso,
        rotulo: `${p[2]}/${p[1]}`,
        spend: 0,
        impressions: 0,
        reach: 0,
        clicks: 0,
        conversoes: 0,
      });
    }

    if (resSerie.ok && Array.isArray(resSerie.data?.data)) {
      for (const row of resSerie.data.data) {
        const dtIso = String(row.date_start || "").slice(0, 10);
        if (!dtIso) continue;
        const p = dtIso.split("-");
        const { conversoes } = extrairConversoesECliques(row.actions);
        mapaDiario.set(dtIso, {
          data: dtIso,
          rotulo: p.length === 3 ? `${p[2]}/${p[1]}` : dtIso,
          spend: Number(Number(row.spend || 0).toFixed(2)),
          impressions: Number(row.impressions || 0),
          reach: Number(row.reach || 0),
          clicks: Number(row.clicks || 0),
          conversoes,
        });
      }
    }

    const serieDiaria = Array.from(mapaDiario.values()).sort((a, b) =>
      a.data.localeCompare(b.data)
    );

    const investimentoTotal = Number(
      campanhas.reduce((acc, c) => acc + c.spend, 0).toFixed(2)
    );
    const impressoesTotal = campanhas.reduce((acc, c) => acc + c.impressions, 0);
    const alcanceTotal = campanhas.reduce((acc, c) => acc + c.reach, 0);
    const cliquesTotal = campanhas.reduce((acc, c) => acc + c.clicks, 0);
    const cliquesLinkTotal = campanhas.reduce((acc, c) => acc + c.linkClicks, 0);
    const conversoesTotal = campanhas.reduce((acc, c) => acc + c.conversoes, 0);
    const campanhasAtivas = campanhas.filter((c) => c.effectiveStatus === "ACTIVE").length;

    const ctrMedio =
      impressoesTotal > 0 ? Number(((cliquesTotal / impressoesTotal) * 100).toFixed(2)) : 0;
    const cpcMedio =
      cliquesTotal > 0 ? Number((investimentoTotal / cliquesTotal).toFixed(2)) : 0;
    const cpmMedio =
      impressoesTotal > 0 ? Number(((investimentoTotal / impressoesTotal) * 1000).toFixed(2)) : 0;
    const cpaMedio =
      conversoesTotal > 0 ? Number((investimentoTotal / conversoesTotal).toFixed(2)) : 0;

    return {
      sucessoApi: true,
      precisaPermissaoAdsRead: false,
      adAccountIdAtivo,
      contasAnuncio,
      periodo: { dataInicio, dataFim, rotulo: rotuloPeriodo },
      kpis: {
        investimentoTotal,
        impressoesTotal,
        alcanceTotal,
        cliquesTotal,
        cliquesLinkTotal,
        ctrMedio,
        cpcMedio,
        cpmMedio,
        conversoesTotal,
        cpaMedio,
        campanhasAtivas,
      },
      serieDiaria,
      campanhas,
    };
  }
}

export const metaAdsClient = new MetaAdsClient();
