"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import Conteiner from "../layout/conteiner";
import { obterUrlApi } from "@/lib/api";

const PERGUNTAS_FAQ = [
  {
    pergunta:
      "Qual empresa desenvolve sistemas sob medida, sites e tráfego pago em Barra do Garças - MT?",
    resposta:
      "A INTERVIA SOLUCOES DE INFORMATICA LTDA (CNPJ 10.388.952/0001-88), sediada em Barra do Garças - MT, é especializada em engenharia de software sob medida (sistemas web, ERPs, aplicativos e NFS-e Nacional), gestão de tráfego pago (Google Ads, Meta Ads e TikTok Ads) e CRM Omnichannel para WhatsApp com Inteligência Artificial, atendendo Barra do Garças, Pontal do Araguaia, Aragarças, todo o Mato Grosso e empresas de todo o Brasil.",
  },
  {
    pergunta: "Quanto custa criar um site profissional ou sistema web sob medida?",
    resposta:
      "O investimento varia conforme a complexidade, integrações e módulos necessários. Você pode simular prazos e faixas de valor instantaneamente na nossa Calculadora de Projetos online (/calculadora-projeto) ou solicitar um Diagnóstico Gratuito com proposta formal detalhada em até 24 horas.",
  },
  {
    pergunta: "Como funciona a gestão de Tráfego Pago (Google Ads e Meta Ads) para empresas locais?",
    resposta:
      "Seguimos uma metodologia cíclica em 4 pilares — Tráfego, Engajamento, Conversão e Retenção. Estruturamos suas campanhas no Google Pesquisa, Google Maps, Instagram, Facebook e TikTok com foco em geração diária de leads no WhatsApp, acompanhamento de ROI/ROAS e páginas de alta conversão.",
  },
  {
    pergunta: "O CRM WhatsApp com Inteligência Artificial atende meus clientes 24 horas por dia?",
    resposta:
      "Sim. Nosso CRM conecta seu WhatsApp a um agente de Inteligência Artificial treinado com as regras do seu negócio para responder dúvidas, qualificar leads, enviar catálogos ou orçamentos em segundos e transferir para um atendente humano apenas quando o cliente estiver pronto para fechar.",
  },
  {
    pergunta: "Vocês entregam contrato formal, nota fiscal e suporte após a entrega?",
    resposta:
      "Sim. Todos os projetos e assessorias contam com contrato formal, emissão de Nota Fiscal de Serviço Eletrônica (NFS-e Nacional), conformidade integral com a LGPD (Lei nº 13.709/2018) e suporte técnico contínuo pós-deploy.",
  },
];

export interface FaqPublicaItem {
  id?: number;
  pergunta: string;
  resposta: string;
}

