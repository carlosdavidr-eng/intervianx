"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { obterUrlApi } from "@/lib/api";
import { sanitizarHtmlEditorial } from "@/lib/html-seguro";

export interface FaqRicoPublico {
  id: number;
  categoria: string;
  pergunta: string;
  respostaCompleta: string;
  midiaTipo: "nenhuma" | "imagem" | "youtube" | "instagram_reels" | "x";
  midiaUrl: string | null;
  imagemPath: string | null;
  ordem: number;
  midiaEmbed?: {
    valido: boolean;
    tipo: string;
    embedUrl: string | null;
    proporcao: string;
  };
}

interface ManifestacaoCriada {
  protocolo: string;
  tipo: string;
  categoria: string;
  prazoSlaEm: string;
  createdAt: string;
  status: string;
  avaliacaoSla?: {
    statusPrazo: string;
    rotulo: string;
    horasRestantes: number;
  };
}

interface ConsultaProtocoloResp {
  protocolo: string;
  tipo: string;
  categoria: string;
  status: string;
  respostaEquipe: string | null;
  respondidoEm: string | null;
  prazoSlaEm: string;
  slaCumprido: boolean | null;
  createdAt: string;
  avaliacaoSla?: {
    statusPrazo: string;
    rotulo: string;
  };
}

type TipoManifestacao = "reclamacao" | "duvida" | "elogio" | "sugestao";

interface ConfigTipoManifestacao {
  id: TipoManifestacao;
  rotulo: string;
  subtitulo: string;
  corAtiva: string;
  corBadge: string;
  avisoContexto: string;
  motivos: string[];
  labelDescricao: string;
  placeholderDescricao: string;
  labelAnexo: string;
  textoBotao: string;
}

const CONFIG_POR_TIPO: Record<TipoManifestacao, ConfigTipoManifestacao> = {
  reclamacao: {
    id: "reclamacao",
    rotulo: "Reclamação",
    subtitulo: "Relatar problema técnico, cobrança ou atendimento",
    corAtiva:
      "border-[#E40521] bg-[#E40521]/[0.06] text-[#E40521] ring-2 ring-[#E40521]/15 shadow-sm",
    corBadge: "bg-[#E40521]/10 text-[#E40521]",
    avisoContexto:
      "Sua reclamação recebe protocolo prioritário com SLA oficial de até 24 horas úteis (segunda a sexta, exceto feriados). Para 2ª via ou desbloqueio imediato, use também o Portal SAC acima.",
    motivos: [
      "Sem conexão / Queda total",
      "Lentidão ou velocidade abaixo do contratado",
      "Instabilidade no Wi-Fi / Alcance do roteador",
      "Latência alta (Ping) / Jogos online",
      "Cobrança, fatura ou pagamento indevido",
      "Atraso ou problema na instalação / visita técnica",
      "Qualidade do atendimento / Suporte técnico",
      "Cancelamento ou mudança de endereço",
      "Outros",
    ],
    labelDescricao: "Descreva o problema ocorrido *",
    placeholderDescricao:
      "Conte-nos o que aconteceu, quando começou e se a luz LOS da ONU está piscando vermelho ou se já testou no cabo/Wi-Fi 5GHz...",
    labelAnexo: "Anexar print do teste de velocidade, foto da ONU ou fatura (Opcional)",
    textoBotao: "Registrar Reclamação e Gerar Protocolo",
  },
  duvida: {
    id: "duvida",
    rotulo: "Dúvida",
    subtitulo: "Planos, cobertura, Wi-Fi 6G, faturas ou rural",
    corAtiva:
      "border-[#0086CD] bg-[#0086CD]/[0.07] text-[#0086CD] ring-2 ring-[#0086CD]/15 shadow-sm",
    corBadge: "bg-[#0086CD]/10 text-[#0086CD]",
    avisoContexto:
      "Nossa equipe comercial e técnica esclarece sua dúvida em até 24 horas úteis. Você também pode conferir respostas imediatas no nosso FAQ completo logo abaixo!",
    motivos: [
      "Dúvidas sobre planos (Fibra Ultra, InterviaTV, HBO Max, Rádio/Rural)",
      "Cobertura Fibra Óptica ou Zona Rural (Chácaras e Fazendas)",
      "2ª via de fatura, PIX, Nota Fiscal ou Auto Desbloqueio",
      "Instalação, roteador Wi-Fi 6G em comodato ou mudança de endereço",
      "Upgrade ou troca de velocidade do plano atual",
      "Contratos SCM / Anatel e privacidade LGPD",
      "Outros",
    ],
    labelDescricao: "Qual é a sua dúvida? *",
    placeholderDescricao:
      "Escreva sua pergunta com detalhes (ex.: bairro ou fazenda, plano de interesse, ativação do InterviaTV/HBO Max)...",
    labelAnexo: "Anexar print ou comprovante para agilizar a resposta (Opcional)",
    textoBotao: "Enviar Dúvida e Gerar Protocolo",
  },
  elogio: {
    id: "elogio",
    rotulo: "Elogio",
    subtitulo: "Reconhecer nossa equipe ou serviço prestado",
    corAtiva:
      "border-emerald-600 bg-emerald-50/90 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 ring-2 ring-emerald-500/15 shadow-sm",
    corBadge: "bg-emerald-100 text-emerald-700",
    avisoContexto:
      "Ficamos muito felizes com seu reconhecimento! Seu elogio é compartilhado diretamente com o colaborador, a equipe técnica e a diretoria da Intervia.",
    motivos: [
      "Elogio ao Atendimento Comercial / WhatsApp",
      "Elogio ao Suporte Técnico",
      "Elogio à Equipe de Instalação / Visita Técnica",
      "Elogio à Velocidade e Estabilidade da Fibra / Wi-Fi 6G",
      "Elogio ao InterviaTV / HBO Max",
      "Elogio ao Atendimento na Zona Rural / Agronegócio",
      "Outros",
    ],
    labelDescricao: "Conte-nos o que você mais gostou *",
    placeholderDescricao:
      "Se lembrar, cite o nome de quem atendeu você ou o técnico que realizou a visita para fazermos o reconhecimento!",
    labelAnexo: "Anexar foto ou print (Opcional)",
    textoBotao: "Enviar Elogio para a Equipe Intervia",
  },
  sugestao: {
    id: "sugestao",
    rotulo: "Sugestão",
    subtitulo: "Propor melhorias, novos bairros ou recursos",
    corAtiva:
      "border-[#283583] bg-[#283583]/[0.07] dark:bg-[#88D1F5]/15 text-[#283583] dark:text-[#88D1F5] ring-2 ring-[#283583]/15 shadow-sm",
    corBadge: "bg-[#283583]/10 text-[#283583]",
    avisoContexto:
      "Suas sugestões ajudam a Intervia a evoluir nossa rede, expandir a cobertura no Vale do Araguaia e criar novos benefícios para os assinantes.",
    motivos: [
      "Expansão de Fibra Óptica para meu bairro ou zona rural",
      "Novos planos, velocidades ou benefícios (InterviaTV / Streaming)",
      "Melhoria no Portal SAC / Aplicativos e Autoatendimento",
      "Melhoria no Atendimento ou Suporte Técnico",
      "Sugestão para Empresas / Link Dedicado",
      "Outros",
    ],
    labelDescricao: "Compartilhe sua sugestão de melhoria *",
    placeholderDescricao:
      "Conte sua ideia com detalhes — se for expansão de rede, informe o bairro, condomínio ou região rural...",
    labelAnexo: "Anexar referência ou imagem (Opcional)",
    textoBotao: "Enviar Sugestão e Gerar Protocolo",
  },
};

