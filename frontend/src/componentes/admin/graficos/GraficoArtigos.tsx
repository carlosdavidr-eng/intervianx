"use client";

import { useState, useEffect } from "react";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Cell,
  Tooltip,
  ResponsiveContainer,
} from "recharts";
import { useTemaGraficos } from "@/lib/tema-graficos";

interface ArtigoTop {
  posicao: number;
  slug: string;
  titulo: string;
  cliques: number;
}

interface GraficoArtigosProps {
  dados: ArtigoTop[];
}

const CORES = ["#06b6d4", "#10b981", "#7c3aed", "#f59e0b", "#f43f5e"];

function abreviarTitulo(titulo: string, maximo = 18): string {
  if (!titulo) return "—";
  if (titulo.length <= maximo) return titulo;
  return `${titulo.slice(0, maximo - 3)}...`;
}

function TooltipCustomizado({
  active,
  payload,
}: {
  active?: boolean;
  payload?: { payload?: ArtigoTop; value?: number | string }[];
}) {
  if (!active || !payload?.length) return null;

  const item = payload[0]?.payload;
  const valor = payload[0]?.value ?? 0;

  return (
    <div className="rounded-xl border border-slate-200 dark:border-white/10 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md px-4 py-3 shadow-xl max-w-xs">
      <p className="text-xs font-semibold text-primary-600 dark:text-primary-300 uppercase tracking-wider">
        Assunto / Interesse
      </p>
      <p className="text-sm font-semibold text-slate-900 dark:text-white mt-1 break-words">
        {item?.titulo}
      </p>
      <p className="text-lg xl:text-[22px] font-bold text-slate-900 dark:text-white tabular-nums mt-2">
        {typeof valor === "number" ? valor.toLocaleString("pt-BR") : valor}
        <span className="text-sm font-medium text-slate-500 dark:text-slate-400 ml-1">interações</span>
      </p>
    </div>
  );
}

export default function GraficoArtigos({ dados }: GraficoArtigosProps) {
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
      <div className="h-72 flex items-center justify-center text-slate-500 dark:text-slate-400 text-sm">
        Sem interações registradas no período.
      </div>
    );
  }

  const ordenados = [...dados].sort((a, b) => b.cliques - a.cliques).slice(0, 8);

  return (
    <div className="h-72">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={ordenados} margin={{ top: 10, right: 8, left: 0, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke={paleta.grade} vertical={false} />
          <XAxis
            dataKey="titulo"
            tickFormatter={abreviarTitulo}
            tick={{ fill: paleta.textoEixo, fontSize: 11, fontWeight: 500 }}
            axisLine={false}
            tickLine={false}
            interval={0}
            angle={-20}
            textAnchor="end"
            height={44}
          />
          <YAxis
            tick={{ fill: paleta.textoEixo, fontSize: 11, fontWeight: 500 }}
            axisLine={false}
            tickLine={false}
            width={34}
            allowDecimals={false}
          />
          <Tooltip content={<TooltipCustomizado />} cursor={{ fill: paleta.cursorFill }} />
          <Bar dataKey="cliques" radius={[8, 8, 0, 0]} barSize={28}>
            {ordenados.map((_, indice) => (
              <Cell key={indice} fill={CORES[indice % CORES.length]} />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
