import React from "react";
import { Metadata } from "next";
import { obterUrlBackendSSR } from "@/lib/api";
import { VisualizadorPolitica, DadosPolitica } from "@/componentes/ui/VisualizadorPolitica";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export const metadata: Metadata = {
  title: "Política de Cookies e Rastreamento",
  description: "Entenda como usamos cookies e tecnologias similares para personalizar e aprimorar sua experiência.",
  alternates: {
    canonical: "https://intervia.net.br/politica-de-cookies",
  },
};

async function obterPolitica(): Promise<DadosPolitica | null> {
  const url = obterUrlBackendSSR("/politicas/politica-cookies");
  try {
    const res = await fetch(url, { cache: "no-store" });
    if (res.ok) {
      const data = await res.json();
      return data.dados;
    }
  } catch (e) {
    console.error("Erro SSR politica-cookies:", e);
  }
  return null;
}

export default async function PoliticaCookiesPage() {
  const politica = await obterPolitica();
  return (
    <VisualizadorPolitica
      politica={politica}
      slug="politica-cookies"
      categoriaRotulo="Privacidade & Gestão de Cookies"
    />
  );
}
