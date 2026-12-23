"use client";

import { useState, useEffect } from "react";
import AdminLayout from "@/componentes/AdminLayout";
import Botao from "@/componentes/ui/botao";
import Badge from "@/componentes/ui/badge";
import Modal from "@/componentes/ui/modal";
import { requisicaoApi } from "@/lib/api";
import {
  IconeCadeado,
  IconeRecarregar,
  IconeSmartphone,
  IconeLaptop,
  IconeEstrela,
} from "@/componentes/ui/IconesModernos";

interface SessaoItem {
  id: string;
  ip: string | null;
  dispositivo: string;
  navegador: string;
  sistemaOperacional: string;
  criadoEm: string;
  ultimoAcesso: string;
  expiraEm: string;
  status: string;
  revogado: boolean;
  expirada: boolean;
  atual: boolean;
}

interface RespostaSessoes {
  totalSessoes: number;
  totalAtivas: number;
  sessoes: SessaoItem[];
}

export default function SessoesAdmin() {
  const [dados, setDados] = useState<RespostaSessoes | null>(null);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState("");
  const [revogandoId, setRevogandoId] = useState<string | null>(null);
  const [revogandoTodas, setRevogandoTodas] = useState(false);
  const [confirmarRevogarOutras, setConfirmarRevogarOutras] = useState(false);

  const carregarSessoes = async () => {
    setCarregando(true);
    setErro("");
    try {
      const resp = await requisicaoApi<RespostaSessoes>("/admin/sessoes");
      if (resp.sucesso) {
        setDados(resp.dados);
      } else {
        setErro(resp.erro?.mensagem || "Não foi possível carregar as sessões ativas.");
      }
    } catch {
      setErro("Erro de comunicação ao carregar sessões.");
    } finally {
      setCarregando(false);
    }
  };

  useEffect(() => {
    carregarSessoes();
  }, []);

  const revogarSessaoIndividual = async (id: string) => {
    setRevogandoId(id);
    try {
      const resp = await requisicaoApi<{ ehSessaoAtual: boolean }>(`/admin/sessoes/${id}`, {
        method: "DELETE",
      });
      if (resp.sucesso) {
        if (resp.dados?.ehSessaoAtual) {
          localStorage.removeItem("token");
          localStorage.removeItem("tokenAtualizacao");
          localStorage.removeItem("ultimoAcessoAdmin");
          window.location.replace("/admin");
        } else {
          carregarSessoes();
        }
      }
    } catch (err) {
      console.error(err);
    } finally {
      setRevogandoId(null);
    }
  };

  const revogarTodasOutras = async () => {
    setRevogandoTodas(true);
    try {
      const resp = await requisicaoApi<{ sessoesEncerradas: number }>("/admin/sessoes/outras", {
        method: "DELETE",
      });
      if (resp.sucesso) {
        setConfirmarRevogarOutras(false);
        carregarSessoes();
      }
    } catch (err) {
      console.error(err);
    } finally {
      setRevogandoTodas(false);
    }
  };

  const obterIconeDispositivo = (dispositivo: string, so: string) => {
    if (dispositivo === "Mobile") return <IconeSmartphone className="w-5 h-5 text-indigo-400" />;
    if (dispositivo === "Tablet") return <IconeSmartphone className="w-5 h-5 text-indigo-400" />;
    if (so === "macOS" || so === "Windows") return <IconeLaptop className="w-5 h-5 text-blue-400" />;
    return (
      <svg className="w-5 h-5 text-cyan-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M9.75 17L9 20l-1 1h8l-1-1-.75-3M3 13h18M5 17h14a2 2 0 002-2V5a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
      </svg>
    );
  };

  return (
    <AdminLayout>
      <div className="space-y-6">
        {/* Cabeçalho */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-200 dark:border-slate-800">
          <div>
            <h1 className="text-base xl:text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <IconeCadeado className="w-6 h-6 text-indigo-500 dark:text-indigo-400" />
              <span>Sessões & Dispositivos Conectados</span>
            </h1>
            <p className="text-slate-500 dark:text-slate-400 text-sm mt-1">
              Monitore onde sua conta está logada e encerre sessões remotamente em outros dispositivos.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Botao
              variante="secundario"
              onClick={carregarSessoes}
              carregando={carregando}
              className="inline-flex items-center gap-1.5"
            >
              <IconeRecarregar className="w-3.5 h-3.5 text-primary-500" />
              <span>Atualizar</span>
            </Botao>
            <button
              onClick={() => setConfirmarRevogarOutras(true)}
              className="px-4 py-2.5 bg-rose-50 hover:bg-rose-100 dark:bg-rose-600/20 dark:hover:bg-rose-600/30 text-rose-700 dark:text-rose-300 border border-rose-200 dark:border-rose-500/30 rounded-lg text-sm font-semibold transition flex items-center gap-2"
            >
              <svg className="w-4 h-4 text-rose-600 dark:text-rose-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M18.364 18.364A9 9 0 005.636 5.636m12.728 12.728A9 9 0 015.636 5.636m12.728 12.728L5.636 5.636" />
              </svg>
              <span>Desconectar Outros Dispositivos</span>
            </button>
          </div>
        </div>

        {/* Alerta de Segurança / Inatividade */}
        <div className="p-4 rounded-xl bg-blue-50 dark:bg-blue-500/10 border border-blue-200 dark:border-blue-500/20 flex items-start gap-3">
          <svg className="w-5 h-5 text-blue-600 dark:text-blue-400 shrink-0 mt-0.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
          <div className="text-xs sm:text-sm text-blue-900 dark:text-blue-200">
            <strong>Política de Segurança Ativa:</strong> As sessões são encerradas automaticamente após{" "}
            <strong>3 horas de inatividade</strong> contínua. Para sua proteção, trocas de senha encerram todas as outras conexões imediatamente.
          </div>
        </div>

        {erro && (
          <div className="p-4 rounded-xl bg-rose-50 dark:bg-red-500/15 border border-rose-200 dark:border-red-500/30 text-rose-800 dark:text-red-300 text-sm">
            {erro}
          </div>
        )}

        {/* Resumo de Métricas */}
        {dados && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            <div className="p-5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-sm">
              <div className="text-xs text-slate-500 dark:text-slate-400 font-medium uppercase tracking-wider">Sessões Ativas Agora</div>
              <div className="text-lg xl:text-[22px] font-extrabold text-emerald-600 dark:text-emerald-400 mt-2">{dados.totalAtivas}</div>
            </div>
            <div className="p-5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-sm">
              <div className="text-xs text-slate-500 dark:text-slate-400 font-medium uppercase tracking-wider">Histórico Registrado</div>
              <div className="text-lg xl:text-[22px] font-extrabold text-blue-600 dark:text-blue-400 mt-2">{dados.totalSessoes}</div>
            </div>
            <div className="p-5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-sm">
              <div className="text-xs text-slate-500 dark:text-slate-400 font-medium uppercase tracking-wider">Timeout de Ausência</div>
              <div className="text-lg xl:text-[22px] font-extrabold text-amber-600 dark:text-amber-400 mt-2">5 Minutos</div>
            </div>
          </div>
        )}

        {/* Lista de Sessões */}
        <div className="space-y-3">
          <h2 className="text-sm font-semibold text-slate-900 dark:text-white">Dispositivos Conectados</h2>

          {carregando ? (
            <div className="p-12 text-center text-slate-500">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-500 mx-auto mb-3"></div>
              Carregando conexões ativas...
            </div>
          ) : dados?.sessoes.length === 0 ? (
            <div className="p-8 text-center bg-white dark:bg-slate-900 rounded-xl border border-slate-200/80 dark:border-slate-800 text-slate-500 dark:text-slate-400 shadow-sm">
              Nenhuma sessão ativa encontrada.
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-3">
              {dados?.sessoes.map((s) => (
                <div
                  key={s.id}
                  className={`p-5 rounded-xl border transition-all flex flex-col md:flex-row md:items-center justify-between gap-4 shadow-sm ${
                    s.atual
                      ? "bg-white dark:bg-slate-900/90 border-blue-300 dark:border-blue-500/40 shadow-blue-500/5"
                      : s.status === "Ativa"
                      ? "bg-white dark:bg-slate-900 border-slate-200/80 dark:border-slate-800"
                      : "bg-slate-50 dark:bg-slate-950/60 border-slate-200 dark:border-slate-800/40 opacity-70"
                  }`}
                >
                  <div className="flex items-start gap-4">
                    <div className="w-12 h-12 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 flex items-center justify-center text-lg xl:text-[22px] shrink-0">
                      {obterIconeDispositivo(s.dispositivo, s.sistemaOperacional)}
                    </div>
                    <div>
                      <div className="flex items-center gap-2.5 flex-wrap">
                        <span className="font-semibold text-slate-900 dark:text-white text-base">
                          {s.navegador} no {s.sistemaOperacional}
                        </span>
                        {s.atual && (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-semibold bg-blue-50 dark:bg-blue-500/20 text-blue-700 dark:text-blue-300 border border-blue-200 dark:border-blue-500/30">
                            <IconeEstrela className="w-3 h-3 text-amber-500" />
                            <span>Este Dispositivo (Atual)</span>
                          </span>
                        )}
                        <span
                          className={`px-2 py-0.5 rounded-full text-xs font-semibold ${
                            s.status === "Ativa"
                              ? "bg-emerald-50 dark:bg-emerald-500/15 text-emerald-800 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-500/30"
                              : s.status === "Revogada"
                              ? "bg-rose-50 dark:bg-rose-500/15 text-rose-800 dark:text-rose-400 border border-rose-200 dark:border-rose-500/30"
                              : "bg-slate-100 text-slate-600 dark:bg-slate-700 dark:text-slate-400 border border-slate-200 dark:border-transparent"
                          }`}
                        >
                          {s.status}
                        </span>
                      </div>

                      <div className="flex items-center gap-4 text-xs text-slate-500 dark:text-slate-400 mt-2 flex-wrap">
                        <span><strong>IP:</strong> {s.ip || "127.0.0.1"}</span>
                        <span><strong>Última Atividade:</strong> {new Date(s.ultimoAcesso).toLocaleString("pt-BR")}</span>
                        <span><strong>Conectado em:</strong> {new Date(s.criadoEm).toLocaleDateString("pt-BR")}</span>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 self-end md:self-center shrink-0">
                    {s.status === "Ativa" && (
                      <button
                        onClick={() => revogarSessaoIndividual(s.id)}
                        disabled={revogandoId === s.id}
                        className={`px-3.5 py-1.5 rounded-lg text-xs font-medium transition ${
                          s.atual
                            ? "bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 dark:bg-rose-600/20 dark:hover:bg-rose-600/30 dark:text-rose-300 dark:border-rose-500/30"
                            : "bg-slate-100 hover:bg-rose-50 text-slate-700 hover:text-rose-700 border border-slate-200 hover:border-rose-200 dark:bg-slate-800 dark:hover:bg-rose-600/20 dark:text-slate-300 dark:hover:text-rose-300 dark:hover:border-rose-500/30 dark:border-slate-700"
                        }`}
                      >
                        {revogandoId === s.id ? "Encerrando..." : s.atual ? "Desconectar Agora" : "Encerrar Sessão"}
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Modal Confirmar Revogar Outras Sessões */}
      <Modal
        aberto={confirmarRevogarOutras}
        aoFechar={() => setConfirmarRevogarOutras(false)}
        titulo="Desconectar Outros Dispositivos"
      >
        <div className="space-y-4">
          <p className="text-slate-600 dark:text-slate-300 text-sm">
            Tem certeza de que deseja encerrar a conexão de todos os outros computadores e smartphones? Apenas este navegador permanecerá conectado.
          </p>
          <div className="flex justify-end gap-3 pt-4">
            <button
              type="button"
              onClick={() => setConfirmarRevogarOutras(false)}
              className="px-4 py-2 text-sm text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition"
            >
              Cancelar
            </button>
            <button
              type="button"
              onClick={revogarTodasOutras}
              disabled={revogandoTodas}
              className="px-4 py-2 text-sm bg-rose-600 hover:bg-rose-700 text-white font-medium rounded-lg transition"
            >
              {revogandoTodas ? "Desconectando..." : "Sim, Desconectar Todos"}
            </button>
          </div>
        </div>
      </Modal>
    </AdminLayout>
  );
}
