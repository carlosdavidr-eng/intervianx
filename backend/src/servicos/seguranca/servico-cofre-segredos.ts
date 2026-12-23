import crypto from "crypto";

export interface SegredoCifradoAes256Gcm {
  cifradoBase64: string;
  ivHex: string;
  authTagHex: string;
}

function obterChavesCandidatasCofre(): Buffer[] {
  const chavesTexto = [
    process.env.COFRE_CHAVE_AES256,
    process.env.NFSE_CHAVE_COFRE_AES256,
    "intervia-chave-cofre-nfse-aes256-zero-trust-2026",
    process.env.SEGREDO_JWT,
    process.env.CHAVE_CRIPTOGRAFIA,
  ].filter(Boolean) as string[];

  const buffersUnicos: Buffer[] = [];
  const hashesVistos = new Set<string>();

  for (const texto of chavesTexto) {
    const hashBuf = crypto.createHash("sha256").update(texto, "utf8").digest();
    const hex = hashBuf.toString("hex");
    if (!hashesVistos.has(hex)) {
      hashesVistos.add(hex);
      buffersUnicos.push(hashBuf);
    }
  }

  return buffersUnicos;
}

function obterChaveMestraCofre(): Buffer {
  const lista = obterChavesCandidatasCofre();
  return lista[0];
}

/**
 * Cofre Criptográfico Zero-Trust (AES-256-GCM) para armazenamento seguro em repouso
 * de chaves privadas (Google Service Account JSON, Certificados ICP-Brasil A1, tokens de integração).
 */
export const servicoCofreSegredos = {
  cifrarBuffer(dados: Buffer): SegredoCifradoAes256Gcm {
    const chave = obterChaveMestraCofre();
    const iv = crypto.randomBytes(12);
    const cipher = crypto.createCipheriv("aes-256-gcm", chave, iv);
    const cifrado = Buffer.concat([cipher.update(dados), cipher.final()]);
    const authTag = cipher.getAuthTag();

    return {
      cifradoBase64: cifrado.toString("base64"),
      ivHex: iv.toString("hex"),
      authTagHex: authTag.toString("hex"),
    };
  },

  decifrarParaBuffer(dados: SegredoCifradoAes256Gcm): Buffer {
    const chaves = obterChavesCandidatasCofre();
    const iv = Buffer.from(dados.ivHex, "hex");
    const authTag = Buffer.from(dados.authTagHex, "hex");
    const cifrado = Buffer.from(dados.cifradoBase64, "base64");

    let ultimoErro: Error | null = null;
    for (const chave of chaves) {
      try {
        const decipher = crypto.createDecipheriv("aes-256-gcm", chave, iv);
        decipher.setAuthTag(authTag);
        return Buffer.concat([decipher.update(cifrado), decipher.final()]);
      } catch (err: any) {
        ultimoErro = err;
      }
    }

    throw ultimoErro || new Error("Falha ao decifrar segredo no cofre AES-256-GCM.");
  },

  cifrarTexto(texto: string): SegredoCifradoAes256Gcm {
    return this.cifrarBuffer(Buffer.from(texto, "utf8"));
  },

  decifrarParaTexto(dados: SegredoCifradoAes256Gcm): string {
    const buf = this.decifrarParaBuffer(dados);
    const texto = buf.toString("utf8");
    buf.fill(0);
    return texto;
  },
};

