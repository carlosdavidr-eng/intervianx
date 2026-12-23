import crypto from "crypto";
import fs from "fs";
import path from "path";
import { z } from "zod";
import { bancoDeDados } from "../../infraestrutura/banco-de-dados/conexao";

const normaSchema = z.object({
  codigo: z.string().trim().min(2).max(120),
  titulo: z.string().trim().min(3).max(200),
  descricao: z.string().trim().min(5).max(800),
});

export const esquemaScmAnatel = z.object({
  tituloPrincipal: z.string().trim().min(5).max(255),
  subtitulo: z.string().trim().min(10).max(2000),
  badgeDestaque: z.string().trim().min(2).max(150),
  conteudoIntroducao: z.string().trim().min(10).max(20000),
  razaoSocial: z.string().trim().min(5).max(200),
  nomeFantasia: z.string().trim().min(2).max(120),
  cnpj: z.string().trim().min(14).max(25),
  dataAberturaCnpj: z.string().regex(/^\d{4}-\d{2}-\d{2}/, "Data de abertura inválida."),
  cnaePrincipal: z.string().trim().min(5).max(255),
  dataProtocoloScm: z.string().nullable().optional().or(z.literal("")),
  numeroAtoAnatel: z.string().trim().max(200).nullable().optional().or(z.literal("")),
  numeroFistel: z.string().trim().max(120).nullable().optional().or(z.literal("")),
  numeroProcessoSei: z.string().trim().max(120).nullable().optional().or(z.literal("")),
  deliberacaoAnatel: z.string().trim().max(300).nullable().optional().or(z.literal("")),
  situacaoRegulatoria: z.string().trim().min(2).max(120),
  linkConsultaAnatel: z.string().trim().max(500).nullable().optional().or(z.literal("")),
  linkDocumentoPublicacaoAnatel: z.string().trim().max(500).nullable().optional().or(z.literal("")),
  textoTransparenciaCompleta: z.string().trim().min(20).max(60000),
  normasJson: z.array(normaSchema).max(20).default([]),
  enderecoCompleto: z.string().trim().min(10).max(300),
  telefoneContato: z.string().trim().min(8).max(50),
  emailContato: z.string().trim().email("E-mail inválido.").max(150),
  horarioOuvidoria: z.string().trim().min(5).max(220),
  ativo: z.boolean().optional().default(true),
});

export const esquemaDocumentoScm = z.object({
  titulo: z.string().trim().min(3, "Título do documento obrigatório.").max(200),
  descricao: z.string().trim().max(1000).nullable().optional().or(z.literal("")),
  arquivoPath: z.string().trim().min(2, "Arquivo ou URL obrigatória.").max(500),
  tipoDocumento: z.enum(["PDF", "CONTRATO", "POLITICA", "LINK_OFICIAL"]).default("PDF"),
  validade: z.string().trim().max(120).nullable().optional().or(z.literal("")),
  ordem: z.coerce.number().int().min(0).max(999).default(0),
  ativo: z.boolean().optional().default(true),
});

export class ErroNegocioScmAnatel extends Error {
  public readonly statusCode: number;
  constructor(mensagem: string, statusCode = 400) {
    super(mensagem);
    this.name = "ErroNegocioScmAnatel";
    this.statusCode = statusCode;
  }
}

export class ScmAnatelService {
  public readonly dirUploadsDocs = path.resolve(__dirname, "..", "..", "..", "uploads", "scm-anatel");
  private readonly dirUploadsRaiz = path.resolve(__dirname, "..", "..", "..", "uploads");

  private sanitizarTexto(v: string): string {
    return v.replace(/<[^>]*>?/gm, "").trim();
  }

