"use client";

import { metaPixelTracker } from "./MetaPixelTracker";

export type EventoConversaoGA4 =
  | "generate_lead"
  | "schedule_meeting"
  | "contato_whatsapp"
  | "view_service_detail"
  | "roi_calculator_complete"
  | "conversao_landing_page"
  | "page_view";

/**
 * Classe OO de Telemetria GA4 com bloqueio estrito de PII e conformidade LGPD.
 */
export class AnalyticsTracker {
  private readonly chaveConsentimento = "@intervia:consentimento-cookies:v1";
  private readonly chavesProibidasPii = new Set([
    "nome",
    "name",
    "email",
    "e-mail",
    "telefone",
    "phone",
    "whatsapp_numero",
    "cpf",
    "cnpj",
    "documento",
    "mensagem",
  ]);

  public temConsentimento(): boolean {
    if (typeof window === "undefined") return false;
    try {
      const salvo = localStorage.getItem(this.chaveConsentimento);
      if (!salvo) return false;
      const parsed = JSON.parse(salvo);
      return Boolean(parsed?.desempenho);
    } catch {
      return false;
    }
  }

  private sanitizarParametrosSemPii(
    parametros: Record<string, string | number | boolean | undefined>
  ): Record<string, string | number | boolean> {
    const limpo: Record<string, string | number | boolean> = {};
    for (const [chave, valor] of Object.entries(parametros)) {
      if (valor === undefined || valor === null) continue;
      if (this.chavesProibidasPii.has(chave.toLowerCase().trim())) continue;
      if (typeof valor === "string") {
        if (valor.includes("@")) continue;
        limpo[chave] = valor.slice(0, 100);
      } else {
        limpo[chave] = valor;
      }
    }
    return limpo;
  }

  public rastrearEvento(
    nomeEvento: EventoConversaoGA4 | string,
    parametros: Record<string, string | number | boolean | undefined> = {}
  ): void {
    if (typeof window === "undefined" || !this.temConsentimento()) return;
    const gtagFn = (window as unknown as { gtag?: (...args: unknown[]) => void }).gtag;
    if (typeof gtagFn !== "function") return;

    gtagFn(
      "event",
      nomeEvento,
      this.sanitizarParametrosSemPii({
        ...parametros,
        idioma_navegador: navigator.language || "pt-BR",
      })
    );
  }

  public rastrearGeracaoLead(origemLead: string, servicoInteresse = "geral"): void {
    this.rastrearEvento("generate_lead", {
      origem_lead: origemLead,
      servico_interesse: servicoInteresse,
      currency: "BRL",
    });
    metaPixelTracker.rastrearLead({
      origem: origemLead,
      servico: servicoInteresse,
    });
  }

  public rastrearAgendamento(
    servicoSlug: string,
    modalidade: "meet" | "presencial" = "meet",
    duracaoMin = 30,
    servicoNome?: string,
    protocolo?: string,
    valor?: number
  ): void {
    this.rastrearEvento("schedule_meeting", {
      servico_slug: servicoSlug,
      modalidade,
      duracao_min: duracaoMin,
    });
    metaPixelTracker.rastrearAgendamentoConfirmado({
      servicoSlug,
      servicoNome,
      modalidade,
      duracaoMin,
      protocolo,
      valor,
    });
  }

  public rastrearCliqueWhatsapp(sectionOrigin: string, servicoContexto = "geral"): void {
    const paginaAtual = typeof window !== "undefined" ? window.location.pathname : "/";
    this.rastrearEvento("contato_whatsapp", {
      section_origin: sectionOrigin,
      pagina_atual: paginaAtual,
      servico_contexto: servicoContexto,
    });
    metaPixelTracker.rastrearContato({
      origem: sectionOrigin,
      pagina: paginaAtual,
      servico: servicoContexto,
    });
  }

  public rastrearDetalheServico(servicoSlug: string, origemClique: string): void {
    this.rastrearEvento("view_service_detail", {
      servico_slug: servicoSlug,
      origem_clique: origemClique,
    });
    metaPixelTracker.rastrearViewContent({
      contentName: servicoSlug,
      contentCategory: `Serviço (${origemClique})`,
      contentId: servicoSlug,
    });
  }

  public rastrearCalculadoraRoi(tipoProjeto: string, faixaInvestimento: number): void {
    this.rastrearEvento("roi_calculator_complete", {
      tipo_projeto: tipoProjeto,
      value: faixaInvestimento,
      currency: "BRL",
    });
    metaPixelTracker.rastrearLead({
      origem: "calculadora_roi",
      servico: tipoProjeto,
      valor: faixaInvestimento,
    });
  }
}

export const analyticsTracker = new AnalyticsTracker();
