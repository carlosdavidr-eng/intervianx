import { Request, Response, NextFunction } from "express";
import { bancoDeDados } from "../../infraestrutura/banco-de-dados/conexao";
import { RequisicaoComUsuario } from "../../intermediarios/autenticacao";
import { obterIpRequisicao } from "../../utilitarios/seguranca-acesso";

const CAMPOS_SENSIVEIS = new Set([
  "senha",
  "novasenha",
  "senhaatual",
  "password",
  "token",
  "tokenatualizacao",
  "secret",
  "clientsecret",
  "appsecret",
  "codigo",
  "codigo2fa",
  "segredo",
  "certificado",
  "chaveprivada",
  "senhacertificado",
  "access_token",
  "refresh_token",
]);

export const RETENCAO_AUDITORIA_DIAS = 90;

export function sanitizarPayloadAuditoria(obj: any, profundidade = 0): any {
  if (obj === null || obj === undefined || profundidade > 4) return obj;
  if (Array.isArray(obj)) {
    return obj.slice(0, 30).map((item) => sanitizarPayloadAuditoria(item, profundidade + 1));
  }
  if (typeof obj === "object") {
    const limpo: Record<string, any> = {};
    for (const [k, v] of Object.entries(obj)) {
      const chaveNorm = k.toLowerCase().replace(/[^a-z0-9_]/g, "");
      if (CAMPOS_SENSIVEIS.has(chaveNorm) || chaveNorm.includes("senha") || chaveNorm.includes("secret") || chaveNorm.includes("token")) {
        limpo[k] = "[REDACTED]";
      } else if (typeof v === "string" && v.length > 800) {
        limpo[k] = `${v.slice(0, 800)}...[truncado]`;
      } else {
        limpo[k] = sanitizarPayloadAuditoria(v, profundidade + 1);
      }
    }
    return limpo;
  }
  return obj;
}

function inferirModuloETela(caminho: string): { modulo: string; telaSlug: string } {
  const seg = caminho.replace(/^\/+/, "").split("/")[0]?.toLowerCase() || "sistema";
  const mapa: Record<string, string> = {
    rbac: "RBAC",
    mfa: "MFA",
    auth: "AUTH",
    usuarios: "USUARIOS",
    sessoes: "SESSOES",
    auditoria: "AUDITORIA",
    artigos: "BLOG",
    categorias: "BLOG",
    paginas: "CMS",
    servicos: "SERVICOS",
    projetos: "PROJETOS",
    depoimentos: "CMS",
    "landing-pages": "CMS",
    faqs: "SEO",
    seo: "SEO",
    "seo-autonomo": "SEO",
    "google-business": "GBP",
    "meta-social": "META",
    agendamentos: "AGENDA",
    clientes: "CLIENTES",
    nfse: "NFSE",
    "leads-chat": "CRM",
    contatos: "CONTATOS",
    canais: "CANAIS",
    politicas: "LGPD",
    "solicitacoes-lgpd": "LGPD",
    configuracoes: "CONFIG",
    analytics: "ANALYTICS",
  };
  return {
    modulo: mapa[seg] || seg.toUpperCase().slice(0, 40),
    telaSlug: seg === "rbac" ? "perfis-permissoes" : seg.slice(0, 80),
  };
}

/**
 * Middleware global de auditoria automática para todas as operações de escrita
 * (POST, PUT, PATCH, DELETE) e exportações no /api/admin/* — retenção 90 dias.
 */
export function auditarOperacoesAdmin(req: Request, res: Response, next: NextFunction): void {
  const metodo = req.method.toUpperCase();
  const ehMutacaoOuExport =
    ["POST", "PUT", "PATCH", "DELETE"].includes(metodo) ||
    req.path.includes("exportar") ||
    req.path.includes("csv");

  if (!ehMutacaoOuExport) {
    next();
    return;
  }

  const inicioMs = Date.now();
  const caminho = req.path;

  res.on("finish", () => {
    const reqUser = req as RequisicaoComUsuario;
    if (!reqUser.usuarioId) return; // Rotas de login sem sessão já auditam explicitamente

    const duracaoMs = Date.now() - inicioMs;
    const { modulo, telaSlug } = inferirModuloETela(caminho);
    const recursoId = (req.params?.id || req.params?.slug || null) as string | null;
    const bodyLimpo =
      req.body && Object.keys(req.body).length > 0
        ? JSON.stringify(sanitizarPayloadAuditoria(req.body))
        : null;

    const acao =
      metodo === "POST"
        ? "CRIAR_OU_EXECUTAR"
        : metodo === "PUT" || metodo === "PATCH"
        ? "ATUALIZAR"
        : metodo === "DELETE"
        ? "EXCLUIR"
        : "EXPORTAR";

    const expiraEm = new Date(Date.now() + RETENCAO_AUDITORIA_DIAS * 24 * 60 * 60 * 1000);

    bancoDeDados.logAuditoriaAdmin
      .create({
        data: {
          usuarioId: reqUser.usuarioId,
          usuarioNome: reqUser.usuarioNome || null,
          usuarioEmail: reqUser.usuarioEmail || null,
          roleSlug: reqUser.usuarioPerfil || null,
          acao,
          metodoHttp: metodo,
          rotaApi: `/api/admin${caminho}`.slice(0, 200),
          statusHttp: res.statusCode,
          duracaoMs,
          modulo,
          telaSlug,
          recursoId: recursoId ? String(recursoId).slice(0, 80) : null,
          descricao: `${metodo} /api/admin${caminho} → HTTP ${res.statusCode} (${duracaoMs}ms)`,
          depoisJson: bodyLimpo,
          ip: obterIpRequisicao(req),
          userAgent: String(req.headers["user-agent"] || "").slice(0, 255),
          expiraEm,
        },
      })
      .catch(() => {});
  });

  next();
}

/**
 * Rotina de retenção de 90 dias (LGPD / Performance):
 * Remove em lotes controlados logs administrativos com mais de 90 dias.
 */
export async function executarExpurgoAuditoria90Dias(): Promise<number> {
  const corte = new Date(Date.now() - RETENCAO_AUDITORIA_DIAS * 24 * 60 * 60 * 1000);
  try {
    const res = await bancoDeDados.logAuditoriaAdmin.deleteMany({
      where: {
        OR: [
          { expiraEm: { lt: new Date() } },
          { expiraEm: null, criadoEm: { lt: corte } },
        ],
      },
    });
    if (res.count > 0) {
      console.log(`[AUDITORIA 90D] Expurgo automático removeu ${res.count} log(s) com mais de 90 dias.`);
    }
    return res.count;
  } catch (err: any) {
    console.warn("[AVISO EXPURGO AUDITORIA 90D]", err?.message);
    return 0;
  }
}
