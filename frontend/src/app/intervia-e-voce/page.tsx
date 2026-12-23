import type { Metadata } from "next";
import { Cabecalho } from "@/componentes/cabecalho";
import { Rodape } from "@/componentes/rodape";
import { HubInterviaVoce } from "@/componentes/intervia-voce/HubInterviaVoce";
import type {
  MidiaKitItem,
  NoticiaEventoItem,
  SocialPostItem,
} from "@/componentes/intervia-voce/tipos";
import { obterUrlBackendSSR } from "@/lib/api";

export const revalidate = 60;

export const metadata: Metadata = {
  title: "Intervia e Você — Eventos, Novidades, Expansão Fibra & Redes Sociais",
  description:
    "Hub Editorial e Social da Intervia em Barra do Garças - MT e Vale do Araguaia: acompanhe nossos eventos, expansão de Fibra Óptica, novidades, mural social e central de imprensa.",
  alternates: {
    canonical: "https://intervia.net.br/intervia-e-voce",
  },
};

async function carregarDadosHub(): Promise<{
  noticias: NoticiaEventoItem[];
  socialPosts: SocialPostItem[];
  midiaKit: MidiaKitItem[];
}> {
  try {
    const [rNot, rSoc, rKit] = await Promise.all([
      fetch(obterUrlBackendSSR("/intervia-e-voce/noticias?limit=30"), { next: { revalidate: 60 } }),
      fetch(obterUrlBackendSSR("/intervia-e-voce/social"), { next: { revalidate: 60 } }),
      fetch(obterUrlBackendSSR("/intervia-e-voce/midia-kit"), { next: { revalidate: 60 } }),
    ]);
    const jNot = rNot.ok ? await rNot.json() : null;
    const jSoc = rSoc.ok ? await rSoc.json() : null;
    const jKit = rKit.ok ? await rKit.json() : null;
    return {
      noticias: Array.isArray(jNot?.dados?.itens) ? jNot.dados.itens : [],
      socialPosts: Array.isArray(jSoc?.dados) ? jSoc.dados : [],
      midiaKit: Array.isArray(jKit?.dados) ? jKit.dados : [],
    };
  } catch {
    return { noticias: [], socialPosts: [], midiaKit: [] };
  }
}

export default async function PaginaInterviaEVoce() {
  const { noticias, socialPosts, midiaKit } = await carregarDadosHub();

  return (
    <div className="min-h-screen bg-white dark:bg-[#070B19] text-[#4A4A49] dark:text-slate-200 flex flex-col">
      <Cabecalho />
      <main className="flex-1">
        <HubInterviaVoce noticias={noticias} socialPosts={socialPosts} midiaKit={midiaKit} />
      </main>
      <Rodape />
    </div>
  );
}
