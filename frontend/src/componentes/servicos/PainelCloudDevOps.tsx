"use client";

import { useState } from "react";
import Link from "next/link";
import { IconeCheck, IconeEscudo, IconeRaio, IconeWhatsApp } from "@/componentes/ui/IconesModernos";

type CategoriaCloud = "todos" | "hyperscaler" | "agil" | "hospedagem";

interface ProvedorCloud {
  id: string;
  nome: string;
  subtitulo: string;
  categoria: Exclude<CategoriaCloud, "todos">;
  badge: string;
  melhorPara: string;
  recursos: string[];
  perfilCusto: string;
  tempoMedioDeploy: string;
}

const PROVEDORES_CLOUD: ProvedorCloud[] = [
  {
    id: "aws",
    nome: "AWS (Amazon Web Services)",
    subtitulo: "Líder global em nuvem corporativa e alta escala",
    categoria: "hyperscaler",
    badge: "Hyperscaler Enterprise",
    melhorPara:
      "Plataformas SaaS, APIs críticas, sistemas corporativos com alto volume de acessos, compliance rigoroso e escalabilidade automática.",
    recursos: [
      "EC2 & Auto Scaling",
      "ECS / EKS (Docker & K8s)",
      "RDS (PostgreSQL / MySQL)",
      "S3 + CloudFront CDN",
      "Route 53 & ACM SSL",
      "IAM, VPC & Security Groups",
    ],
    perfilCusto: "Pay-as-you-go (USD) com otimização FinOps",
    tempoMedioDeploy: "2 a 5 dias úteis",
  },
  {
    id: "azure",
    nome: "Microsoft Azure",
    subtitulo: "Integração nativa com ecossistema corporativo Microsoft",
    categoria: "hyperscaler",
    badge: "Corporativo & Híbrido",
    melhorPara:
      "Empresas que já utilizam Microsoft 365, Active Directory (Entra ID), aplicações .NET, Java Spring Boot, Node.js ou ambientes híbridos.",
    recursos: [
      "Azure App Service",
      "AKS (Kubernetes)",
      "Azure SQL & PostgreSQL",
      "Blob Storage & Front Door",
      "Entra ID (SSO Corporativo)",
      "Azure DevOps Pipelines",
    ],
    perfilCusto: "Pay-as-you-go / Contrato Corporativo",
    tempoMedioDeploy: "2 a 5 dias úteis",
  },
  {
    id: "gcp",
    nome: "Google Cloud (GCP)",
    subtitulo: "Infraestrutura de ponta para IA, dados e containers serverless",
    categoria: "hyperscaler",
    badge: "IA, Dados & Serverless",
    melhorPara:
      "Sistemas integrados ao Google Gemini AI, BigQuery, pipelines de dados em tempo real e microsserviços escaláveis em Cloud Run.",
    recursos: [
      "Cloud Run (Serverless)",
      "GKE (Kubernetes)",
      "Cloud SQL & Firestore",
      "Vertex AI / Gemini API",
      "Cloud Storage & Cloud CDN",
      "Cloud Armor (WAF)",
    ],
    perfilCusto: "Pay-as-you-go (escala a zero no Cloud Run)",
    tempoMedioDeploy: "2 a 4 dias úteis",
  },
  {
    id: "digitalocean",
    nome: "DigitalOcean",
    subtitulo: "Nuvem direta, previsível e queridinha de startups e SaaS",
    categoria: "agil",
    badge: "Custo-Benefício SaaS",
    melhorPara:
      "Startups, sistemas web full-stack, CRMs (como Chatwoot), APIs Node.js/PHP/Python e bancos gerenciados sem surpresas na fatura.",
    recursos: [
      "Droplets Linux (VPS Cloud)",
      "App Platform (Git Deploy)",
      "Managed MySQL / Postgres / Redis",
      "Spaces Object Storage + CDN",
      "Cloud Firewalls & Snapshots",
      "Load Balancers & VPC",
    ],
    perfilCusto: "Planos fixos e previsíveis em USD",
    tempoMedioDeploy: "24h a 48h úteis",
  },
  {
    id: "oracle",
    nome: "Oracle Cloud (OCI)",
    subtitulo: "Performance bruta ARM e menor custo de tráfego de saída",
    categoria: "agil",
    badge: "Alta Performance & Economia",
    melhorPara:
      "Operações que consomem muita banda/CPU, bancos de dados pesados e empresas buscando reduzir drasticamente a conta de nuvem.",
    recursos: [
      "Compute Ampere A1 (ARM) & x86",
      "Autonomous Database / MySQL",
      "OKE (Oracle Kubernetes)",
      "Object Storage & Load Balancer",
      "VCN, Bastion & Firewall",
      "Always Free Tier estruturado",
    ],
    perfilCusto: "Até 60–80% mais econômico em egress",
    tempoMedioDeploy: "1 a 3 dias úteis",
  },
  {
    id: "vercel",
    nome: "Vercel",
    subtitulo: "Plataforma Edge líder para Next.js, React e frontends modernos",
    categoria: "agil",
    badge: "Edge & Next.js Nativo",
    melhorPara:
      "Sites institucionais de altíssima conversão, landing pages, portais SEO e aplicações Next.js com deploy automático a cada push no Git.",
    recursos: [
      "Deploy Contínuo via GitHub/GitLab",
      "Preview URLs por Pull Request",
      "Edge Network Global & ISR/SSR",
      "Headers de Segurança & CSP",
      "Domínios Customizados & SSL Auto",
      "Analytics & Speed Insights",
    ],
    perfilCusto: "Hobby / Pro por assento com escala instantânea",
    tempoMedioDeploy: "Mesmo dia a 24h",
  },
  {
    id: "hostinger",
    nome: "Hostinger (Cloud & VPS KVM)",
    subtitulo: "Agilidade, excelente custo em reais e produção estável",
    categoria: "hospedagem",
    badge: "Custo em Reais (R$)",
    melhorPara:
      "PMEs, sites corporativos, portais Next.js/Node.js, sistemas PHP/Laravel/WordPress e e-commerces que querem custo mensal enxuto em R$.",
    recursos: [
      "VPS KVM Linux (Docker / PM2)",
      "Cloud Hosting & Node.js Apps",
      "Auto-Deploy Git + Cache CDN",
      "Bancos MySQL & Backups Diários",
      "SSL Gratuito & E-mails Corporativos",
      "Integração Cloudflare WAF",
    ],
    perfilCusto: "Mensalidade fixa e acessível em R$",
    tempoMedioDeploy: "Mesmo dia a 48h",
  },
  {
    id: "hostgator",
    nome: "HostGator",
    subtitulo: "Configuração, otimização e migração assistida sem downtime",
    categoria: "hospedagem",
    badge: "cPanel & Migração Segura",
    melhorPara:
      "Empresas que já possuem conta ativa na HostGator (cPanel/WHM, PHP, WordPress ou e-mails) e precisam publicar, blindar ou migrar para nuvem.",
    recursos: [
      "Deploy & Otimização cPanel / WHM",
      "PHP 8+, WordPress & Bancos MySQL",
      "Certificado SSL, DNS & E-mail (SPF/DKIM)",
      "Correção de lentidão e malware",
      "Backups estruturados externos",
      "Migração Zero-Downtime para Cloud/VPS",
    ],
    perfilCusto: "Aproveita contrato atual ou migra sob medida",
    tempoMedioDeploy: "Mesmo dia a 48h",
  },
];

