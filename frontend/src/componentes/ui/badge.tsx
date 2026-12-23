import { HTMLAttributes } from "react";

type Variante = "sucesso" | "erro" | "atencao" | "aviso" | "informacao" | "info" | "neutro";

interface BadgeProps extends HTMLAttributes<HTMLSpanElement> {
  variante?: Variante;
  children: React.ReactNode;
}

const classesVariante: Record<Variante, string> = {
  sucesso:
    "bg-emerald-50 text-emerald-800 border border-emerald-200 dark:bg-emerald-500/10 dark:text-emerald-400 dark:border-emerald-500/20",
  erro:
    "bg-rose-50 text-rose-800 border border-rose-200 dark:bg-rose-500/10 dark:text-rose-400 dark:border-rose-500/20",
  atencao:
    "bg-amber-50 text-amber-900 border border-amber-200 dark:bg-amber-500/10 dark:text-amber-400 dark:border-amber-500/20",
  aviso:
    "bg-amber-50 text-amber-900 border border-amber-200 dark:bg-amber-500/10 dark:text-amber-400 dark:border-amber-500/20",
  informacao:
    "bg-blue-50 text-blue-800 border border-blue-200 dark:bg-blue-500/10 dark:text-blue-400 dark:border-blue-500/20",
  info:
    "bg-blue-50 text-blue-800 border border-blue-200 dark:bg-blue-500/10 dark:text-blue-400 dark:border-blue-500/20",
  neutro:
    "bg-slate-100 text-slate-700 border border-slate-200 dark:bg-white/10 dark:text-ink-200 dark:border-white/10",
};

export default function Badge({ variante = "neutro", children, className = "", ...props }: BadgeProps) {
  return (
    <span
      className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold ${classesVariante[variante]} ${className}`}
      {...props}
    >
      {children}
    </span>
  );
}