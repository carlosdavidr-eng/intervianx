import crypto from "crypto";
import { Request } from "express";

/**
 * Compara dois segredos em tempo constante (previne timing attacks).
 */
export function compararSegredosTempoConstante(recebido: string, esperado: string): boolean {
  if (!recebido || !esperado) return false;
  const bufRecebido = Buffer.from(recebido, "utf8");
  const bufEsperado = Buffer.from(esperado, "utf8");
  if (bufRecebido.length !== bufEsperado.length) return false;
  return crypto.timingSafeEqual(bufRecebido, bufEsperado);
}

/**
 * Validação fail-closed para endpoints de Cron Job.
 * Exige segredo configurado no ambiente (CRON_SECRET ou CACHE_SECRET)
 * e enviado exclusivamente via header HTTP (x-cron-secret ou x-cache-secret).
 */
export function validarSegredoCron(req: Request): boolean {
  const segredoEsperado = (process.env.CRON_SECRET || process.env.CACHE_SECRET || "").trim();
  if (!segredoEsperado) {
    return false;
  }

  const segredoRecebido = (
    (req.headers["x-cron-secret"] as string) ||
    (req.headers["x-cache-secret"] as string) ||
    ""
  ).trim();

  return compararSegredosTempoConstante(segredoRecebido, segredoEsperado);
}
