"use client";

import { useEffect, useState, useRef, useCallback, useMemo } from "react";
import { useRouter, usePathname } from "next/navigation";
import Link from "next/link";
import Modal from "@/componentes/ui/modal";
import SeletorIdiomas from "@/componentes/ui/SeletorIdiomas";
import AlternadorTema from "@/componentes/ui/AlternadorTema";
import { obterUrlApi } from "@/lib/api";

import {
  IconeGrafico,
  IconeRobo,
  IconeFoguete,
  IconeEscudo,
  IconeWhatsApp,
  IconeDocumento,
  IconeMaleta,
  IconeLapis,
  IconeEtiqueta,
  IconeEmail,
  IconeUsuarios,
  IconeUsuario,
  IconeCadeado,
  IconeEngrenagem,
} from "@/componentes/ui/IconesModernos";

interface AdminLayoutProps {
  children: React.ReactNode;
  titulo?: string;
  subtitulo?: string;
}

interface MenuItem {
  nome: string;
  href: string;
  tipo: string;
  badge?: string;
}

interface MenuGrupo {
  id: string;
  titulo: string;
  descricao: string;
  itens: MenuItem[];
}

const ROTAS_ADMIN_DESABILITADAS = [
  "/admin/agendamentos",
  "/admin/clientes",
  "/admin/nfse",
  "/admin/canais",
  "/admin/depoimentos",
  "/admin/paginas",
  "/admin/faqs",
  "/admin/servicos/analytics",
  "/admin/leads-chat",
  "/admin/contatos",
];

const gruposMenu: MenuGrupo[] = [
  {
    id: "operacao",
    titulo: "Operação & SAC",
    descricao: "Cockpit, pós-venda com SLA 24h e FAQ dinâmico",
    itens: [
      { nome: "Dashboard Cockpit", href: "/admin/dashboard", tipo: "dashboard" },
      { nome: "Central de Pós-Venda & SLA", href: "/admin/pos-venda", tipo: "analytics", badge: "SLA 24h" },
      { nome: "FAQ Rico (SAC & Home)", href: "/admin/faq-sac", tipo: "paginas", badge: "Mídia" },
    ],
  },
  {
    id: "cms",
    titulo: "Planos, Site & Conteúdo ISP",
    descricao: "Planos fibra/rádio, cobertura CEP, banners, LPs e Hub",
    itens: [
      { nome: "Planos & Serviços Fibra", href: "/admin/servicos", tipo: "servicos" },
      { nome: "Áreas de Cobertura (CEP)", href: "/admin/cobertura", tipo: "paginas", badge: "ISP" },
      { nome: "Banners Promocionais", href: "/admin/banners", tipo: "paginas", badge: "HERO" },
      { nome: "Landing Pages & Ads", href: "/admin/landing-pages", tipo: "landing-pages", badge: "CRO" },
      { nome: "Intervia e Você (Hub)", href: "/admin/intervia-e-voce", tipo: "paginas", badge: "2026" },
      { nome: "Teste de Velocidade (Ookla)", href: "/admin/speedtest", tipo: "analytics", badge: "Net" },
      { nome: "Quem Somos (Institucional)", href: "/admin/quem-somos", tipo: "paginas" },
      { nome: "SCM / Anatel & Documentos", href: "/admin/scm-anatel", tipo: "politicas", badge: "SCM" },
    ],
  },
  {
    id: "google_meta",
    titulo: "Google & Meta",
    descricao: "Gestão completa Google Analytics, GBP, SEO e Meta Social",
    itens: [
      { nome: "Google Analytics (GA4)", href: "/admin/analytics", tipo: "analytics", badge: "GA4" },
      { nome: "Google Business (GBP)", href: "/admin/google-business", tipo: "analytics", badge: "Maps" },
      { nome: "SEO & Rank Google", href: "/admin/seo", tipo: "servicos-analytics", badge: "SEO" },
      { nome: "Meta (Instagram & FB)", href: "/admin/meta-social", tipo: "analytics", badge: "Meta" },
    ],
  },
  {
    id: "governanca",
    titulo: "Governança, LGPD & Segurança",
    descricao: "Privacidade, auditoria, acessos RBAC e configurações",
    itens: [
      { nome: "Políticas & Termos", href: "/admin/politicas", tipo: "politicas" },
      { nome: "Demandas LGPD (Art. 18)", href: "/admin/solicitacoes-lgpd", tipo: "solicitacoes-lgpd", badge: "LGPD" },
      { nome: "Trilha de Auditoria", href: "/admin/auditoria", tipo: "auditoria" },
      { nome: "Perfis & Permissões", href: "/admin/perfis-permissoes", tipo: "politicas", badge: "RBAC" },
      { nome: "Usuários & Acessos", href: "/admin/usuarios", tipo: "usuarios" },
      { nome: "Sessões & Dispositivos", href: "/admin/sessoes", tipo: "sessoes" },
      { nome: "Meu Perfil & 2FA", href: "/admin/perfil", tipo: "perfil", badge: "2FA" },
      { nome: "Configurações Globais", href: "/admin/configuracoes", tipo: "configuracoes" },
    ],
  },
];

