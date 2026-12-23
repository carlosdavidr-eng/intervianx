"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import AdminLayout from "@/componentes/AdminLayout";
import CabecalhoPagina from "@/componentes/admin/CabecalhoPagina";
import AdminMobileCard from "@/componentes/admin/AdminMobileCard";
import AdminFormScreen from "@/componentes/admin/AdminFormScreen";
import Botao from "@/componentes/ui/botao";
import { obterUrlApi } from "@/lib/api";

interface CategoriaPlano {
  id: number;
  nome: string;
  slug: string;
  descricao: string | null;
  tecnologia: string;
  publicoAlvo: string;
  ordemExibicao: number;
  ativo: boolean;
  _count?: { planos: number };
}

interface PlanoAdmin {
  id: number;
  categoriaId: number;
  categoria: {
    id: number;
    nome: string;
    slug: string;
    tecnologia: string;
    publicoAlvo: string;
  };
  nome: string;
  slug: string;
  velocidadeMbps: number;
  velocidadeLabel: string;
  tecnologia: "fibra" | "radio" | "airgrid";
  publicoAlvo: "residencial" | "pequena_empresa" | "grande_empresa" | "chacara" | "fazenda";
  precoMensal: number;
  precoFormatado: string;
  exibirPreco: boolean;
  beneficios: string[];
  observacao: string | null;
  imagemPath: string;
  destaque: boolean;
  ordemExibicao: number;
  ativo: boolean;
  whatsappUrl: string;
}

interface FormularioPlano {
  id?: number;
  categoriaId: number;
  nome: string;
  slug: string;
  velocidadeMbps: number;
  velocidadeLabel: string;
  tecnologia: "fibra" | "radio" | "airgrid";
  publicoAlvo: "residencial" | "pequena_empresa" | "grande_empresa" | "chacara" | "fazenda";
  precoMensal: string;
  exibirPreco: boolean;
  beneficios: string[];
  observacao: string;
  imagemPath: string;
  destaque: boolean;
  ordemExibicao: number;
  ativo: boolean;
}

const BENEFICIOS_RAPIDOS = [
  "InterviaTV incluso",
  "HBO Max incluso",
  "Roteador em comodato",
  "100% Fibra Óptica FTTH",
  "Instalação de pontos via rádio",
  "Montagem de torres de acesso",
  "Suporte técnico local",
  "Suporte corporativo prioritário",
];

const IMAGENS_PADRAO_INTERVIA = [
  { label: "Fibra Ultra", path: "/assets/images/planos/fibra-ultra.webp" },
  { label: "Residencial / PME", path: "/assets/images/planos/residencial-pme.webp" },
  { label: "Empresarial", path: "/assets/images/planos/empresarial-grande-porte.webp" },
  { label: "Chácara Fibra", path: "/assets/images/planos/chacara-fibra.webp" },
  { label: "Fazenda Fibra", path: "/assets/images/planos/fazenda-fibra.webp" },
  { label: "Chácara Rádio", path: "/assets/images/planos/chacara-radio.webp" },
  { label: "Fazenda AirGrid", path: "/assets/images/planos/fazenda-radio-airgrid.webp" },
];

const LABELS_TECNOLOGIA: Record<string, string> = {
  fibra: "Fibra Óptica",
  radio: "Via Rádio",
  airgrid: "Rádio / AirGrid",
};

const LABELS_PUBLICO: Record<string, string> = {
  residencial: "Residencial",
  pequena_empresa: "Residencial / PME",
  grande_empresa: "Empresarial Grande Porte",
  chacara: "Chácara",
  fazenda: "Fazenda",
};

function resolverUrlImagem(caminho: string, urlApi: string): string {
  if (!caminho) return "/assets/images/planos/residencial-pme.webp";
  if (caminho.startsWith("http://") || caminho.startsWith("https://")) return caminho;
  if (caminho.startsWith("/uploads/")) {
    const base = urlApi.replace(/\/api\/?$/, "");
    return `${base}${caminho}`;
  }
  return caminho;
}

