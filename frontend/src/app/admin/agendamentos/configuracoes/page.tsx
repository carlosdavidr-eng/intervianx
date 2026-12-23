"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import AdminLayout from "@/componentes/AdminLayout";
import { obterUrlApi } from "@/lib/api";

const DIAS_SEMANA = [
  { id: 1, nome: "Seg" },
  { id: 2, nome: "Ter" },
  { id: 3, nome: "Qua" },
  { id: 4, nome: "Qui" },
  { id: 5, nome: "Sex" },
  { id: 6, nome: "Sáb" },
  { id: 7, nome: "Dom" },
];

interface BloqueioAgenda {
  id: number;
  data: string;
  diaInteiro: boolean;
  horaInicio?: string | null;
  horaFim?: string | null;
  motivo: string;
}

export default function AdminAgendamentosConfiguracoesPage() {
  const [carregando, setCarregando] = useState(true);
  const [salvando, setSalvando] = useState(false);
  const [mensagem, setMensagem] = useState<string | null>(null);
  const [erro, setErro] = useState<string | null>(null);

  const [diasAtivos, setDiasAtivos] = useState<number[]>([1, 2, 3, 4, 5, 6]);
  const [horaAbertura, setHoraAbertura] = useState("08:00");
  const [horaFechamento, setHoraFechamento] = useState("18:00");
  const [intervaloAlmocoInicio, setIntervaloAlmocoInicio] = useState("12:00");
  const [intervaloAlmocoFim, setIntervaloAlmocoFim] = useState("13:30");
  const [intervaloSlotMinutos, setIntervaloSlotMinutos] = useState(30);
  const [bufferMinutos, setBufferMinutos] = useState(15);
  const [antecedenciaMinimaMinutos, setAntecedenciaMinimaMinutos] =
    useState(60);
  const [diasMaximosFuturo, setDiasMaximosFuturo] = useState(30);
  const [bloquearFeriadosNacionais, setBloquearFeriadosNacionais] =
    useState(true);
  const [statusInicialPadrao, setStatusInicialPadrao] = useState<
    "PENDENTE" | "CONFIRMADO"
  >("CONFIRMADO");
  const [fusoHorario, setFusoHorario] = useState("America/Sao_Paulo");
  const [googleCalendarId, setGoogleCalendarId] = useState("primary");

  const [bloqueios, setBloqueios] = useState<BloqueioAgenda[]>([]);
  const [blqData, setBlqData] = useState("");
  const [blqDiaInteiro, setBlqDiaInteiro] = useState(true);
  const [blqHoraInicio, setBlqHoraInicio] = useState("14:00");
  const [blqHoraFim, setBlqHoraFim] = useState("18:00");
  const [blqMotivo, setBlqMotivo] = useState("");

  const [statusGoogle, setStatusGoogle] = useState<{
    appOAuthConfigurado: boolean;
    conectado: boolean;
    emailConectado: string | null;
    redirectUri: string;
    mensagem: string;
  } | null>(null);

  const carregar = useCallback(async () => {
    setCarregando(true);
    const token = localStorage.getItem("token");
    try {
      const res = await fetch(
        `${obterUrlApi()}/admin/agendamentos/configuracoes`,
        {
          headers: { Authorization: `Bearer ${token}` },
        }
      );
      const json = await res.json();
      if (res.ok && json.sucesso && json.dados) {
        const cfg = json.dados.configuracao;
        if (cfg) {
          setDiasAtivos(cfg.diasAtivos || [1, 2, 3, 4, 5, 6]);
          setHoraAbertura(cfg.horaAbertura || "08:00");
          setHoraFechamento(cfg.horaFechamento || "18:00");
          setIntervaloAlmocoInicio(cfg.intervaloAlmocoInicio || "");
          setIntervaloAlmocoFim(cfg.intervaloAlmocoFim || "");
          setIntervaloSlotMinutos(cfg.intervaloSlotMinutos ?? 30);
          setBufferMinutos(cfg.bufferMinutos ?? 15);
          setAntecedenciaMinimaMinutos(cfg.antecedenciaMinimaMinutos ?? 60);
          setDiasMaximosFuturo(cfg.diasMaximosFuturo ?? 30);
          setBloquearFeriadosNacionais(Boolean(cfg.bloquearFeriadosNacionais));
          setStatusInicialPadrao(
            cfg.statusInicialPadrao === "PENDENTE" ? "PENDENTE" : "CONFIRMADO"
          );
          setFusoHorario(cfg.fusoHorario || "America/Sao_Paulo");
          setGoogleCalendarId(cfg.googleCalendarId || "primary");
        }
        setBloqueios(json.dados.bloqueios || []);
        setStatusGoogle(json.dados.statusGoogle || null);
      }
    } catch {
      setErro("Erro ao carregar configurações.");
    } finally {
      setCarregando(false);
    }
  }, []);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get("google_conectado") === "1") {
      setMensagem(
        `Google Calendar conectado com sucesso (${params.get("email") || "OAuth 2.0"})!`
      );
    } else if (params.get("google_erro")) {
      setErro(params.get("google_erro"));
    }
    carregar();
  }, [carregar]);

  const salvarConfiguracao = async (e: React.FormEvent) => {
    e.preventDefault();
    setSalvando(true);
    setMensagem(null);
    setErro(null);
    const token = localStorage.getItem("token");
    try {
      const res = await fetch(
        `${obterUrlApi()}/admin/agendamentos/configuracoes`,
        {
          method: "PUT",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            diasAtivos,
            horaAbertura,
            horaFechamento,
            intervaloAlmocoInicio: intervaloAlmocoInicio || null,
            intervaloAlmocoFim: intervaloAlmocoFim || null,
            intervaloSlotMinutos: Number(intervaloSlotMinutos),
            bufferMinutos: Number(bufferMinutos),
            antecedenciaMinimaMinutos: Number(antecedenciaMinimaMinutos),
            diasMaximosFuturo: Number(diasMaximosFuturo),
            bloquearFeriadosNacionais,
            statusInicialPadrao,
            fusoHorario,
            googleCalendarId,
          }),
        }
      );
      const json = await res.json();
      if (res.ok && json.sucesso) {
        setMensagem("Configurações de disponibilidade salvas com sucesso!");
      } else {
        setErro(json.erro?.mensagem || "Falha ao salvar configurações.");
      }
    } catch {
      setErro("Erro de rede ao salvar configurações.");
    } finally {
      setSalvando(false);
    }
  };

  const iniciarOAuthGoogle = async () => {
    setErro(null);
    const token = localStorage.getItem("token");
    try {
      const res = await fetch(
        `${obterUrlApi()}/admin/agendamentos/google/conectar`,
        {
          method: "POST",
          headers: { Authorization: `Bearer ${token}` },
        }
      );
      const json = await res.json();
      if (res.ok && json.sucesso && json.dados?.urlAutorizacao) {
        window.location.href = json.dados.urlAutorizacao;
      } else {
        setErro(
          json.erro?.mensagem ||
            "Configure GOOGLE_CALENDAR_CLIENT_ID e SECRET no .env do backend."
        );
      }
    } catch {
      setErro("Falha ao iniciar autenticação OAuth 2.0.");
    }
  };

  const testarConexaoGoogle = async () => {
    setMensagem(null);
    setErro(null);
    const token = localStorage.getItem("token");
    try {
      const res = await fetch(
        `${obterUrlApi()}/admin/agendamentos/google/testar`,
        {
          method: "POST",
          headers: { Authorization: `Bearer ${token}` },
        }
      );
      const json = await res.json();
      if (json.sucesso) {
        setMensagem(json.dados?.mensagem || "Conexão validada!");
      } else {
        setErro(json.dados?.mensagem || "Falha no teste de conexão.");
      }
    } catch {
      setErro("Erro de rede ao testar Google Calendar.");
    }
  };

  const adicionarBloqueio = async (e: React.FormEvent) => {
    e.preventDefault();
    const token = localStorage.getItem("token");
    try {
      const res = await fetch(
        `${obterUrlApi()}/admin/agendamentos/bloqueios`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            data: blqData,
            diaInteiro: blqDiaInteiro,
            horaInicio: blqDiaInteiro ? null : blqHoraInicio,
            horaFim: blqDiaInteiro ? null : blqHoraFim,
            motivo: blqMotivo,
          }),
        }
      );
      const json = await res.json();
      if (res.ok && json.sucesso) {
        setBlqData("");
        setBlqMotivo("");
        setMensagem("Bloqueio adicionado à agenda.");
        await carregar();
      } else {
        setErro(json.erro?.mensagem || "Falha ao criar bloqueio.");
      }
    } catch {
      setErro("Erro ao criar bloqueio.");
    }
  };

  const removerBloqueio = async (id: number) => {
    const token = localStorage.getItem("token");
    await fetch(`${obterUrlApi()}/admin/agendamentos/bloqueios/${id}`, {
      method: "DELETE",
      headers: { Authorization: `Bearer ${token}` },
    });
    await carregar();
  };

  return (
    <AdminLayout
      titulo="Configurações da Agenda & Google Meet"
      subtitulo="Defina dias ativos, expediente, buffer entre reuniões, bloqueios pontuais e integração OAuth 2.0 com Google Calendar."
    >
      <div className="space-y-6">
        <div className="flex justify-end">
          <Link
            href="/admin/agendamentos"
            className="btn-secundario btn-sm !rounded-xl"
          >
            ← Voltar para Agenda
          </Link>
        </div>

        {mensagem && (
          <div className="p-3.5 rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-xs font-semibold text-emerald-700 dark:text-emerald-300">
            {mensagem}
          </div>
        )}
        {erro && (
          <div className="p-3.5 rounded-xl bg-rose-500/15 border border-rose-500/30 text-xs font-semibold text-rose-700 dark:text-rose-300">
            {erro}
          </div>
        )}

        {/* Bloco 1: Google Calendar & Google Meet OAuth 2.0 */}
        <div className="p-6 rounded-2xl bg-white dark:bg-white/[0.03] border border-slate-200 dark:border-white/10 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h2 className="text-base font-heading font-extrabold text-slate-900 dark:text-white">
                Integração OAuth 2.0 — Google Calendar &amp; Google Meet
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                {statusGoogle?.mensagem || "Carregando status..."}
              </p>
              {statusGoogle?.redirectUri && (
                <p className="text-[11px] text-slate-500 mt-1">
                  URI de callback no Google Cloud Console:{" "}
                  <code className="px-1.5 py-0.5 rounded bg-slate-100 dark:bg-white/10">
                    {statusGoogle.redirectUri}
                  </code>
                </p>
              )}
            </div>

            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={iniciarOAuthGoogle}
                className="btn-primario btn-sm !rounded-xl"
              >
                {statusGoogle?.conectado
                  ? "Reconectar Google Agenda"
                  : "Conectar Google Agenda"}
              </button>
              <button
                type="button"
                onClick={testarConexaoGoogle}
                className="btn-secundario btn-sm !rounded-xl"
              >
                Testar Conexão
              </button>
            </div>
          </div>
        </div>

        {/* Bloco 2: Horários de Funcionamento */}
        {!carregando && (
          <form
            onSubmit={salvarConfiguracao}
            className="p-6 rounded-2xl bg-white dark:bg-white/[0.03] border border-slate-200 dark:border-white/10 space-y-5"
          >
            <h2 className="text-base font-heading font-extrabold text-slate-900 dark:text-white">
              Expediente, Buffer &amp; Fuso Horário
            </h2>

            <div>
              <label className="block text-xs font-bold text-slate-600 dark:text-slate-300 mb-2">
                Dias Ativos da Semana
              </label>
              <div className="flex flex-wrap gap-2">
                {DIAS_SEMANA.map((d) => {
                  const ativo = diasAtivos.includes(d.id);
                  return (
                    <button
                      key={d.id}
                      type="button"
                      onClick={() =>
                        setDiasAtivos((prev) =>
                          prev.includes(d.id)
                            ? prev.filter((x) => x !== d.id)
                            : [...prev, d.id].sort()
                        )
                      }
                      className={`px-3.5 py-2 rounded-xl text-xs font-bold border transition-all ${
                        ativo
                          ? "bg-primary-600 text-white border-primary-500"
                          : "bg-slate-50 dark:bg-white/[0.03] text-slate-600 dark:text-slate-300 border-slate-200 dark:border-white/10"
                      }`}
                    >
                      {d.nome}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
              <div>
                <label className="block text-xs font-bold mb-1">Abertura</label>
                <input
                  type="time"
                  value={horaAbertura}
                  onChange={(e) => setHoraAbertura(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-white/10 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-bold mb-1">
                  Fechamento
                </label>
                <input
                  type="time"
                  value={horaFechamento}
                  onChange={(e) => setHoraFechamento(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-white/10 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-bold mb-1">
                  Almoço Início
                </label>
                <input
                  type="time"
                  value={intervaloAlmocoInicio}
                  onChange={(e) => setIntervaloAlmocoInicio(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-white/10 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-bold mb-1">
                  Almoço Fim
                </label>
                <input
                  type="time"
                  value={intervaloAlmocoFim}
                  onChange={(e) => setIntervaloAlmocoFim(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-white/10 text-sm"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
              <div>
                <label className="block text-xs font-bold mb-1">
                  Slot (min)
                </label>
                <input
                  type="number"
                  min={15}
                  max={120}
                  value={intervaloSlotMinutos}
                  onChange={(e) =>
                    setIntervaloSlotMinutos(Number(e.target.value))
                  }
                  className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-white/10 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-bold mb-1">
                  Buffer entre reuniões (min)
                </label>
                <input
                  type="number"
                  min={0}
                  max={60}
                  value={bufferMinutos}
                  onChange={(e) => setBufferMinutos(Number(e.target.value))}
                  className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-white/10 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-bold mb-1">
                  Antecedência mínima (min)
                </label>
                <input
                  type="number"
                  min={0}
                  max={1440}
                  value={antecedenciaMinimaMinutos}
                  onChange={(e) =>
                    setAntecedenciaMinimaMinutos(Number(e.target.value))
                  }
                  className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-white/10 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-bold mb-1">
                  Janela futura (dias)
                </label>
                <input
                  type="number"
                  min={1}
                  max={180}
                  value={diasMaximosFuturo}
                  onChange={(e) => setDiasMaximosFuturo(Number(e.target.value))}
                  className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-white/10 text-sm"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-bold mb-1">
                  Fuso Horário
                </label>
                <select
                  value={fusoHorario}
                  onChange={(e) => setFusoHorario(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-white/10 text-sm"
                >
                  <option value="America/Cuiaba">
                    America/Cuiaba (Barra do Garças - MT)
                  </option>
                  <option value="America/Sao_Paulo">
                    America/Sao_Paulo (Brasília)
                  </option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-bold mb-1">
                  Status Inicial Padrão
                </label>
                <select
                  value={statusInicialPadrao}
                  onChange={(e) =>
                    setStatusInicialPadrao(
                      e.target.value as "PENDENTE" | "CONFIRMADO"
                    )
                  }
                  className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-white/10 text-sm"
                >
                  <option value="CONFIRMADO">CONFIRMADO (Automático)</option>
                  <option value="PENDENTE">PENDENTE (Aprovação manual)</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-bold mb-1">
                  Google Calendar ID
                </label>
                <input
                  type="text"
                  value={googleCalendarId}
                  onChange={(e) => setGoogleCalendarId(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-white/10 text-sm"
                />
              </div>
            </div>

            <label className="flex items-center gap-2 text-xs font-semibold cursor-pointer">
              <input
                type="checkbox"
                checked={bloquearFeriadosNacionais}
                onChange={(e) =>
                  setBloquearFeriadosNacionais(e.target.checked)
                }
              />
              <span>
                Bloquear automaticamente Feriados Nacionais Brasileiros (fixos e móveis)
              </span>
            </label>

            <button
              type="submit"
              disabled={salvando}
              className="btn-primario btn-sm !rounded-xl"
            >
              {salvando ? "Salvando..." : "Salvar Configurações"}
            </button>
          </form>
        )}

        {/* Bloco 3: Bloqueios de Datas Específicas */}
        <div className="p-6 rounded-2xl bg-white dark:bg-white/[0.03] border border-slate-200 dark:border-white/10 space-y-4">
          <h2 className="text-base font-heading font-extrabold text-slate-900 dark:text-white">
            Bloqueios de Datas &amp; Folgas
          </h2>

          <form
            onSubmit={adicionarBloqueio}
            className="flex flex-wrap items-end gap-3"
          >
            <div>
              <label className="block text-xs font-bold mb-1">Data</label>
              <input
                type="date"
                required
                value={blqData}
                onChange={(e) => setBlqData(e.target.value)}
                className="px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-white/10 text-sm"
              />
            </div>

            <label className="flex items-center gap-2 text-xs font-semibold pb-2 cursor-pointer">
              <input
                type="checkbox"
                checked={blqDiaInteiro}
                onChange={(e) => setBlqDiaInteiro(e.target.checked)}
              />
              <span>Dia inteiro</span>
            </label>

            {!blqDiaInteiro && (
              <>
                <div>
                  <label className="block text-xs font-bold mb-1">De</label>
                  <input
                    type="time"
                    value={blqHoraInicio}
                    onChange={(e) => setBlqHoraInicio(e.target.value)}
                    className="px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-white/10 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold mb-1">Até</label>
                  <input
                    type="time"
                    value={blqHoraFim}
                    onChange={(e) => setBlqHoraFim(e.target.value)}
                    className="px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-white/10 text-sm"
                  />
                </div>
              </>
            )}

            <div className="flex-1 min-w-[200px]">
              <label className="block text-xs font-bold mb-1">Motivo</label>
              <input
                type="text"
                required
                placeholder="Ex.: Feriado Municipal de Barra do Garças"
                value={blqMotivo}
                onChange={(e) => setBlqMotivo(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-white/10 text-sm"
              />
            </div>

            <button
              type="submit"
              className="btn-primario btn-sm !rounded-xl"
            >
              + Bloquear
            </button>
          </form>

          {bloqueios.length > 0 && (
            <div className="divide-y divide-slate-200 dark:divide-white/5 pt-2">
              {bloqueios.map((b) => (
                <div
                  key={b.id}
                  className="py-2.5 flex items-center justify-between gap-3 text-xs"
                >
                  <div>
                    <strong className="text-slate-900 dark:text-white">
                      {b.data.split("-").reverse().join("/")}
                    </strong>{" "}
                    <span className="text-slate-500">
                      ({b.diaInteiro ? "Dia inteiro" : `${b.horaInicio}–${b.horaFim}`})
                    </span>{" "}
                    — {b.motivo}
                  </div>
                  <button
                    type="button"
                    onClick={() => removerBloqueio(b.id)}
                    className="text-rose-600 dark:text-rose-400 font-bold hover:underline"
                  >
                    Remover
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </AdminLayout>
  );
}
