/**
 * Gerenciador de Token CSRF por sessão no navegador para proteção de submissões.
 */
export class CsrfTokenManager {
  private readonly chaveStorage = "@intervia:csrf-token:v1";

  public obterOuGerarToken(): string {
    if (typeof window === "undefined") return "";
    try {
      let token = sessionStorage.getItem(this.chaveStorage);
      if (!token || token.length < 32) {
        const bytes = new Uint8Array(24);
        crypto.getRandomValues(bytes);
        token = Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
        sessionStorage.setItem(this.chaveStorage, token);
      }
      return token;
    } catch {
      return "";
    }
  }

  public anexarCabecalho(headers: Record<string, string> = {}): Record<string, string> {
    const token = this.obterOuGerarToken();
    if (!token) return headers;
    return {
      ...headers,
      "X-CSRF-Token": token,
    };
  }
}

export const csrfTokenManager = new CsrfTokenManager();
