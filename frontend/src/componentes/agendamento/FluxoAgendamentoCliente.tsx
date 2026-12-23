"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  clienteApiAgenda,
  ConfirmacaoAgendamento,
  DisponibilidadeDia,
  ServicoAgendavel,
  SlotHorario,
} from "@/lib/agenda/ClienteApiAgenda";
import { meetingScheduler } from "@/nucleo/conversao/MeetingScheduler";
import { metaPixelTracker } from "@/nucleo/analytics/MetaPixelTracker";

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
const DIAS_SEMANA = ["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"];

function obterDataHojeIso(): string {
  const agora = new Date();
  const y = agora.getFullYear();
  const m = String(agora.getMonth() + 1).padStart(2, "0");
  const d = String(agora.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function obterMesIso(dataIso: string): string {
  return dataIso.slice(0, 7);
}

function formatarDataPtBr(dataIso: string): string {
  const [y, m, d] = dataIso.split("-");
  if (!y || !m || !d) return dataIso;
  return `${d}/${m}/${y}`;
}

function formatarTelefoneMask(valor: string): string {
  const dig = valor.replace(/\D/g, "").slice(0, 11);
  if (dig.length <= 2) return dig;
  if (dig.length <= 6) return `(${dig.slice(0, 2)}) ${dig.slice(2)}`;
  if (dig.length <= 10)
    return `(${dig.slice(0, 2)}) ${dig.slice(2, 6)}-${dig.slice(6)}`;
  return `(${dig.slice(0, 2)}) ${dig.slice(2, 7)}-${dig.slice(7)}`;
}

function gerarLinkGoogleAgenda(conf: ConfirmacaoAgendamento): string {
  const dtInicio = `${conf.dataAgendamento.replace(/-/g, "")}T${conf.horaInicio.replace(":", "")}00`;
  const dtFim = `${conf.dataAgendamento.replace(/-/g, "")}T${conf.horaFim.replace(":", "")}00`;
  const params = new URLSearchParams({
    action: "TEMPLATE",
    text: `Intervia • ${conf.servicoNome}`,
    dates: `${dtInicio}/${dtFim}`,
    ctz: "America/Sao_Paulo",
    details: `Protocolo: ${conf.codigoProtocolo}${
      conf.meetLink ? `\nSala Google Meet: ${conf.meetLink}` : ""
    }`,
    location: conf.meetLink || "Online (Google Meet)",
  });
  return `https://calendar.google.com/calendar/render?${params.toString()}`;
}

function baixarIcs(conf: ConfirmacaoAgendamento) {
  const dtStart = `${conf.dataAgendamento.replace(/-/g, "")}T${conf.horaInicio.replace(":", "")}00`;
  const dtEnd = `${conf.dataAgendamento.replace(/-/g, "")}T${conf.horaFim.replace(":", "")}00`;
  const ics = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//intervia//Agenda//PT-BR",
    "BEGIN:VEVENT",
    `UID:${conf.codigoProtocolo}@intervia.net.br`,
    `DTSTART;TZID=America/Sao_Paulo:${dtStart}`,
    `DTEND;TZID=America/Sao_Paulo:${dtEnd}`,
    `SUMMARY:Intervia - ${conf.servicoNome}`,
    `DESCRIPTION:Protocolo ${conf.codigoProtocolo}${conf.meetLink ? `\\nGoogle Meet: ${conf.meetLink}` : ""}`,
    `LOCATION:${conf.meetLink || "Online (Google Meet)"}`,
    "END:VEVENT",
    "END:VCALENDAR",
  ].join("\r\n");

  const blob = new Blob([ics], { type: "text/calendar;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `reuniao-${conf.codigoProtocolo}.ics`;
  a.click();
  URL.revokeObjectURL(url);
}

export default function FluxoAgendamentoCliente({
  servicosIniciais,
}: {
  servicosIniciais?: ServicoAgendavel[];
}) {
  const temServicosSSR = Boolean(servicosIniciais && servicosIniciais.length > 0);
  const searchParams = useSearchParams();
  const slugUrl = searchParams.get("servico")?.trim() || "";
  const produtoUrl = searchParams.get("produto")?.trim() || "";

  const [etapa, setEtapa] = useState<1 | 2 | 3>(1);
  const [servicos, setServicos] = useState<ServicoAgendavel[]>(
    temServicosSSR ? servicosIniciais! : []
  );
  const [carregandoServicos, setCarregandoServicos] = useState(!temServicosSSR);
  const [erroServicos, setErroServicos] = useState<string | null>(null);
  const [servicoSelecionado, setServicoSelecionado] =
    useState<ServicoAgendavel | null>(null);

  const [mesAtual, setMesAtual] = useState<string>(obterMesIso(obterDataHojeIso()));
  const [diasMes, setDiasMes] = useState<DisponibilidadeDia[]>([]);
  const [dataSelecionada, setDataSelecionada] = useState<string>(obterDataHojeIso());
  const [slots, setSlots] = useState<SlotHorario[]>([]);
  const [mensagemAgenda, setMensagemAgenda] = useState<string | null>(null);
  const [googleSincronizado, setGoogleSincronizado] = useState(false);
  const [fusoHorario, setFusoHorario] = useState("America/Sao_Paulo");
  const [carregandoSlots, setCarregandoSlots] = useState(false);
  const [horaSelecionada, setHoraSelecionada] = useState<string>("");

  const [clienteNome, setClienteNome] = useState("");
  const [clienteEmail, setClienteEmail] = useState("");
  const [clienteTelefone, setClienteTelefone] = useState("");
  const [clienteEmpresa, setClienteEmpresa] = useState("");
  const [modalidade, setModalidade] = useState<"meet" | "presencial">("meet");
  const [honeypot, setHoneypot] = useState("");
  const [inicioFormMs] = useState<number>(() => Date.now());
  const [respostasBriefing, setRespostasBriefing] = useState<Record<string, string>>({});
  const [observacoes, setObservacoes] = useState(
    produtoUrl ? `Interesse em projeto/produto similar: ${produtoUrl}` : ""
  );
  const [consentimentoLgpd, setConsentimentoLgpd] = useState(false);

  const [enviando, setEnviando] = useState(false);
  const [erroEnvio, setErroEnvio] = useState<string | null>(null);
  const [confirmacao, setConfirmacao] = useState<ConfirmacaoAgendamento | null>(null);

  // Carrega serviços unificados (SSR imediato + fallback client)
  const carregarServicosClient = async () => {
    setCarregandoServicos(true);
    setErroServicos(null);
    try {
      const lista = await clienteApiAgenda.listarServicos();
      setServicos(lista);
      if (slugUrl) {
        const match = lista.find((s) => s.slug === slugUrl);
        if (match) {
          setServicoSelecionado(match);
          setEtapa(2);
        }
      }
    } catch (e: any) {
      setErroServicos(e?.message || "Não foi possível carregar os serviços no momento.");
    } finally {
      setCarregandoServicos(false);
    }
  };

  useEffect(() => {
    if (temServicosSSR && servicosIniciais) {
      if (slugUrl) {
        const match = servicosIniciais.find((s) => s.slug === slugUrl);
        if (match) {
          setServicoSelecionado(match);
          setEtapa(2);
        }
      }
      return;
    }
    carregarServicosClient();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [slugUrl]);

  // Dispara InitiateCheckout no Meta Pixel ao avançar para Etapa 2 (Data/Hora) ou Etapa 3 (Dados)
  useEffect(() => {
    if (!servicoSelecionado) return;
    if (etapa === 2 || etapa === 3) {
      metaPixelTracker.rastrearInicioAgendamento({
        servicoNome: servicoSelecionado.nome,
        servicoSlug: servicoSelecionado.slug,
        etapa,
        valor: Number((servicoSelecionado as { preco?: number }).preco || 0),
      });
    }
  }, [etapa, servicoSelecionado]);

  // Carrega disponibilidade do mês para o calendário visual
  useEffect(() => {
    let ativo = true;
    clienteApiAgenda
      .consultarDisponibilidadeMes(mesAtual, servicoSelecionado?.id)
      .then((res) => {
        if (!ativo) return;
        setDiasMes(res.dias || []);
        if (res.fusoHorario) setFusoHorario(res.fusoHorario);
        // Se a data atual não está disponível nesse mês, seleciona o primeiro dia livre
        const atualDisponivel = res.dias.find(
          (d) => d.data === dataSelecionada && d.disponivel
        );
        if (!atualDisponivel) {
          const primeiroLivre = res.dias.find((d) => d.disponivel);
          if (primeiroLivre) {
            setDataSelecionada(primeiroLivre.data);
          }
        }
      })
      .catch(() => {});
    return () => {
      ativo = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mesAtual, servicoSelecionado?.id]);

  // Carrega horários livres do dia selecionado
  useEffect(() => {
    if (!dataSelecionada) return;
    let ativo = true;
    setCarregandoSlots(true);
    setHoraSelecionada("");
    clienteApiAgenda
      .consultarDisponibilidadeDia(dataSelecionada, servicoSelecionado?.id)
      .then((res) => {
        if (!ativo) return;
        setSlots(res.slots || []);
        setMensagemAgenda(res.mensagem || null);
        setGoogleSincronizado(Boolean(res.googleSincronizado));
        if (res.fusoHorario) setFusoHorario(res.fusoHorario);
      })
      .catch(() => {
        if (ativo) setSlots([]);
      })
      .finally(() => {
        if (ativo) setCarregandoSlots(false);
      });
    return () => {
      ativo = false;
    };
  }, [dataSelecionada, servicoSelecionado?.id]);

  const slotsDisponiveis = useMemo(
    () => slots.filter((s) => s.disponivel),
    [slots]
  );

  const slotsManha = useMemo(
    () => slotsDisponiveis.filter((s) => Number(s.hora.slice(0, 2)) < 12),
    [slotsDisponiveis]
  );

  const slotsTarde = useMemo(
    () => slotsDisponiveis.filter((s) => Number(s.hora.slice(0, 2)) >= 12),
    [slotsDisponiveis]
  );

  const diasGradeMes = useMemo(() => {
    const [ano, mes] = mesAtual.split("-").map(Number);
    if (!ano || !mes) return [];
    const primeiroDiaSemana = new Date(Date.UTC(ano, mes - 1, 1)).getUTCDay();
    const mapa = new Map(diasMes.map((d) => [d.data, d]));
    const totalDias = new Date(Date.UTC(ano, mes, 0)).getUTCDate();
    const celulas: Array<{ vazio?: boolean; data?: string; dia?: number; disponivel?: boolean; motivo?: string }> = [];

    for (let i = 0; i < primeiroDiaSemana; i++) {
      celulas.push({ vazio: true });
    }
    for (let d = 1; d <= totalDias; d++) {
      const dataIso = `${ano}-${String(mes).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
      const info = mapa.get(dataIso);
      celulas.push({
        data: dataIso,
        dia: d,
        disponivel: info?.disponivel ?? false,
        motivo: info?.motivo,
      });
    }
    return celulas;
  }, [mesAtual, diasMes]);

  const mudarMes = (delta: number) => {
    const [ano, mes] = mesAtual.split("-").map(Number);
    const dt = new Date(Date.UTC(ano, mes - 1 + delta, 1));
    setMesAtual(
      `${dt.getUTCFullYear()}-${String(dt.getUTCMonth() + 1).padStart(2, "0")}`
    );
  };

  const enviarAgendamento = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!servicoSelecionado || !dataSelecionada || !horaSelecionada) return;
    setErroEnvio(null);
    setEnviando(true);

    try {
      const briefingTexto = Object.entries(respostasBriefing)
        .filter(([, v]) => Boolean(v))
        .map(([k, v]) => `• ${k}: ${v}`)
        .join("\n");

      const obsFinal = [briefingTexto, observacoes.trim()]
        .filter(Boolean)
        .join("\n\n");

      const criado = await meetingScheduler.confirmarReuniao(
        {
          servicoId: servicoSelecionado.id,
          servicoSlug: servicoSelecionado.slug,
          duracaoMinutos: servicoSelecionado.duracaoMinutos,
          dataAgendamento: dataSelecionada,
          horaInicio: horaSelecionada,
          clienteNome: clienteNome.trim(),
          clienteEmail: clienteEmail.trim(),
          clienteTelefone: clienteTelefone.trim(),
          clienteEmpresa: clienteEmpresa.trim() || undefined,
          observacoes: obsFinal || undefined,
          modalidade,
          consentimentoLgpd,
          honeypot,
        },
        inicioFormMs
      );
      setConfirmacao(criado);
      if (typeof window !== "undefined") {
        const paramsConfirmacao = new URLSearchParams(window.location.search);
        paramsConfirmacao.set("confirmado", "1");
        if (criado.codigoProtocolo) {
          paramsConfirmacao.set("protocolo", criado.codigoProtocolo);
        }
        window.history.replaceState(
          null,
          "",
          `/agendamento?${paramsConfirmacao.toString()}`
        );
        metaPixelTracker.rastrearPageView();
      }
    } catch (erro: any) {
      setErroEnvio(
        erro?.message || "Não foi possível concluir o agendamento. Tente outro horário."
      );
    } finally {
      setEnviando(false);
    }
  };

  // TELA DE CONFIRMAÇÃO DE ALTO IMPACTO
  if (confirmacao) {
    const urlAutoatendimento = confirmacao.tokenSeguro
      ? `/agendamento/consultar?protocolo=${encodeURIComponent(
          confirmacao.codigoProtocolo
        )}&token=${encodeURIComponent(confirmacao.tokenSeguro)}`
      : "/agendamento/consultar";

    return (
      <div className="max-w-2xl mx-auto bg-white/90 dark:bg-[#0b1021]/90 backdrop-blur-xl rounded-3xl border border-emerald-300/60 dark:border-emerald-500/30 p-6 sm:p-10 shadow-glass space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 text-xs font-bold border border-emerald-500/30">
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
            Reunião Confirmada
          </span>
          <span className="text-xs font-mono text-slate-500 dark:text-slate-400">
            Protocolo: <strong className="text-slate-900 dark:text-white">{confirmacao.codigoProtocolo}</strong>
          </span>
        </div>

        <div>
          <h2 className="text-2xl sm:text-3xl font-heading font-extrabold text-slate-900 dark:text-white">
            Tudo pronto, {clienteNome.split(" ")[0]}!
          </h2>
          <p className="text-sm text-slate-600 dark:text-slate-300 mt-1">
            Sua reunião de <strong>{confirmacao.servicoNome}</strong> está marcada para{" "}
            <strong>{formatarDataPtBr(confirmacao.dataAgendamento)}</strong> às{" "}
            <strong>
              {confirmacao.horaInicio} – {confirmacao.horaFim}
            </strong>{" "}
            (Horário de Brasília).
          </p>
        </div>

        <div className="flex flex-wrap gap-3">
          {confirmacao.meetLink && (
            <a
              href={confirmacao.meetLink}
              target="_blank"
              rel="noopener noreferrer"
              className="btn-primario btn-md !rounded-xl !px-6 text-xs sm:text-sm font-bold shadow-glow-primary"
            >
              Abrir Sala no Google Meet →
            </a>
          )}
          <a
            href={gerarLinkGoogleAgenda(confirmacao)}
            target="_blank"
            rel="noopener noreferrer"
            className="btn-secundario btn-md !rounded-xl !px-5 text-xs font-bold"
          >
            + Adicionar ao Google Agenda
          </a>
          <button
            type="button"
            onClick={() => baixarIcs(confirmacao)}
            className="btn-secundario btn-md !rounded-xl !px-5 text-xs font-bold"
          >
            Baixar .ICS
          </button>
        </div>

        <div className="p-4 rounded-2xl bg-slate-50 dark:bg-white/[0.03] border border-slate-200 dark:border-white/10 text-xs text-slate-600 dark:text-slate-300 space-y-2">
          <p className="font-semibold text-slate-900 dark:text-white">
            Precisa remarcar ou cancelar depois?
          </p>
          <p>
            Guarde seu protocolo (<strong>{confirmacao.codigoProtocolo}</strong>) ou acesse diretamente{" "}
            <Link href={urlAutoatendimento} className="text-indigo-600 dark:text-indigo-400 underline font-semibold">
              seu portal de autoatendimento
            </Link>
            .
          </p>
        </div>

        <div className="flex justify-between items-center pt-2">
          <Link href="/servicos" className="text-xs font-semibold text-slate-500 hover:text-slate-900 dark:hover:text-white">
            ← Explorar outros serviços
          </Link>
          <button
            type="button"
            onClick={() => {
              setConfirmacao(null);
              setEtapa(1);
              setHoraSelecionada("");
            }}
            className="text-xs font-semibold text-indigo-600 dark:text-indigo-400 hover:underline"
          >
            Agendar outra reunião
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      {/* Barra de Progresso + Selo de Confiança */}
      <div className="bg-white/85 dark:bg-[#0b1021]/85 backdrop-blur-xl rounded-2xl border border-slate-200 dark:border-white/10 p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 shadow-glass">
        <div className="flex items-center gap-2 sm:gap-4 text-xs font-semibold">
          {[
            { num: 1, label: "1. Serviço" },
            { num: 2, label: "2. Data e Horário" },
            { num: 3, label: "3. Seus Dados & Meet" },
          ].map((passo) => {
            const ativo = etapa === passo.num;
            const concluido = etapa > passo.num;
            return (
              <button
                key={passo.num}
                type="button"
                disabled={passo.num === 2 && !servicoSelecionado || passo.num === 3 && (!servicoSelecionado || !horaSelecionada)}
                onClick={() => setEtapa(passo.num as 1 | 2 | 3)}
                className={`px-3 py-1.5 rounded-xl transition-all disabled:opacity-40 ${
                  ativo
                    ? "bg-indigo-600 text-white shadow-sm"
                    : concluido
                    ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30"
                    : "text-slate-500 dark:text-slate-400"
                }`}
              >
                {passo.label}
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-3 text-[11px] text-slate-500 dark:text-slate-400">
          <span>Diagnóstico gratuito • Link Google Meet na hora</span>
          <Link
            href="/agendamento/consultar"
            className="text-indigo-600 dark:text-indigo-400 font-semibold hover:underline whitespace-nowrap"
          >
            Já agendei →
          </Link>
        </div>
      </div>

      {/* ETAPA 1: ESCOLHA DO SERVIÇO COM PROPOSTA DE VALOR */}
      {etapa === 1 && (
        <div className="space-y-4">
          {carregandoServicos ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {[1, 2, 3, 4].map((i) => (
                <div
                  key={i}
                  className="h-48 rounded-3xl bg-slate-200/60 dark:bg-white/[0.04] animate-pulse"
                />
              ))}
            </div>
          ) : erroServicos || servicos.length === 0 ? (
            <div className="p-8 rounded-3xl bg-white/90 dark:bg-[#0b1021]/90 border border-slate-200 dark:border-white/10 text-center space-y-4">
              <p className="text-sm text-slate-600 dark:text-slate-300">
                {erroServicos || "Nenhum serviço disponível para agendamento no momento."}
              </p>
              <button
                type="button"
                onClick={carregarServicosClient}
                className="btn-primario btn-md !rounded-xl !px-6 text-xs font-bold"
              >
                Tentar novamente
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {servicos.map((srv) => {
                const selecionado = servicoSelecionado?.id === srv.id;
                return (
                  <div
                    key={srv.id}
                    onClick={() => {
                      setServicoSelecionado(srv);
                      setRespostasBriefing({});
                      setEtapa(2);
                    }}
                    className={`cursor-pointer group bg-white/90 dark:bg-[#0b1021]/90 backdrop-blur-xl rounded-3xl border p-6 transition-all shadow-glass hover:border-indigo-500/60 hover:-translate-y-0.5 flex flex-col justify-between gap-4 ${
                      selecionado
                        ? "border-indigo-500 ring-2 ring-indigo-500/30"
                        : "border-slate-200 dark:border-white/10"
                    }`}
                  >
                    <div className="space-y-3">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[11px] font-mono uppercase tracking-wider px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-white/[0.05] text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-white/10">
                          {srv.categoriaBadge || "Solução Intervia"}
                        </span>
                        <div className="flex items-center gap-2">
                          {srv.destaqueConversao && (
                            <span className="text-[10px] font-bold px-2.5 py-0.5 rounded-full bg-amber-400/20 text-amber-700 dark:text-amber-300 border border-amber-400/30">
                              {srv.destaqueConversao}
                            </span>
                          )}
                          <span className="text-xs font-bold text-indigo-600 dark:text-indigo-400">
                            {srv.duracaoMinutos} min
                          </span>
                        </div>
                      </div>

                      <div>
                        <h2 className="text-lg font-heading font-bold text-slate-900 dark:text-white group-hover:text-indigo-600 dark:group-hover:text-indigo-300 transition-colors">
                          {srv.nome}
                        </h2>
                        <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 line-clamp-2">
                          {srv.descricaoCurta || srv.titulo}
                        </p>
                      </div>

                      {srv.entregaveisReuniao && srv.entregaveisReuniao.length > 0 && (
                        <ul className="space-y-1 pt-1">
                          {srv.entregaveisReuniao.slice(0, 2).map((item, idx) => (
                            <li
                              key={idx}
                              className="text-xs text-slate-600 dark:text-slate-300 flex items-start gap-1.5"
                            >
                              <span className="text-emerald-500 font-bold">✓</span>
                              <span>{item}</span>
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>

                    <div className="pt-3 border-t border-slate-200/80 dark:border-white/10 flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-slate-700 dark:text-slate-200">
                        {srv.faixaInvestimentoTexto || "Sob medida"}
                      </span>
                      <span className="text-xs font-bold text-indigo-600 dark:text-indigo-400 group-hover:translate-x-0.5 transition-transform">
                        Ver horários →
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* ETAPA 2: CALENDÁRIO VISUAL + HORÁRIOS */}
      {etapa === 2 && servicoSelecionado && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Resumo do Serviço + Calendário Mensal */}
          <div className="lg:col-span-7 bg-white/90 dark:bg-[#0b1021]/90 backdrop-blur-xl rounded-3xl border border-slate-200 dark:border-white/10 p-6 shadow-glass space-y-5">
            <div className="flex items-start justify-between gap-3 pb-4 border-b border-slate-200 dark:border-white/10">
              <div>
                <span className="text-[11px] font-semibold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
                  {servicoSelecionado.tipoReuniao || "Consultoria Online"} • {servicoSelecionado.duracaoMinutos} min
                </span>
                <h2 className="text-xl font-heading font-bold text-slate-900 dark:text-white mt-0.5">
                  {servicoSelecionado.nome}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setEtapa(1)}
                className="text-xs font-semibold text-slate-500 hover:text-indigo-600 dark:hover:text-indigo-300 whitespace-nowrap"
              >
                Trocar serviço
              </button>
            </div>

            {/* Navegação do Mês */}
            <div className="flex items-center justify-between">
              <button
                type="button"
                onClick={() => mudarMes(-1)}
                className="px-3 py-1.5 rounded-xl border border-slate-200 dark:border-white/15 text-xs font-bold hover:bg-slate-100 dark:hover:bg-white/[0.06]"
              >
                ← Anterior
              </button>
              <span className="text-sm font-heading font-bold text-slate-900 dark:text-white">
                {NOMES_MESES[Number(mesAtual.split("-")[1]) - 1]} {mesAtual.split("-")[0]}
              </span>
              <button
                type="button"
                onClick={() => mudarMes(1)}
                className="px-3 py-1.5 rounded-xl border border-slate-200 dark:border-white/15 text-xs font-bold hover:bg-slate-100 dark:hover:bg-white/[0.06]"
              >
                Próximo →
              </button>
            </div>

            {/* Grade do Mês */}
            <div className="grid grid-cols-7 gap-1.5 text-center">
              {DIAS_SEMANA.map((d) => (
                <div
                  key={d}
                  className="text-[11px] font-bold text-slate-400 uppercase py-1"
                >
                  {d}
                </div>
              ))}
              {diasGradeMes.map((cel, idx) => {
                if (cel.vazio) {
                  return <div key={`v-${idx}`} className="h-10" />;
                }
                const selecionado = cel.data === dataSelecionada;
                return (
                  <button
                    key={cel.data}
                    type="button"
                    disabled={!cel.disponivel}
                    onClick={() => cel.data && setDataSelecionada(cel.data)}
                    className={`h-10 rounded-xl text-xs font-bold transition-all ${
                      selecionado
                        ? "bg-indigo-600 text-white shadow-md scale-[1.03]"
                        : cel.disponivel
                        ? "bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border border-emerald-500/25 hover:bg-emerald-500/20"
                        : "text-slate-300 dark:text-slate-600 cursor-not-allowed"
                    }`}
                  >
                    {cel.dia}
                  </button>
                );
              })}
            </div>

            <p className="text-[11px] text-slate-500 dark:text-slate-400 flex items-center justify-between">
              <span>Fuso: {fusoHorario} (Brasília)</span>
              <span>
                {googleSincronizado
                  ? "● Tempo real com Google Agenda"
                  : "● Agenda oficial Intervia"}
              </span>
            </p>
          </div>

          {/* Horários do Dia Selecionado */}
          <div className="lg:col-span-5 bg-white/90 dark:bg-[#0b1021]/90 backdrop-blur-xl rounded-3xl border border-slate-200 dark:border-white/10 p-6 shadow-glass flex flex-col justify-between gap-5">
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-base font-heading font-bold text-slate-900 dark:text-white">
                  Horários em {formatarDataPtBr(dataSelecionada)}
                </h3>
                <span className="text-xs font-semibold text-emerald-600 dark:text-emerald-400">
                  {slotsDisponiveis.length} livres
                </span>
              </div>

              {carregandoSlots ? (
                <div className="grid grid-cols-3 gap-2">
                  {[1, 2, 3, 4, 5, 6].map((i) => (
                    <div
                      key={i}
                      className="h-10 rounded-xl bg-slate-200/60 dark:bg-white/[0.04] animate-pulse"
                    />
                  ))}
                </div>
              ) : slotsDisponiveis.length === 0 ? (
                <div className="p-4 rounded-2xl bg-amber-50 dark:bg-amber-500/10 border border-amber-200 dark:border-amber-500/25 text-xs text-amber-800 dark:text-amber-200 space-y-2">
                  <p>{mensagemAgenda || "Sem horários livres nesta data."}</p>
                  <p>Selecione outro dia em destaque no calendário ao lado.</p>
                </div>
              ) : (
                <div className="space-y-4 max-h-[340px] overflow-y-auto pr-1">
                  {slotsManha.length > 0 && (
                    <div>
                      <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-2">
                        Manhã
                      </p>
                      <div className="grid grid-cols-3 gap-2">
                        {slotsManha.map((s) => (
                          <button
                            key={s.hora}
                            type="button"
                            onClick={() => setHoraSelecionada(s.hora)}
                            className={`py-2.5 rounded-xl text-xs font-bold border transition-all ${
                              horaSelecionada === s.hora
                                ? "bg-indigo-600 text-white border-indigo-600 shadow-sm"
                                : "bg-slate-50 dark:bg-white/[0.03] border-slate-200 dark:border-white/15 text-slate-700 dark:text-slate-200 hover:border-indigo-400"
                            }`}
                          >
                            {s.hora}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  {slotsTarde.length > 0 && (
                    <div>
                      <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-2">
                        Tarde
                      </p>
                      <div className="grid grid-cols-3 gap-2">
                        {slotsTarde.map((s) => (
                          <button
                            key={s.hora}
                            type="button"
                            onClick={() => setHoraSelecionada(s.hora)}
                            className={`py-2.5 rounded-xl text-xs font-bold border transition-all ${
                              horaSelecionada === s.hora
                                ? "bg-indigo-600 text-white border-indigo-600 shadow-sm"
                                : "bg-slate-50 dark:bg-white/[0.03] border-slate-200 dark:border-white/15 text-slate-700 dark:text-slate-200 hover:border-indigo-400"
                            }`}
                          >
                            {s.hora}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>

            <div className="space-y-3 pt-3 border-t border-slate-200 dark:border-white/10">
              <button
                type="button"
                disabled={!horaSelecionada}
                onClick={() => setEtapa(3)}
                className="w-full btn-primario btn-md !rounded-xl text-xs font-bold disabled:opacity-40"
              >
                {horaSelecionada
                  ? `Continuar com ${horaSelecionada} →`
                  : "Selecione um horário para continuar"}
              </button>

              <a
                href="https://wa.me/5566984130316"
                target="_blank"
                rel="noopener noreferrer"
                className="block text-center text-[11px] font-semibold text-emerald-600 dark:text-emerald-400 hover:underline"
              >
                Precisa de atendimento urgente? Chamar no WhatsApp →
              </a>
            </div>
          </div>
        </div>
      )}

      {/* ETAPA 3: DADOS + BRIEFING RÁPIDO + CONFIRMAÇÃO */}
      {etapa === 3 && servicoSelecionado && (
        <form
          onSubmit={enviarAgendamento}
          className="grid grid-cols-1 lg:grid-cols-12 gap-6"
        >
          <div className="lg:col-span-7 bg-white/90 dark:bg-[#0b1021]/90 backdrop-blur-xl rounded-3xl border border-slate-200 dark:border-white/10 p-6 sm:p-8 shadow-glass space-y-5">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-heading font-bold text-slate-900 dark:text-white">
                Seus Dados para o Convite Google Meet
              </h2>
              <button
                type="button"
                onClick={() => setEtapa(2)}
                className="text-xs font-semibold text-indigo-600 dark:text-indigo-400 hover:underline"
              >
                ← Alterar horário
              </button>
            </div>

            {/* Campo Honeypot Anti-Bot */}
            <input
              type="text"
              name="website_empresa"
              value={honeypot}
              onChange={(e) => setHoneypot(e.target.value)}
              tabIndex={-1}
              autoComplete="off"
              aria-hidden="true"
              className="hidden"
            />

            {/* Modalidade: Google Meet ou Presencial no Vale do Araguaia */}
            <div className="space-y-1.5">
              <p className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                Formato da Reunião
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => setModalidade("meet")}
                  className={`px-3.5 py-2.5 rounded-xl text-xs font-bold border text-left transition-all ${
                    modalidade === "meet"
                      ? "bg-indigo-600 text-white border-indigo-600"
                      : "bg-slate-50 dark:bg-white/[0.03] border-slate-200 dark:border-white/15 text-slate-700 dark:text-slate-300"
                  }`}
                >
                  🎥 Online via Google Meet
                </button>
                <button
                  type="button"
                  onClick={() => setModalidade("presencial")}
                  className={`px-3.5 py-2.5 rounded-xl text-xs font-bold border text-left transition-all ${
                    modalidade === "presencial"
                      ? "bg-indigo-600 text-white border-indigo-600"
                      : "bg-slate-50 dark:bg-white/[0.03] border-slate-200 dark:border-white/15 text-slate-700 dark:text-slate-300"
                  }`}
                >
                  📍 Presencial (Barra do Garças / Região)
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
                  Nome Completo *
                </label>
                <input
                  type="text"
                  required
                  value={clienteNome}
                  onChange={(e) => setClienteNome(e.target.value)}
                  placeholder="Seu nome"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-white/[0.04] border border-slate-200 dark:border-white/15 text-sm text-slate-900 dark:text-white"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
                  WhatsApp / Telefone *
                </label>
                <input
                  type="tel"
                  required
                  value={clienteTelefone}
                  onChange={(e) =>
                    setClienteTelefone(formatarTelefoneMask(e.target.value))
                  }
                  placeholder="(66) 99999-9999"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-white/[0.04] border border-slate-200 dark:border-white/15 text-sm text-slate-900 dark:text-white"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
                  E-mail (para receber o Meet) *
                </label>
                <input
                  type="email"
                  required
                  value={clienteEmail}
                  onChange={(e) => setClienteEmail(e.target.value)}
                  placeholder="voce@empresa.com.br"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-white/[0.04] border border-slate-200 dark:border-white/15 text-sm text-slate-900 dark:text-white"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
                  Empresa (opcional)
                </label>
                <input
                  type="text"
                  value={clienteEmpresa}
                  onChange={(e) => setClienteEmpresa(e.target.value)}
                  placeholder="Nome da sua empresa"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-white/[0.04] border border-slate-200 dark:border-white/15 text-sm text-slate-900 dark:text-white"
                />
              </div>
            </div>

            {/* Perguntas Rápidas de Briefing por Serviço (Chips) */}
            {servicoSelecionado.perguntasBriefing &&
              servicoSelecionado.perguntasBriefing.length > 0 && (
                <div className="space-y-3 pt-2 border-t border-slate-200 dark:border-white/10">
                  <p className="text-xs font-bold text-slate-700 dark:text-slate-200">
                    Para prepararmos sua reunião (opcional — 1 clique):
                  </p>
                  {servicoSelecionado.perguntasBriefing.map((q) => (
                    <div key={q.chave} className="space-y-1.5">
                      <p className="text-xs text-slate-600 dark:text-slate-300">
                        {q.pergunta}
                      </p>
                      <div className="flex flex-wrap gap-2">
                        {q.opcoes.map((op) => {
                          const marcada = respostasBriefing[q.chave] === op;
                          return (
                            <button
                              key={op}
                              type="button"
                              onClick={() =>
                                setRespostasBriefing((prev) => ({
                                  ...prev,
                                  [q.chave]: marcada ? "" : op,
                                }))
                              }
                              className={`px-3 py-1 rounded-full text-[11px] font-semibold border transition-all ${
                                marcada
                                  ? "bg-indigo-600 text-white border-indigo-600"
                                  : "bg-slate-50 dark:bg-white/[0.03] border-slate-200 dark:border-white/15 text-slate-600 dark:text-slate-300 hover:border-indigo-400"
                              }`}
                            >
                              {op}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  ))}
                </div>
              )}

            <div>
              <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
                Contexto adicional (opcional)
              </label>
              <textarea
                rows={2}
                value={observacoes}
                onChange={(e) => setObservacoes(e.target.value)}
                placeholder="Conte brevemente seu objetivo para aproveitarmos melhor a reunião..."
                className="w-full px-3.5 py-2 rounded-xl bg-slate-50 dark:bg-white/[0.04] border border-slate-200 dark:border-white/15 text-sm text-slate-900 dark:text-white"
              />
            </div>

            <label className="flex items-start gap-2.5 text-xs text-slate-600 dark:text-slate-300 cursor-pointer">
              <input
                type="checkbox"
                required
                checked={consentimentoLgpd}
                onChange={(e) => setConsentimentoLgpd(e.target.checked)}
                className="mt-0.5 rounded border-slate-300 text-indigo-600"
              />
              <span>
                Concordo com o tratamento dos meus dados para confirmação da reunião e envio do link Google Meet, conforme a{" "}
                <Link href="/politica-de-privacidade" className="text-indigo-600 dark:text-indigo-400 underline">
                  Política de Privacidade (LGPD)
                </Link>
                .
              </span>
            </label>

            {erroEnvio && (
              <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-500/10 border border-rose-200 dark:border-rose-500/30 text-xs text-rose-700 dark:text-rose-300">
                {erroEnvio}
              </div>
            )}

            <button
              type="submit"
              disabled={enviando || !consentimentoLgpd}
              className="w-full btn-primario btn-lg !rounded-2xl text-sm font-extrabold shadow-glow-primary disabled:opacity-50"
            >
              {enviando
                ? "Confirmando e gerando sala Google Meet..."
                : "Confirmar Agendamento & Gerar Google Meet →"}
            </button>
          </div>

          {/* Resumo lateral de Confiança */}
          <aside className="lg:col-span-5 bg-white/90 dark:bg-[#0b1021]/90 backdrop-blur-xl rounded-3xl border border-slate-200 dark:border-white/10 p-6 shadow-glass space-y-5 h-fit">
            <div>
              <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-600 dark:text-emerald-400">
                Resumo da sua Reunião
              </span>
              <h3 className="text-lg font-heading font-bold text-slate-900 dark:text-white mt-1">
                {servicoSelecionado.nome}
              </h3>
              <p className="text-xs text-slate-600 dark:text-slate-300 mt-2">
                📅 <strong>{formatarDataPtBr(dataSelecionada)}</strong> às{" "}
                <strong>{horaSelecionada}</strong> ({servicoSelecionado.duracaoMinutos} min • Brasília)
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                🎥 Sala exclusiva no <strong>Google Meet</strong>
              </p>
            </div>

            {servicoSelecionado.entregaveisReuniao &&
              servicoSelecionado.entregaveisReuniao.length > 0 && (
                <div className="pt-4 border-t border-slate-200 dark:border-white/10 space-y-2">
                  <p className="text-xs font-bold text-slate-900 dark:text-white">
                    O que você leva desta conversa:
                  </p>
                  <ul className="space-y-1.5">
                    {servicoSelecionado.entregaveisReuniao.map((item, idx) => (
                      <li
                        key={idx}
                        className="text-xs text-slate-600 dark:text-slate-300 flex items-start gap-2"
                      >
                        <span className="text-emerald-500 font-bold">✓</span>
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
          </aside>
        </form>
      )}
    </div>
  );
}
