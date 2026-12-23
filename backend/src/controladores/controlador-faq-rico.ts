import fs from "fs";
import path from "path";
import crypto from "crypto";
import Busboy from "busboy";
import { Request, Response } from "express";
import { ErroNegocioFaqRico, faqRicoService } from "../servicos/pos-venda/FaqRicoService";

const MAX_BYTES_IMG = 5 * 1024 * 1024;

function detectarExtensaoImagemMagicBytes(buf: Buffer): string | null {
  if (buf.length < 12) return null;
  if (buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47) return ".png";
  if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return ".jpg";
  if (buf.subarray(0, 4).toString("ascii") === "RIFF" && buf.subarray(8, 12).toString("ascii") === "WEBP") {
    return ".webp";
  }
  return null;
}

export class ControladorFaqRico {
  private tratarErro(res: Response, erro: unknown, padrao: string): void {
    if (erro instanceof ErroNegocioFaqRico) {
      res.status(erro.statusCode).json({ sucesso: false, erro: { mensagem: erro.message } });
      return;
    }
    console.error("[ControladorFaqRico]", erro);
    res.status(500).json({ sucesso: false, erro: { mensagem: padrao } });
  }

  public async listarPublico(req: Request, res: Response): Promise<void> {
    try {
      const dados = await faqRicoService.listarPublico({
        categoria: typeof req.query.categoria === "string" ? req.query.categoria : undefined,
        busca: typeof req.query.busca === "string" ? req.query.busca : undefined,
      });
      res.json({ sucesso: true, dados });
    } catch (erro) {
      this.tratarErro(res, erro, "Erro ao carregar FAQ.");
    }
  }

  public async listarAdmin(req: Request, res: Response): Promise<void> {
    try {
      const dados = await faqRicoService.listarAdmin({
        categoria: typeof req.query.categoria === "string" ? req.query.categoria : undefined,
        busca: typeof req.query.busca === "string" ? req.query.busca : undefined,
        midiaTipo: typeof req.query.midiaTipo === "string" ? req.query.midiaTipo : undefined,
      });
      res.json({ sucesso: true, dados });
    } catch (erro) {
      this.tratarErro(res, erro, "Erro ao listar itens de FAQ.");
    }
  }

  public async criarAdmin(req: Request, res: Response): Promise<void> {
    try {
      const dados = await faqRicoService.criarAdmin(req.body);
      res.status(201).json({ sucesso: true, mensagem: "Pergunta de FAQ criada com sucesso!", dados });
    } catch (erro) {
      this.tratarErro(res, erro, "Erro ao criar item de FAQ.");
    }
  }

  public async atualizarAdmin(req: Request, res: Response): Promise<void> {
    try {
      const id = Number(req.params.id);
      if (!Number.isInteger(id) || id <= 0) {
        res.status(400).json({ sucesso: false, erro: { mensagem: "ID inválido." } });
        return;
      }
      const dados = await faqRicoService.atualizarAdmin(id, req.body);
      res.json({ sucesso: true, mensagem: "Pergunta de FAQ atualizada!", dados });
    } catch (erro) {
      this.tratarErro(res, erro, "Erro ao atualizar item de FAQ.");
    }
  }

  public async alternarAtivoAdmin(req: Request, res: Response): Promise<void> {
    try {
      const id = Number(req.params.id);
      if (!Number.isInteger(id) || id <= 0) {
        res.status(400).json({ sucesso: false, erro: { mensagem: "ID inválido." } });
        return;
      }
      const dados = await faqRicoService.alternarAtivoAdmin(id);
      res.json({ sucesso: true, dados });
    } catch (erro) {
      this.tratarErro(res, erro, "Erro ao alternar status do FAQ.");
    }
  }

  public async excluirAdmin(req: Request, res: Response): Promise<void> {
    try {
      const id = Number(req.params.id);
      if (!Number.isInteger(id) || id <= 0) {
        res.status(400).json({ sucesso: false, erro: { mensagem: "ID inválido." } });
        return;
      }
      await faqRicoService.excluirAdmin(id);
      res.json({ sucesso: true, mensagem: "Pergunta removida do FAQ." });
    } catch (erro) {
      this.tratarErro(res, erro, "Erro ao excluir item de FAQ.");
    }
  }

  public async uploadImagemAdmin(req: Request, res: Response): Promise<void> {
    try {
      const contentType = req.headers["content-type"] || "";
      if (!contentType.includes("multipart/form-data")) {
        res.status(400).json({ sucesso: false, erro: { mensagem: "Envie a imagem em multipart/form-data." } });
        return;
      }

      const resultado = await new Promise<{ caminho: string }>((resolve, reject) => {
        const bb = Busboy({ headers: req.headers, limits: { files: 1, fileSize: MAX_BYTES_IMG } });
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
          if (!recebeu) return reject(new ErroNegocioFaqRico("Nenhuma imagem enviada."));
          if (limite) return reject(new ErroNegocioFaqRico("Imagem excede o limite de 5 MB."));
          const buffer = Buffer.concat(chunks);
          const ext = detectarExtensaoImagemMagicBytes(buffer);
          if (!ext) {
            return reject(new ErroNegocioFaqRico("Formato inválido. Envie apenas PNG, JPG ou WebP."));
          }
          const dir = path.resolve(process.cwd(), "uploads", "faq");
          fs.mkdirSync(dir, { recursive: true });
          const nomeArquivo = `faq-${crypto.randomUUID()}${ext}`;
          fs.writeFileSync(path.join(dir, nomeArquivo), buffer);
          resolve({ caminho: `/uploads/faq/${nomeArquivo}` });
        });

        bb.on("error", (err) => reject(err));
        req.pipe(bb);
      });

      res.status(201).json({ sucesso: true, dados: resultado });
    } catch (erro) {
      this.tratarErro(res, erro, "Falha ao enviar imagem do FAQ.");
    }
  }
}

export const controladorFaqRico = new ControladorFaqRico();
