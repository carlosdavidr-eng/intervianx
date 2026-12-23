"use client";

import React, { useEffect, useState, useCallback, useMemo } from "react";
import AdminLayout from "@/componentes/AdminLayout";
import ListaAdmin from "@/componentes/admin/ListaAdmin";
import AdminFormScreen from "@/componentes/admin/AdminFormScreen";
import Badge from "@/componentes/ui/badge";
import Botao from "@/componentes/ui/botao";
import Modal from "@/componentes/ui/modal";
import { IconeLaptop } from "@/componentes/ui/IconesModernos";
import { obterUrlApi } from "@/lib/api";

interface ServicoResumo {
  id: number;
  nome: string;
  slug: string;
}

interface BannerPromocionalItem {
  id: number;
  titulo: string;
  subtitulo: string | null;
  servicoId: number | null;
  urlDestino: string | null;
  textoBotao: string | null;
  imagemDesktop: string;
  imagemTablet: string;
  imagemMobile: string;
  altText: string;
  ordem: number;
  ativo: boolean;
  dataInicio: string | null;
  dataFim: string | null;
  visualizacoes: number;
  cliques: number;
  servico?: ServicoResumo | null;
}

type DispositivoPreview = "desktop" | "tablet" | "mobile";

const FORM_INICIAL = {
  titulo: "",
  subtitulo: "",
  servicoId: "" as string,
  urlDestino: "/servicos",
  textoBotao: "Assine já",
  imagemDesktop: "",
  imagemTablet: "",
  imagemMobile: "",
  altText: "",
  ativo: true,
  dataInicio: "",
  dataFim: "",
};

function resolverSrcPreview(url: string): string {
  if (!url) return "";
  if (url.startsWith("http://") || url.startsWith("https://")) return url;
  if (url.startsWith("/uploads/")) {
    const apiBase = obterUrlApi().replace(/\/api$/, "");
    return `${apiBase}${url}`;
  }
  return url;
}

function formatarDataInput(iso: string | null): string {
  if (!iso) return "";
  try {
    return new Date(iso).toISOString().slice(0, 16);
  } catch {
    return "";
  }
}

