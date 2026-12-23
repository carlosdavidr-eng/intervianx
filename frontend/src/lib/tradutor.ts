"use client";

export type IdiomaSuportado = "pt" | "en" | "es" | "de";

export const CONFIG_TRADUTOR = {
  idiomaPadrao: "pt" as IdiomaSuportado,
  idiomasSuportados: ["pt", "en", "es", "de"] as IdiomaSuportado[],
  chaveStorage: "intervia_idioma_selecionado",
};

/**
 * Dicionário Instantâneo para Tradução Imediata no Frontend (0ms de latência)
 * Atua em conjunto com o Google Translate Element para traduzir toda a interface
 * instantaneamente no clique (Inglês, Espanhol e Alemão), mesmo que o script externo
 * sofra atraso de rede ou adblock.
 */
export const DICIONARIO: Record<"en" | "es" | "de", Record<string, string>> = {
  en: {
    // Menu e Cabeçalho
    "Início": "Home",
    "Serviços": "Services",
    "Projetos": "Projects",
    "Blog": "Blog",
    "Money": "Money",
    "Simulador Financeiro": "Financial Simulator",
    "Falar Conosco": "Contact Us",
    "Fale Conosco": "Contact Us",
    "Fechar menu": "Close menu",
    "Abrir menu": "Open menu",
    "Idioma / Language": "Language",

    // Hero & Home
    "Engenharia Digital de Alta Performance • 2026": "High-Performance Digital Engineering • 2026",
    "Construímos soluções digitais que": "We build digital solutions that",
    "lideram o futuro": "lead the future",
    "Desenvolvemos aplicações web ultrarrápidas, aplicativos mobile nativos e ecossistemas inteligentes sob medida. Da estratégia ao deploy com tecnologia de ponta.":
      "We develop ultra-fast web applications, native mobile apps, and custom intelligent ecosystems. From strategy to deployment with cutting-edge technology.",
    "Iniciar Projeto": "Start Project",
    "Explorar Cases": "Explore Case Studies",
    "Projetos Entregues": "Delivered Projects",
    "Disponibilidade & SLA": "Uptime & SLA",
    "Mais Velocidade & SEO": "Faster Speed & SEO",
    "Suporte Especializado": "Specialized Support",
    "Tecnologia de Classe Mundial Confiada por Empresas Inovadoras":
      "World-Class Technology Trusted by Innovative Companies",
    "Nosso Portfólio de Serviços": "Our Services Portfolio",
    "Engenharia completa para impulsionar": "Complete engineering to boost",
    "sua empresa": "your business",
    "Cobrimos todo o ciclo de vida do seu software com arquiteturas modernas, escaláveis e seguras.":
      "We cover your entire software lifecycle with modern, scalable, and secure architectures.",
    "Desenvolvimento Web & Portais de Alta Performance":
      "Web Development & High-Performance Portals",
    "Construímos portais corporativos, e-commerces, sistemas SPA/SSR e painéis administrativos com Next.js, React e Node.js. Garantia de carregamento instantâneo, SEO agressivo e conformidade técnica.":
      "We build corporate portals, e-commerce platforms, SPA/SSR systems, and admin dashboards with Next.js, React, and Node.js. Guaranteed instant loading, aggressive SEO, and technical compliance.",
    "Aplicativos Mobile": "Mobile Applications",
    "Apps nativos e híbridos para iOS e Android com interfaces fluidas, notificações em tempo real e experiência de usuário imersiva.":
      "Native and hybrid apps for iOS and Android with fluid interfaces, real-time notifications, and an immersive user experience.",
    "Inteligência Artificial & Gemini": "Artificial Intelligence & Gemini",
    "Integração de modelos generativos do Google Gemini, automação de fluxos de trabalho, análise de documentos e chatbots inteligentes.":
      "Integration of Google Gemini generative models, workflow automation, document analysis, and intelligent chatbots.",
    "Automação": "Automation",
    "Arquitetura Cloud & DevSecOps": "Cloud Architecture & DevSecOps",
    "Consultoria especializada em infraestrutura em nuvem, migrações seguras, auditoria de segurança (Pentest), proteção contra OWASP Top 10 e deploy contínuo na Hostinger, AWS e GCP.":
      "Specialized consulting in cloud infrastructure, secure migrations, security audits (Pentest), OWASP Top 10 protection, and continuous deployment on Hostinger, AWS, and GCP.",
    "Metodologia & Excelência": "Methodology & Excellence",
    "Mais que linhas de código,": "More than lines of code,",
    "geramos resultados": "we drive results",
    "PILAR 01": "PILLAR 01",
    "PILAR 02": "PILAR 02",
    "PILAR 03": "PILAR 03",
    "Engenharia de Elite": "Elite Engineering",
    "Utilizamos as ferramentas e frameworks mais avançados do mercado em 2026, garantindo estabilidade, segurança e escalabilidade.":
      "We use the most advanced tools and frameworks on the market in 2026, ensuring stability, security, and scalability.",
    "Design Centrado na Conversão": "Conversion-Centered Design",
    "Cada detalhe visual, botão e fluxo de navegação é desenhado para maximizar a conversão de visitantes em clientes fiéis.":
      "Every visual detail, button, and navigation flow is designed to maximize converting visitors into loyal customers.",
    "Compromisso Pós-Deploy": "Post-Deploy Commitment",
    "Garantimos acompanhamento contínuo, monitoramento preventivo 24/7 e atualizações de segurança constantes.":
      "We guarantee continuous follow-up, 24/7 preventive monitoring, and constant security updates.",
    "Vamos Trabalhar Juntos": "Let's Work Together",
    "Pronto para transformar sua presença digital?":
      "Ready to transform your digital presence?",
    "Agende uma consultoria sem compromisso para analisarmos seu projeto e apresentarmos a melhor solução técnica e comercial.":
      "Schedule a no-obligation consultation so we can analyze your project and present the best technical and commercial solution.",
    "Solicitar Orçamento Gratuito": "Request a Free Quote",
    "Falar no WhatsApp": "Chat on WhatsApp",

    // Rodapé
    "Engenharia de software de alta performance, produtos digitais escaláveis e soluções sob medida para empresas em crescimento.":
      "High-performance software engineering, scalable digital products, and custom solutions for growing businesses.",
    "Navegação": "Navigation",
    "Serviços & Soluções": "Services & Solutions",
    "Projetos & Cases": "Projects & Case Studies",
    "Artigos do Blog": "Blog Articles",
    "Money & Economia": "Money & Economy",
    "Especialidades": "Specialties",
    "Desenvolvimento Web Moderno": "Modern Web Development",
    "Aplicativos Mobile & Enterprise": "Mobile & Enterprise Apps",
    "Gestão de Tráfego & Performance": "Traffic & Performance Management",
    "CRM com Chat e IA Integrada": "CRM with Integrated Chat & AI",
    "DevOps & Infraestrutura Nuvem": "DevOps & Cloud Infrastructure",
    "Atendimento Oficial": "Official Support",
    "Privacidade": "Privacy",
    "Política de Privacidade": "Privacy Policy",
    "Termos Legais": "Legal Terms",
    "Termos e Condições": "Terms & Conditions",
    "Rastreamento": "Tracking",
    "Política de Cookies": "Cookie Policy",
    "Segurança": "Security",
    "Segurança da Informação": "Information Security",
    "Canal do Titular": "Data Subject Portal",
    "Todos os direitos reservados.": "All rights reserved.",
    "Sincronizando...": "Synchronizing...",
    "DPO Suporte": "DPO Support",

    // Página de Serviços
    "Engenharia de Software de Alta Performance • Padrão Tecnológico 2026":
      "High-Performance Software Engineering • 2026 Tech Standard",
    "Soluções Tecnológicas que Transformam e": "Technology Solutions that Transform and",
    "Escalam Empresas": "Scale Businesses",
    "Solicitar Proposta Técnica": "Request Technical Proposal",
    "Falar com Especialista": "Talk to a Specialist",
    "Criação de Aplicativos Web (Web Apps Modernos)":
      "Web Application Development (Modern Web Apps)",
    "Plataformas Web Ultrarrápidas, Escaláveis e Preparadas para Milhões de Acessos":
      "Ultra-Fast, Scalable Web Platforms Ready for Millions of Users",
    "Transformamos fluxos complexos de negócios em aplicações web modernas (SPAs/PWAs) de alta disponibilidade.":
      "We transform complex business workflows into high-availability modern web applications (SPAs/PWAs).",
    "Sistemas Móveis e Corporativos de Missão Crítica com Resiliência Militar":
      "Mission-Critical Mobile and Enterprise Systems with Military-Grade Resilience",
    "Aplicativos nativos e multiplataforma de alta fidelidade visual com sincronização offline-first.":
      "High-fidelity native and cross-platform apps with offline-first synchronization.",
    "Gestão de Tráfego Pago de Alta Performance":
      "High-Performance Paid Traffic Management",
    "Aquisição Massiva de Leads Qualificados e Escala Preditiva de ROAS":
      "Massive Acquisition of Qualified Leads and Predictive ROAS Scaling",
    "Estratégias de mídia paga data-driven com testes A/B contínuos e rastreamento via API de Conversões (CAPI).":
      "Data-driven paid media strategies with continuous A/B testing and Conversions API (CAPI) tracking.",
    "CRM Inteligente com Chat e IA Integrada":
      "Intelligent CRM with Integrated Chat & AI",
    "Centralize Atendimentos, Elimine Perdas de Negócios e Venda no Piloto Automático":
      "Centralize Customer Service, Eliminate Lost Deals, and Sell on Autopilot",
    "Plataforma comercial com Kanban de oportunidades e assistência preditiva de fechamento com IA.":
      "Commercial platform with opportunity Kanban and predictive AI closing assistance.",
    "Desenvolvimento de Bots e Agentes com IA":
      "AI Bots & Autonomous Agents Development",
    "Atendimento Humanizado, Qualificação e Agendamentos 24 Horas por Dia com Agentes de IA":
      "Humanized Support, Lead Qualification, and 24/7 Scheduling with AI Agents",
    "Agentes virtuais inteligentes treinados exclusivamente na base de conhecimento da sua empresa.":
      "Intelligent virtual agents trained exclusively on your company's knowledge base.",

    // Página de Contato
    "Atendimento Consultivo Especializado": "Specialized Consultative Support",
    "Vamos construir algo": "Let's build something",
    "extraordinário": "extraordinary",
    "Conte-nos sobre seu projeto ou necessidade tecnológica. Desenvolvemos propostas detalhadas e sem compromisso.":
      "Tell us about your project or technology needs. We craft detailed, no-obligation proposals.",
    "Canais Diretos": "Direct Channels",
    "WhatsApp Comercial": "Business WhatsApp",
    "E-mail Direto": "Direct Email",
    "Localização": "Location",
    "Mato Grosso / Brasil (Atendimento Nacional)": "Mato Grosso / Brazil (Nationwide & Global Service)",
    "Nome Completo": "Full Name",
    "Seu nome completo": "Your full name",
    "E-mail Corporativo": "Corporate Email",
    "seu@email.com.br": "your@email.com",
    "Telefone / WhatsApp": "Phone / WhatsApp",
    "Empresa / Organização": "Company / Organization",
    "Nome da sua empresa": "Your company name",
    "Serviço de Interesse": "Service of Interest",
    "Mensagem / Escopo do Projeto": "Message / Project Scope",
    "Enviar Mensagem": "Send Message",
    "Enviando...": "Sending...",

    // Página Money & Economia
    "Central de Inteligência Financeira & Mercado de Capitais":
      "Financial Intelligence & Capital Markets Hub",
    "DÓLAR (USD)": "US DOLLAR (USD)",
    "EURO (EUR)": "EURO (EUR)",
    "BITCOIN (BTC)": "BITCOIN (BTC)",
    "SELIC META": "SELIC TARGET",

    // Admin
    "Sair do Painel": "Sign Out",
    "Leads do Chat (CRM)": "Chat Leads (CRM)",
    "Serviços Prestados": "Provided Services",
    "Analytics de Serviços": "Services Analytics",
    "Políticas & LGPD": "Policies & LGPD",
    "Demandas LGPD (Art. 18)": "LGPD Requests (Art. 18)",
    "Canais de Atendimento": "Support Channels",
    "Páginas": "Pages",
    "Artigos": "Articles",
    "Categorias": "Categories",
    "Contatos": "Contacts",
    "Usuários": "Users",
    "Sessões & Dispositivos": "Sessions & Devices",
    "Trilha de Auditoria": "Audit Trail",
    "Meu Perfil": "My Profile",
    "Configurações": "Settings",

    // Blog & Google News Ao Vivo
    "Feed Ao Vivo • Google News Tecnologia & IA": "Live Feed • Google News Technology & AI",
    "Notícias que": "News that",
    "impulsionam o futuro": "drives the future",
    "Acompanhe em tempo real as últimas notícias de tecnologia, inteligência artificial, engenharia de software e cibersegurança atualizadas diretamente do Google News.":
      "Follow real-time breaking news on technology, artificial intelligence, software engineering, and cybersecurity updated directly from Google News.",
    "Todas": "All",
    "Inteligência Artificial": "Artificial Intelligence",
    "Engenharia Web & Cloud": "Web & Cloud Engineering",
    "Segurança & DevSecOps": "Security & DevSecOps",
    "Mobile & Apps": "Mobile & Apps",
    "Tecnologia & Inovação": "Technology & Innovation",
    "Google News • Ao Vivo": "Google News • Live",
    "Atualizando...": "Refreshing...",
    "Atualizar Notícias": "Refresh News",
    "Destaque Agora": "Featured Now",
    "Notícia em Destaque": "Featured News",
    "Ler análise": "Read analysis",
    "Fonte original": "Original source",
    "Ler notícia": "Read news",
    "Fechar leitura": "Close reader",
    "Abrir Fonte Original no Google News": "Open Original Source on Google News",
    "Compartilhar no WhatsApp": "Share on WhatsApp",
    "Mantenha-se Conectado": "Stay Connected",
    "Quer acelerar a transformação digital da sua empresa?":
      "Want to accelerate your company's digital transformation?",
    "Converse com nossa equipe para descobrir como podemos aplicar as tecnologias mais recentes no seu negócio.":
      "Talk to our team to discover how we can apply the latest technologies to your business.",
    "Iniciar Conversa": "Start Conversation",
    "Voltar para todas as notícias": "Back to all news",
    "Ver Fonte Original no Google News": "View Original Source on Google News",
    "Radar Estadual • Ao Vivo no Google News": "State Radar • Live on Google News",
    "Notícias Destaques do Estado de Mato Grosso": "Featured News from Mato Grosso State",
    "Economia, infraestrutura, agronegócio, tecnologia e acontecimentos atualizados em Mato Grosso.":
      "Economy, infrastructure, agribusiness, technology, and breaking news in Mato Grosso.",
    "Ver todas de Mato Grosso": "View all Mato Grosso news",
    "Destaque Mato Grosso": "Mato Grosso Highlight",
    "Ler matéria de Mato Grosso": "Read Mato Grosso story",
    "Vale do Araguaia • Ao Vivo no Google News": "Araguaia Valley • Live on Google News",
    "Notícias da Cidade de Barra do Garças": "News from Barra do Garças City",
    "Acontecimentos locais, turismo, comércio, desenvolvimento regional e novidades de Barra do Garças - MT.":
      "Local events, tourism, commerce, regional development, and breaking news from Barra do Garças - MT.",
    "Ver todas de Barra do Garças": "View all Barra do Garças news",
    "Destaque Barra do Garças": "Barra do Garças Highlight",
    "Ler matéria de Barra do Garças": "Read Barra do Garças story",
    "Radar Tech Global & Brasil": "Global & Brazil Tech Radar",
    "Últimas Notícias de Tecnologia, IA & Engenharia": "Latest Technology, AI & Engineering News",

    // Agronegócio & Commodities (/money)
    "Agronegócio & Commodities": "Agribusiness & Commodities",
    "Terminal Agronegócio & Commodities • CEPEA / IMEA-MT / B3 / CBOT":
      "Agribusiness & Commodities Terminal • CEPEA / IMEA-MT / B3 / CBOT",
    "Cotações do Agronegócio: Boi Gordo & Grãos":
      "Agribusiness Quotes: Live Cattle & Grains",
    "Selecione a Praça de Cotação:": "Select Market Plaza:",
    "Mato Grosso (IMEA)": "Mato Grosso (IMEA)",
    "Barra do Garças / Araguaia": "Barra do Garças / Araguaia",
    "CEPEA / B3 Nacional": "CEPEA / B3 National",
    "Todas as Commodities": "All Commodities",
    "Pecuária (Boi & Bezerro)": "Livestock (Cattle & Calf)",
    "Grãos (Soja, Milho, Arroz, Feijão)": "Grains (Soy, Corn, Rice, Beans)",
    "Café & Algodão": "Coffee & Cotton",
    "Atualizar Cotações Agro": "Refresh Agro Quotes",
    "Arroba do Boi Gordo": "Fed Cattle (Arroba @ 15kg)",
    "Soja em Grão (Saca 60 kg)": "Soybeans (60 kg Bag)",
    "Milho Comercial (Saca 60 kg)": "Corn (60 kg Bag)",
    "Arroz em Casca (Saca 50 kg)": "Paddy Rice (50 kg Bag)",
    "Café Arábica Tipo 6 (Saca 60 kg)": "Arabica Coffee Type 6 (60 kg Bag)",
    "Feijão Carioca Nota 9 (Saca 60 kg)": "Carioca Beans Grade 9 (60 kg Bag)",
    "Algodão em Pluma (@ 15 kg)": "Cotton Lint (Arroba @ 15kg)",
    "Bezerro Nelore Reposição (Cab.)": "Nelore Feeder Calf (Head)",
    "Calculadora do Produtor Rural & Barter": "Rural Producer & Barter Calculator",
    "Simulador de Venda de Safra, Lote de Boi Gordo e Relação de Troca":
      "Crop Sale, Cattle Lot & Barter Ratio Simulator",
    "Valor Bruto Estimado (R$)": "Estimated Gross Value (BRL)",
    "Equivalente em Dólar (US$)": "US Dollar Equivalent (USD)",
    "Poder de Troca (Barter)": "Barter Purchasing Power",
  },
  es: {
    // Menu e Cabeçalho
    "Início": "Inicio",
    "Serviços": "Servicios",
    "Projetos": "Proyectos",
    "Blog": "Blog",
    "Money": "Money",
    "Simulador Financeiro": "Simulador Financiero",
    "Falar Conosco": "Contáctenos",
    "Fale Conosco": "Contáctenos",
    "Fechar menu": "Cerrar menú",
    "Abrir menu": "Abrir menú",
    "Idioma / Language": "Idioma",

    // Hero & Home
    "Engenharia Digital de Alta Performance • 2026": "Ingeniería Digital de Alto Rendimiento • 2026",
    "Construímos soluções digitais que": "Construimos soluciones digitales que",
    "lideram o futuro": "lideran el futuro",
    "Desenvolvemos aplicações web ultrarrápidas, aplicativos mobile nativos e ecossistemas inteligentes sob medida. Da estratégia ao deploy com tecnologia de ponta.":
      "Desarrollamos aplicaciones web ultrarrápidas, aplicaciones móviles nativas y ecosistemas inteligentes a medida. De la estrategia al despliegue con tecnología de punta.",
    "Iniciar Projeto": "Iniciar Proyecto",
    "Explorar Cases": "Explorar Casos",
    "Projetos Entregues": "Proyectos Entregados",
    "Disponibilidade & SLA": "Disponibilidad y SLA",
    "Mais Velocidade & SEO": "Más Velocidad y SEO",
    "Suporte Especializado": "Soporte Especializado",
    "Tecnologia de Classe Mundial Confiada por Empresas Inovadoras":
      "Tecnología de Clase Mundial Confiada por Empresas Innovadoras",
    "Nosso Portfólio de Serviços": "Nuestro Portafolio de Servicios",
    "Engenharia completa para impulsionar": "Ingeniería completa para impulsar",
    "sua empresa": "su empresa",
    "Cobrimos todo o ciclo de vida do seu software com arquiteturas modernas, escaláveis e seguras.":
      "Cubrimos todo el ciclo de vida de su software con arquitecturas modernas, escalables y seguras.",
    "Desenvolvimento Web & Portais de Alta Performance":
      "Desarrollo Web y Portales de Alto Rendimiento",
    "Construímos portais corporativos, e-commerces, sistemas SPA/SSR e painéis administrativos com Next.js, React e Node.js. Garantia de carregamento instantâneo, SEO agressivo e conformidade técnica.":
      "Construimos portales corporativos, comercios electrónicos, sistemas SPA/SSR y paneles administrativos con Next.js, React y Node.js. Garantía de carga instantánea, SEO agresivo y cumplimiento técnico.",
    "Aplicativos Mobile": "Aplicaciones Móviles",
    "Apps nativos e híbridos para iOS e Android com interfaces fluidas, notificações em tempo real e experiência de usuário imersiva.":
      "Apps nativas e híbridas para iOS y Android con interfaces fluidas, notificaciones en tiempo real y una experiencia de usuario inmersiva.",
    "Inteligência Artificial & Gemini": "Inteligencia Artificial y Gemini",
    "Integração de modelos generativos do Google Gemini, automação de fluxos de trabalho, análise de documentos e chatbots inteligentes.":
      "Integración de modelos generativos de Google Gemini, automatización de flujos de trabajo, análisis de documentos y chatbots inteligentes.",
    "Automação": "Automatización",
    "Arquitetura Cloud & DevSecOps": "Arquitectura Cloud y DevSecOps",
    "Consultoria especializada em infraestrutura em nuvem, migrações seguras, auditoria de segurança (Pentest), proteção contra OWASP Top 10 e deploy contínuo na Hostinger, AWS e GCP.":
      "Consultoría especializada en infraestructura en la nube, migraciones seguras, auditoría de seguridad (Pentest), protección contra OWASP Top 10 y despliegue continuo en Hostinger, AWS y GCP.",
    "Metodologia & Excelência": "Metodología y Excelencia",
    "Mais que linhas de código,": "Más que líneas de código,",
    "geramos resultados": "generamos resultados",
    "PILAR 01": "PILAR 01",
    "PILAR 02": "PILAR 02",
    "PILAR 03": "PILAR 03",
    "Engenharia de Elite": "Ingeniería de Élite",
    "Utilizamos as ferramentas e frameworks mais avançados do mercado em 2026, garantindo estabilidade, segurança e escalabilidade.":
      "Utilizamos las herramientas y frameworks más avanzados del mercado en 2026, garantizando estabilidad, seguridad y escalabilidad.",
    "Design Centrado na Conversão": "Diseño Centrado en la Conversión",
    "Cada detalhe visual, botão e fluxo de navegação é desenhado para maximizar a conversão de visitantes em clientes fiéis.":
      "Cada detalle visual, botón y flujo de navegación está diseñado para maximizar la conversión de visitantes en clientes fieles.",
    "Compromisso Pós-Deploy": "Compromiso Post-Despliegue",
    "Garantimos acompanhamento contínuo, monitoramento preventivo 24/7 e atualizações de segurança constantes.":
      "Garantizamos seguimiento continuo, monitoreo preventivo 24/7 y actualizaciones de seguridad constantes.",
    "Vamos Trabalhar Juntos": "Trabajemos Juntos",
    "Pronto para transformar sua presença digital?":
      "¿Listo para transformar su presencia digital?",
    "Agende uma consultoria sem compromisso para analisarmos seu projeto e apresentarmos a melhor solução técnica e comercial.":
      "Agende una consultoría sin compromiso para analizar su proyecto y presentar la mejor solución técnica y comercial.",
    "Solicitar Orçamento Gratuito": "Solicitar Presupuesto Gratuito",
    "Falar no WhatsApp": "Hablar por WhatsApp",

    // Rodapé
    "Engenharia de software de alta performance, produtos digitais escaláveis e soluções sob medida para empresas em crescimento.":
      "Ingeniería de software de alto rendimiento, productos digitales escalables y soluciones a medida para empresas en crecimiento.",
    "Navegação": "Navegación",
    "Serviços & Soluções": "Servicios y Soluciones",
    "Projetos & Cases": "Proyectos y Casos",
    "Artigos do Blog": "Artículos del Blog",
    "Money & Economia": "Money y Economía",
    "Especialidades": "Especialidades",
    "Desenvolvimento Web Moderno": "Desarrollo Web Moderno",
    "Aplicativos Mobile & Enterprise": "Aplicaciones Móviles y Enterprise",
    "Gestão de Tráfego & Performance": "Gestión de Tráfico y Rendimiento",
    "CRM com Chat e IA Integrada": "CRM con Chat e IA Integrada",
    "DevOps & Infraestrutura Nuvem": "DevOps e Infraestructura en la Nube",
    "Atendimento Oficial": "Atención Oficial",
    "Privacidade": "Privacidad",
    "Política de Privacidade": "Política de Privacidad",
    "Termos Legais": "Términos Legales",
    "Termos e Condições": "Términos y Condiciones",
    "Rastreamento": "Seguimiento",
    "Política de Cookies": "Política de Cookies",
    "Segurança": "Seguridad",
    "Segurança da Informação": "Seguridad de la Información",
    "Canal do Titular": "Canal del Titular",
    "Todos os direitos reservados.": "Todos los derechos reservados.",
    "Sincronizando...": "Sincronizando...",
    "DPO Suporte": "Soporte DPO",

    // Página de Serviços
    "Engenharia de Software de Alta Performance • Padrão Tecnológico 2026":
      "Ingeniería de Software de Alto Rendimiento • Estándar Tecnológico 2026",
    "Soluções Tecnológicas que Transformam e": "Soluciones Tecnológicas que Transforman y",
    "Escalam Empresas": "Escalan Empresas",
    "Solicitar Proposta Técnica": "Solicitar Propuesta Técnica",
    "Falar com Especialista": "Hablar con un Especialista",
    "Criação de Aplicativos Web (Web Apps Modernos)":
      "Creación de Aplicaciones Web (Web Apps Modernas)",
    "Plataformas Web Ultrarrápidas, Escaláveis e Preparadas para Milhões de Acessos":
      "Plataformas Web Ultrarrápidas, Escalables y Preparadas para Millones de Accesos",
    "Transformamos fluxos complexos de negócios em aplicações web modernas (SPAs/PWAs) de alta disponibilidade.":
      "Transformamos flujos complejos de negocios en aplicaciones web modernas (SPAs/PWAs) de alta disponibilidad.",
    "Sistemas Móveis e Corporativos de Missão Crítica com Resiliência Militar":
      "Sistemas Móviles y Corporativos de Misión Crítica con Resiliencia Militar",
    "Aplicativos nativos e multiplataforma de alta fidelidade visual com sincronização offline-first.":
      "Aplicaciones nativas y multiplataforma de alta fidelidad visual con sincronización offline-first.",
    "Gestão de Tráfego Pago de Alta Performance":
      "Gestión de Tráfico Pago de Alto Rendimiento",
    "Aquisição Massiva de Leads Qualificados e Escala Preditiva de ROAS":
      "Adquisición Masiva de Leads Calificados y Escala Predictiva de ROAS",
    "Estratégias de mídia paga data-driven com testes A/B contínuos e rastreamento via API de Conversões (CAPI).":
      "Estrategias de medios pagos basadas en datos con pruebas A/B continuas y seguimiento mediante API de Conversiones (CAPI).",
    "CRM Inteligente com Chat e IA Integrada":
      "CRM Inteligente con Chat e IA Integrada",
    "Centralize Atendimentos, Elimine Perdas de Negócios e Venda no Piloto Automático":
      "Centralice la Atención, Elimine Pérdidas de Negocios y Venda en Piloto Automático",
    "Plataforma comercial com Kanban de oportunidades e assistência preditiva de fechamento com IA.":
      "Plataforma comercial con Kanban de oportunidades y asistencia predictiva de cierre con IA.",
    "Desenvolvimento de Bots e Agentes com IA":
      "Desarrollo de Bots y Agentes con IA",
    "Atendimento Humanizado, Qualificação e Agendamentos 24 Horas por Dia com Agentes de IA":
      "Atención Humanizada, Calificación y Agendamientos las 24 Horas con Agentes de IA",
    "Agentes virtuais inteligentes treinados exclusivamente na base de conhecimento da sua empresa.":
      "Agentes virtuales inteligentes entrenados exclusivamente en la base de conocimientos de su empresa.",

    // Página de Contato
    "Atendimento Consultivo Especializado": "Atención Consultiva Especializada",
    "Vamos construir algo": "Construyamos algo",
    "extraordinário": "extraordinario",
    "Conte-nos sobre seu projeto ou necessidade tecnológica. Desenvolvemos propostas detalhadas e sem compromisso.":
      "Cuéntenos sobre su proyecto o necesidad tecnológica. Desarrollamos propuestas detalladas y sin compromiso.",
    "Canais Diretos": "Canales Directos",
    "WhatsApp Comercial": "WhatsApp Comercial",
    "E-mail Direto": "Correo Directo",
    "Localização": "Ubicación",
    "Mato Grosso / Brasil (Atendimento Nacional)": "Mato Grosso / Brasil (Atención Nacional e Internacional)",
    "Nome Completo": "Nombre Completo",
    "Seu nome completo": "Su nombre completo",
    "E-mail Corporativo": "Correo Corporativo",
    "seu@email.com.br": "su@correo.com",
    "Telefone / WhatsApp": "Teléfono / WhatsApp",
    "Empresa / Organização": "Empresa / Organización",
    "Nome da sua empresa": "Nombre de su empresa",
    "Serviço de Interesse": "Servicio de Interés",
    "Mensagem / Escopo do Projeto": "Mensaje / Alcance del Proyecto",
    "Enviar Mensagem": "Enviar Mensaje",
    "Enviando...": "Enviando...",

    // Página Money & Economia
    "Central de Inteligência Financeira & Mercado de Capitais":
      "Central de Inteligencia Financiera y Mercado de Capitales",
    "DÓLAR (USD)": "DÓLAR (USD)",
    "EURO (EUR)": "EURO (EUR)",
    "BITCOIN (BTC)": "BITCOIN (BTC)",
    "SELIC META": "META SELIC",

    // Admin
    "Sair do Painel": "Salir del Panel",
    "Leads do Chat (CRM)": "Leads del Chat (CRM)",
    "Serviços Prestados": "Servicios Prestados",
    "Analytics de Serviços": "Analítica de Servicios",
    "Políticas & LGPD": "Políticas y LGPD",
    "Demandas LGPD (Art. 18)": "Solicitudes LGPD (Art. 18)",
    "Canais de Atendimento": "Canales de Atención",
    "Páginas": "Páginas",
    "Artigos": "Artículos",
    "Categorias": "Categorías",
    "Contatos": "Contactos",
    "Usuários": "Usuarios",
    "Sessões & Dispositivos": "Sesiones y Dispositivos",
    "Trilha de Auditoria": "Pista de Auditoría",
    "Meu Perfil": "Mi Perfil",
    "Configurações": "Configuraciones",

    // Blog & Google News Ao Vivo
    "Feed Ao Vivo • Google News Tecnologia & IA": "Feed en Vivo • Google News Tecnología e IA",
    "Notícias que": "Noticias que",
    "impulsionam o futuro": "impulsan el futuro",
    "Acompanhe em tempo real as últimas notícias de tecnologia, inteligência artificial, engenharia de software e cibersegurança atualizadas diretamente do Google News.":
      "Siga en tiempo real las últimas noticias de tecnología, inteligencia artificial, ingeniería de software y ciberseguridad actualizadas directamente desde Google News.",
    "Todas": "Todas",
    "Inteligência Artificial": "Inteligencia Artificial",
    "Engenharia Web & Cloud": "Ingeniería Web y Cloud",
    "Segurança & DevSecOps": "Seguridad y DevSecOps",
    "Mobile & Apps": "Móvil y Apps",
    "Tecnologia & Inovação": "Tecnología e Innovación",
    "Google News • Ao Vivo": "Google News • En Vivo",
    "Atualizando...": "Actualizando...",
    "Atualizar Notícias": "Actualizar Noticias",
    "Destaque Agora": "Destacado Ahora",
    "Notícia em Destaque": "Noticia Destacada",
    "Ler análise": "Leer análisis",
    "Fonte original": "Fuente original",
    "Ler notícia": "Leer noticia",
    "Fechar leitura": "Cerrar lectura",
    "Abrir Fonte Original no Google News": "Abrir Fuente Original en Google News",
    "Compartilhar no WhatsApp": "Compartir en WhatsApp",
    "Mantenha-se Conectado": "Manténgase Conectado",
    "Quer acelerar a transformação digital da sua empresa?":
      "¿Quiere acelerar la transformación digital de su empresa?",
    "Converse com nossa equipe para descobrir como podemos aplicar as tecnologias mais recentes no seu negócio.":
      "Hable con nuestro equipo para descubrir cómo podemos aplicar las tecnologías más recientes en su negocio.",
    "Iniciar Conversa": "Iniciar Conversación",
    "Voltar para todas as notícias": "Volver a todas las noticias",
    "Ver Fonte Original no Google News": "Ver Fuente Original en Google News",
    "Radar Estadual • Ao Vivo no Google News": "Radar Estatal • En Vivo en Google News",
    "Notícias Destaques do Estado de Mato Grosso": "Noticias Destacadas del Estado de Mato Grosso",
    "Economia, infraestrutura, agronegócio, tecnologia e acontecimentos atualizados em Mato Grosso.":
      "Economía, infraestructura, agronegocios, tecnología y acontecimientos actualizados en Mato Grosso.",
    "Ver todas de Mato Grosso": "Ver todas las de Mato Grosso",
    "Destaque Mato Grosso": "Destacado Mato Grosso",
    "Ler matéria de Mato Grosso": "Leer noticia de Mato Grosso",
    "Vale do Araguaia • Ao Vivo no Google News": "Valle del Araguaia • En Vivo en Google News",
    "Notícias da Cidade de Barra do Garças": "Noticias de la Ciudad de Barra do Garças",
    "Acontecimentos locais, turismo, comércio, desenvolvimento regional e novidades de Barra do Garças - MT.":
      "Acontecimientos locales, turismo, comercio, desarrollo regional y novedades de Barra do Garças - MT.",
    "Ver todas de Barra do Garças": "Ver todas las de Barra do Garças",
    "Destaque Barra do Garças": "Destacado Barra do Garças",
    "Ler matéria de Barra do Garças": "Leer noticia de Barra do Garças",
    "Radar Tech Global & Brasil": "Radar Tech Global y Brasil",
    "Últimas Notícias de Tecnologia, IA & Engenharia": "Últimas Noticias de Tecnología, IA e Ingeniería",

    // Agronegócio & Commodities (/money)
    "Agronegócio & Commodities": "Agronegocios y Commodities",
    "Terminal Agronegócio & Commodities • CEPEA / IMEA-MT / B3 / CBOT":
      "Terminal de Agronegocios y Commodities • CEPEA / IMEA-MT / B3 / CBOT",
    "Cotações do Agronegócio: Boi Gordo & Grãos":
      "Cotizaciones del Agronegocio: Ganado Vacuno y Granos",
    "Selecione a Praça de Cotação:": "Seleccione la Plaza de Cotización:",
    "Mato Grosso (IMEA)": "Mato Grosso (IMEA)",
    "Barra do Garças / Araguaia": "Barra do Garças / Araguaia",
    "CEPEA / B3 Nacional": "CEPEA / B3 Nacional",
    "Todas as Commodities": "Todas las Commodities",
    "Pecuária (Boi & Bezerro)": "Ganadería (Boi y Ternero)",
    "Grãos (Soja, Milho, Arroz, Feijão)": "Granos (Soja, Maíz, Arroz, Frijol)",
    "Café & Algodão": "Café y Algodón",
    "Atualizar Cotações Agro": "Actualizar Cotizaciones Agro",
    "Arroba do Boi Gordo": "Arroba de Ganado Gordo (@ 15kg)",
    "Soja em Grão (Saca 60 kg)": "Soja en Grano (Saco 60 kg)",
    "Milho Comercial (Saca 60 kg)": "Maíz Comercial (Saco 60 kg)",
    "Arroz em Casca (Saca 50 kg)": "Arroz con Cáscara (Saco 50 kg)",
    "Café Arábica Tipo 6 (Saca 60 kg)": "Café Arábica Tipo 6 (Saco 60 kg)",
    "Feijão Carioca Nota 9 (Saca 60 kg)": "Frijol Carioca Nota 9 (Saco 60 kg)",
    "Algodão em Pluma (@ 15 kg)": "Algodón en Pluma (@ 15 kg)",
    "Bezerro Nelore Reposição (Cab.)": "Ternero Nelore Reposición (Cab.)",
    "Calculadora do Produtor Rural & Barter": "Calculadora del Productor Rural y Barter",
    "Simulador de Venda de Safra, Lote de Boi Gordo e Relação de Troca":
      "Simulador de Venta de Cosecha, Lote de Ganado y Relación de Cambio",
    "Valor Bruto Estimado (R$)": "Valor Bruto Estimado (R$)",
    "Equivalente em Dólar (US$)": "Equivalente en Dólar (US$)",
    "Poder de Troca (Barter)": "Poder de Intercambio (Barter)",
  },
  de: {
    // Menu e Cabeçalho
    "Início": "Startseite",
    "Serviços": "Leistungen",
    "Projetos": "Projekte",
    "Blog": "Blog",
    "Money": "Finanzen",
    "Simulador Financeiro": "Finanzsimulator",
    "Falar Conosco": "Kontakt",
    "Fale Conosco": "Kontaktieren Sie uns",
    "Fechar menu": "Menü schließen",
    "Abrir menu": "Menü öffnen",
    "Idioma / Language": "Sprache",

    // Hero & Home
    "Engenharia Digital de Alta Performance • 2026": "Hochleistungs-Digital-Engineering • 2026",
    "Construímos soluções digitais que": "Wir entwickeln digitale Lösungen, die",
    "lideram o futuro": "die Zukunft anführen",
    "Desenvolvemos aplicações web ultrarrápidas, aplicativos mobile nativos e ecossistemas inteligentes sob medida. Da estratégia ao deploy com tecnologia de ponta.":
      "Wir entwickeln ultraschnelle Webanwendungen, native Mobile-Apps und maßgeschneiderte intelligente Ökosysteme. Von der Strategie bis zum Deployment mit modernster Technologie.",
    "Iniciar Projeto": "Projekt starten",
    "Explorar Cases": "Fallstudien entdecken",
    "Projetos Entregues": "Gelieferte Projekte",
    "Disponibilidade & SLA": "Verfügbarkeit & SLA",
    "Mais Velocidade & SEO": "Mehr Tempo & SEO",
    "Suporte Especializado": "Spezialisierter Support",
    "Tecnologia de Classe Mundial Confiada por Empresas Inovadoras":
      "Erstklassige Technologie, der innovative Unternehmen vertrauen",
    "Nosso Portfólio de Serviços": "Unser Leistungsportfolio",
    "Engenharia completa para impulsionar": "Komplettes Engineering zur Förderung",
    "sua empresa": "Ihres Unternehmens",
    "Cobrimos todo o ciclo de vida do seu software com arquiteturas modernas, escaláveis e seguras.":
      "Wir decken den gesamten Lebenszyklus Ihrer Software mit modernen, skalierbaren und sicheren Architekturen ab.",
    "Desenvolvimento Web & Portais de Alta Performance":
      "Webentwicklung & Hochleistungsportale",
    "Construímos portais corporativos, e-commerces, sistemas SPA/SSR e painéis administrativos com Next.js, React e Node.js. Garantia de carregamento instantâneo, SEO agressivo e conformidade técnica.":
      "Wir entwickeln Unternehmensportale, E-Commerce-Systeme, SPA/SSR-Plattformen und Admin-Dashboards mit Next.js, React und Node.js. Garantierte Sofortladung, starkes SEO und technische Konformität.",
    "Aplicativos Mobile": "Mobile Apps",
    "Apps nativos e híbridos para iOS e Android com interfaces fluidas, notificações em tempo real e experiência de usuário imersiva.":
      "Native und hybride Apps für iOS und Android mit flüssigen Oberflächen, Echtzeit-Benachrichtigungen und immersiver Nutzererfahrung.",
    "Inteligência Artificial & Gemini": "Künstliche Intelligenz & Gemini",
    "Integração de modelos generativos do Google Gemini, automação de fluxos de trabalho, análise de documentos e chatbots inteligentes.":
      "Integration generativer Google-Gemini-Modelle, Workflow-Automatisierung, Dokumentenanalyse und intelligente Chatbots.",
    "Automação": "Automatisierung",
    "Arquitetura Cloud & DevSecOps": "Cloud-Architektur & DevSecOps",
    "Consultoria especializada em infraestrutura em nuvem, migrações seguras, auditoria de segurança (Pentest), proteção contra OWASP Top 10 e deploy contínuo na Hostinger, AWS e GCP.":
      "Spezialisierte Beratung für Cloud-Infrastruktur, sichere Migrationen, Sicherheitsaudits (Pentest), OWASP-Top-10-Schutz und Continuous Deployment auf Hostinger, AWS und GCP.",
    "Metodologia & Excelência": "Methodik & Exzellenz",
    "Mais que linhas de código,": "Mehr als nur Codezeilen –",
    "geramos resultados": "wir schaffen Ergebnisse",
    "PILAR 01": "SÄULE 01",
    "PILAR 02": "SÄULE 02",
    "PILAR 03": "SÄULE 03",
    "Engenharia de Elite": "Elite-Engineering",
    "Utilizamos as ferramentas e frameworks mais avançados do mercado em 2026, garantindo estabilidade, segurança e escalabilidade.":
      "Wir nutzen die fortschrittlichsten Tools und Frameworks des Marktes im Jahr 2026 und garantieren Stabilität, Sicherheit und Skalierbarkeit.",
    "Design Centrado na Conversão": "Konversionszentriertes Design",
    "Cada detalhe visual, botão e fluxo de navegação é desenhado para maximizar a conversão de visitantes em clientes fiéis.":
      "Jedes visuelle Detail, jeder Button und jeder Navigationsfluss ist darauf ausgelegt, Besucher optimal in treue Kunden zu verwandeln.",
    "Compromisso Pós-Deploy": "Post-Deployment-Engagement",
    "Garantimos acompanhamento contínuo, monitoramento preventivo 24/7 e atualizações de segurança constantes.":
      "Wir garantieren kontinuierliche Betreuung, präventives 24/7-Monitoring und laufende Sicherheitsupdates.",
    "Vamos Trabalhar Juntos": "Lassen Sie uns zusammenarbeiten",
    "Pronto para transformar sua presença digital?":
      "Bereit, Ihre digitale Präsenz zu transformieren?",
    "Agende uma consultoria sem compromisso para analisarmos seu projeto e apresentarmos a melhor solução técnica e comercial.":
      "Vereinbaren Sie eine unverbindliche Beratung, damit wir Ihr Projekt analysieren und die beste technische sowie wirtschaftliche Lösung präsentieren können.",
    "Solicitar Orçamento Gratuito": "Kostenloses Angebot anfordern",
    "Falar no WhatsApp": "Per WhatsApp chatten",

    // Rodapé
    "Engenharia de software de alta performance, produtos digitais escaláveis e soluções sob medida para empresas em crescimento.":
      "Hochleistungs-Software-Engineering, skalierbare digitale Produkte und maßgeschneiderte Lösungen für wachsende Unternehmen.",
    "Navegação": "Navigation",
    "Serviços & Soluções": "Leistungen & Lösungen",
    "Projetos & Cases": "Projekte & Fallstudien",
    "Artigos do Blog": "Blog-Artikel",
    "Money & Economia": "Finanzen & Wirtschaft",
    "Especialidades": "Fachgebiete",
    "Desenvolvimento Web Moderno": "Moderne Webentwicklung",
    "Aplicativos Mobile & Enterprise": "Mobile- & Enterprise-Apps",
    "Gestão de Tráfego & Performance": "Traffic- & Performance-Management",
    "CRM com Chat e IA Integrada": "CRM mit integriertem Chat & KI",
    "DevOps & Infraestrutura Nuvem": "DevOps & Cloud-Infrastruktur",
    "Atendimento Oficial": "Offizieller Support",
    "Privacidade": "Datenschutz",
    "Política de Privacidade": "Datenschutzerklärung",
    "Termos Legais": "Rechtliches",
    "Termos e Condições": "Allgemeine Geschäftsbedingungen",
    "Rastreamento": "Tracking",
    "Política de Cookies": "Cookie-Richtlinie",
    "Segurança": "Sicherheit",
    "Segurança da Informação": "Informationssicherheit",
    "Canal do Titular": "Betroffenenportal (DSGVO/LGPD)",
    "Todos os direitos reservados.": "Alle Rechte vorbehalten.",
    "Sincronizando...": "Synchronisierung...",
    "DPO Suporte": "DSB-Support",

    // Página de Serviços
    "Engenharia de Software de Alta Performance • Padrão Tecnológico 2026":
      "Hochleistungs-Software-Engineering • Technologiestandard 2026",
    "Soluções Tecnológicas que Transformam e": "Technologische Lösungen, die Unternehmen transformieren und",
    "Escalam Empresas": "skalieren",
    "Solicitar Proposta Técnica": "Technisches Angebot anfordern",
    "Falar com Especialista": "Mit Experten sprechen",
    "Criação de Aplicativos Web (Web Apps Modernos)":
      "Entwicklung von Webanwendungen (Moderne Web-Apps)",
    "Plataformas Web Ultrarrápidas, Escaláveis e Preparadas para Milhões de Acessos":
      "Ultraschnelle, skalierbare Webplattformen für Millionen von Zugriffen",
    "Transformamos fluxos complexos de negócios em aplicações web modernas (SPAs/PWAs) de alta disponibilidade.":
      "Wir verwandeln komplexe Geschäftsprozesse in hochverfügbare moderne Webanwendungen (SPAs/PWAs).",
    "Sistemas Móveis e Corporativos de Missão Crítica com Resiliência Militar":
      "Geschäftskritische Mobile- und Enterprise-Systeme mit höchster Ausfallsicherheit",
    "Aplicativos nativos e multiplataforma de alta fidelidade visual com sincronização offline-first.":
      "Visuell erstklassige native und plattformübergreifende Apps mit Offline-First-Synchronisation.",
    "Gestão de Tráfego Pago de Alta Performance":
      "Hochleistungs-Performance-Marketing & Paid Traffic",
    "Aquisição Massiva de Leads Qualificados e Escala Preditiva de ROAS":
      "Massive Gewinnung qualifizierter Leads und prädiktive ROAS-Skalierung",
    "Estratégias de mídia paga data-driven com testes A/B contínuos e rastreamento via API de Conversões (CAPI).":
      "Datengesteuerte Paid-Media-Strategien mit kontinuierlichen A/B-Tests und Conversions-API-Tracking (CAPI).",
    "CRM Inteligente com Chat e IA Integrada":
      "Intelligentes CRM mit integriertem Chat & KI",
    "Centralize Atendimentos, Elimine Perdas de Negócios e Venda no Piloto Automático":
      "Kundenservice zentralisieren, Umsatzverluste vermeiden und auf Autopilot verkaufen",
    "Plataforma comercial com Kanban de oportunidades e assistência preditiva de fechamento com IA.":
      "Vertriebsplattform mit Opportunity-Kanban und KI-gestützter Abschlussprognose.",
    "Desenvolvimento de Bots e Agentes com IA":
      "Entwicklung von KI-Bots & autonomen Agenten",
    "Atendimento Humanizado, Qualificação e Agendamentos 24 Horas por Dia com Agentes de IA":
      "Menschlicher Service, Lead-Qualifizierung und 24/7-Terminplanung mit KI-Agenten",
    "Agentes virtuais inteligentes treinados exclusivamente na base de conhecimento da sua empresa.":
      "Intelligente virtuelle Agenten, die exklusiv auf der Wissensdatenbank Ihres Unternehmens trainiert sind.",

    // Página de Contato
    "Atendimento Consultivo Especializado": "Spezialisierte Fachberatung",
    "Vamos construir algo": "Lassen Sie uns etwas",
    "extraordinário": "Außergewöhnliches schaffen",
    "Conte-nos sobre seu projeto ou necessidade tecnológica. Desenvolvemos propostas detalhadas e sem compromisso.":
      "Erzählen Sie uns von Ihrem Projekt oder Ihrem technologischen Bedarf. Wir erstellen detaillierte und unverbindliche Angebote.",
    "Canais Diretos": "Direkte Kanäle",
    "WhatsApp Comercial": "Business-WhatsApp",
    "E-mail Direto": "Direkte E-Mail",
    "Localização": "Standort",
    "Mato Grosso / Brasil (Atendimento Nacional)": "Mato Grosso / Brasilien (Nationale & Internationale Betreuung)",
    "Nome Completo": "Vollständiger Name",
    "Seu nome completo": "Ihr vollständiger Name",
    "E-mail Corporativo": "Geschäftliche E-Mail",
    "seu@email.com.br": "ihre@email.de",
    "Telefone / WhatsApp": "Telefon / WhatsApp",
    "Empresa / Organização": "Unternehmen / Organisation",
    "Nome da sua empresa": "Name Ihres Unternehmens",
    "Serviço de Interesse": "Gewünschte Leistung",
    "Mensagem / Escopo do Projeto": "Nachricht / Projektumfang",
    "Enviar Mensagem": "Nachricht senden",
    "Enviando...": "Wird gesendet...",

    // Página Money & Economia
    "Central de Inteligência Financeira & Mercado de Capitais":
      "Zentrale für Finanzintelligenz & Kapitalmärkte",
    "DÓLAR (USD)": "US-DOLLAR (USD)",
    "EURO (EUR)": "EURO (EUR)",
    "BITCOIN (BTC)": "BITCOIN (BTC)",
    "SELIC META": "SELIC-LEITZINS",

    // Admin
    "Sair do Painel": "Abmelden",
    "Leads do Chat (CRM)": "Chat-Leads (CRM)",
    "Serviços Prestados": "Angebotene Leistungen",
    "Analytics de Serviços": "Leistungs-Analytics",
    "Políticas & LGPD": "Richtlinien & Datenschutz",
    "Demandas LGPD (Art. 18)": "Datenschutzanfragen (Art. 18)",
    "Canais de Atendimento": "Support-Kanäle",
    "Páginas": "Seiten",
    "Artigos": "Artikel",
    "Categorias": "Kategorien",
    "Contatos": "Kontakte",
    "Usuários": "Benutzer",
    "Sessões & Dispositivos": "Sitzungen & Geräte",
    "Trilha de Auditoria": "Audit-Trail",
    "Meu Perfil": "Mein Profil",
    "Configurações": "Einstellungen",

    // Blog & Google News Ao Vivo
    "Feed Ao Vivo • Google News Tecnologia & IA": "Live-Feed • Google News Technologie & KI",
    "Notícias que": "Nachrichten, die",
    "impulsionam o futuro": "die Zukunft antreiben",
    "Acompanhe em tempo real as últimas notícias de tecnologia, inteligência artificial, engenharia de software e cibersegurança atualizadas diretamente do Google News.":
      "Verfolgen Sie in Echtzeit die neuesten Nachrichten zu Technologie, Künstlicher Intelligenz, Software-Engineering und Cybersicherheit direkt aus Google News.",
    "Todas": "Alle",
    "Inteligência Artificial": "Künstliche Intelligenz",
    "Engenharia Web & Cloud": "Web- & Cloud-Engineering",
    "Segurança & DevSecOps": "Sicherheit & DevSecOps",
    "Mobile & Apps": "Mobile & Apps",
    "Tecnologia & Inovação": "Technologie & Innovation",
    "Google News • Ao Vivo": "Google News • Live",
    "Atualizando...": "Wird aktualisiert...",
    "Atualizar Notícias": "Nachrichten aktualisieren",
    "Destaque Agora": "Aktuelles Highlight",
    "Notícia em Destaque": "Top-Nachricht",
    "Ler análise": "Analyse lesen",
    "Fonte original": "Originalquelle",
    "Ler notícia": "Nachricht lesen",
    "Fechar leitura": "Ansicht schließen",
    "Abrir Fonte Original no Google News": "Originalquelle in Google News öffnen",
    "Compartilhar no WhatsApp": "Auf WhatsApp teilen",
    "Mantenha-se Conectado": "Bleiben Sie verbunden",
    "Quer acelerar a transformação digital da sua empresa?":
      "Möchten Sie die digitale Transformation Ihres Unternehmens beschleunigen?",
    "Converse com nossa equipe para descobrir como podemos aplicar as tecnologias mais recentes no seu negócio.":
      "Sprechen Sie mit unserem Team, um zu erfahren, wie wir die neuesten Technologien in Ihrem Unternehmen einsetzen können.",
    "Iniciar Conversa": "Gespräch starten",
    "Voltar para todas as notícias": "Zurück zu allen Nachrichten",
    "Ver Fonte Original no Google News": "Originalquelle in Google News ansehen",
    "Radar Estadual • Ao Vivo no Google News": "Bundesstaat-Radar • Live auf Google News",
    "Notícias Destaques do Estado de Mato Grosso": "Top-Nachrichten aus dem Bundesstaat Mato Grosso",
    "Economia, infraestrutura, agronegócio, tecnologia e acontecimentos atualizados em Mato Grosso.":
      "Wirtschaft, Infrastruktur, Agribusiness, Technologie und aktuelle Nachrichten aus Mato Grosso.",
    "Ver todas de Mato Grosso": "Alle aus Mato Grosso ansehen",
    "Destaque Mato Grosso": "Mato Grosso Highlight",
    "Ler matéria de Mato Grosso": "Bericht aus Mato Grosso lesen",
    "Vale do Araguaia • Ao Vivo no Google News": "Araguaia-Tal • Live auf Google News",
    "Notícias da Cidade de Barra do Garças": "Nachrichten aus der Stadt Barra do Garças",
    "Acontecimentos locais, turismo, comércio, desenvolvimento regional e novidades de Barra do Garças - MT.":
      "Lokale Ereignisse, Tourismus, Handel, regionale Entwicklung und Neuigkeiten aus Barra do Garças - MT.",
    "Ver todas de Barra do Garças": "Alle aus Barra do Garças ansehen",
    "Destaque Barra do Garças": "Barra do Garças Highlight",
    "Ler matéria de Barra do Garças": "Bericht aus Barra do Garças lesen",
    "Radar Tech Global & Brasil": "Tech-Radar Global & Brasilien",
    "Últimas Notícias de Tecnologia, IA & Engenharia": "Neueste Nachrichten zu Technologie, KI & Engineering",

    // Agronegócio & Commodities (/money)
    "Agronegócio & Commodities": "Agribusiness & Rohstoffe",
    "Terminal Agronegócio & Commodities • CEPEA / IMEA-MT / B3 / CBOT":
      "Agribusiness- & Rohstoff-Terminal • CEPEA / IMEA-MT / B3 / CBOT",
    "Cotações do Agronegócio: Boi Gordo & Grãos":
      "Agrar-Notierungen: Schlachtrinder & Getreide",
    "Selecione a Praça de Cotação:": "Handelsplatz auswählen:",
    "Mato Grosso (IMEA)": "Mato Grosso (IMEA)",
    "Barra do Garças / Araguaia": "Barra do Garças / Araguaia",
    "CEPEA / B3 Nacional": "CEPEA / B3 National",
    "Todas as Commodities": "Alle Rohstoffe",
    "Pecuária (Boi & Bezerro)": "Viehzucht (Rind & Kalb)",
    "Grãos (Soja, Milho, Arroz, Feijão)": "Getreide (Soja, Mais, Reis, Bohnen)",
    "Café & Algodão": "Kaffee & Baumwolle",
    "Atualizar Cotações Agro": "Agrar-Kurse aktualisieren",
    "Arroba do Boi Gordo": "Schlachtrind (Arroba @ 15kg)",
    "Soja em Grão (Saca 60 kg)": "Sojabohnen (60-kg-Sack)",
    "Milho Comercial (Saca 60 kg)": "Mais (60-kg-Sack)",
    "Arroz em Casca (Saca 50 kg)": "Rohreis (50-kg-Sack)",
    "Café Arábica Tipo 6 (Saca 60 kg)": "Arabica-Kaffee Typ 6 (60-kg-Sack)",
    "Feijão Carioca Nota 9 (Saca 60 kg)": "Carioca-Bohnen (60-kg-Sack)",
    "Algodão em Pluma (@ 15 kg)": "Rohbaumwolle (Arroba @ 15kg)",
    "Bezerro Nelore Reposição (Cab.)": "Nelore-Jungtier (Stück)",
    "Calculadora do Produtor Rural & Barter": "Agrarproduzenten- & Barter-Rechner",
    "Simulador de Venda de Safra, Lote de Boi Gordo e Relação de Troca":
      "Simulator für Ernteverkauf, Rinderbestand & Tauschverhältnis",
    "Valor Bruto Estimado (R$)": "Geschätzter Bruttowert (R$)",
    "Equivalente em Dólar (US$)": "Gegenwert in US-Dollar (US$)",
    "Poder de Troca (Barter)": "Tauschkraft (Barter)",
  },
};