export default function AdminPlanosServicosPage() {
  const [planos, setPlanos] = useState<PlanoAdmin[]>([]);
  const [categorias, setCategorias] = useState<CategoriaPlano[]>([]);
  const [carregando, setCarregando] = useState(true);
  const [salvando, setSalvando] = useState(false);
  const [enviandoImagem, setEnviandoImagem] = useState(false);

  // Filtros
  const [busca, setBusca] = useState("");
  const [filtroCategoria, setFiltroCategoria] = useState("todos");
  const [filtroTecnologia, setFiltroTecnologia] = useState("todos");
  const [filtroStatus, setFiltroStatus] = useState<"todos" | "ativo" | "inativo">("todos");

  // Modal CRUD & Exclusão
  const [modalAberto, setModalAberto] = useState(false);
  const [novoBeneficioTexto, setNovoBeneficioTexto] = useState("");
  const [planoParaExcluir, setPlanoParaExcluir] = useState<PlanoAdmin | null>(null);
  const [toast, setToast] = useState<{ tipo: "sucesso" | "erro"; texto: string } | null>(null);

  const [form, setForm] = useState<FormularioPlano>({
    categoriaId: 1,
    nome: "",
    slug: "",
    velocidadeMbps: 600,
    velocidadeLabel: "600MB",
    tecnologia: "fibra",
    publicoAlvo: "residencial",
    precoMensal: "109.00",
    exibirPreco: false,
    beneficios: ["Roteador em comodato", "100% Fibra Óptica FTTH"],
    observacao: "",
    imagemPath: "/assets/images/planos/residencial-pme.webp",
    destaque: false,
    ordemExibicao: 0,
    ativo: true,
  });

  const urlApi = useMemo(() => obterUrlApi(), []);

  const mostrarToast = useCallback((tipo: "sucesso" | "erro", texto: string) => {
    setToast({ tipo, texto });
    setTimeout(() => {
      setToast((atual) => (atual?.texto === texto ? null : atual));
    }, 4500);
  }, []);

  const obterHeadersAuth = useCallback(() => {
    const token = typeof window !== "undefined" ? localStorage.getItem("token") : null;
    return {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    };
  }, []);

  const carregarDados = useCallback(async () => {
    setCarregando(true);
    try {
      const headers = obterHeadersAuth();
      const [resPlanos, resCats] = await Promise.all([
        fetch(`${urlApi}/admin/planos-servicos`, { headers }),
        fetch(`${urlApi}/admin/planos-servicos/categorias`, { headers }),
      ]);

      const jsonPlanos = await resPlanos.json();
      const jsonCats = await resCats.json();

      if (resPlanos.ok && jsonPlanos.sucesso) {
        setPlanos(jsonPlanos.dados || []);
      } else {
        mostrarToast("erro", jsonPlanos?.erro?.mensagem || "Erro ao carregar planos.");
      }

      if (resCats.ok && jsonCats.sucesso) {
        setCategorias(jsonCats.dados || []);
      }
    } catch {
      mostrarToast("erro", "Falha de conexão com a API de Planos e Serviços.");
    } finally {
      setCarregando(false);
    }
  }, [obterHeadersAuth, mostrarToast, urlApi]);

  useEffect(() => {
    carregarDados();
  }, [carregarDados]);

  const planosFiltrados = useMemo(() => {
    return planos.filter((p) => {
      if (filtroCategoria !== "todos" && p.categoria.slug !== filtroCategoria) return false;
      if (filtroTecnologia !== "todos" && p.tecnologia !== filtroTecnologia) return false;
      if (filtroStatus === "ativo" && !p.ativo) return false;
      if (filtroStatus === "inativo" && p.ativo) return false;
      if (busca.trim()) {
        const termo = busca.toLowerCase();
        const bate =
          p.nome.toLowerCase().includes(termo) ||
          p.velocidadeLabel.toLowerCase().includes(termo) ||
          p.categoria.nome.toLowerCase().includes(termo) ||
          p.beneficios.some((b) => b.toLowerCase().includes(termo));
        if (!bate) return false;
      }
      return true;
    });
  }, [planos, filtroCategoria, filtroTecnologia, filtroStatus, busca]);

  const kpis = useMemo(() => {
    return {
      total: planos.length,
      ativos: planos.filter((p) => p.ativo).length,
      destaques: planos.filter((p) => p.destaque).length,
      categorias: categorias.length,
    };
  }, [planos, categorias]);

  const abrirModalNovo = () => {
    const primeiraCat = categorias[0];
    setForm({
      categoriaId: primeiraCat?.id || 1,
      nome: "",
      slug: "",
      velocidadeMbps: 600,
      velocidadeLabel: "600MB",
      tecnologia: (primeiraCat?.tecnologia as FormularioPlano["tecnologia"]) || "fibra",
      publicoAlvo: (primeiraCat?.publicoAlvo as FormularioPlano["publicoAlvo"]) || "residencial",
      precoMensal: "109.00",
      exibirPreco: false,
      beneficios: ["Roteador em comodato", "100% Fibra Óptica FTTH"],
      observacao: "",
      imagemPath: "/assets/images/planos/residencial-pme.webp",
      destaque: false,
      ordemExibicao: planos.length + 1,
      ativo: true,
    });
    setNovoBeneficioTexto("");
    setModalAberto(true);
  };

  const abrirModalEdicao = (plano: PlanoAdmin) => {
    setForm({
      id: plano.id,
      categoriaId: plano.categoriaId,
      nome: plano.nome,
      slug: plano.slug,
      velocidadeMbps: plano.velocidadeMbps,
      velocidadeLabel: plano.velocidadeLabel,
      tecnologia: plano.tecnologia,
      publicoAlvo: plano.publicoAlvo,
      precoMensal: plano.precoMensal.toFixed(2),
      exibirPreco: Boolean(plano.exibirPreco),
      beneficios: [...plano.beneficios],
      observacao: plano.observacao || "",
      imagemPath: plano.imagemPath || "/assets/images/planos/residencial-pme.webp",
      destaque: plano.destaque,
      ordemExibicao: plano.ordemExibicao,
      ativo: plano.ativo,
    });
    setNovoBeneficioTexto("");
    setModalAberto(true);
  };

  const toggleBeneficioRapido = (beneficio: string) => {
    setForm((prev) => {
      const existe = prev.beneficios.includes(beneficio);
      return {
        ...prev,
        beneficios: existe
          ? prev.beneficios.filter((b) => b !== beneficio)
          : [...prev.beneficios, beneficio],
      };
    });
  };

  const adicionarBeneficioCustomizado = () => {
    const limpo = novoBeneficioTexto.trim();
    if (!limpo) return;
    if (!form.beneficios.includes(limpo)) {
      setForm((prev) => ({ ...prev, beneficios: [...prev.beneficios, limpo] }));
    }
    setNovoBeneficioTexto("");
  };

  const handleUploadImagem = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const arquivo = e.target.files?.[0];
    if (!arquivo) return;
    if (arquivo.size > 5 * 1024 * 1024) {
      mostrarToast("erro", "A imagem deve ter no máximo 5 MB.");
      return;
    }

    setEnviandoImagem(true);
    try {
      const base64 = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result || ""));
        reader.onerror = () => reject(new Error("Falha ao ler arquivo."));
        reader.readAsDataURL(arquivo);
      });

      const res = await fetch(`${urlApi}/admin/planos-servicos/upload-imagem`, {
        method: "POST",
        headers: obterHeadersAuth(),
        body: JSON.stringify({
          imagemBase64: base64,
          nomeOriginal: arquivo.name,
        }),
      });
      const json = await res.json();
      if (res.ok && json.sucesso && json.dados?.caminho) {
        setForm((prev) => ({ ...prev, imagemPath: json.dados.caminho }));
        mostrarToast("sucesso", "Imagem validada e enviada com sucesso.");
      } else {
        mostrarToast("erro", json?.erro?.mensagem || "Formato de imagem rejeitado pelo servidor.");
      }
    } catch {
      mostrarToast("erro", "Erro ao fazer upload da imagem.");
    } finally {
      setEnviandoImagem(false);
      e.target.value = "";
    }
  };

  const salvarPlano = async (e: React.FormEvent) => {
    e.preventDefault();
    setSalvando(true);
    try {
      const precoNum = Number(String(form.precoMensal).replace(",", "."));
      if (Number.isNaN(precoNum) || precoNum < 0) {
        mostrarToast("erro", "Informe um preço mensal válido maior ou igual a zero.");
        setSalvando(false);
        return;
      }

      const payload = {
        categoriaId: Number(form.categoriaId),
        nome: form.nome.trim(),
        slug: form.slug.trim() || undefined,
        velocidadeMbps: Number(form.velocidadeMbps),
        velocidadeLabel: form.velocidadeLabel.trim() || `${form.velocidadeMbps}MB`,
        tecnologia: form.tecnologia,
        publicoAlvo: form.publicoAlvo,
        precoMensal: precoNum,
        exibirPreco: form.exibirPreco,
        beneficios: form.beneficios,
        observacao: form.observacao.trim() || null,
        imagemPath: form.imagemPath.trim(),
        destaque: form.destaque,
        ordemExibicao: Number(form.ordemExibicao),
        ativo: form.ativo,
      };

      const ehEdicao = Boolean(form.id);
      const endpoint = ehEdicao
        ? `${urlApi}/admin/planos-servicos/${form.id}`
        : `${urlApi}/admin/planos-servicos`;

      const res = await fetch(endpoint, {
        method: ehEdicao ? "PUT" : "POST",
        headers: obterHeadersAuth(),
        body: JSON.stringify(payload),
      });
      const json = await res.json();

      if (res.ok && json.sucesso) {
        mostrarToast("sucesso", ehEdicao ? "Plano atualizado com sucesso!" : "Plano cadastrado com sucesso!");
        setModalAberto(false);
        await carregarDados();
      } else {
        mostrarToast("erro", json?.erro?.mensagem || "Erro ao salvar plano.");
      }
    } catch {
      mostrarToast("erro", "Falha de comunicação ao salvar plano.");
    } finally {
      setSalvando(false);
    }
  };

  const alternarStatus = async (plano: PlanoAdmin) => {
    try {
      const res = await fetch(`${urlApi}/admin/planos-servicos/${plano.id}/status`, {
        method: "PATCH",
        headers: obterHeadersAuth(),
      });
      const json = await res.json();
      if (res.ok && json.sucesso) {
        setPlanos((prev) => prev.map((item) => (item.id === plano.id ? json.dados : item)));
        mostrarToast("sucesso", `Plano "${plano.nome}" ${json.dados.ativo ? "ativado" : "desativado"}.`);
      } else {
        mostrarToast("erro", json?.erro?.mensagem || "Não foi possível alterar o status.");
      }
    } catch {
      mostrarToast("erro", "Erro ao alternar status.");
    }
  };

  const alternarDestaque = async (plano: PlanoAdmin) => {
    try {
      const res = await fetch(`${urlApi}/admin/planos-servicos/${plano.id}/destaque`, {
        method: "PATCH",
        headers: obterHeadersAuth(),
      });
      const json = await res.json();
      if (res.ok && json.sucesso) {
        setPlanos((prev) => prev.map((item) => (item.id === plano.id ? json.dados : item)));
        mostrarToast("sucesso", `Destaque de "${plano.nome}" atualizado.`);
      } else {
        mostrarToast("erro", json?.erro?.mensagem || "Não foi possível alterar destaque.");
      }
    } catch {
      mostrarToast("erro", "Erro ao alternar destaque.");
    }
  };

  const alternarExibirPreco = async (plano: PlanoAdmin) => {
    try {
      const res = await fetch(`${urlApi}/admin/planos-servicos/${plano.id}/exibir-preco`, {
        method: "PATCH",
        headers: obterHeadersAuth(),
      });
      const json = await res.json();
      if (res.ok && json.sucesso) {
        setPlanos((prev) => prev.map((item) => (item.id === plano.id ? json.dados : item)));
        mostrarToast(
          "sucesso",
          json.dados.exibirPreco
            ? `Valor de "${plano.nome}" agora está visível no site.`
            : `Valor de "${plano.nome}" oculto (exibindo botão WhatsApp).`
        );
      } else {
        mostrarToast("erro", json?.erro?.mensagem || "Não foi possível alterar visibilidade do preço.");
      }
    } catch {
      mostrarToast("erro", "Erro ao alternar visibilidade do preço.");
    }
  };

  const definirExibirPrecoEmMassa = async (exibirPreco: boolean) => {
    try {
      const res = await fetch(`${urlApi}/admin/planos-servicos/exibir-preco-massa`, {
        method: "PATCH",
        headers: obterHeadersAuth(),
        body: JSON.stringify({ exibirPreco }),
      });
      const json = await res.json();
      if (res.ok && json.sucesso) {
        setPlanos((prev) => prev.map((item) => ({ ...item, exibirPreco })));
        mostrarToast("sucesso", json.mensagem || "Visibilidade de preços atualizada para todos os planos.");
      } else {
        mostrarToast("erro", json?.erro?.mensagem || "Erro ao atualizar preços em massa.");
      }
    } catch {
      mostrarToast("erro", "Falha ao atualizar visibilidade de preços em massa.");
    }
  };

  const confirmarExclusao = async () => {
    if (!planoParaExcluir) return;
    try {
      const res = await fetch(`${urlApi}/admin/planos-servicos/${planoParaExcluir.id}`, {
        method: "DELETE",
        headers: obterHeadersAuth(),
      });
      const json = await res.json();
      if (res.ok && json.sucesso) {
        mostrarToast("sucesso", `Plano "${planoParaExcluir.nome}" removido com sucesso.`);
        setPlanoParaExcluir(null);
        await carregarDados();
      } else {
        mostrarToast("erro", json?.erro?.mensagem || "Erro ao excluir plano.");
      }
    } catch {
      mostrarToast("erro", "Falha de conexão ao excluir plano.");
    }
  };

  return (
    <AdminLayout>
      <div className="space-y-6">
        {/* Toast Flutuante */}
        {toast && (
          <div
            role="status"
            className={`fixed top-5 right-5 z-50 rounded-2xl px-5 py-3.5 text-sm font-semibold shadow-xl border transition-all ${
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
        {/* Cabeçalho Padrão Spatial Glass 2026 */}
        <CabecalhoPagina
          titulo="Produtos e Serviços (Planos)"
          descricao="Gerencie os planos oficiais da Intervia (Fibra Ultra, Residencial/PME, Empresarial, Chácaras e Fazendas)"
          acao={
            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={() => definirExibirPrecoEmMassa(false)}
                className="rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0E152B] hover:border-[#25D366] px-3 py-2 text-xs font-bold text-slate-700 dark:text-slate-200 transition-colors"
                title="Oculta os valores de todos os planos e exibe o botão Contratar pelo WhatsApp"
              >
                Ocultar todos os preços
              </button>
              <button
                type="button"
                onClick={() => definirExibirPrecoEmMassa(true)}
                className="rounded-xl border border-emerald-300 dark:border-emerald-700 bg-emerald-50 dark:bg-emerald-500/10 hover:bg-emerald-100 px-3 py-2 text-xs font-bold text-emerald-800 dark:text-emerald-300 transition-colors"
                title="Exibe os valores mensais de todos os planos no site"
              >
                Exibir todos os preços
              </button>
              <Link href="/servicos" target="_blank">
                <Botao variante="secundario">Ver Vitrine ↗</Botao>
              </Link>
              <Botao onClick={abrirModalNovo}>+ Novo Plano</Botao>
            </div>
          }
        />

        {/* KPIs */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {[
            { label: "Total de Planos", valor: kpis.total, cor: "text-[#283583] dark:text-white" },
            { label: "Planos Ativos", valor: kpis.ativos, cor: "text-emerald-600 dark:text-emerald-400" },
            { label: "Em Destaque", valor: kpis.destaques, cor: "text-[#E40521] dark:text-red-400" },
            { label: "Categorias", valor: kpis.categorias, cor: "text-[#0086CD] dark:text-[#88D1F5]" },
          ].map((kpi) => (
            <div
              key={kpi.label}
              className="rounded-2xl border border-[#BDBCBC]/70 dark:border-slate-800 bg-white dark:bg-[#0E152B] p-4 shadow-sm"
            >
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                {kpi.label}
              </p>
              <p className={`mt-1 text-lg xl:text-[22px] font-bold tabular-nums ${kpi.cor}`}>{kpi.valor}</p>
            </div>
          ))}
        </div>

        {/* Barra de Filtros */}
        <div className="rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-[#0E152B] p-3.5 sm:p-4 shadow-sm grid grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-3">
          <input
            type="text"
            value={busca}
            onChange={(e) => setBusca(e.target.value)}
            placeholder="Buscar plano, velocidade ou benefício..."
            className="col-span-2 lg:col-span-1 w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-[#F8FAFC] dark:bg-[#070B19] px-3.5 py-2.5 text-sm text-[#4A4A49] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#283583]"
          />

          <select
            value={filtroCategoria}
            onChange={(e) => setFiltroCategoria(e.target.value)}
            className="col-span-2 sm:col-span-1 w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-[#F8FAFC] dark:bg-[#070B19] px-3 py-2.5 text-sm text-[#4A4A49] dark:text-white"
          >
            <option value="todos">Todas as Categorias</option>
            {categorias.map((c) => (
              <option key={c.id} value={c.slug}>
                {c.nome}
              </option>
            ))}
          </select>

          <select
            value={filtroTecnologia}
            onChange={(e) => setFiltroTecnologia(e.target.value)}
            className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-[#F8FAFC] dark:bg-[#070B19] px-3 py-2.5 text-sm text-[#4A4A49] dark:text-white"
          >
            <option value="todos">Tecnologias</option>
            <option value="fibra">Fibra Óptica</option>
            <option value="radio">Via Rádio</option>
            <option value="airgrid">Rádio / AirGrid</option>
          </select>

          <select
            value={filtroStatus}
            onChange={(e) => setFiltroStatus(e.target.value as "todos" | "ativo" | "inativo")}
            className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-[#F8FAFC] dark:bg-[#070B19] px-3 py-2.5 text-sm text-[#4A4A49] dark:text-white"
          >
            <option value="todos">Status</option>
            <option value="ativo">Ativos</option>
            <option value="inativo">Inativos</option>
          </select>
        </div>

        {/* Listagem Mobile UI/UX Pro Max (< 768px) */}
        <div className="md:hidden space-y-3.5">
          {carregando ? (
            <div className="rounded-[20px] border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-[#0E152B] p-8 text-center text-sm text-slate-500">
              Carregando catálogo oficial de planos...
            </div>
          ) : planosFiltrados.length === 0 ? (
            <div className="rounded-[20px] border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-[#0E152B] p-8 text-center text-sm text-slate-500">
              Nenhum plano encontrado com os filtros atuais.
            </div>
          ) : (
            planosFiltrados.map((plano) => (
              <AdminMobileCard
                key={plano.id}
                media={
                  <img
                    src={resolverUrlImagem(plano.imagemPath, urlApi)}
                    alt={plano.nome}
                    className="w-14 h-14 rounded-2xl object-cover ring-1 ring-slate-200/90 dark:ring-slate-700 bg-white shadow-sm"
                  />
                }
                titulo={plano.nome}
                codigo={`#${plano.ordemExibicao}`}
                subtitulo={`/${plano.slug}`}
                status={
                  <button
                    type="button"
                    onClick={() => alternarStatus(plano)}
                    className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-bold transition-colors ${
                      plano.ativo
                        ? "bg-emerald-50 text-emerald-700 border border-emerald-200 dark:bg-emerald-500/15 dark:text-emerald-300 dark:border-emerald-500/30"
                        : "bg-slate-100 text-slate-500 border border-slate-200 dark:bg-slate-800 dark:text-slate-400 dark:border-slate-700"
                    }`}
                  >
                    <span className={`w-1.5 h-1.5 rounded-full ${plano.ativo ? "bg-emerald-500" : "bg-slate-400"}`} />
                    {plano.ativo ? "Ativo" : "Inativo"}
                  </button>
                }
                metricas={[
                  {
                    label: "Velocidade",
                    value: plano.velocidadeLabel,
                    subValue: LABELS_TECNOLOGIA[plano.tecnologia] || plano.tecnologia,
                    destaque: "navy",
                  },
                  {
                    label: "Mensalidade",
                    value: plano.precoFormatado,
                    subValue: "por mês",
                    destaque: "sky",
                  },
                  {
                    label: "Categoria",
                    value: plano.categoria.nome,
                    subValue: LABELS_PUBLICO[plano.publicoAlvo] || plano.publicoAlvo,
                    span2: true,
                  },
                ]}
                badges={
                  plano.beneficios.length > 0 ? (
                    <>
                      {plano.beneficios.slice(0, 3).map((b) => (
                        <span
                          key={b}
                          className="inline-flex rounded-full bg-sky-50/90 dark:bg-sky-900/30 border border-sky-200/80 dark:border-sky-800 px-2.5 py-0.5 text-[11px] font-semibold text-[#0086CD] dark:text-[#88D1F5]"
                        >
                          {b}
                        </span>
                      ))}
                      {plano.beneficios.length > 3 && (
                        <span className="inline-flex rounded-full bg-slate-100 dark:bg-slate-800 px-2 py-0.5 text-[11px] font-bold text-slate-500">
                          +{plano.beneficios.length - 3}
                        </span>
                      )}
                    </>
                  ) : undefined
                }
                alerta={
                  plano.observacao ? (
                    <div className="text-[11px] text-amber-800 dark:text-amber-300 bg-amber-50 dark:bg-amber-500/10 border border-amber-200/80 dark:border-amber-500/30 rounded-xl px-3 py-2">
                      ⚠ {plano.observacao}
                    </div>
                  ) : undefined
                }
                acoes={
                  <>
                    <button
                      type="button"
                      onClick={() => alternarDestaque(plano)}
                      className={`min-h-[40px] px-3 rounded-xl text-xs font-bold border transition-all active:scale-[0.98] ${
                        plano.destaque
                          ? "bg-amber-50 text-amber-800 border-amber-300 dark:bg-amber-500/20 dark:text-amber-300 dark:border-amber-500/30"
                          : "bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700"
                      }`}
                    >
                      {plano.destaque ? "★ Destaque" : "☆ Normal"}
                    </button>
                    <button
                      type="button"
                      onClick={() => abrirModalEdicao(plano)}
                      className="flex-1 min-h-[40px] rounded-xl bg-[#283583] hover:bg-[#1e2865] text-white text-xs font-bold transition-all active:scale-[0.98]"
                    >
                      Editar
                    </button>
                    <button
                      type="button"
                      onClick={() => setPlanoParaExcluir(plano)}
                      className="min-h-[40px] px-3.5 rounded-xl bg-rose-50 dark:bg-rose-500/10 text-[#E40521] dark:text-rose-400 border border-rose-200/80 dark:border-rose-500/25 text-xs font-bold transition-all active:scale-[0.98]"
                    >
                      Excluir
                    </button>
                  </>
                }
              />
            ))
          )}
          <div className="px-2 pt-1 flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span>
              Total: <strong className="text-[#283583] dark:text-white font-bold">{planosFiltrados.length}</strong> plano(s)
            </span>
            <span className="font-mono text-[10px]">Intervia UI 2026</span>
          </div>
        </div>

        {/* Tabela de Planos Desktop (>= 768px) — 100% encaixada sem corte em notebooks e desktops */}
        <div className="hidden md:block rounded-3xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-[#0E152B] overflow-hidden shadow-sm">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-[#F8FAFC] dark:bg-slate-900/60 border-b border-slate-200 dark:border-slate-800 text-[11px] uppercase tracking-wider text-slate-500 dark:text-slate-400">
                <tr>
                  <th className="px-4 py-3.5 font-bold">Plano</th>
                  <th className="px-3 py-3.5 font-bold">Categoria / Tec.</th>
                  <th className="px-3 py-3.5 font-bold whitespace-nowrap">Velocidade / Preço</th>
                  <th className="hidden 2xl:table-cell px-3 py-3.5 font-bold">Benefícios</th>
                  <th className="px-3 py-3.5 font-bold text-center whitespace-nowrap">Status / Destaque</th>
                  <th className="px-4 py-3.5 font-bold text-right whitespace-nowrap">Ações</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {carregando ? (
                  <tr>
                    <td colSpan={6} className="px-6 py-12 text-center text-slate-500">
                      Carregando catálogo oficial de planos...
                    </td>
                  </tr>
                ) : planosFiltrados.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="px-6 py-12 text-center text-slate-500">
                      Nenhum plano encontrado com os filtros atuais.
                    </td>
                  </tr>
                ) : (
                  planosFiltrados.map((plano) => (
                    <tr
                      key={plano.id}
                      className="hover:bg-[#F8FAFC] dark:hover:bg-slate-800/40 transition-colors"
                    >
                      <td className="px-4 py-3.5">
                        <div className="flex items-center gap-3 min-w-0">
                          <img
                            src={resolverUrlImagem(plano.imagemPath, urlApi)}
                            alt={plano.nome}
                            className="w-11 h-11 rounded-xl object-cover border border-slate-200 dark:border-slate-700 shrink-0 bg-white"
                          />
                          <div className="min-w-0">
                            <div className="font-bold text-[#283583] dark:text-white flex items-center gap-1.5">
                              <span className="truncate">{plano.nome}</span>
                              <span className="text-[11px] font-mono text-slate-400 shrink-0">#{plano.ordemExibicao}</span>
                            </div>
                            <div className="text-xs font-mono text-slate-500 truncate max-w-[200px]">
                              /{plano.slug}
                            </div>
                            {plano.beneficios.length > 0 && (
                              <div className="2xl:hidden mt-1 flex flex-wrap gap-1">
                                {plano.beneficios.slice(0, 2).map((b) => (
                                  <span
                                    key={b}
                                    className="inline-flex rounded-full bg-sky-50 dark:bg-sky-900/30 border border-sky-200/80 dark:border-sky-800 px-2 py-0.5 text-[10px] font-semibold text-[#0086CD] dark:text-[#88D1F5]"
                                  >
                                    {b}
                                  </span>
                                ))}
                                {plano.beneficios.length > 2 && (
                                  <span className="text-[10px] font-semibold text-slate-400 self-center">
                                    +{plano.beneficios.length - 2}
                                  </span>
                                )}
                              </div>
                            )}
                            {plano.observacao && (
                              <div className="mt-1 text-[11px] text-amber-700 dark:text-amber-300 bg-amber-50 dark:bg-amber-500/10 border border-amber-200 dark:border-amber-500/30 rounded-md px-2 py-0.5 max-w-xs">
                                ⚠ {plano.observacao}
                              </div>
                            )}
                          </div>
                        </div>
                      </td>

                      <td className="px-3 py-3.5">
                        <div className="font-semibold text-slate-800 dark:text-slate-200 text-xs leading-snug">
                          {plano.categoria.nome}
                        </div>
                        <div className="mt-1 flex flex-wrap gap-1">
                          <span className="inline-flex rounded-full bg-[#283583]/10 dark:bg-[#88D1F5]/15 px-2 py-0.5 text-[10px] font-bold text-[#283583] dark:text-[#88D1F5] whitespace-nowrap">
                            {LABELS_TECNOLOGIA[plano.tecnologia] || plano.tecnologia}
                          </span>
                          <span className="inline-flex rounded-full bg-slate-100 dark:bg-slate-800 px-2 py-0.5 text-[10px] font-medium text-slate-600 dark:text-slate-300 whitespace-nowrap">
                            {LABELS_PUBLICO[plano.publicoAlvo] || plano.publicoAlvo}
                          </span>
                        </div>
                      </td>

                      <td className="px-3 py-3.5 whitespace-nowrap">
                        <div className="text-sm font-extrabold text-[#283583] dark:text-white tabular-nums">
                          {plano.velocidadeLabel}
                        </div>
                        <div className="mt-0.5 text-xs font-bold text-[#0086CD] dark:text-[#88D1F5] tabular-nums">
                          {plano.precoFormatado}
                          <span className="font-normal text-slate-500">/mês</span>
                        </div>
                        <button
                          type="button"
                          onClick={() => alternarExibirPreco(plano)}
                          title="Clique para alternar se o preço aparece no site ou se mostra o botão Contratar pelo WhatsApp"
                          className={`mt-1 inline-flex items-center rounded-full px-2 py-0.5 text-[10px] font-bold border transition-colors ${
                            plano.exibirPreco
                              ? "bg-emerald-50 text-emerald-700 border-emerald-300 dark:bg-emerald-500/15 dark:text-emerald-300 dark:border-emerald-500/30"
                              : "bg-slate-100 text-slate-600 border-slate-300 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700"
                          }`}
                        >
                          {plano.exibirPreco ? "● Preço visível" : "○ Oculto (WhatsApp)"}
                        </button>
                      </td>

                      <td className="hidden 2xl:table-cell px-3 py-3.5">
                        <div className="flex flex-wrap gap-1 max-w-[220px]">
                          {plano.beneficios.slice(0, 3).map((b) => (
                            <span
                              key={b}
                              className="inline-flex rounded-full bg-sky-50 dark:bg-sky-900/30 border border-sky-200 dark:border-sky-800 px-2 py-0.5 text-[10px] font-semibold text-[#0086CD] dark:text-[#88D1F5]"
                            >
                              {b}
                            </span>
                          ))}
                          {plano.beneficios.length > 3 && (
                            <span className="text-[10px] font-semibold text-slate-400">
                              +{plano.beneficios.length - 3}
                            </span>
                          )}
                        </div>
                      </td>

                      <td className="px-3 py-3.5 text-center whitespace-nowrap">
                        <div className="inline-flex flex-col items-center gap-1">
                          <button
                            type="button"
                            onClick={() => alternarStatus(plano)}
                            className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold transition-colors ${
                              plano.ativo
                                ? "bg-emerald-100 text-emerald-800 border border-emerald-300 dark:bg-emerald-500/20 dark:text-emerald-300"
                                : "bg-slate-200 text-slate-600 dark:bg-slate-800 dark:text-slate-400"
                            }`}
                          >
                            {plano.ativo ? "Ativo" : "Inativo"}
                          </button>
                          <button
                            type="button"
                            onClick={() => alternarDestaque(plano)}
                            title={plano.destaque ? "Remover destaque" : "Marcar como destaque"}
                            className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold transition-colors ${
                              plano.destaque
                                ? "bg-amber-100 text-amber-800 border border-amber-300 dark:bg-amber-500/20 dark:text-amber-300"
                                : "bg-slate-100 text-slate-500 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-400"
                            }`}
                          >
                            {plano.destaque ? "★ Destaque" : "☆ Normal"}
                          </button>
                        </div>
                      </td>

                      <td className="px-4 py-3.5 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => abrirModalEdicao(plano)}
                            className="rounded-xl border border-[#283583]/30 bg-[#283583]/5 hover:bg-[#283583] hover:text-white px-3 py-1.5 text-xs font-bold text-[#283583] dark:text-[#88D1F5] transition-colors"
                          >
                            Editar
                          </button>
                          <button
                            type="button"
                            onClick={() => setPlanoParaExcluir(plano)}
                            className="rounded-xl border border-red-200 bg-red-50 hover:bg-[#E40521] hover:text-white px-2.5 py-1.5 text-xs font-bold text-[#E40521] transition-colors"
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
          <div className="px-6 py-3 border-t border-slate-200/80 dark:border-white/10 bg-slate-50/50 dark:bg-white/[0.01] flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span>
              Total: <strong className="text-slate-900 dark:text-white font-bold">{planosFiltrados.length}</strong> registro(s) listado(s)
            </span>
            <span className="font-mono text-[11px]">Padrão Spatial Glass 2026</span>
          </div>
        </div>
        </>
      ) : (
        /* Tela Cheia de Criação / Edição (Padrão /admin/politicas/[id]/editar) */
        <AdminFormScreen
          titulo={form.id ? "Editar Plano / Serviço" : "Cadastrar Novo Plano de Internet"}
          badge={form.id ? `#${form.ordemExibicao}` : "Novo"}
          subtitulo={
            form.slug ? (
              <>
                Slug oficial: <code className="text-[#0086CD] dark:text-[#88D1F5] font-semibold">/{form.slug}</code>
              </>
            ) : (
              "Configure velocidade, tecnologia, mensalidade, benefícios e imagem oficial do plano."
            )
          }
          aoVoltar={() => setModalAberto(false)}
          acaoTopo={
            <Link href="/servicos" target="_blank">
              <Botao variante="secundario">Ver Vitrine Pública ↗</Botao>
            </Link>
          }
        >
            <form onSubmit={salvarPlano} className="space-y-6">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold uppercase text-slate-600 dark:text-slate-300 mb-1">
                    Categoria *
                  </label>
                  <select
                    required
                    value={form.categoriaId}
                    onChange={(e) => {
                      const catId = Number(e.target.value);
                      const cat = categorias.find((c) => c.id === catId);
                      setForm((prev) => ({
                        ...prev,
                        categoriaId: catId,
                        tecnologia: (cat?.tecnologia as FormularioPlano["tecnologia"]) || prev.tecnologia,
                        publicoAlvo: (cat?.publicoAlvo as FormularioPlano["publicoAlvo"]) || prev.publicoAlvo,
                      }));
                    }}
                    className="w-full rounded-xl border border-[#BDBCBC] dark:border-slate-700 bg-[#F8FAFC] dark:bg-[#070B19] px-3.5 py-2.5 text-sm"
                  >
                    {categorias.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.nome}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase text-slate-600 dark:text-slate-300 mb-1">
                    Nome do Plano *
                  </label>
                  <input
                    type="text"
                    required
                    value={form.nome}
                    onChange={(e) => setForm((prev) => ({ ...prev, nome: e.target.value }))}
                    placeholder="Ex.: Fibra Ultra 700MB"
                    className="w-full rounded-xl border border-[#BDBCBC] dark:border-slate-700 bg-[#F8FAFC] dark:bg-[#070B19] px-3.5 py-2.5 text-sm"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase text-slate-600 dark:text-slate-300 mb-1">
                    Velocidade Numérica (Mbps) *
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={100000}
                    required
                    value={form.velocidadeMbps}
                    onChange={(e) => setForm((prev) => ({ ...prev, velocidadeMbps: Number(e.target.value) }))}
                    className="w-full rounded-xl border border-[#BDBCBC] dark:border-slate-700 bg-[#F8FAFC] dark:bg-[#070B19] px-3.5 py-2.5 text-sm"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase text-slate-600 dark:text-slate-300 mb-1">
                    Rótulo de Velocidade (Exibição) *
                  </label>
                  <input
                    type="text"
                    required
                    value={form.velocidadeLabel}
                    onChange={(e) => setForm((prev) => ({ ...prev, velocidadeLabel: e.target.value }))}
                    placeholder="Ex.: 700MB ou 500Mbps"
                    className="w-full rounded-xl border border-[#BDBCBC] dark:border-slate-700 bg-[#F8FAFC] dark:bg-[#070B19] px-3.5 py-2.5 text-sm"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase text-slate-600 dark:text-slate-300 mb-1">
                    Tecnologia *
                  </label>
                  <select
                    value={form.tecnologia}
                    onChange={(e) =>
                      setForm((prev) => ({ ...prev, tecnologia: e.target.value as FormularioPlano["tecnologia"] }))
                    }
                    className="w-full rounded-xl border border-[#BDBCBC] dark:border-slate-700 bg-[#F8FAFC] dark:bg-[#070B19] px-3.5 py-2.5 text-sm"
                  >
                    <option value="fibra">Fibra Óptica</option>
                    <option value="radio">Rádio</option>
                    <option value="airgrid">Rádio / AirGrid 23-27</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase text-slate-600 dark:text-slate-300 mb-1">
                    Público-Alvo *
                  </label>
                  <select
                    value={form.publicoAlvo}
                    onChange={(e) =>
                      setForm((prev) => ({ ...prev, publicoAlvo: e.target.value as FormularioPlano["publicoAlvo"] }))
                    }
                    className="w-full rounded-xl border border-[#BDBCBC] dark:border-slate-700 bg-[#F8FAFC] dark:bg-[#070B19] px-3.5 py-2.5 text-sm"
                  >
                    <option value="residencial">Residencial</option>
                    <option value="pequena_empresa">Residencial / Pequena Empresa</option>
                    <option value="grande_empresa">Empresarial (Grande Porte)</option>
                    <option value="chacara">Chácara</option>
                    <option value="fazenda">Fazenda</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase text-slate-600 dark:text-slate-300 mb-1">
                    Preço Mensal (R$) *
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    required
                    value={form.precoMensal}
                    onChange={(e) => setForm((prev) => ({ ...prev, precoMensal: e.target.value }))}
                    className="w-full rounded-xl border border-[#BDBCBC] dark:border-slate-700 bg-[#F8FAFC] dark:bg-[#070B19] px-3.5 py-2.5 text-sm font-bold"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase text-slate-600 dark:text-slate-300 mb-1">
                    Ordem de Exibição
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={form.ordemExibicao}
                    onChange={(e) => setForm((prev) => ({ ...prev, ordemExibicao: Number(e.target.value) }))}
                    className="w-full rounded-xl border border-[#BDBCBC] dark:border-slate-700 bg-[#F8FAFC] dark:bg-[#070B19] px-3.5 py-2.5 text-sm"
                  />
                </div>
              </div>

              {/* Benefícios Dinâmicos */}
              <div className="rounded-2xl border border-slate-200 dark:border-slate-700 p-4 space-y-3 bg-[#F8FAFC] dark:bg-[#070B19]">
                <label className="block text-xs font-bold uppercase text-[#283583] dark:text-[#88D1F5]">
                  Benefícios Inclusos (Switches Rápidos)
                </label>
                <div className="flex flex-wrap gap-2">
                  {BENEFICIOS_RAPIDOS.map((item) => {
                    const ativo = form.beneficios.includes(item);
                    return (
                      <button
                        key={item}
                        type="button"
                        onClick={() => toggleBeneficioRapido(item)}
                        className={`rounded-full px-3 py-1.5 text-xs font-semibold border transition-colors ${
                          ativo
                            ? "bg-[#283583] text-white border-[#283583]"
                            : "bg-white dark:bg-[#0E152B] text-slate-600 dark:text-slate-300 border-slate-300 dark:border-slate-700 hover:border-[#283583]"
                        }`}
                      >
                        {ativo ? "✓ " : "+ "}
                        {item}
                      </button>
                    );
                  })}
                </div>

                <div className="flex gap-2">
                  <input
                    type="text"
                    value={novoBeneficioTexto}
                    onChange={(e) => setNovoBeneficioTexto(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        e.preventDefault();
                        adicionarBeneficioCustomizado();
                      }
                    }}
                    placeholder="Adicionar outro benefício personalizado..."
                    className="flex-1 rounded-xl border border-[#BDBCBC] dark:border-slate-700 bg-white dark:bg-[#0E152B] px-3 py-2 text-xs"
                  />
                  <button
                    type="button"
                    onClick={adicionarBeneficioCustomizado}
                    className="rounded-xl bg-[#0086CD] hover:bg-[#0071ad] px-4 py-2 text-xs font-bold text-white"
                  >
                    Adicionar
                  </button>
                </div>

                {form.beneficios.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {form.beneficios.map((b) => (
                      <span
                        key={b}
                        className="inline-flex items-center gap-1.5 rounded-full bg-white dark:bg-[#0E152B] border border-[#283583]/30 px-2.5 py-1 text-xs font-semibold text-[#283583] dark:text-[#88D1F5]"
                      >
                        {b}
                        <button
                          type="button"
                          onClick={() =>
                            setForm((prev) => ({
                              ...prev,
                              beneficios: prev.beneficios.filter((x) => x !== b),
                            }))
                          }
                          className="text-red-500 hover:text-red-700 font-bold"
                        >
                          ×
                        </button>
                      </span>
                    ))}
                  </div>
                )}
              </div>

              {/* Imagem 1:1 com Upload + Galeria Oficial */}
              <div className="rounded-2xl border border-slate-200 dark:border-slate-700 p-4 space-y-3">
                <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4">
                  <img
                    src={resolverUrlImagem(form.imagemPath, urlApi)}
                    alt="Preview do plano"
                    className="w-24 h-24 rounded-2xl object-cover border border-slate-200 dark:border-slate-700 bg-white shrink-0"
                  />
                  <div className="flex-1 space-y-2">
                    <label className="block text-xs font-bold uppercase text-[#283583] dark:text-[#88D1F5]">
                      Imagem Quadrada (1:1) do Plano
                    </label>
                    <div className="flex flex-wrap items-center gap-2">
                      <label className="cursor-pointer rounded-full bg-[#283583] hover:bg-[#1e2866] px-4 py-2 text-xs font-bold text-white transition-colors">
                        {enviandoImagem ? "Validando e enviando..." : "Enviar Nova Imagem (PNG/JPG/WebP)"}
                        <input
                          type="file"
                          accept="image/png,image/jpeg,image/webp"
                          onChange={handleUploadImagem}
                          disabled={enviandoImagem}
                          className="hidden"
                        />
                      </label>
                    </div>
                    <p className="text-[11px] text-slate-500">
                      Validação por Magic Bytes no servidor (máx. 5 MB) ou escolha uma arte oficial Intervia abaixo:
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-4 sm:grid-cols-7 gap-2">
                  {IMAGENS_PADRAO_INTERVIA.map((img) => (
                    <button
                      key={img.path}
                      type="button"
                      onClick={() => setForm((prev) => ({ ...prev, imagemPath: img.path }))}
                      className={`rounded-xl p-1 border text-center transition-all ${
                        form.imagemPath === img.path
                          ? "border-[#E40521] ring-2 ring-[#E40521]/30"
                          : "border-slate-200 dark:border-slate-700 hover:border-[#283583]"
                      }`}
                    >
                      <img src={img.path} alt={img.label} className="w-full aspect-square object-cover rounded-lg" />
                      <span className="mt-1 block text-[10px] font-semibold truncate">{img.label}</span>
                    </button>
                  ))}
                </div>
              </div>

              {/* Observação e Switches */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-start">
                <div>
                  <label className="block text-xs font-bold uppercase text-slate-600 dark:text-slate-300 mb-1">
                    Observação Interna / Comercial (Opcional)
                  </label>
                  <textarea
                    rows={2}
                    value={form.observacao}
                    onChange={(e) => setForm((prev) => ({ ...prev, observacao: e.target.value }))}
                    placeholder="Ex.: Condições especiais de instalação rural ou comodato..."
                    className="w-full rounded-xl border border-[#BDBCBC] dark:border-slate-700 bg-[#F8FAFC] dark:bg-[#070B19] px-3.5 py-2 text-sm"
                  />
                </div>

                <div className="flex flex-col gap-3 pt-2">
                  <label className="inline-flex items-start gap-2.5 text-sm font-semibold cursor-pointer">
                    <input
                      type="checkbox"
                      checked={form.exibirPreco}
                      onChange={(e) => setForm((prev) => ({ ...prev, exibirPreco: e.target.checked }))}
                      className="mt-0.5 h-4 w-4 rounded accent-[#25D366]"
                    />
                    <span>
                      Exibir valor mensal no site público
                      <span className="block text-[11px] font-normal text-slate-500 dark:text-slate-400">
                        Quando desmarcado, oculta o preço e exibe o botão &quot;Contratar pelo WhatsApp&quot; no lugar.
                      </span>
                    </span>
                  </label>
                  <label className="inline-flex items-center gap-2.5 text-sm font-semibold cursor-pointer">
                    <input
                      type="checkbox"
                      checked={form.destaque}
                      onChange={(e) => setForm((prev) => ({ ...prev, destaque: e.target.checked }))}
                      className="h-4 w-4 rounded accent-[#E40521]"
                    />
                    Destacar este plano na vitrine pública (Badge Mais Recomendado)
                  </label>
                  <label className="inline-flex items-center gap-2.5 text-sm font-semibold cursor-pointer">
                    <input
                      type="checkbox"
                      checked={form.ativo}
                      onChange={(e) => setForm((prev) => ({ ...prev, ativo: e.target.checked }))}
                      className="h-4 w-4 rounded accent-[#283583]"
                    />
                    Plano ativo e visível na Área do Cliente
                  </label>
                </div>
              </div>

              <div className="flex flex-col-reverse sm:flex-row items-stretch sm:items-center justify-end gap-3 pt-5 border-t border-slate-200 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setModalAberto(false)}
                  className="rounded-xl border border-slate-300 dark:border-slate-700 px-5 py-2.5 text-sm font-semibold text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={salvando}
                  className="rounded-xl bg-[#283583] hover:bg-[#1e2865] disabled:opacity-60 px-6 py-2.5 text-sm font-bold text-white shadow-sm"
                >
                  {salvando ? "Salvando..." : form.id ? "Salvar Alterações" : "Cadastrar Plano"}
                </button>
              </div>
            </form>
        </AdminFormScreen>
      )}
      </div>

      {/* Modal de Confirmação de Exclusão */}
      {planoParaExcluir && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-sm p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-md rounded-3xl bg-white dark:bg-[#0E152B] border border-slate-200 dark:border-slate-700 p-6 shadow-2xl">
            <h3 className="text-sm font-bold text-[#283583] dark:text-white">Confirmar Exclusão</h3>
            <p className="mt-2 text-sm text-[#4A4A49] dark:text-slate-300">
              Deseja realmente remover o plano <strong>{planoParaExcluir.nome}</strong> ({planoParaExcluir.precoFormatado}/mês)? Ele deixará de aparecer imediatamente na vitrine pública.
            </p>
            <div className="mt-6 flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={() => setPlanoParaExcluir(null)}
                className="rounded-full border border-[#BDBCBC] px-5 py-2 text-sm font-semibold text-slate-700 dark:text-slate-300"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={confirmarExclusao}
                className="rounded-full bg-[#E40521] hover:bg-[#c5041c] px-5 py-2 text-sm font-bold text-white"
              >
                Sim, Excluir
              </button>
            </div>
          </div>
        </div>
      )}
    </AdminLayout>
  );
}
