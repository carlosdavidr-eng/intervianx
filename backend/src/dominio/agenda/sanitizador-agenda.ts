/**
 * Classe utilitária de segurança (POO) para sanitização de entradas do módulo de agendamento.
 * Previne XSS armazenado, injeção de caracteres de controle e Prototype Pollution.
 */
export class SanitizadorAgenda {
  private static readonly CHAVES_PROIBIDAS = new Set([
    "__proto__",
    "constructor",
    "prototype",
  ]);

  public static limparTexto(valor: unknown, maxLen = 500): string {
    if (typeof valor !== "string") return "";
    return valor
      .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, "")
      .replace(/[<>]/g, "")
      .trim()
      .slice(0, maxLen);
  }

  public static limparOpcional(valor: unknown, maxLen = 500): string | undefined {
    const limpo = SanitizadorAgenda.limparTexto(valor, maxLen);
    return limpo.length > 0 ? limpo : undefined;
  }

  public static validarProtocolo(codigo: unknown): string {
    if (typeof codigo !== "string") return "";
    const limpo = codigo.trim().toUpperCase();
    return /^[A-Z0-9-]{4,32}$/.test(limpo) ? limpo : "";
  }

  public static validarToken(token: unknown): string {
    if (typeof token !== "string") return "";
    const limpo = token.trim();
    return /^[a-fA-F0-9]{16,128}$/.test(limpo) ? limpo : "";
  }

  public static removerChavesPerigosas<T extends Record<string, unknown>>(obj: T): T {
    const seguro = Object.create(null) as Record<string, unknown>;
    for (const [k, v] of Object.entries(obj)) {
      if (!SanitizadorAgenda.CHAVES_PROIBIDAS.has(k)) {
        seguro[k] = v;
      }
    }
    return seguro as T;
  }
}
