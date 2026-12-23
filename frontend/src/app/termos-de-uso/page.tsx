import React from "react";
import { Metadata } from "next";
import { obterUrlBackendSSR } from "@/lib/api";
import { VisualizadorPolitica, DadosPolitica } from "@/componentes/ui/VisualizadorPolitica";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export const metadata: Metadata = {
  title: "Termos e Condições de Uso",
  description: "Condições e diretrizes para utilização de nossas plataformas, serviços e softwares.",
  alternates: {
    canonical: "https://intervia.net.br/termos-de-uso",
  },
};

async function obterPolitica(): Promise<DadosPolitica | null> {
  const url = obterUrlBackendSSR("/politicas/termos-uso");
  try {
    const res = await fetch(url, { cache: "no-store" });
    if (res.ok) {
      const data = await res.json();
      return data.dados;
    }
  } catch (e) {
    console.error("Erro SSR termos-uso:", e);
  }
  return null;
}

export default async function TermosDeUsoPage() {
  const politica = await obterPolitica();
  return (
    <VisualizadorPolitica
      politica={politica}
      slug="termos-uso"
      categoriaRotulo="Termos Institucionais & Contratuais"
    />
  );
}
