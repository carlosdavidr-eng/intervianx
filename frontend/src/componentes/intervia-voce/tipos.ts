export interface NoticiaEventoItem {
  id: number;
  titulo: string;
  slug: string;
  resumo: string;
  conteudo: string;
  categoria: "eventos" | "infraestrutura" | "comunidade" | "novidades" | "na_midia";
  statusEvento: "nenhum" | "proximo" | "ao_vivo" | "concluido";
  dataEvento: string | null;
  localEvento: string | null;
  imagemCapa: string;
  galeria: string[];
  videoPreviewUrl: string | null;
  midiaKitUrl: string | null;
  destaque: boolean;
  status: "rascunho" | "publicado";
  publicadoEm: string;
}

export interface SocialPostItem {
  id: number;
  plataforma: "instagram" | "youtube" | "facebook" | "x" | "linkedin";
  formato: "post_4_5" | "reel_9_16" | "carrossel";
  tituloCurto: string;
  legenda: string | null;
  imagemCapa: string;
  galeria: string[];
  videoLoopUrl: string | null;
  urlOriginal: string;
  destaqueFixado: boolean;
  ordem: number;
  ativo: boolean;
  publicadoEm: string;
}

export interface MidiaKitItem {
  id: number;
  titulo: string;
  descricao: string | null;
  tipo: "logo" | "fotos" | "release";
  arquivoUrl: string;
  ativo: boolean;
  ordem: number;
}

export const CATEGORIAS_LABELS: Record<string, string> = {
  eventos: "Eventos & Feiras",
  infraestrutura: "Infraestrutura & Fibra",
  comunidade: "Ações Sociais",
  novidades: "Novidades",
  na_midia: "Na Mídia",
};

export const PLATAFORMAS_META: Record<
  string,
  { nome: string; corBg: string; corTexto: string }
> = {
  instagram: { nome: "Instagram", corBg: "bg-gradient-to-r from-pink-600 to-purple-600", corTexto: "text-white" },
  youtube: { nome: "YouTube", corBg: "bg-[#E40521]", corTexto: "text-white" },
  facebook: { nome: "Facebook", corBg: "bg-[#1877F2]", corTexto: "text-white" },
  x: { nome: "X", corBg: "bg-slate-900", corTexto: "text-white" },
  linkedin: { nome: "LinkedIn", corBg: "bg-[#0A66C2]", corTexto: "text-white" },
};

export function resolverUrlMidia(caminho: string | null | undefined, urlApi: string): string {
  if (!caminho) return "/assets/images/institucional/banner-quem-somos-intervia.webp";
  if (caminho.startsWith("http://") || caminho.startsWith("https://")) return caminho;
  if (caminho.startsWith("/uploads/noticias/") || caminho.startsWith("/uploads/social/") || caminho.startsWith("/uploads/midia-kit/")) {
    // Se for o arquivo estático do seed em frontend/public/uploads/midia-kit/release-intervia-2026.txt, serve direto do frontend
    if (caminho === "/uploads/midia-kit/release-intervia-2026.txt") return caminho;
    return `${urlApi.replace(/\/api\/?$/, "")}${caminho}`;
  }
  return caminho;
}

export function formatarDataCurta(iso?: string | null): string {
  if (!iso) return "";
  try {
    return new Date(iso).toLocaleDateString("pt-BR", {
      timeZone: "America/Sao_Paulo",
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
  } catch {
    return "";
  }
}

export function resolverEmbedYoutubeSeguro(url?: string | null): string | null {
  if (!url) return null;
  const m = url.match(/(?:v=|youtu\.be\/|shorts\/|embed\/)([a-zA-Z0-9_-]{11})/);
  return m ? `https://www.youtube-nocookie.com/embed/${m[1]}?autoplay=1&mute=1` : null;
}
