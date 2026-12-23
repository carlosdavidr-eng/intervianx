import type { Metadata } from "next";
import Link from "next/link";
import { Cabecalho } from "@/componentes/cabecalho";
import { Rodape } from "@/componentes/rodape";
import { obterUrlApi, obterUrlBackendSSR } from "@/lib/api";
import { sanitizarHtmlEditorial } from "@/lib/html-seguro";

export const revalidate = 60;

export const metadata: Metadata = {
  title: "Transparência Regulatória — Outorga SCM / Anatel & LGPD",
  description:
    "Dados oficiais da Outorga SCM Anatel da INTERVIA SOLUCOES DE INFORMATICA LTDA - EPP (CNPJ 10.388.952/0001-88, Ato nº 2.104/2012, Processo SEI 53500.001316/2012, Análise 081/2012-GCRZ), Contratos Públicos e Governança LGPD.",
};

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
  tipoDocumento: string;
  validade?: string | null;
  ordem: number;
  ativo: boolean;
  nomeArquivo?: string | null;
  tamanhoBytes?: number | null;
}

interface ScmAnatelPublicoDTO {
  tituloPrincipal: string;
  subtitulo: string;
  badgeDestaque: string;
  conteudoIntroducao: string;
  razaoSocial: string;
  nomeFantasia: string;
  cnpj: string;
  dataAberturaFormatada: string;
  cnaePrincipal: string;
  dataProtocoloScmFormatada: string | null;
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
}

const FALLBACK_SCM: ScmAnatelPublicoDTO = {
  tituloPrincipal: "Transparência Regulatória: Outorga SCM / Anatel & LGPD",
  subtitulo:
    "Informações oficiais de autorização da INTERVIA SOLUCOES DE INFORMATICA LTDA - EPP junto à Agência Nacional de Telecomunicações (Anatel), direitos do assinante, contratos públicos e governança LGPD.",
  badgeDestaque: "Provedor Autorizado Anatel • SCM & LGPD",
  conteudoIntroducao:
    "A INTERVIA SOLUCOES DE INFORMATICA LTDA - EPP (CNPJ 10.388.952/0001-88) opera regularmente autorizada pela Anatel para a exploração do Serviço de Comunicação Multimídia (SCM).",
  razaoSocial: "INTERVIA SOLUCOES DE INFORMATICA LTDA - EPP",
  nomeFantasia: "Intervia",
  cnpj: "10.388.952/0001-88",
  dataAberturaFormatada: "02/10/2008",
  cnaePrincipal: "6110-8/03 - Serviços de Comunicação Multimídia - SCM",
  dataProtocoloScmFormatada: "16/01/2011",
  numeroAtoAnatel: "Ato nº 2.104, de 16 de abril de 2012",
  numeroFistel: "",
  numeroProcessoSei: "53500.001316/2012",
  deliberacaoAnatel: "Análise nº 081/2012-GCRZ (Publicação 273677) · 640ª Reunião CD (01/03/2012)",
  situacaoRegulatoria: "ATIVA / AUTORIZADA (Prazo Indeterminado)",
  linkConsultaAnatel: "https://www.gov.br/anatel/pt-br",
  linkDocumentoPublicacaoAnatel:
    "https://www.anatel.gov.br/Portal/verificaDocumentos/documento.asp?numeroPublicacao=273677",
  textoTransparenciaCompleta:
    "A Intervia opera em estrita conformidade com as resoluções da Anatel (RGC, SCM e RQUAL), Marco Civil da Internet e Lei Geral de Proteção de Dados (LGPD).",
  normasJson: [],
  enderecoCompleto: "Rua 21, Quadra 32, Lote 14, s/n – Jardim Ouro Fino, Barra do Garças – MT, CEP: 78600-582",
  telefoneContato: "(66) 3402-4100",
  emailContato: "adm@intervia.net.br",
  horarioOuvidoria: "Segunda a Sexta das 08h às 18h | Sábado das 08h às 12h",
  documentos: [],
};