interface CenarioDecisao {
  id: string;
  titulo: string;
  resumo: string;
  recomendacaoPrincipal: string;
  alternativa: string;
  justificativa: string;
  entregaveis: string[];
  investimentoInfra: string;
}

const CENARIOS_DECISAO: CenarioDecisao[] = [
  {
    id: "pme-enxuto",
    titulo: "Site, Portal ou Sistema PME (Menor Custo em R$)",
    resumo: "Quero colocar meu site ou sistema no ar com rapidez, segurança e fatura previsível em reais.",
    recomendacaoPrincipal: "Hostinger (Cloud / VPS KVM) + Cloudflare",
    alternativa: "HostGator (cPanel otimizado) ou Vercel (Frontend)",
    justificativa:
      "Entrega carregamento ultrarrápido, SSL/WAF gratuito via Cloudflare, backups diários e custo mensal em reais sem variação cambial — ideal para clínicas, escritórios, comércios e sistemas internos.",
    entregaveis: [
      "Deploy automatizado com SSL TLS 1.3 e CDN",
      "Configuração de DNS, e-mail profissional (SPF/DKIM/DMARC)",
      "Rotina de backup automático + monitoramento de uptime",
    ],
    investimentoInfra: "Infraestrutura enxuta em R$/mês",
  },
  {
    id: "nextjs-saas",
    titulo: "Web App Next.js / React + API de Alta Velocidade",
    resumo: "Tenho um produto moderno em Next.js/React e preciso de SEO máximo, previews e deploy contínuo.",
    recomendacaoPrincipal: "Vercel (Frontend Edge) + DigitalOcean / AWS (API & Banco)",
    alternativa: "Hostinger Node.js / VPS com Docker",
    justificativa:
      "Combina a velocidade imbatível da Edge Network da Vercel para o frontend com um banco relacional estável e previsível no backend, com pipeline CI/CD rodando a cada commit.",
    entregaveis: [
      "Esteira CI/CD com ambientes de Homologação e Produção",
      "Banco PostgreSQL/MySQL gerenciado com conexões seguras",
      "Headers OWASP/CSP e otimização de Core Web Vitals",
    ],
    investimentoInfra: "Previsível e escalável conforme o tráfego",
  },
  {
    id: "startup-custo",
    titulo: "SaaS em Crescimento, CRM ou Automação (Docker)",
    resumo: "Preciso rodar múltiplos serviços (API, Chatwoot, n8n, Redis, Banco) sem sustos na fatura.",
    recomendacaoPrincipal: "DigitalOcean ou Oracle Cloud (OCI) com Docker",
    alternativa: "Hostinger VPS KVM de alta memória",
    justificativa:
      "Ambientes containerizados com Docker Compose ou Kubernetes gerenciado garantem isolamento, fácil replicação e até 70% de economia frente a arquiteturas superdimensionadas.",
    entregaveis: [
      "Dockerização completa + Reverse Proxy (Nginx/Traefik) com SSL",
      "Firewall restritivo, fail2ban e cofre de variáveis (.env)",
      "Backup off-site do banco + alertas em tempo real",
    ],
    investimentoInfra: "Custo fixo mensal sem surpresas de egress",
  },
  {
    id: "enterprise-ia",
    titulo: "Operação Corporativa, IA ou Alta Escala Nacional",
    resumo: "Minha operação exige SLA alto, compliance rigoroso, auto-scaling ou integração pesada com IA.",
    recomendacaoPrincipal: "AWS, Google Cloud (GCP) ou Microsoft Azure",
    alternativa: "Arquitetura Multi-Cloud (Cloudflare + Hyperscaler)",
    justificativa:
      "Garante elasticidade real em picos de acesso, governança de acessos via IAM/Entra ID, auditoria completa, redes privadas (VPC) e integração nativa com serviços corporativos e IA.",
    entregaveis: [
      "Arquitetura Multi-AZ com Load Balancer e Auto Scaling",
      "Infraestrutura como Código (Terraform) + CI/CD GitHub Actions",
      "Auditoria FinOps contínua para eliminar desperdício em dólar",
    ],
    investimentoInfra: "Sob demanda com governança FinOps",
  },
  {
    id: "migracao-resgate",
    titulo: "Site Lento, Caindo ou Preso na HostGator / VPS Antigo",
    resumo: "Já tenho um sistema no ar, mas está lento, vulnerável ou difícil de atualizar.",
    recomendacaoPrincipal: "Auditoria + Migração Zero-Downtime (para Cloud/VPS moderno)",
    alternativa: "Otimização profunda e blindagem no servidor atual",
    justificativa:
      "Clonamos o ambiente em paralelo, corrigimos gargalos de banco/cache, validamos tudo em URL temporária e viramos o DNS com TTL baixo para que seus clientes não percebam interrupção.",
    entregaveis: [
      "Backup integral de segurança antes de qualquer alteração",
      "Migração de arquivos, banco de dados e e-mails sem perda",
      "Hardening de segurança + Cloudflare WAF contra ataques",
    ],
    investimentoInfra: "Redução frequente de 25% a 50% no custo atual",
  },
];

