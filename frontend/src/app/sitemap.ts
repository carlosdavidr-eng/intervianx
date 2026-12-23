import type { MetadataRoute } from "next";
import { obterUrlBackendSSR } from "@/lib/api";

export const dynamic = "force-dynamic";
export const revalidate = 3600;

interface ItemSlug {
  slug?: string;
  atualizadoEm?: string;
  criadoEm?: string;
}

async function buscarSlugs(caminho: string): Promise<ItemSlug[]> {
  try {
    const res = await fetch(obterUrlBackendSSR(caminho), {
      next: { revalidate: 3600 },
    });
    if (!res.ok) return [];
    const json = await res.json();
    if (Array.isArray(json?.dados)) return json.dados;
    if (Array.isArray(json?.dados?.itens)) return json.dados.itens;
    return [];
  } catch {
    return [];
  }
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const baseUrl = "https://intervia.net.br";
  const agora = new Date();

  const rotasEstaticas: MetadataRoute.Sitemap = [
    { url: `${baseUrl}/`, lastModified: agora, changeFrequency: "daily", priority: 1.0 },
    { url: `${baseUrl}/assinar`, lastModified: agora, changeFrequency: "daily", priority: 1.0 },
    { url: `${baseUrl}/intervia-e-voce`, lastModified: agora, changeFrequency: "daily", priority: 0.95 },
    { url: `${baseUrl}/cobertura`, lastModified: agora, changeFrequency: "weekly", priority: 0.98 },
    { url: `${baseUrl}/servicos`, lastModified: agora, changeFrequency: "weekly", priority: 0.95 },
    { url: `${baseUrl}/planos-empresas`, lastModified: agora, changeFrequency: "weekly", priority: 0.95 },
    { url: `${baseUrl}/zona-rural`, lastModified: agora, changeFrequency: "weekly", priority: 0.95 },
    { url: `${baseUrl}/teste-de-velocidade`, lastModified: agora, changeFrequency: "weekly", priority: 0.9 },
    { url: `${baseUrl}/sac-duvidas-reclamacoes`, lastModified: agora, changeFrequency: "weekly", priority: 0.9 },
    { url: `${baseUrl}/status`, lastModified: agora, changeFrequency: "hourly", priority: 0.85 },
    { url: `${baseUrl}/indique`, lastModified: agora, changeFrequency: "monthly", priority: 0.8 },
    { url: `${baseUrl}/contato`, lastModified: agora, changeFrequency: "monthly", priority: 0.9 },
    { url: `${baseUrl}/quem-somos`, lastModified: agora, changeFrequency: "monthly", priority: 0.8 },
    { url: `${baseUrl}/scm-anatel`, lastModified: agora, changeFrequency: "monthly", priority: 0.85 },
    { url: `${baseUrl}/direitos-do-titular`, lastModified: agora, changeFrequency: "monthly", priority: 0.6 },
    { url: `${baseUrl}/politica-de-privacidade`, lastModified: agora, changeFrequency: "monthly", priority: 0.5 },
    { url: `${baseUrl}/termos-de-uso`, lastModified: agora, changeFrequency: "monthly", priority: 0.5 },
    { url: `${baseUrl}/politica-de-cookies`, lastModified: agora, changeFrequency: "monthly", priority: 0.5 },
    { url: `${baseUrl}/seguranca-da-informacao`, lastModified: agora, changeFrequency: "monthly", priority: 0.5 },
  ];

  const [servicos, landingPages] = await Promise.all([
    buscarSlugs("/servicos"),
    buscarSlugs("/landing-pages"),
  ]);

  const rotasServicos: MetadataRoute.Sitemap = servicos
    .filter((s) => s.slug)
    .map((s) => ({
      url: `${baseUrl}/servicos/${s.slug}`,
      lastModified: s.atualizadoEm ? new Date(s.atualizadoEm) : agora,
      changeFrequency: "weekly",
      priority: 0.85,
    }));

  const rotasLandingPages: MetadataRoute.Sitemap = landingPages
    .filter((lp) => lp.slug)
    .map((lp) => ({
      url: `${baseUrl}/lp/${lp.slug}`,
      lastModified: lp.atualizadoEm ? new Date(lp.atualizadoEm) : agora,
      changeFrequency: "weekly",
      priority: 0.9,
    }));

  return [...rotasEstaticas, ...rotasServicos, ...rotasLandingPages];
}
