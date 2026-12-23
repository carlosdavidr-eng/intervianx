"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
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
  IconeAlerta,
} from "@/componentes/ui/IconesLGPD";

function gerarSlug(texto: string): string {
  return texto
    .trim()
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

export default function NovaPoliticaPage() {
  const router = useRouter();

  const [salvando, setSalvando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);

  const [titulo, setTitulo] = useState("");
  const [slug, setSlug] = useState("");
  const [slugEditadoManual, setSlugEditadoManual] = useState(false);
  const [categoria, setCategoria] = useState("PRIVACIDADE");
  const [resumo, setResumo] = useState("");
  const [versao, setVersao] = useState("1.0");
  const [conteudoHtml, setConteudoHtml] = useState("<h2>1. Objetivo</h2><p>Descreva as diretrizes desta política institucional em conformidade com a LGPD (Lei nº 13.709/2018).</p>");
  const [ativo, setAtivo] = useState(true);
  const [obrigatoria, setObrigatoria] = useState(false);

  const handleTituloChange = (valor: string) => {
    setTitulo(valor);
    if (!slugEditadoManual) {
      setSlug(gerarSlug(valor));
    }
  };

  const salvarNovaPolitica = async (e: React.FormEvent) => {
    e.preventDefault();
    setSalvando(true);
    setErro(null);

    const token = localStorage.getItem("token");
    const urlApi = obterUrlApi();

    try {
      const res = await fetch(`${urlApi}/admin/politicas`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          titulo,
          slug,
          categoria,
          resumo,
          versao,
          conteudoHtml,
          ativo,
          obrigatoria,
        }),
      });

      const data = await res.json();
      if (res.ok && data.sucesso) {
        router.push("/admin/politicas");
      } else {
        setErro(data.erro?.mensagem || "Erro ao cadastrar nova política.");
      }
    } catch {
      setErro("Falha de comunicação com o servidor.");
    } finally {
      setSalvando(false);
    }
  };

  return (
    <AdminLayout>
      <div className="space-y-6 max-w-5xl mx-auto">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pb-6 border-b border-slate-200 dark:border-white/10">
          <div className="flex items-center gap-3">
            <Link
              href="/admin/politicas"
              className="p-2 rounded-xl text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-white/[0.06] transition"
            >
              <IconeVoltar className="w-5 h-5" />
            </Link>
            <div>
              <div className="flex items-center gap-2">
                <span className="p-1.5 rounded-lg bg-indigo-50 dark:bg-indigo-500/10 border border-indigo-200 dark:border-indigo-500/20 text-indigo-600 dark:text-indigo-400">
                  <IconeEscudo className="w-4 h-4" />
                </span>
                <h1 className="text-base xl:text-lg font-heading font-bold text-slate-900 dark:text-white tracking-tight">
                  Nova Política Institucional / LGPD
                </h1>
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Cadastre um novo documento normativo no banco de dados com editor visual TinyMCE.
              </p>
            </div>
          </div>
        </div>

        {erro && (
          <div className="p-4 rounded-2xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-500/40 text-xs text-rose-800 dark:text-rose-300 flex items-center gap-2">
            <IconeAlerta className="w-4 h-4 shrink-0" />
            <span>{erro}</span>
          </div>
        )}

        <form onSubmit={salvarNovaPolitica} className="space-y-6">
          <div className="bg-white dark:bg-[#0b1021]/80 backdrop-blur-xl border border-slate-200/80 dark:border-white/10 rounded-3xl p-6 sm:p-8 shadow-sm dark:shadow-glass space-y-6">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
              <Campo
                rotulo="Título Oficial do Documento *"
                nome="titulo"
                tipo="input"
                value={titulo}
                onChange={(e) => handleTituloChange(e.target.value)}
                placeholder="Ex: Política de Retenção e Descarte de Dados"
                required
              />

              <Campo
                rotulo="Slug URL Amigável *"
                nome="slug"
                tipo="input"
                value={slug}
                onChange={(e) => {
                  setSlugEditadoManual(true);
                  setSlug(e.target.value);
                }}
                placeholder="Ex: politica-retencao-descarte"
                required
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-2">
                  Categoria Regulatória *
                </label>
                <select
                  value={categoria}
                  onChange={(e) => setCategoria(e.target.value)}
                  className="campo w-full text-sm"
                >
                  <option value="PRIVACIDADE">PRIVACIDADE</option>
                  <option value="TERMOS">TERMOS</option>
                  <option value="COOKIES">COOKIES</option>
                  <option value="SEGURANCA">SEGURANCA</option>
                  <option value="COMPLIANCE">COMPLIANCE</option>
                </select>
              </div>

              <Campo
                rotulo="Versão Inicial *"
                nome="versao"
                tipo="input"
                value={versao}
                onChange={(e) => setVersao(e.target.value)}
                placeholder="1.0"
                required
              />
            </div>

            <Campo
              rotulo="Resumo Executivo (Ementa)"
              nome="resumo"
              tipo="textarea"
              rows={2}
              value={resumo}
              onChange={(e) => setResumo(e.target.value)}
              placeholder="Breve descrição da finalidade desta política..."
            />

            <div>
              <EditorTinyMCE
                rotulo="Conteúdo Jurídico Completo (HTML / TinyMCE) *"
                valor={conteudoHtml}
                onChange={(novoHtml) => setConteudoHtml(novoHtml)}
                placeholder="Redija o texto completo da política com cabeçalhos, tabelas e links..."
                altura={460}
                obrigatorio
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-slate-200 dark:border-white/10">
              <Alternar
                rotulo="Política Ativa no Site"
                dica="Quando ativa, fica acessível publicamente pela API e portal."
                checked={ativo}
                onChange={(e) => setAtivo(e.target.checked)}
              />
              <Alternar
                rotulo="Obrigatória por Lei (LGPD)"
                dica="Documentos obrigatórios ficam protegidos contra exclusão acidental."
                checked={obrigatoria}
                onChange={(e) => setObrigatoria(e.target.checked)}
              />
            </div>
          </div>

          <div className="flex items-center justify-end gap-3">
            <Link
              href="/admin/politicas"
              className="btn-secundario btn-md !rounded-xl"
            >
              Cancelar
            </Link>
            <button
              type="submit"
              disabled={salvando}
              className="btn-primario btn-md !rounded-xl inline-flex items-center gap-2 shadow-glow-primary"
            >
              <IconeSalvar className="w-4 h-4" />
              <span>{salvando ? "Salvando..." : "Publicar Política"}</span>
            </button>
          </div>
        </form>
      </div>
    </AdminLayout>
  );
}
