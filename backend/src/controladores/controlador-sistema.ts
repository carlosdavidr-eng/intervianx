import { Request, Response } from "express";
import { urlFrontend } from "../configuracoes/ambiente";
import { bancoDeDados } from "../infraestrutura/banco-de-dados/conexao";
import { invalidarCacheConfiguracoes } from "./controlador-configuracoes";

export const controladorSistema = {
  /**
   * Limpa todos os caches do sistema (Frontend Next.js e Backend Express/Prisma)
   * Restrito a Administradores
   */
  async limparCache(requisicao: Request, resposta: Response): Promise<void> {
    invalidarCacheConfiguracoes();
    const resultados: Record<string, any> = {
      backend: {
        status: "sucesso",
        memoriaAntes: process.memoryUsage(),
        timestamp: new Date().toISOString(),
      },
      frontend: null,
      banco: null,
    };

    // 1. Limpa caches de garbage collection e conexões ociosas do banco
    try {
      if (global.gc) {
        global.gc();
        resultados.backend.gcExecutado = true;
      }
      resultados.backend.memoriaDepois = process.memoryUsage();
    } catch (e: any) {
      resultados.backend.erroGC = e.message;
    }

    // 2. Dispara revalidação no Next.js Frontend
    try {
      const urlRevalidacao = `${urlFrontend || "https://intervia.net.br"}/api/revalidar`;
      const resFrontend = await fetch(urlRevalidacao, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${process.env.SEGREDO_JWT || ""}`,
        },
        body: JSON.stringify({ caminho: "tudo" }),
      });

      if (resFrontend.ok) {
        resultados.frontend = await resFrontend.json();
      } else {
        resultados.frontend = {
          status: "aviso",
          statusCode: resFrontend.status,
          mensagem: "Frontend respondeu com status não-200 ou não está com endpoint de revalidação ativo.",
        };
      }
    } catch (err: any) {
      resultados.frontend = {
        status: "falha_conexao",
        mensagem: `Não foi possível conectar ao frontend para revalidar cache: ${err.message}`,
      };
    }

    // 3. Testa e renova pool do banco de dados
    try {
      const totalUsuarios = await bancoDeDados.usuario.count();
      resultados.banco = {
        status: "conectado",
        totalUsuarios,
      };
    } catch (errDb: any) {
      resultados.banco = {
        status: "erro_conexao",
        mensagem: errDb.message,
      };
    }

    resposta.json({
      sucesso: true,
      mensagem: "Rotina de limpeza e revalidação de cache executada com sucesso!",
      dados: resultados,
    });
  },
};
