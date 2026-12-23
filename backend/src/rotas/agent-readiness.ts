import { Router, Request, Response } from "express";
import crypto from "crypto";

export const rotasAgentReadiness = Router();

const API_BASE = "https://api.intervia.net.br";
const SITE_BASE = "https://intervia.net.br";

const LINK_HEADER_VALUE =
  `</llms.txt>; rel="alternate"; type="text/markdown", ` +
  `</.well-known/mcp/server-card.json>; rel="describedby"; type="application/json"`;

const LLMS_TXT_CONTENT = `# Intervia Fibra Óptica — Public API Gateway

> Official public API gateway for INTERVIA SOLUCOES DE INFORMATICA LTDA (CNPJ 10.388.952/0001-88, CNAE 61.10-8-03 SCM), a high-performance Fiber Optic Internet Service Provider (ISP) in Barra do Garças, MT, Brazil — "A internet do seu jeito."

## Main Website & Institutional Pages
- [Home](${SITE_BASE}/): Fiber optic plans (400 Mega, 600 Mega, 1 Giga) and instant CEP coverage checker.
- [Cobertura por CEP](${SITE_BASE}/cobertura): Check FTTH fiber optic availability by CEP and neighborhood in Barra do Garças - MT.
- [Planos Residenciais (B2C)](${SITE_BASE}/servicos): Residential FTTH plans with Wi-Fi 6 and Wi-Fi Mesh options.
- [Planos Empresariais & Link Dedicado (B2B)](${SITE_BASE}/planos-empresas): Dedicated symmetric fiber, Static IP, and SLA.
- [Contratação & Agendamento](${SITE_BASE}/agendamento): Online 3-step signup and technical installation scheduling.
- [Teste de Velocidade](${SITE_BASE}/teste-de-velocidade): Official download, upload, ping, and jitter test.
- [Central do Assinante](${SITE_BASE}/central-do-assinante): 2nd copy invoice/Pix, trust unlock, and technical support.
- [Status da Rede](${SITE_BASE}/status): Public backbone and API operational status.
- [Contato](${SITE_BASE}/contato): Direct commercial and support channels.
- [Política de Privacidade](${SITE_BASE}/politica-de-privacidade): LGPD compliance and data protection policy.
- [Termos de Uso & Contratos SCM](${SITE_BASE}/termos-de-uso): SCM regulatory contracts and terms of service.

## Public Read-Only API Endpoints
- \`GET ${API_BASE}/api/saude\`: Public operational health status and official Brasília time.
- \`GET ${API_BASE}/api/cobertura/consultar-cep?cep=78600584\`: Check fiber optic coverage by 8-digit CEP.
- \`GET ${API_BASE}/api/cobertura/bairros\`: List neighborhoods covered by Intervia FTTH network.
- \`GET ${API_BASE}/api/cobertura/status-rede\`: Public network and backbone availability status.
- \`GET ${API_BASE}/api/servicos\`: Public catalog of Intervia B2C and B2B fiber plans.
- \`GET ${API_BASE}/api/agendamentos/servicos\`: Public list of available installation and B2B scheduling services.

## Agent & Machine Discovery
- [MCP Server Card](${API_BASE}/.well-known/mcp/server-card.json): SEP-1649 service discovery metadata.
- [Full Site Documentation (llms-full.txt)](${SITE_BASE}/llms-full.txt): Extended machine-readable ISP documentation.
- [Sitemap](${API_BASE}/sitemap.xml): XML sitemap of public gateway resources.

## Contact
- Email: adm@intervia.net.br
- Support / DPO: adm@intervia.net.br
- Phone / WhatsApp: +55 66 9 8413-0316 / Ligação: +55 66 9 9680-8161
- Address: Rua C, Quadra 32, Lote 14, Jardim Ouro Fino, Barra do Garças - MT, CEP 78.600-584
`;

