"use client";

import { useState } from "react";
import Cabecalho from "../../componentes/cabecalho";
import Rodape from "../../componentes/rodape";
import Conteiner from "../../componentes/layout/conteiner";
import Botao from "../../componentes/ui/botao";
import { leadCaptureService } from "@/nucleo/conversao/LeadCaptureService";
import { analyticsTracker } from "@/nucleo/analytics/AnalyticsTracker";
import {
  IconeRaio,
  IconeCadeado,
  IconeSucessoCirculo,
  IconeAlerta,
} from "@/componentes/ui/IconesModernos";

export default function Contato() {
  const [enviando, setEnviando] = useState(false);
  const [mensagem, setMensagem] = useState("");
  const [erro, setErro] = useState("");
  const [inicioFormMs] = useState<number>(() => Date.now());

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setEnviando(true);
    setMensagem("");
    setErro("");

    const formData = new FormData(e.currentTarget);

    try {
      const resultado = await leadCaptureService.enviarContato(
        {
          nome: String(formData.get("nome") || ""),
          email: String(formData.get("email") || ""),
          telefone: String(formData.get("telefone") || ""),
          empresa: String(formData.get("empresa") || ""),
          servicoInteresse: String(formData.get("servico") || "geral"),
          mensagem: String(formData.get("mensagem") || ""),
          honeypot: String(formData.get("website_empresa") || ""),
        },
        inicioFormMs
      );

      if (resultado.sucesso) {
        setMensagem(resultado.mensagem);
        (e.target as HTMLFormElement).reset();
      } else {
        setErro(resultado.mensagem);
      }
    } catch {
      setErro("Falha de conexão com o servidor. Você também pode nos contatar diretamente pelo WhatsApp.");
    } finally {
      setEnviando(false);
    }
  };

  const canais = [
    {
      rotulo: "WhatsApp Intervia",
      valor: "(66) 9 8413-0316",
      href: "https://wa.me/5566984130316",
      destaque: true,
      sla: "Atendimento rápido",
      icone: (
        <svg className="w-6 h-6 text-emerald-700 dark:text-emerald-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
        </svg>
      ),
    },
    {
      rotulo: "Ligação / Central Telefônica",
      valor: "(66) 9 9680-8161",
      href: "tel:+5566996808161",
      sla: "Suporte e Vendas",
      icone: (
        <svg className="w-6 h-6 text-[#283583] dark:text-[#88D1F5]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z" />
        </svg>
      ),
    },
    {
      rotulo: "E-mail Direto",
      valor: "adm@intervia.net.br",
      href: "mailto:adm@intervia.net.br",
      sla: "SLA 24h úteis",
      icone: (
        <svg className="w-6 h-6 text-primary-700 dark:text-primary-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
        </svg>
      ),
    },
    {
      rotulo: "Sede Intervia",
      valor: "Rua C, Qd. 32, Lt. 14 — Jardim Ouro Fino, Barra do Garças - MT",
      href: "#",
      sla: "BRT (UTC-3)",
      icone: (
        <svg className="w-6 h-6 text-cyan-700 dark:text-cyan-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
        </svg>
      ),
    },
  ];

  return (
    <>
      <Cabecalho />
      <main className="flex-1 bg-white dark:bg-[#070B19]">
        {/* Hero de Contato — Intervia UI 2026 */}
        <section className="relative overflow-hidden bg-gradient-to-br from-[#13224A] via-[#283583] to-[#005B94] text-white py-16 px-4">
          <div aria-hidden="true" className="pointer-events-none absolute -top-24 right-10 h-72 w-72 rounded-full bg-[#88D1F5]/20 blur-3xl" />
          <div className="relative max-w-7xl mx-auto text-center space-y-4">
            <span className="inline-flex items-center gap-2 rounded-full bg-white/10 border border-white/20 px-4 py-1.5 text-xs font-bold uppercase tracking-wider text-[#88D1F5]">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
              Atendimento Intervia • Barra do Garças, Pontal e Aragarças
            </span>

            <h1 className="text-4xl sm:text-5xl font-bold text-white tracking-tight leading-tight">
              Fale com a Intervia Fibra Óptica
            </h1>

            <p className="text-base sm:text-lg text-white/90 max-w-2xl mx-auto leading-relaxed">
              Contrate planos residenciais, Link Dedicado empresarial ou projetos para Zona Rural (Pontos
              Via Rádio e Torres de Acesso) com nossa equipe local.
            </p>
          </div>
        </section>

        {/* Formulário & Canais de Atendimento */}
        <section className="relative py-12 sm:py-16">
          <Conteiner>
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
              {/* Sidebar de Canais Rápidos */}
              <div className="space-y-6">
                <div className="rounded-3xl border border-[#BDBCBC] dark:border-slate-800 bg-white dark:bg-[#0E152B] p-6 sm:p-8 shadow-sm relative overflow-hidden">
                  <h2 className="text-xl font-bold text-[#283583] dark:text-white mb-6">
                    Canais Diretos
                  </h2>

                  <div className="space-y-4">
                    {canais.map((canal) => (
                      <a
                        key={canal.rotulo}
                        href={canal.href}
                        target={canal.href.startsWith("http") ? "_blank" : undefined}
                        rel={canal.href.startsWith("http") ? "noopener noreferrer" : undefined}
                        onClick={() => {
                          if (canal.href.includes("wa.me")) {
                            analyticsTracker.rastrearCliqueWhatsapp(
                              "pagina_contato",
                              "atendimento_comercial"
                            );
                          }
                        }}
                        className={`flex items-start gap-4 p-4 rounded-2xl border transition-all duration-300 group ${
                          canal.destaque
                            ? "bg-primary-600/10 border-primary-500/30 hover:border-primary-400"
                            : "bg-slate-100/90 dark:bg-white/[0.02] border-slate-200 dark:border-white/10 hover:bg-slate-200/80 dark:hover:bg-white/[0.06] hover:border-slate-300 dark:hover:border-white/20"
                        }`}
                      >
                        <div className="w-12 h-12 rounded-xl bg-slate-100/90 dark:bg-white/[0.06] border border-slate-200 dark:border-white/10 flex items-center justify-center flex-shrink-0 group-hover:scale-110 transition-transform shadow-glow-primary">
                          {canal.icone}
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center justify-between gap-2 mb-0.5">
                            <span className="text-xs uppercase tracking-wider font-bold text-slate-500 dark:text-slate-400">
                              {canal.rotulo}
                            </span>
                            {canal.sla && (
                              <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border border-emerald-500/25">
                                {canal.sla}
                              </span>
                            )}
                          </div>
                          <span className="text-sm sm:text-base font-semibold text-slate-900 dark:text-white group-hover:text-primary-700 dark:group-hover:text-primary-300 transition-colors block truncate">
                            {canal.valor}
                          </span>
                        </div>
                      </a>
                    ))}
                  </div>

                  <div className="mt-8 pt-6 border-t border-slate-200 dark:border-white/10">
                    <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                      <span className="flex items-center gap-1.5 font-bold text-slate-600 dark:text-slate-300 mb-1">
                        <IconeRaio className="w-3.5 h-3.5 text-primary-700 dark:text-primary-400" /> Horário de Atendimento Técnico:
                      </span>
                      <strong>Segunda a Sexta: 08:00 às 18:00 (BRT)</strong>
                    </p>
                  </div>
                </div>

                <div className="cartao p-6 sm:p-8 bg-gradient-to-br from-primary-950/40 to-slate-100 dark:to-[#070a13] border-primary-500/20">
                  <h4 className="text-base font-heading font-bold text-slate-900 dark:text-white mb-2 flex items-center gap-2">
                    <IconeCadeado className="w-4 h-4 text-primary-700 dark:text-primary-400" />
                    Confidencialidade Garantida
                  </h4>
                  <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                    Assinamos Acordo de Confidencialidade (NDA) antes do envio de dados sensíveis ou detalhamento de regras de negócio.
                  </p>
                </div>
              </div>

              {/* Formulário Principal de Contato */}
              <div className="lg:col-span-2">
                <div className="cartao p-8 sm:p-12 relative overflow-hidden shadow-glow-primary">
                  <h2 className="text-2xl sm:text-3xl font-heading font-bold text-slate-900 dark:text-white mb-2">
                    Envie uma mensagem
                  </h2>
                  <p className="text-sm text-slate-600 dark:text-slate-300 mb-8">
                    Preencha os campos abaixo e nosso time técnico retornará com uma análise prévia.
                  </p>

                  {mensagem && (
                    <div className="p-4 rounded-2xl mb-6 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30 flex items-center gap-3 backdrop-blur-md">
                      <IconeSucessoCirculo className="w-5 h-5 text-emerald-700 dark:text-emerald-400 shrink-0" />
                      <span className="text-sm font-medium">{mensagem}</span>
                    </div>
                  )}

                  {erro && (
                    <div className="p-4 rounded-2xl mb-6 bg-red-500/10 text-red-700 dark:text-red-300 border border-red-500/30 flex items-center gap-3 backdrop-blur-md">
                      <IconeAlerta className="w-5 h-5 text-red-700 dark:text-red-400 shrink-0" />
                      <span className="text-sm font-medium">{erro}</span>
                    </div>
                  )}

                  <form onSubmit={handleSubmit} className="space-y-6">
                  <input
                    type="text"
                    name="website_empresa"
                    tabIndex={-1}
                    autoComplete="off"
                    aria-hidden="true"
                    className="hidden"
                  />
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                      <div>
                        <label htmlFor="nome" className="block text-xs font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-300 mb-2">
                          Seu Nome *
                        </label>
                        <input
                          type="text"
                          id="nome"
                          name="nome"
                          required
                          placeholder="Ex: João da Silva"
                          className="campo w-full"
                        />
                      </div>

                      <div>
                        <label htmlFor="email" className="block text-xs font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-300 mb-2">
                          E-mail Corporativo *
                        </label>
                        <input
                          type="email"
                          id="email"
                          name="email"
                          required
                          placeholder="joao@empresa.com.br"
                          className="campo w-full"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                      <div>
                        <label htmlFor="telefone" className="block text-xs font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-300 mb-2">
                          Telefone / WhatsApp *
                        </label>
                        <input
                          type="tel"
                          id="telefone"
                          name="telefone"
                          required
                          placeholder="(99) 99999-9999"
                          className="campo w-full"
                        />
                      </div>

                      <div>
                        <label htmlFor="empresa" className="block text-xs font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-300 mb-2">
                          Empresa / Organização
                        </label>
                        <input
                          type="text"
                          id="empresa"
                          name="empresa"
                          placeholder="Nome da sua empresa"
                          className="campo w-full"
                        />
                      </div>
                    </div>

                    <div>
                      <label htmlFor="servico" className="block text-xs font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-300 mb-2">
                        Serviço de Interesse
                      </label>
                      <select
                        id="servico"
                        name="servico"
                        className="campo w-full bg-white dark:bg-[#070a13]"
                      >
                        <option value="">Selecione uma opção</option>
                        <option value="Desenvolvimento Web & Portais">Desenvolvimento Web & Portais</option>
                        <option value="Aplicativos Mobile (iOS & Android)">Aplicativos Mobile (iOS & Android)</option>
                        <option value="Sistemas Corporativos & ERP">Sistemas Corporativos & ERP</option>
                        <option value="Inteligência Artificial & Gemini">Inteligência Artificial & Gemini</option>
                        <option value="E-commerce de Alta Performance">E-commerce de Alta Performance</option>
                        <option value="Consultoria DevSecOps & Nuvem">Consultoria DevSecOps & Nuvem</option>
                        <option value="Outro">Outro Projeto Personalizado</option>
                      </select>
                    </div>

                    <div>
                      <label htmlFor="mensagem" className="block text-xs font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-300 mb-2">
                        Descreva seu Projeto ou Dúvida *
                      </label>
                      <textarea
                        id="mensagem"
                        name="mensagem"
                        required
                        rows={5}
                        placeholder="Conte-nos detalhes sobre o escopo, objetivos, prazos ou expectativas..."
                        className="campo w-full resize-none"
                      />
                    </div>

                    <div className="pt-2">
                      <Botao
                        type="submit"
                        disabled={enviando}
                        carregando={enviando}
                        tamanho="lg"
                        className="w-full sm:w-auto shadow-glow-primary !rounded-2xl !px-12"
                      >
                        Enviar Solicitação
                      </Botao>
                    </div>
                  </form>
                </div>
              </div>
            </div>
          </Conteiner>
        </section>
      </main>
      <Rodape />
    </>
  );
}
