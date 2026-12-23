import crypto from "crypto";
import { z } from "zod";
import { prisma } from "../../infraestrutura/banco-de-dados/conexao";
import { slaCalculatorService } from "./SlaCalculatorService";

export class ErroNegocioPosVenda extends Error {
  public readonly statusCode: number;
  constructor(mensagem: string, statusCode = 400) {
    super(mensagem);
    this.name = "ErroNegocioPosVenda";
    this.statusCode = statusCode;
  }
}

export const TIPOS_MANIFESTACAO = ["reclamacao", "duvida", "elogio", "sugestao"] as const;
export const STATUS_MANIFESTACAO = ["aberta", "em_analise", "respondida", "concluida"] as const;

export const CATEGORIAS_POS_VENDA = [
  "Sem conexão / Queda total",
  "Lentidão ou velocidade abaixo do contratado",
  "Instabilidade no Wi-Fi / Alcance do roteador",
  "Latência alta (Ping) / Jogos online",
  "Cobrança, fatura ou pagamento indevido",
  "Atraso ou problema na instalação / visita técnica",
  "Dúvidas sobre planos (Fibra Ultra, InterviaTV, HBO Max, Rádio/Rural)",
  "Qualidade do atendimento / Suporte técnico",
  "Cancelamento ou mudança de endereço",
  "Outros",
] as const;

const schemaCriarManifestacao = z.object({
  tipo: z.enum(TIPOS_MANIFESTACAO),
  categoria: z.string().trim().min(3, "Selecione o motivo/categoria.").max(120),
  categoriaOutro: z.string().trim().max(100).optional().nullable(),
  nomeCliente: z.string().trim().min(3, "Informe seu nome completo.").max(160),
  telefone: z.string().trim().min(8, "Informe um telefone ou WhatsApp válido.").max(30),
  email: z.string().trim().email("Informe um e-mail válido.").max(180),
  documento: z.string().trim().max(30).optional().nullable(),
  cidadeBairro: z.string().trim().min(3, "Informe sua cidade e bairro.").max(160),
  descricao: z.string().trim().min(10, "Descreva sua solicitação com pelo menos 10 caracteres.").max(5000),
  anexoPath: z.string().trim().max(500).optional().nullable(),
});

const schemaResponderManifestacao = z.object({
  status: z.enum(STATUS_MANIFESTACAO).optional(),
  respostaEquipe: z.string().trim().min(5, "Escreva uma resposta para o cliente.").max(8000),
  notasInternas: z.string().trim().max(4000).optional().nullable(),
  marcarNotificacaoEnviada: z.boolean().optional(),
});

const schemaFeriado = z.object({
  dataFeriado: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Data inválida (use YYYY-MM-DD)."),
  descricao: z.string().trim().min(3, "Informe a descrição do feriado.").max(160),
  tipo: z.enum(["nacional", "estadual", "municipal"]).default("nacional"),
  ativo: z.boolean().default(true),
});

export class PosVendaService {
  private validarCpfCnpjSePreenchido(doc?: string | null): string | null {
    if (!doc || !doc.trim()) return null;
    const limpo = doc.replace(/\D/g, "");
    if (limpo.length !== 11 && limpo.length !== 14) {
      throw new ErroNegocioPosVenda("CPF deve ter 11 dígitos ou CNPJ 14 dígitos.");
    }
    return limpo;
  }

  private async carregarFeriadosAtivosSet(): Promise<Set<string>> {
    const feriados = await prisma.posVendaFeriado.findMany({
      where: { ativo: true },
      select: { dataFeriado: true },
    });
    const set = new Set<string>();
    for (const f of feriados) {
      set.add(f.dataFeriado.toISOString().slice(0, 10));
    }
    return set;
  }

  private gerarProtocolo(): string {
    const ano = new Date().getFullYear();
    const codigo = crypto.randomInt(100000, 999999);
    return `IB-${ano}-${codigo}`;
  }

  private enriquecerManifestacao<
    T extends {
      prazoSlaEm: Date;
      respondidoEm: Date | null;
      status: string;
      createdAt: Date;
    }
  >(item: T) {
    const avaliacaoSla = slaCalculatorService.avaliarStatusSla(
      item.prazoSlaEm,
      item.respondidoEm,
      item.status
    );
    const tempoRespostaHoras =
      item.respondidoEm
        ? Number(((item.respondidoEm.getTime() - item.createdAt.getTime()) / (1000 * 60 * 60)).toFixed(2))
        : null;
    return {
      ...item,
      avaliacaoSla,
      tempoRespostaHoras,
    };
  }

