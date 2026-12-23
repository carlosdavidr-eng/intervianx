import { SanitizadorConteudoSeo, sanitizadorConteudoSeo } from "./sanitizador-conteudo-seo";

export type TipoAcaoSeoAutonoma =
  | "META_OVERRIDE"
  | "FAQ_ESTRATEGICA"
  | "ALERTA_CRO_UX"
  | "DEFESA_CTR";

export type ImpactoEstimadoSeo = "ALTO" | "MEDIO" | "BAIXO";

export interface ConsultaGscEntrada {
  consulta: string;
  cliques: number;
  impressoes: number;
  ctr: number;
  posicao: number;
}

export interface PaginaGscEntrada {
  pagina: string;
  cliques: number;
  impressoes: number;
  ctr: number;
  posicao: number;
}

export interface PalavraChaveMonitoradaEntrada {
  palavraChave: string;
  cidadeRegiao: string;
  urlAlvo: string;
  posicaoGoogle: number | null;
}

export interface PaginaGa4Entrada {
  caminho: string;
  titulo: string;
  visualizacoes: number;
  usuarios: number;
  tempoMedioSegundos?: number;
}

export interface ContextoAnaliseSeo {
  consultasGsc: ConsultaGscEntrada[];
  paginasGsc: PaginaGscEntrada[];
  palavrasMonitoradas: PalavraChaveMonitoradaEntrada[];
  topPaginasGa4: PaginaGa4Entrada[];
  taxaRejeicaoGeralGa4: number;
  overridesAtivos: Map<string, { metaTitulo: string; metaDescricao: string }>;
  perguntasFaqExistentes: Set<string>;
}

export interface PropostaDecisaoSeo {
  tipoAcao: TipoAcaoSeoAutonoma;
  caminhoAlvo: string;
  palavraChaveAlvo: string | null;
  diagnostico: string;
  justificativaDados: string;
  valorAnterior: Record<string, any> | null;
  valorProposto: Record<string, any>;
  impactoEstimado: ImpactoEstimadoSeo;
  confiancaScore: number;
}

/**
 * Classe de Domínio: MotorDecisaoSeo
 * Analisa sinais reais (GSC + GA4 + Palavras-Chave Locais do Vale do Araguaia)
 * e produz propostas determinísticas, auditáveis e sanitizadas para alavancar
 * o posicionamento ao 1º lugar em Barra do Garças - MT, Pontal do Araguaia - MT e Aragarças - GO.
 */
export class MotorDecisaoSeo {
  private readonly sanitizador: SanitizadorConteudoSeo;

  constructor(sanitizador: SanitizadorConteudoSeo = sanitizadorConteudoSeo) {
    this.sanitizador = sanitizador;
  }

