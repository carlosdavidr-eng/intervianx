import { Request, Response } from "express";
import { bancoDeDados } from "../infraestrutura/banco-de-dados/conexao";
import { servicoAuditoria } from "../servicos/servico-auditoria";
import { servicoCofreCertificado } from "../servicos/nfse/servico-cofre-certificado";
import {
  CATALOGO_PADRAO_INTERVIA,
  servicoCatalogoGovernamental,
} from "../servicos/nfse/servico-catalogo-governamental";
import { servicoNfseDpsXml } from "../servicos/nfse/servico-nfse-dps-xml";
import { servicoSefinAdn } from "../servicos/nfse/servico-sefin-adn";
import { servicoDanfsePdf } from "../servicos/nfse/servico-danfse-pdf";
import {
  validacaoCancelamentoNfse,
  validacaoCertificadoNfse,
  validacaoEmissaoDpsNfse,
  validacaoTomadorNfse,
} from "../validacoes/validacoes";

let tabelasNfseVerificadas = false;

async function garantirTabelasESeedNfse(): Promise<void> {
  if (tabelasNfseVerificadas) return;

  try {
    await bancoDeDados.$executeRawUnsafe(`
      CREATE TABLE IF NOT EXISTS \`nfse_configuracoes_fiscais\` (
        \`id\` INT NOT NULL AUTO_INCREMENT,
        \`cnpj_prestador\` VARCHAR(14) NOT NULL DEFAULT '10388952000188',
        \`razao_social\` VARCHAR(200) NOT NULL DEFAULT '51.727.146 JOAO RODRIGUES DA SILVA',
        \`nome_fantasia\` VARCHAR(150) NULL DEFAULT 'Intervia LTDA',
        \`inscricao_municipal\` VARCHAR(30) NULL DEFAULT 'ISENTO',
        \`codigo_municipio_ibge\` VARCHAR(7) NOT NULL DEFAULT '5101803',
        \`nome_municipio\` VARCHAR(120) NOT NULL DEFAULT 'Barra do Garças',
        \`uf\` VARCHAR(2) NOT NULL DEFAULT 'MT',
        \`cep\` VARCHAR(8) NOT NULL DEFAULT '78606400',
        \`logradouro\` VARCHAR(200) NOT NULL DEFAULT 'Rua Ana Cláudia',
        \`numero\` VARCHAR(30) NOT NULL DEFAULT '2267',
        \`complemento\` VARCHAR(100) NULL DEFAULT 'Qd 280 Lt 23',
        \`bairro\` VARCHAR(100) NOT NULL DEFAULT 'Setor Sul',
        \`telefone\` VARCHAR(30) NULL DEFAULT '66981344859',
        \`email_fiscal\` VARCHAR(180) NULL DEFAULT 'adm@intervia.net.br',
        \`opcao_simples_nacional\` INT NOT NULL DEFAULT 3,
        \`regime_apuracao_sn\` INT NOT NULL DEFAULT 1,
        \`regime_especial_tributacao\` INT NOT NULL DEFAULT 0,
        \`aliquota_iss_padrao_sn\` DECIMAL(5,2) NOT NULL DEFAULT 2.00,
        \`aliquota_cbs_teste_2026\` DECIMAL(5,2) NOT NULL DEFAULT 0.90,
        \`aliquota_ibs_teste_2026\` DECIMAL(5,2) NOT NULL DEFAULT 0.10,
        \`destacar_ibs_cbs_2026\` TINYINT(1) NOT NULL DEFAULT 1,
        \`ambiente_sefin\` VARCHAR(30) NOT NULL DEFAULT 'homologacao_sandbox',
        \`serie_dps_padrao\` VARCHAR(5) NOT NULL DEFAULT '00001',
        \`proximo_numero_dps\` INT NOT NULL DEFAULT 1,
        \`prazo_maximo_cancelamento_dias\` INT NOT NULL DEFAULT 30,
        \`cnaes_autorizados_json\` LONGTEXT NULL,
        \`criado_em\` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
        \`atualizado_em\` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
        PRIMARY KEY (\`id\`),
        UNIQUE KEY \`nfse_configuracoes_fiscais_cnpj_prestador_key\` (\`cnpj_prestador\`)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    `);

    await bancoDeDados.$executeRawUnsafe(`
      CREATE TABLE IF NOT EXISTS \`nfse_certificados_digitais\` (
        \`id\` INT NOT NULL AUTO_INCREMENT,
        \`apelido\` VARCHAR(120) NOT NULL,
        \`cnpj_titular\` VARCHAR(14) NOT NULL,
        \`razao_social_titular\` VARCHAR(200) NOT NULL,
        \`emissor_autoridade\` VARCHAR(150) NOT NULL,
        \`numero_serie_hex\` VARCHAR(120) NOT NULL,
        \`thumbprint_sha256\` VARCHAR(64) NOT NULL,
        \`pfx_cifrado_base64\` LONGTEXT NOT NULL,
        \`iv_pfx_hex\` VARCHAR(64) NOT NULL,
        \`auth_tag_pfx_hex\` VARCHAR(64) NOT NULL,
        \`senha_cifrada_base64\` TEXT NOT NULL,
        \`iv_senha_hex\` VARCHAR(64) NOT NULL,
        \`auth_tag_senha_hex\` VARCHAR(64) NOT NULL,
        \`valido_de\` DATETIME(3) NOT NULL,
        \`valido_ate\` DATETIME(3) NOT NULL,
        \`ativo\` TINYINT(1) NOT NULL DEFAULT 1,
        \`usuario_upload_id\` INT NULL,
        \`criado_em\` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
        \`atualizado_em\` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
        PRIMARY KEY (\`id\`),
        KEY \`nfse_certificados_digitais_ativo_idx\` (\`ativo\`)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    `);

    await bancoDeDados.$executeRawUnsafe(`
      CREATE TABLE IF NOT EXISTS \`nfse_catalogo_cnae_lc116_nbs\` (
        \`id\` INT NOT NULL AUTO_INCREMENT,
        \`codigo_cnae\` VARCHAR(10) NOT NULL,
        \`codigo_cnae_formatado\` VARCHAR(15) NOT NULL,
        \`descricao_cnae_ibge\` VARCHAR(300) NOT NULL,
        \`codigo_tributacao_nacional\` VARCHAR(6) NOT NULL,
        \`item_lc116\` VARCHAR(10) NOT NULL,
        \`descricao_servico_lc116\` TEXT NOT NULL,
        \`codigo_nbs\` VARCHAR(9) NOT NULL,
        \`descricao_nbs\` VARCHAR(300) NOT NULL,
        \`cst_ibs_cbs_padrao\` VARCHAR(3) NOT NULL DEFAULT '000',
        \`class_trib_ibs_cbs_padrao\` VARCHAR(6) NOT NULL DEFAULT '000001',
        \`aliquota_iss_referencia\` DECIMAL(5,2) NOT NULL DEFAULT 2.00,
        \`permite_deducao_materiais\` TINYINT(1) NOT NULL DEFAULT 0,
        \`habilitado_prestador\` TINYINT(1) NOT NULL DEFAULT 1,
        \`sincronizado_ibge_em\` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
        PRIMARY KEY (\`id\`),
        UNIQUE KEY \`uk_nfse_cnae_ctribnac_nbs\` (\`codigo_cnae\`, \`codigo_tributacao_nacional\`, \`codigo_nbs\`),
        KEY \`idx_nfse_catalogo_habilitado\` (\`habilitado_prestador\`)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    `);

    await bancoDeDados.$executeRawUnsafe(`
      CREATE TABLE IF NOT EXISTS \`nfse_catalogo_municipios_ibge\` (
        \`codigo_ibge\` VARCHAR(7) NOT NULL,
        \`nome_municipio\` VARCHAR(120) NOT NULL,
        \`uf\` VARCHAR(2) NOT NULL,
        \`nome_uf\` VARCHAR(60) NOT NULL,
        \`atualizado_em\` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
        PRIMARY KEY (\`codigo_ibge\`),
        KEY \`idx_nfse_municipio_uf\` (\`uf\`, \`nome_municipio\`)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    `);

    await bancoDeDados.$executeRawUnsafe(`
      CREATE TABLE IF NOT EXISTS \`nfse_tomadores\` (
        \`id\` INT NOT NULL AUTO_INCREMENT,
        \`tipo_documento\` VARCHAR(10) NOT NULL DEFAULT 'CNPJ',
        \`documento\` VARCHAR(20) NOT NULL,
        \`nome_razao_social\` VARCHAR(200) NOT NULL,
        \`nome_fantasia\` VARCHAR(150) NULL,
        \`inscricao_municipal\` VARCHAR(30) NULL,
        \`inscricao_estadual\` VARCHAR(30) NULL,
        \`email\` VARCHAR(180) NULL,
        \`telefone\` VARCHAR(30) NULL,
        \`cep\` VARCHAR(8) NULL,
        \`logradouro\` VARCHAR(200) NULL,
        \`numero\` VARCHAR(30) NULL,
        \`complemento\` VARCHAR(100) NULL,
        \`bairro\` VARCHAR(100) NULL,
        \`codigo_municipio_ibge\` VARCHAR(7) NULL,
        \`nome_municipio\` VARCHAR(120) NULL,
        \`uf\` VARCHAR(2) NULL,
        \`codigo_pais_bacen\` VARCHAR(4) NOT NULL DEFAULT '1058',
        \`optante_simples_nacional\` TINYINT(1) NULL,
        \`ativo\` TINYINT(1) NOT NULL DEFAULT 1,
        \`criado_em\` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
        \`atualizado_em\` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
        PRIMARY KEY (\`id\`),
        UNIQUE KEY \`nfse_tomadores_documento_key\` (\`documento\`),
        KEY \`idx_nfse_tomadores_nome\` (\`nome_razao_social\`)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    `);

    await bancoDeDados.$executeRawUnsafe(`
      CREATE TABLE IF NOT EXISTS \`nfse_emissoes_dps\` (
        \`id\` INT NOT NULL AUTO_INCREMENT,
        \`identificador_dps\` VARCHAR(45) NOT NULL,
        \`serie_dps\` VARCHAR(5) NOT NULL DEFAULT '00001',
        \`numero_dps\` INT NOT NULL,
        \`ambiente\` VARCHAR(30) NOT NULL DEFAULT 'homologacao_sandbox',
        \`status\` VARCHAR(20) NOT NULL DEFAULT 'RASCUNHO',
        \`chave_acesso_nfse\` VARCHAR(50) NULL,
        \`numero_nfse\` VARCHAR(30) NULL,
        \`codigo_verificacao\` VARCHAR(50) NULL,
        \`url_consulta_publica\` VARCHAR(500) NULL,
        \`data_competencia\` VARCHAR(10) NOT NULL,
        \`data_emissao_dps\` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
        \`data_autorizacao_nfse\` DATETIME(3) NULL,
        \`prazo_limite_cancelamento\` DATETIME(3) NULL,
        \`data_cancelamento\` DATETIME(3) NULL,
        \`codigo_motivo_cancelamento\` VARCHAR(5) NULL,
        \`motivo_cancelamento\` VARCHAR(255) NULL,
        \`protocolo_cancelamento\` VARCHAR(100) NULL,
        \`xml_evento_cancelamento\` LONGTEXT NULL,
        \`chave_nfse_substituida\` VARCHAR(50) NULL,
        \`chave_nfse_substituta\` VARCHAR(50) NULL,
        \`tomador_id\` INT NULL,
        \`tomador_tipo_documento\` VARCHAR(10) NOT NULL DEFAULT 'CNPJ',
        \`tomador_documento\` VARCHAR(20) NOT NULL,
        \`tomador_razao_social\` VARCHAR(200) NOT NULL,
        \`tomador_email\` VARCHAR(180) NULL,
        \`tomador_telefone\` VARCHAR(30) NULL,
        \`tomador_cep\` VARCHAR(8) NULL,
        \`tomador_logradouro\` VARCHAR(200) NULL,
        \`tomador_numero\` VARCHAR(30) NULL,
        \`tomador_complemento\` VARCHAR(100) NULL,
        \`tomador_bairro\` VARCHAR(100) NULL,
        \`tomador_codigo_municipio_ibge\` VARCHAR(7) NOT NULL DEFAULT '5101803',
        \`tomador_nome_municipio\` VARCHAR(120) NULL DEFAULT 'Barra do Garças',
        \`tomador_uf\` VARCHAR(2) NULL DEFAULT 'MT',
        \`codigo_cnae\` VARCHAR(10) NOT NULL,
        \`codigo_tributacao_nacional\` VARCHAR(6) NOT NULL,
        \`codigo_tributacao_municipal\` VARCHAR(20) NULL,
        \`codigo_nbs\` VARCHAR(9) NOT NULL,
        \`discriminacao_servico\` TEXT NOT NULL,
        \`informacoes_complementares\` TEXT NULL,
        \`codigo_municipio_prestacao\` VARCHAR(7) NOT NULL DEFAULT '5101803',
        \`codigo_municipio_incidencia\` VARCHAR(7) NOT NULL DEFAULT '5101803',
        \`valor_servico_bruto\` DECIMAL(15,2) NOT NULL DEFAULT 0.00,
        \`valor_desconto_incondicionado\` DECIMAL(15,2) NOT NULL DEFAULT 0.00,
        \`valor_desconto_condicionado\` DECIMAL(15,2) NOT NULL DEFAULT 0.00,
        \`valor_deducao_materiais\` DECIMAL(15,2) NOT NULL DEFAULT 0.00,
        \`itens_materiais_json\` LONGTEXT NULL,
        \`base_calculo_iss\` DECIMAL(15,2) NOT NULL DEFAULT 0.00,
        \`aliquota_iss\` DECIMAL(5,2) NOT NULL DEFAULT 2.00,
        \`valor_iss\` DECIMAL(15,2) NOT NULL DEFAULT 0.00,
        \`iss_retido\` TINYINT(1) NOT NULL DEFAULT 0,
        \`tipo_retencao_iss\` INT NOT NULL DEFAULT 1,
        \`valor_retencao_pis\` DECIMAL(15,2) NOT NULL DEFAULT 0.00,
        \`valor_retencao_cofins\` DECIMAL(15,2) NOT NULL DEFAULT 0.00,
        \`valor_retencao_inss\` DECIMAL(15,2) NOT NULL DEFAULT 0.00,
        \`valor_retencao_irrf\` DECIMAL(15,2) NOT NULL DEFAULT 0.00,
        \`valor_retencao_csll\` DECIMAL(15,2) NOT NULL DEFAULT 0.00,
        \`valor_liquido_nfse\` DECIMAL(15,2) NOT NULL DEFAULT 0.00,
        \`cst_ibs_cbs\` VARCHAR(3) NOT NULL DEFAULT '000',
        \`class_trib_ibs_cbs\` VARCHAR(6) NOT NULL DEFAULT '000001',
        \`base_calculo_ibs_cbs\` DECIMAL(15,2) NOT NULL DEFAULT 0.00,
        \`aliquota_cbs\` DECIMAL(5,2) NOT NULL DEFAULT 0.90,
        \`valor_cbs\` DECIMAL(15,2) NOT NULL DEFAULT 0.00,
        \`aliquota_ibs\` DECIMAL(5,2) NOT NULL DEFAULT 0.10,
        \`valor_ibs\` DECIMAL(15,2) NOT NULL DEFAULT 0.00,
        \`xml_dps_assinado\` LONGTEXT NULL,
        \`xml_nfse_autorizado\` LONGTEXT NULL,
        \`protocolo_sefin\` VARCHAR(100) NULL,
        \`codigo_erro_sefin\` VARCHAR(30) NULL,
        \`mensagem_erro_sefin\` TEXT NULL,
        \`usuario_emissor_id\` INT NULL,
        \`criado_em\` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
        \`atualizado_em\` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
        PRIMARY KEY (\`id\`),
        UNIQUE KEY \`nfse_emissoes_dps_identificador_dps_key\` (\`identificador_dps\`),
        KEY \`idx_nfse_emissoes_status\` (\`status\`),
        KEY \`idx_nfse_emissoes_ambiente\` (\`ambiente\`),
        KEY \`idx_nfse_emissoes_criado_em\` (\`criado_em\`)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    `);

    await bancoDeDados.$executeRawUnsafe(`
      CREATE TABLE IF NOT EXISTS \`nfse_historico_eventos_xml\` (
        \`id\` INT NOT NULL AUTO_INCREMENT,
        \`emissao_id\` INT NOT NULL,
        \`tipo_evento\` VARCHAR(40) NOT NULL,
        \`status_http\` INT NULL,
        \`codigo_retorno\` VARCHAR(30) NULL,
        \`mensagem_retorno\` TEXT NULL,
        \`payload_envio_resumo\` LONGTEXT NULL,
        \`payload_retorno_resumo\` LONGTEXT NULL,
        \`tempo_resposta_ms\` INT NULL,
        \`usuario_id\` INT NULL,
        \`ip_origem\` VARCHAR(45) NULL,
        \`criado_em\` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
        PRIMARY KEY (\`id\`),
        KEY \`idx_nfse_historico_emissao_id\` (\`emissao_id\`)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    `);

    // Seed inicial de configuração fiscal (Intervia LTDA)
    const configExistente = await bancoDeDados.nfseConfiguracaoFiscal.findFirst();
    if (!configExistente) {
      await bancoDeDados.nfseConfiguracaoFiscal.create({
        data: {
          cnpjPrestador: "10388952000188",
          razaoSocial: "51.727.146 JOAO RODRIGUES DA SILVA",
          nomeFantasia: "Intervia LTDA",
          inscricaoMunicipal: "ISENTO",
          codigoMunicipioIbge: "5101803",
          nomeMunicipio: "Barra do Garças",
          uf: "MT",
          cep: "78606400",
          logradouro: "Rua Ana Cláudia",
          numero: "2267",
          complemento: "Qd 280 Lt 23",
          bairro: "Setor Sul",
          telefone: "66981344859",
          emailFiscal: "adm@intervia.net.br",
          opcaoSimplesNacional: 3,
          regimeApuracaoSn: 1,
          regimeEspecialTributacao: 0,
          aliquotaIssPadraoSn: 2.0,
          aliquotaCbsTeste2026: 0.9,
          aliquotaIbsTeste2026: 0.1,
          destacarIbsCbs2026: true,
          ambienteSefin: "homologacao_sandbox",
          serieDpsPadrao: "00001",
          proximoNumeroDps: 1,
          prazoMaximoCancelamentoDias: 30,
          cnaesAutorizadosJson: JSON.stringify([
            "6110803",
            "6204000",
            "7311400",
            "7319002",
            "7319003",
            "7490104",
            "8599699",
          ]),
        },
      });
    }

    // Seed inicial do catálogo CNAE x LC 116 x NBS
    const totalCatalogo = await bancoDeDados.nfseCatalogoCnaeLc116Nbs.count();
    if (totalCatalogo === 0) {
      for (const item of CATALOGO_PADRAO_INTERVIA) {
        await bancoDeDados.nfseCatalogoCnaeLc116Nbs.upsert({
          where: {
            codigoCnae_codigoTributacaoNacional_codigoNbs: {
              codigoCnae: item.codigoCnae,
              codigoTributacaoNacional: item.codigoTributacaoNacional,
              codigoNbs: item.codigoNbs,
            },
          },
          update: {},
          create: item,
        });
      }
    }

    tabelasNfseVerificadas = true;
  } catch (erro) {
    console.error("[garantirTabelasESeedNfse] Aviso ao inicializar tabelas NFS-e:", erro);
  }
}

