"use client";

import React, { useEffect, useState, useRef } from "react";
import Link from "next/link";
import { obterUrlApi } from "@/lib/api";

export interface BannerPromocionalItem {
  id: number;
  titulo: string;
  subtitulo: string | null;
  urlDestino: string | null;
  textoBotao: string | null;
  imagemDesktop: string;
  imagemTablet: string;
  imagemMobile: string;
  altText: string;
  ordem: number;
  servico?: {
    id: number;
    nome: string;
    slug: string;
    precoBase?: number | null;
  } | null;
}

interface Props {
  bannersIniciais: BannerPromocionalItem[];
}

const SLIDES_EDITORIAIS_PADRAO = [
  {
    id: "editorial-1",
    destaqueEsquerda1: "Onde tem",
    destaquePilula: "ultra velocidade",
    destaqueEsquerda2: "tem Intervia",
    tituloDireita: "Tem oferta esperando por você!",
    subtituloDireita:
      "Assine Intervia Fibra 600 Mega com roteador Wi-Fi 6 incluso, instalação rápida em Barra do Garças - MT e suporte local de verdade.",
    precoBadge: "A partir de R$ 99,90/mês",
    textoBotao: "Assine já",
    href: "/contato",
    gradiente: "from-[#1A235C] via-[#283583] to-[#005B94]",
  },
  {
    id: "editorial-2",
    destaqueEsquerda1: "Fibra óptica",
    destaquePilula: "até 1 Giga",
    destaqueEsquerda2: "na sua casa",
    tituloDireita: "A internet do seu jeito — sem travamentos!",
    subtituloDireita:
      "Streaming em 4K, reuniões em vídeo, jogos com baixa latência e cobertura Wi-Fi 6 em todos os cômodos.",
    precoBadge: "100% Fibra Óptica FTTH",
    textoBotao: "Ver Planos Fibra",
    href: "/servicos",
    gradiente: "from-[#0E1848] via-[#283583] to-[#0086CD]",
  },
  {
    id: "editorial-3",
    destaqueEsquerda1: "Conectividade",
    destaquePilula: "Empresarial B2B",
    destaqueEsquerda2: "com SLA garantido",
    tituloDireita: "Link Dedicado, IP Fixo e SLA Garantido",
    subtituloDireita:
      "Banda 100% garantida e simétrica com monitoramento ativo e atendimento consultivo dedicado para empresas em Barra do Garças - MT.",
    precoBadge: "Outorga Anatel SCM • Ato nº 2.104/2012",
    textoBotao: "Conhecer Planos B2B",
    href: "/planos-empresas",
    gradiente: "from-[#131C4A] via-[#283583] to-[#1D4E89]",
  },
  {
    id: "editorial-4",
    destaqueEsquerda1: "Conexão na",
    destaquePilula: "Zona Rural",
    destaqueEsquerda2: "tem Intervia",
    tituloDireita: "Internet para Fazendas, Sítios e Chácaras",
    subtituloDireita:
      "Instalação de pontos via rádio, montagem de torres de acesso e projetos sob medida para fazendas, sítios e chácaras em Barra do Garças - MT e Vale do Araguaia.",
    precoBadge: "Intervia Zona Rural & Agronegócio",
    textoBotao: "Conhecer Planos Zona Rural",
    href: "/zona-rural",
    gradiente: "from-[#14284B] via-[#283583] to-[#0E5A5A]",
  },
];

function resolverUrlImagem(url: string): string {
  if (!url) return "";
  if (url.startsWith("http://") || url.startsWith("https://")) return url;
  if (url.startsWith("/uploads/")) {
    const apiBase = obterUrlApi().replace(/\/api$/, "");
    return `${apiBase}${url}`;
  }
  return url;
}

