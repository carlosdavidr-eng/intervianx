import { Request, Response } from "express";
import { bancoDeDados } from "../infraestrutura/banco-de-dados/conexao";
import { anonimizarIp } from "../utilitarios/lgpd";
import { formatarDataBrasil, formatarDataHoraBrasil } from "../utilitarios/data-hora";

/**
 * Converte data string brasileira "DD/MM/YYYY" para Date
 */
function converterDataBrasilParaDate(dataBr: string, finalDoDia: boolean = false): Date {
  const partes = dataBr.split("/");
  if (partes.length === 3) {
    const dia = parseInt(partes[0], 10);
    const mes = parseInt(partes[1], 10) - 1;
    const ano = parseInt(partes[2], 10);
    if (!isNaN(dia) && !isNaN(mes) && !isNaN(ano)) {
      if (finalDoDia) {
        return new Date(ano, mes, dia, 23, 59, 59, 999);
      }
      return new Date(ano, mes, dia, 0, 0, 0, 0);
    }
  }
  return finalDoDia ? new Date() : new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
}

let cacheServicos: { dados: any[]; timestamp: number } | null = null;
const CACHE_TTL_MS = 60 * 1000; // 60 segundos de cache ultra-rápido

export function invalidarCacheServicos(): void {
  cacheServicos = null;
}

