import type { PrismaClient } from "@prisma/client";

const TABELAS_DDL: string[] = [
  `CREATE TABLE IF NOT EXISTS \`admin_roles\` (
    \`id\` INT NOT NULL AUTO_INCREMENT,
    \`slug\` VARCHAR(60) NOT NULL,
    \`nome\` VARCHAR(100) NOT NULL,
    \`descricao\` VARCHAR(255) NULL,
    \`exige_2fa\` TINYINT(1) NOT NULL DEFAULT 0,
    \`sistema_protegido\` TINYINT(1) NOT NULL DEFAULT 0,
    \`ativo\` TINYINT(1) NOT NULL DEFAULT 1,
    \`criado_em\` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    \`atualizado_em\` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
    PRIMARY KEY (\`id\`),
    UNIQUE KEY \`admin_roles_slug_key\` (\`slug\`)
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;`,

  `CREATE TABLE IF NOT EXISTS \`admin_screens\` (
    \`id\` INT NOT NULL AUTO_INCREMENT,
    \`slug\` VARCHAR(80) NOT NULL,
    \`grupo\` VARCHAR(60) NOT NULL,
    \`nome\` VARCHAR(120) NOT NULL,
    \`rota_frontend\` VARCHAR(160) NOT NULL,
    \`descricao\` VARCHAR(255) NULL,
    \`ordem\` INT NOT NULL DEFAULT 0,
    \`ativo\` TINYINT(1) NOT NULL DEFAULT 1,
    PRIMARY KEY (\`id\`),
    UNIQUE KEY \`admin_screens_slug_key\` (\`slug\`),
    KEY \`admin_screens_grupo_ordem_idx\` (\`grupo\`, \`ordem\`)
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;`,

  `CREATE TABLE IF NOT EXISTS \`admin_permissions\` (
    \`id\` INT NOT NULL AUTO_INCREMENT,
    \`acao\` VARCHAR(40) NOT NULL,
    \`rotulo\` VARCHAR(80) NOT NULL,
    \`descricao\` VARCHAR(255) NULL,
    \`nivel_risco\` VARCHAR(20) NOT NULL DEFAULT 'baixo',
    PRIMARY KEY (\`id\`),
    UNIQUE KEY \`admin_permissions_acao_key\` (\`acao\`)
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;`,

  `CREATE TABLE IF NOT EXISTS \`admin_role_permissions\` (
    \`id\` INT NOT NULL AUTO_INCREMENT,
    \`role_id\` INT NOT NULL,
    \`screen_id\` INT NOT NULL,
    \`permission_id\` INT NOT NULL,
    \`criado_em\` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    PRIMARY KEY (\`id\`),
    UNIQUE KEY \`uq_role_screen_perm\` (\`role_id\`, \`screen_id\`, \`permission_id\`),
    CONSTRAINT \`fk_arp_role\` FOREIGN KEY (\`role_id\`) REFERENCES \`admin_roles\`(\`id\`) ON DELETE CASCADE,
    CONSTRAINT \`fk_arp_screen\` FOREIGN KEY (\`screen_id\`) REFERENCES \`admin_screens\`(\`id\`) ON DELETE CASCADE,
    CONSTRAINT \`fk_arp_perm\` FOREIGN KEY (\`permission_id\`) REFERENCES \`admin_permissions\`(\`id\`) ON DELETE CASCADE
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;`,

  `CREATE TABLE IF NOT EXISTS \`admin_user_permissions\` (
    \`id\` INT NOT NULL AUTO_INCREMENT,
    \`usuario_id\` INT NOT NULL,
    \`screen_id\` INT NOT NULL,
    \`permission_id\` INT NOT NULL,
    \`efeito\` VARCHAR(10) NOT NULL,
    \`motivo\` VARCHAR(255) NULL,
    \`concedido_por_id\` INT NULL,
    \`criado_em\` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    PRIMARY KEY (\`id\`),
    UNIQUE KEY \`uq_user_screen_perm\` (\`usuario_id\`, \`screen_id\`, \`permission_id\`),
    CONSTRAINT \`fk_aup_user\` FOREIGN KEY (\`usuario_id\`) REFERENCES \`usuarios\`(\`id\`) ON DELETE CASCADE,
    CONSTRAINT \`fk_aup_screen\` FOREIGN KEY (\`screen_id\`) REFERENCES \`admin_screens\`(\`id\`) ON DELETE CASCADE,
    CONSTRAINT \`fk_aup_perm\` FOREIGN KEY (\`permission_id\`) REFERENCES \`admin_permissions\`(\`id\`) ON DELETE CASCADE
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;`,

  `CREATE TABLE IF NOT EXISTS \`admin_user_mfa\` (
    \`id\` INT NOT NULL AUTO_INCREMENT,
    \`usuario_id\` INT NOT NULL,
    \`segredo_cifrado_b64\` TEXT NOT NULL,
    \`segredo_iv_hex\` VARCHAR(32) NOT NULL,
    \`segredo_auth_tag_hex\` VARCHAR(64) NOT NULL,
    \`ativo\` TINYINT(1) NOT NULL DEFAULT 0,
    \`ultimo_passo_usado\` BIGINT NULL,
    \`ativado_em\` DATETIME(3) NULL,
    \`atualizado_em\` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
    PRIMARY KEY (\`id\`),
    UNIQUE KEY \`admin_user_mfa_usuario_id_key\` (\`usuario_id\`),
    CONSTRAINT \`fk_mfa_user\` FOREIGN KEY (\`usuario_id\`) REFERENCES \`usuarios\`(\`id\`) ON DELETE CASCADE
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;`,

  `CREATE TABLE IF NOT EXISTS \`admin_mfa_backup_codes\` (
    \`id\` INT NOT NULL AUTO_INCREMENT,
    \`usuario_id\` INT NOT NULL,
    \`codigo_hash\` VARCHAR(255) NOT NULL,
    \`usado\` TINYINT(1) NOT NULL DEFAULT 0,
    \`usado_em\` DATETIME(3) NULL,
    \`criado_em\` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    PRIMARY KEY (\`id\`),
    KEY \`admin_mfa_backup_codes_usuario_id_usado_idx\` (\`usuario_id\`, \`usado\`),
    CONSTRAINT \`fk_backup_user\` FOREIGN KEY (\`usuario_id\`) REFERENCES \`usuarios\`(\`id\`) ON DELETE CASCADE
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;`,

  `CREATE TABLE IF NOT EXISTS \`admin_trusted_devices\` (
    \`id\` VARCHAR(64) NOT NULL,
    \`usuario_id\` INT NOT NULL,
    \`token_hash\` VARCHAR(128) NOT NULL,
    \`fingerprint_hash\` VARCHAR(128) NOT NULL,
    \`nome_dispositivo\` VARCHAR(120) NOT NULL,
    \`ip_criacao\` VARCHAR(45) NULL,
    \`ultimo_uso_em\` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    \`expira_em\` DATETIME(3) NOT NULL,
    \`revogado\` TINYINT(1) NOT NULL DEFAULT 0,
    \`criado_em\` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    PRIMARY KEY (\`id\`),
    UNIQUE KEY \`admin_trusted_devices_token_hash_key\` (\`token_hash\`),
    KEY \`admin_trusted_devices_usuario_id_revogado_expira_em_idx\` (\`usuario_id\`, \`revogado\`, \`expira_em\`),
    CONSTRAINT \`fk_trusted_user\` FOREIGN KEY (\`usuario_id\`) REFERENCES \`usuarios\`(\`id\`) ON DELETE CASCADE
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;`,

  `CREATE TABLE IF NOT EXISTS \`admin_oauth_identities\` (
    \`id\` INT NOT NULL AUTO_INCREMENT,
    \`usuario_id\` INT NOT NULL,
    \`provedor\` VARCHAR(20) NOT NULL,
    \`provider_user_id\` VARCHAR(191) NOT NULL,
    \`email_provedor\` VARCHAR(255) NOT NULL,
    \`email_verificado\` TINYINT(1) NOT NULL DEFAULT 0,
    \`nome_provedor\` VARCHAR(150) NULL,
    \`avatar_url\` VARCHAR(500) NULL,
    \`access_token_cifrado_b64\` TEXT NULL,
    \`access_token_iv_hex\` VARCHAR(32) NULL,
    \`access_token_auth_tag_hex\` VARCHAR(64) NULL,
    \`vinculado_em\` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    \`ultimo_uso_em\` DATETIME(3) NULL,
    PRIMARY KEY (\`id\`),
    UNIQUE KEY \`uq_provider_uid\` (\`provedor\`, \`provider_user_id\`),
    UNIQUE KEY \`uq_user_provider\` (\`usuario_id\`, \`provedor\`),
    CONSTRAINT \`fk_oauth_user\` FOREIGN KEY (\`usuario_id\`) REFERENCES \`usuarios\`(\`id\`) ON DELETE CASCADE
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;`,
];

