"use client";

import { useCallback, useEffect, useState } from "react";
import { obterUrlApi, requisicaoApi } from "@/lib/api";
import { useTemaGraficos } from "@/lib/tema-graficos";
import Botao from "@/componentes/ui/botao";
import Skeleton from "@/componentes/ui/skeleton";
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

interface DashboardGbp {
  periodo?: {
    personalizado: boolean;
    dias: number;
    dataInicio: string;
    dataFim: string;
    rotulo: string;
  };
  statusConexao: {
    conectadoOAuth: boolean;
    possuiClientIdConfigurado: boolean;
    provedor: string;
    projetoCloudId: string;
    clientIdPublico: string;
    emailConectado: string;
    locationIdFixo: string;
    googleFid: string;
    storeCode: string;
    nomePerfil: string;
    enderecoOficial: string;
    statusVerificacao: string;
    redirectUriCallback: string;
    criptografiaCofre: string;
    ultimoStatus: string | null;
    ultimaMensagem: string | null;
  };
  kpis: {
    notaMedia: number;
    totalAvaliacoes: number;
    avaliacoesRespondidas: number;
    taxaRespostaPercentual: number;
    impressoesTotais: number;
    impressoesSearchTotal: number;
    impressoesMapsTotal: number;
    acoesConversaoTotais: number;
    cliquesSiteTotal: number;
    cliquesLigacaoTotal: number;
    solicitacoesRotaTotal: number;
    conversasTotal: number;
    taxaConversaoLocal: number;
    totalPostagensAtivas: number;
    totalServicosSincronizados: number;
  };
  serieTemporal: Array<{
    data: string;
    rotulo: string;
    impressoesSearch: number;
    impressoesMaps: number;
    impressoesTotais: number;
    cliquesSite: number;
    cliquesLigacao: number;
    solicitacoesRota: number;
    acoesTotais: number;
  }>;
  funilAcoes: Array<{
    acao: string;
    total: number;
    cor: string;
  }>;
  palavrasChave: Array<{
    id: number;
    anoMes: string;
    termoBusca: string;
    impressoes: number;
    cidadeInferida: string;
    urlAlvoSugerida: string;
    statusOtimizacao: string;
  }>;
  avaliacoes: Array<{
    id: number;
    googleReviewId: string;
    autorNome: string;
    notaEstrelas: number;
    comentario: string | null;
    respostaEmpresa: string | null;
    publicadoEm: string;
    visivelNoSite: boolean;
  }>;
  postagens: Array<{
    id: number;
    tipoTopico: string;
    titulo: string;
    resumo: string;
    ctaTipo: string;
    ctaUrlDestino: string;
    ctaUrlComUtm: string;
    cidadeFoco: string;
    statusPublicacao: string;
    publicadoEm: string | null;
  }>;
  servicosCatalogo: Array<{
    id: number;
    codigoServico: string;
    nomeServico: string;
    categoriaGbp: string;
    descricaoOtimizadaSeo: string;
    urlPaginaSite: string;
    cidadesAtendidas: string;
    sincronizadoGbp: boolean;
    ativo: boolean;
  }>;
}

type SubAbaGbp = "graficos-keywords" | "avaliacoes-reviews" | "postagens-utm" | "servicos-oauth";

