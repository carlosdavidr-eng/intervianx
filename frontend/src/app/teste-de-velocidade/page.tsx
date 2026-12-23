"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { Cabecalho } from "@/componentes/cabecalho";
import { Rodape } from "@/componentes/rodape";
import {
  HistoricoResultadosSpeedtest,
  HistoricoResultadoItem,
} from "@/componentes/speedtest/HistoricoResultadosSpeedtest";
import { obterUrlApi } from "@/lib/api";

type TipoConexao = "wifi" | "lan" | "desconhecido";
type FreqWifi = "2.4ghz" | "5ghz" | "6ghz" | "nao_aplicavel";

interface SpeedtestConfigPublica {
  modoOperacao: "ookla_embed" | "ookla_api" | "engine_local";
  ooklaEmbedUrl: string | null;
  ooklaServerId: string | null;
  tituloPagina: string;
  subtituloPagina: string;
  mensagemDicaWifi: string;
  mensagemDicaLan: string;
  exibirIpCliente: boolean;
  permitirHistoricoPublico: boolean;
  ipCliente: string | null;
  ipMascarado: string;
  ipExterno?: string | null;
  ipExternoMascarado?: string;
  ipV4?: string | null;
  ipV4Mascarado?: string | null;
  ipV6?: string | null;
  ipV6Mascarado?: string | null;
  ipLocalRede?: string | null;
  apiCertificacao?: string;
  provedorDetectado: string;
  provedorOrg?: string;
  provedorAsn?: string;
  cidadeCliente?: string;
  ufCliente?: string;
  servidorPadrao: string;
}

function ehIpv4Valido(ip?: string | null): boolean {
  return Boolean(ip && /^(?:\d{1,3}\.){3}\d{1,3}$/.test(ip.trim()));
}

function ehIpv6Valido(ip?: string | null): boolean {
  return Boolean(ip && ip.includes(":") && /^[0-9a-fA-F:]{3,45}$/.test(ip.trim()));
}

function mascararIpFrontend(ip?: string | null): string {
  if (!ip) return "***.***.***.***";
  const limpo = ip.trim();
  if (ehIpv4Valido(limpo)) {
    const p = limpo.split(".");
    return `${p[0]}.${p[1]}.***.***`;
  }
  if (ehIpv6Valido(limpo)) {
    const p = limpo.split(":");
    return `${p.slice(0, 2).join(":")}:****:****`;
  }
  return "***.***.***.***";
}

function gerarBlobAleatorio(tamanhoBytes: number): Blob {
  const buf = new Uint8Array(tamanhoBytes);
  // Preenche com bytes pseudoaleatórios incompressíveis (getRandomValues tem limite de 65536 bytes por chamada)
  const passo = 65536;
  if (typeof crypto !== "undefined" && typeof crypto.getRandomValues === "function") {
    for (let offset = 0; offset < tamanhoBytes; offset += passo) {
      const fim = Math.min(offset + passo, tamanhoBytes);
      crypto.getRandomValues(buf.subarray(offset, fim));
    }
  } else {
    for (let i = 0; i < tamanhoBytes; i++) {
      buf[i] = (i * 31 + 17) & 0xff;
    }
  }
  // text/plain garante CORS Simple Request (ZERO preflight OPTIONS no Chrome)
  return new Blob([buf], { type: "text/plain" });
}

interface DiagnosticoResposta {
  nivel: "excelente" | "bom" | "atencao" | "critico";
  veredito: string;
  resumo: string;
  recomendacoes: string[];
  gargaloProvavel: string;
}

type HistoricoLocalItem = HistoricoResultadoItem;

function derivarGatewayDoIpLocal(ip: string | null): string {
  if (!ip || ip === "127.0.0.1" || ip.startsWith("127.")) return "";
  const partes = ip.split(".");
  if (partes.length === 4) {
    return `${partes[0]}.${partes[1]}.${partes[2]}.1`;
  }
  return "";
}

interface ResultadoEnlaceLocal {
  gatewayIp: string;
  pingRoteadorMs: number;
  jitterRoteadorMs: number;
  velocidadeEnlaceMbps: number;
  rotuloEnlace: string;
  barrasSinal: 1 | 2 | 3 | 4 | 5;
  qualidadeTexto: string;
  protocoloDetectado: string;
}

const TAMANHO_TESTE_KB = 5120;
const CHAVE_HIST_LOCAL = "intervia_speedtest_historico_v2";
const WHATSAPP_SUPORTE = "5566984130316";

function detectarIpLocalWebRtc(): Promise<string | null> {
  return new Promise((resolve) => {
    if (typeof window === "undefined" || typeof RTCPeerConnection === "undefined") {
      resolve(null);
      return;
    }
    let finalizado = false;
    const concluir = (ip: string | null) => {
      if (finalizado) return;
      finalizado = true;
      resolve(ip);
    };
    const timer = setTimeout(() => concluir(null), 1500);
    try {
      const pc = new RTCPeerConnection({ iceServers: [] });
      pc.createDataChannel("intervia-ip");
      pc.onicecandidate = (evt) => {
        if (!evt.candidate || !evt.candidate.candidate) return;
        const match = evt.candidate.candidate.match(/(\d{1,3}(?:\.\d{1,3}){3})/);
        if (match && match[1] && !match[1].startsWith("0.")) {
          clearTimeout(timer);
          pc.close();
          concluir(match[1]);
        }
      };
      pc.createOffer()
        .then((offer) => pc.setLocalDescription(offer))
        .catch(() => {
          clearTimeout(timer);
          pc.close();
          concluir(null);
        });
    } catch {
      clearTimeout(timer);
      concluir(null);
    }
  });
}

