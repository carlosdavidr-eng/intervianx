"use client";

import { useMemo } from "react";

interface LivePreviewDanfseProps {
  numeroDps?: number | string;
  serieDps?: string;
  dataCompetencia?: string;
  prestador?: {
    razaoSocial: string;
    nomeFantasia?: string;
    cnpj: string;
    inscricaoMunicipal?: string;
    municipio: string;
    uf: string;
    logradouro?: string;
    numero?: string;
    bairro?: string;
    cep?: string;
    email?: string;
    telefone?: string;
    optanteSimples?: boolean;
  };
  tomador?: {
    razaoSocial: string;
    tipoDocumento: "CNPJ" | "CPF" | "NIF";
    documento: string;
    email?: string;
    telefone?: string;
    municipio: string;
    uf: string;
    logradouro?: string;
    numero?: string;
    bairro?: string;
    cep?: string;
  };
  servico?: {
    discriminacao: string;
    codigoCnae: string;
    codigoTributacaoNacional: string;
    codigoNbs: string;
    municipioPrestacao: string;
    informacoesComplementares?: string;
  };
  valores?: {
    valorServicoBruto: number;
    descontoIncondicionado?: number;
    descontoCondicionado?: number;
    baseCalculoIss?: number;
    aliquotaIss: number;
    valorIss: number;
    issRetido: boolean;
    retencaoIrrf?: number;
    retencaoPis?: number;
    retencaoCofins?: number;
    retencaoCsll?: number;
    retencaoInss?: number;
    valorLiquido: number;
    cbsCalculada?: number;
    ibsCalculado?: number;
  };
  ambiente?: string;
}

