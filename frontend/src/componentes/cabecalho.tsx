"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import SeletorIdiomas from "@/componentes/ui/SeletorIdiomas";
import { SeletorLocalizacaoCobertura } from "@/componentes/cobertura/SeletorLocalizacaoCobertura";

declare global {
  interface Window {
    VLibras?: {
      Widget: new (url: string) => unknown;
    };
  }
}

const PLANOS_MENU = [
  {
    href: "/assinar",
    titulo: "Planos Fibra Ultra",
    descricao: "600MB a 900MB com InterviaTV + HBO Max inclusos",
    badge: "Mais Vendido",
    corBadge: "bg-[#E40521] text-white",
  },
  {
    href: "/servicos#catalogo-planos",
    titulo: "Residencial & Pequenas Empresas",
    descricao: "500MB a 900MB com Wi-Fi 6G e roteador em comodato",
    badge: "Wi-Fi 6G",
    corBadge: "bg-[#0086CD]/15 text-[#0086CD] dark:text-[#88D1F5]",
  },
  {
    href: "/planos-empresas#pequenas-medias-empresas",
    titulo: "Empresarial & Link Dedicado",
    descricao: "PME, Grandes Empresas e Governo com SLA corporativo",
    badge: "B2B",
    corBadge: "bg-[#283583]/10 text-[#283583] dark:bg-white/10 dark:text-[#88D1F5]",
  },
  {
    href: "/zona-rural#solucoes-agro",
    titulo: "Zona Rural & Agronegócio",
    descricao: "Chácaras e Fazendas · Fibra, Rádio AirGrid e Torres",
    badge: "Agro",
    corBadge: "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300",
  },
];

const INSTITUCIONAL_MENU = [
  {
    href: "/quem-somos",
    titulo: "Quem Somos",
    descricao: "18+ anos de história, nota 4,90/5 e menor ping (30 ms)",
  },
  {
    href: "/scm-anatel",
    titulo: "Transparência SCM / Anatel",
    descricao: "Outorga Ato nº 2.104/2012, documentos públicos e LGPD",
  },
  {
    href: "/indique",
    titulo: "Indique e Ganhe",
    descricao: "Indique amigos em Barra do Garças e região e ganhe benefícios",
  },
  {
    href: "/status",
    titulo: "Status da Rede",
    descricao: "Monitoramento em tempo real da infraestrutura Intervia",
  },
];

