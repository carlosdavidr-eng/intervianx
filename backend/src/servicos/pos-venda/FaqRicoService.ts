import { z } from "zod";
import { prisma } from "../../infraestrutura/banco-de-dados/conexao";
import { mediaEmbedService } from "../midia/MediaEmbedService";

export class ErroNegocioFaqRico extends Error {
  public readonly statusCode: number;
  constructor(mensagem: string, statusCode = 400) {
    super(mensagem);
    this.name = "ErroNegocioFaqRico";
    this.statusCode = statusCode;
  }
}

export const TIPOS_MIDIA_FAQ = ["nenhuma", "imagem", "youtube", "instagram_reels", "x"] as const;

const schemaFaqRico = z.object({
  categoria: z.string().trim().min(2, "Informe a categoria.").max(80),
  pergunta: z.string().trim().min(5, "Informe a pergunta.").max(300),
  respostaCompleta: z.string().trim().min(10, "Informe a resposta detalhada.").max(12000),
  midiaTipo: z.enum(TIPOS_MIDIA_FAQ).default("nenhuma"),
  midiaUrl: z.string().trim().max(500).optional().nullable(),
  imagemPath: z.string().trim().max(500).optional().nullable(),
  ordem: z.coerce.number().int().min(0).max(9999).default(0),
  ativo: z.boolean().default(true),
});

export class FaqRicoService {
  private resolverMidiaFaq(
    midiaTipo: string,
    midiaUrl?: string | null,
    imagemPath?: string | null
  ) {
    if (midiaTipo === "nenhuma") {
      return {
        midiaTipo: "nenhuma",
        midiaUrl: null,
        imagemPath: null,
        midiaEmbed: {
          valido: true,
          tipo: "nenhuma",
          embedUrl: null,
          proporcao: "nenhuma",
        },
      };
    }

    if (midiaTipo === "imagem") {
      const caminhoSeguro = mediaEmbedService.sanitizarUrl(imagemPath || midiaUrl);
      if (!caminhoSeguro) {
        throw new ErroNegocioFaqRico("Envie ou informe uma imagem válida para o FAQ.");
      }
      return {
        midiaTipo: "imagem",
        midiaUrl: null,
        imagemPath: caminhoSeguro,
        midiaEmbed: {
          valido: true,
          tipo: "imagem",
          embedUrl: caminhoSeguro,
          proporcao: "auto",
        },
      };
    }

    // Reutiliza a whitelist estrita do MediaEmbedService (YouTube, Instagram Reels, X — zero XSS)
    const embed = mediaEmbedService.resolverMidia(midiaTipo, midiaUrl, null);
    if (!embed.valido) {
      throw new ErroNegocioFaqRico(embed.erro || "URL de vídeo inválida para o tipo de mídia escolhido.");
    }
    return {
      midiaTipo,
      midiaUrl: embed.urlOriginal,
      imagemPath: null,
      midiaEmbed: embed,
    };
  }

  private enriquecerItem<
    T extends { midiaTipo: string; midiaUrl: string | null; imagemPath: string | null }
  >(item: T) {
    let midiaEmbed: unknown = { valido: true, tipo: "nenhuma", embedUrl: null, proporcao: "nenhuma" };
    if (item.midiaTipo === "imagem" && item.imagemPath) {
      midiaEmbed = { valido: true, tipo: "imagem", embedUrl: item.imagemPath, proporcao: "auto" };
    } else if (
      item.midiaTipo === "youtube" ||
      item.midiaTipo === "instagram_reels" ||
      item.midiaTipo === "x"
    ) {
      midiaEmbed = mediaEmbedService.resolverMidia(item.midiaTipo, item.midiaUrl, null);
    }
    return { ...item, midiaEmbed };
  }

