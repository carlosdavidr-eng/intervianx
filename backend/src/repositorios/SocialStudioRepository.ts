import { bancoDeDados } from "../infraestrutura/banco-de-dados/conexao";

/**
 * Repositório POO: SocialStudioRepository
 * Gerencia Auto-DDL idempotente e operações parametrizadas (Prisma ORM)
 * para agendamentos, biblioteca de mídia e trilha de logs de publicação.
 */
export class SocialStudioRepository {
  private tabelasVerificadas = false;

  public async garantirTabelasSocialStudio(): Promise<void> {
    if (this.tabelasVerificadas) return;

    try {
      await bancoDeDados.$executeRawUnsafe(`
        CREATE TABLE IF NOT EXISTS social_studio_agendamentos (
          id INT NOT NULL AUTO_INCREMENT,
          fb_page_id VARCHAR(80) NOT NULL,
          ig_business_account_id VARCHAR(80) NULL,
          titulo_interno VARCHAR(160) NOT NULL,
          canais_json VARCHAR(120) NOT NULL DEFAULT '["INSTAGRAM","FACEBOOK"]',
          formato VARCHAR(30) NOT NULL DEFAULT 'FEED_IMAGEM',
          legenda TEXT NOT NULL,
          hashtags TEXT NULL,
          primeiro_comentario TEXT NULL,
          link_destino VARCHAR(500) NULL,
          link_com_utm VARCHAR(600) NULL,
          midias_json LONGTEXT NOT NULL,
          capa_reel_url VARCHAR(500) NULL,
          cross_post_gbp BOOLEAN NOT NULL DEFAULT FALSE,
          status VARCHAR(30) NOT NULL DEFAULT 'RASCUNHO',
          agendado_para DATETIME(3) NULL,
          publicado_em DATETIME(3) NULL,
          ig_media_id_publicado VARCHAR(120) NULL,
          fb_post_id_publicado VARCHAR(120) NULL,
          gbp_post_id_publicado VARCHAR(120) NULL,
          tentativas INT NOT NULL DEFAULT 0,
          ultimo_erro TEXT NULL,
          criado_por_id INT NULL,
          aprovado_por_id INT NULL,
          criado_em DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
          atualizado_em DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
          PRIMARY KEY (id),
          KEY idx_studio_page_status_data (fb_page_id, status, agendado_para),
          KEY idx_studio_fila_cron (status, agendado_para)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
      `);

      await bancoDeDados.$executeRawUnsafe(`
        CREATE TABLE IF NOT EXISTS social_studio_biblioteca_midia (
          id INT NOT NULL AUTO_INCREMENT,
          fb_page_id VARCHAR(80) NOT NULL,
          nome_arquivo VARCHAR(200) NOT NULL,
          url_publica_https VARCHAR(500) NOT NULL,
          tipo_midia VARCHAR(20) NOT NULL DEFAULT 'IMAGE',
          largura_px INT NULL,
          altura_px INT NULL,
          tamanho_bytes INT NULL,
          tags VARCHAR(255) NULL,
          criado_por_id INT NULL,
          criado_em DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
          PRIMARY KEY (id),
          KEY idx_studio_midia_page (fb_page_id, criado_em)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
      `);

      await bancoDeDados.$executeRawUnsafe(`
        CREATE TABLE IF NOT EXISTS social_studio_logs_execucao (
          id INT NOT NULL AUTO_INCREMENT,
          agendamento_id INT NOT NULL,
          canal VARCHAR(30) NOT NULL,
          etapa VARCHAR(60) NOT NULL,
          sucesso BOOLEAN NOT NULL DEFAULT TRUE,
          codigo_http INT NULL,
          detalhe_json LONGTEXT NULL,
          criado_em DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
          PRIMARY KEY (id),
          KEY idx_studio_log_agendamento (agendamento_id, criado_em)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
      `);

      this.tabelasVerificadas = true;
    } catch (erro) {
      console.error("[SocialStudioRepository.garantirTabelasSocialStudio] Erro no auto-DDL:", erro);
    }
  }

  public async listarPorConta(fbPageId?: string) {
    await this.garantirTabelasSocialStudio();
    return bancoDeDados.socialStudioAgendamento.findMany({
      where: fbPageId ? { fbPageId } : undefined,
      orderBy: [{ agendadoPara: "desc" }, { criadoEm: "desc" }],
      take: 80,
    });
  }

  public async buscarPorId(id: number) {
    await this.garantirTabelasSocialStudio();
    return bancoDeDados.socialStudioAgendamento.findUnique({ where: { id } });
  }

  public async buscarPendentesParaPublicacao(agora = new Date()) {
    await this.garantirTabelasSocialStudio();
    return bancoDeDados.socialStudioAgendamento.findMany({
      where: {
        status: "AGENDADO",
        agendadoPara: { lte: agora },
        tentativas: { lt: 3 },
      },
      orderBy: { agendadoPara: "asc" },
      take: 15,
    });
  }

  /**
   * Trava atômica anti-duplicação: só muda para PUBLICANDO se ainda estiver em AGENDADO ou RASCUNHO/ERRO.
   */
  public async travarParaPublicacao(id: number): Promise<boolean> {
    await this.garantirTabelasSocialStudio();
    const res = await bancoDeDados.socialStudioAgendamento.updateMany({
      where: {
        id,
        status: { in: ["AGENDADO", "RASCUNHO", "EM_APROVACAO", "ERRO"] },
      },
      data: {
        status: "PUBLICANDO",
        tentativas: { increment: 1 },
      },
    });
    return res.count > 0;
  }

  public async registrarLogExecucao(dados: {
    agendamentoId: number;
    canal: string;
    etapa: string;
    sucesso: boolean;
    codigoHttp?: number | null;
    detalhe?: any;
  }) {
    await this.garantirTabelasSocialStudio();
    try {
      await bancoDeDados.socialStudioLogExecucao.create({
        data: {
          agendamentoId: dados.agendamentoId,
          canal: dados.canal,
          etapa: dados.etapa,
          sucesso: dados.sucesso,
          codigoHttp: dados.codigoHttp ?? null,
          detalheJson: dados.detalhe ? JSON.stringify(dados.detalhe).slice(0, 4000) : null,
        },
      });
    } catch {
      // Não interrompe fluxo principal
    }
  }
}

export const socialStudioRepository = new SocialStudioRepository();
