import { Request, Response } from "express";
import { bancoDeDados } from "../infraestrutura/banco-de-dados/conexao";
import { validacaoConfiguracao, validacaoConfiguracaoLote } from "../validacoes/validacoes";

const CHAVES_PRIVADAS_BLOQUEADAS = new Set([
  "google_service_account_json",
  "google_analytics_property_id",
  "google_analytics_account_id",
]);

const PREFIXOS_PRIVADOS = [
  "secret_",
  "private_",
  "smtp_",
  "token_",
  "key_",
  "senha_",
  "ga4_",
  "gbp_",
  "meta_social_",
  "oauth_",
  "nfse_",
  "certificado_",
];

const PREFIXOS_PUBLICOS_PERMITIDOS = ["empresa_", "home_", "social_", "site_"];

const CHAVES_PUBLICAS_EXATAS = new Set([
  "email_contato",
  "telefone",
  "whatsapp",
  "endereco",
  "instagram",
  "facebook",
  "linkedin",
  "github",
  "google_analytics_id",
  "meta_pixel_id",
  "gtm_id",
]);

export function ehChavePrivadaConfiguracao(chave: string): boolean {
  const normalizada = chave.toLowerCase().trim();
  if (CHAVES_PRIVADAS_BLOQUEADAS.has(normalizada)) return true;
  return PREFIXOS_PRIVADOS.some((prefixo) => normalizada.startsWith(prefixo));
}

export function ehChavePublicaPermitida(chave: string): boolean {
  const normalizada = chave.toLowerCase().trim();
  if (!normalizada || ehChavePrivadaConfiguracao(normalizada)) return false;
  if (CHAVES_PUBLICAS_EXATAS.has(normalizada)) return true;
  return PREFIXOS_PUBLICOS_PERMITIDOS.some((prefixo) => normalizada.startsWith(prefixo));
}

export const CHAVES_PADRAO_SISTEMA: Array<{ chave: string; valor: string; descricao: string }> = [
  {
    chave: "empresa_razao_social",
    valor: "INTERVIA SOLUCOES DE INFORMATICA LTDA",
    descricao: "Razão social oficial registrada na Receita Federal",
  },
  {
    chave: "empresa_nome_fantasia",
    valor: "Intervia",
    descricao: "Nome de exibição comercial da marca",
  },
  {
    chave: "empresa_cnpj",
    valor: "10.388.952/0001-88",
    descricao: "CNPJ oficial da empresa exibido no rodapé e páginas legais",
  },
  {
    chave: "empresa_cnae_principal",
    valor: "61.10-8-03 - Desenvolvimento e licenciamento de programas de computador customizáveis",
    descricao: "CNAE principal da empresa",
  },
  {
    chave: "empresa_slogan_rodape",
    valor: "Engenharia de software de alta performance, produtos digitais escaláveis e soluções sob medida para empresas em crescimento.",
    descricao: "Descrição institucional exibida na coluna principal do rodapé",
  },
  {
    chave: "empresa_whatsapp",
    valor: "5566984130316",
    descricao: "Número do WhatsApp oficial com DDI e DDD (somente dígitos)",
  },
  {
    chave: "empresa_whatsapp_formatado",
    valor: "(66) 9 8413-0316",
    descricao: "Número do WhatsApp formatado para exibição no rodapé e páginas",
  },
  {
    chave: "empresa_whatsapp_mensagem_padrao",
    valor: "Olá! Acessei o site da Intervia e gostaria de solicitar uma proposta comercial.",
    descricao: "Mensagem inicial automática ao abrir conversa no WhatsApp",
  },
  {
    chave: "empresa_email_comercial",
    valor: "adm@intervia.net.br",
    descricao: "E-mail oficial de atendimento comercial exibido no rodapé",
  },
  {
    chave: "empresa_email_suporte",
    valor: "adm@intervia.net.br",
    descricao: "E-mail oficial de suporte técnico e encarregado de dados (DPO LGPD)",
  },
  {
    chave: "empresa_horario_atendimento",
    valor: "Segunda a Sexta, das 08h às 18h (Horário de Brasília - UTC-3)",
    descricao: "Horário oficial de atendimento comercial",
  },
  {
    chave: "empresa_endereco_resumido",
    valor: "Barra do Garças, MT - Brasil",
    descricao: "Cidade/Estado sede exibido no rodapé e Quem Somos",
  },
  {
    chave: "home_hero_badge",
    valor: "Software Sob Medida • Tráfego Pago (Google, Meta & TikTok) • CRM & IA 2026",
    descricao: "Texto do badge holográfico no topo do Hero da Homepage",
  },
  {
    chave: "home_hero_titulo_prefixo",
    valor: "Construímos soluções digitais que",
    descricao: "Primeira parte do título H1 da Homepage",
  },
  {
    chave: "home_hero_titulo_destaque",
    valor: "lideram o futuro",
    descricao: "Parte em destaque (gradiente aurora) do título H1 da Homepage",
  },
  {
    chave: "home_hero_subtitulo",
    valor: "Desenvolvemos aplicações web e mobile ultrarrápidas, gestão de tráfego pago de alta conversão (Google, Meta e TikTok Ads), CRMs inteligentes e agentes de inteligência artificial sob medida para acelerar suas vendas.",
    descricao: "Subtítulo principal do Hero da Homepage",
  },
  {
    chave: "home_hero_cta_1_texto",
    valor: "Tráfego Pago & Ads (Google & Meta)",
    descricao: "Texto do botão primário de destaque (Âmbar) do Hero",
  },
  {
    chave: "home_hero_cta_1_link",
    valor: "/trafego-pago",
    descricao: "Link do botão primário do Hero",
  },
  {
    chave: "home_hero_cta_2_texto",
    valor: "Desenvolvimento & Sistemas",
    descricao: "Texto do segundo botão do Hero",
  },
  {
    chave: "home_hero_cta_2_link",
    valor: "/contato",
    descricao: "Link do segundo botão do Hero",
  },
  {
    chave: "home_hero_cta_3_texto",
    valor: "CRM WhatsApp & IA",
    descricao: "Texto do terceiro botão (Esmeralda) do Hero",
  },
  {
    chave: "home_hero_cta_3_link",
    valor: "/crm-whatsapp-ia",
    descricao: "Link do terceiro botão do Hero",
  },
  {
    chave: "empresa_metrica_roas_medio",
    valor: "4.8x",
    descricao: "ROAS médio histórico em campanhas de tráfego pago",
  },
  {
    chave: "empresa_metrica_sla_disponibilidade",
    valor: "99.98%",
    descricao: "SLA de disponibilidade dos sistemas em produção",
  },
  {
    chave: "empresa_metrica_retencao_clientes",
    valor: "98.5%",
    descricao: "Índice de retenção e satisfação dos clientes",
  },
  {
    chave: "empresa_metrica_latencia_media",
    valor: "< 80ms",
    descricao: "Latência média de resposta das aplicações web",
  },
  {
    chave: "social_linkedin",
    valor: "https://linkedin.com/company/intervia",
    descricao: "URL oficial do LinkedIn no rodapé",
  },
  {
    chave: "social_instagram",
    valor: "https://www.instagram.com/intervianet/",
    descricao: "URL oficial do Instagram no rodapé",
  },
  {
    chave: "social_whatsapp_direto",
    valor: "https://wa.me/5566984130316",
    descricao: "Link direto do ícone de WhatsApp no rodapé",
  },
];

