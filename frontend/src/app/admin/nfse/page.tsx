"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import AdminLayout from "@/componentes/AdminLayout";
import CabecalhoPagina from "@/componentes/admin/CabecalhoPagina";
import Badge from "@/componentes/ui/badge";
import Botao from "@/componentes/ui/botao";
import Modal from "@/componentes/ui/modal";
import ModalDisparoNfse from "@/componentes/admin/nfse/ModalDisparoNfse";
import { requisicaoApi } from "@/lib/api";

export default function NfseCockpitAdminPage() {
  const [abaAtiva, setAbaAtiva] = useState<"emissoes" | "sandbox" | "tomadores" | "fiscal">("emissoes");

  const [resumo, setResumo] = useState<any>(null);
  const [emissoes, setEmissoes] = useState<any[]>([]);
  const [tomadores, setTomadores] = useState<any[]>([]);
  const [carregando, setCarregando] = useState(true);
  const [carregandoTomadores, setCarregandoTomadores] = useState(false);
  const [filtroStatus, setFiltroStatus] = useState("TODOS");
  const [busca, setBusca] = useState("");
  const [buscaTomador, setBuscaTomador] = useState("");
  const [mensagem, setMensagem] = useState("");
  const [erro, setErro] = useState("");
  const [processandoId, setProcessandoId] = useState<number | null>(null);
  const [testandoHomologacao, setTestandoHomologacao] = useState(false);
  const [testandoCancelamento, setTestandoCancelamento] = useState(false);
  const [resultadoTesteSandbox, setResultadoTesteSandbox] = useState<any | null>(null);

  // Modal de Cancelamento na Janela Legal (e101101)
  const [notaParaCancelar, setNotaParaCancelar] = useState<any | null>(null);
  const [codigoMotivoCancelamento, setCodigoMotivoCancelamento] = useState<"1" | "2" | "9">("1");
  const [justificativaCancelamento, setJustificativaCancelamento] = useState("");
  const [cancelandoNota, setCancelandoNota] = useState(false);

  // Modal de Exclusão de Rascunho/Rejeitada
  const [notaParaExcluir, setNotaParaExcluir] = useState<any | null>(null);
  const [excluindoNota, setExcluindoNota] = useState(false);

  // Modal de Compartilhamento WhatsApp / E-mail
  const [notaParaCompartilhar, setNotaParaCompartilhar] = useState<any | null>(null);

  const carregarDados = useCallback(async () => {
    setCarregando(true);
    try {
      const [resResumo, resLista] = await Promise.all([
        requisicaoApi<any>("/admin/nfse/resumo"),
        requisicaoApi<any[]>(
          `/admin/nfse/emissoes?status=${encodeURIComponent(filtroStatus)}&busca=${encodeURIComponent(
            busca
          )}`
        ),
      ]);

      if (resResumo.sucesso) setResumo(resResumo.dados);
      if (resLista.sucesso) setEmissoes(resLista.dados);
    } finally {
      setCarregando(false);
    }
  }, [filtroStatus, busca]);

  const carregarTomadores = useCallback(async () => {
    setCarregandoTomadores(true);
    try {
      const res = await requisicaoApi<any[]>(
        `/admin/nfse/tomadores?busca=${encodeURIComponent(buscaTomador)}`
      );
      if (res.sucesso && Array.isArray(res.dados)) {
        setTomadores(res.dados);
      }
    } finally {
      setCarregandoTomadores(false);
    }
  }, [buscaTomador]);

  useEffect(() => {
    carregarDados();
  }, [carregarDados]);

  useEffect(() => {
    if (abaAtiva === "tomadores") {
      carregarTomadores();
    }
  }, [abaAtiva, carregarTomadores]);

  const handleExecutarTesteHomologacao = async (comCancelamento = false) => {
    setErro("");
    setMensagem("");
    if (comCancelamento) {
      setTestandoCancelamento(true);
    } else {
      setTestandoHomologacao(true);
    }

    try {
      const res = await requisicaoApi<any>("/admin/nfse/homologacao/testar", {
        method: "POST",
        body: JSON.stringify({ testarCancelamento: comCancelamento }),
      });
      if (res.sucesso) {
        setResultadoTesteSandbox(res.dados);
        setMensagem(
          res.mensagem ||
            (comCancelamento
              ? "Teste Sandbox: Nota autorizada e cancelada imediatamente (Evento e101101) com sucesso!"
              : "Nota de Homologação gerada, assinada e autorizada com sucesso!")
        );
        await carregarDados();
      } else {
        setErro((!res.sucesso && res.erro?.mensagem) || "Erro ao executar teste de homologação.");
      }
    } finally {
      setTestandoHomologacao(false);
      setTestandoCancelamento(false);
    }
  };

  const handleTransmitirRascunho = async (nota: any) => {
    setErro("");
    setMensagem("");
    setProcessandoId(nota.id);
    try {
      const res = await requisicaoApi<any>(`/admin/nfse/emissoes/${nota.id}/transmitir`, {
        method: "POST",
      });
      if (res.sucesso) {
        setMensagem(res.mensagem || `NFS-e Nº ${res.dados?.numeroNfse} autorizada com sucesso!`);
      } else {
        setErro((!res.sucesso && res.erro?.mensagem) || "Falha ao transmitir DPS.");
      }
      await carregarDados();
    } finally {
      setProcessandoId(null);
    }
  };

  const handleClonarEmissao = async (nota: any) => {
    setErro("");
    setMensagem("");
    setProcessandoId(nota.id);
    try {
      const res = await requisicaoApi<any>(`/admin/nfse/emissoes/${nota.id}/clonar`, {
        method: "POST",
      });
      if (res.sucesso) {
        setMensagem(res.mensagem || "DPS clonada como novo Rascunho com sucesso.");
        await carregarDados();
      } else {
        setErro((!res.sucesso && res.erro?.mensagem) || "Falha ao clonar DPS.");
      }
    } finally {
      setProcessandoId(null);
    }
  };

  const handleConfirmarCancelamento = async () => {
    if (!notaParaCancelar) return;
    if (justificativaCancelamento.trim().length < 15) {
      setErro("A justificativa fiscal de cancelamento deve conter no mínimo 15 caracteres.");
      return;
    }

    setCancelandoNota(true);
    setErro("");
    try {
      const res = await requisicaoApi<any>(
        `/admin/nfse/emissoes/${notaParaCancelar.id}/cancelar`,
        {
          method: "POST",
          body: JSON.stringify({
            codigoMotivo: codigoMotivoCancelamento,
            motivoCancelamento: justificativaCancelamento.trim(),
          }),
        }
      );

      if (res.sucesso) {
        setMensagem(
          res.mensagem ||
            `NFS-e Nº ${notaParaCancelar.numeroNfse} cancelada com sucesso (Evento e101101).`
        );
        setNotaParaCancelar(null);
        setJustificativaCancelamento("");
        await carregarDados();
      } else {
        setErro((!res.sucesso && res.erro?.mensagem) || "Erro ao cancelar NFS-e.");
      }
    } finally {
      setCancelandoNota(false);
    }
  };

  const handleConfirmarExclusao = async () => {
    if (!notaParaExcluir) return;
    setExcluindoNota(true);
    setErro("");
    try {
      const res = await requisicaoApi<any>(`/admin/nfse/emissoes/${notaParaExcluir.id}`, {
        method: "DELETE",
      });
      if (res.sucesso) {
        setMensagem("Rascunho/DPS excluído com sucesso.");
        setNotaParaExcluir(null);
        await carregarDados();
      } else {
        setErro((!res.sucesso && res.erro?.mensagem) || "Erro ao excluir registro.");
      }
    } finally {
      setExcluindoNota(false);
    }
  };

  const renderBadgeStatus = (status: string) => {
    switch (status) {
      case "AUTORIZADA":
        return <Badge variante="sucesso">AUTORIZADA</Badge>;
      case "RASCUNHO":
        return <Badge variante="informacao">RASCUNHO</Badge>;
      case "REJEITADA":
        return <Badge variante="atencao">REJEITADA</Badge>;
      case "CANCELADA":
      case "SUBSTITUIDA":
        return <Badge variante="erro">{status}</Badge>;
      default:
        return <Badge variante="neutro">{status}</Badge>;
    }
  };

  return (
    <AdminLayout>
      <div className="space-y-6">
        <CabecalhoPagina
          titulo="Central Cockpit NFS-e Padrão Nacional"
          descricao="Sistema integrado de emissão de DPS, integração Sefin Nacional / ADN v1.01, DANFSE com QR Code, Reforma Tributária 2026 e envio multicanal."
          acao={
            <div className="flex flex-wrap gap-2.5">
              <Botao
                type="button"
                variante="secundario"
                onClick={() => handleExecutarTesteHomologacao(false)}
                disabled={testandoHomologacao}
              >
                {testandoHomologacao ? "Emitindo..." : "🧪 Testar Homologação"}
              </Botao>

              <Link href="/admin/nfse/configuracoes">
                <Botao type="button" variante="secundario">
                  ⚙️ Certificado A1 & Config
                </Botao>
              </Link>

              <Link href="/admin/nfse/emitir">
                <Botao type="button" variante="primario">
                  + Nova Emissão (DPS)
                </Botao>
              </Link>
            </div>
          }
        />

        {/* Banner de Status do Ambiente e Certificado Digital */}
        {resumo && (
          <div
            className={`p-4 rounded-2xl border flex flex-col md:flex-row md:items-center md:justify-between gap-4 ${
              resumo.ambienteAtivo === "producao"
                ? "bg-emerald-50 border-emerald-200 dark:bg-emerald-950/30 dark:border-emerald-500/40"
                : "bg-amber-50 border-amber-200 dark:bg-amber-950/30 dark:border-amber-500/40"
            }`}
          >
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2.5">
                <Badge
                  variante={resumo.ambienteAtivo === "producao" ? "sucesso" : "atencao"}
                >
                  {resumo.ambienteAtivo === "producao"
                    ? "AMBIENTE DE PRODUÇÃO SEFIN NACIONAL"
                    : resumo.ambienteAtivo === "homologacao_sefin"
                    ? "HOMOLOGAÇÃO OFICIAL SEFIN NACIONAL (PRODUÇÃO RESTRITA)"
                    : "HOMOLOGAÇÃO SANDBOX ASSISTIDA (PRÉ-PRODUÇÃO SEM VALOR FISCAL)"}
                </Badge>
                <Badge
                  variante={
                    resumo.certificadoDigital?.possuiCertificado ? "sucesso" : "informacao"
                  }
                >
                  {resumo.certificadoDigital?.possuiCertificado
                    ? `🔒 Certificado A1 Ativo: ${resumo.certificadoDigital.apelido}`
                    : "🔓 Sem Certificado A1 (Operando em Sandbox Homologação)"}
                </Badge>
              </div>
              <p className="text-xs text-slate-700 dark:text-slate-300">
                Emitente:{" "}
                <strong className="text-slate-900 dark:text-white">
                  {resumo.prestador?.nomeFantasia} (CNPJ {resumo.prestador?.cnpj})
                </strong>{" "}
                • {resumo.prestador?.municipioUf} (IBGE {resumo.prestador?.codigoMunicipioIbge}) •
                Janela de Cancelamento: <strong>{resumo.prazoMaximoCancelamentoDias} dias</strong>
              </p>
            </div>

            <div className="flex items-center gap-2">
              <Link href="/admin/nfse/configuracoes">
                <Botao type="button" variante="secundario" tamanho="sm">
                  Configurar Ambiente / Certificado
                </Botao>
              </Link>
            </div>
          </div>
        )}

        {mensagem && (
          <div className="p-4 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-500/40 text-emerald-800 dark:text-emerald-200 text-sm flex items-center justify-between">
            <span>✅ {mensagem}</span>
            <button onClick={() => setMensagem("")} className="text-xs underline hover:text-emerald-950 dark:hover:text-white">
              Fechar
            </button>
          </div>
        )}

        {erro && (
          <div className="p-4 rounded-xl bg-rose-50 dark:bg-red-950/60 border border-rose-200 dark:border-red-500/40 text-rose-800 dark:text-red-200 text-sm flex items-center justify-between">
            <span>⚠️ {erro}</span>
            <button onClick={() => setErro("")} className="text-xs underline hover:text-rose-950 dark:hover:text-white">
              Fechar
            </button>
          </div>
        )}

        {/* Cards de KPIs Fiscais */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="p-5 rounded-2xl bg-white dark:bg-slate-900/70 border border-slate-200/80 dark:border-slate-800 shadow-sm">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-400">
              Faturamento Autorizado (Líquido)
            </span>
            <div className="text-lg xl:text-[22px] font-extrabold text-emerald-600 dark:text-emerald-400 mt-1">
              R${" "}
              {Number(resumo?.faturamentoLiquidoAutorizado || 0).toLocaleString("pt-BR", {
                minimumFractionDigits: 2,
              })}
            </div>
            <span className="text-xs text-slate-500 dark:text-slate-400 mt-1 block">
              Bruto: R${" "}
              {Number(resumo?.faturamentoBrutoAutorizado || 0).toLocaleString("pt-BR", {
                minimumFractionDigits: 2,
              })}
            </span>
          </div>

          <div className="p-5 rounded-2xl bg-white dark:bg-slate-900/70 border border-slate-200/80 dark:border-slate-800 shadow-sm">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-400">
              Notas Autorizadas vs Rascunhos
            </span>
            <div className="text-lg xl:text-[22px] font-extrabold text-slate-900 dark:text-white mt-1">
              {resumo?.totalAutorizadas || 0}{" "}
              <span className="text-sm font-normal text-slate-500 dark:text-slate-400">autorizadas</span>
            </div>
            <span className="text-xs text-cyan-600 dark:text-cyan-400 mt-1 block font-medium">
              {resumo?.totalRascunhos || 0} em rascunho • {resumo?.totalCanceladas || 0} canceladas
            </span>
          </div>

          <div className="p-5 rounded-2xl bg-white dark:bg-slate-900/70 border border-slate-200/80 dark:border-slate-800 shadow-sm">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-400">
              ISSQN + Destaque IBS/CBS 2026
            </span>
            <div className="text-lg xl:text-[22px] font-extrabold text-cyan-600 dark:text-cyan-400 mt-1">
              R${" "}
              {Number(resumo?.issTotalApurado || 0).toLocaleString("pt-BR", {
                minimumFractionDigits: 2,
              })}
            </div>
            <span className="text-xs text-purple-700 dark:text-purple-300 mt-1 block font-medium">
              IBS/CBS (LC 214/2025): R${" "}
              {Number(resumo?.ibsCbsTotal2026 || 0).toLocaleString("pt-BR", {
                minimumFractionDigits: 2,
              })}
            </span>
          </div>

          <div className="p-5 rounded-2xl bg-white dark:bg-slate-900/70 border border-slate-200/80 dark:border-slate-800 shadow-sm">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-400">
              Catálogo CNAE (IBGE) × LC 116
            </span>
            <div className="text-lg xl:text-[22px] font-extrabold text-slate-900 dark:text-white mt-1">
              {resumo?.totalServicosHabilitados || 8}{" "}
              <span className="text-sm font-normal text-slate-500 dark:text-slate-400">serviços ativos</span>
            </div>
            <span className="text-xs text-slate-500 dark:text-slate-400 mt-1 block">
              Série DPS: {resumo?.serieDpsPadrao || "00001"} • Próx. DPS #
              {resumo?.proximoNumeroDps || 1}
            </span>
          </div>
        </div>

        {/* Dock Interativo de Abas (Estilo ERP Desktop) */}
        <div className="flex border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900/50 p-1.5 rounded-2xl gap-2 overflow-x-auto shadow-sm">
          <button
            type="button"
            onClick={() => setAbaAtiva("emissoes")}
            className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold transition-all whitespace-nowrap ${
              abaAtiva === "emissoes"
                ? "bg-gradient-to-r from-cyan-600 to-blue-600 text-white shadow-md shadow-cyan-950/20"
                : "text-slate-600 hover:text-slate-900 hover:bg-slate-100 dark:text-slate-400 dark:hover:text-white dark:hover:bg-slate-800/60"
            }`}
          >
            <span>📋</span>
            <span>Gestão de Emissões & DPS</span>
            <span className="px-1.5 py-0.5 rounded-full bg-slate-100 text-slate-700 dark:bg-slate-950/60 dark:text-slate-300 text-[10px] font-mono">
              {emissoes.length}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setAbaAtiva("sandbox")}
            className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold transition-all whitespace-nowrap ${
              abaAtiva === "sandbox"
                ? "bg-gradient-to-r from-purple-600 to-pink-600 text-white shadow-md shadow-purple-950/20"
                : "text-slate-600 hover:text-slate-900 hover:bg-slate-100 dark:text-slate-400 dark:hover:text-white dark:hover:bg-slate-800/60"
            }`}
          >
            <span>🧪</span>
            <span>Laboratório Sandbox Sefin/ADN</span>
          </button>

          <button
            type="button"
            onClick={() => setAbaAtiva("tomadores")}
            className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold transition-all whitespace-nowrap ${
              abaAtiva === "tomadores"
                ? "bg-gradient-to-r from-emerald-600 to-teal-600 text-white shadow-md shadow-emerald-950/20"
                : "text-slate-600 hover:text-slate-900 hover:bg-slate-100 dark:text-slate-400 dark:hover:text-white dark:hover:bg-slate-800/60"
            }`}
          >
            <span>👥</span>
            <span>Catálogo de Tomadores Recorrentes</span>
          </button>

          <button
            type="button"
            onClick={() => setAbaAtiva("fiscal")}
            className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold transition-all whitespace-nowrap ${
              abaAtiva === "fiscal"
                ? "bg-gradient-to-r from-amber-600 to-orange-600 text-white shadow-md shadow-amber-950/20"
                : "text-slate-600 hover:text-slate-900 hover:bg-slate-100 dark:text-slate-400 dark:hover:text-white dark:hover:bg-slate-800/60"
            }`}
          >
            <span>📊</span>
            <span>Inteligência Fiscal & Fechamento 2026</span>
          </button>
        </div>

        {/* CONTEÚDO DA ABA 1: EMISSÕES & DPS */}
        {abaAtiva === "emissoes" && (
          <div className="space-y-4">
            {/* Barra de Filtros e Pesquisa CRUD */}
            <div className="p-4 rounded-2xl bg-white dark:bg-slate-900/70 border border-slate-200/80 dark:border-slate-800 shadow-sm flex flex-col md:flex-row gap-3 items-stretch md:items-center justify-between">
              <div className="flex flex-wrap gap-2">
                {["TODOS", "AUTORIZADA", "RASCUNHO", "REJEITADA", "CANCELADA"].map((st) => (
                  <button
                    key={st}
                    type="button"
                    onClick={() => setFiltroStatus(st)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                      filtroStatus === st
                        ? "bg-cyan-500 text-slate-950 font-bold shadow-sm"
                        : "bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-200 dark:bg-slate-950 dark:text-slate-400 dark:hover:text-white dark:border-slate-800"
                    }`}
                  >
                    {st}
                  </button>
                ))}
              </div>

              <div className="flex gap-2">
                <input
                  type="text"
                  value={busca}
                  onChange={(e) => setBusca(e.target.value)}
                  placeholder="Buscar tomador, CNPJ, Nº NFS-e ou Chave 50 dígitos..."
                  className="w-full md:w-80 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg px-3 py-2 text-xs text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:border-cyan-500 focus:ring-1 focus:ring-cyan-500"
                />
              </div>
            </div>

            {/* Tabela CRUD Completa de Emissões DPS / NFS-e */}
            <div className="rounded-2xl bg-white dark:bg-slate-900/70 border border-slate-200/80 dark:border-slate-800 shadow-sm overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50/90 dark:bg-slate-950/60 text-[11px] uppercase tracking-wider text-slate-600 dark:text-slate-400">
                      <th className="py-3.5 px-4">DPS / NFS-e</th>
                      <th className="py-3.5 px-4">Tomador do Serviço</th>
                      <th className="py-3.5 px-4">CNAE / LC 116</th>
                      <th className="py-3.5 px-4">Valor Bruto / Líquido</th>
                      <th className="py-3.5 px-4">Ambiente & Status</th>
                      <th className="py-3.5 px-4">Janela Cancelamento</th>
                      <th className="py-3.5 px-4 text-right">Ações Rápidas ERP</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70 text-xs">
                    {carregando ? (
                      <tr>
                        <td colSpan={7} className="py-10 text-center text-slate-500 dark:text-slate-400">
                          Carregando notas fiscais e declarações DPS...
                        </td>
                      </tr>
                    ) : emissoes.length === 0 ? (
                      <tr>
                        <td colSpan={7} className="py-12 text-center space-y-3">
                          <p className="text-slate-500 dark:text-slate-400 text-sm">
                            Nenhuma Nota Fiscal ou Declaração DPS encontrada para este filtro.
                          </p>
                          <div className="flex justify-center gap-3">
                            <Botao
                              type="button"
                              variante="secundario"
                              tamanho="sm"
                              onClick={() => handleExecutarTesteHomologacao(false)}
                            >
                              🧪 Emitir Nota de Teste em Homologação
                            </Botao>
                            <Link href="/admin/nfse/emitir">
                              <Botao type="button" variante="primario" tamanho="sm">
                                + Criar Primeira DPS
                              </Botao>
                            </Link>
                          </div>
                        </td>
                      </tr>
                    ) : (
                      emissoes.map((nota) => (
                        <tr key={nota.id} className="hover:bg-slate-50/80 dark:hover:bg-slate-800/30 transition-colors">
                          <td className="py-3.5 px-4">
                            <div className="font-bold text-slate-900 dark:text-white">
                              {nota.numeroNfse
                                ? `NFS-e Nº ${nota.numeroNfse}`
                                : `DPS #${nota.numeroDps}`}
                            </div>
                            <div className="text-[11px] text-slate-500 dark:text-slate-400 font-mono">
                              Série {nota.serieDps} • Comp: {nota.dataCompetencia}
                            </div>
                            {nota.chaveAcessoNfse && (
                              <div
                                className="text-[10px] text-cyan-600 dark:text-cyan-400/80 font-mono truncate max-w-[190px]"
                                title={nota.chaveAcessoNfse}
                              >
                                Chave: {nota.chaveAcessoNfse.substring(0, 20)}...
                              </div>
                            )}
                          </td>

                          <td className="py-3.5 px-4">
                            <div className="font-medium text-slate-800 dark:text-slate-200">
                              {nota.tomadorRazaoSocial}
                            </div>
                            <div className="text-[11px] text-slate-500 dark:text-slate-400 font-mono">
                              {nota.tomadorTipoDocumento}: {nota.tomadorDocumento}
                            </div>
                            <div className="text-[11px] text-slate-500">
                              {nota.tomadorNomeMunicipio}/{nota.tomadorUf}
                            </div>
                          </td>

                          <td className="py-3.5 px-4">
                            <div className="text-slate-700 dark:text-slate-300 font-mono text-[11px]">
                              CNAE {nota.codigoCnae}
                            </div>
                            <div className="text-slate-500 dark:text-slate-400 text-[10px]">
                              cTribNac: {nota.codigoTributacaoNacional}
                            </div>
                            {nota.codigoNbs && (
                              <div className="text-slate-500 text-[10px]">
                                NBS: {nota.codigoNbs}
                              </div>
                            )}
                          </td>

                          <td className="py-3.5 px-4">
                            <div className="font-bold text-emerald-600 dark:text-emerald-400">
                              R${" "}
                              {Number(nota.valorLiquido || nota.valorServicos).toLocaleString(
                                "pt-BR",
                                { minimumFractionDigits: 2 }
                              )}
                            </div>
                            <div className="text-[10px] text-slate-500 dark:text-slate-400">
                              Bruto: R${" "}
                              {Number(nota.valorServicos).toLocaleString("pt-BR", {
                                minimumFractionDigits: 2,
                              })}
                            </div>
                            <div className="text-[10px] text-cyan-600 dark:text-cyan-400/80 font-medium">
                              ISS: R${" "}
                              {Number(nota.valorIss || 0).toLocaleString("pt-BR", {
                                minimumFractionDigits: 2,
                              })}{" "}
                              ({Number(nota.aliquotaIss || 0).toFixed(2)}%)
                            </div>
                          </td>

                          <td className="py-3.5 px-4">
                            <div className="space-y-1">
                              {renderBadgeStatus(nota.status)}
                              <div className="text-[10px] text-slate-500 dark:text-slate-400">
                                {nota.ambiente === "producao" ? "🟢 Produção" : "🧪 Homologação"}
                              </div>
                            </div>
                          </td>

                          <td className="py-3.5 px-4">
                            {nota.status === "AUTORIZADA" ? (
                              nota.elegivelCancelamento ? (
                                <span className="text-[11px] text-amber-700 dark:text-amber-300 font-medium">
                                  ⏳ Restam {nota.diasRestantesCancelamento} dias
                                </span>
                              ) : (
                                <span className="text-[11px] text-slate-500">
                                  🔒 Janela expirada ({resumo?.prazoMaximoCancelamentoDias || 30}d)
                                </span>
                              )
                            ) : nota.status === "CANCELADA" ? (
                              <span className="text-[11px] text-rose-600 dark:text-red-400 font-medium">
                                Cancelada ({nota.motivoCancelamentoCodigo || "e101101"})
                              </span>
                            ) : (
                              <span className="text-[11px] text-slate-500">—</span>
                            )}
                          </td>

                          <td className="py-3.5 px-4 text-right">
                            <div className="flex items-center justify-end gap-1.5 flex-wrap">
                              <Link href={`/admin/nfse/${nota.id}`}>
                                <button
                                  type="button"
                                  className="px-2.5 py-1 rounded bg-slate-100 hover:bg-slate-200 text-slate-800 border border-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 dark:text-white dark:border-transparent text-[11px] font-medium"
                                  title="Visualizar Detalhes e DANFSE Oficial"
                                >
                                  📄 DANFSE
                                </button>
                              </Link>

                              {nota.status === "AUTORIZADA" && (
                                <button
                                  type="button"
                                  onClick={() => setNotaParaCompartilhar(nota)}
                                  className="px-2.5 py-1 rounded bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 dark:bg-emerald-950/70 dark:hover:bg-emerald-900 dark:text-emerald-300 dark:border-emerald-500/30 text-[11px] font-medium"
                                  title="Compartilhar DANFSE via WhatsApp e E-mail"
                                >
                                  💬 Enviar
                                </button>
                              )}

                              {["RASCUNHO", "REJEITADA"].includes(nota.status) && (
                                <>
                                  <Link href={`/admin/nfse/${nota.id}/editar`}>
                                    <button
                                      type="button"
                                      className="px-2.5 py-1 rounded bg-cyan-50 hover:bg-cyan-100 text-cyan-800 border border-cyan-200 dark:bg-cyan-950/70 dark:hover:bg-cyan-900 dark:text-cyan-300 dark:border-cyan-500/30 text-[11px] font-medium"
                                    >
                                      ✏️ Editar
                                    </button>
                                  </Link>

                                  <button
                                    type="button"
                                    disabled={processandoId === nota.id}
                                    onClick={() => handleTransmitirRascunho(nota)}
                                    className="px-2.5 py-1 rounded bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 dark:bg-emerald-950/70 dark:hover:bg-emerald-900 dark:text-emerald-300 dark:border-emerald-500/30 text-[11px] font-medium"
                                  >
                                    {processandoId === nota.id ? "..." : "🚀 Emitir"}
                                  </button>
                                </>
                              )}

                              <button
                                type="button"
                                disabled={processandoId === nota.id}
                                onClick={() => handleClonarEmissao(nota)}
                                className="px-2.5 py-1 rounded bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 dark:text-slate-300 dark:border-transparent text-[11px]"
                                title="Clonar para nova DPS em Rascunho"
                              >
                                📋 Clonar
                              </button>

                              {nota.status === "AUTORIZADA" && nota.elegivelCancelamento && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    setNotaParaCancelar(nota);
                                    setJustificativaCancelamento("");
                                  }}
                                  className="px-2.5 py-1 rounded bg-rose-50 hover:bg-rose-100 text-rose-800 border border-rose-200 dark:bg-red-950/70 dark:hover:bg-red-900 dark:text-red-300 dark:border-red-500/30 text-[11px] font-medium"
                                >
                                  🚫 Cancelar
                                </button>
                              )}

                              {["RASCUNHO", "REJEITADA"].includes(nota.status) && (
                                <button
                                  type="button"
                                  onClick={() => setNotaParaExcluir(nota)}
                                  className="px-2.5 py-1 rounded bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 dark:bg-red-950/50 dark:hover:bg-red-900/70 dark:text-red-300 text-[11px]"
                                  title="Excluir Rascunho"
                                >
                                  🗑️
                                </button>
                              )}
                            </div>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* CONTEÚDO DA ABA 2: LABORATÓRIO SANDBOX SEFIN/ADN */}
        {abaAtiva === "sandbox" && (
          <div className="space-y-6">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              {/* Painel de Disparo de Testes */}
              <div className="lg:col-span-5 p-6 rounded-2xl bg-white dark:bg-slate-900/70 border border-slate-200/80 dark:border-slate-800 shadow-sm space-y-5">
                <div>
                  <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                    <span>🧪</span> Laboratório de Homologação Sefin / ADN v1.01
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                    Simule a cadeia completa de assinatura digital XML (RSA-SHA256), transmissão
                    TLS 1.2 mTLS, recepção de protocolo e cancelamento fiscal sem gerar passivo real.
                  </p>
                </div>

                <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800/80 space-y-2 text-xs">
                  <div className="flex justify-between text-slate-700 dark:text-slate-300">
                    <span>Ambiente Ativo:</span>
                    <strong className="text-cyan-600 dark:text-cyan-400 uppercase font-semibold">
                      {resumo?.ambienteAtivo || "Homologação"}
                    </strong>
                  </div>
                  <div className="flex justify-between text-slate-700 dark:text-slate-300">
                    <span>Certificado A1:</span>
                    <strong className={resumo?.certificadoDigital?.possuiCertificado ? "text-emerald-600 dark:text-emerald-400" : "text-amber-600 dark:text-amber-400"}>
                      {resumo?.certificadoDigital?.possuiCertificado ? "Instalado no Cofre" : "Modo Sandbox (Auto-gerado)"}
                    </strong>
                  </div>
                  <div className="flex justify-between text-slate-700 dark:text-slate-300">
                    <span>Padrão Sefin:</span>
                    <strong className="text-slate-900 dark:text-white font-mono">ADN v1.01 Nacional</strong>
                  </div>
                  <div className="flex justify-between text-slate-700 dark:text-slate-300">
                    <span>Evento Cancelamento:</span>
                    <strong className="text-purple-700 dark:text-purple-300 font-mono">e101101</strong>
                  </div>
                </div>

                <div className="space-y-3 pt-2">
                  <Botao
                    type="button"
                    variante="primario"
                    onClick={() => handleExecutarTesteHomologacao(false)}
                    disabled={testandoHomologacao || testandoCancelamento}
                    className="w-full justify-center py-2.5"
                  >
                    {testandoHomologacao
                      ? "Assinando e Transmitindo..."
                      : "🚀 Teste Completo: Emitir DPS & Autorizar"}
                  </Botao>

                  <Botao
                    type="button"
                    variante="secundario"
                    onClick={() => handleExecutarTesteHomologacao(true)}
                    disabled={testandoHomologacao || testandoCancelamento}
                    className="w-full justify-center py-2.5 text-amber-700 dark:text-amber-300 hover:text-amber-900 dark:hover:text-white"
                  >
                    {testandoCancelamento
                      ? "Transmitindo e Cancelando..."
                      : "🔄 Teste de Ciclo: Emitir + Cancelar Imediato (e101101)"}
                  </Botao>
                </div>
              </div>

              {/* Visualizador de Pipeline e Resultados do Sandbox */}
              <div className="lg:col-span-7 p-6 rounded-2xl bg-white dark:bg-slate-900/70 border border-slate-200/80 dark:border-slate-800 shadow-sm space-y-4">
                <h4 className="text-sm font-bold text-slate-900 dark:text-white flex items-center justify-between">
                  <span>Pipeline de Execução Sefin Nacional</span>
                  {resultadoTesteSandbox && (
                    <Badge variante="sucesso">ÚLTIMO TESTE: SUCESSO</Badge>
                  )}
                </h4>

                {/* 6 Etapas Visuais */}
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-xs">
                  <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 space-y-1">
                    <span className="text-[10px] text-slate-500 font-mono">ETAPA 1</span>
                    <p className="font-semibold text-slate-900 dark:text-white">Carregamento Cofre</p>
                    <p className="text-[11px] text-emerald-600 dark:text-emerald-400 font-medium">AES-256-GCM OK</p>
                  </div>

                  <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 space-y-1">
                    <span className="text-[10px] text-slate-500 font-mono">ETAPA 2</span>
                    <p className="font-semibold text-slate-900 dark:text-white">Canônica XML DPS</p>
                    <p className="text-[11px] text-emerald-600 dark:text-emerald-400 font-medium">Schema v1.01 OK</p>
                  </div>

                  <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 space-y-1">
                    <span className="text-[10px] text-slate-500 font-mono">ETAPA 3</span>
                    <p className="font-semibold text-slate-900 dark:text-white">Assinatura Digital</p>
                    <p className="text-[11px] text-emerald-600 dark:text-emerald-400 font-medium">RSA-SHA256 Enveloped</p>
                  </div>

                  <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 space-y-1">
                    <span className="text-[10px] text-slate-500 font-mono">ETAPA 4</span>
                    <p className="font-semibold text-slate-900 dark:text-white">Handshake mTLS</p>
                    <p className="text-[11px] text-emerald-600 dark:text-emerald-400 font-medium">TLS 1.2 Handshake OK</p>
                  </div>

                  <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 space-y-1">
                    <span className="text-[10px] text-slate-500 font-mono">ETAPA 5</span>
                    <p className="font-semibold text-slate-900 dark:text-white">Autorização Sefin</p>
                    <p className="text-[11px] text-cyan-600 dark:text-cyan-400 font-medium">Prot. Chave 50 Dígitos</p>
                  </div>

                  <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 space-y-1">
                    <span className="text-[10px] text-slate-500 font-mono">ETAPA 6</span>
                    <p className="font-semibold text-slate-900 dark:text-white">DANFSE & QR Code</p>
                    <p className="text-[11px] text-purple-600 dark:text-purple-300 font-medium">Renderizador Pronto</p>
                  </div>
                </div>

                {resultadoTesteSandbox ? (
                  <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-950 border border-emerald-200 dark:border-emerald-500/30 space-y-2 text-xs">
                    <div className="flex items-center justify-between text-emerald-700 dark:text-emerald-300 font-semibold">
                      <span>Resultado do Último Teste:</span>
                      <span>NFS-e Nº {resultadoTesteSandbox.numeroNfse || resultadoTesteSandbox.id}</span>
                    </div>
                    <div className="text-slate-700 dark:text-slate-300 font-mono break-all text-[11px]">
                      Chave: {resultadoTesteSandbox.chaveAcessoNfse || "Gerada com sucesso"}
                    </div>
                    {resultadoTesteSandbox.cancelamento && (
                      <div className="p-2 rounded bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-500/30 text-amber-800 dark:text-amber-200 text-[11px]">
                        Evento e101101 de cancelamento testado: protocolo{" "}
                        <code>{resultadoTesteSandbox.cancelamento.protocolo || "Sefin OK"}</code>
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="p-6 rounded-xl bg-slate-50/50 dark:bg-slate-950/50 border border-dashed border-slate-200 dark:border-slate-800 text-center text-slate-500 text-xs">
                    Clique em um dos botões ao lado para disparar o pipeline de teste de homologação.
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* CONTEÚDO DA ABA 3: CATÁLOGO DE TOMADORES */}
        {abaAtiva === "tomadores" && (
          <div className="space-y-4">
            <div className="p-4 rounded-2xl bg-white dark:bg-slate-900/70 border border-slate-200/80 dark:border-slate-800 shadow-sm flex flex-col sm:flex-row justify-between items-center gap-3">
              <div>
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">Tomadores Frequentes Cadastrados</h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Histórico de clientes tomadores para emissão acelerada em 1 clique.
                </p>
              </div>

              <div className="flex gap-2 w-full sm:w-auto">
                <input
                  type="text"
                  value={buscaTomador}
                  onChange={(e) => setBuscaTomador(e.target.value)}
                  placeholder="Filtrar por nome, CNPJ, e-mail..."
                  className="bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg px-3 py-1.5 text-xs text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:border-cyan-500 focus:ring-1 focus:ring-cyan-500 w-full sm:w-64"
                />
                <Link href="/admin/clientes">
                  <Botao type="button" variante="primario" tamanho="sm">
                    👥 Gerenciar Clientes / Novo Tomador
                  </Botao>
                </Link>
              </div>
            </div>

            <div className="rounded-2xl bg-white dark:bg-slate-900/70 border border-slate-200/80 dark:border-slate-800 shadow-sm overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50/90 dark:bg-slate-950/60 text-[11px] uppercase tracking-wider text-slate-600 dark:text-slate-400">
                      <th className="py-3.5 px-4">Tomador / Razão Social</th>
                      <th className="py-3.5 px-4">Documento (CNPJ/CPF)</th>
                      <th className="py-3.5 px-4">Contatos</th>
                      <th className="py-3.5 px-4">Localização (IBGE)</th>
                      <th className="py-3.5 px-4 text-right">Ação Rápida</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70 text-xs">
                    {carregandoTomadores ? (
                      <tr>
                        <td colSpan={5} className="py-8 text-center text-slate-500 dark:text-slate-400">
                          Carregando catálogo de tomadores...
                        </td>
                      </tr>
                    ) : tomadores.length === 0 ? (
                      <tr>
                        <td colSpan={5} className="py-8 text-center text-slate-500 dark:text-slate-400">
                          Nenhum tomador cadastrado até o momento.
                        </td>
                      </tr>
                    ) : (
                      tomadores.map((t) => (
                        <tr key={t.id} className="hover:bg-slate-50/80 dark:hover:bg-slate-800/30 transition-colors">
                          <td className="py-3.5 px-4">
                            <div className="font-semibold text-slate-900 dark:text-white">{t.nomeRazaoSocial}</div>
                            {t.nomeFantasia && (
                              <div className="text-[11px] text-slate-500 dark:text-slate-400">{t.nomeFantasia}</div>
                            )}
                          </td>
                          <td className="py-3.5 px-4 font-mono text-cyan-600 dark:text-cyan-300 font-semibold">
                            {t.tipoDocumento}: {t.documento}
                          </td>
                          <td className="py-3.5 px-4 text-slate-700 dark:text-slate-300">
                            <div>{t.email || "Sem e-mail"}</div>
                            {t.telefone && (
                              <a
                                href={`https://wa.me/55${t.telefone.replace(/\D/g, "")}`}
                                target="_blank"
                                rel="noreferrer"
                                className="text-[11px] text-emerald-600 dark:text-emerald-400 font-medium hover:underline flex items-center gap-1 mt-0.5"
                              >
                                <span>💬</span> {t.telefone}
                              </a>
                            )}
                          </td>
                          <td className="py-3.5 px-4 text-slate-700 dark:text-slate-300">
                            <div>{t.nomeMunicipio}/{t.uf}</div>
                            <div className="text-[10px] text-slate-500 font-mono">
                              IBGE: {t.codigoMunicipioIbge} • CEP: {t.cep}
                            </div>
                          </td>
                          <td className="py-3.5 px-4 text-right">
                            <Link href={`/admin/nfse/emitir?documento=${encodeURIComponent(t.documento)}`}>
                              <button
                                type="button"
                                className="px-3 py-1.5 rounded-lg bg-cyan-500 hover:bg-cyan-600 dark:bg-cyan-600 dark:hover:bg-cyan-500 text-slate-950 font-bold text-xs shadow-sm"
                              >
                                + Emitir NFS-e
                              </button>
                            </Link>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* CONTEÚDO DA ABA 4: INTELIGÊNCIA FISCAL & FECHAMENTO */}
        {abaAtiva === "fiscal" && (
          <div className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* Card 1: Apuração Municipal (ISSQN) */}
              <div className="p-6 rounded-2xl bg-white dark:bg-slate-900/70 border border-slate-200/80 dark:border-slate-800 shadow-sm space-y-4">
                <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                  <span>🏛️</span> Apuração Municipal — ISSQN (LC 116/2003)
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Competência ativa: Município de Barra do Garças - MT (IBGE 5101803)
                </p>

                <div className="space-y-3 text-xs pt-2">
                  <div className="flex justify-between p-3 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
                    <span className="text-slate-700 dark:text-slate-300">Base de Cálculo Total:</span>
                    <strong className="text-slate-900 dark:text-white font-mono">
                      R${" "}
                      {Number(resumo?.faturamentoBrutoAutorizado || 0).toLocaleString("pt-BR", {
                        minimumFractionDigits: 2,
                      })}
                    </strong>
                  </div>

                  <div className="flex justify-between p-3 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
                    <span className="text-slate-700 dark:text-slate-300">Alíquota Média Aplicada (Simples Nacional):</span>
                    <strong className="text-cyan-600 dark:text-cyan-400 font-semibold">2,00%</strong>
                  </div>

                  <div className="flex justify-between p-3 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
                    <span className="text-slate-700 dark:text-slate-300">ISS Total Apurado no Período:</span>
                    <strong className="text-emerald-600 dark:text-emerald-400 font-mono text-sm">
                      R${" "}
                      {Number(resumo?.issTotalApurado || 0).toLocaleString("pt-BR", {
                        minimumFractionDigits: 2,
                      })}
                    </strong>
                  </div>
                </div>
              </div>

              {/* Card 2: Reforma Tributária 2026 (IBS / CBS) */}
              <div className="p-6 rounded-2xl bg-white dark:bg-slate-900/70 border border-slate-200/80 dark:border-slate-800 shadow-sm space-y-4">
                <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                  <span>⚖️</span> Reforma Tributária 2026 (LC 214/2025)
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Destaque informativo de transição para o Imposto sobre Bens e Serviços (IBS) e
                  Contribuição sobre Bens e Serviços (CBS).
                </p>

                <div className="space-y-3 text-xs pt-2">
                  <div className="flex justify-between p-3 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
                    <span className="text-slate-700 dark:text-slate-300">CBS Teste (Federal — 0,90%):</span>
                    <strong className="text-purple-700 dark:text-purple-300 font-mono">
                      R${" "}
                      {(
                        Number(resumo?.faturamentoBrutoAutorizado || 0) * 0.009
                      ).toLocaleString("pt-BR", { minimumFractionDigits: 2 })}
                    </strong>
                  </div>

                  <div className="flex justify-between p-3 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
                    <span className="text-slate-700 dark:text-slate-300">IBS Teste (Estadual/Municipal — 0,10%):</span>
                    <strong className="text-purple-700 dark:text-purple-300 font-mono">
                      R${" "}
                      {(
                        Number(resumo?.faturamentoBrutoAutorizado || 0) * 0.001
                      ).toLocaleString("pt-BR", { minimumFractionDigits: 2 })}
                    </strong>
                  </div>

                  <div className="flex justify-between p-3 rounded-xl bg-purple-50/50 dark:bg-slate-950 border border-purple-200 dark:border-purple-500/30">
                    <span className="text-purple-900 dark:text-slate-300 font-medium">Total IVA Dual Informativo (2026):</span>
                    <strong className="text-purple-700 dark:text-purple-200 font-mono text-sm">
                      R${" "}
                      {Number(resumo?.ibsCbsTotal2026 || 0).toLocaleString("pt-BR", {
                        minimumFractionDigits: 2,
                      })}
                    </strong>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Modal Oficial de Cancelamento Fiscal na Janela Legal (Evento e101101) */}
      <Modal
        aberto={Boolean(notaParaCancelar)}
        aoFechar={() => setNotaParaCancelar(null)}
        titulo={`Cancelar NFS-e Nº ${notaParaCancelar?.numeroNfse || ""} (Evento Sefin e101101)`}
      >
        <div className="space-y-4 text-xs">
          <div className="p-3 rounded-xl bg-amber-50 dark:bg-amber-950/50 border border-amber-200 dark:border-amber-500/40 text-amber-800 dark:text-amber-200">
            ⚠️ <strong>Atenção Fiscal:</strong> O cancelamento eletrônico transmitirá o evento{" "}
            <code>e101101</code> assinado digitalmente para a Sefin Nacional. Restam{" "}
            <strong>{notaParaCancelar?.diasRestantesCancelamento} dias</strong> dentro da janela
            legal de cancelamento.
          </div>

          <div>
            <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Código do Motivo Fiscal (Padrão Sefin Nacional) *
            </label>
            <select
              value={codigoMotivoCancelamento}
              onChange={(e) => setCodigoMotivoCancelamento(e.target.value as any)}
              className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-lg px-3 py-2 text-slate-900 dark:text-white focus:outline-none focus:border-cyan-500"
            >
              <option value="1">1 — Erro na emissão do documento fiscal</option>
              <option value="2">2 — Serviço não prestado / Desfazimento do negócio</option>
              <option value="9">9 — Outros motivos fiscais justificados</option>
            </select>
          </div>

          <div>
            <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Justificativa Detalhada do Cancelamento (15 a 255 caracteres) *
            </label>
            <textarea
              rows={3}
              value={justificativaCancelamento}
              onChange={(e) => setJustificativaCancelamento(e.target.value)}
              placeholder="Descreva o motivo do cancelamento desta NFS-e (mínimo de 15 caracteres)..."
              className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-lg p-2.5 text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:border-cyan-500"
            />
            <span className="text-[11px] text-slate-500 dark:text-slate-400">
              {justificativaCancelamento.trim().length} / 255 caracteres (mínimo 15)
            </span>
          </div>

          <div className="flex justify-end gap-2 pt-3 border-t border-slate-200 dark:border-slate-800">
            <Botao
              type="button"
              variante="secundario"
              onClick={() => setNotaParaCancelar(null)}
            >
              Voltar
            </Botao>
            <Botao
              type="button"
              variante="perigo"
              disabled={cancelandoNota || justificativaCancelamento.trim().length < 15}
              onClick={handleConfirmarCancelamento}
            >
              {cancelandoNota
                ? "Transmitindo Evento e101101..."
                : "Confirmar Cancelamento Fiscal"}
            </Botao>
          </div>
        </div>
      </Modal>

      {/* Modal de Exclusão de Rascunho/Rejeitada */}
      <Modal
        aberto={Boolean(notaParaExcluir)}
        aoFechar={() => setNotaParaExcluir(null)}
        titulo="Excluir Rascunho de DPS"
      >
        <div className="space-y-4 text-xs">
          <p className="text-slate-700 dark:text-slate-300">
            Tem certeza que deseja excluir permanentemente o rascunho{" "}
            <strong>DPS #{notaParaExcluir?.numeroDps}</strong> do tomador{" "}
            <strong>{notaParaExcluir?.tomadorRazaoSocial}</strong>?
          </p>
          <div className="flex justify-end gap-2 pt-3 border-t border-slate-200 dark:border-slate-800">
            <Botao type="button" variante="secundario" onClick={() => setNotaParaExcluir(null)}>
              Cancelar
            </Botao>
            <Botao
              type="button"
              variante="perigo"
              disabled={excluindoNota}
              onClick={handleConfirmarExclusao}
            >
              {excluindoNota ? "Excluindo..." : "Sim, Excluir Rascunho"}
            </Botao>
          </div>
        </div>
      </Modal>

      {/* Modal Interativo de Disparo WhatsApp & E-mail */}
      <ModalDisparoNfse
        aberto={Boolean(notaParaCompartilhar)}
        aoFechar={() => setNotaParaCompartilhar(null)}
        nota={notaParaCompartilhar}
      />
    </AdminLayout>
  );
}
