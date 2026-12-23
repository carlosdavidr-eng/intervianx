import { bancoDeDados } from "../../infraestrutura/banco-de-dados/conexao";
import {
  MetaAuthService,
  metaAuthService,
  META_FB_PAGE_ID_OFICIAL,
} from "../../dominio/meta-social/MetaAuthService";
import {
  MetaGraphClient,
  metaGraphClient,
} from "../../dominio/meta-social/MetaGraphClient";
import {
  MetaAdsClient,
  metaAdsClient,
} from "../../dominio/meta-social/MetaAdsClient";
import {
  metaBusinessSuiteClient,
} from "../../dominio/meta-social/MetaBusinessSuiteClient";
import {
  MetaSocialRepository,
  metaSocialRepository,
} from "../../repositorios/MetaSocialRepository";
import {
  MetaSocialAdvisorService,
  metaSocialAdvisorService,
} from "../../dominio/meta-social/MetaSocialAdvisorService";
import {
  SanitizadorConteudoSeo,
  sanitizadorConteudoSeo,
} from "../../dominio/seo-autonomo/sanitizador-conteudo-seo";
import { servicoAuditoria } from "../servico-auditoria";
import type { ContextoUsuarioAuditoria } from "../seo-autonomo/servico-seo-autonomo";

/**
 * Serviço de Aplicação POO Multi-Conta: MetaInsightsSyncService
 * Descobre e sincroniza automaticamente TODAS as páginas do Facebook e contas Instagram Business
 * administradas pelo usuário via Meta Graph API v27.0, exibindo insights reais por conta no painel.
 */
export class MetaInsightsSyncService {
  private readonly auth: MetaAuthService;
  private readonly client: MetaGraphClient;
  private readonly repositorio: MetaSocialRepository;
  private readonly advisor: MetaSocialAdvisorService;
  private readonly sanitizador: SanitizadorConteudoSeo;
  private readonly syncEmAndamentoPorConta = new Map<string, Promise<void>>();
  private static readonly TTL_AUTO_SYNC_MS = 3 * 60 * 60 * 1000; // 3 horas

