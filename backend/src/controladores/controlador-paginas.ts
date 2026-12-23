import { Request, Response } from "express";
import { bancoDeDados } from "../infraestrutura/banco-de-dados/conexao";
import { validacaoPagina } from "../validacoes/validacoes";

let seedPaginasVerificado = false;

const PAGINAS_PADRAO_SISTEMA = [
  {
    titulo: "Engenharia de Software e Inteligência Digital para Operações Críticas",
    slug: "quem-somos",
    descricao:
      "Sediada em Barra do Garças - MT e com atuação nacional, a Intervia une desenvolvimento proprietário, infraestrutura de missão crítica, Inteligência Artificial e Tráfego Pago sob um único centro de comando.",
    conteudo: `<h2>Arquitetura Pensada para Escalar</h2>
<p>A <strong>Intervia (10.388.952/0001-88)</strong> nasceu da necessidade real do mercado corporativo: empresas não precisam apenas de telas bonitas ou campanhas isoladas — elas precisam de <strong>ecossistemas tecnológicos integrados</strong> que gerem receita previsível, segurança operacional e velocidade de resposta.</p>
<p>Enquanto agências comuns terceirizam tecnologia e fábricas de software tradicionais ignoram a aquisição de clientes, nós unificamos <strong>Engenharia de Software Sob Demanda</strong>, <strong>Agentes de Inteligência Artificial</strong>, <strong>Infraestrutura Cloud/DevOps</strong> e <strong>Engenharia de Tráfego Pago</strong> em uma única operação.</p>
<h3>Missão</h3>
<p>Projetar, desenvolver e escalar softwares proprietários, ecossistemas de Inteligência Artificial e máquinas de aquisição digital que multipliquem a eficiência e o faturamento de nossos clientes.</p>
<h3>Visão</h3>
<p>Consolidar-se como referência nacional em engenharia de software de missão crítica e inteligência comercial integrada até 2028.</p>
<h3>Valores</h3>
<p>Código limpo e auditável, segurança por design (LGPD), transparência técnica absoluta e compromisso implacável com o ROI do cliente.</p>`,
    imagemPrincipal: "/imagens/logo.png",
    seoTitulo: "Quem Somos | Intervia — Engenharia de Software & IA",
    seoDescricao:
      "Conheça a Intervia (CNPJ 10.388.952/0001-88). Engenharia de software sob encomenda, agentes de IA, CRM WhatsApp e tráfego pago de alta performance.",
    seoCanonical: "https://intervia.net.br/quem-somos",
    ativo: true,
    ordem: 1,
  },
];

async function garantirPaginasPadrao(): Promise<void> {
  if (seedPaginasVerificado) return;
  try {
    for (const item of PAGINAS_PADRAO_SISTEMA) {
      await bancoDeDados.pagina.upsert({
        where: { slug: item.slug },
        update: {},
        create: item,
      });
    }
    seedPaginasVerificado = true;
  } catch (erro) {
    console.error("[Paginas] Aviso ao verificar páginas padrão:", erro);
  }
}

function formatarResposta(pagina: any) {
  return {
    id: pagina.id,
    titulo: pagina.titulo,
    slug: pagina.slug,
    descricao: pagina.descricao,
    conteudo: pagina.conteudo,
    imagemPrincipal: pagina.imagemPrincipal,
    seoTitulo: pagina.seoTitulo,
    seoDescricao: pagina.seoDescricao,
    seoCanonical: pagina.seoCanonical,
    ativo: pagina.ativo,
    ordem: pagina.ordem,
    dataCriacao: pagina.dataCriacao,
    dataAtualizacao: pagina.dataAtualizacao,
  };
}

