"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import AdminLayout from "@/componentes/AdminLayout";
import ListaAdmin from "@/componentes/admin/ListaAdmin";
import AdminFormScreen from "@/componentes/admin/AdminFormScreen";
import Badge from "@/componentes/ui/badge";
import Botao from "@/componentes/ui/botao";
import Modal from "@/componentes/ui/modal";
import { IconeFoguete } from "@/componentes/ui/IconesModernos";
import { obterUrlApi, requisicaoApi } from "@/lib/api";

type TipoMidia = "banner" | "youtube" | "instagram_reels" | "x" | "nenhuma";

interface CategoriaPlanoResumo {
  id: number;
  nome: string;
  slug: string;
}

interface DiferencialItem {
  icone?: string;
  titulo: string;
  descricao: string;
}

interface FaqItem {
  pergunta: string;
  resposta: string;
}

interface LandingPageItem {
  id: number;
  titulo: string;
  slug: string;
  subtitulo?: string | null;
  badgeTopo?: string | null;
  corSelo?: string | null;
  midiaTipo: TipoMidia;
  midiaUrl?: string | null;
  bannerPath?: string | null;
  bannerLink?: string | null;
  bannerAlt?: string | null;
  categoriaPlanosId?: number | null;
  categoriaPlanos?: CategoriaPlanoResumo | null;
  conteudoRicoHtml: string;
  textoCta: string;
  linkCta?: string | null;
  whatsappMensagem?: string | null;
  textoUrgencia?: string | null;
  mostrarUrgencia: boolean;
  mostrarProvaSocial: boolean;
  mostrarFaq: boolean;
  mostrarStickyCtaMobile: boolean;
  diferenciaisJson?: string | null;
  faqJson?: string | null;
  utmSourcePadrao?: string | null;
  utmCampaignPadrao?: string | null;
  metaTitulo?: string | null;
  metaDescricao?: string | null;
  totalVisitas: number;
  totalConversoes: number;
  taxaConversao: number;
  ativo: boolean;
  criadoEm: string;
}

const LABELS_MIDIA: Record<TipoMidia, { texto: string; variante: "info" | "sucesso" | "aviso" | "erro" }> = {
  banner: { texto: "Banner", variante: "info" },
  youtube: { texto: "YouTube", variante: "erro" },
  instagram_reels: { texto: "Reels 9:16", variante: "aviso" },
  x: { texto: "Post X", variante: "info" },
  nenhuma: { texto: "Sem mídia", variante: "sucesso" },
};

const IMAGENS_OFICIAIS = [
  { label: "Fibra Ultra", path: "/assets/images/planos/fibra-ultra.webp" },
  { label: "Residencial/PME", path: "/assets/images/planos/residencial-pme.webp" },
  { label: "Empresarial", path: "/assets/images/planos/empresarial-grande-porte.webp" },
  { label: "Chácara Fibra", path: "/assets/images/planos/chacara-fibra.webp" },
  { label: "Fazenda Fibra", path: "/assets/images/planos/fazenda-fibra.webp" },
  { label: "Chácara Rádio", path: "/assets/images/planos/chacara-radio.webp" },
  { label: "Fazenda AirGrid", path: "/assets/images/planos/fazenda-radio-airgrid.webp" },
];

function resolverPreviewMidiaCliente(tipo: TipoMidia, url: string, bannerPath: string): {
  valido: boolean;
  embedUrl: string | null;
  proporcao: "16:9" | "9:16" | "auto" | "banner" | "nenhuma";
  dica?: string;
} {
  if (tipo === "nenhuma") return { valido: true, embedUrl: null, proporcao: "nenhuma" };
  if (tipo === "banner") {
    const src = bannerPath.trim();
    if (!src) return { valido: false, embedUrl: null, proporcao: "banner", dica: "Envie ou selecione uma imagem de banner." };
    const full = src.startsWith("/uploads/") ? `${obterUrlApi().replace(/\/api$/, "")}${src}` : src;
    return { valido: true, embedUrl: full, proporcao: "banner" };
  }
  const limpa = url.trim();
  if (!limpa) return { valido: false, embedUrl: null, proporcao: "auto", dica: "Cole o link oficial acima para pré-visualizar." };
  try {
    const u = new URL(limpa);
    const host = u.hostname.toLowerCase();
    if (tipo === "youtube" && (host.includes("youtube.com") || host.includes("youtu.be"))) {
      let id = host.includes("youtu.be") ? u.pathname.replace(/^\/+/, "").split("/")[0] : u.searchParams.get("v");
      if (!id) {
        const m = u.pathname.match(/^\/(?:shorts|embed|live)\/([A-Za-z0-9_-]{11})/);
        if (m) id = m[1];
      }
      if (id && /^[A-Za-z0-9_-]{11}$/.test(id)) {
        return {
          valido: true,
          embedUrl: `https://www.youtube-nocookie.com/embed/${id}?rel=0&modestbranding=1`,
          proporcao: u.pathname.startsWith("/shorts/") ? "9:16" : "16:9",
        };
      }
      return { valido: false, embedUrl: null, proporcao: "16:9", dica: "Link YouTube inválido (use watch?v=, youtu.be/ ou shorts/)." };
    }
    if (tipo === "instagram_reels" && host.includes("instagram.com")) {
      const m = u.pathname.match(/^\/(?:reel|reels|p)\/([A-Za-z0-9_-]{5,40})\/?/);
      if (m) {
        return {
          valido: true,
          embedUrl: `https://www.instagram.com/reel/${m[1]}/embed/captioned/`,
          proporcao: "9:16",
        };
      }
      return { valido: false, embedUrl: null, proporcao: "9:16", dica: "Use um link de Reel: https://www.instagram.com/reel/CODIGO/" };
    }
    if (tipo === "x" && (host.includes("x.com") || host.includes("twitter.com"))) {
      const m = u.pathname.match(/^\/([A-Za-z0-9_]{1,30})\/status\/([0-9]{5,25})\/?/);
      if (m) {
        return {
          valido: true,
          embedUrl: `https://platform.twitter.com/embed/Tweet.html?id=${m[2]}&lang=pt&theme=light&dnt=true`,
          proporcao: "auto",
        };
      }
      return { valido: false, embedUrl: null, proporcao: "auto", dica: "Use um link de post: https://x.com/usuario/status/1234567890" };
    }
    return { valido: false, embedUrl: null, proporcao: "auto", dica: "Domínio não permitido para o tipo selecionado." };
  } catch {
    return { valido: false, embedUrl: null, proporcao: "auto", dica: "Informe uma URL completa iniciando com https://." };
  }
}

