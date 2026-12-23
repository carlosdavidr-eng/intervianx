"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import AdminLayout from "@/componentes/AdminLayout";
import CabecalhoPagina from "@/componentes/admin/CabecalhoPagina";
import Badge from "@/componentes/ui/badge";
import Botao from "@/componentes/ui/botao";
import { requisicaoApi } from "@/lib/api";

export default function ConfiguracoesNfseAdminPage() {
  const [config, setConfig] = useState<any>(null);
  const [certAtivo, setCertAtivo] = useState<any>(null);
  const [catalogo, setCatalogo] = useState<any[]>([]);
  const [carregando, setCarregando] = useState(true);
  const [salvandoCfg, setSalvandoCfg] = useState(false);
  const [salvandoCert, setSalvandoCert] = useState(false);
  const [sincronizandoIbge, setSincronizandoIbge] = useState(false);
  const [executandoBateria, setExecutandoBateria] = useState(false);
  const [resultadoBateria, setResultadoBateria] = useState<any | null>(null);

  const [mensagem, setMensagem] = useState("");
  const [erro, setErro] = useState("");

  // Upload Certificado A1
  const [apelidoCert, setApelidoCert] = useState("Certificado A1 Intervia LTDA");
  const [senhaPfx, setSenhaPfx] = useState("");
  const [pfxBase64, setPfxBase64] = useState("");
  const [nomeArquivoPfx, setNomeArquivoPfx] = useState("");

  const carregarTudo = useCallback(async () => {
    setCarregando(true);
    try {
      const [resCfg, resCat] = await Promise.all([
        requisicaoApi<any>("/admin/nfse/configuracoes"),
        requisicaoApi<any[]>("/admin/nfse/catalogo/servicos"),
      ]);

      if (resCfg.sucesso && resCfg.dados) {
        setConfig(resCfg.dados.configuracao);
        setCertAtivo(resCfg.dados.certificadoAtivo);
      }
      if (resCat.sucesso) {
        setCatalogo(resCat.dados);
      }
    } finally {
      setCarregando(false);
    }
  }, []);

  useEffect(() => {
    carregarTudo();
  }, [carregarTudo]);

  const handleSalvarConfiguracoes = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!config) return;
    setSalvandoCfg(true);
    setErro("");
    setMensagem("");
    try {
      const res = await requisicaoApi<any>("/admin/nfse/configuracoes", {
        method: "PUT",
        body: JSON.stringify(config),
      });
      if (res.sucesso) {
        setConfig(res.dados);
        setMensagem(res.mensagem || "Configurações fiscais atualizadas com sucesso.");
      } else {
        setErro((!res.sucesso && res.erro?.mensagem) || "Erro ao salvar configurações.");
      }
    } finally {
      setSalvandoCfg(false);
    }
  };

  const handleSelecionarArquivoPfx = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setNomeArquivoPfx(file.name);
    const reader = new FileReader();
    reader.onload = () => {
      const resultado = String(reader.result || "");
      const b64 = resultado.includes(",") ? resultado.split(",")[1] : resultado;
      setPfxBase64(b64);
    };
    reader.readAsDataURL(file);
  };

  const handleSalvarCertificadoA1 = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!pfxBase64 || !senhaPfx) {
      setErro("Selecione o arquivo .pfx/.p12 e informe a senha do Certificado Digital A1.");
      return;
    }

    setSalvandoCert(true);
    setErro("");
    setMensagem("");
    try {
      const res = await requisicaoApi<any>("/admin/nfse/certificado", {
        method: "POST",
        body: JSON.stringify({
          apelido: apelidoCert,
          pfxBase64,
          senhaPfx,
        }),
      });
      if (res.sucesso) {
        setCertAtivo(res.dados);
        setSenhaPfx("");
        setPfxBase64("");
        setNomeArquivoPfx("");
        setMensagem(
          res.mensagem || "Certificado A1 armazenado com sucesso no Cofre AES-256-GCM."
        );
      } else {
        setErro((!res.sucesso && res.erro?.mensagem) || "Falha ao validar certificado PFX.");
      }
    } finally {
      setSalvandoCert(false);
    }
  };

  const handleSincronizarIbge = async () => {
    setSincronizandoIbge(true);
    setErro("");
    setMensagem("");
    try {
      const res = await requisicaoApi<any>("/admin/nfse/catalogo/sincronizar", {
        method: "POST",
      });
      if (res.sucesso) {
        setMensagem(res.mensagem || "Catálogo sincronizado com a API Oficial do IBGE.");
        if (res.dados?.catalogo) setCatalogo(res.dados.catalogo);
      } else {
        setErro((!res.sucesso && res.erro?.mensagem) || "Erro ao sincronizar catálogo IBGE.");
      }
    } finally {
      setSincronizandoIbge(false);
    }
  };

  const handleExecutarBateriaHomologacao = async (incluirCancelamento: boolean) => {
    setExecutandoBateria(true);
    setErro("");
    setMensagem("");
    setResultadoBateria(null);
    try {
      const res = await requisicaoApi<any>("/admin/nfse/homologacao/testar", {
        method: "POST",
        body: JSON.stringify({ testarCancelamento: incluirCancelamento }),
      });
      if (res.sucesso) {
        setResultadoBateria(res.dados);
        setMensagem(res.mensagem || "Bateria de testes de homologação concluída!");
      } else {
        setErro((!res.sucesso && res.erro?.mensagem) || "Erro na bateria de testes.");
      }
    } finally {
      setExecutandoBateria(false);
    }
  };

  if (carregando || !config) {
    return (
      <AdminLayout>
        <div className="p-10 text-center text-slate-400">
          Carregando configurações fiscais, cofre AES-256-GCM e catálogo IBGE...
        </div>
      </AdminLayout>
    );
  }

  return (
    <AdminLayout>
      <div className="space-y-6">
        <CabecalhoPagina
          titulo="Configurações Fiscais, Certificado A1 & Homologação (NFS-e 2026)"
          descricao="Gerencie o ambiente da Sefin Nacional, janela legal de cancelamento, Certificado ICP-Brasil A1 e sincronização com a API do IBGE."
          acao={
            <Link href="/admin/nfse">
              <Botao type="button" variante="secundario">
                ← Voltar ao Cockpit NFS-e
              </Botao>
            </Link>
          }
        />

        {mensagem && (
          <div className="p-4 rounded-xl bg-emerald-950/60 border border-emerald-500/40 text-emerald-200 text-sm">
            ✅ {mensagem}
          </div>
        )}

        {erro && (
          <div className="p-4 rounded-xl bg-red-950/60 border border-red-500/40 text-red-200 text-sm">
            ⚠️ {erro}
          </div>
        )}

        {/* SEÇÃO 1: LABORATÓRIO DE TESTES DE HOMOLOGAÇÃO PRÉ-PRODUÇÃO */}
        <div className="p-6 rounded-2xl bg-amber-500/10 dark:bg-slate-900/70 border border-amber-500/40 space-y-4">
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
            <div>
              <div className="flex items-center gap-2">
                <Badge variante="atencao">HOMOLOGAÇÃO & SANDBOX</Badge>
                <h2 className="text-base font-bold text-slate-900 dark:text-white">
                  Simulador & Bateria Automatizada de Testes Fiscais Pré-Produção
                </h2>
              </div>
              <p className="text-xs text-slate-600 dark:text-slate-300 mt-1">
                Execute um teste ponta a ponta validando a API do IBGE, geração da DPS (45 dígitos),
                assinatura XMLDSig, autorização da NFS-e (50 dígitos), DANFSE com QR Code e
                Cancelamento dentro da janela legal.
              </p>
            </div>

            <div className="flex flex-wrap gap-2 shrink-0">
              <Botao
                type="button"
                variante="secundario"
                disabled={executandoBateria}
                onClick={() => handleExecutarBateriaHomologacao(false)}
              >
                {executandoBateria ? "Testando..." : "🧪 Testar Emissão + DANFSE"}
              </Botao>

              <Botao
                type="button"
                variante="primario"
                disabled={executandoBateria}
                onClick={() => handleExecutarBateriaHomologacao(true)}
              >
                {executandoBateria
                  ? "Testando..."
                  : "🧪 Testar Ciclo Completo (Emissão + Cancelamento e101101)"}
              </Botao>
            </div>
          </div>

          {resultadoBateria && (
            <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 space-y-3 text-xs">
              <div className="flex items-center justify-between">
                <strong className="text-emerald-400">
                  Resultado da Bateria de Homologação:
                </strong>
                {resultadoBateria.emissaoGerada?.id && (
                  <Link
                    href={`/admin/nfse/${resultadoBateria.emissaoGerada.id}`}
                    className="text-cyan-400 underline font-semibold"
                  >
                    Abrir Nota Gerada e Visualizar DANFSE →
                  </Link>
                )}
              </div>
              <div className="space-y-1.5">
                {(resultadoBateria.etapas || []).map((et: any, i: number) => (
                  <div
                    key={i}
                    className="p-2.5 rounded bg-white dark:bg-slate-900/90 border border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1"
                  >
                    <span className="font-semibold text-slate-900 dark:text-white">✅ {et.etapa}</span>
                    <span className="text-slate-600 dark:text-slate-300 font-mono text-[11px]">{et.detalhe}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* SEÇÃO 2: CONFIGURAÇÃO DE AMBIENTE, SÉRIE DPS E JANELA DE CANCELAMENTO */}
        <form
          onSubmit={handleSalvarConfiguracoes}
          className="p-6 rounded-2xl bg-white dark:bg-slate-900/70 border border-slate-200 dark:border-slate-800 shadow-sm space-y-6"
        >
          <h2 className="text-base font-bold text-slate-900 dark:text-white border-b border-slate-200 dark:border-slate-800 pb-3">
            1. Ambiente Sefin Nacional, Série DPS, Janela de Cancelamento e Reforma Tributária 2026
          </h2>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
            <div>
              <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Ambiente de Transmissão Sefin Nacional *
              </label>
              <select
                value={config.ambienteSefin}
                onChange={(e) => setConfig({ ...config, ambienteSefin: e.target.value })}
                className="w-full bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-lg px-3 py-2.5 text-slate-900 dark:text-white"
              >
                <option value="homologacao_sandbox">
                  1. Homologação Sandbox Assistida (Testes Sem Certificado A1)
                </option>
                <option value="homologacao_sefin">
                  2. Homologação Oficial Sefin Nacional (Produção Restrita via mTLS A1)
                </option>
                <option value="producao">
                  3. Produção Oficial Sefin Nacional (Com Valor Fiscal via mTLS A1)
                </option>
              </select>
            </div>

            <div>
              <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Prazo Limite da Janela de Cancelamento (Dias)
              </label>
              <input
                type="number"
                min={1}
                max={365}
                value={config.prazoMaximoCancelamentoDias}
                onChange={(e) =>
                  setConfig({
                    ...config,
                    prazoMaximoCancelamentoDias: Number(e.target.value),
                  })
                }
                className="w-full bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-lg px-3 py-2.5 text-slate-900 dark:text-white"
              />
            </div>

            <div>
              <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Série Padrão DPS (5 dígitos) / Próximo Nº
              </label>
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="text"
                  maxLength={5}
                  value={config.serieDpsPadrao}
                  onChange={(e) => setConfig({ ...config, serieDpsPadrao: e.target.value })}
                  className="bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-lg px-3 py-2.5 text-slate-900 dark:text-white font-mono"
                />
                <input
                  type="number"
                  min={1}
                  value={config.proximoNumeroDps}
                  onChange={(e) =>
                    setConfig({ ...config, proximoNumeroDps: Number(e.target.value) })
                  }
                  className="bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-lg px-3 py-2.5 text-slate-900 dark:text-white font-mono"
                />
              </div>
            </div>

            <div>
              <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Alíquota ISS Padrão Simples Nacional (%)
              </label>
              <input
                type="number"
                step="0.01"
                value={config.aliquotaIssPadraoSn}
                onChange={(e) =>
                  setConfig({ ...config, aliquotaIssPadraoSn: Number(e.target.value) })
                }
                className="w-full bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-lg px-3 py-2.5 text-slate-900 dark:text-white"
              />
            </div>

            <div>
              <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Alíquota CBS 2026 (%) — LC 214/2025
              </label>
              <input
                type="number"
                step="0.01"
                value={config.aliquotaCbsTeste2026}
                onChange={(e) =>
                  setConfig({ ...config, aliquotaCbsTeste2026: Number(e.target.value) })
                }
                className="w-full bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-lg px-3 py-2.5 text-slate-900 dark:text-white"
              />
            </div>

            <div>
              <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Alíquota IBS 2026 (%) — LC 214/2025
              </label>
              <input
                type="number"
                step="0.01"
                value={config.aliquotaIbsTeste2026}
                onChange={(e) =>
                  setConfig({ ...config, aliquotaIbsTeste2026: Number(e.target.value) })
                }
                className="w-full bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-lg px-3 py-2.5 text-slate-900 dark:text-white"
              />
            </div>
          </div>

          <div className="flex justify-end pt-3 border-t border-slate-200 dark:border-slate-800">
            <Botao type="submit" disabled={salvandoCfg}>
              {salvandoCfg ? "Salvando..." : "💾 Salvar Configurações Fiscais"}
            </Botao>
          </div>
        </form>

        {/* SEÇÃO 3: COFRE ZERO-TRUST DE CERTIFICADO DIGITAL ICP-BRASIL A1 (AES-256-GCM) */}
        <div className="p-6 rounded-2xl bg-white dark:bg-slate-900/70 border border-slate-200 dark:border-slate-800 shadow-sm space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 border-b border-slate-200 dark:border-slate-800 pb-3">
            <div>
              <h2 className="text-base font-bold text-slate-900 dark:text-white">
                2. Cofre Zero-Trust de Certificado Digital ICP-Brasil A1 (.pfx / .p12)
              </h2>
              <p className="text-xs text-slate-400">
                O certificado e a senha são criptografados em repouso com AES-256-GCM e decifrados
                exclusivamente em memória RAM durante a assinatura mTLS.
              </p>
            </div>
            <Badge variante={certAtivo ? "sucesso" : "informacao"}>
              {certAtivo ? "CERTIFICADO A1 ATIVO NO COFRE" : "NENHUM CERTIFICADO CADASTRADO"}
            </Badge>
          </div>

          {certAtivo && (
            <div className="p-4 rounded-xl bg-emerald-950/30 border border-emerald-500/30 text-xs space-y-1">
              <div className="font-bold text-emerald-300">
                🔒 {certAtivo.apelido} — Titular: {certAtivo.razaoSocialTitular} (CNPJ{" "}
                {certAtivo.cnpjTitular})
              </div>
              <div className="text-slate-300 font-mono">
                Thumbprint SHA-256: {certAtivo.thumbprintSha256}
              </div>
            </div>
          )}

          <form onSubmit={handleSalvarCertificadoA1} className="grid grid-cols-1 md:grid-cols-12 gap-4 text-xs">
            <div className="md:col-span-4">
              <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Identificação / Apelido do Certificado
              </label>
              <input
                type="text"
                value={apelidoCert}
                onChange={(e) => setApelidoCert(e.target.value)}
                className="w-full bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-lg px-3 py-2 text-slate-900 dark:text-white"
              />
            </div>

            <div className="md:col-span-4">
              <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Arquivo PKCS#12 (.pfx ou .p12) *
              </label>
              <input
                type="file"
                accept=".pfx,.p12"
                onChange={handleSelecionarArquivoPfx}
                className="w-full bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-lg px-3 py-1.5 text-slate-700 dark:text-slate-300"
              />
              {nomeArquivoPfx && (
                <span className="text-[11px] text-cyan-400">Selecionado: {nomeArquivoPfx}</span>
              )}
            </div>

            <div className="md:col-span-4">
              <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Senha do Certificado A1 *
              </label>
              <div className="flex gap-2">
                <input
                  type="password"
                  value={senhaPfx}
                  onChange={(e) => setSenhaPfx(e.target.value)}
                  placeholder="Senha do arquivo .pfx"
                  className="w-full bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-lg px-3 py-2 text-slate-900 dark:text-white"
                />
                <Botao type="submit" disabled={salvandoCert}>
                  {salvandoCert ? "..." : "🔒 Cifrar e Salvar"}
                </Botao>
              </div>
            </div>
          </form>
        </div>

        {/* SEÇÃO 4: CATÁLOGO DINÂMICO CNAE (API OFICIAL IBGE) × LC 116/03 × NBS */}
        <div className="p-6 rounded-2xl bg-white dark:bg-slate-900/70 border border-slate-200 dark:border-slate-800 shadow-sm space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 border-b border-slate-200 dark:border-slate-800 pb-3">
            <div>
              <h2 className="text-base font-bold text-slate-900 dark:text-white">
                3. Catálogo Oficial CNAE (API IBGE) × Lista Nacional de Serviços (LC 116/03) × NBS
              </h2>
              <p className="text-xs text-slate-400">
                Sincronizado dinamicamente com{" "}
                <code>servicodados.ibge.gov.br/api/v2/cnae/subclasses</code>.
              </p>
            </div>
            <Botao
              type="button"
              variante="secundario"
              disabled={sincronizandoIbge}
              onClick={handleSincronizarIbge}
            >
              {sincronizandoIbge
                ? "Consultando API Oficial do IBGE..."
                : "🔄 Sincronizar Agora com API do IBGE"}
            </Botao>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 text-[11px] uppercase text-slate-400">
                  <th className="py-2.5 px-3">CNAE (IBGE)</th>
                  <th className="py-2.5 px-3">Descrição Oficial IBGE</th>
                  <th className="py-2.5 px-3">LC 116 / cTribNac</th>
                  <th className="py-2.5 px-3">NBS (9 dígitos)</th>
                  <th className="py-2.5 px-3">ISS Ref.</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-slate-800/60">
                {catalogo.map((item) => (
                  <tr key={item.id}>
                    <td className="py-2.5 px-3 font-mono font-bold text-cyan-400">
                      {item.codigoCnaeFormatado}
                    </td>
                    <td className="py-2.5 px-3 text-slate-800 dark:text-slate-200">{item.descricaoCnaeIbge}</td>
                    <td className="py-2.5 px-3 font-mono text-emerald-400">
                      Item {item.itemLc116} ({item.codigoTributacaoNacional})
                    </td>
                    <td className="py-2.5 px-3 font-mono text-purple-300">{item.codigoNbs}</td>
                    <td className="py-2.5 px-3 text-white">
                      {Number(item.aliquotaIssReferencia).toFixed(2)}%
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </AdminLayout>
  );
}
