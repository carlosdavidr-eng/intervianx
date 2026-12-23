"use client";

import { ReactNode } from "react";

export interface AdminMobileMetric {
  label: string;
  value: ReactNode;
  subValue?: ReactNode;
  destaque?: "navy" | "sky" | "emerald" | "red" | "amber" | "default";
  span2?: boolean;
}

export interface AdminMobileCardProps {
  /** Miniatura opcional (quadrada 1:1 ou wide 16:9) */
  media?: ReactNode;
  /** Título principal do card */
  titulo: ReactNode;
  /** Subtítulo / slug / código secundário */
  subtitulo?: ReactNode;
  /** Selo de ordem ou identificador curto ao lado do título (ex: #1) */
  codigo?: ReactNode;
  /** Pill de status no canto superior direito */
  status?: ReactNode;
  /** Métricas principais em grid 2 colunas (UI/UX Pro Max) */
  metricas?: AdminMobileMetric[];
  /** Linha opcional de badges/tags (benefícios, categorias, plataformas) */
  badges?: ReactNode;
  /** Alerta ou observação opcional */
  alerta?: ReactNode;
  /** Barra de ações tátil no rodapé do card */
  acoes?: ReactNode;
  /** Classe extra opcional */
  className?: string;
}

const COR_METRICA: Record<NonNullable<AdminMobileMetric["destaque"]>, string> = {
  navy: "text-[#283583] dark:text-white",
  sky: "text-[#0086CD] dark:text-[#88D1F5]",
  emerald: "text-emerald-700 dark:text-emerald-400",
  red: "text-[#E40521] dark:text-rose-400",
  amber: "text-amber-700 dark:text-amber-300",
  default: "text-slate-800 dark:text-slate-100",
};

/**
 * Cartão Mobile UI/UX Pro Max (Intervia 2026) para listagens CRUD do /admin.
 * Substitui tabelas largas em telas < 768px por cards nativos com hierarquia clara,
 * grid 2 colunas para métricas e barra de ações táteis.
 */
export default function AdminMobileCard({
  media,
  titulo,
  subtitulo,
  codigo,
  status,
  metricas,
  badges,
  alerta,
  acoes,
  className = "",
}: AdminMobileCardProps) {
  return (
    <article
      className={`rounded-[20px] bg-white dark:bg-[#0E152B] border border-slate-200/90 dark:border-slate-800 shadow-[0_8px_24px_-12px_rgba(40,53,131,0.14)] dark:shadow-none overflow-hidden transition-all ${className}`}
    >
      {/* Cabeçalho: Mídia + Título/Slug + Status */}
      <div className="p-4 pb-3 flex items-start gap-3">
        {media && <div className="shrink-0">{media}</div>}

        <div className="min-w-0 flex-1">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-1.5 flex-wrap">
                <h3 className="text-sm font-semibold text-[#283583] dark:text-white leading-snug tracking-tight break-words">
                  {titulo}
                </h3>
                {codigo && (
                  <span className="text-[11px] font-mono font-semibold text-slate-400 dark:text-slate-500">
                    {codigo}
                  </span>
                )}
              </div>
              {subtitulo && (
                <div className="mt-0.5 text-[11px] font-mono text-slate-500 dark:text-slate-400 truncate">
                  {subtitulo}
                </div>
              )}
            </div>
            {status && <div className="shrink-0">{status}</div>}
          </div>
        </div>
      </div>

      {/* Grid 2 colunas de Métricas / Dados Estruturados */}
      {metricas && metricas.length > 0 && (
        <div className="px-4 pb-3 grid grid-cols-2 gap-2">
          {metricas.map((m, idx) => (
            <div
              key={idx}
              className={`rounded-2xl bg-[#F8FAFC] dark:bg-[#070B19]/80 border border-slate-100 dark:border-slate-800/80 px-3 py-2.5 ${
                m.span2 ? "col-span-2" : ""
              }`}
            >
              <span className="block text-[11px] font-medium uppercase tracking-wider text-slate-400 dark:text-slate-500">
                {m.label}
              </span>
              <div
                className={`mt-0.5 text-[13px] font-semibold tabular-nums leading-snug break-words ${
                  COR_METRICA[m.destaque || "default"]
                }`}
              >
                {m.value}
              </div>
              {m.subValue && (
                <div className="mt-0.5 text-[11px] font-medium text-slate-500 dark:text-slate-400 leading-tight">
                  {m.subValue}
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {/* Linha de Badges / Chips */}
      {badges && <div className="px-4 pb-3 flex flex-wrap items-center gap-1.5">{badges}</div>}

      {/* Alerta / Observação */}
      {alerta && <div className="px-4 pb-3">{alerta}</div>}

      {/* Barra de Ações Táteis */}
      {acoes && (
        <div className="px-3.5 py-2.5 bg-[#F8FAFC]/90 dark:bg-[#070B19]/60 border-t border-slate-100 dark:border-slate-800/80 flex items-center gap-2">
          {acoes}
        </div>
      )}
    </article>
  );
}