export default function LivePreviewDanfse({
  numeroDps = 1,
  serieDps = "00001",
  dataCompetencia = new Date().toISOString().slice(0, 10),
  prestador = {
    razaoSocial: "51.727.146 JOAO RODRIGUES DA SILVA",
    nomeFantasia: "Intervia LTDA",
    cnpj: "10.388.952/0001-88",
    inscricaoMunicipal: "ISENTO",
    municipio: "Barra do Garças",
    uf: "MT",
    optanteSimples: true,
  },
  tomador = {
    razaoSocial: "Razão Social / Nome do Cliente",
    tipoDocumento: "CNPJ",
    documento: "00.000.000/0000-00",
    municipio: "Município",
    uf: "UF",
  },
  servico = {
    discriminacao: "Descrição dos serviços técnicos prestados...",
    codigoCnae: "6202-3/00",
    codigoTributacaoNacional: "01.01.01",
    codigoNbs: "1.1502.10.00",
    municipioPrestacao: "Barra do Garças/MT",
  },
  valores = {
    valorServicoBruto: 0,
    aliquotaIss: 2.0,
    valorIss: 0,
    issRetido: false,
    valorLiquido: 0,
  },
  ambiente = "homologacao_sandbox",
}: LivePreviewDanfseProps) {
  const isHomologacao = ambiente.toLowerCase().includes("homologacao");

  const totalRetencoes = useMemo(() => {
    return (
      Number(valores.retencaoIrrf || 0) +
      Number(valores.retencaoPis || 0) +
      Number(valores.retencaoCofins || 0) +
      Number(valores.retencaoCsll || 0) +
      Number(valores.retencaoInss || 0) +
      (valores.issRetido ? Number(valores.valorIss || 0) : 0)
    );
  }, [valores]);

  return (
    <div className="rounded-2xl border border-slate-200/80 dark:border-slate-700/80 bg-white dark:bg-slate-900/95 backdrop-blur-xl p-5 shadow-sm dark:shadow-2xl space-y-4 font-sans text-slate-800 dark:text-slate-100">
      {/* Topo / Barra de Status */}
      <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-3">
        <div className="flex items-center gap-2">
          <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse" />
          <span className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300">
            Espelho DANFSE em Tempo Real
          </span>
        </div>
        <span
          className={`text-[10px] font-mono px-2 py-0.5 rounded-full uppercase font-bold ${
            isHomologacao
              ? "bg-amber-50 text-amber-800 border border-amber-200 dark:bg-amber-500/20 dark:text-amber-300 dark:border-amber-500/30"
              : "bg-emerald-50 text-emerald-800 border border-emerald-200 dark:bg-emerald-500/20 dark:text-emerald-300 dark:border-emerald-500/30"
          }`}
        >
          {isHomologacao ? "🧪 Sem Valor Fiscal (Sandbox)" : "🚀 Produção Sefin Nacional"}
        </span>
      </div>

      {/* Tarja Homologação caso aplicável */}
      {isHomologacao && (
        <div className="bg-amber-50 text-amber-800 border border-amber-200 dark:bg-amber-500/10 dark:border-amber-500/30 dark:text-amber-300 text-center py-1 rounded-lg text-[10px] font-bold tracking-wider uppercase">
          Documento Emitido em Ambiente de Homologação (Sefin Nacional / ADN)
        </div>
      )}

      {/* Documento Estilo DANFSE Nacional */}
      <div className="bg-slate-50 dark:bg-slate-950 rounded-xl border border-slate-200 dark:border-slate-800 p-4 space-y-3.5 text-[11px] shadow-sm dark:shadow-inner">
        {/* Cabeçalho do DANFSE */}
        <div className="grid grid-cols-12 gap-2 border-b border-slate-200 dark:border-slate-800 pb-3">
          <div className="col-span-8 space-y-0.5">
            <h4 className="font-extrabold text-sm text-slate-900 dark:text-white tracking-tight">
              {prestador.nomeFantasia || prestador.razaoSocial}
            </h4>
            <p className="text-slate-500 dark:text-slate-400 font-mono text-[10px]">{prestador.razaoSocial}</p>
            <p className="text-slate-600 dark:text-slate-400">
              CNPJ: <span className="font-mono text-slate-800 dark:text-slate-200">{prestador.cnpj}</span> • IM:{" "}
              <span className="font-mono text-slate-800 dark:text-slate-200">{prestador.inscricaoMunicipal || "ISENTO"}</span>
            </p>
            <p className="text-slate-600 dark:text-slate-400">
              {prestador.municipio} - {prestador.uf}
            </p>
          </div>
          <div className="col-span-4 text-right space-y-0.5 border-l border-slate-200 dark:border-slate-800/80 pl-2">
            <span className="text-[10px] uppercase font-bold text-slate-500 block">DPS Nº</span>
            <span className="font-mono font-semibold text-sm text-cyan-600 dark:text-cyan-300">
              {numeroDps} <span className="text-[10px] text-slate-400 dark:text-slate-500 font-normal">/ {serieDps}</span>
            </span>
            <span className="text-[10px] text-slate-500 dark:text-slate-400 block mt-1">Competência:</span>
            <span className="font-mono text-slate-900 dark:text-white text-[10px] font-semibold">{dataCompetencia}</span>
          </div>
        </div>

        {/* Tomador do Serviço */}
        <div className="space-y-1 border-b border-slate-200 dark:border-slate-800 pb-2.5">
          <span className="text-[10px] uppercase font-bold text-slate-500 block">
            Tomador do Serviço
          </span>
          <div className="flex justify-between items-start">
            <span className="font-bold text-slate-900 dark:text-white truncate max-w-[240px]">
              {tomador.razaoSocial || "Não informado"}
            </span>
            <span className="font-mono text-indigo-600 dark:text-indigo-300 text-[10px] font-semibold">
              {tomador.tipoDocumento}: {tomador.documento || "—"}
            </span>
          </div>
          <p className="text-slate-600 dark:text-slate-400 truncate">
            {[tomador.logradouro, tomador.numero, tomador.bairro, tomador.municipio, tomador.uf]
              .filter(Boolean)
              .join(", ") || "Endereço a preencher"}
          </p>
        </div>

        {/* Discriminação dos Serviços */}
        <div className="space-y-1 border-b border-slate-200 dark:border-slate-800 pb-2.5">
          <div className="flex justify-between items-center text-[10px] text-slate-500 uppercase font-bold">
            <span>Discriminação do Serviço</span>
            <span className="font-mono text-cyan-600 dark:text-cyan-400 font-semibold">
              CNAE {servico.codigoCnae} • LC {servico.codigoTributacaoNacional}
            </span>
          </div>
          <div className="bg-white dark:bg-slate-900/90 rounded-lg p-2.5 text-slate-800 dark:text-slate-200 font-mono text-[10px] leading-relaxed max-h-24 overflow-y-auto whitespace-pre-wrap border border-slate-200 dark:border-slate-800/60 shadow-sm">
            {servico.discriminacao || "Nenhum texto de serviço informado ainda."}
          </div>
        </div>

        {/* Quadro Tributário & Valores */}
        <div className="grid grid-cols-3 gap-2 border-b border-slate-200 dark:border-slate-800 pb-2.5">
          <div className="bg-white dark:bg-slate-900/70 p-2 rounded-lg border border-slate-200 dark:border-slate-800 shadow-sm">
            <span className="text-[9px] uppercase font-bold text-slate-500 block">Valor Bruto</span>
            <span className="font-mono font-bold text-xs text-slate-900 dark:text-white">
              R$ {Number(valores.valorServicoBruto || 0).toLocaleString("pt-BR", { minimumFractionDigits: 2 })}
            </span>
          </div>
          <div className="bg-white dark:bg-slate-900/70 p-2 rounded-lg border border-slate-200 dark:border-slate-800 shadow-sm">
            <span className="text-[9px] uppercase font-bold text-slate-500 block">
              ISS ({Number(valores.aliquotaIss || 0).toFixed(2)}%)
            </span>
            <span className="font-mono font-bold text-xs text-cyan-600 dark:text-cyan-300">
              R$ {Number(valores.valorIss || 0).toLocaleString("pt-BR", { minimumFractionDigits: 2 })}
              {valores.issRetido && (
                <span className="text-[9px] text-amber-600 dark:text-amber-400 block font-normal">Retido Tomador</span>
              )}
            </span>
          </div>
          <div className="bg-emerald-50/70 dark:bg-emerald-950/20 p-2 rounded-lg border border-emerald-200 dark:border-emerald-500/30 shadow-sm">
            <span className="text-[9px] uppercase font-bold text-emerald-700 dark:text-emerald-400 block">Líquido Final</span>
            <span className="font-mono font-extrabold text-xs text-emerald-800 dark:text-emerald-300">
              R$ {Number(valores.valorLiquido || 0).toLocaleString("pt-BR", { minimumFractionDigits: 2 })}
            </span>
          </div>
        </div>

        {/* Retenções Federais se houver */}
        {totalRetencoes > 0 && (
          <div className="p-2 rounded-lg bg-white dark:bg-slate-900/50 border border-slate-200 dark:border-slate-800/80 text-[10px] flex items-center justify-between text-slate-700 dark:text-slate-300 shadow-sm">
            <span>Total Retenções na Fonte:</span>
            <span className="font-mono font-bold text-rose-600 dark:text-rose-300">
              - R$ {totalRetencoes.toLocaleString("pt-BR", { minimumFractionDigits: 2 })}
            </span>
          </div>
        )}

        {/* Reforma Tributária 2026 Teste IBS / CBS */}
        {(valores.ibsCalculado || valores.cbsCalculada) && (
          <div className="p-2 rounded-lg bg-purple-50 dark:bg-indigo-950/30 border border-purple-200 dark:border-indigo-500/30 text-[10px] flex justify-between text-purple-900 dark:text-indigo-300">
            <span>Simulação IBS/CBS 2026 (LC 214/2025):</span>
            <span className="font-mono font-semibold">
              CBS: R$ {Number(valores.cbsCalculada || 0).toFixed(2)} • IBS: R${" "}
              {Number(valores.ibsCalculado || 0).toFixed(2)}
            </span>
          </div>
        )}
      </div>
    </div>
  );
}

