"use client";

interface BuscaProps {
  placeholder: string;
  valor: string;
  aoMudar: (valor: string) => void;
  rotulo?: string;
}

export default function Busca({ placeholder, valor, aoMudar, rotulo = "Buscar" }: BuscaProps) {
  return (
    <div className="bg-white dark:bg-[#070b18] border border-slate-200/80 dark:border-white/10 rounded-2xl p-4 mb-6 shadow-sm transition-colors">
      <label htmlFor="busca" className="sr-only">
        {rotulo}
      </label>
      <div className="relative max-w-md">
        <span className="absolute inset-y-0 left-0 flex items-center pl-3.5 pointer-events-none text-slate-400">
          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
          </svg>
        </span>
        <input
          id="busca"
          type="search"
          placeholder={placeholder}
          value={valor}
          onChange={(e) => aoMudar(e.target.value)}
          className="w-full pl-10 pr-4 py-2.5 text-xs sm:text-sm font-medium border border-slate-200 dark:border-white/10 rounded-xl bg-slate-50 dark:bg-white/5 text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:border-primary-500 focus:ring-2 focus:ring-primary-500/20 transition-all"
          autoComplete="off"
        />
      </div>
    </div>
  );
}