let cacheConfiguracoesPublicas: { dados: Record<string, string>; timestamp: number } | null = null;
const CACHE_TTL_MS = 60 * 1000;
let autoSeedExecutado = false;

export function invalidarCacheConfiguracoes(): void {
  cacheConfiguracoesPublicas = null;
}

async function garantirChavesPadrao(): Promise<void> {
  if (autoSeedExecutado) return;
  try {
    const existentes = await bancoDeDados.configuracaoSite.findMany({
      select: { chave: true },
    });
    const conjuntoExistente = new Set(existentes.map((e) => e.chave));
    const faltantes = CHAVES_PADRAO_SISTEMA.filter((item) => !conjuntoExistente.has(item.chave));

    if (faltantes.length > 0) {
      for (const item of faltantes) {
        await bancoDeDados.configuracaoSite.upsert({
          where: { chave: item.chave },
          update: {},
          create: item,
        });
      }
    }
    autoSeedExecutado = true;
  } catch (err) {
    console.warn("[controladorConfiguracoes] Auto-seed de chaves padrão ignorado:", err);
  }
}

function formatarResposta(config: any) {
  const chaveNorm = String(config.chave || "").toLowerCase();
  const ehSegredo =
    chaveNorm === "google_service_account_json" ||
    /(secret|token|key|senha|private|service_account|certificado)/.test(chaveNorm);
  return {
    id: config.id,
    chave: config.chave,
    valor: ehSegredo ? "" : config.valor,
    descricao: config.descricao,
    dataAtualizacao: config.dataAtualizacao,
  };
}

