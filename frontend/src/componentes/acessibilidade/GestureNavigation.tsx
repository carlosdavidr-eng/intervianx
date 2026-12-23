"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";

interface GestureNavigationProps {
  ativo: boolean;
  onDesativar: () => void;
}

type EstadoGestos = "consentimento" | "carregando" | "ativo" | "erro";

// Conexões básicas da mão para feedback visual leve no preview
const CONEXOES_MAO: Array<[number, number]> = [
  [0, 1], [1, 2], [2, 3], [3, 4],
  [0, 5], [5, 6], [6, 7], [7, 8],
  [5, 9], [9, 10], [10, 11], [11, 12],
  [9, 13], [13, 14], [14, 15], [15, 16],
  [13, 17], [17, 18], [18, 19], [19, 20],
  [0, 17],
];

const MODEL_URL =
  "https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task";
const WASM_URL = "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision/wasm";

/**
 * Navegação por Gestos via Câmera (MediaPipe Hand Landmarker) 100% client-side.
 * - Importação dinâmica de @mediapipe/tasks-vision somente após consentimento LGPD do usuário.
 * - Indicador levantado: movimenta cursor virtual suavizado (lerp).
 * - Pinça (polegar + indicador juntos): dispara clique com debounce/cooldown.
 * - Mão aberta subindo/descendo: scroll vertical suave da página.
 */
