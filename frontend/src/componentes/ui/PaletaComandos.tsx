"use client";

import React, { useEffect, useState, useMemo, useRef } from "react";
import { useRouter } from "next/navigation";

interface ItemComando {
  id: string;
  titulo: string;
  subtitulo: string;
  categoria: "Fibra & Planos" | "Autoatendimento ISP" | "Institucional & LGPD";
  rota: string;
  badge?: string;
  palavrasChave: string;
}

export default function PaletaComandos() {
  const [aberto, setAberto] = useState(false);
  const [busca, setBusca] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);
  const router = useRouter();

  const itens = useMemo<ItemComando[]>(
    () => [
      {
        id: "cobertura",
        titulo: "Verificar Cobertura por CEP e Bairro",
        subtitulo: "Consulte disponibilidade FTTH em Barra do Garças - MT e região",
        categoria: "Fibra & Planos",
        rota: "/cobertura",
        badge: "CEP",
        palavrasChave: "cobertura cep bairro viabilidade fibra barra do garcas",
      },
      {
        id: "planos-residenciais",
        titulo: "Planos Fibra Residencial (400M, 600M e 1 Giga)",
        subtitulo: "100% Fibra Óptica com Wi-Fi 6 e opção Wi-Fi Mesh",
        categoria: "Fibra & Planos",
        rota: "/servicos",
        badge: "B2C",
        palavrasChave: "planos residencial 400 mega 600 mega 1 giga wifi 6 mesh fibra",
      },
      {
        id: "planos-empresas",
        titulo: "Planos Empresariais e Link Dedicado",
        subtitulo: "Banda 100% garantida e simétrica, IP Fixo e SLA contratual",
        categoria: "Fibra & Planos",
        rota: "/planos-empresas",
        badge: "B2B",
        palavrasChave: "empresas cnpj link dedicado ip fixo sla corporativo fibra",
      },
      {
        id: "agendamento",
        titulo: "Contratar Online & Agendar Instalação Técnica",
        subtitulo: "Checkout em 3 etapas com escolha de data e turno da visita técnica",
        categoria: "Fibra & Planos",
        rota: "/contato",
        badge: "ONLINE",
        palavrasChave: "contratar assinar agendar instalacao visita tecnica protocolo",
      },
      {
        id: "speedtest",
        titulo: "Teste de Velocidade Oficial",
        subtitulo: "Meça download, upload, ping e jitter da sua conexão",
        categoria: "Autoatendimento ISP",
        rota: "/teste-de-velocidade",
        palavrasChave: "teste velocidade speedtest download upload ping jitter",
      },
      {
        id: "central-assinante",
        titulo: "SAC - Dúvidas e Reclamações (2ª Via / Pix / Suporte)",
        subtitulo: "2ª via de fatura, desbloqueio em confiança e chamado técnico",
        categoria: "Autoatendimento ISP",
        rota: "/sac-duvidas-reclamacoes",
        badge: "24H",
        palavrasChave: "central assinante fatura boleto pix segunda via desbloqueio suporte chamado",
      },
      {
        id: "status-rede",
        titulo: "Status da Rede e Manutenções",
        subtitulo: "Disponibilidade da API, backbone e avisos programados",
        categoria: "Autoatendimento ISP",
        rota: "/status",
        palavrasChave: "status rede backbone manutencao fora do ar online",
      },
      {
        id: "lgpd",
        titulo: "Direitos do Titular (LGPD Art. 18) & Contratos SCM",
        subtitulo: "Privacidade, cookies e transparência regulatória",
        categoria: "Institucional & LGPD",
        rota: "/direitos-do-titular",
        palavrasChave: "lgpd privacidade contrato scm anatel direitos titular",
      },
    ],
    []
  );

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setAberto((v) => !v);
      } else if (e.key === "Escape") {
        setAberto(false);
      }
    };
    const onAbrir = () => setAberto(true);
    window.addEventListener("keydown", onKey);
    window.addEventListener("abrir_paleta_comandos", onAbrir);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("abrir_paleta_comandos", onAbrir);
    };
  }, []);

  useEffect(() => {
    if (aberto) setTimeout(() => inputRef.current?.focus(), 50);
  }, [aberto]);

  const filtrados = useMemo(() => {
    const q = busca.trim().toLowerCase();
    if (!q) return itens;
    return itens.filter(
      (i) =>
        i.titulo.toLowerCase().includes(q) ||
        i.subtitulo.toLowerCase().includes(q) ||
        i.palavrasChave.includes(q)
    );
  }, [busca, itens]);

  if (!aberto) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center bg-black/40 backdrop-blur-sm p-4 pt-20"
      onClick={() => setAberto(false)}
    >
      <div
        className="w-full max-w-xl rounded-2xl border border-[#BDBCBC] bg-white shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="border-b border-[#BDBCBC] p-3 flex items-center gap-2">
          <input
            ref={inputRef}
            type="search"
            value={busca}
            onChange={(e) => setBusca(e.target.value)}
            placeholder="Buscar planos fibra, cobertura CEP, 2ª via, teste de velocidade..."
            className="w-full bg-white px-3 py-2 text-sm text-[#4A4A49] focus:outline-none"
          />
          <button
            type="button"
            onClick={() => setAberto(false)}
            className="rounded-lg border border-[#BDBCBC] px-2.5 py-1 text-xs font-semibold text-[#283583]"
          >
            ESC
          </button>
        </div>

        <div className="max-h-96 overflow-y-auto p-2 space-y-1">
          {filtrados.length === 0 ? (
            <p className="p-4 text-center text-sm text-[#4A4A49]">Nenhum atalho encontrado.</p>
          ) : (
            filtrados.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setAberto(false);
                  router.push(item.rota);
                }}
                className="w-full text-left rounded-xl px-4 py-3 hover:bg-[#F7F9FC] transition-colors flex items-center justify-between gap-3"
              >
                <div>
                  <div className="text-sm font-semibold text-[#283583]">{item.titulo}</div>
                  <div className="text-xs text-[#4A4A49]">{item.subtitulo}</div>
                </div>
                {item.badge && (
                  <span className="rounded-full bg-[#283583]/10 px-2.5 py-0.5 text-[11px] font-semibold text-[#283583]">
                    {item.badge}
                  </span>
                )}
              </button>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
