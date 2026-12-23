import { PrismaClient } from "@prisma/client";
import { carregarVariaveisAmbiente } from "../../configuracoes/ambiente";
import { garantirMigracoesIdentidadeERbac } from "./migracao-identidade-rbac";

// Garante que o ambiente esteja carregado antes de inicializar o Prisma
carregarVariaveisAmbiente();

export function normalizarDatabaseUrl(url?: string): string | undefined {
  if (!url || typeof url !== "string") return undefined;

  const urlLimpa = url.trim();
  if (!urlLimpa) return undefined;

  try {
    const prefixoProtocolo = "mysql://";
    if (urlLimpa.startsWith(prefixoProtocolo)) {
      const semProtocolo = urlLimpa.slice(prefixoProtocolo.length);
      const ultimoArroba = semProtocolo.lastIndexOf("@");

      if (ultimoArroba !== -1) {
        const parteCredenciais = semProtocolo.slice(0, ultimoArroba);
        const parteHostEBanco = semProtocolo.slice(ultimoArroba + 1);

        const primeiroDoisPontos = parteCredenciais.indexOf(":");
        if (primeiroDoisPontos !== -1) {
          const usuario = parteCredenciais.slice(0, primeiroDoisPontos);
          const senha = parteCredenciais.slice(primeiroDoisPontos + 1);

          // Tratamento para caracteres especiais na senha MySQL
          let senhaTratada = senha;
          // Codifica caracteres especiais somente se ainda não estiverem codificados (%XX)
          if (!/%[0-9A-Fa-f]{2}/.test(senhaTratada)) {
            // Codifica caracteres que quebram parsing de URL (exceto se já codificados)
            senhaTratada = encodeURIComponent(senhaTratada);
          }

          return `${prefixoProtocolo}${encodeURIComponent(decodeURIComponent(usuario))}:${senhaTratada}@${parteHostEBanco}`;
        }
      }
    }
  } catch (erro) {
    console.warn("[AVISO] Falha ao processar DATABASE_URL:", erro);
  }
  return urlLimpa;
}

export function sanitizarDatabaseUrl(url?: string): string {
  const urlAtual = url || process.env.DATABASE_URL || "";
  if (!urlAtual) return "NÃO_CONFIGURADA";
  try {
    return urlAtual.replace(/:([^:@]+)@/, ":******@");
  } catch {
    return "URL_OCULTA";
  }
}

function garantirLimitesPoolMysql(url: string): string {
  if (!url.startsWith("mysql://")) return url;
  const separador = url.includes("?") ? "&" : "?";
  const extras: string[] = [];
  if (!/[?&]connection_limit=/i.test(url)) extras.push("connection_limit=5");
  if (!/[?&]pool_timeout=/i.test(url)) extras.push("pool_timeout=20");
  return extras.length > 0 ? `${url}${separador}${extras.join("&")}` : url;
}

const rawDatabaseUrl = normalizarDatabaseUrl(process.env.DATABASE_URL);
if (!rawDatabaseUrl || rawDatabaseUrl.includes("SUA_SENHA") || rawDatabaseUrl.includes("USUARIO_MYSQL")) {
  throw new Error(
    "[SEGURANÇA CRÍTICA — VULN-01] DATABASE_URL não configurada ou inválida. Defina process.env.DATABASE_URL antes de iniciar o servidor."
  );
}

let urlAtivaConfirmada: string = garantirLimitesPoolMysql(rawDatabaseUrl);

let clientePrismaAtivo: PrismaClient = new PrismaClient({
  datasources: { db: { url: urlAtivaConfirmada } },
  log: ["error"],
});

