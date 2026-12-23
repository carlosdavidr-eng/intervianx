"use client";

import { useState, useEffect } from "react";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Cell,
  Tooltip,
  ResponsiveContainer,
} from "recharts";
import { useTemaGraficos } from "@/lib/tema-graficos";

interface PaginaTop {
  posicao: number;
  caminho: string;
  titulo: string;
  acessos: number;
}

interface GraficoPaginasProps {
  dados: PaginaTop[];
}

const CORES = ["#7c3aed", "#6366f1", "#06b6d4", "#10b981", "#f59e0b", "#ec4899"];

function corPara(indice: number): string {
  return CORES[indice % CORES.length];
}

function abreviarTitulo(titulo: string, maximo = 26): string {
  if (!titulo) return "—";
  const semPrefix = titulo.replace(/^\//, "");
  if (semPrefix.length <= maximo) return semPrefix;
  return `${semPrefix.slice(0, maximo - 3)}...`;
}

function TooltipCustomizado({
  active,
  payload,
}: {
  active?: boolean;
  payload?: { payload?: PaginaTop; value?: number | string }[];
}) {
  if (!active || !payload?.length) return null;

  const item = payload[0]?.payload;
  const valor = payload[0]?.value ?? 0;

  return (
    <div className="rounded-xl border border-slate-200 dark:border-white/10 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md px-4 py-3 shadow-xl max-w-xs">
      <p className="text-xs font-semibold text-primary-600 dark:text-primary-300 uppercase tracking-wider">
        Página
      </p>
      <p className="text-sm font-semibold text-slate-900 dark:text-white mt-1 break-words">
        {item?.caminho}
      </p>
      <p className="text-lg xl:text-[22px] font-bold text-slate-900 dark:text-white tabular-nums mt-2">
        {typeof valor === "number" ? valor.toLocaleString("pt-BR") : valor}
        <span className="text-sm font-medium text-slate-500 dark:text-slate-400 ml-1">acessos</span>
      </p>
    </div>
  );
}

export default function GraficoPaginas({ dados }: GraficoPaginasProps) {
  const [montado, setMontado] = useState(false);
  const paleta = useTemaGraficos();

  useEffect(() => {
    setMontado(true);
  }, []);

  if (!montado) {
    return (
      <div className="h-64 flex items-center justify-center text-slate-500 dark:text-slate-400 text-sm">
        <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-primary-500 mr-2" />
        Carregando gráfico...
      </div>
    );
  }

  if (dados.length === 0) {
    return (
      <div className="h-64 flex items-center justify-center text-slate-500 dark:text-slate-400 text-sm">
        Sem dados de páginas no período.
      </div>
    );
  }

  // Ordena do MAIOR para o MENOR acesso (Top 8 páginas mais acessadas no topo)
  const ordenados = [...dados].sort((a, b) => b.acessos - a.acessos).slice(0, 8);

  return (
    <div className="h-72">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart
          data={ordenados}
          layout="vertical"
          margin={{ top: 0, right: 16, left: 4, bottom: 0 }}
        >
          <XAxis type="number" hide allowDecimals={false} />
          <YAxis
            type="category"
            dataKey="titulo"
            tickFormatter={abreviarTitulo}
            tick={{ fill: paleta.textoEixo, fontSize: 12, fontWeight: 600 }}
            axisLine={false}
            tickLine={false}
            width={170}
          />
          <Tooltip content={<TooltipCustomizado />} cursor={{ fill: paleta.cursorFill }} />
          <Bar dataKey="acessos" radius={[0, 8, 8, 0]} barSize={18}>
            {ordenados.map((_, indice) => (
              <Cell key={indice} fill={corPara(indice)} />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
