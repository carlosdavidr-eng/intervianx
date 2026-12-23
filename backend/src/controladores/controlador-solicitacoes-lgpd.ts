import { Request, Response } from "express";
import { prisma } from "../infraestrutura/banco-de-dados/conexao";
import { gerarProtocoloLgpd, calcularPrazoLegal } from "../utilitarios/lgpd";
import { formatarDataBrasil, formatarDataHoraBrasil } from "../utilitarios/data-hora";
import { RequisicaoComUsuario } from "../intermediarios/autenticacao";

export class ControladorSolicitacoesLGPD {
  /**
   * Cria nova solicitação de exercício de direitos do titular (Art. 18 da LGPD)
   */
  async criar(requisicao: Request, resposta: Response): Promise<Response> {
    const { nome, email, telefone, tipoDireito, detalhes } = requisicao.body;

    if (!nome || !email || !tipoDireito || !detalhes) {
      return resposta.status(400).json({
        sucesso: false,
        erro: {
          codigo: "CAMPOS_OBRIGATORIOS",
          mensagem: "Nome, e-mail, tipo de direito e detalhes da solicitação são obrigatórios.",
        },
      });
    }

    const protocolo = gerarProtocoloLgpd();
    const prazoLimite = calcularPrazoLegal(15);

    const solicitacao = await prisma.solicitacaoTitularLGPD.create({
      data: {
        protocolo,
        nome,
        email,
        telefone: telefone || null,
        tipoDireito,
        detalhes,
        status: "RECEBIDO",
        prazoLimite,
      },
    });

    return resposta.status(201).json({
      sucesso: true,
      mensagem: "Sua solicitação de direitos do titular foi registrada com sucesso!",
      dados: {
        protocolo: solicitacao.protocolo,
        tipoDireito: solicitacao.tipoDireito,
        status: solicitacao.status,
        prazoLimiteFormatado: formatarDataBrasil(solicitacao.prazoLimite),
        criadoEmFormatado: formatarDataHoraBrasil(solicitacao.criadoEm),
        instrucoes:
          "Guarde o seu número de protocolo para acompanhar a tramitação. O parecer conclusivo será emitido pelo nosso DPO no prazo legal de até 15 dias.",
      },
    });
  }

  /**
   * Consulta pública de status por protocolo (Art. 18 LGPD)
   */
  async consultarPorProtocolo(requisicao: Request, resposta: Response): Promise<Response> {
    const protocolo = String(requisicao.params.protocolo);

    const solicitacao = await prisma.solicitacaoTitularLGPD.findUnique({
      where: { protocolo },
      select: {
        protocolo: true,
        tipoDireito: true,
        status: true,
        prazoLimite: true,
        resposta: true,
        criadoEm: true,
        dataConclusao: true,
      },
    });

    if (!solicitacao) {
      return resposta.status(404).json({
        sucesso: false,
        erro: {
          codigo: "PROTOCOLO_NAO_ENCONTRADO",
          mensagem: "Nenhuma solicitação encontrada para o número de protocolo informado.",
        },
      });
    }

    return resposta.json({
      sucesso: true,
      dados: {
        ...solicitacao,
        prazoLimiteFormatado: formatarDataBrasil(solicitacao.prazoLimite),
        criadoEmFormatado: formatarDataHoraBrasil(solicitacao.criadoEm),
        dataConclusaoFormatada: solicitacao.dataConclusao
          ? formatarDataHoraBrasil(solicitacao.dataConclusao)
          : null,
      },
    });
  }

