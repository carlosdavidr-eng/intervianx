"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import AdminLayout from "@/componentes/AdminLayout";
import AdminMobileCard from "@/componentes/admin/AdminMobileCard";
import AdminFormScreen from "@/componentes/admin/AdminFormScreen";
import EditorTinyMCE from "@/componentes/ui/EditorTinyMCE";
import { obterUrlApi, requisicaoApi } from "@/lib/api";
import {
  CATEGORIAS_LABELS,
  MidiaKitItem,
  NoticiaEventoItem,
  PLATAFORMAS_META,
  resolverUrlMidia,
  SocialPostItem,
} from "@/componentes/intervia-voce/tipos";

type AbaAtiva = "noticias" | "social" | "midia-kit";
type CategoriaNoticia = NoticiaEventoItem["categoria"];
type StatusEvento = NoticiaEventoItem["statusEvento"];
type PlataformaSocial = SocialPostItem["plataforma"];
type FormatoSocial = SocialPostItem["formato"];
type TipoMidiaKit = MidiaKitItem["tipo"];

const CATEGORIA_NOTICIA_LABEL: Record<CategoriaNoticia, string> = {
  eventos: CATEGORIAS_LABELS.eventos,
  infraestrutura: CATEGORIAS_LABELS.infraestrutura,
  comunidade: CATEGORIAS_LABELS.comunidade,
  novidades: CATEGORIAS_LABELS.novidades,
  na_midia: CATEGORIAS_LABELS.na_midia,
};

const STATUS_EVENTO_INFO: Record<StatusEvento, { label: string; cor: string } | null> = {
  nenhum: null,
  proximo: { label: "Próximo Evento", cor: "bg-sky-100 text-[#0086CD]" },
  ao_vivo: { label: "● Ao Vivo", cor: "bg-red-100 text-[#E40521]" },
  concluido: { label: "Concluído", cor: "bg-emerald-100 text-emerald-700" },
};

const PLATAFORMA_SOCIAL_INFO: Record<PlataformaSocial, { label: string; corBadge: string }> = {
  instagram: {
    label: PLATAFORMAS_META.instagram.nome,
    corBadge: `${PLATAFORMAS_META.instagram.corBg} ${PLATAFORMAS_META.instagram.corTexto}`,
  },
  youtube: {
    label: PLATAFORMAS_META.youtube.nome,
    corBadge: `${PLATAFORMAS_META.youtube.corBg} ${PLATAFORMAS_META.youtube.corTexto}`,
  },
  facebook: {
    label: PLATAFORMAS_META.facebook.nome,
    corBadge: `${PLATAFORMAS_META.facebook.corBg} ${PLATAFORMAS_META.facebook.corTexto}`,
  },
  x: {
    label: PLATAFORMAS_META.x.nome,
    corBadge: `${PLATAFORMAS_META.x.corBg} ${PLATAFORMAS_META.x.corTexto}`,
  },
  linkedin: {
    label: PLATAFORMAS_META.linkedin.nome,
    corBadge: `${PLATAFORMAS_META.linkedin.corBg} ${PLATAFORMAS_META.linkedin.corTexto}`,
  },
};

const FORMATO_SOCIAL_LABEL: Record<FormatoSocial, string> = {
  post_4_5: "Post 4:5",
  reel_9_16: "Reel 9:16",
  carrossel: "Carrossel",
};

const TIPO_MIDIA_KIT_LABEL: Record<TipoMidiaKit, string> = {
  logo: "Logotipo / Identidade",
  fotos: "Pacote de Fotos",
  release: "Release / Imprensa",
};

function gerarSlugLocal(texto: string): string {
  return texto
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, "")
    .trim()
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .slice(0, 210);
}

