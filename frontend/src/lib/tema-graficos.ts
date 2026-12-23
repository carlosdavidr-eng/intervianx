"use client";

import { useEffect, useState } from "react";
import type { TemaSistema } from "@/componentes/ui/AlternadorTema";

export interface PaletaGraficos {
  tema: TemaSistema;
  isDark: boolean;
  textoEixo: string;
  textoSecundario: string;
  textoLegenda: string;
  grade: string;
  cursorStroke: string;
  cursorFill: string;
  bordaPontoAtivo: string;
  tooltipStyle: {
    backgroundColor: string;
    color: string;
    border: string;
    borderRadius: string;
    fontSize: string;
    boxShadow: string;
  };
  tooltipItemStyle: {
    color: string;
  };
  tooltipLabelStyle: {
    color: string;
    fontWeight: number;
    marginBottom: string;
  };
}

const PALETA_LIGHT: PaletaGraficos = {
  tema: "light",
  isDark: false,
  textoEixo: "#1e293b",
  textoSecundario: "#475569",
  textoLegenda: "#0f172a",
  grade: "rgba(26, 115, 232, 0.08)",
  cursorStroke: "rgba(26, 115, 232, 0.35)",
  cursorFill: "rgba(124, 58, 237, 0.07)",
  bordaPontoAtivo: "#ffffff",
  tooltipStyle: {
    backgroundColor: "rgba(255, 255, 255, 0.98)",
    color: "#0f172a",
    border: "1px solid #bfdbfe",
    borderRadius: "14px",
    fontSize: "12px",
    boxShadow: "0 16px 36px -10px rgba(26, 115, 232, 0.22)",
  },
  tooltipItemStyle: {
    color: "#0f172a",
  },
  tooltipLabelStyle: {
    color: "#1a73e8",
    fontWeight: 700,
    marginBottom: "4px",
  },
};

const PALETA_DARK: PaletaGraficos = {
  tema: "dark",
  isDark: true,
  textoEixo: "#cbd5e1", // Slate 300 — Contraste > 10:1 sobre #080d1a (WCAG AAA)
  textoSecundario: "#94a3b8", // Slate 400
  textoLegenda: "#f1f5f9", // Slate 100
  grade: "rgba(255, 255, 255, 0.08)",
  cursorStroke: "rgba(255, 255, 255, 0.22)",
  cursorFill: "rgba(255, 255, 255, 0.06)",
  bordaPontoAtivo: "#0f172a",
  tooltipStyle: {
    backgroundColor: "#0f172a",
    color: "#f8fafc",
    border: "1px solid #334155",
    borderRadius: "12px",
    fontSize: "12px",
    boxShadow: "0 14px 32px -8px rgba(0, 0, 0, 0.55)",
  },
  tooltipItemStyle: {
    color: "#f8fafc",
  },
  tooltipLabelStyle: {
    color: "#94a3b8",
    fontWeight: 700,
    marginBottom: "4px",
  },
};

function detectarTemaDom(): TemaSistema {
  if (typeof document === "undefined") return "light";
  const html = document.documentElement;
  if (html.classList.contains("dark") || html.getAttribute("data-tema") === "dark") {
    return "dark";
  }
  return "light";
}

/**
 * Hook reativo para gráficos Recharts na área administrativa.
 * Sincroniza instantaneamente ao alternar Light <-> Dark (sem recarregar a página).
 */
export function useTemaGraficos(): PaletaGraficos {
  const [tema, setTema] = useState<TemaSistema>("light");

  useEffect(() => {
    const atualizar = () => setTema(detectarTemaDom());
    atualizar();

    const aoMudarEvento = (e: Event) => {
      const detail = (e as CustomEvent<{ tema?: TemaSistema }>).detail;
      if (detail?.tema === "light" || detail?.tema === "dark") {
        setTema(detail.tema);
      } else {
        atualizar();
      }
    };

    window.addEventListener("intervia_tema_alterado", aoMudarEvento);

    const observer = new MutationObserver(atualizar);
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["class", "data-tema"],
    });

    return () => {
      window.removeEventListener("intervia_tema_alterado", aoMudarEvento);
      observer.disconnect();
    };
  }, []);

  return tema === "dark" ? PALETA_DARK : PALETA_LIGHT;
}
