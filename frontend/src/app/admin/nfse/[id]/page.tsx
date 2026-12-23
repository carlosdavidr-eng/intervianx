"use client";

import { use, useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import AdminLayout from "@/componentes/AdminLayout";
import CabecalhoPagina from "@/componentes/admin/CabecalhoPagina";
import Badge from "@/componentes/ui/badge";
import Botao from "@/componentes/ui/botao";
import Modal from "@/componentes/ui/modal";
import { requisicaoApi } from "@/lib/api";

export default function DetalheNfseDanfsePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const emissaoId = Number(id);
  const router = useRouter();

  const [emissao, setEmissao] = useState<any | null>(null);
  const [htmlDanfse, setHtmlDanfse] = useState<string>("");
  const [carregando, setCarregando] = useState(true);
  const [processando, setProcessando] = useState(false);
  const [erro, setErro] = useState("");
  const [mensagem, setMensagem] = useState("");

  // Modal de Cancelamento dentro da Janela Legal (e101101)
  const [modalCancelarAberto, setModalCancelarAberto] = useState(false);
  const [codigoMotivo, setCodigoMotivo] = useState<"1" | "2" | "9">("1");
  const [motivoCancelamento, setMotivoCancelamento] = useState("");
  const [cancelando, setCancelando] = useState(false);

  const carregarDetalhes = useCallback(async () => {
    setCarregando(true);
    try {
      const [resDetalhe, resDanfse] = await Promise.all([
        requisicaoApi<any>(`/admin/nfse/emissoes/${emissaoId}`),
        requisicaoApi<{ htmlDanfse: string }>(`/admin/nfse/emissoes/${emissaoId}/danfse`),
      ]);

      if (resDetalhe.sucesso) {
        setEmissao(resDetalhe.dados);
      } else {
        setErro("Não foi possível carregar os dados desta NFS-e.");
      }

      if (resDanfse.sucesso && resDanfse.dados?.htmlDanfse) {
        setHtmlDanfse(resDanfse.dados.htmlDanfse);
      }
    } finally {
      setCarregando(false);
    }
  }, [emissaoId]);

  useEffect(() => {
    carregarDetalhes();
  }, [carregarDetalhes]);

  const handleTransmitirDps = async () => {
    setProcessando(true);
    setErro("");
    setMensagem("");
    try {
      const res = await requisicaoApi<any>(`/admin/nfse/emissoes/${emissaoId}/transmitir`, {
        method: "POST",
      });
      if (res.sucesso) {
        setMensagem(res.mensagem || "NFS-e autorizada com sucesso!");
      } else {
        setErro((!res.sucesso && res.erro?.mensagem) || "Erro ao transmitir DPS.");
      }
      await carregarDetalhes();
    } finally {
      setProcessando(false);
    }
  };

  const handleConfirmarCancelamento = async () => {
    if (motivoCancelamento.trim().length < 15) {
      setErro("Informe uma justificativa de cancelamento com pelo menos 15 caracteres.");
      return;
    }

    setCancelando(true);
    setErro("");
    try {
      const res = await requisicaoApi<any>(`/admin/nfse/emissoes/${emissaoId}/cancelar`, {
        method: "POST",
        body: JSON.stringify({
          codigoMotivo,
          motivoCancelamento: motivoCancelamento.trim(),
        }),
      });

      if (res.sucesso) {
        setMensagem(res.mensagem || "NFS-e cancelada com sucesso (Evento e101101).");
        setModalCancelarAberto(false);
        await carregarDetalhes();
      } else {
        setErro((!res.sucesso && res.erro?.mensagem) || "Erro ao cancelar NFS-e.");
      }
    } finally {
      setCancelando(false);
    }
  };

  const handleGerarSubstituta = async () => {
    setProcessando(true);
    setErro("");
    try {
      const res = await requisicaoApi<any>(`/admin/nfse/emissoes/${emissaoId}/substituir`, {
        method: "POST",
        body: JSON.stringify({}),
      });
      if (res.sucesso && res.dados?.id) {
        router.push(`/admin/nfse/${res.dados.id}/editar`);
      } else {
        setErro((!res.sucesso && res.erro?.mensagem) || "Falha ao gerar nota substituta.");
      }
    } finally {
      setProcessando(false);
    }
  };

  const handleBaixarXml = async () => {
    const res = await requisicaoApi<any>(`/admin/nfse/emissoes/${emissaoId}/xml`);
    if (res.sucesso && res.dados?.xmlPrincipal) {
      const blob = new Blob([res.dados.xmlPrincipal], { type: "application/xml;charset=utf-8" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = res.dados.nomeArquivo || `NFSe-${emissaoId}.xml`;
      a.click();
      URL.revokeObjectURL(url);
    }
  };

  const handleImprimirDanfseEmNovaJanela = () => {
    if (!htmlDanfse) return;
    const win = window.open("", "_blank");
    if (!win) return;
    win.document.open();
    win.document.write(htmlDanfse);
    win.document.close();
  };

  if (carregando) {
    return (
      <AdminLayout>
        <div className="p-10 text-center text-slate-400">
          Carregando detalhes fiscais e DANFSE Padrão Nacional...
        </div>
      </AdminLayout>
    );
  }

  if (!emissao) {
    return (
      <AdminLayout>
        <div className="p-10 text-center space-y-4">
          <p className="text-red-400">Nota Fiscal / DPS não localizada.</p>
          <Link href="/admin/nfse">
            <Botao type="button">Voltar para Listagem</Botao>
          </Link>
        </div>
      </AdminLayout>
    );
  }

  return (
    <AdminLayout>
      <div className="space-y-6">
        <CabecalhoPagina
          titulo={
            emissao.numeroNfse
              ? `NFS-e Nacional Nº ${emissao.numeroNfse} (DPS #${emissao.numeroDps})`
              : `Declaração DPS #${emissao.numeroDps} (${emissao.status})`
          }
          descricao={`Tomador: ${emissao.tomadorRazaoSocial} (${emissao.tomadorDocumento}) • Competência: ${emissao.dataCompetencia}`}
          acao={
            <div className="flex flex-wrap gap-2">
              <Link href="/admin/nfse">
                <Botao type="button" variante="secundario">
                  ← Voltar ao Cockpit
                </Botao>
              </Link>

              <Botao type="button" variante="secundario" onClick={handleBaixarXml}>
                📥 Baixar XML Oficial
              </Botao>

              <Botao
                type="button"
                variante="primario"
                onClick={handleImprimirDanfseEmNovaJanela}
              >
                🖨️ Abrir / Imprimir DANFSE (PDF)
              </Botao>
            </div>
          }
        />

        {mensagem && (
          <div className="p-4 rounded-xl bg-emerald-950/60 border border-emerald-500/40 text-emerald-200 text-sm">
            ✅ {mensagem}
          </div>
        )}

        {erro && (
          <div className="p-4 rounded-xl bg-red-950/60 border border-red-500/40 text-red-200 text-sm">
            ⚠️ {erro}
          </div>
        )}

        {/* Painel de Ciclo de Vida Fiscal, Janela de Cancelamento e Ações Rápidas */}
        <div className="p-5 rounded-2xl bg-white dark:bg-slate-900/70 border border-slate-200 dark:border-slate-800 shadow-sm flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2.5">
              <Badge
                variante={
                  emissao.status === "AUTORIZADA"
                    ? "sucesso"
                    : emissao.status === "CANCELADA"
                    ? "erro"
                    : emissao.status === "REJEITADA"
                    ? "atencao"
                    : "informacao"
                }
              >
                STATUS: {emissao.status}
              </Badge>

              <Badge variante={emissao.ambiente === "producao" ? "sucesso" : "atencao"}>
                AMBIENTE: {emissao.ambiente.toUpperCase()}
              </Badge>

              {emissao.status === "AUTORIZADA" && (
                <Badge variante={emissao.elegivelCancelamento ? "informacao" : "neutro"}>
                  {emissao.elegivelCancelamento
                    ? `⏳ Janela Legal de Cancelamento Aberta: ${emissao.diasRestantesCancelamento} dias restantes`
                    : "Janela Eletrônica de Cancelamento Encerrada"}
                </Badge>
              )}
            </div>

            {emissao.chaveAcessoNfse && (
              <div className="text-xs text-slate-700 dark:text-slate-300 font-mono break-all">
                Chave de Acesso 50 posições:{" "}
                <strong className="text-cyan-300">{emissao.chaveAcessoNfse}</strong>
              </div>
            )}

            {emissao.status === "CANCELADA" && (
              <div className="text-xs text-red-300">
                🚫 Cancelada em{" "}
                {emissao.dataCancelamento
                  ? new Date(emissao.dataCancelamento).toLocaleString("pt-BR")
                  : ""}{" "}
                • Protocolo: <strong>{emissao.protocoloCancelamento}</strong> • Motivo:{" "}
                {emissao.motivoCancelamento}
              </div>
            )}
          </div>

          <div className="flex flex-wrap gap-2">
            {["RASCUNHO", "REJEITADA"].includes(emissao.status) && (
              <>
                <Link href={`/admin/nfse/${emissao.id}/editar`}>
                  <Botao type="button" variante="secundario" tamanho="sm">
                    ✏️ Editar Dados da DPS
                  </Botao>
                </Link>
                <Botao
                  type="button"
                  variante="primario"
                  tamanho="sm"
                  disabled={processando}
                  onClick={handleTransmitirDps}
                >
                  {processando ? "Transmitindo..." : "🚀 Assinar e Emitir NFS-e Agora"}
                </Botao>
              </>
            )}

            {emissao.status === "AUTORIZADA" && (
              <>
                <Botao
                  type="button"
                  variante="secundario"
                  tamanho="sm"
                  disabled={processando}
                  onClick={handleGerarSubstituta}
                >
                  🔄 Emitir NFS-e Substituta
                </Botao>

                {emissao.elegivelCancelamento && (
                  <Botao
                    type="button"
                    variante="perigo"
                    tamanho="sm"
                    onClick={() => setModalCancelarAberto(true)}
                  >
                    🚫 Cancelar Nota (Dentro da Janela Legal)
                  </Botao>
                )}
              </>
            )}
          </div>
        </div>

        {/* Visualizador Embutido do DANFSE Padrão Nacional */}
        {htmlDanfse && (
          <div className="rounded-2xl bg-white dark:bg-slate-900/70 border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden">
            <div className="px-5 py-3 bg-slate-50 dark:bg-slate-950 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300">
                Visualização Oficial do DANFSE (Documento Auxiliar da NFS-e Padrão Nacional)
              </span>
              <button
                type="button"
                onClick={handleImprimirDanfseEmNovaJanela}
                className="text-xs text-cyan-400 hover:underline font-semibold"
              >
                🖨️ Abrir em Tela Cheia para Impressão / PDF
              </button>
            </div>
            <iframe
              title="DANFSE Padrão Nacional"
              srcDoc={htmlDanfse}
              className="w-full h-[760px] bg-white border-0"
            />
          </div>
        )}

        {/* Trilha de Eventos e Comunicação com a Sefin Nacional */}
        <div className="p-6 rounded-2xl bg-white dark:bg-slate-900/70 border border-slate-200 dark:border-slate-800 shadow-sm space-y-4">
          <h3 className="text-sm font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300">
            Histórico de Transmissões e Eventos Fiscais (Sefin Nacional / ADN)
          </h3>

          <div className="space-y-2.5">
            {(emissao.historicoEventos || []).map((ev: any) => (
              <div
                key={ev.id}
                className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 text-xs"
              >
                <div>
                  <span className="font-mono font-bold text-cyan-400">{ev.tipoEvento}</span>
                  <span className="mx-2 text-slate-600">•</span>
                  <span className="text-slate-800 dark:text-slate-200">{ev.mensagemRetorno}</span>
                </div>
                <div className="text-[11px] text-slate-400 font-mono shrink-0">
                  HTTP {ev.statusHttp || 200} • {ev.tempoRespostaMs || 15}ms •{" "}
                  {new Date(ev.criadoEm).toLocaleString("pt-BR")}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Modal de Cancelamento na Janela Legal (e101101) */}
      <Modal
        aberto={modalCancelarAberto}
        aoFechar={() => setModalCancelarAberto(false)}
        titulo={`Cancelar NFS-e Nº ${emissao.numeroNfse} (Evento e101101)`}
      >
        <div className="space-y-4 text-xs">
          <div className="p-3 rounded-xl bg-amber-50 dark:bg-amber-950/50 border border-amber-300 dark:border-amber-500/40 text-amber-900 dark:text-amber-200">
            Restam <strong>{emissao.diasRestantesCancelamento} dias</strong> dentro da janela legal
            para cancelamento eletrônico desta NFS-e.
          </div>

          <div>
            <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Motivo Fiscal (Tabela Sefin Nacional) *
            </label>
            <select
              value={codigoMotivo}
              onChange={(e) => setCodigoMotivo(e.target.value as any)}
              className="w-full bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-lg px-3 py-2 text-slate-900 dark:text-white"
            >
              <option value="1">1 — Erro na emissão</option>
              <option value="2">2 — Serviço não prestado</option>
              <option value="9">9 — Outros</option>
            </select>
          </div>

          <div>
            <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Justificativa Detalhada (15 a 255 caracteres) *
            </label>
            <textarea
              rows={3}
              value={motivoCancelamento}
              onChange={(e) => setMotivoCancelamento(e.target.value)}
              placeholder="Descreva o motivo do cancelamento fiscal..."
              className="w-full bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-lg p-2.5 text-slate-900 dark:text-white"
            />
          </div>

          <div className="flex justify-end gap-2 pt-3 border-t border-slate-200 dark:border-slate-800">
            <Botao type="button" variante="secundario" onClick={() => setModalCancelarAberto(false)}>
              Fechar
            </Botao>
            <Botao
              type="button"
              variante="perigo"
              disabled={cancelando || motivoCancelamento.trim().length < 15}
              onClick={handleConfirmarCancelamento}
            >
              {cancelando ? "Transmitindo Evento e101101..." : "Confirmar Cancelamento da Nota"}
            </Botao>
          </div>
        </div>
      </Modal>
    </AdminLayout>
  );
}
