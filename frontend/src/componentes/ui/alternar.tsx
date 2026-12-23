"use client";

import { InputHTMLAttributes } from "react";

interface AlternarProps extends Omit<InputHTMLAttributes<HTMLInputElement>, "type"> {
  rotulo: string;
  dica?: string;
}

export default function Alternar({ rotulo, dica, checked, ...props }: AlternarProps) {
  return (
    <label className="flex items-start gap-3 cursor-pointer select-none">
      <input type="checkbox" className="sr-only peer" checked={checked} {...props} />
      <span
        aria-hidden="true"
        className="mt-0.5 w-11 h-6 rounded-full bg-slate-300 dark:bg-ink-700 peer-checked:bg-primary-600 relative transition-colors duration-150 ease-soft after:content-[''] after:absolute after:top-0.5 after:left-0.5 after:w-5 after:h-5 after:rounded-full after:bg-white after:shadow-sm after:transition-transform after:duration-150 after:ease-soft peer-checked:after:translate-x-5 peer-focus-visible:ring-2 peer-focus-visible:ring-primary-500"
      />
      <span>
        <span className="block text-sm font-medium text-slate-900 dark:text-white">{rotulo}</span>
        {dica && <span className="block text-sm text-slate-500 dark:text-ink-400 mt-0.5">{dica}</span>}
      </span>
    </label>
  );
}