"use client";

import React, { useCallback, useEffect, useState } from "react";
import AdminLayout from "@/componentes/AdminLayout";
import CabecalhoPagina from "@/componentes/admin/CabecalhoPagina";
import AdminMobileCard from "@/componentes/admin/AdminMobileCard";
import Badge from "@/componentes/ui/badge";
import Botao from "@/componentes/ui/botao";
import Modal from "@/componentes/ui/modal";
import { requisicaoApi } from "@/lib/api";

interface SpeedtestConfigDTO {
  id: number;
  modoOperacao: "ookla_embed" | "ookla_api" | "engine_local";
  ooklaEmbedUrl: string | null;
  ooklaServerId: string | null;
  tituloPagina: string;
  subtituloPagina: string;
  mensagemDicaWifi: string;
  mensagemDicaLan: string;
  exibirIpCliente: boolean;
  permitirHistoricoPublico: boolean;
  ativo: boolean;
}

interface ResultadoTesteAdmin {
  id: number;
  downloadMbps: number;
  uploadMbps: number;
  pingMs: number;
  jitterMs: number;
  tipoConexao: string;
  frequenciaWifi: string;
  ipCliente: string | null;
  ipMascarado: string;
  servidorUtilizado: string;
  diagnosticoGerado: string | null;
  createdAt: string;
}

interface ResumoResultados {
  total: number;
  mediaDownloadMbps: number;
  mediaPingMs: number;
  totalWifi: number;
  totalLan: number;
}

