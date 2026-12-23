import crypto from "crypto";
import fs from "fs";
import path from "path";
import { z } from "zod";
import { bancoDeDados } from "../../infraestrutura/banco-de-dados/conexao";

const WHATSAPP_OFICIAL = "5566984130316";

const valorItemSchema = z.object({
  titulo: z.string().trim().min(2).max(150),
  descricao: z.string().trim().min(4).max(500),
});

const metricaItemSchema = z.object({
  valor: z.string().trim().min(1).max(60),
  titulo: z.string().trim().min(2).max(120),
  detalhe: z.string().trim().min(2).max(300),
});

const diferencialItemSchema = z.object({
  titulo: z.string().trim().min(2).max(160),
  descricao: z.string().trim().min(4).max(500),
});

export const esquemaQuemSomos = z.object({
  tituloPrincipal: z.string().trim().min(5, "Título principal obrigatório.").max(255),
  subtitulo: z.string().trim().min(10, "Subtítulo obrigatório.").max(2000),
  bannerPath: z.string().trim().min(3).max(500),
  bannerAlt: z.string().trim().min(3).max(255),
  historiaCompleta: z.string().trim().min(30, "História completa obrigatória.").max(50000),
  missao: z.string().trim().min(10).max(8000),
  visao: z.string().trim().min(10).max(8000),
  valoresJson: z.array(valorItemSchema).min(1).max(12),
  razaoSocial: z.string().trim().min(5).max(200),
  nomeFantasia: z.string().trim().min(2).max(120),
  cnpj: z.string().trim().min(14).max(25),
  situacaoCadastral: z.string().trim().min(2).max(40).default("ATIVA"),
  dataAberturaCnpj: z.string().regex(/^\d{4}-\d{2}-\d{2}/, "Data de abertura inválida (use YYYY-MM-DD)."),
  cnaePrincipal: z.string().trim().min(5).max(255),
  cnaesSecundarios: z.string().trim().max(2000).nullable().optional(),
  registroAnatel: z.string().trim().min(3).max(255),
  descricaoRegulatoria: z.string().trim().min(10).max(12000),
  enderecoCompleto: z.string().trim().min(10).max(300),
  telefoneContato: z.string().trim().min(8).max(50),
  whatsappContato: z.string().trim().min(8).max(50).default("(66) 9 8413-0316"),
  emailContato: z.string().trim().email("E-mail institucional inválido.").max(150),
  areaCobertura: z.string().trim().min(5).max(2000),
  horarioAtendimento: z.string().trim().min(5).max(200),
  metricasProvaSocialJson: z.array(metricaItemSchema).min(1).max(10),
  diferenciaisJson: z.array(diferencialItemSchema).min(1).max(12),
  ctaTitulo: z.string().trim().min(5).max(255),
  ctaTexto: z.string().trim().min(10).max(8000),
  ctaWhatsappMsg: z.string().trim().min(5).max(400),
  ativo: z.boolean().optional().default(true),
});

export class ErroNegocioQuemSomos extends Error {
  public readonly statusCode: number;
  constructor(mensagem: string, statusCode = 400) {
    super(mensagem);
    this.name = "ErroNegocioQuemSomos";
    this.statusCode = statusCode;
  }
}

export class QuemSomosService {
  private readonly dirUploadsInstitucional = path.resolve(process.cwd(), "uploads", "institucional");

  public sanitizarTexto(texto: string): string {
    return texto.replace(/<[^>]*>?/gm, "").trim();
  }

