"use client";

import React, { useState } from "react";
import Link from "next/link";
import { obterUrlApi } from "@/lib/api";

interface ResultadoViabilidade {
  cep: string;
  cepFormatado: string;
  disponivel: boolean;
  statusViabilidade: "disponivel" | "em_expansao" | "sob_consulta_b2b";
  cidade: string;
  uf: string;
  bairro: string;
  velocidadeMaximaMbps: number;
  tecnologia: string;
  mensagem: string;
  zonaRural?: boolean;
}

const CIDADES_OFICIAIS = [
  { nome: "Barra do Garças", uf: "MT", cepBase: "78600584", lat: -15.8902, lng: -52.2567 },
  { nome: "Pontal do Araguaia", uf: "MT", cepBase: "78698000", lat: -15.9089, lng: -52.2756 },
  { nome: "Aragarças", uf: "GO", cepBase: "76240000", lat: -15.8975, lng: -52.2508 },
];

function normalizar(txt: string): string {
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

export function VerificadorCoberturaCep({ compacto = false }: { compacto?: boolean }) {
  const [cep, setCep] = useState("");
  const [carregando, setCarregando] = useState(false);
  const [carregandoGeo, setCarregandoGeo] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const [resultado, setResultado] = useState<ResultadoViabilidade | null>(null);

  const [nome, setNome] = useState("");
  const [whatsapp, setWhatsapp] = useState("");
  const [tipoCliente, setTipoCliente] = useState<"PF" | "PJ">("PF");
  const [leadEnviado, setLeadEnviado] = useState<string | null>(null);
  const [enviandoLead, setEnviandoLead] = useState(false);

  function formatarMascaraCep(v: string) {
    const d = v.replace(/\D/g, "").slice(0, 8);
    return d.length > 5 ? `${d.slice(0, 5)}-${d.slice(5)}` : d;
  }

  async function executarConsultaCep(cepRaw: string) {
    setErro(null);
    setLeadEnviado(null);
    const limpo = cepRaw.replace(/\D/g, "");
    if (limpo.length !== 8) {
      setErro("Informe um CEP válido com 8 dígitos (ex.: 78600-584).");
      return;
    }

    setCep(formatarMascaraCep(limpo));
    setCarregando(true);
    try {
      try {
        localStorage.setItem("intervia_cep_recente", formatarMascaraCep(limpo));
      } catch {}
      const res = await fetch(`${obterUrlApi()}/cobertura/consultar-cep?cep=${encodeURIComponent(limpo)}`);
      const json = await res.json();
      if (!res.ok || !json?.sucesso) {
        setErro(json?.erro?.mensagem || "Não foi possível consultar este CEP agora.");
        setResultado(null);
      } else {
        setResultado(json.dados);
      }
    } catch {
      setErro("Não foi possível conectar ao servidor de viabilidade. Tente novamente em instantes.");
    } finally {
      setCarregando(false);
    }
  }

  async function handleConsultar(e: React.FormEvent) {
    e.preventDefault();
    await executarConsultaCep(cep);
  }

  function handleUsarLocalizacao() {
    setErro(null);
    setLeadEnviado(null);
    setResultado(null);

    if (typeof navigator === "undefined" || !navigator.geolocation) {
      setErro("Seu navegador não suporta geolocalização. Digite seu CEP ao lado.");
      return;
    }

    setCarregandoGeo(true);
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const { latitude, longitude } = pos.coords;
        try {
          let cidadeDetectada = "";
          let ufDetectada = "";
          let bairroDetectado = "";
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
              bairroDetectado = addr.suburb || addr.neighbourhood || addr.quarter || "";
              cepDetectado = (addr.postcode || "").replace(/\D/g, "");
            }
          } catch {
            // segue com fallback geográfico
          }

          if (cepDetectado.length === 8) {
            await executarConsultaCep(cepDetectado);
            return;
          }

          const normCidade = normalizar(cidadeDetectada);
          let match = CIDADES_OFICIAIS.find((c) => normCidade.includes(normalizar(c.nome)));

          const maisProxima = CIDADES_OFICIAIS.map((c) => ({
            cidade: c,
            km: distanciaKm(latitude, longitude, c.lat, c.lng),
          })).sort((a, b) => a.km - b.km)[0];

          if (!match && maisProxima.km <= 25) {
            match = maisProxima.cidade;
          }

          if (match) {
            setCep(formatarMascaraCep(match.cepBase));
            setResultado({
              cep: match.cepBase,
              cepFormatado: formatarMascaraCep(match.cepBase),
              disponivel: true,
              statusViabilidade: "disponivel",
              cidade: match.nome,
              uf: match.uf,
              bairro: bairroDetectado || "Área Urbana",
              velocidadeMaximaMbps: 1000,
              tecnologia: "FTTH",
              mensagem: `Localização confirmada em ${match.nome} - ${match.uf}! A Fibra Óptica Intervia está disponível na sua região com planos de até 1 Giga e Wi-Fi 6.`,
            });
          } else if (maisProxima.km <= 120) {
            setResultado({
              cep: "00000000",
              cepFormatado: "Zona Rural",
              disponivel: true,
              statusViabilidade: "sob_consulta_b2b",
              cidade: cidadeDetectada || maisProxima.cidade.nome,
              uf: ufDetectada || maisProxima.cidade.uf,
              bairro: `Zona Rural (${maisProxima.km.toFixed(0)} km de ${maisProxima.cidade.nome})`,
              velocidadeMaximaMbps: 300,
              tecnologia: "Via Rádio / Torre de Acesso",
              zonaRural: true,
              mensagem:
                "Você está na região rural do Vale do Araguaia! Fazemos instalação de pontos via rádio e montagem de torres de acesso para fazendas, sítios e chácaras.",
            });
          } else {
            setResultado({
              cep: "00000000",
              cepFormatado: "Fora da área",
              disponivel: false,
              statusViabilidade: "em_expansao",
              cidade: cidadeDetectada || "Sua região",
              uf: ufDetectada || "BR",
              bairro: bairroDetectado || "Localização atual",
              velocidadeMaximaMbps: 0,
              tecnologia: "FTTH / Via Rádio",
              mensagem:
                "Atendemos Barra do Garças - MT, Pontal do Araguaia - MT, Aragarças - GO e Zona Rural da região. Caso queira consultar outro endereço, digite o CEP acima.",
            });
          }
        } finally {
          setCarregandoGeo(false);
        }
      },
      (err) => {
        setCarregandoGeo(false);
        if (err.code === err.PERMISSION_DENIED) {
          setErro("Permissão de localização negada no navegador. Digite seu CEP acima para consultar.");
        } else {
          setErro("Não foi possível obter sua localização agora. Digite seu CEP acima.");
        }
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 60000 }
    );
  }

  async function handleRegistrarInteresse(e: React.FormEvent) {
    e.preventDefault();
    if (!resultado) return;
    setEnviandoLead(true);
    setErro(null);
    try {
      const res = await fetch(`${obterUrlApi()}/cobertura/registrar-interesse`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          nome,
          whatsapp,
          cep: resultado.cep,
          bairro: resultado.bairro,
          cidade: `${resultado.cidade} - ${resultado.uf}`,
          tipoCliente,
        }),
      });
      const json = await res.json();
      if (res.ok && json?.sucesso) {
        setLeadEnviado(json.dados?.protocolo || "REGISTRADO");
      } else {
        setErro(json?.erro?.mensagem || "Não foi possível registrar seu interesse.");
      }
    } catch {
      setErro("Falha ao enviar cadastro de interesse.");
    } finally {
      setEnviandoLead(false);
    }
  }

  return (
    <div className={`w-full rounded-2xl border border-[#BDBCBC]/80 dark:border-slate-700 bg-white dark:bg-[#0E152B] ${compacto ? "p-5" : "p-6 md:p-8"} shadow-lg shadow-[#283583]/5`}>
      <form onSubmit={handleConsultar} className="flex flex-col md:flex-row gap-3">
        <input
          type="text"
          inputMode="numeric"
          value={cep}
          onChange={(e) => setCep(formatarMascaraCep(e.target.value))}
          placeholder="Digite seu CEP (ex.: 78600-584)"
          aria-label="Digite seu CEP para verificar cobertura Fibra Óptica"
          className="flex-1 rounded-xl border border-[#BDBCBC] dark:border-slate-700 bg-white dark:bg-[#070B19] px-4 py-3.5 text-[#4A4A49] dark:text-slate-100 placeholder:text-slate-400 focus:border-[#283583] dark:focus:border-[#88D1F5] focus:outline-none focus:ring-2 focus:ring-[#283583]/20 text-base"
        />
        <button
          type="button"
          onClick={handleUsarLocalizacao}
          disabled={carregandoGeo || carregando}
          className="inline-flex items-center justify-center gap-2 rounded-xl border border-[#283583] dark:border-[#88D1F5] bg-[#283583]/5 dark:bg-[#88D1F5]/10 hover:bg-[#283583]/10 dark:hover:bg-[#88D1F5]/20 disabled:opacity-60 px-5 py-3.5 text-[#283583] dark:text-[#88D1F5] font-semibold text-sm sm:text-base transition-colors whitespace-nowrap"
        >
          <svg className="w-5 h-5 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
          </svg>
          {carregandoGeo ? "Localizando..." : "Usar minha localização"}
        </button>
        <button
          type="submit"
          disabled={carregando || carregandoGeo}
          className="rounded-xl bg-[#E40521] hover:bg-[#c5041c] disabled:opacity-60 px-6 py-3.5 text-white font-semibold text-base transition-colors whitespace-nowrap shadow-sm shadow-[#E40521]/25"
        >
          {carregando ? "Verificando..." : "Verificar CEP"}
        </button>
      </form>

      {/* Atalhos rápidos das cidades atendidas */}
      <div className="mt-3 flex flex-wrap items-center gap-2 text-xs text-[#4A4A49] dark:text-slate-400">
        <span className="font-semibold text-[#283583] dark:text-[#88D1F5]">Atendemos:</span>
        {CIDADES_OFICIAIS.map((c) => (
          <button
            key={c.nome}
            type="button"
            onClick={() => executarConsultaCep(c.cepBase)}
            className="rounded-full border border-[#BDBCBC]/80 dark:border-slate-700 px-3 py-1 hover:border-[#283583] dark:hover:border-[#88D1F5] hover:text-[#283583] dark:hover:text-white transition-colors font-medium"
          >
            {c.nome} - {c.uf}
          </button>
        ))}
        <Link
          href="/zona-rural"
          className="rounded-full border border-[#0086CD]/50 bg-[#0086CD]/5 px-3 py-1 text-[#0086CD] dark:text-[#88D1F5] hover:bg-[#0086CD]/15 transition-colors font-semibold"
        >
          Zona Rural (Via Rádio / Torres)
        </Link>
      </div>

      {erro && (
        <p className="mt-3 text-sm font-medium text-[#E40521]" role="alert">
          {erro}
        </p>
      )}

      {resultado && (
        <div className="mt-5 rounded-xl border border-[#BDBCBC]/80 dark:border-slate-700 bg-[#F8FAFC] dark:bg-[#070B19] p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-sm font-semibold text-[#283583] dark:text-[#88D1F5]">
              {resultado.zonaRural ? resultado.bairro : `CEP ${resultado.cepFormatado} · ${resultado.bairro} (${resultado.cidade} - ${resultado.uf})`}
            </span>
            <span
              className={`inline-flex items-center rounded-full px-3 py-1 text-xs font-semibold ${
                resultado.statusViabilidade === "disponivel"
                  ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-300"
                  : resultado.statusViabilidade === "sob_consulta_b2b"
                  ? "bg-sky-100 text-[#283583] dark:bg-[#88D1F5]/20 dark:text-[#88D1F5]"
                  : "bg-amber-100 text-amber-800 dark:bg-amber-500/20 dark:text-amber-300"
              }`}
            >
              {resultado.zonaRural
                ? "Zona Rural • Via Rádio / Torre"
                : resultado.statusViabilidade === "disponivel"
                ? `Fibra Disponível (até ${resultado.velocidadeMaximaMbps} Mega)`
                : resultado.statusViabilidade === "sob_consulta_b2b"
                ? "Viabilidade B2B / Sob Consulta"
                : "Em Expansão FTTH"}
            </span>
          </div>

          <p className="mt-2 text-sm text-[#4A4A49] dark:text-slate-300">{resultado.mensagem}</p>

          {resultado.disponivel ? (
            <div className="mt-4 flex flex-wrap gap-3">
              <Link
                href={resultado.zonaRural ? "/zona-rural" : `/contato?cep=${resultado.cep}`}
                className="inline-flex items-center justify-center rounded-xl bg-[#283583] hover:bg-[#1e2866] px-5 py-2.5 text-sm font-semibold text-white transition-colors"
              >
                {resultado.zonaRural ? "Ver Planos Zona Rural & Torres" : "Contratar / Falar com Consultor"}
              </Link>
              <a
                href={`https://wa.me/5566984130316?text=${encodeURIComponent(
                  `Olá! Verifiquei a cobertura no site da Intervia para ${resultado.cidade} - ${resultado.uf} (${resultado.cepFormatado}) e gostaria de assinar.`
                )}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center rounded-xl border border-[#283583] dark:border-[#88D1F5] px-5 py-2.5 text-sm font-semibold text-[#283583] dark:text-[#88D1F5] hover:bg-[#283583]/5 dark:hover:bg-[#88D1F5]/10 transition-colors"
              >
                Chamar no WhatsApp
              </a>
            </div>
          ) : leadEnviado ? (
            <div className="mt-4 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-500/30 p-4 text-sm text-emerald-900 dark:text-emerald-200">
              Interesse registrado! Protocolo: <strong>{leadEnviado}</strong>. Nossa equipe comercial avisará você assim que a fibra estiver ativa no seu endereço.
            </div>
          ) : (
            <form onSubmit={handleRegistrarInteresse} className="mt-4 grid grid-cols-1 sm:grid-cols-3 gap-3">
              <input
                type="text"
                required
                value={nome}
                onChange={(e) => setNome(e.target.value)}
                placeholder="Seu nome completo"
                className="rounded-xl border border-[#BDBCBC] dark:border-slate-700 bg-white dark:bg-[#0E152B] px-3.5 py-2.5 text-sm text-[#4A4A49] dark:text-white"
              />
              <input
                type="tel"
                required
                value={whatsapp}
                onChange={(e) => setWhatsapp(e.target.value)}
                placeholder="WhatsApp (66) 9...."
                className="rounded-xl border border-[#BDBCBC] dark:border-slate-700 bg-white dark:bg-[#0E152B] px-3.5 py-2.5 text-sm text-[#4A4A49] dark:text-white"
              />
              <div className="flex gap-2">
                <select
                  value={tipoCliente}
                  onChange={(e) => setTipoCliente(e.target.value as "PF" | "PJ")}
                  aria-label="Tipo de cliente"
                  className="rounded-xl border border-[#BDBCBC] dark:border-slate-700 bg-white dark:bg-[#0E152B] px-3 py-2.5 text-sm text-[#4A4A49] dark:text-white"
                >
                  <option value="PF">Residencial</option>
                  <option value="PJ">Empresa</option>
                </select>
                <button
                  type="submit"
                  disabled={enviandoLead}
                  className="flex-1 rounded-xl bg-[#283583] hover:bg-[#1e2866] px-4 py-2.5 text-sm font-semibold text-white transition-colors"
                >
                  {enviandoLead ? "Enviando..." : "Avise-me"}
                </button>
              </div>
            </form>
          )}
        </div>
      )}
    </div>
  );
}
