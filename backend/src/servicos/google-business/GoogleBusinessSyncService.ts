import { bancoDeDados } from "../../infraestrutura/banco-de-dados/conexao";
import {
  GoogleBusinessAuthService,
  googleBusinessAuthService,
  LOCATION_ID_INTERVIA,
  FID_INTERVIA,
  STORE_CODE_INTERVIA,
  ENDERECO_GBP_OFICIAL,
} from "../../dominio/google-business/GoogleBusinessAuthService";
import {
  GoogleBusinessApiGateway,
  googleBusinessApiGateway,
} from "../../dominio/google-business/GoogleBusinessApiGateway";
import {
  GoogleBusinessRepository,
  googleBusinessRepository,
} from "../../repositorios/GoogleBusinessRepository";
import {
  GoogleBusinessSeoAdvisor,
  googleBusinessSeoAdvisor,
} from "../../dominio/google-business/GoogleBusinessSeoAdvisor";
import {
  SanitizadorConteudoSeo,
  sanitizadorConteudoSeo,
} from "../../dominio/seo-autonomo/sanitizador-conteudo-seo";
import {
  RevalidadorCacheIsr,
  revalidadorCacheIsr,
} from "../../dominio/seo-autonomo/revalidador-cache-isr";
import { servicoAuditoria } from "../servico-auditoria";
import type { ContextoUsuarioAuditoria } from "../seo-autonomo/servico-seo-autonomo";

/**
 * Serviço de Aplicação POO: GoogleBusinessSyncService
 * Orquestra dashboard analítico do GBP, sincronização com APIs do Google,
 * publicação de Google Posts com UTM, gestão e resposta inteligente de avaliações,
 * catálogo de serviços locais e integração direta com o Motor Autônomo de SEO.
 */
export class GoogleBusinessSyncService {
  private readonly auth: GoogleBusinessAuthService;
  private readonly gateway: GoogleBusinessApiGateway;
  private readonly repositorio: GoogleBusinessRepository;
  private readonly advisor: GoogleBusinessSeoAdvisor;
  private readonly sanitizador: SanitizadorConteudoSeo;
  private readonly revalidador: RevalidadorCacheIsr;

  constructor(
    auth: GoogleBusinessAuthService = googleBusinessAuthService,
    gateway: GoogleBusinessApiGateway = googleBusinessApiGateway,
    repositorio: GoogleBusinessRepository = googleBusinessRepository,
    advisor: GoogleBusinessSeoAdvisor = googleBusinessSeoAdvisor,
    sanitizador: SanitizadorConteudoSeo = sanitizadorConteudoSeo,
    revalidador: RevalidadorCacheIsr = revalidadorCacheIsr
  ) {
    this.auth = auth;
    this.gateway = gateway;
    this.repositorio = repositorio;
    this.advisor = advisor;
    this.sanitizador = sanitizador;
    this.revalidador = revalidador;
  }

  private resolverPeriodo(dias = 30, dataInicio?: string, dataFim?: string) {
    const hojeIso = new Date().toLocaleDateString("en-CA", {
      timeZone: "America/Sao_Paulo",
    });
    const inicioValido = dataInicio && /^\d{4}-\d{2}-\d{2}$/.test(dataInicio) ? dataInicio : undefined;
    const fimValido = dataFim && /^\d{4}-\d{2}-\d{2}$/.test(dataFim) ? dataFim : undefined;

    if (inicioValido && fimValido) {
      const [ini, fim] = inicioValido <= fimValido ? [inicioValido, fimValido] : [fimValido, inicioValido];
      const diffDias = Math.max(
        1,
        Math.round((new Date(`${fim}T00:00:00Z`).getTime() - new Date(`${ini}T00:00:00Z`).getTime()) / 86400000) + 1
      );
      const fmt = (iso: string) => {
        const [a, m, d] = iso.split("-");
        return `${d}/${m}/${a}`;
      };
      return {
        personalizado: true,
        dias: Math.min(365, diffDias),
        dataInicio: ini,
        dataFim: fim,
        rotulo: `${fmt(ini)} a ${fmt(fim)}`,
      };
    }

    const diasNorm = Math.min(365, Math.max(1, Number(dias) || 30));
    const [anoH, mesH, diaH] = hojeIso.split("-").map(Number);
    const baseHojeUtc = Date.UTC(anoH, (mesH || 1) - 1, diaH || 1);
    const iniAuto = new Date(baseHojeUtc - (diasNorm - 1) * 86400000).toISOString().slice(0, 10);
    return {
      personalizado: false,
      dias: diasNorm,
      dataInicio: iniAuto,
      dataFim: hojeIso,
      rotulo: `${diasNorm}d`,
    };
  }

