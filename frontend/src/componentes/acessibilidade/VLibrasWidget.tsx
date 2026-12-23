"use client";

import { useEffect } from "react";

declare global {
  interface Window {
    VLibras?: {
      Widget: new (url: string) => unknown;
    };
    __interviaVlibrasInicializado?: boolean;
  }
}

interface VLibrasWidgetProps {
  ativo: boolean;
  onStatusChange?: (status: "inativo" | "carregando" | "ativo" | "erro") => void;
}

/**
 * Componente isolado do VLibras oficial (gov.br) com Lazy Loading estrito.
 * Nenhum script ou asset WebGL/Unity é baixado até o usuário ativar explicitamente.
 */
export default function VLibrasWidget({ ativo, onStatusChange }: VLibrasWidgetProps) {
  useEffect(() => {
    if (!ativo || typeof window === "undefined") return;

    // Garante posicionamento seguro do VLibras acima dos botões flutuantes de WhatsApp/Ligação
    if (!document.getElementById("intervia-vlibras-style")) {
      const style = document.createElement("style");
      style.id = "intervia-vlibras-style";
      style.textContent = `
        [vw].enabled {
          z-index: 65 !important;
          top: 42% !important;
          right: 12px !important;
        }
        [vw-plugin-wrapper].active {
          z-index: 70 !important;
        }
        @media (max-width: 768px) {
          [vw].enabled {
            top: 38% !important;
            right: 8px !important;
          }
        }
      `;
      document.head.appendChild(style);
    }

    const abrirBotaoVlibras = () => {
      const btn = document.querySelector<HTMLElement>("[vw-access-button]");
      if (btn) {
        btn.click();
        onStatusChange?.("ativo");
        return true;
      }
      return false;
    };

    // Se já foi inicializado anteriormente, apenas reabre o tradutor
    if (window.__interviaVlibrasInicializado) {
      abrirBotaoVlibras();
      return;
    }

    onStatusChange?.("carregando");

    // Cria o container oficial esperado pelo plugin VLibras
    if (!document.getElementById("intervia-vlibras-root")) {
      const container = document.createElement("div");
      container.id = "intervia-vlibras-root";
      container.setAttribute("vw", "");
      container.className = "enabled";
      container.innerHTML =
        '<div vw-access-button class="active"></div><div vw-plugin-wrapper><div class="vw-plugin-top-wrapper"></div></div>';
      document.body.appendChild(container);
    }

    const inicializarWidget = () => {
      try {
        if (window.VLibras && !window.__interviaVlibrasInicializado) {
          new window.VLibras.Widget("https://vlibras.gov.br/app");
          window.__interviaVlibrasInicializado = true;
        }
        setTimeout(() => {
          if (!abrirBotaoVlibras()) {
            setTimeout(() => abrirBotaoVlibras(), 600);
          }
        }, 450);
      } catch {
        onStatusChange?.("erro");
      }
    };

    const scriptExistente = document.getElementById("vlibras-plugin-script") as HTMLScriptElement | null;
    if (scriptExistente) {
      if (window.VLibras) {
        inicializarWidget();
      } else {
        scriptExistente.addEventListener("load", inicializarWidget, { once: true });
      }
      return;
    }

    const script = document.createElement("script");
    script.id = "vlibras-plugin-script";
    script.src = "https://vlibras.gov.br/app/vlibras-plugin.js";
    script.async = true;
    script.onload = inicializarWidget;
    script.onerror = () => {
      onStatusChange?.("erro");
    };
    document.body.appendChild(script);
  }, [ativo, onStatusChange]);

  return null;
}
