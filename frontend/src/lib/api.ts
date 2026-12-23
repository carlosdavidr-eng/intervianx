/**
 * Gerenciador de comunicação com a API RESTful (Intervia)
 * Suporta detecção dinâmica em Desenvolvimento, Homologação e Produção
 */

export function obterUrlApi(): string {
  // 0. Prioridade absoluta para detecção de domínio de Homologação ou Localhost no navegador
  if (typeof window !== "undefined") {
    const host = window.location.hostname;
    if (host.includes("homologacaointervia.online")) {
      return "https://api.homologacaointervia.online/api";
    }
    if (host.includes("homolog.intervia.net.br")) {
      return "https://api-homolog.intervia.net.br/api";
    }
    if (host === "localhost" || host === "127.0.0.1") {
      return "http://localhost:3333/api";
    }
  }

  // 1. Variável explícita de ambiente (Next.js client ou server)
  const envUrl = process.env.NEXT_PUBLIC_API_URL;
  if (envUrl && envUrl.trim() !== "") {
    const limpa = envUrl.trim().replace(/\/$/, "");
    if (limpa === "https://intervia.net.br/api" || limpa === "http://intervia.net.br/api" || limpa === "https://www.intervia.net.br/api") {
      return "https://api.intervia.net.br/api";
    }
    return limpa;
  }

  // 2. Detecção dinâmica no navegador (Client-Side)
  if (typeof window !== "undefined") {
    const host = window.location.hostname;
    const protocol = window.location.protocol;

    if (host.includes("homolog.intervia.net.br")) {
      return "https://api-homolog.intervia.net.br/api";
    }

    if (host.includes("intervia.net.br")) {
      return "https://api.intervia.net.br/api";
    }

    if (host === "localhost" || host === "127.0.0.1") {
      return "http://localhost:3333/api";
    }

    return `${protocol}//${host}/api`;
  }

  // 3. Fallback no servidor (Server-Side)
  const backendEnv = process.env.URL_BACKEND;
  if (backendEnv && backendEnv.trim() !== "") {
    let limpa = backendEnv.trim().replace(/\/$/, "");
    if (limpa === "https://intervia.net.br" || limpa === "http://intervia.net.br" || limpa === "https://www.intervia.net.br") {
      limpa = "https://api.intervia.net.br";
    }
    return limpa.endsWith("/api") ? limpa : `${limpa}/api`;
  }

  if (process.env.NODE_ENV === "production") {
    return "https://api.intervia.net.br/api";
  }

  return "http://localhost:3333/api";
}

/**
 * Normaliza e resolve a URL completa da API para chamadas em Server-Side Rendering (SSR)
 * @param caminho Endpoint relativo (ex: "/servicos/desenvolvimento-web" ou "artigos")
 */
export function obterUrlBackendSSR(caminho: string = ""): string {
  const base = obterUrlApi();
  const endpoint = caminho.startsWith("/") ? caminho : `/${caminho}`;
  return `${base}${endpoint}`;
}

export const URL_API = obterUrlApi();

interface RespostaErro {
  sucesso: false;
  erro?: { codigo?: string; mensagem?: string; detalhes?: { campo: string; mensagem: string }[] };
  mensagem?: string;
  dados?: undefined;
}

interface RespostaSucesso<T> {
  sucesso: true;
  dados: T;
  mensagem?: string;
  erro?: undefined;
}

export type RespostaApi<T> = RespostaSucesso<T> | RespostaErro;

export function obterToken(): string | null {
  if (typeof window === "undefined") return null;
  return localStorage.getItem("token");
}

export async function requisicaoApi<T>(
  caminho: string,
  opcoes: RequestInit = {}
): Promise<RespostaApi<T>> {
  const token = obterToken();
  const baseUrl = obterUrlApi();
  const endpoint = caminho.startsWith("/") ? caminho : `/${caminho}`;

  const cabecalhos: Record<string, string> = {
    ...(opcoes.body instanceof FormData ? {} : { "Content-Type": "application/json" }),
    ...(opcoes.headers as Record<string, string>),
  };

  if (token) cabecalhos.Authorization = `Bearer ${token}`;

  try {
    const resposta = await fetch(`${baseUrl}${endpoint}`, {
      credentials: "include",
      ...opcoes,
      headers: cabecalhos,
    });
    return (await resposta.json()) as RespostaApi<T>;
  } catch {
    return {
      sucesso: false,
      erro: { codigo: "SEM_CONEXAO", mensagem: "Erro ao conectar com o servidor." },
    };
  }
}

/**
 * ============================================================================
 * MÉTODOS DO CHAT DE INTELIGÊNCIA ARTIFICIAL FLUTUANTE & CRM DE LEADS
 * ============================================================================
 */

export interface DadosInicioChat {
  nome: string;
  whatsapp: string;
  empresa?: string;
}

export interface SessaoChatIniciada {
  protocolo: string;
  sessaoId: string;
  nome: string;
  whatsapp: string;
  empresa?: string | null;
  dataHoraInicio: string;
  mensagemBoasVindas: string;
}

export interface RespostaMensagemChat {
  resposta: string;
  dataHora: string;
}

