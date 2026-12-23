"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import AdminLayout from "@/componentes/AdminLayout";
import { obterUrlApi } from "@/lib/api";

interface AgendamentoAdmin {
  id: number;
  codigoProtocolo: string;
  servicoId: number;
  servicoNomeSnapshot: string;
  duracaoMinutos: number;
  clienteNome: string;
  clienteEmail: string;
  clienteTelefone: string;
  clienteEmpresa?: string | null;
  observacoes?: string | null;
  dataAgendamento: string;
  horaInicio: string;
  horaFim: string;
  status: string;
  googleEventId?: string | null;
  meetLink?: string | null;
  googleSyncStatus: string;
  googleSyncErro?: string | null;
  origem: string;
}

interface EventoGoogleExterno {
  id: string;
  titulo: string;
  descricao: string | null;
  inicioIso: string;
  fimIso: string;
  diaInteiro: boolean;
  meetLink: string | null;
  htmlLink: string | null;
  status: string;
  participantes: string[];
}

interface BloqueioAgenda {
  id: number;
  data: string;
  diaInteiro: boolean;
  horaInicio?: string | null;
  horaFim?: string | null;
  motivo: string;
}

interface ServicoSimples {
  id: number;
  nome: string;
  duracaoMinutos: number;
}

interface StatusGoogle {
  appOAuthConfigurado: boolean;
  conectado: boolean;
  emailConectado: string | null;
  mensagem: string;
}

interface EventoUnificado {
  uid: string;
  origemTipo: "LOCAL" | "GOOGLE" | "BLOQUEIO";
  titulo: string;
  subtitulo?: string;
  data: string; // YYYY-MM-DD
  horaInicio: string; // HH:mm
  horaFim: string; // HH:mm
  diaInteiro?: boolean;
  status?: string;
  meetLink?: string | null;
  htmlLink?: string | null;
  agendamento?: AgendamentoAdmin;
  googleEvento?: EventoGoogleExterno;
  bloqueio?: BloqueioAgenda;
}

const HORAS_GRADE = Array.from({ length: 17 }, (_, i) => i + 6); // 06:00 a 22:00
const ALTURA_HORA_PX = 56;
const NOMES_MESES = [
  "Janeiro",
  "Fevereiro",
  "Março",
  "Abril",
  "Maio",
  "Junho",
  "Julho",
  "Agosto",
  "Setembro",
  "Outubro",
  "Novembro",
  "Dezembro",
];
const DIAS_CURTOS = ["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"];

