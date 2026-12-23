"use client";

import React, { useMemo, useState } from "react";

export interface HistoricoResultadoItem {
  id: string;
  dataIso: string;
  downloadMbps: number;
  uploadMbps: number;
  pingMs: number;
  jitterMs: number;
  tipoConexao: "wifi" | "lan" | "desconhecido";
  frequenciaWifi: "2.4ghz" | "5ghz" | "6ghz" | "nao_aplicavel";
  servidor?: string;
  localizacao?: string;
  provedor?: string;
  dispositivo?: "celular" | "tablet" | "navegador";
}

interface HistoricoResultadosSpeedtestProps {
  itens: HistoricoResultadoItem[];
  onExcluirItem: (id: string) => void;
  onLimparTudo: () => void;
}

function formatarDataHora(iso: string): { data: string; hora: string } {
  try {
    const d = new Date(iso);
    return {
      data: d.toLocaleDateString("pt-BR"),
      hora: d.toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" }),
    };
  } catch {
    return { data: "--", hora: "--" };
  }
}

function formatarMesAno(iso: string): string {
  try {
    const d = new Date(iso);
    return d.toLocaleDateString("pt-BR", { month: "short", year: "numeric" }).replace(".", "");
  } catch {
    return "";
  }
}

export function HistoricoResultadosSpeedtest({
  itens,
  onExcluirItem,
  onLimparTudo,
}: HistoricoResultadosSpeedtestProps) {
  const [metricaGrafico, setMetricaGrafico] = useState<"download" | "upload">("download");
  const [filtroConexao, setFiltroConexao] = useState<"todos" | "wifi" | "lan">("todos");
  const [copiadoId, setCopiadoId] = useState<string | null>(null);

  const filtrados = useMemo(() => {
    if (filtroConexao === "todos") return itens;
    return itens.filter((i) => i.tipoConexao === filtroConexao);
  }, [itens, filtroConexao]);

  // Ordem cronológica (mais antigo -> mais recente) para plotar no gráfico
  const pontosGrafico = useMemo(() => [...filtrados].reverse(), [filtrados]);

  const maxValor = useMemo(() => {
    const valores = pontosGrafico.map((p) => (metricaGrafico === "download" ? p.downloadMbps : p.uploadMbps));
    const maior = valores.length > 0 ? Math.max(...valores) : 300;
    return Math.max(100, Math.ceil(maior / 100) * 100);
  }, [pontosGrafico, metricaGrafico]);

  const marcasEixoY = useMemo(() => {
    const passo = maxValor / 3;
    return [Math.round(maxValor), Math.round(passo * 2), Math.round(passo), 0];
  }, [maxValor]);

  function compartilharItem(item: HistoricoResultadoItem) {
    const { data, hora } = formatarDataHora(item.dataIso);
    const resumo = `Teste de Velocidade Intervia (${data} ${hora})\n• Download: ${item.downloadMbps.toFixed(2)} Mbps\n• Upload: ${item.uploadMbps.toFixed(2)} Mbps\n• Ping: ${item.pingMs} ms\n• Servidor: ${item.servidor || "Intervia — Barra do Garças/MT"}\n• Provedor: ${item.provedor || "Intervia"}`;
    if (typeof navigator !== "undefined" && navigator.clipboard) {
      navigator.clipboard.writeText(resumo).catch(() => {});
    }
    setCopiadoId(item.id);
    setTimeout(() => setCopiadoId((atual) => (atual === item.id ? null : atual)), 2000);
  }

  function exportarCsv() {
    if (filtrados.length === 0) return;
    const linhas = [
      "Data,Hora,Ping_ms,Download_Mbps,Upload_Mbps,Conexao,Servidor,Localizacao,Provedor",
      ...filtrados.map((item) => {
        const { data, hora } = formatarDataHora(item.dataIso);
        return `"${data}","${hora}",${item.pingMs},${item.downloadMbps.toFixed(2)},${item.uploadMbps.toFixed(2)},"${item.tipoConexao}","${(item.servidor || "Intervia").replace(/"/g, "")}","${(item.localizacao || "").replace(/"/g, "")}","${(item.provedor || "").replace(/"/g, "")}"`;
      }),
    ];
    const blob = new Blob([linhas.join("\n")], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "historico-teste-velocidade-intervia.csv";
    a.click();
    URL.revokeObjectURL(url);
  }

  const dataInicio = pontosGrafico.length > 0 ? formatarMesAno(pontosGrafico[0].dataIso) : formatarMesAno(new Date().toISOString());
  const dataFim =
    pontosGrafico.length > 0
      ? formatarMesAno(pontosGrafico[pontosGrafico.length - 1].dataIso)
      : dataInicio;

  return (
    <div
      id="historico-resultados"
      className="rounded-3xl border border-[#BDBCBC]/80 dark:border-slate-800 bg-white dark:bg-[#0E152B] overflow-hidden shadow-sm"
    >
      {/* Cabeçalho estilo Speedtest Results History */}
      <div className="px-6 py-4 bg-white dark:bg-[#0E152B] border-b border-slate-200/80 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-xl sm:text-2xl font-bold text-[#283583] dark:text-white tracking-tight">
          Histórico de Resultados
        </h2>
        <div className="flex items-center gap-3 text-xs">
          {filtrados.length > 0 && (
            <>
              <button
                type="button"
                onClick={exportarCsv}
                className="font-semibold text-[#0086CD] dark:text-[#88D1F5] hover:underline"
              >
                Exportar CSV
              </button>
              <button
                type="button"
                onClick={onLimparTudo}
                className="font-semibold text-slate-500 hover:text-[#E40521]"
              >
                Limpar tudo
              </button>
            </>
          )}
        </div>
      </div>

      {/* Faixa Azul Intervia (igual faixa azul do Speedtest) */}
      <div className="bg-[#0086CD] text-white px-6 py-2.5 text-center text-xs sm:text-sm font-medium">
        Seus testes ficam salvos automaticamente neste navegador para acompanhar a evolução da sua velocidade (Download, Upload e Ping).
      </div>

      {/* Barra de controles do gráfico (Download | Upload | Todos | Wi-Fi | Cabo LAN) */}
      <div className="px-6 py-3.5 bg-[#F8FAFC] dark:bg-[#070B19] border-b border-slate-200/80 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3 text-xs">
        <div className="flex flex-wrap items-center gap-4">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMetricaGrafico("download")}
              className={`inline-flex items-center gap-1.5 pb-0.5 font-bold transition-colors border-b-2 ${
                metricaGrafico === "download"
                  ? "border-[#0086CD] text-[#283583] dark:text-white"
                  : "border-transparent text-slate-500 hover:text-[#283583] dark:hover:text-white"
              }`}
            >
              <span className="text-[#0086CD]">↓</span> Download
            </button>
            <button
              type="button"
              onClick={() => setMetricaGrafico("upload")}
              className={`inline-flex items-center gap-1.5 pb-0.5 font-bold transition-colors border-b-2 ${
                metricaGrafico === "upload"
                  ? "border-[#283583] text-[#283583] dark:text-white"
                  : "border-transparent text-slate-500 hover:text-[#283583] dark:hover:text-white"
              }`}
            >
              <span className="text-[#283583] dark:text-[#88D1F5]">↑</span> Upload
            </button>
          </div>

          <span className="hidden sm:inline-block h-4 w-px bg-slate-300 dark:bg-slate-700" />

          <div className="flex items-center gap-3">
            {(
              [
                { id: "todos", rotulo: "Todos os Resultados" },
                { id: "wifi", rotulo: "Somente Wi-Fi" },
                { id: "lan", rotulo: "Somente Cabo (LAN)" },
              ] as const
            ).map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => setFiltroConexao(f.id)}
                className={`pb-0.5 font-semibold transition-colors border-b-2 ${
                  filtroConexao === f.id
                    ? "border-[#283583] text-[#283583] dark:border-[#88D1F5] dark:text-white"
                    : "border-transparent text-slate-500 hover:text-[#283583] dark:hover:text-white"
                }`}
              >
                {f.rotulo}
              </button>
            ))}
          </div>
        </div>

        <span className="text-[11px] text-slate-500">
          {filtrados.length} {filtrados.length === 1 ? "medição registrada" : "medições registradas"}
        </span>
      </div>

      {/* Gráfico SVG Estilo Speedtest Results History */}
      <div className="px-6 pt-5 pb-4 bg-[#F8FAFC] dark:bg-[#070B19] border-b border-slate-200/80 dark:border-slate-800">
        <div className="relative w-full">
          <svg
            viewBox="0 0 800 180"
            className="w-full h-44 sm:h-48 overflow-visible"
            role="img"
            aria-label={`Gráfico histórico de ${metricaGrafico === "download" ? "Download" : "Upload"} em Mbps`}
          >
            {/* Linhas horizontais de grade e rótulos do eixo Y */}
            {marcasEixoY.map((val, idx) => {
              const y = 20 + idx * 45;
              return (
                <g key={val}>
                  <line
                    x1="48"
                    y1={y}
                    x2="785"
                    y2={y}
                    stroke="currentColor"
                    className="text-slate-200 dark:text-slate-800"
                    strokeWidth="1"
                  />
                  <text
                    x="40"
                    y={y + 4}
                    textAnchor="end"
                    className="fill-slate-500 text-[11px] font-medium"
                  >
                    {val === 0 ? "Mbps" : val}
                  </text>
                </g>
              );
            })}

            {/* Linha suave ligando os pontos quando houver 2+ testes */}
            {pontosGrafico.length >= 2 && (
              <polyline
                fill="none"
                stroke={metricaGrafico === "download" ? "#0086CD" : "#283583"}
                strokeWidth="2"
                strokeOpacity="0.35"
                points={pontosGrafico
                  .map((p, idx) => {
                    const val = metricaGrafico === "download" ? p.downloadMbps : p.uploadMbps;
                    const x = 65 + (idx / Math.max(1, pontosGrafico.length - 1)) * 700;
                    const y = 155 - Math.min(1, val / maxValor) * 135;
                    return `${x},${y}`;
                  })
                  .join(" ")}
              />
            )}

            {/* Pontos de cada medição */}
            {pontosGrafico.map((p, idx) => {
              const val = metricaGrafico === "download" ? p.downloadMbps : p.uploadMbps;
              const x =
                pontosGrafico.length === 1
                  ? 415
                  : 65 + (idx / Math.max(1, pontosGrafico.length - 1)) * 700;
              const y = 155 - Math.min(1, val / maxValor) * 135;
              const corPonto =
                p.dispositivo === "celular"
                  ? "#0086CD"
                  : p.dispositivo === "tablet"
                  ? "#7C3AED"
                  : "#E40521";
              const { data, hora } = formatarDataHora(p.dataIso);
              return (
                <g key={p.id}>
                  <circle cx={x} cy={y} r="7" fill={corPonto} fillOpacity="0.18" />
                  <circle cx={x} cy={y} r="3.5" fill={corPonto}>
                    <title>{`${data} ${hora} — ${metricaGrafico === "download" ? "Download" : "Upload"}: ${val.toFixed(2)} Mbps (Ping ${p.pingMs} ms)`}</title>
                  </circle>
                </g>
              );
            })}

            {pontosGrafico.length === 0 && (
              <text
                x="415"
                y="95"
                textAnchor="middle"
                className="fill-slate-400 text-xs font-medium"
              >
                Clique em &quot;Iniciar Teste de Velocidade&quot; acima para registrar sua primeira medição no gráfico.
              </text>
            )}
          </svg>

          {/* Rodapé do Gráfico: Datas + Legenda Celular / Tablet / Navegador */}
          <div className="mt-1 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500">
            <span className="font-medium capitalize">{dataInicio}</span>
            <div className="flex items-center gap-4">
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-[#0086CD]" /> Celular
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-[#7C3AED]" /> Tablet
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-[#E40521]" /> Navegador
              </span>
            </div>
            <span className="font-medium capitalize">{dataFim}</span>
          </div>
        </div>
      </div>

      {/* Tabela de Histórico (Data/Hora | Ping | Download | Upload | Servidor/Local | Provedor | Ações) */}
      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="bg-slate-100/90 dark:bg-[#0B1021] border-b border-slate-200 dark:border-slate-800 text-[11px] font-bold text-slate-600 dark:text-slate-300">
              <th className="py-3.5 px-5">Data/Hora ↓</th>
              <th className="py-3.5 px-4 text-right">
                <span className="text-amber-500">⚡</span> Ping
                <span className="block text-[10px] font-normal text-slate-400">ms</span>
              </th>
              <th className="py-3.5 px-4 text-right">
                <span className="text-[#0086CD]">↓</span> Download
                <span className="block text-[10px] font-normal text-slate-400">Mbps</span>
              </th>
              <th className="py-3.5 px-4 text-right">
                <span className="text-[#283583] dark:text-[#88D1F5]">↑</span> Upload
                <span className="block text-[10px] font-normal text-slate-400">Mbps</span>
              </th>
              <th className="py-3.5 px-4">Servidor / Local</th>
              <th className="py-3.5 px-4">Provedor</th>
              <th className="py-3.5 px-5 text-right">Ações</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200/70 dark:divide-slate-800 text-xs sm:text-sm">
            {filtrados.length === 0 ? (
              <tr>
                <td colSpan={7} className="py-10 px-6 text-center text-xs text-slate-500">
                  Nenhum resultado salvo ainda para este filtro. Execute um teste acima para começar seu histórico.
                </td>
              </tr>
            ) : (
              filtrados.map((item) => {
                const { data, hora } = formatarDataHora(item.dataIso);
                return (
                  <tr
                    key={item.id}
                    className="hover:bg-[#F8FAFC] dark:hover:bg-white/[0.02] transition-colors"
                  >
                    <td className="py-3.5 px-5 whitespace-nowrap">
                      <div className="flex items-center gap-3">
                        <div className="flex flex-col items-center gap-0.5 text-slate-400" title={item.tipoConexao === "lan" ? "Cabo (LAN)" : "Wi-Fi"}>
                          <span className="text-[11px]">{item.dispositivo === "celular" ? "📱" : "💻"}</span>
                          <span className="text-[10px] font-bold text-[#0086CD]">
                            {item.tipoConexao === "lan" ? "LAN" : "Wi-Fi"}
                          </span>
                        </div>
                        <div>
                          <div className="font-semibold text-[#283583] dark:text-white">{data}</div>
                          <div className="text-[11px] text-slate-500">{hora}</div>
                        </div>
                      </div>
                    </td>
                    <td className="py-3.5 px-4 text-right font-semibold text-[#4A4A49] dark:text-slate-200 tabular-nums">
                      {item.pingMs}
                    </td>
                    <td className="py-3.5 px-4 text-right font-bold text-[#283583] dark:text-white tabular-nums">
                      {item.downloadMbps.toFixed(2)}
                    </td>
                    <td className="py-3.5 px-4 text-right font-bold text-[#0086CD] dark:text-[#88D1F5] tabular-nums">
                      {item.uploadMbps.toFixed(2)}
                    </td>
                    <td className="py-3.5 px-4">
                      <div className="font-bold text-[#283583] dark:text-white text-xs sm:text-sm">
                        {item.servidor || "INTERVIA FIBRA"}
                      </div>
                      <div className="text-[11px] text-slate-500">
                        {item.localizacao || "Barra do Garças/MT"}
                      </div>
                    </td>
                    <td className="py-3.5 px-4 text-xs font-semibold text-slate-600 dark:text-slate-300 uppercase">
                      {item.provedor || "Intervia"}
                    </td>
                    <td className="py-3.5 px-5 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => compartilharItem(item)}
                          title="Copiar resultado para compartilhar"
                          className="rounded-lg border border-slate-200 dark:border-slate-700 px-2.5 py-1 text-[11px] font-semibold text-[#283583] dark:text-[#88D1F5] hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                        >
                          {copiadoId === item.id ? "Copiado ✓" : "Compartilhar"}
                        </button>
                        <button
                          type="button"
                          onClick={() => onExcluirItem(item.id)}
                          title="Excluir este resultado"
                          aria-label="Excluir resultado"
                          className="rounded-lg border border-slate-200 dark:border-slate-700 p-1.5 text-slate-400 hover:text-[#E40521] hover:border-[#E40521]/40 transition-colors"
                        >
                          <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                          </svg>
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {/* Rodapé Paginação/Contagem (igual "1 - 4 of 4") */}
      <div className="px-6 py-3 bg-slate-100/90 dark:bg-[#0B1021] border-t border-slate-200 dark:border-slate-800 text-xs font-medium text-slate-500 flex items-center justify-between">
        <span>
          {filtrados.length === 0 ? "0 resultados" : `1 - ${filtrados.length} de ${filtrados.length}`}
        </span>
        <span>Armazenado localmente neste dispositivo</span>
      </div>
    </div>
  );
}
