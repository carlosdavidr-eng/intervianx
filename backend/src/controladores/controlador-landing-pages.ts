import { Request, Response } from "express";
import { bancoDeDados } from "../infraestrutura/banco-de-dados/conexao";
import { validacaoLandingPage } from "../validacoes/validacoes";
import { mediaEmbedService } from "../servicos/midia/MediaEmbedService";
import { planoServicoService } from "../servicos/planos/PlanoServicoService";

let tabelaLandingPagesVerificada = false;

export function sanitizarHtmlRico(html?: string | null): string {
  if (!html) return "";
  return html
    .replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, "")
    .replace(/\son\w+\s*=\s*["'][^"']*["']/gi, "")
    .replace(/\son\w+\s*=\s*[^\s>]+/gi, "")
    .replace(/javascript\s*:/gi, "");
}

function normalizarSlug(texto: string): string {
  return texto
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-");
}

export const LANDING_PAGE_INICIAL = {
  slug: "desenvolvimento-sistemas-sob-medida",
  titulo: "Transforme sua Operação com Sistemas Proprietários, IA e Tráfego de Alta Conversão",
  subtitulo:
    "Desenvolvemos plataformas web, aplicativos mobile, agentes de Inteligência Artificial no WhatsApp e máquinas de aquisição B2B para empresas que exigem escala e previsibilidade.",
  badgeTopo: "ENGENHARIA DE SOFTWARE & IA DE MISSÃO CRÍTICA",
  conteudoRicoHtml: `<h2>Por que operações líderes migram para ecossistemas proprietários da Intervia?</h2>
<p>Planilhas fragmentadas, sistemas engessados de prateleira e atendimento manual lento drenam a margem de lucro da sua empresa todos os dias. Na <strong>Intervia</strong>, desenhamos a arquitetura exata para o fluxo da sua operação.</p>
<ul>
  <li><strong>Código 100% Proprietário & Escalável:</strong> Arquitetura moderna em Node.js, Next.js, TypeScript e Cloud de alta disponibilidade.</li>
  <li><strong>Atendimento Comercial em 3 Segundos:</strong> Agentes de IA integrados à API Oficial do WhatsApp que qualificam, agendam e vendem 24/7.</li>
  <li><strong>Rastreabilidade Ponta a Ponta:</strong> Saiba exatamente qual campanha de Google Ads ou Meta Ads gerou cada contrato assinado no seu CRM.</li>
</ul>`,
  imagemDestaque: "/imagens/logo.png",
  videoUrl: null,
  textoCta: "SOLICITAR DIAGNÓSTICO EXECUTIVO GRATUITO",
  linkCta: "",
  whatsappMensagem:
    "Olá! Vim pela página de Engenharia de Software Sob Medida e gostaria de agendar um diagnóstico executivo para minha empresa.",
  textoUrgencia:
    "Agenda Técnica de Outubro/2026: Restam apenas 2 vagas para novos projetos de Engenharia Sob Demanda neste mês.",
  mostrarUrgencia: true,
  mostrarProvaSocial: true,
  mostrarFaq: true,
  mostrarStickyCtaMobile: true,
  diferenciaisJson: JSON.stringify([
    {
      icone: "Code2",
      titulo: "Sistemas Web & Apps Sob Medida",
      descricao:
        "Plataformas SaaS, ERPs customizados, portais corporativos e aplicativos iOS/Android nativos com performance extrema.",
    },
    {
      icone: "Bot",
      titulo: "Agentes de IA & CRM WhatsApp",
      descricao:
        "Automação inteligente de atendimento e vendas que responde leads em 3 segundos e integra direto ao seu funil.",
    },
    {
      icone: "TrendingUp",
      titulo: "Tráfego Pago Orientado a ROI",
      descricao:
        "Campanhas de alta intenção no Google Ads e Meta Ads com rastreamento server-side e otimização contínua de CAC.",
    },
    {
      icone: "ShieldCheck",
      titulo: "Segurança & Conformidade LGPD",
      descricao:
        "Infraestrutura blindada, backups automatizados, criptografia ponta a ponta e proteção rigorosa de dados.",
    },
  ]),
  faqJson: JSON.stringify([
    {
      pergunta: "Como funciona o Diagnóstico Executivo Gratuito?",
      resposta:
        "Um engenheiro de soluções sênior analisa os gargalos tecnológicos e comerciais da sua empresa em uma reunião estratégica de 30 minutos e apresenta um plano de arquitetura e ROI.",
    },
    {
      pergunta: "O código-fonte desenvolvido pertence à minha empresa?",
      resposta:
        "Sim. Em projetos sob encomenda, garantimos total transparência contratual, documentação técnica e propriedade intelectual conforme o escopo acordado.",
    },
    {
      pergunta: "Vocês integram o novo sistema com nosso ERP ou CRM atual?",
      resposta:
        "Sim! Desenvolvemos APIs REST/GraphQL e webhooks de alta resiliência para conectar seu ecossistema atual sem interrupção operacional.",
    },
  ]),
  tagPixelHead: null,
  utmSourcePadrao: "google_ads",
  utmCampaignPadrao: "engenharia_sob_medida_2026",
  metaTitulo: "Desenvolvimento de Sistemas Sob Medida, IA e Tráfego Pago | Intervia",
  metaDescricao:
    "Solicite um diagnóstico executivo com a Intervia. Engenharia de software sob medida, aplicativos mobile, CRM com IA no WhatsApp e tráfego pago B2B.",
  ativo: true,
};

