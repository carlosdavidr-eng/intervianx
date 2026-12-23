"use client";

import { useEffect } from "react";
import { IconeRecarregar, IconeAlerta } from "@/componentes/ui/IconesModernos";

const CHAVE_RELOAD_GUARD = "intervia_chunk_reload_ts";

export default function Error({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  const msg = String(error?.message || "");
  const isChunkError =
    error?.name === "ChunkLoadError" ||
    msg.includes("Loading chunk") ||
    msg.includes("Failed to fetch dynamically imported module") ||
    msg.includes("importing a module script failed") ||
    msg.includes("reading 'call'") ||
    msg.includes("reading 'default'");

  const isAdminRoute =
    typeof window !== "undefined" &&
    window.location.pathname.startsWith("/admin");

  const limparCacheERecarregar = async (destino?: string) => {
    if (typeof window === "undefined") return;
    try {
      if ("caches" in window) {
        const chaves = await window.caches.keys();
        await Promise.all(chaves.map((c) => window.caches.delete(c)));
      }
      if ("serviceWorker" in navigator) {
        const regs = await navigator.serviceWorker.getRegistrations();
        await Promise.all(regs.map((r) => r.update().catch(() => {})));
      }
    } catch {
      // ignora erro de limpeza de cache
    }
    if (destino) {
      window.location.assign(destino);
    } else {
      window.location.reload();
    }
  };

  useEffect(() => {
    console.error("[ERRO CLIENTE INTERVIA]", error);

    // Auto-recuperação limpa para erro de chunk/módulo obsoleto após deploy (com guarda anti-loop de 15s)
    if (isChunkError && typeof window !== "undefined") {
      try {
        const ultimoReload = Number(sessionStorage.getItem(CHAVE_RELOAD_GUARD) || "0");
        const agora = Date.now();
        if (!ultimoReload || agora - ultimoReload > 15000) {
          sessionStorage.setItem(CHAVE_RELOAD_GUARD, String(agora));
          void limparCacheERecarregar();
        }
      } catch {
        void limparCacheERecarregar();
      }
    }
  }, [error, isChunkError]);

  if (isChunkError) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 dark:bg-[#070a13] text-slate-900 dark:text-white p-6 text-center">
        <div className="max-w-md w-full bg-white dark:bg-[#0a0f1d] border border-slate-200 dark:border-white/10 p-8 rounded-2xl shadow-xl">
          <div className="w-14 h-14 rounded-2xl bg-primary-600/15 border border-primary-500/30 flex items-center justify-center mx-auto mb-5 text-primary-700 dark:text-primary-400">
            <IconeRecarregar className="w-7 h-7 animate-spin" />
          </div>
          <h2 className="text-xl font-bold font-heading mb-2.5">Atualizando Aplicação...</h2>
          <p className="text-slate-600 dark:text-slate-400 text-sm mb-6 leading-relaxed">
            Publicamos uma nova versão do site. Estamos limpando o cache antigo e carregando os recursos mais recentes.
          </p>
          <button
            type="button"
            onClick={() => void limparCacheERecarregar()}
            className="btn-primario !rounded-xl !px-6 !py-3 w-full font-semibold justify-center"
          >
            Recarregar Agora
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-50 dark:bg-[#070a13] text-slate-900 dark:text-white p-6 text-center">
      <div className="max-w-md w-full bg-white dark:bg-[#0a0f1d] border border-slate-200 dark:border-white/10 p-8 rounded-2xl shadow-xl">
        <div className="w-14 h-14 rounded-2xl bg-amber-500/15 border border-amber-500/30 flex items-center justify-center mx-auto mb-5 text-amber-700 dark:text-amber-400">
          <IconeAlerta className="w-7 h-7" />
        </div>
        <h2 className="text-xl font-bold font-heading mb-2.5">Ops! Ocorreu um erro inesperado</h2>
        <p className="text-slate-600 dark:text-slate-400 text-sm mb-6 leading-relaxed">
          Não foi possível concluir o carregamento desta página. Clique abaixo para atualizar os dados com segurança.
        </p>
        <div className="flex flex-col gap-3">
          <button
            type="button"
            onClick={() => void limparCacheERecarregar()}
            className="btn-primario !rounded-xl !px-6 !py-3 w-full font-semibold justify-center"
          >
            Tentar Novamente
          </button>
          <button
            type="button"
            onClick={() => reset()}
            className="btn-secundario !rounded-xl !px-6 !py-2.5 w-full text-xs font-semibold justify-center"
          >
            Recarregar Componente
          </button>
          <a
            href={isAdminRoute ? "/admin" : "/"}
            className="btn-secundario !rounded-xl !px-6 !py-3 w-full font-semibold justify-center"
          >
            {isAdminRoute ? "Voltar ao Painel" : "Voltar ao Início"}
          </a>
        </div>
      </div>
    </div>
  );
}