export class ControladorServicos {
  /**
   * [PUBLIC] Lista serviços ativos ordenados por destaque e ordemExibicao
   */
  async listar(_req: Request, res: Response): Promise<void> {
    // 1. Resposta instantânea de memória cache (<1ms)
    if (cacheServicos && Date.now() - cacheServicos.timestamp < CACHE_TTL_MS) {
      res.setHeader("X-Cache", "HIT");
      res.json({
        sucesso: true,
        dados: cacheServicos.dados,
      });
      return;
    }

    try {
      let servicos = await bancoDeDados.servicoPrestado.findMany({
        where: { ativo: true },
        orderBy: [{ destaque: "desc" }, { ordemExibicao: "asc" }],
      });

      // Se a tabela estiver vazia, tenta auto-popular com os 8 serviços oficiais
      if (servicos.length === 0) {
        try {
          const servicosOficiais = [
            {
              slug: "criacao-aplicativos-web",
              titulo: "Criação de Aplicativos Web (Web Apps Modernos)",
              subtitulo: "Plataformas Web Ultrarrápidas, Escaláveis e Preparadas para Milhões de Acessos",
              resumoComercial: "Transformamos fluxos complexos de negócios em aplicações web modernas (SPAs/PWAs) de alta disponibilidade.",
              categoria: "DESENVOLVIMENTO",
              iconeBadge: "Globe",
              stackTagsJson: JSON.stringify(["Next.js", "React 18", "Node.js", "TypeScript", "Tailwind CSS", "Clean Architecture", "Prisma/MySQL"]),
              ordemExibicao: 1,
              destaque: true,
              ativo: true,
              metaTitulo: "Criação de Aplicativos Web - Intervia",
              metaDescricao: "Desenvolvimento de web apps modernos e escaláveis.",
              descricaoRicaHtml: "<h2>Engenharia de Software Web com Padrão 2026</h2><p>Desenvolvimento com Clean Architecture, SOLID e máxima performance.</p>",
            },
            {
              slug: "aplicativos-mobile-enterprise",
              titulo: "Aplicativos Mobile & Enterprise",
              subtitulo: "Sistemas Móveis e Corporativos de Missão Crítica com Resiliência Militar",
              resumoComercial: "Aplicativos nativos e multiplataforma de alta fidelidade visual com sincronização offline-first.",
              categoria: "MOBILE_ENTERPRISE",
              iconeBadge: "Smartphone",
              stackTagsJson: JSON.stringify(["React Native", "Flutter", "iOS Nativo", "Android Nativo", "Offline-First", "Domain-Driven Design"]),
              ordemExibicao: 2,
              destaque: true,
              ativo: true,
              metaTitulo: "Aplicativos Mobile & Enterprise - Intervia",
              metaDescricao: "Soluções mobile corporativas com sincronização offline-first.",
              descricaoRicaHtml: "<h2>Aplicações Móveis Corporativas</h2><p>Sistemas móveis integrados a ERPs com alta resiliência.</p>",
            },
            {
              slug: "gestao-trafego-pago-performance",
              titulo: "Gestão de Tráfego Pago de Alta Performance",
              subtitulo: "Aquisição Massiva de Leads Qualificados e Escala Preditiva de ROAS",
              resumoComercial: "Estratégias de mídia paga data-driven com testes A/B contínuos e rastreamento via API de Conversões (CAPI).",
              categoria: "MARKETING_PERFORMANCE",
              iconeBadge: "TrendingUp",
              stackTagsJson: JSON.stringify(["Meta Ads", "Google Ads", "TikTok Ads", "Server-Side CAPI", "Google Tag Manager", "CRO / Neuromarketing"]),
              ordemExibicao: 3,
              destaque: true,
              ativo: true,
              metaTitulo: "Gestão de Tráfego Pago - Intervia",
              metaDescricao: "Mídia paga com foco em ROAS e aquisição de clientes.",
              descricaoRicaHtml: "<h2>Tráfego Pago Científico</h2><p>Server-side tracking e campanhas otimizadas por inteligência de dados.</p>",
            },
            {
              slug: "crm-inteligente-chat-ia",
              titulo: "CRM Inteligente com Chat e IA Integrada",
              subtitulo: "Centralize Atendimentos, Elimine Perdas de Negócios e Venda no Piloto Automático",
              resumoComercial: "Plataforma comercial com Kanban de oportunidades e assistência preditiva de fechamento com IA.",
              categoria: "IA_AUTOMACAO",
              iconeBadge: "Users",
              stackTagsJson: JSON.stringify(["CRM Omnichannel", "WhatsApp Cloud API", "AI Lead Scoring", "Kanban Dinâmico", "Automação de Follow-up"]),
              ordemExibicao: 4,
              destaque: true,
              ativo: true,
              metaTitulo: "CRM Inteligente com IA - Intervia",
              metaDescricao: "CRM omnichannel com IA integrada e pipeline Kanban.",
              descricaoRicaHtml: "<h2>Central de Vendas Omnichannel</h2><p>Gestão completa de leads e atendimento automatizado com IA.</p>",
            },
            {
              slug: "bots-agentes-inteligencia-artificial",
              titulo: "Desenvolvimento de Bots e Agentes com IA",
              subtitulo: "Atendimento Humanizado, Qualificação e Agendamentos 24 Horas por Dia com Agentes de IA",
              resumoComercial: "Agentes virtuais inteligentes treinados exclusivamente na base de conhecimento da sua empresa.",
              categoria: "IA_AUTOMACAO",
              iconeBadge: "Bot",
              stackTagsJson: JSON.stringify(["LLMs / OpenAI / Anthropic", "LangChain", "RAG Vector DB", "WhatsApp Cloud API", "Function Calling"]),
              ordemExibicao: 5,
              destaque: true,
              ativo: true,
              metaTitulo: "Agentes Autônomos de IA - Intervia",
              metaDescricao: "Agentes cognitivos e bots inteligentes para WhatsApp e Web.",
              descricaoRicaHtml: "<h2>Agentes Cognitivos Autônomos</h2><p>Modelos RAG integrados para atendimento 24/7 sem alucinações.</p>",
            },
            {
              slug: "mineracao-dados-machine-learning",
              titulo: "Mineração de Dados e Machine Learning",
              subtitulo: "Transforme Terabytes de Dados Brutos em Vantagem Competitiva Insuperável",
              resumoComercial: "Modelos preditivos, clusterização de clientes e dashboards acionáveis para tomadas de decisão.",
              categoria: "DATA_ML",
              iconeBadge: "Database",
              stackTagsJson: JSON.stringify(["Python", "Pandas", "Scikit-Learn", "TensorFlow/PyTorch", "BigQuery / MySQL", "Pipelines ETL/ELT"]),
              ordemExibicao: 6,
              destaque: false,
              ativo: true,
              metaTitulo: "Mineração de Dados e Machine Learning - Intervia",
              metaDescricao: "Ciência de dados aplicada a negócios e modelos preditivos.",
              descricaoRicaHtml: "<h2>Inteligência Analítica Avançada</h2><p>Previsão de demanda, análise de churn e algoritmos de recomendação.</p>",
            },
            {
              slug: "projetos-tecnologia-sob-demanda",
              titulo: "Projetos de Tecnologia sob Demanda",
              subtitulo: "Engenharia de Software Sênior para Resolver Desafios Complexos e Destravar Gargalos",
              resumoComercial: "Arquitetura customizada, modernização de legados e integrações de APIs de alta complexidade.",
              categoria: "ENGENHARIA_SOB_DEMANDA",
              iconeBadge: "Code2",
              stackTagsJson: JSON.stringify(["Node.js", "Java", "Ruby", "PHP", "Microservices", "REST & GraphQL", "Database Tuning"]),
              ordemExibicao: 7,
              destaque: false,
              ativo: true,
              metaTitulo: "Projetos sob Demanda - Intervia",
              metaDescricao: "Squads dedicados de engenharia e modernização de legados.",
              descricaoRicaHtml: "<h2>Engenharia Dedicada sob Medida</h2><p>Alocação de especialistas para destravar gargalos tecnológicos.</p>",
            },
            {
              slug: "deploy-devops-infraestrutura-nuvem",
              titulo: "Deploy, DevOps e Infraestrutura em Nuvem",
              subtitulo: "Infraestrutura em Nuvem Inquebrável, Segura e com Custos Rigorosamente Otimizados",
              resumoComercial: "Arquitetura cloud-native, orquestração de contêineres e esteiras CI/CD automatizadas.",
              categoria: "DEVOPS_CLOUD",
              iconeBadge: "Cloud",
              stackTagsJson: JSON.stringify(["AWS", "Google Cloud (GCP)", "Microsoft Azure", "Docker", "Kubernetes", "Terraform (IaC)", "FinOps"]),
              ordemExibicao: 8,
              destaque: false,
              ativo: true,
              metaTitulo: "DevOps e Infraestrutura em Nuvem - Intervia",
              metaDescricao: "Deploy automatizado, esteiras CI/CD e auditoria FinOps.",
              descricaoRicaHtml: "<h2>Infraestrutura Cloud Elástica</h2><p>Alta disponibilidade (99.99%) e otimização de custos de nuvem.</p>",
            },
          ];

          for (const s of servicosOficiais) {
            await bancoDeDados.servicoPrestado.upsert({
              where: { slug: s.slug },
              update: {},
              create: s,
            });
          }

          servicos = await bancoDeDados.servicoPrestado.findMany({
            where: { ativo: true },
            orderBy: [{ destaque: "desc" }, { ordemExibicao: "asc" }],
          });
        } catch (errAutoSeed) {
          console.warn("[ControladorServicos.listar] Auto-seed não pôde ser gravado, usando dados locais:", errAutoSeed);
        }
      }

      const formatados = servicos.map((s) => {
        let stackTags: string[] = [];
        try {
          stackTags = JSON.parse(s.stackTagsJson);
        } catch {
          stackTags = [];
        }

        return {
          ...s,
          stackTags,
          criadoEmFormatado: formatarDataBrasil(s.criadoEm),
          atualizadoEmFormatado: formatarDataHoraBrasil(s.atualizadoEm),
        };
      });

      res.json({
        sucesso: true,
        dados: formatados,
      });
    } catch (error) {
      console.error("Erro ao listar serviços públicos:", error);
      res.status(500).json({
        sucesso: false,
        erro: { mensagem: "Erro ao buscar catálogo de serviços." },
      });
    }
  }

