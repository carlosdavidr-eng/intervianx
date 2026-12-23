"use client";

import { obterUrlApi } from "@/lib/api";
import { SecurityGuard, securityGuard } from "../seguranca/SecurityGuard";
import { CsrfTokenManager, csrfTokenManager } from "../seguranca/CsrfTokenManager";
import { AnalyticsTracker, analyticsTracker } from "../analytics/AnalyticsTracker";

export interface ContatoInput {
  nome: string;
  email: string;
  telefone: string;
  empresa?: string;
  servicoInteresse: string;
  mensagem: string;
  honeypot?: string;
}

/**
 * Serviço OO de captura e proteção de leads (Sanitização + Honeypot + Tempo Mínimo + CSRF + GA4).
 */
export class LeadCaptureService {
  constructor(
    private readonly security: SecurityGuard,
    private readonly csrf: CsrfTokenManager,
    private readonly analytics: AnalyticsTracker
  ) {}

  public async enviarContato(
    dados: ContatoInput,
    inicioFormMs: number
  ): Promise<{ sucesso: boolean; mensagem: string }> {
    if (!this.security.verificarHoneypot(dados.honeypot)) {
      return { sucesso: false, mensagem: "Submissão bloqueada pela proteção anti-spam." };
    }

    if (!this.security.validarTempoPreenchimento(inicioFormMs, 1500)) {
      return {
        sucesso: false,
        mensagem: "Aguarde um instante antes de enviar o formulário.",
      };
    }

    const payloadSeguro = this.security.sanitizarObjeto({
      nome: dados.nome,
      email: dados.email,
      telefone: dados.telefone,
      empresa: dados.empresa || "",
      servicoInteresse: dados.servicoInteresse,
      mensagem: dados.mensagem,
    });

    const apiUrl = obterUrlApi();
    const res = await fetch(`${apiUrl}/formularios/contato`, {
      method: "POST",
      headers: this.csrf.anexarCabecalho({
        "Content-Type": "application/json",
      }),
      body: JSON.stringify(payloadSeguro),
    });

    const json = await res.json();
    if (!res.ok || !json?.sucesso) {
      return {
        sucesso: false,
        mensagem: json?.erro?.mensagem || "Não foi possível enviar sua mensagem.",
      };
    }

    this.analytics.rastrearGeracaoLead(
      "formulario_contato",
      String(payloadSeguro.servicoInteresse || "geral")
    );

    return {
      sucesso: true,
      mensagem: "Sua mensagem foi recebida com sucesso! Nossa equipe técnica retornará em até 24h.",
    };
  }
}

export const leadCaptureService = new LeadCaptureService(
  securityGuard,
  csrfTokenManager,
  analyticsTracker
);
