"use client";

import { useEffect, useState } from "react";
import AdminLayout from "@/componentes/AdminLayout";
import { obterUrlApi } from "@/lib/api";

interface ItemChecklist {
  id: string;
  titulo: string;
  aprovado: boolean;
  categoria: string;
  peso: number;
}

interface PalavraChaveSeo {
  id: number;
  palavraChave: string;
  cidadeRegiao: string;
  urlAlvo: string;
  posicaoGoogle: number | null;
  statusIndexacao: string;
  concorrentesTopo: string | null;
  observacoes: string | null;
  ultimaVerificacaoEm: string;
}

interface AnaliseSeoDados {
  scoreTecnico: number;
  verificadoEm: string;
  checklist: ItemChecklist[];
  inventarioConteudo: {
    servicosAtivos: number;
    projetosAtivos: number;
    artigosPublicados: number;
    faqsAtivas: number;
    landingPagesAtivas: number;
  };
  palavrasChave: PalavraChaveSeo[];
}

interface SearchConsoleDados {
  conectado: boolean;
  precisaPermissao?: boolean;
  precisaAtivarApi?: boolean;
  codigo?: string;
  mensagem?: string;
  detalheErroGoogle?: string;
  clientEmail?: string | null;
  periodo?: { dias: number; inicio: string; fim: string };
  resumo?: {
    cliques: number;
    cliquesAnterior: number;
    impressoes: number;
    impressoesAnterior: number;
    ctrPercentual: number;
    posicaoMedia: number;
  };
  topConsultas?: { consulta: string; cliques: number; impressoes: number; ctr: number; posicao: number }[];
  topPaginas?: { pagina: string; cliques: number; impressoes: number; ctr: number; posicao: number }[];
  dispositivos?: { dispositivo: string; cliques: number; impressoes: number }[];
  sitemaps?: { path: string; lastSubmitted?: string; isPending?: boolean }[];
}