const ORDEM_TIPOS: TipoManifestacao[] = ["reclamacao", "duvida", "elogio", "sugestao"];

const CIDADES_REGIAO = [
  "Barra do Garças - MT",
  "Pontal do Araguaia - MT",
  "Aragarças - GO",
  "Araguaiana - MT",
  "General Carneiro - MT",
  "Campinápolis - MT",
  "Nova Xavantina - MT",
];

function formatarDataHoraBr(iso?: string | null): string {
  if (!iso) return "--";
  try {
    return new Date(iso).toLocaleString("pt-BR", {
      timeZone: "America/Sao_Paulo",
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  } catch {
    return iso;
  }
}

function resolverMidiaSrc(caminho: string | null, urlApi: string): string {
  if (!caminho) return "";
  if (caminho.startsWith("http://") || caminho.startsWith("https://")) return caminho;
  if (caminho.startsWith("/uploads/")) {
    return `${urlApi.replace(/\/api\/?$/, "")}${caminho}`;
  }
  return caminho;
}

function iconeTipo(id: TipoManifestacao) {
  switch (id) {
    case "reclamacao":
      return (
        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z" />
        </svg>
      );
    case "duvida":
      return (
        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8.228 9c.549-1.165 2.03-2 3.772-2 2.21 0 4 1.343 4 3 0 1.4-1.278 2.575-3.006 2.907-.542.104-.994.54-.994 1.093m0 3h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
        </svg>
      );
    case "elogio":
      return (
        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M14 10h4.764a2 2 0 011.789 2.894l-3.5 7A2 2 0 0115.263 21h-4.017c-.163 0-.326-.02-.485-.06L7 20m7-10V5a2 2 0 00-2-2h-.095c-.5 0-.905.405-.905.905 0 .714-.211 1.412-.608 2.006L7 11v9m7-10h-2M7 20H5a2 2 0 01-2-2v-6a2 2 0 012-2h2.5" />
        </svg>
      );
    case "sugestao":
      return (
        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z" />
        </svg>
      );
  }
}

export function SacPosVendaPublico({ faqsIniciais }: { faqsIniciais: FaqRicoPublico[] }) {
  const urlApi = useMemo(() => obterUrlApi(), []);

  // Estado do Formulário Dinâmico por Tipo
  const [tipo, setTipo] = useState<TipoManifestacao>("reclamacao");
  const configAtual = CONFIG_POR_TIPO[tipo];
  const [categoria, setCategoria] = useState<string>(CONFIG_POR_TIPO.reclamacao.motivos[0]);
  const [categoriaOutro, setCategoriaOutro] = useState<string>("");
  const [nomeCliente, setNomeCliente] = useState<string>("");
  const [telefone, setTelefone] = useState<string>("");
  const [email, setEmail] = useState<string>("");
  const [documento, setDocumento] = useState<string>("");
  const [cidadeBairro, setCidadeBairro] = useState<string>("Barra do Garças - MT • ");
  const [descricao, setDescricao] = useState<string>("");
  const [anexoPath, setAnexoPath] = useState<string | null>(null);
  const [enviandoAnexo, setEnviandoAnexo] = useState(false);
  const [enviandoForm, setEnviandoForm] = useState(false);
  const [erroForm, setErroForm] = useState<string | null>(null);
  const [protocoloGerado, setProtocoloGerado] = useState<ManifestacaoCriada | null>(null);
  const [copiadoProt, setCopiadoProt] = useState(false);

  // Consulta de Protocolo
  const [buscaProtocolo, setBuscaProtocolo] = useState("");
  const [consultandoProt, setConsultandoProt] = useState(false);
  const [erroProt, setErroProt] = useState<string | null>(null);
  const [resultadoProt, setResultadoProt] = useState<ConsultaProtocoloResp | null>(null);

  // FAQ Rico
  const [buscaFaq, setBuscaFaq] = useState("");
  const [categoriaFaq, setCategoriaFaq] = useState("todas");
  const [faqAbertoId, setFaqAbertoId] = useState<number | null>(faqsIniciais[0]?.id ?? null);
  const [lightboxImg, setLightboxImg] = useState<{ src: string; alt: string } | null>(null);

  function selecionarTipo(novoTipo: TipoManifestacao) {
    setTipo(novoTipo);
    setCategoria(CONFIG_POR_TIPO[novoTipo].motivos[0]);
    setCategoriaOutro("");
    setErroForm(null);
  }

  const categoriasFaq = useMemo(() => {
    const set = new Set<string>();
    for (const f of faqsIniciais) set.add(f.categoria);
    return Array.from(set);
  }, [faqsIniciais]);

  const faqsFiltrados = useMemo(() => {
    const q = buscaFaq.trim().toLowerCase();
    return faqsIniciais.filter((item) => {
      if (categoriaFaq !== "todas" && item.categoria !== categoriaFaq) return false;
      if (q) {
        const alvo = `${item.pergunta} ${item.respostaCompleta} ${item.categoria}`.toLowerCase();
        if (!alvo.includes(q)) return false;
      }
      return true;
    });
  }, [faqsIniciais, buscaFaq, categoriaFaq]);

  async function handleUploadAnexo(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setErroForm(null);
    setEnviandoAnexo(true);
    try {
      const fd = new FormData();
      fd.append("arquivo", file);
      const res = await fetch(`${urlApi}/sac/anexo`, { method: "POST", body: fd });
      const json = await res.json();
      if (!res.ok || !json?.sucesso) {
        throw new Error(json?.erro?.mensagem || "Falha ao enviar anexo.");
      }
      setAnexoPath(json.dados.caminho);
    } catch (err) {
      setErroForm(err instanceof Error ? err.message : "Erro ao enviar anexo.");
    } finally {
      setEnviandoAnexo(false);
    }
  }

  async function handleEnviarManifestacao(e: React.FormEvent) {
    e.preventDefault();
    setErroForm(null);
    setEnviandoForm(true);
    try {
      const res = await fetch(`${urlApi}/sac/manifestacoes`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          tipo,
          categoria,
          categoriaOutro: categoria === "Outros" ? categoriaOutro : null,
          nomeCliente,
          telefone,
          email,
          documento: documento.trim() || null,
          cidadeBairro,
          descricao,
          anexoPath,
        }),
      });
      const json = await res.json();
      if (!res.ok || !json?.sucesso) {
        throw new Error(json?.erro?.mensagem || "Verifique os campos obrigatórios e tente novamente.");
      }
      setProtocoloGerado(json.dados);
      setNomeCliente("");
      setTelefone("");
      setEmail("");
      setDocumento("");
      setDescricao("");
      setCategoriaOutro("");
      setAnexoPath(null);
    } catch (err) {
      setErroForm(err instanceof Error ? err.message : "Erro ao registrar manifestação.");
    } finally {
      setEnviandoForm(false);
    }
  }

  async function handleConsultarProtocolo(e: React.FormEvent) {
    e.preventDefault();
    setErroProt(null);
    setResultadoProt(null);
    if (!buscaProtocolo.trim()) return;
    setConsultandoProt(true);
    try {
      const res = await fetch(`${urlApi}/sac/protocolo/${encodeURIComponent(buscaProtocolo.trim())}`);
      const json = await res.json();
      if (!res.ok || !json?.sucesso) {
        throw new Error(json?.erro?.mensagem || "Protocolo não encontrado.");
      }
      setResultadoProt(json.dados);
    } catch (err) {
      setErroProt(err instanceof Error ? err.message : "Erro ao consultar protocolo.");
    } finally {
      setConsultandoProt(false);
    }
  }

  const inputBase =
    "w-full rounded-2xl border border-slate-300/90 dark:border-slate-700 bg-[#F8FAFC] dark:bg-[#070B19] px-4 py-3 text-sm text-[#283583] dark:text-white placeholder:text-slate-400 transition-all focus:bg-white dark:focus:bg-[#0E152B] focus:outline-none focus:border-[#283583] focus:ring-4 focus:ring-[#283583]/10";

  return (
    <div className="space-y-0">
      {/* 1. HERO BENTO ASSIMÉTRICO — INTERVIA UI 2026 (MESMO PADRÃO PREMIUM DE ZONA RURAL & ASSINAR) */}
      <section className="relative overflow-hidden bg-gradient-to-br from-[#13224A] via-[#283583] to-[#005B94] text-white py-14 sm:py-20 px-4">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 right-10 h-80 w-80 rounded-full bg-[#88D1F5]/20 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-24 left-10 h-72 w-72 rounded-full bg-[#E40521]/20 blur-3xl"
        />

        <div className="relative mx-auto max-w-7xl grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-center">
          {/* Esquerda (7 cols): Apresentação + Selos */}
          <div className="lg:col-span-7 space-y-5">
            <span className="inline-flex items-center gap-2 rounded-full bg-white/10 border border-white/20 px-4 py-1.5 text-xs font-bold uppercase tracking-wider text-[#88D1F5]">
              <span className="h-2 w-2 rounded-full bg-emerald-400 animate-pulse" />
              SAC • Pós-Venda • Ouvidoria Intervia
            </span>
            <h1 className="text-3xl sm:text-5xl font-bold text-white leading-[1.12] tracking-tight">
              SAC — Dúvidas, Reclamações, Elogios e Sugestões
            </h1>
            <p className="text-base sm:text-lg text-white/90 leading-relaxed max-w-2xl">
              Atendimento transparente e humanizado no Vale do Araguaia. Resolva faturas e chamados em segundos no
              portal oficial do SAC ou registre sua manifestação abaixo com{" "}
              <strong className="text-white">protocolo único e SLA de 24 horas úteis</strong>.
            </p>

            {/* 3 Pills de Confiança */}
            <div className="pt-1 flex flex-wrap gap-2.5 text-xs font-semibold">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 border border-white/15 px-3.5 py-1.5 text-white">
                <span className="text-[#88D1F5]">✓</span> SLA 24h Úteis (Escala 5×7)
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 border border-white/15 px-3.5 py-1.5 text-white">
                <span className="text-[#88D1F5]">✓</span> Protocolo Auditado
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 border border-white/15 px-3.5 py-1.5 text-white">
                <span className="text-[#88D1F5]">✓</span> 4,90/5 Satisfação Regional
              </span>
            </div>
          </div>

          {/* Direita (5 cols): CARD DE MÁXIMO DESTAQUE PARA O PORTAL EXTERNO DO SAC */}
          <div className="lg:col-span-5">
            <div className="rounded-3xl bg-white text-[#4A4A49] p-6 sm:p-7 shadow-2xl border border-white/40 space-y-4">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-[#E40521]/10 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-[#E40521]">
                  ● Portal Oficial 24h
                </span>
                <span className="text-[11px] font-mono font-bold text-[#0086CD]">sac.intervia.net.br/sac</span>
              </div>

              <div>
                <h2 className="text-xl sm:text-2xl font-bold text-[#283583] leading-snug">
                  Área do Cliente / SAC
                </h2>
                <p className="mt-1.5 text-xs sm:text-sm text-[#4A4A49] leading-relaxed">
                  Emitir <strong>2ª via de Faturas</strong>, <strong>Notas Fiscais</strong>,{" "}
                  <strong>Auto Desbloqueio</strong> e <strong>Abrir Chamados Técnicos</strong>.
                </p>
              </div>

              <div className="grid grid-cols-2 gap-2 text-[11px] font-bold text-[#283583]">
                <div className="rounded-xl bg-[#F8FAFC] border border-slate-200/80 px-3 py-2">
                  2ª Via &amp; PIX Instantâneo
                </div>
                <div className="rounded-xl bg-[#F8FAFC] border border-slate-200/80 px-3 py-2">
                  Notas Fiscais (PDF)
                </div>
                <div className="rounded-xl bg-[#F8FAFC] border border-slate-200/80 px-3 py-2">
                  Auto Desbloqueio
                </div>
                <div className="rounded-xl bg-[#F8FAFC] border border-slate-200/80 px-3 py-2">
                  Chamados Técnicos
                </div>
              </div>

              <a
                href="https://sac.intervia.net.br/sac"
                target="_blank"
                rel="noopener noreferrer"
                className="w-full inline-flex items-center justify-center gap-2 rounded-full bg-[#E40521] hover:bg-[#c5041c] hover:-translate-y-0.5 active:scale-[0.98] px-6 py-3.5 text-sm sm:text-base font-bold text-white shadow-lg shadow-[#E40521]/25 transition-all"
              >
                Acessar Portal SAC Agora ↗
              </a>

              <a
                href="#formulario-pos-venda"
                className="block text-center text-xs font-bold text-[#283583] hover:text-[#0086CD] transition-colors"
              >
                Ou registre uma manifestação no Pós-Venda abaixo ↓
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* 2. FORMULÁRIO DINÂMICO DE PÓS-VENDA / OUVIDORIA + BENTO LATERAL */}
      <section
        id="formulario-pos-venda"
        className="scroll-mt-28 mx-auto max-w-7xl px-4 sm:px-6 py-14 sm:py-18"
      >
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Coluna Principal (8 cols): Formulário UI/UX Pro Max */}
          <div className="lg:col-span-8 rounded-3xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-[#0E152B] p-6 sm:p-9 shadow-xl shadow-slate-200/40 dark:shadow-none">
            <div className="flex flex-wrap items-start justify-between gap-4 pb-6 border-b border-slate-100 dark:border-slate-800">
              <div>
                <span className="inline-flex items-center rounded-full bg-[#283583]/10 dark:bg-[#88D1F5]/15 px-3.5 py-1 text-xs font-bold uppercase tracking-wider text-[#283583] dark:text-[#88D1F5]">
                  Central de Pós-Venda &amp; Ouvidoria
                </span>
                <h2 className="mt-2.5 text-2xl sm:text-3xl font-bold text-[#283583] dark:text-white tracking-tight">
                  Como podemos ajudar você hoje?
                </h2>
                <p className="mt-1 text-sm text-[#4A4A49] dark:text-slate-300">
                  Selecione o tipo de manifestação para carregar as opções específicas do seu atendimento.
                </p>
              </div>
              <span className={`rounded-full px-3.5 py-1 text-xs font-bold ${configAtual.corBadge}`}>
                {configAtual.rotulo}
              </span>
            </div>

            {protocoloGerado ? (
              <div className="mt-6 rounded-3xl border-2 border-emerald-500/40 bg-emerald-50/70 dark:bg-emerald-500/10 p-6 sm:p-8 space-y-5">
                <div className="inline-flex items-center gap-2 rounded-full bg-emerald-600 text-white px-4 py-1 text-xs font-bold uppercase">
                  ✓ Manifestação Registrada com Sucesso
                </div>
                <div>
                  <div className="text-xs font-bold uppercase tracking-wider text-slate-500">
                    Número do seu Protocolo Oficial
                  </div>
                  <div className="mt-1 font-mono text-3xl font-bold text-[#283583] dark:text-emerald-300">
                    {protocoloGerado.protocolo}
                  </div>
                </div>
                <p className="text-sm text-[#4A4A49] dark:text-slate-200 leading-relaxed">
                  Sua solicitação em <strong>{protocoloGerado.categoria}</strong> foi registrada na Central de
                  Pós-Venda da Intervia. Você pode acompanhar a resposta oficial usando o campo{" "}
                  <strong>Consultar Protocolo</strong> ao lado.
                </p>
                <div className="rounded-2xl bg-white dark:bg-[#070B19] border border-emerald-200 dark:border-emerald-500/30 p-4 grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                  <div>
                    <span className="text-slate-500 block">Recebido em:</span>
                    <strong className="text-[#283583] dark:text-white text-sm">
                      {formatarDataHoraBr(protocoloGerado.createdAt)}
                    </strong>
                  </div>
                  <div>
                    <span className="text-slate-500 block">Prazo máximo SLA (24h úteis):</span>
                    <strong className="text-[#E40521] text-sm">
                      {formatarDataHoraBr(protocoloGerado.prazoSlaEm)}
                    </strong>
                  </div>
                </div>
                <div className="flex flex-wrap gap-3 pt-1">
                  <button
                    type="button"
                    onClick={() => {
                      navigator.clipboard?.writeText(protocoloGerado.protocolo).catch(() => {});
                      setCopiadoProt(true);
                      setTimeout(() => setCopiadoProt(false), 2000);
                    }}
                    className="rounded-full bg-[#283583] hover:bg-[#1e2866] px-6 py-2.5 text-xs sm:text-sm font-bold text-white transition-colors"
                  >
                    {copiadoProt ? "Protocolo Copiado ✓" : "Copiar Protocolo"}
                  </button>
                  <button
                    type="button"
                    onClick={() => setProtocoloGerado(null)}
                    className="rounded-full border border-[#283583]/30 px-6 py-2.5 text-xs sm:text-sm font-bold text-[#283583] dark:text-[#88D1F5]"
                  >
                    Registrar Nova Manifestação
                  </button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleEnviarManifestacao} className="mt-6 space-y-6">
                {/* 1. SELETOR VISUAL DE 4 CARDS INTERATIVOS (MUDA TODO O FORMULÁRIO) */}
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-[#283583] dark:text-[#88D1F5] mb-3">
                    1. Escolha o Tipo de Manifestação *
                  </label>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                    {ORDEM_TIPOS.map((idTipo) => {
                      const cfg = CONFIG_POR_TIPO[idTipo];
                      const ativo = tipo === idTipo;
                      return (
                        <button
                          key={idTipo}
                          type="button"
                          onClick={() => selecionarTipo(idTipo)}
                          className={`group rounded-2xl border-2 p-3.5 text-left transition-all duration-200 hover:-translate-y-0.5 ${
                            ativo
                              ? cfg.corAtiva
                              : "border-slate-200 dark:border-slate-800 bg-[#F8FAFC] dark:bg-[#070B19] text-[#4A4A49] dark:text-slate-300 hover:border-[#283583]/40"
                          }`}
                        >
                          <div className="flex items-center justify-between">
                            <span className={ativo ? "" : "text-[#283583] dark:text-[#88D1F5]"}>
                              {iconeTipo(idTipo)}
                            </span>
                            {ativo && (
                              <span className="h-2 w-2 rounded-full bg-current" />
                            )}
                          </div>
                          <div className="mt-2.5 text-sm font-bold leading-tight">{cfg.rotulo}</div>
                          <div className="mt-1 text-[11px] opacity-80 leading-snug line-clamp-2">
                            {cfg.subtitulo}
                          </div>
                        </button>
                      );
                    })}
                  </div>

                  {/* Faixa contextual dinâmica conforme o tipo selecionado */}
                  <div className="mt-3 rounded-2xl bg-[#F8FAFC] dark:bg-[#070B19] border border-slate-200/80 dark:border-slate-800 px-4 py-3 text-xs text-[#4A4A49] dark:text-slate-300 leading-relaxed">
                    <strong className="text-[#283583] dark:text-[#88D1F5]">{configAtual.rotulo}:</strong>{" "}
                    {configAtual.avisoContexto}
                  </div>
                </div>

                {/* 2. MOTIVO / ASSUNTO DINÂMICO POR TIPO */}
                <div>
                  <label
                    htmlFor="sac-categoria"
                    className="block text-xs font-bold uppercase tracking-wider text-[#283583] dark:text-[#88D1F5] mb-1.5"
                  >
                    2. Motivo / Assunto ({configAtual.rotulo}) *
                  </label>
                  <select
                    id="sac-categoria"
                    value={categoria}
                    onChange={(e) => setCategoria(e.target.value)}
                    required
                    className={inputBase}
                  >
                    {configAtual.motivos.map((m) => (
                      <option key={m} value={m}>
                        {m}
                      </option>
                    ))}
                  </select>
                </div>

                {categoria === "Outros" && (
                  <div>
                    <label
                      htmlFor="sac-outro"
                      className="block text-xs font-bold uppercase tracking-wider text-[#283583] dark:text-[#88D1F5] mb-1.5"
                    >
                      Especifique o Assunto *
                    </label>
                    <input
                      id="sac-outro"
                      type="text"
                      required
                      value={categoriaOutro}
                      onChange={(e) => setCategoriaOutro(e.target.value)}
                      placeholder={`Descreva o assunto da sua ${configAtual.rotulo.toLowerCase()}...`}
                      className={inputBase}
                    />
                  </div>
                )}

                {/* 3. DADOS DO CLIENTE */}
                <div className="pt-2 border-t border-slate-100 dark:border-slate-800 space-y-4">
                  <div className="text-xs font-bold uppercase tracking-wider text-[#283583] dark:text-[#88D1F5]">
                    3. Seus Dados para Retorno
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label htmlFor="sac-nome" className="block text-xs font-bold text-[#4A4A49] dark:text-slate-300 mb-1.5">
                        Nome Completo *
                      </label>
                      <input
                        id="sac-nome"
                        type="text"
                        required
                        value={nomeCliente}
                        onChange={(e) => setNomeCliente(e.target.value)}
                        placeholder="Ex.: João da Silva"
                        className={inputBase}
                      />
                    </div>
                    <div>
                      <label htmlFor="sac-telefone" className="block text-xs font-bold text-[#4A4A49] dark:text-slate-300 mb-1.5">
                        Telefone / WhatsApp *
                      </label>
                      <input
                        id="sac-telefone"
                        type="tel"
                        required
                        value={telefone}
                        onChange={(e) => setTelefone(e.target.value)}
                        placeholder="(66) 9 9999-9999"
                        className={inputBase}
                      />
                    </div>
                    <div>
                      <label htmlFor="sac-email" className="block text-xs font-bold text-[#4A4A49] dark:text-slate-300 mb-1.5">
                        E-mail para Retorno *
                      </label>
                      <input
                        id="sac-email"
                        type="email"
                        required
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="seuemail@exemplo.com"
                        className={inputBase}
                      />
                    </div>
                    <div>
                      <label htmlFor="sac-doc" className="block text-xs font-bold text-[#4A4A49] dark:text-slate-300 mb-1.5">
                        CPF ou CNPJ (Opcional)
                      </label>
                      <input
                        id="sac-doc"
                        type="text"
                        value={documento}
                        onChange={(e) => setDocumento(e.target.value)}
                        placeholder="Somente números ou formatado"
                        className={inputBase}
                      />
                    </div>
                  </div>

                  <div>
                    <label htmlFor="sac-cidade" className="block text-xs font-bold text-[#4A4A49] dark:text-slate-300 mb-1.5">
                      Cidade e Bairro / Região *
                    </label>
                    <input
                      id="sac-cidade"
                      list="cidades-intervia"
                      type="text"
                      required
                      value={cidadeBairro}
                      onChange={(e) => setCidadeBairro(e.target.value)}
                      placeholder="Ex.: Barra do Garças - MT • Jardim Ouro Fino"
                      className={inputBase}
                    />
                    <datalist id="cidades-intervia">
                      {CIDADES_REGIAO.map((c) => (
                        <option key={c} value={`${c} • `} />
                      ))}
                    </datalist>
                  </div>
                </div>

                {/* 4. DESCRIÇÃO DINÂMICA + ANEXO */}
                <div className="space-y-4">
                  <div>
                    <label htmlFor="sac-descricao" className="block text-xs font-bold uppercase tracking-wider text-[#283583] dark:text-[#88D1F5] mb-1.5">
                      4. {configAtual.labelDescricao}
                    </label>
                    <textarea
                      id="sac-descricao"
                      required
                      rows={4}
                      minLength={10}
                      value={descricao}
                      onChange={(e) => setDescricao(e.target.value)}
                      placeholder={configAtual.placeholderDescricao}
                      className={inputBase}
                    />
                  </div>

                  <div className="rounded-2xl border border-dashed border-slate-300 dark:border-slate-700 bg-[#F8FAFC] dark:bg-[#070B19] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div>
                      <div className="text-xs font-bold text-[#283583] dark:text-white">
                        {configAtual.labelAnexo}
                      </div>
                      <div className="text-[11px] text-slate-500 mt-0.5">
                        PNG, JPG, WebP ou PDF (máx. 5 MB • validado por segurança).
                      </div>
                      {anexoPath && (
                        <div className="mt-1 text-xs font-bold text-emerald-600">
                          ✓ Arquivo anexado com segurança
                        </div>
                      )}
                    </div>
                    <label className="cursor-pointer rounded-full bg-[#283583] hover:bg-[#1e2866] px-4 py-2 text-xs font-bold text-white text-center shrink-0 transition-colors">
                      {enviandoAnexo ? "Enviando..." : anexoPath ? "Trocar Arquivo" : "Selecionar Arquivo"}
                      <input
                        type="file"
                        accept=".png,.jpg,.jpeg,.webp,.pdf"
                        onChange={handleUploadAnexo}
                        className="hidden"
                      />
                    </label>
                  </div>
                </div>

                {erroForm && (
                  <div className="rounded-2xl bg-red-50 dark:bg-red-500/15 border border-red-200 dark:border-red-500/30 p-3.5 text-xs font-semibold text-[#E40521]">
                    {erroForm}
                  </div>
                )}

                <button
                  type="submit"
                  disabled={enviandoForm || enviandoAnexo}
                  className="w-full rounded-full bg-[#283583] hover:bg-[#1e2866] hover:-translate-y-0.5 active:scale-[0.99] disabled:opacity-60 py-4 text-sm sm:text-base font-bold text-white shadow-lg shadow-[#283583]/20 transition-all"
                >
                  {enviandoForm ? "Gerando Protocolo..." : configAtual.textoBotao}
                </button>
              </form>
            )}
          </div>

          {/* Coluna Lateral Bento (4 cols): Consulta Protocolo + Garantia SLA + Canais Diretos */}
          <div className="lg:col-span-4 space-y-5">
            {/* Card 1: Consultar Protocolo */}
            <div className="rounded-3xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-[#0E152B] p-6 shadow-sm space-y-4">
              <div>
                <span className="inline-flex items-center rounded-full bg-[#0086CD]/10 text-[#0086CD] dark:text-[#88D1F5] px-3 py-0.5 text-[10px] font-bold uppercase tracking-wider">
                  Acompanhamento Online
                </span>
                <h3 className="mt-2 text-lg font-bold text-[#283583] dark:text-white">
                  Consultar Protocolo
                </h3>
                <p className="mt-1 text-xs text-[#4A4A49] dark:text-slate-300">
                  Informe o número recebido (ex.: <code className="font-mono font-bold text-[#283583] dark:text-[#88D1F5]">IB-2026-123456</code>).
                </p>
              </div>

              <form onSubmit={handleConsultarProtocolo} className="flex gap-2">
                <input
                  type="text"
                  value={buscaProtocolo}
                  onChange={(e) => setBuscaProtocolo(e.target.value.toUpperCase())}
                  placeholder="IB-2026-000000"
                  className="flex-1 min-w-0 rounded-xl border border-slate-300 dark:border-slate-700 bg-[#F8FAFC] dark:bg-[#070B19] px-3.5 py-2.5 text-xs font-mono font-bold text-[#283583] dark:text-white focus:outline-none focus:border-[#283583]"
                />
                <button
                  type="submit"
                  disabled={consultandoProt}
                  className="rounded-xl bg-[#283583] hover:bg-[#1e2866] px-4 py-2.5 text-xs font-bold text-white shrink-0 transition-colors"
                >
                  {consultandoProt ? "..." : "Buscar"}
                </button>
              </form>

              {erroProt && <p className="text-xs font-semibold text-[#E40521]">{erroProt}</p>}

              {resultadoProt && (
                <div className="rounded-2xl bg-[#F8FAFC] dark:bg-[#070B19] border border-slate-200 dark:border-slate-800 p-4 space-y-2 text-xs">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono font-bold text-[#283583] dark:text-white">
                      {resultadoProt.protocolo}
                    </span>
                    <span className="rounded-full bg-[#283583]/10 text-[#283583] dark:text-[#88D1F5] px-2.5 py-0.5 text-[10px] font-bold uppercase">
                      {resultadoProt.status.replace("_", " ")}
                    </span>
                  </div>
                  <div className="text-slate-600 dark:text-slate-300">
                    <strong>Assunto:</strong> {resultadoProt.categoria}
                  </div>
                  <div className="text-slate-500">
                    <strong>Prazo SLA:</strong> {formatarDataHoraBr(resultadoProt.prazoSlaEm)}
                  </div>
                  {resultadoProt.respostaEquipe ? (
                    <div className="pt-2.5 border-t border-slate-200 dark:border-slate-800">
                      <div className="font-bold text-emerald-700 dark:text-emerald-400 mb-1">
                        Resposta Oficial Intervia:
                      </div>
                      <p className="text-[#4A4A49] dark:text-slate-200 whitespace-pre-line leading-relaxed">
                        {resultadoProt.respostaEquipe}
                      </p>
                    </div>
                  ) : (
                    <p className="text-slate-500 italic">
                      Em análise pela nossa Central de Pós-Venda.
                    </p>
                  )}
                </div>
              )}
            </div>

            {/* Card 2: Regra SLA 24h Úteis */}
            <div className="rounded-3xl bg-gradient-to-br from-[#283583] to-[#1B2660] text-white p-6 shadow-md space-y-3">
              <div className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-[#88D1F5]">
                Compromisso de Atendimento
              </div>
              <h3 className="text-lg font-bold text-white">SLA Oficial de 24h Úteis</h3>
              <p className="text-xs text-white/85 leading-relaxed">
                Todas as manifestações registradas seguem a <strong>escala 5×7</strong> (segunda a sexta-feira),
                desconsiderando finais de semana e feriados oficiais. Envios feitos fora de dias úteis iniciam a
                contagem no próximo dia útil.
              </p>
            </div>

            {/* Card 3: Canais Diretos Padrão Intervia UI 2026 */}
            <div className="rounded-3xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-[#0E152B] p-6 shadow-sm space-y-3">
              <h3 className="text-base font-bold text-[#283583] dark:text-white">Canais Diretos Intervia</h3>
              <div className="space-y-2.5 text-xs">
                <a
                  href="https://wa.me/5566984130316"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center justify-between rounded-2xl bg-[#F8FAFC] dark:bg-[#070B19] border border-slate-200/80 dark:border-slate-800 p-3.5 hover:border-[#283583]/40 transition-colors"
                >
                  <div>
                    <div className="text-[10px] font-bold uppercase text-slate-500">WhatsApp Oficial</div>
                    <div className="font-bold text-[#283583] dark:text-white text-sm">(66) 9 8413-0316</div>
                  </div>
                  <span className="rounded-full bg-emerald-50 text-emerald-700 px-2.5 py-1 text-[10px] font-bold">
                    Rápido ↗
                  </span>
                </a>
                <div className="rounded-2xl bg-[#F8FAFC] dark:bg-[#070B19] border border-slate-200/80 dark:border-slate-800 p-3.5">
                  <div className="text-[10px] font-bold uppercase text-slate-500">Central Telefônica</div>
                  <div className="font-bold text-[#283583] dark:text-white text-sm">
                    (66) 3402-4100 · (66) 9 9680-8161
                  </div>
                </div>
                <div className="rounded-2xl bg-[#F8FAFC] dark:bg-[#070B19] border border-slate-200/80 dark:border-slate-800 p-3.5">
                  <div className="text-[10px] font-bold uppercase text-slate-500">E-mail / Ouvidoria</div>
                  <div className="font-bold text-[#283583] dark:text-white text-sm">adm@intervia.net.br</div>
                </div>
              </div>

              <div className="pt-2 flex flex-wrap gap-2 text-xs">
                <Link
                  href="/teste-de-velocidade"
                  className="rounded-full border border-[#283583]/25 bg-[#F8FAFC] dark:bg-[#070B19] px-3.5 py-1.5 font-bold text-[#283583] dark:text-[#88D1F5] hover:bg-[#283583] hover:text-white transition-colors"
                >
                  Teste de Velocidade →
                </Link>
                <Link
                  href="/scm-anatel"
                  className="rounded-full border border-[#283583]/25 bg-[#F8FAFC] dark:bg-[#070B19] px-3.5 py-1.5 font-bold text-[#283583] dark:text-[#88D1F5] hover:bg-[#283583] hover:text-white transition-colors"
                >
                  Transparência Anatel →
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 3. FAQ COMPLETO E MINUCIOSO (TEXTO + IMAGEM COM LIGHTBOX + VÍDEO SEGURO) */}
      <section
        id="faq-completo"
        className="bg-[#F8FAFC] dark:bg-[#0B1021] border-t border-slate-200/80 dark:border-slate-800 py-14 sm:py-20 px-4"
      >
        <div className="mx-auto max-w-7xl space-y-8">
          <div className="text-center max-w-2xl mx-auto">
            <span className="inline-flex items-center rounded-full bg-[#283583]/10 dark:bg-[#88D1F5]/15 px-4 py-1 text-xs font-bold uppercase tracking-wider text-[#283583] dark:text-[#88D1F5]">
              Central de Ajuda Completa • Guia Passo a Passo
            </span>
            <h2 className="mt-2.5 text-3xl sm:text-4xl font-bold text-[#283583] dark:text-white tracking-tight">
              Perguntas Frequentes (FAQ)
            </h2>
            <p className="mt-2 text-sm sm:text-base text-[#4A4A49] dark:text-slate-300">
              Respostas minuciosas com passo a passo, imagens ilustrativas e vídeos explicativos sobre faturas, Wi-Fi
              6G, InterviaTV, HBO Max e Internet Rural.
            </p>
          </div>

          <div className="rounded-3xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-[#0E152B] p-4 sm:p-5 shadow-sm space-y-4">
            <input
              type="search"
              value={buscaFaq}
              onChange={(e) => setBuscaFaq(e.target.value)}
              placeholder="Pesquisar no FAQ (ex.: 2ª via, PIX, Wi-Fi 6G, HBO Max, luz LOS, fazenda)..."
              aria-label="Pesquisar no FAQ"
              className="w-full rounded-full border border-slate-300 dark:border-slate-700 bg-[#F8FAFC] dark:bg-[#070B19] px-5 py-3 text-sm text-[#283583] dark:text-white placeholder:text-slate-400 focus:bg-white focus:outline-none focus:border-[#283583]"
            />

            <div className="flex items-center gap-2 overflow-x-auto pb-1">
              <button
                type="button"
                onClick={() => setCategoriaFaq("todas")}
                className={`shrink-0 rounded-full px-4 py-2 text-xs font-bold transition-all border ${
                  categoriaFaq === "todas"
                    ? "bg-[#283583] text-white border-[#283583]"
                    : "bg-[#F8FAFC] dark:bg-[#070B19] text-[#283583] dark:text-slate-200 border-slate-200 dark:border-slate-700 hover:border-[#283583]"
                }`}
              >
                Todas ({faqsIniciais.length})
              </button>
              {categoriasFaq.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setCategoriaFaq(cat)}
                  className={`shrink-0 rounded-full px-4 py-2 text-xs font-bold transition-all border ${
                    categoriaFaq === cat
                      ? "bg-[#283583] text-white border-[#283583]"
                      : "bg-[#F8FAFC] dark:bg-[#070B19] text-[#283583] dark:text-slate-200 border-slate-200 dark:border-slate-700 hover:border-[#283583]"
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-3">
            {faqsFiltrados.length === 0 ? (
              <div className="rounded-3xl border border-dashed border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0E152B] p-10 text-center text-sm text-slate-500">
                Nenhuma pergunta encontrada para essa busca. Use o formulário acima para falar com nossa equipe!
              </div>
            ) : (
              faqsFiltrados.map((item) => {
                const aberto = faqAbertoId === item.id;
                const imgSrc =
                  item.midiaTipo === "imagem" && item.imagemPath
                    ? resolverMidiaSrc(item.imagemPath, urlApi)
                    : null;
                const embed = item.midiaEmbed;

                return (
                  <article
                    key={item.id}
                    className={`rounded-3xl border bg-white dark:bg-[#0E152B] overflow-hidden transition-all ${
                      aberto
                        ? "border-[#283583]/40 shadow-md"
                        : "border-slate-200/90 dark:border-slate-800 shadow-sm hover:border-[#283583]/30"
                    }`}
                  >
                    <button
                      type="button"
                      aria-expanded={aberto}
                      onClick={() => setFaqAbertoId(aberto ? null : item.id)}
                      className="w-full px-6 py-5 text-left flex items-center justify-between gap-4"
                    >
                      <div>
                        <span className="inline-flex flex-wrap items-center gap-2 text-[10px] font-bold uppercase tracking-wider text-[#0086CD] dark:text-[#88D1F5]">
                          <span>{item.categoria}</span>
                          {item.midiaTipo !== "nenhuma" && (
                            <span className="rounded-full bg-[#283583]/10 dark:bg-[#88D1F5]/15 px-2.5 py-0.5 text-[#283583] dark:text-[#88D1F5]">
                              {item.midiaTipo === "imagem"
                                ? "Com Imagem"
                                : item.midiaTipo === "youtube"
                                ? "Vídeo YouTube"
                                : item.midiaTipo === "instagram_reels"
                                ? "Reels"
                                : "Vídeo X"}
                            </span>
                          )}
                        </span>
                        <h3 className="mt-1 text-base sm:text-lg font-bold text-[#283583] dark:text-white">
                          {item.pergunta}
                        </h3>
                      </div>
                      <span className="h-8 w-8 rounded-full bg-[#F8FAFC] dark:bg-[#070B19] border border-slate-200 dark:border-slate-700 flex items-center justify-center text-lg font-bold text-[#283583] dark:text-[#88D1F5] shrink-0">
                        {aberto ? "−" : "+"}
                      </span>
                    </button>

                    {aberto && (
                      <div className="px-6 pb-6 pt-4 border-t border-slate-100 dark:border-slate-800 space-y-5">
                        <div
                          className="space-y-2.5 text-sm sm:text-base text-[#4A4A49] dark:text-slate-300 leading-relaxed [&_ul]:list-disc [&_ul]:pl-5 [&_ol]:list-decimal [&_ol]:pl-5 [&_a]:text-[#0086CD] [&_a]:underline [&_strong]:font-bold"
                          dangerouslySetInnerHTML={{ __html: sanitizarHtmlEditorial(item.respostaCompleta) }}
                        />

                        {imgSrc && (
                          <div className="pt-1">
                            <button
                              type="button"
                              onClick={() => setLightboxImg({ src: imgSrc, alt: item.pergunta })}
                              className="group relative block max-w-md rounded-2xl overflow-hidden border border-slate-200 dark:border-slate-700 shadow-sm"
                            >
                              <img
                                src={imgSrc}
                                alt={item.pergunta}
                                loading="lazy"
                                className="w-full h-auto max-h-72 object-cover group-hover:scale-[1.02] transition-transform"
                              />
                              <span className="absolute bottom-2.5 right-2.5 rounded-full bg-[#283583]/90 text-white px-3 py-1 text-[11px] font-bold shadow">
                                Ampliar imagem 🔍
                              </span>
                            </button>
                          </div>
                        )}

                        {item.midiaTipo === "youtube" && embed?.valido && embed.embedUrl && (
                          <div className="max-w-2xl aspect-video rounded-2xl overflow-hidden border border-slate-200 dark:border-slate-700 shadow-sm bg-black">
                            <iframe
                              src={embed.embedUrl}
                              title={item.pergunta}
                              loading="lazy"
                              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                              allowFullScreen
                              className="w-full h-full border-0"
                            />
                          </div>
                        )}

                        {item.midiaTipo === "instagram_reels" && embed?.valido && embed.embedUrl && (
                          <div className="max-w-[340px] aspect-[9/16] rounded-2xl overflow-hidden border border-slate-200 dark:border-slate-700 shadow-sm bg-white">
                            <iframe
                              src={embed.embedUrl}
                              title={item.pergunta}
                              loading="lazy"
                              allowFullScreen
                              className="w-full h-full border-0"
                            />
                          </div>
                        )}

                        {item.midiaTipo === "x" && embed?.valido && embed.embedUrl && (
                          <div className="max-w-xl rounded-2xl overflow-hidden border border-slate-200 dark:border-slate-700 bg-white">
                            <iframe
                              src={embed.embedUrl}
                              title={item.pergunta}
                              loading="lazy"
                              className="w-full h-[420px] border-0"
                            />
                          </div>
                        )}
                      </div>
                    )}
                  </article>
                );
              })
            )}
          </div>
        </div>
      </section>

      {lightboxImg && (
        <div
          role="dialog"
          aria-modal="true"
          onClick={() => setLightboxImg(null)}
          className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative max-w-4xl w-full bg-white dark:bg-[#0E152B] rounded-3xl overflow-hidden shadow-2xl"
          >
            <button
              type="button"
              onClick={() => setLightboxImg(null)}
              aria-label="Fechar imagem"
              className="absolute top-3 right-3 h-9 w-9 rounded-full bg-[#283583] text-white font-bold flex items-center justify-center shadow"
            >
              ✕
            </button>
            <img
              src={lightboxImg.src}
              alt={lightboxImg.alt}
              className="w-full max-h-[82vh] object-contain bg-[#F8FAFC] dark:bg-[#070B19]"
            />
            <div className="px-5 py-3 text-xs font-bold text-[#283583] dark:text-white">
              {lightboxImg.alt}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