export default function AdminSpeedtestPage() {
  const [aba, setAba] = useState<"config" | "historico">("config");
  const [config, setConfig] = useState<SpeedtestConfigDTO | null>(null);
  const [resultados, setResultados] = useState<ResultadoTesteAdmin[]>([]);
  const [resumo, setResumo] = useState<ResumoResultados>({
    total: 0,
    mediaDownloadMbps: 0,
    mediaPingMs: 0,
    totalWifi: 0,
    totalLan: 0,
  });

  const [carregando, setCarregando] = useState(true);
  const [salvando, setSalvando] = useState(false);
  const [busca, setBusca] = useState("");
  const [filtroTipo, setFiltroTipo] = useState("todos");
  const [excluindo, setExcluindo] = useState<ResultadoTesteAdmin | null>(null);
  const [excluindoReg, setExcluindoReg] = useState(false);
  const [toast, setToast] = useState<{ tipo: "sucesso" | "erro"; texto: string } | null>(null);

  const mostrarToast = useCallback((tipo: "sucesso" | "erro", texto: string) => {
    setToast({ tipo, texto });
    setTimeout(() => setToast((atual) => (atual?.texto === texto ? null : atual)), 4500);
  }, []);

  const carregarTudo = useCallback(async () => {
    setCarregando(true);
    try {
      const qs = new URLSearchParams();
      if (filtroTipo !== "todos") qs.set("tipoConexao", filtroTipo);
      if (busca.trim()) qs.set("busca", busca.trim());

      const [resCfg, resHist] = await Promise.all([
        requisicaoApi<SpeedtestConfigDTO>("/admin/speedtest/config"),
        requisicaoApi<any>(`/admin/speedtest/resultados?${qs.toString()}`),
      ]);

      if (resCfg.sucesso && resCfg.dados) {
        setConfig(resCfg.dados);
      }
      if (resHist.sucesso) {
        setResultados(Array.isArray(resHist.dados) ? resHist.dados : []);
        if ((resHist as any).resumo) setResumo((resHist as any).resumo);
      }
    } catch {
      mostrarToast("erro", "Falha ao carregar painel do Teste de Velocidade.");
    } finally {
      setCarregando(false);
    }
  }, [busca, filtroTipo, mostrarToast]);

  useEffect(() => {
    carregarTudo();
  }, [carregarTudo]);

  const handleSalvarConfig = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!config) return;
    setSalvando(true);
    try {
      const res = await requisicaoApi<SpeedtestConfigDTO>("/admin/speedtest/config", {
        method: "PUT",
        body: JSON.stringify(config),
      });
      if (res.sucesso && res.dados) {
        setConfig(res.dados);
        mostrarToast("sucesso", "Configurações do Speedtest salvas com sucesso!");
      } else {
        mostrarToast("erro", (res as any).erro?.mensagem || "Verifique a URL oficial da Ookla ou os campos.");
      }
    } finally {
      setSalvando(false);
    }
  };

  const confirmarExclusao = async () => {
    if (!excluindo) return;
    setExcluindoReg(true);
    const res = await requisicaoApi(`/admin/speedtest/resultados/${excluindo.id}`, { method: "DELETE" });
    setExcluindoReg(false);
    if (res.sucesso) {
      mostrarToast("sucesso", "Registro de medição removido.");
      setExcluindo(null);
      await carregarTudo();
    } else {
      mostrarToast("erro", "Erro ao remover registro.");
    }
  };

  return (
    <AdminLayout>
      {toast && (
        <div
          role="status"
          className={`fixed top-5 right-5 z-50 rounded-2xl px-5 py-3.5 text-sm font-semibold shadow-xl border ${
            toast.tipo === "sucesso"
              ? "bg-emerald-600 text-white border-emerald-500"
              : "bg-[#E40521] text-white border-red-500"
          }`}
        >
          {toast.texto}
        </div>
      )}

      <CabecalhoPagina
        titulo="Teste de Velocidade (Ookla & Diagnóstico)"
        descricao="Configure o modo Speedtest by Ookla / Engine Local e monitore o histórico técnico Wi-Fi vs. LAN"
        acao={
          <a href="/teste-de-velocidade" target="_blank" rel="noopener noreferrer">
            <Botao variante="secundario">Abrir Teste Público ↗</Botao>
          </a>
        }
      />

      {/* KPIs */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-3 mb-5">
        {[
          { label: "Total de Medições", valor: resumo.total, cor: "text-[#283583] dark:text-white" },
          { label: "Download Médio", valor: `${resumo.mediaDownloadMbps} Mbps`, cor: "text-emerald-600 dark:text-emerald-400" },
          { label: "Ping Médio", valor: `${resumo.mediaPingMs} ms`, cor: "text-[#0086CD] dark:text-[#88D1F5]" },
          { label: "Testes em Wi-Fi", valor: resumo.totalWifi, cor: "text-amber-600 dark:text-amber-400" },
          { label: "Testes em Cabo (LAN)", valor: resumo.totalLan, cor: "text-[#283583] dark:text-[#88D1F5]" },
        ].map((k) => (
          <div
            key={k.label}
            className="rounded-2xl bg-white dark:bg-[#070b18] border border-slate-200/80 dark:border-white/10 p-3.5 shadow-sm"
          >
            <p className="admin-label text-[11px] font-medium uppercase tracking-wider text-slate-500 dark:text-slate-400">{k.label}</p>
            <p className={`admin-kpi mt-1 text-lg xl:text-[22px] font-semibold leading-tight tabular-nums ${k.cor}`}>{k.valor}</p>
          </div>
        ))}
      </div>

      {/* Abas */}
      <div className="flex flex-wrap gap-2 mb-6">
        <button
          type="button"
          onClick={() => setAba("config")}
          className={`rounded-full px-5 py-2 text-xs sm:text-sm font-bold transition-colors ${
            aba === "config"
              ? "bg-[#283583] text-white"
              : "bg-white dark:bg-[#070b18] text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-white/10"
          }`}
        >
          1. Configuração (Ookla &amp; Dicas)
        </button>
        <button
          type="button"
          onClick={() => setAba("historico")}
          className={`rounded-full px-5 py-2 text-xs sm:text-sm font-bold transition-colors ${
            aba === "historico"
              ? "bg-[#283583] text-white"
              : "bg-white dark:bg-[#070b18] text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-white/10"
          }`}
        >
          2. Histórico &amp; Métricas ({resumo.total})
        </button>
      </div>

      {carregando || !config ? (
        <div className="rounded-3xl bg-white dark:bg-[#070b18] border border-slate-200/80 dark:border-white/10 p-10 text-center text-sm text-slate-500">
          Carregando configurações do Teste de Velocidade...
        </div>
      ) : aba === "config" ? (
        <form
          onSubmit={handleSalvarConfig}
          className="rounded-3xl bg-white dark:bg-[#070b18] border border-slate-200/80 dark:border-white/10 p-6 shadow-sm space-y-5"
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold uppercase text-slate-600 dark:text-slate-300 mb-1">
                Modo de Operação *
              </label>
              <select
                value={config.modoOperacao}
                onChange={(e) => setConfig({ ...config, modoOperacao: e.target.value as any })}
                className="w-full rounded-xl border border-slate-300 dark:border-white/15 bg-white dark:bg-[#0b1021] px-3.5 py-2.5 text-sm font-semibold"
              >
                <option value="engine_local">Engine Própria Intervia (Fallback / Alta Precisão Local)</option>
                <option value="ookla_embed">Speedtest Custom by Ookla (Embed Oficial HTTPS)</option>
                <option value="ookla_api">Ookla Server ID + Engine Intervia</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold uppercase text-slate-600 dark:text-slate-300 mb-1">
                Ookla Server ID (Opcional)
              </label>
              <input
                value={config.ooklaServerId || ""}
                onChange={(e) => setConfig({ ...config, ooklaServerId: e.target.value })}
                placeholder="Ex.: 12345 (ID do servidor Intervia na Ookla)"
                className="w-full rounded-xl border border-slate-300 dark:border-white/15 px-3.5 py-2.5 text-sm font-mono"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-bold uppercase text-slate-600 dark:text-slate-300 mb-1">
                URL Oficial Speedtest Custom (Whitelist: *.speedtestcustom.com ou speedtest.net)
              </label>
              <input
                value={config.ooklaEmbedUrl || ""}
                onChange={(e) => setConfig({ ...config, ooklaEmbedUrl: e.target.value })}
                placeholder="https://intervia.speedtestcustom.com"
                className="w-full rounded-xl border border-slate-300 dark:border-white/15 px-3.5 py-2.5 text-sm font-mono"
              />
              <p className="mt-1 text-[11px] text-slate-500">
                Validação Zero Trust no servidor: apenas domínios oficiais da Ookla em HTTPS são aceitos (sem &lt;script&gt; ou &lt;iframe&gt;).
              </p>
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-bold uppercase text-slate-600 dark:text-slate-300 mb-1">
                Título da Página *
              </label>
              <input
                required
                value={config.tituloPagina}
                onChange={(e) => setConfig({ ...config, tituloPagina: e.target.value })}
                className="w-full rounded-xl border border-slate-300 dark:border-white/15 px-3.5 py-2.5 text-sm"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-bold uppercase text-slate-600 dark:text-slate-300 mb-1">
                Subtítulo da Página *
              </label>
              <textarea
                rows={2}
                required
                value={config.subtituloPagina}
                onChange={(e) => setConfig({ ...config, subtituloPagina: e.target.value })}
                className="w-full rounded-xl border border-slate-300 dark:border-white/15 px-3.5 py-2 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-bold uppercase text-slate-600 dark:text-slate-300 mb-1">
                Orientação Técnica — Wi-Fi *
              </label>
              <textarea
                rows={4}
                required
                value={config.mensagemDicaWifi}
                onChange={(e) => setConfig({ ...config, mensagemDicaWifi: e.target.value })}
                className="w-full rounded-xl border border-slate-300 dark:border-white/15 px-3.5 py-2 text-xs leading-relaxed"
              />
            </div>

            <div>
              <label className="block text-xs font-bold uppercase text-slate-600 dark:text-slate-300 mb-1">
                Orientação Técnica — Cabo (LAN) *
              </label>
              <textarea
                rows={4}
                required
                value={config.mensagemDicaLan}
                onChange={(e) => setConfig({ ...config, mensagemDicaLan: e.target.value })}
                className="w-full rounded-xl border border-slate-300 dark:border-white/15 px-3.5 py-2 text-xs leading-relaxed"
              />
            </div>
          </div>

          <div className="flex flex-wrap gap-6 pt-2">
            <label className="inline-flex items-center gap-2 text-sm font-semibold cursor-pointer">
              <input
                type="checkbox"
                checked={config.exibirIpCliente}
                onChange={(e) => setConfig({ ...config, exibirIpCliente: e.target.checked })}
                className="h-4 w-4 accent-[#283583]"
              />
              Exibir IP Público do cliente (com botão ocultar por privacidade)
            </label>
            <label className="inline-flex items-center gap-2 text-sm font-semibold cursor-pointer">
              <input
                type="checkbox"
                checked={config.permitirHistoricoPublico}
                onChange={(e) => setConfig({ ...config, permitirHistoricoPublico: e.target.checked })}
                className="h-4 w-4 accent-[#283583]"
              />
              Permitir comparativo histórico Wi-Fi vs. LAN no navegador
            </label>
          </div>

          <div className="pt-4 border-t border-slate-200 dark:border-white/10 flex items-center justify-between">
            <span className="text-xs text-slate-500 font-mono">Padrão Spatial Glass 2026</span>
            <Botao type="submit" carregando={salvando}>
              Salvar Configurações
            </Botao>
          </div>
        </form>
      ) : (
        <div className="space-y-4">
          <div className="flex flex-wrap gap-3">
            <input
              value={busca}
              onChange={(e) => setBusca(e.target.value)}
              placeholder="Buscar por IP, servidor ou diagnóstico..."
              className="flex-1 min-w-[220px] rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#070b18] px-4 py-2.5 text-sm"
            />
            <select
              value={filtroTipo}
              onChange={(e) => setFiltroTipo(e.target.value)}
              className="rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#070b18] px-4 py-2.5 text-sm font-semibold"
            >
              <option value="todos">Conexão: Todas</option>
              <option value="wifi">Somente Wi-Fi</option>
              <option value="lan">Somente Cabo (LAN)</option>
              <option value="desconhecido">Não Informada</option>
            </select>
          </div>

          {/* Versão Mobile UI/UX Pro Max (< 768px) */}
          <div className="md:hidden space-y-3.5">
            {resultados.length === 0 ? (
              <div className="rounded-[20px] border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-[#0E152B] p-8 text-center text-sm text-slate-500">
                Nenhuma medição registrada ainda.
              </div>
            ) : (
              resultados.map((r) => (
                <AdminMobileCard
                  key={r.id}
                  titulo={r.ipCliente || "Medição Speedtest"}
                  subtitulo={new Date(r.createdAt).toLocaleString("pt-BR")}
                  status={
                    <Badge variante={r.tipoConexao === "lan" ? "sucesso" : r.tipoConexao === "wifi" ? "aviso" : "info"}>
                      {r.tipoConexao === "lan"
                        ? "Cabo (LAN)"
                        : r.tipoConexao === "wifi"
                        ? `Wi-Fi (${r.frequenciaWifi})`
                        : "Auto"}
                    </Badge>
                  }
                  metricas={[
                    { label: "Download", value: `↓ ${r.downloadMbps} Mbps`, destaque: "navy" },
                    { label: "Upload", value: `↑ ${r.uploadMbps} Mbps`, destaque: "emerald" },
                    { label: "Ping", value: `${r.pingMs} ms`, destaque: "sky" },
                    { label: "Jitter", value: `${r.jitterMs} ms` },
                  ]}
                  alerta={
                    r.diagnosticoGerado ? (
                      <p className="text-xs text-slate-600 dark:text-slate-300 bg-slate-50 dark:bg-slate-800/60 rounded-xl px-3 py-2">
                        {r.diagnosticoGerado}
                      </p>
                    ) : undefined
                  }
                  acoes={
                    <button
                      type="button"
                      onClick={() => setExcluindo(r)}
                      className="w-full min-h-[40px] rounded-xl bg-rose-50 text-[#E40521] border border-rose-200 text-xs font-bold"
                    >
                      Excluir Medição
                    </button>
                  }
                />
              ))
            )}
          </div>

          <div className="hidden md:block rounded-3xl bg-white dark:bg-[#070b18] border border-slate-200/80 dark:border-white/10 overflow-hidden shadow-sm">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-slate-50 dark:bg-white/[0.03] border-b border-slate-200 dark:border-white/10 text-xs uppercase text-slate-500">
                  <tr>
                    <th className="px-5 py-3.5 font-bold">Data / IP</th>
                    <th className="px-5 py-3.5 font-bold">Download / Upload</th>
                    <th className="px-5 py-3.5 font-bold">Ping / Jitter</th>
                    <th className="px-5 py-3.5 font-bold">Conexão</th>
                    <th className="px-5 py-3.5 font-bold">Diagnóstico</th>
                    <th className="px-5 py-3.5 font-bold text-right">Ações</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-white/5">
                  {resultados.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="px-6 py-10 text-center text-slate-500">
                        Nenhuma medição registrada ainda.
                      </td>
                    </tr>
                  ) : (
                    resultados.map((r) => (
                      <tr key={r.id} className="hover:bg-slate-50/80 dark:hover:bg-white/[0.02]">
                        <td className="px-5 py-3.5">
                          <div className="text-xs font-semibold text-slate-900 dark:text-white">
                            {new Date(r.createdAt).toLocaleString("pt-BR")}
                          </div>
                          <div className="text-xs font-mono text-slate-500">{r.ipCliente || "—"}</div>
                        </td>
                        <td className="px-5 py-3.5 font-mono text-xs">
                          <div className="font-bold text-[#283583] dark:text-[#88D1F5]">↓ {r.downloadMbps} Mbps</div>
                          <div className="text-emerald-600 dark:text-emerald-400">↑ {r.uploadMbps} Mbps</div>
                        </td>
                        <td className="px-5 py-3.5 font-mono text-xs">
                          <div>{r.pingMs} ms</div>
                          <div className="text-slate-500">Jitter {r.jitterMs} ms</div>
                        </td>
                        <td className="px-5 py-3.5">
                          <Badge variante={r.tipoConexao === "lan" ? "sucesso" : r.tipoConexao === "wifi" ? "aviso" : "info"}>
                            {r.tipoConexao === "lan"
                              ? "Cabo (LAN)"
                              : r.tipoConexao === "wifi"
                              ? `Wi-Fi (${r.frequenciaWifi})`
                              : "Auto"}
                          </Badge>
                        </td>
                        <td className="px-5 py-3.5 max-w-xs">
                          <p className="text-xs text-slate-600 dark:text-slate-300 line-clamp-2">
                            {r.diagnosticoGerado || "—"}
                          </p>
                        </td>
                        <td className="px-5 py-3.5 text-right">
                          <button
                            type="button"
                            onClick={() => setExcluindo(r)}
                            className="text-xs font-semibold text-red-500 hover:underline"
                          >
                            Excluir
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
            <div className="px-6 py-3 border-t border-slate-200/80 dark:border-white/10 bg-slate-50/50 dark:bg-white/[0.01] flex items-center justify-between text-xs text-slate-500">
              <span>
                Total: <strong className="text-slate-900 dark:text-white">{resultados.length}</strong> registro(s) listado(s)
              </span>
              <span className="font-mono text-[11px]">Padrão Spatial Glass 2026</span>
            </div>
          </div>
        </div>
      )}

      <Modal
        aberto={!!excluindo}
        titulo="Excluir registro de medição"
        descricao={`Deseja remover a medição #${excluindo?.id} (${excluindo?.downloadMbps} Mbps)?`}
        aoFechar={() => setExcluindo(null)}
        aoConfirmar={confirmarExclusao}
        textoConfirmar="Excluir"
        perigo
        carregando={excluindoReg}
      />
    </AdminLayout>
  );
}
