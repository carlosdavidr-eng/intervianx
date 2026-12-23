/**
 * Guardião de Segurança (POO) para sanitização de entradas, prevenção contra XSS,
 * Prototype Pollution e detecção anti-bot (Honeypot + tempo mínimo de preenchimento).
 */
export class SecurityGuard {
  private static readonly CHAVES_PROIBIDAS = new Set([
    "__proto__",
    "constructor",
    "prototype",
  ]);

  public sanitizarTexto(valor: unknown, maxLen = 500): string {
    if (typeof valor !== "string") return "";
    return valor
      .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, "")
      .replace(/[<>]/g, "")
      .trim()
      .slice(0, maxLen);
  }

  public sanitizarObjeto<T extends Record<string, unknown>>(dados: T): T {
    const limpo = Object.create(null) as Record<string, unknown>;
    for (const [chave, valor] of Object.entries(dados)) {
      if (SecurityGuard.CHAVES_PROIBIDAS.has(chave)) continue;
      if (typeof valor === "string") {
        limpo[chave] = this.sanitizarTexto(valor, 1500);
      } else {
        limpo[chave] = valor;
      }
    }
    return limpo as T;
  }

  public validarTempoPreenchimento(inicioMs: number, minMs = 1500): boolean {
    if (!inicioMs || Number.isNaN(inicioMs)) return true;
    return Date.now() - inicioMs >= minMs;
  }

  public verificarHoneypot(valorCampoOculto: unknown): boolean {
    return typeof valorCampoOculto !== "string" || valorCampoOculto.trim().length === 0;
  }
}

export const securityGuard = new SecurityGuard();
