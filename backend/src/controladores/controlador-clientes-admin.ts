import { Request, Response } from "express";
import { bancoDeDados } from "../infraestrutura/banco-de-dados/conexao";
import { servicoAuditoria } from "../servicos/servico-auditoria";
import { servicoConsultaGovernamental } from "../servicos/clientes/servico-consulta-governamental";
import { validacaoClienteAdmin } from "../validacoes/validacoes";

let tabelasClientesVerificadas = false;

/**
 * Autoprovisionamento seguro e retrocompatível das tabelas no MySQL/MariaDB
 */
async function garantirTabelasClientes(): Promise<void> {
  if (tabelasClientesVerificadas) return;

  try {
    await bancoDeDados.$executeRawUnsafe(`
      CREATE TABLE IF NOT EXISTS \`clientes\` (
        \`id\` INT NOT NULL AUTO_INCREMENT,
        \`tipo_pessoa\` VARCHAR(15) NOT NULL DEFAULT 'PJ',
        \`documento\` VARCHAR(30) NOT NULL,
        \`documento_formatado\` VARCHAR(35) NULL,
        \`razao_social\` VARCHAR(200) NOT NULL,
        \`nome_fantasia\` VARCHAR(150) NULL,
        \`situacao_cadastral\` VARCHAR(30) NOT NULL DEFAULT 'NAO_CONSULTADO',
        \`motivo_situacao_cadastral\` VARCHAR(255) NULL,
        \`data_situacao_cadastral\` DATE NULL,
        \`data_abertura\` DATE NULL,
        \`porte\` VARCHAR(30) NULL,
        \`natureza_juridica_codigo\` VARCHAR(10) NULL,
        \`natureza_juridica_descricao\` VARCHAR(200) NULL,
        \`cnae_principal_codigo\` VARCHAR(10) NULL,
        \`cnae_principal_descricao\` VARCHAR(255) NULL,
        \`cnaes_secundarios_json\` LONGTEXT NULL,
        \`optante_simples_nacional\` TINYINT(1) NULL,
        \`data_opcao_simples\` DATE NULL,
        \`optante_mei\` TINYINT(1) NULL,
        \`inscricao_municipal\` VARCHAR(30) NULL,
        \`indicador_im\` VARCHAR(20) NOT NULL DEFAULT 'CONTRIBUINTE',
        \`inscricao_estadual\` VARCHAR(30) NULL,
        \`indicador_ie\` VARCHAR(20) NOT NULL DEFAULT 'NAO_CONTRIBUINTE',
        \`email\` VARCHAR(180) NULL,
        \`email_fiscal\` VARCHAR(180) NULL,
        \`telefone\` VARCHAR(30) NULL,
        \`celular_whatsapp\` VARCHAR(30) NULL,
        \`contato_responsavel\` VARCHAR(120) NULL,
        \`cep\` VARCHAR(8) NULL,
        \`logradouro\` VARCHAR(200) NULL,
        \`numero\` VARCHAR(30) NULL,
        \`complemento\` VARCHAR(100) NULL,
        \`bairro\` VARCHAR(100) NULL,
        \`codigo_municipio_ibge\` VARCHAR(7) NULL,
        \`nome_municipio\` VARCHAR(120) NULL,
        \`uf\` VARCHAR(2) NULL,
        \`codigo_pais_bacen\` VARCHAR(4) NOT NULL DEFAULT '1058',
        \`nome_pais\` VARCHAR(100) NOT NULL DEFAULT 'Brasil',
        \`codigo_pais_iso2\` VARCHAR(2) NOT NULL DEFAULT 'BR',
        \`cidade_exterior\` VARCHAR(120) NULL,
        \`estado_provincia_exterior\` VARCHAR(100) NULL,
        \`codigo_postal_exterior\` VARCHAR(30) NULL,
        \`nif_exterior\` VARCHAR(40) NULL,
        \`substituto_tributario\` TINYINT(1) NOT NULL DEFAULT 0,
        \`exige_retencao_iss\` TINYINT(1) NOT NULL DEFAULT 0,
        \`aliquota_iss_retido\` DECIMAL(5,2) NULL,
        \`exige_retencao_irrf\` TINYINT(1) NOT NULL DEFAULT 0,
        \`aliquota_irrf\` DECIMAL(5,2) NULL DEFAULT 1.50,
        \`exige_retencao_csrf\` TINYINT(1) NOT NULL DEFAULT 0,
        \`aliquota_csrf\` DECIMAL(5,2) NULL DEFAULT 4.65,
        \`exige_retencao_inss\` TINYINT(1) NOT NULL DEFAULT 0,
        \`aliquota_inss\` DECIMAL(5,2) NULL DEFAULT 11.00,
        \`status_fiscal_completo\` TINYINT(1) NOT NULL DEFAULT 0,
        \`ativo\` TINYINT(1) NOT NULL DEFAULT 1,
        \`observacoes\` TEXT NULL,
        \`ultima_consulta_receita_em\` DATETIME(3) NULL,
        \`criado_por_usuario_id\` INT NULL,
        \`criado_em\` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
        \`atualizado_em\` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
        PRIMARY KEY (\`id\`),
        UNIQUE KEY \`idx_clientes_documento\` (\`documento\`),
        INDEX \`idx_clientes_filtro_status\` (\`tipo_pessoa\`, \`ativo\`, \`status_fiscal_completo\`),
        INDEX \`idx_clientes_busca_nome\` (\`razao_social\`, \`nome_fantasia\`),
        INDEX \`idx_clientes_ibge_uf\` (\`codigo_municipio_ibge\`, \`uf\`),
        INDEX \`idx_clientes_atualizado_em\` (\`atualizado_em\`)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    `);

    await bancoDeDados.$executeRawUnsafe(`
      CREATE TABLE IF NOT EXISTS \`clientes_cache_consultas_governamentais\` (
        \`id\` INT NOT NULL AUTO_INCREMENT,
        \`tipo_consulta\` VARCHAR(20) NOT NULL,
        \`chave_busca\` VARCHAR(40) NOT NULL,
        \`provedor_origem\` VARCHAR(50) NOT NULL,
        \`dados_json\` LONGTEXT NOT NULL,
        \`valido_ate\` DATETIME(3) NOT NULL,
        \`contador_acessos\` INT NOT NULL DEFAULT 1,
        \`criado_em\` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
        \`atualizado_em\` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
        PRIMARY KEY (\`id\`),
        UNIQUE KEY \`idx_cache_chave_busca\` (\`chave_busca\`),
        INDEX \`idx_cache_tipo_validade\` (\`tipo_consulta\`, \`valido_ate\`)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    `);

    // Sincronização automática silenciosa a partir de nfse_tomadores se clientes estiver vazio
    const totalClientes = await bancoDeDados.cliente.count().catch(() => 0);
    if (totalClientes === 0) {
      await bancoDeDados.$executeRawUnsafe(`
        INSERT IGNORE INTO \`clientes\` (
          \`tipo_pessoa\`, \`documento\`, \`documento_formatado\`, \`razao_social\`, \`nome_fantasia\`,
          \`inscricao_municipal\`, \`inscricao_estadual\`, \`email\`, \`email_fiscal\`, \`telefone\`,
          \`celular_whatsapp\`, \`cep\`, \`logradouro\`, \`numero\`, \`complemento\`, \`bairro\`,
          \`codigo_municipio_ibge\`, \`nome_municipio\`, \`uf\`, \`codigo_pais_bacen\`,
          \`optante_simples_nacional\`, \`ativo\`, \`status_fiscal_completo\`, \`criado_em\`, \`atualizado_em\`
        )
        SELECT
          CASE 
            WHEN \`tipo_documento\` = 'CPF' THEN 'PF'
            WHEN \`tipo_documento\` = 'ESTRANGEIRO' THEN 'ESTRANGEIRO'
            ELSE 'PJ'
          END,
          \`documento\`, \`documento\`, \`nome_razao_social\`, \`nome_fantasia\`,
          \`inscricao_municipal\`, \`inscricao_estadual\`, \`email\`, \`email\`, \`telefone\`,
          \`telefone\`, \`cep\`, \`logradouro\`, \`numero\`, \`complemento\`, \`bairro\`,
          \`codigo_municipio_ibge\`, \`nome_municipio\`, \`uf\`, COALESCE(\`codigo_pais_bacen\`, '1058'),
          \`optante_simples_nacional\`, \`ativo\`,
          CASE 
            WHEN \`codigo_municipio_ibge\` IS NOT NULL AND CHAR_LENGTH(\`codigo_municipio_ibge\`) = 7 THEN 1 
            ELSE 0 
          END,
          \`criado_em\`, \`atualizado_em\`
        FROM \`nfse_tomadores\`;
      `).catch(() => {});
    }

    tabelasClientesVerificadas = true;
  } catch (err: any) {
    // Se o banco ainda não iniciou, tenta na próxima requisição
  }
}

