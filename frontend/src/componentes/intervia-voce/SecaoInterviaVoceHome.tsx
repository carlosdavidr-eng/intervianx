"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { obterUrlApi } from "@/lib/api";
import {
  CATEGORIAS_LABELS,
  NoticiaEventoItem,
  PLATAFORMAS_META,
  SocialPostItem,
  formatarDataCurta,
  resolverEmbedYoutubeSeguro,
  resolverUrlMidia,
} from "./tipos";

interface SecaoInterviaVoceHomeProps {
  noticias: NoticiaEventoItem[];
  socialPosts: SocialPostItem[];
}

export function SeloStatusEvento({
  statusEvento,
  dataEvento,
}: {
  statusEvento: NoticiaEventoItem["statusEvento"];
  dataEvento?: string | null;
}) {
  if (statusEvento === "ao_vivo") {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full bg-[#E40521] text-white px-3 py-1 text-[11px] font-bold uppercase tracking-wider shadow-md">
        <span className="h-2 w-2 rounded-full bg-white animate-ping" />
        Acontecendo Agora
      </span>
    );
  }
  if (statusEvento === "proximo") {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full bg-[#0086CD] text-white px-3 py-1 text-[11px] font-bold uppercase tracking-wider shadow-sm">
        Próximo Evento{dataEvento ? ` • ${formatarDataCurta(dataEvento)}` : ""}
      </span>
    );
  }
  if (statusEvento === "concluido") {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-600/90 text-white px-3 py-1 text-[11px] font-bold uppercase tracking-wider">
        ✓ Cobertura Concluída
      </span>
    );
  }
  return null;
}