const MCP_SERVER_CARD = {
  schemaVersion: "1.0",
  name: "Intervia Fibra Óptica Public API",
  version: "2026.12.1",
  description:
    "Public read-only API gateway and agent discovery surface for INTERVIA SOLUCOES DE INFORMATICA LTDA (Fiber Optic ISP / SCM in Barra do Garças - MT).",
  endpoint: `${API_BASE}/api`,
  homepage: SITE_BASE,
  documentation: `${API_BASE}/llms.txt`,
  capabilities: {
    tools: true,
    resources: true,
    prompts: false,
    discovery: true,
  },
  authentication: {
    publicReadEndpoints: "none",
    administrativeEndpoints: "bearer_jwt",
  },
  contact: {
    email: "adm@intervia.net.br",
    support: "adm@intervia.net.br",
    telephone: "+55-66-99680-8161",
  },
  tools: [
    {
      name: "check_fiber_coverage_cep",
      description: "Check Intervia FTTH fiber optic availability by 8-digit CEP in Barra do Garças - MT.",
      method: "GET",
      url: `${API_BASE}/api/cobertura/consultar-cep`,
    },
    {
      name: "list_intervia_plans",
      description: "List public residential (B2C), corporate/dedicated (B2B), and rural fiber/radio plans offered by Intervia.",
      method: "GET",
      url: `${API_BASE}/api/servicos`,
    },
    {
      name: "check_api_health",
      description: "Check operational health status of the Intervia API gateway.",
      method: "GET",
      url: `${API_BASE}/api/saude`,
    },
  ],
};

function gerarJsonLd(): string {
  const schema = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Organization",
        "@id": `${SITE_BASE}/#organization`,
        name: "Intervia",
        legalName: "INTERVIA SOLUCOES DE INFORMATICA LTDA",
        url: SITE_BASE,
        logo: `${SITE_BASE}/logo.png`,
        email: "adm@intervia.net.br",
        telephone: "+55-66-99680-8161",
        taxID: "10.388.952/0001-88",
        address: {
          "@type": "PostalAddress",
          addressLocality: "Barra do Garças",
          addressRegion: "MT",
          addressCountry: "BR",
        },
        contactPoint: [
          {
            "@type": "ContactPoint",
            contactType: "sales",
            email: "adm@intervia.net.br",
            telephone: "+55-66-99680-8161",
            areaServed: "BR",
            availableLanguage: ["Portuguese", "English"],
          },
          {
            "@type": "ContactPoint",
            contactType: "technical support",
            email: "adm@intervia.net.br",
            telephone: "+55-66-99680-8161",
            areaServed: "BR",
            availableLanguage: ["Portuguese"],
          },
        ],
        sameAs: [
          "https://www.instagram.com/intervianet/",
          "https://www.facebook.com/interviainternet/",
          "https://www.youtube.com/channel/UCl6l5i8oV6FYjhfgfDwc62Q",
          "https://wa.me/5566984130316",
          SITE_BASE,
        ],
      },
      {
        "@type": "LocalBusiness",
        "@id": `${SITE_BASE}/#localbusiness`,
        name: "Intervia — Provedor de Internet Fibra Óptica",
        url: SITE_BASE,
        telephone: "+55-66-99680-8161",
        email: "adm@intervia.net.br",
        priceRange: "$$",
        address: {
          "@type": "PostalAddress",
          streetAddress: "Rua C, Quadra 32, Lote 14 - Jardim Ouro Fino",
          addressLocality: "Barra do Garças",
          addressRegion: "MT",
          postalCode: "78600-584",
          addressCountry: "BR",
        },
        sameAs: [
          "https://www.instagram.com/intervianet/",
          "https://www.facebook.com/interviainternet/",
          "https://www.youtube.com/channel/UCl6l5i8oV6FYjhfgfDwc62Q",
        ],
      },
      {
        "@type": "WebSite",
        "@id": `${API_BASE}/#website`,
        url: `${API_BASE}/`,
        name: "Intervia API Gateway",
        publisher: { "@id": `${SITE_BASE}/#organization` },
        inLanguage: "pt-BR",
      },
      {
        "@type": "WebAPI",
        "@id": `${API_BASE}/#webapi`,
        name: "Intervia Public API",
        description:
          "Public REST API gateway providing Intervia service catalog, online Google Meet scheduling availability, and website technical audit endpoints.",
        url: `${API_BASE}/`,
        documentation: `${API_BASE}/llms.txt`,
        provider: { "@id": `${SITE_BASE}/#organization` },
        termsOfService: `${SITE_BASE}/termos-de-uso`,
      },
    ],
  };
  return JSON.stringify(schema);
}

