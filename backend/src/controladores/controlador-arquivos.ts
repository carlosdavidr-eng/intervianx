import { Request, Response } from "express";
import busboy from "busboy";
import path from "path";
import fs from "fs";
import { ambiente } from "../configuracoes/ambiente";

/**
 * Valida a assinatura binária (magic bytes) do arquivo gravado para impedir
 * falsificação de extensão/MIME (CWE-434).
 */
function validarMagicBytesArquivo(caminho: string, extensao: string): boolean {
  try {
    const fd = fs.openSync(caminho, "r");
    const buf = Buffer.alloc(16);
    const bytesLidos = fs.readSync(fd, buf, 0, 16, 0);
    fs.closeSync(fd);
    if (bytesLidos < 4) return false;

    const hex = buf.subarray(0, bytesLidos).toString("hex");
    const ascii = buf.subarray(0, bytesLidos).toString("ascii");

    switch (extensao) {
      case ".jpg":
      case ".jpeg":
        return buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff;
      case ".png":
        return hex.startsWith("89504e470d0a1a0a");
      case ".webp":
        return ascii.startsWith("RIFF") && ascii.slice(8, 12) === "WEBP";
      case ".gif":
        return ascii.startsWith("GIF87a") || ascii.startsWith("GIF89a");
      case ".pdf":
        return ascii.startsWith("%PDF-");
      case ".mp4":
      case ".mov":
      case ".m4v": {
        const box = ascii.slice(4, 8);
        return box === "ftyp" || box === "moov" || box === "mdat" || box === "wide" || box === "free";
      }
      case ".webm":
        return hex.startsWith("1a45dfa3");
      case ".doc":
        return hex.startsWith("d0cf11e0");
      case ".docx":
        return hex.startsWith("504b0304") || hex.startsWith("504b0506");
      default:
        return false;
    }
  } catch {
    return false;
  }
}

const diretorioUpload = path.join(__dirname, "..", "..", "uploads");

if (!fs.existsSync(diretorioUpload)) {
  fs.mkdirSync(diretorioUpload, { recursive: true });
}

const extensoesVideoPermitidas = new Set([".mp4", ".mov", ".webm", ".m4v"]);
const extensoesPermitidas = new Set([
  ".jpg",
  ".jpeg",
  ".png",
  ".webp",
  ".gif",
  ".mp4",
  ".mov",
  ".webm",
  ".m4v",
  ".pdf",
  ".doc",
  ".docx",
]);
const tiposMimePermitidos = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/gif",
  "video/mp4",
  "video/quicktime",
  "video/webm",
  "video/x-m4v",
  "application/pdf",
  "application/msword",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
]);

