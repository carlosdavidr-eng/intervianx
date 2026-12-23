import React from "react";

export type BannerId =
  | "hero-engenharia"
  | "solucoes-ecossistema"
  | "institucional-global"
  | "cta-conversao"
  | "servico-web-apps"
  | "servico-crm-whatsapp-ia"
  | "servico-mobile-enterprise"
  | "servico-trafego-pago"
  | "servico-cloud-devops"
  | "money-agro";

interface EspecificacaoBanner {
  desktopAvif: string;
  desktopWebp: string;
  mobileAvif: string;
  mobileWebp: string;
  larguraDesktop: number;
  alturaDesktop: number;
  larguraMobile: number;
  alturaMobile: number;
  altPadrao: string;
}

const CATALOGO_BANNERS: Record<BannerId, EspecificacaoBanner> = {
  "hero-engenharia": {
    desktopAvif: "/imagens/banners/hero-engenharia-desktop.avif",
    desktopWebp: "/imagens/banners/hero-engenharia-desktop.webp",
    mobileAvif: "/imagens/banners/hero-engenharia-mobile.avif",
    mobileWebp: "/imagens/banners/hero-engenharia-mobile.webp",
    larguraDesktop: 1920,
    alturaDesktop: 820,
    larguraMobile: 768,
    alturaMobile: 960,
    altPadrao:
      "Arquitetura de engenharia de software sob medida, nuvem corporativa e inteligência artificial da Intervia",
  },
  "solucoes-ecossistema": {
    desktopAvif: "/imagens/banners/solucoes-ecossistema-desktop.avif",
    desktopWebp: "/imagens/banners/solucoes-ecossistema-desktop.webp",
    mobileAvif: "/imagens/banners/solucoes-ecossistema-mobile.avif",
    mobileWebp: "/imagens/banners/solucoes-ecossistema-mobile.webp",
    larguraDesktop: 1600,
    alturaDesktop: 680,
    larguraMobile: 768,
    alturaMobile: 960,
    altPadrao:
      "Ecossistema integrado de desenvolvimento de software sob medida, CRM WhatsApp com IA 24/7 e gestão de tráfego pago da Intervia",
  },
  "institucional-global": {
    desktopAvif: "/imagens/banners/institucional-global-desktop.avif",
    desktopWebp: "/imagens/banners/institucional-global-desktop.webp",
    mobileAvif: "/imagens/banners/institucional-global-mobile.avif",
    mobileWebp: "/imagens/banners/institucional-global-mobile.webp",
    larguraDesktop: 1600,
    alturaDesktop: 680,
    larguraMobile: 768,
    alturaMobile: 960,
    altPadrao:
      "Rede global de engenharia de software da Intervia conectando Barra do Garças - MT a empresas em todo o Brasil e no exterior",
  },
  "cta-conversao": {
    desktopAvif: "/imagens/banners/cta-conversao-desktop.avif",
    desktopWebp: "/imagens/banners/cta-conversao-desktop.webp",
    mobileAvif: "/imagens/banners/cta-conversao-mobile.avif",
    mobileWebp: "/imagens/banners/cta-conversao-mobile.webp",
    larguraDesktop: 1600,
    alturaDesktop: 680,
    larguraMobile: 768,
    alturaMobile: 960,
    altPadrao:
      "Diagnóstico estratégico de engenharia de software, automação com IA e escala comercial da Intervia",
  },
  "servico-web-apps": {
    desktopAvif: "/imagens/banners/servico-web-apps-desktop.avif",
    desktopWebp: "/imagens/banners/servico-web-apps-desktop.webp",
    mobileAvif: "/imagens/banners/servico-web-apps-mobile.avif",
    mobileWebp: "/imagens/banners/servico-web-apps-mobile.webp",
    larguraDesktop: 1600,
    alturaDesktop: 680,
    larguraMobile: 768,
    alturaMobile: 960,
    altPadrao:
      "Criação de aplicativos web, ERPs, SaaS e sistemas corporativos sob medida pela Intervia",
  },
  "servico-crm-whatsapp-ia": {
    desktopAvif: "/imagens/banners/servico-crm-whatsapp-ia-desktop.avif",
    desktopWebp: "/imagens/banners/servico-crm-whatsapp-ia-desktop.webp",
    mobileAvif: "/imagens/banners/servico-crm-whatsapp-ia-mobile.avif",
    mobileWebp: "/imagens/banners/servico-crm-whatsapp-ia-mobile.webp",
    larguraDesktop: 1600,
    alturaDesktop: 680,
    larguraMobile: 768,
    alturaMobile: 960,
    altPadrao:
      "CRM Omnichannel WhatsApp Cloud API com agentes de inteligência artificial 24/7 da Intervia",
  },
  "servico-mobile-enterprise": {
    desktopAvif: "/imagens/banners/servico-mobile-enterprise-desktop.avif",
    desktopWebp: "/imagens/banners/servico-mobile-enterprise-desktop.webp",
    mobileAvif: "/imagens/banners/servico-mobile-enterprise-mobile.avif",
    mobileWebp: "/imagens/banners/servico-mobile-enterprise-mobile.webp",
    larguraDesktop: 1600,
    alturaDesktop: 680,
    larguraMobile: 768,
    alturaMobile: 960,
    altPadrao:
      "Desenvolvimento de aplicativos mobile enterprise iOS e Android de alta performance pela Intervia",
  },
  "servico-trafego-pago": {
    desktopAvif: "/imagens/banners/servico-trafego-pago-desktop.avif",
    desktopWebp: "/imagens/banners/servico-trafego-pago-desktop.webp",
    mobileAvif: "/imagens/banners/servico-trafego-pago-mobile.avif",
    mobileWebp: "/imagens/banners/servico-trafego-pago-mobile.webp",
    larguraDesktop: 1600,
    alturaDesktop: 680,
    larguraMobile: 768,
    alturaMobile: 960,
    altPadrao:
      "Gestão de tráfego pago Google Ads, Meta Ads e TikTok Ads com rastreamento Server-Side CAPI e GA4",
  },
  "servico-cloud-devops": {
    desktopAvif: "/imagens/banners/servico-cloud-devops-desktop.avif",
    desktopWebp: "/imagens/banners/servico-cloud-devops-desktop.webp",
    mobileAvif: "/imagens/banners/servico-cloud-devops-mobile.avif",
    mobileWebp: "/imagens/banners/servico-cloud-devops-mobile.webp",
    larguraDesktop: 1600,
    alturaDesktop: 680,
    larguraMobile: 768,
    alturaMobile: 960,
    altPadrao:
      "Deploy, DevOps, CI/CD e infraestrutura em nuvem multi-cloud (AWS, Azure, GCP, Oracle, Vercel, Hostinger) pela Intervia",
  },
  "money-agro": {
    desktopAvif: "/imagens/banners/money-agro-desktop.avif",
    desktopWebp: "/imagens/banners/money-agro-desktop.webp",
    mobileAvif: "/imagens/banners/money-agro-mobile.avif",
    mobileWebp: "/imagens/banners/money-agro-mobile.webp",
    larguraDesktop: 1600,
    alturaDesktop: 680,
    larguraMobile: 768,
    alturaMobile: 960,
    altPadrao:
      "Terminal Intervia Money e Agronegócio — Cotações ao vivo de Boi Gordo, Soja, Milho, Dólar, Selic e Bolsa B3",
  },
};

