"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import AdminLayout from "@/componentes/AdminLayout";
import { obterUrlApi } from "@/lib/api";

interface ServicoAgendaAdmin {
  id: number;
  nome: string;
  slug: string;
  titulo: string;
  descricaoCurta?: string | null;
  descricao: string;
  duracaoMinutos: number;
  precoReferencia?: string | number | null;
  permiteAgendamento: boolean;
  ativo: boolean;
  ordem: number;
}

function formatarMoeda(valor?: string | number | null): string {
  if (valor === null || valor === undefined || valor === "") return "Sob consulta";
  const num = Number(valor);
  if (Number.isNaN(num) || num <= 0) return "Sob consulta";
  return num.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
}

export default function AdminAgendamentosServicosPage() {
  const [servicos, setServicos] = useState<ServicoAgendaAdmin[]>([]);
  const [carregando, setCarregando] = useState(true);
  const [mensagem, setMensagem] = useState<string | null>(null);
  const [erro, setErro] = useState<string | null>(null);

  const [modalAberto, setModalAberto] = useState(false);
  const [editandoId, setEditandoId] = useState<number | null>(null);
  const [nome, setNome] = useState("");
  const [titulo, setTitulo] = useState("");
  const [descricaoCurta, setDescricaoCurta] = useState("");
  const [duracaoMinutos, setDuracaoMinutos] = useState(60);
  const [precoReferencia, setPrecoReferencia] = useState("");
  const [ordem, setOrdem] = useState(0);
  const [permiteAgendamento, setPermiteAgendamento] = useState(true);
  const [ativo, setAtivo] = useState(true);
  const [salvando, setSalvando] = useState(false);

  const carregar = useCallback(async () => {
    setCarregando(true);
    setErro(null);
    const token = localStorage.getItem("token");
    try {
      const res = await fetch(`${obterUrlApi()}/admin/agendamentos/servicos`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const json = await res.json();
      if (res.ok && json.sucesso) {
        setServicos(json.dados || []);
      } else {
        setErro(json.erro?.mensagem || "Erro ao carregar serviços.");
      }
    } catch {
      setErro("Falha de conexão com a API.");
    } finally {
      setCarregando(false);
    }
  }, []);

  useEffect(() => {
    carregar();
  }, [carregar]);

  const abrirNovo = () => {
    setEditandoId(null);
    setNome("");
    setTitulo("");
    setDescricaoCurta("");
    setDuracaoMinutos(60);
    setPrecoReferencia("");
    setOrdem(servicos.length + 1);
    setPermiteAgendamento(true);
    setAtivo(true);
    setModalAberto(true);
  };

  const abrirEditar = (s: ServicoAgendaAdmin) => {
    setEditandoId(s.id);
    setNome(s.nome);
    setTitulo(s.titulo || s.nome);
    setDescricaoCurta(s.descricaoCurta || "");
    setDuracaoMinutos(s.duracaoMinutos || 60);
    setPrecoReferencia(
      s.precoReferencia !== null && s.precoReferencia !== undefined
        ? String(s.precoReferencia)
        : ""
    );
    setOrdem(s.ordem || 0);
    setPermiteAgendamento(Boolean(s.permiteAgendamento));
    setAtivo(Boolean(s.ativo));
    setModalAberto(true);
  };

  const salvar = async (e: React.FormEvent) => {
    e.preventDefault();
    setSalvando(true);
    setMensagem(null);
    setErro(null);
    const token = localStorage.getItem("token");

    const payload = {
      nome,
      titulo: titulo || nome,
      descricaoCurta,
      duracaoMinutos: Number(duracaoMinutos),
      precoReferencia: precoReferencia !== "" ? Number(precoReferencia) : null,
      permiteAgendamento,
      ativo,
      ordem: Number(ordem),
    };

    try {
      const url = editandoId
        ? `${obterUrlApi()}/admin/agendamentos/servicos/${editandoId}`
        : `${obterUrlApi()}/admin/agendamentos/servicos`;
      const method = editandoId ? "PUT" : "POST";

      const res = await fetch(url, {
        method,
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(payload),
      });
      const json = await res.json();
      if (res.ok && json.sucesso) {
        setModalAberto(false);
        setMensagem(
          editandoId
            ? "Serviço atualizado com sucesso!"
            : "Novo serviço cadastrado com sucesso!"
        );
        await carregar();
      } else {
        setErro(json.erro?.mensagem || "Falha ao salvar serviço.");
      }
    } catch {
      setErro("Erro de rede ao salvar serviço.");
    } finally {
      setSalvando(false);
    }
  };

  const excluir = async (s: ServicoAgendaAdmin) => {
    if (!confirm(`Deseja excluir/desativar "${s.nome}"?`)) return;
    setMensagem(null);
    setErro(null);
    const token = localStorage.getItem("token");
    try {
      const res = await fetch(
        `${obterUrlApi()}/admin/agendamentos/servicos/${s.id}`,
        {
          method: "DELETE",
          headers: { Authorization: `Bearer ${token}` },
        }
      );
      const json = await res.json();
      if (res.ok && json.sucesso) {
        setMensagem(
          json.dados?.desativado
            ? "Serviço possui agendamentos vinculados e foi desativado."
            : "Serviço excluído com sucesso!"
        );
        await carregar();
      } else {
        setErro(json.erro?.mensagem || "Erro ao excluir serviço.");
      }
    } catch {
      setErro("Erro de rede ao excluir serviço.");
    }
  };

  return (
    <AdminLayout
      titulo="Serviços & Valores da Agenda"
      subtitulo="Cadastre, edite, defina duração, valores de referência e habilite serviços para agendamento online com Google Meet."
    >
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Link
            href="/admin/agendamentos"
            className="btn-secundario btn-sm !rounded-xl"
          >
            ← Voltar para Agenda
          </Link>

          <button
            type="button"
            onClick={abrirNovo}
            className="btn-primario btn-sm !rounded-xl shadow-glow-primary"
          >
            + Cadastrar Novo Serviço
          </button>
        </div>

        {mensagem && (
          <div className="p-3.5 rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-xs font-semibold text-emerald-700 dark:text-emerald-300">
            {mensagem}
          </div>
        )}
        {erro && (
          <div className="p-3.5 rounded-xl bg-rose-500/15 border border-rose-500/30 text-xs font-semibold text-rose-700 dark:text-rose-300">
            {erro}
          </div>
        )}

        <div className="rounded-2xl overflow-hidden bg-white dark:bg-white/[0.03] border border-slate-200 dark:border-white/10 shadow-sm overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-white/[0.02] text-slate-500 dark:text-slate-400 uppercase text-[11px]">
                <th className="py-3.5 px-4">Ordem</th>
                <th className="py-3.5 px-4">Serviço</th>
                <th className="py-3.5 px-4">Duração</th>
                <th className="py-3.5 px-4">Valor</th>
                <th className="py-3.5 px-4">Agenda Online</th>
                <th className="py-3.5 px-4">Status</th>
                <th className="py-3.5 px-4 text-right">Ações</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-white/5">
              {carregando ? (
                <tr>
                  <td colSpan={7} className="py-8 text-center text-slate-500">
                    Carregando serviços...
                  </td>
                </tr>
              ) : servicos.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-8 text-center text-slate-500">
                    Nenhum serviço cadastrado ainda.
                  </td>
                </tr>
              ) : (
                servicos.map((s) => (
                  <tr
                    key={s.id}
                    className="hover:bg-slate-50/80 dark:hover:bg-white/[0.02]"
                  >
                    <td className="py-3.5 px-4 font-bold text-slate-500">
                      #{s.ordem}
                    </td>
                    <td className="py-3.5 px-4">
                      <div className="font-bold text-slate-900 dark:text-white">
                        {s.nome}
                      </div>
                      {s.descricaoCurta && (
                        <div className="text-[11px] text-slate-500 line-clamp-1 max-w-md">
                          {s.descricaoCurta}
                        </div>
                      )}
                    </td>
                    <td className="py-3.5 px-4 font-semibold">
                      {s.duracaoMinutos} min
                    </td>
                    <td className="py-3.5 px-4 font-bold text-emerald-700 dark:text-emerald-400">
                      {formatarMoeda(s.precoReferencia)}
                    </td>
                    <td className="py-3.5 px-4">
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                          s.permiteAgendamento
                            ? "bg-primary-500/15 text-primary-700 dark:text-primary-300"
                            : "bg-slate-200 dark:bg-white/10 text-slate-500"
                        }`}
                      >
                        {s.permiteAgendamento ? "Habilitado" : "Oculto"}
                      </span>
                    </td>
                    <td className="py-3.5 px-4">
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                          s.ativo
                            ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"
                            : "bg-rose-500/15 text-rose-700 dark:text-rose-300"
                        }`}
                      >
                        {s.ativo ? "Ativo" : "Inativo"}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-right whitespace-nowrap space-x-2">
                      <button
                        type="button"
                        onClick={() => abrirEditar(s)}
                        className="px-2.5 py-1 rounded-lg bg-indigo-500/15 text-indigo-700 dark:text-indigo-300 font-bold hover:bg-indigo-500/25"
                      >
                        Editar
                      </button>
                      <button
                        type="button"
                        onClick={() => excluir(s)}
                        className="px-2.5 py-1 rounded-lg bg-rose-500/15 text-rose-700 dark:text-rose-300 font-bold hover:bg-rose-500/25"
                      >
                        Excluir
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {modalAberto && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm">
          <form
            onSubmit={salvar}
            className="w-full max-w-lg rounded-3xl p-6 sm:p-8 bg-white dark:bg-[#0b1120] border border-slate-200 dark:border-white/15 space-y-4 shadow-2xl"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-heading font-extrabold text-slate-900 dark:text-white">
                {editandoId ? "Editar Serviço" : "Cadastrar Novo Serviço"}
              </h3>
              <button
                type="button"
                onClick={() => setModalAberto(false)}
                className="text-slate-400 hover:text-slate-700 dark:hover:text-white"
              >
                ✕
              </button>
            </div>

            <div>
              <label className="block text-xs font-bold mb-1">
                Nome do Serviço *
              </label>
              <input
                type="text"
                required
                value={nome}
                onChange={(e) => setNome(e.target.value)}
                placeholder="Ex.: Tráfego Pago (por Conta de Anúncio)"
                className="w-full px-3.5 py-2 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-white/10 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-bold mb-1">
                Título / Faixa de Preço
              </label>
              <input
                type="text"
                value={titulo}
                onChange={(e) => setTitulo(e.target.value)}
                placeholder="Ex.: Gestão de Tráfego Pago — R$ 600"
                className="w-full px-3.5 py-2 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-white/10 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-bold mb-1">
                Descrição Curta (exibida no card de agendamento)
              </label>
              <textarea
                rows={2}
                value={descricaoCurta}
                onChange={(e) => setDescricaoCurta(e.target.value)}
                placeholder="Resumo do serviço e faixa de valores..."
                className="w-full px-3.5 py-2 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-white/10 text-sm"
              />
            </div>

            <div className="grid grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-bold mb-1">
                  Duração (min) *
                </label>
                <input
                  type="number"
                  min={15}
                  max={480}
                  required
                  value={duracaoMinutos}
                  onChange={(e) => setDuracaoMinutos(Number(e.target.value))}
                  className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-white/10 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-bold mb-1">
                  Valor (R$)
                </label>
                <input
                  type="number"
                  min={0}
                  step="0.01"
                  value={precoReferencia}
                  onChange={(e) => setPrecoReferencia(e.target.value)}
                  placeholder="600.00"
                  className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-white/10 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-bold mb-1">Ordem</label>
                <input
                  type="number"
                  min={0}
                  value={ordem}
                  onChange={(e) => setOrdem(Number(e.target.value))}
                  className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-white/10 text-sm"
                />
              </div>
            </div>

            <div className="flex flex-wrap gap-6 pt-1">
              <label className="flex items-center gap-2 text-xs font-semibold cursor-pointer">
                <input
                  type="checkbox"
                  checked={permiteAgendamento}
                  onChange={(e) => setPermiteAgendamento(e.target.checked)}
                />
                <span>Disponível para agendamento online</span>
              </label>

              <label className="flex items-center gap-2 text-xs font-semibold cursor-pointer">
                <input
                  type="checkbox"
                  checked={ativo}
                  onChange={(e) => setAtivo(e.target.checked)}
                />
                <span>Serviço ativo</span>
              </label>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setModalAberto(false)}
                className="btn-secundario btn-sm !rounded-xl"
              >
                Cancelar
              </button>
              <button
                type="submit"
                disabled={salvando}
                className="btn-primario btn-sm !rounded-xl"
              >
                {salvando ? "Salvando..." : "Salvar Serviço"}
              </button>
            </div>
          </form>
        </div>
      )}
    </AdminLayout>
  );
}