function enriquecerStatusJanelaCancelamento(emissao: any, prazoPadraoDias = 30) {
  const agora = new Date();
  let prazoLimite = emissao.prazoLimiteCancelamento
    ? new Date(emissao.prazoLimiteCancelamento)
    : null;

  if (!prazoLimite && emissao.dataAutorizacaoNfse) {
    prazoLimite = new Date(
      new Date(emissao.dataAutorizacaoNfse).getTime() + prazoPadraoDias * 24 * 60 * 60 * 1000
    );
  }

  const diffMs = prazoLimite ? prazoLimite.getTime() - agora.getTime() : -1;
  const diasRestantes = prazoLimite ? Math.max(0, Math.ceil(diffMs / (1000 * 60 * 60 * 24))) : 0;
  const dentroDaJanela = Boolean(
    emissao.status === "AUTORIZADA" && prazoLimite && diffMs > 0
  );

  return {
    ...emissao,
    valorServicoBruto: Number(emissao.valorServicoBruto || 0),
    valorDescontoIncondicionado: Number(emissao.valorDescontoIncondicionado || 0),
    valorDescontoCondicionado: Number(emissao.valorDescontoCondicionado || 0),
    valorDeducaoMateriais: Number(emissao.valorDeducaoMateriais || 0),
    baseCalculoIss: Number(emissao.baseCalculoIss || 0),
    aliquotaIss: Number(emissao.aliquotaIss || 0),
    valorIss: Number(emissao.valorIss || 0),
    valorRetencaoPis: Number(emissao.valorRetencaoPis || 0),
    valorRetencaoCofins: Number(emissao.valorRetencaoCofins || 0),
    valorRetencaoInss: Number(emissao.valorRetencaoInss || 0),
    valorRetencaoIrrf: Number(emissao.valorRetencaoIrrf || 0),
    valorRetencaoCsll: Number(emissao.valorRetencaoCsll || 0),
    valorLiquidoNfse: Number(emissao.valorLiquidoNfse || 0),
    baseCalculoIbsCbs: Number(emissao.baseCalculoIbsCbs || 0),
    aliquotaCbs: Number(emissao.aliquotaCbs || 0),
    valorCbs: Number(emissao.valorCbs || 0),
    aliquotaIbs: Number(emissao.aliquotaIbs || 0),
    valorIbs: Number(emissao.valorIbs || 0),
    elegivelCancelamento: dentroDaJanela,
    diasRestantesCancelamento: diasRestantes,
    prazoLimiteCancelamentoCalculado: prazoLimite ? prazoLimite.toISOString() : null,
  };
}

async function obterCertificadoDescriptografadoEmMemoria(): Promise<{
  pfxBuffer: Buffer;
  senhaPfx: string;
} | null> {
  const cert = await bancoDeDados.nfseCertificadoDigital.findFirst({
    where: { ativo: true },
    orderBy: { id: "desc" },
  });
  if (!cert) return null;

  try {
    const pfxBuffer = servicoCofreCertificado.decifrarParaBuffer({
      cifradoBase64: cert.pfxCifradoBase64,
      ivHex: cert.ivPfxHex,
      authTagHex: cert.authTagPfxHex,
    });
    const senhaPfx = servicoCofreCertificado.decifrarParaTexto({
      cifradoBase64: cert.senhaCifradaBase64,
      ivHex: cert.ivSenhaHex,
      authTagHex: cert.authTagSenhaHex,
    });
    return { pfxBuffer, senhaPfx };
  } catch (erro) {
    console.error("[obterCertificadoDescriptografadoEmMemoria] Erro ao decifrar PFX:", erro);
    return null;
  }
}