const PILARES_ENTREGA = [
  {
    numero: "01",
    titulo: "Soberania Total (Conta no Seu CNPJ)",
    descricao:
      "Toda infraestrutura na AWS, Azure, GCP, DigitalOcean, Oracle, Vercel, Hostinger ou HostGator é criada ou configurada diretamente na conta da sua empresa. Zero aprisionamento ou perda de controle.",
  },
  {
    numero: "02",
    titulo: "CI/CD & Deploy Zero-Downtime",
    descricao:
      "Automatizamos a publicação via GitHub Actions, GitLab CI ou pipelines nativos. Cada atualização passa por checagem de build e permite rollback imediato em caso de imprevisto.",
  },
  {
    numero: "03",
    titulo: "Blindagem OWASP, WAF & SSL TLS 1.3",
    descricao:
      "Configuramos Cloudflare WAF, certificados SSL automáticos, firewall de portas, headers de segurança (HSTS, CSP, X-Frame-Options) e proteção de segredos fora do código-fonte.",
  },
  {
    numero: "04",
    titulo: "Bancos Otimizados & Backups Auditáveis",
    descricao:
      "Provisionamos MySQL, PostgreSQL, SQL Server ou Redis com índices ajustados, rotina de backup diário automatizado e retenção segura para recuperação rápida contra desastres.",
  },
  {
    numero: "05",
    titulo: "DNS, CDN & Entregabilidade de E-mail",
    descricao:
      "Ajustamos zonas DNS (Route 53, Cloudflare ou registrador), cache de borda para notas altas no PageSpeed e registros SPF, DKIM e DMARC para seus e-mails não caírem no spam.",
  },
  {
    numero: "06",
    titulo: "FinOps & Monitoramento 24/7",
    descricao:
      "Monitoramos disponibilidade, uso de CPU/RAM e latência das APIs, além de aplicar práticas FinOps para dimensionar instâncias corretamente e evitar desperdício mensal na fatura.",
  },
];

