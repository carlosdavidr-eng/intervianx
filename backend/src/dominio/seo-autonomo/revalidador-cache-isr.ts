import { urlFrontend } from "../../configuracoes/ambiente";

export interface ResultadoRevalidacaoIsr {
  sucesso: boolean;
  statusHttp?: number;
  rotas: string[];
  tags: string[];
  mensagem: string;
}

/**
 * Classe de Domínio: RevalidadorCacheIsr
 * Orquestra a invalidação segura (via x-cache-secret) do cache ISR do Next.js
 * sempre que o Motor Autônomo de SEO publica ou reverte um override/FAQ.
 */
export class RevalidadorCacheIsr {
  private readonly baseUrlFrontend: string;
  private readonly segredoCache: string;

  constructor(baseUrl?: string, segredo?: string) {
    this.baseUrlFrontend = (baseUrl || urlFrontend || "https://intervia.net.br").replace(/\/+$/, "");
    this.segredoCache = (segredo || process.env.CACHE_SECRET || "").trim();
  }

  public async revalidar(rotas: string[], tags: string[] = ["home", "faqs", "seo"]): Promise<ResultadoRevalidacaoIsr> {
    const rotasLimpas = Array.from(
      new Set(rotas.filter((r) => typeof r === "string" && r.startsWith("/")))
    );
    const tagsLimpas = Array.from(
      new Set(tags.filter((t) => typeof t === "string" && t.trim().length > 0))
    );

    if (!this.segredoCache) {
      return {
        sucesso: false,
        rotas: rotasLimpas,
        tags: tagsLimpas,
        mensagem: "CACHE_SECRET não configurado no backend; revalidação ISR ignorada.",
      };
    }

    try {
      const controlador = new AbortController();
      const timeout = setTimeout(() => controlador.abort(), 8000);

      const resposta = await fetch(`${this.baseUrlFrontend}/api/revalidar`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-cache-secret": this.segredoCache,
        },
        body: JSON.stringify({
          paths: rotasLimpas.length > 0 ? rotasLimpas : ["/"],
          tags: tagsLimpas,
        }),
        signal: controlador.signal,
      });

      clearTimeout(timeout);

      if (!resposta.ok) {
        return {
          sucesso: false,
          statusHttp: resposta.status,
          rotas: rotasLimpas,
          tags: tagsLimpas,
          mensagem: `Endpoint /api/revalidar retornou HTTP ${resposta.status}.`,
        };
      }

      return {
        sucesso: true,
        statusHttp: resposta.status,
        rotas: rotasLimpas,
        tags: tagsLimpas,
        mensagem: `Cache ISR revalidado com sucesso para ${rotasLimpas.length} rota(s).`,
      };
    } catch (erro: any) {
      return {
        sucesso: false,
        rotas: rotasLimpas,
        tags: tagsLimpas,
        mensagem: `Falha ao acionar /api/revalidar: ${erro?.message || "erro de rede"}`,
      };
    }
  }
}

export const revalidadorCacheIsr = new RevalidadorCacheIsr();
