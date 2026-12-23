import { PrismaClient } from "@prisma/client";
import fs from "fs";
import path from "path";

const prisma = new PrismaClient();

function escaparSql(valor: unknown): string {
  if (valor === null || valor === undefined) return "NULL";
  if (typeof valor === "number") return valor.toString();
  if (typeof valor === "boolean") return valor ? "1" : "0";
  if (valor instanceof Date) return `'${valor.toISOString().slice(0, 19).replace("T", " ")}'`;
  if (typeof valor === "object") return `'${JSON.stringify(valor).replace(/\\/g, "\\\\").replace(/'/g, "\\'")}'`;
  const str = String(valor).replace(/\\/g, "\\\\").replace(/'/g, "\\'").replace(/\n/g, "\\n").replace(/\r/g, "\\r");
  return `'${str}'`;
}

async function exportarBanco() {
  console.log("📦 Iniciando exportação completa do banco de dados MySQL (Estrutura + Dados)...");

  const caminhoPadrao = path.join(process.cwd(), "backup_banco.sql");

  let sql = `-- ==============================================================================
-- 🚀 Intervia - ESTRUTURA COMPLETA E DADOS DO BANCO DE DADOS (DUMP SQL)
-- Data de Exportação: ${new Date().toLocaleString("pt-BR")}
-- Motor: MySQL 8.x / MariaDB / Prisma ORM
-- ==============================================================================

SET FOREIGN_KEY_CHECKS = 0;
SET SQL_MODE = "NO_AUTO_VALUE_ON_ZERO";
SET time_zone = "+00:00";

-- --------------------------------------------------------
-- 1. Estrutura da Tabela: usuarios
-- --------------------------------------------------------
CREATE TABLE IF NOT EXISTS \`usuarios\` (
  \`id\` int NOT NULL AUTO_INCREMENT,
  \`nome\` varchar(100) NOT NULL,
  \`email\` varchar(255) NOT NULL,
  \`senha\` varchar(255) DEFAULT NULL,
  \`avatar\` varchar(255) DEFAULT NULL,
  \`cargo\` varchar(100) DEFAULT NULL,
  \`bio\` text,
  \`perfil\` varchar(50) NOT NULL DEFAULT 'usuario',
  \`ativo\` tinyint(1) NOT NULL DEFAULT '1',
  \`data_criacao\` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  \`data_atualizacao\` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
  PRIMARY KEY (\`id\`),
  UNIQUE KEY \`usuarios_email_key\` (\`email\`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------
-- 2. Estrutura da Tabela: paginas
-- --------------------------------------------------------
CREATE TABLE IF NOT EXISTS \`paginas\` (
  \`id\` int NOT NULL AUTO_INCREMENT,
  \`titulo\` varchar(200) NOT NULL,
  \`slug\` varchar(100) NOT NULL,
  \`descricao\` text,
  \`conteudo\` text NOT NULL,
  \`imagem_principal\` varchar(255) DEFAULT NULL,
  \`seo_titulo\` varchar(200) DEFAULT NULL,
  \`seo_descricao\` varchar(300) DEFAULT NULL,
  \`seo_canonical\` varchar(255) DEFAULT NULL,
  \`ativo\` tinyint(1) NOT NULL DEFAULT '1',
  \`ordem\` int NOT NULL DEFAULT '0',
  \`data_criacao\` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  \`data_atualizacao\` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
  PRIMARY KEY (\`id\`),
  UNIQUE KEY \`paginas_slug_key\` (\`slug\`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------
-- 3. Estrutura da Tabela: servicos
-- --------------------------------------------------------
CREATE TABLE IF NOT EXISTS \`servicos\` (
  \`id\` int NOT NULL AUTO_INCREMENT,
  \`nome\` varchar(100) NOT NULL,
  \`slug\` varchar(100) NOT NULL,
  \`titulo\` varchar(200) NOT NULL,
  \`descricao_curta\` varchar(500) DEFAULT NULL,
  \`descricao\` text NOT NULL,
  \`icone\` varchar(100) DEFAULT NULL,
  \`imagem\` varchar(255) DEFAULT NULL,
  \`ativo\` tinyint(1) NOT NULL DEFAULT '1',
  \`ordem\` int NOT NULL DEFAULT '0',
  \`data_criacao\` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  \`data_atualizacao\` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
  PRIMARY KEY (\`id\`),
  UNIQUE KEY \`servicos_slug_key\` (\`slug\`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------
-- 4. Estrutura da Tabela: projetos
-- --------------------------------------------------------
CREATE TABLE IF NOT EXISTS \`projetos\` (
  \`id\` int NOT NULL AUTO_INCREMENT,
  \`nome\` varchar(100) NOT NULL,
  \`slug\` varchar(100) NOT NULL,
  \`titulo\` varchar(200) NOT NULL,
  \`descricao\` text NOT NULL,
  \`imagem_principal\` varchar(255) DEFAULT NULL,
  \`cliente\` varchar(100) DEFAULT NULL,
  \`url\` varchar(255) DEFAULT NULL,
  \`tecnologias\` json DEFAULT NULL,
  \`resultado\` text,
  \`ativo\` tinyint(1) NOT NULL DEFAULT '1',
  \`ordem\` int NOT NULL DEFAULT '0',
  \`data_criacao\` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  \`data_atualizacao\` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
  PRIMARY KEY (\`id\`),
  UNIQUE KEY \`projetos_slug_key\` (\`slug\`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------
-- 5. Estrutura da Tabela: categorias
-- --------------------------------------------------------
CREATE TABLE IF NOT EXISTS \`categorias\` (
  \`id\` int NOT NULL AUTO_INCREMENT,
  \`nome\` varchar(100) NOT NULL,
  \`slug\` varchar(100) NOT NULL,
  \`descricao\` text,
  \`ativo\` tinyint(1) NOT NULL DEFAULT '1',
  \`data_criacao\` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  \`data_atualizacao\` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
  PRIMARY KEY (\`id\`),
  UNIQUE KEY \`categorias_slug_key\` (\`slug\`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------
-- 6. Estrutura da Tabela: artigos
-- --------------------------------------------------------
CREATE TABLE IF NOT EXISTS \`artigos\` (
  \`id\` int NOT NULL AUTO_INCREMENT,
  \`titulo\` varchar(200) NOT NULL,
  \`slug\` varchar(200) NOT NULL,
  \`resumo\` varchar(500) DEFAULT NULL,
  \`conteudo\` text NOT NULL,
  \`imagem_principal\` varchar(255) DEFAULT NULL,
  \`autor_id\` int NOT NULL,
  \`categoria_id\` int DEFAULT NULL,
  \`seo_titulo\` varchar(200) DEFAULT NULL,
  \`seo_descricao\` varchar(300) DEFAULT NULL,
  \`publicado\` tinyint(1) NOT NULL DEFAULT '0',
  \`data_publicacao\` datetime(3) DEFAULT NULL,
  \`data_criacao\` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  \`data_atualizacao\` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
  PRIMARY KEY (\`id\`),
  UNIQUE KEY \`artigos_slug_key\` (\`slug\`),
  KEY \`artigos_autor_id_fkey\` (\`autor_id\`),
  KEY \`artigos_categoria_id_fkey\` (\`categoria_id\`),
  CONSTRAINT \`artigos_autor_id_fkey\` FOREIGN KEY (\`autor_id\`) REFERENCES \`usuarios\` (\`id\`)\n ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT \`artigos_categoria_id_fkey\` FOREIGN KEY (\`categoria_id\`) REFERENCES \`categorias\` (\`id\`)\n ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------
-- 7. Estrutura da Tabela: depoimentos
-- --------------------------------------------------------
CREATE TABLE IF NOT EXISTS \`depoimentos\` (
  \`id\` int NOT NULL AUTO_INCREMENT,
  \`nome\` varchar(100) NOT NULL,
  \`cargo\` varchar(100) DEFAULT NULL,
  \`empresa\` varchar(100) DEFAULT NULL,
  \`foto\` varchar(255) DEFAULT NULL,
  \`texto\` text NOT NULL,
  \`avaliacao\` int NOT NULL DEFAULT '5',
  \`destaque\` tinyint(1) NOT NULL DEFAULT '0',
  \`ativo\` tinyint(1) NOT NULL DEFAULT '1',
  \`data_criacao\` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  \`data_atualizacao\` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
  PRIMARY KEY (\`id\`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------
-- 8. Estrutura da Tabela: formulario_contato
-- --------------------------------------------------------
CREATE TABLE IF NOT EXISTS \`formulario_contato\` (
  \`id\` int NOT NULL AUTO_INCREMENT,
  \`nome\` varchar(100) NOT NULL,
  \`email\` varchar(255) NOT NULL,
  \`telefone\` varchar(20) DEFAULT NULL,
  \`empresa\` varchar(100) DEFAULT NULL,
  \`assunto\` varchar(200) DEFAULT NULL,
  \`mensagem\` text NOT NULL,
  \`origem\` varchar(50) NOT NULL DEFAULT 'site',
  \`status\` varchar(50) NOT NULL DEFAULT 'novo',
  \`data_criacao\` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  PRIMARY KEY (\`id\`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------
-- 9. Estrutura da Tabela: analytics_eventos
-- --------------------------------------------------------
CREATE TABLE IF NOT EXISTS \`analytics_eventos\` (
  \`id\` int NOT NULL AUTO_INCREMENT,
  \`tipo\` varchar(20) NOT NULL,
  \`caminho\` varchar(500) DEFAULT NULL,
  \`titulo\` varchar(255) DEFAULT NULL,
  \`slug\` varchar(255) DEFAULT NULL,
  \`origem\` varchar(255) DEFAULT NULL,
  \`agente\` varchar(255) DEFAULT NULL,
  \`sessao\` varchar(64) DEFAULT NULL,
  \`data_criacao\` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  PRIMARY KEY (\`id\`),
  KEY \`analytics_eventos_tipo_data_criacao_idx\` (\`tipo\`,\`data_criacao\`),
  KEY \`analytics_eventos_data_criacao_idx\` (\`data_criacao\`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------
-- 10. Estrutura da Tabela: configuracoes_site
-- --------------------------------------------------------
CREATE TABLE IF NOT EXISTS \`configuracoes_site\` (
  \`id\` int NOT NULL AUTO_INCREMENT,
  \`chave\` varchar(100) NOT NULL,
  \`valor\` text NOT NULL,
  \`descricao\` varchar(255) DEFAULT NULL,
  \`data_atualizacao\` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
  PRIMARY KEY (\`id\`),
  UNIQUE KEY \`configuracoes_site_chave_key\` (\`chave\`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------
-- 11. Estrutura da Tabela: canais_atendimento
-- --------------------------------------------------------
CREATE TABLE IF NOT EXISTS \`canais_atendimento\` (
  \`id\` int NOT NULL AUTO_INCREMENT,
  \`nome\` varchar(100) NOT NULL,
  \`tipo\` varchar(50) NOT NULL,
  \`link_ou_numero\` varchar(255) NOT NULL,
  \`mensagem_boas_vindas\` text,
  \`icone\` varchar(100) DEFAULT NULL,
  \`ativo\` tinyint(1) NOT NULL DEFAULT '1',
  \`ordem\` int NOT NULL DEFAULT '0',
  \`data_criacao\` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  \`data_atualizacao\` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
  PRIMARY KEY (\`id\`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------
-- 12. Estrutura da Tabela: politicas_institucionais
-- --------------------------------------------------------
CREATE TABLE IF NOT EXISTS \`politicas_institucionais\` (
  \`id\` int NOT NULL AUTO_INCREMENT,
  \`slug\` varchar(100) NOT NULL,
  \`titulo\` varchar(200) NOT NULL,
  \`categoria\` varchar(50) NOT NULL,
  \`conteudo_html\` longtext NOT NULL,
  \`resumo\` text,
  \`versao\` varchar(20) NOT NULL DEFAULT '1.0',
  \`obrigatoria\` tinyint(1) NOT NULL DEFAULT '1',
  \`ativo\` tinyint(1) NOT NULL DEFAULT '1',
  \`data_vigencia\` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  \`atualizado_por_id\` int DEFAULT NULL,
  \`criado_em\` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  \`atualizado_em\` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
  PRIMARY KEY (\`id\`),
  UNIQUE KEY \`politicas_institucionais_slug_key\` (\`slug\`),
  KEY \`politicas_institucionais_atualizado_por_id_fkey\` (\`atualizado_por_id\`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------
-- 13. Estrutura da Tabela: historico_politicas
-- --------------------------------------------------------
CREATE TABLE IF NOT EXISTS \`historico_politicas\` (
  \`id\` int NOT NULL AUTO_INCREMENT,
  \`politica_id\` int NOT NULL,
  \`versao\` varchar(20) NOT NULL,
  \`conteudo_html\` longtext NOT NULL,
  \`notas_revisao\` text,
  \`alterado_por_id\` int DEFAULT NULL,
  \`criado_em\` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  PRIMARY KEY (\`id\`),
  KEY \`historico_politicas_politica_id_versao_idx\` (\`politica_id\`,\`versao\`),
  KEY \`historico_politicas_alterado_por_id_fkey\` (\`alterado_por_id\`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------
-- 14. Estrutura da Tabela: logs_consentimento
-- --------------------------------------------------------
CREATE TABLE IF NOT EXISTS \`logs_consentimento\` (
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
  PRIMARY KEY (\`id\`),
  KEY \`logs_consentimento_identificador_titular_idx\` (\`identificador_titular\`),
  KEY \`logs_consentimento_data_hora_brasil_idx\` (\`data_hora_brasil\`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------
-- 15. Estrutura da Tabela: solicitacoes_titular_lgpd
-- --------------------------------------------------------
CREATE TABLE IF NOT EXISTS \`solicitacoes_titular_lgpd\` (
  \`id\` int NOT NULL AUTO_INCREMENT,
  \`protocolo\` varchar(32) NOT NULL,
  \`nome\` varchar(150) NOT NULL,
  \`email\` varchar(255) NOT NULL,
  \`telefone\` varchar(30) DEFAULT NULL,
  \`tipo_direito\` varchar(50) NOT NULL,
  \`detalhes\` text NOT NULL,
  \`status\` varchar(30) NOT NULL DEFAULT 'RECEBIDO',
  \`prazo_limite\` datetime(3) NOT NULL,
  \`resposta\` text,
  \`atendido_por_id\` int DEFAULT NULL,
  \`data_conclusao\` datetime(3) DEFAULT NULL,
  \`criado_em\` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  \`atualizado_em\` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
  PRIMARY KEY (\`id\`),
  UNIQUE KEY \`solicitacoes_titular_lgpd_protocolo_key\` (\`protocolo\`),
  KEY \`solicitacoes_titular_lgpd_status_idx\` (\`status\`),
  KEY \`solicitacoes_titular_lgpd_protocolo_idx\` (\`protocolo\`),
  KEY \`solicitacoes_titular_lgpd_atendido_por_id_fkey\` (\`atendido_por_id\`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------
-- 16. Estrutura da Tabela: servicos_prestados
-- --------------------------------------------------------
CREATE TABLE IF NOT EXISTS \`servicos_prestados\` (
  \`id\` int NOT NULL AUTO_INCREMENT,
  \`slug\` varchar(191) NOT NULL,
  \`titulo\` varchar(255) NOT NULL,
  \`subtitulo\` text NOT NULL,
  \`descricao_rica_html\` longtext NOT NULL,
  \`resumo_comercial\` text,
  \`categoria\` varchar(100) NOT NULL DEFAULT 'DESENVOLVIMENTO',
  \`icone_badge\` varchar(100) NOT NULL DEFAULT 'Globe',
  \`stack_tags_json\` text NOT NULL,
  \`ordem_exibicao\` int NOT NULL DEFAULT '0',
  \`destaque\` tinyint(1) NOT NULL DEFAULT '0',
  \`ativo\` tinyint(1) NOT NULL DEFAULT '1',
  \`meta_titulo\` varchar(255) DEFAULT NULL,
  \`meta_descricao\` text,
  \`criado_em\` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  \`atualizado_em\` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
  PRIMARY KEY (\`id\`),
  UNIQUE KEY \`servicos_prestados_slug_key\` (\`slug\`),
  KEY \`servicos_prestados_ativo_ordem_exibicao_idx\` (\`ativo\`,\`ordem_exibicao\`),
  KEY \`servicos_prestados_categoria_idx\` (\`categoria\`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------
-- 17. Estrutura da Tabela: servicos_telemetria_log
-- --------------------------------------------------------
CREATE TABLE IF NOT EXISTS \`servicos_telemetria_log\` (
  \`id\` int NOT NULL AUTO_INCREMENT,
  \`servico_id\` int NOT NULL,
  \`tipo_evento\` varchar(50) NOT NULL,
  \`ip_anonimizado\` varchar(45) DEFAULT NULL,
  \`user_agent\` varchar(255) DEFAULT NULL,
  \`origem_cta\` varchar(100) DEFAULT NULL,
  \`criado_em\` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  PRIMARY KEY (\`id\`),
  KEY \`servicos_telemetria_log_servico_id_tipo_evento_criado_em_idx\` (\`servico_id\`,\`tipo_evento\`,\`criado_em\`),
  KEY \`servicos_telemetria_log_tipo_evento_criado_em_idx\` (\`tipo_evento\`,\`criado_em\`),
  KEY \`servicos_telemetria_log_criado_em_idx\` (\`criado_em\`),
  KEY \`servicos_telemetria_log_servico_id_fkey\` (\`servico_id\`),
  CONSTRAINT \`servicos_telemetria_log_servico_id_fkey\` FOREIGN KEY (\`servico_id\`) REFERENCES \`servicos_prestados\` (\`id\`) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------
-- 18. Estrutura da Tabela: leads_chat
-- --------------------------------------------------------
CREATE TABLE IF NOT EXISTS \`leads_chat\` (
  \`id\` int NOT NULL AUTO_INCREMENT,
  \`protocolo\` varchar(50) NOT NULL,
  \`nome\` varchar(150) NOT NULL,
  \`whatsapp\` varchar(30) NOT NULL,
  \`empresa\` varchar(150) DEFAULT NULL,
  \`status_kanban\` varchar(30) NOT NULL DEFAULT 'INICIO_FUNIL',
  \`resumo_interesse\` text,
  \`historico_mensagens_json\` longtext NOT NULL,
  \`duracao_segundos\` int NOT NULL DEFAULT '0',
  \`motivo_finalizacao\` varchar(50) NOT NULL DEFAULT 'TIMEOUT_5MIN',
  \`origem\` varchar(50) NOT NULL DEFAULT 'CHAT_IA_SITE',
  \`ip_anonimizado\` varchar(45) DEFAULT NULL,
  \`user_agent\` varchar(255) DEFAULT NULL,
  \`observacoes_admin\` text,
  \`valor_estimado\` decimal(10,2) DEFAULT NULL,
  \`convertido_em_cliente\` tinyint(1) NOT NULL DEFAULT '0',
  \`data_reuniao\` datetime(3) DEFAULT NULL,
  \`criado_em\` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  \`atualizado_em\` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
  PRIMARY KEY (\`id\`),
  UNIQUE KEY \`leads_chat_protocolo_key\` (\`protocolo\`),
  KEY \`leads_chat_status_kanban_criado_em_idx\` (\`status_kanban\`,\`criado_em\`),
  KEY \`leads_chat_whatsapp_idx\` (\`whatsapp\`),
  KEY \`leads_chat_criado_em_idx\` (\`criado_em\`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

`;

  try {
    // 1. Exportar Usuários
    const usuarios = await prisma.usuario.findMany();
    if (usuarios.length > 0) {
      sql += `-- --------------------------------------------------------\n-- Dados: usuarios\n-- --------------------------------------------------------\n`;
      for (const u of usuarios) {
        sql += `REPLACE INTO \`usuarios\` (\`id\`, \`nome\`, \`email\`, \`senha\`, \`avatar\`, \`cargo\`, \`bio\`, \`perfil\`, \`ativo\`, \`data_criacao\`, \`data_atualizacao\`) VALUES (${u.id}, ${escaparSql(u.nome)}, ${escaparSql(u.email)}, ${escaparSql(u.senha)}, ${escaparSql(u.avatar)}, ${escaparSql(u.cargo)}, ${escaparSql(u.bio)}, ${escaparSql(u.perfil)}, ${escaparSql(u.ativo)}, ${escaparSql(u.dataCriacao)}, ${escaparSql(u.dataAtualizacao)});\n`;
      }
      sql += "\n";
    }

    // 2. Exportar Páginas
    const paginas = await prisma.pagina.findMany();
    if (paginas.length > 0) {
      sql += `-- --------------------------------------------------------\n-- Dados: paginas\n-- --------------------------------------------------------\n`;
      for (const p of paginas) {
        sql += `REPLACE INTO \`paginas\` (\`id\`, \`titulo\`, \`slug\`, \`descricao\`, \`conteudo\`, \`imagem_principal\`, \`seo_titulo\`, \`seo_descricao\`, \`seo_canonical\`, \`ativo\`, \`ordem\`, \`data_criacao\`, \`data_atualizacao\`) VALUES (${p.id}, ${escaparSql(p.titulo)}, ${escaparSql(p.slug)}, ${escaparSql(p.descricao)}, ${escaparSql(p.conteudo)}, ${escaparSql(p.imagemPrincipal)}, ${escaparSql(p.seoTitulo)}, ${escaparSql(p.seoDescricao)}, ${escaparSql(p.seoCanonical)}, ${escaparSql(p.ativo)}, ${p.ordem}, ${escaparSql(p.dataCriacao)}, ${escaparSql(p.dataAtualizacao)});\n`;
      }
      sql += "\n";
    }

    // 3. Exportar Serviços
    const servicos = await prisma.servico.findMany();
    if (servicos.length > 0) {
      sql += `-- --------------------------------------------------------\n-- Dados: servicos\n-- --------------------------------------------------------\n`;
      for (const s of servicos) {
        sql += `REPLACE INTO \`servicos\` (\`id\`, \`nome\`, \`slug\`, \`titulo\`, \`descricao_curta\`, \`descricao\`, \`icone\`, \`imagem\`, \`ativo\`, \`ordem\`, \`data_criacao\`, \`data_atualizacao\`) VALUES (${s.id}, ${escaparSql(s.nome)}, ${escaparSql(s.slug)}, ${escaparSql(s.titulo)}, ${escaparSql(s.descricaoCurta)}, ${escaparSql(s.descricao)}, ${escaparSql(s.icone)}, ${escaparSql(s.imagem)}, ${escaparSql(s.ativo)}, ${s.ordem}, ${escaparSql(s.dataCriacao)}, ${escaparSql(s.dataAtualizacao)});\n`;
      }
      sql += "\n";
    }

    // 4. Exportar Áreas de Cobertura CEP
    const areas = await prisma.areaCobertura.findMany();
    if (areas.length > 0) {
      sql += `-- --------------------------------------------------------\n-- Dados: areas_cobertura\n-- --------------------------------------------------------\n`;
      for (const ar of areas) {
        sql += `REPLACE INTO \`areas_cobertura\` (\`id\`, \`cidade\`, \`uf\`, \`bairro\`, \`cep_inicio\`, \`cep_fim\`, \`status_viabilidade\`, \`velocidade_maxima_mbps\`, \`tecnologia\`, \`observacoes\`, \`ativo\`, \`data_criacao\`, \`data_atualizacao\`) VALUES (${ar.id}, ${escaparSql(ar.cidade)}, ${escaparSql(ar.uf)}, ${escaparSql(ar.bairro)}, ${escaparSql(ar.cepInicio)}, ${escaparSql(ar.cepFim)}, ${escaparSql(ar.statusViabilidade)}, ${ar.velocidadeMaximaMbps}, ${escaparSql(ar.tecnologia)}, ${escaparSql(ar.observacoes)}, ${escaparSql(ar.ativo)}, ${escaparSql(ar.dataCriacao)}, ${escaparSql(ar.dataAtualizacao)});\n`;
      }
      sql += "\n";
    }

    // 7. Exportar Canais de Atendimento
    const canais = await prisma.canalAtendimento.findMany();
    if (canais.length > 0) {
      sql += `-- --------------------------------------------------------\n-- Dados: canais_atendimento\n-- --------------------------------------------------------\n`;
      for (const cn of canais) {
        sql += `REPLACE INTO \`canais_atendimento\` (\`id\`, \`nome\`, \`tipo\`, \`link_ou_numero\`, \`mensagem_boas_vindas\`, \`icone\`, \`ativo\`, \`ordem\`, \`data_criacao\`, \`data_atualizacao\`) VALUES (${cn.id}, ${escaparSql(cn.nome)}, ${escaparSql(cn.tipo)}, ${escaparSql(cn.linkOuNumero)}, ${escaparSql(cn.mensagemBoasVindas)}, ${escaparSql(cn.icone)}, ${escaparSql(cn.ativo)}, ${cn.ordem}, ${escaparSql(cn.dataCriacao)}, ${escaparSql(cn.dataAtualizacao)});\n`;
      }
      sql += "\n";
    }

    // 8. Exportar Configurações do Site
    const configs = await prisma.configuracaoSite.findMany();
    if (configs.length > 0) {
      sql += `-- --------------------------------------------------------\n-- Dados: configuracoes_site\n-- --------------------------------------------------------\n`;
      for (const cf of configs) {
        sql += `REPLACE INTO \`configuracoes_site\` (\`id\`, \`chave\`, \`valor\`, \`descricao\`, \`data_atualizacao\`) VALUES (${cf.id}, ${escaparSql(cf.chave)}, ${escaparSql(cf.valor)}, ${escaparSql(cf.descricao)}, ${escaparSql(cf.dataAtualizacao)});\n`;
      }
      sql += "\n";
    }

    // 9. Exportar Depoimentos
    const depoimentos = await prisma.depoimento.findMany();
    if (depoimentos.length > 0) {
      sql += `-- --------------------------------------------------------\n-- Dados: depoimentos\n-- --------------------------------------------------------\n`;
      for (const d of depoimentos) {
        sql += `REPLACE INTO \`depoimentos\` (\`id\`, \`nome\`, \`cargo\`, \`empresa\`, \`foto\`, \`texto\`, \`avaliacao\`, \`destaque\`, \`ativo\`, \`data_criacao\`, \`data_atualizacao\`) VALUES (${d.id}, ${escaparSql(d.nome)}, ${escaparSql(d.cargo)}, ${escaparSql(d.empresa)}, ${escaparSql(d.foto)}, ${escaparSql(d.texto)}, ${d.avaliacao}, ${escaparSql(d.destaque)}, ${escaparSql(d.ativo)}, ${escaparSql(d.dataCriacao)}, ${escaparSql(d.dataAtualizacao)});\n`;
      }
      sql += "\n";
    }

    // 10. Exportar Serviços Prestados Oficiais
    const servicosPrestados = await prisma.servicoPrestado.findMany();
    if (servicosPrestados.length > 0) {
      sql += `-- --------------------------------------------------------\n-- Dados: servicos_prestados\n-- --------------------------------------------------------\n`;
      for (const sp of servicosPrestados) {
        sql += `REPLACE INTO \`servicos_prestados\` (\`id\`, \`slug\`, \`titulo\`, \`subtitulo\`, \`descricao_rica_html\`, \`resumo_comercial\`, \`categoria\`, \`icone_badge\`, \`stack_tags_json\`, \`ordem_exibicao\`, \`destaque\`, \`ativo\`, \`meta_titulo\`, \`meta_descricao\`, \`criado_em\`, \`atualizado_em\`) VALUES (${sp.id}, ${escaparSql(sp.slug)}, ${escaparSql(sp.titulo)}, ${escaparSql(sp.subtitulo)}, ${escaparSql(sp.descricaoRicaHtml)}, ${escaparSql(sp.resumoComercial)}, ${escaparSql(sp.categoria)}, ${escaparSql(sp.iconeBadge)}, ${escaparSql(sp.stackTagsJson)}, ${sp.ordemExibicao}, ${escaparSql(sp.destaque)}, ${escaparSql(sp.ativo)}, ${escaparSql(sp.metaTitulo)}, ${escaparSql(sp.metaDescricao)}, ${escaparSql(sp.criadoEm)}, ${escaparSql(sp.atualizadoEm)});\n`;
      }
      sql += "\n";
    }

    // 11. Exportar Políticas Institucionais LGPD
    const politicas = await prisma.politicaInstitucional.findMany();
    if (politicas.length > 0) {
      sql += `-- --------------------------------------------------------\n-- Dados: politicas_institucionais\n-- --------------------------------------------------------\n`;
      for (const pol of politicas) {
        sql += `REPLACE INTO \`politicas_institucionais\` (\`id\`, \`slug\`, \`titulo\`, \`categoria\`, \`conteudo_html\`, \`resumo\`, \`versao\`, \`obrigatoria\`, \`ativo\`, \`data_vigencia\`, \`atualizado_por_id\`, \`criado_em\`, \`atualizado_em\`) VALUES (${pol.id}, ${escaparSql(pol.slug)}, ${escaparSql(pol.titulo)}, ${escaparSql(pol.categoria)}, ${escaparSql(pol.conteudoHtml)}, ${escaparSql(pol.resumo)}, ${escaparSql(pol.versao)}, ${escaparSql(pol.obrigatoria)}, ${escaparSql(pol.ativo)}, ${escaparSql(pol.dataVigencia)}, ${escaparSql(pol.atualizadoPorId)}, ${escaparSql(pol.criadoEm)}, ${escaparSql(pol.atualizadoEm)});\n`;
      }
      sql += "\n";
    }

    sql += `SET FOREIGN_KEY_CHECKS = 1;\n-- Fim da exportação com sucesso\n`;

    fs.writeFileSync(caminhoPadrao, sql, "utf-8");

    console.log(`✅ Banco de dados exportado com sucesso (Estrutura + Dados)!`);
    console.log(`📄 Arquivo gerado: ${caminhoPadrao}`);
  } catch (erro) {
    console.error("❌ Erro ao exportar banco de dados:", erro);
  } finally {
    await prisma.$disconnect();
  }
}

exportarBanco();
