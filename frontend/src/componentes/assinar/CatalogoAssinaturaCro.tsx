"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { obterUrlApi } from "@/lib/api";
import type { PlanoPublico, CategoriaPublica } from "@/componentes/planos/VitrinePlanosCatalogo";

interface CatalogoAssinaturaCroProps {
  planosIniciais: PlanoPublico[];
  categoriasIniciais: CategoriaPublica[];
}

const WHATSAPP_COMERCIAL = "5566984130316";

const LABELS_TECNOLOGIA: Record<string, string> = {
  fibra: "100% Fibra Óptica",
  radio: "Via Rádio",
  airgrid: "Rádio / AirGrid 23-27",
};

const FAQS_ASSINATURA = [
  {
    q: "Como funciona a instalação e qual o prazo de ativação?",
    a: "Após escolher seu plano e confirmar o endereço pelo WhatsApp, nossa equipe técnica local de Barra do Garças agenda a instalação rápida na sua residência, empresa ou propriedade rural. Em áreas urbanas com cobertura FTTH ativa, a instalação costuma ocorrer em até 24 a 48 horas úteis.",
  },
  {
    q: "Os planos incluem roteador Wi-Fi 6G em comodato?",
    a: "Sim! Os planos Residenciais, Pequenas Empresas, Empresariais e Fibra Ultra contam com roteador de alta performance (com tecnologia Wi-Fi Dual Band / Wi-Fi 6G conforme o plano contratado) em regime de comodato para garantir velocidade real nos seus dispositivos.",
  },
  {
    q: "Quais cidades e regiões rurais a Intervia atende?",
    a: "Atendemos Barra do Garças - MT, Pontal do Araguaia - MT, Aragarças - GO, Araguaiana, General Carneiro, Campinápolis, Nova Xavantina e propriedades rurais (chácaras e fazendas) em todo o Vale do Araguaia via Fibra Óptica Rural, pontos via Rádio/AirGrid 23-27 e montagem de torres de acesso.",
  },
  {
    q: "Como funciona o InterviaTV e a HBO Max nos planos Fibra Ultra?",
    a: "Nos planos Fibra Ultra (600MB, 700MB, 800MB e 900MB), você já recebe acesso incluso ao InterviaTV (canais em HD no celular, notebook e Smart TV) e à plataforma HBO Max sem precisar pagar assinaturas separadas.",
  },
  {
    q: "Quais são as formas de pagamento e como emitir 2ª via?",
    a: "Você pode pagar suas mensalidades por PIX (baixa instantânea) ou boleto bancário, com acesso 24h pelo SAC - Dúvidas e Reclamações para emitir 2ª via, baixar PDF da fatura e usar o Auto Desbloqueio.",
  },
];

function resolverUrlImagem(caminho: string, urlApi: string): string {
  if (!caminho) return "/assets/images/planos/residencial-pme.webp";
  if (caminho.startsWith("http://") || caminho.startsWith("https://")) return caminho;
  if (caminho.startsWith("/uploads/")) {
    return `${urlApi.replace(/\/api\/?$/, "")}${caminho}`;
  }
  return caminho;
}

function estiloBadgeBeneficio(texto: string): string {
  const lower = texto.toLowerCase();
  if (lower.includes("hbo")) {
    return "bg-[#283583] text-white border-[#283583]";
  }
  if (lower.includes("interviatv")) {
    return "bg-[#E40521]/10 text-[#E40521] border-[#E40521]/25 dark:bg-[#E40521]/20 dark:text-red-300";
  }
  if (lower.includes("roteador") || lower.includes("comodato") || lower.includes("wi-fi")) {
    return "bg-[#0086CD]/10 text-[#0086CD] border-[#0086CD]/25 dark:bg-[#88D1F5]/15 dark:text-[#88D1F5]";
  }
  return "bg-[#F8FAFC] dark:bg-slate-800/80 text-[#4A4A49] dark:text-slate-200 border-[#BDBCBC]/70 dark:border-slate-700";
}

function montarLinkWhatsappPlano(plano: PlanoPublico): string {
  const categoriaNome = plano.categoria?.nome || "Planos Intervia";
  const texto = plano.exibirPreco
    ? `Olá Intervia! Quero assinar o plano *${plano.nome}* (${plano.velocidadeLabel} — ${categoriaNome}) por *${plano.precoFormatado}/mês*. Pode verificar a disponibilidade para meu endereço?`
    : `Olá Intervia! Quero contratar o plano *${plano.nome}* (${plano.velocidadeLabel} — ${categoriaNome}). Pode me informar os valores e verificar a disponibilidade para meu endereço?`;
  return `https://wa.me/${WHATSAPP_COMERCIAL}?text=${encodeURIComponent(texto)}`;
}