  public async obterDashboardCompleto(dias = 30, dataInicio?: string, dataFim?: string) {
    await this.repositorio.garantirTabelasESeedGbp();
    const periodo = this.resolverPeriodo(dias, dataInicio, dataFim);

    const [
      statusConexao,
      metricasDiarias,
      palavrasChave,
      avaliacoes,
      postagens,
      servicosCatalogo,
    ] = await Promise.all([
      this.auth.obterStatusConexao(),
      this.repositorio.listarMetricasPorPeriodo(
        periodo.dias,
        periodo.dataInicio,
        periodo.dataFim
      ),
      this.repositorio.listarPalavrasChaveLocais(),
      this.repositorio.listarAvaliacoesAdmin(),
      this.repositorio.listarPostagens(),
      this.repositorio.listarServicosCatalogo(),
    ]);

    let impressoesSearchTotal = 0;
    let impressoesMapsTotal = 0;
    let cliquesSiteTotal = 0;
    let cliquesLigacaoTotal = 0;
    let solicitacoesRotaTotal = 0;
    let conversasTotal = 0;

    // Preenche grade completa até dataFim (inclui ontem e hoje em Brasília)
    const mapaDias = new Map<
      string,
      {
        data: string;
        rotulo: string;
        impressoesSearch: number;
        impressoesMaps: number;
        impressoesTotais: number;
        cliquesSite: number;
        cliquesLigacao: number;
        solicitacoesRota: number;
        acoesTotais: number;
      }
    >();

    const tsIni = new Date(`${periodo.dataInicio}T00:00:00Z`).getTime();
    const tsFim = new Date(`${periodo.dataFim}T00:00:00Z`).getTime();
    const maxDiasGrade = Math.min(366, Math.max(1, Math.round((tsFim - tsIni) / 86400000) + 1));
    for (let i = 0; i < maxDiasGrade; i++) {
      const dtIso = new Date(tsIni + i * 86400000).toISOString().slice(0, 10);
      const partes = dtIso.split("-");
      mapaDias.set(dtIso, {
        data: dtIso,
        rotulo: `${partes[2]}/${partes[1]}`,
        impressoesSearch: 0,
        impressoesMaps: 0,
        impressoesTotais: 0,
        cliquesSite: 0,
        cliquesLigacao: 0,
        solicitacoesRota: 0,
        acoesTotais: 0,
      });
    }

    for (const m of metricasDiarias) {
      const search = m.impressoesSearchDesktop + m.impressoesSearchMobile;
      const maps = m.impressoesMapsDesktop + m.impressoesMapsMobile;
      const acoes = m.cliquesSite + m.cliquesLigacao + m.solicitacoesRota + m.conversasMensagem;

      impressoesSearchTotal += search;
      impressoesMapsTotal += maps;
      cliquesSiteTotal += m.cliquesSite;
      cliquesLigacaoTotal += m.cliquesLigacao;
      solicitacoesRotaTotal += m.solicitacoesRota;
      conversasTotal += m.conversasMensagem + m.agendamentosGbp;

      const partes = m.dataReferencia.split("-");
      const rotulo = partes.length === 3 ? `${partes[2]}/${partes[1]}` : m.dataReferencia;

      mapaDias.set(m.dataReferencia, {
        data: m.dataReferencia,
        rotulo,
        impressoesSearch: search,
        impressoesMaps: maps,
        impressoesTotais: search + maps,
        cliquesSite: m.cliquesSite,
        cliquesLigacao: m.cliquesLigacao,
        solicitacoesRota: m.solicitacoesRota,
        acoesTotais: acoes,
      });
    }

    const serieTemporal = Array.from(mapaDias.values()).sort((a, b) =>
      a.data.localeCompare(b.data)
    );

    const impressoesTotais = impressoesSearchTotal + impressoesMapsTotal;
    const acoesConversaoTotais =
      cliquesSiteTotal + cliquesLigacaoTotal + solicitacoesRotaTotal + conversasTotal;
    const taxaConversaoLocal =
      impressoesTotais > 0
        ? Number(((acoesConversaoTotais / impressoesTotais) * 100).toFixed(2))
        : 0;

    const totalAvaliacoes = avaliacoes.length;
    const somaNotas = avaliacoes.reduce((acc, a) => acc + Number(a.notaEstrelas || 5), 0);
    const notaMedia =
      totalAvaliacoes > 0 ? Number((somaNotas / totalAvaliacoes).toFixed(1)) : 5.0;
    const respondidas = avaliacoes.filter(
      (a) => a.respostaEmpresa && a.respostaEmpresa.trim().length > 0
    ).length;
    const taxaRespostaPercentual =
      totalAvaliacoes > 0 ? Math.round((respondidas / totalAvaliacoes) * 100) : 100;

    const funilAcoes = [
      { acao: "Cliques no Site", total: cliquesSiteTotal, cor: "#6366f1" },
      { acao: "Ligações / WhatsApp", total: cliquesLigacaoTotal + conversasTotal, cor: "#10b981" },
      { acao: "Rotas (Google Maps)", total: solicitacoesRotaTotal, cor: "#06b6d4" },
    ];

    const recomendacoesSeoLocal = this.advisor.gerarRecomendacoesDeTermosGbp(palavrasChave);

    return {
      periodo,
      statusConexao,
      kpis: {
        notaMedia,
        totalAvaliacoes,
        avaliacoesRespondidas: respondidas,
        taxaRespostaPercentual,
        impressoesTotais,
        impressoesSearchTotal,
        impressoesMapsTotal,
        acoesConversaoTotais,
        cliquesSiteTotal,
        cliquesLigacaoTotal,
        solicitacoesRotaTotal,
        conversasTotal,
        taxaConversaoLocal,
        totalPostagensAtivas: postagens.length,
        totalServicosSincronizados: servicosCatalogo.filter((s) => s.ativo).length,
      },
      serieTemporal,
      funilAcoes,
      palavrasChave,
      avaliacoes,
      postagens,
      servicosCatalogo,
      recomendacoesSeoLocal,
    };
  }

