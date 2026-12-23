import { bancoDeDados } from "../../infraestrutura/banco-de-dados/conexao";
import { servicoSearchConsole } from "../servico-search-console";
import { servicoGa4Dados } from "../google-analytics/servico-ga4-dados";
import { servicoAuditoria } from "../servico-auditoria";
import {
  motorDecisaoSeo,
  MotorDecisaoSeo,
  PropostaDecisaoSeo,
} from "../../dominio/seo-autonomo/motor-decisao-seo";
import {
  sanitizadorConteudoSeo,
  SanitizadorConteudoSeo,
} from "../../dominio/seo-autonomo/sanitizador-conteudo-seo";
import {
  revalidadorCacheIsr,
  RevalidadorCacheIsr,
} from "../../dominio/seo-autonomo/revalidador-cache-isr";

export interface ContextoUsuarioAuditoria {
  usuarioId?: number | null;
  usuarioNome?: string | null;
  usuarioEmail?: string | null;
  ip?: string | null;
  userAgent?: string | null;
}

/**
 * Serviço de Aplicação POO: ServicoSeoAutonomo
 * Orquestra ingestão de dados (GSC + GA4 + Palavras-chave locais),
 * persistência de snapshots diários, fila de decisões autônomas com governança,
 * aplicação segura de Meta Overrides / FAQs, rollback instantâneo e revalidação ISR.
 */
export class ServicoSeoAutonomo {
  private tabelasVerificadas = false;
  private readonly motor: MotorDecisaoSeo;
  private readonly sanitizador: SanitizadorConteudoSeo;
  private readonly revalidador: RevalidadorCacheIsr;

  constructor(
    motor: MotorDecisaoSeo = motorDecisaoSeo,
    sanitizador: SanitizadorConteudoSeo = sanitizadorConteudoSeo,
    revalidador: RevalidadorCacheIsr = revalidadorCacheIsr
  ) {
    this.motor = motor;
    this.sanitizador = sanitizador;
    this.revalidador = revalidador;
  }

