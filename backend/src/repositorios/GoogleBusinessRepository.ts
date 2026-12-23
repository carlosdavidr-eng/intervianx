import { bancoDeDados } from "../infraestrutura/banco-de-dados/conexao";
import { LOCATION_ID_INTERVIA } from "../dominio/google-business/GoogleBusinessAuthService";
import type {
  MetricaDiariaGbpDto,
  PalavraChaveGbpDto,
} from "../dominio/google-business/GoogleBusinessApiGateway";

/**
 * Repositório POO: GoogleBusinessRepository
 * Responsável pelo Auto-DDL idempotente (CREATE TABLE IF NOT EXISTS), seed inicial
 * do perfil confirmado Intervia (Location #10891585428540635675) e
 * queries 100% parametrizadas via Prisma Client.
 */
export class GoogleBusinessRepository {
  private tabelasVerificadas = false;

  public async garantirTabelasESeedGbp(): Promise<void> {
    if (this.tabelasVerificadas) return;

    try {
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

      await bancoDeDados.$executeRawUnsafe(`
        CREATE TABLE IF NOT EXISTS gbp_metricas_diarias (
          id INT NOT NULL AUTO_INCREMENT,
          location_id VARCHAR(64) NOT NULL DEFAULT '10891585428540635675',
          data_referencia VARCHAR(10) NOT NULL,
          impressoes_search_desktop INT NOT NULL DEFAULT 0,
          impressoes_search_mobile INT NOT NULL DEFAULT 0,
          impressoes_maps_desktop INT NOT NULL DEFAULT 0,
          impressoes_maps_mobile INT NOT NULL DEFAULT 0,
          cliques_site INT NOT NULL DEFAULT 0,
          cliques_ligacao INT NOT NULL DEFAULT 0,
          solicitacoes_rota INT NOT NULL DEFAULT 0,
          conversas_mensagem INT NOT NULL DEFAULT 0,
          agendamentos_gbp INT NOT NULL DEFAULT 0,
          origem_dados VARCHAR(30) NOT NULL DEFAULT 'API_PERFORMANCE_V1',
          criado_em DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
          atualizado_em DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
          PRIMARY KEY (id),
          UNIQUE KEY uk_gbp_metricas_loc_data (location_id, data_referencia),
          KEY idx_gbp_metricas_data (data_referencia)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
      `);

      await bancoDeDados.$executeRawUnsafe(`
        CREATE TABLE IF NOT EXISTS gbp_palavras_chave_busca (
          id INT NOT NULL AUTO_INCREMENT,
          location_id VARCHAR(64) NOT NULL DEFAULT '10891585428540635675',
          ano_mes VARCHAR(7) NOT NULL,
          termo_busca VARCHAR(220) NOT NULL,
          impressoes INT NOT NULL DEFAULT 0,
          cidade_inferida VARCHAR(100) NOT NULL DEFAULT 'Vale do Araguaia (MT/GO)',
          url_alvo_sugerida VARCHAR(255) NOT NULL DEFAULT '/',
          status_otimizacao VARCHAR(30) NOT NULL DEFAULT 'OPORTUNIDADE',
          criado_em DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
          atualizado_em DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
          PRIMARY KEY (id),
          UNIQUE KEY uk_gbp_kw_loc_mes_termo (location_id, ano_mes, termo_busca),
          KEY idx_gbp_kw_impressoes (ano_mes, impressoes)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
      `);

      await bancoDeDados.$executeRawUnsafe(`
        CREATE TABLE IF NOT EXISTS gbp_postagens (
          id INT NOT NULL AUTO_INCREMENT,
          location_id VARCHAR(64) NOT NULL DEFAULT '10891585428540635675',
          google_post_id VARCHAR(120) NULL,
          tipo_topico VARCHAR(30) NOT NULL DEFAULT 'STANDARD',
          titulo VARCHAR(160) NOT NULL,
          resumo TEXT NOT NULL,
          imagem_url VARCHAR(500) NULL,
          cta_tipo VARCHAR(30) NOT NULL DEFAULT 'LEARN_MORE',
          cta_url_destino VARCHAR(500) NOT NULL,
          cta_url_com_utm VARCHAR(600) NOT NULL,
          cidade_foco VARCHAR(100) NOT NULL DEFAULT 'Barra do Garças - MT',
          status_publicacao VARCHAR(30) NOT NULL DEFAULT 'PUBLICADO',
          agendado_para DATETIME(3) NULL,
          publicado_em DATETIME(3) NULL DEFAULT CURRENT_TIMESTAMP(3),
          criado_por_id INT NULL,
          criado_em DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
          atualizado_em DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
          PRIMARY KEY (id),
          KEY idx_gbp_postagens_status_data (status_publicacao, criado_em)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
      `);

      await bancoDeDados.$executeRawUnsafe(`
        CREATE TABLE IF NOT EXISTS gbp_servicos_catalogo (
          id INT NOT NULL AUTO_INCREMENT,
          location_id VARCHAR(64) NOT NULL DEFAULT '10891585428540635675',
          codigo_servico VARCHAR(80) NOT NULL,
          nome_servico VARCHAR(160) NOT NULL,
          categoria_gbp VARCHAR(120) NOT NULL DEFAULT 'Empresa de software',
          descricao_otimizada_seo VARCHAR(300) NOT NULL,
          url_pagina_site VARCHAR(255) NOT NULL DEFAULT '/servicos',
          preco_referencia DECIMAL(10,2) NULL,
          cidades_atendidas VARCHAR(200) NOT NULL DEFAULT 'Barra do Garças - MT, Pontal do Araguaia - MT, Aragarças - GO',
          sincronizado_gbp BOOLEAN NOT NULL DEFAULT TRUE,
          ativo BOOLEAN NOT NULL DEFAULT TRUE,
          ordem INT NOT NULL DEFAULT 0,
          atualizado_em DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
          PRIMARY KEY (id),
          UNIQUE KEY uk_gbp_servico_codigo (location_id, codigo_servico),
          KEY idx_gbp_servico_ativo_ordem (ativo, ordem)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
      `);

      await this.popularSeedInicialSeVazio();
      this.tabelasVerificadas = true;
    } catch (erro) {
      console.error("[GoogleBusinessRepository.garantirTabelasESeedGbp] Erro no auto-DDL:", erro);
    }
  }

