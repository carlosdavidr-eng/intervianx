"use client";

import React, { useCallback, useEffect, useState } from "react";
import AdminLayout from "@/componentes/AdminLayout";
import CabecalhoPagina from "@/componentes/admin/CabecalhoPagina";
import Badge from "@/componentes/ui/badge";
import Botao from "@/componentes/ui/botao";
import Modal from "@/componentes/ui/modal";
import EditorTinyMCE from "@/componentes/ui/EditorTinyMCE";
import { obterUrlApi, requisicaoApi } from "@/lib/api";

interface NormaItem {
  codigo: string;
  titulo: string;
  descricao: string;
}

interface DocumentoScm {
  id: number;
  titulo: string;
  descricao: string | null;
  arquivoPath: string;
  tipoDocumento: "PDF" | "CONTRATO" | "POLITICA" | "LINK_OFICIAL";
  validade?: string | null;
  ordem: number;
  ativo: boolean;
  nomeArquivo?: string | null;
  tamanhoBytes?: number | null;
}

type ModoOrigemDoc = "upload" | "url";

function formatarDataIsoParaBr(iso: string): string {
  if (!iso || !/^\d{4}-\d{2}-\d{2}$/.test(iso)) return "";
  const [ano, mes, dia] = iso.split("-");
  return `${dia}/${mes}/${ano}`;
}

function montarTextoValidade(inicioIso: string, fimIso: string): string {
  const ini = formatarDataIsoParaBr(inicioIso);
  const fim = formatarDataIsoParaBr(fimIso);
  if (ini && fim) return `Vigente de ${ini} até ${fim}`;
  if (ini) return `Vigente desde ${ini} · Prazo indeterminado`;
  if (fim) return `Válido até ${fim}`;
  return "";
}

