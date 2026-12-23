import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

const FERIADOS_OFICIAIS = [
  // 2026 — Nacionais + MT + Barra do Garças
  { data: "2026-01-01", descricao: "Confraternização Universal", tipo: "nacional" },
  { data: "2026-02-17", descricao: "Carnaval", tipo: "nacional" },
  { data: "2026-04-03", descricao: "Sexta-Feira Santa (Paixão de Cristo)", tipo: "nacional" },
  { data: "2026-04-21", descricao: "Tiradentes", tipo: "nacional" },
  { data: "2026-05-01", descricao: "Dia Mundial do Trabalho", tipo: "nacional" },
  { data: "2026-06-04", descricao: "Corpus Christi", tipo: "nacional" },
  { data: "2026-09-07", descricao: "Independência do Brasil", tipo: "nacional" },
  { data: "2026-09-15", descricao: "Aniversário de Barra do Garças - MT", tipo: "municipal" },
  { data: "2026-10-12", descricao: "Nossa Senhora Aparecida", tipo: "nacional" },
  { data: "2026-11-02", descricao: "Finados", tipo: "nacional" },
  { data: "2026-11-15", descricao: "Proclamação da República", tipo: "nacional" },
  { data: "2026-11-20", descricao: "Dia Nacional de Zumbi e da Consciência Negra", tipo: "nacional" },
  { data: "2026-12-25", descricao: "Natal", tipo: "nacional" },
  // 2027 — Nacionais + Barra do Garças
  { data: "2027-01-01", descricao: "Confraternização Universal", tipo: "nacional" },
  { data: "2027-02-09", descricao: "Carnaval", tipo: "nacional" },
  { data: "2027-03-26", descricao: "Sexta-Feira Santa (Paixão de Cristo)", tipo: "nacional" },
  { data: "2027-04-21", descricao: "Tiradentes", tipo: "nacional" },
  { data: "2027-05-01", descricao: "Dia Mundial do Trabalho", tipo: "nacional" },
  { data: "2027-05-27", descricao: "Corpus Christi", tipo: "nacional" },
  { data: "2027-09-07", descricao: "Independência do Brasil", tipo: "nacional" },
  { data: "2027-09-15", descricao: "Aniversário de Barra do Garças - MT", tipo: "municipal" },
  { data: "2027-10-12", descricao: "Nossa Senhora Aparecida", tipo: "nacional" },
  { data: "2027-11-02", descricao: "Finados", tipo: "nacional" },
  { data: "2027-11-15", descricao: "Proclamação da República", tipo: "nacional" },
  { data: "2027-11-20", descricao: "Dia Nacional de Zumbi e da Consciência Negra", tipo: "nacional" },
  { data: "2027-12-25", descricao: "Natal", tipo: "nacional" },
];

