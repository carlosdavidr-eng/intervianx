import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

const NOTICIAS_INICIAIS = [
  {
    titulo:
      "Intervia marca presença em grande evento em Barra do Garças com Wi-Fi gratuito e estande interativo",
    slug: "intervia-evento-barra-do-garcas-wifi-gratuito-2026",
    resumo:
      "Nosso estande interativo leva Wi-Fi 6G gratuito de alta velocidade, demonstração do InterviaTV e atendimento consultivo para moradores e produtores de Barra do Garças e região.",
    conteudo: [
      "A Intervia está presente em mais um grande encontro da comunidade em Barra do Garças - MT, oferecendo pontos de Wi-Fi 6G gratuito de alta densidade para visitantes, expositores e imprensa.",
      "Em nosso estande interativo, o público pode testar ao vivo a baixa latência da nossa rede 100% Fibra Óptica, conhecer a programação em alta definição do InterviaTV + HBO Max e consultar instantaneamente a cobertura para residências, empresas, chácaras e fazendas.",
      "Nossa equipe técnica local também realiza demonstrações de equipamentos Wi-Fi 6G e esclarece dúvidas sobre projetos rurais com pontos via rádio AirGrid e montagem de torres de acesso.",
      "Visite o espaço da Intervia, participe das ativações e conheça a internet do seu jeito no Vale do Araguaia!",
    ].join("\n\n"),
    categoria: "eventos",
    statusEvento: "ao_vivo",
    dataEvento: new Date("2026-12-20T14:00:00.000Z"),
    localEvento: "Parque de Exposições • Barra do Garças - MT",
    imagemCapa: "/assets/images/institucional/banner-quem-somos-intervia.webp",
    galeriaJson: JSON.stringify([
      "/assets/images/institucional/banner-quem-somos-intervia.webp",
      "/assets/images/planos/fibra-ultra.webp",
      "/assets/images/planos/residencial-pme.webp",
    ]),
    videoPreviewUrl: null,
    midiaKitUrl: "/uploads/midia-kit/release-intervia-2026.txt",
    destaque: true,
    status: "publicado",
    publicadoEm: new Date("2026-12-18T12:00:00.000Z"),
  },
  {
    titulo:
      "Expansão 2026: Fibra Óptica da Intervia chega a mais chácaras e propriedades rurais na região",
    slug: "expansao-fibra-optica-chacaras-fazendas-2026",
    resumo:
      "Mais velocidade, estabilidade e planos de 250MB a 500MB para quem vive ou produz fora da área urbana no Vale do Araguaia.",
    conteudo: [
      "Ao longo de 2026, a Intervia acelerou o cronograma de expansão de rede óptica e enlaces rurais em Barra do Garças, Pontal do Araguaia, Aragarças e estradas vicinais do Vale do Araguaia.",
      "Produtores rurais e famílias em chácaras e fazendas agora contam com planos dedicados de 250MB, 300MB, 400MB e 500MB em Fibra Óptica Rural, além de soluções via Rádio / AirGrid 23-27 com estudo de visada e montagem própria de torres de acesso.",
      "A conectividade estável no campo garante emissão de NF-e sem quedas, gestão agrícola em nuvem, reuniões em vídeo e comunicação direta entre sede e retiros.",
    ].join("\n\n"),
    categoria: "infraestrutura",
    statusEvento: "nenhum",
    dataEvento: null,
    localEvento: "Barra do Garças e Vale do Araguaia - MT",
    imagemCapa: "/assets/images/planos/fazenda-fibra.webp",
    galeriaJson: JSON.stringify([
      "/assets/images/planos/fazenda-fibra.webp",
      "/assets/images/planos/chacara-fibra.webp",
      "/assets/images/planos/fazenda-radio-airgrid.webp",
    ]),
    videoPreviewUrl: null,
    midiaKitUrl: null,
    destaque: false,
    status: "publicado",
    publicadoEm: new Date("2026-12-14T15:00:00.000Z"),
  },
  {
    titulo:
      "Conheça os novos Planos Fibra Ultra: até 900MB com InterviaTV e HBO Max inclusos",
    slug: "novos-planos-fibra-ultra-interviatv-hbo-max-2026",
    resumo:
      "Famílias e criadores de conteúdo agora aproveitam de 600MB a 900MB com Wi-Fi 6G, InterviaTV em HD e HBO Max inclusos na mensalidade.",
    conteudo: [
      "A linha Fibra Ultra 2026 da Intervia foi desenhada para residências conectadas com múltiplos dispositivos simultâneos, Smart TVs 4K, home office e jogos online.",
      "Com velocidades de 600MB, 700MB, 800MB e 900MB, todos os pacotes Fibra Ultra já incluem acesso ao InterviaTV (canais em HD no celular, notebook e Smart TV) e à plataforma HBO Max.",
      "Além disso, a instalação é realizada pela nossa equipe técnica própria de Barra do Garças com roteadores modernos de alto alcance.",
    ].join("\n\n"),
    categoria: "novidades",
    statusEvento: "nenhum",
    dataEvento: null,
    localEvento: "Barra do Garças - MT",
    imagemCapa: "/assets/images/planos/fibra-ultra.webp",
    galeriaJson: JSON.stringify(["/assets/images/planos/fibra-ultra.webp"]),
    videoPreviewUrl: null,
    midiaKitUrl: null,
    destaque: false,
    status: "publicado",
    publicadoEm: new Date("2026-12-10T14:00:00.000Z"),
  },
  {
    titulo:
      "Intervia apoia esporte e ações sociais em Barra do Garças ao longo de 2026",
    slug: "intervia-apoio-esporte-acoes-sociais-2026",
    resumo:
      "Conectando pessoas dentro e fora das telas: iniciativas esportivas, culturais e solidárias apoiadas pela Intervia na nossa cidade.",
    conteudo: [
      "Acreditamos que estar conectado vai muito além dos cabos de fibra óptica. Em 2026, a Intervia reforçou seu compromisso comunitário apoiando torneios esportivos locais, eventos culturais e campanhas solidárias em Barra do Garças e Pontal do Araguaia.",
      "Cada ação conta com a participação ativa da nossa equipe e infraestrutura de internet gratuita para organização e transmissão dos eventos.",
    ].join("\n\n"),
    categoria: "comunidade",
    statusEvento: "proximo",
    dataEvento: new Date("2026-12-28T13:00:00.000Z"),
    localEvento: "Porto do Baé • Barra do Garças - MT",
    imagemCapa: "/assets/images/planos/chacara-fibra.webp",
    galeriaJson: JSON.stringify(["/assets/images/planos/chacara-fibra.webp"]),
    videoPreviewUrl: null,
    midiaKitUrl: null,
    destaque: false,
    status: "publicado",
    publicadoEm: new Date("2026-12-06T12:00:00.000Z"),
  },
  {
    titulo:
      "Com mais de 18 anos de história, Intervia segue em destaque regional por satisfação e menor latência",
    slug: "intervia-18-anos-destaque-satisfacao-latencia-2026",
    resumo:
      "Fundada em 02 de outubro de 2008, a Intervia celebra nota 4,90/5 em satisfação, ping médio de 30 ms e mais de 23.050 atendimentos resolvidos.",
    conteudo: [
      "Desde 02 de outubro de 2008, a INTERVIA SOLUCOES DE INFORMATICA LTDA - EPP (CNPJ 10.388.952/0001-88, outorga Anatel SCM Ato nº 2.104/2012) construiu uma trajetória sólida no Vale do Araguaia.",
      "Em 2026, seguimos em destaque nos rankings regionais com nota 4,90 de 5 em satisfação dos clientes (MelhorPlano.net), reconhecimento como Melhor Internet Gamer / Menor Latência (ping médio de 30 ms) e mais de 23.050 tickets resolvidos com suporte local humanizado.",
    ].join("\n\n"),
    categoria: "na_midia",
    statusEvento: "nenhum",
    dataEvento: null,
    localEvento: "Vale do Araguaia • MT / GO",
    imagemCapa: "/assets/images/planos/empresarial-grande-porte.webp",
    galeriaJson: JSON.stringify([
      "/assets/images/planos/empresarial-grande-porte.webp",
      "/assets/images/institucional/banner-quem-somos-intervia.webp",
    ]),
    videoPreviewUrl: null,
    midiaKitUrl: "/uploads/midia-kit/release-intervia-2026.txt",
    destaque: false,
    status: "publicado",
    publicadoEm: new Date("2026-12-02T11:00:00.000Z"),
  },
  {
    titulo:
      "Cobertura completa: bastidores, fotos e melhores momentos da nossa participação comunitária",
    slug: "cobertura-completa-evento-comunitario-2026",
    resumo:
      "Confira o álbum oficial de fotos e os destaques do encontro com assinantes, parceiros e famílias de Barra do Garças.",
    conteudo: [
      "Reunimos neste especial os melhores registros fotográficos da participação da Intervia junto aos nossos assinantes e parceiros comerciais.",
      "Obrigado a todos que passaram pelo nosso estande para testar a velocidade da fibra, tirar dúvidas técnicas e celebrar mais um ano de conexão de verdade.",
    ].join("\n\n"),
    categoria: "eventos",
    statusEvento: "concluido",
    dataEvento: new Date("2026-11-22T18:00:00.000Z"),
    localEvento: "Centro • Barra do Garças - MT",
    imagemCapa: "/assets/images/planos/residencial-pme.webp",
    galeriaJson: JSON.stringify([
      "/assets/images/planos/residencial-pme.webp",
      "/assets/images/planos/fibra-ultra.webp",
    ]),
    videoPreviewUrl: null,
    midiaKitUrl: null,
    destaque: false,
    status: "publicado",
    publicadoEm: new Date("2026-11-23T15:00:00.000Z"),
  },
];