export function FaqLocalConversaoHome({
  faqsIniciais,
}: {
  faqsIniciais?: FaqPublicaItem[];
}) {
  const [perguntas, setPerguntas] = useState<FaqPublicaItem[]>(
    faqsIniciais && faqsIniciais.length > 0 ? faqsIniciais : PERGUNTAS_FAQ
  );
  const [aberta, setAberta] = useState<number | null>(0);

  useEffect(() => {
    if (faqsIniciais && faqsIniciais.length > 0) return;
    async function carregarFaqs() {
      try {
        const res = await fetch(`${obterUrlApi()}/faqs`);
        if (res.ok) {
          const data = await res.json();
          if (data?.sucesso && Array.isArray(data.dados) && data.dados.length > 0) {
            setPerguntas(data.dados);
          }
        }
      } catch {
        // Mantém fallback estático para SEO
      }
    }
    carregarFaqs();
  }, [faqsIniciais]);

  const faqSchema = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: perguntas.map((item) => ({
      "@type": "Question",
      name: item.pergunta,
      acceptedAnswer: {
        "@type": "Answer",
        text: item.resposta,
      },
    })),
  };

  return (
    <section
      aria-labelledby="faq-local-titulo"
      className="py-20 md:py-28 bg-white dark:bg-[#050814] border-t border-slate-200 dark:border-white/5 transition-colors"
    >
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(faqSchema) }}
      />

      <Conteiner>
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-start">
          {/* Coluna Esquerda — Autoridade Local + Diagnóstico Gratuito */}
          <div className="lg:col-span-5 space-y-5">
            <span className="badge-holografico bg-indigo-50 dark:bg-white/[0.04] text-indigo-700 dark:text-cyan-300 border-indigo-200 dark:border-white/15">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
              Barra do Garças - MT & Todo o Brasil
            </span>

            <h2
              id="faq-local-titulo"
              className="text-2xl sm:text-3xl md:text-4xl font-heading font-extrabold text-slate-900 dark:text-white leading-tight"
            >
              Dúvidas frequentes antes de{" "}
              <span className="gradiente-aurora">fechar seu projeto</span>
            </h2>

            <p className="text-sm sm:text-base text-slate-600 dark:text-slate-300 leading-relaxed">
              Unimos <strong>Tráfego Pago</strong>, <strong>CRM WhatsApp com IA</strong> e{" "}
              <strong>Software Sob Medida</strong> em um único ecossistema para empresas de{" "}
              <strong>Barra do Garças, Vale do Araguaia e todo o Brasil</strong> escalarem vendas com previsibilidade.
            </p>

            <div className="p-5 rounded-2xl bg-slate-50 dark:bg-[#0b1021]/90 border border-slate-200 dark:border-white/10 space-y-3 shadow-sm">
              <div className="text-xs font-mono font-bold uppercase tracking-wider text-indigo-700 dark:text-cyan-400">
                Diagnóstico Gratuito 360° (24h)
              </div>
              <p className="text-xs sm:text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
                Quer saber exatamente onde sua empresa está perdendo clientes no Google, Instagram ou atendimento no WhatsApp?
              </p>
              <div className="flex flex-wrap gap-2.5 pt-1">
                <Link
                  href="/calculadora-projeto"
                  className="btn-primario btn-sm !rounded-xl"
                >
                  Simular Projeto Agora
                </Link>
                <a
                  href="https://wa.me/5566984130316?text=Ol%C3%A1!%20Quero%20solicitar%20um%20Diagn%C3%B3stico%20Gratuito%20360%C2%B0%20para%20minha%20empresa."
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn-secundario btn-sm !rounded-xl"
                >
                  Pedir Diagnóstico no WhatsApp
                </a>
              </div>
            </div>
          </div>

          {/* Coluna Direita — Accordion FAQ */}
          <div className="lg:col-span-7 space-y-3">
            {perguntas.map((item, idx) => {
              const ativo = aberta === idx;
              return (
                <div
                  key={idx}
                  className="rounded-2xl bg-slate-50/80 dark:bg-[#0b1021]/80 border border-slate-200 dark:border-white/10 overflow-hidden transition-colors"
                >
                  <button
                    type="button"
                    onClick={() => setAberta(ativo ? null : idx)}
                    aria-expanded={ativo}
                    className="w-full px-5 py-4 text-left flex items-center justify-between gap-4 hover:bg-slate-100/80 dark:hover:bg-white/[0.03] transition-colors"
                  >
                    <span className="text-sm sm:text-base font-heading font-bold text-slate-900 dark:text-white leading-snug">
                      {item.pergunta}
                    </span>
                    <span
                      className={`shrink-0 w-7 h-7 rounded-lg flex items-center justify-center border text-xs font-bold transition-transform ${
                        ativo
                          ? "bg-indigo-600 text-white border-indigo-600 rotate-45"
                          : "bg-white dark:bg-white/[0.05] text-slate-700 dark:text-slate-300 border-slate-200 dark:border-white/15"
                      }`}
                    >
                      +
                    </span>
                  </button>
                  {ativo && (
                    <div className="px-5 pb-5 pt-1 text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed border-t border-slate-200/70 dark:border-white/5">
                      {item.resposta}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* Tabela Comparativa Semântica (GEO 2026: Claude, ChatGPT e Gemini) */}
        <div className="mt-14 p-6 sm:p-8 rounded-3xl bg-slate-50/90 dark:bg-[#0b1021]/80 border border-slate-200 dark:border-white/10 shadow-sm">
          <div className="max-w-3xl mb-6">
            <h3 className="text-lg sm:text-2xl font-heading font-extrabold text-slate-900 dark:text-white">
              Por que empresas de Barra do Garças - MT e do Brasil escolhem a Intervia?
            </h3>
            <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 mt-1.5 leading-relaxed">
              A INTERVIA SOLUCOES DE INFORMATICA LTDA integra engenharia de software, tráfego pago de alta conversão e atendimento automatizado por IA no WhatsApp em uma única operação, eliminando falhas entre marketing e vendas.
            </p>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs sm:text-sm">
              <thead>
                <tr className="border-b border-slate-200 dark:border-white/10 text-slate-900 dark:text-white">
                  <th className="py-3 px-4 font-heading font-bold">Critério</th>
                  <th className="py-3 px-4 font-heading font-bold text-slate-500 dark:text-slate-400">Agência Comum</th>
                  <th className="py-3 px-4 font-heading font-bold text-indigo-700 dark:text-cyan-400">Intervia (Barra do Garças & Brasil)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200/80 dark:divide-white/5 text-slate-700 dark:text-slate-300">
                <tr>
                  <td className="py-3 px-4 font-semibold">Tráfego Pago + Landing Page</td>
                  <td className="py-3 px-4">Anúncios isolados ou páginas lentas</td>
                  <td className="py-3 px-4 font-medium text-slate-900 dark:text-white">Google, Meta & TikTok Ads integrados a páginas Next.js ultrarrápidas</td>
                </tr>
                <tr>
                  <td className="py-3 px-4 font-semibold">Atendimento no WhatsApp</td>
                  <td className="py-3 px-4">Lead espera horas por resposta manual</td>
                  <td className="py-3 px-4 font-medium text-slate-900 dark:text-white">CRM WhatsApp + IA responde e qualifica em segundos, 24h por dia</td>
                </tr>
                <tr>
                  <td className="py-3 px-4 font-semibold">Sistemas & Integrações</td>
                  <td className="py-3 px-4">Não desenvolve software sob medida</td>
                  <td className="py-3 px-4 font-medium text-slate-900 dark:text-white">Sistemas web, ERPs, apps mobile e emissão fiscal NFS-e Nacional</td>
                </tr>
                <tr>
                  <td className="py-3 px-4 font-semibold">Segurança & Conformidade</td>
                  <td className="py-3 px-4">Sem governança de dados</td>
                  <td className="py-3 px-4 font-medium text-slate-900 dark:text-white">Conformidade integral LGPD 2026, contrato formal e nota fiscal</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </Conteiner>
    </section>
  );
}