export function Cabecalho() {
  const pathname = usePathname() || "/";
  const router = useRouter();
  const headerRef = useRef<HTMLElement>(null);

  const [menuAberto, setMenuAberto] = useState(false);
  const [dropdownAberto, setDropdownAberto] = useState<"planos" | "institucional" | null>(null);
  const [busca, setBusca] = useState("");
  const [escalaFonte, setEscalaFonte] = useState<number>(100);
  const [altoContraste, setAltoContraste] = useState(false);
  const [painelAcessibilidade, setPainelAcessibilidade] = useState(false);
  const [vlibrasAtivo, setVlibrasAtivo] = useState(false);
  const [temaEscuro, setTemaEscuro] = useState(false);
  const [hashAtivo, setHashAtivo] = useState("");

  useEffect(() => {
    const syncHash = () => setHashAtivo(window.location.hash || "");
    syncHash();
    window.addEventListener("hashchange", syncHash);
    return () => window.removeEventListener("hashchange", syncHash);
  }, [pathname]);

  // Fecha menus ao trocar de rota
  useEffect(() => {
    setDropdownAberto(null);
    setMenuAberto(false);
    setPainelAcessibilidade(false);
  }, [pathname]);

  // Fecha dropdowns com Esc ou clique fora
  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") {
        setDropdownAberto(null);
        setPainelAcessibilidade(false);
        setMenuAberto(false);
      }
    }
    function onClickOutside(e: MouseEvent) {
      if (headerRef.current && !headerRef.current.contains(e.target as Node)) {
        setDropdownAberto(null);
        setPainelAcessibilidade(false);
      }
    }
    window.addEventListener("keydown", onKeyDown);
    document.addEventListener("mousedown", onClickOutside);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      document.removeEventListener("mousedown", onClickOutside);
    };
  }, []);

  // Restaura preferências de acessibilidade e tema
  useEffect(() => {
    try {
      const fonteSalva = Number(localStorage.getItem("intervia_escala_fonte") || "100");
      if (fonteSalva >= 87.5 && fonteSalva <= 125) {
        setEscalaFonte(fonteSalva);
        document.documentElement.style.fontSize = `${fonteSalva}%`;
      }
      const contrasteSalvo = localStorage.getItem("intervia_alto_contraste") === "1";
      if (contrasteSalvo) {
        setAltoContraste(true);
        document.documentElement.classList.add("contrast-125");
      }
      setTemaEscuro(document.documentElement.classList.contains("dark"));
    } catch {
      // ignora erro de storage
    }
  }, []);

  function ajustarFonte(delta: number) {
    const nova = Math.min(125, Math.max(87.5, escalaFonte + delta));
    setEscalaFonte(nova);
    document.documentElement.style.fontSize = `${nova}%`;
    try {
      localStorage.setItem("intervia_escala_fonte", String(nova));
    } catch {}
  }

  function alternarTema() {
    const novoEscuro = !temaEscuro;
    setTemaEscuro(novoEscuro);
    const html = document.documentElement;
    if (novoEscuro) {
      html.classList.add("dark");
      html.setAttribute("data-tema", "dark");
    } else {
      html.classList.remove("dark");
      html.setAttribute("data-tema", "light");
    }
    try {
      localStorage.setItem("intervia_tema_preferido", novoEscuro ? "dark" : "light");
      window.dispatchEvent(
        new CustomEvent("intervia_tema_alterado", { detail: { tema: novoEscuro ? "dark" : "light" } })
      );
    } catch {}
  }

  function alternarAltoContraste() {
    const proximo = !altoContraste;
    setAltoContraste(proximo);
    document.documentElement.classList.toggle("contrast-125", proximo);
    try {
      localStorage.setItem("intervia_alto_contraste", proximo ? "1" : "0");
    } catch {}
  }

  function resetarAcessibilidade() {
    setEscalaFonte(100);
    setAltoContraste(false);
    document.documentElement.style.fontSize = "100%";
    document.documentElement.classList.remove("contrast-125");
    try {
      localStorage.removeItem("intervia_escala_fonte");
      localStorage.removeItem("intervia_alto_contraste");
    } catch {}
  }

  function ativarVLibras() {
    if (typeof window === "undefined") return;
    setVlibrasAtivo(true);
    setPainelAcessibilidade(false);
    window.dispatchEvent(new CustomEvent("intervia:ativar-vlibras"));
  }

  function ativarNavegacaoGestos() {
    if (typeof window === "undefined") return;
    setPainelAcessibilidade(false);
    window.dispatchEvent(new CustomEvent("intervia:ativar-gestos"));
  }

  function handleBusca(e: React.FormEvent) {
    e.preventDefault();
    const termo = busca.trim().toLowerCase();
    if (!termo) {
      router.push("/cobertura");
      return;
    }
    if (termo.includes("velocidade") || termo.includes("speed") || termo.includes("ping")) {
      router.push("/teste-de-velocidade");
    } else if (
      termo.includes("boleto") ||
      termo.includes("fatura") ||
      termo.includes("pix") ||
      termo.includes("2 via") ||
      termo.includes("sac") ||
      termo.includes("reclam")
    ) {
      router.push("/sac-duvidas-reclamacoes");
    } else if (
      termo.includes("noticia") ||
      termo.includes("evento") ||
      termo.includes("social") ||
      termo.includes("instagram") ||
      termo.includes("imprensa")
    ) {
      router.push("/intervia-e-voce");
    } else if (termo.includes("quem somos") || termo.includes("historia") || termo.includes("empresa")) {
      router.push(termo.includes("empresa") && !termo.includes("quem") ? "/planos-empresas" : "/quem-somos");
    } else if (termo.includes("dedicado") || termo.includes("cnpj")) {
      router.push("/planos-empresas");
    } else if (termo.includes("plano") || termo.includes("mega") || termo.includes("giga") || termo.includes("assinar")) {
      router.push("/assinar");
    } else if (
      termo.includes("rural") ||
      termo.includes("fazenda") ||
      termo.includes("agro") ||
      termo.includes("sitio") ||
      termo.includes("chacara") ||
      termo.includes("radio")
    ) {
      router.push("/zona-rural");
    } else if (termo.includes("anatel") || termo.includes("lgpd") || termo.includes("scm")) {
      router.push("/scm-anatel");
    } else {
      router.push(`/cobertura?q=${encodeURIComponent(busca.trim())}`);
    }
    setBusca("");
    setMenuAberto(false);
  }

  const isEmpresas = pathname.startsWith("/planos-empresas");
  const isGrandesEmpresas =
    isEmpresas && (hashAtivo === "#grandes-empresas-governo" || hashAtivo === "#link-dedicado");
  const isPme = isEmpresas && !isGrandesEmpresas;
  const isZonaRural = pathname.startsWith("/zona-rural");

  const isPlanosAtivo =
    pathname.startsWith("/servicos") ||
    pathname.startsWith("/planos-empresas") ||
    pathname.startsWith("/zona-rural") ||
    pathname.startsWith("/assinar");

  const isInstitucionalAtivo =
    pathname.startsWith("/quem-somos") ||
    pathname.startsWith("/indique") ||
    pathname.startsWith("/status");

  return (
    <header ref={headerRef} className="sticky top-0 z-[70] shadow-sm">
      {/* 1. BARRA SUPERIOR UTILITÁRIA — SEGMENTAÇÃO DE PERFIL + LOCALIZAÇÃO + ACESSIBILIDADE */}
      <div className="bg-white dark:bg-[#070B19] border-b border-[#BDBCBC]/60 dark:border-slate-800 text-[#4A4A49] dark:text-slate-300">
        <div className="mx-auto max-w-7xl px-3 sm:px-6 h-9 lg:h-10 flex items-center justify-between gap-2 text-xs">
          {/* Esquerda: Segmentos claros (sem duplicar o menu principal) + Cidade */}
          <div className="flex items-center gap-3 lg:gap-4 min-w-0">
            <div className="hidden lg:flex items-center gap-4">
              <Link
                href="/#planos-para-voce"
                onClick={() => setHashAtivo("#planos-para-voce")}
                className={`py-1 font-semibold whitespace-nowrap border-b-2 transition-colors ${
                  !isEmpresas && !isZonaRural
                    ? "border-[#E40521] text-[#283583] dark:text-white"
                    : "border-transparent hover:text-[#283583] dark:hover:text-white"
                }`}
              >
                Para você
              </Link>
              <Link
                href="/planos-empresas#pequenas-medias-empresas"
                onClick={() => setHashAtivo("#pequenas-medias-empresas")}
                className={`py-1 font-semibold whitespace-nowrap border-b-2 transition-colors ${
                  isPme
                    ? "border-[#E40521] text-[#283583] dark:text-white"
                    : "border-transparent hover:text-[#283583] dark:hover:text-white"
                }`}
              >
                Pequenas e médias empresas
              </Link>
              <Link
                href="/planos-empresas#grandes-empresas-governo"
                onClick={() => setHashAtivo("#grandes-empresas-governo")}
                className={`hidden xl:inline-block py-1 font-semibold whitespace-nowrap border-b-2 transition-colors ${
                  isGrandesEmpresas
                    ? "border-[#E40521] text-[#283583] dark:text-white"
                    : "border-transparent hover:text-[#283583] dark:hover:text-white"
                }`}
              >
                Grandes empresas e governo
              </Link>
              <Link
                href="/zona-rural#planos-zona-rural"
                onClick={() => setHashAtivo("#planos-zona-rural")}
                className={`py-1 font-semibold whitespace-nowrap border-b-2 transition-colors ${
                  isZonaRural
                    ? "border-[#E40521] text-[#283583] dark:text-white"
                    : "border-transparent hover:border-[#E40521] text-[#0086CD] dark:text-[#88D1F5]"
                }`}
              >
                Zona Rural &amp; Agronegócio
              </Link>
            </div>
            <SeletorLocalizacaoCobertura />
          </div>

          {/* Direita: Busca Inteligente + Acessibilidade + Tema + Idioma */}
          <div className="flex items-center gap-1 sm:gap-2 shrink-0">
            <form onSubmit={handleBusca} className="hidden xl:flex items-center relative">
              <input
                type="search"
                value={busca}
                onChange={(e) => setBusca(e.target.value)}
                placeholder="Faça uma pergunta"
                aria-label="Faça uma pergunta ou pesquise planos"
                className="w-44 rounded-full border border-[#BDBCBC] dark:border-slate-700 bg-white dark:bg-[#0E152B] pl-3 pr-8 py-1 text-xs text-[#283583] dark:text-white placeholder:text-[#4A4A49]/70 dark:placeholder:text-slate-400 focus:outline-none focus:border-[#283583]"
              />
              <button
                type="submit"
                aria-label="Buscar"
                className="absolute right-0.5 top-0.5 bottom-0.5 px-2 rounded-full bg-[#283583] text-white hover:bg-[#1e2866] flex items-center justify-center"
              >
                <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2.5}
                    d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
                  />
                </svg>
              </button>
            </form>

            {/* VLibras */}
            <button
              type="button"
              onClick={ativarVLibras}
              title="Ativar tradutor de Libras (VLibras)"
              aria-label="Ativar tradutor de Libras (VLibras)"
              className={`hidden md:inline-flex items-center justify-center h-7 w-7 rounded-lg transition-colors ${
                vlibrasAtivo
                  ? "bg-[#283583] text-white"
                  : "text-[#283583] dark:text-[#88D1F5] hover:bg-[#F8FAFC] dark:hover:bg-slate-800"
              }`}
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={1.8}
                  d="M7 11.5V14m0-2.5v-6a1.5 1.5 0 113 0m-3 6a1.5 1.5 0 00-3 0v2a7.5 7.5 0 0015 0v-5a1.5 1.5 0 00-3 0m-6-3V11m0-5.5v-1a1.5 1.5 0 013 0v1m0 0V11m0-5.5a1.5 1.5 0 013 0v3m0 0V11"
                />
              </svg>
            </button>

            {/* Menu de Acessibilidade */}
            <div className="hidden md:block relative">
              <button
                type="button"
                onClick={() => setPainelAcessibilidade((v) => !v)}
                title="Opções de Acessibilidade"
                aria-label="Abrir opções de acessibilidade"
                aria-expanded={painelAcessibilidade}
                className={`inline-flex items-center justify-center h-7 w-7 rounded-lg transition-colors ${
                  painelAcessibilidade || altoContraste
                    ? "bg-[#283583] text-white"
                    : "text-[#283583] dark:text-[#88D1F5] hover:bg-[#F8FAFC] dark:hover:bg-slate-800"
                }`}
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                  <circle cx="12" cy="5" r="2" strokeWidth={1.8} />
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={1.8}
                    d="M5 9h14M12 9v5m0 0l-3 6m3-6l3 6"
                  />
                </svg>
              </button>

              {painelAcessibilidade && (
                <div className="absolute right-0 mt-2 w-60 rounded-2xl border border-[#BDBCBC] dark:border-slate-700 bg-white dark:bg-[#0E152B] p-3.5 shadow-xl z-50 space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-[#283583] dark:text-white">Acessibilidade Intervia</span>
                    <button
                      type="button"
                      onClick={() => setPainelAcessibilidade(false)}
                      className="text-xs text-slate-400 hover:text-slate-600"
                    >
                      ✕
                    </button>
                  </div>
                  <button
                    type="button"
                    onClick={alternarAltoContraste}
                    className="w-full rounded-xl border border-[#BDBCBC]/70 dark:border-slate-700 px-3 py-2 text-left text-xs font-semibold hover:bg-[#F8FAFC] dark:hover:bg-slate-800 flex items-center justify-between"
                  >
                    <span>Alto Contraste</span>
                    <span className={altoContraste ? "text-[#E40521] font-bold" : "text-slate-400"}>
                      {altoContraste ? "Ativo" : "Off"}
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={ativarVLibras}
                    className="w-full rounded-xl border border-[#BDBCBC]/70 dark:border-slate-700 px-3 py-2 text-left text-xs font-semibold hover:bg-[#F8FAFC] dark:hover:bg-slate-800"
                  >
                    Traduzir para Libras (VLibras)
                  </button>
                  <button
                    type="button"
                    onClick={ativarNavegacaoGestos}
                    className="w-full rounded-xl border border-[#BDBCBC]/70 dark:border-slate-700 px-3 py-2 text-left text-xs font-semibold hover:bg-[#F8FAFC] dark:hover:bg-slate-800"
                  >
                    Navegar por Gestos (Câmera)
                  </button>
                  <button
                    type="button"
                    onClick={resetarAcessibilidade}
                    className="w-full rounded-xl bg-[#283583]/10 dark:bg-[#88D1F5]/15 px-3 py-1.5 text-center text-xs font-semibold text-[#283583] dark:text-[#88D1F5]"
                  >
                    Restaurar Padrão ({escalaFonte}%)
                  </button>
                </div>
              )}
            </div>

            {/* Alternador Tema Claro-Escuro */}
            <button
              type="button"
              onClick={alternarTema}
              title={temaEscuro ? "Alternar para Modo Claro" : "Alternar para Modo Escuro"}
              aria-label="Alternar tema claro e escuro"
              className="inline-flex items-center justify-center h-7 w-7 rounded-lg text-[#283583] dark:text-[#88D1F5] hover:bg-[#F8FAFC] dark:hover:bg-slate-800 transition-colors"
            >
              <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" aria-hidden="true">
                <circle cx="12" cy="12" r="8" strokeWidth={2} />
                <path d="M12 4a8 8 0 000 16V4z" fill="currentColor" />
              </svg>
            </button>

            {/* A- / A+ */}
            <div className="hidden md:inline-flex items-center border-l border-[#BDBCBC]/60 dark:border-slate-700 pl-1.5 gap-0.5">
              <button
                type="button"
                onClick={() => ajustarFonte(-6.25)}
                title="Diminuir tamanho da fonte"
                aria-label="Diminuir tamanho da fonte"
                className="px-1.5 py-0.5 rounded font-bold text-xs text-[#283583] dark:text-[#88D1F5] hover:bg-[#F8FAFC] dark:hover:bg-slate-800"
              >
                A-
              </button>
              <button
                type="button"
                onClick={() => ajustarFonte(6.25)}
                title="Aumentar tamanho da fonte"
                aria-label="Aumentar tamanho da fonte"
                className="px-1.5 py-0.5 rounded font-bold text-xs text-[#283583] dark:text-[#88D1F5] hover:bg-[#F8FAFC] dark:hover:bg-slate-800"
              >
                A+
              </button>
            </div>

            {/* Idiomas */}
            <div className="border-l border-[#BDBCBC]/60 dark:border-slate-700 pl-1.5">
              <SeletorIdiomas variante="desktop" />
            </div>
          </div>
        </div>
      </div>

      {/* 2. BARRA PRINCIPAL TELECOM INTERVIA (#283583 — LIMPA, LÓGICA E ORIENTADA A ENGAJAMENTO) */}
      <div className="bg-[#283583] text-white">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 h-16 sm:h-[68px] flex items-center justify-between gap-4">
          {/* Logo Negativa Oficial */}
          <Link
            href="/"
            className="flex items-center shrink-0 group"
            aria-label="Intervia Fibra Óptica - Página inicial"
          >
            <img
              src="/imagens/marca/intervia-principal-negativa-azul-claro.svg"
              alt="Intervia"
              className="h-8 sm:h-9 w-auto min-w-[120px] transition-transform duration-200 group-hover:scale-[1.02]"
            />
          </Link>

          {/* Navegação Principal Desktop — 5 Entradas Estratégicas com Mega-Menu */}
          <nav aria-label="Navegação principal" className="hidden lg:flex items-center gap-1.5">
            {/* 1. PLANOS (Mega-Menu de Conversão) */}
            <div
              className="relative"
              onMouseEnter={() => setDropdownAberto("planos")}
              onMouseLeave={() => setDropdownAberto((v) => (v === "planos" ? null : v))}
            >
              <button
                type="button"
                onClick={() => setDropdownAberto((v) => (v === "planos" ? null : "planos"))}
                aria-expanded={dropdownAberto === "planos"}
                aria-haspopup="menu"
                className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-sm font-semibold transition-colors whitespace-nowrap ${
                  isPlanosAtivo || dropdownAberto === "planos"
                    ? "bg-white/15 text-[#88D1F5]"
                    : "text-white/95 hover:bg-white/10 hover:text-[#88D1F5]"
                }`}
              >
                <span>Planos</span>
                <svg
                  className={`w-3.5 h-3.5 transition-transform duration-200 ${
                    dropdownAberto === "planos" ? "rotate-180" : ""
                  }`}
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M19 9l-7 7-7-7" />
                </svg>
              </button>

              {dropdownAberto === "planos" && (
                <div className="absolute left-0 top-full pt-2 w-[620px] z-50">
                  <div className="rounded-3xl border border-[#BDBCBC]/60 dark:border-slate-700 bg-white dark:bg-[#0E152B] p-5 shadow-2xl grid grid-cols-12 gap-4 text-[#4A4A49] dark:text-slate-200">
                    <div className="col-span-7 space-y-1.5">
                      <p className="px-2.5 pb-1 text-[11px] font-bold uppercase tracking-wider text-[#0086CD] dark:text-[#88D1F5]">
                        Escolha a internet ideal para você
                      </p>
                      {PLANOS_MENU.map((item) => (
                        <Link
                          key={item.href}
                          href={item.href}
                          onClick={() => setDropdownAberto(null)}
                          className="block rounded-2xl p-2.5 hover:bg-[#F8FAFC] dark:hover:bg-slate-800/70 transition-colors group"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-sm font-bold text-[#283583] dark:text-white group-hover:text-[#0086CD] dark:group-hover:text-[#88D1F5]">
                              {item.titulo}
                            </span>
                            <span className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${item.corBadge}`}>
                              {item.badge}
                            </span>
                          </div>
                          <p className="mt-0.5 text-xs text-[#4A4A49]/85 dark:text-slate-400">
                            {item.descricao}
                          </p>
                        </Link>
                      ))}
                    </div>

                    {/* Card de Conversão Rápida */}
                    <div className="col-span-5 flex flex-col justify-between rounded-2xl bg-gradient-to-br from-[#283583] to-[#172159] p-4 text-white">
                      <div>
                        <span className="inline-flex rounded-full bg-white/15 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#88D1F5]">
                          Catálogo Completo
                        </span>
                        <h3 className="mt-2.5 text-base font-bold leading-snug">
                          Compare todos os 24 planos da Intervia
                        </h3>
                        <p className="mt-1.5 text-xs text-white/80 leading-relaxed">
                          Filtre por Fibra Ultra, Residencial, Empresas ou Zona Rural e contrate sem burocracia.
                        </p>
                      </div>
                      <div className="mt-4 space-y-2">
                        <Link
                          href="/assinar"
                          onClick={() => setDropdownAberto(null)}
                          className="block w-full rounded-full bg-[#E40521] hover:bg-[#c5041c] px-4 py-2 text-center text-xs font-bold text-white shadow-sm transition-colors"
                        >
                          Ver Todos os Planos →
                        </Link>
                        <Link
                          href="/cobertura#verificar-cobertura"
                          onClick={() => setDropdownAberto(null)}
                          className="block w-full rounded-full border border-white/25 hover:bg-white/10 px-4 py-1.5 text-center text-[11px] font-semibold text-[#88D1F5] transition-colors"
                        >
                          Consultar meu CEP / GPS
                        </Link>
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* 2. COBERTURA */}
            <Link
              href="/cobertura#verificar-cobertura"
              className={`px-3 py-2 rounded-xl text-sm font-semibold transition-colors whitespace-nowrap ${
                pathname.startsWith("/cobertura")
                  ? "bg-white/15 text-[#88D1F5]"
                  : "text-white/95 hover:bg-white/10 hover:text-[#88D1F5]"
              }`}
            >
              Cobertura
            </Link>

            {/* 3. TESTE DE VELOCIDADE */}
            <Link
              href="/teste-de-velocidade#medidor-velocidade"
              className={`px-3 py-2 rounded-xl text-sm font-semibold transition-colors whitespace-nowrap ${
                pathname.startsWith("/teste-de-velocidade")
                  ? "bg-white/15 text-[#88D1F5]"
                  : "text-white/95 hover:bg-white/10 hover:text-[#88D1F5]"
              }`}
            >
              Teste de Velocidade
            </Link>

            {/* 4. INTERVIA E VOCÊ (Hub Editorial & Social) */}
            <Link
              href="/intervia-e-voce"
              className={`inline-flex items-center gap-1.5 px-2.5 xl:px-3 py-2 rounded-xl text-sm font-semibold transition-colors whitespace-nowrap ${
                pathname.startsWith("/intervia-e-voce")
                  ? "bg-white/15 text-[#88D1F5]"
                  : "text-white/95 hover:bg-white/10 hover:text-[#88D1F5]"
              }`}
            >
              <span>Intervia e Você</span>
              <span className="h-1.5 w-1.5 rounded-full bg-[#88D1F5]" aria-hidden="true" />
            </Link>

            {/* 5. TRANSPARÊNCIA SCM / ANATEL */}
            <Link
              href="/scm-anatel"
              className={`px-2.5 xl:px-3 py-2 rounded-xl text-sm font-semibold transition-colors whitespace-nowrap ${
                pathname.startsWith("/scm-anatel")
                  ? "bg-white/15 text-[#88D1F5]"
                  : "text-white/95 hover:bg-white/10 hover:text-[#88D1F5]"
              }`}
            >
              SCM / Anatel
            </Link>

            {/* 6. A INTERVIA (Dropdown Institucional & Confiança) */}
            <div
              className="relative"
              onMouseEnter={() => setDropdownAberto("institucional")}
              onMouseLeave={() => setDropdownAberto((v) => (v === "institucional" ? null : v))}
            >
              <button
                type="button"
                onClick={() =>
                  setDropdownAberto((v) => (v === "institucional" ? null : "institucional"))
                }
                aria-expanded={dropdownAberto === "institucional"}
                aria-haspopup="menu"
                className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-sm font-semibold transition-colors whitespace-nowrap ${
                  isInstitucionalAtivo || dropdownAberto === "institucional"
                    ? "bg-white/15 text-[#88D1F5]"
                    : "text-white/95 hover:bg-white/10 hover:text-[#88D1F5]"
                }`}
              >
                <span>A Intervia</span>
                <svg
                  className={`w-3.5 h-3.5 transition-transform duration-200 ${
                    dropdownAberto === "institucional" ? "rotate-180" : ""
                  }`}
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M19 9l-7 7-7-7" />
                </svg>
              </button>

              {dropdownAberto === "institucional" && (
                <div className="absolute right-0 top-full pt-2 w-80 z-50">
                  <div className="rounded-3xl border border-[#BDBCBC]/60 dark:border-slate-700 bg-white dark:bg-[#0E152B] p-3.5 shadow-2xl space-y-1 text-[#4A4A49] dark:text-slate-200">
                    <p className="px-2.5 pb-1 text-[11px] font-bold uppercase tracking-wider text-[#0086CD] dark:text-[#88D1F5]">
                      Credibilidade &amp; Transparência
                    </p>
                    {INSTITUCIONAL_MENU.map((item) => (
                      <Link
                        key={item.href}
                        href={item.href}
                        onClick={() => setDropdownAberto(null)}
                        className="block rounded-2xl p-2.5 hover:bg-[#F8FAFC] dark:hover:bg-slate-800/70 transition-colors group"
                      >
                        <p className="text-sm font-bold text-[#283583] dark:text-white group-hover:text-[#0086CD] dark:group-hover:text-[#88D1F5]">
                          {item.titulo}
                        </p>
                        <p className="mt-0.5 text-xs text-[#4A4A49]/85 dark:text-slate-400">
                          {item.descricao}
                        </p>
                      </Link>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </nav>

          {/* Ações Direita: CTA Único Vermelho + SAC */}
          <div className="flex items-center gap-2 sm:gap-2.5 shrink-0">
            <Link
              href="/assinar"
              className="rounded-full bg-[#E40521] hover:bg-[#c5041c] hover:shadow-md hover:-translate-y-0.5 active:scale-[0.98] px-4 sm:px-5 py-2 text-xs sm:text-sm font-bold text-white shadow-sm transition-all whitespace-nowrap"
            >
              Assinar
            </Link>

            <Link
              href="/sac-duvidas-reclamacoes"
              className="hidden sm:inline-flex items-center gap-1.5 rounded-full bg-white hover:bg-[#F8FAFC] px-3.5 py-2 text-xs sm:text-[13px] font-bold text-[#283583] shadow-sm transition-colors whitespace-nowrap"
            >
              <span className="hidden xl:inline">SAC - Dúvidas e Reclamações</span>
              <span className="xl:hidden">SAC &amp; Faturas</span>
            </Link>

            <button
              type="button"
              onClick={() => setMenuAberto((v) => !v)}
              aria-label="Abrir menu de navegação"
              aria-expanded={menuAberto}
              className="lg:hidden inline-flex items-center justify-center h-9 w-9 rounded-xl border border-white/25 text-white hover:bg-white/10"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d={menuAberto ? "M6 18L18 6M6 6l12 12" : "M4 6h16M4 12h16M4 18h16"}
                />
              </svg>
            </button>
          </div>
        </div>
      </div>

      {/* 3. MENU MOBILE DRAWER — ORGANIZADO POR JORNADA DO CLIENTE */}
      {menuAberto && (
        <div className="lg:hidden border-t border-[#BDBCBC]/70 dark:border-slate-800 bg-white dark:bg-[#070B19] px-4 py-4 space-y-4 shadow-2xl max-h-[82vh] overflow-y-auto">
          {/* Busca Rápida Mobile */}
          <form onSubmit={handleBusca} className="relative">
            <input
              type="search"
              value={busca}
              onChange={(e) => setBusca(e.target.value)}
              placeholder="Buscar planos, cobertura, 2ª via, eventos..."
              className="w-full rounded-xl border border-[#BDBCBC] dark:border-slate-700 bg-[#F8FAFC] dark:bg-[#0E152B] pl-3.5 pr-10 py-2.5 text-sm text-[#283583] dark:text-white outline-none focus:border-[#0086CD]"
            />
            <button
              type="submit"
              aria-label="Buscar"
              className="absolute right-2 top-1/2 -translate-y-1/2 rounded-lg bg-[#283583] p-1.5 text-white"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2.2}
                  d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
                />
              </svg>
            </button>
          </form>

          {/* Bloco 1: Planos por Perfil */}
          <div>
            <p className="mb-2 px-1 text-[11px] font-bold uppercase tracking-wider text-[#0086CD] dark:text-[#88D1F5]">
              Planos de Internet
            </p>
            <div className="grid grid-cols-1 gap-1.5">
              {PLANOS_MENU.map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setMenuAberto(false)}
                  className="flex items-center justify-between gap-2 rounded-xl border border-[#BDBCBC]/50 dark:border-slate-800 bg-[#F8FAFC] dark:bg-[#0E152B] px-3.5 py-2.5"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-[#283583] dark:text-white">{item.titulo}</p>
                    <p className="truncate text-xs text-[#4A4A49] dark:text-slate-400">{item.descricao}</p>
                  </div>
                  <span className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-bold ${item.corBadge}`}>
                    {item.badge}
                  </span>
                </Link>
              ))}
            </div>
          </div>

          {/* Bloco 2: Ferramentas & Comunidade */}
          <div>
            <p className="mb-2 px-1 text-[11px] font-bold uppercase tracking-wider text-[#0086CD] dark:text-[#88D1F5]">
              Ferramentas &amp; Comunidade
            </p>
            <div className="grid grid-cols-2 gap-2">
              <Link
                href="/cobertura#verificar-cobertura"
                onClick={() => setMenuAberto(false)}
                className="rounded-xl border border-[#BDBCBC]/60 dark:border-slate-800 px-3 py-2.5 text-center text-xs font-bold text-[#283583] dark:text-white hover:bg-[#F8FAFC]"
              >
                Cobertura
              </Link>
              <Link
                href="/teste-de-velocidade#medidor-velocidade"
                onClick={() => setMenuAberto(false)}
                className="rounded-xl border border-[#BDBCBC]/60 dark:border-slate-800 px-3 py-2.5 text-center text-xs font-bold text-[#283583] dark:text-white hover:bg-[#F8FAFC]"
              >
                Teste de Velocidade
              </Link>
              <Link
                href="/intervia-e-voce"
                onClick={() => setMenuAberto(false)}
                className="col-span-2 rounded-xl border border-[#0086CD]/40 bg-[#0086CD]/10 px-3 py-2.5 text-center text-xs font-bold text-[#283583] dark:text-[#88D1F5]"
              >
                Intervia e Você — Notícias, Eventos &amp; Redes Sociais
              </Link>
            </div>
          </div>

          {/* Bloco 3: Institucional */}
          <div>
            <p className="mb-2 px-1 text-[11px] font-bold uppercase tracking-wider text-[#0086CD] dark:text-[#88D1F5]">
              A Intervia
            </p>
            <div className="grid grid-cols-2 gap-2">
              {INSTITUCIONAL_MENU.map((item) => {
                const ativoMobile = pathname.startsWith(item.href);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setMenuAberto(false)}
                    className={`rounded-xl border px-3 py-2 text-center text-xs font-semibold transition-colors ${
                      ativoMobile
                        ? "border-[#0086CD] bg-[#283583] text-white"
                        : "border-[#BDBCBC]/50 dark:border-slate-800 text-[#283583] dark:text-slate-200"
                    }`}
                  >
                    {item.titulo}
                  </Link>
                );
              })}
            </div>
          </div>

          {/* CTAs Principais Mobile */}
          <div className="space-y-2 pt-1">
            <Link
              href="/assinar"
              onClick={() => setMenuAberto(false)}
              className="block rounded-full bg-[#E40521] hover:bg-[#c5041c] px-4 py-3 text-sm font-bold text-white text-center shadow-sm"
            >
              Assinar Agora — Ver Todos os Planos
            </Link>
            <Link
              href="/sac-duvidas-reclamacoes"
              onClick={() => setMenuAberto(false)}
              className="block rounded-full bg-[#283583] px-4 py-3 text-sm font-bold text-white text-center"
            >
              SAC - Dúvidas e Reclamações
            </Link>
          </div>

          {/* Acessibilidade Mobile (acima dos botões flutuantes, com área de toque confortável) */}
          <div className="pt-2 border-t border-[#BDBCBC]/50 dark:border-slate-800 space-y-2 text-xs">
            <span className="block font-bold text-[#283583] dark:text-[#88D1F5]">Acessibilidade:</span>
            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={() => ajustarFonte(-6.25)}
                className="rounded-lg border border-[#BDBCBC] dark:border-slate-700 px-2.5 py-1.5 font-bold text-[#283583] dark:text-white"
              >
                A-
              </button>
              <button
                type="button"
                onClick={() => ajustarFonte(6.25)}
                className="rounded-lg border border-[#BDBCBC] dark:border-slate-700 px-2.5 py-1.5 font-bold text-[#283583] dark:text-white"
              >
                A+
              </button>
              <button
                type="button"
                onClick={alternarAltoContraste}
                className="rounded-lg border border-[#BDBCBC] dark:border-slate-700 px-2.5 py-1.5 font-bold text-[#283583] dark:text-white"
              >
                Contraste
              </button>
              <button
                type="button"
                onClick={() => {
                  ativarVLibras();
                  setMenuAberto(false);
                }}
                className="rounded-lg bg-[#283583] px-3 py-1.5 font-bold text-white"
              >
                VLibras
              </button>
              <button
                type="button"
                onClick={() => {
                  ativarNavegacaoGestos();
                  setMenuAberto(false);
                }}
                className="rounded-lg bg-[#0086CD]/15 dark:bg-[#88D1F5]/15 border border-[#0086CD]/30 px-3 py-1.5 font-bold text-[#0086CD] dark:text-[#88D1F5]"
              >
                Gestos (Câmera)
              </button>
            </div>
          </div>

          {/* Rodapé Rápido do Drawer */}
          <div className="pt-2 border-t border-[#BDBCBC]/50 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2 text-xs text-[#4A4A49] dark:text-slate-400">
            <div className="flex flex-wrap items-center gap-3">
              <a
                href="https://wa.me/5566984130316"
                target="_blank"
                rel="noopener noreferrer"
                className="font-semibold text-[#283583] dark:text-[#88D1F5] hover:underline"
              >
                WhatsApp: (66) 9 8413-0316
              </a>
              <a href="tel:+5566996808161" className="font-semibold hover:underline">
                Ligação: (66) 9 9680-8161
              </a>
            </div>
            <Link
              href="/status"
              onClick={() => setMenuAberto(false)}
              className="font-semibold text-emerald-600 dark:text-emerald-400"
            >
              ● Status
            </Link>
          </div>
        </div>
      )}
    </header>
  );
}

export default Cabecalho;
