import { z } from "zod";
import { prisma } from "../../infraestrutura/banco-de-dados/conexao";

export class ErroNegocioInterviaVoce extends Error {
  public readonly statusCode: number;
  constructor(mensagem: string, statusCode = 400) {
    super(mensagem);
    this.name = "ErroNegocioInterviaVoce";
    this.statusCode = statusCode;
  }
}

export const CATEGORIAS_NOTICIA = [
  "eventos",
  "infraestrutura",
  "comunidade",
  "novidades",
  "na_midia",
] as const;

export const STATUS_EVENTO_VALIDOS = ["nenhum", "proximo", "ao_vivo", "concluido"] as const;
export const STATUS_NOTICIA_VALIDOS = ["rascunho", "publicado"] as const;
export const PLATAFORMAS_SOCIAL = ["instagram", "youtube", "facebook", "x", "linkedin"] as const;
export const FORMATOS_SOCIAL = ["post_4_5", "reel_9_16", "carrossel"] as const;
export const TIPOS_MIDIA_KIT = ["logo", "fotos", "release"] as const;

function validarUrlSegura(url?: string | null, permitirRelativa = true): string | null {
  if (!url) return null;
  const limpa = url.trim();
  if (!limpa) return null;
  if (/[<>'"`]/.test(limpa) || /^javascript:/i.test(limpa) || /^data:/i.test(limpa)) {
    throw new ErroNegocioInterviaVoce("URL inválida ou insegura detectada.");
  }
  if (permitirRelativa && limpa.startsWith("/")) return limpa;
  if (/^https?:\/\//i.test(limpa)) return limpa;
  throw new ErroNegocioInterviaVoce("URL deve iniciar com http://, https:// ou caminho local /.");
}

function normalizarSlug(texto: string): string {
  return texto
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 210);
}

function sanitizarListaUrls(lista?: string[] | null): string[] {
  if (!Array.isArray(lista)) return [];
  const limpas: string[] = [];
  for (const item of lista) {
    const ok = validarUrlSegura(item, true);
    if (ok) limpas.push(ok);
  }
  return limpas.slice(0, 20);
}

function parseGaleria(json?: string | null): string[] {
  if (!json) return [];
  try {
    const parsed = JSON.parse(json);
    return Array.isArray(parsed) ? parsed.filter((x) => typeof x === "string") : [];
  } catch {
    return [];
  }
}

const schemaNoticia = z.object({
  titulo: z.string().trim().min(5, "Título deve ter ao menos 5 caracteres.").max(200),
  slug: z.string().trim().max(220).optional().nullable(),
  resumo: z.string().trim().min(10, "Resumo deve ter ao menos 10 caracteres.").max(400),
  conteudo: z.string().trim().min(20, "Conteúdo editorial obrigatório.").max(50000),
  categoria: z.enum(CATEGORIAS_NOTICIA),
  statusEvento: z.enum(STATUS_EVENTO_VALIDOS).default("nenhum"),
  dataEvento: z.string().optional().nullable(),
  localEvento: z.string().trim().max(200).optional().nullable(),
  imagemCapa: z.string().trim().min(2, "Imagem de capa obrigatória.").max(500),
  galeria: z.array(z.string()).optional().nullable(),
  videoPreviewUrl: z.string().trim().max(500).optional().nullable(),
  midiaKitUrl: z.string().trim().max(500).optional().nullable(),
  destaque: z.boolean().default(false),
  status: z.enum(STATUS_NOTICIA_VALIDOS).default("rascunho"),
  publicadoEm: z.string().optional().nullable(),
});

const schemaSocialPost = z.object({
  plataforma: z.enum(PLATAFORMAS_SOCIAL),
  formato: z.enum(FORMATOS_SOCIAL).default("post_4_5"),
  tituloCurto: z.string().trim().min(3, "Título curto obrigatório.").max(140),
  legenda: z.string().trim().max(500).optional().nullable(),
  imagemCapa: z.string().trim().min(2, "Imagem de capa 4:5 obrigatória.").max(500),
  galeria: z.array(z.string()).optional().nullable(),
  videoLoopUrl: z.string().trim().max(500).optional().nullable(),
  urlOriginal: z.string().trim().min(8, "URL original da publicação obrigatória.").max(500),
  destaqueFixado: z.boolean().default(false),
  ordem: z.coerce.number().int().min(0).max(9999).default(0),
  ativo: z.boolean().default(true),
  publicadoEm: z.string().optional().nullable(),
});

const schemaMidiaKit = z.object({
  titulo: z.string().trim().min(3, "Título obrigatório.").max(160),
  descricao: z.string().trim().max(300).optional().nullable(),
  tipo: z.enum(TIPOS_MIDIA_KIT),
  arquivoUrl: z.string().trim().min(2, "Arquivo ou URL obrigatório.").max(500),
  ativo: z.boolean().default(true),
  ordem: z.coerce.number().int().min(0).max(9999).default(0),
});

export class InterviaVoceService {
  // ===== NOTÍCIAS & EVENTOS =====

  private formatarNoticia<T extends { galeriaJson: string | null }>(item: T) {
    return {
      ...item,
      galeria: parseGaleria(item.galeriaJson),
    };
  }

  public async listarNoticiasPublicas(filtros: {
    categoria?: string;
    busca?: string;
    statusEvento?: string;
    destaque?: boolean;
    page?: number;
    limit?: number;
  }) {
    const page = Math.max(1, Number(filtros.page) || 1);
    const limit = Math.min(50, Math.max(1, Number(filtros.limit) || 20));
    const where: Record<string, unknown> = { status: "publicado" };

    if (filtros.categoria && filtros.categoria !== "todas" && filtros.categoria !== "tudo") {
      where.categoria = filtros.categoria;
    }
    if (filtros.statusEvento && filtros.statusEvento !== "todos") {
      where.statusEvento = filtros.statusEvento;
    }
    if (filtros.destaque === true) {
      where.destaque = true;
    }
    if (filtros.busca && filtros.busca.trim()) {
      const q = filtros.busca.trim();
      where.OR = [
        { titulo: { contains: q } },
        { resumo: { contains: q } },
        { localEvento: { contains: q } },
      ];
    }

    const [itens, total] = await Promise.all([
      prisma.noticiaEvento.findMany({
        where,
        orderBy: [{ destaque: "desc" }, { publicadoEm: "desc" }],
        skip: (page - 1) * limit,
        take: limit,
      }),
      prisma.noticiaEvento.count({ where }),
    ]);

    return {
      itens: itens.map((i) => this.formatarNoticia(i)),
      paginacao: { page, limit, total, totalPaginas: Math.ceil(total / limit) },
    };
  }

  public async buscarNoticiaPorSlugPublico(slug: string) {
    const item = await prisma.noticiaEvento.findUnique({ where: { slug } });
    if (!item || item.status !== "publicado") {
      throw new ErroNegocioInterviaVoce("Matéria ou evento não encontrado.", 404);
    }

    const relacionadas = await prisma.noticiaEvento.findMany({
      where: {
        status: "publicado",
        id: { not: item.id },
      },
      orderBy: [{ destaque: "desc" }, { publicadoEm: "desc" }],
      take: 3,
    });

    return {
      noticia: this.formatarNoticia(item),
      relacionadas: relacionadas.map((r) => this.formatarNoticia(r)),
    };
  }

  public async listarNoticiasAdmin(filtros: {
    busca?: string;
    categoria?: string;
    statusEvento?: string;
    status?: string;
  }) {
    const where: Record<string, unknown> = {};
    if (filtros.categoria && filtros.categoria !== "todas") where.categoria = filtros.categoria;
    if (filtros.statusEvento && filtros.statusEvento !== "todos") where.statusEvento = filtros.statusEvento;
    if (filtros.status && filtros.status !== "todos") where.status = filtros.status;
    if (filtros.busca && filtros.busca.trim()) {
      const q = filtros.busca.trim();
      where.OR = [{ titulo: { contains: q } }, { slug: { contains: q } }, { resumo: { contains: q } }];
    }
    const itens = await prisma.noticiaEvento.findMany({
      where,
      orderBy: [{ destaque: "desc" }, { publicadoEm: "desc" }],
    });
    return itens.map((i) => this.formatarNoticia(i));
  }

  public async salvarNoticiaAdmin(payload: unknown, idExistente?: number) {
    const parsed = schemaNoticia.safeParse(payload);
    if (!parsed.success) {
      throw new ErroNegocioInterviaVoce(parsed.error.issues[0]?.message || "Dados inválidos.");
    }
    const d = parsed.data;
    const slugFinal = normalizarSlug(d.slug || d.titulo);
    if (!slugFinal) throw new ErroNegocioInterviaVoce("Não foi possível gerar o slug.");

    const capaSegura = validarUrlSegura(d.imagemCapa, true)!;
    const galeriaLimpa = sanitizarListaUrls(d.galeria);
    const videoPreviewSeguro = validarUrlSegura(d.videoPreviewUrl, true);
    const midiaKitSeguro = validarUrlSegura(d.midiaKitUrl, true);

    const dataEventoDate = d.dataEvento ? new Date(d.dataEvento) : null;
    const publicadoEmDate = d.publicadoEm ? new Date(d.publicadoEm) : new Date();

    const dataObj = {
      titulo: d.titulo,
      slug: slugFinal,
      resumo: d.resumo,
      conteudo: d.conteudo,
      categoria: d.categoria,
      statusEvento: d.statusEvento,
      dataEvento: dataEventoDate && !Number.isNaN(dataEventoDate.getTime()) ? dataEventoDate : null,
      localEvento: d.localEvento || null,
      imagemCapa: capaSegura,
      galeriaJson: galeriaLimpa.length > 0 ? JSON.stringify(galeriaLimpa) : null,
      videoPreviewUrl: videoPreviewSeguro,
      midiaKitUrl: midiaKitSeguro,
      destaque: d.destaque,
      status: d.status,
      publicadoEm: !Number.isNaN(publicadoEmDate.getTime()) ? publicadoEmDate : new Date(),
    };

    // Se marcou como destaque, desmarca outros destaques para manter 1 destaque principal no Bento Grid
    if (d.destaque) {
      await prisma.noticiaEvento.updateMany({
        where: idExistente ? { id: { not: idExistente }, destaque: true } : { destaque: true },
        data: { destaque: false },
      });
    }

    const salva = idExistente
      ? await prisma.noticiaEvento.update({ where: { id: idExistente }, data: dataObj })
      : await prisma.noticiaEvento.create({ data: dataObj });

    return this.formatarNoticia(salva);
  }

  public async excluirNoticiaAdmin(id: number) {
    await prisma.noticiaEvento.delete({ where: { id } });
  }

  // ===== CARROSSEL SOCIAL / MURAL VIVO =====

  private formatarSocial<T extends { galeriaJson: string | null }>(item: T) {
    return {
      ...item,
      galeria: parseGaleria(item.galeriaJson),
    };
  }

  public async listarSocialPublico(plataforma?: string) {
    const where: Record<string, unknown> = { ativo: true };
    if (plataforma && plataforma !== "todas") where.plataforma = plataforma;
    const itens = await prisma.socialPostCarrossel.findMany({
      where,
      orderBy: [{ destaqueFixado: "desc" }, { ordem: "asc" }, { publicadoEm: "desc" }],
    });
    return itens.map((i) => this.formatarSocial(i));
  }

  public async listarSocialAdmin(plataforma?: string) {
    const where: Record<string, unknown> = {};
    if (plataforma && plataforma !== "todas") where.plataforma = plataforma;
    const itens = await prisma.socialPostCarrossel.findMany({
      where,
      orderBy: [{ destaqueFixado: "desc" }, { ordem: "asc" }, { publicadoEm: "desc" }],
    });
    const fixadosAtuais = itens.filter((i) => i.destaqueFixado).length;
    return {
      itens: itens.map((i) => this.formatarSocial(i)),
      fixadosAtuais,
      limiteFixados: 3,
    };
  }

  public async salvarSocialAdmin(payload: unknown, idExistente?: number) {
    const parsed = schemaSocialPost.safeParse(payload);
    if (!parsed.success) {
      throw new ErroNegocioInterviaVoce(parsed.error.issues[0]?.message || "Dados da postagem inválidos.");
    }
    const d = parsed.data;

    // Regra estrita: máximo 3 posts com destaque_fixado = true simultaneamente
    if (d.destaqueFixado) {
      const qtdFixados = await prisma.socialPostCarrossel.count({
        where: idExistente
          ? { destaqueFixado: true, id: { not: idExistente } }
          : { destaqueFixado: true },
      });
      if (qtdFixados >= 3) {
        throw new ErroNegocioInterviaVoce(
          "Limite máximo de 3 postagens fixadas no topo atingido. Desafixe uma postagem antes de fixar outra."
        );
      }
    }

    const capaSegura = validarUrlSegura(d.imagemCapa, true)!;
    const urlOriginalSegura = validarUrlSegura(d.urlOriginal, false)!;
    const galeriaLimpa = sanitizarListaUrls(d.galeria);
    const videoLoopSeguro = validarUrlSegura(d.videoLoopUrl, true);
    const publicadoEmDate = d.publicadoEm ? new Date(d.publicadoEm) : new Date();

    const dataObj = {
      plataforma: d.plataforma,
      formato: d.formato,
      tituloCurto: d.tituloCurto,
      legenda: d.legenda || null,
      imagemCapa: capaSegura,
      galeriaJson: galeriaLimpa.length > 0 ? JSON.stringify(galeriaLimpa) : null,
      videoLoopUrl: videoLoopSeguro,
      urlOriginal: urlOriginalSegura,
      destaqueFixado: d.destaqueFixado,
      ordem: d.ordem,
      ativo: d.ativo,
      publicadoEm: !Number.isNaN(publicadoEmDate.getTime()) ? publicadoEmDate : new Date(),
    };

    const salvo = idExistente
      ? await prisma.socialPostCarrossel.update({ where: { id: idExistente }, data: dataObj })
      : await prisma.socialPostCarrossel.create({ data: dataObj });

    return this.formatarSocial(salvo);
  }

  public async excluirSocialAdmin(id: number) {
    await prisma.socialPostCarrossel.delete({ where: { id } });
  }

  // ===== CENTRAL DE IMPRENSA / MÍDIA KIT =====

  public async listarMidiaKitPublico() {
    return prisma.midiaKitArquivo.findMany({
      where: { ativo: true },
      orderBy: [{ ordem: "asc" }, { id: "asc" }],
    });
  }

  public async listarMidiaKitAdmin() {
    return prisma.midiaKitArquivo.findMany({
      orderBy: [{ ordem: "asc" }, { id: "asc" }],
    });
  }

  public async salvarMidiaKitAdmin(payload: unknown, idExistente?: number) {
    const parsed = schemaMidiaKit.safeParse(payload);
    if (!parsed.success) {
      throw new ErroNegocioInterviaVoce(parsed.error.issues[0]?.message || "Dados do mídia kit inválidos.");
    }
    const d = parsed.data;
    const arquivoSeguro = validarUrlSegura(d.arquivoUrl, true)!;
    const dataObj = {
      titulo: d.titulo,
      descricao: d.descricao || null,
      tipo: d.tipo,
      arquivoUrl: arquivoSeguro,
      ativo: d.ativo,
      ordem: d.ordem,
    };

    return idExistente
      ? prisma.midiaKitArquivo.update({ where: { id: idExistente }, data: dataObj })
      : prisma.midiaKitArquivo.create({ data: dataObj });
  }

  public async excluirMidiaKitAdmin(id: number) {
    await prisma.midiaKitArquivo.delete({ where: { id } });
  }
}

export const interviaVoceService = new InterviaVoceService();
