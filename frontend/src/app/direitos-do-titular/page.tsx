"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import Cabecalho from "@/componentes/cabecalho";
import Rodape from "@/componentes/rodape";
import { obterUrlApi } from "@/lib/api";
import {
  IconeEscudo,
  IconeDocumento,
  IconeBuscar,
  IconeCheck,
  IconeCalendario,
  IconeAlerta,
  IconeVoltar,
  IconeEmail,
  IconeEnviar,
} from "@/componentes/ui/IconesLGPD";

export default function DireitosDoTitularPage() {
  const [nome, setNome] = useState("");
  const [email, setEmail] = useState("");
  const [telefone, setTelefone] = useState("");
  const [tipoDireito, setTipoDireito] = useState("CONFIRMACAO_ACESSO");
  const [detalhes, setDetalhes] = useState("");
  const [enviando, setEnviando] = useState(false);
  const [sucessoSolicitacao, setSucessoSolicitacao] = useState<any | null>(null);
  const [erroSolicitacao, setErroSolicitacao] = useState<string | null>(null);

  const [protocoloBusca, setProtocoloBusca] = useState("");
  const [buscando, setBuscando] = useState(false);
  const [resultadoConsulta, setResultadoConsulta] = useState<any | null>(null);
  const [erroConsulta, setErroConsulta] = useState<string | null>(null);

  const [politicaDireitos, setPoliticaDireitos] = useState<{
    titulo: string;
    versao: string;
    dataVigenciaFormatada?: string;
    conteudoHtml: string;
  } | null>(null);

  useEffect(() => {
    const urlApi = obterUrlApi();
    fetch(`${urlApi}/politicas/direitos-titular`)
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data?.sucesso && data?.dados) {
          setPoliticaDireitos(data.dados);
        }
      })
      .catch(() => {});
  }, []);

  const enviarSolicitacao = async (e: React.FormEvent) => {
    e.preventDefault();
    setEnviando(true);
    setErroSolicitacao(null);
    setSucessoSolicitacao(null);

    const urlApi = obterUrlApi();

    try {
      const res = await fetch(`${urlApi}/direitos-titular/solicitar`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          nome,
          email,
          telefone,
          tipoDireito,
          detalhes,
        }),
      });

      const data = await res.json();

      if (res.ok && data.sucesso) {
        setSucessoSolicitacao(data.dados);
        setNome("");
        setEmail("");
        setTelefone("");
        setDetalhes("");
      } else {
        setErroSolicitacao(data.erro?.mensagem || "Ocorreu um erro ao enviar sua solicitação.");
      }
    } catch {
      setErroSolicitacao("Falha de conexão com o servidor. Tente novamente mais tarde.");
    } finally {
      setEnviando(false);
    }
  };

  const consultarProtocolo = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!protocoloBusca.trim()) return;

    setBuscando(true);
    setErroConsulta(null);
    setResultadoConsulta(null);

    const urlApi = obterUrlApi();

    try {
      const res = await fetch(`${urlApi}/direitos-titular/consultar/${protocoloBusca.trim()}`);
      const data = await res.json();

      if (res.ok && data.sucesso) {
        setResultadoConsulta(data.dados);
      } else {
        setErroConsulta(data.erro?.mensagem || "Protocolo não localizado em nossa base.");
      }
    } catch {
      setErroConsulta("Falha ao consultar protocolo. Verifique sua conexão.");
    } finally {
      setBuscando(false);
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "RECEBIDO":
        return <span className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-amber-500/10 text-amber-800 dark:text-amber-400 border border-amber-500/30">Recebido</span>;
      case "EM_ANALISE":
        return <span className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-cyan-500/10 text-cyan-700 dark:text-cyan-400 border border-cyan-500/30">Em Análise (DPO)</span>;
      case "ATENDIDO":
        return <span className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border border-emerald-500/30">Atendido / Concluído</span>;
      case "REJEITADO_FUNDAMENTADO":
        return <span className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-rose-500/10 text-rose-700 dark:text-rose-400 border border-rose-500/30">Rejeitado</span>;
      default:
        return <span className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">{status}</span>;
    }
  };

  return (
    <div className="min-h-screen bg-white dark:bg-[#070B19] text-[#4A4A49] dark:text-slate-100 flex flex-col selection:bg-[#283583] selection:text-white">
      <Cabecalho />

      {/* Hero Header Intervia UI 2026 */}
      <section className="relative overflow-hidden bg-gradient-to-br from-[#13224A] via-[#283583] to-[#005B94] text-white py-14 sm:py-16 px-4">
        <div aria-hidden="true" className="pointer-events-none absolute -top-24 right-10 h-72 w-72 rounded-full bg-[#88D1F5]/20 blur-3xl" />

        <div className="max-w-7xl mx-auto relative">
          <Link
            href="/scm-anatel"
            className="inline-flex items-center gap-1.5 text-xs font-bold text-[#88D1F5] hover:text-white transition mb-5 px-3.5 py-1.5 rounded-full bg-white/10 border border-white/20"
          >
            <IconeVoltar className="w-3.5 h-3.5" />
            Voltar para Transparência SCM / Anatel &amp; LGPD
          </Link>

          <div className="flex items-center gap-2.5 mb-2.5">
            <span className="p-1.5 rounded-lg bg-white/10 border border-white/20 text-[#88D1F5]">
              <IconeEscudo className="w-4 h-4" />
            </span>
            <span className="text-[11px] uppercase font-bold tracking-wider text-[#88D1F5]">
              Artigo 18 da LGPD (Lei nº 13.709/2018)
            </span>
          </div>

          <h1 className="text-3xl sm:text-4xl font-bold text-white tracking-tight leading-snug">
            Canal de Atendimento aos Direitos do Titular
          </h1>

          <p className="mt-3 text-sm sm:text-base text-white/90 leading-relaxed max-w-3xl">
            A Intervia assegura aos titulares de dados pessoais o exercício pleno, facilitado e gratuito de seus direitos previstos em lei. Abra uma solicitação oficial com protocolo ou consulte o status de uma demanda anterior.
          </p>

          <div className="mt-5 pt-4 border-t border-white/15 flex flex-wrap items-center gap-4 sm:gap-6 text-xs text-white/85">
            <div className="flex items-center gap-1.5">
              <IconeCalendario className="w-3.5 h-3.5 text-[#88D1F5]" />
              <span>Prazo Legal de Resposta: <strong className="text-white">Até 15 dias</strong></span>
            </div>
            <div className="flex items-center gap-1.5">
              <IconeEmail className="w-3.5 h-3.5 text-[#88D1F5]" />
              <span>DPO / Encarregado: <strong className="text-[#88D1F5]">adm@intervia.net.br</strong></span>
            </div>
          </div>
        </div>
      </section>

      {/* Conteúdo Principal */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-8 sm:py-10 space-y-8">
        {/* Formulário de Abertura */}
        <div className="bg-white dark:bg-[#0E152B] border border-[#BDBCBC] dark:border-slate-800 rounded-3xl p-6 sm:p-8 shadow-sm">
          <div className="flex items-center gap-2.5 mb-5 pb-3.5 border-b border-[#BDBCBC]/50 dark:border-slate-800">
            <div className="p-1.5 rounded-lg bg-[#283583]/10 dark:bg-[#88D1F5]/15 text-[#283583] dark:text-[#88D1F5]">
              <IconeDocumento className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-[#283583] dark:text-white">Nova Solicitação de Titular</h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">Preencha os campos abaixo para gerar seu protocolo de atendimento.</p>
            </div>
          </div>

          {sucessoSolicitacao ? (
            <div className="p-6 rounded-2xl bg-emerald-950/30 border border-emerald-500/30 text-center space-y-3 animate-fade-in">
              <div className="w-12 h-12 mx-auto rounded-full bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-center text-emerald-700 dark:text-emerald-400">
                <IconeCheck className="w-6 h-6" />
              </div>
              <h3 className="text-lg font-heading font-bold text-slate-900 dark:text-white">Solicitação Registrada com Sucesso!</h3>
              <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 max-w-md mx-auto">
                Seu requerimento foi encaminhado com segurança ao nosso DPO. Anote ou copie o seu número de protocolo:
              </p>
              <div className="inline-block p-3 rounded-xl bg-slate-50 dark:bg-slate-950 border border-emerald-500/40 text-xl font-mono font-bold text-emerald-700 dark:text-emerald-400 tracking-wider select-all shadow-inner">
                {sucessoSolicitacao.protocolo}
              </div>
              <div className="text-xs text-slate-500 dark:text-slate-400 pt-1">
                Prazo legal estimado: <strong className="text-slate-900 dark:text-white">{sucessoSolicitacao.prazoLimiteFormatado}</strong>
              </div>
              <button
                type="button"
                onClick={() => setSucessoSolicitacao(null)}
                className="mt-3 px-4 py-2 rounded-xl text-xs font-semibold text-slate-900 dark:text-white bg-slate-100 dark:bg-slate-800 hover:bg-slate-700 transition"
              >
                Abrir Outra Solicitação
              </button>
            </div>
          ) : (
            <form onSubmit={enviarSolicitacao} className="space-y-4 text-xs">
              {erroSolicitacao && (
                <div className="p-3.5 rounded-xl bg-rose-950/40 border border-rose-500/40 text-xs text-rose-700 dark:text-rose-300 flex items-center gap-2">
                  <IconeAlerta className="w-4 h-4 shrink-0" />
                  <span>{erroSolicitacao}</span>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                    Nome Completo do Titular *
                  </label>
                  <input
                    type="text"
                    required
                    value={nome}
                    onChange={(e) => setNome(e.target.value)}
                    placeholder="Ex: Carlos Eduardo da Silva"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-950/60 border border-slate-200 dark:border-white/10 focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 text-xs text-slate-900 dark:text-white placeholder:text-slate-600 outline-none transition"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                    E-mail para Retorno *
                  </label>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="seuemail@dominio.com"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-950/60 border border-slate-200 dark:border-white/10 focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 text-xs text-slate-900 dark:text-white placeholder:text-slate-600 outline-none transition"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                    Telefone / WhatsApp (Opcional)
                  </label>
                  <input
                    type="tel"
                    value={telefone}
                    onChange={(e) => setTelefone(e.target.value)}
                    placeholder="(XX) XXXXX-XXXX"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-950/60 border border-slate-200 dark:border-white/10 focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 text-xs text-slate-900 dark:text-white placeholder:text-slate-600 outline-none transition"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                    Direito a ser Exercido (Art. 18 LGPD) *
                  </label>
                  <select
                    value={tipoDireito}
                    onChange={(e) => setTipoDireito(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-white/10 focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 text-xs text-slate-900 dark:text-white outline-none transition"
                  >
                    <option value="CONFIRMACAO_ACESSO">I / II - Confirmação e Acesso aos Dados</option>
                    <option value="CORRECAO">III - Correção de Dados Incompletos/Inexatos</option>
                    <option value="ANONIMIZACAO_BLOQUEIO">IV - Anonimização, Bloqueio ou Eliminação</option>
                    <option value="PORTABILIDADE">V - Portabilidade dos Dados</option>
                    <option value="ELIMINACAO">VI - Eliminação dos Dados com Consentimento</option>
                    <option value="COMPARTILHAMENTO">VII - Informações sobre Compartilhamento</option>
                    <option value="REVOGACAO_CONSENTIMENTO">VIII - Revogação de Consentimento</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                  Detalhamento da Solicitação *
                </label>
                <textarea
                  required
                  rows={4}
                  value={detalhes}
                  onChange={(e) => setDetalhes(e.target.value)}
                  placeholder="Descreva claramente quais informações ou ações você deseja solicitar para que possamos localizar seu cadastro com precisão..."
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-950/60 border border-slate-200 dark:border-white/10 focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 text-xs text-slate-900 dark:text-white placeholder:text-slate-600 outline-none transition"
                ></textarea>
              </div>

              <div className="pt-2">
                <button
                  type="submit"
                  disabled={enviando}
                  className="px-6 py-2.5 rounded-xl font-semibold text-xs text-white bg-gradient-to-r from-indigo-600 to-cyan-600 hover:from-indigo-500 hover:to-cyan-500 shadow-glow-primary transition disabled:opacity-50 flex items-center justify-center gap-1.5"
                >
                  <IconeEnviar className="w-3.5 h-3.5" />
                  {enviando ? "Registrando Solicitação..." : "Enviar Solicitação com Protocolo"}
                </button>
              </div>
            </form>
          )}
        </div>

        {/* Seção de Consulta de Protocolo */}
        <div className="bg-white/80 dark:bg-[#0b1021]/80 backdrop-blur-xl border border-slate-200 dark:border-white/10 rounded-2xl sm:rounded-3xl p-6 sm:p-8 shadow-glass">
          <div className="flex items-center gap-2.5 mb-5 pb-3.5 border-b border-slate-200 dark:border-white/10">
            <div className="p-1.5 rounded-lg bg-cyan-500/10 border border-cyan-500/20 text-cyan-700 dark:text-cyan-400">
              <IconeBuscar className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-base sm:text-lg font-heading font-bold text-slate-900 dark:text-white">Consultar Andamento de Protocolo</h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">Digite seu protocolo no formato LGPD-2026-XXXXXX para verificar o parecer.</p>
            </div>
          </div>

          <form onSubmit={consultarProtocolo} className="flex flex-col sm:flex-row gap-3">
            <input
              type="text"
              required
              value={protocoloBusca}
              onChange={(e) => setProtocoloBusca(e.target.value.toUpperCase())}
              placeholder="Ex: LGPD-2026-A1B2C3"
              className="flex-1 px-4 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-white/10 focus:border-cyan-500 focus:ring-1 focus:ring-cyan-500 text-xs font-mono text-slate-900 dark:text-white placeholder:text-slate-600 outline-none uppercase transition"
            />
            <button
              type="submit"
              disabled={buscando}
              className="px-5 py-2.5 rounded-xl font-semibold text-xs text-slate-900 dark:text-white bg-slate-100 dark:bg-slate-800 hover:bg-slate-700 border border-slate-200 dark:border-white/10 transition flex items-center justify-center gap-1.5 shrink-0"
            >
              <IconeBuscar className="w-3.5 h-3.5" />
              {buscando ? "Consultando..." : "Consultar Status"}
            </button>
          </form>

          {erroConsulta && (
            <div className="mt-4 p-3.5 rounded-xl bg-rose-950/40 border border-rose-500/40 text-xs text-rose-700 dark:text-rose-300 flex items-center gap-2">
              <IconeAlerta className="w-4 h-4 shrink-0" />
              <span>{erroConsulta}</span>
            </div>
          )}

          {resultadoConsulta && (
            <div className="mt-5 p-5 rounded-2xl bg-slate-50 dark:bg-slate-950 border border-cyan-500/20 space-y-3.5 animate-fade-in">
              <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-200 dark:border-white/10">
                <div>
                  <span className="text-[11px] text-slate-500 dark:text-slate-400">Protocolo Consultado:</span>
                  <div className="text-base font-mono font-bold text-cyan-700 dark:text-cyan-400">{resultadoConsulta.protocolo}</div>
                </div>
                <div>{getStatusBadge(resultadoConsulta.status)}</div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs text-slate-600 dark:text-slate-300">
                <div>
                  <span className="text-slate-500 block">Tipo de Direito Pleiteado:</span>
                  <strong className="text-slate-900 dark:text-white">{resultadoConsulta.tipoDireito}</strong>
                </div>
                <div>
                  <span className="text-slate-500 block">Data de Abertura:</span>
                  <strong className="text-slate-900 dark:text-white">{resultadoConsulta.criadoEmFormatado}</strong>
                </div>
                <div>
                  <span className="text-slate-500 block">Prazo Legal Limite:</span>
                  <strong className="text-slate-900 dark:text-white">{resultadoConsulta.prazoLimiteFormatado}</strong>
                </div>
                <div>
                  <span className="text-slate-500 block">Data de Conclusão:</span>
                  <strong className="text-slate-900 dark:text-white">{resultadoConsulta.dataConclusaoFormatada || "Em tramitação"}</strong>
                </div>
              </div>

              {resultadoConsulta.resposta ? (
                <div className="mt-3.5 pt-3.5 border-t border-slate-200 dark:border-white/10">
                  <span className="text-xs font-semibold text-emerald-700 dark:text-emerald-400 block mb-1">
                    Parecer Conclusivo do DPO:
                  </span>
                  <div className="p-3.5 rounded-xl bg-white dark:bg-slate-900 text-xs text-slate-800 dark:text-slate-200 whitespace-pre-wrap leading-relaxed border border-slate-200 dark:border-white/10">
                    {resultadoConsulta.resposta}
                  </div>
                </div>
              ) : (
                <div className="mt-3.5 p-3 rounded-xl bg-white dark:bg-slate-900/60 text-xs text-slate-500 dark:text-slate-400 flex items-center gap-2">
                  <IconeEscudo className="w-4 h-4 text-cyan-700 dark:text-cyan-400 shrink-0" />
                  <span>Sua solicitação está sendo processada pela equipe de privacidade dentro do prazo legal.</span>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Informações Oficiais & Base Legal carregadas do Banco de Dados */}
        {politicaDireitos?.conteudoHtml && (
          <div className="bg-white dark:bg-[#0b1021]/80 backdrop-blur-xl border border-slate-200 dark:border-white/10 rounded-3xl p-6 sm:p-8 shadow-sm dark:shadow-glass">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-4 mb-4 border-b border-slate-200 dark:border-white/10">
              <h2 className="text-base sm:text-lg font-heading font-bold text-slate-900 dark:text-white">
                {politicaDireitos.titulo}
              </h2>
              <span className="px-2.5 py-0.5 rounded-full text-[11px] font-mono font-semibold bg-indigo-50 dark:bg-indigo-500/15 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-500/30">
                v{politicaDireitos.versao}{politicaDireitos.dataVigenciaFormatada ? ` • Vigência: ${politicaDireitos.dataVigenciaFormatada}` : ""}
              </span>
            </div>
            <div
              className="conteudo-politica-lgpd"
              dangerouslySetInnerHTML={{ __html: politicaDireitos.conteudoHtml }}
            />
          </div>
        )}
      </main>

      <Rodape />
    </div>
  );
}