  /**
   * Auto-DDL idempotente (CREATE TABLE IF NOT EXISTS) para garantir funcionamento imediato
   * em produção mesmo sem rodar `prisma db push` manualmente.
   */
  public async garantirTabelasSeoAutonomo(): Promise<void> {
    if (this.tabelasVerificadas) return;

    try {
      await bancoDeDados.$executeRawUnsafe(`
        CREATE TABLE IF NOT EXISTS seo_snapshots_diarios (
          id INT NOT NULL AUTO_INCREMENT,
          data_referencia VARCHAR(10) NOT NULL,
          url_pagina VARCHAR(255) NOT NULL,
          palavra_chave VARCHAR(180) NOT NULL DEFAULT '',
          origem VARCHAR(20) NOT NULL DEFAULT 'GSC',
          cliques INT NOT NULL DEFAULT 0,
          impressoes INT NOT NULL DEFAULT 0,
          ctr_percentual DECIMAL(6,2) NOT NULL DEFAULT 0.00,
          posicao_media DECIMAL(6,2) NOT NULL DEFAULT 0.00,
          sessoes_ga4 INT NOT NULL DEFAULT 0,
          taxa_rejeicao DECIMAL(6,2) NOT NULL DEFAULT 0.00,
          conversoes INT NOT NULL DEFAULT 0,
          criado_em DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
          PRIMARY KEY (id),
          UNIQUE KEY uk_seo_snapshot_dia_url_kw (data_referencia, url_pagina, palavra_chave, origem),
          KEY idx_seo_snapshot_data (data_referencia),
          KEY idx_seo_snapshot_url (url_pagina)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
      `);

      await bancoDeDados.$executeRawUnsafe(`
        CREATE TABLE IF NOT EXISTS seo_decisoes_autonomas (
          id INT NOT NULL AUTO_INCREMENT,
          tipo_acao VARCHAR(40) NOT NULL,
          caminho_alvo VARCHAR(255) NOT NULL,
          palavra_chave_alvo VARCHAR(180) NULL,
          diagnostico TEXT NOT NULL,
          justificativa_dados TEXT NOT NULL,
          valor_anterior_json LONGTEXT NULL,
          valor_proposto_json LONGTEXT NOT NULL,
          impacto_estimado VARCHAR(20) NOT NULL DEFAULT 'MEDIO',
          confianca_score INT NOT NULL DEFAULT 75,
          status VARCHAR(25) NOT NULL DEFAULT 'PENDENTE',
          modo_execucao VARCHAR(25) NOT NULL DEFAULT 'SEMI_AUTONOMO',
          aprovado_por_id INT NULL,
          aplicado_em DATETIME(3) NULL,
          revertido_em DATETIME(3) NULL,
          criado_em DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
          atualizado_em DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
          PRIMARY KEY (id),
          KEY idx_seo_decisoes_status_data (status, criado_em),
          KEY idx_seo_decisoes_caminho (caminho_alvo)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
      `);

      await bancoDeDados.$executeRawUnsafe(`
        CREATE TABLE IF NOT EXISTS seo_meta_overrides (
          id INT NOT NULL AUTO_INCREMENT,
          caminho VARCHAR(255) NOT NULL,
          meta_titulo VARCHAR(160) NOT NULL,
          meta_descricao VARCHAR(320) NOT NULL,
          subtitulo_hero TEXT NULL,
          ativo BOOLEAN NOT NULL DEFAULT TRUE,
          origem_decisao_id INT NULL,
          atualizado_por_id INT NULL,
          criado_em DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
          atualizado_em DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
          PRIMARY KEY (id),
          UNIQUE KEY seo_meta_overrides_caminho_key (caminho),
          KEY idx_seo_meta_override_ativo (ativo)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
      `);

      await bancoDeDados.$executeRawUnsafe(`
        CREATE TABLE IF NOT EXISTS gbp_avaliacoes_cache (
          id INT NOT NULL AUTO_INCREMENT,
          google_review_id VARCHAR(120) NOT NULL,
          autor_nome VARCHAR(150) NOT NULL,
          nota_estrelas INT NOT NULL,
          comentario TEXT NULL,
          resposta_empresa TEXT NULL,
          publicado_em DATETIME(3) NOT NULL,
          visivel_no_site BOOLEAN NOT NULL DEFAULT TRUE,
          criado_em DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
          atualizado_em DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
          PRIMARY KEY (id),
          UNIQUE KEY gbp_avaliacoes_cache_google_review_id_key (google_review_id),
          KEY idx_gbp_avaliacao_visivel_nota (visivel_no_site, nota_estrelas)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
      `);

      this.tabelasVerificadas = true;
    } catch (erro) {
      console.error("[ServicoSeoAutonomo.garantirTabelasSeoAutonomo] Erro no auto-DDL:", erro);
    }
  }

  /**
   * Retorna visão consolidada para o painel /admin/analytics (aba Motor Autônomo SEO).
   */
  public async obterPainel() {
    await this.garantirTabelasSeoAutonomo();

    const [
      decisoesPendentes,
      historicoDecisoes,
      overridesAtivos,
      ultimosSnapshots,
      avaliacoesGbp,
      totalPalavrasMonitoradas,
    ] = await Promise.all([
      bancoDeDados.seoDecisaoAutonoma.findMany({
        where: { status: "PENDENTE" },
        orderBy: [{ confiancaScore: "desc" }, { criadoEm: "desc" }],
        take: 30,
      }),
      bancoDeDados.seoDecisaoAutonoma.findMany({
        where: { status: { in: ["APLICADA", "REVERTIDA", "REJEITADA"] } },
        orderBy: { atualizadoEm: "desc" },
        take: 30,
      }),
      bancoDeDados.seoMetaOverride.findMany({
        where: { ativo: true },
        orderBy: { atualizadoEm: "desc" },
      }),
      bancoDeDados.seoSnapshotDiario.findMany({
        orderBy: [{ dataReferencia: "desc" }, { impressoes: "desc" }],
        take: 25,
      }),
      bancoDeDados.gbpAvaliacaoCache.findMany({
        where: { visivelNoSite: true },
        orderBy: { publicadoEm: "desc" },
        take: 10,
      }),
      bancoDeDados.seoPalavraChave.count(),
    ]);

    const totalAplicadas = historicoDecisoes.filter((d) => d.status === "APLICADA").length;
    const totalRevertidas = historicoDecisoes.filter((d) => d.status === "REVERTIDA").length;
    const ultimaExecucaoEm =
      decisoesPendentes[0]?.criadoEm ||
      historicoDecisoes[0]?.criadoEm ||
      ultimosSnapshots[0]?.criadoEm ||
      null;

    return {
      resumo: {
        decisoesPendentes: decisoesPendentes.length,
        decisoesAplicadas: totalAplicadas,
        decisoesRevertidas: totalRevertidas,
        overridesAtivos: overridesAtivos.length,
        palavrasMonitoradas: totalPalavrasMonitoradas,
        avaliacoesGbpEmCache: avaliacoesGbp.length,
        ultimaExecucaoEm,
      },
      decisoesPendentes: decisoesPendentes.map((d) => this.serializarDecisao(d)),
      historicoDecisoes: historicoDecisoes.map((d) => this.serializarDecisao(d)),
      overridesAtivos,
      ultimosSnapshots,
      avaliacoesGbp,
    };
  }

