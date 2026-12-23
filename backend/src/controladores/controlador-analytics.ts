import { Request, Response } from "express";
import { bancoDeDados } from "../infraestrutura/banco-de-dados/conexao";

const TIPOS_VALIDOS = ["visita", "pagina", "artigo", "clique"] as const;
type TipoEvento = (typeof TIPOS_VALIDOS)[number];

interface EventoEntrada {
  tipo: string;
  caminho?: string;
  titulo?: string;
  slug?: string;
  origem?: string;
  sessao?: string;
}

function tipoValido(tipo: string): tipo is TipoEvento {
  return (TIPOS_VALIDOS as readonly string[]).includes(tipo);
}

function normalizarCaminho(caminho: string | undefined): string {
  if (!caminho) return "/";
  const semHashOuQuery = caminho.split(/[?#]/)[0].trim();
  const comBarra = semHashOuQuery.startsWith("/") ? semHashOuQuery : `/${semHashOuQuery}`;
  const semBarraFinal = comBarra.length > 1 ? comBarra.replace(/\/+$/, "") : comBarra;
  return semBarraFinal.slice(0, 500) || "/";
}

function rotuloAmigavelPagina(caminho: string): string {
  const c = normalizarCaminho(caminho).toLowerCase();
  if (c === "/") return "Página Inicial";
  if (c === "/teste-de-velocidade") return "Teste de Velocidade";
  if (c === "/assinar") return "Assinar / Catálogo";
  if (c === "/servicos") return "Planos Fibra";
  if (c.startsWith("/servicos/")) return `Plano: ${c.replace("/servicos/", "")}`;
  if (c === "/zona-rural") return "Zona Rural & Agro";
  if (c === "/planos-empresas") return "Planos Empresas";
  if (c === "/cobertura") return "Cobertura CEP/GPS";
  if (c === "/sac-duvidas-reclamacoes" || c === "/central-do-assinante") return "SAC - Dúvidas e Reclamações";
  if (c === "/intervia-e-voce") return "Intervia e Você";
  if (c.startsWith("/intervia-e-voce/")) return "Notícia — Intervia e Você";
  if (c === "/quem-somos") return "Quem Somos";
  if (c === "/scm-anatel") return "SCM / Anatel";
  if (c === "/indique") return "Indique e Ganhe";
  if (c === "/status") return "Status da Rede";
  if (c === "/contato") return "Contato";
  if (c === "/direitos-do-titular") return "Direitos LGPD";
  if (c === "/politica-de-privacidade") return "Política de Privacidade";
  if (c === "/politica-de-cookies") return "Política de Cookies";
  if (c === "/termos-de-uso") return "Termos & Contrato SCM";
  if (c.startsWith("/lp/")) return `LP: ${c.replace("/lp/", "")}`;
  return c.replace(/^\//, "");
}

function classificarAssunto(caminho: string): { slug: string; titulo: string } | null {
  const c = normalizarCaminho(caminho).toLowerCase();
  if (c === "/teste-de-velocidade") return { slug: "teste-velocidade", titulo: "Teste de Velocidade" };
  if (c === "/assinar" || c.startsWith("/servicos")) return { slug: "planos-fibra", titulo: "Planos & Assinatura" };
  if (c === "/zona-rural") return { slug: "zona-rural", titulo: "Zona Rural & Agro" };
  if (c === "/sac-duvidas-reclamacoes" || c === "/central-do-assinante") {
    return { slug: "sac-faturas", titulo: "SAC & Faturas" };
  }
  if (c.startsWith("/intervia-e-voce")) return { slug: "intervia-voce", titulo: "Intervia e Você" };
  if (c === "/cobertura") return { slug: "cobertura", titulo: "Cobertura CEP/GPS" };
  if (c === "/planos-empresas") return { slug: "empresas", titulo: "Empresas & Dedicado" };
  if (c === "/quem-somos" || c === "/scm-anatel") return { slug: "institucional", titulo: "Quem Somos & Anatel" };
  if (c.startsWith("/lp/")) return { slug: "campanhas-lp", titulo: "Campanhas / LPs" };
  if (c === "/indique" || c === "/status") return { slug: "servicos-extras", titulo: "Indique & Status" };
  return null;
}

function criarChaveDia(data: Date): string {
  const local = new Date(data);
  return `${local.getFullYear()}-${String(local.getMonth() + 1).padStart(2, "0")}-${String(
    local.getDate()
  ).padStart(2, "0")}`;
}

export const controladorAnalytics = {
  async registrarEventos(requisicao: Request, resposta: Response): Promise<void> {
    const corpo = requisicao.body as { eventos?: EventoEntrada[] };

    const eventos = Array.isArray(corpo?.eventos) ? corpo.eventos : [];
    const validos = eventos.filter((e) => e && tipoValido(e.tipo));

    if (validos.length === 0) {
      resposta.status(201).json({ sucesso: true, dados: { registrados: 0 } });
      return;
    }

    const agente = (requisicao.headers["user-agent"] || "").toString().slice(0, 255);
    const origem = (requisicao.headers.referer || "").toString().slice(0, 255);

    const lotes = validos.map((e) => {
      const caminhoNorm = normalizarCaminho(e.caminho);
      return {
        tipo: e.tipo as TipoEvento,
        caminho: caminhoNorm,
        titulo: (e.titulo || rotuloAmigavelPagina(caminhoNorm)).slice(0, 255),
        slug: (e.slug || null)?.slice(0, 255),
        origem: (e.origem || origem || null)?.slice(0, 255),
        agente,
        sessao: (e.sessao || null)?.slice(0, 64),
      };
    });

    try {
      await bancoDeDados.analyticsEvento.createMany({ data: lotes });
      resposta.status(201).json({ sucesso: true, dados: { registrados: validos.length } });
    } catch (erroBanco) {
      console.warn(
        "[AVISO ANALYTICS] Não foi possível persistir telemetria no banco de dados temporariamente:",
        (erroBanco as Error)?.message || erroBanco
      );
      resposta.status(202).json({
        sucesso: false,
        aviso: "Telemetria não persistida temporariamente devido ao status do banco.",
      });
    }
  },

  async resumo(requisicao: Request, resposta: Response): Promise<void> {
    const dias = Math.min(Math.max(Number(requisicao.query.dias) || 30, 7), 365);
    const inicio = new Date();
    inicio.setHours(0, 0, 0, 0);
    inicio.setDate(inicio.getDate() - (dias - 1));

    const hoje = new Date();
    hoje.setHours(0, 0, 0, 0);

    const [
      todos,
      acessosPorDia,
      hojeRegistros,
      testesVelocidadeLista,
      manifestacoesLista,
      noticiasLista,
      socialLista,
      midiaKitAtivos,
      totalFaqsAtivos,
    ] = await Promise.all([
      bancoDeDados.analyticsEvento.findMany({
        where: { dataCriacao: { gte: inicio } },
        select: { id: true, tipo: true, caminho: true, titulo: true, slug: true, sessao: true, dataCriacao: true },
      }),
      bancoDeDados.analyticsEvento.groupBy({
        by: ["dataCriacao"],
        where: { tipo: { in: ["visita", "pagina"] }, dataCriacao: { gte: inicio } },
        _count: { _all: true },
      }),
      bancoDeDados.analyticsEvento.count({
        where: { tipo: { in: ["visita", "pagina"] }, dataCriacao: { gte: hoje } },
      }),
      bancoDeDados.speedtestResultado
        .findMany({
          where: { createdAt: { gte: inicio } },
          select: { downloadMbps: true, uploadMbps: true, pingMs: true, tipoConexao: true },
        })
        .catch(() => []),
      bancoDeDados.posVendaManifestacao
        .findMany({
          where: { createdAt: { gte: inicio } },
          select: { tipo: true, categoria: true, status: true, prazoSlaEm: true, respondidoEm: true },
        })
        .catch(() => []),
      bancoDeDados.noticiaEvento
        .findMany({
          select: { categoria: true, status: true, statusEvento: true, destaque: true },
        })
        .catch(() => []),
      bancoDeDados.socialPostCarrossel
        .findMany({
          select: { plataforma: true, ativo: true, destaqueFixado: true },
        })
        .catch(() => []),
      bancoDeDados.midiaKitArquivo.count({ where: { ativo: true } }).catch(() => 0),
      bancoDeDados.faqItem.count({ where: { ativo: true } }).catch(() => 0),
    ]);

    const testesVelocidadePeriodo = testesVelocidadeLista.length;
    const manifestacoesPeriodo = manifestacoesLista.length;

    const contagemPorTipo: Record<string, number> = {
      visita: 0,
      pagina: 0,
      artigo: 0,
      clique: 0,
    };
    let acessosTotais = 0;
    const sessoesUnicas = new Set<string>();
    const paginasUnicas = new Set<string>();

    // Agregação normalizada por página (unificando rotas com/sem hash ou query)
    const mapaPaginas = new Map<string, number>();
    // Agregação dos Principais Assuntos Buscados
    const mapaAssuntos = new Map<string, { slug: string; titulo: string; cliques: number }>();

    const somarAssunto = (slug: string, titulo: string, qtd = 1) => {
      const atual = mapaAssuntos.get(slug);
      if (atual) {
        atual.cliques += qtd;
      } else {
        mapaAssuntos.set(slug, { slug, titulo, cliques: qtd });
      }
    };

    for (const evento of todos) {
      const cam = normalizarCaminho(evento.caminho || "/");
      if (evento.tipo === "visita" || evento.tipo === "pagina") {
        acessosTotais += 1;
      }
      if (contagemPorTipo[evento.tipo] !== undefined) {
        contagemPorTipo[evento.tipo] += 1;
      }
      if (evento.sessao) sessoesUnicas.add(evento.sessao);
      if (evento.tipo === "pagina" && cam) {
        paginasUnicas.add(cam);
        mapaPaginas.set(cam, (mapaPaginas.get(cam) || 0) + 1);
      }

      // Contabiliza assunto tanto por pageview quanto por clique/interação
      if (evento.tipo === "pagina" || evento.tipo === "clique" || evento.tipo === "artigo") {
        const assunto = classificarAssunto(cam);
        if (assunto) {
          somarAssunto(assunto.slug, assunto.titulo, 1);
        }
      }
    }

    // Enriquece com testes reais gravados no banco (mesmo se o visitante não aceitou cookies de marketing)
    if (testesVelocidadePeriodo > 0) {
      const atualSpeed = mapaPaginas.get("/teste-de-velocidade") || 0;
      if (testesVelocidadePeriodo > atualSpeed) {
        mapaPaginas.set("/teste-de-velocidade", testesVelocidadePeriodo);
      }
      const atualAssuntoSpeed = mapaAssuntos.get("teste-velocidade")?.cliques || 0;
      if (testesVelocidadePeriodo > atualAssuntoSpeed) {
        mapaAssuntos.set("teste-velocidade", {
          slug: "teste-velocidade",
          titulo: "Teste de Velocidade",
          cliques: testesVelocidadePeriodo,
        });
      }
    }

    if (manifestacoesPeriodo > 0) {
      somarAssunto("sac-faturas", "SAC & Faturas", manifestacoesPeriodo);
    }

    const mapaPorDia = new Map<string, number>();
    for (let i = 0; i < dias; i++) {
      const d = new Date(inicio);
      d.setDate(inicio.getDate() + i);
      mapaPorDia.set(criarChaveDia(d), 0);
    }

    for (const grupo of acessosPorDia) {
      const chave = criarChaveDia(grupo.dataCriacao);
      mapaPorDia.set(chave, (mapaPorDia.get(chave) || 0) + grupo._count._all);
    }

    const serie = Array.from(mapaPorDia.entries()).map(([data, valor]) => ({
      data,
      rotulo: formatarDia(data),
      acessos: valor,
    }));

    // Top 10 páginas ordenadas do MAIOR para o MENOR (excluindo apenas a "/" se já houver internas)
    const paginas = Array.from(mapaPaginas.entries())
      .filter(([caminho]) => caminho !== "/")
      .sort((a, b) => b[1] - a[1])
      .slice(0, 10)
      .map(([caminho, acessos], indice) => ({
        posicao: indice + 1,
        caminho,
        titulo: rotuloAmigavelPagina(caminho),
        acessos,
      }));

    // Principais Assuntos Buscados ordenados do MAIOR para o MENOR
    const assuntos = Array.from(mapaAssuntos.values())
      .sort((a, b) => b.cliques - a.cliques)
      .slice(0, 8)
      .map((item, indice) => ({
        posicao: indice + 1,
        slug: item.slug,
        titulo: item.titulo,
        cliques: item.cliques,
      }));

    // ===== 1. MÉTRICAS DE NOTÍCIAS, EVENTOS & SOCIAL (INTERVIA E VOCÊ) =====
    const CAT_NOTICIA_LABEL: Record<string, string> = {
      eventos: "Eventos & Feiras",
      infraestrutura: "Infraestrutura & Fibra",
      comunidade: "Ações Sociais",
      novidades: "Novidades",
      na_midia: "Na Mídia",
    };
    const PLAT_SOCIAL_LABEL: Record<string, string> = {
      instagram: "Instagram",
      youtube: "YouTube",
      facebook: "Facebook",
      x: "X (Twitter)",
      linkedin: "LinkedIn",
    };

    const mapaCatNoticia = new Map<string, number>();
    let noticiasPublicadas = 0;
    let noticiasRascunho = 0;
    for (const n of noticiasLista) {
      if (n.status === "publicado") noticiasPublicadas += 1;
      else noticiasRascunho += 1;
      const lbl = CAT_NOTICIA_LABEL[n.categoria] || n.categoria;
      mapaCatNoticia.set(lbl, (mapaCatNoticia.get(lbl) || 0) + 1);
    }

    const mapaPlatSocial = new Map<string, number>();
    let socialAtivos = 0;
    let socialFixados = 0;
    for (const s of socialLista) {
      if (s.ativo) socialAtivos += 1;
      if (s.destaqueFixado) socialFixados += 1;
      const lbl = PLAT_SOCIAL_LABEL[s.plataforma] || s.plataforma;
      mapaPlatSocial.set(lbl, (mapaPlatSocial.get(lbl) || 0) + 1);
    }

    // ===== 2. MÉTRICAS DE ATENDIMENTO PÓS-VENDA & SLA 24H =====
    const TIPO_PV_LABEL: Record<string, string> = {
      reclamacao: "Reclamação",
      duvida: "Dúvida",
      elogio: "Elogio",
      sugestao: "Sugestão",
    };
    const agoraMs = Date.now();
    let pvAbertas = 0;
    let pvEmAnalise = 0;
    let pvRespondidas = 0;
    let pvConcluidas = 0;
    let pvDentroSla = 0;
    let pvForaSla = 0;
    const mapaTipoPv = new Map<string, number>([
      ["Reclamação", 0],
      ["Dúvida", 0],
      ["Elogio", 0],
      ["Sugestão", 0],
    ]);
    const mapaCatPv = new Map<string, number>();

    for (const m of manifestacoesLista) {
      if (m.status === "aberta") pvAbertas += 1;
      else if (m.status === "em_analise") pvEmAnalise += 1;
      else if (m.status === "respondida") pvRespondidas += 1;
      else if (m.status === "concluida") pvConcluidas += 1;

      const lblTipo = TIPO_PV_LABEL[m.tipo] || m.tipo;
      mapaTipoPv.set(lblTipo, (mapaTipoPv.get(lblTipo) || 0) + 1);
      if (m.categoria) {
        mapaCatPv.set(m.categoria, (mapaCatPv.get(m.categoria) || 0) + 1);
      }

      const prazoMs = new Date(m.prazoSlaEm).getTime();
      if (m.respondidoEm) {
        if (new Date(m.respondidoEm).getTime() <= prazoMs) pvDentroSla += 1;
        else pvForaSla += 1;
      } else if (agoraMs <= prazoMs) {
        pvDentroSla += 1;
      } else {
        pvForaSla += 1;
      }
    }

    const taxaSla =
      manifestacoesPeriodo > 0 ? Math.round((pvDentroSla / manifestacoesPeriodo) * 100) : 100;

    // ===== 3. MÉTRICAS DE SPEEDTEST (WI-FI VS CABO) =====
    let somaDown = 0;
    let somaUp = 0;
    let somaPing = 0;
    let wifiCount = 0;
    let lanCount = 0;
    for (const t of testesVelocidadeLista) {
      somaDown += Number(t.downloadMbps) || 0;
      somaUp += Number(t.uploadMbps) || 0;
      somaPing += Number(t.pingMs) || 0;
      if (t.tipoConexao === "lan") lanCount += 1;
      else if (t.tipoConexao === "wifi") wifiCount += 1;
    }
    const downloadMedio =
      testesVelocidadePeriodo > 0 ? Number((somaDown / testesVelocidadePeriodo).toFixed(1)) : 0;
    const uploadMedio =
      testesVelocidadePeriodo > 0 ? Number((somaUp / testesVelocidadePeriodo).toFixed(1)) : 0;
    const pingMedio =
      testesVelocidadePeriodo > 0 ? Number((somaPing / testesVelocidadePeriodo).toFixed(1)) : 0;

    // ===== 4. MOTOR DE SUGESTÕES INTELIGENTES DE MELHORIA =====
    const sugestoesMelhoria: Array<{
      prioridade: "ALTA" | "MEDIA" | "OPORTUNIDADE";
      area: string;
      titulo: string;
      descricao: string;
      acaoTexto: string;
      acaoLink: string;
    }> = [];

    if (pvForaSla > 0) {
      sugestoesMelhoria.push({
        prioridade: "ALTA",
        area: "Pós-Venda & SLA",
        titulo: `${pvForaSla} manifestação(ões) com SLA 24h vencido`,
        descricao:
          "Priorize o retorno imediato na Central de Pós-Venda para preservar o índice de satisfação (4,90/5) e o cumprimento do SLA de 24h úteis.",
        acaoTexto: "Tratar no Pós-Venda →",
        acaoLink: "/admin/pos-venda",
      });
    } else if (pvAbertas + pvEmAnalise > 0) {
      sugestoesMelhoria.push({
        prioridade: "MEDIA",
        area: "Pós-Venda & SLA",
        titulo: `${pvAbertas + pvEmAnalise} atendimento(s) aguardando resposta`,
        descricao:
          "Responda enquanto estão dentro do prazo de 24h úteis para manter a taxa de cumprimento de SLA em 100%.",
        acaoTexto: "Abrir Fila de Atendimento →",
        acaoLink: "/admin/pos-venda",
      });
    } else {
      sugestoesMelhoria.push({
        prioridade: "OPORTUNIDADE",
        area: "Pós-Venda & SAC",
        titulo: "SLA de Pós-Venda em 100% no período",
        descricao:
          "Aproveite o baixo volume de pendências para revisar o FAQ Rico e publicar respostas em vídeo sobre 2ª via, PIX e Wi-Fi 6G.",
        acaoTexto: "Enriquecer FAQ Rico →",
        acaoLink: "/admin/faq-sac",
      });
    }

    if (noticiasRascunho > 0) {
      sugestoesMelhoria.push({
        prioridade: "MEDIA",
        area: "Intervia e Você",
        titulo: `${noticiasRascunho} notícia(s) salva(s) em rascunho`,
        descricao:
          "Publique as matérias pendentes para aumentar o volume de páginas indexáveis no Google e manter o Bento Grid da Home sempre atualizado.",
        acaoTexto: "Gerenciar Notícias →",
        acaoLink: "/admin/intervia-e-voce",
      });
    }

    if (socialFixados < 3) {
      sugestoesMelhoria.push({
        prioridade: "OPORTUNIDADE",
        area: "Mural Social",
        titulo: `Você tem ${socialFixados}/3 postagens fixadas no topo do Carrossel`,
        descricao:
          "Fixar até 3 destaques (ex.: Fibra Ultra + HBO Max, bastidores em campo e Zona Rural) aumenta o engajamento na Home e em /intervia-e-voce.",
        acaoTexto: "Fixar Destaques Sociais →",
        acaoLink: "/admin/intervia-e-voce",
      });
    }

    if (testesVelocidadePeriodo > 0 && wifiCount > lanCount) {
      sugestoesMelhoria.push({
        prioridade: "OPORTUNIDADE",
        area: "Rede & Speedtest",
        titulo: `${Math.round((wifiCount / testesVelocidadePeriodo) * 100)}% dos testes de velocidade foram feitos no Wi-Fi`,
        descricao:
          "A maioria dos clientes testa pelo celular/Wi-Fi (média atual: " +
          `${downloadMedio} Mbps). Reforce conteúdos educativos sobre Wi-Fi 5GHz/6G e aplicativo Speedtest.`,
        acaoTexto: "Ver Logs do Speedtest →",
        acaoLink: "/admin/speedtest",
      });
    } else {
      sugestoesMelhoria.push({
        prioridade: "OPORTUNIDADE",
        area: "Google & Meta",
        titulo: "Impulsione buscas locais em Barra do Garças, Pontal e Aragarças",
        descricao:
          "Conecte o Google Search Console e o Google Business Profile para acompanhar cliques orgânicos de 'internet fibra' e 'zona rural' em tempo real.",
        acaoTexto: "Configurar Google & SEO →",
        acaoLink: "/admin/seo",
      });
    }

    if (totalFaqsAtivos < 10) {
      sugestoesMelhoria.push({
        prioridade: "OPORTUNIDADE",
        area: "Autoatendimento",
        titulo: `Expanda o FAQ Rico (${totalFaqsAtivos} perguntas ativas)`,
        descricao:
          "Adicionar perguntas com vídeo curto sobre Auto Desbloqueio, Roteador Wi-Fi 6G e Fibra Rural reduz chamados repetitivos no WhatsApp.",
        acaoTexto: "Adicionar Pergunta no FAQ →",
        acaoLink: "/admin/faq-sac",
      });
    }

    resposta.json({
      sucesso: true,
      dados: {
        periodo: { dias, inicio: inicio.toISOString(), fim: new Date().toISOString() },
        resumo: {
          acessosTotais,
          acessosHoje: hojeRegistros,
          sessoesUnicas: sessoesUnicas.size,
          paginasUnicas: paginasUnicas.size,
          cliquesArtigos: assuntos.reduce((acc, a) => acc + a.cliques, 0),
        },
        serie,
        paginasMaisAcessadas: paginas,
        artigosMaisClicados: assuntos,
        cockpitCompleto: {
          noticias: {
            total: noticiasLista.length,
            publicadas: noticiasPublicadas,
            rascunhos: noticiasRascunho,
            socialAtivos,
            socialFixados,
            midiaKitAtivos,
            porCategoria: Array.from(mapaCatNoticia.entries())
              .map(([nome, total]) => ({ nome, total }))
              .sort((a, b) => b.total - a.total),
            socialPorPlataforma: Array.from(mapaPlatSocial.entries())
              .map(([nome, total]) => ({ nome, total }))
              .sort((a, b) => b.total - a.total),
          },
          posVenda: {
            total: manifestacoesPeriodo,
            abertas: pvAbertas,
            emAnalise: pvEmAnalise,
            respondidas: pvRespondidas,
            concluidas: pvConcluidas,
            dentroSla: pvDentroSla,
            foraSla: pvForaSla,
            taxaSla,
            porTipo: Array.from(mapaTipoPv.entries()).map(([nome, total]) => ({ nome, total })),
            porCategoria: Array.from(mapaCatPv.entries())
              .map(([nome, total]) => ({ nome, total }))
              .sort((a, b) => b.total - a.total)
              .slice(0, 6),
          },
          speedtest: {
            total: testesVelocidadePeriodo,
            downloadMedio,
            uploadMedio,
            pingMedio,
            wifiCount,
            lanCount,
          },
          sugestoesMelhoria: sugestoesMelhoria.slice(0, 6),
        },
      },
    });
  },
};

function formatarDia(iso: string): string {
  const [, mes, dia] = iso.split("-");
  return `${dia}/${mes}`;
}