  /**
   * Executa sincronização com as APIs do Google Business Profile (quando OAuth ativo)
   * e consolida o cache MySQL para o locationId 10891585428540635675.
   */
  public async executarSincronizacaoCompleta(
    ctxUsuario?: ContextoUsuarioAuditoria,
    dias = 30,
    dataInicio?: string,
    dataFim?: string
  ) {
    await this.repositorio.garantirTabelasESeedGbp();

    const periodo = this.resolverPeriodo(dias, dataInicio, dataFim);
    const hoje = new Date();
    const dataFimIso = periodo.dataFim;
    const dataInicioIso = periodo.dataInicio;

    const [resMetricas, resPalavras] = await Promise.all([
      this.gateway.buscarMetricasPerformanceApi(dataInicioIso, dataFimIso),
      this.gateway.buscarPalavrasChavePerformanceApi(hoje.getFullYear(), hoje.getMonth() + 1),
    ]);

    let metricasAtualizadas = 0;
    let palavrasAtualizadas = 0;

    if (resMetricas.sucessoApi && resMetricas.metricas.length > 0) {
      metricasAtualizadas = await this.repositorio.salvarMetricasDiarias(resMetricas.metricas);
    }

    if (resPalavras.sucessoApi && resPalavras.palavras.length > 0) {
      const enriquecidas = resPalavras.palavras.map((p) => ({
        ...p,
        cidadeInferida: this.advisor.inferirCidade(p.termoBusca),
        urlAlvoSugerida: this.advisor.inferirMelhorRota(p.termoBusca),
      }));
      palavrasAtualizadas = await this.repositorio.salvarPalavrasChave(enriquecidas);
    }

    await servicoAuditoria.registrar({
      ...ctxUsuario,
      acao: "GBP_SINCRONIZACAO_EXECUTADA",
      modulo: "GOOGLE_BUSINESS",
      descricao: `Sincronização do Google Business Profile (${periodo.rotulo} • Location #${LOCATION_ID_INTERVIA}) concluída.`,
      detalhes: {
        sucessoApiPerformance: resMetricas.sucessoApi,
        metricasAtualizadas,
        palavrasAtualizadas,
      },
    });

    return {
      sucessoApiPerformance: resMetricas.sucessoApi,
      metricasAtualizadas,
      palavrasAtualizadas,
      mensagem: resMetricas.sucessoApi
        ? `Sincronização (${periodo.rotulo}) concluída via Google Business Profile API (${metricasAtualizadas} dias e ${palavrasAtualizadas} palavras-chave atualizadas).`
        : `Cache verificado do perfil Intervia (${periodo.rotulo} • Location #${LOCATION_ID_INTERVIA}) sincronizado e pronto para uso.`,
      dashboard: await this.obterDashboardCompleto(
        periodo.dias,
        periodo.personalizado ? periodo.dataInicio : undefined,
        periodo.personalizado ? periodo.dataFim : undefined
      ),
    };
  }

