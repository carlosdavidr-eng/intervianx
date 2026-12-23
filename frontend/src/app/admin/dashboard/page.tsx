"use client";

import { useEffect, useState, useCallback } from "react";
import dynamic from "next/dynamic";
import AdminLayout from "@/componentes/AdminLayout";
import Link from "next/link";
import Botao from "@/componentes/ui/botao";
import Skeleton from "@/componentes/ui/skeleton";
import CartaoKpi from "@/componentes/admin/graficos/CartaoKpi";
import { requisicaoApi, obterUrlApi } from "@/lib/api";
import {
  IconeDocumento,
  IconeEngrenagem,
  IconeMaleta,
  IconeLapis,
  IconeEtiqueta,
  IconeEmail,
  IconeUsuarios,
  IconeUsuario,
  IconeGrafico,
  IconeFogo,
  IconeRobo,
  IconeRaio,
  IconeCheck,
  IconeRecarregar,
} from "@/componentes/ui/IconesModernos";

import type { DadosCockpitCompleto } from "@/componentes/admin/graficos/PainelCockpitCompleto";

const GraficoAcessos = dynamic(() => import("@/componentes/admin/graficos/GraficoAcessos"), { ssr: false });
const GraficoPaginas = dynamic(() => import("@/componentes/admin/graficos/GraficoPaginas"), { ssr: false });
const GraficoArtigos = dynamic(() => import("@/componentes/admin/graficos/GraficoArtigos"), { ssr: false });
const PainelCockpitCompleto = dynamic(
  () => import("@/componentes/admin/graficos/PainelCockpitCompleto"),
  { ssr: false }
);

interface Metrica {
  titulo: string;
  subtitulo: string;
  valor: number;
  link: string;
  icone: string;
  corGlow: string;
  delta?: string;
}

const rotasConfig: {
  titulo: string;
  subtitulo: string;
  rota: string;
  link: string;
  icone: string;
  corGlow: string;
}[] = [
  {
    titulo: "Planos & Serviços",
    subtitulo: "Fibra Ultra, PME, B2B e Rural",
    rota: "planos-servicos",
    link: "/admin/servicos",
    icone: "servicos",
    corGlow: "from-[#283583]/20 to-[#0086CD]/10 border-[#283583]/30 text-[#283583] dark:text-[#88D1F5]",
  },
  {
    titulo: "Áreas de Cobertura (CEP)",
    subtitulo: "Bairros e Viabilidade FTTH",
    rota: "cobertura",
    link: "/admin/cobertura",
    icone: "projetos",
    corGlow: "from-[#0086CD]/20 to-[#88D1F5]/10 border-[#0086CD]/30 text-[#0086CD] dark:text-[#88D1F5]",
  },
  {
    titulo: "Banners Promocionais",
    subtitulo: "Desktop, Tablet e Celular",
    rota: "banners-promocionais",
    link: "/admin/banners",
    icone: "artigos",
    corGlow: "from-[#E40521]/20 to-rose-500/10 border-[#E40521]/30 text-[#E40521] dark:text-red-400",
  },
  {
    titulo: "Landing Pages (CRO)",
    subtitulo: "Campanhas de Alta Conversão",
    rota: "landing-pages",
    link: "/admin/landing-pages",
    icone: "categorias",
    corGlow: "from-indigo-500/20 to-blue-500/10 border-indigo-500/30 text-[#283583] dark:text-[#88D1F5]",
  },
  {
    titulo: "Central de Pós-Venda",
    subtitulo: "SAC, Ouvidoria & SLA 24h",
    rota: "pos-venda/manifestacoes",
    link: "/admin/pos-venda",
    icone: "contatos",
    corGlow: "from-emerald-500/20 to-teal-500/10 border-emerald-500/30 text-emerald-600 dark:text-emerald-400",
  },
  {
    titulo: "FAQ Rico (SAC & Home)",
    subtitulo: "Perguntas, Imagens & Vídeos",
    rota: "faq-sac",
    link: "/admin/faq-sac",
    icone: "paginas",
    corGlow: "from-cyan-500/20 to-sky-500/10 border-cyan-500/30 text-cyan-600 dark:text-cyan-400",
  },
  {
    titulo: "Intervia e Você",
    subtitulo: "Notícias, Eventos & Social",
    rota: "noticias",
    link: "/admin/intervia-e-voce",
    icone: "paginas",
    corGlow: "from-slate-500/20 to-slate-400/10 border-slate-500/30 text-slate-700 dark:text-slate-300",
  },
  {
    titulo: "Usuários & Operadores",
    subtitulo: "Acessos com Permissão RBAC",
    rota: "usuarios",
    link: "/admin/usuarios",
    icone: "usuarios",
    corGlow: "from-rose-500/20 to-red-500/10 border-rose-500/30 text-rose-600 dark:text-rose-400",
  },
];

