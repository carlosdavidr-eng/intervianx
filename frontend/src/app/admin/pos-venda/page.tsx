"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Tooltip,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  AreaChart,
  Area,
} from "recharts";
import AdminLayout from "@/componentes/AdminLayout";
import AdminMobileCard from "@/componentes/admin/AdminMobileCard";
import AdminFormScreen from "@/componentes/admin/AdminFormScreen";
import { requisicaoApi, obterUrlApi } from "@/lib/api";

interface ManifestacaoAdmin {
  id: number;
  protocolo: string;
  tipo: string;
  categoria: string;
  nomeCliente: string;
  telefone: string;
  email: string;
  documento: string | null;
  cidadeBairro: string;
  descricao: string;
  anexoPath: string | null;
  status: string;
  respostaEquipe: string | null;
  notasInternas: string | null;
  respondidoPorNome: string | null;
  respondidoEm: string | null;
  prazoSlaEm: string;
  slaCumprido: boolean | null;
  notificacaoEnviada: boolean;
  createdAt: string;
  avaliacaoSla: {
    statusPrazo: "no_prazo" | "atencao" | "atrasado" | "cumprido" | "atrasado_respondido";
    rotulo: string;
    horasRestantes: number;
    atrasado: boolean;
  };
}

interface DashboardPosVenda {
  kpis: {
    total: number;
    abertas: number;
    emAnalise: number;
    resolvidas: number;
    percentualSla: number;
    tempoMedioRespostaHoras: number;
    atrasadasAbertas: number;
  };
  graficos: {
    porTipo: Array<{ chave: string; nome: string; total: number }>;
    rankingMotivos: Array<{ motivo: string; quantidade: number }>;
    volumePeriodo: Array<{ data: string; dataIso: string; quantidade: number }>;
    desempenhoSla: Array<{ nome: string; total: number; cor: string }>;
  };
}

interface FeriadoItem {
  id: number;
  dataFeriado: string;
  descricao: string;
  tipo: string;
  ativo: boolean;
}

const CORES_TIPO = ["#E40521", "#0086CD", "#10B981", "#283583"];

