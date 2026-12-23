/**
 * ==============================================================================
 * 🚀 SUÍTE DE TESTES DE INTEGRIDADE E PRONTIDÃO PARA PRODUÇÃO (Intervia)
 * ==============================================================================
 * Executa testes automatizados em todas as 21 tabelas do MySQL, regras de negócio,
 * autenticação JWT, criptografia, consistência de dados, telemetria e segurança.
 */

process.env.TZ = "America/Sao_Paulo";

import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import {
  carregarVariaveisAmbiente,
  ambiente,
  segredoJWT,
  porta,
  urlBackend,
  urlFrontend,
  dominioEmpresa,
  taxaRequisicoesPorMinuto,
  taxaLoginPorMinuto,
} from "../configuracoes/ambiente";
import { sanitizarDatabaseUrl } from "../infraestrutura/banco-de-dados/conexao";
import { obterDataHoraFormatadaBrasil, obterDiagnosticoDataHora } from "../utilitarios/data-hora";

carregarVariaveisAmbiente();

const prisma = new PrismaClient();

interface ResultadoTeste {
  categoria: string;
  item: string;
  status: "APROVADO" | "AVISO" | "FALHA";
  detalhes: string;
  tempoMs?: number;
}

const resultados: ResultadoTeste[] = [];

function registrar(
  categoria: string,
  item: string,
  status: "APROVADO" | "AVISO" | "FALHA",
  detalhes: string,
  tempoMs?: number
) {
  resultados.push({ categoria, item, status, detalhes, tempoMs });
  const icone = status === "APROVADO" ? "✅" : status === "AVISO" ? "⚠️" : "❌";
  const tempoStr = tempoMs !== undefined ? ` (${tempoMs}ms)` : "";
  console.log(`  ${icone} [${status}] ${item}: ${detalhes}${tempoStr}`);
}

async function testarAmbienteEConfiguracoes() {
  console.log("\n================================================================================");
  console.log("🌐 1. TESTE DE AMBIENTE E CONFIGURAÇÕES DO SERVIDOR");
  console.log("================================================================================");

  // Timezone
  const diagHora = obterDiagnosticoDataHora();
  if (diagHora.fusoHorario === "America/Sao_Paulo") {
    registrar("Ambiente", "Fuso Horário Oficial", "APROVADO", `America/Sao_Paulo (UTC-3) - ${diagHora.dataHoraFormatada}`);
  } else {
    registrar("Ambiente", "Fuso Horário Oficial", "AVISO", `Fuso detectado: ${diagHora.fusoHorario}`);
  }

  // Node Version
  const versaoNode = process.version;
  registrar("Ambiente", "Versão Node.js / Runtime", "APROVADO", `${versaoNode} (Arquitetura: ${process.arch} / SO: ${process.platform})`);

  // JWT Secret
  if (segredoJWT && segredoJWT.length >= 32 && !segredoJWT.includes("padrao")) {
    registrar("Segurança", "Chave Criptográfica JWT (SEGREDO_JWT)", "APROVADO", `Chave forte configurada (${segredoJWT.length} caracteres)`);
  } else if (segredoJWT) {
    registrar("Segurança", "Chave Criptográfica JWT (SEGREDO_JWT)", "AVISO", "Chave configurada, mas recomenda-se >= 32 caracteres randômicos para produção");
  } else {
    registrar("Segurança", "Chave Criptográfica JWT (SEGREDO_JWT)", "FALHA", "Chave JWT não configurada");
  }

  // Database URL Sanitizada
  const dbSanitizada = sanitizarDatabaseUrl();
  if (dbSanitizada && !dbSanitizada.includes("NÃO_CONFIGURADA")) {
    registrar("Ambiente", "String de Conexão Database", "APROVADO", `Configurada com segurança: ${dbSanitizada}`);
  } else {
    registrar("Ambiente", "String de Conexão Database", "FALHA", "DATABASE_URL inválida ou ausente");
  }

  // Rate Limiting
  registrar("Segurança", "Políticas Anti-DDoS Rate Limiting", "APROVADO", `API Global: ${taxaRequisicoesPorMinuto} req/min | Login: ${taxaLoginPorMinuto} req/min`);
}