  /**
   * [PUBLIC] Retorna detalhes completos do serviço por slug
   */
  async buscarPorSlug(req: Request, res: Response): Promise<void> {
    try {
      const slug = String(req.params.slug);
      const servico = await bancoDeDados.servicoPrestado.findUnique({
        where: { slug },
      });

      if (!servico || !servico.ativo) {
        res.status(404).json({
          sucesso: false,
          erro: { mensagem: "Serviço não encontrado ou inativo." },
        });
        return;
      }

      let stackTags: string[] = [];
      try {
        stackTags = JSON.parse(servico.stackTagsJson);
      } catch {
        stackTags = [];
      }

      res.json({
        sucesso: true,
        dados: {
          ...servico,
          stackTags,
          criadoEmFormatado: formatarDataBrasil(servico.criadoEm),
          atualizadoEmFormatado: formatarDataHoraBrasil(servico.atualizadoEm),
        },
      });
    } catch (error) {
      console.error("Erro ao buscar serviço por slug:", error);
      res.status(500).json({
        sucesso: false,
        erro: { mensagem: "Erro ao carregar detalhes do serviço." },
      });
    }
  }

  /**
   * [PUBLIC] Registra telemetria assíncrona (VISUALIZACAO ou CLIQUE_CTA)
   */
  async registrarTelemetria(req: Request, res: Response): Promise<void> {
    try {
      const servicoId = parseInt(String(req.params.id), 10);
      const { tipoEvento, origemCta } = req.body;

      if (isNaN(servicoId) || !tipoEvento) {
        res.status(400).json({
          sucesso: false,
          erro: { mensagem: "Parâmetros inválidos para telemetria." },
        });
        return;
      }

      const ipBruto = req.ip || req.socket.remoteAddress || "127.0.0.1";
      const ipMascarado = anonimizarIp(ipBruto);
      const userAgent = req.headers["user-agent"]?.substring(0, 250) || "Desconhecido";

      await bancoDeDados.servicoTelemetriaLog.create({
        data: {
          servicoId,
          tipoEvento: tipoEvento === "CLIQUE_CTA" ? "CLIQUE_CTA" : "VISUALIZACAO",
          ipAnonimizado: ipMascarado,
          origemCta: origemCta ? String(origemCta).substring(0, 100) : "GRADE_SERVICOS",
          userAgent,
        },
      });

      res.status(201).json({
        sucesso: true,
        mensagem: "Telemetria registrada.",
      });
    } catch {
      res.status(200).json({ sucesso: false });
    }
  }

