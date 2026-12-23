"use client";

import { useCallback, useEffect, useState } from "react";
import { requisicaoApi } from "@/lib/api";
import { useTemaGraficos } from "@/lib/tema-graficos";
import Skeleton from "@/componentes/ui/skeleton";
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from "recharts";

interface ContaAnuncioMeta {
  id: string;
  accountId: string;
  name: string;
  status: number;
  currency: string;
  amountSpent: number;
}

interface CampanhaMetaAds {
  id: string;
  name: string;
  objective: string;
  status: string;
  effectiveStatus: string;
  dailyBudget: number;
  spend: number;
  impressions: number;
  reach: number;
  clicks: number;
  linkClicks: number;
  ctr: number;
  cpc: number;
  cpm: number;
  conversoes: number;
  custoPorResultado: number;
}

interface DashboardMetaAds {
  sucessoApi: boolean;
  precisaPermissaoAdsRead: boolean;
  erro?: string;
  adAccountIdAtivo: string;
  contasAnuncio: ContaAnuncioMeta[];
  periodo: {
    dataInicio: string;
    dataFim: string;
    rotulo: string;
  };
  kpis: {
    investimentoTotal: number;
    impressoesTotal: number;
    alcanceTotal: number;
    cliquesTotal: number;
    cliquesLinkTotal: number;
    ctrMedio: number;
    cpcMedio: number;
    cpmMedio: number;
    conversoesTotal: number;
    cpaMedio: number;
    campanhasAtivas: number;
  };
  serieDiaria: Array<{
    data: string;
    rotulo: string;
    spend: number;
    impressions: number;
    reach: number;
    clicks: number;
    conversoes: number;
  }>;
  campanhas: CampanhaMetaAds[];
}

interface PainelMetaAdsProps {
  modoPeriodo: "7" | "30" | "90" | "personalizado";
  dataInicio: string;
  dataFim: string;
  onIrParaCofre?: () => void;
}

const fmtBrl = (v: number) =>
  v.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

