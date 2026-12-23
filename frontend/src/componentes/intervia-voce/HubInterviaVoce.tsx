"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { obterUrlApi } from "@/lib/api";
import {
  CATEGORIAS_LABELS,
  MidiaKitItem,
  NoticiaEventoItem,
  PLATAFORMAS_META,
  SocialPostItem,
  formatarDataCurta,
  resolverUrlMidia,
} from "./tipos";
import { ModalSocialLightbox, SeloStatusEvento } from "./SecaoInterviaVoceHome";

interface HubInterviaVoceProps {
  noticias: NoticiaEventoItem[];
  socialPosts: SocialPostItem[];
  midiaKit: MidiaKitItem[];
}

const CHIPS_CATEGORIAS = [
  { id: "tudo", rotulo: "Tudo" },
  { id: "eventos", rotulo: "Eventos & Feiras" },
  { id: "infraestrutura", rotulo: "Infraestrutura & Fibra" },
  { id: "comunidade", rotulo: "Ações Sociais" },
  { id: "novidades", rotulo: "Novidades" },
  { id: "na_midia", rotulo: "Na Mídia" },
];

const CHIPS_PLATAFORMAS = [
  { id: "todas", rotulo: "Todas as Redes" },
  { id: "instagram", rotulo: "Instagram" },
  { id: "youtube", rotulo: "YouTube" },
  { id: "facebook", rotulo: "Facebook" },
  { id: "x", rotulo: "X" },
  { id: "linkedin", rotulo: "LinkedIn" },
];

