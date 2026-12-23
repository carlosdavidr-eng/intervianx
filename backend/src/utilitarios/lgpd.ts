import crypto from "crypto";

/**
 * Anonimiza endereços IP para cumprir o princípio da minimização e privacidade por padrão.
 * - IPv4: mascara o último octeto (ex: 192.168.1.100 -> 192.168.1.0)
 * - IPv6: mascara os últimos 80 bits (ex: 2001:db8:85a3::8a2e:370:7334 -> 2001:db8:85a3::0)
 */
export function anonimizarIp(ip?: string | null): string {
  if (!ip) return "0.0.0.0";
  
  // Trata prefixo IPv4-mapped IPv6 (ex: ::ffff:192.168.1.1)
  const ipLimpo = ip.replace(/^::ffff:/, "").trim();

  // IPv4
  if (ipLimpo.includes(".")) {
    const partes = ipLimpo.split(".");
    if (partes.length === 4) {
      return `${partes[0]}.${partes[1]}.${partes[2]}.0`;
    }
  }

  // IPv6
  if (ipLimpo.includes(":")) {
    const partes = ipLimpo.split(":");
    if (partes.length >= 4) {
      return `${partes.slice(0, 3).join(":")}::0`;
    }
  }

  return "anonimizado";
}

/**
 * Gera hash criptográfico SHA-256 de um texto para fins de comprovação e auditoria de consentimento.
 */
export function gerarHashTermo(conteudo: string): string {
  return crypto.createHash("sha256").update(conteudo.trim()).digest("hex");
}

/**
 * Gera um número de protocolo único e legível para solicitações do titular (Art. 18 LGPD).
 * Formato: LGPD-2026-XXXXXX
 */
export function gerarProtocoloLgpd(): string {
  const ano = new Date().getFullYear();
  const aleatorio = crypto.randomBytes(3).toString("hex").toUpperCase();
  return `LGPD-${ano}-${aleatorio}`;
}

/**
 * Calcula a data limite para cumprimento do prazo legal da LGPD (padrão: 15 dias corridos/úteis).
 */
export function calcularPrazoLegal(dias: number = 15): Date {
  const data = new Date();
  data.setDate(data.getDate() + dias);
  return data;
}