function formatarDataBr(iso?: string | null): string {
  if (!iso) return "--";
  try {
    return new Date(iso).toLocaleString("pt-BR", {
      timeZone: "America/Sao_Paulo",
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  } catch {
    return iso;
  }
}

function classeBadgeSla(statusPrazo: string): string {
  if (statusPrazo === "cumprido" || statusPrazo === "no_prazo") {
    return "bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-500/15 dark:text-emerald-300 dark:border-emerald-500/30";
  }
  if (statusPrazo === "atencao") {
    return "bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-500/15 dark:text-amber-300 dark:border-amber-500/30";
  }
  return "bg-red-50 text-[#E40521] border-red-200 dark:bg-red-500/15 dark:text-red-300 dark:border-red-500/30";
}

export default function AdminPosVendaPage() {
  const [aba, setAba] = useState<"dashboard" | "manifestacoes" | "feriados">("dashboard");
  const [diasFiltro, setDiasFiltro] = useState(30);
  const [filtroTipo, setFiltroTipo] = useState("todos");
  const [filtroStatus, setFiltroStatus] = useState("todos");
  const [busca, setBusca] = useState("");

  const [dashboard, setDashboard] = useState<DashboardPosVenda | null>(null);
  const [manifestacoes, setManifestacoes] = useState<ManifestacaoAdmin[]>([]);
  const [feriados, setFeriados] = useState<FeriadoItem[]>([]);
  const [carregando, setCarregando] = useState(true);
  const [mensagem, setMensagem] = useState<{ tipo: "ok" | "erro"; texto: string } | null>(null);

  // Modal de Atendimento / Resposta
  const [selecionada, setSelecionada] = useState<ManifestacaoAdmin | null>(null);
  const [respostaTexto, setRespostaTexto] = useState("");
  const [notasTexto, setNotasTexto] = useState("");
  const [statusResp, setStatusResp] = useState<"em_analise" | "respondida" | "concluida">("respondida");
  const [salvandoResp, setSalvandoResp] = useState(false);

  // Novo Feriado
  const [dataFeriado, setDataFeriado] = useState("");
  const [descFeriado, setDescFeriado] = useState("");
  const [tipoFeriado, setTipoFeriado] = useState<"nacional" | "estadual" | "municipal">("municipal");

  const carregarTudo = useCallback(async () => {
    setCarregando(true);
    try {
      const qsDash = new URLSearchParams({
        dias: String(diasFiltro),
        tipo: filtroTipo,
        status: filtroStatus,
      }).toString();
      const qsLista = new URLSearchParams({
        busca,
        tipo: filtroTipo,
        status: filtroStatus,
      }).toString();

      const [resDash, resLista, resFer] = await Promise.all([
        requisicaoApi<DashboardPosVenda>(`/admin/pos-venda/dashboard?${qsDash}`),
        requisicaoApi<ManifestacaoAdmin[]>(`/admin/pos-venda/manifestacoes?${qsLista}`),
        requisicaoApi<FeriadoItem[]>(`/admin/pos-venda/feriados`),
      ]);
      if (resDash?.dados) setDashboard(resDash.dados);
      if (Array.isArray(resLista?.dados)) setManifestacoes(resLista.dados);
      if (Array.isArray(resFer?.dados)) setFeriados(resFer.dados);
    } catch (e) {
      setMensagem({ tipo: "erro", texto: e instanceof Error ? e.message : "Erro ao carregar dados." });
    } finally {
      setCarregando(false);
    }
  }, [diasFiltro, filtroTipo, filtroStatus, busca]);

  useEffect(() => {
    carregarTudo();
  }, [carregarTudo]);

  function abrirAtendimento(item: ManifestacaoAdmin) {
    setSelecionada(item);
    setRespostaTexto(item.respostaEquipe || "");
    setNotasTexto(item.notasInternas || "");
    setStatusResp(item.status === "concluida" ? "concluida" : "respondida");
  }

  async function salvarResposta(e: React.FormEvent) {
    e.preventDefault();
    if (!selecionada) return;
    setSalvandoResp(true);
    setMensagem(null);
    try {
      const res = await requisicaoApi<ManifestacaoAdmin>(
        `/admin/pos-venda/manifestacoes/${selecionada.id}/responder`,
        {
          method: "POST",
          body: JSON.stringify({
            status: statusResp,
            respostaEquipe: respostaTexto,
            notasInternas: notasTexto,
            marcarNotificacaoEnviada: true,
          }),
        }
      );
      setMensagem({ tipo: "ok", texto: res.mensagem || "Resposta registrada com sucesso!" });
      if (res.dados) setSelecionada(res.dados);
      await carregarTudo();
    } catch (err) {
      setMensagem({ tipo: "erro", texto: err instanceof Error ? err.message : "Falha ao salvar resposta." });
    } finally {
      setSalvandoResp(false);
    }
  }

  async function excluirManifestacao(id: number) {
    if (!confirm("Tem certeza que deseja excluir esta manifestação?")) return;
    try {
      await requisicaoApi(`/admin/pos-venda/manifestacoes/${id}`, { method: "DELETE" });
      setMensagem({ tipo: "ok", texto: "Manifestação excluída." });
      await carregarTudo();
    } catch (err) {
      setMensagem({ tipo: "erro", texto: err instanceof Error ? err.message : "Erro ao excluir." });
    }
  }

  async function adicionarFeriado(e: React.FormEvent) {
    e.preventDefault();
    if (!dataFeriado || !descFeriado) return;
    try {
      await requisicaoApi("/admin/pos-venda/feriados", {
        method: "POST",
        body: JSON.stringify({ dataFeriado, descricao: descFeriado, tipo: tipoFeriado, ativo: true }),
      });
      setDataFeriado("");
      setDescFeriado("");
      setMensagem({ tipo: "ok", texto: "Feriado SLA cadastrado!" });
      await carregarTudo();
    } catch (err) {
      setMensagem({ tipo: "erro", texto: err instanceof Error ? err.message : "Erro ao salvar feriado." });
    }
  }

  async function excluirFeriado(id: number) {
    if (!confirm("Remover este feriado do cálculo de SLA?")) return;
    await requisicaoApi(`/admin/pos-venda/feriados/${id}`, { method: "DELETE" });
    await carregarTudo();
  }

  const baseUploads = obterUrlApi().replace(/\/api\/?$/, "");

  return (
    <AdminLayout>
      {!selecionada ? (
      <div className="space-y-6">
        {/* Cabeçalho Padrão Admin */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <span className="inline-flex items-center rounded-full bg-[#283583]/10 text-[#283583] dark:text-[#88D1F5] px-3 py-1 text-[11px] font-bold uppercase tracking-wider">
              Central de Pós-Venda &amp; Ouvidoria • SLA 24h Úteis (5×7)
            </span>
            <h1 className="mt-2 text-base xl:text-lg font-bold text-[#283583] dark:text-white tracking-tight">
              Gestão de Manifestações &amp; SLA
            </h1>
            <p className="text-sm text-slate-500 dark:text-slate-400">
              Acompanhe indicadores em tempo real, trate reclamações/dúvidas dentro das 24h úteis e gerencie feriados.
            </p>
          </div>
          <div className="flex flex-wrap gap-2.5">
            <Link
              href="/admin/faq-sac"
              className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0E152B] px-4 py-2.5 text-xs font-bold text-[#283583] dark:text-[#88D1F5] hover:bg-slate-50"
            >
              Gerenciar FAQ Rico →
            </Link>
            <a
              href="/sac-duvidas-reclamacoes"
              target="_blank"
              rel="noopener noreferrer"
              className="rounded-xl bg-[#283583] hover:bg-[#1e2866] px-4 py-2.5 text-xs font-bold text-white"
            >
              Abrir Página Pública ↗
            </a>
          </div>
        </div>

        {mensagem && (
          <div
            className={`rounded-2xl px-4 py-3 text-xs font-bold border ${
              mensagem.tipo === "ok"
                ? "bg-emerald-50 border-emerald-200 text-emerald-700"
                : "bg-red-50 border-red-200 text-[#E40521]"
            }`}
          >
            {mensagem.texto}
          </div>
        )}

        {/* Abas + Filtros Globais */}
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-[#0E152B] p-3">
          <div className="flex flex-wrap gap-2">
            {(
              [
                { id: "dashboard", rotulo: "Dashboard & Gráficos" },
                { id: "manifestacoes", rotulo: `Manifestações (${manifestacoes.length})` },
                { id: "feriados", rotulo: `Feriados SLA (${feriados.length})` },
              ] as const
            ).map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setAba(t.id)}
                className={`rounded-xl px-4 py-2 text-xs font-bold transition-colors ${
                  aba === t.id
                    ? "bg-[#283583] text-white"
                    : "text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
                }`}
              >
                {t.rotulo}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-2 text-xs">
            <select
              value={diasFiltro}
              onChange={(e) => setDiasFiltro(Number(e.target.value))}
              className="rounded-xl border border-slate-200 dark:border-slate-700 bg-[#F8FAFC] dark:bg-[#070B19] px-3 py-1.5 font-semibold"
            >
              <option value={7}>Últimos 7 dias</option>
              <option value={30}>Últimos 30 dias</option>
              <option value={90}>Últimos 90 dias</option>
              <option value={365}>Últimos 12 meses</option>
            </select>
            <select
              value={filtroTipo}
              onChange={(e) => setFiltroTipo(e.target.value)}
              className="rounded-xl border border-slate-200 dark:border-slate-700 bg-[#F8FAFC] dark:bg-[#070B19] px-3 py-1.5 font-semibold"
            >
              <option value="todos">Todos os Tipos</option>
              <option value="reclamacao">Reclamação</option>
              <option value="duvida">Dúvida</option>
              <option value="elogio">Elogio</option>
              <option value="sugestao">Sugestão</option>
            </select>
            <select
              value={filtroStatus}
              onChange={(e) => setFiltroStatus(e.target.value)}
              className="rounded-xl border border-slate-200 dark:border-slate-700 bg-[#F8FAFC] dark:bg-[#070B19] px-3 py-1.5 font-semibold"
            >
              <option value="todos">Todos os Status</option>
              <option value="aberta">Aberta</option>
              <option value="em_analise">Em Análise</option>
              <option value="respondida">Respondida</option>
              <option value="concluida">Concluída</option>
            </select>
          </div>
        </div>

        {/* ABA 1: DASHBOARD ANALÍTICO COM KPIs + 4 GRÁFICOS RECHARTS */}
        {aba === "dashboard" && dashboard && (
          <div className="space-y-6">
            {/* 6 Cards de KPI */}
            <div className="grid grid-cols-2 lg:grid-cols-6 gap-4">
              {[
                { label: "Total Manifestações", valor: dashboard.kpis.total, cor: "text-[#283583]" },
                { label: "Abertas / Pendentes", valor: dashboard.kpis.abertas, cor: "text-[#E40521]" },
                { label: "Em Tratamento", valor: dashboard.kpis.emAnalise, cor: "text-amber-600" },
                { label: "Resolvidas", valor: dashboard.kpis.resolvidas, cor: "text-emerald-600" },
                { label: "SLA Cumprido (24h)", valor: `${dashboard.kpis.percentualSla}%`, cor: "text-[#0086CD]" },
                { label: "Tempo Médio Resp.", valor: `${dashboard.kpis.tempoMedioRespostaHoras}h`, cor: "text-[#283583]" },
              ].map((k) => (
                <div
                  key={k.label}
                  className="rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-[#0E152B] p-4 shadow-sm"
                >
                  <div className="text-[11px] font-bold uppercase text-slate-500">{k.label}</div>
                  <div className={`mt-1.5 text-lg xl:text-[22px] font-bold tabular-nums ${k.cor} dark:text-white`}>
                    {k.valor}
                  </div>
                </div>
              ))}
            </div>

            {/* Grid 2x2 de Gráficos Interativos */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Gráfico 1: Distribuição por Tipo */}
              <div className="rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-[#0E152B] p-5 shadow-sm">
                <h2 className="text-sm font-bold text-[#283583] dark:text-white mb-4">
                  Distribuição por Tipo de Manifestação
                </h2>
                <div className="h-64">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={dashboard.graficos.porTipo}
                        dataKey="total"
                        nameKey="nome"
                        cx="50%"
                        cy="50%"
                        innerRadius={52}
                        outerRadius={88}
                        paddingAngle={3}
                      >
                        {dashboard.graficos.porTipo.map((entry, idx) => (
                          <Cell key={entry.chave} fill={CORES_TIPO[idx % CORES_TIPO.length]} />
                        ))}
                      </Pie>
                      <Tooltip />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
                <div className="flex flex-wrap justify-center gap-4 text-xs mt-2">
                  {dashboard.graficos.porTipo.map((t, idx) => (
                    <span key={t.chave} className="inline-flex items-center gap-1.5 font-semibold">
                      <span className="h-2.5 w-2.5 rounded-full" style={{ background: CORES_TIPO[idx % CORES_TIPO.length] }} />
                      {t.nome}: {t.total}
                    </span>
                  ))}
                </div>
              </div>

              {/* Gráfico 2: Ranking de Principais Reclamações / Motivos */}
              <div className="rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-[#0E152B] p-5 shadow-sm">
                <h2 className="text-sm font-bold text-[#283583] dark:text-white mb-4">
                  Ranking das Principais Reclamações / Motivos
                </h2>
                <div className="h-64">
                  {dashboard.graficos.rankingMotivos.length === 0 ? (
                    <div className="h-full flex items-center justify-center text-xs text-slate-400">
                      Sem manifestações registradas no período selecionado.
                    </div>
                  ) : (
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={dashboard.graficos.rankingMotivos} layout="vertical" margin={{ left: 10, right: 20 }}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                        <XAxis type="number" allowDecimals={false} tick={{ fontSize: 11 }} />
                        <YAxis dataKey="motivo" type="category" width={160} tick={{ fontSize: 10 }} />
                        <Tooltip />
                        <Bar dataKey="quantidade" name="Ocorrências" fill="#283583" radius={[0, 8, 8, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  )}
                </div>
              </div>

              {/* Gráfico 3: Volume por Período */}
              <div className="rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-[#0E152B] p-5 shadow-sm">
                <h2 className="text-sm font-bold text-[#283583] dark:text-white mb-4">
                  Volume de Manifestações por Período
                </h2>
                <div className="h-64">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={dashboard.graficos.volumePeriodo}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                      <XAxis dataKey="data" tick={{ fontSize: 10 }} />
                      <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                      <Tooltip />
                      <Area type="monotone" dataKey="quantidade" name="Manifestações" stroke="#0086CD" fill="#0086CD" fillOpacity={0.2} />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              </div>

              {/* Gráfico 4: Desempenho de SLA */}
              <div className="rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-[#0E152B] p-5 shadow-sm">
                <h2 className="text-sm font-bold text-[#283583] dark:text-white mb-4">
                  Desempenho de SLA (Meta: 24h Úteis — Escala 5×7)
                </h2>
                <div className="h-64">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={dashboard.graficos.desempenhoSla}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                      <XAxis dataKey="nome" tick={{ fontSize: 11 }} />
                      <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                      <Tooltip />
                      <Bar dataKey="total" name="Manifestações" radius={[8, 8, 0, 0]}>
                        {dashboard.graficos.desempenhoSla.map((item) => (
                          <Cell key={item.nome} fill={item.cor} />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ABA 2: CRUD DE TRATAMENTO DE MANIFESTAÇÕES */}
        {aba === "manifestacoes" && (
          <div className="rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-[#0E152B] overflow-hidden shadow-sm">
            <div className="p-4 border-b border-slate-200/80 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
              <input
                type="search"
                value={busca}
                onChange={(e) => setBusca(e.target.value)}
                placeholder="Buscar por protocolo, nome, e-mail, telefone ou bairro..."
                className="w-full sm:w-96 rounded-xl border border-slate-200 dark:border-slate-700 bg-[#F8FAFC] dark:bg-[#070B19] px-4 py-2 text-xs"
              />
              <button
                type="button"
                onClick={carregarTudo}
                className="rounded-xl border border-slate-200 dark:border-slate-700 px-3.5 py-2 text-xs font-bold text-[#283583] dark:text-[#88D1F5]"
              >
                Atualizar lista
              </button>
            </div>

            {/* Versão Mobile UI/UX Pro Max (< 768px) */}
            <div className="md:hidden p-3 space-y-3 bg-[#F8FAFC] dark:bg-[#070B19]/60">
              {carregando ? (
                <div className="rounded-[20px] border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0E152B] p-8 text-center text-sm text-slate-400">
                  Carregando manifestações...
                </div>
              ) : manifestacoes.length === 0 ? (
                <div className="rounded-[20px] border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0E152B] p-8 text-center text-sm text-slate-400">
                  Nenhuma manifestação encontrada com os filtros atuais.
                </div>
              ) : (
                manifestacoes.map((m) => (
                  <AdminMobileCard
                    key={m.id}
                    titulo={m.nomeCliente}
                    codigo={m.protocolo}
                    subtitulo={`${m.telefone} • ${m.cidadeBairro}`}
                    status={
                      <span
                        className={`inline-block rounded-full border px-2.5 py-1 text-[10px] font-bold ${classeBadgeSla(
                          m.avaliacaoSla.statusPrazo
                        )}`}
                      >
                        {m.avaliacaoSla.rotulo}
                      </span>
                    }
                    metricas={[
                      {
                        label: "Tipo",
                        value: m.tipo.toUpperCase(),
                        subValue: m.status.replace("_", " ").toUpperCase(),
                        destaque: "navy",
                      },
                      {
                        label: "Prazo SLA",
                        value: formatarDataBr(m.prazoSlaEm),
                        subValue: `Aberto em ${formatarDataBr(m.createdAt)}`,
                      },
                      {
                        label: "Motivo / Categoria",
                        value: m.categoria,
                        subValue: m.email,
                        span2: true,
                      },
                    ]}
                    acoes={
                      <>
                        <button
                          type="button"
                          onClick={() => abrirAtendimento(m)}
                          className="flex-1 min-h-[40px] rounded-xl bg-[#283583] text-white text-xs font-bold"
                        >
                          Atender / Responder
                        </button>
                        <button
                          type="button"
                          onClick={() => excluirManifestacao(m.id)}
                          className="min-h-[40px] px-3.5 rounded-xl bg-rose-50 text-[#E40521] border border-rose-200 text-xs font-bold"
                        >
                          Excluir
                        </button>
                      </>
                    }
                  />
                ))
              )}
            </div>

            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-slate-50 dark:bg-[#0B1021] border-b border-slate-200 dark:border-slate-800 text-[11px] uppercase text-slate-500">
                    <th className="py-3 px-4">Protocolo / Data</th>
                    <th className="py-3 px-4">Cliente &amp; Contato</th>
                    <th className="py-3 px-4">Tipo &amp; Motivo</th>
                    <th className="py-3 px-4">Prazo SLA (24h úteis)</th>
                    <th className="py-3 px-4">Status</th>
                    <th className="py-3 px-4 text-right">Ações</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200/70 dark:divide-slate-800">
                  {carregando ? (
                    <tr>
                      <td colSpan={6} className="py-8 text-center text-slate-400">
                        Carregando manifestações...
                      </td>
                    </tr>
                  ) : manifestacoes.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="py-10 text-center text-slate-400">
                        Nenhuma manifestação encontrada com os filtros atuais.
                      </td>
                    </tr>
                  ) : (
                    manifestacoes.map((m) => (
                      <tr key={m.id} className="hover:bg-slate-50/70 dark:hover:bg-white/[0.02]">
                        <td className="py-3 px-4 whitespace-nowrap">
                          <div className="font-mono font-bold text-[#283583] dark:text-[#88D1F5]">
                            {m.protocolo}
                          </div>
                          <div className="text-[11px] text-slate-500">{formatarDataBr(m.createdAt)}</div>
                        </td>
                        <td className="py-3 px-4">
                          <div className="font-bold text-slate-800 dark:text-white">{m.nomeCliente}</div>
                          <div className="text-[11px] text-slate-500">
                            {m.telefone} • {m.email}
                          </div>
                          <div className="text-[11px] text-slate-400">{m.cidadeBairro}</div>
                        </td>
                        <td className="py-3 px-4 max-w-xs">
                          <span className="inline-block rounded-full bg-[#283583]/10 text-[#283583] dark:text-[#88D1F5] px-2.5 py-0.5 text-[10px] font-bold uppercase">
                            {m.tipo}
                          </span>
                          <div className="mt-1 font-semibold text-slate-700 dark:text-slate-200 truncate">
                            {m.categoria}
                          </div>
                        </td>
                        <td className="py-3 px-4 whitespace-nowrap">
                          <span
                            className={`inline-block rounded-full border px-2.5 py-0.5 text-[10px] font-bold ${classeBadgeSla(
                              m.avaliacaoSla.statusPrazo
                            )}`}
                          >
                            {m.avaliacaoSla.rotulo}
                          </span>
                          <div className="mt-1 text-[11px] text-slate-500">
                            Limite: {formatarDataBr(m.prazoSlaEm)}
                          </div>
                        </td>
                        <td className="py-3 px-4 whitespace-nowrap">
                          <span className="rounded-full bg-slate-100 dark:bg-slate-800 px-2.5 py-1 text-[10px] font-bold uppercase text-slate-700 dark:text-slate-200">
                            {m.status.replace("_", " ")}
                          </span>
                        </td>
                        <td className="py-3 px-4 text-right whitespace-nowrap space-x-2">
                          <button
                            type="button"
                            onClick={() => abrirAtendimento(m)}
                            className="rounded-lg bg-[#283583] hover:bg-[#1e2866] px-3 py-1.5 text-[11px] font-bold text-white"
                          >
                            Atender / Responder
                          </button>
                          <button
                            type="button"
                            onClick={() => excluirManifestacao(m.id)}
                            className="rounded-lg border border-red-200 px-2.5 py-1.5 text-[11px] font-bold text-[#E40521] hover:bg-red-50"
                          >
                            Excluir
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* ABA 3: GESTÃO DE FERIADOS SLA (ESCALA 5×7) */}
        {aba === "feriados" && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <form
              onSubmit={adicionarFeriado}
              className="lg:col-span-4 rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-[#0E152B] p-5 space-y-4 h-fit"
            >
              <h2 className="text-base font-bold text-[#283583] dark:text-white">Cadastrar Feriado SLA</h2>
              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1">Data *</label>
                <input
                  type="date"
                  required
                  value={dataFeriado}
                  onChange={(e) => setDataFeriado(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-[#F8FAFC] dark:bg-[#070B19] px-3 py-2 text-xs"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1">Descrição *</label>
                <input
                  type="text"
                  required
                  value={descFeriado}
                  onChange={(e) => setDescFeriado(e.target.value)}
                  placeholder="Ex.: Aniversário da Cidade"
                  className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-[#F8FAFC] dark:bg-[#070B19] px-3 py-2 text-xs"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1">Tipo</label>
                <select
                  value={tipoFeriado}
                  onChange={(e) => setTipoFeriado(e.target.value as "nacional" | "estadual" | "municipal")}
                  className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-[#F8FAFC] dark:bg-[#070B19] px-3 py-2 text-xs"
                >
                  <option value="nacional">Nacional</option>
                  <option value="estadual">Estadual (MT)</option>
                  <option value="municipal">Municipal (Barra do Garças)</option>
                </select>
              </div>
              <button
                type="submit"
                className="w-full rounded-xl bg-[#283583] hover:bg-[#1e2866] py-2.5 text-xs font-bold text-white"
              >
                Adicionar Feriado
              </button>
            </form>

            <div className="lg:col-span-8 rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-[#0E152B] overflow-hidden">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="bg-slate-50 dark:bg-[#0B1021] border-b border-slate-200 dark:border-slate-800 uppercase text-[11px] text-slate-500">
                    <th className="py-3 px-4">Data</th>
                    <th className="py-3 px-4">Descrição</th>
                    <th className="py-3 px-4">Abrangência</th>
                    <th className="py-3 px-4 text-right">Ação</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200/70 dark:divide-slate-800">
                  {feriados.map((f) => (
                    <tr key={f.id}>
                      <td className="py-2.5 px-4 font-mono font-bold">
                        {f.dataFeriado.slice(0, 10).split("-").reverse().join("/")}
                      </td>
                      <td className="py-2.5 px-4 font-semibold">{f.descricao}</td>
                      <td className="py-2.5 px-4 uppercase text-[10px] font-bold text-[#0086CD]">{f.tipo}</td>
                      <td className="py-2.5 px-4 text-right">
                        <button
                          type="button"
                          onClick={() => excluirFeriado(f.id)}
                          className="text-[#E40521] font-bold hover:underline"
                        >
                          Remover
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>

      ) : (
        /* TELA CHEIA DE ATENDIMENTO & RESPOSTA OFICIAL AO CLIENTE */
        <AdminFormScreen
          titulo={`${selecionada.nomeCliente} — ${selecionada.categoria}`}
          badge={selecionada.protocolo}
          subtitulo={`${selecionada.telefone} • ${selecionada.email} • ${selecionada.cidadeBairro}`}
          aoVoltar={() => setSelecionada(null)}
          acaoTopo={
            <span
              className={`rounded-full border px-3 py-1 text-xs font-bold ${classeBadgeSla(
                selecionada.avaliacaoSla.statusPrazo
              )}`}
            >
              {selecionada.avaliacaoSla.rotulo}
            </span>
          }
        >
          <div className="space-y-6">

            <div className="rounded-2xl bg-[#F8FAFC] dark:bg-[#070B19] border border-slate-200 dark:border-slate-800 p-4 space-y-2 text-xs">
              <div className="font-bold uppercase text-slate-500">Relato do Cliente</div>
              <p className="text-sm text-slate-800 dark:text-slate-200 whitespace-pre-line leading-relaxed">
                {selecionada.descricao}
              </p>
              {selecionada.anexoPath && (
                <a
                  href={`${baseUploads}${selecionada.anexoPath}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 pt-2 font-bold text-[#0086CD] hover:underline"
                >
                  📎 Abrir anexo enviado pelo cliente ↗
                </a>
              )}
            </div>

            <form onSubmit={salvarResposta} className="space-y-4">
              <div>
                <label className="block text-xs font-bold uppercase text-slate-600 dark:text-slate-300 mb-1">
                  Resposta Oficial ao Cliente *
                </label>
                <textarea
                  required
                  rows={4}
                  value={respostaTexto}
                  onChange={(e) => setRespostaTexto(e.target.value)}
                  placeholder="Escreva a solução ou retorno oficial que ficará visível ao cliente na consulta de protocolo..."
                  className="w-full rounded-2xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#070B19] p-3 text-sm"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold uppercase text-slate-600 dark:text-slate-300 mb-1">
                    Notas Internas (Apenas Equipe)
                  </label>
                  <input
                    type="text"
                    value={notasTexto}
                    onChange={(e) => setNotasTexto(e.target.value)}
                    placeholder="Ex.: O.S. técnica aberta para visita"
                    className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#070B19] px-3 py-2 text-xs"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold uppercase text-slate-600 dark:text-slate-300 mb-1">
                    Novo Status
                  </label>
                  <select
                    value={statusResp}
                    onChange={(e) => setStatusResp(e.target.value as "em_analise" | "respondida" | "concluida")}
                    className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#070B19] px-3 py-2 text-xs font-bold"
                  >
                    <option value="em_analise">Em Análise</option>
                    <option value="respondida">Respondida</option>
                    <option value="concluida">Concluída</option>
                  </select>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                <a
                  href={`https://wa.me/55${selecionada.telefone.replace(/\D/g, "")}?text=${encodeURIComponent(
                    `Olá ${selecionada.nomeCliente}! Referente ao protocolo ${selecionada.protocolo} (Intervia Pós-Venda):\n\n${respostaTexto || "Estamos analisando sua solicitação."}`
                  )}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="rounded-xl bg-emerald-600 hover:bg-emerald-700 px-4 py-2.5 text-xs font-bold text-white"
                >
                  Enviar via WhatsApp ↗
                </a>

                <div className="flex flex-col-reverse sm:flex-row items-stretch sm:items-center gap-2.5 w-full sm:w-auto">
                  <button
                    type="button"
                    onClick={() => setSelecionada(null)}
                    className="rounded-xl border border-slate-300 dark:border-slate-700 px-5 py-2.5 text-sm font-bold text-slate-700 dark:text-slate-300"
                  >
                    Voltar
                  </button>
                  <button
                    type="submit"
                    disabled={salvandoResp}
                    className="rounded-xl bg-[#283583] hover:bg-[#1e2866] px-6 py-2.5 text-sm font-bold text-white shadow-sm"
                  >
                    {salvandoResp ? "Salvando..." : "Salvar Resposta Oficial"}
                  </button>
                </div>
              </div>
            </form>
          </div>
        </AdminFormScreen>
      )}
    </AdminLayout>
  );
}