export async function encontrarUrlFuncional(): Promise<string> {
  const envUrl = process.env.DATABASE_URL ? normalizarDatabaseUrl(process.env.DATABASE_URL) : undefined;
  const candidatas = Array.from(
    new Set([envUrl ? garantirLimitesPoolMysql(envUrl) : undefined, urlAtivaConfirmada].filter(Boolean) as string[])
  );

  for (const u of candidatas) {
    const teste = new PrismaClient({ datasources: { db: { url: u } }, log: ["error"] });
    try {
      await teste.$queryRawUnsafe("SELECT 1");
      await teste.$disconnect();
      urlAtivaConfirmada = u;
      process.env.DATABASE_URL = u;
      clientePrismaAtivo = new PrismaClient({ datasources: { db: { url: u } }, log: ["error"] });
      return u;
    } catch {
      await teste.$disconnect().catch(() => {});
    }
  }
  return urlAtivaConfirmada;
}

export function obterClientePrisma(): PrismaClient {
  return clientePrismaAtivo;
}

// Proxy transparente para todos os modelos Prisma
export const bancoDeDados = new Proxy({} as PrismaClient, {
  get(_target, prop) {
    const cliente = obterClientePrisma();
    const val = (cliente as any)[prop];
    if (typeof val === "function") {
      return val.bind(cliente);
    }
    return val;
  },
});

export const prisma = bancoDeDados;

export interface DiagnosticoConexaoBanco {
  conectado: boolean;
  tempoRespostaMs: number;
  mensagem: string;
  urlSanitizada: string;
  versaoMySQL?: string;
  horarioServidorMySQL?: string;
  bancoAtual?: string;
  totalTabelasDetectadas: number;
  tabelas: Record<
    string,
    {
      nomeModelo: string;
      nomeTabelaMySQL: string;
      totalRegistros: number | string;
      status: "OK" | "VAZIA" | "NAO_ENCONTRADA" | "ERRO";
      mensagemErro?: string;
    }
  >;
}

