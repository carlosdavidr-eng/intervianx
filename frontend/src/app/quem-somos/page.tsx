import type { Metadata } from "next";
import Link from "next/link";
import { Cabecalho } from "@/componentes/cabecalho";
import { Rodape } from "@/componentes/rodape";
import { obterUrlBackendSSR } from "@/lib/api";
import { sanitizarHtmlEditorial } from "@/lib/html-seguro";

export const revalidate = 300;

export const metadata: Metadata = {
  title: "Quem Somos — INTERVIA SOLUCOES DE INFORMATICA LTDA - EPP",
  description:
    "Desde 02 de outubro de 2008, a Intervia (CNPJ 10.388.952/0001-88) conecta Barra do Garças, Pontal do Araguaia, Aragarças, Araguaiana, General Carneiro, Campinápolis e Nova Xavantina com Fibra Óptica, Rádio/AirGrid, InterviaTV e atendimento humanizado.",
};

interface ValorItem {
  titulo: string;
  descricao: string;
}

interface MetricaItem {
  valor: string;
  titulo: string;
  detalhe: string;
}

interface DiferencialItem {
  titulo: string;
  descricao: string;
}

interface QuemSomosDTO {
  tituloPrincipal: string;
  subtitulo: string;
  bannerPath: string;
  bannerAlt: string;
  historiaCompleta: string;
  missao: string;
  visao: string;
  valoresJson: ValorItem[];
  razaoSocial: string;
  nomeFantasia: string;
  cnpj: string;
  situacaoCadastral: string;
  dataAberturaFormatada: string;
  dataAberturaPorExtenso: string;
  cnaePrincipal: string;
  cnaesSecundarios: string;
  registroAnatel: string;
  descricaoRegulatoria: string;
  enderecoCompleto: string;
  telefoneContato: string;
  whatsappContato: string;
  emailContato: string;
  areaCobertura: string;
  horarioAtendimento: string;
  metricasProvaSocialJson: MetricaItem[];
  diferenciaisJson: DiferencialItem[];
  ctaTitulo: string;
  ctaTexto: string;
  whatsappUrl: string;
}

interface CategoriaPlanoResumo {
  id: number;
  nome: string;
  slug: string;
  descricao: string | null;
  tecnologia: string;
  _count?: { planos: number };
}

