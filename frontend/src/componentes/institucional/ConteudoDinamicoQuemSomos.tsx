"use client";

import { useEffect, useMemo, useState } from "react";
import Conteiner from "@/componentes/layout/conteiner";
import { obterUrlApi } from "@/lib/api";

interface PaginaInstitucional {
  titulo: string;
  descricao?: string | null;
  conteudo: string;
}

/**
 * Sanitização defensiva para HTML editorial proveniente do CMS,
 * removendo tags executáveis e atributos de eventos inline (proteção XSS).
 */
function sanitizarHtmlEditorial(html: string): string {
  return html
    .replace(/<(script|iframe|object|embed|style|form)[^>]*>[\s\S]*?<\/\1>/gi, "")
    .replace(/<(script|iframe|object|embed|style|form)[^>]*\/?>/gi, "")
    .replace(/\son[a-z]+\s*=\s*("[^"]*"|'[^']*'|[^\s>]+)/gi, "")
    .replace(/javascript\s*:/gi, "");
}

export default function ConteudoDinamicoQuemSomos() {
  const [pagina, setPagina] = useState<PaginaInstitucional | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    const baseApi = obterUrlApi();

    fetch(`${baseApi}/paginas/quem-somos`, { signal: controller.signal })
      .then((r) => (r.ok ? r.json() : null))
      .then((res) => {
        if (res?.sucesso && res?.dados?.conteudo) {
          setPagina(res.dados);
        }
      })
      .catch(() => {});

    return () => controller.abort();
  }, []);

  const conteudoSeguro = useMemo(() => {
    if (!pagina?.conteudo) return "";
    return sanitizarHtmlEditorial(pagina.conteudo);
  }, [pagina?.conteudo]);

  if (!pagina || !conteudoSeguro) return null;

  return (
    <section className="py-12 md:py-14 bg-white dark:bg-[#060a16] border-b border-slate-200/80 dark:border-white/[0.06]">
      <Conteiner>
        <div className="max-w-7xl mx-auto rounded-2xl p-6 sm:p-8 bg-slate-50/70 dark:bg-[#0a1020]/80 border border-slate-200/90 dark:border-white/[0.08]">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 pb-4 mb-5 border-b border-slate-200/80 dark:border-white/[0.07]">
            <div>
              <span className="inline-block text-[11px] font-semibold uppercase tracking-[0.14em] text-primary-600 dark:text-primary-400">
                Nota Institucional
              </span>
              <h2 className="text-lg sm:text-xl font-heading font-bold tracking-tight text-slate-900 dark:text-white mt-0.5">
                {pagina.titulo}
              </h2>
            </div>
            <span className="text-[11px] font-mono text-slate-500 dark:text-slate-400">
              Documento Oficial • CMS
            </span>
          </div>

          <div
            className="conteudo-quem-somos-cms max-w-none"
            dangerouslySetInnerHTML={{ __html: conteudoSeguro }}
          />
        </div>
      </Conteiner>
    </section>
  );
}
