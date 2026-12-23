import { Request, Response } from "express";
import dns from "dns/promises";
import net from "net";
import { bancoDeDados } from "../infraestrutura/banco-de-dados/conexao";
import { servicoEmail } from "../servicos/servico-email";

function isPrivateOrReservedIp(ipRaw: string): boolean {
  let ip = String(ipRaw || "").trim().toLowerCase();
  if (ip.startsWith("::ffff:")) {
    ip = ip.slice(7);
  }
  if (!net.isIP(ip)) return true;
  if (
    ip === "::" ||
    ip === "::1" ||
    ip.startsWith("fe80:") ||
    ip.startsWith("fc") ||
    ip.startsWith("fd") ||
    ip.startsWith("ff")
  ) {
    return true;
  }
  const parts = ip.split(".").map(Number);
  if (parts.length !== 4) return false;
  const [a, b] = parts;
  if (a === 10 || a === 127 || a === 0) return true;
  if (a === 169 && b === 254) return true;
  if (a === 172 && b >= 16 && b <= 31) return true;
  if (a === 192 && b === 168) return true;
  if (a === 100 && b >= 64 && b <= 127) return true;
  if (a >= 224) return true; // Multicast & Broadcast (224.0.0.0 - 255.255.255.255)
  return false;
}

function normalizarUrlPublica(raw: string): URL | null {
  const limpo = String(raw || "").trim();
  if (!limpo || limpo.length > 250) return null;
  const comEsquema = /^https?:\/\//i.test(limpo) ? limpo : `https://${limpo}`;
  try {
    const parsed = new URL(comEsquema);
    if (parsed.protocol !== "https:" && parsed.protocol !== "http:") return null;
    if (parsed.username || parsed.password) return null;
    if (parsed.port && parsed.port !== "80" && parsed.port !== "443") return null;
    const host = parsed.hostname.toLowerCase();
    if (
      !host ||
      !host.includes(".") ||
      host === "localhost" ||
      host.endsWith(".local") ||
      host.endsWith(".internal") ||
      net.isIP(host)
    ) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

async function validarDnsPublico(hostname: string): Promise<"OK" | "BLOQUEADO" | "NAO_ENCONTRADO"> {
  try {
    const resolved = await dns.lookup(hostname, { all: true });
    if (!resolved.length || resolved.some((r) => isPrivateOrReservedIp(r.address))) {
      return "BLOQUEADO";
    }
    return "OK";
  } catch {
    return "NAO_ENCONTRADO";
  }
}

async function fetchSeguroSemSsrf(
  urlInicial: URL,
  signal: AbortSignal,
  maxRedirects = 3
): Promise<{ resp: globalThis.Response; urlFinal: string }> {
  let urlAtual = urlInicial;

  for (let salto = 0; salto <= maxRedirects; salto++) {
    const resp = await fetch(urlAtual.toString(), {
      method: "GET",
      redirect: "manual",
      signal,
      headers: {
        "User-Agent": "intervia-SiteAuditor/1.0 (+https://intervia.net.br/auditoria-site)",
        Accept: "text/html,application/xhtml+xml",
      },
    });

    if ([301, 302, 303, 307, 308].includes(resp.status)) {
      const location = resp.headers.get("location");
      if (!location || salto === maxRedirects) {
        return { resp, urlFinal: urlAtual.toString() };
      }

      let proximaUrl: URL | null = null;
      try {
        proximaUrl = normalizarUrlPublica(new URL(location, urlAtual).toString());
      } catch {
        proximaUrl = null;
      }

      if (!proximaUrl) {
        throw new Error("REDIRECT_BLOQUEADO");
      }

      const statusDns = await validarDnsPublico(proximaUrl.hostname);
      if (statusDns !== "OK") {
        throw new Error("REDIRECT_BLOQUEADO");
      }

      urlAtual = proximaUrl;
      continue;
    }

    return { resp, urlFinal: urlAtual.toString() };
  }

  throw new Error("REDIRECT_LIMITE");
}

export const controladorFerramentasGrowth = {
  /**
   * POST /api/ferramentas/auditoria-site
   * Analisa HTTPS, TTFB, SEO técnico, Mobile e Segurança básica de um domínio público.
   */
  async auditarSite(req: Request, res: Response) {
    const urlInput = String(req.body?.url || "");
    const parsed = normalizarUrlPublica(urlInput);
    if (!parsed) {
      return res.status(400).json({
        sucesso: false,
        erro: {
          codigo: "URL_INVALIDA",
          mensagem: "Informe um domínio válido (ex.: suaempresa.com.br).",
        },
      });
    }

    // Proteção SSRF: bloqueia qualquer hostname que resolva para IP privado/interno
    const statusDnsInicial = await validarDnsPublico(parsed.hostname);
    if (statusDnsInicial === "BLOQUEADO") {
      return res.status(400).json({
        sucesso: false,
        erro: {
          codigo: "DOMINIO_BLOQUEADO",
          mensagem: "Domínio inválido ou não acessível publicamente.",
        },
      });
    }
    if (statusDnsInicial === "NAO_ENCONTRADO") {
      return res.status(400).json({
        sucesso: false,
        erro: {
          codigo: "DNS_NAO_ENCONTRADO",
          mensagem: "Não foi possível localizar esse domínio na internet. Verifique a digitação.",
        },
      });
    }

    const inicio = Date.now();
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 8500);

    try {
      const { resp, urlFinal } = await fetchSeguroSemSsrf(parsed, controller.signal, 3);
      const ttfbMs = Date.now() - inicio;
      const html = (await resp.text()).slice(0, 220_000);
      clearTimeout(timer);

      const usaHttps = urlFinal.startsWith("https://");
      const temTitle = /<title[^>]*>([^<]{4,})<\/title>/i.test(html);
      const tituloMatch = html.match(/<title[^>]*>([^<]+)<\/title>/i);
      const tituloPagina = tituloMatch ? tituloMatch[1].trim().slice(0, 120) : "";
      const temDescription = /<meta[^>]+name=["']description["'][^>]+content=["'][^"']{20,}/i.test(html) ||
        /<meta[^>]+content=["'][^"']{20,}[^>]+name=["']description["']/i.test(html);
      const temH1 = /<h1[^>]*>[\s\S]{2,}<\/h1>/i.test(html);
      const temViewport = /<meta[^>]+name=["']viewport["']/i.test(html);
      const temOgTitle = /property=["']og:title["']/i.test(html);
      const temSchemaJsonLd = /application\/ld\+json/i.test(html);
      const temHsts = Boolean(resp.headers.get("strict-transport-security"));
      const temNoSniff = Boolean(resp.headers.get("x-content-type-options"));

      // Pontuação por pilar (0 a 100)
      const notaPerformance = ttfbMs <= 400 ? 96 : ttfbMs <= 800 ? 84 : ttfbMs <= 1500 ? 68 : ttfbMs <= 2500 ? 52 : 35;
      const notaSeo =
        (temTitle ? 25 : 0) +
        (temDescription ? 25 : 0) +
        (temH1 ? 20 : 0) +
        (temOgTitle ? 15 : 0) +
        (temSchemaJsonLd ? 15 : 0);
      const notaMobile = temViewport ? (ttfbMs <= 1200 ? 92 : 76) : 35;
      const notaSeguranca = (usaHttps ? 60 : 10) + (temHsts ? 20 : 0) + (temNoSniff ? 20 : 0);
      const notaGeral = Math.round(
        notaPerformance * 0.3 + notaSeo * 0.3 + notaMobile * 0.2 + notaSeguranca * 0.2
      );

      const gargalos: Array<{ titulo: string; impacto: "ALTO" | "MEDIO"; solucao: string }> = [];
      if (!usaHttps) {
        gargalos.push({
          titulo: "Site sem HTTPS/SSL ativo",
          impacto: "ALTO",
          solucao: "O Google marca o site como 'Não Seguro' e bloqueia conversões. Ative SSL com redirecionamento forçado.",
        });
      }
      if (ttfbMs > 800) {
        gargalos.push({
          titulo: `Tempo de resposta lento (${ttfbMs}ms)`,
          impacto: "ALTO",
          solucao: "Cada segundo extra derruba até 20% das vendas no celular. Migre para arquitetura Next.js com cache/CDN.",
        });
      }
      if (!temSchemaJsonLd) {
        gargalos.push({
          titulo: "Sem Dados Estruturados (Schema.org / IA)",
          impacto: "MEDIO",
          solucao: "Sem JSON-LD, Google, ChatGPT e Gemini têm dificuldade para recomendar sua empresa nas respostas.",
        });
      }
      if (!temDescription || !temTitle) {
        gargalos.push({
          titulo: "Meta Title ou Meta Description ausentes/curtos",
          impacto: "ALTO",
          solucao: "Prejudica diretamente a taxa de cliques (CTR) no Google Pesquisa.",
        });
      }
      if (!temViewport) {
        gargalos.push({
          titulo: "Site sem adaptação Mobile (Viewport)",
          impacto: "ALTO",
          solucao: "Mais de 75% dos acessos vêm do celular; layout não responsivo gera abandono imediato.",
        });
      }
      if (!temHsts || !temNoSniff) {
        gargalos.push({
          titulo: "Cabeçalhos de segurança HTTP incompletos",
          impacto: "MEDIO",
          solucao: "Configure HSTS e X-Content-Type-Options (padrão OWASP) para proteger visitantes e marca.",
        });
      }

      return res.json({
        sucesso: true,
        dados: {
          urlAnalisada: urlFinal,
          statusHttp: resp.status,
          tituloPagina,
          ttfbMs,
          notaGeral,
          pilares: {
            performance: notaPerformance,
            seo: notaSeo,
            mobile: notaMobile,
            seguranca: notaSeguranca,
          },
          itens: {
            usaHttps,
            temTitle,
            temDescription,
            temH1,
            temViewport,
            temOgTitle,
            temSchemaJsonLd,
            temHsts,
            temNoSniff,
          },
          gargalos: gargalos.slice(0, 4),
        },
      });
    } catch {
      clearTimeout(timer);
      return res.status(422).json({
        sucesso: false,
        erro: {
          codigo: "SITE_INACESSIVEL",
          mensagem: "Não conseguimos acessar o site dentro do tempo limite (8s). Ele pode estar fora do ar ou bloqueando verificações.",
        },
      });
    }
  },

  /**
   * POST /api/ferramentas/boletim-money
   * Cadastra interessados no Boletim Diário Boi Gordo, Soja, Milho & Dólar (08h).
   */
  async inscreverBoletimMoney(req: Request, res: Response) {
    const nome = String(req.body?.nome || "").trim().slice(0, 100);
    const email = String(req.body?.email || "").trim().toLowerCase().slice(0, 150);
    const whatsapp = String(req.body?.whatsapp || "").trim().slice(0, 30);
    const perfil = String(req.body?.perfil || "Produtor Rural / Empresário").trim().slice(0, 60);

    if (!nome || !email || !email.includes("@")) {
      return res.status(400).json({
        sucesso: false,
        erro: {
          codigo: "DADOS_INVALIDOS",
          mensagem: "Informe seu nome e um e-mail válido para receber o boletim diário.",
        },
      });
    }

    await bancoDeDados.formularioContato.create({
      data: {
        nome,
        email,
        telefone: whatsapp || null,
        assunto: `[Boletim Money Agro] ${perfil}`,
        mensagem: `Inscrição no Boletim Diário Boi Gordo, Soja, Milho & Dólar (08h). Perfil: ${perfil}. WhatsApp: ${whatsapp || "não informado"}.`,
        origem: "BOLETIM_MONEY_AGRO",
      },
    });

    await servicoEmail.dispararEmailTransacional({
      para: email,
      assunto: "Boletim Intervia Money & Agro ativado — Cotações diárias às 08h",
      corpoHtml: `
        <div style="font-family:Arial,sans-serif;max-width:560px;margin:0 auto;padding:24px;background:#f8fafc;border-radius:16px;">
          <h2 style="color:#1e3a8a;margin:0 0 12px;">Bem-vindo(a) ao Boletim Intervia Money &amp; Agro!</h2>
          <p style="color:#334155;font-size:14px;line-height:1.6;">Olá, <strong>${nome}</strong>! Sua inscrição foi confirmada.</p>
          <p style="color:#334155;font-size:14px;line-height:1.6;">Você pode acompanhar a qualquer momento as cotações em tempo real de <strong>Boi Gordo, Soja, Milho (Barra do Garças / MT), Dólar, Selic e B3</strong> diretamente no nosso terminal:</p>
          <p style="margin:20px 0;"><a href="https://intervia.net.br/money" style="background:#1a73e8;color:#fff;padding:12px 20px;border-radius:10px;text-decoration:none;font-weight:bold;">Abrir Terminal Intervia Money →</a></p>
          <p style="color:#64748b;font-size:12px;">INTERVIA SOLUCOES DE INFORMATICA LTDA • Engenharia de Software, AgroTech &amp; IA • Barra do Garças - MT</p>
        </div>
      `,
      textoPlano: `Olá ${nome}, sua inscrição no Boletim Intervia Money & Agro foi confirmada! Acesse: https://intervia.net.br/money`,
    });

    return res.status(201).json({
      sucesso: true,
      dados: {
        mensagem: "Inscrição confirmada! Enviamos um e-mail de boas-vindas com acesso rápido ao terminal.",
      },
    });
  },

  /**
   * POST /api/ferramentas/proposta-pdf-email
   * Salva o lead da Calculadora de Projeto e envia Proposta Executiva por e-mail.
   */
  async enviarPropostaCalculadora(req: Request, res: Response) {
    const nome = String(req.body?.nome || "").trim().slice(0, 100);
    const email = String(req.body?.email || "").trim().toLowerCase().slice(0, 150);
    const whatsapp = String(req.body?.whatsapp || "").trim().slice(0, 30);
    const tipoProjeto = String(req.body?.tipoProjeto || "Software Sob Medida").trim().slice(0, 120);
    const faixaInvestimento = String(req.body?.faixaInvestimento || "Sob consulta").trim().slice(0, 120);
    const prazoEstimado = String(req.body?.prazoEstimado || "30 a 60 dias").trim().slice(0, 80);
    const recursos = Array.isArray(req.body?.recursos)
      ? req.body.recursos.map((r: unknown) => String(r).slice(0, 80)).slice(0, 15)
      : [];

    if (!nome || !email || !email.includes("@")) {
      return res.status(400).json({
        sucesso: false,
        erro: {
          codigo: "DADOS_INVALIDOS",
          mensagem: "Informe seu nome e e-mail para receber a proposta executiva.",
        },
      });
    }

    await bancoDeDados.formularioContato.create({
      data: {
        nome,
        email,
        telefone: whatsapp || null,
        assunto: `[Proposta Calculadora] ${tipoProjeto}`,
        mensagem: `Tipo: ${tipoProjeto}\nInvestimento estimado: ${faixaInvestimento}\nPrazo: ${prazoEstimado}\nRecursos: ${recursos.join(", ") || "Padrão"}`,
        origem: "CALCULADORA_PROPOSTA_PDF",
      },
    });

    const listaHtml = recursos.length
      ? `<ul style="color:#334155;font-size:13px;line-height:1.7;">${recursos.map((r: string) => `<li>${r}</li>`).join("")}</ul>`
      : "";

    const corpoHtml = `
      <div style="font-family:Arial,sans-serif;max-width:600px;margin:0 auto;padding:28px;background:#ffffff;border:1px solid #e2e8f0;border-radius:16px;">
        <div style="background:linear-gradient(90deg,#1a73e8,#4f46e5,#7c3aed);padding:18px 22px;border-radius:12px;color:#ffffff;">
          <div style="font-size:11px;text-transform:uppercase;letter-spacing:1.4px;opacity:0.9;">Proposta Executiva Preliminar</div>
          <h2 style="margin:6px 0 0;font-size:20px;">${tipoProjeto}</h2>
        </div>
        <p style="color:#334155;font-size:14px;line-height:1.6;margin-top:20px;">Olá, <strong>${nome}</strong>! Segue o resumo técnico gerado pela Calculadora de Projetos da <strong>INTERVIA SOLUCOES DE INFORMATICA LTDA</strong> (CNPJ 10.388.952/0001-88):</p>
        <table style="width:100%;border-collapse:collapse;margin:16px 0;font-size:13px;">
          <tr><td style="padding:10px;border-bottom:1px solid #e2e8f0;color:#64748b;">Investimento Estimado</td><td style="padding:10px;border-bottom:1px solid #e2e8f0;font-weight:bold;color:#0f172a;">${faixaInvestimento}</td></tr>
          <tr><td style="padding:10px;border-bottom:1px solid #e2e8f0;color:#64748b;">Prazo Estimado</td><td style="padding:10px;border-bottom:1px solid #e2e8f0;font-weight:bold;color:#0f172a;">${prazoEstimado}</td></tr>
        </table>
        ${listaHtml ? `<p style="font-size:13px;font-weight:bold;color:#0f172a;margin-bottom:6px;">Módulos &amp; Recursos Selecionados:</p>${listaHtml}` : ""}
        <div style="margin:24px 0;text-align:center;">
          <a href="https://intervia.net.br/agendamento" style="display:inline-block;background:#1a73e8;color:#ffffff;padding:13px 24px;border-radius:10px;text-decoration:none;font-weight:bold;">Agendar Reunião de Validação (30 min • Google Meet) →</a>
        </div>
        <p style="color:#64748b;font-size:11px;border-top:1px solid #e2e8f0;padding-top:12px;">INTERVIA SOLUCOES DE INFORMATICA LTDA • Rua C, Quadra 32, Lote 14, Jardim Ouro Fino — Barra do Garças - MT • WhatsApp: (66) 9 8413-0316</p>
      </div>
    `;

    const resEmail = await servicoEmail.dispararEmailTransacional({
      para: email,
      assunto: `Sua Proposta Executiva: ${tipoProjeto} — Intervia`,
      corpoHtml,
      textoPlano: `Proposta Executiva — ${tipoProjeto}\nInvestimento estimado: ${faixaInvestimento}\nPrazo: ${prazoEstimado}\nAgende sua validação: https://intervia.net.br/agendamento`,
    });

    await servicoEmail.dispararEmailTransacional({
      para: process.env.GOOGLE_CALENDAR_ADMIN_EMAIL || "intervia@gmail.com",
      assunto: `[Lead Calculadora] ${nome} — ${tipoProjeto} (${faixaInvestimento})`,
      corpoHtml,
      textoPlano: `Novo lead da Calculadora: ${nome} (${email} | ${whatsapp}) — ${tipoProjeto} — ${faixaInvestimento}`,
    });

    return res.status(201).json({
      sucesso: true,
      dados: {
        emailEnviado: resEmail.enviado,
        mensagem: "Proposta executiva enviada com sucesso para o seu e-mail!",
      },
    });
  },
};
