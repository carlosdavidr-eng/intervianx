import { Prisma } from "@prisma/client";
import { z } from "zod";
import { bancoDeDados } from "../../infraestrutura/banco-de-dados/conexao";
import {
  connectionDiagnosticService,
  FrequenciaWifiTeste,
  TipoConexaoTeste,
} from "./ConnectionDiagnosticService";

const MODOS_VALIDOS = ["ookla_embed", "ookla_api", "engine_local"] as const;
const TIPOS_CONEXAO_VALIDOS = ["wifi", "lan", "desconhecido"] as const;
const FREQUENCIAS_VALIDAS = ["2.4ghz", "5ghz", "6ghz", "nao_aplicavel"] as const;

const HOSTS_OOKLA_PERMITIDOS = new Set([
  "speedtest.net",
  "www.speedtest.net",
  "speedtestcustom.com",
  "www.speedtestcustom.com",
]);

const esquemaAtualizarConfig = z.object({
  modoOperacao: z.enum(MODOS_VALIDOS),
  ooklaEmbedUrl: z.string().trim().max(1000).nullable().optional().or(z.literal("")),
  ooklaServerId: z.string().trim().max(80).nullable().optional().or(z.literal("")),
  tituloPagina: z.string().trim().min(5).max(200),
  subtituloPagina: z.string().trim().min(10).max(2000),
  mensagemDicaWifi: z.string().trim().min(10).max(2000),
  mensagemDicaLan: z.string().trim().min(10).max(2000),
  exibirIpCliente: z.boolean(),
  permitirHistoricoPublico: z.boolean(),
  ativo: z.boolean().optional().default(true),
});

const esquemaSalvarResultado = z.object({
  downloadMbps: z.coerce.number().min(0).max(100000),
  uploadMbps: z.coerce.number().min(0).max(100000),
  pingMs: z.coerce.number().min(0).max(10000),
  jitterMs: z.coerce.number().min(0).max(10000),
  tipoConexao: z.enum(TIPOS_CONEXAO_VALIDOS).default("desconhecido"),
  frequenciaWifi: z.enum(FREQUENCIAS_VALIDAS).default("nao_aplicavel"),
  servidorUtilizado: z.string().trim().max(180).optional(),
});

export class ErroNegocioSpeedtest extends Error {
  public readonly statusCode: number;
  constructor(mensagem: string, statusCode = 400) {
    super(mensagem);
    this.name = "ErroNegocioSpeedtest";
    this.statusCode = statusCode;
  }
}

export class SpeedtestService {
  private sanitizarTexto(v: string): string {
    return v.replace(/<[^>]*>?/gm, "").trim();
  }

