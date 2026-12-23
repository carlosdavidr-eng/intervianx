"use client";

import { useEffect, useState, useCallback } from "react";

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed"; platform: string }>;
}

declare global {
  interface Window {
    __pwaInstallPrompt?: BeforeInstallPromptEvent;
  }
}

export default function BannerPWAAdmin() {
  const [eventoInstalacao, setEventoInstalacao] = useState<BeforeInstallPromptEvent | null>(null);
  const [visivel, setVisivel] = useState(false);
  const [guiaAberto, setGuiaAberto] = useState(false);
  const [abaNavegador, setAbaNavegador] = useState<"samsung" | "chrome" | "ios">("chrome");
  const [jaInstalado, setJaInstalado] = useState(false);
  const [ehCelular, setEhCelular] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined") return;

    // Atualiza o link do manifesto para o manifesto exclusivo do Admin
    const linkManifest = document.querySelector<HTMLLinkElement>('link[rel="manifest"]');
    const hrefAnterior = linkManifest?.getAttribute("href") || "/manifest.webmanifest";
    if (linkManifest) {
      linkManifest.setAttribute("href", "/manifest-admin.webmanifest");
    } else {
      const novoLink = document.createElement("link");
      novoLink.rel = "manifest";
      novoLink.href = "/manifest-admin.webmanifest";
      document.head.appendChild(novoLink);
    }

    // Registra Service Worker dedicado do Admin (escopo /admin, Zero Trust)
    if ("serviceWorker" in navigator) {
      navigator.serviceWorker.register("/sw-admin.js", { scope: "/admin" }).catch(() => {});
    }

    // Se já estiver rodando como PWA instalado (Standalone), não exibe
    const isStandalone =
      window.matchMedia("(display-mode: standalone)").matches ||
      (window.navigator as unknown as { standalone?: boolean }).standalone === true ||
      document.referrer.includes("android-app://");

    if (isStandalone) {
      setJaInstalado(true);
      return;
    }

    // Detectar smartphone exclusivamente (nunca notebooks, desktops ou iPads)
    const ua = window.navigator.userAgent.toLowerCase();
    const isIPad = /ipad/.test(ua) || (/macintosh/.test(ua) && navigator.maxTouchPoints > 1);
    const isIOS = /iphone|ipod/.test(ua) && !isIPad;
    const isSamsungBrowser = /samsungbrowser/.test(ua);
    const isSmartphone =
      (/android.*mobile|iphone|ipod|blackberry|iemobile|opera mini/i.test(ua) ||
        (/android/i.test(ua) && window.innerWidth <= 768)) &&
      !isIPad &&
      window.innerWidth <= 768;

    setEhCelular(isSmartphone);

    if (isIOS) {
      setAbaNavegador("ios");
    } else if (isSamsungBrowser) {
      setAbaNavegador("samsung");
    } else {
      setAbaNavegador("chrome");
    }

    // Verifica se o prompt nativo já foi capturado globalmente pelo RegistradorPWA
    if (window.__pwaInstallPrompt) {
      setEventoInstalacao(window.__pwaInstallPrompt);
    }

    const sincronizarPromptGlobal = () => {
      if (window.__pwaInstallPrompt) {
        setEventoInstalacao(window.__pwaInstallPrompt);
      }
    };

    const capturarPrompt = (e: Event) => {
      e.preventDefault();
      const ev = e as BeforeInstallPromptEvent;
      window.__pwaInstallPrompt = ev;
      setEventoInstalacao(ev);
    };

    const aoInstalar = () => {
      setJaInstalado(true);
      setVisivel(false);
      setGuiaAberto(false);
      window.__pwaInstallPrompt = undefined;
    };

    window.addEventListener("beforeinstallprompt", capturarPrompt);
    window.addEventListener("pwa_prompt_disponivel", sincronizarPromptGlobal);
    window.addEventListener("appinstalled", aoInstalar);

    // Respeitar dispensa recente (3 dias)
    const dispensadoEm = localStorage.getItem("pwa_admin_dispensado_em");
    let podeExibir = true;
    if (dispensadoEm) {
      const dias = (Date.now() - Number(dispensadoEm)) / (1000 * 60 * 60 * 24);
      if (dias < 3) {
        podeExibir = false;
      }
    }

    let timer: ReturnType<typeof setTimeout> | null = null;
    if (podeExibir && isSmartphone) {
      timer = setTimeout(() => {
        setVisivel(true);
      }, 1200);
    }

    return () => {
      window.removeEventListener("beforeinstallprompt", capturarPrompt);
      window.removeEventListener("pwa_prompt_disponivel", sincronizarPromptGlobal);
      window.removeEventListener("appinstalled", aoInstalar);
      if (timer) clearTimeout(timer);
      const linkAtual = document.querySelector<HTMLLinkElement>('link[rel="manifest"]');
      if (linkAtual && !window.location.pathname.startsWith("/admin")) {
        linkAtual.setAttribute("href", hrefAnterior);
      }
    };
  }, []);

  const dispararInstalacao = useCallback(async () => {
    const promptAtivo = eventoInstalacao || window.__pwaInstallPrompt;
    if (promptAtivo) {
      try {
        await promptAtivo.prompt();
        const escolha = await promptAtivo.userChoice;
        if (escolha.outcome === "accepted") {
          setVisivel(false);
          setGuiaAberto(false);
          setJaInstalado(true);
          window.__pwaInstallPrompt = undefined;
          return;
        }
      } catch (err) {
        console.warn("[PWA Admin] Prompt nativo indisponível, abrindo guia:", err);
      }
    }
    setGuiaAberto(true);
  }, [eventoInstalacao]);

  const dispensar = () => {
    setVisivel(false);
    setGuiaAberto(false);
    if (typeof window !== "undefined") {
      localStorage.setItem("pwa_admin_dispensado_em", Date.now().toString());
    }
  };

  if (jaInstalado || !ehCelular) return null;

  return (
    <>
      {/* Banner Flutuante Inferior EXCLUSIVO para Smartphones — Idêntico ao da Tela Principal */}
      {visivel && !guiaAberto && (
        <aside
          role="region"
          aria-label="Instalar Aplicativo Administrativo"
          className="md:hidden fixed bottom-4 left-3 right-3 z-[80] animate-in fade-in slide-in-from-bottom-5 duration-300"
        >
          <div className="rounded-3xl p-4 sm:p-5 bg-white/98 dark:bg-[#0B0B0F]/98 text-slate-900 dark:text-white backdrop-blur-2xl border border-emerald-400/35 shadow-[0_14px_48px_rgba(15,23,42,0.22)] dark:shadow-[0_14px_48px_rgba(0,0,0,0.7)]">
            <div className="flex items-start gap-3">
              {/* Ícone Oficial do App com Glow */}
              <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-primary-600 via-indigo-600 to-cyan-500 p-0.5 shadow-lg shadow-emerald-500/20 shrink-0 flex items-center justify-center">
                <img
                  src="/icons/icon-192x192.png"
                  alt="Logo Intervia Admin"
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
                    type="button"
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
                  Instalar Intervia Admin no Celular
                </h4>
                <p className="text-[11px] text-slate-600 dark:text-slate-300 mt-0.5 leading-relaxed text-justify hyphens-auto">
                  Compatível com Android e iOS (iPhone). Adicione o Painel Administrativo à tela inicial para acesso em 1 toque, em tela cheia e com 2FA.
                </p>

                {/* Botões de Ação */}
                <div className="flex items-center gap-2 mt-3 pt-2 border-t border-slate-200 dark:border-white/10">
                  <button
                    type="button"
                    onClick={dispararInstalacao}
                    className="flex-1 py-2 px-3 rounded-xl bg-gradient-to-r from-emerald-500 via-teal-500 to-cyan-500 hover:brightness-110 text-slate-950 text-xs font-black shadow-md shadow-emerald-500/20 transition-all active:scale-95 flex items-center justify-center gap-1.5"
                  >
                    <svg className="w-4 h-4 text-slate-950 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2.5}
                        d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4"
                      />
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

      {/* Modal / Micro-Guia de Instalação Rápida — Idêntico ao da Tela Principal (Samsung, Chrome e iPhone) */}
      {guiaAberto && (
        <div className="md:hidden fixed inset-0 z-[90] flex items-end sm:items-center justify-center p-3 sm:p-4 bg-black/80 backdrop-blur-md animate-in fade-in duration-200">
          <div className="w-full max-w-md rounded-3xl p-5 sm:p-6 bg-white dark:bg-[#070b18] border border-slate-200 dark:border-white/15 shadow-2xl text-left space-y-4 max-h-[90vh] overflow-y-auto">
            {/* Topo do Modal */}
            <div className="flex items-center justify-between pb-3 border-b border-slate-200 dark:border-white/10">
              <div className="flex items-center gap-2.5">
                <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-primary-600 via-indigo-600 to-cyan-500 p-0.5 flex items-center justify-center shadow-md">
                  <img
                    src="/icons/icon-192x192.png"
                    alt="Intervia Admin"
                    width={48}
                    height={48}
                    className="w-full h-full object-contain rounded-xl"
                  />
                </div>
                <div>
                  <h3 className="text-sm font-extrabold text-slate-900 dark:text-white">
                    Instalar Intervia Admin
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
                Samsung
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
                  No navegador Samsung Internet:
                </p>
                <div className="flex items-start gap-2.5 p-3 rounded-2xl bg-slate-50 dark:bg-white/[0.03] border border-slate-200 dark:border-white/10">
                  <span className="w-5 h-5 rounded-full bg-emerald-500 text-white font-bold flex items-center justify-center shrink-0 text-[10px]">
                    1
                  </span>
                  <span>
                    Toque no menu <strong>☰ (três barrinhas)</strong> no <strong>canto inferior direito</strong> da tela do seu celular.
                  </span>
                </div>
                <div className="flex items-start gap-2.5 p-3 rounded-2xl bg-slate-50 dark:bg-white/[0.03] border border-slate-200 dark:border-white/10">
                  <span className="w-5 h-5 rounded-full bg-emerald-500 text-white font-bold flex items-center justify-center shrink-0 text-[10px]">
                    2
                  </span>
                  <span>
                    Toque em <strong>&ldquo;+ Adicionar página a&rdquo;</strong> e selecione <strong>&ldquo;Tela inicial&rdquo;</strong> ou <strong>&ldquo;Tela de aplicativos&rdquo;</strong>.
                  </span>
                </div>
                <div className="flex items-start gap-2.5 p-3 rounded-2xl bg-slate-50 dark:bg-white/[0.03] border border-slate-200 dark:border-white/10">
                  <span className="w-5 h-5 rounded-full bg-emerald-500 text-white font-bold flex items-center justify-center shrink-0 text-[10px]">
                    3
                  </span>
                  <span>
                    Toque em <strong>&ldquo;Adicionar&rdquo;</strong>. O app <strong>Intervia Admin</strong> será instalado imediatamente!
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
                    Selecione <strong>&ldquo;Instalar aplicativo&rdquo;</strong> ou <strong>&ldquo;Adicionar à tela inicial&rdquo;</strong>.
                  </span>
                </div>
                <div className="flex items-start gap-2.5 p-3 rounded-2xl bg-slate-50 dark:bg-white/[0.03] border border-slate-200 dark:border-white/10">
                  <span className="w-5 h-5 rounded-full bg-primary-600 text-white font-bold flex items-center justify-center shrink-0 text-[10px]">
                    3
                  </span>
                  <span>
                    Confirme em <strong>&ldquo;Instalar&rdquo;</strong>. Pronto! O app <strong>Intervia Admin</strong> abrirá direto na área administrativa.
                  </span>
                </div>
              </div>
            )}

            {/* Conteúdo Aba iPhone */}
            {abaNavegador === "ios" && (
              <div className="space-y-3 text-xs text-slate-700 dark:text-slate-300">
                <p className="font-semibold text-slate-900 dark:text-white">
                  No Safari do iPhone (iOS):
                </p>
                <div className="flex items-start gap-2.5 p-3 rounded-2xl bg-slate-50 dark:bg-white/[0.03] border border-slate-200 dark:border-white/10">
                  <span className="w-5 h-5 rounded-full bg-cyan-600 text-white font-bold flex items-center justify-center shrink-0 text-[10px]">
                    1
                  </span>
                  <span>
                    Toque no botão de <strong>Compartilhar (quadrado com seta para cima)</strong> na barra inferior do Safari.
                  </span>
                </div>
                <div className="flex items-start gap-2.5 p-3 rounded-2xl bg-slate-50 dark:bg-white/[0.03] border border-slate-200 dark:border-white/10">
                  <span className="w-5 h-5 rounded-full bg-cyan-600 text-white font-bold flex items-center justify-center shrink-0 text-[10px]">
                    2
                  </span>
                  <span>
                    Role a lista e toque em <strong>&ldquo;Adicionar à Tela de Início&rdquo;</strong>.
                  </span>
                </div>
                <div className="flex items-start gap-2.5 p-3 rounded-2xl bg-slate-50 dark:bg-white/[0.03] border border-slate-200 dark:border-white/10">
                  <span className="w-5 h-5 rounded-full bg-cyan-600 text-white font-bold flex items-center justify-center shrink-0 text-[10px]">
                    3
                  </span>
                  <span>
                    Toque em <strong>&ldquo;Adicionar&rdquo;</strong> no canto superior direito.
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
                Concluir &amp; Fechar
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