  public avaliarOportunidades(ctx: ContextoAnaliseSeo): PropostaDecisaoSeo[] {
    const propostas: PropostaDecisaoSeo[] = [];
    const rotasJaPropostasMeta = new Set<string>();

    // 1. Oportunidades Quick Win (GSC: Posição 4 a 15 com impressões relevantes)
    for (const pagina of ctx.paginasGsc) {
      const rota = this.sanitizador.sanitizarCaminhoRota(pagina.pagina);
      if (rotasJaPropostasMeta.has(rota)) continue;

      if (pagina.posicao >= 4 && pagina.posicao <= 15 && pagina.impressoes >= 25) {
        const anterior = ctx.overridesAtivos.get(rota) || null;
        const { metaTitulo, metaDescricao } = this.gerarMetaOtimizadaPorRota(rota, null);
        propostas.push({
          tipoAcao: "META_OVERRIDE",
          caminhoAlvo: rota,
          palavraChaveAlvo: this.inferirPalavraPorRota(rota),
          diagnostico: `Página ${rota} está em posição média ${pagina.posicao.toFixed(1)} com ${pagina.impressoes} impressões (zona de Quick Win Top 3).`,
          justificativaDados: `GSC 28d: ${pagina.impressoes} impressões, ${pagina.cliques} cliques, CTR ${pagina.ctr.toFixed(2)}%, Posição ${pagina.posicao.toFixed(1)}. Otimizar título e descrição com intenção local eleva CTR e empurra para o Top 3.`,
          valorAnterior: anterior,
          valorProposto: { metaTitulo, metaDescricao },
          impactoEstimado: "ALTO",
          confiancaScore: Math.min(94, Math.round(78 + Math.min(16, pagina.impressoes / 15))),
        });
        rotasJaPropostasMeta.add(rota);
      } else if (pagina.posicao > 0 && pagina.posicao <= 3.5 && pagina.impressoes >= 40 && pagina.ctr < 4.0) {
        // 2. Defesa de CTR em páginas já no Top 3
        const anterior = ctx.overridesAtivos.get(rota) || null;
        const { metaTitulo, metaDescricao } = this.gerarMetaOtimizadaPorRota(rota, "CTA");
        propostas.push({
          tipoAcao: "DEFESA_CTR",
          caminhoAlvo: rota,
          palavraChaveAlvo: this.inferirPalavraPorRota(rota),
          diagnostico: `Página ${rota} já ocupa Top 3 (pos. ${pagina.posicao.toFixed(1)}), mas o CTR está em ${pagina.ctr.toFixed(2)}% (abaixo da meta de 4%).`,
          justificativaDados: `Reforçar proposta de valor (Agendamento 30 min • Google Meet e autoridade local no Vale do Araguaia) no snippet aumenta cliques orgânicos sem depender de ganho de posição.`,
          valorAnterior: anterior,
          valorProposto: { metaTitulo, metaDescricao },
          impactoEstimado: "ALTO",
          confiancaScore: 88,
        });
        rotasJaPropostasMeta.add(rota);
      }
    }

    // 3. Oportunidades Regionais (Palavras-chave monitoradas de Barra do Garças, Pontal do Araguaia e Aragarças)
    for (const kw of ctx.palavrasMonitoradas) {
      const rota = this.sanitizador.sanitizarCaminhoRota(kw.urlAlvo);
      const pos = kw.posicaoGoogle;

      if (!rotasJaPropostasMeta.has(rota) && (pos === null || pos > 3)) {
        const anterior = ctx.overridesAtivos.get(rota) || null;
        const { metaTitulo, metaDescricao } = this.gerarMetaOtimizadaPorRota(rota, kw.palavraChave);
        propostas.push({
          tipoAcao: "META_OVERRIDE",
          caminhoAlvo: rota,
          palavraChaveAlvo: this.sanitizador.sanitizarTextoPuro(kw.palavraChave, 150),
          diagnostico: `Termo estratégico "${kw.palavraChave}" (${kw.cidadeRegiao}) ainda fora do Top 3 (${pos ? `pos. #${pos}` : "não rankeado no Top 10"}).`,
          justificativaDados: `Alinhamento semântico exato entre <title>, meta description e intenção comercial local em ${kw.cidadeRegiao} acelera a indexação e relevância no Local Pack.`,
          valorAnterior: anterior,
          valorProposto: { metaTitulo, metaDescricao },
          impactoEstimado: "ALTO",
          confiancaScore: 86,
        });
        rotasJaPropostasMeta.add(rota);
      }
    }

    // 4. Oportunidades de FAQ Estratégica (GEO + Rich Snippets) baseadas em buscas reais ou lacunas locais
    const faqsCandidatas = this.selecionarFaqsEstrategicas(ctx.consultasGsc, ctx.perguntasFaqExistentes);
    for (const faq of faqsCandidatas.slice(0, 2)) {
      propostas.push({
        tipoAcao: "FAQ_ESTRATEGICA",
        caminhoAlvo: faq.caminhoAlvo,
        palavraChaveAlvo: faq.palavraChave,
        diagnostico: `Lacuna de resposta direta (GEO / AI Overviews) identificada para "${faq.palavraChave}".`,
        justificativaDados: `Adicionar pergunta e resposta estruturada em JSON-LD FAQPage aumenta citações no Google AI Overviews, ChatGPT e Perplexity para buscas no Vale do Araguaia.`,
        valorAnterior: null,
        valorProposto: {
          pergunta: faq.pergunta,
          resposta: faq.resposta,
          categoria: faq.categoria,
        },
        impactoEstimado: "MEDIO",
        confiancaScore: 84,
      });
    }

    // 5. Alerta de UX / CRO (GA4: Páginas com alto tráfego e baixo engajamento)
    for (const pag of ctx.topPaginasGa4.slice(0, 6)) {
      const rota = this.sanitizador.sanitizarCaminhoRota(pag.caminho);
      const tempo = Number(pag.tempoMedioSegundos || 0);
      if (pag.visualizacoes >= 20 && tempo > 0 && tempo < 25) {
        propostas.push({
          tipoAcao: "ALERTA_CRO_UX",
          caminhoAlvo: rota,
          palavraChaveAlvo: null,
          diagnostico: `Tempo médio de engajamento baixo (${tempo}s) em ${rota} com ${pag.visualizacoes} visualizações recentes.`,
          justificativaDados: `GA4 indica abandono rápido antes da conversão. Recomenda-se reforçar CTA de Agendamento (30 min • Google Meet) acima da dobra e prova social local.`,
          valorAnterior: { tempoMedioSegundos: tempo, visualizacoes: pag.visualizacoes },
          valorProposto: {
            recomendacao: "Destacar CTA principal e prova social acima da dobra + validar velocidade LCP mobile.",
          },
          impactoEstimado: "MEDIO",
          confiancaScore: 76,
        });
        break; // 1 alerta UX prioritário por ciclo para evitar ruído
      }
    }

    // 6. Fallback inteligente: garante ao menos 1 recomendação hiperlocal acionável quando GSC ainda está acumulando histórico
    if (propostas.length === 0) {
      const rotasHiperlocais = [
        "/desenvolvimento-de-software-barra-do-garcas-mt",
        "/desenvolvimento-de-software-pontal-do-araguaia-mt",
        "/desenvolvimento-de-software-aragarcas-go",
      ];
      for (const rota of rotasHiperlocais) {
        if (!ctx.overridesAtivos.has(rota)) {
          const { metaTitulo, metaDescricao } = this.gerarMetaOtimizadaPorRota(rota, null);
          propostas.push({
            tipoAcao: "META_OVERRIDE",
            caminhoAlvo: rota,
            palavraChaveAlvo: this.inferirPalavraPorRota(rota),
            diagnostico: `Landing hiperlocal ${rota} pronta para calibração de snippet voltada à conversão no Local Pack.`,
            justificativaDados: `Otimização preventiva de CTR com chamada direta para reunião estratégica de 30 min via Google Meet e reforço geográfico no Vale do Araguaia.`,
            valorAnterior: null,
            valorProposto: { metaTitulo, metaDescricao },
            impactoEstimado: "MEDIO",
            confiancaScore: 82,
          });
          break;
        }
      }
    }

    return propostas.slice(0, 8);
  }

