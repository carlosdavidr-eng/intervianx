import { Request, Response } from "express";
import { prisma } from "../infraestrutura/banco-de-dados/conexao";
import { formatarDataBrasil, formatarDataHoraBrasil } from "../utilitarios/data-hora";
import { RequisicaoComUsuario } from "../intermediarios/autenticacao";
import { servicoAuditoria } from "../servicos/servico-auditoria";
import { POLITICAS_OFICIAIS_LGPD_2026 } from "../dados/politicas-lgpd-2026";

export class ControladorPoliticas {
  /**
   * Lista todas as políticas públicas ativas
   */
  async listarPublicas(_requisicao: Request, resposta: Response): Promise<Response> {
    const politicas = await prisma.politicaInstitucional.findMany({
      where: { ativo: true },
      select: {
        id: true,
        slug: true,
        titulo: true,
        categoria: true,
        resumo: true,
        versao: true,
        dataVigencia: true,
        atualizadoEm: true,
      },
      orderBy: { id: "asc" },
    });

    const formatadas = politicas.map((p) => ({
      ...p,
      dataVigenciaFormatada: formatarDataBrasil(p.dataVigencia),
      atualizadoEmFormatado: formatarDataHoraBrasil(p.atualizadoEm),
    }));

    return resposta.json({
      sucesso: true,
      dados: formatadas,
    });
  }

  /**
   * Busca uma política pública por slug
   */
  async buscarPorSlug(requisicao: Request, resposta: Response): Promise<Response> {
    const slug = String(requisicao.params.slug);

    const politica = await prisma.politicaInstitucional.findFirst({
      where: { slug, ativo: true },
      include: {
        atualizadoPor: {
          select: {
            nome: true,
            cargo: true,
          },
        },
      },
    });

    if (!politica) {
      return resposta.status(404).json({
        sucesso: false,
        erro: {
          codigo: "POLITICA_NAO_ENCONTRADA",
          mensagem: `A política solicitada (${slug}) não foi encontrada ou está inativa.`,
        },
      });
    }

    return resposta.json({
      sucesso: true,
      dados: {
        ...politica,
        dataVigenciaFormatada: formatarDataBrasil(politica.dataVigencia),
        atualizadoEmFormatado: formatarDataHoraBrasil(politica.atualizadoEm),
      },
    });
  }

  /**
   * Lista todas as políticas para o painel administrativo
   */
  async listarAdmin(_requisicao: Request, resposta: Response): Promise<Response> {
    const politicas = await prisma.politicaInstitucional.findMany({
      include: {
        atualizadoPor: {
          select: {
            id: true,
            nome: true,
            email: true,
          },
        },
        _count: {
          select: {
            historico: true,
          },
        },
      },
      orderBy: { id: "asc" },
    });

    const formatadas = politicas.map((p) => ({
      ...p,
      dataVigenciaFormatada: formatarDataBrasil(p.dataVigencia),
      atualizadoEmFormatado: formatarDataHoraBrasil(p.atualizadoEm),
      totalRevisoes: p._count.historico,
    }));

    return resposta.json({
      sucesso: true,
      dados: formatadas,
    });
  }

  /**
   * Busca política por ID para edição administrativa
   */
  async buscarPorIdAdmin(requisicao: Request, resposta: Response): Promise<Response> {
    const id = parseInt(String(requisicao.params.id), 10);

    if (isNaN(id)) {
      return resposta.status(400).json({
        sucesso: false,
        erro: { codigo: "ID_INVALIDO", mensagem: "ID inválido." },
      });
    }

    const politica = await prisma.politicaInstitucional.findUnique({
      where: { id },
      include: {
        historico: {
          include: {
            alteradoPor: {
              select: { nome: true, email: true },
            },
          },
          orderBy: { criadoEm: "desc" },
        },
      },
    });

    if (!politica) {
      return resposta.status(404).json({
        sucesso: false,
        erro: { codigo: "NAO_ENCONTRADO", mensagem: "Política não encontrada." },
      });
    }

    return resposta.json({
      sucesso: true,
      dados: {
        ...politica,
        dataVigenciaFormatada: formatarDataBrasil(politica.dataVigencia),
        atualizadoEmFormatado: formatarDataHoraBrasil(politica.atualizadoEm),
        historico: politica.historico.map((h) => ({
          ...h,
          criadoEmFormatado: formatarDataHoraBrasil(h.criadoEm),
        })),
      },
    });
  }

