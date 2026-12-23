import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import Cabecalho from "@/componentes/cabecalho";
import Rodape from "@/componentes/rodape";
import Conteiner from "@/componentes/layout/conteiner";
import { IconeCheck } from "@/componentes/ui/IconesModernos";

interface NichoConfig {
  slug: string;
  badge: string;
  titulo: string;
  subtitulo: string;
  descricaoMeta: string;
  dores: string[];
  entregaveis: string[];
  casesReais: string[];
  servicoSlug: string;
}

const NICHOS: Record<string, NichoConfig> = {
  "clinicas-saude-estetica": {
    slug: "clinicas-saude-estetica",
    badge: "Soluções para Clínicas, Saúde & Estética",
    titulo: "Lote sua agenda com Site de Autoridade, Google/Meta Ads e IA no WhatsApp",
    subtitulo:
      "Transforme buscas no Google e cliques no Instagram em pacientes agendados 24 horas por dia, sem depender de recepção sobrecarregada.",
    descricaoMeta:
      "Criação de sites, agendamento online, CRM WhatsApp com IA e Tráfego Pago para clínicas médicas, odontológicas e centros estéticos em Barra do Garças - MT e todo o Brasil.",
    dores: [
      "Pacientes chamam no WhatsApp à noite ou no almoço e desistem pela demora na resposta",
      "Anúncios no Instagram trazem curiosos sem qualificação e sem rastreamento de conversão",
      "Site antigo ou inexistente que não transmite confiança para procedimentos de alto valor",
    ],
    entregaveis: [
      "Site rápido em Next.js focado em autoridade médica/estética e SEO Local (Google Maps)",
      "Agente de IA no WhatsApp respondendo dúvidas, valores base e pré-agendando consultas",
      "Gestão de Google Ads (pesquisa local) + Meta Ads com rastreamento Meta CAPI",
      "Painel de métricas claro mostrando custo por paciente agendado",
    ],
    casesReais: ["Dra. Elaine Maia (16k+ seg)", "Grossi Centro Estético", "Studio Vida aos Fios", "Pilates Natheli (96,5k+ seg)"],
    servicoSlug: "gestao-trafego-pago-performance",
  },
  "escritorios-advocacia": {
    slug: "escritorios-advocacia",
    badge: "Soluções para Escritórios de Advocacia",
    titulo: "Captação ética de clientes jurídicos com Portal de Autoridade e Google Ads",
    subtitulo:
      "Presença digital sob medida em total conformidade com o Provimento da OAB, foco em áreas de atuação de alto valor e triagem automatizada.",
    descricaoMeta:
      "Sites jurídicos sob medida, SEO técnico e Google Ads informativo para escritórios de advocacia em Mato Grosso, Goiás e todo o Brasil.",
    dores: [
      "Dependência exclusiva de indicações boca a boca sem previsibilidade mensal",
      "Site institucional genérico que não aparece quando o cliente busca pela especialidade no Google",
      "Atendimento manual lento para triar casos trabalhistas, previdenciários, cíveis ou empresariais",
    ],
    entregaveis: [
      "Portal jurídico editorial de alta credibilidade com blog técnico e Schema.org LegalService",
      "Campanhas de Google Ads de busca informativa com foco em causas estratégicas",
      "Triagem inteligente via WhatsApp API + agendamento automático com Google Meet",
      "Conformidade LGPD completa e hospedagem de alta segurança",
    ],
    casesReais: ["Rabaioli Advogados", "Lucas Arantes Advocacia", "Alex Abreu Advocacia"],
    servicoSlug: "criacao-aplicativos-web",
  },
  "agronegocio-fazendas": {
    slug: "agronegocio-fazendas",
    badge: "Soluções para Agronegócio, Fazendas & AgroTech",
    titulo: "Sistemas sob medida, Apps Offline-First e Dashboards para o Agronegócio",
    subtitulo:
      "Engenharia criada no coração de Mato Grosso para controle de rebanho, safra, estoque, financeiro, emissão fiscal e integração em tempo real.",
    descricaoMeta:
      "Desenvolvimento de sistemas web, ERPs rurais, aplicativos offline-first e dashboards financeiros para fazendas e empresas do agronegócio em Barra do Garças - MT e Brasil.",
    dores: [
      "Planilhas descentralizadas que geram erros de estoque, custos por arroba/saca e fluxo de caixa",
      "Equipes de campo sem internet estável que não conseguem registrar dados no celular",
      "Softwares genéricos caros por usuário que não refletem a realidade da fazenda ou revenda",
    ],
    entregaveis: [
      "ERP e painéis web sob medida com código 100% proprietário e zero taxa por usuário",
      "Aplicativos mobile com sincronização offline para operação no campo",
      "Integração com cotações de Boi Gordo, Soja, Milho, Dólar e NFS-e Nacional",
      "Relatórios gerenciais em tempo real para sócios e diretoria",
    ],
    casesReais: ["Intervia Money & Agro Terminal", "Simulador Crédito Rural / Plano Safra", "Sistemas Web CNPq/Lattes (39+ registros)"],
    servicoSlug: "criacao-aplicativos-web",
  },
  "farmacias-comercio-local": {
    slug: "farmacias-comercio-local",
    badge: "Soluções para Farmácias, Delivery & Comércio Local",
    titulo: "Venda todo dia pelo WhatsApp com IA 24/7, Loja Própria e Tráfego Local",
    subtitulo:
      "Pare de perder pedidos na fila do WhatsApp e de pagar taxas abusivas de marketplace. Centralize sua equipe e automatize vendas recorrentes.",
    descricaoMeta:
      "CRM WhatsApp com IA, e-commerce próprio sem comissão e gestão de tráfego pago local para farmácias, restaurantes e varejo em Barra do Garças - MT e Brasil.",
    dores: [
      "Fila gigante no WhatsApp em horários de pico fazendo o cliente comprar no concorrente",
      "Comissões altas de marketplaces corroendo a margem líquida de cada pedido",
      "Falta de histórico centralizado de clientes para recompra e campanhas de retorno",
    ],
    entregaveis: [
      "Central Omnichannel (1 único WhatsApp oficial para 5 a 50+ atendentes + Instagram/FB)",
      "Agente de IA treinado no seu catálogo para tirar dúvidas e encaminhar pedidos prontos",
      "Tráfego pago geolocalizado (raio da sua cidade/bairro) com rastreamento de vendas",
      "Catálogo/Loja virtual própria rápida no celular e sem comissão por venda",
    ],
    casesReais: ["Dose Única Farmácia (25,2k+ seg)", "Barrafarma (11,2k+ seg)", "Le Monde Burguer (9,5k+ seg)"],
    servicoSlug: "crm-inteligente-chat-ia",
  },
};