const TELAS_INICIAIS = [
  // Operação & CRM
  { slug: "dashboard", grupo: "Operação & CRM", nome: "Dashboard Cockpit", rotaFrontend: "/admin/dashboard", ordem: 1 },
  { slug: "agendamentos", grupo: "Operação & CRM", nome: "Agenda & Google Meet", rotaFrontend: "/admin/agendamentos", ordem: 2 },
  { slug: "agendamentos-servicos", grupo: "Operação & CRM", nome: "Serviços & Valores (Agenda)", rotaFrontend: "/admin/agendamentos/servicos", ordem: 3 },
  { slug: "clientes", grupo: "Operação & CRM", nome: "Clientes / Tomadores", rotaFrontend: "/admin/clientes", ordem: 4 },
  { slug: "nfse", grupo: "Operação & CRM", nome: "Emissão NFS-e Nacional", rotaFrontend: "/admin/nfse", ordem: 5 },
  { slug: "leads-chat", grupo: "Operação & CRM", nome: "Leads do Chat (CRM)", rotaFrontend: "/admin/leads-chat", ordem: 6 },
  { slug: "canais", grupo: "Operação & CRM", nome: "Canais de Atendimento", rotaFrontend: "/admin/canais", ordem: 7 },
  { slug: "contatos", grupo: "Operação & CRM", nome: "Contatos Recebidos", rotaFrontend: "/admin/contatos", ordem: 8 },
  // Gestão de Conteúdo (CMS)
  { slug: "landing-pages", grupo: "Gestão de Conteúdo (CMS)", nome: "Landing Pages & Ads", rotaFrontend: "/admin/landing-pages", ordem: 9 },
  { slug: "servicos", grupo: "Gestão de Conteúdo (CMS)", nome: "Serviços Prestados", rotaFrontend: "/admin/servicos", ordem: 10 },
  { slug: "servicos-analytics", grupo: "Gestão de Conteúdo (CMS)", nome: "Analytics de Serviços", rotaFrontend: "/admin/servicos/analytics", ordem: 11 },
  { slug: "depoimentos", grupo: "Gestão de Conteúdo (CMS)", nome: "Depoimentos & Cases", rotaFrontend: "/admin/depoimentos", ordem: 12 },
  { slug: "cobertura", grupo: "Planos, Cobertura & CMS", nome: "Áreas de Cobertura (CEP)", rotaFrontend: "/admin/cobertura", ordem: 13 },
  { slug: "banners", grupo: "Planos, Cobertura & CMS", nome: "Banners Promocionais", rotaFrontend: "/admin/banners", ordem: 14 },
  { slug: "paginas", grupo: "Gestão de Conteúdo (CMS)", nome: "Páginas Institucionais", rotaFrontend: "/admin/paginas", ordem: 16 },
  { slug: "faqs", grupo: "Gestão de Conteúdo (CMS)", nome: "FAQs & SEO Local", rotaFrontend: "/admin/faqs", ordem: 17 },
  { slug: "seo", grupo: "Gestão de Conteúdo (CMS)", nome: "SEO & Rank Google", rotaFrontend: "/admin/seo", ordem: 18 },
  { slug: "google-business", grupo: "Gestão de Conteúdo (CMS)", nome: "Google Business (GBP)", rotaFrontend: "/admin/google-business", ordem: 19 },
  { slug: "meta-social", grupo: "Gestão de Conteúdo (CMS)", nome: "Meta (Instagram & FB)", rotaFrontend: "/admin/meta-social", ordem: 20 },
  // Governança & LGPD
  { slug: "politicas", grupo: "Governança & LGPD", nome: "Políticas & Termos", rotaFrontend: "/admin/politicas", ordem: 21 },
  { slug: "solicitacoes-lgpd", grupo: "Governança & LGPD", nome: "Demandas LGPD (Art. 18)", rotaFrontend: "/admin/solicitacoes-lgpd", ordem: 22 },
  { slug: "analytics", grupo: "Governança & LGPD", nome: "Google Analytics", rotaFrontend: "/admin/analytics", ordem: 23 },
  { slug: "auditoria", grupo: "Governança & LGPD", nome: "Trilha de Auditoria (90d)", rotaFrontend: "/admin/auditoria", ordem: 24 },
  // Segurança & Sistema
  { slug: "perfis-permissoes", grupo: "Segurança & Sistema", nome: "Perfis & Permissões", rotaFrontend: "/admin/perfis-permissoes", ordem: 25 },
  { slug: "usuarios", grupo: "Segurança & Sistema", nome: "Usuários & Acessos", rotaFrontend: "/admin/usuarios", ordem: 26 },
  { slug: "sessoes", grupo: "Segurança & Sistema", nome: "Sessões & Dispositivos", rotaFrontend: "/admin/sessoes", ordem: 27 },
  { slug: "perfil", grupo: "Segurança & Sistema", nome: "Meu Perfil & 2FA", rotaFrontend: "/admin/perfil", ordem: 28 },
  { slug: "configuracoes", grupo: "Segurança & Sistema", nome: "Configurações Globais", rotaFrontend: "/admin/configuracoes", ordem: 29 },
];

