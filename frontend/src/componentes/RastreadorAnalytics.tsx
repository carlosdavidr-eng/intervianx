"use client";

import { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";
import { obterUrlApi } from "@/lib/api";

const CHAVE_SESSAO = "intervia_analytics_sessao";
const CHAVE_VISITA = "intervia_analytics_visita";

interface EventoRastreado {
  tipo: "visita" | "pagina" | "artigo" | "clique";
  caminho?: string;
  titulo?: string;
  slug?: string;
  origem?: string;
}

function gerarIdUnico(): string {
  try {
    if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
      return crypto.randomUUID();
    }
  } catch {
    // fallback
  }
  return `${Date.now()}-${Math.random().toString(36).substring(2, 9)}`;
}

function obterSessao(): string {
  try {
    if (typeof window === "undefined") return "";
    let sessao = sessionStorage.getItem(CHAVE_SESSAO);
    if (!sessao) {
      sessao = gerarIdUnico();
      sessionStorage.setItem(CHAVE_SESSAO, sessao);
    }
    return sessao;
  } catch {
    return "";
  }
}

function enviar(eventos: EventoRastreado[]): void {
  try {
    if (eventos.length === 0 || typeof navigator === "undefined") return;

    const sessao = obterSessao();
    const corpo = JSON.stringify({
      eventos: eventos.map((e) => ({ ...e, sessao })),
    });

    const urlEndpoint = `${obterUrlApi()}/analytics/eventos`;

    if (navigator.sendBeacon) {
      try {
        const blob = new Blob([corpo], { type: "application/json" });
        if (navigator.sendBeacon(urlEndpoint, blob)) return;
      } catch {
        // segue para fetch
      }
    }

    fetch(urlEndpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: corpo,
      keepalive: true,
    }).catch(() => {});
  } catch {
    // Silencia qualquer exceção
  }
}

function ehRotaPublica(caminho: string): boolean {
  return (
    !caminho.startsWith("/admin") &&
    !caminho.startsWith("/_next") &&
    !caminho.startsWith("/api")
  );
}

export default function RastreadorAnalytics() {
  const pathname = usePathname();
  const eventosPendentes = useRef<EventoRastreado[]>([]);
  const ultimaRota = useRef<string>("");

  useEffect(() => {
    const despejar = () => {
      if (eventosPendentes.current.length === 0) return;
      const lote = eventosPendentes.current;
      eventosPendentes.current = [];
      enviar(lote);
    };

    const timer = setInterval(despejar, 2500);
    window.addEventListener("pagehide", despejar);
    return () => {
      clearInterval(timer);
      window.removeEventListener("pagehide", despejar);
      despejar();
    };
  }, []);

  useEffect(() => {
    try {
      if (!pathname || !ehRotaPublica(pathname)) return;

      const sessao = obterSessao();
      const novaSessao = !!sessao;

      if (ultimaRota.current !== pathname) {
        let jaVisitou = false;
        try {
          jaVisitou = sessionStorage.getItem(CHAVE_VISITA) === "1";
        } catch {}

        const eventoInicial: EventoRastreado[] = [];
        if (novaSessao && !jaVisitou) {
          eventoInicial.push({
            tipo: "visita",
            caminho: pathname,
            origem: typeof document !== "undefined" ? document.referrer || undefined : undefined,
          });
          try {
            sessionStorage.setItem(CHAVE_VISITA, "1");
          } catch {}
        }

        eventoInicial.push({
          tipo: "pagina",
          caminho: pathname,
          titulo: typeof document !== "undefined" ? document.title.slice(0, 120) : undefined,
        });
        // Envia imediatamente o pageview para garantir registro mesmo em navegação rápida
        enviar(eventoInicial);
        ultimaRota.current = pathname;
      }

      const aoClicar = (evento: MouseEvent) => {
        try {
          const alvo = evento.target as HTMLElement | null;
          const link = alvo?.closest?.("a") as HTMLAnchorElement | null;
          if (!link?.href) return;

          const urlObj = new URL(link.href, window.location.origin);
          if (urlObj.origin !== window.location.origin) return;
          const cam = urlObj.pathname;
          if (!ehRotaPublica(cam)) return;

          if (cam.startsWith("/intervia-e-voce/")) {
            eventosPendentes.current.push({
              tipo: "artigo",
              caminho: cam,
              slug: cam.replace("/intervia-e-voce/", ""),
              titulo: link.textContent?.trim().slice(0, 180) || "Intervia e Você",
            });
          } else if (
            cam === "/teste-de-velocidade" ||
            cam === "/assinar" ||
            cam === "/sac-duvidas-reclamacoes" ||
            cam === "/zona-rural" ||
            cam === "/cobertura" ||
            cam === "/planos-empresas" ||
            cam === "/intervia-e-voce"
          ) {
            eventosPendentes.current.push({
              tipo: "clique",
              caminho: cam,
              titulo: link.textContent?.trim().slice(0, 120) || cam,
            });
          }
        } catch {}
      };

      document.addEventListener("click", aoClicar);
      return () => document.removeEventListener("click", aoClicar);
    } catch {}
  }, [pathname]);

  return null;
}