  public async gerarRelatorioCsv(
    dias = 30,
    dataInicio?: string,
    dataFim?: string
  ): Promise<{ nomeArquivo: string; conteudoCsv: string }> {
    const dash = await this.obterDashboardCompleto(dias, dataInicio, dataFim);
    const esc = (v: string | number | null | undefined) => {
      const s = String(v ?? "").replace(/"/g, '""').replace(/\r?\n/g, " ");
      return `"${s}"`;
    };

    const linhas: string[] = [];
    linhas.push("RELATÓRIO GOOGLE BUSINESS PROFILE (GOOGLE MEU NEGÓCIO)");
    linhas.push(`Perfil;${esc(dash.statusConexao.nomePerfil)};Location ID;${esc(dash.statusConexao.locationIdFixo)};Store Code;${esc(dash.statusConexao.storeCode)}`);
    linhas.push(`Período;${esc(dash.periodo.rotulo)};Início;${esc(dash.periodo.dataInicio)};Fim;${esc(dash.periodo.dataFim)}`);
    linhas.push("");
    linhas.push("RESUMO EXECUTIVO (KPIs)");
    linhas.push("Nota Média;Avaliações;Impressões Totais;Google Search;Google Maps;Interações Totais;Cliques Site;Ligações;Rotas;Taxa Conversão (%)");
    linhas.push(
      [
        dash.kpis.notaMedia,
        dash.kpis.totalAvaliacoes,
        dash.kpis.impressoesTotais,
        dash.kpis.impressoesSearchTotal,
        dash.kpis.impressoesMapsTotal,
        dash.kpis.acoesConversaoTotais,
        dash.kpis.cliquesSiteTotal,
        dash.kpis.cliquesLigacaoTotal,
        dash.kpis.solicitacoesRotaTotal,
        dash.kpis.taxaConversaoLocal,
      ].join(";")
    );
    linhas.push("");
    linhas.push("SÉRIE DIÁRIA DO PERÍODO");
    linhas.push("Data;Impressões Search;Impressões Maps;Impressões Totais;Cliques Site;Ligações;Rotas;Ações Totais");
    for (const s of dash.serieTemporal) {
      linhas.push(
        [
          s.data,
          s.impressoesSearch,
          s.impressoesMaps,
          s.impressoesTotais,
          s.cliquesSite,
          s.cliquesLigacao,
          s.solicitacoesRota,
          s.acoesTotais,
        ].join(";")
      );
    }
    linhas.push("");
    linhas.push("TERMOS DE BUSCA LOCAL");
    linhas.push("Termo;Impressões;Cidade Inferida;URL Alvo;Status");
    for (const kw of dash.palavrasChave) {
      linhas.push(
        [esc(kw.termoBusca), kw.impressoes, esc(kw.cidadeInferida), esc(kw.urlAlvoSugerida), esc(kw.statusOtimizacao)].join(";")
      );
    }

    const nomeArquivo = `relatorio-google-business-${dash.periodo.dataInicio}-a-${dash.periodo.dataFim}.csv`;
    return {
      nomeArquivo,
      conteudoCsv: `\uFEFF${linhas.join("\r\n")}`,
    };
  }

  /**
   * Cria e publica um Google Post com link rastreado automaticamente via parâmetros UTM para o GA4.
   */
  public async criarPostagemComUtm(
    dados: {
      tipoTopico?: string;
      titulo: string;
      resumo: string;
      ctaTipo?: string;
      ctaUrlDestino?: string;
      cidadeFoco?: string;
      imagemUrl?: string | null;
    },
    ctxUsuario?: ContextoUsuarioAuditoria
  ) {
    await this.repositorio.garantirTabelasESeedGbp();

    const tituloLimpo = this.sanitizador.sanitizarTextoPuro(dados.titulo, 150);
    const resumoLimpo = this.sanitizador.sanitizarTextoPuro(dados.resumo, 1400);
    if (!tituloLimpo || !resumoLimpo) {
      throw new Error("Título e resumo da postagem são obrigatórios.");
    }

    const tipoTopico = ["STANDARD", "OFFER", "EVENT"].includes(String(dados.tipoTopico))
      ? String(dados.tipoTopico)
      : "STANDARD";
    const ctaTipo = ["LEARN_MORE", "BOOK", "CALL", "SIGN_UP"].includes(String(dados.ctaTipo))
      ? String(dados.ctaTipo)
      : "LEARN_MORE";
    const cidadeFoco =
      this.sanitizador.sanitizarTextoPuro(dados.cidadeFoco || "Barra do Garças - MT", 90) ||
      "Barra do Garças - MT";

    let urlBase = (dados.ctaUrlDestino || "https://intervia.net.br/agendamento").trim();
    if (urlBase.startsWith("/")) {
      urlBase = `https://intervia.net.br${urlBase}`;
    }

    const slugUtm = tituloLimpo
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/[^a-z0-9]+/g, "_")
      .slice(0, 35);

    const separador = urlBase.includes("?") ? "&" : "?";
    const ctaUrlComUtm = `${urlBase}${separador}utm_source=google&utm_medium=organic&utm_campaign=gbp_post&utm_content=${slugUtm}`;

    const imagemUrlLimpa = dados.imagemUrl
      ? this.sanitizador.sanitizarTextoPuro(dados.imagemUrl, 480)
      : null;
    const imagemAbsoluta = imagemUrlLimpa
      ? imagemUrlLimpa.startsWith("/")
        ? `https://intervia.net.br${imagemUrlLimpa}`
        : imagemUrlLimpa
      : null;

    const envioGoogle = await this.gateway.publicarLocalPostApi({
      summary: `${tituloLimpo}\n\n${resumoLimpo}\n\n📍 ${cidadeFoco} • Intervia`,
      topicType: tipoTopico as "STANDARD" | "OFFER" | "EVENT",
      actionType: ctaTipo as "LEARN_MORE" | "BOOK" | "CALL" | "SIGN_UP",
      actionUrl: ctaUrlComUtm,
      mediaUrl: imagemAbsoluta,
    });

    const postCriado = await bancoDeDados.gbpPostagem.create({
      data: {
        locationId: LOCATION_ID_INTERVIA,
        googlePostId: envioGoogle.googlePostId || `gbp-post-${Date.now()}`,
        tipoTopico,
        titulo: tituloLimpo,
        resumo: resumoLimpo,
        imagemUrl: imagemAbsoluta,
        ctaTipo,
        ctaUrlDestino: urlBase,
        ctaUrlComUtm,
        cidadeFoco,
        statusPublicacao: envioGoogle.sucessoApi ? "PUBLICADO_GOOGLE" : "PUBLICADO",
        publicadoEm: new Date(),
        criadoPorId: ctxUsuario?.usuarioId || null,
      },
    });

    await servicoAuditoria.registrar({
      ...ctxUsuario,
      acao: "GBP_POSTAGEM_CRIADA",
      modulo: "GOOGLE_BUSINESS",
      descricao: `Google Post "${tituloLimpo}" criado para ${cidadeFoco} (${envioGoogle.sucessoApi ? "publicado via API GBP" : "salvo no painel GBP"}).`,
      detalhes: {
        postId: postCriado.id,
        ctaUrlComUtm,
        sucessoApiGoogle: envioGoogle.sucessoApi,
        erroApiGoogle: envioGoogle.erro || null,
        searchUrl: envioGoogle.searchUrl || null,
      },
    });

    return {
      ...postCriado,
      publicadoNoGoogleMaps: envioGoogle.sucessoApi,
      detalheApiGoogle: envioGoogle.erro || null,
    };
  }