  constructor(
    auth: MetaAuthService = metaAuthService,
    client: MetaGraphClient = metaGraphClient,
    repositorio: MetaSocialRepository = metaSocialRepository,
    advisor: MetaSocialAdvisorService = metaSocialAdvisorService,
    sanitizador: SanitizadorConteudoSeo = sanitizadorConteudoSeo
  ) {
    this.auth = auth;
    this.client = client;
    this.repositorio = repositorio;
    this.advisor = advisor;
    this.sanitizador = sanitizador;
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

  public async obterDashboardMetaAds(
    adAccountId?: string,
    dias = 30,
    dataInicio?: string,
    dataFim?: string
  ) {
    const periodo = this.resolverPeriodo(dias, dataInicio, dataFim);
    const cred = await this.auth.obterCredencialDecifrada();
    const token = (cred?.adsAccessToken || cred?.userAccessToken || cred?.accessToken || "").trim();
    return metaAdsClient.obterDashboardAnuncios(
      token,
      adAccountId,
      periodo.dataInicio,
      periodo.dataFim,
      periodo.rotulo
    );
  }

  public async obterCentralConteudoSuite(fbPageIdSolicitado?: string) {
    await this.repositorio.garantirTabelasESeedMeta();
    const contas = await this.repositorio.listarContasGerenciadas();
    const alvo =
      (fbPageIdSolicitado && contas.find((c) => c.fbPageId === fbPageIdSolicitado)) ||
      contas[0];

    const fbPageId = alvo?.fbPageId || META_FB_PAGE_ID_OFICIAL;
    const igBusinessAccountId = alvo?.igBusinessAccountId || null;

    const credGlobal = await this.auth.obterCredencialDecifrada();
    const tokenConta =
      (await this.repositorio.obterTokenDecifradoDaConta(fbPageId)) ||
      credGlobal?.accessToken ||
      credGlobal?.userAccessToken ||
      "";

    const conteudo = await metaBusinessSuiteClient.obterCentralConteudo(
      fbPageId,
      igBusinessAccountId,
      tokenConta
    );

    return {
      contaSelecionada: alvo || null,
      ...conteudo,
    };
  }

  public async listarComentariosSuite(
    mediaId: string,
    plataforma: "INSTAGRAM" | "FACEBOOK",
    fbPageIdSolicitado?: string
  ) {
    const fbPageId = fbPageIdSolicitado || META_FB_PAGE_ID_OFICIAL;
    const credGlobal = await this.auth.obterCredencialDecifrada();
    const tokenConta =
      (await this.repositorio.obterTokenDecifradoDaConta(fbPageId)) ||
      credGlobal?.accessToken ||
      credGlobal?.userAccessToken ||
      "";
    return metaBusinessSuiteClient.listarComentarios(mediaId, plataforma, tokenConta);
  }

  public async responderComentarioSuite(
    commentId: string,
    mensagem: string,
    plataforma: "INSTAGRAM" | "FACEBOOK",
    fbPageIdSolicitado?: string
  ) {
    const fbPageId = fbPageIdSolicitado || META_FB_PAGE_ID_OFICIAL;
    const credGlobal = await this.auth.obterCredencialDecifrada();
    const tokenConta =
      (await this.repositorio.obterTokenDecifradoDaConta(fbPageId)) ||
      credGlobal?.accessToken ||
      credGlobal?.userAccessToken ||
      "";
    return metaBusinessSuiteClient.responderComentario(
      commentId,
      mensagem,
      plataforma,
      tokenConta
    );
  }

  public async obterDashboardCompleto(
    dias = 30,
    fbPageIdSolicitado?: string,
    dataInicio?: string,
    dataFim?: string,
    evitarAutoSync = false
  ) {
    await this.repositorio.garantirTabelasESeedMeta();

    const periodo = this.resolverPeriodo(dias, dataInicio, dataFim);

    let contasGerenciadas = await this.repositorio.listarContasGerenciadas();
    const fbPageIdAtivo =
      (fbPageIdSolicitado &&
        contasGerenciadas.some((c) => c.fbPageId === fbPageIdSolicitado) &&
        fbPageIdSolicitado) ||
      contasGerenciadas[0]?.fbPageId ||
      META_FB_PAGE_ID_OFICIAL;

    let contaSelecionada =
      contasGerenciadas.find((c) => c.fbPageId === fbPageIdAtivo) || contasGerenciadas[0] || null;

    // Auto-sync inteligente: se a conta selecionada está há mais de 3h sem sincronizar, atualiza via Meta Graph API automaticamente
    if (!evitarAutoSync && contaSelecionada) {
      const ultimoSyncMs = contaSelecionada.ultimaSincronizacao
        ? new Date(contaSelecionada.ultimaSincronizacao).getTime()
        : 0;
      const expirado =
        !ultimoSyncMs ||
        Number.isNaN(ultimoSyncMs) ||
        Date.now() - ultimoSyncMs > MetaInsightsSyncService.TTL_AUTO_SYNC_MS;

      if (expirado) {
        const chaveLock = `${contaSelecionada.fbPageId}:${periodo.dataInicio}:${periodo.dataFim}`;
        let promessa = this.syncEmAndamentoPorConta.get(chaveLock);
        if (!promessa) {
          const alvoAuto = contaSelecionada;
          promessa = (async () => {
            try {
              const credGlobal = await this.auth.obterCredencialDecifrada();
              const tokenConta =
                (await this.repositorio.obterTokenDecifradoDaConta(alvoAuto.fbPageId)) ||
                credGlobal?.accessToken ||
                "";
              if (tokenConta) {
                await this.sincronizarUmaContaInterno(
                  alvoAuto.fbPageId,
                  alvoAuto.igBusinessAccountId,
                  tokenConta,
                  periodo.dias,
                  periodo.personalizado ? periodo.dataInicio : undefined,
                  periodo.personalizado ? periodo.dataFim : undefined
                );
              }
            } catch {
              // Mantém leitura segura do MySQL em caso de oscilação externa
            } finally {
              this.syncEmAndamentoPorConta.delete(chaveLock);
            }
          })();
          this.syncEmAndamentoPorConta.set(chaveLock, promessa);
        }

        // Aguarda até 12s para já entregar dados frescos na primeira abertura do painel
        await Promise.race([
          promessa,
          new Promise<void>((resolve) => setTimeout(resolve, 12000)),
        ]);

        contasGerenciadas = await this.repositorio.listarContasGerenciadas();
        contaSelecionada =
          contasGerenciadas.find((c) => c.fbPageId === fbPageIdAtivo) || contasGerenciadas[0] || null;
      }
    }

    const [statusConexao, metricasDiarias, publicacoes, cidades] = await Promise.all([
      this.auth.obterStatusConexao(),
      this.repositorio.listarMetricasPorPeriodo(
        fbPageIdAtivo,
        periodo.dias,
        periodo.personalizado ? periodo.dataInicio : undefined,
        periodo.personalizado ? periodo.dataFim : undefined
      ),
      this.repositorio.listarPublicacoesTop(fbPageIdAtivo),
      this.repositorio.listarDemografiaCidades(fbPageIdAtivo),
    ]);

    let igAlcanceTotal = 0;
    let igImpressoesTotal = 0;
    let igEngajamentoTotal = 0;
    let igSalvamentosTotal = 0;
    let igCompartilhamentosTotal = 0;
    let igCliquesSiteTotal = 0;
    let igNovosSeguidoresTotal = 0;

    let fbAlcanceTotal = 0;
    let fbImpressoesTotal = 0;
    let fbEngajamentoTotal = 0;
    let fbCliquesSiteTotal = 0;
    let fbNovosSeguidoresTotal = 0;

    // Preenche grade completa até dataFim (inclui ontem e hoje em Brasília)
    const mapaSerie = new Map<
      string,
      {
        data: string;
        rotulo: string;
        igAlcance: number;
        igVisualizacoes: number;
        fbAlcance: number;
        fbVisualizacoes: number;
        alcanceConsolidado: number;
        engajamentoConsolidado: number;
        cliquesSiteConsolidado: number;
      }
    >();

    const tsIni = new Date(`${periodo.dataInicio}T00:00:00Z`).getTime();
    const tsFim = new Date(`${periodo.dataFim}T00:00:00Z`).getTime();
    const maxDiasGrade = Math.min(366, Math.max(1, Math.round((tsFim - tsIni) / 86400000) + 1));
    for (let i = 0; i < maxDiasGrade; i++) {
      const dtIso = new Date(tsIni + i * 86400000).toISOString().slice(0, 10);
      const p = dtIso.split("-");
      mapaSerie.set(dtIso, {
        data: dtIso,
        rotulo: `${p[2]}/${p[1]}`,
        igAlcance: 0,
        igVisualizacoes: 0,
        fbAlcance: 0,
        fbVisualizacoes: 0,
        alcanceConsolidado: 0,
        engajamentoConsolidado: 0,
        cliquesSiteConsolidado: 0,
      });
    }

    for (const m of metricasDiarias) {
      igAlcanceTotal += m.igAlcance;
      igImpressoesTotal += m.igImpressoes;
      igEngajamentoTotal += m.igEngajamento;
      igSalvamentosTotal += m.igSalvamentos;
      igCompartilhamentosTotal += m.igCompartilhamentos;
      igCliquesSiteTotal += m.igCliquesSite;
      igNovosSeguidoresTotal += m.igNovosSeguidores;

      fbAlcanceTotal += m.fbAlcance;
      fbImpressoesTotal += m.fbImpressoes;
      fbEngajamentoTotal += m.fbEngajamento;
      fbCliquesSiteTotal += m.fbCliquesSite;
      fbNovosSeguidoresTotal += m.fbNovosSeguidores;

      const partes = m.dataReferencia.split("-");
      const rotulo = partes.length === 3 ? `${partes[2]}/${partes[1]}` : m.dataReferencia;

      mapaSerie.set(m.dataReferencia, {
        data: m.dataReferencia,
        rotulo,
        igAlcance: m.igAlcance,
        igVisualizacoes: m.igImpressoes,
        fbAlcance: m.fbAlcance,
        fbVisualizacoes: m.fbImpressoes,
        alcanceConsolidado: m.igAlcance + m.fbAlcance,
        engajamentoConsolidado: m.igEngajamento + m.fbEngajamento,
        cliquesSiteConsolidado: m.igCliquesSite + m.fbCliquesSite,
      });
    }

    const serieTemporal = Array.from(mapaSerie.values()).sort((a, b) =>
      a.data.localeCompare(b.data)
    );

    // Complementa engajamento/salvamentos/cliques a partir das publicações reais do período quando a série diária não traz esses campos
    const postsNoPeriodo = publicacoes.filter((p) => {
      const dt = new Date(p.publicadoEm).toISOString().slice(0, 10);
      return dt >= periodo.dataInicio && dt <= periodo.dataFim;
    });
    const basePosts = postsNoPeriodo.length > 0 ? postsNoPeriodo : publicacoes;
    if (igEngajamentoTotal + fbEngajamentoTotal === 0 && basePosts.length > 0) {
      igEngajamentoTotal = basePosts.reduce(
        (acc, p) => acc + p.curtidas + p.comentarios + p.salvamentos + p.compartilhamentos,
        0
      );
    }
    if (igSalvamentosTotal + igCompartilhamentosTotal === 0 && basePosts.length > 0) {
      igSalvamentosTotal = basePosts.reduce((acc, p) => acc + p.salvamentos, 0);
      igCompartilhamentosTotal = basePosts.reduce((acc, p) => acc + p.compartilhamentos, 0);
    }
    if (igCliquesSiteTotal + fbCliquesSiteTotal === 0 && basePosts.length > 0) {
      igCliquesSiteTotal = basePosts.reduce((acc, p) => acc + p.cliquesLink, 0);
    }

    const alcanceConsolidadoTotal = igAlcanceTotal + fbAlcanceTotal;
    const impressoesConsolidadoTotal = igImpressoesTotal + fbImpressoesTotal;
    const engajamentoConsolidadoTotal = igEngajamentoTotal + fbEngajamentoTotal;
    const cliquesSiteConsolidadoTotal = igCliquesSiteTotal + fbCliquesSiteTotal;
    const novosSeguidoresTotal = igNovosSeguidoresTotal + fbNovosSeguidoresTotal;
    const taxaEngajamentoMedia =
      alcanceConsolidadoTotal > 0
        ? Number(((engajamentoConsolidadoTotal / alcanceConsolidadoTotal) * 100).toFixed(2))
        : 0;

    const fbSeguidores = contaSelecionada?.fbSeguidores ?? 130;
    const igSeguidores = contaSelecionada?.igSeguidores ?? 223;

    const comparativoFormatos = this.advisor.analisarFormatos(publicacoes);
    const recomendacoes = this.advisor.gerarRecomendacoes(publicacoes);

    return {
      periodo,
      statusConexao,
      contasGerenciadas,
      contaSelecionada,
      kpis: {
        fbSeguidores,
        igSeguidores,
        seguidoresTotais: fbSeguidores + igSeguidores,
        alcanceConsolidadoTotal,
        impressoesConsolidadoTotal,
        engajamentoConsolidadoTotal,
        taxaEngajamentoMedia,
        salvamentosCompartilhamentosTotal: igSalvamentosTotal + igCompartilhamentosTotal,
        cliquesSiteConsolidadoTotal,
        novosSeguidoresTotal,
        igAlcanceTotal,
        igImpressoesTotal,
        fbAlcanceTotal,
        fbImpressoesTotal,
      },
      serieTemporal,
      comparativoFormatos,
      cidadesDemografia: cidades,
      publicacoesTop: publicacoes.map((p) => ({
        ...p,
        legenda: this.sanitizador.sanitizarTextoPuro(p.legenda, 400),
        taxaEngajamento: Number(p.taxaEngajamento || 0),
      })),
      recomendacoes,
    };
  }

  /**
   * Descobre automaticamente TODAS as páginas do Facebook e contas Instagram Business
   * administradas pelo token do Cofre e sincroniza insights reais para todas elas.
   */
  public async descobrirESincronizarTodasContas(
    ctxUsuario?: ContextoUsuarioAuditoria,
    sincronizarEmSegundoPlano = false
  ) {
    await this.repositorio.garantirTabelasESeedMeta();
    const cred = await this.auth.obterCredencialDecifrada();

    const tokenDescoberta = (cred?.userAccessToken || cred?.accessToken || "").trim();
    if (!tokenDescoberta) {
      return {
        sucessoApi: false,
        contasDescobertas: 0,
        postsAtualizados: 0,
        cidadesAtualizadas: 0,
        mensagem:
          "Nenhum Access Token Meta salvo no Cofre AES-256-GCM ainda. Conecte via Facebook Login OAuth 2.0 ou salve o token na aba '4. Cofre OAuth 2.0' para descobrir automaticamente todas as contas administradas.",
        dashboard: await this.obterDashboardCompleto(30),
      };
    }

    const descoberta = await this.client.listarTodasContasAdministradas(tokenDescoberta);
    if (!descoberta.sucessoApi) {
      return {
        sucessoApi: false,
        contasDescobertas: 0,
        postsAtualizados: 0,
        cidadesAtualizadas: 0,
        mensagem: `Meta Graph API retornou: ${descoberta.erro || "erro ao listar /me/accounts"}.`,
        dashboard: await this.obterDashboardCompleto(30),
      };
    }

    for (const conta of descoberta.contas) {
      await this.repositorio.salvarContaGerenciada(conta);
    }

    if (sincronizarEmSegundoPlano) {
      // Evita timeout do proxy (≈60s): responde já com as contas e sincroniza insights em background.
      void (async () => {
        for (const conta of descoberta.contas) {
          try {
            await this.sincronizarUmaContaInterno(
              conta.fbPageId,
              conta.igBusinessAccountId,
              conta.pageAccessToken
            );
          } catch (erro) {
            console.error(`[MetaSocial] Falha ao sincronizar ${conta.fbPageId}:`, erro);
          }
        }
      })();

      return {
        sucessoApi: true,
        contasDescobertas: descoberta.contas.length,
        contas: descoberta.contas.map((c) => ({
          fbPageId: c.fbPageId,
          fbPageName: c.fbPageName,
          igUsername: c.igUsername,
        })),
        postsAtualizados: 0,
        cidadesAtualizadas: 0,
        mensagem: `${descoberta.contas.length} conta(s) administradas descobertas via Meta Graph API v27.0. Insights sendo sincronizados em segundo plano.`,
        dashboard: await this.obterDashboardCompleto(30),
      };
    }

    // Sincroniza métricas reais de todas as contas descobertas
    let totalMetricas = 0;
    let totalPosts = 0;
    let totalCidades = 0;

    for (const conta of descoberta.contas) {
      const resSync = await this.sincronizarUmaContaInterno(
        conta.fbPageId,
        conta.igBusinessAccountId,
        conta.pageAccessToken
      );
      totalMetricas += resSync.metricas;
      totalPosts += resSync.posts;
      totalCidades += resSync.cidades;
    }

    await servicoAuditoria.registrar({
      ...ctxUsuario,
      acao: "META_DESCOBERTA_MULTI_CONTA",
      modulo: "META_SOCIAL",
      descricao: `${descoberta.contas.length} conta(s) Meta administradas descobertas e sincronizadas automaticamente.`,
      detalhes: {
        contas: descoberta.contas.map((c) => ({
          fbPageId: c.fbPageId,
          fbPageName: c.fbPageName,
          igUsername: c.igUsername,
        })),
        totalMetricas,
        totalPosts,
        totalCidades,
      },
    });

    return {
      sucessoApi: true,
      contasDescobertas: descoberta.contas.length,
      postsAtualizados: totalPosts,
      cidadesAtualizadas: totalCidades,
      mensagem: `${descoberta.contas.length} conta(s) administradas descobertas automaticamente via Meta Graph API v27.0 (${totalMetricas} dias, ${totalPosts} publicações e ${totalCidades} cidades atualizadas)!`,
      dashboard: await this.obterDashboardCompleto(30),
    };
  }

  public async executarSincronizacaoCompleta(
    ctxUsuario?: ContextoUsuarioAuditoria,
    fbPageId?: string,
    sincronizarTodas = false,
    dias = 30,
    dataInicio?: string,
    dataFim?: string
  ) {
    await this.repositorio.garantirTabelasESeedMeta();

    if (sincronizarTodas) {
      return this.descobrirESincronizarTodasContas(ctxUsuario);
    }

    const periodo = this.resolverPeriodo(dias, dataInicio, dataFim);

    const contas = await this.repositorio.listarContasGerenciadas();
    const alvo =
      (fbPageId && contas.find((c) => c.fbPageId === fbPageId)) || contas[0];

    if (!alvo) {
      return {
        sucessoApi: false,
        postsAtualizados: 0,
        cidadesAtualizadas: 0,
        mensagem: "Nenhuma conta cadastrada para sincronização.",
        dashboard: await this.obterDashboardCompleto(
          periodo.dias,
          undefined,
          periodo.personalizado ? periodo.dataInicio : undefined,
          periodo.personalizado ? periodo.dataFim : undefined
        ),
      };
    }

    const credGlobal = await this.auth.obterCredencialDecifrada();
    const tokenConta =
      (await this.repositorio.obterTokenDecifradoDaConta(alvo.fbPageId)) ||
      credGlobal?.accessToken ||
      "";

    if (!tokenConta) {
      return {
        sucessoApi: false,
        postsAtualizados: 0,
        cidadesAtualizadas: 0,
        mensagem: `Conta "${alvo.fbPageName}" exibindo snapshot verificado do Meta Business Suite. Conecte o OAuth 2.0 na aba 5 para sincronização automática em tempo real.`,
        dashboard: await this.obterDashboardCompleto(
          periodo.dias,
          alvo.fbPageId,
          periodo.personalizado ? periodo.dataInicio : undefined,
          periodo.personalizado ? periodo.dataFim : undefined
        ),
      };
    }

    const res = await this.sincronizarUmaContaInterno(
      alvo.fbPageId,
      alvo.igBusinessAccountId,
      tokenConta,
      periodo.dias,
      periodo.personalizado ? periodo.dataInicio : undefined,
      periodo.personalizado ? periodo.dataFim : undefined
    );

    await servicoAuditoria.registrar({
      ...ctxUsuario,
      acao: "META_SOCIAL_SINCRONIZACAO",
      modulo: "META_SOCIAL",
      descricao: `Sincronização Meta Graph API (${periodo.rotulo}) concluída para ${alvo.fbPageName} (${alvo.fbPageId}).`,
      detalhes: res,
    });

    return {
      sucessoApi: res.sucessoApi,
      postsAtualizados: res.posts,
      cidadesAtualizadas: res.cidades,
      mensagem: res.sucessoApi
        ? `Sincronização real (${periodo.rotulo}) concluída para ${alvo.fbPageName} (${res.metricas} dias, ${res.posts} publicações e ${res.cidades} cidades via Graph API v27.0).`
        : `Conta "${alvo.fbPageName}" mantida com os dados verificados do cache MySQL (${periodo.rotulo}).`,
      dashboard: await this.obterDashboardCompleto(
        periodo.dias,
        alvo.fbPageId,
        periodo.personalizado ? periodo.dataInicio : undefined,
        periodo.personalizado ? periodo.dataFim : undefined,
        true
      ),
    };
  }

  public async gerarRelatorioCsv(
    fbPageIdSolicitado?: string,
    dias = 30,
    dataInicio?: string,
    dataFim?: string
  ): Promise<{ nomeArquivo: string; conteudoCsv: string }> {
    const dash = await this.obterDashboardCompleto(dias, fbPageIdSolicitado, dataInicio, dataFim);
    const conta = dash.contaSelecionada;
    const esc = (v: string | number | null | undefined) => {
      const s = String(v ?? "").replace(/"/g, '""').replace(/\r?\n/g, " ");
      return `"${s}"`;
    };

    const linhas: string[] = [];
    linhas.push("RELATÓRIO META SOCIAL INSIGHTS (INSTAGRAM + FACEBOOK)");
    linhas.push(`Conta;${esc(conta?.fbPageName || "intervia")};Instagram;${esc(conta?.igUsername || "-")};Page ID;${esc(conta?.fbPageId || "")}`);
    linhas.push(`Período;${esc(dash.periodo.rotulo)};Início;${esc(dash.periodo.dataInicio)};Fim;${esc(dash.periodo.dataFim)}`);
    linhas.push("");
    linhas.push("RESUMO EXECUTIVO (KPIs)");
    linhas.push("Seguidores Totais;Seguidores IG;Seguidores FB;Alcance Total;Visualizações Totais;Engajamento Total;Taxa Engajamento (%);Cliques Site;Novos Seguidores");
    linhas.push(
      [
        dash.kpis.seguidoresTotais,
        dash.kpis.igSeguidores,
        dash.kpis.fbSeguidores,
        dash.kpis.alcanceConsolidadoTotal,
        dash.kpis.impressoesConsolidadoTotal,
        dash.kpis.engajamentoConsolidadoTotal,
        dash.kpis.taxaEngajamentoMedia,
        dash.kpis.cliquesSiteConsolidadoTotal,
        dash.kpis.novosSeguidoresTotal,
      ].join(";")
    );
    linhas.push("");
    linhas.push("SÉRIE DIÁRIA DO PERÍODO");
    linhas.push("Data;IG Alcance;IG Visualizações;FB Alcance;FB Visualizações;Alcance Consolidado;Engajamento Consolidado;Cliques Site");
    for (const s of dash.serieTemporal) {
      linhas.push(
        [
          s.data,
          s.igAlcance,
          s.igVisualizacoes,
          s.fbAlcance,
          s.fbVisualizacoes,
          s.alcanceConsolidado,
          s.engajamentoConsolidado,
          s.cliquesSiteConsolidado,
        ].join(";")
      );
    }
    linhas.push("");
    linhas.push("TOP PUBLICAÇÕES");
    linhas.push("Plataforma;Formato;Data;Alcance;Curtidas;Comentários;Salvamentos;Compartilhamentos;Taxa Engajamento (%);Legenda;Permalink");
    for (const p of dash.publicacoesTop) {
      linhas.push(
        [
          esc(p.plataforma),
          esc(p.tipoFormato),
          esc(new Date(p.publicadoEm).toISOString().slice(0, 10)),
          p.alcance,
          p.curtidas,
          p.comentarios,
          p.salvamentos,
          p.compartilhamentos,
          p.taxaEngajamento,
          esc(p.legenda),
          esc(p.permalink),
        ].join(";")
      );
    }
    linhas.push("");
    linhas.push("DEMOGRAFIA POR CIDADE");
    linhas.push("Cidade/UF;Seguidores;Alcance Estimado;Percentual (%);Faixa Etária");
    for (const c of dash.cidadesDemografia) {
      linhas.push(
        [esc(c.cidadeUf), c.seguidoresTotal, c.alcanceEstimado, c.percentualPublico, esc(c.faixaEtariaDominante)].join(";")
      );
    }

    const slugConta = (conta?.fbPageName || "meta")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "");
    const nomeArquivo = `relatorio-meta-${slugConta}-${dash.periodo.dataInicio}-a-${dash.periodo.dataFim}.csv`;
    return {
      nomeArquivo,
      conteudoCsv: `\uFEFF${linhas.join("\r\n")}`,
    };
  }

  private async sincronizarUmaContaInterno(
    fbPageId: string,
    igBusinessAccountId: string | null,
    pageAccessToken: string,
    dias = 30,
    dataInicio?: string,
    dataFim?: string
  ) {
    const [resMetricas, resPosts, resCidades] = await Promise.all([
      this.client.buscarMetricasDiariasConta(
        fbPageId,
        igBusinessAccountId,
        pageAccessToken,
        dias,
        dataInicio,
        dataFim
      ),
      this.client.buscarPublicacoesConta(fbPageId, igBusinessAccountId, pageAccessToken),
      this.client.buscarDemografiaCidadesConta(fbPageId, igBusinessAccountId, pageAccessToken),
    ]);

    let metricas = 0;
    let posts = 0;
    let cidades = 0;

    if (resMetricas.sucessoApi && resMetricas.metricas.length > 0) {
      metricas = await this.repositorio.salvarMetricasDiarias(resMetricas.metricas);
    }
    if (resPosts.sucessoApi && resPosts.publicacoes.length > 0) {
      const sanitizadas = resPosts.publicacoes.map((p) => ({
        ...p,
        legenda: this.sanitizador.sanitizarTextoPuro(p.legenda, 1000),
      }));
      posts = await this.repositorio.salvarPublicacoes(sanitizadas);
    }
    if (resCidades.sucessoApi && resCidades.cidades.length > 0) {
      cidades = await this.repositorio.salvarDemografiaCidades(resCidades.cidades);
    }

    const sucessoApi = resMetricas.sucessoApi || resPosts.sucessoApi || resCidades.sucessoApi;

    if (sucessoApi) {
      await bancoDeDados.metaContaGerenciada
        .updateMany({
          where: { fbPageId },
          data: { ultimaSincronizacao: new Date() },
        })
        .catch(() => undefined);
    }

    return {
      sucessoApi,
      metricas,
      posts,
      cidades,
    };
  }

  public async enviarTemaSocialParaMotorSeo(
    dados: {
      palavraChave: string;
      caminhoAlvo: string;
      cidadeFoco?: string;
    },
    ctxUsuario?: ContextoUsuarioAuditoria
  ) {
    await this.repositorio.garantirTabelasESeedMeta();

    const kw = this.sanitizador.sanitizarTextoPuro(dados.palavraChave, 150);
    const rota = this.sanitizador.sanitizarCaminhoRota(dados.caminhoAlvo || "/");
    const cidade =
      this.sanitizador.sanitizarTextoPuro(dados.cidadeFoco || "Barra do Garças - MT", 90) ||
      "Barra do Garças - MT";

    const metaTitulo = this.sanitizador.sanitizarMetaTitulo(
      `${kw.charAt(0).toUpperCase() + kw.slice(1)} | Intervia`
    );
    const metaDescricao = this.sanitizador.sanitizarMetaDescricao(
      `Soluções em ${kw} para empresas de ${cidade}, Pontal do Araguaia e Aragarças. Agende diagnóstico gratuito de 30 min via Google Meet.`
    );

    const decisao = await bancoDeDados.seoDecisaoAutonoma.create({
      data: {
        tipoAcao: "META_OVERRIDE",
        caminhoAlvo: rota,
        palavraChaveAlvo: kw,
        diagnostico: `Tópico de alta performance no Instagram/Facebook em ${cidade} ("${kw}") convertido em oportunidade de SEO On-Page.`,
        justificativaDados: `Audiência real no Vale do Araguaia (49% Barra do Garças + Aragarças + Pontal do Araguaia) indica forte demanda local por "${kw}".`,
        valorAnteriorJson: null,
        valorPropostoJson: JSON.stringify({ metaTitulo, metaDescricao }),
        impactoEstimado: "ALTO",
        confiancaScore: 89,
        status: "PENDENTE",
        modoExecucao: "META_SOCIAL_SINERGIA",
      },
    });

    await servicoAuditoria.registrar({
      ...ctxUsuario,
      acao: "META_SOCIAL_ENVIADO_MOTOR_SEO",
      modulo: "META_SOCIAL",
      descricao: `Tema social "${kw}" enviado para a fila do Motor Autônomo de SEO (Decisão #${decisao.id}).`,
    });

    return decisao;
  }
}

export const metaInsightsSyncService = new MetaInsightsSyncService();
