"use client";

import { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import AdminLayout from "@/componentes/AdminLayout";
import { obterUrlApi } from "@/lib/api";
import { useTemaGraficos } from "@/lib/tema-graficos";
import {
  IconeGraficoLinha,
  IconeVisualizacao,
  IconeClique,
  IconeTrofeu,
  IconeRaio,
  IconeFiltro,
} from "@/componentes/ui/IconesServicos";
import {
  IconeVoltar,
  IconeCalendario,
  IconeEngrenagem,
} from "@/componentes/ui/IconesLGPD";

import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  Legend,
  AreaChart,
  Area,
  PieChart,
  Pie,
  Cell,
  CartesianGrid,
} from "recharts";

interface DadosAnalytics {
  periodo: {
    dataInicio: string;
    dataFim: string;
    totalRegistros: number;
  };
  kpis: {
    totalVisualizacoes: number;
    totalCliques: number;
    taxaConversaoGeral: string;
    servicoCampeaoCliques: {
      id: number;
      titulo: string;
      categoria: string;
      cliques: number;
      visualizacoes: number;
      taxaConversao: string;
    } | null;
    servicoCampeaoVisualizacoes: {
      id: number;
      titulo: string;
      categoria: string;
      visualizacoes: number;
      cliques: number;
      taxaConversao: string;
    } | null;
  };
  rankingServicos: Array<{
    id: number;
    titulo: string;
    categoria: string;
    visualizacoes: number;
    cliques: number;
    taxaConversao: string;
  }>;
  serieTemporalDias: Array<{
    data: string;
    visualizacoes: number;
    cliques: number;
  }>;
  distribuicaoHorariosPico: Array<{
    hora: string;
    visualizacoes: number;
    cliques: number;
  }>;
  distribuicaoCategorias: Array<{
    categoria: string;
    visualizacoes: number;
    cliques: number;
  }>;
}

const CORES_DONUT = ["#6366f1", "#06b6d4", "#10b981", "#f59e0b", "#ec4899", "#8b5cf6", "#3b82f6"];

