import { ReactNode } from "react";

interface CabecalhoPaginaProps {
  titulo: string;
  descricao?: string;
  acao?: ReactNode;
}

export default function CabecalhoPagina({ titulo, descricao, acao }: CabecalhoPaginaProps) {
  return (
    <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 mb-5">
      <div className="min-w-0">
        <h1 className="admin-h1 text-base xl:text-base xl:text-lg font-semibold tracking-tight text-[#283583] dark:text-white leading-snug">
          {titulo}
        </h1>
        {descricao && (
          <p className="admin-subtitle text-xs font-normal text-slate-500 dark:text-slate-400 mt-0.5 leading-snug">
            {descricao}
          </p>
        )}
      </div>
      {acao && <div className="w-full sm:w-auto flex-shrink-0">{acao}</div>}
    </div>
  );
}
