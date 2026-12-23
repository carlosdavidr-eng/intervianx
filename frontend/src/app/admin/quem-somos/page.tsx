"use client";

import React, { useCallback, useEffect, useState } from "react";
import AdminLayout from "@/componentes/AdminLayout";
import CabecalhoPagina from "@/componentes/admin/CabecalhoPagina";
import Badge from "@/componentes/ui/badge";
import Botao from "@/componentes/ui/botao";
import EditorTinyMCE from "@/componentes/ui/EditorTinyMCE";
import { obterUrlApi, requisicaoApi } from "@/lib/api";

interface ValorItem {
  titulo: string;
  descricao: string;
}

interface MetricaItem {
  valor: string;
  titulo: string;
  detalhe: string;
}

interface DiferencialItem {
  titulo: string;
  descricao: string;
}

interface QuemSomosAdminDTO {
  id: number;
  tituloPrincipal: string;
  subtitulo: string;
  bannerPath: string;
  bannerAlt: string;
  historiaCompleta: string;
  missao: string;
  visao: string;
  valoresJson: ValorItem[];
  razaoSocial: string;
  nomeFantasia: string;
  cnpj: string;
  situacaoCadastral: string;
  dataAberturaCnpj: string;
  dataAberturaFormatada?: string;
  cnaePrincipal: string;
  cnaesSecundarios: string;
  registroAnatel: string;
  descricaoRegulatoria: string;
  enderecoCompleto: string;
  telefoneContato: string;
  whatsappContato: string;
  emailContato: string;
  areaCobertura: string;
  horarioAtendimento: string;
  metricasProvaSocialJson: MetricaItem[];
  diferenciaisJson: DiferencialItem[];
  ctaTitulo: string;
  ctaTexto: string;
  ctaWhatsappMsg: string;
  ativo: boolean;
}

type AbaAtiva = "hero" | "historia" | "legal" | "metricas" | "cta";

function resolverSrc(caminho: string): string {
  if (!caminho) return "/assets/images/institucional/banner-quem-somos-intervia.webp";
  if (caminho.startsWith("http://") || caminho.startsWith("https://")) return caminho;
  if (caminho.startsWith("/uploads/")) return `${obterUrlApi().replace(/\/api$/, "")}${caminho}`;
  return caminho;
}