export interface LeadChatAdminItem {
  id: number;
  protocolo: string;
  nome: string;
  whatsapp: string;
  empresa?: string | null;
  statusKanban: "INICIO_FUNIL" | "LEAD_QUENTE" | "LEAD_FRIO" | "REUNIAO_MARCADA" | "NEGOCIO_FECHADO" | "INATIVO";
  resumoInteresse?: string | null;
  historicoMensagensJson: string;
  historicoMensagens?: Array<{ autor: string; texto: string; dataHora: string }>;
  duracaoSegundos: number;
  motivoFinalizacao: string;
  origem: string;
  observacoesAdmin?: string | null;
  valorEstimado?: number | null;
  convertidoEmCliente: boolean;
  dataReuniao?: string | null;
  criadoEm: string;
  atualizadoEm: string;
}

export interface ResumoKanbanAdmin {
  totalGeral: number;
  contadores: Record<string, number>;
  taxaConversao: string;
}

// 1. Iniciar sessão com pré-cadastro obrigatório
export async function iniciarSessaoChatIA(dados: DadosInicioChat): Promise<RespostaApi<SessaoChatIniciada>> {
  return requisicaoApi<SessaoChatIniciada>("/chat/iniciar-sessao", {
    method: "POST",
    body: JSON.stringify(dados),
  });
}

// 2. Enviar mensagem para a IA
export async function enviarMensagemChatIA(dados: {
  mensagem: string;
  historico: Array<{ autor: string; texto: string; dataHora?: string }>;
  nome?: string;
  empresa?: string;
  protocolo?: string;
}): Promise<RespostaApi<RespostaMensagemChat>> {
  return requisicaoApi<RespostaMensagemChat>("/chat/mensagem", {
    method: "POST",
    body: JSON.stringify(dados),
  });
}

// 3. Finalizar sessão e persistir lead no MySQL e JSON
export async function finalizarSessaoChatIA(dados: {
  protocolo: string;
  sessaoId: string;
  nome: string;
  whatsapp: string;
  empresa?: string | null;
  historico: Array<{ autor: string; texto: string; dataHora?: string }>;
  duracaoSegundos: number;
  motivoFinalizacao: string;
}): Promise<RespostaApi<{ protocolo: string; resumoInteresse?: string; idBanco: number | null; arquivoJsonGerado: boolean; dataHora?: string }>> {
  return requisicaoApi<{ protocolo: string; resumoInteresse?: string; idBanco: number | null; arquivoJsonGerado: boolean; dataHora?: string }>("/chat/finalizar-sessao", {
    method: "POST",
    body: JSON.stringify(dados),
  });
}

// 4. Obter perguntas sugeridas
export async function obterSugestoesChatIA(): Promise<RespostaApi<Array<{ id: number; titulo: string; pergunta: string }>>> {
  return requisicaoApi<Array<{ id: number; titulo: string; pergunta: string }>>("/chat/sugestoes", {
    method: "GET",
  });
}

// 5. [ADMIN] Listar leads do CRM Kanban
export async function listarLeadsChatAdmin(filtros?: { status?: string; termo?: string }): Promise<RespostaApi<LeadChatAdminItem[]> & { metadados?: ResumoKanbanAdmin }> {
  const query = new URLSearchParams();
  if (filtros?.status) query.append("status", filtros.status);
  if (filtros?.termo) query.append("termo", filtros.termo);

  const endpoint = `/admin/leads-chat${query.toString() ? `?${query.toString()}` : ""}`;
  return requisicaoApi<LeadChatAdminItem[]>(endpoint, {
    method: "GET",
  }) as Promise<RespostaApi<LeadChatAdminItem[]> & { metadados?: ResumoKanbanAdmin }>;
}

// 6. [ADMIN] Buscar detalhes de um lead
export async function buscarLeadChatPorIdAdmin(id: number): Promise<RespostaApi<LeadChatAdminItem>> {
  return requisicaoApi<LeadChatAdminItem>(`/admin/leads-chat/${id}`, {
    method: "GET",
  });
}

// 7. [ADMIN] Atualizar status do Kanban (Drag & Drop)
export async function atualizarStatusLeadChatAdmin(id: number, novoStatus: string): Promise<RespostaApi<LeadChatAdminItem>> {
  return requisicaoApi<LeadChatAdminItem>(`/admin/leads-chat/${id}/status`, {
    method: "PATCH",
    body: JSON.stringify({ novoStatus }),
  });
}

// 8. [ADMIN] Atualizar observações e valor comercial
export async function atualizarObservacoesLeadChatAdmin(
  id: number,
  dados: { observacoesAdmin?: string; valorEstimado?: number | null; dataReuniao?: string | null; convertidoEmCliente?: boolean }
): Promise<RespostaApi<LeadChatAdminItem>> {
  return requisicaoApi<LeadChatAdminItem>(`/admin/leads-chat/${id}/observacoes`, {
    method: "PATCH",
    body: JSON.stringify(dados),
  });
}

// 9. [ADMIN] Excluir lead
export async function excluirLeadChatAdmin(id: number): Promise<RespostaApi<null>> {
  return requisicaoApi<null>(`/admin/leads-chat/${id}`, {
    method: "DELETE",
  });
}