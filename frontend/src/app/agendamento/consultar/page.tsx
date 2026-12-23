"use client";

import React, { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import Cabecalho from "@/componentes/cabecalho";
import Rodape from "@/componentes/rodape";
import Conteiner from "@/componentes/layout/conteiner";
import {
  clienteApiAgenda,
  ResumoProtocolo,
  SlotHorario,
} from "@/lib/agenda/ClienteApiAgenda";

function ConteudoConsultaProtocolo() {
  const searchParams = useSearchParams();
  const [codigo, setCodigo] = useState(searchParams.get("protocolo") || "");
  const [token, setToken] = useState(searchParams.get("token") || "");
  const [carregando, setCarregando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const [resumo, setResumo] = useState<ResumoProtocolo | null>(null);

  const [modoRemarcar, setModoRemarcar] = useState(false);
  const [novaData, setNovaData] = useState("");
  const [slots, setSlots] = useState<SlotHorario[]>([]);
  const [novaHora, setNovaHora] = useState("");
  const [processando, setProcessando] = useState(false);
  const [avisoSucesso, setAvisoSucesso] = useState<string | null>(null);

  const buscar = async (cod: string, tok: string) => {
    if (!cod.trim() || !tok.trim()) return;
    setCarregando(true);
    setErro(null);
    setAvisoSucesso(null);
    try {
      const dados = await clienteApiAgenda.consultarProtocolo(cod.trim(), tok.trim());
      setResumo(dados);
      setNovaData(dados.dataAgendamento);
    } catch (e: any) {
      setResumo(null);
      setErro(e?.message || "Não foi possível localizar o agendamento.");
    } finally {
      setCarregando(false);
    }
  };

  useEffect(() => {
    const p = searchParams.get("protocolo");
    const t = searchParams.get("token");
    if (p && t) {
      buscar(p, t);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!modoRemarcar || !novaData || !resumo) return;
    clienteApiAgenda
      .consultarDisponibilidadeDia(novaData, resumo.servicoId)
      .then((d) => setSlots(d.slots || []))
      .catch(() => setSlots([]));
  }, [modoRemarcar, novaData, resumo]);

  const confirmarRemarcacao = async () => {
    if (!resumo || !novaData || !novaHora) return;
    setProcessando(true);
    setErro(null);
    try {
      await clienteApiAgenda.remarcarProtocolo(
        resumo.codigoProtocolo,
        token.trim(),
        novaData,
        novaHora
      );
      setModoRemarcar(false);
      await buscar(resumo.codigoProtocolo, token.trim());
      setAvisoSucesso("Reunião remarcada e atualizada automaticamente no Google Agenda.");
    } catch (e: any) {
      setErro(e?.message || "Erro ao remarcar.");
    } finally {
      setProcessando(false);
    }
  };

  const confirmarCancelamento = async () => {
    if (!resumo) return;
    setProcessando(true);
    setErro(null);
    try {
      await clienteApiAgenda.cancelarProtocolo(
        resumo.codigoProtocolo,
        token.trim(),
        "Cancelado pelo cliente no portal de autoatendimento"
      );
      await buscar(resumo.codigoProtocolo, token.trim());
      setAvisoSucesso("Agendamento cancelado com sucesso.");
    } catch (e: any) {
      setErro(e?.message || "Erro ao cancelar.");
    } finally {
      setProcessando(false);
    }
  };

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <form
        onSubmit={(e) => {
          e.preventDefault();
          buscar(codigo, token);
        }}
        className="bg-white/90 dark:bg-[#0b1021]/90 backdrop-blur-xl rounded-3xl border border-slate-200 dark:border-white/10 p-6 sm:p-8 shadow-glass space-y-4"
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">
              Código do Protocolo
            </label>
            <input
              type="text"
              value={codigo}
              onChange={(e) => setCodigo(e.target.value.toUpperCase())}
              placeholder="Ex: AG-2026-XXXX"
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-white/[0.04] border border-slate-200 dark:border-white/15 text-sm text-slate-900 dark:text-white"
              required
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">
              Token de Segurança
            </label>
            <input
              type="text"
              value={token}
              onChange={(e) => setToken(e.target.value)}
              placeholder="Token recebido na confirmação"
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-white/[0.04] border border-slate-200 dark:border-white/15 text-sm text-slate-900 dark:text-white"
              required
            />
          </div>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Link href="/agendamento" className="text-xs font-semibold text-indigo-600 dark:text-indigo-400 hover:underline">
            ← Fazer novo agendamento
          </Link>
          <button
            type="submit"
            disabled={carregando}
            className="btn-primario btn-md !rounded-xl !px-6 text-xs font-bold"
          >
            {carregando ? "Consultando..." : "Consultar Agendamento"}
          </button>
        </div>
      </form>

      {erro && (
        <div className="p-4 rounded-2xl bg-rose-50 dark:bg-rose-500/10 border border-rose-200 dark:border-rose-500/30 text-sm text-rose-700 dark:text-rose-300">
          {erro}
        </div>
      )}

      {avisoSucesso && (
        <div className="p-4 rounded-2xl bg-emerald-50 dark:bg-emerald-500/10 border border-emerald-200 dark:border-emerald-500/30 text-sm text-emerald-700 dark:text-emerald-300">
          {avisoSucesso}
        </div>
      )}

      {resumo && (
        <div className="bg-white/90 dark:bg-[#0b1021]/90 backdrop-blur-xl rounded-3xl border border-slate-200 dark:border-white/10 p-6 sm:p-8 shadow-glass space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-mono px-3 py-1 rounded-full bg-indigo-50 dark:bg-indigo-500/15 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-500/30">
              {resumo.codigoProtocolo}
            </span>
            <span className="text-xs font-bold px-3 py-1 rounded-full bg-emerald-50 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-500/30">
              {resumo.status}
            </span>
          </div>

          <div>
            <h2 className="text-xl font-heading font-bold text-slate-900 dark:text-white">
              {resumo.servicoNome}
            </h2>
            <p className="text-sm text-slate-600 dark:text-slate-300 mt-1">
              Data: <strong>{resumo.dataAgendamento.split("-").reverse().join("/")}</strong> • Horário:{" "}
              <strong>
                {resumo.horaInicio} – {resumo.horaFim}
              </strong>{" "}
              ({resumo.fusoHorario})
            </p>
          </div>

          {resumo.meetLink && resumo.status !== "CANCELADO" && (
            <a
              href={resumo.meetLink}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-sm font-bold shadow-md transition-all"
            >
              Entrar na Sala do Google Meet →
            </a>
          )}

          {resumo.podeAlterar ? (
            <div className="pt-4 border-t border-slate-200 dark:border-white/10 space-y-4">
              <div className="flex flex-wrap gap-3">
                <button
                  type="button"
                  onClick={() => setModoRemarcar((v) => !v)}
                  className="btn-secundario btn-md !rounded-xl !px-5 text-xs font-bold"
                >
                  {modoRemarcar ? "Fechar Remarcação" : "Remarcar Horário"}
                </button>
                <button
                  type="button"
                  disabled={processando}
                  onClick={confirmarCancelamento}
                  className="px-5 py-2.5 rounded-xl border border-rose-300 dark:border-rose-500/40 text-rose-700 dark:text-rose-300 hover:bg-rose-50 dark:hover:bg-rose-500/10 text-xs font-bold transition-all"
                >
                  Cancelar Reunião
                </button>
              </div>

              {modoRemarcar && (
                <div className="p-4 rounded-2xl bg-slate-50 dark:bg-white/[0.03] border border-slate-200 dark:border-white/10 space-y-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">
                      Escolha a nova data
                    </label>
                    <input
                      type="date"
                      value={novaData}
                      onChange={(e) => {
                        setNovaData(e.target.value);
                        setNovaHora("");
                      }}
                      className="px-3.5 py-2 rounded-xl bg-white dark:bg-[#070b18] border border-slate-200 dark:border-white/15 text-sm"
                    />
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {slots
                      .filter((s) => s.disponivel)
                      .map((s) => (
                        <button
                          key={s.hora}
                          type="button"
                          onClick={() => setNovaHora(s.hora)}
                          className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-all ${
                            novaHora === s.hora
                              ? "bg-indigo-600 text-white border-indigo-600"
                              : "bg-white dark:bg-white/[0.04] border-slate-200 dark:border-white/15 text-slate-700 dark:text-slate-200"
                          }`}
                        >
                          {s.hora}
                        </button>
                      ))}
                  </div>
                  <button
                    type="button"
                    disabled={!novaHora || processando}
                    onClick={confirmarRemarcacao}
                    className="btn-primario btn-md !rounded-xl !px-6 text-xs font-bold disabled:opacity-50"
                  >
                    {processando ? "Salvando..." : "Confirmar Novo Horário"}
                  </button>
                </div>
              )}
            </div>
          ) : (
            resumo.motivoBloqueioAlteracao && (
              <p className="text-xs text-amber-600 dark:text-amber-400">
                {resumo.motivoBloqueioAlteracao}
              </p>
            )
          )}
        </div>
      )}
    </div>
  );
}

export default function PaginaConsultarAgendamento() {
  return (
    <>
      <Cabecalho />
      <main className="relative overflow-hidden pt-36 sm:pt-40 pb-20">
        <Conteiner>
          <section className="text-center max-w-2xl mx-auto mb-10">
            <div className="badge-holografico mb-4">
              <span className="w-2 h-2 rounded-full bg-cyan-400" />
              <span className="text-slate-700 dark:text-slate-200">
                Autoatendimento • Intervia
              </span>
            </div>
            <h1 className="text-3xl sm:text-4xl font-heading font-extrabold text-slate-900 dark:text-white tracking-tight mb-3">
              Consultar ou Remarcar{" "}
              <span className="gradiente-aurora">Reunião</span>
            </h1>
            <p className="text-sm text-slate-600 dark:text-slate-300">
              Acesse seu link do Google Meet, remarque ou cancele seu horário com segurança.
            </p>
          </section>
          <Suspense fallback={<div className="text-center text-sm text-slate-400">Carregando...</div>}>
            <ConteudoConsultaProtocolo />
          </Suspense>
        </Conteiner>
      </main>
      <Rodape />
    </>
  );
}