function calcularStatusFiscal(dados: {
  tipoPessoa: string;
  documento: string;
  razaoSocial: string;
  codigoMunicipioIbge?: string | null;
  cep?: string | null;
  codigoPaisBacen?: string | null;
}): boolean {
  if (!dados.documento || !dados.razaoSocial || dados.razaoSocial.trim().length < 3) {
    return false;
  }

  if (dados.tipoPessoa === "ESTRANGEIRO") {
    return Boolean(dados.codigoPaisBacen && dados.codigoPaisBacen !== "1058");
  }

  // No Brasil (PJ e PF), DPS Nacional exige código IBGE de 7 dígitos e CEP
  const temIbgeValido = Boolean(dados.codigoMunicipioIbge && dados.codigoMunicipioIbge.length === 7);
  const temCep = Boolean(dados.cep && dados.cep.replace(/\D/g, "").length === 8);
  return temIbgeValido && temCep;
}

export const controladorClientesAdmin = {
  /**
   * Listagem de clientes com filtros, busca e KPIs
   */
  async listar(req: Request, res: Response) {
    await garantirTabelasClientes();

    const pagina = Math.max(1, parseInt(String(req.query.pagina || "1"), 10));
    const limite = Math.min(100, Math.max(1, parseInt(String(req.query.limite || "20"), 10)));
    const busca = String(req.query.busca || "").trim();
    const tipoPessoa = String(req.query.tipoPessoa || "").trim();
    const statusFiscal = String(req.query.statusFiscal || "").trim();
    const simples = String(req.query.simples || "").trim();

    const skip = (pagina - 1) * limite;

    const where: any = {};

    if (busca) {
      const docLimpo = busca.replace(/[^0-9A-Z]/gi, "");
      where.OR = [
        { razaoSocial: { contains: busca } },
        { nomeFantasia: { contains: busca } },
        { documento: { contains: docLimpo || busca } },
        { email: { contains: busca } },
        { emailFiscal: { contains: busca } },
        { nomeMunicipio: { contains: busca } },
      ];
    }

    if (["PJ", "PF", "ESTRANGEIRO"].includes(tipoPessoa)) {
      where.tipoPessoa = tipoPessoa;
    }

    if (statusFiscal === "APTO") {
      where.statusFiscalCompleto = true;
    } else if (statusFiscal === "PENDENTE") {
      where.statusFiscalCompleto = false;
    }

    if (simples === "SIM") {
      where.optanteSimplesNacional = true;
    } else if (simples === "NAO") {
      where.optanteSimplesNacional = false;
    }

    const [total, clientes, kpisTotal, kpisPJ, kpisPF, kpisEstrangeiro, kpisAptos] = await Promise.all([
      bancoDeDados.cliente.count({ where }),
      bancoDeDados.cliente.findMany({
        where,
        orderBy: { atualizadoEm: "desc" },
        skip,
        take: limite,
      }),
      bancoDeDados.cliente.count(),
      bancoDeDados.cliente.count({ where: { tipoPessoa: "PJ" } }),
      bancoDeDados.cliente.count({ where: { tipoPessoa: "PF" } }),
      bancoDeDados.cliente.count({ where: { tipoPessoa: "ESTRANGEIRO" } }),
      bancoDeDados.cliente.count({ where: { statusFiscalCompleto: true } }),
    ]);

    return res.json({
      sucesso: true,
      dados: {
        itens: clientes,
        paginacao: {
          pagina,
          limite,
          total,
          totalPaginas: Math.ceil(total / limite),
        },
        kpis: {
          total: kpisTotal,
          pj: kpisPJ,
          pf: kpisPF,
          estrangeiro: kpisEstrangeiro,
          aptosNfse: kpisAptos,
          pendentesNfse: kpisTotal - kpisAptos,
        },
      },
    });
  },

  /**
   * Busca cliente por ID com histórico recente de DPS/NFS-e
   */
  async buscarPorId(req: Request, res: Response) {
    await garantirTabelasClientes();
    const id = parseInt(String(req.params.id || ""), 10);
    if (isNaN(id)) {
      return res.status(400).json({ sucesso: false, erro: { mensagem: "ID de cliente inválido." } });
    }

    const cliente = await bancoDeDados.cliente.findUnique({
      where: { id },
    });

    if (!cliente) {
      return res.status(404).json({ sucesso: false, erro: { mensagem: "Cliente não encontrado." } });
    }

    // Busca notas fiscais vinculadas ao documento do cliente
    const ultimasEmissoes = await bancoDeDados.nfseEmissaoDps.findMany({
      where: { tomadorDocumento: cliente.documento },
      orderBy: { criadoEm: "desc" },
      take: 5,
      select: {
        id: true,
        numeroDps: true,
        numeroNfse: true,
        status: true,
        valorServicoBruto: true,
        valorLiquidoNfse: true,
        dataCompetencia: true,
        chaveAcessoNfse: true,
        criadoEm: true,
      },
    });

    return res.json({
      sucesso: true,
      dados: {
        ...cliente,
        ultimasEmissoes,
      },
    });
  },

  /**
   * Criação de novo cliente
   */
  async criar(req: Request, res: Response) {
    await garantirTabelasClientes();
    const validacao = validacaoClienteAdmin.safeParse(req.body);
    if (!validacao.success) {
      return res.status(400).json({
        sucesso: false,
        erro: {
          mensagem: "Dados inválidos para o cadastro de cliente.",
          detalhes: validacao.error.flatten(),
        },
      });
    }

    const dados = validacao.data;
    const docLimpo = String(dados.documento).toUpperCase().replace(/[^0-9A-Z]/g, "");

    // Unicidade de documento
    const jaExiste = await bancoDeDados.cliente.findUnique({
      where: { documento: docLimpo },
    });

    if (jaExiste) {
      return res.status(409).json({
        sucesso: false,
        erro: { mensagem: `Já existe um cliente cadastrado com o documento ${dados.documento}.` },
      });
    }

    const docFormatado = servicoConsultaGovernamental.formatarDocumento(docLimpo);
    const cepLimpo = dados.cep ? String(dados.cep).replace(/\D/g, "") : null;
    const telLimpo = dados.telefone ? String(dados.telefone).replace(/\D/g, "") : null;
    const celLimpo = dados.celularWhatsapp ? String(dados.celularWhatsapp).replace(/\D/g, "") : null;

    const aptoNfse = calcularStatusFiscal({
      tipoPessoa: dados.tipoPessoa,
      documento: docLimpo,
      razaoSocial: dados.razaoSocial,
      codigoMunicipioIbge: dados.codigoMunicipioIbge,
      cep: cepLimpo,
      codigoPaisBacen: dados.codigoPaisBacen,
    });

    const clienteCriado = await bancoDeDados.cliente.create({
      data: {
        tipoPessoa: dados.tipoPessoa,
        documento: docLimpo,
        documentoFormatado: docFormatado,
        razaoSocial: dados.razaoSocial,
        nomeFantasia: dados.nomeFantasia,
        email: dados.email || null,
        emailFiscal: dados.emailFiscal || dados.email || null,
        telefone: telLimpo,
        celularWhatsapp: celLimpo,
        contatoResponsavel: dados.contatoResponsavel,
        cep: cepLimpo,
        logradouro: dados.logradouro,
        numero: dados.numero,
        complemento: dados.complemento,
        bairro: dados.bairro,
        codigoMunicipioIbge: dados.codigoMunicipioIbge || null,
        nomeMunicipio: dados.nomeMunicipio,
        uf: dados.uf,
        optanteSimplesNacional: dados.optanteSimplesNacional,
        optanteMei: dados.optanteMei,
        inscricaoMunicipal: dados.inscricaoMunicipal,
        indicadorIm: dados.indicadorIm,
        inscricaoEstadual: dados.inscricaoEstadual,
        indicadorIe: dados.indicadorIe,
        substitutoTributario: dados.substitutoTributario,
        exigeRetencaoIss: dados.exigeRetencaoIss,
        aliquotaIssRetido: dados.aliquotaIssRetido,
        exigeRetencaoIrrf: dados.exigeRetencaoIrrf,
        aliquotaIrrf: dados.aliquotaIrrf,
        exigeRetencaoCsrf: dados.exigeRetencaoCsrf,
        aliquotaCsrf: dados.aliquotaCsrf,
        exigeRetencaoInss: dados.exigeRetencaoInss,
        aliquotaInss: dados.aliquotaInss,
        codigoPaisBacen: dados.codigoPaisBacen || "1058",
        nomePais: dados.nomePais || "Brasil",
        codigoPaisIso2: dados.codigoPaisIso2 || "BR",
        nifExterior: dados.nifExterior,
        cidadeExterior: dados.cidadeExterior,
        estadoProvinciaExterior: dados.estadoProvinciaExterior,
        codigoPostalExterior: dados.codigoPostalExterior,
        cnaePrincipalCodigo: dados.cnaePrincipalCodigo,
        cnaePrincipalDescricao: dados.cnaePrincipalDescricao,
        cnaesSecundariosJson: dados.cnaesSecundariosJson,
        observacoes: dados.observacoes,
        ativo: dados.ativo,
        statusFiscalCompleto: aptoNfse,
        criadoPorUsuarioId: (req as any).usuario?.id || null,
      },
    });

    // Também sincroniza/atualiza na tabela nfse_tomadores para manter compatibilidade com módulos anteriores
    await bancoDeDados.nfseTomador
      .upsert({
        where: { documento: docLimpo },
        update: {
          tipoDocumento: dados.tipoPessoa === "PF" ? "CPF" : dados.tipoPessoa,
          nomeRazaoSocial: dados.razaoSocial,
          nomeFantasia: dados.nomeFantasia,
          inscricaoMunicipal: dados.inscricaoMunicipal,
          inscricaoEstadual: dados.inscricaoEstadual,
          email: dados.emailFiscal || dados.email,
          telefone: celLimpo || telLimpo,
          cep: cepLimpo,
          logradouro: dados.logradouro,
          numero: dados.numero,
          complemento: dados.complemento,
          bairro: dados.bairro,
          codigoMunicipioIbge: dados.codigoMunicipioIbge,
          nomeMunicipio: dados.nomeMunicipio,
          uf: dados.uf,
          codigoPaisBacen: dados.codigoPaisBacen || "1058",
          optanteSimplesNacional: dados.optanteSimplesNacional,
          ativo: dados.ativo,
        },
        create: {
          tipoDocumento: dados.tipoPessoa === "PF" ? "CPF" : dados.tipoPessoa,
          documento: docLimpo,
          nomeRazaoSocial: dados.razaoSocial,
          nomeFantasia: dados.nomeFantasia,
          inscricaoMunicipal: dados.inscricaoMunicipal,
          inscricaoEstadual: dados.inscricaoEstadual,
          email: dados.emailFiscal || dados.email,
          telefone: celLimpo || telLimpo,
          cep: cepLimpo,
          logradouro: dados.logradouro,
          numero: dados.numero,
          complemento: dados.complemento,
          bairro: dados.bairro,
          codigoMunicipioIbge: dados.codigoMunicipioIbge,
          nomeMunicipio: dados.nomeMunicipio,
          uf: dados.uf,
          codigoPaisBacen: dados.codigoPaisBacen || "1058",
          optanteSimplesNacional: dados.optanteSimplesNacional,
          ativo: dados.ativo,
        },
      })
      .catch(() => {});

    await servicoAuditoria.registrar({
      usuarioId: (req as any).usuario?.id,
      acao: "CRIAR",
      modulo: "CLIENTES",
      descricao: `Cadastro do cliente ${dados.razaoSocial} (${docFormatado})`,
      detalhes: { documento: docLimpo, razaoSocial: dados.razaoSocial, tipoPessoa: dados.tipoPessoa },
      ip: req.ip,
      userAgent: String(req.headers["user-agent"] || ""),
    });

    return res.status(201).json({
      sucesso: true,
      mensagem: "Cliente cadastrado com sucesso!",
      dados: clienteCriado,
    });
  },

  /**
   * Atualização de cliente
   */
  async atualizar(req: Request, res: Response) {
    await garantirTabelasClientes();
    const id = parseInt(String(req.params.id || ""), 10);
    if (isNaN(id)) {
      return res.status(400).json({ sucesso: false, erro: { mensagem: "ID de cliente inválido." } });
    }

    const clienteExistente = await bancoDeDados.cliente.findUnique({ where: { id } });
    if (!clienteExistente) {
      return res.status(404).json({ sucesso: false, erro: { mensagem: "Cliente não encontrado." } });
    }

    const validacao = validacaoClienteAdmin.safeParse(req.body);
    if (!validacao.success) {
      return res.status(400).json({
        sucesso: false,
        erro: {
          mensagem: "Dados inválidos para atualização do cliente.",
          detalhes: validacao.error.flatten(),
        },
      });
    }

    const dados = validacao.data;
    const docLimpo = String(dados.documento).toUpperCase().replace(/[^0-9A-Z]/g, "");

    // Verifica se documento pertence a outro cliente
    if (docLimpo !== clienteExistente.documento) {
      const duplicado = await bancoDeDados.cliente.findUnique({ where: { documento: docLimpo } });
      if (duplicado && duplicado.id !== id) {
        return res.status(409).json({
          sucesso: false,
          erro: { mensagem: `Outro cliente já utiliza o documento ${dados.documento}.` },
        });
      }
    }

    const docFormatado = servicoConsultaGovernamental.formatarDocumento(docLimpo);
    const cepLimpo = dados.cep ? String(dados.cep).replace(/\D/g, "") : null;
    const telLimpo = dados.telefone ? String(dados.telefone).replace(/\D/g, "") : null;
    const celLimpo = dados.celularWhatsapp ? String(dados.celularWhatsapp).replace(/\D/g, "") : null;

    const aptoNfse = calcularStatusFiscal({
      tipoPessoa: dados.tipoPessoa,
      documento: docLimpo,
      razaoSocial: dados.razaoSocial,
      codigoMunicipioIbge: dados.codigoMunicipioIbge,
      cep: cepLimpo,
      codigoPaisBacen: dados.codigoPaisBacen,
    });

    const clienteAtualizado = await bancoDeDados.cliente.update({
      where: { id },
      data: {
        tipoPessoa: dados.tipoPessoa,
        documento: docLimpo,
        documentoFormatado: docFormatado,
        razaoSocial: dados.razaoSocial,
        nomeFantasia: dados.nomeFantasia,
        email: dados.email || null,
        emailFiscal: dados.emailFiscal || dados.email || null,
        telefone: telLimpo,
        celularWhatsapp: celLimpo,
        contatoResponsavel: dados.contatoResponsavel,
        cep: cepLimpo,
        logradouro: dados.logradouro,
        numero: dados.numero,
        complemento: dados.complemento,
        bairro: dados.bairro,
        codigoMunicipioIbge: dados.codigoMunicipioIbge || null,
        nomeMunicipio: dados.nomeMunicipio,
        uf: dados.uf,
        optanteSimplesNacional: dados.optanteSimplesNacional,
        optanteMei: dados.optanteMei,
        inscricaoMunicipal: dados.inscricaoMunicipal,
        indicadorIm: dados.indicadorIm,
        inscricaoEstadual: dados.inscricaoEstadual,
        indicadorIe: dados.indicadorIe,
        substitutoTributario: dados.substitutoTributario,
        exigeRetencaoIss: dados.exigeRetencaoIss,
        aliquotaIssRetido: dados.aliquotaIssRetido,
        exigeRetencaoIrrf: dados.exigeRetencaoIrrf,
        aliquotaIrrf: dados.aliquotaIrrf,
        exigeRetencaoCsrf: dados.exigeRetencaoCsrf,
        aliquotaCsrf: dados.aliquotaCsrf,
        exigeRetencaoInss: dados.exigeRetencaoInss,
        aliquotaInss: dados.aliquotaInss,
        codigoPaisBacen: dados.codigoPaisBacen || "1058",
        nomePais: dados.nomePais || "Brasil",
        codigoPaisIso2: dados.codigoPaisIso2 || "BR",
        nifExterior: dados.nifExterior,
        cidadeExterior: dados.cidadeExterior,
        estadoProvinciaExterior: dados.estadoProvinciaExterior,
        codigoPostalExterior: dados.codigoPostalExterior,
        cnaePrincipalCodigo: dados.cnaePrincipalCodigo,
        cnaePrincipalDescricao: dados.cnaePrincipalDescricao,
        cnaesSecundariosJson: dados.cnaesSecundariosJson,
        observacoes: dados.observacoes,
        ativo: dados.ativo,
        statusFiscalCompleto: aptoNfse,
      },
    });

    // Sincroniza nfse_tomadores
    await bancoDeDados.nfseTomador
      .upsert({
        where: { documento: docLimpo },
        update: {
          tipoDocumento: dados.tipoPessoa === "PF" ? "CPF" : dados.tipoPessoa,
          nomeRazaoSocial: dados.razaoSocial,
          nomeFantasia: dados.nomeFantasia,
          inscricaoMunicipal: dados.inscricaoMunicipal,
          inscricaoEstadual: dados.inscricaoEstadual,
          email: dados.emailFiscal || dados.email,
          telefone: celLimpo || telLimpo,
          cep: cepLimpo,
          logradouro: dados.logradouro,
          numero: dados.numero,
          complemento: dados.complemento,
          bairro: dados.bairro,
          codigoMunicipioIbge: dados.codigoMunicipioIbge,
          nomeMunicipio: dados.nomeMunicipio,
          uf: dados.uf,
          codigoPaisBacen: dados.codigoPaisBacen || "1058",
          optanteSimplesNacional: dados.optanteSimplesNacional,
          ativo: dados.ativo,
        },
        create: {
          tipoDocumento: dados.tipoPessoa === "PF" ? "CPF" : dados.tipoPessoa,
          documento: docLimpo,
          nomeRazaoSocial: dados.razaoSocial,
          nomeFantasia: dados.nomeFantasia,
          inscricaoMunicipal: dados.inscricaoMunicipal,
          inscricaoEstadual: dados.inscricaoEstadual,
          email: dados.emailFiscal || dados.email,
          telefone: celLimpo || telLimpo,
          cep: cepLimpo,
          logradouro: dados.logradouro,
          numero: dados.numero,
          complemento: dados.complemento,
          bairro: dados.bairro,
          codigoMunicipioIbge: dados.codigoMunicipioIbge,
          nomeMunicipio: dados.nomeMunicipio,
          uf: dados.uf,
          codigoPaisBacen: dados.codigoPaisBacen || "1058",
          optanteSimplesNacional: dados.optanteSimplesNacional,
          ativo: dados.ativo,
        },
      })
      .catch(() => {});

    await servicoAuditoria.registrar({
      usuarioId: (req as any).usuario?.id,
      acao: "ATUALIZAR",
      modulo: "CLIENTES",
      descricao: `Atualização cadastral do cliente ${dados.razaoSocial} (${docFormatado})`,
      detalhes: { documento: docLimpo, razaoSocial: dados.razaoSocial },
      ip: req.ip,
      userAgent: String(req.headers["user-agent"] || ""),
    });

    return res.json({
      sucesso: true,
      mensagem: "Cliente atualizado com sucesso!",
      dados: clienteAtualizado,
    });
  },

  /**
   * Exclusão segura (soft delete se tiver notas, física se sem notas)
   */
  async excluir(req: Request, res: Response) {
    await garantirTabelasClientes();
    const id = parseInt(String(req.params.id || ""), 10);
    if (isNaN(id)) {
      return res.status(400).json({ sucesso: false, erro: { mensagem: "ID de cliente inválido." } });
    }

    const cliente = await bancoDeDados.cliente.findUnique({ where: { id } });
    if (!cliente) {
      return res.status(404).json({ sucesso: false, erro: { mensagem: "Cliente não encontrado." } });
    }

    const notasVinculadas = await bancoDeDados.nfseEmissaoDps.count({
      where: { tomadorDocumento: cliente.documento },
    });

    if (notasVinculadas > 0) {
      // Soft-delete para preservar histórico fiscal
      await bancoDeDados.cliente.update({
        where: { id },
        data: { ativo: false },
      });

      return res.json({
        sucesso: true,
        mensagem: `Cliente desativado com sucesso. Como possui ${notasVinculadas} nota(s) fiscal(is) emitida(s), o histórico foi preservado para auditoria.`,
      });
    }

    // Exclusão física se nunca emitiu nota
    await bancoDeDados.cliente.delete({ where: { id } });

    await servicoAuditoria.registrar({
      usuarioId: (req as any).usuario?.id,
      acao: "EXCLUIR",
      modulo: "CLIENTES",
      descricao: `Exclusão do cliente ${cliente.razaoSocial} (${cliente.documento})`,
      detalhes: { documento: cliente.documento, razaoSocial: cliente.razaoSocial },
      ip: req.ip,
      userAgent: String(req.headers["user-agent"] || ""),
    });

    return res.json({
      sucesso: true,
      mensagem: "Cliente excluído permanentemente com sucesso.",
    });
  },

  /**
   * Consulta pública de CNPJ em tempo real com fallback e cache
   */
  async consultarCnpj(req: Request, res: Response) {
    await garantirTabelasClientes();
    const cnpj = String(req.body.cnpj || req.params.cnpj || req.query.cnpj || "").trim();
    const forcar = Boolean(req.body.forcarAtualizacao);

    if (!cnpj) {
      return res.status(400).json({ sucesso: false, erro: { mensagem: "CNPJ não informado." } });
    }

    try {
      const dados = await servicoConsultaGovernamental.consultarCnpjComFallback(cnpj, forcar);
      return res.json({
        sucesso: true,
        dados,
      });
    } catch (err: any) {
      return res.status(422).json({
        sucesso: false,
        erro: { mensagem: err.message || "Não foi possível consultar os dados do CNPJ." },
      });
    }
  },

  /**
   * Consulta pública de CEP em tempo real com código IBGE
   */
  async consultarCep(req: Request, res: Response) {
    await garantirTabelasClientes();
    const cep = String(req.body.cep || req.params.cep || req.query.cep || "").trim();
    const forcar = Boolean(req.body.forcarAtualizacao);

    if (!cep) {
      return res.status(400).json({ sucesso: false, erro: { mensagem: "CEP não informado." } });
    }

    try {
      const dados = await servicoConsultaGovernamental.consultarCepComFallback(cep, forcar);
      return res.json({
        sucesso: true,
        dados,
      });
    } catch (err: any) {
      return res.status(422).json({
        sucesso: false,
        erro: { mensagem: err.message || "Não foi possível consultar os dados do CEP." },
      });
    }
  },

  /**
   * Força sincronização de dados do cliente diretamente com a Receita Federal
   */
  async sincronizarComReceita(req: Request, res: Response) {
    await garantirTabelasClientes();
    const id = parseInt(String(req.params.id || ""), 10);
    if (isNaN(id)) {
      return res.status(400).json({ sucesso: false, erro: { mensagem: "ID de cliente inválido." } });
    }

    const cliente = await bancoDeDados.cliente.findUnique({ where: { id } });
    if (!cliente) {
      return res.status(404).json({ sucesso: false, erro: { mensagem: "Cliente não encontrado." } });
    }

    if (cliente.tipoPessoa !== "PJ") {
      return res.status(400).json({
        sucesso: false,
        erro: { mensagem: "Apenas pessoas jurídicas (CNPJ) podem ser sincronizadas via Receita Federal." },
      });
    }

    try {
      const dadosNovos = await servicoConsultaGovernamental.consultarCnpjComFallback(cliente.documento, true);

      const clienteAtualizado = await bancoDeDados.cliente.update({
        where: { id },
        data: {
          razaoSocial: dadosNovos.razaoSocial || cliente.razaoSocial,
          nomeFantasia: dadosNovos.nomeFantasia || cliente.nomeFantasia,
          situacaoCadastral: dadosNovos.situacaoCadastral,
          motivoSituacaoCadastral: dadosNovos.motivoSituacaoCadastral,
          porte: dadosNovos.porte,
          naturezaJuridicaCodigo: dadosNovos.naturezaJuridicaCodigo,
          naturezaJuridicaDescricao: dadosNovos.naturezaJuridicaDescricao,
          cnaePrincipalCodigo: dadosNovos.cnaePrincipalCodigo,
          cnaePrincipalDescricao: dadosNovos.cnaePrincipalDescricao,
          cnaesSecundariosJson: dadosNovos.cnaesSecundarios ? JSON.stringify(dadosNovos.cnaesSecundarios) : cliente.cnaesSecundariosJson,
          optanteSimplesNacional: dadosNovos.optanteSimplesNacional,
          optanteMei: dadosNovos.optanteMei,
          cep: dadosNovos.cep || cliente.cep,
          logradouro: dadosNovos.logradouro || cliente.logradouro,
          numero: dadosNovos.numero || cliente.numero,
          complemento: dadosNovos.complemento || cliente.complemento,
          bairro: dadosNovos.bairro || cliente.bairro,
          codigoMunicipioIbge: dadosNovos.codigoMunicipioIbge || cliente.codigoMunicipioIbge,
          nomeMunicipio: dadosNovos.nomeMunicipio || cliente.nomeMunicipio,
          uf: dadosNovos.uf || cliente.uf,
          ultimaConsultaReceitaEm: new Date(),
        },
      });

      return res.json({
        sucesso: true,
        mensagem: `Dados atualizados com sucesso via ${dadosNovos.origemProvedor}! Situação: ${dadosNovos.situacaoCadastral}`,
        dados: clienteAtualizado,
      });
    } catch (err: any) {
      return res.status(422).json({
        sucesso: false,
        erro: { mensagem: err.message || "Erro ao sincronizar com a Receita Federal." },
      });
    }
  },

  /**
   * Exporta objeto estruturado pronto para DPS/NFS-e
   */
  async obterPayloadDps(req: Request, res: Response) {
    await garantirTabelasClientes();
    const id = parseInt(String(req.params.id || ""), 10);
    const cliente = await bancoDeDados.cliente.findUnique({ where: { id } });

    if (!cliente) {
      return res.status(404).json({ sucesso: false, erro: { mensagem: "Cliente não encontrado." } });
    }

    return res.json({
      sucesso: true,
      dados: {
        tomadorId: cliente.id,
        tipoDocumento: cliente.tipoPessoa === "PF" ? "CPF" : cliente.tipoPessoa,
        documento: cliente.documento,
        documentoFormatado: cliente.documentoFormatado,
        razaoSocial: cliente.razaoSocial,
        nomeFantasia: cliente.nomeFantasia,
        email: cliente.emailFiscal || cliente.email,
        telefone: cliente.celularWhatsapp || cliente.telefone,
        cep: cliente.cep,
        logradouro: cliente.logradouro,
        numero: cliente.numero,
        complemento: cliente.complemento,
        bairro: cliente.bairro,
        codigoMunicipioIbge: cliente.codigoMunicipioIbge,
        nomeMunicipio: cliente.nomeMunicipio,
        uf: cliente.uf,
        codigoPaisBacen: cliente.codigoPaisBacen,
        nomePais: cliente.nomePais,
        nifExterior: cliente.nifExterior,
        cidadeExterior: cliente.cidadeExterior,
        optanteSimplesNacional: cliente.optanteSimplesNacional,
        inscricaoMunicipal: cliente.inscricaoMunicipal,
        substitutoTributario: cliente.substitutoTributario,
        exigeRetencaoIss: cliente.exigeRetencaoIss,
        aliquotaIssRetido: cliente.aliquotaIssRetido,
        exigeRetencaoIrrf: cliente.exigeRetencaoIrrf,
        aliquotaIrrf: cliente.aliquotaIrrf,
        exigeRetencaoCsrf: cliente.exigeRetencaoCsrf,
        aliquotaCsrf: cliente.aliquotaCsrf,
        exigeRetencaoInss: cliente.exigeRetencaoInss,
        aliquotaInss: cliente.aliquotaInss,
        statusFiscalCompleto: cliente.statusFiscalCompleto,
      },
    });
  },
};