  /**
   * Lista todas as solicitações para o painel administrativo
   */
  async listarAdmin(requisicao: Request, resposta: Response): Promise<Response> {
    const statusFiltro = requisicao.query.status as string;

    const where: any = {};
    if (statusFiltro && statusFiltro !== "TODOS") {
      where.status = statusFiltro;
    }

    const solicitacoes = await prisma.solicitacaoTitularLGPD.findMany({
      where,
      include: {
        atendidoPor: {
          select: { nome: true, email: true },
        },
      },
      orderBy: { criadoEm: "desc" },
    });

    const hoje = new Date();

    const formatadas = solicitacoes.map((s) => {
      const diasRestantes = Math.ceil(
        (new Date(s.prazoLimite).getTime() - hoje.getTime()) / (1000 * 60 * 60 * 24)
      );

      return {
        ...s,
        prazoLimiteFormatado: formatarDataBrasil(s.prazoLimite),
        criadoEmFormatado: formatarDataHoraBrasil(s.criadoEm),
        dataConclusaoFormatada: s.dataConclusao
          ? formatarDataHoraBrasil(s.dataConclusao)
          : null,
        diasRestantes,
        atrasada: diasRestantes < 0 && s.status !== "ATENDIDO" && s.status !== "REJEITADO_FUNDAMENTADO",
      };
    });

    return resposta.json({
      sucesso: true,
      dados: formatadas,
    });
  }

  /**
   * Busca solicitação por ID para visualização e tramitação no admin
   */
  async buscarPorIdAdmin(requisicao: Request, resposta: Response): Promise<Response> {
    const id = parseInt(String(requisicao.params.id), 10);

    if (isNaN(id)) {
      return resposta.status(400).json({
        sucesso: false,
        erro: { codigo: "ID_INVALIDO", mensagem: "ID inválido." },
      });
    }

    const solicitacao = await prisma.solicitacaoTitularLGPD.findUnique({
      where: { id },
      include: {
        atendidoPor: {
          select: { nome: true, email: true },
        },
      },
    });

    if (!solicitacao) {
      return resposta.status(404).json({
        sucesso: false,
        erro: { codigo: "NAO_ENCONTRADO", mensagem: "Solicitação não encontrada." },
      });
    }

    return resposta.json({
      sucesso: true,
      dados: {
        ...solicitacao,
        prazoLimiteFormatado: formatarDataBrasil(solicitacao.prazoLimite),
        criadoEmFormatado: formatarDataHoraBrasil(solicitacao.criadoEm),
        dataConclusaoFormatada: solicitacao.dataConclusao
          ? formatarDataHoraBrasil(solicitacao.dataConclusao)
          : null,
      },
    });
  }

  /**
   * Atualiza o status e emite parecer oficial para a demanda do titular
   */
  async atualizarStatus(requisicao: RequisicaoComUsuario, resposta: Response): Promise<Response> {
    const id = parseInt(String(requisicao.params.id), 10);
    const usuarioId = requisicao.usuario?.id || requisicao.usuarioId;

    if (isNaN(id)) {
      return resposta.status(400).json({
        sucesso: false,
        erro: { codigo: "ID_INVALIDO", mensagem: "ID inválido." },
      });
    }

    const { status, resposta: parecerResposta } = requisicao.body;

    const solicitacaoExistente = await prisma.solicitacaoTitularLGPD.findUnique({
      where: { id },
    });

    if (!solicitacaoExistente) {
      return resposta.status(404).json({
        sucesso: false,
        erro: { codigo: "NAO_ENCONTRADO", mensagem: "Solicitação não encontrada." },
      });
    }

    const concluida = status === "ATENDIDO" || status === "REJEITADO_FUNDAMENTADO";

    const atualizada = await prisma.solicitacaoTitularLGPD.update({
      where: { id },
      data: {
        status: status || solicitacaoExistente.status,
        resposta: parecerResposta ?? solicitacaoExistente.resposta,
        atendidoPorId: usuarioId || null,
        dataConclusao: concluida ? new Date() : null,
      },
    });

    return resposta.json({
      sucesso: true,
      mensagem: "Demanda do titular atualizada com sucesso!",
      dados: {
        ...atualizada,
        prazoLimiteFormatado: formatarDataBrasil(atualizada.prazoLimite),
        criadoEmFormatado: formatarDataHoraBrasil(atualizada.criadoEm),
        dataConclusaoFormatada: atualizada.dataConclusao
          ? formatarDataHoraBrasil(atualizada.dataConclusao)
          : null,
      },
    });
  }
}

export const controladorSolicitacoesLGPD = new ControladorSolicitacoesLGPD();
