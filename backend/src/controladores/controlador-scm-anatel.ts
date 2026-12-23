import { Request, Response } from "express";
import busboy from "busboy";
import fs from "fs";
import path from "path";
import { ErroNegocioScmAnatel, scmAnatelService } from "../servicos/institucional/ScmAnatelService";

const LIMITE_PDF_BYTES = 50 * 1024 * 1024; // 50 MB

export class ControladorScmAnatel {
  private tratarErro(res: Response, erro: unknown, padrao: string): void {
    if (erro instanceof ErroNegocioScmAnatel) {
      res.status(erro.statusCode).json({ sucesso: false, erro: { mensagem: erro.message } });
      return;
    }
    console.error("[ControladorScmAnatel]", erro);
    res.status(500).json({ sucesso: false, erro: { mensagem: padrao } });
  }

  public async obterPublico(_req: Request, res: Response): Promise<void> {
    try {
      const dados = await scmAnatelService.obterPublico();
      res.json({ sucesso: true, dados });
    } catch (erro) {
      this.tratarErro(res, erro, "Erro ao carregar dados regulatórios SCM/Anatel.");
    }
  }

  public async obterAdmin(_req: Request, res: Response): Promise<void> {
    try {
      const dados = await scmAnatelService.obterAdmin();
      res.json({ sucesso: true, dados });
    } catch (erro) {
      this.tratarErro(res, erro, "Erro ao carregar painel SCM/Anatel.");
    }
  }

  public async salvar(req: Request, res: Response): Promise<void> {
    try {
      const dados = await scmAnatelService.salvar(req.body);
      res.json({ sucesso: true, mensagem: "Dados regulatórios SCM/Anatel salvos com sucesso!", dados });
    } catch (erro) {
      this.tratarErro(res, erro, "Erro ao salvar dados SCM/Anatel.");
    }
  }

  public async alternarStatus(_req: Request, res: Response): Promise<void> {
    try {
      const dados = await scmAnatelService.alternarStatus();
      res.json({ sucesso: true, mensagem: "Status SCM/Anatel atualizado.", dados });
    } catch (erro) {
      this.tratarErro(res, erro, "Erro ao alternar status SCM/Anatel.");
    }
  }

  public async criarDocumento(req: Request, res: Response): Promise<void> {
    try {
      const dados = await scmAnatelService.criarDocumento(req.body);
      res.status(201).json({ sucesso: true, mensagem: "Documento cadastrado com sucesso!", dados });
    } catch (erro) {
      this.tratarErro(res, erro, "Erro ao cadastrar documento.");
    }
  }

  public async atualizarDocumento(req: Request, res: Response): Promise<void> {
    try {
      const id = Number(req.params.id);
      if (!Number.isInteger(id) || id <= 0) {
        res.status(400).json({ sucesso: false, erro: { mensagem: "ID inválido." } });
        return;
      }
      const dados = await scmAnatelService.atualizarDocumento(id, req.body);
      res.json({ sucesso: true, mensagem: "Documento atualizado com sucesso!", dados });
    } catch (erro) {
      this.tratarErro(res, erro, "Erro ao atualizar documento.");
    }
  }

  public async alternarStatusDocumento(req: Request, res: Response): Promise<void> {
    try {
      const id = Number(req.params.id);
      if (!Number.isInteger(id) || id <= 0) {
        res.status(400).json({ sucesso: false, erro: { mensagem: "ID inválido." } });
        return;
      }
      const dados = await scmAnatelService.alternarStatusDocumento(id);
      res.json({ sucesso: true, dados });
    } catch (erro) {
      this.tratarErro(res, erro, "Erro ao alterar status do documento.");
    }
  }

  public async excluirDocumento(req: Request, res: Response): Promise<void> {
    try {
      const id = Number(req.params.id);
      if (!Number.isInteger(id) || id <= 0) {
        res.status(400).json({ sucesso: false, erro: { mensagem: "ID inválido." } });
        return;
      }
      await scmAnatelService.excluirDocumento(id);
      res.json({ sucesso: true, mensagem: "Documento excluído com sucesso." });
    } catch (erro) {
      this.tratarErro(res, erro, "Erro ao excluir documento.");
    }
  }

  public async uploadPdf(req: Request, res: Response): Promise<void> {
    const contentType = String(req.headers["content-type"] || "").toLowerCase();

    // Suporte principal: multipart/form-data via streaming Busboy (até 50 MB)
    if (contentType.includes("multipart/form-data")) {
      await this.uploadPdfMultipart(req, res);
      return;
    }

    // Compatibilidade retroativa: JSON base64
    try {
      const dados = await scmAnatelService.uploadPdfBase64(req.body);
      res.status(201).json({ sucesso: true, dados });
    } catch (erro) {
      this.tratarErro(res, erro, "Erro ao enviar PDF.");
    }
  }