  /**
   * Registra nova manifestação pública com protocolo único e cálculo automático de SLA 24h úteis (5×7 + feriados)
   */
  public async criarManifestacaoPublica(payload: unknown, ipOrigem: string) {
    const parsed = schemaCriarManifestacao.safeParse(payload);
    if (!parsed.success) {
      throw new ErroNegocioPosVenda(parsed.error.issues[0]?.message || "Dados inválidos.");
    }
    const d = parsed.data;
    const documentoLimpo = this.validarCpfCnpjSePreenchido(d.documento);
    const categoriaFinal =
      d.categoria === "Outros" && d.categoriaOutro
        ? `Outros: ${d.categoriaOutro}`
        : d.categoria;

    const feriados = await this.carregarFeriadosAtivosSet();
    const agora = new Date();
    const prazoSlaEm = slaCalculatorService.calcularPrazo24hUteis(agora, feriados);

    let protocolo = this.gerarProtocolo();
    const jaExiste = await prisma.posVendaManifestacao.findUnique({ where: { protocolo } });
    if (jaExiste) {
      protocolo = this.gerarProtocolo();
    }

    const criada = await prisma.posVendaManifestacao.create({
      data: {
        protocolo,
        tipo: d.tipo,
        categoria: categoriaFinal,
        nomeCliente: d.nomeCliente,
        telefone: d.telefone,
        email: d.email,
        documento: documentoLimpo,
        cidadeBairro: d.cidadeBairro,
        descricao: d.descricao,
        anexoPath: d.anexoPath || null,
        status: "aberta",
        prazoSlaEm,
        ipOrigem: ipOrigem.slice(0, 45),
      },
    });

    return this.enriquecerManifestacao(criada);
  }

  /**
   * Consulta pública de protocolo (retorna status, SLA e resposta oficial sem expor dados sensíveis)
   */
  public async consultarProtocoloPublico(protocoloRaw: string) {
    const protocolo = protocoloRaw.trim().toUpperCase();
    if (!/^IB-\d{4}-\d{6}$/.test(protocolo)) {
      throw new ErroNegocioPosVenda("Formato de protocolo inválido. Use o padrão IB-2026-000000.", 400);
    }

    const reg = await prisma.posVendaManifestacao.findUnique({
      where: { protocolo },
      select: {
        protocolo: true,
        tipo: true,
        categoria: true,
        status: true,
        respostaEquipe: true,
        respondidoEm: true,
        prazoSlaEm: true,
        slaCumprido: true,
        createdAt: true,
      },
    });

    if (!reg) {
      throw new ErroNegocioPosVenda("Protocolo não encontrado. Verifique o número informado.", 404);
    }

    return this.enriquecerManifestacao(reg);
  }

