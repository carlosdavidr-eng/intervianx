"use client";

import { useEffect, useState, useCallback } from "react";
import { usePathname } from "next/navigation";

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed"; platform: string }>;
}

export default function BannerInstalarPWA() {
  const pathname = usePathname();
  const [eventoInstalacao, setEventoInstalacao] = useState<BeforeInstallPromptEvent | null>(null);
  const [visivel, setVisivel] = useState(false);
  const [guiaAberto, setGuiaAberto] = useState(false);
  const [abaNavegador, setAbaNavegador] = useState<"samsung" | "chrome" | "ios">("samsung");
  const [jaInstalado, setJaInstalado] = useState(false);

  const dispararInstalacao = useCallback(async () => {
    if (eventoInstalacao) {
      try {
        await eventoInstalacao.prompt();
        const escolha = await eventoInstalacao.userChoice;
        if (escolha.outcome === "accepted") {
          setVisivel(false);
          setGuiaAberto(false);
          return;
        }
      } catch (err) {
        console.warn("[PWA] Prompt nativo falhou, abrindo guia:", err);
      }
    }
    // Se o evento nativo não estiver pronto (Samsung Internet ou Chrome antes da heurística), abre o guia passo a passo
    setGuiaAberto(true);
  }, [eventoInstalacao]);

  useEffect(() => {
    if (typeof window === "undefined" || pathname?.startsWith("/admin")) return;

    // Se já estiver rodando como PWA instalado (Standalone), não exibe
    const isStandalone =
      window.matchMedia("(display-mode: standalone)").matches ||
      (window.navigator as unknown as { standalone?: boolean }).standalone === true ||
      document.referrer.includes("android-app://");

    if (isStandalone) {
      setJaInstalado(true);
      return;
    }

    // Detectar navegador e sistema
    const ua = window.navigator.userAgent.toLowerCase();
    const isIOS = /iphone|ipad|ipod/.test(ua);
    const isSamsungBrowser = /samsungbrowser/.test(ua);

    if (isIOS) {
      setAbaNavegador("ios");
    } else if (isSamsungBrowser) {
      setAbaNavegador("samsung");
    } else {
      setAbaNavegador("chrome");
    }

    // Capturar o evento nativo no Android/Chrome se disparar
    const capturarPrompt = (e: Event) => {
      e.preventDefault();
      setEventoInstalacao(e as BeforeInstallPromptEvent);
    };

    window.addEventListener("beforeinstallprompt", capturarPrompt);

    // Ouvinte para abrir o modal de instalação via menu mobile
    const abrirViaMenu = () => {
      setVisivel(true);
      if (!eventoInstalacao) {
        setGuiaAberto(true);
      } else {
        dispararInstalacao();
      }
    };
    window.addEventListener("abrir_instalador_pwa", abrirViaMenu);

    // Respeitar dispensa recente (3 dias)
    const dispensadoEm = localStorage.getItem("pwa_dispensado_em");
    let podeExibir = true;
    if (dispensadoEm) {
      const dias = (Date.now() - Number(dispensadoEm)) / (1000 * 60 * 60 * 24);
      if (dias < 3) {
        podeExibir = false;
      }
    }

    // Exibir EXCLUSIVAMENTE em smartphones (nunca em notebooks ou desktops)
    const isSmartphone =
      (/android.*mobile|iphone|ipod|blackberry|iemobile|opera mini/i.test(ua) ||
        (/android/i.test(ua) && window.innerWidth <= 768)) &&
      window.innerWidth <= 768;

    let timer: NodeJS.Timeout | null = null;
    if (podeExibir && isSmartphone) {
      timer = setTimeout(() => {
        setVisivel(true);
      }, 1500);
    }

    return () => {
      window.removeEventListener("beforeinstallprompt", capturarPrompt);
      window.removeEventListener("abrir_instalador_pwa", abrirViaMenu);
      if (timer) clearTimeout(timer);
    };
  }, [eventoInstalacao, dispararInstalacao, pathname]);

  const dispensar = () => {
    setVisivel(false);
    setGuiaAberto(false);
    if (typeof window !== "undefined") {
      localStorage.setItem("pwa_dispensado_em", Date.now().toString());
    }
  };

  if (jaInstalado || pathname?.startsWith("/admin")) return null;

  return (
    <>
      {/* Banner Flutuante Inferior EXCLUSIVO para Smartphones (oculto em notebooks e desktops) */}
      {visivel && !guiaAberto && (
        <aside
          role="region"
          aria-label="Instalar Aplicativo Oficial"
          className="md:hidden fixed bottom-4 left-3 right-3 z-[70] animate-in fade-in slide-in-from-bottom-5 duration-300"
        >
          <div className="rounded-3xl p-4 sm:p-5 bg-white/98 dark:bg-[#0B0B0F]/98 text-slate-900 dark:text-white backdrop-blur-2xl border border-emerald-400/35 shadow-[0_14px_48px_rgba(15,23,42,0.22)] dark:shadow-[0_14px_48px_rgba(0,0,0,0.7)]">
            <div className="flex items-start gap-3">
              {/* Ícone Oficial do App com Glow */}
              <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-primary-600 via-indigo-600 to-cyan-500 p-0.5 shadow-lg shadow-emerald-500/20 shrink-0 flex items-center justify-center">
                <img
                  src="/icons/icon-192x192.png"
                  alt="Logo Intervia"
                  className="w-full h-full object-contain rounded-2xl"
                />
              </div>

              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between gap-1 mb-0.5">
                  <span className="inline-flex items-center gap-1.5 text-[10px] font-mono font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-400">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                    Disponível para Android &amp; iOS
                  </span>
                  <button
                    onClick={dispensar}
                    className="text-slate-500 dark:text-slate-400 hover:text-slate-950 dark:hover:text-white p-1 -mr-1"
                    aria-label="Fechar aviso"
                  >
                    <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                    </svg>
                  </button>
                </div>

                <h4 className="text-sm font-extrabold text-slate-900 dark:text-white leading-snug">
                  Instalar Intervia no Celular
                </h4>
                <p className="text-[11px] text-slate-600 dark:text-slate-300 mt-0.5 leading-relaxed text-justify hyphens-auto">
                  Compatível com Android e iOS (iPhone). Adicione à tela inicial para acesso em 1 toque, em tela cheia e sem ocupar memória.
                </p>

                {/* Botões de Ação */}
                <div className="flex items-center gap-2 mt-3 pt-2 border-t border-slate-200 dark:border-white/10">
                  <button
                    type="button"
                    onClick={dispararInstalacao}
                    className="flex-1 py-2 px-3 rounded-xl bg-gradient-to-r from-emerald-500 via-teal-500 to-cyan-500 hover:brightness-110 text-slate-950 text-xs font-black shadow-md shadow-emerald-500/20 transition-all active:scale-95 flex items-center justify-center gap-1.5"
                  >
                    <svg className="w-4 h-4 text-slate-950 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
                    </svg>
                    <span>Instalar Aplicativo</span>
                  </button>

                  <button
                    type="button"
                    onClick={dispensar}
                    className="py-2 px-2.5 rounded-xl text-xs font-semibold text-slate-500 dark:text-slate-400 hover:text-slate-950 dark:hover:text-white hover:bg-slate-200/80 dark:hover:bg-white/5 transition-all"
                  >
                    Mais tarde
                  </button>
                </div>
              </div>
            </div>
          </div>
        </aside>
      )}

      {/* Modal / Micro-Guia de Instalação Rápida para Samsung Galaxy, Chrome e iPhone */}
      {guiaAberto && (
        <div className="fixed inset-0 z-[80] flex items-end sm:items-center justify-center p-3 sm:p-4 bg-black/80 backdrop-blur-md animate-in fade-in duration-200">
          <div className="w-full max-w-md rounded-3xl p-5 sm:p-6 bg-white dark:bg-[#070b18] border border-slate-200 dark:border-white/15 shadow-2xl text-left space-y-4 max-h-[90vh] overflow-y-auto">
            {/* Topo do Modal */}
            <div className="flex items-center justify-between pb-3 border-b border-slate-200 dark:border-white/10">
              <div className="flex items-center gap-2.5">
                <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-primary-600 via-indigo-600 to-cyan-500 p-0.5 flex items-center justify-center shadow-md">
                  <img src="/icons/icon-192x192.png" alt="Intervia" width={48} height={48} className="w-full h-full object-contain rounded-xl" />
                </div>
                <div>
                  <h3 className="text-sm font-extrabold text-slate-900 dark:text-white">
                    Instalar Intervia
                  </h3>
                  <span className="text-[10px] font-mono text-emerald-600 dark:text-emerald-400 font-bold">
                    Disponível para Android &amp; iOS • PWA
                  </span>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setGuiaAberto(false)}
                className="p-1.5 rounded-xl text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-white/10"
              >
                <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>

            {/* Abas de Navegador (Samsung Internet vs Chrome vs iPhone) */}
            <div className="grid grid-cols-3 gap-1 p-1 rounded-2xl bg-slate-100 dark:bg-white/5 border border-slate-200 dark:border-white/10 text-xs font-bold text-center">
              <button
                type="button"
                onClick={() => setAbaNavegador("samsung")}
                className={`py-2 px-1 rounded-xl transition-all ${
                  abaNavegador === "samsung"
                    ? "bg-white dark:bg-primary-600 text-slate-900 dark:text-white shadow-sm font-extrabold"
                    : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
                }`}
              >
                Samsung S21
              </button>
              <button
                type="button"
                onClick={() => setAbaNavegador("chrome")}
                className={`py-2 px-1 rounded-xl transition-all ${
                  abaNavegador === "chrome"
                    ? "bg-white dark:bg-primary-600 text-slate-900 dark:text-white shadow-sm font-extrabold"
                    : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
                }`}
              >
                Google Chrome
              </button>
              <button
                type="button"
                onClick={() => setAbaNavegador("ios")}
                className={`py-2 px-1 rounded-xl transition-all ${
                  abaNavegador === "ios"
                    ? "bg-white dark:bg-primary-600 text-slate-900 dark:text-white shadow-sm font-extrabold"
                    : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
                }`}
              >
                iPhone (iOS)
              </button>
            </div>

            {/* Conteúdo Aba Samsung Internet */}
            {abaNavegador === "samsung" && (
              <div className="space-y-3 text-xs text-slate-700 dark:text-slate-300">
                <p className="font-semibold text-slate-900 dark:text-white">
                  No navegador Samsung Internet do Galaxy S21:
                </p>
                <div className="flex items-start gap-2.5 p-3 rounded-2xl bg-slate-50 dark:bg-white/[0.03] border border-slate-200 dark:border-white/10">
                  <span className="w-5 h-5 rounded-full bg-emerald-500 text-white font-bold flex items-center justify-center shrink-0 text-[10px]">
                    1
                  </span>
                  <span>
                    Toque no menu <strong>☰ (três barrinhas)</strong> localizado no <strong>canto inferior direito</strong> da tela do seu celular.
                  </span>
                </div>
                <div className="flex items-start gap-2.5 p-3 rounded-2xl bg-slate-50 dark:bg-white/[0.03] border border-slate-200 dark:border-white/10">
                  <span className="w-5 h-5 rounded-full bg-emerald-500 text-white font-bold flex items-center justify-center shrink-0 text-[10px]">
                    2
                  </span>
                  <span>
                    Toque em <strong>"+ Adicionar página a"</strong> e selecione <strong>"Tela inicial"</strong> ou <strong>"Tela de aplicativos"</strong>.
                  </span>
                </div>
                <div className="flex items-start gap-2.5 p-3 rounded-2xl bg-slate-50 dark:bg-white/[0.03] border border-slate-200 dark:border-white/10">
                  <span className="w-5 h-5 rounded-full bg-emerald-500 text-white font-bold flex items-center justify-center shrink-0 text-[10px]">
                    3
                  </span>
                  <span>
                    Toque em <strong>"Adicionar"</strong>. O aplicativo será instalado imediatamente e abrirá em tela cheia!
                  </span>
                </div>
              </div>
            )}

            {/* Conteúdo Aba Google Chrome */}
            {abaNavegador === "chrome" && (
              <div className="space-y-3 text-xs text-slate-700 dark:text-slate-300">
                <p className="font-semibold text-slate-900 dark:text-white">
                  No Google Chrome do Android / Samsung:
                </p>
                <div className="flex items-start gap-2.5 p-3 rounded-2xl bg-slate-50 dark:bg-white/[0.03] border border-slate-200 dark:border-white/10">
                  <span className="w-5 h-5 rounded-full bg-primary-600 text-white font-bold flex items-center justify-center shrink-0 text-[10px]">
                    1
                  </span>
                  <span>
                    Toque nos <strong>três pontinhos (⋮)</strong> no <strong>canto superior direito</strong> do Chrome.
                  </span>
                </div>
                <div className="flex items-start gap-2.5 p-3 rounded-2xl bg-slate-50 dark:bg-white/[0.03] border border-slate-200 dark:border-white/10">
                  <span className="w-5 h-5 rounded-full bg-primary-600 text-white font-bold flex items-center justify-center shrink-0 text-[10px]">
                    2
                  </span>
                  <span>
                    Selecione <strong>"Instalar aplicativo"</strong> ou <strong>"Adicionar à tela inicial"</strong>.
                  </span>
                </div>
                <div className="flex items-start gap-2.5 p-3 rounded-2xl bg-slate-50 dark:bg-white/[0.03] border border-slate-200 dark:border-white/10">
                  <span className="w-5 h-5 rounded-full bg-primary-600 text-white font-bold flex items-center justify-center shrink-0 text-[10px]">
                    3
                  </span>
                  <span>
                    Confirme em <strong>"Instalar"</strong>. Pronto! O aplicativo será baixado com ícone oficial.
                  </span>
                </div>
              </div>
            )}

            {/* Conteúdo Aba iPhone */}
            {abaNavegador === "ios" && (
              <div className="space-y-3 text-xs text-slate-700 dark:text-slate-300">
                <p className="font-semibold text-slate-900 dark:text-white">
                  No Safari do iPhone / iPad:
                </p>
                <div className="flex items-start gap-2.5 p-3 rounded-2xl bg-slate-50 dark:bg-white/[0.03] border border-slate-200 dark:border-white/10">
                  <span className="w-5 h-5 rounded-full bg-cyan-600 text-white font-bold flex items-center justify-center shrink-0 text-[10px]">
                    1
                  </span>
                  <span>
                    Toque no botão de <strong>Compartilhar (ícone com quadrado e seta para cima)</strong> na barra inferior do Safari.
                  </span>
                </div>
                <div className="flex items-start gap-2.5 p-3 rounded-2xl bg-slate-50 dark:bg-white/[0.03] border border-slate-200 dark:border-white/10">
                  <span className="w-5 h-5 rounded-full bg-cyan-600 text-white font-bold flex items-center justify-center shrink-0 text-[10px]">
                    2
                  </span>
                  <span>
                    Role a lista e toque em <strong>"Adicionar à Tela de Início"</strong>.
                  </span>
                </div>
                <div className="flex items-start gap-2.5 p-3 rounded-2xl bg-slate-50 dark:bg-white/[0.03] border border-slate-200 dark:border-white/10">
                  <span className="w-5 h-5 rounded-full bg-cyan-600 text-white font-bold flex items-center justify-center shrink-0 text-[10px]">
                    3
                  </span>
                  <span>
                    Toque em <strong>"Adicionar"</strong> no canto superior direito.
                  </span>
                </div>
              </div>
            )}

            {/* Rodapé do Modal */}
            <div className="pt-2">
              <button
                type="button"
                onClick={() => setGuiaAberto(false)}
                className="w-full py-3 rounded-2xl bg-primary-600 hover:bg-primary-700 text-white font-bold text-xs shadow-lg shadow-primary-600/25 transition-all"
              >
                Concluir & Fechar
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