  /**
   * Atualiza uma política institucional gerando nova versão e snapshot no histórico
   */
  async atualizar(requisicao: RequisicaoComUsuario, resposta: Response): Promise<Response> {
    const id = parseInt(String(requisicao.params.id), 10);
    const usuarioId = requisicao.usuario?.id || requisicao.usuarioId;

    if (isNaN(id)) {
      return resposta.status(400).json({
        sucesso: false,
        erro: { codigo: "ID_INVALIDO", mensagem: "ID inválido." },
      });
    }

    const { titulo, categoria, conteudoHtml, resumo, versao, ativo, obrigatoria, notasRevisao } =
      requisicao.body;

    const politicaAtual = await prisma.politicaInstitucional.findUnique({
      where: { id },
    });

    if (!politicaAtual) {
      return resposta.status(404).json({
        sucesso: false,
        erro: { codigo: "NAO_ENCONTRADO", mensagem: "Política não encontrada." },
      });
    }

    // Calcula a nova versão se não informada explicitamente
    let novaVersao = versao;
    if (!novaVersao || novaVersao === politicaAtual.versao) {
      const versaoNum = parseFloat(politicaAtual.versao) || 1.0;
      novaVersao = (versaoNum + 0.1).toFixed(1);
    }

    // Salva o snapshot da versão anterior no histórico
    await prisma.historicoPolitica.create({
      data: {
        politicaId: id,
        versao: politicaAtual.versao,
        conteudoHtml: politicaAtual.conteudoHtml,
        notasRevisao: notasRevisao || `Revisão e publicação da versão ${novaVersao}`,
        alteradoPorId: usuarioId || null,
      },
    });

    // Atualiza a política com o novo conteúdo e nova versão
    const politicaAtualizada = await prisma.politicaInstitucional.update({
      where: { id },
      data: {
        titulo: titulo ?? politicaAtual.titulo,
        categoria: categoria ?? politicaAtual.categoria,
        conteudoHtml: conteudoHtml ?? politicaAtual.conteudoHtml,
        resumo: resumo ?? politicaAtual.resumo,
        versao: novaVersao,
        ativo: ativo !== undefined ? Boolean(ativo) : politicaAtual.ativo,
        obrigatoria: obrigatoria !== undefined ? Boolean(obrigatoria) : politicaAtual.obrigatoria,
        dataVigencia: new Date(),
        atualizadoPorId: usuarioId || null,
      },
    });

    return resposta.json({
      sucesso: true,
      mensagem: `Política atualizada com sucesso para a versão ${novaVersao}!`,
      dados: {
        ...politicaAtualizada,
        dataVigenciaFormatada: formatarDataBrasil(politicaAtualizada.dataVigencia),
        atualizadoEmFormatado: formatarDataHoraBrasil(politicaAtualizada.atualizadoEm),
      },
    });
  }

  /**
   * Lista o histórico de versões de uma política
   */
  async listarHistorico(requisicao: Request, resposta: Response): Promise<Response> {
    const id = parseInt(String(requisicao.params.id), 10);

    if (isNaN(id)) {
      return resposta.status(400).json({
        sucesso: false,
        erro: { codigo: "ID_INVALIDO", mensagem: "ID inválido." },
      });
    }

    const historico = await prisma.historicoPolitica.findMany({
      where: { politicaId: id },
      include: {
        alteradoPor: {
          select: { nome: true, email: true },
        },
      },
      orderBy: { criadoEm: "desc" },
    });

    const formatados = historico.map((h) => ({
      ...h,
      criadoEmFormatado: formatarDataHoraBrasil(h.criadoEm),
    }));

    return resposta.json({
      sucesso: true,
      dados: formatados,
    });
  }

  /**
   * Cria uma nova política institucional no banco de dados
   */
  async criar(requisicao: RequisicaoComUsuario, resposta: Response): Promise<Response> {
    const usuarioId = requisicao.usuario?.id || requisicao.usuarioId;
    const { slug, titulo, categoria, conteudoHtml, resumo, versao, obrigatoria, ativo } =
      requisicao.body;

    const slugLimpo = String(slug || "")
      .trim()
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/[^a-z0-9-]+/g, "-")
      .replace(/^-+|-+$/g, "");

    if (!slugLimpo || !titulo || !categoria || !conteudoHtml) {
      return resposta.status(400).json({
        sucesso: false,
        erro: {
          codigo: "CAMPOS_OBRIGATORIOS",
          mensagem: "Informe título, slug, categoria e conteúdo HTML da política.",
        },
      });
    }

    const existente = await prisma.politicaInstitucional.findUnique({
      where: { slug: slugLimpo },
    });

    if (existente) {
      return resposta.status(409).json({
        sucesso: false,
        erro: {
          codigo: "SLUG_DUPLICADO",
          mensagem: `Já existe uma política cadastrada com o slug "${slugLimpo}".`,
        },
      });
    }

    const novaPolitica = await prisma.politicaInstitucional.create({
      data: {
        slug: slugLimpo,
        titulo: String(titulo).trim(),
        categoria: String(categoria).trim().toUpperCase(),
        conteudoHtml: String(conteudoHtml),
        resumo: resumo ? String(resumo).trim() : null,
        versao: versao ? String(versao).trim() : "1.0",
        obrigatoria: obrigatoria !== undefined ? Boolean(obrigatoria) : false,
        ativo: ativo !== undefined ? Boolean(ativo) : true,
        dataVigencia: new Date(),
        atualizadoPorId: usuarioId || null,
      },
    });