export async function garantirTabelaESeedLandingPages(): Promise<void> {
  if (tabelaLandingPagesVerificada) return;
  try {
    await bancoDeDados.$executeRawUnsafe(`
      CREATE TABLE IF NOT EXISTS \`landing_pages\` (
        \`id\` INT NOT NULL AUTO_INCREMENT,
        \`slug\` VARCHAR(120) NOT NULL,
        \`titulo\` VARCHAR(255) NOT NULL,
        \`subtitulo\` TEXT NULL,
        \`badge_topo\` VARCHAR(100) NULL DEFAULT 'Alta Tecnologia & Performance',
        \`conteudo_rico_html\` LONGTEXT NOT NULL,
        \`imagem_destaque\` VARCHAR(255) NULL,
        \`video_url\` VARCHAR(255) NULL,
        \`texto_cta\` VARCHAR(100) NOT NULL DEFAULT 'Falar com Especialista no WhatsApp',
        \`link_cta\` VARCHAR(255) NULL,
        \`whatsapp_mensagem\` VARCHAR(255) NULL DEFAULT 'Olá! Vi o anúncio da Intervia e gostaria de solicitar uma proposta comercial.',
        \`texto_urgencia\` VARCHAR(255) NULL,
        \`mostrar_urgencia\` BOOLEAN NOT NULL DEFAULT FALSE,
        \`mostrar_prova_social\` BOOLEAN NOT NULL DEFAULT TRUE,
        \`mostrar_faq\` BOOLEAN NOT NULL DEFAULT TRUE,
        \`mostrar_sticky_cta_mobile\` BOOLEAN NOT NULL DEFAULT TRUE,
        \`faq_json\` LONGTEXT NULL,
        \`diferenciais_json\` LONGTEXT NULL,
        \`tag_pixel_head\` TEXT NULL,
        \`utm_source_padrao\` VARCHAR(100) NULL DEFAULT 'google_ads',
        \`utm_campaign_padrao\` VARCHAR(100) NULL,
        \`meta_titulo\` VARCHAR(255) NULL,
        \`meta_descricao\` TEXT NULL,
        \`total_visitas\` INT NOT NULL DEFAULT 0,
        \`total_conversoes\` INT NOT NULL DEFAULT 0,
        \`ativo\` BOOLEAN NOT NULL DEFAULT TRUE,
        \`data_inicio\` DATETIME NULL,
        \`data_fim\` DATETIME NULL,
        \`criado_em\` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
        \`atualizado_em\` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        PRIMARY KEY (\`id\`),
        UNIQUE INDEX \`landing_pages_slug_key\` (\`slug\` ASC),
        INDEX \`landing_pages_ativo_idx\` (\`ativo\` ASC),
        INDEX \`landing_pages_criado_em_idx\` (\`criado_em\` ASC)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    `);

    const total = await bancoDeDados.landingPage.count();
    if (total === 0) {
      await bancoDeDados.landingPage.create({
        data: LANDING_PAGE_INICIAL,
      });
    }

    tabelaLandingPagesVerificada = true;
  } catch (erro) {
    console.error("[LandingPages] Aviso ao verificar tabela/seed de landing pages:", erro);
  }
}