export async function testarConexaoBanco(): Promise<DiagnosticoConexaoBanco> {
  const inicio = Date.now();
  await encontrarUrlFuncional().catch(() => {});

  const urlSanitizada = sanitizarDatabaseUrl(urlAtivaConfirmada);
  const diagnostico: DiagnosticoConexaoBanco = {
    conectado: false,
    tempoRespostaMs: 0,
    mensagem: "",
    urlSanitizada,
    totalTabelasDetectadas: 0,
    tabelas: {},
  };

  try {
    const resultadoPing: any[] = await clientePrismaAtivo.$queryRawUnsafe(
      "SELECT 1 AS ping, NOW() AS horario, VERSION() AS versao, DATABASE() AS banco"
    );

    diagnostico.tempoRespostaMs = Date.now() - inicio;
    diagnostico.conectado = true;
    diagnostico.mensagem = "✅ Conexão estabelecida com sucesso com o MySQL!";

    if (resultadoPing && resultadoPing[0]) {
      diagnostico.versaoMySQL = resultadoPing[0].versao || "MySQL";
      diagnostico.horarioServidorMySQL = resultadoPing[0].horario
        ? new Date(resultadoPing[0].horario).toLocaleString("pt-BR", { timeZone: "America/Sao_Paulo" })
        : undefined;
      diagnostico.bancoAtual = resultadoPing[0].banco || undefined;
    }

    const modelosParaVerificar: Array<{
      modelo: string;
      tabela: string;
      contar: () => Promise<number>;
    }> = [
      { modelo: "ServicoPrestado", tabela: "servicos_prestados", contar: () => clientePrismaAtivo.servicoPrestado.count() },
      { modelo: "ServicoTelemetriaLog", tabela: "servicos_telemetria_log", contar: () => clientePrismaAtivo.servicoTelemetriaLog.count() },
      { modelo: "PoliticaInstitucional", tabela: "politicas_institucionais", contar: () => clientePrismaAtivo.politicaInstitucional.count() },
      { modelo: "HistoricoPolitica", tabela: "historico_politicas", contar: () => clientePrismaAtivo.historicoPolitica.count() },
      { modelo: "LogConsentimento", tabela: "logs_consentimento", contar: () => clientePrismaAtivo.logConsentimento.count() },
      { modelo: "SolicitacaoTitularLGPD", tabela: "solicitacoes_titular_lgpd", contar: () => clientePrismaAtivo.solicitacaoTitularLGPD.count() },
      { modelo: "LeadChat", tabela: "leads_chat", contar: () => clientePrismaAtivo.leadChat.count() },
      { modelo: "AreaCobertura", tabela: "areas_cobertura", contar: () => clientePrismaAtivo.areaCobertura.count() },
      { modelo: "Pagina", tabela: "paginas", contar: () => clientePrismaAtivo.pagina.count() },
      { modelo: "ConfiguracaoSite", tabela: "configuracoes_site", contar: () => clientePrismaAtivo.configuracaoSite.count() },
      { modelo: "CanalAtendimento", tabela: "canais_atendimento", contar: () => clientePrismaAtivo.canalAtendimento.count() },
      { modelo: "Depoimento", tabela: "depoimentos", contar: () => clientePrismaAtivo.depoimento.count() },
      { modelo: "FormularioContato", tabela: "formulario_contato", contar: () => clientePrismaAtivo.formularioContato.count() },
      { modelo: "AnalyticsEvento", tabela: "analytics_eventos", contar: () => clientePrismaAtivo.analyticsEvento.count() },
      { modelo: "Servico", tabela: "servicos", contar: () => clientePrismaAtivo.servico.count() },
      { modelo: "Usuario", tabela: "usuarios", contar: () => clientePrismaAtivo.usuario.count() },
      { modelo: "UsuarioSessao", tabela: "usuarios_sessoes", contar: () => clientePrismaAtivo.usuarioSessao.count() },
      { modelo: "LogAuditoriaAdmin", tabela: "logs_auditoria_admin", contar: () => clientePrismaAtivo.logAuditoriaAdmin.count() },
      { modelo: "TokenRecuperacaoSenha", tabela: "tokens_recuperacao_senha", contar: () => clientePrismaAtivo.tokenRecuperacaoSenha.count() },
    ];

    let tabelasValidas = 0;

    // Execução sequencial para não estourar pool de conexões no Hostinger
    for (const item of modelosParaVerificar) {
      try {
        const total = await item.contar();
        tabelasValidas++;
        diagnostico.tabelas[item.tabela] = {
          nomeModelo: item.modelo,
          nomeTabelaMySQL: item.tabela,
          totalRegistros: total,
          status: total > 0 ? "OK" : "VAZIA",
        };
      } catch (erroModelo: any) {
        diagnostico.tabelas[item.tabela] = {
          nomeModelo: item.modelo,
          nomeTabelaMySQL: item.tabela,
          totalRegistros: "ERRO",
          status: erroModelo?.message?.includes("does not exist") || erroModelo?.message?.includes("doesn't exist")
            ? "NAO_ENCONTRADA"
            : "ERRO",
          mensagemErro: erroModelo?.message?.slice(0, 150) || "Erro ao consultar tabela",
        };
      }
    }

    diagnostico.totalTabelasDetectadas = tabelasValidas;
  } catch (erroGeral: any) {
    diagnostico.tempoRespostaMs = Date.now() - inicio;
    diagnostico.conectado = false;
    diagnostico.mensagem = `❌ Falha ao conectar ao banco de dados: ${erroGeral.message || erroGeral}`;
  }

  return diagnostico;
}

export async function testarUrlPersonalizada(urlParaTestar: string): Promise<{ conectado: boolean; tempoRespostaMs: number; mensagem: string; versaoMySQL?: string; bancoAtual?: string }> {
  const inicio = Date.now();
  const urlNormalizada = normalizarDatabaseUrl(urlParaTestar);

  if (!urlNormalizada) {
    return { conectado: false, tempoRespostaMs: 0, mensagem: "URL de conexão inválida ou vazia." };
  }

  const clienteTeste = new PrismaClient({
    datasources: { db: { url: urlNormalizada } },
    log: ["error"],
  });

  try {
    const resultado: any[] = await clienteTeste.$queryRawUnsafe("SELECT 1 AS ping, NOW() AS horario, VERSION() AS versao, DATABASE() AS banco");
    await clienteTeste.$disconnect();
    return {
      conectado: true,
      tempoRespostaMs: Date.now() - inicio,
      mensagem: "✅ Conexão bem-sucedida com estas credenciais!",
      versaoMySQL: resultado?.[0]?.versao,
      bancoAtual: resultado?.[0]?.banco,
    };
  } catch (erro: any) {
    await clienteTeste.$disconnect().catch(() => {});
    return {
      conectado: false,
      tempoRespostaMs: Date.now() - inicio,
      mensagem: `❌ Rejeitado pelo MySQL: ${erro.message || erro}`,
    };
  }
}