export function CatalogoAssinaturaCro({
  planosIniciais,
  categoriasIniciais,
}: CatalogoAssinaturaCroProps) {
  const urlApi = useMemo(() => obterUrlApi(), []);

  const [planos, setPlanos] = useState<PlanoPublico[]>(planosIniciais);
  const [categorias, setCategorias] = useState<CategoriaPublica[]>(categoriasIniciais);
  const [categoriaAtiva, setCategoriaAtiva] = useState<string>("todos");
  const [filtroTecnologia, setFiltroTecnologia] = useState<"todas" | "fibra" | "radio">("todas");
  const [busca, setBusca] = useState<string>("");
  const [faqAberta, setFaqAberta] = useState<number | null>(0);
  const [carregando, setCarregando] = useState<boolean>(planosIniciais.length === 0);

  // Fallback cliente caso o SSR não tenha retornado dados
  useEffect(() => {
    if (planosIniciais.length > 0 && categoriasIniciais.length > 0) return;
    let ativo = true;
    setCarregando(true);
    Promise.all([
      fetch(`${urlApi}/planos-servicos`).then((r) => (r.ok ? r.json() : null)),
      fetch(`${urlApi}/planos-servicos/categorias`).then((r) => (r.ok ? r.json() : null)),
    ])
      .then(([resPlanos, resCats]) => {
        if (!ativo) return;
        if (Array.isArray(resPlanos?.dados)) setPlanos(resPlanos.dados);
        if (Array.isArray(resCats?.dados)) setCategorias(resCats.dados);
      })
      .catch(() => {})
      .finally(() => {
        if (ativo) setCarregando(false);
      });
    return () => {
      ativo = false;
    };
  }, [planosIniciais.length, categoriasIniciais.length, urlApi]);

  const planosFiltrados = useMemo(() => {
    const termo = busca.trim().toLowerCase();
    return planos.filter((plano) => {
      if (categoriaAtiva !== "todos" && plano.categoria?.slug !== categoriaAtiva) {
        return false;
      }
      if (filtroTecnologia === "fibra" && plano.tecnologia !== "fibra") {
        return false;
      }
      if (filtroTecnologia === "radio" && plano.tecnologia === "fibra") {
        return false;
      }
      if (termo) {
        const alvo = [
          plano.nome,
          plano.velocidadeLabel,
          plano.categoria?.nome || "",
          plano.tecnologia,
          plano.publicoAlvo,
          ...(Array.isArray(plano.beneficios) ? plano.beneficios : []),
        ]
          .join(" ")
          .toLowerCase();
        if (!alvo.includes(termo)) return false;
      }
      return true;
    });
  }, [planos, categoriaAtiva, filtroTecnologia, busca]);

  function selecionarPerfilRapido(perfil: "residencial" | "empresas" | "rural") {
    setBusca("");
    setFiltroTecnologia("todas");
    if (perfil === "residencial") {
      setCategoriaAtiva("fibra-ultra");
    } else if (perfil === "empresas") {
      setCategoriaAtiva("empresarial-grande-porte");
    } else {
      setCategoriaAtiva("chacara-fibra");
    }
    const el = document.getElementById("catalogo-assinatura");
    if (el) el.scrollIntoView({ behavior: "smooth" });
  }

  const whatsappConsultor = `https://wa.me/${WHATSAPP_COMERCIAL}?text=${encodeURIComponent(
    "Olá Intervia! Estou na página de assinatura e gostaria de ajuda de um consultor para escolher o plano ideal."
  )}`;

  const whatsappViabilidadeRural = `https://wa.me/${WHATSAPP_COMERCIAL}?text=${encodeURIComponent(
    "Olá Intervia! Quero consultar viabilidade técnica de internet para Zona Rural (Chácara ou Fazenda — Fibra ou Rádio/Torre)."
  )}`;

  return (
    <div className="space-y-0">
      {/* 1. HERO SECTION CRO — LIGHT THEME INTERVIA UI 2026 */}
      <section className="relative overflow-hidden bg-gradient-to-br from-[#13224A] via-[#283583] to-[#005B94] text-white py-14 sm:py-18 px-4">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 right-8 h-80 w-80 rounded-full bg-[#88D1F5]/20 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-24 left-8 h-72 w-72 rounded-full bg-[#E40521]/20 blur-3xl"
        />

        <div className="relative mx-auto max-w-7xl">
          <div className="max-w-3xl">
            <span className="inline-flex items-center gap-2 rounded-full bg-white/10 border border-white/20 px-4 py-1.5 text-xs font-bold uppercase tracking-wider text-[#88D1F5]">
              Catálogo Oficial de Assinatura • 100% Atualizado
            </span>
            <h1 className="mt-4 text-3xl sm:text-5xl font-bold text-white leading-tight tracking-tight">
              Assine a Internet Fibra Óptica e Rural feita do seu jeito.
            </h1>
            <p className="mt-4 text-base sm:text-lg text-white/90 leading-relaxed">
              Escolha entre nossos <strong>{planos.length || 24} planos oficiais</strong> em Fibra Ultra com{" "}
              <strong>InterviaTV + HBO Max</strong>, Residencial &amp; Empresas com roteador em comodato e{" "}
              <strong>Wi-Fi 6G</strong>, ou projetos dedicados para Chácaras e Fazendas no Vale do Araguaia.
            </p>
          </div>

          {/* Selos de Confiança / Prova Social Real Intervia */}
          <div className="mt-7 grid grid-cols-2 lg:grid-cols-4 gap-3 max-w-4xl">
            {[
              { valor: "4,90 / 5", rotulo: "Satisfação em Barra do Garças" },
              { valor: "30 ms", rotulo: "Menor Ping Regional (Gamer)" },
              { valor: "18+ Anos", rotulo: "CNPJ Ativo desde 02/10/2008" },
              { valor: "Anatel SCM", rotulo: "Ato nº 2.104/2012 • Wi-Fi 6G" },
            ].map((selo) => (
              <div
                key={selo.rotulo}
                className="rounded-2xl bg-white/10 border border-white/15 backdrop-blur-sm px-4 py-3"
              >
                <div className="text-lg sm:text-xl font-bold text-white">{selo.valor}</div>
                <div className="text-[11px] sm:text-xs text-[#88D1F5] font-medium">{selo.rotulo}</div>
              </div>
            ))}
          </div>

          {/* Atalhos Rápidos de Perfil */}
          <div className="mt-7 flex flex-wrap items-center gap-3">
            <span className="text-xs font-bold uppercase tracking-wider text-white/80 mr-1">
              Escolha seu perfil:
            </span>
            <button
              type="button"
              onClick={() => selecionarPerfilRapido("residencial")}
              className="rounded-full bg-[#E40521] hover:bg-[#c5041c] px-5 py-2.5 text-xs sm:text-sm font-bold text-white shadow-md transition-all"
            >
              Para Minha Casa (Fibra Ultra)
            </button>
            <button
              type="button"
              onClick={() => selecionarPerfilRapido("empresas")}
              className="rounded-full bg-white/15 hover:bg-white/25 border border-white/30 px-5 py-2.5 text-xs sm:text-sm font-bold text-white transition-all"
            >
              Para Minha Empresa (CNPJ)
            </button>
            <button
              type="button"
              onClick={() => selecionarPerfilRapido("rural")}
              className="rounded-full bg-white/15 hover:bg-white/25 border border-white/30 px-5 py-2.5 text-xs sm:text-sm font-bold text-white transition-all"
            >
              Chácara ou Fazenda (Rural)
            </button>
          </div>
        </div>
      </section>

      {/* 2. BARRA DE FILTROS INTELIGENTES & VITRINE DE PLANOS */}
      <section id="catalogo-assinatura" className="scroll-mt-28 mx-auto max-w-7xl px-4 sm:px-6 py-12 sm:py-16 space-y-8">
        {/* Controles de Filtro: Tecnologia + Busca */}
        <div className="rounded-3xl border border-[#BDBCBC]/70 dark:border-slate-800 bg-[#F8FAFC] dark:bg-[#0E152B] p-4 sm:p-5 space-y-4 shadow-sm">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            {/* Filtro de Tecnologia */}
            <div className="flex flex-wrap items-center gap-2">
              {(
                [
                  { id: "todas", rotulo: "Todas as Tecnologias" },
                  { id: "fibra", rotulo: "100% Fibra Óptica" },
                  { id: "radio", rotulo: "Rádio / AirGrid Rural" },
                ] as const
              ).map((tec) => (
                <button
                  key={tec.id}
                  type="button"
                  onClick={() => {
                    setFiltroTecnologia(tec.id);
                    if (tec.id !== "todas" && categoriaAtiva !== "todos") {
                      const catAtual = categorias.find((c) => c.slug === categoriaAtiva);
                      const catEhFibra = catAtual?.tecnologia === "fibra";
                      if ((tec.id === "fibra" && !catEhFibra) || (tec.id === "radio" && catEhFibra)) {
                        setCategoriaAtiva("todos");
                      }
                    }
                  }}
                  className={`rounded-full px-4 py-2 text-xs font-bold transition-all ${
                    filtroTecnologia === tec.id
                      ? "bg-[#283583] text-white shadow-sm"
                      : "bg-white dark:bg-[#070B19] text-[#4A4A49] dark:text-slate-300 border border-[#BDBCBC]/80 dark:border-slate-700 hover:border-[#283583]"
                  }`}
                >
                  {tec.rotulo}
                </button>
              ))}
            </div>

            {/* Busca Instantânea */}
            <div className="relative w-full lg:w-80">
              <input
                type="search"
                value={busca}
                onChange={(e) => setBusca(e.target.value)}
                placeholder="Buscar por velocidade, HBO Max, fazenda..."
                aria-label="Buscar planos e serviços"
                className="w-full rounded-full border border-[#BDBCBC] dark:border-slate-700 bg-white dark:bg-[#070B19] pl-4 pr-10 py-2.5 text-xs sm:text-sm text-[#283583] dark:text-white placeholder:text-slate-400 focus:outline-none focus:border-[#283583]"
              />
              {busca && (
                <button
                  type="button"
                  onClick={() => setBusca("")}
                  aria-label="Limpar busca"
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-bold text-slate-400 hover:text-[#E40521]"
                >
                  ✕
                </button>
              )}
            </div>
          </div>

          {/* Tabs/Pills de Categorias do Banco (scroll horizontal suave no mobile) */}
          <div className="flex items-center gap-2 overflow-x-auto pb-1 pt-1 -mx-1 px-1">
            <button
              type="button"
              onClick={() => {
                setCategoriaAtiva("todos");
                setFiltroTecnologia("todas");
              }}
              className={`shrink-0 rounded-full px-4 py-2 text-xs sm:text-sm font-bold transition-all border ${
                categoriaAtiva === "todos"
                  ? "bg-[#E40521] text-white border-[#E40521] shadow-sm"
                  : "bg-white dark:bg-[#070B19] text-[#283583] dark:text-slate-200 border-[#BDBCBC]/80 dark:border-slate-700 hover:border-[#283583]"
              }`}
            >
              Todos os Planos ({planos.length})
            </button>
            {categorias.map((cat) => {
              const ativa = categoriaAtiva === cat.slug;
              const qtd = planos.filter((p) => p.categoria?.slug === cat.slug).length;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => {
                    setCategoriaAtiva(cat.slug);
                    setFiltroTecnologia("todas");
                  }}
                  className={`shrink-0 rounded-full px-4 py-2 text-xs sm:text-sm font-bold transition-all border ${
                    ativa
                      ? "bg-[#283583] text-white border-[#283583] shadow-sm"
                      : "bg-white dark:bg-[#070B19] text-[#283583] dark:text-slate-200 border-[#BDBCBC]/80 dark:border-slate-700 hover:border-[#283583]"
                  }`}
                >
                  {cat.nome} <span className="opacity-75 font-semibold">({qtd})</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Contador de Resultados */}
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs sm:text-sm text-[#4A4A49] dark:text-slate-300">
          <span>
            Exibindo <strong className="text-[#283583] dark:text-white">{planosFiltrados.length}</strong>{" "}
            {planosFiltrados.length === 1 ? "plano disponível" : "planos disponíveis"} para assinatura imediata.
          </span>
          {(categoriaAtiva !== "todos" || filtroTecnologia !== "todas" || busca) && (
            <button
              type="button"
              onClick={() => {
                setCategoriaAtiva("todos");
                setFiltroTecnologia("todas");
                setBusca("");
              }}
              className="font-bold text-[#0086CD] dark:text-[#88D1F5] hover:underline"
            >
              Limpar filtros
            </button>
          )}
        </div>

        {/* Grid Responsivo de Cards (1 col mobile, 2 tablet, 3/4 desktop) */}
        {carregando ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            {Array.from({ length: 8 }).map((_, i) => (
              <div
                key={i}
                className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0E152B] overflow-hidden animate-pulse"
              >
                <div className="aspect-square bg-slate-200 dark:bg-slate-800" />
                <div className="p-5 space-y-3">
                  <div className="h-4 w-24 bg-slate-200 dark:bg-slate-800 rounded" />
                  <div className="h-7 w-36 bg-slate-200 dark:bg-slate-800 rounded" />
                  <div className="h-10 w-full bg-slate-200 dark:bg-slate-800 rounded-full" />
                </div>
              </div>
            ))}
          </div>
        ) : planosFiltrados.length === 0 ? (
          <div className="rounded-3xl border border-dashed border-[#BDBCBC] dark:border-slate-700 bg-[#F8FAFC] dark:bg-[#0E152B] p-12 text-center space-y-3">
            <h3 className="text-xl font-bold text-[#283583] dark:text-white">
              Nenhum plano encontrado com esse filtro
            </h3>
            <p className="text-sm text-[#4A4A49] dark:text-slate-300 max-w-md mx-auto">
              Tente limpar os filtros ou fale diretamente com nossa equipe comercial para um projeto sob medida.
            </p>
            <button
              type="button"
              onClick={() => {
                setCategoriaAtiva("todos");
                setFiltroTecnologia("todas");
                setBusca("");
              }}
              className="rounded-full bg-[#283583] hover:bg-[#1e2866] px-6 py-2.5 text-sm font-bold text-white"
            >
              Ver todos os planos
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            {planosFiltrados.map((plano) => {
              const imgUrl = resolverUrlImagem(plano.imagemPath, urlApi);
              const tecLabel = LABELS_TECNOLOGIA[plano.tecnologia] || plano.tecnologia;
              const beneficios = Array.isArray(plano.beneficios) ? plano.beneficios : [];
              const linkAssinar = montarLinkWhatsappPlano(plano);

              return (
                <article
                  key={plano.id}
                  className={`group flex flex-col rounded-3xl border bg-white dark:bg-[#0E152B] overflow-hidden transition-all duration-300 hover:-translate-y-1 ${
                    plano.destaque
                      ? "border-[#283583] dark:border-[#88D1F5] ring-2 ring-[#283583]/15 dark:ring-[#88D1F5]/20 shadow-lg"
                      : "border-[#BDBCBC]/80 dark:border-slate-800 shadow-sm hover:shadow-md"
                  }`}
                >
                  {/* Imagem Quadrada (1:1) Oficial do Banco */}
                  <div className="relative aspect-square w-full overflow-hidden bg-[#F8FAFC] dark:bg-[#070B19]">
                    <img
                      src={imgUrl}
                      alt={`${plano.nome} — ${plano.categoria?.nome || "Intervia"}`}
                      loading="lazy"
                      onError={(e) => {
                        const target = e.currentTarget;
                        if (!target.dataset.fallbackApplied) {
                          target.dataset.fallbackApplied = "1";
                          target.src = "/assets/images/planos/residencial-pme.webp";
                        }
                      }}
                      className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                    />

                    {/* Selo Destaque ("Mais Vendido") */}
                    {plano.destaque && (
                      <span className="absolute top-3 left-3 rounded-full bg-[#E40521] text-white px-3 py-1 text-[11px] font-bold uppercase tracking-wider shadow-md">
                        ★ Mais Vendido
                      </span>
                    )}

                    {/* Badge Tecnologia */}
                    <span className="absolute bottom-3 left-3 rounded-full bg-[#283583]/90 backdrop-blur-sm text-white px-3 py-1 text-[11px] font-bold">
                      {tecLabel}
                    </span>
                  </div>

                  {/* Corpo do Card */}
                  <div className="flex flex-1 flex-col p-5">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-[#0086CD] dark:text-[#88D1F5]">
                      {plano.categoria?.nome || "Plano Intervia"}
                    </span>

                    <h2 className="mt-1 text-2xl sm:text-3xl font-bold text-[#283583] dark:text-white tracking-tight leading-none">
                      {plano.velocidadeLabel}
                    </h2>
                    <p className="mt-1 text-xs font-semibold text-[#4A4A49] dark:text-slate-300">
                      {plano.nome}
                    </p>

                    {/* Preço Visível (quando ativado no admin) OU Botão Contratar pelo WhatsApp no lugar do preço */}
                    {plano.exibirPreco ? (
                      <div className="mt-4 pb-4 border-b border-slate-200/80 dark:border-slate-800 flex items-baseline gap-1">
                        <span className="text-2xl sm:text-3xl font-bold text-[#283583] dark:text-white tabular-nums">
                          {plano.precoFormatado}
                        </span>
                        <span className="text-xs font-semibold text-slate-500">/ mês</span>
                      </div>
                    ) : (
                      <div className="mt-4 pb-4 border-b border-slate-200/80 dark:border-slate-800">
                        <a
                          href={linkAssinar}
                          target="_blank"
                          rel="noopener noreferrer"
                          className={`w-full inline-flex items-center justify-center gap-2 rounded-full py-3 px-4 text-sm font-bold text-white shadow-sm transition-all active:scale-[0.98] ${
                            plano.destaque
                              ? "bg-[#E40521] hover:bg-[#c5041c] shadow-[#E40521]/25"
                              : "bg-[#25D366] hover:bg-[#1ebe5d] shadow-[#25D366]/20"
                          }`}
                        >
                          <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                            <path d="M20.52 3.48A11.86 11.86 0 0012.06 0C5.46 0 .1 5.36.1 11.96c0 2.1.55 4.16 1.6 5.97L0 24l6.23-1.63a11.93 11.93 0 005.83 1.49h.01c6.6 0 11.96-5.36 11.96-11.96 0-3.2-1.24-6.2-3.51-8.42zM12.07 21.84h-.01a9.9 9.9 0 01-5.05-1.38l-.36-.22-3.7.97.99-3.6-.24-.37a9.89 9.89 0 01-1.52-5.28c0-5.47 4.45-9.92 9.92-9.92 2.65 0 5.14 1.03 7.01 2.9a9.86 9.86 0 012.91 7.02c0 5.47-4.45 9.92-9.95 9.88zm5.44-7.43c-.3-.15-1.76-.87-2.03-.97-.27-.1-.47-.15-.67.15-.2.3-.77.97-.94 1.17-.17.2-.35.22-.65.07-.3-.15-1.26-.46-2.4-1.48-.89-.79-1.49-1.77-1.66-2.07-.17-.3-.02-.46.13-.61.13-.13.3-.35.45-.52.15-.17.2-.3.3-.5.1-.2.05-.37-.02-.52-.08-.15-.67-1.62-.92-2.22-.24-.58-.49-.5-.67-.51h-.57c-.2 0-.52.07-.8.37-.27.3-1.04 1.02-1.04 2.48 0 1.46 1.07 2.88 1.22 3.08.15.2 2.1 3.2 5.09 4.49.71.31 1.27.49 1.7.63.72.23 1.37.2 1.88.12.57-.08 1.76-.72 2.01-1.41.25-.7.25-1.29.17-1.41-.07-.12-.27-.2-.57-.35z" />
                          </svg>
                          <span>Contratar pelo WhatsApp</span>
                        </a>
                      </div>
                    )}

                    {/* Benefícios em Badges Escaneáveis */}
                    <ul className="mt-4 space-y-2 flex-1">
                      {beneficios.map((ben, idx) => (
                        <li
                          key={idx}
                          className={`inline-flex items-center gap-1.5 mr-1.5 mb-1 rounded-full border px-2.5 py-1 text-[11px] font-semibold ${estiloBadgeBeneficio(ben)}`}
                        >
                          <span>✓</span>
                          <span>{ben}</span>
                        </li>
                      ))}
                      {plano.observacao && (plano.exibirPreco || !/R\$|valor cadastrado/i.test(plano.observacao)) && (
                        <li className="text-[11px] text-slate-500 dark:text-slate-400 pt-1">
                          {plano.observacao}
                        </li>
                      )}
                    </ul>

                    {/* CTA Primário no Rodapé apenas quando o preço está visível */}
                    {plano.exibirPreco && (
                      <a
                        href={linkAssinar}
                        target="_blank"
                        rel="noopener noreferrer"
                        className={`mt-5 w-full inline-flex items-center justify-center gap-2 rounded-full py-3 px-4 text-sm font-bold text-white shadow-sm transition-all active:scale-[0.98] ${
                          plano.destaque
                            ? "bg-[#E40521] hover:bg-[#c5041c] shadow-[#E40521]/25"
                            : "bg-[#283583] hover:bg-[#1e2866]"
                        }`}
                      >
                        Contratar pelo WhatsApp →
                      </a>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {/* 3. AJUDA NA ESCOLHA & CONSULTA DE VIABILIDADE RURAL */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 pb-14">
        <div className="rounded-3xl bg-gradient-to-br from-[#13224A] via-[#283583] to-[#005B94] text-white p-8 sm:p-10 shadow-xl flex flex-col lg:flex-row lg:items-center justify-between gap-8">
          <div className="max-w-2xl space-y-2.5">
            <span className="inline-flex items-center rounded-full bg-white/15 border border-white/25 px-3.5 py-1 text-xs font-bold uppercase tracking-wider text-[#88D1F5]">
              Atendimento Consultivo Local • Vale do Araguaia
            </span>
            <h2 className="text-2xl sm:text-3xl font-bold text-white leading-tight">
              Não sabe qual plano escolher ou precisa de internet na Zona Rural?
            </h2>
            <p className="text-sm sm:text-base text-white/90 leading-relaxed">
              Nossa equipe em Barra do Garças analisa seu perfil de uso, verifica cobertura FTTH na sua rua ou realiza{" "}
              <strong>estudo de visada, instalação de pontos via rádio e montagem de torres de acesso</strong> para
              chácaras e fazendas.
            </p>
          </div>
          <div className="flex flex-col sm:flex-row lg:flex-col gap-3 shrink-0">
            <a
              href={whatsappConsultor}
              target="_blank"
              rel="noopener noreferrer"
              className="rounded-full bg-[#E40521] hover:bg-[#c5041c] px-7 py-3.5 text-center text-sm font-bold text-white shadow-lg transition-all whitespace-nowrap"
            >
              Falar com Consultor no WhatsApp
            </a>
            <a
              href={whatsappViabilidadeRural}
              target="_blank"
              rel="noopener noreferrer"
              className="rounded-full border border-white/40 bg-white/10 hover:bg-white/20 px-7 py-3.5 text-center text-sm font-semibold text-white transition-all whitespace-nowrap"
            >
              Consultar Viabilidade Rural
            </a>
          </div>
        </div>
      </section>

      {/* 4. FAQ DE QUEBRA DE OBJEÇÕES (ACORDEÃO MODERNO) */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 pb-16 sm:pb-20">
        <div className="text-center mb-8">
          <p className="text-xs font-bold uppercase tracking-wider text-[#0086CD] dark:text-[#88D1F5]">
            Tire suas Dúvidas Antes de Assinar
          </p>
          <h2 className="mt-1.5 text-2xl sm:text-3xl font-bold text-[#283583] dark:text-white">
            Perguntas Frequentes sobre Assinatura Intervia
          </h2>
        </div>

        <div className="space-y-3">
          {FAQS_ASSINATURA.map((item, idx) => {
            const aberta = faqAberta === idx;
            return (
              <div
                key={item.q}
                className="rounded-2xl border border-[#BDBCBC]/80 dark:border-slate-800 bg-white dark:bg-[#0E152B] overflow-hidden"
              >
                <button
                  type="button"
                  aria-expanded={aberta}
                  onClick={() => setFaqAberta(aberta ? null : idx)}
                  className="w-full px-6 py-4 text-left flex items-center justify-between gap-4 font-bold text-sm sm:text-base text-[#283583] dark:text-white"
                >
                  <span>{item.q}</span>
                  <span className="text-xl text-[#0086CD] dark:text-[#88D1F5] shrink-0">
                    {aberta ? "−" : "+"}
                  </span>
                </button>
                {aberta && (
                  <div className="px-6 pb-5 pt-3 border-t border-slate-200/70 dark:border-slate-800 text-sm text-[#4A4A49] dark:text-slate-300 leading-relaxed">
                    {item.a}
                  </div>
                )}
              </div>
            );
          })}
        </div>

        <div className="mt-8 text-center">
          <Link
            href="/cobertura"
            className="inline-flex items-center gap-2 text-sm font-bold text-[#0086CD] dark:text-[#88D1F5] hover:underline"
          >
            Quer verificar seu CEP ou localização primeiro? Acesse a página de Cobertura →
          </Link>
        </div>
      </section>
    </div>
  );
}
