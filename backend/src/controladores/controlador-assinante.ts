import { Request, Response } from "express";
import { z } from "zod";
import { servicoAssinante } from "../servicos/servico-assinante";

const schemaDocumento = z.object({
  cpfCnpj: z.string().min(11, "Informe um CPF ou CNPJ válido.").max(20),
});

const schemaChamado = z.object({
  cpfCnpj: z.string().min(11).max(20),
  nomeAssinante: z.string().min(2).max(180),
  contatoWhatsapp: z.string().max(30).optional(),
  tipo: z.enum(["reparo", "ouvidoria", "desbloqueio", "financeiro"]),
  categoria: z.string().min(3).max(120),
  descricao: z.string().min(8, "Descreva brevemente sua solicitação (mínimo 8 caracteres).").max(2000),
  prioridade: z.enum(["normal", "alta", "urgente"]).optional(),
});

export class ControladorAssinante {
  public async acessoRapido(req: Request, res: Response): Promise<void> {
    const parsed = schemaDocumento.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        sucesso: false,
        erro: { codigo: "CPF_CNPJ_INVALIDO", mensagem: "Informe um CPF (11 dígitos) ou CNPJ (14 dígitos) válido." },
      });
      return;
    }

    const painel = await servicoAssinante.consultarPainelPorDocumento(parsed.data.cpfCnpj, true);
    if (!painel) {
      res.status(404).json({
        sucesso: false,
        erro: {
          codigo: "ASSINANTE_NAO_ENCONTRADO",
          mensagem:
            "Não localizamos faturas ativas para este CPF/CNPJ. Para testar a demonstração local, utilize o CPF 111.222.333-44 ou fale no WhatsApp (66) 9 8413-0316.",
        },
      });
      return;
    }

    res.json({ sucesso: true, dados: painel });
  }

  public async loginAssinante(req: Request, res: Response): Promise<void> {
    const parsed = schemaDocumento.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        sucesso: false,
        erro: { codigo: "CPF_CNPJ_INVALIDO", mensagem: "Informe um CPF ou CNPJ válido para acessar a Minha Intervia." },
      });
      return;
    }

    const painel = await servicoAssinante.consultarPainelPorDocumento(parsed.data.cpfCnpj, false);
    if (!painel) {
      res.status(404).json({
        sucesso: false,
        erro: {
          codigo: "ASSINANTE_NAO_ENCONTRADO",
          mensagem:
            "CPF/CNPJ não localizado na base de assinantes. Para testar localmente, utilize o CPF 111.222.333-44.",
        },
      });
      return;
    }

    res.json({ sucesso: true, dados: painel });
  }

  public async abrirChamado(req: Request, res: Response): Promise<void> {
    const parsed = schemaChamado.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        sucesso: false,
        erro: {
          codigo: "DADOS_INVALIDOS",
          mensagem: parsed.error.issues[0]?.message || "Preencha todos os campos obrigatórios.",
        },
      });
      return;
    }

    const ipOrigem =
      (typeof req.headers["x-forwarded-for"] === "string"
        ? req.headers["x-forwarded-for"].split(",")[0].trim()
        : req.ip) || "127.0.0.1";
    const userAgent = typeof req.headers["user-agent"] === "string" ? req.headers["user-agent"] : undefined;

    const chamado = await servicoAssinante.abrirChamadoAuditado({
      ...parsed.data,
      ipOrigem,
      userAgent,
    });

    res.status(201).json({
      sucesso: true,
      dados: chamado,
      mensagem: `Solicitação registrada com sucesso e gravada na auditoria! Protocolo oficial: ${chamado.protocolo}.`,
    });
  }

  public async consultarProtocolo(req: Request, res: Response): Promise<void> {
    const protocolo = String(req.params.protocolo || "").trim();
    if (!protocolo) {
      res.status(400).json({
        sucesso: false,
        erro: { codigo: "PROTOCOLO_OBRIGATORIO", mensagem: "Informe o número do protocolo." },
      });
      return;
    }

    const chamado = await servicoAssinante.consultarChamadoPorProtocolo(protocolo);
    if (!chamado) {
      res.status(404).json({
        sucesso: false,
        erro: { codigo: "PROTOCOLO_NAO_ENCONTRADO", mensagem: "Protocolo não localizado." },
      });
      return;
    }

    res.json({ sucesso: true, dados: chamado });
  }

  public async baixarPdfFatura(req: Request, res: Response): Promise<void> {
    const codigoFatura = String(req.params.codigoFatura || "").trim();
    if (!codigoFatura) {
      res.status(400).json({
        sucesso: false,
        erro: { codigo: "CODIGO_OBRIGATORIO", mensagem: "Código da fatura não informado." },
      });
      return;
    }

    const pdf = await servicoAssinante.gerarPdfFatura(codigoFatura);
    if (!pdf) {
      res.status(404).json({
        sucesso: false,
        erro: { codigo: "FATURA_NAO_ENCONTRADA", mensagem: "Fatura não localizada." },
      });
      return;
    }

    const modoDownload = req.query.download === "1" || req.query.download === "true";
    res.setHeader("Content-Type", "application/pdf");
    res.setHeader(
      "Content-Disposition",
      `${modoDownload ? "attachment" : "inline"}; filename="${pdf.nomeArquivo}"`
    );
    res.setHeader("X-Frame-Options", "SAMEORIGIN");
    res.setHeader("Content-Security-Policy", "frame-ancestors 'self' http://localhost:3000 https://homologacaointervia.online https://intervia.net.br");
    res.setHeader("Cache-Control", "no-store");
    res.send(pdf.buffer);
  }
}

export const controladorAssinante = new ControladorAssinante();