function paraDatetimeLocal(iso: string | null | undefined): string {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export default function AdminInterviaVocePage() {
  const [aba, setAba] = useState<AbaAtiva>("noticias");
  const [aviso, setAviso] = useState<{ tipo: "ok" | "erro"; texto: string } | null>(null);
  const [carregando, setCarregando] = useState(true);

  // Dados das 3 abas
  const [noticias, setNoticias] = useState<NoticiaEventoItem[]>([]);
  const [postsSocial, setPostsSocial] = useState<SocialPostItem[]>([]);
  const [midiaKit, setMidiaKit] = useState<MidiaKitItem[]>([]);

  // Filtros Aba 1 (Notícias)
  const [buscaNoticia, setBuscaNoticia] = useState("");
  const [filtroCatNoticia, setFiltroCatNoticia] = useState("todos");
  const [filtroStatusNoticia, setFiltroStatusNoticia] = useState("todos");

  // Filtros Aba 2 (Social)
  const [filtroPlatSocial, setFiltroPlatSocial] = useState("todas");

  // Modal Confirmação de Exclusão
  const [confirmarExclusao, setConfirmarExclusao] = useState<{
    tipo: AbaAtiva;
    id: number;
    rotulo: string;
  } | null>(null);
  const [excluindo, setExcluindo] = useState(false);

  // Upload state
  const [enviandoArquivo, setEnviandoArquivo] = useState(false);
  const [salvando, setSalvando] = useState(false);

  // ===== MODAL NOTÍCIA =====
  const [modalNoticia, setModalNoticia] = useState(false);
  const [editNoticiaId, setEditNoticiaId] = useState<number | null>(null);
  const [nTitulo, setNTitulo] = useState("");
  const [nSlug, setNSlug] = useState("");
  const [nSlugEditado, setNSlugEditado] = useState(false);
  const [nResumo, setNResumo] = useState("");
  const [nConteudo, setNConteudo] = useState("");
  const [nCategoria, setNCategoria] = useState<CategoriaNoticia>("eventos");
  const [nStatusEvento, setNStatusEvento] = useState<StatusEvento>("nenhum");
  const [nDataEvento, setNDataEvento] = useState("");
  const [nLocalEvento, setNLocalEvento] = useState("");
  const [nImagemCapa, setNImagemCapa] = useState("");
  const [nGaleria, setNGaleria] = useState<string[]>([]);
  const [nNovaFotoGaleria, setNNovaFotoGaleria] = useState("");
  const [nVideoPreview, setNVideoPreview] = useState("");
  const [nMidiaKitUrl, setNMidiaKitUrl] = useState("");
  const [nDestaque, setNDestaque] = useState(false);
  const [nStatus, setNStatus] = useState<"rascunho" | "publicado">("publicado");
  const [nPublicadoEm, setNPublicadoEm] = useState("");

  // ===== MODAL SOCIAL =====
  const [modalSocial, setModalSocial] = useState(false);
  const [editSocialId, setEditSocialId] = useState<number | null>(null);
  const [sPlataforma, setSPlataforma] = useState<PlataformaSocial>("instagram");
  const [sFormato, setSFormato] = useState<FormatoSocial>("post_4_5");
  const [sTituloCurto, setSTituloCurto] = useState("");
  const [sLegenda, setSLegenda] = useState("");
  const [sImagemCapa, setSImagemCapa] = useState("");
  const [sGaleria, setSGaleria] = useState<string[]>([]);
  const [sNovaFotoGaleria, setSNovaFotoGaleria] = useState("");
  const [sVideoLoop, setSVideoLoop] = useState("");
  const [sUrlOriginal, setSUrlOriginal] = useState("https://www.instagram.com/intervianet/");
  const [sDestaqueFixado, setSDestaqueFixado] = useState(false);
  const [sOrdem, setSOrdem] = useState(0);
  const [sAtivo, setSAtivo] = useState(true);

  // ===== MODAL MÍDIA KIT =====
  const [modalMidiaKit, setModalMidiaKit] = useState(false);
  const [editMidiaKitId, setEditMidiaKitId] = useState<number | null>(null);
  const [mTitulo, setMTitulo] = useState("");
  const [mDescricao, setMDescricao] = useState("");
  const [mTipo, setMTipo] = useState<TipoMidiaKit>("logo");
  const [mArquivoUrl, setMArquivoUrl] = useState("");
  const [mOrdem, setMOrdem] = useState(0);
  const [mAtivo, setMAtivo] = useState(true);

  const urlApi = obterUrlApi();
  const midia = (caminho: string | null | undefined) => resolverUrlMidia(caminho, urlApi);

  const carregarTudo = useCallback(async () => {
    setCarregando(true);
    try {
      const [resN, resS, resM] = await Promise.all([
        requisicaoApi<NoticiaEventoItem[]>("/admin/noticias"),
        requisicaoApi<SocialPostItem[] | { itens: SocialPostItem[]; fixadosAtuais?: number; limiteFixados?: number }>("/admin/social"),
        requisicaoApi<MidiaKitItem[]>("/admin/midia-kit"),
      ]);
      if (resN?.sucesso && Array.isArray(resN.dados)) {
        setNoticias(resN.dados);
      }
      if (resS?.sucesso && resS.dados) {
        const listaSocial = Array.isArray(resS.dados)
          ? resS.dados
          : Array.isArray(resS.dados.itens)
            ? resS.dados.itens
            : [];
        setPostsSocial(listaSocial);
      }
      if (resM?.sucesso && Array.isArray(resM.dados)) {
        setMidiaKit(resM.dados);
      }
    } catch (err) {
      setAviso({
        tipo: "erro",
        texto: err instanceof Error ? err.message : "Erro ao carregar dados do Hub Intervia e Você.",
      });
    } finally {
      setCarregando(false);
    }
  }, []);

  useEffect(() => {
    carregarTudo();
  }, [carregarTudo]);

  async function fazerUpload(
    arquivo: File,
    pasta: "noticias" | "social" | "midia-kit"
  ): Promise<string | null> {
    setEnviandoArquivo(true);
    setAviso(null);
    try {
      const token =
        typeof window !== "undefined"
          ? localStorage.getItem("token") || localStorage.getItem("token_admin")
          : null;
      const fd = new FormData();
      fd.append("arquivo", arquivo);
      const res = await fetch(`${obterUrlApi()}/admin/upload?pasta=${pasta}`, {
        method: "POST",
        headers: token ? { Authorization: `Bearer ${token}` } : undefined,
        credentials: "include",
        body: fd,
      });
      const json = await res.json();
      if (!res.ok || !json?.sucesso) {
        throw new Error(json?.erro?.mensagem || "Falha no upload do arquivo.");
      }
      return json.dados.caminho as string;
    } catch (err) {
      setAviso({ tipo: "erro", texto: err instanceof Error ? err.message : "Erro no upload." });
      return null;
    } finally {
      setEnviandoArquivo(false);
    }
  }

  // ===== LISTAS FILTRADAS =====
  const noticiasFiltradas = useMemo(() => {
    return noticias.filter((n) => {
      if (filtroCatNoticia !== "todos" && n.categoria !== filtroCatNoticia) return false;
      if (filtroStatusNoticia !== "todos" && n.status !== filtroStatusNoticia) return false;
      if (buscaNoticia.trim()) {
        const q = buscaNoticia.toLowerCase();
        return (
          n.titulo.toLowerCase().includes(q) ||
          n.resumo.toLowerCase().includes(q) ||
          n.slug.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [noticias, filtroCatNoticia, filtroStatusNoticia, buscaNoticia]);

  const socialFiltrado = useMemo(() => {
    if (filtroPlatSocial === "todas") return postsSocial;
    return postsSocial.filter((p) => p.plataforma === filtroPlatSocial);
  }, [postsSocial, filtroPlatSocial]);

  const totalFixados = useMemo(
    () => postsSocial.filter((p) => p.destaqueFixado).length,
    [postsSocial]
  );

  // ===== HANDLERS NOTÍCIAS =====
  function abrirNovaNoticia() {
    setEditNoticiaId(null);
    setNTitulo("");
    setNSlug("");
    setNSlugEditado(false);
    setNResumo("");
    setNConteudo("");
    setNCategoria("eventos");
    setNStatusEvento("nenhum");
    setNDataEvento("");
    setNLocalEvento("");
    setNImagemCapa("");
    setNGaleria([]);
    setNNovaFotoGaleria("");
    setNVideoPreview("");
    setNMidiaKitUrl("");
    setNDestaque(false);
    setNStatus("publicado");
    setNPublicadoEm(paraDatetimeLocal(new Date().toISOString()));
    setModalNoticia(true);
  }

  function abrirEditarNoticia(item: NoticiaEventoItem) {
    setEditNoticiaId(item.id);
    setNTitulo(item.titulo);
    setNSlug(item.slug);
    setNSlugEditado(true);
    setNResumo(item.resumo);
    setNConteudo(item.conteudo);
    setNCategoria(item.categoria);
    setNStatusEvento(item.statusEvento);
    setNDataEvento(paraDatetimeLocal(item.dataEvento));
    setNLocalEvento(item.localEvento || "");
    setNImagemCapa(item.imagemCapa);
    setNGaleria(item.galeria || []);
    setNNovaFotoGaleria("");
    setNVideoPreview(item.videoPreviewUrl || "");
    setNMidiaKitUrl(item.midiaKitUrl || "");
    setNDestaque(item.destaque);
    setNStatus(item.status);
    setNPublicadoEm(paraDatetimeLocal(item.publicadoEm));
    setModalNoticia(true);
  }

  async function salvarNoticia(e: React.FormEvent) {
    e.preventDefault();
    setSalvando(true);
    setAviso(null);
    try {
      const payload = {
        titulo: nTitulo.trim(),
        slug: (nSlug.trim() || gerarSlugLocal(nTitulo)).trim(),
        resumo: nResumo.trim(),
        conteudo: nConteudo.trim(),
        categoria: nCategoria,
        statusEvento: nStatusEvento,
        dataEvento: nDataEvento ? new Date(nDataEvento).toISOString() : null,
        localEvento: nLocalEvento.trim() || null,
        imagemCapa: nImagemCapa.trim(),
        galeria: nGaleria,
        videoPreviewUrl: nVideoPreview.trim() || null,
        midiaKitUrl: nMidiaKitUrl.trim() || null,
        destaque: nDestaque,
        status: nStatus,
        publicadoEm: nPublicadoEm ? new Date(nPublicadoEm).toISOString() : new Date().toISOString(),
      };

      const res = editNoticiaId
        ? await requisicaoApi(`/admin/noticias/${editNoticiaId}`, {
            method: "PUT",
            body: JSON.stringify(payload),
          })
        : await requisicaoApi("/admin/noticias", {
            method: "POST",
            body: JSON.stringify(payload),
          });
      if (!res.sucesso) {
        throw new Error(res.erro?.mensagem || "Erro ao salvar notícia/evento.");
      }
      setAviso({
        tipo: "ok",
        texto: editNoticiaId
          ? "Notícia/Evento atualizado com sucesso!"
          : "Notícia/Evento publicado com sucesso!",
      });
      setModalNoticia(false);
      await carregarTudo();
    } catch (err) {
      setAviso({ tipo: "erro", texto: err instanceof Error ? err.message : "Erro ao salvar notícia." });
    } finally {
      setSalvando(false);
    }
  }

  // ===== HANDLERS SOCIAL =====
  function abrirNovoSocial() {
    setEditSocialId(null);
    setSPlataforma("instagram");
    setSFormato("post_4_5");
    setSTituloCurto("");
    setSLegenda("");
    setSImagemCapa("");
    setSGaleria([]);
    setSNovaFotoGaleria("");
    setSVideoLoop("");
    setSUrlOriginal("https://www.instagram.com/intervianet/");
    setSDestaqueFixado(false);
    setSOrdem(postsSocial.length + 1);
    setSAtivo(true);
    setModalSocial(true);
  }

  function abrirEditarSocial(item: SocialPostItem) {
    setEditSocialId(item.id);
    setSPlataforma(item.plataforma);
    setSFormato(item.formato);
    setSTituloCurto(item.tituloCurto);
    setSLegenda(item.legenda || "");
    setSImagemCapa(item.imagemCapa);
    setSGaleria(item.galeria || []);
    setSNovaFotoGaleria("");
    setSVideoLoop(item.videoLoopUrl || "");
    setSUrlOriginal(item.urlOriginal);
    setSDestaqueFixado(item.destaqueFixado);
    setSOrdem(item.ordem);
    setSAtivo(item.ativo);
    setModalSocial(true);
  }

  async function salvarSocial(e: React.FormEvent) {
    e.preventDefault();
    setSalvando(true);
    setAviso(null);
    try {
      const payload = {
        plataforma: sPlataforma,
        formato: sFormato,
        tituloCurto: sTituloCurto.trim(),
        legenda: sLegenda.trim() || null,
        imagemCapa: sImagemCapa.trim(),
        galeria: sGaleria,
        videoLoopUrl: sVideoLoop.trim() || null,
        urlOriginal: sUrlOriginal.trim(),
        destaqueFixado: sDestaqueFixado,
        ordem: Number(sOrdem) || 0,
        ativo: sAtivo,
      };
      const res = editSocialId
        ? await requisicaoApi(`/admin/social/${editSocialId}`, {
            method: "PUT",
            body: JSON.stringify(payload),
          })
        : await requisicaoApi("/admin/social", {
            method: "POST",
            body: JSON.stringify(payload),
          });
      if (!res.sucesso) {
        throw new Error(res.erro?.mensagem || "Erro ao salvar postagem social.");
      }
      setAviso({
        tipo: "ok",
        texto: editSocialId
          ? "Postagem do Mural Vivo atualizada!"
          : "Postagem adicionada ao Carrossel Social!",
      });
      setModalSocial(false);
      await carregarTudo();
    } catch (err) {
      setAviso({ tipo: "erro", texto: err instanceof Error ? err.message : "Erro ao salvar postagem social." });
    } finally {
      setSalvando(false);
    }
  }

  async function alternarAtivoSocial(item: SocialPostItem) {
    try {
      await requisicaoApi(`/admin/social/${item.id}`, {
        method: "PUT",
        body: JSON.stringify({
          plataforma: item.plataforma,
          formato: item.formato,
          tituloCurto: item.tituloCurto,
          legenda: item.legenda,
          imagemCapa: item.imagemCapa,
          galeria: item.galeria,
          videoLoopUrl: item.videoLoopUrl,
          urlOriginal: item.urlOriginal,
          destaqueFixado: item.destaqueFixado,
          ordem: item.ordem,
          ativo: !item.ativo,
        }),
      });
      setAviso({ tipo: "ok", texto: `Postagem ${!item.ativo ? "ativada" : "ocultada"} com sucesso.` });
      await carregarTudo();
    } catch (err) {
      setAviso({ tipo: "erro", texto: err instanceof Error ? err.message : "Erro ao alterar status." });
    }
  }

  // ===== HANDLERS MÍDIA KIT =====
  function abrirNovoMidiaKit() {
    setEditMidiaKitId(null);
    setMTitulo("");
    setMDescricao("");
    setMTipo("logo");
    setMArquivoUrl("");
    setMOrdem(midiaKit.length + 1);
    setMAtivo(true);
    setModalMidiaKit(true);
  }

  function abrirEditarMidiaKit(item: MidiaKitItem) {
    setEditMidiaKitId(item.id);
    setMTitulo(item.titulo);
    setMDescricao(item.descricao || "");
    setMTipo(item.tipo);
    setMArquivoUrl(item.arquivoUrl);
    setMOrdem(item.ordem);
    setMAtivo(item.ativo);
    setModalMidiaKit(true);
  }

  async function salvarMidiaKit(e: React.FormEvent) {
    e.preventDefault();
    setSalvando(true);
    setAviso(null);
    try {
      const payload = {
        titulo: mTitulo.trim(),
        descricao: mDescricao.trim() || null,
        tipo: mTipo,
        arquivoUrl: mArquivoUrl.trim(),
        ordem: Number(mOrdem) || 0,
        ativo: mAtivo,
      };
      if (editMidiaKitId) {
        await requisicaoApi(`/admin/midia-kit/${editMidiaKitId}`, {
          method: "PUT",
          body: JSON.stringify(payload),
        });
        setAviso({ tipo: "ok", texto: "Arquivo do Mídia Kit atualizado!" });
      } else {
        await requisicaoApi("/admin/midia-kit", {
          method: "POST",
          body: JSON.stringify(payload),
        });
        setAviso({ tipo: "ok", texto: "Arquivo adicionado à Central de Imprensa!" });
      }
      setModalMidiaKit(false);
      await carregarTudo();
    } catch (err) {
      setAviso({ tipo: "erro", texto: err instanceof Error ? err.message : "Erro ao salvar mídia kit." });
    } finally {
      setSalvando(false);
    }
  }

  // ===== EXCLUSÃO UNIFICADA =====
  async function executarExclusao() {
    if (!confirmarExclusao) return;
    setExcluindo(true);
    setAviso(null);
    try {
      const rota =
        confirmarExclusao.tipo === "noticias"
          ? `/admin/noticias/${confirmarExclusao.id}`
          : confirmarExclusao.tipo === "social"
            ? `/admin/social/${confirmarExclusao.id}`
            : `/admin/midia-kit/${confirmarExclusao.id}`;
      await requisicaoApi(rota, { method: "DELETE" });
      setAviso({ tipo: "ok", texto: `"${confirmarExclusao.rotulo}" removido com sucesso.` });
      setConfirmarExclusao(null);
      await carregarTudo();
    } catch (err) {
      setAviso({ tipo: "erro", texto: err instanceof Error ? err.message : "Erro ao excluir item." });
    } finally {
      setExcluindo(false);
    }
  }

  const infoPlatPreview = PLATAFORMA_SOCIAL_INFO[sPlataforma];

  const algumFormularioAberto = modalNoticia || modalSocial || modalMidiaKit;

  return (
    <AdminLayout>
      {!algumFormularioAberto && (
      <>
      <div className="mb-6">
        <h1 className="text-base xl:text-lg font-bold text-[#283583] dark:text-white">
          Intervia e Você — Hub Editorial &amp; Social
        </h1>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
          Gerencie Notícias &amp; Eventos, Carrossel Social (Mural Vivo) e Central de Imprensa (Mídia Kit) sem depender de APIs externas.
        </p>
      </div>
      {/* Topo com KPIs rápidos e acesso público */}
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setAba("noticias")}
            className={`rounded-xl px-4 py-2.5 text-sm font-bold transition-all ${
              aba === "noticias"
                ? "bg-[#283583] text-white shadow-sm"
                : "border border-slate-200 bg-white text-slate-600 hover:border-[#283583]"
            }`}
          >
            Notícias & Eventos ({noticias.length})
          </button>
          <button
            type="button"
            onClick={() => setAba("social")}
            className={`rounded-xl px-4 py-2.5 text-sm font-bold transition-all ${
              aba === "social"
                ? "bg-[#283583] text-white shadow-sm"
                : "border border-slate-200 bg-white text-slate-600 hover:border-[#283583]"
            }`}
          >
            Carrossel Social / Mural Vivo ({postsSocial.length})
          </button>
          <button
            type="button"
            onClick={() => setAba("midia-kit")}
            className={`rounded-xl px-4 py-2.5 text-sm font-bold transition-all ${
              aba === "midia-kit"
                ? "bg-[#283583] text-white shadow-sm"
                : "border border-slate-200 bg-white text-slate-600 hover:border-[#283583]"
            }`}
          >
            Central de Imprensa / Mídia Kit ({midiaKit.length})
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <a
            href="/intervia-e-voce"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-bold text-[#283583] hover:bg-slate-50"
          >
            Ver Hub no Site ↗
          </a>
          {aba === "noticias" && (
            <button
              type="button"
              onClick={abrirNovaNoticia}
              className="rounded-xl bg-[#E40521] px-4 py-2.5 text-sm font-bold text-white shadow-sm hover:bg-[#c5041c]"
            >
              + Nova Notícia / Evento
            </button>
          )}
          {aba === "social" && (
            <button
              type="button"
              onClick={abrirNovoSocial}
              className="rounded-xl bg-[#E40521] px-4 py-2.5 text-sm font-bold text-white shadow-sm hover:bg-[#c5041c]"
            >
              + Nova Postagem Social
            </button>
          )}
          {aba === "midia-kit" && (
            <button
              type="button"
              onClick={abrirNovoMidiaKit}
              className="rounded-xl bg-[#E40521] px-4 py-2.5 text-sm font-bold text-white shadow-sm hover:bg-[#c5041c]"
            >
              + Novo Arquivo Mídia Kit
            </button>
          )}
        </div>
      </div>

      {/* Feedback Toast */}
      {aviso && (
        <div
          className={`mb-5 flex items-center justify-between rounded-2xl border px-4 py-3 text-sm font-semibold ${
            aviso.tipo === "ok"
              ? "border-emerald-200 bg-emerald-50 text-emerald-800"
              : "border-red-200 bg-red-50 text-red-800"
          }`}
        >
          <span>{aviso.texto}</span>
          <button type="button" onClick={() => setAviso(null)} className="ml-4 text-xs underline">
            Fechar
          </button>
        </div>
      )}

      {/* ==================== ABA 1: NOTÍCIAS & EVENTOS ==================== */}
      {aba === "noticias" && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-slate-200 bg-white p-4">
            <input
              type="search"
              value={buscaNoticia}
              onChange={(e) => setBuscaNoticia(e.target.value)}
              placeholder="Buscar por título, slug ou resumo..."
              className="min-w-[220px] flex-1 rounded-xl border border-slate-300 px-3.5 py-2 text-sm text-slate-800 outline-none focus:border-[#0086CD]"
            />
            <select
              value={filtroCatNoticia}
              onChange={(e) => setFiltroCatNoticia(e.target.value)}
              className="rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-700"
            >
              <option value="todos">Todas as categorias</option>
              {(Object.keys(CATEGORIA_NOTICIA_LABEL) as CategoriaNoticia[]).map((cat) => (
                <option key={cat} value={cat}>
                  {CATEGORIA_NOTICIA_LABEL[cat]}
                </option>
              ))}
            </select>
            <select
              value={filtroStatusNoticia}
              onChange={(e) => setFiltroStatusNoticia(e.target.value)}
              className="rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-700"
            >
              <option value="todos">Todos os status</option>
              <option value="publicado">Publicado</option>
              <option value="rascunho">Rascunho</option>
            </select>
          </div>

          {/* Mobile UI/UX Pro Max — Notícias & Eventos (< 768px) */}
          <div className="md:hidden space-y-3.5">
            {carregando ? (
              <div className="rounded-[20px] border border-slate-200 bg-white p-8 text-center text-sm text-slate-400">
                Carregando notícias e eventos...
              </div>
            ) : noticiasFiltradas.length === 0 ? (
              <div className="rounded-[20px] border border-slate-200 bg-white p-8 text-center text-sm text-slate-400">
                Nenhuma publicação encontrada.
              </div>
            ) : (
              noticiasFiltradas.map((n) => {
                const ev = STATUS_EVENTO_INFO[n.statusEvento];
                return (
                  <AdminMobileCard
                    key={n.id}
                    media={
                      <img
                        src={midia(n.imagemCapa)}
                        alt={n.titulo}
                        className="h-14 w-16 rounded-2xl border border-slate-200 object-cover shadow-sm"
                      />
                    }
                    titulo={n.titulo}
                    subtitulo={`/${n.slug}`}
                    status={
                      <span
                        className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-bold ${
                          n.status === "publicado"
                            ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                            : "bg-amber-50 text-amber-700 border border-amber-200"
                        }`}
                      >
                        {n.status === "publicado" ? "Publicado" : "Rascunho"}
                      </span>
                    }
                    metricas={[
                      {
                        label: "Categoria",
                        value: CATEGORIA_NOTICIA_LABEL[n.categoria],
                        destaque: "navy",
                      },
                      {
                        label: "Publicação",
                        value: new Date(n.publicadoEm).toLocaleDateString("pt-BR"),
                        subValue: ev ? ev.label : "Artigo editorial",
                      },
                    ]}
                    badges={
                      n.destaque || ev ? (
                        <>
                          {n.destaque && (
                            <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-[11px] font-bold text-amber-800">
                              ★ Destaque
                            </span>
                          )}
                          {ev && (
                            <span className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${ev.cor}`}>
                              {ev.label}
                            </span>
                          )}
                        </>
                      ) : undefined
                    }
                    acoes={
                      <>
                        <a
                          href={`/intervia-e-voce/${n.slug}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="min-h-[40px] px-3 rounded-xl border border-slate-200 bg-white text-xs font-bold text-[#0086CD] inline-flex items-center justify-center"
                        >
                          Ver ↗
                        </a>
                        <button
                          type="button"
                          onClick={() => abrirEditarNoticia(n)}
                          className="flex-1 min-h-[40px] rounded-xl bg-[#283583] text-white text-xs font-bold"
                        >
                          Editar
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setConfirmarExclusao({ tipo: "noticias", id: n.id, rotulo: n.titulo })
                          }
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

          <div className="hidden md:block overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-sm">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50 text-xs font-bold uppercase text-slate-500">
                <tr>
                  <th className="px-4 py-3">Capa / Título</th>
                  <th className="px-4 py-3">Categoria / Evento</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Publicação</th>
                  <th className="px-4 py-3 text-right">Ações</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {carregando ? (
                  <tr>
                    <td colSpan={5} className="px-4 py-8 text-center text-slate-400">
                      Carregando notícias e eventos...
                    </td>
                  </tr>
                ) : noticiasFiltradas.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="px-4 py-8 text-center text-slate-400">
                      Nenhuma publicação encontrada.
                    </td>
                  </tr>
                ) : (
                  noticiasFiltradas.map((n) => {
                    const ev = STATUS_EVENTO_INFO[n.statusEvento];
                    return (
                      <tr key={n.id} className="hover:bg-slate-50/70">
                        <td className="px-4 py-3 max-w-[300px] xl:max-w-[380px]">
                          <div className="flex items-center gap-3 min-w-0">
                            <img
                              src={midia(n.imagemCapa)}
                              alt={n.titulo}
                              className="h-12 w-16 shrink-0 rounded-lg border border-slate-200 object-cover"
                            />
                            <div className="min-w-0 flex-1">
                              <div className="flex items-center gap-1.5 min-w-0">
                                {n.destaque && (
                                  <span className="shrink-0 rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-bold text-amber-800">
                                    ★ DESTAQUE
                                  </span>
                                )}
                                <p className="truncate font-bold text-[#283583]">{n.titulo}</p>
                              </div>
                              <p className="truncate text-xs text-slate-500">/{n.slug}</p>
                            </div>
                          </div>
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-semibold text-slate-700">
                              {CATEGORIA_NOTICIA_LABEL[n.categoria]}
                            </span>
                            {ev && (
                              <span
                                className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${ev.cor}`}
                              >
                                {ev.label}
                              </span>
                            )}
                          </div>
                        </td>
                        <td className="px-4 py-3">
                          <span
                            className={`rounded-full px-2.5 py-1 text-xs font-bold ${
                              n.status === "publicado"
                                ? "bg-emerald-100 text-emerald-700"
                                : "bg-amber-100 text-amber-700"
                            }`}
                          >
                            {n.status === "publicado" ? "Publicado" : "Rascunho"}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-xs text-slate-500">
                          {new Date(n.publicadoEm).toLocaleDateString("pt-BR")}
                        </td>
                        <td className="px-4 py-3 text-right whitespace-nowrap">
                          <div className="inline-flex items-center gap-1.5">
                            <a
                              href={`/intervia-e-voce/${n.slug}`}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-bold text-[#0086CD] hover:bg-sky-50"
                            >
                              Ver ↗
                            </a>
                            <button
                              type="button"
                              onClick={() => abrirEditarNoticia(n)}
                              className="rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-bold text-[#283583] hover:bg-slate-100"
                            >
                              Editar
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                setConfirmarExclusao({ tipo: "noticias", id: n.id, rotulo: n.titulo })
                              }
                              className="rounded-lg border border-red-200 px-2.5 py-1 text-xs font-bold text-[#E40521] hover:bg-red-50"
                            >
                              Excluir
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ==================== ABA 2: CARROSSEL SOCIAL ==================== */}
      {aba === "social" && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-bold uppercase text-slate-500">Filtrar Rede:</span>
              {["todas", "instagram", "youtube", "facebook", "x", "linkedin"].map((plat) => (
                <button
                  key={plat}
                  type="button"
                  onClick={() => setFiltroPlatSocial(plat)}
                  className={`rounded-full px-3 py-1 text-xs font-bold transition-colors ${
                    filtroPlatSocial === plat
                      ? "bg-[#283583] text-white"
                      : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                  }`}
                >
                  {plat === "todas"
                    ? "Todas"
                    : PLATAFORMA_SOCIAL_INFO[plat as PlataformaSocial].label}
                </button>
              ))}
            </div>
            <div
              className={`rounded-full px-3.5 py-1 text-xs font-bold ${
                totalFixados >= 3
                  ? "bg-amber-100 text-amber-800"
                  : "bg-sky-50 text-[#283583]"
              }`}
            >
              📌 Fixados no topo: {totalFixados} / 3
            </div>
          </div>

          {/* Mobile UI/UX Pro Max — Carrossel Social (< 768px) */}
          <div className="md:hidden space-y-3.5">
            {carregando ? (
              <div className="rounded-[20px] border border-slate-200 bg-white p-8 text-center text-sm text-slate-400">
                Carregando carrossel social...
              </div>
            ) : socialFiltrado.length === 0 ? (
              <div className="rounded-[20px] border border-slate-200 bg-white p-8 text-center text-sm text-slate-400">
                Nenhuma postagem encontrada.
              </div>
            ) : (
              socialFiltrado.map((p) => {
                const plat = PLATAFORMA_SOCIAL_INFO[p.plataforma];
                return (
                  <AdminMobileCard
                    key={p.id}
                    media={
                      <img
                        src={midia(p.imagemCapa)}
                        alt={p.tituloCurto}
                        className="h-16 w-12 rounded-2xl border border-slate-200 object-cover shadow-sm"
                      />
                    }
                    titulo={p.tituloCurto}
                    codigo={`#${p.ordem}`}
                    subtitulo={p.urlOriginal}
                    status={
                      <button
                        type="button"
                        onClick={() => alternarAtivoSocial(p)}
                        className={`rounded-full px-2.5 py-1 text-[11px] font-bold ${
                          p.ativo
                            ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                            : "bg-slate-100 text-slate-500 border border-slate-200"
                        }`}
                      >
                        {p.ativo ? "Ativo" : "Oculto"}
                      </button>
                    }
                    metricas={[
                      { label: "Rede", value: plat.label, destaque: "navy" },
                      {
                        label: "Formato",
                        value: FORMATO_SOCIAL_LABEL[p.formato],
                        subValue: p.destaqueFixado ? "📌 Fixado no topo" : "Fluxo normal",
                      },
                    ]}
                    acoes={
                      <>
                        <a
                          href={p.urlOriginal}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="min-h-[40px] px-3 rounded-xl border border-slate-200 bg-white text-xs font-bold text-[#0086CD] inline-flex items-center justify-center"
                        >
                          Link ↗
                        </a>
                        <button
                          type="button"
                          onClick={() => abrirEditarSocial(p)}
                          className="flex-1 min-h-[40px] rounded-xl bg-[#283583] text-white text-xs font-bold"
                        >
                          Editar
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setConfirmarExclusao({ tipo: "social", id: p.id, rotulo: p.tituloCurto })
                          }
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

          <div className="hidden md:block overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-sm">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50 text-xs font-bold uppercase text-slate-500">
                <tr>
                  <th className="px-4 py-3">Card 4:5 / Título</th>
                  <th className="px-4 py-3">Plataforma & Formato</th>
                  <th className="px-4 py-3">Ordem / Fixado</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Ações</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {carregando ? (
                  <tr>
                    <td colSpan={5} className="px-4 py-8 text-center text-slate-400">
                      Carregando carrossel social...
                    </td>
                  </tr>
                ) : socialFiltrado.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="px-4 py-8 text-center text-slate-400">
                      Nenhuma postagem encontrada.
                    </td>
                  </tr>
                ) : (
                  socialFiltrado.map((p) => {
                    const plat = PLATAFORMA_SOCIAL_INFO[p.plataforma];
                    return (
                      <tr key={p.id} className="hover:bg-slate-50/70">
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-3">
                            <img
                              src={midia(p.imagemCapa)}
                              alt={p.tituloCurto}
                              className="h-14 w-11 shrink-0 rounded-lg border border-slate-200 object-cover"
                            />
                            <div className="min-w-0 max-w-md">
                              <p className="truncate font-bold text-[#283583]">{p.tituloCurto}</p>
                              <a
                                href={p.urlOriginal}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="truncate text-xs text-[#0086CD] hover:underline"
                              >
                                {p.urlOriginal}
                              </a>
                            </div>
                          </div>
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span
                              className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${plat.corBadge}`}
                            >
                              {plat.label}
                            </span>
                            <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-slate-600">
                              {FORMATO_SOCIAL_LABEL[p.formato]}
                            </span>
                          </div>
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-2 text-xs font-bold text-slate-700">
                            <span>#{p.ordem}</span>
                            {p.destaqueFixado && (
                              <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[11px] text-amber-800">
                                📌 Fixado
                              </span>
                            )}
                          </div>
                        </td>
                        <td className="px-4 py-3">
                          <button
                            type="button"
                            onClick={() => alternarAtivoSocial(p)}
                            className={`rounded-full px-2.5 py-1 text-xs font-bold ${
                              p.ativo
                                ? "bg-emerald-100 text-emerald-700"
                                : "bg-slate-200 text-slate-600"
                            }`}
                          >
                            {p.ativo ? "Ativo" : "Oculto"}
                          </button>
                        </td>
                        <td className="px-4 py-3 text-right whitespace-nowrap">
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => abrirEditarSocial(p)}
                              className="rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-bold text-[#283583] hover:bg-slate-100"
                            >
                              Editar
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                setConfirmarExclusao({
                                  tipo: "social",
                                  id: p.id,
                                  rotulo: p.tituloCurto,
                                })
                              }
                              className="rounded-lg border border-red-200 px-2.5 py-1 text-xs font-bold text-[#E40521] hover:bg-red-50"
                            >
                              Excluir
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ==================== ABA 3: MÍDIA KIT ==================== */}
      {aba === "midia-kit" && (
        <>
          <div className="md:hidden space-y-3.5">
            {carregando ? (
              <div className="rounded-[20px] border border-slate-200 bg-white p-8 text-center text-sm text-slate-400">
                Carregando arquivos da Central de Imprensa...
              </div>
            ) : midiaKit.length === 0 ? (
              <div className="rounded-[20px] border border-slate-200 bg-white p-8 text-center text-sm text-slate-400">
                Nenhum arquivo cadastrado.
              </div>
            ) : (
              midiaKit.map((m) => (
                <AdminMobileCard
                  key={m.id}
                  titulo={m.titulo}
                  codigo={`#${m.ordem}`}
                  subtitulo={m.descricao || "Arquivo oficial Intervia"}
                  status={
                    <span
                      className={`rounded-full px-2.5 py-1 text-[11px] font-bold ${
                        m.ativo
                          ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                          : "bg-slate-100 text-slate-500 border border-slate-200"
                      }`}
                    >
                      {m.ativo ? "Ativo" : "Inativo"}
                    </span>
                  }
                  metricas={[
                    { label: "Tipo", value: TIPO_MIDIA_KIT_LABEL[m.tipo], destaque: "sky" },
                    { label: "Ordem", value: `#${m.ordem}`, destaque: "navy" },
                  ]}
                  acoes={
                    <>
                      <a
                        href={midia(m.arquivoUrl)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="min-h-[40px] px-3 rounded-xl border border-slate-200 bg-white text-xs font-bold text-[#0086CD] inline-flex items-center justify-center"
                      >
                        Baixar ↗
                      </a>
                      <button
                        type="button"
                        onClick={() => abrirEditarMidiaKit(m)}
                        className="flex-1 min-h-[40px] rounded-xl bg-[#283583] text-white text-xs font-bold"
                      >
                        Editar
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setConfirmarExclusao({ tipo: "midia-kit", id: m.id, rotulo: m.titulo })
                        }
                        className="min-h-[40px] px-3.5 rounded-xl bg-rose-50 text-[#E40521] border border-rose-200 text-xs font-bold"
                      >
                        Excluir
                      </button>
                    </>
                  }
                />
              ))
            )}
          </div>

          <div className="hidden md:block overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-sm">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50 text-xs font-bold uppercase text-slate-500">
                <tr>
                  <th className="px-4 py-3">Título & Descrição</th>
                <th className="px-4 py-3">Tipo</th>
                <th className="px-4 py-3">Ordem</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Ações</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {carregando ? (
                <tr>
                  <td colSpan={5} className="px-4 py-8 text-center text-slate-400">
                    Carregando arquivos da Central de Imprensa...
                  </td>
                </tr>
              ) : midiaKit.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-4 py-8 text-center text-slate-400">
                    Nenhum arquivo cadastrado.
                  </td>
                </tr>
              ) : (
                midiaKit.map((m) => (
                  <tr key={m.id} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3">
                      <p className="font-bold text-[#283583]">{m.titulo}</p>
                      {m.descricao && <p className="text-xs text-slate-500">{m.descricao}</p>}
                    </td>
                    <td className="px-4 py-3">
                      <span className="rounded-full bg-sky-50 px-2.5 py-0.5 text-xs font-bold text-[#0086CD]">
                        {TIPO_MIDIA_KIT_LABEL[m.tipo]}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-xs font-bold text-slate-600">#{m.ordem}</td>
                    <td className="px-4 py-3">
                      <span
                        className={`rounded-full px-2.5 py-1 text-xs font-bold ${
                          m.ativo ? "bg-emerald-100 text-emerald-700" : "bg-slate-200 text-slate-600"
                        }`}
                      >
                        {m.ativo ? "Ativo" : "Inativo"}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="inline-flex items-center gap-2">
                        <a
                          href={midia(m.arquivoUrl)}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-bold text-[#0086CD] hover:bg-sky-50"
                        >
                          Baixar ↗
                        </a>
                        <button
                          type="button"
                          onClick={() => abrirEditarMidiaKit(m)}
                          className="rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-bold text-[#283583] hover:bg-slate-100"
                        >
                          Editar
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setConfirmarExclusao({ tipo: "midia-kit", id: m.id, rotulo: m.titulo })
                          }
                          className="rounded-lg border border-red-200 px-2.5 py-1 text-xs font-bold text-[#E40521] hover:bg-red-50"
                        >
                          Excluir
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
        </>
      )}
      </>
      )}

      {/* ==================== TELA CHEIA NOTÍCIA / EVENTO ==================== */}
      {modalNoticia && (
        <AdminFormScreen
          titulo={editNoticiaId ? "Editar Notícia / Evento" : "Nova Notícia / Evento"}
          badge={editNoticiaId ? `ID #${editNoticiaId}` : "Nova Publicação"}
          subtitulo={
            nSlug ? (
              <>
                Slug oficial: <code className="text-[#0086CD] font-semibold">/intervia-e-voce/{nSlug}</code>
              </>
            ) : (
              "Configure título, resumo, conteúdo editorial (TinyMCE), capa, galeria e status de evento."
            )
          }
          aoVoltar={() => setModalNoticia(false)}
          larguraMax="max-w-5xl"
        >
            <form onSubmit={salvarNoticia} className="space-y-5">
              <div className="grid gap-4 md:grid-cols-2">
                <div className="md:col-span-2">
                  <label className="mb-1 block text-xs font-bold uppercase text-slate-600">
                    Título *
                  </label>
                  <input
                    required
                    value={nTitulo}
                    onChange={(e) => {
                      setNTitulo(e.target.value);
                      if (!nSlugEditado) setNSlug(gerarSlugLocal(e.target.value));
                    }}
                    className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm outline-none focus:border-[#0086CD]"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-xs font-bold uppercase text-slate-600">
                    Slug (URL) *
                  </label>
                  <input
                    required
                    value={nSlug}
                    onChange={(e) => {
                      setNSlugEditado(true);
                      setNSlug(e.target.value);
                    }}
                    className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm outline-none focus:border-[#0086CD]"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-xs font-bold uppercase text-slate-600">
                    Categoria *
                  </label>
                  <select
                    value={nCategoria}
                    onChange={(e) => setNCategoria(e.target.value as CategoriaNoticia)}
                    className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm"
                  >
                    {(Object.keys(CATEGORIA_NOTICIA_LABEL) as CategoriaNoticia[]).map((cat) => (
                      <option key={cat} value={cat}>
                        {CATEGORIA_NOTICIA_LABEL[cat]}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="mb-1 block text-xs font-bold uppercase text-slate-600">
                    Selo de Evento
                  </label>
                  <select
                    value={nStatusEvento}
                    onChange={(e) => setNStatusEvento(e.target.value as StatusEvento)}
                    className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm"
                  >
                    <option value="nenhum">Nenhum (Notícia comum)</option>
                    <option value="proximo">Próximo Evento</option>
                    <option value="ao_vivo">Evento Ao Vivo</option>
                    <option value="concluido">Evento Concluído</option>
                  </select>
                </div>

                <div>
                  <label className="mb-1 block text-xs font-bold uppercase text-slate-600">
                    Status de Publicação
                  </label>
                  <select
                    value={nStatus}
                    onChange={(e) => setNStatus(e.target.value as "rascunho" | "publicado")}
                    className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm"
                  >
                    <option value="publicado">Publicado</option>
                    <option value="rascunho">Rascunho</option>
                  </select>
                </div>

                <div>
                  <label className="mb-1 block text-xs font-bold uppercase text-slate-600">
                    Data do Evento (opcional)
                  </label>
                  <input
                    type="datetime-local"
                    value={nDataEvento}
                    onChange={(e) => setNDataEvento(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-xs font-bold uppercase text-slate-600">
                    Local do Evento (opcional)
                  </label>
                  <input
                    value={nLocalEvento}
                    onChange={(e) => setNLocalEvento(e.target.value)}
                    placeholder="Ex.: Barra do Garças - MT"
                    className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-bold uppercase text-slate-600">
                  Resumo (até 400 caracteres) *
                </label>
                <textarea
                  required
                  rows={2}
                  maxLength={400}
                  value={nResumo}
                  onChange={(e) => setNResumo(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm outline-none focus:border-[#0086CD]"
                />
              </div>

              <div>
                <EditorTinyMCE
                  rotulo="Conteúdo Completo"
                  valor={nConteudo}
                  onChange={setNConteudo}
                  altura={360}
                  obrigatorio
                  placeholder="Escreva a matéria completa, com títulos, listas, links e formatação..."
                />
              </div>

              {/* Upload Capa */}
              <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
                <label className="mb-2 block text-xs font-bold uppercase text-slate-600">
                  Imagem de Capa *
                </label>
                <div className="flex flex-wrap items-center gap-3">
                  <input
                    required
                    value={nImagemCapa}
                    onChange={(e) => setNImagemCapa(e.target.value)}
                    placeholder="/uploads/noticias/... ou URL"
                    className="min-w-[200px] flex-1 rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm"
                  />
                  <label className="cursor-pointer rounded-xl bg-[#283583] px-4 py-2 text-xs font-bold text-white hover:bg-[#1f2969]">
                    {enviandoArquivo ? "Enviando..." : "Enviar Capa"}
                    <input
                      type="file"
                      accept="image/png,image/jpeg,image/webp"
                      className="hidden"
                      onChange={async (e) => {
                        const f = e.target.files?.[0];
                        if (!f) return;
                        const path = await fazerUpload(f, "noticias");
                        if (path) setNImagemCapa(path);
                      }}
                    />
                  </label>
                </div>
                {nImagemCapa && (
                  <img
                    src={midia(nImagemCapa)}
                    alt="Preview capa"
                    className="mt-3 h-36 w-full rounded-xl border border-slate-200 object-cover"
                  />
                )}
              </div>

              {/* Galeria Extra */}
              <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
                <label className="mb-2 block text-xs font-bold uppercase text-slate-600">
                  Galeria de Fotos Extras ({nGaleria.length})
                </label>
                <div className="flex flex-wrap gap-2">
                  <input
                    value={nNovaFotoGaleria}
                    onChange={(e) => setNNovaFotoGaleria(e.target.value)}
                    placeholder="Cole uma URL ou envie um arquivo..."
                    className="flex-1 rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      if (!nNovaFotoGaleria.trim()) return;
                      setNGaleria((prev) => [...prev, nNovaFotoGaleria.trim()]);
                      setNNovaFotoGaleria("");
                    }}
                    className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-bold text-[#283583]"
                  >
                    + Adicionar
                  </button>
                  <label className="cursor-pointer rounded-xl bg-[#0086CD] px-3 py-2 text-xs font-bold text-white">
                    Upload Foto
                    <input
                      type="file"
                      accept="image/png,image/jpeg,image/webp"
                      className="hidden"
                      onChange={async (e) => {
                        const f = e.target.files?.[0];
                        if (!f) return;
                        const path = await fazerUpload(f, "noticias");
                        if (path) setNGaleria((prev) => [...prev, path]);
                      }}
                    />
                  </label>
                </div>
                {nGaleria.length > 0 && (
                  <div className="mt-3 flex flex-wrap gap-2">
                    {nGaleria.map((url, idx) => (
                      <div key={`${url}-${idx}`} className="relative h-16 w-20 overflow-hidden rounded-lg border">
                        <img src={midia(url)} alt="" className="h-full w-full object-cover" />
                        <button
                          type="button"
                          onClick={() => setNGaleria((prev) => prev.filter((_, i) => i !== idx))}
                          className="absolute right-0.5 top-0.5 rounded-full bg-black/70 px-1.5 text-[10px] text-white"
                        >
                          ✕
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="grid gap-4 md:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-bold uppercase text-slate-600">
                    Vídeo Preview URL (opcional)
                  </label>
                  <input
                    value={nVideoPreview}
                    onChange={(e) => setNVideoPreview(e.target.value)}
                    placeholder="https://... (mp4/webm opcional)"
                    className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-bold uppercase text-slate-600">
                    Release / Mídia Kit URL (opcional)
                  </label>
                  <input
                    value={nMidiaKitUrl}
                    onChange={(e) => setNMidiaKitUrl(e.target.value)}
                    placeholder="/uploads/midia-kit/..."
                    className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
                  />
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-4 border-t border-slate-100 pt-4">
                <label className="flex items-center gap-2 text-sm font-bold text-[#283583]">
                  <input
                    type="checkbox"
                    checked={nDestaque}
                    onChange={(e) => setNDestaque(e.target.checked)}
                    className="h-4 w-4 rounded accent-[#E40521]"
                  />
                  Destacar como Card Principal no Bento Grid
                </label>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setModalNoticia(false)}
                    className="rounded-xl border border-slate-300 px-4 py-2 text-sm font-bold text-slate-600"
                  >
                    Cancelar
                  </button>
                  <button
                    type="submit"
                    disabled={salvando || enviandoArquivo}
                    className="rounded-xl bg-[#283583] px-6 py-2.5 text-sm font-bold text-white hover:bg-[#1e2865] disabled:opacity-60"
                  >
                    {salvando ? "Salvando..." : "Salvar Publicação"}
                  </button>
                </div>
              </div>
            </form>
        </AdminFormScreen>
      )}

      {/* ==================== TELA CHEIA SOCIAL COM PREVIEW 4:5 EM TEMPO REAL ==================== */}
      {modalSocial && (
        <AdminFormScreen
          titulo={editSocialId ? "Editar Postagem do Mural Vivo" : "Nova Postagem no Carrossel Social"}
          badge={editSocialId ? `ID #${editSocialId}` : "Social 4:5"}
          subtitulo="Configure plataforma, formato, legenda, capa vertical 4:5 e link original da publicação."
          aoVoltar={() => setModalSocial(false)}
          larguraMax="max-w-6xl"
        >
            <form onSubmit={salvarSocial} className="grid gap-6 lg:grid-cols-12">
              {/* Formulário */}
              <div className="space-y-4 lg:col-span-7">
                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <label className="mb-1 block text-xs font-bold uppercase text-slate-600">
                      Plataforma *
                    </label>
                    <select
                      value={sPlataforma}
                      onChange={(e) => setSPlataforma(e.target.value as PlataformaSocial)}
                      className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm"
                    >
                      {(Object.keys(PLATAFORMA_SOCIAL_INFO) as PlataformaSocial[]).map((p) => (
                        <option key={p} value={p}>
                          {PLATAFORMA_SOCIAL_INFO[p].label}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-bold uppercase text-slate-600">
                      Formato *
                    </label>
                    <select
                      value={sFormato}
                      onChange={(e) => setSFormato(e.target.value as FormatoSocial)}
                      className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm"
                    >
                      {(Object.keys(FORMATO_SOCIAL_LABEL) as FormatoSocial[]).map((f) => (
                        <option key={f} value={f}>
                          {FORMATO_SOCIAL_LABEL[f]}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div>
                  <label className="mb-1 block text-xs font-bold uppercase text-slate-600">
                    Título Curto (até 140 caracteres) *
                  </label>
                  <input
                    required
                    maxLength={140}
                    value={sTituloCurto}
                    onChange={(e) => setSTituloCurto(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-xs font-bold uppercase text-slate-600">
                    Legenda (exibida no Modal/Lightbox)
                  </label>
                  <textarea
                    rows={3}
                    maxLength={500}
                    value={sLegenda}
                    onChange={(e) => setSLegenda(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-xs font-bold uppercase text-slate-600">
                    Link da Publicação Original *
                  </label>
                  <input
                    required
                    type="url"
                    value={sUrlOriginal}
                    onChange={(e) => setSUrlOriginal(e.target.value)}
                    placeholder="https://www.instagram.com/p/..."
                    className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm"
                  />
                </div>

                <div className="rounded-2xl border border-slate-200 bg-slate-50 p-3.5">
                  <label className="mb-1.5 block text-xs font-bold uppercase text-slate-600">
                    Capa Vertical (Proporção 4:5) *
                  </label>
                  <div className="flex flex-wrap gap-2">
                    <input
                      required
                      value={sImagemCapa}
                      onChange={(e) => setSImagemCapa(e.target.value)}
                      placeholder="/uploads/social/..."
                      className="min-w-[160px] flex-1 rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs"
                    />
                    <label className="cursor-pointer rounded-xl bg-[#283583] px-3.5 py-2 text-xs font-bold text-white">
                      {enviandoArquivo ? "Enviando..." : "Upload 4:5"}
                      <input
                        type="file"
                        accept="image/png,image/jpeg,image/webp"
                        className="hidden"
                        onChange={async (e) => {
                          const f = e.target.files?.[0];
                          if (!f) return;
                          const path = await fazerUpload(f, "social");
                          if (path) setSImagemCapa(path);
                        }}
                      />
                    </label>
                  </div>
                </div>

                {/* Fotos extras para carrossel */}
                <div className="rounded-2xl border border-slate-200 bg-slate-50 p-3.5">
                  <label className="mb-1.5 block text-xs font-bold uppercase text-slate-600">
                    Fotos Extras do Carrossel ({sGaleria.length})
                  </label>
                  <div className="flex flex-wrap gap-2">
                    <input
                      value={sNovaFotoGaleria}
                      onChange={(e) => setSNovaFotoGaleria(e.target.value)}
                      placeholder="URL ou upload..."
                      className="flex-1 rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-xs"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        if (!sNovaFotoGaleria.trim()) return;
                        setSGaleria((prev) => [...prev, sNovaFotoGaleria.trim()]);
                        setSNovaFotoGaleria("");
                      }}
                      className="rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-xs font-bold text-[#283583]"
                    >
                      +
                    </button>
                    <label className="cursor-pointer rounded-xl bg-[#0086CD] px-3 py-1.5 text-xs font-bold text-white">
                      Upload
                      <input
                        type="file"
                        accept="image/png,image/jpeg,image/webp"
                        className="hidden"
                        onChange={async (e) => {
                          const f = e.target.files?.[0];
                          if (!f) return;
                          const path = await fazerUpload(f, "social");
                          if (path) setSGaleria((prev) => [...prev, path]);
                        }}
                      />
                    </label>
                  </div>
                  {sGaleria.length > 0 && (
                    <div className="mt-2 flex flex-wrap gap-2">
                      {sGaleria.map((u, idx) => (
                        <div key={`${u}-${idx}`} className="relative h-12 w-10 overflow-hidden rounded border">
                          <img src={midia(u)} alt="" className="h-full w-full object-cover" />
                          <button
                            type="button"
                            onClick={() => setSGaleria((prev) => prev.filter((_, i) => i !== idx))}
                            className="absolute right-0 top-0 bg-black/70 px-1 text-[9px] text-white"
                          >
                            ✕
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="mb-1 block text-xs font-bold uppercase text-slate-600">
                      Ordem de Exibição
                    </label>
                    <input
                      type="number"
                      min={0}
                      value={sOrdem}
                      onChange={(e) => setSOrdem(Number(e.target.value))}
                      className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-bold uppercase text-slate-600">
                      Vídeo Loop URL (opcional)
                    </label>
                    <input
                      value={sVideoLoop}
                      onChange={(e) => setSVideoLoop(e.target.value)}
                      placeholder="https://... (mp4)"
                      className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                    />
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-5 pt-1">
                  <label className="flex items-center gap-2 text-xs font-bold text-[#283583]">
                    <input
                      type="checkbox"
                      checked={sDestaqueFixado}
                      onChange={(e) => setSDestaqueFixado(e.target.checked)}
                      className="h-4 w-4 accent-[#E40521]"
                    />
                    📌 Fixar no topo (máx. 3 — atual: {totalFixados}/3)
                  </label>
                  <label className="flex items-center gap-2 text-xs font-bold text-slate-700">
                    <input
                      type="checkbox"
                      checked={sAtivo}
                      onChange={(e) => setSAtivo(e.target.checked)}
                      className="h-4 w-4 accent-[#283583]"
                    />
                    Postagem Ativa
                  </label>
                </div>

                <div className="flex items-center justify-end gap-2 border-t border-slate-100 pt-4">
                  <button
                    type="button"
                    onClick={() => setModalSocial(false)}
                    className="rounded-xl border border-slate-300 px-4 py-2 text-sm font-bold text-slate-600"
                  >
                    Cancelar
                  </button>
                  <button
                    type="submit"
                    disabled={salvando || enviandoArquivo}
                    className="rounded-xl bg-[#E40521] px-5 py-2 text-sm font-bold text-white hover:bg-[#c5041c]"
                  >
                    {salvando ? "Salvando..." : "Salvar Postagem"}
                  </button>
                </div>
              </div>

              {/* Preview em Tempo Real 4:5 */}
              <div className="flex flex-col items-center justify-start rounded-2xl border border-slate-200 bg-slate-50 p-5 lg:col-span-5">
                <p className="mb-3 text-xs font-bold uppercase tracking-wider text-slate-500">
                  Preview em Tempo Real (4:5)
                </p>
                <div className="relative aspect-[4/5] w-full max-w-[260px] overflow-hidden rounded-3xl bg-[#283583] shadow-lg">
                  {sImagemCapa ? (
                    <img
                      src={midia(sImagemCapa)}
                      alt="Preview social"
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <div className="flex h-full w-full items-center justify-center p-6 text-center text-xs text-white/70">
                      Envie uma capa 4:5 para visualizar o card aqui
                    </div>
                  )}
                  <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/20 to-transparent" />
                  <div className="absolute left-3 right-3 top-3 flex items-center justify-between gap-2">
                    <span
                      className={`rounded-full px-2.5 py-1 text-[11px] font-bold ${infoPlatPreview.corBadge}`}
                    >
                      {infoPlatPreview.label}
                    </span>
                    {sDestaqueFixado && (
                      <span className="rounded-full bg-white/90 px-2 py-0.5 text-[10px] font-bold text-[#283583]">
                        📌 Fixado
                      </span>
                    )}
                  </div>
                  {sFormato === "reel_9_16" && (
                    <div className="absolute inset-0 flex items-center justify-center">
                      <span className="flex h-12 w-12 items-center justify-center rounded-full bg-white/25 text-white backdrop-blur-md">
                        ▶
                      </span>
                    </div>
                  )}
                  <div className="absolute bottom-3 left-3 right-3 text-left">
                    <p className="line-clamp-3 text-sm font-bold text-white">
                      {sTituloCurto || "Título curto da postagem aparece aqui..."}
                    </p>
                    <p className="mt-1.5 text-[11px] font-semibold text-[#88D1F5]">
                      {FORMATO_SOCIAL_LABEL[sFormato]} · Ver detalhes →
                    </p>
                  </div>
                </div>
              </div>
            </form>
        </AdminFormScreen>
      )}

      {/* ==================== TELA CHEIA MÍDIA KIT ==================== */}
      {modalMidiaKit && (
        <AdminFormScreen
          titulo={editMidiaKitId ? "Editar Arquivo Mídia Kit" : "Novo Arquivo — Central de Imprensa"}
          badge={editMidiaKitId ? `ID #${editMidiaKitId}` : "Mídia Kit"}
          subtitulo="Disponibilize logos oficiais, fotos em alta resolução ou releases para imprensa."
          aoVoltar={() => setModalMidiaKit(false)}
          larguraMax="max-w-4xl"
        >
            <form onSubmit={salvarMidiaKit} className="space-y-5">
              <div>
                <label className="mb-1 block text-xs font-bold uppercase text-slate-600">
                  Título *
                </label>
                <input
                  required
                  value={mTitulo}
                  onChange={(e) => setMTitulo(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-bold uppercase text-slate-600">
                  Descrição
                </label>
                <textarea
                  rows={2}
                  value={mDescricao}
                  onChange={(e) => setMDescricao(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs font-bold uppercase text-slate-600">
                    Tipo *
                  </label>
                  <select
                    value={mTipo}
                    onChange={(e) => setMTipo(e.target.value as TipoMidiaKit)}
                    className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm"
                  >
                    <option value="logo">Logotipo / Identidade</option>
                    <option value="fotos">Pacote de Fotos</option>
                    <option value="release">Release / Imprensa</option>
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-bold uppercase text-slate-600">
                    Ordem
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={mOrdem}
                    onChange={(e) => setMOrdem(Number(e.target.value))}
                    className="w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm"
                  />
                </div>
              </div>

              <div className="rounded-2xl border border-slate-200 bg-slate-50 p-3.5">
                <label className="mb-1.5 block text-xs font-bold uppercase text-slate-600">
                  Arquivo (PNG, JPG, WebP ou PDF) *
                </label>
                <div className="flex flex-wrap gap-2">
                  <input
                    required
                    value={mArquivoUrl}
                    onChange={(e) => setMArquivoUrl(e.target.value)}
                    placeholder="/uploads/midia-kit/..."
                    className="min-w-[180px] flex-1 rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs"
                  />
                  <label className="cursor-pointer rounded-xl bg-[#283583] px-3.5 py-2 text-xs font-bold text-white">
                    {enviandoArquivo ? "Enviando..." : "Enviar Arquivo"}
                    <input
                      type="file"
                      accept="image/png,image/jpeg,image/webp,application/pdf"
                      className="hidden"
                      onChange={async (e) => {
                        const f = e.target.files?.[0];
                        if (!f) return;
                        const path = await fazerUpload(f, "midia-kit");
                        if (path) setMArquivoUrl(path);
                      }}
                    />
                  </label>
                </div>
              </div>

              <label className="flex items-center gap-2 text-xs font-bold text-slate-700">
                <input
                  type="checkbox"
                  checked={mAtivo}
                  onChange={(e) => setMAtivo(e.target.checked)}
                  className="h-4 w-4 accent-[#283583]"
                />
                Arquivo visível na Central de Imprensa
              </label>

              <div className="flex items-center justify-end gap-2 border-t border-slate-100 pt-4">
                <button
                  type="button"
                  onClick={() => setModalMidiaKit(false)}
                  className="rounded-xl border border-slate-300 px-4 py-2 text-sm font-bold text-slate-600"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={salvando || enviandoArquivo}
                  className="rounded-xl bg-[#283583] px-6 py-2.5 text-sm font-bold text-white hover:bg-[#1e2865]"
                >
                  {salvando ? "Salvando..." : "Salvar Arquivo"}
                </button>
              </div>
            </form>
        </AdminFormScreen>
      )}

      {/* ==================== MODAL CONFIRMAÇÃO DE EXCLUSÃO ==================== */}
      {confirmarExclusao && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-3xl bg-white p-6 shadow-2xl">
            <h3 className="text-sm font-bold text-[#283583]">Confirmar Exclusão</h3>
            <p className="mt-2 text-sm text-slate-600">
              Tem certeza que deseja excluir permanentemente{" "}
              <strong className="text-slate-900">&ldquo;{confirmarExclusao.rotulo}&rdquo;</strong>?
              Esta ação não pode ser desfeita.
            </p>
            <div className="mt-6 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setConfirmarExclusao(null)}
                className="rounded-xl border border-slate-300 px-4 py-2 text-sm font-bold text-slate-600"
              >
                Cancelar
              </button>
              <button
                type="button"
                disabled={excluindo}
                onClick={executarExclusao}
                className="rounded-xl bg-[#E40521] px-4 py-2 text-sm font-bold text-white hover:bg-[#c5041c]"
              >
                {excluindo ? "Excluindo..." : "Sim, Excluir"}
              </button>
            </div>
          </div>
        </div>
      )}
    </AdminLayout>
  );
}
