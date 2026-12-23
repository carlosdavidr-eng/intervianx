"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import AdminLayout from "@/componentes/AdminLayout";
import ListaAdmin from "@/componentes/admin/ListaAdmin";
import AdminFormScreen from "@/componentes/admin/AdminFormScreen";
import Badge from "@/componentes/ui/badge";
import Botao from "@/componentes/ui/botao";
import Modal from "@/componentes/ui/modal";
import { IconePin } from "@/componentes/ui/IconesModernos";
import { obterUrlApi } from "@/lib/api";

interface AreaCobertura {
  id: number;
  cidade: string;
  uf: string;
  bairro: string;
  cepInicio: string;
  cepFim: string;
  statusViabilidade: "disponivel" | "em_expansao" | "sob_consulta_b2b";
  velocidadeMaximaMbps: number;
  tecnologia: string;
  ativo: boolean;
}

const FORM_INICIAL = {
  cidade: "Barra do Garças",
  uf: "MT",
  bairro: "",
  cepInicio: "",
  cepFim: "",
  statusViabilidade: "disponivel" as "disponivel" | "em_expansao" | "sob_consulta_b2b",
  velocidadeMaximaMbps: 1000,
  tecnologia: "FTTH",
};

const LABELS_STATUS: Record<string, { texto: string; variante: "sucesso" | "aviso" | "info" }> = {
  disponivel: { texto: "Disponível", variante: "sucesso" },
  em_expansao: { texto: "Em Expansão", variante: "aviso" },
  sob_consulta_b2b: { texto: "Sob Consulta B2B", variante: "info" },
};