  private sanitizarHtmlEditorial(v: string): string {
    return v
      .replace(/<\s*(script|style|iframe|object|embed|form|input|button|meta|link)[^>]*>[\s\S]*?<\s*\/\s*\1\s*>/gi, "")
      .replace(/<\s*(script|style|iframe|object|embed|form|input|button|meta|link)[^>]*\/?>/gi, "")
      .replace(/\s+on[a-z]+\s*=\s*("[^"]*"|'[^']*'|[^\s>]+)/gi, "")
      .replace(/(href|src)\s*=\s*("|\')\s*(javascript|vbscript|data:text\/html)[^"']*("|\')/gi, '$1="#"')
      .trim();
  }

  private sanitizarUrl(v?: string | null, exigirHttpsExterno = false): string | null {
    if (!v) return null;
    const limpa = v.trim();
    if (!limpa) return null;
    if (/[<>'"`]/.test(limpa) || /^javascript:/i.test(limpa) || /^data:/i.test(limpa)) {
      throw new ErroNegocioScmAnatel("URL contém caracteres não permitidos.", 400);
    }
    if (exigirHttpsExterno) {
      if (!limpa.startsWith("https://") && !limpa.startsWith("/")) {
        throw new ErroNegocioScmAnatel("Informe uma URL externa HTTPS (https://) ou um arquivo enviado.", 400);
      }
    } else if (!limpa.startsWith("https://") && !limpa.startsWith("http://") && !limpa.startsWith("/")) {
      throw new ErroNegocioScmAnatel("Informe uma URL válida iniciando com https:// ou /.", 400);
    }
    return limpa;
  }

  private removerArquivoFisicoSeOrfao = async (arquivoPath: string, ignorarDocId?: number): Promise<void> => {
    if (!arquivoPath.startsWith("/uploads/scm-anatel/")) return;
    const outrosRefs = await bancoDeDados.scmAnatelDocumento.count({
      where: {
        arquivoPath,
        ...(ignorarDocId ? { id: { not: ignorarDocId } } : {}),
      },
    });
    if (outrosRefs > 0) return;

    const alvo = path.resolve(this.dirUploadsDocs, path.basename(arquivoPath));
    if (alvo.startsWith(this.dirUploadsDocs + path.sep) && fs.existsSync(alvo)) {
      try {
        fs.unlinkSync(alvo);
      } catch {
        // Ignora erro de I/O na limpeza de arquivo antigo
      }
    }
  };

  private enriquecerDocumento(doc: any) {
    let nomeArquivo: string | null = null;
    let tamanhoBytes: number | null = null;

    if (typeof doc.arquivoPath === "string" && doc.arquivoPath.startsWith("/uploads/")) {
      nomeArquivo = path.basename(doc.arquivoPath);
      const relativo = doc.arquivoPath.replace(/^\/uploads\//, "");
      const caminhoFisico = path.resolve(this.dirUploadsRaiz, relativo);
      if (caminhoFisico.startsWith(this.dirUploadsRaiz + path.sep) && fs.existsSync(caminhoFisico)) {
        try {
          tamanhoBytes = fs.statSync(caminhoFisico).size;
        } catch {
          tamanhoBytes = null;
        }
      }
    }

    return {
      ...doc,
      nomeArquivo,
      tamanhoBytes,
    };
  }

  private formatarDataBr(data?: Date | null): string | null {
    if (!data) return null;
    const d = new Date(data);
    return `${String(d.getUTCDate()).padStart(2, "0")}/${String(d.getUTCMonth() + 1).padStart(2, "0")}/${d.getUTCFullYear()}`;
  }

  private formatarDataIso(data?: Date | null): string {
    if (!data) return "";
    return new Date(data).toISOString().slice(0, 10);
  }

  private mapearDTO(reg: any, apenasDocsAtivos = false) {
    const docs = Array.isArray(reg.documentos)
      ? reg.documentos
          .filter((d: any) => (apenasDocsAtivos ? d.ativo : true))
          .sort((a: any, b: any) => a.ordem - b.ordem || a.id - b.id)
          .map((d: any) => this.enriquecerDocumento(d))
      : [];

    return {
      id: reg.id,
      tituloPrincipal: reg.tituloPrincipal,
      subtitulo: reg.subtitulo,
      badgeDestaque: reg.badgeDestaque,
      conteudoIntroducao: reg.conteudoIntroducao,
      razaoSocial: reg.razaoSocial,
      nomeFantasia: reg.nomeFantasia,
      cnpj: reg.cnpj,
      dataAberturaCnpj: this.formatarDataIso(reg.dataAberturaCnpj),
      dataAberturaFormatada: this.formatarDataBr(reg.dataAberturaCnpj),
      cnaePrincipal: reg.cnaePrincipal,
      dataProtocoloScm: this.formatarDataIso(reg.dataProtocoloScm),
      dataProtocoloScmFormatada: this.formatarDataBr(reg.dataProtocoloScm),
      numeroAtoAnatel: reg.numeroAtoAnatel || "",
      numeroFistel: reg.numeroFistel || "",
      numeroProcessoSei: reg.numeroProcessoSei || "",
      deliberacaoAnatel: reg.deliberacaoAnatel || "",
      situacaoRegulatoria: reg.situacaoRegulatoria,
      linkConsultaAnatel: reg.linkConsultaAnatel || "",
      linkDocumentoPublicacaoAnatel: reg.linkDocumentoPublicacaoAnatel || "",
      textoTransparenciaCompleta: reg.textoTransparenciaCompleta,
      normasJson: Array.isArray(reg.normasJson) ? reg.normasJson : [],
      enderecoCompleto: reg.enderecoCompleto,
      telefoneContato: reg.telefoneContato,
      emailContato: reg.emailContato,
      horarioOuvidoria: reg.horarioOuvidoria,
      documentos: docs,
      ativo: Boolean(reg.ativo),
      createdAt: reg.createdAt,
      updatedAt: reg.updatedAt,
    };
  }

  public async obterPublico() {
    const reg = await bancoDeDados.institucionalScmAnatel.findFirst({
      where: { ativo: true },
      include: { documentos: { orderBy: [{ ordem: "asc" }, { id: "asc" }] } },
      orderBy: { id: "asc" },
    });
    if (!reg) {
      throw new ErroNegocioScmAnatel("Página SCM / Anatel não encontrada.", 404);
    }
    return this.mapearDTO(reg, true);
  }

  public async obterAdmin() {
    const reg = await bancoDeDados.institucionalScmAnatel.findFirst({
      include: { documentos: { orderBy: [{ ordem: "asc" }, { id: "asc" }] } },
      orderBy: { id: "asc" },
    });
    return reg ? this.mapearDTO(reg, false) : null;
  }

  public async salvar(payload: unknown) {
    const parsed = esquemaScmAnatel.safeParse(payload);
    if (!parsed.success) {
      throw new ErroNegocioScmAnatel(parsed.error.issues[0]?.message || "Dados inválidos para SCM/Anatel.", 400);
    }

    const d = parsed.data;
    const dataLimpa = {
      tituloPrincipal: this.sanitizarTexto(d.tituloPrincipal),
      subtitulo: this.sanitizarTexto(d.subtitulo),
      badgeDestaque: this.sanitizarTexto(d.badgeDestaque),
      conteudoIntroducao: this.sanitizarHtmlEditorial(d.conteudoIntroducao),
      razaoSocial: this.sanitizarTexto(d.razaoSocial),
      nomeFantasia: this.sanitizarTexto(d.nomeFantasia),
      cnpj: this.sanitizarTexto(d.cnpj),
      dataAberturaCnpj: new Date(`${d.dataAberturaCnpj.slice(0, 10)}T00:00:00.000Z`),
      cnaePrincipal: this.sanitizarTexto(d.cnaePrincipal),
      dataProtocoloScm:
        d.dataProtocoloScm && /^\d{4}-\d{2}-\d{2}/.test(d.dataProtocoloScm)
          ? new Date(`${d.dataProtocoloScm.slice(0, 10)}T00:00:00.000Z`)
          : null,
      numeroAtoAnatel: d.numeroAtoAnatel ? this.sanitizarTexto(d.numeroAtoAnatel) : null,
      numeroFistel: d.numeroFistel ? this.sanitizarTexto(d.numeroFistel) : null,
      numeroProcessoSei: d.numeroProcessoSei ? this.sanitizarTexto(d.numeroProcessoSei) : null,
      deliberacaoAnatel: d.deliberacaoAnatel ? this.sanitizarTexto(d.deliberacaoAnatel) : null,
      situacaoRegulatoria: this.sanitizarTexto(d.situacaoRegulatoria),
      linkConsultaAnatel: this.sanitizarUrl(d.linkConsultaAnatel),
      linkDocumentoPublicacaoAnatel: this.sanitizarUrl(d.linkDocumentoPublicacaoAnatel),
      textoTransparenciaCompleta: this.sanitizarHtmlEditorial(d.textoTransparenciaCompleta),
      normasJson: d.normasJson.map((n) => ({
        codigo: this.sanitizarTexto(n.codigo),
        titulo: this.sanitizarTexto(n.titulo),
        descricao: this.sanitizarTexto(n.descricao),
      })),
      enderecoCompleto: this.sanitizarTexto(d.enderecoCompleto),
      telefoneContato: this.sanitizarTexto(d.telefoneContato),
      emailContato: d.emailContato.trim(),
      horarioOuvidoria: this.sanitizarTexto(d.horarioOuvidoria),
      ativo: d.ativo,
    };

    const existente = await bancoDeDados.institucionalScmAnatel.findFirst({ orderBy: { id: "asc" } });
    const salvo = existente
      ? await bancoDeDados.institucionalScmAnatel.update({
          where: { id: existente.id },
          data: dataLimpa,
          include: { documentos: true },
        })
      : await bancoDeDados.institucionalScmAnatel.create({
          data: dataLimpa,
          include: { documentos: true },
        });

    return this.mapearDTO(salvo, false);
  }

  public async alternarStatus() {
    const existente = await bancoDeDados.institucionalScmAnatel.findFirst({ orderBy: { id: "asc" } });
    if (!existente) throw new ErroNegocioScmAnatel("Registro SCM/Anatel não encontrado.", 404);
    const atualizado = await bancoDeDados.institucionalScmAnatel.update({
      where: { id: existente.id },
      data: { ativo: !existente.ativo },
      include: { documentos: true },
    });
    return this.mapearDTO(atualizado, false);
  }

  /**
   * Garante de forma idempotente que o Contrato Registrado oficial exista no banco
   * quando o arquivo físico estiver presente em uploads/scm-anatel/, e preenche
   * a informação de validade padrão nos documentos que ainda estiverem sem validade.
   */
  public async garantirContratoRegistradoSeed(): Promise<void> {
    const scm = await bancoDeDados.institucionalScmAnatel.findFirst({ orderBy: { id: "asc" } });
    if (!scm) return;

    const nomeArquivo = "contrato-prestacao-servico-intervia-registrado.pdf";
    const caminhoFisico = path.resolve(this.dirUploadsDocs, nomeArquivo);
    const caminhoPublico = `/uploads/scm-anatel/${nomeArquivo}`;
    const tituloOficial = "Contrato de Prestação de Serviço Intervia (Registrado)";

    if (fs.existsSync(caminhoFisico)) {
      const existente = await bancoDeDados.scmAnatelDocumento.findFirst({
        where: {
          scmId: scm.id,
          OR: [{ arquivoPath: caminhoPublico }, { titulo: tituloOficial }],
        },
      });
      if (!existente) {
        await bancoDeDados.scmAnatelDocumento.create({
          data: {
            scmId: scm.id,
            titulo: tituloOficial,
            descricao:
              "Contrato oficial registrado de prestação de Serviço de Comunicação Multimídia (SCM) da Intervia, com cláusulas de adesão, direitos e deveres do assinante.",
            arquivoPath: caminhoPublico,
            tipoDocumento: "CONTRATO",
            validade: "Vigente · Prazo indeterminado (Registrado em Cartório)",
            ordem: 1,
            ativo: true,
          },
        });
        console.log(`[SCM-ANATEL] Documento "${tituloOficial}" sincronizado automaticamente no banco.`);
      }
    }

    // Preenche/atualiza validade informativa com data real apenas nos documentos sem validade ou com texto genérico antigo sem data
    const TEXTOS_GENERICOS_SEM_DATA = new Set([
      "Vigente · Prazo indeterminado",
      "Vigente · Prazo indeterminado (Registrado em Cartório)",
      "Vigente · Prazo indeterminado (Outorga SCM)",
      "Vigente · Atualização contínua",
      "Vigente · Revisão anual (LGPD)",
      "Vigente · Revisão anual",
    ]);

    const todosDocs = await bancoDeDados.scmAnatelDocumento.findMany({
      where: { scmId: scm.id },
    });

    for (const doc of todosDocs) {
      const atual = (doc.validade || "").trim();
      if (atual && !TEXTOS_GENERICOS_SEM_DATA.has(atual)) continue;

      let validadePadrao = "Vigente desde 16/12/2026 · Prazo indeterminado";
      const caminho = (doc.arquivoPath || "").toLowerCase();
      if (caminho.includes("contrato-prestacao-servico-intervia-registrado.pdf")) {
        validadePadrao = "Vigente desde 17/11/2026 · Prazo indeterminado (Registrado)";
      } else if (doc.tipoDocumento === "LINK_OFICIAL" || caminho.includes("anatel.gov.br")) {
        validadePadrao = "Vigente desde 16/04/2012 · Prazo indeterminado (Ato nº 2.104)";
      } else if (caminho.includes("termos-de-uso")) {
        validadePadrao = "Vigente desde 16/12/2026 · Atualização contínua";
      } else if (caminho.includes("politica-de-privacidade")) {
        validadePadrao = "Vigente desde 16/12/2026 · Revisão anual (LGPD)";
      } else if (caminho.includes("seguranca-da-informacao")) {
        validadePadrao = "Vigente desde 16/12/2026 · Revisão anual";
      }

      await bancoDeDados.scmAnatelDocumento.update({
        where: { id: doc.id },
        data: { validade: validadePadrao },
      });
    }
  }

  // ---- CRUD DE DOCUMENTOS / PDFs PÚBLICOS ----

  public gerarNomeArquivoPdfSeguro(nomeOriginal?: string): string {
    const baseLimpa = (nomeOriginal || "documento-scm")
      .replace(/\.pdf$/i, "")
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 60);
    const prefixo = baseLimpa || "documento-scm";
    const sufixo = crypto.randomUUID().slice(0, 8);
    return `${prefixo}-${sufixo}.pdf`;
  }

  public validarMagicBytesPdfArquivo(caminhoArquivo: string): boolean {
    try {
      const fd = fs.openSync(caminhoArquivo, "r");
      const buf = Buffer.alloc(5);
      const lidos = fs.readSync(fd, buf, 0, 5, 0);
      fs.closeSync(fd);
      return lidos === 5 && buf.toString("ascii") === "%PDF-";
    } catch {
      return false;
    }
  }

  public async criarDocumento(payload: unknown) {
    const scm = await bancoDeDados.institucionalScmAnatel.findFirst({ orderBy: { id: "asc" } });
    if (!scm) throw new ErroNegocioScmAnatel("Salve os dados principais de SCM/Anatel primeiro.", 404);

    const parsed = esquemaDocumentoScm.safeParse(payload);
    if (!parsed.success) {
      throw new ErroNegocioScmAnatel(parsed.error.issues[0]?.message || "Dados do documento inválidos.", 400);
    }

    const d = parsed.data;
    const urlSegura = this.sanitizarUrl(d.arquivoPath, true);
    if (!urlSegura) throw new ErroNegocioScmAnatel("Caminho ou URL do documento inválido.", 400);

    const criado = await bancoDeDados.scmAnatelDocumento.create({
      data: {
        scmId: scm.id,
        titulo: this.sanitizarTexto(d.titulo),
        descricao: d.descricao ? this.sanitizarTexto(d.descricao) : null,
        arquivoPath: urlSegura,
        tipoDocumento: d.tipoDocumento,
        validade: d.validade ? this.sanitizarTexto(d.validade) : null,
        ordem: d.ordem,
        ativo: d.ativo,
      },
    });
    return this.enriquecerDocumento(criado);
  }

  public async atualizarDocumento(docId: number, payload: unknown) {
    const existente = await bancoDeDados.scmAnatelDocumento.findUnique({ where: { id: docId } });
    if (!existente) throw new ErroNegocioScmAnatel("Documento não encontrado.", 404);

    const parsed = esquemaDocumentoScm.safeParse(payload);
    if (!parsed.success) {
      throw new ErroNegocioScmAnatel(parsed.error.issues[0]?.message || "Dados do documento inválidos.", 400);
    }

    const d = parsed.data;
    const urlSegura = this.sanitizarUrl(d.arquivoPath, true);
    if (!urlSegura) throw new ErroNegocioScmAnatel("Caminho ou URL do documento inválido.", 400);

    const caminhoAnterior = existente.arquivoPath;
    const atualizado = await bancoDeDados.scmAnatelDocumento.update({
      where: { id: docId },
      data: {
        titulo: this.sanitizarTexto(d.titulo),
        descricao: d.descricao ? this.sanitizarTexto(d.descricao) : null,
        arquivoPath: urlSegura,
        tipoDocumento: d.tipoDocumento,
        validade: d.validade ? this.sanitizarTexto(d.validade) : null,
        ordem: d.ordem,
        ativo: d.ativo,
      },
    });

    if (caminhoAnterior && caminhoAnterior !== urlSegura) {
      await this.removerArquivoFisicoSeOrfao(caminhoAnterior, docId);
    }

    return this.enriquecerDocumento(atualizado);
  }

  public async alternarStatusDocumento(docId: number) {
    const doc = await bancoDeDados.scmAnatelDocumento.findUnique({ where: { id: docId } });
    if (!doc) throw new ErroNegocioScmAnatel("Documento não encontrado.", 404);
    const atualizado = await bancoDeDados.scmAnatelDocumento.update({
      where: { id: docId },
      data: { ativo: !doc.ativo },
    });
    return this.enriquecerDocumento(atualizado);
  }

  public async excluirDocumento(docId: number) {
    const doc = await bancoDeDados.scmAnatelDocumento.findUnique({ where: { id: docId } });
    if (!doc) throw new ErroNegocioScmAnatel("Documento não encontrado.", 404);
    await bancoDeDados.scmAnatelDocumento.delete({ where: { id: docId } });
    await this.removerArquivoFisicoSeOrfao(doc.arquivoPath);
  }

  /**
   * Upload seguro de PDF (fallback Base64) validado rigorosamente por Magic Bytes (%PDF-)
   */
  public async uploadPdfBase64(payload: { arquivoBase64?: string; nomeOriginal?: string }) {
    const raw = payload?.arquivoBase64 || "";
    const match = raw.match(/^data:application\/pdf;base64,(.+)$/i);
    const base64Puro = match ? match[1] : raw;
    const buffer = Buffer.from(base64Puro, "base64");

    if (buffer.length < 16 || buffer.length > 50 * 1024 * 1024) {
      throw new ErroNegocioScmAnatel("O arquivo PDF deve ter entre 16 bytes e 50 MB.", 400);
    }

    // Validação real de Magic Bytes: %PDF- (25 50 44 46 2D)
    const assinatura = buffer.subarray(0, 5).toString("ascii");
    if (assinatura !== "%PDF-") {
      throw new ErroNegocioScmAnatel("Arquivo rejeitado: apenas documentos PDF reais (%PDF-) são permitidos.", 400);
    }

    fs.mkdirSync(this.dirUploadsDocs, { recursive: true });
    const nomeSeguro = this.gerarNomeArquivoPdfSeguro(payload?.nomeOriginal);
    fs.writeFileSync(path.join(this.dirUploadsDocs, nomeSeguro), buffer);

    return {
      caminho: `/uploads/scm-anatel/${nomeSeguro}`,
      nomeArquivo: nomeSeguro,
      mimeType: "application/pdf",
      tamanhoBytes: buffer.length,
    };
  }
}

export const scmAnatelService = new ScmAnatelService();
