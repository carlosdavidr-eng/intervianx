"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Cell,
  ResponsiveContainer,
  PieChart,
  Pie,
} from "recharts";
import { useTemaGraficos } from "@/lib/tema-graficos";

export interface DadosCockpitCompleto {
  noticias: {
    total: number;
    publicadas: number;
    rascunhos: number;
    socialAtivos: number;
    socialFixados: number;
    midiaKitAtivos: number;
    porCategoria: { nome: string; total: number }[];
    socialPorPlataforma: { nome: string; total: number }[];
  };
  posVenda: {
    total: number;
    abertas: number;
    emAnalise: number;
    respondidas: number;
    concluidas: number;
    dentroSla: number;
    foraSla: number;
    taxaSla: number;
    porTipo: { nome: string; total: number }[];
    porCategoria: { nome: string; total: number }[];
  };
  speedtest: {
    total: number;
    downloadMedio: number;
    uploadMedio: number;
    pingMedio: number;
    wifiCount: number;
    lanCount: number;
  };
  sugestoesMelhoria: {
    prioridade: "ALTA" | "MEDIA" | "OPORTUNIDADE";
    area: string;
    titulo: string;
    descricao: string;
    acaoTexto: string;
    acaoLink: string;
  }[];
}

const CORES_NOTICIAS = ["#283583", "#0086CD", "#10b981", "#f59e0b", "#7c3aed"];
const CORES_SOCIAL = ["#E1306C", "#E40521", "#1877F2", "#0f172a", "#0A66C2"];
const CORES_POS_VENDA = ["#E40521", "#0086CD", "#10b981", "#f59e0b"];

