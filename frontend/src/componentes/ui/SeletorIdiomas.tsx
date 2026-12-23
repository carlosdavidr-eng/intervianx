"use client";

import React, { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import {
  IdiomaSuportado,
  aplicarTraducao,
  obterIdiomaAtual,
  traduzirDOM,
  acionarComboGoogleTranslate,
} from "@/lib/tradutor";

interface SeletorIdiomasProps {
  variante?: "desktop" | "mobile";
  className?: string;
}

declare global {
  interface Window {
    google?: {
      translate?: {
        TranslateElement: new (
          options: {
            pageLanguage: string;
            includedLanguages: string;
            autoDisplay: boolean;
          },
          elementId: string
        ) => unknown;
      };
    };
    googleTranslateElementInit?: () => void;
  }
}

const OPCOES_IDIOMAS: Array<{
  codigo: IdiomaSuportado;
  tooltip: string;
  titulo: string;
  ariaLabel: string;
  svg: React.ReactNode;
}> = [
  {
    codigo: "pt",
    tooltip: "Português (BR)",
    titulo: "Português (Brasil)",
    ariaLabel: "Retornar para Português do Brasil",
    svg: (
      <svg
        xmlns="http://www.w3.org/2000/svg"
        viewBox="0 0 720 504"
        className="bandeira-svg"
        width="22"
        height="16"
        aria-hidden="true"
      >
        <rect width="720" height="504" fill="#009c3b" rx="28" />
        <polygon points="360,56 664,252 360,448 56,252" fill="#ffdf00" />
        <circle cx="360" cy="252" r="126" fill="#002776" />
        <path
          d="M 234,252 A 126,126 0 0,0 486,252 A 136,136 0 0,1 234,252"
          fill="#ffffff"
        />
        <circle cx="360" cy="285" r="5" fill="#ffffff" />
        <circle cx="330" cy="275" r="4" fill="#ffffff" />
        <circle cx="385" cy="295" r="4" fill="#ffffff" />
        <circle cx="310" cy="300" r="3.5" fill="#ffffff" />
        <circle cx="410" cy="275" r="4" fill="#ffffff" />
        <circle cx="345" cy="320" r="3.5" fill="#ffffff" />
        <circle cx="375" cy="330" r="3.5" fill="#ffffff" />
      </svg>
    ),
  },
  {
    codigo: "en",
    tooltip: "English (US)",
    titulo: "English (United States)",
    ariaLabel: "Translate visible content to English",
    svg: (
      <svg
        xmlns="http://www.w3.org/2000/svg"
        viewBox="0 0 741 390"
        className="bandeira-svg"
        width="22"
        height="16"
        aria-hidden="true"
      >
        <rect width="741" height="390" fill="#b22234" rx="24" />
        <rect y="30" width="741" height="30" fill="#ffffff" />
        <rect y="90" width="741" height="30" fill="#ffffff" />
        <rect y="150" width="741" height="30" fill="#ffffff" />
        <rect y="210" width="741" height="30" fill="#ffffff" />
        <rect y="270" width="741" height="30" fill="#ffffff" />
        <rect y="330" width="741" height="30" fill="#ffffff" />
        <rect width="296" height="210" fill="#3c3b6e" rx="12" />
        <g fill="#ffffff">
          <circle cx="30" cy="25" r="8" />
          <circle cx="80" cy="25" r="8" />
          <circle cx="130" cy="25" r="8" />
          <circle cx="180" cy="25" r="8" />
          <circle cx="230" cy="25" r="8" />
          <circle cx="55" cy="50" r="8" />
          <circle cx="105" cy="50" r="8" />
          <circle cx="155" cy="50" r="8" />
          <circle cx="205" cy="50" r="8" />
          <circle cx="30" cy="75" r="8" />
          <circle cx="80" cy="75" r="8" />
          <circle cx="130" cy="75" r="8" />
          <circle cx="180" cy="75" r="8" />
          <circle cx="230" cy="75" r="8" />
          <circle cx="55" cy="100" r="8" />
          <circle cx="105" cy="100" r="8" />
          <circle cx="155" cy="100" r="8" />
          <circle cx="205" cy="100" r="8" />
          <circle cx="30" cy="125" r="8" />
          <circle cx="80" cy="125" r="8" />
          <circle cx="130" cy="125" r="8" />
          <circle cx="180" cy="125" r="8" />
          <circle cx="230" cy="125" r="8" />
          <circle cx="55" cy="150" r="8" />
          <circle cx="105" cy="150" r="8" />
          <circle cx="155" cy="150" r="8" />
          <circle cx="205" cy="150" r="8" />
          <circle cx="30" cy="175" r="8" />
          <circle cx="80" cy="175" r="8" />
          <circle cx="130" cy="175" r="8" />
          <circle cx="180" cy="175" r="8" />
          <circle cx="230" cy="175" r="8" />
        </g>
      </svg>
    ),
  },
  {
    codigo: "es",
    tooltip: "Español (ES)",
    titulo: "Español (España)",
    ariaLabel: "Traducir contenido visible al Español",
    svg: (
      <svg
        xmlns="http://www.w3.org/2000/svg"
        viewBox="0 0 750 500"
        className="bandeira-svg"
        width="22"
        height="16"
        aria-hidden="true"
      >
        <rect width="750" height="500" fill="#aa151b" rx="28" />
        <rect y="125" width="750" height="250" fill="#f1bf00" />
        <g transform="translate(180, 180) scale(0.7)">
          <path
            d="M 30,30 L 45,50 L 70,30 L 95,50 L 110,30 L 105,70 L 35,70 Z"
            fill="#aa151b"
            stroke="#f1bf00"
            strokeWidth="4"
          />
          <circle cx="70" cy="22" r="8" fill="#f1bf00" />
          <path
            d="M 40,75 L 100,75 L 100,130 A 30,30 0 0,1 40,130 Z"
            fill="#aa151b"
            stroke="#f1bf00"
            strokeWidth="4"
          />
          <rect x="52" y="85" width="36" height="36" fill="#f1bf00" rx="4" />
          <circle cx="70" cy="103" r="10" fill="#002776" />
          <rect x="18" y="70" width="8" height="80" fill="#ffffff" rx="3" />
          <rect x="114" y="70" width="8" height="80" fill="#ffffff" rx="3" />
          <rect x="14" y="65" width="16" height="6" fill="#f1bf00" />
          <rect x="110" y="65" width="16" height="6" fill="#f1bf00" />
          <rect x="14" y="148" width="16" height="6" fill="#f1bf00" />
          <rect x="110" y="148" width="16" height="6" fill="#f1bf00" />
        </g>
      </svg>
    ),
  },
  {
    codigo: "de",
    tooltip: "Deutsch (DE)",
    titulo: "Deutsch (Deutschland)",
    ariaLabel: "Sichtbare Inhalte ins Deutsche übersetzen",
    svg: (
      <svg
        xmlns="http://www.w3.org/2000/svg"
        viewBox="0 0 750 450"
        className="bandeira-svg"
        width="22"
        height="16"
        aria-hidden="true"
      >
        <rect width="750" height="450" fill="#000000" rx="28" />
        <rect y="150" width="750" height="150" fill="#dd0000" />
        <path
          d="M 0,300 L 750,300 L 750,422 A 28,28 0 0,1 722,450 L 28,450 A 28,28 0 0,1 0,422 Z"
          fill="#ffce00"
        />
      </svg>
    ),
  },
];

export default function SeletorIdiomas({
  variante = "desktop",
  className = "",
}: SeletorIdiomasProps) {
  const [idioma, setIdioma] = useState<IdiomaSuportado>("pt");
  const [aberto, setAberto] = useState(false);

  useEffect(() => {
    setIdioma(obterIdiomaAtual());

    const aoMudarIdioma = (evento: Event) => {
      const customEvt = evento as CustomEvent<{ idioma: IdiomaSuportado }>;
      if (customEvt.detail?.idioma) {
        setIdioma(customEvt.detail.idioma);
      }
    };

    window.addEventListener("intervia_idioma_alterado", aoMudarIdioma);
    return () => window.removeEventListener("intervia_idioma_alterado", aoMudarIdioma);
  }, []);

  const handleSelecionar = (novoIdioma: IdiomaSuportado) => {
    setIdioma(novoIdioma);
    setAberto(false);
    aplicarTraducao(novoIdioma);
  };

  if (variante === "mobile") {
    return (
      <div
        className={`seletor-idiomas-mobile notranslate ${className}`}
        translate="no"
      >
        <span className="text-xs font-semibold text-slate-600 dark:text-slate-300 flex items-center gap-1.5">
          <svg className="w-3.5 h-3.5 text-primary-700 dark:text-primary-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3.055 11H5a2 2 0 012 2v1a2 2 0 002 2 2 2 0 012 2v2.945M8 3.935V5.5A2.5 2.5 0 0010.5 8h.5a2 2 0 012 2 2 2 0 104 0 2 2 0 012-2h1.064M15 20.488V18a2 2 0 012-2h3.064M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
          <span>Idioma / Language</span>
        </span>
        <div
          className="grupo-bandeiras"
          role="group"
          aria-label="Seletor de Idioma Mobile"
        >
          {OPCOES_IDIOMAS.map((op) => {
            const ativo = idioma === op.codigo;
            return (
              <button
                key={op.codigo}
                type="button"
                onClick={() => handleSelecionar(op.codigo)}
                className={`btn-idioma ${ativo ? "ativo" : ""}`}
                data-lang={op.codigo}
                data-tooltip={op.tooltip}
                aria-label={op.ariaLabel}
                title={op.titulo}
                aria-pressed={ativo}
              >
                {op.svg}
              </button>
            );
          })}
        </div>
      </div>
    );
  }

  const opcaoAtual = OPCOES_IDIOMAS.find((op) => op.codigo === idioma) || OPCOES_IDIOMAS[0];

  return (
    <div
      className={`relative notranslate shrink-0 ${className}`}
      translate="no"
    >
      <button
        type="button"
        onClick={() => setAberto(!aberto)}
        className="inline-flex items-center gap-1.5 px-2 py-1.5 rounded-xl bg-slate-100/90 dark:bg-white/[0.04] hover:bg-slate-200/80 dark:hover:bg-white/[0.09] border border-slate-200 dark:border-white/10 hover:border-primary-400/30 text-xs text-slate-600 dark:text-slate-300 hover:text-slate-950 dark:hover:text-white transition-all shadow-inner"
        aria-label={`Idioma atual: ${opcaoAtual.titulo}. Clique para alterar.`}
        title={opcaoAtual.titulo}
        aria-expanded={aberto}
      >
        <span className="shrink-0">{opcaoAtual.svg}</span>
        <svg
          className={`w-3 h-3 text-slate-500 dark:text-slate-400 transition-transform duration-200 ${aberto ? "rotate-180" : ""}`}
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
        >
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
        </svg>
      </button>

      {aberto && (
        <>
          <div
            className="fixed inset-0 z-40"
            onClick={() => setAberto(false)}
            aria-hidden="true"
          />
          <div
            className="absolute right-0 top-full mt-2 w-48 rounded-2xl bg-white/95 dark:bg-[#080d1a]/95 backdrop-blur-2xl border border-slate-200 dark:border-white/15 p-1.5 shadow-2xl z-50 animate-in fade-in zoom-in-95"
            role="menu"
            aria-label="Escolher idioma"
          >
            {OPCOES_IDIOMAS.map((op) => {
              const ativo = idioma === op.codigo;
              return (
                <button
                  key={op.codigo}
                  type="button"
                  onClick={() => handleSelecionar(op.codigo)}
                  className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs transition-all ${
                    ativo
                      ? "bg-primary-600/30 text-slate-900 dark:text-white font-semibold border border-primary-500/30"
                      : "text-slate-600 dark:text-slate-300 hover:text-slate-950 dark:hover:text-white hover:bg-slate-200/80 dark:hover:bg-white/5"
                  }`}
                  role="menuitem"
                >
                  <span className="shrink-0">{op.svg}</span>
                  <span className="truncate">{op.tooltip}</span>
                  {ativo && (
                    <span className="ml-auto w-1.5 h-1.5 rounded-full bg-emerald-400 shadow-[0_0_6px_#34d399]" />
                  )}
                </button>
              );
            })}
          </div>
        </>
      )}
    </div>
  );
}

/**
 * Provedor Global montado no RootLayout para:
 * 1. Injetar o Google Translate Element oculto (pt, en, es, de)
 * 2. Sincronizar automaticamente traduções nas trocas de rota do Next.js e mutações de DOM
 */
export function ProvedorTradutorGlobal() {
  const pathname = usePathname();

  useEffect(() => {
    if (typeof window === "undefined") return;

    window.googleTranslateElementInit = function () {
      try {
        if (window.google?.translate?.TranslateElement) {
          new window.google.translate.TranslateElement(
            {
              pageLanguage: "pt",
              includedLanguages: "en,es,de,pt",
              autoDisplay: false,
            },
            "google_translate_element"
          );
        }
      } catch {
        // Ignora falhas de rede no script externo
      }
    };

    if (!document.getElementById("script-google-translate-intervia")) {
      const script = document.createElement("script");
      script.id = "script-google-translate-intervia";
      script.type = "text/javascript";
      script.src =
        "https://translate.google.com/translate_a/element.js?cb=googleTranslateElementInit";
      script.async = true;
      document.body.appendChild(script);
    }

    const idiomaSalvo = obterIdiomaAtual();
    if (idiomaSalvo !== "pt") {
      traduzirDOM(document.body, idiomaSalvo);
      setTimeout(() => acionarComboGoogleTranslate(idiomaSalvo), 600);
    }

    let timeoutDebounce: ReturnType<typeof setTimeout> | null = null;
    const observer = new MutationObserver(() => {
      const atual = obterIdiomaAtual();
      if (atual === "pt") return;
      if (timeoutDebounce) clearTimeout(timeoutDebounce);
      timeoutDebounce = setTimeout(() => {
        traduzirDOM(document.body, atual);
      }, 120);
    });

    observer.observe(document.body, {
      childList: true,
      subtree: true,
    });

    return () => {
      if (timeoutDebounce) clearTimeout(timeoutDebounce);
      observer.disconnect();
    };
  }, []);

  useEffect(() => {
    const atual = obterIdiomaAtual();
    if (atual !== "pt") {
      const t1 = setTimeout(() => {
        traduzirDOM(document.body, atual);
        acionarComboGoogleTranslate(atual);
      }, 80);
      const t2 = setTimeout(() => {
        traduzirDOM(document.body, atual);
      }, 450);
      return () => {
        clearTimeout(t1);
        clearTimeout(t2);
      };
    }
  }, [pathname]);

  return (
    <div
      id="google_translate_element"
      className="notranslate"
      translate="no"
      aria-hidden="true"
    />
  );
}