  /**
   * Dashboard analítico completo para /admin/pos-venda (KPIs + 4 gráficos Recharts)
   */
  public async obterDashboardAdmin(filtros: {
    dias?: number;
    tipo?: string;
    categoria?: string;
    status?: string;
  }) {
    const dias = Math.min(365, Math.max(7, Number(filtros.dias) || 30));
    const dataCorte = new Date(Date.now() - dias * 24 * 60 * 60 * 1000);

    const where: Record<string, unknown> = {
      createdAt: { gte: dataCorte },
    };
    if (filtros.tipo && filtros.tipo !== "todos") where.tipo = filtros.tipo;
    if (filtros.categoria && filtros.categoria !== "todas") where.categoria = { contains: filtros.categoria };
    if (filtros.status && filtros.status !== "todos") where.status = filtros.status;

    const registros = await prisma.posVendaManifestacao.findMany({
      where,
      orderBy: { createdAt: "desc" },
    });

    const enriquecidos = registros.map((r) => this.enriquecerManifestacao(r));

    const total = enriquecidos.length;
    const abertas = enriquecidos.filter((r) => r.status === "aberta").length;
    const emAnalise = enriquecidos.filter((r) => r.status === "em_analise").length;
    const resolvidas = enriquecidos.filter((r) => r.status === "respondida" || r.status === "concluida").length;

    const respondidasComSla = enriquecidos.filter((r) => r.respondidoEm !== null);
    const dentroSla = respondidasComSla.filter((r) => r.slaCumprido === true).length;
    const percentualSla =
      respondidasComSla.length > 0 ? Number(((dentroSla / respondidasComSla.length) * 100).toFixed(1)) : 100;

    const somaHorasResposta = respondidasComSla.reduce((acc, r) => acc + (r.tempoRespostaHoras || 0), 0);
    const tempoMedioRespostaHoras =
      respondidasComSla.length > 0 ? Number((somaHorasResposta / respondidasComSla.length).toFixed(1)) : 0;

    // 1. Distribuição por Tipo
    const mapaTipo: Record<string, { nome: string; chave: string; total: number }> = {
      reclamacao: { chave: "reclamacao", nome: "Reclamação", total: 0 },
      duvida: { chave: "duvida", nome: "Dúvida", total: 0 },
      elogio: { chave: "elogio", nome: "Elogio", total: 0 },
      sugestao: { chave: "sugestao", nome: "Sugestão", total: 0 },
    };
    for (const r of enriquecidos) {
      if (mapaTipo[r.tipo]) mapaTipo[r.tipo].total++;
    }

    // 2. Ranking das Principais Categorias / Motivos
    const mapaCat = new Map<string, number>();
    for (const r of enriquecidos) {
      const catBase = r.categoria.startsWith("Outros:") ? "Outros" : r.categoria;
      mapaCat.set(catBase, (mapaCat.get(catBase) || 0) + 1);
    }
    const rankingMotivos = Array.from(mapaCat.entries())
      .map(([motivo, quantidade]) => ({ motivo, quantidade }))
      .sort((a, b) => b.quantidade - a.quantidade)
      .slice(0, 8);

    // 3. Volume por Período (últimos N dias agrupados por data)
    const mapaDias = new Map<string, number>();
    const passos = Math.min(dias, 30);
    for (let i = passos - 1; i >= 0; i--) {
      const d = new Date(Date.now() - i * 24 * 60 * 60 * 1000);
      const chave = d.toISOString().slice(0, 10);
      mapaDias.set(chave, 0);
    }
    for (const r of enriquecidos) {
      const chave = r.createdAt.toISOString().slice(0, 10);
      if (mapaDias.has(chave)) {
        mapaDias.set(chave, (mapaDias.get(chave) || 0) + 1);
      }
    }
    const volumePeriodo = Array.from(mapaDias.entries()).map(([dataIso, quantidade]) => ({
      data: `${dataIso.slice(8, 10)}/${dataIso.slice(5, 7)}`,
      dataIso,
      quantidade,
    }));

    // 4. Desempenho de SLA (No Prazo vs Atenção vs Atrasado)
    let slaNoPrazo = 0;
    let slaAtencao = 0;
    let slaAtrasado = 0;
    for (const r of enriquecidos) {
      if (r.avaliacaoSla.statusPrazo === "cumprido" || r.avaliacaoSla.statusPrazo === "no_prazo") {
        slaNoPrazo++;
      } else if (r.avaliacaoSla.statusPrazo === "atencao") {
        slaAtencao++;
      } else {
        slaAtrasado++;
      }
    }

    return {
      kpis: {
        total,
        abertas,
        emAnalise,
        resolvidas,
        percentualSla,
        tempoMedioRespostaHoras,
        atrasadasAbertas: enriquecidos.filter((r) => r.avaliacaoSla.statusPrazo === "atrasado").length,
      },
      graficos: {
        porTipo: Object.values(mapaTipo),
        rankingMotivos,
        volumePeriodo,
        desempenhoSla: [
          { nome: "No Prazo / Cumprido", total: slaNoPrazo, cor: "#10B981" },
          { nome: "Atenção (<= 6h)", total: slaAtencao, cor: "#F59E0B" },
          { nome: "Atrasado", total: slaAtrasado, cor: "#E40521" },
        ],
      },
    };
  }

