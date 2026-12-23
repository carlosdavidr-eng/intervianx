"use client";

import {
  ClienteApiAgenda,
  clienteApiAgenda,
  ConfirmacaoAgendamento,
  DisponibilidadeDiaResponse,
  DisponibilidadeMesResponse,
  ServicoAgendavel,
} from "@/lib/agenda/ClienteApiAgenda";
import { SecurityGuard, securityGuard } from "../seguranca/SecurityGuard";
import { AnalyticsTracker, analyticsTracker } from "../analytics/AnalyticsTracker";

export interface NovoAgendamentoInput {
  servicoId: number;
  servicoSlug: string;
  duracaoMinutos: number;
  dataAgendamento: string;
  horaInicio: string;
  clienteNome: string;
  clienteEmail: string;
  clienteTelefone: string;
  clienteEmpresa?: string;
  observacoes?: string;
  modalidade: "meet" | "presencial";
  consentimentoLgpd: boolean;
  honeypot?: string;
}

/**
 * Orquestrador OO do funil de agendamento (segurança + API + evento schedule_meeting no GA4).
 */
export class MeetingScheduler {
  constructor(
    private readonly api: ClienteApiAgenda,
    private readonly security: SecurityGuard,
    private readonly analytics: AnalyticsTracker
  ) {}

  public listarServicos(): Promise<ServicoAgendavel[]> {
    return this.api.listarServicos();
  }

  public consultarMes(mesIso: string, servicoId?: number): Promise<DisponibilidadeMesResponse> {
    return this.api.consultarDisponibilidadeMes(mesIso, servicoId);
  }

  public consultarDia(dataIso: string, servicoId?: number): Promise<DisponibilidadeDiaResponse> {
    return this.api.consultarDisponibilidadeDia(dataIso, servicoId);
  }

  public async confirmarReuniao(
    dados: NovoAgendamentoInput,
    inicioFormMs: number
  ): Promise<ConfirmacaoAgendamento> {
    if (!this.security.verificarHoneypot(dados.honeypot)) {
      throw new Error("Requisição bloqueada pela proteção anti-spam.");
    }
    if (!this.security.validarTempoPreenchimento(inicioFormMs, 1500)) {
      throw new Error("Aguarde um instante antes de confirmar o agendamento.");
    }

    const prefixoModalidade =
      dados.modalidade === "presencial"
        ? "[Modalidade: Presencial — Barra do Garças / Região]"
        : "[Modalidade: Online — Google Meet]";

    const obsCombinada = [prefixoModalidade, this.security.sanitizarTexto(dados.observacoes || "", 1200)]
      .filter(Boolean)
      .join("\n");

    const confirmacao = await this.api.criarAgendamento({
      servicoId: dados.servicoId,
      dataAgendamento: dados.dataAgendamento,
      horaInicio: dados.horaInicio,
      clienteNome: this.security.sanitizarTexto(dados.clienteNome, 150),
      clienteEmail: this.security.sanitizarTexto(dados.clienteEmail, 180),
      clienteTelefone: this.security.sanitizarTexto(dados.clienteTelefone, 30),
      clienteEmpresa: this.security.sanitizarTexto(dados.clienteEmpresa || "", 150) || undefined,
      observacoes: obsCombinada,
      consentimentoLgpd: dados.consentimentoLgpd,
    });

    this.analytics.rastrearAgendamento(
      dados.servicoSlug,
      dados.modalidade,
      dados.duracaoMinutos,
      confirmacao.servicoNome,
      confirmacao.codigoProtocolo
    );

    return confirmacao;
  }
}

export const meetingScheduler = new MeetingScheduler(
  clienteApiAgenda,
  securityGuard,
  analyticsTracker
);