  /**
   * [ADMIN] Lista serviços com contadores de telemetria (agregação única sem N+1)
   */
  async listarAdmin(_req: Request, res: Response): Promise<void> {
    try {
      const servicos = await bancoDeDados.servicoPrestado.findMany({
        orderBy: [{ ordemExibicao: "asc" }, { criadoEm: "desc" }],
      });

      const mapaTelemetria = new Map<number, { visualizacoes: number; cliques: number }>();
      try {
        const contagens = await bancoDeDados.servicoTelemetriaLog.groupBy({
          by: ["servicoId", "tipoEvento"],
          _count: { _all: true },
        });
        for (const item of contagens) {
          const atual = mapaTelemetria.get(item.servicoId) || { visualizacoes: 0, cliques: 0 };
          if (item.tipoEvento === "VISUALIZACAO") {
            atual.visualizacoes += item._count._all;
          } else if (item.tipoEvento === "CLIQUE_CTA") {
            atual.cliques += item._count._all;
          }
          mapaTelemetria.set(item.servicoId, atual);
        }
      } catch (errTelemetria) {
        console.warn("[ControladorServicos.listarAdmin] Falha transitória na telemetria (usando fallback 0):", errTelemetria);
      }

      const dados = servicos.map((s) => {
        const stats = mapaTelemetria.get(s.id) || { visualizacoes: 0, cliques: 0 };
        const totalVisualizacoes = stats.visualizacoes;
        const totalCliques = stats.cliques;

        let stackTags: string[] = [];
        try {
          stackTags = JSON.parse(s.stackTagsJson);
        } catch {
          stackTags = [];
        }

        const taxaConversao =
          totalVisualizacoes > 0
            ? ((totalCliques / totalVisualizacoes) * 100).toFixed(1) + "%"
            : "0.0%";

        return {
          ...s,
          stackTags,
          totalVisualizacoes,
          totalCliques,
          taxaConversao,
          criadoEmFormatado: formatarDataBrasil(s.criadoEm),
          atualizadoEmFormatado: formatarDataHoraBrasil(s.atualizadoEm),
        };
      });

      res.json({
        sucesso: true,
        dados,
      });
    } catch (error) {
      console.error("Erro ao listar serviços no admin:", error);
      res.status(500).json({
        sucesso: false,
        erro: { mensagem: "Erro ao buscar serviços." },
      });
    }
  }