const FAQS_RICOS_INTERVIA = [
  {
    categoria: "Financeiro & Faturas",
    pergunta: "Como emitir a 2ª via da fatura, pagar com PIX ou baixar a Nota Fiscal?",
    respostaCompleta: [
      "Você pode emitir a 2ª via da sua fatura e copiar o código PIX Copia e Cola em menos de 1 minuto pelo portal oficial do SAC da Intervia:",
      "1. Acesse https://sac.intervia.net.br/sac (botão em destaque no topo desta página).",
      "2. Informe o CPF ou CNPJ do titular do contrato.",
      "3. No menu Financeiro, visualize faturas em aberto, gere o QR Code PIX (baixa instantânea) ou faça o download do boleto e da Nota Fiscal em PDF.",
      "Se preferir, nossa equipe também envia a 2ª via pelo WhatsApp oficial (66) 9 8413-0316.",
    ].join("\n\n"),
    midiaTipo: "nenhuma",
    midiaUrl: null,
    imagemPath: null,
    ordem: 1,
  },
  {
    categoria: "Financeiro & Faturas",
    pergunta: "Minha internet foi reduzida ou suspensa por atraso. Como usar o Auto Desbloqueio?",
    respostaCompleta: [
      "O Auto Desbloqueio (desbloqueio em confiança) permite restabelecer sua conexão imediatamente pelo portal oficial do SAC enquanto o pagamento é compensado:",
      "1. Entre em https://sac.intervia.net.br/sac com o CPF/CNPJ do titular.",
      "2. Clique em 'Desbloqueio em Confiança / Auto Desbloqueio' no contrato em aberto.",
      "3. Confirme a liberação — em poucos minutos sua ONU/roteador restabelece a navegação normal.",
      "Dica: pagando via PIX diretamente pelo SAC, a baixa é automática e rápida.",
    ].join("\n\n"),
    midiaTipo: "nenhuma",
    midiaUrl: null,
    imagemPath: null,
    ordem: 2,
  },
  {
    categoria: "Wi-Fi & Rede",
    pergunta: "Qual a diferença entre Wi-Fi 2.4 GHz, Wi-Fi 5 GHz, Wi-Fi 6G e Cabo Gigabit?",
    respostaCompleta: [
      "Para aproveitar toda a velocidade dos planos Intervia (500MB a 900MB Fibra Ultra), o tipo de conexão no seu dispositivo faz toda a diferença:",
      "• Wi-Fi 2.4 GHz: atravessa mais paredes e alcança mais longe, porém tem limite físico médio entre 40 e 90 Mbps devido à largura de canal e interferências.",
      "• Wi-Fi 5 GHz e Wi-Fi 6G: entregam velocidades reais de 300 a 900+ Mbps com latência muito menor — ideais para Smart TVs 4K, notebooks e smartphones modernos.",
      "• Cabo de Rede Cat5e/Cat6 Gigabit: estabilidade absoluta (até 1.000 Mbps) e menor ping possível para jogos competitivos, transmissões ao vivo e empresas.",
      "Você pode testar seu desempenho agora mesmo na página Teste de Velocidade com diagnóstico automático Wi-Fi vs. LAN.",
    ].join("\n\n"),
    midiaTipo: "imagem",
    midiaUrl: null,
    imagemPath: "/assets/images/planos/fibra-ultra.webp",
    ordem: 3,
  },
  {
    categoria: "InterviaTV & HBO Max",
    pergunta: "Como funciona o InterviaTV e a HBO Max nos planos Fibra Ultra?",
    respostaCompleta: [
      "Os planos Fibra Ultra (600MB, 700MB, 800MB e 900MB) já incluem dois benefícios de entretenimento sem custo extra:",
      "• InterviaTV: plataforma com canais em alta definição para assistir no smartphone, tablet, notebook ou Smart TV.",
      "• HBO Max: acesso completo a filmes, séries originais, campeonatos esportivos e estreias diretamente no aplicativo oficial.",
      "Após a ativação da sua fibra, nossa equipe de suporte libera suas credenciais de acesso e orienta o primeiro login passo a passo.",
    ].join("\n\n"),
    midiaTipo: "imagem",
    midiaUrl: null,
    imagemPath: "/assets/images/planos/fibra-ultra.webp",
    ordem: 4,
  },
  {
    categoria: "Planos & Benefícios",
    pergunta: "O roteador já vem incluso nos planos da Intervia?",
    respostaCompleta: [
      "Sim! Os planos Residenciais & Pequenas Empresas (500MB a 900MB), Empresariais de Grande Porte (500Mbps a 700Mbps) e Fibra Ultra incluem roteador de alto desempenho em regime de comodato.",
      "Trabalhamos com equipamentos modernos Dual Band e tecnologia Wi-Fi 6G, configurados pela nossa equipe técnica local no momento da instalação para entregar o melhor sinal na sua casa ou empresa.",
    ].join("\n\n"),
    midiaTipo: "imagem",
    midiaUrl: null,
    imagemPath: "/assets/images/planos/residencial-pme.webp",
    ordem: 5,
  },
  {
    categoria: "Rural & Rádio",
    pergunta: "A Intervia atende chácaras, sítios e fazendas na Zona Rural?",
    respostaCompleta: [
      "Sim! Possuímos engenharia própria para levar internet de verdade ao campo em Barra do Garças, Pontal do Araguaia, Aragarças e todo o Vale do Araguaia.",
      "• Chácara e Fazenda via Fibra Óptica: planos de 250MB a 500MB onde já existe rede óptica rural.",
      "• Chácara e Fazenda via Rádio / AirGrid 23-27: realizamos estudo de visada, instalação de pontos via rádio de longo alcance e montagem completa de torres de acesso estruturais.",
      "Assista ao vídeo abaixo ou envie a localização GPS da sua propriedade pelo WhatsApp (66) 9 8413-0316 para consultar a viabilidade.",
    ].join("\n\n"),
    midiaTipo: "youtube",
    midiaUrl: "https://www.youtube.com/watch?v=MX-T2g7Aswg",
    imagemPath: null,
    ordem: 6,
  },
  {
    categoria: "Suporte & Instalações",
    pergunta: "Minha internet caiu ou a luz LOS está piscando vermelho. O que fazer?",
    respostaCompleta: [
      "Siga este passo a passo rápido antes de abrir chamado:",
      "1. Verifique se a fonte de energia da ONU (aparelho da fibra) e do roteador está bem conectada à tomada.",
      "2. Desligue ambos da tomada por 30 segundos e ligue novamente, aguardando 2 minutos para sincronizar.",
      "3. Observe a luz LOS na ONU: se continuar piscando em vermelho, indica interrupção no cabo óptico ou na caixa da rua — não dobre nem force o cordão fino da fibra.",
      "4. Abra um chamado técnico imediatamente pelo portal https://sac.intervia.net.br/sac ou chame o suporte no WhatsApp (66) 9 8413-0316.",
    ].join("\n\n"),
    midiaTipo: "nenhuma",
    midiaUrl: null,
    imagemPath: null,
    ordem: 7,
  },
  {
    categoria: "Suporte & Instalações",
    pergunta: "Qual o prazo de resposta das manifestações enviadas pelo Pós-Venda / Ouvidoria?",
    respostaCompleta: [
      "Todas as reclamações, dúvidas, elogios e sugestões registrados nesta página geram um número de protocolo único (IB-2026-XXXXXX) com SLA oficial de até 24 horas úteis.",
      "A contagem segue a escala 5×7 (segunda a sexta-feira), desconsiderando sábados, domingos e feriados oficiais. Manifestações enviadas em finais de semana ou feriados iniciam a contagem no primeiro dia útil seguinte.",
    ].join("\n\n"),
    midiaTipo: "nenhuma",
    midiaUrl: null,
    imagemPath: null,
    ordem: 8,
  },
];