export function BannerPromocionalResponsivo({ bannersIniciais }: Props) {
  const temBannersCustom = bannersIniciais.length > 0;
  const totalSlides = temBannersCustom ? bannersIniciais.length : SLIDES_EDITORIAIS_PADRAO.length;

  const [indiceAtual, setIndiceAtual] = useState(0);
  const [pausado, setPausado] = useState(false);
  const rastreadosRef = useRef<Set<number>>(new Set());
  const touchStartX = useRef<number | null>(null);

  useEffect(() => {
    if (totalSlides <= 1 || pausado) return;
    const timer = setInterval(() => {
      setIndiceAtual((prev) => (prev + 1) % totalSlides);
    }, 6500);
    return () => clearInterval(timer);
  }, [totalSlides, pausado]);

  useEffect(() => {
    if (!temBannersCustom) return;
    const banner = bannersIniciais[indiceAtual];
    if (!banner || rastreadosRef.current.has(banner.id)) return;
    rastreadosRef.current.add(banner.id);
    fetch(`${obterUrlApi()}/banners-promocionais/${banner.id}/track`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ tipo: "visualizacao" }),
    }).catch(() => {});
  }, [indiceAtual, bannersIniciais, temBannersCustom]);

  function registrarClique(bannerId: number) {
    fetch(`${obterUrlApi()}/banners-promocionais/${bannerId}/track`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ tipo: "clique" }),
    }).catch(() => {});
  }

  function anterior() {
    setIndiceAtual((prev) => (prev - 1 + totalSlides) % totalSlides);
  }

  function proximo() {
    setIndiceAtual((prev) => (prev + 1) % totalSlides);
  }

  return (
    <section
      aria-label="Banners promocionais Intervia"
      className="w-full bg-white dark:bg-[#070B19]"
      onMouseEnter={() => setPausado(true)}
      onMouseLeave={() => setPausado(false)}
      onTouchStart={(e) => {
        touchStartX.current = e.touches[0].clientX;
      }}
      onTouchEnd={(e) => {
        if (touchStartX.current === null) return;
        const delta = e.changedTouches[0].clientX - touchStartX.current;
        if (Math.abs(delta) > 45) {
          if (delta > 0) anterior();
          else proximo();
        }
        touchStartX.current = null;
      }}
    >
      {/* Container Full-Bleed Edge-to-Edge */}
      <div className="relative w-full overflow-hidden">
        {temBannersCustom ? (
          <div className="relative w-full aspect-[768/900] sm:aspect-[1024/500] lg:aspect-[1920/560] bg-[#283583]">
            {bannersIniciais.map((banner, idx) => {
              const ativo = idx === indiceAtual;
              const destino = banner.urlDestino || (banner.servico?.slug ? `/servicos/${banner.servico.slug}` : "/contato");
              const externo = destino.startsWith("http://") || destino.startsWith("https://");

              return (
                <div
                  key={banner.id}
                  aria-hidden={!ativo}
                  className={`absolute inset-0 transition-opacity duration-500 ${
                    ativo ? "opacity-100 z-10" : "opacity-0 z-0 pointer-events-none"
                  }`}
                >
                  <picture>
                    <source media="(max-width: 639px)" srcSet={resolverUrlImagem(banner.imagemMobile)} />
                    <source media="(max-width: 1023px)" srcSet={resolverUrlImagem(banner.imagemTablet)} />
                    <img
                      src={resolverUrlImagem(banner.imagemDesktop)}
                      alt={banner.altText}
                      fetchPriority={idx === 0 ? "high" : "auto"}
                      loading={idx === 0 ? "eager" : "lazy"}
                      className="h-full w-full object-cover"
                    />
                  </picture>

                  <div className="absolute inset-0 bg-gradient-to-r from-[#070B19]/75 via-[#283583]/35 to-transparent" />
                  <div className="absolute inset-0 mx-auto max-w-7xl px-6 sm:px-10 flex flex-col justify-end sm:justify-center pb-10 sm:pb-0">
                    <div className="max-w-xl text-white">
                      <h1 className="text-3xl sm:text-4xl lg:text-5xl font-bold leading-tight drop-shadow-sm">
                        {banner.titulo}
                      </h1>
                      {banner.subtitulo && (
                        <p className="mt-3 text-sm sm:text-base lg:text-lg text-white/95 max-w-lg drop-shadow-sm">
                          {banner.subtitulo}
                        </p>
                      )}
                      <div className="mt-6">
                        {externo ? (
                          <a
                            href={destino}
                            target="_blank"
                            rel="noopener noreferrer"
                            onClick={() => registrarClique(banner.id)}
                            className="inline-flex items-center rounded-full bg-[#E40521] hover:bg-[#c5041c] px-7 py-3 text-sm sm:text-base font-bold text-white shadow-lg transition-colors"
                          >
                            {banner.textoBotao || "Assine já"}
                          </a>
                        ) : (
                          <Link
                            href={destino}
                            onClick={() => registrarClique(banner.id)}
                            className="inline-flex items-center rounded-full bg-[#E40521] hover:bg-[#c5041c] px-7 py-3 text-sm sm:text-base font-bold text-white shadow-lg transition-colors"
                          >
                            {banner.textoBotao || "Assine já"}
                          </Link>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          /* Carrossel Editorial Full-Bleed Intervia (quando ainda não há banners customizados no /admin/banners) */
          <div className="relative w-full min-h-[340px] sm:min-h-[380px] lg:min-h-[410px]">
            {SLIDES_EDITORIAIS_PADRAO.map((slide, idx) => {
              const ativo = idx === indiceAtual;
              return (
                <div
                  key={slide.id}
                  aria-hidden={!ativo}
                  className={`transition-opacity duration-500 ${
                    ativo ? "relative opacity-100 z-10" : "absolute inset-0 opacity-0 z-0 pointer-events-none"
                  } w-full min-h-[340px] sm:min-h-[380px] lg:min-h-[410px] bg-gradient-to-r ${slide.gradiente} text-white flex items-center overflow-hidden`}
                >
                  {/* Brilhos sutis de fibra óptica no fundo */}
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute -top-24 left-1/4 h-72 w-72 rounded-full bg-[#88D1F5]/20 blur-3xl"
                  />
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute -bottom-24 right-1/4 h-72 w-72 rounded-full bg-[#E40521]/20 blur-3xl"
                  />

                  <div className="relative mx-auto max-w-7xl w-full px-6 sm:px-10 py-12 lg:py-16 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
                    {/* Coluna Esquerda — Chamada Impactante */}
                    <div className="lg:col-span-6 space-y-3">
                      <span className="inline-flex items-center gap-2 rounded-full bg-white/10 border border-white/20 px-3.5 py-1 text-xs font-semibold text-[#88D1F5]">
                        {slide.precoBadge}
                      </span>
                      <div className="text-3xl sm:text-4xl lg:text-5xl font-bold leading-tight tracking-tight">
                        <span>{slide.destaqueEsquerda1} </span>
                        <span className="inline-block rounded-full border border-[#88D1F5]/60 bg-[#E40521] px-4 py-0.5 text-white shadow-md">
                          {slide.destaquePilula}
                        </span>
                        <div className="mt-1">{slide.destaqueEsquerda2}</div>
                      </div>
                    </div>

                    {/* Coluna Direita — Oferta + CTA Pill */}
                    <div className="lg:col-span-6 lg:pl-8 space-y-4">
                      <h1 className="text-2xl sm:text-3xl font-bold text-white leading-snug">
                        {slide.tituloDireita}
                      </h1>
                      <p className="text-sm sm:text-base text-white/90 leading-relaxed max-w-xl">
                        {slide.subtituloDireita}
                      </p>
                      <div className="pt-2 flex flex-wrap items-center gap-3">
                        <Link
                          href={slide.href}
                          className="inline-flex items-center justify-center rounded-full bg-[#E40521] hover:bg-[#c5041c] px-7 py-3 text-sm sm:text-base font-bold text-white shadow-lg transition-all"
                        >
                          {slide.textoBotao}
                        </Link>
                        <Link
                          href="/cobertura"
                          className="inline-flex items-center justify-center rounded-full border border-white/40 bg-white/10 hover:bg-white/20 px-6 py-3 text-sm font-semibold text-white transition-all"
                        >
                          Consultar meu CEP
                        </Link>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Setas Laterais */}
        {totalSlides > 1 && (
          <>
            <button
              type="button"
              onClick={anterior}
              aria-label="Banner anterior"
              className="hidden sm:flex absolute left-4 top-1/2 -translate-y-1/2 z-20 h-10 w-10 items-center justify-center rounded-full bg-black/30 hover:bg-black/55 text-white backdrop-blur-sm transition-colors"
            >
              ‹
            </button>
            <button
              type="button"
              onClick={proximo}
              aria-label="Próximo banner"
              className="hidden sm:flex absolute right-4 top-1/2 -translate-y-1/2 z-20 h-10 w-10 items-center justify-center rounded-full bg-black/30 hover:bg-black/55 text-white backdrop-blur-sm transition-colors"
            >
              ›
            </button>
          </>
        )}
      </div>

      {/* Indicadores Circulares Centralizados abaixo do Banner (○ ○ ● — igual à referência) */}
      {totalSlides > 1 && (
        <div className="flex items-center justify-center gap-2.5 py-4 bg-white dark:bg-[#070B19]">
          {Array.from({ length: totalSlides }).map((_, idx) => {
            const ativo = idx === indiceAtual;
            return (
              <button
                key={idx}
                type="button"
                onClick={() => setIndiceAtual(idx)}
                aria-label={`Ir para o banner ${idx + 1}`}
                aria-current={ativo ? "true" : undefined}
                className={`h-3.5 w-3.5 rounded-full border-2 flex items-center justify-center transition-all ${
                  ativo
                    ? "border-[#283583] dark:border-[#88D1F5]"
                    : "border-[#BDBCBC] dark:border-slate-600 hover:border-[#283583]"
                }`}
              >
                {ativo && <span className="h-1.5 w-1.5 rounded-full bg-[#E40521]" />}
              </button>
            );
          })}
        </div>
      )}
    </section>
  );
}
