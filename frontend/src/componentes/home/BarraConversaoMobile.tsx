"use client";

import Link from "next/link";
import { IconeWhatsApp } from "@/componentes/ui/IconesModernos";
import { analyticsTracker } from "@/nucleo/analytics/AnalyticsTracker";

export default function BarraConversaoMobile() {
  return (
    <div
      role="region"
      aria-label="Ações rápidas de conversão"
      className="lg:hidden fixed inset-x-0 bottom-0 z-40 bg-white/95 dark:bg-[#09090B]/95 backdrop-blur-xl border-t border-slate-200 dark:border-white/15 px-3 pt-2.5 pb-[max(0.65rem,env(safe-area-inset-bottom))] shadow-[0_-10px_30px_rgba(0,0,0,0.22)]"
    >
      <div className="grid grid-cols-2 gap-2.5 max-w-md mx-auto">
        <Link
          href="/contato"
          onClick={() =>
            analyticsTracker.rastrearEvento("cta_home_click", {
              origem: "barra_fixa_mobile_agendamento",
              contexto: "agendamento",
            })
          }
          className="min-h-[46px] inline-flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-xl bg-primary-600 hover:bg-primary-500 active:scale-[0.98] text-white text-xs font-extrabold shadow-md shadow-primary-600/25 transition-colors"
        >
          <span>Agendar Meet</span>
          <span aria-hidden="true">→</span>
        </Link>

        <a
          href="https://wa.me/5566984130316?text=Ol%C3%A1!%20Vim%20pelo%20site%20da%20Intervia%20e%20quero%20um%20diagn%C3%B3stico%20para%20minha%20empresa."
          target="_blank"
          rel="noopener noreferrer"
          onClick={() => analyticsTracker.rastrearCliqueWhatsapp("barra_fixa_mobile")}
          className="min-h-[46px] inline-flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 active:scale-[0.98] text-white text-xs font-extrabold shadow-md shadow-emerald-600/25 transition-colors"
        >
          <IconeWhatsApp className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>WhatsApp</span>
        </a>
      </div>
    </div>
  );
}
