"use client";

import { useEffect, useState, useCallback } from "react";
import AdminLayout from "@/componentes/AdminLayout";
import CabecalhoPagina from "@/componentes/admin/CabecalhoPagina";
import Skeleton from "@/componentes/ui/skeleton";
import Botao from "@/componentes/ui/botao";
import Badge from "@/componentes/ui/badge";
import Modal from "@/componentes/ui/modal";
import CartaoKpi from "@/componentes/admin/graficos/CartaoKpi";
import PainelSeoAutonomo from "@/componentes/admin/PainelSeoAutonomo";
import PainelGoogleBusiness from "@/componentes/admin/PainelGoogleBusiness";
import PainelMetaSocial from "@/componentes/admin/PainelMetaSocial";
import { requisicaoApi } from "@/lib/api";
import { useTemaGraficos } from "@/lib/tema-graficos";
import {
  IconeRecarregar,
  IconeEngrenagem,
  IconeGrafico,
  IconeRaio,
  IconeUsuarios,
  IconeEstrela,
  IconeFogo,
  IconeDocumento,
  IconeAlvo,
  IconeCadeado,
  IconeEscudo,
  IconeSucessoCirculo,
  IconeErroCirculo,
  IconeAlerta,
  IconeFoguete,
  IconePin,
} from "@/componentes/ui/IconesModernos";
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Legend,
  BarChart,
  Bar,
} from "recharts";

type AbaGa4 =
  | "visao-geral"
  | "tempo-real"
  | "aquisicao-utms"
  | "landing-pages-conversoes"
  | "administracao-propriedade"
  | "cofre-diagnostico"
  | "seo-autonomo"
  | "google-business"
  | "meta-social";

interface PontoSerie {
  data: string;
  rotulo: string;
  usuarios: number;
  sessoes: number;
  visualizacoes: number;
  conversoes?: number;
}

interface TopPagina {
  posicao: number;
  caminho: string;
  titulo: string;
  visualizacoes: number;
  usuarios: number;
  tempoMedioSegundos?: number;
}

interface CanalAquisicao {
  canal: string;
  sessoes: number;
  usuarios?: number;
  conversoes?: number;
  porcentagem: number;
}

interface Dispositivo {
  dispositivo: string;
  sessoes: number;
  porcentagem: number;
}

interface DadosGA4 {
  configurado: boolean;
  aguardandoPermissaoPropriedade?: boolean;
  mensagemStatus?: string;
  accountId?: string;
  propertyId?: string;
  clientEmail?: string;
  periodo: {
    dias: number;
    dataInicio: string;
    dataFim: string;
  };
  resumo: {
    usuariosAtivos: number;
    novosUsuarios: number;
    sessoes: number;
    visualizacoesPagina: number;
    tempoMedioEngajamentoSegundos: number;
    taxaRejeicao: number;
    conversoesTotais?: number;
  };
  variacaoPercentual?: {
    usuariosAtivos: number;
    novosUsuarios: number;
    sessoes: number;
    visualizacoesPagina: number;
    conversoesTotais: number;
  };
  cotaApi?: {
    tokensConsumidosConsulta: number;
    tokensRestantesPropriedadeDia: number;
    tokensRestantesPropriedadeHora: number;
  };
  serieTemporal: PontoSerie[];
  topPaginas: TopPagina[];
  canaisAquisicao: CanalAquisicao[];
  dispositivos: Dispositivo[];
}

interface RelatorioTempoReal {
  configurado: boolean;
  aguardandoPermissaoPropriedade?: boolean;
  mensagemStatus?: string;
  atualizadoEm: string;
  usuariosAtivosUltimos30Min: number;
  paginasAtivas: Array<{ tela: string; usuariosAtivos: number }>;
  localidadesAtivas: Array<{ pais: string; cidade: string; usuariosAtivos: number }>;
  dispositivosAtivos: Array<{ dispositivo: string; usuariosAtivos: number }>;
}

interface RelatorioConversoes {
  configurado: boolean;
  dias: number;
  totalEventosChave: number;
  eventos: Array<{
    nomeEvento: string;
    contagemEventos: number;
    usuariosUnicos: number;
    oficialConfirmado: boolean;
  }>;
}

interface RelatorioLandingPages {
  configurado: boolean;
  dias: number;
  paginas: Array<{
    slug: string;
    caminho: string;
    titulo: string;
    ativaNoSistema: boolean;
    visualizacoesGa4: number;
    usuariosAtivosGa4: number;
    sessoesGa4: number;
    tempoMedioSegundosGa4: number;
    visualizacoesInternas: number;
    leadsConvertidosInternos: number;
    taxaConversaoReal: number;
  }>;
}

interface RelatorioUtmsGeografia {
  configurado: boolean;
  dias: number;
  campanhasUtm: Array<{
    origem: string;
    midia: string;
    campanha: string;
    sessoes: number;
    usuarios: number;
    conversoes: number;
    taxaEngajamento: number;
  }>;
  geografia: Array<{
    estado: string;
    cidade: string;
    usuarios: number;
    sessoes: number;
  }>;
}

interface PanoramaAdminPropriedade {
  configurado: boolean;
  acessoPropriedadeAutorizado: boolean;
  accountId: string;
  propertyId: string;
  clientEmail: string | null;
  projectId: string | null;
  measurementIdConfigurado: string | null;
  propriedade: {
    nomeRecurso: string;
    propertyId: string;
    nomeExibicao: string;
    fusoHorario: string;
    moeda: string;
    categoriaIndustria: string;
    nivelServico: string;
    contaPai: string;
  } | null;
  fluxosWeb: Array<{
    nomeRecurso: string;
    streamId: string;
    nomeExibicao: string;
    tipo: string;
    measurementId: string | null;
    uriPadrao: string | null;
  }>;
  eventosChave: Array<{
    nomeRecurso: string;
    idRecurso: string;
    nomeEvento: string;
    metodoContagem: string;
    deletavel: boolean;
    customizado: boolean;
  }>;
  dimensoesCustomizadas: Array<{
    nomeRecurso: string;
    idRecurso: string;
    parameterName: string;
    displayName: string;
    description: string;
    scope: string;
  }>;
  retencaoDados: {
    eventDataRetention: string;
    resetUserDataOnNewActivity: boolean;
  } | null;
  avisoPermissao?: string;
}

interface DiagnosticoIntegracao {
  sucessoGeral: boolean;
  resumoIntegracao: {
    configurado: boolean;
    provedor: string;
    accountId: string;
    propertyId: string;
    measurementId: string | null;
    projectId: string | null;
    clientEmail: string | null;
    privateKeyIdMascarado: string | null;
    statusConexao: string;
    ultimoTesteEm: string | null;
    ultimoErro: string | null;
    possuiChaveCifradaNoCofre: boolean;
  };
  etapas: Array<{
    codigo: string;
    titulo: string;
    aprovado: boolean;
    detalhe: string;
  }>;
}

const PERIODOS = [
  { valor: 7, rotulo: "7 dias" },
  { valor: 30, rotulo: "30 dias" },
  { valor: 90, rotulo: "90 dias" },
];

const CORES_PIE = ["#6366f1", "#06b6d4", "#a855f7", "#10b981", "#f59e0b", "#ec4899"];

function formatarTempo(segundos: number): string {
  if (!segundos || segundos <= 0) return "0s";
  const m = Math.floor(segundos / 60);
  const s = segundos % 60;
  if (m === 0) return `${s}s`;
  return `${m}m ${s}s`;
}

