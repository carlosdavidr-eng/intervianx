"use client";

import { useEffect, useRef, useState } from "react";
import Script from "next/script";
import { usePathname } from "next/navigation";
import { obterUrlApi } from "@/lib/api";

interface GoogleAnalyticsProps {
  gaId?: string;
}

const CHAVE_LGPD_STORAGE = "@intervia:consentimento-cookies:v1";

export default function GoogleAnalytics({ gaId }: GoogleAnalyticsProps) {
  const [measurementId, setMeasurementId] = useState<string | undefined>(
    gaId || process.env.NEXT_PUBLIC_GA_ID || undefined
  );
  const pathname = usePathname();
  const primeiroMountRef = useRef(true);
  const ehAdmin = pathname?.startsWith("/admin");

  // 1. Busca dinâmica do ID salvo no banco via painel admin caso não esteja fixo
  useEffect(() => {
    let ativo = true;

    async function carregarIdConfigurado() {
      try {
        const urlBase = obterUrlApi();
        const resposta = await fetch(`${urlBase}/configuracoes/google_analytics_id`);
        if (resposta.ok) {
          const dados = await resposta.json();
          const idBanco = dados?.dados?.google_analytics_id?.trim();
          if (ativo && idBanco && idBanco.startsWith("G-")) {
            setMeasurementId(idBanco);
          }
        }
      } catch {
        // Mantém fallback do process.env.NEXT_PUBLIC_GA_ID
      }
    }

    carregarIdConfigurado();

    return () => {
      ativo = false;
    };
  }, []);

  // 2. Integração com LGPD & Google Consent Mode v2
  useEffect(() => {
    if (typeof window === "undefined") return;

    const atualizarConsentimentoGA = (consentiu: boolean) => {
      if (typeof (window as any).gtag === "function") {
        (window as any).gtag("consent", "update", {
          analytics_storage: consentiu ? "granted" : "denied",
          ad_storage: consentiu ? "granted" : "denied",
          ad_user_data: consentiu ? "granted" : "denied",
          ad_personalization: consentiu ? "granted" : "denied",
        });
      }
    };

    // Checa consentimento salvo inicialmente
    try {
      const salvo = localStorage.getItem(CHAVE_LGPD_STORAGE);
      if (salvo) {
        const parsed = JSON.parse(salvo);
        if (parsed?.desempenho) {
          atualizarConsentimentoGA(true);
        }
      }
    } catch {
      // Ignora erro de storage
    }

    // Ouve atualizações de consentimento vindas do Banner LGPD
    const aoAtualizarConsentimento = (evento: Event) => {
      const customEvent = evento as CustomEvent;
      const permitiuDesempenho = !!customEvent.detail?.desempenho;
      atualizarConsentimentoGA(permitiuDesempenho);
    };

    window.addEventListener("consentimento_cookies_atualizado", aoAtualizarConsentimento);
    return () => {
      window.removeEventListener("consentimento_cookies_atualizado", aoAtualizarConsentimento);
    };
  }, []);

  // 3. Rastreamento automático de mudança de rota SPA no Next.js (sem duplicar o page_view inicial)
  useEffect(() => {
    if (!measurementId || typeof window === "undefined" || ehAdmin) return;

    if (primeiroMountRef.current) {
      primeiroMountRef.current = false;
      return;
    }

    if (typeof (window as any).gtag === "function") {
      (window as any).gtag("event", "page_view", {
        page_path: pathname,
        page_location: window.location.href,
        page_title: document.title,
        send_to: measurementId,
      });
    }
  }, [pathname, measurementId, ehAdmin]);

  if (!measurementId || !measurementId.startsWith("G-") || ehAdmin) {
    return null;
  }

  return (
    <>
      <Script
        id="google-analytics-consent"
        strategy="afterInteractive"
        dangerouslySetInnerHTML={{
          __html: `
            window.dataLayer = window.dataLayer || [];
            function gtag(){dataLayer.push(arguments);}
            gtag('consent', 'default', {
              'analytics_storage': 'granted',
              'ad_storage': 'denied',
              'ad_user_data': 'denied',
              'ad_personalization': 'denied',
              'wait_for_update': 500
            });
          `,
        }}
      />
      <Script
        strategy="afterInteractive"
        src={`https://www.googletagmanager.com/gtag/js?id=${measurementId}`}
      />
      <Script
        id="google-analytics-init"
        strategy="afterInteractive"
        dangerouslySetInnerHTML={{
          __html: `
            window.dataLayer = window.dataLayer || [];
            function gtag(){dataLayer.push(arguments);}
            gtag('js', new Date());
            gtag('config', '${measurementId}', {
              send_page_view: true
            });
          `,
        }}
      />
    </>
  );
}
