"use client";

import React, { useCallback, useEffect, useState } from "react";
import AdminLayout from "@/componentes/AdminLayout";
import AdminMobileCard from "@/componentes/admin/AdminMobileCard";
import AdminFormScreen from "@/componentes/admin/AdminFormScreen";
import EditorTinyMCE from "@/componentes/ui/EditorTinyMCE";
import { requisicaoApi, obterUrlApi } from "@/lib/api";

interface FaqRicoAdminItem {
  id: number;
  categoria: string;
  pergunta: string;
  respostaCompleta: string;
  midiaTipo: "nenhuma" | "imagem" | "youtube" | "instagram_reels" | "x";
  midiaUrl: string | null;
  imagemPath: string | null;
  ordem: number;
  ativo: boolean;
  midiaEmbed?: {
    valido: boolean;
    tipo: string;
    embedUrl: string | null;
  };
}

const CATEGORIAS_SUGERIDAS = [
  "Financeiro & Faturas",
  "Wi-Fi & Rede",
  "Planos & Benefícios",
  "InterviaTV & HBO Max",
  "Rural & Rádio",
  "Suporte & Instalações",
];

function labelMidia(tipo: string): { texto: string; cor: string } {
  switch (tipo) {
    case "imagem":
      return { texto: "Imagem", cor: "bg-sky-50 text-sky-700 border-sky-200" };
    case "youtube":
      return { texto: "YouTube", cor: "bg-red-50 text-[#E40521] border-red-200" };
    case "instagram_reels":
      return { texto: "Instagram Reels", cor: "bg-pink-50 text-pink-700 border-pink-200" };
    case "x":
      return { texto: "Post / Vídeo X", cor: "bg-slate-100 text-slate-800 border-slate-300" };
    default:
      return { texto: "Apenas Texto", cor: "bg-slate-50 text-slate-500 border-slate-200" };
  }
}