const FAQ_DEVOPS = [
  {
    pergunta: "A conta na AWS, Azure, Google Cloud, Hostinger ou Vercel fica no nome da minha empresa?",
    resposta:
      "Sim, 100%. Nunca sequestramos domínios, servidores ou bancos de dados. Configuramos tudo dentro da conta oficial da sua empresa com acessos separados por permissão (IAM/RBAC) e entregamos documentação completa.",
  },
  {
    pergunta: "Vocês fazem deploy de sistemas desenvolvidos por outra equipe ou em qualquer linguagem?",
    resposta:
      "Sim. Publicamos aplicações em Next.js, React, Node.js, TypeScript, PHP (Laravel/WordPress/MVC), Python (Django/FastAPI), Java (Spring Boot), .NET, Docker e bancos MySQL, PostgreSQL, MongoDB e Redis.",
  },
  {
    pergunta: "É possível migrar meu site ou sistema da HostGator (ou outro servidor) sem sair do ar?",
    resposta:
      "Sim. Utilizamos estratégia de migração Zero-Downtime: montamos o novo ambiente em paralelo, testamos todas as rotas e integrações, sincronizamos o banco de dados e fazemos a virada de DNS com TTL reduzido.",
  },
  {
    pergunta: "Não sei qual nuvem escolher. Vocês ajudam a decidir a opção mais econômica?",
    resposta:
      "Sim. No diagnóstico técnico avaliamos seu tráfego, stack, orçamento em reais ou dólar e plano de crescimento para indicar exatamente onde você terá a melhor relação performance × custo mensal.",
  },
  {
    pergunta: "Vocês também oferecem acompanhamento após o deploy?",
    resposta:
      "Sim. Você pode contratar o deploy pontual (com garantia técnica e documentação) ou um plano de sustentação DevOps/SRE com atualizações de segurança, monitoramento contínuo e suporte prioritário.",
  },
];