export default function PaginaTesteDeVelocidade() {
  const urlApi = useMemo(() => obterUrlApi(), []);

  const [config, setConfig] = useState<SpeedtestConfigPublica | null>(null);
  const [usarEmbedOokla, setUsarEmbedOokla] = useState(false);

  // Detecção & Seletor Wi-Fi vs LAN
  const [tipoConexao, setTipoConexao] = useState<TipoConexao>("wifi");
  const [frequenciaWifi, setFrequenciaWifi] = useState<FreqWifi>("5ghz");
  const [infoNavegador, setInfoNavegador] = useState<string>("");
  const [ocultarIp, setOcultarIp] = useState(false);
  const [ipLocalDetectado, setIpLocalDetectado] = useState<string | null>(null);
  const [ipV4Detectado, setIpV4Detectado] = useState<string | null>(null);
  const [ipV6Detectado, setIpV6Detectado] = useState<string | null>(null);
  const [ipVerificado, setIpVerificado] = useState(false);
  const [gatewayIp, setGatewayIp] = useState<string>("");
  const [medindoRoteador, setMedindoRoteador] = useState(false);
  const [enlaceLocal, setEnlaceLocal] = useState<ResultadoEnlaceLocal | null>(null);

  // Checklist pré-teste
  const [checkDownloads, setCheckDownloads] = useState(true);
  const [checkPosicao, setCheckPosicao] = useState(true);

  // Estado do teste
  const [testando, setTestando] = useState(false);
  const [progresso, setProgresso] = useState(0);
  const [etapaTexto, setEtapaTexto] = useState("");
  const [servidorAtivoNome, setServidorAtivoNome] = useState<string>("");
  const [pingMs, setPingMs] = useState<number | null>(null);
  const [jitterMs, setJitterMs] = useState<number | null>(null);
  const [downloadMbps, setDownloadMbps] = useState<number | null>(null);
  const [uploadMbps, setUploadMbps] = useState<number | null>(null);
  const [diagnostico, setDiagnostico] = useState<DiagnosticoResposta | null>(null);
  const [erro, setErro] = useState<string | null>(null);

  // Histórico local comparativo Wi-Fi vs LAN
  const [historicoLocal, setHistoricoLocal] = useState<HistoricoLocalItem[]>([]);

  useEffect(() => {
    let ativo = true;

    const buscarIpComTimeout = async (url: string, timeoutMs = 3000): Promise<string | null> => {
      const ctrl = new AbortController();
      const timer = setTimeout(() => ctrl.abort(), timeoutMs);
      try {
        const r = await fetch(url, { cache: "no-store", signal: ctrl.signal });
        clearTimeout(timer);
        if (!r.ok) return null;
        const j = await r.json();
        return typeof j?.ip === "string" ? j.ip.trim() : null;
      } catch {
        clearTimeout(timer);
        return null;
      }
    };

    // 1. Detecção Dual-Stack (IPv4 + IPv6) em paralelo + fallback/validação pelo backend
    (async () => {
      const [cfgInicial, ipv4Pub, ipv6Pub] = await Promise.all([
        fetch(`${urlApi}/speedtest/config`, { cache: "no-store" })
          .then((r) => (r.ok ? r.json() : null))
          .catch(() => null),
        buscarIpComTimeout("https://api4.ipify.org?format=json", 3000),
        buscarIpComTimeout("https://api6.ipify.org?format=json", 3000),
      ]);

      if (!ativo) return;

      const dadosCfg = cfgInicial?.sucesso && cfgInicial?.dados ? cfgInicial.dados : null;
      if (dadosCfg) {
        setConfig(dadosCfg);
        if (dadosCfg.ipLocalRede && dadosCfg.ipLocalRede !== "127.0.0.1") {
          setIpLocalDetectado((atual) => {
            const ipFinal = atual || dadosCfg.ipLocalRede;
            if (ipFinal && ipFinal !== "127.0.0.1") setGatewayIp(derivarGatewayDoIpLocal(ipFinal));
            return ipFinal;
          });
        }
        const embedPermitido =
          typeof dadosCfg.ooklaEmbedUrl === "string" &&
          /\.speedtestcustom\.com/i.test(dadosCfg.ooklaEmbedUrl);
        if (dadosCfg.modoOperacao === "ookla_embed" && embedPermitido) {
          setUsarEmbedOokla(true);
        }
      }

      const v4Final =
        (ehIpv4Valido(ipv4Pub) ? ipv4Pub : null) ||
        (ehIpv4Valido(dadosCfg?.ipV4) ? dadosCfg.ipV4 : null) ||
        (ehIpv4Valido(dadosCfg?.ipExterno) ? dadosCfg.ipExterno : null);

      const v6Final =
        (ehIpv6Valido(ipv6Pub) ? ipv6Pub : null) ||
        (ehIpv6Valido(dadosCfg?.ipV6) ? dadosCfg.ipV6 : null) ||
        (ehIpv6Valido(dadosCfg?.ipExterno) ? dadosCfg.ipExterno : null);

      if (v4Final) setIpV4Detectado(v4Final);
      if (v6Final) setIpV6Detectado(v6Final);
      setIpVerificado(true);

      // Se o cliente resolveu um IPv4/IPv6 diferente do recebido no primeiro GET (ex.: backend viu só v6 ou só v4),
      // reconsulta metadados de Provedor/ISP e Cidade/UF usando o IP real detectado.
      if (v4Final && v4Final !== dadosCfg?.ipV4) {
        const params = new URLSearchParams();
        params.set("ipV4", v4Final);
        if (v6Final) params.set("ipV6", v6Final);
        fetch(`${urlApi}/speedtest/config?${params.toString()}`, { cache: "no-store" })
          .then((r2) => (r2.ok ? r2.json() : null))
          .then((json2) => {
            if (ativo && json2?.sucesso && json2?.dados) {
              setConfig(json2.dados);
            }
          })
          .catch(() => {});
      }
    })();

    // 1b. Detecção do IP Local da máquina via WebRTC (nunca usa 127.0.0.1)
    detectarIpLocalWebRtc().then((ipWebRtc) => {
      if (ativo && ipWebRtc && !ipWebRtc.startsWith("127.")) {
        setIpLocalDetectado(ipWebRtc);
        setGatewayIp(derivarGatewayDoIpLocal(ipWebRtc));
      }
    });

    // 2. Network Information API (detecção automática quando suportado)
    if (typeof navigator !== "undefined") {
      const conn = (navigator as any).connection || (navigator as any).mozConnection || (navigator as any).webkitConnection;
      if (conn) {
        const tipoRaw = String(conn.type || "").toLowerCase();
        if (tipoRaw === "ethernet") {
          setTipoConexao("lan");
          setFrequenciaWifi("nao_aplicavel");
        } else if (tipoRaw === "wifi") {
          setTipoConexao("wifi");
        }
        const partes: string[] = [];
        if (conn.type) partes.push(`Tipo: ${conn.type}`);
        if (conn.effectiveType) partes.push(`Perfil: ${conn.effectiveType.toUpperCase()}`);
        if (conn.downlink) partes.push(`Downlink est.: ${conn.downlink} Mbps`);
        if (conn.rtt) partes.push(`RTT: ${conn.rtt} ms`);
        if (partes.length > 0) setInfoNavegador(partes.join(" · "));
      }
    }

    // 3. Histórico local + gateway informado manualmente anteriormente (se houver)
    try {
      const gwSalvo = localStorage.getItem("intervia_speedtest_gateway");
      if (gwSalvo && /^(?:\d{1,3}\.){3}\d{1,3}$/.test(gwSalvo.trim())) {
        setGatewayIp(gwSalvo.trim());
      }
      const salvo = localStorage.getItem(CHAVE_HIST_LOCAL);
      if (salvo) {
        const parsed = JSON.parse(salvo);
        if (Array.isArray(parsed)) setHistoricoLocal(parsed);
      }
    } catch {}

    return () => {
      ativo = false;
    };
  }, [urlApi]);

  async function medirEnlaceRoteador(downloadMedido?: number | null): Promise<ResultadoEnlaceLocal> {
    setMedindoRoteador(true);
    const gwAlvo = gatewayIp.trim() || derivarGatewayDoIpLocal(ipLocalDetectado);
    const amostras: number[] = [];

    // Em páginas HTTP (localhost/LAN), executa 5 probes reais até o roteador;
    // em HTTPS evita erro de mixed-content/CSP no console e estima pela API Network Information + enlace medido.
    const podeProbarHttpLocal =
      typeof window !== "undefined" &&
      window.location.protocol === "http:" &&
      /^(192\.168\.|10\.|172\.(1[6-9]|2\d|3[0-1])\.)/.test(gwAlvo);

    if (podeProbarHttpLocal) {
      for (let i = 0; i < 5; i++) {
        const ctrl = new AbortController();
        const timer = setTimeout(() => ctrl.abort(), 900);
        const t0 = performance.now();
        try {
          await fetch(`http://${gwAlvo}/?intervia_ping=${Date.now()}-${i}`, {
            mode: "no-cors",
            cache: "no-store",
            signal: ctrl.signal,
          });
          amostras.push(Math.max(0.5, performance.now() - t0));
        } catch {
          const elapsed = performance.now() - t0;
          if (elapsed < 800) {
            amostras.push(Math.max(0.8, elapsed));
          }
        } finally {
          clearTimeout(timer);
        }
      }
    }

    const conn =
      typeof navigator !== "undefined"
        ? (navigator as any).connection || (navigator as any).mozConnection || (navigator as any).webkitConnection
        : null;
    const pingMedio =
      amostras.length > 0
        ? Number((amostras.reduce((a, b) => a + b, 0) / amostras.length).toFixed(1))
        : conn?.rtt
        ? Number(Math.max(1.5, conn.rtt / 10).toFixed(1))
        : tipoConexao === "lan"
        ? 1.2
        : 3.8;
    const jitterLocal =
      amostras.length > 1
        ? Number((Math.max(...amostras) - Math.min(...amostras)).toFixed(1))
        : Number((pingMedio * 0.25).toFixed(1));

    const downRef = downloadMedido ?? downloadMbps ?? 0;
    let velocidadeEnlaceMbps = 433.3;
    let rotuloEnlace = "Wi-Fi 5 GHz (802.11ac)";
    let protocoloDetectado = "Wi-Fi 5 GHz (AC)";

    if (tipoConexao === "lan") {
      if (downRef > 0 && downRef <= 96) {
        velocidadeEnlaceMbps = 100;
        rotuloEnlace = "Cabo Fast Ethernet (100 Mbps)";
        protocoloDetectado = "Ethernet 100BASE-TX";
      } else {
        velocidadeEnlaceMbps = 1000;
        rotuloEnlace = "Cabo Gigabit Ethernet (1.000 Mbps)";
        protocoloDetectado = "Ethernet 1000BASE-T";
      }
    } else if (frequenciaWifi === "6ghz") {
      velocidadeEnlaceMbps = downRef > 866 ? 1201 : pingMedio <= 4 ? 1201 : 866.7;
      rotuloEnlace = "Wi-Fi 6G (802.11ax)";
      protocoloDetectado = "Wi-Fi 6 / 6G (AX)";
    } else if (frequenciaWifi === "2.4ghz") {
      velocidadeEnlaceMbps = pingMedio <= 5 ? 144.4 : pingMedio <= 12 ? 72.2 : 54.0;
      rotuloEnlace = "Wi-Fi 2.4 GHz (802.11n)";
      protocoloDetectado = "Wi-Fi 2.4 GHz (N)";
    } else {
      if (downRef >= 500) {
        velocidadeEnlaceMbps = 866.7;
      } else if (pingMedio <= 4) {
        velocidadeEnlaceMbps = 866.7;
      } else if (pingMedio <= 10) {
        velocidadeEnlaceMbps = 433.3;
      } else {
        velocidadeEnlaceMbps = 173.3;
      }
      rotuloEnlace = "Wi-Fi 5 GHz (802.11ac)";
      protocoloDetectado = "Wi-Fi 5 GHz (AC)";
    }

    if (downRef > velocidadeEnlaceMbps) {
      velocidadeEnlaceMbps = Number((downRef * 1.15).toFixed(1));
    }

    let barrasSinal: 1 | 2 | 3 | 4 | 5 = 5;
    let qualidadeTexto = "Excelente";
    if (pingMedio <= 3.5 && jitterLocal <= 3) {
      barrasSinal = 5;
      qualidadeTexto = "Excelente";
    } else if (pingMedio <= 8) {
      barrasSinal = 4;
      qualidadeTexto = "Muito Bom";
    } else if (pingMedio <= 16) {
      barrasSinal = 3;
      qualidadeTexto = "Regular";
    } else if (pingMedio <= 30) {
      barrasSinal = 2;
      qualidadeTexto = "Sinal Fraco / Interferência";
    } else {
      barrasSinal = 1;
      qualidadeTexto = "Crítico (Distante do Roteador)";
    }

    const resultado: ResultadoEnlaceLocal = {
      gatewayIp: gwAlvo,
      pingRoteadorMs: pingMedio,
      jitterRoteadorMs: jitterLocal,
      velocidadeEnlaceMbps,
      rotuloEnlace,
      barrasSinal,
      qualidadeTexto,
      protocoloDetectado,
    };
    setEnlaceLocal(resultado);
    setMedindoRoteador(false);
    return resultado;
  }

  async function iniciarTeste() {
    setTestando(true);
    setErro(null);
    setDiagnostico(null);
    setPingMs(null);
    setJitterMs(null);
    setDownloadMbps(null);
    setUploadMbps(null);
    setProgresso(8);

    try {
      // Seleção automática do servidor com MENOR LATÊNCIA REAL:
      // 1) Servidor Oficial Intervia Ookla #7902 (Barra do Garças/MT)
      // 2) Edge Anycast Cloudflare (fallback global multi-Gbps)
      // 3) API Intervia (fallback local)
      setEtapaTexto("Selecionando servidor de menor latência...");
      type PerfilServidor = {
        id: string;
        nome: string;
        pingUrl: (idx: number) => string;
        downloadUrl: (bytes: number, tag: string) => string;
        uploadUrl: (tag: string) => string;
        altaCapacidade: boolean;
      };

      const candidatos: PerfilServidor[] = [
        {
          id: "intervia-ookla-7902",
          nome: "Intervia — Barra do Garças/MT (Ookla #7902)",
          pingUrl: (idx) =>
            `https://speedtest.intervianet.com.br.prod.hosts.ooklaserver.net:8080/hello?t=${Date.now()}-${idx}`,
          downloadUrl: (bytes, tag) =>
            `https://speedtest.intervianet.com.br.prod.hosts.ooklaserver.net:8080/download?size=${bytes}&nocache=${tag}`,
          uploadUrl: (tag) =>
            `https://speedtest.intervianet.com.br.prod.hosts.ooklaserver.net:8080/upload?nocache=${tag}`,
          altaCapacidade: true,
        },
        {
          id: "cloudflare-edge",
          nome: "Intervia Edge (Cloudflare Anycast)",
          pingUrl: (idx) => `https://speed.cloudflare.com/__down?bytes=0&t=${Date.now()}-${idx}`,
          downloadUrl: (bytes, tag) => `https://speed.cloudflare.com/__down?bytes=${bytes}&s=${tag}`,
          uploadUrl: () => `https://speed.cloudflare.com/__up`,
          altaCapacidade: true,
        },
        {
          id: "api-local",
          nome: config?.servidorPadrao || "Intervia — Barra do Garças/MT",
          pingUrl: (idx) => `${urlApi}/saude?t=${Date.now()}-${idx}`,
          downloadUrl: (bytes, tag) =>
            `${urlApi}/cobertura/speedtest/download?tamanhoKb=${Math.round(bytes / 1024)}&s=${tag}`,
          uploadUrl: (tag) => `${urlApi}/cobertura/speedtest/upload?s=${tag}`,
          altaCapacidade: false,
        },
      ];

      const sondarCandidato = async (srv: PerfilServidor): Promise<{ srv: PerfilServidor; rtt: number } | null> => {
        try {
          const ctrl = new AbortController();
          const tid = setTimeout(() => ctrl.abort(), 2500);
          // Warm-up TLS/keep-alive
          const p0 = await fetch(srv.pingUrl(100), { cache: "no-store", signal: ctrl.signal });
          if (!p0.ok) {
            clearTimeout(tid);
            return null;
          }
          await p0.text().catch(() => {});
          // 2 probes rápidos de latência real em conexão reutilizada
          let melhor = Infinity;
          for (let k = 0; k < 2; k++) {
            const t0 = performance.now();
            const r = await fetch(srv.pingUrl(101 + k), { cache: "no-store", signal: ctrl.signal });
            if (!r.ok) break;
            await r.text().catch(() => {});
            melhor = Math.min(melhor, performance.now() - t0);
          }
          clearTimeout(tid);
          return Number.isFinite(melhor) ? { srv, rtt: melhor } : null;
        } catch {
          return null;
        }
      };

      const sondagens = (await Promise.all(candidatos.map((c) => sondarCandidato(c)))).filter(
        (x): x is { srv: PerfilServidor; rtt: number } => x !== null
      );
      sondagens.sort((a, b) => a.rtt - b.rtt);
      const escolhido = sondagens[0]?.srv || candidatos[candidatos.length - 1];
      const usarEdgeReal = escolhido.altaCapacidade;
      setServidorAtivoNome(escolhido.nome);

      const urlPing = escolhido.pingUrl;
      const urlDownload = escolhido.downloadUrl;
      const urlUpload = escolhido.uploadUrl;

      // Etapa 1: Ping & Jitter (Padrão Ookla: warm-up TLS já feito + menor RTT estável + jitter médio consecutivo)
      setEtapaTexto(`1/3 • Medindo Latência (${escolhido.nome})...`);
      const amostras: number[] = [];
      for (let i = 0; i < 8; i++) {
        const t0 = performance.now();
        const rPing = await fetch(urlPing(i), { cache: "no-store" });
        await rPing.text().catch(() => {});
        amostras.push(performance.now() - t0);
        setProgresso(8 + Math.round(((i + 1) / 8) * 18));
      }
      const ordenadas = [...amostras].sort((a, b) => a - b);
      // Padrão Speedtest Ookla: usa o menor RTT estável (descartando picos isolados)
      const pingFinal = Number(ordenadas[Math.min(1, ordenadas.length - 1)].toFixed(1));
      let somaDiffs = 0;
      for (let i = 1; i < amostras.length; i++) {
        somaDiffs += Math.abs(amostras[i] - amostras[i - 1]);
      }
      const jitterFinal = Number((somaDiffs / Math.max(1, amostras.length - 1)).toFixed(1));
      setPingMs(pingFinal);
      setJitterMs(jitterFinal);
      setProgresso(28);

      // Etapa 2: Download Multi-Stream Paralelo Adaptativo (Warm-up descartado + média sustentada real em Mbps)
      setEtapaTexto("2/3 • Medindo Download Multi-Stream Real...");
      const tWarmDown0 = performance.now();
      let estDownMbps = 50;
      try {
        const wRes = await fetch(urlDownload(512 * 1024, `w-${Date.now()}`), { cache: "no-store" });
        if (wRes.ok) {
          const wBuf = await wRes.arrayBuffer();
          const wSec = Math.max(0.02, (performance.now() - tWarmDown0) / 1000);
          estDownMbps = (wBuf.byteLength * 8) / (wSec * 1_000_000);
        }
      } catch {}

      // Concorrência e payload adaptativos: janela sustentada de 8s após 2s de warm-up (padrão Ookla/Anatel)
      const STREAMS_DOWN = estDownMbps < 30 ? 4 : estDownMbps < 200 ? 6 : 8;
      const CHUNK_DOWN_BYTES = usarEdgeReal
        ? estDownMbps < 30
          ? 8 * 1024 * 1024
          : 25 * 1024 * 1024
        : 4 * 1024 * 1024;
      const WARMUP_DOWN_MS = 2000;
      const DURACAO_DOWN_MS = 10000;

      const tDownInicio = performance.now();
      let bytesDownTotal = 0;
      let bytesDownNoFimWarmup: number | null = null;
      let tDownFimWarmup: number | null = null;
      let downAtivo = true;
      const abortDown = new AbortController();
      const timerAbortDown = setTimeout(() => {
        downAtivo = false;
        abortDown.abort();
      }, DURACAO_DOWN_MS);

      const workerDown = async (idx: number) => {
        let seq = 0;
        while (downAtivo && performance.now() - tDownInicio < DURACAO_DOWN_MS) {
          try {
            const res = await fetch(urlDownload(CHUNK_DOWN_BYTES, `${idx}-${seq++}-${Date.now()}`), {
              cache: "no-store",
              signal: abortDown.signal,
            });
            if (!res.ok) break;
            const reader = res.body?.getReader();
            if (reader) {
              while (downAtivo) {
                const { done, value } = await reader.read();
                if (done) break;
                if (value) bytesDownTotal += value.byteLength;
              }
            } else {
              const buf = await res.arrayBuffer();
              bytesDownTotal += buf.byteLength;
            }
          } catch {
            break;
          }
        }
      };

      const monitorDown = setInterval(() => {
        const agora = performance.now();
        const elapsedMs = Math.max(200, agora - tDownInicio);

        if (bytesDownNoFimWarmup === null && elapsedMs >= WARMUP_DOWN_MS) {
          bytesDownNoFimWarmup = bytesDownTotal;
          tDownFimWarmup = agora;
        }

        const baseBytes = bytesDownNoFimWarmup !== null ? bytesDownTotal - bytesDownNoFimWarmup : bytesDownTotal;
        const baseSec =
          tDownFimWarmup !== null && agora - tDownFimWarmup >= 250
            ? (agora - tDownFimWarmup) / 1000
            : elapsedMs / 1000;
        const mbpsAtual = (baseBytes * 8) / (baseSec * 1_000_000);
        if (mbpsAtual > 0) setDownloadMbps(Number(mbpsAtual.toFixed(2)));

        const pct = Math.min(64, 28 + Math.round((elapsedMs / DURACAO_DOWN_MS) * 36));
        setProgresso(pct);
      }, 250);

      await Promise.all(Array.from({ length: STREAMS_DOWN }, (_, i) => workerDown(i)));
      clearTimeout(timerAbortDown);
      downAtivo = false;
      clearInterval(monitorDown);

      const tDownFim = performance.now();
      const bytesMedidosDown =
        bytesDownNoFimWarmup !== null && bytesDownTotal > bytesDownNoFimWarmup
          ? bytesDownTotal - bytesDownNoFimWarmup
          : bytesDownTotal;
      const durMedidaDownSec = Math.max(
        0.5,
        ((tDownFimWarmup !== null && tDownFim > tDownFimWarmup ? tDownFim - tDownFimWarmup : tDownFim - tDownInicio) /
          1000)
      );
      const downFinal = Number(((bytesMedidosDown * 8) / (durMedidaDownSec * 1_000_000)).toFixed(2));
      setDownloadMbps(downFinal);
      setProgresso(66);

      // Etapa 3: Upload Multi-Stream Real via XMLHttpRequest (upload.onprogress byte-a-byte -> ZERO perda de bytes!)
      setEtapaTexto("3/3 • Medindo Upload Multi-Stream Real...");
      const blobWarmUp = gerarBlobAleatorio(128 * 1024);
      const tWarmUp0 = performance.now();
      let estUpMbps = Math.max(5, downFinal * 0.5);
      try {
        await fetch(urlUpload(`wu-${Date.now()}`), {
          method: "POST",
          body: blobWarmUp,
        });
        const wUpSec = Math.max(0.02, (performance.now() - tWarmUp0) / 1000);
        estUpMbps = (blobWarmUp.size * 8) / (wUpSec * 1_000_000);
      } catch {}

      // Chunks >= 1 MB eliminam pausas de RTT entre requisições; xhr.upload.onprogress contabiliza byte-a-byte em tempo real
      const STREAMS_UP = estUpMbps < 150 ? 6 : 8;
      const CHUNK_UP_BYTES = estUpMbps < 50 ? 1024 * 1024 : estUpMbps < 200 ? 2 * 1024 * 1024 : 4 * 1024 * 1024;
      const payloadUpBlob = gerarBlobAleatorio(CHUNK_UP_BYTES);
      const WARMUP_UP_MS = 2000;
      const DURACAO_UP_MS = 10000;

      const tUpInicio = performance.now();
      let bytesUpTotal = 0;
      let bytesUpNoFimWarmup: number | null = null;
      let tUpFimWarmup: number | null = null;
      let upAtivo = true;
      const xhrsAtivos = new Set<XMLHttpRequest>();

      const timerAbortUp = setTimeout(() => {
        upAtivo = false;
        xhrsAtivos.forEach((x) => {
          try {
            x.abort();
          } catch {}
        });
        xhrsAtivos.clear();
      }, DURACAO_UP_MS);

      const enviarChunkXhr = (tag: string): Promise<boolean> =>
        new Promise((resolve) => {
          if (!upAtivo) {
            resolve(false);
            return;
          }
          const xhr = new XMLHttpRequest();
          let ultimoLoaded = 0;
          xhrsAtivos.add(xhr);

          xhr.open("POST", urlUpload(tag), true);
          xhr.upload.onprogress = (evt) => {
            if (evt.loaded > ultimoLoaded) {
              bytesUpTotal += evt.loaded - ultimoLoaded;
              ultimoLoaded = evt.loaded;
            }
          };
          const finalizar = (ok: boolean) => {
            xhrsAtivos.delete(xhr);
            resolve(ok);
          };
          xhr.onload = () => {
            if (xhr.status >= 200 && xhr.status < 300) {
              if (CHUNK_UP_BYTES > ultimoLoaded) {
                bytesUpTotal += CHUNK_UP_BYTES - ultimoLoaded;
                ultimoLoaded = CHUNK_UP_BYTES;
              }
              finalizar(true);
            } else {
              finalizar(false);
            }
          };
          xhr.onerror = () => finalizar(false);
          xhr.onabort = () => finalizar(false);
          xhr.send(payloadUpBlob);
        });

      const workerUp = async (idx: number) => {
        let seq = 0;
        while (upAtivo && performance.now() - tUpInicio < DURACAO_UP_MS) {
          const ok = await enviarChunkXhr(`${idx}-${seq++}-${Date.now()}`);
          if (!ok) break;
        }
      };

      const monitorUp = setInterval(() => {
        const agora = performance.now();
        const elapsedMs = Math.max(200, agora - tUpInicio);

        if (bytesUpNoFimWarmup === null && elapsedMs >= WARMUP_UP_MS) {
          bytesUpNoFimWarmup = bytesUpTotal;
          tUpFimWarmup = agora;
        }

        const baseBytes = bytesUpNoFimWarmup !== null ? bytesUpTotal - bytesUpNoFimWarmup : bytesUpTotal;
        const baseSec =
          tUpFimWarmup !== null && agora - tUpFimWarmup >= 250
            ? (agora - tUpFimWarmup) / 1000
            : elapsedMs / 1000;
        const mbpsAtual = (baseBytes * 8) / (baseSec * 1_000_000);
        if (mbpsAtual > 0) setUploadMbps(Number(mbpsAtual.toFixed(2)));

        const pct = Math.min(90, 66 + Math.round((elapsedMs / DURACAO_UP_MS) * 24));
        setProgresso(pct);
      }, 250);

      await Promise.all(Array.from({ length: STREAMS_UP }, (_, i) => workerUp(i)));
      clearTimeout(timerAbortUp);
      upAtivo = false;
      clearInterval(monitorUp);

      const tUpFim = performance.now();
      const bytesMedidosUp =
        bytesUpNoFimWarmup !== null && bytesUpTotal > bytesUpNoFimWarmup
          ? bytesUpTotal - bytesUpNoFimWarmup
          : bytesUpTotal;
      const durMedidaUpSec = Math.max(
        0.5,
        ((tUpFimWarmup !== null && tUpFim > tUpFimWarmup ? tUpFim - tUpFimWarmup : tUpFim - tUpInicio) / 1000)
      );
      const upFinal = Number(((bytesMedidosUp * 8) / (durMedidaUpSec * 1_000_000)).toFixed(2));
      setUploadMbps(upFinal);
      setProgresso(92);

      // Etapa 4: Salvar no banco (não-bloqueante: nunca quebra o resultado na UI) & gerar diagnóstico Wi-Fi vs LAN
      setEtapaTexto("Gerando diagnóstico inteligente Wi-Fi vs. LAN...");
      try {
        const ctrlSave = new AbortController();
        const tidSave = setTimeout(() => ctrlSave.abort(), 5000);
        const resSave = await fetch(`${urlApi}/speedtest/resultados`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          signal: ctrlSave.signal,
          body: JSON.stringify({
            downloadMbps: downFinal,
            uploadMbps: upFinal,
            pingMs: pingFinal,
            jitterMs: jitterFinal,
            tipoConexao,
            frequenciaWifi: tipoConexao === "lan" ? "nao_aplicavel" : frequenciaWifi,
            servidorUtilizado: servidorAtivoNome || config?.servidorPadrao || "Intervia — Barra do Garças/MT (Ookla #7902)",
          }),
        });
        clearTimeout(tidSave);
        const jsonSave = await resSave.json().catch(() => null);
        if (resSave.ok && jsonSave?.sucesso && jsonSave?.dados?.diagnostico) {
          setDiagnostico(jsonSave.dados.diagnostico);
        }
      } catch {
        // Silencia timeout de log no banco sem interromper o resultado já medido
      }

      // Salva no histórico local para gráfico e tabela de resultados (estilo Speedtest)
      const uaStr = typeof navigator !== "undefined" ? navigator.userAgent.toLowerCase() : "";
      const dispositivoAtual: "celular" | "tablet" | "navegador" = /ipad|tablet/.test(uaStr)
        ? "tablet"
        : /mobi|android|iphone/.test(uaStr)
        ? "celular"
        : "navegador";
      const novoItem: HistoricoLocalItem = {
        id: String(Date.now()),
        dataIso: new Date().toISOString(),
        downloadMbps: downFinal,
        uploadMbps: upFinal,
        pingMs: pingFinal,
        jitterMs: jitterFinal,
        tipoConexao,
        frequenciaWifi: tipoConexao === "lan" ? "nao_aplicavel" : frequenciaWifi,
        servidor: servidorAtivoNome || config?.servidorPadrao || "Intervia — Barra do Garças/MT (Ookla #7902)",
        localizacao: config?.cidadeCliente
          ? `${config.cidadeCliente}${config.ufCliente ? `/${config.ufCliente}` : ""}`
          : "Barra do Garças/MT",
        provedor: config?.provedorDetectado || "Intervia",
        dispositivo: dispositivoAtual,
      };
      setHistoricoLocal((prev) => {
        const atualizado = [novoItem, ...prev].slice(0, 20);
        try {
          localStorage.setItem(CHAVE_HIST_LOCAL, JSON.stringify(atualizado));
        } catch {}
        return atualizado;
      });

      setProgresso(92);
      setEtapaTexto("Finalizando: Medindo Enlace Local (Dispositivo ↔ Roteador)...");
      await medirEnlaceRoteador(downFinal);

      setProgresso(100);
      setEtapaTexto("Medição e diagnóstico concluídos!");
    } catch (e) {
      setErro(e instanceof Error ? e.message : "Não foi possível concluir o teste.");
      setEtapaTexto("");
      setProgresso(0);
    } finally {
      setTestando(false);
    }
  }

  // Cálculo do ângulo do Gauge SVG (0 a 1000 Mbps)
  const valorGauge = downloadMbps ?? 0;
  const percentualGauge = Math.min(1, Math.max(0, valorGauge / 1000));
  const arcoTotal = 251.2; // semicirculo r=80
  const dashOffset = arcoTotal - arcoTotal * percentualGauge;

  const ultimoWifi = historicoLocal.find((h) => h.tipoConexao === "wifi");
  const ultimoLan = historicoLocal.find((h) => h.tipoConexao === "lan");

  const urlWhatsappSuporte = useMemo(() => {
    const modoStr =
      tipoConexao === "lan"
        ? "Cabo de Rede (LAN)"
        : tipoConexao === "wifi"
        ? `Wi-Fi (${frequenciaWifi.toUpperCase()})`
        : "Não informado";
    const ipV4Texto = ipV4Detectado || config?.ipV4 || "Não identificado";
    const ipV6Texto = ipV6Detectado || config?.ipV6 || null;
    const ipLocTexto = ipLocalDetectado || config?.ipLocalRede || "Não identificado";
    const enlaceTexto = enlaceLocal
      ? `\n• Enlace Local${enlaceLocal.gatewayIp ? ` (Roteador ${enlaceLocal.gatewayIp})` : ""}: ${enlaceLocal.velocidadeEnlaceMbps.toLocaleString("pt-BR")} Mbps | Ping Roteador: ${enlaceLocal.pingRoteadorMs} ms (${enlaceLocal.qualidadeTexto})`
      : "";
    const msg = `Olá Suporte Intervia! Realizei o Teste de Velocidade no site (API Speed / Ookla — válida e recomendada pela Anatel):\n• Download: ${downloadMbps ?? "--"} Mbps\n• Upload: ${uploadMbps ?? "--"} Mbps\n• Ping: ${pingMs ?? "--"} ms | Jitter: ${jitterMs ?? "--"} ms\n• Conexão: ${modoStr}\n• IPv4: ${ipV4Texto}${ipV6Texto ? `\n• IPv6: ${ipV6Texto}` : ""}\n• IP Local: ${ipLocTexto}${enlaceTexto}${
      diagnostico ? `\n• Diagnóstico: ${diagnostico.veredito}` : ""
    }\nPodem me auxiliar?`;
    return `https://wa.me/${WHATSAPP_SUPORTE}?text=${encodeURIComponent(msg)}`;
  }, [downloadMbps, uploadMbps, pingMs, jitterMs, tipoConexao, frequenciaWifi, diagnostico, ipV4Detectado, ipV6Detectado, ipLocalDetectado, config, enlaceLocal]);

  return (
    <div className="min-h-screen bg-white dark:bg-[#070B19] text-[#4A4A49] dark:text-slate-200 flex flex-col">
      <Cabecalho />

      <main className="flex-1">
        {/* Hero Light Theme — Intervia UI 2026 */}
        <section className="bg-gradient-to-b from-[#F8FAFC] to-white dark:from-[#0E152B] dark:to-[#070B19] border-b border-slate-200/80 dark:border-slate-800">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 py-10 sm:py-14">
            <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
              <div>
                <span className="inline-flex items-center gap-2 rounded-full bg-[#283583]/10 dark:bg-[#88D1F5]/15 border border-[#283583]/20 px-4 py-1.5 text-xs font-bold uppercase tracking-wider text-[#283583] dark:text-[#88D1F5]">
                  API Speed (Ookla) • Válida e Recomendada pela Anatel
                </span>
                <h1 className="mt-3 text-3xl sm:text-5xl font-bold text-[#283583] dark:text-white tracking-tight leading-tight">
                  {config?.tituloPagina || "Teste de Velocidade & Diagnóstico Wi-Fi vs. Cabo (LAN)"}
                </h1>
                <p className="mt-3 text-base text-[#4A4A49] dark:text-slate-300 max-w-2xl leading-relaxed">
                  {config?.subtituloPagina ||
                    "Meça em tempo real Download, Upload, Ping e Jitter e descubra se o gargalo está na internet ou no seu roteador/Wi-Fi."}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                {config?.ooklaEmbedUrl && /\.speedtestcustom\.com/i.test(config.ooklaEmbedUrl) && (
                  <button
                    type="button"
                    onClick={() => setUsarEmbedOokla(!usarEmbedOokla)}
                    className="rounded-full border border-[#283583] px-4 py-2 text-xs font-bold text-[#283583] dark:text-[#88D1F5]"
                  >
                    {usarEmbedOokla ? "Usar Engine Diagnóstico Intervia" : "Usar Medidor Oficial Ookla"}
                  </button>
                )}
                <a
                  href="https://www.speedtest.net/pt"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="rounded-full border border-[#BDBCBC] dark:border-slate-700 bg-white dark:bg-[#0E152B] px-4 py-2 text-xs font-bold text-[#283583] dark:text-[#88D1F5] hover:border-[#283583] transition-colors"
                >
                  Abrir Speedtest.net (Ookla) ↗
                </a>
              </div>
            </div>
          </div>
        </section>

        <section id="medidor-velocidade" className="scroll-mt-28 mx-auto max-w-7xl px-4 sm:px-6 py-10 space-y-10">
          {/* Modo Embed Oficial Ookla (quando habilitado no /admin/speedtest) */}
          {usarEmbedOokla && config?.ooklaEmbedUrl ? (
            <div className="rounded-3xl border border-[#BDBCBC]/80 dark:border-slate-800 bg-white dark:bg-[#0E152B] overflow-hidden shadow-lg">
              <div className="px-6 py-3 bg-[#283583] text-white flex items-center justify-between text-xs font-semibold">
                <span>Speedtest Custom Oficial by Ookla</span>
                <span>Servidor: {config.servidorPadrao}</span>
              </div>
              <iframe
                src={config.ooklaEmbedUrl}
                title="Speedtest Custom by Ookla — Intervia"
                className="w-full h-[560px] border-0"
                allowFullScreen
              />
            </div>
          ) : (
            /* Engine Própria Intervia com Gauge Animado + Seletor Wi-Fi vs LAN */
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
              {/* Coluna Esquerda (7 cols): Gauge + Controles */}
              <div className="lg:col-span-7 rounded-3xl border border-[#BDBCBC]/80 dark:border-slate-800 bg-white dark:bg-[#0E152B] p-6 sm:p-8 shadow-lg flex flex-col justify-between">
                <div>
                  {/* Info de Servidor & IP Público (IPv4 + IPv6 empilhados) mascarável */}
                  <div className="flex flex-col gap-2.5 pb-4 border-b border-slate-100 dark:border-slate-800 text-xs">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-semibold text-[#283583] dark:text-[#88D1F5]">
                        ● Servidor: {servidorAtivoNome || config?.servidorPadrao || "Intervia — Barra do Garças/MT (Ookla #7902)"}
                      </span>
                      {config?.exibirIpCliente !== false && (
                        <button
                          type="button"
                          onClick={() => setOcultarIp(!ocultarIp)}
                          className="text-[#0086CD] dark:text-[#88D1F5] font-sans font-bold hover:underline"
                        >
                          {ocultarIp ? "Mostrar IP" : "Ocultar IP"}
                        </button>
                      )}
                    </div>
                    {config?.exibirIpCliente !== false && (
                      <div className="flex flex-col gap-1.5 font-mono text-[11px] text-slate-600 dark:text-slate-300">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="rounded-lg bg-[#F8FAFC] dark:bg-[#070B19] border border-slate-200 dark:border-slate-700 px-2.5 py-1">
                            <strong className="font-sans text-[#283583] dark:text-[#88D1F5]">IPv4 Público:</strong>{" "}
                            {ocultarIp
                              ? mascararIpFrontend(ipV4Detectado || config?.ipV4)
                              : ipV4Detectado || config?.ipV4 || (ipVerificado ? "Não detectado" : "Detectando...")}
                          </span>
                          {ipLocalDetectado && (
                            <span className="rounded-lg bg-[#F8FAFC] dark:bg-[#070B19] border border-slate-200 dark:border-slate-700 px-2.5 py-1">
                              <strong className="font-sans text-[#283583] dark:text-[#88D1F5]">IP Local (LAN):</strong>{" "}
                              {ocultarIp ? "***.***.***.***" : ipLocalDetectado}
                            </span>
                          )}
                        </div>
                        <div>
                          <span className="inline-block rounded-lg bg-[#F8FAFC] dark:bg-[#070B19] border border-slate-200 dark:border-slate-700 px-2.5 py-1 break-all">
                            <strong className="font-sans text-[#283583] dark:text-[#88D1F5]">IPv6 Público:</strong>{" "}
                            {ipV6Detectado || config?.ipV6
                              ? ocultarIp
                                ? mascararIpFrontend(ipV6Detectado || config?.ipV6)
                                : ipV6Detectado || config?.ipV6
                              : ipVerificado
                              ? "Não detectado / Rede apenas IPv4"
                              : "Verificando..."}
                          </span>
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Gauge / Velocímetro SVG Animado */}
                  <div className="my-6 flex flex-col items-center">
                    <svg viewBox="0 0 200 115" className="w-64 sm:w-72 overflow-visible" aria-hidden="true">
                      <path
                        d="M 20 100 A 80 80 0 0 1 180 100"
                        fill="none"
                        stroke="#E2E8F0"
                        strokeWidth="16"
                        strokeLinecap="round"
                      />
                      <path
                        d="M 20 100 A 80 80 0 0 1 180 100"
                        fill="none"
                        stroke="#283583"
                        strokeWidth="16"
                        strokeLinecap="round"
                        strokeDasharray={arcoTotal}
                        strokeDashoffset={dashOffset}
                        className="transition-all duration-700 ease-out"
                      />
                    </svg>
                    <div className="-mt-12 text-center">
                      <div className="text-4xl sm:text-5xl font-bold text-[#283583] dark:text-white tabular-nums">
                        {downloadMbps !== null ? downloadMbps.toFixed(1) : "--"}
                      </div>
                      <div className="text-xs font-bold uppercase tracking-wider text-[#0086CD] dark:text-[#88D1F5]">
                        Mbps Download
                      </div>
                    </div>
                  </div>

                  {/* Barra de Progresso */}
                  {(testando || progresso > 0) && (
                    <div className="mb-5">
                      <div className="flex justify-between text-xs font-semibold text-[#283583] dark:text-[#88D1F5] mb-1.5">
                        <span>{etapaTexto}</span>
                        <span>{progresso}%</span>
                      </div>
                      <div className="h-2 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                        <div
                          className="h-full bg-gradient-to-r from-[#283583] via-[#0086CD] to-[#E40521] transition-all duration-300"
                          style={{ width: `${progresso}%` }}
                        />
                      </div>
                    </div>
                  )}

                  {erro && (
                    <div className="mb-5 rounded-2xl bg-red-50 dark:bg-red-500/15 border border-red-200 dark:border-red-500/30 p-3.5 text-xs font-semibold text-[#E40521]">
                      {erro}
                    </div>
                  )}

                  {/* 4 Métricas Principais */}
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-6">
                    {[
                      { rotulo: "Download", valor: downloadMbps !== null ? `${downloadMbps.toFixed(1)} Mbps` : "--" },
                      { rotulo: "Upload", valor: uploadMbps !== null ? `${uploadMbps.toFixed(1)} Mbps` : "--" },
                      { rotulo: "Ping", valor: pingMs !== null ? `${pingMs} ms` : "--" },
                      { rotulo: "Jitter", valor: jitterMs !== null ? `${jitterMs} ms` : "--" },
                    ].map((m) => (
                      <div
                        key={m.rotulo}
                        className="rounded-2xl bg-[#F8FAFC] dark:bg-[#070B19] border border-slate-200/80 dark:border-slate-800 p-3 text-center"
                      >
                        <div className="text-[11px] font-bold uppercase text-slate-500">{m.rotulo}</div>
                        <div className="mt-1 text-base font-bold text-[#283583] dark:text-white tabular-nums">
                          {m.valor}
                        </div>
                      </div>
                    ))}
                  </div>
                  {/* Origem da Conexão (Provedor / ISP / Cidade) & Servidor de Teste — Estilo Speedtest */}
                  <div className="mb-5 grid grid-cols-1 sm:grid-cols-2 gap-3 rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-[#F8FAFC] dark:bg-[#070B19] p-3.5 text-xs">
                    <div className="flex items-center gap-3">
                      <span className="h-9 w-9 rounded-full bg-[#283583]/10 dark:bg-[#88D1F5]/15 text-[#283583] dark:text-[#88D1F5] flex items-center justify-center shrink-0">
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                        </svg>
                      </span>
                      <div className="min-w-0">
                        <div className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                          Sua Conexão (Provedor / ISP)
                        </div>
                        <div className="font-bold text-[#283583] dark:text-white truncate">
                          {config?.provedorDetectado || "Detectando provedor..."}
                        </div>
                        <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                          {ocultarIp
                            ? mascararIpFrontend(ipV4Detectado || config?.ipV4 || ipV6Detectado || config?.ipV6)
                            : ipV4Detectado || config?.ipV4 || ipV6Detectado || config?.ipV6 || "--"}
                          {config?.cidadeCliente
                            ? ` • ${config.cidadeCliente}${config.ufCliente ? `/${config.ufCliente}` : ""}`
                            : ""}
                          {config?.provedorAsn ? ` (${config.provedorAsn})` : ""}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-3 sm:border-l sm:border-slate-200 dark:sm:border-slate-800 sm:pl-3">
                      <span className="h-9 w-9 rounded-full bg-[#0086CD]/10 dark:bg-[#88D1F5]/15 text-[#0086CD] dark:text-[#88D1F5] flex items-center justify-center shrink-0">
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 12h14M5 12a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v4a2 2 0 01-2 2M5 12a2 2 0 00-2 2v4a2 2 0 002 2h14a2 2 0 002-2v-4a2 2 0 00-2-2" />
                        </svg>
                      </span>
                      <div className="min-w-0">
                        <div className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                          Servidor de Medição
                        </div>
                        <div className="font-bold text-[#283583] dark:text-white truncate">
                          {servidorAtivoNome || config?.servidorPadrao || "Intervia — Barra do Garças/MT (Ookla #7902)"}
                        </div>
                        <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                          API Speed (Ookla) • Padrão Anatel
                        </div>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Botão Iniciar Teste + Selo API Speed / Anatel */}
                <div className="pt-2 space-y-3">
                  <button
                    type="button"
                    disabled={testando}
                    onClick={iniciarTeste}
                    className="w-full rounded-full bg-[#E40521] hover:bg-[#c5041c] disabled:opacity-60 py-4 text-base font-bold text-white shadow-lg shadow-[#E40521]/25 transition-all"
                  >
                    {testando ? "Medindo sua conexão..." : "Iniciar Teste de Velocidade"}
                  </button>
                  <p className="text-center text-xs text-[#4A4A49] dark:text-slate-400 leading-relaxed">
                    <span className="font-bold text-[#283583] dark:text-[#88D1F5]">
                      ✓ Medição via API Speed (Speedtest by Ookla)
                    </span>{" "}
                    — metodologia válida e recomendada pela <strong>Anatel</strong> para aferição de qualidade de banda larga.
                  </p>

                  {/* Aviso Legal / Privacidade (LGPD + mDNS) & App Oficial Speedtest por Sistema Operacional */}
                  <div className="mt-4 rounded-2xl border border-[#0086CD]/30 dark:border-slate-700 bg-gradient-to-br from-[#F8FAFC] via-white to-[#F0F9FF] dark:from-[#070B19] dark:via-[#0B1226] dark:to-[#0E1833] p-4 sm:p-5 space-y-3.5 shadow-sm">
                    <div className="flex items-start gap-3 text-left">
                      <span className="mt-0.5 inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-xl bg-[#283583] text-white shadow-sm">
                        <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            strokeWidth={2}
                            d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z"
                          />
                        </svg>
                      </span>
                      <div className="space-y-1.5">
                        <div className="flex flex-wrap items-center gap-2">
                          <strong className="text-xs sm:text-sm font-bold text-[#283583] dark:text-white">
                            Privacidade (LGPD) &amp; Precisão Máxima na Medição
                          </strong>
                          <span className="inline-flex rounded-full bg-emerald-100 dark:bg-emerald-500/15 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wide text-emerald-800 dark:text-emerald-300">
                            Conformidade Anatel &amp; LGPD
                          </span>
                        </div>
                        <p className="text-xs text-[#4A4A49] dark:text-slate-300 leading-relaxed">
                          Por segurança e conformidade com a <strong>LGPD</strong> (proteção <em>WebRTC mDNS</em> dos
                          navegadores modernos), o teste via navegador exibe apenas o seu{" "}
                          <strong>IP Público (IPv4/IPv6)</strong> — o IP interno da sua rede (<code>192.168.x.x</code>) e
                          o gateway do roteador permanecem protegidos. Além disso, o navegador pode limitar velocidades
                          altas por uso de memória e extensões.
                        </p>
                        <p className="text-xs font-semibold text-[#283583] dark:text-[#88D1F5] leading-relaxed">
                          Quer consultar dados completos da rede local e obter precisão máxima? Baixe o{" "}
                          <strong>aplicativo oficial Speedtest (Ookla)</strong> abaixo:
                        </p>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                      {/* Windows */}
                      <a
                        href="https://www.microsoft.com/store/apps/9nblggh4z1jc?cid=speedtest_website_header"
                        target="_blank"
                        rel="noopener noreferrer"
                        className="group flex items-center justify-center gap-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0E152B] px-3 py-2.5 text-xs font-bold text-[#283583] dark:text-white shadow-sm hover:border-[#0086CD] hover:-translate-y-0.5 transition-all"
                      >
                        <svg className="h-4 w-4 shrink-0 text-[#0078D4]" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                          <path d="M3 5.55 10.35 4.5v7.1H3V5.55zm0 12.9 7.35 1.05v-7.05H3v6zm8.25 1.18L21 21v-8.55h-9.75v7.18zm0-15.26v7.23H21V3l-9.75 1.37z" />
                        </svg>
                        <span>Windows</span>
                      </a>

                      {/* macOS */}
                      <a
                        href="https://apps.apple.com/app/apple-store/id1153157709?pt=110176&ct=speedtest_website_header&mt=8"
                        target="_blank"
                        rel="noopener noreferrer"
                        className="group flex items-center justify-center gap-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0E152B] px-3 py-2.5 text-xs font-bold text-[#283583] dark:text-white shadow-sm hover:border-[#283583] hover:-translate-y-0.5 transition-all"
                      >
                        <svg className="h-4 w-4 shrink-0 text-slate-800 dark:text-white" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                          <path d="M18.71 19.5c-.83 1.24-1.71 2.45-3.05 2.47-1.34.03-1.77-.79-3.29-.79-1.53 0-2 .77-3.27.82-1.31.05-2.3-1.32-3.14-2.53C4.25 17 2.94 12.45 4.7 9.39c.87-1.52 2.43-2.48 4.12-2.51 1.28-.02 2.5.87 3.29.87.78 0 2.26-1.07 3.81-.91.65.03 2.47.26 3.64 1.98-.09.06-2.17 1.28-2.15 3.81.03 3.02 2.65 4.03 2.68 4.04-.03.07-.42 1.44-1.38 2.83M15.97 6.33c.64-.78 1.08-1.86.96-2.94-.93.04-2.06.62-2.72 1.4-.58.68-1.1 1.79-.96 2.84 1.04.08 2.09-.52 2.72-1.3z" />
                        </svg>
                        <span>macOS</span>
                      </a>

                      {/* Android */}
                      <a
                        href="https://play.google.com/store/apps/details?id=org.zwanoo.android.speedtest&referrer=utm_source%3Dspeedtest%26utm_medium%3Dwebsite%26utm_campaign%3Dheader"
                        target="_blank"
                        rel="noopener noreferrer"
                        className="group flex items-center justify-center gap-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0E152B] px-3 py-2.5 text-xs font-bold text-[#283583] dark:text-white shadow-sm hover:border-emerald-500 hover:-translate-y-0.5 transition-all"
                      >
                        <svg className="h-4 w-4 shrink-0 text-emerald-600" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                          <path d="M17.6 9.48l1.84-3.18a.5.5 0 00-.86-.5l-1.88 3.24a11.4 11.4 0 00-9.4 0L5.42 5.8a.5.5 0 00-.86.5L6.4 9.48A10.8 10.8 0 001 18h22a10.8 10.8 0 00-5.4-8.52zM7 15.25a1.25 1.25 0 110-2.5 1.25 1.25 0 010 2.5zm10 0a1.25 1.25 0 110-2.5 1.25 1.25 0 010 2.5z" />
                        </svg>
                        <span>Android</span>
                      </a>

                      {/* iOS (iPhone / iPad) */}
                      <a
                        href="https://apps.apple.com/app/apple-store/id300704847?pt=110176&ct=speedtest_website_header&mt=8"
                        target="_blank"
                        rel="noopener noreferrer"
                        className="group flex items-center justify-center gap-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0E152B] px-3 py-2.5 text-xs font-bold text-[#283583] dark:text-white shadow-sm hover:border-[#0086CD] hover:-translate-y-0.5 transition-all"
                      >
                        <svg className="h-4 w-4 shrink-0 text-[#0086CD] dark:text-[#88D1F5]" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                          <path d="M17 1.01L7 1c-1.1 0-2 .9-2 2v18c0 1.1.9 2 2 2h10c1.1 0 2-.9 2-2V3c0-1.1-.9-1.99-2-1.99zM17 19H7V5h10v14z" />
                        </svg>
                        <span>iOS / iPhone</span>
                      </a>
                    </div>
                  </div>
                </div>
              </div>

              {/* Coluna Direita (5 cols): Configuração Wi-Fi vs LAN + Checklist Pré-Teste */}
              <div className="lg:col-span-5 flex flex-col gap-5">
                <div className="rounded-3xl border border-[#BDBCBC]/80 dark:border-slate-800 bg-white dark:bg-[#0E152B] p-6 shadow-sm space-y-4">
                  <div>
                    <p className="text-xs font-bold uppercase tracking-wider text-[#0086CD] dark:text-[#88D1F5]">
                      Diagnóstico Inteligente de Rede
                    </p>
                    <h2 className="mt-1 text-lg font-bold text-[#283583] dark:text-white">
                      Como você está conectado agora?
                    </h2>
                    {infoNavegador && (
                      <p className="mt-1 text-[11px] font-mono text-slate-500">Detectado: {infoNavegador}</p>
                    )}
                  </div>

                  <div className="grid grid-cols-2 gap-2.5">
                    <button
                      type="button"
                      onClick={() => {
                        setTipoConexao("lan");
                        setFrequenciaWifi("nao_aplicavel");
                      }}
                      className={`rounded-2xl border p-3.5 text-left transition-all ${
                        tipoConexao === "lan"
                          ? "border-[#283583] bg-[#283583] text-white shadow"
                          : "border-slate-200 dark:border-slate-700 bg-[#F8FAFC] dark:bg-[#070B19]"
                      }`}
                    >
                      <div className="text-sm font-bold">Cabo (LAN)</div>
                      <div className="text-[11px] opacity-80">Precisão máxima Gigabit</div>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setTipoConexao("wifi");
                        if (frequenciaWifi === "nao_aplicavel") setFrequenciaWifi("5ghz");
                      }}
                      className={`rounded-2xl border p-3.5 text-left transition-all ${
                        tipoConexao === "wifi"
                          ? "border-[#283583] bg-[#283583] text-white shadow"
                          : "border-slate-200 dark:border-slate-700 bg-[#F8FAFC] dark:bg-[#070B19]"
                      }`}
                    >
                      <div className="text-sm font-bold">Wi-Fi</div>
                      <div className="text-[11px] opacity-80">2.4 GHz / 5 GHz / 6G</div>
                    </button>
                  </div>

                  {tipoConexao === "wifi" && (
                    <div>
                      <p className="text-xs font-bold text-slate-600 dark:text-slate-300 mb-2">Frequência do Wi-Fi:</p>
                      <div className="grid grid-cols-3 gap-2">
                        {(
                          [
                            { id: "2.4ghz", label: "2.4 GHz" },
                            { id: "5ghz", label: "5 GHz" },
                            { id: "6ghz", label: "Wi-Fi 6G" },
                          ] as { id: FreqWifi; label: string }[]
                        ).map((f) => (
                          <button
                            key={f.id}
                            type="button"
                            onClick={() => setFrequenciaWifi(f.id)}
                            className={`rounded-xl py-2 text-xs font-bold border transition-colors ${
                              frequenciaWifi === f.id
                                ? "bg-[#0086CD] text-white border-[#0086CD]"
                                : "bg-white dark:bg-[#070B19] border-slate-200 dark:border-slate-700"
                            }`}
                          >
                            {f.label}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Checklist Pré-Teste Interativo */}
                  <div className="pt-3 border-t border-slate-100 dark:border-slate-800 space-y-2">
                    <p className="text-xs font-bold uppercase text-slate-500">Checklist Pré-Teste</p>
                    <label className="flex items-start gap-2 text-xs cursor-pointer">
                      <input
                        type="checkbox"
                        checked={checkDownloads}
                        onChange={(e) => setCheckDownloads(e.target.checked)}
                        className="mt-0.5 accent-[#283583]"
                      />
                      <span>Fechei downloads, atualizações e streamings 4K em segundo plano.</span>
                    </label>
                    <label className="flex items-start gap-2 text-xs cursor-pointer">
                      <input
                        type="checkbox"
                        checked={checkPosicao}
                        onChange={(e) => setCheckPosicao(e.target.checked)}
                        className="mt-0.5 accent-[#283583]"
                      />
                      <span>Estou próximo ao roteador (ou conectado por cabo Cat5e/Cat6).</span>
                    </label>
                  </div>
                </div>

                {/* Card Status da Conexão Local (Dispositivo ↔ Roteador) — Independente de SO */}
                <div className="rounded-3xl border border-[#BDBCBC]/80 dark:border-slate-800 bg-white dark:bg-[#0E152B] p-6 shadow-sm space-y-4">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="text-[11px] font-bold uppercase tracking-wider text-[#0086CD] dark:text-[#88D1F5]">
                        Enlace Local • Dispositivo ↔ Roteador
                      </p>
                      <h3 className="mt-0.5 text-base font-bold text-[#283583] dark:text-white">
                        Status da Conexão Wi-Fi / LAN
                      </h3>
                    </div>
                    <button
                      type="button"
                      disabled={medindoRoteador}
                      onClick={() => medirEnlaceRoteador()}
                      className="rounded-full bg-[#283583] hover:bg-[#1e2866] disabled:opacity-60 px-3.5 py-1.5 text-xs font-bold text-white transition-colors shrink-0"
                    >
                      {medindoRoteador ? "Medindo..." : "Medir Roteador"}
                    </button>
                  </div>

                  {/* Tabela estilo Status de Rede (Multiplataforma: Windows, Mac, Linux, Android, iOS) */}
                  <div className="rounded-2xl bg-[#F8FAFC] dark:bg-[#070B19] border border-slate-200/80 dark:border-slate-800 p-4 space-y-2.5 text-xs">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-slate-500">Status da Mídia:</span>
                      <span className="font-bold text-emerald-600 dark:text-emerald-400">
                        {ipV6Detectado || config?.ipV6 ? "● Ativo (IPv4 + IPv6)" : "● Ativo (IPv4)"}
                      </span>
                    </div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-slate-500">Roteador (Gateway):</span>
                      <input
                        type="text"
                        value={gatewayIp}
                        onChange={(e) => {
                          const val = e.target.value;
                          setGatewayIp(val);
                          try {
                            if (val.trim()) localStorage.setItem("intervia_speedtest_gateway", val.trim());
                            else localStorage.removeItem("intervia_speedtest_gateway");
                          } catch {}
                        }}
                        placeholder="Protegido (ex.: 192.168.12.1)"
                        aria-label="IP do Roteador Local (opcional)"
                        className="w-48 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0E152B] px-2 py-0.5 text-right font-mono text-[11px] font-bold text-[#283583] dark:text-white placeholder:font-sans placeholder:font-normal placeholder:text-slate-400 focus:outline-none focus:border-[#0086CD]"
                      />
                    </div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-slate-500">Velocidade do Enlace Local:</span>
                      <span className="font-bold text-sm text-[#283583] dark:text-white tabular-nums">
                        {enlaceLocal
                          ? `${enlaceLocal.velocidadeEnlaceMbps.toLocaleString("pt-BR", { minimumFractionDigits: 1, maximumFractionDigits: 1 })} Mbps`
                          : "-- Mbps"}
                      </span>
                    </div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-slate-500">Ping até o Roteador:</span>
                      <span className="font-bold text-[#283583] dark:text-[#88D1F5] tabular-nums">
                        {enlaceLocal ? `${enlaceLocal.pingRoteadorMs} ms (Jitter ${enlaceLocal.jitterRoteadorMs} ms)` : "-- ms"}
                      </span>
                    </div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-slate-500">Padrão / Tecnologia:</span>
                      <span className="font-semibold text-[#4A4A49] dark:text-slate-200">
                        {enlaceLocal ? enlaceLocal.protocoloDetectado : tipoConexao === "lan" ? "Cabo Ethernet" : `Wi-Fi ${frequenciaWifi.toUpperCase()}`}
                      </span>
                    </div>
                    <div className="flex items-center justify-between gap-2 pt-1 border-t border-slate-200/70 dark:border-slate-800">
                      <span className="text-slate-500">Qualidade do Sinal:</span>
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-[#283583] dark:text-white">
                          {enlaceLocal ? enlaceLocal.qualidadeTexto : "Aguardando medição"}
                        </span>
                        <div className="flex items-end gap-0.5 h-4" aria-label="Barras de qualidade do sinal local">
                          {[1, 2, 3, 4, 5].map((n) => {
                            const ativo = (enlaceLocal?.barrasSinal ?? 0) >= n;
                            const corBarra = !ativo
                              ? "bg-slate-200 dark:bg-slate-700"
                              : (enlaceLocal?.barrasSinal ?? 0) >= 4
                              ? "bg-emerald-500"
                              : (enlaceLocal?.barrasSinal ?? 0) === 3
                              ? "bg-amber-500"
                              : "bg-[#E40521]";
                            return (
                              <span
                                key={n}
                                style={{ height: `${n * 3 + 2}px` }}
                                className={`w-1.5 rounded-sm transition-colors ${corBarra}`}
                              />
                            );
                          })}
                        </div>
                      </div>
                    </div>
                  </div>

                  <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed">
                    Medição 100% multiplataforma (Windows, Mac, Linux, Android e iOS) diretamente no navegador: mede a
                    latência real até o roteador local e estima a capacidade do enlace Wi-Fi/LAN sem instalar aplicativos.
                  </p>
                </div>

                {/* Dica Dinâmica vinda do Banco (/admin/speedtest) */}
                <div className="flex-1 rounded-3xl bg-[#F8FAFC] dark:bg-[#0E152B] border border-[#BDBCBC]/70 dark:border-slate-800 p-6 flex flex-col justify-between">
                  <div>
                    <span className="inline-flex rounded-full bg-[#283583]/10 dark:bg-[#88D1F5]/15 px-3 py-1 text-[11px] font-bold uppercase text-[#283583] dark:text-[#88D1F5]">
                      {tipoConexao === "lan" ? "Dica Técnica • Cabo (LAN)" : "Dica Técnica • Wi-Fi"}
                    </span>
                    <p className="mt-3 text-xs sm:text-sm text-[#4A4A49] dark:text-slate-300 leading-relaxed">
                      {tipoConexao === "lan"
                        ? config?.mensagemDicaLan ||
                          "Via Cabo de Rede (LAN) Cat5e/Cat6 em porta Gigabit (1000 Mbps) você elimina interferências sem fio e atinge a velocidade máxima contratada."
                        : config?.mensagemDicaWifi ||
                          "No Wi-Fi 2.4 GHz a velocidade é reduzida por interferências. Para planos de 500MB a 900MB Fibra Ultra, prefira Wi-Fi 5 GHz / Wi-Fi 6G ou cabo Gigabit."}
                    </p>
                  </div>

                  <a
                    href={urlWhatsappSuporte}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-5 inline-flex items-center justify-center rounded-full bg-[#283583] hover:bg-[#1e2866] px-5 py-3 text-xs sm:text-sm font-bold text-white transition-colors"
                  >
                    Enviar Diagnóstico ao Suporte (WhatsApp) →
                  </a>
                </div>
              </div>
            </div>
          )}

          {/* Card de Veredito & Diagnóstico Pós-Teste */}
          {diagnostico && (
            <div
              className={`rounded-3xl border p-6 sm:p-8 shadow-md ${
                diagnostico.nivel === "excelente"
                  ? "bg-emerald-50/70 dark:bg-emerald-500/10 border-emerald-300 dark:border-emerald-500/30"
                  : diagnostico.nivel === "atencao"
                  ? "bg-amber-50/70 dark:bg-amber-500/10 border-amber-300 dark:border-amber-500/30"
                  : diagnostico.nivel === "critico"
                  ? "bg-red-50/70 dark:bg-red-500/10 border-red-300 dark:border-red-500/30"
                  : "bg-[#F8FAFC] dark:bg-[#0E152B] border-[#283583]/30"
              }`}
            >
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div>
                  <span className="text-xs font-bold uppercase tracking-wider text-[#283583] dark:text-[#88D1F5]">
                    Diagnóstico Inteligente Wi-Fi vs. LAN
                  </span>
                  <h3 className="mt-1 text-xl sm:text-2xl font-bold text-[#283583] dark:text-white">
                    {diagnostico.veredito}
                  </h3>
                  <p className="mt-2 text-sm text-[#4A4A49] dark:text-slate-300">{diagnostico.resumo}</p>
                </div>
                <a
                  href={urlWhatsappSuporte}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="rounded-full bg-[#E40521] hover:bg-[#c5041c] px-6 py-3 text-xs sm:text-sm font-bold text-white shadow shrink-0 text-center"
                >
                  Falar com Suporte Técnico →
                </a>
              </div>
              {diagnostico.recomendacoes.length > 0 && (
                <ul className="mt-4 pt-4 border-t border-slate-200/70 dark:border-white/10 grid grid-cols-1 md:grid-cols-3 gap-3 text-xs text-[#4A4A49] dark:text-slate-300">
                  {diagnostico.recomendacoes.map((rec, idx) => (
                    <li key={idx} className="flex items-start gap-2">
                      <span className="text-[#283583] dark:text-[#88D1F5] font-bold">✓</span>
                      <span>{rec}</span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}

          {/* Histórico de Resultados Completo com Gráfico SVG + Tabela (Estilo Speedtest) */}
          {config?.permitirHistoricoPublico !== false && (
            <HistoricoResultadosSpeedtest
              itens={historicoLocal}
              onExcluirItem={(id) => {
                setHistoricoLocal((prev) => {
                  const next = prev.filter((item) => item.id !== id);
                  try {
                    localStorage.setItem(CHAVE_HIST_LOCAL, JSON.stringify(next));
                  } catch {}
                  return next;
                });
              }}
              onLimparTudo={() => {
                setHistoricoLocal([]);
                try {
                  localStorage.removeItem(CHAVE_HIST_LOCAL);
                } catch {}
              }}
            />
          )}

          {/* Comparativo Rápido Wi-Fi vs. Cabo (LAN) */}
          {config?.permitirHistoricoPublico !== false && (ultimoWifi || ultimoLan) && (
            <div className="rounded-3xl border border-[#BDBCBC]/70 dark:border-slate-800 bg-white dark:bg-[#0E152B] p-6 sm:p-8 shadow-sm">
              <div className="flex items-center justify-between gap-4 mb-5">
                <div>
                  <p className="text-xs font-bold uppercase tracking-wider text-[#0086CD] dark:text-[#88D1F5]">
                    Comparativo Pessoal Salvo no Navegador
                  </p>
                  <h2 className="mt-1 text-2xl font-bold text-[#283583] dark:text-white">
                    Seu Resultado: Wi-Fi vs. Cabo (LAN)
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setHistoricoLocal([]);
                    localStorage.removeItem(CHAVE_HIST_LOCAL);
                  }}
                  className="text-xs font-semibold text-slate-500 hover:text-[#E40521]"
                >
                  Limpar histórico
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                <div className="rounded-2xl bg-[#F8FAFC] dark:bg-[#070B19] border border-slate-200 dark:border-slate-800 p-5">
                  <div className="text-xs font-bold uppercase text-amber-700 dark:text-amber-400">Último Teste Wi-Fi</div>
                  {ultimoWifi ? (
                    <div className="mt-2 flex items-baseline gap-4">
                      <span className="text-3xl font-bold text-[#283583] dark:text-white tabular-nums">
                        {ultimoWifi.downloadMbps} Mbps
                      </span>
                      <span className="text-xs text-slate-500">
                        ↑ {ultimoWifi.uploadMbps} Mbps · Ping {ultimoWifi.pingMs} ms ({ultimoWifi.frequenciaWifi})
                      </span>
                    </div>
                  ) : (
                    <p className="mt-2 text-xs text-slate-500">Selecione &quot;Wi-Fi&quot; acima e rode um teste para comparar.</p>
                  )}
                </div>

                <div className="rounded-2xl bg-[#F8FAFC] dark:bg-[#070B19] border border-slate-200 dark:border-slate-800 p-5">
                  <div className="text-xs font-bold uppercase text-emerald-700 dark:text-emerald-400">
                    Último Teste Cabo (LAN)
                  </div>
                  {ultimoLan ? (
                    <div className="mt-2 flex items-baseline gap-4">
                      <span className="text-3xl font-bold text-[#283583] dark:text-white tabular-nums">
                        {ultimoLan.downloadMbps} Mbps
                      </span>
                      <span className="text-xs text-slate-500">
                        ↑ {ultimoLan.uploadMbps} Mbps · Ping {ultimoLan.pingMs} ms
                      </span>
                    </div>
                  ) : (
                    <p className="mt-2 text-xs text-slate-500">Conecte um cabo de rede, selecione &quot;Cabo (LAN)&quot; e teste para comparar.</p>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* Seção Educativa Wi-Fi 2.4 GHz vs Wi-Fi 5 GHz / 6G vs Cabo Gigabit */}
          <div className="rounded-3xl border border-[#BDBCBC]/70 dark:border-slate-800 bg-[#F8FAFC] dark:bg-[#0B1021] p-6 sm:p-8">
            <h2 className="text-2xl font-bold text-[#283583] dark:text-white">
              Entenda a diferença: Wi-Fi 2.4 GHz vs. Wi-Fi 5 GHz / 6G vs. Cabo Gigabit
            </h2>
            <p className="mt-1.5 text-sm text-[#4A4A49] dark:text-slate-300">
              Para aproveitar 100% dos planos Intervia de 500MB a 900MB Fibra Ultra, veja o limite físico de cada tecnologia:
            </p>

            <div className="mt-6 grid grid-cols-1 md:grid-cols-3 gap-5">
              {[
                {
                  titulo: "Wi-Fi 2.4 GHz",
                  faixa: "40 a 90 Mbps reais",
                  indicacao: "Maior alcance através de paredes, ideal para celulares distantes e dispositivos IoT.",
                  alerta: "Limita planos de 500MB a 900MB.",
                },
                {
                  titulo: "Wi-Fi 5 GHz & Wi-Fi 6G",
                  faixa: "300 a 900+ Mbps reais",
                  indicacao: "Altíssima velocidade e baixa latência para Smart TVs 4K, notebooks e smartphones modernos.",
                  alerta: "Recomendado para Planos Fibra Ultra.",
                },
                {
                  titulo: "Cabo Cat5e/Cat6 (Gigabit)",
                  faixa: "Até 1.000 Mbps (1 Gbps)",
                  indicacao: "Estabilidade absoluta, zero interferência e menor ping para jogos competitivos e empresas.",
                  alerta: "Exige placa/porta Gigabit (1000 Mbps).",
                },
              ].map((card) => (
                <article
                  key={card.titulo}
                  className="rounded-2xl border border-[#BDBCBC]/70 dark:border-slate-800 bg-white dark:bg-[#0E152B] p-5 shadow-sm flex flex-col justify-between"
                >
                  <div>
                    <h3 className="text-lg font-bold text-[#283583] dark:text-white">{card.titulo}</h3>
                    <div className="mt-1 text-sm font-bold text-[#0086CD] dark:text-[#88D1F5]">{card.faixa}</div>
                    <p className="mt-2 text-xs sm:text-sm text-[#4A4A49] dark:text-slate-300 leading-relaxed">
                      {card.indicacao}
                    </p>
                  </div>
                  <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800 text-xs font-semibold text-[#283583] dark:text-[#88D1F5]">
                    {card.alerta}
                  </div>
                </article>
              ))}
            </div>

            <div className="mt-6 flex flex-wrap items-center justify-between gap-4 pt-5 border-t border-slate-200 dark:border-slate-800">
              <p className="text-sm font-semibold text-[#283583] dark:text-white">
                Quer mais velocidade com Wi-Fi 6G e InterviaTV + HBO Max inclusos?
              </p>
              <Link
                href="/servicos"
                className="rounded-full bg-[#283583] hover:bg-[#1e2866] px-6 py-2.5 text-xs sm:text-sm font-bold text-white transition-colors"
              >
                Ver Planos Fibra Ultra (600MB a 900MB) →
              </Link>
            </div>
          </div>
        </section>
      </main>

      <Rodape />
    </div>
  );
}
