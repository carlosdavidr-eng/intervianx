import crypto from "crypto";
import { Request, Response } from "express";
import { z } from "zod";
import { servicoCobertura } from "../servicos/servico-cobertura";

const esquemaAreaCobertura = z.object({
  cidade: z.string().min(2).max(120).default("Barra do Garças"),
  uf: z.string().length(2).default("MT"),
  bairro: z.string().min(2).max(150),
  cepInicio: z.string().min(8).max(9),
  cepFim: z.string().min(8).max(9),
  statusViabilidade: z.enum(["disponivel", "em_expansao", "sob_consulta_b2b"]).default("disponivel"),
  velocidadeMaximaMbps: z.coerce.number().int().min(50).max(10000).default(1000),
  tecnologia: z.string().min(2).max(40).default("FTTH"),
  observacoes: z.string().max(1000).optional().nullable(),
  ativo: z.boolean().optional().default(true),
});

const esquemaInteresse = z.object({
  nome: z.string().min(2).max(120),
  whatsapp: z.string().min(8).max(40),
  email: z.string().email().optional().or(z.literal("")),
  cep: z.string().min(8).max(9),
  bairro: z.string().max(150).optional(),
  cidade: z.string().max(120).optional(),
  tipoCliente: z.enum(["PF", "PJ"]).optional().default("PF"),
});

export class ControladorCobertura {
  public async consultarCep(req: Request, res: Response): Promise<void> {
    const cep = String(req.query.cep || req.params.cep || "").trim();
    if (!cep || servicoCobertura.normalizarCep(cep).length !== 8) {
      res.status(400).json({
        sucesso: false,
        erro: { codigo: "CEP_INVALIDO", mensagem: "Informe um CEP válido com 8 dígitos." },
      });
      return;
    }

    const resultado = await servicoCobertura.verificarViabilidade(cep);
    res.json({ sucesso: true, dados: resultado, mensagem: resultado.mensagem });
  }

  public async listarBairros(_req: Request, res: Response): Promise<void> {
    const bairros = await servicoCobertura.listarBairrosAtendidos();
    res.json({ sucesso: true, dados: bairros });
  }

  public async registrarInteresse(req: Request, res: Response): Promise<void> {
    const parsed = esquemaInteresse.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        sucesso: false,
        erro: {
          codigo: "VALIDACAO_FALHOU",
          mensagem: "Verifique os dados informados para o cadastro de interesse.",
          detalhes: parsed.error.issues,
        },
      });
      return;
    }

    const dados = await servicoCobertura.registrarInteresseExpansao({
      ...parsed.data,
      email: parsed.data.email || undefined,
    });
    res.status(201).json({
      sucesso: true,
      dados,
      mensagem: "Interesse registrado com sucesso! Avisaremos assim que a Fibra Intervia chegar ao seu CEP.",
    });
  }

  public async statusRede(_req: Request, res: Response): Promise<void> {
    const status = await servicoCobertura.obterStatusRede();
    res.json({ sucesso: true, dados: status });
  }

  public async speedtestDownload(req: Request, res: Response): Promise<void> {
    const tamanhoSolicitadoKb = Number(req.query.tamanhoKb || 5120);
    const tamanhoKb = Math.min(51200, Math.max(128, Number.isFinite(tamanhoSolicitadoKb) ? Math.floor(tamanhoSolicitadoKb) : 5120));
    const totalBytes = tamanhoKb * 1024;
    // Dados pseudoaleatórios incompressíveis para impedir distorção por gzip/brotli
    const bloco = crypto.randomBytes(64 * 1024);

    res.setHeader("Content-Type", "application/octet-stream");
    res.setHeader("Content-Length", String(totalBytes));
    res.setHeader("Content-Encoding", "identity");
    res.setHeader("X-Accel-Buffering", "no");
    res.setHeader("Cache-Control", "no-store, no-cache, must-revalidate, proxy-revalidate");
    res.setHeader("Pragma", "no-cache");
    res.setHeader("X-Speedtest-Size-KB", String(tamanhoKb));

    let restante = totalBytes;
    while (restante > 0) {
      const enviar = restante >= bloco.length ? bloco : bloco.subarray(0, restante);
      if (!res.write(enviar)) {
        await new Promise<void>((resolve) => res.once("drain", resolve));
      }
      restante -= enviar.length;
    }
    res.end();
  }

  public async speedtestUpload(req: Request, res: Response): Promise<void> {
    const inicio = Date.now();
    let bytesRecebidos = 0;

    if (Buffer.isBuffer(req.body)) {
      bytesRecebidos = req.body.length;
    } else if (typeof req.body === "string") {
      bytesRecebidos = Buffer.byteLength(req.body);
    } else if (req.body && typeof req.body === "object" && Object.keys(req.body).length > 0) {
      bytesRecebidos = Buffer.byteLength(JSON.stringify(req.body));
    } else {
      await new Promise<void>((resolve) => {
        req.on("data", (chunk: Buffer) => {
          bytesRecebidos += chunk.length;
        });
        req.on("end", () => resolve());
        req.on("error", () => resolve());
      });
    }

    res.setHeader("Cache-Control", "no-store");
    res.json({
      sucesso: true,
      dados: {
        bytesRecebidos,
        tamanhoKb: Number((bytesRecebidos / 1024).toFixed(1)),
        duracaoMs: Math.max(1, Date.now() - inicio),
      },
    });
  }

  public async listarAdmin(_req: Request, res: Response): Promise<void> {
    const areas = await servicoCobertura.listarAdmin();
    res.json({ sucesso: true, dados: areas });
  }

  public async criar(req: Request, res: Response): Promise<void> {
    const parsed = esquemaAreaCobertura.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        sucesso: false,
        erro: { codigo: "VALIDACAO_FALHOU", mensagem: "Dados inválidos para área de cobertura.", detalhes: parsed.error.issues },
      });
      return;
    }
    const criada = await servicoCobertura.criar(parsed.data);
    res.status(201).json({ sucesso: true, dados: criada, mensagem: "Área de cobertura cadastrada." });
  }

  public async atualizar(req: Request, res: Response): Promise<void> {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      res.status(400).json({ sucesso: false, erro: { codigo: "ID_INVALIDO", mensagem: "ID inválido." } });
      return;
    }
    const parsed = esquemaAreaCobertura.partial().safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        sucesso: false,
        erro: { codigo: "VALIDACAO_FALHOU", mensagem: "Dados inválidos.", detalhes: parsed.error.issues },
      });
      return;
    }
    const atualizada = await servicoCobertura.atualizar(id, parsed.data);
    res.json({ sucesso: true, dados: atualizada, mensagem: "Área de cobertura atualizada." });
  }

  public async excluir(req: Request, res: Response): Promise<void> {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      res.status(400).json({ sucesso: false, erro: { codigo: "ID_INVALIDO", mensagem: "ID inválido." } });
      return;
    }
    await servicoCobertura.excluir(id);
    res.json({ sucesso: true, mensagem: "Área de cobertura excluída." });
  }
}

export const controladorCobertura = new ControladorCobertura();
