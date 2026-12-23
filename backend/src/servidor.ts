process.env.TZ = "America/Sao_Paulo";

import { carregarVariaveisAmbiente, porta, ambiente } from "./configuracoes/ambiente";
carregarVariaveisAmbiente();

import { aplicacao } from "./aplicacao";
import { bancoDeDados, sanitizarDatabaseUrl, garantirMigracoesDDL } from "./infraestrutura/banco-de-dados/conexao";
import { obterDataHoraFormatadaBrasil } from "./utilitarios/data-hora";
import { metaInsightsSyncService } from "./servicos/meta-social/MetaInsightsSyncService";
import { googleBusinessSyncService } from "./servicos/google-business/GoogleBusinessSyncService";
import { META_FB_PAGE_ID_OFICIAL } from "./dominio/meta-social/MetaAuthService";
import { executarExpurgoAuditoria90Dias } from "./servicos/identidade/AuditRetentionService";
import { servicoAgendamento } from "./servicos/agenda/servico-agendamento";
import { processarLembretesAgendamentos } from "./servicos/agenda/servico-lembretes-agenda";
import { scmAnatelService } from "./servicos/institucional/ScmAnatelService";

function iniciarRotinaSincronizacaoAutomatica(): void {
  const SEIS_HORAS_MS = 6 * 60 * 60 * 1000;
  const executarCiclo = async () => {
    try {
      await metaInsightsSyncService.executarSincronizacaoCompleta(
        undefined,
        META_FB_PAGE_ID_OFICIAL,
        false,
        30
      );
      await googleBusinessSyncService.executarSincronizacaoCompleta(undefined, 30);
      console.log("[AUTO-SYNC] Meta Social & Google Business Profile sincronizados automaticamente.");
    } catch (erro: any) {
      console.warn("[AUTO-SYNC] Oscilação na sincronização periódica:", erro?.message || erro);
    }
  };

  // Executa 45s após boot (se necessário) e a cada 6 horas continuamente
  setTimeout(() => void executarCiclo(), 45_000).unref();
  setInterval(() => void executarCiclo(), SEIS_HORAS_MS).unref();

  // Auto-sync resiliente de agendamentos pendentes no Google Calendar & Meet (a cada 15 min)
  const QUINZE_MINUTOS_MS = 15 * 60 * 1000;
  const sincronizarAgendaGoogle = async () => {
    try {
      const r = await servicoAgendamento.sincronizarPendentesGoogleCalendar();
      if (r.sincronizados > 0) {
        console.log(`[AUTO-SYNC-AGENDA] ${r.sincronizados} agendamento(s) pendente(s) enviado(s) ao Google Agenda & Meet.`);
      }
      const lemb = await processarLembretesAgendamentos();
      if (lemb.enviados24h > 0 || lemb.enviados1h > 0) {
        console.log(`[AUTO-LEMBRETES] Enviados: ${lemb.enviados24h} (24h) e ${lemb.enviados1h} (1h).`);
      }
    } catch (erro: any) {
      console.warn("[AUTO-SYNC-AGENDA] Oscilação na sincronização de pendentes:", erro?.message || erro);
    }
  };
  setTimeout(() => void sincronizarAgendaGoogle(), 30_000).unref();
  setInterval(() => void sincronizarAgendaGoogle(), QUINZE_MINUTOS_MS).unref();
}

async function inicializar(): Promise<void> {
  // Inicia o servidor HTTP imediatamente para o Passenger/Hostinger responder
  aplicacao.listen(porta, () => {
    console.log(`[INFO] Servidor iniciado na porta ${porta}.`);
    console.log(`[INFO] Ambiente: ${ambiente}`);
    console.log(`[INFO] Banco de Dados configurado: ${sanitizarDatabaseUrl()}`);
    console.log(`[INFO] Horário Oficial de Brasília (UTC-3): ${obterDataHoraFormatadaBrasil()}`);
  });

  // Conecta ao banco de dados e sincroniza DDL em segundo plano
  try {
    await bancoDeDados.$connect();
    await garantirMigracoesDDL().catch((e) => console.warn("[AVISO] Falha ao sincronizar DDL:", e?.message));
    await scmAnatelService
      .garantirContratoRegistradoSeed()
      .catch((e) => console.warn("[AVISO] Falha ao sincronizar contrato SCM:", e?.message));
    console.log("[INFO] Banco de dados conectado e sincronizado com sucesso.");
    iniciarRotinaSincronizacaoAutomatica();
    // Política automática de retenção de logs de auditoria (90 dias)
    executarExpurgoAuditoria90Dias().catch(() => {});
    setInterval(() => {
      executarExpurgoAuditoria90Dias().catch(() => {});
    }, 24 * 60 * 60 * 1000);
  } catch (erro) {
    console.error("[AVISO] Falha ao conectar inicialmente ao banco de dados:", erro);
  }
}

// Graceful shutdown
process.on("SIGINT", async () => {
  console.log("[INFO] Encerrando servidor...");
  await bancoDeDados.$disconnect();
  process.exit(0);
});

process.on("SIGTERM", async () => {
  console.log("[INFO] Encerrando servidor...");
  await bancoDeDados.$disconnect();
  process.exit(0);
});

inicializar();