  /**
   * [ADMIN] Busca serviço por ID
   */
  async buscarPorId(req: Request, res: Response): Promise<void> {
    try {
      const servicoId = parseInt(String(req.params.id), 10);

      const servico = await bancoDeDados.servicoPrestado.findUnique({
        where: { id: servicoId },
      });

      if (!servico) {
        res.status(404).json({
          sucesso: false,
          erro: { mensagem: "Serviço não encontrado." },
        });
        return;
      }

      let stackTags: string[] = [];
      try {
        stackTags = JSON.parse(servico.stackTagsJson);
      } catch {
        stackTags = [];
      }

      res.json({
        sucesso: true,
        dados: {
          ...servico,
          stackTags,
          criadoEmFormatado: formatarDataBrasil(servico.criadoEm),
          atualizadoEmFormatado: formatarDataHoraBrasil(servico.atualizadoEm),
        },
      });
    } catch (error) {
      console.error("Erro ao buscar serviço admin:", error);
      res.status(500).json({
        sucesso: false,
        erro: { mensagem: "Erro ao carregar serviço." },
      });
    }
  }

  /**
   * [ADMIN] Cria novo serviço
   */
  async criar(req: Request, res: Response): Promise<void> {
    try {
      const {
        titulo,
        slug,
        subtitulo,
        descricaoRicaHtml,
        resumoComercial,
        categoria,
        iconeBadge,
        stackTags,
        ordemExibicao,
        destaque,
        ativo,
        metaTitulo,
        metaDescricao,
      } = req.body;

      if (!titulo || !slug || !subtitulo || !descricaoRicaHtml) {
        res.status(400).json({
          sucesso: false,
          erro: { mensagem: "Título, slug, subtítulo e descrição rica são obrigatórios." },
        });
        return;
      }

      const stackTagsJson = Array.isArray(stackTags) ? JSON.stringify(stackTags) : "[]";

      const novo = await bancoDeDados.servicoPrestado.create({
        data: {
          titulo,
          slug,
          subtitulo,
          descricaoRicaHtml,
          resumoComercial: resumoComercial || null,
          categoria: categoria || "DESENVOLVIMENTO",
          iconeBadge: iconeBadge || "Globe",
          stackTagsJson,
          ordemExibicao: typeof ordemExibicao === "number" ? ordemExibicao : 0,
          destaque: Boolean(destaque),
          ativo: ativo !== undefined ? Boolean(ativo) : true,
          metaTitulo: metaTitulo || null,
          metaDescricao: metaDescricao || null,
        },
      });

      res.status(201).json({
        sucesso: true,
        mensagem: "Serviço cadastrado com sucesso!",
        dados: novo,
      });
    } catch (error: any) {
      console.error("Erro ao criar serviço admin:", error);
      res.status(500).json({
        sucesso: false,
        erro: {
          mensagem: error?.code === "P2002" ? "Já existe um serviço com este slug." : "Erro ao cadastrar serviço.",
        },
      });
    }
  }

