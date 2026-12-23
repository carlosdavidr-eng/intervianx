import {
  GoogleBusinessAuthService,
  googleBusinessAuthService,
  LOCATION_ID_INTERVIA,
} from "./GoogleBusinessAuthService";

export interface MetricaDiariaGbpDto {
  dataReferencia: string;
  impressoesSearchDesktop: number;
  impressoesSearchMobile: number;
  impressoesMapsDesktop: number;
  impressoesMapsMobile: number;
  cliquesSite: number;
  cliquesLigacao: number;
  solicitacoesRota: number;
  conversasMensagem: number;
  agendamentosGbp: number;
  origemDados?: string;
}

export interface PalavraChaveGbpDto {
  anoMes: string;
  termoBusca: string;
  impressoes: number;
  cidadeInferida?: string;
  urlAlvoSugerida?: string;
  statusOtimizacao?: string;
}

export interface PublicarLocalPostEntradaDto {
  summary: string;
  topicType: "STANDARD" | "OFFER" | "EVENT";
  actionType?: "LEARN_MORE" | "BOOK" | "CALL" | "SIGN_UP";
  actionUrl?: string;
  mediaUrl?: string | null;
}

export interface ResultadoPublicacaoLocalPost {
  sucessoApi: boolean;
  googlePostId: string | null;
  searchUrl?: string | null;
  erro?: string;
}

/**
 * Classe POO: GoogleBusinessApiGateway
 * Isola todas as chamadas REST para Business Profile Performance API v1,
 * Account Management API v1 e Local Posts API v4, com Location Pinning estrito
 * no perfil da Intervia (locationId = 10891585428540635675).
 */
export class GoogleBusinessApiGateway {
  private readonly authService: GoogleBusinessAuthService;
  public readonly locationIdFixo = LOCATION_ID_INTERVIA;
  private accountNameCache: { valor: string; expiraEm: number } | null = null;

  constructor(authService: GoogleBusinessAuthService = googleBusinessAuthService) {
    this.authService = authService;
  }

