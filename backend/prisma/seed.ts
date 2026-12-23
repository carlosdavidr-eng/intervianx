import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  console.log("Iniciando seed Intervia Fibra Óptica (MySQL: intervia)...");

  const totalAdmins = await prisma.usuario.count({
    where: { perfil: "admin" },
  });
  console.log(`Administradores ativos no banco: ${totalAdmins}`);

  // 1. Configurações institucionais Intervia
  const configuracoes = [
    { chave: "site_nome", valor: "Intervia", descricao: "Nome Fantasia da marca" },
    { chave: "empresa_razao_social", valor: "INTERVIA SOLUCOES DE INFORMATICA LTDA", descricao: "Razão Social" },
    { chave: "empresa_cnpj", valor: "10.388.952/0001-88", descricao: "CNPJ oficial" },
    { chave: "empresa_cnae", valor: "61.10-8-03", descricao: "CNAE Principal SCM" },
    { chave: "site_titulo", valor: "Intervia Fibra Óptica — A internet do seu jeito.", descricao: "Título SEO do site" },
    { chave: "site_descricao", valor: "Provedor de Internet Fibra Óptica em Barra do Garças - MT. Planos residenciais, Link Dedicado empresarial e Internet Rural.", descricao: "Descrição SEO do site" },
    { chave: "site_url", valor: "https://intervia.net.br", descricao: "URL principal do site" },
    { chave: "email_contato", valor: "adm@intervia.net.br", descricao: "E-mail institucional" },
    { chave: "telefone", valor: "(66) 3402-4100", descricao: "Telefone oficial" },
    { chave: "whatsapp", valor: "556634024100", descricao: "WhatsApp oficial" },
    { chave: "endereco", valor: "Rua C, Quadra 32, Lote 14, Jardim Ouro Fino, Barra do Garças - MT, CEP 78.600-584", descricao: "Endereço sede" },
  ];

  for (const config of configuracoes) {
    await prisma.configuracaoSite.upsert({
      where: { chave: config.chave },
      update: { valor: config.valor, descricao: config.descricao },
      create: config,
    });
  }

  // 2. Áreas de Cobertura Fibra Óptica (Barra do Garças - MT e região)
  const areas = [
    { cidade: "Barra do Garças", uf: "MT", bairro: "Jardim Ouro Fino", cepInicio: "78600500", cepFim: "78600699", statusViabilidade: "disponivel", velocidadeMaximaMbps: 1000, tecnologia: "FTTH" },
    { cidade: "Barra do Garças", uf: "MT", bairro: "Centro", cepInicio: "78600000", cepFim: "78600499", statusViabilidade: "disponivel", velocidadeMaximaMbps: 1000, tecnologia: "FTTH" },
    { cidade: "Barra do Garças", uf: "MT", bairro: "Cidade Velha / Jardim Araguaia", cepInicio: "78600700", cepFim: "78605999", statusViabilidade: "disponivel", velocidadeMaximaMbps: 1000, tecnologia: "FTTH" },
    { cidade: "Barra do Garças", uf: "MT", bairro: "Nova Barra / São José", cepInicio: "78606000", cepFim: "78609999", statusViabilidade: "em_expansao", velocidadeMaximaMbps: 600, tecnologia: "FTTH" },
    { cidade: "Pontal do Araguaia", uf: "MT", bairro: "Região Central", cepInicio: "78698000", cepFim: "78698999", statusViabilidade: "sob_consulta_b2b", velocidadeMaximaMbps: 1000, tecnologia: "FTTH / Dedicado" },
    { cidade: "Aragarças", uf: "GO", bairro: "Setor Central", cepInicio: "76240000", cepFim: "76240999", statusViabilidade: "sob_consulta_b2b", velocidadeMaximaMbps: 1000, tecnologia: "FTTH / Dedicado" },
  ];

  for (const area of areas) {
    await prisma.areaCobertura.upsert({
      where: {
        cidade_uf_bairro_cepInicio_cepFim: {
          cidade: area.cidade,
          uf: area.uf,
          bairro: area.bairro,
          cepInicio: area.cepInicio,
          cepFim: area.cepFim,
        },
      },
      update: area,
      create: area,
    });
  }

  // 3. Planos Fibra B2C & B2B
  const planos = [
    {
      nome: "Fibra 400 Mega",
      slug: "fibra-400-mega",
      titulo: "Intervia Fibra 400 Mega (Residencial)",
      descricaoCurta: "100% Fibra Óptica com Wi-Fi Dual Band, ideal para streaming 4K, estudos e home office.",
      descricao: "Plano residencial FTTH de 400 Mega com instalação ágil em Barra do Garças - MT, Wi-Fi Dual Band incluso e suporte técnico local humanizado.",
      precoReferencia: 99.9,
      categoriaBadge: "Residencial B2C",
      destaqueConversao: "Mais Econômico",
      tipoReuniao: "Instalação Técnica Fibra",
      duracaoMinutos: 60,
      ordem: 1,
    },
    {
      nome: "Fibra 600 Mega",
      slug: "fibra-600-mega",
      titulo: "Intervia Fibra 600 Mega + Wi-Fi 6",
      descricaoCurta: "Ultra velocidade com roteador Wi-Fi 6 incluso para famílias conectadas e jogos online.",
      descricao: "Plano residencial FTTH de 600 Mega com baixa latência, roteador Wi-Fi 6 incluso e opção de expansão Wi-Fi Mesh.",
      precoReferencia: 129.9,
      categoriaBadge: "Residencial B2C",
      destaqueConversao: "Mais Vendido",
      tipoReuniao: "Instalação Técnica Fibra",
      duracaoMinutos: 60,
      ordem: 2,
    },
    {
      nome: "Fibra 1 Giga",
      slug: "fibra-1-giga",
      titulo: "Intervia Fibra 1 Giga Ultra + Wi-Fi 6",
      descricaoCurta: "Máxima performance óptica para criadores, casas inteligentes e alto tráfego simultâneo.",
      descricao: "Plano residencial FTTH de 1000 Mega (1 Giga) com roteador Wi-Fi 6 de alta potência e prioridade no suporte técnico.",
      precoReferencia: 169.9,
      categoriaBadge: "Residencial B2C",
      destaqueConversao: "Máxima Velocidade",
      tipoReuniao: "Instalação Técnica Fibra",
      duracaoMinutos: 60,
      ordem: 3,
    },
    {
      nome: "Link Dedicado Corporativo",
      slug: "link-dedicado-corporativo",
      titulo: "Link Dedicado Corporativo (B2B)",
      descricaoCurta: "Banda 100% garantida e simétrica, IP Fixo dedicado e SLA contratual para empresas.",
      descricao: "Conectividade corporativa de missão crítica com simetria total de download/upload, IP Fixo, SLA contratual e suporte NOC direto.",
      precoReferencia: 599.0,
      categoriaBadge: "Empresarial B2B",
      destaqueConversao: "SLA Garantido",
      tipoReuniao: "Consultoria B2B / Viabilidade",
      duracaoMinutos: 45,
      ordem: 4,
    },
  ];

  for (const plano of planos) {
    await prisma.servico.upsert({
      where: { slug: plano.slug },
      update: plano,
      create: plano,
    });
  }

  // 4. Canais de Atendimento Intervia
  const canais = [
    {
      nome: "Central Telefônica & WhatsApp Intervia",
      tipo: "whatsapp",
      linkOuNumero: "556634024100",
      mensagemBoasVindas: "Olá! Gostaria de verificar cobertura e conhecer os planos de Fibra Óptica da Intervia.",
      ativo: true,
      ordem: 1,
    },
    {
      nome: "E-mail Institucional",
      tipo: "email",
      linkOuNumero: "adm@intervia.net.br",
      mensagemBoasVindas: "Atendimento administrativo, comercial e DPO/LGPD Intervia.",
      ativo: true,
      ordem: 2,
    },
  ];

  for (const canal of canais) {
    const existe = await prisma.canalAtendimento.findFirst({ where: { nome: canal.nome } });
    if (!existe) {
      await prisma.canalAtendimento.create({ data: canal });
    }
  }

  console.log("Seed Intervia concluído com sucesso!");
}

main()
  .catch((e) => {
    console.error("Erro ao executar seed Intervia:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