  private gerarMetaOtimizadaPorRota(
    rota: string,
    palavraChave: string | null
  ): { metaTitulo: string; metaDescricao: string } {
    if (rota.includes("barra-do-garcas")) {
      return {
        metaTitulo: this.sanitizador.sanitizarMetaTitulo(
          "Desenvolvimento de Software em Barra do Garças - MT"
        ),
        metaDescricao: this.sanitizador.sanitizarMetaDescricao(
          "Sistemas sob medida, CRM WhatsApp com IA, sites rápidos e tráfego pago em Barra do Garças - MT. Agende reunião gratuita de 30 min via Google Meet."
        ),
      };
    }

    if (rota.includes("pontal-do-araguaia")) {
      return {
        metaTitulo: this.sanitizador.sanitizarMetaTitulo(
          "Software, Sites e IA em Pontal do Araguaia - MT"
        ),
        metaDescricao: this.sanitizador.sanitizarMetaDescricao(
          "Desenvolvimento de sistemas web, automação WhatsApp com IA e Google Ads para empresas de Pontal do Araguaia - MT. Atendimento local e reunião em 30 min."
        ),
      };
    }

    if (rota.includes("aragarcas")) {
      return {
        metaTitulo: this.sanitizador.sanitizarMetaTitulo(
          "Desenvolvimento de Software e Sites em Aragarças - GO"
        ),
        metaDescricao: this.sanitizador.sanitizarMetaDescricao(
          "Engenharia de software, CRM com IA e tráfego pago para empresas de Aragarças - GO e Vale do Araguaia. Agende diagnóstico gratuito de 30 min."
        ),
      };
    }

    if (rota === "/servicos") {
      return {
        metaTitulo: this.sanitizador.sanitizarMetaTitulo(
          "Sistemas Sob Medida, CRM com IA e Tráfego Pago"
        ),
        metaDescricao: this.sanitizador.sanitizarMetaDescricao(
          "Conheça as soluções da Intervia: software sob medida, CRM WhatsApp com IA, sites de alta conversão e gestão de Google Ads no Vale do Araguaia."
        ),
      };
    }

    if (rota === "/agendamento") {
      return {
        metaTitulo: this.sanitizador.sanitizarMetaTitulo(
          "Agendar Reunião Gratuita (30 min • Google Meet)"
        ),
        metaDescricao: this.sanitizador.sanitizarMetaDescricao(
          "Reserve em 1 minuto sua reunião estratégica de 30 min com a Intervia. Link do Google Meet gerado na hora para projetos de software, IA e Ads."
        ),
      };
    }

    const baseTitulo =
      palavraChave && palavraChave !== "CTA"
        ? `${palavraChave} | Intervia`
        : "Software Sob Medida, CRM com IA e Sites | Vale do Araguaia";

    return {
      metaTitulo: this.sanitizador.sanitizarMetaTitulo(baseTitulo),
      metaDescricao: this.sanitizador.sanitizarMetaDescricao(
        "Intervia em Barra do Garças - MT, Pontal do Araguaia e Aragarças - GO: sistemas sob medida, CRM WhatsApp com IA e tráfego pago. Agende 30 min."
      ),
    };
  }

