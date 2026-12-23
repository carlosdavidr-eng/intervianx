import fs from "fs";
import path from "path";
import crypto from "crypto";
import Busboy from "busboy";
import { Request, Response } from "express";
import { ErroNegocioPosVenda, posVendaService } from "../servicos/pos-venda/PosVendaService";

const MAX_BYTES_ANEXO = 5 * 1024 * 1024; // 5 MB

function detectarExtensaoMagicBytes(buf: Buffer): string | null {
  if (buf.length < 12) return null;
  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47) return ".png";
  // JPEG: FF D8 FF
  if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return ".jpg";
  // WEBP: RIFF....WEBP
  if (buf.subarray(0, 4).toString("ascii") === "RIFF" && buf.subarray(8, 12).toString("ascii") === "WEBP") {
    return ".webp";
  }
  // PDF: %PDF-
  if (buf.subarray(0, 5).toString("ascii") === "%PDF-") return ".pdf";
  return null;
}

export class ControladorPosVenda {
  private extrairIp(req: Request): string {
    const fwd = req.headers["x-forwarded-for"];
    const bruto = Array.isArray(fwd) ? fwd[0] : typeof fwd === "string" ? fwd.split(",")[0] : req.ip || "";
    return bruto.replace(/^::ffff:/, "").trim() || "127.0.0.1";
  }

  private tratarErro(res: Response, erro: unknown, padrao: string): void {
    if (erro instanceof ErroNegocioPosVenda) {
      res.status(erro.statusCode).json({ sucesso: false, erro: { mensagem: erro.message } });
      return;
    }
    console.error("[ControladorPosVenda]", erro);
    res.status(500).json({ sucesso: false, erro: { mensagem: padrao } });
  }

  public async criarManifestacaoPublica(req: Request, res: Response): Promise<void> {
    try {
      const dados = await posVendaService.criarManifestacaoPublica(req.body, this.extrairIp(req));
      res.status(201).json({
        sucesso: true,
        mensagem: `Manifestação registrada com sucesso! Protocolo ${dados.protocolo}.`,
        dados,
      });
    } catch (erro) {
      this.tratarErro(res, erro, "Não foi possível registrar sua manifestação.");
    }
  }

  public async consultarProtocoloPublico(req: Request, res: Response): Promise<void> {
    try {
      const protocolo = String(req.params.protocolo || "");
      const dados = await posVendaService.consultarProtocoloPublico(protocolo);
      res.json({ sucesso: true, dados });
    } catch (erro) {
      this.tratarErro(res, erro, "Erro ao consultar protocolo.");
    }
  }

  public async uploadAnexoPublico(req: Request, res: Response): Promise<void> {
    try {
      const contentType = req.headers["content-type"] || "";
      if (!contentType.includes("multipart/form-data")) {
        res.status(400).json({ sucesso: false, erro: { mensagem: "Envie o arquivo em multipart/form-data." } });
        return;
      }

      const resultado = await new Promise<{ caminho: string }>((resolve, reject) => {
        const bb = Busboy({ headers: req.headers, limits: { files: 1, fileSize: MAX_BYTES_ANEXO } });
        let recebeuArquivo = false;
        let erroLimite = false;
        const chunks: Buffer[] = [];

        bb.on("file", (_campo, file) => {
          recebeuArquivo = true;
          file.on("data", (d: Buffer) => chunks.push(d));
          file.on("limit", () => {
            erroLimite = true;
          });
        });

        bb.on("finish", () => {
          if (!recebeuArquivo) return reject(new ErroNegocioPosVenda("Nenhum arquivo enviado."));
          if (erroLimite) return reject(new ErroNegocioPosVenda("Arquivo excede o limite de 5 MB."));
          const buffer = Buffer.concat(chunks);
          const ext = detectarExtensaoMagicBytes(buffer);
          if (!ext) {
            return reject(
              new ErroNegocioPosVenda("Formato inválido. Envie apenas imagem (PNG, JPG, WebP) ou PDF.")
            );
          }

          const dir = path.resolve(process.cwd(), "uploads", "pos-venda");
          fs.mkdirSync(dir, { recursive: true });
          const nomeArquivo = `anexo-${crypto.randomUUID()}${ext}`;
          fs.writeFileSync(path.join(dir, nomeArquivo), buffer);
          resolve({ caminho: `/uploads/pos-venda/${nomeArquivo}` });
        });

        bb.on("error", (err) => reject(err));
        req.pipe(bb);
      });

      res.status(201).json({ sucesso: true, dados: resultado });
    } catch (erro) {
      this.tratarErro(res, erro, "Falha ao enviar anexo.");
    }
  }

