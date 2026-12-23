"use client";

import React, { ReactNode, useEffect } from "react";

interface AdminFormScreenProps {
  /** Título principal da tela de edição/criação */
  titulo: string;
  /** Subtítulo / descrição ou slug oficial */
  subtitulo?: ReactNode;
  /** Selo curto opcional ao lado do título (ex: Novo, Edição, v1.0, #12) */
  badge?: ReactNode;
  /** Ação secundária opcional no canto superior direito (ex: Ver Página Pública) */
  acaoTopo?: ReactNode;
  /** Callback para voltar para a listagem */
  aoVoltar: () => void;
  /** Rótulo do botão voltar (default: Voltar) */
  textoVoltar?: string;
  /** Conteúdo do formulário (cards/seções) */
  children: ReactNode;
  /** Largura máxima do container (default: max-w-5xl) */
  larguraMax?: "max-w-4xl" | "max-w-5xl" | "max-w-6xl";
}

/**
 * Tela Cheia de Criação / Edição padronizada no modelo /admin/politicas/[id]/editar.
 * Substitui popups/modais apertados em todos os CRUDs do painel administrativo,
 * oferecendo experiência limpa, espaçosa e idêntica no Desktop e no Celular.
 */
export default function AdminFormScreen({
  titulo,
  subtitulo,
  badge,
  acaoTopo,
  aoVoltar,
  textoVoltar = "Voltar para a listagem",
  children,
  larguraMax = "max-w-5xl",
}: AdminFormScreenProps) {
  useEffect(() => {
    if (typeof window !== "undefined") {
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  }, []);

  return (
    <div className={`space-y-4 ${larguraMax} mx-auto animate-fade-in`}>
      {/* Cabeçalho Padrão Minimalista */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 pb-4 border-b border-slate-200 dark:border-white/10">
        <div className="flex items-start sm:items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={aoVoltar}
            title={textoVoltar}
            aria-label={textoVoltar}
            className="mt-0.5 sm:mt-0 p-2.5 rounded-xl bg-white dark:bg-[#0E152B] border border-slate-200/90 dark:border-white/10 text-slate-600 hover:text-[#283583] hover:border-[#283583]/40 dark:text-slate-300 dark:hover:text-white shadow-sm transition shrink-0"
          >
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
            </svg>
          </button>

          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="inline-flex items-center justify-center w-7 h-7 rounded-lg bg-[#283583]/10 border border-[#283583]/20 text-[#283583] dark:text-[#88D1F5] shrink-0">
                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z"
                  />
                </svg>
              </span>
              <h1 className="admin-h1 text-base xl:text-base xl:text-lg font-semibold text-[#283583] dark:text-white tracking-tight">
                {titulo}
              </h1>
              {badge && (
                <span className="px-2 py-0.5 rounded-md text-[11px] font-mono font-medium bg-[#283583]/10 text-[#283583] dark:text-[#88D1F5] border border-[#283583]/20">
                  {badge}
                </span>
              )}
            </div>
            {subtitulo && (
              <div className="mt-0.5 text-xs text-slate-500 dark:text-slate-400 leading-snug">
                {subtitulo}
              </div>
            )}
          </div>
        </div>

        {acaoTopo && <div className="w-full sm:w-auto flex items-center gap-2.5 shrink-0">{acaoTopo}</div>}
      </div>

      {/* Área Principal do Formulário */}
      <div className="bg-white dark:bg-[#0E152B] border border-slate-200/80 dark:border-white/10 rounded-2xl p-4 sm:p-6 shadow-sm">
        {children}
      </div>
    </div>
  );
}