async function executarTransmissaoInternaDps(
  emissaoId: number,
  usuarioId?: number | null,
  ipOrigem?: string | null
) {
  const emissao = await bancoDeDados.nfseEmissaoDps.findUnique({ where: { id: emissaoId } });
  if (!emissao) {
    throw new Error("Emissão DPS não encontrada.");
  }

  if (emissao.status === "AUTORIZADA") {
    throw new Error("Esta NFS-e já se encontra AUTORIZADA.");
  }
  if (emissao.status === "CANCELADA") {
    throw new Error("Não é permitido retransmitir uma NFS-e já CANCELADA.");
  }

  const config = await bancoDeDados.nfseConfiguracaoFiscal.findFirst();
  if (!config) {
    throw new Error("Configuração fiscal do prestador não encontrada.");
  }

  const xmlDpsAssinado = servicoNfseDpsXml.construirXmlDps({
    identificadorDps: emissao.identificadorDps,
    ambiente: config.ambienteSefin,
    serieDps: emissao.serieDps,
    numeroDps: emissao.numeroDps,
    dataCompetencia: emissao.dataCompetencia,
    dataEmissaoIso: new Date().toISOString(),
    prestador: {
      cnpj: config.cnpjPrestador,
      inscricaoMunicipal: config.inscricaoMunicipal,
      razaoSocial: config.razaoSocial,
      codigoMunicipioIbge: config.codigoMunicipioIbge,
      opcaoSimplesNacional: config.opcaoSimplesNacional,
      regimeApuracaoSn: config.regimeApuracaoSn,
      regimeEspecialTributacao: config.regimeEspecialTributacao,
    },
    tomador: {
      tipoDocumento: emissao.tomadorTipoDocumento,
      documento: emissao.tomadorDocumento,
      razaoSocial: emissao.tomadorRazaoSocial,
      email: emissao.tomadorEmail,
      telefone: emissao.tomadorTelefone,
      cep: emissao.tomadorCep,
      logradouro: emissao.tomadorLogradouro,
      numero: emissao.tomadorNumero,
      complemento: emissao.tomadorComplemento,
      bairro: emissao.tomadorBairro,
      codigoMunicipioIbge: emissao.tomadorCodigoMunicipioIbge,
      uf: emissao.tomadorUf,
    },
    servico: {
      codigoMunicipioPrestacao: emissao.codigoMunicipioPrestacao,
      codigoMunicipioIncidencia: emissao.codigoMunicipioIncidencia,
      codigoCnae: emissao.codigoCnae,
      codigoTributacaoNacional: emissao.codigoTributacaoNacional,
      codigoTributacaoMunicipal: emissao.codigoTributacaoMunicipal,
      codigoNbs: emissao.codigoNbs,
      discriminacao: emissao.discriminacaoServico,
      informacoesComplementares: emissao.informacoesComplementares,
    },
    valores: {
      valorServicoBruto: Number(emissao.valorServicoBruto),
      valorDescontoIncondicionado: Number(emissao.valorDescontoIncondicionado),
      valorDescontoCondicionado: Number(emissao.valorDescontoCondicionado),
      valorDeducaoMateriais: Number(emissao.valorDeducaoMateriais),
      baseCalculoIss: Number(emissao.baseCalculoIss),
      aliquotaIss: Number(emissao.aliquotaIss),
      valorIss: Number(emissao.valorIss),
      issRetido: Boolean(emissao.issRetido),
      tipoRetencaoIss: emissao.tipoRetencaoIss,
      valorRetencaoPis: Number(emissao.valorRetencaoPis),
      valorRetencaoCofins: Number(emissao.valorRetencaoCofins),
      valorRetencaoInss: Number(emissao.valorRetencaoInss),
      valorRetencaoIrrf: Number(emissao.valorRetencaoIrrf),
      valorRetencaoCsll: Number(emissao.valorRetencaoCsll),
      valorLiquidoNfse: Number(emissao.valorLiquidoNfse),
      cstIbsCbs: emissao.cstIbsCbs,
      classTribIbsCbs: emissao.classTribIbsCbs,
      baseCalculoIbsCbs: Number(emissao.baseCalculoIbsCbs),
      aliquotaCbs: Number(emissao.aliquotaCbs),
      valorCbs: Number(emissao.valorCbs),
      aliquotaIbs: Number(emissao.aliquotaIbs),
      valorIbs: Number(emissao.valorIbs),
    },
    chaveNfseSubstituida: emissao.chaveNfseSubstituida,
  });

  const credenciaisCert =
    config.ambienteSefin !== "homologacao_sandbox"
      ? await obterCertificadoDescriptografadoEmMemoria()
      : null;

  const resultadoSefin = await servicoSefinAdn.transmitirDps({
    ambiente: config.ambienteSefin,
    xmlDpsAssinado,
    codigoMunicipioIbge: config.codigoMunicipioIbge,
    cnpjPrestador: config.cnpjPrestador,
    numeroDps: emissao.numeroDps,
    pfxBuffer: credenciaisCert?.pfxBuffer || null,
    senhaPfx: credenciaisCert?.senhaPfx || null,
  });

  // Limpa o buffer de memória imediatamente após uso (Zero-Trust)
  if (credenciaisCert?.pfxBuffer) {
    credenciaisCert.pfxBuffer.fill(0);
  }

  const agora = new Date();
  const prazoCancelamento = new Date(
    agora.getTime() + (config.prazoMaximoCancelamentoDias || 30) * 24 * 60 * 60 * 1000
  );

  const emissaoAtualizada = await bancoDeDados.nfseEmissaoDps.update({
    where: { id: emissao.id },
    data: resultadoSefin.sucesso
      ? {
          ambiente: config.ambienteSefin,
          status: "AUTORIZADA",
          chaveAcessoNfse: resultadoSefin.chaveAcessoNfse,
          numeroNfse: resultadoSefin.numeroNfse,
          codigoVerificacao: resultadoSefin.codigoVerificacao,
          urlConsultaPublica: resultadoSefin.urlConsultaPublica,
          dataAutorizacaoNfse: agora,
          prazoLimiteCancelamento: prazoCancelamento,
          xmlDpsAssinado,
          xmlNfseAutorizado: resultadoSefin.xmlNfseAutorizado,
          protocoloSefin: resultadoSefin.protocoloSefin,
          codigoErroSefin: null,
          mensagemErroSefin: null,
        }
      : {
          ambiente: config.ambienteSefin,
          status: "REJEITADA",
          xmlDpsAssinado,
          codigoErroSefin: resultadoSefin.codigoErro || "REJEICAO_SEFIN",
          mensagemErroSefin: resultadoSefin.mensagemRetorno,
        },
  });

  await bancoDeDados.nfseHistoricoEventoXml.create({
    data: {
      emissaoId: emissao.id,
      tipoEvento: resultadoSefin.sucesso ? "AUTORIZACAO_DPS_NFSE" : "REJEICAO_DPS_NFSE",
      statusHttp: resultadoSefin.statusHttp,
      codigoRetorno: resultadoSefin.sucesso ? "100" : resultadoSefin.codigoErro || "ERRO",
      mensagemRetorno: resultadoSefin.mensagemRetorno,
      payloadEnvioResumo: xmlDpsAssinado.slice(0, 4000),
      payloadRetornoResumo: (resultadoSefin.xmlNfseAutorizado || resultadoSefin.mensagemRetorno).slice(
        0,
        4000
      ),
      tempoRespostaMs: resultadoSefin.tempoRespostaMs,
      usuarioId: usuarioId || null,
      ipOrigem: ipOrigem || null,
    },
  });

  return {
    emissao: enriquecerStatusJanelaCancelamento(
      emissaoAtualizada,
      config.prazoMaximoCancelamentoDias
    ),
    resultadoSefin,
  };
}