  private inferirPalavraPorRota(rota: string): string {
    if (rota.includes("barra-do-garcas")) return "desenvolvimento de software barra do garças";
    if (rota.includes("pontal-do-araguaia")) return "desenvolvimento de software pontal do araguaia";
    if (rota.includes("aragarcas")) return "desenvolvimento de software aragarças";
    if (rota === "/servicos") return "empresa de sistemas e automação com ia mato grosso";
    if (rota === "/agendamento") return "consultoria desenvolvimento de software vale do araguaia";
    return "software sob medida barra do garças";
  }

  private selecionarFaqsEstrategicas(
    consultasGsc: ConsultaGscEntrada[],
    perguntasExistentes: Set<string>
  ): Array<{
    caminhoAlvo: string;
    palavraChave: string;
    pergunta: string;
    resposta: string;
    categoria: string;
  }> {
    const bancoCandidatas = [
      {
        caminhoAlvo: "/desenvolvimento-de-software-barra-do-garcas-mt",
        palavraChave: "empresa de software barra do garças mt",
        pergunta: "A Intervia desenvolve sistemas sob medida presencialmente em Barra do Garças - MT?",
        resposta:
          "Sim. A Intervia tem sede em Barra do Garças - MT e atende presencialmente e via Google Meet empresas de Barra do Garças, Pontal do Araguaia - MT e Aragarças - GO, desenvolvendo sistemas web, ERPs, aplicativos e CRM com IA.",
        categoria: "SEO_LOCAL",
      },
      {
        caminhoAlvo: "/desenvolvimento-de-software-pontal-do-araguaia-mt",
        palavraChave: "criação de sites pontal do araguaia mt",
        pergunta: "Quanto tempo leva para criar um site profissional ou sistema para empresas de Pontal do Araguaia e Aragarças?",
        resposta:
          "Sites institucionais e landing pages de alta conversão são entregues em 10 a 20 dias úteis com SEO técnico e Google Analytics 4 integrados. Sistemas sob medida e CRM com IA seguem entregas quinzenais ágeis após reunião diagnóstica gratuita de 30 minutos.",
        categoria: "SEO_LOCAL",
      },
      {
        caminhoAlvo: "/",
        palavraChave: "crm whatsapp com ia barra do garças",
        pergunta: "Como funciona o CRM WhatsApp com Inteligência Artificial da Intervia?",
        resposta:
          "O CRM WhatsApp com IA atende leads 24 horas por dia, qualifica clientes automaticamente, agenda reuniões direto no Google Calendar com link do Google Meet e organiza todo o funil comercial em painel Kanban em tempo real.",
        categoria: "IA_AUTOMACAO",
      },
    ];

    // Prioriza FAQs que ainda não existam no banco
    const filtradas = bancoCandidatas.filter((item) => {
      const chaveNormalizada = item.pergunta.toLowerCase().trim();
      for (const existente of perguntasExistentes) {
        if (existente.includes(chaveNormalizada.slice(0, 35))) {
          return false;
        }
      }
      return true;
    });

    // Enriquece com alguma consulta real do GSC em formato de pergunta, se houver
    for (const c of consultasGsc) {
      if (c.impressoes >= 15 && /^(como|quanto|qual|onde|melhor)/i.test(c.consulta.trim())) {
        const perguntaLimpa = this.sanitizador.sanitizarTextoPuro(
          c.consulta.endsWith("?") ? c.consulta : `${c.consulta}?`,
          200
        );
        const chave = perguntaLimpa.toLowerCase();
        if (!perguntasExistentes.has(chave)) {
          filtradas.unshift({
            caminhoAlvo: "/",
            palavraChave: this.sanitizador.sanitizarTextoPuro(c.consulta, 150),
            pergunta: perguntaLimpa.charAt(0).toUpperCase() + perguntaLimpa.slice(1),
            resposta:
              "A Intervia oferece diagnóstico técnico gratuito de 30 minutos via Google Meet para dimensionar a melhor arquitetura de software, automação com IA ou campanha de tráfego pago para empresas do Vale do Araguaia e de todo o Brasil.",
            categoria: "GSC_OPORTUNIDADE",
          });
          break;
        }
      }
    }

    return filtradas.map((f) => {
      const san = this.sanitizador.sanitizarFaq(f.pergunta, f.resposta);
      return { ...f, pergunta: san.pergunta, resposta: san.resposta };
    });
  }
}

export const motorDecisaoSeo = new MotorDecisaoSeo();
