import crypto from "crypto";
import { bancoDeDados } from "../../infraestrutura/banco-de-dados/conexao";
import { servicoGoogleCalendar } from "./servico-google-calendar";
import { servicoEmail } from "../servico-email";
import { CatalogoServicosEmpresa } from "../../dominio/agenda/catalogo-servicos-empresa";
import { EntidadeAgendamento } from "../../dominio/agenda/entidade-agendamento";

let tabelasAgendaVerificadas = false;
let servicosOficiaisVerificados = false;

const SERVICOS_OFICIAIS_SEED = [
  {
    slug: "trafego-pago-por-conta-de-anuncio",
    nome: "Tráfego Pago (por Conta de Anúncio)",
    titulo: "Gestão de Tráfego Pago por Conta de Anúncio — R$ 600",
    descricaoCurta:
      "Gestão estratégica de Google Ads e Meta Ads por conta de anúncio por R$ 600,00 com foco em leads qualificados e ROI.",
    descricao:
      "<h2>Gestão de Tráfego Pago (R$ 600 por Conta de Anúncio)</h2><p>Criamos, otimizamos e escalamos suas campanhas no Google Ads, Meta Ads (Instagram e Facebook) e Google Meu Negócio para atrair clientes reais.</p><ul><li><strong>Investimento de Gestão:</strong> R$ 600,00 por conta de anúncio.</li><li><strong>Rastreamento Profissional:</strong> Pixel, API de Conversões e Google Analytics 4.</li><li><strong>Foco Regional e Nacional:</strong> Segmentação precisa para Barra do Garças, Mato Grosso e todo o Brasil.</li></ul>",
    icone: "rocket",
    duracaoMinutos: 30,
    precoReferencia: 600,
    permiteAgendamento: true,
    ativo: true,
    ordem: 1,
  },
  {
    slug: "desenvolvimento-de-aplicativos",
    nome: "Desenvolvimento de Aplicativos",
    titulo: "Aplicativos Mobile & Web Apps — R$ 1.500 a R$ 2.000",
    descricaoCurta:
      "Criação de aplicativos modernos para Android, iOS e Web com investimento entre R$ 1.500,00 e R$ 2.000,00.",
    descricao:
      "<h2>Desenvolvimento de Aplicativos (R$ 1.500 a R$ 2.000)</h2><p>Transformamos sua operação ou ideia em um aplicativo rápido, seguro e conectado ao seu negócio.</p><ul><li><strong>Faixa de Investimento:</strong> R$ 1.500,00 a R$ 2.000,00 (conforme escopo).</li><li><strong>Multiplataforma:</strong> Experiência fluida em Android, iOS e navegador.</li><li><strong>Integrações:</strong> APIs, WhatsApp, notificações e painel administrativo.</li></ul>",
    icone: "smartphone",
    duracaoMinutos: 30,
    precoReferencia: 1500,
    permiteAgendamento: true,
    ativo: true,
    ordem: 2,
  },
  {
    slug: "pagina-institucional",
    nome: "Página Institucional",
    titulo: "Página Institucional Profissional — R$ 1.500 a R$ 2.000",
    descricaoCurta:
      "Site institucional rápido, responsivo e otimizado para o Google (SEO) com investimento de R$ 1.500,00 a R$ 2.000,00.",
    descricao:
      "<h2>Página Institucional Profissional (R$ 1.500 a R$ 2.000)</h2><p>Desenvolvemos o site oficial da sua empresa com design moderno, SEO local e captação direta via WhatsApp.</p><ul><li><strong>Faixa de Investimento:</strong> R$ 1.500,00 a R$ 2.000,00.</li><li><strong>SEO Local &amp; Google:</strong> Estrutura otimizada para aparecer nas buscas da sua cidade e região.</li><li><strong>Painel Administrativo:</strong> Gerencie páginas, notícias, FAQs e contatos com facilidade.</li></ul>",
    icone: "globe",
    duracaoMinutos: 30,
    precoReferencia: 1500,
    permiteAgendamento: true,
    ativo: true,
    ordem: 3,
  },
  {
    slug: "comercio-eletronico-ecommerce",
    nome: "Comércio Eletrônico (E-commerce)",
    titulo: "Loja Virtual & Comércio Eletrônico — R$ 3.000 a R$ 5.000",
    descricaoCurta:
      "Loja virtual completa com catálogo, carrinho, Pix, cartão, frete e painel de pedidos de R$ 3.000,00 a R$ 5.000,00.",
    descricao:
      "<h2>Comércio Eletrônico Completo (R$ 3.000 a R$ 5.000)</h2><p>Plataforma robusta para vender produtos físicos ou digitais 24 horas por dia com checkout rápido e gestão completa.</p><ul><li><strong>Faixa de Investimento:</strong> R$ 3.000,00 a R$ 5.000,00 (conforme catálogo e integrações).</li><li><strong>Pagamentos &amp; Frete:</strong> Integração com Pix, cartões, Correios e transportadoras.</li><li><strong>Alta Conversão:</strong> Preparado para Google Shopping, Meta Ads e SEO.</li></ul>",
    icone: "shopping-cart",
    duracaoMinutos: 30,
    precoReferencia: 3000,
    permiteAgendamento: true,
    ativo: true,
    ordem: 4,
  },
];

async function garantirServicosOficiaisAgenda(): Promise<void> {
  if (servicosOficiaisVerificados) return;
  try {
    for (const srv of SERVICOS_OFICIAIS_SEED) {
      const meta = CatalogoServicosEmpresa.obterDefaultsSeed(srv.slug, srv.precoReferencia);
      await bancoDeDados.servico.upsert({
        where: { slug: srv.slug },
        create: {
          ...srv,
          tipoReuniao: meta.tipoReuniao,
          faixaInvestimentoTexto: meta.faixaInvestimentoTexto,
          categoriaBadge: meta.categoriaBadge,
          destaqueConversao: meta.destaqueConversao || null,
          entregaveisReuniaoJson: JSON.stringify(meta.entregaveisReuniao),
          perguntasBriefingJson: JSON.stringify(meta.perguntasBriefing),
        },
        update: {
          nome: srv.nome,
          titulo: srv.titulo,
          descricaoCurta: srv.descricaoCurta,
          descricao: srv.descricao,
          duracaoMinutos: srv.duracaoMinutos,
          precoReferencia: srv.precoReferencia,
          permiteAgendamento: true,
          ativo: true,
          ordem: srv.ordem,
        },
      });
    }

    // Sincroniza os 8 serviços oficiais da empresa (ServicoPrestado) para o catálogo de agendamento
    const prestados = await bancoDeDados.servicoPrestado.findMany({
      where: { ativo: true },
      orderBy: [{ destaque: "desc" }, { ordemExibicao: "asc" }],
    });

    for (const sp of prestados) {
      const duracaoPadrao = 30;

      const precoPadrao =
        sp.slug === "gestao-trafego-pago-performance"
          ? 600
          : sp.slug.includes("aplicativos")
          ? 1500
          : null;

      const meta = CatalogoServicosEmpresa.obterDefaultsSeed(sp.slug, precoPadrao);

      await bancoDeDados.servico.upsert({
        where: { slug: sp.slug },
        create: {
          slug: sp.slug,
          nome: sp.titulo.slice(0, 100),
          titulo: sp.subtitulo.slice(0, 200),
          descricaoCurta: (sp.resumoComercial || sp.subtitulo).slice(0, 500),
          descricao: sp.descricaoRicaHtml || `<p>${sp.subtitulo}</p>`,
          icone: sp.iconeBadge || "rocket",
          duracaoMinutos: duracaoPadrao,
          precoReferencia: precoPadrao,
          permiteAgendamento: true,
          tipoReuniao: meta.tipoReuniao,
          faixaInvestimentoTexto: meta.faixaInvestimentoTexto,
          categoriaBadge: meta.categoriaBadge,
          destaqueConversao: meta.destaqueConversao || null,
          entregaveisReuniaoJson: JSON.stringify(meta.entregaveisReuniao),
          perguntasBriefingJson: JSON.stringify(meta.perguntasBriefing),
          ativo: true,
          ordem: 10 + (sp.ordemExibicao || 0),
        },
        update: {
          ativo: true,
        },
      });
    }

    // Backfill apenas para registros no banco que ainda não possuem metadados persistidos
    const semMetadados = await bancoDeDados.servico.findMany({
      where: { entregaveisReuniaoJson: null },
      select: { id: true, slug: true, precoReferencia: true },
    });
    for (const item of semMetadados) {
      const meta = CatalogoServicosEmpresa.obterDefaultsSeed(
        item.slug,
        item.precoReferencia ? Number(item.precoReferencia) : null
      );
      await bancoDeDados.servico.update({
        where: { id: item.id },
        data: {
          tipoReuniao: meta.tipoReuniao,
          faixaInvestimentoTexto: meta.faixaInvestimentoTexto,
          categoriaBadge: meta.categoriaBadge,
          destaqueConversao: meta.destaqueConversao || null,
          entregaveisReuniaoJson: JSON.stringify(meta.entregaveisReuniao),
          perguntasBriefingJson: JSON.stringify(meta.perguntasBriefing),
        },
      });
    }

    // Padroniza 30 minutos para todas as reuniões de serviços no banco
    await bancoDeDados.servico.updateMany({
      where: { duracaoMinutos: { not: 30 } },
      data: { duracaoMinutos: 30 },
    });

    servicosOficiaisVerificados = true;
  } catch (erro) {
    console.warn("[AGENDA] Aviso ao popular serviços iniciais:", erro);
  }
}