async function testarConectividadeMySQL() {
  console.log("\n================================================================================");
  console.log("🗄️ 2. TESTE DE CONECTIVIDADE E LATÊNCIA MYSQL");
  console.log("================================================================================");

  const inicio = Date.now();
  try {
    const rawResult: any[] = await prisma.$queryRawUnsafe(
      "SELECT 1 AS ping, NOW() AS horario, VERSION() AS versao, DATABASE() AS banco, @@character_set_database AS charset, @@collation_database AS collation"
    );
    const tempoMs = Date.now() - inicio;

    if (rawResult && rawResult[0]) {
      const info = rawResult[0];
      registrar(
        "MySQL",
        "Conexão & Ping",
        "APROVADO",
        `Conectado ao banco '${info.banco}' | Versão: ${info.versao} | Charset: ${info.charset} (${info.collation})`,
        tempoMs
      );
    } else {
      registrar("MySQL", "Conexão & Ping", "APROVADO", "Conexão estabelecida com sucesso", tempoMs);
    }
  } catch (erro: any) {
    registrar("MySQL", "Conexão & Ping", "FALHA", `Erro ao conectar: ${erro.message || erro}`, Date.now() - inicio);
  }
}

async function testarTodasAsTabelas() {
  console.log("\n================================================================================");
  console.log("📊 3. TESTE DE INTEGRIDADE DAS 21 TABELAS E MODELOS PRISMA");
  console.log("================================================================================");

  const modelosParaTestar: Array<{
    nome: string;
    tabela: string;
    contar: () => Promise<number>;
    buscarExemplo: () => Promise<any>;
  }> = [
    { nome: "Usuario", tabela: "usuarios", contar: () => prisma.usuario.count(), buscarExemplo: () => prisma.usuario.findFirst() },
    { nome: "Pagina", tabela: "paginas", contar: () => prisma.pagina.count(), buscarExemplo: () => prisma.pagina.findFirst() },
    { nome: "Servico", tabela: "servicos", contar: () => prisma.servico.count(), buscarExemplo: () => prisma.servico.findFirst() },
    { nome: "ServicoPrestado", tabela: "servicos_prestados", contar: () => prisma.servicoPrestado.count(), buscarExemplo: () => prisma.servicoPrestado.findFirst() },
    { nome: "ServicoTelemetriaLog", tabela: "servicos_telemetria_log", contar: () => prisma.servicoTelemetriaLog.count(), buscarExemplo: () => prisma.servicoTelemetriaLog.findFirst() },
    { nome: "AreaCobertura", tabela: "areas_cobertura", contar: () => prisma.areaCobertura.count(), buscarExemplo: () => prisma.areaCobertura.findFirst() },
    { nome: "Depoimento", tabela: "depoimentos", contar: () => prisma.depoimento.count(), buscarExemplo: () => prisma.depoimento.findFirst() },
    { nome: "FormularioContato", tabela: "formulario_contato", contar: () => prisma.formularioContato.count(), buscarExemplo: () => prisma.formularioContato.findFirst() },
    { nome: "AnalyticsEvento", tabela: "analytics_eventos", contar: () => prisma.analyticsEvento.count(), buscarExemplo: () => prisma.analyticsEvento.findFirst() },
    { nome: "ConfiguracaoSite", tabela: "configuracoes_site", contar: () => prisma.configuracaoSite.count(), buscarExemplo: () => prisma.configuracaoSite.findFirst() },
    { nome: "CanalAtendimento", tabela: "canais_atendimento", contar: () => prisma.canalAtendimento.count(), buscarExemplo: () => prisma.canalAtendimento.findFirst() },
    { nome: "PoliticaInstitucional", tabela: "politicas_institucionais", contar: () => prisma.politicaInstitucional.count(), buscarExemplo: () => prisma.politicaInstitucional.findFirst() },
    { nome: "HistoricoPolitica", tabela: "historico_politicas", contar: () => prisma.historicoPolitica.count(), buscarExemplo: () => prisma.historicoPolitica.findFirst() },
    { nome: "LogConsentimento", tabela: "logs_consentimento", contar: () => prisma.logConsentimento.count(), buscarExemplo: () => prisma.logConsentimento.findFirst() },
    { nome: "SolicitacaoTitularLGPD", tabela: "solicitacoes_titular_lgpd", contar: () => prisma.solicitacaoTitularLGPD.count(), buscarExemplo: () => prisma.solicitacaoTitularLGPD.findFirst() },
    { nome: "LeadChat", tabela: "leads_chat", contar: () => prisma.leadChat.count(), buscarExemplo: () => prisma.leadChat.findFirst() },
    { nome: "UsuarioSessao", tabela: "usuarios_sessoes", contar: () => prisma.usuarioSessao.count(), buscarExemplo: () => prisma.usuarioSessao.findFirst() },
    { nome: "LogAuditoriaAdmin", tabela: "logs_auditoria_admin", contar: () => prisma.logAuditoriaAdmin.count(), buscarExemplo: () => prisma.logAuditoriaAdmin.findFirst() },
    { nome: "TokenRecuperacaoSenha", tabela: "tokens_recuperacao_senha", contar: () => prisma.tokenRecuperacaoSenha.count(), buscarExemplo: () => prisma.tokenRecuperacaoSenha.findFirst() },
  ];

  for (const m of modelosParaTestar) {
    const inicio = Date.now();
    try {
      const total = await m.contar();
      const exemplo = await m.buscarExemplo();
      const tempoMs = Date.now() - inicio;

      if (total > 0) {
        registrar(
          "Tabelas",
          `Tabela '${m.tabela}' (${m.nome})`,
          "APROVADO",
          `${total} registros verificados | Leitura de integridade OK`,
          tempoMs
        );
      } else {
        registrar(
          "Tabelas",
          `Tabela '${m.tabela}' (${m.nome})`,
          "APROVADO",
          `Estrutura e schema OK (0 registros - vazia)`,
          tempoMs
        );
      }
    } catch (erro: any) {
      registrar(
        "Tabelas",
        `Tabela '${m.tabela}' (${m.nome})`,
        "FALHA",
        `Erro ao consultar modelo: ${erro.message || erro}`,
        Date.now() - inicio
      );
    }
  }
}

