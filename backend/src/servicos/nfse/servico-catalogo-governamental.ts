import { bancoDeDados } from "../../infraestrutura/banco-de-dados/conexao";

export interface ItemCorrelacaoCnae {
  codigoCnae: string;
  codigoCnaeFormatado: string;
  descricaoCnaeIbge: string;
  codigoTributacaoNacional: string;
  itemLc116: string;
  descricaoServicoLc116: string;
  codigoNbs: string;
  descricaoNbs: string;
  cstIbsCbsPadrao: string;
  classTribIbsCbsPadrao: string;
  aliquotaIssReferencia: number;
  permiteDeducaoMateriais: boolean;
  habilitadoPrestador: boolean;
}

export const CATALOGO_PADRAO_INTERVIA: ItemCorrelacaoCnae[] = [
  {
    codigoCnae: "6110803",
    codigoCnaeFormatado: "61.10-8-03",
    descricaoCnaeIbge: "Desenvolvimento e licenciamento de programas de computador customizáveis",
    codigoTributacaoNacional: "010101",
    itemLc116: "01.01",
    descricaoServicoLc116: "Análise e desenvolvimento de sistemas sob encomenda e customizáveis.",
    codigoNbs: "115021000",
    descricaoNbs: "Serviços de projeto, desenvolvimento e implantação de aplicativos e programas customizáveis",
    cstIbsCbsPadrao: "000",
    classTribIbsCbsPadrao: "000001",
    aliquotaIssReferencia: 2.0,
    permiteDeducaoMateriais: false,
    habilitadoPrestador: true,
  },
  {
    codigoCnae: "6110803",
    codigoCnaeFormatado: "61.10-8-03",
    descricaoCnaeIbge: "Desenvolvimento e licenciamento de programas de computador customizáveis",
    codigoTributacaoNacional: "010201",
    itemLc116: "01.02",
    descricaoServicoLc116: "Programação de computadores, engenharia de software, APIs e microsserviços.",
    codigoNbs: "115022000",
    descricaoNbs: "Serviços de programação e codificação de sistemas corporativos",
    cstIbsCbsPadrao: "000",
    classTribIbsCbsPadrao: "000001",
    aliquotaIssReferencia: 2.0,
    permiteDeducaoMateriais: false,
    habilitadoPrestador: true,
  },
  {
    codigoCnae: "6110803",
    codigoCnaeFormatado: "61.10-8-03",
    descricaoCnaeIbge: "Desenvolvimento e licenciamento de programas de computador customizáveis",
    codigoTributacaoNacional: "010501",
    itemLc116: "01.05",
    descricaoServicoLc116: "Licenciamento ou cessão de direito de uso de programas de computação (SaaS / Licenças).",
    codigoNbs: "115029000",
    descricaoNbs: "Licenciamento de direitos de uso de programas de computador customizáveis",
    cstIbsCbsPadrao: "000",
    classTribIbsCbsPadrao: "000001",
    aliquotaIssReferencia: 2.0,
    permiteDeducaoMateriais: false,
    habilitadoPrestador: true,
  },
  {
    codigoCnae: "6204000",
    codigoCnaeFormatado: "62.04-0-00",
    descricaoCnaeIbge: "Consultoria em tecnologia da informação",
    codigoTributacaoNacional: "010601",
    itemLc116: "01.06",
    descricaoServicoLc116: "Assessoria e consultoria em informática, arquitetura cloud, segurança e inteligência artificial.",
    codigoNbs: "115011000",
    descricaoNbs: "Serviços de consultoria em tecnologia da informação e arquitetura de sistemas",
    cstIbsCbsPadrao: "000",
    classTribIbsCbsPadrao: "000001",
    aliquotaIssReferencia: 2.0,
    permiteDeducaoMateriais: false,
    habilitadoPrestador: true,
  },
  {
    codigoCnae: "6204000",
    codigoCnaeFormatado: "62.04-0-00",
    descricaoCnaeIbge: "Consultoria em tecnologia da informação",
    codigoTributacaoNacional: "010701",
    itemLc116: "01.07",
    descricaoServicoLc116: "Suporte técnico em informática, inclusive instalação, configuração e manutenção de programas e bancos de dados.",
    codigoNbs: "115030000",
    descricaoNbs: "Serviços de suporte técnico, manutenção evolutiva e sustentação de sistemas",
    cstIbsCbsPadrao: "000",
    classTribIbsCbsPadrao: "000001",
    aliquotaIssReferencia: 2.0,
    permiteDeducaoMateriais: true,
    habilitadoPrestador: true,
  },
  {
    codigoCnae: "7311400",
    codigoCnaeFormatado: "73.11-4-00",
    descricaoCnaeIbge: "Agências de publicidade",
    codigoTributacaoNacional: "170601",
    itemLc116: "17.06",
    descricaoServicoLc116: "Propaganda e publicidade, inclusive promoção de vendas, planejamento de campanhas ou sistemas de publicidade e gestão de tráfego pago.",
    codigoNbs: "114011000",
    descricaoNbs: "Serviços de agências de publicidade, planejamento de mídia e tráfego digital",
    cstIbsCbsPadrao: "000",
    classTribIbsCbsPadrao: "000001",
    aliquotaIssReferencia: 2.0,
    permiteDeducaoMateriais: false,
    habilitadoPrestador: true,
  },
  {
    codigoCnae: "7319002",
    codigoCnaeFormatado: "73.19-0-02",
    descricaoCnaeIbge: "Promoção de vendas",
    codigoTributacaoNacional: "170601",
    itemLc116: "17.06",
    descricaoServicoLc116: "Promoção de vendas, campanhas de performance digital e aceleração comercial.",
    codigoNbs: "114013000",
    descricaoNbs: "Serviços de promoção de vendas e marketing de performance",
    cstIbsCbsPadrao: "000",
    classTribIbsCbsPadrao: "000001",
    aliquotaIssReferencia: 2.0,
    permiteDeducaoMateriais: false,
    habilitadoPrestador: true,
  },
  {
    codigoCnae: "7319003",
    codigoCnaeFormatado: "73.19-0-03",
    descricaoCnaeIbge: "Marketing direto",
    codigoTributacaoNacional: "170601",
    itemLc116: "17.06",
    descricaoServicoLc116: "Marketing direto, automação de funis de conversão, CRM e prospecção estruturada.",
    codigoNbs: "114014000",
    descricaoNbs: "Serviços de marketing direto e relacionamento digital",
    cstIbsCbsPadrao: "000",
    classTribIbsCbsPadrao: "000001",
    aliquotaIssReferencia: 2.0,
    permiteDeducaoMateriais: false,
    habilitadoPrestador: true,
  },
  {
    codigoCnae: "7490104",
    codigoCnaeFormatado: "74.90-1-04",
    descricaoCnaeIbge: "Atividades de intermediação e agenciamento de serviços e negócios em geral, exceto imobiliários",
    codigoTributacaoNacional: "100501",
    itemLc116: "10.05",
    descricaoServicoLc116: "Agenciamento, corretagem ou intermediação de negócios e serviços corporativos.",
    codigoNbs: "122020000",
    descricaoNbs: "Serviços de intermediação e agenciamento de negócios empresariais",
    cstIbsCbsPadrao: "000",
    classTribIbsCbsPadrao: "000001",
    aliquotaIssReferencia: 2.0,
    permiteDeducaoMateriais: false,
    habilitadoPrestador: true,
  },
  {
    codigoCnae: "8599699",
    codigoCnaeFormatado: "85.99-6-99",
    descricaoCnaeIbge: "Outras atividades de ensino não especificadas anteriormente",
    codigoTributacaoNacional: "080201",
    itemLc116: "08.02",
    descricaoServicoLc116: "Instrução, treinamento, orientação pedagógica e capacitação corporativa em tecnologia e processos.",
    codigoNbs: "124040000",
    descricaoNbs: "Serviços de treinamento corporativo e capacitação técnica",
    cstIbsCbsPadrao: "000",
    classTribIbsCbsPadrao: "000001",
    aliquotaIssReferencia: 2.0,
    permiteDeducaoMateriais: true,
    habilitadoPrestador: true,
  },
];