export async function garantirTabelasAgenda(): Promise<void> {
  if (tabelasAgendaVerificadas) return;

  try {
    // 1. Garante colunas novas em servicos (MySQL 5.7/8 compatível)
    const colunasExistentes = (await bancoDeDados.$queryRawUnsafe<
      Array<{ COLUMN_NAME: string }>
    >(
      `SELECT COLUMN_NAME FROM INFORMATION_SCHEMA.COLUMNS
       WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'servicos'
       AND COLUMN_NAME IN (
         'duracao_minutos', 'preco_referencia', 'permite_agendamento',
         'tipo_reuniao', 'faixa_investimento_texto', 'categoria_badge',
         'destaque_conversao', 'entregaveis_reuniao_json', 'perguntas_briefing_json'
       )`
    )) as Array<{ COLUMN_NAME: string }>;

    const setCols = new Set(colunasExistentes.map((c) => c.COLUMN_NAME));
    if (!setCols.has("duracao_minutos")) {
      await bancoDeDados.$executeRawUnsafe(
        `ALTER TABLE servicos ADD COLUMN duracao_minutos INT NOT NULL DEFAULT 60`
      );
    }
    if (!setCols.has("preco_referencia")) {
      await bancoDeDados.$executeRawUnsafe(
        `ALTER TABLE servicos ADD COLUMN preco_referencia DECIMAL(10,2) NULL`
      );
    }
    if (!setCols.has("permite_agendamento")) {
      await bancoDeDados.$executeRawUnsafe(
        `ALTER TABLE servicos ADD COLUMN permite_agendamento TINYINT(1) NOT NULL DEFAULT 1`
      );
    }
    if (!setCols.has("tipo_reuniao")) {
      await bancoDeDados.$executeRawUnsafe(
        `ALTER TABLE servicos ADD COLUMN tipo_reuniao VARCHAR(120) NULL`
      );
    }
    if (!setCols.has("faixa_investimento_texto")) {
      await bancoDeDados.$executeRawUnsafe(
        `ALTER TABLE servicos ADD COLUMN faixa_investimento_texto VARCHAR(120) NULL`
      );
    }
    if (!setCols.has("categoria_badge")) {
      await bancoDeDados.$executeRawUnsafe(
        `ALTER TABLE servicos ADD COLUMN categoria_badge VARCHAR(80) NULL`
      );
    }
    if (!setCols.has("destaque_conversao")) {
      await bancoDeDados.$executeRawUnsafe(
        `ALTER TABLE servicos ADD COLUMN destaque_conversao VARCHAR(60) NULL`
      );
    }
    if (!setCols.has("entregaveis_reuniao_json")) {
      await bancoDeDados.$executeRawUnsafe(
        `ALTER TABLE servicos ADD COLUMN entregaveis_reuniao_json TEXT NULL`
      );
    }
    if (!setCols.has("perguntas_briefing_json")) {
      await bancoDeDados.$executeRawUnsafe(
        `ALTER TABLE servicos ADD COLUMN perguntas_briefing_json TEXT NULL`
      );
    }
    if (!setCols.has("permite_agendamento")) {
      await bancoDeDados.$executeRawUnsafe(
        `ALTER TABLE servicos ADD COLUMN permite_agendamento TINYINT(1) NOT NULL DEFAULT 1`
      );
    }

    // 2. Cria tabelas de agenda caso ainda não existam
    await bancoDeDados.$executeRawUnsafe(`
      CREATE TABLE IF NOT EXISTS agenda_configuracoes (
        id INT AUTO_INCREMENT PRIMARY KEY,
        dias_ativos_json VARCHAR(64) NOT NULL DEFAULT '[1,2,3,4,5,6]',
        hora_abertura VARCHAR(5) NOT NULL DEFAULT '08:00',
        hora_fechamento VARCHAR(5) NOT NULL DEFAULT '18:00',
        intervalo_almoco_inicio VARCHAR(5) NULL DEFAULT '12:00',
        intervalo_almoco_fim VARCHAR(5) NULL DEFAULT '13:30',
        intervalo_slot_minutos INT NOT NULL DEFAULT 30,
        buffer_minutos INT NOT NULL DEFAULT 15,
        antecedencia_minima_minutos INT NOT NULL DEFAULT 60,
        dias_maximos_futuro INT NOT NULL DEFAULT 30,
        bloquear_feriados_nacionais TINYINT(1) NOT NULL DEFAULT 1,
        status_inicial_padrao VARCHAR(25) NOT NULL DEFAULT 'CONFIRMADO',
        fuso_horario VARCHAR(60) NOT NULL DEFAULT 'America/Sao_Paulo',
        google_calendar_id VARCHAR(255) NOT NULL DEFAULT 'primary',
        atualizado_em DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    `);

    await bancoDeDados.$executeRawUnsafe(`
      CREATE TABLE IF NOT EXISTS agenda_bloqueios (
        id INT AUTO_INCREMENT PRIMARY KEY,
        data VARCHAR(10) NOT NULL,
        dia_inteiro TINYINT(1) NOT NULL DEFAULT 1,
        hora_inicio VARCHAR(5) NULL,
        hora_fim VARCHAR(5) NULL,
        motivo VARCHAR(200) NOT NULL,
        ativo TINYINT(1) NOT NULL DEFAULT 1,
        criado_em DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
        INDEX idx_agenda_bloqueios_data_ativo (data, ativo)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    `);

    await bancoDeDados.$executeRawUnsafe(`
      CREATE TABLE IF NOT EXISTS agendamentos (
        id INT AUTO_INCREMENT PRIMARY KEY,
        codigo_protocolo VARCHAR(32) NOT NULL UNIQUE,
        token_seguro VARCHAR(64) NOT NULL UNIQUE,
        servico_id INT NOT NULL,
        servico_nome_snapshot VARCHAR(150) NOT NULL,
        duracao_minutos INT NOT NULL DEFAULT 60,
        valor_referencia DECIMAL(10,2) NULL,
        cliente_id INT NULL,
        cliente_nome VARCHAR(150) NOT NULL,
        cliente_email VARCHAR(180) NOT NULL,
        cliente_telefone VARCHAR(30) NOT NULL,
        cliente_empresa VARCHAR(150) NULL,
        observacoes TEXT NULL,
        data_agendamento VARCHAR(10) NOT NULL,
        hora_inicio VARCHAR(5) NOT NULL,
        hora_fim VARCHAR(5) NOT NULL,
        inicio_utc DATETIME NOT NULL,
        fim_utc DATETIME NOT NULL,
        status VARCHAR(25) NOT NULL DEFAULT 'CONFIRMADO',
        google_event_id VARCHAR(255) NULL,
        google_calendar_id VARCHAR(255) NULL,
        meet_link VARCHAR(500) NULL,
        google_sync_status VARCHAR(30) NOT NULL DEFAULT 'NAO_SINCRONIZADO',
        google_sync_erro TEXT NULL,
        consentimento_lgpd TINYINT(1) NOT NULL DEFAULT 1,
        ip_origem VARCHAR(64) NULL,
        origem VARCHAR(30) NOT NULL DEFAULT 'SITE_PUBLICO',
        criado_em DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
        atualizado_em DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        INDEX idx_agendamentos_data_status (data_agendamento, status),
        INDEX idx_agendamentos_utc (inicio_utc, fim_utc),
        INDEX idx_agendamentos_google_event (google_event_id),
        INDEX idx_agendamentos_cliente_email (cliente_email),
        CONSTRAINT fk_agendamentos_servico FOREIGN KEY (servico_id) REFERENCES servicos(id) ON DELETE RESTRICT
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    `);

    tabelasAgendaVerificadas = true;
  } catch (erro) {
    console.warn("[AGENDA] Aviso ao verificar tabelas:", erro);
  }
}