export default function PainelCloudDevOps() {
  const [filtroCategoria, setFiltroCategoria] = useState<CategoriaCloud>("todos");
  const [cenarioAtivo, setCenarioAtivo] = useState<string>(CENARIOS_DECISAO[0].id);

  const provedoresFiltrados =
    filtroCategoria === "todos"
      ? PROVEDORES_CLOUD
      : PROVEDORES_CLOUD.filter((p) => p.categoria === filtroCategoria);

  const cenarioSelecionado =
    CENARIOS_DECISAO.find((c) => c.id === cenarioAtivo) || CENARIOS_DECISAO[0];

  const abasCategoria: { id: CategoriaCloud; rotulo: string; total: number }[] = [
    { id: "todos", rotulo: "Todas as Plataformas", total: PROVEDORES_CLOUD.length },
    { id: "hyperscaler", rotulo: "Hyperscalers Enterprise", total: 3 },
    { id: "agil", rotulo: "Cloud Ágil & Edge", total: 3 },
    { id: "hospedagem", rotulo: "Hostinger & HostGator", total: 2 },
  ];

  return (
    <div className="space-y-14">
      {/* BLOCO 1: MATRIZ COMPLETA DOS 8 PROVEDORES DE DEPLOY */}
      <section className="py-14 md:py-16 bg-white dark:bg-[#060a16] border-b border-slate-200/80 dark:border-white/[0.06]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-5 mb-8">
            <div className="max-w-3xl space-y-2">
              <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.14em] text-primary-600 dark:text-primary-400">
                <IconeRaio className="w-3.5 h-3.5" />
                <span>Ecossistema Multi-Cloud & Hospedagem • 8 Plataformas Homologadas</span>
              </span>
              <h2 className="text-xl sm:text-2xl md:text-[1.8rem] font-heading font-bold tracking-tight text-slate-900 dark:text-white leading-snug">
                Onde Fazemos Deploy, Configuração e Gestão de Infraestrutura
              </h2>
              <p className="text-[13.5px] sm:text-sm text-slate-600 dark:text-slate-300 leading-[1.75] text-justify hyphens-auto">
                Não prendemos sua empresa a um único fornecedor. Atuamos nas principais nuvens globais e provedores de hospedagem do mercado —{" "}
                <strong className="font-semibold text-slate-900 dark:text-white">
                  AWS, Microsoft Azure, Google Cloud, DigitalOcean, Oracle Cloud, Vercel, Hostinger e HostGator
                </strong>{" "}
                — escolhendo a arquitetura exata para o seu nível de tráfego, segurança e orçamento.
              </p>
            </div>

            {/* Filtros de Categoria */}
            <div
              role="tablist"
              aria-label="Filtrar provedores de nuvem"
              className="flex flex-wrap gap-2 shrink-0"
            >
              {abasCategoria.map((aba) => {
                const ativo = filtroCategoria === aba.id;
                return (
                  <button
                    key={aba.id}
                    type="button"
                    role="tab"
                    aria-selected={ativo}
                    onClick={() => setFiltroCategoria(aba.id)}
                    className={`min-h-[44px] sm:min-h-[38px] px-3 py-1.5 rounded-xl text-[12px] font-semibold border transition-colors ${
                      ativo
                        ? "bg-primary-600 text-white border-primary-600 shadow-xs"
                        : "bg-slate-50 dark:bg-[#18181B] text-slate-700 dark:text-zinc-200 border-slate-200/90 dark:border-white/15 hover:border-primary-500/40"
                    }`}
                  >
                    {aba.rotulo}{" "}
                    <span
                      className={`ml-1 text-[10.5px] font-mono ${
                        ativo ? "text-white/90" : "text-slate-500 dark:text-slate-400"
                      }`}
                    >
                      ({aba.total})
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {provedoresFiltrados.map((provedor) => {
              const msgZap = encodeURIComponent(
                `Olá! Preciso de ajuda com deploy e infraestrutura na ${provedor.nome} para o meu projeto.`
              );
              return (
                <article
                  key={provedor.id}
                  className="rounded-2xl p-5 sm:p-6 bg-slate-50/80 dark:bg-[#080d1c] border border-slate-200/90 dark:border-white/[0.08] hover:border-primary-500/40 dark:hover:border-primary-400/35 transition-colors flex flex-col justify-between gap-4"
                >
                  <div className="space-y-3.5">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <h3 className="text-[16px] sm:text-[17px] font-heading font-bold text-slate-900 dark:text-white leading-snug">
                          {provedor.nome}
                        </h3>
                        <p className="text-[12px] font-medium text-primary-700 dark:text-primary-400 mt-0.5">
                          {provedor.subtitulo}
                        </p>
                      </div>
                      <span className="inline-flex items-center px-2.5 py-0.5 rounded-md bg-white dark:bg-white/[0.05] border border-slate-200/90 dark:border-white/10 text-[10.5px] font-semibold text-slate-700 dark:text-slate-300 shrink-0">
                        {provedor.badge}
                      </span>
                    </div>

                    <p className="text-[13px] text-slate-600 dark:text-slate-300 leading-[1.7] text-justify hyphens-auto">
                      <strong className="font-semibold text-slate-900 dark:text-white">
                        Ideal para:{" "}
                      </strong>
                      {provedor.melhorPara}
                    </p>

                    <div>
                      <span className="block text-[10.5px] font-semibold uppercase tracking-[0.12em] text-slate-500 dark:text-slate-400 mb-2">
                        Serviços & Recursos que Configuramos
                      </span>
                      <div className="flex flex-wrap gap-1.5">
                        {provedor.recursos.map((recurso) => (
                          <span
                            key={recurso}
                            className="px-2.5 py-1 rounded-lg bg-white dark:bg-white/[0.04] border border-slate-200/80 dark:border-white/[0.08] text-[11px] font-mono text-slate-700 dark:text-slate-200"
                          >
                            {recurso}
                          </span>
                        ))}
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
                      <div className="px-3 py-2 rounded-xl bg-white dark:bg-white/[0.03] border border-slate-200/80 dark:border-white/[0.07]">
                        <span className="block text-[10px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                          Modelo de Custo
                        </span>
                        <span className="text-[12px] font-semibold text-slate-800 dark:text-slate-200">
                          {provedor.perfilCusto}
                        </span>
                      </div>
                      <div className="px-3 py-2 rounded-xl bg-white dark:bg-white/[0.03] border border-slate-200/80 dark:border-white/[0.07]">
                        <span className="block text-[10px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                          Prazo Médio de Setup
                        </span>
                        <span className="text-[12px] font-semibold text-emerald-700 dark:text-emerald-400">
                          {provedor.tempoMedioDeploy}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="pt-3.5 border-t border-slate-200/80 dark:border-white/[0.06] flex flex-wrap items-center justify-between gap-2.5">
                    <Link
                      href={`/contato?servico=deploy-devops-infraestrutura-nuvem&provedor=${encodeURIComponent(
                        provedor.nome
                      )}`}
                      className="text-[12.5px] font-semibold text-primary-700 dark:text-primary-400 hover:underline"
                    >
                      Agendar Deploy na {provedor.nome.split(" ")[0]} →
                    </Link>

                    <a
                      href={`https://wa.me/5566984130316?text=${msgZap}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-600/10 hover:bg-emerald-600/20 border border-emerald-600/25 text-[11.5px] font-semibold text-emerald-700 dark:text-emerald-300 transition-colors"
                    >
                      <IconeWhatsApp className="w-3.5 h-3.5" />
                      <span>Orçar no WhatsApp</span>
                    </a>
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      </section>

      {/* BLOCO 2: GUIA INTERATIVO — QUAL NUVEM ESCOLHER PARA O SEU CENÁRIO */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="rounded-2xl p-6 sm:p-8 bg-white dark:bg-[#080d1c] border border-slate-200/90 dark:border-white/[0.09] shadow-xs space-y-6">
          <div className="max-w-3xl space-y-1.5">
            <span className="inline-block text-[11px] font-semibold uppercase tracking-[0.14em] text-emerald-700 dark:text-emerald-400">
              Recomendador Técnico de Infraestrutura
            </span>
            <h2 className="text-xl sm:text-2xl font-heading font-bold tracking-tight text-slate-900 dark:text-white leading-snug">
              Não sabe qual provedor escolher? Selecione seu cenário atual
            </h2>
            <p className="text-[13px] sm:text-[13.5px] text-slate-600 dark:text-slate-300 leading-[1.7] text-justify hyphens-auto">
              Escolha abaixo o perfil mais próximo da sua necessidade para ver a arquitetura recomendada pelos nossos engenheiros — evitando pagar caro demais em nuvem superdimensionada ou sofrer com quedas em servidor fraco.
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Lista de Cenários */}
            <div className="lg:col-span-5 space-y-2">
              {CENARIOS_DECISAO.map((cenario) => {
                const ativo = cenario.id === cenarioSelecionado.id;
                return (
                  <button
                    key={cenario.id}
                    type="button"
                    onClick={() => setCenarioAtivo(cenario.id)}
                    className={`w-full text-left p-3.5 rounded-xl border transition-all ${
                      ativo
                        ? "bg-primary-600/[0.08] dark:bg-primary-500/[0.14] border-primary-500/50 shadow-xs"
                        : "bg-slate-50/70 dark:bg-white/[0.02] border-slate-200/80 dark:border-white/[0.07] hover:border-slate-300 dark:hover:border-white/20"
                    }`}
                  >
                    <div className="text-[13px] font-heading font-bold text-slate-900 dark:text-white leading-snug">
                      {cenario.titulo}
                    </div>
                    <p className="text-[12px] text-slate-600 dark:text-slate-400 mt-1 leading-relaxed">
                      {cenario.resumo}
                    </p>
                  </button>
                );
              })}
            </div>

            {/* Painel da Recomendação */}
            <div className="lg:col-span-7 rounded-2xl p-5 sm:p-6 bg-slate-50 dark:bg-[#050915] border border-slate-200/90 dark:border-white/[0.08] space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-200/80 dark:border-white/[0.07]">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-primary-700 dark:text-primary-400">
                  Arquitetura Recomendada
                </span>
                <span className="px-2.5 py-0.5 rounded-md bg-emerald-500/10 border border-emerald-500/25 text-[11px] font-semibold text-emerald-700 dark:text-emerald-400">
                  {cenarioSelecionado.investimentoInfra}
                </span>
              </div>

              <div className="space-y-1">
                <div className="text-[17px] sm:text-[18px] font-heading font-extrabold text-slate-900 dark:text-white">
                  {cenarioSelecionado.recomendacaoPrincipal}
                </div>
                <div className="text-[12px] text-slate-500 dark:text-slate-400">
                  <strong className="font-semibold text-slate-700 dark:text-slate-300">
                    Alternativa homologada:{" "}
                  </strong>
                  {cenarioSelecionado.alternativa}
                </div>
              </div>

              <p className="text-[13px] text-slate-600 dark:text-slate-300 leading-[1.72] text-justify hyphens-auto">
                {cenarioSelecionado.justificativa}
              </p>

              <div className="space-y-2 pt-1">
                <span className="block text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  O que entregamos neste cenário
                </span>
                <ul className="space-y-2">
                  {cenarioSelecionado.entregaveis.map((item) => (
                    <li
                      key={item}
                      className="flex items-start gap-2 text-[12.5px] sm:text-[13px] text-slate-700 dark:text-slate-200"
                    >
                      <IconeCheck className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="pt-3 flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
                <Link
                  href={`/contato?servico=deploy-devops-infraestrutura-nuvem&cenario=${encodeURIComponent(
                    cenarioSelecionado.titulo
                  )}`}
                  className="btn-primario btn-md !rounded-xl !px-4 !py-2.5 text-xs sm:text-[13px] font-semibold justify-center"
                >
                  <span>Agendar Diagnóstico para Este Cenário →</span>
                </Link>
                <a
                  href={`https://wa.me/5566984130316?text=${encodeURIComponent(
                    `Olá! Selecionei o cenário "${cenarioSelecionado.titulo}" (${cenarioSelecionado.recomendacaoPrincipal}) e quero cotar o deploy/infraestrutura.`
                  )}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn-secundario btn-md !rounded-xl !px-4 !py-2.5 text-xs sm:text-[13px] font-semibold justify-center"
                >
                  <IconeWhatsApp className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                  <span>Tirar Dúvida Agora</span>
                </a>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* BLOCO 3: CHECKLIST PADRÃO DE ENGENHARIA EM TODO DEPLOY */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="max-w-3xl space-y-2 mb-7">
          <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.14em] text-primary-600 dark:text-primary-400">
            <IconeEscudo className="w-3.5 h-3.5" />
            <span>Padrão de Produção Intervia</span>
          </span>
          <h2 className="text-xl sm:text-2xl font-heading font-bold tracking-tight text-slate-900 dark:text-white leading-snug">
            O que você recebe em qualquer deploy — da Hostinger à AWS
          </h2>
          <p className="text-[13px] sm:text-[13.5px] text-slate-600 dark:text-slate-300 leading-[1.72] text-justify hyphens-auto">
            Subir arquivos por FTP sem controle de versão é o principal motivo de sites fora do ar e dados perdidos. Aplicamos engenharia DevSecOps real independente do porte do servidor.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {PILARES_ENTREGA.map((pilar) => (
            <div
              key={pilar.numero}
              className="rounded-2xl p-5 bg-white dark:bg-[#080d1c] border border-slate-200/90 dark:border-white/[0.08] space-y-2"
            >
              <span className="inline-block font-mono text-[11px] font-bold px-2 py-0.5 rounded bg-slate-100 dark:bg-white/[0.06] text-primary-700 dark:text-primary-300">
                Pilar {pilar.numero}
              </span>
              <h3 className="text-[14.5px] font-heading font-bold text-slate-900 dark:text-white leading-snug">
                {pilar.titulo}
              </h3>
              <p className="text-[12.5px] sm:text-[13px] text-slate-600 dark:text-slate-300 leading-[1.7] text-justify hyphens-auto">
                {pilar.descricao}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* BLOCO 4: FAQ DE ALTA CONVERSÃO */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-4">
        <div className="rounded-2xl p-6 sm:p-8 bg-white dark:bg-[#080d1c] border border-slate-200/90 dark:border-white/[0.08] space-y-5">
          <div className="space-y-1">
            <span className="text-[11px] font-semibold uppercase tracking-[0.14em] text-primary-600 dark:text-primary-400">
              Perguntas Frequentes • Transparência Total
            </span>
            <h2 className="text-xl sm:text-2xl font-heading font-bold tracking-tight text-slate-900 dark:text-white">
              Dúvidas comuns antes de contratar seu Deploy ou Migração
            </h2>
          </div>

          <div className="divide-y divide-slate-200/80 dark:divide-white/[0.07]">
            {FAQ_DEVOPS.map((item) => (
              <details key={item.pergunta} className="group py-4 first:pt-1 last:pb-1">
                <summary className="flex items-center justify-between gap-4 cursor-pointer list-none text-[14px] font-heading font-bold text-slate-900 dark:text-white hover:text-primary-700 dark:hover:text-primary-300 transition-colors">
                  <span>{item.pergunta}</span>
                  <span className="text-primary-600 dark:text-primary-400 font-mono text-lg leading-none shrink-0 group-open:rotate-45 transition-transform">
                    +
                  </span>
                </summary>
                <p className="mt-2.5 text-[13px] text-slate-600 dark:text-slate-300 leading-[1.72] text-justify hyphens-auto pr-4">
                  {item.resposta}
                </p>
              </details>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
