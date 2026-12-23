import crypto from "crypto";
import { servicoGa4Credenciais } from "../../servicos/google-analytics/servico-ga4-credenciais";
import { revalidadorCacheIsr } from "./revalidador-cache-isr";

export interface ResultadoNotificacaoIndexacao {
  url: string;
  isrRevalidado: boolean;
  googleIndexingEnviado: boolean;
  webSubEnviado: boolean;
  detalhe: string;
}

/**
 * Classe POO de Domínio (Backend): GoogleIndexingNotifier
 * Execução 100% server-side utilizando a Service Account GCP cifrada no cofre
 * (projeto intervia-508115) para revalidação ISR imediata + notificação Google Indexing / WebSub.
 */
export class GoogleIndexingNotifier {
  private readonly baseUrl: string;

  constructor(baseUrl = "https://intervia.net.br") {
    this.baseUrl = baseUrl.replace(/\/+$/, "");
  }

  private base64Url(input: Buffer | string): string {
    const buf = typeof input === "string" ? Buffer.from(input, "utf8") : input;
    return buf.toString("base64").replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
  }

  private async obterTokenIndexingGcp(): Promise<string | null> {
    try {
      const cred = await servicoGa4Credenciais.obterCredencialDecifrada();
      if (!cred?.clientEmail || !cred?.privateKey) return null;

      const agora = Math.floor(Date.now() / 1000);
      const header = this.base64Url(JSON.stringify({ alg: "RS256", typ: "JWT" }));
      const payload = this.base64Url(
        JSON.stringify({
          iss: cred.clientEmail,
          scope: "https://www.googleapis.com/auth/indexing",
          aud: "https://oauth2.googleapis.com/token",
          exp: agora + 3600,
          iat: agora,
        })
      );

      const assinatura = crypto
        .createSign("RSA-SHA256")
        .update(`${header}.${payload}`)
        .sign(cred.privateKey);
      const jwt = `${header}.${payload}.${this.base64Url(assinatura)}`;

      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 5000);
      const res = await fetch("https://oauth2.googleapis.com/token", {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: new URLSearchParams({
          grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer",
          assertion: jwt,
        }),
        signal: controller.signal,
      });
      clearTimeout(timeout);

      if (!res.ok) return null;
      const json = (await res.json()) as { access_token?: string };
      return json.access_token || null;
    } catch {
      return null;
    }
  }

  private async enviarPingWebSub(): Promise<boolean> {
    try {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 4500);
      const res = await fetch("https://pubsubhubbub.appspot.com/", {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: new URLSearchParams({
          "hub.mode": "publish",
          "hub.url": `${this.baseUrl}/sitemap.xml`,
        }),
        signal: controller.signal,
      });
      clearTimeout(timeout);
      return res.ok;
    } catch {
      return false;
    }
  }

  public async notificarPublicacaoNoticia(
    slug: string,
    tipo: "URL_UPDATED" | "URL_DELETED" = "URL_UPDATED"
  ): Promise<ResultadoNotificacaoIndexacao> {
    const caminhoArtigo = `/blog/${encodeURIComponent(slug)}`;
    const urlCompleta = `${this.baseUrl}${caminhoArtigo}`;

    // 1. Revalidação ISR imediata no Next.js (rotas de blog, artigo, RSS e sitemaps)
    const resIsr = await revalidadorCacheIsr.revalidar(
      ["/servicos", caminhoArtigo, "/sitemap.xml", "/sitemap.xml", "/sitemap.xml", "/sitemap.xml"],
      ["artigos", "blog"]
    );

    // 2. Ping WebSub para aceleração de descoberta do /sitemap.xml
    const webSubEnviado = await this.enviarPingWebSub();

    // 3. Google Indexing API (server-side com credencial cifrada do GCP intervia-508115)
    let googleIndexingEnviado = false;
    try {
      const token = await this.obterTokenIndexingGcp();
      if (token) {
        const controller = new AbortController();
        const timeout = setTimeout(() => controller.abort(), 5000);
        const res = await fetch("https://indexing.googleapis.com/v3/urlNotifications:publish", {
          method: "POST",
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            url: urlCompleta,
            type: tipo,
          }),
          signal: controller.signal,
        });
        clearTimeout(timeout);
        googleIndexingEnviado = res.ok;
      }
    } catch {
      googleIndexingEnviado = false;
    }

    return {
      url: urlCompleta,
      isrRevalidado: resIsr.sucesso,
      googleIndexingEnviado,
      webSubEnviado,
      detalhe: `ISR=${resIsr.sucesso} | WebSub=${webSubEnviado} | GoogleIndexing=${googleIndexingEnviado}`,
    };
  }
}

export const googleIndexingNotifier = new GoogleIndexingNotifier();
