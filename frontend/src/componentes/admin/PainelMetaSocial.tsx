"use client";

import { useCallback, useEffect, useState } from "react";
import { obterUrlApi, requisicaoApi } from "@/lib/api";
import { useTemaGraficos } from "@/lib/tema-graficos";
import Botao from "@/componentes/ui/botao";
import Skeleton from "@/componentes/ui/skeleton";
import PainelSocialStudio from "@/componentes/admin/PainelSocialStudio";
import PainelMetaAds from "@/componentes/admin/PainelMetaAds";
import PainelBusinessSuiteConteudo from "@/componentes/admin/PainelBusinessSuiteConteudo";
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  Cell,
} from "recharts";

interface ContaMetaGerenciada {
  id: number;
  fbPageId: string;
  fbPageName: string;
  fbSeguidores: number;
  fbPictureUrl: string | null;
  igBusinessAccountId: string | null;
  igUsername: string | null;
  igName: string | null;
  igSeguidores: number;
  igMediaCount: number;
  ativa: boolean;
  principal: boolean;
  ultimaSincronizacao: string | null;
}

interface DashboardMetaSocial {
  periodo?: {
    personalizado: boolean;
    dias: number;
    dataInicio: string;
    dataFim: string;
    rotulo: string;
  };
  statusConexao: {
    conectado: boolean;
    possuiAppConfigurado: boolean;
    provedor: string;
    versaoGraphApi: string;
    appId: string;
    fbPageId: string;
    fbPageName: string;
    igBusinessAccountId: string;
    igUsername: string;
    redirectUriCallback: string;
    urlExclusaoDadosLgpd: string;
    criptografiaCofre: string;
    ultimoStatus: string;
    ultimaMensagem: string;
  };
  contasGerenciadas?: ContaMetaGerenciada[];
  contaSelecionada?: ContaMetaGerenciada | null;
  kpis: {
    fbSeguidores?: number;
    igSeguidores?: number;
    seguidoresTotais?: number;
    alcanceConsolidadoTotal: number;
    impressoesConsolidadoTotal: number;
    engajamentoConsolidadoTotal: number;
    taxaEngajamentoMedia: number;
    salvamentosCompartilhamentosTotal: number;
    cliquesSiteConsolidadoTotal: number;
    novosSeguidoresTotal: number;
    igAlcanceTotal: number;
    igImpressoesTotal?: number;
    fbAlcanceTotal: number;
    fbImpressoesTotal?: number;
  };
  serieTemporal: Array<{
    data: string;
    rotulo: string;
    igAlcance: number;
    fbAlcance: number;
    alcanceConsolidado: number;
    engajamentoConsolidado: number;
    cliquesSiteConsolidado: number;
  }>;
  comparativoFormatos: Array<{
    formato: string;
    alcanceMedio: number;
    engajamentoMedio: number;
    salvamentosTotal: number;
    cliquesSiteTotal: number;
    cor: string;
  }>;
  cidadesDemografia: Array<{
    id: number;
    cidadeUf: string;
    seguidoresTotal: number;
    alcanceEstimado: number;
    percentualPublico: number;
    faixaEtariaDominante: string;
  }>;
  publicacoesTop: Array<{
    id: number;
    mediaId: string;
    plataforma: string;
    tipoFormato: string;
    legenda: string;
    permalink: string;
    alcance: number;
    impressoes: number;
    curtidas: number;
    comentarios: number;
    salvamentos: number;
    compartilhamentos: number;
    cliquesLink: number;
    taxaEngajamento: number;
    cidadeDestaque: string;
    publicadoEm: string;
  }>;
  recomendacoes: Array<{
    titulo: string;
    formatoCampeao: string;
    cidadeAlvo: string;
    palavraChaveSugerida: string;
    caminhoSiteAlvo: string;
    justificativa: string;
  }>;
}

type SubAbaMeta =
  | "visao-graficos"
  | "studio-publicacoes"
  | "top-publicacoes"
  | "cidades-demografia"
  | "cofre-oauth"
  | "campanhas-ads";

