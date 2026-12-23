import crypto from "crypto";
import { servicoGa4Credenciais } from "./google-analytics/servico-ga4-credenciais";

const SITE_URL = "https://intervia.net.br/";
const SITE_URL_ENCODED = encodeURIComponent(SITE_URL);

interface CacheToken {
  accessToken: string;
  expiraEm: number;
}

let cacheToken: CacheToken | null = null;

function base64Url(input: Buffer | string): string {
  const buf = typeof input === "string" ? Buffer.from(input, "utf8") : input;
  return buf.toString("base64").replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

async function obterAccessTokenSearchConsole(): Promise<{
  token: string;
  clientEmail: string;
} | { erro: string; codigo: string; clientEmail?: string }> {
  const cred = await servicoGa4Credenciais.obterCredencialDecifrada();
  if (!cred || !cred.clientEmail || !cred.privateKey) {
    return {
      erro: "Nenhuma conta de serviço Google configurada no cofre. Cadastre em /admin/analytics.",
      codigo: "SEM_CREDENCIAL_GOOGLE",
    };
  }

  if (cacheToken && Date.now() < cacheToken.expiraEm) {
    return { token: cacheToken.accessToken, clientEmail: cred.clientEmail };
  }

  const agora = Math.floor(Date.now() / 1000);
  const header = base64Url(JSON.stringify({ alg: "RS256", typ: "JWT" }));
  const payload = base64Url(
    JSON.stringify({
      iss: cred.clientEmail,
      scope: "https://www.googleapis.com/auth/webmasters.readonly",
      aud: "https://oauth2.googleapis.com/token",
      exp: agora + 3600,
      iat: agora,
    })
  );

  const assinatura = crypto
    .createSign("RSA-SHA256")
    .update(`${header}.${payload}`)
    .sign(cred.privateKey);
  const jwt = `${header}.${payload}.${base64Url(assinatura)}`;

  const res = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer",
      assertion: jwt,
    }),
  });

  const json = (await res.json()) as any;
  if (!res.ok || !json.access_token) {
    return {
      erro: json.error_description || json.error || "Falha ao autenticar conta de serviço Google.",
      codigo: "FALHA_OAUTH_GOOGLE",
      clientEmail: cred.clientEmail,
    };
  }

  cacheToken = {
    accessToken: json.access_token,
    expiraEm: Date.now() + (Number(json.expires_in || 3600) - 120) * 1000,
  };

  return { token: json.access_token, clientEmail: cred.clientEmail };
}

function formatarDataIso(d: Date): string {
  return d.toISOString().slice(0, 10);
}

async function consultarSearchAnalytics(
  token: string,
  startDate: string,
  endDate: string,
  dimensions: string[] = [],
  rowLimit = 25
): Promise<{ ok: boolean; status: number; rows: any[]; erro?: string }> {
  const url = `https://www.googleapis.com/webmasters/v3/sites/${SITE_URL_ENCODED}/searchAnalytics/query`;
  const res = await fetch(url, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      startDate,
      endDate,
      dimensions,
      rowLimit,
      dataState: "all",
    }),
  });

  const json = (await res.json()) as any;
  if (!res.ok) {
    return {
      ok: false,
      status: res.status,
      rows: [],
      erro: json?.error?.message || `HTTP ${res.status}`,
    };
  }
  return { ok: true, status: res.status, rows: json.rows || [] };
}

