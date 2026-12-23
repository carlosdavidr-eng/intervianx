import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Contato & Diagnóstico Gratuito 360° em Barra do Garças - MT",
  description:
    "Fale com os engenheiros e especialistas da Intervia em Barra do Garças - MT ou por atendimento remoto em todo o Brasil. Solicite orçamento de software, site, tráfego pago ou CRM com IA.",
  alternates: {
    canonical: "https://intervia.net.br/contato",
  },
  openGraph: {
    title: "Fale Conosco | Intervia (Barra do Garças - MT & Brasil)",
    description:
      "Solicite um orçamento gratuito ou diagnóstico digital 360° para sua empresa.",
    url: "https://intervia.net.br/contato",
    type: "website",
  },
};

export default function ContatoLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