  public sanitizarHtmlEditorial(texto: string): string {
    return texto
      .replace(/<\s*(script|style|iframe|object|embed|form|input|button|meta|link)[^>]*>[\s\S]*?<\s*\/\s*\1\s*>/gi, "")
      .replace(/<\s*(script|style|iframe|object|embed|form|input|button|meta|link)[^>]*\/?>/gi, "")
      .replace(/\s+on[a-z]+\s*=\s*("[^"]*"|'[^']*'|[^\s>]+)/gi, "")
      .replace(/(href|src)\s*=\s*("|\')\s*(javascript|vbscript|data:text\/html)[^"']*("|\')/gi, '$1="#"')
      .trim();
  }

  private formatarDataBr(data: Date): string {
    const d = new Date(data);
    const dia = String(d.getUTCDate()).padStart(2, "0");
    const mes = String(d.getUTCMonth() + 1).padStart(2, "0");
    const ano = d.getUTCFullYear();
    return `${dia}/${mes}/${ano}`;
  }

  private formatarDataPorExtenso(data: Date): string {
    const meses = [
      "janeiro", "fevereiro", "março", "abril", "maio", "junho",
      "julho", "agosto", "setembro", "outubro", "novembro", "dezembro",
    ];
    const d = new Date(data);
    const dia = String(d.getUTCDate()).padStart(2, "0");
    const mes = meses[d.getUTCMonth()] || "outubro";
    const ano = d.getUTCFullYear();
    return `${dia} de ${mes} de ${ano}`;
  }

  private formatarDataIsoInput(data: Date): string {
    return new Date(data).toISOString().slice(0, 10);
  }

  private mapearDTO(reg: any) {
    const dataAbertura = new Date(reg.dataAberturaCnpj);
    const whatsappUrl = `https://wa.me/${WHATSAPP_OFICIAL}?text=${encodeURIComponent(reg.ctaWhatsappMsg)}`;

    return {
      id: reg.id,
      tituloPrincipal: reg.tituloPrincipal,
      subtitulo: reg.subtitulo,
      bannerPath: reg.bannerPath,
      bannerAlt: reg.bannerAlt,
      historiaCompleta: reg.historiaCompleta,
      missao: reg.missao,
      visao: reg.visao,
      valoresJson: Array.isArray(reg.valoresJson) ? reg.valoresJson : [],
      razaoSocial: reg.razaoSocial,
      nomeFantasia: reg.nomeFantasia,
      cnpj: reg.cnpj,
      situacaoCadastral: reg.situacaoCadastral,
      dataAberturaCnpj: this.formatarDataIsoInput(dataAbertura),
      dataAberturaFormatada: this.formatarDataBr(dataAbertura),
      dataAberturaPorExtenso: this.formatarDataPorExtenso(dataAbertura),
      cnaePrincipal: reg.cnaePrincipal,
      cnaesSecundarios: reg.cnaesSecundarios || "",
      registroAnatel: reg.registroAnatel,
      descricaoRegulatoria: reg.descricaoRegulatoria,
      enderecoCompleto: reg.enderecoCompleto,
      telefoneContato: reg.telefoneContato,
      whatsappContato: reg.whatsappContato,
      emailContato: reg.emailContato,
      areaCobertura: reg.areaCobertura,
      horarioAtendimento: reg.horarioAtendimento,
      metricasProvaSocialJson: Array.isArray(reg.metricasProvaSocialJson) ? reg.metricasProvaSocialJson : [],
      diferenciaisJson: Array.isArray(reg.diferenciaisJson) ? reg.diferenciaisJson : [],
      ctaTitulo: reg.ctaTitulo,
      ctaTexto: reg.ctaTexto,
      ctaWhatsappMsg: reg.ctaWhatsappMsg,
      whatsappUrl,
      ativo: Boolean(reg.ativo),
      createdAt: reg.createdAt,
      updatedAt: reg.updatedAt,
    };
  }

  public async obterPublico() {
    const reg = await bancoDeDados.institucionalQuemSomos.findFirst({
      where: { ativo: true },
      orderBy: { id: "asc" },
    });
    if (!reg) {
      throw new ErroNegocioQuemSomos("Conteúdo institucional Quem Somos não encontrado.", 404);
    }
    return this.mapearDTO(reg);
  }

  public async obterAdmin() {
    const reg = await bancoDeDados.institucionalQuemSomos.findFirst({
      orderBy: { id: "asc" },
    });
    return reg ? this.mapearDTO(reg) : null;
  }

  public async salvar(payload: unknown) {
    const parsed = esquemaQuemSomos.safeParse(payload);
    if (!parsed.success) {
      throw new ErroNegocioQuemSomos(
        parsed.error.issues[0]?.message || "Verifique os campos obrigatórios de Quem Somos.",
        400
      );
    }

    const d = parsed.data;
    const dataLimpa = {
      tituloPrincipal: this.sanitizarTexto(d.tituloPrincipal),
      subtitulo: this.sanitizarTexto(d.subtitulo),
      bannerPath: d.bannerPath.trim(),
      bannerAlt: this.sanitizarTexto(d.bannerAlt),
      historiaCompleta: this.sanitizarHtmlEditorial(d.historiaCompleta),
      missao: this.sanitizarHtmlEditorial(d.missao),
      visao: this.sanitizarHtmlEditorial(d.visao),
      valoresJson: d.valoresJson.map((v) => ({
        titulo: this.sanitizarTexto(v.titulo),
        descricao: this.sanitizarTexto(v.descricao),
      })),
      razaoSocial: this.sanitizarTexto(d.razaoSocial),
      nomeFantasia: this.sanitizarTexto(d.nomeFantasia),
      cnpj: this.sanitizarTexto(d.cnpj),
      situacaoCadastral: this.sanitizarTexto(d.situacaoCadastral),
      dataAberturaCnpj: new Date(`${d.dataAberturaCnpj.slice(0, 10)}T00:00:00.000Z`),
      cnaePrincipal: this.sanitizarTexto(d.cnaePrincipal),
      cnaesSecundarios: d.cnaesSecundarios ? this.sanitizarTexto(d.cnaesSecundarios) : null,
      registroAnatel: this.sanitizarTexto(d.registroAnatel),
      descricaoRegulatoria: this.sanitizarHtmlEditorial(d.descricaoRegulatoria),
      enderecoCompleto: this.sanitizarTexto(d.enderecoCompleto),
      telefoneContato: this.sanitizarTexto(d.telefoneContato),
      whatsappContato: this.sanitizarTexto(d.whatsappContato),
      emailContato: d.emailContato.trim(),
      areaCobertura: this.sanitizarTexto(d.areaCobertura),
      horarioAtendimento: this.sanitizarTexto(d.horarioAtendimento),
      metricasProvaSocialJson: d.metricasProvaSocialJson.map((m) => ({
        valor: this.sanitizarTexto(m.valor),
        titulo: this.sanitizarTexto(m.titulo),
        detalhe: this.sanitizarTexto(m.detalhe),
      })),
      diferenciaisJson: d.diferenciaisJson.map((dif) => ({
        titulo: this.sanitizarTexto(dif.titulo),
        descricao: this.sanitizarTexto(dif.descricao),
      })),
      ctaTitulo: this.sanitizarTexto(d.ctaTitulo),
      ctaTexto: this.sanitizarHtmlEditorial(d.ctaTexto),
      ctaWhatsappMsg: this.sanitizarTexto(d.ctaWhatsappMsg),
      ativo: d.ativo,
    };

    const existente = await bancoDeDados.institucionalQuemSomos.findFirst({ orderBy: { id: "asc" } });
    const salvo = existente
      ? await bancoDeDados.institucionalQuemSomos.update({ where: { id: existente.id }, data: dataLimpa })
      : await bancoDeDados.institucionalQuemSomos.create({ data: dataLimpa });

    return this.mapearDTO(salvo);
  }

  public async alternarStatus() {
    const existente = await bancoDeDados.institucionalQuemSomos.findFirst({ orderBy: { id: "asc" } });
    if (!existente) {
      throw new ErroNegocioQuemSomos("Registro Quem Somos não encontrado.", 404);
    }
    const atualizado = await bancoDeDados.institucionalQuemSomos.update({
      where: { id: existente.id },
      data: { ativo: !existente.ativo },
    });
    return this.mapearDTO(atualizado);
  }

  public async uploadBannerBase64(payload: { imagemBase64?: string }) {
    const raw = payload?.imagemBase64 || "";
    const match = raw.match(/^data:(image\/[a-zA-Z0-9.+-]+);base64,(.+)$/);
    const base64Puro = match ? match[2] : raw;
    const buffer = Buffer.from(base64Puro, "base64");

    if (buffer.length < 16 || buffer.length > 6 * 1024 * 1024) {
      throw new ErroNegocioQuemSomos("A imagem do banner deve ter até 6 MB.", 400);
    }

    const mime = this.detectarMagicBytes(buffer);
    if (!mime) {
      throw new ErroNegocioQuemSomos("Formato não suportado. Envie apenas PNG, JPEG ou WebP válidos.", 400);
    }

    fs.mkdirSync(this.dirUploadsInstitucional, { recursive: true });
    const nome = `quem-somos-${crypto.randomUUID()}.${mime.ext}`;
    fs.writeFileSync(path.join(this.dirUploadsInstitucional, nome), buffer);

    return {
      caminho: `/uploads/institucional/${nome}`,
      mimeType: mime.mime,
      tamanhoBytes: buffer.length,
    };
  }

  private detectarMagicBytes(buf: Buffer): { mime: string; ext: string } | null {
    if (buf.length >= 8 && buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47) {
      return { mime: "image/png", ext: "png" };
    }
    if (buf.length >= 3 && buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) {
      return { mime: "image/jpeg", ext: "jpg" };
    }
    if (
      buf.length >= 12 &&
      buf.subarray(0, 4).toString("ascii") === "RIFF" &&
      buf.subarray(8, 12).toString("ascii") === "WEBP"
    ) {
      return { mime: "image/webp", ext: "webp" };
    }
    return null;
  }
}

export const quemSomosService = new QuemSomosService();
