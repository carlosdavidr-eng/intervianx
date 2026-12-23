import { Request, Response } from "express";
import { prisma } from "../infraestrutura/banco-de-dados/conexao";
import { anonimizarIp, gerarHashTermo } from "../utilitarios/lgpd";
import { formatarDataHoraBrasil } from "../utilitarios/data-hora";

export class ControladorConsentimento {
  /**
   * Registra log de consentimento (opt-in de cookies, formulários, termos)
   */
  async registrar(requisicao: Request, resposta: Response): Promise<Response> {
    const {
      identificadorTitular,
      tipoConsentimento,
      versaoPolitica,
      termoTexto,
      preferenciasCookies,
      canal,
    } = requisicao.body;

    if (!tipoConsentimento) {
      return resposta.status(400).json({
        sucesso: false,
        erro: {
          codigo: "DADOS_INCOMPLETOS",
          mensagem: "O tipo de consentimento é obrigatório.",
        },
      });
    }

    // Anonimiza o IP recebido nos headers ou conexão
    const ipOrigem =
      (requisicao.headers["x-forwarded-for"] as string) ||
      requisicao.socket.remoteAddress ||
      "127.0.0.1";
    const ipAnonimizado = anonimizarIp(ipOrigem);

    const userAgent = requisicao.headers["user-agent"] || "Desconhecido";

    // Calcula o hash probatório do termo aceito
    const hashTermo = termoTexto
      ? gerarHashTermo(termoTexto)
      : gerarHashTermo(`CONTRATO_PADRAO_V_${versaoPolitica || "1.0"}`);

    const log = await prisma.logConsentimento.create({
      data: {
        identificadorTitular: identificadorTitular || `anonimo_${Date.now()}`,
        tipoConsentimento,
        versaoPolitica: versaoPolitica || "1.0",
        hashTermoAceito: hashTermo,
        preferenciasCookies: preferenciasCookies
          ? typeof preferenciasCookies === "string"
            ? preferenciasCookies
            : JSON.stringify(preferenciasCookies)
          : null,
        ipAnonimizado,
        userAgent: userAgent.slice(0, 255),
        canal: canal || "PORTAL_WEB",
      },
    });

    return resposta.status(201).json({
      sucesso: true,
      mensagem: "Consentimento registrado com sucesso em conformidade com a LGPD.",
      dados: {
        id: log.id,
        hashTermoAceito: log.hashTermoAceito,
        dataHoraRegistrada: formatarDataHoraBrasil(log.dataHoraBrasil),
      },
    });
  }

  /**
   * Lista logs de consentimento para auditoria no painel administrativo
   */
  async listarAdmin(requisicao: Request, resposta: Response): Promise<Response> {
    const limite = parseInt(requisicao.query.limite as string, 10) || 50;
    const pagina = parseInt(requisicao.query.pagina as string, 10) || 1;
    const pular = (pagina - 1) * limite;

    const [total, logs] = await Promise.all([
      prisma.logConsentimento.count(),
      prisma.logConsentimento.findMany({
        take: limite,
        skip: pular,
        orderBy: { dataHoraBrasil: "desc" },
      }),
    ]);

    const formatados = logs.map((l) => ({
      ...l,
      dataHoraBrasilFormatada: formatarDataHoraBrasil(l.dataHoraBrasil),
    }));

    return resposta.json({
      sucesso: true,
      dados: {
        total,
        pagina,
        totalPaginas: Math.ceil(total / limite),
        logs: formatados,
      },
    });
  }
}

export const controladorConsentimento = new ControladorConsentimento();
