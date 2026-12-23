import fs from "fs";
import path from "path";
import crypto from "crypto";
import Busboy from "busboy";
import { Request, Response } from "express";
import {
  ErroNegocioInterviaVoce,
  interviaVoceService,
} from "../servicos/intervia-voce/InterviaVoceService";

const MAX_BYTES_UPLOAD = 10 * 1024 * 1024; // 10 MB
const PASTAS_PERMITIDAS = new Set(["noticias", "social", "midia-kit"]);

function detectarTipoMagicBytes(buf: Buffer): { ext: string; tipo: "imagem" | "pdf" | "svg" } | null {
  if (buf.length < 12) return null;
  if (buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47) {
    return { ext: ".png", tipo: "imagem" };
  }
  if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) {
    return { ext: ".jpg", tipo: "imagem" };
  }
  if (buf.subarray(0, 4).toString("ascii") === "RIFF" && buf.subarray(8, 12).toString("ascii") === "WEBP") {
    return { ext: ".webp", tipo: "imagem" };
  }
  if (buf.subarray(0, 5).toString("ascii") === "%PDF-") {
    return { ext: ".pdf", tipo: "pdf" };
  }
  return null;
}

export class ControladorInterviaVoce {
  private tratarErro(res: Response, erro: unknown, padrao: string): void {
    if (erro instanceof ErroNegocioInterviaVoce) {
      res.status(erro.statusCode).json({ sucesso: false, erro: { mensagem: erro.message } });
      return;
    }
    console.error("[ControladorInterviaVoce]", erro);
    res.status(500).json({ sucesso: false, erro: { mensagem: padrao } });
  }

  // ===== PÚBLICO =====
  public async listarNoticiasPublicas(req: Request, res: Response): Promise<void> {
    try {
      const dados = await interviaVoceService.listarNoticiasPublicas({
        categoria: typeof req.query.categoria === "string" ? req.query.categoria : undefined,
        busca: typeof req.query.busca === "string" ? req.query.busca : undefined,
        statusEvento: typeof req.query.status_evento === "string" ? req.query.status_evento : undefined,
        destaque: req.query.destaque === "true" || req.query.destaque === "1" ? true : undefined,
        page: req.query.page ? Number(req.query.page) : 1,
        limit: req.query.limit ? Number(req.query.limit) : 20,
      });
      res.json({ sucesso: true, dados });
    } catch (erro) {
      this.tratarErro(res, erro, "Erro ao carregar notícias e eventos.");
    }
  }

  public async buscarNoticiaPublica(req: Request, res: Response): Promise<void> {
    try {
      const slug = String(req.params.slug || "");
      const dados = await interviaVoceService.buscarNoticiaPorSlugPublico(slug);
      res.json({ sucesso: true, dados });
    } catch (erro) {
      this.tratarErro(res, erro, "Erro ao carregar matéria.");
    }
  }

  public async listarSocialPublico(req: Request, res: Response): Promise<void> {
    try {
      const plataforma = typeof req.query.plataforma === "string" ? req.query.plataforma : undefined;
      const dados = await interviaVoceService.listarSocialPublico(plataforma);
      res.json({ sucesso: true, dados });
    } catch (erro) {
      this.tratarErro(res, erro, "Erro ao carregar mural social.");
    }
  }

  public async listarMidiaKitPublico(_req: Request, res: Response): Promise<void> {
    try {
      const dados = await interviaVoceService.listarMidiaKitPublico();
      res.json({ sucesso: true, dados });
    } catch (erro) {
      this.tratarErro(res, erro, "Erro ao carregar central de imprensa.");
    }
  }

  // ===== ADMIN: NOTÍCIAS =====
  public async listarNoticiasAdmin(req: Request, res: Response): Promise<void> {
    try {
      const dados = await interviaVoceService.listarNoticiasAdmin({
        busca: typeof req.query.busca === "string" ? req.query.busca : undefined,
        categoria: typeof req.query.categoria === "string" ? req.query.categoria : undefined,
        statusEvento: typeof req.query.status_evento === "string" ? req.query.status_evento : undefined,
        status: typeof req.query.status === "string" ? req.query.status : undefined,
      });
      res.json({ sucesso: true, dados });
    } catch (erro) {
      this.tratarErro(res, erro, "Erro ao listar notícias.");
    }
  }

