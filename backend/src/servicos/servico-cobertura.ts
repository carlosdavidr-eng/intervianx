import crypto from "crypto";
import { bancoDeDados } from "../infraestrutura/banco-de-dados/conexao";

export type StatusViabilidade = "disponivel" | "em_expansao" | "sob_consulta_b2b";

export interface ResultadoViabilidadeCep {
  cep: string;
  cepFormatado: string;
  disponivel: boolean;
  statusViabilidade: StatusViabilidade;
  cidade: string;
  uf: string;
  bairro: string;
  velocidadeMaximaMbps: number;
  tecnologia: string;
  observacoes: string | null;
  mensagem: string;
}

export class ServicoCobertura {
  public normalizarCep(cep: string): string {
    return String(cep || "").replace(/\D/g, "").slice(0, 8);
  }

  public formatarCep(cepLimpo: string): string {
    if (cepLimpo.length !== 8) return cepLimpo;
    return `${cepLimpo.slice(0, 5)}-${cepLimpo.slice(5)}`;
  }

  public async verificarViabilidade(cepBruto: string): Promise<ResultadoViabilidadeCep> {
    const cep = this.normalizarCep(cepBruto);
    if (cep.length !== 8) {
      throw new Error("CEP_INVALIDO");
    }

    const area = await bancoDeDados.areaCobertura.findFirst({
      where: {
        ativo: true,
        cepInicio: { lte: cep },
        cepFim: { gte: cep },
      },
      orderBy: [{ statusViabilidade: "asc" }, { velocidadeMaximaMbps: "desc" }],
    });

    if (area) {
      const status = (area.statusViabilidade as StatusViabilidade) || "disponivel";
      const mensagens: Record<StatusViabilidade, string> = {
        disponivel: `Ótima notícia! A Fibra Óptica Intervia está disponível no bairro ${area.bairro} (${area.cidade} - ${area.uf}) com até ${area.velocidadeMaximaMbps} Mega.`,
        em_expansao: `Nossa rede FTTH está em expansão para ${area.bairro} (${area.cidade} - ${area.uf}). Cadastre seu interesse para ter prioridade na ativação.`,
        sob_consulta_b2b: `Região ${area.bairro} (${area.cidade} - ${area.uf}) atendida sob viabilidade técnica para Link Dedicado e Planos Empresariais.`,
      };

      return {
        cep,
        cepFormatado: this.formatarCep(cep),
        disponivel: status === "disponivel",
        statusViabilidade: status,
        cidade: area.cidade,
        uf: area.uf,
        bairro: area.bairro,
        velocidadeMaximaMbps: area.velocidadeMaximaMbps,
        tecnologia: area.tecnologia,
        observacoes: area.observacoes,
        mensagem: mensagens[status] || mensagens.disponivel,
      };
    }

    return {
      cep,
      cepFormatado: this.formatarCep(cep),
      disponivel: false,
      statusViabilidade: "em_expansao",
      cidade: "Barra do Garças",
      uf: "MT",
      bairro: "Região em análise de expansão",
      velocidadeMaximaMbps: 0,
      tecnologia: "FTTH",
      observacoes: null,
      mensagem:
        "Ainda não identificamos rede ativa para este CEP. Deixe seu contato para avisarmos assim que a fibra Intervia chegar ao seu endereço.",
    };
  }

  public async listarBairrosAtendidos() {
    return bancoDeDados.areaCobertura.findMany({
      where: { ativo: true },
      orderBy: [{ cidade: "asc" }, { bairro: "asc" }],
    });
  }

