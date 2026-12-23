"use client";

import { useEffect, useState, useCallback } from "react";
import AdminLayout from "@/componentes/AdminLayout";
import { obterUrlApi } from "@/lib/api";
import {
  IconeEscudo,
  IconeCalendario,
  IconeAlerta,
  IconeCheck,
  IconeFechar,
  IconeEngrenagem,
  IconeDocumento,
} from "@/componentes/ui/IconesLGPD";

interface SolicitacaoLGPD {
  id: number;
  protocolo: string;
  nome: string;
  email: string;
  telefone?: string | null;
  tipoDireito: string;
  detalhes: string;
  status: string;
  prazoLimiteFormatado: string;
  criadoEmFormatado: string;
  dataConclusaoFormatada?: string | null;
  diasRestantes: number;
  atrasada: boolean;
  resposta?: string | null;
  atendidoPor?: { nome: string; email: string } | null;
}

export default function AdminSolicitacoesLGPDPage() {
  const [solicitacoes, setSolicitacoes] = useState<SolicitacaoLGPD[]>([]);
  const [filtroStatus, setFiltroStatus] = useState("TODOS");
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState<string | null>(null);

  // Modal de Atendimento / Resposta do DPO
  const [solicitacaoAtiva, setSolicitacaoAtiva] = useState<SolicitacaoLGPD | null>(null);
  const [novoStatus, setNovoStatus] = useState("ATENDIDO");
  const [parecerResposta, setParecerResposta] = useState("");
  const [salvandoResposta, setSalvandoResposta] = useState(false);

  const carregarSolicitacoes = useCallback(async () => {
    setCarregando(true);
    setErro(null);
    const token = localStorage.getItem("token");
    const urlApi = obterUrlApi();

    try {
      const url =
        filtroStatus === "TODOS"
          ? `${urlApi}/admin/solicitacoes-lgpd`
          : `${urlApi}/admin/solicitacoes-lgpd?status=${filtroStatus}`;

      const res = await fetch(url, {
        headers: { Authorization: `Bearer ${token}` },
      });

      const data = await res.json();
      if (res.ok && data.sucesso) {
        setSolicitacoes(data.dados);
      } else {
        setErro(data.erro?.mensagem || "Erro ao carregar solicitações LGPD.");
      }
    } catch {
      setErro("Falha ao comunicar com o servidor.");
    } finally {
      setCarregando(false);
    }
  }, [filtroStatus]);

  useEffect(() => {
    carregarSolicitacoes();
  }, [carregarSolicitacoes]);

  const abrirModalAtendimento = (solic: SolicitacaoLGPD) => {
    setSolicitacaoAtiva(solic);
    setNovoStatus(solic.status === "RECEBIDO" ? "EM_ANALISE" : solic.status);
    setParecerResposta(solic.resposta || "");
  };

  const salvarAtendimento = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!solicitacaoAtiva) return;

    setSalvandoResposta(true);
    const token = localStorage.getItem("token");
    const urlApi = obterUrlApi();

    try {
      const res = await fetch(`${urlApi}/admin/solicitacoes-lgpd/${solicitacaoAtiva.id}/status`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          status: novoStatus,
          resposta: parecerResposta,
        }),
      });

      const data = await res.json();
      if (res.ok && data.sucesso) {
        setSolicitacaoAtiva(null);
        carregarSolicitacoes();
      } else {
        alert(data.erro?.mensagem || "Erro ao atualizar solicitação.");
      }
    } catch {
      alert("Falha de conexão ao salvar parecer.");
    } finally {
      setSalvandoResposta(false);
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "RECEBIDO":
        return <span className="px-2.5 py-1 rounded-full text-xs font-semibold bg-amber-500/10 text-amber-400 border border-amber-500/30">Recebido</span>;
      case "EM_ANALISE":
        return <span className="px-2.5 py-1 rounded-full text-xs font-semibold bg-cyan-500/10 text-cyan-400 border border-cyan-500/30">Em Análise (DPO)</span>;
      case "ATENDIDO":
        return <span className="px-2.5 py-1 rounded-full text-xs font-semibold bg-emerald-500/10 text-emerald-400 border border-emerald-500/30">Atendido / Concluído</span>;
      case "REJEITADO_FUNDAMENTADO":
        return <span className="px-2.5 py-1 rounded-full text-xs font-semibold bg-rose-500/10 text-rose-400 border border-rose-500/30">Rejeitado Fundamentado</span>;
      default:
        return <span className="px-2.5 py-1 rounded-full text-xs font-semibold bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300">{status}</span>;
    }
  };

  return (
    <AdminLayout>
      <div className="space-y-6">
        {/* Cabeçalho */}
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pb-6 border-b border-slate-200 dark:border-white/10">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <span className="p-1.5 rounded-lg bg-cyan-500/10 border border-cyan-500/20 text-cyan-600 dark:text-cyan-400">
                <IconeEscudo className="w-5 h-5" />
              </span>
              <h1 className="text-base xl:text-lg font-heading font-bold text-slate-900 dark:text-white tracking-tight">
                Demandas de Titulares de Dados (Art. 18 LGPD)
              </h1>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Controle de prazos legais de atendimento (15 dias), emissão de pareceres do DPO e histórico de protocolos.
            </p>
          </div>

          <div className="flex items-center gap-3">
            <select
              value={filtroStatus}
              onChange={(e) => setFiltroStatus(e.target.value)}
              className="px-3.5 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-white/10 text-xs text-slate-900 dark:text-white outline-none shadow-sm"
            >
              <option value="TODOS">Todos os Status</option>
              <option value="RECEBIDO">Recebidos</option>
              <option value="EM_ANALISE">Em Análise</option>
              <option value="ATENDIDO">Atendidos</option>
              <option value="REJEITADO_FUNDAMENTADO">Rejeitados</option>
            </select>

            <button
              onClick={carregarSolicitacoes}
              className="btn-secundario btn-sm !rounded-xl inline-flex items-center gap-2"
            >
              <IconeEngrenagem className={`w-3.5 h-3.5 ${carregando ? "animate-spin" : ""}`} />
              Atualizar
            </button>
          </div>
        </div>

        {erro && (
          <div className="p-4 rounded-2xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-500/40 text-xs text-rose-800 dark:text-rose-300">
            {erro}
          </div>
        )}

        {/* Tabela de Demandas */}
        <div className="bg-white dark:bg-[#0b1021]/80 backdrop-blur-xl border border-slate-200/80 dark:border-white/10 rounded-3xl overflow-hidden shadow-sm dark:shadow-glass">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm text-slate-700 dark:text-slate-300">
              <thead className="text-xs uppercase bg-slate-50/90 dark:bg-white/[0.03] text-slate-600 dark:text-slate-400 border-b border-slate-200 dark:border-white/10">
                <tr>
                  <th className="px-6 py-4 font-semibold">Protocolo</th>
                  <th className="px-6 py-4 font-semibold">Titular / Contato</th>
                  <th className="px-6 py-4 font-semibold">Direito Pleiteado</th>
                  <th className="px-6 py-4 font-semibold">Data Abertura</th>
                  <th className="px-6 py-4 font-semibold">Prazo Legal (15d)</th>
                  <th className="px-6 py-4 font-semibold">Status</th>
                  <th className="px-6 py-4 font-semibold text-right">Ação</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-white/5">
                {carregando ? (
                  <tr>
                    <td colSpan={7} className="px-6 py-12 text-center text-slate-500 dark:text-slate-400">
                      <div className="inline-flex items-center gap-2">
                        <span className="w-4 h-4 rounded-full border-2 border-primary-500 border-t-transparent animate-spin" />
                        Carregando solicitações de titulares...
                      </div>
                    </td>
                  </tr>
                ) : solicitacoes.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="px-6 py-12 text-center text-slate-500 dark:text-slate-400">
                      Nenhuma solicitação de titular encontrada para o filtro selecionado.
                    </td>
                  </tr>
                ) : (
                  solicitacoes.map((s) => (
                    <tr key={s.id} className="hover:bg-slate-50/80 dark:hover:bg-white/[0.02] transition-colors">
                      <td className="px-6 py-4">
                        <div className="font-mono font-bold text-cyan-600 dark:text-cyan-400 text-xs">{s.protocolo}</div>
                      </td>
                      <td className="px-6 py-4">
                        <div className="font-semibold text-slate-900 dark:text-white">{s.nome}</div>
                        <div className="text-xs text-slate-500 dark:text-slate-400 flex items-center gap-1.5 mt-0.5">
                          <span>{s.email}</span>
                          {s.telefone && <span>• {s.telefone}</span>}
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <span className="px-2 py-0.5 rounded text-[11px] font-medium bg-slate-100 text-slate-700 border border-slate-200 dark:bg-slate-800 dark:text-slate-200 dark:border-slate-700">
                          {s.tipoDireito}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-xs text-slate-500 dark:text-slate-400">
                        {s.criadoEmFormatado}
                      </td>
                      <td className="px-6 py-4 text-xs">
                        <div className="flex items-center gap-1.5">
                          {s.status === "ATENDIDO" || s.status === "REJEITADO_FUNDAMENTADO" ? (
                            <span className="text-emerald-600 dark:text-emerald-400 font-medium">Concluído</span>
                          ) : s.atrasada ? (
                            <span className="text-rose-600 dark:text-rose-400 font-bold flex items-center gap-1">
                              <IconeAlerta className="w-3.5 h-3.5" /> Atrasada ({s.diasRestantes}d)
                            </span>
                          ) : (
                            <span className="text-amber-700 dark:text-amber-300 font-medium flex items-center gap-1">
                              <IconeCalendario className="w-3.5 h-3.5" /> Restam {s.diasRestantes} dias ({s.prazoLimiteFormatado})
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="px-6 py-4">{getStatusBadge(s.status)}</td>
                      <td className="px-6 py-4 text-right">
                        <button
                          onClick={() => abrirModalAtendimento(s)}
                          className="px-3.5 py-1.5 rounded-xl text-xs font-semibold text-white bg-cyan-600 hover:bg-cyan-500 transition inline-flex items-center gap-1.5 shadow-sm"
                        >
                          <IconeDocumento className="w-3.5 h-3.5" />
                          Tramitar / Responder
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Modal de Atendimento do DPO */}
        {solicitacaoAtiva && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-md animate-fade-in">
            <div className="bg-white dark:bg-[#0b1021] border border-slate-200 dark:border-white/15 rounded-3xl max-w-2xl w-full max-h-[90vh] flex flex-col shadow-2xl overflow-hidden">
              <div className="p-6 border-b border-slate-200 dark:border-white/10 flex items-center justify-between bg-slate-50/50 dark:bg-white/[0.02]">
                <div className="flex items-center gap-3">
                  <div className="p-2 rounded-xl bg-cyan-500/10 border border-cyan-500/30 text-cyan-600 dark:text-cyan-400">
                    <IconeEscudo className="w-6 h-6" />
                  </div>
                  <div>
                    <h2 className="text-sm font-heading font-bold text-slate-900 dark:text-white">
                      Tramitação da Demanda: {solicitacaoAtiva.protocolo}
                    </h2>
                    <p className="text-xs text-slate-500 dark:text-slate-400">Titular: {solicitacaoAtiva.nome} ({solicitacaoAtiva.email})</p>
                  </div>
                </div>
                <button
                  onClick={() => setSolicitacaoAtiva(null)}
                  className="p-2 rounded-xl text-slate-400 hover:text-slate-700 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-white/[0.06] transition"
                >
                  <IconeFechar className="w-5 h-5" />
                </button>
              </div>

              <form onSubmit={salvarAtendimento} className="p-6 overflow-y-auto space-y-4 text-xs text-slate-700 dark:text-slate-300">
                <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-900/80 border border-slate-200 dark:border-slate-800 space-y-2">
                  <div className="font-semibold text-slate-900 dark:text-white text-xs">Requerimento Original do Titular:</div>
                  <p className="text-slate-700 dark:text-slate-300 whitespace-pre-wrap leading-relaxed">
                    {solicitacaoAtiva.detalhes}
                  </p>
                  <div className="text-slate-500 text-[11px] pt-1">
                    Direito solicitado: <strong>{solicitacaoAtiva.tipoDireito}</strong> | Aberto em: {solicitacaoAtiva.criadoEmFormatado}
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-white mb-1.5">
                    Status da Solicitação *
                  </label>
                  <select
                    value={novoStatus}
                    onChange={(e) => setNovoStatus(e.target.value)}
                    className="w-full px-4 py-2.5 rounded-xl bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-800 text-xs text-slate-900 dark:text-white outline-none"
                  >
                    <option value="RECEBIDO">Recebido (Aguardando Análise)</option>
                    <option value="EM_ANALISE">Em Análise Técnica pelo DPO</option>
                    <option value="ATENDIDO">Atendido / Concluído (Direito Concedido)</option>
                    <option value="REJEITADO_FUNDAMENTADO">Rejeitado com Fundamentação Legal</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-white mb-1.5">
                    Parecer Conclusivo do DPO / Resposta Oficial ao Titular *
                  </label>
                  <textarea
                    rows={6}
                    required
                    value={parecerResposta}
                    onChange={(e) => setParecerResposta(e.target.value)}
                    placeholder="Redija o parecer detalhado informando as ações realizadas (ex: relatório de dados anexado, confirmação de anonimização ou exclusão, etc.)..."
                    className="w-full px-4 py-2.5 rounded-xl bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-800 text-xs text-slate-900 dark:text-white placeholder:text-slate-600 outline-none leading-relaxed"
                  />
                </div>

                <div className="pt-4 border-t border-white/10 flex items-center justify-end gap-3">
                  <button
                    type="button"
                    onClick={() => setSolicitacaoAtiva(null)}
                    className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-300 hover:text-white bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 transition"
                  >
                    Fechar
                  </button>
                  <button
                    type="submit"
                    disabled={salvandoResposta}
                    className="px-5 py-2 rounded-xl text-xs font-semibold text-white bg-cyan-600 hover:bg-cyan-500 shadow-md transition disabled:opacity-50 flex items-center gap-1.5"
                  >
                    <IconeCheck className="w-4 h-4" />
                    {salvandoResposta ? "Salvando Parecer..." : "Salvar e Atualizar Demanda"}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>
    </AdminLayout>
  );
}
