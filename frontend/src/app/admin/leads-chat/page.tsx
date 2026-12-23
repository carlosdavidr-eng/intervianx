"use client";

import React, { useEffect, useState, useMemo, useCallback } from "react";
import AdminLayout from "@/componentes/AdminLayout";
import {
  listarLeadsChatAdmin,
  buscarLeadChatPorIdAdmin,
  atualizarStatusLeadChatAdmin,
  atualizarObservacoesLeadChatAdmin,
  excluirLeadChatAdmin,
  LeadChatAdminItem,
  ResumoKanbanAdmin,
} from "@/lib/api";
import {
  IconeRobo,
  IconeDocumento,
  IconeFogo,
  IconeAlvo,
  IconePin,
  IconeCheck,
  IconeGrafico,
  IconeSmartphone,
  IconeLaptop,
  IconeRaio,
  IconeEmail,
  IconeWhatsApp,
  IconeRecarregar,
} from "@/componentes/ui/IconesModernos";

type StatusKanbanTipo =
  | "INICIO_FUNIL"
  | "LEAD_QUENTE"
  | "LEAD_FRIO"
  | "REUNIAO_MARCADA"
  | "NEGOCIO_FECHADO"
  | "INATIVO";

interface ColunaConfig {
  id: StatusKanbanTipo;
  titulo: string;
  corBorda: string;
  corFundo: string;
  corBadge: string;
}

const COLUNAS_KANBAN: ColunaConfig[] = [
  {
    id: "INICIO_FUNIL",
    titulo: "Início de Funil",
    corBorda: "border-sky-500/30",
    corFundo: "bg-sky-950/20",
    corBadge: "bg-sky-500/20 text-sky-300 border-sky-500/30",
  },
  {
    id: "LEAD_QUENTE",
    titulo: "Lead Quente",
    corBorda: "border-amber-500/30",
    corFundo: "bg-amber-950/20",
    corBadge: "bg-amber-500/20 text-amber-300 border-amber-500/30",
  },
  {
    id: "LEAD_FRIO",
    titulo: "Lead Frio",
    corBorda: "border-indigo-500/30",
    corFundo: "bg-indigo-950/20",
    corBadge: "bg-indigo-500/20 text-indigo-300 border-indigo-500/30",
  },
  {
    id: "REUNIAO_MARCADA",
    titulo: "Reunião Marcada",
    corBorda: "border-purple-500/30",
    corFundo: "bg-purple-950/20",
    corBadge: "bg-purple-500/20 text-purple-300 border-purple-500/30",
  },
  {
    id: "NEGOCIO_FECHADO",
    titulo: "Negócio Fechado",
    corBorda: "border-emerald-500/30",
    corFundo: "bg-emerald-950/20",
    corBadge: "bg-emerald-500/20 text-emerald-300 border-emerald-500/30",
  },
  {
    id: "INATIVO",
    titulo: "Inativo",
    corBorda: "border-slate-300 dark:border-slate-700",
    corFundo: "bg-slate-100/80 dark:bg-slate-900/40",
    corBadge: "bg-slate-100 text-slate-700 border-slate-200 dark:bg-slate-800 dark:text-slate-400 dark:border-slate-700",
  },
];

function renderKanbanIcon(id: StatusKanbanTipo, className = "w-4 h-4") {
  switch (id) {
    case "INICIO_FUNIL":
      return <IconeDocumento className={`${className} text-sky-400`} />;
    case "LEAD_QUENTE":
      return <IconeFogo className={`${className} text-amber-400`} />;
    case "LEAD_FRIO":
      return <IconeAlvo className={`${className} text-indigo-400`} />;
    case "REUNIAO_MARCADA":
      return <IconePin className={`${className} text-purple-400`} />;
    case "NEGOCIO_FECHADO":
      return <IconeCheck className={`${className} text-emerald-400`} />;
    case "INATIVO":
      return (
        <svg className={`${className} text-slate-400`} fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 9v6m4-6v6m7-3a9 9 0 11-18 0 9 9 0 0118 0z" />
        </svg>
      );
  }
}

function renderCategoriaIcon(id: string, className = "w-3.5 h-3.5") {
  switch (id) {
    case "TRAFEGO_PAGO":
      return <IconeGrafico className={`${className} text-emerald-400`} />;
    case "APPS_MOBILE":
      return <IconeSmartphone className={`${className} text-purple-400`} />;
    case "IA_BOTS":
      return <IconeRobo className={`${className} text-cyan-400`} />;
    case "SISTEMAS_WEB":
      return <IconeLaptop className={`${className} text-blue-400`} />;
    case "CONSULTORIA_GERAL":
    default:
      return <IconeRaio className={`${className} text-amber-400`} />;
  }
}

function renderOrigemIcon(id: string, className = "w-3.5 h-3.5") {
  switch (id) {
    case "CHAT_IA_SITE":
      return <IconeRobo className={`${className} text-cyan-400`} />;
    case "FORMULARIO_CONTATO":
      return <IconeEmail className={`${className} text-amber-400`} />;
    case "WHATSAPP_DIRETO":
      return <IconeWhatsApp className={`${className} text-emerald-400`} />;
    case "OUTRO":
    default:
      return <IconeDocumento className={`${className} text-indigo-400`} />;
  }
}

// Helper para categorização inteligente de assunto baseada na conversa e interesse
function obterCategoriaLead(lead: LeadChatAdminItem): {
  id: string;
  nome: string;
  corBadge: string;
} {
  const texto = `${lead.resumoInteresse || ""} ${lead.historicoMensagensJson || ""}`.toLowerCase();

  if (
    texto.includes("tráfego") ||
    texto.includes("trafego") ||
    texto.includes("ads") ||
    texto.includes("campanha") ||
    texto.includes("600") ||
    texto.includes("anúncio") ||
    texto.includes("anuncio")
  ) {
    return {
      id: "TRAFEGO_PAGO",
      nome: "Tráfego Pago (Alta Performance)",
      corBadge: "bg-emerald-500/20 text-emerald-300 border-emerald-500/40",
    };
  }

  if (
    texto.includes("mobile") ||
    texto.includes("app") ||
    texto.includes("aplicativo") ||
    texto.includes("ios") ||
    texto.includes("android") ||
    texto.includes("offline")
  ) {
    return {
      id: "APPS_MOBILE",
      nome: "Aplicativos Mobile & Offline",
      corBadge: "bg-purple-500/20 text-purple-300 border-purple-500/40",
    };
  }

  if (
    texto.includes("bot") ||
    texto.includes("inteligência") ||
    texto.includes("inteligencia") ||
    texto.includes("ia") ||
    texto.includes("agente") ||
    texto.includes("automação") ||
    texto.includes("automacao") ||
    texto.includes("gemini")
  ) {
    return {
      id: "IA_BOTS",
      nome: "Inteligência Artificial & Bots",
      corBadge: "bg-cyan-500/20 text-cyan-300 border-cyan-500/40",
    };
  }

  if (
    texto.includes("site") ||
    texto.includes("web") ||
    texto.includes("sistema") ||
    texto.includes("software") ||
    texto.includes("plataforma") ||
    texto.includes("portal") ||
    texto.includes("dashboard") ||
    texto.includes("crm")
  ) {
    return {
      id: "SISTEMAS_WEB",
      nome: "Sistemas Web & Engenharia",
      corBadge: "bg-blue-500/20 text-blue-300 border-blue-500/40",
    };
  }

  return {
    id: "CONSULTORIA_GERAL",
    nome: "Consultoria & Geral",
    corBadge: "bg-amber-500/20 text-amber-300 border-amber-500/40",
  };
}

