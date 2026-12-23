"use client";

import { useEffect, useState } from "react";
import AdminLayout from "@/componentes/AdminLayout";
import { obterUrlApi } from "@/lib/api";

interface FaqAdmin {
  id: number;
  pergunta: string;
  resposta: string;
  categoria: string;
  ordem: number;
  ativo: boolean;
}

const CATEGORIAS_FAQ = [
  { valor: "LOCAL_SEO", rotulo: "SEO Local (Barra do Garças / MT)" },
  { valor: "ORCAMENTO", rotulo: "Orçamento & Prazos" },
  { valor: "TRAFEGO_PAGO", rotulo: "Tráfego Pago (Google / Meta / TikTok)" },
  { valor: "CRM_IA", rotulo: "CRM WhatsApp & IA" },
  { valor: "CONTRATO", rotulo: "Contrato, NFS-e & Garantias" },
  { valor: "GERAL", rotulo: "Geral" },
];

export default function AdminFaqsPage() {
  const [faqs, setFaqs] = useState<FaqAdmin[]>([]);
  const [carregando, setCarregando] = useState(true);
  const [salvando, setSalvando] = useState(false);
  const [aplicandoPadrao, setAplicandoPadrao] = useState(false);
  const [excluindoId, setExcluindoId] = useState<number | null>(null);
  const [mensagem, setMensagem] = useState<string | null>(null);
  const [erro, setErro] = useState<string | null>(null);

  const [modalAberto, setModalAberto] = useState(false);
  const [editandoId, setEditandoId] = useState<number | null>(null);
  const [pergunta, setPergunta] = useState("");
  const [resposta, setResposta] = useState("");
  const [categoria, setCategoria] = useState("LOCAL_SEO");
  const [ordem, setOrdem] = useState(1);
  const [ativo, setAtivo] = useState(true);

  const carregarFaqs = async () => {
    setCarregando(true);
    setErro(null);
    const token = localStorage.getItem("token");
    try {
      const res = await fetch(`${obterUrlApi()}/admin/faqs`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      if (res.ok && data.sucesso) {
        setFaqs(data.dados || []);
      } else {
        setErro(data.erro?.mensagem || "Erro ao carregar FAQs.");
      }
    } catch {
      setErro("Falha de conexão com a API.");
    } finally {
      setCarregando(false);
    }
  };

  useEffect(() => {
    carregarFaqs();
  }, []);

  const abrirNova = () => {
    setEditandoId(null);
    setPergunta("");
    setResposta("");
    setCategoria("LOCAL_SEO");
    setOrdem(faqs.length + 1);
    setAtivo(true);
    setErro(null);
    setModalAberto(true);
  };

  const abrirEditar = (f: FaqAdmin) => {
    setEditandoId(f.id);
    setPergunta(f.pergunta);
    setResposta(f.resposta);
    setCategoria(f.categoria || "GERAL");
    setOrdem(f.ordem ?? 0);
    setAtivo(f.ativo);
    setErro(null);
    setModalAberto(true);
  };

  const salvarFaq = async (e: React.FormEvent) => {
    e.preventDefault();
    setSalvando(true);
    setErro(null);
    setMensagem(null);
    const token = localStorage.getItem("token");
    const url = editandoId
      ? `${obterUrlApi()}/admin/faqs/${editandoId}`
      : `${obterUrlApi()}/admin/faqs`;
    const metodo = editandoId ? "PUT" : "POST";

    try {
      const res = await fetch(url, {
        method: metodo,
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ pergunta, resposta, categoria, ordem, ativo }),
      });
      const data = await res.json();
      if (res.ok && data.sucesso) {
        setModalAberto(false);
        setMensagem(editandoId ? "FAQ atualizada com sucesso." : "FAQ criada com sucesso.");
        await carregarFaqs();
      } else {
        setErro(data.erro?.mensagem || "Não foi possível salvar a FAQ.");
      }
    } catch {
      setErro("Erro de conexão ao salvar FAQ.");
    } finally {
      setSalvando(false);
    }
  };

  const excluirFaq = async (f: FaqAdmin) => {
    if (!window.confirm(`Deseja realmente excluir a FAQ:\n"${f.pergunta}"?`)) return;
    setExcluindoId(f.id);
    setErro(null);
    setMensagem(null);
    const token = localStorage.getItem("token");
    try {
      const res = await fetch(`${obterUrlApi()}/admin/faqs/${f.id}`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      if (res.ok && data.sucesso) {
        setMensagem("FAQ excluída com sucesso.");
        await carregarFaqs();
      } else {
        setErro(data.erro?.mensagem || "Não foi possível excluir a FAQ.");
      }
    } catch {
      setErro("Erro de conexão ao excluir FAQ.");
    } finally {
      setExcluindoId(null);
    }
  };

  const aplicarPadrao = async () => {
    setAplicandoPadrao(true);
    setErro(null);
    setMensagem(null);
    const token = localStorage.getItem("token");
    try {
      const res = await fetch(`${obterUrlApi()}/admin/faqs/aplicar-padrao`, {
        method: "POST",
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      if (res.ok && data.sucesso) {
        setMensagem(data.mensagem || "FAQs padrão aplicadas.");
        await carregarFaqs();
      } else {
        setErro(data.erro?.mensagem || "Erro ao aplicar FAQs padrão.");
      }
    } catch {
      setErro("Falha de conexão ao aplicar FAQs padrão.");
    } finally {
      setAplicandoPadrao(false);
    }
  };

  return (
    <AdminLayout>
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pb-6 border-b border-slate-200 dark:border-white/10">
          <div>
            <h1 className="text-base xl:text-lg font-heading font-bold text-slate-900 dark:text-white tracking-tight">
              FAQs Estratégicas & SEO Local (Google / ChatGPT / Gemini)
            </h1>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
              Gerencie as perguntas exibidas na página inicial e indexadas automaticamente no Schema FAQPage.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={aplicarPadrao}
              disabled={aplicandoPadrao}
              className="px-3.5 py-2 rounded-xl text-xs font-semibold bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 dark:bg-emerald-500/15 dark:hover:bg-emerald-500/25 dark:text-emerald-300 dark:border-emerald-500/30 transition disabled:opacity-50"
            >
              {aplicandoPadrao ? "Aplicando..." : "Carregar FAQs Padrão (Barra do Garças)"}
            </button>
            <button
              onClick={abrirNova}
              className="btn-primario btn-sm !rounded-xl shadow-sm"
            >
              + Nova FAQ
            </button>
          </div>
        </div>

        {mensagem && (
          <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-800 dark:bg-emerald-950/40 dark:border-emerald-500/40 dark:text-emerald-300">
            {mensagem}
          </div>
        )}

        {erro && (
          <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 text-xs text-rose-700 dark:bg-rose-950/40 dark:border-rose-500/40 dark:text-rose-300">
            {erro}
          </div>
        )}

        {carregando ? (
          <div className="py-16 text-center text-sm text-slate-500 dark:text-slate-400">
            Carregando perguntas frequentes...
          </div>
        ) : faqs.length === 0 ? (
          <div className="p-10 rounded-3xl bg-white dark:bg-[#0b1021]/80 border border-slate-200 dark:border-white/10 text-center space-y-3">
            <p className="text-sm text-slate-600 dark:text-slate-300">
              Nenhuma FAQ cadastrada no banco ainda.
            </p>
            <button onClick={aplicarPadrao} className="btn-primario btn-sm !rounded-xl">
              Carregar 5 FAQs Estratégicas Agora
            </button>
          </div>
        ) : (
          <div className="space-y-3">
            {faqs.map((f) => (
              <div
                key={f.id}
                className="p-5 rounded-2xl bg-white dark:bg-[#0b1021]/80 border border-slate-200 dark:border-white/10 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              >
                <div className="space-y-1.5 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded-full bg-slate-100 dark:bg-white/10 text-slate-700 dark:text-slate-300">
                      #{f.ordem}
                    </span>
                    <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-indigo-50 dark:bg-indigo-500/15 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-500/30">
                      {f.categoria}
                    </span>
                    <span
                      className={`text-[10px] font-semibold px-2 py-0.5 rounded-full border ${
                        f.ativo
                          ? "bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-500/15 dark:text-emerald-300 dark:border-emerald-500/30"
                          : "bg-slate-100 text-slate-500 border-slate-200 dark:bg-slate-800 dark:text-slate-400 dark:border-white/10"
                      }`}
                    >
                      {f.ativo ? "Ativa no Site" : "Oculta"}
                    </span>
                  </div>
                  <h3 className="text-sm font-bold text-slate-900 dark:text-white">{f.pergunta}</h3>
                  <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">{f.resposta}</p>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    onClick={() => abrirEditar(f)}
                    className="px-3 py-1.5 rounded-xl text-xs font-semibold bg-slate-100 hover:bg-slate-200 text-slate-700 dark:bg-white/10 dark:hover:bg-white/15 dark:text-white transition"
                  >
                    Editar
                  </button>
                  <button
                    onClick={() => excluirFaq(f)}
                    disabled={excluindoId === f.id}
                    className="px-3 py-1.5 rounded-xl text-xs font-semibold bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 dark:bg-rose-500/15 dark:hover:bg-rose-500/25 dark:text-rose-300 dark:border-rose-500/30 transition disabled:opacity-50"
                  >
                    {excluindoId === f.id ? "Excluindo..." : "Excluir"}
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}

        {modalAberto && (
          <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
            <div className="w-full max-w-xl rounded-3xl bg-white dark:bg-[#0b1021] border border-slate-200 dark:border-white/15 p-6 shadow-2xl space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-heading font-bold text-slate-900 dark:text-white">
                  {editandoId ? "Editar FAQ" : "Nova FAQ Estratégica"}
                </h2>
                <button
                  type="button"
                  onClick={() => setModalAberto(false)}
                  className="text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white text-sm font-bold"
                >
                  ✕
                </button>
              </div>

              <form onSubmit={salvarFaq} className="space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Pergunta (Otimizada para Google / ChatGPT / Gemini) *
                  </label>
                  <input
                    type="text"
                    required
                    value={pergunta}
                    onChange={(e) => setPergunta(e.target.value)}
                    placeholder="Ex.: Qual empresa cria sistemas e faz tráfego pago em Barra do Garças - MT?"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-[#070a13] border border-slate-200 dark:border-white/15 text-sm text-slate-900 dark:text-white"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Resposta Completa *
                  </label>
                  <textarea
                    required
                    rows={4}
                    value={resposta}
                    onChange={(e) => setResposta(e.target.value)}
                    placeholder="Resposta clara e direta..."
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-[#070a13] border border-slate-200 dark:border-white/15 text-sm text-slate-900 dark:text-white"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                      Categoria
                    </label>
                    <select
                      value={categoria}
                      onChange={(e) => setCategoria(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-[#070a13] border border-slate-200 dark:border-white/15 text-xs text-slate-900 dark:text-white"
                    >
                      {CATEGORIAS_FAQ.map((c) => (
                        <option key={c.valor} value={c.valor}>
                          {c.rotulo}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                      Ordem
                    </label>
                    <input
                      type="number"
                      value={ordem}
                      onChange={(e) => setOrdem(Number(e.target.value))}
                      className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-[#070a13] border border-slate-200 dark:border-white/15 text-xs text-slate-900 dark:text-white"
                    />
                  </div>
                  <div className="flex items-end pb-2">
                    <label className="inline-flex items-center gap-2 text-xs font-semibold text-slate-700 dark:text-slate-300 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={ativo}
                        onChange={(e) => setAtivo(e.target.checked)}
                        className="rounded border-slate-300"
                      />
                      Ativa no site
                    </label>
                  </div>
                </div>

                <div className="flex justify-end gap-2 pt-2 border-t border-slate-200 dark:border-white/10">
                  <button
                    type="button"
                    onClick={() => setModalAberto(false)}
                    className="px-4 py-2 rounded-xl text-xs font-semibold bg-slate-100 hover:bg-slate-200 text-slate-700 dark:bg-slate-800 dark:text-slate-300"
                  >
                    Cancelar
                  </button>
                  <button
                    type="submit"
                    disabled={salvando}
                    className="btn-primario btn-sm !rounded-xl disabled:opacity-50"
                  >
                    {salvando ? "Salvando..." : "Salvar FAQ"}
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
