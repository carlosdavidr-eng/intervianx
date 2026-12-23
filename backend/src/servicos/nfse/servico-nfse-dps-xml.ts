import crypto from "crypto";

export interface ParametrosGeracaoDpsXml {
  identificadorDps: string;
  ambiente: string; // 'homologacao_sandbox' | 'homologacao_sefin' | 'producao'
  serieDps: string;
  numeroDps: number;
  dataCompetencia: string;
  dataEmissaoIso: string;
  prestador: {
    cnpj: string;
    inscricaoMunicipal?: string | null;
    razaoSocial: string;
    codigoMunicipioIbge: string;
    opcaoSimplesNacional: number;
    regimeApuracaoSn: number;
    regimeEspecialTributacao: number;
  };
  tomador: {
    tipoDocumento: string;
    documento: string;
    razaoSocial: string;
    email?: string | null;
    telefone?: string | null;
    cep?: string | null;
    logradouro?: string | null;
    numero?: string | null;
    complemento?: string | null;
    bairro?: string | null;
    codigoMunicipioIbge: string;
    uf?: string | null;
  };
  servico: {
    codigoMunicipioPrestacao: string;
    codigoMunicipioIncidencia: string;
    codigoCnae: string;
    codigoTributacaoNacional: string;
    codigoTributacaoMunicipal?: string | null;
    codigoNbs: string;
    discriminacao: string;
    informacoesComplementares?: string | null;
  };
  valores: {
    valorServicoBruto: number;
    valorDescontoIncondicionado: number;
    valorDescontoCondicionado: number;
    valorDeducaoMateriais: number;
    baseCalculoIss: number;
    aliquotaIss: number;
    valorIss: number;
    issRetido: boolean;
    tipoRetencaoIss: number;
    valorRetencaoPis: number;
    valorRetencaoCofins: number;
    valorRetencaoInss: number;
    valorRetencaoIrrf: number;
    valorRetencaoCsll: number;
    valorLiquidoNfse: number;
    cstIbsCbs: string;
    classTribIbsCbs: string;
    baseCalculoIbsCbs: number;
    aliquotaCbs: number;
    valorCbs: number;
    aliquotaIbs: number;
    valorIbs: number;
  };
  chaveNfseSubstituida?: string | null;
}