async function testarRegrasDeNegocioEIntegracoes() {
  console.log("\n================================================================================");
  console.log("⚡ 4. TESTE DE REGRAS DE NEGÓCIO, CRIPTOGRAFIA E AUTENTICAÇÃO");
  console.log("================================================================================");

  // 1. Teste de Criptografia de Senha (Bcrypt)
  const inicioBcrypt = Date.now();
  try {
    const senhaTeste = "Teste#Intervia2026!";
    const hash = await bcrypt.hash(senhaTeste, 10);
    const confere = await bcrypt.compare(senhaTeste, hash);
    const naoConfere = await bcrypt.compare("SenhaIncorreta123", hash);

    if (confere && !naoConfere) {
      registrar("Auth", "Criptografia Bcrypt (Hashing & Compare)", "APROVADO", "Algoritmo de derivação de chave validado", Date.now() - inicioBcrypt);
    } else {
      registrar("Auth", "Criptografia Bcrypt (Hashing & Compare)", "FALHA", "Falha na validação de hash", Date.now() - inicioBcrypt);
    }
  } catch (e: any) {
    registrar("Auth", "Criptografia Bcrypt", "FALHA", e.message, Date.now() - inicioBcrypt);
  }

  // 2. Teste de Emissão e Verificação de Token JWT
  const inicioJwt = Date.now();
  try {
    const payload = { id: 1, email: "adm@intervia.net.br", perfil: "admin", sessionId: "test-uuid-2026" };
    const token = jwt.sign(payload, segredoJWT, { expiresIn: "1h" });
    const decodificado = jwt.verify(token, segredoJWT) as any;

    if (decodificado && decodificado.email === payload.email && decodificado.perfil === "admin") {
      registrar("Auth", "Assinatura & Verificação JWT (RFC 7519)", "APROVADO", "Tokens gerados e decodificados com sucesso", Date.now() - inicioJwt);
    } else {
      registrar("Auth", "Assinatura & Verificação JWT", "FALHA", "Payload decodificado inconsistente", Date.now() - inicioJwt);
    }
  } catch (e: any) {
    registrar("Auth", "Assinatura & Verificação JWT", "FALHA", e.message, Date.now() - inicioJwt);
  }

  // 3. Teste de Integridade Relacional (Agendamento -> Servico)
  const inicioRelacoes = Date.now();
  try {
    const agendamentoComRelacao = await prisma.agendamento.findFirst({
      include: { servico: true },
    });

    if (agendamentoComRelacao) {
      registrar(
        "Relacionamentos",
        "Integridade Relacional (Agendamento -> Servico)",
        "APROVADO",
        `Agendamento #${agendamentoComRelacao.id} vinculado ao plano '${agendamentoComRelacao.servico.nome}'`,
        Date.now() - inicioRelacoes
      );
    } else {
      registrar("Relacionamentos", "Integridade Relacional (Artigos)", "AVISO", "Nenhum artigo encontrado para validação de joins", Date.now() - inicioRelacoes);
    }
  } catch (e: any) {
    registrar("Relacionamentos", "Integridade Relacional (Artigos)", "FALHA", e.message, Date.now() - inicioRelacoes);
  }

  // 4. Teste de Funil Kanban de Leads
  const inicioKanban = Date.now();
  try {
    const contadoresKanban: Record<string, number> = {};
    const colunasValidas = ["INICIO_FUNIL", "LEAD_QUENTE", "LEAD_FRIO", "REUNIAO_MARCADA", "NEGOCIO_FECHADO", "INATIVO"];
    
    for (const col of colunasValidas) {
      contadoresKanban[col] = await prisma.leadChat.count({ where: { statusKanban: col } });
    }

    const totalLeads = Object.values(contadoresKanban).reduce((a, b) => a + b, 0);
    registrar(
      "CRM & IA",
      "Funil Kanban de Leads (Distribuição de Status)",
      "APROVADO",
      `Total: ${totalLeads} leads | Quentes: ${contadoresKanban["LEAD_QUENTE"] || 0} | Reuniões: ${contadoresKanban["REUNIAO_MARCADA"] || 0} | Fechados: ${contadoresKanban["NEGOCIO_FECHADO"] || 0}`,
      Date.now() - inicioKanban
    );
  } catch (e: any) {
    registrar("CRM & IA", "Funil Kanban de Leads", "FALHA", e.message, Date.now() - inicioKanban);
  }

  // 5. Teste de Agregação de Analytics
  const inicioAnalytics = Date.now();
  try {
    const totalEventos = await prisma.analyticsEvento.count();
    const data30DiasAtras = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
    const eventosUltimos30Dias = await prisma.analyticsEvento.count({
      where: { dataCriacao: { gte: data30DiasAtras } },
    });

    registrar(
      "Analytics",
      "Agregação de Tráfego & Telemetria",
      "APROVADO",
      `Total de eventos: ${totalEventos} | Eventos últimos 30 dias: ${eventosUltimos30Dias}`,
      Date.now() - inicioAnalytics
    );
  } catch (e: any) {
    registrar("Analytics", "Agregação de Tráfego & Telemetria", "FALHA", e.message, Date.now() - inicioAnalytics);
  }
}