export default function GestureNavigation({ ativo, onDesativar }: GestureNavigationProps) {
  const [estado, setEstado] = useState<EstadoGestos>("consentimento");
  const [mensagemErro, setMensagemErro] = useState<string>("");
  const [previewOculto, setPreviewOculto] = useState(false);
  const [gestoAtual, setGestoAtual] = useState<string>("Aguardando mão...");
  const [cursorPos, setCursorPos] = useState<{ x: number; y: number; visivel: boolean }>({
    x: -100,
    y: -100,
    visivel: false,
  });
  const [clicandoVisual, setClicandoVisual] = useState(false);

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const landmarkerRef = useRef<any>(null);
  const rafRef = useRef<number | null>(null);

  // Estado mutável para loop de 60fps sem re-renders desnecessários
  const smoothPosRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const ultimoCliqueRef = useRef<number>(0);
  const pincaAnteriorRef = useRef<boolean>(false);
  const ultimoScrollYRef = useRef<number | null>(null);
  const ultimoVideoTimeRef = useRef<number>(-1);

  const encerrarRecursos = useCallback(() => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => {
        try {
          track.stop();
        } catch {}
      });
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    if (landmarkerRef.current) {
      try {
        landmarkerRef.current.close?.();
      } catch {}
      landmarkerRef.current = null;
    }
    ultimoScrollYRef.current = null;
    pincaAnteriorRef.current = false;
    setCursorPos((p) => ({ ...p, visivel: false }));
  }, []);

  const desativarTudo = useCallback(() => {
    encerrarRecursos();
    setEstado("consentimento");
    setMensagemErro("");
    onDesativar();
  }, [encerrarRecursos, onDesativar]);

  useEffect(() => {
    if (!ativo) {
      encerrarRecursos();
      setEstado("consentimento");
      setMensagemErro("");
    }
    return () => {
      encerrarRecursos();
    };
  }, [ativo, encerrarRecursos]);

  // Tecla Esc encerra imediatamente a câmera
  useEffect(() => {
    if (!ativo) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        desativarTudo();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [ativo, desativarTudo]);

  const iniciarCameraEGestos = async () => {
    if (typeof window === "undefined") return;

    if (!navigator.mediaDevices || typeof navigator.mediaDevices.getUserMedia !== "function") {
      setEstado("erro");
      setMensagemErro(
        "Seu navegador não suporta acesso à câmera (getUserMedia) ou a página não está em HTTPS."
      );
      return;
    }

    setEstado("carregando");
    setMensagemErro("");

    try {
      // 1. Solicita webcam em resolução leve (melhor FPS e menor consumo de CPU/bateria)
      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: "user",
          width: { ideal: 320 },
          height: { ideal: 240 },
        },
        audio: false,
      });
      streamRef.current = stream;

      // 2. Importação dinâmica sob demanda do MediaPipe Hand Landmarker
      const vision = await import("@mediapipe/tasks-vision");
      const fileset = await vision.FilesetResolver.forVisionTasks(WASM_URL);

      let handLandmarker: any;
      try {
        handLandmarker = await vision.HandLandmarker.createFromOptions(fileset, {
          baseOptions: {
            modelAssetPath: MODEL_URL,
            delegate: "GPU",
          },
          runningMode: "VIDEO",
          numHands: 1,
          minHandDetectionConfidence: 0.6,
          minHandPresenceConfidence: 0.6,
          minTrackingConfidence: 0.6,
        });
      } catch {
        // Fallback automático para CPU caso GPU WebGL não esteja disponível
        handLandmarker = await vision.HandLandmarker.createFromOptions(fileset, {
          baseOptions: {
            modelAssetPath: MODEL_URL,
            delegate: "CPU",
          },
          runningMode: "VIDEO",
          numHands: 1,
          minHandDetectionConfidence: 0.6,
          minHandPresenceConfidence: 0.6,
          minTrackingConfidence: 0.6,
        });
      }

      landmarkerRef.current = handLandmarker;
      smoothPosRef.current = { x: window.innerWidth / 2, y: window.innerHeight / 2 };
      setEstado("ativo");
    } catch (err: any) {
      encerrarRecursos();
      const nome = String(err?.name || "");
      if (nome === "NotAllowedError" || nome === "PermissionDeniedError") {
        setMensagemErro("Permissão da câmera negada. Libere o acesso nas configurações do navegador para usar gestos.");
      } else if (nome === "NotFoundError" || nome === "DevicesNotFoundError") {
        setMensagemErro("Nenhuma webcam foi detectada neste dispositivo.");
      } else if (nome === "NotReadableError") {
        setMensagemErro("A câmera já está sendo usada por outro aplicativo.");
      } else {
        setMensagemErro("Não foi possível inicializar o modelo de gestos localmente. Tente novamente.");
      }
      setEstado("erro");
    }
  };

  // Vincula o MediaStream ao <video> e inicia o loop de detecção quando estado === "ativo"
  useEffect(() => {
    if (estado !== "ativo" || !streamRef.current || !landmarkerRef.current) return;

    const video = videoRef.current;
    if (!video) return;

    video.srcObject = streamRef.current;
    video.play().catch(() => {});

    const processarFrame = () => {
      const vid = videoRef.current;
      const detector = landmarkerRef.current;
      if (!vid || !detector) return;

      if (vid.readyState >= 2 && vid.currentTime !== ultimoVideoTimeRef.current) {
        ultimoVideoTimeRef.current = vid.currentTime;
        const agora = performance.now();
        let resultado: any = null;
        try {
          resultado = detector.detectForVideo(vid, agora);
        } catch {
          resultado = null;
        }

        const landmarks = resultado?.landmarks?.[0];
        const canvas = canvasRef.current;
        if (canvas && !previewOculto) {
          const ctx = canvas.getContext("2d");
          if (ctx) {
            ctx.clearRect(0, 0, canvas.width, canvas.height);
            if (landmarks) {
              ctx.strokeStyle = "#88D1F5";
              ctx.lineWidth = 2;
              for (const [a, b] of CONEXOES_MAO) {
                const pA = landmarks[a];
                const pB = landmarks[b];
                if (!pA || !pB) continue;
                ctx.beginPath();
                ctx.moveTo((1 - pA.x) * canvas.width, pA.y * canvas.height);
                ctx.lineTo((1 - pB.x) * canvas.width, pB.y * canvas.height);
                ctx.stroke();
              }
              ctx.fillStyle = "#E40521";
              for (const pt of landmarks) {
                ctx.beginPath();
                ctx.arc((1 - pt.x) * canvas.width, pt.y * canvas.height, 2.5, 0, Math.PI * 2);
                ctx.fill();
              }
            }
          }
        }

        if (landmarks && landmarks.length >= 21) {
          const polegarTip = landmarks[4];
          const indicadorTip = landmarks[8];
          const indicadorPip = landmarks[6];
          const medioTip = landmarks[12];
          const medioPip = landmarks[10];
          const anelarTip = landmarks[16];
          const anelarPip = landmarks[14];
          const mindinhoTip = landmarks[20];
          const mindinhoPip = landmarks[18];

          const indicadorLevantado = indicadorTip.y < indicadorPip.y;
          const medioLevantado = medioTip.y < medioPip.y;
          const anelarLevantado = anelarTip.y < anelarPip.y;
          const mindinhoLevantado = mindinhoTip.y < mindinhoPip.y;

          const maoAberta =
            indicadorLevantado && medioLevantado && anelarLevantado && mindinhoLevantado;

          // Distância euclidiana normalizada entre ponta do polegar e do indicador (pinça)
          const dx = polegarTip.x - indicadorTip.x;
          const dy = polegarTip.y - indicadorTip.y;
          const distPinca = Math.hypot(dx, dy);
          const emPinca = distPinca < 0.055;

          if (maoAberta && !emPinca) {
            // Mão aberta subindo/descendo: scroll vertical suave
            const centroY = landmarks[9].y;
            if (ultimoScrollYRef.current !== null) {
              const deltaY = centroY - ultimoScrollYRef.current;
              if (Math.abs(deltaY) > 0.006) {
                window.scrollBy({
                  top: deltaY * 1400,
                  behavior: "auto",
                });
              }
            }
            ultimoScrollYRef.current = centroY;
            pincaAnteriorRef.current = false;
            setGestoAtual("Rolando página (mão aberta)");
            setCursorPos((p) => (p.visivel ? { ...p, visivel: false } : p));
          } else if (indicadorLevantado || emPinca) {
            ultimoScrollYRef.current = null;
            // Espelhamento horizontal (1 - x) + suavização lerp
            const alvoX = Math.max(0, Math.min(window.innerWidth, (1 - indicadorTip.x) * window.innerWidth));
            const alvoY = Math.max(0, Math.min(window.innerHeight, indicadorTip.y * window.innerHeight));
            const alpha = 0.28;
            const nx = smoothPosRef.current.x + (alvoX - smoothPosRef.current.x) * alpha;
            const ny = smoothPosRef.current.y + (alvoY - smoothPosRef.current.y) * alpha;
            smoothPosRef.current = { x: nx, y: ny };

            setCursorPos({ x: nx, y: ny, visivel: true });

            if (emPinca && !pincaAnteriorRef.current && agora - ultimoCliqueRef.current > 650) {
              ultimoCliqueRef.current = agora;
              setClicandoVisual(true);
              setGestoAtual("Clique executado (pinça)");
              setTimeout(() => setClicandoVisual(false), 260);

              const elemento = document.elementFromPoint(nx, ny) as HTMLElement | null;
              if (elemento && !elemento.closest("[data-gesture-ui='true']")) {
                elemento.focus?.();
                elemento.click();
              }
            } else if (!emPinca) {
              setGestoAtual("Cursor ativo (indicador)");
            }
            pincaAnteriorRef.current = emPinca;
          } else {
            ultimoScrollYRef.current = null;
            pincaAnteriorRef.current = false;
            setGestoAtual("Mão detectada — levante o indicador");
          }
        } else {
          ultimoScrollYRef.current = null;
          pincaAnteriorRef.current = false;
          setGestoAtual("Mostre sua mão para a câmera...");
          setCursorPos((p) => (p.visivel ? { ...p, visivel: false } : p));
        }
      }

      rafRef.current = requestAnimationFrame(processarFrame);
    };

    rafRef.current = requestAnimationFrame(processarFrame);
    return () => {
      if (rafRef.current !== null) {
        cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
    };
  }, [estado, previewOculto]);

  if (!ativo) return null;

  return (
    <>
      {/* Cursor Virtual Suavizado */}
      {estado === "ativo" && cursorPos.visivel && (
        <div
          aria-hidden="true"
          style={{
            transform: `translate3d(${cursorPos.x - 14}px, ${cursorPos.y - 14}px, 0)`,
          }}
          className={`pointer-events-none fixed left-0 top-0 z-[90] h-7 w-7 rounded-full border-2 transition-transform duration-75 ${
            clicandoVisual
              ? "scale-75 border-[#E40521] bg-[#E40521]/35 shadow-lg shadow-[#E40521]/40"
              : "border-[#283583] dark:border-[#88D1F5] bg-[#0086CD]/25 shadow-md"
          }`}
        >
          <span className="absolute left-1/2 top-1/2 h-2 w-2 -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#E40521]" />
        </div>
      )}

      {/* Modal de Privacidade LGPD antes de solicitar permissão da câmera */}
      {estado === "consentimento" && (
        <div
          data-gesture-ui="true"
          role="dialog"
          aria-modal="true"
          aria-labelledby="titulo-gestos-lgpd"
          className="fixed inset-0 z-[80] flex items-center justify-center bg-slate-950/60 backdrop-blur-sm p-4"
        >
          <div className="w-full max-w-md rounded-3xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0E152B] p-6 shadow-2xl space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <span className="inline-flex rounded-full bg-emerald-100 dark:bg-emerald-500/15 px-3 py-1 text-[11px] font-bold uppercase text-emerald-800 dark:text-emerald-300">
                  Privacidade LGPD · 100% Local
                </span>
                <h2 id="titulo-gestos-lgpd" className="mt-2 text-lg font-bold text-[#283583] dark:text-white">
                  Navegação por Gestos (Câmera)
                </h2>
              </div>
              <button
                type="button"
                onClick={desativarTudo}
                aria-label="Fechar aviso de navegação por gestos"
                className="rounded-lg px-2 py-1 text-xs font-bold text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                ✕
              </button>
            </div>

            <p className="text-xs sm:text-sm text-[#4A4A49] dark:text-slate-300 leading-relaxed">
              <strong>Nenhuma imagem ou vídeo é gravado ou enviado para nossos servidores.</strong> Todo o
              reconhecimento de gestos acontece localmente no seu navegador via MediaPipe.
            </p>

            <ul className="rounded-2xl bg-[#F8FAFC] dark:bg-[#070B19] border border-slate-200/80 dark:border-slate-800 p-3.5 space-y-1.5 text-xs text-[#4A4A49] dark:text-slate-300">
              <li>
                <strong className="text-[#283583] dark:text-[#88D1F5]">☝ Indicador levantado:</strong> move o cursor na tela.
              </li>
              <li>
                <strong className="text-[#283583] dark:text-[#88D1F5]">👌 Pinça (polegar + indicador):</strong> executa clique.
              </li>
              <li>
                <strong className="text-[#283583] dark:text-[#88D1F5]">✋ Mão aberta (subir/descer):</strong> rola a página.
              </li>
            </ul>

            <div className="flex flex-col-reverse sm:flex-row justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={desativarTudo}
                className="rounded-full border border-slate-300 dark:border-slate-700 px-4 py-2 text-xs font-bold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={iniciarCameraEGestos}
                className="rounded-full bg-[#283583] hover:bg-[#1e2866] px-5 py-2 text-xs font-bold text-white shadow-sm"
              >
                Permitir Câmera e Ativar
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Carregando ou Erro */}
      {(estado === "carregando" || estado === "erro") && (
        <div
          data-gesture-ui="true"
          className="fixed left-4 bottom-20 z-[75] w-72 rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0E152B] p-4 shadow-2xl space-y-3"
        >
          {estado === "carregando" ? (
            <div className="flex items-center gap-3 text-xs font-semibold text-[#283583] dark:text-white">
              <span className="h-4 w-4 animate-spin rounded-full border-2 border-[#283583] border-t-transparent dark:border-[#88D1F5] dark:border-t-transparent" />
              <span>Carregando modelo de gestos localmente...</span>
            </div>
          ) : (
            <>
              <p className="text-xs font-semibold text-[#E40521] leading-relaxed">{mensagemErro}</p>
              <div className="flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={desativarTudo}
                  className="rounded-full bg-slate-100 dark:bg-slate-800 px-3.5 py-1.5 text-xs font-bold text-slate-700 dark:text-slate-200"
                >
                  Fechar
                </button>
              </div>
            </>
          )}
        </div>
      )}

      {/* Mini Preview Compacto da Câmera Espelhada */}
      {estado === "ativo" && (
        <div
          data-gesture-ui="true"
          className="fixed left-4 bottom-20 z-[75] w-56 rounded-2xl border border-[#283583]/30 dark:border-slate-700 bg-white/95 dark:bg-[#0E152B]/95 backdrop-blur-md shadow-2xl overflow-hidden"
        >
          <div className="flex items-center justify-between px-3 py-2 border-b border-slate-100 dark:border-slate-800">
            <span className="inline-flex items-center gap-1.5 text-[11px] font-bold text-[#283583] dark:text-[#88D1F5]">
              <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
              Gestos Ativos
            </span>
            <button
              type="button"
              onClick={() => setPreviewOculto((v) => !v)}
              className="text-[10px] font-bold text-[#0086CD] dark:text-[#88D1F5] hover:underline"
            >
              {previewOculto ? "Mostrar" : "Ocultar"}
            </button>
          </div>

          <div className={`relative bg-slate-950 ${previewOculto ? "h-0 overflow-hidden" : "aspect-[4/3] w-full"}`}>
            <video
              ref={videoRef}
              playsInline
              muted
              autoPlay
              className="h-full w-full object-cover -scale-x-100"
            />
            <canvas
              ref={canvasRef}
              width={224}
              height={168}
              className="pointer-events-none absolute inset-0 h-full w-full"
            />
          </div>

          <div className="p-2.5 space-y-2">
            <p className="text-[11px] font-medium text-slate-600 dark:text-slate-300 truncate" title={gestoAtual}>
              {gestoAtual}
            </p>
            <button
              type="button"
              onClick={desativarTudo}
              className="w-full rounded-xl bg-[#E40521] hover:bg-[#c5041c] px-3 py-1.5 text-xs font-bold text-white transition-colors"
            >
              Desativar Câmera (Esc)
            </button>
          </div>
        </div>
      )}
    </>
  );
}
