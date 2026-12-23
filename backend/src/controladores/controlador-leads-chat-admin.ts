import { Request, Response } from "express";
import fs from "fs";
import path from "path";
import { bancoDeDados } from "../infraestrutura/banco-de-dados/conexao";
import { ServicoArmazenamentoLeadsChat, PayloadLeadChatArquivo } from "../servicos/servico-armazenamento-leads-chat";

export class ControladorLeadsChatAdmin {
  /**
   * Sincroniza arquivos JSON de leads do disco com a tabela MySQL
   */
  private static async sincronizarArquivosComBanco(): Promise<void> {
    try {
      const arquivos = await ServicoArmazenamentoLeadsChat.listarArquivosLeads();
      const diretorio = path.resolve(__dirname, "../../armazenamento/leads-chat");

      for (const arq of arquivos) {
        try {
          const caminho = path.join(diretorio, arq);
          const raw = await fs.promises.readFile(caminho, "utf-8");
          const dados: PayloadLeadChatArquivo = JSON.parse(raw);

          if (!dados.protocolo || !dados.lead?.nome || !dados.lead?.whatsapp) continue;

          const historicoStr = JSON.stringify(dados.historicoConversa || []);
          const msgsUser = (dados.historicoConversa || [])
            .filter((m) => m.autor === "usuario")
            .map((m) => m.texto);
          const resumoInteresse = msgsUser.length > 0
            ? msgsUser.slice(0, 3).map((t) => `• ${t}`).join("\n")
            : "Atendimento iniciado via Chat IA";

          await bancoDeDados.leadChat.upsert({
            where: { protocolo: dados.protocolo },
            update: {
              nome: dados.lead.nome.trim(),
              whatsapp: dados.lead.whatsapp.trim(),
              empresa: dados.lead.empresa ? dados.lead.empresa.trim() : null,
              historicoMensagensJson: historicoStr,
            },
            create: {
              protocolo: dados.protocolo,
              nome: dados.lead.nome.trim(),
              whatsapp: dados.lead.whatsapp.trim(),
              empresa: dados.lead.empresa ? dados.lead.empresa.trim() : null,
              statusKanban: "INICIO_FUNIL",
              resumoInteresse,
              historicoMensagensJson: historicoStr,
              duracaoSegundos: dados.sessao?.duracaoSegundos || 0,
              motivoFinalizacao: dados.sessao?.motivoFinalizacao || "TIMEOUT_5MIN",
              origem: dados.lead?.origem || "CHAT_IA_SITE",
              ipAnonimizado: dados.sessao?.ipAnonimizado || null,
              userAgent: dados.sessao?.userAgent || null,
            },
          }).catch(async () => {
            // Fallback sem campos adicionais caso a tabela esteja em transição de esquema
            await bancoDeDados.leadChat.upsert({
              where: { protocolo: dados.protocolo },
              update: {
                nome: dados.lead.nome.trim(),
                whatsapp: dados.lead.whatsapp.trim(),
                empresa: dados.lead.empresa ? dados.lead.empresa.trim() : null,
                historicoMensagensJson: historicoStr,
              },
              create: {
                protocolo: dados.protocolo,
                nome: dados.lead.nome.trim(),
                whatsapp: dados.lead.whatsapp.trim(),
                empresa: dados.lead.empresa ? dados.lead.empresa.trim() : null,
                statusKanban: "INICIO_FUNIL",
                resumoInteresse,
                historicoMensagensJson: historicoStr,
                duracaoSegundos: dados.sessao?.duracaoSegundos || 0,
                motivoFinalizacao: dados.sessao?.motivoFinalizacao || "TIMEOUT_5MIN",
                origem: dados.lead?.origem || "CHAT_IA_SITE",
              },
            }).catch(() => {});
          });
        } catch {
          // Ignora arquivo individual corrompido
        }
      }
    } catch (err: any) {
      console.warn("[ControladorLeadsChatAdmin.sincronizarArquivosComBanco] Aviso:", err?.message);
    }
  }