export interface BannerResponsivoProps {
  id: BannerId;
  alt?: string;
  /**
   * Define `fetchPriority="high"` e `loading="eager"` para elementos LCP acima da dobra.
   * Nunca marque como true em banners abaixo da dobra.
   */
  prioridadeLcp?: boolean;
  /**
   * "backdrop": ocupa todo o container pai (position absolute inset-0), ideal para Hero e CTA.
   * "editorial": bloco responsivo com aspect-ratio travado (CLS = 0) para seções de conteúdo.
   */
  modo?: "backdrop" | "editorial";
  /** Classes adicionais para a tag <img> */
  classNameImg?: string;
  /** Classes adicionais para o elemento <picture> */
  classNamePicture?: string;
  /** Se true, marca a imagem como puramente decorativa (aria-hidden) no modo backdrop */
  decorativo?: boolean;
}

export function BannerResponsivo({
  id,
  alt,
  prioridadeLcp = false,
  modo = "editorial",
  classNameImg = "",
  classNamePicture = "",
  decorativo = false,
}: BannerResponsivoProps) {
  const spec = CATALOGO_BANNERS[id];
  const altFinal = decorativo ? "" : alt ?? spec.altPadrao;

  const classesPicture =
    modo === "backdrop"
      ? `block absolute inset-0 z-0 w-full h-full pointer-events-none select-none ${classNamePicture}`
      : `block w-full h-full ${classNamePicture}`;

  const classesImg =
    modo === "backdrop"
      ? `w-full h-full object-cover object-center ${classNameImg}`
      : `w-full h-full object-cover object-center aspect-[4/5] md:aspect-[21/9] ${classNameImg}`;

  return (
    <picture className={classesPicture}>
      <source
        media="(max-width: 768px)"
        srcSet={spec.mobileAvif}
        type="image/avif"
        width={spec.larguraMobile}
        height={spec.alturaMobile}
      />
      <source
        media="(max-width: 768px)"
        srcSet={spec.mobileWebp}
        type="image/webp"
        width={spec.larguraMobile}
        height={spec.alturaMobile}
      />
      <source
        media="(min-width: 769px)"
        srcSet={spec.desktopAvif}
        type="image/avif"
        width={spec.larguraDesktop}
        height={spec.alturaDesktop}
      />
      <source
        media="(min-width: 769px)"
        srcSet={spec.desktopWebp}
        type="image/webp"
        width={spec.larguraDesktop}
        height={spec.alturaDesktop}
      />
      <img
        src={spec.desktopWebp}
        alt={altFinal}
        width={spec.larguraDesktop}
        height={spec.alturaDesktop}
        loading={prioridadeLcp ? "eager" : "lazy"}
        decoding={prioridadeLcp ? "sync" : "async"}
        fetchPriority={prioridadeLcp ? "high" : "auto"}
        className={classesImg}
      />
    </picture>
  );
}

export default BannerResponsivo;
