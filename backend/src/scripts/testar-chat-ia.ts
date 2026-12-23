import { PrismaClient } from "@prisma/client";
import { ServicoConhecimentoIADoc } from "../servicos/servico-conhecimento-iadoc";
import { ServicoLLM } from "../servicos/servico-llm";
import { ServicoArmazenamentoLeadsChat } from "../servicos/servico-armazenamento-leads-chat";

async function rodarTestes() {
  console.log("=================================================");
  console.log("🧪 TESTE AUTOMATIZADO 1: Leitura de backend/iadoc");
  console.log("=================================================");
  const docs = await ServicoConhecimentoIADoc.carregarDocumentos();
  console.log(`Documentos carregados: ${docs.size} arquivos Markdown.`);
  for (const [slug, doc] of docs.entries()) {
    console.log(`  - [${slug}] ${doc.nomeArquivo} (${doc.conteudo.length} caracteres)`);
  }

  console.log("\n=================================================");
  console.log("🧪 TESTE AUTOMATIZADO 2: Geração de Resposta IA (RAG Gemini)");
  console.log("=================================================");
  const pergunta = "Quanto custa a gestão de tráfego pago e como funciona?";
  console.log("Pergunta do Usuário:", pergunta);
  const resposta = await ServicoLLM.gerarResposta(pergunta, [], "Carlos Eduardo", "Tech Brasil");
  console.log("\nResposta da IA Gerada:\n" + resposta);

  console.log("\n=================================================");
  console.log("🧪 TESTE AUTOMATIZADO 3: Persistência Dupla (MySQL + JSON)");
  console.log("=================================================");
  const prisma = new PrismaClient();
  const protocoloTeste = `CHAT-TESTE-${Date.now()}`;
  const { dataFormatada } = ServicoArmazenamentoLeadsChat.obterDataHoraBrasilia();

  const historicoExemplo = [
    { autor: "usuario" as const, texto: pergunta, dataHora: dataFormatada },
    { autor: "ia" as const, texto: resposta, dataHora: dataFormatada },
  ];

  // A. Salva no MySQL
  const leadBanco = await prisma.leadChat.create({
    data: {
      protocolo: protocoloTeste,
      nome: "Carlos Eduardo Teste",
      whatsapp: "(66) 9 8413-0316",
      empresa: "Tech Brasil Soluções",
      statusKanban: "INICIO_FUNIL",
      resumoInteresse: pergunta,
      historicoMensagensJson: JSON.stringify(historicoExemplo),
      duracaoSegundos: 65,
      motivoFinalizacao: "TRANSBORDO_WHATSAPP",
      origem: "TESTE_AUTOMATIZADO",
    },
  });
  console.log(`✅ Lead salvo no MySQL na tabela 'leads_chat' com ID: ${leadBanco.id}`);

  // B. Salva em Arquivo JSON
  const caminhoJson = await ServicoArmazenamentoLeadsChat.salvarLeadEmArquivoJson({
    protocolo: protocoloTeste,
    dataHoraServidor: dataFormatada,
    fusoHorario: "America/Sao_Paulo (UTC-3)",
    lead: {
      nome: "Carlos Eduardo Teste",
      whatsapp: "(66) 9 8413-0316",
      empresa: "Tech Brasil Soluções",
      origem: "TESTE_AUTOMATIZADO",
    },
    sessao: {
      sessaoId: `sess_${Date.now()}`,
      duracaoSegundos: 65,
      motivoFinalizacao: "TRANSBORDO_WHATSAPP",
      totalMensagens: historicoExemplo.length,
    },
    historicoConversa: historicoExemplo,
  });
  console.log(`✅ Arquivo JSON individual salvo com sucesso em: ${caminhoJson}`);

  const arquivos = await ServicoArmazenamentoLeadsChat.listarArquivosLeads();
  console.log(`Total de arquivos JSON de leads encontrados: ${arquivos.length} arquivos.`);
  console.log("Arquivos:", arquivos);

  await prisma.$disconnect();
  console.log("\n🎉 TODOS OS TESTES FORAM EXECUTADOS COM SUCESSO!");
}

rodarTestes().catch(console.error);