function parseJsonSeguro<T>(str?: string | null, fallback: T[] = []): T[] {
  if (!str) return fallback;
  try {
    const parsed = JSON.parse(str);
    return Array.isArray(parsed) ? parsed : fallback;
  } catch {
    return fallback;
  }
}

export default function LandingPagesAdminPage() {
  const [itens, setItens] = useState<LandingPageItem[]>([]);
  const [categorias, setCategorias] = useState<CategoriaPlanoResumo[]>([]);
  const [carregando, setCarregando] = useState(true);
  const [erroLista, setErroLista] = useState("");

  // Filtros
  const [busca, setBusca] = useState("");
  const [filtroStatus, setFiltroStatus] = useState<"todos" | "ativo" | "inativo">("todos");
  const [filtroMidia, setFiltroMidia] = useState<string>("todos");

  // Feedback & exclusão
  const [toast, setToast] = useState<{ tipo: "sucesso" | "erro"; texto: string } | null>(null);
  const [excluindo, setExcluindo] = useState<LandingPageItem | null>(null);
  const [excluindoRegistro, setExcluindoRegistro] = useState(false);

  // Modal Form
  const [modalAberto, setModalAberto] = useState(false);
  const [editandoId, setEditandoId] = useState<number | null>(null);
  const [salvando, setSalvando] = useState(false);
  const [enviandoBanner, setEnviandoBanner] = useState(false);

  const [form, setForm] = useState({
    titulo: "",
    slug: "",
    subtitulo: "",
    badgeTopo: "INTERVIA FIBRA ÓPTICA • OFERTA OFICIAL",
    corSelo: "#E40521",
    midiaTipo: "banner" as TipoMidia,
    midiaUrl: "",
    bannerPath: "/assets/images/planos/fibra-ultra.webp",
    bannerLink: "#planos-oferta",
    bannerAlt: "",
    categoriaPlanosId: "" as string,
    conteudoRicoHtml: "<h2>Conectividade de Alta Performance com a Intervia</h2><p>Planos 100% Fibra Óptica com suporte técnico local e instalação rápida.</p>",
    textoCta: "CONTRATAR PELO WHATSAPP",
    whatsappMensagem: "Olá! Vi a oferta da Intervia e gostaria de verificar a disponibilidade no meu endereço.",
    textoUrgencia: "Instalação rápida em Barra do Garças - MT, Pontal do Araguaia - MT e Aragarças - GO.",
    mostrarUrgencia: true,
    mostrarProvaSocial: true,
    mostrarFaq: true,
    mostrarStickyCtaMobile: true,
    ativo: true,
  });

  const [diferenciais, setDiferenciais] = useState<DiferencialItem[]>([
    { icone: "Zap", titulo: "100% Fibra Óptica FTTH", descricao: "Velocidade real e estabilidade constante." },
    { icone: "Headset", titulo: "Suporte Técnico Local", descricao: "Equipe própria em Barra do Garças - MT." },
  ]);
  const [faqs, setFaqs] = useState<FaqItem[]>([
    { pergunta: "Como funciona a instalação?", resposta: "Após a confirmação pelo WhatsApp, nossa equipe agenda rapidamente no seu endereço." },
  ]);

  const mostrarToast = useCallback((tipo: "sucesso" | "erro", texto: string) => {
    setToast({ tipo, texto });
    setTimeout(() => setToast((atual) => (atual?.texto === texto ? null : atual)), 4200);
  }, []);

  const carregarDados = useCallback(async () => {
    setCarregando(true);
    setErroLista("");
    try {
      const [resLp, resCats] = await Promise.all([
        requisicaoApi<LandingPageItem[]>("/admin/landing-pages"),
        requisicaoApi<CategoriaPlanoResumo[]>("/admin/planos-servicos/categorias"),
      ]);
      if (resLp.sucesso && Array.isArray(resLp.dados)) {
        setItens(resLp.dados);
      } else {
        setErroLista("Não foi possível carregar as Landing Pages.");
      }
      if (resCats.sucesso && Array.isArray(resCats.dados)) {
        setCategorias(resCats.dados);
      }
    } catch {
      setErroLista("Falha de conexão ao carregar Landing Pages.");
    } finally {
      setCarregando(false);
    }
  }, []);

  useEffect(() => {
    carregarDados();
  }, [carregarDados]);

  const lpsFiltradas = useMemo(() => {
    return itens.filter((lp) => {
      if (filtroStatus === "ativo" && !lp.ativo) return false;
      if (filtroStatus === "inativo" && lp.ativo) return false;
      if (filtroMidia !== "todos" && (lp.midiaTipo || "banner") !== filtroMidia) return false;
      if (busca.trim()) {
        const t = busca.toLowerCase();
        const bate =
          lp.titulo.toLowerCase().includes(t) ||
          lp.slug.toLowerCase().includes(t) ||
          (lp.categoriaPlanos?.nome || "").toLowerCase().includes(t);
        if (!bate) return false;
      }
      return true;
    });
  }, [itens, filtroStatus, filtroMidia, busca]);

  const kpis = useMemo(() => {
    const visitas = itens.reduce((acc, i) => acc + (i.totalVisitas || 0), 0);
    const conversoes = itens.reduce((acc, i) => acc + (i.totalConversoes || 0), 0);
    return {
      total: itens.length,
      ativas: itens.filter((i) => i.ativo).length,
      visitas,
      conversoes,
      taxa: visitas > 0 ? ((conversoes / visitas) * 100).toFixed(1) : "0.0",
    };
  }, [itens]);

  const abrirModalNovo = () => {
    setEditandoId(null);
    setForm({
      titulo: "",
      slug: "",
      subtitulo: "",
      badgeTopo: "INTERVIA FIBRA ÓPTICA • OFERTA OFICIAL",
      corSelo: "#E40521",
      midiaTipo: "banner",
      midiaUrl: "",
      bannerPath: "/assets/images/planos/fibra-ultra.webp",
      bannerLink: "#planos-oferta",
      bannerAlt: "",
      categoriaPlanosId: categorias[0] ? String(categorias[0].id) : "",
      conteudoRicoHtml:
        "<h2>Conectividade de Alta Performance com a Intervia</h2><p>Planos 100% Fibra Óptica com suporte técnico local e instalação rápida.</p>",
      textoCta: "CONTRATAR PELO WHATSAPP",
      whatsappMensagem:
        "Olá! Vi a oferta da Intervia e gostaria de verificar a disponibilidade no meu endereço.",
      textoUrgencia: "Instalação rápida em Barra do Garças - MT, Pontal do Araguaia - MT e Aragarças - GO.",
      mostrarUrgencia: true,
      mostrarProvaSocial: true,
      mostrarFaq: true,
      mostrarStickyCtaMobile: true,
      ativo: true,
    });
    setDiferenciais([
      { icone: "Zap", titulo: "100% Fibra Óptica FTTH", descricao: "Velocidade real e estabilidade constante." },
      { icone: "Headset", titulo: "Suporte Técnico Local", descricao: "Equipe própria em Barra do Garças - MT." },
    ]);
    setFaqs([
      { pergunta: "Como funciona a instalação?", resposta: "Após a confirmação pelo WhatsApp, agendamos rapidamente no seu endereço." },
    ]);
    setModalAberto(true);
  };

  const abrirModalEditar = (lp: LandingPageItem) => {
    setEditandoId(lp.id);
    setForm({
      titulo: lp.titulo,
      slug: lp.slug,
      subtitulo: lp.subtitulo || "",
      badgeTopo: lp.badgeTopo || "INTERVIA FIBRA ÓPTICA",
      corSelo: lp.corSelo || "#E40521",
      midiaTipo: lp.midiaTipo || "banner",
      midiaUrl: lp.midiaUrl || "",
      bannerPath: lp.bannerPath || "/assets/images/planos/residencial-pme.webp",
      bannerLink: lp.bannerLink || "#planos-oferta",
      bannerAlt: lp.bannerAlt || lp.titulo,
      categoriaPlanosId: lp.categoriaPlanosId ? String(lp.categoriaPlanosId) : "",
      conteudoRicoHtml: lp.conteudoRicoHtml || "",
      textoCta: lp.textoCta || "CONTRATAR PELO WHATSAPP",
      whatsappMensagem: lp.whatsappMensagem || "",
      textoUrgencia: lp.textoUrgencia || "",
      mostrarUrgencia: Boolean(lp.mostrarUrgencia),
      mostrarProvaSocial: Boolean(lp.mostrarProvaSocial),
      mostrarFaq: Boolean(lp.mostrarFaq),
      mostrarStickyCtaMobile: Boolean(lp.mostrarStickyCtaMobile),
      ativo: Boolean(lp.ativo),
    });
    setDiferenciais(parseJsonSeguro<DiferencialItem>(lp.diferenciaisJson, []));
    setFaqs(parseJsonSeguro<FaqItem>(lp.faqJson, []));
    setModalAberto(true);
  };

  const handleUploadBanner = async (file: File | null) => {
    if (!file) return;
    setEnviandoBanner(true);
    try {
      const token = typeof window !== "undefined" ? localStorage.getItem("token") || "" : "";
      const fd = new FormData();
      fd.append("arquivo", file);
      const res = await fetch(`${obterUrlApi()}/admin/arquivos/upload`, {
        method: "POST",
        headers: token ? { Authorization: `Bearer ${token}` } : undefined,
        body: fd,
      });
      const json = await res.json();
      if (!res.ok || !json?.sucesso || !json?.dados?.url) {
        throw new Error(json?.erro?.mensagem || "Falha no upload do banner.");
      }
      setForm((prev) => ({ ...prev, bannerPath: json.dados.url }));
      mostrarToast("sucesso", "Banner validado e enviado com sucesso.");
    } catch (err) {
      mostrarToast("erro", err instanceof Error ? err.message : "Erro ao enviar banner.");
    } finally {
      setEnviandoBanner(false);
    }
  };

  const salvarLandingPage = async (e: React.FormEvent) => {
    e.preventDefault();
    setSalvando(true);
    try {
      const payload = {
        titulo: form.titulo.trim(),
        slug: form.slug.trim() || undefined,
        subtitulo: form.subtitulo.trim(),
        badgeTopo: form.badgeTopo.trim(),
        corSelo: form.corSelo,
        midiaTipo: form.midiaTipo,
        midiaUrl: form.midiaUrl.trim() || null,
        bannerPath: form.bannerPath.trim() || null,
        bannerLink: form.bannerLink.trim() || null,
        bannerAlt: form.bannerAlt.trim() || form.titulo.trim(),
        categoriaPlanosId: form.categoriaPlanosId ? Number(form.categoriaPlanosId) : null,
        conteudoRicoHtml: form.conteudoRicoHtml.trim() || `<p>${form.subtitulo.trim()}</p>`,
        textoCta: form.textoCta.trim(),
        whatsappMensagem: form.whatsappMensagem.trim(),
        textoUrgencia: form.textoUrgencia.trim(),
        mostrarUrgencia: form.mostrarUrgencia,
        mostrarProvaSocial: form.mostrarProvaSocial,
        mostrarFaq: form.mostrarFaq,
        mostrarStickyCtaMobile: form.mostrarStickyCtaMobile,
        diferenciaisJson: JSON.stringify(diferenciais.filter((d) => d.titulo.trim())),
        faqJson: JSON.stringify(faqs.filter((f) => f.pergunta.trim() && f.resposta.trim())),
        ativo: form.ativo,
      };

      const endpoint = editandoId ? `/admin/landing-pages/${editandoId}` : "/admin/landing-pages";
      const res = await requisicaoApi(endpoint, {
        method: editandoId ? "PUT" : "POST",
        body: JSON.stringify(payload),
      });

      if (res.sucesso) {
        mostrarToast("sucesso", editandoId ? "Landing Page atualizada com sucesso!" : "Landing Page criada e publicada!");
        setModalAberto(false);
        await carregarDados();
      } else {
        mostrarToast("erro", (res as any).erro?.mensagem || "Verifique os dados e a URL de mídia informada.");
      }
    } catch {
      mostrarToast("erro", "Falha de comunicação ao salvar Landing Page.");
    } finally {
      setSalvando(false);
    }
  };

  const alternarStatus = async (lp: LandingPageItem) => {
    const res = await requisicaoApi(`/admin/landing-pages/${lp.id}/status`, {
      method: "PATCH",
      body: JSON.stringify({ ativo: !lp.ativo }),
    });
    if (res.sucesso) {
      mostrarToast("sucesso", `Landing Page "${lp.titulo}" ${!lp.ativo ? "ativada" : "desativada"}.`);
      await carregarDados();
    } else {
      mostrarToast("erro", "Não foi possível alterar o status.");
    }
  };

  const clonarCampanha = async (lp: LandingPageItem) => {
    const res = await requisicaoApi(`/admin/landing-pages/${lp.id}/clonar`, { method: "POST" });
    if (res.sucesso) {
      mostrarToast("sucesso", `Landing Page "${lp.titulo}" clonada com sucesso.`);
      await carregarDados();
    } else {
      mostrarToast("erro", "Não foi possível clonar a campanha.");
    }
  };

  const confirmarExclusao = async () => {
    if (!excluindo) return;
    setExcluindoRegistro(true);
    const res = await requisicaoApi(`/admin/landing-pages/${excluindo.id}`, { method: "DELETE" });
    setExcluindoRegistro(false);
    if (res.sucesso) {
      mostrarToast("sucesso", `Landing Page "${excluindo.titulo}" excluída.`);
      setExcluindo(null);
      await carregarDados();
    } else {
      mostrarToast("erro", "Erro ao excluir Landing Page.");
    }
  };

  const previewMidia = useMemo(
    () => resolverPreviewMidiaCliente(form.midiaTipo, form.midiaUrl, form.bannerPath),
    [form.midiaTipo, form.midiaUrl, form.bannerPath]
  );

  return (
    <AdminLayout>
      {toast && (
        <div
          role="status"
          className={`fixed top-5 right-5 z-50 rounded-2xl px-5 py-3.5 text-sm font-semibold shadow-xl border ${
            toast.tipo === "sucesso"
              ? "bg-emerald-600 text-white border-emerald-500"
              : "bg-[#E40521] text-white border-red-500"
          }`}
        >
          {toast.texto}
        </div>
      )}

      {!modalAberto ? (
      <>
      {/* KPIs CRO no padrão Light/Dark Spatial Glass 2026 */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <div className="p-4 rounded-2xl bg-white dark:bg-[#070b18] border border-slate-200/80 dark:border-white/10 shadow-sm">
          <span className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            Campanhas Ativas
          </span>
          <div className="mt-1.5 flex items-baseline gap-2">
            <span className="text-lg xl:text-[22px] font-extrabold text-[#283583] dark:text-white tabular-nums">{kpis.ativas}</span>
            <span className="text-xs text-slate-500">de {kpis.total} páginas</span>
          </div>
        </div>
        <div className="p-4 rounded-2xl bg-white dark:bg-[#070b18] border border-slate-200/80 dark:border-white/10 shadow-sm">
          <span className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            Visitas em LPs
          </span>
          <div className="mt-1.5 text-lg xl:text-[22px] font-extrabold text-[#0086CD] dark:text-[#88D1F5] tabular-nums">
            {kpis.visitas.toLocaleString("pt-BR")}
          </div>
        </div>
        <div className="p-4 rounded-2xl bg-white dark:bg-[#070b18] border border-slate-200/80 dark:border-white/10 shadow-sm">
          <span className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            Cliques de Conversão
          </span>
          <div className="mt-1.5 text-lg xl:text-[22px] font-extrabold text-emerald-600 dark:text-emerald-400 tabular-nums">
            {kpis.conversoes.toLocaleString("pt-BR")}
          </div>
        </div>
        <div className="p-4 rounded-2xl bg-white dark:bg-[#070b18] border border-slate-200/80 dark:border-white/10 shadow-sm">
          <span className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            Taxa Média CRO
          </span>
          <div className="mt-1.5 text-lg xl:text-[22px] font-extrabold text-[#E40521] dark:text-red-400 tabular-nums">
            {kpis.taxa}%
          </div>
        </div>
      </div>

      {/* Filtros adicionais (Status & Mídia) */}
      <div className="mb-4 flex flex-wrap items-center gap-3">
        <select
          value={filtroStatus}
          onChange={(e) => setFiltroStatus(e.target.value as any)}
          className="rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#070b18] px-3.5 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200"
        >
          <option value="todos">Status: Todos</option>
          <option value="ativo">Somente Ativas</option>
          <option value="inativo">Somente Inativas</option>
        </select>

        <select
          value={filtroMidia}
          onChange={(e) => setFiltroMidia(e.target.value)}
          className="rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#070b18] px-3.5 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200"
        >
          <option value="todos">Mídia: Todas</option>
          <option value="banner">Banner Promocional</option>
          <option value="youtube">Vídeo YouTube</option>
          <option value="instagram_reels">Instagram Reels</option>
          <option value="x">Post / Vídeo X</option>
          <option value="nenhuma">Sem Mídia</option>
        </select>
      </div>

      <ListaAdmin
        titulo="Landing Pages (CRO & Vendas)"
        descricao="Crie páginas de alta conversão com vídeo (YouTube, Reels, X) ou banner vinculadas aos planos da Intervia"
        acao={<Botao onClick={abrirModalNovo}>+ Nova Landing Page</Botao>}
        colunas={[
          {
            rotulo: "Campanha / Slug",
            render: (lp) => (
              <div className="flex items-center gap-3">
                {lp.midiaTipo === "banner" && lp.bannerPath ? (
                  <img
                    src={lp.bannerPath.startsWith("/uploads/") ? `${obterUrlApi().replace(/\/api$/, "")}${lp.bannerPath}` : lp.bannerPath}
                    alt={lp.titulo}
                    className="w-12 h-12 rounded-xl object-cover border border-slate-200 dark:border-white/10 shrink-0"
                  />
                ) : (
                  <div className="w-12 h-12 rounded-xl bg-[#283583]/10 dark:bg-[#88D1F5]/15 flex items-center justify-center text-xs font-bold text-[#283583] dark:text-[#88D1F5] shrink-0">
                    {lp.midiaTipo === "youtube" ? "YT" : lp.midiaTipo === "instagram_reels" ? "IG" : lp.midiaTipo === "x" ? "X" : "LP"}
                  </div>
                )}
                <div>
                  <div className="font-semibold text-slate-900 dark:text-white line-clamp-1">{lp.titulo}</div>
                  <div className="mt-0.5 flex flex-wrap items-center gap-2">
                    <span className="text-xs font-mono text-slate-500">/lp/{lp.slug}</span>
                    <a
                      href={`/lp/${lp.slug}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-xs font-semibold text-[#0086CD] hover:underline"
                    >
                      Abrir Landing Page ↗
                    </a>
                  </div>
                </div>
              </div>
            ),
          },
          {
            rotulo: "Mídia / Nicho",
            render: (lp) => {
              const badgeM = LABELS_MIDIA[lp.midiaTipo || "banner"] || LABELS_MIDIA.banner;
              return (
                <div className="space-y-1">
                  <Badge variante={badgeM.variante}>{badgeM.texto}</Badge>
                  <div className="text-xs text-slate-500 dark:text-slate-400">
                    {lp.categoriaPlanos?.nome || "Planos em Destaque"}
                  </div>
                </div>
              );
            },
          },
          {
            rotulo: "Performance CRO",
            render: (lp) => (
              <div className="text-xs font-mono text-slate-700 dark:text-slate-300">
                <div>{lp.totalVisitas} visitas · {lp.totalConversoes} leads</div>
                <div className="text-emerald-600 dark:text-emerald-400 font-bold">{lp.taxaConversao}% conv.</div>
              </div>
            ),
          },
          {
            rotulo: "Status",
            render: (lp) => (
              <button type="button" onClick={() => alternarStatus(lp)} title="Clique para alternar status">
                {lp.ativo ? <Badge variante="sucesso">Ativo</Badge> : <Badge variante="erro">Inativo</Badge>}
              </button>
            ),
          },
          {
            rotulo: "Ações",
            alinhamento: "direita",
            render: (lp) => (
              <div className="flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => abrirModalEditar(lp)}
                  className="text-primary-600 dark:text-primary-400 hover:underline font-medium text-sm"
                >
                  Editar
                </button>
                <button
                  type="button"
                  onClick={() => clonarCampanha(lp)}
                  className="text-slate-500 hover:text-slate-800 dark:hover:text-white font-medium text-sm"
                >
                  Clonar
                </button>
                <button
                  type="button"
                  onClick={() => setExcluindo(lp)}
                  className="text-red-500 hover:text-red-400 font-medium text-sm"
                >
                  Excluir
                </button>
              </div>
            ),
          },
        ]}
        itens={lpsFiltradas}
        chaveItem={(lp) => lp.id}
        carregando={carregando}
        erro={erroLista}
        busca={busca}
        placeholderBusca="Buscar Landing Pages por título, slug ou categoria..."
        aoBuscar={setBusca}
        aoTentarNovamente={carregarDados}
        iconeVazio={<IconeFoguete className="w-12 h-12 text-slate-400" />}
        textoVazio="Nenhuma Landing Page cadastrada"
        descricaoVazia={'Clique em "+ Nova Landing Page" para criar sua primeira campanha.'}
        textoVazioBusca="Nenhuma Landing Page encontrada"
        descricaoVaziaBusca="Tente ajustar a busca ou os filtros."
      />
      </>
      ) : (
        /* Tela Cheia de Criação / Edição de Landing Page */
        <AdminFormScreen
          titulo={editandoId ? "Editar Landing Page" : "Nova Landing Page de Alta Conversão"}
          badge={editandoId ? `ID #${editandoId}` : "Nova LP"}
          subtitulo={
            form.slug ? (
              <>
                URL pública: <code className="text-[#0086CD] dark:text-[#88D1F5] font-semibold">/lp/{form.slug}</code>
              </>
            ) : (
              "Configure Headline, Mídia Hero (Banner, YouTube, Reels ou X), Planos vinculados, Benefícios e FAQ."
            )
          }
          aoVoltar={() => setModalAberto(false)}
          larguraMax="max-w-6xl"
          acaoTopo={
            editandoId && form.slug ? (
              <a
                href={`/lp/${form.slug}`}
                target="_blank"
                rel="noopener noreferrer"
                className="btn-secundario btn-sm !rounded-xl inline-flex items-center gap-1.5"
              >
                Ver Landing Page ↗
              </a>
            ) : undefined
          }
        >
            <form onSubmit={salvarLandingPage} className="space-y-6">
              {/* Bloco 1: Identidade & Oferta */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-bold uppercase text-slate-600 dark:text-slate-300 mb-1">
                    Headline Principal *
                  </label>
                  <input
                    required
                    minLength={5}
                    value={form.titulo}
                    onChange={(e) => setForm({ ...form, titulo: e.target.value })}
                    placeholder="Ex.: Fibra Ultra Intervia: Até 900MB com InterviaTV + HBO Max"
                    className="w-full rounded-xl border border-slate-300 dark:border-white/15 bg-white dark:bg-white/[0.03] px-3.5 py-2.5 text-sm"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-xs font-bold uppercase text-slate-600 dark:text-slate-300 mb-1">
                    Subheadline (Proposta de Valor)
                  </label>
                  <textarea
                    rows={2}
                    value={form.subtitulo}
                    onChange={(e) => setForm({ ...form, subtitulo: e.target.value })}
                    placeholder="Explique claramente o benefício da oferta..."
                    className="w-full rounded-xl border border-slate-300 dark:border-white/15 bg-white dark:bg-white/[0.03] px-3.5 py-2 text-sm"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase text-slate-600 dark:text-slate-300 mb-1">
                    Slug da URL (/lp/...)
                  </label>
                  <input
                    value={form.slug}
                    onChange={(e) => setForm({ ...form, slug: e.target.value })}
                    placeholder="gerado-automaticamente-se-vazio"
                    className="w-full rounded-xl border border-slate-300 dark:border-white/15 bg-white dark:bg-white/[0.03] px-3.5 py-2 text-sm font-mono"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase text-slate-600 dark:text-slate-300 mb-1">
                    Categoria de Planos Exibidos na LP
                  </label>
                  <select
                    value={form.categoriaPlanosId}
                    onChange={(e) => setForm({ ...form, categoriaPlanosId: e.target.value })}
                    className="w-full rounded-xl border border-slate-300 dark:border-white/15 bg-white dark:bg-[#0b1021] px-3.5 py-2 text-sm"
                  >
                    <option value="">Planos em Destaque (Geral)</option>
                    {categorias.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.nome}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase text-slate-600 dark:text-slate-300 mb-1">
                    Badge de Destaque no Topo
                  </label>
                  <input
                    value={form.badgeTopo}
                    onChange={(e) => setForm({ ...form, badgeTopo: e.target.value })}
                    className="w-full rounded-xl border border-slate-300 dark:border-white/15 bg-white dark:bg-white/[0.03] px-3.5 py-2 text-sm"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase text-slate-600 dark:text-slate-300 mb-1">
                    Cor do Selo
                  </label>
                  <div className="flex items-center gap-2">
                    {["#E40521", "#283583", "#0086CD"].map((cor) => (
                      <button
                        key={cor}
                        type="button"
                        onClick={() => setForm({ ...form, corSelo: cor })}
                        style={{ backgroundColor: cor }}
                        className={`h-8 w-8 rounded-full border-2 ${
                          form.corSelo === cor ? "border-slate-900 scale-110" : "border-white shadow"
                        }`}
                      />
                    ))}
                  </div>
                </div>
              </div>

              {/* Bloco 2: Mídia Dinâmica Condicional + Preview em Tempo Real */}
              <div className="rounded-2xl border border-slate-200 dark:border-white/10 p-4 bg-slate-50/70 dark:bg-white/[0.02] space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-bold uppercase tracking-wider text-[#283583] dark:text-[#88D1F5]">
                    Mídia Principal (Hero Media)
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    {(
                      [
                        { id: "banner", label: "Banner Imagem" },
                        { id: "youtube", label: "Vídeo YouTube" },
                        { id: "instagram_reels", label: "Instagram Reels (9:16)" },
                        { id: "x", label: "Post / Vídeo X" },
                        { id: "nenhuma", label: "Sem Mídia" },
                      ] as { id: TipoMidia; label: string }[]
                    ).map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => setForm({ ...form, midiaTipo: opt.id })}
                        className={`rounded-full px-3 py-1.5 text-xs font-bold transition-colors ${
                          form.midiaTipo === opt.id
                            ? "bg-[#283583] text-white"
                            : "bg-white dark:bg-[#0b1021] text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-white/10"
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
                  <div className="lg:col-span-7 space-y-3">
                    {form.midiaTipo === "banner" && (
                      <>
                        <div className="flex gap-2">
                          <input
                            value={form.bannerPath}
                            onChange={(e) => setForm({ ...form, bannerPath: e.target.value })}
                            placeholder="/assets/images/planos/fibra-ultra.webp"
                            className="flex-1 rounded-xl border border-slate-300 dark:border-white/15 bg-white dark:bg-[#0b1021] px-3 py-2 text-xs"
                          />
                          <label className="cursor-pointer rounded-xl bg-[#283583] hover:bg-[#1e2866] px-4 py-2 text-xs font-bold text-white shrink-0">
                            {enviandoBanner ? "Enviando..." : "Upload Banner"}
                            <input
                              type="file"
                              accept="image/png,image/jpeg,image/webp"
                              className="hidden"
                              onChange={(e) => handleUploadBanner(e.target.files?.[0] || null)}
                            />
                          </label>
                        </div>
                        <div className="grid grid-cols-4 sm:grid-cols-7 gap-1.5">
                          {IMAGENS_OFICIAIS.map((img) => (
                            <button
                              key={img.path}
                              type="button"
                              onClick={() => setForm({ ...form, bannerPath: img.path })}
                              className={`rounded-lg p-1 border text-center ${
                                form.bannerPath === img.path
                                  ? "border-[#E40521] ring-2 ring-[#E40521]/25"
                                  : "border-slate-200 dark:border-white/10"
                              }`}
                            >
                              <img src={img.path} alt={img.label} className="w-full aspect-square object-cover rounded" />
                            </button>
                          ))}
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                          <input
                            value={form.bannerAlt}
                            onChange={(e) => setForm({ ...form, bannerAlt: e.target.value })}
                            placeholder="Texto alternativo (SEO / Acessibilidade)"
                            className="rounded-xl border border-slate-300 dark:border-white/15 bg-white dark:bg-[#0b1021] px-3 py-2 text-xs"
                          />
                          <input
                            value={form.bannerLink}
                            onChange={(e) => setForm({ ...form, bannerLink: e.target.value })}
                            placeholder="Link ao clicar no banner (ex.: #planos-oferta)"
                            className="rounded-xl border border-slate-300 dark:border-white/15 bg-white dark:bg-[#0b1021] px-3 py-2 text-xs"
                          />
                        </div>
                      </>
                    )}

                    {(form.midiaTipo === "youtube" ||
                      form.midiaTipo === "instagram_reels" ||
                      form.midiaTipo === "x") && (
                      <div className="space-y-2">
                        <label className="block text-xs font-bold text-slate-700 dark:text-slate-200">
                          {form.midiaTipo === "youtube" && "URL do Vídeo do YouTube (watch?v=, youtu.be/ ou shorts/)"}
                          {form.midiaTipo === "instagram_reels" && "URL do Instagram Reel (https://www.instagram.com/reel/...)"}
                          {form.midiaTipo === "x" && "URL do Post / Vídeo do X (https://x.com/usuario/status/...)"}
                        </label>
                        <input
                          value={form.midiaUrl}
                          onChange={(e) => setForm({ ...form, midiaUrl: e.target.value })}
                          placeholder={
                            form.midiaTipo === "youtube"
                              ? "https://www.youtube.com/watch?v=..."
                              : form.midiaTipo === "instagram_reels"
                              ? "https://www.instagram.com/reel/CODIGO/"
                              : "https://x.com/intervia/status/1234567890"
                          }
                          className="w-full rounded-xl border border-slate-300 dark:border-white/15 bg-white dark:bg-[#0b1021] px-3.5 py-2.5 text-sm"
                        />
                        <p className="text-[11px] text-slate-500">
                          Validação Zero Trust (MediaEmbedService): apenas domínios oficiais autorizados. Nunca cole &lt;iframe&gt; ou &lt;script&gt;.
                        </p>
                      </div>
                    )}

                    {form.midiaTipo === "nenhuma" && (
                      <p className="text-xs text-slate-500">
                        A Landing Page exibirá uma composição tipográfica limpa e focada em conversão com os cards de planos.
                      </p>
                    )}
                  </div>

                  {/* Preview em Tempo Real */}
                  <div className="lg:col-span-5 rounded-2xl border border-dashed border-slate-300 dark:border-white/15 bg-white dark:bg-[#0b1021] p-3 flex items-center justify-center min-h-[190px]">
                    {previewMidia.valido && previewMidia.embedUrl ? (
                      form.midiaTipo === "banner" ? (
                        <img
                          src={previewMidia.embedUrl}
                          alt="Preview Banner"
                          className="max-h-52 rounded-xl object-contain"
                        />
                      ) : (
                        <iframe
                          src={previewMidia.embedUrl}
                          title="Preview de Mídia"
                          className={
                            previewMidia.proporcao === "9:16"
                              ? "w-[180px] aspect-[9/16] rounded-xl border-0"
                              : "w-full aspect-video rounded-xl border-0"
                          }
                          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                          allowFullScreen
                        />
                      )
                    ) : (
                      <span className="text-xs text-slate-400 text-center px-4">
                        {previewMidia.dica || "Pré-visualização em tempo real da mídia"}
                      </span>
                    )}
                  </div>
                </div>
              </div>

              {/* Bloco 3: CTA, WhatsApp & Urgência */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold uppercase text-slate-600 dark:text-slate-300 mb-1">
                    Texto do Botão CTA Principal *
                  </label>
                  <input
                    required
                    value={form.textoCta}
                    onChange={(e) => setForm({ ...form, textoCta: e.target.value })}
                    className="w-full rounded-xl border border-slate-300 dark:border-white/15 bg-white dark:bg-white/[0.03] px-3.5 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold uppercase text-slate-600 dark:text-slate-300 mb-1">
                    Faixa de Urgência / Garantia
                  </label>
                  <input
                    value={form.textoUrgencia}
                    onChange={(e) => setForm({ ...form, textoUrgencia: e.target.value })}
                    className="w-full rounded-xl border border-slate-300 dark:border-white/15 bg-white dark:bg-white/[0.03] px-3.5 py-2 text-sm"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-xs font-bold uppercase text-slate-600 dark:text-slate-300 mb-1">
                    Mensagem Pré-preenchida do WhatsApp (66) 9 8413-0316
                  </label>
                  <input
                    value={form.whatsappMensagem}
                    onChange={(e) => setForm({ ...form, whatsappMensagem: e.target.value })}
                    className="w-full rounded-xl border border-slate-300 dark:border-white/15 bg-white dark:bg-white/[0.03] px-3.5 py-2 text-sm"
                  />
                </div>
              </div>

              {/* Bloco 4: Benefícios Dinâmicos + FAQ Dinâmico */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                <div className="rounded-2xl border border-slate-200 dark:border-white/10 p-4 space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold uppercase text-[#283583] dark:text-[#88D1F5]">
                      Benefícios / Diferenciais
                    </span>
                    <button
                      type="button"
                      onClick={() => setDiferenciais([...diferenciais, { icone: "Zap", titulo: "", descricao: "" }])}
                      className="text-xs font-bold text-[#0086CD] hover:underline"
                    >
                      + Adicionar
                    </button>
                  </div>
                  {diferenciais.map((dif, idx) => (
                    <div key={idx} className="rounded-xl border border-slate-200 dark:border-white/10 p-2.5 space-y-1.5">
                      <div className="flex gap-2">
                        <input
                          value={dif.titulo}
                          onChange={(e) => {
                            const copy = [...diferenciais];
                            copy[idx] = { ...copy[idx], titulo: e.target.value };
                            setDiferenciais(copy);
                          }}
                          placeholder="Título do diferencial"
                          className="flex-1 rounded-lg border border-slate-200 dark:border-white/10 px-2.5 py-1.5 text-xs"
                        />
                        <button
                          type="button"
                          onClick={() => setDiferenciais(diferenciais.filter((_, i) => i !== idx))}
                          className="text-xs font-bold text-red-500 px-2"
                        >
                          ×
                        </button>
                      </div>
                      <input
                        value={dif.descricao}
                        onChange={(e) => {
                          const copy = [...diferenciais];
                          copy[idx] = { ...copy[idx], descricao: e.target.value };
                          setDiferenciais(copy);
                        }}
                        placeholder="Descrição curta..."
                        className="w-full rounded-lg border border-slate-200 dark:border-white/10 px-2.5 py-1.5 text-xs"
                      />
                    </div>
                  ))}
                </div>

                <div className="rounded-2xl border border-slate-200 dark:border-white/10 p-4 space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold uppercase text-[#283583] dark:text-[#88D1F5]">
                      FAQ Rápido da Campanha
                    </span>
                    <button
                      type="button"
                      onClick={() => setFaqs([...faqs, { pergunta: "", resposta: "" }])}
                      className="text-xs font-bold text-[#0086CD] hover:underline"
                    >
                      + Adicionar
                    </button>
                  </div>
                  {faqs.map((faq, idx) => (
                    <div key={idx} className="rounded-xl border border-slate-200 dark:border-white/10 p-2.5 space-y-1.5">
                      <div className="flex gap-2">
                        <input
                          value={faq.pergunta}
                          onChange={(e) => {
                            const copy = [...faqs];
                            copy[idx] = { ...copy[idx], pergunta: e.target.value };
                            setFaqs(copy);
                          }}
                          placeholder="Pergunta frequente"
                          className="flex-1 rounded-lg border border-slate-200 dark:border-white/10 px-2.5 py-1.5 text-xs"
                        />
                        <button
                          type="button"
                          onClick={() => setFaqs(faqs.filter((_, i) => i !== idx))}
                          className="text-xs font-bold text-red-500 px-2"
                        >
                          ×
                        </button>
                      </div>
                      <input
                        value={faq.resposta}
                        onChange={(e) => {
                          const copy = [...faqs];
                          copy[idx] = { ...copy[idx], resposta: e.target.value };
                          setFaqs(copy);
                        }}
                        placeholder="Resposta direta..."
                        className="w-full rounded-lg border border-slate-200 dark:border-white/10 px-2.5 py-1.5 text-xs"
                      />
                    </div>
                  ))}
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-4 pt-4 border-t border-slate-200 dark:border-white/10">
                <label className="inline-flex items-center gap-2 text-sm font-semibold cursor-pointer">
                  <input
                    type="checkbox"
                    checked={form.ativo}
                    onChange={(e) => setForm({ ...form, ativo: e.target.checked })}
                    className="h-4 w-4 rounded accent-[#283583]"
                  />
                  Campanha ativa e publicada
                </label>

                <div className="flex flex-col-reverse sm:flex-row items-stretch sm:items-center gap-3 w-full sm:w-auto">
                  <Botao type="button" variante="secundario" onClick={() => setModalAberto(false)}>
                    Cancelar
                  </Botao>
                  <Botao type="submit" carregando={salvando}>
                    {editandoId ? "Salvar Alterações" : "Publicar Landing Page"}
                  </Botao>
                </div>
              </div>
            </form>
        </AdminFormScreen>
      )}

      {/* Modal de Exclusão Padrão */}
      <Modal
        aberto={!!excluindo}
        titulo="Excluir Landing Page"
        descricao={`Tem certeza que deseja excluir "${excluindo?.titulo}" (/lp/${excluindo?.slug})?`}
        aoFechar={() => setExcluindo(null)}
        aoConfirmar={confirmarExclusao}
        textoConfirmar="Excluir"
        perigo
        carregando={excluindoRegistro}
      />
    </AdminLayout>
  );
}
