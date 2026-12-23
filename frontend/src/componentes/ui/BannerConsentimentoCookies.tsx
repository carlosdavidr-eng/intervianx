"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import {
  IconeEscudo,
  IconeCookie,
  IconeEngrenagem,
  IconeCadeado,
  IconeFechar,
} from "./IconesLGPD";
import { obterUrlApi } from "@/lib/api";

export interface PreferenciasCookies {
  essenciais: boolean;
  desempenho: boolean;
  funcionais: boolean;
  marketing: boolean;
  dataHora?: string;
  versao?: string;
}

const CHAVE_STORAGE = "@intervia:consentimento-cookies:v1";

export function BannerConsentimentoCookies() {
  const [visivel, setVisivel] = useState(false);
  const [modalAberto, setModalAberto] = useState(false);
  const [preferencias, setPreferencias] = useState<PreferenciasCookies>({
    essenciais: true,
    desempenho: true,
    funcionais: true,
    marketing: false,
  });

  useEffect(() => {
    try {
      const salvo = localStorage.getItem(CHAVE_STORAGE);
      if (!salvo) {
        const timer = setTimeout(() => setVisivel(true), 1500);
        return () => clearTimeout(timer);
      } else {
        const parsed = JSON.parse(salvo);
        setPreferencias(parsed);
      }
    } catch {
      setVisivel(true);
    }

    const abrirListener = () => {
      setModalAberto(true);
      setVisivel(true);
    };

    window.addEventListener("abrir_preferencias_cookies", abrirListener);
    return () => window.removeEventListener("abrir_preferencias_cookies", abrirListener);
  }, []);

  const salvarEEnviarConsentimento = async (
    novasPreferencias: PreferenciasCookies,
    tipoConsentimento: string
  ) => {
    const dadosSalvar: PreferenciasCookies = {
      ...novasPreferencias,
      essenciais: true,
      dataHora: new Date().toISOString(),
      versao: "1.0",
    };

    try {
      localStorage.setItem(CHAVE_STORAGE, JSON.stringify(dadosSalvar));
      setPreferencias(dadosSalvar);
      setVisivel(false);
      setModalAberto(false);

      window.dispatchEvent(new CustomEvent("consentimento_cookies_atualizado", { detail: dadosSalvar }));

      const urlApi = obterUrlApi();
      await fetch(`${urlApi}/consentimento/registrar`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          identificadorTitular: `web_${Math.random().toString(36).substring(2, 10)}`,
          tipoConsentimento,
          versaoPolitica: "1.0",
          preferenciasCookies: dadosSalvar,
          canal: "BANNER_WEB_LGPD",
        }),
      }).catch(() => {});
    } catch {
      setVisivel(false);
      setModalAberto(false);
    }
  };

  const aceitarTodos = () => {
    salvarEEnviarConsentimento(
      { essenciais: true, desempenho: true, funcionais: true, marketing: true },
      "COOKIES_TODOS"
    );
  };

  const aceitarApenasEssenciais = () => {
    salvarEEnviarConsentimento(
      { essenciais: true, desempenho: false, funcionais: false, marketing: false },
      "COOKIES_APENAS_ESSENCIAIS"
    );
  };

  const salvarPersonalizadas = () => {
    salvarEEnviarConsentimento(preferencias, "COOKIES_PERSONALIZADOS");
  };

  if (!visivel) return null;

  return (
    <>
      {!modalAberto && (
        <div
          role="region"
          aria-label="Aviso de Privacidade e Cookies"
          className="fixed bottom-0 inset-x-0 sm:bottom-4 sm:left-4 sm:right-auto sm:max-w-md z-40"
        >
          <div className="bg-white/95 dark:bg-[#0E152B]/95 backdrop-blur-xl border-t sm:border border-[#BDBCBC] dark:border-slate-700 shadow-2xl sm:rounded-2xl px-4 py-3 pb-[max(0.85rem,env(safe-area-inset-bottom))] text-[#4A4A49] dark:text-slate-200">
            <p className="text-xs leading-relaxed text-[#4A4A49] dark:text-slate-300">
              <strong className="text-[#283583] dark:text-white">Cookies &amp; LGPD:</strong> Usamos cookies para
              melhorar sua experiência. Leia nossa{" "}
              <Link href="/politica-de-privacidade" className="font-semibold text-[#0086CD] dark:text-[#88D1F5] underline">
                Privacidade
              </Link>{" "}
              e{" "}
              <Link href="/politica-de-cookies" className="font-semibold text-[#0086CD] dark:text-[#88D1F5] underline">
                Cookies
              </Link>
              .
            </p>

            <div className="mt-2.5 flex items-center gap-2">
              <button
                type="button"
                onClick={aceitarTodos}
                className="flex-1 rounded-full bg-[#283583] hover:bg-[#1e2866] px-4 py-2 text-xs font-bold text-white shadow-sm transition-colors"
              >
                Aceitar todos
              </button>
              <button
                type="button"
                onClick={aceitarApenasEssenciais}
                className="flex-1 rounded-full border border-[#BDBCBC] dark:border-slate-600 hover:border-[#283583] px-3 py-2 text-xs font-semibold text-[#283583] dark:text-slate-200 transition-colors"
              >
                Essenciais
              </button>
              <button
                type="button"
                onClick={() => setModalAberto(true)}
                aria-label="Personalizar cookies"
                title="Personalizar cookies"
                className="rounded-full border border-[#BDBCBC] dark:border-slate-600 hover:border-[#283583] p-2 text-[#283583] dark:text-[#88D1F5] transition-colors shrink-0"
              >
                <IconeEngrenagem className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
          </div>
        </div>
      )}

      {modalAberto && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Central de Preferências de Privacidade"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-fade-in"
        >
          <div className="bg-white dark:bg-[#18181B] border border-slate-200 dark:border-white/15 rounded-3xl max-w-2xl w-full max-h-[85vh] flex flex-col shadow-2xl overflow-hidden">
            <div className="p-5 sm:p-6 border-b border-slate-200 dark:border-white/10 flex items-center justify-between bg-white dark:bg-[#111114]">
              <div className="flex items-center gap-3">
                <div className="p-2 rounded-xl bg-indigo-500/10 border border-indigo-500/30 text-indigo-700 dark:text-indigo-400">
                  <IconeEscudo className="w-6 h-6" aria-hidden="true" />
                </div>
                <div>
                  <h2 className="text-lg font-outfit font-bold text-slate-900 dark:text-white">Central de Preferências de Privacidade</h2>
                  <p className="text-xs text-slate-500 dark:text-zinc-400">Gerencie como seus dados e cookies são tratados nesta plataforma.</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setModalAberto(false)}
                aria-label="Fechar preferências de cookies"
                className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-xl text-slate-500 dark:text-zinc-400 hover:text-slate-950 dark:hover:text-white hover:bg-slate-200 dark:hover:bg-white/10 transition"
              >
                <IconeFechar className="w-5 h-5" aria-hidden="true" />
              </button>
            </div>

            <div className="p-6 overflow-y-auto space-y-4 text-sm text-slate-600 dark:text-slate-300">
              <div className="p-4 rounded-2xl bg-white dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800 space-y-2">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2 font-medium text-slate-900 dark:text-white">
                    <IconeCadeado className="w-4 h-4 text-indigo-700 dark:text-indigo-400" />
                    <span>Cookies Necessários / Essenciais</span>
                  </div>
                  <span className="text-[11px] font-semibold px-2.5 py-1 rounded-full bg-slate-100 dark:bg-slate-800 text-indigo-700 dark:text-indigo-300 border border-indigo-500/30">
                    Sempre Ativos
                  </span>
                </div>
                <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                  Essenciais para o funcionamento básico, segurança, roteamento e autenticação do sistema. Não podem ser desativados.
                </p>
              </div>

              <div className="p-4 rounded-2xl bg-white dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800 space-y-2">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2 font-medium text-slate-900 dark:text-white">
                    <IconeCookie className="w-4 h-4 text-cyan-700 dark:text-cyan-400" />
                    <span>Cookies de Desempenho & Analytics</span>
                  </div>
                  <label className="relative inline-flex items-center cursor-pointer">
                    <input
                      type="checkbox"
                      checked={preferencias.desempenho}
                      onChange={(e) =>
                        setPreferencias({ ...preferencias, desempenho: e.target.checked })
                      }
                      className="sr-only peer"
                    />
                    <div className="w-11 h-6 bg-slate-300 dark:bg-slate-800 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-cyan-600"></div>
                  </label>
                </div>
                <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                  Permitem registrar contagens anônimas de acessos e páginas navegadas para aprimorar a performance da plataforma.
                </p>
              </div>

              <div className="p-4 rounded-2xl bg-white dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800 space-y-2">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2 font-medium text-slate-900 dark:text-white">
                    <IconeEngrenagem className="w-4 h-4 text-violet-700 dark:text-violet-400" />
                    <span>Cookies Funcionais</span>
                  </div>
                  <label className="relative inline-flex items-center cursor-pointer">
                    <input
                      type="checkbox"
                      checked={preferencias.funcionais}
                      onChange={(e) =>
                        setPreferencias({ ...preferencias, funcionais: e.target.checked })
                      }
                      className="sr-only peer"
                    />
                    <div className="w-11 h-6 bg-slate-300 dark:bg-slate-800 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-violet-600"></div>
                  </label>
                </div>
                <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                  Guardam preferências locais (modo de exibição, fuso horário e preferências de layout) para uma experiência personalizada.
                </p>
              </div>

              <div className="p-4 rounded-2xl bg-white dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800 space-y-2">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2 font-medium text-slate-900 dark:text-white">
                    <IconeCookie className="w-4 h-4 text-pink-400" />
                    <span>Cookies de Marketing & Conversão</span>
                  </div>
                  <label className="relative inline-flex items-center cursor-pointer">
                    <input
                      type="checkbox"
                      checked={preferencias.marketing}
                      onChange={(e) =>
                        setPreferencias({ ...preferencias, marketing: e.target.checked })
                      }
                      className="sr-only peer"
                    />
                    <div className="w-11 h-6 bg-slate-300 dark:bg-slate-800 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-pink-600"></div>
                  </label>
                </div>
                <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                  Utilizados para medir conversões em campanhas e direcionar comunicações nos canais diretos de atendimento.
                </p>
              </div>
            </div>

            <div className="p-5 border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/60 flex flex-col sm:flex-row items-center justify-between gap-3">
              <div className="text-xs text-slate-500 dark:text-slate-400">
                Dúvidas? Consulte nosso DPO em{" "}
                <a href="mailto:adm@intervia.net.br" className="text-indigo-700 dark:text-indigo-400 underline">
                  adm@intervia.net.br
                </a>
              </div>
              <div className="flex items-center gap-2 w-full sm:w-auto">
                <button
                  type="button"
                  onClick={salvarPersonalizadas}
                  className="w-full sm:w-auto px-5 py-2.5 rounded-xl text-xs font-semibold text-white bg-gradient-to-r from-indigo-600 to-cyan-600 hover:from-indigo-500 hover:to-cyan-500 shadow-lg transition"
                >
                  Salvar Preferências
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
