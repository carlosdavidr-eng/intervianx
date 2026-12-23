import { Request, Response } from "express";
import { z } from "zod";
import { servicoBanners } from "../servicos/servico-banners";

const urlSeguraSchema = z
  .string()
  .min(1)
  .max(500)
  .refine(
    (v) => v.startsWith("/") || v.startsWith("https://") || v.startsWith("http://"),
    "Informe uma rota interna (/...) ou URL http(s) válida."
  );

const dataOpcionalSchema = z
  .union([z.string(), z.date(), z.null(), z.undefined()])
  .transform((v) => {
    if (!v) return null;
    const d = v instanceof Date ? v : new Date(v);
    return Number.isNaN(d.getTime()) ? null : d;
  });

const esquemaBanner = z.object({
  titulo: z.string().min(2).max(180),
  subtitulo: z.string().max(300).optional().nullable(),
  servicoId: z.coerce.number().int().positive().optional().nullable(),
  urlDestino: urlSeguraSchema,
  textoBotao: z.string().min(1).max(60).optional().default("Assine já"),
  imagemDesktop: urlSeguraSchema,
  imagemTablet: urlSeguraSchema,
  imagemMobile: urlSeguraSchema,
  altText: z.string().min(2).max(255),
  ordem: z.coerce.number().int().min(0).max(999).optional().default(0),
  ativo: z.boolean().optional().default(true),
  dataInicio: dataOpcionalSchema.optional(),
  dataFim: dataOpcionalSchema.optional(),
});

const esquemaTrack = z.object({
  tipo: z.enum(["VISUALIZACAO", "CLIQUE"]),
});

const esquemaReordenar = z.object({
  itens: z.array(z.object({ id: z.coerce.number().int().positive(), ordem: z.coerce.number().int().min(0) })).min(1),
});

export class ControladorBanners {
  public async listarPublicos(_req: Request, res: Response): Promise<void> {
    const banners = await servicoBanners.listarPublicos();
    res.json({ sucesso: true, dados: banners });
  }

  public async track(req: Request, res: Response): Promise<void> {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      res.status(400).json({ sucesso: false, erro: { codigo: "ID_INVALIDO", mensagem: "ID inválido." } });
      return;
    }
    const parsed = esquemaTrack.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ sucesso: false, erro: { codigo: "VALIDACAO_FALHOU", mensagem: "Tipo de evento inválido." } });
      return;
    }
    const atualizado = await servicoBanners.registrarEvento(id, parsed.data.tipo);
    if (!atualizado) {
      res.status(404).json({ sucesso: false, erro: { codigo: "NAO_ENCONTRADO", mensagem: "Banner não encontrado." } });
      return;
    }
    res.json({ sucesso: true, dados: atualizado });
  }

  public async listarAdmin(_req: Request, res: Response): Promise<void> {
    const banners = await servicoBanners.listarAdmin();
    res.json({ sucesso: true, dados: banners });
  }

  public async criar(req: Request, res: Response): Promise<void> {
    const parsed = esquemaBanner.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        sucesso: false,
        erro: { codigo: "VALIDACAO_FALHOU", mensagem: "Dados inválidos para o banner.", detalhes: parsed.error.issues },
      });
      return;
    }
    const criado = await servicoBanners.criar(parsed.data);
    res.status(201).json({ sucesso: true, dados: criado, mensagem: "Banner promocional criado com sucesso." });
  }

  public async atualizar(req: Request, res: Response): Promise<void> {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      res.status(400).json({ sucesso: false, erro: { codigo: "ID_INVALIDO", mensagem: "ID inválido." } });
      return;
    }
    const parsed = esquemaBanner.partial().safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        sucesso: false,
        erro: { codigo: "VALIDACAO_FALHOU", mensagem: "Dados inválidos.", detalhes: parsed.error.issues },
      });
      return;
    }
    const atualizado = await servicoBanners.atualizar(id, parsed.data);
    res.json({ sucesso: true, dados: atualizado, mensagem: "Banner promocional atualizado." });
  }

  public async reordenar(req: Request, res: Response): Promise<void> {
    const parsed = esquemaReordenar.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ sucesso: false, erro: { codigo: "VALIDACAO_FALHOU", mensagem: "Lista de ordenação inválida." } });
      return;
    }
    const lista = await servicoBanners.reordenar(parsed.data.itens);
    res.json({ sucesso: true, dados: lista, mensagem: "Ordem dos banners atualizada." });
  }

  public async excluir(req: Request, res: Response): Promise<void> {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      res.status(400).json({ sucesso: false, erro: { codigo: "ID_INVALIDO", mensagem: "ID inválido." } });
      return;
    }
    await servicoBanners.excluir(id);
    res.json({ sucesso: true, mensagem: "Banner promocional excluído." });
  }
}

export const controladorBanners = new ControladorBanners();
