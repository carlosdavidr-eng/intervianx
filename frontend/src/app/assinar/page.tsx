import type { Metadata } from "next";
import { Cabecalho } from "@/componentes/cabecalho";
import { Rodape } from "@/componentes/rodape";
import { CatalogoAssinaturaCro } from "@/componentes/assinar/CatalogoAssinaturaCro";
import type { PlanoPublico, CategoriaPublica } from "@/componentes/planos/VitrinePlanosCatalogo";
import { obterUrlBackendSSR } from "@/lib/api";

export const revalidate = 120;

export const metadata: Metadata = {
  title: "Assinar Internet Fibra Óptica & Rural — Planos Oficiais Intervia",
  description:
    "Escolha e assine seu plano oficial Intervia: Fibra Ultra (600MB a 900MB com InterviaTV + HBO Max), Residencial & Pequenas Empresas com roteador em comodato e Wi-Fi 6G, Empresarial Grande Porte, Chácaras e Fazendas (Fibra e Rádio AirGrid).",
  alternates: {
    canonical: "https://intervia.net.br/assinar",
  },
};

async function carregarCatalogoAssinatura(): Promise<{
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

export default async function PaginaAssinar() {
  const { planos, categorias } = await carregarCatalogoAssinatura();

  return (
    <div className="min-h-screen bg-white dark:bg-[#070B19] text-[#4A4A49] dark:text-slate-200 flex flex-col">
      <Cabecalho />
      <main className="flex-1">
        <CatalogoAssinaturaCro
          planosIniciais={planos}
          categoriasIniciais={categorias}
        />
      </main>
      <Rodape />
    </div>
  );
}