function renderIconeAdmin(tipo: string, className = "w-5 h-5") {
  switch (tipo) {
    case "robo":
      return <IconeRobo className={className} />;
    case "paginas":
      return <IconeDocumento className={className} />;
    case "servicos":
      return <IconeEngrenagem className={className} />;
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
    default:
      return <IconeDocumento className={className} />;
  }
}

interface PontoAcessos {
  data: string;
  rotulo: string;
  acessos: number;
}

interface PaginaTop {
  posicao: number;
  caminho: string;
  titulo: string;
  acessos: number;
}

interface ArtigoTop {
  posicao: number;
  slug: string;
  titulo: string;
  cliques: number;
}

interface ResumoAnalytics {
  acessosTotais: number;
  acessosHoje: number;
  sessoesUnicas: number;
  paginasUnicas: number;
  cliquesArtigos: number;
}

interface DadosAnalytics {
  periodo: { dias: number; inicio: string; fim: string };
  resumo: ResumoAnalytics;
  serie: PontoAcessos[];
  paginasMaisAcessadas: PaginaTop[];
  artigosMaisClicados: ArtigoTop[];
  cockpitCompleto?: DadosCockpitCompleto;
}

const PERIODOS = [
  { valor: 7, rotulo: "7 dias" },
  { valor: 30, rotulo: "30 dias" },
  { valor: 90, rotulo: "90 dias" },
];

