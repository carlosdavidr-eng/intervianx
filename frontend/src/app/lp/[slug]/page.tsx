"use client";

import React, { useEffect, useMemo, useState } from "react";
import { useParams, useSearchParams } from "next/navigation";
import Link from "next/link";
import { Cabecalho } from "@/componentes/cabecalho";
import { Rodape } from "@/componentes/rodape";
import { obterUrlApi } from "@/lib/api";

interface DiferencialLP {
  icone?: string;
  titulo: string;
  descricao: string;
}

interface FaqLP {
  pergunta: string;
  resposta: string;
}

interface MidiaEmbedDTO {
  valido: boolean;
  tipo: "banner" | "youtube" | "instagram_reels" | "x" | "nenhuma";
  urlOriginal: string | null;
  idExtraido: string | null;
  embedUrl: string | null;
  proporcao: "16:9" | "9:16" | "auto" | "banner" | "nenhuma";
}

interface PlanoVinculadoDTO {
  id: number;
  nome: string;
  slug: string;
  velocidadeLabel: string;
  tecnologia: string;
  precoMensal: number;
  precoFormatado: string;
  beneficios: string[];
  imagemPath: string;
  destaque: boolean;
  categoria?: { nome: string };
}

interface DadosLandingPage {
  id: number;
  slug: string;
  titulo: string;
  subtitulo?: string | null;
  badgeTopo?: string | null;
  corSelo?: string | null;
  midiaTipo: "banner" | "youtube" | "instagram_reels" | "x" | "nenhuma";
  midiaUrl?: string | null;
  bannerPath?: string | null;
  bannerLink?: string | null;
  bannerAlt?: string | null;
  midiaEmbed?: MidiaEmbedDTO | null;
  categoriaPlanos?: { id: number; nome: string; slug: string } | null;
  planosVinculados?: PlanoVinculadoDTO[];
  conteudoRicoHtml: string;
  textoCta: string;
  linkCta?: string | null;
  whatsappMensagem?: string | null;
  textoUrgencia?: string | null;
  mostrarUrgencia: boolean;
  mostrarProvaSocial: boolean;
  mostrarFaq: boolean;
  mostrarStickyCtaMobile: boolean;
  faqJson?: string | null;
  diferenciaisJson?: string | null;
  utmSourcePadrao?: string | null;
  utmCampaignPadrao?: string | null;
}

const WHATSAPP_INTERVIA = "5566984130316";

function parseJsonSeguro<T>(str?: string | null, fallback: T[] = []): T[] {
  if (!str) return fallback;
  try {
    const parsed = JSON.parse(str);
    return Array.isArray(parsed) ? parsed : fallback;
  } catch {
    return fallback;
  }
}

function resolverSrc(caminho: string | null | undefined, urlApi: string): string {
  if (!caminho) return "/assets/images/planos/residencial-pme.webp";
  if (caminho.startsWith("http://") || caminho.startsWith("https://")) return caminho;
  if (caminho.startsWith("/uploads/")) {
    return `${urlApi.replace(/\/api\/?$/, "")}${caminho}`;
  }
  return caminho;
}

function estiloBadgeBeneficio(texto: string): string {
  const lower = texto.toLowerCase();
  if (lower.includes("hbo")) return "bg-[#283583] text-white border-[#283583]";
  if (lower.includes("interviatv"))
    return "bg-[#E40521]/10 text-[#E40521] border-[#E40521]/25 dark:bg-[#E40521]/20 dark:text-red-300";
  if (lower.includes("roteador") || lower.includes("comodato"))
    return "bg-[#0086CD]/10 text-[#0086CD] border-[#0086CD]/25 dark:bg-[#88D1F5]/15 dark:text-[#88D1F5]";
  return "bg-[#F8FAFC] dark:bg-slate-800 text-[#4A4A49] dark:text-slate-200 border-[#BDBCBC]/70 dark:border-slate-700";
}