function formatarResposta(lp: any, planosVinculados?: any[]) {
  const visitas = Number(lp.totalVisitas || 0);
  const conversoes = Number(lp.totalConversoes || 0);
  const taxaConversao = visitas > 0 ? Number(((conversoes / visitas) * 100).toFixed(2)) : 0;
  const midiaTipo = lp.midiaTipo || (lp.videoUrl ? "youtube" : lp.bannerPath || lp.imagemDestaque ? "banner" : "nenhuma");
  const midiaUrl = lp.midiaUrl || lp.videoUrl || null;
  const bannerPath = lp.bannerPath || lp.imagemDestaque || null;
  const midiaEmbed = mediaEmbedService.resolverMidia(midiaTipo, midiaUrl, bannerPath);

  return {
    id: lp.id,
    slug: lp.slug,
    titulo: lp.titulo,
    subtitulo: lp.subtitulo,
    badgeTopo: lp.badgeTopo,
    corSelo: lp.corSelo || "#E40521",
    midiaTipo,
    midiaUrl,
    bannerPath,
    bannerLink: lp.bannerLink || null,
    bannerAlt: lp.bannerAlt || lp.titulo,
    midiaEmbed,
    categoriaPlanosId: lp.categoriaPlanosId ?? null,
    categoriaPlanos: lp.categoriaPlanos || null,
    ...(planosVinculados ? { planosVinculados } : {}),
    conteudoRicoHtml: lp.conteudoRicoHtml,
    imagemDestaque: lp.imagemDestaque,
    videoUrl: lp.videoUrl,
    textoCta: lp.textoCta,
    linkCta: lp.linkCta,
    whatsappMensagem: lp.whatsappMensagem,
    textoUrgencia: lp.textoUrgencia,
    mostrarUrgencia: Boolean(lp.mostrarUrgencia),
    mostrarProvaSocial: Boolean(lp.mostrarProvaSocial),
    mostrarFaq: Boolean(lp.mostrarFaq),
    mostrarStickyCtaMobile: Boolean(lp.mostrarStickyCtaMobile),
    faqJson: lp.faqJson,
    diferenciaisJson: lp.diferenciaisJson,
    tagPixelHead: lp.tagPixelHead,
    utmSourcePadrao: lp.utmSourcePadrao,
    utmCampaignPadrao: lp.utmCampaignPadrao,
    metaTitulo: lp.metaTitulo,
    metaDescricao: lp.metaDescricao,
    totalVisitas: visitas,
    totalConversoes: conversoes,
    taxaConversao,
    ativo: Boolean(lp.ativo),
    dataInicio: lp.dataInicio,
    dataFim: lp.dataFim,
    criadoEm: lp.criadoEm,
    atualizadoEm: lp.atualizadoEm,
  };
}

