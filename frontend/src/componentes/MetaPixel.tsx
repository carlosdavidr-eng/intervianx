"use client";

import { useEffect, useState } from "react";
import Script from "next/script";
import { usePathname } from "next/navigation";
import { META_PIXEL_ID, metaPixelTracker, temConsentimentoMarketing } from "@/nucleo/analytics/MetaPixelTracker";

const MAPA_VIEW_CONTENT: Array<{
  prefixo: string;
  contentName: string;
  contentCategory: string;
  value?: number;
}> = [
  {
    prefixo: "/contato",
    contentName: "Página de Agendamento de Reunião",
    contentCategory: "Agendamento",
    value: 150,
  },
  {
    prefixo: "/crm-whatsapp-ia",
    contentName: "CRM WhatsApp com IA",
    contentCategory: "Serviço",
  },
  {
    prefixo: "/trafego-pago",
    contentName: "Gestão de Tráfego Pago (Google & Meta Ads)",
    contentCategory: "Serviço",
  },
  {
    prefixo: "/calculadora-projeto",
    contentName: "Calculadora de Projeto e ROI",
    contentCategory: "Ferramenta",
  },
  {
    prefixo: "/servicos/",
    contentName: "Detalhe de Serviço",
    contentCategory: "Serviço",
  },
  {
    prefixo: "/lp/",
    contentName: "Landing Page de Campanha",
    contentCategory: "Landing Page",
  },
  {
    prefixo: "/contato",
    contentName: "Página de Contato",
    contentCategory: "Contato",
  },
];

export default function MetaPixel() {
  const pathname = usePathname();
  const [consentimentoMarketing, setConsentimentoMarketing] = useState(false);
  const [pixelPronto, setPixelPronto] = useState(false);
  const ehAdmin = pathname?.startsWith("/admin");

  useEffect(() => {
    const atualizarConsentimento = () => {
      const permitido = temConsentimentoMarketing();
      setConsentimentoMarketing(permitido);
      const fbq = (window as unknown as { fbq?: (cmd: string, val: string) => void }).fbq;
      if (!permitido) {
        setPixelPronto(false);
        if (typeof fbq === "function") fbq("consent", "revoke");
      } else if (typeof fbq === "function") {
        fbq("consent", "grant");
      }
    };

    atualizarConsentimento();
    window.addEventListener("consentimento_cookies_atualizado", atualizarConsentimento);
    window.addEventListener("storage", atualizarConsentimento);
    return () => {
      window.removeEventListener("consentimento_cookies_atualizado", atualizarConsentimento);
      window.removeEventListener("storage", atualizarConsentimento);
    };
  }, []);

  useEffect(() => {
    if (!pathname || ehAdmin || !consentimentoMarketing || !pixelPronto) return;

    metaPixelTracker.rastrearPageView();

    // Dispara ViewContent automático nas páginas de alta intenção comercial
    const match = MAPA_VIEW_CONTENT.find((item) => pathname.startsWith(item.prefixo));
    if (match) {
      metaPixelTracker.rastrearViewContent({
        contentName: match.contentName,
        contentCategory: match.contentCategory,
        contentId: pathname,
        value: match.value,
      });
    }
  }, [pathname, ehAdmin, consentimentoMarketing, pixelPronto]);

  if (ehAdmin || !consentimentoMarketing) return null;

  return (
    <>
      <Script
        id="meta-pixel-base"
        strategy="afterInteractive"
        onReady={() => setPixelPronto(true)}
        dangerouslySetInnerHTML={{
          __html: `
            !function(f,b,e,v,n,t,s)
            {if(f.fbq)return;n=f.fbq=function(){n.callMethod?
            n.callMethod.apply(n,arguments):n.queue.push(arguments)};
            if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';
            n.queue=[];t=b.createElement(e);t.async=!0;
            t.src=v;s=b.getElementsByTagName(e)[0];
            s.parentNode.insertBefore(t,s)}(window, document,'script',
            'https://connect.facebook.net/en_US/fbevents.js');
            fbq('init', '${META_PIXEL_ID}');
          `,
        }}
      />
      <noscript>
        <img
          height={1}
          width={1}
          style={{ display: "none" }}
          src={`https://www.facebook.com/tr?id=${META_PIXEL_ID}&ev=PageView&noscript=1`}
          alt=""
        />
      </noscript>
    </>
  );
}