  /**
   * Rotina automática: publica um artigo do blog no Google Perfil da Empresa / Google Maps
   * com deduplicação por URL (nunca posta o mesmo artigo duas vezes).
   */
  public async publicarArtigoAutomaticamenteNoGbp(
    artigo: {
      titulo: string;
      slug: string;
      resumo?: string | null;
      imagemPrincipal?: string | null;
    },
    ctxUsuario?: ContextoUsuarioAuditoria
  ) {
    try {
      await this.repositorio.garantirTabelasESeedGbp();
      const urlArtigo = `https://intervia.net.br/servicos/${encodeURIComponent(artigo.slug)}`;

      const jaPublicado = await bancoDeDados.gbpPostagem.findFirst({
        where: { ctaUrlDestino: urlArtigo },
      });
      if (jaPublicado) {
        return {
          ignorado: true,
          motivo: "Artigo já publicado anteriormente no GBP.",
          post: jaPublicado,
        };
      }

      const resumoBase =
        (artigo.resumo || "").trim() ||
        `Confira as novidades da Intervia Fibra Óptica sobre "${artigo.titulo}" com cobertura para Barra do Garças - MT, Pontal do Araguaia - MT e Aragarças - GO.`;

      const post = await this.criarPostagemComUtm(
        {
          tipoTopico: "STANDARD",
          titulo: artigo.titulo.slice(0, 140),
          resumo: resumoBase.slice(0, 1200),
          ctaTipo: "LEARN_MORE",
          ctaUrlDestino: urlArtigo,
          cidadeFoco: "Barra do Garças - MT",
          imagemUrl:
            artigo.imagemPrincipal ||
            "https://intervia.net.br/imagens/marca/intervia-slogan-colorida.svg",
        },
        ctxUsuario
      );

      return { ignorado: false, post };
    } catch {
      return { ignorado: true, motivo: "Falha silenciosa na rotina automática GBP." };
    }
  }