function obterOffsetFuso(fusoHorario: string): string {
  if (fusoHorario === "America/Cuiaba" || fusoHorario === "America/Manaus") {
    return "-04:00";
  }
  // America/Sao_Paulo (Horário de Brasília) = UTC-3
  return "-03:00";
}

function horaParaMinutos(hhmm: string): number {
  const [h, m] = hhmm.split(":").map(Number);
  return h * 60 + m;
}

function minutosParaHora(min: number): string {
  const h = Math.floor(min / 60);
  const m = min % 60;
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
}

function montarIsoComFuso(
  data: string,
  hora: string,
  fusoHorario: string
): string {
  const offset = obterOffsetFuso(fusoHorario);
  return `${data}T${hora}:00${offset}`;
}

function obterDataHojeNoFuso(fusoHorario: string): {
  dataHoje: string;
  agoraMs: number;
} {
  const agora = new Date();
  const partes = new Intl.DateTimeFormat("en-CA", {
    timeZone: fusoHorario || "America/Sao_Paulo",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(agora);

  const year = partes.find((p) => p.type === "year")?.value || "2026";
  const month = partes.find((p) => p.type === "month")?.value || "01";
  const day = partes.find((p) => p.type === "day")?.value || "01";

  return {
    dataHoje: `${year}-${month}-${day}`,
    agoraMs: agora.getTime(),
  };
}

/**
 * Calcula Feriados Nacionais Brasileiros (Fixos e Móveis — Páscoa, Sexta Santa, Carnaval, Corpus Christi)
 * Portado e aprimorado a partir da regra de negócio do projeto de referência.
 */
export function isFeriadoNacionalBrasil(dataStr: string): boolean {
  const [ano, mesNum, diaNum] = dataStr.split("-").map(Number);
  if (!ano || !mesNum || !diaNum) return false;

  const ddmm = `${String(diaNum).padStart(2, "0")}/${String(mesNum).padStart(
    2,
    "0"
  )}`;
  const fixos = [
    "01/01",
    "21/04",
    "01/05",
    "07/09",
    "12/10",
    "02/11",
    "15/11",
    "20/11",
    "25/12",
  ];
  if (fixos.includes(ddmm)) return true;

  // Algoritmo de Meeus/Jones/Butcher para Páscoa
  const a = ano % 19;
  const b = Math.floor(ano / 100);
  const c = ano % 100;
  const d = Math.floor(b / 4);
  const e = b % 4;
  const f = Math.floor((b + 8) / 25);
  const g = Math.floor((b - f + 1) / 3);
  const h = (19 * a + b - d - g + 15) % 30;
  const i = Math.floor(c / 4);
  const k = c % 4;
  const l = (32 + 2 * e + 2 * i - h - k) % 7;
  const m = Math.floor((a + 11 * h + 22 * l) / 451);
  const mesPascoa = Math.floor((h + l - 7 * m + 114) / 31);
  const diaPascoa = ((h + l - 7 * m + 114) % 31) + 1;

  const pascoa = new Date(Date.UTC(ano, mesPascoa - 1, diaPascoa));
  const formatarUtc = (dt: Date) =>
    `${String(dt.getUTCDate()).padStart(2, "0")}/${String(
      dt.getUTCMonth() + 1
    ).padStart(2, "0")}`;

  const adicionarDias = (dias: number) => {
    const copia = new Date(pascoa.getTime());
    copia.setUTCDate(copia.getUTCDate() + dias);
    return formatarUtc(copia);
  };

  const moveis = [
    formatarUtc(pascoa), // Páscoa
    adicionarDias(-2), // Sexta-feira Santa
    adicionarDias(-47), // Carnaval
    adicionarDias(60), // Corpus Christi
  ];

  return moveis.includes(ddmm);
}

function obterDiaSemanaIso(dataStr: string): number {
  const [ano, mes, dia] = dataStr.split("-").map(Number);
  const dt = new Date(Date.UTC(ano, mes - 1, dia));
  const jsDay = dt.getUTCDay(); // 0=Dom .. 6=Sab
  return jsDay === 0 ? 7 : jsDay; // 1=Seg .. 7=Dom
}

export interface SlotDisponibilidade {
  hora: string;
  horaFim: string;
  disponivel: boolean;
  motivoIndisponivel?: string;
}

export const servicoAgendamento = {
  async obterConfiguracao() {
    await garantirTabelasAgenda();
    let config = await bancoDeDados.agendaConfiguracao.findFirst({
      orderBy: { id: "asc" },
    });

    if (!config) {
      config = await bancoDeDados.agendaConfiguracao.create({
        data: {
          diasAtivosJson: "[1,2,3,4,5,6]",
          horaAbertura: "08:00",
          horaFechamento: "18:00",
          intervaloAlmocoInicio: "12:00",
          intervaloAlmocoFim: "13:30",
          intervaloSlotMinutos: 30,
          bufferMinutos: 15,
          antecedenciaMinimaMinutos: 60,
          diasMaximosFuturo: 30,
          bloquearFeriadosNacionais: true,
          statusInicialPadrao: "CONFIRMADO",
          fusoHorario: "America/Sao_Paulo",
          googleCalendarId: "primary",
        },
      });
    }

    let diasAtivos: number[] = [1, 2, 3, 4, 5, 6];
    try {
      const parsed = JSON.parse(config.diasAtivosJson);
      if (Array.isArray(parsed)) diasAtivos = parsed.map(Number);
    } catch {
      // Mantém padrão
    }

    return {
      ...config,
      diasAtivos,
    };
  },

  async salvarConfiguracao(dados: {
    diasAtivos: number[];
    horaAbertura: string;
    horaFechamento: string;
    intervaloAlmocoInicio?: string | null;
    intervaloAlmocoFim?: string | null;
    intervaloSlotMinutos: number;
    bufferMinutos: number;
    antecedenciaMinimaMinutos: number;
    diasMaximosFuturo: number;
    bloquearFeriadosNacionais: boolean;
    statusInicialPadrao: "PENDENTE" | "CONFIRMADO";
    fusoHorario: string;
    googleCalendarId: string;
  }) {
    const atual = await this.obterConfiguracao();
    const atualizado = await bancoDeDados.agendaConfiguracao.update({
      where: { id: atual.id },
      data: {
        diasAtivosJson: JSON.stringify(dados.diasAtivos),
        horaAbertura: dados.horaAbertura,
        horaFechamento: dados.horaFechamento,
        intervaloAlmocoInicio: dados.intervaloAlmocoInicio || null,
        intervaloAlmocoFim: dados.intervaloAlmocoFim || null,
        intervaloSlotMinutos: dados.intervaloSlotMinutos,
        bufferMinutos: dados.bufferMinutos,
        antecedenciaMinimaMinutos: dados.antecedenciaMinimaMinutos,
        diasMaximosFuturo: dados.diasMaximosFuturo,
        bloquearFeriadosNacionais: dados.bloquearFeriadosNacionais,
        statusInicialPadrao: dados.statusInicialPadrao,
        fusoHorario: dados.fusoHorario,
        googleCalendarId: dados.googleCalendarId,
      },
    });

    return {
      ...atualizado,
      diasAtivos: dados.diasAtivos,
    };
  },

  async listarServicosAgendaveis() {
    await garantirTabelasAgenda();
    await garantirServicosOficiaisAgenda();
    const servicos = await bancoDeDados.servico.findMany({
      where: { ativo: true, permiteAgendamento: true },
      orderBy: [{ ordem: "asc" }, { nome: "asc" }],
      select: {
        id: true,
        nome: true,
        slug: true,
        titulo: true,
        descricaoCurta: true,
        icone: true,
        duracaoMinutos: true,
        precoReferencia: true,
        tipoReuniao: true,
        faixaInvestimentoTexto: true,
        categoriaBadge: true,
        destaqueConversao: true,
        entregaveisReuniaoJson: true,
        perguntasBriefingJson: true,
      },
    });

    return servicos.map((srv) => CatalogoServicosEmpresa.projetarDoBanco(srv));
  },

  async listarServicosAdmin() {
    await garantirTabelasAgenda();
    await garantirServicosOficiaisAgenda();
    return bancoDeDados.servico.findMany({
      orderBy: [{ ordem: "asc" }, { nome: "asc" }],
    });
  },

  async criarServicoAdmin(dados: {
    nome: string;
    slug?: string;
    titulo?: string;
    descricaoCurta?: string | null;
    descricao?: string;
    duracaoMinutos: number;
    precoReferencia?: number | null;
    permiteAgendamento: boolean;
    tipoReuniao?: string | null;
    faixaInvestimentoTexto?: string | null;
    categoriaBadge?: string | null;
    destaqueConversao?: string | null;
    entregaveisReuniao?: string[] | null;
    perguntasBriefing?: unknown[] | null;
    ativo: boolean;
    ordem: number;
  }) {
    await garantirTabelasAgenda();
    const baseSlug = (dados.slug || dados.nome)
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 90);

    const existeSlug = await bancoDeDados.servico.findUnique({
      where: { slug: baseSlug },
    });
    const slugFinal = existeSlug
      ? `${baseSlug}-${Date.now().toString(36).slice(-4)}`
      : baseSlug;

    return bancoDeDados.servico.create({
      data: {
        nome: dados.nome,
        slug: slugFinal,
        titulo: dados.titulo || dados.nome,
        descricaoCurta: dados.descricaoCurta || null,
        descricao: dados.descricao || `<p>${dados.descricaoCurta || dados.nome}</p>`,
        duracaoMinutos: dados.duracaoMinutos,
        precoReferencia:
          dados.precoReferencia !== undefined && dados.precoReferencia !== null
            ? dados.precoReferencia
            : null,
        permiteAgendamento: dados.permiteAgendamento,
        tipoReuniao: dados.tipoReuniao || "Consultoria Estratégica Online",
        faixaInvestimentoTexto: dados.faixaInvestimentoTexto || null,
        categoriaBadge: dados.categoriaBadge || null,
        destaqueConversao: dados.destaqueConversao || null,
        entregaveisReuniaoJson: dados.entregaveisReuniao
          ? JSON.stringify(dados.entregaveisReuniao)
          : null,
        perguntasBriefingJson: dados.perguntasBriefing
          ? JSON.stringify(dados.perguntasBriefing)
          : null,
        ativo: dados.ativo,
        ordem: dados.ordem,
      },
    });
  },

  async atualizarServicoAdmin(
    id: number,
    dados: {
      nome: string;
      slug?: string;
      titulo?: string;
      descricaoCurta?: string | null;
      descricao?: string;
      duracaoMinutos: number;
      precoReferencia?: number | null;
      permiteAgendamento: boolean;
      tipoReuniao?: string | null;
      faixaInvestimentoTexto?: string | null;
      categoriaBadge?: string | null;
      destaqueConversao?: string | null;
      entregaveisReuniao?: string[] | null;
      perguntasBriefing?: unknown[] | null;
      ativo: boolean;
      ordem: number;
    }
  ) {
    await garantirTabelasAgenda();
    const atual = await bancoDeDados.servico.findUnique({ where: { id } });
    if (!atual) throw new Error("Serviço não encontrado.");

    return bancoDeDados.servico.update({
      where: { id },
      data: {
        nome: dados.nome,
        titulo: dados.titulo || dados.nome,
        descricaoCurta: dados.descricaoCurta || null,
        ...(dados.descricao ? { descricao: dados.descricao } : {}),
        duracaoMinutos: dados.duracaoMinutos,
        precoReferencia:
          dados.precoReferencia !== undefined && dados.precoReferencia !== null
            ? dados.precoReferencia
            : null,
        permiteAgendamento: dados.permiteAgendamento,
        ...(dados.tipoReuniao !== undefined ? { tipoReuniao: dados.tipoReuniao } : {}),
        ...(dados.faixaInvestimentoTexto !== undefined
          ? { faixaInvestimentoTexto: dados.faixaInvestimentoTexto }
          : {}),
        ...(dados.categoriaBadge !== undefined ? { categoriaBadge: dados.categoriaBadge } : {}),
        ...(dados.destaqueConversao !== undefined
          ? { destaqueConversao: dados.destaqueConversao }
          : {}),
        ...(dados.entregaveisReuniao !== undefined
          ? {
              entregaveisReuniaoJson: dados.entregaveisReuniao
                ? JSON.stringify(dados.entregaveisReuniao)
                : null,
            }
          : {}),
        ...(dados.perguntasBriefing !== undefined
          ? {
              perguntasBriefingJson: dados.perguntasBriefing
                ? JSON.stringify(dados.perguntasBriefing)
                : null,
            }
          : {}),
        ativo: dados.ativo,
        ordem: dados.ordem,
      },
    });
  },

  async excluirServicoAdmin(id: number): Promise<{ excluido: boolean; desativado?: boolean }> {
    await garantirTabelasAgenda();
    const vinculados = await bancoDeDados.agendamento.count({
      where: { servicoId: id },
    });
    if (vinculados > 0) {
      await bancoDeDados.servico.update({
        where: { id },
        data: { ativo: false, permiteAgendamento: false },
      });
      return { excluido: false, desativado: true };
    }
    await bancoDeDados.servico.delete({ where: { id } });
    return { excluido: true };
  },

  async listarBloqueios() {
    await garantirTabelasAgenda();
    return bancoDeDados.agendaBloqueio.findMany({
      where: { ativo: true },
      orderBy: [{ data: "asc" }, { horaInicio: "asc" }],
    });
  },

  async criarBloqueio(dados: {
    data: string;
    diaInteiro: boolean;
    horaInicio?: string | null;
    horaFim?: string | null;
    motivo: string;
  }) {
    await garantirTabelasAgenda();
    return bancoDeDados.agendaBloqueio.create({
      data: {
        data: dados.data,
        diaInteiro: dados.diaInteiro,
        horaInicio: dados.diaInteiro ? null : dados.horaInicio || null,
        horaFim: dados.diaInteiro ? null : dados.horaFim || null,
        motivo: dados.motivo,
        ativo: true,
      },
    });
  },

  async removerBloqueio(id: number) {
    await garantirTabelasAgenda();
    await bancoDeDados.agendaBloqueio.delete({ where: { id } });
  },

  async consultarDisponibilidade(
    dataStr: string,
    servicoId?: number
  ): Promise<{
    disponivel: boolean;
    mensagem?: string;
    fusoHorario: string;
    duracaoMinutos: number;
    googleSincronizado: boolean;
    slots: SlotDisponibilidade[];
  }> {
    const config = await this.obterConfiguracao();
    const { dataHoje, agoraMs } = obterDataHojeNoFuso(config.fusoHorario);

    let duracaoMinutos = 60;
    if (servicoId) {
      const servico = await bancoDeDados.servico.findUnique({
        where: { id: servicoId },
        select: { duracaoMinutos: true, ativo: true, permiteAgendamento: true },
      });
      if (!servico || !servico.ativo || !servico.permiteAgendamento) {
        return {
          disponivel: false,
          mensagem: "Serviço selecionado não está disponível para agendamento.",
          fusoHorario: config.fusoHorario,
          duracaoMinutos,
          googleSincronizado: false,
          slots: [],
        };
      }
      duracaoMinutos = servico.duracaoMinutos || 60;
    }

    if (dataStr < dataHoje) {
      return {
        disponivel: false,
        mensagem: "Não é possível consultar datas passadas.",
        fusoHorario: config.fusoHorario,
        duracaoMinutos,
        googleSincronizado: false,
        slots: [],
      };
    }

    // Limite futuro (em dias)
    const [anoH, mesH, diaH] = dataHoje.split("-").map(Number);
    const [anoD, mesD, diaD] = dataStr.split("-").map(Number);
    const diffDias = Math.round(
      (Date.UTC(anoD, mesD - 1, diaD) - Date.UTC(anoH, mesH - 1, diaH)) /
        (1000 * 60 * 60 * 24)
    );
    if (diffDias > config.diasMaximosFuturo) {
      return {
        disponivel: false,
        mensagem: `A agenda aceita reservas com até ${config.diasMaximosFuturo} dias de antecedência.`,
        fusoHorario: config.fusoHorario,
        duracaoMinutos,
        googleSincronizado: false,
        slots: [],
      };
    }

    const diaSemana = obterDiaSemanaIso(dataStr);
    if (!config.diasAtivos.includes(diaSemana)) {
      return {
        disponivel: false,
        mensagem: "Não há atendimento configurado para este dia da semana.",
        fusoHorario: config.fusoHorario,
        duracaoMinutos,
        googleSincronizado: false,
        slots: [],
      };
    }

    if (config.bloquearFeriadosNacionais && isFeriadoNacionalBrasil(dataStr)) {
      return {
        disponivel: false,
        mensagem: "Data bloqueada automaticamente por Feriado Nacional.",
        fusoHorario: config.fusoHorario,
        duracaoMinutos,
        googleSincronizado: false,
        slots: [],
      };
    }

    const bloqueiosDia = await bancoDeDados.agendaBloqueio.findMany({
      where: { data: dataStr, ativo: true },
    });

    const bloqueioDiaInteiro = bloqueiosDia.find((b) => b.diaInteiro);
    if (bloqueioDiaInteiro) {
      return {
        disponivel: false,
        mensagem: `Agenda bloqueada: ${bloqueioDiaInteiro.motivo}`,
        fusoHorario: config.fusoHorario,
        duracaoMinutos,
        googleSincronizado: false,
        slots: [],
      };
    }

    // Busca agendamentos locais ativos na data
    const agendamentosDia = await bancoDeDados.agendamento.findMany({
      where: {
        dataAgendamento: dataStr,
        status: { not: "CANCELADO" },
      },
      select: { inicioUtc: true, fimUtc: true },
    });

    // Busca eventos ocupados na Google Agenda (freeBusy)
    const inicioDiaIso = montarIsoComFuso(
      dataStr,
      config.horaAbertura,
      config.fusoHorario
    );
    const fimDiaIso = montarIsoComFuso(
      dataStr,
      config.horaFechamento,
      config.fusoHorario
    );
    const { ocupado: busyGoogle, sincronizado: googleSincronizado } =
      await servicoGoogleCalendar.consultarFreeBusy(
        config.googleCalendarId,
        inicioDiaIso,
        fimDiaIso,
        config.fusoHorario
      );

    const minAbertura = horaParaMinutos(config.horaAbertura);
    const minFechamento = horaParaMinutos(config.horaFechamento);
    const minAlmocoIni = config.intervaloAlmocoInicio
      ? horaParaMinutos(config.intervaloAlmocoInicio)
      : null;
    const minAlmocoFim = config.intervaloAlmocoFim
      ? horaParaMinutos(config.intervaloAlmocoFim)
      : null;

    // Margem flexível de preparação (ex.: 60min com 5min de tolerância -> 55min, igual ao Studio Vida)
    const antecedenciaEfetivaMs =
      Math.max(0, config.antecedenciaMinimaMinutos - 5) * 60 * 1000;
    const bufferMs = config.bufferMinutos * 60 * 1000;

    const slots: SlotDisponibilidade[] = [];

    for (
      let inicioMin = minAbertura;
      inicioMin + duracaoMinutos <= minFechamento;
      inicioMin += config.intervaloSlotMinutos
    ) {
      const fimMin = inicioMin + duracaoMinutos;
      const hora = minutosParaHora(inicioMin);
      const horaFim = minutosParaHora(fimMin);

      // Pula intervalo de almoço
      if (
        minAlmocoIni !== null &&
        minAlmocoFim !== null &&
        inicioMin < minAlmocoFim &&
        fimMin > minAlmocoIni
      ) {
        continue;
      }

      const slotInicioMs = new Date(
        montarIsoComFuso(dataStr, hora, config.fusoHorario)
      ).getTime();
      const slotFimMs = new Date(
        montarIsoComFuso(dataStr, horaFim, config.fusoHorario)
      ).getTime();

      let livre = true;
      let motivo: string | undefined;

      // 1. Trava de antecedência mínima para hoje
      if (dataStr === dataHoje && slotInicioMs < agoraMs + antecedenciaEfetivaMs) {
        livre = false;
        motivo = "Antecedência mínima";
      }

      // 2. Bloqueios parciais do dia
      if (livre) {
        for (const blq of bloqueiosDia) {
          if (!blq.diaInteiro && blq.horaInicio && blq.horaFim) {
            const bIni = horaParaMinutos(blq.horaInicio);
            const bFim = horaParaMinutos(blq.horaFim);
            if (inicioMin < bFim && fimMin > bIni) {
              livre = false;
              motivo = blq.motivo;
              break;
            }
          }
        }
      }

      // 3. Conflito com agendamentos locais (+ buffer time)
      if (livre) {
        for (const ag of agendamentosDia) {
          const agIni = ag.inicioUtc.getTime() - bufferMs;
          const agFim = ag.fimUtc.getTime() + bufferMs;
          if (slotInicioMs < agFim && slotFimMs > agIni) {
            livre = false;
            motivo = "Horário reservado";
            break;
          }
        }
      }

      // 4. Conflito em tempo real com Google Calendar FreeBusy
      if (livre && busyGoogle.length > 0) {
        for (const ev of busyGoogle) {
          const gIni = new Date(ev.start).getTime() - bufferMs;
          const gFim = new Date(ev.end).getTime() + bufferMs;
          if (slotInicioMs < gFim && slotFimMs > gIni) {
            livre = false;
            motivo = "Ocupado no Google Agenda";
            break;
          }
        }
      }

      slots.push({
        hora,
        horaFim,
        disponivel: livre,
        ...(motivo ? { motivoIndisponivel: motivo } : {}),
      });
    }

    return {
      disponivel: slots.some((s) => s.disponivel),
      fusoHorario: config.fusoHorario,
      duracaoMinutos,
      googleSincronizado,
      slots,
    };
  },

  async criarAgendamento(params: {
    servicoId: number;
    dataAgendamento: string;
    horaInicio: string;
    clienteNome: string;
    clienteEmail: string;
    clienteTelefone: string;
    clienteEmpresa?: string | null;
    observacoes?: string | null;
    consentimentoLgpd: boolean;
    ipOrigem?: string | null;
    origem?: "SITE_PUBLICO" | "PAINEL_ADMIN";
    status?: "PENDENTE" | "CONFIRMADO" | "CONCLUIDO" | "CANCELADO" | "REMARCADO";
    gerarGoogleMeet?: boolean;
  }) {
    const config = await this.obterConfiguracao();
    const servico = await bancoDeDados.servico.findUnique({
      where: { id: params.servicoId },
    });

    if (!servico || !servico.ativo) {
      throw new Error("Serviço selecionado é inválido ou está inativo.");
    }

    // Revalida disponibilidade em tempo real antes de confirmar (previne race condition)
    const disp = await this.consultarDisponibilidade(
      params.dataAgendamento,
      servico.id
    );
    const slotEscolhido = disp.slots.find((s) => s.hora === params.horaInicio);

    if (!slotEscolhido || !slotEscolhido.disponivel) {
      throw new Error(
        slotEscolhido?.motivoIndisponivel
          ? `Horário indisponível (${slotEscolhido.motivoIndisponivel}). Escolha outro horário.`
          : disp.mensagem || "Este horário não está mais disponível."
      );
    }

    const duracao = servico.duracaoMinutos || 60;
    const horaFim = minutosParaHora(
      horaParaMinutos(params.horaInicio) + duracao
    );
    const inicioIso = montarIsoComFuso(
      params.dataAgendamento,
      params.horaInicio,
      config.fusoHorario
    );
    const fimIso = montarIsoComFuso(
      params.dataAgendamento,
      horaFim,
      config.fusoHorario
    );
    const inicioUtc = new Date(inicioIso);
    const fimUtc = new Date(fimIso);

    // Vínculo automático opcional com cadastro de Clientes
    const clienteExistente = await bancoDeDados.cliente.findFirst({
      where: { email: params.clienteEmail },
      select: { id: true },
    });

    const codigoProtocolo = `AGD-${new Date()
      .toISOString()
      .slice(2, 10)
      .replace(/-/g, "")}-${crypto.randomBytes(2).toString("hex").toUpperCase()}`;
    const tokenSeguro = crypto.randomBytes(24).toString("hex");
    const statusFinal =
      params.status ||
      (config.statusInicialPadrao === "PENDENTE" ? "PENDENTE" : "CONFIRMADO");

    // Cria registro no banco dentro de transação garantindo ausência de colisão
    const agendamento = await bancoDeDados.$transaction(async (tx) => {
      const bufferMs = config.bufferMinutos * 60 * 1000;
      const conflito = await tx.agendamento.findFirst({
        where: {
          dataAgendamento: params.dataAgendamento,
          status: { not: "CANCELADO" },
          inicioUtc: { lt: new Date(fimUtc.getTime() + bufferMs) },
          fimUtc: { gt: new Date(inicioUtc.getTime() - bufferMs) },
        },
      });

      if (conflito) {
        throw new Error(
          "Este horário acabou de ser reservado por outro cliente. Escolha outro horário."
        );
      }

      return tx.agendamento.create({
        data: {
          codigoProtocolo,
          tokenSeguro,
          servicoId: servico.id,
          servicoNomeSnapshot: servico.nome,
          duracaoMinutos: duracao,
          valorReferencia: servico.precoReferencia,
          clienteId: clienteExistente?.id || null,
          clienteNome: params.clienteNome,
          clienteEmail: params.clienteEmail,
          clienteTelefone: params.clienteTelefone,
          clienteEmpresa: params.clienteEmpresa || null,
          observacoes: params.observacoes || null,
          dataAgendamento: params.dataAgendamento,
          horaInicio: params.horaInicio,
          horaFim,
          inicioUtc,
          fimUtc,
          status: statusFinal,
          consentimentoLgpd: params.consentimentoLgpd,
          ipOrigem: params.ipOrigem || null,
          origem: params.origem || "SITE_PUBLICO",
        },
      });
    });

    // Cria evento no Google Calendar com Google Meet automático
    let agendamentoAtualizado = agendamento;
    if (params.gerarGoogleMeet !== false) {
      const resMeet = await servicoGoogleCalendar.criarEventoComMeet({
        calendarId: config.googleCalendarId,
        titulo: `${servico.nome} — ${params.clienteNome} (Intervia)`,
        descricao: [
          `Protocolo: ${codigoProtocolo}`,
          `Serviço: ${servico.nome} (${duracao} min)`,
          `Cliente: ${params.clienteNome}`,
          `E-mail: ${params.clienteEmail}`,
          `WhatsApp: ${params.clienteTelefone}`,
          params.clienteEmpresa ? `Empresa: ${params.clienteEmpresa}` : null,
          params.observacoes ? `Observações: ${params.observacoes}` : null,
        ]
          .filter(Boolean)
          .join("\n"),
        inicioIso,
        fimIso,
        fusoHorario: config.fusoHorario,
        clienteNome: params.clienteNome,
        clienteEmail: params.clienteEmail,
        requestId: codigoProtocolo,
      });

      agendamentoAtualizado = await bancoDeDados.agendamento.update({
        where: { id: agendamento.id },
        data: {
          googleEventId: resMeet.eventId,
          googleCalendarId: config.googleCalendarId,
          meetLink: resMeet.meetLink,
          googleSyncStatus: resMeet.eventId ? "SINCRONIZADO" : "ERRO",
          googleSyncErro: resMeet.erro || null,
        },
      });
    }

    // Dispara e-mail transacional de confirmação com link Google Meet para cliente + organizador
    const statusGoogle = await servicoGoogleCalendar.obterStatusConexao().catch(() => null);
    void servicoEmail
      .enviarEmailConfirmacaoAgendamento({
        codigoProtocolo: agendamentoAtualizado.codigoProtocolo,
        tokenSeguro: agendamentoAtualizado.tokenSeguro,
        servicoNome: agendamentoAtualizado.servicoNomeSnapshot,
        clienteNome: agendamentoAtualizado.clienteNome,
        clienteEmail: agendamentoAtualizado.clienteEmail,
        clienteTelefone: agendamentoAtualizado.clienteTelefone,
        dataAgendamento: agendamentoAtualizado.dataAgendamento,
        horaInicio: agendamentoAtualizado.horaInicio,
        horaFim: agendamentoAtualizado.horaFim,
        meetLink: agendamentoAtualizado.meetLink,
        observacoes: agendamentoAtualizado.observacoes,
        emailOrganizador: statusGoogle?.emailConectado || "intervia@gmail.com",
        tipo: "CONFIRMACAO",
      })
      .catch(() => {});

    return agendamentoAtualizado;
  },

  async listarAdmin(filtros: {
    dataInicio?: string;
    dataFim?: string;
    status?: string;
    servicoId?: number;
    busca?: string;
  }) {
    await garantirTabelasAgenda();
    const where: any = {};

    if (filtros.status && filtros.status !== "TODOS") {
      where.status = filtros.status;
    }
    if (filtros.servicoId) {
      where.servicoId = filtros.servicoId;
    }
    if (filtros.dataInicio || filtros.dataFim) {
      where.dataAgendamento = {};
      if (filtros.dataInicio) where.dataAgendamento.gte = filtros.dataInicio;
      if (filtros.dataFim) where.dataAgendamento.lte = filtros.dataFim;
    }
    if (filtros.busca) {
      where.OR = [
        { clienteNome: { contains: filtros.busca } },
        { clienteEmail: { contains: filtros.busca } },
        { codigoProtocolo: { contains: filtros.busca } },
        { servicoNomeSnapshot: { contains: filtros.busca } },
      ];
    }

    return bancoDeDados.agendamento.findMany({
      where,
      orderBy: [{ dataAgendamento: "desc" }, { horaInicio: "desc" }],
      take: 200,
    });
  },

  async atualizarStatus(
    id: number,
    novoStatus: "PENDENTE" | "CONFIRMADO" | "CONCLUIDO" | "CANCELADO" | "REMARCADO"
  ) {
    await garantirTabelasAgenda();
    const existente = await bancoDeDados.agendamento.findUnique({
      where: { id },
    });
    if (!existente) throw new Error("Agendamento não encontrado.");

    let googleSyncStatus = existente.googleSyncStatus;
    if (novoStatus === "CANCELADO" && existente.googleEventId) {
      const resDel = await servicoGoogleCalendar.cancelarEvento({
        calendarId: existente.googleCalendarId || "primary",
        eventId: existente.googleEventId,
      });
      if (resDel.sucesso) googleSyncStatus = "CANCELADO";
    }

    return bancoDeDados.agendamento.update({
      where: { id },
      data: {
        status: novoStatus,
        googleSyncStatus,
      },
    });
  },

  async remarcar(
    id: number,
    dados: {
      dataAgendamento: string;
      horaInicio: string;
      observacoes?: string | null;
    }
  ) {
    const config = await this.obterConfiguracao();
    const existente = await bancoDeDados.agendamento.findUnique({
      where: { id },
    });
    if (!existente) throw new Error("Agendamento não encontrado.");

    const duracao = existente.duracaoMinutos || 60;
    const horaFim = minutosParaHora(horaParaMinutos(dados.horaInicio) + duracao);
    const inicioIso = montarIsoComFuso(
      dados.dataAgendamento,
      dados.horaInicio,
      config.fusoHorario
    );
    const fimIso = montarIsoComFuso(
      dados.dataAgendamento,
      horaFim,
      config.fusoHorario
    );

    const inicioUtc = new Date(inicioIso);
    const fimUtc = new Date(fimIso);

    const conflito = await bancoDeDados.agendamento.findFirst({
      where: {
        id: { not: id },
        dataAgendamento: dados.dataAgendamento,
        status: { not: "CANCELADO" },
        inicioUtc: { lt: fimUtc },
        fimUtc: { gt: inicioUtc },
      },
    });
    if (conflito) {
      throw new Error(
        `Já existe outro agendamento (${conflito.horaInicio}–${conflito.horaFim}) neste horário.`
      );
    }

    let googleSyncStatus = existente.googleSyncStatus;
    let googleSyncErro: string | null = null;
    if (existente.googleEventId) {
      const resPatch = await servicoGoogleCalendar.atualizarHorarioEvento({
        calendarId: existente.googleCalendarId || config.googleCalendarId,
        eventId: existente.googleEventId,
        inicioIso,
        fimIso,
        fusoHorario: config.fusoHorario,
      });
      googleSyncStatus = resPatch.sucesso ? "SINCRONIZADO" : "ERRO";
      googleSyncErro = resPatch.erro || null;
    }

    return bancoDeDados.agendamento.update({
      where: { id },
      data: {
        dataAgendamento: dados.dataAgendamento,
        horaInicio: dados.horaInicio,
        horaFim,
        inicioUtc,
        fimUtc,
        status: "REMARCADO",
        ...(dados.observacoes !== undefined
          ? { observacoes: dados.observacoes }
          : {}),
        googleSyncStatus,
        googleSyncErro,
      },
    });
  },

  async consultarDisponibilidadeMes(mesIso: string, _servicoId?: number) {
    const config = await this.obterConfiguracao();
    const [anoStr, mesStr] = mesIso.split("-");
    const ano = Number(anoStr);
    const mes = Number(mesStr);
    if (!ano || !mes || mes < 1 || mes > 12) {
      throw new Error("Mês inválido. Use o formato YYYY-MM.");
    }

    const totalDias = new Date(Date.UTC(ano, mes, 0)).getUTCDate();
    const primeiroDia = `${anoStr}-${mesStr}-01`;
    const ultimoDia = `${anoStr}-${mesStr}-${String(totalDias).padStart(2, "0")}`;

    const { dataHoje } = obterDataHojeNoFuso(config.fusoHorario);
    const dtHoje = new Date(`${dataHoje}T00:00:00Z`);
    const dtMax = new Date(
      dtHoje.getTime() + config.diasMaximosFuturo * 24 * 60 * 60 * 1000
    );

    const bloqueios = await bancoDeDados.agendaBloqueio.findMany({
      where: {
        ativo: true,
        diaInteiro: true,
        data: { gte: primeiroDia, lte: ultimoDia },
      },
    });
    const diasBloqueados = new Set(bloqueios.map((b) => b.data));

    const dias: Array<{ data: string; disponivel: boolean; motivo?: string }> = [];
    for (let d = 1; d <= totalDias; d++) {
      const dataIso = `${anoStr}-${mesStr}-${String(d).padStart(2, "0")}`;
      const dtDia = new Date(`${dataIso}T00:00:00Z`);
      const diaSemana = obterDiaSemanaIso(dataIso);

      if (dataIso < dataHoje) {
        dias.push({ data: dataIso, disponivel: false, motivo: "PASSADO" });
      } else if (dtDia.getTime() > dtMax.getTime()) {
        dias.push({ data: dataIso, disponivel: false, motivo: "FORA_JANELA" });
      } else if (!config.diasAtivos.includes(diaSemana)) {
        dias.push({ data: dataIso, disponivel: false, motivo: "SEM_EXPEDIENTE" });
      } else if (config.bloquearFeriadosNacionais && isFeriadoNacionalBrasil(dataIso)) {
        dias.push({ data: dataIso, disponivel: false, motivo: "FERIADO" });
      } else if (diasBloqueados.has(dataIso)) {
        dias.push({ data: dataIso, disponivel: false, motivo: "BLOQUEADO" });
      } else {
        dias.push({ data: dataIso, disponivel: true });
      }
    }

    return {
      mes: mesIso,
      fusoHorario: config.fusoHorario,
      dias,
    };
  },

  async consultarPorProtocolo(codigoProtocolo: string, tokenSeguro: string) {
    await garantirTabelasAgenda();
    const registro = await bancoDeDados.agendamento.findUnique({
      where: { codigoProtocolo: codigoProtocolo.trim().toUpperCase() },
    });
    if (!registro) return null;

    const entidade = new EntidadeAgendamento(registro);
    if (!entidade.validarToken(tokenSeguro)) return null;

    const config = await this.obterConfiguracao();
    const elegibilidade = entidade.podeAlterarPeloCliente(
      new Date(),
      config.antecedenciaMinimaMinutos
    );

    return {
      ...entidade.paraResumoPublico(),
      podeAlterar: elegibilidade.permitido,
      motivoBloqueioAlteracao: elegibilidade.motivo || null,
      fusoHorario: config.fusoHorario,
    };
  },

  async remarcarPeloCliente(
    codigoProtocolo: string,
    tokenSeguro: string,
    novaData: string,
    novaHoraInicio: string
  ): Promise<ReturnType<EntidadeAgendamento["paraResumoPublico"]>> {
    const registro = await bancoDeDados.agendamento.findUnique({
      where: { codigoProtocolo: codigoProtocolo.trim().toUpperCase() },
    });
    if (!registro) throw new Error("Agendamento não encontrado.");

    const entidade = new EntidadeAgendamento(registro);
    if (!entidade.validarToken(tokenSeguro)) {
      throw new Error("Token de segurança inválido.");
    }

    const config = await this.obterConfiguracao();
    const elegibilidade = entidade.podeAlterarPeloCliente(
      new Date(),
      config.antecedenciaMinimaMinutos
    );
    if (!elegibilidade.permitido) {
      throw new Error(elegibilidade.motivo || "Não é possível remarcar este horário.");
    }

    const disp = await this.consultarDisponibilidade(novaData, registro.servicoId);
    const slot = disp.slots.find((s) => s.hora === novaHoraInicio);
    if (!slot || !slot.disponivel) {
      throw new Error(slot?.motivoIndisponivel || "Horário indisponível para remarcação.");
    }

    const atualizado = await this.remarcar(registro.id, {
      dataAgendamento: novaData,
      horaInicio: novaHoraInicio,
    });
    return new EntidadeAgendamento(atualizado).paraResumoPublico();
  },

  async cancelarPeloCliente(
    codigoProtocolo: string,
    tokenSeguro: string,
    motivo?: string
  ): Promise<ReturnType<EntidadeAgendamento["paraResumoPublico"]>> {
    const registro = await bancoDeDados.agendamento.findUnique({
      where: { codigoProtocolo: codigoProtocolo.trim().toUpperCase() },
    });
    if (!registro) throw new Error("Agendamento não encontrado.");

    const entidade = new EntidadeAgendamento(registro);
    if (!entidade.validarToken(tokenSeguro)) {
      throw new Error("Token de segurança inválido.");
    }

    const config = await this.obterConfiguracao();
    const elegibilidade = entidade.podeAlterarPeloCliente(
      new Date(),
      config.antecedenciaMinimaMinutos
    );
    if (!elegibilidade.permitido) {
      throw new Error(elegibilidade.motivo || "Não é possível cancelar este horário.");
    }

    const atualizado = await this.atualizarStatus(registro.id, "CANCELADO");
    if (motivo) {
      const obsAtualizada = `${registro.observacoes ? registro.observacoes + "\n" : ""}[Cancelado pelo cliente]: ${motivo}`;
      const comObs = await bancoDeDados.agendamento.update({
        where: { id: registro.id },
        data: { observacoes: obsAtualizada },
      });
      return new EntidadeAgendamento(comObs).paraResumoPublico();
    }
    return new EntidadeAgendamento(atualizado).paraResumoPublico();
  },

  async sincronizarAgendamentoComGoogle(agendamentoId: number) {
    const config = await this.obterConfiguracao();
    const ag = await bancoDeDados.agendamento.findUnique({
      where: { id: agendamentoId },
    });
    if (!ag) throw new Error("Agendamento não encontrado.");
    if (ag.status === "CANCELADO") {
      throw new Error("Agendamento cancelado não pode ser sincronizado.");
    }

    const inicioIso = montarIsoComFuso(
      ag.dataAgendamento,
      ag.horaInicio,
      config.fusoHorario
    );
    const fimIso = montarIsoComFuso(
      ag.dataAgendamento,
      ag.horaFim,
      config.fusoHorario
    );

    const resMeet = await servicoGoogleCalendar.criarEventoComMeet({
      calendarId: ag.googleCalendarId || config.googleCalendarId,
      titulo: `${ag.servicoNomeSnapshot} — ${ag.clienteNome} (Intervia)`,
      descricao: [
        `Protocolo: ${ag.codigoProtocolo}`,
        `Serviço: ${ag.servicoNomeSnapshot} (${ag.duracaoMinutos} min)`,
        `Cliente: ${ag.clienteNome}`,
        `E-mail: ${ag.clienteEmail}`,
        `WhatsApp: ${ag.clienteTelefone}`,
        ag.clienteEmpresa ? `Empresa: ${ag.clienteEmpresa}` : null,
        ag.observacoes ? `Observações: ${ag.observacoes}` : null,
      ]
        .filter(Boolean)
        .join("\n"),
      inicioIso,
      fimIso,
      fusoHorario: config.fusoHorario,
      clienteNome: ag.clienteNome,
      clienteEmail: ag.clienteEmail,
      requestId: ag.codigoProtocolo,
    });

    const atualizado = await bancoDeDados.agendamento.update({
      where: { id: ag.id },
      data: {
        googleEventId: resMeet.eventId || ag.googleEventId,
        googleCalendarId: ag.googleCalendarId || config.googleCalendarId,
        meetLink: resMeet.meetLink || ag.meetLink,
        googleSyncStatus: resMeet.eventId ? "SINCRONIZADO" : "ERRO",
        googleSyncErro: resMeet.erro || null,
      },
    });

    return {
      agendamento: atualizado,
      sincronizado: Boolean(resMeet.eventId),
      meetLink: atualizado.meetLink,
      erro: resMeet.erro || null,
    };
  },

  async reenviarEmailConfirmacao(agendamentoId: number) {
    const ag = await bancoDeDados.agendamento.findUnique({
      where: { id: agendamentoId },
    });
    if (!ag) throw new Error("Agendamento não encontrado.");
    const statusGoogle = await servicoGoogleCalendar.obterStatusConexao().catch(() => null);
    return servicoEmail.enviarEmailConfirmacaoAgendamento({
      codigoProtocolo: ag.codigoProtocolo,
      tokenSeguro: ag.tokenSeguro,
      servicoNome: ag.servicoNomeSnapshot,
      clienteNome: ag.clienteNome,
      clienteEmail: ag.clienteEmail,
      clienteTelefone: ag.clienteTelefone,
      dataAgendamento: ag.dataAgendamento,
      horaInicio: ag.horaInicio,
      horaFim: ag.horaFim,
      meetLink: ag.meetLink,
      observacoes: ag.observacoes,
      emailOrganizador: statusGoogle?.emailConectado || "intervia@gmail.com",
      tipo: "CONFIRMACAO",
    });
  },

  async sincronizarPendentesGoogleCalendar(): Promise<{
    totalVerificados: number;
    sincronizados: number;
    erros: number;
    detalhes: Array<{ id: number; protocolo: string; cliente: string; sucesso: boolean; meetLink: string | null; erro: string | null }>;
  }> {
    await garantirTabelasAgenda();
    const status = await servicoGoogleCalendar.obterStatusConexao();
    if (!status.conectado) {
      return { totalVerificados: 0, sincronizados: 0, erros: 0, detalhes: [] };
    }

    const pendentes = await bancoDeDados.agendamento.findMany({
      where: {
        status: { not: "CANCELADO" },
        OR: [
          { googleEventId: null },
          { googleEventId: "" },
          { googleSyncStatus: { not: "SINCRONIZADO" } },
        ],
      },
      orderBy: [{ dataAgendamento: "asc" }, { horaInicio: "asc" }],
      take: 50,
    });

    let sincronizados = 0;
    let erros = 0;
    const detalhes: Array<{ id: number; protocolo: string; cliente: string; sucesso: boolean; meetLink: string | null; erro: string | null }> = [];

    for (const ag of pendentes) {
      try {
        const res = await this.sincronizarAgendamentoComGoogle(ag.id);
        if (res.sincronizado) sincronizados++;
        else erros++;
        detalhes.push({
          id: ag.id,
          protocolo: ag.codigoProtocolo,
          cliente: ag.clienteNome,
          sucesso: res.sincronizado,
          meetLink: res.meetLink,
          erro: res.erro,
        });
      } catch (err: any) {
        erros++;
        detalhes.push({
          id: ag.id,
          protocolo: ag.codigoProtocolo,
          cliente: ag.clienteNome,
          sucesso: false,
          meetLink: null,
          erro: err?.message || "Erro ao sincronizar.",
        });
      }
    }

    return {
      totalVerificados: pendentes.length,
      sincronizados,
      erros,
      detalhes,
    };
  },
};
