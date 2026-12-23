import { IMAGEM_FALLBACK_PADRAO } from "@/lib/blog-tipos";

export interface ResultadoValidacaoImagemDiscover {
  url: string;
  largura: number | null;
  altura: number | null;
  proporcao: number | null;
  elegivelDiscover: boolean;
  motivosAlerta: string[];
  urlFinalSegura: string;
}

/**
 * Validador Orientado a Objetos para requisitos de imagem do Google Discover
 * (largura mínima de 1200px, proporção recomendada 16:9 e alt semântico geolocalizado).
 */
export class ImageDimensionValidator {
  public static readonly LARGURA_MINIMA_DISCOVER = 1200;
  public static readonly ALTURA_PADRAO_16_9 = 675;
  public static readonly PROPORCAO_MINIMA = 1.25;
  public static readonly PROPORCAO_MAXIMA = 2.1;

  public normalizarUrlSegura(url?: string | null): string {
    const limpa = (url || "").trim();
    if (!limpa) return IMAGEM_FALLBACK_PADRAO;
    if (limpa.startsWith("/")) {
      return `https://intervia.net.br${limpa}`;
    }
    if (/^https?:\/\//i.test(limpa)) {
      return limpa;
    }
    return IMAGEM_FALLBACK_PADRAO;
  }

  public validarMetadados(
    url?: string | null,
    largura?: number | null,
    altura?: number | null
  ): ResultadoValidacaoImagemDiscover {
    const urlFinalSegura = this.normalizarUrlSegura(url);
    const motivosAlerta: string[] = [];

    const w = typeof largura === "number" && largura > 0 ? Math.round(largura) : null;
    const h = typeof altura === "number" && altura > 0 ? Math.round(altura) : null;
    const proporcao = w && h ? Number((w / h).toFixed(2)) : null;

    if (urlFinalSegura === IMAGEM_FALLBACK_PADRAO) {
      motivosAlerta.push("Utilizando imagem institucional padrão; recomenda-se foto editorial própria (>= 1200x675).");
    }

    if (w !== null && w < ImageDimensionValidator.LARGURA_MINIMA_DISCOVER) {
      motivosAlerta.push(
        `Largura atual (${w}px) abaixo do mínimo oficial do Google Discover (${ImageDimensionValidator.LARGURA_MINIMA_DISCOVER}px).`
      );
    }

    if (
      proporcao !== null &&
      (proporcao < ImageDimensionValidator.PROPORCAO_MINIMA ||
        proporcao > ImageDimensionValidator.PROPORCAO_MAXIMA)
    ) {
      motivosAlerta.push(
        `Proporção ${proporcao}:1 fora da faixa ideal 16:9 (1.78:1) recomendada para cards grandes do Discover.`
      );
    }

    const elegivelDiscover =
      urlFinalSegura !== IMAGEM_FALLBACK_PADRAO &&
      (w === null || w >= ImageDimensionValidator.LARGURA_MINIMA_DISCOVER) &&
      (proporcao === null ||
        (proporcao >= ImageDimensionValidator.PROPORCAO_MINIMA &&
          proporcao <= ImageDimensionValidator.PROPORCAO_MAXIMA));

    return {
      url: url || "",
      largura: w,
      altura: h,
      proporcao,
      elegivelDiscover,
      motivosAlerta,
      urlFinalSegura,
    };
  }

  public gerarAltSemanticoGeolocalizado(
    titulo: string,
    cidade = "Barra do Garças - MT",
    altCustomizado?: string | null
  ): string {
    const custom = (altCustomizado || "").replace(/[<>]/g, "").trim();
    if (custom.length >= 12) return custom.slice(0, 160);
    const tituloLimpo = (titulo || "Notícia regional").replace(/[<>]/g, "").trim().slice(0, 110);
    if (tituloLimpo.toLowerCase().includes("barra do gar")) {
      return `${tituloLimpo} — Cobertura Intervia`;
    }
    return `${tituloLimpo} — ${cidade} | Intervia`;
  }
}

export const imageDimensionValidator = new ImageDimensionValidator();