function formatarTamanhoArquivo(bytes?: number | null): string {
  if (!bytes || bytes <= 0) return "";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function extrairResumoArquivo(doc: DocumentoScm): string {
  if (doc.nomeArquivo) return doc.nomeArquivo;
  if (doc.arquivoPath.startsWith("/uploads/")) return doc.arquivoPath.split("/").pop() || doc.arquivoPath;
  return doc.arquivoPath;
}

interface ScmAnatelAdminDTO {
  id: number;
  tituloPrincipal: string;
  subtitulo: string;
  badgeDestaque: string;
  conteudoIntroducao: string;
  razaoSocial: string;
  nomeFantasia: string;
  cnpj: string;
  dataAberturaCnpj: string;
  dataAberturaFormatada?: string;
  cnaePrincipal: string;
  dataProtocoloScm: string;
  numeroAtoAnatel: string;
  numeroFistel: string;
  numeroProcessoSei: string;
  deliberacaoAnatel: string;
  situacaoRegulatoria: string;
  linkConsultaAnatel: string;
  linkDocumentoPublicacaoAnatel: string;
  textoTransparenciaCompleta: string;
  normasJson: NormaItem[];
  enderecoCompleto: string;
  telefoneContato: string;
  emailContato: string;
  horarioOuvidoria: string;
  documentos: DocumentoScm[];
  ativo: boolean;
}

type AbaScm = "cabecalho" | "anatel" | "transparencia" | "documentos" | "contato";

function resolverUrlDoc(caminho: string): string {
  if (!caminho) return "#";
  if (caminho.startsWith("/uploads/")) return `${obterUrlApi().replace(/\/api$/, "")}${caminho}`;
  return caminho;
}

export default function AdminScmAnatelPage() {
  const [dados, setDados] = useState<ScmAnatelAdminDTO | null>(null);
  const [carregando, setCarregando] = useState(true);
  const [salvando, setSalvando] = useState(false);
  const [aba, setAba] = useState<AbaScm>("cabecalho");
  const [toast, setToast] = useState<{ tipo: "sucesso" | "erro"; texto: string } | null>(null);

  // Novo documento / Upload PDF (multipart até 50 MB)
  const [modoNovoDoc, setModoNovoDoc] = useState<ModoOrigemDoc>("upload");
  const [novoDoc, setNovoDoc] = useState({
    titulo: "",
    descricao: "",
    arquivoPath: "",
    tipoDocumento: "PDF" as "PDF" | "CONTRATO" | "POLITICA" | "LINK_OFICIAL",
    validade: "Vigente · Prazo indeterminado",
    ordem: 1,
    ativo: true,
    nomeArquivo: "",
    tamanhoBytes: 0,
  });
  const [enviandoPdf, setEnviandoPdf] = useState(false);
  const [salvandoDoc, setSalvandoDoc] = useState(false);

  // Edição / Troca de PDF
  const [docEditando, setDocEditando] = useState<{
    id: number;
    titulo: string;
    descricao: string;
    arquivoPath: string;
    tipoDocumento: "PDF" | "CONTRATO" | "POLITICA" | "LINK_OFICIAL";
    validade: string;
    ordem: number;
    ativo: boolean;
    nomeArquivo?: string | null;
    tamanhoBytes?: number | null;
  } | null>(null);
  const [modoEdicaoDoc, setModoEdicaoDoc] = useState<ModoOrigemDoc>("upload");
  const [enviandoPdfEdicao, setEnviandoPdfEdicao] = useState(false);
  const [salvandoEdicaoDoc, setSalvandoEdicaoDoc] = useState(false);

  const [docExcluir, setDocExcluir] = useState<DocumentoScm | null>(null);
  const [excluindoDoc, setExcluindoDoc] = useState(false);

  const mostrarToast = useCallback((tipo: "sucesso" | "erro", texto: string) => {
    setToast({ tipo, texto });
    setTimeout(() => setToast((atual) => (atual?.texto === texto ? null : atual)), 4500);
  }, []);

  const carregar = useCallback(async () => {
    setCarregando(true);
    try {
      const res = await requisicaoApi<ScmAnatelAdminDTO>("/admin/institucional/scm-anatel");
      if (res.sucesso && res.dados) {
        setDados(res.dados);
        setNovoDoc((prev) => ({ ...prev, ordem: (res.dados?.documentos?.length || 0) + 1 }));
      } else {
        mostrarToast("erro", "Erro ao carregar dados regulatórios SCM/Anatel.");
      }
    } catch {
      mostrarToast("erro", "Falha de comunicação ao carregar SCM/Anatel.");
    } finally {
      setCarregando(false);
    }
  }, [mostrarToast]);

  useEffect(() => {
    carregar();
  }, [carregar]);

  const handleSalvar = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!dados) return;
    setSalvando(true);
    try {
      const res = await requisicaoApi<ScmAnatelAdminDTO>("/admin/institucional/scm-anatel", {
        method: "PUT",
        body: JSON.stringify(dados),
      });
      if (res.sucesso && res.dados) {
        setDados(res.dados);
        mostrarToast("sucesso", "Dados SCM / Anatel salvos com sucesso!");
      } else {
        mostrarToast("erro", (res as any).erro?.mensagem || "Verifique os campos obrigatórios.");
      }
    } catch {
      mostrarToast("erro", "Erro ao salvar dados SCM/Anatel.");
    } finally {
      setSalvando(false);
    }
  };

  const handleAlternarStatus = async () => {
    const res = await requisicaoApi<ScmAnatelAdminDTO>("/admin/institucional/scm-anatel/status", {
      method: "PATCH",
    });
    if (res.sucesso && res.dados) {
      setDados(res.dados);
      mostrarToast("sucesso", `Página SCM/Anatel ${res.dados.ativo ? "ativada" : "desativada"}.`);
    }
  };

  const enviarArquivoPdfMultipart = async (
    file: File
  ): Promise<{ caminho: string; nomeArquivo?: string; tamanhoBytes?: number } | null> => {
    if (!file.name.toLowerCase().endsWith(".pdf") || (file.type && file.type !== "application/pdf")) {
      mostrarToast("erro", "Selecione um arquivo PDF válido (.pdf).");
      return null;
    }
    if (file.size > 50 * 1024 * 1024) {
      mostrarToast("erro", "O arquivo PDF deve ter no máximo 50 MB.");
      return null;
    }

    const formData = new FormData();
    formData.append("arquivo", file);

    const res = await requisicaoApi<{ caminho: string; nomeArquivo?: string; tamanhoBytes?: number }>(
      "/admin/institucional/scm-anatel/upload-pdf",
      {
        method: "POST",
        body: formData,
      }
    );

    if (res.sucesso && res.dados?.caminho) {
      return res.dados;
    }
    mostrarToast("erro", (res as any).erro?.mensagem || "Arquivo rejeitado: envie um PDF válido.");
    return null;
  };

  const handleUploadPdf = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setEnviandoPdf(true);
    try {
      const enviado = await enviarArquivoPdfMultipart(file);
      if (enviado) {
        setNovoDoc((prev) => ({
          ...prev,
          arquivoPath: enviado.caminho,
          nomeArquivo: enviado.nomeArquivo || file.name,
          tamanhoBytes: enviado.tamanhoBytes || file.size,
          tipoDocumento: prev.tipoDocumento === "LINK_OFICIAL" ? "PDF" : prev.tipoDocumento,
          titulo: prev.titulo || file.name.replace(/\.pdf$/i, ""),
        }));
        mostrarToast("sucesso", "PDF validado (%PDF-) e enviado com sucesso!");
      }
    } catch {
      mostrarToast("erro", "Erro no upload do PDF.");
    } finally {
      setEnviandoPdf(false);
      e.target.value = "";
    }
  };

  const handleUploadPdfEdicao = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !docEditando) return;

    setEnviandoPdfEdicao(true);
    try {
      const enviado = await enviarArquivoPdfMultipart(file);
      if (enviado) {
        setDocEditando((prev) =>
          prev
            ? {
                ...prev,
                arquivoPath: enviado.caminho,
                nomeArquivo: enviado.nomeArquivo || file.name,
                tamanhoBytes: enviado.tamanhoBytes || file.size,
              }
            : null
        );
        mostrarToast("sucesso", "Novo PDF validado! Clique em Salvar para substituir o anexo.");
      }
    } catch {
      mostrarToast("erro", "Erro no upload do novo PDF.");
    } finally {
      setEnviandoPdfEdicao(false);
      e.target.value = "";
    }
  };

  const handleCriarDocumento = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!novoDoc.arquivoPath.trim()) {
      mostrarToast("erro", "Envie um arquivo PDF ou informe uma URL HTTPS antes de adicionar.");
      return;
    }
    setSalvandoDoc(true);
    try {
      const res = await requisicaoApi("/admin/institucional/scm-anatel/documentos", {
        method: "POST",
        body: JSON.stringify({
          titulo: novoDoc.titulo,
          descricao: novoDoc.descricao,
          arquivoPath: novoDoc.arquivoPath,
          tipoDocumento: novoDoc.tipoDocumento,
          validade: novoDoc.validade,
          ordem: Number(novoDoc.ordem) || 0,
          ativo: novoDoc.ativo,
        }),
      });
      if (res.sucesso) {
        mostrarToast("sucesso", "Documento adicionado à central pública!");
        setNovoDoc({
          titulo: "",
          descricao: "",
          arquivoPath: "",
          tipoDocumento: "PDF",
          validade: "Vigente · Prazo indeterminado",
          ordem: (dados?.documentos?.length || 0) + 2,
          ativo: true,
          nomeArquivo: "",
          tamanhoBytes: 0,
        });
        await carregar();
      } else {
        mostrarToast("erro", (res as any).erro?.mensagem || "Erro ao adicionar documento.");
      }
    } finally {
      setSalvandoDoc(false);
    }
  };

  const abrirModalEdicaoDoc = (doc: DocumentoScm) => {
    setDocEditando({
      id: doc.id,
      titulo: doc.titulo,
      descricao: doc.descricao || "",
      arquivoPath: doc.arquivoPath,
      tipoDocumento: doc.tipoDocumento,
      validade: doc.validade || "",
      ordem: doc.ordem,
      ativo: doc.ativo,
      nomeArquivo: doc.nomeArquivo,
      tamanhoBytes: doc.tamanhoBytes,
    });
    setModoEdicaoDoc(doc.arquivoPath.startsWith("/uploads/") ? "upload" : "url");
  };

  const handleSalvarEdicaoDocumento = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!docEditando) return;
    setSalvandoEdicaoDoc(true);
    try {
      const res = await requisicaoApi(`/admin/institucional/scm-anatel/documentos/${docEditando.id}`, {
        method: "PUT",
        body: JSON.stringify({
          titulo: docEditando.titulo,
          descricao: docEditando.descricao,
          arquivoPath: docEditando.arquivoPath,
          tipoDocumento: docEditando.tipoDocumento,
          validade: docEditando.validade,
          ordem: Number(docEditando.ordem) || 0,
          ativo: docEditando.ativo,
        }),
      });
      if (res.sucesso) {
        mostrarToast("sucesso", "Documento atualizado com sucesso!");
        setDocEditando(null);
        await carregar();
      } else {
        mostrarToast("erro", (res as any).erro?.mensagem || "Erro ao atualizar documento.");
      }
    } finally {
      setSalvandoEdicaoDoc(false);
    }
  };

  const handleAlternarDoc = async (doc: DocumentoScm) => {
    const res = await requisicaoApi(`/admin/institucional/scm-anatel/documentos/${doc.id}/status`, {
      method: "PATCH",
    });
    if (res.sucesso) {
      mostrarToast("sucesso", `Documento "${doc.titulo}" atualizado.`);
      await carregar();
    }
  };

  const confirmarExcluirDoc = async () => {
    if (!docExcluir) return;
    setExcluindoDoc(true);
    const res = await requisicaoApi(`/admin/institucional/scm-anatel/documentos/${docExcluir.id}`, {
      method: "DELETE",
    });
    setExcluindoDoc(false);
    if (res.sucesso) {
      mostrarToast("sucesso", "Documento removido com sucesso.");
      setDocExcluir(null);
      await carregar();
    } else {
      mostrarToast("erro", "Erro ao excluir documento.");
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
        titulo="SCM / Anatel & Transparência Regulatória"
        descricao="Gerencie outorga SCM, CNPJ, Fistel, Processo SEI, documentos PDF públicos, normas e ouvidoria"
        acao={
          <div className="flex flex-wrap items-center gap-2.5">
            {dados && (
              <button type="button" onClick={handleAlternarStatus} title="Clique para alternar status">
                {dados.ativo ? <Badge variante="sucesso">Ativo</Badge> : <Badge variante="erro">Inativo</Badge>}
              </button>
            )}
            <a href="/scm-anatel" target="_blank" rel="noopener noreferrer">
              <Botao variante="secundario">Abrir /scm-anatel ↗</Botao>
            </a>
          </div>
        }
      />

      {carregando || !dados ? (
        <div className="rounded-3xl bg-white dark:bg-[#070b18] border border-slate-200/80 dark:border-white/10 p-10 text-center text-sm text-slate-500">
          Carregando informações regulatórias SCM/Anatel...
        </div>
      ) : (
        <div className="space-y-6">
          {/* Card Resumo */}
          <div className="rounded-3xl bg-white dark:bg-[#070b18] border border-slate-200/80 dark:border-white/10 p-5 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs font-bold uppercase text-[#0086CD] dark:text-[#88D1F5]">
                  {dados.razaoSocial}
                </span>
                <span className="text-xs font-mono text-slate-500">CNPJ: {dados.cnpj}</span>
                <Badge variante="informacao">{dados.documentos.length} documento(s)</Badge>
              </div>
              <p className="mt-1 text-sm font-bold text-[#283583] dark:text-white">
                {dados.numeroAtoAnatel || "Ato Anatel pendente"} · Processo SEI: {dados.numeroProcessoSei || "—"}
              </p>
              {!dados.numeroFistel && (
                <p className="mt-1 text-xs text-amber-700 dark:text-amber-300">
                  ⚠ Campo <strong>Número Fistel</strong> em aberto — preencha na aba &quot;2. Dados Legais &amp; Anatel&quot; quando desejar exibir.
                </p>
              )}
            </div>
            <Botao onClick={handleSalvar as any} carregando={salvando}>
              Salvar Alterações
            </Botao>
          </div>

          {/* 5 Abas */}
          <div className="flex flex-wrap gap-2">
            {(
              [
                { id: "cabecalho", label: "1. Cabeçalho & Apresentação" },
                { id: "anatel", label: "2. Dados Legais & Anatel" },
                { id: "transparencia", label: "3. Transparência & Normas" },
                { id: "documentos", label: `4. Documentos & PDFs (${dados.documentos.length})` },
                { id: "contato", label: "5. Contato & Ouvidoria" },
              ] as { id: AbaScm; label: string }[]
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

          {aba !== "documentos" ? (
            <form
              onSubmit={handleSalvar}
              className="rounded-3xl bg-white dark:bg-[#070b18] border border-slate-200/80 dark:border-white/10 p-6 shadow-sm space-y-5"
            >
              {aba === "cabecalho" && (
                <>
                  <div>
                    <label className="block text-xs font-bold uppercase text-slate-600 dark:text-slate-300 mb-1">
                      Badge de Destaque *
                    </label>
                    <input
                      required
                      value={dados.badgeDestaque}
                      onChange={(e) => setDados({ ...dados, badgeDestaque: e.target.value })}
                      className="w-full rounded-xl border border-slate-300 dark:border-white/15 px-3.5 py-2.5 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold uppercase text-slate-600 dark:text-slate-300 mb-1">
                      Título Principal *
                    </label>
                    <input
                      required
                      value={dados.tituloPrincipal}
                      onChange={(e) => setDados({ ...dados, tituloPrincipal: e.target.value })}
                      className="w-full rounded-xl border border-slate-300 dark:border-white/15 px-3.5 py-2.5 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold uppercase text-slate-600 dark:text-slate-300 mb-1">
                      Subtítulo *
                    </label>
                    <textarea
                      rows={2}
                      required
                      value={dados.subtitulo}
                      onChange={(e) => setDados({ ...dados, subtitulo: e.target.value })}
                      className="w-full rounded-xl border border-slate-300 dark:border-white/15 px-3.5 py-2.5 text-sm"
                    />
                  </div>
                  <div>
                    <EditorTinyMCE
                      rotulo="Introdução Institucional"
                      valor={dados.conteudoIntroducao}
                      onChange={(v) => setDados({ ...dados, conteudoIntroducao: v })}
                      altura={240}
                      obrigatorio
                      compacto
                    />
                  </div>
                </>
              )}

              {aba === "anatel" && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="sm:col-span-2">
                    <label className="block text-xs font-bold uppercase text-slate-600 dark:text-slate-300 mb-1">
                      Razão Social *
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
                      CNPJ *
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
                      Data de Abertura do CNPJ *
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
                      Data do Protocolo SCM
                    </label>
                    <input
                      type="date"
                      value={dados.dataProtocoloScm || ""}
                      onChange={(e) => setDados({ ...dados, dataProtocoloScm: e.target.value })}
                      className="w-full rounded-xl border border-slate-300 dark:border-white/15 px-3.5 py-2.5 text-sm"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="block text-xs font-bold uppercase text-slate-600 dark:text-slate-300 mb-1">
                      CNAE Principal *
                    </label>
                    <input
                      required
                      value={dados.cnaePrincipal}
                      onChange={(e) => setDados({ ...dados, cnaePrincipal: e.target.value })}
                      className="w-full rounded-xl border border-slate-300 dark:border-white/15 px-3.5 py-2.5 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold uppercase text-slate-600 dark:text-slate-300 mb-1">
                      Número do Ato / Termo Anatel
                    </label>
                    <input
                      value={dados.numeroAtoAnatel}
                      onChange={(e) => setDados({ ...dados, numeroAtoAnatel: e.target.value })}
                      className="w-full rounded-xl border border-slate-300 dark:border-white/15 px-3.5 py-2.5 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold uppercase text-slate-600 dark:text-slate-300 mb-1">
                      Número Fistel (Opcional / Editável)
                    </label>
                    <input
                      value={dados.numeroFistel}
                      onChange={(e) => setDados({ ...dados, numeroFistel: e.target.value })}
                      placeholder="Informe o número Fistel oficial da Anatel"
                      className="w-full rounded-xl border border-slate-300 dark:border-white/15 px-3.5 py-2.5 text-sm font-mono"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold uppercase text-slate-600 dark:text-slate-300 mb-1">
                      Número do Processo SEI Anatel
                    </label>
                    <input
                      value={dados.numeroProcessoSei}
                      onChange={(e) => setDados({ ...dados, numeroProcessoSei: e.target.value })}
                      className="w-full rounded-xl border border-slate-300 dark:border-white/15 px-3.5 py-2.5 text-sm font-mono"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold uppercase text-slate-600 dark:text-slate-300 mb-1">
                      Situação Regulatória *
                    </label>
                    <input
                      required
                      value={dados.situacaoRegulatoria}
                      onChange={(e) => setDados({ ...dados, situacaoRegulatoria: e.target.value })}
                      className="w-full rounded-xl border border-slate-300 dark:border-white/15 px-3.5 py-2.5 text-sm"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="block text-xs font-bold uppercase text-slate-600 dark:text-slate-300 mb-1">
                      Deliberação do Conselho Diretor / Análise de Conselheiro
                    </label>
                    <input
                      value={dados.deliberacaoAnatel}
                      onChange={(e) => setDados({ ...dados, deliberacaoAnatel: e.target.value })}
                      className="w-full rounded-xl border border-slate-300 dark:border-white/15 px-3.5 py-2.5 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold uppercase text-slate-600 dark:text-slate-300 mb-1">
                      Link de Consulta Pública Anatel
                    </label>
                    <input
                      value={dados.linkConsultaAnatel}
                      onChange={(e) => setDados({ ...dados, linkConsultaAnatel: e.target.value })}
                      className="w-full rounded-xl border border-slate-300 dark:border-white/15 px-3.5 py-2.5 text-xs font-mono"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold uppercase text-slate-600 dark:text-slate-300 mb-1">
                      Link do Documento Oficial Publicação Anatel (ex.: 273677)
                    </label>
                    <input
                      value={dados.linkDocumentoPublicacaoAnatel}
                      onChange={(e) => setDados({ ...dados, linkDocumentoPublicacaoAnatel: e.target.value })}
                      className="w-full rounded-xl border border-slate-300 dark:border-white/15 px-3.5 py-2.5 text-xs font-mono"
                    />
                  </div>
                </div>
              )}

              {aba === "transparencia" && (
                <div className="space-y-5">
                  <div>
                    <EditorTinyMCE
                      rotulo="Texto Completo de Transparência & Direitos do Assinante"
                      valor={dados.textoTransparenciaCompleta}
                      onChange={(v) => setDados({ ...dados, textoTransparenciaCompleta: v })}
                      altura={380}
                      obrigatorio
                    />
                  </div>

                  <div className="space-y-3 pt-2">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold uppercase text-[#283583] dark:text-[#88D1F5]">
                        Resoluções &amp; Normas Aplicáveis
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          setDados({
                            ...dados,
                            normasJson: [...dados.normasJson, { codigo: "", titulo: "", descricao: "" }],
                          })
                        }
                        className="text-xs font-bold text-[#0086CD] hover:underline"
                      >
                        + Adicionar Norma
                      </button>
                    </div>
                    {dados.normasJson.map((n, i) => (
                      <div key={i} className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-center">
                        <input
                          value={n.codigo}
                          onChange={(e) => {
                            const arr = [...dados.normasJson];
                            arr[i] = { ...arr[i], codigo: e.target.value };
                            setDados({ ...dados, normasJson: arr });
                          }}
                          placeholder="Código (ex.: Res. 614/2013)"
                          className="sm:col-span-3 rounded-xl border border-slate-300 dark:border-white/15 px-3 py-2 text-xs font-bold"
                        />
                        <input
                          value={n.titulo}
                          onChange={(e) => {
                            const arr = [...dados.normasJson];
                            arr[i] = { ...arr[i], titulo: e.target.value };
                            setDados({ ...dados, normasJson: arr });
                          }}
                          placeholder="Título"
                          className="sm:col-span-3 rounded-xl border border-slate-300 dark:border-white/15 px-3 py-2 text-xs font-semibold"
                        />
                        <input
                          value={n.descricao}
                          onChange={(e) => {
                            const arr = [...dados.normasJson];
                            arr[i] = { ...arr[i], descricao: e.target.value };
                            setDados({ ...dados, normasJson: arr });
                          }}
                          placeholder="Descrição"
                          className="sm:col-span-5 rounded-xl border border-slate-300 dark:border-white/15 px-3 py-2 text-xs"
                        />
                        <button
                          type="button"
                          onClick={() =>
                            setDados({ ...dados, normasJson: dados.normasJson.filter((_, idx) => idx !== i) })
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

              {aba === "contato" && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="sm:col-span-2">
                    <label className="block text-xs font-bold uppercase text-slate-600 dark:text-slate-300 mb-1">
                      Endereço Completo *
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
                      Telefone Oficial *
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
                      E-mail / DPO Oficial *
                    </label>
                    <input
                      type="email"
                      required
                      value={dados.emailContato}
                      onChange={(e) => setDados({ ...dados, emailContato: e.target.value })}
                      className="w-full rounded-xl border border-slate-300 dark:border-white/15 px-3.5 py-2.5 text-sm"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="block text-xs font-bold uppercase text-slate-600 dark:text-slate-300 mb-1">
                      Horário de Atendimento &amp; Ouvidoria *
                    </label>
                    <input
                      required
                      value={dados.horarioOuvidoria}
                      onChange={(e) => setDados({ ...dados, horarioOuvidoria: e.target.value })}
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
            </form>
          ) : (
            /* Aba 4: Documentos & Contratos Públicos (CRUD Completo + Upload PDF Magic Bytes) */
            <div className="space-y-6">
              <form
                onSubmit={handleCriarDocumento}
                className="rounded-3xl bg-white dark:bg-[#070b18] border border-slate-200/80 dark:border-white/10 p-6 shadow-sm space-y-4"
              >
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h3 className="text-base font-bold text-[#283583] dark:text-white">
                      Adicionar Documento Público (#documentos-publicos)
                    </h3>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Envie um arquivo PDF (até 50 MB, validado por assinatura %PDF-) ou informe uma URL externa HTTPS.
                    </p>
                  </div>
                  <div className="inline-flex rounded-xl border border-slate-200 dark:border-white/10 p-0.5 bg-slate-50 dark:bg-white/[0.03]">
                    <button
                      type="button"
                      onClick={() => setModoNovoDoc("upload")}
                      className={`px-3 py-1.5 text-xs font-bold rounded-lg transition-colors ${
                        modoNovoDoc === "upload"
                          ? "bg-[#283583] text-white"
                          : "text-slate-600 dark:text-slate-300"
                      }`}
                    >
                      Upload PDF
                    </button>
                    <button
                      type="button"
                      onClick={() => setModoNovoDoc("url")}
                      className={`px-3 py-1.5 text-xs font-bold rounded-lg transition-colors ${
                        modoNovoDoc === "url"
                          ? "bg-[#283583] text-white"
                          : "text-slate-600 dark:text-slate-300"
                      }`}
                    >
                      URL Externa (HTTPS)
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
                  <div className="sm:col-span-6">
                    <label className="block text-[11px] font-bold uppercase text-slate-500 mb-1">
                      Título do Documento *
                    </label>
                    <input
                      required
                      value={novoDoc.titulo}
                      onChange={(e) => setNovoDoc({ ...novoDoc, titulo: e.target.value })}
                      placeholder="Ex.: Contrato de Prestação de Serviço Intervia (Registrado)"
                      className="w-full rounded-xl border border-slate-300 dark:border-white/15 bg-white dark:bg-[#0b1021] px-3.5 py-2.5 text-sm"
                    />
                  </div>
                  <div className="sm:col-span-3">
                    <label className="block text-[11px] font-bold uppercase text-slate-500 mb-1">
                      Categoria / Tipo
                    </label>
                    <select
                      value={novoDoc.tipoDocumento}
                      onChange={(e) => setNovoDoc({ ...novoDoc, tipoDocumento: e.target.value as any })}
                      className="w-full rounded-xl border border-slate-300 dark:border-white/15 bg-white dark:bg-[#0b1021] px-3 py-2.5 text-sm"
                    >
                      <option value="PDF">Arquivo PDF</option>
                      <option value="CONTRATO">Contrato SCM</option>
                      <option value="POLITICA">Política / LGPD</option>
                      <option value="LINK_OFICIAL">Link Oficial Anatel</option>
                    </select>
                  </div>
                  <div className="sm:col-span-1">
                    <label className="block text-[11px] font-bold uppercase text-slate-500 mb-1">
                      Ordem
                    </label>
                    <input
                      type="number"
                      min={0}
                      max={999}
                      value={novoDoc.ordem}
                      onChange={(e) => setNovoDoc({ ...novoDoc, ordem: Number(e.target.value) })}
                      className="w-full rounded-xl border border-slate-300 dark:border-white/15 bg-white dark:bg-[#0b1021] px-3 py-2.5 text-sm font-mono"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="block text-[11px] font-bold uppercase text-slate-500 mb-1">
                      Status
                    </label>
                    <select
                      value={novoDoc.ativo ? "ativo" : "inativo"}
                      onChange={(e) => setNovoDoc({ ...novoDoc, ativo: e.target.value === "ativo" })}
                      className="w-full rounded-xl border border-slate-300 dark:border-white/15 bg-white dark:bg-[#0b1021] px-3 py-2.5 text-sm"
                    >
                      <option value="ativo">Ativo</option>
                      <option value="inativo">Inativo</option>
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
                  <div className="sm:col-span-7">
                    <label className="block text-[11px] font-bold uppercase text-slate-500 mb-1">
                      Descrição / Observação Curta (Opcional)
                    </label>
                    <input
                      value={novoDoc.descricao}
                      onChange={(e) => setNovoDoc({ ...novoDoc, descricao: e.target.value })}
                      placeholder="Breve resumo exibido no card da página pública /scm-anatel..."
                      className="w-full rounded-xl border border-slate-300 dark:border-white/15 bg-white dark:bg-[#0b1021] px-3.5 py-2.5 text-sm"
                    />
                  </div>
                  <div className="sm:col-span-5">
                    <label className="block text-[11px] font-bold uppercase text-slate-500 mb-1">
                      Validade / Vigência (Data + Prazo)
                    </label>
                    <input
                      list="sugestoes-validade-scm"
                      value={novoDoc.validade}
                      onChange={(e) => setNovoDoc({ ...novoDoc, validade: e.target.value })}
                      placeholder="Ex.: Vigente desde 17/11/2026 · Prazo indeterminado"
                      className="w-full rounded-xl border border-slate-300 dark:border-white/15 bg-white dark:bg-[#0b1021] px-3.5 py-2.5 text-sm"
                    />
                    <div className="mt-1.5 flex flex-wrap items-center gap-2 text-[11px] text-slate-500">
                      <label className="inline-flex items-center gap-1">
                        <span>Início:</span>
                        <input
                          type="date"
                          onChange={(e) => {
                            const txt = montarTextoValidade(e.target.value, "");
                            if (txt) setNovoDoc((p) => ({ ...p, validade: txt }));
                          }}
                          className="rounded-lg border border-slate-300 dark:border-white/15 bg-white dark:bg-[#0b1021] px-2 py-0.5 text-[11px]"
                        />
                      </label>
                      <label className="inline-flex items-center gap-1">
                        <span>Até (opcional):</span>
                        <input
                          type="date"
                          onChange={(e) => {
                            const fim = formatarDataIsoParaBr(e.target.value);
                            if (fim) {
                              setNovoDoc((p) => {
                                const m = p.validade.match(/(\d{2}\/\d{2}\/\d{4})/);
                                return {
                                  ...p,
                                  validade: m ? `Vigente de ${m[1]} até ${fim}` : `Válido até ${fim}`,
                                };
                              });
                            }
                          }}
                          className="rounded-lg border border-slate-300 dark:border-white/15 bg-white dark:bg-[#0b1021] px-2 py-0.5 text-[11px]"
                        />
                      </label>
                    </div>
                    <datalist id="sugestoes-validade-scm">
                      <option value="Vigente desde 17/11/2026 · Prazo indeterminado (Registrado)" />
                      <option value="Vigente desde 16/04/2012 · Prazo indeterminado (Ato nº 2.104)" />
                      <option value="Vigente desde 16/12/2026 · Atualização contínua" />
                      <option value="Vigente desde 16/12/2026 · Revisão anual (LGPD)" />
                      <option value="Vigente de 01/01/2027 até 31/12/2027" />
                    </datalist>
                  </div>
                </div>

                {modoNovoDoc === "upload" ? (
                  <div className="flex flex-col sm:flex-row sm:items-center gap-3 rounded-2xl border border-dashed border-slate-300 dark:border-white/15 bg-slate-50/70 dark:bg-white/[0.02] p-4">
                    <label className="cursor-pointer inline-flex items-center justify-center rounded-xl bg-[#283583] hover:bg-[#1e2866] px-4 py-2.5 text-xs font-bold text-white text-center shrink-0 transition-colors">
                      {enviandoPdf ? "Enviando e validando PDF..." : "Selecionar arquivo PDF (até 50 MB)"}
                      <input
                        type="file"
                        accept=".pdf,application/pdf"
                        onChange={handleUploadPdf}
                        disabled={enviandoPdf}
                        className="hidden"
                      />
                    </label>
                    <div className="flex-1 min-w-0 text-xs">
                      {novoDoc.arquivoPath ? (
                        <div className="flex flex-wrap items-center gap-2">
                          <Badge variante="sucesso">PDF pronto</Badge>
                          <span className="font-mono text-slate-700 dark:text-slate-200 truncate">
                            {novoDoc.nomeArquivo || novoDoc.arquivoPath}
                          </span>
                          {novoDoc.tamanhoBytes > 0 && (
                            <span className="text-slate-500">
                              ({formatarTamanhoArquivo(novoDoc.tamanhoBytes)})
                            </span>
                          )}
                        </div>
                      ) : (
                        <span className="text-slate-500">
                          Nenhum PDF anexado ainda. Apenas arquivos PDF reais (MIME application/pdf).
                        </span>
                      )}
                    </div>
                    <Botao type="submit" carregando={salvandoDoc} disabled={enviandoPdf || !novoDoc.arquivoPath}>
                      + Adicionar Documento
                    </Botao>
                  </div>
                ) : (
                  <div className="flex flex-col sm:flex-row gap-2.5">
                    <input
                      required
                      value={novoDoc.arquivoPath}
                      onChange={(e) => setNovoDoc({ ...novoDoc, arquivoPath: e.target.value })}
                      placeholder="https://... ou rota interna (ex.: /termos-de-uso)"
                      className="flex-1 rounded-xl border border-slate-300 dark:border-white/15 bg-white dark:bg-[#0b1021] px-3.5 py-2.5 text-xs font-mono"
                    />
                    <Botao type="submit" carregando={salvandoDoc}>
                      + Adicionar Documento
                    </Botao>
                  </div>
                )}
              </form>

              <div className="rounded-3xl bg-white dark:bg-[#070b18] border border-slate-200/80 dark:border-white/10 overflow-hidden shadow-sm">
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead className="bg-slate-50 dark:bg-white/[0.03] border-b border-slate-200 dark:border-white/10 text-xs uppercase text-slate-500">
                      <tr>
                        <th className="px-4 py-3.5 font-bold w-16 text-center">Ordem</th>
                        <th className="px-4 py-3.5 font-bold">Título &amp; Descrição</th>
                        <th className="px-4 py-3.5 font-bold">Validade</th>
                        <th className="px-4 py-3.5 font-bold">Arquivo / Origem</th>
                        <th className="px-4 py-3.5 font-bold">Status</th>
                        <th className="px-4 py-3.5 font-bold text-right">Ações</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-white/5">
                      {dados.documentos.length === 0 ? (
                        <tr>
                          <td colSpan={6} className="px-6 py-8 text-center text-xs text-slate-500">
                            Nenhum documento cadastrado. Use o formulário acima para adicionar o primeiro.
                          </td>
                        </tr>
                      ) : (
                        dados.documentos.map((doc) => {
                          const tamanhoFmt = formatarTamanhoArquivo(doc.tamanhoBytes);
                          return (
                            <tr key={doc.id} className="hover:bg-slate-50/80 dark:hover:bg-white/[0.02]">
                              <td className="px-4 py-4 text-center font-mono text-xs font-bold text-slate-500">
                                {doc.ordem}
                              </td>
                              <td className="px-4 py-4 max-w-md">
                                <div className="flex flex-wrap items-center gap-2">
                                  <span className="font-semibold text-slate-900 dark:text-white">
                                    {doc.titulo}
                                  </span>
                                  <Badge variante="informacao">{doc.tipoDocumento}</Badge>
                                </div>
                                {doc.descricao && (
                                  <div className="text-xs text-slate-500 dark:text-slate-400 mt-1 line-clamp-2">
                                    {doc.descricao}
                                  </div>
                                )}
                              </td>
                              <td className="px-4 py-4">
                                <span className="text-xs font-medium text-emerald-700 dark:text-emerald-300">
                                  {doc.validade || "Não informada"}
                                </span>
                              </td>
                              <td className="px-4 py-4 max-w-xs">
                                <div className="text-xs font-mono text-slate-700 dark:text-slate-300 truncate" title={doc.arquivoPath}>
                                  {extrairResumoArquivo(doc)}
                                </div>
                                <div className="text-[11px] text-slate-500 mt-0.5">
                                  {tamanhoFmt
                                    ? `PDF local · ${tamanhoFmt}`
                                    : doc.arquivoPath.startsWith("https://")
                                    ? "URL externa HTTPS"
                                    : "Rota interna"}
                                </div>
                              </td>
                              <td className="px-4 py-4">
                                <button
                                  type="button"
                                  onClick={() => handleAlternarDoc(doc)}
                                  title="Clique para alternar status"
                                >
                                  {doc.ativo ? (
                                    <Badge variante="sucesso">Ativo</Badge>
                                  ) : (
                                    <Badge variante="erro">Inativo</Badge>
                                  )}
                                </button>
                              </td>
                              <td className="px-4 py-4 text-right whitespace-nowrap space-x-3">
                                <a
                                  href={resolverUrlDoc(doc.arquivoPath)}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="text-xs font-semibold text-[#0086CD] hover:underline"
                                >
                                  Abrir ↗
                                </a>
                                <button
                                  type="button"
                                  onClick={() => abrirModalEdicaoDoc(doc)}
                                  className="text-xs font-semibold text-[#283583] dark:text-[#88D1F5] hover:underline"
                                >
                                  Editar
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setDocExcluir(doc)}
                                  className="text-xs font-semibold text-red-500 hover:underline"
                                >
                                  Excluir
                                </button>
                              </td>
                            </tr>
                          );
                        })
                      )}
                    </tbody>
                  </table>
                </div>
                <div className="px-6 py-3 border-t border-slate-200/80 dark:border-white/10 bg-slate-50/50 dark:bg-white/[0.01] flex items-center justify-between text-xs text-slate-500">
                  <span>
                    Total: <strong className="text-slate-900 dark:text-white">{dados.documentos.length}</strong> documento(s)
                  </span>
                  <span className="font-mono text-[11px]">Ordenado por Ordem ↑</span>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Modal de Edição / Substituição de PDF */}
      {docEditando && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-sm p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="modal-editar-doc-titulo"
        >
          <div className="w-full max-w-2xl rounded-3xl bg-white dark:bg-[#070b18] border border-slate-200 dark:border-white/10 shadow-2xl overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-200 dark:border-white/10 flex items-center justify-between">
              <div>
                <h3 id="modal-editar-doc-titulo" className="text-base font-bold text-[#283583] dark:text-white">
                  Editar Documento / Trocar Anexo
                </h3>
                <p className="text-xs text-slate-500">
                  Ao substituir o PDF anexado, o arquivo antigo será removido com segurança após salvar.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setDocEditando(null)}
                className="rounded-lg px-2.5 py-1 text-xs font-bold text-slate-500 hover:bg-slate-100 dark:hover:bg-white/10"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleSalvarEdicaoDocumento} className="p-6 space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
                <div className="sm:col-span-8">
                  <label className="block text-[11px] font-bold uppercase text-slate-500 mb-1">
                    Título do Documento *
                  </label>
                  <input
                    required
                    value={docEditando.titulo}
                    onChange={(e) => setDocEditando({ ...docEditando, titulo: e.target.value })}
                    className="w-full rounded-xl border border-slate-300 dark:border-white/15 bg-white dark:bg-[#0b1021] px-3.5 py-2.5 text-sm"
                  />
                </div>
                <div className="sm:col-span-4">
                  <label className="block text-[11px] font-bold uppercase text-slate-500 mb-1">
                    Categoria / Tipo
                  </label>
                  <select
                    value={docEditando.tipoDocumento}
                    onChange={(e) => setDocEditando({ ...docEditando, tipoDocumento: e.target.value as any })}
                    className="w-full rounded-xl border border-slate-300 dark:border-white/15 bg-white dark:bg-[#0b1021] px-3 py-2.5 text-sm"
                  >
                    <option value="PDF">Arquivo PDF</option>
                    <option value="CONTRATO">Contrato SCM</option>
                    <option value="POLITICA">Política / LGPD</option>
                    <option value="LINK_OFICIAL">Link Oficial Anatel</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-bold uppercase text-slate-500 mb-1">
                  Descrição Curta (Opcional)
                </label>
                <textarea
                  rows={2}
                  value={docEditando.descricao}
                  onChange={(e) => setDocEditando({ ...docEditando, descricao: e.target.value })}
                  className="w-full rounded-xl border border-slate-300 dark:border-white/15 bg-white dark:bg-[#0b1021] px-3.5 py-2.5 text-sm"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold uppercase text-slate-500 mb-1">
                  Validade / Vigência (Data + Prazo)
                </label>
                <input
                  list="sugestoes-validade-scm"
                  value={docEditando.validade}
                  onChange={(e) => setDocEditando({ ...docEditando, validade: e.target.value })}
                  placeholder="Ex.: Vigente desde 17/11/2026 · Prazo indeterminado"
                  className="w-full rounded-xl border border-slate-300 dark:border-white/15 bg-white dark:bg-[#0b1021] px-3.5 py-2.5 text-sm"
                />
                <div className="mt-1.5 flex flex-wrap items-center gap-2 text-[11px] text-slate-500">
                  <label className="inline-flex items-center gap-1">
                    <span>Início:</span>
                    <input
                      type="date"
                      onChange={(e) => {
                        const txt = montarTextoValidade(e.target.value, "");
                        if (txt) setDocEditando((p) => (p ? { ...p, validade: txt } : null));
                      }}
                      className="rounded-lg border border-slate-300 dark:border-white/15 bg-white dark:bg-[#0b1021] px-2 py-0.5 text-[11px]"
                    />
                  </label>
                  <label className="inline-flex items-center gap-1">
                    <span>Até (opcional):</span>
                    <input
                      type="date"
                      onChange={(e) => {
                        const fim = formatarDataIsoParaBr(e.target.value);
                        if (fim) {
                          setDocEditando((p) => {
                            if (!p) return null;
                            const m = p.validade.match(/(\d{2}\/\d{2}\/\d{4})/);
                            return {
                              ...p,
                              validade: m ? `Vigente de ${m[1]} até ${fim}` : `Válido até ${fim}`,
                            };
                          });
                        }
                      }}
                      className="rounded-lg border border-slate-300 dark:border-white/15 bg-white dark:bg-[#0b1021] px-2 py-0.5 text-[11px]"
                    />
                  </label>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-bold uppercase text-slate-500 mb-1">
                    Ordem de Exibição
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={999}
                    value={docEditando.ordem}
                    onChange={(e) => setDocEditando({ ...docEditando, ordem: Number(e.target.value) })}
                    className="w-full rounded-xl border border-slate-300 dark:border-white/15 bg-white dark:bg-[#0b1021] px-3.5 py-2.5 text-sm font-mono"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold uppercase text-slate-500 mb-1">
                    Status
                  </label>
                  <select
                    value={docEditando.ativo ? "ativo" : "inativo"}
                    onChange={(e) => setDocEditando({ ...docEditando, ativo: e.target.value === "ativo" })}
                    className="w-full rounded-xl border border-slate-300 dark:border-white/15 bg-white dark:bg-[#0b1021] px-3.5 py-2.5 text-sm"
                  >
                    <option value="ativo">Ativo (visível em /scm-anatel)</option>
                    <option value="inativo">Inativo (oculto)</option>
                  </select>
                </div>
              </div>

              <div className="space-y-2.5 pt-2 border-t border-slate-100 dark:border-white/10">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-bold uppercase text-slate-500">
                    Arquivo PDF ou URL do Documento
                  </span>
                  <div className="inline-flex rounded-lg border border-slate-200 dark:border-white/10 p-0.5 text-[11px]">
                    <button
                      type="button"
                      onClick={() => setModoEdicaoDoc("upload")}
                      className={`px-2.5 py-1 font-bold rounded-md ${
                        modoEdicaoDoc === "upload" ? "bg-[#283583] text-white" : "text-slate-500"
                      }`}
                    >
                      Substituir PDF
                    </button>
                    <button
                      type="button"
                      onClick={() => setModoEdicaoDoc("url")}
                      className={`px-2.5 py-1 font-bold rounded-md ${
                        modoEdicaoDoc === "url" ? "bg-[#283583] text-white" : "text-slate-500"
                      }`}
                    >
                      URL / Caminho
                    </button>
                  </div>
                </div>

                {modoEdicaoDoc === "upload" ? (
                  <div className="flex flex-col sm:flex-row sm:items-center gap-3 rounded-2xl border border-dashed border-slate-300 dark:border-white/15 bg-slate-50/70 dark:bg-white/[0.02] p-3.5">
                    <label className="cursor-pointer inline-flex items-center justify-center rounded-xl bg-[#283583] hover:bg-[#1e2866] px-4 py-2 text-xs font-bold text-white shrink-0">
                      {enviandoPdfEdicao ? "Enviando novo PDF..." : "Enviar Novo PDF (até 50 MB)"}
                      <input
                        type="file"
                        accept=".pdf,application/pdf"
                        onChange={handleUploadPdfEdicao}
                        disabled={enviandoPdfEdicao}
                        className="hidden"
                      />
                    </label>
                    <div className="min-w-0 flex-1 text-xs">
                      <div className="font-mono text-slate-700 dark:text-slate-200 truncate" title={docEditando.arquivoPath}>
                        {docEditando.nomeArquivo || docEditando.arquivoPath}
                      </div>
                      {docEditando.tamanhoBytes ? (
                        <div className="text-[11px] text-slate-500">
                          {formatarTamanhoArquivo(docEditando.tamanhoBytes)}
                        </div>
                      ) : null}
                    </div>
                  </div>
                ) : (
                  <input
                    required
                    value={docEditando.arquivoPath}
                    onChange={(e) => setDocEditando({ ...docEditando, arquivoPath: e.target.value })}
                    placeholder="https://... ou /uploads/scm-anatel/..."
                    className="w-full rounded-xl border border-slate-300 dark:border-white/15 bg-white dark:bg-[#0b1021] px-3.5 py-2.5 text-xs font-mono"
                  />
                )}
              </div>

              <div className="pt-4 border-t border-slate-200 dark:border-white/10 flex items-center justify-end gap-2.5">
                <Botao type="button" variante="secundario" onClick={() => setDocEditando(null)}>
                  Cancelar
                </Botao>
                <Botao type="submit" carregando={salvandoEdicaoDoc} disabled={enviandoPdfEdicao}>
                  Salvar Alterações
                </Botao>
              </div>
            </form>
          </div>
        </div>
      )}

      <Modal
        aberto={!!docExcluir}
        titulo="Excluir documento regulatório"
        descricao={`Tem certeza que deseja remover "${docExcluir?.titulo}" da página pública /scm-anatel?`}
        aoFechar={() => setDocExcluir(null)}
        aoConfirmar={confirmarExcluirDoc}
        textoConfirmar="Excluir"
        perigo
        carregando={excluindoDoc}
      />
    </AdminLayout>
  );
}