let idiomaAtual: IdiomaSuportado = "pt";
const cacheTextosOriginais = new WeakMap<Node, string>();
const cachePlaceholdersOriginais = new WeakMap<Element, string>();

export function obterIdiomaAtual(): IdiomaSuportado {
  if (typeof window === "undefined") return "pt";
  try {
    const salvo = localStorage.getItem(CONFIG_TRADUTOR.chaveStorage) as IdiomaSuportado | null;
    if (salvo && CONFIG_TRADUTOR.idiomasSuportados.includes(salvo)) {
      idiomaAtual = salvo;
      return salvo;
    }
  } catch {
    // Ignora erros de acesso ao localStorage
  }
  return idiomaAtual;
}

/**
 * Restaura o texto original em português do Brasil
 */
export function restaurarDOM(raiz: HTMLElement | null = typeof document !== "undefined" ? document.body : null) {
  if (!raiz || typeof document === "undefined") return;

  const walker = document.createTreeWalker(raiz, NodeFilter.SHOW_TEXT, {
    acceptNode(node) {
      return cacheTextosOriginais.has(node)
        ? NodeFilter.FILTER_ACCEPT
        : NodeFilter.FILTER_SKIP;
    },
  });

  let no: Node | null;
  while ((no = walker.nextNode())) {
    const original = cacheTextosOriginais.get(no);
    if (original !== undefined && no.nodeValue !== original) {
      no.nodeValue = original;
    }
  }

  document.querySelectorAll("input[placeholder], textarea[placeholder]").forEach((input) => {
    if (cachePlaceholdersOriginais.has(input)) {
      const orig = cachePlaceholdersOriginais.get(input);
      if (orig !== undefined) {
        input.setAttribute("placeholder", orig);
      }
    }
  });
}