export default function PainelMetaAds({
  modoPeriodo,
  dataInicio,
  dataFim,
  onIrParaCofre,
}: PainelMetaAdsProps) {
  const paleta = useTemaGraficos();
  const [adAccountId, setAdAccountId] = useState("act_4151649198408581");
  const [dados, setDados] = useState<DashboardMetaAds | null>(null);
  const [carregando, setCarregando] = useState(true);

  const carregarAds = useCallback(
    async (contaAlvo?: string) => {
      setCarregando(true);
      try {
        const params = new URLSearchParams();
        const idBusca = contaAlvo || adAccountId;
        if (idBusca) params.set("adAccountId", idBusca);
        if (modoPeriodo === "personalizado" && dataInicio && dataFim) {
          params.set("dataInicio", dataInicio);
          params.set("dataFim", dataFim);
        } else {
          params.set("dias", modoPeriodo === "personalizado" ? "30" : modoPeriodo);
        }

        const res = await requisicaoApi<DashboardMetaAds>(
          `/admin/meta-social/ads/dashboard?${params.toString()}`
        );
        if (res.sucesso && res.dados) {
          setDados(res.dados);
          if (res.dados.adAccountIdAtivo) {
            setAdAccountId(res.dados.adAccountIdAtivo);
          }
        }
      } finally {
        setCarregando(false);
      }
    },
    [adAccountId, modoPeriodo, dataInicio, dataFim]
  );

  useEffect(() => {
    carregarAds();
  }, [carregarAds]);

  if (carregando && !dados) {
    return (
      <div className="space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <Skeleton className="h-24 rounded-2xl" />
          <Skeleton className="h-24 rounded-2xl" />
          <Skeleton className="h-24 rounded-2xl" />
          <Skeleton className="h-24 rounded-2xl" />
        </div>
        <Skeleton className="h-72 rounded-2xl" />
      </div>
    );
  }

  const kpis = dados?.kpis;

  return (
    <div className="space-y-6">
      {/* Cabeçalho + Seletor de Conta de Anúncios */}
      <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-5 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h3 className="text-base font-bold text-slate-900 dark:text-white">
            Campanhas Meta Ads (Facebook & Instagram Ads — API v27.0)
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Período ativo: <strong>{dados?.periodo?.rotulo || `${modoPeriodo}d`}</strong> •
            Investimento, alcance, cliques, CTR, CPC e conversões de agendamento em tempo real.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {dados?.contasAnuncio && dados.contasAnuncio.length > 0 && (
            <select
              aria-label="Selecionar conta de anúncios Meta Ads"
              value={adAccountId}
              onChange={(e) => {
                setAdAccountId(e.target.value);
                carregarAds(e.target.value);
              }}
              className="rounded-xl bg-slate-100 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 px-3 py-2 text-xs font-semibold text-slate-900 dark:text-white"
            >
              {dados.contasAnuncio.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name} ({c.id})
                </option>
              ))}
            </select>
          )}
          <button
            type="button"
            onClick={() => carregarAds()}
            disabled={carregando}
            className="px-3.5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold transition disabled:opacity-50"
          >
            {carregando ? "Atualizando..." : "Atualizar Campanhas"}
          </button>
        </div>
      </div>

      {/* Aviso amigável se o token atual precisar da permissão ads_read */}
      {dados && !dados.sucessoApi && (
        <div className="rounded-2xl border border-amber-300 dark:border-amber-700 bg-amber-50 dark:bg-amber-950/40 p-5 space-y-2.5">
          <p className="text-sm font-bold text-amber-900 dark:text-amber-200">
            {dados.precisaPermissaoAdsRead
              ? "Permissão ads_read necessária no token Meta para ler suas campanhas de Ads"
              : "Não foi possível consultar a Meta Marketing API"}
          </p>
          <p className="text-xs text-amber-800 dark:text-amber-300 leading-relaxed">
            {dados.precisaPermissaoAdsRead
              ? "O token salvo no Cofre tem as 11 permissões orgânicas (Pages/Instagram), mas ainda não inclui a permissão ads_read. Adicione ads_read no Graph API Explorer (ou reconecte pelo OAuth na aba 5 — já incluímos ads_read automaticamente!) e salve o novo token no Cofre."
              : dados.erro || "Verifique o token na aba 5. Cofre OAuth 2.0 & App Meta."}
          </p>
          {onIrParaCofre && (
            <button
              type="button"
              onClick={onIrParaCofre}
              className="px-4 py-2 rounded-xl bg-amber-600 hover:bg-amber-500 text-white text-xs font-bold transition"
            >
              Ir para Aba 5 (Cofre & OAuth Meta)
            </button>
          )}
        </div>
      )}

      {/* 4 KPIs de Tráfego Pago */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-5 shadow-sm">
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            Investimento Total ({dados?.periodo?.rotulo || `${modoPeriodo}d`})
          </p>
          <p className="mt-2 text-lg xl:text-[22px] font-extrabold text-emerald-600 dark:text-emerald-400 tabular-nums">
            {fmtBrl(kpis?.investimentoTotal ?? 0)}
          </p>
          <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
            {kpis?.campanhasAtivas ?? 0} campanha(s) ativa(s) • CPM: {fmtBrl(kpis?.cpmMedio ?? 0)}
          </p>
        </div>

        <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-5 shadow-sm">
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            Alcance & Impressões (Ads)
          </p>
          <p className="mt-2 text-lg xl:text-[22px] font-extrabold text-slate-900 dark:text-white tabular-nums">
            {(kpis?.alcanceTotal ?? 0).toLocaleString("pt-BR")}
          </p>
          <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
            Impressões: {(kpis?.impressoesTotal ?? 0).toLocaleString("pt-BR")}
          </p>
        </div>

        <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-5 shadow-sm">
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            Cliques & CTR
          </p>
          <p className="mt-2 text-lg xl:text-[22px] font-extrabold text-indigo-600 dark:text-indigo-400 tabular-nums">
            {(kpis?.cliquesTotal ?? 0).toLocaleString("pt-BR")}
          </p>
          <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
            CTR: {kpis?.ctrMedio ?? 0}% • CPC: {fmtBrl(kpis?.cpcMedio ?? 0)}
          </p>
        </div>

        <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-5 shadow-sm">
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            Conversões (Agendamentos / Leads)
          </p>
          <p className="mt-2 text-lg xl:text-[22px] font-extrabold text-pink-600 dark:text-pink-400 tabular-nums">
            {(kpis?.conversoesTotal ?? 0).toLocaleString("pt-BR")}
          </p>
          <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
            Custo por resultado (CPA): {fmtBrl(kpis?.cpaMedio ?? 0)}
          </p>
        </div>
      </div>

      {/* Gráfico Diário: Investimento vs Cliques & Conversões */}
      {dados?.serieDiaria && dados.serieDiaria.length > 0 && (
        <div className="min-w-0 overflow-hidden rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-4 sm:p-5 shadow-sm">
          <h4 className="text-sm font-bold text-slate-900 dark:text-white mb-1 break-words">
            Evolução Diária de Tráfego Pago (Gasto R$ vs. Cliques & Conversões)
          </h4>
          <p className="text-[11px] sm:text-xs text-slate-500 dark:text-slate-400 mb-3 sm:mb-4 break-words">
            Acompanhamento dia a dia na conta {dados.adAccountIdAtivo}
          </p>
          <div className="h-64 sm:h-72 w-full min-w-0">
            <ResponsiveContainer width="100%" height="100%" minWidth={0}>
              <AreaChart data={dados.serieDiaria} margin={{ top: 8, right: 8, left: -12, bottom: 0 }}>
                <defs>
                  <linearGradient id="adsSpendGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#10b981" stopOpacity={0.35} />
                    <stop offset="95%" stopColor="#10b981" stopOpacity={0.02} />
                  </linearGradient>
                  <linearGradient id="adsClicksGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#6366f1" stopOpacity={0.35} />
                    <stop offset="95%" stopColor="#6366f1" stopOpacity={0.02} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke={paleta.grade} />
                <XAxis dataKey="rotulo" interval="preserveStartEnd" minTickGap={18} tick={{ fill: paleta.textoEixo, fontSize: 10 }} />
                <YAxis width={42} tick={{ fill: paleta.textoEixo, fontSize: 10 }} />
                <Tooltip
                  contentStyle={paleta.tooltipStyle}
                  itemStyle={paleta.tooltipItemStyle}
                  labelStyle={paleta.tooltipLabelStyle}
                />
                <Legend wrapperStyle={{ fontSize: "12px" }} />
                <Area
                  type="monotone"
                  dataKey="spend"
                  name="Investimento (R$)"
                  stroke="#10b981"
                  strokeWidth={2}
                  fill="url(#adsSpendGrad)"
                />
                <Area
                  type="monotone"
                  dataKey="clicks"
                  name="Cliques"
                  stroke="#6366f1"
                  strokeWidth={2}
                  fill="url(#adsClicksGrad)"
                />
                <Area
                  type="monotone"
                  dataKey="conversoes"
                  name="Conversões"
                  stroke="#ec4899"
                  strokeWidth={2}
                  fillOpacity={0}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}

      {/* Tabela de Campanhas */}
      <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-5 shadow-sm overflow-x-auto">
        <h4 className="text-sm font-bold text-slate-900 dark:text-white mb-4">
          Desempenho por Campanha ({dados?.campanhas?.length || 0})
        </h4>
        {!dados?.campanhas || dados.campanhas.length === 0 ? (
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Nenhuma campanha encontrada para a conta e período selecionados.
          </p>
        ) : (
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400 uppercase text-[11px]">
                <th className="py-2.5 pr-3">Campanha</th>
                <th className="py-2.5 px-2">Status</th>
                <th className="py-2.5 px-2 text-right">Orç./Dia</th>
                <th className="py-2.5 px-2 text-right">Gasto</th>
                <th className="py-2.5 px-2 text-right">Alcance</th>
                <th className="py-2.5 px-2 text-right">Impressões</th>
                <th className="py-2.5 px-2 text-right">Cliques</th>
                <th className="py-2.5 px-2 text-right">CTR</th>
                <th className="py-2.5 px-2 text-right">CPC</th>
                <th className="py-2.5 px-2 text-right">Conversões</th>
                <th className="py-2.5 pl-2 text-right">CPA</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
              {dados.campanhas.map((c) => (
                <tr key={c.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                  <td className="py-3 pr-3 font-semibold text-slate-900 dark:text-white">
                    <div>{c.name}</div>
                    <div className="text-[10px] font-normal text-slate-500">{c.objective}</div>
                  </td>
                  <td className="py-3 px-2">
                    <span
                      className={`inline-flex px-2 py-0.5 rounded-full text-[10px] font-bold ${
                        c.effectiveStatus === "ACTIVE"
                          ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300"
                          : "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400"
                      }`}
                    >
                      {c.effectiveStatus}
                    </span>
                  </td>
                  <td className="py-3 px-2 text-right tabular-nums text-slate-700 dark:text-slate-300">
                    {c.dailyBudget > 0 ? fmtBrl(c.dailyBudget) : "—"}
                  </td>
                  <td className="py-3 px-2 text-right font-bold tabular-nums text-emerald-700 dark:text-emerald-400">
                    {fmtBrl(c.spend)}
                  </td>
                  <td className="py-3 px-2 text-right tabular-nums text-slate-700 dark:text-slate-300">
                    {c.reach.toLocaleString("pt-BR")}
                  </td>
                  <td className="py-3 px-2 text-right tabular-nums text-slate-700 dark:text-slate-300">
                    {c.impressions.toLocaleString("pt-BR")}
                  </td>
                  <td className="py-3 px-2 text-right tabular-nums text-slate-700 dark:text-slate-300">
                    {c.clicks.toLocaleString("pt-BR")}
                  </td>
                  <td className="py-3 px-2 text-right tabular-nums text-slate-700 dark:text-slate-300">
                    {c.ctr}%
                  </td>
                  <td className="py-3 px-2 text-right tabular-nums text-slate-700 dark:text-slate-300">
                    {fmtBrl(c.cpc)}
                  </td>
                  <td className="py-3 px-2 text-right font-bold tabular-nums text-pink-600 dark:text-pink-400">
                    {c.conversoes.toLocaleString("pt-BR")}
                  </td>
                  <td className="py-3 pl-2 text-right tabular-nums text-slate-700 dark:text-slate-300">
                    {c.custoPorResultado > 0 ? fmtBrl(c.custoPorResultado) : "—"}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