  public async criarNoticiaAdmin(req: Request, res: Response): Promise<void> {
    try {
      const dados = await interviaVoceService.salvarNoticiaAdmin(req.body);
      res.status(201).json({ sucesso: true, mensagem: "Notícia/Evento publicado!", dados });
    } catch (erro) {
      this.tratarErro(res, erro, "Erro ao criar notícia.");
    }
  }

  public async atualizarNoticiaAdmin(req: Request, res: Response): Promise<void> {
    try {
      const id = Number(req.params.id);
      if (!Number.isInteger(id) || id <= 0) {
        res.status(400).json({ sucesso: false, erro: { mensagem: "ID inválido." } });
        return;
      }
      const dados = await interviaVoceService.salvarNoticiaAdmin(req.body, id);
      res.json({ sucesso: true, mensagem: "Notícia/Evento atualizado!", dados });
    } catch (erro) {
      this.tratarErro(res, erro, "Erro ao atualizar notícia.");
    }
  }

  public async excluirNoticiaAdmin(req: Request, res: Response): Promise<void> {
    try {
      const id = Number(req.params.id);
      if (!Number.isInteger(id) || id <= 0) {
        res.status(400).json({ sucesso: false, erro: { mensagem: "ID inválido." } });
        return;
      }
      await interviaVoceService.excluirNoticiaAdmin(id);
      res.json({ sucesso: true, mensagem: "Notícia removida." });
    } catch (erro) {
      this.tratarErro(res, erro, "Erro ao excluir notícia.");
    }
  }

  // ===== ADMIN: SOCIAL =====
  public async listarSocialAdmin(req: Request, res: Response): Promise<void> {
    try {
      const plataforma = typeof req.query.plataforma === "string" ? req.query.plataforma : undefined;
      const dados = await interviaVoceService.listarSocialAdmin(plataforma);
      res.json({ sucesso: true, dados });
    } catch (erro) {
      this.tratarErro(res, erro, "Erro ao listar carrossel social.");
    }
  }

  public async criarSocialAdmin(req: Request, res: Response): Promise<void> {
    try {
      const dados = await interviaVoceService.salvarSocialAdmin(req.body);
      res.status(201).json({ sucesso: true, mensagem: "Postagem adicionada ao Mural Vivo!", dados });
    } catch (erro) {
      this.tratarErro(res, erro, "Erro ao criar postagem social.");
    }
  }

  public async atualizarSocialAdmin(req: Request, res: Response): Promise<void> {
    try {
      const id = Number(req.params.id);
      if (!Number.isInteger(id) || id <= 0) {
        res.status(400).json({ sucesso: false, erro: { mensagem: "ID inválido." } });
        return;
      }
      const dados = await interviaVoceService.salvarSocialAdmin(req.body, id);
      res.json({ sucesso: true, mensagem: "Postagem atualizada!", dados });
    } catch (erro) {
      this.tratarErro(res, erro, "Erro ao atualizar postagem social.");
    }
  }

  public async excluirSocialAdmin(req: Request, res: Response): Promise<void> {
    try {
      const id = Number(req.params.id);
      if (!Number.isInteger(id) || id <= 0) {
        res.status(400).json({ sucesso: false, erro: { mensagem: "ID inválido." } });
        return;
      }
      await interviaVoceService.excluirSocialAdmin(id);
      res.json({ sucesso: true, mensagem: "Postagem removida." });
    } catch (erro) {
      this.tratarErro(res, erro, "Erro ao excluir postagem social.");
    }
  }

  // ===== ADMIN: MÍDIA KIT =====
  public async listarMidiaKitAdmin(_req: Request, res: Response): Promise<void> {
    try {
      const dados = await interviaVoceService.listarMidiaKitAdmin();
      res.json({ sucesso: true, dados });
    } catch (erro) {
      this.tratarErro(res, erro, "Erro ao listar mídia kit.");
    }
  }

