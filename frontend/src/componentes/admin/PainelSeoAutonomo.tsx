"use client";

import { useCallback, useEffect, useState } from "react";
import { requisicaoApi } from "@/lib/api";
import Botao from "@/componentes/ui/botao";
import Skeleton from "@/componentes/ui/skeleton";

interface DecisaoSeo {
  id: number;
  tipoAcao: "META_OVERRIDE" | "FAQ_ESTRATEGICA" | "ALERTA_CRO_UX" | "DEFESA_CTR" | string;
  caminhoAlvo: string;
  palavraChaveAlvo: string | null;
  diagnostico: string;
  justificativaDados: string;
  valorAnterior: Record<string, any> | null;
  valorProposto: Record<string, any> | null;
  impactoEstimado: "ALTO" | "MEDIO" | "BAIXO" | string;
  confiancaScore: number;
  status: "PENDENTE" | "APLICADA" | "REVERTIDA" | "REJEITADA" | string;
  modoExecucao: string;
  aplicadoEm: string | null;
  revertidoEm: string | null;
  criadoEm: string;
}

interface MetaOverrideAtivo {
  id: number;
  caminho: string;
  metaTitulo: string;
  metaDescricao: string;
  atualizadoEm: string;
}

interface DadosPainelSeoAutonomo {
  resumo: {
    decisoesPendentes: number;
    decisoesAplicadas: number;
    decisoesRevertidas: number;
    overridesAtivos: number;
    palavrasMonitoradas: number;
    avaliacoesGbpEmCache: number;
    ultimaExecucaoEm: string | null;
  };
  decisoesPendentes: DecisaoSeo[];
  historicoDecisoes: DecisaoSeo[];
  overridesAtivos: MetaOverrideAtivo[];
}

const ROTULO_TIPO_ACAO: Record<string, { label: string; cor: string }> = {
  META_OVERRIDE: {
    label: "Meta Override (Snippet)",
    cor: "bg-indigo-100 text-indigo-800 dark:bg-indigo-950/60 dark:text-indigo-300 border-indigo-200 dark:border-indigo-800/60",
  },
  DEFESA_CTR: {
    label: "Defesa de CTR (Top 3)",
    cor: "bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800/60",
  },
  FAQ_ESTRATEGICA: {
    label: "FAQ Estratégica (GEO)",
    cor: "bg-sky-100 text-sky-800 dark:bg-sky-950/60 dark:text-sky-300 border-sky-200 dark:border-sky-800/60",
  },
  ALERTA_CRO_UX: {
    label: "Alerta UX / CRO",
    cor: "bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300 border-amber-200 dark:border-amber-800/60",
  },
};

