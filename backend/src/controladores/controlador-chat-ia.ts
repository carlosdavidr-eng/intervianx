import { Request, Response } from "express";
import { bancoDeDados } from "../infraestrutura/banco-de-dados/conexao";
import { ServicoLLM, MensagemChat } from "../servicos/servico-llm";
import { ServicoArmazenamentoLeadsChat, PayloadLeadChatArquivo, DadosMensagemHistorico } from "../servicos/servico-armazenamento-leads-chat";

export class ControladorChatIA {
  /**
   * Valida pré-cadastro e inicia a sessão de atendimento no chat
   * POST /api/chat/iniciar-sessao
   */
  public static async iniciarSessao(req: Request, res: Response): Promise<void> {
    try {
      const { nome, whatsapp, empresa } = req.body;

      if (!nome || typeof nome !== "string" || nome.trim().length < 2) {
        res.status(400).json({
          sucesso: false,
          erro: {
            codigo: "NOME_OBRIGATORIO",
            mensagem: "Por favor, informe seu nome para iniciar o atendimento.",
          },
        });
        return;
      }

      if (!whatsapp || typeof whatsapp !== "string" || whatsapp.replace(/\D/g, "").length < 10) {
        res.status(400).json({
          sucesso: false,
          erro: {
            codigo: "WHATSAPP_OBRIGATORIO",
            mensagem: "Por favor, informe um número de WhatsApp válido com DDD.",
          },
        });
        return;
      }

      const agora = new Date();
      const ano = agora.getFullYear();
      const mes = String(agora.getMonth() + 1).padStart(2, "0");
      const dia = String(agora.getDate()).padStart(2, "0");
      const aleatorio = Math.floor(10000 + Math.random() * 90000);
      const protocolo = `CHAT-${ano}${mes}${dia}-${aleatorio}`;
      const sessaoId = `sess_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`;

      const { dataFormatada } = ServicoArmazenamentoLeadsChat.obterDataHoraBrasilia();
      const ip = (req.headers["x-forwarded-for"] as string)?.split(",")[0] || req.socket.remoteAddress || "";
      const ipAnonimizado = ip ? ip.replace(/\.\d+$/, ".***") : null;
      const userAgent = req.headers["user-agent"] || null;

      const mensagemBoasVindas = `Olá, ${nome.trim()}! Seja muito bem-vindo(a) à **INTERVIA SOLUCOES DE INFORMATICA LTDA**! 🚀\n\nSou a especialista virtual em nossas soluções de Engenharia de Software, Gestão de Tráfego Pago de Alta Performance, Inteligência Artificial e Nuvem.\n\nComo posso ajudar o seu projeto hoje? Fique à vontade para perguntar sobre nossos serviços ou escolher um dos tópicos rápidos abaixo!`;

      const historicoInicial: DadosMensagemHistorico[] = [
        {
          autor: "ia",
          texto: mensagemBoasVindas,
          dataHora: dataFormatada,
        },
      ];
      const historicoJsonStr = JSON.stringify(historicoInicial);

      // 1. Gravação IMEDIATA no MySQL para que o lead nunca seja perdido
      try {
        await bancoDeDados.leadChat.upsert({
          where: { protocolo },
          update: {
            nome: nome.trim(),
            whatsapp: whatsapp.trim(),
            empresa: empresa ? empresa.trim() : null,
            historicoMensagensJson: historicoJsonStr,
          },
          create: {
            protocolo,
            nome: nome.trim(),
            whatsapp: whatsapp.trim(),
            empresa: empresa ? empresa.trim() : null,
            statusKanban: "INICIO_FUNIL",
            resumoInteresse: "Atendimento iniciado via Chat IA do Site",
            historicoMensagensJson: historicoJsonStr,
            duracaoSegundos: 0,
            motivoFinalizacao: "EM_ANDAMENTO",
            origem: "CHAT_IA_SITE",
            ipAnonimizado,
            userAgent,
          },
        });
        console.log(`[ControladorChatIA.iniciarSessao] Lead registrado no MySQL com protocolo: ${protocolo}`);
      } catch (errBanco: any) {
        console.error("[ControladorChatIA.iniciarSessao] Erro ao gravar lead no MySQL:", errBanco);
        // Fallback sem colunas opcionais se o esquema estiver desatualizado
        try {
          await bancoDeDados.leadChat.upsert({
            where: { protocolo },
            update: {
              nome: nome.trim(),
              whatsapp: whatsapp.trim(),
              empresa: empresa ? empresa.trim() : null,
              historicoMensagensJson: historicoJsonStr,
            },
            create: {
              protocolo,
              nome: nome.trim(),
              whatsapp: whatsapp.trim(),
              empresa: empresa ? empresa.trim() : null,
              statusKanban: "INICIO_FUNIL",
              resumoInteresse: "Atendimento iniciado via Chat IA do Site",
              historicoMensagensJson: historicoJsonStr,
              duracaoSegundos: 0,
              motivoFinalizacao: "EM_ANDAMENTO",
              origem: "CHAT_IA_SITE",
            },
          });
        } catch (errFallback: any) {
          console.error("[ControladorChatIA.iniciarSessao] Erro no fallback MySQL:", errFallback);
        }
      }

      // 2. Gravação IMEDIATA em arquivo JSON de backup
      try {
        await ServicoArmazenamentoLeadsChat.salvarLeadEmArquivoJson({
          protocolo,
          dataHoraServidor: dataFormatada,
          fusoHorario: "America/Sao_Paulo (UTC-3)",
          lead: {
            nome: nome.trim(),
            whatsapp: whatsapp.trim(),
            empresa: empresa ? empresa.trim() : null,
            origem: "CHAT_IA_SITE",
          },
          sessao: {
            sessaoId,
            duracaoSegundos: 0,
            motivoFinalizacao: "EM_ANDAMENTO",
            totalMensagens: 1,
            ipAnonimizado,
            userAgent,
          },
          historicoConversa: historicoInicial,
        });
      } catch (errArquivo: any) {
        console.error("[ControladorChatIA.iniciarSessao] Erro ao salvar arquivo JSON:", errArquivo);
      }

      res.status(200).json({
        sucesso: true,
        dados: {
          protocolo,
          sessaoId,
          nome: nome.trim(),
          whatsapp: whatsapp.trim(),
          empresa: empresa ? empresa.trim() : null,
          dataHoraInicio: dataFormatada,
          mensagemBoasVindas,
        },
      });
    } catch (erro: any) {
      console.error("[ControladorChatIA.iniciarSessao] Erro:", erro);
      res.status(500).json({
        sucesso: false,
        erro: {
          codigo: "ERRO_INICIAR_SESSAO",
          mensagem: "Falha ao iniciar sessão de atendimento.",
        },
      });
    }
  }

