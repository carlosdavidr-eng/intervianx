import React from "react";
import Link from "next/link";
import { BannerResponsivo, type BannerId } from "./BannerResponsivo";

export interface MetricaVitrine {
  valor: string;
  rotulo: string;
}

export interface VitrineVisual2027Props {
  bannerId: BannerId;
  alt: string;
  etiqueta: string;
  titulo: string;
  descricao: string;
  metricas: MetricaVitrine[];
  ctaTexto?: string;
  ctaHref?: string;
  ctaSecundarioTexto?: string;
  ctaSecundarioHref?: string;
  prioridadeLcp?: boolean;
  /** Rótulo técnico exibido na barra superior estilo janela Linear/Vercel 2027 */
  rotuloJanela?: string;
  /** Destaque de status no canto superior direito da janela visual */
  statusBadge?: string;
  /** Inverte o lado visual/texto em desktop para variar ritmo editorial */
  inverterLado?: boolean;
}

/**
 * Showcase Split Spatial 2027 (Estilo Linear / Stripe / Vercel).
 * Integra arte responsiva (<picture> AVIF/WebP) fundida por máscara radial
 * dentro de um Glass Bezel arquitetônico, eliminando o efeito de "banner solto".
 */
export function VitrineVisual2027({
  bannerId,
  alt,
  etiqueta,
  titulo,
  descricao,
  metricas,
  ctaTexto,
  ctaHref,
  ctaSecundarioTexto,
  ctaSecundarioHref,
  prioridadeLcp = false,
  rotuloJanela = "intervia.cloud // engine-v2027",
  statusBadge = "OPERANDO 24/7",
  inverterLado = false,
}: VitrineVisual2027Props) {
  return (
    <div className="glass-bezel-2027 rounded-[24px] p-[1.5px] group">
      <div className="relative rounded-[22.5px] bg-gradient-to-br from-[#1D4ED8] via-[#4F46E5] to-[#7C3AED] dark:from-[#0B0B0F] dark:via-[#0B0B0F] dark:to-[#0B0B0F] overflow-hidden border border-white/20 dark:border-white/[0.08]">
        {/* Iluminação ambiente Key Visual Prismática */}
        <div
          aria-hidden="true"
          className="absolute -top-24 -left-24 w-80 h-80 rounded-full bg-cyan-300/25 dark:bg-indigo-500/15 blur-3xl pointer-events-none"
        />
        <div
          aria-hidden="true"
          className="absolute -bottom-24 right-1/4 w-80 h-80 rounded-full bg-fuchsia-400/25 dark:bg-emerald-500/12 blur-3xl pointer-events-none"
        />

        {/* Barra superior minimalista estilo OS/Workspace 2027 */}
        <div className="relative z-10 px-4 sm:px-6 py-2.5 border-b border-white/15 dark:border-white/[0.07] bg-white/10 dark:bg-white/[0.02] backdrop-blur-md flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="flex items-center gap-1.5 shrink-0" aria-hidden="true">
              <span className="w-2.5 h-2.5 rounded-full bg-rose-300 dark:bg-white/20" />
              <span className="w-2.5 h-2.5 rounded-full bg-amber-300 dark:bg-white/20" />
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-300 dark:bg-white/20" />
            </span>
            <span className="font-mono text-[11px] text-blue-100 dark:text-zinc-400 truncate">
              {rotuloJanela}
            </span>
          </div>
          <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-emerald-400/20 dark:bg-emerald-500/10 border border-emerald-300/40 dark:border-emerald-400/25 font-mono text-[10px] font-bold text-emerald-100 dark:text-emerald-300 shrink-0">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-300 dark:bg-emerald-400 animate-pulse motion-reduce:animate-none" aria-hidden="true" />
            {statusBadge}
          </span>
        </div>

        {/* Corpo Split Assimétrico 12 Colunas (Mobile: Arte Vertical 2027 no Topo + Conteúdo; Desktop: Split 6/6) */}
        <div className="relative grid grid-cols-1 lg:grid-cols-12 items-stretch">
          {/* Coluna de Conteúdo (Narrativa + Métricas + CTAs) */}
          <div
            className={`relative z-10 lg:col-span-6 p-5 sm:p-8 lg:p-10 flex flex-col justify-between gap-5 sm:gap-6 order-2 ${
              inverterLado ? "lg:order-2" : "lg:order-1"
            }`}
          >
            <div className="space-y-3 sm:space-y-3.5">
              <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/15 dark:bg-white/[0.05] border border-white/25 dark:border-white/[0.1] font-mono text-[10px] sm:text-[10.5px] font-bold uppercase tracking-[0.12em] text-cyan-100 dark:text-indigo-300">
                {etiqueta}
              </span>

              <h3 className="text-[1.2rem] sm:text-2xl lg:text-[1.65rem] font-heading font-bold tracking-[-0.025em] text-white leading-[1.22]">
                {titulo}
              </h3>

              <p className="text-[13px] sm:text-[13.5px] text-blue-50/90 dark:text-zinc-300 leading-[1.72] text-justify hyphens-auto">
                {descricao}
              </p>
            </div>

            {/* Micro-métricas tabulares estilo Linear/Stripe */}
            <div className="grid grid-cols-3 gap-2.5 sm:gap-3 pt-4 border-t border-white/15 dark:border-white/[0.08]">
              {metricas.map((m) => (
                <div key={m.rotulo} className="space-y-0.5 min-w-0">
                  <div className="text-[15px] sm:text-lg font-heading font-bold text-white num-tabular tracking-tight truncate">
                    {m.valor}
                  </div>
                  <div className="text-[10.5px] sm:text-[11px] text-blue-100/85 dark:text-zinc-400 leading-snug">
                    {m.rotulo}
                  </div>
                </div>
              ))}
            </div>

            {/* CTAs (Full-width no smartphone para ergonomia de polegar >= 48px) */}
            {(ctaTexto && ctaHref) && (
              <div className="flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center gap-2.5 sm:gap-3 pt-1">
                <Link
                  href={ctaHref}
                  className="min-h-[48px] sm:min-h-[44px] w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-white text-[#1E3A8A] hover:bg-blue-50 shadow-[0_12px_28px_-8px_rgba(15,23,42,0.35)] dark:bg-white dark:text-zinc-950 dark:hover:bg-zinc-100 text-xs sm:text-[13px] font-extrabold transition-all whitespace-nowrap"
                >
                  <span>{ctaTexto}</span>
                  <svg className="w-3.5 h-3.5 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.2} d="M14 5l7 7m0 0l-7 7m7-7H3" />
                  </svg>
                </Link>

                {ctaSecundarioTexto && ctaSecundarioHref && (
                  <Link
                    href={ctaSecundarioHref}
                    className="min-h-[48px] sm:min-h-[44px] w-full sm:w-auto inline-flex items-center justify-center px-4 py-2.5 rounded-xl bg-white/15 hover:bg-white/25 border border-white/25 text-white dark:bg-white/[0.06] dark:hover:bg-white/[0.12] dark:border-white/[0.12] dark:text-zinc-100 text-xs font-semibold transition-colors whitespace-nowrap"
                  >
                    {ctaSecundarioTexto}
                  </Link>
                )}
              </div>
            )}
          </div>

          {/* Coluna Visual: Arte 3D Mobile (Topo) / Desktop (Lateral) Fundida por Máscara Suave */}
          <div
            className={`relative lg:col-span-6 h-[235px] sm:h-[290px] lg:h-auto lg:min-h-[360px] overflow-hidden bg-[#1E1B4B] dark:bg-[#09090B] order-1 ${
              inverterLado ? "lg:order-1" : "lg:order-2"
            }`}
          >
            <div
              className={
                inverterLado
                  ? "absolute inset-0 visual-mask-mobile-top-2027 lg:opacity-95"
                  : "absolute inset-0 visual-mask-mobile-top-2027 lg:visual-mask-right-2027"
              }
            >
              <BannerResponsivo
                id={bannerId}
                alt={alt}
                modo="backdrop"
                prioridadeLcp={prioridadeLcp}
                classNameImg="object-cover object-center transition-transform duration-700 ease-out group-hover:scale-[1.03] motion-reduce:transition-none"
              />
            </div>

            {inverterLado && (
              <div
                aria-hidden="true"
                className="hidden lg:block absolute inset-y-0 right-0 w-24 bg-gradient-to-l from-[#4F46E5] dark:from-[#0B0B0F] to-transparent pointer-events-none"
              />
            )}

            {/* Brilho sutil de fusão inferior no mobile e desktop */}
            <div
              aria-hidden="true"
              className="absolute inset-0 bg-gradient-to-t from-[#312E81]/80 via-transparent to-transparent lg:from-[#312E81]/35 dark:from-[#0B0B0F] dark:via-transparent dark:lg:from-[#0B0B0F]/60 pointer-events-none"
            />
          </div>
        </div>
      </div>
    </div>
  );
}

export default VitrineVisual2027;
