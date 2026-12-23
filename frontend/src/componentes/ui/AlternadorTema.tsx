"use client";

import React, { useEffect, useState } from "react";

export type TemaSistema = "light" | "dark";

const CHAVE_TEMA = "intervia_tema_preferido";

export function obterTemaAtual(): TemaSistema {
  if (typeof window === "undefined") return "light";
  try {
    const salvo = localStorage.getItem(CHAVE_TEMA);
    if (salvo === "dark" || salvo === "light") return salvo;
  } catch {
    // ignora
  }
  return "light";
}

export function aplicarTemaNoDOM(tema: TemaSistema) {
  if (typeof document === "undefined") return;
  const html = document.documentElement;
  html.setAttribute("data-tema", tema);
  if (tema === "dark") {
    html.classList.add("dark");
    html.classList.remove("light");
  } else {
    html.classList.add("light");
    html.classList.remove("dark");
  }
}

interface AlternadorTemaProps {
  className?: string;
}

export default function AlternadorTema({ className = "" }: AlternadorTemaProps) {
  const [tema, setTema] = useState<TemaSistema>("light");

  useEffect(() => {
    const inicial = obterTemaAtual();
    setTema(inicial);
    aplicarTemaNoDOM(inicial);

    const aoMudarTema = (evento: Event) => {
      const customEvt = evento as CustomEvent<{ tema: TemaSistema }>;
      if (customEvt.detail?.tema) {
        setTema(customEvt.detail.tema);
      }
    };

    window.addEventListener("intervia_tema_alterado", aoMudarTema);
    return () => window.removeEventListener("intervia_tema_alterado", aoMudarTema);
  }, []);

  function alternar() {
    const proximo: TemaSistema = tema === "light" ? "dark" : "light";
    setTema(proximo);
    aplicarTemaNoDOM(proximo);
    try {
      localStorage.setItem(CHAVE_TEMA, proximo);
    } catch {
      // ignora
    }
    window.dispatchEvent(new CustomEvent("intervia_tema_alterado", { detail: { tema: proximo } }));
  }

  const label = tema === "light" ? "Ativar modo escuro" : "Ativar modo claro";

  return (
    <button
      type="button"
      onClick={alternar}
      aria-label={label}
      title={label}
      className={`inline-flex items-center justify-center h-10 w-10 rounded-xl border border-[#BDBCBC]/70 dark:border-slate-700 bg-[#F8FAFC] dark:bg-[#0E152B] text-[#283583] dark:text-[#88D1F5] hover:border-[#283583] dark:hover:border-[#88D1F5] transition-all duration-200 ${className}`}
    >
      {tema === "dark" ? (
        <svg className="w-[18px] h-[18px]" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
          <circle cx="12" cy="12" r="4" strokeWidth="2" />
          <path strokeLinecap="round" strokeWidth="2" d="M12 2v2m0 16v2M4.93 4.93l1.41 1.41m11.32 11.32 1.41 1.41M2 12h2m16 0h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41" />
        </svg>
      ) : (
        <svg className="w-[18px] h-[18px]" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M21 12.79A9 9 0 1111.21 3 7 7 0 0021 12.79z" />
        </svg>
      )}
    </button>
  );
}