export default function PaginaPublicaLandingPage() {
  const params = useParams();
  const searchParams = useSearchParams();
  const slug =
    typeof params?.slug === "string"
      ? params.slug
      : Array.isArray(params?.slug)
      ? params.slug[0]
      : "";

  const urlApi = useMemo(() => obterUrlApi(), []);
  const [lp, setLp] = useState<DadosLandingPage | null>(null);
  const [carregando, setCarregando] = useState(true);
  const [naoEncontrada, setNaoEncontrada] = useState(false);
  const [faqAberto, setFaqAberto] = useState<number | null>(0);

  const utmSource = searchParams?.get("utm_source") || lp?.utmSourcePadrao || "direto";
  const utmCampaign = searchParams?.get("utm_campaign") || lp?.utmCampaignPadrao || slug;

  useEffect(() => {
    if (!slug) return;
    let ativo = true;
    setCarregando(true);
    setNaoEncontrada(false);

    fetch(`${urlApi}/landing-pages/${encodeURIComponent(slug)}`)
      .then((r) => r.json())
      .then((json) => {
        if (!ativo) return;
        if (json?.sucesso && json?.dados) {
          setLp(json.dados);
        } else {
          setNaoEncontrada(true);
        }
      })
      .catch(() => {
        if (ativo) setNaoEncontrada(true);
      })
      .finally(() => {
        if (ativo) setCarregando(false);
      });

    return () => {
      ativo = false;
    };
  }, [slug, urlApi]);

  const registrarConversao = () => {
    if (!lp?.id) return;
    fetch(`${urlApi}/landing-pages/${lp.id}/track`, { method: "POST" }).catch(() => {});
  };

  const montarUrlWhatsapp = (plano?: PlanoVinculadoDTO) => {
    if (plano) {
      const msg = `Olá! Vim pela campanha "${lp?.titulo || slug}" (origem: ${utmSource}) e quero contratar o plano *${plano.nome}* (${plano.velocidadeLabel}) de *${plano.precoFormatado}/mês*.`;
      return `https://wa.me/${WHATSAPP_INTERVIA}?text=${encodeURIComponent(msg)}`;
    }
    const baseMsg =
      lp?.whatsappMensagem ||
      `Olá! Vim pela página "${lp?.titulo || slug}" da Intervia e gostaria de verificar disponibilidade para meu endereço.`;
    const msgCompleta = `${baseMsg} [Campanha: ${utmCampaign} | Origem: ${utmSource}]`;
    return `https://wa.me/${WHATSAPP_INTERVIA}?text=${encodeURIComponent(msgCompleta)}`;
  };

  const diferenciais = useMemo(() => parseJsonSeguro<DiferencialLP>(lp?.diferenciaisJson, []), [lp?.diferenciaisJson]);
  const faqs = useMemo(() => parseJsonSeguro<FaqLP>(lp?.faqJson, []), [lp?.faqJson]);

  if (carregando) {
    return (
      <div className="min-h-screen bg-white dark:bg-[#070B19] flex flex-col">
        <Cabecalho />
        <main className="flex-1 mx-auto max-w-7xl w-full px-4 py-16 space-y-8">
          <div className="h-72 rounded-3xl bg-[#F8FAFC] dark:bg-[#0E152B] animate-pulse" />
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-80 rounded-3xl bg-[#F8FAFC] dark:bg-[#0E152B] animate-pulse" />
            ))}
          </div>
        </main>
        <Rodape />
      </div>
    );
  }

  if (naoEncontrada || !lp) {
    return (
      <div className="min-h-screen bg-white dark:bg-[#070B19] text-[#4A4A49] dark:text-slate-200 flex flex-col">
        <Cabecalho />
        <main className="flex-1 mx-auto max-w-3xl px-4 py-24 text-center">
          <span className="inline-flex rounded-full bg-[#283583]/10 px-4 py-1.5 text-xs font-bold uppercase text-[#283583] dark:text-[#88D1F5]">
            Campanha encerrada ou indisponível
          </span>
          <h1 className="mt-4 text-3xl sm:text-4xl font-bold text-[#283583] dark:text-white">
            Esta oferta não está disponível no momento
          </h1>
          <p className="mt-3 text-base text-[#4A4A49] dark:text-slate-300">
            Conheça todos os nossos planos atualizados de Fibra Óptica e Rádio em Barra do Garças - MT e região.
          </p>
          <div className="mt-8 flex flex-wrap justify-center gap-3">
            <Link
              href="/servicos"
              className="rounded-full bg-[#E40521] hover:bg-[#c5041c] px-6 py-3 text-sm font-bold text-white"
            >
              Ver Todos os Planos
            </Link>
            <Link
              href="/"
              className="rounded-full border border-[#283583] px-6 py-3 text-sm font-bold text-[#283583] dark:text-[#88D1F5]"
            >
              Voltar para a Home
            </Link>
          </div>
        </main>
        <Rodape />
      </div>
    );
  }

  const embed = lp.midiaEmbed;
  const corSelo = lp.corSelo || "#E40521";
  const possuiMidia = Boolean(embed && embed.valido && embed.tipo !== "nenhuma" && embed.embedUrl);

  return (
    <div className="min-h-screen bg-white dark:bg-[#070B19] text-[#4A4A49] dark:text-slate-200 flex flex-col">
      <Cabecalho />

      {/* Faixa de Urgência / Garantia */}
      {lp.mostrarUrgencia && lp.textoUrgencia && (
        <div className="bg-[#283583] text-white text-center px-4 py-2 text-xs sm:text-sm font-semibold">
          <span className="text-[#88D1F5] mr-1.5">●</span>
          {lp.textoUrgencia}
        </div>
      )}

      <main className="flex-1">
        {/* HERO SECTION — Intervia UI 2026 (Light Theme Principal + Contraste WCAG AA) */}
        <section className="relative overflow-hidden bg-gradient-to-b from-[#F8FAFC] via-white to-white dark:from-[#0E152B] dark:via-[#070B19] dark:to-[#070B19] border-b border-slate-200/80 dark:border-slate-800">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-24 right-0 h-80 w-80 rounded-full bg-[#88D1F5]/20 blur-3xl"
          />
          <div className="relative mx-auto max-w-7xl px-4 sm:px-6 py-12 sm:py-16 lg:py-20">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
              {/* Coluna Copy + CTA */}
              <div className={possuiMidia ? "lg:col-span-7" : "lg:col-span-12 max-w-4xl mx-auto text-center"}>
                {lp.badgeTopo && (
                  <span
                    style={{ backgroundColor: `${corSelo}18`, color: corSelo, borderColor: `${corSelo}35` }}
                    className="inline-flex items-center gap-2 rounded-full border px-4 py-1.5 text-xs font-bold uppercase tracking-wider"
                  >
                    {lp.badgeTopo}
                  </span>
                )}

                <h1 className="mt-4 text-3xl sm:text-5xl font-bold text-[#283583] dark:text-white leading-[1.12] tracking-[-0.025em]">
                  {lp.titulo}
                </h1>

                {lp.subtitulo && (
                  <p className="mt-4 text-base sm:text-lg text-[#4A4A49] dark:text-slate-300 leading-relaxed max-w-2xl">
                    {lp.subtitulo}
                  </p>
                )}

                <div
                  className={`mt-7 flex flex-wrap items-center gap-3 ${
                    possuiMidia ? "" : "justify-center"
                  }`}
                >
                  <a
                    href={montarUrlWhatsapp()}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={registrarConversao}
                    className="inline-flex items-center justify-center gap-2 rounded-full bg-[#E40521] hover:bg-[#c5041c] px-7 py-3.5 text-sm sm:text-base font-bold text-white shadow-lg shadow-[#E40521]/20 transition-all hover:-translate-y-0.5"
                  >
                    <span>{lp.textoCta || "Contratar pelo WhatsApp"}</span>
                    <span aria-hidden="true">→</span>
                  </a>

                  {lp.planosVinculados && lp.planosVinculados.length > 0 && (
                    <a
                      href="#planos-oferta"
                      className="inline-flex items-center justify-center rounded-full border border-[#283583] dark:border-[#88D1F5] bg-white dark:bg-[#0E152B] px-6 py-3.5 text-sm sm:text-base font-bold text-[#283583] dark:text-[#88D1F5] hover:bg-[#283583] hover:text-white transition-colors"
                    >
                      Ver Planos e Preços ↓
                    </a>
                  )}
                </div>

                {/* Selos de Confiança */}
                <div
                  className={`mt-6 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs font-semibold text-[#4A4A49] dark:text-slate-400 ${
                    possuiMidia ? "" : "justify-center"
                  }`}
                >
                  <span>✓ Outorga Anatel SCM (Ato nº 2.104/2012)</span>
                  <span>✓ Suporte Técnico Local em Barra do Garças - MT</span>
                  <span>✓ Instalação Ágil</span>
                </div>
              </div>

              {/* Coluna Mídia Dinâmica (Banner, YouTube, Reels 9:16 ou X) */}
              {possuiMidia && embed && (
                <div className="lg:col-span-5 flex justify-center">
                  {embed.tipo === "banner" && (
                    <div className="w-full max-w-md rounded-3xl overflow-hidden border border-[#BDBCBC]/70 dark:border-slate-800 bg-white dark:bg-[#0E152B] shadow-xl">
                      {lp.bannerLink ? (
                        <a href={lp.bannerLink} className="block">
                          <img
                            src={resolverSrc(embed.embedUrl, urlApi)}
                            alt={lp.bannerAlt || lp.titulo}
                            className="w-full aspect-square object-cover"
                          />
                        </a>
                      ) : (
                        <img
                          src={resolverSrc(embed.embedUrl, urlApi)}
                          alt={lp.bannerAlt || lp.titulo}
                          className="w-full aspect-square object-cover"
                        />
                      )}
                    </div>
                  )}

                  {embed.tipo === "youtube" && embed.embedUrl && (
                    <div
                      className={`w-full overflow-hidden rounded-3xl border border-[#BDBCBC]/70 dark:border-slate-800 bg-slate-950 shadow-xl ${
                        embed.proporcao === "9:16" ? "max-w-[320px] aspect-[9/16]" : "aspect-video"
                      }`}
                    >
                      <iframe
                        src={embed.embedUrl}
                        title={lp.titulo}
                        className="w-full h-full border-0"
                        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                        referrerPolicy="strict-origin-when-cross-origin"
                        allowFullScreen
                        loading="lazy"
                      />
                    </div>
                  )}

                  {embed.tipo === "instagram_reels" && embed.embedUrl && (
                    <div className="w-full max-w-[330px] aspect-[9/16] overflow-hidden rounded-3xl border border-[#BDBCBC]/70 dark:border-slate-800 bg-white shadow-xl">
                      <iframe
                        src={embed.embedUrl}
                        title={`Instagram Reel — ${lp.titulo}`}
                        className="w-full h-full border-0"
                        allowTransparency
                        allowFullScreen
                        loading="lazy"
                      />
                    </div>
                  )}

                  {embed.tipo === "x" && embed.embedUrl && (
                    <div className="w-full max-w-[460px] min-h-[380px] overflow-hidden rounded-3xl border border-[#BDBCBC]/70 dark:border-slate-800 bg-white shadow-xl">
                      <iframe
                        src={embed.embedUrl}
                        title={`Post X — ${lp.titulo}`}
                        className="w-full h-[420px] border-0"
                        loading="lazy"
                      />
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        </section>

        {/* VITRINE DE PLANOS DO NICHO (100% BANCO DE DADOS) */}
        {lp.planosVinculados && lp.planosVinculados.length > 0 && (
          <section id="planos-oferta" className="mx-auto max-w-7xl px-4 sm:px-6 py-16">
            <div className="text-center max-w-2xl mx-auto mb-10">
              <p className="text-xs font-bold uppercase tracking-wider text-[#0086CD] dark:text-[#88D1F5]">
                {lp.categoriaPlanos?.nome || "Ofertas Oficiais Intervia"}
              </p>
              <h2 className="mt-1.5 text-3xl sm:text-4xl font-bold text-[#283583] dark:text-white tracking-tight">
                Escolha o plano ideal para você
              </h2>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {lp.planosVinculados.map((plano) => (
                <article
                  key={plano.id}
                  className={`group rounded-3xl border bg-white dark:bg-[#0E152B] overflow-hidden flex flex-col justify-between transition-all duration-200 hover:-translate-y-1 hover:shadow-xl ${
                    plano.destaque
                      ? "border-[#283583] dark:border-[#88D1F5] ring-2 ring-[#283583]/15 shadow-lg"
                      : "border-[#BDBCBC]/80 dark:border-slate-800 shadow-sm"
                  }`}
                >
                  <div>
                    <div className="relative aspect-square w-full overflow-hidden bg-[#F8FAFC] dark:bg-[#070B19] border-b border-slate-100 dark:border-slate-800">
                      <img
                        src={resolverSrc(plano.imagemPath, urlApi)}
                        alt={plano.nome}
                        loading="lazy"
                        className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                      />
                      {plano.destaque && (
                        <span className="absolute top-3 right-3 rounded-full bg-[#E40521] px-3 py-1 text-[11px] font-bold text-white shadow">
                          ★ Mais Vendido
                        </span>
                      )}
                    </div>

                    <div className="p-6">
                      <p className="text-xs font-bold uppercase tracking-wider text-[#0086CD] dark:text-[#88D1F5]">
                        {plano.categoria?.nome || lp.categoriaPlanos?.nome || "Intervia"}
                      </p>
                      <h3 className="mt-1 text-3xl font-bold text-[#283583] dark:text-white tabular-nums">
                        {plano.velocidadeLabel}
                      </h3>
                      <p className="text-sm font-semibold text-[#4A4A49] dark:text-slate-300">{plano.nome}</p>

                      <div className="mt-4 pt-4 border-t border-slate-100 dark:border-slate-800 flex items-baseline gap-1">
                        <span className="text-3xl font-bold text-[#283583] dark:text-white tabular-nums">
                          {plano.precoFormatado}
                        </span>
                        <span className="text-sm text-[#4A4A49] dark:text-slate-400">/mês</span>
                      </div>

                      <div className="mt-4 flex flex-wrap gap-1.5">
                        {plano.beneficios.map((b) => (
                          <span
                            key={b}
                            className={`inline-flex rounded-full border px-2.5 py-1 text-[11px] font-semibold ${estiloBadgeBeneficio(b)}`}
                          >
                            ✓ {b}
                          </span>
                        ))}
                      </div>
                    </div>
                  </div>

                  <div className="px-6 pb-6">
                    <a
                      href={montarUrlWhatsapp(plano)}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={registrarConversao}
                      className={`w-full inline-flex items-center justify-center gap-2 rounded-full px-5 py-3 text-sm font-bold text-white shadow-sm transition-colors ${
                        plano.destaque
                          ? "bg-[#E40521] hover:bg-[#c5041c]"
                          : "bg-[#283583] hover:bg-[#1e2866]"
                      }`}
                    >
                      Contratar no WhatsApp →
                    </a>
                  </div>
                </article>
              ))}
            </div>
          </section>
        )}

        {/* BENEFÍCIOS & DIFERENCIAIS */}
        {diferenciais.length > 0 && (
          <section className="bg-[#F8FAFC] dark:bg-[#0B1021] border-y border-slate-200/80 dark:border-slate-800 py-16">
            <div className="mx-auto max-w-7xl px-4 sm:px-6">
              <div className="text-center max-w-2xl mx-auto mb-10">
                <p className="text-xs font-bold uppercase tracking-wider text-[#0086CD] dark:text-[#88D1F5]">
                  Diferenciais Intervia
                </p>
                <h2 className="mt-1.5 text-3xl font-bold text-[#283583] dark:text-white">
                  Por que escolher a Intervia?
                </h2>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
                {diferenciais.map((dif, idx) => (
                  <div
                    key={idx}
                    className="rounded-3xl border border-[#BDBCBC]/70 dark:border-slate-800 bg-white dark:bg-[#0E152B] p-6 shadow-sm"
                  >
                    <div className="w-10 h-10 rounded-2xl bg-[#283583]/10 dark:bg-[#88D1F5]/15 flex items-center justify-center text-sm font-bold text-[#283583] dark:text-[#88D1F5]">
                      ✓
                    </div>
                    <h3 className="mt-4 text-lg font-bold text-[#283583] dark:text-white">{dif.titulo}</h3>
                    <p className="mt-2 text-sm text-[#4A4A49] dark:text-slate-300 leading-relaxed">
                      {dif.descricao}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </section>
        )}

        {/* CONTEÚDO PERSUASIVO DA CAMPANHA */}
        {lp.conteudoRicoHtml && (
          <section className="mx-auto max-w-4xl px-4 sm:px-6 py-14">
            <div
              className="prose prose-slate dark:prose-invert max-w-none prose-headings:text-[#283583] dark:prose-headings:text-white prose-headings:font-bold prose-a:text-[#0086CD]"
              dangerouslySetInnerHTML={{ __html: lp.conteudoRicoHtml }}
            />
          </section>
        )}

        {/* FAQ RÁPIDO DA CAMPANHA */}
        {lp.mostrarFaq && faqs.length > 0 && (
          <section className="mx-auto max-w-4xl px-4 sm:px-6 pb-16">
            <h2 className="text-2xl sm:text-3xl font-bold text-[#283583] dark:text-white text-center mb-8">
              Dúvidas Frequentes
            </h2>
            <div className="space-y-3">
              {faqs.map((item, idx) => {
                const aberto = faqAberto === idx;
                return (
                  <div
                    key={idx}
                    className="rounded-2xl border border-[#BDBCBC]/70 dark:border-slate-800 bg-white dark:bg-[#0E152B] overflow-hidden"
                  >
                    <button
                      type="button"
                      onClick={() => setFaqAberto(aberto ? null : idx)}
                      className="w-full px-6 py-4 text-left flex items-center justify-between gap-4 font-bold text-[#283583] dark:text-white"
                    >
                      <span>{item.pergunta}</span>
                      <span className="text-xl leading-none text-[#0086CD]">{aberto ? "−" : "+"}</span>
                    </button>
                    {aberto && (
                      <div className="px-6 pb-5 text-sm text-[#4A4A49] dark:text-slate-300 leading-relaxed border-t border-slate-100 dark:border-slate-800 pt-3">
                        {item.resposta}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </section>
        )}

        {/* CTA FINAL DE REFORÇO */}
        <section className="mx-auto max-w-6xl px-4 sm:px-6 pb-20">
          <div className="rounded-3xl bg-[#283583] text-white p-8 sm:p-10 flex flex-col md:flex-row items-start md:items-center justify-between gap-6 shadow-xl">
            <div className="max-w-2xl">
              <p className="text-xs font-bold uppercase tracking-wider text-[#88D1F5]">
                Atendimento Direto Intervia • (66) 9 8413-0316
              </p>
              <h2 className="mt-2 text-2xl sm:text-3xl font-bold text-white">
                Pronto para ter a internet do seu jeito?
              </h2>
              <p className="mt-2 text-sm sm:text-base text-white/85">
                Fale agora com nossa equipe comercial no WhatsApp, confirme a disponibilidade no seu endereço e garanta sua instalação rápida.
              </p>
            </div>
            <a
              href={montarUrlWhatsapp()}
              target="_blank"
              rel="noopener noreferrer"
              onClick={registrarConversao}
              className="rounded-full bg-[#E40521] hover:bg-[#c5041c] px-7 py-4 text-sm sm:text-base font-bold text-white shadow-lg shrink-0 transition-colors"
            >
              {lp.textoCta || "Falar no WhatsApp"} →
            </a>
          </div>
        </section>
      </main>

      {/* Barra Fixa Mobile de Conversão */}
      {lp.mostrarStickyCtaMobile && (
        <div className="sm:hidden fixed bottom-0 inset-x-0 z-30 bg-white/95 dark:bg-[#0E152B]/95 backdrop-blur border-t border-slate-200 dark:border-slate-800 px-4 py-3 shadow-2xl">
          <a
            href={montarUrlWhatsapp()}
            target="_blank"
            rel="noopener noreferrer"
            onClick={registrarConversao}
            className="w-full inline-flex items-center justify-center gap-2 rounded-full bg-[#E40521] hover:bg-[#c5041c] px-5 py-3 text-sm font-bold text-white shadow"
          >
            {lp.textoCta || "Contratar no WhatsApp"} →
          </a>
        </div>
      )}

      <Rodape />
    </div>
  );
}