export default function PainelMetaSocial() {
  const paleta = useTemaGraficos();
  const [dados, setDados] = useState<DashboardMetaSocial | null>(null);
  const [contaSelecionadaId, setContaSelecionadaId] = useState<string>("100118545834234");
  const [modoPeriodo, setModoPeriodo] = useState<"7" | "30" | "90" | "personalizado">("30");
  const [dataInicio, setDataInicio] = useState<string>(() =>
    new Date(Date.now() - 30 * 86400000).toISOString().slice(0, 10)
  );
  const [dataFim, setDataFim] = useState<string>(() => new Date().toISOString().slice(0, 10));
  const [carregando, setCarregando] = useState(true);
  const [subAba, setSubAba] = useState<SubAbaMeta>("visao-graficos");
  const [executandoId, setExecutandoId] = useState<string | null>(null);
  const [mensagem, setMensagem] = useState<{ tipo: "sucesso" | "erro"; texto: string } | null>(
    null
  );

  // Formulário Cofre AES-256-GCM (pré-populado com os IDs oficiais criados na Meta for Developers)
  const [formAppId, setFormAppId] = useState("29710683891905962");
  const [formAppSecret, setFormAppSecret] = useState("");
  const [formAccessToken, setFormAccessToken] = useState("");
  const [formAdsAccessToken, setFormAdsAccessToken] = useState("");
  const [formFbPageId, setFormFbPageId] = useState("100118545834234");
  const [formIgBusinessId, setFormIgBusinessId] = useState("17841450234507551");
  const [formIgUsername, setFormIgUsername] = useState("@intervia");

  const montarQueryPeriodo = useCallback(
    (
      pageIdAlvo?: string,
      modoAlvo?: "7" | "30" | "90" | "personalizado",
      iniAlvo?: string,
      fimAlvo?: string
    ) => {
      const idBusca = pageIdAlvo || contaSelecionadaId;
      const modo = modoAlvo || modoPeriodo;
      const params = new URLSearchParams();
      if (idBusca) params.set("fbPageId", idBusca);
      if (modo === "personalizado") {
        const ini = iniAlvo || dataInicio;
        const fim = fimAlvo || dataFim;
        if (ini && fim) {
          params.set("dataInicio", ini);
          params.set("dataFim", fim);
        } else {
          params.set("dias", "30");
        }
      } else {
        params.set("dias", modo);
      }
      return params.toString();
    },
    [contaSelecionadaId, modoPeriodo, dataInicio, dataFim]
  );

  const carregarDashboard = useCallback(
    async (
      pageIdAlvo?: string,
      modoAlvo?: "7" | "30" | "90" | "personalizado",
      iniAlvo?: string,
      fimAlvo?: string
    ) => {
      setCarregando(true);
      try {
        const qs = montarQueryPeriodo(pageIdAlvo, modoAlvo, iniAlvo, fimAlvo);
        const res = await requisicaoApi<DashboardMetaSocial>(
          `/admin/meta-social/dashboard?${qs}`
        );
        if (res.sucesso && res.dados) {
          setDados(res.dados);
          if (res.dados.contaSelecionada?.fbPageId) {
            setContaSelecionadaId(res.dados.contaSelecionada.fbPageId);
          }
          if (
            res.dados.statusConexao.appId &&
            !res.dados.statusConexao.appId.startsWith("Configurar")
          ) {
            setFormAppId(res.dados.statusConexao.appId);
          }
          if (res.dados.statusConexao.igUsername) {
            setFormIgUsername(res.dados.statusConexao.igUsername);
          }
        } else {
          setMensagem({
            tipo: "erro",
            texto: res.erro?.mensagem || "Falha ao carregar o painel Meta (Instagram & Facebook).",
          });
        }
      } catch {
        setMensagem({
          tipo: "erro",
          texto: "Erro de comunicação ao consultar o módulo Meta Graph API.",
        });
      } finally {
        setCarregando(false);
      }
    },
    [montarQueryPeriodo]
  );

  useEffect(() => {
    carregarDashboard();
  }, [carregarDashboard]);

  const trocarContaSelecionada = async (novoFbPageId: string) => {
    setContaSelecionadaId(novoFbPageId);
    setMensagem(null);
    await carregarDashboard(novoFbPageId);
  };

  const selecionarPresetPeriodo = async (preset: "7" | "30" | "90") => {
    setModoPeriodo(preset);
    const hoje = new Date().toISOString().slice(0, 10);
    const ini = new Date(Date.now() - Number(preset) * 86400000).toISOString().slice(0, 10);
    setDataInicio(ini);
    setDataFim(hoje);
    setMensagem(null);
    await carregarDashboard(contaSelecionadaId, preset);
  };

  const aplicarPeriodoPersonalizado = async () => {
    if (!dataInicio || !dataFim) {
      setMensagem({ tipo: "erro", texto: "Informe a data inicial e a data final." });
      return;
    }
    setModoPeriodo("personalizado");
    setMensagem(null);
    await carregarDashboard(contaSelecionadaId, "personalizado", dataInicio, dataFim);
  };

  const exportarRelatorioCsv = async () => {
    setExecutandoId("exportar_csv");
    setMensagem(null);
    try {
      const token = typeof window !== "undefined" ? localStorage.getItem("token") || "" : "";
      const qs = montarQueryPeriodo();
      const res = await fetch(`${obterUrlApi()}/admin/meta-social/relatorio/csv?${qs}`, {
        headers: token ? { Authorization: `Bearer ${token}` } : undefined,
      });
      if (!res.ok) {
        setMensagem({ tipo: "erro", texto: "Não foi possível gerar o relatório CSV." });
        return;
      }
      const blob = await res.blob();
      const urlObj = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = urlObj;
      const slug = (dados?.contaSelecionada?.fbPageName || "meta")
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-");
      a.download = `relatorio-meta-${slug}-${dados?.periodo?.dataInicio || dataInicio}-a-${dados?.periodo?.dataFim || dataFim}.csv`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(urlObj);
      setMensagem({ tipo: "sucesso", texto: "Relatório CSV (Excel) baixado com sucesso!" });
    } catch {
      setMensagem({ tipo: "erro", texto: "Erro ao baixar o relatório CSV." });
    } finally {
      setExecutandoId(null);
    }
  };

  const imprimirRelatorioPdf = () => {
    if (!dados || typeof window === "undefined") return;
    const conta = dados.contaSelecionada;
    const k = dados.kpis;
    const rotuloPeriodo =
      dados.periodo?.rotulo || (modoPeriodo === "personalizado" ? `${dataInicio} a ${dataFim}` : `${modoPeriodo}d`);
    const escHtml = (s: string) =>
      s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

    const linhasSerie = dados.serieTemporal
      .map(
        (s) => `<tr>
          <td>${escHtml(s.data)}</td>
          <td>${s.igAlcance.toLocaleString("pt-BR")}</td>
          <td>${s.fbAlcance.toLocaleString("pt-BR")}</td>
          <td><strong>${s.alcanceConsolidado.toLocaleString("pt-BR")}</strong></td>
          <td>${s.engajamentoConsolidado.toLocaleString("pt-BR")}</td>
          <td>${s.cliquesSiteConsolidado.toLocaleString("pt-BR")}</td>
        </tr>`
      )
      .join("");

    const linhasPosts = dados.publicacoesTop
      .slice(0, 15)
      .map(
        (p) => `<tr>
          <td>${escHtml(p.plataforma)} / ${escHtml(p.tipoFormato)}</td>
          <td>${new Date(p.publicadoEm).toLocaleDateString("pt-BR")}</td>
          <td>${escHtml((p.legenda || "").slice(0, 110))}</td>
          <td>${p.alcance.toLocaleString("pt-BR")}</td>
          <td>${p.curtidas.toLocaleString("pt-BR")}</td>
          <td>${p.comentarios.toLocaleString("pt-BR")}</td>
          <td>${p.taxaEngajamento}%</td>
        </tr>`
      )
      .join("");

    const linhasCidades = dados.cidadesDemografia
      .map(
        (c) => `<tr>
          <td>${escHtml(c.cidadeUf)}</td>
          <td>${c.seguidoresTotal.toLocaleString("pt-BR")}</td>
          <td>${c.percentualPublico}%</td>
          <td>${escHtml(c.faixaEtariaDominante)}</td>
        </tr>`
      )
      .join("");

    const html = `<!doctype html>
<html lang="pt-BR">
<head>
  <meta charset="utf-8" />
  <title>Relatório Meta Social — ${escHtml(conta?.fbPageName || "intervia")} (${escHtml(rotuloPeriodo)})</title>
  <style>
    body { font-family: Arial, sans-serif; color: #0f172a; margin: 28px; font-size: 12px; }
    h1 { font-size: 20px; margin: 0 0 4px; color: #1e1b4b; }
    .sub { color: #475569; margin-bottom: 18px; }
    .kpis { display: grid; grid-template-columns: repeat(4, 1fr); gap: 10px; margin-bottom: 20px; }
    .kpi { border: 1px solid #cbd5e1; border-radius: 10px; padding: 12px; background: #f8fafc; }
    .kpi label { font-size: 10px; text-transform: uppercase; color: #64748b; display: block; font-weight: bold; }
    .kpi strong { font-size: 20px; display: block; margin-top: 4px; }
    h2 { font-size: 14px; margin: 20px 0 8px; border-bottom: 2px solid #db2777; padding-bottom: 4px; }
    table { width: 100%; border-collapse: collapse; margin-bottom: 16px; }
    th, td { border: 1px solid #e2e8f0; padding: 6px 8px; text-align: left; }
    th { background: #f1f5f9; font-size: 11px; }
    @media print { body { margin: 12px; } }
  </style>
</head>
<body>
  <h1>Relatório Executivo Meta Social — ${escHtml(conta?.fbPageName || "intervia")}</h1>
  <div class="sub">Instagram: <strong>${escHtml(conta?.igUsername || "-")}</strong> • Page ID: ${escHtml(conta?.fbPageId || "")} • Período: <strong>${escHtml(rotuloPeriodo)}</strong> • Emitido em ${new Date().toLocaleString("pt-BR")}</div>
  <div class="kpis">
    <div class="kpi"><label>Seguidores (FB + IG)</label><strong>${(k.seguidoresTotais ?? 0).toLocaleString("pt-BR")}</strong><small>IG: ${k.igSeguidores ?? 0} • FB: ${k.fbSeguidores ?? 0}</small></div>
    <div class="kpi"><label>Visualizações (${escHtml(rotuloPeriodo)})</label><strong>${k.impressoesConsolidadoTotal.toLocaleString("pt-BR")}</strong><small>Alcance: ${k.alcanceConsolidadoTotal.toLocaleString("pt-BR")}</small></div>
    <div class="kpi"><label>Engajamento (${escHtml(rotuloPeriodo)})</label><strong>${k.taxaEngajamentoMedia}%</strong><small>${k.engajamentoConsolidadoTotal} interações • +${k.novosSeguidoresTotal} seg.</small></div>
    <div class="kpi"><label>Cliques & Conversão</label><strong>${k.cliquesSiteConsolidadoTotal.toLocaleString("pt-BR")}</strong><small>Saves/Shares: ${k.salvamentosCompartilhamentosTotal}</small></div>
  </div>
  <h2>Série Diária (${dados.serieTemporal.length} dias)</h2>
  <table><thead><tr><th>Data</th><th>IG Alcance</th><th>FB Alcance</th><th>Alcance Total</th><th>Engajamento</th><th>Cliques Site</th></tr></thead><tbody>${linhasSerie || '<tr><td colspan="6">Sem dados diários neste período. Clique em Sincronizar Atual para puxar da Meta Graph API v27.0.</td></tr>'}</tbody></table>
  <h2>Top Publicações</h2>
  <table><thead><tr><th>Rede/Formato</th><th>Data</th><th>Legenda</th><th>Alcance</th><th>Curtidas</th><th>Coment.</th><th>Engaj.</th></tr></thead><tbody>${linhasPosts}</tbody></table>
  <h2>Demografia por Cidade</h2>
  <table><thead><tr><th>Cidade / UF</th><th>Seguidores</th><th>Participação</th><th>Faixa Etária</th></tr></thead><tbody>${linhasCidades}</tbody></table>
  <script>window.onload = () => { setTimeout(() => window.print(), 300); };</script>
</body>
</html>`;

    const win = window.open("", "_blank", "width=980,height=760");
    if (win) {
      win.document.open();
      win.document.write(html);
      win.document.close();
    }
  };

  const descobrirTodasContas = async () => {
    setExecutandoId("descobrir_contas");
    setMensagem(null);
    try {
      const res = await requisicaoApi<any>("/admin/meta-social/contas/descobrir", {
        method: "POST",
      });
      if (res.sucesso && res.dados) {
        if (res.dados.dashboard) setDados(res.dados.dashboard);
        else await carregarDashboard();
        setMensagem({
          tipo: res.dados.sucessoApi ? "sucesso" : "erro",
          texto:
            res.dados.mensagem ||
            "Descoberta automática de contas Meta administradas executada.",
        });
      } else {
        setMensagem({
          tipo: "erro",
          texto: res.erro?.mensagem || "Erro ao descobrir contas na Meta Graph API.",
        });
      }
    } finally {
      setExecutandoId(null);
    }
  };

  const sincronizarAgora = async () => {
    setExecutandoId("sincronizar");
    setMensagem(null);
    try {
      const payload: Record<string, any> = {
        fbPageId: contaSelecionadaId,
        dias: modoPeriodo === "personalizado" ? 30 : Number(modoPeriodo),
      };
      if (modoPeriodo === "personalizado" && dataInicio && dataFim) {
        payload.dataInicio = dataInicio;
        payload.dataFim = dataFim;
      }
      const res = await requisicaoApi<any>("/admin/meta-social/sincronizar", {
        method: "POST",
        body: JSON.stringify(payload),
      });
      if (res.sucesso && res.dados) {
        if (res.dados.dashboard) setDados(res.dados.dashboard);
        else await carregarDashboard();
        setMensagem({
          tipo: "sucesso",
          texto: res.dados.mensagem || "Sincronização Meta Graph API concluída!",
        });
      } else {
        setMensagem({
          tipo: "erro",
          texto: res.erro?.mensagem || "Falha ao sincronizar com a Meta Graph API.",
        });
      }
    } finally {
      setExecutandoId(null);
    }
  };

  const iniciarOAuthMeta = async () => {
    setExecutandoId("oauth_meta");
    setMensagem(null);
    try {
      const res = await requisicaoApi<{ urlConsentimento: string }>(
        "/admin/meta-social/oauth/iniciar",
        { method: "POST" }
      );
      if (res.sucesso && res.dados?.urlConsentimento) {
        window.location.href = res.dados.urlConsentimento;
      } else {
        setMensagem({
          tipo: "erro",
          texto:
            res.erro?.mensagem ||
            "Informe e salve o META_APP_ID na aba '4. Cofre OAuth & App Meta' antes de iniciar o OAuth.",
        });
        setSubAba("cofre-oauth");
      }
    } finally {
      setExecutandoId(null);
    }
  };

  const handleSalvarCofreMeta = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setExecutandoId("salvar_cofre_meta");
    setMensagem(null);
    const fd = new FormData(e.currentTarget);
    const appIdFinal = (formAppId || String(fd.get("appId") || "")).trim();
    const appSecretFinal = (formAppSecret || String(fd.get("appSecret") || "")).trim();
    const accessTokenFinal = (formAccessToken || String(fd.get("accessToken") || "")).trim();
    const adsAccessTokenFinal = (formAdsAccessToken || String(fd.get("adsAccessToken") || "")).trim();
    const fbPageIdFinal = (formFbPageId || String(fd.get("fbPageId") || "")).trim();
    const igBusinessIdFinal = (formIgBusinessId || String(fd.get("igBusinessAccountId") || "")).trim();
    const igUsernameFinal = (formIgUsername || String(fd.get("igUsername") || "@intervia")).trim();
    try {
      const res = await requisicaoApi<any>("/admin/meta-social/cofre/credenciais", {
        method: "POST",
        body: JSON.stringify({
          appId: appIdFinal,
          appSecret: appSecretFinal || undefined,
          accessToken: accessTokenFinal || undefined,
          adsAccessToken: adsAccessTokenFinal || undefined,
          fbPageId: fbPageIdFinal || undefined,
          igBusinessAccountId: igBusinessIdFinal || undefined,
          igUsername: igUsernameFinal || "@intervia",
        }),
      });
      if (res.sucesso) {
        setFormAppSecret("");
        setFormAccessToken("");
        setFormAdsAccessToken("");
        setMensagem({
          tipo: "sucesso",
          texto:
            res.mensagem ||
            "Credenciais Meta Graph API cifradas com AES-256-GCM no Cofre Zero-Trust!",
        });
        await carregarDashboard();
      } else {
        setMensagem({
          tipo: "erro",
          texto: res.erro?.mensagem || "Erro ao salvar credenciais no cofre.",
        });
      }
    } finally {
      setExecutandoId(null);
    }
  };

  const enviarParaMotorSeo = async (
    palavraChave: string,
    caminhoAlvo: string,
    cidadeFoco: string
  ) => {
    setExecutandoId(`seo_${palavraChave}`);
    setMensagem(null);
    try {
      const res = await requisicaoApi<any>("/admin/meta-social/enviar-oportunidade-seo", {
        method: "POST",
        body: JSON.stringify({ palavraChave, caminhoAlvo, cidadeFoco }),
      });
      if (res.sucesso) {
        setMensagem({
          tipo: "sucesso",
          texto: `Tema "${palavraChave}" (${cidadeFoco}) enviado para a fila do Motor Autônomo de SEO!`,
        });
      } else {
        setMensagem({
          tipo: "erro",
          texto: res.erro?.mensagem || "Erro ao enviar oportunidade para o Motor Autônomo.",
        });
      }
    } finally {
      setExecutandoId(null);
    }
  };

  if (carregando && !dados) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-32 w-full rounded-2xl" />
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <Skeleton className="h-24 rounded-2xl" />
          <Skeleton className="h-24 rounded-2xl" />
          <Skeleton className="h-24 rounded-2xl" />
          <Skeleton className="h-24 rounded-2xl" />
        </div>
        <Skeleton className="h-80 w-full rounded-2xl" />
      </div>
    );
  }

  const kpis = dados?.kpis;
  const conn = dados?.statusConexao;

  return (
    <div className="space-y-6">
      {/* Banner Executivo Meta Graph API (Instagram Business & Facebook Page) */}
      <div className="rounded-2xl bg-gradient-to-br from-slate-900 via-fuchsia-950/90 to-indigo-950 border border-pink-500/30 p-6 text-white shadow-lg">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-pink-500/20 border border-pink-400/40 text-pink-200 text-xs font-semibold">
                <span className="w-2 h-2 rounded-full bg-pink-400 animate-pulse" />
                Meta Graph API {conn?.versaoGraphApi || "v27.0"} • {conn?.igUsername || "@intervia"}
              </span>
              <span className="px-2.5 py-1 rounded-full bg-indigo-500/20 border border-indigo-400/30 text-indigo-200 text-xs font-mono">
                App ID: {conn?.appId || "Pendente"}
              </span>
              <span className="px-2.5 py-1 rounded-full bg-white/10 text-slate-200 text-xs font-mono">
                {conn?.criptografiaCofre}
              </span>
            </div>
            <h2 className="text-sm font-bold tracking-tight text-white">
              Inteligência Social Meta — Instagram Business & Facebook Pages Insights
            </h2>
            <p className="text-xs sm:text-sm text-slate-300 max-w-3xl">
              Análise unificada de Alcance, Reels, Carrosséis, Salvamentos, Cliques para{" "}
              <code>intervia.net.br</code> e penetração demográfica em{" "}
              <strong>Barra do Garças - MT</strong>, <strong>Pontal do Araguaia - MT</strong> e{" "}
              <strong>Aragarças - GO</strong>.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <Botao
              type="button"
              variante="primario"
              tamanho="sm"
              onClick={() => setSubAba("studio-publicacoes")}
              className="!rounded-xl !px-4 !py-2.5"
            >
              + Criar / Agendar Post
            </Botao>
            <Botao
              type="button"
              variante="secundario"
              tamanho="sm"
              carregando={executandoId === "descobrir_contas"}
              onClick={descobrirTodasContas}
              className="!rounded-xl !px-4 !py-2.5 !bg-white/10 !text-white !border-white/20 hover:!bg-white/20"
            >
              Descobrir Contas
            </Botao>
            <Botao
              type="button"
              variante="secundario"
              tamanho="sm"
              carregando={executandoId === "sincronizar"}
              onClick={sincronizarAgora}
              className="!rounded-xl !px-4 !py-2.5 !bg-white/10 !text-white !border-white/20 hover:!bg-white/20"
            >
              Sincronizar Atual
            </Botao>
          </div>
        </div>

        {/* Barra Seletora Multi-Conta (Todas as Páginas & Instagrams Administrados) */}
        <div className="mt-4 pt-4 border-t border-white/10 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2.5">
            <label
              htmlFor="seletor-conta-meta"
              className="text-xs font-semibold text-pink-200 uppercase tracking-wider"
            >
              Conta Administrada Selecionada:
            </label>
            <select
              id="seletor-conta-meta"
              value={contaSelecionadaId}
              onChange={(e) => trocarContaSelecionada(e.target.value)}
              className="w-full sm:w-auto sm:min-w-[260px] max-w-full rounded-xl bg-slate-950/80 border border-white/20 px-3.5 py-2 text-xs font-semibold text-white focus:border-pink-400 focus:outline-none"
            >
              {(dados?.contasGerenciadas || []).map((c) => (
                <option key={c.fbPageId} value={c.fbPageId}>
                  {c.fbPageName}
                  {c.igUsername ? ` (${c.igUsername})` : " (Apenas Facebook)"} —{" "}
                  {(c.fbSeguidores + c.igSeguidores).toLocaleString("pt-BR")} seg.
                </option>
              ))}
            </select>
          </div>
          <span className="text-[11px] text-slate-300 font-mono">
            {dados?.contasGerenciadas?.length || 0} conta(s) no portfólio • Page ID:{" "}
            {dados?.contaSelecionada?.fbPageId || contaSelecionadaId}
          </span>
        </div>

        {/* Barra de Relatórios por Período (7d / 30d / 90d / Data Personalizada + Exportação CSV & PDF) */}
        <div className="mt-4 pt-4 border-t border-white/10 flex flex-col xl:flex-row xl:items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-semibold text-pink-200 uppercase tracking-wider mr-1">
              Período do Relatório:
            </span>
            {(["7", "30", "90"] as const).map((p) => (
              <button
                key={p}
                type="button"
                onClick={() => selecionarPresetPeriodo(p)}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition ${
                  modoPeriodo === p
                    ? "bg-pink-500 text-white shadow-sm"
                    : "bg-white/10 text-slate-200 hover:bg-white/20 border border-white/15"
                }`}
              >
                {p} dias
              </button>
            ))}

            <div className="flex flex-wrap items-center gap-1.5 ml-1">
              <input
                type="date"
                aria-label="Data inicial do relatório"
                value={dataInicio}
                onChange={(e) => {
                  setDataInicio(e.target.value);
                  setModoPeriodo("personalizado");
                }}
                className="rounded-xl bg-slate-950/80 border border-white/20 px-2.5 py-1.5 text-xs text-white focus:border-pink-400 focus:outline-none"
              />
              <span className="text-xs text-slate-300">até</span>
              <input
                type="date"
                aria-label="Data final do relatório"
                value={dataFim}
                onChange={(e) => {
                  setDataFim(e.target.value);
                  setModoPeriodo("personalizado");
                }}
                className="rounded-xl bg-slate-950/80 border border-white/20 px-2.5 py-1.5 text-xs text-white focus:border-pink-400 focus:outline-none"
              />
              <button
                type="button"
                onClick={aplicarPeriodoPersonalizado}
                className="px-3 py-1.5 rounded-xl text-xs font-bold bg-indigo-500 hover:bg-indigo-400 text-white transition"
              >
                Aplicar
              </button>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={exportarRelatorioCsv}
              disabled={executandoId === "exportar_csv"}
              className="px-3.5 py-1.5 rounded-xl text-xs font-bold bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-400/40 text-emerald-200 transition disabled:opacity-50"
            >
              {executandoId === "exportar_csv" ? "Gerando CSV..." : "Baixar CSV (Excel)"}
            </button>
            <button
              type="button"
              onClick={imprimirRelatorioPdf}
              className="px-3.5 py-1.5 rounded-xl text-xs font-bold bg-white/10 hover:bg-white/20 border border-white/20 text-white transition"
            >
              Relatório PDF / Imprimir
            </button>
          </div>
        </div>
      </div>

      {mensagem && (
        <div
          className={`rounded-xl border px-4 py-3 text-sm font-medium ${
            mensagem.tipo === "sucesso"
              ? "bg-emerald-50 border-emerald-300 text-emerald-900 dark:bg-emerald-950/40 dark:border-emerald-800 dark:text-emerald-200"
              : "bg-rose-50 border-rose-300 text-rose-900 dark:bg-rose-950/40 dark:border-rose-800 dark:text-rose-200"
          }`}
        >
          {mensagem.texto}
        </div>
      )}

      {/* 4 KPIs Consolidados Reais (Instagram + Facebook da Conta Selecionada) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-5 shadow-sm">
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            Seguidores Reais (FB + IG)
          </p>
          <p className="mt-2 text-lg xl:text-[22px] font-extrabold text-slate-900 dark:text-white tabular-nums">
            {(kpis?.seguidoresTotais ?? 353).toLocaleString("pt-BR")}
          </p>
          <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
            Instagram: {(kpis?.igSeguidores ?? 223).toLocaleString("pt-BR")} • Facebook:{" "}
            {(kpis?.fbSeguidores ?? 130).toLocaleString("pt-BR")}
          </p>
        </div>

        <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-5 shadow-sm">
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            Visualizações & Alcance ({dados?.periodo?.rotulo || `${modoPeriodo}d`})
          </p>
          <p className="mt-2 text-lg xl:text-[22px] font-extrabold text-pink-600 dark:text-pink-400 tabular-nums">
            {(kpis?.impressoesConsolidadoTotal ?? 0).toLocaleString("pt-BR")}{" "}
            <span className="text-sm font-semibold text-slate-500 dark:text-slate-400">views</span>
          </p>
          <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
            Alcance: {(kpis?.alcanceConsolidadoTotal ?? 0).toLocaleString("pt-BR")} (IG:{" "}
            {kpis?.igAlcanceTotal ?? 0} • FB: {kpis?.fbAlcanceTotal ?? 0})
          </p>
        </div>

        <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-5 shadow-sm">
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            Engajamento & Crescimento ({dados?.periodo?.rotulo || `${modoPeriodo}d`})
          </p>
          <p className="mt-2 text-lg xl:text-[22px] font-extrabold text-indigo-600 dark:text-indigo-400 tabular-nums">
            {kpis?.taxaEngajamentoMedia ?? 0}%
          </p>
          <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
            {kpis?.engajamentoConsolidadoTotal ?? 0} interações • +{kpis?.novosSeguidoresTotal ?? 0}{" "}
            novos seguidores
          </p>
        </div>

        <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-5 shadow-sm">
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            Cliques no Link & Conversão
          </p>
          <p className="mt-2 text-lg xl:text-[22px] font-extrabold text-emerald-600 dark:text-emerald-400 tabular-nums">
            {(kpis?.cliquesSiteConsolidadoTotal ?? 0).toLocaleString("pt-BR")}
          </p>
          <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
            Salvamentos/Shares: {kpis?.salvamentosCompartilhamentosTotal ?? 0}
          </p>
        </div>
      </div>

      {/* Sub-navegação Interna (Swipe horizontal no celular + wrap limpo no desktop) */}
      <div className="flex items-center gap-2 overflow-x-auto md:flex-wrap md:overflow-visible border-b border-slate-200 dark:border-slate-800 pb-3 -mx-1 px-1 snap-x snap-mandatory">
        {[
          { id: "visao-graficos", rotulo: "1. Gráficos & Alcance" },
          { id: "studio-publicacoes", rotulo: "2. Studio: Criar & Agendar" },
          {
            id: "top-publicacoes",
            rotulo: `3. Central de Conteúdo`,
          },
          {
            id: "cidades-demografia",
            rotulo: `4. Demografia (${dados?.cidadesDemografia?.length || 0})`,
          },
          { id: "cofre-oauth", rotulo: "5. Cofre OAuth 2.0" },
          { id: "campanhas-ads", rotulo: "6. Meta Ads (Tráfego)" },
        ].map((aba) => (
          <button
            key={aba.id}
            type="button"
            onClick={() => setSubAba(aba.id as SubAbaMeta)}
            className={`shrink-0 snap-start min-h-[40px] whitespace-nowrap px-3.5 sm:px-4 py-2 rounded-xl text-xs font-bold transition-all ${
              subAba === aba.id
                ? "bg-pink-600 text-white shadow-sm"
                : "bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-800"
            }`}
          >
            {aba.rotulo}
          </button>
        ))}
      </div>

      {/* SUB-ABA 6: CAMPANHAS META ADS (MARKETING API V27.0) */}
      {subAba === "campanhas-ads" && (
        <PainelMetaAds
          modoPeriodo={modoPeriodo}
          dataInicio={dataInicio}
          dataFim={dataFim}
          onIrParaCofre={() => setSubAba("cofre-oauth")}
        />
      )}

      {/* SUB-ABA 1: GRÁFICOS & RECOMENDAÇÕES */}
      {subAba === "visao-graficos" && (
        <div className="space-y-4 sm:space-y-6 min-w-0">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 sm:gap-6 min-w-0">
            {/* Gráfico 1: Alcance Diário Instagram vs. Facebook */}
            <div className="lg:col-span-2 min-w-0 overflow-hidden rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-4 sm:p-6 shadow-sm">
              <div className="mb-3 sm:mb-4 min-w-0">
                <h3 className="text-sm sm:text-base font-bold text-slate-900 dark:text-white leading-snug break-words">
                  Evolução Diária de Alcance: Instagram Business vs. Página do Facebook
                </h3>
                <p className="text-[11px] sm:text-xs text-slate-600 dark:text-slate-400 mt-0.5 break-words">
                  Contas únicas alcançadas nos últimos 30 dias (contraste adaptativo Light/Dark)
                </p>
              </div>
              <div className="w-full min-w-0" style={{ height: 270 }}>
                <ResponsiveContainer width="100%" height={270} minWidth={0}>
                  <AreaChart
                    data={dados?.serieTemporal || []}
                    margin={{ top: 8, right: 8, left: -12, bottom: 0 }}
                  >
                    <defs>
                      <linearGradient id="gradMetaIg" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#ec4899" stopOpacity={0.4} />
                        <stop offset="95%" stopColor="#ec4899" stopOpacity={0.0} />
                      </linearGradient>
                      <linearGradient id="gradMetaFb" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#6366f1" stopOpacity={0.38} />
                        <stop offset="95%" stopColor="#6366f1" stopOpacity={0.0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke={paleta.grade} vertical={false} />
                    <XAxis
                      dataKey="rotulo"
                      interval="preserveStartEnd"
                      minTickGap={18}
                      tick={{ fill: paleta.textoEixo, fontSize: 10, fontWeight: 500 }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <YAxis
                      width={42}
                      tick={{ fill: paleta.textoEixo, fontSize: 10, fontWeight: 500 }}
                      axisLine={false}
                      tickLine={false}
                      allowDecimals={false}
                    />
                    <Tooltip
                      contentStyle={paleta.tooltipStyle}
                      itemStyle={paleta.tooltipItemStyle}
                      labelStyle={paleta.tooltipLabelStyle}
                      cursor={{ stroke: paleta.cursorStroke }}
                    />
                    <Legend
                      wrapperStyle={{
                        fontSize: "11px",
                        paddingTop: "8px",
                        color: paleta.textoLegenda,
                      }}
                    />
                    <Area
                      type="monotone"
                      name="Instagram Business"
                      dataKey="igAlcance"
                      stroke="#ec4899"
                      strokeWidth={2.5}
                      fill="url(#gradMetaIg)"
                    />
                    <Area
                      type="monotone"
                      name="Facebook Page"
                      dataKey="fbAlcance"
                      stroke="#6366f1"
                      strokeWidth={2.5}
                      fill="url(#gradMetaFb)"
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* Gráfico 2: Comparativo de Formatos (Reels vs Carrossel vs Imagem) */}
            <div className="min-w-0 overflow-hidden rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-4 sm:p-6 shadow-sm">
              <div className="mb-3 sm:mb-4 min-w-0">
                <h3 className="text-sm sm:text-base font-bold text-slate-900 dark:text-white leading-snug break-words">
                  Alcance Médio por Formato
                </h3>
                <p className="text-[11px] sm:text-xs text-slate-600 dark:text-slate-400 mt-0.5 break-words">
                  Reels vs. Carrossel vs. Imagem Única
                </p>
              </div>
              <div className="w-full min-w-0" style={{ height: 270 }}>
                <ResponsiveContainer width="100%" height={270} minWidth={0}>
                  <BarChart
                    data={dados?.comparativoFormatos || []}
                    margin={{ top: 8, right: 8, left: -12, bottom: 0 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke={paleta.grade} vertical={false} />
                    <XAxis
                      dataKey="formato"
                      interval={0}
                      tick={{ fill: paleta.textoEixo, fontSize: 10, fontWeight: 500 }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <YAxis
                      width={42}
                      tick={{ fill: paleta.textoEixo, fontSize: 10, fontWeight: 500 }}
                      axisLine={false}
                      tickLine={false}
                      allowDecimals={false}
                    />
                    <Tooltip
                      contentStyle={paleta.tooltipStyle}
                      itemStyle={paleta.tooltipItemStyle}
                      labelStyle={paleta.tooltipLabelStyle}
                      cursor={{ fill: paleta.cursorFill }}
                    />
                    <Bar dataKey="alcanceMedio" name="Alcance Médio" radius={[8, 8, 0, 0]} barSize={36}>
                      {(dados?.comparativoFormatos || []).map((f, i) => (
                        <Cell key={i} fill={f.cor} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>

          {/* Recomendações Estratégicas Social -> SEO Local */}
          <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-6 shadow-sm space-y-4">
            <div>
              <h3 className="text-base font-bold text-slate-900 dark:text-white">
                Recomendações do Consultor Social & Sinergia com o Motor Autônomo de SEO
              </h3>
              <p className="text-xs text-slate-600 dark:text-slate-400">
                Transforme os temas que mais geram salvamentos e alcance no Instagram em Meta
                Overrides otimizados no site.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {(dados?.recomendacoes || []).map((rec, idx) => (
                <div
                  key={idx}
                  className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/60 p-4 space-y-2.5"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-pink-100 text-pink-800 dark:bg-pink-950/60 dark:text-pink-300">
                      {rec.formatoCampeao}
                    </span>
                    <span className="text-xs font-semibold text-slate-600 dark:text-slate-400">
                      📍 {rec.cidadeAlvo}
                    </span>
                  </div>
                  <h4 className="text-sm font-bold text-slate-900 dark:text-white">{rec.titulo}</h4>
                  <p className="text-xs text-slate-600 dark:text-slate-300">{rec.justificativa}</p>
                  <div className="pt-1 flex items-center justify-between gap-2">
                    <code className="text-[11px] font-mono text-indigo-600 dark:text-indigo-400">
                      {rec.caminhoSiteAlvo}
                    </code>
                    <Botao
                      type="button"
                      variante="secundario"
                      tamanho="sm"
                      carregando={executandoId === `seo_${rec.palavraChaveSugerida}`}
                      onClick={() =>
                        enviarParaMotorSeo(
                          rec.palavraChaveSugerida,
                          rec.caminhoSiteAlvo,
                          rec.cidadeAlvo
                        )
                      }
                      className="!rounded-lg !text-xs"
                    >
                      Enviar p/ Motor Autônomo SEO
                    </Botao>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* SUB-ABA STUDIO: CRIAR, AGENDAR, CALENDÁRIO EDITORIAL (mLabs Style) */}
      {subAba === "studio-publicacoes" && (
        <PainelSocialStudio
          contaSelecionada={dados?.contaSelecionada || null}
          fbPageIdAtivo={contaSelecionadaId}
        />
      )}

      {/* SUB-ABA 3: CENTRAL DE CONTEÚDO (META BUSINESS SUITE) + RANKING */}
      {subAba === "top-publicacoes" && (
        <div className="space-y-6">
          <PainelBusinessSuiteConteudo
            fbPageIdAtivo={contaSelecionadaId}
            contaNome={dados?.contaSelecionada?.fbPageName || conn?.fbPageName || "intervia"}
            igUsername={dados?.contaSelecionada?.igUsername || conn?.igUsername || "@intervia"}
            onIrParaCriarPost={() => setSubAba("studio-publicacoes")}
          />

          <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-6 shadow-sm space-y-4">
          <div>
            <h3 className="text-base font-bold text-slate-900 dark:text-white">
              Ranking de Publicações (Reels, Carrosséis & Posts)
            </h3>
            <p className="text-xs text-slate-600 dark:text-slate-400">
              Legendas sanitizadas contra XSS e métricas completas de engajamento e retenção.
            </p>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400">
                  <th className="py-2.5 pr-3">Plataforma / Formato</th>
                  <th className="py-2.5 pr-3">Conteúdo (Legenda Sanitizada)</th>
                  <th className="py-2.5 pr-3">Cidade Destaque</th>
                  <th className="py-2.5 pr-3">Alcance</th>
                  <th className="py-2.5 pr-3">Salvamentos</th>
                  <th className="py-2.5 pr-3">Cliques Site</th>
                  <th className="py-2.5 text-right">Engajamento</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70">
                {(dados?.publicacoesTop || []).map((pub) => (
                  <tr key={pub.id}>
                    <td className="py-3 pr-3 whitespace-nowrap">
                      <span className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-pink-50 text-pink-800 dark:bg-pink-950/60 dark:text-pink-300">
                        {pub.plataforma} • {pub.tipoFormato}
                      </span>
                    </td>
                    <td className="py-3 pr-3 max-w-md text-slate-800 dark:text-slate-200 font-medium">
                      {pub.legenda}
                    </td>
                    <td className="py-3 pr-3 whitespace-nowrap text-slate-700 dark:text-slate-300">
                      {pub.cidadeDestaque}
                    </td>
                    <td className="py-3 pr-3 font-mono font-bold text-slate-900 dark:text-white">
                      {pub.alcance.toLocaleString("pt-BR")}
                    </td>
                    <td className="py-3 pr-3 font-mono font-bold text-indigo-600 dark:text-indigo-400">
                      {pub.salvamentos}
                    </td>
                    <td className="py-3 pr-3 font-mono font-bold text-emerald-600 dark:text-emerald-400">
                      {pub.cliquesLink}
                    </td>
                    <td className="py-3 text-right font-mono font-bold text-pink-600 dark:text-pink-400">
                      {pub.taxaEngajamento}%
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          </div>
        </div>
      )}

      {/* SUB-ABA 3: DEMOGRAFIA & VALE DO ARAGUAIA */}
      {subAba === "cidades-demografia" && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-6 shadow-sm">
            <div className="mb-4">
              <h3 className="text-base font-bold text-slate-900 dark:text-white">
                Distribuição Geográfica da Audiência (Top Cidades)
              </h3>
              <p className="text-xs text-slate-600 dark:text-slate-400">
                Penetração regional em Barra do Garças - MT, Aragarças - GO e Pontal do Araguaia - MT
              </p>
            </div>
            <div className="h-72">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={dados?.cidadesDemografia || []}
                  layout="vertical"
                  margin={{ top: 5, right: 20, left: 10, bottom: 5 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke={paleta.grade} horizontal={false} />
                  <XAxis
                    type="number"
                    tick={{ fill: paleta.textoEixo, fontSize: 11, fontWeight: 500 }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <YAxis
                    type="category"
                    dataKey="cidadeUf"
                    tick={{ fill: paleta.textoEixo, fontSize: 11, fontWeight: 600 }}
                    axisLine={false}
                    tickLine={false}
                    width={145}
                  />
                  <Tooltip
                    contentStyle={paleta.tooltipStyle}
                    itemStyle={paleta.tooltipItemStyle}
                    labelStyle={paleta.tooltipLabelStyle}
                    cursor={{ fill: paleta.cursorFill }}
                  />
                  <Bar
                    dataKey="alcanceEstimado"
                    name="Alcance na Cidade"
                    fill="#ec4899"
                    radius={[0, 8, 8, 0]}
                    barSize={22}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-6 shadow-sm space-y-4">
            <div>
              <h3 className="text-base font-bold text-slate-900 dark:text-white">
                Detalhamento Demográfico por Município
              </h3>
              <p className="text-xs text-slate-600 dark:text-slate-400">
                Mais de 81% da audiência ativa está concentrada na região metropolitana do Vale do
                Araguaia.
              </p>
            </div>
            <div className="space-y-3">
              {(dados?.cidadesDemografia || []).map((cid) => (
                <div
                  key={cid.id}
                  className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/60 p-3.5 flex items-center justify-between gap-3"
                >
                  <div>
                    <p className="text-sm font-bold text-slate-900 dark:text-white">
                      {cid.cidadeUf}
                    </p>
                    <p className="text-xs text-slate-600 dark:text-slate-400">
                      Faixa dominante: {cid.faixaEtariaDominante}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="text-sm font-mono font-bold text-pink-600 dark:text-pink-400">
                      {cid.percentualPublico}% do público
                    </p>
                    <p className="text-xs text-slate-600 dark:text-slate-400">
                      Alcance: {cid.alcanceEstimado.toLocaleString("pt-BR")}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* SUB-ABA 4: COFRE OAUTH 2.0 & APP META FOR DEVELOPERS */}
      {subAba === "cofre-oauth" && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <form
            onSubmit={handleSalvarCofreMeta}
            className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-6 shadow-sm space-y-4"
          >
            <div>
              <h3 className="text-base font-bold text-slate-900 dark:text-white">
                Cofre Criptográfico AES-256-GCM — App Meta for Developers
              </h3>
              <p className="text-xs text-slate-600 dark:text-slate-400">
                Armazene o <code>META_APP_ID</code>, <code>META_APP_SECRET</code> e o{" "}
                <code>Page/User Access Token</code>. O sistema converte automaticamente tokens de
                curta duração em <strong>Long-Lived Page Access Token</strong> permanente.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  ID do Aplicativo Meta (META_APP_ID) *
                </label>
                <input
                  type="text"
                  name="appId"
                  required
                  value={formAppId}
                  onChange={(e) => setFormAppId(e.target.value)}
                  placeholder="Ex: 123456789012345"
                  className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-xs font-mono text-slate-900 dark:text-white"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Chave Secreta (META_APP_SECRET)
                </label>
                <input
                  type="password"
                  name="appSecret"
                  value={formAppSecret}
                  onChange={(e) => setFormAppSecret(e.target.value)}
                  placeholder="••••••••••••••••••••••••"
                  className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-xs font-mono text-slate-900 dark:text-white"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Access Token (User ou Page Token da Graph API — Orgânico)
              </label>
              <input
                type="password"
                name="accessToken"
                value={formAccessToken}
                onChange={(e) => setFormAccessToken(e.target.value)}
                placeholder="EAA..."
                className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-xs font-mono text-slate-900 dark:text-white"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Token Meta Ads (System User / ads_read — Permanente, opcional)
              </label>
              <input
                type="password"
                name="adsAccessToken"
                value={formAdsAccessToken}
                onChange={(e) => setFormAdsAccessToken(e.target.value)}
                placeholder="EAA... (token exclusivo para Aba 6 Campanhas Meta Ads)"
                className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-xs font-mono text-slate-900 dark:text-white"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Facebook Page ID
                </label>
                <input
                  type="text"
                  value={formFbPageId}
                  onChange={(e) => setFormFbPageId(e.target.value)}
                  placeholder="Auto-descoberto"
                  className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-xs font-mono text-slate-900 dark:text-white"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  IG Business Account ID
                </label>
                <input
                  type="text"
                  value={formIgBusinessId}
                  onChange={(e) => setFormIgBusinessId(e.target.value)}
                  placeholder="Auto-descoberto"
                  className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-xs font-mono text-slate-900 dark:text-white"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  @Username Instagram
                </label>
                <input
                  type="text"
                  value={formIgUsername}
                  onChange={(e) => setFormIgUsername(e.target.value)}
                  placeholder="@intervia"
                  className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-xs text-slate-900 dark:text-white"
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3 pt-2">
              <Botao
                type="submit"
                variante="primario"
                tamanho="sm"
                carregando={executandoId === "salvar_cofre_meta"}
                className="!rounded-xl"
              >
                Salvar e Cifrar no Cofre AES-256-GCM
              </Botao>
              <Botao
                type="button"
                variante="secundario"
                tamanho="sm"
                carregando={executandoId === "oauth_meta"}
                onClick={iniciarOAuthMeta}
                className="!rounded-xl"
              >
                Conectar via Facebook Login OAuth 2.0
              </Botao>
            </div>
          </form>

          {/* URLs Técnicas & Conformidade LGPD/Meta */}
          <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-6 shadow-sm space-y-4">
            <div>
              <h3 className="text-base font-bold text-slate-900 dark:text-white">
                Endpoints Oficiais para o App Meta for Developers
              </h3>
              <p className="text-xs text-slate-600 dark:text-slate-400">
                Configurações técnicas vinculadas ao aplicativo empresarial da INTERVIA SOLUCOES DE INFORMATICA LTDA
                (isolado do app Chatwoot <code>chat.intervia.app.br</code>).
              </p>
            </div>

            <div className="space-y-3 text-xs">
              <div className="rounded-xl bg-slate-50 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800 p-3">
                <p className="font-semibold text-slate-700 dark:text-slate-300">
                  URI de Redirecionamento OAuth 2.0 Válido:
                </p>
                <code className="mt-1 block font-mono text-indigo-600 dark:text-indigo-400 break-all">
                  {conn?.redirectUriCallback}
                </code>
              </div>

              <div className="rounded-xl bg-slate-50 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800 p-3">
                <p className="font-semibold text-slate-700 dark:text-slate-300">
                  URL de Callback de Exclusão de Dados (LGPD Art. 18 / Meta Compliance):
                </p>
                <code className="mt-1 block font-mono text-emerald-600 dark:text-emerald-400 break-all">
                  {conn?.urlExclusaoDadosLgpd}
                </code>
              </div>

              <div className="rounded-xl bg-slate-50 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800 p-3">
                <p className="font-semibold text-slate-700 dark:text-slate-300">
                  URL da Política de Privacidade Institucional:
                </p>
                <code className="mt-1 block font-mono text-slate-800 dark:text-slate-200 break-all">
                  https://intervia.net.br/politica-de-privacidade
                </code>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
