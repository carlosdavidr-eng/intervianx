import "dotenv/config";
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function executarSeedLandingPages() {
  console.log("🚀 Atualizando Landing Page existente e criando Landing Pages por nicho Intervia...");

  const categorias = await prisma.planoCategoria.findMany({
    where: { deletedAt: null },
  });
  const catPorSlug = new Map(categorias.map((c) => [c.slug, c.id]));

  const idFibraUltra = catPorSlug.get("fibra-ultra") ?? null;
  const idResPme = catPorSlug.get("residenciais-pequenas-empresas") ?? null;
  const idEmpresarial = catPorSlug.get("empresariais-grande-porte") ?? null;
  const idFazendaRadio = catPorSlug.get("fazenda-radio-airgrid") ?? catPorSlug.get("fazenda-fibra") ?? null;

  // 1. Corrigir e modernizar a LP já cadastrada (id=1 ou slug legado desenvolvimento-sistemas-sob-medida)
  const lpLegada = await prisma.landingPage.findFirst({
    where: {
      OR: [{ slug: "desenvolvimento-sistemas-sob-medida" }, { slug: "fibra-optica-barra-do-garcas" }, { id: 1 }],
    },
    orderBy: { id: "asc" },
  });

  const dadosLpGeral = {
    slug: "fibra-optica-barra-do-garcas",
    titulo: "Internet 100% Fibra Óptica em Barra do Garças, Pontal do Araguaia e Aragarças",
    subtitulo:
      "Navegue com ultra velocidade real, estabilidade de ponta a ponta e suporte técnico local humanizado. Escolha seu plano Intervia e peça instalação rápida pelo WhatsApp.",
    badgeTopo: "INTERVIA FIBRA ÓPTICA • A INTERNET DO SEU JEITO",
    corSelo: "#E40521",
    midiaTipo: "banner",
    midiaUrl: null,
    bannerPath: "/assets/images/planos/residencial-pme.webp",
    bannerLink: "#planos-oferta",
    bannerAlt: "Planos 100% Fibra Óptica Intervia em Barra do Garças - MT",
    categoriaPlanosId: idResPme,
    conteudoRicoHtml: `<h2>Por que milhares de famílias e empresas escolhem a Intervia?</h2>
<p>Chega de quedas na hora da reunião, travamentos no streaming ou espera infinita em robôs de atendimento. A <strong>Intervia</strong> é um provedor regional com outorga <strong>Anatel SCM (Ato nº 2.104/2012)</strong> e equipe técnica própria pronta para atender você de verdade.</p>
<ul>
  <li><strong>100% Fibra Óptica FTTH:</strong> Sinal óptico direto dentro da sua casa ou empresa com baixíssima latência.</li>
  <li><strong>Roteador em Comodato:</strong> Empréstimo de roteador configurado pelos nossos técnicos caso você não possua.</li>
  <li><strong>Atendimento Humano e Local:</strong> Suporte direto pelo WhatsApp (66) 9 8413-0316 e base técnica em Barra do Garças - MT.</li>
</ul>`,
    imagemDestaque: "/assets/images/planos/residencial-pme.webp",
    videoUrl: null,
    textoCta: "VERIFICAR DISPONIBILIDADE NO WHATSAPP",
    linkCta: "",
    whatsappMensagem:
      "Olá! Vim pela página oficial da Intervia Fibra Óptica e gostaria de verificar a disponibilidade de instalação no meu endereço.",
    textoUrgencia: "Instalação ágil em Barra do Garças - MT, Pontal do Araguaia - MT e Aragarças - GO.",
    mostrarUrgencia: true,
    mostrarProvaSocial: true,
    mostrarFaq: true,
    mostrarStickyCtaMobile: true,
    diferenciaisJson: JSON.stringify([
      {
        icone: "Zap",
        titulo: "Ultra Velocidade Real",
        descricao: "Planos de 500MB a 900MB em fibra óptica pura para trabalhar, estudar e assistir em 4K sem engasgos.",
      },
      {
        icone: "Wifi",
        titulo: "Roteador em Comodato",
        descricao: "Equipamento moderno em regime de comodato configurado pela equipe técnica Intervia.",
      },
      {
        icone: "ShieldCheck",
        titulo: "Outorga Anatel SCM",
        descricao: "Empresa regularizada desde 2008 em Barra do Garças - MT, com transparência contratual e conformidade LGPD.",
      },
      {
        icone: "Headset",
        titulo: "Suporte Técnico Local",
        descricao: "Atendimento rápido por pessoas reais que conhecem a sua cidade e resolvem de verdade.",
      },
    ]),
    faqJson: JSON.stringify([
      {
        pergunta: "Quais cidades a Intervia atende com Fibra Óptica?",
        resposta:
          "Atendemos Barra do Garças - MT, Pontal do Araguaia - MT e Aragarças - GO, além de projetos dedicados para chácaras e fazendas na zona rural.",
      },
      {
        pergunta: "O roteador está incluso nos planos?",
        resposta:
          "Sim! Nos planos Residenciais, Pequenas Empresas e Empresariais oferecemos empréstimo de roteador em regime de comodato caso você não possua.",
      },
      {
        pergunta: "Como faço para contratar hoje mesmo?",
        resposta:
          "Clique no botão do WhatsApp nesta página ou escolha o plano desejado na vitrine abaixo. Nossa equipe confirma a viabilidade no seu endereço e agenda a instalação rapidamente.",
      },
    ]),
    utmSourcePadrao: "google_ads",
    utmCampaignPadrao: "intervia_fibra_geral_2026",
    metaTitulo: "Internet Fibra Óptica em Barra do Garças - MT | Intervia",
    metaDescricao:
      "Assine Intervia Fibra Óptica em Barra do Garças, Pontal do Araguaia e Aragarças. Planos de 500MB a 900MB com roteador em comodato e suporte local.",
    ativo: true,
  };

  if (lpLegada) {
    await prisma.landingPage.update({
      where: { id: lpLegada.id },
      data: dadosLpGeral,
    });
    console.log(`✅ LP existente (id=${lpLegada.id}) atualizada para /lp/${dadosLpGeral.slug}`);
  } else {
    await prisma.landingPage.create({ data: dadosLpGeral });
    console.log(`✅ LP geral criada em /lp/${dadosLpGeral.slug}`);
  }

  // 2. Criar as 4 Landing Pages de exemplo segmentadas por nicho
  const lpsPorNicho = [
    {
      slug: "fibra-ultra-streaming-familia",
      titulo: "Fibra Ultra Intervia: Até 900MB com InterviaTV + HBO Max Inclusos",
      subtitulo:
        "Transforme a sala da sua casa em um cinema 4K. Planos Fibra Ultra de 600MB a 900MB com entretenimento completo já incluso na mensalidade, sem surpresas na fatura.",
      badgeTopo: "FIBRA ULTRA • INTERVIATV + HBO MAX INCLUSOS",
      corSelo: "#E40521",
      midiaTipo: "banner",
      midiaUrl: null,
      bannerPath: "/assets/images/planos/fibra-ultra.webp",
      bannerLink: "#planos-oferta",
      bannerAlt: "Planos Fibra Ultra Intervia com InterviaTV e HBO Max inclusos",
      categoriaPlanosId: idFibraUltra,
      conteudoRicoHtml: `<h2>Ultra velocidade para toda a família + cinema em casa</h2>
<p>Com os <strong>Planos Fibra Ultra da Intervia</strong>, você conecta Smart TVs, celulares, videogames e notebooks ao mesmo tempo sem perder velocidade — e ainda ganha acesso completo ao <strong>InterviaTV</strong> e à <strong>HBO Max</strong> sem pagar assinaturas extras por fora.</p>
<ul>
  <li><strong>InterviaTV + HBO Max inclusos:</strong> Filmes, séries premiadas, esportes e canais ao vivo prontos para assistir.</li>
  <li><strong>Planos de 600MB, 700MB, 800MB e 900MB:</strong> A partir de R$ 141,00/mês com estabilidade óptica total.</li>
  <li><strong>Ideal para Streaming 4K e Games:</strong> Ping baixo e resposta imediata em todos os cômodos.</li>
</ul>`,
      imagemDestaque: "/assets/images/planos/fibra-ultra.webp",
      videoUrl: null,
      textoCta: "QUERO FIBRA ULTRA COM HBO MAX",
      linkCta: "",
      whatsappMensagem:
        "Olá! Quero contratar um plano Fibra Ultra com InterviaTV + HBO Max inclusos. Pode verificar meu endereço?",
      textoUrgencia: "Oferta Fibra Ultra: InterviaTV + HBO Max já inclusos nos planos de 600MB a 900MB.",
      mostrarUrgencia: true,
      mostrarProvaSocial: true,
      mostrarFaq: true,
      mostrarStickyCtaMobile: true,
      diferenciaisJson: JSON.stringify([
        {
          icone: "Tv",
          titulo: "InterviaTV + HBO Max",
          descricao: "Entretenimento completo já incluso no seu plano Fibra Ultra para assistir na TV, celular ou tablet.",
        },
        {
          icone: "Zap",
          titulo: "600MB a 900MB Reais",
          descricao: "Banda larga 100% fibra óptica projetada para casas conectadas com múltiplos dispositivos.",
        },
        {
          icone: "Gamepad2",
          titulo: "Baixa Latência para Games",
          descricao: "Rotas otimizadas para partidas online lisas, lives em alta definição e videochamadas sem travar.",
        },
        {
          icone: "Headset",
          titulo: "Suporte Técnico Regional",
          descricao: "Equipe própria da Intervia pronta para atender você com rapidez pelo WhatsApp.",
        },
      ]),
      faqJson: JSON.stringify([
        {
          pergunta: "A HBO Max e a InterviaTV já estão inclusas no valor mensal?",
          resposta:
            "Sim! Todos os planos da linha Fibra Ultra (600MB, 700MB, 800MB e 900MB) já incluem acesso à InterviaTV e à HBO Max no valor mensal divulgado.",
        },
        {
          pergunta: "Qual plano Fibra Ultra é mais recomendado para famílias?",
          resposta:
            "O Fibra Ultra 700MB (R$ 151,00/mês) é o favorito das famílias por unir excelente custo-benefício com folga para streaming 4K simultâneo e jogos.",
        },
      ]),
      utmSourcePadrao: "meta_ads",
      utmCampaignPadrao: "lp_fibra_ultra_hbo_2026",
      metaTitulo: "Planos Fibra Ultra com InterviaTV + HBO Max | Intervia",
      metaDescricao:
        "Assine Fibra Ultra Intervia de 600MB a 900MB a partir de R$ 141,00/mês com InterviaTV e HBO Max inclusos.",
      ativo: true,
    },
    {
      slug: "fibra-residencial-pequenas-empresas",
      titulo: "Fibra Óptica para sua Casa ou Pequena Empresa a partir de R$ 98/mês",
      subtitulo:
        "Ideal para residências, salões de beleza, consultórios, comércios e escritórios. Planos de 500MB a 900MB com empréstimo de roteador em comodato.",
      badgeTopo: "RESIDENCIAL & PEQUENAS EMPRESAS • ROTEADOR EM COMODATO",
      corSelo: "#283583",
      midiaTipo: "banner",
      midiaUrl: null,
      bannerPath: "/assets/images/planos/residencial-pme.webp",
      bannerLink: "#planos-oferta",
      bannerAlt: "Planos Residenciais e Pequenas Empresas Intervia com roteador em comodato",
      categoriaPlanosId: idResPme,
      conteudoRicoHtml: `<h2>Economia inteligente com a estabilidade que o seu dia a dia exige</h2>
<p>Seja para o home office da família ou para o caixa, maquininha de cartão, Wi-Fi de clientes e WhatsApp do seu salão ou comércio, os planos <strong>Residenciais / Pequenas Empresas</strong> da Intervia entregam velocidade de sobra por um valor que cabe no orçamento.</p>
<ul>
  <li><strong>Planos de 500MB a 900MB:</strong> Comece em R$ 98,00/mês com fibra óptica de ponta a ponta.</li>
  <li><strong>Roteador em Comodato:</strong> Não tem roteador? Nós emprestamos em regime de comodato sem dor de cabeça.</li>
  <li><strong>Sem Franquia de Dados:</strong> Use à vontade o mês inteiro sem redução de velocidade.</li>
</ul>`,
      imagemDestaque: "/assets/images/planos/residencial-pme.webp",
      videoUrl: null,
      textoCta: "CONTRATAR PLANO COM ROTEADOR",
      linkCta: "",
      whatsappMensagem:
        "Olá! Tenho interesse nos planos Residenciais / Pequenas Empresas da Intervia (a partir de R$ 98/mês) com roteador em comodato.",
      textoUrgencia: "Planos de 500MB a 900MB com empréstimo de roteador em comodato e instalação ágil.",
      mostrarUrgencia: true,
      mostrarProvaSocial: true,
      mostrarFaq: true,
      mostrarStickyCtaMobile: true,
      diferenciaisJson: JSON.stringify([
        {
          icone: "Wifi",
          titulo: "Roteador em Comodato",
          descricao: "Empréstimo de roteador incluso caso você não possua, já instalado e configurado.",
        },
        {
          icone: "Store",
          titulo: "Perfeito para Comércio & Salões",
          descricao: "Estabilidade para PDV, emissão de notas, maquininhas, sistemas em nuvem e atendimento no WhatsApp.",
        },
        {
          icone: "BadgeDollarSign",
          titulo: "A partir de R$ 98,00/mês",
          descricao: "O melhor custo-benefício em fibra óptica de 500MB a 900MB na região.",
        },
        {
          icone: "Clock",
          titulo: "Instalação Rápida",
          descricao: "Agendamento ágil com técnicos locais em Barra do Garças, Pontal do Araguaia e Aragarças.",
        },
      ]),
      faqJson: JSON.stringify([
        {
          pergunta: "Posso contratar para meu salão ou pequena loja?",
          resposta:
            "Sim! Essa linha foi desenhada especialmente para residências e pequenas empresas como salões, barbearias, lojas e escritórios.",
        },
        {
          pergunta: "Preciso comprar um roteador separado?",
          resposta:
            "Não precisa. A Intervia disponibiliza o empréstimo do roteador em regime de comodato caso você não possua.",
        },
      ]),
      utmSourcePadrao: "google_ads",
      utmCampaignPadrao: "lp_residencial_pme_2026",
      metaTitulo: "Internet Fibra Residencial e Pequenas Empresas | Intervia",
      metaDescricao:
        "Planos Fibra Óptica de 500MB a 900MB a partir de R$ 98/mês com roteador em comodato para residências e pequenas empresas.",
      ativo: true,
    },
    {
      slug: "internet-empresarial-grande-porte",
      titulo: "Internet Empresarial de Grande Porte: Estabilidade que Mantém sua Empresa Produtiva",
      subtitulo:
        "Conectividade corporativa em Fibra Óptica (500Mbps, 600Mbps e 700Mbps) com roteador em comodato, faturamento CNPJ/NFS-e e atendimento prioritário para operações exigentes.",
      badgeTopo: "CORPORATIVO B2B • GRANDE PORTE",
      corSelo: "#283583",
      midiaTipo: "banner",
      midiaUrl: null,
      bannerPath: "/assets/images/planos/empresarial-grande-porte.webp",
      bannerLink: "#planos-oferta",
      bannerAlt: "Internet Empresarial Grande Porte Intervia Fibra Óptica",
      categoriaPlanosId: idEmpresarial,
      conteudoRicoHtml: `<h2>Sua empresa não pode parar por culpa de internet instável</h2>
<p>Equipes simultâneas em nuvem, sistemas ERP, reuniões em vídeo e transferência de grandes arquivos exigem rede de nível corporativo. Os <strong>Planos Empresariais (Grande Porte)</strong> da Intervia garantem continuidade operacional com suporte local dedicado.</p>
<ul>
  <li><strong>500Mbps, 600Mbps e 700Mbps Corporativos:</strong> A partir de R$ 119,00/mês com alta disponibilidade.</li>
  <li><strong>Roteador em Comodato &amp; Suporte Prioritário:</strong> Equipe técnica preparada para demandas empresariais.</li>
  <li><strong>Faturamento CNPJ com NFS-e Nacional:</strong> Transparência fiscal e contratos regulares sob outorga Anatel SCM.</li>
</ul>`,
      imagemDestaque: "/assets/images/planos/empresarial-grande-porte.webp",
      videoUrl: null,
      textoCta: "FALAR COM CONSULTOR EMPRESARIAL",
      linkCta: "",
      whatsappMensagem:
        "Olá! Gostaria de falar com um consultor B2B sobre os Planos Empresariais (Grande Porte) de 500Mbps a 700Mbps da Intervia.",
      textoUrgencia: "Atendimento corporativo direto e emissão de NFS-e para empresas no Vale do Araguaia.",
      mostrarUrgencia: true,
      mostrarProvaSocial: true,
      mostrarFaq: true,
      mostrarStickyCtaMobile: true,
      diferenciaisJson: JSON.stringify([
        {
          icone: "Building2",
          titulo: "Alta Produtividade Corporativa",
          descricao: "Rede dimensionada para múltiplos colaboradores, ERP em nuvem, VPN e videoconferências simultâneas.",
        },
        {
          icone: "ShieldCheck",
          titulo: "Suporte Técnico Prioritário",
          descricao: "Canal ágil com técnicos locais para manter sua operação online o tempo todo.",
        },
        {
          icone: "FileText",
          titulo: "Faturamento CNPJ & NFS-e",
          descricao: "Nota Fiscal de Serviço eletrônica padrão nacional e documentação fiscal completa.",
        },
        {
          icone: "Router",
          titulo: "Roteador em Comodato",
          descricao: "Equipamento corporativo em comodato caso sua empresa não possua.",
        },
      ]),
      faqJson: JSON.stringify([
        {
          pergunta: "Vocês emitem Nota Fiscal (NFS-e) para CNPJ?",
          resposta:
            "Sim, faturamos diretamente para CNPJ com emissão regular de NFS-e sob CNAE 61.10-8-03 (SCM).",
        },
        {
          pergunta: "Posso combinar o plano empresarial com Link Dedicado ou IP Fixo?",
          resposta:
            "Sim! Nossa equipe B2B monta projetos sob medida integrando Banda Larga Corporativa, Link Dedicado com IP Fixo e SLA contratual.",
        },
      ]),
      utmSourcePadrao: "linkedin_google_b2b",
      utmCampaignPadrao: "lp_empresarial_b2b_2026",
      metaTitulo: "Internet Empresarial Grande Porte (500 a 700Mbps) | Intervia",
      metaDescricao:
        "Planos Empresariais de Grande Porte da Intervia: 500Mbps, 600Mbps e 700Mbps em Fibra Óptica com roteador em comodato e suporte prioritário.",
      ativo: true,
    },
    {
      slug: "internet-rural-chacaras-fazendas",
      titulo: "Internet Rural de Verdade para Chácaras e Fazendas: Onde os Outros Não Chegam",
      subtitulo:
        "Levamos Fibra Óptica Rural e Rádio AirGrid 23-27 até sua propriedade com instalação de pontos via rádio e montagem completa de torres de acesso.",
      badgeTopo: "ZONA RURAL & AGRONEGÓCIO • FIBRA E RÁDIO AIRGRID",
      corSelo: "#E40521",
      midiaTipo: "banner",
      midiaUrl: null,
      bannerPath: "/assets/images/planos/fazenda-radio-airgrid.webp",
      bannerLink: "#planos-oferta",
      bannerAlt: "Internet Rural Intervia para Chácaras e Fazendas com Fibra e Rádio AirGrid",
      categoriaPlanosId: idFazendaRadio,
      conteudoRicoHtml: `<h2>Conectividade profissional para o campo produzir, monitorar e vender sem parar</h2>
<p>Seja para o lazer da família na chácara ou para a gestão pesada da fazenda (emissão de NF-e, balanças, sistemas agrícolas e comunicação da sede com retiros), a <strong>Intervia</strong> possui engenharia própria para levar sinal de verdade à zona rural.</p>
<ul>
  <li><strong>Fibra Óptica Rural (Chácaras e Fazendas):</strong> Planos de 250MB a 500MB nas áreas com cobertura óptica rural.</li>
  <li><strong>Planos via Rádio &amp; AirGrid 23 - 27:</strong> Instalação de pontos via rádio de longo alcance (08MB a 40MB) com estudo de visada no local.</li>
  <li><strong>Montagem de Torres de Acesso:</strong> Projeto estrutural completo para vencer relevos e conectar sede, galpões e retiros.</li>
</ul>`,
      imagemDestaque: "/assets/images/planos/fazenda-radio-airgrid.webp",
      videoUrl: null,
      textoCta: "SOLICITAR VIABILIDADE TÉCNICA RURAL",
      linkCta: "",
      whatsappMensagem:
        "Olá! Preciso de internet rural (Chácara ou Fazenda) com Fibra Rural, ponto via rádio AirGrid ou montagem de torre de acesso. Pode verificar a viabilidade?",
      textoUrgencia: "Realizamos estudo de visada, instalação de pontos via rádio e montagem de torres de acesso no Vale do Araguaia.",
      mostrarUrgencia: true,
      mostrarProvaSocial: true,
      mostrarFaq: true,
      mostrarStickyCtaMobile: true,
      diferenciaisJson: JSON.stringify([
        {
          icone: "Radio",
          titulo: "Pontos via Rádio & AirGrid 23-27",
          descricao: "Equipamentos profissionais de longo alcance para chácaras e fazendas distantes do centro urbano.",
        },
        {
          icone: "TowerControl",
          titulo: "Montagem de Torres de Acesso",
          descricao: "Equipe própria especializada em instalação de torres estruturais para garantir visada limpa e sinal estável.",
        },
        {
          icone: "Sprout",
          titulo: "Pronta para o Agronegócio",
          descricao: "Estabilidade para emissão de NF-e rural, sistemas em nuvem, comunicação na sede e gestão agrícola.",
        },
        {
          icone: "MapPin",
          titulo: "Atuação no Vale do Araguaia",
          descricao: "Suporte técnico regional com base em Barra do Garças - MT para atendimento ágil no campo.",
        },
      ]),
      faqJson: JSON.stringify([
        {
          pergunta: "Como sei se minha chácara ou fazenda tem viabilidade para Fibra Rural ou Rádio?",
          resposta:
            "Basta clicar no botão de WhatsApp e enviar a localização (pin) da sua propriedade. Nossa equipe faz o estudo técnico de viabilidade e visada rapidamente.",
        },
        {
          pergunta: "Vocês fazem a montagem da torre de acesso na fazenda?",
          resposta:
            "Sim! Realizamos tanto a instalação de pontos via rádio (AirGrid 23-27) quanto a montagem de torres de acesso sob medida para a topografia da sua fazenda.",
        },
      ]),
      utmSourcePadrao: "google_ads_agro",
      utmCampaignPadrao: "lp_rural_chacaras_fazendas_2026",
      metaTitulo: "Internet Rural para Chácaras e Fazendas (Fibra e Rádio AirGrid) | Intervia",
      metaDescricao:
        "Internet Rural Intervia para Chácaras e Fazendas: Fibra Óptica Rural, Rádio AirGrid 23-27, instalação de pontos via rádio e montagem de torres de acesso.",
      ativo: true,
    },
  ];

  for (const lp of lpsPorNicho) {
    await prisma.landingPage.upsert({
      where: { slug: lp.slug },
      update: lp,
      create: lp,
    });
    console.log(`✅ LP nicho sincronizada: /lp/${lp.slug}`);
  }

  const totalFinal = await prisma.landingPage.count();
  console.log(`🎉 Total de Landing Pages oficiais Intervia no banco: ${totalFinal}`);
}

executarSeedLandingPages()
  .catch((e) => {
    console.error("❌ Erro no seeder de Landing Pages:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
