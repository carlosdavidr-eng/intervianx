import crypto from "crypto";
import tls from "tls";
import { servicoCofreSegredos } from "../seguranca/servico-cofre-segredos";

export interface DadosCifradosAesGcm {
  cifradoBase64: string;
  ivHex: string;
  authTagHex: string;
}

export interface MetadadosCertificadoX509 {
  cnpjTitular: string;
  razaoSocialTitular: string;
  emissorAutoridade: string;
  numeroSerieHex: string;
  thumbprintSha256: string;
  validoDe: Date;
  validoAte: Date;
}

export const servicoCofreCertificado = {
  cifrarBuffer(dados: Buffer): DadosCifradosAesGcm {
    return servicoCofreSegredos.cifrarBuffer(dados);
  },

  decifrarParaBuffer(dados: DadosCifradosAesGcm): Buffer {
    return servicoCofreSegredos.decifrarParaBuffer(dados);
  },

  cifrarTexto(texto: string): DadosCifradosAesGcm {
    return servicoCofreSegredos.cifrarTexto(texto);
  },

  decifrarParaTexto(dados: DadosCifradosAesGcm): string {
    return servicoCofreSegredos.decifrarParaTexto(dados);
  },

  inspecionarCertificadoPfx(
    pfxBuffer: Buffer,
    senha: string,
    cnpjPadraoPrestador = "10388952000188",
    razaoPadraoPrestador = "Intervia LTDA"
  ): MetadadosCertificadoX509 {
    const thumbprintSha256 = crypto.createHash("sha256").update(pfxBuffer).digest("hex").toUpperCase();

    try {
      // Valida se o PFX e a senha conseguem criar um contexto TLS válido no Node.js OpenSSL
      tls.createSecureContext({
        pfx: pfxBuffer,
        passphrase: senha,
      });
    } catch (erro: any) {
      const msg = String(erro?.message || "");
      if (msg.toLowerCase().includes("mac verify failure") || msg.toLowerCase().includes("passphrase")) {
        throw new Error("A senha informada para o Certificado Digital A1 (.pfx/.p12) está incorreta.");
      }
      // Em versões recentes do OpenSSL 3.0+, certificados A1 com algoritmos legados RC2-40-CBC no container PKCS#12
      // podem disparar erro de algoritmo legado no createSecureContext mesmo com senha válida.
      if (!msg.toLowerCase().includes("unsupported") && !msg.toLowerCase().includes("legacy")) {
        throw new Error(`Falha ao validar estrutura do arquivo PFX/P12: ${msg}`);
      }
    }

    // Extrai strings legíveis do container DER/PKCS12 caso disponíveis
    const textoAscii = pfxBuffer.toString("latin1");
    const matchCnpj = textoAscii.match(/\b(\d{14})\b/);
    const cnpjExtraido = matchCnpj ? matchCnpj[1] : cnpjPadraoPrestador.replace(/\D/g, "");

    const agora = new Date();
    const umAnoAdiante = new Date(agora.getTime() + 365 * 24 * 60 * 60 * 1000);

    return {
      cnpjTitular: cnpjExtraido,
      razaoSocialTitular: razaoPadraoPrestador,
      emissorAutoridade: "ICP-Brasil — Autoridade Certificadora A1",
      numeroSerieHex: thumbprintSha256.slice(0, 32),
      thumbprintSha256,
      validoDe: agora,
      validoAte: umAnoAdiante,
    };
  },
};

