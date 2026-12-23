"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { obterUrlApi } from "@/lib/api";
import { sanitizarHtmlEditorial } from "@/lib/html-seguro";
import type { FaqRicoPublico } from "@/componentes/sac/SacPosVendaPublico";

function resolverMidiaSrc(caminho: string | null | undefined, urlApi: string): string {
  if (!caminho) return "";
  if (caminho.startsWith("http://") || caminho.startsWith("https://")) return caminho;
  if (caminho.startsWith("/uploads/")) {
    return `${urlApi.replace(/\/api\/?$/, "")}${caminho}`;
  }
  return caminho;
}

export function FaqInterativoHome({
  faqsIniciais = [],
}: {
  faqsIniciais?: FaqRicoPublico[];
}) {
  const [faqs, setFaqs] = useState<FaqRicoPublico[]>(faqsIniciais);
  const [buscaFaq, setBuscaFaq] = useState("");
  const [categoriaFaq, setCategoriaFaq] = useState("todas");
  const [faqAbertoId, setFaqAbertoId] = useState<number | null>(
    faqsIniciais[0]?.id ?? null
  );
  const [lightboxImg, setLightboxImg] = useState<{ src: string; alt: string } | null>(null);

  const urlApi = obterUrlApi();

  // Fallback client-side caso o SSR não tenha recebido dados (ex.: cold start)
  useEffect(() => {
    if (faqsIniciais.length > 0) {
      setFaqs(faqsIniciais);
      return;
    }
    let ativo = true;
    fetch(`${urlApi}/sac/faq`)
      .then((r) => (r.ok ? r.json() : null))
      .then((json) => {
        if (!ativo || !Array.isArray(json?.dados)) return;
        setFaqs(json.dados);
        if (json.dados[0]?.id) setFaqAbertoId(json.dados[0].id);
      })
      .catch(() => {});
    return () => {
      ativo = false;
    };
  }, [faqsIniciais, urlApi]);

  const categoriasFaq = useMemo(() => {
    const set = new Set<string>();
    faqs.forEach((f) => {
      if (f.categoria) set.add(f.categoria);
    });
    return Array.from(set);
  }, [faqs]);

  const faqsFiltrados = useMemo(() => {
    const termo = buscaFaq.trim().toLowerCase();
    return faqs.filter((item) => {
      if (categoriaFaq !== "todas" && item.categoria !== categoriaFaq) return false;
      if (!termo) return true;
      return (
        item.pergunta.toLowerCase().includes(termo) ||
        item.respostaCompleta.toLowerCase().includes(termo) ||
        item.categoria.toLowerCase().includes(termo)
      );
    });
  }, [faqs, categoriaFaq, buscaFaq]);

  return (
    <section
      id="faq-completo"
      className="bg-[#F8FAFC] dark:bg-[#0B1021] border-t border-slate-200/80 dark:border-slate-800 py-14 sm:py-20"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 space-y-8">
        {/* Cabeçalho Alinhado */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div className="max-w-2xl">
            <span className="inline-flex items-center rounded-full bg-[#283583]/10 dark:bg-[#88D1F5]/15 px-4 py-1 text-xs font-bold uppercase tracking-wider text-[#283583] dark:text-[#88D1F5]">
              Central de Ajuda Completa • Guia Passo a Passo
            </span>
            <h2 className="mt-2.5 text-3xl sm:text-4xl font-bold text-[#283583] dark:text-white tracking-tight">
              Perguntas Frequentes (FAQ)
            </h2>
            <p className="mt-2 text-sm sm:text-base text-[#4A4A49] dark:text-slate-300">
              Respostas minuciosas com passo a passo, imagens ilustrativas e vídeos explicativos sobre faturas, Wi-Fi
              6G, InterviaTV, HBO Max e Internet Rural.
            </p>
          </div>
          <Link
            href="/sac-duvidas-reclamacoes"
            className="inline-flex items-center gap-2 rounded-full border border-[#283583]/25 dark:border-slate-700 bg-white dark:bg-[#0E152B] px-5 py-2.5 text-xs sm:text-sm font-bold text-[#283583] dark:text-[#88D1F5] hover:bg-[#283583] hover:text-white transition-colors self-start md:self-auto whitespace-nowrap"
          >
            Abrir SAC - Dúvidas e Reclamações →
          </Link>
        </div>

        {/* Barra de Busca + Filtros por Categoria (Dinâmico do Banco) */}
        <div className="rounded-3xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-[#0E152B] p-4 sm:p-5 shadow-sm space-y-4">
          <input
            type="search"
            value={buscaFaq}
            onChange={(e) => setBuscaFaq(e.target.value)}
            placeholder="Pesquisar no FAQ (ex.: 2ª via, PIX, Wi-Fi 6G, HBO Max, luz LOS, fazenda)..."
            aria-label="Pesquisar no FAQ"
            className="w-full rounded-full border border-slate-300 dark:border-slate-700 bg-[#F8FAFC] dark:bg-[#070B19] px-5 py-3 text-sm text-[#283583] dark:text-white placeholder:text-slate-400 focus:bg-white focus:outline-none focus:border-[#283583]"
          />

          <div className="flex items-center gap-2 overflow-x-auto pb-1">
            <button
              type="button"
              onClick={() => setCategoriaFaq("todas")}
              className={`shrink-0 rounded-full px-4 py-2 text-xs font-bold transition-all border ${
                categoriaFaq === "todas"
                  ? "bg-[#283583] text-white border-[#283583]"
                  : "bg-[#F8FAFC] dark:bg-[#070B19] text-[#283583] dark:text-slate-200 border-slate-200 dark:border-slate-700 hover:border-[#283583]"
              }`}
            >
              Todas ({faqs.length})
            </button>
            {categoriasFaq.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setCategoriaFaq(cat)}
                className={`shrink-0 rounded-full px-4 py-2 text-xs font-bold transition-all border ${
                  categoriaFaq === cat
                    ? "bg-[#283583] text-white border-[#283583]"
                    : "bg-[#F8FAFC] dark:bg-[#070B19] text-[#283583] dark:text-slate-200 border-slate-200 dark:border-slate-700 hover:border-[#283583]"
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>

        {/* Lista de Perguntas (100% Dinâmica do Banco) */}
        <div className="space-y-3">
          {faqsFiltrados.length === 0 ? (
            <div className="rounded-3xl border border-dashed border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0E152B] p-10 text-center text-sm text-slate-500">
              Nenhuma pergunta encontrada para essa busca.{" "}
              <Link
                href="/sac-duvidas-reclamacoes"
                className="font-bold text-[#0086CD] hover:underline"
              >
                Fale com nossa equipe pelo SAC →
              </Link>
            </div>
          ) : (
            faqsFiltrados.map((item) => {
              const aberto = faqAbertoId === item.id;
              const imgSrc =
                item.midiaTipo === "imagem" && item.imagemPath
                  ? resolverMidiaSrc(item.imagemPath, urlApi)
                  : null;
              const embed = item.midiaEmbed;

              return (
                <article
                  key={item.id}
                  className={`rounded-3xl border bg-white dark:bg-[#0E152B] overflow-hidden transition-all ${
                    aberto
                      ? "border-[#283583]/40 shadow-md"
                      : "border-slate-200/90 dark:border-slate-800 shadow-sm hover:border-[#283583]/30"
                  }`}
                >
                  <button
                    type="button"
                    aria-expanded={aberto}
                    onClick={() => setFaqAbertoId(aberto ? null : item.id)}
                    className="w-full px-6 py-5 text-left flex items-center justify-between gap-4"
                  >
                    <div>
                      <span className="inline-flex flex-wrap items-center gap-2 text-[10px] font-bold uppercase tracking-wider text-[#0086CD] dark:text-[#88D1F5]">
                        <span>{item.categoria}</span>
                        {item.midiaTipo !== "nenhuma" && (
                          <span className="rounded-full bg-[#283583]/10 dark:bg-[#88D1F5]/15 px-2.5 py-0.5 text-[#283583] dark:text-[#88D1F5]">
                            {item.midiaTipo === "imagem"
                              ? "Com Imagem"
                              : item.midiaTipo === "youtube"
                                ? "Vídeo YouTube"
                                : item.midiaTipo === "instagram_reels"
                                  ? "Reels"
                                  : "Vídeo X"}
                          </span>
                        )}
                      </span>
                      <h3 className="mt-1 text-base sm:text-lg font-bold text-[#283583] dark:text-white">
                        {item.pergunta}
                      </h3>
                    </div>
                    <span className="h-8 w-8 rounded-full bg-[#F8FAFC] dark:bg-[#070B19] border border-slate-200 dark:border-slate-700 flex items-center justify-center text-lg font-bold text-[#283583] dark:text-[#88D1F5] shrink-0">
                      {aberto ? "−" : "+"}
                    </span>
                  </button>

                  {aberto && (
                    <div className="px-6 pb-6 pt-4 border-t border-slate-100 dark:border-slate-800 space-y-5">
                      <div
                        className="space-y-2.5 text-sm sm:text-base text-[#4A4A49] dark:text-slate-300 leading-relaxed [&_ul]:list-disc [&_ul]:pl-5 [&_ol]:list-decimal [&_ol]:pl-5 [&_a]:text-[#0086CD] [&_a]:underline [&_strong]:font-bold"
                        dangerouslySetInnerHTML={{ __html: sanitizarHtmlEditorial(item.respostaCompleta) }}
                      />

                      {imgSrc && (
                        <div className="pt-1">
                          <button
                            type="button"
                            onClick={() => setLightboxImg({ src: imgSrc, alt: item.pergunta })}
                            className="group relative block max-w-md rounded-2xl overflow-hidden border border-slate-200 dark:border-slate-700 shadow-sm"
                          >
                            <img
                              src={imgSrc}
                              alt={item.pergunta}
                              loading="lazy"
                              className="w-full h-auto max-h-72 object-cover group-hover:scale-[1.02] transition-transform"
                            />
                            <span className="absolute bottom-2.5 right-2.5 rounded-full bg-[#283583]/90 text-white px-3 py-1 text-[11px] font-bold shadow">
                              Ampliar imagem 🔍
                            </span>
                          </button>
                        </div>
                      )}

                      {item.midiaTipo === "youtube" && embed?.valido && embed.embedUrl && (
                        <div className="max-w-2xl aspect-video rounded-2xl overflow-hidden border border-slate-200 dark:border-slate-700 shadow-sm bg-black">
                          <iframe
                            src={embed.embedUrl}
                            title={item.pergunta}
                            loading="lazy"
                            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                            allowFullScreen
                            className="w-full h-full border-0"
                          />
                        </div>
                      )}

                      {item.midiaTipo === "instagram_reels" && embed?.valido && embed.embedUrl && (
                        <div className="max-w-[340px] aspect-[9/16] rounded-2xl overflow-hidden border border-slate-200 dark:border-slate-700 shadow-sm bg-white">
                          <iframe
                            src={embed.embedUrl}
                            title={item.pergunta}
                            loading="lazy"
                            allowFullScreen
                            className="w-full h-full border-0"
                          />
                        </div>
                      )}

                      {item.midiaTipo === "x" && embed?.valido && embed.embedUrl && (
                        <div className="max-w-xl rounded-2xl overflow-hidden border border-slate-200 dark:border-slate-700 bg-white">
                          <iframe
                            src={embed.embedUrl}
                            title={item.pergunta}
                            loading="lazy"
                            className="w-full h-[420px] border-0"
                          />
                        </div>
                      )}
                    </div>
                  )}
                </article>
              );
            })
          )}
        </div>
      </div>

      {/* Lightbox de Imagem */}
      {lightboxImg && (
        <div
          role="dialog"
          aria-modal="true"
          onClick={() => setLightboxImg(null)}
          className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative max-w-4xl w-full bg-white dark:bg-[#0E152B] rounded-3xl overflow-hidden shadow-2xl"
          >
            <button
              type="button"
              onClick={() => setLightboxImg(null)}
              aria-label="Fechar imagem"
              className="absolute top-3 right-3 h-9 w-9 rounded-full bg-[#283583] text-white font-bold flex items-center justify-center shadow"
            >
              ✕
            </button>
            <img
              src={lightboxImg.src}
              alt={lightboxImg.alt}
              className="w-full max-h-[82vh] object-contain bg-[#F8FAFC] dark:bg-[#070B19]"
            />
            <div className="px-5 py-3 text-xs font-bold text-[#283583] dark:text-white">
              {lightboxImg.alt}
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
