"use client";

import React, { useRef, useState } from "react";
import Link from "next/link";
import { obterUrlApi } from "@/lib/api";

interface FaturaItem {
  id: number;
  competencia: string;
  mesRef: string;
  codigoFatura: string;
  valor: number;
  vencimento: string;
  dataPagamento: string | null;
  status: "paga" | "em_aberto" | "em_atraso" | string;
  linhaDigitavel: string;
  codigoPixCopiaCola: string;
  qrCodeDataUrl: string;
  planoNome: string;
  velocidadeMbps: number;
  enderecoInstalacao: string | null;
}

interface ChamadoItem {
  id: number;
  protocolo: string;
  tipo: string;
  categoria: string;
  descricao: string;
  prioridade: string;
  status: string;
  respostaEquipe?: string | null;
  auditado: boolean;
  criadoEm: string;
}

interface DadosPainelAssinante {
  assinante: {
    documento: string;
    documentoFormatado: string;
    nome: string;
    planoNome: string;
    velocidadeMbps: number;
    enderecoInstalacao: string;
    statusConexao: string;
    email: string;
    telefone: string;
  };
  faturas: FaturaItem[];
  chamados: ChamadoItem[];
}

type AbaPortal = "inicio" | "faturas" | "segunda-via" | "reparo" | "ouvidoria";

function formatarDocumento(v: string): string {
  const d = v.replace(/\D/g, "").slice(0, 14);
  if (d.length <= 11) {
    return d
      .replace(/^(\d{3})(\d)/, "$1.$2")
      .replace(/^(\d{3})\.(\d{3})(\d)/, "$1.$2.$3")
      .replace(/\.(\d{3})(\d)/, ".$1-$2");
  }
  return d
    .replace(/^(\d{2})(\d)/, "$1.$2")
    .replace(/^(\d{2})\.(\d{3})(\d)/, "$1.$2.$3")
    .replace(/\.(\d{3})(\d)/, ".$1/$2")
    .replace(/(\d{4})(\d)/, "$1-$2");
}

function formatarMoeda(v: number): string {
  return v.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
}

function formatarDataBr(iso: string): string {
  try {
    return new Date(iso).toLocaleDateString("pt-BR", { timeZone: "UTC" });
  } catch {
    return iso;
  }
}