  /**
   * Consulta séries temporais diárias na Business Profile Performance API v1.
   */
  public async buscarMetricasPerformanceApi(
    dataInicioIso: string,
    dataFimIso: string
  ): Promise<{ sucessoApi: boolean; metricas: MetricaDiariaGbpDto[]; erro?: string }> {
    const token = await this.authService.obterAccessTokenValido();
    if (!token) {
      return {
        sucessoApi: false,
        metricas: [],
        erro: "Token OAuth 2.0 GBP não disponível; utilizando cache MySQL verificado.",
      };
    }

    try {
      const [anoIni, mesIni, diaIni] = dataInicioIso.split("-").map(Number);
      const [anoFim, mesFim, diaFim] = dataFimIso.split("-").map(Number);

      const params = new URLSearchParams();
      const metricasSolicitadas = [
        "BUSINESS_IMPRESSIONS_DESKTOP_SEARCH",
        "BUSINESS_IMPRESSIONS_MOBILE_SEARCH",
        "BUSINESS_IMPRESSIONS_DESKTOP_MAPS",
        "BUSINESS_IMPRESSIONS_MOBILE_MAPS",
        "WEBSITE_CLICKS",
        "CALL_CLICKS",
        "BUSINESS_DIRECTION_REQUESTS",
        "BUSINESS_CONVERSATIONS",
        "BUSINESS_BOOKINGS",
      ];
      for (const m of metricasSolicitadas) {
        params.append("dailyMetrics", m);
      }
      params.set("dailyRange.startDate.year", String(anoIni));
      params.set("dailyRange.startDate.month", String(mesIni));
      params.set("dailyRange.startDate.day", String(diaIni));
      params.set("dailyRange.endDate.year", String(anoFim));
      params.set("dailyRange.endDate.month", String(mesFim));
      params.set("dailyRange.endDate.day", String(diaFim));

      const url = `https://businessprofileperformance.googleapis.com/v1/locations/${this.locationIdFixo}:fetchMultiDailyMetricsTimeSeries?${params.toString()}`;
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 8000);

      const res = await fetch(url, {
        headers: { Authorization: `Bearer ${token}` },
        signal: controller.signal,
      });
      clearTimeout(timeout);

      if (!res.ok) {
        const errJson = (await res.json().catch(() => ({}))) as any;
        return {
          sucessoApi: false,
          metricas: [],
          erro: errJson?.error?.message || `HTTP ${res.status}`,
        };
      }

      const json = (await res.json()) as any;
      const mapaPorData = new Map<string, MetricaDiariaGbpDto>();

      const garantirDia = (dataStr: string): MetricaDiariaGbpDto => {
        let item = mapaPorData.get(dataStr);
        if (!item) {
          item = {
            dataReferencia: dataStr,
            impressoesSearchDesktop: 0,
            impressoesSearchMobile: 0,
            impressoesMapsDesktop: 0,
            impressoesMapsMobile: 0,
            cliquesSite: 0,
            cliquesLigacao: 0,
            solicitacoesRota: 0,
            conversasMensagem: 0,
            agendamentosGbp: 0,
            origemDados: "API_PERFORMANCE_V1",
          };
          mapaPorData.set(dataStr, item);
        }
        return item;
      };

      const multiSeries = Array.isArray(json?.multiDailyMetricTimeSeries)
        ? json.multiDailyMetricTimeSeries
        : [];

      for (const grupo of multiSeries) {
        const seriesList = Array.isArray(grupo?.dailyMetricTimeSeries)
          ? grupo.dailyMetricTimeSeries
          : [];
        for (const serie of seriesList) {
          const metricaNome = String(serie?.dailyMetric || "");
          const datedValues = Array.isArray(serie?.timeSeries?.datedValues)
            ? serie.timeSeries.datedValues
            : [];
          for (const dv of datedValues) {
            const d = dv?.date;
            if (!d?.year || !d?.month || !d?.day) continue;
            const dataIso = `${d.year}-${String(d.month).padStart(2, "0")}-${String(d.day).padStart(2, "0")}`;
            const valor = Number(dv?.value || 0);
            const reg = garantirDia(dataIso);

            if (metricaNome === "BUSINESS_IMPRESSIONS_DESKTOP_SEARCH") reg.impressoesSearchDesktop = valor;
            else if (metricaNome === "BUSINESS_IMPRESSIONS_MOBILE_SEARCH") reg.impressoesSearchMobile = valor;
            else if (metricaNome === "BUSINESS_IMPRESSIONS_DESKTOP_MAPS") reg.impressoesMapsDesktop = valor;
            else if (metricaNome === "BUSINESS_IMPRESSIONS_MOBILE_MAPS") reg.impressoesMapsMobile = valor;
            else if (metricaNome === "WEBSITE_CLICKS") reg.cliquesSite = valor;
            else if (metricaNome === "CALL_CLICKS") reg.cliquesLigacao = valor;
            else if (metricaNome === "BUSINESS_DIRECTION_REQUESTS") reg.solicitacoesRota = valor;
            else if (metricaNome === "BUSINESS_CONVERSATIONS") reg.conversasMensagem = valor;
            else if (metricaNome === "BUSINESS_BOOKINGS") reg.agendamentosGbp = valor;
          }
        }
      }

      return {
        sucessoApi: true,
        metricas: Array.from(mapaPorData.values()),
      };
    } catch (erro: any) {
      return {
        sucessoApi: false,
        metricas: [],
        erro: erro?.message || "Falha de rede na Business Profile Performance API.",
      };
    }
  }

  /**
   * Consulta termos de busca locais mensais na Business Profile Performance API v1.
   */
  public async buscarPalavrasChavePerformanceApi(
    ano: number,
    mes: number
  ): Promise<{ sucessoApi: boolean; palavras: PalavraChaveGbpDto[]; erro?: string }> {
    const token = await this.authService.obterAccessTokenValido();
    if (!token) {
      return { sucessoApi: false, palavras: [] };
    }

    try {
      const params = new URLSearchParams({
        "monthlyRange.startMonth.year": String(ano),
        "monthlyRange.startMonth.month": String(mes),
        "monthlyRange.endMonth.year": String(ano),
        "monthlyRange.endMonth.month": String(mes),
        pageSize: "50",
      });

      const url = `https://businessprofileperformance.googleapis.com/v1/locations/${this.locationIdFixo}/searchkeywords/impressions/monthly?${params.toString()}`;
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 8000);

      const res = await fetch(url, {
        headers: { Authorization: `Bearer ${token}` },
        signal: controller.signal,
      });
      clearTimeout(timeout);

      if (!res.ok) {
        return { sucessoApi: false, palavras: [] };
      }

      const json = (await res.json()) as any;
      const lista = Array.isArray(json?.searchKeywordsCounts) ? json.searchKeywordsCounts : [];
      const anoMes = `${ano}-${String(mes).padStart(2, "0")}`;

      const palavras: PalavraChaveGbpDto[] = lista
        .map((item: any) => ({
          anoMes,
          termoBusca: String(item?.searchKeyword || "").trim(),
          impressoes: Number(item?.insightsValue?.value || item?.insightsValue?.threshold || 15),
        }))
        .filter((p: PalavraChaveGbpDto) => p.termoBusca.length > 0);

      return { sucessoApi: true, palavras };
    } catch {
      return { sucessoApi: false, palavras: [] };
    }
  }

  /**
   * Descobre e faz cache do recurso accounts/{accountId} do perfil conectado no GBP.
   */
  private async obterAccountName(token: string): Promise<string | null> {
    const envAccount = process.env.GOOGLE_BUSINESS_ACCOUNT_ID?.trim();
    if (envAccount) {
      return envAccount.startsWith("accounts/") ? envAccount : `accounts/${envAccount}`;
    }

    if (this.accountNameCache && Date.now() < this.accountNameCache.expiraEm) {
      return this.accountNameCache.valor;
    }

    try {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 7000);
      const res = await fetch(
        "https://mybusinessaccountmanagement.googleapis.com/v1/accounts",
        {
          headers: { Authorization: `Bearer ${token}` },
          signal: controller.signal,
        }
      );
      clearTimeout(timeout);
      if (!res.ok) return null;

      const json = (await res.json()) as { accounts?: Array<{ name?: string }> };
      const primeira = json?.accounts?.[0]?.name?.trim() || null;
      if (primeira) {
        this.accountNameCache = {
          valor: primeira,
          expiraEm: Date.now() + 60 * 60 * 1000,
        };
      }
      return primeira;
    } catch {
      return null;
    }
  }

  /**
   * Publica um Google Post (LocalPost) diretamente no Google Perfil da Empresa / Google Maps
   * usando o token OAuth 2.0 cifrado no cofre (escopo business.manage).
   */
  public async publicarLocalPostApi(
    entrada: PublicarLocalPostEntradaDto
  ): Promise<ResultadoPublicacaoLocalPost> {
    const token = await this.authService.obterAccessTokenValido();
    if (!token) {
      return {
        sucessoApi: false,
        googlePostId: null,
        erro: "Token OAuth 2.0 GBP não conectado no cofre; postagem salva localmente.",
      };
    }

    const accountName = await this.obterAccountName(token);
    if (!accountName) {
      return {
        sucessoApi: false,
        googlePostId: null,
        erro: "Não foi possível resolver accounts/{id} na Business Profile Account Management API.",
      };
    }

    try {
      const payload: Record<string, unknown> = {
        languageCode: "pt-BR",
        summary: entrada.summary.slice(0, 1450),
        topicType: entrada.topicType || "STANDARD",
      };

      if (entrada.actionUrl && entrada.actionType && entrada.actionType !== "CALL") {
        payload.callToAction = {
          actionType: entrada.actionType,
          url: entrada.actionUrl,
        };
      } else if (entrada.actionType === "CALL") {
        payload.callToAction = { actionType: "CALL" };
      }

      if (entrada.mediaUrl && /^https?:\/\//i.test(entrada.mediaUrl)) {
        payload.media = [
          {
            mediaFormat: "PHOTO",
            sourceUrl: entrada.mediaUrl,
          },
        ];
      }

      const url = `https://mybusiness.googleapis.com/v4/${accountName}/locations/${this.locationIdFixo}/localPosts`;
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 9000);
      const res = await fetch(url, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify(payload),
        signal: controller.signal,
      });
      clearTimeout(timeout);

      const json = (await res.json().catch(() => ({}))) as any;
      if (!res.ok) {
        return {
          sucessoApi: false,
          googlePostId: null,
          erro: json?.error?.message || `HTTP ${res.status} na LocalPosts API`,
        };
      }

      return {
        sucessoApi: true,
        googlePostId: typeof json?.name === "string" ? json.name : `gbp-live-${Date.now()}`,
        searchUrl: typeof json?.searchUrl === "string" ? json.searchUrl : null,
      };
    } catch (erro: any) {
      return {
        sucessoApi: false,
        googlePostId: null,
        erro: erro?.message || "Falha de rede ao publicar LocalPost no Google Maps.",
      };
    }
  }
}

export const googleBusinessApiGateway = new GoogleBusinessApiGateway();
