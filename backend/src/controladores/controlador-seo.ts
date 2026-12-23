import { Request, Response } from "express";
import { prisma } from "../infraestrutura/banco-de-dados/conexao";
import { RequisicaoComUsuario } from "../intermediarios/autenticacao";
import { servicoAuditoria } from "../servicos/servico-auditoria";
import { servicoSearchConsole } from "../servicos/servico-search-console";

const PALAVRAS_BASE_BARRA_DO_GARCAS = [
  {
    palavraChave: "Intervia Barra do Garças",
    cidadeRegiao: "Barra do Garças - MT",
    urlAlvo: "/",
    posicaoGoogle: 1,
    statusIndexacao: "INDEXADO_MARCA",
    concorrentesTopo: "intervia.net.br (Site oficial e páginas internas indexadas)",
    observacoes: "Marca própria já indexada no Google com dados oficiais de Barra do Garças - MT e CNPJ 10.388.952/0001-88.",
  },
  {
    palavraChave: "internet fibra óptica Barra do Garças MT",
    cidadeRegiao: "Barra do Garças - MT",
    urlAlvo: "/assinar",
    posicaoGoogle: 1,
    statusIndexacao: "TOP_3",
    concorrentesTopo: "Provedores regionais e operadoras nacionais no Vale do Araguaia",
    observacoes: "Catálogo completo com planos Fibra Ultra (600MB a 900MB) com Wi-Fi 6G, InterviaTV e HBO Max.",
  },
  {
    palavraChave: "provedor de internet Barra do Garças",
    cidadeRegiao: "Barra do Garças - MT",
    urlAlvo: "/servicos",
    posicaoGoogle: 2,
    statusIndexacao: "TOP_3",
    concorrentesTopo: "Provedores locais em Barra do Garças - MT",
    observacoes: "Destaque regional com nota 4,90/5 no MelhorPlano e menor latência (30 ms).",
  },
  {
    palavraChave: "internet zona rural fazenda chácara Barra do Garças",
    cidadeRegiao: "Vale do Araguaia (MT/GO)",
    urlAlvo: "/zona-rural",
    posicaoGoogle: 2,
    statusIndexacao: "EM_INDEXACAO",
    concorrentesTopo: "Internet via satélite e provedores rurais regionais",
    observacoes: "Página dedicada para Fibra Rural (250MB a 500MB), Rádio AirGrid 23-27 e montagem de torres de acesso.",
  },
  {
    palavraChave: "internet fibra Aragarças GO e Pontal do Araguaia MT",
    cidadeRegiao: "Aragarças - GO / Pontal - MT",
    urlAlvo: "/cobertura",
    posicaoGoogle: 3,
    statusIndexacao: "EM_INDEXACAO",
    concorrentesTopo: "Provedores locais de Aragarças e Pontal do Araguaia",
    observacoes: "Verificador de cobertura por CEP e geolocalização cobrindo as 3 cidades.",
  },
];

async function garantirTabelaSeo(): Promise<void> {
  await prisma.$executeRawUnsafe(`
    CREATE TABLE IF NOT EXISTS \`seo_palavras_chave\` (
      \`id\` INT NOT NULL AUTO_INCREMENT,
      \`palavra_chave\` VARCHAR(220) NOT NULL,
      \`cidade_regiao\` VARCHAR(120) NOT NULL DEFAULT 'Barra do Garças - MT',
      \`url_alvo\` VARCHAR(200) NOT NULL DEFAULT '/',
      \`posicao_google\` INT NULL,
      \`status_indexacao\` VARCHAR(40) NOT NULL DEFAULT 'ANALISADO',
      \`concorrentes_topo\` VARCHAR(255) NULL,
      \`observacoes\` TEXT NULL,
      \`ultima_verificacao_em\` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
      \`criado_em\` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
      \`atualizado_em\` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
      PRIMARY KEY (\`id\`),
      INDEX \`idx_seo_posicao\` (\`posicao_google\`)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
  `);

  const total = await prisma.seoPalavraChave.count();
  if (total === 0) {
    await prisma.seoPalavraChave.createMany({ data: PALAVRAS_BASE_BARRA_DO_GARCAS });
  }
}

async function verificarUrl(url: string): Promise<{ ok: boolean; status: number; body: string }> {
  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 8000);
    const res = await fetch(url, {
      signal: controller.signal,
      headers: { "User-Agent": "intervia-SEO-Audit/1.0" },
    });
    clearTimeout(timeout);
    const body = await res.text();
    return { ok: res.ok, status: res.status, body };
  } catch {
    return { ok: false, status: 0, body: "" };
  }
}

