import React from "react";
import { Metadata } from "next";
import { obterUrlBackendSSR } from "@/lib/api";
import { VisualizadorPolitica, DadosPolitica } from "@/componentes/ui/VisualizadorPolitica";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export const metadata: Metadata = {
  title: "Política de Segurança da Informação",
  description: "Diretrizes e salvaguardas técnicas para confidencialidade, integridade e disponibilidade das informações.",
  alternates: {
    canonical: "https://intervia.net.br/seguranca-da-informacao",
  },
};

async function obterPolitica(): Promise<DadosPolitica | null> {
  const url = obterUrlBackendSSR("/politicas/seguranca-informacao");
  try {
    const res = await fetch(url, { cache: "no-store" });
    if (res.ok) {
      const data = await res.json();
      return data.dados;
    }
  } catch (e) {
    console.error("Erro SSR seguranca-informacao:", e);
  }
  return null;
}

export default async function SegurancaInformacaoPage() {
  const politica = await obterPolitica();
  return (
    <VisualizadorPolitica
      politica={politica}
      slug="seguranca-informacao"
      categoriaRotulo="Segurança da Informação & Cibernética"
    />
  );
}
