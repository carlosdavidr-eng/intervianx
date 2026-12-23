"use client";

import React, { useState, useRef, useEffect } from "react";
import {
  IconeWhatsApp,
  IconeRobo,
  IconeRaio,
  IconeCheck,
  IconeRecarregar,
} from "@/componentes/ui/IconesModernos";

interface MensagemChat {
  id: string;
  remetente: "usuario" | "ia";
  texto: string;
  hora: string;
  status?: "enviado" | "lido";
}

const SUGESTOES_RAPIDAS = [
  "Quanto custa um aplicativo mobile?",
  "Como funciona o tráfego pago no Google e Meta?",
  "O robô de IA atende 24 horas no WhatsApp?",
  "Vocês integram com meus sistemas atuais?",
  "Qual o prazo médio de entrega de um sistema?",
];

function obterHoraAtual(): string {
  const agora = new Date();
  return agora.toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" });
}

export default function SimuladorWhatsAppIA() {
  const [mensagens, setMensagens] = useState<MensagemChat[]>([
    {
      id: "boas-vindas",
      remetente: "ia",
      texto:
        "Olá! Sou a assistente inteligente da **Intervia**. Atendo seus clientes em menos de 3 segundos, tiro dúvidas técnicas e qualifico leads direto no WhatsApp 24h por dia. O que você gostaria de saber sobre nossas soluções?",
      hora: obterHoraAtual(),
    },
  ]);
  const [inputTexto, setInputTexto] = useState("");
  const [digitando, setDigitando] = useState(false);
  const fimChatRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  // Auto-scroll suave para o final do chat
  useEffect(() => {
    fimChatRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [mensagens, digitando]);

  // Motor semântico de respostas contextuais e humanizadas
  const gerarRespostaIA = (pergunta: string): string => {
    const textoLimpo = pergunta.toLowerCase().trim();

    if (
      textoLimpo.includes("preço") ||
      textoLimpo.includes("preco") ||
      textoLimpo.includes("valor") ||
      textoLimpo.includes("custa") ||
      textoLimpo.includes("orçamento") ||
      textoLimpo.includes("orcamento") ||
      textoLimpo.includes("quanto")
    ) {
      return "Nossos projetos são sob medida para cada escala de negócio. A gestão de tráfego pago e automação de atendimento parte de planos mensais flexíveis com alto ROI. Para sistemas corporativos e aplicativos móveis, fazemos um diagnóstico gratuito e apresentamos o cronograma por sprints. Você pode testar nossa [Calculadora de ROI](/calculadora-projeto) ou falar diretamente com nosso consultor no WhatsApp!";
    }

    if (
      textoLimpo.includes("tráfego") ||
      textoLimpo.includes("trafego") ||
      textoLimpo.includes("anúncio") ||
      textoLimpo.includes("anuncio") ||
      textoLimpo.includes("google") ||
      textoLimpo.includes("meta") ||
      textoLimpo.includes("facebook") ||
      textoLimpo.includes("instagram") ||
      textoLimpo.includes("tiktok") ||
      textoLimpo.includes("ads")
    ) {
      return "Nossa gestão de tráfego une inteligência de dados, criativos de alta conversão e rastreamento de ponta a ponta (Pixel, CAPI e Google Analytics 4). Construímos campanhas para gerar leads qualificados direto no seu WhatsApp ou vendas no seu e-commerce, com acompanhamento de ROAS em tempo real!";
    }

    if (
      textoLimpo.includes("app") ||
      textoLimpo.includes("aplicativo") ||
      textoLimpo.includes("mobile") ||
      textoLimpo.includes("ios") ||
      textoLimpo.includes("android")
    ) {
      return "Desenvolvemos aplicativos móveis de alto desempenho para iOS e Android com interfaces modernas (Spatial Glass), notificações push, autenticação segura e modo offline. Integramos tudo a um painel web administrativo em Next.js para você gerenciar seus usuários e métricas.";
    }

    if (
      textoLimpo.includes("24h") ||
      textoLimpo.includes("horário") ||
      textoLimpo.includes("horario") ||
      textoLimpo.includes("robô") ||
      textoLimpo.includes("robo") ||
      textoLimpo.includes("atende") ||
      textoLimpo.includes("ia") ||
      textoLimpo.includes("gemini") ||
      textoLimpo.includes("domingo") ||
      textoLimpo.includes("noite")
    ) {
      return "Sim! O Agente de IA atende 24 horas por dia, 7 dias por semana, inclusive feriados e madrugadas. Ele nunca deixa o lead esperando, responde dúvidas frequentes com base nos manuais da sua empresa e faz o agendamento de reuniões ou envio de propostas no piloto automático.";
    }

    if (
      textoLimpo.includes("integra") ||
      textoLimpo.includes("sistema") ||
      textoLimpo.includes("erp") ||
      textoLimpo.includes("crm") ||
      textoLimpo.includes("banco") ||
      textoLimpo.includes("api")
    ) {
      return "Integramos com qualquer sistema existente via API REST, Webhooks e conexões com bancos de dados (MySQL, PostgreSQL, ERPs como Totvs, Omie, Conta Azul ou CRMs de mercado). Seus dados ficam centralizados e seguros com conformidade LGPD.";
    }

    if (
      textoLimpo.includes("prazo") ||
      textoLimpo.includes("tempo") ||
      textoLimpo.includes("demora") ||
      textoLimpo.includes("dias") ||
      textoLimpo.includes("semanas")
    ) {
      return "Campanhas de tráfego pago e automações de WhatsApp entram no ar em média em 3 a 5 dias úteis. Para sistemas web sob medida e aplicativos móveis, as entregas são feitas por sprints quinzenais funcionais, variando geralmente entre 4 a 8 semanas.";
    }

    return `Compreendido perfeitamente! Para atender à sua necessidade sobre "${pergunta}", o nosso Agente de IA pode ser treinado especificamente com as regras de negócio da sua empresa para conduzir o cliente até o fechamento. Gostaria de agendar uma demonstração gratuita de 15 minutos?`;
  };

  const handleEnviarMensagem = (textoEnvio?: string) => {
    const textoFinal = (textoEnvio || inputTexto).trim();
    if (!textoFinal || digitando) return;

    const novaMensagemUsuario: MensagemChat = {
      id: `usr-${Date.now()}`,
      remetente: "usuario",
      texto: textoFinal,
      hora: obterHoraAtual(),
      status: "lido",
    };

    setMensagens((prev) => [...prev, novaMensagemUsuario]);
    setInputTexto("");
    if (inputRef.current) {
      inputRef.current.value = "";
      inputRef.current.focus();
    }
    setDigitando(true);

    // Simula tempo de raciocínio e digitação da IA (entre 900ms e 1400ms)
    setTimeout(() => {
      const respostaTexto = gerarRespostaIA(textoFinal);
      const novaMensagemIA: MensagemChat = {
        id: `ia-${Date.now()}`,
        remetente: "ia",
        texto: respostaTexto,
        hora: obterHoraAtual(),
      };
      setMensagens((prev) => [...prev, novaMensagemIA]);
      setDigitando(false);
    }, 1100);
  };

  const handleReiniciar = () => {
    setMensagens([
      {
        id: "boas-vindas",
        remetente: "ia",
        texto:
          "Olá! Sou a assistente inteligente da **Intervia**. Atendo seus clientes em menos de 3 segundos, tiro dúvidas técnicas e qualifico leads direto no WhatsApp 24h por dia. O que você gostaria de saber sobre nossas soluções?",
        hora: obterHoraAtual(),
      },
    ]);
    setInputTexto("");
    if (inputRef.current) {
      inputRef.current.value = "";
    }
    setDigitando(false);
  };

  const linkWhatsAppDireto = `https://wa.me/5566984130316?text=${encodeURIComponent(
    "Olá! Gostei muito do simulador de IA no site da Intervia e quero saber como implantar essa inteligência no WhatsApp da minha empresa."
  )}`;

  return (
    <div className="w-full max-w-3xl mx-auto rounded-3xl bg-white dark:bg-[#0b141a] border border-emerald-500/30 shadow-[0_25px_60px_-15px_rgba(0,0,0,0.9),0_0_35px_rgba(16,185,129,0.15)] overflow-hidden flex flex-col font-sans">
      {/* ========================================================================= */}
      {/* CABEÇALHO DO CHAT ESTILO WHATSAPP BUSINESS VERIFICADO */}
      {/* ========================================================================= */}
      <div className="bg-slate-100 dark:bg-[#1f2c34] px-4 sm:px-6 py-3.5 border-b border-slate-200 dark:border-white/10 flex items-center justify-between text-slate-900 dark:text-white select-none">
        <div className="flex items-center gap-3">
          {/* Avatar com status de Online */}
          <div className="relative">
            <div className="w-10 h-10 sm:w-11 sm:h-11 rounded-full bg-gradient-to-tr from-emerald-600 via-teal-500 to-cyan-500 p-0.5 shadow-md flex items-center justify-center">
              <div className="w-full h-full rounded-full bg-white dark:bg-[#111b21] flex items-center justify-center">
                <IconeRobo className="w-5 h-5 text-emerald-700 dark:text-emerald-400" />
              </div>
            </div>
            <span className="absolute bottom-0 right-0 w-3 h-3 rounded-full bg-emerald-400 border-2 border-white dark:border-[#1f2c34] shadow-[0_0_8px_#34d399]" />
          </div>

          <div>
            <div className="flex items-center gap-1.5">
              <h4 className="text-sm sm:text-base font-bold text-slate-900 dark:text-white tracking-tight">
                Intervia
              </h4>
              {/* Badge Oficial Verificado */}
              <span
                title="Empresa Verificada & Oficial Cloud API"
                className="w-4 h-4 rounded-full bg-emerald-500 text-slate-950 flex items-center justify-center text-[10px] font-black"
              >
                ✓
              </span>
              <span className="hidden sm:inline-block px-1.5 py-0.5 rounded text-[10px] font-mono font-semibold bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-500/25">
                IA Gemini
              </span>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
              {digitando ? (
                <span className="text-emerald-700 dark:text-emerald-400 font-medium flex items-center gap-1 animate-pulse">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                  digitando resposta...
                </span>
              ) : (
                <>
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                  <span>Online agora • Resposta média em 2.4s</span>
                </>
              )}
            </p>
          </div>
        </div>

        {/* Ações do Topo */}
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleReiniciar}
            title="Reiniciar Simulação"
            className="p-2 rounded-xl bg-slate-100/90 dark:bg-white/5 hover:bg-slate-200/80 dark:hover:bg-white/10 text-slate-600 dark:text-slate-300 hover:text-slate-950 dark:hover:text-white transition flex items-center gap-1 text-xs"
          >
            <IconeRecarregar className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Reiniciar</span>
          </button>

          <a
            href={linkWhatsAppDireto}
            target="_blank"
            rel="noopener noreferrer"
            className="px-3 py-1.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs flex items-center gap-1.5 transition shadow-sm"
          >
            <IconeWhatsApp className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Testar no WhatsApp Real</span>
          </a>
        </div>
      </div>

      {/* ========================================================================= */}
      {/* ÁREA DE MENSAGENS COM FUNDO WHATSAPP OBSIDIAN */}
      {/* ========================================================================= */}
      <div
        className="flex-1 p-4 sm:p-6 space-y-4 overflow-y-auto max-h-[460px] min-h-[380px] bg-white dark:bg-[#0b141a] relative"
        style={{
          backgroundImage: `radial-gradient(rgba(255, 255, 255, 0.03) 1px, transparent 1px)`,
          backgroundSize: "24px 24px",
        }}
      >
        {/* Pílula de Criptografia & Segurança */}
        <div className="flex justify-center my-1">
          <div className="px-3 py-1 rounded-lg bg-slate-100 dark:bg-[#182229] border border-slate-200 dark:border-white/5 text-[11px] text-slate-500 dark:text-slate-400 text-center max-w-md flex items-center justify-center gap-1.5 shadow-sm">
            <svg className="w-3 h-3 text-amber-800 dark:text-amber-400 shrink-0" fill="currentColor" viewBox="0 0 20 20">
              <path
                fillRule="evenodd"
                d="M5 9V7a5 5 0 0110 0v2a2 2 0 012 2v5a2 2 0 01-2 2H5a2 2 0 01-2-2v-5a2 2 0 012-2zm8-2v2H7V7a3 3 0 016 0z"
                clipRule="evenodd"
              />
            </svg>
            <span>As mensagens são processadas em tempo real com IA autônoma e CRM oficial.</span>
          </div>
        </div>

        {/* Histórico Dinâmico de Mensagens */}
        {mensagens.map((msg) => {
          const isIA = msg.remetente === "ia";

          return (
            <div
              key={msg.id}
              className={`flex items-end gap-2 ${isIA ? "justify-start" : "justify-end"}`}
            >
              {/* Avatar da IA */}
              {isIA && (
                <div className="w-7 h-7 rounded-full bg-emerald-500/20 border border-emerald-500/30 flex items-center justify-center shrink-0 mb-1">
                  <IconeRobo className="w-3.5 h-3.5 text-emerald-700 dark:text-emerald-400" />
                </div>
              )}

              {/* Balão de Mensagem */}
              <div
                className={`relative max-w-[85%] sm:max-w-[75%] px-4 py-3 rounded-2xl text-xs sm:text-sm leading-relaxed shadow-md ${
                  isIA
                    ? "bg-white dark:bg-[#202c33] text-slate-900 dark:text-slate-100 rounded-bl-sm border border-slate-200 dark:border-white/5"
                    : "bg-white dark:bg-[#005c4b] text-slate-900 dark:text-white rounded-br-sm border border-emerald-500/20"
                }`}
              >
                {/* Cabeçalho do Remetente */}
                <div className="flex items-center justify-between gap-3 mb-1">
                  <span
                    className={`text-[10px] font-bold ${
                      isIA ? "text-emerald-700 dark:text-emerald-400" : "text-emerald-700 dark:text-emerald-200"
                    }`}
                  >
                    {isIA ? "Intervia • Assistente IA" : "Você"}
                  </span>
                  <span className="text-[10px] text-slate-500 dark:text-slate-400 opacity-80">{msg.hora}</span>
                </div>

                {/* Conteúdo com suporte a negrito e formatação limpa */}
                <p className="whitespace-pre-line leading-relaxed">
                  {msg.texto.split("\n").map((paragrafo, pIdx) => (
                    <span key={pIdx} className="block mb-1 last:mb-0">
                      {paragrafo.split(/(\*\*.*?\*\*)/g).map((parte, idx) => {
                        if (parte.startsWith("**") && parte.endsWith("**")) {
                          return (
                            <strong key={idx} className="font-bold text-slate-900 dark:text-white">
                              {parte.slice(2, -2)}
                            </strong>
                          );
                        }
                        return parte;
                      })}
                    </span>
                  ))}
                </p>

                {/* Rodapé do Balão com Double Check no usuário */}
                {!isIA && (
                  <div className="flex items-center justify-end gap-1 mt-1 text-[10px] text-emerald-700 dark:text-emerald-200/90 font-mono">
                    <span className="text-cyan-700 dark:text-cyan-300 font-bold" title="Lida pelo Agente de IA">
                      ✓✓
                    </span>
                  </div>
                )}
              </div>
            </div>
          );
        })}

        {/* Indicador de Digitando com 3 Pontinhos Pulsantes */}
        {digitando && (
          <div className="flex items-end gap-2 justify-start">
            <div className="w-7 h-7 rounded-full bg-emerald-500/20 border border-emerald-500/30 flex items-center justify-center shrink-0 mb-1">
              <IconeRobo className="w-3.5 h-3.5 text-emerald-700 dark:text-emerald-400" />
            </div>
            <div className="px-4 py-3 rounded-2xl rounded-bl-sm bg-white dark:bg-[#202c33] border border-slate-200 dark:border-white/5 text-slate-600 dark:text-slate-300 flex items-center gap-1.5 shadow-md">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-bounce [animation-delay:-0.3s]" />
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-bounce [animation-delay:-0.15s]" />
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-bounce" />
            </div>
          </div>
        )}

        <div ref={fimChatRef} />
      </div>

      {/* ========================================================================= */}
      {/* CHIPS DE SUGESTÕES RÁPIDAS (1 CLIQUE PARA TESTAR) */}
      {/* ========================================================================= */}
      <div className="bg-slate-100 dark:bg-[#182229] px-3 sm:px-4 py-2 border-t border-slate-200 dark:border-white/5 flex items-center gap-1.5 overflow-x-auto no-scrollbar">
        <span className="text-[11px] font-mono font-bold text-emerald-700 dark:text-emerald-400 shrink-0 flex items-center gap-1 mr-1">
          <IconeRaio className="w-3 h-3" /> Sugestões:
        </span>
        {SUGESTOES_RAPIDAS.map((sugestao, idx) => (
          <button
            key={idx}
            type="button"
            onClick={() => handleEnviarMensagem(sugestao)}
            disabled={digitando}
            className="shrink-0 px-2.5 py-1 rounded-full text-xs font-medium bg-slate-100/90 dark:bg-white/5 hover:bg-emerald-500/15 text-slate-600 dark:text-slate-300 hover:text-emerald-700 dark:hover:text-emerald-300 border border-slate-200 dark:border-white/10 hover:border-emerald-500/30 transition disabled:opacity-50"
          >
            {sugestao}
          </button>
        ))}
      </div>

      {/* ========================================================================= */}
      {/* BARRA DE ENTRADA / INPUT ESTILO WHATSAPP COM SUPORTE A ENTER */}
      {/* ========================================================================= */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          handleEnviarMensagem();
        }}
        autoComplete="off"
        className="bg-slate-100 dark:bg-[#1f2c34] p-3 sm:p-4 border-t border-slate-200 dark:border-white/10 flex items-center gap-2"
      >
        <div className="relative flex-1">
          <input
            ref={inputRef}
            type="text"
            value={inputTexto}
            onChange={(e) => setInputTexto(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                handleEnviarMensagem();
              }
            }}
            placeholder="Digite sua dúvida (ex: 'Quanto custa um app?' ou aperte Enter)..."
            autoComplete="off"
            spellCheck={false}
            className="w-full bg-white dark:bg-[#2a3942] text-slate-900 dark:text-white placeholder-slate-400 rounded-2xl px-4 py-3 text-xs sm:text-sm border border-transparent focus:border-emerald-500/50 focus:outline-none focus:ring-1 focus:ring-emerald-500/30 transition"
          />
        </div>

        <button
          type="submit"
          disabled={!inputTexto.trim() || digitando}
          className="w-11 h-11 rounded-2xl bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-400 hover:to-teal-400 text-slate-950 flex items-center justify-center shrink-0 font-bold transition shadow-lg disabled:opacity-40 disabled:cursor-not-allowed active:scale-95 group"
          title="Enviar Mensagem (Enter)"
        >
          <svg
            className="w-5 h-5 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2.2}
              d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8"
            />
          </svg>
        </button>
      </form>
    </div>
  );
}

