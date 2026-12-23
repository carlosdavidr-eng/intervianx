import { Metadata } from "next";
import { Suspense } from "react";
import Cabecalho from "../../componentes/cabecalho";
import Rodape from "../../componentes/rodape";
import Conteiner from "../../componentes/layout/conteiner";
import FluxoAgendamentoCliente from "../../componentes/agendamento/FluxoAgendamentoCliente";
import { obterUrlBackendSSR } from "@/lib/api";
import type { ServicoAgendavel } from "@/lib/agenda/ClienteApiAgenda";

export const revalidate = 300;

async function buscarServicosAgendaSSR(): Promise<ServicoAgendavel[]> {
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 3500);
    const res = await fetch(obterUrlBackendSSR("/agendamentos/servicos"), {
      next: { revalidate: 300, tags: ["servicos"] },
      signal: controller.signal,
    });
    clearTimeout(timer);
    if (res.ok) {
      const json = await res.json();
      if (json?.sucesso && Array.isArray(json.dados)) {
        return json.dados;
      }
    }
  } catch {
    // Fallback automático no client component
  }
  return [];
}

export const metadata: Metadata = {
  title: "Agendar Reunião Estratégica Online (30 min)",
  description:
    "Escolha o serviço, consulte horários livres em tempo real no Google Agenda (Brasília) e receba seu link exclusivo do Google Meet instantaneamente.",
  alternates: {
    canonical: "https://intervia.net.br/agendamento",
  },
};

export default async function PaginaAgendamento() {
  const servicosSSR = await buscarServicosAgendaSSR();
  return (
    <>
      <Cabecalho />
      <main className="relative overflow-hidden pt-36 sm:pt-40 md:pt-44 pb-20">
        <div
          className="absolute inset-0 pointer-events-none -z-10"
          aria-hidden="true"
        >
          <div className="absolute top-1/4 left-1/2 -translate-x-1/2 w-[700px] h-[500px] bg-gradient-to-tr from-primary-600/20 via-purple-600/15 to-cyan-500/20 rounded-full blur-[140px]" />
        </div>

        <Conteiner>
          <section className="text-center max-w-3xl mx-auto mb-12">
            <div className="badge-holografico mb-4">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
              <span className="text-slate-700 dark:text-slate-200">
                Agenda Conectada • Google Calendar &amp; Google Meet
              </span>
            </div>

            <h1 className="text-3xl sm:text-4xl md:text-5xl font-heading font-extrabold text-slate-900 dark:text-white tracking-tight mb-4 leading-tight">
              Agende sua{" "}
              <span className="gradiente-aurora">reunião estratégica</span>
            </h1>

            <p className="text-sm sm:text-base text-slate-600 dark:text-slate-300 leading-relaxed">
              Selecione o serviço, escolha o melhor horário disponível em tempo real e receba automaticamente o link da sala no Google Meet.
            </p>
          </section>

          <Suspense
            fallback={
              <div className="max-w-5xl mx-auto h-64 rounded-3xl bg-slate-200/50 dark:bg-white/[0.04] animate-pulse" />
            }
          >
            <FluxoAgendamentoCliente servicosIniciais={servicosSSR} />
          </Suspense>
        </Conteiner>
      </main>
      <Rodape />
    </>
  );
}
