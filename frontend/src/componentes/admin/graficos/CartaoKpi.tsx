"use client";

import React from "react";
import { useCountUp } from "@/componentes/hooks/useCountUp";

interface CartaoKpiProps {
  rotulo: string;
  valor: number;
  icone: React.ReactNode;
  sufixo?: string;
  destaque?: boolean;
  tendencia?: number;
  rotuloTendencia?: string;
}

export default function CartaoKpi({
  rotulo,
  valor,
  icone,
  sufixo,
  destaque = false,
  tendencia,
  rotuloTendencia,
}: CartaoKpiProps) {
  const { ref, valor: valorAnimado } = useCountUp(valor);

  return (
      <div
        className={`
        rounded-2xl p-4 border transition-all duration-300 shadow-sm
        ${
          destaque
            ? "bg-gradient-to-br from-primary-50 via-indigo-50/40 to-cyan-50/40 dark:from-primary-500/10 dark:via-indigo-500/5 dark:to-cyan-500/5 border-primary-300 dark:border-primary-500/30"
            : "bg-white dark:bg-[#070b18] border-slate-200/80 dark:border-white/10 hover:border-slate-300 dark:hover:border-white/20"
        }
      `}
      >
        <div className="flex items-center justify-between mb-2">
          <span className="w-8 h-8 rounded-lg bg-slate-100 dark:bg-white/5 border border-slate-200 dark:border-white/10 flex items-center justify-center text-sm shrink-0" aria-hidden="true">
            {icone}
          </span>
          {tendencia !== undefined && (
            <span
              className={`text-[11px] font-mono font-medium px-2 py-0.5 rounded-full ${
                tendencia >= 0
                  ? "bg-emerald-50 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-500/25"
                  : "bg-rose-50 dark:bg-rose-500/15 text-rose-700 dark:text-rose-400 border border-rose-200 dark:border-rose-500/25"
              }`}
            >
              {tendencia >= 0 ? "▲ +" : "▼ "}
              {Math.abs(tendencia)}%
            </span>
          )}
        </div>

        <p className="admin-label text-[11px] font-medium uppercase tracking-wider text-slate-500 dark:text-slate-400">
          {rotulo}
        </p>

        <p className="admin-kpi text-lg xl:text-[22px] font-semibold leading-tight text-slate-900 dark:text-white mt-0.5 tabular-nums">
          <span ref={ref}>{valorAnimado}</span>
          {sufixo && <span className="text-[11px] font-medium text-slate-400 ml-1">{sufixo}</span>}
        </p>

        {rotuloTendencia && (
          <p className="admin-helper text-[11px] text-slate-500 dark:text-slate-400 mt-1 font-normal">
            {rotuloTendencia}
          </p>
        )}
      </div>
  );
}
