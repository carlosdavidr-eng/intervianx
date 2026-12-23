"use client";

import React from "react";
import { usePathname } from "next/navigation";
import { navigationManager } from "@/nucleo/navegacao/NavigationManager";
import { analyticsTracker } from "@/nucleo/analytics/AnalyticsTracker";
import { IconeWhatsApp } from "./IconesModernos";

export default function WhatsappContextualFlutuante() {
  const pathname = usePathname() || "/";
  if (pathname.startsWith("/admin")) return null;

  const url = navigationManager.obterUrlWhatsappContextual(pathname);

  return (
    <a
      href={url}
      target="_blank"
      rel="noopener noreferrer"
      onClick={() => analyticsTracker.rastrearCliqueWhatsapp("botao_flutuante_whatsapp", pathname)}
      aria-label="Falar com especialista no WhatsApp"
      className="hidden sm:inline-flex fixed bottom-6 left-5 z-40 items-center gap-2 px-4 py-3 rounded-2xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold shadow-lg shadow-emerald-600/30 border border-emerald-400/40 transition-all hover:-translate-y-0.5"
    >
      <IconeWhatsApp className="w-4 h-4 shrink-0" />
      <span>WhatsApp Comercial</span>
    </a>
  );
}