  /**
   * Listagem administrativa com busca e filtros
   */
  public async listarAdmin(filtros: {
    busca?: string;
    status?: string;
    tipo?: string;
    categoria?: string;
  }) {
    const where: Record<string, unknown> = {};
    if (filtros.status && filtros.status !== "todos") where.status = filtros.status;
    if (filtros.tipo && filtros.tipo !== "todos") where.tipo = filtros.tipo;
    if (filtros.categoria && filtros.categoria !== "todas") {
      where.categoria = { contains: filtros.categoria };
    }
    if (filtros.busca && filtros.busca.trim()) {
      const q = filtros.busca.trim();
      where.OR = [
        { protocolo: { contains: q } },
        { nomeCliente: { contains: q } },
        { email: { contains: q } },
        { telefone: { contains: q } },
        { cidadeBairro: { contains: q } },
      ];
    }

    const itens = await prisma.posVendaManifestacao.findMany({
      where,
      orderBy: [{ createdAt: "desc" }],
      take: 200,
    });

    return itens.map((i) => this.enriquecerManifestacao(i));
  }

  public async atualizarStatusAdmin(id: number, statusRaw: string) {
    if (!STATUS_MANIFESTACAO.includes(statusRaw as (typeof STATUS_MANIFESTACAO)[number])) {
      throw new ErroNegocioPosVenda("Status inválido.");
    }
    const atual = await prisma.posVendaManifestacao.findUnique({ where: { id } });
    if (!atual) throw new ErroNegocioPosVenda("Manifestação não encontrada.", 404);

    const atualizada = await prisma.posVendaManifestacao.update({
      where: { id },
      data: { status: statusRaw },
    });
    return this.enriquecerManifestacao(atualizada);
  }

  /**
   * Registra resposta oficial da equipe, calcula cumprimento do SLA e prepara disparo ao cliente
   */
  public async responderManifestacaoAdmin(
    id: number,
    payload: unknown,
    usuarioAdmin: { id?: number; nome?: string }
  ) {
    const parsed = schemaResponderManifestacao.safeParse(payload);
    if (!parsed.success) {
      throw new ErroNegocioPosVenda(parsed.error.issues[0]?.message || "Resposta inválida.");
    }

    const atual = await prisma.posVendaManifestacao.findUnique({ where: { id } });
    if (!atual) throw new ErroNegocioPosVenda("Manifestação não encontrada.", 404);

    const agora = new Date();
    const respondidoEm = atual.respondidoEm || agora;
    const slaCumprido = respondidoEm.getTime() <= atual.prazoSlaEm.getTime();
    const novoStatus = parsed.data.status || "respondida";

    const atualizada = await prisma.posVendaManifestacao.update({
      where: { id },
      data: {
        status: novoStatus,
        respostaEquipe: parsed.data.respostaEquipe,
        notasInternas: parsed.data.notasInternas ?? atual.notasInternas,
        respondidoPor: usuarioAdmin.id || atual.respondidoPor || null,
        respondidoPorNome: usuarioAdmin.nome || atual.respondidoPorNome || "Equipe Pós-Venda Intervia",
        respondidoEm,
        slaCumprido,
        notificacaoEnviada: parsed.data.marcarNotificacaoEnviada ?? true,
      },
    });

    return this.enriquecerManifestacao(atualizada);
  }

  public async excluirManifestacaoAdmin(id: number) {
    await prisma.posVendaManifestacao.delete({ where: { id } });
  }

  // ===== Gestão de Feriados SLA =====
  public async listarFeriados() {
    return prisma.posVendaFeriado.findMany({
      orderBy: { dataFeriado: "asc" },
    });
  }

  public async criarFeriado(payload: unknown) {
    const parsed = schemaFeriado.safeParse(payload);
    if (!parsed.success) {
      throw new ErroNegocioPosVenda(parsed.error.issues[0]?.message || "Dados do feriado inválidos.");
    }
    const dataDate = new Date(`${parsed.data.dataFeriado}T00:00:00.000Z`);
    return prisma.posVendaFeriado.upsert({
      where: { dataFeriado: dataDate },
      update: {
        descricao: parsed.data.descricao,
        tipo: parsed.data.tipo,
        ativo: parsed.data.ativo,
      },
      create: {
        dataFeriado: dataDate,
        descricao: parsed.data.descricao,
        tipo: parsed.data.tipo,
        ativo: parsed.data.ativo,
      },
    });
  }

  public async excluirFeriado(id: number) {
    await prisma.posVendaFeriado.delete({ where: { id } });
  }
}

export const posVendaService = new PosVendaService();
