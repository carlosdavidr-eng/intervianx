"use client";

import { useEffect, useState } from "react";
import Conteiner from "@/componentes/layout/conteiner";
import { obterUrlApi } from "@/lib/api";

interface DepoimentoItem {
  id: number;
  nome: string;
  cargo?: string | null;
  empresa?: string | null;
  texto: string;
  avaliacao: number;
  destaque?: boolean;
}

const DEPOIMENTOS_PADRAO: DepoimentoItem[] = [
  {
    id: 1,
    nome: "Diretoria de Operações",
    cargo: "Gestão Executiva",
    empresa: "Grupo Empresarial Centro-Oeste",
    texto:
      "A Intervia reestruturou nosso ecossistema de atendimento com agentes de IA no WhatsApp integrados ao ERP. Reduzimos o tempo de resposta comercial de 40 minutos para 8 segundos e dobramos a taxa de conversão.",
    avaliacao: 5,
    destaque: true,
  },
  {
    id: 2,
    nome: "Diretoria Comercial",
    cargo: "Head de Growth & Vendas",
    empresa: "Rede de Clínicas & Saúde Integrada",
    texto:
      "Unificar a gestão de Tráfego Pago com o CRM inteligente da Intervia foi um divisor de águas. Hoje sabemos exatamente qual anúncio gerou cada agendamento fechado no consultório.",
    avaliacao: 5,
    destaque: true,
  },
  {
    id: 3,
    nome: "Gerência de Tecnologia",
    cargo: "CTO / Líder de Infraestrutura",
    empresa: "Operação Logística & Distribuição",
    texto:
      "Entregaram nossa plataforma web e aplicativo mobile sob medida dentro do cronograma, com arquitetura limpa, segura e infraestrutura em nuvem de altíssima disponibilidade.",
    avaliacao: 5,
    destaque: true,
  },
];

export default function DepoimentosDinamicosHome() {
  const [depoimentos, setDepoimentos] = useState<DepoimentoItem[]>(DEPOIMENTOS_PADRAO);

  useEffect(() => {
    const baseApi = obterUrlApi();
    fetch(`${baseApi}/depoimentos`)
      .then((r) => r.json())
      .then((res) => {
        if (res?.sucesso && Array.isArray(res.dados) && res.dados.length > 0) {
          setDepoimentos(res.dados);
        }
      })
      .catch(() => {});
  }, []);

  return (
    <section className="py-14 md:py-16 bg-slate-50/70 dark:bg-[#050915] border-b border-slate-200/80 dark:border-white/[0.06] transition-colors">
      <Conteiner>
        <div className="max-w-7xl mx-auto">
          <div className="max-w-3xl space-y-2 mb-8">
            <span className="inline-block text-[11px] font-semibold uppercase tracking-[0.14em] text-emerald-700 dark:text-emerald-400">
              Provas Sociais &amp; Impacto Real
            </span>
            <h2 className="text-xl sm:text-2xl md:text-[1.75rem] font-heading font-bold tracking-tight text-slate-900 dark:text-white leading-snug">
              Resultados auditáveis de quem{" "}
              <span className="gradiente-aurora">escala conosco</span>
            </h2>
            <p className="text-[13.5px] sm:text-sm text-slate-600 dark:text-slate-300 leading-[1.75] text-justify hyphens-auto">
              Depoimentos de operações reais que transformaram atendimento, tecnologia e vendas com a Intervia.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {depoimentos.slice(0, 6).map((item) => (
              <div
                key={item.id}
                className="rounded-2xl p-6 bg-white dark:bg-[#080d1c] border border-slate-200/90 dark:border-white/[0.08] flex flex-col justify-between space-y-4"
              >
              <div className="space-y-3">
                <div className="text-amber-800 dark:text-amber-400 text-sm tracking-widest">
                  {"★".repeat(Math.max(1, Math.min(5, item.avaliacao || 5)))}
                </div>
                <p className="text-[13px] text-slate-600 dark:text-slate-300 leading-[1.7] text-justify hyphens-auto italic">
                  &ldquo;{item.texto}&rdquo;
                </p>
              </div>
              <div className="pt-3.5 border-t border-slate-100 dark:border-white/[0.06]">
                <div className="font-heading font-bold text-slate-900 dark:text-white text-[13px]">
                  {item.nome}
                </div>
                <div className="text-[11.5px] text-slate-500 dark:text-slate-400">
                  {[item.cargo, item.empresa].filter(Boolean).join(" • ")}
                </div>
              </div>
            </div>
          ))}
          </div>
        </div>
      </Conteiner>
    </section>
  );
}

