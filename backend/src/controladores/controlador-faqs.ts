import { Request, Response } from "express";
import { prisma } from "../infraestrutura/banco-de-dados/conexao";
import { RequisicaoComUsuario } from "../intermediarios/autenticacao";
import { servicoAuditoria } from "../servicos/servico-auditoria";

const FAQS_PADRAO_SEO_LOCAL = [
  {
    pergunta:
      "Qual empresa desenvolve sistemas sob medida, sites e tráfego pago em Barra do Garças - MT?",
    resposta:
      "A INTERVIA SOLUCOES DE INFORMATICA LTDA (CNPJ 10.388.952/0001-88), sediada em Barra do Garças - MT, é especializada em engenharia de software sob medida (sistemas web, ERPs, aplicativos e NFS-e Nacional), gestão de tráfego pago (Google Ads, Meta Ads e TikTok Ads) e CRM Omnichannel para WhatsApp com Inteligência Artificial, atendendo Barra do Garças, Pontal do Araguaia, Aragarças, todo o Mato Grosso e empresas de todo o Brasil.",
    categoria: "LOCAL_SEO",
    ordem: 1,
    ativo: true,
  },
  {
    pergunta: "Quanto custa criar um site profissional ou sistema web sob medida?",
    resposta:
      "O investimento varia conforme a complexidade, integrações e módulos necessários. Você pode simular prazos e faixas de valor instantaneamente na nossa Calculadora de Projetos online (/calculadora-projeto) ou solicitar um Diagnóstico Gratuito com proposta formal detalhada em até 24 horas.",
    categoria: "ORCAMENTO",
    ordem: 2,
    ativo: true,
  },
  {
    pergunta: "Como funciona a gestão de Tráfego Pago (Google Ads e Meta Ads) para empresas locais?",
    resposta:
      "Seguimos uma metodologia cíclica em 4 pilares — Tráfego, Engajamento, Conversão e Retenção. Estruturamos suas campanhas no Google Pesquisa, Google Maps, Instagram, Facebook e TikTok com foco em geração diária de leads no WhatsApp, acompanhamento de ROI/ROAS e páginas de alta conversão.",
    categoria: "TRAFEGO_PAGO",
    ordem: 3,
    ativo: true,
  },
  {
    pergunta: "O CRM WhatsApp com Inteligência Artificial atende meus clientes 24 horas por dia?",
    resposta:
      "Sim. Nosso CRM conecta seu WhatsApp a um agente de Inteligência Artificial treinado com as regras do seu negócio para responder dúvidas, qualificar leads, enviar catálogos ou orçamentos em segundos e transferir para um atendente humano apenas quando o cliente estiver pronto para fechar.",
    categoria: "CRM_IA",
    ordem: 4,
    ativo: true,
  },
  {
    pergunta: "Vocês entregam contrato formal, nota fiscal e suporte após a entrega?",
    resposta:
      "Sim. Todos os projetos e assessorias contam com contrato formal, emissão de Nota Fiscal de Serviço Eletrônica (NFS-e Nacional), conformidade integral com a LGPD (Lei nº 13.709/2018) e suporte técnico contínuo pós-deploy.",
    categoria: "CONTRATO",
    ordem: 5,
    ativo: true,
  },
];

async function garantirTabelaFaqs(): Promise<void> {
  await prisma.$executeRawUnsafe(`
    CREATE TABLE IF NOT EXISTS \`faqs_site\` (
      \`id\` INT NOT NULL AUTO_INCREMENT,
      \`pergunta\` VARCHAR(300) NOT NULL,
      \`resposta\` TEXT NOT NULL,
      \`categoria\` VARCHAR(60) NOT NULL DEFAULT 'GERAL',
      \`ordem\` INT NOT NULL DEFAULT 0,
      \`ativo\` TINYINT(1) NOT NULL DEFAULT 1,
      \`criado_em\` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
      \`atualizado_em\` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
      PRIMARY KEY (\`id\`),
      INDEX \`idx_faqs_ativo_ordem\` (\`ativo\`, \`ordem\`)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
  `);
}

export class ControladorFaqs {
  async listarPublicas(_req: Request, res: Response): Promise<Response> {
    try {
      const faqs = await prisma.faqItem.findMany({
        where: { ativo: true },
        orderBy: [{ ordem: "asc" }, { id: "asc" }],
      });
      return res.json({ sucesso: true, dados: faqs });
    } catch {
      return res.json({ sucesso: true, dados: FAQS_PADRAO_SEO_LOCAL });
    }
  }

  async listarAdmin(_req: Request, res: Response): Promise<Response> {
    await garantirTabelaFaqs();
    const faqs = await prisma.faqItem.findMany({
      orderBy: [{ ordem: "asc" }, { id: "asc" }],
    });
    return res.json({ sucesso: true, dados: faqs });
  }

  async buscarPorIdAdmin(req: Request, res: Response): Promise<Response> {
    const id = parseInt(String(req.params.id), 10);
    if (isNaN(id)) {
      return res.status(400).json({
        sucesso: false,
        erro: { codigo: "ID_INVALIDO", mensagem: "ID inválido." },
      });
    }
    const faq = await prisma.faqItem.findUnique({ where: { id } });
    if (!faq) {
      return res.status(404).json({
        sucesso: false,
        erro: { codigo: "NAO_ENCONTRADO", mensagem: "FAQ não encontrada." },
      });
    }
    return res.json({ sucesso: true, dados: faq });
  }

