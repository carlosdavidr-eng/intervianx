import { Request, Response } from "express";
import { bancoDeDados } from "../infraestrutura/banco-de-dados/conexao";
import { validacaoDepoimento } from "../validacoes/validacoes";

function formatarResposta(depoimento: any) {
  return {
    id: depoimento.id,
    nome: depoimento.nome,
    cargo: depoimento.cargo,
    empresa: depoimento.empresa,
    foto: depoimento.foto,
    texto: depoimento.texto,
    avaliacao: depoimento.avaliacao,
    destaque: depoimento.destaque,
    ativo: depoimento.ativo,
    dataCriacao: depoimento.dataCriacao,
    dataAtualizacao: depoimento.dataAtualizacao,
  };
}

export const controladorDepoimentos = {
  async listar(_requisicao: Request, resposta: Response): Promise<void> {
    const depoimentos = await bancoDeDados.depoimento.findMany({
      where: { ativo: true },
      orderBy: [{ destaque: "desc" }, { dataCriacao: "desc" }],
    });
    resposta.json({ sucesso: true, dados: depoimentos.map(formatarResposta) });
  },

  async listarAdmin(_requisicao: Request, resposta: Response): Promise<void> {
    const depoimentos = await bancoDeDados.depoimento.findMany({
      orderBy: [{ dataCriacao: "desc" }],
    });
    resposta.json({ sucesso: true, dados: depoimentos.map(formatarResposta) });
  },

  async buscarPorId(requisicao: Request, resposta: Response): Promise<void> {
    const id = Number(requisicao.params.id);
    const depoimento = await bancoDeDados.depoimento.findUnique({ where: { id } });
    if (!depoimento) {
      resposta.status(404).json({
        sucesso: false,
        erro: { codigo: "NAO_ENCONTRADO", mensagem: "Depoimento não encontrado." },
      });
      return;
    }
    resposta.json({ sucesso: true, dados: formatarResposta(depoimento) });
  },

  async criar(requisicao: Request, resposta: Response): Promise<void> {
    const resultado = validacaoDepoimento.safeParse(requisicao.body);
    if (!resultado.success) {
      resposta.status(400).json({
        sucesso: false,
        erro: {
          codigo: "VALIDACAO_FALHOU",
          mensagem: "Dados inválidos.",
          detalhes: resultado.error.issues.map((e: any) => ({
            campo: e.path.join("."),
            mensagem: e.message,
          })),
        },
      });
      return;
    }
    const depoimento = await bancoDeDados.depoimento.create({ data: resultado.data });
    resposta.status(201).json({
      sucesso: true,
      dados: formatarResposta(depoimento),
      mensagem: "Depoimento criado com sucesso.",
    });
  },

  async atualizar(requisicao: Request, resposta: Response): Promise<void> {
    const id = Number(requisicao.params.id);
    const resultado = validacaoDepoimento.safeParse(requisicao.body);
    if (!resultado.success) {
      resposta.status(400).json({
        sucesso: false,
        erro: {
          codigo: "VALIDACAO_FALHOU",
          mensagem: "Dados inválidos.",
          detalhes: resultado.error.issues.map((e: any) => ({
            campo: e.path.join("."),
            mensagem: e.message,
          })),
        },
      });
      return;
    }
    const existente = await bancoDeDados.depoimento.findUnique({ where: { id } });
    if (!existente) {
      resposta.status(404).json({
        sucesso: false,
        erro: { codigo: "NAO_ENCONTRADO", mensagem: "Depoimento não encontrado." },
      });
      return;
    }
    const depoimento = await bancoDeDados.depoimento.update({
      where: { id },
      data: resultado.data,
    });
    resposta.json({
      sucesso: true,
      dados: formatarResposta(depoimento),
      mensagem: "Depoimento atualizado com sucesso.",
    });
  },

  async excluir(requisicao: Request, resposta: Response): Promise<void> {
    const id = Number(requisicao.params.id);
    const existente = await bancoDeDados.depoimento.findUnique({ where: { id } });
    if (!existente) {
      resposta.status(404).json({
        sucesso: false,
        erro: { codigo: "NAO_ENCONTRADO", mensagem: "Depoimento não encontrado." },
      });
      return;
    }
    await bancoDeDados.depoimento.delete({ where: { id } });
    resposta.json({ sucesso: true, mensagem: "Depoimento excluído com sucesso." });
  },
};