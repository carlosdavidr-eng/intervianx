import express from "express";
import cors from "cors";
import helmet from "helmet";
import morgan from "morgan";
import compression from "compression";
import path from "path";
import { rateLimit } from "express-rate-limit";
import { urlFrontend, taxaRequisicoesPorMinuto, ambiente } from "./configuracoes/ambiente";
import { rotasPublicas } from "./rotas/publicas";
import { rotasAdministrativas } from "./rotas/administrativas";
import { rotasAgentReadiness } from "./rotas/agent-readiness";
import { intermediarioProtecaoPrototipo } from "./intermediarios/sanitizacao-prototipo";
import { obterDiagnosticoDataHora } from "./utilitarios/data-hora";

export const aplicacao = express();

// Confiar no proxy reverso da Hostinger / Cloudflare para leitura correta de IP e X-Forwarded-For
aplicacao.set("trust proxy", 1);
aplicacao.disable("x-powered-by");

// Compressão HTTP (Gzip/Deflate) — pula /uploads (streaming MP4) e /speedtest (medição real sem distorção)
aplicacao.use(
  compression({
    filter: (req, res) => {
      if (
        req.path.startsWith("/uploads") ||
        req.path.startsWith("/api/uploads") ||
        req.path.includes("/speedtest/")
      ) {
        return false;
      }
      return compression.filter(req, res);
    },
  })
);

// Segurança HTTP reforçada (OWASP Top 10 / Zero-Disclosure)
aplicacao.use(
  helmet({
    crossOriginResourcePolicy: { policy: "cross-origin" },
    frameguard: { action: "deny" },
    noSniff: true,
    referrerPolicy: { policy: "no-referrer" },
    hsts: {
      maxAge: 31536000,
      includeSubDomains: true,
      preload: true,
    },
  })
);

// Bloqueia indexação da API em buscadores (Google, Bing, IAs)
aplicacao.use((_req, res, next) => {
  res.setHeader("X-Robots-Tag", "noindex, nofollow, noarchive");
  next();
});

