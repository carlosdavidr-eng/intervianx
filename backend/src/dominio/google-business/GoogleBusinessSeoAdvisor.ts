import {
  SanitizadorConteudoSeo,
  sanitizadorConteudoSeo,
} from "../seo-autonomo/sanitizador-conteudo-seo";

export interface RecomendacaoCruzadaGbpSeo {
  termoBusca: string;
  impressoesMensaisGbp: number;
  cidadeFoco: string;
  caminhoAlvo: string;
  acaoSugerida: string;
  metaTituloProposto: string;
  metaDescricaoProposta: string;
  prioridade: "ALTA" | "MEDIA";
}

/**
 * Classe POO: GoogleBusinessSeoAdvisor
 * Gera respostas a avaliações enriquecidas com entidades geográficas do Vale do Araguaia
 * e cruza palavras-chave de busca do Google Business Profile com o Motor Autônomo de SEO.
 */
export class GoogleBusinessSeoAdvisor {
  private readonly sanitizador: SanitizadorConteudoSeo;

  constructor(sanitizador: SanitizadorConteudoSeo = sanitizadorConteudoSeo) {
    this.sanitizador = sanitizador;
  }

  /**
   * Sugere uma resposta natural e estratégica para uma avaliação no Google Meu Negócio,
   * incluindo entidades locais (Barra do Garças - MT, Pontal do Araguaia - MT, Aragarças - GO)
   * e o serviço citado pelo cliente.
   */
  public sugerirRespostaAvaliacao(params: {
    autorNome: string;
    notaEstrelas: number;
    comentario?: string | null;
    cidadeFoco?: string;
  }): string {
    const primeiroNome =
      this.sanitizador
        .sanitizarTextoPuro(params.autorNome, 60)
        .split(/[\s—\-]/)[0]
        .trim() || "Cliente";

    const comentarioLower = (params.comentario || "").toLowerCase();
    let cidade = params.cidadeFoco || "Barra do Garças - MT";
    if (comentarioLower.includes("pontal")) cidade = "Pontal do Araguaia - MT";
    else if (comentarioLower.includes("aragarças") || comentarioLower.includes("aragarcas"))
      cidade = "Aragarças - GO";

    let servicoMencionado = "internet 100% Fibra Óptica, Wi-Fi 6G e suporte técnico local";
    if (comentarioLower.includes("rural") || comentarioLower.includes("fazenda") || comentarioLower.includes("chácara") || comentarioLower.includes("rádio")) {
      servicoMencionado = "internet para Zona Rural (Fibra, Rádio AirGrid e torres de acesso)";
    } else if (comentarioLower.includes("empresa") || comentarioLower.includes("dedicado")) {
      servicoMencionado = "internet empresarial e Link Dedicado corporativo";
    } else if (comentarioLower.includes("tv") || comentarioLower.includes("hbo") || comentarioLower.includes("ultra")) {
      servicoMencionado = "Planos Fibra Ultra com InterviaTV e HBO Max inclusos";
    }

    if (params.notaEstrelas >= 4) {
      return this.sanitizador.sanitizarTextoPuro(
        `Olá, ${primeiroNome}! Muito obrigado pela avaliação 5 estrelas e pela confiança na Intervia. Ficamos felizes em entregar ${servicoMencionado} para clientes de ${cidade} e de todo o Vale do Araguaia. A internet do seu jeito!`,
        950
      );
    }

    return this.sanitizador.sanitizarTextoPuro(
      `Olá, ${primeiroNome}. Agradecemos seu feedback à equipe da Intervia em ${cidade}. Nosso suporte técnico local está à disposição pelo WhatsApp (66) 9 8413-0316 e pelo SAC (intervia.net.br/sac-duvidas-reclamacoes) para atender você com prioridade.`,
      950
    );
  }

  /**
   * Transforma termos de busca reais do Google Business Profile em recomendações acionáveis
   * prontas para envio em 1 clique ao Motor Autônomo de SEO.
   */
  public gerarRecomendacoesDeTermosGbp(
    termos: Array<{
      termoBusca: string;
      impressoes: number;
      cidadeInferida: string;
      urlAlvoSugerida: string;
    }>
  ): RecomendacaoCruzadaGbpSeo[] {
    return termos.slice(0, 6).map((t) => {
      const rota = this.inferirMelhorRota(t.termoBusca, t.urlAlvoSugerida);
      const cidade = this.inferirCidade(t.termoBusca, t.cidadeInferida);

      const tituloBase =
        rota === "/zona-rural"
          ? "Internet Zona Rural, Chácaras e Fazendas — Fibra & Rádio AirGrid | Intervia"
          : rota === "/planos-empresas"
          ? "Internet Empresarial & Link Dedicado em Barra do Garças e Região | Intervia"
          : rota === "/cobertura"
          ? `Cobertura de Internet Fibra Óptica em ${cidade} | Intervia`
          : rota === "/assinar"
          ? "Planos Fibra Ultra até 900MB com Wi-Fi 6G, InterviaTV e HBO Max | Intervia"
          : "Intervia — Internet Fibra Óptica em Barra do Garças, Pontal e Aragarças";

      const descricaoBase = `Buscando por ${t.termoBusca}? A Intervia atende ${cidade} com Fibra Óptica até 900MB, Wi-Fi 6G, InterviaTV + HBO Max e Internet Rural. Consulte seu CEP e assine agora!`;

      return {
        termoBusca: t.termoBusca,
        impressoesMensaisGbp: t.impressoes,
        cidadeFoco: cidade,
        caminhoAlvo: rota,
        acaoSugerida: `Alinhar Meta Title/Description de ${rota} e reforçar interlinking local para capturar "${t.termoBusca}" (${t.impressoes} buscas locais no GBP).`,
        metaTituloProposto: this.sanitizador.sanitizarMetaTitulo(tituloBase),
        metaDescricaoProposta: this.sanitizador.sanitizarMetaDescricao(descricaoBase),
        prioridade: t.impressoes >= 120 ? "ALTA" : "MEDIA",
      };
    });
  }

  public inferirMelhorRota(termo: string, rotaAtual?: string): string {
    const lower = termo.toLowerCase();
    if (lower.includes("rural") || lower.includes("fazenda") || lower.includes("chácara") || lower.includes("chacara") || lower.includes("rádio") || lower.includes("radio")) {
      return "/zona-rural";
    }
    if (lower.includes("empresa") || lower.includes("dedicado") || lower.includes("cnpj")) {
      return "/planos-empresas";
    }
    if (lower.includes("pontal") || lower.includes("aragarças") || lower.includes("aragarcas") || lower.includes("cobertura")) {
      return "/cobertura";
    }
    if (lower.includes("velocidade") || lower.includes("speed") || lower.includes("ping")) {
      return "/teste-de-velocidade";
    }
    if (lower.includes("plano") || lower.includes("fibra") || lower.includes("hbo") || lower.includes("ultra") || lower.includes("mega")) {
      return "/assinar";
    }
    return rotaAtual && rotaAtual.startsWith("/") ? rotaAtual : "/";
  }

  public inferirCidade(termo: string, cidadeAtual?: string): string {
    const lower = termo.toLowerCase();
    if (lower.includes("pontal")) return "Pontal do Araguaia - MT";
    if (lower.includes("aragarças") || lower.includes("aragarcas")) return "Aragarças - GO";
    if (lower.includes("barra")) return "Barra do Garças - MT";
    return cidadeAtual || "Vale do Araguaia (MT/GO)";
  }
}

export const googleBusinessSeoAdvisor = new GoogleBusinessSeoAdvisor();
