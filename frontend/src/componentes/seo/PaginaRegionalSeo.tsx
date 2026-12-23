import Link from "next/link";
import Cabecalho from "@/componentes/cabecalho";
import Rodape from "@/componentes/rodape";
import Conteiner from "@/componentes/layout/conteiner";
import { seoSchemaBuilder } from "@/nucleo/seo/SeoSchemaBuilder";

export interface ConfiguracaoPaginaRegional {
  cidade: string;
  uf: string;
  slug: string;
  tituloPagina: string;
  subtituloHero: string;
  capsulaResposta: string;
  bairrosOuRegioes: string[];
  segmentosForte: string[];
}

export default function PaginaRegionalSeo({
  config,
}: {
  config: ConfiguracaoPaginaRegional;
}) {
  const nomeCidadeUf = `${config.cidade} - ${config.uf}`;

  const schemaServico = seoSchemaBuilder.construirPaginaRegional({
    nome: config.cidade,
    uf: config.uf,
    slug: config.slug,
    titulo: config.tituloPagina,
    descricao: config.capsulaResposta,
  });

  const schemaBreadcrumb = seoSchemaBuilder.construirBreadcrumb([
    { nome: "Início", url: "/" },
    { nome: nomeCidadeUf, url: `/${config.slug}` },
  ]);

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(schemaServico) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(schemaBreadcrumb) }}
      />
      <Cabecalho />
      <main className="relative overflow-hidden pt-36 sm:pt-40 pb-20">
        <div className="absolute inset-0 pointer-events-none -z-10" aria-hidden="true">
          <div className="absolute top-1/4 left-1/2 -translate-x-1/2 w-[700px] h-[480px] bg-gradient-to-tr from-indigo-600/20 via-cyan-500/15 to-emerald-500/15 rounded-full blur-[140px]" />
        </div>

        <Conteiner>
          <section className="max-w-4xl mx-auto text-center mb-14 space-y-5">
            <div className="badge-holografico">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
              <span className="text-slate-700 dark:text-slate-200">
                Atendimento Presencial &amp; Remoto • {nomeCidadeUf}
              </span>
            </div>

            <h1 className="text-3xl sm:text-4xl md:text-5xl font-heading font-extrabold text-slate-900 dark:text-white leading-tight">
              {config.tituloPagina}{" "}
              <span className="gradiente-aurora">{nomeCidadeUf}</span>
            </h1>

            <p className="text-sm sm:text-base text-slate-600 dark:text-slate-300 leading-relaxed max-w-2xl mx-auto">
              {config.subtituloHero}
            </p>

            <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
              <Link
                href="/contato"
                className="btn-primario btn-lg !rounded-2xl !px-8 text-sm font-extrabold shadow-glow-primary w-full sm:w-auto"
              >
                Agendar Reunião Estratégica (30 min) →
              </Link>
              <a
                href={`https://wa.me/5566984130316?text=${encodeURIComponent(
                  `Olá! Sou de ${nomeCidadeUf} e gostaria de falar com a Intervia.`
                )}`}
                target="_blank"
                rel="noopener noreferrer"
                className="btn-secundario btn-lg !rounded-2xl !px-8 text-sm font-bold w-full sm:w-auto"
              >
                Falar no WhatsApp (66) 9 8413-0316
              </a>
            </div>
          </section>

          {/* Answer Capsule (GEO / SEO Local) */}
          <section className="max-w-4xl mx-auto mb-14 bg-white/90 dark:bg-[#0b1021]/90 backdrop-blur-xl rounded-3xl border border-slate-200 dark:border-white/10 p-6 sm:p-10 shadow-glass space-y-4">
            <h2 className="text-xl sm:text-2xl font-heading font-bold text-slate-900 dark:text-white">
              Como a Intervia atende empresas em {nomeCidadeUf}?
            </h2>
            <p className="text-sm sm:text-base text-slate-600 dark:text-slate-300 leading-relaxed">
              {config.capsulaResposta}
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-3">
              <div className="p-4 rounded-2xl bg-slate-50 dark:bg-white/[0.03] border border-slate-200 dark:border-white/10">
                <h3 className="text-xs font-bold uppercase tracking-wider text-indigo-600 dark:text-cyan-300 mb-2">
                  Segmentos Atendidos na Região
                </h3>
                <ul className="text-xs text-slate-600 dark:text-slate-300 space-y-1">
                  {config.segmentosForte.map((seg) => (
                    <li key={seg}>✓ {seg}</li>
                  ))}
                </ul>
              </div>
              <div className="p-4 rounded-2xl bg-slate-50 dark:bg-white/[0.03] border border-slate-200 dark:border-white/10">
                <h3 className="text-xs font-bold uppercase tracking-wider text-emerald-600 dark:text-emerald-300 mb-2">
                  Cobertura Local &amp; Presencial
                </h3>
                <ul className="text-xs text-slate-600 dark:text-slate-300 space-y-1">
                  {config.bairrosOuRegioes.map((reg) => (
                    <li key={reg}>📍 {reg}</li>
                  ))}
                </ul>
              </div>
            </div>
          </section>

          {/* Soluções Core com Link Direto para Agendamento */}
          <section className="max-w-5xl mx-auto grid grid-cols-1 md:grid-cols-2 gap-5">
            {[
              {
                titulo: "Sistemas Web, ERPs & Emissão de NFS-e Nacional",
                desc: "Sistemas de gestão sob medida, painéis administrativos e emissão fiscal integrada ao padrão nacional.",
                slug: "criacao-aplicativos-web",
              },
              {
                titulo: "CRM WhatsApp Omnichannel + Agentes de IA",
                desc: "Vários atendentes no mesmo WhatsApp, funil Kanban e IA qualificando e agendando 24 horas por dia.",
                slug: "crm-inteligente-chat-ia",
              },
              {
                titulo: "Tráfego Pago (Google Ads, Meta & TikTok Ads)",
                desc: "Campanhas regionais geolocalizadas para gerar clientes todos os dias em " + nomeCidadeUf + ".",
                slug: "gestao-trafego-pago-performance",
              },
              {
                titulo: "Aplicativos Mobile (iOS & Android)",
                desc: "Aplicativos corporativos e comerciais rápidos com funcionamento offline-first.",
                slug: "aplicativos-mobile-enterprise",
              },
            ].map((srv) => (
              <div
                key={srv.slug}
                className="bg-white/90 dark:bg-[#0b1021]/90 rounded-3xl border border-slate-200 dark:border-white/10 p-6 shadow-glass flex flex-col justify-between gap-4"
              >
                <div>
                  <h3 className="text-lg font-heading font-bold text-slate-900 dark:text-white">
                    {srv.titulo}
                  </h3>
                  <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 mt-2">
                    {srv.desc}
                  </p>
                </div>
                <Link
                  href={`/contato?servico=${encodeURIComponent(srv.slug)}`}
                  className="text-xs font-bold text-indigo-600 dark:text-cyan-300 hover:underline"
                >
                  Agendar Diagnóstico de 30 min →
                </Link>
              </div>
            ))}
          </section>
        </Conteiner>
      </main>
      <Rodape />
    </>
  );
}
