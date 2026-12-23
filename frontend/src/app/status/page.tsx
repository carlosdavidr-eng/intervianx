"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import Cabecalho from "@/componentes/cabecalho";
import Rodape from "@/componentes/rodape";
import { obterUrlApi } from "@/lib/api";

export default function PaginaStatusPublico() {
  const [online, setOnline] = useState<boolean | null>(null);
  const [latenciaMs, setLatenciaMs] = useState<number | null>(null);
  const [horaBrasilia, setHoraBrasilia] = useState<string>("");

  useEffect(() => {
    const verificar = async () => {
      const inicio = Date.now();
      try {
        const res = await fetch(`${obterUrlApi()}/saude`, { cache: "no-store" });
        const json = await res.json();
        setLatenciaMs(Date.now() - inicio);
        setOnline(Boolean(res.ok && json?.sucesso));
        setHoraBrasilia(json?.dados?.horarioOficialBrasilia || "");
      } catch {
        setOnline(false);
      }
    };
    verificar();
  }, []);

  const servicosMonitorados = [
    { nome: "Backbone Fibra Óptica FTTH (Barra do Garças / Pontal / Aragarças)", status: online === false ? "Em verificação" : "Operacional" },
    { nome: "Enlaces Zona Rural (Via Rádio & Torres de Acesso)", status: online === false ? "Em verificação" : "Operacional" },
    { nome: "Portal Web, SAC - Dúvidas e Reclamações & API de Faturas", status: online === false ? "Instável" : "Operacional" },
    { nome: "Servidor de Diagnóstico & Teste de Velocidade", status: online === false ? "Em verificação" : "Operacional" },
  ];

  return (
    <div className="min-h-screen bg-white dark:bg-[#070B19] text-[#4A4A49] dark:text-slate-200 flex flex-col">
      <Cabecalho />
      <main className="flex-1">
        <section className="relative overflow-hidden bg-gradient-to-br from-[#13224A] via-[#283583] to-[#005B94] text-white py-16 px-4">
          <div aria-hidden="true" className="pointer-events-none absolute -top-24 right-10 h-72 w-72 rounded-full bg-[#88D1F5]/20 blur-3xl" />
          <div className="relative mx-auto max-w-7xl text-center space-y-4">
            <span className="inline-flex items-center gap-2 rounded-full bg-white/10 border border-white/20 px-4 py-1.5 text-xs font-bold uppercase tracking-wider text-[#88D1F5]">
              <span className={`h-2 w-2 rounded-full ${online === false ? "bg-[#E40521]" : "bg-emerald-400 animate-pulse"}`} />
              Monitoramento em Tempo Real • Intervia
            </span>
            <h1 className="text-4xl sm:text-5xl font-bold text-white leading-tight">
              {online === null
                ? "Verificando disponibilidade..."
                : online
                ? "Todos os sistemas operacionais"
                : "Instabilidade temporária detectada"}
            </h1>
            <p className="text-base sm:text-lg text-white/90 max-w-2xl mx-auto">
              {online
                ? `Backbone óptico, Portal Web e SAC - Dúvidas e Reclamações respondendo normalmente${latenciaMs ? ` (${latenciaMs} ms)` : ""}.`
                : "Nossa equipe de engenharia em Barra do Garças - MT já está verificando."}
            </p>
            {horaBrasilia && (
              <p className="text-xs font-mono text-[#88D1F5]">
                Última verificação (Horário Oficial de Brasília): {horaBrasilia}
              </p>
            )}
          </div>
        </section>

        <section className="mx-auto max-w-7xl py-14 px-4 sm:px-6 space-y-6">
          <div className="rounded-3xl border border-[#BDBCBC] dark:border-slate-800 bg-white dark:bg-[#0E152B] divide-y divide-[#BDBCBC]/50 dark:divide-slate-800 overflow-hidden shadow-sm">
            {servicosMonitorados.map((srv) => (
              <div key={srv.nome} className="p-5 flex flex-wrap items-center justify-between gap-3">
                <span className="text-sm sm:text-base font-semibold text-[#283583] dark:text-white">{srv.nome}</span>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-100 dark:bg-emerald-500/20 px-3 py-1 text-xs font-bold text-emerald-800 dark:text-emerald-300">
                  ● {srv.status}
                </span>
              </div>
            ))}
          </div>

          <div className="flex flex-wrap items-center justify-center gap-4 pt-4">
            <Link
              href="/teste-de-velocidade"
              className="rounded-full bg-[#E40521] hover:bg-[#c5041c] px-7 py-3 text-sm font-bold text-white shadow-sm transition-colors"
            >
              Fazer Teste de Velocidade
            </Link>
            <Link
              href="/sac-duvidas-reclamacoes"
              className="rounded-full bg-[#283583] hover:bg-[#1e2866] px-7 py-3 text-sm font-bold text-white transition-colors"
            >
              Abrir Chamado de Reparo
            </Link>
          </div>
        </section>
      </main>
      <Rodape />
    </div>
  );
}