export default function AdminBannersPage() {
  const [banners, setBanners] = useState<BannerPromocionalItem[]>([]);
  const [servicos, setServicos] = useState<ServicoResumo[]>([]);
  const [carregando, setCarregando] = useState(true);
  const [erroLista, setErroLista] = useState("");
  const [busca, setBusca] = useState("");

  const [modalFormAberto, setModalFormAberto] = useState(false);
  const [salvando, setSalvando] = useState(false);
  const [editandoId, setEditandoId] = useState<number | null>(null);
  const [form, setForm] = useState(FORM_INICIAL);
  const [uploadingSlot, setUploadingSlot] = useState<DispositivoPreview | null>(null);
  const [previewDispositivo, setPreviewDispositivo] = useState<DispositivoPreview>("desktop");
  const [feedback, setFeedback] = useState<{ tipo: "sucesso" | "erro"; texto: string } | null>(null);

  const [excluindo, setExcluindo] = useState<BannerPromocionalItem | null>(null);
  const [excluindoRegistro, setExcluindoRegistro] = useState(false);

  function obterToken(): string {
    if (typeof window === "undefined") return "";
    return localStorage.getItem("token") || localStorage.getItem("admin_token") || "";
  }

  const obterHeadersJson = useCallback((): HeadersInit => {
    const token = obterToken();
    return {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    };
  }, []);

  const mostrarFeedback = useCallback((tipo: "sucesso" | "erro", texto: string) => {
    setFeedback({ tipo, texto });
    setTimeout(() => {
      setFeedback((atual) => (atual?.texto === texto ? null : atual));
    }, 4500);
  }, []);

  const carregarDados = useCallback(async () => {
    setCarregando(true);
    setErroLista("");
    try {
      const [resBanners, resServicos] = await Promise.all([
        fetch(`${obterUrlApi()}/admin/banners-promocionais`, { headers: obterHeadersJson() }),
        fetch(`${obterUrlApi()}/planos-servicos`),
      ]);
      const jsonBanners = await resBanners.json().catch(() => null);
      const jsonServicos = await resServicos.json().catch(() => null);

      if (resBanners.ok && jsonBanners?.sucesso && Array.isArray(jsonBanners.dados)) {
        setBanners(jsonBanners.dados);
      } else {
        setErroLista(jsonBanners?.erro?.mensagem || "Não foi possível carregar os banners promocionais.");
      }

      if (jsonServicos?.sucesso && Array.isArray(jsonServicos.dados)) {
        setServicos(jsonServicos.dados);
      }
    } catch {
      setErroLista("Falha de conexão ao carregar banners promocionais.");
    } finally {
      setCarregando(false);
    }
  }, [obterHeadersJson]);

  useEffect(() => {
    carregarDados();
  }, [carregarDados]);

  const bannersFiltrados = useMemo(() => {
    if (!busca.trim()) return banners;
    const t = busca.toLowerCase();
    return banners.filter(
      (b) =>
        b.titulo.toLowerCase().includes(t) ||
        (b.subtitulo && b.subtitulo.toLowerCase().includes(t)) ||
        (b.urlDestino && b.urlDestino.toLowerCase().includes(t))
    );
  }, [banners, busca]);

  function abrirModalNovo() {
    setEditandoId(null);
    setForm(FORM_INICIAL);
    setPreviewDispositivo("desktop");
    setModalFormAberto(true);
  }

  function abrirModalEditar(item: BannerPromocionalItem) {
    setEditandoId(item.id);
    setForm({
      titulo: item.titulo,
      subtitulo: item.subtitulo || "",
      servicoId: item.servicoId ? String(item.servicoId) : "",
      urlDestino: item.urlDestino || "",
      textoBotao: item.textoBotao || "Assine já",
      imagemDesktop: item.imagemDesktop,
      imagemTablet: item.imagemTablet,
      imagemMobile: item.imagemMobile,
      altText: item.altText,
      ativo: item.ativo,
      dataInicio: formatarDataInput(item.dataInicio),
      dataFim: formatarDataInput(item.dataFim),
    });
    setPreviewDispositivo("desktop");
    setModalFormAberto(true);
  }

  async function handleUploadImagem(slot: DispositivoPreview, file: File | null) {
    if (!file) return;
    setUploadingSlot(slot);
    try {
      const formData = new FormData();
      formData.append("arquivo", file);
      const token = obterToken();
      const res = await fetch(`${obterUrlApi()}/admin/arquivos/upload`, {
        method: "POST",
        headers: token ? { Authorization: `Bearer ${token}` } : undefined,
        body: formData,
      });
      const json = await res.json();
      if (!res.ok || !json?.sucesso || !json?.dados?.url) {
        throw new Error(json?.erro?.mensagem || "Falha no upload da imagem.");
      }

      const urlSalva = json.dados.url as string;
      setForm((prev) => ({
        ...prev,
        ...(slot === "desktop" ? { imagemDesktop: urlSalva } : {}),
        ...(slot === "tablet" ? { imagemTablet: urlSalva } : {}),
        ...(slot === "mobile" ? { imagemMobile: urlSalva } : {}),
      }));
      setPreviewDispositivo(slot);
      mostrarFeedback("sucesso", `Imagem ${slot.toUpperCase()} enviada e validada com sucesso.`);
    } catch (err: unknown) {
      mostrarFeedback("erro", err instanceof Error ? err.message : "Erro ao enviar imagem.");
    } finally {
      setUploadingSlot(null);
    }
  }

  function handleSelecionarServico(servicoIdStr: string) {
    const servico = servicos.find((s) => String(s.id) === servicoIdStr);
    setForm((prev) => ({
      ...prev,
      servicoId: servicoIdStr,
      urlDestino: servico ? `/servicos` : prev.urlDestino,
      titulo: !prev.titulo && servico ? servico.nome : prev.titulo,
    }));
  }

  async function handleSalvar(e: React.FormEvent) {
    e.preventDefault();
    if (!form.imagemDesktop || !form.imagemTablet || !form.imagemMobile) {
      mostrarFeedback(
        "erro",
        "Envie ou informe as 3 imagens (Desktop 1920x600, Tablet 1024x500 e Celular 768x900) antes de salvar."
      );
      return;
    }

    setSalvando(true);
    try {
      const payload = {
        titulo: form.titulo.trim(),
        subtitulo: form.subtitulo.trim() || null,
        servicoId: form.servicoId ? Number(form.servicoId) : null,
        urlDestino: form.urlDestino.trim() || null,
        textoBotao: form.textoBotao.trim() || "Assine já",
        imagemDesktop: form.imagemDesktop.trim(),
        imagemTablet: form.imagemTablet.trim(),
        imagemMobile: form.imagemMobile.trim(),
        altText: (form.altText.trim() || form.titulo.trim()).slice(0, 220),
        ativo: form.ativo,
        dataInicio: form.dataInicio ? new Date(form.dataInicio).toISOString() : null,
        dataFim: form.dataFim ? new Date(form.dataFim).toISOString() : null,
      };

      const url = editandoId
        ? `${obterUrlApi()}/admin/banners-promocionais/${editandoId}`
        : `${obterUrlApi()}/admin/banners-promocionais`;

      const res = await fetch(url, {
        method: editandoId ? "PUT" : "POST",
        headers: obterHeadersJson(),
        body: JSON.stringify(payload),
      });
      const json = await res.json();
      if (!res.ok || !json?.sucesso) {
        throw new Error(json?.erro?.mensagem || "Erro ao salvar banner.");
      }

      mostrarFeedback(
        "sucesso",
        editandoId ? "Banner promocional atualizado com sucesso." : "Banner promocional criado e publicado."
      );
      setModalFormAberto(false);
      setEditandoId(null);
      setForm(FORM_INICIAL);
      await carregarDados();
    } catch (err: unknown) {
      mostrarFeedback("erro", err instanceof Error ? err.message : "Erro ao salvar banner.");
    } finally {
      setSalvando(false);
    }
  }

  async function handleAlternarAtivo(item: BannerPromocionalItem) {
    try {
      const res = await fetch(`${obterUrlApi()}/admin/banners-promocionais/${item.id}`, {
        method: "PUT",
        headers: obterHeadersJson(),
        body: JSON.stringify({ ativo: !item.ativo }),
      });
      if (res.ok) {
        mostrarFeedback("sucesso", `Banner "${item.titulo}" ${!item.ativo ? "ativado" : "pausado"}.`);
        await carregarDados();
      }
    } catch {
      mostrarFeedback("erro", "Erro ao alterar status do banner.");
    }
  }

  async function confirmarExclusao() {
    if (!excluindo) return;
    setExcluindoRegistro(true);
    try {
      const res = await fetch(`${obterUrlApi()}/admin/banners-promocionais/${excluindo.id}`, {
        method: "DELETE",
        headers: obterHeadersJson(),
      });
      if (res.ok) {
        mostrarFeedback("sucesso", `Banner "${excluindo.titulo}" excluído com sucesso.`);
        setExcluindo(null);
        await carregarDados();
      } else {
        mostrarFeedback("erro", "Erro ao excluir banner.");
      }
    } catch {
      mostrarFeedback("erro", "Falha de conexão ao excluir banner.");
    } finally {
      setExcluindoRegistro(false);
    }
  }

  const imagemPreviewAtual =
    previewDispositivo === "desktop"
      ? form.imagemDesktop
      : previewDispositivo === "tablet"
      ? form.imagemTablet
      : form.imagemMobile;

  return (
    <AdminLayout>
      {feedback && (
        <div
          role="status"
          className={`fixed top-5 right-5 z-50 rounded-2xl px-5 py-3.5 text-sm font-semibold shadow-xl border ${
            feedback.tipo === "sucesso"
              ? "bg-emerald-600 text-white border-emerald-500"
              : "bg-[#E40521] text-white border-red-500"
          }`}
        >
          {feedback.texto}
        </div>
      )}

      {!modalFormAberto ? (
        <ListaAdmin
        titulo="Banners Promocionais"
        descricao="Gerencie os banners multi-dispositivo (Desktop, Tablet e Celular) exibidos na vitrine principal da Home"
        acao={<Botao onClick={abrirModalNovo}>+ Novo Banner</Botao>}
        colunas={[
          {
            rotulo: "Banner",
            render: (b) => (
              <div className="flex items-center gap-3">
                <img
                  src={resolverSrcPreview(b.imagemDesktop || b.imagemMobile)}
                  alt={b.altText || b.titulo}
                  className="w-20 h-11 rounded-xl object-cover border border-slate-200 dark:border-white/10 bg-slate-100 shrink-0"
                />
                <div>
                  <div className="font-semibold text-slate-900 dark:text-white">{b.titulo}</div>
                  <div className="text-xs text-slate-500 dark:text-slate-400 truncate max-w-xs">
                    {b.subtitulo || b.urlDestino || "/servicos"}
                  </div>
                </div>
              </div>
            ),
          },
          {
            rotulo: "Destino / CTA",
            render: (b) => (
              <div>
                <div className="text-xs font-semibold text-slate-800 dark:text-slate-200">
                  {b.textoBotao || "Assine já"}
                </div>
                <div className="text-xs font-mono text-slate-500 dark:text-slate-400">
                  {b.urlDestino || "/servicos"}
                </div>
              </div>
            ),
          },
          {
            rotulo: "Métricas",
            render: (b) => (
              <div className="text-xs font-mono text-slate-600 dark:text-slate-300">
                {b.visualizacoes} views · {b.cliques} cliques
              </div>
            ),
          },
          {
            rotulo: "Status",
            render: (b) => (
              <button type="button" onClick={() => handleAlternarAtivo(b)} title="Clique para alternar status">
                {b.ativo ? <Badge variante="sucesso">Ativo</Badge> : <Badge variante="erro">Inativo</Badge>}
              </button>
            ),
          },
          {
            rotulo: "Ordem",
            render: (b) => <span className="text-slate-700 dark:text-slate-300">{b.ordem}</span>,
          },
          {
            rotulo: "Ações",
            alinhamento: "direita",
            render: (b) => (
              <div className="flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => abrirModalEditar(b)}
                  className="text-primary-600 dark:text-primary-400 hover:underline font-medium text-sm transition-colors"
                >
                  Editar
                </button>
                <button
                  type="button"
                  onClick={() => setExcluindo(b)}
                  className="text-red-500 hover:text-red-400 font-medium text-sm transition-colors"
                >
                  Excluir
                </button>
              </div>
            ),
          },
        ]}
        itens={bannersFiltrados}
        chaveItem={(b) => b.id}
        carregando={carregando}
        erro={erroLista}
        busca={busca}
        placeholderBusca="Buscar banners por título, subtítulo ou destino..."
        aoBuscar={setBusca}
        aoTentarNovamente={carregarDados}
        iconeVazio={<IconeLaptop className="w-12 h-12 text-slate-400" />}
        textoVazio="Nenhum banner promocional cadastrado"
        descricaoVazia={'Clique em "+ Novo Banner" para cadastrar o primeiro banner multi-dispositivo.'}
        textoVazioBusca="Nenhum banner encontrado"
        descricaoVaziaBusca="Tente buscar com outros termos."
      />

      ) : (
        /* Tela Cheia de Criação / Edição de Banner Multi-Dispositivo */
        <AdminFormScreen
          titulo={editandoId ? "Editar Banner Promocional" : "Novo Banner Promocional"}
          badge={editandoId ? `ID #${editandoId}` : "Novo"}
          subtitulo="Configure título, CTA, vigência e imagens otimizadas para Desktop, Tablet e Celular."
          aoVoltar={() => setModalFormAberto(false)}
          larguraMax="max-w-6xl"
        >
            <form onSubmit={handleSalvar}>
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                {/* Coluna Esquerda: Campos */}
                <div className="lg:col-span-7 space-y-4">
                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300 mb-1">
                      Título da Campanha *
                    </label>
                    <input
                      required
                      value={form.titulo}
                      onChange={(e) => setForm({ ...form, titulo: e.target.value })}
                      placeholder="Ex.: Fibra Ultra 700MB com InterviaTV + HBO Max"
                      className="w-full rounded-xl border border-slate-300 dark:border-white/15 bg-white dark:bg-white/[0.03] px-3.5 py-2.5 text-sm text-slate-900 dark:text-white"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300 mb-1">
                      Subtítulo / Oferta
                    </label>
                    <input
                      value={form.subtitulo}
                      onChange={(e) => setForm({ ...form, subtitulo: e.target.value })}
                      placeholder="Ex.: Ultra velocidade 100% fibra óptica por R$ 151,00/mês."
                      className="w-full rounded-xl border border-slate-300 dark:border-white/15 bg-white dark:bg-white/[0.03] px-3.5 py-2.5 text-sm text-slate-900 dark:text-white"
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300 mb-1">
                        Vincular a Plano (Opcional)
                      </label>
                      <select
                        value={form.servicoId}
                        onChange={(e) => handleSelecionarServico(e.target.value)}
                        className="w-full rounded-xl border border-slate-300 dark:border-white/15 bg-white dark:bg-[#0b1021] px-3.5 py-2.5 text-sm text-slate-900 dark:text-white"
                      >
                        <option value="">Nenhum plano específico (URL livre)</option>
                        {servicos.map((s) => (
                          <option key={s.id} value={s.id}>
                            {s.nome}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300 mb-1">
                        URL de Destino
                      </label>
                      <input
                        value={form.urlDestino}
                        onChange={(e) => setForm({ ...form, urlDestino: e.target.value })}
                        placeholder="/servicos"
                        className="w-full rounded-xl border border-slate-300 dark:border-white/15 bg-white dark:bg-white/[0.03] px-3.5 py-2.5 text-sm text-slate-900 dark:text-white"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300 mb-1">
                        Texto do Botão (CTA)
                      </label>
                      <input
                        value={form.textoBotao}
                        onChange={(e) => setForm({ ...form, textoBotao: e.target.value })}
                        placeholder="Assine já"
                        className="w-full rounded-xl border border-slate-300 dark:border-white/15 bg-white dark:bg-white/[0.03] px-3.5 py-2.5 text-sm text-slate-900 dark:text-white"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300 mb-1">
                        Texto Alternativo (SEO) *
                      </label>
                      <input
                        required
                        value={form.altText}
                        onChange={(e) => setForm({ ...form, altText: e.target.value })}
                        placeholder="Banner promocional Intervia"
                        className="w-full rounded-xl border border-slate-300 dark:border-white/15 bg-white dark:bg-white/[0.03] px-3.5 py-2.5 text-sm text-slate-900 dark:text-white"
                      />
                    </div>
                  </div>

                  {/* Uploads por Dispositivo */}
                  <div className="space-y-2.5 pt-1">
                    <p className="text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300">
                      Imagens por Dispositivo (JPG, PNG ou WebP) *
                    </p>
                    {(
                      [
                        { slot: "desktop" as const, titulo: "Desktop (Computador)", dim: "1920 × 600 px", campo: "imagemDesktop" as const },
                        { slot: "tablet" as const, titulo: "Tablet (iPad / Landscape)", dim: "1024 × 500 px", campo: "imagemTablet" as const },
                        { slot: "mobile" as const, titulo: "Celular (Vertical)", dim: "768 × 900 px", campo: "imagemMobile" as const },
                      ]
                    ).map((item) => (
                      <div
                        key={item.slot}
                        className="rounded-2xl border border-slate-200 dark:border-white/10 p-3 bg-slate-50/70 dark:bg-white/[0.02] space-y-2"
                      >
                        <div className="flex items-center justify-between text-xs">
                          <span className="font-bold text-slate-800 dark:text-white">{item.titulo}</span>
                          <span className="font-mono text-[#0086CD] dark:text-[#88D1F5]">{item.dim}</span>
                        </div>
                        <div className="flex items-center gap-2">
                          <input
                            value={form[item.campo]}
                            onChange={(e) => setForm({ ...form, [item.campo]: e.target.value })}
                            placeholder="/uploads/banner-... ou clique em Enviar"
                            className="flex-1 rounded-xl border border-slate-300 dark:border-white/15 bg-white dark:bg-[#0b1021] px-3 py-2 text-xs text-slate-900 dark:text-white"
                          />
                          <label className="cursor-pointer rounded-xl bg-[#283583] hover:bg-[#1e2866] px-3.5 py-2 text-xs font-bold text-white shrink-0">
                            {uploadingSlot === item.slot ? "Enviando..." : "Enviar"}
                            <input
                              type="file"
                              accept="image/jpeg,image/png,image/webp"
                              className="hidden"
                              disabled={uploadingSlot !== null}
                              onChange={(e) => handleUploadImagem(item.slot, e.target.files?.[0] || null)}
                            />
                          </label>
                        </div>
                      </div>
                    ))}
                  </div>

                  {/* Vigência e Status */}
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-end">
                    <div>
                      <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300 mb-1">
                        Início da Vigência
                      </label>
                      <input
                        type="datetime-local"
                        value={form.dataInicio}
                        onChange={(e) => setForm({ ...form, dataInicio: e.target.value })}
                        className="w-full rounded-xl border border-slate-300 dark:border-white/15 bg-white dark:bg-white/[0.03] px-3 py-2 text-xs text-slate-900 dark:text-white"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300 mb-1">
                        Fim da Vigência
                      </label>
                      <input
                        type="datetime-local"
                        value={form.dataFim}
                        onChange={(e) => setForm({ ...form, dataFim: e.target.value })}
                        className="w-full rounded-xl border border-slate-300 dark:border-white/15 bg-white dark:bg-white/[0.03] px-3 py-2 text-xs text-slate-900 dark:text-white"
                      />
                    </div>
                    <label className="inline-flex items-center gap-2 rounded-xl border border-slate-200 dark:border-white/10 px-3 py-2.5 text-xs font-bold text-slate-800 dark:text-white cursor-pointer">
                      <input
                        type="checkbox"
                        checked={form.ativo}
                        onChange={(e) => setForm({ ...form, ativo: e.target.checked })}
                        className="h-4 w-4 rounded accent-[#283583]"
                      />
                      Banner Ativo
                    </label>
                  </div>
                </div>

                {/* Coluna Direita: Pré-visualização por Tela */}
                <div className="lg:col-span-5 flex flex-col">
                  <div className="flex items-center justify-between mb-3">
                    <span className="text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300">
                      Pré-visualização por Tela
                    </span>
                    <div className="inline-flex rounded-xl border border-slate-200 dark:border-white/10 p-0.5 bg-slate-100 dark:bg-white/[0.03]">
                      {(["desktop", "tablet", "mobile"] as DispositivoPreview[]).map((d) => (
                        <button
                          key={d}
                          type="button"
                          onClick={() => setPreviewDispositivo(d)}
                          className={`px-3 py-1 rounded-lg text-xs font-semibold capitalize transition-colors ${
                            previewDispositivo === d
                              ? "bg-[#283583] text-white"
                              : "text-slate-600 dark:text-slate-300 hover:text-slate-900"
                          }`}
                        >
                          {d === "mobile" ? "Celular" : d}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="flex-1 rounded-2xl border border-dashed border-slate-300 dark:border-white/15 bg-slate-50 dark:bg-white/[0.02] p-4 flex items-center justify-center min-h-[280px]">
                    <div
                      className={`relative w-full overflow-hidden rounded-2xl bg-[#1a245c] text-white shadow-lg ${
                        previewDispositivo === "desktop"
                          ? "aspect-[16/5]"
                          : previewDispositivo === "tablet"
                          ? "aspect-[2/1]"
                          : "max-w-[230px] aspect-[4/5]"
                      }`}
                    >
                      {imagemPreviewAtual ? (
                        <img
                          src={resolverSrcPreview(imagemPreviewAtual)}
                          alt={form.altText || "Preview"}
                          className="absolute inset-0 h-full w-full object-cover"
                        />
                      ) : (
                        <div className="absolute inset-0 flex items-center justify-center text-[11px] font-mono text-white/60">
                          SEM IMAGEM ({previewDispositivo.toUpperCase()})
                        </div>
                      )}
                      <div className="absolute inset-0 bg-gradient-to-r from-[#121a45]/80 via-[#121a45]/35 to-transparent p-4 flex flex-col justify-end">
                        <p className="text-sm font-bold leading-snug line-clamp-2">
                          {form.titulo || "Título do Banner Promocional"}
                        </p>
                        {form.subtitulo && (
                          <p className="text-[11px] text-white/85 line-clamp-1 mt-0.5">{form.subtitulo}</p>
                        )}
                        <span className="mt-2 inline-flex self-start rounded-full bg-[#E40521] px-3 py-1 text-[10px] font-bold">
                          {form.textoBotao || "Assine já"}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              <div className="flex flex-col-reverse sm:flex-row items-stretch sm:items-center justify-end gap-3 mt-6 pt-5 border-t border-slate-200 dark:border-white/10">
                <Botao type="button" variante="secundario" onClick={() => setModalFormAberto(false)}>
                  Cancelar
                </Botao>
                <Botao type="submit" carregando={salvando}>
                  {editandoId ? "Salvar Alterações" : "Publicar Banner"}
                </Botao>
              </div>
            </form>
        </AdminFormScreen>
      )}

      {/* Modal de Exclusão Padrão */}
      <Modal
        aberto={!!excluindo}
        titulo="Excluir banner promocional"
        descricao={`Tem certeza que deseja excluir o banner "${excluindo?.titulo}"? Esta ação não pode ser desfeita.`}
        aoFechar={() => setExcluindo(null)}
        aoConfirmar={confirmarExclusao}
        textoConfirmar="Excluir"
        perigo
        carregando={excluindoRegistro}
      />
    </AdminLayout>
  );
}
