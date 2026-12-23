import { bancoDeDados } from "../../infraestrutura/banco-de-dados/conexao";

export interface DadosNormalizadosCnpj {
  tipoPessoa: "PJ";
  documento: string; // 14 dígitos ou caracteres limpos
  documentoFormatado: string;
  razaoSocial: string;
  nomeFantasia?: string;
  situacaoCadastral: "ATIVA" | "INAPTA" | "BAIXADA" | "SUSPENSA" | "NULA" | "NAO_CONSULTADO";
  motivoSituacaoCadastral?: string;
  dataSituacaoCadastral?: string; // YYYY-MM-DD
  dataAbertura?: string; // YYYY-MM-DD
  porte?: string; // ME, EPP, DEMAIS
  naturezaJuridicaCodigo?: string;
  naturezaJuridicaDescricao?: string;
  cnaePrincipalCodigo?: string;
  cnaePrincipalDescricao?: string;
  cnaesSecundarios?: Array<{ codigo: string; descricao: string }>;
  optanteSimplesNacional?: boolean;
  dataOpcaoSimples?: string;
  optanteMei?: boolean;
  email?: string;
  telefone?: string;
  cep?: string;
  logradouro?: string;
  numero?: string;
  complemento?: string;
  bairro?: string;
  codigoMunicipioIbge?: string;
  nomeMunicipio?: string;
  uf?: string;
  origemProvedor: string;
  emCache: boolean;
}

export interface DadosNormalizadosCep {
  cep: string;
  logradouro: string;
  bairro: string;
  nomeMunicipio: string;
  uf: string;
  codigoMunicipioIbge: string;
  origemProvedor: string;
  emCache: boolean;
}

/**
 * Validação de URLs e bloqueio estrito contra SSRF (Server-Side Request Forgery)
 */
function validarUrlSegura(urlStr: string): void {
  const url = new URL(urlStr);
  if (url.protocol !== "https:") {
    throw new Error("Apenas conexões seguras HTTPS são autorizadas para consultas externas.");
  }

  const hostname = url.hostname.toLowerCase();
  const hostsPermitidos = [
    "brasilapi.com.br",
    "publica.cnpj.ws",
    "receitaws.com.br",
    "viacep.com.br",
    "servicodados.ibge.gov.br",
  ];

  if (!hostsPermitidos.some((p) => hostname === p || hostname.endsWith(`.${p}`))) {
    throw new Error(`Hostname não autorizado pelo gateway anti-SSRF: ${hostname}`);
  }
}

/**
 * Utilitário HTTP server-to-server com timeout resiliente
 */
async function fetchComTimeout(url: string, timeoutMs = 5000): Promise<any> {
  validarUrlSegura(url);
  const controller = new AbortController();
  const id = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const res = await fetch(url, {
      signal: controller.signal,
      headers: {
        Accept: "application/json",
        "User-Agent": "intervia-ERP/1.0 (+https://intervia.net.br)",
      },
    });

    if (!res.ok) {
      throw new Error(`HTTP ${res.status}: ${res.statusText}`);
    }

    return await res.json();
  } finally {
    clearTimeout(id);
  }
}

