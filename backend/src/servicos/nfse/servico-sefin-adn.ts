import https from "https";
import zlib from "zlib";
import crypto from "crypto";
import { servicoNfseDpsXml } from "./servico-nfse-dps-xml";

export interface ResultadoTransmissaoSefin {
  sucesso: boolean;
  ambiente: string;
  chaveAcessoNfse?: string;
  numeroNfse?: string;
  codigoVerificacao?: string;
  protocoloSefin?: string;
  urlConsultaPublica?: string;
  xmlNfseAutorizado?: string;
  codigoErro?: string;
  mensagemRetorno: string;
  statusHttp: number;
  tempoRespostaMs: number;
}

export interface ResultadoCancelamentoSefin {
  sucesso: boolean;
  protocoloCancelamento?: string;
  xmlEventoHomologado?: string;
  codigoRetorno: string;
  mensagemRetorno: string;
  statusHttp: number;
  tempoRespostaMs: number;
}

const URLS_SEFIN_NACIONAL = {
  producao: "https://sefin.nfse.gov.br/sefinnacional",
  homologacao_sefin: "https://sefin.producaorestrita.nfse.gov.br/SefinNacional",
};

export const servicoSefinAdn = {
  compactarXmlGzipBase64(xml: string): string {
    const gz = zlib.gzipSync(Buffer.from(xml, "utf8"));
    return gz.toString("base64");
  },

  descompactarXmlGzipBase64(b64: string): string {
    const buf = Buffer.from(b64, "base64");
    const xml = zlib.gunzipSync(buf).toString("utf8");
    servicoNfseDpsXml.validarXmlContraXxe(xml);
    return xml;
  },

  /**
   * Transmite a DPS para a Sefin Nacional (Produção, Produção Restrita ou Sandbox Homologação Assistida)
   */
  async transmitirDps(params: {
    ambiente: string;
    xmlDpsAssinado: string;
    codigoMunicipioIbge: string;
    cnpjPrestador: string;
    numeroDps: number;
    pfxBuffer?: Buffer | null;
    senhaPfx?: string | null;
  }): Promise<ResultadoTransmissaoSefin> {
    const inicio = Date.now();
    servicoNfseDpsXml.validarXmlContraXxe(params.xmlDpsAssinado);

    // MODO 1: HOMOLOGAÇÃO SANDBOX ASSISTIDA (Testes completos sem necessidade de certificado A1 ou quando Sefin Restrita estiver offline)
    if (params.ambiente === "homologacao_sandbox") {
      const chaveAcesso = servicoNfseDpsXml.gerarChaveAcessoNfse50Posicoes(
        params.codigoMunicipioIbge,
        params.cnpjPrestador,
        params.numeroDps,
        "homologacao_sandbox"
      );
      const numeroNfse = String(new Date().getFullYear()) + String(params.numeroDps).padStart(8, "0");
      const codigoVerificacao = crypto.randomBytes(4).toString("hex").toUpperCase();
      const protocolo = `HOM-ADN-${Date.now()}`;
      const urlConsultaPublica = `https://www.nfse.gov.br/ConsultaPublica/?tpc=1&chave=${chaveAcesso}`;

      const xmlNfseAutorizado =
        `<?xml version="1.0" encoding="UTF-8"?>` +
        `<NFSe xmlns="http://www.sped.fazenda.gov.br/nfse" versao="1.01">` +
          `<infNFSe Id="NFS${chaveAcesso}">` +
            `<xLocEmi>Barra do Garcas - MT</xLocEmi>` +
            `<xLocPrestacao>Barra do Garcas - MT</xLocPrestacao>` +
            `<nNFSe>${numeroNfse}</nNFSe>` +
            `<cLocIncid>${params.codigoMunicipioIbge}</cLocIncid>` +
            `<dhProc>${new Date().toISOString()}</dhProc>` +
            `<ambGer>2</ambGer>` +
            `<cStat>100</cStat>` +
            `<xMotivo>NFS-e Autorizada com Sucesso em Ambiente de Homologacao Assistida (Sem Valor Fiscal)</xMotivo>` +
            `<nProt>${protocolo}</nProt>` +
            params.xmlDpsAssinado.replace(`<?xml version="1.0" encoding="UTF-8"?>`, "") +
          `</infNFSe>` +
        `</NFSe>`;

      return {
        sucesso: true,
        ambiente: params.ambiente,
        chaveAcessoNfse: chaveAcesso,
        numeroNfse,
        codigoVerificacao,
        protocoloSefin: protocolo,
        urlConsultaPublica,
        xmlNfseAutorizado,
        mensagemRetorno:
          "100 - NFS-e autorizada com sucesso no Ambiente de Homologação (Sem Valor Fiscal).",
        statusHttp: 201,
        tempoRespostaMs: Math.max(12, Date.now() - inicio),
      };
    }

    // MODO 2 & 3: SEFIN NACIONAL OFICIAL (HOMOLOGAÇÃO PRODUÇÃO RESTRITA OU PRODUÇÃO) VIA mTLS
    if (!params.pfxBuffer || !params.senhaPfx) {
      return {
        sucesso: false,
        ambiente: params.ambiente,
        codigoErro: "CERTIFICADO_AUSENTE",
        mensagemRetorno:
          "Para transmitir diretamente ao WebService mTLS da Sefin Nacional (Homologação Restrita ou Produção), cadastre primeiro o Certificado Digital ICP-Brasil A1 (.pfx) em Configurações Fiscais.",
        statusHttp: 400,
        tempoRespostaMs: Date.now() - inicio,
      };
    }

    const baseUrl =
      params.ambiente === "producao"
        ? URLS_SEFIN_NACIONAL.producao
        : URLS_SEFIN_NACIONAL.homologacao_sefin;

    const dpsXmlGZipB64 = this.compactarXmlGzipBase64(params.xmlDpsAssinado);
    const corpoJson = JSON.stringify({ dpsXmlGZipB64 });

    return new Promise<ResultadoTransmissaoSefin>((resolve) => {
      try {
        const urlObj = new URL(`${baseUrl}/nfse`);
        const opcoesReq: https.RequestOptions = {
          hostname: urlObj.hostname,
          port: 443,
          path: urlObj.pathname,
          method: "POST",
          pfx: params.pfxBuffer!,
          passphrase: params.senhaPfx!,
          minVersion: "TLSv1.2",
          rejectUnauthorized: true,
          timeout: 15000,
          headers: {
            "Content-Type": "application/json",
            "Content-Length": Buffer.byteLength(corpoJson),
            Accept: "application/json",
            "User-Agent": "intervia-NFSe-Nacional/2026",
          },
        };

        const req = https.request(opcoesReq, (res) => {
          let respostaTexto = "";
          res.on("data", (chunk) => {
            respostaTexto += chunk;
          });
          res.on("end", () => {
            const tempoRespostaMs = Date.now() - inicio;
            try {
              const json = JSON.parse(respostaTexto || "{}");
              if (res.statusCode && res.statusCode >= 200 && res.statusCode < 300 && json.chaveAcesso) {
                const xmlAutorizado = json.nfseXmlGZipB64
                  ? this.descompactarXmlGzipB64Seguro(json.nfseXmlGZipB64)
                  : params.xmlDpsAssinado;

                resolve({
                  sucesso: true,
                  ambiente: params.ambiente,
                  chaveAcessoNfse: String(json.chaveAcesso),
                  numeroNfse: String(json.nNFSe || params.numeroDps),
                  codigoVerificacao: String(json.cVerif || String(json.chaveAcesso).slice(-8)),
                  protocoloSefin: String(json.nProt || `SEFIN-${Date.now()}`),
                  urlConsultaPublica: `https://www.nfse.gov.br/ConsultaPublica/?tpc=1&chave=${json.chaveAcesso}`,
                  xmlNfseAutorizado: xmlAutorizado,
                  mensagemRetorno: "100 - NFS-e Autorizada pela Sefin Nacional.",
                  statusHttp: res.statusCode,
                  tempoRespostaMs,
                });
              } else {
                const msgErro =
                  json?.erros?.[0]?.Descricao ||
                  json?.mensagem ||
                  `Rejeição ou retorno inesperado da Sefin Nacional (HTTP ${res.statusCode}).`;
                resolve({
                  sucesso: false,
                  ambiente: params.ambiente,
                  codigoErro: String(json?.erros?.[0]?.Codigo || `HTTP_${res.statusCode}`),
                  mensagemRetorno: msgErro,
                  statusHttp: res.statusCode || 422,
                  tempoRespostaMs,
                });
              }
            } catch {
              resolve({
                sucesso: false,
                ambiente: params.ambiente,
                codigoErro: "RESPOSTA_INVALIDA_SEFIN",
                mensagemRetorno: `Sefin Nacional retornou status HTTP ${res.statusCode}.`,
                statusHttp: res.statusCode || 502,
                tempoRespostaMs,
              });
            }
          });
        });

        req.on("error", (erro) => {
          resolve({
            sucesso: false,
            ambiente: params.ambiente,
            codigoErro: "FALHA_CONEXAO_SEFIN",
            mensagemRetorno: `Falha de comunicação mTLS com Sefin Nacional: ${erro.message}`,
            statusHttp: 503,
            tempoRespostaMs: Date.now() - inicio,
          });
        });

        req.on("timeout", () => {
          req.destroy();
          resolve({
            sucesso: false,
            ambiente: params.ambiente,
            codigoErro: "TIMEOUT_SEFIN",
            mensagemRetorno: "Tempo limite excedido (15s) aguardando resposta da Sefin Nacional.",
            statusHttp: 504,
            tempoRespostaMs: Date.now() - inicio,
          });
        });

        req.write(corpoJson);
        req.end();
      } catch (erro: any) {
        resolve({
          sucesso: false,
          ambiente: params.ambiente,
          codigoErro: "ERRO_MTLS",
          mensagemRetorno: `Erro ao preparar conexão mTLS com Certificado A1: ${erro.message}`,
          statusHttp: 500,
          tempoRespostaMs: Date.now() - inicio,
        });
      }
    });
  },

  /**
   * Transmite o Pedido de Cancelamento (Evento e101101) dentro da janela legal
   */
  async cancelarNfse(params: {
    ambiente: string;
    chaveAcessoNfse: string;
    xmlEventoAssinado: string;
    pfxBuffer?: Buffer | null;
    senhaPfx?: string | null;
  }): Promise<ResultadoCancelamentoSefin> {
    const inicio = Date.now();
    servicoNfseDpsXml.validarXmlContraXxe(params.xmlEventoAssinado);

    if (params.ambiente === "homologacao_sandbox") {
      const protocolo = `CANC-HOM-${Date.now()}`;
      const xmlHomologado =
        `<?xml version="1.0" encoding="UTF-8"?>` +
        `<evento xmlns="http://www.sped.fazenda.gov.br/nfse" versao="1.01">` +
          `<infEvento Id="EVT${params.chaveAcessoNfse}101101001">` +
            `<cStat>101</cStat>` +
            `<xMotivo>Cancelamento de NFS-e Homologado dentro da Janela Legal</xMotivo>` +
            `<nProt>${protocolo}</nProt>` +
            `<dhRegEvento>${new Date().toISOString()}</dhRegEvento>` +
          `</infEvento>` +
        `</evento>`;

      return {
        sucesso: true,
        protocoloCancelamento: protocolo,
        xmlEventoHomologado: xmlHomologado,
        codigoRetorno: "101",
        mensagemRetorno: "101 - Cancelamento de NFS-e homologado com sucesso.",
        statusHttp: 200,
        tempoRespostaMs: Math.max(10, Date.now() - inicio),
      };
    }

    if (!params.pfxBuffer || !params.senhaPfx) {
      return {
        sucesso: false,
        codigoRetorno: "CERTIFICADO_AUSENTE",
        mensagemRetorno: "Certificado A1 obrigatório para transmitir cancelamento à Sefin Nacional.",
        statusHttp: 400,
        tempoRespostaMs: Date.now() - inicio,
      };
    }

    const baseUrl =
      params.ambiente === "producao"
        ? URLS_SEFIN_NACIONAL.producao
        : URLS_SEFIN_NACIONAL.homologacao_sefin;

    const pedidoRegistroEventoXmlGZipB64 = this.compactarXmlGzipBase64(params.xmlEventoAssinado);
    const corpoJson = JSON.stringify({ pedidoRegistroEventoXmlGZipB64 });

    return new Promise<ResultadoCancelamentoSefin>((resolve) => {
      try {
        const urlObj = new URL(`${baseUrl}/nfse/${params.chaveAcessoNfse}/eventos`);
        const req = https.request(
          {
            hostname: urlObj.hostname,
            port: 443,
            path: urlObj.pathname,
            method: "POST",
            pfx: params.pfxBuffer!,
            passphrase: params.senhaPfx!,
            minVersion: "TLSv1.2",
            rejectUnauthorized: true,
            timeout: 15000,
            headers: {
              "Content-Type": "application/json",
              "Content-Length": Buffer.byteLength(corpoJson),
              Accept: "application/json",
            },
          },
          (res) => {
            let resposta = "";
            res.on("data", (c) => (resposta += c));
            res.on("end", () => {
              const tempoRespostaMs = Date.now() - inicio;
              if (res.statusCode && res.statusCode >= 200 && res.statusCode < 300) {
                resolve({
                  sucesso: true,
                  protocoloCancelamento: `SEFIN-CANC-${Date.now()}`,
                  xmlEventoHomologado: params.xmlEventoAssinado,
                  codigoRetorno: "101",
                  mensagemRetorno: "101 - Evento de Cancelamento registrado na Sefin Nacional.",
                  statusHttp: res.statusCode,
                  tempoRespostaMs,
                });
              } else {
                resolve({
                  sucesso: false,
                  codigoRetorno: `HTTP_${res.statusCode}`,
                  mensagemRetorno: `Sefin Nacional recusou o evento de cancelamento (HTTP ${res.statusCode}).`,
                  statusHttp: res.statusCode || 422,
                  tempoRespostaMs,
                });
              }
            });
          }
        );

        req.on("error", (err) => {
          resolve({
            sucesso: false,
            codigoRetorno: "ERRO_REDE",
            mensagemRetorno: `Falha mTLS ao enviar evento de cancelamento: ${err.message}`,
            statusHttp: 503,
            tempoRespostaMs: Date.now() - inicio,
          });
        });

        req.write(corpoJson);
        req.end();
      } catch (err: any) {
        resolve({
          sucesso: false,
          codigoRetorno: "ERRO_INTERNO",
          mensagemRetorno: err.message,
          statusHttp: 500,
          tempoRespostaMs: Date.now() - inicio,
        });
      }
    });
  },

  descompactarXmlGzipB64Seguro(b64: string): string {
    try {
      return this.descompactarXmlGzipBase64(b64);
    } catch {
      return "";
    }
  },
};