/**
 * Traduz instantaneamente nós de texto do DOM utilizando o dicionário local
 */
export function traduzirDOM(
  raiz: HTMLElement | null = typeof document !== "undefined" ? document.body : null,
  idioma: IdiomaSuportado = "pt"
) {
  if (!raiz || typeof document === "undefined") return;

  if (idioma === "pt") {
    restaurarDOM(raiz);
    return;
  }

  const mapa = DICIONARIO[idioma];
  if (!mapa) return;

  const walker = document.createTreeWalker(raiz, NodeFilter.SHOW_TEXT, {
    acceptNode(node) {
      if (!node.nodeValue || !node.nodeValue.trim()) return NodeFilter.FILTER_REJECT;
      const pai = node.parentElement;
      if (!pai) return NodeFilter.FILTER_REJECT;
      if (pai.closest(".notranslate, [translate='no'], script, style, code, pre")) {
        return NodeFilter.FILTER_REJECT;
      }
      return NodeFilter.FILTER_ACCEPT;
    },
  });

  let no: Node | null;
  while ((no = walker.nextNode())) {
    const textoAtual = no.nodeValue || "";
    if (!cacheTextosOriginais.has(no)) {
      cacheTextosOriginais.set(no, textoAtual);
    }

    const original = cacheTextosOriginais.get(no) || textoAtual;
    const originalLimpo = original.trim();

    if (mapa[originalLimpo]) {
      const novoValor = original.replace(originalLimpo, mapa[originalLimpo]);
      if (no.nodeValue !== novoValor) {
        no.nodeValue = novoValor;
      }
    } else {
      const normalizado = originalLimpo.replace(/\s+/g, " ");
      if (mapa[normalizado]) {
        const novoValor = original.replace(originalLimpo, mapa[normalizado]);
        if (no.nodeValue !== novoValor) {
          no.nodeValue = novoValor;
        }
      }
    }
  }

  document.querySelectorAll("input[placeholder], textarea[placeholder]").forEach((input) => {
    if (input.closest(".notranslate, [translate='no']")) return;
    if (!cachePlaceholdersOriginais.has(input)) {
      cachePlaceholdersOriginais.set(input, input.getAttribute("placeholder") || "");
    }
    const orig = (cachePlaceholdersOriginais.get(input) || "").trim();
    if (mapa[orig]) {
      input.setAttribute("placeholder", mapa[orig]);
    }
  });
}