  public async registrarInteresseExpansao(dados: {
    nome: string;
    whatsapp: string;
    email?: string;
    cep: string;
    bairro?: string;
    cidade?: string;
    tipoCliente?: string;
  }) {
    const cepLimpo = this.normalizarCep(dados.cep);
    const protocolo = `COB-${Date.now().toString(36).toUpperCase()}-${crypto.randomBytes(2).toString("hex").toUpperCase()}`;

    const lead = await bancoDeDados.leadChat.create({
      data: {
        protocolo,
        nome: dados.nome.trim().slice(0, 150),
        whatsapp: dados.whatsapp.trim().slice(0, 30),
        empresa: dados.tipoCliente === "PJ" ? "Interesse Corporativo B2B" : null,
        resumoInteresse: `Expansão Fibra (${dados.tipoCliente === "PJ" ? "B2B" : "B2C"}) — CEP ${this.formatarCep(cepLimpo)}, Bairro: ${dados.bairro || "Não informado"} (${dados.cidade || "Barra do Garças - MT"})${dados.email ? ` · E-mail: ${dados.email}` : ""}.`,
        historicoMensagensJson: JSON.stringify([
          {
            autor: "sistema",
            mensagem: `Solicitação de aviso de cobertura para CEP ${this.formatarCep(cepLimpo)}.`,
            data: new Date().toISOString(),
          },
        ]),
        statusKanban: "INICIO_FUNIL",
        motivoFinalizacao: "COBERTURA_CEP",
        origem: "COBERTURA_CEP",
      },
    });

    return { protocolo, leadId: lead.id };
  }

  public async obterStatusRede() {
    const totalAreasAtivas = await bancoDeDados.areaCobertura.count({
      where: { ativo: true, statusViabilidade: "disponivel" },
    });

    return {
      operacional: true,
      statusGeral: "OPERACIONAL",
      backbone: "OPERACIONAL",
      dns: "OPERACIONAL",
      centralAssinante: "OPERACIONAL",
      areasAtivas: totalAreasAtivas,
      avisosManutencao: [],
      atualizadoEm: new Date().toISOString(),
    };
  }

  public async listarAdmin() {
    return bancoDeDados.areaCobertura.findMany({
      orderBy: [{ ativo: "desc" }, { cidade: "asc" }, { bairro: "asc" }],
    });
  }

  public async criar(dados: {
    cidade: string;
    uf: string;
    bairro: string;
    cepInicio: string;
    cepFim: string;
    statusViabilidade?: string;
    velocidadeMaximaMbps?: number;
    tecnologia?: string;
    observacoes?: string | null;
    ativo?: boolean;
  }) {
    return bancoDeDados.areaCobertura.create({
      data: {
        cidade: dados.cidade.trim(),
        uf: dados.uf.trim().toUpperCase().slice(0, 2),
        bairro: dados.bairro.trim(),
        cepInicio: this.normalizarCep(dados.cepInicio),
        cepFim: this.normalizarCep(dados.cepFim),
        statusViabilidade: dados.statusViabilidade || "disponivel",
        velocidadeMaximaMbps: Number(dados.velocidadeMaximaMbps) || 1000,
        tecnologia: dados.tecnologia || "FTTH",
        observacoes: dados.observacoes || null,
        ativo: dados.ativo ?? true,
      },
    });
  }

  public async atualizar(
    id: number,
    dados: Partial<{
      cidade: string;
      uf: string;
      bairro: string;
      cepInicio: string;
      cepFim: string;
      statusViabilidade: string;
      velocidadeMaximaMbps: number;
      tecnologia: string;
      observacoes: string | null;
      ativo: boolean;
    }>
  ) {
    return bancoDeDados.areaCobertura.update({
      where: { id },
      data: {
        ...(dados.cidade !== undefined ? { cidade: dados.cidade.trim() } : {}),
        ...(dados.uf !== undefined ? { uf: dados.uf.trim().toUpperCase().slice(0, 2) } : {}),
        ...(dados.bairro !== undefined ? { bairro: dados.bairro.trim() } : {}),
        ...(dados.cepInicio !== undefined ? { cepInicio: this.normalizarCep(dados.cepInicio) } : {}),
        ...(dados.cepFim !== undefined ? { cepFim: this.normalizarCep(dados.cepFim) } : {}),
        ...(dados.statusViabilidade !== undefined ? { statusViabilidade: dados.statusViabilidade } : {}),
        ...(dados.velocidadeMaximaMbps !== undefined ? { velocidadeMaximaMbps: Number(dados.velocidadeMaximaMbps) } : {}),
        ...(dados.tecnologia !== undefined ? { tecnologia: dados.tecnologia } : {}),
        ...(dados.observacoes !== undefined ? { observacoes: dados.observacoes } : {}),
        ...(dados.ativo !== undefined ? { ativo: dados.ativo } : {}),
      },
    });
  }

  public async excluir(id: number) {
    return bancoDeDados.areaCobertura.delete({ where: { id } });
  }
}

export const servicoCobertura = new ServicoCobertura();
