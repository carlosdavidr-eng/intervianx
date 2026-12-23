"use client";

import React, { useEffect, useState } from "react";
import dynamic from "next/dynamic";

const RegistradorPWA = dynamic(() => import("../pwa/RegistradorPWA"), {
  ssr: false,
});
const GoogleAnalytics = dynamic(() => import("../GoogleAnalytics"), {
  ssr: false,
});
const ProvedorTradutorGlobal = dynamic(
  () =>
    import("../ui/SeletorIdiomas").then((m) => ({
      default: m.ProvedorTradutorGlobal,
    })),
  { ssr: false }
);
const PaletaComandos = dynamic(() => import("../ui/PaletaComandos"), {
  ssr: false,
});
const RastreadorAnalytics = dynamic(() => import("../RastreadorAnalytics"), {
  ssr: false,
});
const ChatFlutuanteIA = dynamic(() => import("../ui/ChatFlutuanteIA"), {
  ssr: false,
});
const BannerConsentimentoCookies = dynamic(
  () =>
    import("../ui/BannerConsentimentoCookies").then((m) => ({
      default: m.BannerConsentimentoCookies,
    })),
  { ssr: false }
);

function useCarregarPosInteracaoOuOcioso(atrasoMs: number): boolean {
  const [pronto, setPronto] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined") return;
    let ativado = false;
    const ativar = () => {
      if (ativado) return;
      ativado = true;
      setPronto(true);
      limpar();
    };

    const eventos: Array<keyof WindowEventMap> = ["pointerdown", "keydown", "scroll", "touchstart"];
    const limpar = () => {
      eventos.forEach((ev) => window.removeEventListener(ev, ativar));
      clearTimeout(timer);
    };

    eventos.forEach((ev) => window.addEventListener(ev, ativar, { once: true, passive: true }));
    const timer = setTimeout(ativar, atrasoMs);

    return limpar;
  }, [atrasoMs]);

  return pronto;
}

export function IlhasGlobaisSuperior() {
  const ocioso = useCarregarPosInteracaoOuOcioso(4000);

  if (!ocioso) return null;

  return (
    <>
      <RegistradorPWA />
      <GoogleAnalytics />
      <ProvedorTradutorGlobal />
      <PaletaComandos />
    </>
  );
}

export function IlhasGlobaisInferior() {
  const ocioso = useCarregarPosInteracaoOuOcioso(4500);

  if (!ocioso) return null;

  return (
    <>
      <RastreadorAnalytics />
      <ChatFlutuanteIA />
      <BannerConsentimentoCookies />
    </>
  );
}