async function fetchJsonComTimeout(url: string, timeoutMs = 8000): Promise<any> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, {
      signal: controller.signal,
      headers: { Accept: "application/json", "User-Agent": "intervia-NFSe/2026" },
    });
    if (!res.ok) throw new Error(`Status HTTP ${res.status}`);
    return await res.json();
  } finally {
    clearTimeout(timer);
  }
}

export const servicoCatalogoGovernamental = {
  /**
   * Consulta a API Oficial do IBGE CNAE v2 para validar e enriquecer a descrição de uma subclasse CNAE
   */
  async consultarCnaeNoIbge(codigoCnae: string): Promise<{
    codigo: string;
    descricao: string;
    atividades: string[];
  } | null> {
    const limpo = codigoCnae.replace(/\D/g, "");
    if (!limpo) return null;
    try {
      const dados = await fetchJsonComTimeout(
        `https://servicodados.ibge.gov.br/api/v2/cnae/subclasses/${limpo}`
      );
      const obj = Array.isArray(dados) ? dados[0] : dados;
      if (!obj || !obj.id) return null;
      return {
        codigo: String(obj.id),
        descricao: String(obj.descricao || ""),
        atividades: Array.isArray(obj.atividades) ? obj.atividades.map(String) : [],
      };
    } catch {
      return null;
    }
  },

  /**
   * Sincroniza os CNAEs do prestador consultando a API oficial do IBGE para cada subclasse
   * e atualizando o catálogo local no MySQL.
   */
  async sincronizarCatalogoComIbge(): Promise<{
    totalSincronizados: number;
    validadosIbge: number;
  }> {
    let validadosIbge = 0;

    for (const item of CATALOGO_PADRAO_INTERVIA) {
      const infoIbge = await this.consultarCnaeNoIbge(item.codigoCnae);
      const descricaoOficial = infoIbge?.descricao || item.descricaoCnaeIbge;
      if (infoIbge) validadosIbge++;

      await bancoDeDados.nfseCatalogoCnaeLc116Nbs.upsert({
        where: {
          codigoCnae_codigoTributacaoNacional_codigoNbs: {
            codigoCnae: item.codigoCnae,
            codigoTributacaoNacional: item.codigoTributacaoNacional,
            codigoNbs: item.codigoNbs,
          },
        },
        update: {
          descricaoCnaeIbge: descricaoOficial,
          descricaoServicoLc116: item.descricaoServicoLc116,
          descricaoNbs: item.descricaoNbs,
          sincronizadoIbgeEm: new Date(),
        },
        create: {
          ...item,
          descricaoCnaeIbge: descricaoOficial,
        },
      });
    }

    return {
      totalSincronizados: CATALOGO_PADRAO_INTERVIA.length,
      validadosIbge,
    };
  },

  /**
   * Consulta pública de CNPJ (BrasilAPI com fallback para ReceitaWS / CNPJ.ws)
   * e resolve automaticamente o código IBGE de 7 dígitos do município.
   */
  async consultarCnpjTomador(cnpj: string): Promise<{
    cnpj: string;
    razaoSocial: string;
    nomeFantasia: string;
    cep: string;
    logradouro: string;
    numero: string;
    complemento: string;
    bairro: string;
    nomeMunicipio: string;
    uf: string;
    codigoMunicipioIbge: string;
    telefone: string;
    email: string;
    cnaePrincipal?: string;
    optanteSimplesNacional?: boolean;
  }> {
    const limpo = cnpj.replace(/\D/g, "");
    if (limpo.length !== 14) {
      throw new Error("Informe um CNPJ válido com 14 dígitos numéricos.");
    }

    try {
      const dados = await fetchJsonComTimeout(`https://brasilapi.com.br/api/cnpj/v1/${limpo}`);
      const cepLimpo = String(dados.cep || "").replace(/\D/g, "");
      let codigoIbge = dados.codigo_municipio_ibge ? String(dados.codigo_municipio_ibge) : "";

      if ((!codigoIbge || codigoIbge.length !== 7) && cepLimpo.length === 8) {
        const viaCep = await this.consultarCepComIbge(cepLimpo);
        if (viaCep?.codigoMunicipioIbge) codigoIbge = viaCep.codigoMunicipioIbge;
      }

      return {
        cnpj: limpo,
        razaoSocial: String(dados.razao_social || "").trim(),
        nomeFantasia: String(dados.nome_fantasia || dados.razao_social || "").trim(),
        cep: cepLimpo,
        logradouro: String(dados.logradouro || "").trim(),
        numero: String(dados.numero || "S/N").trim(),
        complemento: String(dados.complemento || "").trim(),
        bairro: String(dados.bairro || "").trim(),
        nomeMunicipio: String(dados.municipio || "").trim(),
        uf: String(dados.uf || "").trim().toUpperCase(),
        codigoMunicipioIbge: codigoIbge || "5101803",
        telefone: String(dados.ddd_telefone_1 || "").replace(/\D/g, ""),
        email: String(dados.email || "").trim().toLowerCase(),
        cnaePrincipal: dados.cnae_fiscal ? String(dados.cnae_fiscal) : undefined,
        optanteSimplesNacional: Boolean(dados.opcao_pelo_simples),
      };
    } catch {
      // Fallback para publica.cnpj.ws
      const dadosWs = await fetchJsonComTimeout(`https://publica.cnpj.ws/cnpj/${limpo}`);
      const est = dadosWs.estabelecimento || {};
      const cidade = est.cidade || {};
      const estado = est.estado || {};
      return {
        cnpj: limpo,
        razaoSocial: String(dadosWs.razao_social || "").trim(),
        nomeFantasia: String(est.nome_fantasia || dadosWs.razao_social || "").trim(),
        cep: String(est.cep || "").replace(/\D/g, ""),
        logradouro: `${est.tipo_logradouro || ""} ${est.logradouro || ""}`.trim(),
        numero: String(est.numero || "S/N").trim(),
        complemento: String(est.complemento || "").trim(),
        bairro: String(est.bairro || "").trim(),
        nomeMunicipio: String(cidade.nome || "").trim(),
        uf: String(estado.sigla || "").trim().toUpperCase(),
        codigoMunicipioIbge: String(cidade.ibge_id || "5101803"),
        telefone: `${est.ddd1 || ""}${est.telefone1 || ""}`.replace(/\D/g, ""),
        email: String(est.email || "").trim().toLowerCase(),
        optanteSimplesNacional: Boolean(dadosWs.simples?.simples === "Sim"),
      };
    }
  },

  /**
   * Consulta CEP retornando endereço completo + código IBGE de 7 dígitos (ViaCEP + BrasilAPI fallback)
   */
  async consultarCepComIbge(cep: string): Promise<{
    cep: string;
    logradouro: string;
    bairro: string;
    nomeMunicipio: string;
    uf: string;
    codigoMunicipioIbge: string;
  } | null> {
    const limpo = cep.replace(/\D/g, "");
    if (limpo.length !== 8) return null;

    try {
      const viaCep = await fetchJsonComTimeout(`https://viacep.com.br/ws/${limpo}/json/`);
      if (viaCep && !viaCep.erro) {
        return {
          cep: limpo,
          logradouro: String(viaCep.logradouro || ""),
          bairro: String(viaCep.bairro || ""),
          nomeMunicipio: String(viaCep.localidade || ""),
          uf: String(viaCep.uf || "").toUpperCase(),
          codigoMunicipioIbge: String(viaCep.ibge || "5101803"),
        };
      }
    } catch {
      // continua para fallback BrasilAPI
    }

    try {
      const brCep = await fetchJsonComTimeout(`https://brasilapi.com.br/api/cep/v2/${limpo}`);
      return {
        cep: limpo,
        logradouro: String(brCep.street || ""),
        bairro: String(brCep.neighborhood || ""),
        nomeMunicipio: String(brCep.city || ""),
        uf: String(brCep.state || "").toUpperCase(),
        codigoMunicipioIbge: "5101803",
      };
    } catch {
      return null;
    }
  },
};

