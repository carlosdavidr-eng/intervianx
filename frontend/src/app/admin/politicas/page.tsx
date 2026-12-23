"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import AdminLayout from "@/componentes/AdminLayout";
import AdminMobileCard from "@/componentes/admin/AdminMobileCard";
import { obterUrlApi } from "@/lib/api";
import {
  IconeEscudo,
  IconeEditar,
  IconeHistorico,
  IconeCheck,
  IconeFechar,
  IconeLinkExterno,
  IconeEngrenagem,
} from "@/componentes/ui/IconesLGPD";

interface PoliticaAdmin {
  id: number;
  slug: string;
  titulo: string;
  categoria: string;
  versao: string;
  ativo: boolean;
  obrigatoria: boolean;
  dataVigenciaFormatada: string;
  atualizadoEmFormatado: string;
  totalRevisoes: number;
}

export default function AdminPoliticasPage() {
  const [politicas, setPoliticas] = useState<PoliticaAdmin[]>([]);
  const [carregando, setCarregando] = useState(true);
  const [aplicandoPadrao, setAplicandoPadrao] = useState(false);
  const [excluindoId, setExcluindoId] = useState<number | null>(null);
  const [mensagemSucesso, setMensagemSucesso] = useState<string | null>(null);
  const [erro, setErro] = useState<string | null>(null);

  const carregarPoliticas = async () => {
    setCarregando(true);
    setErro(null);
    const token = localStorage.getItem("token");
    const urlApi = obterUrlApi();

    try {
      const res = await fetch(`${urlApi}/admin/politicas`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      const data = await res.json();
      if (res.ok && data.sucesso) {
        setPoliticas(data.dados);
      } else {
        setErro(data.erro?.mensagem || "Erro ao carregar políticas institucionais.");
      }
    } catch {
      setErro("Falha de conexão com a API.");
    } finally {
      setCarregando(false);
    }
  };

  useEffect(() => {
    carregarPoliticas();
  }, []);

  const aplicarPadraoLgpd2026 = async () => {
    if (
      !window.confirm(
        "Deseja atualizar as 5 políticas institucionais para os textos completos oficiais LGPD 2026 (padrão Google Brasil)? As versões anteriores serão preservadas no histórico."
      )
    ) {
      return;
    }

    setAplicandoPadrao(true);
    setErro(null);
    setMensagemSucesso(null);
    const token = localStorage.getItem("token");
    const urlApi = obterUrlApi();

    try {
      const res = await fetch(`${urlApi}/admin/politicas/aplicar-padrao-lgpd`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });
      const data = await res.json();
      if (res.ok && data.sucesso) {
        setMensagemSucesso(
          data.mensagem || "Políticas atualizadas com sucesso para o padrão completo LGPD 2026."
        );
        await carregarPoliticas();
      } else {
        setErro(data.erro?.mensagem || "Não foi possível aplicar os textos oficiais LGPD 2026.");
      }
    } catch {
      setErro("Falha de conexão ao aplicar pacote LGPD 2026.");
    } finally {
      setAplicandoPadrao(false);
    }
  };

  const excluirPolitica = async (p: PoliticaAdmin) => {
    if (p.obrigatoria) return;
    if (!window.confirm(`Deseja realmente excluir a política "${p.titulo}"? Esta ação não poderá ser desfeita.`)) {
      return;
    }

    setExcluindoId(p.id);
    setErro(null);
    const token = localStorage.getItem("token");
    const urlApi = obterUrlApi();

    try {
      const res = await fetch(`${urlApi}/admin/politicas/${p.id}`, {
        method: "DELETE",
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });
      const data = await res.json();
      if (res.ok && data.sucesso) {
        await carregarPoliticas();
      } else {
        setErro(data.erro?.mensagem || "Não foi possível excluir a política.");
      }
    } catch {
      setErro("Falha de conexão ao excluir política.");
    } finally {
      setExcluindoId(null);
    }
  };

  const getSlugLink = (slug: string) => {
    switch (slug) {
      case "politica-privacidade":
        return "/politica-de-privacidade";
      case "termos-uso":
        return "/termos-de-uso";
      case "politica-cookies":
        return "/politica-de-cookies";
      case "seguranca-informacao":
        return "/seguranca-da-informacao";
      case "direitos-titular":
        return "/direitos-do-titular";
      default:
        return `/pagina/${slug}`;
    }
  };

  return (
    <AdminLayout>
      <div className="space-y-6">
        {/* Cabeçalho da Seção */}
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pb-6 border-b border-slate-200 dark:border-white/10">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <span className="p-1.5 rounded-lg bg-indigo-50 dark:bg-indigo-500/10 border border-indigo-200 dark:border-indigo-500/20 text-indigo-600 dark:text-indigo-400">
                <IconeEscudo className="w-5 h-5" />
              </span>
              <h1 className="text-base xl:text-lg font-heading font-bold text-slate-900 dark:text-white tracking-tight">
                Políticas Institucionais & Conformidade LGPD
              </h1>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Gerencie o conteúdo oficial das políticas, termos e canais regulatórios com controle de versão automática e editor rico.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={aplicarPadraoLgpd2026}
              disabled={aplicandoPadrao}
              className="px-3.5 py-2 rounded-xl text-xs font-semibold bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 dark:bg-emerald-500/15 dark:hover:bg-emerald-500/25 dark:text-emerald-300 dark:border-emerald-500/30 transition inline-flex items-center gap-1.5 disabled:opacity-50"
            >
              <IconeCheck className="w-3.5 h-3.5" />
              {aplicandoPadrao ? "Aplicando LGPD 2026..." : "Aplicar Textos LGPD 2026"}
            </button>
            <button
              onClick={carregarPoliticas}
              className="btn-secundario btn-sm !rounded-xl inline-flex items-center gap-2"
            >
              <IconeEngrenagem className={`w-3.5 h-3.5 ${carregando ? "animate-spin" : ""}`} />
              Atualizar Lista
            </button>
            <Link
              href="/admin/politicas/novo"
              className="btn-primario btn-sm !rounded-xl inline-flex items-center gap-1.5 shadow-sm"
            >
              <span>+ Nova Política</span>
            </Link>
          </div>
        </div>

        {mensagemSucesso && (
          <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-800 dark:bg-emerald-950/40 dark:border-emerald-500/40 dark:text-emerald-300 flex items-center gap-2">
            <IconeCheck className="w-4 h-4 shrink-0" />
            <span>{mensagemSucesso}</span>
          </div>
        )}

        {erro && (
          <div className="p-4 rounded-2xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-500/40 text-xs text-rose-800 dark:text-rose-300">
            {erro}
          </div>
        )}

        {/* Listagem Mobile UI/UX Pro Max (< 768px) */}
        <div className="md:hidden space-y-3.5">
          {carregando ? (
            <div className="rounded-[20px] border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-[#0E152B] p-8 text-center text-sm text-slate-500">
              Carregando políticas institucionais...
            </div>
          ) : politicas.length === 0 ? (
            <div className="rounded-[20px] border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-[#0E152B] p-8 text-center text-sm text-slate-500">
              Nenhuma política institucional cadastrada.
            </div>
          ) : (
            politicas.map((p) => (
              <AdminMobileCard
                key={p.id}
                titulo={p.titulo}
                codigo={`v${p.versao}`}
                subtitulo={`/${p.slug}`}
                status={
                  <span
                    className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-bold ${
                      p.ativo
                        ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                        : "bg-slate-100 text-slate-500 border border-slate-200"
                    }`}
                  >
                    {p.ativo ? "Ativa" : "Inativa"}
                  </span>
                }
                metricas={[
                  { label: "Categoria", value: p.categoria, destaque: "navy" },
                  {
                    label: "Vigência",
                    value: p.dataVigenciaFormatada,
                    subValue: `${p.totalRevisoes} snapshot(s)`,
                  },
                ]}
                acoes={
                  <>
                    <Link
                      href={getSlugLink(p.slug)}
                      target="_blank"
                      className="min-h-[40px] px-3 rounded-xl border border-slate-200 bg-white text-xs font-bold text-[#0086CD] inline-flex items-center justify-center"
                    >
                      Ver ↗
                    </Link>
                    <Link
                      href={`/admin/politicas/${p.id}/editar`}
                      className="flex-1 min-h-[40px] rounded-xl bg-[#283583] text-white text-xs font-bold inline-flex items-center justify-center gap-1.5"
                    >
                      <IconeEditar className="w-3.5 h-3.5" />
                      Editar (TinyMCE)
                    </Link>
                    {!p.obrigatoria && (
                      <button
                        type="button"
                        disabled={excluindoId === p.id}
                        onClick={() => excluirPolitica(p)}
                        className="min-h-[40px] px-3 rounded-xl bg-rose-50 text-[#E40521] border border-rose-200 text-xs font-bold disabled:opacity-50"
                      >
                        Excluir
                      </button>
                    )}
                  </>
                }
              />
            ))
          )}
        </div>

        {/* Tabela de Políticas Desktop (>= 768px) */}
        <div className="hidden md:block bg-white dark:bg-[#0b1021]/80 backdrop-blur-xl border border-slate-200/80 dark:border-white/10 rounded-3xl overflow-hidden shadow-sm dark:shadow-glass">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm text-slate-700 dark:text-slate-300">
              <thead className="text-[11px] uppercase bg-slate-50 dark:bg-white/[0.03] text-slate-500 dark:text-slate-400 border-b border-slate-200/80 dark:border-white/10">
                <tr>
                  <th className="px-4 py-3.5 font-semibold">Documento / Título</th>
                  <th className="px-3 py-3.5 font-semibold">Categoria</th>
                  <th className="px-3 py-3.5 font-semibold whitespace-nowrap">Versão</th>
                  <th className="px-3 py-3.5 font-semibold whitespace-nowrap">Vigência</th>
                  <th className="hidden xl:table-cell px-3 py-3.5 font-semibold whitespace-nowrap">Revisões</th>
                  <th className="px-3 py-3.5 font-semibold whitespace-nowrap">Status</th>
                  <th className="px-4 py-3.5 font-semibold text-right whitespace-nowrap">Ações</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-white/5">
                {carregando ? (
                  <tr>
                    <td colSpan={7} className="px-6 py-12 text-center text-slate-500 dark:text-slate-400">
                      <div className="inline-flex items-center gap-2">
                        <span className="w-4 h-4 rounded-full border-2 border-primary-500 border-t-transparent animate-spin" />
                        Carregando políticas institucionais...
                      </div>
                    </td>
                  </tr>
                ) : politicas.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="px-6 py-12 text-center text-slate-500 dark:text-slate-400">
                      Nenhuma política institucional cadastrada.
                    </td>
                  </tr>
                ) : (
                  politicas.map((p) => (
                    <tr key={p.id} className="hover:bg-slate-50/80 dark:hover:bg-white/[0.02] transition-colors">
                      <td className="px-4 py-3.5">
                        <div className="font-semibold text-slate-900 dark:text-white">{p.titulo}</div>
                        <div className="text-xs text-slate-500 font-mono mt-0.5">/{p.slug}</div>
                      </td>
                      <td className="px-3 py-3.5 whitespace-nowrap">
                        <span className="px-2.5 py-1 rounded-full text-[11px] font-semibold bg-indigo-50 dark:bg-indigo-500/10 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-500/20">
                          {p.categoria}
                        </span>
                      </td>
                      <td className="px-3 py-3.5 whitespace-nowrap">
                        <span className="px-2 py-0.5 rounded text-xs font-mono font-bold bg-slate-100 dark:bg-white/[0.06] text-slate-800 dark:text-white border border-slate-200 dark:border-white/10">
                          v{p.versao}
                        </span>
                      </td>
                      <td className="px-3 py-3.5 text-xs text-slate-700 dark:text-slate-300 whitespace-nowrap">
                        {p.dataVigenciaFormatada}
                      </td>
                      <td className="hidden xl:table-cell px-3 py-3.5 text-xs text-slate-500 dark:text-slate-400 whitespace-nowrap">
                        <span className="inline-flex items-center gap-1 font-mono text-slate-700 dark:text-slate-200">
                          <IconeHistorico className="w-3.5 h-3.5 text-slate-400 dark:text-slate-500" />
                          {p.totalRevisoes} snapshot(s)
                        </span>
                      </td>
                      <td className="px-3 py-3.5 whitespace-nowrap">
                        {p.ativo ? (
                          <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-600 dark:text-emerald-400">
                            <IconeCheck className="w-3.5 h-3.5" /> Ativa
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-xs font-medium text-slate-500">
                            <IconeFechar className="w-3.5 h-3.5" /> Inativa
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3.5 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-2">
                          <Link
                            href={getSlugLink(p.slug)}
                            target="_blank"
                            className="p-2 rounded-xl text-slate-400 hover:text-slate-700 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-white/[0.06] transition"
                            title="Visualizar no site"
                          >
                            <IconeLinkExterno className="w-4 h-4" />
                          </Link>
                          <Link
                            href={`/admin/politicas/${p.id}/editar`}
                            className="px-3.5 py-1.5 rounded-xl text-xs font-semibold bg-primary-50 text-primary-700 hover:bg-primary-100 border border-primary-200 dark:bg-indigo-600/80 dark:text-white dark:hover:bg-indigo-600 transition flex items-center gap-1.5 shadow-sm"
                          >
                            <IconeEditar className="w-3.5 h-3.5" />
                            Editar (TinyMCE)
                          </Link>
                          {!p.obrigatoria && (
                            <button
                              type="button"
                              disabled={excluindoId === p.id}
                              onClick={() => excluirPolitica(p)}
                              className="px-3 py-1.5 rounded-xl text-xs font-semibold bg-rose-50 text-rose-700 hover:bg-rose-100 border border-rose-200 dark:bg-rose-500/15 dark:text-rose-300 dark:hover:bg-rose-500/25 dark:border-rose-500/30 transition disabled:opacity-50"
                              title="Excluir política customizada"
                            >
                              {excluindoId === p.id ? "Excluindo..." : "Excluir"}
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
    </AdminLayout>
  );
}
