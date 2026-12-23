"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { obterUrlApi } from "@/lib/api";

interface CidadeAtendida {
  id: string;
  nome: string;
  uf: string;
  rotulo: string;
  cepExemplo: string;
  lat: number;
  lng: number;
  resumo: string;
}

const CIDADES_ATENDIDAS: CidadeAtendida[] = [
  {
    id: "barra-do-garcas",
    nome: "Barra do Garças",
    uf: "MT",
    rotulo: "Barra do Garças/ MT",
    cepExemplo: "78600-584",
    lat: -15.8902,
    lng: -52.2567,
    resumo: "Fibra Óptica FTTH até 1 Giga + Link Dedicado + Zona Rural",
  },
  {
    id: "pontal-do-araguaia",
    nome: "Pontal do Araguaia",
    uf: "MT",
    rotulo: "Pontal do Araguaia/ MT",
    cepExemplo: "78698-000",
    lat: -15.9089,
    lng: -52.2756,
    resumo: "Fibra Óptica FTTH até 1 Giga + Wi-Fi 6 + Suporte Local",
  },
  {
    id: "aragarcas",
    nome: "Aragarças",
    uf: "GO",
    rotulo: "Aragarças/ GO",
    cepExemplo: "76240-000",
    lat: -15.8975,
    lng: -52.2508,
    resumo: "Fibra Óptica FTTH até 1 Giga + Empresas & Link Dedicado",
  },
];

function normalizarTexto(txt: string): string {
  return txt
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();
}