function formatarDataHora(iso: string | null | undefined): string {
  if (!iso) return "—";
  try {
    return new Date(iso).toLocaleString("pt-BR", {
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

export default function PainelSeoAutonomo() {
  const [dados, setDados] = useState<DadosPainelSeoAutonomo | null>(null);
  const [carregando, setCarregando] = useState(true);
  const [executandoId, setExecutandoId] = useState<string | null>(null);
  const [pilotoAutomatico, setPilotoAutomatico] = useState(false);
  const [mensagem, setMensagem] = useState<{ tipo: "sucesso" | "erro"; texto: string } | null>(null);

  const carregarPainel = useCallback(async () => {
    setCarregando(true);
    try {
      const res = await requisicaoApi<DadosPainelSeoAutonomo>("/admin/seo-autonomo/painel");
      if (res.sucesso && res.dados) {
        setDados(res.dados);
      } else {
        setMensagem({
          tipo: "erro",
          texto: res.erro?.mensagem || "Não foi possível carregar o Motor Autônomo de SEO.",
        });
      }
    } catch {
      setMensagem({ tipo: "erro", texto: "Erro de comunicação ao carregar o Motor Autônomo de SEO." });
    } finally {
      setCarregando(false);
    }
  }, []);

  useEffect(() => {
    carregarPainel();
  }, [carregarPainel]);

  const executarCiclo = async () => {
    setExecutandoId("executar_ciclo");
    setMensagem(null);
    try {
      const res = await requisicaoApi<any>("/admin/seo-autonomo/executar", {
        method: "POST",
        body: JSON.stringify({ modoPilotoAutomatico: pilotoAutomatico }),
      });

      if (res.sucesso && res.dados) {
        if (res.dados.painel) {
          setDados(res.dados.painel);
        } else {
          await carregarPainel();
        }
        setMensagem({
          tipo: "sucesso",
          texto: `Análise concluída: ${res.dados.novasPropostasCriadas || 0} nova(s) proposta(s) gerada(s), ${res.dados.aplicadasAutomaticamente || 0} aplicada(s) automaticamente e ${res.dados.snapshotsSalvos || 0} snapshot(s) salvo(s).`,
        });
      } else {
        setMensagem({
          tipo: "erro",
          texto: res.erro?.mensagem || "Falha ao executar o ciclo do Motor Autônomo.",
        });
      }
    } catch {
      setMensagem({ tipo: "erro", texto: "Erro de rede ao executar ciclo de análise." });
    } finally {
      setExecutandoId(null);
    }
  };

  const agirSobreDecisao = async (
    id: number,
    acao: "aprovar" | "rejeitar" | "reverter"
  ) => {
    setExecutandoId(`${acao}_${id}`);
    setMensagem(null);
    try {
      const res = await requisicaoApi<any>(`/admin/seo-autonomo/decisoes/${id}/${acao}`, {
        method: "POST",
      });

      if (res.sucesso) {
        const textoAcao =
          acao === "aprovar"
            ? "Decisão aprovada, publicada com sanitização XSS e cache ISR revalidado."
            : acao === "reverter"
            ? "Rollback executado com sucesso e cache ISR revalidado."
            : "Decisão rejeitada e arquivada na trilha de auditoria.";
        setMensagem({ tipo: "sucesso", texto: textoAcao });
        await carregarPainel();
      } else {
        setMensagem({
          tipo: "erro",
          texto: res.erro?.mensagem || `Não foi possível ${acao} a decisão #${id}.`,
        });
      }
    } catch {
      setMensagem({ tipo: "erro", texto: "Erro de rede ao processar ação sobre a decisão." });
    } finally {
      setExecutandoId(null);
    }
  };

  if (carregando && !dados) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-28 w-full rounded-2xl" />
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <Skeleton className="h-24 rounded-2xl" />
          <Skeleton className="h-24 rounded-2xl" />
          <Skeleton className="h-24 rounded-2xl" />
          <Skeleton className="h-24 rounded-2xl" />
        </div>
        <Skeleton className="h-64 w-full rounded-2xl" />
      </div>
    );
  }

  const resumo = dados?.resumo;

  return (
    <div className="space-y-6">
      {/* Cabeçalho Operacional do Motor Autônomo */}
      <div className="rounded-2xl bg-gradient-to-br from-slate-900 via-indigo-950/90 to-slate-900 border border-indigo-500/30 p-6 text-white shadow-lg">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div className="space-y-1.5">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-indigo-500/20 border border-indigo-400/30 text-indigo-200 text-xs font-semibold">
              <span>Motor Autônomo de SEO Local & GEO</span>
              <span>•</span>
              <span>Vale do Araguaia (MT / GO)</span>
            </div>
            <h2 className="text-sm font-bold tracking-tight">
              Inteligência Contínua para Top 1 em Barra do Garças, Pontal do Araguaia e Aragarças
            </h2>
            <p className="text-sm text-slate-300 max-w-3xl">
              Cruza dados reais do Google Search Console, GA4 e palavras-chave regionais para detectar Quick Wins
              (posições 4–15), defender CTR no Top 3 e publicar Meta Overrides ou FAQs estruturadas com sanitização XSS
              e rollback em 1 clique.
            </p>
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 shrink-0">
            <label className="inline-flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl bg-white/5 border border-white/10 text-xs text-slate-200 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={pilotoAutomatico}
                onChange={(e) => setPilotoAutomatico(e.target.checked)}
                className="rounded border-slate-500 text-indigo-500 focus:ring-indigo-500"
              />
              <span>Piloto Automático (Confiança ≥ 88%)</span>
            </label>

            <Botao
              type="button"
              variante="primario"
              tamanho="sm"
              carregando={executandoId === "executar_ciclo"}
              onClick={executarCiclo}
              className="!rounded-xl !px-5 !py-2.5"
            >
              Executar Análise Agora
            </Botao>
          </div>
        </div>
      </div>

      {mensagem && (
        <div
          className={`rounded-xl border px-4 py-3 text-sm font-medium ${
            mensagem.tipo === "sucesso"
              ? "bg-emerald-50 border-emerald-200 text-emerald-800 dark:bg-emerald-950/40 dark:border-emerald-800 dark:text-emerald-200"
              : "bg-rose-50 border-rose-200 text-rose-800 dark:bg-rose-950/40 dark:border-rose-800 dark:text-rose-200"
          }`}
        >
          {mensagem.texto}
        </div>
      )}

      {/* KPIs do Motor */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-4 shadow-sm">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Decisões Pendentes</p>
          <p className="mt-1 text-lg xl:text-[22px] font-bold text-indigo-600 dark:text-indigo-400">
            {resumo?.decisoesPendentes ?? 0}
          </p>
          <p className="mt-1 text-[11px] text-slate-500">Aguardando aprovação em 1 clique</p>
        </div>

        <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-4 shadow-sm">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Otimizações Aplicadas</p>
          <p className="mt-1 text-lg xl:text-[22px] font-bold text-emerald-600 dark:text-emerald-400">
            {resumo?.decisoesAplicadas ?? 0}
          </p>
          <p className="mt-1 text-[11px] text-slate-500">
            {resumo?.decisoesRevertidas ?? 0} revertida(s) via rollback
          </p>
        </div>

        <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-4 shadow-sm">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Meta Overrides Ativos</p>
          <p className="mt-1 text-lg xl:text-[22px] font-bold text-slate-900 dark:text-white">
            {resumo?.overridesAtivos ?? 0}
          </p>
          <p className="mt-1 text-[11px] text-slate-500">Servidos em SSR/ISR para o Google</p>
        </div>

        <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-4 shadow-sm">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Última Varredura</p>
          <p className="mt-1 text-sm font-bold text-slate-900 dark:text-white">
            {formatarDataHora(resumo?.ultimaExecucaoEm)}
          </p>
          <p className="mt-1 text-[11px] text-slate-500">
            {resumo?.palavrasMonitoradas ?? 0} palavras-chave monitoradas
          </p>
        </div>
      </div>

      {/* Fila de Decisões Pendentes */}
      <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-6 shadow-sm space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-base font-bold text-slate-900 dark:text-white">
              Fila de Decisões Pendentes de Aprovação
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Todas as propostas passam por sanitização anti-XSS e revalidam o cache ISR automaticamente ao aprovar.
            </p>
          </div>
          <Botao type="button" variante="secundario" tamanho="sm" onClick={carregarPainel} className="!rounded-xl">
            Atualizar Fila
          </Botao>
        </div>

        {!dados?.decisoesPendentes?.length ? (
          <div className="rounded-xl border border-dashed border-slate-300 dark:border-slate-700 p-8 text-center">
            <p className="text-sm font-medium text-slate-700 dark:text-slate-300">
              Nenhuma decisão pendente no momento.
            </p>
            <p className="mt-1 text-xs text-slate-500">
              Clique em <strong>Executar Análise Agora</strong> para coletar métricas do Search Console + GA4 e gerar
              novas otimizações regionais.
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {dados.decisoesPendentes.map((dec) => {
              const badge = ROTULO_TIPO_ACAO[dec.tipoAcao] || {
                label: dec.tipoAcao,
                cor: "bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300 border-slate-200 dark:border-slate-700",
              };

              return (
                <div
                  key={dec.id}
                  className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/60 p-4 space-y-3"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className={`px-2.5 py-0.5 rounded-full text-xs font-semibold border ${badge.cor}`}>
                        {badge.label}
                      </span>
                      <code className="px-2 py-0.5 rounded bg-slate-200/80 dark:bg-slate-800 text-xs font-mono text-slate-800 dark:text-slate-200">
                        {dec.caminhoAlvo}
                      </code>
                      <span className="text-xs font-semibold text-emerald-600 dark:text-emerald-400">
                        Confiança: {dec.confiancaScore}%
                      </span>
                      <span className="text-xs text-slate-500">Impacto: {dec.impactoEstimado}</span>
                    </div>

                    <div className="flex items-center gap-2">
                      <Botao
                        type="button"
                        variante="primario"
                        tamanho="sm"
                        carregando={executandoId === `aprovar_${dec.id}`}
                        onClick={() => agirSobreDecisao(dec.id, "aprovar")}
                        className="!rounded-lg"
                      >
                        Aprovar & Publicar
                      </Botao>
                      <Botao
                        type="button"
                        variante="secundario"
                        tamanho="sm"
                        carregando={executandoId === `rejeitar_${dec.id}`}
                        onClick={() => agirSobreDecisao(dec.id, "rejeitar")}
                        className="!rounded-lg"
                      >
                        Rejeitar
                      </Botao>
                    </div>
                  </div>

                  <div className="space-y-1">
                    <p className="text-sm font-semibold text-slate-900 dark:text-white">{dec.diagnostico}</p>
                    <p className="text-xs text-slate-600 dark:text-slate-400">{dec.justificativaDados}</p>
                  </div>

                  {dec.valorProposto && (
                    <div className="rounded-lg bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-3 text-xs space-y-1.5">
                      {dec.valorProposto.metaTitulo && (
                        <div>
                          <span className="font-semibold text-slate-500">Meta Title proposto ({String(dec.valorProposto.metaTitulo).length} chars): </span>
                          <span className="text-slate-900 dark:text-white font-medium">
                            {dec.valorProposto.metaTitulo}
                          </span>
                        </div>
                      )}
                      {dec.valorProposto.metaDescricao && (
                        <div>
                          <span className="font-semibold text-slate-500">Meta Description proposta ({String(dec.valorProposto.metaDescricao).length} chars): </span>
                          <span className="text-slate-700 dark:text-slate-300">
                            {dec.valorProposto.metaDescricao}
                          </span>
                        </div>
                      )}
                      {dec.valorProposto.pergunta && (
                        <div>
                          <span className="font-semibold text-slate-500">FAQ proposta: </span>
                          <span className="text-slate-900 dark:text-white font-medium">
                            {dec.valorProposto.pergunta}
                          </span>
                          <p className="mt-1 text-slate-600 dark:text-slate-400">{dec.valorProposto.resposta}</p>
                        </div>
                      )}
                      {dec.valorProposto.recomendacao && (
                        <div>
                          <span className="font-semibold text-slate-500">Ação recomendada: </span>
                          <span className="text-slate-700 dark:text-slate-300">
                            {dec.valorProposto.recomendacao}
                          </span>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Histórico com Rollback em 1 clique */}
      <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-6 shadow-sm space-y-4">
        <div>
          <h3 className="text-base font-bold text-slate-900 dark:text-white">
            Histórico de Execuções & Rollback Instantâneo
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Todas as alterações aplicadas ficam auditadas e podem ser revertidas em 1 clique.
          </p>
        </div>

        {!dados?.historicoDecisoes?.length ? (
          <p className="text-xs text-slate-500">Nenhuma decisão aplicada ou rejeitada ainda.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500">
                  <th className="py-2 pr-3">ID</th>
                  <th className="py-2 pr-3">Ação</th>
                  <th className="py-2 pr-3">Rota</th>
                  <th className="py-2 pr-3">Status</th>
                  <th className="py-2 pr-3">Data</th>
                  <th className="py-2 text-right">Governança</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70">
                {dados.historicoDecisoes.map((item) => (
                  <tr key={item.id}>
                    <td className="py-2.5 pr-3 font-mono text-slate-500">#{item.id}</td>
                    <td className="py-2.5 pr-3 font-medium text-slate-900 dark:text-white">{item.tipoAcao}</td>
                    <td className="py-2.5 pr-3 font-mono text-slate-600 dark:text-slate-300">{item.caminhoAlvo}</td>
                    <td className="py-2.5 pr-3">
                      <span
                        className={`px-2 py-0.5 rounded-full text-[11px] font-semibold ${
                          item.status === "APLICADA"
                            ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300"
                            : item.status === "REVERTIDA"
                            ? "bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300"
                            : "bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300"
                        }`}
                      >
                        {item.status}
                      </span>
                    </td>
                    <td className="py-2.5 pr-3 text-slate-500">
                      {formatarDataHora(item.aplicadoEm || item.revertidoEm || item.criadoEm)}
                    </td>
                    <td className="py-2.5 text-right">
                      {item.status === "APLICADA" ? (
                        <Botao
                          type="button"
                          variante="secundario"
                          tamanho="sm"
                          carregando={executandoId === `reverter_${item.id}`}
                          onClick={() => agirSobreDecisao(item.id, "reverter")}
                          className="!rounded-lg !text-xs"
                        >
                          Reverter (Rollback)
                        </Botao>
                      ) : (
                        <span className="text-slate-400">—</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