export const controladorConfiguracoes = {
  async listar(_requisicao: Request, resposta: Response): Promise<void> {
    if (cacheConfiguracoesPublicas && Date.now() - cacheConfiguracoesPublicas.timestamp < CACHE_TTL_MS) {
      resposta.setHeader("X-Cache", "HIT");
      resposta.json({
        sucesso: true,
        dados: cacheConfiguracoesPublicas.dados,
      });
      return;
    }

    try {
      await garantirChavesPadrao();
      const configuracoes = await bancoDeDados.configuracaoSite.findMany({
        orderBy: [{ chave: "asc" }],
      });

      const mapaPublico = configuracoes.reduce((acc: Record<string, string>, c: any) => {
        if (ehChavePublicaPermitida(c.chave)) {
          acc[c.chave] = c.valor;
        }
        return acc;
      }, {});

      // Garante que qualquer chave padrão sempre tenha valor de fallback
      for (const padrao of CHAVES_PADRAO_SISTEMA) {
        if (mapaPublico[padrao.chave] === undefined) {
          mapaPublico[padrao.chave] = padrao.valor;
        }
      }

      cacheConfiguracoesPublicas = {
        dados: mapaPublico,
        timestamp: Date.now(),
      };

      resposta.json({
        sucesso: true,
        dados: mapaPublico,
      });
    } catch {
      const fallback = CHAVES_PADRAO_SISTEMA.reduce((acc: Record<string, string>, item) => {
        acc[item.chave] = item.valor;
        return acc;
      }, {});
      resposta.json({
        sucesso: true,
        dados: fallback,
      });
    }
  },

  async listarAdmin(_requisicao: Request, resposta: Response): Promise<void> {
    await garantirChavesPadrao();
    const configuracoes = await bancoDeDados.configuracaoSite.findMany({
      orderBy: [{ chave: "asc" }],
    });
    resposta.json({ sucesso: true, dados: configuracoes.map(formatarResposta) });
  },

  async buscarPorChave(requisicao: Request, resposta: Response): Promise<void> {
    const chave = String(requisicao.params.chave || "").trim();

    // Allowlist estrita para acesso público a configurações (Zero-Trust Security / CWE-200)
    if (!ehChavePublicaPermitida(chave)) {
      resposta.status(404).json({
        sucesso: false,
        erro: { codigo: "NAO_ENCONTRADO", mensagem: "Configuração não encontrada." },
      });
      return;
    }

    await garantirChavesPadrao();
    const config = await bancoDeDados.configuracaoSite.findUnique({ where: { chave } });
    if (!config) {
      if (chave === "google_analytics_id" || chave === "meta_pixel_id" || chave === "gtm_id") {
        resposta.json({ sucesso: true, dados: { [chave]: "" } });
        return;
      }
      resposta.status(404).json({
        sucesso: false,
        erro: { codigo: "NAO_ENCONTRADO", mensagem: "Configuração não encontrada." },
      });
      return;
    }
    resposta.json({ sucesso: true, dados: { [chave]: config.valor } });
  },

  async atualizar(requisicao: Request, resposta: Response): Promise<void> {
    const chave = String(requisicao.params.chave || "").trim();
    const resultado = validacaoConfiguracao.safeParse(requisicao.body);

    if (!resultado.success) {
      resposta.status(400).json({
        sucesso: false,
        erro: {
          codigo: "VALIDACAO_FALHOU",
          mensagem: "Dados inválidos.",
          detalhes: resultado.error.issues.map((e: any) => ({
            campo: e.path.join("."),
            mensagem: e.message,
          })),
        },
      });
      return;
    }

    const config = await bancoDeDados.configuracaoSite.upsert({
      where: { chave },
      create: { chave, ...resultado.data },
      update: resultado.data,
    });

    invalidarCacheConfiguracoes();

    resposta.json({
      sucesso: true,
      dados: formatarResposta(config),
      mensagem: "Configuração atualizada com sucesso.",
    });
  },

  async atualizarLote(requisicao: Request, resposta: Response): Promise<void> {
    const resultado = validacaoConfiguracaoLote.safeParse(requisicao.body);

    if (!resultado.success) {
      resposta.status(400).json({
        sucesso: false,
        erro: {
          codigo: "VALIDACAO_FALHOU",
          mensagem: "Dados do lote inválidos.",
          detalhes: resultado.error.issues.map((e: any) => ({
            campo: e.path.join("."),
            mensagem: e.message,
          })),
        },
      });
      return;
    }

    const atualizados = [];
    for (const item of resultado.data.itens) {
      const chaveLimpa = item.chave.trim();
      const registro = await bancoDeDados.configuracaoSite.upsert({
        where: { chave: chaveLimpa },
        create: {
          chave: chaveLimpa,
          valor: item.valor,
          descricao: item.descricao || null,
        },
        update: {
          valor: item.valor,
          ...(item.descricao !== undefined ? { descricao: item.descricao } : {}),
        },
      });
      atualizados.push(formatarResposta(registro));
    }

    invalidarCacheConfiguracoes();

    resposta.json({
      sucesso: true,
      dados: atualizados,
      mensagem: "Configurações salvas com sucesso!",
    });
  },
};
