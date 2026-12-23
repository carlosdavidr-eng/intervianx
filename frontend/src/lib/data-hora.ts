/**
 * Utilitário de Data e Hora no Padrão Brasileiro (America/Sao_Paulo - UTC-3)
 * Utilizado para exibição consistente em componentes Client e Server Side no Next.js
 */

export const FUSO_HORARIO_BRASIL = "America/Sao_Paulo";
export const LOCALIDADE_BRASIL = "pt-BR";

/**
 * Retorna a data formatada no padrão brasileiro oficial: DD/MM/AAAA
 */
export function formatarDataBrasil(data?: Date | string | number | null): string {
  if (!data) return "";
  try {
    const d = typeof data === "string" || typeof data === "number" ? new Date(data) : data;
    if (isNaN(d.getTime())) return "";
    return d.toLocaleDateString(LOCALIDADE_BRASIL, {
      timeZone: FUSO_HORARIO_BRASIL,
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
    });
  } catch {
    return "";
  }
}

/**
 * Retorna a data e hora completas formatadas: DD/MM/AAAA às HH:mm:ss
 */
export function formatarDataHoraBrasil(data?: Date | string | number | null): string {
  if (!data) return "";
  try {
    const d = typeof data === "string" || typeof data === "number" ? new Date(data) : data;
    if (isNaN(d.getTime())) return "";
    return d.toLocaleString(LOCALIDADE_BRASIL, {
      timeZone: FUSO_HORARIO_BRASIL,
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
    });
  } catch {
    return "";
  }
}

/**
 * Retorna apenas o horário formatado no padrão brasileiro: HH:mm
 */
export function formatarHoraBrasil(data?: Date | string | number | null, incluirSegundos: boolean = false): string {
  if (!data) return "";
  try {
    const d = typeof data === "string" || typeof data === "number" ? new Date(data) : data;
    if (isNaN(d.getTime())) return "";
    return d.toLocaleTimeString(LOCALIDADE_BRASIL, {
      timeZone: FUSO_HORARIO_BRASIL,
      hour: "2-digit",
      minute: "2-digit",
      ...(incluirSegundos ? { second: "2-digit" } : {}),
    });
  } catch {
    return "";
  }
}

/**
 * Retorna a data por extenso no padrão brasileiro (ex: "21 de agosto de 2026")
 */
export function formatarDataExtensoBrasil(data?: Date | string | number | null): string {
  if (!data) return "";
  try {
    const d = typeof data === "string" || typeof data === "number" ? new Date(data) : data;
    if (isNaN(d.getTime())) return "";
    return d.toLocaleDateString(LOCALIDADE_BRASIL, {
      timeZone: FUSO_HORARIO_BRASIL,
      day: "numeric",
      month: "long",
      year: "numeric",
    });
  } catch {
    return "";
  }
}

/**
 * Retorna a data em formato curto com mês abreviado (ex: "21 Ago 2026")
 */
export function formatarDataCurtaBrasil(data?: Date | string | number | null): string {
  if (!data) return "";
  try {
    const d = typeof data === "string" || typeof data === "number" ? new Date(data) : data;
    if (isNaN(d.getTime())) return "";
    return d.toLocaleDateString(LOCALIDADE_BRASIL, {
      timeZone: FUSO_HORARIO_BRASIL,
      day: "2-digit",
      month: "short",
      year: "numeric",
    }).replace(/\./g, "");
  } catch {
    return "";
  }
}

/**
 * Retorna a data e hora atual do fuso de Brasília
 */
export function obterAgoraBrasil(): Date {
  return new Date();
}