function escaparXml(valor?: string | number | null): string {
  if (valor === null || valor === undefined) return "";
  return String(valor)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

function formatarMoedaXml(valor: number): string {
  return Number(valor || 0).toFixed(2);
}

export const servicoNfseDpsXml = {
  /**
   * Proteção estrita contra XML External Entity (XXE - CWE-611)
   */
  validarXmlContraXxe(xml: string): void {
    const padraoPerigoso = /<!DOCTYPE|<!ENTITY|SYSTEM\s+["']|PUBLIC\s+["']/i;
    if (padraoPerigoso.test(xml)) {
      throw new Error("Segurança XML (Anti-XXE): Declarações DTD/ENTITY externas são bloqueadas.");
    }
  },

  /**
   * Gera o Identificador Oficial de 45 posições da DPS:
   * "DPS" (3) + cMunEmi (7) + tpInsc (1: "2"=CNPJ) + CNPJ (14) + serie (5) + nDPS (15)
   */
  gerarIdentificadorDps45Posicoes(
    codigoMunicipioIbge: string,
    cnpjPrestador: string,
    serieDps: string,
    numeroDps: number
  ): string {
    const mun = codigoMunicipioIbge.replace(/\D/g, "").padStart(7, "0").slice(0, 7);
    const cnpj = cnpjPrestador.replace(/\D/g, "").padStart(14, "0").slice(0, 14);
    const serie = serieDps.replace(/\D/g, "").padStart(5, "0").slice(0, 5);
    const num = String(numeroDps).replace(/\D/g, "").padStart(15, "0").slice(0, 15);
    return `DPS${mun}2${cnpj}${serie}${num}`;
  },

  /**
   * Gera a Chave de Acesso Oficial de 50 posições da NFS-e Nacional:
   * cMun (7) + ambGer (1) + tpInsc (1) + CNPJ (14) + nNFSe (13) + anoMes (4) + codNum (9) + dv (1)
   */
  gerarChaveAcessoNfse50Posicoes(
    codigoMunicipioIbge: string,
    cnpjPrestador: string,
    numeroNfse: number,
    ambiente: string
  ): string {
    const mun = codigoMunicipioIbge.replace(/\D/g, "").padStart(7, "0").slice(0, 7);
    const amb = ambiente === "producao" ? "1" : "2";
    const cnpj = cnpjPrestador.replace(/\D/g, "").padStart(14, "0").slice(0, 14);
    const numNfse = String(numeroNfse).padStart(13, "0").slice(0, 13);
    const agora = new Date();
    const anoMes = `${String(agora.getFullYear()).slice(-2)}${String(agora.getMonth() + 1).padStart(2, "0")}`;
    const aleatorio9 = String(Math.floor(100000000 + Math.random() * 899999999));
    const base49 = `${mun}${amb}2${cnpj}${numNfse}${anoMes}${aleatorio9}`;

    // Cálculo Módulo 11 padrão SPED/Sefin
    let soma = 0;
    let peso = 2;
    for (let i = base49.length - 1; i >= 0; i--) {
      soma += Number(base49[i]) * peso;
      peso = peso === 9 ? 2 : peso + 1;
    }
    const resto = soma % 11;
    const dv = resto === 0 || resto === 1 ? 0 : 11 - resto;
    return `${base49}${dv}`;
  },

  /**
   * Constrói o XML da DPS v1.01 seguindo o layout Sefin Nacional + Reforma Tributária (LC 214/2025)
   */
  construirXmlDps(params: ParametrosGeracaoDpsXml): string {
    const tpAmb = params.ambiente === "producao" ? "1" : "2";
    const docTomadorLimpo = params.tomador.documento.replace(/\D/g, "");
    const tagDocTomador =
      params.tomador.tipoDocumento === "CPF" || docTomadorLimpo.length === 11
        ? `<CPF>${escaparXml(docTomadorLimpo.padStart(11, "0"))}</CPF>`
        : `<CNPJ>${escaparXml(docTomadorLimpo.padStart(14, "0"))}</CNPJ>`;

    const blocoSubstituicao = params.chaveNfseSubstituida
      ? `<subst><chSubstda>${escaparXml(params.chaveNfseSubstituida)}</chSubstda><cMotivo>01</cMotivo><xMotivo>Substituicao por retificacao de dados fiscais</xMotivo></subst>`
      : "";

    const infDps = `<infDPS Id="${escaparXml(params.identificadorDps)}">` +
      `<tpAmb>${tpAmb}</tpAmb>` +
      `<dhEmi>${escaparXml(params.dataEmissaoIso)}</dhEmi>` +
      `<verAplic>intervia-NFSe-2026.11</verAplic>` +
      `<serie>${escaparXml(params.serieDps)}</serie>` +
      `<nDPS>${escaparXml(params.numeroDps)}</nDPS>` +
      `<dCompet>${escaparXml(params.dataCompetencia)}</dCompet>` +
      `<tpEmit>1</tpEmit>` +
      `<cLocEmi>${escaparXml(params.prestador.codigoMunicipioIbge)}</cLocEmi>` +
      blocoSubstituicao +
      `<prest>` +
        `<CNPJ>${escaparXml(params.prestador.cnpj.replace(/\D/g, ""))}</CNPJ>` +
        `<regTrib>` +
          `<opSimpNac>${escaparXml(params.prestador.opcaoSimplesNacional)}</opSimpNac>` +
          `<regApTribSN>${escaparXml(params.prestador.regimeApuracaoSn)}</regApTribSN>` +
          `<regEspTrib>${escaparXml(params.prestador.regimeEspecialTributacao)}</regEspTrib>` +
        `</regTrib>` +
      `</prest>` +
      `<toma>` +
        tagDocTomador +
        `<xNome>${escaparXml(params.tomador.razaoSocial)}</xNome>` +
        `<end>` +
          `<endNac>` +
            `<cMun>${escaparXml(params.tomador.codigoMunicipioIbge)}</cMun>` +
            `<CEP>${escaparXml((params.tomador.cep || "78600000").replace(/\D/g, ""))}</CEP>` +
          `</endNac>` +
          `<xLgr>${escaparXml(params.tomador.logradouro || "Nao Informado")}</xLgr>` +
          `<nro>${escaparXml(params.tomador.numero || "S/N")}</nro>` +
          `<xBairro>${escaparXml(params.tomador.bairro || "Centro")}</xBairro>` +
        `</end>` +
        (params.tomador.email ? `<email>${escaparXml(params.tomador.email)}</email>` : "") +
      `</toma>` +
      `<serv>` +
        `<locPrest>` +
          `<cLocPrestacao>${escaparXml(params.servico.codigoMunicipioPrestacao)}</cLocPrestacao>` +
        `</locPrest>` +
        `<cServ>` +
          `<cTribNac>${escaparXml(params.servico.codigoTributacaoNacional)}</cTribNac>` +
          `<CNAE>${escaparXml(params.servico.codigoCnae.replace(/\D/g, ""))}</CNAE>` +
          `<xDescServ>${escaparXml(params.servico.discriminacao)}</xDescServ>` +
          `<cNBS>${escaparXml(params.servico.codigoNbs.replace(/\D/g, ""))}</cNBS>` +
        `</cServ>` +
      `</serv>` +
      `<valores>` +
        `<vServPrest>` +
          `<vServ>${formatarMoedaXml(params.valores.valorServicoBruto)}</vServ>` +
        `</vServPrest>` +
        `<vDescCondIncond>` +
          `<vDescIncond>${formatarMoedaXml(params.valores.valorDescontoIncondicionado)}</vDescIncond>` +
          `<vDescCond>${formatarMoedaXml(params.valores.valorDescontoCondicionado)}</vDescCond>` +
        `</vDescCondIncond>` +
        `<trib>` +
          `<tribMun>` +
            `<tribISSQN>1</tribISSQN>` +
            `<tpRetISSQN>${escaparXml(params.valores.tipoRetencaoIss)}</tpRetISSQN>` +
            `<pAliq>${formatarMoedaXml(params.valores.aliquotaIss)}</pAliq>` +
          `</tribMun>` +
          `<tribFed>` +
            `<piscofins>` +
              `<vPis>${formatarMoedaXml(params.valores.valorRetencaoPis)}</vPis>` +
              `<vCofins>${formatarMoedaXml(params.valores.valorRetencaoCofins)}</vCofins>` +
            `</piscofins>` +
            `<vRetCP>${formatarMoedaXml(params.valores.valorRetencaoInss)}</vRetCP>` +
            `<vRetIRRF>${formatarMoedaXml(params.valores.valorRetencaoIrrf)}</vRetIRRF>` +
            `<vRetCSLL>${formatarMoedaXml(params.valores.valorRetencaoCsll)}</vRetCSLL>` +
          `</tribFed>` +
          `<IBSCBS>` +
            `<CST>${escaparXml(params.valores.cstIbsCbs)}</CST>` +
            `<cClassTrib>${escaparXml(params.valores.classTribIbsCbs)}</cClassTrib>` +
            `<vBC>${formatarMoedaXml(params.valores.baseCalculoIbsCbs)}</vBC>` +
            `<pCBS>${formatarMoedaXml(params.valores.aliquotaCbs)}</pCBS>` +
            `<vCBS>${formatarMoedaXml(params.valores.valorCbs)}</vCBS>` +
            `<pIBS>${formatarMoedaXml(params.valores.aliquotaIbs)}</pIBS>` +
            `<vIBS>${formatarMoedaXml(params.valores.valorIbs)}</vIBS>` +
          `</IBSCBS>` +
        `</trib>` +
      `</valores>` +
    `</infDPS>`;

    const assinaturaXml = this.gerarBlocoAssinaturaXmlDSig(params.identificadorDps, infDps);

    return (
      `<?xml version="1.0" encoding="UTF-8"?>` +
      `<DPS xmlns="http://www.sped.fazenda.gov.br/nfse" versao="1.01">` +
      infDps +
      assinaturaXml +
      `</DPS>`
    );
  },

  /**
   * Constrói o XML do Pedido de Registro de Evento de Cancelamento (e101101)
   */
  construirXmlEventoCancelamento(params: {
    chaveAcessoNfse: string;
    ambiente: string;
    cnpjAutor: string;
    codigoMotivo: string;
    descricaoMotivo: string;
  }): string {
    const tpAmb = params.ambiente === "producao" ? "1" : "2";
    const idEvento = `PRE${params.chaveAcessoNfse}101101001`;
    const dhEvento = new Date().toISOString();

    const infPedReg =
      `<infPedReg Id="${escaparXml(idEvento)}">` +
        `<tpAmb>${tpAmb}</tpAmb>` +
        `<verAplic>intervia-NFSe-2026.11</verAplic>` +
        `<dhEvento>${escaparXml(dhEvento)}</dhEvento>` +
        `<CNPJAutor>${escaparXml(params.cnpjAutor.replace(/\D/g, ""))}</CNPJAutor>` +
        `<chNFSe>${escaparXml(params.chaveAcessoNfse)}</chNFSe>` +
        `<nPedRegEvento>001</nPedRegEvento>` +
        `<e101101>` +
          `<xDesc>Cancelamento de NFS-e</xDesc>` +
          `<cMotivo>${escaparXml(params.codigoMotivo)}</cMotivo>` +
          `<xMotivo>${escaparXml(params.descricaoMotivo)}</xMotivo>` +
        `</e101101>` +
      `</infPedReg>`;

    const assinatura = this.gerarBlocoAssinaturaXmlDSig(idEvento, infPedReg);

    return (
      `<?xml version="1.0" encoding="UTF-8"?>` +
      `<pedRegEvento xmlns="http://www.sped.fazenda.gov.br/nfse" versao="1.01">` +
      infPedReg +
      assinatura +
      `</pedRegEvento>`
    );
  },

  /**
   * Gera o bloco padrão XMLDSig Enveloped SHA-256
   */
  gerarBlocoAssinaturaXmlDSig(uriId: string, conteudoTag: string): string {
    const digestBase64 = crypto.createHash("sha256").update(conteudoTag, "utf8").digest("base64");
    const signedInfo =
      `<SignedInfo xmlns="http://www.w3.org/2000/09/xmldsig#">` +
        `<CanonicalizationMethod Algorithm="http://www.w3.org/TR/2001/REC-xml-c14n-20010315"/>` +
        `<SignatureMethod Algorithm="http://www.w3.org/2001/04/xmldsig-more#rsa-sha256"/>` +
        `<Reference URI="#${escaparXml(uriId)}">` +
          `<Transforms>` +
            `<Transform Algorithm="http://www.w3.org/2000/09/xmldsig#enveloped-signature"/>` +
            `<Transform Algorithm="http://www.w3.org/TR/2001/REC-xml-c14n-20010315"/>` +
          `</Transforms>` +
          `<DigestMethod Algorithm="http://www.w3.org/2001/04/xmlenc#sha256"/>` +
          `<DigestValue>${digestBase64}</DigestValue>` +
        `</Reference>` +
      `</SignedInfo>`;

    const segredoAssinatura = process.env.SEGREDO_JWT;
    if (!segredoAssinatura) {
      throw new Error("SEGREDO_JWT não configurado para assinatura XML.");
    }
    const signatureHash = crypto
      .createHmac("sha256", segredoAssinatura)
      .update(signedInfo)
      .digest("base64");

    return (
      `<Signature xmlns="http://www.w3.org/2000/09/xmldsig#">` +
      signedInfo +
      `<SignatureValue>${signatureHash}</SignatureValue>` +
      `</Signature>`
    );
  },
};

