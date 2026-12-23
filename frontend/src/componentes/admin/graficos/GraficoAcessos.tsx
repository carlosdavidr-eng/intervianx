"use client";

import { useState, useEffect } from "react";
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from "recharts";
import { useTemaGraficos } from "@/lib/tema-graficos";

interface PontoAcessos {
  data: string;
  rotulo: string;
  acessos: number;
}

interface GraficoAcessosProps {
  dados: PontoAcessos[];
}

function TooltipCustomizado({
  active,
  payload,
  label,
}: {
  active?: boolean;
  payload?: { value?: number | string; name?: string; color?: string }[];
  label?: string;
}) {
  if (!active || !payload?.length) return null;

  const valor = payload[0]?.value ?? 0;

  return (
    <div className="rounded-xl border border-slate-200 dark:border-white/10 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md px-4 py-3 shadow-xl">
      <p className="text-xs font-semibold text-primary-600 dark:text-primary-300 uppercase tracking-wider">
        {label}
      </p>
      <p className="text-lg xl:text-[22px] font-bold text-slate-900 dark:text-white tabular-nums mt-1">
        {typeof valor === "number" ? valor.toLocaleString("pt-BR") : valor}
        <span className="text-sm font-medium text-slate-500 dark:text-slate-400 ml-1">acessos</span>
      </p>
    </div>
  );
}

export default function GraficoAcessos({ dados }: GraficoAcessosProps) {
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
        Sem dados de acesso no período.
      </div>
    );
  }

  const maximo = Math.max(...dados.map((d) => d.acessos), 1);

  return (
    <div className="h-64">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={dados} margin={{ top: 10, right: 8, left: 0, bottom: 0 }}>
          <defs>
            <linearGradient id="gradAcessos" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#8b5cf6" stopOpacity={0.45} />
              <stop offset="100%" stopColor="#8b5cf6" stopOpacity={0.02} />
            </linearGradient>
            <linearGradient id="gradAcessosLinha" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor="#7c3aed" />
              <stop offset="100%" stopColor="#0891b2" />
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="3 3" stroke={paleta.grade} vertical={false} />
          <XAxis
            dataKey="rotulo"
            tick={{ fill: paleta.textoEixo, fontSize: 11, fontWeight: 500 }}
            axisLine={false}
            tickLine={false}
            interval="preserveStartEnd"
            minTickGap={24}
          />
          <YAxis
            tick={{ fill: paleta.textoEixo, fontSize: 11, fontWeight: 500 }}
            axisLine={false}
            tickLine={false}
            width={34}
            allowDecimals={false}
            domain={[0, maximo]}
          />
          <Tooltip content={<TooltipCustomizado />} cursor={{ stroke: paleta.cursorStroke }} />
          <Area
            type="monotone"
            dataKey="acessos"
            stroke="url(#gradAcessosLinha)"
            strokeWidth={2.5}
            fill="url(#gradAcessos)"
            activeDot={{ r: 5, fill: "#7c3aed", stroke: paleta.bordaPontoAtivo, strokeWidth: 2 }}
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}