const FALLBACK_QUEM_SOMOS: QuemSomosDTO = {
  tituloPrincipal: "Mais de 18 Anos Conectando Pessoas, Empresas e o Agronegócio no Vale do Araguaia",
  subtitulo:
    "Desde 02 de outubro de 2008, a Intervia une engenharia de telecomunicações de ponta, fibra óptica de ultra velocidade, conectividade rural via rádio/AirGrid e atendimento humano local para entregar a internet do seu jeito.",
  bannerPath: "/assets/images/institucional/banner-quem-somos-intervia.webp",
  bannerAlt: "Intervia — Mais de 18 anos conectando Barra do Garças e o Vale do Araguaia",
  historiaCompleta:
    "Fundada em 02 de outubro de 2008 em Barra do Garças - MT, a INTERVIA SOLUCOES DE INFORMATICA LTDA - EPP (CNPJ 10.388.952/0001-88) conecta residências, empresas, chácaras e fazendas com fibra óptica FTTH, Wi-Fi 6G, Rádio AirGrid e atendimento técnico humanizado.",
  missao:
    "Conectar residências, pequenas e grandes empresas, chácaras e fazendas com internet de altíssima velocidade, baixa latência e estabilidade real, entregando atendimento técnico local, ágil e humanizado.",
  visao:
    "Consolidar-se como o provedor de internet mais admirado, confiável e inovador do Vale do Araguaia, liderando em satisfação dos assinantes, fibra óptica e soluções rurais.",
  valoresJson: [
    { titulo: "Compromisso Real com o Cliente", descricao: "Mais de 23.050 tickets resolvidos com suporte local humanizado." },
    { titulo: "Transparência Regulatória", descricao: "Outorga Anatel SCM, situação cadastral ativa e conformidade LGPD." },
    { titulo: "Excelência Técnica", descricao: "Fibra óptica FTTH, tecnologia Wi-Fi 6G e enlaces rurais AirGrid 23-27." },
  ],
  razaoSocial: "INTERVIA SOLUCOES DE INFORMATICA LTDA - EPP",
  nomeFantasia: "Intervia",
  cnpj: "10.388.952/0001-88",
  situacaoCadastral: "ATIVA",
  dataAberturaFormatada: "02/10/2008",
  dataAberturaPorExtenso: "02 de outubro de 2008",
  cnaePrincipal: "6110-8/03 - Serviços de Comunicação Multimídia - SCM",
  cnaesSecundarios: "6190-6/01 - Provedores de Acesso às Redes de Comunicações",
  registroAnatel: "Ato Anatel nº 2.104, de 16 de abril de 2012 — Outorga SCM (Processo nº 53500.001316/2012)",
  descricaoRegulatoria:
    "Empresa matriz constituída em 02 de outubro de 2008, com situação cadastral ATIVA e autorizada pela Agência Nacional de Telecomunicações (Anatel) para prestação de Serviços de Comunicação Multimídia (SCM).",
  enderecoCompleto: "Rua 21, Quadra 32, Lote 14, s/n – Jardim Ouro Fino, Barra do Garças – MT, CEP: 78600-582",
  telefoneContato: "(66) 3402-4100",
  whatsappContato: "(66) 9 8413-0316",
  emailContato: "adm@intervia.net.br",
  areaCobertura: "Barra do Garças, Pontal do Araguaia, Araguaiana, General Carneiro, Campinápolis, Nova Xavantina e Aragarças",
  horarioAtendimento: "Segunda a Sexta das 08h às 18h | Sábado das 08h às 12h",
  metricasProvaSocialJson: [
    { valor: "18+ Anos", titulo: "de História e Solidez", detalhe: "CNPJ ativo desde 02 de outubro de 2008" },
    { valor: "4,90 / 5", titulo: "Satisfação dos Clientes", detalhe: "Destaque MelhorPlano.net em Barra do Garças" },
    { valor: "30 ms", titulo: "Menor Latência / Gamer", detalhe: "Ping médio regional Minha Conexão / MelhorPlano.net" },
    { valor: "23.050+", titulo: "Tickets Resolvidos", detalhe: "Atendimento técnico local e humanizado" },
    { valor: "7 Cidades", titulo: "Cobertura Regional", detalhe: "Vale do Araguaia e propriedades rurais" },
  ],
  diferenciaisJson: [],
  ctaTitulo: "Pronto para viver a experiência Intervia?",
  ctaTexto: "Fale com nossa equipe pelo WhatsApp e consulte a disponibilidade para o seu endereço.",
  whatsappUrl: "https://wa.me/5566984130316?text=Ol%C3%A1!%20Gostaria%20de%20conhecer%20os%20planos%20da%20Intervia.",
};

const SERVICOS_CATALOGO_LINK: Record<string, string> = {
  "fibra-ultra": "/lp/fibra-ultra-streaming-familia",
  "residenciais-pequenas-empresas": "/lp/fibra-residencial-pequenas-empresas",
  "empresariais-grande-porte": "/lp/internet-empresarial-grande-porte",
  "chacara-fibra": "/lp/internet-rural-chacaras-fazendas",
  "fazenda-fibra": "/lp/internet-rural-chacaras-fazendas",
  "chacara-radio": "/lp/internet-rural-chacaras-fazendas",
  "fazenda-radio-airgrid": "/lp/internet-rural-chacaras-fazendas",
};

