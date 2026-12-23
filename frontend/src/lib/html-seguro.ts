/**
 * Utilitário de sanitização segura de HTML vindo do EditorTinyMCE.
 * Remove tags/atributos perigosos (script, iframe, object, embed, on*, javascript:)
 * e mantém formatação editorial limpa (p, br, strong, em, listas, títulos, tabelas, links).
 */
export function sanitizarHtmlEditorial(entrada: string | null | undefined): string {
  if (!entrada) return "";
  let html = String(entrada);

  // Se for texto plano sem tags HTML, converte quebras de linha em parágrafos limpos
  // sem re-escapar entidades HTML válidas (ex.: &ecirc;, &ccedil;, &nbsp;)
  const temTagHtml = /<\/?(p|br|div|h[1-6]|ul|ol|li|strong|b|em|i|u|a|table|blockquote|span)\b/i.test(html);
  if (!temTagHtml) {
    const escapado = html
      .replace(/&(?!(?:[a-zA-Z]+|#\d+|#x[0-9a-fA-F]+);)/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;");
    return escapado
      .split(/\n{2,}/)
      .map((p) => `<p>${p.replace(/\n/g, "<br />")}</p>`)
      .join("");
  }

  // Remove tags perigosas e seu conteúdo
  html = html.replace(/<\s*(script|style|iframe|object|embed|form|input|button|meta|link)[^>]*>[\s\S]*?<\s*\/\s*\1\s*>/gi, "");
  html = html.replace(/<\s*(script|style|iframe|object|embed|form|input|button|meta|link)[^>]*\/?>/gi, "");

  // Remove atributos inline de eventos (onClick, onError, etc.)
  html = html.replace(/\s+on[a-z]+\s*=\s*("[^"]*"|'[^']*'|[^\s>]+)/gi, "");

  // Bloqueia URLs javascript: / vbscript: / data:text/html em href/src
  html = html.replace(/(href|src)\s*=\s*("|\')\s*(javascript|vbscript|data:text\/html)[^"']*("|\')/gi, '$1="#"');

  return html;
}
