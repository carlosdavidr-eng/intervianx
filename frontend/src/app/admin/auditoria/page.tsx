"use client";

import { useState, useEffect, useCallback } from "react";
import AdminLayout from "@/componentes/AdminLayout";
import Botao from "@/componentes/ui/botao";
import { requisicaoApi, obterUrlApi } from "@/lib/api";
import {
  IconeRecarregar,
  IconeDownload,
  IconeDocumento,
} from "@/componentes/ui/IconesModernos";

interface LogItem {
  id: number;
  usuarioId: number | null;
  usuarioNome: string | null;
  usuarioEmail: string | null;
  acao: string;
  modulo: string;
  descricao: string;
  detalhesJson: string | null;
  ip: string | null;
  userAgent: string | null;
  criadoEm: string;
}

interface RespostaAuditoria {
  total: number;
  pagina: number;
  totalPaginas: number;
  logs: LogItem[];
}

export default function AuditoriaAdmin() {
  const [dados, setDados] = useState<RespostaAuditoria | null>(null);
  const [carregando, setCarregando] = useState(true);
  const [moduloFiltro, setModuloFiltro] = useState("");
  const [busca, setBusca] = useState("");
  const [pagina, setPagina] = useState(1);

  const baseUrl = obterUrlApi();

  const carregarLogs = useCallback(
    async (p = 1, mod = moduloFiltro) => {
      setCarregando(true);
      try {
        const query = new URLSearchParams();
        query.set("pagina", p.toString());
        query.set("limite", "50");
        if (mod) query.set("modulo", mod);

        const resp = await requisicaoApi<RespostaAuditoria>(`/admin/auditoria?${query.toString()}`);
        if (resp.sucesso) {
          setDados(resp.dados);
          setPagina(p);
        }
      } catch (err) {
        console.error("Erro ao carregar auditoria:", err);
      } finally {
        setCarregando(false);
      }
    },
    [moduloFiltro]
  );

  useEffect(() => {
    carregarLogs(1, moduloFiltro);
  }, [carregarLogs, moduloFiltro]);

  const exportarCsv = () => {
    const token = localStorage.getItem("token");
    window.open(`${baseUrl}/admin/auditoria/exportar/csv?token=${token}`, "_blank");
  };

  const obterBadgeAcao = (acao: string) => {
    if (acao.includes("SUCESSO") || acao.includes("CRIADO") || acao.includes("REDEFINIDA")) {
      return "bg-emerald-500/15 text-emerald-300 border-emerald-500/30";
    }
    if (acao.includes("FALHA") || acao.includes("BLOQUEADA") || acao.includes("EXCLUIDO")) {
      return "bg-rose-500/15 text-rose-300 border-rose-500/30";
    }
    if (acao.includes("TIMEOUT") || acao.includes("REVOGADA")) {
      return "bg-amber-500/15 text-amber-300 border-amber-500/30";
    }
    return "bg-blue-500/15 text-blue-300 border-blue-500/30";
  };

  const logsFiltrados = dados?.logs.filter((l) => {
    const termo = busca.toLowerCase();
    return (
      (l.descricao && l.descricao.toLowerCase().includes(termo)) ||
      (l.usuarioNome && l.usuarioNome.toLowerCase().includes(termo)) ||
      (l.acao && l.acao.toLowerCase().includes(termo)) ||
      (l.ip && l.ip.includes(termo))
    );
  });

  return (
    <AdminLayout>
      <div className="space-y-6">
        {/* Cabeçalho */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-200 dark:border-slate-800">
          <div>
            <h1 className="text-base xl:text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <IconeDocumento className="w-6 h-6 text-blue-500 dark:text-blue-400" />
              <span>Trilha de Auditoria Administrativa</span>
            </h1>
            <p className="text-slate-500 dark:text-slate-400 text-sm mt-1">
              Registro contínuo e imutável de todas as ações de operadores, autenticações e alterações de segurança.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Botao
              variante="secundario"
              onClick={() => carregarLogs(1, moduloFiltro)}
              className="inline-flex items-center gap-1.5"
            >
              <IconeRecarregar className="w-3.5 h-3.5 text-primary-500" />
              <span>Atualizar</span>
            </Botao>
            <button
              onClick={exportarCsv}
              className="px-4 py-2.5 bg-emerald-50 hover:bg-emerald-100 dark:bg-emerald-600/20 dark:hover:bg-emerald-600/30 text-emerald-800 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-500/30 rounded-lg text-sm font-semibold transition flex items-center gap-2"
            >
              <IconeDownload className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
              <span>Exportar CSV (LGPD)</span>
            </button>
          </div>
        </div>

        {/* Barra de Filtros */}
        <div className="p-4 rounded-xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-sm flex flex-col md:flex-row gap-4 justify-between items-center">
          <div className="flex items-center gap-3 w-full md:w-auto">
            <span className="text-xs text-slate-500 dark:text-slate-400 uppercase font-semibold">Módulo:</span>
            <select
              value={moduloFiltro}
              onChange={(e) => setModuloFiltro(e.target.value)}
              className="bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-slate-200 text-sm rounded-lg px-3 py-2 focus:ring-1 focus:ring-blue-500 outline-none"
            >
              <option value="">Todos os Módulos</option>
              <option value="AUTH">Autenticação & Sessões</option>
              <option value="USUARIOS">Usuários & Permissões</option>
              <option value="SERVICOS">Serviços & Telemetria</option>
              <option value="LEADS">Leads Chat (CRM)</option>
              <option value="LGPD">Privacidade & LGPD</option>
              <option value="BLOG">Blog & Conteúdo</option>
            </select>
          </div>

          <div className="w-full md:w-72">
            <input
              type="text"
              value={busca}
              onChange={(e) => setBusca(e.target.value)}
              placeholder="Buscar por operador, ação ou IP..."
              className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-slate-200 text-sm rounded-lg px-3.5 py-2 focus:ring-1 focus:ring-blue-500 outline-none placeholder:text-slate-400 dark:placeholder:text-slate-500"
            />
          </div>
        </div>

        {/* Tabela de Logs */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-xl overflow-hidden shadow-sm">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm text-slate-700 dark:text-slate-300">
              <thead className="bg-slate-50/90 dark:bg-slate-950/80 text-xs uppercase text-slate-600 dark:text-slate-400 border-b border-slate-200 dark:border-slate-800">
                <tr>
                  <th className="py-3.5 px-4">Data / Hora</th>
                  <th className="py-3.5 px-4">Módulo</th>
                  <th className="py-3.5 px-4">Ação</th>
                  <th className="py-3.5 px-4">Operador</th>
                  <th className="py-3.5 px-4">Descrição</th>
                  <th className="py-3.5 px-4">IP</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60">
                {carregando ? (
                  <tr>
                    <td colSpan={6} className="py-12 text-center text-slate-500">
                      <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-500 mx-auto mb-2"></div>
                      Carregando trilha de auditoria...
                    </td>
                  </tr>
                ) : logsFiltrados?.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-10 text-center text-slate-500">
                      Nenhum registro de auditoria encontrado.
                    </td>
                  </tr>
                ) : (
                  logsFiltrados?.map((l) => (
                    <tr key={l.id} className="hover:bg-slate-50/80 dark:hover:bg-slate-800/40 transition">
                      <td className="py-3 px-4 text-xs text-slate-500 dark:text-slate-400 whitespace-nowrap">
                        {new Date(l.criadoEm).toLocaleString("pt-BR")}
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap">
                        <span className="px-2 py-0.5 rounded text-xs font-mono font-medium bg-slate-100 text-slate-700 border border-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700">
                          {l.modulo}
                        </span>
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap">
                        <span className={`px-2.5 py-0.5 rounded-full text-xs font-semibold border ${obterBadgeAcao(l.acao)}`}>
                          {l.acao}
                        </span>
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap">
                        <div className="font-medium text-slate-900 dark:text-white">{l.usuarioNome || "Sistema"}</div>
                        <div className="text-xs text-slate-500">{l.usuarioEmail || "-"}</div>
                      </td>
                      <td className="py-3 px-4 text-xs text-slate-700 dark:text-slate-300 max-w-md">
                        {l.descricao}
                      </td>
                      <td className="py-3 px-4 text-xs font-mono text-slate-500 dark:text-slate-400 whitespace-nowrap">
                        {l.ip || "127.0.0.1"}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          {/* Paginação */}
          {dados && dados.totalPaginas > 1 && (
            <div className="p-4 bg-slate-50/80 dark:bg-slate-950/60 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between">
              <span className="text-xs text-slate-600 dark:text-slate-400">
                Página <strong>{pagina}</strong> de <strong>{dados.totalPaginas}</strong> (Total: {dados.total} registros)
              </span>
              <div className="flex gap-2">
                <button
                  onClick={() => carregarLogs(pagina - 1)}
                  disabled={pagina <= 1}
                  className="px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 dark:text-slate-200 dark:border-transparent disabled:opacity-40 text-xs font-medium"
                >
                  ← Anterior
                </button>
                <button
                  onClick={() => carregarLogs(pagina + 1)}
                  disabled={pagina >= dados.totalPaginas}
                  className="px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 dark:text-slate-200 dark:border-transparent disabled:opacity-40 text-xs font-medium"
                >
                  Próxima →
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </AdminLayout>
  );
}