function toIsoDate(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

function parseIsoDate(iso: string): Date {
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(y, (m || 1) - 1, d || 1);
}

function addDays(d: Date, days: number): Date {
  const c = new Date(d.getFullYear(), d.getMonth(), d.getDate());
  c.setDate(c.getDate() + days);
  return c;
}

function startOfWeekSunday(d: Date): Date {
  const c = new Date(d.getFullYear(), d.getMonth(), d.getDate());
  c.setDate(c.getDate() - c.getDay());
  return c;
}

function hhmmParaMinutos(hhmm: string): number {
  const [h, m] = hhmm.split(":").map(Number);
  return (h || 0) * 60 + (m || 0);
}

function extrairHoraDeIso(iso: string): string {
  if (!iso.includes("T")) return "09:00";
  const dt = new Date(iso);
  if (Number.isNaN(dt.getTime())) return iso.slice(11, 16);
  return `${String(dt.getHours()).padStart(2, "0")}:${String(
    dt.getMinutes()
  ).padStart(2, "0")}`;
}

function extrairDataDeIso(iso: string): string {
  if (!iso.includes("T")) return iso.slice(0, 10);
  const dt = new Date(iso);
  if (Number.isNaN(dt.getTime())) return iso.slice(0, 10);
  return toIsoDate(dt);
}

export default function AdminAgendamentosGoogleStylePage() {
  const [visao, setVisao] = useState<"dia" | "semana" | "mes" | "lista">(
    "semana"
  );
  const [dataFoco, setDataFoco] = useState<Date>(() => new Date());
  const [mesMiniCal, setMesMiniCal] = useState<Date>(() => new Date());

  const [agendamentos, setAgendamentos] = useState<AgendamentoAdmin[]>([]);
  const [eventosGoogle, setEventosGoogle] = useState<EventoGoogleExterno[]>([]);
  const [bloqueios, setBloqueios] = useState<BloqueioAgenda[]>([]);
  const [servicos, setServicos] = useState<ServicoSimples[]>([]);
  const [statusGoogle, setStatusGoogle] = useState<StatusGoogle | null>(null);

  const [mostrarLocais, setMostrarLocais] = useState(true);
  const [mostrarGoogle, setMostrarGoogle] = useState(true);
  const [mostrarBloqueios, setMostrarBloqueios] = useState(true);

  const [busca, setBusca] = useState("");
  const [filtroStatus, setFiltroStatus] = useState("TODOS");
  const [carregando, setCarregando] = useState(true);
  const [mensagem, setMensagem] = useState<string | null>(null);
  const [erro, setErro] = useState<string | null>(null);

  // Menu + Criar
  const [menuCriarAberto, setMenuCriarAberto] = useState(false);

  // Modal Detalhe do Evento (estilo Google Agenda)
  const [eventoSelecionado, setEventoSelecionado] =
    useState<EventoUnificado | null>(null);
  const [copiadoMeet, setCopiadoMeet] = useState(false);

  // Modal Criar Novo Evento / Agendamento
  const [modalNovo, setModalNovo] = useState(false);
  const [novoServicoId, setNovoServicoId] = useState<number>(0);
  const [novoData, setNovoData] = useState(() => toIsoDate(new Date()));
  const [novoHora, setNovoHora] = useState("09:00");
  const [novoNome, setNovoNome] = useState("");
  const [novoEmail, setNovoEmail] = useState("");
  const [novoTelefone, setNovoTelefone] = useState("");
  const [novoEmpresa, setNovoEmpresa] = useState("");
  const [novoObs, setNovoObs] = useState("");
  const [salvandoNovo, setSalvandoNovo] = useState(false);

  // Modal Criar Bloqueio Rápido
  const [modalBloqueio, setModalBloqueio] = useState(false);
  const [blqData, setBlqData] = useState(() => toIsoDate(new Date()));
  const [blqDiaInteiro, setBlqDiaInteiro] = useState(false);
  const [blqHoraInicio, setBlqHoraInicio] = useState("12:00");
  const [blqHoraFim, setBlqHoraFim] = useState("14:00");
  const [blqMotivo, setBlqMotivo] = useState("");

  // Modal Remarcar
  const [remarcandoItem, setRemarcandoItem] =
    useState<AgendamentoAdmin | null>(null);
  const [remarcarData, setRemarcarData] = useState("");
  const [remarcarHora, setRemarcarHora] = useState("");
  const [salvandoRemarcacao, setSalvandoRemarcacao] = useState(false);

  const carregarTudo = useCallback(async () => {
    setCarregando(true);
    setErro(null);
    const token = localStorage.getItem("token");

    try {
      const inicioJanela = new Date(
        dataFoco.getFullYear(),
        dataFoco.getMonth() - 1,
        1
      ).toISOString();
      const fimJanela = new Date(
        dataFoco.getFullYear(),
        dataFoco.getMonth() + 2,
        0,
        23,
        59,
        59
      ).toISOString();

      const params = new URLSearchParams();
      if (filtroStatus !== "TODOS") params.set("status", filtroStatus);
      if (busca.trim()) params.set("busca", busca.trim());

      const [rAg, rSrv, rGoogle] = await Promise.allSettled([
        fetch(`${obterUrlApi()}/admin/agendamentos?${params.toString()}`, {
          headers: token ? { Authorization: `Bearer ${token}` } : undefined,
          credentials: "include",
        }),
        fetch(`${obterUrlApi()}/admin/agendamentos/servicos`, {
          headers: token ? { Authorization: `Bearer ${token}` } : undefined,
          credentials: "include",
        }),
        fetch(
          `${obterUrlApi()}/admin/agendamentos/google/eventos?timeMin=${encodeURIComponent(
            inicioJanela
          )}&timeMax=${encodeURIComponent(fimJanela)}`,
          {
            headers: token ? { Authorization: `Bearer ${token}` } : undefined,
            credentials: "include",
          }
        ),
      ]);

      const lerJsonSeguro = async (res: Response) => {
        const txt = await res.text();
        try {
          return JSON.parse(txt);
        } catch {
          return { sucesso: false, erro: { mensagem: `HTTP ${res.status} (${txt.slice(0, 80) || "resposta vazia"})` } };
        }
      };

      if (rAg.status === "fulfilled") {
        const jsonAg = await lerJsonSeguro(rAg.value);
        if (rAg.value.ok && jsonAg.sucesso && jsonAg.dados) {
          setAgendamentos(jsonAg.dados.agendamentos || []);
          setStatusGoogle(jsonAg.dados.statusGoogle || null);
          setBloqueios(jsonAg.dados.bloqueios || []);
        } else {
          setErro(
            jsonAg?.erro?.mensagem ||
              `Erro ao carregar agenda (HTTP ${rAg.value.status}).`
          );
        }
      } else {
        setErro("Falha de rede ao consultar agendamentos.");
      }

      let listaServicosCarregada: ServicoSimples[] = [];
      if (rSrv.status === "fulfilled") {
        const jsonSrv = await lerJsonSeguro(rSrv.value);
        if (rSrv.value.ok && jsonSrv.sucesso && Array.isArray(jsonSrv.dados)) {
          listaServicosCarregada = jsonSrv.dados.filter(
            (s: any) => s.ativo !== false
          );
        }
      }
      if (listaServicosCarregada.length === 0) {
        try {
          const rSrvPub = await fetch(
            `${obterUrlApi()}/agendamentos/servicos?_t=${Date.now()}`
          );
          const jsonPub = await lerJsonSeguro(rSrvPub);
          if (rSrvPub.ok && jsonPub.sucesso && Array.isArray(jsonPub.dados)) {
            listaServicosCarregada = jsonPub.dados;
          }
        } catch {
          // fallback silencioso
        }
      }
      if (listaServicosCarregada.length > 0) {
        setServicos(listaServicosCarregada);
        setNovoServicoId((atual) =>
          atual && listaServicosCarregada.some((s) => s.id === atual)
            ? atual
            : listaServicosCarregada[0].id
        );
      }

      if (rGoogle.status === "fulfilled") {
        const jsonGoogle = await lerJsonSeguro(rGoogle.value);
        if (rGoogle.value.ok && jsonGoogle.sucesso && jsonGoogle.dados) {
          setEventosGoogle(jsonGoogle.dados.eventos || []);
        }
      }
    } catch (e: any) {
      setErro(e?.message || "Falha de comunicação com a API da agenda.");
    } finally {
      setCarregando(false);
    }
  }, [dataFoco, filtroStatus, busca, novoServicoId]);

  useEffect(() => {
    carregarTudo();
  }, [carregarTudo]);

  // Unifica agendamentos locais + eventos externos Google Calendar + bloqueios
  const eventosUnificados = useMemo<EventoUnificado[]>(() => {
    const lista: EventoUnificado[] = [];
    const googleIdsLocais = new Set<string>();

    if (mostrarLocais) {
      for (const ag of agendamentos) {
        if (ag.googleEventId) googleIdsLocais.add(ag.googleEventId);
        if (ag.status === "CANCELADO" && visao !== "lista") continue;

        lista.push({
          uid: `local-${ag.id}`,
          origemTipo: "LOCAL",
          titulo: `${ag.clienteNome} — ${ag.servicoNomeSnapshot}`,
          subtitulo: ag.codigoProtocolo,
          data: ag.dataAgendamento,
          horaInicio: ag.horaInicio,
          horaFim: ag.horaFim,
          status: ag.status,
          meetLink: ag.meetLink,
          agendamento: ag,
        });
      }
    }

    if (mostrarGoogle) {
      for (const ev of eventosGoogle) {
        if (googleIdsLocais.has(ev.id)) continue;
        const dataEv = extrairDataDeIso(ev.inicioIso);
        const horaIni = ev.diaInteiro ? "08:00" : extrairHoraDeIso(ev.inicioIso);
        const horaFim = ev.diaInteiro ? "09:00" : extrairHoraDeIso(ev.fimIso);
        if (
          busca.trim() &&
          !ev.titulo.toLowerCase().includes(busca.trim().toLowerCase())
        ) {
          continue;
        }

        lista.push({
          uid: `google-${ev.id}`,
          origemTipo: "GOOGLE",
          titulo: ev.titulo,
          subtitulo: "Google Agenda",
          data: dataEv,
          horaInicio: horaIni,
          horaFim,
          diaInteiro: ev.diaInteiro,
          meetLink: ev.meetLink,
          htmlLink: ev.htmlLink,
          googleEvento: ev,
        });
      }
    }

    if (mostrarBloqueios) {
      for (const blq of bloqueios) {
        lista.push({
          uid: `blq-${blq.id}`,
          origemTipo: "BLOQUEIO",
          titulo: `Bloqueado: ${blq.motivo}`,
          subtitulo: blq.diaInteiro ? "Dia inteiro" : `${blq.horaInicio}–${blq.horaFim}`,
          data: blq.data,
          horaInicio: blq.diaInteiro ? "08:00" : blq.horaInicio || "08:00",
          horaFim: blq.diaInteiro ? "18:00" : blq.horaFim || "09:00",
          diaInteiro: blq.diaInteiro,
          bloqueio: blq,
        });
      }
    }

    return lista;
  }, [
    agendamentos,
    eventosGoogle,
    bloqueios,
    mostrarLocais,
    mostrarGoogle,
    mostrarBloqueios,
    visao,
    busca,
  ]);

  const diasVisiveis = useMemo<Date[]>(() => {
    if (visao === "dia") return [dataFoco];
    if (visao === "semana") {
      const inicio = startOfWeekSunday(dataFoco);
      return Array.from({ length: 7 }, (_, i) => addDays(inicio, i));
    }
    return [];
  }, [visao, dataFoco]);

  const celulasMes = useMemo<Date[]>(() => {
    const primeiroDia = new Date(
      dataFoco.getFullYear(),
      dataFoco.getMonth(),
      1
    );
    const inicioGrade = startOfWeekSunday(primeiroDia);
    return Array.from({ length: 42 }, (_, i) => addDays(inicioGrade, i));
  }, [dataFoco]);

  const diasMiniCalendario = useMemo<Date[]>(() => {
    const primeiro = new Date(
      mesMiniCal.getFullYear(),
      mesMiniCal.getMonth(),
      1
    );
    const inicio = startOfWeekSunday(primeiro);
    return Array.from({ length: 42 }, (_, i) => addDays(inicio, i));
  }, [mesMiniCal]);

  const navegarPeriodo = (direcao: -1 | 1) => {
    if (visao === "dia") {
      setDataFoco((d) => addDays(d, direcao));
    } else if (visao === "semana") {
      setDataFoco((d) => addDays(d, direcao * 7));
    } else {
      setDataFoco(
        (d) => new Date(d.getFullYear(), d.getMonth() + direcao, 1)
      );
    }
  };

  const tituloPeriodo = useMemo(() => {
    if (visao === "dia") {
      return `${dataFoco.getDate()} de ${
        NOMES_MESES[dataFoco.getMonth()]
      } de ${dataFoco.getFullYear()}`;
    }
    if (visao === "semana" && diasVisiveis.length === 7) {
      const ini = diasVisiveis[0];
      const fim = diasVisiveis[6];
      if (ini.getMonth() === fim.getMonth()) {
        return `${ini.getDate()} – ${fim.getDate()} de ${
          NOMES_MESES[ini.getMonth()]
        } de ${ini.getFullYear()}`;
      }
      return `${ini.getDate()} ${NOMES_MESES[ini.getMonth()].slice(0, 3)} – ${fim.getDate()} ${NOMES_MESES[fim.getMonth()].slice(0, 3)} ${fim.getFullYear()}`;
    }
    return `${NOMES_MESES[dataFoco.getMonth()]} de ${dataFoco.getFullYear()}`;
  }, [visao, dataFoco, diasVisiveis]);

  const abrirCriarNaCelula = (dataIso: string, hora = "09:00") => {
    setNovoData(dataIso);
    setNovoHora(hora);
    if (!novoServicoId && servicos.length > 0) {
      setNovoServicoId(servicos[0].id);
    }
    setModalNovo(true);
  };

  const criarManual = async (e: React.FormEvent) => {
    e.preventDefault();
    setSalvandoNovo(true);
    setErro(null);
    const token = localStorage.getItem("token");
    try {
      const res = await fetch(`${obterUrlApi()}/admin/agendamentos`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          servicoId: novoServicoId,
          dataAgendamento: novoData,
          horaInicio: novoHora,
          clienteNome: novoNome,
          clienteEmail: novoEmail,
          clienteTelefone: novoTelefone,
          clienteEmpresa: novoEmpresa,
          observacoes: novoObs,
          status: "CONFIRMADO",
          gerarGoogleMeet: true,
        }),
      });
      const json = await res.json();
      if (res.ok && json.sucesso) {
        setModalNovo(false);
        setNovoNome("");
        setNovoEmail("");
        setNovoTelefone("");
        setNovoEmpresa("");
        setNovoObs("");
        setMensagem("Evento criado na agenda com Google Meet!");
        await carregarTudo();
      } else {
        setErro(json.erro?.mensagem || "Não foi possível criar agendamento.");
      }
    } catch {
      setErro("Erro ao criar agendamento.");
    } finally {
      setSalvandoNovo(false);
    }
  };

  const criarBloqueioRapido = async (e: React.FormEvent) => {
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
        setModalBloqueio(false);
        setBlqMotivo("");
        setMensagem("Bloqueio adicionado à agenda.");
        await carregarTudo();
      } else {
        setErro(json.erro?.mensagem || "Falha ao criar bloqueio.");
      }
    } catch {
      setErro("Erro ao criar bloqueio.");
    }
  };

  const alterarStatus = async (id: number, status: string) => {
    const token = localStorage.getItem("token");
    const res = await fetch(`${obterUrlApi()}/admin/agendamentos/${id}/status`, {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ status }),
    });
    const json = await res.json();
    if (res.ok && json.sucesso) {
      setEventoSelecionado(null);
      setMensagem(`Agendamento marcado como ${status}.`);
      await carregarTudo();
    } else {
      setErro(json.erro?.mensagem || "Falha ao atualizar status.");
    }
  };

  const confirmarRemarcacao = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!remarcandoItem) return;
    setSalvandoRemarcacao(true);
    const token = localStorage.getItem("token");
    try {
      const res = await fetch(
        `${obterUrlApi()}/admin/agendamentos/${remarcandoItem.id}/remarcar`,
        {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            dataAgendamento: remarcarData,
            horaInicio: remarcarHora,
          }),
        }
      );
      const json = await res.json();
      if (res.ok && json.sucesso) {
        setRemarcandoItem(null);
        setEventoSelecionado(null);
        setMensagem("Horário remarcado e sincronizado com o Google Agenda!");
        await carregarTudo();
      } else {
        setErro(json.erro?.mensagem || "Falha ao remarcar.");
      }
    } finally {
      setSalvandoRemarcacao(false);
    }
  };

  const removerBloqueio = async (id: number) => {
    const token = localStorage.getItem("token");
    await fetch(`${obterUrlApi()}/admin/agendamentos/bloqueios/${id}`, {
      method: "DELETE",
      headers: { Authorization: `Bearer ${token}` },
    });
    setEventoSelecionado(null);
    setMensagem("Bloqueio removido.");
    await carregarTudo();
  };

  const [sincronizandoGoogle, setSincronizandoGoogle] = useState(false);
  const [enviandoEmailMeet, setEnviandoEmailMeet] = useState(false);

  const reconectarGoogleAgenda = async () => {
    setSincronizandoGoogle(true);
    setErro("");
    try {
      const token = localStorage.getItem("token");
      const res = await fetch(`${obterUrlApi()}/admin/agendamentos/google/conectar`, {
        method: "POST",
        headers: { Authorization: `Bearer ${token}` },
      });
      const json = await res.json();
      if (res.ok && json.sucesso && json.dados?.urlAutorizacao) {
        window.location.href = json.dados.urlAutorizacao;
      } else {
        setErro(json.erro?.mensagem || "Não foi possível iniciar a reconexão com o Google Agenda.");
      }
    } catch {
      setErro("Falha ao comunicar com a API para reconectar o Google Agenda.");
    } finally {
      setSincronizandoGoogle(false);
    }
  };

  const sincronizarPendentesGoogle = async () => {
    setSincronizandoGoogle(true);
    setErro("");
    setMensagem("");
    try {
      const token = localStorage.getItem("token");
      const res = await fetch(`${obterUrlApi()}/admin/agendamentos/sincronizar-pendentes`, {
        method: "POST",
        headers: { Authorization: `Bearer ${token}` },
      });
      const json = await res.json();
      if (res.ok && json.sucesso) {
        setMensagem(
          `Sincronização concluída: ${json.dados.sincronizados} de ${json.dados.totalVerificados} agendamento(s) enviado(s) para o Google Agenda & Meet!`
        );
        await carregarTudo();
      } else {
        setErro(json.erro?.mensagem || "Falha ao sincronizar agendamentos pendentes.");
      }
    } catch {
      setErro("Erro de comunicação ao sincronizar com o Google Agenda.");
    } finally {
      setSincronizandoGoogle(false);
    }
  };

  const sincronizarIndividualGoogle = async (agendamentoId: number) => {
    setSincronizandoGoogle(true);
    setErro("");
    try {
      const token = localStorage.getItem("token");
      const res = await fetch(
        `${obterUrlApi()}/admin/agendamentos/${agendamentoId}/sincronizar-google`,
        {
          method: "POST",
          headers: { Authorization: `Bearer ${token}` },
        }
      );
      const json = await res.json();
      if (res.ok && json.sucesso) {
        setMensagem("Agendamento enviado ao Google Agenda e link do Google Meet gerado!");
        setEventoSelecionado(null);
        await carregarTudo();
      } else {
        setErro(json.erro?.mensagem || "Falha ao sincronizar este agendamento.");
      }
    } catch {
      setErro("Erro ao sincronizar agendamento individual.");
    } finally {
      setSincronizandoGoogle(false);
    }
  };

  const reenviarEmailMeet = async (agendamentoId: number) => {
    setEnviandoEmailMeet(true);
    setErro("");
    setMensagem("");
    try {
      const token = localStorage.getItem("token");
      const res = await fetch(
        `${obterUrlApi()}/admin/agendamentos/${agendamentoId}/enviar-email-meet`,
        {
          method: "POST",
          headers: { Authorization: `Bearer ${token}` },
        }
      );
      const json = await res.json();
      if (res.ok && json.sucesso) {
        const d = json.dados || {};
        const destinos: string[] = [];
        if (d.clienteEnviado) destinos.push("cliente");
        if (d.organizadorEnviado) destinos.push("organizador (intervia@gmail.com)");
        if (destinos.length > 0) {
          setMensagem(
            `E-mail com link do Google Meet enviado com sucesso para: ${destinos.join(" e ")}!`
          );
        } else {
          setErro(
            "Não foi possível confirmar o envio do e-mail pelo servidor SMTP/Hostinger. Verifique as credenciais de e-mail."
          );
        }
      } else {
        setErro(json.erro?.mensagem || "Falha ao enviar e-mail do Google Meet.");
      }
    } catch {
      setErro("Erro de comunicação ao enviar e-mail do Google Meet.");
    } finally {
      setEnviandoEmailMeet(false);
    }
  };

  const pendentesGoogleCount = agendamentos.filter(
    (ag) =>
      ag.status !== "CANCELADO" &&
      (!ag.googleEventId || !ag.meetLink || ag.googleSyncStatus !== "SINCRONIZADO")
  ).length;

  const hojeIso = toIsoDate(new Date());
  const agora = new Date();
  const minutosAgora = agora.getHours() * 60 + agora.getMinutes();
  const topLinhaAgora = ((minutosAgora - 360) / 60) * ALTURA_HORA_PX;

  return (
    <AdminLayout
      titulo="Agenda & Google Meet"
      subtitulo="Calendário integrado em tempo real com sua conta Google Agenda e salas Google Meet."
    >
      <div className="space-y-4">
        {/* Alerta Real de Conexão Google Agenda / Pendentes (Zero Falha Silenciosa) */}
        {statusGoogle && !statusGoogle.conectado && (
          <div className="rounded-2xl p-4 bg-rose-500/10 border border-rose-500/35 text-rose-900 dark:text-rose-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="space-y-0.5">
              <div className="text-xs sm:text-sm font-extrabold flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-rose-500 animate-pulse" />
                <span>Google Agenda &amp; Meet desconectado ou com autorização expirada</span>
              </div>
              <p className="text-xs opacity-90">
                {statusGoogle.mensagem ||
                  "Reconecte sua conta Google agora para gerar token permanente e enviar automaticamente os agendamentos pendentes."}
              </p>
            </div>
            <button
              type="button"
              disabled={sincronizandoGoogle}
              onClick={reconectarGoogleAgenda}
              className="shrink-0 px-4 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-500 disabled:opacity-50 text-white text-xs font-extrabold shadow-lg shadow-rose-600/25 transition"
            >
              {sincronizandoGoogle ? "Conectando..." : "Reconectar Google Agenda (Permanente)"}
            </button>
          </div>
        )}

        {statusGoogle?.conectado && pendentesGoogleCount > 0 && (
          <div className="rounded-2xl p-4 bg-amber-500/10 border border-amber-500/35 text-amber-900 dark:text-amber-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="text-xs sm:text-sm font-semibold">
              Existem <strong>{pendentesGoogleCount} agendamento(s)</strong> pendentes de sincronização no Google Agenda / Meet.
            </div>
            <button
              type="button"
              disabled={sincronizandoGoogle}
              onClick={sincronizarPendentesGoogle}
              className="shrink-0 px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 disabled:opacity-50 text-slate-950 text-xs font-extrabold transition"
            >
              {sincronizandoGoogle
                ? "Sincronizando..."
                : `Enviar ${pendentesGoogleCount} para Google Agenda & Meet`}
            </button>
          </div>
        )}
        {/* Barra Superior Estilo Google Agenda */}
        <div className="rounded-2xl p-3 sm:p-4 bg-white dark:bg-[#0b1120] border border-slate-200 dark:border-white/10 shadow-sm flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2.5">
            {/* Botão + Criar */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setMenuCriarAberto((v) => !v)}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-2xl bg-gradient-to-r from-primary-600 to-indigo-600 hover:from-primary-500 hover:to-indigo-500 text-white text-xs font-bold shadow-lg shadow-primary-600/25 transition-all"
              >
                <span className="text-base leading-none">+</span>
                <span>Criar</span>
                <span className="text-[10px] opacity-80">▾</span>
              </button>

              {menuCriarAberto && (
                <div className="absolute left-0 mt-2 w-60 rounded-2xl bg-white dark:bg-[#18181B] border border-slate-200 dark:border-white/15 shadow-2xl py-1.5 z-40">
                  <button
                    type="button"
                    onClick={() => {
                      setMenuCriarAberto(false);
                      abrirCriarNaCelula(toIsoDate(dataFoco), "09:00");
                    }}
                    className="w-full min-h-[44px] flex items-center gap-2.5 text-left px-4 py-2.5 text-xs font-semibold text-slate-800 dark:text-zinc-200 hover:bg-slate-100 dark:hover:bg-white/10"
                  >
                    <svg className="w-4 h-4 text-primary-600 dark:text-primary-400 shrink-0" aria-hidden="true" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                    </svg>
                    <span>Evento / Reunião + Meet</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setMenuCriarAberto(false);
                      setBlqData(toIsoDate(dataFoco));
                      setModalBloqueio(true);
                    }}
                    className="w-full min-h-[44px] flex items-center gap-2.5 text-left px-4 py-2.5 text-xs font-semibold text-slate-800 dark:text-zinc-200 hover:bg-slate-100 dark:hover:bg-white/10"
                  >
                    <svg className="w-4 h-4 text-rose-600 dark:text-rose-400 shrink-0" aria-hidden="true" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M18.364 18.364A9 9 0 005.636 5.636m12.728 12.728A9 9 0 015.636 5.636m12.728 12.728L5.636 5.636" />
                    </svg>
                    <span>Bloquear Horário / Folga</span>
                  </button>
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={() => {
                const h = new Date();
                setDataFoco(h);
                setMesMiniCal(h);
              }}
              className="px-3.5 py-2 rounded-xl border border-slate-200 dark:border-white/15 bg-slate-50 dark:bg-white/[0.04] hover:bg-slate-100 dark:hover:bg-white/10 text-xs font-bold text-slate-700 dark:text-slate-200"
            >
              Hoje
            </button>

            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => navegarPeriodo(-1)}
                className="w-8 h-8 rounded-full hover:bg-slate-100 dark:hover:bg-white/10 flex items-center justify-center text-slate-600 dark:text-slate-300 font-bold"
                title="Anterior"
              >
                ‹
              </button>
              <button
                type="button"
                onClick={() => navegarPeriodo(1)}
                className="w-8 h-8 rounded-full hover:bg-slate-100 dark:hover:bg-white/10 flex items-center justify-center text-slate-600 dark:text-slate-300 font-bold"
                title="Próximo"
              >
                ›
              </button>
            </div>

            <h2 className="text-base text-sm font-heading font-extrabold text-slate-900 dark:text-white ml-1">
              {tituloPeriodo}
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <input
              type="text"
              value={busca}
              onChange={(e) => setBusca(e.target.value)}
              placeholder="Pesquisar na agenda..."
              className="px-3 py-1.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-white/10 text-xs text-slate-900 dark:text-white w-44"
            />

            {/* Seletor Dia / Semana / Mês / Lista */}
            <div className="flex items-center p-1 rounded-xl bg-slate-100 dark:bg-white/[0.05] border border-slate-200 dark:border-white/10">
              {(
                [
                  { id: "dia", rotulo: "Dia" },
                  { id: "semana", rotulo: "Semana" },
                  { id: "mes", rotulo: "Mês" },
                  { id: "lista", rotulo: "Agenda" },
                ] as const
              ).map((v) => (
                <button
                  key={v.id}
                  type="button"
                  onClick={() => setVisao(v.id)}
                  className={`px-3 py-1 rounded-lg text-xs font-bold transition-all ${
                    visao === v.id
                      ? "bg-white dark:bg-primary-600 text-primary-700 dark:text-white shadow-sm"
                      : "text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white"
                  }`}
                >
                  {v.rotulo}
                </button>
              ))}
            </div>

            <Link
              href="/admin/agendamentos/servicos"
              className="px-3 py-2 rounded-xl border border-slate-200 dark:border-white/10 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-white/10"
            >
              Serviços
            </Link>
            <Link
              href="/admin/agendamentos/configuracoes"
              className="min-w-[38px] min-h-[38px] inline-flex items-center justify-center px-3 py-2 rounded-xl border border-slate-200 dark:border-white/10 text-xs font-semibold text-slate-700 dark:text-zinc-200 hover:bg-slate-100 dark:hover:bg-white/10"
              title="Configurações da Agenda"
              aria-label="Configurações da Agenda"
            >
              <svg className="w-4 h-4" aria-hidden="true" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
              </svg>
            </Link>
          </div>
        </div>

        {mensagem && (
          <div className="p-3 rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-xs font-semibold text-emerald-700 dark:text-emerald-300">
            {mensagem}
          </div>
        )}
        {erro && (
          <div className="p-3 rounded-xl bg-rose-500/15 border border-rose-500/30 text-xs font-semibold text-rose-700 dark:text-rose-300">
            {erro}
          </div>
        )}

        {/* Corpo Principal: Mini-Calendário Lateral + Grade do Calendário */}
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-4 items-start">
          {/* Coluna Esquerda Estilo Google Agenda (3 cols) */}
          <aside className="xl:col-span-3 space-y-4">
            {/* Mini Calendário Mensal */}
            <div className="rounded-2xl p-4 bg-white dark:bg-[#0b1120] border border-slate-200 dark:border-white/10 shadow-sm">
              <div className="flex items-center justify-between mb-3">
                <span className="text-xs font-extrabold text-slate-900 dark:text-white">
                  {NOMES_MESES[mesMiniCal.getMonth()]} {mesMiniCal.getFullYear()}
                </span>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() =>
                      setMesMiniCal(
                        (m) => new Date(m.getFullYear(), m.getMonth() - 1, 1)
                      )
                    }
                    className="w-6 h-6 rounded-full hover:bg-slate-100 dark:hover:bg-white/10 text-xs"
                  >
                    ‹
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setMesMiniCal(
                        (m) => new Date(m.getFullYear(), m.getMonth() + 1, 1)
                      )
                    }
                    className="w-6 h-6 rounded-full hover:bg-slate-100 dark:hover:bg-white/10 text-xs"
                  >
                    ›
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-7 gap-1 text-center text-[10px] font-bold text-slate-400 mb-1.5">
                {["D", "S", "T", "Q", "Q", "S", "S"].map((d, i) => (
                  <span key={i}>{d}</span>
                ))}
              </div>

              <div className="grid grid-cols-7 gap-1 text-center text-[11px]">
                {diasMiniCalendario.map((dia) => {
                  const iso = toIsoDate(dia);
                  const mesmoMes = dia.getMonth() === mesMiniCal.getMonth();
                  const ehHoje = iso === hojeIso;
                  const selecionado = iso === toIsoDate(dataFoco);
                  return (
                    <button
                      key={iso}
                      type="button"
                      onClick={() => setDataFoco(dia)}
                      className={`w-7 h-7 mx-auto rounded-full flex items-center justify-center font-semibold transition-all ${
                        ehHoje
                          ? "bg-primary-600 text-white font-bold"
                          : selecionado
                          ? "bg-primary-500/20 text-primary-700 dark:text-primary-300 font-bold"
                          : mesmoMes
                          ? "text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-white/10"
                          : "text-slate-400/60"
                      }`}
                    >
                      {dia.getDate()}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Minhas Agendas (Checkboxes igual Google Agenda) */}
            <div className="rounded-2xl p-4 bg-white dark:bg-[#0b1120] border border-slate-200 dark:border-white/10 shadow-sm space-y-3">
              <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Minhas Agendas
              </h3>

              <label className="flex items-center gap-2.5 text-xs font-semibold text-slate-800 dark:text-slate-200 cursor-pointer">
                <input
                  type="checkbox"
                  checked={mostrarLocais}
                  onChange={(e) => setMostrarLocais(e.target.checked)}
                  className="accent-indigo-600 rounded"
                />
                <span className="w-2.5 h-2.5 rounded-sm bg-indigo-500 shrink-0" />
                <span>Agendamentos do Site</span>
              </label>

              <label className="flex items-center gap-2.5 text-xs font-semibold text-slate-800 dark:text-slate-200 cursor-pointer">
                <input
                  type="checkbox"
                  checked={mostrarGoogle}
                  onChange={(e) => setMostrarGoogle(e.target.checked)}
                  className="accent-emerald-600 rounded"
                />
                <span className="w-2.5 h-2.5 rounded-sm bg-emerald-500 shrink-0" />
                <span className="truncate">
                  {statusGoogle?.emailConectado || "Google Agenda"}
                </span>
              </label>

              <label className="flex items-center gap-2.5 text-xs font-semibold text-slate-800 dark:text-slate-200 cursor-pointer">
                <input
                  type="checkbox"
                  checked={mostrarBloqueios}
                  onChange={(e) => setMostrarBloqueios(e.target.checked)}
                  className="accent-rose-600 rounded"
                />
                <span className="w-2.5 h-2.5 rounded-sm bg-rose-500 shrink-0" />
                <span>Bloqueios &amp; Folgas</span>
              </label>

              <div className="pt-2 border-t border-slate-200 dark:border-white/10 flex flex-col gap-1.5 text-[11px]">
                <Link
                  href="/agendamento"
                  target="_blank"
                  className="text-primary-700 dark:text-primary-400 font-bold hover:underline"
                >
                  Abrir link público de agendamento ↗
                </Link>
              </div>
            </div>
          </aside>

          {/* Grade Principal do Calendário (9 cols) */}
          <div className="xl:col-span-9 rounded-2xl bg-white dark:bg-[#0b1120] border border-slate-200 dark:border-white/10 shadow-sm overflow-hidden">
            {carregando ? (
              <div className="p-12 text-center text-sm text-slate-500">
                Sincronizando eventos com o Google Agenda...
              </div>
            ) : visao === "semana" || visao === "dia" ? (
              <div className="overflow-x-auto">
                <div className="min-w-[680px]">
                  {/* Cabeçalho dos Dias */}
                  <div className="grid grid-cols-[64px_1fr] border-b border-slate-200 dark:border-white/10 bg-slate-50/80 dark:bg-white/[0.02]">
                    <div className="p-2 text-[10px] font-bold text-slate-400 text-center self-end">
                      GMT-3
                    </div>
                    <div
                      className={`grid ${
                        visao === "semana" ? "grid-cols-7" : "grid-cols-1"
                      }`}
                    >
                      {diasVisiveis.map((d) => {
                        const iso = toIsoDate(d);
                        const ehHoje = iso === hojeIso;
                        return (
                          <div
                            key={iso}
                            className="py-2.5 px-2 text-center border-l border-slate-200 dark:border-white/10"
                          >
                            <div
                              className={`text-[10px] font-bold uppercase ${
                                ehHoje
                                  ? "text-primary-600 dark:text-primary-400"
                                  : "text-slate-500"
                              }`}
                            >
                              {DIAS_CURTOS[d.getDay()]}
                            </div>
                            <div
                              className={`w-8 h-8 mx-auto mt-1 rounded-full flex items-center justify-center text-sm font-extrabold ${
                                ehHoje
                                  ? "bg-primary-600 text-white"
                                  : "text-slate-900 dark:text-white"
                              }`}
                            >
                              {d.getDate()}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  {/* Grade Horária (06:00 a 22:00) */}
                  <div className="grid grid-cols-[64px_1fr] max-h-[680px] overflow-y-auto relative">
                    {/* Coluna de Horas */}
                    <div className="bg-slate-50/40 dark:bg-transparent">
                      {HORAS_GRADE.map((h) => (
                        <div
                          key={h}
                          style={{ height: ALTURA_HORA_PX }}
                          className="pr-2 text-right text-[10px] font-semibold text-slate-400 -mt-2"
                        >
                          {String(h).padStart(2, "0")}:00
                        </div>
                      ))}
                    </div>

                    {/* Colunas dos Dias */}
                    <div
                      className={`grid ${
                        visao === "semana" ? "grid-cols-7" : "grid-cols-1"
                      } relative`}
                    >
                      {diasVisiveis.map((d) => {
                        const iso = toIsoDate(d);
                        const eventosDia = eventosUnificados.filter(
                          (ev) => ev.data === iso
                        );

                        return (
                          <div
                            key={iso}
                            className="relative border-l border-slate-200 dark:border-white/10"
                          >
                            {/* Células clicáveis por hora */}
                            {HORAS_GRADE.map((h) => {
                              const hhmm = `${String(h).padStart(2, "0")}:00`;
                              return (
                                <div
                                  key={h}
                                  style={{ height: ALTURA_HORA_PX }}
                                  onClick={() => abrirCriarNaCelula(iso, hhmm)}
                                  title={`Criar evento em ${iso
                                    .split("-")
                                    .reverse()
                                    .join("/")} às ${hhmm}`}
                                  className="border-b border-slate-100 dark:border-white/[0.05] hover:bg-primary-500/[0.06] cursor-pointer transition-colors"
                                />
                              );
                            })}

                            {/* Linha vermelha da hora atual */}
                            {iso === hojeIso &&
                              topLinhaAgora >= 0 &&
                              topLinhaAgora <= HORAS_GRADE.length * ALTURA_HORA_PX && (
                                <div
                                  style={{ top: topLinhaAgora }}
                                  className="absolute left-0 right-0 z-20 pointer-events-none flex items-center"
                                >
                                  <span className="w-2.5 h-2.5 rounded-full bg-rose-500 -ml-1.5" />
                                  <span className="flex-1 h-[2px] bg-rose-500" />
                                </div>
                              )}

                            {/* Blocos de Eventos */}
                            {eventosDia.map((ev) => {
                              const minIni = Math.max(
                                360,
                                hhmmParaMinutos(ev.horaInicio)
                              );
                              const minFim = Math.max(
                                minIni + 30,
                                hhmmParaMinutos(ev.horaFim)
                              );
                              const top = ((minIni - 360) / 60) * ALTURA_HORA_PX;
                              const height = Math.max(
                                24,
                                ((minFim - minIni) / 60) * ALTURA_HORA_PX - 2
                              );

                              const corBloco =
                                ev.origemTipo === "GOOGLE"
                                  ? "bg-emerald-600/90 border-emerald-400 text-white"
                                  : ev.origemTipo === "BLOQUEIO"
                                  ? "bg-rose-600/90 border-rose-400 text-white"
                                  : "bg-indigo-600/95 border-indigo-400 text-white";

                              return (
                                <button
                                  key={ev.uid}
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    setEventoSelecionado(ev);
                                  }}
                                  style={{ top, height }}
                                  className={`absolute left-1 right-1 z-10 rounded-lg px-2 py-1 text-left border shadow-sm overflow-hidden transition-transform hover:scale-[1.01] ${corBloco}`}
                                >
                                  <div className="text-[10px] font-extrabold leading-tight truncate">
                                    {ev.titulo}
                                  </div>
                                  {height >= 36 && (
                                    <div className="text-[9px] opacity-90 truncate">
                                      {ev.horaInicio}–{ev.horaFim}
                                      {ev.meetLink ? " • Meet" : ""}
                                    </div>
                                  )}
                                </button>
                              );
                            })}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>
              </div>
            ) : visao === "mes" ? (
              <div>
                <div className="grid grid-cols-7 border-b border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-white/[0.02] text-center py-2 text-[11px] font-bold text-slate-500">
                  {DIAS_CURTOS.map((d) => (
                    <span key={d}>{d}</span>
                  ))}
                </div>
                <div className="grid grid-cols-7">
                  {celulasMes.map((dia) => {
                    const iso = toIsoDate(dia);
                    const mesmoMes = dia.getMonth() === dataFoco.getMonth();
                    const ehHoje = iso === hojeIso;
                    const eventosDia = eventosUnificados.filter(
                      (ev) => ev.data === iso
                    );
                    return (
                      <div
                        key={iso}
                        onClick={() => abrirCriarNaCelula(iso, "09:00")}
                        className={`min-h-[108px] p-1.5 border-b border-r border-slate-200 dark:border-white/10 cursor-pointer hover:bg-slate-50 dark:hover:bg-white/[0.02] ${
                          !mesmoMes ? "opacity-45" : ""
                        }`}
                      >
                        <div className="flex justify-center mb-1">
                          <span
                            className={`w-6 h-6 rounded-full flex items-center justify-center text-[11px] font-bold ${
                              ehHoje
                                ? "bg-primary-600 text-white"
                                : "text-slate-700 dark:text-slate-300"
                            }`}
                          >
                            {dia.getDate()}
                          </span>
                        </div>
                        <div className="space-y-1">
                          {eventosDia.slice(0, 3).map((ev) => (
                            <button
                              key={ev.uid}
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                setEventoSelecionado(ev);
                              }}
                              className={`w-full text-left px-1.5 py-0.5 rounded text-[10px] font-bold truncate block ${
                                ev.origemTipo === "GOOGLE"
                                  ? "bg-emerald-500/20 text-emerald-800 dark:text-emerald-300"
                                  : ev.origemTipo === "BLOQUEIO"
                                  ? "bg-rose-500/20 text-rose-800 dark:text-rose-300"
                                  : "bg-indigo-500/20 text-indigo-800 dark:text-indigo-300"
                              }`}
                            >
                              {ev.horaInicio} {ev.titulo}
                            </button>
                          ))}
                          {eventosDia.length > 3 && (
                            <span className="text-[10px] font-bold text-slate-500 pl-1">
                              +{eventosDia.length - 3} mais
                            </span>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            ) : (
              /* Visão Agenda (Lista) */
              <div className="p-4 space-y-2">
                <div className="flex items-center justify-between pb-2">
                  <select
                    value={filtroStatus}
                    onChange={(e) => setFiltroStatus(e.target.value)}
                    className="px-3 py-1.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-white/10 text-xs"
                  >
                    <option value="TODOS">Todos os status</option>
                    <option value="CONFIRMADO">Confirmado</option>
                    <option value="PENDENTE">Pendente</option>
                    <option value="REMARCADO">Remarcado</option>
                    <option value="CONCLUIDO">Concluído</option>
                    <option value="CANCELADO">Cancelado</option>
                  </select>
                </div>

                {eventosUnificados.length === 0 ? (
                  <p className="py-8 text-center text-sm text-slate-500">
                    Nenhum evento encontrado.
                  </p>
                ) : (
                  <div className="divide-y divide-slate-200 dark:divide-white/5">
                    {eventosUnificados.map((ev) => (
                      <div
                        key={ev.uid}
                        onClick={() => setEventoSelecionado(ev)}
                        className="py-3 px-3 rounded-xl hover:bg-slate-50 dark:hover:bg-white/[0.03] flex flex-wrap items-center justify-between gap-3 cursor-pointer"
                      >
                        <div className="flex items-center gap-3">
                          <span
                            className={`w-2.5 h-2.5 rounded-full shrink-0 ${
                              ev.origemTipo === "GOOGLE"
                                ? "bg-emerald-500"
                                : ev.origemTipo === "BLOQUEIO"
                                ? "bg-rose-500"
                                : "bg-indigo-500"
                            }`}
                          />
                          <div>
                            <div className="text-xs font-bold text-slate-900 dark:text-white">
                              {ev.titulo}
                            </div>
                            <div className="text-[11px] text-slate-500">
                              {ev.data.split("-").reverse().join("/")} •{" "}
                              {ev.horaInicio}–{ev.horaFim}
                              {ev.subtitulo ? ` • ${ev.subtitulo}` : ""}
                            </div>
                          </div>
                        </div>

                        {ev.meetLink && (
                          <a
                            href={ev.meetLink}
                            target="_blank"
                            rel="noopener noreferrer"
                            onClick={(e) => e.stopPropagation()}
                            className="px-3 py-1 rounded-lg bg-primary-600/15 text-primary-700 dark:text-primary-300 text-xs font-bold"
                          >
                            Entrar com Meet ↗
                          </a>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Modal Detalhe do Evento (Estilo Popover do Google Agenda) */}
      {eventoSelecionado && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm"
          onClick={() => setEventoSelecionado(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md rounded-3xl overflow-hidden bg-white dark:bg-[#0b1120] border border-slate-200 dark:border-white/15 shadow-2xl"
          >
            <div
              className={`px-6 py-4 text-white flex items-start justify-between gap-3 ${
                eventoSelecionado.origemTipo === "GOOGLE"
                  ? "bg-emerald-600"
                  : eventoSelecionado.origemTipo === "BLOQUEIO"
                  ? "bg-rose-600"
                  : "bg-indigo-600"
              }`}
            >
              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider opacity-85">
                  {eventoSelecionado.origemTipo === "GOOGLE"
                    ? "Evento do Google Agenda"
                    : eventoSelecionado.origemTipo === "BLOQUEIO"
                    ? "Bloqueio de Agenda"
                    : `Agendamento • ${eventoSelecionado.status}`}
                </span>
                <h3 className="text-base font-heading font-extrabold leading-snug mt-0.5">
                  {eventoSelecionado.titulo}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setEventoSelecionado(null)}
                className="text-white/80 hover:text-white font-bold"
              >
                ✕
              </button>
            </div>

            <div className="p-6 space-y-4 text-xs">
              <div className="font-semibold text-slate-800 dark:text-slate-200">
                📅{" "}
                {eventoSelecionado.data.split("-").reverse().join("/")} •{" "}
                {eventoSelecionado.horaInicio} – {eventoSelecionado.horaFim}
              </div>

              {!eventoSelecionado.meetLink &&
                eventoSelecionado.agendamento &&
                eventoSelecionado.agendamento.status !== "CANCELADO" && (
                  <div className="p-3.5 rounded-2xl bg-amber-500/10 border border-amber-500/30 space-y-2">
                    <div className="text-xs font-bold text-amber-800 dark:text-amber-300">
                      Este agendamento ainda não foi sincronizado com o Google Agenda / Meet.
                    </div>
                    {eventoSelecionado.agendamento.googleSyncErro && (
                      <div className="text-[11px] text-rose-600 dark:text-rose-400">
                        Motivo: {eventoSelecionado.agendamento.googleSyncErro}
                      </div>
                    )}
                    <button
                      type="button"
                      disabled={sincronizandoGoogle}
                      onClick={() =>
                        sincronizarIndividualGoogle(eventoSelecionado.agendamento!.id)
                      }
                      className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white text-xs font-bold transition"
                    >
                      {sincronizandoGoogle
                        ? "Sincronizando..."
                        : "Enviar para Google Agenda & Gerar Meet agora"}
                    </button>
                  </div>
                )}

              {eventoSelecionado.meetLink && (
                <div className="p-3.5 rounded-2xl bg-primary-600/10 border border-primary-500/25 flex flex-wrap items-center justify-between gap-2">
                  <a
                    href={eventoSelecionado.meetLink}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="btn-primario btn-sm !rounded-xl"
                  >
                    Entrar com Google Meet ↗
                  </a>
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={async () => {
                        await navigator.clipboard.writeText(
                          eventoSelecionado.meetLink || ""
                        );
                        setCopiadoMeet(true);
                        setTimeout(() => setCopiadoMeet(false), 2000);
                      }}
                      className="px-3 py-1.5 rounded-xl bg-white dark:bg-white/10 border border-slate-200 dark:border-white/10 font-bold"
                    >
                      {copiadoMeet ? "✓ Copiado" : "Copiar link"}
                    </button>
                    {eventoSelecionado.agendamento && (
                      <button
                        type="button"
                        disabled={enviandoEmailMeet}
                        onClick={() =>
                          reenviarEmailMeet(eventoSelecionado.agendamento!.id)
                        }
                        className="px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white font-bold transition"
                      >
                        {enviandoEmailMeet
                          ? "Enviando..."
                          : "Enviar E-mail Meet"}
                      </button>
                    )}
                  </div>
                </div>
              )}

              {eventoSelecionado.agendamento && (
                <div className="space-y-1.5 text-slate-600 dark:text-slate-300">
                  <div>
                    <strong>Cliente:</strong>{" "}
                    {eventoSelecionado.agendamento.clienteNome}
                  </div>
                  <div>
                    <strong>E-mail:</strong>{" "}
                    {eventoSelecionado.agendamento.clienteEmail}
                  </div>
                  <div>
                    <strong>WhatsApp:</strong>{" "}
                    {eventoSelecionado.agendamento.clienteTelefone}
                  </div>
                  {eventoSelecionado.agendamento.observacoes && (
                    <div>
                      <strong>Observações:</strong>{" "}
                      {eventoSelecionado.agendamento.observacoes}
                    </div>
                  )}
                </div>
              )}

              {eventoSelecionado.googleEvento?.descricao && (
                <p className="text-slate-600 dark:text-slate-300 whitespace-pre-line">
                  {eventoSelecionado.googleEvento.descricao}
                </p>
              )}

              {eventoSelecionado.htmlLink && (
                <a
                  href={eventoSelecionado.htmlLink}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-block font-bold text-primary-700 dark:text-primary-400 hover:underline"
                >
                  Abrir no Google Agenda ↗
                </a>
              )}

              {eventoSelecionado.agendamento && (
                <div className="pt-3 border-t border-slate-200 dark:border-white/10 flex flex-wrap gap-2">
                  {eventoSelecionado.agendamento.status !== "CONCLUIDO" &&
                    eventoSelecionado.agendamento.status !== "CANCELADO" && (
                      <button
                        type="button"
                        onClick={() =>
                          alterarStatus(
                            eventoSelecionado.agendamento!.id,
                            "CONCLUIDO"
                          )
                        }
                        className="px-3 py-1.5 rounded-xl bg-cyan-500/15 text-cyan-700 dark:text-cyan-300 font-bold"
                      >
                        Concluir
                      </button>
                    )}
                  {eventoSelecionado.agendamento.status !== "CANCELADO" && (
                    <button
                      type="button"
                      onClick={() => {
                        setRemarcandoItem(eventoSelecionado.agendamento!);
                        setRemarcarData(
                          eventoSelecionado.agendamento!.dataAgendamento
                        );
                        setRemarcarHora(
                          eventoSelecionado.agendamento!.horaInicio
                        );
                      }}
                      className="px-3 py-1.5 rounded-xl bg-indigo-500/15 text-indigo-700 dark:text-indigo-300 font-bold"
                    >
                      Remarcar
                    </button>
                  )}
                  {eventoSelecionado.agendamento.status !== "CANCELADO" && (
                    <button
                      type="button"
                      onClick={() =>
                        alterarStatus(
                          eventoSelecionado.agendamento!.id,
                          "CANCELADO"
                        )
                      }
                      className="px-3 py-1.5 rounded-xl bg-rose-500/15 text-rose-700 dark:text-rose-300 font-bold"
                    >
                      Cancelar Evento
                    </button>
                  )}
                </div>
              )}

              {eventoSelecionado.bloqueio && (
                <div className="pt-3 border-t border-slate-200 dark:border-white/10">
                  <button
                    type="button"
                    onClick={() => removerBloqueio(eventoSelecionado.bloqueio!.id)}
                    className="px-3 py-1.5 rounded-xl bg-rose-500/15 text-rose-700 dark:text-rose-300 font-bold"
                  >
                    Remover Bloqueio
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Modal Criar Evento / Agendamento */}
      {modalNovo && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Novo Evento ou Agendamento com Google Meet"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm"
        >
          <form
            onSubmit={criarManual}
            className="w-full max-w-lg max-h-[88vh] overflow-y-auto overscroll-contain rounded-3xl p-5 sm:p-7 bg-white dark:bg-[#18181B] border border-slate-200 dark:border-white/15 space-y-4 shadow-2xl"
          >
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-sm font-heading font-extrabold text-slate-900 dark:text-white">
                Novo Evento / Agendamento + Google Meet
              </h3>
              <button
                type="button"
                onClick={() => setModalNovo(false)}
                aria-label="Fechar modal"
                className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-xl text-slate-500 dark:text-zinc-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-white/10"
              >
                ✕
              </button>
            </div>

            <div>
              <label className="block text-xs font-bold mb-1">Serviço *</label>
              <select
                required
                value={novoServicoId || ""}
                onChange={(e) => setNovoServicoId(Number(e.target.value))}
                className="w-full px-3.5 py-2 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-white/10 text-sm text-slate-900 dark:text-white"
              >
                {servicos.length === 0 ? (
                  <option value="" className="bg-white dark:bg-slate-900 text-slate-900 dark:text-white">
                    Nenhum serviço carregado — clique em Recarregar ou cadastre em Serviços
                  </option>
                ) : (
                  servicos.map((s) => (
                    <option
                      key={s.id}
                      value={s.id}
                      className="bg-white dark:bg-slate-900 text-slate-900 dark:text-white"
                    >
                      {s.nome} ({s.duracaoMinutos} min)
                    </option>
                  ))
                )}
              </select>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold mb-1">Data *</label>
                <input
                  type="date"
                  required
                  value={novoData}
                  onChange={(e) => setNovoData(e.target.value)}
                  className="w-full px-3.5 py-2 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-white/10 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-bold mb-1">
                  Horário *
                </label>
                <input
                  type="time"
                  required
                  value={novoHora}
                  onChange={(e) => setNovoHora(e.target.value)}
                  className="w-full px-3.5 py-2 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-white/10 text-sm"
                />
              </div>
            </div>

            <input
              type="text"
              required
              placeholder="Nome do cliente / participante *"
              value={novoNome}
              onChange={(e) => setNovoNome(e.target.value)}
              className="w-full px-3.5 py-2 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-white/10 text-sm"
            />
            <div className="grid grid-cols-2 gap-3">
              <input
                type="email"
                required
                placeholder="E-mail (convite Meet) *"
                value={novoEmail}
                onChange={(e) => setNovoEmail(e.target.value)}
                className="w-full px-3.5 py-2 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-white/10 text-sm"
              />
              <input
                type="tel"
                required
                placeholder="WhatsApp *"
                value={novoTelefone}
                onChange={(e) => setNovoTelefone(e.target.value)}
                className="w-full px-3.5 py-2 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-white/10 text-sm"
              />
            </div>
            <input
              type="text"
              placeholder="Empresa (opcional)"
              value={novoEmpresa}
              onChange={(e) => setNovoEmpresa(e.target.value)}
              className="w-full px-3.5 py-2 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-white/10 text-sm"
            />
            <textarea
              rows={2}
              placeholder="Descrição / Pauta da reunião (opcional)"
              value={novoObs}
              onChange={(e) => setNovoObs(e.target.value)}
              className="w-full px-3.5 py-2 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-white/10 text-sm"
            />

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setModalNovo(false)}
                className="btn-secundario btn-sm !rounded-xl"
              >
                Cancelar
              </button>
              <button
                type="submit"
                disabled={salvandoNovo}
                className="btn-primario btn-sm !rounded-xl"
              >
                {salvandoNovo ? "Salvando..." : "Salvar & Gerar Google Meet"}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Modal Bloqueio Rápido */}
      {modalBloqueio && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm">
          <form
            onSubmit={criarBloqueioRapido}
            className="w-full max-w-md rounded-3xl p-6 bg-white dark:bg-[#0b1120] border border-slate-200 dark:border-white/15 space-y-4 shadow-2xl"
          >
            <h3 className="text-sm font-heading font-extrabold text-slate-900 dark:text-white">
              Bloquear Horário / Folga
            </h3>
            <div>
              <label className="block text-xs font-bold mb-1">Data</label>
              <input
                type="date"
                required
                value={blqData}
                onChange={(e) => setBlqData(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-white/10 text-sm"
              />
            </div>
            <label className="flex items-center gap-2 text-xs font-semibold cursor-pointer">
              <input
                type="checkbox"
                checked={blqDiaInteiro}
                onChange={(e) => setBlqDiaInteiro(e.target.checked)}
              />
              <span>Dia inteiro</span>
            </label>
            {!blqDiaInteiro && (
              <div className="grid grid-cols-2 gap-3">
                <input
                  type="time"
                  value={blqHoraInicio}
                  onChange={(e) => setBlqHoraInicio(e.target.value)}
                  className="px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-white/10 text-sm"
                />
                <input
                  type="time"
                  value={blqHoraFim}
                  onChange={(e) => setBlqHoraFim(e.target.value)}
                  className="px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-white/10 text-sm"
                />
              </div>
            )}
            <input
              type="text"
              required
              placeholder="Motivo do bloqueio *"
              value={blqMotivo}
              onChange={(e) => setBlqMotivo(e.target.value)}
              className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-white/10 text-sm"
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setModalBloqueio(false)}
                className="btn-secundario btn-sm !rounded-xl"
              >
                Cancelar
              </button>
              <button type="submit" className="btn-primario btn-sm !rounded-xl">
                Bloquear
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Modal Remarcar */}
      {remarcandoItem && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm">
          <form
            onSubmit={confirmarRemarcacao}
            className="w-full max-w-md rounded-3xl p-6 bg-white dark:bg-[#0b1120] border border-slate-200 dark:border-white/15 space-y-4 shadow-2xl"
          >
            <h3 className="text-sm font-heading font-extrabold text-slate-900 dark:text-white">
              Remarcar {remarcandoItem.codigoProtocolo}
            </h3>
            <div className="grid grid-cols-2 gap-3">
              <input
                type="date"
                required
                value={remarcarData}
                onChange={(e) => setRemarcarData(e.target.value)}
                className="px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-white/10 text-sm"
              />
              <input
                type="time"
                required
                value={remarcarHora}
                onChange={(e) => setRemarcarHora(e.target.value)}
                className="px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-white/10 text-sm"
              />
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setRemarcandoItem(null)}
                className="btn-secundario btn-sm !rounded-xl"
              >
                Voltar
              </button>
              <button
                type="submit"
                disabled={salvandoRemarcacao}
                className="btn-primario btn-sm !rounded-xl"
              >
                {salvandoRemarcacao ? "Remarcando..." : "Confirmar Remarcação"}
              </button>
            </div>
          </form>
        </div>
      )}
    </AdminLayout>
  );
}