  public async dashboardAdmin(req: Request, res: Response): Promise<void> {
    try {
      const dados = await posVendaService.obterDashboardAdmin({
        dias: req.query.dias ? Number(req.query.dias) : 30,
        tipo: typeof req.query.tipo === "string" ? req.query.tipo : undefined,
        categoria: typeof req.query.categoria === "string" ? req.query.categoria : undefined,
        status: typeof req.query.status === "string" ? req.query.status : undefined,
      });
      res.json({ sucesso: true, dados });
    } catch (erro) {
      this.tratarErro(res, erro, "Erro ao carregar dashboard de pós-venda.");
    }
  }

  public async listarAdmin(req: Request, res: Response): Promise<void> {
    try {
      const dados = await posVendaService.listarAdmin({
        busca: typeof req.query.busca === "string" ? req.query.busca : undefined,
        status: typeof req.query.status === "string" ? req.query.status : undefined,
        tipo: typeof req.query.tipo === "string" ? req.query.tipo : undefined,
        categoria: typeof req.query.categoria === "string" ? req.query.categoria : undefined,
      });
      res.json({ sucesso: true, dados });
    } catch (erro) {
      this.tratarErro(res, erro, "Erro ao listar manifestações de pós-venda.");
    }
  }

  public async atualizarStatusAdmin(req: Request, res: Response): Promise<void> {
    try {
      const id = Number(req.params.id);
      if (!Number.isInteger(id) || id <= 0) {
        res.status(400).json({ sucesso: false, erro: { mensagem: "ID inválido." } });
        return;
      }
      const dados = await posVendaService.atualizarStatusAdmin(id, String(req.body?.status || ""));
      res.json({ sucesso: true, mensagem: "Status atualizado!", dados });
    } catch (erro) {
      this.tratarErro(res, erro, "Erro ao atualizar status.");
    }
  }

  public async responderAdmin(req: Request, res: Response): Promise<void> {
    try {
      const id = Number(req.params.id);
      if (!Number.isInteger(id) || id <= 0) {
        res.status(400).json({ sucesso: false, erro: { mensagem: "ID inválido." } });
        return;
      }
      const userReq = (req as unknown as { usuario?: { id?: number; nome?: string } }).usuario || {};
      const dados = await posVendaService.responderManifestacaoAdmin(id, req.body, userReq);
      res.json({
        sucesso: true,
        mensagem: "Resposta oficial registrada e status de SLA atualizado!",
        dados,
      });
    } catch (erro) {
      this.tratarErro(res, erro, "Erro ao registrar resposta.");
    }
  }

  public async excluirAdmin(req: Request, res: Response): Promise<void> {
    try {
      const id = Number(req.params.id);
      if (!Number.isInteger(id) || id <= 0) {
        res.status(400).json({ sucesso: false, erro: { mensagem: "ID inválido." } });
        return;
      }
      await posVendaService.excluirManifestacaoAdmin(id);
      res.json({ sucesso: true, mensagem: "Manifestação removida." });
    } catch (erro) {
      this.tratarErro(res, erro, "Erro ao excluir manifestação.");
    }
  }

  public async listarFeriadosAdmin(_req: Request, res: Response): Promise<void> {
    try {
      const dados = await posVendaService.listarFeriados();
      res.json({ sucesso: true, dados });
    } catch (erro) {
      this.tratarErro(res, erro, "Erro ao listar feriados SLA.");
    }
  }

  public async criarFeriadoAdmin(req: Request, res: Response): Promise<void> {
    try {
      const dados = await posVendaService.criarFeriado(req.body);
      res.status(201).json({ sucesso: true, mensagem: "Feriado SLA salvo!", dados });
    } catch (erro) {
      this.tratarErro(res, erro, "Erro ao salvar feriado.");
    }
  }

  public async excluirFeriadoAdmin(req: Request, res: Response): Promise<void> {
    try {
      const id = Number(req.params.id);
      if (!Number.isInteger(id) || id <= 0) {
        res.status(400).json({ sucesso: false, erro: { mensagem: "ID inválido." } });
        return;
      }
      await posVendaService.excluirFeriado(id);
      res.json({ sucesso: true, mensagem: "Feriado removido." });
    } catch (erro) {
      this.tratarErro(res, erro, "Erro ao excluir feriado.");
    }
  }
}

export const controladorPosVenda = new ControladorPosVenda();