export const controladorArquivos = {
  async upload(requisicao: Request, resposta: Response): Promise<void> {
    if (!requisicao.headers["content-type"] || !requisicao.headers["content-type"].includes("multipart/form-data")) {
      resposta.status(400).json({
        sucesso: false,
        erro: { codigo: "CONTENT_TYPE_INVALIDO", mensagem: "Requisição deve ser multipart/form-data." },
      });
      return;
    }

    try {
      const bb = busboy({
        headers: requisicao.headers,
        limits: {
          fileSize: 100 * 1024 * 1024, // 100MB máximo (suporta vídeos Reels/MP4)
          files: 1,
        },
      });

      let arquivoEnviado = false;
      let erroOcorrido = false;
      let infoArquivo: {
        nomeOriginal: string;
        nomeArmazenado: string;
        tamanho: number;
        url: string;
        largura?: number | null;
        altura?: number | null;
        proporcao?: number | null;
        elegivelDiscover?: boolean;
        alertaDiscover?: string | null;
      } | null = null;

      const promessasArquivos: Promise<void>[] = [];

      bb.on("file", (_nomeCampo, stream, info) => {
        const { filename, mimeType } = info;
        const nomeOriginalSeguro = filename ?? "";
        const extensao = path.extname(nomeOriginalSeguro).toLowerCase();
        const tipoMime = (mimeType ?? "").toLowerCase();

        const mimeValido =
          tiposMimePermitidos.has(tipoMime) ||
          (tipoMime === "application/octet-stream" && extensoesVideoPermitidas.has(extensao));

        if (!extensoesPermitidas.has(extensao) || !mimeValido) {
          erroOcorrido = true;
          stream.resume(); // Descarta o stream
          resposta.status(400).json({
            sucesso: false,
            erro: {
              codigo: "TIPO_INVALIDO",
              mensagem: "Tipo de arquivo não permitido. Use imagens (JPG, PNG, WebP, GIF), vídeos (MP4, MOV, WebM) ou documentos (PDF, DOC, DOCX).",
            },
          });
          return;
        }

        arquivoEnviado = true;
        const nomeArmazenado = `${Date.now()}-${Math.round(Math.random() * 1e9)}${extensao}`;
        const caminhoDestino = path.join(diretorioUpload, nomeArmazenado);
        const writeStream = fs.createWriteStream(caminhoDestino);

        let bytesRecebidos = 0;
        stream.on("data", (chunk: Buffer) => {
          bytesRecebidos += chunk.length;
        });

        const promessaEscrita = new Promise<void>((resolve, reject) => {
          writeStream.on("finish", () => {
            if (!validarMagicBytesArquivo(caminhoDestino, extensao)) {
              if (fs.existsSync(caminhoDestino)) {
                fs.unlinkSync(caminhoDestino);
              }
              reject(new Error("MAGIC_BYTES_INVALIDO"));
              return;
            }

            infoArquivo = {
              nomeOriginal: nomeOriginalSeguro,
              nomeArmazenado,
              tamanho: bytesRecebidos,
              url: `/uploads/${nomeArmazenado}`,
            };
            resolve();
          });

          writeStream.on("error", (err) => {
            reject(err);
          });
        });

        promessasArquivos.push(promessaEscrita);
        stream.pipe(writeStream);

        stream.on("limit", () => {
          erroOcorrido = true;
          if (fs.existsSync(caminhoDestino)) {
            fs.unlinkSync(caminhoDestino);
          }
          resposta.status(413).json({
            sucesso: false,
            erro: { codigo: "ARQUIVO_MUITO_GRANDE", mensagem: "O arquivo excede o limite máximo permitido de 100MB." },
          });
        });
      });

      bb.on("error", (err: any) => {
        if (!erroOcorrido) {
          erroOcorrido = true;
          resposta.status(500).json({
            sucesso: false,
            erro: {
              codigo: "ERRO_UPLOAD",
              mensagem: ambiente === "producao" ? "Erro durante o upload." : err?.message || "Erro durante o upload.",
            },
          });
        }
      });

      bb.on("finish", async () => {
        if (erroOcorrido) return;

        try {
          await Promise.all(promessasArquivos);
        } catch (err: any) {
          if (!erroOcorrido) {
            if (err?.message === "MAGIC_BYTES_INVALIDO") {
              resposta.status(400).json({
                sucesso: false,
                erro: {
                  codigo: "ARQUIVO_INVALIDO",
                  mensagem: "O conteúdo do arquivo não corresponde à extensão declarada.",
                },
              });
              return;
            }
            resposta.status(500).json({
              sucesso: false,
              erro: {
                codigo: "ERRO_GRAVACAO",
                mensagem: ambiente === "producao" ? "Erro ao salvar arquivo em disco." : err?.message || "Erro ao salvar arquivo em disco.",
              },
            });
          }
          return;
        }

        if (!arquivoEnviado || !infoArquivo) {
          resposta.status(400).json({
            sucesso: false,
            erro: { codigo: "ARQUIVO_OBRIGATORIO", mensagem: "Nenhum arquivo enviado." },
          });
          return;
        }

        resposta.status(201).json({
          sucesso: true,
          dados: infoArquivo,
          mensagem: "Arquivo enviado com sucesso.",
        });
      });

      requisicao.pipe(bb);
    } catch (err: any) {
      resposta.status(500).json({
        sucesso: false,
        erro: {
          codigo: "ERRO_UPLOAD",
          mensagem: ambiente === "producao" ? "Erro ao processar o envio do arquivo." : err.message,
        },
      });
    }
  },

  async excluir(requisicao: Request, resposta: Response): Promise<void> {
    const nomeParam = requisicao.params.nome;
    if (!nomeParam || typeof nomeParam !== "string") {
      resposta.status(400).json({
        sucesso: false,
        erro: { codigo: "PARAMETRO_INVALIDO", mensagem: "Nome do arquivo não fornecido." },
      });
      return;
    }

    // Prevenção rigorosa de Path Traversal (CWE-22 / CWE-73)
    const nomeHigienizado = path.basename(nomeParam);
    const caminhoResolvido = path.resolve(diretorioUpload, nomeHigienizado);
    const diretorioUploadResolvido = path.resolve(diretorioUpload);

    if (!caminhoResolvido.startsWith(diretorioUploadResolvido + path.sep)) {
      resposta.status(400).json({
        sucesso: false,
        erro: { codigo: "CAMINHO_INVALIDO", mensagem: "Acesso negado ao caminho especificado." },
      });
      return;
    }

    if (!fs.existsSync(caminhoResolvido)) {
      resposta.status(404).json({
        sucesso: false,
        erro: { codigo: "NAO_ENCONTRADO", mensagem: "Arquivo não encontrado." },
      });
      return;
    }

    fs.unlinkSync(caminhoResolvido);

    resposta.json({
      sucesso: true,
      mensagem: "Arquivo excluído com sucesso.",
    });
  },
};