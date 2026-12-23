import { Request, Response, NextFunction } from "express";
import jwt from "jsonwebtoken";
import { segredoJWT } from "../configuracoes/ambiente";
import { bancoDeDados } from "../infraestrutura/banco-de-dados/conexao";
import { servicoAuditoria } from "../servicos/servico-auditoria";
import { obterIpRequisicao } from "../utilitarios/seguranca-acesso";

const TEMPO_INATIVIDADE_MAXIMO_MS = 3 * 60 * 60 * 1000; // 3 horas (10.800.000 ms)

export interface RequisicaoComUsuario extends Request {
  usuarioId?: number;
  usuarioEmail?: string;
  usuarioNome?: string;
  usuarioPerfil?: string;
  sessionId?: string;
  usuario?: {
    id: number;
    email: string;
    nome: string;
    perfil?: string;
    sessionId?: string;
  };
}

export async function autenticar(
  requisicao: Request,
  resposta: Response,
  proximo: NextFunction
): Promise<void> {
  const cabecalho = requisicao.headers.authorization;
  let token: string | null = null;

  if (cabecalho && cabecalho.startsWith("Bearer ")) {
    token = cabecalho.split(" ")[1];
  } else if (requisicao.headers.cookie) {
    const cookies = requisicao.headers.cookie.split(";").reduce((acc: any, c) => {
      const [k, v] = c.trim().split("=");
      if (k && v) acc[k] = decodeURIComponent(v);
      return acc;
    }, {});
    if (cookies.admin_token) {
      token = cookies.admin_token;
    }
  }

  if (!token) {
    resposta.status(401).json({
      sucesso: false,
      erro: {
        codigo: "NAO_AUTORIZADO",
        mensagem: "Token de autenticação não fornecido. Faça login para continuar.",
      },
    });
    return;
  }

  try {
    const decodificado = jwt.verify(token, segredoJWT) as {
      id: number;
      email: string;
      nome: string;
      perfil?: string;
      sessionId?: string;
    };

    // 1. Validar se usuário ainda existe e está ativo no banco
    const usuarioBanco = await bancoDeDados.usuario.findUnique({
      where: { id: decodificado.id },
      select: { id: true, nome: true, email: true, perfil: true, ativo: true },
    });

    if (!usuarioBanco || !usuarioBanco.ativo) {
      resposta.status(403).json({
        sucesso: false,
        erro: {
          codigo: "ACESSO_NEGADO",
          mensagem: "Conta de usuário inativa ou inexistente.",
        },
      });
      return;
    }

    // 2. Validar Sessão Ativa, Revogação e Timeout de Inatividade de 3 horas
    if (decodificado.sessionId) {
      const sessao = await bancoDeDados.usuarioSessao.findUnique({
        where: { id: decodificado.sessionId },
      });

      if (sessao) {
        if (sessao.revogado) {
          resposta.status(401).json({
            sucesso: false,
            erro: {
              codigo: "SESSAO_REVOGADA",
              mensagem: "Esta sessão foi desconectada remotamente ou invalidada. Faça login novamente.",
            },
          });
          return;
        }

        const agora = Date.now();
        const ultimoAcessoMs = new Date(sessao.ultimoAcesso).getTime();
        const tempoInativo = agora - ultimoAcessoMs;

        // Se inativo por mais de 3 horas: revoga no banco e rejeita
        if (tempoInativo > TEMPO_INATIVIDADE_MAXIMO_MS) {
          await bancoDeDados.usuarioSessao.update({
            where: { id: sessao.id },
            data: { revogado: true, motivoRevogacao: "TIMEOUT_INATIVIDADE_3H" },
          });

          await servicoAuditoria.registrar({
            usuarioId: usuarioBanco.id,
            usuarioNome: usuarioBanco.nome,
            usuarioEmail: usuarioBanco.email,
            acao: "TIMEOUT_3H",
            modulo: "AUTH",
            descricao: `Sessão ${sessao.id.substring(0, 8)} encerrada automaticamente após 3 horas de inatividade.`,
            ip: obterIpRequisicao(requisicao),
            userAgent: requisicao.headers["user-agent"],
          });

          resposta.status(401).json({
            sucesso: false,
            erro: {
              codigo: "TIMEOUT_INATIVIDADE",
              mensagem: "Sua sessão foi encerrada após 3 horas de inatividade por segurança.",
            },
          });
          return;
        }

        // Atualiza timestamp do último acesso
        await bancoDeDados.usuarioSessao.update({
          where: { id: sessao.id },
          data: { ultimoAcesso: new Date() },
        });
      }
    }

    (requisicao as RequisicaoComUsuario).usuarioId = usuarioBanco.id;
    (requisicao as RequisicaoComUsuario).usuarioEmail = usuarioBanco.email;
    (requisicao as RequisicaoComUsuario).usuarioNome = usuarioBanco.nome;
    (requisicao as RequisicaoComUsuario).usuarioPerfil = usuarioBanco.perfil || "usuario";
    (requisicao as RequisicaoComUsuario).sessionId = decodificado.sessionId;
    (requisicao as RequisicaoComUsuario).usuario = {
      id: usuarioBanco.id,
      email: usuarioBanco.email,
      nome: usuarioBanco.nome,
      perfil: usuarioBanco.perfil,
      sessionId: decodificado.sessionId,
    };

    proximo();
  } catch (erro) {
    resposta.status(401).json({
      sucesso: false,
      erro: {
        codigo: "NAO_AUTORIZADO",
        mensagem: "Token inválido ou expirado.",
      },
    });
    return;
  }
}

/**
 * Middleware RBAC para autorização granular de perfis
 */
export function autorizarPerfil(perfisPermitidos: string[]) {
  return (requisicao: Request, resposta: Response, proximo: NextFunction): void => {
    const reqUsuario = requisicao as RequisicaoComUsuario;
    const perfilUsuario = reqUsuario.usuarioPerfil || "usuario";

    // Administrador tem permissão total
    if (perfilUsuario === "admin" || perfisPermitidos.includes(perfilUsuario)) {
      proximo();
      return;
    }

    resposta.status(403).json({
      sucesso: false,
      erro: {
        codigo: "PERMISSAO_INSUFICIENTE",
        mensagem: `Acesso restrito. Seu perfil (${perfilUsuario}) não possui permissão para executar esta ação.`,
      },
    });
  };
}