  public async listarPublico(filtros?: { categoria?: string; busca?: string }) {
    const where: Record<string, unknown> = { ativo: true };
    if (filtros?.categoria && filtros.categoria !== "todas") {
      where.categoria = filtros.categoria;
    }
    if (filtros?.busca && filtros.busca.trim()) {
      const q = filtros.busca.trim();
      where.OR = [{ pergunta: { contains: q } }, { respostaCompleta: { contains: q } }];
    }

    const itens = await prisma.faqRicoItem.findMany({
      where,
      orderBy: [{ ordem: "asc" }, { id: "asc" }],
    });
    return itens.map((i) => this.enriquecerItem(i));
  }

  public async listarAdmin(filtros?: { categoria?: string; busca?: string; midiaTipo?: string }) {
    const where: Record<string, unknown> = {};
    if (filtros?.categoria && filtros.categoria !== "todas") where.categoria = filtros.categoria;
    if (filtros?.midiaTipo && filtros.midiaTipo !== "todos") where.midiaTipo = filtros.midiaTipo;
    if (filtros?.busca && filtros.busca.trim()) {
      const q = filtros.busca.trim();
      where.OR = [
        { pergunta: { contains: q } },
        { respostaCompleta: { contains: q } },
        { categoria: { contains: q } },
      ];
    }

    const itens = await prisma.faqRicoItem.findMany({
      where,
      orderBy: [{ ordem: "asc" }, { id: "asc" }],
    });
    return itens.map((i) => this.enriquecerItem(i));
  }

  public async criarAdmin(payload: unknown) {
    const parsed = schemaFaqRico.safeParse(payload);
    if (!parsed.success) {
      throw new ErroNegocioFaqRico(parsed.error.issues[0]?.message || "Dados do FAQ inválidos.");
    }
    const d = parsed.data;
    const midia = this.resolverMidiaFaq(d.midiaTipo, d.midiaUrl, d.imagemPath);

    const criado = await prisma.faqRicoItem.create({
      data: {
        categoria: d.categoria,
        pergunta: d.pergunta,
        respostaCompleta: d.respostaCompleta,
        midiaTipo: midia.midiaTipo,
        midiaUrl: midia.midiaUrl,
        imagemPath: midia.imagemPath,
        ordem: d.ordem,
        ativo: d.ativo,
      },
    });
    return this.enriquecerItem(criado);
  }

  public async atualizarAdmin(id: number, payload: unknown) {
    const existente = await prisma.faqRicoItem.findUnique({ where: { id } });
    if (!existente) throw new ErroNegocioFaqRico("Item de FAQ não encontrado.", 404);

    const parsed = schemaFaqRico.safeParse(payload);
    if (!parsed.success) {
      throw new ErroNegocioFaqRico(parsed.error.issues[0]?.message || "Dados do FAQ inválidos.");
    }
    const d = parsed.data;
    const midia = this.resolverMidiaFaq(d.midiaTipo, d.midiaUrl, d.imagemPath);

    const atualizado = await prisma.faqRicoItem.update({
      where: { id },
      data: {
        categoria: d.categoria,
        pergunta: d.pergunta,
        respostaCompleta: d.respostaCompleta,
        midiaTipo: midia.midiaTipo,
        midiaUrl: midia.midiaUrl,
        imagemPath: midia.imagemPath,
        ordem: d.ordem,
        ativo: d.ativo,
      },
    });
    return this.enriquecerItem(atualizado);
  }

  public async alternarAtivoAdmin(id: number) {
    const existente = await prisma.faqRicoItem.findUnique({ where: { id } });
    if (!existente) throw new ErroNegocioFaqRico("Item de FAQ não encontrado.", 404);

    const atualizado = await prisma.faqRicoItem.update({
      where: { id },
      data: { ativo: !existente.ativo },
    });
    return this.enriquecerItem(atualizado);
  }

  public async excluirAdmin(id: number) {
    await prisma.faqRicoItem.delete({ where: { id } });
  }
}

export const faqRicoService = new FaqRicoService();
