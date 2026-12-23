"use client";

import { ReactNode } from "react";
import CabecalhoPagina from "./CabecalhoPagina";
import BannerErro from "./BannerErro";
import Busca from "./Busca";
import EstadoVazio from "./EstadoVazio";
import Skeleton from "@/componentes/ui/skeleton";

export interface ColunaAdmin<T> {
  rotulo: string;
  render: (item: T) => ReactNode;
  alinhamento?: "esquerda" | "direita";
}

interface ListaAdminProps<T> {
  titulo: string;
  descricao?: string;
  acao?: ReactNode;
  colunas: ColunaAdmin<T>[];
  itens: T[];
  chaveItem: (item: T) => string | number;
  carregando: boolean;
  erro: string;
  busca: string;
  placeholderBusca: string;
  aoBuscar: (valor: string) => void;
  aoTentarNovamente: () => void;
  iconeVazio?: ReactNode;
  textoVazio: string;
  descricaoVazia: string;
  textoVazioBusca: string;
  descricaoVaziaBusca: string;
}

export default function ListaAdmin<T>({
  titulo,
  descricao,
  acao,
  colunas,
  itens,
  chaveItem,
  carregando,
  erro,
  busca,
  placeholderBusca,
  aoBuscar,
  aoTentarNovamente,
  iconeVazio,
  textoVazio,
  descricaoVazia,
  textoVazioBusca,
  descricaoVaziaBusca,
}: ListaAdminProps<T>) {
  return (
    <>
      <CabecalhoPagina titulo={titulo} descricao={descricao} acao={acao} />

      {erro && <BannerErro mensagem={erro} aoTentarNovamente={aoTentarNovamente} />}

      <Busca placeholder={placeholderBusca} valor={busca} aoMudar={aoBuscar} />

      {carregando ? (
        <div className="rounded-3xl bg-white dark:bg-[#070b18] border border-slate-200/80 dark:border-white/10 p-6 space-y-4 shadow-sm">
          {[1, 2, 3, 4, 5].map((i) => (
            <div key={i} className="flex gap-4 items-center">
              <Skeleton largura="w-1/3" altura="h-5" />
              <Skeleton largura="w-1/4" altura="h-5" />
              <Skeleton largura="w-20" altura="h-5" />
            </div>
          ))}
        </div>
      ) : itens.length === 0 ? (
        <EstadoVazio
          icone={iconeVazio}
          titulo={busca ? textoVazioBusca : textoVazio}
          descricao={busca ? descricaoVaziaBusca : descricaoVazia}
        />
      ) : (
        <>
          {/* Versão Mobile UI/UX Pro Max (< 768px) */}
          <div className="md:hidden space-y-3">
            {itens.map((item) => {
              const primeiraColuna = colunas[0];
              const ultimaColuna = colunas.length > 1 ? colunas[colunas.length - 1] : null;
              const colunasMeio = colunas.slice(1, ultimaColuna ? -1 : undefined);

              return (
                <article
                  key={chaveItem(item)}
                  className="rounded-[20px] bg-white dark:bg-[#0E152B] border border-slate-200/90 dark:border-slate-800 shadow-[0_8px_24px_-12px_rgba(40,53,131,0.14)] overflow-hidden"
                >
                  {primeiraColuna && (
                    <div className="p-4 pb-3 border-b border-slate-100 dark:border-slate-800/80">
                      <span className="block text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-1">
                        {primeiraColuna.rotulo}
                      </span>
                      <div className="text-sm font-bold text-[#283583] dark:text-white">
                        {primeiraColuna.render(item)}
                      </div>
                    </div>
                  )}

                  {colunasMeio.length > 0 && (
                    <div className="p-4 py-3 grid grid-cols-2 gap-2">
                      {colunasMeio.map((coluna, idx) => (
                        <div
                          key={idx}
                          className="rounded-2xl bg-[#F8FAFC] dark:bg-[#070B19]/80 border border-slate-100 dark:border-slate-800/80 px-3 py-2"
                        >
                          <span className="block text-[10px] font-bold uppercase tracking-wider text-slate-400">
                            {coluna.rotulo}
                          </span>
                          <div className="mt-1 text-xs font-semibold text-slate-700 dark:text-slate-200 break-words">
                            {coluna.render(item)}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}

                  {ultimaColuna && (
                    <div className="px-3.5 py-2.5 bg-[#F8FAFC]/90 dark:bg-[#070B19]/60 border-t border-slate-100 dark:border-slate-800/80 flex items-center justify-between gap-2">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                        {ultimaColuna.rotulo}
                      </span>
                      <div className="flex items-center gap-2 flex-wrap justify-end">
                        {ultimaColuna.render(item)}
                      </div>
                    </div>
                  )}
                </article>
              );
            })}

            <div className="px-2 pt-1 flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
              <span>
                Total: <strong className="text-[#283583] dark:text-white font-bold">{itens.length}</strong> registro(s)
              </span>
              <span className="font-mono text-[10px]">Intervia UI 2026</span>
            </div>
          </div>

          {/* Versão Desktop (>= 768px) */}
          <div className="hidden md:block rounded-3xl bg-white dark:bg-[#070b18] border border-slate-200/80 dark:border-white/10 shadow-sm overflow-hidden transition-colors">
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-slate-50 dark:bg-white/[0.03] border-b border-slate-200/80 dark:border-white/10">
                  <tr>
                    {colunas.map((coluna, indice) => (
                      <th
                        key={indice}
                        className={`px-3.5 xl:px-5 py-3.5 text-[11px] font-mono font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 whitespace-nowrap ${
                          coluna.alinhamento === "direita" ? "text-right" : "text-left"
                        }`}
                      >
                        {coluna.rotulo}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-white/5">
                  {itens.map((item) => (
                    <tr
                      key={chaveItem(item)}
                      className="hover:bg-slate-50/80 dark:hover:bg-white/[0.02] transition-colors"
                    >
                      {colunas.map((coluna, indice) => (
                        <td
                          key={indice}
                          className={`px-3.5 xl:px-5 py-3.5 text-xs sm:text-sm font-medium text-slate-700 dark:text-slate-200 ${
                            coluna.alinhamento === "direita" ? "text-right whitespace-nowrap" : ""
                          }`}
                        >
                          {coluna.render(item)}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="px-6 py-3 border-t border-slate-200/80 dark:border-white/10 bg-slate-50/50 dark:bg-white/[0.01] flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
              <span>
                Total: <strong className="text-slate-900 dark:text-white font-bold">{itens.length}</strong> registro(s) listado(s)
              </span>
              <span className="font-mono text-[11px]">Padrão Spatial Glass 2026</span>
            </div>
          </div>
        </>
      )}
    </>
  );
}
