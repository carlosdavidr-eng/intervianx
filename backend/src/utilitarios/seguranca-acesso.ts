import crypto from "crypto";
import { Request } from "express";

export interface InfoDispositivo {
  dispositivo: string;
  navegador: string;
  sistemaOperacional: string;
}

export function validarSenhaForte(senha: string): { valido: boolean; mensagem?: string } {
  if (typeof senha !== "string" || senha.length < 8) {
    return { valido: false, mensagem: "A senha deve conter no mínimo 8 caracteres." };
  }

  const temMaiuscula = /[A-Z]/.test(senha);
  const temMinuscula = /[a-z]/.test(senha);
  const temNumero = /[0-9]/.test(senha);
  const temEspecial = /[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?~`]/.test(senha);

  if (!temMaiuscula) {
    return { valido: false, mensagem: "A senha deve conter ao menos 1 letra maiúscula." };
  }
  if (!temMinuscula) {
    return { valido: false, mensagem: "A senha deve conter ao menos 1 letra minúscula." };
  }
  if (!temNumero) {
    return { valido: false, mensagem: "A senha deve conter ao menos 1 número." };
  }
  if (!temEspecial) {
    return { valido: false, mensagem: "A senha deve conter ao menos 1 caractere especial (!@#$%...)." };
  }

  return { valido: true };
}

export function analisarUserAgent(ua?: string): InfoDispositivo {
  if (!ua) {
    return {
      dispositivo: "Desconhecido",
      navegador: "Desconhecido",
      sistemaOperacional: "Desconhecido",
    };
  }

  let dispositivo = "Desktop";
  if (/mobile|android|iphone|ipad|ipod|blackberry|opera mini|iemobile/i.test(ua)) {
    dispositivo = /ipad|tablet/i.test(ua) ? "Tablet" : "Mobile";
  }

  let navegador = "Outro";
  if (/edg/i.test(ua)) navegador = "Microsoft Edge";
  else if (/chrome|crios/i.test(ua) && !/opr|opera/i.test(ua)) navegador = "Google Chrome";
  else if (/safari/i.test(ua) && !/chrome|crios/i.test(ua)) navegador = "Apple Safari";
  else if (/firefox|fxios/i.test(ua)) navegador = "Mozilla Firefox";
  else if (/opr|opera/i.test(ua)) navegador = "Opera";

  let sistemaOperacional = "Outro";
  if (/windows/i.test(ua)) sistemaOperacional = "Windows";
  else if (/macintosh|mac os x/i.test(ua)) sistemaOperacional = "macOS";
  else if (/android/i.test(ua)) sistemaOperacional = "Android";
  else if (/iphone|ipad|ipod/i.test(ua)) sistemaOperacional = "iOS";
  else if (/linux/i.test(ua)) sistemaOperacional = "Linux";

  return { dispositivo, navegador, sistemaOperacional };
}

export function obterIpRequisicao(req: Request): string {
  const forwarded = req.headers["x-forwarded-for"];
  if (typeof forwarded === "string") {
    return forwarded.split(",")[0].trim();
  }
  if (Array.isArray(forwarded) && forwarded.length > 0) {
    return forwarded[0].trim();
  }
  return req.socket?.remoteAddress || req.ip || "127.0.0.1";
}

export function gerarTokenAleatorioHex(bytes = 32): string {
  return crypto.randomBytes(bytes).toString("hex");
}

export function gerarHashSha256(texto: string): string {
  return crypto.createHash("sha256").update(texto).digest("hex");
}
