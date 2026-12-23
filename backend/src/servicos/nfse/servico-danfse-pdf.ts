export interface DadosDanfse {
  chaveAcessoNfse: string;
  numeroNfse: string;
  serieDps: string;
  numeroDps: number;
  dataEmissao: string;
  dataCompetencia: string;
  ambiente: string;
  status: string;
  dataCancelamento?: string | null;
  motivoCancelamento?: string | null;
  urlConsultaPublica: string;
  prestador: {
    cnpj: string;
    razaoSocial: string;
    nomeFantasia?: string | null;
    inscricaoMunicipal?: string | null;
    enderecoCompleto: string;
    municipioUf: string;
    telefone?: string | null;
    email?: string | null;
    regimeTributarioTexto: string;
  };
  tomador: {
    documento: string;
    razaoSocial: string;
    enderecoCompleto: string;
    municipioUf: string;
    email?: string | null;
    telefone?: string | null;
  };
  servico: {
    codigoCnae: string;
    codigoTributacaoNacional: string;
    codigoNbs: string;
    discriminacao: string;
    municipioPrestacao: string;
    informacoesComplementares?: string | null;
  };
  valores: {
    valorServicoBruto: number;
    valorDescontoIncondicionado: number;
    valorDeducaoMateriais: number;
    baseCalculoIss: number;
    aliquotaIss: number;
    valorIss: number;
    issRetidoTexto: string;
    valorRetencaoIr: number;
    valorRetencaoPis: number;
    valorRetencaoCofins: number;
    valorRetencaoCsll: number;
    valorRetencaoInss: number;
    valorLiquidoNfse: number;
    aliquotaCbs: number;
    valorCbs: number;
    aliquotaIbs: number;
    valorIbs: number;
  };
}

function formatarReais(valor: number): string {
  return Number(valor || 0).toLocaleString("pt-BR", {
    style: "currency",
    currency: "BRL",
  });
}

function formatarChave50EmBlocos(chave: string): string {
  return (chave || "").replace(/(\d{4})(?=\d)/g, "$1 ").trim();
}

