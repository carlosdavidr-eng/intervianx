export type CategoriaNoticiaBlog =
  | "Barra do Garças"
  | "Mato Grosso"
  | "Inteligência Artificial"
  | "Engenharia & Software"
  | "Cibersegurança & Cloud"
  | "Mobile & Telecom"
  | "Inovação & Tech";

export interface ArtigoNoticiaBlog {
  id: string;
  slug: string;
  titulo: string;
  resumo: string;
  conteudoHtml: string;
  imagemUrl: string;
  imagensInternas?: string[];
  imagemRealVerificada: boolean;
  data: string;
  dataIso: string;
  tempoRelativo: string;
  categoria: CategoriaNoticiaBlog;
  fonte: string;
  linkOriginal: string;
  tempoLeitura: string;
  scoreEngajamento: number;
  badges: string[];
  destaque?: boolean;
}

export const IMAGEM_FALLBACK_PADRAO =
  "https://intervia.net.br/imagens/social/post-ia-2026-11-19.jpg";