async function carregarDadosQuemSomos(): Promise<{
  institucional: QuemSomosDTO;
  categorias: CategoriaPlanoResumo[];
}> {
  try {
    const [resQs, resCats] = await Promise.all([
      fetch(obterUrlBackendSSR("/institucional/quem-somos"), { next: { revalidate: 300 } }),
      fetch(obterUrlBackendSSR("/planos-servicos/categorias"), { next: { revalidate: 300 } }),
    ]);

    const jsonQs = resQs.ok ? await resQs.json() : null;
    const jsonCats = resCats.ok ? await resCats.json() : null;

    return {
      institucional: jsonQs?.sucesso && jsonQs?.dados ? jsonQs.dados : FALLBACK_QUEM_SOMOS,
      categorias: Array.isArray(jsonCats?.dados) ? jsonCats.dados : [],
    };
  } catch {
    return { institucional: FALLBACK_QUEM_SOMOS, categorias: [] };
  }
}

export default async function PaginaQuemSomos() {
  const { institucional: dados, categorias } = await carregarDadosQuemSomos();
  const paragrafosHistoria = dados.historiaCompleta
    .split(/\n\s*\n/)
    .map((p) => p.trim())
    .filter(Boolean);

  return (
    <div className="min-h-screen bg-white dark:bg-[#070B19] text-[#4A4A49] dark:text-slate-200 flex flex-col">
      <Cabecalho />

      <main className="flex-1">
        {/* 1. HERO INSTITUCIONAL COM BANNER 16:9 NANO BANANA + LOGO INTERVIA */}
        <section className="bg-gradient-to-b from-[#F8FAFC] to-white dark:from-[#0E152B] dark:to-[#070B19] border-b border-slate-200/80 dark:border-slate-800">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 py-12 lg:py-16">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-center">
              <div className="lg:col-span-6">
                <span className="inline-flex items-center gap-2 rounded-full bg-[#283583]/10 dark:bg-[#88D1F5]/15 border border-[#283583]/20 dark:border-[#88D1F5]/30 px-4 py-1.5 text-xs font-bold uppercase tracking-wider text-[#283583] dark:text-[#88D1F5]">
                  Desde {dados.dataAberturaPorExtenso} • Provedor Regional Anatel SCM
                </span>
                <h1 className="mt-4 text-3xl sm:text-5xl font-bold text-[#283583] dark:text-white leading-[1.12] tracking-[-0.025em]">
                  {dados.tituloPrincipal}
                </h1>
                <p className="mt-4 text-base sm:text-lg text-[#4A4A49] dark:text-slate-300 leading-relaxed">
                  {dados.subtitulo}
                </p>
                <div className="mt-7 flex flex-wrap gap-3">
                  <Link
                    href="/servicos"
                    className="inline-flex items-center justify-center rounded-full bg-[#E40521] hover:bg-[#c5041c] px-7 py-3.5 text-sm sm:text-base font-bold text-white shadow-lg shadow-[#E40521]/20 transition-all hover:-translate-y-0.5"
                  >
                    Conhecer Todos os Planos →
                  </Link>
                  <a
                    href={dados.whatsappUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center justify-center rounded-full border border-[#283583] dark:border-[#88D1F5] bg-white dark:bg-[#0E152B] px-6 py-3.5 text-sm sm:text-base font-bold text-[#283583] dark:text-[#88D1F5] hover:bg-[#283583] hover:text-white transition-colors"
                  >
                    Falar no WhatsApp
                  </a>
                </div>
              </div>

              <div className="lg:col-span-6">
                <div className="rounded-3xl overflow-hidden border border-[#BDBCBC]/70 dark:border-slate-800 bg-white dark:bg-[#0E152B] shadow-2xl shadow-[#283583]/10">
                  <img
                    src={dados.bannerPath}
                    alt={dados.bannerAlt}
                    className="w-full aspect-video object-cover"
                    fetchPriority="high"
                  />
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* 2. FAIXA DE AUTORIDADE / PROVAS SOCIAIS REAIS */}
        <section aria-label="Indicadores de autoridade e satisfação" className="mx-auto max-w-7xl px-4 sm:px-6 py-12">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
            {dados.metricasProvaSocialJson.map((m) => (
              <div
                key={m.titulo}
                className="h-full rounded-3xl border border-[#BDBCBC]/70 dark:border-slate-800 bg-white dark:bg-[#0E152B] p-5 shadow-sm hover:shadow-md transition-shadow flex flex-col justify-between"
              >
                <div>
                  <div className="text-2xl sm:text-3xl font-bold text-[#283583] dark:text-[#88D1F5] tabular-nums tracking-tight">
                    {m.valor}
                  </div>
                  <div className="mt-1 text-sm font-bold text-[#0086CD] dark:text-white">{m.titulo}</div>
                </div>
                <p className="mt-3 text-xs text-[#4A4A49] dark:text-slate-400 leading-relaxed">{m.detalhe}</p>
              </div>
            ))}
          </div>
        </section>

        {/* 3. NOSSA HISTÓRIA & PROPÓSITO (BENTO EDITORIAL 100% ALINHADO) */}
        <section className="bg-[#F8FAFC] dark:bg-[#0B1021] border-y border-slate-200/80 dark:border-slate-800 py-16">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 space-y-10">
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-[#0086CD] dark:text-[#88D1F5]">
                Nossa Trajetória no Vale do Araguaia
              </p>
              <h2 className="mt-2 text-3xl sm:text-4xl font-bold text-[#283583] dark:text-white tracking-tight">
                Uma história construída com proximidade, tecnologia e confiança
              </h2>
            </div>

            {/* Grid 12 Colunas: História (7 cols) + Missão & Visão (5 cols) perfeitamente alinhados */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
              <article className="lg:col-span-7 rounded-3xl border border-[#BDBCBC]/70 dark:border-slate-800 bg-white dark:bg-[#0E152B] p-7 sm:p-8 shadow-sm flex flex-col justify-between">
                <div
                  className="space-y-4 text-sm sm:text-base text-[#4A4A49] dark:text-slate-300 leading-relaxed text-left [&_h2]:text-xl [&_h2]:font-bold [&_h2]:text-[#283583] dark:[&_h2]:text-white [&_ul]:list-disc [&_ul]:pl-5 [&_ol]:list-decimal [&_ol]:pl-5 [&_a]:text-[#0086CD] [&_a]:underline [&_strong]:font-bold"
                  dangerouslySetInnerHTML={{ __html: sanitizarHtmlEditorial(dados.historiaCompleta) }}
                />
              </article>

              <div className="lg:col-span-5 flex flex-col gap-6">
                <article className="flex-1 rounded-3xl border border-[#BDBCBC]/70 dark:border-slate-800 bg-white dark:bg-[#0E152B] p-7 shadow-sm flex flex-col justify-center">
                  <span className="inline-flex self-start rounded-full bg-[#283583] text-white px-3.5 py-1 text-xs font-bold uppercase">
                    Nossa Missão
                  </span>
                  <p className="mt-4 text-sm sm:text-base text-[#4A4A49] dark:text-slate-200 leading-relaxed">
                    {dados.missao}
                  </p>
                </article>

                <article className="flex-1 rounded-3xl border border-[#BDBCBC]/70 dark:border-slate-800 bg-white dark:bg-[#0E152B] p-7 shadow-sm flex flex-col justify-center">
                  <span className="inline-flex self-start rounded-full bg-[#0086CD] text-white px-3.5 py-1 text-xs font-bold uppercase">
                    Nossa Visão
                  </span>
                  <p className="mt-4 text-sm sm:text-base text-[#4A4A49] dark:text-slate-200 leading-relaxed">
                    {dados.visao}
                  </p>
                </article>
              </div>
            </div>

            {/* Valores em Grid Alinhado */}
            {dados.valoresJson.length > 0 && (
              <div className="pt-2">
                <h3 className="text-2xl font-bold text-[#283583] dark:text-white mb-5">Nossos Valores</h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
                  {dados.valoresJson.map((v) => (
                    <div
                      key={v.titulo}
                      className="h-full rounded-2xl border border-[#BDBCBC]/70 dark:border-slate-800 bg-white dark:bg-[#0E152B] p-5 shadow-sm flex flex-col"
                    >
                      <h4 className="text-sm font-bold text-[#283583] dark:text-white flex items-start gap-2">
                        <span className="text-[#E40521] mt-0.5 shrink-0">●</span>
                        <span>{v.titulo}</span>
                      </h4>
                      <p className="mt-2.5 text-xs text-[#4A4A49] dark:text-slate-300 leading-relaxed">{v.descricao}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </section>

        {/* 4. ECOSSISTEMA COMPLETO DE SERVIÇOS (8 CARDS = 2 LINHAS PERFEITAS DE 4) */}
        <section className="mx-auto max-w-7xl px-4 sm:px-6 py-16">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-10">
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-[#0086CD] dark:text-[#88D1F5]">
                Ecossistema Completo Intervia
              </p>
              <h2 className="mt-1.5 text-3xl sm:text-4xl font-bold text-[#283583] dark:text-white tracking-tight">
                Todos os serviços ofertados para cidade e campo
              </h2>
            </div>
            <Link
              href="/servicos"
              className="rounded-full border border-[#283583] dark:border-[#88D1F5] px-5 py-2.5 text-sm font-bold text-[#283583] dark:text-[#88D1F5] hover:bg-[#283583] hover:text-white transition-colors self-start"
            >
              Ver Tabela Completa de Planos →
            </Link>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {categorias.map((cat) => (
              <Link
                key={cat.id}
                href={SERVICOS_CATALOGO_LINK[cat.slug] || "/servicos"}
                className="group h-full rounded-3xl border border-[#BDBCBC]/70 dark:border-slate-800 bg-white dark:bg-[#0E152B] p-6 shadow-sm hover:shadow-lg hover:border-[#283583] transition-all flex flex-col justify-between"
              >
                <div>
                  <span className="inline-flex rounded-full bg-[#283583]/10 dark:bg-[#88D1F5]/15 px-3 py-1 text-[11px] font-bold uppercase text-[#283583] dark:text-[#88D1F5]">
                    {cat.tecnologia === "fibra"
                      ? "100% Fibra Óptica"
                      : cat.tecnologia === "airgrid"
                      ? "Rádio / AirGrid 23 - 27"
                      : "Via Rádio"}
                  </span>
                  <h3 className="mt-3 text-lg font-bold text-[#283583] dark:text-white group-hover:text-[#0086CD] transition-colors">
                    {cat.nome}
                  </h3>
                  {cat.descricao && (
                    <p className="mt-2 text-xs sm:text-sm text-[#4A4A49] dark:text-slate-300 leading-relaxed">
                      {cat.descricao}
                    </p>
                  )}
                </div>
                <div className="mt-5 pt-4 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-xs font-bold text-[#0086CD] dark:text-[#88D1F5]">
                  <span>{cat._count?.planos || 3} opções</span>
                  <span>Explorar →</span>
                </div>
              </Link>
            ))}

            {/* 8º Card: InterviaTV & Área do Cliente (SAC) */}
            <Link
              href="/sac-duvidas-reclamacoes"
              className="group h-full rounded-3xl border border-[#283583]/30 dark:border-[#88D1F5]/30 bg-[#F8FAFC] dark:bg-[#0E152B] p-6 shadow-sm hover:shadow-lg transition-all flex flex-col justify-between"
            >
              <div>
                <span className="inline-flex rounded-full bg-[#E40521]/10 px-3 py-1 text-[11px] font-bold uppercase text-[#E40521] dark:text-red-300">
                  Ecossistema Digital
                </span>
                <h3 className="mt-3 text-lg font-bold text-[#283583] dark:text-white">
                  InterviaTV &amp; Área do Cliente
                </h3>
                <p className="mt-2 text-xs sm:text-sm text-[#4A4A49] dark:text-slate-300 leading-relaxed">
                  Canais em HD em smartphones, notebooks e Smart TVs + Área do Cliente (SAC) com faturas em PDF/PIX,
                  notas fiscais e Auto Desbloqueio.
                </p>
              </div>
              <div className="mt-5 pt-4 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between text-xs font-bold text-[#283583] dark:text-[#88D1F5]">
                <span>Autoatendimento</span>
                <span>Acessar →</span>
              </div>
            </Link>
          </div>

          {/* Diferenciais (6 cards = 2 linhas perfeitas de 3) */}
          {dados.diferenciaisJson.length > 0 && (
            <div className="mt-14">
              <h3 className="text-2xl font-bold text-[#283583] dark:text-white mb-6">
                Diferenciais que fazem a diferença no seu dia a dia
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
                {dados.diferenciaisJson.map((d) => (
                  <div
                    key={d.titulo}
                    className="h-full rounded-3xl border border-[#BDBCBC]/70 dark:border-slate-800 bg-white dark:bg-[#0E152B] p-6 shadow-sm flex flex-col"
                  >
                    <h4 className="text-base font-bold text-[#283583] dark:text-white">{d.titulo}</h4>
                    <p className="mt-2 text-sm text-[#4A4A49] dark:text-slate-300 leading-relaxed">{d.descricao}</p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </section>

        {/* 5. TRANSPARÊNCIA & CREDIBILIDADE (BLOCO OFICIAL — MESMO EIXO max-w-6xl) */}
        <section className="bg-[#F8FAFC] dark:bg-[#0B1021] border-y border-slate-200/80 dark:border-slate-800 py-16">
          <div className="mx-auto max-w-7xl px-4 sm:px-6">
            <div className="rounded-3xl border border-[#283583]/25 dark:border-slate-700 bg-white dark:bg-[#0E152B] p-7 sm:p-10 shadow-lg">
              <div className="flex flex-wrap items-center justify-between gap-4 pb-6 border-b border-slate-200 dark:border-slate-800">
                <div>
                  <span className="inline-flex rounded-full bg-emerald-100 dark:bg-emerald-500/20 px-3.5 py-1 text-xs font-bold uppercase text-emerald-800 dark:text-emerald-300">
                    Situação Cadastral: {dados.situacaoCadastral} • Transparência Total
                  </span>
                  <h2 className="mt-2.5 text-2xl sm:text-3xl font-bold text-[#283583] dark:text-white">
                    Dados Oficiais, Registro Empresarial e Conformidade Anatel SCM
                  </h2>
                </div>
                <Link
                  href="/scm-anatel"
                  className="rounded-full border border-[#283583] dark:border-[#88D1F5] px-5 py-2.5 text-xs sm:text-sm font-bold text-[#283583] dark:text-[#88D1F5] hover:bg-[#283583] hover:text-white transition-colors"
                >
                  Portal SCM Anatel &amp; LGPD →
                </Link>
              </div>

              <div className="mt-6 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 text-sm">
                <div>
                  <p className="text-xs font-bold uppercase tracking-wider text-slate-500">Razão Social</p>
                  <p className="mt-1 font-bold text-[#283583] dark:text-white">{dados.razaoSocial}</p>
                </div>
                <div>
                  <p className="text-xs font-bold uppercase tracking-wider text-slate-500">Nome Fantasia</p>
                  <p className="mt-1 font-bold text-[#283583] dark:text-white">{dados.nomeFantasia}</p>
                </div>
                <div>
                  <p className="text-xs font-bold uppercase tracking-wider text-slate-500">CNPJ (Matriz)</p>
                  <p className="mt-1 font-mono font-bold text-[#283583] dark:text-[#88D1F5]">{dados.cnpj}</p>
                </div>
                <div>
                  <p className="text-xs font-bold uppercase tracking-wider text-slate-500">Data de Criação / Abertura do CNPJ</p>
                  <p className="mt-1 font-bold text-[#283583] dark:text-white">
                    {dados.dataAberturaFormatada} ({dados.dataAberturaPorExtenso})
                  </p>
                </div>
                <div className="md:col-span-2">
                  <p className="text-xs font-bold uppercase tracking-wider text-slate-500">Atividade Principal (CNAE)</p>
                  <p className="mt-1 font-semibold text-[#4A4A49] dark:text-slate-200">{dados.cnaePrincipal}</p>
                </div>
                <div className="md:col-span-2 lg:col-span-3">
                  <p className="text-xs font-bold uppercase tracking-wider text-slate-500">Registro / Outorga Anatel SCM</p>
                  <p className="mt-1 font-bold text-[#283583] dark:text-[#88D1F5]">{dados.registroAnatel}</p>
                  <div
                    className="mt-1 text-xs text-[#4A4A49] dark:text-slate-400 leading-relaxed [&_a]:text-[#0086CD] [&_a]:underline"
                    dangerouslySetInnerHTML={{ __html: sanitizarHtmlEditorial(dados.descricaoRegulatoria) }}
                  />
                </div>
                <div className="md:col-span-2">
                  <p className="text-xs font-bold uppercase tracking-wider text-slate-500">Endereço Completo da Sede</p>
                  <p className="mt-1 font-semibold text-[#4A4A49] dark:text-slate-200">{dados.enderecoCompleto}</p>
                </div>
                <div>
                  <p className="text-xs font-bold uppercase tracking-wider text-slate-500">Canais Oficiais</p>
                  <p className="mt-1 font-semibold text-[#4A4A49] dark:text-slate-200">
                    Telefone: {dados.telefoneContato}
                    <br />
                    WhatsApp: {dados.whatsappContato}
                    <br />
                    E-mail: {dados.emailContato}
                  </p>
                </div>
                <div className="md:col-span-2 lg:col-span-3 pt-4 border-t border-slate-100 dark:border-slate-800">
                  <p className="text-xs font-bold uppercase tracking-wider text-slate-500">Cobertura Regional</p>
                  <p className="mt-1 font-semibold text-[#283583] dark:text-white">{dados.areaCobertura}</p>
                  <p className="mt-1 text-xs text-slate-500">{dados.horarioAtendimento}</p>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* 6. CTA FINAL */}
        <section className="mx-auto max-w-7xl px-4 sm:px-6 py-16">
          <div className="rounded-3xl bg-[#283583] text-white p-8 sm:p-12 flex flex-col lg:flex-row items-start lg:items-center justify-between gap-6 shadow-xl">
            <div className="max-w-2xl">
              <p className="text-xs font-bold uppercase tracking-wider text-[#88D1F5]">
                Intervia • A internet do seu jeito
              </p>
              <h2 className="mt-2 text-2xl sm:text-3xl font-bold text-white">{dados.ctaTitulo}</h2>
              <p className="mt-2 text-sm sm:text-base text-white/85 leading-relaxed">{dados.ctaTexto}</p>
            </div>
            <div className="flex flex-wrap gap-3 shrink-0">
              <a
                href={dados.whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="rounded-full bg-[#E40521] hover:bg-[#c5041c] px-7 py-4 text-sm sm:text-base font-bold text-white shadow-lg transition-colors"
              >
                Falar no WhatsApp Agora →
              </a>
              <Link
                href="/cobertura"
                className="rounded-full border border-white/40 bg-white/10 hover:bg-white/20 px-6 py-4 text-sm sm:text-base font-bold text-white transition-colors"
              >
                Verificar Meu CEP
              </Link>
            </div>
          </div>
        </section>
      </main>

      <Rodape />
    </div>
  );
}