const ACOES_INICIAIS = [
  { acao: "view", rotulo: "Visualizar", descricao: "Acessar a tela e consultar registros", nivelRisco: "baixo" },
  { acao: "create", rotulo: "Criar", descricao: "Cadastrar novos registros no módulo", nivelRisco: "baixo" },
  { acao: "edit", rotulo: "Editar", descricao: "Alterar registros existentes", nivelRisco: "medio" },
  { acao: "export", rotulo: "Exportar", descricao: "Baixar relatórios em CSV/JSON/PDF", nivelRisco: "medio" },
  { acao: "approve", rotulo: "Aprovar/Publicar", descricao: "Publicar conteúdos ou aprovar decisões", nivelRisco: "alto" },
  { acao: "delete", rotulo: "Excluir", descricao: "Remover permanentemente registros", nivelRisco: "critico" },
  { acao: "manage_settings", rotulo: "Configurar", descricao: "Alterar credenciais, integrações ou políticas críticas", nivelRisco: "critico" },
];

const PERFIS_INICIAIS = [
  {
    slug: "super_admin",
    nome: "Super Admin",
    descricao: "Acesso total e irrestrito a todos os módulos, segurança, perfis e auditoria.",
    exige2fa: false, // Ativável pelo próprio admin após escanear QR Code (evita lockout imediato na 1ª migração)
    sistemaProtegido: true,
  },
  {
    slug: "administrador",
    nome: "Administrador",
    descricao: "Gestão operacional completa do portal, CRM, CMS e integrações.",
    exige2fa: true,
    sistemaProtegido: true,
  },
  {
    slug: "gestor_comercial",
    nome: "Gestor Comercial",
    descricao: "CRM, Agenda Meet, Clientes, Leads, Landing Pages, Meta Social e Google Business.",
    exige2fa: false,
    sistemaProtegido: false,
  },
  {
    slug: "editor_conteudo",
    nome: "Editor de Conteúdo",
    descricao: "Gestão comercial e editorial de Planos Fibra, Áreas de Cobertura CEP, Páginas, FAQs, Depoimentos e SEO Local.",
    exige2fa: false,
    sistemaProtegido: false,
  },
  {
    slug: "financeiro",
    nome: "Financeiro",
    descricao: "Dashboard, Clientes/Tomadores, Emissão de NFS-e Nacional e exportação fiscal.",
    exige2fa: true,
    sistemaProtegido: false,
  },
  {
    slug: "suporte",
    nome: "Suporte",
    descricao: "Atendimento de Leads, Contatos, Canais e Demandas LGPD (Art. 18).",
    exige2fa: false,
    sistemaProtegido: false,
  },
];