export const controladorLandingPages = {
  async listar(_requisicao: Request, resposta: Response): Promise<void> {
    await garantirTabelaESeedLandingPages();
    const agora = new Date();

    const paginas = await bancoDeDados.landingPage.findMany({
      where: {
        ativo: true,
        AND: [
          { OR: [{ dataInicio: null }, { dataInicio: { lte: agora } }] },
          { OR: [{ dataFim: null }, { dataFim: { gte: agora } }] },
        ],
      },
      orderBy: [{ criadoEm: "desc" }],
    });

    resposta.json({
      sucesso: true,
      dados: paginas.map((p) => formatarResposta(p)),
    });
  },

  async buscarPorSlug(requisicao: Request, resposta: Response): Promise<void> {
    await garantirTabelaESeedLandingPages();
    const slug = String(requisicao.params.slug || "").trim();
    const agora = new Date();

    const lp = await bancoDeDados.landingPage.findUnique({
      where: { slug },
      include: { categoriaPlanos: true },
    });

    if (!lp || !lp.ativo) {
      resposta.status(404).json({
        sucesso: false,
        erro: {
          codigo: "NAO_ENCONTRADO",
          mensagem: "Campanha ou Landing Page não encontrada ou encerrada.",
        },
      });
      return;
    }

    if ((lp.dataInicio && lp.dataInicio > agora) || (lp.dataFim && lp.dataFim < agora)) {
      resposta.status(404).json({
        sucesso: false,
        erro: {
          codigo: "CAMPANHA_EXPIRADA",
          mensagem: "Esta campanha promocional não está vigente no momento.",
        },
      });
      return;
    }

    // Incrementa contador de visitas de forma assíncrona sem bloquear a resposta
    bancoDeDados.landingPage
      .update({
        where: { id: lp.id },
        data: { totalVisitas: { increment: 1 } },
      })
      .catch(() => {});

    // Carrega planos reais vinculados à categoria configurada na LP (ou todos os rurais se LP rural)
    let planosVinculados = [] as any[];
    try {
      if (lp.slug.includes("rural")) {
        const todosPlanos = await planoServicoService.listarPublicos();
        planosVinculados = todosPlanos.filter(
          (p) => p.publicoAlvo === "chacara" || p.publicoAlvo === "fazenda"
        );
      } else if (lp.categoriaPlanos?.slug) {
        planosVinculados = await planoServicoService.listarPublicos({
          categoria: lp.categoriaPlanos.slug,
        });
      } else {
        planosVinculados = await planoServicoService.listarPublicos({ apenasDestaque: true });
      }
    } catch {
      planosVinculados = [];
    }

    resposta.json({
      sucesso: true,
      dados: formatarResposta(
        {
          ...lp,
          totalVisitas: Number(lp.totalVisitas || 0) + 1,
        },
        planosVinculados
      ),
    });
  },

  async registrarConversao(requisicao: Request, resposta: Response): Promise<void> {
    await garantirTabelaESeedLandingPages();
    const id = Number(requisicao.params.id);
    if (!Number.isFinite(id) || id <= 0) {
      resposta.status(400).json({
        sucesso: false,
        erro: { codigo: "ID_INVALIDO", mensagem: "ID de campanha inválido." },
      });
      return;
    }

    const existente = await bancoDeDados.landingPage.findUnique({ where: { id } });
    if (!existente) {
      resposta.status(404).json({
        sucesso: false,
        erro: { codigo: "NAO_ENCONTRADO", mensagem: "Landing Page não encontrada." },
      });
      return;
    }

    const atualizada = await bancoDeDados.landingPage.update({
      where: { id },
      data: { totalConversoes: { increment: 1 } },
    });

    resposta.json({
      sucesso: true,
      dados: {
        id: atualizada.id,
        totalVisitas: atualizada.totalVisitas,
        totalConversoes: atualizada.totalConversoes,
      },
      mensagem: "Conversão registrada com sucesso.",
    });
  },

  async listarAdmin(_requisicao: Request, resposta: Response): Promise<void> {
    await garantirTabelaESeedLandingPages();
    const paginas = await bancoDeDados.landingPage.findMany({
      include: { categoriaPlanos: true },
      orderBy: [{ criadoEm: "desc" }],
    });

    resposta.json({
      sucesso: true,
      dados: paginas.map((p) => formatarResposta(p)),
    });
  },

  async buscarPorId(requisicao: Request, resposta: Response): Promise<void> {
    await garantirTabelaESeedLandingPages();
    const id = Number(requisicao.params.id);
    const lp = await bancoDeDados.landingPage.findUnique({ where: { id } });

    if (!lp) {
      resposta.status(404).json({
        sucesso: false,
        erro: { codigo: "NAO_ENCONTRADO", mensagem: "Landing Page não encontrada." },
      });
      return;
    }

    resposta.json({
      sucesso: true,
      dados: formatarResposta(lp),
    });
  },

  async criar(requisicao: Request, resposta: Response): Promise<void> {
    await garantirTabelaESeedLandingPages();
    const resultado = validacaoLandingPage.safeParse(requisicao.body);

    if (!resultado.success) {
      resposta.status(400).json({
        sucesso: false,
        erro: {
          codigo: "VALIDACAO_FALHOU",
          mensagem: "Verifique os campos obrigatórios da Landing Page.",
          detalhes: resultado.error.issues.map((e: any) => ({
            campo: e.path.join("."),
            mensagem: e.message,
          })),
        },
      });
      return;
    }

    const dados = resultado.data;
    const slug = normalizarSlug(dados.slug || dados.titulo);

    const existente = await bancoDeDados.landingPage.findUnique({ where: { slug } });
    if (existente) {
      resposta.status(409).json({
        sucesso: false,
        erro: {
          codigo: "SLUG_DUPLICADO",
          mensagem: "Já existe uma Landing Page utilizando este slug de URL.",
        },
      });
      return;
    }

    const midiaTipo = dados.midiaTipo || "banner";
    const midiaResolvida = mediaEmbedService.resolverMidia(
      midiaTipo,
      dados.midiaUrl || dados.videoUrl || null,
      dados.bannerPath || dados.imagemDestaque || null
    );
    if (!midiaResolvida.valido) {
      resposta.status(400).json({
        sucesso: false,
        erro: {
          codigo: "MIDIA_INVALIDA",
          mensagem: midiaResolvida.erro || "Mídia informada não é permitida.",
        },
      });
      return;
    }

    const novaLp = await bancoDeDados.landingPage.create({
      data: {
        titulo: dados.titulo,
        slug,
        subtitulo: dados.subtitulo || null,
        badgeTopo: dados.badgeTopo || "Intervia Fibra Óptica • Alta Performance",
        corSelo: dados.corSelo || "#E40521",
        midiaTipo,
        midiaUrl: midiaTipo === "youtube" || midiaTipo === "instagram_reels" || midiaTipo === "x" ? midiaResolvida.urlOriginal : null,
        bannerPath: midiaTipo === "banner" ? midiaResolvida.urlOriginal : dados.bannerPath || null,
        bannerLink: dados.bannerLink || null,
        bannerAlt: dados.bannerAlt || dados.titulo,
        categoriaPlanosId: dados.categoriaPlanosId ?? null,
        conteudoRicoHtml: sanitizarHtmlRico(dados.conteudoRicoHtml),
        imagemDestaque: (midiaTipo === "banner" ? midiaResolvida.urlOriginal : dados.imagemDestaque) || null,
        videoUrl: midiaTipo === "youtube" ? midiaResolvida.urlOriginal : null,
        textoCta: dados.textoCta || "Contratar pelo WhatsApp",
        linkCta: dados.linkCta || null,
        whatsappMensagem:
          dados.whatsappMensagem ||
          "Olá! Vi a oferta oficial da Intervia Fibra Óptica e gostaria de verificar disponibilidade para meu endereço.",
        textoUrgencia: dados.textoUrgencia || null,
        mostrarUrgencia: dados.mostrarUrgencia ?? false,
        mostrarProvaSocial: dados.mostrarProvaSocial ?? true,
        mostrarFaq: dados.mostrarFaq ?? true,
        mostrarStickyCtaMobile: dados.mostrarStickyCtaMobile ?? true,
        faqJson: dados.faqJson || null,
        diferenciaisJson: dados.diferenciaisJson || null,
        tagPixelHead: dados.tagPixelHead || null,
        utmSourcePadrao: dados.utmSourcePadrao || "google_ads",
        utmCampaignPadrao: dados.utmCampaignPadrao || null,
        metaTitulo: dados.metaTitulo || null,
        metaDescricao: dados.metaDescricao || null,
        ativo: dados.ativo ?? true,
        dataInicio: dados.dataInicio ? new Date(dados.dataInicio) : null,
        dataFim: dados.dataFim ? new Date(dados.dataFim) : null,
      },
      include: { categoriaPlanos: true },
    });

    resposta.status(201).json({
      sucesso: true,
      dados: formatarResposta(novaLp),
      mensagem: "Landing Page criada com sucesso.",
    });
  },

  async atualizar(requisicao: Request, resposta: Response): Promise<void> {
    await garantirTabelaESeedLandingPages();
    const id = Number(requisicao.params.id);
    const resultado = validacaoLandingPage.safeParse(requisicao.body);

    if (!resultado.success) {
      resposta.status(400).json({
        sucesso: false,
        erro: {
          codigo: "VALIDACAO_FALHOU",
          mensagem: "Verifique os campos obrigatórios da Landing Page.",
          detalhes: resultado.error.issues.map((e: any) => ({
            campo: e.path.join("."),
            mensagem: e.message,
          })),
        },
      });
      return;
    }

    const existente = await bancoDeDados.landingPage.findUnique({ where: { id } });
    if (!existente) {
      resposta.status(404).json({
        sucesso: false,
        erro: { codigo: "NAO_ENCONTRADO", mensagem: "Landing Page não encontrada." },
      });
      return;
    }

    const dados = resultado.data;
    const slug = dados.slug ? normalizarSlug(dados.slug) : existente.slug;

    if (slug !== existente.slug) {
      const conflito = await bancoDeDados.landingPage.findUnique({ where: { slug } });
      if (conflito && conflito.id !== id) {
        resposta.status(409).json({
          sucesso: false,
          erro: {
            codigo: "SLUG_DUPLICADO",
            mensagem: "Já existe outra Landing Page utilizando este slug.",
          },
        });
        return;
      }
    }

    const midiaTipo = dados.midiaTipo ?? existente.midiaTipo ?? "banner";
    const midiaResolvida = mediaEmbedService.resolverMidia(
      midiaTipo,
      dados.midiaUrl !== undefined ? dados.midiaUrl : existente.midiaUrl,
      dados.bannerPath !== undefined ? dados.bannerPath : existente.bannerPath || existente.imagemDestaque
    );
    if (!midiaResolvida.valido) {
      resposta.status(400).json({
        sucesso: false,
        erro: {
          codigo: "MIDIA_INVALIDA",
          mensagem: midiaResolvida.erro || "Mídia informada não é permitida.",
        },
      });
      return;
    }

    const atualizada = await bancoDeDados.landingPage.update({
      where: { id },
      data: {
        titulo: dados.titulo,
        slug,
        subtitulo: dados.subtitulo ?? null,
        badgeTopo: dados.badgeTopo ?? existente.badgeTopo,
        corSelo: dados.corSelo ?? existente.corSelo,
        midiaTipo,
        midiaUrl: midiaTipo === "youtube" || midiaTipo === "instagram_reels" || midiaTipo === "x" ? midiaResolvida.urlOriginal : null,
        bannerPath: midiaTipo === "banner" ? midiaResolvida.urlOriginal : dados.bannerPath ?? existente.bannerPath,
        bannerLink: dados.bannerLink !== undefined ? dados.bannerLink || null : existente.bannerLink,
        bannerAlt: dados.bannerAlt !== undefined ? dados.bannerAlt || dados.titulo : existente.bannerAlt,
        categoriaPlanosId: dados.categoriaPlanosId !== undefined ? dados.categoriaPlanosId : existente.categoriaPlanosId,
        conteudoRicoHtml: sanitizarHtmlRico(dados.conteudoRicoHtml),
        imagemDestaque: (midiaTipo === "banner" ? midiaResolvida.urlOriginal : dados.imagemDestaque) ?? existente.imagemDestaque,
        videoUrl: midiaTipo === "youtube" ? midiaResolvida.urlOriginal : null,
        textoCta: dados.textoCta || "Contratar pelo WhatsApp",
        linkCta: dados.linkCta ?? null,
        whatsappMensagem: dados.whatsappMensagem ?? null,
        textoUrgencia: dados.textoUrgencia ?? null,
        mostrarUrgencia: dados.mostrarUrgencia ?? existente.mostrarUrgencia,
        mostrarProvaSocial: dados.mostrarProvaSocial ?? existente.mostrarProvaSocial,
        mostrarFaq: dados.mostrarFaq ?? existente.mostrarFaq,
        mostrarStickyCtaMobile: dados.mostrarStickyCtaMobile ?? existente.mostrarStickyCtaMobile,
        faqJson: dados.faqJson ?? null,
        diferenciaisJson: dados.diferenciaisJson ?? null,
        tagPixelHead: dados.tagPixelHead ?? null,
        utmSourcePadrao: dados.utmSourcePadrao ?? existente.utmSourcePadrao,
        utmCampaignPadrao: dados.utmCampaignPadrao ?? null,
        metaTitulo: dados.metaTitulo ?? null,
        metaDescricao: dados.metaDescricao ?? null,
        ativo: dados.ativo ?? existente.ativo,
        dataInicio: dados.dataInicio ? new Date(dados.dataInicio) : null,
        dataFim: dados.dataFim ? new Date(dados.dataFim) : null,
      },
      include: { categoriaPlanos: true },
    });

    resposta.json({
      sucesso: true,
      dados: formatarResposta(atualizada),
      mensagem: "Landing Page atualizada com sucesso.",
    });
  },

  async clonar(requisicao: Request, resposta: Response): Promise<void> {
    await garantirTabelaESeedLandingPages();
    const id = Number(requisicao.params.id);
    const original = await bancoDeDados.landingPage.findUnique({ where: { id } });

    if (!original) {
      resposta.status(404).json({
        sucesso: false,
        erro: { codigo: "NAO_ENCONTRADO", mensagem: "Landing Page original não encontrada." },
      });
      return;
    }

    const sufixo = Math.floor(100 + Math.random() * 900);
    const novoSlug = `${original.slug}-copia-${sufixo}`;

    const clone = await bancoDeDados.landingPage.create({
      data: {
        titulo: `${original.titulo} (Cópia #${sufixo})`,
        slug: novoSlug,
        subtitulo: original.subtitulo,
        badgeTopo: original.badgeTopo,
        conteudoRicoHtml: original.conteudoRicoHtml,
        imagemDestaque: original.imagemDestaque,
        videoUrl: original.videoUrl,
        textoCta: original.textoCta,
        linkCta: original.linkCta,
        whatsappMensagem: original.whatsappMensagem,
        textoUrgencia: original.textoUrgencia,
        mostrarUrgencia: original.mostrarUrgencia,
        mostrarProvaSocial: original.mostrarProvaSocial,
        mostrarFaq: original.mostrarFaq,
        mostrarStickyCtaMobile: original.mostrarStickyCtaMobile,
        faqJson: original.faqJson,
        diferenciaisJson: original.diferenciaisJson,
        tagPixelHead: original.tagPixelHead,
        utmSourcePadrao: original.utmSourcePadrao,
        utmCampaignPadrao: original.utmCampaignPadrao,
        metaTitulo: original.metaTitulo,
        metaDescricao: original.metaDescricao,
        ativo: false,
        totalVisitas: 0,
        totalConversoes: 0,
      },
    });

    resposta.status(201).json({
      sucesso: true,
      dados: formatarResposta(clone),
      mensagem: "Campanha clonada com sucesso (criada como pausada para revisão).",
    });
  },

  async alternarStatus(requisicao: Request, resposta: Response): Promise<void> {
    await garantirTabelaESeedLandingPages();
    const id = Number(requisicao.params.id);
    const existente = await bancoDeDados.landingPage.findUnique({ where: { id } });

    if (!existente) {
      resposta.status(404).json({
        sucesso: false,
        erro: { codigo: "NAO_ENCONTRADO", mensagem: "Landing Page não encontrada." },
      });
      return;
    }

    const novoStatus =
      typeof requisicao.body?.ativo === "boolean" ? requisicao.body.ativo : !existente.ativo;

    const atualizada = await bancoDeDados.landingPage.update({
      where: { id },
      data: { ativo: novoStatus },
    });

    resposta.json({
      sucesso: true,
      dados: formatarResposta(atualizada),
      mensagem: novoStatus
        ? "Campanha ativada e publicada com sucesso."
        : "Campanha pausada com sucesso.",
    });
  },

  async excluir(requisicao: Request, resposta: Response): Promise<void> {
    await garantirTabelaESeedLandingPages();
    const id = Number(requisicao.params.id);
    const existente = await bancoDeDados.landingPage.findUnique({ where: { id } });

    if (!existente) {
      resposta.status(404).json({
        sucesso: false,
        erro: { codigo: "NAO_ENCONTRADO", mensagem: "Landing Page não encontrada." },
      });
      return;
    }

    await bancoDeDados.landingPage.delete({ where: { id } });

    resposta.json({
      sucesso: true,
      mensagem: "Landing Page excluída com sucesso.",
    });
  },
};
