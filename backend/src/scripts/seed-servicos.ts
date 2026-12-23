import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

const servicosOficiais = [
  {
    slug: "criacao-aplicativos-web",
    titulo: "Criação de Aplicativos Web (Web Apps Modernos)",
    subtitulo: "Plataformas Web Ultrarrápidas, Escaláveis e Preparadas para Milhões de Acessos",
    resumoComercial: "Transformamos fluxos complexos de negócios em aplicações web modernas (SPAs/PWAs) de alta disponibilidade, desenvolvidas sob medida com Clean Architecture e stacks líderes.",
    categoria: "DESENVOLVIMENTO",
    iconeBadge: "Globe",
    stackTagsJson: JSON.stringify(["Next.js", "React 18", "Node.js", "TypeScript", "Tailwind CSS", "Clean Architecture", "Prisma/MySQL"]),
    ordemExibicao: 1,
    destaque: true,
    ativo: true,
    metaTitulo: "Criação de Aplicativos Web e Sistemas Modernos - INTERVIA SOLUCOES DE INFORMATICA LTDA",
    metaDescricao: "Desenvolvimento de aplicações web modernas, SPAs/PWAs escaláveis e sistemas sob medida com Clean Architecture e alta performance.",
    descricaoRicaHtml: `
<h2>Engenharia de Software Web com Padrão 2026</h2>
<p>Na <strong>INTERVIA SOLUCOES DE INFORMATICA LTDA</strong>, a criação de aplicações web não é apenas desenvolvimento de telas: é <strong>engenharia de software de alta precisão</strong> projetada para gerar ROI e sustentar o crescimento exponencial da sua empresa.</p>

<h3>Diferenciais Técnicos e Arquiteturais</h3>
<ul>
  <li><strong>Clean Architecture & SOLID:</strong> Camadas de domínio isoladas, garantindo testabilidade automatizada e independência total de frameworks.</li>
  <li><strong>Core Web Vitals Máximos:</strong> Páginas que carregam em menos de 1 segundo através de renderização híbrida (SSR / SSG / Edge Caching).</li>
  <li><strong>Segurança Zero Trust:</strong> Proteção estrita contra ataques automatizados, sanitização rigorosa de dados e criptografia de ponta a ponta.</li>
  <li><strong>Domínio Multi-Stack:</strong> Especialistas em <strong>Node.js, React, Java, PHP e Ruby</strong> para integrar ou construir ecossistemas robustos.</li>
</ul>

<h3>O que Entregamos</h3>
<p>Painéis administrativos complexos, portais corporativos, sistemas SaaS multitenant e plataformas de alto tráfego com pipelines CI/CD automatizados e zero downtime.</p>
`
  },
  {
    slug: "aplicativos-mobile-enterprise",
    titulo: "Aplicativos Mobile & Enterprise",
    subtitulo: "Sistemas Móveis e Corporativos de Missão Crítica com Resiliência Militar",
    resumoComercial: "Aplicativos nativos e multiplataforma de alta fidelidade visual, estruturados com Design Patterns consolidados, sincronização offline-first e máxima segurança de dados corporativos.",
    categoria: "MOBILE_ENTERPRISE",
    iconeBadge: "Smartphone",
    stackTagsJson: JSON.stringify(["React Native", "Flutter", "iOS Nativo", "Android Nativo", "Offline-First", "Domain-Driven Design", "Biometria"]),
    ordemExibicao: 2,
    destaque: true,
    ativo: true,
    metaTitulo: "Desenvolvimento de Aplicativos Mobile & Enterprise - INTERVIA SOLUCOES DE INFORMATICA LTDA",
    metaDescricao: "Soluções mobile corporativas de missão crítica com sincronização offline-first, alta segurança e integração a ERPs legados.",
    descricaoRicaHtml: `
<h2>Aplicações Móveis para Ambientes Corporativos Exigentes</h2>
<p>Criamos aplicativos que capacitam equipes externas, fidelizam clientes finais e suportam operações de campo críticas sem interrupções.</p>

<h3>Pilares de Engenharia Mobile</h3>
<ul>
  <li><strong>Arquitetura Offline-First:</strong> Sincronização inteligente de dados que garante operação contínua mesmo em locais sem conectividade.</li>
  <li><strong>Design System Fluido & Responsivo:</strong> Interfaces desenhadas para proporcionar retenção, engajamento e ergonomia digital.</li>
  <li><strong>Integração com Sistemas Legados:</strong> Conectores de alta performance para ERPs corporativos (SAP, Totvs, Oracle, Senior).</li>
  <li><strong>Homologação Completa nas Lojas:</strong> Publicação assistida e conformidade total com as diretrizes da Apple App Store e Google Play.</li>
</ul>
`
  },
  {
    slug: "gestao-trafego-pago-performance",
    titulo: "Gestão de Tráfego Pago de Alta Performance",
    subtitulo: "Aquisição Massiva de Leads Qualificados e Escala Preditiva de ROAS",
    resumoComercial: "Estratégias de mídia paga data-driven com testes A/B contínuos, rastreamento via API de Conversões (CAPI) e funis de neuromarketing desenhados para gerar lucro real.",
    categoria: "MARKETING_PERFORMANCE",
    iconeBadge: "TrendingUp",
    stackTagsJson: JSON.stringify(["Meta Ads", "Google Ads", "TikTok Ads", "Server-Side CAPI", "Google Tag Manager", "CRO / Neuromarketing", "Looker Studio"]),
    ordemExibicao: 3,
    destaque: true,
    ativo: true,
    metaTitulo: "Gestão de Tráfego Pago e Performance B2B - INTERVIA SOLUCOES DE INFORMATICA LTDA",
    metaDescricao: "Estratégias de mídia paga orientadas a dados (Meta, Google, TikTok Ads) com Server-Side CAPI e otimização contínua de ROAS.",
    descricaoRicaHtml: `
<h2>Tráfego Pago Científico e Orientado a Dados</h2>
<p>Combinamos engenharia de dados com copywriting persuasivo de alta conversão para atrair decisores e compradores qualificados para o seu funil de vendas.</p>

<h3>Nossa Metodologia de Escala</h3>
<ul>
  <li><strong>Server-Side Tracking (Meta CAPI & Google Enhanced):</strong> Rastreamento à prova de bloqueadores de cookies com precisão de 99% na atribuição.</li>
  <li><strong>Copywriting Baseado em Neuromarketing:</strong> Criativos e ofertas estruturadas para quebrar objeções e elevar as taxas de conversão de cliques em vendas.</li>
  <li><strong>Otimização em Tempo Real de ROAS:</strong> Realocação inteligente de orçamento nas campanhas e canais com menor Custo por Aquisição (CPA).</li>
  <li><strong>Dashboards Executivos de Performance:</strong> Acompanhamento transparente do retorno sobre investimento em tempo real.</li>
</ul>
`
  },
  {
    slug: "crm-inteligente-chat-ia",
    titulo: "CRM Inteligente com Chat e IA Integrada",
    subtitulo: "Centralize Atendimentos, Elimine Perdas de Negócios e Venda no Piloto Automático",
    resumoComercial: "Plataforma comercial completa com visualização Kanban de oportunidades, histórico unificado de clientes em todos os canais e assistência preditiva de fechamento com IA.",
    categoria: "IA_AUTOMACAO",
    iconeBadge: "Users",
    stackTagsJson: JSON.stringify(["CRM Omnichannel", "WhatsApp Cloud API", "AI Lead Scoring", "Kanban Dinâmico", "Automação de Follow-up", "Webhooks"]),
    ordemExibicao: 4,
    destaque: true,
    ativo: true,
    metaTitulo: "CRM Inteligente com Chat e Inteligência Artificial - INTERVIA SOLUCOES DE INFORMATICA LTDA",
    metaDescricao: "Central de atendimento omnichannel, automação de pipeline de vendas e inteligência preditiva de fechamento.",
    descricaoRicaHtml: `
<h2>Otimização Comercial e Atendimento Unificado</h2>
<p>Elimine o caos de conversas espalhadas e garanta que nenhum lead qualificado fique sem atendimento imediato.</p>

<h3>Recursos do Nosso Ecossistema de CRM</h3>
<ul>
  <li><strong>Caixa de Entrada Omnichannel:</strong> Centralize WhatsApp, Instagram, E-mail e Chat do Site em um painel colaborativo com múltiplos atendentes.</li>
  <li><strong>Pipeline Kanban Dinâmico:</strong> Arraste oportunidades entre fases de negociação com disparo automático de contratos e propostas.</li>
  <li><strong>Assistente de Vendas com IA:</strong> Transcrição instantânea de áudios, geração de resumos de atendimento e sugestão da melhor resposta.</li>
  <li><strong>Follow-up Inteligente:</strong> Reativação automática de clientes e lembretes automáticos para sua equipe comercial.</li>
</ul>
`
  },
  {
    slug: "bots-agentes-inteligencia-artificial",
    titulo: "Desenvolvimento de Bots e Agentes com IA",
    subtitulo: "Atendimento Humanizado, Qualificação e Agendamentos 24 Horas por Dia com Agentes de IA",
    resumoComercial: "Agentes virtuais inteligentes alimentados por modelos de linguagem de última geração, treinados exclusivamente na base de conhecimento da sua empresa.",
    categoria: "IA_AUTOMACAO",
    iconeBadge: "Bot",
    stackTagsJson: JSON.stringify(["LLMs / OpenAI / Anthropic", "LangChain", "RAG Vector DB", "WhatsApp Cloud API", "Function Calling", "Multi-Agent System"]),
    ordemExibicao: 5,
    destaque: true,
    ativo: true,
    metaTitulo: "Agentes Autônomos de IA e Chatbots Avançados - INTERVIA SOLUCOES DE INFORMATICA LTDA",
    metaDescricao: "Agentes de inteligência artificial treinados na base da sua empresa para atendimento 24/7, agendamentos e vendas no WhatsApp.",
    descricaoRicaHtml: `
<h2>Agentes Autônomos de Próxima Geração</h2>
<p>Muito além de robôs de perguntas fixas, criamos <strong>agentes cognitivos inteligentes</strong> capazes de dialogar em linguagem natural, interpretar áudios e executar ações no seu sistema.</p>

<h3>Capacidades dos Nossos Agentes de IA</h3>
<ul>
  <li><strong>Arquitetura RAG com Banco Vetorial:</strong> O agente responde com 100% de fidelidade aos manuais, tabelas de preços e políticas da sua empresa.</li>
  <li><strong>Execução de Tarefas (Function Calling):</strong> O bot consulta estoques, gera links de pagamento, cria agendamentos na agenda e registra o lead no CRM.</li>
  <li><strong>Transbordo Humano Inteligente:</strong> Quando necessário, o bot passa a conversa com o resumo completo para o atendente humano.</li>
  <li><strong>Atendimento 24/7/365:</strong> Respostas em segundos em qualquer dia ou horário, aumentando as chances de conversão imediata.</li>
</ul>
`
  },
  {
    slug: "mineracao-dados-machine-learning",
    titulo: "Mineração de Dados e Machine Learning",
    subtitulo: "Transforme Terabytes de Dados Brutos em Vantagem Competitiva Insuperável",
    resumoComercial: "Modelos preditivos, algoritmos de recomendação, clusterização de clientes e dashboards acionáveis para antecipar tendências e tomar decisões com embasamento estatístico.",
    categoria: "DATA_ML",
    iconeBadge: "Database",
    stackTagsJson: JSON.stringify(["Python", "Pandas", "Scikit-Learn", "TensorFlow/PyTorch", "BigQuery / MySQL", "Pipelines ETL/ELT", "Model Serving REST"]),
    ordemExibicao: 6,
    destaque: false,
    ativo: true,
    metaTitulo: "Mineração de Dados e Machine Learning Aplicado - INTERVIA SOLUCOES DE INFORMATICA LTDA",
    metaDescricao: "Ciência de dados, modelos preditivos de forecasting, algoritmos de recomendação e inteligência analítica para empresas.",
    descricaoRicaHtml: `
<h2>Inteligência Analítica e Decisões Baseadas em Evidências</h2>
<p>Identificamos padrões e correlações ocultas no seu histórico operacional para otimizar preços, prever demandas e reter clientes lucrativos.</p>

<h3>Soluções em Ciência de Dados</h3>
<ul>
  <li><strong>Modelos de Previsão de Demanda (Forecasting):</strong> Antecipe estoques e fluxos de caixa com modelos matemáticos de alta acurácia.</li>
  <li><strong>Clusterização de Clientes (LTV & Churn):</strong> Identifique clientes em risco de cancelamento e grupos de alto valor para ações preventivas.</li>
  <li><strong>Sistemas de Recomendação Customizados:</strong> Aumente o ticket médio do seu e-commerce com sugestões personalizadas de compra.</li>
  <li><strong>Pipelines ETL Resilientes:</strong> Consolidação de dados de múltiplas fontes em Data Warehouses seguros e performáticos.</li>
</ul>
`
  },
  {
    slug: "projetos-tecnologia-sob-demanda",
    titulo: "Projetos de Tecnologia sob Demanda",
    subtitulo: "Engenharia de Software Sênior para Resolver Desafios Complexos e Destravar Gargalos",
    resumoComercial: "Arquitetura de sistemas customizada, modernização de legados, integrações de APIs de alta complexidade e alocação de squads de elite orientados a resultados.",
    categoria: "ENGENHARIA_SOB_DEMANDA",
    iconeBadge: "Code2",
    stackTagsJson: JSON.stringify(["Node.js", "Java", "Ruby", "PHP", "Microservices", "REST & GraphQL", "Database Tuning", "Agile Squads"]),
    ordemExibicao: 7,
    destaque: false,
    ativo: true,
    metaTitulo: "Projetos de Software e Engenharia sob Demanda - INTERVIA SOLUCOES DE INFORMATICA LTDA",
    metaDescricao: "Squads dedicados de engenharia, refatoração de código legado para Clean Code e integrações complexas de APIs.",
    descricaoRicaHtml: `
<h2>Engenharia Dedicada para Grandes Desafios Tecnológicos</h2>
<p>Quando sistemas prontos não atendem a especificidades do seu modelo de negócio ou dívidas técnicas travam a inovação, nossos especialistas assumem o comando.</p>

<h3>Áreas de Atuação Especializada</h3>
<ul>
  <li><strong>Refatoração de Legados para Clean Code:</strong> Transformação de códigos obsoletos em microsserviços modernos, testáveis e escaláveis.</li>
  <li><strong>Integração de APIs Críticas:</strong> Conexão segura com gateways bancários (PIX, Boleto, Cartão), órgãos fiscais, transportadoras e parceiros.</li>
  <li><strong>Otimização de Banco de Dados:</strong> Ajuste de queries pesadas, indexação estratégica e particionamento para suportar milhões de requisições.</li>
  <li><strong>Alocação de Squads Ágeis:</strong> Engenheiros seniores atuando sob metodologia Scrum/Kanban com entregas quinzenais e total visibilidade.</li>
</ul>
`
  },
  {
    slug: "deploy-devops-infraestrutura-nuvem",
    titulo: "Deploy, DevOps e Infraestrutura em Nuvem",
    subtitulo: "Infraestrutura em Nuvem Inquebrável, Segura e com Custos Rigorosamente Otimizados",
    resumoComercial: "Arquitetura cloud-native, orquestração de contêineres, pipelines CI/CD automatizados e monitoramento 24/7 com proteção contra falhas e ataques.",
    categoria: "DEVOPS_CLOUD",
    iconeBadge: "Cloud",
    stackTagsJson: JSON.stringify(["AWS", "Google Cloud (GCP)", "Microsoft Azure", "Docker", "Kubernetes", "Terraform (IaC)", "CI/CD Actions", "FinOps"]),
    ordemExibicao: 8,
    destaque: false,
    ativo: true,
    metaTitulo: "DevOps, Nuvem e Deploy Automatizado (AWS, GCP, Azure) - INTERVIA SOLUCOES DE INFORMATICA LTDA",
    metaDescricao: "Arquitetura cloud-native, orquestração Docker/Kubernetes, esteiras CI/CD com zero downtime e auditoria FinOps.",
    descricaoRicaHtml: `
<h2>Infraestrutura Elástica, Segura e com Alta Disponibilidade</h2>
<p>Projetamos e mantemos ambientes em nuvem na AWS, Google Cloud Platform (GCP) e Microsoft Azure com foco em disponibilidade 99.99% e custo-benefício estrito.</p>

<h3>Práticas e Ferramentas DevOps</h3>
<ul>
  <li><strong>Infraestrutura como Código (IaC):</strong> Provisionamento reproduzível e seguro de ambientes utilizando Terraform e Ansible.</li>
  <li><strong>Conteinerização & Orquestração:</strong> Empacotamento com Docker e orquestração escalável com Kubernetes (EKS / GKE / AKS).</li>
  <li><strong>Esteiras CI/CD com Zero Downtime:</strong> Deploys automáticos após aprovação em testes unitários e de integração, sem indisponibilidade.</li>
  <li><strong>Auditoria FinOps:</strong> Otimização rigorosa de instâncias, bancos gerenciados e tráfego para reduzir a fatura de nuvem em até 40%.</li>
</ul>
`
  }
];