export function MinhaInterviaApp() {
  const [painel, setPainel] = useState<DadosPainelAssinante | null>(null);
  const [modoAcessoRapido, setModoAcessoRapido] = useState(false);
  const [modalLoginAberto, setModalLoginAberto] = useState(false);
  const [cpfInput, setCpfInput] = useState("");
  const [carregando, setCarregando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const [aba, setAba] = useState<AbaPortal>("inicio");
  const [faturaSelecionadaIdx, setFaturaSelecionadaIdx] = useState<number>(0);
  const [copiadoMsg, setCopiadoMsg] = useState<string | null>(null);
  const [avisoTopoVisivel, setAvisoTopoVisivel] = useState(true);
  const pdfIframeRef = useRef<HTMLIFrameElement>(null);

  // Formulários de Reparo e Ouvidoria (Auditada)
  const [categoriaChamado, setCategoriaChamado] = useState("Sem conexão / Luz LOS vermelha");
  const [descricaoChamado, setDescricaoChamado] = useState("");
  const [whatsappChamado, setWhatsappChamado] = useState("");
  const [prioridadeChamado, setPrioridadeChamado] = useState<"normal" | "alta" | "urgente">("normal");
  const [enviandoChamado, setEnviandoChamado] = useState(false);
  const [feedbackChamado, setFeedbackChamado] = useState<{ tipo: "ok" | "erro"; texto: string } | null>(null);

  async function autenticar(documento: string, rapido: boolean) {
    setErro(null);
    const limpo = documento.replace(/\D/g, "");
    if (limpo.length !== 11 && limpo.length !== 14) {
      setErro("Informe um CPF (11 dígitos) ou CNPJ (14 dígitos) válido.");
      return;
    }

    setCarregando(true);
    try {
      const endpoint = rapido ? "/assinante/acesso-rapido" : "/assinante/login";
      const res = await fetch(`${obterUrlApi()}${endpoint}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ cpfCnpj: limpo }),
      });
      const json = await res.json();
      if (!res.ok || !json?.sucesso || !json?.dados) {
        setErro(json?.erro?.mensagem || "CPF/CNPJ não encontrado.");
        return;
      }

      const dados: DadosPainelAssinante = json.dados;
      setPainel(dados);
      setModoAcessoRapido(rapido);
      setModalLoginAberto(false);
      setFaturaSelecionadaIdx(Math.max(0, dados.faturas.length - 1));
      setAba(rapido ? "faturas" : "inicio");
    } catch {
      setErro("Não foi possível conectar ao servidor do SAC - Dúvidas e Reclamações.");
    } finally {
      setCarregando(false);
    }
  }

  function copiarTexto(texto: string, rotulo: string) {
    if (typeof navigator !== "undefined" && navigator.clipboard) {
      navigator.clipboard.writeText(texto).catch(() => {});
    }
    setCopiadoMsg(`${rotulo} copiado com sucesso!`);
    setTimeout(() => setCopiadoMsg(null), 3000);
  }

  async function handleAbrirChamado(e: React.FormEvent, tipo: "reparo" | "ouvidoria" | "desbloqueio") {
    e.preventDefault();
    if (!painel) return;
    setFeedbackChamado(null);
    setEnviandoChamado(true);
    try {
      const res = await fetch(`${obterUrlApi()}/assinante/chamados`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          cpfCnpj: painel.assinante.documento,
          nomeAssinante: painel.assinante.nome,
          contatoWhatsapp: whatsappChamado || painel.assinante.telefone,
          tipo,
          categoria:
            tipo === "desbloqueio"
              ? "Desbloqueio em Confiança (72h)"
              : categoriaChamado,
          descricao:
            tipo === "desbloqueio"
              ? "Solicitação de desbloqueio em confiança pela Minha Intervia enquanto o pagamento da fatura é compensado."
              : descricaoChamado,
          prioridade: tipo === "ouvidoria" ? "alta" : prioridadeChamado,
        }),
      });
      const json = await res.json();
      if (!res.ok || !json?.sucesso) {
        setFeedbackChamado({ tipo: "erro", texto: json?.erro?.mensagem || "Erro ao registrar solicitação." });
        return;
      }

      const novoChamado: ChamadoItem = json.dados;
      setPainel((prev) => (prev ? { ...prev, chamados: [novoChamado, ...prev.chamados] } : prev));
      setDescricaoChamado("");
      setFeedbackChamado({
        tipo: "ok",
        texto: `Registrado e auditado com sucesso! Protocolo oficial: ${novoChamado.protocolo}.`,
      });
    } catch {
      setFeedbackChamado({ tipo: "erro", texto: "Falha de comunicação ao abrir protocolo." });
    } finally {
      setEnviandoChamado(false);
    }
  }

  function sair() {
    setPainel(null);
    setModoAcessoRapido(false);
    setAba("inicio");
    setErro(null);
    setFeedbackChamado(null);
  }

  // ============================================================================
  // TELA 1: ACESSO RÁPIDO (NÃO LOGADO — INSPIRADO EM MINHA CLARO ACESSO RÁPIDO)
  // ============================================================================
  if (!painel) {
    return (
      <div className="flex-1 bg-[#F8FAFC] dark:bg-[#070B19]">
        {/* Hero Azul Intervia (#283583) */}
        <section className="bg-gradient-to-r from-[#1A235C] via-[#283583] to-[#1D3E8A] text-white py-12 sm:py-16 px-4">
          <div className="mx-auto max-w-6xl grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            <div className="lg:col-span-7 space-y-3">
              <span className="inline-flex items-center gap-2 rounded-full bg-white/10 border border-white/20 px-3.5 py-1 text-xs font-bold uppercase tracking-wider text-[#88D1F5]">
                Minha Intervia • Autoatendimento 24h
              </span>
              <h1 className="text-3xl sm:text-4xl lg:text-5xl font-bold text-white leading-tight">
                Entrar na Minha Intervia
              </h1>
              <p className="text-base sm:text-lg text-white/90 max-w-xl">
                Gerencie sua conta, consulte faturas e Pix, emita 2ª via, solicite reparo técnico e registre demandas na
                ouvidoria com protocolo auditado.
              </p>
              <p className="pt-1 text-sm font-semibold text-[#88D1F5] flex items-center gap-2">
                <span>📱 Acesso rápido com seu CPF ou CNPJ</span>
              </p>
            </div>

            <div className="lg:col-span-5 flex flex-col gap-3">
              <button
                type="button"
                onClick={() => setModalLoginAberto(true)}
                className="w-full rounded-full bg-white hover:bg-[#F8FAFC] px-6 py-3.5 text-base font-bold text-[#283583] shadow-lg transition-all"
              >
                Entrar na Minha Intervia
              </button>
              <Link
                href="/servicos"
                className="w-full text-center rounded-full border border-white/50 hover:bg-white/10 px-6 py-3.5 text-sm sm:text-base font-semibold text-white transition-all"
              >
                Ainda não é cliente? Conheça a Intervia
              </Link>
            </div>
          </div>
        </section>

        {/* Card Principal: Consulte sem login + Outros Assuntos */}
        <section className="mx-auto max-w-6xl px-4 -mt-8 pb-16 relative z-10">
          <div className="rounded-3xl border border-[#BDBCBC]/70 dark:border-slate-800 bg-white dark:bg-[#0E152B] p-6 sm:p-8 shadow-xl grid grid-cols-1 lg:grid-cols-12 gap-8">
            {/* Esquerda: Consulte sem login */}
            <div className="lg:col-span-5 rounded-2xl bg-[#F8FAFC] dark:bg-[#070B19] border border-[#BDBCBC]/60 dark:border-slate-800 p-6 flex flex-col justify-between">
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-[#0086CD] dark:text-[#88D1F5]">
                  Ou se preferir:
                </p>
                <h2 className="mt-1 text-xl font-bold text-[#283583] dark:text-white">Consulte sem login</h2>
                <p className="mt-1.5 text-sm text-[#4A4A49] dark:text-slate-300">
                  Veja sua fatura, QR Code PIX e 2ª via digitando apenas o CPF ou CNPJ do titular.
                </p>

                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    autenticar(cpfInput, true);
                  }}
                  className="mt-5 flex gap-2"
                >
                  <input
                    type="text"
                    inputMode="numeric"
                    value={cpfInput}
                    onChange={(e) => setCpfInput(formatarDocumento(e.target.value))}
                    placeholder="CPF ou CNPJ (ex.: 111.222.333-44)"
                    aria-label="CPF ou CNPJ para consulta rápida"
                    className="flex-1 rounded-xl border border-[#BDBCBC] dark:border-slate-700 bg-white dark:bg-[#0E152B] px-3.5 py-3 text-sm text-[#283583] dark:text-white focus:outline-none focus:border-[#283583]"
                  />
                  <button
                    type="submit"
                    disabled={carregando}
                    aria-label="Consultar fatura"
                    className="rounded-xl bg-[#E40521] hover:bg-[#c5041c] disabled:opacity-60 px-5 py-3 text-white font-bold text-base transition-colors"
                  >
                    {carregando ? "..." : "→"}
                  </button>
                </form>

                {erro && (
                  <p className="mt-3 text-xs font-semibold text-[#E40521]" role="alert">
                    {erro}
                  </p>
                )}
              </div>

              <div className="mt-5 pt-4 border-t border-[#BDBCBC]/50 dark:border-slate-800 flex items-center justify-between gap-2 text-xs">
                <span className="text-[#4A4A49] dark:text-slate-400">Ambiente de testes local:</span>
                <button
                  type="button"
                  onClick={() => {
                    setCpfInput("111.222.333-44");
                    autenticar("11122233344", false);
                  }}
                  className="font-bold text-[#283583] dark:text-[#88D1F5] hover:underline"
                >
                  Testar com CPF Demo →
                </button>
              </div>
            </div>

            {/* Direita: Outros Assuntos (3 cards clicáveis) */}
            <div className="lg:col-span-7 flex flex-col justify-between">
              <div>
                <h2 className="text-lg font-bold text-[#283583] dark:text-white mb-4">Outros assuntos</h2>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <button
                    type="button"
                    onClick={() => setModalLoginAberto(true)}
                    className="text-left rounded-2xl border border-[#BDBCBC]/80 dark:border-slate-700 hover:border-[#283583] dark:hover:border-[#88D1F5] bg-white dark:bg-[#070B19] p-5 transition-all hover:shadow-md"
                  >
                    <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-[#E40521]/10 text-[#E40521] font-bold">
                      PIX
                    </span>
                    <h3 className="mt-3 text-base font-bold text-[#283583] dark:text-white">Fatura fácil</h3>
                    <p className="mt-1 text-xs text-[#4A4A49] dark:text-slate-400">
                      Veja detalhes da fatura, QR Code PIX e 2ª via em segundos.
                    </p>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setCpfInput("111.222.333-44");
                      setModalLoginAberto(true);
                    }}
                    className="text-left rounded-2xl border border-[#BDBCBC]/80 dark:border-slate-700 hover:border-[#283583] dark:hover:border-[#88D1F5] bg-white dark:bg-[#070B19] p-5 transition-all hover:shadow-md"
                  >
                    <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-[#283583]/10 dark:bg-[#88D1F5]/15 text-[#283583] dark:text-[#88D1F5] font-bold">
                      🔧
                    </span>
                    <h3 className="mt-3 text-base font-bold text-[#283583] dark:text-white">Solicitar Reparo</h3>
                    <p className="mt-1 text-xs text-[#4A4A49] dark:text-slate-400">
                      Sem sinal, luz LOS vermelha ou Wi-Fi lento? Abra chamado técnico.
                    </p>
                  </button>

                  <button
                    type="button"
                    onClick={() => setModalLoginAberto(true)}
                    className="text-left rounded-2xl border border-[#BDBCBC]/80 dark:border-slate-700 hover:border-[#283583] dark:hover:border-[#88D1F5] bg-white dark:bg-[#070B19] p-5 transition-all hover:shadow-md"
                  >
                    <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-[#0086CD]/10 text-[#0086CD] dark:text-[#88D1F5] font-bold">
                      🛡️
                    </span>
                    <h3 className="mt-3 text-base font-bold text-[#283583] dark:text-white">Ouvidoria &amp; Auditoria</h3>
                    <p className="mt-1 text-xs text-[#4A4A49] dark:text-slate-400">
                      Registre reclamações ou elogios com protocolo Anatel e auditoria.
                    </p>
                  </button>
                </div>
              </div>

              <div className="mt-6 flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-[#283583]/5 dark:bg-[#88D1F5]/10 px-4 py-3 text-xs">
                <span className="text-[#283583] dark:text-slate-200">
                  Atendimento humano direto: <strong>WhatsApp (66) 9 8413-0316</strong> · Ligação <strong>(66) 9 9680-8161</strong>
                </span>
                <Link href="/teste-de-velocidade" className="font-bold text-[#0086CD] dark:text-[#88D1F5] hover:underline">
                  Testar minha velocidade →
                </Link>
              </div>
            </div>
          </div>
        </section>

        {/* MODAL DE LOGIN (INSPIRADO NOS PRINTS 3 E 4) */}
        {modalLoginAberto && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
            <div className="w-full max-w-md rounded-3xl bg-white dark:bg-[#0E152B] border border-[#BDBCBC] dark:border-slate-700 p-6 sm:p-8 shadow-2xl relative">
              <button
                type="button"
                onClick={() => setModalLoginAberto(false)}
                aria-label="Fechar modal de login"
                className="absolute top-4 right-4 h-8 w-8 rounded-full border border-[#BDBCBC] dark:border-slate-700 flex items-center justify-center text-sm text-[#4A4A49] dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                ✕
              </button>

              <p className="text-xs font-bold uppercase tracking-wider text-[#0086CD] dark:text-[#88D1F5]">
                Minha Intervia
              </p>
              <h2 className="mt-1 text-2xl font-bold text-[#283583] dark:text-white">
                Insira seu CPF ou CNPJ para acessar sua conta
              </h2>
              <p className="mt-1.5 text-xs text-[#4A4A49] dark:text-slate-400">
                Consulte faturas, pague com PIX, solicite reparo técnico e acompanhe protocolos auditados.
              </p>

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  autenticar(cpfInput, false);
                }}
                className="mt-5 space-y-3"
              >
                <input
                  type="text"
                  inputMode="numeric"
                  required
                  value={cpfInput}
                  onChange={(e) => setCpfInput(formatarDocumento(e.target.value))}
                  placeholder="CPF ou CNPJ (Demo: 111.222.333-44)"
                  className="w-full rounded-xl border border-[#BDBCBC] dark:border-slate-700 bg-white dark:bg-[#070B19] px-4 py-3 text-sm text-[#283583] dark:text-white focus:outline-none focus:border-[#283583]"
                />
                {erro && (
                  <p className="text-xs font-semibold text-[#E40521]" role="alert">
                    {erro}
                  </p>
                )}
                <button
                  type="submit"
                  disabled={carregando}
                  className="w-full rounded-full bg-[#E40521] hover:bg-[#c5041c] disabled:opacity-60 py-3 text-sm font-bold text-white shadow-md transition-colors"
                >
                  {carregando ? "Entrando..." : "Continuar"}
                </button>
              </form>

              <div className="my-4 flex items-center gap-3 text-xs text-slate-400">
                <span className="h-px flex-1 bg-[#BDBCBC]/60 dark:bg-slate-700" />
                <span>ou</span>
                <span className="h-px flex-1 bg-[#BDBCBC]/60 dark:bg-slate-700" />
              </div>

              <button
                type="button"
                onClick={() => {
                  setCpfInput("111.222.333-44");
                  autenticar("11122233344", false);
                }}
                className="w-full rounded-full border border-[#283583] dark:border-[#88D1F5] py-2.5 text-xs font-bold text-[#283583] dark:text-[#88D1F5] hover:bg-[#283583]/5 transition-colors"
              >
                Entrar com Conta Demonstração (111.222.333-44)
              </button>
            </div>
          </div>
        )}
      </div>
    );
  }

  // ============================================================================
  // ÁREA LOGADA ("MINHA INTERVIA" — PRINTS 5, 6, 7, 8 E 9)
  // ============================================================================
  const faturaAtual = painel.faturas[faturaSelecionadaIdx] || painel.faturas[painel.faturas.length - 1];

  return (
    <div className="flex-1 bg-[#F8FAFC] dark:bg-[#070B19] pb-16">
      {/* Sub-barra da Área Logada (Minha Intervia) */}
      <div className="bg-[#1B2461] text-white border-b border-white/10">
        <div className="mx-auto max-w-6xl px-4 py-3 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2 sm:gap-5 text-xs sm:text-sm">
            <span className="font-bold text-[#88D1F5]">Minha Intervia</span>
            {(
              [
                { id: "inicio", rotulo: "Início" },
                { id: "faturas", rotulo: "Faturas & PIX" },
                { id: "reparo", rotulo: "Reparo Técnico" },
                { id: "ouvidoria", rotulo: "Ouvidoria & Auditoria" },
              ] as const
            ).map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setAba(item.id);
                  setFeedbackChamado(null);
                }}
                className={`px-3 py-1.5 rounded-lg font-semibold transition-colors ${
                  aba === item.id || (aba === "segunda-via" && item.id === "faturas")
                    ? "bg-white/15 text-white"
                    : "text-white/80 hover:text-white hover:bg-white/10"
                }`}
              >
                {item.rotulo}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-3 text-xs">
            <span className="hidden sm:inline text-[#88D1F5] font-semibold">
              {painel.assinante.nome} ({painel.assinante.documentoFormatado})
            </span>
            <button
              type="button"
              onClick={sair}
              className="rounded-lg border border-white/25 px-3 py-1 font-semibold hover:bg-white/10 transition-colors"
            >
              Sair
            </button>
          </div>
        </div>
      </div>

      <div className="mx-auto max-w-6xl px-4 pt-6 space-y-6">
        {copiadoMsg && (
          <div className="rounded-xl bg-emerald-600 text-white px-4 py-2.5 text-sm font-semibold shadow-md">
            ✓ {copiadoMsg}
          </div>
        )}

        {/* Banner de Aviso Institucional (igual Print 5) */}
        {avisoTopoVisivel && aba === "inicio" && (
          <div className="rounded-2xl border border-[#BDBCBC]/70 dark:border-slate-700 bg-white dark:bg-[#0E152B] px-5 py-4 flex flex-wrap items-center justify-between gap-4 shadow-sm">
            <div className="flex items-center gap-3">
              <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[#E40521]/10 text-[#E40521] font-bold">
                !
              </span>
              <div className="text-sm">
                <p className="font-bold text-[#283583] dark:text-white">Transparência Anatel &amp; LGPD</p>
                <p className="text-xs text-[#4A4A49] dark:text-slate-300">
                  Todos os chamados de reparo e reclamações na Ouvidoria geram protocolo oficial RGC e trilha de auditoria.
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <Link
                href="/scm-anatel"
                className="rounded-full bg-[#283583] hover:bg-[#1e2866] px-4 py-1.5 text-xs font-bold text-white"
              >
                Saiba mais
              </Link>
              <button
                type="button"
                onClick={() => setAvisoTopoVisivel(false)}
                aria-label="Fechar aviso"
                className="h-7 w-7 rounded-full border border-[#BDBCBC] dark:border-slate-700 text-xs text-slate-400 hover:text-slate-600"
              >
                ✕
              </button>
            </div>
          </div>
        )}

        {/* ==================== ABA INÍCIO (DASHBOARD — PRINTS 5, 6, 7) ==================== */}
        {aba === "inicio" && (
          <>
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              {/* Card 1: Fatura */}
              <div className="rounded-3xl border border-[#BDBCBC]/70 dark:border-slate-800 bg-white dark:bg-[#0E152B] p-6 flex flex-col justify-between shadow-sm">
                <div>
                  <div className="flex items-center gap-2 text-lg font-bold text-[#283583] dark:text-white">
                    <span className="text-[#E40521]">$</span> Fatura
                  </div>
                  {faturaAtual ? (
                    <div className="mt-4">
                      <p className="text-sm text-[#4A4A49] dark:text-slate-300">{faturaAtual.competencia}</p>
                      <p className="mt-1 text-3xl font-bold text-[#283583] dark:text-white tabular-nums">
                        {formatarMoeda(faturaAtual.valor)}
                      </p>
                      <span
                        className={`mt-2 inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-bold ${
                          faturaAtual.status === "paga"
                            ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-300"
                            : "bg-amber-600 text-white"
                        }`}
                      >
                        {faturaAtual.status === "paga"
                          ? "✓ Paga"
                          : faturaAtual.status === "em_atraso"
                          ? "! Em atraso"
                          : "Em aberto"}
                      </span>
                      <p className="mt-2 text-xs text-[#4A4A49] dark:text-slate-400">
                        Vencimento: {formatarDataBr(faturaAtual.vencimento)}
                      </p>
                    </div>
                  ) : (
                    <p className="mt-4 text-sm text-slate-400">Nenhuma fatura em aberto.</p>
                  )}
                </div>

                <div className="mt-6 grid grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => setAba("faturas")}
                    className="rounded-2xl bg-[#E40521] hover:bg-[#c5041c] p-3.5 text-left text-white font-bold text-xs shadow-sm transition-colors"
                  >
                    <div className="text-base mb-1">❖</div>
                    Pagar com Pix
                  </button>
                  <button
                    type="button"
                    onClick={() => setAba("faturas")}
                    className="rounded-2xl border border-[#BDBCBC] dark:border-slate-700 hover:border-[#283583] p-3.5 text-left text-[#283583] dark:text-white font-bold text-xs transition-colors"
                  >
                    <div className="text-base mb-1">📄</div>
                    Consultar faturas
                  </button>
                </div>
              </div>

              {/* Card 2: Minha Internet Fibra */}
              <div className="rounded-3xl border border-[#BDBCBC]/70 dark:border-slate-800 bg-white dark:bg-[#0E152B] p-6 flex flex-col justify-between shadow-sm">
                <div>
                  <div className="flex items-center gap-2 text-lg font-bold text-[#283583] dark:text-white">
                    <span className="text-[#0086CD] dark:text-[#88D1F5]">📶</span> Minha Internet
                  </div>
                  <p className="mt-3 text-xs text-[#4A4A49] dark:text-slate-400">
                    Plano ativo:{" "}
                    <strong className="text-[#283583] dark:text-[#88D1F5]">{painel.assinante.planoNome}</strong>
                  </p>
                  <p className="mt-3 text-3xl font-bold text-[#283583] dark:text-white">
                    {painel.assinante.velocidadeMbps} <span className="text-lg font-semibold text-[#0086CD] dark:text-[#88D1F5]">MEGA</span>
                  </p>
                  <div className="mt-2 h-2 w-full rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
                    <div className="h-full w-full bg-gradient-to-r from-[#283583] to-[#0086CD]" />
                  </div>
                  <p className="mt-2 text-xs font-semibold text-emerald-600 dark:text-emerald-400">
                    ● {painel.assinante.statusConexao}
                  </p>
                  <p className="mt-1 text-xs text-[#4A4A49] dark:text-slate-400">
                    Instalação: {painel.assinante.enderecoInstalacao}
                  </p>
                </div>

                <div className="mt-6 grid grid-cols-2 gap-3">
                  <Link
                    href="/teste-de-velocidade"
                    className="text-center rounded-full border border-[#283583] dark:border-[#88D1F5] py-2.5 text-xs font-bold text-[#283583] dark:text-[#88D1F5] hover:bg-[#283583]/5"
                  >
                    Testar Velocidade
                  </Link>
                  <button
                    type="button"
                    onClick={() => setAba("reparo")}
                    className="rounded-full bg-[#283583] hover:bg-[#1e2866] py-2.5 text-xs font-bold text-white"
                  >
                    Solicitar Reparo
                  </button>
                </div>
              </div>

              {/* Card 3: Meu Contrato & Recomendações */}
              <div className="rounded-3xl border border-[#BDBCBC]/70 dark:border-slate-800 bg-white dark:bg-[#0E152B] p-6 flex flex-col justify-between shadow-sm space-y-4">
                <div>
                  <div className="flex items-center gap-2 text-lg font-bold text-[#283583] dark:text-white">
                    <span>⚡</span> Recomendações
                  </div>
                  <div className="mt-3 space-y-3">
                    <div className="rounded-2xl border border-[#BDBCBC]/60 dark:border-slate-700 p-4">
                      <p className="text-xs font-bold text-[#283583] dark:text-white">Upgrade para 1 Giga + Wi-Fi 6</p>
                      <p className="mt-1 text-xs text-[#4A4A49] dark:text-slate-400">
                        Máxima velocidade óptica por R$ 169,90/mês com atendimento prioritário.
                      </p>
                      <Link href="/servicos" className="mt-2 inline-block text-xs font-bold text-[#0086CD] dark:text-[#88D1F5] hover:underline">
                        Ver oferta →
                      </Link>
                    </div>
                    <div className="rounded-2xl border border-[#BDBCBC]/60 dark:border-slate-700 p-4">
                      <p className="text-xs font-bold text-[#283583] dark:text-white">Zona Rural &amp; Agronegócio</p>
                      <p className="mt-1 text-xs text-[#4A4A49] dark:text-slate-400">
                        Instalação de pontos via rádio e montagem de torres de acesso para sua fazenda.
                      </p>
                      <Link href="/zona-rural" className="mt-2 inline-block text-xs font-bold text-[#0086CD] dark:text-[#88D1F5] hover:underline">
                        Conhecer soluções →
                      </Link>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Navegação Rápida (igual Print 7) */}
            <div className="rounded-3xl border border-[#BDBCBC]/70 dark:border-slate-800 bg-white dark:bg-[#0E152B] p-6 shadow-sm">
              <h2 className="text-lg font-bold text-[#283583] dark:text-white mb-4">Navegação rápida</h2>
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
                {[
                  { icone: "📄", titulo: "Faturas & PIX", desc: "2ª via e QR Code", acao: () => setAba("faturas") },
                  { icone: "🖨️", titulo: "2ª Via PDF", desc: "Baixar ou imprimir", acao: () => setAba("segunda-via") },
                  {
                    icone: "🔓",
                    titulo: "Desbloqueio",
                    desc: "Liberação em confiança",
                    acao: () => {
                      const fakeEvt = { preventDefault() {} } as React.FormEvent;
                      handleAbrirChamado(fakeEvt, "desbloqueio");
                      setAba("ouvidoria");
                    },
                  },
                  { icone: "🔧", titulo: "Solicitar Reparo", desc: "Suporte técnico fibra", acao: () => setAba("reparo") },
                  { icone: "🛡️", titulo: "Ouvidoria", desc: "Reclamação auditada", acao: () => setAba("ouvidoria") },
                ].map((card) => (
                  <button
                    key={card.titulo}
                    type="button"
                    onClick={card.acao}
                    className="text-left rounded-2xl border border-[#BDBCBC]/70 dark:border-slate-700 hover:border-[#283583] dark:hover:border-[#88D1F5] p-4 transition-all hover:shadow-sm"
                  >
                    <div className="text-xl">{card.icone}</div>
                    <p className="mt-2 text-sm font-bold text-[#283583] dark:text-white">{card.titulo}</p>
                    <p className="mt-0.5 text-[11px] text-[#4A4A49] dark:text-slate-400">{card.desc}</p>
                  </button>
                ))}
                <Link
                  href="/teste-de-velocidade"
                  className="text-left rounded-2xl border border-[#BDBCBC]/70 dark:border-slate-700 hover:border-[#283583] dark:hover:border-[#88D1F5] p-4 transition-all hover:shadow-sm"
                >
                  <div className="text-xl">⚡</div>
                  <p className="mt-2 text-sm font-bold text-[#283583] dark:text-white">Velocidade</p>
                  <p className="mt-0.5 text-[11px] text-[#4A4A49] dark:text-slate-400">Medir Download/Ping</p>
                </Link>
              </div>
            </div>
          </>
        )}

        {/* ==================== ABA FATURAS & PIX (PRINT 8) ==================== */}
        {aba === "faturas" && faturaAtual && (
          <div className="space-y-6">
            {/* Linha do Tempo Mensal Interativa */}
            <div className="rounded-3xl border border-[#BDBCBC]/70 dark:border-slate-800 bg-white dark:bg-[#0E152B] p-6 shadow-sm">
              <p className="text-xs font-bold uppercase tracking-wider text-[#0086CD] dark:text-[#88D1F5] mb-4">
                Selecione o mês da fatura desejada
              </p>
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-3">
                {painel.faturas.map((f, idx) => {
                  const sel = idx === faturaSelecionadaIdx;
                  const atraso = f.status !== "paga";
                  return (
                    <button
                      key={f.id}
                      type="button"
                      onClick={() => setFaturaSelecionadaIdx(idx)}
                      className={`rounded-2xl border p-3.5 text-center transition-all ${
                        sel
                          ? atraso
                            ? "border-amber-600 bg-amber-600 text-white shadow-md"
                            : "border-[#283583] bg-[#283583] text-white shadow-md"
                          : "border-[#BDBCBC]/80 dark:border-slate-700 bg-white dark:bg-[#070B19] hover:border-[#283583]"
                      }`}
                    >
                      <div className={`text-xs font-bold ${sel ? "text-white/90" : "text-[#0086CD] dark:text-[#88D1F5]"}`}>
                        {formatarMoeda(f.valor)}
                      </div>
                      <div className={`mt-1 text-sm font-bold ${sel ? "text-white" : "text-[#283583] dark:text-white"}`}>
                        {f.competencia}
                      </div>
                      <div
                        className={`mt-1 text-[11px] font-semibold ${
                          sel ? "text-white" : atraso ? "text-amber-600" : "text-emerald-600 dark:text-emerald-400"
                        }`}
                      >
                        {f.status === "paga" ? "✓ Paga" : f.status === "em_atraso" ? "! Em atraso" : "Em aberto"}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Detalhe da Fatura + QR Code PIX + Mais Opções */}
            <div className="rounded-3xl border border-[#BDBCBC]/70 dark:border-slate-800 bg-white dark:bg-[#0E152B] p-6 sm:p-8 shadow-sm grid grid-cols-1 lg:grid-cols-12 gap-8">
              <div className="lg:col-span-4 space-y-3">
                <h2 className="text-xl font-bold text-[#283583] dark:text-white">
                  Fatura — {faturaAtual.competencia}
                </h2>
                <p className="text-4xl font-bold text-[#283583] dark:text-white tabular-nums">
                  {formatarMoeda(faturaAtual.valor)}
                </p>
                <span
                  className={`inline-flex rounded-lg px-3 py-1 text-xs font-bold ${
                    faturaAtual.status === "paga"
                      ? "bg-emerald-100 text-emerald-800"
                      : "bg-amber-600 text-white"
                  }`}
                >
                  {faturaAtual.status === "paga" ? "✓ Fatura Paga" : "! Em atraso"}
                </span>
                <p className="text-sm text-[#4A4A49] dark:text-slate-300">
                  Vencimento: <strong>{formatarDataBr(faturaAtual.vencimento)}</strong>
                </p>

                <div className="pt-4 grid grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => setAba("segunda-via")}
                    className="rounded-2xl border border-[#BDBCBC] dark:border-slate-700 hover:border-[#283583] p-3.5 text-left text-xs font-bold text-[#283583] dark:text-white"
                  >
                    <div className="text-base mb-1">📄</div>
                    Segunda via da fatura
                  </button>
                  <button
                    type="button"
                    onClick={() => copiarTexto(faturaAtual.linhaDigitavel, "Código de barras do boleto")}
                    className="rounded-2xl border border-[#BDBCBC] dark:border-slate-700 hover:border-[#283583] p-3.5 text-left text-xs font-bold text-[#283583] dark:text-white"
                  >
                    <div className="text-base mb-1">🧾</div>
                    Copiar código do boleto
                  </button>
                </div>
              </div>

              {/* Centro: QR Code PIX Real */}
              <div className="lg:col-span-4 flex flex-col items-center justify-center rounded-2xl border border-[#BDBCBC]/70 dark:border-slate-700 bg-[#F8FAFC] dark:bg-[#070B19] p-6">
                <h3 className="text-base font-bold text-[#283583] dark:text-white mb-3">Pagar com PIX</h3>
                {faturaAtual.qrCodeDataUrl && (
                  <img
                    src={faturaAtual.qrCodeDataUrl}
                    alt={`QR Code PIX Fatura ${faturaAtual.competencia}`}
                    className="h-44 w-44 rounded-xl bg-white p-2 border border-[#BDBCBC]"
                  />
                )}
                <button
                  type="button"
                  onClick={() => copiarTexto(faturaAtual.codigoPixCopiaCola, "Código PIX Copia e Cola")}
                  className="mt-4 rounded-full border border-[#E40521] text-[#E40521] hover:bg-[#E40521] hover:text-white px-5 py-2 text-xs font-bold transition-colors"
                >
                  Copiar código PIX
                </button>
              </div>

              {/* Direita: Mais opções de pagamento */}
              <div className="lg:col-span-4 space-y-3">
                <h3 className="text-base font-bold text-[#283583] dark:text-white">Mais opções</h3>
                <div className="rounded-2xl border border-[#BDBCBC]/70 dark:border-slate-700 p-4 space-y-2">
                  <p className="text-xs font-bold text-[#283583] dark:text-[#88D1F5]">Linha Digitável (Boleto)</p>
                  <p className="text-[11px] font-mono break-all text-[#4A4A49] dark:text-slate-300">
                    {faturaAtual.linhaDigitavel}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    const fakeEvt = { preventDefault() {} } as React.FormEvent;
                    handleAbrirChamado(fakeEvt, "desbloqueio");
                    setAba("ouvidoria");
                  }}
                  className="w-full rounded-xl bg-[#283583] hover:bg-[#1e2866] py-3 text-xs font-bold text-white transition-colors"
                >
                  Solicitar Desbloqueio em Confiança
                </button>
              </div>
            </div>
          </div>
        )}

        {/* ==================== ABA SEGUNDA VIA — VISUALIZADOR PDF EMBUTIDO (PRINT 9) ==================== */}
        {aba === "segunda-via" && faturaAtual && (
          <div className="space-y-5">
            {/* Breadcrumb */}
            <nav aria-label="Navegação estrutural" className="text-xs text-[#4A4A49] dark:text-slate-400 flex items-center gap-2">
              <button type="button" onClick={() => setAba("inicio")} className="hover:underline">
                Página inicial
              </button>
              <span>›</span>
              <button type="button" onClick={() => setAba("faturas")} className="hover:underline">
                Faturas
              </button>
              <span>›</span>
              <span className="font-bold text-[#E40521]">Segunda via da fatura</span>
            </nav>

            <div>
              <h2 className="text-2xl sm:text-3xl font-bold text-[#283583] dark:text-white">
                Segunda via da fatura
              </h2>
              <p className="mt-1 text-sm text-[#4A4A49] dark:text-slate-300">
                Faça o download ou a impressão da sua fatura ({faturaAtual.competencia} — {faturaAtual.codigoFatura}).
              </p>
            </div>

            {/* 3 Botões Pill iguais ao Print 9 */}
            <div className="flex flex-wrap items-center gap-3 pt-1">
              <button
                type="button"
                onClick={() => setAba("faturas")}
                className="rounded-full bg-[#E40521] hover:bg-[#c5041c] px-6 py-2.5 text-sm font-bold text-white shadow-sm transition-colors"
              >
                Voltar para faturas
              </button>
              <a
                href={`/api/assinante/faturas/${encodeURIComponent(faturaAtual.codigoFatura)}/pdf?download=1`}
                download={`Fatura-Intervia-${faturaAtual.codigoFatura}.pdf`}
                className="inline-flex items-center gap-2 rounded-full border border-[#E40521] text-[#E40521] hover:bg-[#E40521]/5 px-6 py-2.5 text-sm font-semibold transition-colors"
              >
                ↓ Fazer download da fatura
              </a>
              <button
                type="button"
                onClick={() => {
                  try {
                    pdfIframeRef.current?.contentWindow?.focus();
                    pdfIframeRef.current?.contentWindow?.print();
                  } catch {
                    window.open(`/api/assinante/faturas/${encodeURIComponent(faturaAtual.codigoFatura)}/pdf`, "_blank");
                  }
                }}
                className="inline-flex items-center gap-2 rounded-full border border-[#E40521] text-[#E40521] hover:bg-[#E40521]/5 px-6 py-2.5 text-sm font-semibold transition-colors"
              >
                🖨️ Imprimir fatura
              </button>
            </div>

            {/* Visualizador PDF Embutido (igual ao Print 9) */}
            <div className="rounded-2xl border border-[#BDBCBC] dark:border-slate-700 bg-[#323639] overflow-hidden shadow-xl">
              <iframe
                ref={pdfIframeRef}
                title={`Segunda via da fatura ${faturaAtual.codigoFatura}`}
                src={`/api/assinante/faturas/${encodeURIComponent(faturaAtual.codigoFatura)}/pdf`}
                className="w-full h-[780px] border-0"
              />
            </div>
          </div>
        )}

        {/* ==================== ABA REPARO TÉCNICO ==================== */}
        {aba === "reparo" && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <form
              onSubmit={(e) => handleAbrirChamado(e, "reparo")}
              className="lg:col-span-7 rounded-3xl border border-[#BDBCBC]/70 dark:border-slate-800 bg-white dark:bg-[#0E152B] p-6 sm:p-8 space-y-4 shadow-sm"
            >
              <span className="inline-block rounded-full bg-[#283583]/10 dark:bg-[#88D1F5]/15 px-3 py-1 text-xs font-bold text-[#283583] dark:text-[#88D1F5]">
                Suporte Técnico Fibra &amp; Via Rádio
              </span>
              <h2 className="text-2xl font-bold text-[#283583] dark:text-white">Solicitar Reparo Técnico</h2>
              <p className="text-sm text-[#4A4A49] dark:text-slate-300">
                Abra um chamado técnico com protocolo oficial RGC Anatel. Nossa equipe local em Barra do Garças - MT
                analisa seu sinal óptico e agenda visita técnica se necessário.
              </p>

              <div>
                <label className="block text-xs font-bold uppercase text-[#283583] dark:text-[#88D1F5] mb-1.5">
                  Tipo de ocorrência
                </label>
                <select
                  value={categoriaChamado}
                  onChange={(e) => setCategoriaChamado(e.target.value)}
                  className="w-full rounded-xl border border-[#BDBCBC] dark:border-slate-700 bg-white dark:bg-[#070B19] px-3.5 py-2.5 text-sm"
                >
                  <option>Sem conexão / Luz LOS vermelha piscando</option>
                  <option>Internet lenta ou oscilando</option>
                  <option>Problema no Wi-Fi / Troca de senha do roteador</option>
                  <option>Cabo óptico rompido ou conector solto</option>
                  <option>Ajuste em Ponto Via Rádio / Torre de Acesso (Zona Rural)</option>
                  <option>Mudança de endereço ou ponto interno</option>
                </select>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold uppercase text-[#283583] dark:text-[#88D1F5] mb-1.5">
                    WhatsApp para contato
                  </label>
                  <input
                    type="tel"
                    value={whatsappChamado}
                    onChange={(e) => setWhatsappChamado(e.target.value)}
                    placeholder="(66) 9 9999-9999"
                    className="w-full rounded-xl border border-[#BDBCBC] dark:border-slate-700 bg-white dark:bg-[#070B19] px-3.5 py-2.5 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold uppercase text-[#283583] dark:text-[#88D1F5] mb-1.5">
                    Urgência
                  </label>
                  <select
                    value={prioridadeChamado}
                    onChange={(e) => setPrioridadeChamado(e.target.value as "normal" | "alta" | "urgente")}
                    className="w-full rounded-xl border border-[#BDBCBC] dark:border-slate-700 bg-white dark:bg-[#070B19] px-3.5 py-2.5 text-sm"
                  >
                    <option value="normal">Normal</option>
                    <option value="alta">Alta (Oscilação constante)</option>
                    <option value="urgente">Urgente (Totalmente sem internet)</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold uppercase text-[#283583] dark:text-[#88D1F5] mb-1.5">
                  Descreva o que está acontecendo *
                </label>
                <textarea
                  required
                  rows={4}
                  value={descricaoChamado}
                  onChange={(e) => setDescricaoChamado(e.target.value)}
                  placeholder="Ex.: Desde ontem à noite a luz vermelha LOS do aparelho ficou piscando..."
                  className="w-full rounded-xl border border-[#BDBCBC] dark:border-slate-700 bg-white dark:bg-[#070B19] px-3.5 py-2.5 text-sm"
                />
              </div>

              {feedbackChamado && (
                <div
                  className={`rounded-xl p-3.5 text-xs font-bold ${
                    feedbackChamado.tipo === "ok"
                      ? "bg-emerald-50 text-emerald-800 border border-emerald-200"
                      : "bg-red-50 text-[#E40521] border border-red-200"
                  }`}
                >
                  {feedbackChamado.texto}
                </div>
              )}

              <button
                type="submit"
                disabled={enviandoChamado}
                className="rounded-full bg-[#E40521] hover:bg-[#c5041c] disabled:opacity-60 px-7 py-3 text-sm font-bold text-white shadow-sm"
              >
                {enviandoChamado ? "Registrando protocolo..." : "Abrir Chamado de Reparo"}
              </button>
            </form>

            <div className="lg:col-span-5 rounded-3xl border border-[#BDBCBC]/70 dark:border-slate-800 bg-white dark:bg-[#0E152B] p-6 space-y-4 shadow-sm">
              <h3 className="text-base font-bold text-[#283583] dark:text-white">Verificação Rápida antes do Reparo</h3>
              <ul className="space-y-3 text-xs text-[#4A4A49] dark:text-slate-300">
                <li><strong>1. Reinicie a ONU e o Roteador:</strong> tire da tomada por 30 segundos e religue.</li>
                <li><strong>2. Luz LOS Vermelha:</strong> verifique se o cabo fino amarelo/verde da fibra não está dobrado ou solto.</li>
                <li><strong>3. Teste de Velocidade:</strong> use nossa ferramenta oficial em <Link href="/teste-de-velocidade" className="text-[#0086CD] dark:text-[#88D1F5] underline font-semibold">/teste-de-velocidade</Link>.</li>
              </ul>
            </div>
          </div>
        )}

        {/* ==================== ABA OUVIDORIA & RECLAMAÇÕES COM AUDITORIA ==================== */}
        {aba === "ouvidoria" && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <form
              onSubmit={(e) => handleAbrirChamado(e, "ouvidoria")}
              className="lg:col-span-6 rounded-3xl border border-[#BDBCBC]/70 dark:border-slate-800 bg-white dark:bg-[#0E152B] p-6 sm:p-8 space-y-4 shadow-sm"
            >
              <span className="inline-block rounded-full bg-[#E40521]/10 px-3 py-1 text-xs font-bold text-[#E40521]">
                Ouvidoria Oficial • Trilha de Auditoria Imutável
              </span>
              <h2 className="text-2xl font-bold text-[#283583] dark:text-white">
                Registrar Reclamação ou Auditoria
              </h2>
              <p className="text-sm text-[#4A4A49] dark:text-slate-300">
                Sua manifestação é gravada diretamente na trilha de auditoria administrativa da Intervia com número de
                protocolo oficial (RGC Anatel) para análise direta pela diretoria/ouvidoria.
              </p>

              <div>
                <label className="block text-xs font-bold uppercase text-[#283583] dark:text-[#88D1F5] mb-1.5">
                  Assunto da Reclamação / Ouvidoria
                </label>
                <select
                  value={categoriaChamado}
                  onChange={(e) => setCategoriaChamado(e.target.value)}
                  className="w-full rounded-xl border border-[#BDBCBC] dark:border-slate-700 bg-white dark:bg-[#070B19] px-3.5 py-2.5 text-sm"
                >
                  <option>Reclamação de Atendimento</option>
                  <option>Contestação de Fatura / Cobrança Indevida</option>
                  <option>Qualidade do Sinal / Velocidade Abaixo do Contratado</option>
                  <option>Atraso em Instalação ou Visita Técnica</option>
                  <option>Denúncia / Conformidade LGPD / Sugestão</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold uppercase text-[#283583] dark:text-[#88D1F5] mb-1.5">
                  Relato detalhado *
                </label>
                <textarea
                  required
                  rows={4}
                  value={descricaoChamado}
                  onChange={(e) => setDescricaoChamado(e.target.value)}
                  placeholder="Descreva sua reclamação, protocolo anterior ou ocorrência para auditoria..."
                  className="w-full rounded-xl border border-[#BDBCBC] dark:border-slate-700 bg-white dark:bg-[#070B19] px-3.5 py-2.5 text-sm"
                />
              </div>

              {feedbackChamado && (
                <div
                  className={`rounded-xl p-3.5 text-xs font-bold ${
                    feedbackChamado.tipo === "ok"
                      ? "bg-emerald-50 text-emerald-800 border border-emerald-200"
                      : "bg-red-50 text-[#E40521] border border-red-200"
                  }`}
                >
                  {feedbackChamado.texto}
                </div>
              )}

              <button
                type="submit"
                disabled={enviandoChamado}
                className="rounded-full bg-[#E40521] hover:bg-[#c5041c] disabled:opacity-60 px-7 py-3 text-sm font-bold text-white shadow-sm"
              >
                {enviandoChamado ? "Registrando na auditoria..." : "Enviar Reclamação Auditada"}
              </button>
            </form>

            {/* Histórico de Protocolos & Auditoria */}
            <div className="lg:col-span-6 rounded-3xl border border-[#BDBCBC]/70 dark:border-slate-800 bg-white dark:bg-[#0E152B] p-6 space-y-4 shadow-sm">
              <div className="flex items-center justify-between">
                <h3 className="text-base font-bold text-[#283583] dark:text-white">
                  Meus Protocolos ({painel.chamados.length})
                </h3>
                <span className="text-[11px] font-semibold text-emerald-600 dark:text-emerald-400">
                  ● Auditoria Ativa
                </span>
              </div>

              {painel.chamados.length === 0 ? (
                <p className="text-sm text-[#4A4A49] dark:text-slate-400 py-8 text-center">
                  Nenhum reparo ou reclamação registrada ainda. Quando você abrir um protocolo, ele aparecerá aqui com
                  status em tempo real.
                </p>
              ) : (
                <div className="space-y-3 max-h-[420px] overflow-y-auto pr-1">
                  {painel.chamados.map((ch) => (
                    <div
                      key={ch.id}
                      className="rounded-2xl border border-[#BDBCBC]/70 dark:border-slate-700 bg-[#F8FAFC] dark:bg-[#070B19] p-4 space-y-1.5"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono text-xs font-bold text-[#283583] dark:text-[#88D1F5]">
                          {ch.protocolo}
                        </span>
                        <span className="rounded-full bg-[#283583]/10 dark:bg-[#88D1F5]/15 px-2.5 py-0.5 text-[10px] font-bold uppercase text-[#283583] dark:text-[#88D1F5]">
                          {ch.tipo} · {ch.status}
                        </span>
                      </div>
                      <p className="text-xs font-bold text-[#283583] dark:text-white">{ch.categoria}</p>
                      <p className="text-xs text-[#4A4A49] dark:text-slate-300">{ch.descricao}</p>
                      <p className="text-[10px] text-slate-400">
                        Registrado em {new Date(ch.criadoEm).toLocaleString("pt-BR")} · Auditado ✓
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
