"use client";

import { FormHTMLAttributes, ReactNode } from "react";
import Botao from "./botao";
import Cartao from "./cartao";

interface FormularioProps extends Omit<FormHTMLAttributes<HTMLFormElement>, "onSubmit"> {
  titulo: string;
  descricao?: string;
  acaoTexto?: string;
  aoCancelar?: () => void;
  aoEnviar: (evento: React.FormEvent<HTMLFormElement>) => void;
  carregando?: boolean;
  erro?: string;
  sucesso?: string;
  children: ReactNode;
}

export default function Formulario({
  titulo,
  descricao,
  acaoTexto = "Salvar",
  aoCancelar,
  aoEnviar,
  carregando = false,
  erro = "",
  sucesso = "",
  children,
  ...props
}: FormularioProps) {
  return (
    <Cartao className="p-6 md:p-8" comHover={false}>
      <div className="mb-6">
        <h2 className="text-2xl font-bold text-slate-900 dark:text-white">{titulo}</h2>
        {descricao && <p className="mt-1 text-slate-500 dark:text-ink-300 text-sm">{descricao}</p>}
      </div>

      {erro && (
        <div className="p-4 rounded-xl mb-6 bg-red-500/10 text-red-700 dark:text-red-300 border border-red-500/30" role="alert">
          {erro}
        </div>
      )}

      {sucesso && (
        <div
          className="p-4 rounded-xl mb-6 bg-green-500/10 text-green-700 dark:text-green-300 border border-green-500/30 flex items-center gap-3"
          role="alert"
        >
          <svg className="w-5 h-5 text-green-700 dark:text-green-400 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
          {sucesso}
        </div>
      )}

      <form onSubmit={aoEnviar} noValidate {...props}>
        <div className="space-y-6">{children}</div>

        <div className="mt-8 pt-6 border-t border-slate-200 dark:border-white/10 flex flex-col-reverse sm:flex-row justify-end gap-3">
          {aoCancelar && (
            <Botao type="button" variante="fantasma" onClick={aoCancelar} disabled={carregando}>
              Cancelar
            </Botao>
          )}
          <Botao type="submit" variante="primario" carregando={carregando}>
            {acaoTexto}
          </Botao>
        </div>
      </form>
    </Cartao>
  );
}