async function carregarDadosScm(): Promise<ScmAnatelPublicoDTO> {
  try {
    const res = await fetch(obterUrlBackendSSR("/institucional/scm-anatel"), {
      next: { revalidate: 300 },
    });
    if (!res.ok) return FALLBACK_SCM;
    const json = await res.json();
    return json?.sucesso && json?.dados ? json.dados : FALLBACK_SCM;
  } catch {
    return FALLBACK_SCM;
  }
}

function formatarTamanhoArquivo(bytes?: number | null): string {
  if (!bytes || bytes <= 0) return "";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function resolverHrefDocumento(caminho: string): {
  href: string;
  downloadHref: string;
  externo: boolean;
  ehPdf: boolean;
  nomeDownload?: string;
} {
  const limpo = (caminho || "").trim();
  const ehPdf = limpo.toLowerCase().endsWith(".pdf");

  if (limpo.startsWith("http://") || limpo.startsWith("https://")) {
    return { href: limpo, downloadHref: limpo, externo: true, ehPdf };
  }
  if (limpo.startsWith("/uploads/")) {
    const base = obterUrlApi().replace(/\/api\/?$/, "");
    const urlCompleta = `${base}${limpo}`;
    const nomeDownload = limpo.split("/").pop() || "documento-intervia.pdf";
    return {
      href: urlCompleta,
      downloadHref: `${urlCompleta}?download=1`,
      externo: true,
      ehPdf,
      nomeDownload,
    };
  }
  return { href: limpo || "#", downloadHref: limpo || "#", externo: false, ehPdf };
}

function obterRotuloCategoria(doc: DocumentoScm, ehPdf: boolean): string {
  if (doc.tipoDocumento === "CONTRATO") return ehPdf ? "Contrato Oficial (PDF)" : "Contrato SCM";
  if (doc.tipoDocumento === "PDF") return "Documento PDF";
  if (doc.tipoDocumento === "LINK_OFICIAL") return "Publicação Oficial Anatel";
  if (doc.tipoDocumento === "POLITICA") return "Política / LGPD";
  return doc.tipoDocumento;
}

export default async function PaginaScmAnatelLgpd() {
  const dados = await carregarDadosScm();
  const paragrafosTransparencia = dados.textoTransparenciaCompleta
    .split(/\n\s*\n/)
    .map((p) => p.trim())
    .filter(Boolean);

  return (
    <div className="min-h-screen bg-white dark:bg-[#070B19] text-[#4A4A49] dark:text-slate-200 flex flex-col">
      <Cabecalho />

      <main className="flex-1">
        {/* 1. HERO INSTITUCIONAL REGULATÓRIO — INTERVIA UI 2026 (LIGHT THEME PRINCIPAL) */}
        <section className="bg-gradient-to-b from-[#F8FAFC] to-white dark:from-[#0E152B] dark:to-[#070B19] border-b border-slate-200/80 dark:border-slate-800">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 py-12 lg:py-16">
            <span className="inline-flex items-center gap-2 rounded-full bg-emerald-100 dark:bg-emerald-500/15 border border-emerald-200 dark:border-emerald-500/30 px-4 py-1.5 text-xs font-bold uppercase tracking-wider text-emerald-800 dark:text-emerald-300">
              ● {dados.badgeDestaque}
            </span>
            <h1 className="mt-4 text-3xl sm:text-5xl font-bold text-[#283583] dark:text-white tracking-[-0.025em] leading-[1.12] max-w-4xl">
              {dados.tituloPrincipal}
            </h1>
            <p className="mt-4 text-base sm:text-lg text-[#4A4A49] dark:text-slate-300 leading-relaxed max-w-3xl">
              {dados.subtitulo}
            </p>
            <div className="mt-7 flex flex-wrap gap-3">
              <a
                href="#documentos-publicos"
                className="inline-flex items-center justify-center rounded-full bg-[#E40521] hover:bg-[#c5041c] px-6 py-3 text-sm sm:text-base font-bold text-white shadow-md transition-colors"
              >
                Documentos &amp; Contratos ↓
              </a>
              {dados.linkDocumentoPublicacaoAnatel && (
                <a
                  href={dados.linkDocumentoPublicacaoAnatel}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center rounded-full border border-[#283583] dark:border-[#88D1F5] bg-white dark:bg-[#0E152B] px-6 py-3 text-sm sm:text-base font-bold text-[#283583] dark:text-[#88D1F5] hover:bg-[#283583] hover:text-white transition-colors"
                >
                  Documento Oficial Anatel (nº 273677) ↗
                </a>
              )}
              {dados.linkConsultaAnatel && (
                <a
                  href={dados.linkConsultaAnatel}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center rounded-full border border-[#BDBCBC] dark:border-slate-700 bg-white dark:bg-[#0E152B] px-5 py-3 text-sm font-semibold text-[#4A4A49] dark:text-slate-200 hover:border-[#283583] transition-colors"
                >
                  Portal da Anatel ↗
                </a>
              )}
            </div>
          </div>
        </section>

        {/* 2. FICHA OFICIAL DE IDENTIFICAÇÃO & OUTORGA SCM */}
        <section className="mx-auto max-w-7xl px-4 sm:px-6 py-14 space-y-12">
          <div className="rounded-3xl border border-[#283583]/25 dark:border-slate-700 bg-white dark:bg-[#0E152B] p-6 sm:p-8 shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-4 pb-5 border-b border-slate-200 dark:border-slate-800">
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-[#0086CD] dark:text-[#88D1F5]">
                  Identificação Empresarial &amp; Registro Regulatório
                </p>
                <h2 className="mt-1 text-2xl sm:text-3xl font-bold text-[#283583] dark:text-white">
                  Dados Oficiais da Outorga SCM — Anatel
                </h2>
              </div>
              <span className="inline-flex rounded-full bg-emerald-100 dark:bg-emerald-500/20 px-3.5 py-1.5 text-xs font-bold text-emerald-800 dark:text-emerald-300">
                {dados.situacaoRegulatoria}
              </span>
            </div>

            <div
              className="mt-5 text-sm sm:text-base text-[#4A4A49] dark:text-slate-300 leading-relaxed [&_a]:text-[#0086CD] [&_a]:underline [&_strong]:font-bold"
              dangerouslySetInnerHTML={{ __html: sanitizarHtmlEditorial(dados.conteudoIntroducao) }}
            />

            <dl className="mt-6 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              <div className="rounded-2xl bg-[#F8FAFC] dark:bg-[#070B19] border border-slate-200/80 dark:border-slate-800 p-4">
                <dt className="text-xs font-bold uppercase tracking-wider text-[#0086CD] dark:text-[#88D1F5]">
                  Razão Social
                </dt>
                <dd className="mt-1 text-sm font-bold text-[#283583] dark:text-white">{dados.razaoSocial}</dd>
              </div>

              <div className="rounded-2xl bg-[#F8FAFC] dark:bg-[#070B19] border border-slate-200/80 dark:border-slate-800 p-4">
                <dt className="text-xs font-bold uppercase tracking-wider text-[#0086CD] dark:text-[#88D1F5]">
                  CNPJ &amp; Abertura
                </dt>
                <dd className="mt-1 text-sm font-bold text-[#283583] dark:text-white font-mono">
                  {dados.cnpj} · Desde {dados.dataAberturaFormatada}
                </dd>
              </div>

              <div className="rounded-2xl bg-[#F8FAFC] dark:bg-[#070B19] border border-slate-200/80 dark:border-slate-800 p-4">
                <dt className="text-xs font-bold uppercase tracking-wider text-[#0086CD] dark:text-[#88D1F5]">
                  CNAE Principal (SCM)
                </dt>
                <dd className="mt-1 text-sm font-bold text-[#283583] dark:text-white">{dados.cnaePrincipal}</dd>
              </div>

              <div className="rounded-2xl bg-[#F8FAFC] dark:bg-[#070B19] border border-slate-200/80 dark:border-slate-800 p-4">
                <dt className="text-xs font-bold uppercase tracking-wider text-[#0086CD] dark:text-[#88D1F5]">
                  Ato de Autorização Anatel
                </dt>
                <dd className="mt-1 text-sm font-bold text-[#283583] dark:text-white">
                  {dados.numeroAtoAnatel || "Em atualização"}
                </dd>
              </div>

              <div className="rounded-2xl bg-[#F8FAFC] dark:bg-[#070B19] border border-slate-200/80 dark:border-slate-800 p-4">
                <dt className="text-xs font-bold uppercase tracking-wider text-[#0086CD] dark:text-[#88D1F5]">
                  Processo SEI / Protocolo SCM
                </dt>
                <dd className="mt-1 text-sm font-bold text-[#283583] dark:text-white font-mono">
                  {dados.numeroProcessoSei || "—"}
                  {dados.dataProtocoloScmFormatada ? ` (Protocolo ${dados.dataProtocoloScmFormatada})` : ""}
                </dd>
              </div>

              <div className="rounded-2xl bg-[#F8FAFC] dark:bg-[#070B19] border border-slate-200/80 dark:border-slate-800 p-4">
                <dt className="text-xs font-bold uppercase tracking-wider text-[#0086CD] dark:text-[#88D1F5]">
                  {dados.numeroFistel ? "Número Fistel Anatel" : "Deliberação Conselho Diretor"}
                </dt>
                <dd className="mt-1 text-xs sm:text-sm font-bold text-[#283583] dark:text-white">
                  {dados.numeroFistel || dados.deliberacaoAnatel}
                </dd>
              </div>
            </dl>

            {dados.numeroFistel && dados.deliberacaoAnatel && (
              <div className="mt-4 rounded-2xl bg-[#F8FAFC] dark:bg-[#070B19] border border-slate-200/80 dark:border-slate-800 p-4 text-xs sm:text-sm">
                <strong className="text-[#283583] dark:text-[#88D1F5]">Deliberação Anatel:</strong>{" "}
                {dados.deliberacaoAnatel}
              </div>
            )}

            <div className="mt-6 rounded-2xl bg-[#283583] text-white p-5 sm:p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div>
                <p className="text-sm sm:text-base font-bold text-white">
                  Garantia de Qualidade e Medição Transparente (RQUAL)
                </p>
                <p className="text-xs sm:text-sm text-[#88D1F5] mt-1">
                  Acompanhe em tempo real sua velocidade de Download, Upload, Ping e Jitter na nossa ferramenta oficial.
                </p>
              </div>
              <Link
                href="/teste-de-velocidade"
                className="inline-flex items-center justify-center rounded-full bg-[#E40521] hover:bg-[#c5041c] px-6 py-3 text-sm font-bold text-white shadow-md transition-colors whitespace-nowrap"
              >
                Abrir Teste de Velocidade →
              </Link>
            </div>
          </div>

          {/* 3. CENTRAL DE DOCUMENTOS & CONTRATOS PÚBLICOS (100% DO BANCO) */}
          <div id="documentos-publicos" className="scroll-mt-24">
            <div className="mb-6">
              <p className="text-xs font-bold uppercase tracking-wider text-[#0086CD] dark:text-[#88D1F5]">
                Central de Downloads &amp; Documentação Oficial
              </p>
              <h2 className="mt-1 text-2xl sm:text-3xl font-bold text-[#283583] dark:text-white">
                Documentos, Contratos SCM e Políticas Públicas
              </h2>
            </div>

            {dados.documentos.length === 0 ? (
              <div className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-[#F8FAFC] dark:bg-[#0E152B] p-8 text-center text-sm text-slate-500 dark:text-slate-400">
                Nenhum documento público disponível no momento.
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                {dados.documentos.map((doc) => {
                  const link = resolverHrefDocumento(doc.arquivoPath);
                  const ehPdf = link.ehPdf || doc.tipoDocumento === "PDF";
                  const tamanhoFmt = formatarTamanhoArquivo(doc.tamanhoBytes);
                  return (
                    <article
                      key={doc.id}
                      className="h-full rounded-3xl border border-[#BDBCBC]/70 dark:border-slate-800 bg-white dark:bg-[#0E152B] p-6 shadow-sm hover:shadow-md transition-shadow flex flex-col justify-between"
                    >
                      <div>
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="inline-flex rounded-full bg-[#283583]/10 dark:bg-[#88D1F5]/15 px-3 py-1 text-[11px] font-bold uppercase text-[#283583] dark:text-[#88D1F5]">
                            {obterRotuloCategoria(doc, ehPdf)}
                          </span>
                          {tamanhoFmt && (
                            <span className="text-[11px] font-mono text-slate-500 dark:text-slate-400">
                              PDF · {tamanhoFmt}
                            </span>
                          )}
                        </div>
                        <h3 className="mt-3 text-lg font-bold text-[#283583] dark:text-white">{doc.titulo}</h3>
                        {doc.descricao && (
                          <p className="mt-2 text-sm text-[#4A4A49] dark:text-slate-300 leading-relaxed">
                            {doc.descricao}
                          </p>
                        )}
                        {doc.validade && (
                          <div className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-emerald-50 dark:bg-emerald-500/10 border border-emerald-200/80 dark:border-emerald-500/25 px-3 py-1 text-[11px] font-semibold text-emerald-800 dark:text-emerald-300">
                            <span aria-hidden="true">●</span>
                            <span>{doc.validade}</span>
                          </div>
                        )}
                      </div>
                      <div className="mt-5 pt-4 border-t border-slate-100 dark:border-slate-800 flex flex-wrap items-center gap-2.5">
                        {ehPdf ? (
                          <>
                            <a
                              href={link.href}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center justify-center gap-1.5 rounded-full bg-[#283583] hover:bg-[#1e2866] dark:bg-[#0086CD] dark:hover:bg-[#0073b0] px-4 py-2 text-xs sm:text-sm font-bold text-white transition-colors"
                            >
                              Visualizar PDF ↗
                            </a>
                            <a
                              href={link.downloadHref}
                              download={link.nomeDownload || true}
                              rel="noopener noreferrer"
                              className="inline-flex items-center justify-center gap-1.5 rounded-full border border-[#283583]/30 dark:border-[#88D1F5]/40 bg-white dark:bg-transparent hover:bg-slate-50 dark:hover:bg-white/5 px-4 py-2 text-xs sm:text-sm font-bold text-[#283583] dark:text-[#88D1F5] transition-colors"
                            >
                              Baixar PDF ↓
                            </a>
                          </>
                        ) : link.externo ? (
                          <a
                            href={link.href}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-2 text-sm font-bold text-[#0086CD] dark:text-[#88D1F5] hover:underline"
                          >
                            Visualizar Documento Oficial ↗
                          </a>
                        ) : (
                          <Link
                            href={link.href}
                            className="inline-flex items-center gap-2 text-sm font-bold text-[#0086CD] dark:text-[#88D1F5] hover:underline"
                          >
                            Consultar Documento →
                          </Link>
                        )}
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </div>

          {/* 4. MARCO REGULATÓRIO & NORMAS ANATEL */}
          {dados.normasJson.length > 0 && (
            <div>
              <h2 className="text-2xl sm:text-3xl font-bold text-[#283583] dark:text-white">
                Regulamentação Aplicável &amp; Direitos do Assinante
              </h2>
              <div className="mt-6 grid grid-cols-1 md:grid-cols-2 gap-5">
                {dados.normasJson.map((norma) => (
                  <article
                    key={norma.codigo}
                    className="h-full rounded-3xl border border-[#BDBCBC]/70 dark:border-slate-800 bg-white dark:bg-[#0E152B] p-6 shadow-sm"
                  >
                    <span className="inline-block rounded-full bg-[#283583]/10 dark:bg-[#88D1F5]/15 px-3 py-1 text-xs font-bold text-[#283583] dark:text-[#88D1F5]">
                      {norma.codigo}
                    </span>
                    <h3 className="mt-3 text-lg font-bold text-[#283583] dark:text-white">{norma.titulo}</h3>
                    <p className="mt-2 text-sm leading-relaxed text-[#4A4A49] dark:text-slate-300">
                      {norma.descricao}
                    </p>
                  </article>
                ))}
              </div>
            </div>
          )}

          {/* 5. TRANSPARÊNCIA COMPLETA + OUVIDORIA / DPO */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
            <article className="lg:col-span-7 rounded-3xl border border-[#BDBCBC]/70 dark:border-slate-800 bg-white dark:bg-[#0E152B] p-7 shadow-sm">
              <h2 className="text-2xl font-bold text-[#283583] dark:text-white">
                Compromisso com a Transparência e Privacidade
              </h2>
              <div
                className="mt-4 space-y-3.5 text-sm sm:text-base text-[#4A4A49] dark:text-slate-300 leading-relaxed [&_h2]:text-lg [&_h2]:font-bold [&_h2]:text-[#283583] dark:[&_h2]:text-white [&_ul]:list-disc [&_ul]:pl-5 [&_ol]:list-decimal [&_ol]:pl-5 [&_a]:text-[#0086CD] [&_a]:underline [&_strong]:font-bold"
                dangerouslySetInnerHTML={{ __html: sanitizarHtmlEditorial(dados.textoTransparenciaCompleta) }}
              />
            </article>

            <aside className="lg:col-span-5 rounded-3xl bg-[#283583] text-white p-7 shadow-lg flex flex-col justify-between">
              <div>
                <span className="inline-flex rounded-full bg-white/15 px-3.5 py-1 text-xs font-bold uppercase text-[#88D1F5]">
                  Ouvidoria, Suporte &amp; DPO (LGPD)
                </span>
                <h3 className="mt-3 text-2xl font-bold text-white">Canais Oficiais da Intervia</h3>
                <div className="mt-5 space-y-3 text-sm text-white/90">
                  <p>
                    <strong className="text-[#88D1F5] block text-xs uppercase">Endereço Sede</strong>
                    {dados.enderecoCompleto}
                  </p>
                  <p>
                    <strong className="text-[#88D1F5] block text-xs uppercase">Telefone Oficial</strong>
                    {dados.telefoneContato}
                  </p>
                  <p>
                    <strong className="text-[#88D1F5] block text-xs uppercase">E-mail / Encarregado LGPD (DPO)</strong>
                    {dados.emailContato}
                  </p>
                  <p>
                    <strong className="text-[#88D1F5] block text-xs uppercase">Horário de Atendimento</strong>
                    {dados.horarioOuvidoria}
                  </p>
                </div>
              </div>

              <div className="mt-6 flex flex-wrap gap-3">
                <Link
                  href="/direitos-do-titular"
                  className="rounded-full bg-[#E40521] hover:bg-[#c5041c] px-5 py-2.5 text-xs sm:text-sm font-bold text-white transition-colors"
                >
                  Portal Direitos LGPD →
                </Link>
                <Link
                  href="/sac-duvidas-reclamacoes"
                  className="rounded-full border border-white/40 bg-white/10 hover:bg-white/20 px-5 py-2.5 text-xs sm:text-sm font-bold text-white transition-colors"
                >
                  Ouvidoria Auditada
                </Link>
              </div>
            </aside>
          </div>
        </section>
      </main>

      <Rodape />
    </div>
  );
}