export default function AdminCoberturaPage() {
  const [areas, setAreas] = useState<AreaCobertura[]>([]);
  const [carregando, setCarregando] = useState(true);
  const [erroLista, setErroLista] = useState("");
  const [busca, setBusca] = useState("");

  const [modalFormAberto, setModalFormAberto] = useState(false);
  const [editandoId, setEditandoId] = useState<number | null>(null);
  const [form, setForm] = useState(FORM_INICIAL);
  const [salvando, setSalvando] = useState(false);

  const [excluindo, setExcluindo] = useState<AreaCobertura | null>(null);
  const [excluindoRegistro, setExcluindoRegistro] = useState(false);
  const [feedback, setFeedback] = useState<{ tipo: "sucesso" | "erro"; texto: string } | null>(null);

  function obterHeadersAuth(): HeadersInit {
    const token =
      typeof window !== "undefined" ? localStorage.getItem("token") || localStorage.getItem("admin_token") || "" : "";
    return {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    };
  }

  const mostrarFeedback = useCallback((tipo: "sucesso" | "erro", texto: string) => {
    setFeedback({ tipo, texto });
    setTimeout(() => {
      setFeedback((atual) => (atual?.texto === texto ? null : atual));
    }, 4500);
  }, []);

  const carregarAreas = useCallback(async () => {
    setCarregando(true);
    setErroLista("");
    try {
      const res = await fetch(`${obterUrlApi()}/admin/cobertura`, { headers: obterHeadersAuth() });
      const json = await res.json();
      if (res.ok && json?.sucesso && Array.isArray(json.dados)) {
        setAreas(json.dados);
      } else {
        setErroLista(json?.erro?.mensagem || "Erro ao carregar áreas de cobertura.");
      }
    } catch {
      setErroLista("Falha de conexão ao buscar áreas de cobertura.");
    } finally {
      setCarregando(false);
    }
  }, []);

  useEffect(() => {
    carregarAreas();
  }, [carregarAreas]);

  const areasFiltradas = useMemo(() => {
    if (!busca.trim()) return areas;
    const t = busca.toLowerCase();
    return areas.filter(
      (a) =>
        a.bairro.toLowerCase().includes(t) ||
        a.cidade.toLowerCase().includes(t) ||
        a.cepInicio.includes(t) ||
        a.cepFim.includes(t)
    );
  }, [areas, busca]);

  function abrirModalNovo() {
    setEditandoId(null);
    setForm(FORM_INICIAL);
    setModalFormAberto(true);
  }

  function abrirModalEditar(area: AreaCobertura) {
    setEditandoId(area.id);
    setForm({
      cidade: area.cidade,
      uf: area.uf,
      bairro: area.bairro,
      cepInicio: area.cepInicio,
      cepFim: area.cepFim,
      statusViabilidade: area.statusViabilidade,
      velocidadeMaximaMbps: area.velocidadeMaximaMbps,
      tecnologia: area.tecnologia,
    });
    setModalFormAberto(true);
  }

  async function handleSalvar(e: React.FormEvent) {
    e.preventDefault();
    setSalvando(true);
    try {
      const url = editandoId
        ? `${obterUrlApi()}/admin/cobertura/${editandoId}`
        : `${obterUrlApi()}/admin/cobertura`;
      const res = await fetch(url, {
        method: editandoId ? "PUT" : "POST",
        headers: obterHeadersAuth(),
        body: JSON.stringify(form),
      });
      const json = await res.json();
      if (res.ok && json?.sucesso) {
        mostrarFeedback("sucesso", editandoId ? "Área de cobertura atualizada." : "Área de cobertura cadastrada.");
        setModalFormAberto(false);
        setEditandoId(null);
        setForm(FORM_INICIAL);
        await carregarAreas();
      } else {
        mostrarFeedback("erro", json?.erro?.mensagem || "Erro ao salvar área de cobertura.");
      }
    } catch {
      mostrarFeedback("erro", "Falha de conexão ao salvar área de cobertura.");
    } finally {
      setSalvando(false);
    }
  }

  async function confirmarExclusao() {
    if (!excluindo) return;
    setExcluindoRegistro(true);
    try {
      const res = await fetch(`${obterUrlApi()}/admin/cobertura/${excluindo.id}`, {
        method: "DELETE",
        headers: obterHeadersAuth(),
      });
      if (res.ok) {
        mostrarFeedback("sucesso", `Área "${excluindo.bairro}" removida com sucesso.`);
        setExcluindo(null);
        await carregarAreas();
      } else {
        mostrarFeedback("erro", "Erro ao excluir área de cobertura.");
      }
    } catch {
      mostrarFeedback("erro", "Falha de conexão ao excluir área.");
    } finally {
      setExcluindoRegistro(false);
    }
  }

  return (
    <AdminLayout>
      {feedback && (
        <div
          role="status"
          className={`fixed top-5 right-5 z-50 rounded-2xl px-5 py-3.5 text-sm font-semibold shadow-xl border ${
            feedback.tipo === "sucesso"
              ? "bg-emerald-600 text-white border-emerald-500"
              : "bg-[#E40521] text-white border-red-500"
          }`}
        >
          {feedback.texto}
        </div>
      )}

      {!modalFormAberto ? (
        <ListaAdmin
        titulo="Áreas de Cobertura (CEP / Bairros)"
        descricao="Gerencie faixas de CEP atendidas em Barra do Garças - MT, Pontal do Araguaia - MT e Aragarças - GO"
        acao={<Botao onClick={abrirModalNovo}>+ Nova Faixa CEP</Botao>}
        colunas={[
          {
            rotulo: "Bairro / Cidade",
            render: (a) => (
              <div>
                <div className="font-semibold text-slate-900 dark:text-white">{a.bairro}</div>
                <div className="text-xs text-slate-500 dark:text-slate-400">
                  {a.cidade} - {a.uf}
                </div>
              </div>
            ),
          },
          {
            rotulo: "Faixa CEP",
            render: (a) => (
              <span className="font-mono text-xs text-slate-600 dark:text-slate-300">
                {a.cepInicio} — {a.cepFim}
              </span>
            ),
          },
          {
            rotulo: "Status",
            render: (a) => {
              const st = LABELS_STATUS[a.statusViabilidade] || { texto: a.statusViabilidade, variante: "info" as const };
              return <Badge variante={st.variante}>{st.texto}</Badge>;
            },
          },
          {
            rotulo: "Velocidade / Tec.",
            render: (a) => (
              <span className="text-xs font-semibold text-slate-700 dark:text-slate-200">
                {a.velocidadeMaximaMbps} Mbps ({a.tecnologia})
              </span>
            ),
          },
          {
            rotulo: "Ações",
            alinhamento: "direita",
            render: (a) => (
              <div className="flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => abrirModalEditar(a)}
                  className="text-primary-600 dark:text-primary-400 hover:underline font-medium text-sm transition-colors"
                >
                  Editar
                </button>
                <button
                  type="button"
                  onClick={() => setExcluindo(a)}
                  className="text-red-500 hover:text-red-400 font-medium text-sm transition-colors"
                >
                  Excluir
                </button>
              </div>
            ),
          },
        ]}
        itens={areasFiltradas}
        chaveItem={(a) => a.id}
        carregando={carregando}
        erro={erroLista}
        busca={busca}
        placeholderBusca="Buscar por bairro, cidade ou CEP..."
        aoBuscar={setBusca}
        aoTentarNovamente={carregarAreas}
        iconeVazio={<IconePin className="w-12 h-12 text-slate-400" />}
        textoVazio="Nenhuma área de cobertura cadastrada"
        descricaoVazia={'Clique em "+ Nova Faixa CEP" para adicionar a primeira região atendida.'}
        textoVazioBusca="Nenhuma área encontrada"
        descricaoVaziaBusca="Tente buscar com outro bairro ou CEP."
      />
      ) : (
        /* Tela Cheia de Criação / Edição de Cobertura */
        <AdminFormScreen
          titulo={editandoId ? "Editar Área de Cobertura" : "Nova Faixa de CEP / Bairro"}
          badge={editandoId ? `ID #${editandoId}` : "Novo"}
          subtitulo="Configure cidade, bairro, faixa de CEP, viabilidade e velocidade máxima disponível."
          aoVoltar={() => setModalFormAberto(false)}
          larguraMax="max-w-4xl"
        >
            <form onSubmit={handleSalvar} className="space-y-5">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-bold uppercase text-slate-600 dark:text-slate-300 mb-1">
                    Cidade *
                  </label>
                  <input
                    required
                    value={form.cidade}
                    onChange={(e) => setForm({ ...form, cidade: e.target.value })}
                    className="w-full rounded-xl border border-slate-300 dark:border-white/15 bg-white dark:bg-white/[0.03] px-3.5 py-2.5 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold uppercase text-slate-600 dark:text-slate-300 mb-1">
                    UF *
                  </label>
                  <input
                    required
                    maxLength={2}
                    value={form.uf}
                    onChange={(e) => setForm({ ...form, uf: e.target.value.toUpperCase() })}
                    className="w-full rounded-xl border border-slate-300 dark:border-white/15 bg-white dark:bg-white/[0.03] px-3.5 py-2.5 text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold uppercase text-slate-600 dark:text-slate-300 mb-1">
                  Bairro / Região *
                </label>
                <input
                  required
                  value={form.bairro}
                  onChange={(e) => setForm({ ...form, bairro: e.target.value })}
                  placeholder="Ex.: Jardim Ouro Fino"
                  className="w-full rounded-xl border border-slate-300 dark:border-white/15 bg-white dark:bg-white/[0.03] px-3.5 py-2.5 text-sm"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold uppercase text-slate-600 dark:text-slate-300 mb-1">
                    CEP Início *
                  </label>
                  <input
                    required
                    value={form.cepInicio}
                    onChange={(e) => setForm({ ...form, cepInicio: e.target.value })}
                    placeholder="78600000"
                    className="w-full rounded-xl border border-slate-300 dark:border-white/15 bg-white dark:bg-white/[0.03] px-3.5 py-2.5 text-sm font-mono"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold uppercase text-slate-600 dark:text-slate-300 mb-1">
                    CEP Fim *
                  </label>
                  <input
                    required
                    value={form.cepFim}
                    onChange={(e) => setForm({ ...form, cepFim: e.target.value })}
                    placeholder="78600999"
                    className="w-full rounded-xl border border-slate-300 dark:border-white/15 bg-white dark:bg-white/[0.03] px-3.5 py-2.5 text-sm font-mono"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-bold uppercase text-slate-600 dark:text-slate-300 mb-1">
                    Status *
                  </label>
                  <select
                    value={form.statusViabilidade}
                    onChange={(e) => setForm({ ...form, statusViabilidade: e.target.value as any })}
                    className="w-full rounded-xl border border-slate-300 dark:border-white/15 bg-white dark:bg-[#0b1021] px-3 py-2.5 text-sm"
                  >
                    <option value="disponivel">Disponível</option>
                    <option value="em_expansao">Em Expansão</option>
                    <option value="sob_consulta_b2b">Sob Consulta B2B</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold uppercase text-slate-600 dark:text-slate-300 mb-1">
                    Vel. Máx (Mbps)
                  </label>
                  <input
                    type="number"
                    required
                    value={form.velocidadeMaximaMbps}
                    onChange={(e) => setForm({ ...form, velocidadeMaximaMbps: Number(e.target.value) })}
                    className="w-full rounded-xl border border-slate-300 dark:border-white/15 bg-white dark:bg-white/[0.03] px-3 py-2.5 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold uppercase text-slate-600 dark:text-slate-300 mb-1">
                    Tecnologia
                  </label>
                  <input
                    required
                    value={form.tecnologia}
                    onChange={(e) => setForm({ ...form, tecnologia: e.target.value })}
                    placeholder="FTTH"
                    className="w-full rounded-xl border border-slate-300 dark:border-white/15 bg-white dark:bg-white/[0.03] px-3 py-2.5 text-sm"
                  />
                </div>
              </div>

              <div className="flex flex-col-reverse sm:flex-row items-stretch sm:items-center justify-end gap-3 pt-5 border-t border-slate-200 dark:border-white/10">
                <Botao type="button" variante="secundario" onClick={() => setModalFormAberto(false)}>
                  Cancelar
                </Botao>
                <Botao type="submit" carregando={salvando}>
                  {editandoId ? "Salvar Alterações" : "Adicionar Faixa CEP"}
                </Botao>
              </div>
            </form>
        </AdminFormScreen>
      )}

      {/* Modal de Exclusão Padrão */}
      <Modal
        aberto={!!excluindo}
        titulo="Excluir área de cobertura"
        descricao={`Tem certeza que deseja excluir o bairro "${excluindo?.bairro}" (${excluindo?.cidade}-${excluindo?.uf})?`}
        aoFechar={() => setExcluindo(null)}
        aoConfirmar={confirmarExclusao}
        textoConfirmar="Excluir"
        perigo
        carregando={excluindoRegistro}
      />
    </AdminLayout>
  );
}