function renderizarHtmlGatewayPublico(nonce: string): string {
  const jsonLd = gerarJsonLd();
  return `<!DOCTYPE html>
<html lang="pt-BR">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>Intervia — Public API Gateway &amp; Agent Discovery</title>
  <meta name="description" content="Gateway oficial da API pública da Intervia LTDA — Engenharia de Software sob medida, CRM WhatsApp com IA, catálogo de serviços e agendamento online." />
  <link rel="canonical" href="${API_BASE}/" />
  <link rel="icon" href="data:image/svg+xml,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 32 32'><rect width='32' height='32' rx='8' fill='%232563eb'/></svg>" />
  <link rel="alternate" type="text/markdown" href="${API_BASE}/llms.txt" title="LLMs Documentation" />
  <link rel="describedby" type="application/json" href="${API_BASE}/.well-known/mcp/server-card.json" title="MCP Server Card" />
  <meta property="og:title" content="Intervia — Public API Gateway" />
  <meta property="og:description" content="Gateway oficial da API pública da Intervia LTDA (Engenharia de Software, CRM IA &amp; Tráfego Pago)." />
  <meta property="og:url" content="${API_BASE}/" />
  <meta property="og:type" content="website" />
  <script type="application/ld+json">${jsonLd}</script>
  <style>
    :root { color-scheme: dark; }
    body { margin: 0; font-family: system-ui, -apple-system, Segoe UI, Roboto, sans-serif; background: #090d16; color: #e2e8f0; line-height: 1.6; }
    main { max-width: 820px; margin: 0 auto; padding: 48px 24px; }
    .badge { display: inline-block; padding: 4px 12px; border-radius: 999px; font-size: 12px; font-weight: 600; background: rgba(16,185,129,0.14); color: #34d399; border: 1px solid rgba(16,185,129,0.35); }
    h1 { font-size: 2rem; margin: 16px 0 8px; color: #f8fafc; }
    h2 { font-size: 1.15rem; margin: 28px 0 10px; color: #f1f5f9; }
    p { color: #cbd5e1; margin: 0 0 16px; }
    .card { background: #111827; border: 1px solid #1f2937; border-radius: 14px; padding: 20px; margin: 20px 0; }
    ul { padding-left: 20px; margin: 8px 0; }
    li { margin: 6px 0; }
    a { color: #60a5fa; text-decoration: none; }
    a:hover { text-decoration: underline; }
    .cta { display: inline-block; margin-top: 8px; padding: 12px 20px; border-radius: 10px; background: #2563eb; color: #fff; font-weight: 600; }
    .cta:hover { background: #1d4ed8; text-decoration: none; }
    footer { margin-top: 40px; padding-top: 20px; border-top: 1px solid #1f2937; font-size: 0.9rem; color: #94a3b8; }
    footer nav { display: flex; flex-wrap: wrap; gap: 16px; margin-bottom: 12px; }
    form { display: flex; gap: 8px; flex-wrap: wrap; margin-top: 12px; }
    input[type="url"] { flex: 1; min-width: 220px; padding: 10px 12px; border-radius: 8px; border: 1px solid #334155; background: #0f172a; color: #f8fafc; }
    button { padding: 10px 16px; border-radius: 8px; border: 0; background: #10b981; color: #052e16; font-weight: 700; cursor: pointer; }
  </style>
</head>
<body>
  <main>
    <span class="badge">API OPERACIONAL • HTTPS TLS 1.3</span>
    <h1>Intervia — Public API Gateway</h1>
    <p>
      Este é o gateway oficial de APIs públicas da <strong>INTERVIA SOLUCOES DE INFORMATICA LTDA</strong> (CNPJ 10.388.952/0001-88),
      empresa de engenharia de software sob medida (CNAE 61.10-8-03), CRM WhatsApp com Inteligência Artificial 24/7
      e gestão de tráfego pago sediada em Barra do Garças, MT, Brasil.
    </p>
    <a class="cta" href="${SITE_BASE}">Acessar o Portal Oficial Intervia →</a>

    <section class="card" aria-labelledby="endpoints-heading">
      <h2 id="endpoints-heading">Endpoints Públicos &amp; Descoberta para Agentes</h2>
      <ul>
        <li><a href="${API_BASE}/api/saude"><code>GET /api/saude</code></a> — Status operacional da API.</li>
        <li><a href="${API_BASE}/api/servicos"><code>GET /api/servicos</code></a> — Catálogo público de serviços e soluções digitais.</li>
        <li><a href="${API_BASE}/api/agendamentos/servicos"><code>GET /api/agendamentos/servicos</code></a> — Tipos de reuniões de diagnóstico disponíveis via Google Meet.</li>
        <li><a href="${API_BASE}/llms.txt"><code>GET /llms.txt</code></a> — Documentação resumida em Markdown para agentes de IA.</li>
        <li><a href="${API_BASE}/.well-known/mcp/server-card.json"><code>GET /.well-known/mcp/server-card.json</code></a> — MCP Server Card (SEP-1649).</li>
        <li><a href="${API_BASE}/sitemap.xml"><code>GET /sitemap.xml</code></a> — Mapa XML de recursos públicos.</li>
      </ul>
    </section>

    <section class="card" aria-labelledby="audit-heading">
      <h2 id="audit-heading">Diagnóstico Técnico Gratuito de Site</h2>
      <p>Avalie HTTPS, velocidade (TTFB), SEO técnico e cabeçalhos de segurança de qualquer domínio público.</p>
      <form
        action="${SITE_BASE}/auditoria-site"
        method="get"
        toolname="open_site_audit"
        tooldescription="Abre o diagnóstico técnico gratuito da Intervia para analisar HTTPS, performance, SEO e segurança de um domínio público."
      >
        <input type="url" name="url" placeholder="https://suaempresa.com.br" aria-label="URL do site para auditoria" required />
        <button type="submit">Auditar Site</button>
      </form>
    </section>

    <section class="card" aria-labelledby="contact-heading">
      <h2 id="contact-heading">Contato Oficial &amp; Suporte</h2>
      <ul>
        <li>Comercial: <a href="mailto:adm@intervia.net.br">adm@intervia.net.br</a></li>
        <li>Suporte Técnico &amp; DPO (LGPD): <a href="mailto:adm@intervia.net.br">adm@intervia.net.br</a></li>
        <li>Telefone / WhatsApp: <a href="tel:+5566984130316">+55 (66) 9 9680-8161</a></li>
      </ul>
    </section>

    <footer>
      <nav aria-label="Links institucionais e legais">
        <a href="/about">About / Quem Somos</a>
        <a href="/contact">Contact / Contato</a>
        <a href="/privacy">Privacy Policy / Privacidade</a>
        <a href="/terms">Terms of Use / Termos de Uso</a>
        <a href="${SITE_BASE}/servicos">Serviços</a>
        <a href="${SITE_BASE}/agendamento">Agendamento Online</a>
        <a href="${SITE_BASE}/seguranca-da-informacao">Segurança da Informação</a>
      </nav>
      <p>&copy; 2026 INTERVIA SOLUCOES DE INFORMATICA LTDA • Barra do Garças, MT — Brasil.</p>
    </footer>
  </main>

  <script>
    (function registerWebMcpTools() {
      function registrar() {
        if (window.__interviaWebMcpRegistered) return;
        if (typeof navigator === "undefined" || !navigator.modelContext || typeof navigator.modelContext.registerTool !== "function") {
          return;
        }
        try {
          window.__interviaWebMcpRegistered = true;
          navigator.modelContext.registerTool({
            name: "list_intervia_services",
            description: "Retorna o catálogo público de soluções e serviços de engenharia de software, CRM IA e tráfego pago da Intervia.",
            inputSchema: { type: "object", properties: {}, additionalProperties: false },
            execute: async function () {
              const resp = await fetch("${API_BASE}/api/servicos");
              return await resp.json();
            }
          });
          navigator.modelContext.registerTool({
            name: "list_scheduling_services",
            description: "Retorna os tipos de reuniões de diagnóstico técnico disponíveis para agendamento online com Google Meet na Intervia.",
            inputSchema: { type: "object", properties: {}, additionalProperties: false },
            execute: async function () {
              const resp = await fetch("${API_BASE}/api/agendamentos/servicos");
              return await resp.json();
            }
          });
        } catch (_e) {}
      }
      registrar();
      if (document.readyState === "loading") {
        document.addEventListener("DOMContentLoaded", registrar);
      }
      window.addEventListener("load", registrar);
    })();
  </script>
</body>
</html>`;
}