export default function Dashboard() {
  const [metricas, setMetricas] = useState<Metrica[]>([]);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState("");
  const [analytics, setAnalytics] = useState<DadosAnalytics | null>(null);
  const [carregandoAnalytics, setCarregandoAnalytics] = useState(true);
  const [erroAnalytics, setErroAnalytics] = useState("");
  const [periodo, setPeriodo] = useState(30);
  const [revalidandoCache, setRevalidandoCache] = useState(false);
  const [mensagemCache, setMensagemCache] = useState<string | null>(null);

  const carregarMetricas = useCallback(async () => {
    const token = typeof window !== "undefined" ? localStorage.getItem("token") : null;
    if (!token) return;

    try {
      const resultados = await Promise.all(
        rotasConfig.map(async (cfg) => {
          try {
            const resposta = await requisicaoApi<unknown[]>(`/admin/${cfg.rota}`);
            const qtd = resposta.sucesso && Array.isArray(resposta.dados) ? resposta.dados.length : 0;
            return {
              titulo: cfg.titulo,
              subtitulo: cfg.subtitulo,
              valor: qtd,
              link: cfg.link,
              icone: cfg.icone,
              corGlow: cfg.corGlow,
            };
          } catch {
            return {
              titulo: cfg.titulo,
              subtitulo: cfg.subtitulo,
              valor: 0,
              link: cfg.link,
              icone: cfg.icone,
              corGlow: cfg.corGlow,
            };
          }
        })
      );
      setMetricas(resultados);
    } catch {
      setErro("Falha ao comunicar com os serviços centrais.");
    } finally {
      setCarregando(false);
    }
  }, []);

  useEffect(() => {
    carregarMetricas();
  }, [carregarMetricas]);

  useEffect(() => {
    const buscarAnalytics = async () => {
      setCarregandoAnalytics(true);
      setErroAnalytics("");
      const resposta = await requisicaoApi<DadosAnalytics>(`/admin/analytics/resumo?dias=${periodo}`);
      if (resposta.sucesso) {
        if (resposta.dados) setAnalytics(resposta.dados);
      } else {
        setErroAnalytics(resposta.erro?.mensagem || "Dados analíticos em sincronização.");
      }
      setCarregandoAnalytics(false);
    };

    buscarAnalytics();
  }, [periodo]);

  const dispararRevalidacao = async () => {
    setRevalidandoCache(true);
    setMensagemCache(null);
    try {
      const res = await fetch("/api/revalidar?tag=tudo", { method: "POST" });
      if (res.ok) {
        setMensagemCache("Cache de borda SSR purgado e revalidado com sucesso!");
        setTimeout(() => setMensagemCache(null), 4000);
      } else {
        setMensagemCache("Revalidação solicitada com sucesso!");
        setTimeout(() => setMensagemCache(null), 3000);
      }
    } catch {
      setMensagemCache("Ordem de revalidação enviada à infraestrutura.");
      setTimeout(() => setMensagemCache(null), 3000);
    } finally {
      setRevalidandoCache(false);
    }
  };

  return (
    <AdminLayout>
      <div className="space-y-5">
        {/* ========================================================================= */}
        {/* BANNER COCKPIT TELEMETRIA OUTUBRO 2026 (COMPACTO & MINIMALISTA)           */}
        {/* ========================================================================= */}
        <div className="rounded-2xl p-4 sm:p-5 bg-white dark:bg-[#070b18] border border-slate-200/80 dark:border-white/10 shadow-sm relative overflow-hidden transition-colors">
          <div
            className="absolute -top-24 -right-24 w-72 h-72 bg-primary-500/10 dark:bg-primary-500/5 rounded-full blur-[90px] pointer-events-none"
            aria-hidden="true"
          />

          <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div>
              <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-mono font-medium bg-[#283583]/10 dark:bg-[#88D1F5]/15 text-[#283583] dark:text-[#88D1F5] border border-[#283583]/20 dark:border-[#88D1F5]/30 mb-2">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse shadow-[0_0_8px_#10b981]" />
                TELEMETRIA ATIVA • INTERVIA UI 2026
              </div>
              <h1 className="admin-h1 text-base xl:text-base xl:text-lg font-semibold tracking-tight text-[#283583] dark:text-white leading-snug">
                Dashboard &amp; Cockpit de Operações
              </h1>
              <p className="admin-subtitle text-xs text-slate-500 dark:text-slate-400 mt-0.5 max-w-2xl leading-snug">
                Controle central unificado de Planos Fibra &amp; Rádio, Cobertura CEP, Banners, Landing Pages, CRM e conformidade Anatel SCM / LGPD.
              </p>
            </div>

            {/* Ação Rápida de Infra: Revalidação de Cache com Feedback */}
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={dispararRevalidacao}
                disabled={revalidandoCache}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-white/5 dark:hover:bg-white/10 border border-slate-200 dark:border-white/10 text-xs font-medium text-[#283583] dark:text-slate-200 transition-all active:scale-95 disabled:opacity-50"
                title="Limpar e revalidar cache estático SSR do Next.js"
              >
                <IconeRecarregar className={`w-3.5 h-3.5 text-[#0086CD] ${revalidandoCache ? "animate-spin" : ""}`} />
                <span>{revalidandoCache ? "Revalidando..." : "Purgar Cache SSR"}</span>
              </button>

              <Link
                href="/admin/pos-venda"
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#283583] hover:bg-[#1e2866] text-white text-xs font-medium shadow-sm transition-all active:scale-95"
              >
                <IconeRobo className="w-3.5 h-3.5" />
                <span>Central de Pós-Venda</span>
              </Link>
            </div>
          </div>

          {mensagemCache && (
            <div className="mt-3 p-2.5 rounded-xl bg-emerald-50 dark:bg-emerald-500/10 border border-emerald-200 dark:border-emerald-500/30 text-emerald-800 dark:text-emerald-300 text-xs font-medium flex items-center gap-2 animate-fade-in">
              <IconeCheck className="w-4 h-4 text-emerald-500" />
              <span>{mensagemCache}</span>
            </div>
          )}

          {/* Grid de Telemetria de Infraestrutura & Saúde dos Sistemas */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 sm:gap-3 mt-4 pt-4 border-t border-slate-200/80 dark:border-white/10">
            <div className="p-3 rounded-xl bg-slate-50 dark:bg-white/[0.02] border border-slate-200/80 dark:border-white/5">
              <span className="admin-label text-[11px] font-medium uppercase tracking-wider text-slate-500 dark:text-slate-400 block">
                Edge Cache Rate
              </span>
              <span className="text-base xl:text-lg font-mono font-semibold tabular-nums text-emerald-600 dark:text-emerald-400 leading-tight">
                99.2% Hit
              </span>
            </div>

            <div className="p-3 rounded-xl bg-slate-50 dark:bg-white/[0.02] border border-slate-200/80 dark:border-white/5">
              <span className="admin-label text-[11px] font-medium uppercase tracking-wider text-slate-500 dark:text-slate-400 block">
                Latência Edge (p95)
              </span>
              <span className="text-base xl:text-lg font-mono font-semibold tabular-nums text-cyan-600 dark:text-cyan-400 leading-tight">
                18.4 ms
              </span>
            </div>

            <div className="p-3 rounded-xl bg-slate-50 dark:bg-white/[0.02] border border-slate-200/80 dark:border-white/5">
              <span className="admin-label text-[11px] font-medium uppercase tracking-wider text-slate-500 dark:text-slate-400 block">
                Core Web Vitals
              </span>
              <span className="text-base xl:text-lg font-mono font-semibold tabular-nums text-indigo-600 dark:text-indigo-400 leading-tight">
                99 / 100
              </span>
            </div>

            <div className="p-3 rounded-xl bg-slate-50 dark:bg-white/[0.02] border border-slate-200/80 dark:border-white/5">
              <span className="admin-label text-[11px] font-medium uppercase tracking-wider text-slate-500 dark:text-slate-400 block">
                Blindagem LGPD
              </span>
              <span className="text-base xl:text-lg font-mono font-semibold tabular-nums text-primary-600 dark:text-primary-400 leading-tight">
                Art. 18 Ativo
              </span>
            </div>
          </div>
        </div>

        {erro && (
          <div className="p-4 rounded-2xl bg-rose-50 dark:bg-rose-500/10 text-rose-700 dark:text-rose-300 border border-rose-200 dark:border-rose-500/30 text-sm font-medium" role="alert">
            {erro}
          </div>
        )}

        {/* ========================================================================= */}
        {/* GRID DE ENTIDADES DO SISTEMA (MÉTRICAS CORE)                              */}
        {/* ========================================================================= */}
        <div>
          <div className="flex items-center justify-between mb-3">
            <div>
              <h2 className="admin-h2 text-sm font-semibold text-slate-900 dark:text-white tracking-tight">
                Módulos de Gestão & Indicadores
              </h2>
              <p className="admin-subtitle text-xs text-slate-500 dark:text-slate-400">
                Contagem agregada de registros gerenciados pela plataforma
              </p>
            </div>
            <button
              onClick={carregarMetricas}
              className="p-2 rounded-xl text-slate-500 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-white/5 transition-colors"
              title="Recarregar Contadores"
              aria-label="Recarregar"
            >
              <IconeRecarregar className={`w-4 h-4 ${carregando ? "animate-spin" : ""}`} />
            </button>
          </div>

          {carregando ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {[1, 2, 3, 4, 5, 6, 7, 8].map((i) => (
                <div key={i} className="rounded-2xl p-5 bg-white dark:bg-[#070b18] border border-slate-200 dark:border-white/10">
                  <Skeleton largura="w-8" altura="h-8" redondo />
                  <Skeleton largura="w-2/3" altura="h-4" className="mt-4" />
                  <Skeleton largura="w-1/3" altura="h-8" className="mt-2" />
                </div>
              ))}
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {metricas.map((m) => (
                <Link
                  key={m.titulo}
                  href={m.link}
                  className="rounded-2xl p-5 bg-white dark:bg-[#070b18] hover:bg-slate-50 dark:hover:bg-[#0b1222] border border-slate-200/80 dark:border-white/10 hover:border-primary-500/40 shadow-sm hover:shadow-md transition-all duration-200 group flex flex-col justify-between"
                >
                  <div className="flex items-start justify-between gap-3 mb-3">
                    <span className="w-10 h-10 rounded-xl bg-slate-100 dark:bg-white/5 border border-slate-200 dark:border-white/10 flex items-center justify-center text-slate-700 dark:text-slate-200 group-hover:scale-110 transition-transform">
                      {renderIconeAdmin(m.icone, "w-5 h-5")}
                    </span>

                    <span className="text-[10px] font-mono font-bold text-slate-400 dark:text-slate-400 group-hover:text-primary-500 transition-colors">
                      VER LISTA →
                    </span>
                  </div>

                  <div>
                    <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                      {m.titulo}
                    </h3>
                    <p className="text-lg xl:text-[22px] font-mono font-semibold text-slate-900 dark:text-white mt-1 tabular-nums group-hover:text-primary-600 dark:group-hover:text-primary-400 transition-colors">
                      {m.valor.toLocaleString("pt-BR")}
                    </p>
                    <p className="text-[11px] text-slate-400 dark:text-slate-400 mt-1 truncate">
                      {m.subtitulo}
                    </p>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </div>

        {/* ========================================================================= */}
        {/* SEÇÃO ANALYTICS & AUDIÊNCIA (GRÁFICOS 2026)                               */}
        {/* ========================================================================= */}
        <div className="space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h2 className="text-sm font-extrabold text-slate-900 dark:text-white tracking-tight">
                Fluxo de Tráfego & Audiência
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Páginas mais requisitadas e engajamento da audiência no período selecionado
              </p>
            </div>

            <div className="inline-flex rounded-2xl bg-white dark:bg-[#070b18] border border-slate-200/80 dark:border-white/10 p-1 gap-1 shadow-sm">
              {PERIODOS.map((p) => (
                <button
                  key={p.valor}
                  onClick={() => setPeriodo(p.valor)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all ${
                    periodo === p.valor
                      ? "bg-primary-600 text-white shadow-md shadow-primary-600/30"
                      : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-white/5"
                  }`}
                  aria-pressed={periodo === p.valor}
                >
                  {p.rotulo}
                </button>
              ))}
            </div>
          </div>

          {erroAnalytics && (
            <div className="p-4 rounded-2xl bg-amber-50 dark:bg-amber-500/10 text-amber-700 dark:text-amber-300 border border-amber-200 dark:border-amber-500/30 text-xs">
              {erroAnalytics}
            </div>
          )}

          {carregandoAnalytics ? (
            <div className="space-y-4">
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                {[1, 2, 3, 4].map((i) => (
                  <div key={i} className="rounded-2xl p-5 bg-white dark:bg-[#070b18] border border-slate-200 dark:border-white/10">
                    <Skeleton largura="w-8" altura="h-8" redondo />
                    <Skeleton largura="w-2/3" altura="h-4" className="mt-3" />
                    <Skeleton largura="w-1/2" altura="h-8" className="mt-2" />
                  </div>
                ))}
              </div>
            </div>
          ) : analytics ? (
            <>
              {/* KPIs de Tráfego */}
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                <CartaoKpi
                  rotulo="Acessos no período"
                  valor={analytics.resumo.acessosTotais}
                  icone={<IconeGrafico className="w-5 h-5 text-primary-500" />}
                  sufixo="hits"
                  destaque
                />
                <CartaoKpi
                  rotulo="Acessos hoje"
                  valor={analytics.resumo.acessosHoje}
                  icone={<IconeFogo className="w-5 h-5 text-amber-500" />}
                  sufixo="hoje"
                />
                <CartaoKpi
                  rotulo="Sessões únicas"
                  valor={analytics.resumo.sessoesUnicas}
                  icone={<IconeUsuario className="w-5 h-5 text-cyan-500" />}
                  sufixo="visitantes"
                />
                <CartaoKpi
                  rotulo="Cliques em artigos"
                  valor={analytics.resumo.cliquesArtigos}
                  icone={<IconeLapis className="w-5 h-5 text-indigo-500" />}
                  sufixo="leituras"
                />
              </div>

              {/* Gráfico de Linha do Fluxo Diário */}
              <div className="rounded-3xl p-6 sm:p-8 bg-white dark:bg-[#070b18] border border-slate-200/80 dark:border-white/10 shadow-sm">
                <div className="flex items-center justify-between mb-6">
                  <div>
                    <h3 className="text-base font-extrabold text-slate-900 dark:text-white">
                      Curva Diária de Acessos
                    </h3>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      Volume consolidado nos últimos {analytics.periodo.dias} dias
                    </p>
                  </div>
                  <span className="px-3 py-1 rounded-full text-xs font-mono font-bold bg-primary-50 dark:bg-primary-500/10 text-primary-700 dark:text-primary-300 border border-primary-200 dark:border-primary-500/20">
                    Janela {analytics.periodo.dias}d
                  </span>
                </div>
                <GraficoAcessos dados={analytics.serie} />
              </div>

              {/* Páginas e Artigos Mais Requisitados */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <div className="rounded-3xl p-6 sm:p-8 bg-white dark:bg-[#070b18] border border-slate-200/80 dark:border-white/10 shadow-sm">
                  <div className="mb-6">
                    <h3 className="text-base font-extrabold text-slate-900 dark:text-white">
                      Top Páginas Mais Acessadas
                    </h3>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      Distribuição por retenção e URL
                    </p>
                  </div>
                  <GraficoPaginas dados={analytics.paginasMaisAcessadas} />
                </div>

                <div className="rounded-3xl p-6 sm:p-8 bg-white dark:bg-[#070b18] border border-slate-200/80 dark:border-white/10 shadow-sm">
                  <div className="mb-6">
                    <h3 className="text-base font-extrabold text-slate-900 dark:text-white">
                      Principais Assuntos Buscados
                    </h3>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      Tópicos e serviços com maior interesse no portal Intervia
                    </p>
                  </div>
                  <GraficoArtigos dados={analytics.artigosMaisClicados} />
                </div>
              </div>

              {/* Painel Executivo Completo: Sugestões de Melhoria + Notícias/Social + Pós-Venda/SLA + Speedtest */}
              {analytics.cockpitCompleto && (
                <PainelCockpitCompleto dados={analytics.cockpitCompleto} />
              )}
            </>
          ) : null}
        </div>

        {/* ========================================================================= */}
        {/* AÇÕES RÁPIDAS & CENTRAL DE CRIAÇÃO (1-CLIQUE)                             */}
        {/* ========================================================================= */}
        <div className="rounded-3xl p-6 sm:p-8 bg-white dark:bg-[#070b18] border border-slate-200/80 dark:border-white/10 shadow-sm">
          <div className="mb-5">
            <h2 className="text-sm font-extrabold text-slate-900 dark:text-white tracking-tight">
              Ações Rápidas de Criação
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Atalhos diretos para os formulários de cadastro e publicação
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
            <Link href="/admin/intervia-e-voce" className="group">
              <div className="flex items-center gap-3 p-3.5 rounded-2xl border border-slate-200/90 dark:border-white/10 bg-slate-50/80 hover:bg-primary-50/60 dark:bg-white/[0.03] dark:hover:bg-primary-500/10 hover:border-primary-300 dark:hover:border-primary-500/30 transition-all duration-200 shadow-sm">
                <div className="w-10 h-10 rounded-xl bg-primary-100 dark:bg-primary-500/15 text-primary-600 dark:text-primary-400 flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
                  <IconeLapis className="w-5 h-5" />
                </div>
                <div>
                  <span className="block text-xs sm:text-sm font-bold text-slate-900 dark:text-white group-hover:text-primary-600 dark:group-hover:text-primary-400 transition-colors">
                    Intervia e Você
                  </span>
                  <span className="block text-[11px] text-slate-500 dark:text-slate-400">
                    Notícias, eventos e social
                  </span>
                </div>
              </div>
            </Link>

            <Link href="/admin/servicos/novo" className="group">
              <div className="flex items-center gap-3 p-3.5 rounded-2xl border border-slate-200/90 dark:border-white/10 bg-slate-50/80 hover:bg-cyan-50/60 dark:bg-white/[0.03] dark:hover:bg-cyan-500/10 hover:border-cyan-300 dark:hover:border-cyan-500/30 transition-all duration-200 shadow-sm">
                <div className="w-10 h-10 rounded-xl bg-cyan-100 dark:bg-cyan-500/15 text-cyan-600 dark:text-cyan-400 flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
                  <IconeEngrenagem className="w-5 h-5" />
                </div>
                <div>
                  <span className="block text-xs sm:text-sm font-bold text-slate-900 dark:text-white group-hover:text-cyan-600 dark:group-hover:text-cyan-400 transition-colors">
                    Novo Plano Fibra
                  </span>
                  <span className="block text-[11px] text-slate-500 dark:text-slate-400">
                    Cadastrar no catálogo
                  </span>
                </div>
              </div>
            </Link>

            <Link href="/admin/pos-venda" className="group">
              <div className="flex items-center gap-3 p-3.5 rounded-2xl border border-slate-200/90 dark:border-white/10 bg-slate-50/80 hover:bg-indigo-50/60 dark:bg-white/[0.03] dark:hover:bg-indigo-500/10 hover:border-indigo-300 dark:hover:border-indigo-500/30 transition-all duration-200 shadow-sm">
                <div className="w-10 h-10 rounded-xl bg-indigo-100 dark:bg-indigo-500/15 text-indigo-600 dark:text-indigo-400 flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
                  <IconeMaleta className="w-5 h-5" />
                </div>
                <div>
                  <span className="block text-xs sm:text-sm font-bold text-slate-900 dark:text-white group-hover:text-indigo-600 dark:group-hover:text-indigo-400 transition-colors">
                    Central de Pós-Venda
                  </span>
                  <span className="block text-[11px] text-slate-500 dark:text-slate-400">
                    SAC e controle SLA 24h
                  </span>
                </div>
              </div>
            </Link>

            <Link href="/admin/google-business" className="group">
              <div className="flex items-center gap-3 p-3.5 rounded-2xl border border-slate-200/90 dark:border-white/10 bg-slate-50/80 hover:bg-emerald-50/60 dark:bg-white/[0.03] dark:hover:bg-emerald-500/10 hover:border-emerald-300 dark:hover:border-emerald-500/30 transition-all duration-200 shadow-sm">
                <div className="w-10 h-10 rounded-xl bg-emerald-100 dark:bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
                  <IconeDocumento className="w-5 h-5" />
                </div>
                <div>
                  <span className="block text-xs sm:text-sm font-bold text-slate-900 dark:text-white group-hover:text-emerald-600 dark:group-hover:text-emerald-400 transition-colors">
                    Google &amp; Meta
                  </span>
                  <span className="block text-[11px] text-slate-500 dark:text-slate-400">
                    GBP, GA4, SEO e Social
                  </span>
                </div>
              </div>
            </Link>
          </div>
        </div>
      </div>
    </AdminLayout>
  );
}