  /**
   * Whitelist estrita de domínios Ookla (speedtest.net e *.speedtestcustom.com) — Zero XSS
   */
  public validarUrlOokla(urlRaw?: string | null): string | null {
    if (!urlRaw || !urlRaw.trim()) return null;
    const limpa = urlRaw.trim();
    if (/[<>'"`]/.test(limpa) || /^javascript:/i.test(limpa)) {
      throw new ErroNegocioSpeedtest("URL da Ookla contém caracteres não permitidos (XSS bloqueado).", 400);
    }
    let u: URL;
    try {
      u = new URL(limpa);
    } catch {
      throw new ErroNegocioSpeedtest("Informe uma URL completa válida iniciando com https://.", 400);
    }
    if (u.protocol !== "https:") {
      throw new ErroNegocioSpeedtest("A URL oficial da Ookla deve utilizar HTTPS.", 400);
    }
    const host = u.hostname.toLowerCase();
    const permitido =
      HOSTS_OOKLA_PERMITIDOS.has(host) ||
      host.endsWith(".speedtestcustom.com") ||
      host.endsWith(".speedtest.net");

    if (!permitido) {
      throw new ErroNegocioSpeedtest(
        "Domínio não autorizado. Utilize apenas URLs oficiais da Ookla (*.speedtestcustom.com ou speedtest.net).",
        400
      );
    }
    return limpa;
  }

  public mascararIp(ip?: string | null): string {
    if (!ip) return "Não identificado";
    const limpo = ip.replace(/^::ffff:/, "");
    if (limpo.includes(".")) {
      const partes = limpo.split(".");
      if (partes.length === 4) return `${partes[0]}.${partes[1]}.***.***`;
    }
    if (limpo.includes(":")) {
      const partes = limpo.split(":");
      return `${partes.slice(0, 2).join(":")}:****:****`;
    }
    return "***.***.***.***";
  }

  public async obterConfig() {
    let config = await bancoDeDados.speedtestConfig.findFirst({ orderBy: { id: "asc" } });
    if (!config) {
      config = await bancoDeDados.speedtestConfig.create({
        data: {
          modoOperacao: "engine_local",
          tituloPagina: "Teste de Velocidade & Diagnóstico Wi-Fi vs. Cabo (LAN)",
          subtituloPagina:
            "Meça em tempo real Download, Upload, Ping e Jitter e descubra se o gargalo está na internet ou no seu Wi-Fi.",
          mensagemDicaWifi:
            "No Wi-Fi 2.4 GHz o alcance é maior, mas a velocidade é reduzida. Prefira Wi-Fi 5 GHz / Wi-Fi 6G ou cabo Gigabit.",
          mensagemDicaLan:
            "Via cabo Cat5e/Cat6 em porta Gigabit (1000 Mbps) você atinge a velocidade máxima contratada.",
          exibirIpCliente: true,
          permitirHistoricoPublico: true,
          ativo: true,
        },
      });
    }
    return config;
  }

  public async atualizarConfig(payload: unknown) {
    const parsed = esquemaAtualizarConfig.safeParse(payload);
    if (!parsed.success) {
      throw new ErroNegocioSpeedtest(parsed.error.issues[0]?.message || "Configuração inválida.", 400);
    }

    const d = parsed.data;
    const urlOoklaValidada = this.validarUrlOokla(d.ooklaEmbedUrl);

    if (d.modoOperacao === "ookla_embed" && !urlOoklaValidada) {
      throw new ErroNegocioSpeedtest(
        "Para ativar o modo Ookla Embed, informe a URL oficial do seu Speedtest Custom (*.speedtestcustom.com).",
        400
      );
    }

    const existente = await this.obterConfig();
    return bancoDeDados.speedtestConfig.update({
      where: { id: existente.id },
      data: {
        modoOperacao: d.modoOperacao,
        ooklaEmbedUrl: urlOoklaValidada,
        ooklaServerId: d.ooklaServerId ? this.sanitizarTexto(d.ooklaServerId) : null,
        tituloPagina: this.sanitizarTexto(d.tituloPagina),
        subtituloPagina: this.sanitizarTexto(d.subtituloPagina),
        mensagemDicaWifi: this.sanitizarTexto(d.mensagemDicaWifi),
        mensagemDicaLan: this.sanitizarTexto(d.mensagemDicaLan),
        exibirIpCliente: d.exibirIpCliente,
        permitirHistoricoPublico: d.permitirHistoricoPublico,
        ativo: d.ativo,
      },
    });
  }

  public async registrarResultado(payload: unknown, ipOrigem: string, userAgent: string) {
    const parsed = esquemaSalvarResultado.safeParse(payload);
    if (!parsed.success) {
      throw new ErroNegocioSpeedtest("Dados de medição inválidos.", 400);
    }

    const d = parsed.data;
    const diagnostico = connectionDiagnosticService.analisar({
      downloadMbps: d.downloadMbps,
      uploadMbps: d.uploadMbps,
      pingMs: d.pingMs,
      jitterMs: d.jitterMs,
      tipoConexao: d.tipoConexao as TipoConexaoTeste,
      frequenciaWifi: d.frequenciaWifi as FrequenciaWifiTeste,
    });

    const salvo = await bancoDeDados.speedtestResultado.create({
      data: {
        downloadMbps: new Prisma.Decimal(d.downloadMbps.toFixed(2)),
        uploadMbps: new Prisma.Decimal(d.uploadMbps.toFixed(2)),
        pingMs: new Prisma.Decimal(d.pingMs.toFixed(2)),
        jitterMs: new Prisma.Decimal(d.jitterMs.toFixed(2)),
        tipoConexao: d.tipoConexao,
        frequenciaWifi: d.frequenciaWifi,
        ipCliente: ipOrigem.slice(0, 45),
        servidorUtilizado: this.sanitizarTexto(d.servidorUtilizado || "Intervia — Barra do Garças/MT"),
        userAgent: userAgent.slice(0, 255),
        diagnosticoGerado: `${diagnostico.veredito} — ${diagnostico.resumo}`,
      },
    });

    return {
      id: salvo.id,
      downloadMbps: Number(salvo.downloadMbps),
      uploadMbps: Number(salvo.uploadMbps),
      pingMs: Number(salvo.pingMs),
      jitterMs: Number(salvo.jitterMs),
      tipoConexao: salvo.tipoConexao,
      frequenciaWifi: salvo.frequenciaWifi,
      servidorUtilizado: salvo.servidorUtilizado,
      diagnostico,
      createdAt: salvo.createdAt,
    };
  }

  public async listarResultadosAdmin(filtros: { tipoConexao?: string; busca?: string }) {
    const where: Prisma.SpeedtestResultadoWhereInput = {};
    if (filtros.tipoConexao && TIPOS_CONEXAO_VALIDOS.includes(filtros.tipoConexao as any)) {
      where.tipoConexao = filtros.tipoConexao;
    }
    if (filtros.busca && filtros.busca.trim()) {
      const t = filtros.busca.trim();
      where.OR = [
        { ipCliente: { contains: t } },
        { servidorUtilizado: { contains: t } },
        { diagnosticoGerado: { contains: t } },
      ];
    }

    const registros = await bancoDeDados.speedtestResultado.findMany({
      where,
      orderBy: { createdAt: "desc" },
      take: 150,
    });

    const formatados = registros.map((r) => ({
      id: r.id,
      downloadMbps: Number(r.downloadMbps),
      uploadMbps: Number(r.uploadMbps),
      pingMs: Number(r.pingMs),
      jitterMs: Number(r.jitterMs),
      tipoConexao: r.tipoConexao,
      frequenciaWifi: r.frequenciaWifi,
      ipCliente: r.ipCliente,
      ipMascarado: this.mascararIp(r.ipCliente),
      servidorUtilizado: r.servidorUtilizado,
      diagnosticoGerado: r.diagnosticoGerado,
      createdAt: r.createdAt,
    }));

    const total = formatados.length;
    const mediaDown = total ? formatados.reduce((a, b) => a + b.downloadMbps, 0) / total : 0;
    const mediaPing = total ? formatados.reduce((a, b) => a + b.pingMs, 0) / total : 0;

    return {
      resumo: {
        total,
        mediaDownloadMbps: Number(mediaDown.toFixed(1)),
        mediaPingMs: Number(mediaPing.toFixed(1)),
        totalWifi: formatados.filter((f) => f.tipoConexao === "wifi").length,
        totalLan: formatados.filter((f) => f.tipoConexao === "lan").length,
      },
      dados: formatados,
    };
  }

  public async excluirResultado(id: number) {
    const existente = await bancoDeDados.speedtestResultado.findUnique({ where: { id } });
    if (!existente) throw new ErroNegocioSpeedtest("Registro de teste não encontrado.", 404);
    await bancoDeDados.speedtestResultado.delete({ where: { id } });
  }
}

export const speedtestService = new SpeedtestService();