  /**
   * Executa um ciclo completo de coleta (GSC + GA4 + SEO Local) e geração de decisões.
   * Quando `modoPilotoAutomatico` é true, aplica automaticamente decisões META_OVERRIDE/DEFESA_CTR
   * com confiança >= 88%.
   */
  public async executarCicloAnalise(
    modoPilotoAutomatico = false,
    ctxUsuario?: ContextoUsuarioAuditoria
  ) {
    await this.garantirTabelasSeoAutonomo();

    const dataRef = new Date().toISOString().slice(0, 10);

    // 1. Coleta resiliente das fontes (sem quebrar se uma API externa estiver offline/sem permissão)
    const [gscRes, ga4Res, palavrasMonitoradas, overridesAtivosLista, faqsExistentes, pendentesExistentes] =
      await Promise.all([
        servicoSearchConsole.obterInsights(28).catch(() => ({ conectado: false } as any)),
        servicoGa4Dados.obterMetricasGerais(28, false).catch(() => null),
        bancoDeDados.seoPalavraChave.findMany({ orderBy: { id: "asc" } }).catch(() => []),
        bancoDeDados.seoMetaOverride.findMany({ where: { ativo: true } }).catch(() => []),
        bancoDeDados.faqItem.findMany({ where: { ativo: true }, select: { pergunta: true } }).catch(() => []),
        bancoDeDados.seoDecisaoAutonoma.findMany({
          where: { status: "PENDENTE" },
          select: { tipoAcao: true, caminhoAlvo: true, palavraChaveAlvo: true },
        }),
      ]);

    const consultasGsc = gscRes?.conectado && Array.isArray(gscRes.topConsultas) ? gscRes.topConsultas : [];
    const paginasGsc = gscRes?.conectado && Array.isArray(gscRes.topPaginas) ? gscRes.topPaginas : [];
    const topPaginasGa4 = Array.isArray(ga4Res?.topPaginas) ? ga4Res.topPaginas : [];
    const taxaRejeicaoGeralGa4 = Number(ga4Res?.resumo?.taxaRejeicao || 0);

    // 2. Persiste snapshots diários (GSC por página)
    let snapshotsSalvos = 0;
    for (const pag of paginasGsc.slice(0, 15)) {
      const rota = this.sanitizador.sanitizarCaminhoRota(pag.pagina);
      try {
        await bancoDeDados.seoSnapshotDiario.upsert({
          where: {
            dataReferencia_urlPagina_palavraChave_origem: {
              dataReferencia: dataRef,
              urlPagina: rota,
              palavraChave: "",
              origem: "GSC",
            },
          },
          create: {
            dataReferencia: dataRef,
            urlPagina: rota,
            palavraChave: "",
            origem: "GSC",
            cliques: Number(pag.cliques || 0),
            impressoes: Number(pag.impressoes || 0),
            ctrPercentual: Number(pag.ctr || 0),
            posicaoMedia: Number(pag.posicao || 0),
          },
          update: {
            cliques: Number(pag.cliques || 0),
            impressoes: Number(pag.impressoes || 0),
            ctrPercentual: Number(pag.ctr || 0),
            posicaoMedia: Number(pag.posicao || 0),
          },
        });
        snapshotsSalvos++;
      } catch {
        // Ignora colisão concorrente
      }
    }

    // 3. Executa o Motor de Decisão POO
    const mapaOverrides = new Map<string, { metaTitulo: string; metaDescricao: string }>();
    for (const ov of overridesAtivosLista) {
      mapaOverrides.set(ov.caminho, {
        metaTitulo: ov.metaTitulo,
        metaDescricao: ov.metaDescricao,
      });
    }

    const setFaqs = new Set<string>(faqsExistentes.map((f) => f.pergunta.toLowerCase().trim()));

    const propostas: PropostaDecisaoSeo[] = this.motor.avaliarOportunidades({
      consultasGsc,
      paginasGsc,
      palavrasMonitoradas,
      topPaginasGa4,
      taxaRejeicaoGeralGa4,
      overridesAtivos: mapaOverrides,
      perguntasFaqExistentes: setFaqs,
    });

    // Evita duplicar decisões já pendentes para o mesmo (tipoAcao, caminhoAlvo)
    const chavesPendentes = new Set(
      pendentesExistentes.map((p) => `${p.tipoAcao}::${p.caminhoAlvo}`)
    );

    const criadas: any[] = [];
    let aplicadasAutomaticamente = 0;

    for (const prop of propostas) {
      const chave = `${prop.tipoAcao}::${prop.caminhoAlvo}`;
      if (chavesPendentes.has(chave)) continue;

      const criada = await bancoDeDados.seoDecisaoAutonoma.create({
        data: {
          tipoAcao: prop.tipoAcao,
          caminhoAlvo: prop.caminhoAlvo,
          palavraChaveAlvo: prop.palavraChaveAlvo,
          diagnostico: prop.diagnostico,
          justificativaDados: prop.justificativaDados,
          valorAnteriorJson: prop.valorAnterior ? JSON.stringify(prop.valorAnterior) : null,
          valorPropostoJson: JSON.stringify(prop.valorProposto),
          impactoEstimado: prop.impactoEstimado,
          confiancaScore: prop.confiancaScore,
          status: "PENDENTE",
          modoExecucao: modoPilotoAutomatico ? "AUTONOMO" : "SEMI_AUTONOMO",
        },
      });

      chavesPendentes.add(chave);
      criadas.push(criada);

      // Piloto Automático seguro: aplica apenas META_OVERRIDE / DEFESA_CTR com alta confiança (>= 88)
      if (
        modoPilotoAutomatico &&
        prop.confiancaScore >= 88 &&
        (prop.tipoAcao === "META_OVERRIDE" || prop.tipoAcao === "DEFESA_CTR")
      ) {
        await this.aprovarEAplicar(criada.id, ctxUsuario);
        aplicadasAutomaticamente++;
      }
    }

    await servicoAuditoria.registrar({
      ...ctxUsuario,
      acao: "SEO_AUTONOMO_CICLO_EXECUTADO",
      modulo: "SEO_AUTONOMO",
      descricao: `Ciclo do Motor Autônomo de SEO executado (${criadas.length} novas propostas, ${aplicadasAutomaticamente} aplicadas automaticamente).`,
      detalhes: {
        gscConectado: Boolean(gscRes?.conectado),
        ga4Conectado: Boolean(ga4Res?.configurado),
        snapshotsSalvos,
        novasPropostas: criadas.length,
        aplicadasAutomaticamente,
        modoPilotoAutomatico,
      },
    });

    return {
      gscConectado: Boolean(gscRes?.conectado),
      ga4Conectado: Boolean(ga4Res?.configurado),
      snapshotsSalvos,
      novasPropostasCriadas: criadas.length,
      aplicadasAutomaticamente,
      painel: await this.obterPainel(),
    };
  }

