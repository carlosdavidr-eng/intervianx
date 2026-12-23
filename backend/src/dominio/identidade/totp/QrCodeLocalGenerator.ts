import QRCode from "qrcode";

/**
 * Gera QR Code 100% localmente em memória (DataURL PNG / SVG),
 * garantindo que o segredo TOTP jamais seja enviado para APIs externas.
 */
export class QrCodeLocalGenerator {
  public async gerarDataUrlPng(conteudo: string): Promise<string> {
    return QRCode.toDataURL(conteudo, {
      errorCorrectionLevel: "M",
      type: "image/png",
      width: 260,
      margin: 2,
      color: {
        dark: "#09090B",
        light: "#FFFFFF",
      },
    });
  }
}

export const qrCodeLocalGenerator = new QrCodeLocalGenerator();
