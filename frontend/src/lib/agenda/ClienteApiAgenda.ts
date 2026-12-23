import { obterUrlApi } from "@/lib/api";

export interface PerguntaBriefing {
  chave: string;
  pergunta: string;
  opcoes: string[];
}

export interface ServicoAgendavel {
  id: number;
  nome: string;
  slug: string;
  titulo: string;
  descricaoCurta?: string | null;
  icone?: string | null;
  duracaoMinutos: number;
  precoReferencia?: string | number | null;
  tipoReuniao?: string;
  faixaInvestimentoTexto?: string;
  entregaveisReuniao?: string[];
  perguntasBriefing?: PerguntaBriefing[];
  categoriaBadge?: string;
  destaqueConversao?: string;
}

export interface SlotHorario {
  hora: string;
  horaFim: string;
  disponivel: boolean;
  motivoIndisponivel?: string;
}

export interface DisponibilidadeDia {
  data: string;
  disponivel: boolean;
  motivo?: string;
}

export interface DisponibilidadeMesResponse {
  mes: string;
  fusoHorario: string;
  dias: DisponibilidadeDia[];
}

export interface DisponibilidadeDiaResponse {
  data: string;
  slots: SlotHorario[];
  mensagem?: string;
  googleSincronizado?: boolean;
  fusoHorario?: string;
}

export interface ConfirmacaoAgendamento {
  id: number;
  codigoProtocolo: string;
  tokenSeguro?: string;
  servicoNome: string;
  duracaoMinutos: number;
  dataAgendamento: string;
  horaInicio: string;
  horaFim: string;
  status: string;
  meetLink?: string | null;
  googleSyncStatus: string;
}

export interface ResumoProtocolo extends ConfirmacaoAgendamento {
  clienteNome: string;
  clienteEmail: string;
  clienteTelefone: string;
  clienteEmpresa?: string | null;
  observacoes?: string | null;
  servicoId: number;
  podeAlterar: boolean;
  motivoBloqueioAlteracao?: string | null;
  fusoHorario: string;
}

/**
 * Cliente Orientado a Objetos para comunicação com a API pública de Agendamento.
 */
export class ClienteApiAgenda {
  private readonly baseUrl: string;

  constructor(baseUrl?: string) {
    this.baseUrl = (baseUrl || obterUrlApi()).replace(/\/$/, "");
  }

  public async listarServicos(): Promise<ServicoAgendavel[]> {
    const res = await fetch(`${this.baseUrl}/agendamentos/servicos`, {
      cache: "no-store",
    });
    const json = await res.json();
    if (!res.ok || !json.sucesso || !Array.isArray(json.dados)) {
      throw new Error(json?.erro?.mensagem || "Não foi possível carregar os serviços.");
    }
    return json.dados;
  }

  public async consultarDisponibilidadeMes(
    mesIso: string,
    servicoId?: number
  ): Promise<DisponibilidadeMesResponse> {
    const qs = new URLSearchParams({ mes: mesIso });
    if (servicoId) qs.set("servicoId", String(servicoId));
    const res = await fetch(`${this.baseUrl}/agendamentos/disponibilidade/mes?${qs.toString()}`, {
      cache: "no-store",
    });
    const json = await res.json();
    if (!res.ok || !json.sucesso) {
      throw new Error(json?.erro?.mensagem || "Erro ao consultar calendário do mês.");
    }
    return json.dados;
  }

  public async consultarDisponibilidadeDia(
    dataIso: string,
    servicoId?: number
  ): Promise<DisponibilidadeDiaResponse> {
    const qs = new URLSearchParams({ data: dataIso });
    if (servicoId) qs.set("servicoId", String(servicoId));
    const res = await fetch(`${this.baseUrl}/agendamentos/disponibilidade?${qs.toString()}`, {
      cache: "no-store",
    });
    const json = await res.json();
    if (!res.ok || !json.sucesso) {
      throw new Error(json?.erro?.mensagem || "Erro ao consultar horários.");
    }
    return json.dados;
  }

  public async criarAgendamento(payload: {
    servicoId: number;
    dataAgendamento: string;
    horaInicio: string;
    clienteNome: string;
    clienteEmail: string;
    clienteTelefone: string;
    clienteEmpresa?: string;
    observacoes?: string;
    consentimentoLgpd: boolean;
  }): Promise<ConfirmacaoAgendamento> {
    const res = await fetch(`${this.baseUrl}/agendamentos`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const json = await res.json();
    if (!res.ok || !json.sucesso) {
      throw new Error(json?.erro?.mensagem || "Não foi possível concluir o agendamento.");
    }
    return json.dados;
  }

  public async consultarProtocolo(
    codigo: string,
    token: string
  ): Promise<ResumoProtocolo> {
    const qs = new URLSearchParams({ token });
    const res = await fetch(
      `${this.baseUrl}/agendamentos/protocolo/${encodeURIComponent(codigo)}?${qs.toString()}`,
      { cache: "no-store" }
    );
    const json = await res.json();
    if (!res.ok || !json.sucesso) {
      throw new Error(json?.erro?.mensagem || "Agendamento não encontrado.");
    }
    return json.dados;
  }

  public async remarcarProtocolo(
    codigo: string,
    token: string,
    dataAgendamento: string,
    horaInicio: string
  ): Promise<ConfirmacaoAgendamento> {
    const res = await fetch(
      `${this.baseUrl}/agendamentos/protocolo/${encodeURIComponent(codigo)}/remarcar`,
      {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token, dataAgendamento, horaInicio }),
      }
    );
    const json = await res.json();
    if (!res.ok || !json.sucesso) {
      throw new Error(json?.erro?.mensagem || "Não foi possível remarcar.");
    }
    return json.dados;
  }

  public async cancelarProtocolo(
    codigo: string,
    token: string,
    motivo?: string
  ): Promise<ConfirmacaoAgendamento> {
    const res = await fetch(
      `${this.baseUrl}/agendamentos/protocolo/${encodeURIComponent(codigo)}/cancelar`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token, motivo }),
      }
    );
    const json = await res.json();
    if (!res.ok || !json.sucesso) {
      throw new Error(json?.erro?.mensagem || "Não foi possível cancelar.");
    }
    return json.dados;
  }
}

export const clienteApiAgenda = new ClienteApiAgenda();
