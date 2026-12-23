"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import AdminLayout from "@/componentes/AdminLayout";
import CabecalhoPagina from "@/componentes/admin/CabecalhoPagina";
import Badge from "@/componentes/ui/badge";
import Botao from "@/componentes/ui/botao";
import Modal from "@/componentes/ui/modal";
import FormularioClienteModal from "@/componentes/admin/clientes/FormularioClienteModal";
import { requisicaoApi } from "@/lib/api";

export default function ClientesAdminPage() {
  const [clientes, setClientes] = useState<any[]>([]);
  const [kpis, setKpis] = useState<any>(null);
  const [carregando, setCarregando] = useState(true);
  const [busca, setBusca] = useState("");
  const [filtroTipo, setFiltroTipo] = useState("TODOS");
  const [filtroStatusFiscal, setFiltroStatusFiscal] = useState("TODOS");

  const [modalAberto, setModalAberto] = useState(false);
  const [clienteParaEditar, setClienteParaEditar] = useState<any | null>(null);

  const [clienteParaExcluir, setClienteParaExcluir] = useState<any | null>(null);
  const [excluindo, setExcluindo] = useState(false);
  const [sincronizandoId, setSincronizandoId] = useState<number | null>(null);

  const [mensagem, setMensagem] = useState("");
  const [erro, setErro] = useState("");

  const carregarClientes = useCallback(async () => {
    setCarregando(true);
    try {
      let query = `?busca=${encodeURIComponent(busca)}`;
      if (filtroTipo !== "TODOS") query += `&tipoPessoa=${filtroTipo}`;
      if (filtroStatusFiscal === "APTO") query += `&statusFiscal=APTO`;
      if (filtroStatusFiscal === "PENDENTE") query += `&statusFiscal=PENDENTE`;

      const res = await requisicaoApi<any>(`/admin/clientes${query}`);
      if (res.sucesso && res.dados) {
        setClientes(res.dados.itens || []);
        setKpis(res.dados.kpis || null);
      }
    } finally {
      setCarregando(false);
    }
  }, [busca, filtroTipo, filtroStatusFiscal]);

  useEffect(() => {
    carregarClientes();
  }, [carregarClientes]);

  const handleSincronizarReceita = async (cliente: any) => {
    setSincronizandoId(cliente.id);
    setErro("");
    setMensagem("");

    try {
      const res = await requisicaoApi<any>(`/admin/clientes/${cliente.id}/atualizar-receita`, {
        method: "POST",
      });

      if (res.sucesso) {
        setMensagem(res.mensagem || "Dados sincronizados com a Receita Federal!");
        await carregarClientes();
      } else {
        setErro((!res.sucesso && res.erro?.mensagem) || "Falha ao sincronizar com a Receita.");
      }
    } catch (e: any) {
      setErro(e.message || "Erro na conexão com o servidor.");
    } finally {
      setSincronizandoId(null);
    }
  };

  const handleConfirmarExclusao = async () => {
    if (!clienteParaExcluir) return;
    setExcluindo(true);
    setErro("");

    try {
      const res = await requisicaoApi<any>(`/admin/clientes/${clienteParaExcluir.id}`, {
        method: "DELETE",
      });

      if (res.sucesso) {
        setMensagem(res.mensagem || "Cliente excluído/desativado com sucesso.");
        setClienteParaExcluir(null);
        await carregarClientes();
      } else {
        setErro((!res.sucesso && res.erro?.mensagem) || "Erro ao excluir cliente.");
      }
    } finally {
      setExcluindo(false);
    }
  };

  return (
    <AdminLayout>
      <div className="space-y-6">
        <CabecalhoPagina
          titulo="Gestão de Clientes & Tomadores de Serviço"
          descricao="Cadastro inteligente de clientes PJ, PF e Estrangeiros integrado ao Padrão Nacional da NFS-e (Sefin/ADN), busca automática na Receita Federal e enriquecimento de endereço."
          acao={
            <div className="flex flex-wrap gap-2.5">
              <Link href="/admin/nfse">
                <Botao type="button" variante="secundario">
                  📋 Cockpit NFS-e
                </Botao>
              </Link>

              <Link href="/admin/clientes/novo">
                <Botao type="button" variante="secundario">
                  📄 Novo (Tela Cheia)
                </Botao>
              </Link>

              <Botao
                type="button"
                variante="primario"
                onClick={() => {
                  setClienteParaEditar(null);
                  setModalAberto(true);
                }}
              >
                + Novo Cliente / Tomador
              </Botao>
            </div>
          }
        />

        {mensagem && (
          <div className="p-4 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-500/40 text-emerald-800 dark:text-emerald-200 text-sm flex items-center justify-between">
            <span>✅ {mensagem}</span>
            <button onClick={() => setMensagem("")} className="text-xs underline hover:text-emerald-950 dark:hover:text-white">
              Fechar
            </button>
          </div>
        )}

        {erro && (
          <div className="p-4 rounded-xl bg-rose-50 dark:bg-red-950/60 border border-rose-200 dark:border-red-500/40 text-rose-800 dark:text-red-200 text-sm flex items-center justify-between">
            <span>⚠️ {erro}</span>
            <button onClick={() => setErro("")} className="text-xs underline hover:text-rose-950 dark:hover:text-white">
              Fechar
            </button>
          </div>
        )}

        {/* Cards de KPIs Cadastrais & Fiscais */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="p-5 rounded-2xl bg-white dark:bg-slate-900/70 border border-slate-200/80 dark:border-slate-800 shadow-sm">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-400">
              Total de Clientes
            </span>
            <div className="text-lg xl:text-[22px] font-extrabold text-slate-900 dark:text-white mt-1">
              {kpis?.total || 0}{" "}
              <span className="text-xs font-normal text-slate-500 dark:text-slate-400">cadastrados</span>
            </div>
            <span className="text-xs text-cyan-600 dark:text-cyan-400 mt-1 block font-medium">
              {kpis?.pj || 0} PJ • {kpis?.pf || 0} PF • {kpis?.estrangeiro || 0} Exterior
            </span>
          </div>

          <div className="p-5 rounded-2xl bg-white dark:bg-slate-900/70 border border-slate-200/80 dark:border-slate-800 shadow-sm">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-400">
              Aptos para Emissão NFS-e
            </span>
            <div className="text-lg xl:text-[22px] font-extrabold text-emerald-600 dark:text-emerald-400 mt-1">
              {kpis?.aptosNfse || 0}
            </div>
            <span className="text-xs text-slate-500 dark:text-slate-400 mt-1 block">
              Com CNPJ/CPF + CEP + IBGE 7 dígitos
            </span>
          </div>

          <div className="p-5 rounded-2xl bg-white dark:bg-slate-900/70 border border-slate-200/80 dark:border-slate-800 shadow-sm">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-400">
              Pendentes de Regularização
            </span>
            <div className="text-lg xl:text-[22px] font-extrabold text-amber-600 dark:text-amber-400 mt-1">
              {kpis?.pendentesNfse || 0}
            </div>
            <span className="text-xs text-amber-700 dark:text-amber-300/80 mt-1 block">
              Necessitam de dados para emitir DPS
            </span>
          </div>

          <div className="p-5 rounded-2xl bg-white dark:bg-slate-900/70 border border-slate-200/80 dark:border-slate-800 shadow-sm">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-400">
              Automação Governamental
            </span>
            <div className="text-lg xl:text-[22px] font-extrabold text-cyan-600 dark:text-cyan-400 mt-1">
              Ativa 🟢
            </div>
            <span className="text-xs text-slate-500 dark:text-slate-400 mt-1 block">
              BrasilAPI × CNPJ.ws × ReceitaWS
            </span>
          </div>
        </div>

        {/* Barra de Filtros e Pesquisa */}
        <div className="p-4 rounded-2xl bg-white dark:bg-slate-900/70 border border-slate-200/80 dark:border-slate-800 shadow-sm flex flex-col md:flex-row gap-3 items-stretch md:items-center justify-between">
          <div className="flex flex-wrap gap-2">
            {[
              { id: "TODOS", label: "Todos" },
              { id: "PJ", label: "PJ (Empresas)" },
              { id: "PF", label: "PF (Pessoa Física)" },
              { id: "ESTRANGEIRO", label: "Exterior" },
            ].map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => setFiltroTipo(f.id)}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all ${
                  filtroTipo === f.id
                    ? "bg-primary-600 text-white shadow-sm shadow-primary-500/30"
                    : "bg-slate-100 hover:bg-slate-200 text-slate-700 dark:bg-white/5 dark:text-slate-300 dark:hover:text-white dark:hover:bg-white/10 border border-slate-200/80 dark:border-white/10"
                }`}
              >
                {f.label}
              </button>
            ))}

            <div className="h-6 w-px bg-slate-200 dark:border-white/10 mx-1 hidden sm:block" />

            {[
              { id: "TODOS", label: "Todos Status" },
              { id: "APTO", label: "Apto NFS-e" },
              { id: "PENDENTE", label: "Incompleto" },
            ].map((s) => (
              <button
                key={s.id}
                type="button"
                onClick={() => setFiltroStatusFiscal(s.id)}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all ${
                  filtroStatusFiscal === s.id
                    ? "bg-emerald-600 text-white shadow-sm shadow-emerald-500/30"
                    : "bg-slate-100 hover:bg-slate-200 text-slate-700 dark:bg-white/5 dark:text-slate-300 dark:hover:text-white dark:hover:bg-white/10 border border-slate-200/80 dark:border-white/10"
                }`}
              >
                {s.label}
              </button>
            ))}
          </div>

          <div className="flex gap-2">
            <input
              type="text"
              value={busca}
              onChange={(e) => setBusca(e.target.value)}
              placeholder="Buscar razão social, CNPJ, e-mail, cidade..."
              className="w-full md:w-80 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700/80 rounded-xl px-3.5 py-2 text-xs text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:border-primary-500 focus:ring-2 focus:ring-primary-500/20 transition-all"
            />
          </div>
        </div>

        {/* Tabela de Clientes */}
        <div className="rounded-2xl bg-white dark:bg-slate-900/70 border border-slate-200/80 dark:border-slate-800 shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50/90 dark:bg-slate-950/60 text-[11px] uppercase tracking-wider text-slate-600 dark:text-slate-400">
                  <th className="py-3.5 px-4">Cliente / Tomador</th>
                  <th className="py-3.5 px-4">Documento & Situação Receita</th>
                  <th className="py-3.5 px-4">Localização & IBGE</th>
                  <th className="py-3.5 px-4">Contatos</th>
                  <th className="py-3.5 px-4">Status Fiscal NFS-e</th>
                  <th className="py-3.5 px-4 text-right">Ações Rápidas</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70 text-xs">
                {carregando ? (
                  <tr>
                    <td colSpan={6} className="py-10 text-center text-slate-500 dark:text-slate-400">
                      Carregando clientes e dados tributários...
                    </td>
                  </tr>
                ) : clientes.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-12 text-center space-y-3">
                      <p className="text-slate-500 dark:text-slate-400 text-sm">Nenhum cliente encontrado com os filtros aplicados.</p>
                      <Botao
                        type="button"
                        variante="primario"
                        tamanho="sm"
                        onClick={() => {
                          setClienteParaEditar(null);
                          setModalAberto(true);
                        }}
                      >
                        + Cadastrar Primeiro Cliente
                      </Botao>
                    </td>
                  </tr>
                ) : (
                  clientes.map((c) => (
                    <tr key={c.id} className="hover:bg-slate-50/80 dark:hover:bg-slate-800/30 transition-colors">
                      <td className="py-3.5 px-4">
                        <div className="font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                          <span>{c.tipoPessoa === "PJ" ? "🏢" : c.tipoPessoa === "PF" ? "👤" : "🌍"}</span>
                          <span>{c.razaoSocial}</span>
                        </div>
                        {c.nomeFantasia && c.nomeFantasia !== c.razaoSocial && (
                          <div className="text-[11px] text-slate-500 dark:text-slate-400">{c.nomeFantasia}</div>
                        )}
                        {c.cnaePrincipalCodigo && (
                          <div className="text-[10px] text-slate-500 dark:text-slate-400 font-mono">
                            CNAE {c.cnaePrincipalCodigo}
                          </div>
                        )}
                      </td>

                      <td className="py-3.5 px-4">
                        <div className="font-mono text-cyan-600 dark:text-cyan-300 font-semibold">
                          {c.documentoFormatado || c.documento}
                        </div>
                        <div className="mt-1">
                          {c.situacaoCadastral === "ATIVA" ? (
                            <span className="px-1.5 py-0.5 rounded bg-emerald-50 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-400 text-[10px] font-bold border border-emerald-200 dark:border-emerald-500/30">
                              ATIVA NA RECEITA
                            </span>
                          ) : c.situacaoCadastral === "INAPTA" || c.situacaoCadastral === "BAIXADA" ? (
                            <span className="px-1.5 py-0.5 rounded bg-rose-50 text-rose-800 dark:bg-red-950 dark:text-red-300 text-[10px] font-bold border border-rose-200 dark:border-red-500/30">
                              ⚠️ {c.situacaoCadastral}
                            </span>
                          ) : (
                            <span className="text-[10px] text-slate-500 dark:text-slate-400">
                              {c.tipoPessoa === "PJ" ? "Não verificado" : "PF / Exterior"}
                            </span>
                          )}
                        </div>
                      </td>

                      <td className="py-3.5 px-4">
                        {c.tipoPessoa !== "ESTRANGEIRO" ? (
                          <>
                            <div className="text-slate-800 dark:text-slate-200 font-medium">
                              {c.nomeMunicipio || "—"}/{c.uf || "—"}
                            </div>
                            <div className="text-[10px] text-slate-500 dark:text-slate-400 font-mono">
                              IBGE: {c.codigoMunicipioIbge || "Pendente"} • CEP: {c.cep || "—"}
                            </div>
                          </>
                        ) : (
                          <>
                            <div className="text-slate-800 dark:text-slate-200 font-medium">{c.nomePais} (BACEN {c.codigoPaisBacen})</div>
                            <div className="text-[10px] text-slate-500 dark:text-slate-400">{c.cidadeExterior || "Exterior"}</div>
                          </>
                        )}
                      </td>

                      <td className="py-3.5 px-4">
                        <div className="text-slate-700 dark:text-slate-300">{c.emailFiscal || c.email || "Sem e-mail"}</div>
                        {c.celularWhatsapp ? (
                          <a
                            href={`https://wa.me/55${c.celularWhatsapp.replace(/\D/g, "")}`}
                            target="_blank"
                            rel="noreferrer"
                            className="text-[11px] text-emerald-600 dark:text-emerald-400 font-medium hover:underline flex items-center gap-1 mt-0.5"
                          >
                            <span>💬</span> {c.celularWhatsapp}
                          </a>
                        ) : c.telefone ? (
                          <div className="text-[11px] text-slate-500 dark:text-slate-400">{c.telefone}</div>
                        ) : null}
                      </td>

                      <td className="py-3.5 px-4">
                        {c.statusFiscalCompleto ? (
                          <Badge variante="sucesso">PRONTO P/ NFS-E</Badge>
                        ) : (
                          <Badge variante="atencao">PENDENTE DE DADOS</Badge>
                        )}
                        {c.optanteSimplesNacional && (
                          <div className="text-[10px] text-cyan-600 dark:text-cyan-400/80 font-medium mt-1">Simples Nacional</div>
                        )}
                      </td>

                      <td className="py-3.5 px-4 text-right">
                        <div className="flex items-center justify-end gap-1.5 flex-wrap">
                          <Link href={`/admin/nfse/emitir?documento=${encodeURIComponent(c.documento)}`}>
                            <button
                              type="button"
                              className="px-2.5 py-1.5 rounded-lg bg-primary-600 hover:bg-primary-700 text-white text-[11px] font-bold shadow-sm shadow-primary-500/20 transition-all inline-flex items-center gap-1"
                              title="Emitir nova NFS-e para este cliente"
                            >
                              <span>🚀</span>
                              <span>Emitir NFS-e</span>
                            </button>
                          </Link>

                          {c.tipoPessoa === "PJ" && (
                            <button
                              type="button"
                              disabled={sincronizandoId === c.id}
                              onClick={() => handleSincronizarReceita(c)}
                              className="p-1.5 rounded-lg bg-white hover:bg-slate-100 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700 text-xs shadow-sm transition-all"
                              title="Atualizar dados na Receita Federal"
                            >
                              {sincronizandoId === c.id ? "..." : "🔄"}
                            </button>
                          )}

                          <button
                            type="button"
                            onClick={() => {
                              setClienteParaEditar(c);
                              setModalAberto(true);
                            }}
                            className="p-1.5 rounded-lg bg-white hover:bg-slate-100 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700 text-xs shadow-sm transition-all"
                            title="Editar cadastro do cliente"
                          >
                            ✏️
                          </button>

                          <button
                            type="button"
                            onClick={() => setClienteParaExcluir(c)}
                            className="p-1.5 rounded-lg bg-rose-50 hover:bg-rose-100 dark:bg-rose-950/40 dark:hover:bg-rose-900/60 text-rose-600 dark:text-rose-400 border border-rose-200 dark:border-rose-900/40 text-xs shadow-sm transition-all"
                            title="Excluir ou desativar cliente"
                          >
                            🗑️
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Modal de Cadastro / Edição de Cliente */}
        <FormularioClienteModal
          aberto={modalAberto}
          aoFechar={() => setModalAberto(false)}
          clienteParaEditar={clienteParaEditar}
          aoSalvarSucesso={(clienteSalvo) => {
            setMensagem(`Cliente ${clienteSalvo.razaoSocial} salvo com sucesso!`);
            carregarClientes();
          }}
        />

        {/* Modal de Exclusão */}
        <Modal
          aberto={Boolean(clienteParaExcluir)}
          aoFechar={() => setClienteParaExcluir(null)}
          titulo="Excluir Cliente"
        >
          <div className="space-y-4 text-xs">
            <p className="text-slate-700 dark:text-slate-300">
              Tem certeza que deseja excluir o cliente{" "}
              <strong className="text-slate-900 dark:text-white">{clienteParaExcluir?.razaoSocial}</strong> (Documento:{" "}
              {clienteParaExcluir?.documentoFormatado || clienteParaExcluir?.documento})?
            </p>
            <p className="text-slate-600 dark:text-slate-400 text-[11px]">
              Caso este cliente já possua NFS-e emitida, o cadastro será desativado logicamente para
              preservar a integridade fiscal dos documentos já autorizados.
            </p>
            <div className="flex justify-end gap-2 pt-3 border-t border-slate-200 dark:border-slate-800">
              <Botao type="button" variante="secundario" onClick={() => setClienteParaExcluir(null)}>
                Cancelar
              </Botao>
              <Botao
                type="button"
                variante="perigo"
                disabled={excluindo}
                onClick={handleConfirmarExclusao}
              >
                {excluindo ? "Processando..." : "Confirmar Exclusão"}
              </Botao>
            </div>
          </div>
        </Modal>
      </div>
    </AdminLayout>
  );
}

