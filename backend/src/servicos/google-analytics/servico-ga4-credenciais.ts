import { bancoDeDados } from "../../infraestrutura/banco-de-dados/conexao";
import { servicoCofreSegredos } from "../seguranca/servico-cofre-segredos";

const PROVEDOR_GA4 = "GOOGLE_ANALYTICS_GA4";

let tabelasGa4Verificadas = false;

export interface CredencialGa4Decifrada {
  contaId: string;
  propriedadeId: string;
  measurementId: string | null;
  projetoCloudId: string;
  clientEmail: string;
  privateKey: string;
  origem: "ENV_BASE64" | "COFRE_AES256_MYSQL";
}

export interface ResumoPublicoIntegracaoGa4 {
  configurado: boolean;
  provedor: string;
  clientEmail: string | null;
  projetoCloudId: string;
  contaId: string;
  propriedadeId: string;
  measurementId: string | null;
  criptografia: string;
  ultimoTesteEm: Date | null;
  ultimoStatusTeste: string | null;
  ultimaMensagemTeste: string | null;
  atualizadoEm: Date | null;
}

export const servicoGa4Credenciais = {
  async garantirTabelasESeedGa4(): Promise<void> {
    if (tabelasGa4Verificadas) return;

    try {
      await bancoDeDados.$executeRawUnsafe(`
        CREATE TABLE IF NOT EXISTS \`integracoes_credenciais\` (
          \`id\` INT NOT NULL AUTO_INCREMENT,
          \`provedor\` VARCHAR(50) NOT NULL,
          \`identificador_publico\` VARCHAR(200) NOT NULL,
          \`projeto_cloud_id\` VARCHAR(120) NULL DEFAULT 'intervia-508115',
          \`conta_id\` VARCHAR(50) NULL DEFAULT '343754491',
          \`propriedade_id\` VARCHAR(50) NULL DEFAULT '475891835',
          \`measurement_id\` VARCHAR(40) NULL,
          \`cifrado_base64\` LONGTEXT NOT NULL,
          \`iv_hex\` VARCHAR(64) NOT NULL,
          \`auth_tag_hex\` VARCHAR(64) NOT NULL,
          \`ativo\` TINYINT(1) NOT NULL DEFAULT 1,
          \`ultimo_teste_em\` DATETIME(3) NULL,
          \`ultimo_status_teste\` VARCHAR(40) NULL,
          \`ultima_mensagem_teste\` TEXT NULL,
          \`usuario_id\` INT NULL,
          \`criado_em\` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
          \`atualizado_em\` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
          PRIMARY KEY (\`id\`),
          UNIQUE KEY \`integracoes_credenciais_provedor_key\` (\`provedor\`),
          KEY \`idx_integracoes_credenciais_ativo\` (\`ativo\`)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
      `);

      await bancoDeDados.$executeRawUnsafe(`
        CREATE TABLE IF NOT EXISTS \`ga4_snapshots_diarios\` (
          \`id\` INT NOT NULL AUTO_INCREMENT,
          \`propriedade_id\` VARCHAR(50) NOT NULL DEFAULT '475891835',
          \`data_referencia\` VARCHAR(10) NOT NULL,
          \`metrica\` VARCHAR(80) NOT NULL,
          \`dimensao\` VARCHAR(80) NOT NULL DEFAULT 'GERAL',
          \`valor_dimensao\` VARCHAR(190) NOT NULL DEFAULT 'TOTAL',
          \`valor_numerico\` DECIMAL(18,4) NOT NULL DEFAULT 0.0000,
          \`criado_em\` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
          \`atualizado_em\` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
          PRIMARY KEY (\`id\`),
          UNIQUE KEY \`uk_ga4_snapshot_dia_met_dim\` (\`propriedade_id\`, \`data_referencia\`, \`metrica\`, \`dimensao\`, \`valor_dimensao\`),
          KEY \`idx_ga4_snapshot_prop_data\` (\`propriedade_id\`, \`data_referencia\`)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
      `);

      // 1. Verifica se existe chave em texto puro legada em configuracoes_site e migra/remove
      const legada = await bancoDeDados.configuracaoSite.findUnique({
        where: { chave: "google_service_account_json" },
      });

      if (legada && legada.valor && legada.valor.trim().startsWith("{")) {
        try {
          const parsed = JSON.parse(legada.valor);
          if (parsed.client_email && parsed.private_key) {
            const cifrado = servicoCofreSegredos.cifrarTexto(legada.valor.trim());
            await bancoDeDados.integracaoCredencial.upsert({
              where: { provedor: PROVEDOR_GA4 },
              update: {
                identificadorPublico: String(parsed.client_email),
                projetoCloudId: String(parsed.project_id || "intervia-508115"),
                contaId: "343754491",
                propriedadeId: "475891835",
                cifradoBase64: cifrado.cifradoBase64,
                ivHex: cifrado.ivHex,
                authTagHex: cifrado.authTagHex,
                ativo: true,
              },
              create: {
                provedor: PROVEDOR_GA4,
                identificadorPublico: String(parsed.client_email),
                projetoCloudId: String(parsed.project_id || "intervia-508115"),
                contaId: "343754491",
                propriedadeId: "475891835",
                cifradoBase64: cifrado.cifradoBase64,
                ivHex: cifrado.ivHex,
                authTagHex: cifrado.authTagHex,
                ativo: true,
              },
            });
          }
        } catch {}

        // Apaga o texto puro legado de configuracoes_site
        await bancoDeDados.configuracaoSite.deleteMany({
          where: { chave: "google_service_account_json" },
        });
      }

      // 2. Credenciais GA4 são configuradas exclusivamente pelo painel /admin/analytics (nenhum seed de projeto anterior).
      tabelasGa4Verificadas = true;
    } catch (erro) {
      console.error("[servicoGa4Credenciais] Aviso ao inicializar tabelas GA4:", erro);
    }
  },

  async obterCredencialDecifrada(): Promise<CredencialGa4Decifrada | null> {
    await this.garantirTabelasESeedGa4();

    // Prioridade 1: Variável de ambiente GA4_CREDENCIAL_JSON_BASE64 (se definida)
    if (process.env.GA4_CREDENCIAL_JSON_BASE64) {
      try {
        const jsonTexto = Buffer.from(process.env.GA4_CREDENCIAL_JSON_BASE64, "base64").toString(
          "utf8"
        );
        const parsed = JSON.parse(jsonTexto);
        if (parsed.client_email && parsed.private_key) {
          return {
            contaId: process.env.GA4_ACCOUNT_ID || "343754491",
            propriedadeId: process.env.GA4_PROPERTY_ID || "475891835",
            measurementId: process.env.NEXT_PUBLIC_GA_ID || null,
            projetoCloudId: String(parsed.project_id || "intervia-508115"),
            clientEmail: String(parsed.client_email),
            privateKey: String(parsed.private_key),
            origem: "ENV_BASE64",
          };
        }
      } catch {}
    }

    // Prioridade 2: Cofre AES-256-GCM no MySQL (integracoes_credenciais)
    try {
      const reg = await bancoDeDados.integracaoCredencial.findUnique({
        where: { provedor: PROVEDOR_GA4 },
      });

      if (!reg || !reg.ativo) return null;

      const jsonDecifrado = servicoCofreSegredos.decifrarParaTexto({
        cifradoBase64: reg.cifradoBase64,
        ivHex: reg.ivHex,
        authTagHex: reg.authTagHex,
      });
      const parsed = JSON.parse(jsonDecifrado);
      if (!parsed.client_email || !parsed.private_key) return null;

      return {
        contaId: reg.contaId || "343754491",
        propriedadeId: reg.propriedadeId || "475891835",
        measurementId: reg.measurementId || null,
        projetoCloudId: reg.projetoCloudId || String(parsed.project_id || "intervia-508115"),
        clientEmail: String(parsed.client_email),
        privateKey: String(parsed.private_key),
        origem: "COFRE_AES256_MYSQL",
      };
    } catch (erro) {
      console.error("[servicoGa4Credenciais] Falha ao ler ou decifrar credencial GA4:", erro);
      return null;
    }
  },

  async obterResumoPublicoIntegracao(): Promise<ResumoPublicoIntegracaoGa4> {
    await this.garantirTabelasESeedGa4();

    const [reg, cfgMeasurement] = await Promise.all([
      bancoDeDados.integracaoCredencial.findUnique({
        where: { provedor: PROVEDOR_GA4 },
      }),
      bancoDeDados.configuracaoSite.findUnique({
        where: { chave: "google_analytics_id" },
      }),
    ]);

    return {
      configurado: Boolean(reg && reg.ativo),
      provedor: PROVEDOR_GA4,
      clientEmail: reg?.identificadorPublico || null,
      projetoCloudId: reg?.projetoCloudId || "intervia-508115",
      contaId: reg?.contaId || "343754491",
      propriedadeId: reg?.propriedadeId || "475891835",
      measurementId: reg?.measurementId || cfgMeasurement?.valor || null,
      criptografia: "AES-256-GCM (Zero-Trust Vault)",
      ultimoTesteEm: reg?.ultimoTesteEm || null,
      ultimoStatusTeste: reg?.ultimoStatusTeste || null,
      ultimaMensagemTeste: reg?.ultimaMensagemTeste || null,
      atualizadoEm: reg?.atualizadoEm || null,
    };
  },

  async salvarCredencialNoCofre(params: {
    serviceAccountJson: string;
    contaId?: string;
    propriedadeId?: string;
    measurementId?: string;
    usuarioId?: number | null;
  }): Promise<ResumoPublicoIntegracaoGa4> {
    await this.garantirTabelasESeedGa4();

    let parsed: any;
    try {
      parsed = JSON.parse(params.serviceAccountJson.trim());
    } catch {
      throw new Error("O conteúdo informado não é um JSON válido.");
    }

    if (
      parsed.type !== "service_account" ||
      !parsed.client_email ||
      !parsed.private_key ||
      !String(parsed.private_key).includes("BEGIN PRIVATE KEY")
    ) {
      throw new Error(
        "JSON inválido: o arquivo deve ser uma chave de Conta de Serviço do Google Cloud contendo type='service_account', client_email e private_key."
      );
    }

    const cifrado = servicoCofreSegredos.cifrarTexto(JSON.stringify(parsed));
    const contaId = (params.contaId || "343754491").replace(/\D/g, "") || "343754491";
    const propriedadeId =
      (params.propriedadeId || "475891835").replace(/\D/g, "") || "475891835";

    await bancoDeDados.integracaoCredencial.upsert({
      where: { provedor: PROVEDOR_GA4 },
      update: {
        identificadorPublico: String(parsed.client_email).trim(),
        projetoCloudId: String(parsed.project_id || "intervia-508115").trim(),
        contaId,
        propriedadeId,
        measurementId: params.measurementId?.trim() || undefined,
        cifradoBase64: cifrado.cifradoBase64,
        ivHex: cifrado.ivHex,
        authTagHex: cifrado.authTagHex,
        ativo: true,
        usuarioId: params.usuarioId || null,
      },
      create: {
        provedor: PROVEDOR_GA4,
        identificadorPublico: String(parsed.client_email).trim(),
        projetoCloudId: String(parsed.project_id || "intervia-508115").trim(),
        contaId,
        propriedadeId,
        measurementId: params.measurementId?.trim() || null,
        cifradoBase64: cifrado.cifradoBase64,
        ivHex: cifrado.ivHex,
        authTagHex: cifrado.authTagHex,
        ativo: true,
        usuarioId: params.usuarioId || null,
      },
    });

    await bancoDeDados.configuracaoSite.upsert({
      where: { chave: "google_analytics_account_id" },
      update: { valor: contaId },
      create: {
        chave: "google_analytics_account_id",
        valor: contaId,
        descricao: "ID da Conta Google Analytics 4",
      },
    });

    await bancoDeDados.configuracaoSite.upsert({
      where: { chave: "google_analytics_property_id" },
      update: { valor: propriedadeId },
      create: {
        chave: "google_analytics_property_id",
        valor: propriedadeId,
        descricao: "ID da Propriedade Google Analytics 4",
      },
    });

    if (params.measurementId && params.measurementId.startsWith("G-")) {
      await bancoDeDados.configuracaoSite.upsert({
        where: { chave: "google_analytics_id" },
        update: { valor: params.measurementId.trim() },
        create: {
          chave: "google_analytics_id",
          valor: params.measurementId.trim(),
          descricao: "Measurement ID (G-XXXX) do Fluxo Web GA4",
        },
      });
    }

    // Remove qualquer vestígio em texto puro
    await bancoDeDados.configuracaoSite.deleteMany({
      where: { chave: "google_service_account_json" },
    });

    return this.obterResumoPublicoIntegracao();
  },

  async atualizarParametrosContaPropriedade(params: {
    contaId: string;
    propriedadeId: string;
    measurementId?: string | null;
  }): Promise<ResumoPublicoIntegracaoGa4> {
    await this.garantirTabelasESeedGa4();

    const contaLimpa = params.contaId.replace(/\D/g, "") || "343754491";
    const propLimpa = params.propriedadeId.replace(/\D/g, "") || "475891835";

    await bancoDeDados.integracaoCredencial.updateMany({
      where: { provedor: PROVEDOR_GA4 },
      data: {
        contaId: contaLimpa,
        propriedadeId: propLimpa,
        ...(params.measurementId !== undefined ? { measurementId: params.measurementId } : {}),
      },
    });

    await bancoDeDados.configuracaoSite.upsert({
      where: { chave: "google_analytics_account_id" },
      update: { valor: contaLimpa },
      create: {
        chave: "google_analytics_account_id",
        valor: contaLimpa,
        descricao: "ID da Conta Google Analytics 4",
      },
    });

    await bancoDeDados.configuracaoSite.upsert({
      where: { chave: "google_analytics_property_id" },
      update: { valor: propLimpa },
      create: {
        chave: "google_analytics_property_id",
        valor: propLimpa,
        descricao: "ID da Propriedade Google Analytics 4",
      },
    });

    if (params.measurementId && params.measurementId.startsWith("G-")) {
      await bancoDeDados.configuracaoSite.upsert({
        where: { chave: "google_analytics_id" },
        update: { valor: params.measurementId.trim() },
        create: {
          chave: "google_analytics_id",
          valor: params.measurementId.trim(),
          descricao: "Measurement ID (G-XXXX) do Fluxo Web GA4",
        },
      });
    }

    return this.obterResumoPublicoIntegracao();
  },

  async registrarResultadoTeste(status: string, mensagem: string): Promise<void> {
    try {
      await bancoDeDados.integracaoCredencial.updateMany({
        where: { provedor: PROVEDOR_GA4 },
        data: {
          ultimoTesteEm: new Date(),
          ultimoStatusTeste: status,
          ultimaMensagemTeste: mensagem,
        },
      });
    } catch {}
  },
};