export default function AdminFaqSacPage() {
  const [itens, setItens] = useState<FaqRicoAdminItem[]>([]);
  const [busca, setBusca] = useState("");
  const [filtroCat, setFiltroCat] = useState("todas");
  const [filtroMidia, setFiltroMidia] = useState("todos");
  const [carregando, setCarregando] = useState(true);
  const [aviso, setAviso] = useState<{ tipo: "ok" | "erro"; texto: string } | null>(null);

  // Modal Criar / Editar
  const [modalAberto, setModalAberto] = useState(false);
  const [editId, setEditId] = useState<number | null>(null);
  const [categoria, setCategoria] = useState(CATEGORIAS_SUGERIDAS[0]);
  const [pergunta, setPergunta] = useState("");
  const [respostaCompleta, setRespostaCompleta] = useState("");
  const [midiaTipo, setMidiaTipo] = useState<FaqRicoAdminItem["midiaTipo"]>("nenhuma");
  const [midiaUrl, setMidiaUrl] = useState("");
  const [imagemPath, setImagemPath] = useState("");
  const [ordem, setOrdem] = useState(0);
  const [ativo, setAtivo] = useState(true);
  const [enviandoImg, setEnviandoImg] = useState(false);
  const [salvando, setSalvando] = useState(false);

  const urlBase = obterUrlApi().replace(/\/api\/?$/, "");

  const carregar = useCallback(async () => {
    setCarregando(true);
    try {
      const qs = new URLSearchParams({
        busca,
        categoria: filtroCat,
        midiaTipo: filtroMidia,
      }).toString();
      const res = await requisicaoApi<FaqRicoAdminItem[]>(`/admin/faq-sac?${qs}`);
      if (Array.isArray(res.dados)) setItens(res.dados);
    } catch (e) {
      setAviso({ tipo: "erro", texto: e instanceof Error ? e.message : "Erro ao carregar FAQ." });
    } finally {
      setCarregando(false);
    }
  }, [busca, filtroCat, filtroMidia]);

  useEffect(() => {
    carregar();
  }, [carregar]);

  function abrirNovo() {
    setEditId(null);
    setCategoria(CATEGORIAS_SUGERIDAS[0]);
    setPergunta("");
    setRespostaCompleta("");
    setMidiaTipo("nenhuma");
    setMidiaUrl("");
    setImagemPath("");
    setOrdem(itens.length + 1);
    setAtivo(true);
    setModalAberto(true);
  }

  function abrirEditar(item: FaqRicoAdminItem) {
    setEditId(item.id);
    setCategoria(item.categoria);
    setPergunta(item.pergunta);
    setRespostaCompleta(item.respostaCompleta);
    setMidiaTipo(item.midiaTipo);
    setMidiaUrl(item.midiaUrl || "");
    setImagemPath(item.imagemPath || "");
    setOrdem(item.ordem);
    setAtivo(item.ativo);
    setModalAberto(true);
  }

  async function handleUploadImagem(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setEnviandoImg(true);
    try {
      const token = typeof window !== "undefined" ? localStorage.getItem("token_admin") : null;
      const fd = new FormData();
      fd.append("imagem", file);
      const res = await fetch(`${obterUrlApi()}/admin/faq-sac/upload-imagem`, {
        method: "POST",
        headers: token ? { Authorization: `Bearer ${token}` } : undefined,
        credentials: "include",
        body: fd,
      });
      const json = await res.json();
      if (!res.ok || !json?.sucesso) throw new Error(json?.erro?.mensagem || "Erro no upload.");
      setImagemPath(json.dados.caminho);
    } catch (err) {
      setAviso({ tipo: "erro", texto: err instanceof Error ? err.message : "Falha no upload." });
    } finally {
      setEnviandoImg(false);
    }
  }

  async function handleSalvar(e: React.FormEvent) {
    e.preventDefault();
    setSalvando(true);
    setAviso(null);
    try {
      const payload = {
        categoria,
        pergunta,
        respostaCompleta,
        midiaTipo,
        midiaUrl: midiaTipo === "youtube" || midiaTipo === "instagram_reels" || midiaTipo === "x" ? midiaUrl : null,
        imagemPath: midiaTipo === "imagem" ? imagemPath : null,
        ordem: Number(ordem) || 0,
        ativo,
      };
      if (editId) {
        await requisicaoApi(`/admin/faq-sac/${editId}`, { method: "PUT", body: JSON.stringify(payload) });
        setAviso({ tipo: "ok", texto: "Pergunta de FAQ atualizada com sucesso!" });
      } else {
        await requisicaoApi("/admin/faq-sac", { method: "POST", body: JSON.stringify(payload) });
        setAviso({ tipo: "ok", texto: "Pergunta de FAQ criada com sucesso!" });
      }
      setModalAberto(false);
      await carregar();
    } catch (err) {
      setAviso({ tipo: "erro", texto: err instanceof Error ? err.message : "Erro ao salvar FAQ." });
    } finally {
      setSalvando(false);
    }
  }

  async function alternarAtivo(id: number) {
    await requisicaoApi(`/admin/faq-sac/${id}/ativo`, { method: "PATCH" });
    await carregar();
  }

  async function excluir(id: number) {
    if (!confirm("Excluir esta pergunta do FAQ?")) return;
    await requisicaoApi(`/admin/faq-sac/${id}`, { method: "DELETE" });
    setAviso({ tipo: "ok", texto: "Pergunta removida do FAQ." });
    await carregar();
  }

  function resolverPreviewYoutube(url: string): string | null {
    const m = url.match(/(?:v=|youtu\.be\/|shorts\/|embed\/)([a-zA-Z0-9_-]{11})/);
    return m ? `https://www.youtube-nocookie.com/embed/${m[1]}` : null;
  }

  return (
    <AdminLayout>
      {!modalAberto ? (
      <div className="space-y-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <span className="inline-flex items-center rounded-full bg-[#283583]/10 text-[#283583] dark:text-[#88D1F5] px-3 py-1 text-[11px] font-bold uppercase tracking-wider">
              Gestão de FAQ Rico • Texto + Imagens + Vídeos
            </span>
            <h1 className="mt-2 text-base xl:text-lg font-bold text-[#283583] dark:text-white tracking-tight">
              FAQ do SAC (Dúvidas Frequentes)
            </h1>
            <p className="text-sm text-slate-500 dark:text-slate-400">
              CRUD separado para gerenciar perguntas detalhadas, imagens ilustrativas e vídeos do YouTube, Reels ou X.
            </p>
          </div>
          <div className="flex flex-wrap gap-2.5">
            <a
              href="/sac-duvidas-reclamacoes#faq-completo"
              target="_blank"
              rel="noopener noreferrer"
              className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0E152B] px-4 py-2.5 text-xs font-bold text-[#283583] dark:text-[#88D1F5]"
            >
              Ver FAQ Público ↗
            </a>
            <button
              type="button"
              onClick={abrirNovo}
              className="rounded-xl bg-[#283583] hover:bg-[#1e2866] px-5 py-2.5 text-xs font-bold text-white shadow-sm"
            >
              + Nova Pergunta FAQ
            </button>
          </div>
        </div>

        {aviso && (
          <div
            className={`rounded-2xl px-4 py-3 text-xs font-bold border ${
              aviso.tipo === "ok"
                ? "bg-emerald-50 border-emerald-200 text-emerald-700"
                : "bg-red-50 border-red-200 text-[#E40521]"
            }`}
          >
            {aviso.texto}
          </div>
        )}

        {/* Filtros + Tabela */}
        <div className="rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-[#0E152B] overflow-hidden shadow-sm">
          <div className="p-4 border-b border-slate-200/80 dark:border-slate-800 flex flex-wrap gap-3">
            <input
              type="search"
              value={busca}
              onChange={(e) => setBusca(e.target.value)}
              placeholder="Buscar pergunta ou resposta..."
              className="flex-1 min-w-[220px] rounded-xl border border-slate-200 dark:border-slate-700 bg-[#F8FAFC] dark:bg-[#070B19] px-4 py-2 text-xs"
            />
            <select
              value={filtroCat}
              onChange={(e) => setFiltroCat(e.target.value)}
              className="rounded-xl border border-slate-200 dark:border-slate-700 bg-[#F8FAFC] dark:bg-[#070B19] px-3 py-2 text-xs font-semibold"
            >
              <option value="todas">Todas as Categorias</option>
              {CATEGORIAS_SUGERIDAS.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
            <select
              value={filtroMidia}
              onChange={(e) => setFiltroMidia(e.target.value)}
              className="rounded-xl border border-slate-200 dark:border-slate-700 bg-[#F8FAFC] dark:bg-[#070B19] px-3 py-2 text-xs font-semibold"
            >
              <option value="todos">Todas as Mídias</option>
              <option value="nenhuma">Apenas Texto</option>
              <option value="imagem">Imagem</option>
              <option value="youtube">YouTube</option>
              <option value="instagram_reels">Instagram Reels</option>
              <option value="x">X (Twitter)</option>
            </select>
          </div>

          {/* Versão Mobile UI/UX Pro Max (< 768px) */}
          <div className="md:hidden p-3 space-y-3 bg-[#F8FAFC] dark:bg-[#070B19]/60">
            {carregando ? (
              <div className="rounded-[20px] border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0E152B] p-8 text-center text-sm text-slate-400">
                Carregando perguntas...
              </div>
            ) : itens.length === 0 ? (
              <div className="rounded-[20px] border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0E152B] p-8 text-center text-sm text-slate-400">
                Nenhuma pergunta encontrada.
              </div>
            ) : (
              itens.map((item) => {
                const badge = labelMidia(item.midiaTipo);
                return (
                  <AdminMobileCard
                    key={item.id}
                    titulo={item.pergunta}
                    codigo={`#${item.ordem}`}
                    subtitulo={item.categoria}
                    status={
                      <button
                        type="button"
                        onClick={() => alternarAtivo(item.id)}
                        className={`rounded-full px-2.5 py-1 text-[11px] font-bold ${
                          item.ativo
                            ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                            : "bg-slate-100 text-slate-500 border border-slate-200"
                        }`}
                      >
                        {item.ativo ? "Ativo" : "Inativo"}
                      </button>
                    }
                    metricas={[
                      { label: "Categoria", value: item.categoria, destaque: "navy" },
                      { label: "Mídia", value: badge.texto, destaque: "sky" },
                    ]}
                    acoes={
                      <>
                        <button
                          type="button"
                          onClick={() => abrirEditar(item)}
                          className="flex-1 min-h-[40px] rounded-xl bg-[#283583] text-white text-xs font-bold"
                        >
                          Editar
                        </button>
                        <button
                          type="button"
                          onClick={() => excluir(item.id)}
                          className="min-h-[40px] px-3.5 rounded-xl bg-rose-50 text-[#E40521] border border-rose-200 text-xs font-bold"
                        >
                          Excluir
                        </button>
                      </>
                    }
                  />
                );
              })
            )}
          </div>

          <div className="hidden md:block overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-50 dark:bg-[#0B1021] border-b border-slate-200 dark:border-slate-800 uppercase text-[11px] text-slate-500">
                  <th className="py-3 px-4">Ordem</th>
                  <th className="py-3 px-4">Pergunta &amp; Categoria</th>
                  <th className="py-3 px-4">Mídia</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 text-right">Ações</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200/70 dark:divide-slate-800">
                {carregando ? (
                  <tr>
                    <td colSpan={5} className="py-8 text-center text-slate-400">
                      Carregando perguntas...
                    </td>
                  </tr>
                ) : itens.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="py-8 text-center text-slate-400">
                      Nenhuma pergunta encontrada.
                    </td>
                  </tr>
                ) : (
                  itens.map((item) => {
                    const badge = labelMidia(item.midiaTipo);
                    return (
                      <tr key={item.id} className="hover:bg-slate-50/70 dark:hover:bg-white/[0.02]">
                        <td className="py-3 px-4 font-mono font-bold text-slate-500">#{item.ordem}</td>
                        <td className="py-3 px-4 max-w-md">
                          <span className="text-[10px] font-bold uppercase text-[#0086CD]">{item.categoria}</span>
                          <div className="font-bold text-slate-800 dark:text-white">{item.pergunta}</div>
                        </td>
                        <td className="py-3 px-4 whitespace-nowrap">
                          <span className={`rounded-full border px-2.5 py-0.5 text-[10px] font-bold ${badge.cor}`}>
                            {badge.texto}
                          </span>
                        </td>
                        <td className="py-3 px-4 whitespace-nowrap">
                          <button
                            type="button"
                            onClick={() => alternarAtivo(item.id)}
                            className={`rounded-full px-2.5 py-1 text-[10px] font-bold ${
                              item.ativo
                                ? "bg-emerald-50 text-emerald-700"
                                : "bg-slate-100 text-slate-500"
                            }`}
                          >
                            {item.ativo ? "Ativo" : "Inativo"}
                          </button>
                        </td>
                        <td className="py-3 px-4 text-right whitespace-nowrap space-x-2">
                          <button
                            type="button"
                            onClick={() => abrirEditar(item)}
                            className="font-bold text-[#283583] dark:text-[#88D1F5] hover:underline"
                          >
                            Editar
                          </button>
                          <button
                            type="button"
                            onClick={() => excluir(item.id)}
                            className="font-bold text-[#E40521] hover:underline"
                          >
                            Excluir
                          </button>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      ) : (
        /* TELA CHEIA CRIAR / EDITAR FAQ (Padrão /admin/politicas/[id]/editar) */
        <AdminFormScreen
          titulo={editId ? "Editar Pergunta do FAQ" : "Nova Pergunta do FAQ"}
          badge={editId ? `ID #${editId}` : "Novo"}
          subtitulo="Configure categoria, ordem, resposta rica (TinyMCE) e mídia ilustrativa (Imagem, YouTube, Reels ou X)."
          aoVoltar={() => setModalAberto(false)}
        >
          <form onSubmit={handleSalvar} className="space-y-5">

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="sm:col-span-2">
                <label className="block text-xs font-bold text-slate-600 mb-1">Categoria *</label>
                <input
                  list="cats-faq-sac"
                  required
                  value={categoria}
                  onChange={(e) => setCategoria(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#070B19] px-3 py-2 text-xs"
                />
                <datalist id="cats-faq-sac">
                  {CATEGORIAS_SUGERIDAS.map((c) => (
                    <option key={c} value={c} />
                  ))}
                </datalist>
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1">Ordem</label>
                <input
                  type="number"
                  min={0}
                  value={ordem}
                  onChange={(e) => setOrdem(Number(e.target.value))}
                  className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#070B19] px-3 py-2 text-xs"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-600 mb-1">Pergunta *</label>
              <input
                type="text"
                required
                value={pergunta}
                onChange={(e) => setPergunta(e.target.value)}
                placeholder="Ex.: Como emitir 2ª via pelo SAC?"
                className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#070B19] px-3 py-2.5 text-sm font-semibold"
              />
            </div>

            <div>
              <EditorTinyMCE
                rotulo="Resposta Completa (Passo a Passo)"
                valor={respostaCompleta}
                onChange={setRespostaCompleta}
                altura={300}
                obrigatorio
                compacto
                placeholder="Escreva o passo a passo detalhado com negrito, listas e links..."
              />
            </div>

            {/* Seletor Dinâmico de Mídia */}
            <div className="rounded-2xl bg-[#F8FAFC] dark:bg-[#070B19] border border-slate-200 dark:border-slate-800 p-4 space-y-3">
              <label className="block text-xs font-bold text-[#283583] dark:text-[#88D1F5]">
                Mídia Ilustrativa (Opcional)
              </label>
              <select
                value={midiaTipo}
                onChange={(e) => setMidiaTipo(e.target.value as FaqRicoAdminItem["midiaTipo"])}
                className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0E152B] px-3 py-2 text-xs font-bold"
              >
                <option value="nenhuma">Apenas Texto</option>
                <option value="imagem">Imagem Ilustrativa (Upload ou Caminho)</option>
                <option value="youtube">Vídeo do YouTube (watch / youtu.be / shorts)</option>
                <option value="instagram_reels">Instagram Reels</option>
                <option value="x">Post / Vídeo do X (Twitter)</option>
              </select>

              {midiaTipo === "imagem" && (
                <div className="space-y-2.5">
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={imagemPath}
                      onChange={(e) => setImagemPath(e.target.value)}
                      placeholder="/uploads/faq/... ou /assets/images/..."
                      className="flex-1 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0E152B] px-3 py-2 text-xs"
                    />
                    <label className="cursor-pointer rounded-xl bg-[#283583] px-3.5 py-2 text-xs font-bold text-white">
                      {enviandoImg ? "Enviando..." : "Upload"}
                      <input type="file" accept=".png,.jpg,.jpeg,.webp" onChange={handleUploadImagem} className="hidden" />
                    </label>
                  </div>
                  {imagemPath && (
                    <img
                      src={imagemPath.startsWith("/uploads/") ? `${urlBase}${imagemPath}` : imagemPath}
                      alt="Preview FAQ"
                      className="max-h-44 rounded-xl border border-slate-200 object-cover"
                    />
                  )}
                </div>
              )}

              {(midiaTipo === "youtube" || midiaTipo === "instagram_reels" || midiaTipo === "x") && (
                <div className="space-y-2.5">
                  <input
                    type="url"
                    required
                    value={midiaUrl}
                    onChange={(e) => setMidiaUrl(e.target.value)}
                    placeholder={
                      midiaTipo === "youtube"
                        ? "https://www.youtube.com/watch?v=..."
                        : midiaTipo === "instagram_reels"
                        ? "https://www.instagram.com/reel/..."
                        : "https://x.com/usuario/status/..."
                    }
                    className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0E152B] px-3 py-2 text-xs"
                  />
                  {midiaTipo === "youtube" && resolverPreviewYoutube(midiaUrl) && (
                    <div className="aspect-video max-w-md rounded-xl overflow-hidden border border-slate-200">
                      <iframe
                        src={resolverPreviewYoutube(midiaUrl) || ""}
                        title="Preview YouTube"
                        className="w-full h-full border-0"
                        allowFullScreen
                      />
                    </div>
                  )}
                </div>
              )}
            </div>

            <label className="inline-flex items-center gap-2 text-xs font-bold">
              <input type="checkbox" checked={ativo} onChange={(e) => setAtivo(e.target.checked)} />
              Exibir esta pergunta publicamente no SAC
            </label>

            <div className="flex flex-col-reverse sm:flex-row justify-end gap-3 pt-5 border-t border-slate-200 dark:border-slate-800">
              <button
                type="button"
                onClick={() => setModalAberto(false)}
                className="rounded-xl border border-slate-300 dark:border-slate-700 px-5 py-2.5 text-sm font-bold text-slate-700 dark:text-slate-300 hover:bg-slate-100"
              >
                Cancelar
              </button>
              <button
                type="submit"
                disabled={salvando}
                className="rounded-xl bg-[#283583] hover:bg-[#1e2866] px-6 py-2.5 text-sm font-bold text-white shadow-sm"
              >
                {salvando ? "Salvando..." : "Salvar Pergunta"}
              </button>
            </div>
          </form>
        </AdminFormScreen>
      )}
    </AdminLayout>
  );
}