export const servicoDanfsePdf = {
  /**
   * Gera o documento HTML oficial auto-contido do DANFSE Padrão Nacional (pronto para impressão / salvar em PDF)
   * contendo QR Code de validação nacional, Chave de 50 posições, marcas d'água de Homologação e Tarja de Cancelamento.
   */
  gerarHtmlDanfseOficial(dados: DadosDanfse): string {
    const ehHomologacao = dados.ambiente !== "producao";
    const estaCancelada = dados.status === "CANCELADA";
    const qrUrl = `https://api.qrserver.com/v1/create-qr-code/?size=140x140&data=${encodeURIComponent(
      dados.urlConsultaPublica
    )}`;

    return `<!DOCTYPE html>
<html lang="pt-BR">
<head>
  <meta charset="UTF-8" />
  <title>DANFSE - NFS-e Nº ${dados.numeroNfse} - ${dados.prestador.razaoSocial}</title>
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; font-family: Arial, Helvetica, sans-serif; }
    body { background: #f1f5f9; color: #0f172a; padding: 20px; font-size: 11px; }
    .pagina { max-width: 820px; margin: 0 auto; background: #fff; border: 2px solid #0f172a; padding: 14px; position: relative; }
    .barra-acoes { max-width: 820px; margin: 0 auto 14px auto; display: flex; justify-content: space-between; align-items: center; background: #0f172a; color: #fff; padding: 10px 16px; border-radius: 8px; }
    .btn-imprimir { background: #10b981; color: #052e16; border: none; padding: 8px 16px; font-weight: bold; border-radius: 6px; cursor: pointer; font-size: 12px; }
    .tarja-cancelada { background: #dc2626; color: #fff; text-align: center; font-weight: bold; font-size: 14px; padding: 8px; margin-bottom: 10px; letter-spacing: 1px; }
    .tarja-homologacao { background: #f59e0b; color: #0f172a; text-align: center; font-weight: bold; font-size: 12px; padding: 6px; margin-bottom: 10px; }
    .grade { display: grid; border: 1px solid #334155; margin-bottom: 8px; }
    .cabecalho { grid-template-columns: 1fr 220px 150px; align-items: center; }
    .celula { padding: 6px 8px; border-right: 1px solid #334155; border-bottom: 1px solid #334155; }
    .celula:last-child { border-right: none; }
    .rotulo { font-size: 9px; font-weight: bold; text-transform: uppercase; color: #475569; display: block; margin-bottom: 2px; }
    .valor { font-size: 11px; font-weight: bold; color: #0f172a; }
    .titulo-secao { background: #e2e8f0; font-weight: bold; font-size: 10px; text-transform: uppercase; padding: 4px 8px; border: 1px solid #334155; border-bottom: none; letter-spacing: 0.5px; }
    .chave-box { font-family: "Courier New", monospace; font-size: 11px; letter-spacing: 0.5px; background: #f8fafc; padding: 6px; border: 1px dashed #64748b; margin-top: 4px; word-break: break-all; }
    @media print {
      body { background: #fff; padding: 0; }
      .barra-acoes { display: none !important; }
      .pagina { border: 1.5px solid #000; max-width: 100%; }
    }
  </style>
</head>
<body>
  <div class="barra-acoes">
    <div>
      <strong>DANFSE — Documento Auxiliar da NFS-e Padrão Nacional</strong>
      <span style="margin-left: 10px; opacity: 0.8;">Chave: ${dados.chaveAcessoNfse}</span>
    </div>
    <button class="btn-imprimir" onclick="window.print()">🖨️ Imprimir / Salvar em PDF</button>
  </div>

  <div class="pagina">
    ${
      estaCancelada
        ? `<div class="tarja-cancelada">⚠️ NFS-e CANCELADA EM ${dados.dataCancelamento || ""} — MOTIVO: ${
            dados.motivoCancelamento || "Cancelamento dentro do prazo legal"
          }</div>`
        : ""
    }
    ${
      ehHomologacao
        ? `<div class="tarja-homologacao">AMBIENTE DE HOMOLOGAÇÃO (TESTES PRÉ-PRODUÇÃO) — DOCUMENTO SEM VALOR FISCAL</div>`
        : ""
    }

    <div class="grade cabecalho">
      <div class="celula">
        <div style="font-size: 14px; font-weight: 900; color: #0f172a;">DANFSE v1.01 — PADRÃO NACIONAL</div>
        <div style="font-size: 11px; font-weight: bold; margin-top: 2px;">Documento Auxiliar da Nota Fiscal de Serviço Eletrônica</div>
        <div style="font-size: 10px; color: #334155; margin-top: 4px;">Município Emissor: <strong>Barra do Garças - MT (IBGE 5101803)</strong> • Sefin Nacional / ADN</div>
        <div class="chave-box">
          <span class="rotulo">Chave de Acesso da NFS-e (50 Posições)</span>
          ${formatarChave50EmBlocos(dados.chaveAcessoNfse)}
        </div>
      </div>
      <div class="celula">
        <span class="rotulo">Número da NFS-e</span>
        <div class="valor" style="font-size: 16px;">${dados.numeroNfse}</div>
        <span class="rotulo" style="margin-top: 6px;">DPS Série / Número</span>
        <div class="valor">${dados.serieDps} / ${dados.numeroDps}</div>
        <span class="rotulo" style="margin-top: 6px;">Data/Hora de Emissão</span>
        <div class="valor">${dados.dataEmissao}</div>
        <span class="rotulo" style="margin-top: 6px;">Competência</span>
        <div class="valor">${dados.dataCompetencia}</div>
      </div>
      <div class="celula" style="text-align: center;">
        <img src="${qrUrl}" alt="QR Code NFS-e Nacional" width="115" height="115" />
        <div style="font-size: 8px; color: #475569; margin-top: 3px;">Consulte a autenticidade pelo QR Code no Portal Nacional</div>
      </div>
    </div>

    <div class="titulo-secao">Emitente / Prestador do Serviço</div>
    <div class="grade" style="grid-template-columns: 2fr 1fr 1fr;">
      <div class="celula">
        <span class="rotulo">Nome / Razão Social</span>
        <div class="valor">${dados.prestador.razaoSocial} (${dados.prestador.nomeFantasia || "Intervia"})</div>
      </div>
      <div class="celula">
        <span class="rotulo">CNPJ</span>
        <div class="valor">${dados.prestador.cnpj}</div>
      </div>
      <div class="celula">
        <span class="rotulo">Inscrição Municipal</span>
        <div class="valor">${dados.prestador.inscricaoMunicipal || "ISENTO"}</div>
      </div>
      <div class="celula">
        <span class="rotulo">Endereço</span>
        <div class="valor">${dados.prestador.enderecoCompleto}</div>
      </div>
      <div class="celula">
        <span class="rotulo">Município / UF</span>
        <div class="valor">${dados.prestador.municipioUf}</div>
      </div>
      <div class="celula">
        <span class="rotulo">Regime Tributário</span>
        <div class="valor">${dados.prestador.regimeTributarioTexto}</div>
      </div>
    </div>

    <div class="titulo-secao">Tomador do Serviço</div>
    <div class="grade" style="grid-template-columns: 2fr 1fr 1fr;">
      <div class="celula">
        <span class="rotulo">Nome / Razão Social</span>
        <div class="valor">${dados.tomador.razaoSocial}</div>
      </div>
      <div class="celula">
        <span class="rotulo">CNPJ / CPF / NIF</span>
        <div class="valor">${dados.tomador.documento}</div>
      </div>
      <div class="celula">
        <span class="rotulo">Município / UF</span>
        <div class="valor">${dados.tomador.municipioUf}</div>
      </div>
      <div class="celula" style="grid-column: span 2;">
        <span class="rotulo">Endereço</span>
        <div class="valor">${dados.tomador.enderecoCompleto}</div>
      </div>
      <div class="celula">
        <span class="rotulo">E-mail / Contato</span>
        <div class="valor">${dados.tomador.email || "-"}</div>
      </div>
    </div>

    <div class="titulo-secao">Classificação Tributária Nacional (CNAE / LC 116/03 / NBS) & Discriminação dos Serviços</div>
    <div class="grade" style="grid-template-columns: 1fr 1fr 1fr 1fr;">
      <div class="celula">
        <span class="rotulo">CNAE (IBGE)</span>
        <div class="valor">${dados.servico.codigoCnae}</div>
      </div>
      <div class="celula">
        <span class="rotulo">Cód. Trib. Nacional (LC 116)</span>
        <div class="valor">${dados.servico.codigoTributacaoNacional}</div>
      </div>
      <div class="celula">
        <span class="rotulo">Código NBS</span>
        <div class="valor">${dados.servico.codigoNbs}</div>
      </div>
      <div class="celula">
        <span class="rotulo">Local da Prestação</span>
        <div class="valor">${dados.servico.municipioPrestacao}</div>
      </div>
      <div class="celula" style="grid-column: span 4; min-height: 85px;">
        <span class="rotulo">Discriminação Detalhada do Serviço</span>
        <div style="font-size: 11px; line-height: 1.45; white-space: pre-wrap; margin-top: 4px;">${dados.servico.discriminacao}</div>
      </div>
    </div>

    <div class="titulo-secao">Apuração de Valores, ISSQN e Retenções Federais</div>
    <div class="grade" style="grid-template-columns: repeat(5, 1fr);">
      <div class="celula">
        <span class="rotulo">Valor Bruto do Serviço</span>
        <div class="valor" style="font-size: 13px;">${formatarReais(dados.valores.valorServicoBruto)}</div>
      </div>
      <div class="celula">
        <span class="rotulo">Descontos / Deduções</span>
        <div class="valor">${formatarReais(dados.valores.valorDescontoIncondicionado + dados.valores.valorDeducaoMateriais)}</div>
      </div>
      <div class="celula">
        <span class="rotulo">Base Cálculo ISSQN</span>
        <div class="valor">${formatarReais(dados.valores.baseCalculoIss)}</div>
      </div>
      <div class="celula">
        <span class="rotulo">Alíquota / Valor ISSQN</span>
        <div class="valor">${dados.valores.aliquotaIss.toFixed(2)}% (${formatarReais(dados.valores.valorIss)})</div>
      </div>
      <div class="celula">
        <span class="rotulo">Retenção ISSQN</span>
        <div class="valor">${dados.valores.issRetidoTexto}</div>
      </div>
      <div class="celula">
        <span class="rotulo">IRRF Retido</span>
        <div class="valor">${formatarReais(dados.valores.valorRetencaoIr)}</div>
      </div>
      <div class="celula">
        <span class="rotulo">PIS / COFINS Retidos</span>
        <div class="valor">${formatarReais(dados.valores.valorRetencaoPis + dados.valores.valorRetencaoCofins)}</div>
      </div>
      <div class="celula">
        <span class="rotulo">CSLL Retida</span>
        <div class="valor">${formatarReais(dados.valores.valorRetencaoCsll)}</div>
      </div>
      <div class="celula">
        <span class="rotulo">INSS / CP Retido</span>
        <div class="valor">${formatarReais(dados.valores.valorRetencaoInss)}</div>
      </div>
      <div class="celula" style="background: #ecfdf5;">
        <span class="rotulo" style="color: #065f46;">VALOR LÍQUIDO DA NFS-e</span>
        <div class="valor" style="font-size: 14px; color: #047857;">${formatarReais(dados.valores.valorLiquidoNfse)}</div>
      </div>
    </div>

    <div class="titulo-secao">Destaque Informativo da Reforma Tributária 2026 (Lei Complementar nº 214/2025 — CBS & IBS)</div>
    <div class="grade" style="grid-template-columns: 1fr 1fr 2fr;">
      <div class="celula">
        <span class="rotulo">CBS Federal (${dados.valores.aliquotaCbs.toFixed(2)}%)</span>
        <div class="valor">${formatarReais(dados.valores.valorCbs)}</div>
      </div>
      <div class="celula">
        <span class="rotulo">IBS Estadual/Municipal (${dados.valores.aliquotaIbs.toFixed(2)}%)</span>
        <div class="valor">${formatarReais(dados.valores.valorIbs)}</div>
      </div>
      <div class="celula">
        <span class="rotulo">Observações Fiscais e Legais</span>
        <div style="font-size: 10px; color: #334155;">Documento emitido conforme Padrão Nacional da NFS-e (Sefin Nacional / ADN). ${
          dados.servico.informacoesComplementares || ""
        }</div>
      </div>
    </div>
  </div>
</body>
</html>`;
  },
};

