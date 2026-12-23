/**
 * MediaEmbedService — Serviço POO de validação, higienização e geração segura de embeds
 * Proteção estrita contra XSS: nunca aceita <script>, <iframe> ou HTML arbitrário.
 * Whitelist estrita de domínios: youtube.com, youtu.be, instagram.com, x.com, twitter.com.
 */

export const TIPOS_MIDIA_VALIDOS = [
  "banner",
  "youtube",
  "instagram_reels",
  "x",
  "nenhuma",
] as const;

export type TipoMidiaLP = (typeof TIPOS_MIDIA_VALIDOS)[number];

export interface ResultadoMidiaEmbed {
  valido: boolean;
  tipo: TipoMidiaLP;
  urlOriginal: string | null;
  idExtraido: string | null;
  embedUrl: string | null;
  proporcao: "16:9" | "9:16" | "auto" | "banner" | "nenhuma";
  erro?: string;
}

export class MediaEmbedService {
  private readonly hostsYoutube = new Set([
    "youtube.com",
    "www.youtube.com",
    "m.youtube.com",
    "youtu.be",
    "www.youtu.be",
    "youtube-nocookie.com",
    "www.youtube-nocookie.com",
  ]);

  private readonly hostsInstagram = new Set([
    "instagram.com",
    "www.instagram.com",
    "m.instagram.com",
  ]);

  private readonly hostsX = new Set([
    "x.com",
    "www.x.com",
    "twitter.com",
    "www.twitter.com",
    "mobile.twitter.com",
    "mobile.x.com",
  ]);

