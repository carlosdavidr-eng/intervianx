"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import Cabecalho from "@/componentes/cabecalho";
import Rodape from "@/componentes/rodape";
import { obterUrlApi } from "@/lib/api";
import {
  IconeEscudo,
  IconeCalendario,
  IconeDocumento,
  IconeVoltar,
  IconeEmail,
} from "./IconesLGPD";

export interface DadosPolitica {
  id: number;
  slug: string;
  titulo: string;
  categoria: string;
  resumo?: string | null;
  conteudoHtml: string;
  versao: string;
  dataVigenciaFormatada?: string;
  atualizadoEmFormatado?: string;
}

interface VisualizadorPoliticaProps {
  politica?: DadosPolitica | null;
  slug?: string;
  categoriaRotulo: string;
}

export function VisualizadorPolitica({
  politica: politicaInicial,
  slug,
  categoriaRotulo,
}: VisualizadorPoliticaProps) {
  const [politica, setPolitica] = useState<DadosPolitica | null>(politicaInicial || null);
  const [carregando, setCarregando] = useState(!politicaInicial);

  useEffect(() => {
    if (politicaInicial) {
      setPolitica(politicaInicial);
      setCarregando(false);
      return;
    }

    if (!slug) return;

    const carregar = async () => {
      setCarregando(true);
      const urlApi = obterUrlApi();
      try {
        const res = await fetch(`${urlApi}/politicas/${slug}`);
        const data = await res.json();
        if (res.ok && data.sucesso) {
          setPolitica(data.dados);
        }
      } catch (err) {
        console.error("Erro ao carregar política:", err);
      } finally {
        setCarregando(false);
      }
    };

    carregar();
  }, [politicaInicial, slug]);

  return (
    <div className="min-h-screen bg-white dark:bg-[#070B19] text-[#4A4A49] dark:text-slate-100 flex flex-col selection:bg-[#283583] selection:text-white">
      <Cabecalho />

      {/* Hero Header Intervia UI 2026 */}
      <section className="relative overflow-hidden bg-gradient-to-br from-[#13224A] via-[#283583] to-[#005B94] text-white py-14 sm:py-16 px-4">
        <div aria-hidden="true" className="pointer-events-none absolute -top-24 right-10 h-72 w-72 rounded-full bg-[#88D1F5]/20 blur-3xl" />
        <div className="max-w-7xl mx-auto relative">
          <Link
            href="/scm-anatel"
            className="inline-flex items-center gap-1.5 text-xs font-bold text-[#88D1F5] hover:text-white transition mb-5 px-3.5 py-1.5 rounded-full bg-white/10 border border-white/20"
          >
            <IconeVoltar className="w-3.5 h-3.5" />
            Voltar para Transparência SCM / Anatel &amp; LGPD
          </Link>

          <div className="flex items-center gap-2.5 mb-2.5">
            <span className="p-1.5 rounded-lg bg-white/10 border border-white/20 text-[#88D1F5]">
              <IconeEscudo className="w-4 h-4" />
            </span>
            <span className="text-[11px] uppercase font-bold tracking-wider text-[#88D1F5]">
              {categoriaRotulo}
            </span>
          </div>

          <h1 className="text-3xl sm:text-4xl font-bold text-white tracking-tight leading-snug">
            {politica?.titulo || (carregando ? "Carregando Documento..." : "Documento Institucional")}
          </h1>

          {politica?.resumo && (
            <p className="mt-3 text-sm sm:text-base text-white/90 leading-relaxed max-w-3xl">
              {politica.resumo}
            </p>
          )}

          <div className="mt-5 pt-4 border-t border-white/15 flex flex-wrap items-center gap-4 sm:gap-6 text-xs text-white/85">
            <div className="flex items-center gap-1.5">
              <IconeDocumento className="w-3.5 h-3.5 text-[#88D1F5]" />
              <span>Versão: <strong className="text-white">v{politica?.versao || "2.0"}</strong></span>
            </div>
            <div className="flex items-center gap-1.5">
              <IconeCalendario className="w-3.5 h-3.5 text-[#88D1F5]" />
              <span>Vigência: <strong className="text-white">{politica?.dataVigenciaFormatada || "16/12/2026"}</strong></span>
            </div>
            <div className="flex items-center gap-1.5">
              <IconeEmail className="w-3.5 h-3.5 text-[#88D1F5]" />
              <span>DPO: <strong className="text-[#88D1F5]">adm@intervia.net.br</strong></span>
            </div>
          </div>
        </div>
      </section>

      {/* Conteúdo Institucional Formatado e Proporcional */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-8 sm:py-10">
        <div className="bg-white dark:bg-[#0E152B] border border-[#BDBCBC]/70 dark:border-slate-800 rounded-2xl sm:rounded-3xl p-6 sm:p-8 md:p-10 shadow-sm">
          {carregando ? (
            <div className="py-16 text-center text-[#4A4A49] dark:text-slate-400 flex items-center justify-center gap-3 text-xs">
              <span className="w-4 h-4 rounded-full border-2 border-[#283583] border-t-transparent animate-spin" />
              Carregando termos oficiais...
            </div>
          ) : (
            <article
              className="conteudo-politica-lgpd prose prose-slate dark:prose-invert max-w-none prose-headings:text-[#283583] dark:prose-headings:text-white prose-a:text-[#0086CD] dark:prose-a:text-[#88D1F5]"
              dangerouslySetInnerHTML={{
                __html: politica?.conteudoHtml || "<p>Documento em revisão técnica.</p>",
              }}
            />
          )}

          {/* Box de Acesso Rápido */}
          <div className="mt-10 p-5 rounded-2xl bg-[#F8FAFC] dark:bg-[#070B19] border border-[#BDBCBC]/70 dark:border-slate-800 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div>
              <h3 className="font-semibold text-[#283583] dark:text-white text-sm flex items-center gap-2">
                <IconeEscudo className="w-4 h-4 text-[#0086CD] dark:text-[#88D1F5]" />
                <span>Transparência e Direitos LGPD (Art. 18)</span>
              </h3>
              <p className="text-xs text-[#4A4A49] dark:text-slate-400 mt-0.5">
                Dúvidas sobre o tratamento de dados ou exercício de direitos legais? Acesse o canal do titular.
              </p>
            </div>
            <Link
              href="/direitos-do-titular"
              className="px-5 py-2.5 rounded-full text-xs font-bold text-white bg-[#E40521] hover:bg-[#c5041c] shadow-sm transition shrink-0"
            >
              Canal do Titular (Art. 18)
            </Link>
          </div>
        </div>
      </main>

      <Rodape />
    </div>
  );
}