const SOCIAL_POSTS_INICIAIS = [
  {
    plataforma: "instagram",
    formato: "reel_9_16",
    tituloCurto: "Bastidores da nossa equipe de Fibra Óptica em campo — Barra do Garças/MT",
    legenda:
      "Nossa equipe técnica em ação garantindo sinal óptico limpo, baixa latência e instalação rápida em Barra do Garças e região. A internet do seu jeito!",
    imagemCapa: "/assets/images/planos/residencial-pme.webp",
    galeriaJson: JSON.stringify([
      "/assets/images/planos/residencial-pme.webp",
      "/assets/images/institucional/banner-quem-somos-intervia.webp",
    ]),
    videoLoopUrl: null,
    urlOriginal: "https://www.instagram.com/intervianet/",
    destaqueFixado: true,
    ordem: 1,
    ativo: true,
    publicadoEm: new Date("2026-12-17T16:00:00.000Z"),
  },
  {
    plataforma: "instagram",
    formato: "post_4_5",
    tituloCurto: "Fibra Ultra até 900MB com InterviaTV + HBO Max inclusos!",
    legenda:
      "Ultra velocidade 100% fibra óptica + Wi-Fi 6G + canais em HD no InterviaTV e filmes/séries na HBO Max. Assine agora pelo site!",
    imagemCapa: "/assets/images/planos/fibra-ultra.webp",
    galeriaJson: null,
    videoLoopUrl: null,
    urlOriginal: "https://www.instagram.com/intervianet/",
    destaqueFixado: true,
    ordem: 2,
    ativo: true,
    publicadoEm: new Date("2026-12-15T14:00:00.000Z"),
  },
  {
    plataforma: "youtube",
    formato: "reel_9_16",
    tituloCurto: "Wi-Fi 2.4GHz vs 5GHz & Wi-Fi 6G: como aproveitar 100% da velocidade do seu plano",
    legenda:
      "Entenda por que conectar na rede 5 GHz / Wi-Fi 6G ou usar cabo Gigabit faz toda a diferença nos planos de 500MB a 900MB.",
    imagemCapa: "/assets/images/planos/empresarial-grande-porte.webp",
    galeriaJson: null,
    videoLoopUrl: "https://www.youtube.com/watch?v=MX-T2g7Aswg",
    urlOriginal: "https://www.youtube.com/channel/UCl6l5i8oV6FYjhfgfDwc62Q",
    destaqueFixado: true,
    ordem: 3,
    ativo: true,
    publicadoEm: new Date("2026-12-12T18:00:00.000Z"),
  },
  {
    plataforma: "instagram",
    formato: "carrossel",
    tituloCurto: "Internet na Chácara e Fazenda? Temos Fibra e Rádio AirGrid para a zona rural",
    legenda:
      "Levamos sinal onde os outros não chegam: Fibra Rural até 500MB, pontos via Rádio AirGrid 23-27 e montagem de torres de acesso no Vale do Araguaia.",
    imagemCapa: "/assets/images/planos/fazenda-fibra.webp",
    galeriaJson: JSON.stringify([
      "/assets/images/planos/fazenda-fibra.webp",
      "/assets/images/planos/chacara-fibra.webp",
      "/assets/images/planos/fazenda-radio-airgrid.webp",
    ]),
    videoLoopUrl: null,
    urlOriginal: "https://www.instagram.com/intervianet/",
    destaqueFixado: false,
    ordem: 4,
    ativo: true,
    publicadoEm: new Date("2026-12-09T15:00:00.000Z"),
  },
  {
    plataforma: "facebook",
    formato: "post_4_5",
    tituloCurto: "2ª via de fatura e Auto Desbloqueio em poucos cliques pelo nosso SAC",
    legenda:
      "Mais praticidade no seu dia a dia: acesse sac.intervia.net.br/sac para gerar PIX, baixar Notas Fiscais ou liberar sua conexão no Auto Desbloqueio.",
    imagemCapa: "/assets/images/planos/chacara-radio.webp",
    galeriaJson: null,
    videoLoopUrl: null,
    urlOriginal: "https://www.facebook.com/interviainternet/",
    destaqueFixado: false,
    ordem: 5,
    ativo: true,
    publicadoEm: new Date("2026-12-05T13:00:00.000Z"),
  },
  {
    plataforma: "x",
    formato: "post_4_5",
    tituloCurto: "Ping baixo para jogar sem travar? Conheça nossa rota otimizada em Barra do Garças",
    legenda:
      "Destaque regional em menor latência (ping médio de 30 ms). Faça agora o teste de velocidade no nosso portal!",
    imagemCapa: "/assets/images/planos/fazenda-radio-airgrid.webp",
    galeriaJson: null,
    videoLoopUrl: null,
    urlOriginal: "https://www.instagram.com/intervianet/",
    destaqueFixado: false,
    ordem: 6,
    ativo: true,
    publicadoEm: new Date("2026-12-01T17:00:00.000Z"),
  },
];