  /**
   * Lista todos os leads capturados pelo chat com agrupamento Kanban
   * GET /api/admin/leads-chat
   */
  public static async listarLeads(req: Request, res: Response): Promise<void> {
    try {
      const { status, termo, dataInicio, dataFim } = req.query;

      // Executa sincronização de arquivos para garantir que nenhum lead recente de arquivo seja omitido
      await ControladorLeadsChatAdmin.sincronizarArquivosComBanco().catch(() => {});

      const where: any = {};

      if (status && typeof status === "string" && status !== "TODOS") {
        where.statusKanban = status;
      }

      if (termo && typeof termo === "string") {
        where.OR = [
          { nome: { contains: termo } },
          { whatsapp: { contains: termo } },
          { empresa: { contains: termo } },
          { protocolo: { contains: termo } },
        ];
      }

      if (dataInicio || dataFim) {
        where.criadoEm = {};
        if (dataInicio && typeof dataInicio === "string") {
          where.criadoEm.gte = new Date(dataInicio);
        }
        if (dataFim && typeof dataFim === "string") {
          where.criadoEm.lte = new Date(dataFim);
        }
      }

      let leads: any[] = [];
      try {
        leads = await bancoDeDados.leadChat.findMany({
          where,
          orderBy: { criadoEm: "desc" },
        });
      } catch (errDb: any) {
        console.error("[ControladorLeadsChatAdmin.listarLeads] Erro de consulta ao MySQL:", errDb);
      }

      // Contadores por coluna para o Kanban
      const contadores: Record<string, number> = {
        INICIO_FUNIL: 0,
        LEAD_QUENTE: 0,
        LEAD_FRIO: 0,
        REUNIAO_MARCADA: 0,
        NEGOCIO_FECHADO: 0,
        INATIVO: 0,
      };

      let todosLeadsParaContagem: Array<{ statusKanban: string }> = [];
      try {
        todosLeadsParaContagem = await bancoDeDados.leadChat.findMany({
          select: { statusKanban: true },
        });
      } catch {
        todosLeadsParaContagem = leads.map((l) => ({ statusKanban: l.statusKanban }));
      }

      todosLeadsParaContagem.forEach((l) => {
        if (contadores[l.statusKanban] !== undefined) {
          contadores[l.statusKanban]++;
        }
      });

      const totalGeral = todosLeadsParaContagem.length;
      const totalFechados = contadores.NEGOCIO_FECHADO || 0;
      const taxaConversao = totalGeral > 0 ? ((totalFechados / totalGeral) * 100).toFixed(1) : "0.0";

      res.status(200).json({
        sucesso: true,
        dados: leads,
        metadados: {
          totalGeral,
          contadores,
          taxaConversao: `${taxaConversao}%`,
        },
      });
    } catch (erro: any) {
      console.error("[ControladorLeadsChatAdmin.listarLeads] Erro:", erro);
      res.status(500).json({
        sucesso: false,
        erro: {
          codigo: "ERRO_LISTAR_LEADS",
          mensagem: "Falha ao listar leads do chat.",
        },
      });
    }
  }

  /**
   * Retorna os detalhes e a transcrição completa de um lead
   * GET /api/admin/leads-chat/:id
   */
  public static async buscarPorId(req: Request, res: Response): Promise<void> {
    try {
      const id = Number(req.params.id);
      if (isNaN(id)) {
        res.status(400).json({ sucesso: false, erro: { codigo: "ID_INVALIDO", mensagem: "ID inválido." } });
        return;
      }

      const lead = await bancoDeDados.leadChat.findUnique({
        where: { id },
      });

      if (!lead) {
        res.status(404).json({ sucesso: false, erro: { codigo: "LEAD_NAO_ENCONTRADO", mensagem: "Lead não encontrado." } });
        return;
      }

      let historicoArray: any[] = [];
      try {
        historicoArray = JSON.parse(lead.historicoMensagensJson || "[]");
      } catch {
        historicoArray = [];
      }

      res.status(200).json({
        sucesso: true,
        dados: {
          ...lead,
          historicoMensagens: historicoArray,
        },
      });
    } catch (erro: any) {
      console.error("[ControladorLeadsChatAdmin.buscarPorId] Erro:", erro);
      res.status(500).json({
        sucesso: false,
        erro: {
          codigo: "ERRO_BUSCAR_LEAD",
          mensagem: "Falha ao buscar detalhes do lead.",
        },
      });
    }
  }