  /**
   * Aprova e aplica uma decisão pendente (atualizando SeoMetaOverride ou FaqItem + revalidando ISR).
   */
  public async aprovarEAplicar(decisaoId: number, ctxUsuario?: ContextoUsuarioAuditoria) {
    await this.garantirTabelasSeoAutonomo();

    const decisao = await bancoDeDados.seoDecisaoAutonoma.findUnique({
      where: { id: decisaoId },
    });

    if (!decisao) {
      throw new Error("Decisão autônoma não encontrada.");
    }
    if (decisao.status !== "PENDENTE") {
      throw new Error(`Esta decisão já está com status ${decisao.status}.`);
    }

    const proposto = this.parseJsonSeguro(decisao.valorPropostoJson);
    let valorAnteriorAtualizado: Record<string, any> | null = this.parseJsonSeguro(
      decisao.valorAnteriorJson
    );
    const rotasParaRevalidar = [decisao.caminhoAlvo, "/"];
    const tagsParaRevalidar = ["home", "seo"];

    if (decisao.tipoAcao === "META_OVERRIDE" || decisao.tipoAcao === "DEFESA_CTR") {
      const rotaSegura = this.sanitizador.sanitizarCaminhoRota(decisao.caminhoAlvo);
      const metaTitulo = this.sanitizador.sanitizarMetaTitulo(String(proposto?.metaTitulo || ""));
      const metaDescricao = this.sanitizador.sanitizarMetaDescricao(
        String(proposto?.metaDescricao || "")
      );

      if (!metaTitulo || !metaDescricao) {
        throw new Error("Proposta de meta override inválida (título ou descrição ausente).");
      }

      const overrideAtual = await bancoDeDados.seoMetaOverride.findUnique({
        where: { caminho: rotaSegura },
      });

      valorAnteriorAtualizado = overrideAtual
        ? {
            existia: true,
            metaTitulo: overrideAtual.metaTitulo,
            metaDescricao: overrideAtual.metaDescricao,
            ativo: overrideAtual.ativo,
          }
        : { existia: false };

      await bancoDeDados.seoMetaOverride.upsert({
        where: { caminho: rotaSegura },
        create: {
          caminho: rotaSegura,
          metaTitulo,
          metaDescricao,
          ativo: true,
          origemDecisaoId: decisao.id,
          atualizadoPorId: ctxUsuario?.usuarioId || null,
        },
        update: {
          metaTitulo,
          metaDescricao,
          ativo: true,
          origemDecisaoId: decisao.id,
          atualizadoPorId: ctxUsuario?.usuarioId || null,
        },
      });
    } else if (decisao.tipoAcao === "FAQ_ESTRATEGICA") {
      const faqSanitizada = this.sanitizador.sanitizarFaq(
        String(proposto?.pergunta || ""),
        String(proposto?.resposta || "")
      );
      if (!faqSanitizada.pergunta || !faqSanitizada.resposta) {
        throw new Error("Proposta de FAQ inválida.");
      }

      const faqCriada = await bancoDeDados.faqItem.create({
        data: {
          pergunta: faqSanitizada.pergunta,
          resposta: faqSanitizada.resposta,
          categoria: this.sanitizador.sanitizarTextoPuro(String(proposto?.categoria || "SEO_LOCAL"), 50),
          ordem: 99,
          ativo: true,
        },
      });

      valorAnteriorAtualizado = { faqCriadaId: faqCriada.id };
      tagsParaRevalidar.push("faqs");
    }

    const atualizada = await bancoDeDados.seoDecisaoAutonoma.update({
      where: { id: decisao.id },
      data: {
        status: "APLICADA",
        aprovadoPorId: ctxUsuario?.usuarioId || null,
        aplicadoEm: new Date(),
        valorAnteriorJson: valorAnteriorAtualizado ? JSON.stringify(valorAnteriorAtualizado) : null,
      },
    });

    const revalidacao = await this.revalidador.revalidar(rotasParaRevalidar, tagsParaRevalidar);

    await servicoAuditoria.registrar({
      ...ctxUsuario,
      acao: "SEO_AUTONOMO_DECISAO_APLICADA",
      modulo: "SEO_AUTONOMO",
      descricao: `Decisão SEO #${decisao.id} (${decisao.tipoAcao}) aplicada em ${decisao.caminhoAlvo}.`,
      detalhes: { decisaoId: decisao.id, revalidacao },
    });

    return {
      decisao: this.serializarDecisao(atualizada),
      revalidacao,
    };
  }

