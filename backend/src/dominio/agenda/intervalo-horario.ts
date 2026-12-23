/**
 * Value Object imutável que representa um intervalo de tempo de agendamento em UTC e horário local.
 */
export class IntervaloHorario {
  public readonly inicioUtc: Date;
  public readonly fimUtc: Date;
  public readonly horaInicio: string;
  public readonly horaFim: string;

  constructor(
    inicioUtc: Date,
    fimUtc: Date,
    horaInicio: string,
    horaFim: string
  ) {
    if (fimUtc.getTime() <= inicioUtc.getTime()) {
      throw new Error("A hora final do agendamento deve ser posterior à hora inicial.");
    }
    this.inicioUtc = inicioUtc;
    this.fimUtc = fimUtc;
    this.horaInicio = horaInicio;
    this.horaFim = horaFim;
  }

  public duracaoEmMinutos(): number {
    return Math.round((this.fimUtc.getTime() - this.inicioUtc.getTime()) / 60000);
  }

  public sobrepoe(outro: IntervaloHorario, bufferMinutos = 0): boolean {
    const bufferMs = Math.max(0, bufferMinutos) * 60000;
    const inicioComBuffer = this.inicioUtc.getTime() - bufferMs;
    const fimComBuffer = this.fimUtc.getTime() + bufferMs;
    return (
      inicioComBuffer < outro.fimUtc.getTime() &&
      fimComBuffer > outro.inicioUtc.getTime()
    );
  }

  public static minutosParaHora(totalMin: number): string {
    const h = Math.floor(totalMin / 60) % 24;
    const m = totalMin % 60;
    return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
  }

  public static horaParaMinutos(hora: string): number {
    const [h, m] = hora.split(":").map(Number);
    return (h || 0) * 60 + (m || 0);
  }

  public static obterOffsetFuso(fusoHorario: string): string {
    try {
      const partes = new Intl.DateTimeFormat("en-US", {
        timeZone: fusoHorario || "America/Sao_Paulo",
        timeZoneName: "shortOffset",
      }).formatToParts(new Date());
      const tz = partes.find((p) => p.type === "timeZoneName")?.value || "GMT-3";
      const match = tz.match(/GMT([+-])(\d{1,2})(?::?(\d{2}))?/);
      if (match) {
        const sinal = match[1];
        const hh = match[2].padStart(2, "0");
        const mm = (match[3] || "00").padStart(2, "0");
        return `${sinal}${hh}:${mm}`;
      }
    } catch {
      // Fallback para horário oficial de Brasília
    }
    return "-03:00";
  }

  public static criarEmFuso(
    dataIso: string,
    horaInicio: string,
    duracaoMinutos: number,
    fusoHorario = "America/Sao_Paulo"
  ): IntervaloHorario {
    const inicioMin = IntervaloHorario.horaParaMinutos(horaInicio);
    const fimMin = inicioMin + Math.max(15, duracaoMinutos);
    const horaFim = IntervaloHorario.minutosParaHora(fimMin);
    const offset = IntervaloHorario.obterOffsetFuso(fusoHorario);

    const inicioUtc = new Date(`${dataIso}T${horaInicio}:00${offset}`);
    const fimUtc = new Date(`${dataIso}T${horaFim}:00${offset}`);

    return new IntervaloHorario(inicioUtc, fimUtc, horaInicio, horaFim);
  }
}
