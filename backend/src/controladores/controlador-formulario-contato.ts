import { Request, Response } from "express";
import { bancoDeDados } from "../infraestrutura/banco-de-dados/conexao";
import { validacaoFormularioContato } from "../validacoes/validacoes";

function formatarResposta(contato: any) {
  return {
    id: contato.id,
    nome: contato.nome,
    email: contato.email,
    telefone: contato.telefone,
    empresa: contato.empresa,
    assunto: contato.assunto,
    mensagem: contato.mensagem,
    origem: contato.origem,
    status: contato.status,
    dataCriacao: contato.dataCriacao,
  };
}

export const controladorFormularioContato = {
  async enviar(requisicao: Request, resposta: Response): Promise<void> {
    const resultado = validacaoFormularioContato.safeParse(requisicao.body);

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

    const dados = resultado.data;

    const contato = await bancoDeDados.formularioContato.create({
      data: {
        nome: dados.nome,
        email: dados.email,
        telefone: dados.telefone,
        empresa: dados.empresa,
        assunto: dados.servicoInteresse || "Contato geral",
        mensagem: dados.mensagem,
        origem: "site",
        status: "novo",
      },
    });

    // TODO: Enviar notificação por e-mail quando configurado

    resposta.status(201).json({
      sucesso: true,
      dados: { id: contato.id },
      mensagem: "Mensagem enviada com sucesso. Responderemos em até 24 horas úteis.",
    });
  },

  async listar(_requisicao: Request, resposta: Response): Promise<void> {
    const contatos = await bancoDeDados.formularioContato.findMany({
      orderBy: [{ dataCriacao: "desc" }],
    });
    resposta.json({ sucesso: true, dados: contatos.map(formatarResposta) });
  },

  async buscarPorId(requisicao: Request, resposta: Response): Promise<void> {
    const id = Number(requisicao.params.id);
    const contato = await bancoDeDados.formularioContato.findUnique({ where: { id } });
    if (!contato) {
      resposta.status(404).json({
        sucesso: false,
        erro: { codigo: "NAO_ENCONTRADO", mensagem: "Contato não encontrado." },
      });
      return;
    }
    resposta.json({ sucesso: true, dados: formatarResposta(contato) });
  },

  async atualizarStatus(requisicao: Request, resposta: Response): Promise<void> {
    const id = Number(requisicao.params.id);
    const { status } = requisicao.body;

    if (!status || !["novo", "em_andamento", "respondido", "arquivado"].includes(status)) {
      resposta.status(400).json({
        sucesso: false,
        erro: {
          codigo: "VALIDACAO_FALHOU",
          mensagem: "Status inválido. Use: novo, em_andamento, respondido ou arquivado.",
        },
      });
      return;
    }

    const contato = await bancoDeDados.formularioContato.findUnique({ where: { id } });
    if (!contato) {
      resposta.status(404).json({
        sucesso: false,
        erro: { codigo: "NAO_ENCONTRADO", mensagem: "Contato não encontrado." },
      });
      return;
    }

    const atualizado = await bancoDeDados.formularioContato.update({
      where: { id },
      data: { status },
    });

    resposta.json({
      sucesso: true,
      dados: formatarResposta(atualizado),
      mensagem: "Status atualizado com sucesso.",
    });
  },
};