"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import Cabecalho from "@/componentes/cabecalho";
import Rodape from "@/componentes/rodape";

export default function PaginaIndiqueEGanhe() {
  const [nomeIndicador, setNomeIndicador] = useState("");
  const [copiado, setCopiado] = useState(false);

  const slugRef = useMemo(() => {
    const limpo = nomeIndicador
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/(^-|-$)/g, "");
    return limpo || "assinante";
  }, [nomeIndicador]);

  const linkIndicacao = `https://intervia.net.br/contato?ref=${slugRef}`;
  const linkWhatsappShare = `https://wa.me/?text=${encodeURIComponent(
    `Recomendo a Intervia Fibra Óptica! Internet rápida de verdade em Barra do Garças, Pontal do Araguaia, Aragarças e Zona Rural. Confira os planos pelo meu link: ${linkIndicacao}`
  )}`;

  return (
    <div className="min-h-screen bg-white dark:bg-[#070B19] text-[#4A4A49] dark:text-slate-200 flex flex-col">
      <Cabecalho />

      <main className="flex-1">
        <section className="relative overflow-hidden bg-gradient-to-br from-[#13224A] via-[#283583] to-[#005B94] text-white py-16 px-4">
          <div aria-hidden="true" className="pointer-events-none absolute -top-24 right-10 h-72 w-72 rounded-full bg-[#88D1F5]/20 blur-3xl" />
          <div className="relative mx-auto max-w-7xl text-center space-y-4">
            <span className="inline-flex items-center gap-2 rounded-full bg-white/10 border border-white/20 px-4 py-1.5 text-xs font-bold uppercase tracking-wider text-[#88D1F5]">
              Programa Oficial de Indicação • Intervia Fibra Óptica
            </span>
            <h1 className="text-4xl sm:text-5xl font-bold text-white leading-tight">
              Indique a Intervia para Amigos e Vizinhos
            </h1>
            <p className="text-base sm:text-lg text-white/90 max-w-2xl mx-auto">
              Conhece alguém em Barra do Garças, Pontal do Araguaia, Aragarças ou na Zona Rural que precisa de internet
              estável de verdade? Gere seu link exclusivo em segundos e compartilhe no WhatsApp.
            </p>
          </div>
        </section>

        <section className="mx-auto max-w-7xl px-4 sm:px-6 -mt-8 pb-16 relative z-10">
          <div className="rounded-3xl border border-[#BDBCBC] dark:border-slate-800 bg-white dark:bg-[#0E152B] p-6 sm:p-8 shadow-xl space-y-6">
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-[#283583] dark:text-[#88D1F5] mb-2">
                Seu nome ou nome da sua empresa
              </label>
              <input
                type="text"
                value={nomeIndicador}
                onChange={(e) => setNomeIndicador(e.target.value)}
                placeholder="Ex.: João Silva ou Fazenda Araguaia"
                className="w-full rounded-xl border border-[#BDBCBC] dark:border-slate-700 bg-white dark:bg-[#070B19] px-4 py-3 text-sm text-[#283583] dark:text-white focus:outline-none focus:border-[#283583]"
              />
            </div>

            <div className="space-y-2">
              <div className="text-xs font-bold uppercase tracking-wider text-[#0086CD] dark:text-[#88D1F5]">
                Seu Link Exclusivo de Indicação
              </div>
              <div className="p-4 rounded-2xl bg-[#F8FAFC] dark:bg-[#070B19] border border-[#BDBCBC]/70 dark:border-slate-700 font-mono text-xs sm:text-sm text-[#283583] dark:text-[#88D1F5] break-all">
                {linkIndicacao}
              </div>
            </div>

            <div className="flex flex-col sm:flex-row gap-3">
              <button
                type="button"
                onClick={async () => {
                  await navigator.clipboard.writeText(linkIndicacao);
                  setCopiado(true);
                  setTimeout(() => setCopiado(false), 2500);
                }}
                className="flex-1 rounded-full bg-[#E40521] hover:bg-[#c5041c] py-3.5 px-6 text-sm font-bold text-white shadow-md transition-colors"
              >
                {copiado ? "✓ Link Copiado!" : "Copiar Meu Link"}
              </button>
              <a
                href={linkWhatsappShare}
                target="_blank"
                rel="noopener noreferrer"
                className="flex-1 text-center rounded-full bg-[#283583] hover:bg-[#1e2866] py-3.5 px-6 text-sm font-bold text-white transition-colors"
              >
                Compartilhar no WhatsApp ↗
              </a>
            </div>

            <div className="pt-6 border-t border-[#BDBCBC]/60 dark:border-slate-800 grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
              <div className="rounded-2xl bg-[#F8FAFC] dark:bg-[#070B19] border border-[#BDBCBC]/60 dark:border-slate-800 p-4">
                <div className="font-bold text-[#283583] dark:text-[#88D1F5] mb-1">1. Compartilhe</div>
                <p className="text-[#4A4A49] dark:text-slate-300">
                  Envie seu link exclusivo para amigos, familiares ou produtores rurais da região.
                </p>
              </div>
              <div className="rounded-2xl bg-[#F8FAFC] dark:bg-[#070B19] border border-[#BDBCBC]/60 dark:border-slate-800 p-4">
                <div className="font-bold text-[#283583] dark:text-[#88D1F5] mb-1">2. Viabilidade Rápida</div>
                <p className="text-[#4A4A49] dark:text-slate-300">
                  Nossa equipe realiza o atendimento prioritário e instala a Fibra Óptica ou Ponto Via Rádio.
                </p>
              </div>
              <div className="rounded-2xl bg-[#F8FAFC] dark:bg-[#070B19] border border-[#BDBCBC]/60 dark:border-slate-800 p-4">
                <div className="font-bold text-[#283583] dark:text-[#88D1F5] mb-1">3. Benefícios Exclusivos</div>
                <p className="text-[#4A4A49] dark:text-slate-300">
                  Consulte as campanhas ativas de bonificação com nossa central pelo (66) 9 8413-0316.
                </p>
              </div>
            </div>
          </div>
        </section>
      </main>

      <Rodape />
    </div>
  );
}