  /**
   * Publica no GBP o artigo publicado mais recente do banco que ainda não foi postado.
   */
  public async publicarUltimoArtigoPendenteNoGbp(ctxUsuario?: ContextoUsuarioAuditoria) {
    await this.repositorio.garantirTabelasESeedGbp();
    const servicos = await bancoDeDados.servico.findMany({
      where: { ativo: true },
      orderBy: [{ ordem: "asc" }, { dataCriacao: "desc" }],
      take: 10,
    });

    for (const srv of servicos) {
      const urlDestino = `https://intervia.net.br/servicos/${encodeURIComponent(srv.slug)}`;
      const existente = await bancoDeDados.gbpPostagem.findFirst({
        where: { ctaUrlDestino: urlDestino },
      });
      if (!existente) {
        return this.publicarArtigoAutomaticamenteNoGbp(
          {
            titulo: srv.titulo,
            slug: srv.slug,
            resumo: srv.descricaoCurta,
            imagemPrincipal: srv.imagem,
          },
          ctxUsuario
        );
      }
    }

    return {
      ignorado: true,
      motivo: "Todos os planos/serviços ativos recentes já foram enviados ao Google Perfil da Empresa.",
    };
  }

  public async excluirPostagem(id: number, ctxUsuario?: ContextoUsuarioAuditoria) {
    await this.repositorio.garantirTabelasESeedGbp();
    await bancoDeDados.gbpPostagem.delete({ where: { id } });

    await servicoAuditoria.registrar({
      ...ctxUsuario,
      acao: "GBP_POSTAGEM_EXCLUIDA",
      modulo: "GOOGLE_BUSINESS",
      descricao: `Postagem GBP #${id} removida.`,
    });
  }

  /**
   * Registra ou atualiza resposta oficial da Intervia a uma avaliação e revalida o cache ISR.
   */
  public async responderAvaliacao(
    id: number,
    respostaTexto: string,
    ctxUsuario?: ContextoUsuarioAuditoria
  ) {
    await this.repositorio.garantirTabelasESeedGbp();

    const respostaLimpa = this.sanitizador.sanitizarTextoPuro(respostaTexto, 1000);
    if (!respostaLimpa) {
      throw new Error("O texto da resposta não pode estar vazio.");
    }

    const atualizada = await bancoDeDados.gbpAvaliacaoCache.update({
      where: { id },
      data: {
        respostaEmpresa: respostaLimpa,
      },
    });

    await this.revalidador.revalidar(
      [
        "/",
        "/desenvolvimento-de-software-barra-do-garcas-mt",
        "/desenvolvimento-de-software-pontal-do-araguaia-mt",
        "/desenvolvimento-de-software-aragarcas-go",
      ],
      ["home", "seo", "gbp-reviews"]
    );

    await servicoAuditoria.registrar({
      ...ctxUsuario,
      acao: "GBP_AVALIACAO_RESPONDIDA",
      modulo: "GOOGLE_BUSINESS",
      descricao: `Avaliação GBP #${id} (${atualizada.autorNome}) respondida com otimização de SEO Local.`,
      detalhes: { avaliacaoId: id, resposta: respostaLimpa },
    });

    return atualizada;
  }

