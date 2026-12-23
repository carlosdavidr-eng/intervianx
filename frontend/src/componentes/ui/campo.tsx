"use client";

import { InputHTMLAttributes, TextareaHTMLAttributes, SelectHTMLAttributes, forwardRef } from "react";

interface CampoBaseProps {
  rotulo: string;
  nome: string;
  erro?: string;
  dica?: string;
  invalido?: boolean;
  disabled?: boolean;
  className?: string;
}

interface CampoInputProps extends CampoBaseProps, InputHTMLAttributes<HTMLInputElement> {
  tipo?: "input";
}

interface CampoTextareaProps extends CampoBaseProps, TextareaHTMLAttributes<HTMLTextAreaElement> {
  tipo: "textarea";
}

interface CampoSelectProps extends CampoBaseProps, SelectHTMLAttributes<HTMLSelectElement> {
  tipo: "select";
  opcoes: { valor: string; rotulo: string }[];
}

type CampoProps = CampoInputProps | CampoTextareaProps | CampoSelectProps;

const Campo = forwardRef<HTMLElement, CampoProps>((props, ref) => {
  const { rotulo, nome, erro, dica, invalido = false, disabled, className = "", ...rest } = props;

  const classesBase = `
    w-full px-4 py-2.5 border rounded-lg
    bg-white dark:bg-ink-800/80 text-slate-900 dark:text-white
    transition-all duration-150 ease-soft
    focus:border-primary-500 focus:ring-2 focus:ring-primary-500/20 focus:ring-offset-0
    hover:border-primary-500/50
    disabled:opacity-50 disabled:bg-slate-100 dark:disabled:bg-ink-800 disabled:cursor-not-allowed
    placeholder:text-slate-400 dark:placeholder:text-ink-400
    ${invalido || erro ? "border-red-500 focus:border-red-500 focus:ring-red-500" : "border-slate-200 dark:border-white/10"}
    ${className}
  `;

  return (
    <div className="space-y-1">
      <label htmlFor={nome} className="block text-sm font-medium text-slate-700 dark:text-ink-200">
        {rotulo}
      </label>

      {"tipo" in props && props.tipo === "textarea" ? (
        <textarea
          id={nome}
          name={nome}
          ref={ref as React.Ref<HTMLTextAreaElement>}
          className={classesBase}
          disabled={disabled}
          {...(rest as TextareaHTMLAttributes<HTMLTextAreaElement>)}
        />
      ) : "tipo" in props && props.tipo === "select" ? (
        <select
          id={nome}
          name={nome}
          ref={ref as React.Ref<HTMLSelectElement>}
          className={`${classesBase} bg-slate-100 dark:bg-ink-800 text-slate-900 dark:text-white`}
          disabled={disabled}
          {...(rest as SelectHTMLAttributes<HTMLSelectElement>)}
        >
          {props.opcoes?.map((opcao) => (
            <option key={opcao.valor} value={opcao.valor}>
              {opcao.rotulo}
            </option>
          ))}
        </select>
      ) : (
        <input
          id={nome}
          name={nome}
          ref={ref as React.Ref<HTMLInputElement>}
          className={classesBase}
          disabled={disabled}
          {...(rest as InputHTMLAttributes<HTMLInputElement>)}
        />
      )}

      {erro && <p className="text-sm text-red-700 dark:text-red-400">{erro}</p>}
      {dica && !erro && <p className="text-sm text-slate-500 dark:text-ink-400">{dica}</p>}
    </div>
  );
});

Campo.displayName = "Campo";

export default Campo;
