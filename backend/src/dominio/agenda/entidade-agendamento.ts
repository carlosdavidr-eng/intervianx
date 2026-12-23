import crypto from "crypto";
import { IntervaloHorario } from "./intervalo-horario";

export type StatusAgendamento =
  | "CONFIRMADO"
  | "PENDENTE"
  | "REMARCADO"
  | "CANCELADO"
  | "CONCLUIDO";

export interface DadosAgendamentoPersistencia {
  id: number;
  codigoProtocolo: string;
  tokenSeguro: string;
  servicoId: number;
  servicoNomeSnapshot: string;
  duracaoMinutos: number;
  valorReferencia: unknown;
  clienteNome: string;
  clienteEmail: string;
  clienteTelefone: string;
  clienteEmpresa?: string | null;
  observacoes?: string | null;
  dataAgendamento: string;
  horaInicio: string;
  horaFim: string;
  inicioUtc: Date;
  fimUtc: Date;
  status: string;
  googleEventId?: string | null;
  googleCalendarId?: string | null;
  meetLink?: string | null;
  googleSyncStatus: string;
}

/**
 * Entidade de Domínio que encapsula invariantes de ciclo de vida e projeção pública segura.
 */
export class EntidadeAgendamento {
  private readonly props: DadosAgendamentoPersistencia;
  public readonly intervalo: IntervaloHorario;

  constructor(props: DadosAgendamentoPersistencia) {
    this.props = props;
    this.intervalo = new IntervaloHorario(
      props.inicioUtc,
      props.fimUtc,
      props.horaInicio,
      props.horaFim
    );
  }

  public get id(): number {
    return this.props.id;
  }

  public get codigoProtocolo(): string {
    return this.props.codigoProtocolo;
  }

  public get status(): string {
    return this.props.status;
  }

  public get googleEventId(): string | null | undefined {
    return this.props.googleEventId;
  }

  public get googleCalendarId(): string | null | undefined {
    return this.props.googleCalendarId;
  }

  public validarToken(tokenInformado: string): boolean {
    if (!tokenInformado || !this.props.tokenSeguro) return false;
    const a = Buffer.from(tokenInformado.trim());
    const b = Buffer.from(this.props.tokenSeguro.trim());
    if (a.length !== b.length) return false;
    return crypto.timingSafeEqual(a, b);
  }

  public podeAlterarPeloCliente(
    agoraUtc: Date,
    antecedenciaMinimaMinutos: number
  ): { permitido: boolean; motivo?: string } {
    if (this.props.status === "CANCELADO") {
      return { permitido: false, motivo: "Este agendamento já foi cancelado." };
    }
    if (this.props.status === "CONCLUIDO") {
      return { permitido: false, motivo: "Este atendimento já foi concluído." };
    }
    const minRestantes = (this.intervalo.inicioUtc.getTime() - agoraUtc.getTime()) / 60000;
    if (minRestantes < Math.max(15, antecedenciaMinimaMinutos)) {
      return {
        permitido: false,
        motivo: `Alterações pelo portal exigem antecedência mínima de ${antecedenciaMinimaMinutos} minutos. Fale conosco pelo WhatsApp para ajuste imediato.`,
      };
    }
    return { permitido: true };
  }

  public paraResumoPublico() {
    return {
      id: this.props.id,
      codigoProtocolo: this.props.codigoProtocolo,
      tokenSeguro: this.props.tokenSeguro,
      servicoId: this.props.servicoId,
      servicoNome: this.props.servicoNomeSnapshot,
      duracaoMinutos: this.props.duracaoMinutos,
      clienteNome: this.props.clienteNome,
      clienteEmail: this.props.clienteEmail,
      clienteTelefone: this.props.clienteTelefone,
      clienteEmpresa: this.props.clienteEmpresa ?? null,
      observacoes: this.props.observacoes ?? null,
      dataAgendamento: this.props.dataAgendamento,
      horaInicio: this.props.horaInicio,
      horaFim: this.props.horaFim,
      status: this.props.status,
      meetLink: this.props.meetLink ?? null,
      googleSyncStatus: this.props.googleSyncStatus,
    };
  }
}
