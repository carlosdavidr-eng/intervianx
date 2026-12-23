import React, { ReactNode } from "react";

interface EstadoVazioProps {
  icone?: ReactNode;
  titulo: string;
  descricao: string;
}

export default function EstadoVazio({ icone, titulo, descricao }: EstadoVazioProps) {
  return (
    <div className="rounded-3xl bg-white dark:bg-[#070b18] border border-slate-200/80 dark:border-white/10 p-12 text-center shadow-sm transition-colors">
      <div className="flex justify-center mb-4 text-primary-500" aria-hidden="true">
        {icone || (
          <svg className="w-12 h-12 text-slate-400 dark:text-slate-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M20 13V6a2 2 0 00-2-2H6a2 2 0 00-2 2v7m16 0v5a2 2 0 01-2 2H6a2 2 0 01-2-2v-5m16 0h-2.586a1 1 0 00-.707.293l-2.414 2.414a1 1 0 01-.707.293h-3.172a1 1 0 01-.707-.293l-2.414-2.414A1 1 0 006.586 13H4" />
          </svg>
        )}
      </div>
      <h3 className="text-sm font-extrabold text-slate-900 dark:text-white mb-1.5 tracking-tight">
        {titulo}
      </h3>
      <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 max-w-md mx-auto">
        {descricao}
      </p>
    </div>
  );
}