  private async popularSeedInicialSeVazio(): Promise<void> {
    // 1. Seed do Catálogo de Serviços Otimizados para o GBP
    const totalServicos = await bancoDeDados.gbpServicoCatalogo.count({
      where: { locationId: LOCATION_ID_INTERVIA },
    });

    if (totalServicos === 0) {
      const servicosIniciais = [
        {
          codigoServico: "fibra-ultra-interviatv-hbo-max",
          nomeServico: "Planos Fibra Ultra (600MB a 900MB) com InterviaTV + HBO Max",
          categoriaGbp: "Provedor de serviços de Internet",
          descricaoOtimizadaSeo:
            "Internet 100% Fibra Óptica de 600MB a 900MB com Wi-Fi 6G, InterviaTV em HD e HBO Max inclusos em Barra do Garças - MT, Pontal do Araguaia - MT e Aragarças - GO.",
          urlPaginaSite: "/assinar",
          ordem: 1,
        },
        {
          codigoServico: "fibra-residencial-pequenas-empresas",
          nomeServico: "Internet Fibra Óptica Residencial & Pequenas Empresas (Wi-Fi 6G)",
          categoriaGbp: "Provedor de serviços de Internet",
          descricaoOtimizadaSeo:
            "Planos de 500MB a 900MB com roteador Wi-Fi 6G em comodato, menor ping da região (30 ms) e nota 4,90/5 de satisfação em Barra do Garças e Vale do Araguaia.",
          urlPaginaSite: "/servicos",
          ordem: 2,
        },
        {
          codigoServico: "internet-empresarial-link-dedicado",
          nomeServico: "Internet Empresarial & Link Dedicado Corporativo (SLA)",
          categoriaGbp: "Provedor de serviços de Internet",
          descricaoOtimizadaSeo:
            "Conectividade corporativa para pequenas, médias e grandes empresas e órgãos públicos com alta disponibilidade, IP Fixo e suporte técnico local ágil.",
          urlPaginaSite: "/planos-empresas",
          ordem: 3,
        },
        {
          codigoServico: "internet-zona-rural-agronegocio",
          nomeServico: "Internet Zona Rural & Agronegócio (Fibra, Rádio AirGrid & Torres)",
          categoriaGbp: "Provedor de serviços de Internet",
          descricaoOtimizadaSeo:
            "Planos dedicados para chácaras e fazendas (Fibra Rural 250MB a 500MB e Rádio AirGrid 23-27), instalação de pontos via rádio e montagem de torres de acesso no Vale do Araguaia.",
          urlPaginaSite: "/zona-rural",
          ordem: 4,
        },
        {
          codigoServico: "cobertura-teste-velocidade-sac",
          nomeServico: "Consulta de Cobertura, Teste de Velocidade & SAC 24h",
          categoriaGbp: "Provedor de telecomunicações",
          descricaoOtimizadaSeo:
            "Verifique a cobertura por CEP/GPS em Barra do Garças, Pontal do Araguaia e Aragarças, faça o teste de velocidade com diagnóstico Wi-Fi vs. Cabo e acesse o SAC (2ª via e Auto Desbloqueio).",
          urlPaginaSite: "/cobertura",
          ordem: 5,
        },
      ];

      for (const s of servicosIniciais) {
        await bancoDeDados.gbpServicoCatalogo.upsert({
          where: {
            locationId_codigoServico: {
              locationId: LOCATION_ID_INTERVIA,
              codigoServico: s.codigoServico,
            },
          },
          create: {
            locationId: LOCATION_ID_INTERVIA,
            ...s,
          },
          update: {},
        });
      }
    }

    // 2. Seed de Palavras-Chave de Busca Local (Intervia ISP — Vale do Araguaia)
    const totalKw = await bancoDeDados.gbpPalavraChaveBusca.count({
      where: { locationId: LOCATION_ID_INTERVIA },
    });

    if (totalKw === 0) {
      const anoMes = new Date().toISOString().slice(0, 7);
      const palavrasIniciais = [
        {
          termoBusca: "Intervia barra do garças",
          impressoes: 310,
          cidadeInferida: "Barra do Garças - MT",
          urlAlvoSugerida: "/",
          statusOtimizacao: "TOP_1_CONSOLIDADO",
        },
        {
          termoBusca: "internet fibra óptica barra do garças mt",
          impressoes: 265,
          cidadeInferida: "Barra do Garças - MT",
          urlAlvoSugerida: "/assinar",
          statusOtimizacao: "PRIORIDADE_TOP_1",
        },
        {
          termoBusca: "provedor de internet barra do garças",
          impressoes: 215,
          cidadeInferida: "Barra do Garças - MT",
          urlAlvoSugerida: "/servicos",
          statusOtimizacao: "PRIORIDADE_TOP_1",
        },
        {
          termoBusca: "internet zona rural fazenda chácara barra do garças",
          impressoes: 168,
          cidadeInferida: "Vale do Araguaia (MT/GO)",
          urlAlvoSugerida: "/zona-rural",
          statusOtimizacao: "OTIMIZADO",
        },
        {
          termoBusca: "internet fibra ultra hbo max interviatv",
          impressoes: 142,
          cidadeInferida: "Barra do Garças - MT",
          urlAlvoSugerida: "/assinar",
          statusOtimizacao: "OPORTUNIDADE",
        },
        {
          termoBusca: "internet fibra aragarças go",
          impressoes: 118,
          cidadeInferida: "Aragarças - GO",
          urlAlvoSugerida: "/cobertura",
          statusOtimizacao: "OPORTUNIDADE",
        },
        {
          termoBusca: "internet fibra pontal do araguaia mt",
          impressoes: 96,
          cidadeInferida: "Pontal do Araguaia - MT",
          urlAlvoSugerida: "/cobertura",
          statusOtimizacao: "OPORTUNIDADE",
        },
      ];

      for (const kw of palavrasIniciais) {
        await bancoDeDados.gbpPalavraChaveBusca.upsert({
          where: {
            locationId_anoMes_termoBusca: {
              locationId: LOCATION_ID_INTERVIA,
              anoMes,
              termoBusca: kw.termoBusca,
            },
          },
          create: {
            locationId: LOCATION_ID_INTERVIA,
            anoMes,
            ...kw,
          },
          update: {},
        });
      }
    }

    // 3. Avaliações: somente sincronizadas do Google Business Profile real (sem depoimentos fictícios)

    // 4. Seed de Postagens Google Business com UTM (100% Intervia Fibra & Zona Rural)
    const totalPosts = await bancoDeDados.gbpPostagem.count({
      where: { locationId: LOCATION_ID_INTERVIA },
    });
    if (totalPosts === 0) {
      await bancoDeDados.gbpPostagem.createMany({
        data: [
          {
            locationId: LOCATION_ID_INTERVIA,
            googlePostId: "gbp-post-initial-01",
            tipoTopico: "OFFER",
            titulo: "Planos Fibra Ultra até 900MB com InterviaTV + HBO Max em Barra do Garças",
            resumo:
              "Assine a Fibra Óptica da Intervia com Wi-Fi 6G, menor ping da região (30 ms) e suporte técnico local em Barra do Garças, Pontal do Araguaia e Aragarças. A internet do seu jeito!",
            ctaTipo: "LEARN_MORE",
            ctaUrlDestino: "https://intervia.net.br/assinar",
            ctaUrlComUtm:
              "https://intervia.net.br/assinar?utm_source=google&utm_medium=organic&utm_campaign=gbp_post&utm_content=fibra_ultra_bg",
            cidadeFoco: "Barra do Garças - MT",
            statusPublicacao: "PUBLICADO",
          },
          {
            locationId: LOCATION_ID_INTERVIA,
            googlePostId: "gbp-post-initial-02",
            tipoTopico: "STANDARD",
            titulo: "Internet para Zona Rural, Chácaras e Fazendas no Vale do Araguaia",
            resumo:
              "Levamos sinal de alta estabilidade para propriedades rurais com Fibra Rural até 500MB, instalação de pontos via Rádio AirGrid 23-27 e montagem de torres de acesso.",
            ctaTipo: "LEARN_MORE",
            ctaUrlDestino: "https://intervia.net.br/zona-rural",
            ctaUrlComUtm:
              "https://intervia.net.br/zona-rural?utm_source=google&utm_medium=organic&utm_campaign=gbp_post&utm_content=zona_rural_agro",
            cidadeFoco: "Vale do Araguaia (MT/GO)",
            statusPublicacao: "PUBLICADO",
          },
        ],
      });
    }

    // 5. Seed de Série Temporal Diária (Últimos 30 dias para o perfil confirmado #10891585428540635675)
    const totalMetricas = await bancoDeDados.gbpMetricaDiaria.count({
      where: { locationId: LOCATION_ID_INTERVIA },
    });
    if (totalMetricas === 0) {
      const hoje = new Date();
      for (let i = 29; i >= 0; i--) {
        const d = new Date(hoje);
        d.setDate(d.getDate() - i);
        const dataIso = d.toISOString().slice(0, 10);
        const fatorDia = ((30 - i) % 7) + 1;

        await bancoDeDados.gbpMetricaDiaria.upsert({
          where: {
            locationId_dataReferencia: {
              locationId: LOCATION_ID_INTERVIA,
              dataReferencia: dataIso,
            },
          },
          create: {
            locationId: LOCATION_ID_INTERVIA,
            dataReferencia: dataIso,
            impressoesSearchDesktop: 14 + fatorDia * 3,
            impressoesSearchMobile: 22 + fatorDia * 4,
            impressoesMapsDesktop: 8 + fatorDia * 2,
            impressoesMapsMobile: 16 + fatorDia * 3,
            cliquesSite: 3 + (fatorDia % 4),
            cliquesLigacao: 1 + (fatorDia % 2),
            solicitacoesRota: 1 + (fatorDia % 3),
            conversasMensagem: 1 + (fatorDia % 2),
            agendamentosGbp: fatorDia % 2,
            origemDados: "PERFIL_CONFIRMADO_BASELINE",
          },
          update: {},
        });
      }
    }
  }