export const servicoSearchConsole = {
  async obterInsights(dias = 28) {
    const auth = await obterAccessTokenSearchConsole();
    if ("erro" in auth) {
      return {
        conectado: false,
        precisaPermissao: false,
        codigo: auth.codigo,
        mensagem: auth.erro,
        clientEmail: auth.clientEmail || null,
      };
    }

    const hoje = new Date();
    const fimAtual = new Date(hoje);
    fimAtual.setDate(fimAtual.getDate() - 1);
    const inicioAtual = new Date(fimAtual);
    inicioAtual.setDate(inicioAtual.getDate() - (dias - 1));

    const fimAnterior = new Date(inicioAtual);
    fimAnterior.setDate(fimAnterior.getDate() - 1);
    const inicioAnterior = new Date(fimAnterior);
    inicioAnterior.setDate(inicioAnterior.getDate() - (dias - 1));

    const startAtual = formatarDataIso(inicioAtual);
    const endAtual = formatarDataIso(fimAtual);
    const startAnt = formatarDataIso(inicioAnterior);
    const endAnt = formatarDataIso(fimAnterior);

    const [totaisAtual, totaisAnt, porDia, topConsultas, topPaginas, dispositivos, paises, sitemapsRes] =
      await Promise.all([
        consultarSearchAnalytics(auth.token, startAtual, endAtual, [], 1),
        consultarSearchAnalytics(auth.token, startAnt, endAnt, [], 1),
        consultarSearchAnalytics(auth.token, startAtual, endAtual, ["date"], 90),
        consultarSearchAnalytics(auth.token, startAtual, endAtual, ["query"], 25),
        consultarSearchAnalytics(auth.token, startAtual, endAtual, ["page"], 20),
        consultarSearchAnalytics(auth.token, startAtual, endAtual, ["device"], 10),
        consultarSearchAnalytics(auth.token, startAtual, endAtual, ["country"], 10),
        fetch(`https://www.googleapis.com/webmasters/v3/sites/${SITE_URL_ENCODED}/sitemaps`, {
          headers: { Authorization: `Bearer ${auth.token}` },
        })
          .then(async (r) => ({ ok: r.ok, data: (await r.json()) as any }))
          .catch(() => ({ ok: false, data: {} as any })),
      ]);

    if (!totaisAtual.ok) {
      const msgReal = totaisAtual.erro || "Erro ao consultar Google Search Console API.";
      const apiDesativada = /has not been used in project|is disabled|accessNotConfigured/i.test(msgReal);
      const semPermissao = !apiDesativada && (totaisAtual.status === 403 || totaisAtual.status === 401);

      return {
        conectado: false,
        precisaPermissao: semPermissao,
        precisaAtivarApi: apiDesativada,
        codigo: apiDesativada
          ? "API_SEARCH_CONSOLE_DESATIVADA"
          : semPermissao
          ? "SEM_PERMISSAO_SEARCH_CONSOLE"
          : "ERRO_API_SEARCH_CONSOLE",
        mensagem: apiDesativada
          ? "A API 'Google Search Console API' precisa ser ativada no seu projeto do Google Cloud (clique no botão abaixo para ativar em 1 clique)."
          : semPermissao
          ? `Adicione o e-mail da conta de serviço (${auth.clientEmail}) como usuário em Configurações → Usuários e permissões no Google Search Console.`
          : msgReal,
        detalheErroGoogle: msgReal,
        clientEmail: auth.clientEmail,
      };
    }

    const rAtual = totaisAtual.rows[0] || { clicks: 0, impressions: 0, ctr: 0, position: 0 };
    const rAnt = totaisAnt.rows[0] || { clicks: 0, impressions: 0, ctr: 0, position: 0 };

    return {
      conectado: true,
      precisaPermissao: false,
      clientEmail: auth.clientEmail,
      periodo: { dias, inicio: startAtual, fim: endAtual },
      resumo: {
        cliques: Math.round(rAtual.clicks || 0),
        cliquesAnterior: Math.round(rAnt.clicks || 0),
        impressoes: Math.round(rAtual.impressions || 0),
        impressoesAnterior: Math.round(rAnt.impressions || 0),
        ctrPercentual: Number(((rAtual.ctr || 0) * 100).toFixed(2)),
        posicaoMedia: Number((rAtual.position || 0).toFixed(1)),
      },
      serieDiaria: porDia.rows.map((r) => ({
        data: r.keys?.[0] || "",
        cliques: Math.round(r.clicks || 0),
        impressoes: Math.round(r.impressions || 0),
        ctr: Number(((r.ctr || 0) * 100).toFixed(2)),
        posicao: Number((r.position || 0).toFixed(1)),
      })),
      topConsultas: topConsultas.rows.map((r) => ({
        consulta: r.keys?.[0] || "",
        cliques: Math.round(r.clicks || 0),
        impressoes: Math.round(r.impressions || 0),
        ctr: Number(((r.ctr || 0) * 100).toFixed(2)),
        posicao: Number((r.position || 0).toFixed(1)),
      })),
      topPaginas: topPaginas.rows.map((r) => ({
        pagina: r.keys?.[0] || "",
        cliques: Math.round(r.clicks || 0),
        impressoes: Math.round(r.impressions || 0),
        ctr: Number(((r.ctr || 0) * 100).toFixed(2)),
        posicao: Number((r.position || 0).toFixed(1)),
      })),
      dispositivos: dispositivos.rows.map((r) => ({
        dispositivo: r.keys?.[0] || "",
        cliques: Math.round(r.clicks || 0),
        impressoes: Math.round(r.impressions || 0),
      })),
      paises: paises.rows.map((r) => ({
        pais: r.keys?.[0] || "",
        cliques: Math.round(r.clicks || 0),
        impressoes: Math.round(r.impressions || 0),
      })),
      sitemaps: Array.isArray(sitemapsRes.data?.sitemap) ? sitemapsRes.data.sitemap : [],
    };
  },
};