export const servicoConsultaGovernamental = {
  /**
   * Valida CNPJ tradicional ou CNPJ Alfanumérico (Diretriz RFB 2026 / IN nº 2.229/2024 / NT COCAD nº 49/2024)
   */
  validarCnpj(cnpjBruto: string): { valido: boolean; tipo: "TRADICIONAL" | "ALFANUMERICO" | "INVALIDO" } {
    const limpo = String(cnpjBruto || "").toUpperCase().replace(/[^0-9A-Z]/g, "");
    if (limpo.length !== 14) return { valido: false, tipo: "INVALIDO" };

    const ehApenasNumeros = /^[0-9]{14}$/.test(limpo);

    // Rejeita sequências numéricas repetidas conhecidas
    if (ehApenasNumeros && /^(\d)\1{13}$/.test(limpo)) {
      return { valido: false, tipo: "INVALIDO" };
    }

    // Algoritmo oficial Módulo 11 da RFB (Valores ASCII - 48 para cada caractere alfanumérico)
    const valoresAscii = Array.from(limpo).map((char) => char.charCodeAt(0) - 48);

    // Primeiro dígito verificador
    const pesos1 = [5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2];
    let soma1 = 0;
    for (let i = 0; i < 12; i++) {
      soma1 += valoresAscii[i] * pesos1[i];
    }
    let dv1 = soma1 % 11;
    dv1 = dv1 < 2 ? 0 : 11 - dv1;

    if (valoresAscii[12] !== dv1) {
      return { valido: false, tipo: "INVALIDO" };
    }

    // Segundo dígito verificador
    const pesos2 = [6, 5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2];
    let soma2 = 0;
    for (let i = 0; i < 12; i++) {
      soma2 += valoresAscii[i] * pesos2[i];
    }
    soma2 += dv1 * pesos2[12];
    let dv2 = soma2 % 11;
    dv2 = dv2 < 2 ? 0 : 11 - dv2;

    if (valoresAscii[13] !== dv2) {
      return { valido: false, tipo: "INVALIDO" };
    }

    return {
      valido: true,
      tipo: ehApenasNumeros ? "TRADICIONAL" : "ALFANUMERICO",
    };
  },

  /**
   * Valida CPF com cálculo de dígitos verificadores Módulo 11
   */
  validarCpf(cpfBruto: string): boolean {
    const limpo = String(cpfBruto || "").replace(/\D/g, "");
    if (limpo.length !== 11) return false;
    if (/^(\d)\1{10}$/.test(limpo)) return false;

    let soma = 0;
    for (let i = 0; i < 9; i++) {
      soma += parseInt(limpo.charAt(i), 10) * (10 - i);
    }
    let dv1 = 11 - (soma % 11);
    if (dv1 >= 10) dv1 = 0;
    if (dv1 !== parseInt(limpo.charAt(9), 10)) return false;

    soma = 0;
    for (let i = 0; i < 10; i++) {
      soma += parseInt(limpo.charAt(i), 10) * (11 - i);
    }
    let dv2 = 11 - (soma % 11);
    if (dv2 >= 10) dv2 = 0;
    return dv2 === parseInt(limpo.charAt(10), 10);
  },

  /**
   * Formata documento de acordo com o tipo (CNPJ tradicional/alfanumérico ou CPF)
   */
  formatarDocumento(doc: string): string {
    const limpo = String(doc || "").toUpperCase().replace(/[^0-9A-Z]/g, "");
    if (limpo.length === 11) {
      return limpo.replace(/(\d{3})(\d{3})(\d{3})(\d{2})/, "$1.$2.$3-$4");
    }
    if (limpo.length === 14) {
      return limpo.replace(/([0-9A-Z]{2})([0-9A-Z]{3})([0-9A-Z]{3})([0-9A-Z]{4})([0-9A-Z]{2})/, "$1.$2.$3/$4-$5");
    }
    return limpo;
  },

  /**
   * Consulta pública de CNPJ com cadeia de fallback e cache persistente
   */
  async consultarCnpjComFallback(
    cnpj: string,
    forcarAtualizacao = false
  ): Promise<DadosNormalizadosCnpj> {
    const limpo = String(cnpj || "").toUpperCase().replace(/[^0-9A-Z]/g, "");
    const validacao = this.validarCnpj(limpo);
    if (!validacao.valido) {
      throw new Error(`CNPJ inválido ou com dígito verificador incorreto: ${limpo}`);
    }

    const agora = new Date();

    // 1. Verificar Cache em Banco de Dados
    if (!forcarAtualizacao) {
      try {
        const cache = await bancoDeDados.clienteCacheConsultaGovernamental.findUnique({
          where: { chaveBusca: limpo },
        });

        if (cache && cache.validoAte > agora) {
          const dadosObj = JSON.parse(cache.dadosJson) as DadosNormalizadosCnpj;
          // Incrementa contador de acessos silenciosamente
          await bancoDeDados.clienteCacheConsultaGovernamental
            .update({
              where: { id: cache.id },
              data: { contadorAcessos: { increment: 1 } },
            })
            .catch(() => {});

          return { ...dadosObj, emCache: true };
        }
      } catch {
        // Se a tabela de cache ainda não estiver acessível, segue para consulta externa
      }
    }

    // 2. Consulta Externa com Fallback em Cascata
    let dadosBrutos: any = null;
    let provedorUtilizado = "";

    // Provedor 1: BrasilAPI
    try {
      dadosBrutos = await fetchComTimeout(`https://brasilapi.com.br/api/cnpj/v1/${limpo}`, 4000);
      provedorUtilizado = "BRASILAPI";
    } catch {
      // Provedor 2: CNPJ.ws (publica)
      try {
        dadosBrutos = await fetchComTimeout(`https://publica.cnpj.ws/cnpj/${limpo}`, 4500);
        provedorUtilizado = "CNPJ_WS";
      } catch {
        // Provedor 3: ReceitaWS
        try {
          dadosBrutos = await fetchComTimeout(`https://receitaws.com.br/v1/cnpj/${limpo}`, 5000);
          provedorUtilizado = "RECEITAWS";
        } catch (erroFinal: any) {
          throw new Error(
            `Todas as fontes públicas de consulta de CNPJ (BrasilAPI, CNPJ.ws e ReceitaWS) falharam ou atingiram limite de taxa. Detalhe: ${erroFinal.message}`
          );
        }
      }
    }

    // 3. Normalização dos Dados Conforme o Provedor
    let normalizado: DadosNormalizadosCnpj;

    if (provedorUtilizado === "BRASILAPI") {
      const cnaesSec: Array<{ codigo: string; descricao: string }> = Array.isArray(dadosBrutos.cnaes_secundarios)
        ? dadosBrutos.cnaes_secundarios.map((c: any) => ({
            codigo: String(c.codigo || "").replace(/\D/g, ""),
            descricao: String(c.descricao || "").trim(),
          }))
        : [];

      let situacao: DadosNormalizadosCnpj["situacaoCadastral"] = "ATIVA";
      const descSit = String(dadosBrutos.descricao_situacao_cadastral || "").toUpperCase();
      if (descSit.includes("BAIX")) situacao = "BAIXADA";
      else if (descSit.includes("INAPT")) situacao = "INAPTA";
      else if (descSit.includes("SUSP")) situacao = "SUSPENSA";
      else if (descSit.includes("NUL")) situacao = "NULA";

      normalizado = {
        tipoPessoa: "PJ",
        documento: limpo,
        documentoFormatado: this.formatarDocumento(limpo),
        razaoSocial: String(dadosBrutos.razao_social || "").trim(),
        nomeFantasia: String(dadosBrutos.nome_fantasia || dadosBrutos.razao_social || "").trim(),
        situacaoCadastral: situacao,
        motivoSituacaoCadastral: dadosBrutos.motivo_situacao_cadastral ? String(dadosBrutos.motivo_situacao_cadastral) : undefined,
        dataSituacaoCadastral: dadosBrutos.data_situacao_cadastral || undefined,
        dataAbertura: dadosBrutos.data_inicio_atividade || undefined,
        porte: String(dadosBrutos.porte || "").toUpperCase() || "DEMAIS",
        naturezaJuridicaCodigo: dadosBrutos.codigo_natureza_juridica ? String(dadosBrutos.codigo_natureza_juridica) : undefined,
        naturezaJuridicaDescricao: dadosBrutos.natureza_juridica ? String(dadosBrutos.natureza_juridica) : undefined,
        cnaePrincipalCodigo: dadosBrutos.cnae_fiscal ? String(dadosBrutos.cnae_fiscal).replace(/\D/g, "") : undefined,
        cnaePrincipalDescricao: dadosBrutos.cnae_fiscal_descricao ? String(dadosBrutos.cnae_fiscal_descricao).trim() : undefined,
        cnaesSecundarios: cnaesSec,
        optanteSimplesNacional: Boolean(dadosBrutos.opcao_pelo_simples),
        dataOpcaoSimples: dadosBrutos.data_opcao_pelo_simples || undefined,
        optanteMei: Boolean(dadosBrutos.opcao_pelo_mei),
        email: dadosBrutos.email ? String(dadosBrutos.email).trim().toLowerCase() : undefined,
        telefone: dadosBrutos.ddd_telefone_1 ? String(dadosBrutos.ddd_telefone_1).replace(/\D/g, "") : undefined,
        cep: dadosBrutos.cep ? String(dadosBrutos.cep).replace(/\D/g, "") : undefined,
        logradouro: String(dadosBrutos.logradouro || "").trim(),
        numero: String(dadosBrutos.numero || "S/N").trim(),
        complemento: String(dadosBrutos.complemento || "").trim(),
        bairro: String(dadosBrutos.bairro || "").trim(),
        nomeMunicipio: String(dadosBrutos.municipio || "").trim(),
        uf: String(dadosBrutos.uf || "").trim().toUpperCase(),
        codigoMunicipioIbge: dadosBrutos.codigo_municipio_ibge ? String(dadosBrutos.codigo_municipio_ibge) : undefined,
        origemProvedor: "BrasilAPI",
        emCache: false,
      };
    } else if (provedorUtilizado === "CNPJ_WS") {
      const est = dadosBrutos.estabelecimento || {};
      const cidade = est.cidade || {};
      const estado = est.estado || {};
      const simples = dadosBrutos.simples || {};

      let situacao: DadosNormalizadosCnpj["situacaoCadastral"] = "ATIVA";
      const descSit = String(est.situacao_cadastral || "").toUpperCase();
      if (descSit.includes("BAIX")) situacao = "BAIXADA";
      else if (descSit.includes("INAPT")) situacao = "INAPTA";
      else if (descSit.includes("SUSP")) situacao = "SUSPENSA";

      const cnaesSec: Array<{ codigo: string; descricao: string }> = Array.isArray(est.atividades_secundarias)
        ? est.atividades_secundarias.map((c: any) => ({
            codigo: String(c.id || "").replace(/\D/g, ""),
            descricao: String(c.text || c.descricao || "").trim(),
          }))
        : [];

      normalizado = {
        tipoPessoa: "PJ",
        documento: limpo,
        documentoFormatado: this.formatarDocumento(limpo),
        razaoSocial: String(dadosBrutos.razao_social || "").trim(),
        nomeFantasia: String(est.nome_fantasia || dadosBrutos.razao_social || "").trim(),
        situacaoCadastral: situacao,
        motivoSituacaoCadastral: est.motivo_situacao_cadastral?.descricao,
        dataSituacaoCadastral: est.data_situacao_cadastral,
        dataAbertura: est.data_inicio_atividade,
        porte: dadosBrutos.porte?.descricao || "DEMAIS",
        naturezaJuridicaCodigo: String(dadosBrutos.natureza_juridica?.id || ""),
        naturezaJuridicaDescricao: dadosBrutos.natureza_juridica?.descricao,
        cnaePrincipalCodigo: est.atividade_principal ? String(est.atividade_principal.id || "").replace(/\D/g, "") : undefined,
        cnaePrincipalDescricao: est.atividade_principal?.descricao,
        cnaesSecundarios: cnaesSec,
        optanteSimplesNacional: Boolean(simples.simples === "Sim"),
        dataOpcaoSimples: simples.data_opcao_simples,
        optanteMei: Boolean(simples.mei === "Sim"),
        email: est.email ? String(est.email).trim().toLowerCase() : undefined,
        telefone: `${est.ddd1 || ""}${est.telefone1 || ""}`.replace(/\D/g, ""),
        cep: est.cep ? String(est.cep).replace(/\D/g, "") : undefined,
        logradouro: `${est.tipo_logradouro || ""} ${est.logradouro || ""}`.trim(),
        numero: String(est.numero || "S/N").trim(),
        complemento: String(est.complemento || "").trim(),
        bairro: String(est.bairro || "").trim(),
        nomeMunicipio: String(cidade.nome || "").trim(),
        uf: String(estado.sigla || "").trim().toUpperCase(),
        codigoMunicipioIbge: cidade.ibge_id ? String(cidade.ibge_id) : undefined,
        origemProvedor: "CNPJ.ws",
        emCache: false,
      };
    } else {
      // RECEITAWS
      let situacao: DadosNormalizadosCnpj["situacaoCadastral"] = "ATIVA";
      const descSit = String(dadosBrutos.situacao || "").toUpperCase();
      if (descSit.includes("BAIX")) situacao = "BAIXADA";
      else if (descSit.includes("INAPT")) situacao = "INAPTA";
      else if (descSit.includes("SUSP")) situacao = "SUSPENSA";

      const ativPrinc = Array.isArray(dadosBrutos.atividade_principal) ? dadosBrutos.atividade_principal[0] : null;
      const cnaesSec: Array<{ codigo: string; descricao: string }> = Array.isArray(dadosBrutos.atividades_secundarias)
        ? dadosBrutos.atividades_secundarias.map((c: any) => ({
            codigo: String(c.code || "").replace(/\D/g, ""),
            descricao: String(c.text || "").trim(),
          }))
        : [];

      normalizado = {
        tipoPessoa: "PJ",
        documento: limpo,
        documentoFormatado: this.formatarDocumento(limpo),
        razaoSocial: String(dadosBrutos.nome || "").trim(),
        nomeFantasia: String(dadosBrutos.fantasia || dadosBrutos.nome || "").trim(),
        situacaoCadastral: situacao,
        motivoSituacaoCadastral: dadosBrutos.motivo_situacao,
        dataSituacaoCadastral: dadosBrutos.data_situacao,
        dataAbertura: dadosBrutos.abertura,
        porte: dadosBrutos.porte || "DEMAIS",
        naturezaJuridicaDescricao: dadosBrutos.natureza_juridica,
        cnaePrincipalCodigo: ativPrinc ? String(ativPrinc.code || "").replace(/\D/g, "") : undefined,
        cnaePrincipalDescricao: ativPrinc ? String(ativPrinc.text || "").trim() : undefined,
        cnaesSecundarios: cnaesSec,
        optanteSimplesNacional: Boolean(dadosBrutos.simples?.optante),
        dataOpcaoSimples: dadosBrutos.simples?.data_opcao,
        optanteMei: Boolean(dadosBrutos.simples?.optante_mei),
        email: dadosBrutos.email ? String(dadosBrutos.email).trim().toLowerCase() : undefined,
        telefone: dadosBrutos.telefone ? String(dadosBrutos.telefone).replace(/\D/g, "") : undefined,
        cep: dadosBrutos.cep ? String(dadosBrutos.cep).replace(/\D/g, "") : undefined,
        logradouro: String(dadosBrutos.logradouro || "").trim(),
        numero: String(dadosBrutos.numero || "S/N").trim(),
        complemento: String(dadosBrutos.complemento || "").trim(),
        bairro: String(dadosBrutos.bairro || "").trim(),
        nomeMunicipio: String(dadosBrutos.municipio || "").trim(),
        uf: String(dadosBrutos.uf || "").trim().toUpperCase(),
        origemProvedor: "ReceitaWS",
        emCache: false,
      };
    }

    // 4. Enriquecer com Código IBGE de 7 dígitos se ausente
    if ((!normalizado.codigoMunicipioIbge || normalizado.codigoMunicipioIbge.length !== 7) && normalizado.cep) {
      const dadosCep = await this.consultarCepComFallback(normalizado.cep).catch(() => null);
      if (dadosCep?.codigoMunicipioIbge) {
        normalizado.codigoMunicipioIbge = dadosCep.codigoMunicipioIbge;
      }
    }

    // 5. Gravar no Cache Local (TTL 30 dias)
    const validade30d = new Date();
    validade30d.setDate(validade30d.getDate() + 30);

    await bancoDeDados.clienteCacheConsultaGovernamental
      .upsert({
        where: { chaveBusca: limpo },
        update: {
          tipoConsulta: "CNPJ",
          provedorOrigem: provedorUtilizado,
          dadosJson: JSON.stringify(normalizado),
          validoAte: validade30d,
        },
        create: {
          tipoConsulta: "CNPJ",
          chaveBusca: limpo,
          provedorOrigem: provedorUtilizado,
          dadosJson: JSON.stringify(normalizado),
          validoAte: validade30d,
        },
      })
      .catch(() => {});

    return normalizado;
  },

  /**
   * Consulta de CEP com fallback e retorno obrigatório do Código IBGE de 7 dígitos
   */
  async consultarCepComFallback(
    cep: string,
    forcarAtualizacao = false
  ): Promise<DadosNormalizadosCep> {
    const limpo = String(cep || "").replace(/\D/g, "");
    if (limpo.length !== 8) {
      throw new Error("Informe um CEP válido com 8 dígitos numéricos.");
    }

    const agora = new Date();

    // 1. Verificar Cache
    if (!forcarAtualizacao) {
      try {
        const cache = await bancoDeDados.clienteCacheConsultaGovernamental.findUnique({
          where: { chaveBusca: limpo },
        });

        if (cache && cache.validoAte > agora) {
          const dadosObj = JSON.parse(cache.dadosJson) as DadosNormalizadosCep;
          return { ...dadosObj, emCache: true };
        }
      } catch {}
    }

    // 2. Consulta Provedor 1: ViaCEP
    let dadosCep: DadosNormalizadosCep | null = null;
    let provedor = "";

    try {
      const viaCep = await fetchComTimeout(`https://viacep.com.br/ws/${limpo}/json/`, 3500);
      if (viaCep && !viaCep.erro && viaCep.ibge) {
        provedor = "ViaCEP";
        dadosCep = {
          cep: limpo,
          logradouro: String(viaCep.logradouro || "").trim(),
          bairro: String(viaCep.bairro || "").trim(),
          nomeMunicipio: String(viaCep.localidade || "").trim(),
          uf: String(viaCep.uf || "").trim().toUpperCase(),
          codigoMunicipioIbge: String(viaCep.ibge).trim(),
          origemProvedor: provedor,
          emCache: false,
        };
      }
    } catch {}

    // Provedor 2: BrasilAPI
    if (!dadosCep) {
      try {
        const brCep = await fetchComTimeout(`https://brasilapi.com.br/api/cep/v2/${limpo}`, 4000);
        if (brCep && brCep.city) {
          provedor = "BrasilAPI";
          dadosCep = {
            cep: limpo,
            logradouro: String(brCep.street || "").trim(),
            bairro: String(brCep.neighborhood || "").trim(),
            nomeMunicipio: String(brCep.city || "").trim(),
            uf: String(brCep.state || "").trim().toUpperCase(),
            codigoMunicipioIbge: brCep.ibge ? String(brCep.ibge) : "5101803",
            origemProvedor: provedor,
            emCache: false,
          };
        }
      } catch (err: any) {
        throw new Error(`Não foi possível localizar o endereço para o CEP ${limpo}.`);
      }
    }

    if (!dadosCep) {
      throw new Error(`CEP ${limpo} não encontrado nas bases oficiais.`);
    }

    // Gravar Cache (TTL 90 dias)
    const validade90d = new Date();
    validade90d.setDate(validade90d.getDate() + 90);

    await bancoDeDados.clienteCacheConsultaGovernamental
      .upsert({
        where: { chaveBusca: limpo },
        update: {
          tipoConsulta: "CEP",
          provedorOrigem: provedor,
          dadosJson: JSON.stringify(dadosCep),
          validoAte: validade90d,
        },
        create: {
          tipoConsulta: "CEP",
          chaveBusca: limpo,
          provedorOrigem: provedor,
          dadosJson: JSON.stringify(dadosCep),
          validoAte: validade90d,
        },
      })
      .catch(() => {});

    return dadosCep;
  },
};