async function adicionarColunasSeAusentes(
  prisma: PrismaClient,
  tabela: string,
  colunas: Array<{ nome: string; ddl: string }>
): Promise<void> {
  try {
    const existentes: any[] = await prisma.$queryRawUnsafe(
      `SELECT COLUMN_NAME FROM information_schema.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = '${tabela}'`
    );
    const setExistentes = new Set(existentes.map((c: any) => String(c.COLUMN_NAME || c.column_name).toLowerCase()));

    for (const col of colunas) {
      if (!setExistentes.has(col.nome.toLowerCase())) {
        await prisma.$executeRawUnsafe(col.ddl).catch(() => {});
      }
    }
  } catch {
    for (const col of colunas) {
      await prisma.$executeRawUnsafe(col.ddl).catch(() => {});
    }
  }
}

export async function garantirMigracoesIdentidadeERbac(prisma: PrismaClient): Promise<void> {
  // 1. Criar todas as 9 novas tabelas (idempotente)
  for (const ddl of TABELAS_DDL) {
    await prisma.$executeRawUnsafe(ddl).catch((err: any) => {
      console.warn("[AVISO DDL IDENTIDADE]", err?.message?.slice(0, 140));
    });
  }

  // 2. Evoluir tabela usuarios (role_id)
  await adicionarColunasSeAusentes(prisma, "usuarios", [
    { nome: "role_id", ddl: "ALTER TABLE `usuarios` ADD COLUMN `role_id` INT NULL AFTER `perfil`" },
  ]);

  // 3. Evoluir tabela logs_auditoria_admin (auditoria completa + retenção 90 dias)
  await adicionarColunasSeAusentes(prisma, "logs_auditoria_admin", [
    { nome: "role_slug", ddl: "ALTER TABLE `logs_auditoria_admin` ADD COLUMN `role_slug` VARCHAR(60) NULL AFTER `usuario_email`" },
    { nome: "metodo_auth", ddl: "ALTER TABLE `logs_auditoria_admin` ADD COLUMN `metodo_auth` VARCHAR(40) NULL AFTER `acao`" },
    { nome: "metodo_http", ddl: "ALTER TABLE `logs_auditoria_admin` ADD COLUMN `metodo_http` VARCHAR(10) NULL AFTER `metodo_auth`" },
    { nome: "rota_api", ddl: "ALTER TABLE `logs_auditoria_admin` ADD COLUMN `rota_api` VARCHAR(200) NULL AFTER `metodo_http`" },
    { nome: "status_http", ddl: "ALTER TABLE `logs_auditoria_admin` ADD COLUMN `status_http` INT NULL AFTER `rota_api`" },
    { nome: "duracao_ms", ddl: "ALTER TABLE `logs_auditoria_admin` ADD COLUMN `duracao_ms` INT NULL AFTER `status_http`" },
    { nome: "tela_slug", ddl: "ALTER TABLE `logs_auditoria_admin` ADD COLUMN `tela_slug` VARCHAR(80) NULL AFTER `modulo`" },
    { nome: "recurso_id", ddl: "ALTER TABLE `logs_auditoria_admin` ADD COLUMN `recurso_id` VARCHAR(80) NULL AFTER `tela_slug`" },
    { nome: "antes_json", ddl: "ALTER TABLE `logs_auditoria_admin` ADD COLUMN `antes_json` LONGTEXT NULL AFTER `detalhes_json`" },
    { nome: "depois_json", ddl: "ALTER TABLE `logs_auditoria_admin` ADD COLUMN `depois_json` LONGTEXT NULL AFTER `antes_json`" },
    { nome: "expira_em", ddl: "ALTER TABLE `logs_auditoria_admin` ADD COLUMN `expira_em` DATETIME(3) NULL AFTER `criado_em`" },
  ]);

  // 4. Seeds idempotentes de Perfis, Telas e Ações
  for (const perfil of PERFIS_INICIAIS) {
    await prisma.adminRole.upsert({
      where: { slug: perfil.slug },
      update: {},
      create: perfil,
    }).catch(() => {});
  }

  for (const tela of TELAS_INICIAIS) {
    await prisma.adminScreen.upsert({
      where: { slug: tela.slug },
      update: { grupo: tela.grupo, nome: tela.nome, rotaFrontend: tela.rotaFrontend, ordem: tela.ordem },
      create: tela,
    }).catch(() => {});
  }

  for (const acao of ACOES_INICIAIS) {
    await prisma.adminPermission.upsert({
      where: { acao: acao.acao },
      update: { rotulo: acao.rotulo, descricao: acao.descricao, nivelRisco: acao.nivelRisco },
      create: acao,
    }).catch(() => {});
  }

  // 5. Garantir matriz completa para super_admin e vincular admins existentes sem role_id
  try {
    const superAdminRole = await prisma.adminRole.findUnique({ where: { slug: "super_admin" } });
    if (superAdminRole) {
      const [telas, acoes] = await Promise.all([
        prisma.adminScreen.findMany({ select: { id: true } }),
        prisma.adminPermission.findMany({ select: { id: true } }),
      ]);

      const existentes = await prisma.adminRolePermission.count({ where: { roleId: superAdminRole.id } });
      if (existentes < telas.length * acoes.length) {
        const dados = [];
        for (const t of telas) {
          for (const a of acoes) {
            dados.push({ roleId: superAdminRole.id, screenId: t.id, permissionId: a.id });
          }
        }
        await prisma.adminRolePermission.createMany({ data: dados, skipDuplicates: true });
      }

      // Vincula usuários admin legados ao Super Admin
      await prisma.usuario.updateMany({
        where: { roleId: null, perfil: { in: ["admin", "super_admin", "SUPER_ADMIN"] } },
        data: { roleId: superAdminRole.id },
      });
    }
  } catch (err: any) {
    console.warn("[AVISO SEED RBAC]", err?.message?.slice(0, 140));
  }
}