export async function garantirMigracoesDDL(): Promise<void> {
  const tabelasCriar = [
    `CREATE TABLE IF NOT EXISTS \`usuarios\` (
      \`id\` int NOT NULL AUTO_INCREMENT,
      \`nome\` varchar(100) NOT NULL,
      \`email\` varchar(255) NOT NULL,
      \`senha\` varchar(255) DEFAULT NULL,
      \`avatar\` varchar(255) DEFAULT NULL,
      \`cargo\` varchar(100) DEFAULT NULL,
      \`bio\` text,
      \`perfil\` varchar(50) NOT NULL DEFAULT 'usuario',
      \`ativo\` tinyint(1) NOT NULL DEFAULT 1,
      \`tentativas_login\` int NOT NULL DEFAULT 0,
      \`bloqueado_ate\` datetime(3) DEFAULT NULL,
      \`ultimo_login\` datetime(3) DEFAULT NULL,
      \`ultimo_ip\` varchar(45) DEFAULT NULL,
      \`data_criacao\` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
      \`data_atualizacao\` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
      PRIMARY KEY (\`id\`),
      UNIQUE KEY \`usuarios_email_key\` (\`email\`)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;`,

    `CREATE TABLE IF NOT EXISTS \`usuarios_sessoes\` (
      \`id\` int NOT NULL AUTO_INCREMENT,
      \`usuario_id\` int NOT NULL,
      \`token_jti\` varchar(255) NOT NULL,
      \`ip\` varchar(45) NOT NULL,
      \`user_agent\` varchar(255) DEFAULT NULL,
      \`dispositivo\` varchar(50) DEFAULT NULL,
      \`navegador\` varchar(50) DEFAULT NULL,
      \`sistema_operacional\` varchar(50) DEFAULT NULL,
      \`criado_em\` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
      \`expira_em\` datetime(3) DEFAULT NULL,
      \`ultimo_acesso\` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
      \`revogado\` tinyint(1) NOT NULL DEFAULT 0,
      PRIMARY KEY (\`id\`),
      UNIQUE KEY \`usuarios_sessoes_token_jti_key\` (\`token_jti\`)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;`,

    `CREATE TABLE IF NOT EXISTS \`logs_auditoria_admin\` (
      \`id\` int NOT NULL AUTO_INCREMENT,
      \`usuario_id\` int DEFAULT NULL,
      \`usuario_nome\` varchar(100) DEFAULT NULL,
      \`usuario_email\` varchar(255) DEFAULT NULL,
      \`acao\` varchar(100) NOT NULL,
      \`modulo\` varchar(100) NOT NULL,
      \`descricao\` text NOT NULL,
      \`detalhes_json\` longtext,
      \`ip\` varchar(45) DEFAULT NULL,
      \`user_agent\` varchar(255) DEFAULT NULL,
      \`criado_em\` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
      PRIMARY KEY (\`id\`)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;`,

    `CREATE TABLE IF NOT EXISTS \`tokens_recuperacao_senha\` (
      \`id\` int NOT NULL AUTO_INCREMENT,
      \`usuario_id\` int NOT NULL,
      \`token_hash\` varchar(255) NOT NULL,
      \`expira_em\` datetime(3) NOT NULL,
      \`utilizado\` tinyint(1) NOT NULL DEFAULT 0,
      \`criado_em\` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
      PRIMARY KEY (\`id\`)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;`,

    `CREATE TABLE IF NOT EXISTS \`servicos_prestados\` (
      \`id\` int NOT NULL AUTO_INCREMENT,
      \`slug\` varchar(100) NOT NULL,
      \`titulo\` varchar(200) NOT NULL,
      \`subtitulo\` varchar(300) DEFAULT NULL,
      \`descricao_rica_html\` longtext NOT NULL,
      \`resumo_comercial\` varchar(500) DEFAULT NULL,
      \`categoria\` varchar(50) NOT NULL DEFAULT 'DESENVOLVIMENTO',
      \`icone_badge\` varchar(100) DEFAULT NULL,
      \`stack_tags_json\` text,
      \`ordem_exibicao\` int NOT NULL DEFAULT 0,
      \`destaque\` tinyint(1) NOT NULL DEFAULT 0,
      \`ativo\` tinyint(1) NOT NULL DEFAULT 1,
      \`meta_titulo\` varchar(200) DEFAULT NULL,
      \`meta_descricao\` varchar(300) DEFAULT NULL,
      \`criado_em\` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
      \`atualizado_em\` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
      PRIMARY KEY (\`id\`),
      UNIQUE KEY \`servicos_prestados_slug_key\` (\`slug\`)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;`,

    `CREATE TABLE IF NOT EXISTS \`servicos_telemetria_log\` (
      \`id\` int NOT NULL AUTO_INCREMENT,
      \`servico_id\` int NOT NULL,
      \`tipo_evento\` varchar(50) NOT NULL,
      \`ip_anonimizado\` varchar(45) DEFAULT NULL,
      \`user_agent\` varchar(255) DEFAULT NULL,
      \`origem_cta\` varchar(100) DEFAULT NULL,
      \`criado_em\` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
      PRIMARY KEY (\`id\`)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;`,

    `CREATE TABLE IF NOT EXISTS \`politicas_institucionais\` (
      \`id\` int NOT NULL AUTO_INCREMENT,
      \`slug\` varchar(100) NOT NULL,
      \`titulo\` varchar(200) NOT NULL,
      \`categoria\` varchar(50) NOT NULL,
      \`conteudo_html\` longtext NOT NULL,
      \`resumo\` text,
      \`versao\` varchar(20) NOT NULL DEFAULT '1.0',
      \`obrigatoria\` tinyint(1) NOT NULL DEFAULT 1,
      \`ativo\` tinyint(1) NOT NULL DEFAULT 1,
      \`data_vigencia\` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
      \`atualizado_por_id\` int DEFAULT NULL,
      \`criado_em\` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
      \`atualizado_em\` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
      PRIMARY KEY (\`id\`),
      UNIQUE KEY \`politicas_institucionais_slug_key\` (\`slug\`)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;`,

    `CREATE TABLE IF NOT EXISTS \`historico_politicas\` (
      \`id\` int NOT NULL AUTO_INCREMENT,
      \`politica_id\` int NOT NULL,
      \`versao\` varchar(20) NOT NULL,
      \`conteudo_html\` longtext NOT NULL,
      \`notas_revisao\` text,
      \`alterado_por_id\` int DEFAULT NULL,
      \`criado_em\` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
      PRIMARY KEY (\`id\`)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;`,

    `CREATE TABLE IF NOT EXISTS \`logs_consentimento\` (
      \`id\` int NOT NULL AUTO_INCREMENT,
      \`identificador_titular\` varchar(255) NOT NULL,
      \`tipo_consentimento\` varchar(50) NOT NULL,
      \`versao_politica\` varchar(20) NOT NULL,
      \`hash_termo_aceito\` varchar(64) NOT NULL,
      \`preferencias_cookies\` text,
      \`ip_anonimizado\` varchar(45) NOT NULL,
      \`user_agent\` varchar(255) DEFAULT NULL,
      \`canal\` varchar(50) NOT NULL DEFAULT 'PORTAL_WEB',
      \`data_hora_brasil\` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
      PRIMARY KEY (\`id\`)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;`,

    `CREATE TABLE IF NOT EXISTS \`solicitacoes_titular_lgpd\` (
      \`id\` int NOT NULL AUTO_INCREMENT,
      \`protocolo\` varchar(50) NOT NULL,
      \`nome\` varchar(100) NOT NULL,
      \`email\` varchar(255) NOT NULL,
      \`telefone\` varchar(20) DEFAULT NULL,
      \`tipo_direito\` varchar(50) NOT NULL,
      \`detalhes\` text NOT NULL,
      \`status\` varchar(50) NOT NULL DEFAULT 'RECEBIDO',
      \`prazo_limite\` datetime(3) NOT NULL,
      \`resposta\` text,
      \`data_conclusao\` datetime(3) DEFAULT NULL,
      \`atendido_por_id\` int DEFAULT NULL,
      \`criado_em\` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
      \`atualizado_em\` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
      PRIMARY KEY (\`id\`),
      UNIQUE KEY \`solicitacoes_titular_lgpd_protocolo_key\` (\`protocolo\`)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;`,

    `CREATE TABLE IF NOT EXISTS \`leads_chat\` (
      \`id\` int NOT NULL AUTO_INCREMENT,
      \`protocolo\` varchar(50) NOT NULL,
      \`nome\` varchar(150) NOT NULL,
      \`whatsapp\` varchar(30) NOT NULL,
      \`empresa\` varchar(150) DEFAULT NULL,
      \`status_kanban\` varchar(30) NOT NULL DEFAULT 'INICIO_FUNIL',
      \`resumo_interesse\` text,
      \`historico_mensagens_json\` longtext NOT NULL,
      \`duracao_segundos\` int NOT NULL DEFAULT 0,
      \`motivo_finalizacao\` varchar(50) NOT NULL DEFAULT 'TIMEOUT_5MIN',
      \`origem\` varchar(50) NOT NULL DEFAULT 'CHAT_IA_SITE',
      \`ip_anonimizado\` varchar(45) DEFAULT NULL,
      \`user_agent\` varchar(255) DEFAULT NULL,
      \`observacoes_admin\` text,
      \`valor_estimado\` decimal(10,2) DEFAULT NULL,
      \`convertido_em_cliente\` tinyint(1) NOT NULL DEFAULT 0,
      \`data_reuniao\` datetime(3) DEFAULT NULL,
      \`criado_em\` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
      \`atualizado_em\` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
      PRIMARY KEY (\`id\`),
      UNIQUE KEY \`leads_chat_protocolo_key\` (\`protocolo\`),
      KEY \`leads_chat_status_kanban_criado_em_idx\` (\`status_kanban\`,\`criado_em\`),
      KEY \`leads_chat_whatsapp_idx\` (\`whatsapp\`),
      KEY \`leads_chat_criado_em_idx\` (\`criado_em\`)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;`,
  ];

  for (const sql of tabelasCriar) {
    try {
      await clientePrismaAtivo.$executeRawUnsafe(sql);
    } catch (e: any) {
      console.warn("[AVISO DDL] Criação de tabela:", e?.message);
    }
  }

  // 2. Colunas da tabela usuarios via information_schema
  const colunasUsuarios: Array<{ nome: string; ddl: string }> = [
    { nome: "tentativas_login", ddl: "ALTER TABLE `usuarios` ADD COLUMN `tentativas_login` int NOT NULL DEFAULT 0" },
    { nome: "bloqueado_ate", ddl: "ALTER TABLE `usuarios` ADD COLUMN `bloqueado_ate` datetime(3) NULL" },
    { nome: "ultimo_login", ddl: "ALTER TABLE `usuarios` ADD COLUMN `ultimo_login` datetime(3) NULL" },
    { nome: "ultimo_ip", ddl: "ALTER TABLE `usuarios` ADD COLUMN `ultimo_ip` varchar(45) NULL" },
    { nome: "avatar", ddl: "ALTER TABLE `usuarios` ADD COLUMN `avatar` varchar(255) NULL" },
    { nome: "cargo", ddl: "ALTER TABLE `usuarios` ADD COLUMN `cargo` varchar(100) NULL" },
    { nome: "bio", ddl: "ALTER TABLE `usuarios` ADD COLUMN `bio` text NULL" },
  ];

  try {
    const colunasExistentes: any[] = await clientePrismaAtivo.$queryRawUnsafe(
      "SELECT COLUMN_NAME FROM information_schema.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'usuarios'"
    );
    const mapaColunas = new Set(colunasExistentes.map((c: any) => String(c.COLUMN_NAME || c.column_name).toLowerCase()));

    for (const col of colunasUsuarios) {
      if (!mapaColunas.has(col.nome.toLowerCase())) {
        try {
          await clientePrismaAtivo.$executeRawUnsafe(col.ddl);
          console.log(`[DDL] Coluna '${col.nome}' adicionada à tabela usuarios com sucesso.`);
        } catch (err: any) {
          console.warn(`[AVISO DDL] Falha ao adicionar coluna ${col.nome}:`, err?.message);
        }
      }
    }
  } catch (errInfo: any) {
    for (const col of colunasUsuarios) {
      await clientePrismaAtivo.$executeRawUnsafe(col.ddl).catch(() => {});
    }
  }

  // 3. Colunas da tabela leads_chat via information_schema (Garante compatibilidade em produção)
  const colunasLeadsChat: Array<{ nome: string; ddl: string }> = [
    { nome: "ip_anonimizado", ddl: "ALTER TABLE `leads_chat` ADD COLUMN `ip_anonimizado` varchar(45) NULL" },
    { nome: "user_agent", ddl: "ALTER TABLE `leads_chat` ADD COLUMN `user_agent` varchar(255) NULL" },
    { nome: "observacoes_admin", ddl: "ALTER TABLE `leads_chat` ADD COLUMN `observacoes_admin` text NULL" },
    { nome: "valor_estimado", ddl: "ALTER TABLE `leads_chat` ADD COLUMN `valor_estimado` decimal(10,2) NULL" },
    { nome: "convertido_em_cliente", ddl: "ALTER TABLE `leads_chat` ADD COLUMN `convertido_em_cliente` tinyint(1) NOT NULL DEFAULT 0" },
    { nome: "data_reuniao", ddl: "ALTER TABLE `leads_chat` ADD COLUMN `data_reuniao` datetime(3) NULL" },
    { nome: "status_kanban", ddl: "ALTER TABLE `leads_chat` ADD COLUMN `status_kanban` varchar(30) NOT NULL DEFAULT 'INICIO_FUNIL'" },
    { nome: "resumo_interesse", ddl: "ALTER TABLE `leads_chat` ADD COLUMN `resumo_interesse` text NULL" },
    { nome: "motivo_finalizacao", ddl: "ALTER TABLE `leads_chat` ADD COLUMN `motivo_finalizacao` varchar(50) NOT NULL DEFAULT 'TIMEOUT_5MIN'" },
    { nome: "duracao_segundos", ddl: "ALTER TABLE `leads_chat` ADD COLUMN `duracao_segundos` int NOT NULL DEFAULT 0" },
    { nome: "origem", ddl: "ALTER TABLE `leads_chat` ADD COLUMN `origem` varchar(50) NOT NULL DEFAULT 'CHAT_IA_SITE'" },
  ];

  try {
    const colunasExistentesLeads: any[] = await clientePrismaAtivo.$queryRawUnsafe(
      "SELECT COLUMN_NAME FROM information_schema.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'leads_chat'"
    );
    const mapaColunasLeads = new Set(colunasExistentesLeads.map((c: any) => String(c.COLUMN_NAME || c.column_name).toLowerCase()));

    for (const col of colunasLeadsChat) {
      if (!mapaColunasLeads.has(col.nome.toLowerCase())) {
        try {
          await clientePrismaAtivo.$executeRawUnsafe(col.ddl);
          console.log(`[DDL] Coluna '${col.nome}' adicionada à tabela leads_chat com sucesso.`);
        } catch (err: any) {
          console.warn(`[AVISO DDL] Falha ao adicionar coluna ${col.nome} em leads_chat:`, err?.message);
        }
      }
    }
  } catch (errInfo: any) {
    for (const col of colunasLeadsChat) {
      await clientePrismaAtivo.$executeRawUnsafe(col.ddl).catch(() => {});
    }
  }

  // 3.5 Coluna validade na tabela scm_anatel_documentos
  try {
    const colScmDoc: any[] = await clientePrismaAtivo.$queryRawUnsafe(
      "SELECT COLUMN_NAME FROM information_schema.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'scm_anatel_documentos' AND COLUMN_NAME = 'validade'"
    );
    if (colScmDoc.length === 0) {
      await clientePrismaAtivo.$executeRawUnsafe(
        "ALTER TABLE `scm_anatel_documentos` ADD COLUMN `validade` varchar(120) NULL AFTER `tipo_documento`"
      );
      console.log("[DDL] Coluna 'validade' adicionada à tabela scm_anatel_documentos com sucesso.");
    }
  } catch (errScm: any) {
    console.warn("[AVISO DDL scm_anatel_documentos.validade]", errScm?.message?.slice(0, 140));
  }

  // 3.6 Coluna exibir_preco na tabela planos_servicos (default 0 = oculto, mostra botão Contratar pelo WhatsApp)
  try {
    const colPlanoPreco: any[] = await clientePrismaAtivo.$queryRawUnsafe(
      "SELECT COLUMN_NAME FROM information_schema.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'planos_servicos' AND COLUMN_NAME = 'exibir_preco'"
    );
    if (colPlanoPreco.length === 0) {
      await clientePrismaAtivo.$executeRawUnsafe(
        "ALTER TABLE `planos_servicos` ADD COLUMN `exibir_preco` tinyint(1) NOT NULL DEFAULT 0 AFTER `preco_mensal`"
      );
      console.log("[DDL] Coluna 'exibir_preco' adicionada à tabela planos_servicos com sucesso.");
    }
  } catch (errPlano: any) {
    console.warn("[AVISO DDL planos_servicos.exibir_preco]", errPlano?.message?.slice(0, 140));
  }

  // 3.7 Atualiza URL legada do Portal SAC (sac.intervia.net.br -> sac.intervia.net.br/sac) em FAQs e posts sociais
  try {
    await clientePrismaAtivo.$executeRawUnsafe(
      "UPDATE `faq_itens` SET `resposta_completa` = REPLACE(`resposta_completa`, 'https://sac.intervia.net.br', 'https://sac.intervia.net.br/sac') WHERE `resposta_completa` LIKE '%https://sac.intervia.net.br%' AND `resposta_completa` NOT LIKE '%https://sac.intervia.net.br/sac%'"
    );
    await clientePrismaAtivo.$executeRawUnsafe(
      "UPDATE `social_posts_carrossel` SET `legenda` = REPLACE(`legenda`, 'sac.intervia.net.br', 'sac.intervia.net.br/sac') WHERE `legenda` LIKE '%sac.intervia.net.br%' AND `legenda` NOT LIKE '%sac.intervia.net.br/sac%'"
    );
  } catch {
    // Tabelas opcionais caso ainda não existam
  }

  // 4. Tabelas, colunas e seeds de Identidade, 2FA, OAuth, RBAC/PBAC e Auditoria 90 dias
  await garantirMigracoesIdentidadeERbac(clientePrismaAtivo).catch((err: any) => {
    console.warn("[AVISO DDL IDENTIDADE/RBAC]", err?.message?.slice(0, 140));
  });
}

export async function inicializarBancoDeDados(): Promise<void> {
  try {
    await clientePrismaAtivo.$connect();
    await garantirMigracoesDDL().catch(() => {});
    console.log("[INFO] Conexão com o banco de dados e sincronização DDL concluídas.");
  } catch (erro) {
    console.error("[ERRO BANCO] Falha ao conectar ao banco de dados:", (erro as Error)?.message || erro);
    throw erro;
  }
}

export async function fecharBancoDeDados(): Promise<void> {
  await clientePrismaAtivo.$disconnect();
  console.log("[INFO] Conexão com o banco de dados encerrada.");
}