  /**
   * Rejeita uma decisão pendente sem aplicar alterações.
   */
  public async rejeitarDecisao(decisaoId: number, ctxUsuario?: ContextoUsuarioAuditoria) {
    await this.garantirTabelasSeoAutonomo();

    const decisao = await bancoDeDados.seoDecisaoAutonoma.findUnique({ where: { id: decisaoId } });
    if (!decisao) throw new Error("Decisão autônoma não encontrada.");
    if (decisao.status !== "PENDENTE") {
      throw new Error(`Não é possível rejeitar uma decisão com status ${decisao.status}.`);
    }

    const atualizada = await bancoDeDados.seoDecisaoAutonoma.update({
      where: { id: decisao.id },
      data: {
        status: "REJEITADA",
        aprovadoPorId: ctxUsuario?.usuarioId || null,
      },
    });

    await servicoAuditoria.registrar({
      ...ctxUsuario,
      acao: "SEO_AUTONOMO_DECISAO_REJEITADA",
      modulo: "SEO_AUTONOMO",
      descricao: `Decisão SEO #${decisao.id} (${decisao.tipoAcao}) rejeitada.`,
      detalhes: { decisaoId: decisao.id, caminhoAlvo: decisao.caminhoAlvo },
    });

    return this.serializarDecisao(atualizada);
  }

