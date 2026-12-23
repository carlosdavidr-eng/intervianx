"use client";

import { ButtonHTMLAttributes, forwardRef } from "react";

type Variante = "primario" | "secundario" | "suave" | "fantasma" | "link" | "perigo";
type Tamanho = "sm" | "md" | "lg";

interface BotaoProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variante?: Variante;
  tamanho?: Tamanho;
  carregando?: boolean;
  icone?: React.ReactNode;
  children: React.ReactNode;
}

const classesVariante: Record<Variante, string> = {
  primario:
    "btn-primario bg-gradient-to-r from-primary-600 via-primary-500 to-indigo-600 text-white shadow-md shadow-primary-500/25 hover:shadow-glow-primary hover:brightness-110 border border-primary-400/30",
  secundario:
    "btn-secundario bg-white hover:bg-slate-50 text-slate-800 border border-slate-200/90 hover:border-slate-300 dark:bg-white/[0.05] dark:hover:bg-white/[0.1] dark:text-white dark:border-white/15 dark:hover:border-white/30 backdrop-blur-md shadow-sm",
  suave:
    "bg-primary-50/70 hover:bg-primary-100 text-primary-700 border border-primary-200/70 dark:bg-primary-500/10 dark:hover:bg-primary-500/20 dark:text-primary-200 dark:border-primary-500/25",
  fantasma:
    "btn-fantasma text-slate-700 hover:text-slate-900 hover:bg-slate-100 dark:text-slate-300 dark:hover:text-white dark:hover:bg-white/[0.07]",
  link: "btn-link text-primary-600 dark:text-primary-400 hover:text-primary-700 dark:hover:text-primary-300 hover:underline px-0 py-0 h-auto bg-transparent",
  perigo:
    "btn-perigo bg-rose-600 text-white hover:bg-rose-500 shadow-md shadow-rose-600/20 border border-rose-500/30",
};

const classesTamanho: Record<Tamanho, string> = {
  sm: "px-3.5 py-1.5 text-xs rounded-lg",
  md: "px-5 py-2.5 text-sm rounded-xl",
  lg: "px-8 py-3.5 text-base font-semibold rounded-2xl",
};

const Botao = forwardRef<HTMLButtonElement, BotaoProps>(
  (
    {
      variante = "primario",
      tamanho = "md",
      carregando = false,
      icone,
      children,
      className = "",
      disabled,
      ...props
    },
    ref
  ) => {
    return (
      <button
        ref={ref}
        className={`
          inline-flex items-center justify-center gap-2 font-medium
          transition-all duration-200 ease-soft
          focus-visible:ring-2 focus-visible:ring-primary-400 focus-visible:ring-offset-2 focus-visible:ring-offset-[#070a13]
          active:scale-[.97] disabled:opacity-50 disabled:pointer-events-none
          ${classesVariante[variante]}
          ${classesTamanho[tamanho]}
          ${className}
        `}
        disabled={disabled || carregando}
        {...props}
      >
        {carregando && (
          <svg
            className="animate-spin h-4 w-4 text-current"
            xmlns="http://www.w3.org/2000/svg"
            fill="none"
            viewBox="0 0 24 24"
          >
            <circle
              className="opacity-25"
              cx="12"
              cy="12"
              r="10"
              stroke="currentColor"
              strokeWidth="4"
            />
            <path
              className="opacity-75"
              fill="currentColor"
              d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"
            />
          </svg>
        )}
        {!carregando && icone}
        {children}
      </button>
    );
  }
);

Botao.displayName = "Botao";

export default Botao;