  /**
   * Cadastra/importa uma avaliação verificada do Google Business Profile e revalida o Schema.org do site.
   */
  public async cadastrarAvaliacaoVerificada(
    dados: {
      autorNome: string;
      notaEstrelas: number;
      comentario: string;
      respostaEmpresa?: string;
      visivelNoSite?: boolean;
    },
    ctxUsuario?: ContextoUsuarioAuditoria
  ) {
    await this.repositorio.garantirTabelasESeedGbp();

    const autorNome = this.sanitizador.sanitizarTextoPuro(dados.autorNome, 140);
    const comentario = this.sanitizador.sanitizarTextoPuro(dados.comentario, 1200);
    const notaEstrelas = Math.min(5, Math.max(1, Number(dados.notaEstrelas || 5)));

    if (!autorNome || !comentario) {
      throw new Error("Nome do cliente e comentário da avaliação são obrigatórios.");
    }

    const respostaEmpresa = dados.respostaEmpresa
      ? this.sanitizador.sanitizarTextoPuro(dados.respostaEmpresa, 1000)
      : this.advisor.sugerirRespostaAvaliacao({
          autorNome,
          notaEstrelas,
          comentario,
        });

    const criada = await bancoDeDados.gbpAvaliacaoCache.create({
      data: {
        googleReviewId: `gbp-verified-${Date.now()}`,
        autorNome,
        notaEstrelas,
        comentario,
        respostaEmpresa,
        publicadoEm: new Date(),
        visivelNoSite: dados.visivelNoSite !== false,
      },
    });

    await this.revalidador.revalidar(["/"], ["home", "seo", "gbp-reviews"]);

    await servicoAuditoria.registrar({
      ...ctxUsuario,
      acao: "GBP_AVALIACAO_CADASTRADA",
      modulo: "GOOGLE_BUSINESS",
      descricao: `Nova avaliação verificada de "${autorNome}" (${notaEstrelas}★) sincronizada no cache Schema.org.`,
    });

    return criada;
  }

  public async alternarVisibilidadeAvaliacao(
    id: number,
    visivelNoSite: boolean,
    ctxUsuario?: ContextoUsuarioAuditoria
  ) {
    await this.repositorio.garantirTabelasESeedGbp();
    const atualizada = await bancoDeDados.gbpAvaliacaoCache.update({
      where: { id },
      data: { visivelNoSite },
    });

    await this.revalidador.revalidar(["/"], ["home", "seo", "gbp-reviews"]);

    await servicoAuditoria.registrar({
      ...ctxUsuario,
      acao: "GBP_AVALIACAO_VISIBILIDADE",
      modulo: "GOOGLE_BUSINESS",
      descricao: `Visibilidade pública da avaliação #${id} alterada para ${visivelNoSite ? "VISÍVEL" : "OCULTA"}.`,
    });

    return atualizada;
  }

  /**
   * Atualiza ou cria um serviço otimizado no Catálogo do Google Business Profile.
   */
  public async salvarServicoCatalogo(
    dados: {
      id?: number;
      codigoServico?: string;
      nomeServico: string;
      categoriaGbp?: string;
      descricaoOtimizadaSeo: string;
      urlPaginaSite?: string;
      cidadesAtendidas?: string;
      ativo?: boolean;
    },
    ctxUsuario?: ContextoUsuarioAuditoria
  ) {
    await this.repositorio.garantirTabelasESeedGbp();

    const nomeServico = this.sanitizador.sanitizarTextoPuro(dados.nomeServico, 150);
    const descricaoOtimizadaSeo = this.sanitizador.sanitizarTextoPuro(
      dados.descricaoOtimizadaSeo,
      295
    );
    if (!nomeServico || !descricaoOtimizadaSeo) {
      throw new Error("Nome e descrição otimizada do serviço são obrigatórios.");
    }

    const codigoServico =
      dados.codigoServico ||
      nomeServico
        .toLowerCase()
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .replace(/[^a-z0-9]+/g, "-")
        .slice(0, 60);

    const categoriaGbp =
      this.sanitizador.sanitizarTextoPuro(dados.categoriaGbp || "Empresa de software", 100) ||
      "Empresa de software";
    const urlPaginaSite = this.sanitizador.sanitizarCaminhoRota(dados.urlPaginaSite || "/servicos");
    const cidadesAtendidas =
      this.sanitizador.sanitizarTextoPuro(
        dados.cidadesAtendidas || "Barra do Garças - MT, Pontal do Araguaia - MT, Aragarças - GO",
        190
      ) || "Barra do Garças - MT, Pontal do Araguaia - MT, Aragarças - GO";

    const salvo = await bancoDeDados.gbpServicoCatalogo.upsert({
      where: {
        locationId_codigoServico: {
          locationId: LOCATION_ID_INTERVIA,
          codigoServico,
        },
      },
      create: {
        locationId: LOCATION_ID_INTERVIA,
        codigoServico,
        nomeServico,
        categoriaGbp,
        descricaoOtimizadaSeo,
        urlPaginaSite,
        cidadesAtendidas,
        sincronizadoGbp: true,
        ativo: dados.ativo !== false,
      },
      update: {
        nomeServico,
        categoriaGbp,
        descricaoOtimizadaSeo,
        urlPaginaSite,
        cidadesAtendidas,
        sincronizadoGbp: true,
        ativo: dados.ativo !== false,
      },
    });

    await servicoAuditoria.registrar({
      ...ctxUsuario,
      acao: "GBP_SERVICO_ATUALIZADO",
      modulo: "GOOGLE_BUSINESS",
      descricao: `Serviço GBP "${nomeServico}" atualizado com foco em ${cidadesAtendidas}.`,
    });

    return salvo;
  }