export default function PainelGoogleBusiness() {
  const paleta = useTemaGraficos();
  const [dados, setDados] = useState<DashboardGbp | null>(null);
  const [modoPeriodo, setModoPeriodo] = useState<"7" | "30" | "90" | "personalizado">("30");
  const [dataInicio, setDataInicio] = useState<string>(() =>
    new Date(Date.now() - 29 * 86400000).toISOString().slice(0, 10)
  );
  const [dataFim, setDataFim] = useState<string>(() => new Date().toISOString().slice(0, 10));
  const [carregando, setCarregando] = useState(true);
  const [subAba, setSubAba] = useState<SubAbaGbp>("graficos-keywords");
  const [executandoId, setExecutandoId] = useState<string | null>(null);
  const [mensagem, setMensagem] = useState<{ tipo: "sucesso" | "erro"; texto: string } | null>(
    null
  );

  // Estados de Resposta de Avaliações
  const [respostasEditando, setRespostasEditando] = useState<Record<number, string>>({});
  const [novoReviewAutor, setNovoReviewAutor] = useState("");
  const [novoReviewNota, setNovoReviewNota] = useState(5);
  const [novoReviewComentario, setNovoReviewComentario] = useState("");

  // Estados de Novo Google Post com UTM
  const [postTipo, setPostTipo] = useState("OFFER");
  const [postTitulo, setPostTitulo] = useState("");
  const [postResumo, setPostResumo] = useState("");
  const [postCidade, setPostCidade] = useState("Barra do Garças - MT");
  const [postCtaTipo, setPostCtaTipo] = useState("BOOK");
  const [postCtaUrl, setPostCtaUrl] = useState("/contato");

  // Estados de Novo Serviço GBP
  const [servicoNome, setServicoNome] = useState("");
  const [servicoCategoria, setServicoCategoria] = useState("Empresa de software");
  const [servicoDescricao, setServicoDescricao] = useState("");
  const [servicoUrl, setServicoUrl] = useState("/servicos");
  const [servicoCidades, setServicoCidades] = useState(
    "Barra do Garças - MT, Pontal do Araguaia - MT, Aragarças - GO"
  );

  // Estado de Refresh Token manual para o Cofre AES-256-GCM
  const [tokenManual, setTokenManual] = useState("");

  const montarQueryPeriodo = useCallback(
    (
      modoAlvo?: "7" | "30" | "90" | "personalizado",
      iniAlvo?: string,
      fimAlvo?: string
    ) => {
      const modo = modoAlvo || modoPeriodo;
      const params = new URLSearchParams();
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
    [modoPeriodo, dataInicio, dataFim]
  );

  const carregarDashboard = useCallback(
    async (
      modoAlvo?: "7" | "30" | "90" | "personalizado",
      iniAlvo?: string,
      fimAlvo?: string
    ) => {
      setCarregando(true);
      try {
        const qs = montarQueryPeriodo(modoAlvo, iniAlvo, fimAlvo);
        const res = await requisicaoApi<DashboardGbp>(
          `/admin/google-business/dashboard?${qs}`
        );
        if (res.sucesso && res.dados) {
          setDados(res.dados);
        } else {
          setMensagem({
            tipo: "erro",
            texto: res.erro?.mensagem || "Falha ao carregar o painel do Google Business Profile.",
          });
        }
      } catch {
        setMensagem({
          tipo: "erro",
          texto: "Erro de comunicação ao consultar o módulo Google Business Profile.",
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

  const selecionarPresetPeriodo = async (preset: "7" | "30" | "90") => {
    setModoPeriodo(preset);
    const hoje = new Date().toISOString().slice(0, 10);
    const ini = new Date(Date.now() - (Number(preset) - 1) * 86400000).toISOString().slice(0, 10);
    setDataInicio(ini);
    setDataFim(hoje);
    setMensagem(null);
    await carregarDashboard(preset);
  };

  const aplicarPeriodoPersonalizado = async () => {
    if (!dataInicio || !dataFim) {
      setMensagem({ tipo: "erro", texto: "Informe a data inicial e a data final." });
      return;
    }
    setModoPeriodo("personalizado");
    setMensagem(null);
    await carregarDashboard("personalizado", dataInicio, dataFim);
  };

  const exportarRelatorioCsv = async () => {
    setExecutandoId("exportar_csv");
    setMensagem(null);
    try {
      const token = typeof window !== "undefined" ? localStorage.getItem("token") || "" : "";
      const qs = montarQueryPeriodo();
      const res = await fetch(`${obterUrlApi()}/admin/google-business/relatorio/csv?${qs}`, {
        headers: token ? { Authorization: `Bearer ${token}` } : undefined,
      });
      if (!res.ok) {
        setMensagem({ tipo: "erro", texto: "Não foi possível gerar o relatório CSV do GBP." });
        return;
      }
      const blob = await res.blob();
      const urlObj = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = urlObj;
      a.download = `relatorio-google-business-${dados?.periodo?.dataInicio || dataInicio}-a-${dados?.periodo?.dataFim || dataFim}.csv`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(urlObj);
      setMensagem({ tipo: "sucesso", texto: "Relatório CSV (Excel) baixado com sucesso!" });
    } catch {
      setMensagem({ tipo: "erro", texto: "Erro ao baixar o relatório CSV do GBP." });
    } finally {
      setExecutandoId(null);
    }
  };

  const imprimirRelatorioPdf = () => {
    if (!dados || typeof window === "undefined") return;
    const k = dados.kpis;
    const rotuloPeriodo =
      dados.periodo?.rotulo || (modoPeriodo === "personalizado" ? `${dataInicio} a ${dataFim}` : `${modoPeriodo}d`);
    const escHtml = (s: string) =>
      s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

    const linhasSerie = dados.serieTemporal
      .map(
        (s) => `<tr>
          <td>${escHtml(s.data)}</td>
          <td>${s.impressoesSearch.toLocaleString("pt-BR")}</td>
          <td>${s.impressoesMaps.toLocaleString("pt-BR")}</td>
          <td><strong>${s.impressoesTotais.toLocaleString("pt-BR")}</strong></td>
          <td>${s.cliquesSite.toLocaleString("pt-BR")}</td>
          <td>${s.cliquesLigacao.toLocaleString("pt-BR")}</td>
          <td>${s.solicitacoesRota.toLocaleString("pt-BR")}</td>
        </tr>`
      )
      .join("");

    const linhasKw = dados.palavrasChave
      .slice(0, 15)
      .map(
        (kw) => `<tr>
          <td>${escHtml(kw.termoBusca)}</td>
          <td>${kw.impressoes.toLocaleString("pt-BR")}</td>
          <td>${escHtml(kw.cidadeInferida)}</td>
          <td>${escHtml(kw.statusOtimizacao)}</td>
        </tr>`
      )
      .join("");

    const html = `<!doctype html>
<html lang="pt-BR">
<head>
  <meta charset="utf-8" />
  <title>Relatório Google Business Profile — Intervia (${escHtml(rotuloPeriodo)})</title>
  <style>
    body { font-family: Arial, sans-serif; color: #0f172a; margin: 28px; font-size: 12px; }
    h1 { font-size: 20px; margin: 0 0 4px; color: #1e1b4b; }
    .sub { color: #475569; margin-bottom: 18px; }
    .kpis { display: grid; grid-template-columns: repeat(4, 1fr); gap: 10px; margin-bottom: 20px; }
    .kpi { border: 1px solid #cbd5e1; border-radius: 10px; padding: 12px; background: #f8fafc; }
    .kpi label { font-size: 10px; text-transform: uppercase; color: #64748b; display: block; font-weight: bold; }
    .kpi strong { font-size: 20px; display: block; margin-top: 4px; }
    h2 { font-size: 14px; margin: 20px 0 8px; border-bottom: 2px solid #4f46e5; padding-bottom: 4px; }
    table { width: 100%; border-collapse: collapse; margin-bottom: 16px; }
    th, td { border: 1px solid #e2e8f0; padding: 6px 8px; text-align: left; }
    th { background: #f1f5f9; font-size: 11px; }
    @media print { body { margin: 12px; } }
  </style>
</head>
<body>
  <h1>Relatório Executivo Google Business Profile — Intervia</h1>
  <div class="sub">Location #${escHtml(dados.statusConexao.locationIdFixo)} • Período: <strong>${escHtml(rotuloPeriodo)}</strong> • Emitido em ${new Date().toLocaleString("pt-BR")}</div>
  <div class="kpis">
    <div class="kpi"><label>Reputação (GBP)</label><strong>${k.notaMedia.toFixed(1)} ★</strong><small>${k.totalAvaliacoes} avaliações • ${k.taxaRespostaPercentual}% resp.</small></div>
    <div class="kpi"><label>Impressões (${escHtml(rotuloPeriodo)})</label><strong>${k.impressoesTotais.toLocaleString("pt-BR")}</strong><small>Search: ${k.impressoesSearchTotal} • Maps: ${k.impressoesMapsTotal}</small></div>
    <div class="kpi"><label>Interações (${escHtml(rotuloPeriodo)})</label><strong>${k.acoesConversaoTotais.toLocaleString("pt-BR")}</strong><small>Site: ${k.cliquesSiteTotal} • Lig.: ${k.cliquesLigacaoTotal} • Rotas: ${k.solicitacoesRotaTotal}</small></div>
    <div class="kpi"><label>Conversão Local</label><strong>${k.taxaConversaoLocal}%</strong><small>${k.totalPostagensAtivas} Posts • ${k.totalServicosSincronizados} Serviços</small></div>
  </div>
  <h2>Série Diária (${dados.serieTemporal.length} dias)</h2>
  <table><thead><tr><th>Data</th><th>Google Search</th><th>Google Maps</th><th>Total</th><th>Site</th><th>Ligações</th><th>Rotas</th></tr></thead><tbody>${linhasSerie}</tbody></table>
  <h2>Termos de Busca Local</h2>
  <table><thead><tr><th>Termo</th><th>Impressões</th><th>Cidade</th><th>Status</th></tr></thead><tbody>${linhasKw}</tbody></table>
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

  const sincronizarAgora = async () => {
    setExecutandoId("sincronizar");
    setMensagem(null);
    try {
      const payload: Record<string, any> = {
        dias: modoPeriodo === "personalizado" ? 30 : Number(modoPeriodo),
      };
      if (modoPeriodo === "personalizado" && dataInicio && dataFim) {
        payload.dataInicio = dataInicio;
        payload.dataFim = dataFim;
      }
      const res = await requisicaoApi<any>("/admin/google-business/sincronizar", {
        method: "POST",
        body: JSON.stringify(payload),
      });
      if (res.sucesso && res.dados) {
        if (res.dados.dashboard) setDados(res.dados.dashboard);
        else await carregarDashboard();
        setMensagem({
          tipo: "sucesso",
          texto: res.dados.mensagem || "Sincronização concluída com sucesso.",
        });
      } else {
        setMensagem({
          tipo: "erro",
          texto: res.erro?.mensagem || "Falha ao sincronizar com o Google Business Profile.",
        });
      }
    } catch {
      setMensagem({ tipo: "erro", texto: "Erro de rede ao sincronizar dados do GBP." });
    } finally {
      setExecutandoId(null);
    }
  };

  const iniciarFluxoOAuth = async () => {
    setExecutandoId("oauth");
    try {
      const res = await requisicaoApi<{ urlConsentimento: string }>(
        "/admin/google-business/oauth/iniciar",
        { method: "POST" }
      );
      if (res.sucesso && res.dados?.urlConsentimento) {
        window.location.href = res.dados.urlConsentimento;
      } else {
        setMensagem({
          tipo: "erro",
          texto: "Não foi possível iniciar o fluxo OAuth 2.0 do Google Business.",
        });
      }
    } finally {
      setExecutandoId(null);
    }
  };

  const enviarTermoParaMotorSeo = async (termoBusca: string) => {
    setExecutandoId(`seo_${termoBusca}`);
    setMensagem(null);
    try {
      const res = await requisicaoApi<any>("/admin/google-business/enviar-oportunidade-seo", {
        method: "POST",
        body: JSON.stringify({ termoBusca }),
      });
      if (res.sucesso) {
        setMensagem({
          tipo: "sucesso",
          texto: `Palavra-chave "${termoBusca}" enviada para a fila do Motor Autônomo de SEO com sucesso!`,
        });
        await carregarDashboard();
      } else {
        setMensagem({
          tipo: "erro",
          texto: res.erro?.mensagem || "Erro ao enviar palavra-chave ao Motor Autônomo.",
        });
      }
    } finally {
      setExecutandoId(null);
    }
  };

  const sugerirRespostaIA = async (av: DashboardGbp["avaliacoes"][0]) => {
    setExecutandoId(`sugerir_${av.id}`);
    try {
      const res = await requisicaoApi<{ sugestao: string }>(
        "/admin/google-business/avaliacoes/sugerir-resposta",
        {
          method: "POST",
          body: JSON.stringify({
            autorNome: av.autorNome,
            notaEstrelas: av.notaEstrelas,
            comentario: av.comentario,
          }),
        }
      );
      if (res.sucesso && res.dados?.sugestao) {
        setRespostasEditando((prev) => ({ ...prev, [av.id]: res.dados!.sugestao }));
      }
    } finally {
      setExecutandoId(null);
    }
  };

  const salvarRespostaAvaliacao = async (id: number) => {
    const texto = respostasEditando[id];
    if (!texto || !texto.trim()) return;
    setExecutandoId(`resp_${id}`);
    setMensagem(null);
    try {
      const res = await requisicaoApi<any>(`/admin/google-business/avaliacoes/${id}/responder`, {
        method: "POST",
        body: JSON.stringify({ respostaEmpresa: texto }),
      });
      if (res.sucesso) {
        setMensagem({
          tipo: "sucesso",
          texto: "Resposta publicada com entidades de SEO Local e cache ISR revalidado!",
        });
        await carregarDashboard();
      } else {
        setMensagem({
          tipo: "erro",
          texto: res.erro?.mensagem || "Erro ao publicar resposta.",
        });
      }
    } finally {
      setExecutandoId(null);
    }
  };

  const alternarVisibilidadeReview = async (id: number, visivelAtual: boolean) => {
    setExecutandoId(`vis_${id}`);
    try {
      await requisicaoApi<any>(`/admin/google-business/avaliacoes/${id}/visibilidade`, {
        method: "POST",
        body: JSON.stringify({ visivelNoSite: !visivelAtual }),
      });
      await carregarDashboard();
    } finally {
      setExecutandoId(null);
    }
  };

  const handleCadastrarReview = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!novoReviewAutor.trim() || !novoReviewComentario.trim()) return;
    setExecutandoId("criar_review");
    setMensagem(null);
    try {
      const res = await requisicaoApi<any>("/admin/google-business/avaliacoes", {
        method: "POST",
        body: JSON.stringify({
          autorNome: novoReviewAutor,
          notaEstrelas: novoReviewNota,
          comentario: novoReviewComentario,
          visivelNoSite: true,
        }),
      });
      if (res.sucesso) {
        setNovoReviewAutor("");
        setNovoReviewComentario("");
        setMensagem({
          tipo: "sucesso",
          texto: "Avaliação verificada adicionada ao cache e injetada no AggregateRating JSON-LD!",
        });
        await carregarDashboard();
      }
    } finally {
      setExecutandoId(null);
    }
  };

  const handleCriarPostagem = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!postTitulo.trim() || !postResumo.trim()) return;
    setExecutandoId("criar_post");
    setMensagem(null);
    try {
      const res = await requisicaoApi<any>("/admin/google-business/postagens", {
        method: "POST",
        body: JSON.stringify({
          tipoTopico: postTipo,
          titulo: postTitulo,
          resumo: postResumo,
          cidadeFoco: postCidade,
          ctaTipo: postCtaTipo,
          ctaUrlDestino: postCtaUrl,
        }),
      });
      if (res.sucesso) {
        setPostTitulo("");
        setPostResumo("");
        const aoVivo = Boolean(res.dados?.publicadoNoGoogleMaps);
        setMensagem({
          tipo: "sucesso",
          texto: aoVivo
            ? "Google Post publicado ao vivo no Google Perfil da Empresa / Maps com UTM para o GA4!"
            : "Google Post salvo com link UTM (conecte o OAuth GBP na aba 4 para publicação direta no Maps).",
        });
        await carregarDashboard();
      } else {
        setMensagem({
          tipo: "erro",
          texto: res.erro?.mensagem || "Falha ao criar Google Post.",
        });
      }
    } finally {
      setExecutandoId(null);
    }
  };

  const handlePublicarUltimoArtigoGbp = async () => {
    setExecutandoId("auto_post_artigo");
    setMensagem(null);
    try {
      const res = await requisicaoApi<any>(
        "/admin/google-business/postagens/publicar-ultimo-artigo",
        { method: "POST" }
      );
      if (res.sucesso) {
        const d = res.dados;
        setMensagem({
          tipo: "sucesso",
          texto: d?.ignorado
            ? d.motivo || "Últimos artigos já sincronizados com o Google Perfil da Empresa."
            : d?.post?.publicadoNoGoogleMaps
            ? `Artigo "${d.post.titulo}" publicado automaticamente no Google Perfil da Empresa / Maps!`
            : `Artigo "${d?.post?.titulo || "recente"}" enfileirado no painel GBP com link UTM.`,
        });
        await carregarDashboard();
      } else {
        setMensagem({
          tipo: "erro",
          texto: res.erro?.mensagem || "Falha ao publicar último artigo no GBP.",
        });
      }
    } finally {
      setExecutandoId(null);
    }
  };

  const handleSalvarServico = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!servicoNome.trim() || !servicoDescricao.trim()) return;
    setExecutandoId("salvar_servico");
    setMensagem(null);
    try {
      const res = await requisicaoApi<any>("/admin/google-business/servicos", {
        method: "POST",
        body: JSON.stringify({
          nomeServico: servicoNome,
          categoriaGbp: servicoCategoria,
          descricaoOtimizadaSeo: servicoDescricao,
          urlPaginaSite: servicoUrl,
          cidadesAtendidas: servicoCidades,
        }),
      });
      if (res.sucesso) {
        setServicoNome("");
        setServicoDescricao("");
        setMensagem({
          tipo: "sucesso",
          texto: "Serviço otimizado salvo no catálogo do Google Business Profile!",
        });
        await carregarDashboard();
      }
    } finally {
      setExecutandoId(null);
    }
  };

  const handleSalvarTokenManual = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!tokenManual.trim()) return;
    setExecutandoId("salvar_token_cofre");
    setMensagem(null);
    try {
      const res = await requisicaoApi<any>("/admin/google-business/cofre/token", {
        method: "POST",
        body: JSON.stringify({
          refreshToken: tokenManual,
          emailConectado: "intervia@gmail.com",
        }),
      });
      if (res.sucesso) {
        setTokenManual("");
        setMensagem({
          tipo: "sucesso",
          texto: "Refresh Token OAuth 2.0 cifrado com AES-256-GCM no Cofre Zero-Trust!",
        });
        await carregarDashboard();
      } else {
        setMensagem({
          tipo: "erro",
          texto: res.erro?.mensagem || "Falha ao salvar token no cofre.",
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
      {/* Banner Executivo Google Business Profile (Location Pinning #10891585428540635675) */}
      <div className="rounded-2xl bg-gradient-to-br from-slate-900 via-indigo-950 to-slate-900 border border-indigo-500/30 p-6 text-white shadow-lg">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-500/20 border border-emerald-400/40 text-emerald-200 text-xs font-semibold">
                <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                Perfil Confirmado • Location #{conn?.locationIdFixo || "10891585428540635675"}
              </span>
              <span className="px-2.5 py-1 rounded-full bg-indigo-500/20 border border-indigo-400/30 text-indigo-200 text-xs font-mono">
                Store Code: {conn?.storeCode || "INTERVIA-BG-MT-01"}
              </span>
              <span className="px-2.5 py-1 rounded-full bg-white/10 text-slate-200 text-xs font-mono">
                FID: {conn?.googleFid || "11779331366005376259"}
              </span>
            </div>
            <h2 className="text-sm font-bold tracking-tight text-white">
              Google Business Profile (Google Meu Negócio) — Domínio Local Pack #1
            </h2>
            <p className="text-xs sm:text-sm text-slate-300 max-w-3xl">
              {conn?.enderecoOficial ||
                "Rua C, Quadra 32, Lote 14 - Jardim Ouro Fino, Barra do Garças - MT, 78600-584"}{" "}
              • Foco metropolitano: <strong>Barra do Garças - MT</strong>,{" "}
              <strong>Pontal do Araguaia - MT</strong> e <strong>Aragarças - GO</strong>.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <Botao
              type="button"
              variante="primario"
              tamanho="sm"
              carregando={executandoId === "sincronizar"}
              onClick={sincronizarAgora}
              className="!rounded-xl !px-4 !py-2.5"
            >
              Sincronizar GBP Agora
            </Botao>
            <a
              href="https://business.google.com/n/10891585428540635675/profile?hl=pt-BR&fid=11779331366005376259"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-white/10 hover:bg-white/15 border border-white/15 text-xs font-semibold text-white transition"
            >
              Abrir no Google Business ↗
            </a>
          </div>
        </div>

        {/* Barra de Relatórios por Período (7d / 30d / 90d / Data Personalizada + CSV & PDF) */}
        <div className="mt-4 pt-4 border-t border-white/10 flex flex-col xl:flex-row xl:items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-semibold text-indigo-200 uppercase tracking-wider mr-1">
              Período do Relatório:
            </span>
            {(["7", "30", "90"] as const).map((p) => (
              <button
                key={p}
                type="button"
                onClick={() => selecionarPresetPeriodo(p)}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition ${
                  modoPeriodo === p
                    ? "bg-indigo-500 text-white shadow-sm"
                    : "bg-white/10 text-slate-200 hover:bg-white/20 border border-white/15"
                }`}
              >
                {p} dias
              </button>
            ))}

            <div className="flex flex-wrap items-center gap-1.5 ml-1">
              <input
                type="date"
                aria-label="Data inicial do relatório GBP"
                value={dataInicio}
                onChange={(e) => {
                  setDataInicio(e.target.value);
                  setModoPeriodo("personalizado");
                }}
                className="rounded-xl bg-slate-950/80 border border-white/20 px-2.5 py-1.5 text-xs text-white focus:border-indigo-400 focus:outline-none"
              />
              <span className="text-xs text-slate-300">até</span>
              <input
                type="date"
                aria-label="Data final do relatório GBP"
                value={dataFim}
                onChange={(e) => {
                  setDataFim(e.target.value);
                  setModoPeriodo("personalizado");
                }}
                className="rounded-xl bg-slate-950/80 border border-white/20 px-2.5 py-1.5 text-xs text-white focus:border-indigo-400 focus:outline-none"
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

      {/* 4 KPIs Executivos do Local Pack */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-5 shadow-sm">
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            Reputação & Estrelas (GBP)
          </p>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-lg xl:text-[22px] font-extrabold text-amber-500">
              {kpis?.notaMedia?.toFixed(1) || "5.0"} ★
            </span>
            <span className="text-xs font-semibold text-emerald-600 dark:text-emerald-400">
              {kpis?.taxaRespostaPercentual ?? 100}% respondidas
            </span>
          </div>
          <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
            {kpis?.totalAvaliacoes ?? 0} avaliações verificadas no Schema.org
          </p>
        </div>

        <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-5 shadow-sm">
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            Impressões (Search + Maps)
          </p>
          <p className="mt-2 text-lg xl:text-[22px] font-extrabold text-slate-900 dark:text-white tabular-nums">
            {(kpis?.impressoesTotais ?? 0).toLocaleString("pt-BR")}
          </p>
          <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
            Pesquisa: {(kpis?.impressoesSearchTotal ?? 0).toLocaleString("pt-BR")} • Maps:{" "}
            {(kpis?.impressoesMapsTotal ?? 0).toLocaleString("pt-BR")}
          </p>
        </div>

        <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-5 shadow-sm">
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            Interações Diretas ({dados?.periodo?.rotulo || `${modoPeriodo}d`})
          </p>
          <p className="mt-2 text-lg xl:text-[22px] font-extrabold text-indigo-600 dark:text-indigo-400 tabular-nums">
            {(kpis?.acoesConversaoTotais ?? 0).toLocaleString("pt-BR")}
          </p>
          <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
            Site: {kpis?.cliquesSiteTotal ?? 0} • Ligações: {kpis?.cliquesLigacaoTotal ?? 0} • Rotas:{" "}
            {kpis?.solicitacoesRotaTotal ?? 0}
          </p>
        </div>

        <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-5 shadow-sm">
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            Conversão Local & Ativos
          </p>
          <p className="mt-2 text-lg xl:text-[22px] font-extrabold text-emerald-600 dark:text-emerald-400 tabular-nums">
            {kpis?.taxaConversaoLocal ?? 0}%
          </p>
          <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
            {kpis?.totalPostagensAtivas ?? 0} Google Posts • {kpis?.totalServicosSincronizados ?? 0}{" "}
            Serviços SEO
          </p>
        </div>
      </div>

      {/* Sub-navegação Interna do Módulo GBP (Swipe horizontal no mobile + wrap no desktop) */}
      <div className="flex items-center gap-2 overflow-x-auto md:flex-wrap md:overflow-visible border-b border-slate-200 dark:border-slate-800 pb-3 -mx-1 px-1 snap-x snap-mandatory">
        {[
          { id: "graficos-keywords", rotulo: "1. Gráficos & Busca Local" },
          {
            id: "avaliacoes-reviews",
            rotulo: `2. Avaliações IA (${dados?.avaliacoes?.length || 0})`,
          },
          {
            id: "postagens-utm",
            rotulo: `3. Google Posts + UTM (${dados?.postagens?.length || 0})`,
          },
          {
            id: "servicos-oauth",
            rotulo: `4. Serviços & OAuth (${dados?.servicosCatalogo?.length || 0})`,
          },
        ].map((aba) => (
          <button
            key={aba.id}
            type="button"
            onClick={() => setSubAba(aba.id as SubAbaGbp)}
            className={`shrink-0 snap-start min-h-[40px] whitespace-nowrap px-3.5 sm:px-4 py-2 rounded-xl text-xs font-bold transition-all ${
              subAba === aba.id
                ? "bg-indigo-600 text-white shadow-sm"
                : "bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-800"
            }`}
          >
            {aba.rotulo}
          </button>
        ))}
      </div>

      {/* SUB-ABA 1: GRÁFICOS & PALAVRAS-CHAVE LOCAIS */}
      {subAba === "graficos-keywords" && (
        <div className="space-y-4 sm:space-y-6 min-w-0">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 sm:gap-6 min-w-0">
            {/* Gráfico 1: Google Search vs. Google Maps */}
            <div className="lg:col-span-2 min-w-0 overflow-hidden rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-4 sm:p-6 shadow-sm">
              <div className="mb-3 sm:mb-4 min-w-0">
                <h3 className="text-sm sm:text-base font-bold text-slate-900 dark:text-white leading-snug break-words">
                  Descoberta Diária: Google Search vs. Google Maps ({dados?.periodo?.rotulo || `${modoPeriodo} dias`})
                </h3>
                <p className="text-[11px] sm:text-xs text-slate-600 dark:text-slate-400 mt-0.5 break-words">
                  Evolução de impressões orgânicas na Busca e no Mapa para Location #10891585428540635675
                </p>
              </div>
              <div className="w-full min-w-0" style={{ height: 270 }}>
                <ResponsiveContainer width="100%" height={270} minWidth={0}>
                  <AreaChart
                    data={dados?.serieTemporal || []}
                    margin={{ top: 8, right: 8, left: -12, bottom: 0 }}
                  >
                    <defs>
                      <linearGradient id="gradGbpSearch" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#6366f1" stopOpacity={0.4} />
                        <stop offset="95%" stopColor="#6366f1" stopOpacity={0.0} />
                      </linearGradient>
                      <linearGradient id="gradGbpMaps" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#10b981" stopOpacity={0.4} />
                        <stop offset="95%" stopColor="#10b981" stopOpacity={0.0} />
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
                      name="Google Search (Pesquisa)"
                      dataKey="impressoesSearch"
                      stroke="#6366f1"
                      strokeWidth={2.5}
                      fill="url(#gradGbpSearch)"
                    />
                    <Area
                      type="monotone"
                      name="Google Maps (Local Pack)"
                      dataKey="impressoesMaps"
                      stroke="#10b981"
                      strokeWidth={2.5}
                      fill="url(#gradGbpMaps)"
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* Gráfico 2: Funil de Ações de Conversão */}
            <div className="min-w-0 overflow-hidden rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-4 sm:p-6 shadow-sm">
              <div className="mb-3 sm:mb-4 min-w-0">
                <h3 className="text-sm sm:text-base font-bold text-slate-900 dark:text-white leading-snug break-words">
                  Ações de Conversão no Perfil
                </h3>
                <p className="text-[11px] sm:text-xs text-slate-600 dark:text-slate-400 mt-0.5 break-words">
                  Cliques diretos gerados pelo card da empresa no Google
                </p>
              </div>
              <div className="w-full min-w-0" style={{ height: 270 }}>
                <ResponsiveContainer width="100%" height={270} minWidth={0}>
                  <BarChart
                    data={dados?.funilAcoes || []}
                    margin={{ top: 8, right: 8, left: -12, bottom: 0 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke={paleta.grade} vertical={false} />
                    <XAxis
                      dataKey="acao"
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
                    <Bar dataKey="total" name="Interações" radius={[8, 8, 0, 0]} barSize={38}>
                      {(dados?.funilAcoes || []).map((item, idx) => (
                        <Cell key={idx} fill={item.cor} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>

          {/* Tabela + Gráfico de Palavras-Chave de Busca Local (Search Keywords) */}
          <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-6 shadow-sm space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-base font-bold text-slate-900 dark:text-white">
                  Palavras-Chave de Busca Local (Google Business Search Keywords)
                </h3>
                <p className="text-xs text-slate-600 dark:text-slate-400">
                  Termos pesquisados pelos clientes em Barra do Garças - MT, Pontal do Araguaia - MT e
                  Aragarças - GO. Envie qualquer termo em 1 clique para o Motor Autônomo de SEO.
                </p>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400">
                    <th className="py-2.5 pr-3">Termo Pesquisado no Google / Maps</th>
                    <th className="py-2.5 pr-3">Cidade / Região Inferida</th>
                    <th className="py-2.5 pr-3">Impressões GBP</th>
                    <th className="py-2.5 pr-3">Landing Page Alvo</th>
                    <th className="py-2.5 pr-3">Status</th>
                    <th className="py-2.5 text-right">Sinergia Motor SEO</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70">
                  {(dados?.palavrasChave || []).map((kw) => (
                    <tr key={kw.id}>
                      <td className="py-3 pr-3 font-semibold text-slate-900 dark:text-white">
                        {kw.termoBusca}
                      </td>
                      <td className="py-3 pr-3 text-slate-700 dark:text-slate-300">
                        {kw.cidadeInferida}
                      </td>
                      <td className="py-3 pr-3 font-mono font-bold text-indigo-600 dark:text-indigo-400">
                        {kw.impressoes.toLocaleString("pt-BR")}
                      </td>
                      <td className="py-3 pr-3 font-mono text-slate-600 dark:text-slate-300">
                        {kw.urlAlvoSugerida}
                      </td>
                      <td className="py-3 pr-3">
                        <span className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-indigo-50 text-indigo-800 dark:bg-indigo-950/60 dark:text-indigo-300">
                          {kw.statusOtimizacao}
                        </span>
                      </td>
                      <td className="py-3 text-right">
                        <Botao
                          type="button"
                          variante="secundario"
                          tamanho="sm"
                          carregando={executandoId === `seo_${kw.termoBusca}`}
                          onClick={() => enviarTermoParaMotorSeo(kw.termoBusca)}
                          className="!rounded-lg !text-xs"
                        >
                          Enviar p/ Motor Autônomo SEO
                        </Botao>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* SUB-ABA 2: CENTRAL DE AVALIAÇÕES (REVIEWS) & RESPOSTA INTELIGENTE */}
      {subAba === "avaliacoes-reviews" && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 space-y-4">
            {(dados?.avaliacoes || []).map((av) => (
              <div
                key={av.id}
                className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-5 shadow-sm space-y-3"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="text-sm font-bold text-slate-900 dark:text-white">{av.autorNome}</p>
                    <p className="text-xs font-semibold text-amber-500">
                      {"★".repeat(av.notaEstrelas)} ({av.notaEstrelas}.0)
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => alternarVisibilidadeReview(av.id, av.visivelNoSite)}
                      className={`px-3 py-1 rounded-full text-xs font-semibold border transition ${
                        av.visivelNoSite
                          ? "bg-emerald-50 text-emerald-800 border-emerald-300 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-800"
                          : "bg-slate-100 text-slate-600 border-slate-300 dark:bg-slate-800 dark:text-slate-400 dark:border-slate-700"
                      }`}
                    >
                      {av.visivelNoSite ? "Visível no Site & Schema.org" : "Oculta no Site"}
                    </button>
                  </div>
                </div>

                <p className="text-xs sm:text-sm text-slate-700 dark:text-slate-300 bg-slate-50 dark:bg-slate-950/60 p-3.5 rounded-xl border border-slate-200/70 dark:border-slate-800">
                  “{av.comentario}”
                </p>

                {av.respostaEmpresa && (
                  <div className="pl-4 border-l-2 border-indigo-500 space-y-1">
                    <p className="text-[11px] font-bold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
                      Resposta Oficial Intervia (SEO Local):
                    </p>
                    <p className="text-xs text-slate-600 dark:text-slate-300">{av.respostaEmpresa}</p>
                  </div>
                )}

                <div className="pt-2 space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                      Editar / Publicar Resposta Otimizada:
                    </label>
                    <button
                      type="button"
                      onClick={() => sugerirRespostaIA(av)}
                      className="text-xs font-semibold text-indigo-600 dark:text-indigo-400 hover:underline"
                    >
                      {executandoId === `sugerir_${av.id}`
                        ? "Gerando sugestão..."
                        : "✨ Gerar Sugestão com Palavras-Chave Locais"}
                    </button>
                  </div>
                  <div className="flex flex-col sm:flex-row gap-2">
                    <textarea
                      rows={2}
                      value={respostasEditando[av.id] ?? av.respostaEmpresa ?? ""}
                      onChange={(e) =>
                        setRespostasEditando((prev) => ({ ...prev, [av.id]: e.target.value }))
                      }
                      placeholder="Escreva ou gere uma resposta mencionando o serviço e a cidade..."
                      className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-xs text-slate-900 dark:text-white"
                    />
                    <Botao
                      type="button"
                      variante="primario"
                      tamanho="sm"
                      carregando={executandoId === `resp_${av.id}`}
                      onClick={() => salvarRespostaAvaliacao(av.id)}
                      className="!rounded-xl shrink-0"
                    >
                      Salvar Resposta
                    </Botao>
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* Formulário para Sincronizar/Cadastrar Nova Avaliação Verificada */}
          <form
            onSubmit={handleCadastrarReview}
            className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-6 shadow-sm space-y-4 h-fit"
          >
            <div>
              <h3 className="text-base font-bold text-slate-900 dark:text-white">
                Adicionar Avaliação Verificada ao Cache Schema.org
              </h3>
              <p className="text-xs text-slate-600 dark:text-slate-400">
                Espelha avaliações reais do Google Meu Negócio no JSON-LD{" "}
                <code>AggregateRating</code> da Home e das Landing Pages regionais.
              </p>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Nome do Cliente & Cidade *
              </label>
              <input
                type="text"
                required
                value={novoReviewAutor}
                onChange={(e) => setNovoReviewAutor(e.target.value)}
                placeholder="Ex: João Henrique — Empresário (Barra do Garças - MT)"
                className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-xs text-slate-900 dark:text-white"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Nota (Estrelas)
              </label>
              <select
                value={novoReviewNota}
                onChange={(e) => setNovoReviewNota(Number(e.target.value))}
                className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-xs text-slate-900 dark:text-white"
              >
                <option value={5}>5 Estrelas (★★★★★)</option>
                <option value={4}>4 Estrelas (★★★★)</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Comentário do Cliente *
              </label>
              <textarea
                rows={4}
                required
                value={novoReviewComentario}
                onChange={(e) => setNovoReviewComentario(e.target.value)}
                placeholder="Cole o texto da avaliação deixada no Google..."
                className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-xs text-slate-900 dark:text-white"
              />
            </div>

            <Botao
              type="submit"
              variante="primario"
              tamanho="sm"
              carregando={executandoId === "criar_review"}
              className="w-full !rounded-xl"
            >
              Salvar & Atualizar Schema.org
            </Botao>
          </form>
        </div>
      )}

      {/* SUB-ABA 3: PUBLICADOR DE GOOGLE POSTS COM UTM AUTOMÁTICA */}
      {subAba === "postagens-utm" && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <form
            onSubmit={handleCriarPostagem}
            className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-6 shadow-sm space-y-4 h-fit"
          >
            <div>
              <h3 className="text-base font-bold text-slate-900 dark:text-white">
                Publicar Google Post com UTM Automática
              </h3>
              <p className="text-xs text-slate-600 dark:text-slate-400">
                Gera postagens otimizadas para Barra do Garças, Pontal do Araguaia e Aragarças com{" "}
                <code>utm_source=google&utm_medium=organic&utm_campaign=gbp_post</code>.
              </p>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Tipo de Post
                </label>
                <select
                  value={postTipo}
                  onChange={(e) => setPostTipo(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-xs text-slate-900 dark:text-white"
                >
                  <option value="OFFER">Oferta / Diagnóstico</option>
                  <option value="STANDARD">Novidade / Atualização</option>
                  <option value="EVENT">Evento</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Cidade Foco
                </label>
                <select
                  value={postCidade}
                  onChange={(e) => setPostCidade(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-xs text-slate-900 dark:text-white"
                >
                  <option value="Barra do Garças - MT">Barra do Garças - MT</option>
                  <option value="Pontal do Araguaia - MT">Pontal do Araguaia - MT</option>
                  <option value="Aragarças - GO">Aragarças - GO</option>
                  <option value="Vale do Araguaia (MT/GO)">Vale do Araguaia (MT/GO)</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Título da Postagem *
              </label>
              <input
                type="text"
                required
                value={postTitulo}
                onChange={(e) => setPostTitulo(e.target.value)}
                placeholder="Ex: Desenvolvimento de Sistemas e CRM com IA em Barra do Garças"
                className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-xs text-slate-900 dark:text-white"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Texto Otimizado (SEO Local) *
              </label>
              <textarea
                rows={4}
                required
                value={postResumo}
                onChange={(e) => setPostResumo(e.target.value)}
                placeholder="Descreva a solução mencionando os benefícios e o agendamento de 30 min via Google Meet..."
                className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-xs text-slate-900 dark:text-white"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Botão CTA
                </label>
                <select
                  value={postCtaTipo}
                  onChange={(e) => setPostCtaTipo(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-xs text-slate-900 dark:text-white"
                >
                  <option value="BOOK">Agendar (30 min)</option>
                  <option value="LEARN_MORE">Saiba Mais</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Página de Destino
                </label>
                <select
                  value={postCtaUrl}
                  onChange={(e) => setPostCtaUrl(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-xs text-slate-900 dark:text-white"
                >
                  <option value="/contato">/agendamento (Meet 30m)</option>
                  <option value="/desenvolvimento-de-software-barra-do-garcas-mt">
                    LP Barra do Garças - MT
                  </option>
                  <option value="/desenvolvimento-de-software-pontal-do-araguaia-mt">
                    LP Pontal do Araguaia - MT
                  </option>
                  <option value="/desenvolvimento-de-software-aragarcas-go">
                    LP Aragarças - GO
                  </option>
                  <option value="/crm-whatsapp-ia">/crm-whatsapp-ia</option>
                  <option value="/trafego-pago">/trafego-pago</option>
                </select>
              </div>
            </div>

            <Botao
              type="submit"
              variante="primario"
              tamanho="sm"
              carregando={executandoId === "criar_post"}
              className="w-full !rounded-xl"
            >
              Publicar Post com Link UTM
            </Botao>

            <div className="pt-3 border-t border-slate-200/80 dark:border-slate-800 space-y-2">
              <p className="text-[11px] text-slate-600 dark:text-slate-400">
                Automação ativa: todo novo artigo publicado em <strong>/admin/servicos</strong> é enviado automaticamente para o Google Perfil da Empresa / Maps.
              </p>
              <Botao
                type="button"
                variante="secundario"
                tamanho="sm"
                carregando={executandoId === "auto_post_artigo"}
                onClick={handlePublicarUltimoArtigoGbp}
                className="w-full !rounded-xl"
              >
                Publicar Último Artigo do Blog no Google Maps
              </Botao>
            </div>
          </form>

          <div className="lg:col-span-2 space-y-4">
            {(dados?.postagens || []).map((p) => (
              <div
                key={p.id}
                className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-5 shadow-sm space-y-3"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-indigo-50 text-indigo-800 dark:bg-indigo-950/60 dark:text-indigo-300">
                      {p.tipoTopico}
                    </span>
                    <span className="text-xs font-semibold text-slate-600 dark:text-slate-400">
                      📍 {p.cidadeFoco}
                    </span>
                  </div>
                  <span className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-50 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300">
                    {p.statusPublicacao}
                  </span>
                </div>

                <h4 className="text-sm font-bold text-slate-900 dark:text-white">{p.titulo}</h4>
                <p className="text-xs text-slate-600 dark:text-slate-300">{p.resumo}</p>

                <div className="rounded-xl bg-slate-50 dark:bg-slate-950/60 border border-slate-200/80 dark:border-slate-800 p-3 text-xs space-y-1">
                  <p className="font-semibold text-slate-700 dark:text-slate-300">
                    URL Rastreada no GA4 (UTM):
                  </p>
                  <code className="block font-mono text-[11px] text-indigo-600 dark:text-indigo-400 break-all">
                    {p.ctaUrlComUtm}
                  </code>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* SUB-ABA 4: CATÁLOGO DE SERVIÇOS GBP & COFRE OAUTH 2.0 */}
      {subAba === "servicos-oauth" && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-6 shadow-sm space-y-4">
              <div>
                <h3 className="text-base font-bold text-slate-900 dark:text-white">
                  Catálogo de Serviços Otimizados do Google Business Profile
                </h3>
                <p className="text-xs text-slate-600 dark:text-slate-400">
                  Serviços estruturados com entidades locais de Barra do Garças - MT, Pontal do
                  Araguaia - MT e Aragarças - GO.
                </p>
              </div>

              <div className="space-y-3">
                {(dados?.servicosCatalogo || []).map((s) => (
                  <div
                    key={s.id}
                    className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/60 p-4 space-y-1.5"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-sm font-bold text-slate-900 dark:text-white">
                        {s.nomeServico}
                      </span>
                      <span className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-indigo-50 text-indigo-800 dark:bg-indigo-950/60 dark:text-indigo-300">
                        {s.categoriaGbp}
                      </span>
                    </div>
                    <p className="text-xs text-slate-600 dark:text-slate-300">
                      {s.descricaoOtimizadaSeo}
                    </p>
                    <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-[11px] text-slate-500 dark:text-slate-400">
                      <span>📍 {s.cidadesAtendidas}</span>
                      <code className="font-mono text-indigo-600 dark:text-indigo-400">
                        {s.urlPaginaSite}
                      </code>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Adicionar / Atualizar Serviço GBP + Conexão OAuth 2.0 */}
            <div className="space-y-6">
              <form
                onSubmit={handleSalvarServico}
                className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-6 shadow-sm space-y-3"
              >
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                  + Novo Serviço Otimizado no GBP
                </h3>
                <input
                  type="text"
                  required
                  value={servicoNome}
                  onChange={(e) => setServicoNome(e.target.value)}
                  placeholder="Nome do Serviço (ex: ERP Cloud & NFS-e)"
                  className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-xs text-slate-900 dark:text-white"
                />
                <input
                  type="text"
                  value={servicoCategoria}
                  onChange={(e) => setServicoCategoria(e.target.value)}
                  placeholder="Categoria GBP (ex: Empresa de software)"
                  className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-xs text-slate-900 dark:text-white"
                />
                <textarea
                  rows={3}
                  required
                  value={servicoDescricao}
                  onChange={(e) => setServicoDescricao(e.target.value)}
                  placeholder="Descrição de até 300 caracteres com palavras-chave locais..."
                  className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-xs text-slate-900 dark:text-white"
                />
                <input
                  type="text"
                  value={servicoUrl}
                  onChange={(e) => setServicoUrl(e.target.value)}
                  placeholder="URL da página no site (ex: /servicos)"
                  className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-xs text-slate-900 dark:text-white"
                />
                <Botao
                  type="submit"
                  variante="primario"
                  tamanho="sm"
                  carregando={executandoId === "salvar_servico"}
                  className="w-full !rounded-xl"
                >
                  Salvar no Catálogo GBP
                </Botao>
              </form>

              {/* Card Cofre Zero-Trust OAuth 2.0 */}
              <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-6 shadow-sm space-y-3">
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                  Cofre OAuth 2.0 AES-256-GCM (GCP {conn?.projetoCloudId})
                </h3>
                <p className="text-xs text-slate-600 dark:text-slate-400">
                  Conta: <strong>{conn?.emailConectado}</strong> • Status:{" "}
                  <strong>{conn?.ultimoStatus}</strong>
                </p>
                <Botao
                  type="button"
                  variante="secundario"
                  tamanho="sm"
                  carregando={executandoId === "oauth"}
                  onClick={iniciarFluxoOAuth}
                  className="w-full !rounded-xl"
                >
                  Autorizar via Google OAuth 2.0
                </Botao>

                <form onSubmit={handleSalvarTokenManual} className="pt-2 space-y-2">
                  <input
                    type="password"
                    value={tokenManual}
                    onChange={(e) => setTokenManual(e.target.value)}
                    placeholder="Ou cole Refresh Token OAuth 2.0 para cifrar..."
                    className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-xs text-slate-900 dark:text-white"
                  />
                  <Botao
                    type="submit"
                    variante="secundario"
                    tamanho="sm"
                    carregando={executandoId === "salvar_token_cofre"}
                    className="w-full !rounded-xl"
                  >
                    Cifrar Token no Cofre AES-256-GCM
                  </Botao>
                </form>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