export default function AdminSeoRankPage() {
  const [dados, setDados] = useState<AnaliseSeoDados | null>(null);
  const [gsc, setGsc] = useState<SearchConsoleDados | null>(null);
  const [diasGsc, setDiasGsc] = useState(28);
  const [carregandoGsc, setCarregandoGsc] = useState(false);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState<string | null>(null);
  const [mensagem, setMensagem] = useState<string | null>(null);

  const [modalAberto, setModalAberto] = useState(false);
  const [editandoId, setEditandoId] = useState<number | null>(null);
  const [palavraChave, setPalavraChave] = useState("");
  const [cidadeRegiao, setCidadeRegiao] = useState("Barra do Garças - MT");
  const [urlAlvo, setUrlAlvo] = useState("/");
  const [posicaoGoogle, setPosicaoGoogle] = useState("");
  const [statusIndexacao, setStatusIndexacao] = useState("EM_INDEXACAO");
  const [concorrentesTopo, setConcorrentesTopo] = useState("");
  const [observacoes, setObservacoes] = useState("");
  const [salvando, setSalvando] = useState(false);

  const carregarAnalise = async () => {
    setCarregando(true);
    setErro(null);
    const token = localStorage.getItem("token");
    try {
      const res = await fetch(`${obterUrlApi()}/admin/seo/analise`, {
        headers: { Authorization: `Bearer ${token}` },
        cache: "no-store",
      });
      const json = await res.json();
      if (res.ok && json.sucesso) {
        setDados(json.dados);
      } else {
        setErro(json.erro?.mensagem || "Erro ao executar auditoria SEO.");
      }
    } catch {
      setErro("Falha de conexão com a API.");
    } finally {
      setCarregando(false);
    }
  };

  const carregarSearchConsole = async (dias = diasGsc) => {
    setCarregandoGsc(true);
    const token = localStorage.getItem("token");
    try {
      const res = await fetch(`${obterUrlApi()}/admin/seo/search-console?dias=${dias}`, {
        headers: { Authorization: `Bearer ${token}` },
        cache: "no-store",
      });
      const json = await res.json();
      if (res.ok && json.sucesso) {
        setGsc(json.dados);
      }
    } catch {
      // Silencioso
    } finally {
      setCarregandoGsc(false);
    }
  };

  useEffect(() => {
    carregarAnalise();
    carregarSearchConsole(28);
    // Carregamento inicial único ao montar a tela.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const abrirNova = () => {
    setEditandoId(null);
    setPalavraChave("");
    setCidadeRegiao("Barra do Garças - MT");
    setUrlAlvo("/");
    setPosicaoGoogle("");
    setStatusIndexacao("EM_INDEXACAO");
    setConcorrentesTopo("");
    setObservacoes("");
    setModalAberto(true);
  };

  const abrirEditar = (p: PalavraChaveSeo) => {
    setEditandoId(p.id);
    setPalavraChave(p.palavraChave);
    setCidadeRegiao(p.cidadeRegiao);
    setUrlAlvo(p.urlAlvo);
    setPosicaoGoogle(p.posicaoGoogle !== null ? String(p.posicaoGoogle) : "");
    setStatusIndexacao(p.statusIndexacao);
    setConcorrentesTopo(p.concorrentesTopo || "");
    setObservacoes(p.observacoes || "");
    setModalAberto(true);
  };

  const salvarPalavraChave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSalvando(true);
    setErro(null);
    setMensagem(null);
    const token = localStorage.getItem("token");
    const url = editandoId
      ? `${obterUrlApi()}/admin/seo/palavras-chave/${editandoId}`
      : `${obterUrlApi()}/admin/seo/palavras-chave`;
    const metodo = editandoId ? "PUT" : "POST";

    try {
      const res = await fetch(url, {
        method: metodo,
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          palavraChave,
          cidadeRegiao,
          urlAlvo,
          posicaoGoogle: posicaoGoogle === "" ? null : Number(posicaoGoogle),
          statusIndexacao,
          concorrentesTopo,
          observacoes,
        }),
      });
      const json = await res.json();
      if (res.ok && json.sucesso) {
        setModalAberto(false);
        setMensagem(editandoId ? "Rank atualizado com sucesso." : "Palavra-chave adicionada.");
        await carregarAnalise();
      } else {
        setErro(json.erro?.mensagem || "Erro ao salvar palavra-chave.");
      }
    } catch {
      setErro("Falha de conexão ao salvar.");
    } finally {
      setSalvando(false);
    }
  };

  const excluirPalavraChave = async (p: PalavraChaveSeo) => {
    if (!window.confirm(`Remover "${p.palavraChave}" do monitoramento?`)) return;
    const token = localStorage.getItem("token");
    try {
      const res = await fetch(`${obterUrlApi()}/admin/seo/palavras-chave/${p.id}`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        setMensagem("Palavra-chave removida.");
        await carregarAnalise();
      }
    } catch {
      setErro("Erro ao excluir palavra-chave.");
    }
  };

  const badgeStatus = (status: string) => {
    if (status === "INDEXADO_MARCA" || status === "TOP_3") {
      return "bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-500/15 dark:text-emerald-300 dark:border-emerald-500/30";
    }
    if (status === "FORA_TOP_5") {
      return "bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-500/15 dark:text-amber-300 dark:border-amber-500/30";
    }
    return "bg-indigo-50 text-indigo-700 border-indigo-200 dark:bg-indigo-500/15 dark:text-indigo-300 dark:border-indigo-500/30";
  };

  return (
    <AdminLayout>
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pb-6 border-b border-slate-200 dark:border-white/10">
          <div>
            <h1 className="text-base xl:text-lg font-heading font-bold text-slate-900 dark:text-white tracking-tight">
              SEO Local, Rank Google & Visibilidade IA (ChatGPT / Gemini)
            </h1>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
              Auditoria técnica ao vivo de intervia.net.br e acompanhamento de posicionamento em Barra do Garças - MT.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={carregarAnalise}
              disabled={carregando}
              className="btn-secundario btn-sm !rounded-xl"
            >
              {carregando ? "Auditando..." : "Reexecutar Auditoria"}
            </button>
            <button onClick={abrirNova} className="btn-primario btn-sm !rounded-xl">
              + Monitorar Palavra-Chave
            </button>
          </div>
        </div>

        {mensagem && (
          <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-800 dark:bg-emerald-950/40 dark:border-emerald-500/40 dark:text-emerald-300">
            {mensagem}
          </div>
        )}

        {erro && (
          <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 text-xs text-rose-700 dark:bg-rose-950/40 dark:border-rose-500/40 dark:text-rose-300">
            {erro}
          </div>
        )}

        {carregando && !dados ? (
          <div className="py-16 text-center text-sm text-slate-500 dark:text-slate-400">
            Verificando robots.txt, sitemap.xml, llms.txt, JSON-LD e meta tags ao vivo...
          </div>
        ) : dados ? (
          <>
            {/* Cards de Resumo */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="p-6 rounded-3xl bg-white dark:bg-[#0b1021]/80 border border-slate-200 dark:border-white/10 shadow-sm">
                <div className="text-xs font-mono uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  Score Técnico SEO / GEO
                </div>
                <div className="text-lg xl:text-[22px] font-heading font-extrabold text-emerald-600 dark:text-emerald-400 mt-2">
                  {dados.scoreTecnico}/100
                </div>
                <p className="text-xs text-slate-600 dark:text-slate-400 mt-1">
                  Verificado ao vivo em {new Date(dados.verificadoEm).toLocaleString("pt-BR")}
                </p>
              </div>

              <div className="p-6 rounded-3xl bg-white dark:bg-[#0b1021]/80 border border-slate-200 dark:border-white/10 shadow-sm">
                <div className="text-xs font-mono uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  Páginas & Ativos Indexáveis
                </div>
                <div className="grid grid-cols-2 gap-2 mt-3 text-xs text-slate-700 dark:text-slate-300">
                  <span>Planos Fibra &amp; Rádio: <strong>{dados.inventarioConteudo.servicosAtivos}</strong></span>
                  <span>Áreas de Cobertura: <strong>{dados.inventarioConteudo.projetosAtivos}</strong></span>
                  <span>Intervia e Você: <strong>{dados.inventarioConteudo.artigosPublicados}</strong></span>
                  <span>FAQs do SAC: <strong>{dados.inventarioConteudo.faqsAtivas}</strong></span>
                  <span>Landing Pages: <strong>{dados.inventarioConteudo.landingPagesAtivas}</strong></span>
                </div>
              </div>

              <div className="p-6 rounded-3xl bg-white dark:bg-[#0b1021]/80 border border-slate-200 dark:border-white/10 shadow-sm space-y-2.5">
                <div className="text-xs font-mono uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  Ferramentas Oficiais Externas
                </div>
                <div className="flex flex-col gap-1.5 text-xs">
                  <a
                    href="https://search.google.com/search-console"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-indigo-600 dark:text-cyan-400 hover:underline font-semibold"
                  >
                    → Abrir Google Search Console (enviar sitemap.xml)
                  </a>
                  <a
                    href="https://business.google.com/"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-indigo-600 dark:text-cyan-400 hover:underline font-semibold"
                  >
                    → Google Perfil da Empresa (Top 1 Barra do Garças)
                  </a>
                  <a
                    href="https://www.bing.com/webmasters"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-indigo-600 dark:text-cyan-400 hover:underline font-semibold"
                  >
                    → Bing Webmaster Tools (alimenta ChatGPT Search)
                  </a>
                </div>
              </div>
            </div>

            {/* Google Search Console Insights & Desempenho */}
            <div className="p-6 rounded-3xl bg-white dark:bg-[#0b1021]/80 border border-slate-200 dark:border-white/10 shadow-sm space-y-5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h2 className="text-base font-heading font-bold text-slate-900 dark:text-white">
                    Google Search Console Insights & Desempenho Orgânico
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Cliques, impressões, CTR, posição média, principais consultas e páginas diretamente da API oficial do Google Search Console.
                  </p>
                </div>
                <div className="flex items-center gap-1.5">
                  {[7, 28, 90].map((d) => (
                    <button
                      key={d}
                      type="button"
                      onClick={() => {
                        setDiasGsc(d);
                        carregarSearchConsole(d);
                      }}
                      className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition ${
                        diasGsc === d
                          ? "bg-indigo-600 text-white"
                          : "bg-slate-100 text-slate-700 hover:bg-slate-200 dark:bg-white/10 dark:text-slate-300"
                      }`}
                    >
                      {d} dias
                    </button>
                  ))}
                </div>
              </div>

              {carregandoGsc && !gsc ? (
                <div className="py-8 text-center text-xs text-slate-500 dark:text-slate-400">
                  Consultando API oficial do Google Search Console...
                </div>
              ) : gsc && !gsc.conectado ? (
                <div className="p-4 rounded-2xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-500/30 space-y-2 text-xs text-amber-900 dark:text-amber-200">
                  <div className="font-bold">
                    {gsc.precisaAtivarApi
                      ? "Ative a Google Search Console API no Google Cloud"
                      : gsc.precisaPermissao
                      ? "Falta autorizar a Conta de Serviço no Google Search Console"
                      : "Google Search Console ainda não conectado"}
                  </div>
                  <p>{gsc.mensagem}</p>
                  {gsc.detalheErroGoogle && (
                    <p className="text-[11px] font-mono opacity-80 break-all">
                      Detalhe Google: {gsc.detalheErroGoogle}
                    </p>
                  )}
                  {gsc.clientEmail && (
                    <div className="p-2.5 rounded-xl bg-white dark:bg-[#070a13] border border-amber-200 dark:border-amber-500/30 font-mono text-[11px] break-all select-all">
                      {gsc.clientEmail}
                    </div>
                  )}
                  <div className="pt-1 flex flex-wrap gap-2">
                    {gsc.precisaAtivarApi ? (
                      <a
                        href="https://console.cloud.google.com/apis/library/searchconsole.googleapis.com"
                        target="_blank"
                        rel="noopener noreferrer"
                        className="px-3 py-1.5 rounded-xl bg-amber-600 hover:bg-amber-700 text-white font-semibold transition"
                      >
                        Ativar Google Search Console API ↗
                      </a>
                    ) : (
                      <a
                        href="https://search.google.com/search-console/users?resource_id=https%3A%2F%2Fintervia.net.br%2F"
                        target="_blank"
                        rel="noopener noreferrer"
                        className="px-3 py-1.5 rounded-xl bg-amber-600 hover:bg-amber-700 text-white font-semibold transition"
                      >
                        Adicionar Usuário no Search Console ↗
                      </a>
                    )}
                    <button
                      type="button"
                      disabled={carregandoGsc}
                      onClick={() => carregarSearchConsole(diasGsc)}
                      className="px-3 py-1.5 rounded-xl bg-white dark:bg-white/10 border border-amber-300 dark:border-white/15 font-semibold disabled:opacity-50"
                    >
                      {carregandoGsc ? "Testando conexão..." : "Testar Conexão Novamente"}
                    </button>
                  </div>
                </div>
              ) : gsc?.conectado && gsc.resumo ? (
                <div className="space-y-5">
                  <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
                    <div className="p-4 rounded-2xl bg-indigo-50/70 dark:bg-indigo-500/10 border border-indigo-200 dark:border-indigo-500/25">
                      <div className="text-[11px] font-semibold text-indigo-700 dark:text-indigo-300">Cliques Totais</div>
                      <div className="text-lg xl:text-[22px] font-heading font-extrabold text-slate-900 dark:text-white mt-1">
                        {gsc.resumo.cliques.toLocaleString("pt-BR")}
                      </div>
                      <div className="text-[10px] text-slate-500 dark:text-slate-400">
                        Período anterior: {gsc.resumo.cliquesAnterior.toLocaleString("pt-BR")}
                      </div>
                    </div>
                    <div className="p-4 rounded-2xl bg-cyan-50/70 dark:bg-cyan-500/10 border border-cyan-200 dark:border-cyan-500/25">
                      <div className="text-[11px] font-semibold text-cyan-700 dark:text-cyan-300">Impressões</div>
                      <div className="text-lg xl:text-[22px] font-heading font-extrabold text-slate-900 dark:text-white mt-1">
                        {gsc.resumo.impressoes.toLocaleString("pt-BR")}
                      </div>
                      <div className="text-[10px] text-slate-500 dark:text-slate-400">
                        Período anterior: {gsc.resumo.impressoesAnterior.toLocaleString("pt-BR")}
                      </div>
                    </div>
                    <div className="p-4 rounded-2xl bg-emerald-50/70 dark:bg-emerald-500/10 border border-emerald-200 dark:border-emerald-500/25">
                      <div className="text-[11px] font-semibold text-emerald-700 dark:text-emerald-300">CTR Médio</div>
                      <div className="text-lg xl:text-[22px] font-heading font-extrabold text-slate-900 dark:text-white mt-1">
                        {gsc.resumo.ctrPercentual}%
                      </div>
                      <div className="text-[10px] text-slate-500 dark:text-slate-400">Taxa de cliques</div>
                    </div>
                    <div className="p-4 rounded-2xl bg-purple-50/70 dark:bg-purple-500/10 border border-purple-200 dark:border-purple-500/25">
                      <div className="text-[11px] font-semibold text-purple-700 dark:text-purple-300">Posição Média</div>
                      <div className="text-lg xl:text-[22px] font-heading font-extrabold text-slate-900 dark:text-white mt-1">
                        {gsc.resumo.posicaoMedia > 0 ? `#${gsc.resumo.posicaoMedia}` : "—"}
                      </div>
                      <div className="text-[10px] text-slate-500 dark:text-slate-400">Ranking médio no Google</div>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                    <div className="p-4 rounded-2xl bg-slate-50 dark:bg-white/[0.03] border border-slate-200 dark:border-white/10 space-y-2.5">
                      <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300">
                        Principais Consultas (Buscas no Google)
                      </h3>
                      {gsc.topConsultas && gsc.topConsultas.length > 0 ? (
                        <div className="overflow-x-auto">
                          <table className="w-full text-left text-xs">
                            <thead>
                              <tr className="border-b border-slate-200 dark:border-white/10 text-slate-500">
                                <th className="py-1.5 pr-2">Consulta</th>
                                <th className="py-1.5 px-2 text-right">Cliques</th>
                                <th className="py-1.5 px-2 text-right">Impr.</th>
                                <th className="py-1.5 pl-2 text-right">Pos.</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-200/70 dark:divide-white/5">
                              {gsc.topConsultas.slice(0, 10).map((q, i) => (
                                <tr key={i}>
                                  <td className="py-1.5 pr-2 font-medium text-slate-800 dark:text-slate-200">{q.consulta}</td>
                                  <td className="py-1.5 px-2 text-right">{q.cliques}</td>
                                  <td className="py-1.5 px-2 text-right">{q.impressoes}</td>
                                  <td className="py-1.5 pl-2 text-right font-mono">#{q.posicao}</td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      ) : (
                        <p className="text-xs text-slate-500 dark:text-slate-400">
                          O Google Search Console ainda está processando os primeiros dados de consultas para esta propriedade recém-verificada (leva de 24h a 72h após o envio do sitemap).
                        </p>
                      )}
                    </div>

                    <div className="p-4 rounded-2xl bg-slate-50 dark:bg-white/[0.03] border border-slate-200 dark:border-white/10 space-y-2.5">
                      <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300">
                        Principais Páginas & Dispositivos
                      </h3>
                      {gsc.topPaginas && gsc.topPaginas.length > 0 ? (
                        <div className="overflow-x-auto">
                          <table className="w-full text-left text-xs">
                            <thead>
                              <tr className="border-b border-slate-200 dark:border-white/10 text-slate-500">
                                <th className="py-1.5 pr-2">Página</th>
                                <th className="py-1.5 px-2 text-right">Cliques</th>
                                <th className="py-1.5 px-2 text-right">Impr.</th>
                                <th className="py-1.5 pl-2 text-right">Pos.</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-200/70 dark:divide-white/5">
                              {gsc.topPaginas.slice(0, 10).map((pg, i) => (
                                <tr key={i}>
                                  <td className="py-1.5 pr-2 font-mono text-[11px] truncate max-w-[220px] text-slate-800 dark:text-slate-200">
                                    {pg.pagina.replace("https://intervia.net.br", "") || "/"}
                                  </td>
                                  <td className="py-1.5 px-2 text-right">{pg.cliques}</td>
                                  <td className="py-1.5 px-2 text-right">{pg.impressoes}</td>
                                  <td className="py-1.5 pl-2 text-right font-mono">#{pg.posicao}</td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      ) : (
                        <p className="text-xs text-slate-500 dark:text-slate-400">
                          Aguardando consolidação inicial de páginas pelo Google Search Console.
                        </p>
                      )}
                    </div>
                  </div>
                </div>
              ) : null}
            </div>

            {/* Checklist Técnico ao Vivo */}
            <div className="p-6 rounded-3xl bg-white dark:bg-[#0b1021]/80 border border-slate-200 dark:border-white/10 shadow-sm space-y-4">
              <h2 className="text-base font-heading font-bold text-slate-900 dark:text-white">
                Auditoria Técnica ao Vivo (Google Search, Barra do Garças, ChatGPT & Gemini)
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {dados.checklist.map((item) => (
                  <div
                    key={item.id}
                    className="p-3.5 rounded-2xl bg-slate-50 dark:bg-white/[0.03] border border-slate-200 dark:border-white/10 flex items-center justify-between gap-3"
                  >
                    <div>
                      <div className="text-xs font-semibold text-slate-900 dark:text-white">
                        {item.titulo}
                      </div>
                      <div className="text-[10px] font-mono text-slate-500 dark:text-slate-400">
                        {item.categoria} • +{item.peso} pts
                      </div>
                    </div>
                    <span
                      className={`text-[11px] font-bold px-2.5 py-1 rounded-full border shrink-0 ${
                        item.aprovado
                          ? "bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-500/15 dark:text-emerald-300 dark:border-emerald-500/30"
                          : "bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-500/15 dark:text-rose-300 dark:border-rose-500/30"
                      }`}
                    >
                      {item.aprovado ? "OK" : "Pendente"}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            {/* Tabela de Rank de Palavras-Chave */}
            <div className="p-6 rounded-3xl bg-white dark:bg-[#0b1021]/80 border border-slate-200 dark:border-white/10 shadow-sm space-y-4">
              <div>
                <h2 className="text-base font-heading font-bold text-slate-900 dark:text-white">
                  Rank por Palavra-Chave (Barra do Garças - MT & Segmentos)
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  Posições reais auditadas. Clique em "Testar no Google" para verificar ao vivo e atualize a posição conforme o ranqueamento evoluir.
                </p>
              </div>

              <div className="space-y-3">
                {dados.palavrasChave.map((p) => (
                  <div
                    key={p.id}
                    className="p-4 rounded-2xl bg-slate-50 dark:bg-white/[0.03] border border-slate-200 dark:border-white/10 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
                  >
                    <div className="space-y-1 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-sm font-bold text-slate-900 dark:text-white">
                          {p.palavraChave}
                        </span>
                        <span
                          className={`text-[10px] font-bold px-2.5 py-0.5 rounded-full border ${badgeStatus(
                            p.statusIndexacao
                          )}`}
                        >
                          {p.posicaoGoogle ? `#${p.posicaoGoogle} no Google` : p.statusIndexacao}
                        </span>
                        <span className="text-[10px] font-mono text-slate-500 dark:text-slate-400">
                          {p.cidadeRegiao} • {p.urlAlvo}
                        </span>
                      </div>
                      {p.concorrentesTopo && (
                        <p className="text-xs text-slate-600 dark:text-slate-300">
                          <strong>Topo atual:</strong> {p.concorrentesTopo}
                        </p>
                      )}
                      {p.observacoes && (
                        <p className="text-xs text-slate-500 dark:text-slate-400">{p.observacoes}</p>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      <a
                        href={`https://www.google.com/search?q=${encodeURIComponent(p.palavraChave)}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="px-3 py-1.5 rounded-xl text-xs font-semibold bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200 dark:bg-indigo-500/15 dark:hover:bg-indigo-500/25 dark:text-indigo-300 dark:border-indigo-500/30 transition"
                      >
                        Testar no Google ↗
                      </a>
                      <button
                        onClick={() => abrirEditar(p)}
                        className="px-3 py-1.5 rounded-xl text-xs font-semibold bg-white hover:bg-slate-100 text-slate-700 border border-slate-200 dark:bg-white/10 dark:hover:bg-white/15 dark:text-white dark:border-transparent transition"
                      >
                        Atualizar Rank
                      </button>
                      <button
                        onClick={() => excluirPalavraChave(p)}
                        className="px-3 py-1.5 rounded-xl text-xs font-semibold bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 dark:bg-rose-500/15 dark:hover:bg-rose-500/25 dark:text-rose-300 dark:border-rose-500/30 transition"
                      >
                        Excluir
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </>
        ) : null}

        {modalAberto && (
          <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
            <div className="w-full max-w-lg rounded-3xl bg-white dark:bg-[#0b1021] border border-slate-200 dark:border-white/15 p-6 shadow-2xl space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-heading font-bold text-slate-900 dark:text-white">
                  {editandoId ? "Atualizar Rank da Palavra-Chave" : "Nova Palavra-Chave"}
                </h2>
                <button
                  type="button"
                  onClick={() => setModalAberto(false)}
                  className="text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white font-bold"
                >
                  ✕
                </button>
              </div>
              <form onSubmit={salvarPalavraChave} className="space-y-3.5">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Palavra-Chave *
                  </label>
                  <input
                    type="text"
                    required
                    value={palavraChave}
                    onChange={(e) => setPalavraChave(e.target.value)}
                    className="w-full px-3.5 py-2 rounded-xl bg-slate-50 dark:bg-[#070a13] border border-slate-200 dark:border-white/15 text-sm text-slate-900 dark:text-white"
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                      Cidade / Região
                    </label>
                    <input
                      type="text"
                      value={cidadeRegiao}
                      onChange={(e) => setCidadeRegiao(e.target.value)}
                      className="w-full px-3.5 py-2 rounded-xl bg-slate-50 dark:bg-[#070a13] border border-slate-200 dark:border-white/15 text-xs text-slate-900 dark:text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                      URL Alvo
                    </label>
                    <input
                      type="text"
                      value={urlAlvo}
                      onChange={(e) => setUrlAlvo(e.target.value)}
                      className="w-full px-3.5 py-2 rounded-xl bg-slate-50 dark:bg-[#070a13] border border-slate-200 dark:border-white/15 text-xs text-slate-900 dark:text-white"
                    />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                      Posição no Google (1 = Top 1)
                    </label>
                    <input
                      type="number"
                      min={1}
                      placeholder="Ex: 1 (vazio se fora)"
                      value={posicaoGoogle}
                      onChange={(e) => setPosicaoGoogle(e.target.value)}
                      className="w-full px-3.5 py-2 rounded-xl bg-slate-50 dark:bg-[#070a13] border border-slate-200 dark:border-white/15 text-xs text-slate-900 dark:text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                      Status
                    </label>
                    <select
                      value={statusIndexacao}
                      onChange={(e) => setStatusIndexacao(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-[#070a13] border border-slate-200 dark:border-white/15 text-xs text-slate-900 dark:text-white"
                    >
                      <option value="TOP_3">Top 3 no Google</option>
                      <option value="INDEXADO_MARCA">Indexado (Marca)</option>
                      <option value="EM_INDEXACAO">Em Indexação</option>
                      <option value="FORA_TOP_5">Fora do Top 5</option>
                    </select>
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Concorrentes no Topo
                  </label>
                  <input
                    type="text"
                    value={concorrentesTopo}
                    onChange={(e) => setConcorrentesTopo(e.target.value)}
                    className="w-full px-3.5 py-2 rounded-xl bg-slate-50 dark:bg-[#070a13] border border-slate-200 dark:border-white/15 text-xs text-slate-900 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Observações / Plano de Ação
                  </label>
                  <textarea
                    rows={2}
                    value={observacoes}
                    onChange={(e) => setObservacoes(e.target.value)}
                    className="w-full px-3.5 py-2 rounded-xl bg-slate-50 dark:bg-[#070a13] border border-slate-200 dark:border-white/15 text-xs text-slate-900 dark:text-white"
                  />
                </div>
                <div className="flex justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setModalAberto(false)}
                    className="px-4 py-2 rounded-xl text-xs font-semibold bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300"
                  >
                    Cancelar
                  </button>
                  <button type="submit" disabled={salvando} className="btn-primario btn-sm !rounded-xl">
                    {salvando ? "Salvando..." : "Salvar"}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>
    </AdminLayout>
  );
}
