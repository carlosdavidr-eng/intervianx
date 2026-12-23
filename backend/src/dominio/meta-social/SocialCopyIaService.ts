import {
  SanitizadorConteudoSeo,
  sanitizadorConteudoSeo,
} from "../seo-autonomo/sanitizador-conteudo-seo";

export interface SugestaoCopySocialDto {
  tituloInterno: string;
  legenda: string;
  hashtags: string;
  primeiroComentario: string;
  melhoresHorarios: Array<{ dia: string; horario: string; motivo: string }>;
}

/**
 * Classe POO: SocialCopyIaService
 * Gera legendas persuasivas, CTAs de alta conversão e hashtags locais otimizadas
 * para empresas do Vale do Araguaia (Barra do Garças - MT, Pontal do Araguaia - MT e Aragarças - GO),
 * além de recomendar os melhores horários de publicação baseados no perfil etário decisor (25-54 anos).
 */
export class SocialCopyIaService {
  private readonly sanitizador: SanitizadorConteudoSeo;

  constructor(sanitizador: SanitizadorConteudoSeo = sanitizadorConteudoSeo) {
    this.sanitizador = sanitizador;
  }

  public gerarCopyEHashtags(params: {
    tema: string;
    formato?: string;
    cidadeFoco?: string;
    contaNome?: string;
  }): SugestaoCopySocialDto {
    const tema = this.sanitizador.sanitizarTextoPuro(params.tema, 160) || "Soluções Digitais e IA";
    const formato = (params.formato || "REELS").toUpperCase();
    const cidade =
      this.sanitizador.sanitizarTextoPuro(params.cidadeFoco || "Barra do Garças - MT", 80) ||
      "Barra do Garças - MT";
    const marca =
      this.sanitizador.sanitizarTextoPuro(params.contaNome || "Intervia", 80) ||
      "Intervia";

    const gancho =
      formato === "REELS"
        ? `🚀 Você ainda perde clientes em ${cidade} por demora no atendimento ou processos manuais?`
        : formato === "CAROUSEL"
        ? `📌 Arraste para o lado e veja como transformar ${tema} em vendas previsíveis em ${cidade}:`
        : `💡 ${tema}: o diferencial que está colocando empresas de ${cidade} no topo do Google e do WhatsApp.`;

    const corpo =
      `Na ${marca}, desenvolvemos soluções sob medida focadas em resultado real para empresas de ${cidade}, Pontal do Araguaia - MT e Aragarças - GO.\n\n` +
      `✅ Engenharia de alta performance e automação inteligente\n` +
      `✅ Integração com WhatsApp, CRM com IA e Google Analytics 4\n` +
      `✅ Diagnóstico estratégico gratuito de 30 minutos via Google Meet\n\n` +
      `👇 Comente "QUERO" ou clique no link da bio para agendar sua reunião agora mesmo!`;

    const hashtags =
      "#intervia #BarraDoGarcas #PontalDoAraguaia #Aragarcas #ValeDoAraguaia #DesenvolvimentoDeSoftware #CRMWhatsApp #InteligenciaArtificial #MarketingDigitalMT #TrafegoPago";

    const primeiroComentario = `Agende agora seu diagnóstico gratuito de 30 min via Google Meet: https://intervia.net.br/agendamento 🚀`;

    return {
      tituloInterno: this.sanitizador.sanitizarTextoPuro(`${formato}: ${tema}`, 140),
      legenda: `${gancho}\n\n${corpo}`,
      hashtags,
      primeiroComentario,
      melhoresHorarios: [
        {
          dia: "Terça e Quinta",
          horario: "11:30 – 12:30",
          motivo: "Pico de decisores e empresários (35–54 anos) no intervalo de almoço em Barra do Garças.",
        },
        {
          dia: "Segunda a Sexta",
          horario: "18:30 – 20:00",
          motivo: "Maior taxa de retenção em Reels e Carrosséis após o expediente comercial.",
        },
        {
          dia: "Sábado",
          horario: "09:30 – 11:00",
          motivo: "Alta descoberta local de serviços B2B e comércio regional no Vale do Araguaia.",
        },
      ],
    };
  }
}

export const socialCopyIaService = new SocialCopyIaService();
