"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import dynamic from "next/dynamic";

// Carregamento estritamente sob demanda (zero download inicial no bundle principal)
const VLibrasWidget = dynamic(() => import("./VLibrasWidget"), { ssr: false });
const GestureNavigation = dynamic(() => import("./GestureNavigation"), { ssr: false });

/**
 * Widget Flutuante de Acessibilidade Digital (WCAG AA) — Intervia
 * Posicionado na lateral esquerda inferior (`left-4 bottom-5`) para nunca
 * sobrepor os botões flutuantes de Ligação/WhatsApp na direita.
 *
 * Para ajustar a posição do botão flutuante, edite as classes `left-4 bottom-5` no container principal abaixo.
 */
export default function ModuloAcessibilidade() {
  const pathname = usePathname() || "/";
  const [menuAberto, setMenuAberto] = useState(false);
  const [vlibrasAtivo, setVlibrasAtivo] = useState(false);
  const [vlibrasStatus, setVlibrasStatus] = useState<"inativo" | "carregando" | "ativo" | "erro">("inativo");
  const [gestosAtivo, setGestosAtivo] = useState(false);
  const containerRef = useRef<HTMLDivElement | null>(null);

  const ativarVlibras = useCallback(() => {
    setVlibrasAtivo(true);
    setMenuAberto(false);
    // Se já carregado, dispara clique direto no botão oficial do VLibras
    if (typeof document !== "undefined") {
      const btn = document.querySelector<HTMLElement>("[vw-access-button]");
      if (btn) btn.click();
    }
  }, []);

  const alternarGestos = useCallback(() => {
    setGestosAtivo((v) => !v);
    setMenuAberto(false);
  }, []);

  // Integração com os botões do cabeçalho (desktop e menu mobile)
  useEffect(() => {
    if (typeof window === "undefined") return;
    const onAtivarVlibras = () => ativarVlibras();
    const onAtivarGestos = () => setGestosAtivo(true);
    const onAbrirMenu = () => setMenuAberto((v) => !v);

    window.addEventListener("intervia:ativar-vlibras", onAtivarVlibras);
    window.addEventListener("intervia:ativar-gestos", onAtivarGestos);
    window.addEventListener("intervia:abrir-acessibilidade", onAbrirMenu);
    return () => {
      window.removeEventListener("intervia:ativar-vlibras", onAtivarVlibras);
      window.removeEventListener("intervia:ativar-gestos", onAtivarGestos);
      window.removeEventListener("intervia:abrir-acessibilidade", onAbrirMenu);
    };
  }, [ativarVlibras]);

  // Fechamento rápido com Esc e clique fora
  useEffect(() => {
    if (!menuAberto) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMenuAberto(false);
    };
    const onClickOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setMenuAberto(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    document.addEventListener("mousedown", onClickOutside);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      document.removeEventListener("mousedown", onClickOutside);
    };
  }, [menuAberto]);

  // Não exibe no painel administrativo
  if (pathname.startsWith("/admin")) return null;

  return (
    <>
      {/* Widget Flutuante Discreto no canto inferior esquerdo (não colide com WhatsApp/Ligação à direita) */}
      <div ref={containerRef} className="fixed left-4 bottom-5 z-[60] flex flex-col items-start gap-2.5">
        {menuAberto && (
          <div
            role="menu"
            aria-label="Opções de acessibilidade digital"
            className="w-72 rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0E152B] p-3 shadow-2xl space-y-2"
          >
            <div className="flex items-center justify-between px-1 pb-1 border-b border-slate-100 dark:border-slate-800">
              <span className="text-xs font-bold text-[#283583] dark:text-white">
                Acessibilidade Digital
              </span>
              <button
                type="button"
                onClick={() => setMenuAberto(false)}
                aria-label="Fechar menu de acessibilidade"
                className="rounded-lg px-2 py-0.5 text-xs font-bold text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0086CD]"
              >
                ✕
              </button>
            </div>

            <button
              type="button"
              role="menuitem"
              onClick={ativarVlibras}
              className="w-full rounded-xl border border-slate-200/80 dark:border-slate-700 bg-[#F8FAFC] dark:bg-[#070B19] hover:border-[#283583] dark:hover:border-[#88D1F5] px-3.5 py-2.5 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0086CD] flex items-center justify-between gap-2"
            >
              <div>
                <div className="text-xs font-bold text-[#283583] dark:text-white">
                  Traduzir para Libras (VLibras)
                </div>
                <div className="text-[11px] text-slate-500 dark:text-slate-400">
                  Intérprete oficial em Libras (sob demanda)
                </div>
              </div>
              <span
                className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-bold ${
                  vlibrasAtivo
                    ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-300"
                    : "bg-slate-200/80 text-slate-600 dark:bg-slate-800 dark:text-slate-300"
                }`}
              >
                {vlibrasStatus === "carregando" ? "..." : vlibrasAtivo ? "Ativo" : "Ativar"}
              </span>
            </button>

            <button
              type="button"
              role="menuitem"
              onClick={alternarGestos}
              className="w-full rounded-xl border border-slate-200/80 dark:border-slate-700 bg-[#F8FAFC] dark:bg-[#070B19] hover:border-[#283583] dark:hover:border-[#88D1F5] px-3.5 py-2.5 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0086CD] flex items-center justify-between gap-2"
            >
              <div>
                <div className="text-xs font-bold text-[#283583] dark:text-white">
                  Navegar por Gestos (Câmera)
                </div>
                <div className="text-[11px] text-slate-500 dark:text-slate-400">
                  Cursor, clique e rolagem 100% locais
                </div>
              </div>
              <span
                className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-bold ${
                  gestosAtivo
                    ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-300"
                    : "bg-slate-200/80 text-slate-600 dark:bg-slate-800 dark:text-slate-300"
                }`}
              >
                {gestosAtivo ? "Ativo" : "Ativar"}
              </span>
            </button>
          </div>
        )}

        <button
          type="button"
          onClick={() => setMenuAberto((v) => !v)}
          aria-label="Abrir menu de acessibilidade (VLibras e Navegação por Gestos)"
          aria-expanded={menuAberto}
          aria-haspopup="menu"
          title="Acessibilidade: VLibras e Gestos"
          className={`inline-flex h-12 w-12 items-center justify-center rounded-full border shadow-lg transition-all hover:scale-105 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0086CD] focus-visible:ring-offset-2 ${
            menuAberto || vlibrasAtivo || gestosAtivo
              ? "bg-[#283583] text-white border-[#88D1F5]/50 shadow-[#283583]/30"
              : "bg-white dark:bg-[#0E152B] text-[#283583] dark:text-[#88D1F5] border-slate-200 dark:border-slate-700 hover:border-[#283583]"
          }`}
        >
          <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
            <circle cx="12" cy="4.5" r="2" strokeWidth={2} />
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M5 9h14M12 9v5.5m0 0-3 6m3-6 3 6"
            />
          </svg>
        </button>
      </div>

      {/* Módulos sob demanda — só montam/baixam recursos quando o usuário ativar */}
      {vlibrasAtivo && <VLibrasWidget ativo={vlibrasAtivo} onStatusChange={setVlibrasStatus} />}
      {gestosAtivo && <GestureNavigation ativo={gestosAtivo} onDesativar={() => setGestosAtivo(false)} />}
    </>
  );
}
