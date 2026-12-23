import type { Metadata } from "next";
import { Cabecalho } from "@/componentes/cabecalho";
import { Rodape } from "@/componentes/rodape";
import { BannerPromocionalResponsivo, BannerPromocionalItem } from "@/componentes/home/BannerPromocionalResponsivo";
import { VerificadorCoberturaCep } from "@/componentes/cobertura/VerificadorCoberturaCep";
import { VitrinePlanosInterativa } from "@/componentes/home/VitrinePlanosInterativa";
import { BentoSolucoesIsp } from "@/componentes/home/BentoSolucoesIsp";
import { FaqInterativoHome } from "@/componentes/home/FaqInterativoHome";
import { SecaoInterviaVoceHome } from "@/componentes/intervia-voce/SecaoInterviaVoceHome";
import type { NoticiaEventoItem, SocialPostItem } from "@/componentes/intervia-voce/tipos";
import type { FaqRicoPublico } from "@/componentes/sac/SacPosVendaPublico";
import { PlanoPublico, CategoriaPublica } from "@/componentes/planos/VitrinePlanosCatalogo";
import { obterUrlBackendSSR } from "@/lib/api";

export const revalidate = 300;

export const metadata: Metadata = {
  title: "Intervia Fibra Óptica | A internet do seu jeito em Barra do Garças - MT",
  description:
    "Planos 100% Fibra Óptica residencial (com Wi-Fi 6G) e corporativo (Link Dedicado e IP Fixo) em Barra do Garças - MT. Verifique seu CEP!",
};

async function carregarBannersAtivos(): Promise<BannerPromocionalItem[]> {
  try {
    const res = await fetch(obterUrlBackendSSR("/banners-promocionais"), {
      next: { revalidate: 300 },
    });
    if (!res.ok) return [];
    const json = await res.json();
    return Array.isArray(json?.dados) ? json.dados : [];
  } catch {
    return [];
  }
}

async function carregarCatalogoPlanosHome(): Promise<{
  planos: PlanoPublico[];
  categorias: CategoriaPublica[];
}> {
  try {
    const [resPlanos, resCats] = await Promise.all([
      fetch(obterUrlBackendSSR("/planos-servicos"), { next: { revalidate: 300 } }),
      fetch(obterUrlBackendSSR("/planos-servicos/categorias"), { next: { revalidate: 300 } }),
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

async function carregarInterviaVoceHome(): Promise<{
  noticias: NoticiaEventoItem[];
  socialPosts: SocialPostItem[];
}> {
  try {
    const [rNot, rSoc] = await Promise.all([
      fetch(obterUrlBackendSSR("/intervia-e-voce/noticias?limit=6"), { next: { revalidate: 120 } }),
      fetch(obterUrlBackendSSR("/intervia-e-voce/social"), { next: { revalidate: 120 } }),
    ]);
    const jNot = rNot.ok ? await rNot.json() : null;
    const jSoc = rSoc.ok ? await rSoc.json() : null;
    return {
      noticias: Array.isArray(jNot?.dados?.itens) ? jNot.dados.itens : [],
      socialPosts: Array.isArray(jSoc?.dados) ? jSoc.dados : [],
    };
  } catch {
    return { noticias: [], socialPosts: [] };
  }
}

async function carregarFaqsSacHome(): Promise<FaqRicoPublico[]> {
  try {
    const res = await fetch(obterUrlBackendSSR("/sac/faq"), { next: { revalidate: 60 } });
    if (!res.ok) return [];
    const json = await res.json();
    return Array.isArray(json?.dados) ? json.dados : [];
  } catch {
    return [];
  }
}

export default async function HomePage() {
  const [bannersAtivos, catalogoPlanos, hubVoce, faqsSac] = await Promise.all([
    carregarBannersAtivos(),
    carregarCatalogoPlanosHome(),
    carregarInterviaVoceHome(),
    carregarFaqsSacHome(),
  ]);

  return (
    <div className="min-h-screen bg-white dark:bg-[#070B19] text-[#4A4A49] dark:text-slate-200 flex flex-col transition-colors duration-200">
      <Cabecalho />

      <main className="flex-1">
        {/* Dobra 1: Carrossel Full-Bleed Multi-Dispositivo (<picture>) com indicadores ○ ○ ● */}
        <BannerPromocionalResponsivo bannersIniciais={bannersAtivos} />

        {/* Dobra 2: Chamada de Ofertas + Verificador Instantâneo de Cobertura CEP */}
        <section aria-label="Ofertas e cobertura por CEP" className="mx-auto max-w-7xl px-4 sm:px-6 pt-6 pb-2">
          <h2 className="text-2xl sm:text-3xl font-bold text-[#283583] dark:text-white tracking-tight mb-5">
            As melhores ofertas de fibra óptica para sua casa e sua empresa
          </h2>
          <VerificadorCoberturaCep compacto />
        </section>

        {/* Dobra 3: Vitrine Comparativa Interativa alimentada 100% pelo Banco de Dados */}
        <VitrinePlanosInterativa
          planosIniciais={catalogoPlanos.planos}
          categoriasIniciais={catalogoPlanos.categorias}
        />

        {/* Dobra 4: Bento Grid Assimétrico de Autoatendimento & Soluções ISP */}
        <BentoSolucoesIsp />

        {/* Dobra 4.5: Hub Editorial & Social — "Intervia e Você" (Bento Notícias + Mural Vivo 4:5) */}
        <SecaoInterviaVoceHome
          noticias={hubVoce.noticias}
          socialPosts={hubVoce.socialPosts}
        />

        {/* Dobra 5: FAQ Dinâmico do SAC (100% sincronizado com /admin/faq-sac) */}
        <FaqInterativoHome faqsIniciais={faqsSac} />
      </main>

      <Rodape />
    </div>
  );
}
