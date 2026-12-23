import type { Metadata } from "next";
import Link from "next/link";
import { Cabecalho } from "@/componentes/cabecalho";
import { Rodape } from "@/componentes/rodape";
import { VerificadorCoberturaCep } from "@/componentes/cobertura/VerificadorCoberturaCep";
import {
  VitrinePlanosCatalogo,
  PlanoPublico,
  CategoriaPublica,
} from "@/componentes/planos/VitrinePlanosCatalogo";
import { obterUrlBackendSSR } from "@/lib/api";

export const revalidate = 120;

export const metadata: Metadata = {
  title: "Planos de Internet Fibra Óptica, Ultra, Empresarial e Rural",
  description:
    "Conheça todos os planos oficiais da Intervia: Fibra Ultra com InterviaTV + HBO Max, Residencial/PME, Empresarial Grande Porte, Chácaras e Fazendas (Fibra e Rádio AirGrid).",
};

async function carregarCatalogoInicial(): Promise<{
  planos: PlanoPublico[];
  categorias: CategoriaPublica[];
}> {
  try {
    const [resPlanos, resCats] = await Promise.all([
      fetch(obterUrlBackendSSR("/planos-servicos"), { next: { revalidate: 120 } }),
      fetch(obterUrlBackendSSR("/planos-servicos/categorias"), { next: { revalidate: 120 } }),
    ]);

    const jsonPlanos = resPlanos.ok ? await resPlanos.json() : null;
    const jsonCats = resCats.ok ? await resCats.json() : null;

    return {
      planos: Array.isArray(jsonPlanos?.dados) ? jsonPlanos.dados : [],
      categorias: Array.isArray(jsonCats?.dados) ? jsonCats.dados : [],
    };
  } catch {
    return { planos: [], categorias: [] };
  }
}

export default async function PaginaServicos() {
  const { planos, categorias } = await carregarCatalogoInicial();

  return (
    <div className="min-h-screen bg-white dark:bg-[#070B19] text-[#4A4A49] dark:text-slate-200 flex flex-col">
      <Cabecalho />
      <main className="flex-1">
        {/* Hero Intervia UI 2026 */}
        <section className="relative overflow-hidden bg-gradient-to-br from-[#13224A] via-[#283583] to-[#005B94] text-white py-14 sm:py-18 px-4">
          <div aria-hidden="true" className="pointer-events-none absolute -top-24 right-10 h-80 w-80 rounded-full bg-[#88D1F5]/20 blur-3xl" />
          <div aria-hidden="true" className="pointer-events-none absolute -bottom-24 left-10 h-72 w-72 rounded-full bg-[#E40521]/20 blur-3xl" />

          <div className="relative mx-auto max-w-7xl">
            <span className="inline-flex items-center gap-2 rounded-full bg-white/10 border border-white/20 px-4 py-1.5 text-xs font-bold uppercase tracking-wider text-[#88D1F5]">
              Catálogo Oficial Intervia • Fibra Óptica &amp; Rádio
            </span>
            <h1 className="mt-4 text-3xl sm:text-5xl font-bold text-white leading-tight tracking-tight max-w-4xl">
              Planos de Internet — A internet do seu jeito.
            </h1>
            <p className="mt-4 max-w-2xl text-base sm:text-lg text-white/90 leading-relaxed">
              Planos Fibra Ultra com InterviaTV + HBO Max, Residenciais e Pequenas Empresas, Empresariais de Grande
              Porte, Chácaras e Fazendas (Fibra Óptica e Rádio AirGrid) em Barra do Garças - MT, Pontal do Araguaia -
              MT e Aragarças - GO.
            </p>
            <div className="mt-8 max-w-4xl">
              <VerificadorCoberturaCep compacto />
            </div>
          </div>
        </section>

        {/* Vitrine Completa 100% Alimentada pelo Banco de Dados */}
        <section id="catalogo-planos" className="scroll-mt-28 mx-auto max-w-7xl py-14 px-4 sm:px-6">
          <VitrinePlanosCatalogo
            planosIniciais={planos}
            categoriasIniciais={categorias}
            categoriaPadrao="todos"
          />

          {/* Banner Institucional Complementar */}
          <div className="mt-14 rounded-3xl bg-[#283583] text-white p-8 flex flex-col md:flex-row items-start md:items-center justify-between gap-6 shadow-lg">
            <div>
              <h2 className="text-2xl font-bold text-white">
                Precisa de um projeto sob medida para empresa ou propriedade rural?
              </h2>
              <p className="mt-1.5 text-sm text-[#88D1F5]">
                Fazemos instalação de pontos via rádio, montagem de torres de acesso e Link Dedicado Corporativo com equipe técnica local.
              </p>
            </div>
            <div className="flex flex-wrap gap-3 shrink-0">
              <Link
                href="/planos-empresas"
                className="rounded-full bg-white hover:bg-[#F8FAFC] px-6 py-3 text-sm font-bold text-[#283583] transition-colors"
              >
                Planos Empresas (B2B)
              </Link>
              <Link
                href="/zona-rural"
                className="rounded-full border border-white/40 bg-white/10 hover:bg-white/20 px-6 py-3 text-sm font-bold text-white transition-colors"
              >
                Zona Rural &amp; Agro
              </Link>
            </div>
          </div>
        </section>
      </main>
      <Rodape />
    </div>
  );
}