    if (usuarioId) {
      await servicoAuditoria.registrar({
        usuarioId,
        usuarioNome: requisicao.usuarioNome,
        usuarioEmail: requisicao.usuarioEmail,
        acao: "CRIAR_POLITICA",
        modulo: "POLITICAS_LGPD",
        descricao: `Nova política institucional criada: ${novaPolitica.titulo} (/${novaPolitica.slug})`,
        ip: requisicao.ip,
        userAgent: requisicao.headers["user-agent"],
      });
    }

    return resposta.status(201).json({
      sucesso: true,
      mensagem: "Política institucional criada com sucesso.",
      dados: {
        ...novaPolitica,
        dataVigenciaFormatada: formatarDataBrasil(novaPolitica.dataVigencia),
        atualizadoEmFormatado: formatarDataHoraBrasil(novaPolitica.atualizadoEm),
      },
    });
  }

  /**
   * Exclui uma política institucional não obrigatória
   */
  async excluir(requisicao: RequisicaoComUsuario, resposta: Response): Promise<Response> {
    const id = parseInt(String(requisicao.params.id), 10);
    const usuarioId = requisicao.usuario?.id || requisicao.usuarioId;

    if (isNaN(id)) {
      return resposta.status(400).json({
        sucesso: false,
        erro: { codigo: "ID_INVALIDO", mensagem: "ID inválido." },
      });
    }

    const politica = await prisma.politicaInstitucional.findUnique({ where: { id } });

    if (!politica) {
      return resposta.status(404).json({
        sucesso: false,
        erro: { codigo: "NAO_ENCONTRADO", mensagem: "Política não encontrada." },
      });
    }

    if (politica.obrigatoria) {
      return resposta.status(400).json({
        sucesso: false,
        erro: {
          codigo: "POLITICA_OBRIGATORIA",
          mensagem: "Políticas obrigatórias pela LGPD não podem ser excluídas, apenas editadas ou desativadas.",
        },
      });
    }

    await prisma.politicaInstitucional.delete({ where: { id } });

    if (usuarioId) {
      await servicoAuditoria.registrar({
        usuarioId,
        usuarioNome: requisicao.usuarioNome,
        usuarioEmail: requisicao.usuarioEmail,
        acao: "EXCLUIR_POLITICA",
        modulo: "POLITICAS_LGPD",
        descricao: `Política institucional excluída: ${politica.titulo} (/${politica.slug})`,
        ip: requisicao.ip,
        userAgent: requisicao.headers["user-agent"],
      });
    }

    return resposta.json({
      sucesso: true,
      mensagem: "Política institucional excluída com sucesso.",
    });
  }

  /**
   * Aplica/atualiza todas as 5 políticas institucionais para os textos oficiais LGPD 2026 (padrão Google Brasil)
   */
  async aplicarPadraoLgpd(requisicao: RequisicaoComUsuario, resposta: Response): Promise<Response> {
    const usuarioId = requisicao.usuario?.id || requisicao.usuarioId || null;
    const agora = new Date();
    const atualizadas: string[] = [];

    for (const item of POLITICAS_OFICIAIS_LGPD_2026) {
      const existente = await prisma.politicaInstitucional.findUnique({
        where: { slug: item.slug },
      });

      if (existente) {
        await prisma.historicoPolitica.create({
          data: {
            politicaId: existente.id,
            versao: existente.versao,
            conteudoHtml: existente.conteudoHtml,
            notasRevisao:
              "Snapshot automático anterior à aplicação do pacote oficial LGPD 2026 (modelo Google Brasil).",
            alteradoPorId: usuarioId,
          },
        });

        await prisma.politicaInstitucional.update({
          where: { id: existente.id },
          data: {
            titulo: item.titulo,
            categoria: item.categoria,
            versao: item.versao,
            obrigatoria: item.obrigatoria,
            ativo: item.ativo,
            resumo: item.resumo,
            conteudoHtml: item.conteudoHtml,
            dataVigencia: agora,
            atualizadoPorId: usuarioId,
          },
        });
      } else {
        await prisma.politicaInstitucional.create({
          data: {
            slug: item.slug,
            titulo: item.titulo,
            categoria: item.categoria,
            versao: item.versao,
            obrigatoria: item.obrigatoria,
            ativo: item.ativo,
            resumo: item.resumo,
            conteudoHtml: item.conteudoHtml,
            dataVigencia: agora,
            atualizadoPorId: usuarioId,
          },
        });
      }

      atualizadas.push(item.slug);
    }

    if (usuarioId) {
      await servicoAuditoria.registrar({
        usuarioId,
        usuarioNome: requisicao.usuarioNome,
        usuarioEmail: requisicao.usuarioEmail,
        acao: "APLICAR_PADRAO_LGPD_2026",
        modulo: "POLITICAS_LGPD",
        descricao: `Pacote oficial LGPD 2026 (modelo Google Brasil) aplicado para ${atualizadas.length} políticas: ${atualizadas.join(", ")}`,
        ip: requisicao.ip,
        userAgent: requisicao.headers["user-agent"],
      });
    }

    return resposta.json({
      sucesso: true,
      mensagem: "Todas as 5 políticas foram atualizadas para o padrão completo LGPD 2026.",
      dados: { atualizadas },
    });
  }
}

export const controladorPoliticas = new ControladorPoliticas();
