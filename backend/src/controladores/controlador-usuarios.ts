import { Request, Response } from "express";
import bcrypt from "bcryptjs";
import { bancoDeDados } from "../infraestrutura/banco-de-dados/conexao";
import { validacaoUsuario } from "../validacoes/validacoes";
import { RequisicaoComUsuario } from "../intermediarios/autenticacao";
import { servicoAuditoria } from "../servicos/servico-auditoria";
import { obterIpRequisicao, validarSenhaForte } from "../utilitarios/seguranca-acesso";

function formatarResposta(usuario: any) {
  return {
    id: usuario.id,
    nome: usuario.nome,
    email: usuario.email,
    avatar: usuario.avatar,
    cargo: usuario.cargo,
    bio: usuario.bio,
    perfil: usuario.perfil,
    ativo: usuario.ativo,
    tentativasLogin: usuario.tentativasLogin || 0,
    bloqueadoAte: usuario.bloqueadoAte || null,
    ultimoLogin: usuario.ultimoLogin || null,
    ultimoIp: usuario.ultimoIp || null,
    dataCriacao: usuario.dataCriacao,
    dataAtualizacao: usuario.dataAtualizacao,
  };
}

export const controladorUsuarios = {
  async listar(_requisicao: Request, resposta: Response): Promise<void> {
    const usuarios = await bancoDeDados.usuario.findMany({
      where: { ativo: true },
      orderBy: [{ nome: "asc" }],
    });
    resposta.json({ sucesso: true, dados: usuarios.map(formatarResposta) });
  },

  async listarAdmin(_requisicao: Request, resposta: Response): Promise<void> {
    const usuarios = await bancoDeDados.usuario.findMany({
      orderBy: [{ dataCriacao: "desc" }],
    });
    resposta.json({ sucesso: true, dados: usuarios.map(formatarResposta) });
  },

  async buscarPorId(requisicao: Request, resposta: Response): Promise<void> {
    const id = Number(requisicao.params.id);
    const usuario = await bancoDeDados.usuario.findUnique({ where: { id } });
    if (!usuario) {
      resposta.status(404).json({
        sucesso: false,
        erro: { codigo: "NAO_ENCONTRADO", mensagem: "Usuário não encontrado." },
      });
      return;
    }
    resposta.json({ sucesso: true, dados: formatarResposta(usuario) });
  },

  async criar(requisicao: Request, resposta: Response): Promise<void> {
    const req = requisicao as RequisicaoComUsuario;
    const resultado = validacaoUsuario.safeParse(requisicao.body);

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
    const existente = await bancoDeDados.usuario.findUnique({
      where: { email: dados.email.toLowerCase().trim() },
    });

    if (existente) {
      resposta.status(409).json({
        sucesso: false,
        erro: { codigo: "DUPLICADO", mensagem: "Já existe um usuário com este e-mail." },
      });
      return;
    }

    // Se informou senha, validar força
    let senhaCriptografada: string | null = null;
    if (dados.senha && dados.senha.trim().length > 0) {
      const validacaoSenha = validarSenhaForte(dados.senha);
      if (!validacaoSenha.valido) {
        resposta.status(400).json({
          sucesso: false,
          erro: { codigo: "SENHA_FRACA", mensagem: validacaoSenha.mensagem },
        });
        return;
      }
      senhaCriptografada = await bcrypt.hash(dados.senha, 10);
    }

    const usuario = await bancoDeDados.usuario.create({
      data: {
        nome: dados.nome,
        email: dados.email.toLowerCase().trim(),
        senha: senhaCriptografada,
        avatar: dados.avatar || null,
        cargo: dados.cargo || null,
        bio: dados.bio || null,
        perfil: dados.perfil || "editor",
        ativo: dados.ativo ?? true,
      },
    });

    await servicoAuditoria.registrar({
      usuarioId: req.usuarioId,
      usuarioNome: req.usuarioNome,
      usuarioEmail: req.usuarioEmail,
      acao: "USUARIO_CRIADO",
      modulo: "USUARIOS",
      descricao: `Novo usuário criado: ${usuario.nome} (${usuario.email}) com perfil ${usuario.perfil}.`,
      ip: obterIpRequisicao(requisicao),
      userAgent: requisicao.headers["user-agent"],
    });

    resposta.status(201).json({
      sucesso: true,
      dados: formatarResposta(usuario),
      mensagem: "Usuário criado com sucesso.",
    });
  },

  async atualizar(requisicao: Request, resposta: Response): Promise<void> {
    const req = requisicao as RequisicaoComUsuario;
    const id = Number(requisicao.params.id);
    const resultado = validacaoUsuario.safeParse(requisicao.body);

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

    const existente = await bancoDeDados.usuario.findUnique({ where: { id } });
    if (!existente) {
      resposta.status(404).json({
        sucesso: false,
        erro: { codigo: "NAO_ENCONTRADO", mensagem: "Usuário não encontrado." },
      });
      return;
    }

    const dados = resultado.data;
    let senhaCriptografada: string | undefined = undefined;

    if (dados.senha && dados.senha.trim().length > 0) {
      const validacaoSenha = validarSenhaForte(dados.senha);
      if (!validacaoSenha.valido) {
        resposta.status(400).json({
          sucesso: false,
          erro: { codigo: "SENHA_FRACA", mensagem: validacaoSenha.mensagem },
        });
        return;
      }
      senhaCriptografada = await bcrypt.hash(dados.senha, 10);
    }

    const usuario = await bancoDeDados.usuario.update({
      where: { id },
      data: {
        nome: dados.nome,
        email: dados.email.toLowerCase().trim(),
        senha: senhaCriptografada,
        avatar: dados.avatar || undefined,
        cargo: dados.cargo || undefined,
        bio: dados.bio || undefined,
        perfil: dados.perfil,
        ativo: dados.ativo,
      },
    });

    await servicoAuditoria.registrar({
      usuarioId: req.usuarioId,
      usuarioNome: req.usuarioNome,
      usuarioEmail: req.usuarioEmail,
      acao: "USUARIO_ATUALIZADO",
      modulo: "USUARIOS",
      descricao: `Usuário ${usuario.nome} (${usuario.email}) atualizado. Perfil: ${usuario.perfil}, Ativo: ${usuario.ativo}.`,
      ip: obterIpRequisicao(requisicao),
      userAgent: requisicao.headers["user-agent"],
    });

    resposta.json({
      sucesso: true,
      dados: formatarResposta(usuario),
      mensagem: "Usuário atualizado com sucesso.",
    });
  },

  async alternarStatus(requisicao: Request, resposta: Response): Promise<void> {
    const req = requisicao as RequisicaoComUsuario;
    const id = Number(requisicao.params.id);

    if (id === req.usuarioId) {
      resposta.status(400).json({
        sucesso: false,
        erro: { codigo: "AUTO_DESATIVACAO_PROIBIDA", mensagem: "Você não pode desativar seu próprio usuário." },
      });
      return;
    }

    const existente = await bancoDeDados.usuario.findUnique({ where: { id } });
    if (!existente) {
      resposta.status(404).json({
        sucesso: false,
        erro: { codigo: "NAO_ENCONTRADO", mensagem: "Usuário não encontrado." },
      });
      return;
    }

    const novoStatus = !existente.ativo;
    const usuario = await bancoDeDados.usuario.update({
      where: { id },
      data: {
        ativo: novoStatus,
        // Se estiver ativando, destrava tentativas
        tentativasLogin: novoStatus ? 0 : existente.tentativasLogin,
        bloqueadoAte: novoStatus ? null : existente.bloqueadoAte,
      },
    });

    // Se desativou, revoga todas as sessões ativas
    if (!novoStatus) {
      await bancoDeDados.usuarioSessao.updateMany({
        where: { usuarioId: id, revogado: false },
        data: { revogado: true, motivoRevogacao: "CONTA_DESATIVADA_ADMIN" },
      });
    }

    await servicoAuditoria.registrar({
      usuarioId: req.usuarioId,
      usuarioNome: req.usuarioNome,
      usuarioEmail: req.usuarioEmail,
      acao: novoStatus ? "USUARIO_REATIVADO" : "USUARIO_DESATIVADO",
      modulo: "USUARIOS",
      descricao: `Usuário ${usuario.nome} (${usuario.email}) foi ${novoStatus ? "reativado" : "desativado"}.`,
      ip: obterIpRequisicao(requisicao),
      userAgent: requisicao.headers["user-agent"],
    });

    resposta.json({
      sucesso: true,
      dados: formatarResposta(usuario),
      mensagem: `Usuário ${novoStatus ? "ativado" : "desativado"} com sucesso.`,
    });
  },

  async resetarSenha(requisicao: Request, resposta: Response): Promise<void> {
    const req = requisicao as RequisicaoComUsuario;
    const id = Number(requisicao.params.id);
    const { novaSenha } = requisicao.body;

    if (!novaSenha) {
      resposta.status(400).json({
        sucesso: false,
        erro: { codigo: "SENHA_OBRIGATORIA", mensagem: "Informe a nova senha temporária." },
      });
      return;
    }

    const validacao = validarSenhaForte(novaSenha);
    if (!validacao.valido) {
      resposta.status(400).json({
        sucesso: false,
        erro: { codigo: "SENHA_FRACA", mensagem: validacao.mensagem },
      });
      return;
    }

    const usuario = await bancoDeDados.usuario.findUnique({ where: { id } });
    if (!usuario) {
      resposta.status(404).json({
        sucesso: false,
        erro: { codigo: "NAO_ENCONTRADO", mensagem: "Usuário não encontrado." },
      });
      return;
    }

    const novoHash = await bcrypt.hash(novaSenha, 10);
    await bancoDeDados.usuario.update({
      where: { id },
      data: {
        senha: novoHash,
        tentativasLogin: 0,
        bloqueadoAte: null,
      },
    });

    // Revoga todas as sessões anteriores
    await bancoDeDados.usuarioSessao.updateMany({
      where: { usuarioId: id, revogado: false },
      data: { revogado: true, motivoRevogacao: "SENHA_RESETADA_POR_ADMIN" },
    });

    await servicoAuditoria.registrar({
      usuarioId: req.usuarioId,
      usuarioNome: req.usuarioNome,
      usuarioEmail: req.usuarioEmail,
      acao: "SENHA_RESETADA_ADMIN",
      modulo: "USUARIOS",
      descricao: `Senha do usuário ${usuario.nome} (${usuario.email}) foi redefinida pelo administrador.`,
      ip: obterIpRequisicao(requisicao),
      userAgent: requisicao.headers["user-agent"],
    });

    resposta.json({
      sucesso: true,
      mensagem: `Senha de ${usuario.nome} redefinida com sucesso.`,
    });
  },

  async excluir(requisicao: Request, resposta: Response): Promise<void> {
    const req = requisicao as RequisicaoComUsuario;
    const id = Number(requisicao.params.id);

    if (id === req.usuarioId) {
      resposta.status(400).json({
        sucesso: false,
        erro: { codigo: "AUTO_EXCLUSAO_PROIBIDA", mensagem: "Você não pode excluir sua própria conta enquanto estiver logado." },
      });
      return;
    }

    const existente = await bancoDeDados.usuario.findUnique({ where: { id } });
    if (!existente) {
      resposta.status(404).json({
        sucesso: false,
        erro: { codigo: "NAO_ENCONTRADO", mensagem: "Usuário não encontrado." },
      });
      return;
    }

    await bancoDeDados.usuario.delete({ where: { id } });

    await servicoAuditoria.registrar({
      usuarioId: req.usuarioId,
      usuarioNome: req.usuarioNome,
      usuarioEmail: req.usuarioEmail,
      acao: "USUARIO_EXCLUIDO",
      modulo: "USUARIOS",
      descricao: `Usuário ${existente.nome} (${existente.email}) foi excluído definitivamente.`,
      ip: obterIpRequisicao(requisicao),
      userAgent: requisicao.headers["user-agent"],
    });

    resposta.json({ sucesso: true, mensagem: "Usuário excluído com sucesso." });
  },
};