// Helper para formatação de origem
function obterOrigemFormatada(origem?: string): {
  id: string;
  nome: string;
  corBadge: string;
} {
  const orig = (origem || "CHAT_IA_SITE").toUpperCase();

  if (orig.includes("CHAT") || orig.includes("IA")) {
    return {
      id: "CHAT_IA_SITE",
      nome: "Chat IA do Site",
      corBadge: "bg-cyan-500/15 text-cyan-300 border-cyan-500/30",
    };
  }

  if (orig.includes("FORM") || orig.includes("CONTATO")) {
    return {
      id: "FORMULARIO_CONTATO",
      nome: "Formulário Fale Conosco",
      corBadge: "bg-amber-500/15 text-amber-300 border-amber-500/30",
    };
  }

  if (orig.includes("WHATSAPP")) {
    return {
      id: "WHATSAPP_DIRETO",
      nome: "WhatsApp Direto",
      corBadge: "bg-emerald-500/15 text-emerald-300 border-emerald-500/30",
    };
  }

  return {
    id: "OUTRO",
    nome: "Site Institucional",
    corBadge: "bg-indigo-500/15 text-indigo-300 border-indigo-500/30",
  };
}

export default function LeadsChatAdminPage() {
  const [leads, setLeads] = useState<LeadChatAdminItem[]>([]);
  const [metadados, setMetadados] = useState<ResumoKanbanAdmin | null>(null);
  const [carregando, setCarregando] = useState(true);
  const [termoBusca, setTermoBusca] = useState("");
  const [statusFiltro, setStatusFiltro] = useState("TODOS");
  const [categoriaFiltro, setCategoriaFiltro] = useState("TODAS");
  const [origemFiltro, setOrigemFiltro] = useState("TODAS");

  // Modo de visualização: 'kanban' (padrão) ou 'tabela'
  const [modoVisualizacao, setModoVisualizacao] = useState<"kanban" | "tabela">("kanban");

  // Modal de Detalhes da Conversa e Gestão Comercial
  const [leadSelecionado, setLeadSelecionado] = useState<LeadChatAdminItem | null>(null);
  const [modalAberto, setModalAberto] = useState(false);
  const [carregandoDetalhes, setCarregandoDetalhes] = useState(false);

  // Formulário do Vendedor no Modal
  const [observacoes, setObservacoes] = useState("");
  const [valorEstimado, setValorEstimado] = useState("");
  const [dataReuniao, setDataReuniao] = useState("");
  const [convertido, setConvertido] = useState(false);
  const [salvandoNotas, setSalvandoNotas] = useState(false);
  const [mensagemSucessoNotas, setMensagemSucessoNotas] = useState("");

  // Carregar leads da API
  const carregarLeads = useCallback(async () => {
    setCarregando(true);
    try {
      const resp = await listarLeadsChatAdmin({
        status: statusFiltro !== "TODOS" ? statusFiltro : undefined,
        termo: termoBusca.trim() || undefined,
      });

      if (resp.sucesso && Array.isArray(resp.dados)) {
        setLeads(resp.dados);
        if (resp.metadados) {
          setMetadados(resp.metadados);
        }
      }
    } catch (erro) {
      console.error("Erro ao carregar leads:", erro);
    } finally {
      setCarregando(false);
    }
  }, [statusFiltro, termoBusca]);

  useEffect(() => {
    carregarLeads();
  }, [carregarLeads]);

  // Filtros aplicados no cliente para Categoria e Origem
  const leadsFiltrados = useMemo(() => {
    return leads.filter((lead) => {
      // Filtro de termo busca
      if (termoBusca.trim()) {
        const termo = termoBusca.toLowerCase();
        const bateNome = lead.nome.toLowerCase().includes(termo);
        const bateWhatsapp = lead.whatsapp.toLowerCase().includes(termo);
        const bateEmpresa = (lead.empresa || "").toLowerCase().includes(termo);
        const bateProtocolo = lead.protocolo.toLowerCase().includes(termo);
        const bateResumo = (lead.resumoInteresse || "").toLowerCase().includes(termo);
        if (!bateNome && !bateWhatsapp && !bateEmpresa && !bateProtocolo && !bateResumo) {
          return false;
        }
      }

      // Filtro de Categoria/Assunto
      if (categoriaFiltro !== "TODAS") {
        const cat = obterCategoriaLead(lead);
        if (cat.id !== categoriaFiltro) return false;
      }

      // Filtro de Origem
      if (origemFiltro !== "TODAS") {
        const orig = obterOrigemFormatada(lead.origem);
        if (orig.id !== origemFiltro) return false;
      }

      return true;
    });
  }, [leads, termoBusca, categoriaFiltro, origemFiltro]);

  // Métricas agregadas por Categoria e por Origem
  const metricasCategorias = useMemo(() => {
    const contagem: Record<string, number> = {
      TRAFEGO_PAGO: 0,
      SISTEMAS_WEB: 0,
      APPS_MOBILE: 0,
      IA_BOTS: 0,
      CONSULTORIA_GERAL: 0,
    };

    leads.forEach((l) => {
      const cat = obterCategoriaLead(l);
      if (contagem[cat.id] !== undefined) {
        contagem[cat.id]++;
      }
    });

    return contagem;
  }, [leads]);

  const metricasOrigem = useMemo(() => {
    const contagem: Record<string, number> = {
      CHAT_IA_SITE: 0,
      FORMULARIO_CONTATO: 0,
      WHATSAPP_DIRETO: 0,
      OUTRO: 0,
    };

    leads.forEach((l) => {
      const orig = obterOrigemFormatada(l.origem);
      if (contagem[orig.id] !== undefined) {
        contagem[orig.id]++;
      } else {
        contagem.OUTRO++;
      }
    });

    return contagem;
  }, [leads]);

  // Agrupamento dos leads por coluna do Kanban
  const leadsPorColuna = useMemo(() => {
    const agrupado: Record<StatusKanbanTipo, LeadChatAdminItem[]> = {
      INICIO_FUNIL: [],
      LEAD_QUENTE: [],
      LEAD_FRIO: [],
      REUNIAO_MARCADA: [],
      NEGOCIO_FECHADO: [],
      INATIVO: [],
    };

    leadsFiltrados.forEach((lead) => {
      const col = (lead.statusKanban as StatusKanbanTipo) || "INICIO_FUNIL";
      if (agrupado[col]) {
        agrupado[col].push(lead);
      } else {
        agrupado.INICIO_FUNIL.push(lead);
      }
    });

    return agrupado;
  }, [leadsFiltrados]);

  // Estados para Drag and Drop fluido do Kanban
  const [leadArrastadoId, setLeadArrastadoId] = useState<number | null>(null);
  const [colunaHover, setColunaHover] = useState<string | null>(null);

  // Mover lead para outra coluna do Kanban
  const handleMudarStatus = async (leadId: number, novoStatus: StatusKanbanTipo) => {
    // Atualização otimista imediata na interface
    setLeads((prev) =>
      prev.map((l) => (l.id === leadId ? { ...l, statusKanban: novoStatus } : l))
    );

    try {
      const resp = await atualizarStatusLeadChatAdmin(leadId, novoStatus);
      if (resp.sucesso) {
        carregarLeads();
      }
    } catch {
      carregarLeads();
    }
  };

  // Handlers de Drag & Drop HTML5
  const handleDragStart = (e: React.DragEvent<HTMLDivElement>, leadId: number) => {
    e.dataTransfer.setData("text/plain", leadId.toString());
    e.dataTransfer.effectAllowed = "move";
    setLeadArrastadoId(leadId);
  };

  const handleDragEnd = () => {
    setLeadArrastadoId(null);
    setColunaHover(null);
  };

  const handleDragOver = (e: React.DragEvent<HTMLDivElement>, colunaId: string) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = "move";
    if (colunaHover !== colunaId) {
      setColunaHover(colunaId);
    }
  };

  const handleDragLeave = (e: React.DragEvent<HTMLDivElement>, colunaId: string) => {
    if (e.currentTarget.contains(e.relatedTarget as Node)) return;
    if (colunaHover === colunaId) {
      setColunaHover(null);
    }
  };

  const handleDrop = async (e: React.DragEvent<HTMLDivElement>, colunaId: StatusKanbanTipo) => {
    e.preventDefault();
    setColunaHover(null);

    const leadIdStr = e.dataTransfer.getData("text/plain");
    const leadId = Number(leadIdStr) || leadArrastadoId;

    if (leadId) {
      await handleMudarStatus(leadId, colunaId);
    }
    setLeadArrastadoId(null);
  };

  // Abrir modal de detalhes e conversa
  const handleAbrirDetalhes = async (lead: LeadChatAdminItem) => {
    setModalAberto(true);
    setCarregandoDetalhes(true);
    setMensagemSucessoNotas("");

    try {
      const resp = await buscarLeadChatPorIdAdmin(lead.id);
      if (resp.sucesso && resp.dados) {
        setLeadSelecionado(resp.dados);
        setObservacoes(resp.dados.observacoesAdmin || "");
        setValorEstimado(resp.dados.valorEstimado ? String(resp.dados.valorEstimado) : "");
        setDataReuniao(resp.dados.dataReuniao ? resp.dados.dataReuniao.slice(0, 16) : "");
        setConvertido(Boolean(resp.dados.convertidoEmCliente));
      } else {
        setLeadSelecionado(lead);
      }
    } catch {
      setLeadSelecionado(lead);
    } finally {
      setCarregandoDetalhes(false);
    }
  };

  // Salvar notas comerciais do administrador
  const handleSalvarObservacoes = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!leadSelecionado) return;

    setSalvandoNotas(true);
    setMensagemSucessoNotas("");

    try {
      const resp = await atualizarObservacoesLeadChatAdmin(leadSelecionado.id, {
        observacoesAdmin: observacoes.trim() || undefined,
        valorEstimado: valorEstimado ? parseFloat(valorEstimado) : null,
        dataReuniao: dataReuniao || null,
        convertidoEmCliente: convertido,
      });

      if (resp.sucesso) {
        setMensagemSucessoNotas("Informações comerciais salvas com sucesso!");
        carregarLeads();
      }
    } catch (erro) {
      console.error("Erro ao salvar anotações:", erro);
    } finally {
      setSalvandoNotas(false);
    }
  };

  // Excluir lead
  const handleExcluirLead = async (id: number) => {
    if (!confirm("Tem certeza que deseja excluir permanentemente este lead do sistema?")) return;

    try {
      const resp = await excluirLeadChatAdmin(id);
      if (resp.sucesso) {
        setModalAberto(false);
        carregarLeads();
      }
    } catch (erro) {
      console.error("Erro ao excluir lead:", erro);
    }
  };

  // Formatar WhatsApp para link do wa.me
  const obterLinkWhatsapp = (numero: string, nomeLead: string) => {
    const digitos = numero.replace(/\D/g, "");
    const numeroFinal = digitos.startsWith("55") ? digitos : `55${digitos}`;
    const texto = encodeURIComponent(
      `Olá ${nomeLead}! Sou da equipe Intervia. Recebemos seu contato através do chat do nosso site e estou à disposição para conversarmos!`
    );
    return `https://wa.me/${numeroFinal}?text=${texto}`;
  };

  // Formatar data brasileira
  const formatarData = (dataIso: string) => {
    try {
      const d = new Date(dataIso);
      return d.toLocaleString("pt-BR", {
        timeZone: "America/Sao_Paulo",
        day: "2-digit",
        month: "2-digit",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      });
    } catch {
      return dataIso;
    }
  };

  return (
    <AdminLayout>
      <div className="space-y-6">
        
        {/* Cabeçalho com Alternador de Visualização */}
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div>
            <h1 className="text-base xl:text-lg font-heading font-bold text-slate-900 dark:text-white flex items-center gap-3">
              <IconeRobo className="w-8 h-8 text-cyan-500 dark:text-cyan-400" />
              <span>Central de Leads & CRM de Atendimento</span>
            </h1>
            <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
              Visualize, filtre por categoria/origem e converta em clientes todos os contatos captados.
            </p>
          </div>

          <div className="flex items-center gap-2.5 self-start lg:self-auto flex-wrap">
            {/* Alternador de Modo: Kanban vs Tabela */}
            <div className="bg-white dark:bg-[#070a13] border border-slate-200/90 dark:border-white/20 p-1.5 rounded-2xl flex items-center gap-1.5 shadow-sm dark:shadow-lg">
              <button
                onClick={() => setModoVisualizacao("kanban")}
                className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-bold flex items-center gap-2 transition-all ${
                  modoVisualizacao === "kanban"
                    ? "bg-primary-600 text-white shadow-sm shadow-primary-500/30 scale-[1.02]"
                    : "text-slate-600 hover:text-slate-900 hover:bg-slate-100 dark:text-slate-400 dark:hover:text-white dark:hover:bg-white/5"
                }`}
              >
                <IconePin className="w-3.5 h-3.5" />
                <span>Quadro Kanban (Funil)</span>
              </button>
              <button
                onClick={() => setModoVisualizacao("tabela")}
                className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-bold flex items-center gap-2 transition-all ${
                  modoVisualizacao === "tabela"
                    ? "bg-primary-600 text-white shadow-sm shadow-primary-500/30 scale-[1.02]"
                    : "text-slate-600 hover:text-slate-900 hover:bg-slate-100 dark:text-slate-400 dark:hover:text-white dark:hover:bg-white/5"
                }`}
              >
                <IconeDocumento className="w-3.5 h-3.5" />
                <span>Tabela & Categorias</span>
              </button>
            </div>

            <button
              onClick={carregarLeads}
              disabled={carregando}
              className="px-4 py-2 rounded-xl bg-white hover:bg-slate-50 text-slate-700 dark:bg-white/10 dark:hover:bg-white/15 dark:text-white font-medium text-xs sm:text-sm border border-slate-200 dark:border-white/10 flex items-center gap-2 transition-all active:scale-95 disabled:opacity-50 shadow-sm"
            >
              <IconeRecarregar className={`w-3.5 h-3.5 text-primary-500 dark:text-primary-300 ${carregando ? "animate-spin" : ""}`} />
              <span>Atualizar</span>
            </button>
          </div>
        </div>

        {/* Totalizadores e Métricas Rápidas */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
          <div className="p-3.5 rounded-2xl bg-white dark:bg-[#0d1322] border border-slate-200/80 dark:border-white/10 shadow-sm">
            <span className="text-[11px] text-slate-500 dark:text-slate-400 font-medium">Total de Leads</span>
            <p className="text-xl font-bold text-slate-900 dark:text-white mt-0.5">{leads.length}</p>
          </div>
          <div className="p-3.5 rounded-2xl bg-emerald-50 dark:bg-emerald-950/20 border border-emerald-200 dark:border-emerald-500/30 shadow-sm">
            <span className="text-[11px] text-emerald-700 dark:text-emerald-300 font-medium flex items-center gap-1.5">
              <IconeGrafico className="w-3.5 h-3.5 text-emerald-500 dark:text-emerald-400" />
              <span>Tráfego Pago</span>
            </span>
            <p className="text-xl font-bold text-emerald-700 dark:text-emerald-400 mt-0.5">{metricasCategorias.TRAFEGO_PAGO}</p>
          </div>
          <div className="p-3.5 rounded-2xl bg-blue-50 dark:bg-blue-950/20 border border-blue-200 dark:border-blue-500/30 shadow-sm">
            <span className="text-[11px] text-blue-700 dark:text-blue-300 font-medium flex items-center gap-1.5">
              <IconeLaptop className="w-3.5 h-3.5 text-blue-500 dark:text-blue-400" />
              <span>Sistemas & Web</span>
            </span>
            <p className="text-xl font-bold text-blue-700 dark:text-blue-400 mt-0.5">{metricasCategorias.SISTEMAS_WEB}</p>
          </div>
          <div className="p-3.5 rounded-2xl bg-purple-50 dark:bg-purple-950/20 border border-purple-200 dark:border-purple-500/30 shadow-sm">
            <span className="text-[11px] text-purple-700 dark:text-purple-300 font-medium flex items-center gap-1.5">
              <IconeSmartphone className="w-3.5 h-3.5 text-purple-500 dark:text-purple-400" />
              <span>Apps Mobile</span>
            </span>
            <p className="text-xl font-bold text-purple-700 dark:text-purple-400 mt-0.5">{metricasCategorias.APPS_MOBILE}</p>
          </div>
          <div className="p-3.5 rounded-2xl bg-cyan-50 dark:bg-cyan-950/20 border border-cyan-200 dark:border-cyan-500/30 shadow-sm">
            <span className="text-[11px] text-cyan-700 dark:text-cyan-300 font-medium flex items-center gap-1.5">
              <IconeRobo className="w-3.5 h-3.5 text-cyan-500 dark:text-cyan-400" />
              <span>IA & Bots</span>
            </span>
            <p className="text-xl font-bold text-cyan-700 dark:text-cyan-400 mt-0.5">{metricasCategorias.IA_BOTS}</p>
          </div>
          <div className="p-3.5 rounded-2xl bg-amber-50 dark:bg-amber-950/20 border border-amber-200 dark:border-amber-500/30 shadow-sm">
            <span className="text-[11px] text-amber-300 font-medium flex items-center gap-1.5">
              <IconeFogo className="w-3.5 h-3.5 text-amber-400" />
              <span>Quentes no Funil</span>
            </span>
            <p className="text-xl font-bold text-amber-400 mt-0.5">{metadados?.contadores?.LEAD_QUENTE || 0}</p>
          </div>
        </div>

        {/* Barra de Busca e Filtros Múltiplos (Categoria, Origem e Status) */}
        <div className="p-4 rounded-2xl bg-white dark:bg-[#0d1322] border border-slate-200/80 dark:border-white/10 shadow-sm flex flex-col md:flex-row gap-3 items-center justify-between">
          <div className="relative w-full md:w-72">
            <input
              type="text"
              placeholder="Buscar por nome, whatsapp, empresa, assunto..."
              value={termoBusca}
              onChange={(e) => setTermoBusca(e.target.value)}
              className="w-full pl-9 pr-4 py-2 rounded-xl bg-slate-50 dark:bg-[#070a13] border border-slate-200 dark:border-white/15 text-slate-900 dark:text-white text-xs sm:text-sm placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:border-cyan-500"
            />
            <svg className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
            </svg>
          </div>

          <div className="flex items-center gap-2 w-full md:w-auto flex-wrap">
            {/* Filtro de Assunto/Categoria */}
            <select
              value={categoriaFiltro}
              onChange={(e) => setCategoriaFiltro(e.target.value)}
              className="px-3 py-2 rounded-xl bg-white dark:bg-[#070a13] border border-slate-200 dark:border-white/15 text-slate-900 dark:text-white text-xs focus:outline-none focus:border-cyan-500 shadow-sm"
            >
              <option value="TODAS">Todos os Assuntos</option>
              <option value="TRAFEGO_PAGO">Tráfego Pago</option>
              <option value="SISTEMAS_WEB">Sistemas & Web</option>
              <option value="APPS_MOBILE">Apps Mobile & Offline</option>
              <option value="IA_BOTS">IA & Bots</option>
              <option value="CONSULTORIA_GERAL">Consultoria Geral</option>
            </select>

            {/* Filtro de Origem / Canal */}
            <select
              value={origemFiltro}
              onChange={(e) => setOrigemFiltro(e.target.value)}
              className="px-3 py-2 rounded-xl bg-white dark:bg-[#070a13] border border-slate-200 dark:border-white/15 text-slate-900 dark:text-white text-xs focus:outline-none focus:border-cyan-500 shadow-sm"
            >
              <option value="TODAS">Todas as Origens</option>
              <option value="CHAT_IA_SITE">Chat IA do Site ({metricasOrigem.CHAT_IA_SITE})</option>
              <option value="FORMULARIO_CONTATO">Formulário Fale Conosco ({metricasOrigem.FORMULARIO_CONTATO})</option>
              <option value="WHATSAPP_DIRETO">WhatsApp Direto ({metricasOrigem.WHATSAPP_DIRETO})</option>
            </select>

            {/* Filtro de Status do Funil */}
            <select
              value={statusFiltro}
              onChange={(e) => setStatusFiltro(e.target.value)}
              className="px-3 py-2 rounded-xl bg-white dark:bg-[#070a13] border border-slate-200 dark:border-white/15 text-slate-900 dark:text-white text-xs focus:outline-none focus:border-cyan-400 shadow-sm"
            >
              <option value="TODOS">Todas as Fases</option>
              <option value="INICIO_FUNIL">Início de Funil</option>
              <option value="LEAD_QUENTE">Lead Quente</option>
              <option value="LEAD_FRIO">Lead Frio</option>
              <option value="REUNIAO_MARCADA">Reunião Marcada</option>
              <option value="NEGOCIO_FECHADO">Negócio Fechado</option>
              <option value="INATIVO">Inativo</option>
            </select>

            {(termoBusca || categoriaFiltro !== "TODAS" || origemFiltro !== "TODAS" || statusFiltro !== "TODOS") && (
              <button
                onClick={() => {
                  setTermoBusca("");
                  setCategoriaFiltro("TODAS");
                  setOrigemFiltro("TODAS");
                  setStatusFiltro("TODOS");
                }}
                className="px-2.5 py-1.5 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 dark:bg-rose-500/15 dark:hover:bg-rose-500/25 dark:text-rose-300 text-xs font-semibold transition-colors inline-flex items-center gap-1 shadow-sm"
                title="Limpar todos os filtros"
              >
                <span>Limpar Filtros</span>
              </button>
            )}
          </div>
        </div>

        {/* =================================================================== */}
        {/* MODO 1: VISUALIZAÇÃO EM TABELA DETALHADA POR CATEGORIA & ASSUNTO   */}
        {/* =================================================================== */}
        {modoVisualizacao === "tabela" && (
          <div className="bg-white dark:bg-[#0a0f1d] border border-slate-200/80 dark:border-white/10 rounded-2xl overflow-hidden shadow-sm dark:shadow-xl">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-50 dark:bg-[#0d1322] border-b border-slate-200/80 dark:border-white/10 text-[11px] uppercase font-bold text-slate-500 dark:text-slate-400 tracking-wider">
                    <th className="py-3.5 px-4">Protocolo & Data</th>
                    <th className="py-3.5 px-4">Lead & Empresa</th>
                    <th className="py-3.5 px-4">Contato WhatsApp</th>
                    <th className="py-3.5 px-4">Origem</th>
                    <th className="py-3.5 px-4">Assunto / Categoria</th>
                    <th className="py-3.5 px-4 min-w-[220px]">Resumo do Interesse</th>
                    <th className="py-3.5 px-4">Fase do Funil</th>
                    <th className="py-3.5 px-4 text-right">Ações</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-white/5 text-xs">
                  {leadsFiltrados.length === 0 ? (
                    <tr>
                      <td colSpan={8} className="py-12 text-center text-slate-500 dark:text-slate-400">
                        Nenhum lead encontrado com os filtros selecionados.
                      </td>
                    </tr>
                  ) : (
                    leadsFiltrados.map((lead) => {
                      const categoria = obterCategoriaLead(lead);
                      const origem = obterOrigemFormatada(lead.origem);

                      return (
                        <tr
                          key={lead.id}
                          className="hover:bg-slate-50/80 dark:hover:bg-white/[0.02] transition-colors group"
                        >
                          {/* Protocolo & Data (Clicável) */}
                          <td className="py-3.5 px-4 whitespace-nowrap">
                            <button
                              onClick={() => handleAbrirDetalhes(lead)}
                              className="font-mono text-[11px] text-cyan-800 dark:text-cyan-400 bg-cyan-50 dark:bg-cyan-950/60 hover:bg-cyan-100 dark:hover:bg-cyan-900/80 px-2.5 py-1 rounded-md border border-cyan-200 dark:border-cyan-800/60 hover:border-cyan-400 transition-all block w-fit mb-1 font-bold shadow-sm cursor-pointer group-hover:scale-105 text-left"
                              title="Clique para ver todos os detalhes e transcrição do lead"
                            >
                              <span>{lead.protocolo}</span>
                            </button>
                            <span className="text-[10px] text-slate-500">{formatarData(lead.criadoEm)}</span>
                          </td>

                          {/* Lead & Empresa (Clicável) */}
                          <td className="py-3.5 px-4">
                            <button
                              onClick={() => handleAbrirDetalhes(lead)}
                              className="font-bold text-slate-900 dark:text-white text-left block group-hover:text-primary-600 dark:group-hover:text-cyan-300 transition-colors hover:underline cursor-pointer"
                              title="Clique para abrir detalhes"
                            >
                              {lead.nome}
                            </button>
                            {lead.empresa ? (
                              <span className="text-[11px] text-slate-400 flex items-center gap-1 mt-0.5">
                                <svg className="w-3.5 h-3.5 text-slate-500 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
                                </svg>
                                <span>{lead.empresa}</span>
                              </span>
                            ) : (
                              <span className="text-[10px] text-slate-500 italic">Pessoa Física</span>
                            )}
                          </td>

                          {/* WhatsApp */}
                          <td className="py-3.5 px-4 whitespace-nowrap">
                            <a
                              href={obterLinkWhatsapp(lead.whatsapp, lead.nome)}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="px-2.5 py-1 rounded-lg bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/30 text-emerald-300 text-[11px] font-semibold inline-flex items-center gap-1.5 transition-all"
                            >
                              <IconeWhatsApp className="w-3.5 h-3.5 text-emerald-400" />
                              {lead.whatsapp}
                            </a>
                          </td>

                          {/* Origem */}
                          <td className="py-3.5 px-4 whitespace-nowrap">
                            <span className={`px-2.5 py-1 rounded-full text-[11px] font-semibold border inline-flex items-center gap-1.5 ${origem.corBadge}`}>
                              {renderOrigemIcon(origem.id)}
                              <span>{origem.nome}</span>
                            </span>
                          </td>

                          {/* Assunto / Categoria */}
                          <td className="py-3.5 px-4 whitespace-nowrap">
                            <span className={`px-2.5 py-1 rounded-full text-[11px] font-semibold border inline-flex items-center gap-1.5 ${categoria.corBadge}`}>
                              {renderCategoriaIcon(categoria.id)}
                              <span>{categoria.nome}</span>
                            </span>
                          </td>

                          {/* Resumo do Interesse */}
                          <td className="py-3.5 px-4">
                            <p className="text-[11px] text-slate-300 line-clamp-2 max-w-xs leading-snug">
                              {lead.resumoInteresse || "Sem resumo registrado."}
                            </p>
                          </td>

                          {/* Fase do Funil */}
                          <td className="py-3.5 px-4 whitespace-nowrap">
                            <select
                              value={lead.statusKanban}
                              onChange={(e) => handleMudarStatus(lead.id, e.target.value as StatusKanbanTipo)}
                              className="text-[11px] py-1 px-2 rounded-lg bg-white dark:bg-[#070a13] border border-slate-200 dark:border-white/15 text-slate-800 dark:text-slate-200 focus:outline-none focus:border-cyan-500 cursor-pointer font-medium shadow-sm"
                            >
                              <option value="INICIO_FUNIL">Início de Funil</option>
                              <option value="LEAD_QUENTE">Lead Quente</option>
                              <option value="LEAD_FRIO">Lead Frio</option>
                              <option value="REUNIAO_MARCADA">Reunião Marcada</option>
                              <option value="NEGOCIO_FECHADO">Negócio Fechado</option>
                              <option value="INATIVO">Inativo</option>
                            </select>
                          </td>

                          {/* Ações */}
                          <td className="py-3.5 px-4 text-right whitespace-nowrap">
                            <div className="flex items-center justify-end gap-1.5">
                              <button
                                onClick={() => handleAbrirDetalhes(lead)}
                                className="px-3 py-1 rounded-lg bg-indigo-50 hover:bg-indigo-100 dark:bg-cyan-500/15 dark:hover:bg-cyan-500/25 border border-indigo-200 dark:border-cyan-500/30 text-indigo-700 dark:text-cyan-300 text-[11px] font-semibold transition-all inline-flex items-center gap-1 shadow-sm"
                              >
                                <span>Detalhes</span>
                              </button>
                              <button
                                onClick={() => handleExcluirLead(lead.id)}
                                className="p-1 rounded-lg text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-500/10 transition-colors"
                                title="Excluir lead"
                              >
                                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                                </svg>
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* =================================================================== */}
        {/* MODO 2: PIPELINE KANBAN (DRAG & DROP) COM 6 COLUNAS                */}
        {/* =================================================================== */}
        {modoVisualizacao === "kanban" && (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-6 gap-4 items-start overflow-x-auto pb-6">
            {COLUNAS_KANBAN.map((coluna) => {
              const listaCards = leadsPorColuna[coluna.id] || [];
              const isHover = colunaHover === coluna.id;

              return (
                <div
                  key={coluna.id}
                  onDragOver={(e) => handleDragOver(e, coluna.id)}
                  onDragLeave={(e) => handleDragLeave(e, coluna.id)}
                  onDrop={(e) => handleDrop(e, coluna.id)}
                  className={`rounded-2xl border ${coluna.corBorda} ${coluna.corFundo} p-3.5 flex flex-col min-h-[500px] transition-all duration-200 ${
                    isHover
                      ? "ring-2 ring-cyan-400 bg-cyan-950/40 shadow-glow-primary scale-[1.01]"
                      : ""
                  }`}
                >
                  {/* Topo da Coluna */}
                  <div className="flex items-center justify-between pb-3 border-b border-white/10 mb-3">
                    <div className="flex items-center gap-2">
                      <span>{renderKanbanIcon(coluna.id)}</span>
                      <h3 className="font-bold text-xs sm:text-sm text-white">{coluna.titulo}</h3>
                    </div>
                    <span className={`px-2 py-0.5 rounded-full text-[11px] font-bold border ${coluna.corBadge}`}>
                      {listaCards.length}
                    </span>
                  </div>

                  {/* Lista de Cards da Coluna */}
                  <div className="space-y-3 flex-1 overflow-y-auto min-h-[350px]">
                    {listaCards.length === 0 ? (
                      <div
                        className={`h-36 flex flex-col items-center justify-center text-center p-3 border border-dashed rounded-xl transition-all duration-200 ${
                          isHover
                            ? "border-cyan-400 bg-cyan-500/15 text-cyan-200 scale-95"
                            : "border-white/10 text-slate-500"
                        }`}
                      >
                        <div className="mb-1 text-slate-500">
                          <svg className="w-6 h-6 mx-auto" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M20 13V6a2 2 0 00-2-2H6a2 2 0 00-2 2v7m16 0v5a2 2 0 01-2 2H6a2 2 0 01-2-2v-5m16 0h-2.586a1 1 0 00-.707.293l-2.414 2.414a1 1 0 01-.707.293h-3.172a1 1 0 01-.707-.293l-2.414-2.414A1 1 0 006.586 13H4" />
                          </svg>
                        </div>
                        <span className="text-xs font-medium">
                          {isHover ? "Solte o lead aqui!" : "Nenhum lead nesta etapa"}
                        </span>
                      </div>
                    ) : (
                      listaCards.map((lead) => {
                        const isDraggingThis = leadArrastadoId === lead.id;
                        const categoria = obterCategoriaLead(lead);

                        return (
                          <div
                            key={lead.id}
                            draggable={true}
                            onDragStart={(e) => handleDragStart(e, lead.id)}
                            onDragEnd={handleDragEnd}
                            className={`p-3.5 rounded-xl bg-white dark:bg-[#070a13] border border-slate-200/90 dark:border-white/10 hover:border-cyan-500/50 transition-all shadow-sm dark:shadow-md group relative flex flex-col gap-2 cursor-grab active:cursor-grabbing select-none ${
                              isDraggingThis
                                ? "opacity-30 scale-95 border-dashed border-cyan-400 ring-2 ring-cyan-500/30"
                                : "hover:scale-[1.01] hover:shadow-md"
                            }`}
                          >
                            {/* Header do Card com Alça de Arrastar e Protocolo Clicável */}
                            <div className="flex items-center justify-between">
                              <div className="flex items-center gap-1.5">
                                <span className="text-slate-400 dark:text-slate-500 text-xs cursor-grab active:cursor-grabbing" title="Clique e arraste para mover de coluna">
                                  ⠿
                                </span>
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    handleAbrirDetalhes(lead);
                                  }}
                                  className="text-[10px] font-mono text-cyan-700 bg-cyan-50 hover:bg-cyan-100 dark:text-cyan-400 dark:bg-cyan-950/60 dark:hover:bg-cyan-900/80 px-2 py-0.5 rounded-md border border-cyan-200 dark:border-cyan-800/60 hover:border-cyan-400 font-bold transition-all cursor-pointer block text-left"
                                  title="Clique para abrir todos os detalhes e histórico deste protocolo"
                                >
                                  <span>{lead.protocolo}</span>
                                </button>
                              </div>
                              <span className="text-[10px] text-slate-400 dark:text-slate-500">{formatarData(lead.criadoEm)}</span>
                            </div>

                            {/* Tag de Assunto / Categoria */}
                            <div className="w-fit">
                              <span className={`px-2 py-0.5 rounded-md text-[10px] font-semibold border inline-flex items-center gap-1 ${categoria.corBadge}`}>
                                {renderCategoriaIcon(categoria.id)}
                                <span>{categoria.nome}</span>
                              </span>
                            </div>

                            {/* Dados do Lead (Clicável para abrir detalhes) */}
                            <div>
                              <h4
                                onClick={() => handleAbrirDetalhes(lead)}
                                className="font-bold text-sm text-slate-900 dark:text-white group-hover:text-cyan-600 dark:group-hover:text-cyan-300 hover:underline transition-colors cursor-pointer"
                                title="Clique para ver os detalhes completos"
                              >
                                {lead.nome}
                              </h4>
                              {lead.empresa && (
                                <p className="text-xs text-slate-500 dark:text-slate-400 flex items-center gap-1 mt-0.5">
                                  <svg className="w-3.5 h-3.5 text-slate-400 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
                                  </svg>
                                  <span>{lead.empresa}</span>
                                </p>
                              )}
                            </div>

                            {/* Resumo do Interesse (Clicável para expandir) */}
                            {lead.resumoInteresse && (
                              <p
                                onClick={() => handleAbrirDetalhes(lead)}
                                className="text-[11px] text-slate-700 dark:text-slate-300 bg-slate-50 hover:bg-slate-100 dark:bg-white/5 dark:hover:bg-white/10 p-2 rounded-lg line-clamp-2 leading-snug cursor-pointer transition-colors border border-slate-100 dark:border-transparent"
                                title="Clique para ler o resumo e a conversa na íntegra"
                              >
                                {lead.resumoInteresse}
                              </p>
                            )}

                            {/* Botão de WhatsApp Rápido e Ver Chat */}
                            <div className="flex items-center justify-between gap-2 pt-1 border-t border-slate-100 dark:border-white/5">
                              <a
                                href={obterLinkWhatsapp(lead.whatsapp, lead.nome)}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="text-[11px] font-semibold text-emerald-600 dark:text-emerald-400 hover:underline flex items-center gap-1.5"
                                onClick={(e) => e.stopPropagation()}
                              >
                                <svg className="w-3.5 h-3.5 fill-current" viewBox="0 0 24 24">
                                  <path d="M.057 24l1.687-6.163c-1.041-1.804-1.588-3.849-1.587-5.946.003-6.556 5.338-11.891 11.893-11.891 3.181.001 6.167 1.24 8.413 3.488 2.245 2.248 3.481 5.236 3.48 8.414-.003 6.557-5.338 11.892-11.893 11.892-1.99-.001-3.951-.5-5.688-1.448l-6.305 1.654zm6.597-3.807c1.676.995 3.276 1.591 5.392 1.592 5.448 0 9.886-4.434 9.889-9.885.002-5.462-4.415-9.89-9.881-9.892-5.452 0-9.887 4.434-9.889 9.884-.001 2.225.651 3.891 1.746 5.634l-.999 3.648 3.742-.981z" />
                                </svg>
                                {lead.whatsapp}
                              </a>

                              <button
                                onClick={() => handleAbrirDetalhes(lead)}
                                className="text-[11px] font-semibold text-primary-600 dark:text-cyan-400 hover:underline"
                              >
                                Ver Detalhes
                              </button>
                            </div>

                            {/* Mover Coluna Rápido via Dropdown */}
                            <div className="mt-1">
                              <select
                                value={lead.statusKanban}
                                onChange={(e) => handleMudarStatus(lead.id, e.target.value as StatusKanbanTipo)}
                                className="w-full text-[11px] py-1 px-2 rounded-lg bg-slate-50 dark:bg-[#0d1322] border border-slate-200 dark:border-white/10 text-slate-700 dark:text-slate-300 focus:outline-none focus:border-cyan-500 cursor-pointer"
                              >
                                <option value="INICIO_FUNIL">Mover: Início de Funil</option>
                                <option value="LEAD_QUENTE">Mover: Lead Quente</option>
                                <option value="LEAD_FRIO">Mover: Lead Frio</option>
                                <option value="REUNIAO_MARCADA">Mover: Reunião Marcada</option>
                                <option value="NEGOCIO_FECHADO">Mover: Negócio Fechado</option>
                                <option value="INATIVO">Mover: Inativo</option>
                              </select>
                            </div>
                          </div>
                        );
                      })
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Modal de Transcrição Completa e Gestão Comercial */}
        {modalAberto && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 dark:bg-black/70 backdrop-blur-md animate-in fade-in duration-200">
            <div className="bg-white dark:bg-[#0a0f1d] border border-slate-200 dark:border-white/20 rounded-3xl shadow-2xl w-full max-w-3xl p-6 relative max-h-[92vh] flex flex-col overflow-hidden text-slate-900 dark:text-white">
              
              {/* Header do Modal com Protocolo e Status */}
              <div className="flex items-center justify-between pb-4 border-b border-slate-200 dark:border-white/10 mb-4 gap-3 flex-wrap">
                <div className="flex items-center gap-2.5">
                  <IconeRobo className="w-6 h-6 text-primary-600 dark:text-cyan-400" />
                  <div>
                    <h2 className="text-base text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                      <span>Detalhes do Lead</span>
                      {leadSelecionado && (
                        <span className="font-mono text-cyan-700 bg-cyan-50 dark:text-cyan-400 dark:bg-cyan-950/60 px-2 py-0.5 rounded-md border border-cyan-200 dark:border-cyan-800/60 text-xs">
                          {leadSelecionado.protocolo}
                        </span>
                      )}
                    </h2>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">
                      Histórico completo, transcrição do diálogo e acompanhamento comercial.
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  {leadSelecionado && (
                    <select
                      value={leadSelecionado.statusKanban}
                      onChange={(e) => {
                        const novo = e.target.value as StatusKanbanTipo;
                        handleMudarStatus(leadSelecionado.id, novo);
                        setLeadSelecionado((prev) => (prev ? { ...prev, statusKanban: novo } : prev));
                      }}
                      className="text-xs py-1.5 px-3 rounded-xl bg-slate-50 dark:bg-[#070a13] border border-slate-200 dark:border-white/20 text-slate-900 dark:text-cyan-300 font-bold focus:outline-none focus:border-cyan-500 cursor-pointer shadow-sm"
                    >
                      <option value="INICIO_FUNIL">Início de Funil</option>
                      <option value="LEAD_QUENTE">Lead Quente</option>
                      <option value="LEAD_FRIO">Lead Frio</option>
                      <option value="REUNIAO_MARCADA">Reunião Marcada</option>
                      <option value="NEGOCIO_FECHADO">Negócio Fechado</option>
                      <option value="INATIVO">Inativo</option>
                    </select>
                  )}

                  <button
                    onClick={() => setModalAberto(false)}
                    className="w-8 h-8 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-600 dark:bg-white/5 dark:hover:bg-white/15 dark:text-slate-400 dark:hover:text-white flex items-center justify-center transition-colors"
                    aria-label="Fechar modal"
                  >
                    <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                    </svg>
                  </button>
                </div>
              </div>

              {carregandoDetalhes ? (
                <div className="py-20 flex flex-col items-center justify-center text-slate-500 dark:text-slate-400 gap-3">
                  <div className="w-8 h-8 border-2 border-primary-500 dark:border-cyan-400 border-t-transparent rounded-full animate-spin" />
                  <span className="text-xs">Carregando transcrição e histórico do lead...</span>
                </div>
              ) : leadSelecionado ? (
                <div className="space-y-5 flex-1 overflow-y-auto pr-1">
                  
                  {/* Card de Identificação do Lead */}
                  <div className="p-4 rounded-2xl bg-slate-50 dark:bg-[#070a13] border border-slate-200/80 dark:border-white/10 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div className="space-y-1.5">
                      <div className="flex items-center gap-2 flex-wrap">
                        <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                          {leadSelecionado.nome}
                        </h3>
                        {leadSelecionado.empresa && (
                          <span className="text-xs text-slate-700 bg-white dark:text-slate-300 dark:bg-white/5 px-2.5 py-0.5 rounded-lg border border-slate-200 dark:border-white/10 flex items-center gap-1 font-medium shadow-sm">
                            <svg className="w-3.5 h-3.5 text-slate-400 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
                            </svg>
                            <span>{leadSelecionado.empresa}</span>
                          </span>
                        )}
                      </div>

                      <div className="flex items-center gap-2 flex-wrap text-xs">
                        <span className={`px-2.5 py-1 rounded-md text-[11px] font-semibold border inline-flex items-center gap-1.5 ${obterCategoriaLead(leadSelecionado).corBadge}`}>
                          {renderCategoriaIcon(obterCategoriaLead(leadSelecionado).id)}
                          <span>{obterCategoriaLead(leadSelecionado).nome}</span>
                        </span>
                        <span className={`px-2.5 py-1 rounded-md text-[11px] font-semibold border inline-flex items-center gap-1.5 ${obterOrigemFormatada(leadSelecionado.origem).corBadge}`}>
                          {renderOrigemIcon(obterOrigemFormatada(leadSelecionado.origem).id)}
                          <span>{obterOrigemFormatada(leadSelecionado.origem).nome}</span>
                        </span>
                      </div>

                      <p className="text-[11px] text-slate-500 dark:text-slate-400 pt-0.5">
                        Captação: <strong className="text-slate-700 dark:text-slate-300">{formatarData(leadSelecionado.criadoEm)}</strong> • Motivo: <span className="font-mono text-primary-600 dark:text-cyan-300">{leadSelecionado.motivoFinalizacao || "Finalizado"}</span>
                      </p>
                    </div>

                    <a
                      href={obterLinkWhatsapp(leadSelecionado.whatsapp, leadSelecionado.nome)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 !text-white font-bold text-xs flex items-center gap-2 self-start sm:self-auto shadow-md hover:scale-105 transition-all"
                    >
                      <svg className="w-4 h-4 fill-current" viewBox="0 0 24 24">
                        <path d="M.057 24l1.687-6.163c-1.041-1.804-1.588-3.849-1.587-5.946.003-6.556 5.338-11.891 11.893-11.891 3.181.001 6.167 1.24 8.413 3.488 2.245 2.248 3.481 5.236 3.48 8.414-.003 6.557-5.338 11.892-11.893 11.892-1.99-.001-3.951-.5-5.688-1.448l-6.305 1.654zm6.597-3.807c1.676.995 3.276 1.591 5.392 1.592 5.448 0 9.886-4.434 9.889-9.885.002-5.462-4.415-9.89-9.881-9.892-5.452 0-9.887 4.434-9.889 9.884-.001 2.225.651 3.891 1.746 5.634l-.999 3.648 3.742-.981z" />
                      </svg>
                      Chamar no WhatsApp ({leadSelecionado.whatsapp})
                    </a>
                  </div>

                  {/* Resumo Completo do Interesse Gerado por IA */}
                  <div className="p-4 rounded-2xl bg-cyan-50 dark:bg-cyan-950/30 border border-cyan-200 dark:border-cyan-500/40 shadow-inner">
                    <div className="flex items-center justify-between mb-2">
                      <h4 className="text-xs font-bold text-cyan-800 dark:text-cyan-300 flex items-center gap-1.5 uppercase tracking-wider">
                        <IconeRaio className="w-4 h-4 text-cyan-600 dark:text-cyan-300" />
                        <span>Resumo do Interesse (IA)</span>
                      </h4>
                      {leadSelecionado.resumoInteresse && (
                        <button
                          type="button"
                          onClick={() => {
                            navigator.clipboard.writeText(leadSelecionado.resumoInteresse || "");
                            alert("Resumo copiado para a área de transferência!");
                          }}
                          className="text-[10px] text-cyan-700 bg-white hover:bg-cyan-50 border border-cyan-200 dark:text-cyan-300 dark:hover:text-white dark:bg-cyan-900/40 dark:hover:bg-cyan-800/60 px-2 py-0.5 rounded dark:border-cyan-700/40 transition-colors shadow-sm"
                        >
                          Copiar Resumo
                        </button>
                      )}
                    </div>
                    <p className="text-xs text-slate-800 dark:text-slate-100 whitespace-pre-line leading-relaxed">
                      {leadSelecionado.resumoInteresse || "O lead interagiu pelo chat mas ainda não houve resumo consolidado."}
                    </p>
                  </div>

                  {/* Transcrição Completa da Conversa com a IA */}
                  <div>
                    <h4 className="text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-400 mb-2 flex items-center gap-2">
                      <IconeRobo className="w-4 h-4 text-primary-600 dark:text-cyan-400" />
                      <span>Transcrição Completa da Conversa no Site</span>
                    </h4>
                    <div className="p-4 rounded-2xl bg-slate-50 dark:bg-[#070a13] border border-slate-200 dark:border-white/10 space-y-3 max-h-80 overflow-y-auto shadow-inner">
                      {(() => {
                        let msgs = leadSelecionado.historicoMensagens;
                        if (!msgs || !Array.isArray(msgs) || msgs.length === 0) {
                          try {
                            if (leadSelecionado.historicoMensagensJson) {
                              const parsed = JSON.parse(leadSelecionado.historicoMensagensJson);
                              if (Array.isArray(parsed) && parsed.length > 0) {
                                msgs = parsed;
                              }
                            }
                          } catch {}
                        }

                        if (msgs && Array.isArray(msgs) && msgs.length > 0) {
                          return msgs.map((msg, idx) => (
                            <div
                              key={idx}
                              className={`flex flex-col ${
                                msg.autor === "usuario" ? "items-end" : "items-start"
                              }`}
                            >
                              <div
                                className={`max-w-[85%] p-3 rounded-2xl text-xs ${
                                  msg.autor === "usuario"
                                    ? "bg-primary-600 !text-white rounded-tr-none shadow-sm"
                                    : "bg-white text-slate-800 border border-slate-200 dark:bg-[#0f172a] dark:text-slate-200 dark:border-white/10 rounded-tl-none shadow-sm"
                                }`}
                              >
                                <span className="text-[10px] font-bold block opacity-75 mb-1">
                                  {msg.autor === "usuario" ? leadSelecionado.nome : "IA Intervia"}
                                </span>
                                <p className="whitespace-pre-wrap leading-relaxed">{msg.texto}</p>
                              </div>
                              <span className="text-[9px] text-slate-400 dark:text-slate-500 mt-1 px-1">{msg.dataHora}</span>
                            </div>
                          ));
                        }

                        return <p className="text-xs text-slate-500 py-4 text-center">Nenhum histórico detalhado registrado.</p>;
                      })()}
                    </div>
                  </div>

                  {/* Formulário Comercial do Vendedor / Administrador */}
                  <form onSubmit={handleSalvarObservacoes} className="space-y-4 pt-4 border-t border-slate-200 dark:border-white/10">
                    <h4 className="text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-400 flex items-center gap-2">
                      <IconeDocumento className="w-4 h-4 text-slate-500 dark:text-slate-400" />
                      <span>Acompanhamento Comercial do Vendedor</span>
                    </h4>

                    {mensagemSucessoNotas && (
                      <div className="p-3 rounded-xl bg-emerald-50 dark:bg-emerald-500/20 border border-emerald-200 dark:border-emerald-500/30 text-emerald-800 dark:text-emerald-300 text-xs">
                        {mensagemSucessoNotas}
                      </div>
                    )}

                    <div>
                      <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                        Anotações Internas do Vendedor
                      </label>
                      <textarea
                        rows={3}
                        placeholder="Ex: Cliente tem interesse em tráfego pago para 2 contas de anúncio. Reunião agendada para sexta-feira às 14h."
                        value={observacoes}
                        onChange={(e) => setObservacoes(e.target.value)}
                        className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-[#070a13] border border-slate-200 dark:border-white/15 text-slate-900 dark:text-white text-xs placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:border-cyan-500"
                      />
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                          Valor Estimado / Fechado (R$)
                        </label>
                        <input
                          type="number"
                          step="0.01"
                          placeholder="Ex: 1200.00"
                          value={valorEstimado}
                          onChange={(e) => setValorEstimado(e.target.value)}
                          className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-[#070a13] border border-slate-200 dark:border-white/15 text-slate-900 dark:text-white text-xs placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:border-cyan-500"
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                          Data da Reunião Agendada
                        </label>
                        <input
                          type="datetime-local"
                          value={dataReuniao}
                          onChange={(e) => setDataReuniao(e.target.value)}
                          className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-[#070a13] border border-slate-200 dark:border-white/15 text-slate-900 dark:text-white text-xs focus:outline-none focus:border-cyan-500"
                        />
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <input
                        type="checkbox"
                        id="chkConvertido"
                        checked={convertido}
                        onChange={(e) => setConvertido(e.target.checked)}
                        className="w-4 h-4 rounded border-slate-300 dark:border-white/20 bg-white dark:bg-[#070a13] text-emerald-500 focus:ring-emerald-400"
                      />
                      <label htmlFor="chkConvertido" className="text-xs text-slate-700 dark:text-slate-300 font-semibold cursor-pointer">
                        Marcar como Convertido em Cliente Pagante
                      </label>
                    </div>

                    <div className="flex items-center justify-between pt-3 border-t border-slate-200 dark:border-white/10">
                      <button
                        type="button"
                        onClick={() => handleExcluirLead(leadSelecionado.id)}
                        className="text-xs text-rose-600 dark:text-rose-400 hover:underline"
                      >
                        Excluir Lead
                      </button>

                      <button
                        type="submit"
                        disabled={salvandoNotas}
                        className="btn-primario px-5 py-2.5 rounded-xl bg-gradient-to-r from-primary-600 to-indigo-600 hover:brightness-110 !text-white font-bold text-xs shadow-sm transition-all disabled:opacity-50"
                      >
                        {salvandoNotas ? "Salvando..." : "Salvar Acompanhamento Comercial"}
                      </button>
                    </div>
                  </form>
                </div>
              ) : null}
            </div>
          </div>
        )}
      </div>
    </AdminLayout>
  );
}