  public async criarMidiaKitAdmin(req: Request, res: Response): Promise<void> {
    try {
      const dados = await interviaVoceService.salvarMidiaKitAdmin(req.body);
      res.status(201).json({ sucesso: true, mensagem: "Arquivo salvo na Central de Imprensa!", dados });
    } catch (erro) {
      this.tratarErro(res, erro, "Erro ao salvar arquivo do mídia kit.");
    }
  }

  public async atualizarMidiaKitAdmin(req: Request, res: Response): Promise<void> {
    try {
      const id = Number(req.params.id);
      if (!Number.isInteger(id) || id <= 0) {
        res.status(400).json({ sucesso: false, erro: { mensagem: "ID inválido." } });
        return;
      }
      const dados = await interviaVoceService.salvarMidiaKitAdmin(req.body, id);
      res.json({ sucesso: true, mensagem: "Arquivo atualizado!", dados });
    } catch (erro) {
      this.tratarErro(res, erro, "Erro ao atualizar arquivo do mídia kit.");
    }
  }

  public async excluirMidiaKitAdmin(req: Request, res: Response): Promise<void> {
    try {
      const id = Number(req.params.id);
      if (!Number.isInteger(id) || id <= 0) {
        res.status(400).json({ sucesso: false, erro: { mensagem: "ID inválido." } });
        return;
      }
      await interviaVoceService.excluirMidiaKitAdmin(id);
      res.json({ sucesso: true, mensagem: "Arquivo removido." });
    } catch (erro) {
      this.tratarErro(res, erro, "Erro ao excluir arquivo do mídia kit.");
    }
  }

  // ===== ADMIN: UPLOAD SEGURO (MAGIC BYTES -> uploads/{noticias|social|midia-kit}) =====
  public async uploadArquivoAdmin(req: Request, res: Response): Promise<void> {
    try {
      const pastaRaw = typeof req.query.pasta === "string" ? req.query.pasta : "noticias";
      const pasta = PASTAS_PERMITIDAS.has(pastaRaw) ? pastaRaw : "noticias";
      const contentType = req.headers["content-type"] || "";
      if (!contentType.includes("multipart/form-data")) {
        res.status(400).json({ sucesso: false, erro: { mensagem: "Envie o arquivo em multipart/form-data." } });
        return;
      }

      const resultado = await new Promise<{ caminho: string; tipo: string }>((resolve, reject) => {
        const bb = Busboy({ headers: req.headers, limits: { files: 1, fileSize: MAX_BYTES_UPLOAD } });
        let recebeu = false;
        let limite = false;
        const chunks: Buffer[] = [];

        bb.on("file", (_campo, file) => {
          recebeu = true;
          file.on("data", (d: Buffer) => chunks.push(d));
          file.on("limit", () => {
            limite = true;
          });
        });

        bb.on("finish", () => {
          if (!recebeu) return reject(new ErroNegocioInterviaVoce("Nenhum arquivo enviado."));
          if (limite) return reject(new ErroNegocioInterviaVoce("Arquivo excede o limite de 10 MB."));
          const buffer = Buffer.concat(chunks);
          const det = detectarTipoMagicBytes(buffer);
          if (!det) {
            return reject(
              new ErroNegocioInterviaVoce("Formato inválido. Envie apenas PNG, JPG, WebP ou PDF.")
            );
          }
          if (pasta !== "midia-kit" && det.tipo === "pdf") {
            return reject(new ErroNegocioInterviaVoce("Apenas imagens (PNG, JPG, WebP) são permitidas nesta aba."));
          }
          const dir = path.resolve(process.cwd(), "uploads", pasta);
          fs.mkdirSync(dir, { recursive: true });
          const nome = `${pasta}-${crypto.randomUUID()}${det.ext}`;
          fs.writeFileSync(path.join(dir, nome), buffer);
          resolve({ caminho: `/uploads/${pasta}/${nome}`, tipo: det.tipo });
        });

        bb.on("error", (err) => reject(err));
        req.pipe(bb);
      });

      res.status(201).json({ sucesso: true, dados: resultado });
    } catch (erro) {
      this.tratarErro(res, erro, "Falha no upload do arquivo.");
    }
  }
}

export const controladorInterviaVoce = new ControladorInterviaVoce();