function TooltipTemporal({
  active,
  payload,
  label,
}: {
  active?: boolean;
  payload?: { value?: number | string; name?: string; color?: string }[];
  label?: string;
}) {
  if (!active || !payload?.length) return null;

  return (
    <div className="rounded-2xl border border-slate-200 dark:border-slate-700/80 bg-white/95 dark:bg-slate-900/95 backdrop-blur-xl p-4 shadow-2xl space-y-2">
      <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">{label}</p>
      <div className="space-y-1 text-sm">
        {payload.map((item, idx) => (
          <div key={idx} className="flex items-center justify-between gap-4">
            <span className="flex items-center gap-2 text-slate-700 dark:text-slate-300">
              <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: item.color }} />
              {item.name}:
            </span>
            <span className="font-bold text-slate-900 dark:text-white tabular-nums">
              {Number(item.value || 0).toLocaleString("pt-BR")}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

export default function GoogleAnalyticsAdminPage() {
  const [abaAtiva, setAbaAtiva] = useState<AbaGa4>("visao-geral");
  const paletaGrafico = useTemaGraficos();
  const [periodo, setPeriodo] = useState<number>(30);

  // Estados das abas
  const [dadosGerais, setDadosGerais] = useState<DadosGA4 | null>(null);
  const [tempoReal, setTempoReal] = useState<RelatorioTempoReal | null>(null);
  const [conversoes, setConversoes] = useState<RelatorioConversoes | null>(null);
  const [landingPages, setLandingPages] = useState<RelatorioLandingPages | null>(null);
  const [utmsGeo, setUtmsGeo] = useState<RelatorioUtmsGeografia | null>(null);
  const [panoramaAdmin, setPanoramaAdmin] = useState<PanoramaAdminPropriedade | null>(null);
  const [diagnostico, setDiagnostico] = useState<DiagnosticoIntegracao | null>(null);

  const [carregando, setCarregando] = useState<boolean>(true);
  const [atualizando, setAtualizando] = useState<boolean>(false);
  const [erro, setErro] = useState<string>("");
  const [mensagemSucesso, setMensagemSucesso] = useState<string>("");
  const [copiadoEmail, setCopiadoEmail] = useState<boolean>(false);

  // Estados de Ações Administrativas (GA4 Admin API & Cofre)
  const [executandoAcao, setExecutandoAcao] = useState<string | null>(null);
  const [novoEventoNome, setNovoEventoNome] = useState<string>("");
  const [novoEventoContagem, setNovoEventoContagem] = useState<
    "ONCE_PER_EVENT" | "ONCE_PER_SESSION"
  >("ONCE_PER_EVENT");
  const [eventoParaRemover, setEventoParaRemover] = useState<{
    idRecurso: string;
    nomeEvento: string;
  } | null>(null);

  const [novaDimParametro, setNovaDimParametro] = useState<string>("");
  const [novaDimNome, setNovaDimNome] = useState<string>("");
  const [novaDimDescricao, setNovaDimDescricao] = useState<string>("");
  const [novaDimEscopo, setNovaDimEscopo] = useState<"EVENT" | "USER">("EVENT");

  // Formulário Cofre AES-256-GCM
  const [formAccountId, setFormAccountId] = useState<string>("343754491");
  const [formPropertyId, setFormPropertyId] = useState<string>("475891835");
  const [formMeasurementId, setFormMeasurementId] = useState<string>("");
  const [formServiceAccountJson, setFormServiceAccountJson] = useState<string>("");

  const exibirNotificacao = (msg: string) => {
    setMensagemSucesso(msg);
    setTimeout(() => setMensagemSucesso(""), 6000);
  };

  const copiarEmailServiceAccount = (email?: string | null) => {
    const alvo =
      email ||
      dadosGerais?.clientEmail ||
      panoramaAdmin?.clientEmail ||
      diagnostico?.resumoIntegracao?.clientEmail ||
      "google-analytic-intervia@intervia-508115.iam.gserviceaccount.com";
    if (typeof navigator !== "undefined" && navigator.clipboard) {
      navigator.clipboard.writeText(alvo);
      setCopiadoEmail(true);
      setTimeout(() => setCopiadoEmail(false), 3000);
    }
  };

  const carregarVisaoGeral = useCallback(async (dias: number, forcar: boolean = false) => {
    setAtualizando(true);
    setErro("");
    const url = `/admin/analytics/google?dias=${dias}${forcar ? "&forcar=true" : ""}`;
    const res = await requisicaoApi<DadosGA4>(url);
    if (res.sucesso) {
      setDadosGerais(res.dados);
    } else {
      setErro(res.erro?.mensagem || "Falha ao carregar métricas gerais do GA4.");
    }
    setCarregando(false);
    setAtualizando(false);
  }, []);

  const carregarTempoReal = useCallback(async () => {
    setAtualizando(true);
    const res = await requisicaoApi<RelatorioTempoReal>("/admin/analytics/google/tempo-real");
    if (res.sucesso) {
      setTempoReal(res.dados);
    }
    setAtualizando(false);
  }, []);

  const carregarAquisicaoUtms = useCallback(async (dias: number) => {
    setAtualizando(true);
    const res = await requisicaoApi<RelatorioUtmsGeografia>(
      `/admin/analytics/google/utms?dias=${dias}`
    );
    if (res.sucesso) {
      setUtmsGeo(res.dados);
    }
    setAtualizando(false);
  }, []);

  const carregarLandingPagesEConversoes = useCallback(async (dias: number) => {
    setAtualizando(true);
    const [resLp, resConv] = await Promise.all([
      requisicaoApi<RelatorioLandingPages>(`/admin/analytics/google/landing-pages?dias=${dias}`),
      requisicaoApi<RelatorioConversoes>(`/admin/analytics/google/conversoes?dias=${dias}`),
    ]);
    if (resLp.sucesso) setLandingPages(resLp.dados);
    if (resConv.sucesso) setConversoes(resConv.dados);
    setAtualizando(false);
  }, []);

  const carregarPanoramaAdmin = useCallback(async () => {
    setAtualizando(true);
    const res = await requisicaoApi<PanoramaAdminPropriedade>(
      "/admin/analytics/propriedade"
    );
    if (res.sucesso) {
      setPanoramaAdmin(res.dados);
    } else {
      setErro(res.erro?.mensagem || "Erro ao consultar Google Analytics Admin API.");
    }
    setAtualizando(false);
  }, []);

  const carregarDiagnosticoECofre = useCallback(async () => {
    setAtualizando(true);
    const res = await requisicaoApi<DiagnosticoIntegracao>("/admin/analytics/integracao");
    if (res.sucesso && res.dados) {
      setDiagnostico(res.dados);
      const resumo = res.dados.resumoIntegracao || (res.dados as any).integracao || {};
      setFormAccountId(resumo.accountId || resumo.contaId || "343754491");
      setFormPropertyId(resumo.propertyId || resumo.propriedadeId || "475891835");
      setFormMeasurementId(resumo.measurementId || "");
    }
    setAtualizando(false);
  }, []);

  useEffect(() => {
    carregarVisaoGeral(periodo);
  }, [periodo, carregarVisaoGeral]);

  useEffect(() => {
    if (abaAtiva === "tempo-real") {
      carregarTempoReal();
      const timer = setInterval(carregarTempoReal, 30000);
      return () => clearInterval(timer);
    }
    if (abaAtiva === "aquisicao-utms") {
      carregarAquisicaoUtms(periodo);
    }
    if (abaAtiva === "landing-pages-conversoes") {
      carregarLandingPagesEConversoes(periodo);
    }
    if (abaAtiva === "administracao-propriedade") {
      carregarPanoramaAdmin();
    }
    if (abaAtiva === "cofre-diagnostico") {
      carregarDiagnosticoECofre();
    }
  }, [
    abaAtiva,
    periodo,
    carregarTempoReal,
    carregarAquisicaoUtms,
    carregarLandingPagesEConversoes,
    carregarPanoramaAdmin,
    carregarDiagnosticoECofre,
  ]);

  // Ações Administrativas da Propriedade 475891835
  const acionarConfiguracaoCompleta1Clique = async () => {
    setExecutandoAcao("config_completa");
    setErro("");
    const res = await requisicaoApi<{
      sucesso: boolean;
      measurementIdSincronizado: string | null;
      retencaoAtualizada: boolean;
      eventosChaveGarantidos: string[];
      dimensoesGarantidas: string[];
      erros: string[];
    }>("/admin/analytics/propriedade/aplicar-recomendacoes", {
      method: "POST",
    });

    if (res.sucesso) {
      exibirNotificacao(
        res.mensagem ||
          "Configuração oficial (Retenção 14 meses + 3 Eventos-Chave + 3 Dimensões + Measurement ID) aplicada na Propriedade 475891835!"
      );
      await Promise.all([carregarPanoramaAdmin(), carregarVisaoGeral(periodo)]);
      if (res.dados?.erros?.length) {
        setErro(res.dados.erros.join(" | "));
      }
    } else {
      setErro(res.erro?.mensagem || "Falha ao aplicar configuração oficial na propriedade 475891835.");
    }
    setExecutandoAcao(null);
  };

  const acionarSincronizarMeasurementId = async () => {
    setExecutandoAcao("sync_measurement");
    setErro("");
    const res = await requisicaoApi<{ measurementId: string }>(
      "/admin/analytics/propriedade/sincronizar-measurement-id",
      { method: "POST" }
    );
    if (res.sucesso) {
      exibirNotificacao(res.mensagem || `Measurement ID sincronizado: ${res.dados.measurementId}`);
      carregarPanoramaAdmin();
    } else {
      setErro(res.erro?.mensagem || "Não foi possível sincronizar o Measurement ID.");
    }
    setExecutandoAcao(null);
  };

  const acionarAlterarRetencao = async (
    eventDataRetention: "TWO_MONTHS" | "FOURTEEN_MONTHS"
  ) => {
    setExecutandoAcao("retencao");
    setErro("");
    const res = await requisicaoApi("/admin/analytics/propriedade/retencao", {
      method: "PUT",
      body: JSON.stringify({
        periodoRetencao: eventDataRetention,
        resetarEmNovaAtividade: true,
      }),
    });
    if (res.sucesso) {
      exibirNotificacao(
        res.mensagem ||
          `Retenção de dados alterada para ${
            eventDataRetention === "FOURTEEN_MONTHS" ? "14 meses" : "2 meses"
          }!`
      );
      carregarPanoramaAdmin();
    } else {
      setErro(res.erro?.mensagem || "Erro ao alterar retenção de dados no GA4.");
    }
    setExecutandoAcao(null);
  };

  const acionarCriarEventoChave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!novoEventoNome.trim()) return;
    setExecutandoAcao("criar_evento");
    setErro("");
    const res = await requisicaoApi("/admin/analytics/propriedade/eventos-chave", {
      method: "POST",
      body: JSON.stringify({
        nomeEvento: novoEventoNome.trim(),
        metodoContagem: novoEventoContagem,
      }),
    });
    if (res.sucesso) {
      setNovoEventoNome("");
      exibirNotificacao(res.mensagem || "Evento-chave registrado com sucesso no GA4!");
      carregarPanoramaAdmin();
    } else {
      setErro(res.erro?.mensagem || "Erro ao criar evento-chave.");
    }
    setExecutandoAcao(null);
  };

  const confirmarRemocaoEventoChave = async () => {
    if (!eventoParaRemover) return;
    setExecutandoAcao("remover_evento");
    setErro("");
    const res = await requisicaoApi(
      `/admin/analytics/propriedade/eventos-chave/${encodeURIComponent(eventoParaRemover.nomeEvento)}`,
      { method: "DELETE" }
    );
    if (res.sucesso) {
      exibirNotificacao(`Evento-chave '${eventoParaRemover.nomeEvento}' removido com sucesso.`);
      setEventoParaRemover(null);
      carregarPanoramaAdmin();
    } else {
      setErro(res.erro?.mensagem || "Erro ao remover evento-chave.");
    }
    setExecutandoAcao(null);
  };

  const acionarCriarDimensao = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!novaDimParametro.trim() || !novaDimNome.trim()) return;
    setExecutandoAcao("criar_dimensao");
    setErro("");
    const res = await requisicaoApi("/admin/analytics/propriedade/dimensoes", {
      method: "POST",
      body: JSON.stringify({
        parametroEvento: novaDimParametro.trim(),
        nomeExibicao: novaDimNome.trim(),
        descricao: novaDimDescricao.trim() || `Dimensão customizada ${novaDimNome.trim()}`,
        escopo: novaDimEscopo,
      }),
    });
    if (res.sucesso) {
      setNovaDimParametro("");
      setNovaDimNome("");
      setNovaDimDescricao("");
      exibirNotificacao(res.mensagem || "Dimensão customizada criada no GA4!");
      carregarPanoramaAdmin();
    } else {
      setErro(res.erro?.mensagem || "Erro ao criar dimensão customizada.");
    }
    setExecutandoAcao(null);
  };

  const acionarSalvarCofre = async (e: React.FormEvent) => {
    e.preventDefault();
    setExecutandoAcao("salvar_cofre");
    setErro("");
    const res = await requisicaoApi("/admin/analytics/integracao/credencial", {
      method: "POST",
      body: JSON.stringify({
        contaId: formAccountId.trim(),
        propriedadeId: formPropertyId.trim(),
        measurementId: formMeasurementId.trim() || undefined,
        serviceAccountJson: formServiceAccountJson.trim() || undefined,
      }),
    });
    if (res.sucesso) {
      setFormServiceAccountJson("");
      exibirNotificacao(
        res.mensagem || "Credenciais criptografadas com AES-256-GCM e salvas no cofre!"
      );
      await Promise.all([carregarDiagnosticoECofre(), carregarVisaoGeral(periodo)]);
    } else {
      setErro(res.erro?.mensagem || "Erro ao salvar credenciais no cofre AES-256-GCM.");
    }
    setExecutandoAcao(null);
  };

  const acionarTestarConexao = async () => {
    setExecutandoAcao("testar_conexao");
    setErro("");
    const res = await requisicaoApi("/admin/analytics/google/testar", {
      method: "POST",
    });
    if (res.sucesso) {
      exibirNotificacao(res.mensagem || "Conexão com Google Analytics 4 validada com sucesso!");
      await Promise.all([carregarDiagnosticoECofre(), carregarVisaoGeral(periodo)]);
    } else {
      setErro(res.erro?.mensagem || "Falha ao testar conexão com o Google Analytics.");
      carregarDiagnosticoECofre();
    }
    setExecutandoAcao(null);
  };

  const abas: Array<{ id: AbaGa4; rotulo: string; subtitulo: string }> = [
    {
      id: "visao-geral",
      rotulo: "1. Visão Geral",
      subtitulo: "KPIs, comparativo e tráfego",
    },
    {
      id: "tempo-real",
      rotulo: "2. Tempo Real (Live)",
      subtitulo: "Últimos 30 minutos",
    },
    {
      id: "aquisicao-utms",
      rotulo: "3. Aquisição & UTMs",
      subtitulo: "Campanhas e Geografia",
    },
    {
      id: "landing-pages-conversoes",
      rotulo: "4. LPs & Conversões",
      subtitulo: "/lp/[slug] e 3 Eventos-Chave",
    },
    {
      id: "administracao-propriedade",
      rotulo: "5. Admin da Propriedade",
      subtitulo: "14 Meses, Eventos e Streams",
    },
    {
      id: "cofre-diagnostico",
      rotulo: "6. Cofre AES-256 & Diagnóstico",
      subtitulo: "Service Account e Segurança",
    },
    {
      id: "seo-autonomo",
      rotulo: "7. Motor Autônomo SEO",
      subtitulo: "Decisões, Overrides & Rollback",
    },
    {
      id: "google-business",
      rotulo: "8. Google Business (GBP)",
      subtitulo: "Maps, Reviews, Posts & Termos",
    },
    {
      id: "meta-social",
      rotulo: "9. Meta (Instagram & FB)",
      subtitulo: "Reels, Alcance, Cidades & Posts",
    },
  ];

  const emailContaServico =
    dadosGerais?.clientEmail ||
    panoramaAdmin?.clientEmail ||
    diagnostico?.resumoIntegracao?.clientEmail ||
    "google-analytic-intervia@intervia-508115.iam.gserviceaccount.com";

  return (
    <AdminLayout>
      <CabecalhoPagina
        titulo="Central de Inteligência Google Analytics 4"
        descricao="Administração oficial da Conta 343754491 • Propriedade 475891835 (Google Analytics Data API v1 & Admin API v1beta)"
        acao={
          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-1 gap-1 shadow-sm">
              {PERIODOS.map((p) => (
                <button
                  key={p.valor}
                  type="button"
                  onClick={() => setPeriodo(p.valor)}
                  className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold transition ${
                    periodo === p.valor
                      ? "bg-gradient-to-r from-indigo-600 to-cyan-600 text-white shadow-md"
                      : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800"
                  }`}
                >
                  {p.rotulo}
                </button>
              ))}
            </div>

            <Botao
              variante="secundario"
              tamanho="sm"
              carregando={atualizando}
              onClick={() => {
                if (abaAtiva === "visao-geral") carregarVisaoGeral(periodo, true);
                else if (abaAtiva === "tempo-real") carregarTempoReal();
                else if (abaAtiva === "aquisicao-utms") carregarAquisicaoUtms(periodo);
                else if (abaAtiva === "landing-pages-conversoes")
                  carregarLandingPagesEConversoes(periodo);
                else if (abaAtiva === "administracao-propriedade") carregarPanoramaAdmin();
                else carregarDiagnosticoECofre();
              }}
              className="!rounded-xl inline-flex items-center gap-1.5"
            >
              <IconeRecarregar className="w-3.5 h-3.5 text-primary-300" />
              <span>Atualizar</span>
            </Botao>

            <a
              href="https://analytics.google.com/analytics/web/?hl=pt-br#/a343754491p475891835/admin"
              target="_blank"
              rel="noopener noreferrer"
            >
              <Botao
                variante="fantasma"
                tamanho="sm"
                className="!rounded-xl border border-slate-700 inline-flex items-center gap-1.5"
              >
                <IconeEngrenagem className="w-3.5 h-3.5 text-indigo-400" />
                <span>Abrir Console GA4</span>
              </Botao>
            </a>
          </div>
        }
      />

      {/* Selos de Status Rápido da Conta 343754491 / Propriedade 475891835 */}
      <div className="flex flex-wrap items-center gap-2 mb-6">
        <Badge variante="informacao">Conta GA4: 343754491</Badge>
        <Badge variante="informacao">Propriedade: 475891835</Badge>
        <Badge variante="sucesso">Cofre AES-256-GCM Ativo</Badge>
        <Badge variante="neutro">Projeto GCP: intervia-508115</Badge>
        {dadosGerais?.cotaApi?.tokensRestantesPropriedadeDia != null && (
          <Badge variante="neutro">
            Cota Data API: {Number(dadosGerais.cotaApi.tokensRestantesPropriedadeDia || 0).toLocaleString("pt-BR")} tokens livres/dia
          </Badge>
        )}
      </div>

      {/* Notificações */}
      {mensagemSucesso && (
        <div
          className="p-4 rounded-2xl mb-6 bg-emerald-50 dark:bg-emerald-500/10 text-emerald-900 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-500/30 flex items-center justify-between gap-3"
          role="status"
        >
          <div className="flex items-center gap-2.5">
            <IconeSucessoCirculo className="w-5 h-5 text-emerald-600 dark:text-emerald-400 shrink-0" />
            <span className="text-sm font-medium">{mensagemSucesso}</span>
          </div>
          <button
            type="button"
            onClick={() => setMensagemSucesso("")}
            className="text-xs underline font-semibold hover:text-emerald-950 dark:hover:text-white"
          >
            Fechar
          </button>
        </div>
      )}

      {erro && (
        <div
          className="p-4 rounded-2xl mb-6 bg-rose-50 dark:bg-rose-500/10 text-rose-900 dark:text-rose-300 border border-rose-300 dark:border-rose-500/30 flex items-center justify-between gap-3"
          role="alert"
        >
          <div className="flex items-center gap-2.5">
            <IconeErroCirculo className="w-5 h-5 text-rose-600 dark:text-rose-400 shrink-0" />
            <span className="text-sm font-medium">{erro}</span>
          </div>
          <button
            type="button"
            onClick={() => setErro("")}
            className="text-xs underline font-semibold hover:text-rose-950 dark:hover:text-white"
          >
            Ocultar
          </button>
        </div>
      )}

      {/* Banner de Permissão da Propriedade 475891835 (Exibido se o e-mail da Service Account ainda não foi vinculado no painel GA4) */}
      {(dadosGerais?.aguardandoPermissaoPropriedade ||
        (panoramaAdmin && !panoramaAdmin.acessoPropriedadeAutorizado)) && (
        <div className="p-6 rounded-3xl mb-6 bg-gradient-to-r from-amber-500/10 via-indigo-500/10 to-slate-50 dark:to-slate-900 border border-amber-500/40 space-y-4 shadow-sm">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div className="space-y-1.5">
              <div className="flex items-center gap-2 text-amber-800 dark:text-amber-300 font-bold text-base">
                <IconeAlerta className="w-5 h-5 text-amber-600 dark:text-amber-400 shrink-0" />
                <span>
                  Ação Única no Console do Google Analytics: Autorizar E-mail da Conta de Serviço na Propriedade 475891835
                </span>
              </div>
              <p className="text-xs sm:text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
                As APIs <strong>Google Analytics Data API</strong> e <strong>Google Analytics Admin API</strong> já estão{" "}
                <strong className="text-emerald-600 dark:text-emerald-400">100% ativadas</strong> no projeto{" "}
                <code className="text-indigo-700 dark:text-indigo-300">intervia-508115</code> e a chave JSON já está criptografada no cofre AES-256-GCM.
                Caso ainda não tenha adicionado o e-mail abaixo na propriedade <strong>475891835</strong>, copie-o e adicione em{" "}
                <em>Administrador &gt; Gerenciamento de acesso à propriedade</em> com papel de <strong>Administrador</strong> ou <strong>Editor</strong>.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <Botao
                variante="secundario"
                tamanho="sm"
                onClick={() => copiarEmailServiceAccount(emailContaServico)}
                className="!rounded-xl"
              >
                {copiadoEmail ? "✓ E-mail Copiado!" : "📋 Copiar E-mail da Service Account"}
              </Botao>

              <Botao
                variante="primario"
                tamanho="sm"
                carregando={executandoAcao === "config_completa"}
                onClick={acionarConfiguracaoCompleta1Clique}
                className="!rounded-xl"
              >
                ⚡ Aplicar 14 Meses + 3 Eventos-Chave Agora
              </Botao>
            </div>
          </div>

          <div className="p-3 rounded-xl bg-slate-100 dark:bg-slate-950/80 border border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs font-mono text-indigo-700 dark:text-indigo-300">
            <span>{emailContaServico}</span>
            <span className="text-slate-500 dark:text-slate-400">Conta: 343754491 • Propriedade: 475891835</span>
          </div>
        </div>
      )}

      {/* Navegação das 6 Abas */}
      <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-2.5 mb-8">
        {abas.map((aba) => {
          const ativa = abaAtiva === aba.id;
          return (
            <button
              key={aba.id}
              type="button"
              onClick={() => setAbaAtiva(aba.id)}
              className={`p-3.5 rounded-2xl text-left border transition-all ${
                ativa
                  ? "bg-indigo-50 border-indigo-400 text-indigo-950 dark:bg-indigo-600/20 dark:border-indigo-500/60 dark:text-white shadow-sm dark:shadow-indigo-500/10"
                  : "bg-white dark:bg-slate-900/60 border-slate-200/80 dark:border-slate-800/80 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-900 hover:text-slate-900 dark:hover:text-white shadow-sm"
              }`}
            >
              <div className="text-xs font-bold truncate">{aba.rotulo}</div>
              <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate mt-0.5">{aba.subtitulo}</div>
            </button>
          );
        })}
      </div>

      {/* CONTEÚDO DA ABA 1: VISÃO GERAL */}
      {abaAtiva === "visao-geral" && (
        <>
          {carregando ? (
            <div className="space-y-6">
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-6">
                {[1, 2, 3, 4].map((i) => (
                  <div key={i} className="cartao p-6">
                    <Skeleton largura="w-8" altura="h-8" redondo />
                    <Skeleton largura="w-1/2" altura="h-4" className="mt-3" />
                    <Skeleton largura="w-3/4" altura="h-8" className="mt-2" />
                  </div>
                ))}
              </div>
              <div className="cartao p-8">
                <Skeleton largura="w-full" altura="h-72" />
              </div>
            </div>
          ) : dadosGerais ? (
            <div className="space-y-8">
              {/* 1. KPIs Principais com Comparativo de Período Anterior */}
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-6">
                <CartaoKpi
                  rotulo="Usuários Ativos"
                  valor={dadosGerais.resumo.usuariosAtivos}
                  icone={<IconeUsuarios className="w-6 h-6 text-indigo-400" />}
                  sufixo="usuários"
                  tendencia={dadosGerais.variacaoPercentual?.usuariosAtivos}
                  rotuloTendencia={`vs. ${periodo} dias anteriores`}
                  destaque
                />
                <CartaoKpi
                  rotulo="Novos Usuários"
                  valor={dadosGerais.resumo.novosUsuarios}
                  icone={<IconeEstrela className="w-6 h-6 text-amber-400" />}
                  sufixo="novos"
                  tendencia={dadosGerais.variacaoPercentual?.novosUsuarios}
                  rotuloTendencia={`vs. ${periodo} dias anteriores`}
                />
                <CartaoKpi
                  rotulo="Sessões Totais"
                  valor={dadosGerais.resumo.sessoes}
                  icone={<IconeFogo className="w-6 h-6 text-rose-400" />}
                  sufixo="sessões"
                  tendencia={dadosGerais.variacaoPercentual?.sessoes}
                  rotuloTendencia={`vs. ${periodo} dias anteriores`}
                />
                <CartaoKpi
                  rotulo="Visualizações de Página"
                  valor={dadosGerais.resumo.visualizacoesPagina}
                  icone={<IconeDocumento className="w-6 h-6 text-cyan-400" />}
                  sufixo="views"
                  tendencia={dadosGerais.variacaoPercentual?.visualizacoesPagina}
                  rotuloTendencia={`vs. ${periodo} dias anteriores`}
                />
              </div>

              {/* Cards Secundários: Engajamento, Rejeição & Conversões Totais */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
                <div className="cartao p-6 flex items-center justify-between">
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                      Tempo Médio de Engajamento
                    </p>
                    <p className="text-lg xl:text-[22px] font-heading font-extrabold text-slate-900 dark:text-white mt-1 tabular-nums">
                      {formatarTempo(dadosGerais.resumo.tempoMedioEngajamentoSegundos)}
                    </p>
                    <p className="text-xs text-slate-400 mt-1">Retenção ativa por sessão</p>
                  </div>
                  <div className="p-3 rounded-2xl bg-indigo-500/10 border border-indigo-500/30 text-indigo-400">
                    <IconeRaio className="w-7 h-7 text-indigo-400" />
                  </div>
                </div>

                <div className="cartao p-6 flex items-center justify-between">
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                      Taxa de Rejeição (Bounce Rate)
                    </p>
                    <p className="text-lg xl:text-[22px] font-heading font-extrabold text-slate-900 dark:text-white mt-1 tabular-nums">
                      {dadosGerais.resumo.taxaRejeicao}%
                    </p>
                    <p className="text-xs text-slate-400 mt-1">Sessões sem engajamento</p>
                  </div>
                  <div className="p-3 rounded-2xl bg-cyan-500/10 border border-cyan-500/30 text-cyan-400">
                    <IconeAlvo className="w-7 h-7 text-cyan-400" />
                  </div>
                </div>

                <div className="cartao p-6 flex items-center justify-between">
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                      Conversões (Key Events)
                    </p>
                    <p className="text-lg xl:text-[22px] font-heading font-extrabold text-emerald-400 mt-1 tabular-nums">
                      {(dadosGerais.resumo.conversoesTotais || 0).toLocaleString("pt-BR")}
                    </p>
                    <p className="text-xs text-slate-400 mt-1">
                      Eventos-chave disparados no período
                    </p>
                  </div>
                  <div className="p-3 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-400">
                    <IconeFoguete className="w-7 h-7 text-emerald-400" />
                  </div>
                </div>
              </div>

              {/* 2. Gráfico de Série Temporal */}
              <div className="cartao min-w-0 overflow-hidden p-4 sm:p-6 lg:p-8">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 sm:gap-4 mb-4 sm:mb-6">
                  <div className="min-w-0">
                    <h3 className="text-base text-sm font-heading font-bold text-slate-900 dark:text-white break-words">
                      Evolução Diária de Tráfego (Propriedade 475891835)
                    </h3>
                    <p className="text-xs sm:text-sm text-slate-400 break-words">
                      Usuários Ativos, Sessões e Visualizações de Página nos últimos {periodo} dias
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-3 sm:gap-4 text-xs font-medium text-slate-600 dark:text-slate-300 shrink-0">
                    <span className="flex items-center gap-1.5">
                      <span className="w-3 h-3 rounded-full bg-indigo-500" />
                      Usuários
                    </span>
                    <span className="flex items-center gap-1.5">
                      <span className="w-3 h-3 rounded-full bg-cyan-400" />
                      Sessões
                    </span>
                    <span className="flex items-center gap-1.5">
                      <span className="w-3 h-3 rounded-full bg-purple-500" />
                      Visualizações
                    </span>
                  </div>
                </div>

                {!dadosGerais.serieTemporal || dadosGerais.serieTemporal.length === 0 ? (
                  <div className="h-[260px] flex items-center justify-center text-slate-500 text-sm text-center px-4">
                    Sem dados de tráfego registrados no GA4 para o período selecionado.
                  </div>
                ) : (
                  <div className="w-full min-w-0" style={{ height: 280 }}>
                    <ResponsiveContainer width="100%" height={280} minWidth={0}>
                      <AreaChart
                        data={dadosGerais.serieTemporal}
                        margin={{ top: 8, right: 8, left: -12, bottom: 0 }}
                      >
                        <defs>
                          <linearGradient id="gradUsuarios" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="0%" stopColor="#6366f1" stopOpacity={0.4} />
                            <stop offset="100%" stopColor="#6366f1" stopOpacity={0.0} />
                          </linearGradient>
                          <linearGradient id="gradSessoes" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="0%" stopColor="#22d3ee" stopOpacity={0.3} />
                            <stop offset="100%" stopColor="#22d3ee" stopOpacity={0.0} />
                          </linearGradient>
                          <linearGradient id="gradViews" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="0%" stopColor="#a855f7" stopOpacity={0.3} />
                            <stop offset="100%" stopColor="#a855f7" stopOpacity={0.0} />
                          </linearGradient>
                        </defs>
                        <CartesianGrid
                          strokeDasharray="3 3"
                          stroke={paletaGrafico.grade}
                          vertical={false}
                        />
                        <XAxis
                          dataKey="rotulo"
                          interval="preserveStartEnd"
                          minTickGap={18}
                          tick={{ fill: paletaGrafico.textoEixo, fontSize: 10, fontWeight: 500 }}
                          axisLine={false}
                          tickLine={false}
                        />
                        <YAxis
                          width={42}
                          tick={{ fill: paletaGrafico.textoEixo, fontSize: 10, fontWeight: 500 }}
                          axisLine={false}
                          tickLine={false}
                          allowDecimals={false}
                        />
                        <Tooltip
                          content={<TooltipTemporal />}
                          cursor={{ stroke: paletaGrafico.cursorStroke }}
                        />
                        <Area
                          type="monotone"
                          name="Usuários"
                          dataKey="usuarios"
                          stroke="#6366f1"
                          strokeWidth={2.5}
                          fill="url(#gradUsuarios)"
                        />
                        <Area
                          type="monotone"
                          name="Sessões"
                          dataKey="sessoes"
                          stroke="#22d3ee"
                          strokeWidth={2}
                          fill="url(#gradSessoes)"
                        />
                        <Area
                          type="monotone"
                          name="Visualizações"
                          dataKey="visualizacoes"
                          stroke="#a855f7"
                          strokeWidth={2}
                          fill="url(#gradViews)"
                        />
                      </AreaChart>
                    </ResponsiveContainer>
                  </div>
                )}
              </div>

              {/* 3. Canais de Aquisição & Dispositivos */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-8 min-w-0">
                <div className="cartao min-w-0 overflow-hidden p-4 sm:p-6 lg:p-8">
                  <div className="mb-4 sm:mb-6">
                    <h3 className="text-base text-sm font-heading font-bold text-slate-900 dark:text-white break-words">
                      Canais de Aquisição (Session Default Channel Group)
                    </h3>
                    <p className="text-xs sm:text-sm text-slate-400">
                      Distribuição de sessões por origem no GA4
                    </p>
                  </div>

                  {dadosGerais.canaisAquisicao.length === 0 ? (
                    <div className="h-[260px] flex items-center justify-center text-slate-500 text-sm">
                      Sem dados de canais registrados no período.
                    </div>
                  ) : (
                    <div className="w-full min-w-0" style={{ height: 270 }}>
                      <ResponsiveContainer width="100%" height={270} minWidth={0}>
                        <PieChart>
                          <Pie
                            data={dadosGerais.canaisAquisicao}
                            dataKey="sessoes"
                            nameKey="canal"
                            cx="50%"
                            cy="46%"
                            innerRadius={48}
                            outerRadius={78}
                            paddingAngle={4}
                          >
                            {dadosGerais.canaisAquisicao.map((_, index) => (
                              <Cell
                                key={`cell-${index}`}
                                fill={CORES_PIE[index % CORES_PIE.length]}
                              />
                            ))}
                          </Pie>
                          <Tooltip
                            formatter={(val: any, name: any) => [`${val} sessões`, name]}
                            contentStyle={paletaGrafico.tooltipStyle}
                            itemStyle={paletaGrafico.tooltipItemStyle}
                            labelStyle={paletaGrafico.tooltipLabelStyle}
                          />
                          <Legend
                            verticalAlign="bottom"
                            wrapperStyle={{
                              fontSize: "11px",
                              paddingTop: "8px",
                              color: paletaGrafico.textoLegenda,
                            }}
                          />
                        </PieChart>
                      </ResponsiveContainer>
                    </div>
                  )}
                </div>

                <div className="cartao min-w-0 overflow-hidden p-4 sm:p-6 lg:p-8">
                  <div className="mb-4 sm:mb-6">
                    <h3 className="text-base text-sm font-heading font-bold text-slate-900 dark:text-white break-words">
                      Dispositivos dos Visitantes
                    </h3>
                    <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400">
                      Desktop, Mobile e Tablet
                    </p>
                  </div>

                  {dadosGerais.dispositivos.length === 0 ? (
                    <div className="h-[260px] flex items-center justify-center text-slate-500 text-sm">
                      Sem dados de dispositivos no período.
                    </div>
                  ) : (
                    <div className="w-full min-w-0" style={{ height: 260 }}>
                      <ResponsiveContainer width="100%" height={260} minWidth={0}>
                        <BarChart
                          data={dadosGerais.dispositivos}
                          margin={{ top: 8, right: 8, left: -12, bottom: 0 }}
                        >
                          <CartesianGrid
                            strokeDasharray="3 3"
                            stroke={paletaGrafico.grade}
                            vertical={false}
                          />
                          <XAxis
                            dataKey="dispositivo"
                            tick={{ fill: paletaGrafico.textoEixo, fontSize: 10, fontWeight: 500 }}
                            axisLine={false}
                            tickLine={false}
                          />
                          <YAxis
                            width={42}
                            tick={{ fill: paletaGrafico.textoEixo, fontSize: 10, fontWeight: 500 }}
                            axisLine={false}
                            tickLine={false}
                            allowDecimals={false}
                          />
                          <Tooltip
                            formatter={(val: any) => [`${val} sessões`, "Sessões"]}
                            contentStyle={paletaGrafico.tooltipStyle}
                            itemStyle={paletaGrafico.tooltipItemStyle}
                            labelStyle={paletaGrafico.tooltipLabelStyle}
                            cursor={{ fill: paletaGrafico.cursorFill }}
                          />
                          <Bar dataKey="sessoes" fill="#06b6d4" radius={[8, 8, 0, 0]} />
                        </BarChart>
                      </ResponsiveContainer>
                    </div>
                  )}
                </div>
              </div>

              {/* 4. Top Páginas Mais Acessadas */}
              <div className="cartao p-6 sm:p-8">
                <div className="flex items-center justify-between mb-6">
                  <div>
                    <h3 className="text-sm font-heading font-bold text-slate-900 dark:text-white">
                      Top Páginas Mais Acessadas
                    </h3>
                    <p className="text-xs sm:text-sm text-slate-400">
                      Classificação por visualizações de página e usuários únicos
                    </p>
                  </div>
                  <Badge variante="sucesso">Snapshot Diário Sincronizado</Badge>
                </div>

                {dadosGerais.topPaginas.length === 0 ? (
                  <p className="text-sm text-slate-500 py-6 text-center">
                    Nenhuma visualização registrada no período.
                  </p>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-sm text-slate-700 dark:text-slate-300">
                      <thead className="text-xs uppercase bg-slate-100 dark:bg-slate-900/60 text-slate-700 dark:text-slate-400 border-b border-slate-200 dark:border-slate-800">
                        <tr>
                          <th className="py-3 px-4 font-semibold w-12 text-center">#</th>
                          <th className="py-3 px-4 font-semibold">Caminho (URL)</th>
                          <th className="py-3 px-4 font-semibold">Título da Página</th>
                          <th className="py-3 px-4 font-semibold text-right">Visualizações</th>
                          <th className="py-3 px-4 font-semibold text-right">Usuários</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-200 dark:divide-slate-800/60">
                        {dadosGerais.topPaginas.map((pag) => (
                          <tr key={pag.posicao} className="hover:bg-slate-50 dark:hover:bg-slate-800/30 transition">
                            <td className="py-3 px-4 font-bold text-indigo-400 text-center">
                              {pag.posicao}
                            </td>
                            <td className="py-3 px-4 font-mono text-xs text-cyan-300">
                              {pag.caminho}
                            </td>
                            <td className="py-3 px-4 text-slate-900 dark:text-white font-medium truncate max-w-xs">
                              {pag.titulo}
                            </td>
                            <td className="py-3 px-4 text-right font-bold text-slate-900 dark:text-white tabular-nums">
                              {Number(pag.visualizacoes || 0).toLocaleString("pt-BR")}
                            </td>
                            <td className="py-3 px-4 text-right font-semibold text-slate-400 tabular-nums">
                              {Number(pag.usuarios || 0).toLocaleString("pt-BR")}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </div>
          ) : (
            <div className="cartao p-8 border-rose-200 dark:border-rose-500/30 bg-gradient-to-br from-rose-50/80 via-white to-slate-50 dark:from-rose-500/10 dark:via-slate-900 dark:to-slate-950 text-center space-y-4">
              <div className="inline-flex p-3 rounded-2xl bg-rose-100 dark:bg-rose-500/20 text-rose-600 dark:text-rose-400">
                <IconeAlerta className="w-8 h-8" />
              </div>
              <h3 className="text-sm font-heading font-bold text-slate-900 dark:text-white">
                Não foi possível carregar os dados em tempo real do Google Analytics
              </h3>
              <p className="text-sm text-slate-600 dark:text-slate-300 max-w-xl mx-auto">
                {erro || "O servidor do Google Analytics ou a API demorou para responder. Você pode tentar novamente agora ou verificar as credenciais."}
              </p>
              <div className="flex flex-wrap justify-center gap-3 pt-2">
                <Botao
                  variante="primario"
                  onClick={() => carregarVisaoGeral(periodo)}
                  icone={<IconeRecarregar className="w-4 h-4" />}
                >
                  Tentar Novamente
                </Botao>
                <Botao
                  variante="secundario"
                  onClick={() => setAbaAtiva("cofre-diagnostico")}
                  icone={<IconeCadeado className="w-4 h-4" />}
                >
                  Ver Diagnóstico & Cofre
                </Botao>
                <Botao
                  variante="suave"
                  onClick={() => setAbaAtiva("tempo-real")}
                  icone={<IconeRaio className="w-4 h-4" />}
                >
                  Ver Tempo Real (30 min)
                </Botao>
              </div>
            </div>
          )}
        </>
      )}

      {/* CONTEÚDO DA ABA 2: TEMPO REAL (LIVE 30 MIN) */}
      {abaAtiva === "tempo-real" && (
        <div className="space-y-8">
          <div className="cartao p-8 border-emerald-200 dark:border-emerald-500/30 bg-gradient-to-br from-emerald-50/60 via-white to-slate-50 dark:from-emerald-500/10 dark:via-slate-900 dark:to-slate-950 flex flex-col md:flex-row items-center justify-between gap-6">
            <div className="space-y-2 text-center md:text-left">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 text-xs font-bold uppercase tracking-wider">
                <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping" />
                <span>Monitoramento Ao Vivo (runRealtimeReport)</span>
              </div>
              <h2 className="text-sm font-heading font-extrabold text-slate-900 dark:text-white">
                Usuários Ativos nos Últimos 30 Minutos
              </h2>
              <p className="text-sm text-slate-600 dark:text-slate-300">
                Atualização automática a cada 30 segundos direto da Propriedade 475891835.
              </p>
            </div>

            <div className="px-8 py-6 rounded-3xl bg-emerald-50/80 dark:bg-slate-950/90 border border-emerald-200 dark:border-emerald-500/40 text-center min-w-[200px]">
              <span className="text-5xl font-mono font-semibold text-emerald-400 tabular-nums block">
                {tempoReal?.usuariosAtivosUltimos30Min ?? 0}
              </span>
              <span className="text-xs uppercase tracking-widest text-slate-600 dark:text-slate-400 font-bold mt-1 block">
                Visitantes Online Agora
              </span>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Telas Ativas */}
            <div className="cartao p-6 space-y-4">
              <h3 className="text-base font-heading font-bold text-slate-900 dark:text-white">
                Telas / Páginas Ativas Agora
              </h3>
              {!tempoReal?.paginasAtivas?.length ? (
                <p className="text-xs text-slate-500 py-8 text-center">
                  Nenhuma tela ativa nos últimos 30 minutos.
                </p>
              ) : (
                <div className="space-y-2.5">
                  {tempoReal.paginasAtivas.map((p, i) => (
                    <div
                      key={i}
                      className="flex items-center justify-between p-3 rounded-xl bg-slate-100/80 dark:bg-slate-900/70 border border-slate-200 dark:border-slate-800 text-xs"
                    >
                      <span className="text-slate-800 dark:text-slate-200 truncate max-w-[200px]">{p.tela}</span>
                      <Badge variante="sucesso">{p.usuariosAtivos} ativos</Badge>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Cidades / Países */}
            <div className="cartao p-6 space-y-4">
              <h3 className="text-base font-heading font-bold text-slate-900 dark:text-white">
                Localização em Tempo Real
              </h3>
              {!tempoReal?.localidadesAtivas?.length ? (
                <p className="text-xs text-slate-500 py-8 text-center">
                  Sem localização ativa nos últimos 30 minutos.
                </p>
              ) : (
                <div className="space-y-2.5">
                  {tempoReal.localidadesAtivas.map((loc, i) => (
                    <div
                      key={i}
                      className="flex items-center justify-between p-3 rounded-xl bg-slate-100/80 dark:bg-slate-900/70 border border-slate-200 dark:border-slate-800 text-xs"
                    >
                      <span className="text-slate-800 dark:text-slate-200">
                        {loc.cidade} • <span className="text-slate-400">{loc.pais}</span>
                      </span>
                      <Badge variante="informacao">{loc.usuariosAtivos}</Badge>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Dispositivos Ativos */}
            <div className="cartao p-6 space-y-4">
              <h3 className="text-base font-heading font-bold text-slate-900 dark:text-white">
                Dispositivos Conectados Agora
              </h3>
              {!tempoReal?.dispositivosAtivos?.length ? (
                <p className="text-xs text-slate-500 py-8 text-center">
                  Nenhum dispositivo ativo nos últimos 30 minutos.
                </p>
              ) : (
                <div className="space-y-2.5">
                  {tempoReal.dispositivosAtivos.map((disp, i) => (
                    <div
                      key={i}
                      className="flex items-center justify-between p-3 rounded-xl bg-slate-100/80 dark:bg-slate-900/70 border border-slate-200 dark:border-slate-800 text-xs"
                    >
                      <span className="text-slate-800 dark:text-slate-200 font-semibold">{disp.dispositivo}</span>
                      <Badge variante="neutro">{disp.usuariosAtivos} usuários</Badge>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* CONTEÚDO DA ABA 3: AQUISIÇÃO, CAMPANHAS UTM & GEOGRAFIA */}
      {abaAtiva === "aquisicao-utms" && (
        <div className="space-y-8">
          <div className="cartao p-6 sm:p-8">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
              <div>
                <h3 className="text-sm font-heading font-bold text-slate-900 dark:text-white">
                  Rastreamento de Campanhas UTM (Origem / Mídia / Campanha)
                </h3>
                <p className="text-xs sm:text-sm text-slate-400">
                  Performance detalhada de tráfego pago (Google Ads, Meta Ads) e orgânico nos últimos {periodo} dias
                </p>
              </div>
              <Badge variante="informacao">Dimensões: sessionSource / Medium / Campaign</Badge>
            </div>

            {!utmsGeo?.campanhasUtm?.length ? (
              <p className="text-sm text-slate-500 py-8 text-center">
                Nenhuma campanha UTM registrada no período selecionado.
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm text-slate-700 dark:text-slate-300">
                  <thead className="text-xs uppercase bg-slate-100 dark:bg-slate-900/60 text-slate-700 dark:text-slate-400 border-b border-slate-200 dark:border-slate-800">
                    <tr>
                      <th className="py-3 px-4">Origem (utm_source)</th>
                      <th className="py-3 px-4">Mídia (utm_medium)</th>
                      <th className="py-3 px-4">Campanha (utm_campaign)</th>
                      <th className="py-3 px-4 text-right">Sessões</th>
                      <th className="py-3 px-4 text-right">Usuários</th>
                      <th className="py-3 px-4 text-right">Conversões</th>
                      <th className="py-3 px-4 text-right">Engajamento</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200 dark:divide-slate-800/60">
                    {utmsGeo.campanhasUtm.map((item, idx) => (
                      <tr key={idx} className="hover:bg-slate-50 dark:hover:bg-slate-800/30 transition">
                        <td className="py-3 px-4 font-mono text-xs text-indigo-300 font-semibold">
                          {item.origem}
                        </td>
                        <td className="py-3 px-4 font-mono text-xs text-cyan-300">{item.midia}</td>
                        <td className="py-3 px-4 text-slate-900 dark:text-white font-medium">{item.campanha}</td>
                        <td className="py-3 px-4 text-right font-bold text-slate-900 dark:text-white tabular-nums">
                          {Number(item.sessoes || 0).toLocaleString("pt-BR")}
                        </td>
                        <td className="py-3 px-4 text-right tabular-nums">
                          {Number(item.usuarios || 0).toLocaleString("pt-BR")}
                        </td>
                        <td className="py-3 px-4 text-right font-bold text-emerald-400 tabular-nums">
                          {Number(item.conversoes || 0).toLocaleString("pt-BR")}
                        </td>
                        <td className="py-3 px-4 text-right tabular-nums">
                          {item.taxaEngajamento}%
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          <div className="cartao p-6 sm:p-8">
            <div className="flex items-center justify-between mb-6">
              <div>
                <h3 className="text-sm font-heading font-bold text-slate-900 dark:text-white flex items-center gap-2">
                  <IconePin className="w-5 h-5 text-cyan-400" />
                  <span>Geografia de Audiência (Estados & Cidades)</span>
                </h3>
                <p className="text-xs sm:text-sm text-slate-400">
                  Regiões com maior volume de acessos nos últimos {periodo} dias
                </p>
              </div>
            </div>

            {!utmsGeo?.geografia?.length ? (
              <p className="text-sm text-slate-500 py-8 text-center">
                Sem dados geográficos registrados no período.
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm text-slate-700 dark:text-slate-300">
                  <thead className="text-xs uppercase bg-slate-100 dark:bg-slate-900/60 text-slate-700 dark:text-slate-400 border-b border-slate-200 dark:border-slate-800">
                    <tr>
                      <th className="py-3 px-4">Estado / Região</th>
                      <th className="py-3 px-4">Cidade</th>
                      <th className="py-3 px-4 text-right">Usuários Ativos</th>
                      <th className="py-3 px-4 text-right">Sessões</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200 dark:divide-slate-800/60">
                    {utmsGeo.geografia.map((geo, idx) => (
                      <tr key={idx} className="hover:bg-slate-50 dark:hover:bg-slate-800/30 transition">
                        <td className="py-3 px-4 font-semibold text-slate-900 dark:text-white">{geo.estado}</td>
                        <td className="py-3 px-4 text-slate-700 dark:text-slate-300">{geo.cidade}</td>
                        <td className="py-3 px-4 text-right font-bold text-indigo-300 tabular-nums">
                          {Number(geo.usuarios || 0).toLocaleString("pt-BR")}
                        </td>
                        <td className="py-3 px-4 text-right tabular-nums">
                          {Number(geo.sessoes || 0).toLocaleString("pt-BR")}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {/* CONTEÚDO DA ABA 4: LANDING PAGES (/lp/[slug]) & CONVERSÕES */}
      {abaAtiva === "landing-pages-conversoes" && (
        <div className="space-y-8">
          {/* Os 3 Eventos-Chave Confirmados */}
          <div className="cartao p-6 sm:p-8">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
              <div>
                <h3 className="text-sm font-heading font-bold text-slate-900 dark:text-white">
                  Funil de Eventos-Chave Confirmados (Conversões GA4)
                </h3>
                <p className="text-xs sm:text-sm text-slate-400">
                  Contagem oficial dos 3 eventos-chave de negócio (`generate_lead`, `contato_whatsapp`, `conversao_landing_page`)
                </p>
              </div>
              <Badge variante="sucesso">
                Total Eventos-Chave: {Number(conversoes?.totalEventosChave || 0).toLocaleString("pt-BR")}
              </Badge>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {["generate_lead", "contato_whatsapp", "conversao_landing_page"].map((nomeOficial) => {
                const encontrado = conversoes?.eventos?.find((e) => e.nomeEvento === nomeOficial);
                return (
                  <div
                    key={nomeOficial}
                    className="p-5 rounded-2xl bg-indigo-50/50 dark:bg-slate-900/80 border border-indigo-200 dark:border-indigo-500/30 space-y-2"
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-mono text-xs font-bold text-indigo-300">
                        {nomeOficial}
                      </span>
                      <Badge variante="sucesso">Key Event Oficial</Badge>
                    </div>
                    <p className="text-lg xl:text-[22px] font-mono font-semibold text-slate-900 dark:text-white tabular-nums">
                      {Number(encontrado?.contagemEventos || 0).toLocaleString("pt-BR")}
                    </p>
                    <p className="text-xs text-slate-400">
                      {Number(encontrado?.usuariosUnicos || 0).toLocaleString("pt-BR")} usuários únicos converteram
                    </p>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Performance das Landing Pages /lp/[slug] */}
          <div className="cartao p-6 sm:p-8">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
              <div>
                <h3 className="text-sm font-heading font-bold text-slate-900 dark:text-white">
                  Desempenho de Landing Pages (`/lp/[slug]`) — GA4 × Banco de Dados
                </h3>
                <p className="text-xs sm:text-sm text-slate-400">
                  Cruzamento em tempo real entre visualizações/engajamento do GA4 e leads rastreados no MySQL
                </p>
              </div>
            </div>

            {!landingPages?.paginas?.length ? (
              <p className="text-sm text-slate-500 py-8 text-center">
                Nenhuma Landing Page encontrada.
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm text-slate-700 dark:text-slate-300">
                  <thead className="text-xs uppercase bg-slate-100 dark:bg-slate-900/60 text-slate-700 dark:text-slate-400 border-b border-slate-200 dark:border-slate-800">
                    <tr>
                      <th className="py-3 px-4">Landing Page</th>
                      <th className="py-3 px-4">Status</th>
                      <th className="py-3 px-4 text-right">Views GA4</th>
                      <th className="py-3 px-4 text-right">Usuários GA4</th>
                      <th className="py-3 px-4 text-right">Tempo Médio</th>
                      <th className="py-3 px-4 text-right">Cliques CTA (MySQL)</th>
                      <th className="py-3 px-4 text-right">Taxa Conversão</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200 dark:divide-slate-800/60">
                    {landingPages.paginas.map((lpItem) => (
                      <tr key={lpItem.slug} className="hover:bg-slate-50 dark:hover:bg-slate-800/30 transition">
                        <td className="py-3 px-4">
                          <div className="font-bold text-slate-900 dark:text-white">{lpItem.titulo}</div>
                          <div className="font-mono text-xs text-cyan-300">{lpItem.caminho}</div>
                        </td>
                        <td className="py-3 px-4">
                          <Badge variante={lpItem.ativaNoSistema ? "sucesso" : "neutro"}>
                            {lpItem.ativaNoSistema ? "Ativa" : "Inativa"}
                          </Badge>
                        </td>
                        <td className="py-3 px-4 text-right font-bold text-slate-900 dark:text-white tabular-nums">
                          {Number(lpItem.visualizacoesGa4 || 0).toLocaleString("pt-BR")}
                        </td>
                        <td className="py-3 px-4 text-right tabular-nums">
                          {Number(lpItem.usuariosAtivosGa4 || 0).toLocaleString("pt-BR")}
                        </td>
                        <td className="py-3 px-4 text-right tabular-nums">
                          {formatarTempo(lpItem.tempoMedioSegundosGa4)}
                        </td>
                        <td className="py-3 px-4 text-right font-bold text-emerald-400 tabular-nums">
                          {Number(lpItem.leadsConvertidosInternos || 0).toLocaleString("pt-BR")}
                        </td>
                        <td className="py-3 px-4 text-right font-mono font-bold text-indigo-300 tabular-nums">
                          {lpItem.taxaConversaoReal}%
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {/* CONTEÚDO DA ABA 5: ADMINISTRAÇÃO DA PROPRIEDADE (475891835) */}
      {abaAtiva === "administracao-propriedade" && (
        <div className="space-y-8">
          {/* Card Principal de Automação em 1 Clique */}
          <div className="cartao p-6 sm:p-8 border-indigo-200 dark:border-indigo-500/40 bg-gradient-to-r from-indigo-50/70 via-white to-slate-50 dark:from-indigo-500/15 dark:via-slate-900 dark:to-slate-950 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
            <div className="space-y-2">
              <div className="flex items-center gap-2">
                <Badge variante="sucesso">Google Analytics Admin API v1beta</Badge>
                <Badge variante="informacao">Propriedade 475891835</Badge>
              </div>
              <h2 className="text-sm font-heading font-extrabold text-slate-900 dark:text-white">
                Provisionamento Oficial Automatizado da Propriedade 475891835
              </h2>
              <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 max-w-3xl leading-relaxed">
                Com um clique, o backend aplica via API oficial na propriedade <strong>475891835</strong>:{" "}
                <strong>(1)</strong> Retenção de dados de 2 para <strong>14 meses</strong> (`FOURTEEN_MONTHS`),{" "}
                <strong>(2)</strong> Registro dos 3 Eventos-Chave (`generate_lead`, `contato_whatsapp`, `conversao_landing_page`),{" "}
                <strong>(3)</strong> Registro das 3 Dimensões Customizadas (`slug_landing_page`, `origem_lead`, `servico_interesse`) e{" "}
                <strong>(4)</strong> Sincronização automática do Measurement ID (`G-XXXXXXXXXX`).
              </p>
            </div>

            <Botao
              variante="primario"
              tamanho="md"
              carregando={executandoAcao === "config_completa"}
              onClick={acionarConfiguracaoCompleta1Clique}
              className="!rounded-2xl shrink-0 shadow-glow-primary"
            >
              ⚡ Aplicar Configuração Oficial (1 Clique)
            </Botao>
          </div>

          {/* Metadados da Propriedade, Fluxo Web e Retenção de Dados */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Metadados da Propriedade */}
            <div className="cartao p-6 space-y-4">
              <h3 className="text-base font-heading font-bold text-slate-900 dark:text-white">
                Detalhes da Propriedade GA4
              </h3>
              <div className="space-y-2.5 text-xs">
                <div className="flex justify-between py-2 border-b border-slate-200 dark:border-slate-800">
                  <span className="text-slate-400">Account ID:</span>
                  <span className="font-mono font-bold text-slate-900 dark:text-white">
                    {panoramaAdmin?.accountId || "343754491"}
                  </span>
                </div>
                <div className="flex justify-between py-2 border-b border-slate-200 dark:border-slate-800">
                  <span className="text-slate-400">Property ID:</span>
                  <span className="font-mono font-bold text-indigo-300">
                    {panoramaAdmin?.propertyId || "475891835"}
                  </span>
                </div>
                <div className="flex justify-between py-2 border-b border-slate-200 dark:border-slate-800">
                  <span className="text-slate-400">Nome da Propriedade:</span>
                  <span className="font-semibold text-slate-900 dark:text-white">
                    {panoramaAdmin?.propriedade?.nomeExibicao || "Intervia"}
                  </span>
                </div>
                <div className="flex justify-between py-2 border-b border-slate-200 dark:border-slate-800">
                  <span className="text-slate-400">Fuso Horário / Moeda:</span>
                  <span className="text-slate-700 dark:text-slate-200">
                    {panoramaAdmin?.propriedade?.fusoHorario || "America/Sao_Paulo"} (
                    {panoramaAdmin?.propriedade?.moeda || "BRL"})
                  </span>
                </div>
              </div>
            </div>

            {/* Fluxos de Dados Web & Measurement ID */}
            <div className="cartao p-6 space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-base font-heading font-bold text-slate-900 dark:text-white">
                  Fluxos de Dados Web (G-XXXX)
                </h3>
                <Botao
                  variante="secundario"
                  tamanho="sm"
                  carregando={executandoAcao === "sync_measurement"}
                  onClick={acionarSincronizarMeasurementId}
                  className="!rounded-xl text-xs"
                >
                  Sincronizar G-ID
                </Botao>
              </div>

              <div className="p-3.5 rounded-xl bg-slate-100/80 dark:bg-slate-900/90 border border-slate-200 dark:border-slate-800 text-xs space-y-1">
                <span className="text-slate-400 block">Measurement ID Ativo no Site Público:</span>
                <span className="font-mono text-base font-bold text-emerald-400">
                  {panoramaAdmin?.measurementIdConfigurado || "Sincronizar via botão acima"}
                </span>
              </div>

              {panoramaAdmin?.fluxosWeb?.map((stream) => (
                <div
                  key={stream.streamId}
                  className="p-3 rounded-xl bg-slate-100/60 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800/80 text-xs space-y-1"
                >
                  <div className="flex items-center justify-between font-bold text-slate-900 dark:text-white">
                    <span>{stream.nomeExibicao}</span>
                    <span className="font-mono text-indigo-300">{stream.measurementId}</span>
                  </div>
                  {stream.uriPadrao && (
                    <div className="text-slate-400 truncate">{stream.uriPadrao}</div>
                  )}
                </div>
              ))}
            </div>

            {/* Retenção de Dados (2 meses vs 14 meses) */}
            <div className="cartao p-6 space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-base font-heading font-bold text-slate-900 dark:text-white">
                  Retenção de Dados de Eventos
                </h3>
                <Badge
                  variante={
                    panoramaAdmin?.retencaoDados?.eventDataRetention === "FOURTEEN_MONTHS"
                      ? "sucesso"
                      : "atencao"
                  }
                >
                  {panoramaAdmin?.retencaoDados?.eventDataRetention === "FOURTEEN_MONTHS"
                    ? "14 Meses Ativo"
                    : "Padrão: 14 Meses Autorizado"}
                </Badge>
              </div>
              <p className="text-xs text-slate-400 leading-relaxed">
                Define por quanto tempo o Google Analytics 4 retém dados granulares de eventos e usuários antes da agregação automática.
              </p>
              <div className="grid grid-cols-2 gap-3 pt-2">
                <Botao
                  variante={
                    panoramaAdmin?.retencaoDados?.eventDataRetention === "FOURTEEN_MONTHS"
                      ? "primario"
                      : "secundario"
                  }
                  tamanho="sm"
                  carregando={executandoAcao === "retencao"}
                  onClick={() => acionarAlterarRetencao("FOURTEEN_MONTHS")}
                  className="!rounded-xl justify-center"
                >
                  14 Meses (Recomendado)
                </Botao>
                <Botao
                  variante="fantasma"
                  tamanho="sm"
                  carregando={executandoAcao === "retencao"}
                  onClick={() => acionarAlterarRetencao("TWO_MONTHS")}
                  className="!rounded-xl border border-slate-700 justify-center"
                >
                  2 Meses
                </Botao>
              </div>
            </div>
          </div>

          {/* Gestão de Eventos-Chave (Key Events) e Dimensões Customizadas */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            {/* Eventos-Chave */}
            <div className="cartao p-6 sm:p-8 space-y-6">
              <div>
                <h3 className="text-sm font-heading font-bold text-slate-900 dark:text-white">
                  Eventos-Chave (Key Events / Conversões)
                </h3>
                <p className="text-xs text-slate-400">
                  Eventos marcados como conversão oficial na propriedade 475891835
                </p>
              </div>

              <form onSubmit={acionarCriarEventoChave} className="flex flex-col sm:flex-row gap-2">
                <input
                  type="text"
                  value={novoEventoNome}
                  onChange={(e) => setNovoEventoNome(e.target.value)}
                  placeholder="Ex: generate_lead"
                  className="flex-1 px-3.5 py-2 text-xs font-mono rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white focus:border-indigo-500"
                />
                <select
                  value={novoEventoContagem}
                  onChange={(e) =>
                    setNovoEventoContagem(
                      e.target.value as "ONCE_PER_EVENT" | "ONCE_PER_SESSION"
                    )
                  }
                  className="px-3 py-2 text-xs rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white focus:border-indigo-500"
                >
                  <option value="ONCE_PER_EVENT">1x por evento</option>
                  <option value="ONCE_PER_SESSION">1x por sessão</option>
                </select>
                <Botao
                  type="submit"
                  variante="primario"
                  tamanho="sm"
                  carregando={executandoAcao === "criar_evento"}
                  className="!rounded-xl shrink-0"
                >
                  + Criar Evento
                </Botao>
              </form>

              <div className="space-y-2">
                {!panoramaAdmin?.eventosChave?.length ? (
                  <p className="text-xs text-slate-500 py-4 text-center">
                    Clique em &ldquo;Aplicar Configuração Oficial (1 Clique)&rdquo; acima para registrar `generate_lead`, `contato_whatsapp` e `conversao_landing_page`.
                  </p>
                ) : (
                  panoramaAdmin.eventosChave.map((ev) => (
                    <div
                      key={ev.idRecurso}
                      className="flex items-center justify-between p-3 rounded-xl bg-slate-100/80 dark:bg-slate-900/70 border border-slate-200 dark:border-slate-800 text-xs"
                    >
                      <div>
                        <span className="font-mono font-bold text-indigo-300 block">
                          {ev.nomeEvento}
                        </span>
                        <span className="text-[11px] text-slate-400">{ev.metodoContagem}</span>
                      </div>
                      {ev.deletavel && (
                        <Botao
                          variante="perigo"
                          tamanho="sm"
                          onClick={() =>
                            setEventoParaRemover({
                              idRecurso: ev.idRecurso,
                              nomeEvento: ev.nomeEvento,
                            })
                          }
                          className="!rounded-lg !px-2.5 !py-1 text-xs"
                        >
                          Remover
                        </Botao>
                      )}
                    </div>
                  ))
                )}
              </div>
            </div>

            {/* Dimensões Customizadas */}
            <div className="cartao p-6 sm:p-8 space-y-6">
              <div>
                <h3 className="text-sm font-heading font-bold text-slate-900 dark:text-white">
                  Dimensões Customizadas (Custom Dimensions)
                </h3>
                <p className="text-xs text-slate-400">
                  Parâmetros de eventos registrados para relatórios avançados (`slug_landing_page`, `origem_lead`, `servico_interesse`)
                </p>
              </div>

              <form onSubmit={acionarCriarDimensao} className="space-y-3">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  <input
                    type="text"
                    value={novaDimParametro}
                    onChange={(e) => setNovaDimParametro(e.target.value)}
                    placeholder="Parâmetro (ex: slug_lp)"
                    className="px-3 py-2 text-xs font-mono rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white focus:border-indigo-500"
                  />
                  <input
                    type="text"
                    value={novaDimNome}
                    onChange={(e) => setNovaDimNome(e.target.value)}
                    placeholder="Nome de Exibição"
                    className="px-3 py-2 text-xs rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white focus:border-indigo-500"
                  />
                  <select
                    value={novaDimEscopo}
                    onChange={(e) => setNovaDimEscopo(e.target.value as "EVENT" | "USER")}
                    className="px-3 py-2 text-xs rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white focus:border-indigo-500"
                  >
                    <option value="EVENT">Escopo: EVENT</option>
                    <option value="USER">Escopo: USER</option>
                  </select>
                </div>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={novaDimDescricao}
                    onChange={(e) => setNovaDimDescricao(e.target.value)}
                    placeholder="Descrição opcional da dimensão..."
                    className="flex-1 px-3 py-2 text-xs rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white focus:border-indigo-500"
                  />
                  <Botao
                    type="submit"
                    variante="secundario"
                    tamanho="sm"
                    carregando={executandoAcao === "criar_dimensao"}
                    className="!rounded-xl shrink-0"
                  >
                    + Criar Dimensão
                  </Botao>
                </div>
              </form>

              <div className="space-y-2">
                {!panoramaAdmin?.dimensoesCustomizadas?.length ? (
                  <p className="text-xs text-slate-500 py-4 text-center">
                    Nenhuma dimensão listada ainda. Use o botão de 1 Clique acima para provisionar automaticamente.
                  </p>
                ) : (
                  panoramaAdmin.dimensoesCustomizadas.map((dim) => (
                    <div
                      key={dim.idRecurso}
                      className="flex items-center justify-between p-3 rounded-xl bg-slate-100/80 dark:bg-slate-900/70 border border-slate-200 dark:border-slate-800 text-xs"
                    >
                      <div>
                        <span className="font-bold text-slate-900 dark:text-white">{dim.displayName}</span>
                        <span className="font-mono text-cyan-300 ml-2">({dim.parameterName})</span>
                        <p className="text-[11px] text-slate-400">{dim.description}</p>
                      </div>
                      <Badge variante="neutro">{dim.scope}</Badge>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* CONTEÚDO DA ABA 6: COFRE CRIPTOGRÁFICO AES-256-GCM & DIAGNÓSTICO */}
      {abaAtiva === "cofre-diagnostico" && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          {/* Checklist de Diagnóstico em 6 Etapas */}
          <div className="lg:col-span-6 cartao p-6 sm:p-8 space-y-6">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-sm font-heading font-bold text-slate-900 dark:text-white flex items-center gap-2">
                  <IconeEscudo className="w-5 h-5 text-emerald-400" />
                  <span>Diagnóstico de Saúde da Integração (6 Etapas)</span>
                </h3>
                <p className="text-xs text-slate-400">
                  Verificação ponta a ponta do Cofre AES-256-GCM, OAuth2, Admin API e Data API
                </p>
              </div>
              <Botao
                variante="primario"
                tamanho="sm"
                carregando={executandoAcao === "testar_conexao"}
                onClick={acionarTestarConexao}
                className="!rounded-xl"
              >
                Testar Conexão
              </Botao>
            </div>

            <div className="space-y-3">
              {diagnostico?.etapas?.map((etapa) => (
                <div
                  key={etapa.codigo}
                  className={`p-4 rounded-2xl border flex items-start gap-3 ${
                    etapa.aprovado
                      ? "bg-emerald-500/5 border-emerald-500/30"
                      : "bg-amber-500/5 border-amber-500/30"
                  }`}
                >
                  <div className="mt-0.5 shrink-0">
                    {etapa.aprovado ? (
                      <IconeSucessoCirculo className="w-5 h-5 text-emerald-400" />
                    ) : (
                      <IconeAlerta className="w-5 h-5 text-amber-400" />
                    )}
                  </div>
                  <div className="space-y-1 text-xs">
                    <div className="font-bold text-slate-900 dark:text-white">{etapa.titulo}</div>
                    <p className="text-slate-600 dark:text-slate-300 leading-relaxed">{etapa.detalhe}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Cofre Criptográfico AES-256-GCM */}
          <div className="lg:col-span-6 cartao p-6 sm:p-8 space-y-6">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-sm font-heading font-bold text-slate-900 dark:text-white flex items-center gap-2">
                  <IconeCadeado className="w-5 h-5 text-indigo-400" />
                  <span>Cofre Criptográfico AES-256-GCM</span>
                </h3>
                <p className="text-xs text-slate-400">
                  A `private_key` é cifrada em repouso na tabela `integracoes_credenciais` e jamais retorna ao navegador.
                </p>
              </div>
              <Badge variante="sucesso">Zero-Trust Ativo</Badge>
            </div>

            {/* Resumo Mascarado Atual */}
            <div className="p-4 rounded-2xl bg-slate-100/80 dark:bg-slate-950/80 border border-slate-200 dark:border-slate-800 space-y-2 text-xs">
              <div className="flex justify-between">
                <span className="text-slate-400">Service Account Ativa:</span>
                <span className="font-mono text-indigo-300 font-semibold truncate max-w-[260px]">
                  {diagnostico?.resumoIntegracao?.clientEmail || emailContaServico}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Google Cloud Project ID:</span>
                <span className="font-mono text-slate-900 dark:text-white">
                  {diagnostico?.resumoIntegracao?.projectId || "intervia-508115"}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Chave Privada (Private Key ID):</span>
                <span className="font-mono text-emerald-400">
                  {diagnostico?.resumoIntegracao?.privateKeyIdMascarado || "0f44a4...ef9c"} (Cifrada AES-256-GCM)
                </span>
              </div>
            </div>

            <form onSubmit={acionarSalvarCofre} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Account ID
                  </label>
                  <input
                    type="text"
                    value={formAccountId}
                    onChange={(e) => setFormAccountId(e.target.value)}
                    className="w-full px-3 py-2 text-xs font-mono rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white focus:border-indigo-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Property ID
                  </label>
                  <input
                    type="text"
                    value={formPropertyId}
                    onChange={(e) => setFormPropertyId(e.target.value)}
                    className="w-full px-3 py-2 text-xs font-mono rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white focus:border-indigo-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Measurement ID
                  </label>
                  <input
                    type="text"
                    value={formMeasurementId}
                    onChange={(e) => setFormMeasurementId(e.target.value)}
                    placeholder="G-XXXXXXXXXX"
                    className="w-full px-3 py-2 text-xs font-mono rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white focus:border-indigo-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Substituir JSON da Conta de Serviço (Opcional — deixe em branco para manter a chave atual no cofre)
                </label>
                <textarea
                  rows={4}
                  value={formServiceAccountJson}
                  onChange={(e) => setFormServiceAccountJson(e.target.value)}
                  placeholder='{"type": "service_account", "project_id": "intervia-508115", ...}'
                  className="w-full px-3.5 py-2.5 text-xs font-mono rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white focus:border-indigo-500"
                />
              </div>

              <div className="flex justify-end">
                <Botao
                  type="submit"
                  variante="primario"
                  tamanho="sm"
                  carregando={executandoAcao === "salvar_cofre"}
                  className="!rounded-xl"
                >
                  Salvar e Cifrar no Cofre AES-256-GCM
                </Botao>
              </div>
            </form>
          </div>
        </div>
      )}

      {abaAtiva === "seo-autonomo" && <PainelSeoAutonomo />}
      {abaAtiva === "google-business" && <PainelGoogleBusiness />}
      {abaAtiva === "meta-social" && <PainelMetaSocial />}

      {/* Modal de Confirmação para Remoção de Evento-Chave */}
      <Modal
        aberto={Boolean(eventoParaRemover)}
        titulo="Remover Evento-Chave do GA4"
        descricao={`Tem certeza que deseja desmarcar o evento '${eventoParaRemover?.nomeEvento}' como conversão na Propriedade 475891835?`}
        aoFechar={() => setEventoParaRemover(null)}
        aoConfirmar={confirmarRemocaoEventoChave}
        textoConfirmar="Sim, Remover Evento-Chave"
        carregando={executandoAcao === "remover_evento"}
        perigo
      />
    </AdminLayout>
  );
}
