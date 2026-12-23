import { Request, Response, NextFunction } from "express";

const CHAVES_PERIGOSAS = new Set(["__proto__", "constructor", "prototype"]);

/**
 * Sanitiza recursivamente objetos removendo chaves perigosas que causam Prototype Pollution.
 */
export function sanitizarSeguro<T>(dado: T): T {
  if (!dado || typeof dado !== "object") {
    return dado;
  }

  if (Array.isArray(dado)) {
    return dado.map((item) => sanitizarSeguro(item)) as unknown as T;
  }

  const objetoLimpo: Record<string, unknown> = {};

  for (const [chave, valor] of Object.entries(dado)) {
    if (!CHAVES_PERIGOSAS.has(chave.toLowerCase())) {
      objetoLimpo[chave] = sanitizarSeguro(valor);
    } else {
      console.warn(`[SEGURANÇA] Tentativa de Prototype Pollution bloqueada na chave: "${chave}"`);
    }
  }

  return objetoLimpo as T;
}

/**
 * Middleware Express para proteção e sanitização global contra Prototype Pollution (CWE-1321).
 */
export function intermediarioProtecaoPrototipo(req: Request, _res: Response, next: NextFunction) {
  if (req.body && typeof req.body === "object") {
    req.body = sanitizarSeguro(req.body);
  }

  if (req.query && typeof req.query === "object") {
    req.query = sanitizarSeguro(req.query);
  }

  if (req.params && typeof req.params === "object") {
    req.params = sanitizarSeguro(req.params);
  }

  next();
}