  async criar(req: RequisicaoComUsuario, res: Response): Promise<Response> {
    await garantirTabelaFaqs();
    const usuarioId = req.usuario?.id || req.usuarioId;
    const { pergunta, resposta, categoria, ordem, ativo } = req.body;

    if (!pergunta || !String(pergunta).trim() || !resposta || !String(resposta).trim()) {
      return res.status(400).json({
        sucesso: false,
        erro: { codigo: "CAMPOS_OBRIGATORIOS", mensagem: "Pergunta e resposta são obrigatórias." },
      });
    }

    const criada = await prisma.faqItem.create({
      data: {
        pergunta: String(pergunta).trim(),
        resposta: String(resposta).trim(),
        categoria: String(categoria || "GERAL").trim().toUpperCase(),
        ordem: Number.isFinite(Number(ordem)) ? Number(ordem) : 0,
        ativo: ativo !== undefined ? Boolean(ativo) : true,
      },
    });

    if (usuarioId) {
      await servicoAuditoria.registrar({
        usuarioId,
        usuarioNome: req.usuarioNome,
        usuarioEmail: req.usuarioEmail,
        acao: "CRIAR_FAQ",
        modulo: "FAQS_SEO",
        descricao: `FAQ criada: ${criada.pergunta.slice(0, 100)}`,
        ip: req.ip,
        userAgent: req.headers["user-agent"],
      });
    }

    return res.status(201).json({ sucesso: true, dados: criada });
  }

  async atualizar(req: RequisicaoComUsuario, res: Response): Promise<Response> {
    const id = parseInt(String(req.params.id), 10);
    if (isNaN(id)) {
      return res.status(400).json({
        sucesso: false,
        erro: { codigo: "ID_INVALIDO", mensagem: "ID inválido." },
      });
    }

    const existente = await prisma.faqItem.findUnique({ where: { id } });
    if (!existente) {
      return res.status(404).json({
        sucesso: false,
        erro: { codigo: "NAO_ENCONTRADO", mensagem: "FAQ não encontrada." },
      });
    }

    const { pergunta, resposta, categoria, ordem, ativo } = req.body;
    const atualizada = await prisma.faqItem.update({
      where: { id },
      data: {
        pergunta: pergunta !== undefined ? String(pergunta).trim() : existente.pergunta,
        resposta: resposta !== undefined ? String(resposta).trim() : existente.resposta,
        categoria: categoria !== undefined ? String(categoria).trim().toUpperCase() : existente.categoria,
        ordem: ordem !== undefined && Number.isFinite(Number(ordem)) ? Number(ordem) : existente.ordem,
        ativo: ativo !== undefined ? Boolean(ativo) : existente.ativo,
      },
    });

    const usuarioId = req.usuario?.id || req.usuarioId;
    if (usuarioId) {
      await servicoAuditoria.registrar({
        usuarioId,
        usuarioNome: req.usuarioNome,
        usuarioEmail: req.usuarioEmail,
        acao: "ATUALIZAR_FAQ",
        modulo: "FAQS_SEO",
        descricao: `FAQ atualizada (#${id}): ${atualizada.pergunta.slice(0, 100)}`,
        ip: req.ip,
        userAgent: req.headers["user-agent"],
      });
    }

    return res.json({ sucesso: true, dados: atualizada });
  }

  async excluir(req: RequisicaoComUsuario, res: Response): Promise<Response> {
    const id = parseInt(String(req.params.id), 10);
    if (isNaN(id)) {
      return res.status(400).json({
        sucesso: false,
        erro: { codigo: "ID_INVALIDO", mensagem: "ID inválido." },
      });
    }

    const existente = await prisma.faqItem.findUnique({ where: { id } });
    if (!existente) {
      return res.status(404).json({
        sucesso: false,
        erro: { codigo: "NAO_ENCONTRADO", mensagem: "FAQ não encontrada." },
      });
    }

    await prisma.faqItem.delete({ where: { id } });

    const usuarioId = req.usuario?.id || req.usuarioId;
    if (usuarioId) {
      await servicoAuditoria.registrar({
        usuarioId,
        usuarioNome: req.usuarioNome,
        usuarioEmail: req.usuarioEmail,
        acao: "EXCLUIR_FAQ",
        modulo: "FAQS_SEO",
        descricao: `FAQ excluída (#${id}): ${existente.pergunta.slice(0, 100)}`,
        ip: req.ip,
        userAgent: req.headers["user-agent"],
      });
    }

    return res.json({ sucesso: true, mensagem: "FAQ excluída com sucesso." });
  }

  async aplicarPadrao(req: RequisicaoComUsuario, res: Response): Promise<Response> {
    await garantirTabelaFaqs();
    const total = await prisma.faqItem.count();
    let inseridas = 0;

    if (total === 0) {
      await prisma.faqItem.createMany({ data: FAQS_PADRAO_SEO_LOCAL });
      inseridas = FAQS_PADRAO_SEO_LOCAL.length;
    } else {
      for (const item of FAQS_PADRAO_SEO_LOCAL) {
        const existe = await prisma.faqItem.findFirst({ where: { pergunta: item.pergunta } });
        if (!existe) {
          await prisma.faqItem.create({ data: item });
          inseridas++;
        }
      }
    }

    const usuarioId = req.usuario?.id || req.usuarioId;
    if (usuarioId) {
      await servicoAuditoria.registrar({
        usuarioId,
        usuarioNome: req.usuarioNome,
        usuarioEmail: req.usuarioEmail,
        acao: "APLICAR_FAQS_PADRAO_SEO",
        modulo: "FAQS_SEO",
        descricao: `Aplicação de FAQs padrão SEO Local/GEO (${inseridas} novas inseridas).`,
        ip: req.ip,
        userAgent: req.headers["user-agent"],
      });
    }

    return res.json({
      sucesso: true,
      mensagem:
        inseridas > 0
          ? `${inseridas} FAQ(s) estratégicas adicionadas com sucesso.`
          : "Todas as FAQs padrão já estão cadastradas.",
    });
  }
}

export const controladorFaqs = new ControladorFaqs();
