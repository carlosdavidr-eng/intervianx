"use client";

import { useEffect } from "react";

export default function RegistradorPWA() {
  useEffect(() => {
    if (typeof window === "undefined") {
      return;
    }

    // Captura global do beforeinstallprompt para que tanto o site quanto o /admin tenham o instalador nativo pronto
    const capturarGlobal = (e: Event) => {
      e.preventDefault();
      (window as unknown as { __pwaInstallPrompt?: Event }).__pwaInstallPrompt = e;
      window.dispatchEvent(new CustomEvent("pwa_prompt_disponivel"));
    };
    window.addEventListener("beforeinstallprompt", capturarGlobal);

    if (!("serviceWorker" in navigator)) {
      return () => window.removeEventListener("beforeinstallprompt", capturarGlobal);
    }

    const registrar = async () => {
      try {
        const registro = await navigator.serviceWorker.register("/sw.js", {
          scope: "/",
          updateViaCache: "none",
        });

        // Força verificação imediata de nova versão para limpar caches antigos em dispositivos móveis
        registro.update().catch(() => {});

        // Checar atualizações periodicamente
        registro.addEventListener("updatefound", () => {
          const novoWorker = registro.installing;
          if (!novoWorker) return;

          novoWorker.addEventListener("statechange", () => {
            if (
              novoWorker.state === "installed" &&
              navigator.serviceWorker.controller
            ) {
              // Nova versão pronta para uso
              console.log("[PWA] Nova versão disponível. Atualizando silenciosamente...");
            }
          });
        });
      } catch (erro) {
        console.warn("[PWA] Falha ao registrar Service Worker:", erro);
      }
    };

    // Registrar após o carregamento total da página para não disputar banda inicial
    if (document.readyState === "complete") {
      registrar();
      return () => window.removeEventListener("beforeinstallprompt", capturarGlobal);
    } else {
      window.addEventListener("load", registrar);
      return () => {
        window.removeEventListener("load", registrar);
        window.removeEventListener("beforeinstallprompt", capturarGlobal);
      };
    }
  }, []);

  return null;
}

