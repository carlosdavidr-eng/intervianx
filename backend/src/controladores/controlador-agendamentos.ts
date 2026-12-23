import { Request, Response } from "express";
import { servicoAgendamento } from "../servicos/agenda/servico-agendamento";
import { servicoGoogleCalendar } from "../servicos/agenda/servico-google-calendar";
import { servicoAuditoria } from "../servicos/servico-auditoria";
import { SanitizadorAgenda } from "../dominio/agenda/sanitizador-agenda";
import { urlFrontend } from "../configuracoes/ambiente";
import {
  validacaoAgendaBloqueio,
  validacaoAgendaConfiguracao,
  validacaoAgendamentoAdmin,
  validacaoAgendamentoPublico,
  validacaoRemarcacaoAdmin,
  validacaoServicoAgenda,
  validacaoStatusAgendamento,
} from "../validacoes/validacoes";

function extrairIp(req: Request): string {
  const fwd = req.headers["x-forwarded-for"];
  if (typeof fwd === "string" && fwd.length > 0) {
    return fwd.split(",")[0].trim().slice(0, 64);
  }
  return (req.ip || "0.0.0.0").slice(0, 64);
}

export const controladorAgendamentos = {
  // ── PÚBLICO ────────────────────────────────────────────────────────────
  async listarServicosPublicos(_req: Request, res: Response) {
    const servicos = await servicoAgendamento.listarServicosAgendaveis();
    return res.json({ sucesso: true, dados: servicos });
  },

  async consultarDisponibilidadePublica(req: Request, res: Response) {
    const data = String(req.query.data || "").trim();
    const servicoId = req.query.servicoId
      ? Number(req.query.servicoId)
      : undefined;

    if (!/^\d{4}-\d{2}-\d{2}$/.test(data)) {
      return res.status(400).json({
        sucesso: false,
        erro: {
          codigo: "DATA_INVALIDA",
          mensagem: "Informe uma data válida no formato YYYY-MM-DD.",
        },
      });
    }

    const resultado = await servicoAgendamento.consultarDisponibilidade(
      data,
      servicoId
    );
    return res.json({ sucesso: true, dados: resultado });
  },

  async consultarDisponibilidadeMesPublica(req: Request, res: Response) {
    const mes = String(req.query.mes || "").trim();
    const servicoId = req.query.servicoId ? Number(req.query.servicoId) : undefined;
    if (!/^\d{4}-\d{2}$/.test(mes)) {
      return res.status(400).json({
        sucesso: false,
        erro: { codigo: "MES_INVALIDO", mensagem: "Informe o mês no formato YYYY-MM." },
      });
    }
    const resultado = await servicoAgendamento.consultarDisponibilidadeMes(mes, servicoId);
    return res.json({ sucesso: true, dados: resultado });
  },

  async consultarProtocoloPublico(req: Request, res: Response) {
    const codigo = SanitizadorAgenda.validarProtocolo(req.params.codigo);
    const token = SanitizadorAgenda.validarToken(req.query.token);
    if (!codigo || !token) {
      return res.status(400).json({
        sucesso: false,
        erro: { codigo: "DADOS_OBRIGATORIOS", mensagem: "Informe protocolo e token de segurança válidos." },
      });
    }
    const dados = await servicoAgendamento.consultarPorProtocolo(codigo, token);
    if (!dados) {
      return res.status(404).json({
        sucesso: false,
        erro: { codigo: "NAO_ENCONTRADO", mensagem: "Agendamento não encontrado ou token inválido." },
      });
    }
    return res.json({ sucesso: true, dados });
  },

  async remarcarProtocoloPublico(req: Request, res: Response) {
    const codigo = SanitizadorAgenda.validarProtocolo(req.params.codigo);
    const token = SanitizadorAgenda.validarToken(req.body?.token || req.query.token);
    const dataAgendamento = String(req.body?.dataAgendamento || "").trim();
    const horaInicio = String(req.body?.horaInicio || "").trim();

    if (!codigo || !token || !/^\d{4}-\d{2}-\d{2}$/.test(dataAgendamento) || !/^\d{2}:\d{2}$/.test(horaInicio)) {
      return res.status(400).json({
        sucesso: false,
        erro: { codigo: "VALIDACAO_FALHOU", mensagem: "Informe protocolo, token, nova data (YYYY-MM-DD) e hora (HH:mm)." },
      });
    }

    try {
      const dados = await servicoAgendamento.remarcarPeloCliente(codigo, token, dataAgendamento, horaInicio);
      return res.json({ sucesso: true, dados });
    } catch (erro: any) {
      return res.status(400).json({
        sucesso: false,
        erro: { codigo: "REMARCACAO_NEGADA", mensagem: erro?.message || "Não foi possível remarcar." },
      });
    }
  },

  async cancelarProtocoloPublico(req: Request, res: Response) {
    const codigo = SanitizadorAgenda.validarProtocolo(req.params.codigo);
    const token = SanitizadorAgenda.validarToken(req.body?.token || req.query.token);
    const motivo = SanitizadorAgenda.limparOpcional(req.body?.motivo, 200);

    if (!codigo || !token) {
      return res.status(400).json({
        sucesso: false,
        erro: { codigo: "DADOS_OBRIGATORIOS", mensagem: "Informe protocolo e token de segurança válidos." },
      });
    }

    try {
      const dados = await servicoAgendamento.cancelarPeloCliente(codigo, token, motivo);
      return res.json({ sucesso: true, dados });
    } catch (erro: any) {
      return res.status(400).json({
        sucesso: false,
        erro: { codigo: "CANCELAMENTO_NEGADO", mensagem: erro?.message || "Não foi possível cancelar." },
      });
    }
  },

  async criarPublico(req: Request, res: Response) {
    const parsed = validacaoAgendamentoPublico.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({
        sucesso: false,
        erro: {
          codigo: "VALIDACAO_FALHOU",
          mensagem:
            parsed.error.issues[0]?.message || "Dados de agendamento inválidos.",
          detalhes: parsed.error.issues,
        },
      });
    }

    try {
      const limpo = SanitizadorAgenda.removerChavesPerigosas(parsed.data);
      const criado = await servicoAgendamento.criarAgendamento({
        ...limpo,
        clienteNome: SanitizadorAgenda.limparTexto(limpo.clienteNome, 150),
        clienteEmpresa: SanitizadorAgenda.limparOpcional(limpo.clienteEmpresa, 150),
        observacoes: SanitizadorAgenda.limparOpcional(limpo.observacoes, 1500),
        ipOrigem: extrairIp(req),
        origem: "SITE_PUBLICO",
      });

      return res.status(201).json({
        sucesso: true,
        dados: {
          id: criado.id,
          codigoProtocolo: criado.codigoProtocolo,
          tokenSeguro: criado.tokenSeguro,
          servicoNome: criado.servicoNomeSnapshot,
          duracaoMinutos: criado.duracaoMinutos,
          dataAgendamento: criado.dataAgendamento,
          horaInicio: criado.horaInicio,
          horaFim: criado.horaFim,
          status: criado.status,
          meetLink: criado.meetLink,
          googleSyncStatus: criado.googleSyncStatus,
        },
      });
    } catch (erro: any) {
      return res.status(400).json({
        sucesso: false,
        erro: {
          codigo: "AGENDAMENTO_INDISPONIVEL",
          mensagem: erro?.message || "Não foi possível concluir o agendamento.",
        },
      });
    }
  },

  // ── ADMINISTRATIVO ─────────────────────────────────────────────────────
  async listarAdmin(req: Request, res: Response) {
    const filtros = {
      dataInicio: req.query.dataInicio
        ? String(req.query.dataInicio)
        : undefined,
      dataFim: req.query.dataFim ? String(req.query.dataFim) : undefined,
      status: req.query.status ? String(req.query.status) : undefined,
      servicoId: req.query.servicoId
        ? Number(req.query.servicoId)
        : undefined,
      busca: req.query.busca ? String(req.query.busca).trim() : undefined,
    };

    const [agendamentos, configuracao, statusGoogle, bloqueios] = await Promise.all([
      servicoAgendamento.listarAdmin(filtros),
      servicoAgendamento.obterConfiguracao(),
      servicoGoogleCalendar.obterStatusConexao(),
      servicoAgendamento.listarBloqueios(),
    ]);

    return res.json({
      sucesso: true,
      dados: {
        agendamentos,
        configuracao,
        statusGoogle,
        bloqueios,
      },
    });
  },

  async criarManualAdmin(req: Request, res: Response) {
    const parsed = validacaoAgendamentoAdmin.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({
        sucesso: false,
        erro: {
          codigo: "VALIDACAO_FALHOU",
          mensagem:
            parsed.error.issues[0]?.message || "Dados inválidos para agendamento.",
        },
      });
    }

    try {
      const criado = await servicoAgendamento.criarAgendamento({
        ...parsed.data,
        ipOrigem: extrairIp(req),
        origem: "PAINEL_ADMIN",
      });

      const usuario = (req as any).usuario;
      await servicoAuditoria.registrar({
        usuarioId: usuario?.id,
        usuarioNome: usuario?.nome,
        usuarioEmail: usuario?.email,
        acao: "CRIAR",
        modulo: "AGENDAMENTOS",
        descricao: `Agendamento manual ${criado.codigoProtocolo} criado para ${criado.clienteNome} (${criado.dataAgendamento} ${criado.horaInicio})`,
        ip: extrairIp(req),
      });

      return res.status(201).json({ sucesso: true, dados: criado });
    } catch (erro: any) {
      return res.status(400).json({
        sucesso: false,
        erro: {
          codigo: "ERRO_CRIAR_AGENDAMENTO",
          mensagem: erro?.message || "Erro ao criar agendamento.",
        },
      });
    }
  },

  async atualizarStatusAdmin(req: Request, res: Response) {
    const id = Number(req.params.id);
    const parsed = validacaoStatusAgendamento.safeParse(req.body);
    if (!id || !parsed.success) {
      return res.status(400).json({
        sucesso: false,
        erro: {
          codigo: "VALIDACAO_FALHOU",
          mensagem: "ID ou status inválido.",
        },
      });
    }

    try {
      const atualizado = await servicoAgendamento.atualizarStatus(
        id,
        parsed.data.status
      );

      const usuario = (req as any).usuario;
      await servicoAuditoria.registrar({
        usuarioId: usuario?.id,
        usuarioNome: usuario?.nome,
        usuarioEmail: usuario?.email,
        acao: "ATUALIZAR_STATUS",
        modulo: "AGENDAMENTOS",
        descricao: `Status do agendamento ${atualizado.codigoProtocolo} alterado para ${atualizado.status}`,
        ip: extrairIp(req),
      });

      return res.json({ sucesso: true, dados: atualizado });
    } catch (erro: any) {
      return res.status(400).json({
        sucesso: false,
        erro: {
          codigo: "ERRO_STATUS_AGENDAMENTO",
          mensagem: erro?.message || "Não foi possível atualizar o status.",
        },
      });
    }
  },

  async remarcarAdmin(req: Request, res: Response) {
    const id = Number(req.params.id);
    const parsed = validacaoRemarcacaoAdmin.safeParse(req.body);
    if (!id || !parsed.success) {
      return res.status(400).json({
        sucesso: false,
        erro: {
          codigo: "VALIDACAO_FALHOU",
          mensagem:
            parsed.error?.issues[0]?.message ||
            "Dados inválidos para remarcação.",
        },
      });
    }

    try {
      const atualizado = await servicoAgendamento.remarcar(id, parsed.data);

      const usuario = (req as any).usuario;
      await servicoAuditoria.registrar({
        usuarioId: usuario?.id,
        usuarioNome: usuario?.nome,
        usuarioEmail: usuario?.email,
        acao: "REMARCAR",
        modulo: "AGENDAMENTOS",
        descricao: `Agendamento ${atualizado.codigoProtocolo} remarcado para ${atualizado.dataAgendamento} ${atualizado.horaInicio}`,
        ip: extrairIp(req),
      });

      return res.json({ sucesso: true, dados: atualizado });
    } catch (erro: any) {
      return res.status(400).json({
        sucesso: false,
        erro: {
          codigo: "ERRO_REMARCAR",
          mensagem: erro?.message || "Falha ao remarcar agendamento.",
        },
      });
    }
  },

  async obterConfiguracaoAdmin(_req: Request, res: Response) {
    const [configuracao, bloqueios, statusGoogle] = await Promise.all([
      servicoAgendamento.obterConfiguracao(),
      servicoAgendamento.listarBloqueios(),
      servicoGoogleCalendar.obterStatusConexao(),
    ]);
    return res.json({
      sucesso: true,
      dados: { configuracao, bloqueios, statusGoogle },
    });
  },

  async salvarConfiguracaoAdmin(req: Request, res: Response) {
    const parsed = validacaoAgendaConfiguracao.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({
        sucesso: false,
        erro: {
          codigo: "VALIDACAO_FALHOU",
          mensagem:
            parsed.error.issues[0]?.message ||
            "Configurações da agenda inválidas.",
        },
      });
    }

    const configuracao = await servicoAgendamento.salvarConfiguracao(
      parsed.data
    );

    const usuario = (req as any).usuario;
    await servicoAuditoria.registrar({
      usuarioId: usuario?.id,
      usuarioNome: usuario?.nome,
      usuarioEmail: usuario?.email,
      acao: "CONFIGURAR",
      modulo: "AGENDAMENTOS",
      descricao: "Configurações de expediente e Google Calendar atualizadas.",
      ip: extrairIp(req),
    });

    return res.json({ sucesso: true, dados: configuracao });
  },

  async criarBloqueioAdmin(req: Request, res: Response) {
    const parsed = validacaoAgendaBloqueio.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({
        sucesso: false,
        erro: {
          codigo: "VALIDACAO_FALHOU",
          mensagem:
            parsed.error.issues[0]?.message || "Dados do bloqueio inválidos.",
        },
      });
    }

    const bloqueio = await servicoAgendamento.criarBloqueio(parsed.data);
    return res.status(201).json({ sucesso: true, dados: bloqueio });
  },

  async removerBloqueioAdmin(req: Request, res: Response) {
    const id = Number(req.params.id);
    if (!id) {
      return res.status(400).json({
        sucesso: false,
        erro: { codigo: "ID_INVALIDO", mensagem: "ID de bloqueio inválido." },
      });
    }
    await servicoAgendamento.removerBloqueio(id);
    return res.json({ sucesso: true });
  },

  // ── GOOGLE CALENDAR OAUTH 2.0 ──────────────────────────────────────────
  async iniciarOAuthGoogleAdmin(req: Request, res: Response) {
    try {
      const usuario = (req as any).usuario;
      const url = servicoGoogleCalendar.gerarUrlAutorizacaoOAuth(
        Number(usuario?.id || 0)
      );
      return res.json({ sucesso: true, dados: { urlAutorizacao: url } });
    } catch (erro: any) {
      return res.status(400).json({
        sucesso: false,
        erro: {
          codigo: "OAUTH_NAO_CONFIGURADO",
          mensagem:
            erro?.message || "Credenciais OAuth do Google não configuradas.",
        },
      });
    }
  },

  async callbackOAuthGoogle(req: Request, res: Response) {
    const code = String(req.query.code || "");
    const state = String(req.query.state || "");
    const erroGoogle = String(req.query.error || "");
    const destinoBase = `${urlFrontend}/admin/agendamentos/configuracoes`;

    if (erroGoogle) {
      return res.redirect(
        `${destinoBase}?google_erro=${encodeURIComponent(erroGoogle)}`
      );
    }

    const stateValido = servicoGoogleCalendar.validarStateOAuth(state);
    if (!code || !stateValido) {
      return res.redirect(
        `${destinoBase}?google_erro=${encodeURIComponent(
          "Sessão OAuth inválida ou expirada. Tente conectar novamente."
        )}`
      );
    }

    try {
      const { emailConectado } =
        await servicoGoogleCalendar.processarCallbackOAuth(
          code,
          stateValido.usuarioId
        );
      // Sincroniza imediatamente todos os agendamentos pendentes/com erro para o Google Agenda + Meet
      const relatorioSync = await servicoAgendamento
        .sincronizarPendentesGoogleCalendar()
        .catch(() => ({ sincronizados: 0 }));

      return res.redirect(
        `${destinoBase}?google_conectado=1&email=${encodeURIComponent(
          emailConectado
        )}&sincronizados=${relatorioSync.sincronizados}`
      );
    } catch (erro: any) {
      return res.redirect(
        `${destinoBase}?google_erro=${encodeURIComponent(
          erro?.message || "Falha ao concluir conexão com Google Agenda."
        )}`
      );
    }
  },

  async testarConexaoGoogleAdmin(_req: Request, res: Response) {
    const config = await servicoAgendamento.obterConfiguracao();
    const teste = await servicoGoogleCalendar.testarConexao(
      config.googleCalendarId
    );
    return res.json({ sucesso: teste.sucesso, dados: teste });
  },

  async listarEventosGoogleAdmin(req: Request, res: Response) {
    const config = await servicoAgendamento.obterConfiguracao();
    const agora = new Date();
    const padraoMin = new Date(agora.getFullYear(), agora.getMonth() - 1, 1).toISOString();
    const padraoMax = new Date(agora.getFullYear(), agora.getMonth() + 2, 0, 23, 59, 59).toISOString();

    const timeMin = req.query.timeMin ? String(req.query.timeMin) : padraoMin;
    const timeMax = req.query.timeMax ? String(req.query.timeMax) : padraoMax;

    const resultado = await servicoGoogleCalendar.listarEventos({
      calendarId: config.googleCalendarId,
      timeMinIso: timeMin,
      timeMaxIso: timeMax,
    });
    return res.json({ sucesso: true, dados: resultado });
  },

  async desconectarGoogleAdmin(_req: Request, res: Response) {
    await servicoGoogleCalendar.desconectar();
    return res.json({ sucesso: true });
  },

  async sincronizarPendentesAdmin(req: Request, res: Response) {
    const status = await servicoGoogleCalendar.obterStatusConexao();
    if (!status.conectado) {
      return res.status(400).json({
        sucesso: false,
        erro: {
          codigo: "GOOGLE_DESCONECTADO",
          mensagem: status.mensagem,
        },
      });
    }

    const resultado = await servicoAgendamento.sincronizarPendentesGoogleCalendar();
    const usuario = (req as any).usuario;
    await servicoAuditoria.registrar({
      usuarioId: usuario?.id,
      usuarioNome: usuario?.nome,
      usuarioEmail: usuario?.email,
      acao: "SINCRONIZAR_GOOGLE_AGENDA",
      modulo: "AGENDAMENTOS",
      descricao: `Re-sincronização Google Agenda/Meet: ${resultado.sincronizados}/${resultado.totalVerificados} sincronizado(s).`,
      ip: extrairIp(req),
    });

    return res.json({ sucesso: true, dados: resultado });
  },

  async sincronizarIndividualAdmin(req: Request, res: Response) {
    const id = Number(req.params.id);
    if (!id) {
      return res.status(400).json({
        sucesso: false,
        erro: { codigo: "ID_INVALIDO", mensagem: "ID de agendamento inválido." },
      });
    }

    try {
      const resultado = await servicoAgendamento.sincronizarAgendamentoComGoogle(id);
      if (!resultado.sincronizado) {
        return res.status(400).json({
          sucesso: false,
          erro: {
            codigo: "FALHA_SYNC_GOOGLE",
            mensagem: resultado.erro || "Não foi possível sincronizar com o Google Agenda/Meet.",
          },
        });
      }
      return res.json({ sucesso: true, dados: resultado });
    } catch (erro: any) {
      return res.status(400).json({
        sucesso: false,
        erro: { codigo: "FALHA_SYNC_GOOGLE", mensagem: erro?.message || "Erro ao sincronizar." },
      });
    }
  },

  async reenviarEmailMeetAdmin(req: Request, res: Response) {
    const id = Number(req.params.id);
    if (!id) {
      return res.status(400).json({
        sucesso: false,
        erro: { codigo: "ID_INVALIDO", mensagem: "ID de agendamento inválido." },
      });
    }
    try {
      const resultado = await servicoAgendamento.reenviarEmailConfirmacao(id);
      if (!resultado.clienteEnviado && !resultado.adminEnviado) {
        return res.status(400).json({
          sucesso: false,
          erro: {
            codigo: "FALHA_ENVIO_EMAIL",
            mensagem: "Não foi possível enviar o e-mail (verifique SMTP/Hostinger Mail no servidor).",
          },
        });
      }
      return res.json({ sucesso: true, dados: resultado });
    } catch (erro: any) {
      return res.status(400).json({
        sucesso: false,
        erro: { codigo: "FALHA_ENVIO_EMAIL", mensagem: erro?.message || "Erro ao enviar e-mail." },
      });
    }
  },

  // ── CRUD DE SERVIÇOS DA AGENDA ─────────────────────────────────────────
  async listarServicosAdmin(_req: Request, res: Response) {
    const servicos = await servicoAgendamento.listarServicosAdmin();
    return res.json({ sucesso: true, dados: servicos });
  },

  async criarServicoAdmin(req: Request, res: Response) {
    const parsed = validacaoServicoAgenda.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({
        sucesso: false,
        erro: {
          codigo: "VALIDACAO_FALHOU",
          mensagem: parsed.error.issues[0]?.message || "Dados do serviço inválidos.",
        },
      });
    }
    const criado = await servicoAgendamento.criarServicoAdmin(parsed.data);
    return res.status(201).json({ sucesso: true, dados: criado });
  },

  async atualizarServicoAdmin(req: Request, res: Response) {
    const id = Number(req.params.id);
    const parsed = validacaoServicoAgenda.safeParse(req.body);
    if (!id || !parsed.success) {
      return res.status(400).json({
        sucesso: false,
        erro: {
          codigo: "VALIDACAO_FALHOU",
          mensagem: parsed.error?.issues[0]?.message || "Dados do serviço inválidos.",
        },
      });
    }
    try {
      const atualizado = await servicoAgendamento.atualizarServicoAdmin(id, parsed.data);
      return res.json({ sucesso: true, dados: atualizado });
    } catch (erro: any) {
      return res.status(404).json({
        sucesso: false,
        erro: { codigo: "NAO_ENCONTRADO", mensagem: erro?.message || "Serviço não encontrado." },
      });
    }
  },

  async excluirServicoAdmin(req: Request, res: Response) {
    const id = Number(req.params.id);
    if (!id) {
      return res.status(400).json({
        sucesso: false,
        erro: { codigo: "ID_INVALIDO", mensagem: "ID de serviço inválido." },
      });
    }
    const resultado = await servicoAgendamento.excluirServicoAdmin(id);
    return res.json({ sucesso: true, dados: resultado });
  },
};