export default function AdminServicosAnalyticsPage() {
  const paletaGrafico = useTemaGraficos();
  const [analytics, setAnalytics] = useState<DadosAnalytics | null>(null);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState<string | null>(null);

  // Filtros de Data no padrão brasileiro DD/MM/YYYY
  const hoje = new Date();
  const trintaDiasAtras = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);

  const formatarDataInput = (d: Date) => {
    const dia = String(d.getDate()).padStart(2, "0");
    const mes = String(d.getMonth() + 1).padStart(2, "0");
    const ano = d.getFullYear();
    return `${dia}/${mes}/${ano}`;
  };

  const [dataInicio, setDataInicio] = useState(formatarDataInput(trintaDiasAtras));
  const [dataFim, setDataFim] = useState(formatarDataInput(hoje));

  const carregarAnalytics = useCallback(async (dInicio = dataInicio, dFim = dataFim) => {
    setCarregando(true);
    setErro(null);
    const token = localStorage.getItem("token");
    const urlApi = obterUrlApi();

    try {
      const res = await fetch(
        `${urlApi}/admin/servicos/analytics?data_inicio=${encodeURIComponent(
          dInicio
        )}&data_fim=${encodeURIComponent(dFim)}`,
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      const data = await res.json();
      if (res.ok && data.sucesso) {
        setAnalytics(data.dados);
      } else {
        setErro(data.erro?.mensagem || "Erro ao carregar telemetria de serviços.");
      }
    } catch {
      setErro("Falha de conexão ao carregar analytics.");
    } finally {
      setCarregando(false);
    }
  }, [dataInicio, dataFim]);

  useEffect(() => {
    carregarAnalytics();
  }, [carregarAnalytics]);

  const aplicarFiltroRapido = (tipo: string) => {
    const agora = new Date();
    let inicio = new Date();

    if (tipo === "HOJE") {
      inicio = new Date();
    } else if (tipo === "7_DIAS") {
      inicio = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
    } else if (tipo === "30_DIAS") {
      inicio = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
    } else if (tipo === "MES_ATUAL") {
      inicio = new Date(agora.getFullYear(), agora.getMonth(), 1);
    } else if (tipo === "ANO_2026") {
      inicio = new Date(2026, 0, 1);
    }

    const dInicioStr = formatarDataInput(inicio);
    const dFimStr = formatarDataInput(agora);
    setDataInicio(dInicioStr);
    setDataFim(dFimStr);
    carregarAnalytics(dInicioStr, dFimStr);
  };

  const handleFiltrarSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    carregarAnalytics(dataInicio, dataFim);
  };

  return (
    <AdminLayout>
      <div className="space-y-6">
        {/* Barra Superior */}
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pb-6 border-b border-white/10">
          <div className="flex items-center gap-3">
            <Link
              href="/admin/servicos"
              className="p-2 rounded-xl text-slate-400 hover:text-white hover:bg-white/[0.06] transition"
            >
              <IconeVoltar className="w-5 h-5" />
            </Link>
            <div>
              <div className="flex items-center gap-2">
                <span className="p-1.5 rounded-lg bg-cyan-500/10 border border-cyan-500/20 text-cyan-400">
                  <IconeGraficoLinha className="w-5 h-5" />
                </span>
                <h1 className="text-base xl:text-lg font-heading font-bold text-white tracking-tight">
                  Dashboard de Analytics & Engajamento de Serviços
                </h1>
              </div>
              <p className="text-xs text-slate-400">
                Mapeamento em tempo real de visualizações, cliques em CTAs, horários de pico e conversão no fuso oficial (UTC-3).
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <button
              onClick={() => carregarAnalytics()}
              className="btn-secundario btn-sm !rounded-xl inline-flex items-center gap-2"
            >
              <IconeEngrenagem className={`w-3.5 h-3.5 ${carregando ? "animate-spin" : ""}`} />
              Atualizar Métricas
            </button>
          </div>
        </div>

        {/* Barra de Filtro de Período Brasileiro (DD/MM/YYYY) */}
        <div className="bg-white dark:bg-[#0b1021]/80 backdrop-blur-xl border border-slate-200/80 dark:border-white/10 rounded-2xl p-4 sm:p-5 shadow-sm dark:shadow-glass space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2 text-xs font-semibold text-slate-900 dark:text-white">
              <IconeFiltro className="w-4 h-4 text-cyan-600 dark:text-cyan-400" />
              <span>Intervalo de Análise (Padrão DD/MM/YYYY):</span>
            </div>

            {/* Atalhos Rápidos */}
            <div className="flex flex-wrap items-center gap-1.5 text-xs">
              <button
                type="button"
                onClick={() => aplicarFiltroRapido("HOJE")}
                className="px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-200 dark:bg-white/[0.04] dark:hover:bg-white/[0.08] dark:text-slate-300 dark:hover:text-white dark:border-white/10 transition"
              >
                Hoje
              </button>
              <button
                type="button"
                onClick={() => aplicarFiltroRapido("7_DIAS")}
                className="px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-200 dark:bg-white/[0.04] dark:hover:bg-white/[0.08] dark:text-slate-300 dark:hover:text-white dark:border-white/10 transition"
              >
                Últimos 7 dias
              </button>
              <button
                type="button"
                onClick={() => aplicarFiltroRapido("MES_ATUAL")}
                className="px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-200 dark:bg-white/[0.04] dark:hover:bg-white/[0.08] dark:text-slate-300 dark:hover:text-white dark:border-white/10 transition"
              >
                Mês Atual
              </button>
              <button
                type="button"
                onClick={() => aplicarFiltroRapido("30_DIAS")}
                className="px-3 py-1.5 rounded-lg bg-indigo-50 text-indigo-700 border border-indigo-200 dark:bg-indigo-500/20 dark:text-indigo-300 dark:border-indigo-500/30 transition font-medium"
              >
                Últimos 30 dias
              </button>
            </div>
          </div>

          <form
            onSubmit={handleFiltrarSubmit}
            className="flex flex-col sm:flex-row items-center gap-3 pt-2 border-t border-slate-200 dark:border-white/5"
          >
            <div className="flex items-center gap-2 w-full sm:w-auto">
              <span className="text-xs text-slate-500 dark:text-slate-400 whitespace-nowrap">De:</span>
              <input
                type="text"
                value={dataInicio}
                onChange={(e) => setDataInicio(e.target.value)}
                placeholder="DD/MM/YYYY"
                maxLength={10}
                className="px-3.5 py-2 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-white/10 text-xs font-mono text-slate-900 dark:text-white outline-none w-full sm:w-36 text-center"
              />
            </div>

            <div className="flex items-center gap-2 w-full sm:w-auto">
              <span className="text-xs text-slate-500 dark:text-slate-400 whitespace-nowrap">Até:</span>
              <input
                type="text"
                value={dataFim}
                onChange={(e) => setDataFim(e.target.value)}
                placeholder="DD/MM/YYYY"
                maxLength={10}
                className="px-3.5 py-2 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-white/10 text-xs font-mono text-slate-900 dark:text-white outline-none w-full sm:w-36 text-center"
              />
            </div>

            <button
              type="submit"
              disabled={carregando}
              className="btn-primario w-full sm:w-auto px-5 py-2 rounded-xl text-xs font-semibold !text-white bg-gradient-to-r from-primary-600 to-indigo-600 hover:from-primary-500 hover:to-indigo-500 shadow-sm transition disabled:opacity-50 flex items-center justify-center gap-1.5"
            >
              <IconeFiltro className="w-3.5 h-3.5" />
              Filtrar Período
            </button>
          </form>
        </div>

        {erro && (
          <div className="p-4 rounded-2xl bg-rose-950/40 border border-rose-500/40 text-xs text-rose-300">
            {erro}
          </div>
        )}

        {carregando ? (
          <div className="py-24 text-center text-slate-400 flex items-center justify-center gap-3">
            <span className="w-5 h-5 rounded-full border-2 border-primary-500 border-t-transparent animate-spin" />
            Consolidando telemetria e gerando gráficos Recharts...
          </div>
        ) : !analytics ? null : (
          <div className="space-y-6">
            {/* Cards de KPIs Principais & Campeões */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
              {/* Total de Visualizações */}
              <div className="bg-white dark:bg-[#0b1021]/80 backdrop-blur-xl border border-slate-200/80 dark:border-white/10 rounded-2xl p-5 shadow-sm dark:shadow-glass space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs text-slate-500 dark:text-slate-400 font-medium">Total de Impressões</span>
                  <div className="p-2 rounded-xl bg-cyan-50 text-cyan-600 border border-cyan-200 dark:bg-cyan-500/10 dark:text-cyan-400 dark:border-cyan-500/20">
                    <IconeVisualizacao className="w-4 h-4" />
                  </div>
                </div>
                <div className="text-lg xl:text-[22px] font-heading font-bold text-slate-900 dark:text-white">
                  {analytics.kpis.totalVisualizacoes.toLocaleString("pt-BR")}
                </div>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">Cards visualizados no viewport</p>
              </div>

              {/* Total de Cliques em CTAs */}
              <div className="bg-white dark:bg-[#0b1021]/80 backdrop-blur-xl border border-slate-200/80 dark:border-white/10 rounded-2xl p-5 shadow-sm dark:shadow-glass space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs text-slate-500 dark:text-slate-400 font-medium">Cliques em Proposta (CTAs)</span>
                  <div className="p-2 rounded-xl bg-emerald-50 text-emerald-600 border border-emerald-200 dark:bg-emerald-500/10 dark:text-emerald-400 dark:border-emerald-500/20">
                    <IconeClique className="w-4 h-4" />
                  </div>
                </div>
                <div className="text-lg xl:text-[22px] font-heading font-bold text-emerald-600 dark:text-emerald-400">
                  {analytics.kpis.totalCliques.toLocaleString("pt-BR")}
                </div>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">Interações diretas de conversão</p>
              </div>

              {/* Taxa Média de Conversão (CTR) */}
              <div className="bg-white dark:bg-[#0b1021]/80 backdrop-blur-xl border border-slate-200/80 dark:border-white/10 rounded-2xl p-5 shadow-sm dark:shadow-glass space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs text-slate-500 dark:text-slate-400 font-medium">Taxa Média de CTR</span>
                  <div className="p-2 rounded-xl bg-indigo-50 text-indigo-600 border border-indigo-200 dark:bg-indigo-500/10 dark:text-indigo-400 dark:border-indigo-500/20">
                    <IconeRaio className="w-4 h-4" />
                  </div>
                </div>
                <div className="text-lg xl:text-[22px] font-heading font-bold text-indigo-600 dark:text-indigo-300">
                  {analytics.kpis.taxaConversaoGeral}
                </div>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">Proporção Visualizações vs. Cliques</p>
              </div>

              {/* Card Destaque: Campeão de Conversão */}
              <div className="bg-amber-50/50 dark:bg-gradient-to-br dark:from-amber-500/10 dark:via-[#0b1021] dark:to-[#0b1021] border border-amber-300 dark:border-amber-500/30 rounded-2xl p-5 shadow-sm dark:shadow-glow-primary space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className="text-xs text-amber-700 dark:text-amber-300 font-bold uppercase tracking-wider flex items-center gap-1.5">
                    <IconeTrofeu className="w-3.5 h-3.5 text-amber-500 dark:text-amber-400" /> Campeão de Cliques
                  </span>
                </div>
                <div className="text-sm font-heading font-bold text-slate-900 dark:text-white truncate">
                  {analytics.kpis.servicoCampeaoCliques?.titulo || "Sem dados"}
                </div>
                <div className="flex items-center gap-2 text-xs text-amber-800 dark:text-amber-200/90 pt-1">
                  <span className="inline-flex items-center gap-1 font-semibold">
                    <IconeRaio className="w-3.5 h-3.5 text-amber-500 dark:text-amber-400" />
                    <strong>{analytics.kpis.servicoCampeaoCliques?.cliques || 0}</strong> cliques
                  </span>
                  <span>•</span>
                  <span>CTR: {analytics.kpis.servicoCampeaoCliques?.taxaConversao || "0%"}</span>
                </div>
              </div>
            </div>

            {/* Grid de Gráficos Recharts */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-6 min-w-0">
              {/* Gráfico 1: Ranking Comparativo de Barras */}
              <div className="min-w-0 overflow-hidden bg-white dark:bg-[#0b1021]/80 backdrop-blur-xl border border-slate-200/80 dark:border-white/10 rounded-2xl sm:rounded-3xl p-4 sm:p-6 shadow-sm dark:shadow-glass space-y-4">
                <div className="flex items-center justify-between">
                  <div className="min-w-0">
                    <h2 className="text-sm sm:text-base font-heading font-bold text-slate-900 dark:text-white break-words">
                      Ranking: Visualizações vs. Cliques por Serviço
                    </h2>
                    <p className="text-[11px] sm:text-xs text-slate-500 dark:text-slate-400">Comparação direta do interesse dos clientes</p>
                  </div>
                </div>

                <div className="h-64 sm:h-72 w-full min-w-0">
                  <ResponsiveContainer width="100%" height="100%" minWidth={0}>
                    <BarChart
                      data={analytics.rankingServicos.slice(0, 6)}
                      margin={{ top: 8, right: 8, left: -12, bottom: 16 }}
                    >
                      <CartesianGrid strokeDasharray="3 3" stroke={paletaGrafico.grade} />
                      <XAxis
                        dataKey="titulo"
                        interval="preserveStartEnd"
                        stroke={paletaGrafico.textoEixo}
                        tick={{ fill: paletaGrafico.textoEixo, fontSize: 10, fontWeight: 500 }}
                        tickFormatter={(val) => (val.length > 10 ? val.substring(0, 10) + "..." : val)}
                      />
                      <YAxis
                        width={40}
                        stroke={paletaGrafico.textoEixo}
                        tick={{ fill: paletaGrafico.textoEixo, fontSize: 10, fontWeight: 500 }}
                      />
                      <Tooltip
                        contentStyle={paletaGrafico.tooltipStyle}
                        itemStyle={paletaGrafico.tooltipItemStyle}
                        labelStyle={paletaGrafico.tooltipLabelStyle}
                        cursor={{ fill: paletaGrafico.cursorFill }}
                      />
                      <Legend
                        wrapperStyle={{
                          fontSize: "11px",
                          paddingTop: "8px",
                          color: paletaGrafico.textoLegenda,
                        }}
                      />
                      <Bar dataKey="visualizacoes" name="Visualizações" fill="#06b6d4" radius={[4, 4, 0, 0]} />
                      <Bar dataKey="cliques" name="Cliques em CTA" fill="#10b981" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>

              {/* Gráfico 2: Linha do Tempo / Área Suave Diária */}
              <div className="min-w-0 overflow-hidden bg-white dark:bg-[#0b1021]/80 backdrop-blur-xl border border-slate-200/80 dark:border-white/10 rounded-2xl sm:rounded-3xl p-4 sm:p-6 shadow-sm dark:shadow-glass space-y-4">
                <div className="flex items-center justify-between">
                  <div className="min-w-0">
                    <h2 className="text-sm sm:text-base font-heading font-bold text-slate-900 dark:text-white break-words">
                      Evolução Temporal Diária (DD/MM/YYYY)
                    </h2>
                    <p className="text-[11px] sm:text-xs text-slate-500 dark:text-slate-400">Comportamento de acessos ao longo do período selecionado</p>
                  </div>
                </div>

                <div className="h-64 sm:h-72 w-full min-w-0">
                  <ResponsiveContainer width="100%" height="100%" minWidth={0}>
                    <AreaChart
                      data={analytics.serieTemporalDias}
                      margin={{ top: 10, right: 10, left: -20, bottom: 0 }}
                    >
                      <defs>
                        <linearGradient id="corViews" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="#6366f1" stopOpacity={0.4} />
                          <stop offset="95%" stopColor="#6366f1" stopOpacity={0} />
                        </linearGradient>
                        <linearGradient id="corCliques" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="#10b981" stopOpacity={0.4} />
                          <stop offset="95%" stopColor="#10b981" stopOpacity={0} />
                        </linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="3 3" stroke={paletaGrafico.grade} />
                      <XAxis
                        dataKey="data"
                        stroke={paletaGrafico.textoEixo}
                        tick={{ fill: paletaGrafico.textoEixo, fontSize: 10, fontWeight: 500 }}
                      />
                      <YAxis
                        stroke={paletaGrafico.textoEixo}
                        tick={{ fill: paletaGrafico.textoEixo, fontSize: 10, fontWeight: 500 }}
                      />
                      <Tooltip
                        contentStyle={paletaGrafico.tooltipStyle}
                        itemStyle={paletaGrafico.tooltipItemStyle}
                        labelStyle={paletaGrafico.tooltipLabelStyle}
                        cursor={{ stroke: paletaGrafico.cursorStroke }}
                      />
                      <Legend
                        wrapperStyle={{
                          fontSize: "11px",
                          paddingTop: "10px",
                          color: paletaGrafico.textoLegenda,
                        }}
                      />
                      <Area
                        type="monotone"
                        dataKey="visualizacoes"
                        name="Visualizações"
                        stroke="#6366f1"
                        fillOpacity={1}
                        fill="url(#corViews)"
                      />
                      <Area
                        type="monotone"
                        dataKey="cliques"
                        name="Cliques em CTA"
                        stroke="#10b981"
                        fillOpacity={1}
                        fill="url(#corCliques)"
                      />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              </div>

              {/* Gráfico 3: Distribuição por Horário de Pico (HH:00) */}
              <div className="bg-white dark:bg-[#0b1021]/80 backdrop-blur-xl border border-slate-200/80 dark:border-white/10 rounded-3xl p-6 shadow-sm dark:shadow-glass space-y-4">
                <div>
                  <h2 className="text-base font-heading font-bold text-slate-900 dark:text-white">
                    Distribuição por Horário de Pico (00h às 23h - UTC-3)
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400">Identifique os momentos de maior interação com seus serviços</p>
                </div>

                <div className="h-72 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart
                      data={analytics.distribuicaoHorariosPico}
                      margin={{ top: 10, right: 10, left: -20, bottom: 0 }}
                    >
                      <CartesianGrid strokeDasharray="3 3" stroke={paletaGrafico.grade} />
                      <XAxis
                        dataKey="hora"
                        stroke={paletaGrafico.textoEixo}
                        tick={{ fill: paletaGrafico.textoEixo, fontSize: 9, fontWeight: 500 }}
                        interval={2}
                      />
                      <YAxis
                        stroke={paletaGrafico.textoEixo}
                        tick={{ fill: paletaGrafico.textoEixo, fontSize: 10, fontWeight: 500 }}
                      />
                      <Tooltip
                        contentStyle={paletaGrafico.tooltipStyle}
                        itemStyle={paletaGrafico.tooltipItemStyle}
                        labelStyle={paletaGrafico.tooltipLabelStyle}
                        cursor={{ fill: paletaGrafico.cursorFill }}
                      />
                      <Legend
                        wrapperStyle={{
                          fontSize: "11px",
                          paddingTop: "10px",
                          color: paletaGrafico.textoLegenda,
                        }}
                      />
                      <Bar dataKey="visualizacoes" name="Visualizações" fill="#8b5cf6" radius={[3, 3, 0, 0]} />
                      <Bar dataKey="cliques" name="Cliques" fill="#f59e0b" radius={[3, 3, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>

              {/* Gráfico 4: Rosca / Donut por Categoria */}
              <div className="bg-white dark:bg-[#0b1021]/80 backdrop-blur-xl border border-slate-200/80 dark:border-white/10 rounded-3xl p-6 shadow-sm dark:shadow-glass space-y-4">
                <div>
                  <h2 className="text-base font-heading font-bold text-slate-900 dark:text-white">
                    Participação por Categoria de Serviço
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400">Volume de engajamento agrupado por área de atuação</p>
                </div>

                <div className="h-72 w-full flex items-center justify-center">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={analytics.distribuicaoCategorias}
                        dataKey="visualizacoes"
                        nameKey="categoria"
                        cx="50%"
                        cy="50%"
                        innerRadius={60}
                        outerRadius={90}
                        paddingAngle={5}
                      >
                        {analytics.distribuicaoCategorias.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={CORES_DONUT[index % CORES_DONUT.length]} />
                        ))}
                      </Pie>
                      <Tooltip
                        contentStyle={paletaGrafico.tooltipStyle}
                        itemStyle={paletaGrafico.tooltipItemStyle}
                        labelStyle={paletaGrafico.tooltipLabelStyle}
                      />
                      <Legend
                        wrapperStyle={{ fontSize: "11px", color: paletaGrafico.textoLegenda }}
                      />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </AdminLayout>
  );
}