export function ModalSocialLightbox({
  post,
  onFechar,
}: {
  post: SocialPostItem | null;
  onFechar: () => void;
}) {
  const urlApi = useMemo(() => obterUrlApi(), []);
  const [slideIdx, setSlideIdx] = useState(0);

  useEffect(() => {
    setSlideIdx(0);
  }, [post?.id]);

  useEffect(() => {
    if (!post) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onFechar();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [post, onFechar]);

  if (!post) return null;

  const imagens =
    post.galeria && post.galeria.length > 0
      ? post.galeria
      : [post.imagemCapa];
  const imgAtual = resolverUrlMidia(imagens[slideIdx] || post.imagemCapa, urlApi);
  const metaPlat = PLATAFORMAS_META[post.plataforma] || PLATAFORMAS_META.instagram;
  const ytEmbed = resolverEmbedYoutubeSeguro(post.videoLoopUrl);
  const isMp4 = Boolean(post.videoLoopUrl && /\.mp4(\?|$)/i.test(post.videoLoopUrl));

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={post.tituloCurto}
      onClick={onFechar}
      className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="relative w-full max-w-4xl rounded-3xl bg-white dark:bg-[#0E152B] overflow-hidden shadow-2xl grid grid-cols-1 md:grid-cols-12 max-h-[90vh]"
      >
        <button
          type="button"
          onClick={onFechar}
          aria-label="Fechar visualização"
          className="absolute top-3 right-3 z-20 h-9 w-9 rounded-full bg-black/70 hover:bg-black text-white font-bold flex items-center justify-center"
        >
          ✕
        </button>

        {/* Mídia 4:5 / 9:16 */}
        <div className="md:col-span-7 relative bg-black flex items-center justify-center min-h-[300px] max-h-[65vh] md:max-h-[85vh]">
          {ytEmbed ? (
            <iframe
              src={ytEmbed}
              title={post.tituloCurto}
              className="w-full h-full min-h-[340px] aspect-video border-0"
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
              allowFullScreen
            />
          ) : isMp4 ? (
            <video
              src={resolverUrlMidia(post.videoLoopUrl, urlApi)}
              autoPlay
              loop
              muted
              playsInline
              controls
              className="w-full h-full max-h-[80vh] object-contain"
            />
          ) : (
            <img
              src={imgAtual}
              alt={post.tituloCurto}
              className="w-full h-full max-h-[80vh] object-contain"
            />
          )}

          {imagens.length > 1 && !ytEmbed && !isMp4 && (
            <>
              <button
                type="button"
                aria-label="Foto anterior"
                onClick={() => setSlideIdx((i) => (i - 1 + imagens.length) % imagens.length)}
                className="absolute left-3 top-1/2 -translate-y-1/2 h-9 w-9 rounded-full bg-black/60 text-white font-bold"
              >
                ‹
              </button>
              <button
                type="button"
                aria-label="Próxima foto"
                onClick={() => setSlideIdx((i) => (i + 1) % imagens.length)}
                className="absolute right-3 top-1/2 -translate-y-1/2 h-9 w-9 rounded-full bg-black/60 text-white font-bold"
              >
                ›
              </button>
              <div className="absolute bottom-3 left-1/2 -translate-x-1/2 flex gap-1.5">
                {imagens.map((_, idx) => (
                  <span
                    key={idx}
                    className={`h-1.5 rounded-full transition-all ${
                      idx === slideIdx ? "w-5 bg-white" : "w-1.5 bg-white/50"
                    }`}
                  />
                ))}
              </div>
            </>
          )}
        </div>

        {/* Detalhes e Link Externo */}
        <div className="md:col-span-5 p-6 flex flex-col justify-between gap-4 overflow-y-auto">
          <div className="space-y-3">
            <div className="flex flex-wrap items-center gap-2">
              <span className={`rounded-full px-3 py-1 text-[11px] font-bold ${metaPlat.corBg} ${metaPlat.corTexto}`}>
                {metaPlat.nome}
              </span>
              {post.formato === "reel_9_16" && (
                <span className="rounded-full bg-[#283583]/10 text-[#283583] dark:text-[#88D1F5] px-2.5 py-0.5 text-[10px] font-bold uppercase">
                  Reels / Vídeo
                </span>
              )}
              {post.destaqueFixado && (
                <span className="rounded-full bg-amber-100 text-amber-800 px-2.5 py-0.5 text-[10px] font-bold">
                  📌 Fixado
                </span>
              )}
            </div>

            <h3 className="text-lg sm:text-xl font-bold text-[#283583] dark:text-white leading-snug">
              {post.tituloCurto}
            </h3>

            {post.legenda && (
              <p className="text-sm text-[#4A4A49] dark:text-slate-300 leading-relaxed whitespace-pre-line">
                {post.legenda}
              </p>
            )}

            <div className="text-[11px] text-slate-400">
              Publicado em {formatarDataCurta(post.publicadoEm)}
            </div>
          </div>

          <a
            href={post.urlOriginal}
            target="_blank"
            rel="noopener noreferrer"
            className="w-full inline-flex items-center justify-center gap-2 rounded-full bg-[#283583] hover:bg-[#1e2866] px-5 py-3 text-xs sm:text-sm font-bold text-white shadow-sm transition-colors"
          >
            Ver publicação original ↗
          </a>
        </div>
      </div>
    </div>
  );
}

