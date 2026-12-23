import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Intervia Fibra Óptica — A internet do seu jeito.",
    short_name: "Intervia",
    description:
      "Provedor de Internet Fibra Óptica (SCM) em Barra do Garças - MT. Planos residenciais, Link Dedicado e Internet Rural.",
    start_url: "/",
    display: "standalone",
    background_color: "#FFFFFF",
    theme_color: "#283583",
    lang: "pt-BR",
    icons: [
      { src: "/android-chrome-192x192.png", sizes: "192x192", type: "image/png" },
      { src: "/android-chrome-512x512.png", sizes: "512x512", type: "image/png" },
      { src: "/icone-maskable-512x512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
    shortcuts: [
      { name: "Verificar Cobertura CEP", url: "/cobertura" },
      { name: "SAC - Dúvidas e Reclamações", url: "/sac-duvidas-reclamacoes" },
      { name: "Teste de Velocidade", url: "/teste-de-velocidade" },
    ],
  };
}