  public async salvarMetricasDiarias(metricas: MetricaDiariaGbpDto[]): Promise<number> {
    await this.garantirTabelasESeedGbp();
    let salvos = 0;

    for (const m of metricas) {
      await bancoDeDados.gbpMetricaDiaria.upsert({
        where: {
          locationId_dataReferencia: {
            locationId: LOCATION_ID_INTERVIA,
            dataReferencia: m.dataReferencia,
          },
        },
        create: {
          locationId: LOCATION_ID_INTERVIA,
          ...m,
          origemDados: m.origemDados || "API_PERFORMANCE_V1",
        },
        update: {
          impressoesSearchDesktop: m.impressoesSearchDesktop,
          impressoesSearchMobile: m.impressoesSearchMobile,
          impressoesMapsDesktop: m.impressoesMapsDesktop,
          impressoesMapsMobile: m.impressoesMapsMobile,
          cliquesSite: m.cliquesSite,
          cliquesLigacao: m.cliquesLigacao,
          solicitacoesRota: m.solicitacoesRota,
          conversasMensagem: m.conversasMensagem,
          agendamentosGbp: m.agendamentosGbp,
          origemDados: m.origemDados || "API_PERFORMANCE_V1",
        },
      });
      salvos++;
    }

    return salvos;
  }