  /**
   * Atualiza a coluna/status do Kanban (Drag & Drop)
   * PATCH /api/admin/leads-chat/:id/status
   */
  public static async atualizarStatusKanban(req: Request, res: Response): Promise<void> {
    try {
      const id = Number(req.params.id);
      const { novoStatus } = req.body;

      const statusValidos = [
        "INICIO_FUNIL",
        "LEAD_QUENTE",
        "LEAD_FRIO",
        "REUNIAO_MARCADA",
        "NEGOCIO_FECHADO",
        "INATIVO",
      ];

      if (!statusValidos.includes(novoStatus)) {
        res.status(400).json({
          sucesso: false,
          erro: {
            codigo: "STATUS_INVALIDO",
            mensagem: "Status de Kanban inválido.",
          },
        });
        return;
      }

      const atualizacoes: any = {
        statusKanban: novoStatus,
      };

      if (novoStatus === "NEGOCIO_FECHADO") {
        atualizacoes.convertidoEmCliente = true;
      }

      const leadAtualizado = await bancoDeDados.leadChat.update({
        where: { id },
        data: atualizacoes,
      });

      res.status(200).json({
        sucesso: true,
        mensagem: "Status do lead atualizado no Kanban!",
        dados: leadAtualizado,
      });
    } catch (erro: any) {
      console.error("[ControladorLeadsChatAdmin.atualizarStatusKanban] Erro:", erro);
      res.status(500).json({
        sucesso: false,
        erro: {
          codigo: "ERRO_ATUALIZAR_STATUS",
          mensagem: "Falha ao atualizar status do lead no Kanban.",
        },
      });
    }
  }

  /**
   * Salva notas do vendedor, valor estimado e data de reunião
   * PATCH /api/admin/leads-chat/:id/observacoes
   */
  public static async atualizarObservacoes(req: Request, res: Response): Promise<void> {
    try {
      const id = Number(req.params.id);
      const { observacoesAdmin, valorEstimado, dataReuniao, convertidoEmCliente } = req.body;

      const dataParaAtualizar: any = {};

      if (observacoesAdmin !== undefined) {
        dataParaAtualizar.observacoesAdmin = observacoesAdmin;
      }

      if (valorEstimado !== undefined) {
        dataParaAtualizar.valorEstimado = valorEstimado ? Number(valorEstimado) : null;
      }

      if (dataReuniao !== undefined) {
        dataParaAtualizar.dataReuniao = dataReuniao ? new Date(dataReuniao) : null;
      }

      if (convertidoEmCliente !== undefined) {
        dataParaAtualizar.convertidoEmCliente = Boolean(convertidoEmCliente);
      }

      const leadAtualizado = await bancoDeDados.leadChat.update({
        where: { id },
        data: dataParaAtualizar,
      });

      res.status(200).json({
        sucesso: true,
        mensagem: "Informações comerciais salvas com sucesso!",
        dados: leadAtualizado,
      });
    } catch (erro: any) {
      console.error("[ControladorLeadsChatAdmin.atualizarObservacoes] Erro:", erro);
      res.status(500).json({
        sucesso: false,
        erro: {
          codigo: "ERRO_SALVAR_OBSERVACOES",
          mensagem: "Falha ao salvar observações comerciais.",
        },
      });
    }
  }

  /**
   * Exclui um lead
   * DELETE /api/admin/leads-chat/:id
   */
  public static async excluirLead(req: Request, res: Response): Promise<void> {
    try {
      const id = Number(req.params.id);
      await bancoDeDados.leadChat.delete({
        where: { id },
      });

      res.status(200).json({
        sucesso: true,
        mensagem: "Lead removido com sucesso.",
      });
    } catch (erro: any) {
      console.error("[ControladorLeadsChatAdmin.excluirLead] Erro:", erro);
      res.status(500).json({
        sucesso: false,
        erro: {
          codigo: "ERRO_EXCLUIR_LEAD",
          mensagem: "Falha ao excluir lead.",
        },
      });
    }
  }
}