  /**
   * [ADMIN] Atualiza serviço existente
   */
  async atualizar(req: Request, res: Response): Promise<void> {
    try {
      const servicoId = parseInt(String(req.params.id), 10);
      const {
        titulo,
        slug,
        subtitulo,
        descricaoRicaHtml,
        resumoComercial,
        categoria,
        iconeBadge,
        stackTags,
        ordemExibicao,
        destaque,
        ativo,
        metaTitulo,
        metaDescricao,
      } = req.body;

      const stackTagsJson = Array.isArray(stackTags) ? JSON.stringify(stackTags) : undefined;

      const atualizado = await bancoDeDados.servicoPrestado.update({
        where: { id: servicoId },
        data: {
          ...(titulo && { titulo }),
          ...(slug && { slug }),
          ...(subtitulo && { subtitulo }),
          ...(descricaoRicaHtml && { descricaoRicaHtml }),
          resumoComercial: resumoComercial !== undefined ? resumoComercial : undefined,
          ...(categoria && { categoria }),
          ...(iconeBadge && { iconeBadge }),
          ...(stackTagsJson && { stackTagsJson }),
          ...(typeof ordemExibicao === "number" && { ordemExibicao }),
          ...(destaque !== undefined && { destaque: Boolean(destaque) }),
          ...(ativo !== undefined && { ativo: Boolean(ativo) }),
          metaTitulo: metaTitulo !== undefined ? metaTitulo : undefined,
          metaDescricao: metaDescricao !== undefined ? metaDescricao : undefined,
        },
      });

      res.json({
        sucesso: true,
        mensagem: "Serviço atualizado com sucesso!",
        dados: atualizado,
      });
    } catch (error) {
      console.error("Erro ao atualizar serviço admin:", error);
      res.status(500).json({
        sucesso: false,
        erro: { mensagem: "Erro ao atualizar dados do serviço." },
      });
    }
  }

  /**
   * [ADMIN] Exclui serviço
   */
  async excluir(req: Request, res: Response): Promise<void> {
    try {
      const servicoId = parseInt(String(req.params.id), 10);

      await bancoDeDados.servicoPrestado.delete({
        where: { id: servicoId },
      });

      res.json({
        sucesso: true,
        mensagem: "Serviço excluído com sucesso!",
      });
    } catch (error) {
      console.error("Erro ao remover serviço admin:", error);
      res.status(500).json({
        sucesso: false,
        erro: { mensagem: "Erro ao excluir serviço." },
      });
    }
  }