export default function PainelCockpitCompleto({
  dados,
}: {
  dados: DadosCockpitCompleto;
}) {
  const [montado, setMontado] = useState(false);
  const paleta = useTemaGraficos();

  useEffect(() => {
    setMontado(true);
  }, []);

  if (!montado) return null;

  const { noticias, posVenda, speedtest, sugestoesMelhoria } = dados;

  const dadosSlaPizza = [
    { nome: "No Prazo (24h úteis)", valor: posVenda.dentroSla, cor: "#10b981" },
    { nome: "Fora do SLA", valor: posVenda.foraSla, cor: "#E40521" },
  ].filter((d) => d.valor > 0);

  return (
    <div className="space-y-8">
      {/* ================================================================= */}
      {/* BLOCO A: SUGESTÕES INTELIGENTES DE MELHORIA (ACIONÁVEIS)          */}
      {/* ================================================================= */}
      <section className="rounded-3xl border border-slate-200/90 dark:border-white/10 bg-white dark:bg-[#070b18] p-6 sm:p-8 shadow-sm">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-6">
          <div>
            <span className="inline-flex items-center rounded-full bg-[#283583]/10 dark:bg-[#88D1F5]/15 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-[#283583] dark:text-[#88D1F5]">
              Inteligência Operacional Intervia
            </span>
            <h2 className="mt-2 text-sm font-extrabold text-[#283583] dark:text-white">
              Sugestões Automáticas de Melhoria
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Recomendações geradas em tempo real a partir dos dados de Pós-Venda, Notícias, Speedtest e SEO.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {sugestoesMelhoria.map((s, idx) => {
            const badgeStyle =
              s.prioridade === "ALTA"
                ? "bg-red-50 text-[#E40521] border-red-200 dark:bg-red-500/15 dark:text-red-300 dark:border-red-500/30"
                : s.prioridade === "MEDIA"
                  ? "bg-amber-50 text-amber-800 border-amber-200 dark:bg-amber-500/15 dark:text-amber-300 dark:border-amber-500/30"
                  : "bg-sky-50 text-[#0086CD] border-sky-200 dark:bg-sky-500/15 dark:text-[#88D1F5] dark:border-sky-500/30";

            return (
              <div
                key={`${s.titulo}-${idx}`}
                className="flex flex-col justify-between rounded-2xl border border-slate-200/80 dark:border-white/10 bg-[#F8FAFC] dark:bg-white/[0.02] p-5 hover:border-[#283583]/35 transition-all"
              >
                <div>
                  <div className="flex items-center justify-between gap-2 mb-2.5">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                      {s.area}
                    </span>
                    <span className={`rounded-full border px-2.5 py-0.5 text-[10px] font-bold ${badgeStyle}`}>
                      {s.prioridade === "ALTA"
                        ? "Prioridade Alta"
                        : s.prioridade === "MEDIA"
                          ? "Atenção"
                          : "Oportunidade"}
                    </span>
                  </div>
                  <h3 className="text-sm font-bold text-[#283583] dark:text-white leading-snug">
                    {s.titulo}
                  </h3>
                  <p className="mt-1.5 text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                    {s.descricao}
                  </p>
                </div>

                <Link
                  href={s.acaoLink}
                  className="mt-4 inline-flex items-center text-xs font-bold text-[#0086CD] dark:text-[#88D1F5] hover:underline"
                >
                  {s.acaoTexto}
                </Link>
              </div>
            );
          })}
        </div>
      </section>

      {/* ================================================================= */}
      {/* BLOCO B: INTERVIA E VOCÊ — NOTÍCIAS, EVENTOS & MURAL SOCIAL      */}
      {/* ================================================================= */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 className="text-sm font-extrabold text-[#283583] dark:text-white">
              Intervia e Você — Notícias Postadas &amp; Mural Social
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Distribuição editorial por categoria, publicações nas redes e Central de Imprensa
            </p>
          </div>
          <Link
            href="/admin/intervia-e-voce"
            className="rounded-full bg-[#283583] hover:bg-[#1e2866] px-4 py-2 text-xs font-bold text-white transition-colors"
          >
            Gerenciar Intervia e Você →
          </Link>
        </div>

        {/* Mini KPIs Notícias & Social */}
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
          <div className="rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#070b18] p-4">
            <p className="text-[11px] font-semibold text-slate-500">Notícias Publicadas</p>
            <p className="mt-1 text-lg xl:text-[22px] font-extrabold text-[#283583] dark:text-white tabular-nums">
              {noticias.publicadas}
            </p>
          </div>
          <div className="rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#070b18] p-4">
            <p className="text-[11px] font-semibold text-slate-500">Em Rascunho</p>
            <p className="mt-1 text-lg xl:text-[22px] font-extrabold text-amber-600 tabular-nums">
              {noticias.rascunhos}
            </p>
          </div>
          <div className="rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#070b18] p-4">
            <p className="text-[11px] font-semibold text-slate-500">Posts Sociais Ativos</p>
            <p className="mt-1 text-lg xl:text-[22px] font-extrabold text-[#0086CD] dark:text-[#88D1F5] tabular-nums">
              {noticias.socialAtivos}
            </p>
          </div>
          <div className="rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#070b18] p-4">
            <p className="text-[11px] font-semibold text-slate-500">Fixados no Topo</p>
            <p className="mt-1 text-lg xl:text-[22px] font-extrabold text-emerald-600 tabular-nums">
              {noticias.socialFixados} / 3
            </p>
          </div>
          <div className="col-span-2 sm:col-span-1 rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#070b18] p-4">
            <p className="text-[11px] font-semibold text-slate-500">Mídia Kit (Imprensa)</p>
            <p className="mt-1 text-lg xl:text-[22px] font-extrabold text-[#283583] dark:text-white tabular-nums">
              {noticias.midiaKitAtivos}
            </p>
          </div>
        </div>

        {/* 2 Gráficos Lado a Lado: Notícias por Categoria + Posts Sociais por Plataforma */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="rounded-3xl border border-slate-200/90 dark:border-white/10 bg-white dark:bg-[#070b18] p-6 shadow-sm">
            <h3 className="text-sm font-extrabold text-[#283583] dark:text-white">
              Notícias &amp; Eventos por Categoria
            </h3>
            <p className="text-xs text-slate-500 mb-4">Volume de publicações editoriais no portal</p>
            {noticias.porCategoria.length === 0 ? (
              <div className="h-56 flex items-center justify-center text-xs text-slate-400">
                Nenhuma notícia cadastrada.
              </div>
            ) : (
              <div className="h-56">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={noticias.porCategoria} layout="vertical" margin={{ top: 0, right: 20, left: 4, bottom: 0 }}>
                    <XAxis type="number" allowDecimals={false} hide />
                    <YAxis
                      type="category"
                      dataKey="nome"
                      width={150}
                      tick={{ fill: paleta.textoEixo, fontSize: 12, fontWeight: 600 }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <Tooltip cursor={{ fill: paleta.cursorFill }} />
                    <Bar dataKey="total" name="Publicações" radius={[0, 8, 8, 0]} barSize={20}>
                      {noticias.porCategoria.map((_, i) => (
                        <Cell key={i} fill={CORES_NOTICIAS[i % CORES_NOTICIAS.length]} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}
          </div>

          <div className="rounded-3xl border border-slate-200/90 dark:border-white/10 bg-white dark:bg-[#070b18] p-6 shadow-sm">
            <h3 className="text-sm font-extrabold text-[#283583] dark:text-white">
              Carrossel Social por Plataforma
            </h3>
            <p className="text-xs text-slate-500 mb-4">Distribuição das postagens no Mural Vivo</p>
            {noticias.socialPorPlataforma.length === 0 ? (
              <div className="h-56 flex items-center justify-center text-xs text-slate-400">
                Nenhuma postagem social cadastrada.
              </div>
            ) : (
              <div className="h-56">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={noticias.socialPorPlataforma} margin={{ top: 10, right: 12, left: 0, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke={paleta.grade} vertical={false} />
                    <XAxis
                      dataKey="nome"
                      tick={{ fill: paleta.textoEixo, fontSize: 12, fontWeight: 600 }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <YAxis
                      allowDecimals={false}
                      tick={{ fill: paleta.textoEixo, fontSize: 11 }}
                      axisLine={false}
                      tickLine={false}
                      width={28}
                    />
                    <Tooltip cursor={{ fill: paleta.cursorFill }} />
                    <Bar dataKey="total" name="Posts" radius={[8, 8, 0, 0]} barSize={32}>
                      {noticias.socialPorPlataforma.map((_, i) => (
                        <Cell key={i} fill={CORES_SOCIAL[i % CORES_SOCIAL.length]} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* ================================================================= */}
      {/* BLOCO C: ATENDIMENTO PÓS-VENDA & SLA (24H ÚTEIS) + SPEEDTEST      */}
      {/* ================================================================= */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 className="text-sm font-extrabold text-[#283583] dark:text-white">
              Atendimento Pós-Venda (SAC &amp; SLA 24h) e Qualidade de Rede
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Monitoramento de reclamações, dúvidas, elogios, cumprimento de SLA e medições de velocidade
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Link
              href="/admin/pos-venda"
              className="rounded-full bg-[#283583] hover:bg-[#1e2866] px-4 py-2 text-xs font-bold text-white transition-colors"
            >
              Central de Pós-Venda →
            </Link>
            <Link
              href="/admin/speedtest"
              className="rounded-full border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#070b18] px-4 py-2 text-xs font-bold text-[#283583] dark:text-[#88D1F5]"
            >
              Logs Speedtest →
            </Link>
          </div>
        </div>

        {/* Mini KPIs Pós-Venda & Speedtest */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
          <div className="rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#070b18] p-4">
            <p className="text-[11px] font-semibold text-slate-500">Manifestações</p>
            <p className="mt-1 text-lg xl:text-[22px] font-extrabold text-[#283583] dark:text-white tabular-nums">
              {posVenda.total}
            </p>
          </div>
          <div className="rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#070b18] p-4">
            <p className="text-[11px] font-semibold text-slate-500">Em Aberto / Análise</p>
            <p className="mt-1 text-lg xl:text-[22px] font-extrabold text-amber-600 tabular-nums">
              {posVenda.abertas + posVenda.emAnalise}
            </p>
          </div>
          <div className="rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#070b18] p-4">
            <p className="text-[11px] font-semibold text-slate-500">Cumprimento SLA 24h</p>
            <p className="mt-1 text-lg xl:text-[22px] font-extrabold text-emerald-600 tabular-nums">
              {posVenda.taxaSla}%
            </p>
          </div>
          <div className="rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#070b18] p-4">
            <p className="text-[11px] font-semibold text-slate-500">Testes de Velocidade</p>
            <p className="mt-1 text-lg xl:text-[22px] font-extrabold text-[#0086CD] dark:text-[#88D1F5] tabular-nums">
              {speedtest.total}
            </p>
          </div>
          <div className="rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#070b18] p-4">
            <p className="text-[11px] font-semibold text-slate-500">Download Médio</p>
            <p className="mt-1 text-lg xl:text-[22px] font-extrabold text-[#283583] dark:text-white tabular-nums">
              {speedtest.downloadMedio} <span className="text-xs font-semibold">Mbps</span>
            </p>
          </div>
          <div className="rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#070b18] p-4">
            <p className="text-[11px] font-semibold text-slate-500">Ping Médio</p>
            <p className="mt-1 text-lg xl:text-[22px] font-extrabold text-emerald-600 tabular-nums">
              {speedtest.pingMedio} <span className="text-xs font-semibold">ms</span>
            </p>
          </div>
        </div>

        {/* 2 Gráficos Pós-Venda: Por Tipo + Desempenho SLA */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="rounded-3xl border border-slate-200/90 dark:border-white/10 bg-white dark:bg-[#070b18] p-6 shadow-sm">
            <h3 className="text-sm font-extrabold text-[#283583] dark:text-white">
              Atendimentos Pós-Venda por Tipo
            </h3>
            <p className="text-xs text-slate-500 mb-4">Reclamações, Dúvidas, Elogios e Sugestões no período</p>
            <div className="h-56">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={posVenda.porTipo} margin={{ top: 10, right: 12, left: 0, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke={paleta.grade} vertical={false} />
                  <XAxis
                    dataKey="nome"
                    tick={{ fill: paleta.textoEixo, fontSize: 12, fontWeight: 600 }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <YAxis
                    allowDecimals={false}
                    tick={{ fill: paleta.textoEixo, fontSize: 11 }}
                    axisLine={false}
                    tickLine={false}
                    width={28}
                  />
                  <Tooltip cursor={{ fill: paleta.cursorFill }} />
                  <Bar dataKey="total" name="Registros" radius={[8, 8, 0, 0]} barSize={36}>
                    {posVenda.porTipo.map((_, i) => (
                      <Cell key={i} fill={CORES_POS_VENDA[i % CORES_POS_VENDA.length]} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="rounded-3xl border border-slate-200/90 dark:border-white/10 bg-white dark:bg-[#070b18] p-6 shadow-sm">
            <h3 className="text-sm font-extrabold text-[#283583] dark:text-white">
              Desempenho de SLA (24h Úteis — Escala 5×7)
            </h3>
            <p className="text-xs text-slate-500 mb-4">
              Proporção de atendimentos dentro do prazo vs. fora do SLA
            </p>
            {dadosSlaPizza.length === 0 ? (
              <div className="h-56 flex flex-col items-center justify-center text-center gap-2">
                <span className="rounded-full bg-emerald-50 border border-emerald-200 px-4 py-1.5 text-xs font-bold text-emerald-700">
                  ✓ 100% Dentro do SLA — Nenhuma pendência no período
                </span>
                <p className="text-xs text-slate-400">
                  Assim que novas manifestações forem registradas em /sac-duvidas-reclamacoes, o gráfico será atualizado aqui.
                </p>
              </div>
            ) : (
              <div className="h-56 flex items-center justify-center">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={dadosSlaPizza}
                      dataKey="valor"
                      nameKey="nome"
                      cx="50%"
                      cy="50%"
                      innerRadius={52}
                      outerRadius={82}
                      paddingAngle={4}
                    >
                      {dadosSlaPizza.map((entry, idx) => (
                        <Cell key={idx} fill={entry.cor} />
                      ))}
                    </Pie>
                    <Tooltip />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}