function distanciaKm(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

function formatarCep(valor: string): string {
  const d = valor.replace(/\D/g, "").slice(0, 8);
  return d.length > 5 ? `${d.slice(0, 5)}-${d.slice(5)}` : d;
}

interface ResultadoCobertura {
  disponivel: boolean;
  titulo: string;
  detalhe: string;
  velocidade?: string;
  hrefAcao: string;
  textoAcao: string;
}

export function SeletorLocalizacaoCobertura() {
  const [aberto, setAberto] = useState(false);
  const [rotuloAtual, setRotuloAtual] = useState("Barra do Garças/ MT");
  const [cep, setCep] = useState("");
  const [carregandoGeo, setCarregandoGeo] = useState(false);
  const [carregandoCep, setCarregandoCep] = useState(false);
  const [resultado, setResultado] = useState<ResultadoCobertura | null>(null);
  const [erro, setErro] = useState<string | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    try {
      const salvo = localStorage.getItem("intervia_localizacao");
      if (salvo) setRotuloAtual(salvo);
    } catch {}
  }, []);

  useEffect(() => {
    function handleClickFora(e: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setAberto(false);
      }
    }
    if (aberto) {
      document.addEventListener("mousedown", handleClickFora);
    }
    return () => document.removeEventListener("mousedown", handleClickFora);
  }, [aberto]);

  function salvarLocalizacao(rotulo: string) {
    setRotuloAtual(rotulo);
    try {
      localStorage.setItem("intervia_localizacao", rotulo);
    } catch {}
  }

  function selecionarCidade(cidade: CidadeAtendida) {
    setErro(null);
    salvarLocalizacao(cidade.rotulo);
    setResultado({
      disponivel: true,
      titulo: `Atendemos ${cidade.nome} - ${cidade.uf}!`,
      detalhe: cidade.resumo,
      velocidade: "Até 1 Giga FTTH",
      hrefAcao: `/contato?cidade=${encodeURIComponent(cidade.nome)}`,
      textoAcao: "Assinar / Agendar Instalação",
    });
  }

  async function consultarCep(cepInformado: string) {
    const digitos = cepInformado.replace(/\D/g, "");
    if (digitos.length !== 8) {
      setErro("Informe um CEP válido com 8 dígitos (ex.: 78600-584).");
      return;
    }

    setErro(null);
    setCarregandoCep(true);
    try {
      const res = await fetch(`${obterUrlApi()}/cobertura/consultar-cep?cep=${digitos}`);
      const json = await res.json();
      const dados = json?.dados;

      if (res.ok && json?.sucesso && dados) {
        if (dados.disponivel && dados.cidade) {
          const rotulo = `${dados.cidade}/ ${dados.uf || "MT"}`;
          salvarLocalizacao(rotulo);
          setResultado({
            disponivel: true,
            titulo: `Fibra disponível em ${dados.bairro || dados.cidade} (${rotulo})!`,
            detalhe: dados.mensagem || `Tecnologia ${dados.tecnologia || "FTTH"} · CEP ${formatarCep(digitos)}`,
            velocidade: `Até ${dados.velocidadeMaximaMbps || 1000} Mega`,
            hrefAcao: `/contato?cep=${digitos}&bairro=${encodeURIComponent(dados.bairro || dados.cidade)}`,
            textoAcao: "Contratar Agora",
          });
        } else {
          // Verifica se o prefixo do CEP pertence às 3 cidades atendidas (Barra do Garças 7860, Pontal 78698, Aragarças 76240)
          const cidadePorCep =
            digitos.startsWith("7860")
              ? CIDADES_ATENDIDAS[0]
              : digitos.startsWith("78698")
              ? CIDADES_ATENDIDAS[1]
              : digitos.startsWith("76240")
              ? CIDADES_ATENDIDAS[2]
              : null;

          if (cidadePorCep) {
            salvarLocalizacao(cidadePorCep.rotulo);
            setResultado({
              disponivel: true,
              titulo: `Atendemos ${cidadePorCep.nome} - ${cidadePorCep.uf}!`,
              detalhe: `CEP ${formatarCep(digitos)} em nossa região de atuação (Fibra FTTH e Pontos Via Rádio).`,
              velocidade: "Viabilidade Imediata",
              hrefAcao: `/cobertura?cep=${digitos}`,
              textoAcao: "Verificar Endereço / Assinar",
            });
          } else {
            setResultado({
              disponivel: false,
              titulo: `CEP ${formatarCep(digitos)} fora da área urbana mapeada`,
              detalhe:
                "Atendemos Barra do Garças - MT, Pontal do Araguaia - MT, Aragarças - GO e Zona Rural via Rádio / Torres de Acesso.",
              hrefAcao: "/zona-rural",
              textoAcao: "Consultar Zona Rural / Via Rádio",
            });
          }
        }
      } else {
        setErro(json?.erro?.mensagem || "Não foi possível consultar este CEP agora.");
      }
    } catch {
      setErro("Falha ao consultar cobertura. Tente novamente.");
    } finally {
      setCarregandoCep(false);
    }
  }

  function handleUsarGeolocalizacao() {
    setErro(null);
    setResultado(null);

    if (typeof navigator === "undefined" || !navigator.geolocation) {
      setErro("Seu navegador não suporta geolocalização. Digite seu CEP abaixo.");
      return;
    }

    setCarregandoGeo(true);
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const { latitude, longitude } = pos.coords;
        try {
          // 1. Tenta geocodificação reversa (Nominatim) para obter cidade e CEP exatos
          let cidadeDetectada = "";
          let ufDetectada = "";
          let cepDetectado = "";

          try {
            const resp = await fetch(
              `https://nominatim.openstreetmap.org/reverse?format=json&lat=${latitude}&lon=${longitude}&addressdetails=1&accept-language=pt-BR`
            );
            if (resp.ok) {
              const geo = await resp.json();
              const addr = geo?.address || {};
              cidadeDetectada = addr.city || addr.town || addr.municipality || addr.village || "";
              ufDetectada = addr.state_code || "";
              cepDetectado = (addr.postcode || "").replace(/\D/g, "");
            }
          } catch {
            // fallback por distância geográfica abaixo
          }

          // 2. Verifica correspondência com as 3 cidades oficiais atendidas
          const normCidade = normalizarTexto(cidadeDetectada);
          let match = CIDADES_ATENDIDAS.find((c) => normCidade.includes(normalizarTexto(c.nome)));

          // 3. Fallback por proximidade (raio urbano de 25 km ou zona rural até 120 km do Vale do Araguaia)
          const distancias = CIDADES_ATENDIDAS.map((c) => ({
            cidade: c,
            km: distanciaKm(latitude, longitude, c.lat, c.lng),
          })).sort((a, b) => a.km - b.km);

          const maisProxima = distancias[0];
          if (!match && maisProxima.km <= 25) {
            match = maisProxima.cidade;
          }

          if (match) {
            salvarLocalizacao(match.rotulo);
            if (cepDetectado.length === 8) {
              setCep(formatarCep(cepDetectado));
              await consultarCep(cepDetectado);
            } else {
              setResultado({
                disponivel: true,
                titulo: `Localização confirmada: ${match.nome} - ${match.uf}!`,
                detalhe: match.resumo,
                velocidade: "Cobertura Ativa até 1 Giga",
                hrefAcao: `/contato?cidade=${encodeURIComponent(match.nome)}`,
                textoAcao: "Assine já na sua região",
              });
            }
          } else if (maisProxima.km <= 120) {
            const rotuloRural = cidadeDetectada ? `${cidadeDetectada} (Região)` : "Zona Rural / Araguaia";
            salvarLocalizacao(rotuloRural);
            setResultado({
              disponivel: true,
              titulo: `Você está na região rural próxima a ${maisProxima.cidade.nome} (${maisProxima.km.toFixed(0)} km)!`,
              detalhe:
                "Atendemos propriedades rurais com instalação de pontos via rádio e montagem de torres de acesso.",
              velocidade: "Projeto Via Rádio / Torre",
              hrefAcao: "/zona-rural",
              textoAcao: "Solicitar Viabilidade Rural",
            });
          } else {
            const localTxt = cidadeDetectada
              ? `${cidadeDetectada}${ufDetectada ? `/${ufDetectada}` : ""}`
              : "sua localização atual";
            setResultado({
              disponivel: false,
              titulo: `Identificamos ${localTxt}`,
              detalhe:
                "No momento nossa rede atende Barra do Garças - MT, Pontal do Araguaia - MT, Aragarças - GO e Zona Rural da região. Você pode selecionar uma cidade ou digitar outro CEP abaixo.",
              hrefAcao: "/cobertura",
              textoAcao: "Ver Mapa de Bairros Atendidos",
            });
          }
        } finally {
          setCarregandoGeo(false);
        }
      },
      (err) => {
        setCarregandoGeo(false);
        if (err.code === err.PERMISSION_DENIED) {
          setErro("Permissão de localização negada no navegador. Selecione sua cidade ou digite seu CEP abaixo.");
        } else {
          setErro("Não foi possível obter sua localização agora. Selecione uma cidade ou informe seu CEP.");
        }
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 60000 }
    );
  }

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={() => setAberto((v) => !v)}
        aria-expanded={aberto}
        aria-label="Selecionar localização ou verificar cobertura por GPS e CEP"
        title="Clique para usar sua localização geográfica ou consultar cobertura por CEP"
        className="inline-flex items-center gap-1 rounded-full px-2.5 py-1 font-semibold text-[#283583] dark:text-[#88D1F5] hover:bg-[#283583]/10 dark:hover:bg-[#88D1F5]/15 transition-colors whitespace-nowrap"
      >
        <svg className="w-3.5 h-3.5 text-[#E40521] shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
        </svg>
        <span>{rotuloAtual}</span>
        <svg
          className={`w-3 h-3 transition-transform duration-200 ${aberto ? "rotate-180" : ""}`}
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
          aria-hidden="true"
        >
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M19 9l-7 7-7-7" />
        </svg>
      </button>

      {aberto && (
        <div className="fixed sm:absolute left-3 right-3 sm:left-0 sm:right-auto mt-2 sm:w-[370px] rounded-2xl border border-[#BDBCBC] dark:border-slate-700 bg-white dark:bg-[#0E152B] p-4 shadow-2xl z-50 text-left space-y-3.5">
          <div className="flex items-start justify-between gap-2">
            <div>
              <p className="text-sm font-bold text-[#283583] dark:text-white">
                Onde você quer sua Intervia?
              </p>
              <p className="text-[11px] text-[#4A4A49] dark:text-slate-400">
                Use sua localização atual, escolha a cidade ou digite seu CEP.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setAberto(false)}
              aria-label="Fechar seletor de localização"
              className="text-slate-400 hover:text-slate-600 dark:hover:text-white text-sm px-1"
            >
              ✕
            </button>
          </div>

          {/* 1. Botão de Geolocalização (GPS do Navegador) */}
          <button
            type="button"
            onClick={handleUsarGeolocalizacao}
            disabled={carregandoGeo}
            className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-[#283583] hover:bg-[#1e2866] disabled:opacity-60 px-3.5 py-2.5 text-xs font-bold text-white transition-colors"
          >
            <svg className="w-4 h-4 text-[#88D1F5]" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
            {carregandoGeo ? "Buscando sua localização..." : "Usar minha localização geográfica atual"}
          </button>

          {/* 2. Cidades Atendidas pela Intervia */}
          <div>
            <p className="text-[11px] font-bold uppercase tracking-wider text-[#0086CD] dark:text-[#88D1F5] mb-1.5">
              Cidades Atendidas
            </p>
            <div className="grid grid-cols-1 gap-1.5">
              {CIDADES_ATENDIDAS.map((cidade) => {
                const selecionada = rotuloAtual === cidade.rotulo;
                return (
                  <button
                    key={cidade.id}
                    type="button"
                    onClick={() => selecionarCidade(cidade)}
                    className={`flex items-center justify-between rounded-xl border px-3 py-2 text-xs font-semibold transition-colors ${
                      selecionada
                        ? "border-[#283583] dark:border-[#88D1F5] bg-[#283583]/10 dark:bg-[#88D1F5]/15 text-[#283583] dark:text-white"
                        : "border-[#BDBCBC]/70 dark:border-slate-700 hover:border-[#283583] text-[#4A4A49] dark:text-slate-300"
                    }`}
                  >
                    <span>{cidade.rotulo}</span>
                    <span className="text-[10px] font-bold text-emerald-600 dark:text-emerald-400">
                      ● Cobertura Ativa
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* 3. Consulta Rápida por CEP */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              consultarCep(cep);
            }}
            className="pt-2 border-t border-[#BDBCBC]/50 dark:border-slate-800"
          >
            <label className="block text-[11px] font-bold uppercase tracking-wider text-[#283583] dark:text-[#88D1F5] mb-1.5">
              Ou digite seu CEP
            </label>
            <div className="flex gap-2">
              <input
                type="text"
                inputMode="numeric"
                value={cep}
                onChange={(e) => setCep(formatarCep(e.target.value))}
                placeholder="Ex.: 78600-584"
                className="flex-1 rounded-xl border border-[#BDBCBC] dark:border-slate-700 bg-white dark:bg-[#070B19] px-3 py-2 text-xs text-[#283583] dark:text-white focus:outline-none focus:border-[#283583]"
              />
              <button
                type="submit"
                disabled={carregandoCep}
                className="rounded-xl bg-[#E40521] hover:bg-[#c5041c] disabled:opacity-60 px-3.5 py-2 text-xs font-bold text-white transition-colors shrink-0"
              >
                {carregandoCep ? "..." : "Verificar"}
              </button>
            </div>
          </form>

          {erro && (
            <p className="text-xs font-semibold text-[#E40521]" role="alert">
              {erro}
            </p>
          )}

          {resultado && (
            <div
              className={`rounded-xl border p-3 space-y-1.5 ${
                resultado.disponivel
                  ? "border-emerald-300 bg-emerald-50 dark:border-emerald-500/30 dark:bg-emerald-950/40"
                  : "border-amber-300 bg-amber-50 dark:border-amber-500/30 dark:bg-amber-950/40"
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs font-bold text-[#283583] dark:text-white">{resultado.titulo}</p>
                {resultado.velocidade && (
                  <span className="rounded-full bg-[#283583] text-white px-2 py-0.5 text-[10px] font-bold whitespace-nowrap">
                    {resultado.velocidade}
                  </span>
                )}
              </div>
              <p className="text-[11px] text-[#4A4A49] dark:text-slate-300">{resultado.detalhe}</p>
              <Link
                href={resultado.hrefAcao}
                onClick={() => setAberto(false)}
                className="mt-1 inline-flex items-center justify-center rounded-lg bg-[#E40521] hover:bg-[#c5041c] px-3 py-1.5 text-xs font-bold text-white transition-colors"
              >
                {resultado.textoAcao} →
              </Link>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