/**
 * Define o cookie de tradução do Google com suporte a Hostinger, subdomínios e localhost
 */
export function definirCookieGoogleTrans(lang: IdiomaSuportado) {
  if (typeof window === "undefined" || typeof document === "undefined") return;

  const host = window.location.hostname;
  const isPt = lang === "pt";
  const valor = isPt ? "" : `/pt/${lang}`;
  const expira = isPt
    ? "Thu, 01 Jan 1970 00:00:00 UTC"
    : new Date(Date.now() + 365 * 86400000).toUTCString();

  document.cookie = `googtrans=${valor}; expires=${expira}; path=/; SameSite=Lax`;

  if (host && !/^(localhost|127\.0\.0\.1)$/.test(host)) {
    document.cookie = `googtrans=${valor}; expires=${expira}; domain=${host}; path=/; SameSite=Lax`;
    const partes = host.split(".");
    if (partes.length >= 2) {
      const raiz = partes.slice(-2).join(".");
      document.cookie = `googtrans=${valor}; expires=${expira}; domain=.${raiz}; path=/; SameSite=Lax`;
    }
  }
}

/**
 * Aciona o combo nativo do Google Translate Element se estiver carregado
 */
export function acionarComboGoogleTranslate(lang: IdiomaSuportado) {
  if (typeof document === "undefined") return;

  const combo =
    (document.querySelector(".goog-te-combo") as HTMLSelectElement | null) ||
    (document.querySelector("select.goog-te-combo") as HTMLSelectElement | null);

  if (combo) {
    const novoValor = lang === "pt" ? "pt" : lang;
    if (combo.value !== novoValor) {
      combo.value = novoValor;
      try {
        combo.dispatchEvent(new Event("change", { bubbles: true }));
      } catch {
        // fallback
      }
      if (document.createEvent) {
        try {
          const evt = document.createEvent("HTMLEvents");
          evt.initEvent("change", true, true);
          combo.dispatchEvent(evt);
        } catch {
          // fallback
        }
      }
    }
  }
}