  private async uploadPdfMultipart(req: Request, res: Response): Promise<void> {
    await new Promise<void>((resolve) => {
      const bb = busboy({
        headers: req.headers,
        limits: {
          fileSize: LIMITE_PDF_BYTES,
          files: 1,
        },
      });

      let respondido = false;
      let arquivoRecebido = false;
      let resultado: {
        caminho: string;
        nomeArquivo: string;
        mimeType: string;
        tamanhoBytes: number;
      } | null = null;
      const promessas: Promise<void>[] = [];

      const responderErro = (status: number, mensagem: string) => {
        if (respondido) return;
        respondido = true;
        res.status(status).json({ sucesso: false, erro: { mensagem } });
        resolve();
      };

      bb.on("file", (_campo, stream, info) => {
        const nomeOriginal = info.filename || "documento.pdf";
        const extensao = path.extname(nomeOriginal).toLowerCase();
        const mime = (info.mimeType || "").toLowerCase();

        if (extensao !== ".pdf" || mime !== "application/pdf") {
          stream.resume();
          responderErro(400, "Apenas arquivos PDF (.pdf com MIME application/pdf) são permitidos.");
          return;
        }

        arquivoRecebido = true;
        fs.mkdirSync(scmAnatelService.dirUploadsDocs, { recursive: true });
        const nomeSeguro = scmAnatelService.gerarNomeArquivoPdfSeguro(nomeOriginal);
        const caminhoDestino = path.resolve(scmAnatelService.dirUploadsDocs, nomeSeguro);

        if (!caminhoDestino.startsWith(scmAnatelService.dirUploadsDocs + path.sep)) {
          stream.resume();
          responderErro(400, "Nome de arquivo inválido.");
          return;
        }

        const writeStream = fs.createWriteStream(caminhoDestino);
        let bytesRecebidos = 0;
        let limiteExcedido = false;

        stream.on("data", (chunk: Buffer) => {
          bytesRecebidos += chunk.length;
        });

        stream.on("limit", () => {
          limiteExcedido = true;
          writeStream.destroy();
          if (fs.existsSync(caminhoDestino)) {
            try {
              fs.unlinkSync(caminhoDestino);
            } catch {}
          }
          responderErro(413, "O arquivo PDF excede o limite máximo permitido de 50 MB.");
        });

        const promessa = new Promise<void>((resEscrita, rejEscrita) => {
          writeStream.on("finish", () => {
            if (limiteExcedido) {
              resEscrita();
              return;
            }
            if (bytesRecebidos < 16 || !scmAnatelService.validarMagicBytesPdfArquivo(caminhoDestino)) {
              if (fs.existsSync(caminhoDestino)) {
                try {
                  fs.unlinkSync(caminhoDestino);
                } catch {}
              }
              rejEscrita(new ErroNegocioScmAnatel("Arquivo rejeitado: apenas documentos PDF reais (%PDF-) são permitidos.", 400));
              return;
            }
            resultado = {
              caminho: `/uploads/scm-anatel/${nomeSeguro}`,
              nomeArquivo: nomeSeguro,
              mimeType: "application/pdf",
              tamanhoBytes: bytesRecebidos,
            };
            resEscrita();
          });
          writeStream.on("error", (err) => {
            if (fs.existsSync(caminhoDestino)) {
              try {
                fs.unlinkSync(caminhoDestino);
              } catch {}
            }
            rejEscrita(err);
          });
        });

        promessas.push(promessa);
        stream.pipe(writeStream);
      });

      bb.on("error", () => {
        responderErro(500, "Erro ao processar o envio do arquivo PDF.");
      });

      bb.on("finish", async () => {
        if (respondido) return;
        try {
          await Promise.all(promessas);
        } catch (erro) {
          if (!respondido) {
            respondido = true;
            this.tratarErro(res, erro, "Erro ao validar o arquivo PDF.");
            resolve();
          }
          return;
        }

        if (!arquivoRecebido || !resultado) {
          responderErro(400, "Nenhum arquivo PDF enviado.");
          return;
        }

        respondido = true;
        res.status(201).json({ sucesso: true, dados: resultado });
        resolve();
      });

      req.pipe(bb);
    });
  }
}

export const controladorScmAnatel = new ControladorScmAnatel();
