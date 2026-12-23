import "dotenv/config";
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

export const DADOS_OFICIAIS_QUEM_SOMOS = {
  tituloPrincipal: "Mais de 18 Anos Conectando Pessoas, Empresas e o Agronegócio no Vale do Araguaia",
  subtitulo:
    "Desde 02 de outubro de 2008, a Intervia une engenharia de telecomunicações de ponta, fibra óptica de ultra velocidade, conectividade rural via rádio/AirGrid e atendimento humano local para entregar a internet do seu jeito.",
  bannerPath: "/assets/images/institucional/banner-quem-somos-intervia.webp",
  bannerAlt: "Intervia — Mais de 18 anos conectando Barra do Garças e o Vale do Araguaia com Fibra Óptica e Rádio",
  historiaCompleta: `Fundada em 02 de outubro de 2008 na cidade de Barra do Garças, Estado de Mato Grosso, a INTERVIA SOLUCOES DE INFORMATICA LTDA - EPP (nome fantasia Intervia, CNPJ 10.388.952/0001-88) nasceu com um propósito claro e transformador: levar conectividade estável, rápida e transparente para lares, comércios, empresas e propriedades rurais que precisavam de um provedor regional comprometido de verdade com cada cliente.

Ao longo de mais de 18 anos de atuação contínua e situação cadastral ativa, acompanhamos de perto a evolução tecnológica da região do Vale do Araguaia. Investimos constantemente em rede própria de Fibra Óptica de alta capacidade (FTTH), roteadores Wi-Fi 6G de última geração, sistemas de enlace via Rádio e AirGrid 23 - 27, além de engenharia própria para instalação de pontos via rádio e montagem de torres de acesso em chácaras e fazendas onde os provedores convencionais não chegam.

Hoje, somos referência regional em satisfação dos clientes — alcançando nota 4,90 de 5 em Barra do Garças no ranking do MelhorPlano.net, destaque em Melhor Internet Gamer e Menor Latência regional (ping médio de 30 ms) segundo levantamentos do Minha Conexão e MelhorPlano.net, e a marca expressiva de mais de 23.050 tickets de atendimento resolvidos com agilidade, respeito e suporte técnico humanizado.

Nosso ecossistema digital vai muito além da velocidade de download: oferecemos o InterviaTV com canais em alta definição para smartphones, notebooks e Smart TVs, pacotes Fibra Ultra com HBO Max inclusa e uma Área do Cliente (SAC) completa com segunda via de faturas, notas fiscais, diagnóstico de conexão e função Auto Desbloqueio. Tudo isso operado sob rigorosa conformidade regulatória com a Agência Nacional de Telecomunicações (Anatel), transparência contratual e total respeito à Lei Geral de Proteção de Dados (LGPD).`,
  missao:
    "Conectar residências, pequenas e grandes empresas, chácaras e fazendas com internet de altíssima velocidade, baixa latência e estabilidade real, entregando atendimento técnico local, ágil e humanizado em toda a nossa área de cobertura.",
  visao:
    "Consolidar-se como o provedor de internet mais admirado, confiável e inovador do Vale do Araguaia, liderando em satisfação dos assinantes, tecnologia em fibra óptica e soluções rurais de alto desempenho.",
  valoresJson: [
    {
      titulo: "Compromisso Real com o Cliente",
      descricao:
        "Mais de 23.050 atendimentos resolvidos com pessoas reais, escuta ativa e foco total na solução rápida de cada demanda.",
    },
    {
      titulo: "Transparência e Conformidade Regulatória",
      descricao:
        "Operação 100% regularizada na Anatel (SCM), contratos claros, emissão de notas fiscais e respeito integral à LGPD.",
    },
    {
      titulo: "Excelência Técnica e Baixa Latência",
      descricao:
        "Investimento permanente em fibra óptica FTTH, tecnologia Wi-Fi 6G e enlaces rurais AirGrid para entregar velocidade de verdade.",
    },
    {
      titulo: "Presença Regional e Proximidade",
      descricao:
        "Mais de 18 anos de raízes firmes em Barra do Garças e região, conectando tanto a cidade quanto o agronegócio no campo.",
    },
    {
      titulo: "Inovação que Facilita a Vida",
      descricao:
        "Ecossistema completo com InterviaTV, HBO Max nos planos Fibra Ultra e Área do Cliente com Auto Desbloqueio e faturas digitais.",
    },
  ],
  razaoSocial: "INTERVIA SOLUCOES DE INFORMATICA LTDA - EPP",
  nomeFantasia: "Intervia",
  cnpj: "10.388.952/0001-88",
  situacaoCadastral: "ATIVA",
  dataAberturaCnpj: new Date("2008-10-02T00:00:00.000Z"),
  cnaePrincipal: "6110-8/03 - Serviços de Comunicação Multimídia - SCM",
  cnaesSecundarios:
    "6190-6/01 - Provedores de Acesso às Redes de Comunicações | 6209-1/00 - Suporte Técnico, Manutenção e Outros Serviços em Tecnologia da Informação",
  registroAnatel: "Ato Anatel nº 2.104, de 16 de abril de 2012 — Outorga SCM (Processo nº 53500.001316/2012)",
  descricaoRegulatoria:
    "Empresa matriz regularmente constituída em 02 de outubro de 2008, com situação cadastral ATIVA na Receita Federal do Brasil e autorizada pela Agência Nacional de Telecomunicações (Anatel) para prestação de Serviços de Comunicação Multimídia (SCM), operando com total transparência contratual e conformidade com a Lei Geral de Proteção de Dados Pessoais (Lei nº 13.709/2018).",
  enderecoCompleto: "Rua 21, Quadra 32, Lote 14, s/n – Jardim Ouro Fino, Barra do Garças – MT, CEP: 78600-582",
  telefoneContato: "(66) 3402-4100",
  whatsappContato: "(66) 9 8413-0316",
  emailContato: "adm@intervia.net.br",
  areaCobertura:
    "Barra do Garças, Pontal do Araguaia, Araguaiana, General Carneiro, Campinápolis, Nova Xavantina e Aragarças",
  horarioAtendimento: "Segunda a Sexta das 08h às 18h | Sábado das 08h às 12h | Plantão de Suporte Regional",
  metricasProvaSocialJson: [
    {
      valor: "18+ Anos",
      titulo: "de História e Solidez",
      detalhe: "CNPJ ativo desde 02 de outubro de 2008 em Barra do Garças - MT",
    },
    {
      valor: "4,90 / 5",
      titulo: "Satisfação dos Clientes",
      detalhe: "Destaque no ranking MelhorPlano.net em Barra do Garças",
    },
    {
      valor: "30 ms",
      titulo: "Menor Latência / Gamer",
      detalhe: "Destaque regional Minha Conexão / MelhorPlano.net para jogos e lives",
    },
    {
      valor: "23.050+",
      titulo: "Tickets Resolvidos",
      detalhe: "Suporte técnico local, ágil e humanizado de verdade",
    },
    {
      valor: "7 Cidades",
      titulo: "Cobertura Regional",
      detalhe: "Barra do Garças, Pontal, Aragarças, Araguaiana, General Carneiro, Campinápolis e Nova Xavantina",
    },
  ],
  diferenciaisJson: [
    {
      titulo: "Infraestrutura Moderna (Fibra Óptica & Wi-Fi 6G)",
      descricao:
        "Conexões 100% em Fibra Óptica com tecnologia Wi-Fi 6G de alta performance e empréstimo de roteador em comodato nos planos elegíveis.",
    },
    {
      titulo: "Conectividade Rural Completa (Fibra Rural, Rádio e Torres)",
      descricao:
        "Atendimento especializado para chácaras e fazendas com Fibra Óptica Rural, Rádio AirGrid 23 - 27, instalação de pontos via rádio e montagem de torres de acesso.",
    },
    {
      titulo: "InterviaTV & HBO Max Inclusos",
      descricao:
        "Entretenimento em alta definição para smartphones, notebooks e Smart TVs com InterviaTV e assinatura HBO Max inclusos nos planos Fibra Ultra.",
    },
    {
      titulo: "Área do Cliente (SAC) com Auto Desbloqueio",
      descricao:
        "Portal digital prático para consultar faturas, baixar PDF/PIX, emitir notas fiscais, abrir chamados técnicos e realizar Auto Desbloqueio com autonomia.",
    },
    {
      titulo: "Suporte Técnico Local Humanizado",
      descricao:
        "Mais de 23.050 atendimentos concluídos com equipe técnica regional que conhece a cidade e o campo e resolve com rapidez.",
    },
    {
      titulo: "Melhor Experiência Gamer & Home Office",
      descricao:
        "Ping médio de 30 ms em rankings regionais, proporcionando estabilidade superior para jogos online, videochamadas corporativas e transmissões ao vivo.",
    },
  ],
  ctaTitulo: "Pronto para viver a experiência Intervia na sua casa, empresa ou fazenda?",
  ctaTexto:
    "Fale agora com a nossa equipe comercial pelo WhatsApp, consulte a cobertura para o seu endereço e descubra por que temos nota 4,90 de 5 em satisfação dos clientes.",
  ctaWhatsappMsg:
    "Olá! Li a história da Intervia na página Quem Somos e gostaria de conhecer os planos disponíveis para meu endereço.",
  ativo: true,
};

async function executarSeedQuemSomos() {
  console.log("🚀 Sincronizando dados oficiais da página Quem Somos (institucional_quem_somos)...");

  const existente = await prisma.institucionalQuemSomos.findFirst({ orderBy: { id: "asc" } });
  if (existente) {
    await prisma.institucionalQuemSomos.update({
      where: { id: existente.id },
      data: DADOS_OFICIAIS_QUEM_SOMOS,
    });
    console.log(`✅ Registro institucional_quem_somos (id=${existente.id}) atualizado com sucesso!`);
  } else {
    const criado = await prisma.institucionalQuemSomos.create({
      data: DADOS_OFICIAIS_QUEM_SOMOS,
    });
    console.log(`✅ Registro institucional_quem_somos (id=${criado.id}) criado com sucesso!`);
  }
}

executarSeedQuemSomos()
  .catch((err) => {
    console.error("❌ Erro no seeder Quem Somos:", err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