// 1 & 2 & 4. robots.txt com Content-Signal e Sitemap declarado (bloqueando rotas administrativas)
rotasAgentReadiness.get("/robots.txt", (_req: Request, res: Response) => {
  res.removeHeader("X-Robots-Tag");
  res.setHeader("Content-Type", "text/plain; charset=utf-8");
  res.setHeader("Cache-Control", "public, max-age=3600");
  res.status(200).send(
    [
      "User-agent: *",
      "Allow: /",
      "Allow: /llms.txt",
      "Allow: /sitemap.xml",
      "Allow: /.well-known/mcp/server-card.json",
      "Disallow: /api/admin/",
      "Disallow: /admin/",
      "Disallow: /uploads/",
      "Content-Signal: search=yes, ai-input=yes, ai-train=no",
      `Sitemap: ${API_BASE}/sitemap.xml`,
      "",
    ].join("\n")
  );
});

// 3. sitemap.xml válido listando recursos públicos do gateway
rotasAgentReadiness.get("/sitemap.xml", (_req: Request, res: Response) => {
  res.removeHeader("X-Robots-Tag");
  const hoje = new Date().toISOString().slice(0, 10);
  res.setHeader("Content-Type", "application/xml; charset=utf-8");
  res.setHeader("Cache-Control", "public, max-age=3600");
  res.status(200).send(
    `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
  <url>
    <loc>${API_BASE}/</loc>
    <lastmod>${hoje}</lastmod>
    <changefreq>weekly</changefreq>
    <priority>1.0</priority>
  </url>
  <url>
    <loc>${API_BASE}/llms.txt</loc>
    <lastmod>${hoje}</lastmod>
    <changefreq>weekly</changefreq>
    <priority>0.8</priority>
  </url>
  <url>
    <loc>${API_BASE}/.well-known/mcp/server-card.json</loc>
    <lastmod>${hoje}</lastmod>
    <changefreq>monthly</changefreq>
    <priority>0.7</priority>
  </url>
</urlset>`
  );
});

