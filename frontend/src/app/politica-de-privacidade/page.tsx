import React from "react";
import { Metadata } from "next";
import { obterUrlBackendSSR } from "@/lib/api";
import { VisualizadorPolitica, DadosPolitica } from "@/componentes/ui/VisualizadorPolitica";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export const metadata: Metadata = {
  title: "Política de Privacidade e Proteção de Dados (LGPD)",
  description: "Conheça nossas diretrizes de tratamento e proteção de dados pessoais em conformidade com a LGPD (Lei nº 13.709/2018).",
  alternates: {
    canonical: "https://intervia.net.br/politica-de-privacidade",
  },
};

async function obterPolitica(): Promise<DadosPolitica | null> {
  const url = obterUrlBackendSSR("/politicas/politica-privacidade");
  try {
    const res = await fetch(url, { cache: "no-store" });
    if (res.ok) {
      const data = await res.json();
      return data.dados;
    }
  } catch (e) {
    console.error("Erro SSR politica-privacidade:", e);
  }
  return null;
}

export default async function PoliticaPrivacidadePage() {
  const politica = await obterPolitica();
  return (
    <VisualizadorPolitica
      politica={politica}
      slug="politica-privacidade"
      categoriaRotulo="Conformidade LGPD (Lei nº 13.709/2018)"
    />
  );
}
