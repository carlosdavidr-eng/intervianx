import { bancoDeDados } from "../../infraestrutura/banco-de-dados/conexao";
import { servicoEmail } from "../servico-email";

function toIsoDateBrasilia(dt: Date): string {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/Sao_Paulo",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(dt);
  const y = parts.find((p) => p.type === "year")?.value || "2026";
  const m = parts.find((p) => p.type === "month")?.value || "01";
  const d = parts.find((p) => p.type === "day")?.value || "01";
  return `${y}-${m}-${d}`;
}

/**
 * Motor automático de lembretes de reunião (24h e 1h antes) com link do Google Meet.
 * Usa LogAuditoriaAdmin (modulo: "AGENDA_LEMBRETE") para idempotência sem exigir alteração de DDL.
 */
export async function processarLembretesAgendamentos(): Promise<{
  verificados: number;
  enviados24h: number;
  enviados1h: number;
}> {
  const agora = new Date();
  const hojeIso = toIsoDateBrasilia(agora);
  const amanhaIso = toIsoDateBrasilia(new Date(agora.getTime() + 24 * 60 * 60 * 1000));
  const depoisAmanhaIso = toIsoDateBrasilia(new Date(agora.getTime() + 48 * 60 * 60 * 1000));

  const agendamentos = await bancoDeDados.agendamento.findMany({
    where: {
      status: { in: ["CONFIRMADO", "PENDENTE"] },
      dataAgendamento: {
        in: [hojeIso, amanhaIso, depoisAmanhaIso],
      },
    },
    include: {
      servico: { select: { nome: true } },
    },
    take: 80,
  });

  let enviados24h = 0;
  let enviados1h = 0;

  for (const ag of agendamentos) {
    if (!ag.clienteEmail) continue;

    const dataIso = String(ag.dataAgendamento || "").slice(0, 10);
    const horaInicio = String(ag.horaInicio || "09:00").slice(0, 5);
    const inicioReuniao = new Date(`${dataIso}T${horaInicio}:00-03:00`);
    if (Number.isNaN(inicioReuniao.getTime())) continue;

    const minutosRestantes = Math.round((inicioReuniao.getTime() - agora.getTime()) / 60000);
    if (minutosRestantes <= 10) continue;

    let tipoLembrete: "LEMBRETE_24H" | "LEMBRETE_1H" | null = null;
    if (minutosRestantes >= 30 && minutosRestantes <= 95) {
      tipoLembrete = "LEMBRETE_1H";
    } else if (minutosRestantes >= 1320 && minutosRestantes <= 1500) {
      tipoLembrete = "LEMBRETE_24H";
    }

    if (!tipoLembrete) continue;

    const jaEnviado = await bancoDeDados.logAuditoriaAdmin.findFirst({
      where: {
        modulo: "AGENDA_LEMBRETE",
        acao: tipoLembrete,
        recursoId: String(ag.id),
      },
      select: { id: true },
    });

    if (jaEnviado) continue;

    const nomeServico = (ag as unknown as { servico?: { nome?: string } }).servico?.nome || "Reunião Estratégica";
    const res = await servicoEmail.enviarEmailConfirmacaoAgendamento({
      clienteNome: ag.clienteNome,
      clienteEmail: ag.clienteEmail,
      servicoNome: `${tipoLembrete === "LEMBRETE_1H" ? "[Lembrete: em 1 hora] " : "[Lembrete: amanhã] "}${nomeServico}`,
      dataAgendamento: dataIso,
      horaInicio,
      horaFim: String(ag.horaFim || "").slice(0, 5) || horaInicio,
      codigoProtocolo: ag.codigoProtocolo,
      meetLink: ag.meetLink,
      tipo: "CONFIRMACAO",
    });

    if (res.clienteEnviado || res.adminEnviado) {
      await bancoDeDados.logAuditoriaAdmin
        .create({
          data: {
            modulo: "AGENDA_LEMBRETE",
            acao: tipoLembrete,
            recursoId: String(ag.id),
            descricao: `Lembrete automático ${tipoLembrete} enviado para ${res.destinatarios.join(", ")} (protocolo ${ag.codigoProtocolo}).`,
          },
        })
        .catch(() => {});

      if (tipoLembrete === "LEMBRETE_24H") enviados24h++;
      else enviados1h++;
    }
  }

  return {
    verificados: agendamentos.length,
    enviados24h,
    enviados1h,
  };
}