export const controladorPaginas = {
  async listar(_requisicao: Request, resposta: Response): Promise<void> {
    await garantirPaginasPadrao();
    const paginas = await bancoDeDados.pagina.findMany({
      where: { ativo: true },
      orderBy: [{ ordem: "asc" }, { titulo: "asc" }],
    });

    resposta.json({
      sucesso: true,
      dados: paginas.map(formatarResposta),
    });
  },

  async listarAdmin(_requisicao: Request, resposta: Response): Promise<void> {
    await garantirPaginasPadrao();
    const paginas = await bancoDeDados.pagina.findMany({
      orderBy: [{ ordem: "asc" }, { titulo: "asc" }],
    });

    resposta.json({
      sucesso: true,
      dados: paginas.map(formatarResposta),
    });
  },

  async buscarPorSlug(requisicao: Request, resposta: Response): Promise<void> {
    await garantirPaginasPadrao();
    const slug = requisicao.params.slug as string;

    const pagina = await bancoDeDados.pagina.findUnique({
      where: { slug, ativo: true },
    });

    if (!pagina) {
      resposta.status(404).json({
        sucesso: false,
        erro: {
          codigo: "NAO_ENCONTRADO",
          mensagem: "Página não encontrada.",
        },
      });
      return;
    }

    resposta.json({
      sucesso: true,
      dados: formatarResposta(pagina),
    });
  },

  async buscarPorId(requisicao: Request, resposta: Response): Promise<void> {
    const id = Number(requisicao.params.id);

    const pagina = await bancoDeDados.pagina.findUnique({
      where: { id },
    });

    if (!pagina) {
      resposta.status(404).json({
        sucesso: false,
        erro: {
          codigo: "NAO_ENCONTRADO",
          mensagem: "Página não encontrada.",
        },
      });
      return;
    }

    resposta.json({
      sucesso: true,
      dados: formatarResposta(pagina),
    });
  },

  async criar(requisicao: Request, resposta: Response): Promise<void> {
    const resultado = validacaoPagina.safeParse(requisicao.body);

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
    const slug = dados.slug || dados.titulo.toLowerCase().replace(/\s+/g, "-").replace(/[^\w-]/g, "");

    const paginaExistente = await bancoDeDados.pagina.findUnique({
      where: { slug },
    });

    if (paginaExistente) {
      resposta.status(409).json({
        sucesso: false,
        erro: {
          codigo: "DUPLICADO",
          mensagem: "Já existe uma página com este slug.",
        },
      });
      return;
    }

    const pagina = await bancoDeDados.pagina.create({
      data: {
        titulo: dados.titulo,
        slug,
        descricao: dados.descricao || null,
        conteudo: dados.conteudo,
        imagemPrincipal: dados.imagemPrincipal || null,
        seoTitulo: dados.seoTitulo || null,
        seoDescricao: dados.seoDescricao || null,
        seoCanonical: dados.seoCanonical || null,
        ativo: dados.ativo ?? true,
        ordem: dados.ordem ?? 0,
      },
    });

    resposta.status(201).json({
      sucesso: true,
      dados: formatarResposta(pagina),
      mensagem: "Página criada com sucesso.",
    });
  },

  async atualizar(requisicao: Request, resposta: Response): Promise<void> {
    const id = Number(requisicao.params.id);
    const resultado = validacaoPagina.safeParse(requisicao.body);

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

    const paginaExistente = await bancoDeDados.pagina.findUnique({
      where: { id },
    });

    if (!paginaExistente) {
      resposta.status(404).json({
        sucesso: false,
        erro: {
          codigo: "NAO_ENCONTRADO",
          mensagem: "Página não encontrada.",
        },
      });
      return;
    }

    const dados = resultado.data;
    const slug = dados.slug || paginaExistente.slug;

    const pagina = await bancoDeDados.pagina.update({
      where: { id },
      data: {
        titulo: dados.titulo,
        slug,
        descricao: dados.descricao || undefined,
        conteudo: dados.conteudo,
        imagemPrincipal: dados.imagemPrincipal || undefined,
        seoTitulo: dados.seoTitulo || undefined,
        seoDescricao: dados.seoDescricao || undefined,
        seoCanonical: dados.seoCanonical || undefined,
        ativo: dados.ativo,
        ordem: dados.ordem,
      },
    });

    resposta.json({
      sucesso: true,
      dados: formatarResposta(pagina),
      mensagem: "Página atualizada com sucesso.",
    });
  },

  async excluir(requisicao: Request, resposta: Response): Promise<void> {
    const id = Number(requisicao.params.id);

    const paginaExistente = await bancoDeDados.pagina.findUnique({
      where: { id },
    });

    if (!paginaExistente) {
      resposta.status(404).json({
        sucesso: false,
        erro: {
          codigo: "NAO_ENCONTRADO",
          mensagem: "Página não encontrada.",
        },
      });
      return;
    }

    await bancoDeDados.pagina.delete({
      where: { id },
    });

    resposta.json({
      sucesso: true,
      mensagem: "Página excluída com sucesso.",
    });
  },
};