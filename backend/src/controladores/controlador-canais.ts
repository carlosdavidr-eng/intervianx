import { Request, Response } from "express";
import { bancoDeDados } from "../infraestrutura/banco-de-dados/conexao";
import { validacaoCanal } from "../validacoes/validacoes";

function formatarResposta(canal: any) {
  return {
    id: canal.id,
    nome: canal.nome,
    tipo: canal.tipo,
    linkOuNumero: canal.linkOuNumero,
    mensagemBoasVindas: canal.mensagemBoasVindas,
    icone: canal.icone,
    ativo: canal.ativo,
    ordem: canal.ordem,
    dataCriacao: canal.dataCriacao,
    dataAtualizacao: canal.dataAtualizacao,
  };
}

export const controladorCanais = {
  // Lista pública: apenas canais ativos ordenados
  async listarPublico(_requisicao: Request, resposta: Response): Promise<void> {
    try {
      const canais = await bancoDeDados.canalAtendimento.findMany({
        where: { ativo: true },
        orderBy: [{ ordem: "asc" }, { nome: "asc" }],
      });
      resposta.json({ sucesso: true, dados: canais.map(formatarResposta) });
    } catch (erro) {
      console.error("[ERRO ao listar canais públicos]", erro);
      resposta.status(500).json({
        sucesso: false,
        erro: { codigo: "ERRO_INTERNO", mensagem: "Erro ao carregar canais de atendimento." },
      });
    }
  },

  // Lista administrativa: todos os canais
  async listarAdmin(_requisicao: Request, resposta: Response): Promise<void> {
    try {
      const canais = await bancoDeDados.canalAtendimento.findMany({
        orderBy: [{ ordem: "asc" }, { nome: "asc" }],
      });
      resposta.json({ sucesso: true, dados: canais.map(formatarResposta) });
    } catch (erro) {
      console.error("[ERRO ao listar canais admin]", erro);
      resposta.status(500).json({
        sucesso: false,
        erro: { codigo: "ERRO_INTERNO", mensagem: "Erro ao carregar canais de atendimento." },
      });
    }
  },

  // Buscar por ID
  async buscarPorId(requisicao: Request, resposta: Response): Promise<void> {
    try {
      const id = parseInt(requisicao.params.id as string, 10);
      if (isNaN(id)) {
        resposta.status(400).json({
          sucesso: false,
          erro: { codigo: "ID_INVALIDO", mensagem: "ID inválido." },
        });
        return;
      }

      const canal = await bancoDeDados.canalAtendimento.findUnique({ where: { id } });
      if (!canal) {
        resposta.status(404).json({
          sucesso: false,
          erro: { codigo: "NAO_ENCONTRADO", mensagem: "Canal de atendimento não encontrado." },
        });
        return;
      }

      resposta.json({ sucesso: true, dados: formatarResposta(canal) });
    } catch (erro) {
      console.error("[ERRO ao buscar canal]", erro);
      resposta.status(500).json({
        sucesso: false,
        erro: { codigo: "ERRO_INTERNO", mensagem: "Erro ao buscar canal." },
      });
    }
  },

  // Criar canal
  async criar(requisicao: Request, resposta: Response): Promise<void> {
    try {
      const resultado = validacaoCanal.safeParse(requisicao.body);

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

      const canal = await bancoDeDados.canalAtendimento.create({
        data: resultado.data,
      });

      resposta.status(201).json({
        sucesso: true,
        dados: formatarResposta(canal),
        mensagem: "Canal de atendimento criado com sucesso.",
      });
    } catch (erro) {
      console.error("[ERRO ao criar canal]", erro);
      resposta.status(500).json({
        sucesso: false,
        erro: { codigo: "ERRO_INTERNO", mensagem: "Erro ao criar canal de atendimento." },
      });
    }
  },

  // Atualizar canal
  async atualizar(requisicao: Request, resposta: Response): Promise<void> {
    try {
      const id = parseInt(requisicao.params.id as string, 10);
      if (isNaN(id)) {
        resposta.status(400).json({
          sucesso: false,
          erro: { codigo: "ID_INVALIDO", mensagem: "ID inválido." },
        });
        return;
      }

      const canalExistente = await bancoDeDados.canalAtendimento.findUnique({ where: { id } });
      if (!canalExistente) {
        resposta.status(404).json({
          sucesso: false,
          erro: { codigo: "NAO_ENCONTRADO", mensagem: "Canal de atendimento não encontrado." },
        });
        return;
      }

      const resultado = validacaoCanal.safeParse(requisicao.body);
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

      const canalAtualizado = await bancoDeDados.canalAtendimento.update({
        where: { id },
        data: resultado.data,
      });

      resposta.json({
        sucesso: true,
        dados: formatarResposta(canalAtualizado),
        mensagem: "Canal de atendimento atualizado com sucesso.",
      });
    } catch (erro) {
      console.error("[ERRO ao atualizar canal]", erro);
      resposta.status(500).json({
        sucesso: false,
        erro: { codigo: "ERRO_INTERNO", mensagem: "Erro ao atualizar canal de atendimento." },
      });
    }
  },

  // Excluir canal
  async excluir(requisicao: Request, resposta: Response): Promise<void> {
    try {
      const id = parseInt(requisicao.params.id as string, 10);
      if (isNaN(id)) {
        resposta.status(400).json({
          sucesso: false,
          erro: { codigo: "ID_INVALIDO", mensagem: "ID inválido." },
        });
        return;
      }

      const canalExistente = await bancoDeDados.canalAtendimento.findUnique({ where: { id } });
      if (!canalExistente) {
        resposta.status(404).json({
          sucesso: false,
          erro: { codigo: "NAO_ENCONTRADO", mensagem: "Canal de atendimento não encontrado." },
        });
        return;
      }

      await bancoDeDados.canalAtendimento.delete({ where: { id } });

      resposta.json({
        sucesso: true,
        mensagem: "Canal de atendimento excluído com sucesso.",
      });
    } catch (erro) {
      console.error("[ERRO ao excluir canal]", erro);
      resposta.status(500).json({
        sucesso: false,
        erro: { codigo: "ERRO_INTERNO", mensagem: "Erro ao excluir canal de atendimento." },
      });
    }
  },
};