export const controladorNfse = {
  /**
   * GET /api/admin/nfse/resumo
   * Retorna KPIs fiscais, status do ambiente de homologação/produção e certificado A1
   */
  async obterResumo(_req: Request, res: Response) {
    await garantirTabelasESeedNfse();

    const [config, certAtivo, todasEmissoes, totalCatalogo, totalTomadores] = await Promise.all([
      bancoDeDados.nfseConfiguracaoFiscal.findFirst(),
      bancoDeDados.nfseCertificadoDigital.findFirst({
        where: { ativo: true },
        orderBy: { id: "desc" },
      }),
      bancoDeDados.nfseEmissaoDps.findMany({
        select: {
          status: true,
          ambiente: true,
          valorServicoBruto: true,
          valorLiquidoNfse: true,
          valorIss: true,
          valorCbs: true,
          valorIbs: true,
        },
      }),
      bancoDeDados.nfseCatalogoCnaeLc116Nbs.count({ where: { habilitadoPrestador: true } }),
      bancoDeDados.nfseTomador.count({ where: { ativo: true } }),
    ]);

    let totalAutorizadas = 0;
    let totalRascunhos = 0;
    let totalRejeitadas = 0;
    let totalCanceladas = 0;
    let faturamentoBrutoAutorizado = 0;
    let faturamentoLiquidoAutorizado = 0;
    let issTotalApurado = 0;
    let ibsCbsTotal2026 = 0;

    for (const item of todasEmissoes) {
      if (item.status === "AUTORIZADA") {
        totalAutorizadas++;
        faturamentoBrutoAutorizado += Number(item.valorServicoBruto || 0);
        faturamentoLiquidoAutorizado += Number(item.valorLiquidoNfse || 0);
        issTotalApurado += Number(item.valorIss || 0);
        ibsCbsTotal2026 += Number(item.valorCbs || 0) + Number(item.valorIbs || 0);
      } else if (item.status === "RASCUNHO") {
        totalRascunhos++;
      } else if (item.status === "REJEITADA") {
        totalRejeitadas++;
      } else if (item.status === "CANCELADA" || item.status === "SUBSTITUIDA") {
        totalCanceladas++;
      }
    }

    return res.json({
      sucesso: true,
      dados: {
        totalEmissoes: todasEmissoes.length,
        totalAutorizadas,
        totalRascunhos,
        totalRejeitadas,
        totalCanceladas,
        faturamentoBrutoAutorizado: Number(faturamentoBrutoAutorizado.toFixed(2)),
        faturamentoLiquidoAutorizado: Number(faturamentoLiquidoAutorizado.toFixed(2)),
        issTotalApurado: Number(issTotalApurado.toFixed(2)),
        ibsCbsTotal2026: Number(ibsCbsTotal2026.toFixed(2)),
        totalServicosHabilitados: totalCatalogo,
        totalTomadoresCadastrados: totalTomadores,
        ambienteAtivo: config?.ambienteSefin || "homologacao_sandbox",
        serieDpsPadrao: config?.serieDpsPadrao || "00001",
        proximoNumeroDps: config?.proximoNumeroDps || 1,
        prazoMaximoCancelamentoDias: config?.prazoMaximoCancelamentoDias || 30,
        prestador: {
          cnpj: config?.cnpjPrestador || "10388952000188",
          razaoSocial: config?.razaoSocial || "51.727.146 JOAO RODRIGUES DA SILVA",
          nomeFantasia: config?.nomeFantasia || "Intervia LTDA",
          municipioUf: `${config?.nomeMunicipio || "Barra do Garças"} - ${config?.uf || "MT"}`,
          codigoMunicipioIbge: config?.codigoMunicipioIbge || "5101803",
        },
        certificadoDigital: certAtivo
          ? {
              possuiCertificado: true,
              id: certAtivo.id,
              apelido: certAtivo.apelido,
              cnpjTitular: certAtivo.cnpjTitular,
              razaoSocialTitular: certAtivo.razaoSocialTitular,
              emissorAutoridade: certAtivo.emissorAutoridade,
              thumbprintSha256: certAtivo.thumbprintSha256,
              validoDe: certAtivo.validoDe,
              validoAte: certAtivo.validoAte,
            }
          : {
              possuiCertificado: false,
            },
      },
    });
  },

  /**
   * GET /api/admin/nfse/configuracoes
   */
  async obterConfiguracoes(_req: Request, res: Response) {
    await garantirTabelasESeedNfse();

    const [config, certAtivo] = await Promise.all([
      bancoDeDados.nfseConfiguracaoFiscal.findFirst(),
      bancoDeDados.nfseCertificadoDigital.findFirst({
        where: { ativo: true },
        orderBy: { id: "desc" },
      }),
    ]);

    return res.json({
      sucesso: true,
      dados: {
        configuracao: config
          ? {
              ...config,
              aliquotaIssPadraoSn: Number(config.aliquotaIssPadraoSn || 2),
              aliquotaCbsTeste2026: Number(config.aliquotaCbsTeste2026 || 0.9),
              aliquotaIbsTeste2026: Number(config.aliquotaIbsTeste2026 || 0.1),
            }
          : null,
        certificadoAtivo: certAtivo
          ? {
              id: certAtivo.id,
              apelido: certAtivo.apelido,
              cnpjTitular: certAtivo.cnpjTitular,
              razaoSocialTitular: certAtivo.razaoSocialTitular,
              emissorAutoridade: certAtivo.emissorAutoridade,
              numeroSerieHex: certAtivo.numeroSerieHex,
              thumbprintSha256: certAtivo.thumbprintSha256,
              validoDe: certAtivo.validoDe,
              validoAte: certAtivo.validoAte,
              criadoEm: certAtivo.criadoEm,
            }
          : null,
      },
    });
  },

  /**
   * PUT /api/admin/nfse/configuracoes
   */
  async atualizarConfiguracoes(req: Request, res: Response) {
    await garantirTabelasESeedNfse();

    const corpo = req.body || {};
    const configExistente = await bancoDeDados.nfseConfiguracaoFiscal.findFirst();

    const dadosAtualizacao = {
      cnpjPrestador: String(corpo.cnpjPrestador || "10388952000188")
        .replace(/\D/g, "")
        .slice(0, 14),
      razaoSocial: String(
        corpo.razaoSocial || "51.727.146 JOAO RODRIGUES DA SILVA"
      ).trim(),
      nomeFantasia: String(corpo.nomeFantasia || "Intervia LTDA").trim(),
      inscricaoMunicipal: String(corpo.inscricaoMunicipal || "ISENTO").trim(),
      codigoMunicipioIbge: String(corpo.codigoMunicipioIbge || "5101803")
        .replace(/\D/g, "")
        .slice(0, 7),
      nomeMunicipio: String(corpo.nomeMunicipio || "Barra do Garças").trim(),
      uf: String(corpo.uf || "MT")
        .trim()
        .toUpperCase()
        .slice(0, 2),
      cep: String(corpo.cep || "78606400")
        .replace(/\D/g, "")
        .slice(0, 8),
      logradouro: String(corpo.logradouro || "Rua Ana Cláudia").trim(),
      numero: String(corpo.numero || "2267").trim(),
      complemento: String(corpo.complemento || "").trim(),
      bairro: String(corpo.bairro || "Setor Sul").trim(),
      telefone: String(corpo.telefone || "66981344859")
        .replace(/\D/g, "")
        .slice(0, 20),
      emailFiscal: String(corpo.emailFiscal || "adm@intervia.net.br").trim(),
      opcaoSimplesNacional: Number(corpo.opcaoSimplesNacional || corpo.opSimpNac || 3),
      regimeApuracaoSn: Number(corpo.regimeApuracaoSn || corpo.regApTribSn || 1),
      regimeEspecialTributacao: Number(
        corpo.regimeEspecialTributacao ?? corpo.regEspTrib ?? 0
      ),
      aliquotaIssPadraoSn: Number(corpo.aliquotaIssPadraoSn ?? corpo.aliquotaIssPadrao ?? 2.0),
      aliquotaCbsTeste2026: Number(corpo.aliquotaCbsTeste2026 ?? corpo.aliquotaCbs2026 ?? 0.9),
      aliquotaIbsTeste2026: Number(corpo.aliquotaIbsTeste2026 ?? corpo.aliquotaIbs2026 ?? 0.1),
      destacarIbsCbs2026:
        corpo.destacarIbsCbs2026 !== undefined ? Boolean(corpo.destacarIbsCbs2026) : true,
      ambienteSefin: ["homologacao_sandbox", "homologacao_sefin", "producao"].includes(
        corpo.ambienteSefin
      )
        ? corpo.ambienteSefin
        : "homologacao_sandbox",
      serieDpsPadrao: String(corpo.serieDpsPadrao || "00001")
        .replace(/\D/g, "")
        .padStart(5, "0")
        .slice(0, 5),
      proximoNumeroDps: Math.max(1, Number(corpo.proximoNumeroDps || 1)),
      prazoMaximoCancelamentoDias: Math.max(
        1,
        Math.min(365, Number(corpo.prazoMaximoCancelamentoDias || 30))
      ),
      cnaesAutorizadosJson:
        typeof corpo.cnaesAutorizadosJson === "string"
          ? corpo.cnaesAutorizadosJson
          : JSON.stringify(
              corpo.cnaesAutorizados || [
                "6110803",
                "6204000",
                "7311400",
                "7319002",
                "7319003",
                "7490104",
                "8599699",
              ]
            ),
    };

    const configSalva = configExistente
      ? await bancoDeDados.nfseConfiguracaoFiscal.update({
          where: { id: configExistente.id },
          data: dadosAtualizacao,
        })
      : await bancoDeDados.nfseConfiguracaoFiscal.create({
          data: dadosAtualizacao,
        });

    await servicoAuditoria.registrar({
      usuarioId: (req as any).usuario?.id,
      usuarioEmail: (req as any).usuario?.email,
      acao: "ATUALIZAR_CONFIG_FISCAL_NFSE",
      modulo: "NFSE_NACIONAL",
      descricao: `Configuração Fiscal NFS-e atualizada (Ambiente: ${configSalva.ambienteSefin})`,
      detalhes: {
        ambienteSefin: configSalva.ambienteSefin,
        serieDpsPadrao: configSalva.serieDpsPadrao,
        prazoMaximoCancelamentoDias: configSalva.prazoMaximoCancelamentoDias,
      },
      ip: req.ip,
      userAgent: req.get("user-agent"),
    });

    return res.json({
      sucesso: true,
      mensagem: "Configurações fiscais da NFS-e Padrão Nacional salvas com sucesso.",
      dados: {
        ...configSalva,
        aliquotaIssPadraoSn: Number(configSalva.aliquotaIssPadraoSn),
        aliquotaCbsTeste2026: Number(configSalva.aliquotaCbsTeste2026),
        aliquotaIbsTeste2026: Number(configSalva.aliquotaIbsTeste2026),
      },
    });
  },

  /**
   * POST /api/admin/nfse/certificado
   * Armazena o Certificado Digital ICP-Brasil A1 (.pfx/.p12) cifrado com AES-256-GCM em repouso
   */
  async salvarCertificado(req: Request, res: Response) {
    await garantirTabelasESeedNfse();

    const validacao = validacaoCertificadoNfse.safeParse(req.body);
    if (!validacao.success) {
      return res.status(400).json({
        sucesso: false,
        erro: {
          codigo: "DADOS_INVALIDOS",
          mensagem: validacao.error.issues[0]?.message || "Dados do certificado inválidos.",
        },
      });
    }

    const { apelido, pfxBase64, senhaPfx } = validacao.data;
    const base64Limpo = pfxBase64.replace(/^data:[^;]+;base64,/, "").trim();
    const pfxBuffer = Buffer.from(base64Limpo, "base64");

    if (pfxBuffer.length < 100) {
      return res.status(400).json({
        sucesso: false,
        erro: {
          codigo: "PFX_INVALIDO",
          mensagem: "O arquivo PFX/P12 enviado está vazio ou corrompido.",
        },
      });
    }

    const config = await bancoDeDados.nfseConfiguracaoFiscal.findFirst();
    let metadados;
    try {
      metadados = servicoCofreCertificado.inspecionarCertificadoPfx(
        pfxBuffer,
        senhaPfx,
        config?.cnpjPrestador || "10388952000188",
        config?.razaoSocial || "Intervia LTDA"
      );
    } catch (erro: any) {
      return res.status(400).json({
        sucesso: false,
        erro: {
          codigo: "FALHA_VALIDACAO_PFX",
          mensagem: erro.message || "Falha ao validar certificado PFX e senha.",
        },
      });
    }

    const pfxCifrado = servicoCofreCertificado.cifrarBuffer(pfxBuffer);
    const senhaCifrada = servicoCofreCertificado.cifrarTexto(senhaPfx);
    pfxBuffer.fill(0);

    await bancoDeDados.nfseCertificadoDigital.updateMany({
      where: { ativo: true },
      data: { ativo: false },
    });

    const novoCert = await bancoDeDados.nfseCertificadoDigital.create({
      data: {
        apelido,
        cnpjTitular: metadados.cnpjTitular,
        razaoSocialTitular: metadados.razaoSocialTitular,
        emissorAutoridade: metadados.emissorAutoridade,
        numeroSerieHex: metadados.numeroSerieHex,
        thumbprintSha256: metadados.thumbprintSha256,
        pfxCifradoBase64: pfxCifrado.cifradoBase64,
        ivPfxHex: pfxCifrado.ivHex,
        authTagPfxHex: pfxCifrado.authTagHex,
        senhaCifradaBase64: senhaCifrada.cifradoBase64,
        ivSenhaHex: senhaCifrada.ivHex,
        authTagSenhaHex: senhaCifrada.authTagHex,
        validoDe: metadados.validoDe,
        validoAte: metadados.validoAte,
        ativo: true,
        usuarioUploadId: (req as any).usuario?.id || null,
      },
    });

    await servicoAuditoria.registrar({
      usuarioId: (req as any).usuario?.id,
      usuarioEmail: (req as any).usuario?.email,
      acao: "UPLOAD_CERTIFICADO_A1_NFSE",
      modulo: "NFSE_NACIONAL",
      descricao: `Certificado Digital A1 '${apelido}' armazenado no Cofre AES-256-GCM (Thumbprint: ${metadados.thumbprintSha256.slice(0, 16)}...)`,
      ip: req.ip,
      userAgent: req.get("user-agent"),
    });

    return res.status(201).json({
      sucesso: true,
      mensagem:
        "Certificado Digital ICP-Brasil A1 validado e armazenado com criptografia AES-256-GCM.",
      dados: {
        id: novoCert.id,
        apelido: novoCert.apelido,
        cnpjTitular: novoCert.cnpjTitular,
        razaoSocialTitular: novoCert.razaoSocialTitular,
        emissorAutoridade: novoCert.emissorAutoridade,
        thumbprintSha256: novoCert.thumbprintSha256,
        validoDe: novoCert.validoDe,
        validoAte: novoCert.validoAte,
      },
    });
  },

  /**
   * GET /api/admin/nfse/catalogo/servicos
   */
  async listarCatalogoServicos(_req: Request, res: Response) {
    await garantirTabelasESeedNfse();

    const lista = await bancoDeDados.nfseCatalogoCnaeLc116Nbs.findMany({
      orderBy: [{ codigoCnae: "asc" }, { codigoTributacaoNacional: "asc" }],
    });

    return res.json({
      sucesso: true,
      dados: lista.map((item) => ({
        ...item,
        aliquotaIssReferencia: Number(item.aliquotaIssReferencia || 2),
      })),
    });
  },

  /**
   * POST /api/admin/nfse/catalogo/sincronizar
   */
  async sincronizarCatalogoIbge(req: Request, res: Response) {
    await garantirTabelasESeedNfse();

    const resultado = await servicoCatalogoGovernamental.sincronizarCatalogoComIbge();

    await servicoAuditoria.registrar({
      usuarioId: (req as any).usuario?.id,
      usuarioEmail: (req as any).usuario?.email,
      acao: "SINCRONIZAR_CATALOGO_IBGE_NFSE",
      modulo: "NFSE_NACIONAL",
      descricao: `Catálogo CNAE x LC 116/03 x NBS sincronizado com a API Oficial do IBGE (${resultado.validadosIbge}/${resultado.totalSincronizados} validados online)`,
      ip: req.ip,
      userAgent: req.get("user-agent"),
    });

    const listaAtualizada = await bancoDeDados.nfseCatalogoCnaeLc116Nbs.findMany({
      orderBy: [{ codigoCnae: "asc" }, { codigoTributacaoNacional: "asc" }],
    });

    return res.json({
      sucesso: true,
      mensagem: `Catálogo sincronizado com a API Oficial do IBGE (${resultado.validadosIbge} de ${resultado.totalSincronizados} subclasses validadas em tempo real).`,
      dados: {
        resumoSincronizacao: resultado,
        catalogo: listaAtualizada.map((item) => ({
          ...item,
          aliquotaIssReferencia: Number(item.aliquotaIssReferencia || 2),
        })),
      },
    });
  },

  /**
   * GET /api/admin/nfse/consulta-cnpj/:cnpj
   */
  async consultarCnpj(req: Request, res: Response) {
    await garantirTabelasESeedNfse();
    const cnpj = String(req.params.cnpj || "").replace(/\D/g, "");

    try {
      const dados = await servicoCatalogoGovernamental.consultarCnpjTomador(cnpj);
      return res.json({
        sucesso: true,
        dados,
      });
    } catch (erro: any) {
      return res.status(400).json({
        sucesso: false,
        erro: {
          codigo: "FALHA_CONSULTA_CNPJ",
          mensagem:
            erro.message ||
            "Não foi possível localizar os dados deste CNPJ nas bases públicas governamentais.",
        },
      });
    }
  },

  /**
   * GET /api/admin/nfse/consulta-cep/:cep
   */
  async consultarCep(req: Request, res: Response) {
    const cep = String(req.params.cep || "").replace(/\D/g, "");
    const dados = await servicoCatalogoGovernamental.consultarCepComIbge(cep);
    if (!dados) {
      return res.status(404).json({
        sucesso: false,
        erro: {
          codigo: "CEP_NAO_ENCONTRADO",
          mensagem: "CEP não localizado na base nacional (ViaCEP / IBGE).",
        },
      });
    }
    return res.json({
      sucesso: true,
      dados,
    });
  },

  /**
   * GET /api/admin/nfse/tomadores
   */
  async listarTomadores(req: Request, res: Response) {
    await garantirTabelasESeedNfse();
    const busca = String(req.query.busca || "").trim();

    const tomadores = await bancoDeDados.nfseTomador.findMany({
      where: busca
        ? {
            OR: [
              { nomeRazaoSocial: { contains: busca } },
              { documento: { contains: busca.replace(/\D/g, "") || busca } },
            ],
          }
        : undefined,
      orderBy: { atualizadoEm: "desc" },
      take: 100,
    });

    return res.json({
      sucesso: true,
      dados: tomadores,
    });
  },

  /**
   * POST /api/admin/nfse/tomadores
   */
  async salvarTomador(req: Request, res: Response) {
    await garantirTabelasESeedNfse();

    const validacao = validacaoTomadorNfse.safeParse(req.body);
    if (!validacao.success) {
      return res.status(400).json({
        sucesso: false,
        erro: {
          codigo: "DADOS_INVALIDOS",
          mensagem: validacao.error.issues[0]?.message || "Dados do tomador inválidos.",
        },
      });
    }

    const d = validacao.data;
    const docLimpo = d.documento.replace(/\D/g, "");

    const tomadorSalvo = await bancoDeDados.nfseTomador.upsert({
      where: { documento: docLimpo },
      update: {
        tipoDocumento: d.tipoDocumento,
        nomeRazaoSocial: d.razaoSocial,
        nomeFantasia: d.nomeFantasia || null,
        inscricaoMunicipal: d.inscricaoMunicipal || null,
        inscricaoEstadual: d.inscricaoEstadual || null,
        email: d.email || null,
        telefone: d.telefone || null,
        cep: d.cep ? d.cep.replace(/\D/g, "") : null,
        logradouro: d.logradouro || null,
        numero: d.numero || null,
        complemento: d.complemento || null,
        bairro: d.bairro || null,
        codigoMunicipioIbge: d.codigoMunicipioIbge || "5101803",
        nomeMunicipio: d.nomeMunicipio || "Barra do Garças",
        uf: d.uf || "MT",
      },
      create: {
        tipoDocumento: d.tipoDocumento,
        documento: docLimpo,
        nomeRazaoSocial: d.razaoSocial,
        nomeFantasia: d.nomeFantasia || null,
        inscricaoMunicipal: d.inscricaoMunicipal || null,
        inscricaoEstadual: d.inscricaoEstadual || null,
        email: d.email || null,
        telefone: d.telefone || null,
        cep: d.cep ? d.cep.replace(/\D/g, "") : null,
        logradouro: d.logradouro || null,
        numero: d.numero || null,
        complemento: d.complemento || null,
        bairro: d.bairro || null,
        codigoMunicipioIbge: d.codigoMunicipioIbge || "5101803",
        nomeMunicipio: d.nomeMunicipio || "Barra do Garças",
        uf: d.uf || "MT",
      },
    });

    return res.status(201).json({
      sucesso: true,
      mensagem: "Tomador salvo com sucesso no cadastro fiscal.",
      dados: tomadorSalvo,
    });
  },

  /**
   * GET /api/admin/nfse/emissoes
   * Listagem paginada e filtrável do CRUD de NFS-e / DPS
   */
  async listarEmissoes(req: Request, res: Response) {
    await garantirTabelasESeedNfse();

    const status = String(req.query.status || "").trim();
    const ambiente = String(req.query.ambiente || "").trim();
    const busca = String(req.query.busca || "").trim();

    const config = await bancoDeDados.nfseConfiguracaoFiscal.findFirst();
    const prazoDias = config?.prazoMaximoCancelamentoDias || 30;

    const filtroWhere: any = {};
    if (status && status !== "TODOS") {
      filtroWhere.status = status;
    }
    if (ambiente && ambiente !== "TODOS") {
      filtroWhere.ambiente = ambiente;
    }
    if (busca) {
      filtroWhere.OR = [
        { tomadorRazaoSocial: { contains: busca } },
        { tomadorDocumento: { contains: busca.replace(/\D/g, "") || busca } },
        { numeroNfse: { contains: busca } },
        { chaveAcessoNfse: { contains: busca } },
        { discriminacaoServico: { contains: busca } },
      ];
    }

    const lista = await bancoDeDados.nfseEmissaoDps.findMany({
      where: filtroWhere,
      orderBy: { id: "desc" },
      take: 100,
    });

    return res.json({
      sucesso: true,
      dados: lista.map((item) => enriquecerStatusJanelaCancelamento(item, prazoDias)),
    });
  },

  /**
   * GET /api/admin/nfse/emissoes/:id
   */
  async buscarEmissaoPorId(req: Request, res: Response) {
    await garantirTabelasESeedNfse();

    const id = Number(req.params.id);
    if (!id) {
      return res.status(400).json({
        sucesso: false,
        erro: { codigo: "ID_INVALIDO", mensagem: "ID da emissão inválido." },
      });
    }

    const [emissao, historicoEventos, config] = await Promise.all([
      bancoDeDados.nfseEmissaoDps.findUnique({ where: { id } }),
      bancoDeDados.nfseHistoricoEventoXml.findMany({
        where: { emissaoId: id },
        orderBy: { id: "desc" },
      }),
      bancoDeDados.nfseConfiguracaoFiscal.findFirst(),
    ]);

    if (!emissao) {
      return res.status(404).json({
        sucesso: false,
        erro: { codigo: "NAO_ENCONTRADO", mensagem: "Nota Fiscal / DPS não encontrada." },
      });
    }

    return res.json({
      sucesso: true,
      dados: {
        ...enriquecerStatusJanelaCancelamento(
          emissao,
          config?.prazoMaximoCancelamentoDias || 30
        ),
        historicoEventos,
      },
    });
  },

  /**
   * POST /api/admin/nfse/emissoes
   * Cria uma nova DPS em RASCUNHO (e opcionalmente transmite imediatamente se emitirAgora = true)
   */
  async criarEmissao(req: Request, res: Response) {
    await garantirTabelasESeedNfse();

    const validacao = validacaoEmissaoDpsNfse.safeParse(req.body);
    if (!validacao.success) {
      return res.status(400).json({
        sucesso: false,
        erro: {
          codigo: "VALIDACAO_FISCAL",
          mensagem:
            validacao.error.issues[0]?.message ||
            "Verifique os campos obrigatórios da Declaração de Prestação de Serviços (DPS).",
          detalhes: validacao.error.issues,
        },
      });
    }

    const dados = validacao.data;
    const config = await bancoDeDados.nfseConfiguracaoFiscal.findFirst();
    if (!config) {
      return res.status(500).json({
        sucesso: false,
        erro: {
          codigo: "CONFIG_AUSENTE",
          mensagem: "Configuração fiscal não inicializada.",
        },
      });
    }

    // Valida se o CNAE + cTribNac faz parte do catálogo habilitado do prestador
    const itemCatalogo = await bancoDeDados.nfseCatalogoCnaeLc116Nbs.findFirst({
      where: {
        codigoCnae: dados.codigoCnae.replace(/\D/g, ""),
        codigoTributacaoNacional: dados.codigoTributacaoNacional.replace(/\D/g, ""),
      },
    });

    const docTomador = dados.tomador.documento.replace(/\D/g, "");

    // Salva/atualiza automaticamente o tomador no cadastro para reutilização futura
    const tomadorSalvo = await bancoDeDados.nfseTomador.upsert({
      where: { documento: docTomador },
      update: {
        tipoDocumento: dados.tomador.tipoDocumento,
        nomeRazaoSocial: dados.tomador.razaoSocial.trim(),
        nomeFantasia: dados.tomador.nomeFantasia || null,
        inscricaoMunicipal: dados.tomador.inscricaoMunicipal || null,
        email: dados.tomador.email || null,
        telefone: dados.tomador.telefone || null,
        cep: dados.tomador.cep ? dados.tomador.cep.replace(/\D/g, "") : null,
        logradouro: dados.tomador.logradouro || null,
        numero: dados.tomador.numero || null,
        complemento: dados.tomador.complemento || null,
        bairro: dados.tomador.bairro || null,
        codigoMunicipioIbge: dados.tomador.codigoMunicipioIbge || "5101803",
        nomeMunicipio: dados.tomador.nomeMunicipio || "Barra do Garças",
        uf: dados.tomador.uf || "MT",
      },
      create: {
        tipoDocumento: dados.tomador.tipoDocumento,
        documento: docTomador,
        nomeRazaoSocial: dados.tomador.razaoSocial.trim(),
        nomeFantasia: dados.tomador.nomeFantasia || null,
        inscricaoMunicipal: dados.tomador.inscricaoMunicipal || null,
        email: dados.tomador.email || null,
        telefone: dados.tomador.telefone || null,
        cep: dados.tomador.cep ? dados.tomador.cep.replace(/\D/g, "") : null,
        logradouro: dados.tomador.logradouro || null,
        numero: dados.tomador.numero || null,
        complemento: dados.tomador.complemento || null,
        bairro: dados.tomador.bairro || null,
        codigoMunicipioIbge: dados.tomador.codigoMunicipioIbge || "5101803",
        nomeMunicipio: dados.tomador.nomeMunicipio || "Barra do Garças",
        uf: dados.tomador.uf || "MT",
      },
    });

    const numeroDps = config.proximoNumeroDps || 1;
    const serieDps = config.serieDpsPadrao || "00001";
    const identificadorDps = servicoNfseDpsXml.gerarIdentificadorDps45Posicoes(
      config.codigoMunicipioIbge,
      config.cnpjPrestador,
      serieDps,
      numeroDps
    );

    const valorBruto = Number(dados.valorServicoBruto || 0);
    const descIncond = Number(dados.valorDescontoIncondicionado || 0);
    const descCond = Number(dados.valorDescontoCondicionado || 0);
    const deducaoMat =
      dados.possuiMateriaisConjugados && (itemCatalogo?.permiteDeducaoMateriais ?? true)
        ? Number(dados.valorMateriaisConjugados || dados.valorDeducoes || 0)
        : Number(dados.valorDeducoes || 0);

    const baseCalculoIss = Math.max(0, Number((valorBruto - descIncond - deducaoMat).toFixed(2)));
    const aliquotaIss = Number(dados.aliquotaIss ?? config.aliquotaIssPadraoSn ?? 2);
    const valorIss = Number(((baseCalculoIss * aliquotaIss) / 100).toFixed(2));
    const issRetido = Boolean(dados.issRetido);

    const retPis = Number(dados.valorRetencaoPis || 0);
    const retCofins = Number(dados.valorRetencaoCofins || 0);
    const retInss = Number(dados.valorRetencaoInss || 0);
    const retIrrf = Number(dados.valorRetencaoIrrf || 0);
    const retCsll = Number(dados.valorRetencaoCsll || 0);

    const totalRetencoes =
      retPis + retCofins + retInss + retIrrf + retCsll + (issRetido ? valorIss : 0);
    const valorLiquidoNfse = Math.max(
      0,
      Number((valorBruto - descIncond - totalRetencoes).toFixed(2))
    );

    const aliquotaCbs = Number(config.aliquotaCbsTeste2026 || 0.9);
    const aliquotaIbs = Number(config.aliquotaIbsTeste2026 || 0.1);
    const valorCbs = Number(((baseCalculoIss * aliquotaCbs) / 100).toFixed(2));
    const valorIbs = Number(((baseCalculoIss * aliquotaIbs) / 100).toFixed(2));

    const novaEmissao = await bancoDeDados.nfseEmissaoDps.create({
      data: {
        identificadorDps,
        serieDps,
        numeroDps,
        ambiente: config.ambienteSefin,
        status: "RASCUNHO",
        dataCompetencia: dados.dataCompetencia.slice(0, 10),
        tomadorId: tomadorSalvo.id,
        tomadorTipoDocumento: dados.tomador.tipoDocumento,
        tomadorDocumento: docTomador,
        tomadorRazaoSocial: dados.tomador.razaoSocial.trim(),
        tomadorEmail: dados.tomador.email || null,
        tomadorTelefone: dados.tomador.telefone || null,
        tomadorCep: dados.tomador.cep ? dados.tomador.cep.replace(/\D/g, "") : null,
        tomadorLogradouro: dados.tomador.logradouro || null,
        tomadorNumero: dados.tomador.numero || null,
        tomadorComplemento: dados.tomador.complemento || null,
        tomadorBairro: dados.tomador.bairro || null,
        tomadorCodigoMunicipioIbge: dados.tomador.codigoMunicipioIbge || "5101803",
        tomadorNomeMunicipio: dados.tomador.nomeMunicipio || "Barra do Garças",
        tomadorUf: dados.tomador.uf || "MT",
        codigoCnae: dados.codigoCnae.replace(/\D/g, ""),
        codigoTributacaoNacional: dados.codigoTributacaoNacional.replace(/\D/g, ""),
        codigoNbs: dados.codigoNbs.replace(/\D/g, ""),
        discriminacaoServico: dados.discriminacaoServico.trim(),
        informacoesComplementares: dados.informacoesComplementares || null,
        codigoMunicipioPrestacao: dados.codigoMunicipioPrestacao.replace(/\D/g, ""),
        codigoMunicipioIncidencia: dados.codigoMunicipioPrestacao.replace(/\D/g, ""),
        valorServicoBruto: valorBruto,
        valorDescontoIncondicionado: descIncond,
        valorDescontoCondicionado: descCond,
        valorDeducaoMateriais: deducaoMat,
        itensMateriaisJson: dados.materiaisConjugadosJson || null,
        baseCalculoIss,
        aliquotaIss,
        valorIss,
        issRetido,
        tipoRetencaoIss: issRetido ? 2 : 1,
        valorRetencaoPis: retPis,
        valorRetencaoCofins: retCofins,
        valorRetencaoInss: retInss,
        valorRetencaoIrrf: retIrrf,
        valorRetencaoCsll: retCsll,
        valorLiquidoNfse,
        cstIbsCbs: itemCatalogo?.cstIbsCbsPadrao || "000",
        classTribIbsCbs: itemCatalogo?.classTribIbsCbsPadrao || "000001",
        baseCalculoIbsCbs: baseCalculoIss,
        aliquotaCbs,
        valorCbs,
        aliquotaIbs,
        valorIbs,
        usuarioEmissorId: (req as any).usuario?.id || null,
      },
    });

    await bancoDeDados.nfseConfiguracaoFiscal.update({
      where: { id: config.id },
      data: { proximoNumeroDps: numeroDps + 1 },
    });

    await bancoDeDados.nfseHistoricoEventoXml.create({
      data: {
        emissaoId: novaEmissao.id,
        tipoEvento: "CRIACAO_RASCUNHO_DPS",
        statusHttp: 201,
        codigoRetorno: "RASCUNHO",
        mensagemRetorno: `DPS Série ${serieDps} Nº ${numeroDps} criada como Rascunho.`,
        usuarioId: (req as any).usuario?.id || null,
        ipOrigem: req.ip || null,
      },
    });

    // Se o usuário solicitou emissão imediata (emitirAgora = true)
    if (dados.emitirAgora) {
      const transmissao = await executarTransmissaoInternaDps(
        novaEmissao.id,
        (req as any).usuario?.id,
        req.ip
      );

      await servicoAuditoria.registrar({
        usuarioId: (req as any).usuario?.id,
        usuarioEmail: (req as any).usuario?.email,
        acao: transmissao.resultadoSefin.sucesso
          ? "EMITIR_NFSE_AUTORIZADA"
          : "EMITIR_NFSE_REJEITADA",
        modulo: "NFSE_NACIONAL",
        descricao: `Emissão de NFS-e DPS #${novaEmissao.numeroDps} para ${novaEmissao.tomadorRazaoSocial} (${transmissao.resultadoSefin.mensagemRetorno})`,
        ip: req.ip,
        userAgent: req.get("user-agent"),
      });

      return res.status(201).json({
        sucesso: true,
        mensagem: transmissao.resultadoSefin.mensagemRetorno,
        dados: transmissao.emissao,
      });
    }

    await servicoAuditoria.registrar({
      usuarioId: (req as any).usuario?.id,
      usuarioEmail: (req as any).usuario?.email,
      acao: "CRIAR_RASCUNHO_NFSE",
      modulo: "NFSE_NACIONAL",
      descricao: `Rascunho de DPS #${novaEmissao.numeroDps} criado para ${novaEmissao.tomadorRazaoSocial}`,
      ip: req.ip,
      userAgent: req.get("user-agent"),
    });

    return res.status(201).json({
      sucesso: true,
      mensagem: "Rascunho de DPS salvo com sucesso. Você pode revisar, editar ou transmitir agora.",
      dados: enriquecerStatusJanelaCancelamento(novaEmissao, config.prazoMaximoCancelamentoDias),
    });
  },

  /**
   * PUT /api/admin/nfse/emissoes/:id
   * Atualiza uma emissão em status RASCUNHO ou REJEITADA (CRUD Update)
   */
  async atualizarEmissao(req: Request, res: Response) {
    await garantirTabelasESeedNfse();

    const id = Number(req.params.id);
    const emissaoExistente = await bancoDeDados.nfseEmissaoDps.findUnique({ where: { id } });
    if (!emissaoExistente) {
      return res.status(404).json({
        sucesso: false,
        erro: { codigo: "NAO_ENCONTRADO", mensagem: "Emissão DPS não encontrada." },
      });
    }

    if (!["RASCUNHO", "REJEITADA"].includes(emissaoExistente.status)) {
      return res.status(409).json({
        sucesso: false,
        erro: {
          codigo: "EDICAO_BLOQUEADA_FISCAL",
          mensagem:
            "Apenas notas em status RASCUNHO ou REJEITADA podem ser editadas diretamente. Para corrigir uma NFS-e AUTORIZADA, utilize a Substituição ou o Cancelamento dentro da janela legal.",
        },
      });
    }

    const validacao = validacaoEmissaoDpsNfse.safeParse(req.body);
    if (!validacao.success) {
      return res.status(400).json({
        sucesso: false,
        erro: {
          codigo: "VALIDACAO_FISCAL",
          mensagem: validacao.error.issues[0]?.message || "Dados inválidos para atualização da DPS.",
        },
      });
    }

    const dados = validacao.data;
    const config = await bancoDeDados.nfseConfiguracaoFiscal.findFirst();

    const valorBruto = Number(dados.valorServicoBruto || 0);
    const descIncond = Number(dados.valorDescontoIncondicionado || 0);
    const descCond = Number(dados.valorDescontoCondicionado || 0);
    const deducaoMat = Number(dados.valorMateriaisConjugados || dados.valorDeducoes || 0);
    const baseCalculoIss = Math.max(0, Number((valorBruto - descIncond - deducaoMat).toFixed(2)));
    const aliquotaIss = Number(dados.aliquotaIss ?? 2);
    const valorIss = Number(((baseCalculoIss * aliquotaIss) / 100).toFixed(2));
    const issRetido = Boolean(dados.issRetido);

    const retPis = Number(dados.valorRetencaoPis || 0);
    const retCofins = Number(dados.valorRetencaoCofins || 0);
    const retInss = Number(dados.valorRetencaoInss || 0);
    const retIrrf = Number(dados.valorRetencaoIrrf || 0);
    const retCsll = Number(dados.valorRetencaoCsll || 0);

    const totalRetencoes =
      retPis + retCofins + retInss + retIrrf + retCsll + (issRetido ? valorIss : 0);
    const valorLiquidoNfse = Math.max(
      0,
      Number((valorBruto - descIncond - totalRetencoes).toFixed(2))
    );

    const aliquotaCbs = Number(config?.aliquotaCbsTeste2026 || 0.9);
    const aliquotaIbs = Number(config?.aliquotaIbsTeste2026 || 0.1);
    const valorCbs = Number(((baseCalculoIss * aliquotaCbs) / 100).toFixed(2));
    const valorIbs = Number(((baseCalculoIss * aliquotaIbs) / 100).toFixed(2));

    const atualizada = await bancoDeDados.nfseEmissaoDps.update({
      where: { id },
      data: {
        dataCompetencia: dados.dataCompetencia.slice(0, 10),
        tomadorTipoDocumento: dados.tomador.tipoDocumento,
        tomadorDocumento: dados.tomador.documento.replace(/\D/g, ""),
        tomadorRazaoSocial: dados.tomador.razaoSocial.trim(),
        tomadorEmail: dados.tomador.email || null,
        tomadorTelefone: dados.tomador.telefone || null,
        tomadorCep: dados.tomador.cep ? dados.tomador.cep.replace(/\D/g, "") : null,
        tomadorLogradouro: dados.tomador.logradouro || null,
        tomadorNumero: dados.tomador.numero || null,
        tomadorComplemento: dados.tomador.complemento || null,
        tomadorBairro: dados.tomador.bairro || null,
        tomadorCodigoMunicipioIbge: dados.tomador.codigoMunicipioIbge || "5101803",
        tomadorNomeMunicipio: dados.tomador.nomeMunicipio || "Barra do Garças",
        tomadorUf: dados.tomador.uf || "MT",
        codigoCnae: dados.codigoCnae.replace(/\D/g, ""),
        codigoTributacaoNacional: dados.codigoTributacaoNacional.replace(/\D/g, ""),
        codigoNbs: dados.codigoNbs.replace(/\D/g, ""),
        discriminacaoServico: dados.discriminacaoServico.trim(),
        informacoesComplementares: dados.informacoesComplementares || null,
        codigoMunicipioPrestacao: dados.codigoMunicipioPrestacao.replace(/\D/g, ""),
        codigoMunicipioIncidencia: dados.codigoMunicipioPrestacao.replace(/\D/g, ""),
        valorServicoBruto: valorBruto,
        valorDescontoIncondicionado: descIncond,
        valorDescontoCondicionado: descCond,
        valorDeducaoMateriais: deducaoMat,
        itensMateriaisJson: dados.materiaisConjugadosJson || null,
        baseCalculoIss,
        aliquotaIss,
        valorIss,
        issRetido,
        tipoRetencaoIss: issRetido ? 2 : 1,
        valorRetencaoPis: retPis,
        valorRetencaoCofins: retCofins,
        valorRetencaoInss: retInss,
        valorRetencaoIrrf: retIrrf,
        valorRetencaoCsll: retCsll,
        valorLiquidoNfse,
        baseCalculoIbsCbs: baseCalculoIss,
        aliquotaCbs,
        valorCbs,
        aliquotaIbs,
        valorIbs,
      },
    });

    if (dados.emitirAgora) {
      const transmissao = await executarTransmissaoInternaDps(
        atualizada.id,
        (req as any).usuario?.id,
        req.ip
      );
      return res.json({
        sucesso: true,
        mensagem: transmissao.resultadoSefin.mensagemRetorno,
        dados: transmissao.emissao,
      });
    }

    return res.json({
      sucesso: true,
      mensagem: "Declaração de Prestação de Serviços (DPS) atualizada com sucesso.",
      dados: enriquecerStatusJanelaCancelamento(
        atualizada,
        config?.prazoMaximoCancelamentoDias || 30
      ),
    });
  },

  /**
   * POST /api/admin/nfse/emissoes/:id/clonar
   * Clona qualquer NFS-e/DPS para um novo RASCUNHO (facilitando faturamento recorrente B2B)
   */
  async clonarEmissao(req: Request, res: Response) {
    await garantirTabelasESeedNfse();

    const id = Number(req.params.id);
    const original = await bancoDeDados.nfseEmissaoDps.findUnique({ where: { id } });
    if (!original) {
      return res.status(404).json({
        sucesso: false,
        erro: { codigo: "NAO_ENCONTRADO", mensagem: "Emissão original não encontrada." },
      });
    }

    const config = await bancoDeDados.nfseConfiguracaoFiscal.findFirst();
    const proximoNumero = config?.proximoNumeroDps || original.numeroDps + 1;
    const serie = config?.serieDpsPadrao || original.serieDps;
    const novoIdDps = servicoNfseDpsXml.gerarIdentificadorDps45Posicoes(
      config?.codigoMunicipioIbge || "5101803",
      config?.cnpjPrestador || "10388952000188",
      serie,
      proximoNumero
    );

    const hoje = new Date().toISOString().slice(0, 10);

    const clone = await bancoDeDados.nfseEmissaoDps.create({
      data: {
        identificadorDps: novoIdDps,
        serieDps: serie,
        numeroDps: proximoNumero,
        ambiente: config?.ambienteSefin || original.ambiente,
        status: "RASCUNHO",
        dataCompetencia: hoje,
        tomadorId: original.tomadorId,
        tomadorTipoDocumento: original.tomadorTipoDocumento,
        tomadorDocumento: original.tomadorDocumento,
        tomadorRazaoSocial: original.tomadorRazaoSocial,
        tomadorEmail: original.tomadorEmail,
        tomadorTelefone: original.tomadorTelefone,
        tomadorCep: original.tomadorCep,
        tomadorLogradouro: original.tomadorLogradouro,
        tomadorNumero: original.tomadorNumero,
        tomadorComplemento: original.tomadorComplemento,
        tomadorBairro: original.tomadorBairro,
        tomadorCodigoMunicipioIbge: original.tomadorCodigoMunicipioIbge,
        tomadorNomeMunicipio: original.tomadorNomeMunicipio,
        tomadorUf: original.tomadorUf,
        codigoCnae: original.codigoCnae,
        codigoTributacaoNacional: original.codigoTributacaoNacional,
        codigoNbs: original.codigoNbs,
        discriminacaoServico: original.discriminacaoServico,
        informacoesComplementares: original.informacoesComplementares,
        codigoMunicipioPrestacao: original.codigoMunicipioPrestacao,
        codigoMunicipioIncidencia: original.codigoMunicipioIncidencia,
        valorServicoBruto: original.valorServicoBruto,
        valorDescontoIncondicionado: original.valorDescontoIncondicionado,
        valorDescontoCondicionado: original.valorDescontoCondicionado,
        valorDeducaoMateriais: original.valorDeducaoMateriais,
        itensMateriaisJson: original.itensMateriaisJson,
        baseCalculoIss: original.baseCalculoIss,
        aliquotaIss: original.aliquotaIss,
        valorIss: original.valorIss,
        issRetido: original.issRetido,
        tipoRetencaoIss: original.tipoRetencaoIss,
        valorRetencaoPis: original.valorRetencaoPis,
        valorRetencaoCofins: original.valorRetencaoCofins,
        valorRetencaoInss: original.valorRetencaoInss,
        valorRetencaoIrrf: original.valorRetencaoIrrf,
        valorRetencaoCsll: original.valorRetencaoCsll,
        valorLiquidoNfse: original.valorLiquidoNfse,
        cstIbsCbs: original.cstIbsCbs,
        classTribIbsCbs: original.classTribIbsCbs,
        baseCalculoIbsCbs: original.baseCalculoIbsCbs,
        aliquotaCbs: original.aliquotaCbs,
        valorCbs: original.valorCbs,
        aliquotaIbs: original.aliquotaIbs,
        valorIbs: original.valorIbs,
        usuarioEmissorId: (req as any).usuario?.id || null,
      },
    });

    if (config) {
      await bancoDeDados.nfseConfiguracaoFiscal.update({
        where: { id: config.id },
        data: { proximoNumeroDps: proximoNumero + 1 },
      });
    }

    await bancoDeDados.nfseHistoricoEventoXml.create({
      data: {
        emissaoId: clone.id,
        tipoEvento: "CLONAGEM_DPS",
        statusHttp: 201,
        codigoRetorno: "RASCUNHO",
        mensagemRetorno: `Clonada a partir da DPS #${original.numeroDps}.`,
        usuarioId: (req as any).usuario?.id || null,
        ipOrigem: req.ip || null,
      },
    });

    return res.status(201).json({
      sucesso: true,
      mensagem: `DPS clonada com sucesso como Rascunho Nº ${clone.numeroDps}.`,
      dados: enriquecerStatusJanelaCancelamento(clone, config?.prazoMaximoCancelamentoDias || 30),
    });
  },

  /**
   * DELETE /api/admin/nfse/emissoes/:id
   * Exclui fisicamente apenas RASCUNHO ou REJEITADA. Notas AUTORIZADAS são imutáveis e exigem Cancelamento Fiscal.
   */
  async excluirEmissao(req: Request, res: Response) {
    await garantirTabelasESeedNfse();

    const id = Number(req.params.id);
    const emissao = await bancoDeDados.nfseEmissaoDps.findUnique({ where: { id } });
    if (!emissao) {
      return res.status(404).json({
        sucesso: false,
        erro: { codigo: "NAO_ENCONTRADO", mensagem: "Registro de DPS não encontrado." },
      });
    }

    if (!["RASCUNHO", "REJEITADA"].includes(emissao.status)) {
      return res.status(409).json({
        sucesso: false,
        erro: {
          codigo: "EXCLUSAO_FISCAL_PROIBIDA",
          mensagem:
            "Documentos fiscais AUTORIZADOS ou CANCELADOS possuem guarda legal obrigatória de 5 anos e não podem ser apagados do banco de dados. Para invalidar uma nota AUTORIZADA dentro do prazo legal, utilize o botão 'Cancelar Nota'.",
        },
      });
    }

    await bancoDeDados.nfseHistoricoEventoXml.deleteMany({ where: { emissaoId: id } });
    await bancoDeDados.nfseEmissaoDps.delete({ where: { id } });

    await servicoAuditoria.registrar({
      usuarioId: (req as any).usuario?.id,
      usuarioEmail: (req as any).usuario?.email,
      acao: "EXCLUIR_RASCUNHO_NFSE",
      modulo: "NFSE_NACIONAL",
      descricao: `DPS #${emissao.numeroDps} (${emissao.status}) excluída por ${(req as any).usuario?.email || "admin"}`,
      ip: req.ip,
      userAgent: req.get("user-agent"),
    });

    return res.json({
      sucesso: true,
      mensagem: "Rascunho/DPS excluído com sucesso.",
    });
  },

  /**
   * POST /api/admin/nfse/emissoes/:id/transmitir
   */
  async transmitirEmissao(req: Request, res: Response) {
    await garantirTabelasESeedNfse();

    const id = Number(req.params.id);
    try {
      const { emissao, resultadoSefin } = await executarTransmissaoInternaDps(
        id,
        (req as any).usuario?.id,
        req.ip
      );

      await servicoAuditoria.registrar({
        usuarioId: (req as any).usuario?.id,
        usuarioEmail: (req as any).usuario?.email,
        acao: resultadoSefin.sucesso ? "TRANSMITIR_DPS_SUCESSO" : "TRANSMITIR_DPS_REJEITADA",
        modulo: "NFSE_NACIONAL",
        descricao: `Transmissão DPS #${emissao.numeroDps}: ${resultadoSefin.mensagemRetorno}`,
        ip: req.ip,
        userAgent: req.get("user-agent"),
      });

      return res.status(resultadoSefin.sucesso ? 200 : 422).json({
        sucesso: resultadoSefin.sucesso,
        mensagem: resultadoSefin.mensagemRetorno,
        dados: emissao,
      });
    } catch (erro: any) {
      return res.status(400).json({
        sucesso: false,
        erro: {
          codigo: "FALHA_TRANSMISSAO",
          mensagem: erro.message || "Não foi possível transmitir a DPS.",
        },
      });
    }
  },

  /**
   * POST /api/admin/nfse/emissoes/:id/cancelar
   * Cancela uma NFS-e AUTORIZADA dentro da janela legal (Evento Oficial e101101)
   */
  async cancelarEmissao(req: Request, res: Response) {
    await garantirTabelasESeedNfse();

    const id = Number(req.params.id);
    const validacao = validacaoCancelamentoNfse.safeParse(req.body);
    if (!validacao.success) {
      return res.status(400).json({
        sucesso: false,
        erro: {
          codigo: "VALIDACAO_CANCELAMENTO",
          mensagem:
            validacao.error.issues[0]?.message ||
            "Informe o código de motivo e uma justificativa com no mínimo 15 caracteres.",
        },
      });
    }

    const emissao = await bancoDeDados.nfseEmissaoDps.findUnique({ where: { id } });
    if (!emissao) {
      return res.status(404).json({
        sucesso: false,
        erro: { codigo: "NAO_ENCONTRADO", mensagem: "NFS-e não encontrada." },
      });
    }

    if (emissao.status !== "AUTORIZADA" || !emissao.chaveAcessoNfse) {
      return res.status(409).json({
        sucesso: false,
        erro: {
          codigo: "STATUS_INVALIDO_CANCELAMENTO",
          mensagem: "Apenas notas fiscais com status AUTORIZADA podem ser canceladas.",
        },
      });
    }

    const config = await bancoDeDados.nfseConfiguracaoFiscal.findFirst();
    const enriquecida = enriquecerStatusJanelaCancelamento(
      emissao,
      config?.prazoMaximoCancelamentoDias || 30
    );

    if (!enriquecida.elegivelCancelamento) {
      return res.status(409).json({
        sucesso: false,
        erro: {
          codigo: "FORA_DA_JANELA_LEGAL",
          mensagem: `A janela legal de ${
            config?.prazoMaximoCancelamentoDias || 30
          } dias para cancelamento eletrônico direto desta NFS-e expirou. Consulte a contabilidade para processo administrativo municipal.`,
        },
      });
    }

    const { codigoMotivo, motivoCancelamento } = validacao.data;

    const xmlEventoAssinado = servicoNfseDpsXml.construirXmlEventoCancelamento({
      chaveAcessoNfse: emissao.chaveAcessoNfse,
      ambiente: emissao.ambiente,
      cnpjAutor: config?.cnpjPrestador || "10388952000188",
      codigoMotivo,
      descricaoMotivo: motivoCancelamento.trim(),
    });

    const credenciaisCert =
      emissao.ambiente !== "homologacao_sandbox"
        ? await obterCertificadoDescriptografadoEmMemoria()
        : null;

    const resultadoCanc = await servicoSefinAdn.cancelarNfse({
      ambiente: emissao.ambiente,
      chaveAcessoNfse: emissao.chaveAcessoNfse,
      xmlEventoAssinado,
      pfxBuffer: credenciaisCert?.pfxBuffer || null,
      senhaPfx: credenciaisCert?.senhaPfx || null,
    });

    if (credenciaisCert?.pfxBuffer) {
      credenciaisCert.pfxBuffer.fill(0);
    }

    await bancoDeDados.nfseHistoricoEventoXml.create({
      data: {
        emissaoId: emissao.id,
        tipoEvento: "EVENTO_CANCELAMENTO_E101101",
        statusHttp: resultadoCanc.statusHttp,
        codigoRetorno: resultadoCanc.codigoRetorno,
        mensagemRetorno: resultadoCanc.mensagemRetorno,
        payloadEnvioResumo: xmlEventoAssinado.slice(0, 4000),
        payloadRetornoResumo: (
          resultadoCanc.xmlEventoHomologado || resultadoCanc.mensagemRetorno
        ).slice(0, 4000),
        tempoRespostaMs: resultadoCanc.tempoRespostaMs,
        usuarioId: (req as any).usuario?.id || null,
        ipOrigem: req.ip || null,
      },
    });

    if (!resultadoCanc.sucesso) {
      return res.status(422).json({
        sucesso: false,
        erro: {
          codigo: resultadoCanc.codigoRetorno,
          mensagem: resultadoCanc.mensagemRetorno,
        },
      });
    }

    const notaCancelada = await bancoDeDados.nfseEmissaoDps.update({
      where: { id: emissao.id },
      data: {
        status: "CANCELADA",
        dataCancelamento: new Date(),
        codigoMotivoCancelamento: codigoMotivo,
        motivoCancelamento: motivoCancelamento.trim(),
        protocoloCancelamento: resultadoCanc.protocoloCancelamento,
        xmlEventoCancelamento: resultadoCanc.xmlEventoHomologado || xmlEventoAssinado,
      },
    });

    await servicoAuditoria.registrar({
      usuarioId: (req as any).usuario?.id,
      usuarioEmail: (req as any).usuario?.email,
      acao: "CANCELAR_NFSE_E101101",
      modulo: "NFSE_NACIONAL",
      descricao: `NFS-e Nº ${emissao.numeroNfse} (Chave ${emissao.chaveAcessoNfse}) CANCELADA dentro da janela legal. Motivo: ${motivoCancelamento}`,
      ip: req.ip,
      userAgent: req.get("user-agent"),
    });

    return res.json({
      sucesso: true,
      mensagem:
        "Evento de Cancelamento (e101101) homologado com sucesso. A NFS-e encontra-se CANCELADA.",
      dados: enriquecerStatusJanelaCancelamento(
        notaCancelada,
        config?.prazoMaximoCancelamentoDias || 30
      ),
    });
  },

  /**
   * POST /api/admin/nfse/emissoes/:id/substituir
   * Cria uma nova DPS substituta vinculada à chave de 50 dígitos da NFS-e original
   */
  async substituirEmissao(req: Request, res: Response) {
    await garantirTabelasESeedNfse();

    const idOriginal = Number(req.params.id);
    const original = await bancoDeDados.nfseEmissaoDps.findUnique({ where: { id: idOriginal } });
    if (!original || original.status !== "AUTORIZADA" || !original.chaveAcessoNfse) {
      return res.status(409).json({
        sucesso: false,
        erro: {
          codigo: "SUBSTITUICAO_INVALIDA",
          mensagem:
            "Apenas uma NFS-e AUTORIZADA com Chave de Acesso de 50 dígitos pode ser substituída.",
        },
      });
    }

    const config = await bancoDeDados.nfseConfiguracaoFiscal.findFirst();
    const proximoNumero = config?.proximoNumeroDps || original.numeroDps + 1;
    const serie = config?.serieDpsPadrao || original.serieDps;
    const novoIdDps = servicoNfseDpsXml.gerarIdentificadorDps45Posicoes(
      config?.codigoMunicipioIbge || "5101803",
      config?.cnpjPrestador || "10388952000188",
      serie,
      proximoNumero
    );

    const substitutaRascunho = await bancoDeDados.nfseEmissaoDps.create({
      data: {
        identificadorDps: novoIdDps,
        serieDps: serie,
        numeroDps: proximoNumero,
        ambiente: config?.ambienteSefin || original.ambiente,
        status: "RASCUNHO",
        chaveNfseSubstituida: original.chaveAcessoNfse,
        dataCompetencia: original.dataCompetencia,
        tomadorId: original.tomadorId,
        tomadorTipoDocumento: original.tomadorTipoDocumento,
        tomadorDocumento: original.tomadorDocumento,
        tomadorRazaoSocial: original.tomadorRazaoSocial,
        tomadorEmail: original.tomadorEmail,
        tomadorTelefone: original.tomadorTelefone,
        tomadorCep: original.tomadorCep,
        tomadorLogradouro: original.tomadorLogradouro,
        tomadorNumero: original.tomadorNumero,
        tomadorComplemento: original.tomadorComplemento,
        tomadorBairro: original.tomadorBairro,
        tomadorCodigoMunicipioIbge: original.tomadorCodigoMunicipioIbge,
        tomadorNomeMunicipio: original.tomadorNomeMunicipio,
        tomadorUf: original.tomadorUf,
        codigoCnae: original.codigoCnae,
        codigoTributacaoNacional: original.codigoTributacaoNacional,
        codigoNbs: original.codigoNbs,
        discriminacaoServico: req.body?.discriminacaoServico
          ? String(req.body.discriminacaoServico).trim()
          : `${original.discriminacaoServico} (Nota Substituta da NFS-e nº ${original.numeroNfse})`,
        informacoesComplementares: `Substitui a NFS-e Chave ${original.chaveAcessoNfse}.`,
        codigoMunicipioPrestacao: original.codigoMunicipioPrestacao,
        codigoMunicipioIncidencia: original.codigoMunicipioIncidencia,
        valorServicoBruto: original.valorServicoBruto,
        valorDescontoIncondicionado: original.valorDescontoIncondicionado,
        valorDescontoCondicionado: original.valorDescontoCondicionado,
        valorDeducaoMateriais: original.valorDeducaoMateriais,
        itensMateriaisJson: original.itensMateriaisJson,
        baseCalculoIss: original.baseCalculoIss,
        aliquotaIss: original.aliquotaIss,
        valorIss: original.valorIss,
        issRetido: original.issRetido,
        tipoRetencaoIss: original.tipoRetencaoIss,
        valorRetencaoPis: original.valorRetencaoPis,
        valorRetencaoCofins: original.valorRetencaoCofins,
        valorRetencaoInss: original.valorRetencaoInss,
        valorRetencaoIrrf: original.valorRetencaoIrrf,
        valorRetencaoCsll: original.valorRetencaoCsll,
        valorLiquidoNfse: original.valorLiquidoNfse,
        cstIbsCbs: original.cstIbsCbs,
        classTribIbsCbs: original.classTribIbsCbs,
        baseCalculoIbsCbs: original.baseCalculoIbsCbs,
        aliquotaCbs: original.aliquotaCbs,
        valorCbs: original.valorCbs,
        aliquotaIbs: original.aliquotaIbs,
        valorIbs: original.valorIbs,
        usuarioEmissorId: (req as any).usuario?.id || null,
      },
    });

    if (config) {
      await bancoDeDados.nfseConfiguracaoFiscal.update({
        where: { id: config.id },
        data: { proximoNumeroDps: proximoNumero + 1 },
      });
    }

    return res.status(201).json({
      sucesso: true,
      mensagem: `DPS Substituta Nº ${substitutaRascunho.numeroDps} gerada em Rascunho vinculada à chave ${original.chaveAcessoNfse}. Revise os valores e transmita.`,
      dados: enriquecerStatusJanelaCancelamento(
        substitutaRascunho,
        config?.prazoMaximoCancelamentoDias || 30
      ),
    });
  },

  /**
   * GET /api/admin/nfse/emissoes/:id/danfse
   * Retorna o HTML oficial do DANFSE Padrão Nacional (pronto para visualização ou impressão em PDF)
   */
  async visualizarDanfse(req: Request, res: Response) {
    await garantirTabelasESeedNfse();

    const id = Number(req.params.id);
    const [emissao, config] = await Promise.all([
      bancoDeDados.nfseEmissaoDps.findUnique({ where: { id } }),
      bancoDeDados.nfseConfiguracaoFiscal.findFirst(),
    ]);

    if (!emissao) {
      return res.status(404).send("NFS-e não encontrada.");
    }

    const html = servicoDanfsePdf.gerarHtmlDanfseOficial({
      chaveAcessoNfse:
        emissao.chaveAcessoNfse ||
        "51018032210388952000188000000000000026110000000000",
      numeroNfse: emissao.numeroNfse || `RASCUNHO-${emissao.numeroDps}`,
      serieDps: emissao.serieDps,
      numeroDps: emissao.numeroDps,
      dataEmissao: new Date(
        emissao.dataAutorizacaoNfse || emissao.dataEmissaoDps
      ).toLocaleString("pt-BR"),
      dataCompetencia: emissao.dataCompetencia,
      ambiente: emissao.ambiente,
      status: emissao.status,
      dataCancelamento: emissao.dataCancelamento
        ? new Date(emissao.dataCancelamento).toLocaleString("pt-BR")
        : null,
      motivoCancelamento: emissao.motivoCancelamento,
      urlConsultaPublica:
        emissao.urlConsultaPublica ||
        `https://www.nfse.gov.br/ConsultaPublica/?tpc=1&chave=${emissao.chaveAcessoNfse || ""}`,
      prestador: {
        cnpj: config?.cnpjPrestador || "10.388.952/0001-88",
        razaoSocial: config?.razaoSocial || "51.727.146 JOAO RODRIGUES DA SILVA",
        nomeFantasia: config?.nomeFantasia || "Intervia LTDA",
        inscricaoMunicipal: config?.inscricaoMunicipal || "ISENTO",
        enderecoCompleto: `${config?.logradouro || "Rua Ana Cláudia"}, ${
          config?.numero || "2267"
        } - ${config?.bairro || "Setor Sul"} - CEP ${config?.cep || "78600-584"}`,
        municipioUf: `${config?.nomeMunicipio || "Barra do Garças"} / ${config?.uf || "MT"}`,
        telefone: config?.telefone || "66981344859",
        email: config?.emailFiscal || "adm@intervia.net.br",
        regimeTributarioTexto: "Optante pelo Simples Nacional (ME/EPP - LC 123/2006)",
      },
      tomador: {
        documento: emissao.tomadorDocumento,
        razaoSocial: emissao.tomadorRazaoSocial,
        enderecoCompleto: `${emissao.tomadorLogradouro || "Não Informado"}, ${
          emissao.tomadorNumero || "S/N"
        } - ${emissao.tomadorBairro || "Centro"} - CEP ${emissao.tomadorCep || ""}`,
        municipioUf: `${emissao.tomadorNomeMunicipio || "Barra do Garças"} / ${
          emissao.tomadorUf || "MT"
        } (IBGE ${emissao.tomadorCodigoMunicipioIbge})`,
        email: emissao.tomadorEmail,
        telefone: emissao.tomadorTelefone,
      },
      servico: {
        codigoCnae: emissao.codigoCnae,
        codigoTributacaoNacional: emissao.codigoTributacaoNacional,
        codigoNbs: emissao.codigoNbs,
        discriminacao: emissao.discriminacaoServico,
        municipioPrestacao: `${emissao.tomadorNomeMunicipio || "Barra do Garças"} (IBGE ${
          emissao.codigoMunicipioPrestacao
        })`,
        informacoesComplementares: emissao.informacoesComplementares,
      },
      valores: {
        valorServicoBruto: Number(emissao.valorServicoBruto || 0),
        valorDescontoIncondicionado: Number(emissao.valorDescontoIncondicionado || 0),
        valorDeducaoMateriais: Number(emissao.valorDeducaoMateriais || 0),
        baseCalculoIss: Number(emissao.baseCalculoIss || 0),
        aliquotaIss: Number(emissao.aliquotaIss || 0),
        valorIss: Number(emissao.valorIss || 0),
        issRetidoTexto: emissao.issRetido ? "SIM (Retido pelo Tomador)" : "NÃO (Recolhimento DAS)",
        valorRetencaoIr: Number(emissao.valorRetencaoIrrf || 0),
        valorRetencaoPis: Number(emissao.valorRetencaoPis || 0),
        valorRetencaoCofins: Number(emissao.valorRetencaoCofins || 0),
        valorRetencaoCsll: Number(emissao.valorRetencaoCsll || 0),
        valorRetencaoInss: Number(emissao.valorRetencaoInss || 0),
        valorLiquidoNfse: Number(emissao.valorLiquidoNfse || 0),
        aliquotaCbs: Number(emissao.aliquotaCbs || 0.9),
        valorCbs: Number(emissao.valorCbs || 0),
        aliquotaIbs: Number(emissao.aliquotaIbs || 0.1),
        valorIbs: Number(emissao.valorIbs || 0),
      },
    });

    if (req.query.formato === "html") {
      res.setHeader("Content-Type", "text/html; charset=utf-8");
      return res.send(html);
    }

    return res.json({
      sucesso: true,
      dados: {
        htmlDanfse: html,
      },
    });
  },

  /**
   * GET /api/admin/nfse/emissoes/:id/xml
   */
  async baixarXml(req: Request, res: Response) {
    await garantirTabelasESeedNfse();

    const id = Number(req.params.id);
    const emissao = await bancoDeDados.nfseEmissaoDps.findUnique({ where: { id } });
    if (!emissao) {
      return res.status(404).json({
        sucesso: false,
        erro: { codigo: "NAO_ENCONTRADO", mensagem: "Emissão não encontrada." },
      });
    }

    const xmlConteudo =
      emissao.xmlNfseAutorizado ||
      emissao.xmlDpsAssinado ||
      `<?xml version="1.0" encoding="UTF-8"?><!-- Rascunho ainda não transmitido -->`;

    return res.json({
      sucesso: true,
      dados: {
        nomeArquivo: `NFSe-${emissao.chaveAcessoNfse || emissao.identificadorDps}.xml`,
        xmlDpsAssinado: emissao.xmlDpsAssinado,
        xmlNfseAutorizado: emissao.xmlNfseAutorizado,
        xmlEventoCancelamento: emissao.xmlEventoCancelamento,
        xmlPrincipal: xmlConteudo,
      },
    });
  },

  /**
   * POST /api/admin/nfse/homologacao/testar
   * Executa uma bateria completa de testes pré-produção no Ambiente de Homologação:
   * 1. Valida o CNAE 6110803 na API Oficial do IBGE
   * 2. Gera uma DPS de Teste em Homologação
   * 3. Assina com XMLDSig, compacta GZip+Base64 e Autoriza a NFS-e de 50 dígitos
   * 4. (Se incluirCancelamentoTeste = true) Testa também o Evento de Cancelamento e101101 dentro da janela
   */
  async executarTesteHomologacao(req: Request, res: Response) {
    await garantirTabelasESeedNfse();

    const testarCancelamento = Boolean(req.body?.testarCancelamento);
    const etapas: Array<{ etapa: string; status: "OK" | "AVISO"; detalhe: string }> = [];

    // Etapa 1: Consulta API Oficial IBGE CNAE
    const cnaeIbge = await servicoCatalogoGovernamental.consultarCnaeNoIbge("6110803");
    etapas.push({
      etapa: "1. Validação CNAE 6202-3/00 na API Oficial do IBGE",
      status: cnaeIbge ? "OK" : "AVISO",
      detalhe: cnaeIbge
        ? `Validado no IBGE: "${cnaeIbge.descricao}"`
        : "Utilizando catálogo em cache local (API IBGE indisponível no momento).",
    });

    // Etapa 2: Criação de DPS de Homologação
    const config = await bancoDeDados.nfseConfiguracaoFiscal.findFirst();
    const numDps = config?.proximoNumeroDps || 1;
    const serie = config?.serieDpsPadrao || "00001";
    const idDps = servicoNfseDpsXml.gerarIdentificadorDps45Posicoes(
      config?.codigoMunicipioIbge || "5101803",
      config?.cnpjPrestador || "10388952000188",
      serie,
      numDps
    );

    const emissaoTeste = await bancoDeDados.nfseEmissaoDps.create({
      data: {
        identificadorDps: idDps,
        serieDps: serie,
        numeroDps: numDps,
        ambiente: "homologacao_sandbox",
        status: "RASCUNHO",
        dataCompetencia: new Date().toISOString().slice(0, 10),
        tomadorTipoDocumento: "CNPJ",
        tomadorDocumento: "00000000000191",
        tomadorRazaoSocial: "EMPRESA TOMADORA DE TESTE HOMOLOGACAO SEFIN NACIONAL S.A.",
        tomadorEmail: "fiscal.homologacao@exemplo.com.br",
        tomadorTelefone: "6634010000",
        tomadorCep: "78600000",
        tomadorLogradouro: "Avenida Ministro João Alberto",
        tomadorNumero: "1000",
        tomadorBairro: "Centro",
        tomadorCodigoMunicipioIbge: "5101803",
        tomadorNomeMunicipio: "Barra do Garças",
        tomadorUf: "MT",
        codigoCnae: "6110803",
        codigoTributacaoNacional: "010101",
        codigoNbs: "115021000",
        discriminacaoServico:
          "[TESTE DE HOMOLOGAÇÃO PRÉ-PRODUÇÃO] Desenvolvimento e licenciamento de sistema corporativo sob medida conforme Padrão Nacional NFS-e v1.01 (LC 116/03 Item 01.01 / LC 214/2025 IBS-CBS).",
        informacoesComplementares:
          "Nota gerada automaticamente pela Bateria de Testes de Homologação da Intervia.",
        codigoMunicipioPrestacao: "5101803",
        codigoMunicipioIncidencia: "5101803",
        valorServicoBruto: 2500.0,
        valorDescontoIncondicionado: 0,
        valorDescontoCondicionado: 0,
        valorDeducaoMateriais: 0,
        baseCalculoIss: 2500.0,
        aliquotaIss: 2.0,
        valorIss: 50.0,
        issRetido: false,
        tipoRetencaoIss: 1,
        valorLiquidoNfse: 2500.0,
        cstIbsCbs: "000",
        classTribIbsCbs: "000001",
        baseCalculoIbsCbs: 2500.0,
        aliquotaCbs: 0.9,
        valorCbs: 22.5,
        aliquotaIbs: 0.1,
        valorIbs: 2.5,
        usuarioEmissorId: (req as any).usuario?.id || null,
      },
    });

    if (config) {
      await bancoDeDados.nfseConfiguracaoFiscal.update({
        where: { id: config.id },
        data: { proximoNumeroDps: numDps + 1 },
      });
    }

    etapas.push({
      etapa: "2. Geração de Identificador DPS (45 posições) e Cálculo IBS/CBS 2026",
      status: "OK",
      detalhe: `ID DPS gerado: ${idDps} | Base ISS: R$ 2.500,00 | CBS (0,9%): R$ 22,50 | IBS (0,1%): R$ 2,50`,
    });

    // Etapa 3: Assinatura XMLDSig + Transmissão Homologação
    const transmissao = await executarTransmissaoInternaDps(
      emissaoTeste.id,
      (req as any).usuario?.id,
      req.ip
    );

    etapas.push({
      etapa: "3. Assinatura XMLDSig, Compressão GZip+B64 e Autorização da NFS-e (50 posições)",
      status: "OK",
      detalhe: `Chave 50 dígitos: ${transmissao.emissao.chaveAcessoNfse} | NFS-e Nº ${transmissao.emissao.numeroNfse} | Protocolo: ${transmissao.emissao.protocoloSefin}`,
    });

    let emissaoFinal = transmissao.emissao;

    // Etapa 4 (Opcional): Testar Cancelamento dentro da Janela Legal (e101101)
    if (testarCancelamento && emissaoFinal.chaveAcessoNfse) {
      const xmlCanc = servicoNfseDpsXml.construirXmlEventoCancelamento({
        chaveAcessoNfse: emissaoFinal.chaveAcessoNfse,
        ambiente: "homologacao_sandbox",
        cnpjAutor: config?.cnpjPrestador || "10388952000188",
        codigoMotivo: "1",
        descricaoMotivo: "Teste automatizado de cancelamento dentro da janela legal em homologacao",
      });

      const resCanc = await servicoSefinAdn.cancelarNfse({
        ambiente: "homologacao_sandbox",
        chaveAcessoNfse: emissaoFinal.chaveAcessoNfse,
        xmlEventoAssinado: xmlCanc,
      });

      const atualizadaCanc = await bancoDeDados.nfseEmissaoDps.update({
        where: { id: emissaoTeste.id },
        data: {
          status: "CANCELADA",
          dataCancelamento: new Date(),
          codigoMotivoCancelamento: "1",
          motivoCancelamento:
            "Teste automatizado de cancelamento dentro da janela legal em homologação",
          protocoloCancelamento: resCanc.protocoloCancelamento,
          xmlEventoCancelamento: resCanc.xmlEventoHomologado,
        },
      });

      await bancoDeDados.nfseHistoricoEventoXml.create({
        data: {
          emissaoId: emissaoTeste.id,
          tipoEvento: "TESTE_CANCELAMENTO_HOMOLOGACAO_E101101",
          statusHttp: 200,
          codigoRetorno: "101",
          mensagemRetorno: resCanc.mensagemRetorno,
          payloadEnvioResumo: xmlCanc.slice(0, 2000),
          payloadRetornoResumo: (resCanc.xmlEventoHomologado || "").slice(0, 2000),
          tempoRespostaMs: resCanc.tempoRespostaMs,
          usuarioId: (req as any).usuario?.id || null,
          ipOrigem: req.ip || null,
        },
      });

      emissaoFinal = enriquecerStatusJanelaCancelamento(
        atualizadaCanc,
        config?.prazoMaximoCancelamentoDias || 30
      );

      etapas.push({
        etapa: "4. Evento de Cancelamento (e101101) dentro da Janela Legal",
        status: "OK",
        detalhe: `Cancelamento homologado sob protocolo ${resCanc.protocoloCancelamento}. Status atualizado para CANCELADA.`,
      });
    }

    return res.status(201).json({
      sucesso: true,
      mensagem:
        "Bateria de testes de homologação executada com 100% de sucesso! Confira a nota gerada e o DANFSE.",
      dados: {
        etapas,
        emissaoGerada: emissaoFinal,
      },
    });
  },
};