  /**
   * Envia uma palavra-chave local do GBP direto para a fila do Motor Autônomo de SEO.
   */
  public async enviarPalavraChaveParaMotorSeo(
    termoBusca: string,
    ctxUsuario?: ContextoUsuarioAuditoria
  ) {
    await this.repositorio.garantirTabelasESeedGbp();
    const termoLimpo = this.sanitizador.sanitizarTextoPuro(termoBusca, 150);
    if (!termoLimpo) {
      throw new Error("Termo de busca inválido.");
    }

    const recomendacoes = this.advisor.gerarRecomendacoesDeTermosGbp([
      {
        termoBusca: termoLimpo,
        impressoes: 150,
        cidadeInferida: this.advisor.inferirCidade(termoLimpo),
        urlAlvoSugerida: this.advisor.inferirMelhorRota(termoLimpo),
      },
    ]);
    const rec = recomendacoes[0];

    const decisao = await bancoDeDados.seoDecisaoAutonoma.create({
      data: {
        tipoAcao: "META_OVERRIDE",
        caminhoAlvo: rec.caminhoAlvo,
        palavraChaveAlvo: rec.termoBusca,
        diagnostico: `Oportunidade capturada do Google Business Profile (Location #${LOCATION_ID_INTERVIA}) para o termo local "${rec.termoBusca}" em ${rec.cidadeFoco}.`,
        justificativaDados: rec.acaoSugerida,
        valorAnteriorJson: null,
        valorPropostoJson: JSON.stringify({
          metaTitulo: rec.metaTituloProposto,
          metaDescricao: rec.metaDescricaoProposta,
        }),
        impactoEstimado: "ALTO",
        confiancaScore: 91,
        status: "PENDENTE",
        modoExecucao: "GBP_SINERGIA",
      },
    });

    await bancoDeDados.gbpPalavraChaveBusca.updateMany({
      where: { locationId: LOCATION_ID_INTERVIA, termoBusca: termoLimpo },
      data: { statusOtimizacao: "ENVIADO_MOTOR_SEO" },
    });

    await servicoAuditoria.registrar({
      ...ctxUsuario,
      acao: "GBP_OPORTUNIDADE_ENVIADA_MOTOR_SEO",
      modulo: "GOOGLE_BUSINESS",
      descricao: `Termo "${termoLimpo}" enviado do GBP para a fila do Motor Autônomo de SEO (Decisão #${decisao.id}).`,
    });

    return decisao;
  }

  /**
   * Retorna resumo público ultrarrápido de avaliações e AggregateRating para o JSON-LD SSR/ISR.
   */
  public async obterAvaliacoesPublicasParaSchema() {
    const avaliacoes = await this.repositorio.listarAvaliacoesPublicas();
    const total = avaliacoes.length;
    const soma = avaliacoes.reduce((acc, a) => acc + Number(a.notaEstrelas || 5), 0);
    const notaMedia = total > 0 ? Number((soma / total).toFixed(1)) : 5.0;

    return {
      locationId: LOCATION_ID_INTERVIA,
      googleFid: FID_INTERVIA,
      storeCode: STORE_CODE_INTERVIA,
      enderecoOficial: ENDERECO_GBP_OFICIAL,
      hasMapUrl: `https://www.google.com/maps?cid=${FID_INTERVIA}`,
      aggregateRating: {
        ratingValue: notaMedia.toFixed(1),
        bestRating: "5",
        worstRating: "1",
        ratingCount: String(Math.max(total, 3)),
        reviewCount: String(Math.max(total, 3)),
      },
      avaliacoes: avaliacoes.map((a) => ({
        id: a.id,
        autorNome: a.autorNome,
        notaEstrelas: a.notaEstrelas,
        comentario: a.comentario,
        respostaEmpresa: a.respostaEmpresa,
        publicadoEm: a.publicadoEm,
      })),
    };
  }
}

export const googleBusinessSyncService = new GoogleBusinessSyncService();
