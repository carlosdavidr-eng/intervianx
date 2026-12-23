import type { NextRequest } from "next/server";

interface RegistroJanela {
  contagem: number;
  resetEm: number;
}

/**
 * Rate Limiter POO leve em memória para proteção Zero Trust das rotas públicas
 * de Feed RSS (/sitemap.xml, /sitemap.xml) e Sitemap News (/sitemap.xml) contra abuso/scraping.
 */
export class FeedRateLimiter {
  private readonly registros = new Map<string, RegistroJanela>();
  private readonly limitePorJanela: number;
  private readonly janelaMs: number;

  constructor(limitePorJanela = 60, janelaMs = 60_000) {
    this.limitePorJanela = limitePorJanela;
    this.janelaMs = janelaMs;
  }

  public extrairIp(req: NextRequest): string {
    const xff = req.headers.get("x-forwarded-for");
    if (xff) {
      const primeiro = xff.split(",")[0]?.trim();
      if (primeiro) return primeiro;
    }
    return req.headers.get("x-real-ip")?.trim() || "desconhecido";
  }

  public verificar(req: NextRequest, chaveRota: string): {
    permitido: boolean;
    restante: number;
    retryAfterSegundos: number;
  } {
    const agora = Date.now();
    const ip = this.extrairIp(req);
    const chave = `${chaveRota}:${ip}`;

    // Limpeza periódica para evitar crescimento ilimitado de memória
    if (this.registros.size > 2000) {
      for (const [k, v] of this.registros.entries()) {
        if (agora >= v.resetEm) this.registros.delete(k);
      }
    }

    const atual = this.registros.get(chave);
    if (!atual || agora >= atual.resetEm) {
      this.registros.set(chave, {
        contagem: 1,
        resetEm: agora + this.janelaMs,
      });
      return {
        permitido: true,
        restante: Math.max(0, this.limitePorJanela - 1),
        retryAfterSegundos: Math.ceil(this.janelaMs / 1000),
      };
    }

    atual.contagem += 1;
    const retryAfterSegundos = Math.max(1, Math.ceil((atual.resetEm - agora) / 1000));

    if (atual.contagem > this.limitePorJanela) {
      return {
        permitido: false,
        restante: 0,
        retryAfterSegundos,
      };
    }

    return {
      permitido: true,
      restante: Math.max(0, this.limitePorJanela - atual.contagem),
      retryAfterSegundos,
    };
  }
}

export const feedRateLimiter = new FeedRateLimiter(60, 60_000);