  /**
   * Processa a mensagem do usuário via RAG Gemini
   * POST /api/chat/mensagem
   */
  public static async enviarMensagem(req: Request, res: Response): Promise<void> {
    try {
      const { mensagem, historico, nome, empresa, protocolo } = req.body;

      if (!mensagem || typeof mensagem !== "string" || mensagem.trim().length === 0) {
        res.status(400).json({
          sucesso: false,
          erro: {
            codigo: "MENSAGEM_VAZIA",
            mensagem: "A mensagem não pode estar vazia.",
          },
        });
        return;
      }

      const historicoFormatado: MensagemChat[] = Array.isArray(historico) ? historico : [];
      const respostaIa = await ServicoLLM.gerarResposta(
        mensagem.trim(),
        historicoFormatado,
        nome ? String(nome).trim() : undefined,
        empresa ? String(empresa).trim() : undefined
      );

      const { dataFormatada } = ServicoArmazenamentoLeadsChat.obterDataHoraBrasilia();

      // Atualiza o histórico no banco MySQL em segundo plano em tempo real
      if (protocolo && typeof protocolo === "string") {
        const ultimoHistorico = historicoFormatado[historicoFormatado.length - 1];
        let historicoAtualizado: MensagemChat[];

        if (ultimoHistorico && ultimoHistorico.autor === "usuario" && ultimoHistorico.texto === mensagem.trim()) {
          historicoAtualizado = [
            ...historicoFormatado,
            { autor: "ia", texto: respostaIa, dataHora: dataFormatada },
          ];
        } else {
          historicoAtualizado = [
            ...historicoFormatado,
            { autor: "usuario", texto: mensagem.trim(), dataHora: dataFormatada },
            { autor: "ia", texto: respostaIa, dataHora: dataFormatada },
          ];
        }

        bancoDeDados.leadChat.updateMany({
          where: { protocolo },
          data: {
            historicoMensagensJson: JSON.stringify(historicoAtualizado),
            motivoFinalizacao: "EM_ANDAMENTO",
          },
        }).catch((err: any) => console.warn("[enviarMensagem] Atualização de histórico:", err.message));
      }

      res.status(200).json({
        sucesso: true,
        dados: {
          resposta: respostaIa,
          dataHora: dataFormatada,
        },
      });
    } catch (erro: any) {
      console.error("[ControladorChatIA.enviarMensagem] Erro:", erro);
      res.status(500).json({
        sucesso: false,
        erro: {
          codigo: "ERRO_PROCESSAR_MENSAGEM",
          mensagem: "Falha ao processar mensagem com a IA.",
        },
      });
    }
  }

