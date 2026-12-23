/**
 * Classe de Domínio: SanitizadorConteudoSeo
 * Responsável por blindar contra XSS (CWE-79), remover tags HTML perigosas,
 * normalizar espaços e aplicar limites estritos de SEO On-Page (Google 2026).
 */
export class SanitizadorConteudoSeo {
  private static readonly LIMITE_TITULO = 60;
  private static readonly LIMITE_DESCRICAO = 160;
  private static readonly LIMITE_PERGUNTA_FAQ = 240;
  private static readonly LIMITE_RESPOSTA_FAQ = 1200;

  /**
   * Remove tags HTML, scripts, handlers inline e caracteres de controle.
   */
  public sanitizarTextoPuro(entrada: string | null | undefined, limiteCaracteres?: number): string {
    if (!entrada || typeof entrada !== "string") {
      return "";
    }

    let limpo = entrada
      // Remove blocos <script> e <style> completos
      .replace(/<\s*(script|style|iframe|object|embed)[^>]*>[\s\S]*?<\s*\/\s*\1\s*>/gi, " ")
      // Remove quaisquer tags HTML remanescentes
      .replace(/<[^>]+>/g, " ")
      // Remove protocolos perigosos
      .replace(/(?:javascript|vbscript|data)\s*:/gi, "")
      // Remove caracteres de controle ASCII (exceto quebra de linha/tab que viram espaço)
      .replace(/[\u0000-\u001F\u007F]/g, " ")
      // Normaliza múltiplos espaços
      .replace(/\s+/g, " ")
      .trim();

    if (limiteCaracteres && limpo.length > limiteCaracteres) {
      limpo = this.truncarPorPalavra(limpo, limiteCaracteres);
    }

    return limpo;
  }

  /**
   * Sanitiza e ajusta meta title para o teto recomendado de 60 caracteres,
   * evitando duplicação do sufixo "| Intervia".
   */
  public sanitizarMetaTitulo(titulo: string): string {
    let limpo = this.sanitizarTextoPuro(titulo);
    // Evita sufixo duplicado caso o layout global já anexe "| Intervia"
    limpo = limpo.replace(/(\s*\|\s*App\s*Soft\s*Brazil){2,}$/i, " | Intervia");
    return this.truncarPorPalavra(limpo, SanitizadorConteudoSeo.LIMITE_TITULO);
  }

  /**
   * Sanitiza e ajusta meta description para o teto recomendado de 160 caracteres.
   */
  public sanitizarMetaDescricao(descricao: string): string {
    const limpo = this.sanitizarTextoPuro(descricao);
    return this.truncarPorPalavra(limpo, SanitizadorConteudoSeo.LIMITE_DESCRICAO);
  }

  /**
   * Sanitiza par de Pergunta e Resposta de FAQ para Schema FAQPage seguro.
   */
  public sanitizarFaq(pergunta: string, resposta: string): { pergunta: string; resposta: string } {
    return {
      pergunta: this.sanitizarTextoPuro(pergunta, SanitizadorConteudoSeo.LIMITE_PERGUNTA_FAQ),
      resposta: this.sanitizarTextoPuro(resposta, SanitizadorConteudoSeo.LIMITE_RESPOSTA_FAQ),
    };
  }

  /**
   * Normaliza um caminho de rota interna (ex: "/servicos") bloqueando path traversal e URLs externas.
   */
  public sanitizarCaminhoRota(caminho: string | null | undefined): string {
    if (!caminho || typeof caminho !== "string") return "/";

    let rota = caminho.trim();
    // Se vier URL absoluta do próprio domínio, extrai apenas o pathname
    if (/^https?:\/\//i.test(rota)) {
      try {
        const parsed = new URL(rota);
        rota = parsed.pathname || "/";
      } catch {
        return "/";
      }
    }

    // Remove query strings e fragmentos
    rota = rota.split("?")[0].split("#")[0];
    // Bloqueia caracteres perigosos e traversal
    rota = rota.replace(/\.\.+/g, "").replace(/[^a-zA-Z0-9/_-]/g, "");
    if (!rota.startsWith("/")) {
      rota = `/${rota}`;
    }
    if (rota.length > 1 && rota.endsWith("/")) {
      rota = rota.slice(0, -1);
    }

    return rota || "/";
  }

  /**
   * Sanitiza HTML editorial (TinyMCE / artigos) removendo vetores XSS (CWE-79)
   * como <script>, <iframe>, <object>, <embed>, handlers inline (on*) e protocolos javascript:/vbscript:.
   */
  public sanitizarHtmlEditorial(html: string | null | undefined): string {
    if (!html || typeof html !== "string") return "";
    return html
      .replace(/<\s*(script|style|iframe|object|embed|form|meta|link|base)[^>]*>[\s\S]*?<\s*\/\s*\1\s*>/gi, "")
      .replace(/<\s*(script|iframe|object|embed|meta|link|base)[^>]*\/?>/gi, "")
      .replace(/\son[a-z]+\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi, "")
      .replace(/(href|src)\s*=\s*(["'])\s*(?:javascript|vbscript|data:text\/html)[^"']*\2/gi, '$1="#"')
      .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, "")
      .trim();
  }

  private truncarPorPalavra(texto: string, limite: number): string {
    if (texto.length <= limite) return texto;
    const cortado = texto.slice(0, limite).trim();
    const ultimoEspaco = cortado.lastIndexOf(" ");
    if (ultimoEspaco > Math.floor(limite * 0.65)) {
      return cortado.slice(0, ultimoEspaco).replace(/[,.;:|\-–]+$/, "").trim();
    }
    return cortado;
  }
}

export const sanitizadorConteudoSeo = new SanitizadorConteudoSeo();
