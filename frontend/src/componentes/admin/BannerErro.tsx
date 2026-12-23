interface BannerErroProps {
  mensagem: string;
  aoTentarNovamente: () => void;
}

export default function BannerErro({ mensagem, aoTentarNovamente }: BannerErroProps) {
  return (
    <div
      className="p-4 rounded-2xl mb-6 bg-rose-50 dark:bg-rose-500/10 text-rose-800 dark:text-rose-300 border border-rose-200 dark:border-rose-500/30 flex flex-col sm:flex-row sm:items-center gap-3 justify-between shadow-sm transition-colors"
      role="alert"
    >
      <div className="flex items-center gap-2.5">
        <svg className="w-5 h-5 text-rose-500 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
        </svg>
        <p className="font-semibold text-xs sm:text-sm">{mensagem}</p>
      </div>
      <button
        type="button"
        onClick={aoTentarNovamente}
        className="text-xs font-bold px-3 py-1.5 rounded-lg bg-rose-100 dark:bg-rose-500/20 text-rose-900 dark:text-rose-200 hover:bg-rose-200 dark:hover:bg-rose-500/30 transition-all shrink-0"
      >
        Tentar Novamente
      </button>
    </div>
  );
}
