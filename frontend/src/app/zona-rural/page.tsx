import type { Metadata } from "next";
import Link from "next/link";
import { Cabecalho } from "@/componentes/cabecalho";
import { Rodape } from "@/componentes/rodape";

export const revalidate = 3600;

export const metadata: Metadata = {
  title: "Zona Rural & Internet para o Agronegócio — Fazendas, Sítios e Chácaras",
  description:
    "Internet de alta estabilidade para Zona Rural, fazendas, sítios, chácaras e agronegócio em Barra do Garças - MT e Vale do Araguaia. Instalação de pontos via rádio, montagem de torres de acesso, enlace dedicado, fibra rural e IP Fixo com engenharia própria Intervia.",
};

const pilaresAgro = [
  {
    titulo: "Emissão de NF-e e Gestão Sem Quedas",
    descricao:
      "Emita notas fiscais de grãos e gado, opere ERPs agrícolas, balanças rodoviárias e internet banking direto da sede sem perder o ritmo da safra.",
    tag: "Produtividade",
  },
  {
    titulo: "Conectividade Total na Sede e Retiros",
    descricao:
      "Leve Wi-Fi 6G de alta estabilidade para a sede, escritórios, galpões e retiros da fazenda, mantendo sua equipe e sistemas sempre online.",
    tag: "Conectividade",
  },
  {
    titulo: "Comunicação Estável Onde o Celular Não Pega",
    descricao:
      "Use WhatsApp, chamadas de vídeo e sistemas de gestão diretamente da sede da fazenda para o escritório na cidade sem depender de torre de celular.",
    tag: "Comunicação",
  },
  {
    titulo: "Pontos Via Rádio & Torres de Acesso",
    descricao:
      "Fazemos a instalação completa de pontos via rádio (enlaces ponto a ponto e multiponto) e a montagem de torres de acesso sob medida para levar sinal estável onde a fibra ainda não chega.",
    tag: "Infraestrutura Rural",
  },
  {
    titulo: "Engenharia e Suporte Local de Verdade",
    descricao:
      "Equipe técnica própria sediada em Barra do Garças - MT, com estudo de visada, equipamentos homologados pela Anatel e manutenção especializada no campo.",
    tag: "Suporte Local",
  },
];

const planosRurais = [
  {
    nome: "Intervia Chácaras & Sítios",
    subtitulo: "Lazer, Família & Home Office no Campo",
    badge: "Chácaras e Sítios",
    destaque: false,
    itens: [
      "Instalação de ponto via rádio de alta estabilidade para WhatsApp, vídeo e streaming",
      "Wi-Fi de alta cobertura para a sede e área de lazer",
      "Conexão estável para trabalho remoto, aplicativos e entretenimento no campo",
      "Estudo de visada e viabilidade técnica na região de Barra do Garças - MT",
    ],
    cta: "Consultar Viabilidade",
    href: "/contato?plano=Internet+Zona+Rural+Chacara",
  },
  {
    nome: "Intervia Agro Pro",
    subtitulo: "Fazendas, Pecuária & Agronegócio",
    badge: "Mais Procurado no Campo",
    destaque: true,
    itens: [
      "Alta estabilidade para emissão de NF-e, balanças e gestão agro",
      "Instalação de pontos via rádio e montagem de torres de acesso sob medida",
      "Interligação estável entre sede, escritório e retiros da propriedade",
      "Prioridade no atendimento técnico local no Vale do Araguaia",
    ],
    cta: "Solicitar Projeto Agro Pro",
    href: "/contato?plano=Internet+Zona+Rural+Agro+Pro",
  },
  {
    nome: "Link Dedicado Rural",
    subtitulo: "Grandes Propriedades & Operações Críticas",
    badge: "Banda Garantida 1:1",
    destaque: false,
    itens: [
      "Link Dedicado ponto a ponto via rádio ou fibra rural com banda 100% garantida",
      "Projeto e montagem de torres de acesso estruturais com aterramento e proteção",
      "IP Fixo dedicado integrado à sede e ao escritório na cidade",
      "SLA contratual e monitoramento proativo 24×7 pela Intervia",
    ],
    cta: "Falar com Engenharia B2B",
    href: "/contato?perfil=PJ&plano=Link+Dedicado+Zona+Rural",
  },
];

