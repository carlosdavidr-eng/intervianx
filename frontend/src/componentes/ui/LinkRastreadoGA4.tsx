"use client";

import React from "react";
import Link from "next/link";
import { analyticsTracker } from "@/nucleo/analytics/AnalyticsTracker";

interface LinkRastreadoProps {
  href: string;
  className?: string;
  origem: string;
  evento?: "contato_whatsapp" | "cta_home_click" | "view_service_detail";
  contexto?: string;
  externo?: boolean;
  children: React.ReactNode;
}

export function LinkRastreadoGA4({
  href,
  className,
  origem,
  evento = "cta_home_click",
  contexto = "home",
  externo = false,
  children,
}: LinkRastreadoProps) {
  const handleClick = () => {
    if (evento === "contato_whatsapp") {
      analyticsTracker.rastrearCliqueWhatsapp(origem, contexto);
    } else if (evento === "view_service_detail") {
      analyticsTracker.rastrearDetalheServico(contexto, origem);
    } else {
      analyticsTracker.rastrearEvento("cta_home_click", {
        section_origin: origem,
        destino: href,
        contexto,
      });
    }
  };

  if (externo || href.startsWith("http")) {
    return (
      <a
        href={href}
        target="_blank"
        rel="noopener noreferrer"
        onClick={handleClick}
        className={className}
      >
        {children}
      </a>
    );
  }

  return (
    <Link href={href} onClick={handleClick} className={className}>
      {children}
    </Link>
  );
}