  /**
   * Finaliza a sessão do chat e salva o lead no MySQL (tabela leads_chat) e em arquivo JSON
   * POST /api/chat/finalizar-sessao
   */
  public static async finalizarSessao(req: Request, res: Response): Promise<void> {
    try {
      const {
        protocolo,
        sessaoId,
        nome,
        whatsapp,
        empresa,
        historico,
        duracaoSegundos,
        motivoFinalizacao,
      } = req.body;

      if (!nome || !whatsapp) {
        res.status(400).json({
          sucesso: false,
          erro: {
            codigo: "DADOS_INSUFICIENTES",
            mensagem: "Nome e WhatsApp são obrigatórios para salvar o lead.",
          },
        });
        return;
      }

      const { dataFormatada } = ServicoArmazenamentoLeadsChat.obterDataHoraBrasilia();
      const ip = (req.headers["x-forwarded-for"] as string)?.split(",")[0] || req.socket.remoteAddress || "";
      const ipAnonimizado = ip ? ip.replace(/\.\d+$/, ".***") : null;
      const userAgent = req.headers["user-agent"] || null;

      let historicoArray = Array.isArray(historico) ? historico : [];

      // Preserva o histórico mais completo existente no banco caso o cliente envie um estado anterior
      const protocoloFinal = protocolo || `CHAT-${Date.now()}`;
      try {
        const leadExistente = await bancoDeDados.leadChat.findUnique({
          where: { protocolo: protocoloFinal },
          select: { historicoMensagensJson: true },
        });
        if (leadExistente?.historicoMensagensJson) {
          const historicoBanco = JSON.parse(leadExistente.historicoMensagensJson);
          if (Array.isArray(historicoBanco) && historicoBanco.length > historicoArray.length) {
            historicoArray = historicoBanco;
          }
        }
      } catch {}

      const historicoJsonStr = JSON.stringify(historicoArray);

      // Gera resumo executivo inteligente com a IA
      const resumoInteresse = await ServicoLLM.gerarResumoConversa(historicoArray, nome, empresa);

      const duracao = Number(duracaoSegundos) || 0;
      const motivo = motivoFinalizacao || "TIMEOUT_5MIN";

      // 1. Persistência no Banco de Dados MySQL (Tabela leads_chat)
      let leadSalvoBanco;
      try {
        leadSalvoBanco = await bancoDeDados.leadChat.upsert({
          where: { protocolo: protocoloFinal },
          update: {
            nome: nome.trim(),
            whatsapp: whatsapp.trim(),
            empresa: empresa ? empresa.trim() : null,
            historicoMensagensJson: historicoJsonStr,
            duracaoSegundos: duracao,
            motivoFinalizacao: motivo,
            resumoInteresse,
          },
          create: {
            protocolo: protocoloFinal,
            nome: nome.trim(),
            whatsapp: whatsapp.trim(),
            empresa: empresa ? empresa.trim() : null,
            statusKanban: "INICIO_FUNIL",
            resumoInteresse,
            historicoMensagensJson: historicoJsonStr,
            duracaoSegundos: duracao,
            motivoFinalizacao: motivo,
            origem: "CHAT_IA_SITE",
            ipAnonimizado,
            userAgent,
          },
        });
        console.log(`[ControladorChatIA.finalizarSessao] Lead salvo com sucesso no MySQL (ID: ${leadSalvoBanco?.id})`);
      } catch (erroBanco: any) {
        console.error("[ControladorChatIA.finalizarSessao] Erro ao gravar no MySQL:", erroBanco);
        // Fallback sem colunas opcionais
        try {
          leadSalvoBanco = await bancoDeDados.leadChat.upsert({
            where: { protocolo: protocoloFinal },
            update: {
              nome: nome.trim(),
              whatsapp: whatsapp.trim(),
              empresa: empresa ? empresa.trim() : null,
              historicoMensagensJson: historicoJsonStr,
              duracaoSegundos: duracao,
              motivoFinalizacao: motivo,
              resumoInteresse,
            },
            create: {
              protocolo: protocoloFinal,
              nome: nome.trim(),
              whatsapp: whatsapp.trim(),
              empresa: empresa ? empresa.trim() : null,
              statusKanban: "INICIO_FUNIL",
              resumoInteresse,
              historicoMensagensJson: historicoJsonStr,
              duracaoSegundos: duracao,
              motivoFinalizacao: motivo,
              origem: "CHAT_IA_SITE",
            },
          });
        } catch (errFallbackFinal: any) {
          console.error("[ControladorChatIA.finalizarSessao] Erro no fallback MySQL:", errFallbackFinal);
        }
      }

      // 2. Persistência em Arquivo JSON Individual no Backend
      const payloadArquivo: PayloadLeadChatArquivo = {
        protocolo: protocoloFinal,
        dataHoraServidor: dataFormatada,
        fusoHorario: "America/Sao_Paulo (UTC-3)",
        lead: {
          nome: nome.trim(),
          whatsapp: whatsapp.trim(),
          empresa: empresa ? empresa.trim() : null,
          origem: "CHAT_IA_SITE",
        },
        sessao: {
          sessaoId: sessaoId || `sess_${Date.now()}`,
          duracaoSegundos: duracao,
          motivoFinalizacao: motivo,
          totalMensagens: historicoArray.length,
          ipAnonimizado,
          userAgent,
        },
        historicoConversa: historicoArray,
      };

      let caminhoArquivoJson = "";
      try {
        caminhoArquivoJson = await ServicoArmazenamentoLeadsChat.salvarLeadEmArquivoJson(payloadArquivo);
      } catch (erroArquivo: any) {
        console.error("[ControladorChatIA.finalizarSessao] Erro ao gravar arquivo JSON:", erroArquivo);
      }

      res.status(200).json({
        sucesso: true,
        mensagem: "Lead e conversa salvos com sucesso!",
        dados: {
          protocolo: protocoloFinal,
          resumoInteresse,
          idBanco: leadSalvoBanco?.id || null,
          arquivoJsonGerado: !!caminhoArquivoJson,
          dataHora: dataFormatada,
        },
      });
    } catch (erro: any) {
      console.error("[ControladorChatIA.finalizarSessao] Erro geral:", erro);
      res.status(500).json({
        sucesso: false,
        erro: {
          codigo: "ERRO_FINALIZAR_SESSAO",
          mensagem: "Falha ao finalizar e salvar sessão.",
        },
      });
    }
  }

  /**
   * Retorna perguntas rápidas sugeridas para o chat
   * GET /api/chat/sugestoes
   */
  public static async obterSugestoes(_req: Request, res: Response): Promise<void> {
    const sugestoes = [
      {
        id: 1,
        icone: "📈",
        titulo: "Tráfego Pago (R$ 600/mês)",
        pergunta: "Como funciona a Gestão de Tráfego Pago por R$ 600,00/mês e a certificação de BM?",
      },
      {
        id: 2,
        icone: "💻",
        titulo: "Sistemas & Web Apps",
        pergunta: "Quais tecnologias vocês usam para desenvolver sistemas e portais web sob medida?",
      },
      {
        id: 3,
        icone: "📱",
        titulo: "Apps Mobile Offline",
        pergunta: "Como funciona o desenvolvimento de apps mobile para equipes de campo com funcionamento offline?",
      },
      {
        id: 4,
        icone: "🤖",
        titulo: "Bots & Agentes de IA",
        pergunta: "Como vocês criam agentes de IA para atender no WhatsApp 24/7 sem alucinações?",
      },
    ];

    res.status(200).json({
      sucesso: true,
      dados: sugestoes,
    });
  }
}