const passosInstalacao = [
  {
    numero: "01",
    titulo: "Envie a Localização",
    descricao:
      "Informe o nome da fazenda/chácara ou envie o pin de localização (GPS/WhatsApp) da sua propriedade.",
  },
  {
    numero: "02",
    titulo: "Estudo de Visada & Projeto",
    descricao:
      "Nossa engenharia analisa o relevo e projeta a melhor solução: instalação de ponto via rádio, montagem de torre de acesso ou fibra rural.",
  },
  {
    numero: "03",
    titulo: "Montagem & Ativação no Campo",
    descricao:
      "Executamos a montagem da torre de acesso, alinhamento dos rádios homologados pela Anatel, Wi-Fi na sede e suporte local contínuo.",
  },
];

export default function PaginaZonaRural() {
  const whatsappAgro =
    "https://wa.me/5566984130316?text=" +
    encodeURIComponent(
      "Olá! Quero consultar viabilidade de Internet para Zona Rural / Agronegócio com a Intervia."
    );

  return (
    <div className="min-h-screen bg-white dark:bg-[#070B19] text-[#4A4A49] dark:text-slate-200 flex flex-col">
      <Cabecalho />

      <main className="flex-1">
        {/* Hero Assertivo — Zona Rural & Agronegócio */}
        <section className="relative overflow-hidden bg-gradient-to-br from-[#13224A] via-[#283583] to-[#0E5A5A] text-white py-16 sm:py-20 px-4">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-24 right-10 h-80 w-80 rounded-full bg-[#88D1F5]/20 blur-3xl"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -bottom-24 left-10 h-72 w-72 rounded-full bg-[#E40521]/20 blur-3xl"
          />

          <div className="relative mx-auto max-w-7xl grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
            <div className="lg:col-span-7 space-y-5">
              <span className="inline-flex items-center gap-2 rounded-full bg-white/10 border border-white/20 px-4 py-1.5 text-xs font-bold uppercase tracking-wider text-[#88D1F5]">
                Intervia Agro &amp; Zona Rural • Barra do Garças - MT e Vale do Araguaia
              </span>
              <h1 className="text-4xl sm:text-5xl font-bold leading-tight tracking-tight text-white">
                Internet de Verdade para sua Fazenda, Sítio ou Agronegócio.
              </h1>
              <p className="text-base sm:text-lg text-white/90 leading-relaxed max-w-2xl">
                Não deixe sua operação parar por falta de sinal. Realizamos <strong>instalação de pontos via rádio</strong>{" "}
                e <strong>montagem de torres de acesso</strong> para levar conectividade profissional até a zona rural —
                garantindo emissão de <strong>NF-e</strong>, <strong>conectividade na sede e retiros</strong> e gestão
                agrícola em tempo real com outorga{" "}
                <strong>Anatel SCM</strong> e equipe técnica local.
              </p>

              <div className="pt-2 flex flex-wrap items-center gap-4">
                <Link
                  href="/contato?plano=Internet+Zona+Rural"
                  className="inline-flex items-center justify-center rounded-full bg-[#E40521] hover:bg-[#c5041c] px-7 py-3.5 text-sm sm:text-base font-bold text-white shadow-lg transition-all"
                >
                  Solicitar Viabilidade Rural
                </Link>
                <a
                  href={whatsappAgro}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center rounded-full border border-white/40 bg-white/10 hover:bg-white/20 px-6 py-3.5 text-sm sm:text-base font-semibold text-white transition-all"
                >
                  Falar no WhatsApp Agro: (66) 9 8413-0316
                </a>
              </div>
            </div>

            {/* Card Resumo de Confiança */}
            <div className="lg:col-span-5">
              <div className="rounded-3xl border border-white/20 bg-white/10 backdrop-blur-md p-6 sm:p-7 space-y-4">
                <p className="text-xs font-bold uppercase tracking-wider text-[#88D1F5]">
                  Por que produtores escolhem a Intervia?
                </p>
                <ul className="space-y-3 text-sm text-white/95">
                  <li className="flex items-start gap-2.5">
                    <span className="mt-1 h-2 w-2 rounded-full bg-[#88D1F5] shrink-0" />
                    <span>
                      <strong>Atuação no Vale do Araguaia:</strong> projetos sob medida para fazendas, chácaras,
                      armazéns e pátios rurais.
                    </span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <span className="mt-1 h-2 w-2 rounded-full bg-[#88D1F5] shrink-0" />
                    <span>
                      <strong>Pontos Via Rádio &amp; Montagem de Torres de Acesso:</strong> fazemos estudo de visada,
                      instalação de pontos via rádio de longo alcance e montagem completa de torres estruturais no campo.
                    </span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <span className="mt-1 h-2 w-2 rounded-full bg-[#88D1F5] shrink-0" />
                    <span>
                      <strong>Sem Franquia de Dados:</strong> navegue, assista a vídeos e trabalhe sem limite de
                      consumo mensal.
                    </span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <span className="mt-1 h-2 w-2 rounded-full bg-[#88D1F5] shrink-0" />
                    <span>
                      <strong>Faturamento PF ou CNPJ:</strong> emissão regular de NFS-e e atendimento direto em Barra do
                      Garças - MT.
                    </span>
                  </li>
                </ul>
              </div>
            </div>
          </div>
        </section>

        {/* 4 Pilares de Valor para o Agronegócio */}
        <section id="solucoes-agro" className="scroll-mt-28 mx-auto max-w-7xl py-16 px-4 sm:px-6">
          <div className="max-w-2xl">
            <p className="text-sm font-semibold uppercase tracking-wider text-[#0086CD] dark:text-[#88D1F5]">
              Conectividade que gera resultado no campo
            </p>
            <h2 className="mt-1.5 text-3xl sm:text-4xl font-bold text-[#283583] dark:text-white">
              O campo conectado produz mais, com segurança e controle total
            </h2>
          </div>

          <div className="mt-10 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-5">
            {pilaresAgro.map((item) => (
              <article
                key={item.titulo}
                className="rounded-2xl border border-[#BDBCBC] dark:border-slate-800 bg-white dark:bg-[#0E152B] p-6 flex flex-col justify-between shadow-sm"
              >
                <div>
                  <span className="inline-block rounded-full bg-[#283583]/10 dark:bg-[#88D1F5]/15 px-3 py-1 text-xs font-bold text-[#283583] dark:text-[#88D1F5]">
                    {item.tag}
                  </span>
                  <h3 className="mt-4 text-lg font-bold text-[#283583] dark:text-white">{item.titulo}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-[#4A4A49] dark:text-slate-300">
                    {item.descricao}
                  </p>
                </div>
              </article>
            ))}
          </div>
        </section>

        {/* Planos & Projetos Zona Rural */}
        <section id="planos-zona-rural" className="scroll-mt-28 bg-[#F8FAFC] dark:bg-[#0E152B]/60 border-y border-[#BDBCBC]/60 dark:border-slate-800 py-16 px-4">
          <div className="mx-auto max-w-7xl">
            <div className="text-center max-w-2xl mx-auto">
              <p className="text-sm font-semibold uppercase tracking-wider text-[#0086CD] dark:text-[#88D1F5]">
                Soluções Sob Medida para a Zona Rural
              </p>
              <h2 className="mt-1.5 text-3xl sm:text-4xl font-bold text-[#283583] dark:text-white">
                Escolha o projeto ideal para a sua propriedade
              </h2>
            </div>

            <div className="mt-10 grid grid-cols-1 md:grid-cols-3 gap-6">
              {planosRurais.map((plano) => (
                <article
                  key={plano.nome}
                  className={`rounded-3xl border bg-white dark:bg-[#0E152B] p-7 flex flex-col justify-between transition-all ${
                    plano.destaque
                      ? "border-[#283583] dark:border-[#88D1F5] ring-2 ring-[#283583]/15 dark:ring-[#88D1F5]/20 shadow-lg"
                      : "border-[#BDBCBC] dark:border-slate-800 shadow-sm"
                  }`}
                >
                  <div>
                    <span
                      className={`inline-block rounded-full px-3 py-1 text-xs font-bold ${
                        plano.destaque
                          ? "bg-[#E40521]/10 text-[#E40521] dark:bg-[#E40521]/20 dark:text-red-300"
                          : "bg-[#283583]/10 dark:bg-[#88D1F5]/15 text-[#283583] dark:text-[#88D1F5]"
                      }`}
                    >
                      {plano.badge}
                    </span>
                    <h3 className="mt-4 text-2xl font-bold text-[#283583] dark:text-white">{plano.nome}</h3>
                    <p className="mt-1 text-sm font-semibold text-[#0086CD] dark:text-[#88D1F5]">{plano.subtitulo}</p>
                    <ul className="mt-6 space-y-3 text-sm text-[#4A4A49] dark:text-slate-300">
                      {plano.itens.map((it) => (
                        <li key={it} className="flex items-start gap-2.5">
                          <span className="mt-1.5 h-2 w-2 rounded-full bg-[#283583] dark:bg-[#88D1F5] shrink-0" />
                          <span>{it}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <Link
                    href={plano.href}
                    className={`mt-8 inline-flex items-center justify-center rounded-xl px-5 py-3 text-sm sm:text-base font-bold text-white transition-colors ${
                      plano.destaque
                        ? "bg-[#E40521] hover:bg-[#c5041c]"
                        : "bg-[#283583] hover:bg-[#1e2866]"
                    }`}
                  >
                    {plano.cta}
                  </Link>
                </article>
              ))}
            </div>
          </div>
        </section>

        {/* Como Funciona em 3 Passos */}
        <section className="mx-auto max-w-7xl py-16 px-4 sm:px-6">
          <div className="text-center max-w-2xl mx-auto">
            <h2 className="text-2xl sm:text-3xl font-bold text-[#283583] dark:text-white">
              Como levar a Intervia para sua propriedade em 3 passos
            </h2>
          </div>

          <div className="mt-10 grid grid-cols-1 md:grid-cols-3 gap-6">
            {passosInstalacao.map((passo) => (
              <div
                key={passo.numero}
                className="rounded-2xl border border-[#BDBCBC] dark:border-slate-800 bg-white dark:bg-[#0E152B] p-6"
              >
                <span className="text-3xl font-bold text-[#0086CD] dark:text-[#88D1F5]">{passo.numero}</span>
                <h3 className="mt-2 text-lg font-bold text-[#283583] dark:text-white">{passo.titulo}</h3>
                <p className="mt-2 text-sm text-[#4A4A49] dark:text-slate-300">{passo.descricao}</p>
              </div>
            ))}
          </div>

          {/* Banner CTA Final */}
          <div className="mt-12 rounded-3xl bg-[#283583] text-white p-8 md:p-10 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
            <div>
              <h2 className="text-2xl sm:text-3xl font-bold text-white">
                Quer saber se atendemos sua fazenda ou chácara hoje?
              </h2>
              <p className="mt-2 text-sm sm:text-base text-[#88D1F5] max-w-2xl">
                Envie sua localização pelo WhatsApp <strong>(66) 9 8413-0316</strong> ou ligue para{" "}
                <strong>(66) 9 9680-8161</strong>. Nossa equipe técnica retorna com o estudo de viabilidade.
              </p>
            </div>
            <a
              href={whatsappAgro}
              target="_blank"
              rel="noopener noreferrer"
              className="rounded-full bg-[#E40521] hover:bg-[#c5041c] px-7 py-3.5 text-sm sm:text-base font-bold text-white shadow-lg transition-colors whitespace-nowrap"
            >
              Enviar Localização no WhatsApp
            </a>
          </div>
        </section>
      </main>

      <Rodape />
    </div>
  );
}
