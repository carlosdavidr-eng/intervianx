import { Request, Response } from "express";
import { servicoGa4Dados } from "../servicos/google-analytics/servico-ga4-dados";
import { servicoGa4Admin } from "../servicos/google-analytics/servico-ga4-admin";
import { servicoGa4Credenciais } from "../servicos/google-analytics/servico-ga4-credenciais";
import { servicoAuditoria } from "../servicos/servico-auditoria";
import {
  validacaoCredencialGa4,
  validacaoDimensaoGa4,
  validacaoEventoChaveGa4,
  validacaoRetencaoGa4,
} from "../validacoes/validacoes";

export const controladorGoogleAnalytics = {
  /**
   * GET /api/admin/analytics/google
   * Relatório geral de KPIs, comparação de período, série temporal, top páginas, canais e dispositivos
   */
  async obterMetricas(requisicao: Request, resposta: Response): Promise<void> {
    const dias = Math.min(Math.max(Number(requisicao.query.dias) || 30, 7), 365);
    const forcar =
      requisicao.query.forcar === "true" ||
      requisicao.query.atualizar === "true";
    const metricas = await servicoGa4Dados.obterMetricasGerais(dias, forcar);

    resposta.json({
      sucesso: true,
      dados: metricas,
    });
  },

  /**
   * GET /api/admin/analytics/google/tempo-real
   */
  async obterTempoReal(_requisicao: Request, resposta: Response): Promise<void> {
    const dados = await servicoGa4Dados.obterTempoReal();
    resposta.json({
      sucesso: true,
      dados,
    });
  },

  /**
   * GET /api/admin/analytics/google/conversoes
   */
  async obterConversoes(requisicao: Request, resposta: Response): Promise<void> {
    const dias = Math.min(Math.max(Number(requisicao.query.dias) || 30, 7), 365);
    const dados = await servicoGa4Dados.obterRelatorioConversoes(dias);
    resposta.json({
      sucesso: true,
      dados,
    });
  },

  /**
   * GET /api/admin/analytics/google/landing-pages
   */
  async obterLandingPages(requisicao: Request, resposta: Response): Promise<void> {
    const dias = Math.min(Math.max(Number(requisicao.query.dias) || 30, 7), 365);
    const dados = await servicoGa4Dados.obterRelatorioLandingPages(dias);
    resposta.json({
      sucesso: true,
      dados,
    });
  },

  /**
   * GET /api/admin/analytics/google/aquisicao
   */
  async obterAquisicao(requisicao: Request, resposta: Response): Promise<void> {
    const dias = Math.min(Math.max(Number(requisicao.query.dias) || 30, 7), 365);
    const dados = await servicoGa4Dados.obterRelatorioAquisicaoUtm(dias);
    resposta.json({
      sucesso: true,
      dados,
    });
  },

  /**
   * POST /api/admin/analytics/google/testar
   */
  async testarConexao(_requisicao: Request, resposta: Response): Promise<void> {
    servicoGa4Dados.limparCache();
    const resultado = await servicoGa4Dados.testarConexao();

    if (!resultado.sucesso) {
      resposta.status(400).json({
        sucesso: false,
        erro: {
          codigo: "FALHA_CONEXAO_GA",
          mensagem: resultado.mensagem,
          detalhe: resultado.detalhe,
        },
      });
      return;
    }

    resposta.json({
      sucesso: true,
      mensagem: resultado.mensagem,
      dados: resultado.detalhe,
    });
  },

  /**
   * GET /api/admin/analytics/integracao
   * Retorna resumo mascarado da credencial AES-256-GCM e o checklist de diagnóstico de 6 etapas
   */
  async obterIntegracaoEDiagnostico(_requisicao: Request, resposta: Response): Promise<void> {
    const diagnostico = await servicoGa4Admin.diagnosticarIntegracao();
    resposta.json({
      sucesso: true,
      dados: diagnostico,
    });
  },

  /**
   * POST /api/admin/analytics/integracao/credencial
   * Salva nova chave JSON da Service Account no Cofre AES-256-GCM ou atualiza IDs da Conta/Propriedade
   */
  async salvarCredencialIntegracao(requisicao: Request, resposta: Response): Promise<void> {
    const validacao = validacaoCredencialGa4.safeParse(requisicao.body);
    if (!validacao.success) {
      resposta.status(400).json({
        sucesso: false,
        erro: {
          codigo: "VALIDACAO_FALHOU",
          mensagem: validacao.error.issues[0]?.message || "Dados inválidos.",
        },
      });
      return;
    }

    const { serviceAccountJson, contaId, propriedadeId, measurementId } = validacao.data;

    try {
      let resumo;
      if (serviceAccountJson && serviceAccountJson.trim().startsWith("{")) {
        resumo = await servicoGa4Credenciais.salvarCredencialNoCofre({
          serviceAccountJson,
          contaId,
          propriedadeId,
          measurementId,
          usuarioId: (requisicao as any).usuario?.id || null,
        });
      } else {
        resumo = await servicoGa4Credenciais.atualizarParametrosContaPropriedade({
          contaId: contaId || "343754491",
          propriedadeId: propriedadeId || "475891835",
          measurementId: measurementId || undefined,
        });
      }

      servicoGa4Dados.limparCache();
      await servicoGa4Admin.ativarApisCloudAutomaticamente();

      await servicoAuditoria.registrar({
        usuarioId: (requisicao as any).usuario?.id,
        usuarioEmail: (requisicao as any).usuario?.email,
        acao: "ATUALIZAR_CREDENCIAL_GA4",
        modulo: "GOOGLE_ANALYTICS",
        descricao: `Credencial/Configuração GA4 atualizada no Cofre AES-256-GCM (Conta ${resumo.contaId} / Propriedade ${resumo.propriedadeId})`,
        ip: requisicao.ip,
        userAgent: requisicao.get("user-agent"),
      });

      const diagnostico = await servicoGa4Admin.diagnosticarIntegracao();

      resposta.json({
        sucesso: true,
        mensagem:
          "Configuração e Credencial Google Analytics 4 salvas com criptografia AES-256-GCM!",
        dados: diagnostico,
      });
    } catch (erro: any) {
      resposta.status(400).json({
        sucesso: false,
        erro: {
          codigo: "ERRO_CREDENCIAL_GA4",
          mensagem: erro.message || "Falha ao validar e cifrar a credencial Google Cloud.",
        },
      });
    }
  },

  /**
   * GET /api/admin/analytics/propriedade
   * Retorna dados administrativos da Propriedade 475891835 (Streams, Measurement ID, Eventos-Chave, Dimensões e Retenção)
   */
  async obterPropriedadeAdmin(_requisicao: Request, resposta: Response): Promise<void> {
    const dados = await servicoGa4Admin.obterVisaoGeralPropriedade();
    resposta.json({
      sucesso: true,
      dados,
    });
  },

  /**
   * POST /api/admin/analytics/propriedade/sincronizar-measurement-id
   */
  async sincronizarMeasurementId(requisicao: Request, resposta: Response): Promise<void> {
    const manual = requisicao.body?.measurementId
      ? String(requisicao.body.measurementId).trim()
      : undefined;

    const resultado = await servicoGa4Admin.sincronizarMeasurementId(manual);

    await servicoAuditoria.registrar({
      usuarioId: (requisicao as any).usuario?.id,
      usuarioEmail: (requisicao as any).usuario?.email,
      acao: "SINCRONIZAR_MEASUREMENT_ID_GA4",
      modulo: "GOOGLE_ANALYTICS",
      descricao: resultado.mensagem,
      ip: requisicao.ip,
      userAgent: requisicao.get("user-agent"),
    });

    if (!resultado.sucesso) {
      resposta.status(400).json({
        sucesso: false,
        erro: {
          codigo: "FALHA_SINCRONIZAR_MEASUREMENT_ID",
          mensagem: resultado.mensagem,
        },
      });
      return;
    }

    resposta.json({
      sucesso: true,
      mensagem: resultado.mensagem,
      dados: { measurementId: resultado.measurementId },
    });
  },

  /**
   * POST /api/admin/analytics/propriedade/aplicar-recomendacoes
   * Aplica em 1 clique: Retenção 14 meses + 3 Eventos-Chave (generate_lead, contato_whatsapp, conversao_landing_page) + 3 Dimensões
   */
  async aplicarConfiguracaoRecomendada(requisicao: Request, resposta: Response): Promise<void> {
    const resultado = await servicoGa4Admin.aplicarConfiguracaoCompletaRecomendada();

    await servicoAuditoria.registrar({
      usuarioId: (requisicao as any).usuario?.id,
      usuarioEmail: (requisicao as any).usuario?.email,
      acao: "APLICAR_CONFIG_OFICIAL_GA4",
      modulo: "GOOGLE_ANALYTICS",
      descricao:
        "Aplicada configuração recomendada na Propriedade 475891835 (Retenção 14 meses, 3 Eventos-Chave e 3 Dimensões Personalizadas)",
      detalhes: resultado.etapas,
      ip: requisicao.ip,
      userAgent: requisicao.get("user-agent"),
    });

    resposta.json({
      sucesso: true,
      mensagem: resultado.sucesso
        ? "Todas as configurações oficiais (Retenção 14 meses, Eventos-Chave e Dimensões) foram aplicadas na Propriedade 475891835!"
        : "Configuração processada. Confira os detalhes de cada etapa abaixo.",
      dados: resultado,
    });
  },

  /**
   * POST /api/admin/analytics/propriedade/eventos-chave
   */
  async criarEventoChave(requisicao: Request, resposta: Response): Promise<void> {
    const validacao = validacaoEventoChaveGa4.safeParse(requisicao.body);
    if (!validacao.success) {
      resposta.status(400).json({
        sucesso: false,
        erro: {
          codigo: "VALIDACAO_FALHOU",
          mensagem: validacao.error.issues[0]?.message || "Nome de evento inválido.",
        },
      });
      return;
    }

    try {
      const criado = await servicoGa4Admin.criarEventoChave(
        validacao.data.nomeEvento,
        validacao.data.metodoContagem || "ONCE_PER_EVENT"
      );

      await servicoAuditoria.registrar({
        usuarioId: (requisicao as any).usuario?.id,
        usuarioEmail: (requisicao as any).usuario?.email,
        acao: "CRIAR_EVENTO_CHAVE_GA4",
        modulo: "GOOGLE_ANALYTICS",
        descricao: `Evento-chave "${validacao.data.nomeEvento}" criado na Propriedade 475891835`,
        ip: requisicao.ip,
        userAgent: requisicao.get("user-agent"),
      });

      resposta.status(201).json({
        sucesso: true,
        mensagem: `Evento-chave "${validacao.data.nomeEvento}" registrado com sucesso no GA4!`,
        dados: criado,
      });
    } catch (erro: any) {
      resposta.status(400).json({
        sucesso: false,
        erro: {
          codigo: "ERRO_CRIAR_EVENTO_CHAVE",
          mensagem: erro.message,
        },
      });
    }
  },

  /**
   * DELETE /api/admin/analytics/propriedade/eventos-chave/:nomeEvento
   */
  async removerEventoChave(requisicao: Request, resposta: Response): Promise<void> {
    const nomeEvento = String(requisicao.params.nomeEvento || "").trim();
    if (!nomeEvento) {
      resposta.status(400).json({
        sucesso: false,
        erro: { codigo: "PARAMETRO_INVALIDO", mensagem: "Informe o nome do evento-chave." },
      });
      return;
    }

    try {
      const res = await servicoGa4Admin.removerEventoChave(nomeEvento);

      await servicoAuditoria.registrar({
        usuarioId: (requisicao as any).usuario?.id,
        usuarioEmail: (requisicao as any).usuario?.email,
        acao: "REMOVER_EVENTO_CHAVE_GA4",
        modulo: "GOOGLE_ANALYTICS",
        descricao: `Evento-chave "${nomeEvento}" removido da Propriedade 475891835`,
        ip: requisicao.ip,
        userAgent: requisicao.get("user-agent"),
      });

      resposta.json({
        sucesso: true,
        mensagem: `Evento-chave "${nomeEvento}" removido com sucesso.`,
        dados: res,
      });
    } catch (erro: any) {
      resposta.status(400).json({
        sucesso: false,
        erro: { codigo: "ERRO_REMOVER_EVENTO_CHAVE", mensagem: erro.message },
      });
    }
  },

  /**
   * POST /api/admin/analytics/propriedade/dimensoes
   */
  async criarDimensaoPersonalizada(requisicao: Request, resposta: Response): Promise<void> {
    const validacao = validacaoDimensaoGa4.safeParse(requisicao.body);
    if (!validacao.success) {
      resposta.status(400).json({
        sucesso: false,
        erro: {
          codigo: "VALIDACAO_FALHOU",
          mensagem: validacao.error.issues[0]?.message || "Dados da dimensão inválidos.",
        },
      });
      return;
    }

    try {
      const criada = await servicoGa4Admin.criarDimensaoPersonalizada(validacao.data);

      await servicoAuditoria.registrar({
        usuarioId: (requisicao as any).usuario?.id,
        usuarioEmail: (requisicao as any).usuario?.email,
        acao: "CRIAR_DIMENSAO_GA4",
        modulo: "GOOGLE_ANALYTICS",
        descricao: `Dimensão personalizada "${validacao.data.parametroEvento}" criada na Propriedade 475891835`,
        ip: requisicao.ip,
        userAgent: requisicao.get("user-agent"),
      });

      resposta.status(201).json({
        sucesso: true,
        mensagem: `Dimensão personalizada "${validacao.data.nomeExibicao}" criada com sucesso!`,
        dados: criada,
      });
    } catch (erro: any) {
      resposta.status(400).json({
        sucesso: false,
        erro: { codigo: "ERRO_CRIAR_DIMENSAO", mensagem: erro.message },
      });
    }
  },

  /**
   * PUT /api/admin/analytics/propriedade/retencao
   */
  async atualizarRetencaoDados(requisicao: Request, resposta: Response): Promise<void> {
    const validacao = validacaoRetencaoGa4.safeParse(requisicao.body);
    if (!validacao.success) {
      resposta.status(400).json({
        sucesso: false,
        erro: {
          codigo: "VALIDACAO_FALHOU",
          mensagem: "Período de retenção inválido (use FOURTEEN_MONTHS ou TWO_MONTHS).",
        },
      });
      return;
    }

    try {
      const atualizado = await servicoGa4Admin.atualizarRetencaoDados(
        validacao.data.periodoRetencao,
        validacao.data.resetarEmNovaAtividade ?? true
      );

      await servicoAuditoria.registrar({
        usuarioId: (requisicao as any).usuario?.id,
        usuarioEmail: (requisicao as any).usuario?.email,
        acao: "ATUALIZAR_RETENCAO_GA4",
        modulo: "GOOGLE_ANALYTICS",
        descricao: `Retenção de dados da Propriedade 475891835 alterada para ${validacao.data.periodoRetencao}`,
        ip: requisicao.ip,
        userAgent: requisicao.get("user-agent"),
      });

      resposta.json({
        sucesso: true,
        mensagem: `Retenção de dados atualizada para ${
          validacao.data.periodoRetencao === "FOURTEEN_MONTHS" ? "14 meses" : "2 meses"
        } com sucesso!`,
        dados: atualizado,
      });
    } catch (erro: any) {
      resposta.status(400).json({
        sucesso: false,
        erro: { codigo: "ERRO_ATUALIZAR_RETENCAO", mensagem: erro.message },
      });
    }
  },
};
