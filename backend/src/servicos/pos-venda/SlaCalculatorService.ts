/**
 * SlaCalculatorService — Cálculo oficial de SLA de 24 horas úteis (Escala 5×7 + Feriados)
 * Fuso operacional fixo: America/Sao_Paulo (UTC-3).
 * - Dias úteis: segunda (1) a sexta (5), excluindo sábados (6), domingos (0) e feriados ativos.
 * - Entrada em dia útil: soma 24h úteis pulando fins de semana e feriados (ex.: Sex 14:30 -> Seg 14:30).
 * - Entrada em fim de semana ou feriado: inicia contagem às 08:00 BRT do próximo dia útil,
 *   com vencimento após 24h úteis no próximo dia útil correspondente (ex.: Sáb 10:00 -> Ter 08:00 BRT).
 */

export type StatusPrazoSla =
  | "no_prazo"
  | "atencao"
  | "atrasado"
  | "cumprido"
  | "atrasado_respondido";

export interface AvaliacaoSla {
  statusPrazo: StatusPrazoSla;
  rotulo: string;
  horasRestantes: number;
  atrasado: boolean;
}

const OFFSET_BRT_MS = -3 * 60 * 60 * 1000; // UTC-3 fixo (Brasil sem horário de verão)

export class SlaCalculatorService {
  /**
   * Converte um Date UTC para componentes virtuais em BRT (UTC-3)
   */
  private paraBrt(dataUtc: Date): Date {
    return new Date(dataUtc.getTime() + OFFSET_BRT_MS);
  }

  /**
   * Converte componentes virtuais em BRT de volta para Date UTC real
   */
  private deBrtParaUtc(dataBrt: Date): Date {
    return new Date(dataBrt.getTime() - OFFSET_BRT_MS);
  }

  /**
   * Formata chave YYYY-MM-DD a partir de uma data virtual BRT
   */
  public formatarChaveDataBrt(dataBrt: Date): string {
    const ano = dataBrt.getUTCFullYear();
    const mes = String(dataBrt.getUTCMonth() + 1).padStart(2, "0");
    const dia = String(dataBrt.getUTCDate()).padStart(2, "0");
    return `${ano}-${mes}-${dia}`;
  }

  /**
   * Verifica se uma data virtual BRT é dia útil (segunda a sexta e não feriado)
   */
  public isDiaUtil(dataBrt: Date, feriadosIso: Set<string>): boolean {
    const dow = dataBrt.getUTCDay(); // 0=Dom, 6=Sáb
    if (dow === 0 || dow === 6) return false;
    const chave = this.formatarChaveDataBrt(dataBrt);
    return !feriadosIso.has(chave);
  }

  /**
   * Avança para o próximo dia útil mantendo hora/minuto/segundo (ou definindo 08:00 se resetarHora=true)
   */
  private avancarParaProximoDiaUtil(dataBrt: Date, feriadosIso: Set<string>, resetarHora: boolean): Date {
    const cursor = new Date(dataBrt.getTime());
    let guarda = 0;
    do {
      cursor.setUTCDate(cursor.getUTCDate() + 1);
      guarda++;
    } while (!this.isDiaUtil(cursor, feriadosIso) && guarda < 60);

    if (resetarHora) {
      cursor.setUTCHours(8, 0, 0, 0);
    }
    return cursor;
  }

  /**
   * Calcula a data/hora limite do SLA (24 horas úteis em escala 5×7 + feriados)
   */
  public calcularPrazo24hUteis(dataEntradaUtc: Date, feriadosIso: Set<string>): Date {
    const entradaBrt = this.paraBrt(dataEntradaUtc);

    // Se entrou em fim de semana ou feriado, contagem começa às 08:00 do próximo dia útil
    // e soma 24h úteis -> vence às 08:00 do dia útil seguinte ao início da contagem
    if (!this.isDiaUtil(entradaBrt, feriadosIso)) {
      const inicioContagemBrt = this.avancarParaProximoDiaUtil(entradaBrt, feriadosIso, true);
      const vencimentoBrt = this.avancarParaProximoDiaUtil(inicioContagemBrt, feriadosIso, false);
      return this.deBrtParaUtc(vencimentoBrt);
    }

    // Se entrou em dia útil: soma 1 dia útil completo (24h úteis), pulando fins de semana e feriados
    const vencimentoBrt = this.avancarParaProximoDiaUtil(entradaBrt, feriadosIso, false);
    return this.deBrtParaUtc(vencimentoBrt);
  }

  /**
   * Avalia o status atual do SLA de uma manifestação
   */
  public avaliarStatusSla(
    prazoSlaEm: Date,
    respondidoEm: Date | null,
    status: string,
    agora: Date = new Date()
  ): AvaliacaoSla {
    const finalizada = status === "respondida" || status === "concluida" || Boolean(respondidoEm);

    if (finalizada && respondidoEm) {
      const dentro = respondidoEm.getTime() <= prazoSlaEm.getTime();
      return {
        statusPrazo: dentro ? "cumprido" : "atrasado_respondido",
        rotulo: dentro ? "SLA Cumprido" : "Respondida Fora do SLA",
        horasRestantes: 0,
        atrasado: !dentro,
      };
    }

    const diffMs = prazoSlaEm.getTime() - agora.getTime();
    const horasRestantes = Number((diffMs / (1000 * 60 * 60)).toFixed(1));

    if (diffMs < 0) {
      return {
        statusPrazo: "atrasado",
        rotulo: "Atrasado",
        horasRestantes,
        atrasado: true,
      };
    }

    if (horasRestantes <= 6) {
      return {
        statusPrazo: "atencao",
        rotulo: "Atenção (Vence em breve)",
        horasRestantes,
        atrasado: false,
      };
    }

    return {
      statusPrazo: "no_prazo",
      rotulo: "No Prazo",
      horasRestantes,
      atrasado: false,
    };
  }
}

export const slaCalculatorService = new SlaCalculatorService();