export function HubInterviaVoce({
  noticias,
  socialPosts,
  midiaKit,
}: HubInterviaVoceProps) {
  const urlApi = useMemo(() => obterUrlApi(), []);
  const [categoriaAtiva, setCategoriaAtiva] = useState("tudo");
  const [busca, setBusca] = useState("");
  const [plataformaSocial, setPlataformaSocial] = useState("todas");
  const [postModal, setPostModal] = useState<SocialPostItem | null>(null);

  const noticiasFiltradas = useMemo(() => {
    const q = busca.trim().toLowerCase();
    return noticias.filter((n) => {
      if (categoriaAtiva !== "tudo" && n.categoria !== categoriaAtiva) return false;
      if (q) {
        const alvo = `${n.titulo} ${n.resumo} ${n.localEvento || ""}`.toLowerCase();
        if (!alvo.includes(q)) return false;
      }
      return true;
    });
  }, [noticias, categoriaAtiva, busca]);

  const socialFiltrados = useMemo(() => {
    if (plataformaSocial === "todas") return socialPosts;
    return socialPosts.filter((p) => p.plataforma === plataformaSocial);
  }, [socialPosts, plataformaSocial]);

  const destaque = noticiasFiltradas.find((n) => n.destaque) || noticiasFiltradas[0];
  const bentoSecundarias = noticiasFiltradas.filter((n) => n.id !== destaque?.id).slice(0, 3);
  const indiceArquivo = noticiasFiltradas.filter(
    (n) => n.id !== destaque?.id && !bentoSecundarias.some((s) => s.id === n.id)
  );

  return (
    <div className="space-y-0">
      {/* 1. CABEÇALHO EDITORIAL NEO-MINIMALISTA */}
      <section className="relative overflow-hidden bg-gradient-to-br from-[#13224A] via-[#283583] to-[#005B94] text-white py-14 sm:py-20 px-4">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 right-10 h-80 w-80 rounded-full bg-[#88D1F5]/20 blur-3xl"
        />
        <div className="relative mx-auto max-w-7xl space-y-6">
          <div className="max-w-3xl">
            <span className="inline-flex items-center gap-2 rounded-full bg-white/10 border border-white/20 px-4 py-1.5 text-xs font-bold uppercase tracking-wider text-[#88D1F5]">
              Hub Editorial &amp; Social • Barra do Garças e Vale do Araguaia
            </span>
            <h1 className="mt-4 text-3xl sm:text-5xl font-bold text-white leading-tight tracking-tight">
              Intervia e Você
            </h1>
            <p className="mt-3 text-base sm:text-lg text-white/90 leading-relaxed">
              Acompanhe nossos eventos, expansão de Fibra Óptica urbana e rural, ações sociais e o mural vivo das
              nossas redes sociais — tudo em um só lugar.
            </p>
          </div>

          {/* Barra de Busca + Pílulas de Categoria */}
          <div className="rounded-3xl bg-white/10 backdrop-blur-md border border-white/20 p-4 sm:p-5 space-y-4">
            <input
              type="search"
              value={busca}
              onChange={(e) => setBusca(e.target.value)}
              placeholder="Buscar eventos, expansão de fibra, novidades, Barra do Garças..."
              aria-label="Buscar em Intervia e Você"
              className="w-full rounded-full border border-white/25 bg-white text-[#283583] placeholder:text-slate-400 px-5 py-3 text-sm focus:outline-none focus:ring-4 focus:ring-[#88D1F5]/30"
            />
            <div className="flex items-center gap-2 overflow-x-auto pb-1">
              {CHIPS_CATEGORIAS.map((chip) => {
                const ativo = categoriaAtiva === chip.id;
                return (
                  <button
                    key={chip.id}
                    type="button"
                    onClick={() => setCategoriaAtiva(chip.id)}
                    className={`shrink-0 rounded-full px-4 py-2 text-xs font-bold transition-all ${
                      ativo
                        ? "bg-[#E40521] text-white shadow"
                        : "bg-white/10 text-white hover:bg-white/20 border border-white/20"
                    }`}
                  >
                    {chip.rotulo}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* 2. BENTO GRID DE DESTAQUES + ÍNDICE DE ARQUIVO EDITORIAL */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 py-14 space-y-12">
        {noticiasFiltradas.length === 0 ? (
          <div className="rounded-3xl border border-dashed border-slate-300 dark:border-slate-700 p-12 text-center text-sm text-slate-500">
            Nenhuma matéria ou evento encontrado para esse filtro.
          </div>
        ) : (
          <>
            {/* Bento Grid Assimétrico */}
            {destaque && (
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                <Link
                  href={`/intervia-e-voce/${destaque.slug}`}
                  className="group lg:col-span-7 relative rounded-3xl overflow-hidden min-h-[380px] sm:min-h-[440px] flex flex-col justify-end border border-slate-200 dark:border-slate-800 shadow-lg"
                >
                  <img
                    src={resolverUrlMidia(destaque.imagemCapa, urlApi)}
                    alt={destaque.titulo}
                    className="absolute inset-0 h-full w-full object-cover object-left-top transition-transform duration-500 group-hover:scale-105"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#0D1633]/95 via-[#0D1633]/40 to-transparent" />
                  <div className="relative z-10 p-6 sm:p-8 space-y-3">
                    <div className="flex flex-wrap items-center gap-2">
                      <SeloStatusEvento statusEvento={destaque.statusEvento} dataEvento={destaque.dataEvento} />
                      <span className="rounded-full bg-white/20 backdrop-blur-md border border-white/25 px-3 py-1 text-[11px] font-bold text-white">
                        {CATEGORIAS_LABELS[destaque.categoria] || destaque.categoria}
                      </span>
                    </div>
                    <div className="rounded-2xl bg-white/10 backdrop-blur-md border border-white/20 p-5">
                      <h2 className="text-xl sm:text-2xl font-bold text-white leading-snug group-hover:text-[#88D1F5] transition-colors">
                        {destaque.titulo}
                      </h2>
                      <p className="mt-2 text-xs sm:text-sm text-white/85 line-clamp-2">{destaque.resumo}</p>
                      <div className="mt-3 flex flex-wrap gap-3 text-[11px] font-semibold text-[#88D1F5]">
                        {destaque.localEvento && <span>📍 {destaque.localEvento}</span>}
                        <span>{formatarDataCurta(destaque.publicadoEm)}</span>
                      </div>
                    </div>
                  </div>
                </Link>

                <div className="lg:col-span-5 flex flex-col justify-between gap-4">
                  {bentoSecundarias.map((item) => (
                    <Link
                      key={item.id}
                      href={`/intervia-e-voce/${item.slug}`}
                      className="group flex gap-4 rounded-3xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-[#0E152B] p-3.5 shadow-sm hover:shadow-md hover:-translate-y-0.5 transition-all"
                    >
                      <div className="w-28 sm:w-32 aspect-square rounded-2xl overflow-hidden shrink-0 bg-slate-100">
                        <img
                          src={resolverUrlMidia(item.imagemCapa, urlApi)}
                          alt={item.titulo}
                          loading="lazy"
                          className="h-full w-full object-cover group-hover:scale-105 transition-transform duration-500"
                        />
                      </div>
                      <div className="flex flex-col justify-between py-0.5 min-w-0">
                        <div>
                          <span className="text-[10px] font-bold uppercase tracking-wider text-[#0086CD] dark:text-[#88D1F5]">
                            {CATEGORIAS_LABELS[item.categoria] || item.categoria}
                          </span>
                          <h3 className="mt-1 text-sm sm:text-base font-bold text-[#283583] dark:text-white leading-snug line-clamp-2 group-hover:text-[#0086CD]">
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

            {/* Índice de Arquivo Editorial (Visual Limpo e Escaneável) */}
            {indiceArquivo.length > 0 && (
              <div className="space-y-4">
                <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-3">
                  <h2 className="text-xl sm:text-2xl font-bold text-[#283583] dark:text-white">
                    Arquivo Editorial &amp; Coberturas
                  </h2>
                  <span className="text-xs font-semibold text-slate-500">
                    {indiceArquivo.length} {indiceArquivo.length === 1 ? "registro" : "registros"}
                  </span>
                </div>

                <div className="divide-y divide-slate-200/80 dark:divide-slate-800 rounded-3xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-[#0E152B] overflow-hidden">
                  {indiceArquivo.map((item) => (
                    <Link
                      key={item.id}
                      href={`/intervia-e-voce/${item.slug}`}
                      className="group flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-5 hover:bg-[#F8FAFC] dark:hover:bg-white/[0.02] transition-colors"
                    >
                      <div className="space-y-1 max-w-3xl">
                        <div className="flex flex-wrap items-center gap-2 text-[11px]">
                          <span className="font-mono font-bold text-slate-400">
                            {formatarDataCurta(item.publicadoEm)}
                          </span>
                          <span className="rounded-full bg-[#283583]/10 text-[#283583] dark:text-[#88D1F5] px-2.5 py-0.5 font-bold uppercase text-[10px]">
                            {CATEGORIAS_LABELS[item.categoria] || item.categoria}
                          </span>
                          <SeloStatusEvento statusEvento={item.statusEvento} dataEvento={item.dataEvento} />
                        </div>
                        <h3 className="text-base sm:text-lg font-bold text-[#283583] dark:text-white group-hover:text-[#0086CD] transition-colors">
                          {item.titulo}
                        </h3>
                        <p className="text-xs sm:text-sm text-[#4A4A49] dark:text-slate-400 line-clamp-2">
                          {item.resumo}
                        </p>
                      </div>
                      <span className="text-xs font-bold text-[#0086CD] dark:text-[#88D1F5] shrink-0">
                        Ler matéria →
                      </span>
                    </Link>
                  ))}
                </div>
              </div>
            )}
          </>
        )}
      </section>

      {/* 3. MURAL SOCIAL COMPLETO ("CONECTADOS NAS REDES") */}
      <section className="bg-[#F8FAFC] dark:bg-[#0B1021] border-y border-slate-200/80 dark:border-slate-800 py-14 px-4">
        <div className="mx-auto max-w-7xl space-y-6">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div>
              <span className="text-xs font-bold uppercase tracking-wider text-[#0086CD] dark:text-[#88D1F5]">
                Mural Vivo • Independência Total de APIs Externas
              </span>
              <h2 className="mt-1 text-2xl sm:text-3xl font-bold text-[#283583] dark:text-white">
                Conectados nas Redes
              </h2>
            </div>

            <div className="flex items-center gap-2 overflow-x-auto pb-1">
              {CHIPS_PLATAFORMAS.map((plat) => (
                <button
                  key={plat.id}
                  type="button"
                  onClick={() => setPlataformaSocial(plat.id)}
                  className={`shrink-0 rounded-full px-3.5 py-1.5 text-xs font-bold border transition-colors ${
                    plataformaSocial === plat.id
                      ? "bg-[#283583] text-white border-[#283583]"
                      : "bg-white dark:bg-[#0E152B] text-[#283583] dark:text-slate-200 border-slate-200 dark:border-slate-700"
                  }`}
                >
                  {plat.rotulo}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4 sm:gap-5">
            {socialFiltrados.map((post) => {
              const metaPlat = PLATAFORMAS_META[post.plataforma] || PLATAFORMAS_META.instagram;
              return (
                <button
                  key={post.id}
                  type="button"
                  onClick={() => setPostModal(post)}
                  className="group text-left rounded-3xl overflow-hidden border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-[#0E152B] shadow-sm hover:shadow-lg hover:-translate-y-1 transition-all"
                >
                  <div className="relative aspect-[4/5] w-full overflow-hidden bg-slate-100 dark:bg-slate-900">
                    <img
                      src={resolverUrlMidia(post.imagemCapa, urlApi)}
                      alt={post.tituloCurto}
                      loading="lazy"
                      className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/15 to-transparent" />
                    <div className="absolute top-3 left-3 right-3 flex items-center justify-between gap-1">
                      <span
                        className={`rounded-full px-2.5 py-1 text-[10px] font-bold ${metaPlat.corBg} ${metaPlat.corTexto}`}
                      >
                        {metaPlat.nome}
                      </span>
                      {post.destaqueFixado && (
                        <span className="rounded-full bg-white/90 text-[#283583] px-2 py-0.5 text-[10px] font-bold">
                          📌
                        </span>
                      )}
                    </div>
                    <div className="absolute bottom-3 left-3 right-3 text-white">
                      <h3 className="text-xs sm:text-sm font-bold leading-snug line-clamp-2">
                        {post.tituloCurto}
                      </h3>
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* 4. CENTRAL DE IMPRENSA / MÍDIA KIT */}
      {midiaKit.length > 0 && (
        <section id="central-imprensa" className="mx-auto max-w-7xl px-4 sm:px-6 py-14">
          <div className="rounded-3xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-[#0E152B] p-6 sm:p-8 shadow-sm space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <span className="text-xs font-bold uppercase tracking-wider text-[#0086CD] dark:text-[#88D1F5]">
                  Imprensa, Eventos &amp; Parceiros
                </span>
                <h2 className="mt-1 text-2xl font-bold text-[#283583] dark:text-white">
                  Central de Imprensa / Mídia Kit
                </h2>
              </div>
              <span className="text-xs text-slate-500">Assessoria: adm@intervia.net.br</span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {midiaKit.map((arq) => (
                <div
                  key={arq.id}
                  className="rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-[#F8FAFC] dark:bg-[#070B19] p-5 flex flex-col justify-between gap-4"
                >
                  <div>
                    <span className="inline-block rounded-full bg-[#283583]/10 text-[#283583] dark:text-[#88D1F5] px-2.5 py-0.5 text-[10px] font-bold uppercase">
                      {arq.tipo}
                    </span>
                    <h3 className="mt-2 text-sm sm:text-base font-bold text-[#283583] dark:text-white">
                      {arq.titulo}
                    </h3>
                    {arq.descricao && (
                      <p className="mt-1 text-xs text-[#4A4A49] dark:text-slate-400 leading-relaxed">
                        {arq.descricao}
                      </p>
                    )}
                  </div>
                  <a
                    href={resolverUrlMidia(arq.arquivoUrl, urlApi)}
                    target="_blank"
                    rel="noopener noreferrer"
                    download
                    className="inline-flex items-center justify-center rounded-full bg-[#283583] hover:bg-[#1e2866] px-4 py-2 text-xs font-bold text-white transition-colors"
                  >
                    Baixar Arquivo ↓
                  </a>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      <ModalSocialLightbox post={postModal} onFechar={() => setPostModal(null)} />
    </div>
  );
}
