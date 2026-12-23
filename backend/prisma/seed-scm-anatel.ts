import "dotenv/config";
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

const DADOS_SCM_ANATEL = {
  tituloPrincipal: "Transparência Regulatória: Outorga SCM / Anatel & LGPD",
  subtitulo:
    "Informações oficiais de autorização da INTERVIA SOLUCOES DE INFORMATICA LTDA - EPP junto à Agência Nacional de Telecomunicações (Anatel), direitos do assinante, contratos públicos e governança LGPD.",
  badgeDestaque: "Provedor Autorizado Anatel • SCM & LGPD",
  conteudoIntroducao:
    "A INTERVIA SOLUCOES DE INFORMATICA LTDA - EPP (CNPJ 10.388.952/0001-88) opera regularmente autorizada pela Agência Nacional de Telecomunicações (Anatel) para a exploração do Serviço de Comunicação Multimídia (SCM) por prazo indeterminado, sem caráter de exclusividade, em âmbito nacional e internacional, em total conformidade com o Regulamento Geral de Direitos do Consumidor (RGC), o Regulamento de Qualidade (RQUAL), o Marco Civil da Internet e a Lei Geral de Proteção de Dados (LGPD).",
  razaoSocial: "INTERVIA SOLUCOES DE INFORMATICA LTDA - EPP",
  nomeFantasia: "Intervia",
  cnpj: "10.388.952/0001-88",
  dataAberturaCnpj: new Date("2008-10-02T00:00:00.000Z"),
  cnaePrincipal: "6110-8/03 - Serviços de Comunicação Multimídia - SCM",
  dataProtocoloScm: new Date("2011-01-16T00:00:00.000Z"),
  numeroAtoAnatel: "Ato nº 2.104, de 16 de abril de 2012",
  numeroFistel: "", // Campo editável no /admin/scm-anatel para confirmação manual do número Fistel
  numeroProcessoSei: "53500.001316/2012",
  deliberacaoAnatel:
    "Análise de Conselheiro nº 081/2012-GCRZ (Conselheiro Rodrigo Zerbone Loureiro, publicação nº 273677 em 29/02/2012) — Aprovado por unanimidade na 640ª Reunião do Conselho Diretor (01/03/2012)",
  situacaoRegulatoria: "ATIVA / AUTORIZADA (Prazo Indeterminado)",
  linkConsultaAnatel: "https://www.gov.br/anatel/pt-br",
  linkDocumentoPublicacaoAnatel:
    "https://www.anatel.gov.br/Portal/verificaDocumentos/documento.asp?numeroPublicacao=273677",
  textoTransparenciaCompleta: `A Intervia reafirma diariamente seu compromisso com a transparência contratual, a qualidade técnica da rede e o respeito absoluto aos direitos dos consumidores de serviços de telecomunicações.

Todos os assinantes residenciais, empresariais e rurais têm direito a receber informações claras sobre velocidades contratadas, planos de serviço, valores mensais, condições de comodato de equipamentos, protocolos em todos os atendimentos e canais diretos de suporte técnico, ouvidoria e proteção de dados pessoais (DPO).

Em atendimento ao Regulamento de Qualidade dos Serviços de Telecomunicações (Resolução Anatel nº 717/2019 — RQUAL), disponibilizamos ferramenta pública de medição de velocidade (Download, Upload, Ping e Jitter) diretamente em nosso portal. Em cumprimento ao Art. 13 do Marco Civil da Internet (Lei nº 12.965/2014), os registros de conexão são mantidos sob sigilo em ambiente controlado pelo prazo legal de 1 (um) ano, sendo disponibilizados estritamente mediante ordem judicial.

Para demandas de privacidade previstas no Art. 18 da Lei Geral de Proteção de Dados Pessoais (Lei nº 13.709/2018 — LGPD), os titulares podem acionar diretamente o nosso Portal de Direitos do Titular ou entrar em contato com o Encarregado de Dados (DPO) pelo e-mail adm@intervia.net.br.`,
  normasJson: [
    {
      codigo: "Resolução Anatel nº 614/2013",
      titulo: "Regulamento do Serviço de Comunicação Multimídia (SCM)",
      descricao:
        "Estabelece as regras de prestação de serviços de banda larga fixa, direitos e deveres da prestadora e dos assinantes, manutenção preventiva e continuidade da rede óptica e via rádio.",
    },
    {
      codigo: "Resolução Anatel nº 632/2014",
      titulo: "Regulamento Geral de Direitos do Consumidor (RGC)",
      descricao:
        "Garante atendimento transparente, protocolo em todas as interações, acesso à 2ª via de faturas, contestação de débitos, rescisão simplificada e prazos máximos de atendimento.",
    },
    {
      codigo: "Resolução Anatel nº 717/2019",
      titulo: "Regulamento de Qualidade dos Serviços de Telecomunicações (RQUAL)",
      descricao:
        "Define indicadores oficiais de qualidade de conexão (velocidade de download/upload, latência, jitter e perda de pacotes) e garantia mínima de entrega da banda contratada.",
    },
    {
      codigo: "Lei nº 12.965/2014",
      titulo: "Marco Civil da Internet (Art. 13)",
      descricao:
        "Prevê a guarda obrigatória e sigilosa dos registros de conexão pelo prazo de 1 (um) ano em ambiente controlado e seguro, com disponibilização estrita mediante ordem judicial.",
    },
  ],
  enderecoCompleto: "Rua 21, Quadra 32, Lote 14, s/n – Jardim Ouro Fino, Barra do Garças – MT, CEP: 78600-582",
  telefoneContato: "(66) 3402-4100",
  emailContato: "adm@intervia.net.br",
  horarioOuvidoria: "Segunda a Sexta das 08h às 18h | Sábado das 08h às 12h | WhatsApp: (66) 9 8413-0316",
  ativo: true,
};