  /**
   * Reverte (Rollback em 1 clique) uma decisão previamente aplicada e revalida o cache ISR.
   */
  public async reverterDecisao(decisaoId: number, ctxUsuario?: ContextoUsuarioAuditoria) {
    await this.garantirTabelasSeoAutonomo();

    const decisao = await bancoDeDados.seoDecisaoAutonoma.findUnique({ where: { id: decisaoId } });
    if (!decisao) throw new Error("Decisão autônoma não encontrada.");
    if (decisao.status !== "APLICADA") {
      throw new Error("Apenas decisões com status APLICADA podem ser revertidas.");
    }

    const anterior = this.parseJsonSeguro(decisao.valorAnteriorJson);
    const rotaSegura = this.sanitizador.sanitizarCaminhoRota(decisao.caminhoAlvo);

    if (decisao.tipoAcao === "META_OVERRIDE" || decisao.tipoAcao === "DEFESA_CTR") {
      if (anterior?.existia && anterior.metaTitulo && anterior.metaDescricao) {
        await bancoDeDados.seoMetaOverride.updateMany({
          where: { caminho: rotaSegura },
          data: {
            metaTitulo: String(anterior.metaTitulo),
            metaDescricao: String(anterior.metaDescricao),
            ativo: Boolean(anterior.ativo ?? true),
            atualizadoPorId: ctxUsuario?.usuarioId || null,
          },
        });
      } else {
        await bancoDeDados.seoMetaOverride.updateMany({
          where: { caminho: rotaSegura },
          data: { ativo: false, atualizadoPorId: ctxUsuario?.usuarioId || null },
        });
      }
    } else if (decisao.tipoAcao === "FAQ_ESTRATEGICA" && anterior?.faqCriadaId) {
      await bancoDeDados.faqItem.updateMany({
        where: { id: Number(anterior.faqCriadaId) },
        data: { ativo: false },
      });
    }

    const atualizada = await bancoDeDados.seoDecisaoAutonoma.update({
      where: { id: decisao.id },
      data: {
        status: "REVERTIDA",
        revertidoEm: new Date(),
      },
    });

    const revalidacao = await this.revalidador.revalidar([rotaSegura, "/"], ["home", "faqs", "seo"]);

    await servicoAuditoria.registrar({
      ...ctxUsuario,
      acao: "SEO_AUTONOMO_DECISAO_REVERTIDA",
      modulo: "SEO_AUTONOMO",
      descricao: `Rollback executado na decisão SEO #${decisao.id} (${decisao.caminhoAlvo}).`,
      detalhes: { decisaoId: decisao.id, revalidacao },
    });

    return {
      decisao: this.serializarDecisao(atualizada),
      revalidacao,
    };
  }

  /**
   * Consulta pública de Meta Override ativo para o Next.js generateMetadata().
   */
  public async obterOverridePorRota(caminho: string) {
    await this.garantirTabelasSeoAutonomo();
    const rotaSegura = this.sanitizador.sanitizarCaminhoRota(caminho);

    return bancoDeDados.seoMetaOverride.findFirst({
      where: { caminho: rotaSegura, ativo: true },
      select: {
        caminho: true,
        metaTitulo: true,
        metaDescricao: true,
        subtituloHero: true,
        atualizadoEm: true,
      },
    });
  }

  private parseJsonSeguro(texto: string | null | undefined): Record<string, any> | null {
    if (!texto) return null;
    try {
      return JSON.parse(texto);
    } catch {
      return null;
    }
  }

  private serializarDecisao(d: any) {
    return {
      ...d,
      valorAnterior: this.parseJsonSeguro(d.valorAnteriorJson),
      valorProposto: this.parseJsonSeguro(d.valorPropostoJson),
    };
  }
}

export const servicoSeoAutonomo = new ServicoSeoAutonomo();
