import type { Metadata } from "next";
import { Cabecalho } from "@/componentes/cabecalho";
import { Rodape } from "@/componentes/rodape";
import { SacPosVendaPublico, FaqRicoPublico } from "@/componentes/sac/SacPosVendaPublico";
import { obterUrlBackendSSR } from "@/lib/api";

export const revalidate = 60;

export const metadata: Metadata = {
  title: "SAC - Dúvidas, Reclamações, Elogios e Sugestões | Intervia",
  description:
    "Acesse o portal oficial do SAC (sac.intervia.net.br/sac) para 2ª via de faturas, PIX e Auto Desbloqueio, ou registre sua manifestação no Pós-Venda / Ouvidoria com SLA de 24 horas úteis e consulte nosso FAQ completo.",
  alternates: {
    canonical: "https://intervia.net.br/sac-duvidas-reclamacoes",
  },
};

async function carregarFaqsRicos(): Promise<FaqRicoPublico[]> {
  try {
    const res = await fetch(obterUrlBackendSSR("/sac/faq"), { next: { revalidate: 60 } });
    if (!res.ok) return [];
    const json = await res.json();
    return Array.isArray(json?.dados) ? json.dados : [];
  } catch {
    return [];
  }
}

export default async function PaginaSacDuvidasReclamacoes() {
  const faqs = await carregarFaqsRicos();

  return (
    <div className="min-h-screen bg-white dark:bg-[#070B19] text-[#4A4A49] dark:text-slate-200 flex flex-col">
      <Cabecalho />
      <main className="flex-1">
        <SacPosVendaPublico faqsIniciais={faqs} />
      </main>
      <Rodape />
    </div>
  );
}