function renderMenuIcon(tipo: string, className = "w-4 h-4") {
  switch (tipo) {
    case "dashboard":
      return <IconeGrafico className={className} />;
    case "clientes":
      return <IconeUsuarios className={className} />;
    case "nfse":
      return (
        <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={1.8}
            d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"
          />
        </svg>
      );
    case "leads-chat":
      return <IconeRobo className={className} />;
    case "landing-pages":
      return <IconeFoguete className={className} />;
    case "servicos":
      return <IconeFoguete className={className} />;
    case "depoimentos":
      return (
        <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M11.049 2.927c.3-.921 1.603-.921 1.902 0l1.519 4.674a1 1 0 00.95.69h4.915c.969 0 1.371 1.24.588 1.81l-3.976 2.888a1 1 0 00-.363 1.118l1.518 4.674c.3.922-.755 1.688-1.538 1.118l-3.976-2.888a1 1 0 00-1.176 0l-3.976 2.888c-.783.57-1.838-.197-1.538-1.118l1.518-4.674a1 1 0 00-.363-1.118l-3.976-2.888c-.784-.57-.38-1.81.588-1.81h4.914a1 1 0 00.951-.69l1.519-4.674z" />
        </svg>
      );
    case "servicos-analytics":
      return <IconeGrafico className={className} />;
    case "analytics":
      return (
        <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M3.055 11H5a2 2 0 012 2v1a2 2 0 002 2 2 2 0 012 2v2.945M8 3.935V5.5A2.5 2.5 0 0010.5 8h.5a2 2 0 012 2 2 2 0 104 0 2 2 0 012-2h1.064M15 20.488V18a2 2 0 012-2h3.064M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
        </svg>
      );
    case "politicas":
    case "solicitacoes-lgpd":
      return <IconeEscudo className={className} />;
    case "canais":
      return <IconeWhatsApp className={className} />;
    case "paginas":
      return <IconeDocumento className={className} />;
    case "projetos":
      return <IconeMaleta className={className} />;
    case "artigos":
      return <IconeLapis className={className} />;
    case "categorias":
      return <IconeEtiqueta className={className} />;
    case "contatos":
      return <IconeEmail className={className} />;
    case "usuarios":
      return <IconeUsuarios className={className} />;
    case "sessoes":
      return <IconeCadeado className={className} />;
    case "auditoria":
      return (
        <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-3 7h3m-3 4h3m-6-4h.01M9 16h.01" />
        </svg>
      );
    case "perfil":
      return <IconeUsuario className={className} />;
    case "configuracoes":
      return <IconeEngrenagem className={className} />;
    default:
      return <IconeDocumento className={className} />;
  }
}

const TEMPO_LIMITE_INATIVIDADE_MS = 3 * 60 * 60 * 1000; // 3 horas (10.800.000 ms)
const TEMPO_AVISO_INATIVIDADE_MS = TEMPO_LIMITE_INATIVIDADE_MS - 60 * 1000; // Aviso 1 minuto antes (2h59m)