  /**
   * Garante que não há tentativa de injeção de HTML/script na URL
   */
  public sanitizarUrl(url?: string | null): string | null {
    if (!url) return null;
    const limpa = url.trim();
    if (!limpa) return null;
    if (/[<>'"`]/.test(limpa) || /^javascript:/i.test(limpa) || /^data:/i.test(limpa)) {
      return null;
    }
    return limpa;
  }

  /**
   * Valida e extrai metadados seguros de incorporação conforme o tipo de mídia
   */
  public resolverMidia(
    tipoRaw?: string | null,
    midiaUrlRaw?: string | null,
    bannerPathRaw?: string | null
  ): ResultadoMidiaEmbed {
    const tipo = (TIPOS_MIDIA_VALIDOS.includes(tipoRaw as TipoMidiaLP)
      ? tipoRaw
      : "nenhuma") as TipoMidiaLP;

    if (tipo === "nenhuma") {
      return {
        valido: true,
        tipo: "nenhuma",
        urlOriginal: null,
        idExtraido: null,
        embedUrl: null,
        proporcao: "nenhuma",
      };
    }

    if (tipo === "banner") {
      const caminho = this.sanitizarUrl(bannerPathRaw || midiaUrlRaw);
      if (!caminho) {
        return {
          valido: false,
          tipo: "banner",
          urlOriginal: null,
          idExtraido: null,
          embedUrl: null,
          proporcao: "banner",
          erro: "Informe ou envie uma imagem de banner válida.",
        };
      }
      const permitido =
        caminho.startsWith("/assets/") ||
        caminho.startsWith("/uploads/") ||
        caminho.startsWith("/imagens/") ||
        caminho.startsWith("https://") ||
        caminho.startsWith("http://");

      if (!permitido) {
        return {
          valido: false,
          tipo: "banner",
          urlOriginal: caminho,
          idExtraido: null,
          embedUrl: null,
          proporcao: "banner",
          erro: "Caminho de imagem de banner inválido.",
        };
      }

      return {
        valido: true,
        tipo: "banner",
        urlOriginal: caminho,
        idExtraido: null,
        embedUrl: caminho,
        proporcao: "banner",
      };
    }

    const urlLimpa = this.sanitizarUrl(midiaUrlRaw);
    if (!urlLimpa) {
      return {
        valido: false,
        tipo,
        urlOriginal: null,
        idExtraido: null,
        embedUrl: null,
        proporcao: "auto",
        erro: "URL de mídia ausente ou contém caracteres não permitidos.",
      };
    }

    let parsed: URL;
    try {
      parsed = new URL(urlLimpa);
    } catch {
      return {
        valido: false,
        tipo,
        urlOriginal: urlLimpa,
        idExtraido: null,
        embedUrl: null,
        proporcao: "auto",
        erro: "Formato de URL inválido. Informe o link completo com https://.",
      };
    }

    if (parsed.protocol !== "https:" && parsed.protocol !== "http:") {
      return {
        valido: false,
        tipo,
        urlOriginal: urlLimpa,
        idExtraido: null,
        embedUrl: null,
        proporcao: "auto",
        erro: "Apenas URLs HTTPS/HTTP são permitidas.",
      };
    }

    const host = parsed.hostname.toLowerCase();

    // 1. YouTube (watch?v=, youtu.be/, shorts/, embed/)
    if (tipo === "youtube") {
      if (!this.hostsYoutube.has(host)) {
        return {
          valido: false,
          tipo,
          urlOriginal: urlLimpa,
          idExtraido: null,
          embedUrl: null,
          proporcao: "16:9",
          erro: "Domínio não autorizado. Utilize links oficiais do YouTube (youtube.com ou youtu.be).",
        };
      }

      const id = this.extrairYoutubeId(parsed);
      if (!id) {
        return {
          valido: false,
          tipo,
          urlOriginal: urlLimpa,
          idExtraido: null,
          embedUrl: null,
          proporcao: "16:9",
          erro: "Não foi possível identificar o ID do vídeo do YouTube. Use watch?v=, youtu.be/ ou shorts/.",
        };
      }

      const ehShorts = parsed.pathname.toLowerCase().startsWith("/shorts/");
      return {
        valido: true,
        tipo: "youtube",
        urlOriginal: urlLimpa,
        idExtraido: id,
        embedUrl: `https://www.youtube-nocookie.com/embed/${id}?rel=0&modestbranding=1`,
        proporcao: ehShorts ? "9:16" : "16:9",
      };
    }

    // 2. Instagram Reels (instagram.com/reel/<id>/ ou /reels/<id>/ ou /p/<id>/)
    if (tipo === "instagram_reels") {
      if (!this.hostsInstagram.has(host)) {
        return {
          valido: false,
          tipo,
          urlOriginal: urlLimpa,
          idExtraido: null,
          embedUrl: null,
          proporcao: "9:16",
          erro: "Domínio não autorizado. Utilize links oficiais do Instagram (instagram.com/reel/...).",
        };
      }

      const match = parsed.pathname.match(/^\/(?:reel|reels|p)\/([A-Za-z0-9_-]{5,40})\/?/);
      if (!match) {
        return {
          valido: false,
          tipo,
          urlOriginal: urlLimpa,
          idExtraido: null,
          embedUrl: null,
          proporcao: "9:16",
          erro: "Link do Instagram inválido. Informe um link de Reel (ex.: https://www.instagram.com/reel/CODIGO/).",
        };
      }

      const shortcode = match[1];
      return {
        valido: true,
        tipo: "instagram_reels",
        urlOriginal: `https://www.instagram.com/reel/${shortcode}/`,
        idExtraido: shortcode,
        embedUrl: `https://www.instagram.com/reel/${shortcode}/embed/captioned/`,
        proporcao: "9:16",
      };
    }

    // 3. X (antigo Twitter): x.com/<user>/status/<id> ou twitter.com/<user>/status/<id>
    if (tipo === "x") {
      if (!this.hostsX.has(host)) {
        return {
          valido: false,
          tipo,
          urlOriginal: urlLimpa,
          idExtraido: null,
          embedUrl: null,
          proporcao: "auto",
          erro: "Domínio não autorizado. Utilize links oficiais do X (x.com ou twitter.com).",
        };
      }

      const match = parsed.pathname.match(/^\/([A-Za-z0-9_]{1,30})\/status\/([0-9]{5,25})\/?/);
      if (!match) {
        return {
          valido: false,
          tipo,
          urlOriginal: urlLimpa,
          idExtraido: null,
          embedUrl: null,
          proporcao: "auto",
          erro: "Link do X inválido. Informe o link de um post (ex.: https://x.com/usuario/status/1234567890).",
        };
      }

      const tweetId = match[2];
      return {
        valido: true,
        tipo: "x",
        urlOriginal: `https://x.com/${match[1]}/status/${tweetId}`,
        idExtraido: tweetId,
        embedUrl: `https://platform.twitter.com/embed/Tweet.html?id=${tweetId}&lang=pt&theme=light&dnt=true`,
        proporcao: "auto",
      };
    }

    return {
      valido: false,
      tipo,
      urlOriginal: urlLimpa,
      idExtraido: null,
      embedUrl: null,
      proporcao: "auto",
      erro: "Tipo de mídia não suportado.",
    };
  }

  private extrairYoutubeId(parsed: URL): string | null {
    const host = parsed.hostname.toLowerCase();
    let candidato: string | null = null;

    if (host === "youtu.be" || host === "www.youtu.be") {
      candidato = parsed.pathname.replace(/^\/+/, "").split("/")[0] || null;
    } else if (parsed.pathname === "/watch") {
      candidato = parsed.searchParams.get("v");
    } else {
      const m = parsed.pathname.match(/^\/(?:shorts|embed|live)\/([A-Za-z0-9_-]{11})/);
      if (m) candidato = m[1];
    }

    if (candidato && /^[A-Za-z0-9_-]{11}$/.test(candidato)) {
      return candidato;
    }
    return null;
  }
}

export const mediaEmbedService = new MediaEmbedService();
