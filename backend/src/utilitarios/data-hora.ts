/**
 * Módulo de utilitários para Manipulação de Data e Hora
 * Padrão Oficial Brasileiro (America/Sao_Paulo - UTC-3)
 */

export const FUSO_HORARIO_BRASIL = "America/Sao_Paulo";
export const LOCALIDADE_BRASIL = "pt-BR";

// Garante que o runtime Node.js opere em UTC-3 por padrão
if (!process.env.TZ) {
  process.env.TZ = FUSO_HORARIO_BRASIL;
}

/**
 * Retorna a data e hora atual instantânea configurada no fuso de São Paulo
 */
export function obterDataHoraAtualBrasil(): Date {
  return new Date();
}

/**
 * Retorna a data e hora atual formatada em string no padrão brasileiro (DD/MM/AAAA HH:mm:ss)
 */
export function obterDataHoraFormatadaBrasil(data: Date | string | number = new Date()): string {
  const d = typeof data === "string" || typeof data === "number" ? new Date(data) : data;
  return d.toLocaleString(LOCALIDADE_BRASIL, {
    timeZone: FUSO_HORARIO_BRASIL,
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  });
}

export const formatarDataHoraBrasil = obterDataHoraFormatadaBrasil;

/**
 * Retorna apenas a data formatada no padrão brasileiro (DD/MM/AAAA)
 */
export function formatarDataBrasil(data: Date | string | number = new Date()): string {
  const d = typeof data === "string" || typeof data === "number" ? new Date(data) : data;
  return d.toLocaleDateString(LOCALIDADE_BRASIL, {
    timeZone: FUSO_HORARIO_BRASIL,
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  });
}

/**
 * Retorna apenas o horário formatado no padrão brasileiro (HH:mm:ss)
 */
export function formatarHoraBrasil(data: Date | string | number = new Date()): string {
  const d = typeof data === "string" || typeof data === "number" ? new Date(data) : data;
  return d.toLocaleTimeString(LOCALIDADE_BRASIL, {
    timeZone: FUSO_HORARIO_BRASIL,
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  });
}

/**
 * Retorna a data por extenso no padrão brasileiro (ex: "21 de agosto de 2026")
 */
export function formatarDataExtensoBrasil(data: Date | string | number = new Date()): string {
  const d = typeof data === "string" || typeof data === "number" ? new Date(data) : data;
  return d.toLocaleDateString(LOCALIDADE_BRASIL, {
    timeZone: FUSO_HORARIO_BRASIL,
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

/**
 * Retorna um objeto completo com todas as informações de data e hora do servidor
 */
export function obterDiagnosticoDataHora() {
  const agora = new Date();
  return {
    fusoHorario: FUSO_HORARIO_BRASIL,
    offset: "UTC-3",
    dataHoraFormatada: obterDataHoraFormatadaBrasil(agora),
    dataFormatada: formatarDataBrasil(agora),
    horaFormatada: formatarHoraBrasil(agora),
    dataExtenso: formatarDataExtensoBrasil(agora),
    iso: agora.toISOString(),
    timestamp: agora.getTime(),
  };
}
