import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import "./globals.css";
import {
  IlhasGlobaisSuperior,
  IlhasGlobaisInferior,
} from "../componentes/layout/IlhasGlobaisLazy";
import ModuloAcessibilidade from "../componentes/acessibilidade/ModuloAcessibilidade";
import MetaPixel from "../componentes/MetaPixel";
import { seoSchemaBuilder } from "@/nucleo/seo/SeoSchemaBuilder";

const mono = localFont({
  src: "./fonts/GeistMonoVF.woff",
  variable: "--font-mono",
  weight: "100 900",
  display: "swap",
});

export const viewport: Viewport = {
  themeColor: "#283583",
  width: "device-width",
  initialScale: 1,
  maximumScale: 5,
};

export const metadata: Metadata = {
  metadataBase: new URL("https://intervia.net.br"),
  title: {
    default: "Intervia Fibra Óptica | A internet do seu jeito em Barra do Garças - MT",
    template: "%s | Intervia Fibra Óptica",
  },
  description:
    "INTERVIA SOLUCOES DE INFORMATICA LTDA (CNPJ 10.388.952/0001-88): Provedor de Internet Fibra Óptica (SCM) em Barra do Garças - MT. Planos residenciais de alta velocidade, Link Dedicado Corporativo e Internet Rural.",
  keywords: [
    "Intervia",
    "Intervia Fibra Óptica",
    "Internet Fibra Barra do Garças",
    "Provedor de Internet Barra do Garças MT",
    "Internet 1 Giga Barra do Garças",
    "Link Dedicado Barra do Garças",
    "Internet Rural e Agronegócio",
    "Wi-Fi 6 Fibra Óptica",
  ],
  openGraph: {
    type: "website",
    locale: "pt_BR",
    url: "https://intervia.net.br",
    siteName: "Intervia Fibra Óptica",
    title: "Intervia Fibra Óptica — A internet do seu jeito.",
    description:
      "Planos 100% Fibra Óptica residencial (com Wi-Fi 6G) e corporativo (Link Dedicado e IP Fixo) em Barra do Garças - MT e região.",
    images: [
      {
        url: "/imagens/marca/intervia-slogan-colorida.svg",
        width: 1200,
        height: 630,
        alt: "Intervia Fibra Óptica — A internet do seu jeito.",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Intervia Fibra Óptica — A internet do seu jeito.",
    description:
      "Internet Fibra Óptica de ultra velocidade em Barra do Garças - MT. Verifique sua cobertura por CEP e contrate online.",
    images: ["/imagens/marca/intervia-slogan-colorida.svg"],
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-video-preview": -1,
      "max-image-preview": "large",
      "max-snippet": -1,
    },
  },
  manifest: "/site.webmanifest",
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "Intervia",
  },
  icons: {
    icon: [
      { url: "/favicon.svg", type: "image/svg+xml" },
      { url: "/favicon.ico", sizes: "any" },
      { url: "/favicon-32x32.png", sizes: "32x32", type: "image/png" },
      { url: "/android-chrome-192x192.png", sizes: "192x192", type: "image/png" },
      { url: "/android-chrome-512x512.png", sizes: "512x512", type: "image/png" },
    ],
    apple: [{ url: "/apple-touch-icon.png", sizes: "180x180", type: "image/png" }],
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="pt-BR"
      suppressHydrationWarning
      data-tema="light"
      className={`${mono.variable} light`}
    >
      <head>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify(seoSchemaBuilder.construirGrafoPrincipal()),
          }}
        />
        <script
          dangerouslySetInnerHTML={{
            __html: `(function(){try{var t=localStorage.getItem('intervia_tema_preferido');if(t==='dark'){document.documentElement.classList.add('dark');document.documentElement.classList.remove('light');document.documentElement.setAttribute('data-tema','dark');}else{document.documentElement.classList.remove('dark');document.documentElement.classList.add('light');document.documentElement.setAttribute('data-tema','light');}}catch(e){}})();`,
          }}
        />
        <script
          dangerouslySetInnerHTML={{
            __html: `(function(){function r(){if(window.__interviaWebMcpRegistered)return;if(typeof navigator==='undefined'||!navigator.modelContext||typeof navigator.modelContext.registerTool!=='function')return;try{window.__interviaWebMcpRegistered=true;navigator.modelContext.registerTool({name:'list_intervia_plans',description:'Lista os planos de internet Fibra Óptica residencial (B2C), empresarial/Link Dedicado (B2B) e Zona Rural da Intervia.',inputSchema:{type:'object',properties:{},additionalProperties:false},execute:async function(){var res=await fetch('/api/servicos');return await res.json();}});navigator.modelContext.registerTool({name:'check_fiber_coverage_cep',description:'Verifica viabilidade de cobertura Fibra Óptica Intervia em Barra do Garças - MT por CEP de 8 dígitos.',inputSchema:{type:'object',properties:{cep:{type:'string'}},required:['cep'],additionalProperties:false},execute:async function(args){var res=await fetch('/api/cobertura/consultar-cep?cep='+encodeURIComponent(args.cep||''));return await res.json();}});}catch(e){}}r();if(document.readyState==='loading'){document.addEventListener('DOMContentLoaded',r);}window.addEventListener('load',r);})();`,
          }}
        />
      </head>
      <body className="font-sans antialiased bg-white dark:bg-[#070B19] text-[#4A4A49] dark:text-slate-200 selection:bg-[#283583] selection:text-white transition-colors duration-200 overflow-x-clip">
        <nav aria-label="Links institucionais padrão" className="sr-only">
          <a href="/about">About</a>
          <a href="/contact">Contact</a>
          <a href="/privacy">Privacy Policy</a>
          <a href="/terms">Terms of Use</a>
        </nav>
        <form
          action="/cobertura"
          method="get"
          className="sr-only"
          {...({
            toolname: "check_coverage",
            tooldescription:
              "Verifica disponibilidade de internet Fibra Óptica Intervia por CEP em Barra do Garças - MT e região.",
          } as Record<string, string>)}
        >
          <input type="text" name="cep" aria-label="CEP para consulta de cobertura fibra" />
          <button type="submit">Verificar CEP</button>
        </form>
        <MetaPixel />
        <IlhasGlobaisSuperior />
        {children}
        <ModuloAcessibilidade />
        <IlhasGlobaisInferior />
      </body>
    </html>
  );
}