// 12. llms.txt público
rotasAgentReadiness.get("/llms.txt", (_req: Request, res: Response) => {
  res.removeHeader("X-Robots-Tag");
  res.setHeader("Content-Type", "text/markdown; charset=utf-8");
  res.setHeader("Cache-Control", "public, max-age=3600");
  res.status(200).send(LLMS_TXT_CONTENT);
});

// 16. MCP Server Card (SEP-1649)
rotasAgentReadiness.get("/.well-known/mcp/server-card.json", (_req: Request, res: Response) => {
  res.removeHeader("X-Robots-Tag");
  res.setHeader("Content-Type", "application/json; charset=utf-8");
  res.setHeader("Cache-Control", "public, max-age=3600");
  res.status(200).json(MCP_SERVER_CARD);
});

// Favicon 204 para eliminar qualquer 404 em navegadores headless
rotasAgentReadiness.get("/favicon.ico", (_req: Request, res: Response) => {
  res.status(204).end();
});

// Aliases institucionais padrão (trust anchors) redirecionando para o portal oficial
rotasAgentReadiness.get("/about", (_req: Request, res: Response) => res.redirect(301, `${SITE_BASE}/quem-somos`));
rotasAgentReadiness.get("/contact", (_req: Request, res: Response) => res.redirect(301, `${SITE_BASE}/contato`));
rotasAgentReadiness.get("/privacy", (_req: Request, res: Response) => res.redirect(301, `${SITE_BASE}/politica-de-privacidade`));
rotasAgentReadiness.get("/terms", (_req: Request, res: Response) => res.redirect(301, `${SITE_BASE}/termos-de-uso`));

// 5-11, 13-15. Raiz do gateway: negociação Markdown / HTML Institucional Zero-Disclosure / JSON
rotasAgentReadiness.get("/", (req: Request, res: Response) => {
  res.removeHeader("X-Robots-Tag");
  res.setHeader("Link", LINK_HEADER_VALUE);
  res.setHeader("Vary", "Accept, Origin");

  const accept = String(req.headers["accept"] || "").toLowerCase();

  if (accept.includes("text/markdown")) {
    res.setHeader("Content-Type", "text/markdown; charset=utf-8");
    res.status(200).send(LLMS_TXT_CONTENT);
    return;
  }

  if (accept.includes("text/html") || (!accept.includes("application/json") && !req.xhr)) {
    res.setHeader(
      "Content-Security-Policy",
      `default-src 'self'; base-uri 'self'; object-src 'none'; frame-ancestors 'none'; style-src 'self' 'unsafe-inline'; script-src 'self' 'unsafe-inline'; connect-src 'self' ${API_BASE}; form-action 'self' ${SITE_BASE}`
    );
    res.setHeader("Content-Type", "text/html; charset=utf-8");
    res.status(200).send(renderizarHtmlGatewayPublico(""));
    return;
  }

  res.status(200).json({
    sucesso: true,
    status: "operacional",
    site: SITE_BASE,
    llms: `${API_BASE}/llms.txt`,
    mcpServerCard: `${API_BASE}/.well-known/mcp/server-card.json`,
  });
});
