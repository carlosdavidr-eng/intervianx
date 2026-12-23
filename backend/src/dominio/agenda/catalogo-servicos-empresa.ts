export interface PerguntaBriefingServico {
  chave: string;
  pergunta: string;
  opcoes: string[];
}

export interface MetadadosConversaoServico {
  tipoReuniao: string;
  faixaInvestimentoTexto: string;
  entregaveisReuniao: string[];
  perguntasBriefing: PerguntaBriefingServico[];
  categoriaBadge: string;
  destaqueConversao?: string;
}

export interface ServicoBancoRow {
  id: number;
  nome: string;
  slug: string;
  titulo: string;
  descricaoCurta: string | null;
  icone: string | null;
  duracaoMinutos: number;
  precoReferencia: unknown;
  tipoReuniao?: string | null;
  faixaInvestimentoTexto?: string | null;
  categoriaBadge?: string | null;
  destaqueConversao?: string | null;
  entregaveisReuniaoJson?: string | null;
  perguntasBriefingJson?: string | null;
}

/**
 * Classe OO responsável por projetar os registros do banco de dados (`servicos`)
 * e fornecer defaults iniciais apenas na primeira carga (seed no MySQL).
 */
export class CatalogoServicosEmpresa {
  private static readonly DEFAULTS_SEED: Record<string, MetadadosConversaoServico> = {
    "criacao-aplicativos-web": {
      tipoReuniao: "Diagnóstico de Arquitetura Web",
      faixaInvestimentoTexto: "Sob medida • a partir de R$ 1.500",
      categoriaBadge: "Web Apps & SaaS",
      destaqueConversao: "Mais procurado",
      entregaveisReuniao: [
        "Mapa técnico da plataforma e integrações necessárias",
        "Estimativa realista de prazo e investimento por sprint",
        "Recomendação de arquitetura rápida e segura (SEO + Cloud)",
      ],
      perguntasBriefing: [
        {
          chave: "objetivo",
          pergunta: "Qual é o foco principal do sistema?",
          opcoes: ["Sistema Interno / ERP", "Plataforma SaaS", "Portal Institucional", "Ainda estou definindo"],
        },
        {
          chave: "prazo",
          pergunta: "Quando deseja colocar no ar?",
          opcoes: ["Imediato (este mês)", "Em 30 a 60 dias", "Apenas pesquisando"],
        },
      ],
    },
    "aplicativos-mobile-enterprise": {
      tipoReuniao: "Sessão Técnica Mobile (iOS/Android)",
      faixaInvestimentoTexto: "R$ 1.500 a R$ 2.000+ (conforme escopo)",
      categoriaBadge: "Mobile iOS & Android",
      entregaveisReuniao: [
        "Definição entre app nativo, multiplataforma ou PWA",
        "Desenho do fluxo de telas principais e integrações",
        "Plano de publicação na App Store e Google Play",
      ],
      perguntasBriefing: [
        {
          chave: "plataforma",
          pergunta: "Onde o app precisa rodar?",
          opcoes: ["Android e iOS", "Somente Android", "App + Painel Web"],
        },
      ],
    },
    "gestao-trafego-pago-performance": {
      tipoReuniao: "Auditoria Gratuita de Tráfego & ROAS",
      faixaInvestimentoTexto: "R$ 600 / conta de anúncio",
      categoriaBadge: "Google, Meta & TikTok Ads",
      destaqueConversao: "Retorno rápido",
      entregaveisReuniao: [
        "Diagnóstico do seu funil atual e onde está perdendo leads",
        "Estratégia de palavras-chave e criativos para sua região/nicho",
        "Plano de rastreamento com Pixel, CAPI e Google Analytics 4",
      ],
      perguntasBriefing: [
        {
          chave: "canais",
          pergunta: "Onde já anuncia hoje?",
          opcoes: ["Ainda não anuncio", "Instagram / Meta Ads", "Google Ads", "Ambos (Google + Meta)"],
        },
        {
          chave: "verba",
          pergunta: "Verba mensal prevista para anúncios:",
          opcoes: ["Até R$ 1.500/mês", "R$ 1.500 a R$ 5.000/mês", "Acima de R$ 5.000/mês"],
        },
      ],
    },
    "crm-inteligente-chat-ia": {
      tipoReuniao: "Demonstração ao Vivo • CRM WhatsApp IA",
      faixaInvestimentoTexto: "Plano personalizado por equipe",
      categoriaBadge: "CRM & WhatsApp IA",
      destaqueConversao: "Alta conversão",
      entregaveisReuniao: [
        "Demonstração prática do funil Kanban + atendimento automático",
        "Mapeamento de como zerar leads esquecidos no WhatsApp",
        "Plano de implantação sem parar sua equipe comercial",
      ],
      perguntasBriefing: [
        {
          chave: "atendimentos",
          pergunta: "Volume médio de contatos por dia:",
          opcoes: ["Até 20/dia", "20 a 80/dia", "Mais de 80/dia"],
        },
      ],
    },
    "bots-agentes-inteligencia-artificial": {
      tipoReuniao: "Mapeamento de Agente IA 24/7",
      faixaInvestimentoTexto: "Sob medida • conforme integrações",
      categoriaBadge: "Agentes Autônomos IA",
      entregaveisReuniao: [
        "Desenho do agente treinado nos documentos/preços da empresa",
        "Fluxo de qualificação automática e agendamento direto na agenda",
        "Regras de transbordo humano com segurança LGPD",
      ],
      perguntasBriefing: [
        {
          chave: "funcao",
          pergunta: "O que o agente de IA deve fazer primeiro?",
          opcoes: ["Vendas & Orçamentos", "Agendar reuniões", "Suporte 24h"],
        },
      ],
    },
    "mineracao-dados-machine-learning": {
      tipoReuniao: "Consultoria de Dados, BI & Preditivo",
      faixaInvestimentoTexto: "Sob medida • projeto ou sprint",
      categoriaBadge: "Dados & Machine Learning",
      entregaveisReuniao: [
        "Diagnóstico das suas fontes de dados (ERP, MySQL, planilhas)",
        "Proposta de dashboards executivos e alertas em tempo real",
        "Estudo de viabilidade de previsão de demanda ou churn",
      ],
      perguntasBriefing: [
        {
          chave: "dados",
          pergunta: "Onde os dados estão hoje?",
          opcoes: ["Planilhas Excel/Sheets", "Banco SQL / ERP", "Vários sistemas separados"],
        },
      ],
    },
    "projetos-tecnologia-sob-demanda": {
      tipoReuniao: "Alinhamento de Engenharia Sênior",
      faixaInvestimentoTexto: "Escopo fechado ou Squad dedicado",
      categoriaBadge: "Engenharia Dedicada",
      entregaveisReuniao: [
        "Análise de gargalos em sistema legado ou integrações de API",
        "Plano de modernização sem interromper sua operação",
        "Cronograma técnico e modelo de contratação ideal",
      ],
      perguntasBriefing: [
        {
          chave: "necessidade",
          pergunta: "Qual é a prioridade técnica?",
          opcoes: ["Integrar APIs / Sistemas", "Evoluir sistema atual", "Novo projeto do zero"],
        },
      ],
    },
    "deploy-devops-infraestrutura-nuvem": {
      tipoReuniao: "Raio-X Cloud, Segurança & FinOps",
      faixaInvestimentoTexto: "Sob medida • diagnóstico + implantação",
      categoriaBadge: "Cloud & DevSecOps",
      entregaveisReuniao: [
        "Revisão de gargalos de lentidão, quedas e custos na nuvem",
        "Plano de CI/CD automatizado, SSL, backups e alta disponibilidade",
        "Estimativa de redução de custos mensais (FinOps)",
      ],
      perguntasBriefing: [
        {
          chave: "ambiente",
          pergunta: "Onde sua operação roda hoje?",
          opcoes: ["VPS / Hostinger", "AWS / GCP / Azure", "Ainda vamos subir"],
        },
      ],
    },
    "trafego-pago-por-conta-de-anuncio": {
      tipoReuniao: "Auditoria Gratuita de Tráfego Pago",
      faixaInvestimentoTexto: "R$ 600,00 por conta de anúncio",
      categoriaBadge: "Google & Meta Ads",
      destaqueConversao: "Mais procurado",
      entregaveisReuniao: [
        "Diagnóstico da conta de anúncios e estrutura de conversão",
        "Plano de campanhas para gerar leads qualificados no WhatsApp",
        "Configuração de Pixel, CAPI e Google Analytics 4",
      ],
      perguntasBriefing: [
        {
          chave: "canais",
          pergunta: "Onde deseja anunciar?",
          opcoes: ["Google Ads", "Instagram / Meta Ads", "Google + Meta Ads"],
        },
      ],
    },
    "desenvolvimento-de-aplicativos": {
      tipoReuniao: "Planejamento de Aplicativo",
      faixaInvestimentoTexto: "R$ 1.500 a R$ 2.000",
      categoriaBadge: "Apps Mobile & Web",
      entregaveisReuniao: [
        "Definição de funcionalidades essenciais do MVP",
        "Estimativa de prazo e etapas de entrega",
        "Alinhamento de integrações (WhatsApp, APIs, Painel)",
      ],
      perguntasBriefing: [],
    },
    "pagina-institucional": {
      tipoReuniao: "Briefing de Site & SEO Local",
      faixaInvestimentoTexto: "R$ 1.500 a R$ 2.000",
      categoriaBadge: "Sites & SEO Google",
      entregaveisReuniao: [
        "Estrutura de páginas focada em ranqueamento no Google",
        "Integração direta com WhatsApp e formulário/agenda",
        "Prazo de entrega e checklist de conteúdo",
      ],
      perguntasBriefing: [],
    },
    "comercio-eletronico-ecommerce": {
      tipoReuniao: "Arquitetura de Loja Virtual",
      faixaInvestimentoTexto: "R$ 3.000 a R$ 5.000",
      categoriaBadge: "E-commerce Completo",
      entregaveisReuniao: [
        "Definição de catálogo, meios de pagamento (Pix/Cartão) e frete",
        "Estratégia de Google Shopping e Meta Ads para vender todo dia",
        "Cronograma de lançamento da loja",
      ],
      perguntasBriefing: [],
    },
  };