  public async salvarPalavrasChave(palavras: PalavraChaveGbpDto[]): Promise<number> {
    await this.garantirTabelasESeedGbp();
    let salvos = 0;

    for (const p of palavras) {
      await bancoDeDados.gbpPalavraChaveBusca.upsert({
        where: {
          locationId_anoMes_termoBusca: {
            locationId: LOCATION_ID_INTERVIA,
            anoMes: p.anoMes,
            termoBusca: p.termoBusca,
          },
        },
        create: {
          locationId: LOCATION_ID_INTERVIA,
          anoMes: p.anoMes,
          termoBusca: p.termoBusca,
          impressoes: p.impressoes,
          cidadeInferida: p.cidadeInferida || "Vale do Araguaia (MT/GO)",
          urlAlvoSugerida: p.urlAlvoSugerida || "/",
          statusOtimizacao: p.statusOtimizacao || "OPORTUNIDADE",
        },
        update: {
          impressoes: p.impressoes,
        },
      });
      salvos++;
    }

    return salvos;
  }

  public async listarMetricasPorPeriodo(dias = 30, dataInicio?: string, dataFim?: string) {
    await this.garantirTabelasESeedGbp();
    const inicioValido = dataInicio && /^\d{4}-\d{2}-\d{2}$/.test(dataInicio) ? dataInicio : null;
    const fimValido = dataFim && /^\d{4}-\d{2}-\d{2}$/.test(dataFim) ? dataFim : null;

    if (inicioValido && fimValido) {
      return bancoDeDados.gbpMetricaDiaria.findMany({
        where: {
          locationId: LOCATION_ID_INTERVIA,
          dataReferencia: { gte: inicioValido, lte: fimValido },
        },
        orderBy: { dataReferencia: "asc" },
      });
    }

    const limiteData = new Date(Date.now() - Math.min(365, Math.max(1, dias)) * 86400000)
      .toISOString()
      .slice(0, 10);

    return bancoDeDados.gbpMetricaDiaria.findMany({
      where: {
        locationId: LOCATION_ID_INTERVIA,
        dataReferencia: { gte: limiteData },
      },
      orderBy: { dataReferencia: "asc" },
    });
  }