/**
 * Aplica a tradução em tempo real:
 * 1. Atualiza estado em localStorage e dispara evento global para todos os seletores
 * 2. Grava cookies googtrans
 * 3. Traduz instantaneamente o DOM local em 0ms
 * 4. Aciona o Google Translate Element para tradução complementar de conteúdos dinâmicos
 */
export function aplicarTraducao(lang: IdiomaSuportado) {
  if (!CONFIG_TRADUTOR.idiomasSuportados.includes(lang)) {
    lang = "pt";
  }

  idiomaAtual = lang;

  if (typeof window !== "undefined") {
    try {
      localStorage.setItem(CONFIG_TRADUTOR.chaveStorage, lang);
    } catch {
      // ignora
    }

    definirCookieGoogleTrans(lang);
    traduzirDOM(document.body, lang);
    acionarComboGoogleTranslate(lang);

    if (lang === "pt") {
      const bannerRestore = document.querySelector(".goog-te-banner-frame") as HTMLIFrameElement | null;
      if (bannerRestore?.contentDocument) {
        const btnClose = bannerRestore.contentDocument.querySelector(".goog-close-link") as HTMLElement | null;
        btnClose?.click();
      }
    }

    window.dispatchEvent(new CustomEvent("intervia_idioma_alterado", { detail: { idioma: lang } }));
  }
}
