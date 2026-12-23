import { Response, NextFunction } from "express";
import { RequisicaoComUsuario } from "./autenticacao";
import { rbacAdminService } from "../servicos/identidade/RbacAdminService";
import { servicoAuditoria } from "../servicos/servico-auditoria";
import { obterIpRequisicao } from "../utilitarios/seguranca-acesso";

/**
 * Middleware legado retrocompatível baseado em perfis (RBAC).
 */
export function autorizar(perfisPermitidos: string[]) {
  return (requisicao: RequisicaoComUsuario, resposta: Response, proximo: NextFunction): void => {
    const perfilUsuario = requisicao.usuarioPerfil;

    if (!perfilUsuario) {
      resposta.status(401).json({
        sucesso: false,
        erro: {
          codigo: "NAO_AUTENTICADO",
          mensagem: "Sessão inválida ou não autenticada.",
        },
      });
      return;
    }

    if (perfilUsuario === "super_admin" || perfisPermitidos.includes(perfilUsuario)) {
      proximo();
      return;
    }

    resposta.status(403).json({
      sucesso: false,
      erro: {
        codigo: "ACESSO_NEGADO",
        mensagem: "Você não possui privilégios suficientes para executar esta operação.",
      },
    });
  };
}

/**
 * Guard Zero Trust RBAC + PBAC granular por tela e ação (CWE-285 / CWE-862).
 * Bloqueia com HTTP 403 Forbidden e registra tentativa negada na trilha de auditoria.
 */
export function exigirPermissao(telaSlug: string, acao: string) {
  return async (
    requisicao: RequisicaoComUsuario,
    resposta: Response,
    proximo: NextFunction
  ): Promise<void> => {
    if (!requisicao.usuarioId) {
      resposta.status(401).json({
        sucesso: false,
        erro: {
          codigo: "NAO_AUTENTICADO",
          mensagem: "Sessão inválida ou não autenticada.",
        },
      });
      return;
    }

    const permitido = await rbacAdminService.usuarioTemPermissao(requisicao.usuarioId, telaSlug, acao);
    if (!permitido) {
      await servicoAuditoria.registrar({
        usuarioId: requisicao.usuarioId,
        usuarioNome: requisicao.usuarioNome,
        usuarioEmail: requisicao.usuarioEmail,
        roleSlug: requisicao.usuarioPerfil,
        acao: "ACESSO_NEGADO_403",
        modulo: "RBAC",
        telaSlug,
        descricao: `Tentativa bloqueada (HTTP 403): usuário sem permissão '${acao}' na tela '${telaSlug}'.`,
        ip: obterIpRequisicao(requisicao),
        userAgent: requisicao.headers["user-agent"],
      });

      resposta.status(403).json({
        sucesso: false,
        erro: {
          codigo: "PERMISSAO_NEGADA",
          mensagem: `Acesso negado: você não possui permissão de '${acao}' para o módulo '${telaSlug}'.`,
        },
      });
      return;
    }

    proximo();
  };
}