export function generateStaticParams() {
  return Object.keys(NICHOS).map((nicho) => ({ nicho }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ nicho: string }>;
}): Promise<Metadata> {
  const { nicho } = await params;
  const cfg = NICHOS[nicho];
  if (!cfg) return { title: "Soluções por Segmento | Intervia" };
  return {
    title: `${cfg.badge} | Intervia`,
    description: cfg.descricaoMeta,
    alternates: { canonical: `https://intervia.net.br/solucoes/${cfg.slug}` },
  };
}

export default async function PaginaNicho({
  params,
}: {
  params: Promise<{ nicho: string }>;
}) {
  const { nicho } = await params;
  const cfg = NICHOS[nicho];
  if (!cfg) notFound();

  return (
    <div className="min-h-screen bg-transparent dark:bg-[#09090B] text-slate-900 dark:text-slate-100 flex flex-col">
      <Cabecalho />

      <main className="flex-1 overflow-x-clip pb-16">
        <section className="daylight-hero-surface relative pt-24 sm:pt-28 lg:pt-32 pb-12 sm:pb-16 overflow-hidden border-b border-[#DCE3F2]/90 dark:border-white/[0.08]">
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-[radial-gradient(circle_at_22%_18%,rgba(79,70,229,0.14),transparent_48%),radial-gradient(circle_at_82%_12%,rgba(16,185,129,0.08),transparent_42%)] dark:bg-[radial-gradient(circle_at_20%_15%,rgba(99,102,241,0.2),transparent_48%),radial-gradient(circle_at_82%_10%,rgba(16,185,129,0.11),transparent_42%)] pointer-events-none"
          />
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-[linear-gradient(to_right,rgba(15,23,42,0.04)_1px,transparent_1px),linear-gradient(to_bottom,rgba(15,23,42,0.04)_1px,transparent_1px)] dark:bg-[linear-gradient(to_right,rgba(255,255,255,0.03)_1px,transparent_1px),linear-gradient(to_bottom,rgba(255,255,255,0.03)_1px,transparent_1px)] bg-[size:48px_48px] [mask-image:radial-gradient(ellipse_75%_65%_at_50%_0%,#000_55%,transparent_100%)] pointer-events-none"
          />
          <Conteiner>
            <div className="relative max-w-4xl mx-auto space-y-5 text-center">
              <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/95 dark:bg-[#18181B] border border-slate-200 dark:border-white/15 text-[11px] font-semibold tracking-wide text-slate-800 dark:text-zinc-200 shadow-xs">
                <span className="w-2 h-2 rounded-full bg-emerald-500 shrink-0" aria-hidden="true" />
                <span>{cfg.badge}</span>
              </div>
              <h1 className="text-[1.65rem] sm:text-[2.05rem] lg:text-[2.35rem] font-heading font-bold tracking-[-0.025em] text-slate-950 dark:text-white leading-[1.16]">
                {cfg.titulo}
              </h1>
              <p className="text-[13.5px] sm:text-[14.5px] text-slate-600 dark:text-zinc-300 leading-[1.78] !text-center">
                {cfg.subtitulo}
              </p>
              <div className="pt-2 flex flex-col sm:flex-row items-center justify-center gap-3">
                <Link
                  href={`/contato?servico=${cfg.servicoSlug}&obs=${encodeURIComponent(`Interesse em ${cfg.badge}`)}`}
                  className="min-h-[52px] inline-flex items-center justify-center gap-2 px-7 py-3 rounded-2xl bg-gradient-to-r from-[#1A73E8] via-[#4F46E5] to-[#7C3AED] hover:brightness-105 text-white text-sm font-extrabold border border-white/25 shadow-[0_14px_34px_-10px_rgba(26,115,232,0.58)] transition-all w-full sm:w-auto"
                >
                  Agendar Diagnóstico Gratuito (30 min) →
                </Link>
                <Link href="/auditoria-site" className="btn-secundario btn-lg !rounded-2xl w-full sm:w-auto">
                  Auditar Meu Site Grátis
                </Link>
              </div>
            </div>
          </Conteiner>
        </section>

        <section className="py-12 sm:py-16">
          <Conteiner>
            <div className="max-w-6xl mx-auto grid grid-cols-1 lg:grid-cols-2 gap-6">
              <div className="cartao p-6 sm:p-8 space-y-4">
                <h2 className="text-lg font-heading font-bold text-rose-600 dark:text-rose-400">
                  Gargalos que travam o crescimento hoje
                </h2>
                <ul className="space-y-3">
                  {cfg.dores.map((d) => (
                    <li key={d} className="flex items-start gap-2.5 text-sm text-slate-700 dark:text-slate-300">
                      <span className="text-rose-500 font-bold mt-0.5">×</span>
                      <span>{d}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="cartao p-6 sm:p-8 space-y-4">
                <h2 className="text-lg font-heading font-bold text-emerald-700 dark:text-emerald-400">
                  O que entregamos em produção
                </h2>
                <ul className="space-y-3">
                  {cfg.entregaveis.map((e) => (
                    <li key={e} className="flex items-start gap-2.5 text-sm text-slate-700 dark:text-slate-300">
                      <IconeCheck className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0 mt-1" />
                      <span>{e}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            {/* Prova Real & Outros Nichos */}
            <div className="max-w-6xl mx-auto mt-8 cartao-destaque p-6 sm:p-8 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
              <div className="space-y-2">
                <div className="text-xs font-mono font-bold uppercase tracking-wider text-blue-700 dark:text-cyan-300">
                  Experiência Comprovada neste Segmento
                </div>
                <div className="flex flex-wrap gap-2">
                  {cfg.casesReais.map((c) => (
                    <span key={c} className="px-3 py-1 rounded-full bg-white dark:bg-white/10 border border-slate-200 dark:border-white/15 text-xs font-semibold">
                      {c}
                    </span>
                  ))}
                </div>
              </div>
              <Link href="/cobertura" className="btn-primario btn-md whitespace-nowrap">
                Ver Portfólio Completo →
              </Link>
            </div>
          </Conteiner>
        </section>
      </main>

      <Rodape />
    </div>
  );
}