  /**
   * [ADMIN] Analytics completo de serviços no formato brasileiro DD/MM/YYYY
   */
  async obterAnalytics(req: Request, res: Response): Promise<void> {
    try {
      const { data_inicio, data_fim, servico_id } = req.query;

      const dataInicioStr =
        typeof data_inicio === "string" && data_inicio.trim() !== ""
          ? data_inicio.trim()
          : formatarDataBrasil(new Date(Date.now() - 30 * 24 * 60 * 60 * 1000));

      const dataFimStr =
        typeof data_fim === "string" && data_fim.trim() !== ""
          ? data_fim.trim()
          : formatarDataBrasil(new Date());

      const dataInicio = converterDataBrasilParaDate(dataInicioStr, false);
      const dataFim = converterDataBrasilParaDate(dataFimStr, true);

      const filtroWhere: any = {
        criadoEm: {
          gte: dataInicio,
          lte: dataFim,
        },
      };

      if (servico_id && !isNaN(parseInt(String(servico_id), 10))) {
        filtroWhere.servicoId = parseInt(String(servico_id), 10);
      }

      const logs = await bancoDeDados.servicoTelemetriaLog.findMany({
        where: filtroWhere,
        include: {
          servico: {
            select: {
              id: true,
              titulo: true,
              categoria: true,
              slug: true,
            },
          },
        },
        orderBy: { criadoEm: "asc" },
      });

      let totalVisualizacoes = 0;
      let totalCliques = 0;

      const mapaServicos: Record<
        number,
        { id: number; titulo: string; categoria: string; visualizacoes: number; cliques: number }
      > = {};

      const mapaDias: Record<string, { data: string; visualizacoes: number; cliques: number }> = {};
      const mapaHoras: Record<string, { hora: string; visualizacoes: number; cliques: number }> = {};
      const mapaCategorias: Record<string, { categoria: string; visualizacoes: number; cliques: number }> = {};

      for (let h = 0; h < 24; h++) {
        const horaStr = `${String(h).padStart(2, "0")}:00`;
        mapaHoras[horaStr] = { hora: horaStr, visualizacoes: 0, cliques: 0 };
      }

      logs.forEach((log) => {
        const isView = log.tipoEvento === "VISUALIZACAO";
        const isClique = log.tipoEvento === "CLIQUE_CTA";

        if (isView) totalVisualizacoes++;
        if (isClique) totalCliques++;

        if (log.servico) {
          if (!mapaServicos[log.servicoId]) {
            mapaServicos[log.servicoId] = {
              id: log.servico.id,
              titulo: log.servico.titulo,
              categoria: log.servico.categoria,
              visualizacoes: 0,
              cliques: 0,
            };
          }
          if (isView) mapaServicos[log.servicoId].visualizacoes++;
          if (isClique) mapaServicos[log.servicoId].cliques++;

          const cat = log.servico.categoria || "OUTROS";
          if (!mapaCategorias[cat]) {
            mapaCategorias[cat] = { categoria: cat, visualizacoes: 0, cliques: 0 };
          }
          if (isView) mapaCategorias[cat].visualizacoes++;
          if (isClique) mapaCategorias[cat].cliques++;
        }

        const dataDia = formatarDataBrasil(log.criadoEm);
        if (!mapaDias[dataDia]) {
          mapaDias[dataDia] = { data: dataDia, visualizacoes: 0, cliques: 0 };
        }
        if (isView) mapaDias[dataDia].visualizacoes++;
        if (isClique) mapaDias[dataDia].cliques++;

        const horaLog = new Date(log.criadoEm).getHours();
        const horaFormatada = `${String(horaLog).padStart(2, "0")}:00`;
        if (mapaHoras[horaFormatada]) {
          if (isView) mapaHoras[horaFormatada].visualizacoes++;
          if (isClique) mapaHoras[horaFormatada].cliques++;
        }
      });

      const taxaConversaoGeral =
        totalVisualizacoes > 0
          ? ((totalCliques / totalVisualizacoes) * 100).toFixed(2) + "%"
          : "0.00%";

      const rankingServicos = Object.values(mapaServicos)
        .map((s) => ({
          ...s,
          taxaConversao:
            s.visualizacoes > 0
              ? ((s.cliques / s.visualizacoes) * 100).toFixed(1) + "%"
              : "0.0%",
        }))
        .sort((a, b) => b.cliques - a.cliques || b.visualizacoes - a.visualizacoes);

      const servicoCampeaoCliques = rankingServicos.length > 0 ? rankingServicos[0] : null;
      const servicoCampeaoVisualizacoes =
        rankingServicos.length > 0
          ? [...rankingServicos].sort((a, b) => b.visualizacoes - a.visualizacoes)[0]
          : null;

      res.json({
        sucesso: true,
        dados: {
          periodo: {
            dataInicio: dataInicioStr,
            dataFim: dataFimStr,
            totalRegistros: logs.length,
          },
          kpis: {
            totalVisualizacoes,
            totalCliques,
            taxaConversaoGeral,
            servicoCampeaoCliques,
            servicoCampeaoVisualizacoes,
          },
          rankingServicos,
          serieTemporalDias: Object.values(mapaDias),
          distribuicaoHorariosPico: Object.values(mapaHoras),
          distribuicaoCategorias: Object.values(mapaCategorias),
        },
      });
    } catch (error) {
      console.error("Erro no analytics de serviços:", error);
      res.status(500).json({
        sucesso: false,
        erro: { mensagem: "Erro ao processar métricas analíticas de serviços." },
      });
    }
  }
}

export const controladorServicos = new ControladorServicos();