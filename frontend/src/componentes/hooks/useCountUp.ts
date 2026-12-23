"use client";

import { useEffect, useRef, useState } from "react";
import { useReducedMotion } from "./useReveal";

export function useCountUp(alvo: number, duracaoMs = 1000) {
  const reduzirMovimento = useReducedMotion();
  const [valor, setValor] = useState(0);
  const ref = useRef<HTMLSpanElement>(null);
  const iniciado = useRef(false);

  useEffect(() => {
    if (reduzirMovimento) {
      setValor(alvo);
      return;
    }

    const elemento = ref.current;
    if (!elemento) return;

    const observador = new IntersectionObserver(
      ([entrada]) => {
        if (!entrada.isIntersecting || iniciado.current) return;
        iniciado.current = true;

        const inicio = performance.now();
        const passo = (agora: number) => {
          const progresso = Math.min((agora - inicio) / duracaoMs, 1);
          const suavizado = 1 - Math.pow(1 - progresso, 3);
          setValor(Math.round(alvo * suavizado));
          if (progresso < 1) requestAnimationFrame(passo);
        };
        requestAnimationFrame(passo);
      },
      { threshold: 0.4 }
    );

    observador.observe(elemento);
    return () => observador.disconnect();
  }, [alvo, duracaoMs, reduzirMovimento]);

  return { ref, valor };
}