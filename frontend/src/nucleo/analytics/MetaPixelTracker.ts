"use client";

export const META_PIXEL_ID = "2571314543207123";

const CHAVE_CONSENTIMENTO_MARKETING = "@intervia:consentimento-cookies:v1";

export function temConsentimentoMarketing(): boolean {
  if (typeof window === "undefined") return false;
  try {
    const salvo = localStorage.getItem(CHAVE_CONSENTIMENTO_MARKETING);
    if (!salvo) return false;
    return Boolean(JSON.parse(salvo)?.marketing);
  } catch {
    return false;
  }
}

type FbqFn = (
  comando: "init" | "track" | "trackCustom",
  evento: string,
  parametros?: Record<string, unknown>,
  opcoes?: { eventID?: string }
) => void;

function obterFbq(): FbqFn | null {
  if (typeof window === "undefined") return null;
  const fn = (window as unknown as { fbq?: FbqFn }).fbq;
  return typeof fn === "function" ? fn : null;
}

function ehRotaAdministrativa(): boolean {
  if (typeof window === "undefined") return true;
  return window.location.pathname.startsWith("/admin");
}

function gerarEventId(prefixo: string): string {
  const rand = Math.random().toString(36).slice(2, 10);
  return `${prefixo}_${Date.now()}_${rand}`;
}

/**
 * Rastreador centralizado do Meta Pixel (Dataset 2571314543207123).
 * Conversão principal: Schedule (Agendamento de Reunião).
 */
export class MetaPixelTracker {
  private disparar(
    comando: "track" | "trackCustom",
    evento: string,
    parametros?: Record<string, unknown>,
    eventID?: string
  ): void {
    if (ehRotaAdministrativa() || !temConsentimentoMarketing()) return;

    const executar = () => {
      const fbq = obterFbq();
      if (!fbq) return false;
      if (eventID) {
        fbq(comando, evento, parametros || {}, { eventID });
      } else if (parametros) {
        fbq(comando, evento, parametros);
      } else {
        fbq(comando, evento);
      }
      return true;
    };

    if (!executar() && typeof window !== "undefined") {
      // Aguarda breve carregamento do fbevents.js caso disparado nos primeiros ms
      setTimeout(() => {
        if (!ehRotaAdministrativa() && temConsentimentoMarketing()) {
          executar();
        }
      }, 600);
    }
  }

  public rastrearPageView(): void {
    this.disparar("track", "PageView", undefined, gerarEventId("pv"));
  }

  public rastrearViewContent(dados: {
    contentName: string;
    contentCategory: string;
    contentId?: string;
    value?: number;
  }): void {
    this.disparar(
      "track",
      "ViewContent",
      {
        content_name: dados.contentName.slice(0, 120),
        content_category: dados.contentCategory.slice(0, 80),
        content_ids: dados.contentId ? [dados.contentId] : undefined,
        content_type: "service",
        currency: "BRL",
        value: typeof dados.value === "number" ? dados.value : undefined,
      },
      gerarEventId("vc")
    );
  }

  /**
   * Evento de meio de funil: usuário selecionou serviço/horário no fluxo de agendamento.
   */
  public rastrearInicioAgendamento(dados: {
    servicoNome: string;
    servicoSlug: string;
    etapa: 2 | 3;
    valor?: number;
  }): void {
    const params = {
      content_name: dados.servicoNome.slice(0, 120),
      content_category: "Agendamento de Reunião",
      content_ids: [dados.servicoSlug],
      content_type: "service",
      num_items: 1,
      value: typeof dados.valor === "number" && dados.valor > 0 ? dados.valor : 150,
      currency: "BRL",
      etapa_funil: dados.etapa === 2 ? "selecao_data_horario" : "dados_confirmacao",
    };

    this.disparar("track", "InitiateCheckout", params, gerarEventId(`ic_e${dados.etapa}`));
    this.disparar("trackCustom", "AgendamentoEtapa", params);
  }

  /**
   * CONVERSÃO PRINCIPAL: Reunião agendada com sucesso!
   */
  public rastrearAgendamentoConfirmado(dados: {
    servicoSlug: string;
    servicoNome?: string;
    modalidade?: "meet" | "presencial";
    duracaoMin?: number;
    protocolo?: string;
    valor?: number;
  }): void {
    const eventId = dados.protocolo
      ? `schedule_${dados.protocolo}`
      : gerarEventId("schedule");

    const valorConvertido =
      typeof dados.valor === "number" && dados.valor > 0 ? dados.valor : 150;

    this.disparar(
      "track",
      "Schedule",
      {
        content_name: (dados.servicoNome || dados.servicoSlug || "Reunião Estratégica").slice(0, 120),
        content_category: "Agendamento de Reunião",
        content_ids: [dados.servicoSlug || "reuniao-estrategica"],
        content_type: "service",
        value: valorConvertido,
        currency: "BRL",
        modalidade: dados.modalidade || "meet",
        duracao_min: dados.duracaoMin || 30,
      },
      eventId
    );
  }

  /**
   * Conversão secundária: Lead via formulário de contato, LP ou calculadora ROI.
   */
  public rastrearLead(dados: {
    origem: string;
    servico?: string;
    valor?: number;
  }): void {
    this.disparar(
      "track",
      "Lead",
      {
        content_name: (dados.servico || "Lead Comercial").slice(0, 120),
        content_category: dados.origem.slice(0, 80),
        currency: "BRL",
        value: typeof dados.valor === "number" && dados.valor > 0 ? dados.valor : 50,
      },
      gerarEventId("lead")
    );
  }

  /**
   * Evento de contato direto: clique em WhatsApp / Chat IA.
   */
  public rastrearContato(dados: {
    origem: string;
    pagina?: string;
    servico?: string;
  }): void {
    this.disparar(
      "track",
      "Contact",
      {
        content_name: (dados.servico || "Contato WhatsApp").slice(0, 120),
        content_category: dados.origem.slice(0, 80),
        pagina_origem: (dados.pagina || "/").slice(0, 100),
      },
      gerarEventId("contact")
    );
  }
}

export const metaPixelTracker = new MetaPixelTracker();
