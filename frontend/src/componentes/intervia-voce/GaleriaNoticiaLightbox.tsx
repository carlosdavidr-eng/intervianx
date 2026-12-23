"use client";

import React, { useEffect, useMemo, useState } from "react";
import { obterUrlApi } from "@/lib/api";
import { resolverUrlMidia } from "./tipos";

export function GaleriaNoticiaLightbox({
  fotos,
  titulo,
}: {
  fotos: string[];
  titulo: string;
}) {
  const urlApi = useMemo(() => obterUrlApi(), []);
  const [ativoIdx, setAtivoIdx] = useState<number | null>(null);

  useEffect(() => {
    if (ativoIdx === null) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setAtivoIdx(null);
      if (e.key === "ArrowRight") setAtivoIdx((i) => (i === null ? null : (i + 1) % fotos.length));
      if (e.key === "ArrowLeft") setAtivoIdx((i) => (i === null ? null : (i - 1 + fotos.length) % fotos.length));
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [ativoIdx, fotos.length]);

  if (!fotos || fotos.length === 0) return null;

  return (
    <div className="space-y-4">
      <h2 className="text-xl font-bold text-[#283583] dark:text-white">Galeria de Fotos</h2>
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
        {fotos.map((foto, idx) => (
          <button
            key={`${foto}-${idx}`}
            type="button"
            onClick={() => setAtivoIdx(idx)}
            className="group relative aspect-[4/3] rounded-2xl overflow-hidden border border-slate-200 dark:border-slate-800 bg-slate-100"
          >
            <img
              src={resolverUrlMidia(foto, urlApi)}
              alt={`${titulo} — Foto ${idx + 1}`}
              loading="lazy"
              className="h-full w-full object-cover group-hover:scale-105 transition-transform duration-500"
            />
          </button>
        ))}
      </div>

      {ativoIdx !== null && (
        <div
          role="dialog"
          aria-modal="true"
          onClick={() => setAtivoIdx(null)}
          className="fixed inset-0 z-50 bg-black/85 backdrop-blur-sm flex items-center justify-center p-4"
        >
          <div onClick={(e) => e.stopPropagation()} className="relative max-w-4xl w-full">
            <button
              type="button"
              onClick={() => setAtivoIdx(null)}
              aria-label="Fechar galeria"
              className="absolute -top-11 right-0 h-9 w-9 rounded-full bg-white text-[#283583] font-bold"
            >
              ✕
            </button>
            <img
              src={resolverUrlMidia(fotos[ativoIdx], urlApi)}
              alt={`${titulo} — Foto ${ativoIdx + 1}`}
              className="w-full max-h-[80vh] object-contain rounded-2xl"
            />
            {fotos.length > 1 && (
              <div className="mt-3 flex items-center justify-between text-white text-xs font-bold">
                <button
                  type="button"
                  onClick={() => setAtivoIdx((ativoIdx - 1 + fotos.length) % fotos.length)}
                  className="rounded-full bg-white/15 px-4 py-2 hover:bg-white/25"
                >
                  ‹ Anterior
                </button>
                <span>
                  {ativoIdx + 1} / {fotos.length}
                </span>
                <button
                  type="button"
                  onClick={() => setAtivoIdx((ativoIdx + 1) % fotos.length)}
                  className="rounded-full bg-white/15 px-4 py-2 hover:bg-white/25"
                >
                  Próxima ›
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