export default function AdminQuemSomosPage() {
  const [dados, setDados] = useState<QuemSomosAdminDTO | null>(null);
  const [carregando, setCarregando] = useState(true);
  const [salvando, setSalvando] = useState(false);
  const [enviandoBanner, setEnviandoBanner] = useState(false);
  const [aba, setAba] = useState<AbaAtiva>("hero");
  const [toast, setToast] = useState<{ tipo: "sucesso" | "erro"; texto: string } | null>(null);

  const mostrarToast = useCallback((tipo: "sucesso" | "erro", texto: string) => {
    setToast({ tipo, texto });
    setTimeout(() => setToast((atual) => (atual?.texto === texto ? null : atual)), 4500);
  }, []);

  const carregar = useCallback(async () => {
    setCarregando(true);
    try {
      const res = await requisicaoApi<QuemSomosAdminDTO>("/admin/institucional/quem-somos");
      if (res.sucesso && res.dados) {
        setDados(res.dados);
      } else {
        mostrarToast("erro", "Não foi possível carregar os dados institucionais de Quem Somos.");
      }
    } catch {
      mostrarToast("erro", "Falha de comunicação ao carregar Quem Somos.");
    } finally {
      setCarregando(false);
    }
  }, [mostrarToast]);

  useEffect(() => {
    carregar();
  }, [carregar]);

  const handleUploadBanner = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !dados) return;
    if (file.size > 6 * 1024 * 1024) {
      mostrarToast("erro", "O banner deve ter no máximo 6 MB.");
      return;
    }

    setEnviandoBanner(true);
    try {
      const base64 = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result || ""));
        reader.onerror = () => reject(new Error("Erro ao ler arquivo."));
        reader.readAsDataURL(file);
      });

      const res = await requisicaoApi<{ caminho: string }>("/admin/institucional/quem-somos/upload-banner", {
        method: "POST",
        body: JSON.stringify({ imagemBase64: base64 }),
      });

      if (res.sucesso && res.dados?.caminho) {
        setDados({ ...dados, bannerPath: res.dados.caminho });
        mostrarToast("sucesso", "Banner institucional validado e enviado com sucesso!");
      } else {
        mostrarToast("erro", (res as any).erro?.mensagem || "Formato de imagem rejeitado.");
      }
    } catch {
      mostrarToast("erro", "Falha no upload do banner.");
    } finally {
      setEnviandoBanner(false);
      e.target.value = "";
    }
  };

  const handleSalvar = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!dados) return;
    setSalvando(true);
    try {
      const res = await requisicaoApi<QuemSomosAdminDTO>("/admin/institucional/quem-somos", {
        method: "PUT",
        body: JSON.stringify(dados),
      });
      if (res.sucesso && res.dados) {
        setDados(res.dados);
        mostrarToast("sucesso", "Página institucional Quem Somos salva e publicada com sucesso!");
      } else {
        mostrarToast("erro", (res as any).erro?.mensagem || "Verifique os campos obrigatórios.");
      }
    } catch {
      mostrarToast("erro", "Erro ao salvar página Quem Somos.");
    } finally {
      setSalvando(false);
    }
  };

  const handleAlternarStatus = async () => {
    if (!dados) return;
    const res = await requisicaoApi<QuemSomosAdminDTO>("/admin/institucional/quem-somos/status", {
      method: "PATCH",
    });
    if (res.sucesso && res.dados) {
      setDados(res.dados);
      mostrarToast("sucesso", `Página Quem Somos ${res.dados.ativo ? "ativada" : "desativada"}.`);
    } else {
      mostrarToast("erro", "Não foi possível alterar o status.");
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
        titulo="Quem Somos (Institucional)"
        descricao="Gerencie história, CNPJ, data de abertura, registro Anatel SCM, provas sociais, valores e banner institucional"
        acao={
          <div className="flex flex-wrap items-center gap-2.5">
            {dados && (
              <button type="button" onClick={handleAlternarStatus} title="Clique para alternar status">
                {dados.ativo ? <Badge variante="sucesso">Ativo</Badge> : <Badge variante="erro">Inativo</Badge>}
              </button>
            )}
            <a href="/quem-somos" target="_blank" rel="noopener noreferrer">
              <Botao variante="secundario">Visualizar Quem Somos ↗</Botao>
            </a>
          </div>
        }
      />

      {carregando || !dados ? (
        <div className="rounded-3xl bg-white dark:bg-[#070b18] border border-slate-200/80 dark:border-white/10 p-10 text-center text-sm text-slate-500">
          Carregando dados institucionais da Intervia...
        </div>
      ) : (
        <form onSubmit={handleSalvar} className="space-y-6">
          {/* Card Resumo com Miniatura do Banner */}
          <div className="rounded-3xl bg-white dark:bg-[#070b18] border border-slate-200/80 dark:border-white/10 p-5 shadow-sm flex flex-col md:flex-row items-start md:items-center gap-5">
            <img
              src={resolverSrc(dados.bannerPath)}
              alt={dados.bannerAlt}
              className="w-full md:w-56 aspect-video rounded-2xl object-cover border border-slate-200 dark:border-white/10 shrink-0"
            />
            <div className="flex-1 min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs font-bold uppercase tracking-wider text-[#0086CD] dark:text-[#88D1F5]">
                  {dados.razaoSocial}
                </span>
                <span className="text-xs font-mono text-slate-500">CNPJ: {dados.cnpj}</span>
              </div>
              <h2 className="mt-1 text-sm font-bold text-[#283583] dark:text-white line-clamp-1">
                {dados.tituloPrincipal}
              </h2>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                Abertura do CNPJ: <strong>{dados.dataAberturaFormatada || dados.dataAberturaCnpj}</strong> · {dados.registroAnatel}
              </p>
            </div>
            <Botao type="submit" carregando={salvando}>
              Salvar Alterações
            </Botao>
          </div>

          {/* Navegação em 5 Abas Limpas */}
          <div className="flex flex-wrap gap-2">
            {(
              [
                { id: "hero", label: "1. Hero & Banner" },
                { id: "historia", label: "2. História & Cultura" },
                { id: "legal", label: "3. Dados Legais & Anatel" },
                { id: "metricas", label: "4. Métricas & Diferenciais" },
                { id: "cta", label: "5. CTA & Contato" },
              ] as { id: AbaAtiva; label: string }[]
            ).map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setAba(item.id)}
                className={`rounded-full px-4 py-2 text-xs sm:text-sm font-bold transition-colors ${
                  aba === item.id
                    ? "bg-[#283583] text-white shadow-sm"
                    : "bg-white dark:bg-[#070b18] text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-white/10 hover:border-[#283583]"
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>

          {/* Container do Formulário */}
          <div className="rounded-3xl bg-white dark:bg-[#070b18] border border-slate-200/80 dark:border-white/10 p-6 shadow-sm space-y-5">
            {aba === "hero" && (
              <>
                <div>
                  <label className="block text-xs font-bold uppercase text-slate-600 dark:text-slate-300 mb-1">
                    Título Principal (Hero) *
                  </label>
                  <input
                    required
                    value={dados.tituloPrincipal}
                    onChange={(e) => setDados({ ...dados, tituloPrincipal: e.target.value })}
                    className="w-full rounded-xl border border-slate-300 dark:border-white/15 bg-white dark:bg-white/[0.03] px-3.5 py-2.5 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold uppercase text-slate-600 dark:text-slate-300 mb-1">
                    Subtítulo *
                  </label>
                  <textarea
                    rows={3}
                    required
                    value={dados.subtitulo}
                    onChange={(e) => setDados({ ...dados, subtitulo: e.target.value })}
                    className="w-full rounded-xl border border-slate-300 dark:border-white/15 bg-white dark:bg-white/[0.03] px-3.5 py-2.5 text-sm"
                  />
                </div>
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
                  <div className="lg:col-span-6 space-y-3">
                    <label className="block text-xs font-bold uppercase text-slate-600 dark:text-slate-300">
                      Banner Institucional (16:9) *
                    </label>
                    <div className="flex gap-2">
                      <input
                        value={dados.bannerPath}
                        onChange={(e) => setDados({ ...dados, bannerPath: e.target.value })}
                        className="flex-1 rounded-xl border border-slate-300 dark:border-white/15 bg-white dark:bg-white/[0.03] px-3 py-2 text-xs font-mono"
                      />
                      <label className="cursor-pointer rounded-xl bg-[#283583] hover:bg-[#1e2866] px-4 py-2 text-xs font-bold text-white shrink-0">
                        {enviandoBanner ? "Enviando..." : "Upload Banner"}
                        <input
                          type="file"
                          accept="image/png,image/jpeg,image/webp"
                          onChange={handleUploadBanner}
                          className="hidden"
                        />
                      </label>
                    </div>
                    <input
                      required
                      value={dados.bannerAlt}
                      onChange={(e) => setDados({ ...dados, bannerAlt: e.target.value })}
                      placeholder="Texto alternativo SEO / Acessibilidade"
                      className="w-full rounded-xl border border-slate-300 dark:border-white/15 bg-white dark:bg-white/[0.03] px-3.5 py-2 text-xs"
                    />
                  </div>
                  <div className="lg:col-span-6">
                    <img
                      src={resolverSrc(dados.bannerPath)}
                      alt={dados.bannerAlt}
                      className="w-full aspect-video rounded-2xl object-cover border border-slate-200 dark:border-white/10 shadow"
                    />
                  </div>
                </div>
              </>
            )}

            {aba === "historia" && (
              <>
                <div>
                  <EditorTinyMCE
                    rotulo="História Completa (sem abreviações)"
                    valor={dados.historiaCompleta}
                    onChange={(v) => setDados({ ...dados, historiaCompleta: v })}
                    altura={400}
                    obrigatorio
                  />
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold uppercase text-slate-600 dark:text-slate-300 mb-1">
                      Missão *
                    </label>
                    <textarea
                      rows={3}
                      required
                      value={dados.missao}
                      onChange={(e) => setDados({ ...dados, missao: e.target.value })}
                      className="w-full rounded-xl border border-slate-300 dark:border-white/15 bg-white dark:bg-white/[0.03] px-3.5 py-2 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold uppercase text-slate-600 dark:text-slate-300 mb-1">
                      Visão *
                    </label>
                    <textarea
                      rows={3}
                      required
                      value={dados.visao}
                      onChange={(e) => setDados({ ...dados, visao: e.target.value })}
                      className="w-full rounded-xl border border-slate-300 dark:border-white/15 bg-white dark:bg-white/[0.03] px-3.5 py-2 text-sm"
                    />
                  </div>
                </div>

                <div className="space-y-3 pt-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold uppercase text-[#283583] dark:text-[#88D1F5]">Valores</span>
                    <button
                      type="button"
                      onClick={() =>
                        setDados({
                          ...dados,
                          valoresJson: [...dados.valoresJson, { titulo: "", descricao: "" }],
                        })
                      }
                      className="text-xs font-bold text-[#0086CD] hover:underline"
                    >
                      + Adicionar Valor
                    </button>
                  </div>
                  {dados.valoresJson.map((v, i) => (
                    <div key={i} className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-center">
                      <input
                        value={v.titulo}
                        onChange={(e) => {
                          const arr = [...dados.valoresJson];
                          arr[i] = { ...arr[i], titulo: e.target.value };
                          setDados({ ...dados, valoresJson: arr });
                        }}
                        placeholder="Título do valor"
                        className="sm:col-span-4 rounded-xl border border-slate-300 dark:border-white/15 px-3 py-2 text-xs font-semibold"
                      />
                      <input
                        value={v.descricao}
                        onChange={(e) => {
                          const arr = [...dados.valoresJson];
                          arr[i] = { ...arr[i], descricao: e.target.value };
                          setDados({ ...dados, valoresJson: arr });
                        }}
                        placeholder="Descrição completa"
                        className="sm:col-span-7 rounded-xl border border-slate-300 dark:border-white/15 px-3 py-2 text-xs"
                      />
                      <button
                        type="button"
                        onClick={() =>
                          setDados({ ...dados, valoresJson: dados.valoresJson.filter((_, idx) => idx !== i) })
                        }
                        className="sm:col-span-1 text-xs font-bold text-red-500"
                      >
                        Remover
                      </button>
                    </div>
                  ))}
                </div>
              </>
            )}

            {aba === "legal" && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-bold uppercase text-slate-600 dark:text-slate-300 mb-1">
                    Razão Social Completa *
                  </label>
                  <input
                    required
                    value={dados.razaoSocial}
                    onChange={(e) => setDados({ ...dados, razaoSocial: e.target.value })}
                    className="w-full rounded-xl border border-slate-300 dark:border-white/15 px-3.5 py-2.5 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold uppercase text-slate-600 dark:text-slate-300 mb-1">
                    Nome Fantasia *
                  </label>
                  <input
                    required
                    value={dados.nomeFantasia}
                    onChange={(e) => setDados({ ...dados, nomeFantasia: e.target.value })}
                    className="w-full rounded-xl border border-slate-300 dark:border-white/15 px-3.5 py-2.5 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold uppercase text-slate-600 dark:text-slate-300 mb-1">
                    CNPJ Completo *
                  </label>
                  <input
                    required
                    value={dados.cnpj}
                    onChange={(e) => setDados({ ...dados, cnpj: e.target.value })}
                    className="w-full rounded-xl border border-slate-300 dark:border-white/15 px-3.5 py-2.5 text-sm font-mono"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold uppercase text-slate-600 dark:text-slate-300 mb-1">
                    Data de Criação / Abertura do CNPJ *
                  </label>
                  <input
                    type="date"
                    required
                    value={dados.dataAberturaCnpj}
                    onChange={(e) => setDados({ ...dados, dataAberturaCnpj: e.target.value })}
                    className="w-full rounded-xl border border-slate-300 dark:border-white/15 px-3.5 py-2.5 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold uppercase text-slate-600 dark:text-slate-300 mb-1">
                    Situação Cadastral *
                  </label>
                  <input
                    required
                    value={dados.situacaoCadastral}
                    onChange={(e) => setDados({ ...dados, situacaoCadastral: e.target.value })}
                    className="w-full rounded-xl border border-slate-300 dark:border-white/15 px-3.5 py-2.5 text-sm"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-xs font-bold uppercase text-slate-600 dark:text-slate-300 mb-1">
                    CNAE Principal (SCM) *
                  </label>
                  <input
                    required
                    value={dados.cnaePrincipal}
                    onChange={(e) => setDados({ ...dados, cnaePrincipal: e.target.value })}
                    className="w-full rounded-xl border border-slate-300 dark:border-white/15 px-3.5 py-2.5 text-sm"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-xs font-bold uppercase text-slate-600 dark:text-slate-300 mb-1">
                    Número da Licença / Ato Anatel (Editável) *
                  </label>
                  <input
                    required
                    value={dados.registroAnatel}
                    onChange={(e) => setDados({ ...dados, registroAnatel: e.target.value })}
                    className="w-full rounded-xl border border-slate-300 dark:border-white/15 px-3.5 py-2.5 text-sm font-semibold"
                  />
                </div>
                <div className="sm:col-span-2">
                  <EditorTinyMCE
                    rotulo="Descrição Regulatória Completa"
                    valor={dados.descricaoRegulatoria}
                    onChange={(v) => setDados({ ...dados, descricaoRegulatoria: v })}
                    altura={240}
                    obrigatorio
                    compacto
                  />
                </div>
              </div>
            )}

            {aba === "metricas" && (
              <div className="space-y-6">
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold uppercase text-[#283583] dark:text-[#88D1F5]">
                      Métricas de Autoridade &amp; Prova Social
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        setDados({
                          ...dados,
                          metricasProvaSocialJson: [
                            ...dados.metricasProvaSocialJson,
                            { valor: "", titulo: "", detalhe: "" },
                          ],
                        })
                      }
                      className="text-xs font-bold text-[#0086CD] hover:underline"
                    >
                      + Adicionar Métrica
                    </button>
                  </div>
                  {dados.metricasProvaSocialJson.map((m, i) => (
                    <div key={i} className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-center">
                      <input
                        value={m.valor}
                        onChange={(e) => {
                          const arr = [...dados.metricasProvaSocialJson];
                          arr[i] = { ...arr[i], valor: e.target.value };
                          setDados({ ...dados, metricasProvaSocialJson: arr });
                        }}
                        placeholder="Ex.: 4,90 / 5"
                        className="sm:col-span-2 rounded-xl border border-slate-300 dark:border-white/15 px-3 py-2 text-xs font-bold"
                      />
                      <input
                        value={m.titulo}
                        onChange={(e) => {
                          const arr = [...dados.metricasProvaSocialJson];
                          arr[i] = { ...arr[i], titulo: e.target.value };
                          setDados({ ...dados, metricasProvaSocialJson: arr });
                        }}
                        placeholder="Título"
                        className="sm:col-span-3 rounded-xl border border-slate-300 dark:border-white/15 px-3 py-2 text-xs font-semibold"
                      />
                      <input
                        value={m.detalhe}
                        onChange={(e) => {
                          const arr = [...dados.metricasProvaSocialJson];
                          arr[i] = { ...arr[i], detalhe: e.target.value };
                          setDados({ ...dados, metricasProvaSocialJson: arr });
                        }}
                        placeholder="Detalhe da fonte/ranking"
                        className="sm:col-span-6 rounded-xl border border-slate-300 dark:border-white/15 px-3 py-2 text-xs"
                      />
                      <button
                        type="button"
                        onClick={() =>
                          setDados({
                            ...dados,
                            metricasProvaSocialJson: dados.metricasProvaSocialJson.filter((_, idx) => idx !== i),
                          })
                        }
                        className="sm:col-span-1 text-xs font-bold text-red-500"
                      >
                        Remover
                      </button>
                    </div>
                  ))}
                </div>

                <div className="space-y-3 pt-4 border-t border-slate-200 dark:border-white/10">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold uppercase text-[#283583] dark:text-[#88D1F5]">
                      Diferenciais Competitivos
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        setDados({
                          ...dados,
                          diferenciaisJson: [...dados.diferenciaisJson, { titulo: "", descricao: "" }],
                        })
                      }
                      className="text-xs font-bold text-[#0086CD] hover:underline"
                    >
                      + Adicionar Diferencial
                    </button>
                  </div>
                  {dados.diferenciaisJson.map((d, i) => (
                    <div key={i} className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-center">
                      <input
                        value={d.titulo}
                        onChange={(e) => {
                          const arr = [...dados.diferenciaisJson];
                          arr[i] = { ...arr[i], titulo: e.target.value };
                          setDados({ ...dados, diferenciaisJson: arr });
                        }}
                        placeholder="Título do diferencial"
                        className="sm:col-span-4 rounded-xl border border-slate-300 dark:border-white/15 px-3 py-2 text-xs font-semibold"
                      />
                      <input
                        value={d.descricao}
                        onChange={(e) => {
                          const arr = [...dados.diferenciaisJson];
                          arr[i] = { ...arr[i], descricao: e.target.value };
                          setDados({ ...dados, diferenciaisJson: arr });
                        }}
                        placeholder="Descrição completa"
                        className="sm:col-span-7 rounded-xl border border-slate-300 dark:border-white/15 px-3 py-2 text-xs"
                      />
                      <button
                        type="button"
                        onClick={() =>
                          setDados({
                            ...dados,
                            diferenciaisJson: dados.diferenciaisJson.filter((_, idx) => idx !== i),
                          })
                        }
                        className="sm:col-span-1 text-xs font-bold text-red-500"
                      >
                        Remover
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {aba === "cta" && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-bold uppercase text-slate-600 dark:text-slate-300 mb-1">
                    Endereço Completo da Sede *
                  </label>
                  <input
                    required
                    value={dados.enderecoCompleto}
                    onChange={(e) => setDados({ ...dados, enderecoCompleto: e.target.value })}
                    className="w-full rounded-xl border border-slate-300 dark:border-white/15 px-3.5 py-2.5 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold uppercase text-slate-600 dark:text-slate-300 mb-1">
                    Telefone Fixo Oficial *
                  </label>
                  <input
                    required
                    value={dados.telefoneContato}
                    onChange={(e) => setDados({ ...dados, telefoneContato: e.target.value })}
                    className="w-full rounded-xl border border-slate-300 dark:border-white/15 px-3.5 py-2.5 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold uppercase text-slate-600 dark:text-slate-300 mb-1">
                    WhatsApp Comercial *
                  </label>
                  <input
                    required
                    value={dados.whatsappContato}
                    onChange={(e) => setDados({ ...dados, whatsappContato: e.target.value })}
                    className="w-full rounded-xl border border-slate-300 dark:border-white/15 px-3.5 py-2.5 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold uppercase text-slate-600 dark:text-slate-300 mb-1">
                    E-mail Oficial *
                  </label>
                  <input
                    type="email"
                    required
                    value={dados.emailContato}
                    onChange={(e) => setDados({ ...dados, emailContato: e.target.value })}
                    className="w-full rounded-xl border border-slate-300 dark:border-white/15 px-3.5 py-2.5 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold uppercase text-slate-600 dark:text-slate-300 mb-1">
                    Horário de Atendimento *
                  </label>
                  <input
                    required
                    value={dados.horarioAtendimento}
                    onChange={(e) => setDados({ ...dados, horarioAtendimento: e.target.value })}
                    className="w-full rounded-xl border border-slate-300 dark:border-white/15 px-3.5 py-2.5 text-sm"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-xs font-bold uppercase text-slate-600 dark:text-slate-300 mb-1">
                    Cidades / Área de Cobertura Regional *
                  </label>
                  <textarea
                    rows={2}
                    required
                    value={dados.areaCobertura}
                    onChange={(e) => setDados({ ...dados, areaCobertura: e.target.value })}
                    className="w-full rounded-xl border border-slate-300 dark:border-white/15 px-3.5 py-2 text-sm"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-xs font-bold uppercase text-slate-600 dark:text-slate-300 mb-1">
                    Título do CTA Final *
                  </label>
                  <input
                    required
                    value={dados.ctaTitulo}
                    onChange={(e) => setDados({ ...dados, ctaTitulo: e.target.value })}
                    className="w-full rounded-xl border border-slate-300 dark:border-white/15 px-3.5 py-2.5 text-sm"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-xs font-bold uppercase text-slate-600 dark:text-slate-300 mb-1">
                    Texto do CTA Final *
                  </label>
                  <textarea
                    rows={2}
                    required
                    value={dados.ctaTexto}
                    onChange={(e) => setDados({ ...dados, ctaTexto: e.target.value })}
                    className="w-full rounded-xl border border-slate-300 dark:border-white/15 px-3.5 py-2 text-sm"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-xs font-bold uppercase text-slate-600 dark:text-slate-300 mb-1">
                    Mensagem Pré-preenchida do WhatsApp *
                  </label>
                  <input
                    required
                    value={dados.ctaWhatsappMsg}
                    onChange={(e) => setDados({ ...dados, ctaWhatsappMsg: e.target.value })}
                    className="w-full rounded-xl border border-slate-300 dark:border-white/15 px-3.5 py-2.5 text-sm"
                  />
                </div>
              </div>
            )}

            <div className="pt-4 border-t border-slate-200 dark:border-white/10 flex items-center justify-between">
              <span className="text-xs text-slate-500 font-mono">Padrão Spatial Glass 2026</span>
              <Botao type="submit" carregando={salvando}>
                Salvar Alterações
              </Botao>
            </div>
          </div>
        </form>
      )}
    </AdminLayout>
  );
}
