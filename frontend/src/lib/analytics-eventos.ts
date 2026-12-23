"use client";

import {
  analyticsTracker,
  EventoConversaoGA4,
} from "@/nucleo/analytics/AnalyticsTracker";
import { metaPixelTracker } from "@/nucleo/analytics/MetaPixelTracker";

export type NomeEventoChaveGa4 = EventoConversaoGA4;

export function dispararEventoGa4(
  nomeEvento: NomeEventoChaveGa4 | string,
  parametros: Record<string, string | number | boolean | undefined> = {}
): void {
  analyticsTracker.rastrearEvento(nomeEvento, parametros);
}

export function rastrearGeracaoLead(dados: {
  origem_lead: string;
  servico_interesse?: string;
  slug_landing_page?: string;
}): void {
  analyticsTracker.rastrearEvento("generate_lead", {
    origem_lead: dados.origem_lead,
    servico_interesse: dados.servico_interesse || "geral",
    slug_landing_page: dados.slug_landing_page,
    currency: "BRL",
    value: 1,
  });
  metaPixelTracker.rastrearLead({
    origem: dados.origem_lead,
    servico: dados.servico_interesse || dados.slug_landing_page || "geral",
  });
}

export function rastrearCliqueWhatsapp(dados: {
  origem_lead?: string;
  section_origin?: string;
  servico_interesse?: string;
  servico_contexto?: string;
  slug_landing_page?: string;
}): void {
  const origem = dados.origem_lead || dados.section_origin || "geral";
  const servico = dados.servico_interesse || dados.servico_contexto || "atendimento_comercial";
  analyticsTracker.rastrearEvento("contato_whatsapp", {
    origem_lead: origem,
    section_origin: dados.section_origin || dados.origem_lead || "geral",
    servico_interesse: servico,
    slug_landing_page: dados.slug_landing_page,
  });
  metaPixelTracker.rastrearContato({
    origem,
    pagina: typeof window !== "undefined" ? window.location.pathname : "/",
    servico,
  });
}

export function rastrearConversaoLandingPage(dados: {
  slug_landing_page: string;
  servico_interesse?: string;
  utm_source?: string;
  utm_medium?: string;
  utm_campaign?: string;
}): void {
  analyticsTracker.rastrearEvento("conversao_landing_page", {
    slug_landing_page: dados.slug_landing_page,
    origem_lead: `lp_${dados.slug_landing_page}`,
    servico_interesse: dados.servico_interesse || dados.slug_landing_page,
    utm_source: dados.utm_source,
    utm_medium: dados.utm_medium,
    utm_campaign: dados.utm_campaign,
  });
  metaPixelTracker.rastrearLead({
    origem: `lp_${dados.slug_landing_page}`,
    servico: dados.servico_interesse || dados.slug_landing_page,
  });
}