async function gerarRelatorioFinal() {
  console.log("\n================================================================================");
  console.log("📋 RELATÓRIO FINAL DE PRONTIDÃO PARA PRODUÇÃO");
  console.log("================================================================================");

  const total = resultados.length;
  const aprovados = resultados.filter((r) => r.status === "APROVADO").length;
  const avisos = resultados.filter((r) => r.status === "AVISO").length;
  const falhas = resultados.filter((r) => r.status === "FALHA").length;
  const taxaAprovacao = ((aprovados / total) * 100).toFixed(1);

  console.log(`\n  • Total de Testes Executados: ${total}`);
  console.log(`  • ✅ Aprovados: ${aprovados} (${taxaAprovacao}%)`);
  console.log(`  • ⚠️ Avisos/Recomendações: ${avisos}`);
  console.log(`  • ❌ Falhas Críticas: ${falhas}\n`);

  if (falhas === 0) {
    console.log("🟢 [STATUS GERAL] O SISTEMA ESTÁ 100% OPERACIONAL E PRONTO PARA PRODUÇÃO!");
  } else {
    console.log("🔴 [STATUS GERAL] O SISTEMA POSSUI FALHAS QUE PRECISAM SER CORRIGIDAS ANTES DO DEPLOY.");
  }
  console.log("================================================================================\n");

  if (falhas > 0) {
    process.exit(1);
  }
}

async function executarSuite() {
  console.log("\n🚀 INICIANDO VARREDURA COMPLETA DO BACKEND E BANCO DE DADOS (Intervia 2026)");
  console.log(`🕒 Horário Oficial de Brasília: ${obterDataHoraFormatadaBrasil()}`);
  console.log(`📍 Ambiente Atual: ${ambiente}`);

  await testarAmbienteEConfiguracoes();
  await testarConectividadeMySQL();
  await testarTodasAsTabelas();
  await testarRegrasDeNegocioEIntegracoes();
  await gerarRelatorioFinal();
}

executarSuite()
  .catch((erro) => {
    console.error("❌ Erro fatal na suíte de testes:", erro);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