// Arquivos estáticos (uploads) com CORS/Range para prévia de vídeo e Meta Graph API
const diretorioUploads = path.join(__dirname, "..", "uploads");
const downloadForcadoMiddleware: express.RequestHandler = (req, res, next) => {
  if (req.query.download === "1" || req.query.download === "true") {
    const nome = path.basename(req.path).replace(/["\\\r\n]/g, "");
    if (nome) {
      res.setHeader("Content-Disposition", `attachment; filename="${nome}"`);
    }
  }
  next();
};
const servirUploads = express.static(diretorioUploads, {
  maxAge: "30d",
  etag: true,
  acceptRanges: true,
  setHeaders: (res) => {
    res.setHeader("Access-Control-Allow-Origin", "*");
    res.setHeader("Cross-Origin-Resource-Policy", "cross-origin");
    res.setHeader("Accept-Ranges", "bytes");
  },
});
aplicacao.use("/uploads", downloadForcadoMiddleware, servirUploads);
aplicacao.use("/api/uploads", downloadForcadoMiddleware, servirUploads);

// CORS restrito a origens confiáveis do ecossistema (produção + homologação oficial)
const origensPermitidas = new Set([
  urlFrontend.replace(/\/$/, ""),
  "https://intervia.net.br",
  "https://www.intervia.net.br",
  "https://homologacaointervia.online",
  "https://www.homologacaointervia.online",
  ...(ambiente !== "producao" ? ["http://localhost:3000", "http://127.0.0.1:3000"] : []),
]);

const PREFIXOS_PUBLICOS_CACHE = [
  "/api/servicos",
  "/servicos",
  "/api/banners-promocionais",
  "/banners-promocionais",
  "/api/cobertura",
  "/cobertura",
  "/api/faqs",
  "/faqs",
  "/api/depoimentos",
  "/depoimentos",
  "/api/politicas",
  "/politicas",
  "/api/agendamentos/servicos",
  "/agendamentos/servicos",
];

aplicacao.use(
  cors({
    origin: (origin, callback) => {
      if (
        !origin ||
        origensPermitidas.has(origin) ||
        /^https:\/\/([a-z0-9-]+\.)?(intervia\.net\.br|homologacaointervia\.online)$/i.test(origin)
      ) {
        return callback(null, true);
      }
      return callback(null, false);
    },
    credentials: true,
  })
);

// Garante Vary: Origin e evita cache compartilhado em CDN (hcdn ignora Vary: Origin e pode servir resposta SSR sem Access-Control-Allow-Origin)
aplicacao.use((req, res, next) => {
  res.setHeader("Vary", "Origin");
  if (
    req.method === "GET" &&
    PREFIXOS_PUBLICOS_CACHE.some((p) => req.path === p || req.path.startsWith(`${p}/`))
  ) {
    res.setHeader("Cache-Control", "private, max-age=30");
  }
  next();
});

// Superfície pública de descoberta & Agent Readiness (robots.txt, sitemap.xml, llms.txt, MCP Server Card e Gateway HTML/Markdown zero-disclosure)
aplicacao.use("/", rotasAgentReadiness);

// Logs HTTP
aplicacao.use(morgan(ambiente === "producao" ? "combined" : "dev"));

// Parse JSON e URL Encoded
aplicacao.use(express.json({ limit: "10mb" }));
aplicacao.use(express.urlencoded({ extended: true }));

// Proteção ativa contra Prototype Pollution (CWE-1321)
aplicacao.use(intermediarioProtecaoPrototipo);

// Rate limiting global
const limitadorGlobal = rateLimit({
  windowMs: 60 * 1000,
  max: taxaRequisicoesPorMinuto,
  standardHeaders: true,
  legacyHeaders: false,
  validate: {
    xForwardedForHeader: false,
  },
  message: {
    sucesso: false,
    erro: {
      codigo: "TAXA_EXCEDIDA",
      mensagem: "Muitas requisições. Tente novamente em um minuto.",
    },
  },
});

aplicacao.use("/api", limitadorGlobal);
aplicacao.use("/", limitadorGlobal);

// Rotas públicas (suporta tanto com prefixo /api quanto direto na raiz /)
aplicacao.use("/api", rotasPublicas);
aplicacao.use("/", rotasPublicas);

// Rotas administrativas (suporta tanto /api/admin quanto /admin)
aplicacao.use("/api/admin", rotasAdministrativas);
aplicacao.use("/admin", rotasAdministrativas);

// Rota de saúde mínima (sem exposição de infraestrutura)
aplicacao.get(["/api/saude", "/saude"], (_req, res) => {
  const diagnosticoHora = obterDiagnosticoDataHora();
  res.json({
    sucesso: true,
    dados: {
      status: "operacional",
      ambiente,
      fusoHorario: diagnosticoHora.fusoHorario,
      horarioOficialBrasilia: diagnosticoHora.dataHoraFormatada,
      dataExtenso: diagnosticoHora.dataExtenso,
      iso: diagnosticoHora.iso,
      timestamp: diagnosticoHora.timestamp,
    },
  });
});

// Catch-all 404 (nunca expõe HTML padrão do Express)
aplicacao.use((_req, res) => {
  res.status(404).json({
    sucesso: false,
    erro: {
      codigo: "NAO_ENCONTRADO",
      mensagem: "Recurso não encontrado.",
    },
  });
});

// Tratamento de erros global (zero vazamento de detalhes internos em produção)
aplicacao.use(
  (
    erro: Error,
    _req: express.Request,
    res: express.Response,
    _next: express.NextFunction
  ) => {
    console.error("[ERRO GLOBAL]", erro.message);

    res.status(500).json({
      sucesso: false,
      erro: {
        codigo: "ERRO_INTERNO",
        mensagem: ambiente === "producao" ? "Erro interno no servidor." : erro.message || "Erro interno no servidor.",
      },
    });
  }
);