const MIDIA_KIT_INICIAIS = [
  {
    titulo: "Logo Oficial Intervia (Vetor SVG Alta Resolução)",
    descricao: "Logotipo principal oficial da marca Intervia para uso editorial, imprensa e patrocínios.",
    tipo: "logo",
    arquivoUrl: "/imagens/marca/intervia-principal-colorida.svg",
    ativo: true,
    ordem: 1,
  },
  {
    titulo: "Release Institucional 2026 — 18 Anos de Intervia",
    descricao: "Texto institucional oficial com dados regulatórios Anatel SCM, CNPJ, cobertura e marcos de 2026.",
    tipo: "release",
    arquivoUrl: "/uploads/midia-kit/release-intervia-2026.txt",
    ativo: true,
    ordem: 2,
  },
  {
    titulo: "Banner Oficial & Fotos Institucionais (Alta Resolução)",
    descricao: "Imagem institucional oficial Intervia pronta para matérias jornalísticas e divulgação de eventos.",
    tipo: "fotos",
    arquivoUrl: "/assets/images/institucional/banner-quem-somos-intervia.webp",
    ativo: true,
    ordem: 3,
  },
];

async function executar() {
  console.log("🚀 Sincronizando Hub Editorial & Social 'Intervia e Você' no MySQL...");

  for (const n of NOTICIAS_INICIAIS) {
    await prisma.noticiaEvento.upsert({
      where: { slug: n.slug },
      update: n,
      create: n,
    });
  }

  for (const p of SOCIAL_POSTS_INICIAIS) {
    const existe = await prisma.socialPostCarrossel.findFirst({
      where: { tituloCurto: p.tituloCurto },
    });
    if (existe) {
      await prisma.socialPostCarrossel.update({ where: { id: existe.id }, data: p });
    } else {
      await prisma.socialPostCarrossel.create({ data: p });
    }
  }

  for (const m of MIDIA_KIT_INICIAIS) {
    const existe = await prisma.midiaKitArquivo.findFirst({
      where: { titulo: m.titulo },
    });
    if (existe) {
      await prisma.midiaKitArquivo.update({ where: { id: existe.id }, data: m });
    } else {
      await prisma.midiaKitArquivo.create({ data: m });
    }
  }

  const [tN, tS, tM] = await Promise.all([
    prisma.noticiaEvento.count(),
    prisma.socialPostCarrossel.count(),
    prisma.midiaKitArquivo.count(),
  ]);
  console.log(`✅ Intervia e Você sincronizado! Notícias/Eventos=${tN}, Social=${tS}, Mídia Kit=${tM}`);
}

executar()
  .catch((e) => {
    console.error("❌ Erro no seeder Intervia e Você:", e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
