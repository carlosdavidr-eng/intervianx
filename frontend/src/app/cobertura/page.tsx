import type { Metadata } from "next";
import Link from "next/link";
import { Cabecalho } from "@/componentes/cabecalho";
import { Rodape } from "@/componentes/rodape";
import { VerificadorCoberturaCep } from "@/componentes/cobertura/VerificadorCoberturaCep";
import { obterUrlBackendSSR } from "@/lib/api";

export const revalidate = 600;

export const metadata: Metadata = {
  title: "Cobertura Fibra Óptica por GPS, CEP e Bairro — Barra do Garças, Pontal e Aragarças",
  description:
    "Consulte a disponibilidade da Fibra Óptica Intervia usando sua localização geográfica ou CEP em Barra do Garças - MT, Pontal do Araguaia - MT, Aragarças - GO e Zona Rural.",
};

interface AreaCoberturaItem {
  id: number;
  cidade: string;
  uf: string;
  bairro: string;
  cepInicio: string;
  cepFim: string;
  statusViabilidade: string;
  velocidadeMaximaMbps: number;
  tecnologia: string;
}

async function listarBairros(): Promise<AreaCoberturaItem[]> {
  try {
    const res = await fetch(obterUrlBackendSSR("/cobertura/bairros"), { next: { revalidate: 600 } });
    if (!res.ok) return [];
    const json = await res.json();
    return Array.isArray(json?.dados) ? json.dados : [];
  } catch {
    return [];
  }
}

export default async function PaginaCobertura() {
  const bairros = await listarBairros();

  return (
    <div className="min-h-screen bg-white dark:bg-[#070B19] text-[#4A4A49] dark:text-slate-200 flex flex-col">
      <Cabecalho />
      <main className="flex-1">
        {/* Hero Intervia UI 2026 */}
        <section id="verificar-cobertura" className="scroll-mt-28 relative overflow-hidden bg-gradient-to-br from-[#13224A] via-[#283583] to-[#005B94] text-white py-16 px-4">
          <div aria-hidden="true" className="pointer-events-none absolute -top-24 right-10 h-80 w-80 rounded-full bg-[#88D1F5]/20 blur-3xl" />
          <div className="relative mx-auto max-w-7xl">
            <span className="inline-flex items-center gap-2 rounded-full bg-white/10 border border-white/20 px-4 py-1.5 text-xs font-bold uppercase tracking-wider text-[#88D1F5]">
              Viabilidade FTTH &amp; Via Rádio • Vale do Araguaia
            </span>
            <h1 className="mt-4 text-4xl sm:text-5xl font-bold text-white leading-tight">
              Verifique a cobertura da Fibra Óptica Intervia
            </h1>
            <p className="mt-4 max-w-3xl text-base sm:text-lg text-white/90 leading-relaxed">
              Use sua localização geográfica atual ou informe seu CEP para consultar instantaneamente a disponibilidade
              de planos de 400 Mega, 600 Mega, 1 Giga, Link Dedicado e Zona Rural em Barra do Garças - MT, Pontal do
              Araguaia - MT e Aragarças - GO.
            </p>
            <div className="mt-8">
              <VerificadorCoberturaCep />
            </div>
          </div>
        </section>

        <section className="mx-auto max-w-7xl py-16 px-4 sm:px-6">
          <div className="flex flex-wrap items-center justify-between gap-4 mb-8">
            <h2 className="text-2xl sm:text-3xl font-bold text-[#283583] dark:text-white">
              Bairros e Regiões Mapeadas
            </h2>
            <Link
              href="/contato"
              className="rounded-full bg-[#283583] hover:bg-[#1e2866] px-5 py-2 text-xs sm:text-sm font-bold text-white transition-colors"
            >
              Falar com consultor / Contratar →
            </Link>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {bairros.map((item) => (
              <div
                key={item.id}
                className="rounded-3xl border border-[#BDBCBC] dark:border-slate-800 bg-white dark:bg-[#0E152B] p-6 shadow-sm hover:shadow-md transition-all"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3 className="text-lg font-bold text-[#283583] dark:text-white">{item.bairro}</h3>
                    <p className="text-xs font-semibold text-[#0086CD] dark:text-[#88D1F5]">
                      {item.cidade} - {item.uf}
                    </p>
                  </div>
                  <span className="rounded-full bg-[#283583]/10 dark:bg-[#88D1F5]/15 px-3 py-1 text-xs font-bold text-[#283583] dark:text-[#88D1F5]">
                    {item.tecnologia}
                  </span>
                </div>
                <p className="mt-4 text-sm text-[#4A4A49] dark:text-slate-300">
                  Faixa CEP: <strong>{item.cepInicio}</strong> a <strong>{item.cepFim}</strong>
                </p>
                <p className="mt-1 text-sm text-[#4A4A49] dark:text-slate-300">
                  Velocidade máxima: <strong>{item.velocidadeMaximaMbps} Mega</strong>
                </p>
              </div>
            ))}
          </div>
        </section>
      </main>
      <Rodape />
    </div>
  );
}
