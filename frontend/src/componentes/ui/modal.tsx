"use client";

import { useEffect, useRef } from "react";
import Botao from "./botao";

export interface ModalProps {
  aberto: boolean;
  titulo: string;
  descricao?: string;
  aoFechar: () => void;
  aoConfirmar?: () => void;
  textoConfirmar?: string;
  textoCancelar?: string;
  carregando?: boolean;
  perigo?: boolean;
  larguraMaxima?: "sm" | "md" | "lg" | "xl" | "2xl" | "3xl" | "4xl" | "5xl" | "6xl" | "full";
  children?: React.ReactNode;
}

const mapaLargura: Record<string, string> = {
  sm: "max-w-sm",
  md: "max-w-md",
  lg: "max-w-lg",
  xl: "max-w-xl",
  "2xl": "max-w-2xl",
  "3xl": "max-w-3xl",
  "4xl": "max-w-4xl",
  "5xl": "max-w-5xl",
  "6xl": "max-w-6xl",
  full: "max-w-[95vw]",
};

export default function Modal({
  aberto,
  titulo,
  descricao,
  aoFechar,
  aoConfirmar,
  textoConfirmar = "Confirmar",
  textoCancelar = "Cancelar",
  carregando = false,
  perigo = false,
  larguraMaxima = "md",
  children,
}: ModalProps) {
  const refFoco = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!aberto) return;

    const anterior = document.activeElement as HTMLElement | null;
    refFoco.current?.focus();

    const aoTeclar = (e: KeyboardEvent) => {
      if (e.key === "Escape") aoFechar();
    };

    document.addEventListener("keydown", aoTeclar);
    document.body.style.overflow = "hidden";

    return () => {
      document.removeEventListener("keydown", aoTeclar);
      document.body.style.overflow = "";
      anterior?.focus();
    };
  }, [aberto, aoFechar]);

  if (!aberto) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="titulo-modal"
    >
      <div
        className="fixed inset-0 bg-slate-900/40 dark:bg-slate-950/80 backdrop-blur-md transition-opacity"
        onClick={aoFechar}
        aria-hidden="true"
      />

      <div
        className={`relative bg-white dark:bg-gradient-to-b dark:from-slate-900 dark:to-slate-950 border border-slate-200/90 dark:border-slate-700/60 rounded-3xl shadow-2xl shadow-slate-900/10 dark:shadow-cyan-950/30 w-full ${
          mapaLargura[larguraMaxima] || "max-w-md"
        } p-6 sm:p-8 animate-in fade-in zoom-in-95 duration-200 z-10 my-auto`}
      >
        <div className="flex items-center justify-between pb-4 border-b border-slate-200/90 dark:border-slate-800/80 mb-5">
          <div>
            <h2 id="titulo-modal" className="text-xl font-bold text-slate-900 dark:text-white tracking-tight">
              {titulo}
            </h2>
            {descricao && <p className="text-slate-600 dark:text-slate-400 text-xs mt-1">{descricao}</p>}
          </div>
          <button
            type="button"
            onClick={aoFechar}
            className="p-2 rounded-xl text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
            title="Fechar (Esc)"
          >
            ✕
          </button>
        </div>

        {children}

        {aoConfirmar && !children && (
          <div className="mt-6 flex flex-col-reverse sm:flex-row justify-end gap-3 pt-4 border-t border-slate-200 dark:border-slate-800">
            <Botao variante="fantasma" onClick={aoFechar} disabled={carregando}>
              {textoCancelar}
            </Botao>
            <Botao
              ref={refFoco}
              variante={perigo ? "perigo" : "primario"}
              onClick={aoConfirmar}
              carregando={carregando}
            >
              {textoConfirmar}
            </Botao>
          </div>
        )}
      </div>
    </div>
  );
}