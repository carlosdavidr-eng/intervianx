import type { Metadata } from "next";
import Link from "next/link";
import { Cabecalho } from "@/componentes/cabecalho";
import { Rodape } from "@/componentes/rodape";
import { VerificadorCoberturaCep } from "@/componentes/cobertura/VerificadorCoberturaCep";
import { obterUrlBackendSSR } from "@/lib/api";

export const dynamic = "force-dynamic";

interface PlanoDetalhe {
  nome?: string;
  titulo?: string;
  slug?: string;
  descricaoCurta?: string;
  descricao?: string;
  precoReferencia?: string | number | null;
  categoriaBadge?: string | null;
}

async function buscarPlano(slug: string): Promise<PlanoDetalhe | null> {
  try {
    const res = await fetch(obterUrlBackendSSR(`/servicos/${encodeURIComponent(slug)}`), {
      cache: "no-store",
    });
    if (!res.ok) return null;
    const json = await res.json();
    return json?.dados || null;
  } catch {
    return null;
  }
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const plano = await buscarPlano(slug);
  const titulo = plano?.titulo || plano?.nome || "Plano Fibra Óptica Intervia";
  const descricao =
    plano?.descricaoCurta ||
    "Plano 100% Fibra Óptica Intervia em Barra do Garças - MT com instalação ágil e suporte técnico local.";
  return { title: titulo, description: descricao };
}

export default async function PaginaDetalhePlano({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const plano = await buscarPlano(slug);

  const titulo = plano?.titulo || plano?.nome || `Intervia Fibra — ${slug.replace(/-/g, " ")}`;
  const resumo =
    plano?.descricaoCurta ||
    "Conexão 100% Fibra Óptica FTTH em Barra do Garças - MT com alta estabilidade, Wi-Fi 6 e suporte local humanizado.";
  const descricao =
    plano?.descricao ||
    "Consulte a viabilidade pelo seu GPS ou CEP abaixo e fale com nossa equipe para ativar sua Fibra Óptica Intervia.";
  const badge = plano?.categoriaBadge || "Fibra Óptica Intervia";
  const precoNum = plano?.precoReferencia ? Number(plano.precoReferencia) : null;

  return (
    <div className="min-h-screen bg-white dark:bg-[#070B19] text-[#4A4A49] dark:text-slate-200 flex flex-col">
      <Cabecalho />
      <main className="flex-1">
        <section className="relative overflow-hidden bg-gradient-to-br from-[#13224A] via-[#283583] to-[#005B94] text-white py-16 px-4">
          <div aria-hidden="true" className="pointer-events-none absolute -top-24 right-10 h-80 w-80 rounded-full bg-[#88D1F5]/20 blur-3xl" />
          <div className="relative mx-auto max-w-5xl">
            <Link href="/servicos" className="inline-flex items-center gap-1.5 text-xs font-bold text-[#88D1F5] hover:text-white transition-colors">
              ← Voltar para todos os planos
            </Link>
            <div className="mt-4">
              <span className="inline-block rounded-full bg-white/10 border border-white/20 px-3.5 py-1 text-xs font-bold uppercase tracking-wider text-[#88D1F5]">
                {badge}
              </span>
            </div>
            <h1 className="mt-3 text-4xl sm:text-5xl font-bold text-white leading-tight">{titulo}</h1>
            <p className="mt-4 max-w-2xl text-base sm:text-lg text-white/90">{resumo}</p>

            {precoNum && !Number.isNaN(precoNum) && (
              <p className="mt-4 text-3xl sm:text-4xl font-bold text-white tabular-nums">
                R$ {precoNum.toFixed(2).replace(".", ",")}
                <span className="text-base font-normal text-[#88D1F5]">/mês</span>
              </p>
            )}

            <div className="mt-7 flex flex-wrap gap-3">
              <Link
                href={`/contato?plano=${encodeURIComponent(plano?.nome || slug)}`}
                className="rounded-full bg-[#E40521] hover:bg-[#c5041c] px-7 py-3.5 text-sm sm:text-base font-bold text-white shadow-lg transition-all"
              >
                Assine já
              </Link>
              <Link
                href="/cobertura"
                className="rounded-full border border-white/40 bg-white/10 hover:bg-white/20 px-7 py-3.5 text-sm sm:text-base font-semibold text-white transition-all"
              >
                Verificar Cobertura CEP / GPS
              </Link>
            </div>
          </div>
        </section>

        <section className="mx-auto max-w-5xl py-14 px-4 space-y-10">
          <div className="rounded-3xl border border-[#BDBCBC] dark:border-slate-800 bg-white dark:bg-[#0E152B] p-6 sm:p-8 shadow-sm">
            <h2 className="text-2xl font-bold text-[#283583] dark:text-white">Detalhes do Plano</h2>
            <p className="mt-3 text-base leading-relaxed text-[#4A4A49] dark:text-slate-300 whitespace-pre-line">
              {descricao}
            </p>
          </div>

          <div>
            <h2 className="text-2xl font-bold text-[#283583] dark:text-white mb-4">
              Consulte a disponibilidade no seu endereço
            </h2>
            <VerificadorCoberturaCep compacto />
          </div>
        </section>
      </main>
      <Rodape />
    </div>
  );
}