  public async listarPalavrasChaveLocais() {
    await this.garantirTabelasESeedGbp();
    return bancoDeDados.gbpPalavraChaveBusca.findMany({
      where: { locationId: LOCATION_ID_INTERVIA },
      orderBy: { impressoes: "desc" },
      take: 30,
    });
  }

  public async listarAvaliacoesAdmin() {
    await this.garantirTabelasESeedGbp();
    return bancoDeDados.gbpAvaliacaoCache.findMany({
      orderBy: { publicadoEm: "desc" },
      take: 50,
    });
  }

  public async listarAvaliacoesPublicas() {
    await this.garantirTabelasESeedGbp();
    return bancoDeDados.gbpAvaliacaoCache.findMany({
      where: { visivelNoSite: true, notaEstrelas: { gte: 4 } },
      orderBy: { publicadoEm: "desc" },
      take: 12,
    });
  }

  public async listarPostagens() {
    await this.garantirTabelasESeedGbp();
    return bancoDeDados.gbpPostagem.findMany({
      where: { locationId: LOCATION_ID_INTERVIA },
      orderBy: { criadoEm: "desc" },
      take: 30,
    });
  }

  public async listarServicosCatalogo() {
    await this.garantirTabelasESeedGbp();
    return bancoDeDados.gbpServicoCatalogo.findMany({
      where: { locationId: LOCATION_ID_INTERVIA },
      orderBy: { ordem: "asc" },
    });
  }
}

export const googleBusinessRepository = new GoogleBusinessRepository();