async function executar() {
  console.log("🚀 Sincronizando feriados SLA (pos_venda_feriados) e FAQ Rico (faq_itens)...");

  for (const f of FERIADOS_OFICIAIS) {
    const dataDate = new Date(`${f.data}T00:00:00.000Z`);
    await prisma.posVendaFeriado.upsert({
      where: { dataFeriado: dataDate },
      update: { descricao: f.descricao, tipo: f.tipo, ativo: true },
      create: { dataFeriado: dataDate, descricao: f.descricao, tipo: f.tipo, ativo: true },
    });
  }

  for (const faq of FAQS_RICOS_INTERVIA) {
    const existente = await prisma.faqRicoItem.findFirst({
      where: { pergunta: faq.pergunta },
    });
    if (existente) {
      await prisma.faqRicoItem.update({
        where: { id: existente.id },
        data: faq,
      });
    } else {
      await prisma.faqRicoItem.create({
        data: { ...faq, ativo: true },
      });
    }
  }

  const totalFeriados = await prisma.posVendaFeriado.count();
  const totalFaqs = await prisma.faqRicoItem.count();
  console.log(`✅ Concluído! ${totalFeriados} feriados SLA e ${totalFaqs} itens de FAQ Rico sincronizados no MySQL local.`);
}

executar()
  .catch((e) => {
    console.error("❌ Erro no seeder pos-venda/faq:", e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