export default function AdminLayout({ children, titulo, subtitulo }: AdminLayoutProps) {
  const [autenticado, setAutenticado] = useState(false);
  const [encerrandoSessao, setEncerrandoSessao] = useState(false);
  const [menuMobileAberto, setMenuMobileAberto] = useState(false);
  const [confirmarSaida, setConfirmarSaida] = useState(false);
  const [avisoInatividadeAberto, setAvisoInatividadeAberto] = useState(false);
  const [segundosRestantes, setSegundosRestantes] = useState(30);
  const [tempoDecorridoSessao, setTempoDecorridoSessao] = useState(0);
  const [relogioBrasilia, setRelogioBrasilia] = useState<string>("");
  const [gruposAbertos, setGruposAbertos] = useState<Record<string, boolean>>({
    operacao: true,
    cms: true,
    google_meta: true,
    governanca: true,
  });

  const router = useRouter();
  const pathname = usePathname();
  const baseUrl = obterUrlApi();

  // Bloqueia acesso direto a módulos desabilitados do painel
  useEffect(() => {
    if (!pathname) return;
    const desabilitada = ROTAS_ADMIN_DESABILITADAS.some(
      (rota) => pathname === rota || pathname.startsWith(`${rota}/`)
    );
    if (desabilitada) {
      router.replace("/admin/dashboard");
    }
  }, [pathname, router]);

  // Relógio ao vivo horário de Brasília (UTC-3)
  useEffect(() => {
    const atualizarRelogio = () => {
      try {
        const agora = new Date();
        setRelogioBrasilia(
          agora.toLocaleTimeString("pt-BR", {
            timeZone: "America/Sao_Paulo",
            hour: "2-digit",
            minute: "2-digit",
            second: "2-digit",
          })
        );
      } catch (_) {
        setRelogioBrasilia("");
      }
    };
    atualizarRelogio();
    const interval = setInterval(atualizarRelogio, 1000);
    return () => clearInterval(interval);
  }, []);

  const alternarGrupo = (id: string) => {
    setGruposAbertos((prev) => ({
      ...prev,
      [id]: !prev[id],
    }));
  };

  const sair = useCallback(
    async (motivo?: string) => {
      setEncerrandoSessao(true);

      const token = typeof window !== "undefined" ? localStorage.getItem("token") : null;

      // 1. Limpeza Imediata de Credenciais Locais (Zero-Trust)
      if (typeof window !== "undefined") {
        try {
          localStorage.removeItem("token");
          localStorage.removeItem("tokenAtualizacao");
          localStorage.removeItem("ultimoAcessoAdmin");
          if (motivo) {
            sessionStorage.setItem("mensagemLogin", motivo);
          } else {
            sessionStorage.removeItem("mensagemLogin");
          }
        } catch (_) {}
      }

      // 2. Notificação ao Backend em Segundo Plano (Non-blocking com timeout de 1.5s)
      if (token) {
        try {
          const controller = new AbortController();
          const timeoutId = setTimeout(() => controller.abort(), 1500);

          await fetch(`${baseUrl}/admin/auth/sair`, {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              Authorization: `Bearer ${token}`,
            },
            body: JSON.stringify({
              motivo: motivo?.includes("inatividade")
                ? "TIMEOUT_INATIVIDADE_3H"
                : "LOGOUT_VOLUNTARIO",
            }),
            signal: controller.signal,
            keepalive: true,
          }).catch(() => {});

          clearTimeout(timeoutId);
        } catch (_) {}
      }

      // 3. Forçar Desautenticação e Redirecionamento Definitivo para Login
      setAutenticado(false);
      setConfirmarSaida(false);

      if (typeof window !== "undefined") {
        window.location.replace("/admin");
      } else {
        router.push("/admin");
      }
    },
    [baseUrl, router]
  );

  const renovarAtividade = () => {
    if (typeof window !== "undefined") {
      localStorage.setItem("ultimoAcessoAdmin", Date.now().toString());
    }
    setAvisoInatividadeAberto(false);
    setSegundosRestantes(30);
    setTempoDecorridoSessao(0);
  };

  useEffect(() => {
    if (typeof window === "undefined") return;

    const token = localStorage.getItem("token");
    if (!token) {
      window.location.replace("/admin");
      return;
    }

    const agora = Date.now();
    const ultimoAcessoStr = localStorage.getItem("ultimoAcessoAdmin");
    const ultimoAcesso = ultimoAcessoStr ? Number(ultimoAcessoStr) : agora;

    // Se já passou mais de 3 horas desde a última atividade
    if (ultimoAcessoStr && agora - ultimoAcesso >= TEMPO_LIMITE_INATIVIDADE_MS) {
      sair("Sua sessão expirou por inatividade (3 horas). Por favor, realize o login novamente.");
      return;
    }

    localStorage.setItem("ultimoAcessoAdmin", agora.toString());
    setAutenticado(true);

    const registrarAtividade = () => {
      if (!avisoInatividadeAberto) {
        localStorage.setItem("ultimoAcessoAdmin", Date.now().toString());
      }
    };

    const eventos = ["mousemove", "mousedown", "keydown", "scroll", "touchstart", "click"];
    eventos.forEach((ev) => window.addEventListener(ev, registrarAtividade, { passive: true }));

    // Verificador contínuo a cada 1 segundo para precisão da contagem regressiva
    const intervaloChecagem = setInterval(() => {
      const atual = Date.now();
      const ultima = Number(localStorage.getItem("ultimoAcessoAdmin") || atual);
      const tempoDecorrido = atual - ultima;
      setTempoDecorridoSessao(tempoDecorrido);

      if (tempoDecorrido >= TEMPO_LIMITE_INATIVIDADE_MS) {
        clearInterval(intervaloChecagem);
        sair("Sua sessão foi encerrada automaticamente após 3 horas de inatividade por motivos de segurança.");
      } else if (tempoDecorrido >= TEMPO_AVISO_INATIVIDADE_MS) {
        setAvisoInatividadeAberto(true);
        const restanteSeg = Math.max(1, Math.ceil((TEMPO_LIMITE_INATIVIDADE_MS - tempoDecorrido) / 1000));
        setSegundosRestantes(restanteSeg);
      } else {
        setAvisoInatividadeAberto(false);
      }
    }, 1000);

    return () => {
      eventos.forEach((ev) => window.removeEventListener(ev, registrarAtividade));
      clearInterval(intervaloChecagem);
    };
  }, [router, avisoInatividadeAberto, sair]);

  useEffect(() => {
    setMenuMobileAberto(false);
  }, [pathname]);

  // Descobre o item ativo e grupo para o breadcrumb
  const breadcrumbInfo = useMemo(() => {
    for (const grupo of gruposMenu) {
      for (const item of grupo.itens) {
        if (
          pathname === item.href ||
          (item.href !== "/admin/dashboard" && pathname.startsWith(item.href))
        ) {
          return { grupo: grupo.titulo, item: item.nome };
        }
      }
    }
    return { grupo: "Área Restrita", item: "Visão Geral" };
  }, [pathname]);

  // Tempo restante amigável para exibição discreta no cockpit
  const tempoRestanteFormatado = useMemo(() => {
    const restanteMs = Math.max(0, TEMPO_LIMITE_INATIVIDADE_MS - tempoDecorridoSessao);
    const totalSeg = Math.floor(restanteMs / 1000);
    const horas = Math.floor(totalSeg / 3600);
    const min = Math.floor((totalSeg % 3600) / 60);
    const seg = totalSeg % 60;
    const mm = min < 10 ? `0${min}` : `${min}`;
    const ss = seg < 10 ? `0${seg}` : `${seg}`;
    return horas > 0 ? `${horas}:${mm}:${ss}` : `${min}:${ss}`;
  }, [tempoDecorridoSessao]);

  if (!autenticado) {
    return (
      <div className="min-h-screen bg-[#09090B] flex items-center justify-center">
        <div className="flex flex-col items-center gap-3">
          <div className="animate-spin rounded-full h-9 w-9 border-b-2 border-primary-500" />
          <span className="text-xs font-mono text-zinc-400">Verificando Credenciais Zero-Trust...</span>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen w-full max-w-[100vw] overflow-x-clip bg-slate-50 dark:bg-[#09090B] text-slate-900 dark:text-slate-100 flex flex-col transition-colors duration-200">
      {/* ========================================================================= */}
      {/* COCKPIT HEADER SUPERIOR (BREADCRUMB, BRASÍLIA CLOCK, SESSÃO, ATALHOS)     */}
      {/* ========================================================================= */}
      <header className="sticky top-0 z-40 w-full bg-white/95 dark:bg-[#111114]/95 backdrop-blur-xl border-b border-slate-200/80 dark:border-white/10 px-3 sm:px-6 lg:px-8 py-2.5 sm:py-3 transition-colors">
        <div className="max-w-[1720px] mx-auto flex items-center justify-between gap-2 sm:gap-4 min-w-0">
          {/* Lado Esquerdo: Botão Mobile + Breadcrumb Inteligente */}
          <div className="flex items-center gap-2 sm:gap-3 min-w-0 flex-1">
            <button
              type="button"
              onClick={() => setMenuMobileAberto(!menuMobileAberto)}
              className="lg:hidden min-w-[44px] min-h-[44px] shrink-0 flex items-center justify-center rounded-xl bg-slate-100 dark:bg-[#18181B] border border-slate-200 dark:border-white/15 text-slate-700 dark:text-zinc-200 hover:bg-slate-200 dark:hover:bg-white/10 transition-colors"
              aria-label="Abrir Menu Administrativo"
            >
              <svg className="w-5 h-5" aria-hidden="true" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
              </svg>
            </button>

            {/* Breadcrumb Cockpit */}
            <nav className="flex items-center gap-1.5 sm:gap-2 text-xs sm:text-sm min-w-0" aria-label="Breadcrumb">
              <Link
                href="/admin/dashboard"
                className="font-extrabold text-slate-900 dark:text-white flex items-center gap-1.5 hover:text-primary-600 dark:hover:text-primary-400 transition-colors shrink-0"
              >
                <span className="w-2 h-2 rounded-full bg-emerald-500" aria-hidden="true" />
                <span className="text-slate-900 dark:text-white font-black tracking-tight hidden sm:inline">
                  Intervia Core
                </span>
                <span className="text-slate-400 font-normal hidden sm:inline">/</span>
              </Link>
              <span className="text-slate-500 dark:text-slate-400 font-medium hidden md:inline truncate">
                {breadcrumbInfo.grupo}
              </span>
              <span className="text-slate-400 font-normal hidden md:inline">/</span>
              <span className="font-bold text-[#283583] dark:text-white bg-slate-100/90 dark:bg-white/5 px-2.5 py-1 rounded-xl border border-slate-200/80 dark:border-white/10 truncate max-w-[200px] sm:max-w-[280px] md:max-w-none">
                {breadcrumbInfo.item}
              </span>
            </nav>
          </div>

          {/* Lado Direito: Telemetria Horária, Sessão Ativa, Controles e Perfil */}
          <div className="flex items-center gap-1.5 sm:gap-3 shrink-0">
            {/* Relógio Brasília Oficial UTC-3 */}
            {relogioBrasilia && (
              <div
                className="hidden xl:flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-100 dark:bg-white/5 border border-slate-200 dark:border-white/10 text-xs font-mono text-slate-600 dark:text-slate-300"
                title="Horário Oficial de Brasília (UTC-3)"
              >
                <span className="w-1.5 h-1.5 rounded-full bg-cyan-500 animate-ping" />
                <span>BRT {relogioBrasilia}</span>
              </div>
            )}

            {/* Contador de Sessão Regressiva 3 Horas (Discreto) */}
            <button
              onClick={renovarAtividade}
              className="hidden sm:flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-xl bg-amber-500/10 hover:bg-amber-500/20 border border-amber-500/30 text-amber-700 dark:text-amber-300 text-xs font-mono font-medium transition-all group"
              title="Clique para renovar a sessão por mais 3 horas"
            >
              <svg className="w-3.5 h-3.5 shrink-0 transition-transform group-hover:rotate-180" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
              <span className="hidden sm:inline">Sessão:</span>
              <span className="font-bold">{tempoRestanteFormatado}</span>
            </button>

            {/* Atalho: Ver Site Público */}
            <Link
              href="/"
              target="_blank"
              rel="noopener noreferrer"
              className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-white/5 dark:hover:bg-white/10 border border-slate-200 dark:border-white/10 text-xs font-semibold text-slate-700 dark:text-slate-200 transition-all"
              title="Abrir portal público em nova aba"
            >
              <span>Ver Site</span>
              <svg className="w-3.5 h-3.5 text-slate-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" />
              </svg>
            </Link>

            {/* Idioma & Tema */}
            <div className="flex items-center gap-1 pl-1">
              <div className="hidden sm:block">
                <SeletorIdiomas />
              </div>
              <AlternadorTema />
            </div>

            {/* Perfil & Logout Direto */}
            <button
              onClick={() => setConfirmarSaida(true)}
              className="p-2 rounded-xl text-rose-500 hover:bg-rose-500/10 border border-transparent hover:border-rose-500/20 transition-all"
              title="Encerrar Sessão Segura"
              aria-label="Encerrar Sessão"
            >
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
              </svg>
            </button>
          </div>
        </div>
      </header>

      {/* ========================================================================= */}
      {/* CORPO PRINCIPAL COM SIDEBAR DESKTOP MODULAR & CONTEÚDO                   */}
      {/* ========================================================================= */}
      <div className="flex-1 flex max-w-[1720px] w-full min-w-0 mx-auto">
        {/* Sidebar Desktop Fixa/Sticky */}
        <aside className="hidden lg:flex flex-col w-60 xl:w-64 shrink-0 sticky top-14 h-[calc(100vh-3.5rem)] border-r border-slate-200/90 dark:border-white/10 bg-white dark:bg-[#111114]/95 backdrop-blur-2xl transition-colors">
          {/* Identidade Visual do Painel */}
          <div className="p-4 border-b border-slate-200/80 dark:border-white/10 flex items-center justify-between gap-2">
            <Link href="/admin/dashboard" className="flex items-center gap-2.5 group min-w-0">
              <img
                src="/imagens/marca/intervia-principal-colorida.svg"
                alt="Intervia Fibra Óptica"
                width={132}
                height={34}
                className="h-8 w-auto object-contain dark:hidden transition-transform group-hover:scale-[1.02]"
              />
              <img
                src="/imagens/marca/intervia-principal-negativa-azul-claro.svg"
                alt="Intervia Fibra Óptica"
                width={132}
                height={34}
                className="h-8 w-auto object-contain hidden dark:block transition-transform group-hover:scale-[1.02]"
              />
            </Link>

            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-mono font-bold bg-[#283583]/10 dark:bg-[#88D1F5]/15 text-[#283583] dark:text-[#88D1F5] border border-[#283583]/20 dark:border-[#88D1F5]/30 shrink-0">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
              PROD
            </span>
          </div>

          {/* Navegação Modular com Grupos Expansíveis */}
          <nav className="flex-1 min-h-0 p-4 pb-8 space-y-4 overflow-y-auto overscroll-contain custom-scrollbar">
            {gruposMenu.map((grupo) => {
              const estaAberto = gruposAbertos[grupo.id] ?? true;

              return (
                <div key={grupo.id} className="space-y-1">
                  {/* Cabeçalho do Grupo */}
                  <button
                    type="button"
                    onClick={() => alternarGrupo(grupo.id)}
                    className="w-full flex items-center justify-between px-2.5 py-1 text-left group"
                  >
                    <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-400 group-hover:text-primary-600 dark:group-hover:text-primary-400 transition-colors">
                      {grupo.titulo}
                    </span>
                    <svg
                      className={`w-3.5 h-3.5 text-slate-400 transition-transform duration-200 ${
                        estaAberto ? "rotate-0" : "-rotate-90"
                      }`}
                      fill="none"
                      viewBox="0 0 24 24"
                      stroke="currentColor"
                    >
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                    </svg>
                  </button>

                  {/* Itens do Grupo */}
                  {estaAberto && (
                    <div className="space-y-0.5 pt-0.5">
                      {grupo.itens.map((item) => {
                        const ativo =
                          pathname === item.href ||
                          (item.href !== "/admin/dashboard" && pathname.startsWith(item.href));

                        return (
                          <Link
                            key={item.href}
                            href={item.href}
                            className={`flex items-center justify-between px-3 py-2 rounded-xl text-xs font-semibold transition-all duration-200 ${
                              ativo
                                ? "bg-gradient-to-r from-[#EFF6FF] to-[#F5F3FF] dark:bg-none dark:bg-primary-500/15 text-[#1A73E8] dark:text-primary-300 border border-blue-200/90 dark:border-primary-500/30 shadow-[0_6px_16px_-6px_rgba(26,115,232,0.22)] dark:shadow-sm"
                                : "text-slate-600 dark:text-slate-400 hover:bg-[#F5F8FF] dark:hover:bg-white/[0.04] hover:text-slate-900 dark:hover:text-white"
                            }`}
                          >
                            <div className="flex items-center gap-2.5 min-w-0">
                              <span
                                className={`shrink-0 ${
                                  ativo ? "text-primary-600 dark:text-primary-400" : "text-slate-400 dark:text-slate-500"
                                }`}
                              >
                                {renderMenuIcon(item.tipo, "w-4 h-4")}
                              </span>
                              <span className="truncate">{item.nome}</span>
                            </div>

                            {item.badge && (
                              <span className="ml-2 px-1.5 py-0.5 rounded text-[9px] font-mono font-bold uppercase bg-primary-100 dark:bg-primary-500/20 text-primary-700 dark:text-primary-300 border border-primary-200 dark:border-primary-500/30">
                                {item.badge}
                              </span>
                            )}
                          </Link>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            })}
          </nav>

          {/* Rodapé da Sidebar: Info do Operador & Logout */}
          <div className="p-4 border-t border-slate-200/80 dark:border-white/10 bg-slate-50/50 dark:bg-white/[0.02]">
            <div className="flex items-center justify-between mb-3 px-1">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-slate-200 dark:bg-white/10 flex items-center justify-center font-bold text-xs text-slate-700 dark:text-white">
                  AD
                </div>
                <div>
                  <span className="block text-xs font-bold text-slate-900 dark:text-white leading-tight">
                    Administrador
                  </span>
                  <span className="block text-[10px] text-emerald-600 dark:text-emerald-400 font-medium">
                    ● Sessão Autorizada
                  </span>
                </div>
              </div>
            </div>

            <button
              onClick={() => setConfirmarSaida(true)}
              className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-xl text-xs font-bold text-rose-600 dark:text-rose-400 bg-rose-50 hover:bg-rose-100 dark:bg-rose-500/10 dark:hover:bg-rose-500/20 border border-rose-200 dark:border-rose-500/25 transition-all"
            >
              <svg className="w-3.5 h-3.5 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
              </svg>
              <span>Encerrar Sessão</span>
            </button>
          </div>
        </aside>

        {/* ========================================================================= */}
        {/* SLIDE-OVER DRAWER MOBILE MODERNO                                         */}
        {/* ========================================================================= */}
        {menuMobileAberto && (
          <div className="fixed inset-0 z-50 lg:hidden">
            {/* Backdrop */}
            <div
              className="fixed inset-0 bg-black/60 backdrop-blur-sm transition-opacity"
              onClick={() => setMenuMobileAberto(false)}
            />

            {/* Drawer */}
            <div
              role="dialog"
              aria-modal="true"
              aria-label="Menu administrativo mobile"
              className="fixed inset-y-0 left-0 max-w-xs w-full bg-white dark:bg-[#09090B] shadow-2xl p-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] flex flex-col z-50 border-r border-slate-200 dark:border-white/10"
            >
              <div className="flex items-center justify-between pb-4 mb-4 border-b border-slate-200 dark:border-white/10">
                <span className="font-extrabold text-base text-slate-900 dark:text-white">
                  Menu Administrativo
                </span>
                <button
                  type="button"
                  onClick={() => setMenuMobileAberto(false)}
                  className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-xl text-slate-500 dark:text-zinc-400 hover:bg-slate-100 dark:hover:bg-white/10"
                  aria-label="Fechar menu"
                >
                  <svg className="w-5 h-5" aria-hidden="true" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              </div>

              <nav className="flex-1 overflow-y-auto overscroll-contain space-y-4 pr-1">
                {gruposMenu.map((grupo) => (
                  <div key={grupo.id} className="space-y-1">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-zinc-400 block px-2">
                      {grupo.titulo}
                    </span>
                    <div className="space-y-1">
                      {grupo.itens.map((item) => {
                        const ativo =
                          pathname === item.href ||
                          (item.href !== "/admin/dashboard" && pathname.startsWith(item.href));

                        return (
                          <Link
                            key={item.href}
                            href={item.href}
                            onClick={() => setMenuMobileAberto(false)}
                            className={`min-h-[44px] flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-xs font-semibold transition-colors ${
                              ativo
                                ? "bg-primary-500/15 text-primary-600 dark:text-primary-300 border border-primary-500/30"
                                : "text-slate-700 dark:text-zinc-200 hover:bg-slate-100 dark:hover:bg-white/5"
                            }`}
                          >
                            {renderMenuIcon(item.tipo, "w-4 h-4")}
                            <span>{item.nome}</span>
                          </Link>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </nav>

              <div className="pt-4 mt-4 border-t border-slate-200 dark:border-white/10">
                <button
                  type="button"
                  onClick={() => {
                    setMenuMobileAberto(false);
                    setConfirmarSaida(true);
                  }}
                  className="w-full min-h-[44px] flex items-center justify-center gap-2 px-3 py-2.5 rounded-xl text-xs font-bold text-rose-600 dark:text-rose-400 bg-rose-50 dark:bg-rose-500/10 border border-rose-200 dark:border-rose-500/20"
                >
                  <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
                  </svg>
                  <span>Encerrar Sessão</span>
                </button>
              </div>
            </div>
          </div>
        )}

        {/* ========================================================================= */}
        {/* ÁREA DE CONTEÚDO PRINCIPAL (COM PADDING DINÂMICO & SPATIAL OBSIDIAN GLASS) */}
        {/* ========================================================================= */}
        <main className="flex-1 min-w-0 w-full p-3 sm:p-5 lg:p-6 overflow-y-auto overflow-x-hidden">
          <div className="admin-crud-canvas max-w-[1440px] w-full min-w-0 mx-auto animate-fade-in">
            {(titulo || subtitulo) && (
              <header className="mb-5 space-y-1">
                {titulo && (
                  <h1 className="admin-h1 text-xl font-heading font-bold tracking-tight text-[#283583] dark:text-white">
                    {titulo}
                  </h1>
                )}
                {subtitulo && (
                  <p className="text-sm text-slate-500 dark:text-slate-400">{subtitulo}</p>
                )}
              </header>
            )}
            {children}
          </div>
        </main>
      </div>

      {/* ========================================================================= */}
      {/* MODAL DE CONFIRMAÇÃO DE SAÍDA                                             */}
      {/* ========================================================================= */}
      <Modal
        aberto={confirmarSaida}
        aoFechar={() => setConfirmarSaida(false)}
        titulo="Encerrar Sessão Administrativa"
      >
        <div className="space-y-4">
          <p className="text-slate-600 dark:text-slate-300 text-sm">
            Tem certeza de que deseja sair do painel administrativo agora? Suas alterações salvas permanecerão seguras.
          </p>
          <div className="flex justify-end gap-3 pt-3">
            <button
              type="button"
              disabled={encerrandoSessao}
              onClick={() => setConfirmarSaida(false)}
              className="px-4 py-2 text-sm font-semibold text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-50 rounded-xl transition"
            >
              Cancelar
            </button>
            <button
              type="button"
              disabled={encerrandoSessao}
              onClick={() => sair()}
              className="px-4 py-2 text-sm font-bold bg-rose-600 hover:bg-rose-700 disabled:opacity-60 text-white rounded-xl shadow-lg shadow-rose-600/25 transition flex items-center gap-2 cursor-pointer"
            >
              {encerrandoSessao ? (
                <>
                  <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  <span>Encerrando...</span>
                </>
              ) : (
                <span>Confirmar e Sair</span>
              )}
            </button>
          </div>
        </div>
      </Modal>

      {/* ========================================================================= */}
      {/* MODAL DE AVISO DE INATIVIDADE REGRESSIVO (AOS 4M30S)                       */}
      {/* ========================================================================= */}
      <Modal
        aberto={avisoInatividadeAberto}
        aoFechar={() => renovarAtividade()}
        titulo="Aviso de Inatividade Segura"
      >
        <div className="space-y-4 text-center py-2">
          <div className="w-14 h-14 rounded-2xl bg-amber-500/15 border border-amber-500/30 text-amber-600 dark:text-amber-400 flex items-center justify-center mx-auto">
            <svg className="w-7 h-7" aria-hidden="true" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
          </div>
          <h3 className="text-lg font-bold text-slate-900 dark:text-white">
            Você ainda está aí?
          </h3>
          <p className="text-sm text-slate-600 dark:text-slate-300">
            Por motivos de segurança e conformidade LGPD, sua sessão será encerrada automaticamente em:
          </p>
          <div className="text-4xl font-mono font-extrabold text-amber-500">
            {segundosRestantes}s
          </div>
          <div className="pt-4 flex justify-center gap-3">
            <button
              type="button"
              onClick={() => renovarAtividade()}
              className="px-6 py-2.5 bg-primary-600 hover:bg-primary-700 text-white font-bold rounded-xl shadow-lg shadow-primary-600/30 transition-all active:scale-95"
            >
              Continuar Conectado
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