export function SecaoInterviaVoceHome({
  noticias,
  socialPosts,
}: SecaoInterviaVoceHomeProps) {
  const urlApi = useMemo(() => obterUrlApi(), []);
  const carrosselRef = useRef<HTMLDivElement>(null);
  const [postModal, setPostModal] = useState<SocialPostItem | null>(null);

  if (noticias.length === 0 && socialPosts.length === 0) return null;

  const destaque = noticias.find((n) => n.destaque) || noticias[0];
  const secundarias = noticias.filter((n) => n.id !== destaque?.id).slice(0, 3);

  function rolarCarrossel(direcao: "esq" | "dir") {
    if (!carrosselRef.current) return;
    const desloc = direcao === "dir" ? 320 : -320;
    carrosselRef.current.scrollBy({ left: desloc, behavior: "smooth" });
  }

  return (
    <section
      id="intervia-e-voce"
      aria-label="Intervia e Você — Eventos, Novidades e Redes Sociais"
      className="bg-[#F8FAFC] dark:bg-[#0B1021] border-y border-slate-200/80 dark:border-slate-800 py-16 sm:py-20"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 space-y-12">
        {/* Cabeçalho Editorial */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div className="max-w-2xl">
            <span className="inline-flex items-center gap-2 rounded-full bg-[#283583]/10 dark:bg-[#88D1F5]/15 px-3.5 py-1 text-xs font-bold uppercase tracking-wider text-[#283583] dark:text-[#88D1F5]">
              Hub Editorial &amp; Social • 2026
            </span>
            <h2 className="mt-2.5 text-3xl sm:text-4xl font-bold text-[#283583] dark:text-white tracking-tight">
              Intervia e Você
            </h2>
            <p className="mt-2 text-sm sm:text-base text-[#4A4A49] dark:text-slate-300 leading-relaxed">
              Acompanhe nossos eventos, novidades na rede e tudo o que compartilhamos com você nas redes sociais.
            </p>
          </div>
          <Link
            href="/intervia-e-voce"
            className="inline-flex items-center gap-2 rounded-full bg-[#283583] hover:bg-[#1e2866] px-6 py-3 text-xs sm:text-sm font-bold text-white shadow-sm transition-all self-start md:self-auto"
          >
            Ver tudo em Intervia e Você →
          </Link>
        </div>

        {/* 1. BLOCO SUPERIOR: BENTO GRID ASSIMÉTRICO (NOTÍCIAS & EVENTOS) */}
        {destaque && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Destaque Principal (7 cols) com Glassmorphism */}
            <Link
              href={`/intervia-e-voce/${destaque.slug}`}
              className="group lg:col-span-7 relative rounded-3xl overflow-hidden min-h-[380px] sm:min-h-[440px] flex flex-col justify-end border border-slate-200/80 dark:border-slate-800 shadow-lg"
            >
              <img
                src={resolverUrlMidia(destaque.imagemCapa, urlApi)}
                alt={destaque.titulo}
                loading="lazy"
                className="absolute inset-0 h-full w-full object-cover object-left-top transition-transform duration-500 group-hover:scale-105"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#0D1633]/95 via-[#0D1633]/45 to-transparent" />

              <div className="relative z-10 p-6 sm:p-8 space-y-3">
                <div className="flex flex-wrap items-center gap-2">
                  <SeloStatusEvento statusEvento={destaque.statusEvento} dataEvento={destaque.dataEvento} />
                  <span className="rounded-full bg-white/20 backdrop-blur-md border border-white/25 px-3 py-1 text-[11px] font-bold text-white">
                    {CATEGORIAS_LABELS[destaque.categoria] || destaque.categoria}
                  </span>
                </div>

                <div className="rounded-2xl bg-white/10 backdrop-blur-md border border-white/20 p-4 sm:p-5">
                  <h3 className="text-xl sm:text-2xl font-bold text-white leading-snug group-hover:text-[#88D1F5] transition-colors">
                    {destaque.titulo}
                  </h3>
                  <p className="mt-2 text-xs sm:text-sm text-white/85 line-clamp-2 leading-relaxed">
                    {destaque.resumo}
                  </p>
                  <div className="mt-3 flex flex-wrap items-center gap-3 text-[11px] font-semibold text-[#88D1F5]">
                    {destaque.localEvento && <span>📍 {destaque.localEvento}</span>}
                    <span>{formatarDataCurta(destaque.publicadoEm)}</span>
                  </div>
                </div>
              </div>
            </Link>

            {/* 3 Cards Secundários ao Lado (5 cols) */}
            <div className="lg:col-span-5 flex flex-col justify-between gap-4">
              {secundarias.map((item) => (
                <Link
                  key={item.id}
                  href={`/intervia-e-voce/${item.slug}`}
                  className="group flex gap-4 rounded-3xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-[#0E152B] p-3.5 shadow-sm hover:shadow-md hover:-translate-y-0.5 transition-all"
                >
                  <div className="relative w-28 sm:w-32 aspect-square rounded-2xl overflow-hidden shrink-0 bg-slate-100 dark:bg-slate-800">
                    <img
                      src={resolverUrlMidia(item.imagemCapa, urlApi)}
                      alt={item.titulo}
                      loading="lazy"
                      className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                    />
                  </div>
                  <div className="flex flex-col justify-between py-0.5 min-w-0">
                    <div>
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="text-[10px] font-bold uppercase tracking-wider text-[#0086CD] dark:text-[#88D1F5]">
                          {CATEGORIAS_LABELS[item.categoria] || item.categoria}
                        </span>
                        {item.statusEvento !== "nenhum" && (
                          <span className="text-[10px] font-bold text-[#E40521]">
                            • {item.statusEvento === "ao_vivo" ? "Ao Vivo" : item.statusEvento === "proximo" ? "Próximo" : "Concluído"}
                          </span>
                        )}
                      </div>
                      <h3 className="mt-1 text-sm sm:text-base font-bold text-[#283583] dark:text-white leading-snug line-clamp-2 group-hover:text-[#0086CD] transition-colors">
                        {item.titulo}
                      </h3>
                      <p className="mt-1 text-xs text-[#4A4A49] dark:text-slate-400 line-clamp-2">
                        {item.resumo}
                      </p>
                    </div>
                    <span className="text-[11px] font-semibold text-slate-400">
                      {formatarDataCurta(item.publicadoEm)}
                    </span>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        )}

        {/* 2. BLOCO INFERIOR: "CONECTADOS NAS REDES" (MURAL VIVO 4:5 / 9:16 SWIPEABLE) */}
        {socialPosts.length > 0 && (
          <div className="space-y-5">
            <div className="flex items-center justify-between gap-4">
              <div>
                <h3 className="text-xl sm:text-2xl font-bold text-[#283583] dark:text-white">
                  Conectados nas Redes
                </h3>
                <p className="text-xs sm:text-sm text-[#4A4A49] dark:text-slate-400">
                  Clique em qualquer card para ler, navegar pela galeria ou assistir sem sair do site.
                </p>
              </div>
              <div className="hidden sm:flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => rolarCarrossel("esq")}
                  aria-label="Rolar mural social para esquerda"
                  className="h-10 w-10 rounded-full border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0E152B] text-[#283583] dark:text-white font-bold hover:bg-[#283583] hover:text-white transition-colors"
                >
                  ‹
                </button>
                <button
                  type="button"
                  onClick={() => rolarCarrossel("dir")}
                  aria-label="Rolar mural social para direita"
                  className="h-10 w-10 rounded-full border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0E152B] text-[#283583] dark:text-white font-bold hover:bg-[#283583] hover:text-white transition-colors"
                >
                  ›
                </button>
              </div>
            </div>

            <div
              ref={carrosselRef}
              className="flex gap-4 overflow-x-auto pb-3 snap-x snap-mandatory scroll-smooth"
            >
              {socialPosts.map((post) => {
                const metaPlat = PLATAFORMAS_META[post.plataforma] || PLATAFORMAS_META.instagram;
                return (
                  <button
                    key={post.id}
                    type="button"
                    onClick={() => setPostModal(post)}
                    className="group snap-start shrink-0 w-[235px] sm:w-[255px] text-left rounded-3xl overflow-hidden border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-[#0E152B] shadow-sm hover:shadow-lg hover:-translate-y-1 transition-all"
                  >
                    <div className="relative aspect-[4/5] w-full overflow-hidden bg-slate-100 dark:bg-slate-900">
                      <img
                        src={resolverUrlMidia(post.imagemCapa, urlApi)}
                        alt={post.tituloCurto}
                        loading="lazy"
                        className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/15 to-transparent" />

                      <div className="absolute top-3 left-3 right-3 flex items-center justify-between gap-2">
                        <span
                          className={`rounded-full px-2.5 py-1 text-[10px] font-bold shadow ${metaPlat.corBg} ${metaPlat.corTexto}`}
                        >
                          {metaPlat.nome}
                        </span>
                        <div className="flex items-center gap-1">
                          {post.formato === "reel_9_16" && (
                            <span className="rounded-full bg-black/70 backdrop-blur-sm text-white px-2 py-0.5 text-[10px] font-bold">
                              ▶ 9:16
                            </span>
                          )}
                          {post.destaqueFixado && (
                            <span
                              title="Postagem fixada no topo"
                              className="rounded-full bg-white/90 text-[#283583] px-2 py-0.5 text-[10px] font-bold shadow"
                            >
                              📌
                            </span>
                          )}
                        </div>
                      </div>

                      <div className="absolute bottom-3 left-3 right-3 text-white">
                        <h4 className="text-xs sm:text-sm font-bold leading-snug line-clamp-2">
                          {post.tituloCurto}
                        </h4>
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </div>

      <ModalSocialLightbox post={postModal} onFechar={() => setPostModal(null)} />
    </section>
  );
}