const CONTRATO_REGISTRADO_DOC = {
  titulo: "Contrato de Prestação de Serviço Intervia (Registrado)",
  descricao:
    "Contrato oficial registrado de prestação de Serviço de Comunicação Multimídia (SCM) da Intervia, com cláusulas de adesão, direitos e deveres do assinante.",
  arquivoPath: "/uploads/scm-anatel/contrato-prestacao-servico-intervia-registrado.pdf",
  tipoDocumento: "CONTRATO",
  validade: "Vigente desde 17/11/2026 · Prazo indeterminado (Registrado)",
  ordem: 1,
  ativo: true,
};

const DOCUMENTOS_INICIAIS = [
  CONTRATO_REGISTRADO_DOC,
  {
    titulo: "Análise de Conselheiro Anatel nº 081/2012-GCRZ (Publicação 273677)",
    descricao:
      "Documento público oficial da Anatel (Processo 53500.001316/2012) com aprovação da outorga SCM da Intervia pelo Conselho Diretor.",
    arquivoPath: "https://www.anatel.gov.br/Portal/verificaDocumentos/documento.asp?numeroPublicacao=273677",
    tipoDocumento: "LINK_OFICIAL",
    validade: "Vigente desde 16/04/2012 · Prazo indeterminado (Ato nº 2.104)",
    ordem: 2,
    ativo: true,
  },
  {
    titulo: "Contratos SCM & Termos de Uso Oficiais",
    descricao:
      "Condições gerais de contratação de banda larga residencial, pequenas empresas, corporativo e zona rural.",
    arquivoPath: "/termos-de-uso",
    tipoDocumento: "CONTRATO",
    validade: "Vigente desde 16/12/2026 · Atualização contínua",
    ordem: 3,
    ativo: true,
  },
  {
    titulo: "Política de Privacidade & Governança LGPD",
    descricao:
      "Bases legais de tratamento, direitos do titular (Art. 18 LGPD) e prazos de retenção de dados.",
    arquivoPath: "/politica-de-privacidade",
    tipoDocumento: "POLITICA",
    validade: "Vigente desde 16/12/2026 · Revisão anual (LGPD)",
    ordem: 4,
    ativo: true,
  },
  {
    titulo: "Política de Segurança da Informação & Cookies",
    descricao:
      "Controles técnicos de segurança, criptografia TLS/AES-256-GCM e transparência de cookies.",
    arquivoPath: "/seguranca-da-informacao",
    tipoDocumento: "POLITICA",
    validade: "Vigente desde 16/12/2026 · Revisão anual",
    ordem: 5,
    ativo: true,
  },
];

async function executarSeedScmAnatel() {
  console.log("🚀 Sincronizando dados regulatórios SCM / Anatel no MySQL local...");

  let registro = await prisma.institucionalScmAnatel.findFirst({ orderBy: { id: "asc" } });
  if (registro) {
    registro = await prisma.institucionalScmAnatel.update({
      where: { id: registro.id },
      data: DADOS_SCM_ANATEL,
    });
    console.log(`✅ Registro institucional_scm_anatel (id=${registro.id}) atualizado!`);
  } else {
    registro = await prisma.institucionalScmAnatel.create({
      data: DADOS_SCM_ANATEL,
    });
    console.log(`✅ Registro institucional_scm_anatel (id=${registro.id}) criado!`);
  }

  const totalDocs = await prisma.scmAnatelDocumento.count({ where: { scmId: registro.id } });
  if (totalDocs === 0) {
    for (const doc of DOCUMENTOS_INICIAIS) {
      await prisma.scmAnatelDocumento.create({
        data: { scmId: registro.id, ...doc },
      });
    }
    console.log(`✅ ${DOCUMENTOS_INICIAIS.length} documentos regulatórios iniciais vinculados!`);
  } else {
    // Seed idempotente: garante que o Contrato Registrado oficial exista mesmo em bancos já populados
    const contratoExistente = await prisma.scmAnatelDocumento.findFirst({
      where: {
        scmId: registro.id,
        OR: [
          { arquivoPath: CONTRATO_REGISTRADO_DOC.arquivoPath },
          { titulo: CONTRATO_REGISTRADO_DOC.titulo },
        ],
      },
    });
    if (!contratoExistente) {
      await prisma.scmAnatelDocumento.create({
        data: { scmId: registro.id, ...CONTRATO_REGISTRADO_DOC },
      });
      console.log(`✅ Documento "${CONTRATO_REGISTRADO_DOC.titulo}" inserido de forma idempotente!`);
    } else {
      console.log(
        `ℹ️ ${totalDocs} documentos já cadastrados para SCM/Anatel e Contrato Registrado já presente (id=${contratoExistente.id}).`
      );
    }
  }
}

executarSeedScmAnatel()
  .catch((err) => {
    console.error("❌ Erro no seeder SCM/Anatel:", err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
