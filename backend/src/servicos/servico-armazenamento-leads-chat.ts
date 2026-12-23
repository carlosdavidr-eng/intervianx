import fs from "fs";
import path from "path";

export interface DadosMensagemHistorico {
  autor: "usuario" | "ia" | "sistema";
  texto: string;
  dataHora: string;
}

export interface PayloadLeadChatArquivo {
  protocolo: string;
  dataHoraServidor: string;
  fusoHorario: string;
  lead: {
    nome: string;
    whatsapp: string;
    empresa?: string | null;
    origem: string;
  };
  sessao: {
    sessaoId: string;
    duracaoSegundos: number;
    motivoFinalizacao: string;
    totalMensagens: number;
    ipAnonimizado?: string | null;
    userAgent?: string | null;
  };
  historicoConversa: DadosMensagemHistorico[];
}

export class ServicoArmazenamentoLeadsChat {
  private static readonly DIRETORIO_LEADS = path.resolve(
    __dirname,
    "../../armazenamento/leads-chat"
  );

  /**
   * Garante que o diretório de armazenamento de leads em JSON exista no backend
   */
  private static garantirDiretorio(): void {
    if (!fs.existsSync(this.DIRETORIO_LEADS)) {
      fs.mkdirSync(this.DIRETORIO_LEADS, { recursive: true });
    }
  }

  /**
   * Obtém a data e hora atual no fuso horário oficial de Brasília (America/Sao_Paulo)
   */
  public static obterDataHoraBrasilia(): { dataFormatada: string; dataIso: string; timestampArquivo: string } {
    const agora = new Date();
    const dataFormatada = agora.toLocaleString("pt-BR", {
      timeZone: "America/Sao_Paulo",
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
    });

    const ano = agora.toLocaleString("pt-BR", { timeZone: "America/Sao_Paulo", year: "numeric" });
    const mes = agora.toLocaleString("pt-BR", { timeZone: "America/Sao_Paulo", month: "2-digit" });
    const dia = agora.toLocaleString("pt-BR", { timeZone: "America/Sao_Paulo", day: "2-digit" });
    const hora = agora.toLocaleString("pt-BR", { timeZone: "America/Sao_Paulo", hour: "2-digit", hour12: false }).padStart(2, "0");
    const minuto = agora.toLocaleString("pt-BR", { timeZone: "America/Sao_Paulo", minute: "2-digit" }).padStart(2, "0");
    const segundo = agora.toLocaleString("pt-BR", { timeZone: "America/Sao_Paulo", second: "2-digit" }).padStart(2, "0");

    const timestampArquivo = `${ano}-${mes}-${dia}_${hora}-${minuto}-${segundo}`;

    return {
      dataFormatada,
      dataIso: agora.toISOString(),
      timestampArquivo,
    };
  }

  /**
   * Salva a conversa e os dados do lead em um arquivo JSON individual
   */
  public static async salvarLeadEmArquivoJson(dados: PayloadLeadChatArquivo): Promise<string> {
    try {
      this.garantirDiretorio();

      const { timestampArquivo } = this.obterDataHoraBrasilia();
      const protocoloLimpo = dados.protocolo.replace(/[^a-zA-Z0-9_-]/g, "");
      const nomeArquivo = `lead_${timestampArquivo}_${protocoloLimpo}.json`;
      const caminhoCompleto = path.join(this.DIRETORIO_LEADS, nomeArquivo);

      const conteudoJson = JSON.stringify(dados, null, 2);
      await fs.promises.writeFile(caminhoCompleto, conteudoJson, "utf-8");

      return caminhoCompleto;
    } catch (erro: any) {
      console.error("[ServicoArmazenamentoLeadsChat] Erro ao salvar arquivo JSON do lead:", erro);
      throw erro;
    }
  }

  /**
   * Lista os arquivos JSON de leads salvos
   */
  public static async listarArquivosLeads(): Promise<string[]> {
    try {
      this.garantirDiretorio();
      const arquivos = await fs.promises.readdir(this.DIRETORIO_LEADS);
      return arquivos.filter((arq) => arq.endsWith(".json")).sort().reverse();
    } catch {
      return [];
    }
  }
}
