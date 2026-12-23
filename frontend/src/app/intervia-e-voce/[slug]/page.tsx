import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Cabecalho } from "@/componentes/cabecalho";
import { Rodape } from "@/componentes/rodape";
import { GaleriaNoticiaLightbox } from "@/componentes/intervia-voce/GaleriaNoticiaLightbox";
import { SeloStatusEvento } from "@/componentes/intervia-voce/SecaoInterviaVoceHome";
import {
  CATEGORIAS_LABELS,
  NoticiaEventoItem,
  formatarDataCurta,
} from "@/componentes/intervia-voce/tipos";
import { obterUrlBackendSSR } from "@/lib/api";
import { sanitizarHtmlEditorial } from "@/lib/html-seguro";

export const revalidate = 60;

async function carregarMateria(slug: string): Promise<{
  noticia: NoticiaEventoItem;
  relacionadas: NoticiaEventoItem[];
} | null> {
  try {
    const res = await fetch(obterUrlBackendSSR(`/intervia-e-voce/noticias/${encodeURIComponent(slug)}`), {
      next: { revalidate: 60 },
    });
    if (!res.ok) return null;
    const json = await res.json();
    if (!json?.sucesso || !json?.dados?.noticia) return null;
    return json.dados;
  } catch {
    return null;
  }
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const dados = await carregarMateria(slug);
  if (!dados) {
    return { title: "Matéria não encontrada | Intervia e Você" };
  }
  const { noticia } = dados;
  const imagemAbsoluta = noticia.imagemCapa.startsWith("http")
    ? noticia.imagemCapa
    : `https://intervia.net.br${noticia.imagemCapa}`;

  return {
    title: `${noticia.titulo} | Intervia e Você`,
    description: noticia.resumo,
    openGraph: {
      title: noticia.titulo,
      description: noticia.resumo,
      type: "article",
      url: `https://intervia.net.br/intervia-e-voce/${noticia.slug}`,
      publishedTime: noticia.publicadoEm,
      images: [
        {
          url: imagemAbsoluta,
          width: 1200,
          height: 630,
          alt: noticia.titulo,
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title: noticia.titulo,
      description: noticia.resumo,
      images: [imagemAbsoluta],
    },
  };
}

export default async function PaginaDetalheInterviaVoce({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const dados = await carregarMateria(slug);
  if (!dados) notFound();

  const { noticia, relacionadas } = dados;

  return (
    <div className="min-h-screen bg-white dark:bg-[#070B19] text-[#4A4A49] dark:text-slate-200 flex flex-col">
      <Cabecalho />
      <main className="flex-1">
        <article className="mx-auto max-w-7xl px-4 sm:px-6 py-12 sm:py-16 space-y-8">
          <div className="space-y-4">
            <Link
              href="/intervia-e-voce"
              className="inline-flex items-center gap-1.5 text-xs font-bold text-[#0086CD] dark:text-[#88D1F5] hover:underline"
            >
              ← Voltar para Intervia e Você
            </Link>

            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-full bg-[#283583]/10 dark:bg-[#88D1F5]/15 px-3 py-1 text-xs font-bold text-[#283583] dark:text-[#88D1F5]">
                {CATEGORIAS_LABELS[noticia.categoria] || noticia.categoria}
              </span>
              <SeloStatusEvento statusEvento={noticia.statusEvento} dataEvento={noticia.dataEvento} />
            </div>

            <h1 className="text-3xl sm:text-5xl font-bold text-[#283583] dark:text-white leading-tight tracking-tight">
              {noticia.titulo}
            </h1>

            <p className="text-base sm:text-lg text-[#4A4A49] dark:text-slate-300 leading-relaxed">
              {noticia.resumo}
            </p>

            <div className="flex flex-wrap items-center gap-4 text-xs font-semibold text-slate-500 pt-2 border-t border-slate-200 dark:border-slate-800">
              <span>Publicado em {formatarDataCurta(noticia.publicadoEm)}</span>
              {noticia.localEvento && <span>📍 {noticia.localEvento}</span>}
              {noticia.dataEvento && <span>📅 Evento: {formatarDataCurta(noticia.dataEvento)}</span>}
            </div>
          </div>

          {/* Imagem de Capa */}
          <div className="rounded-3xl overflow-hidden border border-slate-200 dark:border-slate-800 shadow-lg aspect-video bg-slate-100">
            <img
              src={noticia.imagemCapa}
              alt={noticia.titulo}
              className="w-full h-full object-cover"
            />
          </div>

          {/* Conteúdo Editorial Limpo e Seguro (TinyMCE sanitizado — Zero XSS) */}
          <div
            className="space-y-4 text-base sm:text-lg text-[#4A4A49] dark:text-slate-300 leading-relaxed [&_h2]:text-2xl [&_h2]:font-bold [&_h2]:text-[#283583] dark:[&_h2]:text-white [&_h3]:text-xl [&_h3]:font-bold [&_h3]:text-[#283583] dark:[&_h3]:text-white [&_ul]:list-disc [&_ul]:pl-6 [&_ol]:list-decimal [&_ol]:pl-6 [&_a]:text-[#0086CD] [&_a]:underline [&_strong]:font-bold"
            dangerouslySetInnerHTML={{ __html: sanitizarHtmlEditorial(noticia.conteudo) }}
          />

          {/* Botão Mídia Kit se houver */}
          {noticia.midiaKitUrl && (
            <div className="rounded-3xl bg-[#F8FAFC] dark:bg-[#0E152B] border border-slate-200 dark:border-slate-800 p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <div className="text-xs font-bold uppercase tracking-wider text-[#0086CD]">
                  Material para Imprensa &amp; Parceiros
                </div>
                <div className="mt-1 font-bold text-[#283583] dark:text-white">
                  Baixe o Release / Mídia Kit oficial desta pauta
                </div>
              </div>
              <a
                href={noticia.midiaKitUrl}
                target="_blank"
                rel="noopener noreferrer"
                download
                className="rounded-full bg-[#283583] hover:bg-[#1e2866] px-6 py-3 text-xs font-bold text-white text-center"
              >
                Baixar Mídia Kit ↓
              </a>
            </div>
          )}

          {/* Galeria de Fotos com Lightbox */}
          {noticia.galeria && noticia.galeria.length > 0 && (
            <GaleriaNoticiaLightbox fotos={noticia.galeria} titulo={noticia.titulo} />
          )}

          {/* Notícias Relacionadas */}
          {relacionadas.length > 0 && (
            <div className="pt-10 border-t border-slate-200 dark:border-slate-800 space-y-5">
              <h2 className="text-2xl font-bold text-[#283583] dark:text-white">
                Continue lendo em Intervia e Você
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                {relacionadas.map((rel) => (
                  <Link
                    key={rel.id}
                    href={`/intervia-e-voce/${rel.slug}`}
                    className="group rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0E152B] overflow-hidden shadow-sm hover:shadow-md transition-all"
                  >
                    <div className="aspect-video overflow-hidden bg-slate-100">
                      <img
                        src={rel.imagemCapa}
                        alt={rel.titulo}
                        loading="lazy"
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                      />
                    </div>
                    <div className="p-4 space-y-1.5">
                      <span className="text-[10px] font-bold uppercase text-[#0086CD]">
                        {CATEGORIAS_LABELS[rel.categoria] || rel.categoria}
                      </span>
                      <h3 className="text-sm font-bold text-[#283583] dark:text-white line-clamp-2 group-hover:text-[#0086CD]">
                        {rel.titulo}
                      </h3>
                    </div>
                  </Link>
                ))}
              </div>
            </div>
          )}
        </article>
      </main>
      <Rodape />
    </div>
  );
}