  /**
   * Usado apenas para popular valores iniciais no MySQL caso ainda estejam vazios no banco.
   */
  public static obterDefaultsSeed(
    slug: string,
    precoReferencia?: string | number | null
  ): MetadadosConversaoServico {
    const encontrado = CatalogoServicosEmpresa.DEFAULTS_SEED[slug];
    if (encontrado) return encontrado;

    const precoNum = Number(precoReferencia || 0);
    return {
      tipoReuniao: "Consultoria Estratégica Online",
      faixaInvestimentoTexto:
        precoNum > 0
          ? `A partir de ${precoNum.toLocaleString("pt-BR", {
              style: "currency",
              currency: "BRL",
            })}`
          : "Sob medida • orçamento na reunião",
      categoriaBadge: "Solução Intervia",
      entregaveisReuniao: [
        "Diagnóstico técnico personalizado para a realidade da sua empresa",
        "Plano de ação prático com escopo, prazos e recomendações",
        "Proposta transparente alinhada ao retorno esperado",
      ],
      perguntasBriefing: [],
    };
  }

  /**
   * Projeta o serviço lendo 100% os campos persistidos no banco de dados.
   */
  public static projetarDoBanco(row: ServicoBancoRow) {
    let entregaveisReuniao: string[] = [];
    if (row.entregaveisReuniaoJson) {
      try {
        const parsed = JSON.parse(row.entregaveisReuniaoJson);
        if (Array.isArray(parsed)) entregaveisReuniao = parsed;
      } catch {
        // Ignora JSON inválido
      }
    }

    let perguntasBriefing: PerguntaBriefingServico[] = [];
    if (row.perguntasBriefingJson) {
      try {
        const parsed = JSON.parse(row.perguntasBriefingJson);
        if (Array.isArray(parsed)) perguntasBriefing = parsed;
      } catch {
        // Ignora JSON inválido
      }
    }

    const precoNum = row.precoReferencia ? Number(row.precoReferencia) : 0;

    return {
      id: row.id,
      nome: row.nome,
      slug: row.slug,
      titulo: row.titulo,
      descricaoCurta: row.descricaoCurta,
      icone: row.icone,
      duracaoMinutos: row.duracaoMinutos,
      precoReferencia: row.precoReferencia,
      tipoReuniao: row.tipoReuniao || "Consultoria Estratégica Online",
      faixaInvestimentoTexto:
        row.faixaInvestimentoTexto ||
        (precoNum > 0
          ? `A partir de ${precoNum.toLocaleString("pt-BR", {
              style: "currency",
              currency: "BRL",
            })}`
          : "Sob medida • orçamento na reunião"),
      categoriaBadge: row.categoriaBadge || "Solução Intervia",
      destaqueConversao: row.destaqueConversao || undefined,
      entregaveisReuniao,
      perguntasBriefing,
    };
  }
}