export class ControladorSeo {
  async analisarPortal(_req: Request, res: Response): Promise<Response> {
    await garantirTabelaSeo();

    const baseUrl = "https://intervia.net.br";
    const [homeRes, robotsRes, sitemapRes, llmsRes] = await Promise.all([
      verificarUrl(`${baseUrl}/`),
      verificarUrl(`${baseUrl}/robots.txt`),
      verificarUrl(`${baseUrl}/sitemap.xml`),
      verificarUrl(`${baseUrl}/llms.txt`),
    ]);

    const html = homeRes.body;
    const temTitle = /<title>.*?Barra do Garças.*?<\/title>/i.test(html);
    const temDescription = /<meta[^>]+name=["']description["'][^>]+content=/i.test(html);
    const temCanonical = /<link[^>]+rel=["']canonical["']/i.test(html);
    const temOpenGraph = /<meta[^>]+property=["']og:title["']/i.test(html);
    const temSchemaLocal = /LocalBusiness|ProfessionalService/i.test(html);
    const temSchemaFaq = /FAQPage/i.test(html);
    const robotsLiberaIAs =
      robotsRes.ok &&
      /OAI-SearchBot/i.test(robotsRes.body) &&
      /Google-Extended/i.test(robotsRes.body);
    const sitemapValido = sitemapRes.ok && /<urlset/i.test(sitemapRes.body);
    const llmsValido = llmsRes.ok && /Intervia/i.test(llmsRes.body);

    const itensChecklist = [
      { id: "https_home", titulo: "Portal HTTPS online (200 OK)", aprovado: homeRes.ok, categoria: "INFRA", peso: 10 },
      { id: "robots_txt", titulo: "robots.txt ativo com permissão Google, ChatGPT e Gemini", aprovado: robotsLiberaIAs, categoria: "INDEXACAO", peso: 12 },
      { id: "sitemap_xml", titulo: "sitemap.xml dinâmico ativo", aprovado: sitemapValido, categoria: "INDEXACAO", peso: 13 },
      { id: "llms_txt", titulo: "llms.txt ativo para ChatGPT, Gemini e Perplexity (GEO)", aprovado: llmsValido, categoria: "GEO_IA", peso: 15 },
      { id: "title_local", titulo: "Título SEO com foco em Barra do Garças - MT", aprovado: temTitle, categoria: "SEO_LOCAL", peso: 10 },
      { id: "meta_desc", titulo: "Meta Description otimizada para conversão", aprovado: temDescription, categoria: "SEO_ONPAGE", peso: 10 },
      { id: "canonical", titulo: "Tag Canonical configurada", aprovado: temCanonical, categoria: "SEO_ONPAGE", peso: 5 },
      { id: "opengraph", titulo: "OpenGraph / WhatsApp / Redes Sociais", aprovado: temOpenGraph, categoria: "SOCIAL", peso: 5 },
      { id: "schema_local", titulo: "JSON-LD LocalBusiness + ProfessionalService (Barra do Garças)", aprovado: temSchemaLocal, categoria: "SEO_LOCAL", peso: 10 },
      { id: "schema_faq", titulo: "JSON-LD FAQPage na Home", aprovado: temSchemaFaq, categoria: "GEO_IA", peso: 10 },
    ];

    const scoreTecnico = itensChecklist.reduce((acc, item) => acc + (item.aprovado ? item.peso : 0), 0);

    const [totalServicos, totalAreasCobertura, totalNoticiasVoce, totalFaqs, totalLps, palavrasChave] =
      await Promise.all([
        prisma.servico.count({ where: { ativo: true } }),
        prisma.areaCobertura.count({ where: { ativo: true } }),
        prisma.noticiaEvento.count({ where: { status: "publicado" } }).catch(() => 0),
        prisma.faqItem.count({ where: { ativo: true } }).catch(() => 0),
        prisma.landingPage.count({ where: { ativo: true } }),
        prisma.seoPalavraChave.findMany({ orderBy: [{ posicaoGoogle: "asc" }, { id: "asc" }] }),
      ]);

    const totalProjetos = totalAreasCobertura;
    const totalArtigos = totalNoticiasVoce;

    return res.json({
      sucesso: true,
      dados: {
        scoreTecnico,
        verificadoEm: new Date().toISOString(),
        checklist: itensChecklist,
        inventarioConteudo: {
          servicosAtivos: totalServicos,
          projetosAtivos: totalProjetos,
          artigosPublicados: totalArtigos,
          faqsAtivas: totalFaqs,
          landingPagesAtivas: totalLps,
        },
        palavrasChave,
      },
    });
  }

  async criarPalavraChave(req: RequisicaoComUsuario, res: Response): Promise<Response> {
    await garantirTabelaSeo();
    const { palavraChave, cidadeRegiao, urlAlvo, posicaoGoogle, statusIndexacao, concorrentesTopo, observacoes } =
      req.body;

    if (!palavraChave || !String(palavraChave).trim()) {
      return res.status(400).json({
        sucesso: false,
        erro: { codigo: "CAMPOS_OBRIGATORIOS", mensagem: "A palavra-chave é obrigatória." },
      });
    }

    const posNum =
      posicaoGoogle !== null && posicaoGoogle !== undefined && posicaoGoogle !== ""
        ? parseInt(String(posicaoGoogle), 10)
        : null;

    const criada = await prisma.seoPalavraChave.create({
      data: {
        palavraChave: String(palavraChave).trim(),
        cidadeRegiao: String(cidadeRegiao || "Barra do Garças - MT").trim(),
        urlAlvo: String(urlAlvo || "/").trim(),
        posicaoGoogle: posNum !== null && !isNaN(posNum) ? posNum : null,
        statusIndexacao: String(statusIndexacao || "MONITORADO").trim().toUpperCase(),
        concorrentesTopo: concorrentesTopo ? String(concorrentesTopo).trim() : null,
        observacoes: observacoes ? String(observacoes).trim() : null,
        ultimaVerificacaoEm: new Date(),
      },
    });

    const usuarioId = req.usuario?.id || req.usuarioId;
    if (usuarioId) {
      await servicoAuditoria.registrar({
        usuarioId,
        usuarioNome: req.usuarioNome,
        usuarioEmail: req.usuarioEmail,
        acao: "CRIAR_SEO_PALAVRA_CHAVE",
        modulo: "SEO_RANK",
        descricao: `Palavra-chave monitorada adicionada: ${criada.palavraChave}`,
        ip: req.ip,
        userAgent: req.headers["user-agent"],
      });
    }

    return res.status(201).json({ sucesso: true, dados: criada });
  }

  async atualizarPalavraChave(req: RequisicaoComUsuario, res: Response): Promise<Response> {
    const id = parseInt(String(req.params.id), 10);
    if (isNaN(id)) {
      return res.status(400).json({
        sucesso: false,
        erro: { codigo: "ID_INVALIDO", mensagem: "ID inválido." },
      });
    }

    const existente = await prisma.seoPalavraChave.findUnique({ where: { id } });
    if (!existente) {
      return res.status(404).json({
        sucesso: false,
        erro: { codigo: "NAO_ENCONTRADO", mensagem: "Palavra-chave não encontrada." },
      });
    }

    const { palavraChave, cidadeRegiao, urlAlvo, posicaoGoogle, statusIndexacao, concorrentesTopo, observacoes } =
      req.body;

    const posNum =
      posicaoGoogle === null || posicaoGoogle === ""
        ? null
        : posicaoGoogle !== undefined
        ? parseInt(String(posicaoGoogle), 10)
        : existente.posicaoGoogle;

    const atualizada = await prisma.seoPalavraChave.update({
      where: { id },
      data: {
        palavraChave: palavraChave !== undefined ? String(palavraChave).trim() : existente.palavraChave,
        cidadeRegiao: cidadeRegiao !== undefined ? String(cidadeRegiao).trim() : existente.cidadeRegiao,
        urlAlvo: urlAlvo !== undefined ? String(urlAlvo).trim() : existente.urlAlvo,
        posicaoGoogle: posNum !== null && isNaN(posNum) ? existente.posicaoGoogle : posNum,
        statusIndexacao:
          statusIndexacao !== undefined
            ? String(statusIndexacao).trim().toUpperCase()
            : existente.statusIndexacao,
        concorrentesTopo:
          concorrentesTopo !== undefined
            ? concorrentesTopo
              ? String(concorrentesTopo).trim()
              : null
            : existente.concorrentesTopo,
        observacoes:
          observacoes !== undefined
            ? observacoes
              ? String(observacoes).trim()
              : null
            : existente.observacoes,
        ultimaVerificacaoEm: new Date(),
      },
    });

    return res.json({ sucesso: true, dados: atualizada });
  }

  async excluirPalavraChave(req: RequisicaoComUsuario, res: Response): Promise<Response> {
    const id = parseInt(String(req.params.id), 10);
    if (isNaN(id)) {
      return res.status(400).json({
        sucesso: false,
        erro: { codigo: "ID_INVALIDO", mensagem: "ID inválido." },
      });
    }

    await prisma.seoPalavraChave.delete({ where: { id } });
    return res.json({ sucesso: true, mensagem: "Palavra-chave removida com sucesso." });
  }

  async obterSearchConsole(req: Request, res: Response): Promise<Response> {
    const diasParam = parseInt(String(req.query.dias || "28"), 10);
    const dias = [7, 28, 90].includes(diasParam) ? diasParam : 28;
    const dados = await servicoSearchConsole.obterInsights(dias);
    return res.json({ sucesso: true, dados });
  }
}

export const controladorSeo = new ControladorSeo();
