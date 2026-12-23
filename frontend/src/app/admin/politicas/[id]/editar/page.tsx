"use client";

import { useEffect, useState } from "react";
import { useRouter, useParams } from "next/navigation";
import Link from "next/link";
import AdminLayout from "@/componentes/AdminLayout";
import EditorTinyMCE from "@/componentes/ui/EditorTinyMCE";
import Campo from "@/componentes/ui/campo";
import Alternar from "@/componentes/ui/alternar";
import { obterUrlApi } from "@/lib/api";
import {
  IconeEscudo,
  IconeSalvar,
  IconeVoltar,
  IconeHistorico,
  IconeAlerta,
  IconeCheck,
  IconeCalendario,
  IconeUsuario,
  IconeLinkExterno,
} from "@/componentes/ui/IconesLGPD";

interface ItemHistorico {
  id: number;
  versao: string;
  conteudoHtml: string;
  notasRevisao?: string | null;
  criadoEmFormatado: string;
  alteradoPor?: { nome: string; email: string } | null;
}

export default function EditarPoliticaPage() {
  const params = useParams();
  const router = useRouter();
  const id = params.id as string;

  const [carregando, setCarregando] = useState(true);
  const [salvando, setSalvando] = useState(false);
  const [mensagemSucesso, setMensagemSucesso] = useState<string | null>(null);
  const [erro, setErro] = useState<string | null>(null);

  // Campos da política
  const [titulo, setTitulo] = useState("");
  const [slug, setSlug] = useState("");
  const [categoria, setCategoria] = useState("PRIVACIDADE");
  const [resumo, setResumo] = useState("");
  const [conteudoHtml, setConteudoHtml] = useState("");
  const [versao, setVersao] = useState("1.0");
  const [ativo, setAtivo] = useState(true);
  const [obrigatoria, setObrigatoria] = useState(true);
  const [notasRevisao, setNotasRevisao] = useState("");
  const [dataVigenciaFormatada, setDataVigenciaFormatada] = useState("");
  const [historico, setHistorico] = useState<ItemHistorico[]>([]);

  useEffect(() => {
    const carregarDados = async () => {
      setCarregando(true);
      setErro(null);
      const token = localStorage.getItem("token");
      const urlApi = obterUrlApi();

      try {
        const res = await fetch(`${urlApi}/admin/politicas/${id}`, {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });

        const data = await res.json();
        if (res.ok && data.sucesso) {
          const p = data.dados;
          setTitulo(p.titulo);
          setSlug(p.slug);
          setCategoria(p.categoria);
          setResumo(p.resumo || "");
          setConteudoHtml(p.conteudoHtml);
          setVersao(p.versao);
          setAtivo(p.ativo);
          setObrigatoria(p.obrigatoria);
          setDataVigenciaFormatada(p.dataVigenciaFormatada || "");
          setHistorico(p.historico || []);
        } else {
          setErro(data.erro?.mensagem || "Erro ao carregar os dados da política.");
        }
      } catch {
        setErro("Falha de conexão ao buscar política.");
      } finally {
        setCarregando(false);
      }
    };

    if (id) carregarDados();
  }, [id]);

  const salvarPolitica = async (e: React.FormEvent) => {
    e.preventDefault();
    setSalvando(true);
    setErro(null);
    setMensagemSucesso(null);

    const token = localStorage.getItem("token");
    const urlApi = obterUrlApi();

    try {
      const res = await fetch(`${urlApi}/admin/politicas/${id}`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          titulo,
          categoria,
          resumo,
          conteudoHtml,
          ativo,
          obrigatoria,
          notasRevisao: notasRevisao.trim() || `Atualização de conteúdo da política ${titulo}`,
        }),
      });

      const data = await res.json();
      if (res.ok && data.sucesso) {
        setMensagemSucesso(data.mensagem || "Política atualizada e versionada com sucesso!");
        setVersao(data.dados.versao);
        setDataVigenciaFormatada(data.dados.dataVigenciaFormatada);
        setNotasRevisao("");

        const resHist = await fetch(`${urlApi}/admin/politicas/${id}/historico`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        const dataHist = await resHist.json();
        if (dataHist.sucesso) {
          setHistorico(dataHist.dados);
        }
      } else {
        setErro(data.erro?.mensagem || "Erro ao salvar alterações na política.");
      }
    } catch {
      setErro("Falha ao se comunicar com o servidor.");
    } finally {
      setSalvando(false);
    }
  };

  const getSlugLink = (slugAtual: string) => {
    switch (slugAtual) {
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
        return `/pagina/${slugAtual}`;
    }
  };

  return (
    <AdminLayout>
      <div className="space-y-6 max-w-5xl mx-auto">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pb-6 border-b border-slate-200 dark:border-white/10">
          <div className="flex items-center gap-3">
            <Link
              href="/admin/politicas"
              className="p-2 rounded-xl text-slate-500 hover:text-[#283583] hover:bg-slate-100 dark:hover:text-white dark:hover:bg-white/[0.06] transition"
            >
              <IconeVoltar className="w-5 h-5" />
            </Link>
            <div>
              <div className="flex items-center gap-2">
                <span className="p-1 rounded-lg bg-[#283583]/10 border border-[#283583]/20 text-[#283583] dark:text-[#88D1F5]">
                  <IconeEscudo className="w-4 h-4" />
                </span>
                <h1 className="text-base xl:text-lg font-heading font-bold text-[#283583] dark:text-white tracking-tight">
                  Editar Política Institucional (TinyMCE)
                </h1>
                <span className="px-2 py-0.5 rounded text-xs font-mono font-bold bg-[#283583]/10 text-[#283583] dark:text-[#88D1F5] border border-[#283583]/20">
                  v{versao}
                </span>
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Slug oficial: <code className="text-[#0086CD] dark:text-[#88D1F5] font-semibold">/{slug}</code> | Vigência: {dataVigenciaFormatada}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <Link
              href={getSlugLink(slug)}
              target="_blank"
              className="btn-secundario btn-sm !rounded-xl inline-flex items-center gap-1.5"
            >
              <IconeLinkExterno className="w-3.5 h-3.5" />
              Ver Página Pública
            </Link>
          </div>
        </div>

        {mensagemSucesso && (
          <div className="p-4 rounded-2xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-500/40 text-xs font-semibold text-emerald-800 dark:text-emerald-300 flex items-center gap-2">
            <IconeCheck className="w-4 h-4 shrink-0" />
            <span>{mensagemSucesso}</span>
          </div>
        )}

        {erro && (
          <div className="p-4 rounded-2xl bg-red-50 dark:bg-rose-950/40 border border-red-200 dark:border-rose-500/40 text-xs font-semibold text-red-800 dark:text-rose-300 flex items-center gap-2">
            <IconeAlerta className="w-4 h-4 shrink-0" />
            <span>{erro}</span>
          </div>
        )}

        {carregando ? (
          <div className="py-20 text-center text-slate-400 flex items-center justify-center gap-3">
            <span className="w-5 h-5 rounded-full border-2 border-primary-500 border-t-transparent animate-spin" />
            Carregando editor visual e histórico...
          </div>
        ) : (
          <form onSubmit={salvarPolitica} className="space-y-6">
            <div className="bg-white dark:bg-[#0b1021]/80 backdrop-blur-xl border border-slate-200/80 dark:border-white/10 rounded-3xl p-6 sm:p-8 shadow-sm dark:shadow-glass space-y-6">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                <Campo
                  rotulo="Título Oficial do Documento *"
                  nome="titulo"
                  tipo="input"
                  value={titulo}
                  onChange={(e) => setTitulo(e.target.value)}
                  placeholder="Ex.: Política de Privacidade"
                  required
                />

                <Campo
                  rotulo="Categoria Regulatória *"
                  nome="categoria"
                  tipo="input"
                  value={categoria}
                  onChange={(e) => setCategoria(e.target.value)}
                  placeholder="PRIVACIDADE, TERMOS, COOKIES, SEGURANCA"
                  required
                />
              </div>

              <Campo
                rotulo="Resumo Executivo / Meta Descrição"
                nome="resumo"
                tipo="textarea"
                value={resumo}
                onChange={(e) => setResumo(e.target.value)}
                placeholder="Breve resumo informativo exibido no cabeçalho da página pública..."
                rows={2}
              />

              <div className="space-y-2">
                <EditorTinyMCE
                  rotulo="Conteúdo Completo da Política (Editor Visual Rico)"
                  valor={conteudoHtml}
                  onChange={(novoHtml) => setConteudoHtml(novoHtml)}
                  placeholder="Redija o texto completo da política com cabeçalhos, tabelas e links..."
                  altura={500}
                  obrigatorio
                />
              </div>

              <div className="p-5 rounded-2xl bg-indigo-50 dark:bg-indigo-950/30 border border-indigo-200 dark:border-indigo-500/30 space-y-4">
                <div className="flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-white">
                  <IconeHistorico className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
                  <span>Auditoria e Notas da Nova Revisão (LGPD Compliance)</span>
                </div>
                <p className="text-xs text-slate-600 dark:text-slate-300">
                  Ao salvar, o sistema incrementará automaticamente o número de versão e criará um snapshot imutável da versão anterior no histórico.
                </p>
                <Campo
                  rotulo="Notas de Revisão (Descreva as alterações efetuadas) *"
                  nome="notasRevisao"
                  tipo="textarea"
                  value={notasRevisao}
                  onChange={(e) => setNotasRevisao(e.target.value)}
                  placeholder="Ex.: Atualização da tabela de bases legais e inserção de novos canais de atendimento..."
                  rows={2}
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 pt-2">
                <Alternar
                  rotulo="Política Ativa no Site"
                  dica="Disponibiliza o documento publicamente para leitura."
                  checked={ativo}
                  onChange={(e) => setAtivo(e.target.checked)}
                />
                <Alternar
                  rotulo="Documento Obrigatório"
                  dica="Exibido no banner de consentimento e rodapé oficial."
                  checked={obrigatoria}
                  onChange={(e) => setObrigatoria(e.target.checked)}
                />
              </div>

              <div className="pt-4 border-t border-slate-200 dark:border-white/10 flex items-center justify-end gap-3">
                <Link
                  href="/admin/politicas"
                  className="px-5 py-2.5 rounded-xl text-xs font-semibold bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 dark:text-slate-300 dark:border-transparent transition shadow-sm"
                >
                  Cancelar
                </Link>
                <button
                  type="submit"
                  disabled={salvando}
                  className="btn-primario px-6 py-2.5 rounded-xl text-xs font-semibold !text-white bg-gradient-to-r from-primary-600 to-indigo-600 hover:from-primary-500 hover:to-indigo-500 shadow-sm transition disabled:opacity-50 flex items-center gap-2"
                >
                  <IconeSalvar className="w-4 h-4" />
                  {salvando ? "Salvando Nova Versão..." : "Salvar e Publicar Nova Versão"}
                </button>
              </div>
            </div>
          </form>
        )}

        <div className="bg-white dark:bg-[#0b1021]/80 backdrop-blur-xl border border-slate-200/80 dark:border-white/10 rounded-3xl p-6 sm:p-8 shadow-sm dark:shadow-glass space-y-4">
          <div className="flex items-center gap-2 text-base font-heading font-bold text-slate-900 dark:text-white">
            <IconeHistorico className="w-5 h-5 text-indigo-600 dark:text-indigo-400" />
            <span>Histórico de Versões & Auditoria Regulatória ({historico.length})</span>
          </div>

          {historico.length === 0 ? (
            <p className="text-xs text-slate-500 dark:text-slate-400">Nenhum snapshot histórico anterior registrado.</p>
          ) : (
            <div className="divide-y divide-slate-100 dark:divide-white/5">
              {historico.map((h) => (
                <div key={h.id} className="py-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="px-2 py-0.5 rounded font-mono font-bold bg-indigo-50 text-indigo-700 border border-indigo-200 dark:bg-white/[0.06] dark:text-indigo-300 dark:border-white/10">
                        v{h.versao}
                      </span>
                      <span className="text-slate-700 dark:text-slate-300 font-medium">{h.notasRevisao || "Sem notas cadastradas."}</span>
                    </div>
                    <div className="text-slate-500 flex items-center gap-4 text-[11px]">
                      <span className="flex items-center gap-1">
                        <IconeCalendario className="w-3 h-3" /> {h.criadoEmFormatado}
                      </span>
                      {h.alteradoPor && (
                        <span className="flex items-center gap-1">
                          <IconeUsuario className="w-3 h-3" /> {h.alteradoPor.nome} ({h.alteradoPor.email})
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </AdminLayout>
  );
}
