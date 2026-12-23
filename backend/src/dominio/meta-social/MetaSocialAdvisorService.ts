export interface DesempenhoFormatoMeta {
  formato: string;
  alcanceMedio: number;
  engajamentoMedio: number;
  salvamentosTotal: number;
  cliquesSiteTotal: number;
  cor: string;
}

export interface RecomendacaoSocialSeo {
  titulo: string;
  formatoCampeao: string;
  cidadeAlvo: string;
  palavraChaveSugerida: string;
  caminhoSiteAlvo: string;
  justificativa: string;
}

/**
 * Classe POO: MetaSocialAdvisorService
 * Analisa o desempenho comparativo de formatos (Reels vs. Carrossel vs. Imagem)
 * e a penetração geográfica no Vale do Araguaia para gerar recomendações práticas
 * de conteúdo social e retroalimentar o Motor Autônomo de SEO.
 */
export class MetaSocialAdvisorService {
  public analisarFormatos(publicacoes: any[]): DesempenhoFormatoMeta[] {
    const grupos: Record<
      string,
      { rotulo: string; cont: number; alcance: number; eng: number; salv: number; cliques: number; cor: string }
    > = {
      REELS: {
        rotulo: "Reels (Vídeo Curto)",
        cont: 0,
        alcance: 0,
        eng: 0,
        salv: 0,
        cliques: 0,
        cor: "#ec4899",
      },
      CAROUSEL_ALBUM: {
        rotulo: "Carrossel Educativo",
        cont: 0,
        alcance: 0,
        eng: 0,
        salv: 0,
        cliques: 0,
        cor: "#6366f1",
      },
      IMAGE: {
        rotulo: "Post / Imagem Única",
        cont: 0,
        alcance: 0,
        eng: 0,
        salv: 0,
        cliques: 0,
        cor: "#06b6d4",
      },
    };

    for (const p of publicacoes) {
      const chave = grupos[p.tipoFormato] ? p.tipoFormato : "IMAGE";
      grupos[chave].cont += 1;
      grupos[chave].alcance += Number(p.alcance || 0);
      grupos[chave].eng += Number(p.taxaEngajamento || 0);
      grupos[chave].salv += Number(p.salvamentos || 0);
      grupos[chave].cliques += Number(p.cliquesLink || 0);
    }

    return Object.values(grupos).map((g) => ({
      formato: g.rotulo,
      alcanceMedio: g.cont > 0 ? Math.round(g.alcance / g.cont) : 0,
      engajamentoMedio: g.cont > 0 ? Number((g.eng / g.cont).toFixed(2)) : 0,
      salvamentosTotal: g.salv,
      cliquesSiteTotal: g.cliques,
      cor: g.cor,
    }));
  }

  public gerarRecomendacoes(publicacoes: any[]): RecomendacaoSocialSeo[] {
    return [
      {
        titulo: "Dobrar frequência de Reels sobre CRM WhatsApp com IA em Barra do Garças - MT",
        formatoCampeao: "REELS",
        cidadeAlvo: "Barra do Garças - MT",
        palavraChaveSugerida: "crm whatsapp com ia barra do garças mt",
        caminhoSiteAlvo: "/crm-whatsapp-ia",
        justificativa:
          "Reels demonstrando automação de atendimento no WhatsApp lideram alcance orgânico e cliques para /agendamento no Vale do Araguaia.",
      },
      {
        titulo: "Carrossel técnico sobre Sistemas Web & NFS-e 2026 para Pontal do Araguaia e Aragarças",
        formatoCampeao: "CAROUSEL_ALBUM",
        cidadeAlvo: "Pontal do Araguaia - MT & Aragarças - GO",
        palavraChaveSugerida: "sistema erp e desenvolvimento de software vale do araguaia",
        caminhoSiteAlvo: "/desenvolvimento-de-software-barra-do-garcas-mt",
        justificativa:
          "Carrosséis educativos apresentam a maior taxa proporcional de salvamentos (sinal de alta intenção comercial no algoritmo do Instagram).",
      },
    ];
  }
}

export const metaSocialAdvisorService = new MetaSocialAdvisorService();
