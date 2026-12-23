import crypto from "crypto";

const ALFABETO_BASE32 = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";

export interface ResultadoVerificacaoTotp {
  valido: boolean;
  passoUsado?: number;
  motivo?: string;
}

/**
 * Verificador TOTP (RFC 6238 / RFC 4226) 100% nativo em node:crypto (HMAC-SHA1 + Base32),
 * sem dependências externas, com janela controlada (±1 passo de 30s) e proteção anti-replay.
 */
export class TotpVerifier {
  private readonly periodoSegundos: number;
  private readonly digitos: number;
  private readonly janelaTolerancia: number;

  constructor(periodoSegundos = 30, digitos = 6, janelaTolerancia = 1) {
    this.periodoSegundos = periodoSegundos;
    this.digitos = digitos;
    this.janelaTolerancia = janelaTolerancia;
  }

  /**
   * Gera um segredo criptográfico Base32 de alta entropia (padrão: 20 bytes = 160 bits).
   */
  public gerarSegredoBase32(tamanhoBytes = 20): string {
    const bytes = crypto.randomBytes(tamanhoBytes);
    let bits = 0;
    let valor = 0;
    let saida = "";

    for (let i = 0; i < bytes.length; i++) {
      valor = (valor << 8) | bytes[i];
      bits += 8;
      while (bits >= 5) {
        saida += ALFABETO_BASE32[(valor >>> (bits - 5)) & 31];
        bits -= 5;
      }
    }

    if (bits > 0) {
      saida += ALFABETO_BASE32[(valor << (5 - bits)) & 31];
    }

    return saida;
  }

  public decodificarBase32(segredoBase32: string): Buffer {
    const limpo = segredoBase32.toUpperCase().replace(/[^A-Z2-7]/g, "");
    let bits = 0;
    let valor = 0;
    const bytes: number[] = [];

    for (let i = 0; i < limpo.length; i++) {
      const idx = ALFABETO_BASE32.indexOf(limpo[i]);
      if (idx === -1) continue;
      valor = (valor << 5) | idx;
      bits += 5;
      if (bits >= 8) {
        bytes.push((valor >>> (bits - 8)) & 255);
        bits -= 8;
      }
    }

    return Buffer.from(bytes);
  }

  public gerarCodigoParaPasso(segredoBase32: string, passo: number): string {
    const chave = this.decodificarBase32(segredoBase32);
    const contadorBuf = Buffer.alloc(8);
    const passoBig = BigInt(passo);
    contadorBuf.writeBigUInt64BE(passoBig, 0);

    const hmac = crypto.createHmac("sha1", chave).update(contadorBuf).digest();
    const offset = hmac[hmac.length - 1] & 0x0f;
    const codigoBinario =
      ((hmac[offset] & 0x7f) << 24) |
      ((hmac[offset + 1] & 0xff) << 16) |
      ((hmac[offset + 2] & 0xff) << 8) |
      (hmac[offset + 3] & 0xff);

    const divisor = Math.pow(10, this.digitos);
    return String(codigoBinario % divisor).padStart(this.digitos, "0");
  }

  public gerarOtpAuthUri(email: string, segredoBase32: string, issuer = "intervia"): string {
    const label = `${encodeURIComponent(issuer)}:${encodeURIComponent(email)}`;
    const params = new URLSearchParams({
      secret: segredoBase32,
      issuer,
      algorithm: "SHA1",
      digits: String(this.digitos),
      period: String(this.periodoSegundos),
    });
    return `otpauth://totp/${label}?${params.toString()}`;
  }

  /**
   * Valida código TOTP de 6 dígitos em tempo constante, aplicando anti-replay
   * (impede reutilização do mesmo código/passo ou de passos anteriores).
   */
  public verificar(
    segredoBase32: string,
    codigoInformado: string,
    ultimoPassoUsado?: number | bigint | null,
    timestampMs = Date.now()
  ): ResultadoVerificacaoTotp {
    const codigoLimpo = String(codigoInformado || "").replace(/\D/g, "");
    if (codigoLimpo.length !== this.digitos) {
      return { valido: false, motivo: "FORMATO_INVALIDO" };
    }

    const passoAtual = Math.floor(timestampMs / 1000 / this.periodoSegundos);
    const ultimoUsadoNum =
      ultimoPassoUsado !== undefined && ultimoPassoUsado !== null ? Number(ultimoPassoUsado) : null;

    for (let delta = -this.janelaTolerancia; delta <= this.janelaTolerancia; delta++) {
      const passoCandidato = passoAtual + delta;
      const esperado = this.gerarCodigoParaPasso(segredoBase32, passoCandidato);

      const bufInformado = Buffer.from(codigoLimpo, "utf8");
      const bufEsperado = Buffer.from(esperado, "utf8");

      if (bufInformado.length === bufEsperado.length && crypto.timingSafeEqual(bufInformado, bufEsperado)) {
        if (ultimoUsadoNum !== null && passoCandidato <= ultimoUsadoNum) {
          return { valido: false, motivo: "CODIGO_JA_UTILIZADO_REPLAY" };
        }
        return { valido: true, passoUsado: passoCandidato };
      }
    }

    return { valido: false, motivo: "CODIGO_INVALIDO" };
  }
}

export const totpVerifier = new TotpVerifier();