async function seed() {
  console.log("Iniciando seed dos 8 Serviços Oficiais da INTERVIA SOLUCOES DE INFORMATICA LTDA...");

  for (const s of servicosOficiais) {
    const servicoExistente = await prisma.servicoPrestado.findUnique({
      where: { slug: s.slug }
    });

    if (servicoExistente) {
      await prisma.servicoPrestado.update({
        where: { slug: s.slug },
        data: {
          titulo: s.titulo,
          subtitulo: s.subtitulo,
          resumoComercial: s.resumoComercial,
          categoria: s.categoria,
          iconeBadge: s.iconeBadge,
          stackTagsJson: s.stackTagsJson,
          ordemExibicao: s.ordemExibicao,
          destaque: s.destaque,
          ativo: s.ativo,
          metaTitulo: s.metaTitulo,
          metaDescricao: s.metaDescricao,
          descricaoRicaHtml: s.descricaoRicaHtml
        }
      });
      console.log(`[UPDATE] Serviço atualizado: ${s.titulo}`);
    } else {
      await prisma.servicoPrestado.create({
        data: s
      });
      console.log(`[INSERT] Serviço criado: ${s.titulo}`);
    }
  }

  // Seeding de alguns eventos analíticos iniciais para validação imediata do dashboard de analytics
  const totalLogs = await prisma.servicoTelemetriaLog.count();
  if (totalLogs === 0) {
    console.log("Gerando telemetria inicial de teste para visualizações e cliques...");
    const servicos = await prisma.servicoPrestado.findMany({ select: { id: true } });
    
    for (const serv of servicos) {
      // 15 visualizações simuladas
      for (let i = 0; i < 15; i++) {
        await prisma.servicoTelemetriaLog.create({
          data: {
            servicoId: serv.id,
            tipoEvento: "VISUALIZACAO",
            ipAnonimizado: "127.0.0.0",
            origemCta: "GRADE_SERVICOS_HOME",
            userAgent: "Mozilla/5.0 (Windows NT 10.0; Win64; x64)",
          }
        });
      }
      // 3 cliques simulados
      for (let i = 0; i < 3; i++) {
        await prisma.servicoTelemetriaLog.create({
          data: {
            servicoId: serv.id,
            tipoEvento: "CLIQUE_CTA",
            ipAnonimizado: "127.0.0.0",
            origemCta: "BOTAO_SOLICITAR_PROPOSTA",
            userAgent: "Mozilla/5.0 (Windows NT 10.0; Win64; x64)",
          }
        });
      }
    }
    console.log("Telemetria inicial criada com sucesso!");
  }

  console.log("Seed de Serviços e Telemetria concluído com sucesso!");
}

seed()
  .catch((e) => {
    console.error("Erro durante o seed de serviços:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
