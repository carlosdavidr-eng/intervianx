import { bancoDeDados } from "../infraestrutura/banco-de-dados/conexao";

export interface DadosBannerPromocional {
  titulo: string;
  subtitulo?: string | null;
  servicoId?: number | null;
  urlDestino: string;
  textoBotao?: string;
  imagemDesktop: string;
  imagemTablet: string;
  imagemMobile: string;
  altText: string;
  ordem?: number;
  ativo?: boolean;
  dataInicio?: Date | null;
  dataFim?: Date | null;
}

export class ServicoBanners {
  public async listarPublicos() {
    const agora = new Date();
    return bancoDeDados.bannerPromocional.findMany({
      where: {
        ativo: true,
        AND: [
          { OR: [{ dataInicio: null }, { dataInicio: { lte: agora } }] },
          { OR: [{ dataFim: null }, { dataFim: { gte: agora } }] },
        ],
      },
      include: {
        servico: {
          select: { id: true, nome: true, slug: true, titulo: true, precoReferencia: true },
        },
      },
      orderBy: [{ ordem: "asc" }, { id: "asc" }],
    });
  }

  public async registrarEvento(id: number, tipo: "VISUALIZACAO" | "CLIQUE") {
    const existe = await bancoDeDados.bannerPromocional.findUnique({ where: { id }, select: { id: true } });
    if (!existe) return null;

    return bancoDeDados.bannerPromocional.update({
      where: { id },
      data: tipo === "CLIQUE" ? { cliques: { increment: 1 } } : { visualizacoes: { increment: 1 } },
      select: { id: true, visualizacoes: true, cliques: true },
    });
  }

  public async listarAdmin() {
    return bancoDeDados.bannerPromocional.findMany({
      include: {
        servico: {
          select: { id: true, nome: true, slug: true, titulo: true },
        },
      },
      orderBy: [{ ordem: "asc" }, { criadoEm: "desc" }],
    });
  }

  public async criar(dados: DadosBannerPromocional) {
    return bancoDeDados.bannerPromocional.create({
      data: {
        titulo: dados.titulo.trim(),
        subtitulo: dados.subtitulo?.trim() || null,
        servicoId: dados.servicoId ?? null,
        urlDestino: dados.urlDestino.trim(),
        textoBotao: dados.textoBotao?.trim() || "Assine já",
        imagemDesktop: dados.imagemDesktop.trim(),
        imagemTablet: dados.imagemTablet.trim(),
        imagemMobile: dados.imagemMobile.trim(),
        altText: dados.altText.trim(),
        ordem: dados.ordem ?? 0,
        ativo: dados.ativo ?? true,
        dataInicio: dados.dataInicio ?? null,
        dataFim: dados.dataFim ?? null,
      },
      include: {
        servico: { select: { id: true, nome: true, slug: true } },
      },
    });
  }

  public async atualizar(id: number, dados: Partial<DadosBannerPromocional>) {
    return bancoDeDados.bannerPromocional.update({
      where: { id },
      data: {
        ...(dados.titulo !== undefined ? { titulo: dados.titulo.trim() } : {}),
        ...(dados.subtitulo !== undefined ? { subtitulo: dados.subtitulo?.trim() || null } : {}),
        ...(dados.servicoId !== undefined ? { servicoId: dados.servicoId ?? null } : {}),
        ...(dados.urlDestino !== undefined ? { urlDestino: dados.urlDestino.trim() } : {}),
        ...(dados.textoBotao !== undefined ? { textoBotao: dados.textoBotao.trim() || "Assine já" } : {}),
        ...(dados.imagemDesktop !== undefined ? { imagemDesktop: dados.imagemDesktop.trim() } : {}),
        ...(dados.imagemTablet !== undefined ? { imagemTablet: dados.imagemTablet.trim() } : {}),
        ...(dados.imagemMobile !== undefined ? { imagemMobile: dados.imagemMobile.trim() } : {}),
        ...(dados.altText !== undefined ? { altText: dados.altText.trim() } : {}),
        ...(dados.ordem !== undefined ? { ordem: dados.ordem } : {}),
        ...(dados.ativo !== undefined ? { ativo: dados.ativo } : {}),
        ...(dados.dataInicio !== undefined ? { dataInicio: dados.dataInicio } : {}),
        ...(dados.dataFim !== undefined ? { dataFim: dados.dataFim } : {}),
      },
      include: {
        servico: { select: { id: true, nome: true, slug: true } },
      },
    });
  }

  public async reordenar(itens: Array<{ id: number; ordem: number }>) {
    await bancoDeDados.$transaction(
      itens.map((item) =>
        bancoDeDados.bannerPromocional.update({
          where: { id: item.id },
          data: { ordem: item.ordem },
        })
      )
    );
    return this.listarAdmin();
  }

  public async excluir(id: number) {
    return bancoDeDados.bannerPromocional.delete({ where: { id } });
  }
}

export const servicoBanners = new ServicoBanners();
