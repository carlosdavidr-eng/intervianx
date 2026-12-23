"use client";

import { useMemo, useState } from "react";
import Link from "next/link";

export function CalculadoraPerdaWhatsapp() {
  const [leadsPorDia, setLeadsPorDia] = useState(25);
  const [ticketMedio, setTicketMedio] = useState(450);
  const [tempoRespostaMin, setTempoRespostaMin] = useState(25);

  const resultado = useMemo(() => {
    // Quanto maior a demora (> 5 min), maior a taxa de esfriamento do lead (até 45%)
    const fatorPerda = tempoRespostaMin <= 3 ? 0.05 : tempoRespostaMin <= 10 ? 0.18 : tempoRespostaMin <= 30 ? 0.30 : 0.42;
    const leadsMes = leadsPorDia * 26;
    const vendasPerdidasMes = Math.round(leadsMes * 0.15 * fatorPerda);
    const receitaPerdidaMes = vendasPerdidasMes * ticketMedio;
    const receitaPerdidaAno = receitaPerdidaMes * 12;
    return { leadsMes, vendasPerdidasMes, receitaPerdidaMes, receitaPerdidaAno };
  }, [leadsPorDia, ticketMedio, tempoRespostaMin]);

  return (
    <div className="cartao p-6 sm:p-8 grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
      <div className="lg:col-span-6 space-y-4">
        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-rose-50 dark:bg-rose-500/15 border border-rose-200 dark:border-rose-500/30 text-[11px] font-bold uppercase tracking-wider text-rose-700 dark:text-rose-300">
          Simulador de Vazamento Comercial
        </span>
        <h2 className="text-xl font-heading font-bold text-slate-900 dark:text-white">
          Quanto dinheiro sua empresa perde por demorar para responder no WhatsApp?
        </h2>

        <div className="space-y-3">
          <div>
            <label className="block text-xs font-bold mb-1">Leads recebidos por dia: {leadsPorDia}</label>
            <input type="range" min={5} max={200} value={leadsPorDia} onChange={(e) => setLeadsPorDia(Number(e.target.value))} className="w-full" />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold mb-1">Ticket Médio (R$)</label>
              <input type="number" min={50} step={50} value={ticketMedio} onChange={(e) => setTicketMedio(Number(e.target.value) || 0)} className="campo" />
            </div>
            <div>
              <label className="block text-xs font-bold mb-1">Tempo de Resposta (min)</label>
              <input type="number" min={1} max={360} value={tempoRespostaMin} onChange={(e) => setTempoRespostaMin(Number(e.target.value) || 1)} className="campo" />
            </div>
          </div>
        </div>
      </div>

      <div className="lg:col-span-6 p-6 rounded-2xl bg-gradient-to-br from-[#1D4ED8] via-[#4F46E5] to-[#7C3AED] dark:from-[#0B0B0F] dark:via-[#0B0B0F] dark:to-[#0B0B0F] border border-white/20 dark:border-white/[0.12] text-white space-y-4">
        <div className="text-xs font-mono uppercase tracking-wider text-cyan-200 dark:text-emerald-300 font-bold">
          Receita Estimada Recuperável com IA 24/7 (&lt; 3s)
        </div>
        <div className="grid grid-cols-2 gap-4">
          <div>
            <div className="text-xs text-blue-100">Faturamento perdido / mês</div>
            <div className="text-2xl font-heading font-black num-tabular text-amber-300">
              {resultado.receitaPerdidaMes.toLocaleString("pt-BR", { style: "currency", currency: "BRL", maximumFractionDigits: 0 })}
            </div>
          </div>
          <div>
            <div className="text-xs text-blue-100">Impacto em 12 meses</div>
            <div className="text-2xl font-heading font-black num-tabular text-emerald-300">
              {resultado.receitaPerdidaAno.toLocaleString("pt-BR", { style: "currency", currency: "BRL", maximumFractionDigits: 0 })}
            </div>
          </div>
        </div>
        <Link
          href={`/contato?servico=crm-inteligente-chat-ia&obs=${encodeURIComponent(`Simulador WhatsApp: ${leadsPorDia} leads/dia, ticket R$${ticketMedio}, resposta ${tempoRespostaMin}min (perda estimada R$${resultado.receitaPerdidaMes}/mês)`)}`}
          className="w-full min-h-[46px] inline-flex items-center justify-center rounded-xl bg-white text-[#1E3A8A] font-extrabold text-xs sm:text-sm hover:bg-blue-50"
        >
          Recuperar Essas Vendas Agora (Agendar Demo) →
        </Link>
      </div>
    </div>
  );
}
