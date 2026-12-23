"use client";

import { useState, useEffect, useCallback, useMemo } from "react";
import AdminLayout from "@/componentes/AdminLayout";
import Botao from "@/componentes/ui/botao";
import Modal from "@/componentes/ui/modal";
import { requisicaoApi, obterUrlApi, obterToken } from "@/lib/api";
import { IconeEscudo, IconeUsuarios } from "@/componentes/ui/IconesModernos";

interface AdminRole {
  id: number;
  slug: string;
  nome: string;
  descricao: string | null;
  corBadge: string;
  sistema: boolean;
  exige2fa: boolean;
  ativo: boolean;
  totalUsuarios?: number;
  totalPermissoes?: number;
}

interface AdminScreen {
  id: number;
  slug: string;
  nome: string;
  grupo: string;
  rotaFrontend: string;
  ordem: number;
}

interface AdminPermission {
  id: number;
  acao: string;
  nome: string;
  critica: boolean;
}

interface UsuarioAcesso {
  id: number;
  nome: string;
  email: string;
  cargo: string | null;
  perfil: string;
  ativo: boolean;
  roleId: number | null;
  role: { id: number; slug: string; nome: string; corBadge: string; exige2fa: boolean } | null;
  mfa: { ativo: boolean; ativadoEm: string | null } | null;
  identidadesOAuth: Array<{ provedor: string; emailProvedor: string }>;
  ultimoLogin: string | null;
  dataCriacao: string;
}

interface ExcecaoUsuario {
  id: number;
  telaSlug: string;
  telaNome: string;
  acao: string;
  efeito: "ALLOW" | "DENY";
  motivo: string | null;
}

interface LogAuditoria {
  id: number;
  usuarioId: number | null;
  usuarioNome: string | null;
  usuarioEmail: string | null;
  roleSlug: string | null;
  acao: string;
  modulo: string;
  telaSlug: string | null;
  metodoHttp: string | null;
  rotaApi: string | null;
  statusHttp: number | null;
  duracaoMs: number | null;
  descricao: string | null;
  antesJson: string | null;
  depoisJson: string | null;
  ip: string | null;
  expiraEm: string | null;
  criadoEm: string;
}

type AbaAtiva = "perfis" | "matriz" | "usuarios" | "auditoria";

const ROTULO_GRUPO: Record<string, string> = {
  operacao: "Operação & CRM",
  cms: "Gestão de Conteúdo (CMS)",
  governanca: "Governança & LGPD",
  seguranca: "Segurança & Sistema",
};

export default function PerfisPermissoesPage() {
  const [aba, setAba] = useState<AbaAtiva>("perfis");
  const [carregando, setCarregando] = useState(true);
  const [aviso, setAviso] = useState("");
  const [erro, setErro] = useState("");

  // Dados principais
  const [perfis, setPerfis] = useState<AdminRole[]>([]);
  const [telas, setTelas] = useState<AdminScreen[]>([]);
  const [acoes, setAcoes] = useState<AdminPermission[]>([]);
  const [usuarios, setUsuarios] = useState<UsuarioAcesso[]>([]);

  // Matriz de permissões
  const [perfilMatrizId, setPerfilMatrizId] = useState<number | null>(null);
  const [matrizSelecionada, setMatrizSelecionada] = useState<Record<string, boolean>>({});
  const [buscaMatriz, setBuscaMatriz] = useState("");
  const [salvandoMatriz, setSalvandoMatriz] = useState(false);

  // Modal Criar/Editar Perfil
  const [modalPerfilAberto, setModalPerfilAberto] = useState(false);
  const [perfilEditando, setPerfilEditando] = useState<AdminRole | null>(null);
  const [formPerfil, setFormPerfil] = useState({
    nome: "",
    slug: "",
    descricao: "",
    corBadge: "#2563EB",
    exige2fa: false,
    ativo: true,
  });

  // Modal Criar/Editar Usuário
  const [modalUsuarioAberto, setModalUsuarioAberto] = useState(false);
  const [usuarioEditando, setUsuarioEditando] = useState<UsuarioAcesso | null>(null);
  const [formUsuario, setFormUsuario] = useState({
    nome: "",
    email: "",
    cargo: "",
    senha: "",
    roleId: "" as string | number,
    ativo: true,
  });

  // Modal Exceções Individuais do Usuário
  const [modalExcecoesUsuario, setModalExcecoesUsuario] = useState<UsuarioAcesso | null>(null);
  const [excecoesUsuario, setExcecoesUsuario] = useState<ExcecaoUsuario[]>([]);
  const [novaExcecao, setNovaExcecao] = useState({
    screenId: "",
    permissionId: "",
    efeito: "ALLOW" as "ALLOW" | "DENY",
    motivo: "",
  });

  // Auditoria 90 dias
  const [logs, setLogs] = useState<LogAuditoria[]>([]);
  const [totalLogs, setTotalLogs] = useState(0);
  const [filtroBuscaLog, setFiltroBuscaLog] = useState("");
  const [filtroModuloLog, setFiltroModuloLog] = useState("");
  const [filtroDiasLog, setFiltroDiasLog] = useState("90");
  const [carregandoLogs, setCarregandoLogs] = useState(false);
  const [logDetalhe, setLogDetalhe] = useState<LogAuditoria | null>(null);

  const notificar = (msg: string, isErro = false) => {
    if (isErro) {
      setErro(msg);
      setAviso("");
    } else {
      setAviso(msg);
      setErro("");
    }
  };

  const carregarBase = useCallback(async () => {
    setCarregando(true);
    try {
      const [rPerfis, rCatalogo, rUsuarios] = await Promise.all([
        requisicaoApi<{ perfis: AdminRole[] }>("/admin/rbac/perfis"),
        requisicaoApi<{ telas: AdminScreen[]; acoes: AdminPermission[] }>("/admin/rbac/catalogo"),
        requisicaoApi<{ usuarios: UsuarioAcesso[] }>("/admin/rbac/usuarios"),
      ]);

      if (rPerfis.sucesso && rPerfis.dados?.perfis) {
        setPerfis(rPerfis.dados.perfis);
        if (!perfilMatrizId && rPerfis.dados.perfis.length > 0) {
          setPerfilMatrizId(rPerfis.dados.perfis[0].id);
        }
      }
      if (rCatalogo.sucesso && rCatalogo.dados) {
        setTelas(rCatalogo.dados.telas || []);
        setAcoes(rCatalogo.dados.acoes || []);
      }
      if (rUsuarios.sucesso && rUsuarios.dados?.usuarios) {
        setUsuarios(rUsuarios.dados.usuarios);
      }
    } catch {
      notificar("Erro ao carregar dados de Perfis e Permissões.", true);
    } finally {
      setCarregando(false);
    }
  }, [perfilMatrizId]);

  const carregarMatrizPerfil = useCallback(async (roleId: number) => {
    try {
      const resp = await requisicaoApi<{ matriz: Array<{ screenId: number; permissionId: number }> }>(
        `/admin/rbac/perfis/${roleId}/matriz`
      );
      if (resp.sucesso && resp.dados?.matriz) {
        const mapa: Record<string, boolean> = {};
        for (const item of resp.dados.matriz) {
          mapa[`${item.screenId}:${item.permissionId}`] = true;
        }
        setMatrizSelecionada(mapa);
      }
    } catch {
      notificar("Falha ao carregar matriz de permissões do perfil.", true);
    }
  }, []);

  const carregarLogs = useCallback(async () => {
    setCarregandoLogs(true);
    try {
      const params = new URLSearchParams({ limite: "100", dias: filtroDiasLog });
      if (filtroBuscaLog.trim()) params.set("busca", filtroBuscaLog.trim());
      if (filtroModuloLog.trim()) params.set("modulo", filtroModuloLog.trim());

      const resp = await requisicaoApi<{ total: number; logs: LogAuditoria[] }>(
        `/admin/auditoria?${params.toString()}`
      );
      if (resp.sucesso && resp.dados) {
        setLogs(resp.dados.logs || []);
        setTotalLogs(resp.dados.total || 0);
      }
    } catch {
      notificar("Erro ao carregar trilha de auditoria.", true);
    } finally {
      setCarregandoLogs(false);
    }
  }, [filtroBuscaLog, filtroModuloLog, filtroDiasLog]);

  useEffect(() => {
    carregarBase();
  }, [carregarBase]);

  useEffect(() => {
    if (perfilMatrizId && aba === "matriz") {
      carregarMatrizPerfil(perfilMatrizId);
    }
  }, [perfilMatrizId, aba, carregarMatrizPerfil]);

  useEffect(() => {
    if (aba === "auditoria") {
      carregarLogs();
    }
  }, [aba, carregarLogs]);

  // === CRUD PERFIS ===
  const abrirNovoPerfil = () => {
    setPerfilEditando(null);
    setFormPerfil({ nome: "", slug: "", descricao: "", corBadge: "#2563EB", exige2fa: false, ativo: true });
    setModalPerfilAberto(true);
  };

  const abrirEditarPerfil = (p: AdminRole) => {
    setPerfilEditando(p);
    setFormPerfil({
      nome: p.nome,
      slug: p.slug,
      descricao: p.descricao || "",
      corBadge: p.corBadge || "#2563EB",
      exige2fa: p.exige2fa,
      ativo: p.ativo,
    });
    setModalPerfilAberto(true);
  };

  const salvarPerfil = async (e: React.FormEvent) => {
    e.preventDefault();
    const url = perfilEditando ? `/admin/rbac/perfis/${perfilEditando.id}` : "/admin/rbac/perfis";
    const method = perfilEditando ? "PUT" : "POST";

    const resp = await requisicaoApi<AdminRole>(url, {
      method,
      body: JSON.stringify(formPerfil),
    });

    if (resp.sucesso) {
      setModalPerfilAberto(false);
      notificar(perfilEditando ? "Perfil atualizado com sucesso!" : "Novo perfil criado com sucesso!");
      await carregarBase();
    } else {
      notificar(resp.erro?.mensagem || "Erro ao salvar perfil.", true);
    }
  };

  const excluirPerfil = async (p: AdminRole) => {
    if (!confirm(`Deseja realmente excluir o perfil "${p.nome}"?`)) return;
    const resp = await requisicaoApi<{ mensagem: string }>(`/admin/rbac/perfis/${p.id}`, { method: "DELETE" });
    if (resp.sucesso) {
      notificar("Perfil excluído com sucesso.");
      await carregarBase();
    } else {
      notificar(resp.erro?.mensagem || "Não foi possível excluir o perfil.", true);
    }
  };

  // === MATRIZ DE PERMISSÕES ===
  const alternarCelulaMatriz = (screenId: number, permissionId: number) => {
    const chave = `${screenId}:${permissionId}`;
    setMatrizSelecionada((prev) => ({ ...prev, [chave]: !prev[chave] }));
  };

  const alternarGrupoMatriz = (telasGrupo: AdminScreen[], marcar: boolean) => {
    setMatrizSelecionada((prev) => {
      const novo = { ...prev };
      for (const t of telasGrupo) {
        for (const a of acoes) {
          novo[`${t.id}:${a.id}`] = marcar;
        }
      }
      return novo;
    });
  };

  const salvarMatriz = async () => {
    if (!perfilMatrizId) return;
    setSalvandoMatriz(true);
    try {
      const permissoes: Array<{ screenId: number; permissionId: number }> = [];
      Object.entries(matrizSelecionada).forEach(([chave, ativo]) => {
        if (ativo) {
          const [sId, pId] = chave.split(":").map(Number);
          if (sId && pId) permissoes.push({ screenId: sId, permissionId: pId });
        }
      });

      const resp = await requisicaoApi<{ totalSalvas: number }>(`/admin/rbac/perfis/${perfilMatrizId}/matriz`, {
        method: "PUT",
        body: JSON.stringify({ permissoes }),
      });

      if (resp.sucesso) {
        notificar(`Matriz salva com sucesso (${permissoes.length} permissões ativas)!`);
        await carregarBase();
      } else {
        notificar(resp.erro?.mensagem || "Erro ao salvar matriz.", true);
      }
    } finally {
      setSalvandoMatriz(false);
    }
  };

  // === CRUD USUÁRIOS & EXCEÇÕES ===
  const abrirNovoUsuario = () => {
    setUsuarioEditando(null);
    setFormUsuario({
      nome: "",
      email: "",
      cargo: "",
      senha: "",
      roleId: perfis[0]?.id || "",
      ativo: true,
    });
    setModalUsuarioAberto(true);
  };

  const abrirEditarUsuario = (u: UsuarioAcesso) => {
    setUsuarioEditando(u);
    setFormUsuario({
      nome: u.nome,
      email: u.email,
      cargo: u.cargo || "",
      senha: "",
      roleId: u.roleId || "",
      ativo: u.ativo,
    });
    setModalUsuarioAberto(true);
  };

  const salvarUsuario = async (e: React.FormEvent) => {
    e.preventDefault();
    const url = usuarioEditando ? `/admin/rbac/usuarios/${usuarioEditando.id}` : "/admin/rbac/usuarios";
    const method = usuarioEditando ? "PUT" : "POST";

    const payload: Record<string, unknown> = {
      nome: formUsuario.nome,
      email: formUsuario.email,
      cargo: formUsuario.cargo,
      roleId: formUsuario.roleId ? Number(formUsuario.roleId) : undefined,
      ativo: formUsuario.ativo,
    };
    if (formUsuario.senha.trim()) payload.senha = formUsuario.senha.trim();

    const resp = await requisicaoApi<UsuarioAcesso>(url, {
      method,
      body: JSON.stringify(payload),
    });

    if (resp.sucesso) {
      setModalUsuarioAberto(false);
      notificar(usuarioEditando ? "Usuário atualizado com sucesso!" : "Novo usuário administrativo criado!");
      await carregarBase();
    } else {
      notificar(resp.erro?.mensagem || "Erro ao salvar usuário.", true);
    }
  };

  const resetar2faUsuario = async (u: UsuarioAcesso) => {
    if (!confirm(`Resetar o Google Authenticator (2FA) de ${u.nome}? Ele precisará escanear um novo QR Code.`)) return;
    const resp = await requisicaoApi<{ mensagem: string }>(`/admin/rbac/usuarios/${u.id}/resetar-2fa`, {
      method: "POST",
    });
    if (resp.sucesso) {
      notificar(`2FA de ${u.nome} resetado com sucesso.`);
      await carregarBase();
    } else {
      notificar(resp.erro?.mensagem || "Falha ao resetar 2FA.", true);
    }
  };

  const excluirUsuario = async (u: UsuarioAcesso) => {
    if (!confirm(`Deseja realmente excluir o usuário "${u.nome}" (${u.email})?`)) return;
    const resp = await requisicaoApi<{ mensagem: string }>(`/admin/rbac/usuarios/${u.id}`, { method: "DELETE" });
    if (resp.sucesso) {
      notificar("Usuário excluído com sucesso.");
      await carregarBase();
    } else {
      notificar(resp.erro?.mensagem || "Não foi possível excluir o usuário.", true);
    }
  };

  const abrirExcecoesUsuario = async (u: UsuarioAcesso) => {
    setModalExcecoesUsuario(u);
    setNovaExcecao({ screenId: String(telas[0]?.id || ""), permissionId: String(acoes[0]?.id || ""), efeito: "ALLOW", motivo: "" });
    const resp = await requisicaoApi<{ excecoes: ExcecaoUsuario[] }>(`/admin/rbac/usuarios/${u.id}/excecoes`);
    if (resp.sucesso && resp.dados?.excecoes) {
      setExcecoesUsuario(resp.dados.excecoes);
    }
  };

  const adicionarExcecao = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!modalExcecoesUsuario) return;
    const resp = await requisicaoApi(`/admin/rbac/usuarios/${modalExcecoesUsuario.id}/excecoes`, {
      method: "POST",
      body: JSON.stringify({
        screenId: Number(novaExcecao.screenId),
        permissionId: Number(novaExcecao.permissionId),
        efeito: novaExcecao.efeito,
        motivo: novaExcecao.motivo,
      }),
    });
    if (resp.sucesso) {
      notificar("Exceção individual salva!");
      await abrirExcecoesUsuario(modalExcecoesUsuario);
    } else {
      notificar(resp.erro?.mensagem || "Erro ao adicionar exceção.", true);
    }
  };

  const removerExcecao = async (exId: number) => {
    if (!modalExcecoesUsuario) return;
    const resp = await requisicaoApi(`/admin/rbac/usuarios/${modalExcecoesUsuario.id}/excecoes/${exId}`, {
      method: "DELETE",
    });
    if (resp.sucesso) {
      await abrirExcecoesUsuario(modalExcecoesUsuario);
    }
  };

  const exportarAuditoria = async (formato: "csv" | "json") => {
    const token = obterToken();
    const baseUrl = obterUrlApi();
    const resp = await fetch(`${baseUrl}/admin/auditoria/exportar/csv?formato=${formato}`, {
      headers: token ? { Authorization: `Bearer ${token}` } : {},
      credentials: "include",
    });
    if (!resp.ok) {
      notificar("Erro ao exportar trilha de auditoria.", true);
      return;
    }
    const blob = await resp.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `auditoria-90d-intervia.${formato}`;
    a.click();
    URL.revokeObjectURL(url);
  };

  // Agrupamento das telas para a Matriz
  const telasAgrupadas = useMemo(() => {
    const termo = buscaMatriz.trim().toLowerCase();
    const filtradas = termo
      ? telas.filter(
          (t) =>
            t.nome.toLowerCase().includes(termo) ||
            t.slug.toLowerCase().includes(termo) ||
            t.grupo.toLowerCase().includes(termo)
        )
      : telas;

    const grupos: Record<string, AdminScreen[]> = {};
    for (const t of filtradas) {
      if (!grupos[t.grupo]) grupos[t.grupo] = [];
      grupos[t.grupo].push(t);
    }
    return grupos;
  }, [telas, buscaMatriz]);

  const perfilSelecionadoObj = perfis.find((p) => p.id === perfilMatrizId);

  return (
    <AdminLayout>
      <div className="space-y-6 max-w-[1600px]">
        {/* Cabeçalho */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-200 dark:border-slate-800">
          <div>
            <h1 className="text-base xl:text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <IconeEscudo className="w-6 h-6 text-emerald-500" />
              <span>Perfis, Permissões (RBAC/PBAC) & Auditoria 90 Dias</span>
            </h1>
            <p className="text-slate-500 dark:text-slate-400 text-sm mt-1">
              Controle granular por tela e ação, CRUD de acessos administrativos e rastreabilidade completa retida por 90 dias.
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            {(["perfis", "matriz", "usuarios", "auditoria"] as AbaAtiva[]).map((idAba) => {
              const rotulos: Record<AbaAtiva, string> = {
                perfis: "1. Perfis de Acesso",
                matriz: "2. Matriz Telas & Funções",
                usuarios: "3. Usuários & Exceções",
                auditoria: "4. Auditoria (90 Dias)",
              };
              const ativa = aba === idAba;
              return (
                <button
                  key={idAba}
                  type="button"
                  onClick={() => setAba(idAba)}
                  className={`px-3.5 py-2 rounded-xl text-xs sm:text-sm font-semibold transition ${
                    ativa
                      ? "bg-blue-600 text-white shadow-md shadow-blue-600/25"
                      : "bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-800 hover:border-blue-500/40"
                  }`}
                >
                  {rotulos[idAba]}
                </button>
              );
            })}
          </div>
        </div>

        {aviso && (
          <div className="p-4 rounded-xl bg-emerald-500/15 text-emerald-800 dark:text-emerald-300 border border-emerald-500/30 text-sm font-medium">
            {aviso}
          </div>
        )}
        {erro && (
          <div className="p-4 rounded-xl bg-red-500/15 text-red-800 dark:text-red-300 border border-red-500/30 text-sm font-medium">
            {erro}
          </div>
        )}

        {carregando ? (
          <div className="p-12 text-center text-slate-500">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-500 mx-auto mb-2" />
            Carregando arquitetura de acessos...
          </div>
        ) : (
          <>
            {/* =============================================================== */}
            {/* ABA 1: PERFIS DE ACESSO (CRUD COMPLETO)                         */}
            {/* =============================================================== */}
            {aba === "perfis" && (
              <div className="space-y-4">
                <div className="flex justify-between items-center">
                  <p className="text-sm text-slate-500 dark:text-slate-400">
                    {perfis.length} perfil(is) configurado(s). Ative <strong>Exige 2FA</strong> para obrigar Google Authenticator em perfis críticos.
                  </p>
                  <Botao type="button" variante="primario" onClick={abrirNovoPerfil}>
                    + Novo Perfil
                  </Botao>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {perfis.map((p) => (
                    <div
                      key={p.id}
                      className="p-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-sm flex flex-col justify-between gap-4"
                    >
                      <div className="space-y-2">
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <span
                              className="inline-block w-2.5 h-2.5 rounded-full mr-2"
                              style={{ backgroundColor: p.corBadge || "#2563EB" }}
                            />
                            <span className="font-bold text-slate-900 dark:text-white">{p.nome}</span>
                            <div className="text-[11px] font-mono text-slate-400 mt-0.5">{p.slug}</div>
                          </div>
                          <div className="flex gap-1">
                            {p.exige2fa && (
                              <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border border-emerald-500/30">
                                2FA Obrig.
                              </span>
                            )}
                            {p.sistema && (
                              <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-slate-200 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
                                Sistema
                              </span>
                            )}
                          </div>
                        </div>
                        <p className="text-xs text-slate-500 dark:text-slate-400">
                          {p.descricao || "Sem descrição definida."}
                        </p>
                      </div>

                      <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-2">
                        <div className="text-xs text-slate-500">
                          <strong>{p.totalUsuarios ?? 0}</strong> usuário(s) • <strong>{p.totalPermissoes ?? 0}</strong> perm.
                        </div>
                        <div className="flex gap-1.5">
                          <button
                            type="button"
                            onClick={() => {
                              setPerfilMatrizId(p.id);
                              setAba("matriz");
                            }}
                            className="px-2.5 py-1 rounded-lg text-xs font-semibold bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-500/20"
                          >
                            Matriz
                          </button>
                          <button
                            type="button"
                            onClick={() => abrirEditarPerfil(p)}
                            className="px-2.5 py-1 rounded-lg text-xs font-semibold bg-blue-500/10 text-blue-700 dark:text-blue-300 hover:bg-blue-500/20"
                          >
                            Editar
                          </button>
                          {!p.sistema && (
                            <button
                              type="button"
                              onClick={() => excluirPerfil(p)}
                              className="px-2.5 py-1 rounded-lg text-xs font-semibold bg-red-500/10 text-red-600 dark:text-red-400 hover:bg-red-500/20"
                            >
                              Excluir
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* =============================================================== */}
            {/* ABA 2: MATRIZ DE TELAS & FUNÇÕES (7 AÇÕES GRANULARES)           */}
            {/* =============================================================== */}
            {aba === "matriz" && (
              <div className="space-y-4">
                <div className="p-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl flex flex-col md:flex-row md:items-center justify-between gap-3">
                  <div className="flex flex-wrap items-center gap-3">
                    <label className="text-xs font-bold uppercase text-slate-500">Perfil:</label>
                    <select
                      value={perfilMatrizId || ""}
                      onChange={(e) => setPerfilMatrizId(Number(e.target.value))}
                      className="px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 text-sm font-semibold"
                    >
                      {perfis.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.nome} ({p.slug})
                        </option>
                      ))}
                    </select>

                    <input
                      type="text"
                      value={buscaMatriz}
                      onChange={(e) => setBuscaMatriz(e.target.value)}
                      placeholder="Buscar tela ou módulo..."
                      className="px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 text-sm w-56"
                    />
                  </div>

                  <Botao
                    type="button"
                    variante="primario"
                    carregando={salvandoMatriz}
                    disabled={perfilSelecionadoObj?.slug === "super_admin"}
                    onClick={salvarMatriz}
                  >
                    {perfilSelecionadoObj?.slug === "super_admin"
                      ? "Super Admin tem Acesso Total"
                      : "Salvar Matriz de Permissões"}
                  </Botao>
                </div>

                {Object.entries(telasAgrupadas).map(([grupo, listaTelas]) => (
                  <div
                    key={grupo}
                    className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden shadow-sm"
                  >
                    <div className="px-4 py-3 bg-slate-50 dark:bg-slate-950/70 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
                      <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                        {ROTULO_GRUPO[grupo] || grupo}
                      </h3>
                      {perfilSelecionadoObj?.slug !== "super_admin" && (
                        <div className="flex gap-2">
                          <button
                            type="button"
                            onClick={() => alternarGrupoMatriz(listaTelas, true)}
                            className="text-xs text-emerald-600 dark:text-emerald-400 hover:underline font-semibold"
                          >
                            Marcar módulo
                          </button>
                          <span className="text-slate-400">•</span>
                          <button
                            type="button"
                            onClick={() => alternarGrupoMatriz(listaTelas, false)}
                            className="text-xs text-slate-500 hover:underline"
                          >
                            Desmarcar
                          </button>
                        </div>
                      )}
                    </div>

                    <div className="overflow-x-auto">
                      <table className="w-full text-xs">
                        <thead>
                          <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500">
                            <th className="text-left px-4 py-2.5 font-semibold min-w-[210px]">Tela / Módulo</th>
                            {acoes.map((a) => (
                              <th key={a.id} className="text-center px-2 py-2.5 font-semibold">
                                <span className={a.critica ? "text-rose-500" : ""}>{a.nome}</span>
                              </th>
                            ))}
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70">
                          {listaTelas.map((tela) => (
                            <tr key={tela.id} className="hover:bg-slate-50/70 dark:hover:bg-white/[0.02]">
                              <td className="px-4 py-2.5">
                                <div className="font-semibold text-slate-800 dark:text-slate-200">{tela.nome}</div>
                                <div className="text-[10px] font-mono text-slate-400">{tela.rotaFrontend}</div>
                              </td>
                              {acoes.map((a) => {
                                const marcado =
                                  perfilSelecionadoObj?.slug === "super_admin" ||
                                  !!matrizSelecionada[`${tela.id}:${a.id}`];
                                return (
                                  <td key={a.id} className="text-center px-2 py-2.5">
                                    <input
                                      type="checkbox"
                                      checked={marcado}
                                      disabled={perfilSelecionadoObj?.slug === "super_admin"}
                                      onChange={() => alternarCelulaMatriz(tela.id, a.id)}
                                      className={`w-4 h-4 rounded cursor-pointer ${
                                        a.critica ? "accent-rose-500" : "accent-emerald-500"
                                      }`}
                                      aria-label={`${tela.nome} - ${a.nome}`}
                                    />
                                  </td>
                                );
                              })}
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* =============================================================== */}
            {/* ABA 3: USUÁRIOS, ACESSOS & EXCEÇÕES INDIVIDUAIS (CRUD COMPLETO) */}
            {/* =============================================================== */}
            {aba === "usuarios" && (
              <div className="space-y-4">
                <div className="flex justify-between items-center">
                  <p className="text-sm text-slate-500 dark:text-slate-400">
                    Gerencie operadores administrativos, perfis atribuídos, 2FA, login social e exceções individuais (ALLOW / DENY).
                  </p>
                  <Botao type="button" variante="primario" onClick={abrirNovoUsuario}>
                    + Novo Usuário Admin
                  </Botao>
                </div>

                <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-x-auto shadow-sm">
                  <table className="w-full text-xs sm:text-sm">
                    <thead>
                      <tr className="border-b border-slate-200 dark:border-slate-800 text-left text-slate-500">
                        <th className="px-4 py-3">Operador</th>
                        <th className="px-4 py-3">Perfil RBAC</th>
                        <th className="px-4 py-3">2FA</th>
                        <th className="px-4 py-3">Social</th>
                        <th className="px-4 py-3">Status</th>
                        <th className="px-4 py-3 text-right">Ações</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                      {usuarios.map((u) => (
                        <tr key={u.id} className="hover:bg-slate-50/70 dark:hover:bg-white/[0.02]">
                          <td className="px-4 py-3">
                            <div className="font-bold text-slate-900 dark:text-white">{u.nome}</div>
                            <div className="text-xs text-slate-500">{u.email}</div>
                          </td>
                          <td className="px-4 py-3">
                            <span className="px-2.5 py-1 rounded-full text-xs font-semibold bg-blue-500/10 text-blue-700 dark:text-blue-300 border border-blue-500/30">
                              {u.role?.nome || u.perfil}
                            </span>
                          </td>
                          <td className="px-4 py-3">
                            {u.mfa?.ativo ? (
                              <span className="px-2 py-0.5 rounded text-[11px] font-bold bg-emerald-500/15 text-emerald-600 dark:text-emerald-400">
                                Ativo
                              </span>
                            ) : (
                              <span className="px-2 py-0.5 rounded text-[11px] font-medium bg-slate-200 dark:bg-slate-800 text-slate-500">
                                Inativo
                              </span>
                            )}
                          </td>
                          <td className="px-4 py-3 text-xs text-slate-500">
                            {u.identidadesOAuth?.length
                              ? u.identidadesOAuth.map((o) => o.provedor.toUpperCase()).join(", ")
                              : "—"}
                          </td>
                          <td className="px-4 py-3">
                            <span
                              className={`px-2 py-0.5 rounded text-[11px] font-bold ${
                                u.ativo
                                  ? "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400"
                                  : "bg-red-500/15 text-red-600 dark:text-red-400"
                              }`}
                            >
                              {u.ativo ? "Ativo" : "Bloqueado"}
                            </span>
                          </td>
                          <td className="px-4 py-3 text-right">
                            <div className="inline-flex flex-wrap justify-end gap-1.5">
                              <button
                                type="button"
                                onClick={() => abrirEditarUsuario(u)}
                                className="px-2.5 py-1 rounded-lg text-xs font-semibold bg-blue-500/10 text-blue-600 dark:text-blue-400 hover:bg-blue-500/20"
                              >
                                Editar
                              </button>
                              <button
                                type="button"
                                onClick={() => abrirExcecoesUsuario(u)}
                                className="px-2.5 py-1 rounded-lg text-xs font-semibold bg-purple-500/10 text-purple-600 dark:text-purple-400 hover:bg-purple-500/20"
                              >
                                Exceções
                              </button>
                              {u.mfa?.ativo && (
                                <button
                                  type="button"
                                  onClick={() => resetar2faUsuario(u)}
                                  className="px-2.5 py-1 rounded-lg text-xs font-semibold bg-amber-500/10 text-amber-600 dark:text-amber-400 hover:bg-amber-500/20"
                                >
                                  Reset 2FA
                                </button>
                              )}
                              <button
                                type="button"
                                onClick={() => excluirUsuario(u)}
                                className="px-2.5 py-1 rounded-lg text-xs font-semibold bg-red-500/10 text-red-600 dark:text-red-400 hover:bg-red-500/20"
                              >
                                Excluir
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* =============================================================== */}
            {/* ABA 4: AUDITORIA COMPLETA (RETENÇÃO AUTOMÁTICA 90 DIAS)         */}
            {/* =============================================================== */}
            {aba === "auditoria" && (
              <div className="space-y-4">
                <div className="p-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl flex flex-col lg:flex-row lg:items-center justify-between gap-3">
                  <div className="flex flex-wrap items-center gap-2">
                    <input
                      type="text"
                      value={filtroBuscaLog}
                      onChange={(e) => setFiltroBuscaLog(e.target.value)}
                      placeholder="Buscar usuário, ação, rota ou descrição..."
                      className="px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 text-xs sm:text-sm w-64"
                    />
                    <select
                      value={filtroModuloLog}
                      onChange={(e) => setFiltroModuloLog(e.target.value)}
                      className="px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 text-xs sm:text-sm"
                    >
                      <option value="">Todos os módulos</option>
                      <option value="AUTH">AUTH</option>
                      <option value="RBAC">RBAC</option>
                      <option value="USUARIOS">USUARIOS</option>
                      <option value="ADMIN_API">ADMIN_API</option>
                    </select>
                    <select
                      value={filtroDiasLog}
                      onChange={(e) => setFiltroDiasLog(e.target.value)}
                      className="px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 text-xs sm:text-sm"
                    >
                      <option value="7">Últimos 7 dias</option>
                      <option value="30">Últimos 30 dias</option>
                      <option value="90">Últimos 90 dias (Retenção Máxima)</option>
                    </select>
                    <Botao type="button" variante="primario" onClick={carregarLogs}>
                      Filtrar
                    </Botao>
                  </div>

                  <div className="flex items-center gap-2">
                    <span className="px-2.5 py-1 rounded-full text-[11px] font-bold bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border border-emerald-500/30">
                      Retenção: 90 dias ({totalLogs} eventos)
                    </span>
                    <button
                      type="button"
                      onClick={() => exportarAuditoria("csv")}
                      className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-slate-200 dark:bg-slate-800 hover:bg-slate-300 dark:hover:bg-slate-700"
                    >
                      Exportar CSV
                    </button>
                    <button
                      type="button"
                      onClick={() => exportarAuditoria("json")}
                      className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-slate-200 dark:bg-slate-800 hover:bg-slate-300 dark:hover:bg-slate-700"
                    >
                      Exportar JSON
                    </button>
                  </div>
                </div>

                <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-x-auto shadow-sm">
                  {carregandoLogs ? (
                    <div className="p-8 text-center text-slate-500 text-sm">Carregando eventos de auditoria...</div>
                  ) : (
                    <table className="w-full text-xs">
                      <thead>
                        <tr className="border-b border-slate-200 dark:border-slate-800 text-left text-slate-500">
                          <th className="px-4 py-3">Data / Hora</th>
                          <th className="px-4 py-3">Operador</th>
                          <th className="px-4 py-3">Módulo / Ação</th>
                          <th className="px-4 py-3">Rota / Status</th>
                          <th className="px-4 py-3">IP</th>
                          <th className="px-4 py-3 text-right">Detalhes</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                        {logs.map((l) => (
                          <tr key={l.id} className="hover:bg-slate-50/70 dark:hover:bg-white/[0.02]">
                            <td className="px-4 py-2.5 whitespace-nowrap font-mono text-[11px]">
                              {new Date(l.criadoEm).toLocaleString("pt-BR")}
                            </td>
                            <td className="px-4 py-2.5">
                              <div className="font-semibold text-slate-900 dark:text-white">
                                {l.usuarioNome || "Sistema"}
                              </div>
                              <div className="text-[11px] text-slate-500">{l.usuarioEmail || "—"}</div>
                            </td>
                            <td className="px-4 py-2.5">
                              <span className="px-2 py-0.5 rounded bg-blue-500/10 text-blue-600 dark:text-blue-300 font-bold mr-1.5">
                                {l.modulo}
                              </span>
                              <span className="font-mono">{l.acao}</span>
                              {l.descricao && <div className="text-[11px] text-slate-500 mt-0.5">{l.descricao}</div>}
                            </td>
                            <td className="px-4 py-2.5 font-mono text-[11px]">
                              {l.metodoHttp ? `${l.metodoHttp} ${l.rotaApi || ""}` : "—"}
                              {l.statusHttp && (
                                <span
                                  className={`ml-1.5 px-1.5 py-0.5 rounded ${
                                    l.statusHttp >= 400
                                      ? "bg-red-500/15 text-red-500"
                                      : "bg-emerald-500/15 text-emerald-500"
                                  }`}
                                >
                                  {l.statusHttp}
                                </span>
                              )}
                            </td>
                            <td className="px-4 py-2.5 font-mono text-[11px]">{l.ip || "—"}</td>
                            <td className="px-4 py-2.5 text-right">
                              <button
                                type="button"
                                onClick={() => setLogDetalhe(l)}
                                className="px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-blue-600 hover:text-white font-semibold transition"
                              >
                                Inspecionar
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  )}
                </div>
              </div>
            )}
          </>
        )}
      </div>

      {/* MODAL PERFIL */}
      <Modal
        aberto={modalPerfilAberto}
        aoFechar={() => setModalPerfilAberto(false)}
        titulo={perfilEditando ? `Editar Perfil: ${perfilEditando.nome}` : "Criar Novo Perfil de Acesso"}
      >
        <form onSubmit={salvarPerfil} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1">Nome do Perfil</label>
            <input
              type="text"
              value={formPerfil.nome}
              onChange={(e) => setFormPerfil({ ...formPerfil, nome: e.target.value })}
              className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-white text-sm"
              required
            />
          </div>
          {!perfilEditando && (
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">Slug (opcional)</label>
              <input
                type="text"
                value={formPerfil.slug}
                onChange={(e) => setFormPerfil({ ...formPerfil, slug: e.target.value })}
                placeholder="ex: gerente_comercial"
                className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-white text-sm font-mono"
              />
            </div>
          )}
          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1">Descrição</label>
            <textarea
              value={formPerfil.descricao}
              onChange={(e) => setFormPerfil({ ...formPerfil, descricao: e.target.value })}
              rows={2}
              className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-white text-sm"
            />
          </div>
          <div className="flex items-center gap-6">
            <label className="flex items-center gap-2 text-xs text-slate-200 cursor-pointer">
              <input
                type="checkbox"
                checked={formPerfil.exige2fa}
                onChange={(e) => setFormPerfil({ ...formPerfil, exige2fa: e.target.checked })}
              />
              <span>Exigir 2FA (Google Authenticator)</span>
            </label>
            <label className="flex items-center gap-2 text-xs text-slate-200 cursor-pointer">
              <input
                type="checkbox"
                checked={formPerfil.ativo}
                onChange={(e) => setFormPerfil({ ...formPerfil, ativo: e.target.checked })}
              />
              <span>Perfil Ativo</span>
            </label>
          </div>
          <div className="flex justify-end gap-2 pt-3">
            <button
              type="button"
              onClick={() => setModalPerfilAberto(false)}
              className="px-4 py-2 text-xs text-slate-300 hover:bg-slate-800 rounded-lg"
            >
              Cancelar
            </button>
            <Botao type="submit" variante="primario">
              Salvar Perfil
            </Botao>
          </div>
        </form>
      </Modal>

      {/* MODAL USUÁRIO */}
      <Modal
        aberto={modalUsuarioAberto}
        aoFechar={() => setModalUsuarioAberto(false)}
        titulo={usuarioEditando ? `Editar Usuário: ${usuarioEditando.nome}` : "Novo Usuário Administrativo"}
      >
        <form onSubmit={salvarUsuario} className="space-y-3.5">
          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1">Nome Completo</label>
            <input
              type="text"
              value={formUsuario.nome}
              onChange={(e) => setFormUsuario({ ...formUsuario, nome: e.target.value })}
              className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-white text-sm"
              required
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1">E-mail Corporativo</label>
            <input
              type="email"
              value={formUsuario.email}
              onChange={(e) => setFormUsuario({ ...formUsuario, email: e.target.value })}
              className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-white text-sm"
              required
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">Perfil RBAC</label>
              <select
                value={formUsuario.roleId}
                onChange={(e) => setFormUsuario({ ...formUsuario, roleId: e.target.value })}
                className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-white text-sm"
                required
              >
                {perfis.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.nome}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">Cargo</label>
              <input
                type="text"
                value={formUsuario.cargo}
                onChange={(e) => setFormUsuario({ ...formUsuario, cargo: e.target.value })}
                className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-white text-sm"
              />
            </div>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1">
              {usuarioEditando ? "Nova Senha (deixe vazio para manter)" : "Senha Inicial (mínimo 8 caracteres)"}
            </label>
            <input
              type="password"
              value={formUsuario.senha}
              onChange={(e) => setFormUsuario({ ...formUsuario, senha: e.target.value })}
              required={!usuarioEditando}
              className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-white text-sm"
            />
          </div>
          <label className="flex items-center gap-2 text-xs text-slate-200 cursor-pointer">
            <input
              type="checkbox"
              checked={formUsuario.ativo}
              onChange={(e) => setFormUsuario({ ...formUsuario, ativo: e.target.checked })}
            />
            <span>Conta Ativa (pode acessar o painel)</span>
          </label>
          <div className="flex justify-end gap-2 pt-3">
            <button
              type="button"
              onClick={() => setModalUsuarioAberto(false)}
              className="px-4 py-2 text-xs text-slate-300 hover:bg-slate-800 rounded-lg"
            >
              Cancelar
            </button>
            <Botao type="submit" variante="primario">
              Salvar Usuário
            </Botao>
          </div>
        </form>
      </Modal>

      {/* MODAL EXCEÇÕES INDIVIDUAIS */}
      <Modal
        aberto={!!modalExcecoesUsuario}
        aoFechar={() => setModalExcecoesUsuario(null)}
        titulo={`Exceções Individuais — ${modalExcecoesUsuario?.nome || ""}`}
      >
        <div className="space-y-4">
          <form onSubmit={adicionarExcecao} className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <select
              value={novaExcecao.screenId}
              onChange={(e) => setNovaExcecao({ ...novaExcecao, screenId: e.target.value })}
              className="px-2.5 py-2 rounded-lg bg-slate-900 border border-slate-700 text-white text-xs"
            >
              {telas.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.nome}
                </option>
              ))}
            </select>
            <select
              value={novaExcecao.permissionId}
              onChange={(e) => setNovaExcecao({ ...novaExcecao, permissionId: e.target.value })}
              className="px-2.5 py-2 rounded-lg bg-slate-900 border border-slate-700 text-white text-xs"
            >
              {acoes.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.nome} ({a.acao})
                </option>
              ))}
            </select>
            <select
              value={novaExcecao.efeito}
              onChange={(e) => setNovaExcecao({ ...novaExcecao, efeito: e.target.value as "ALLOW" | "DENY" })}
              className="px-2.5 py-2 rounded-lg bg-slate-900 border border-slate-700 text-white text-xs"
            >
              <option value="ALLOW">ALLOW (Permitir explicitamente)</option>
              <option value="DENY">DENY (Negar explicitamente)</option>
            </select>
            <input
              type="text"
              placeholder="Motivo (opcional)"
              value={novaExcecao.motivo}
              onChange={(e) => setNovaExcecao({ ...novaExcecao, motivo: e.target.value })}
              className="px-2.5 py-2 rounded-lg bg-slate-900 border border-slate-700 text-white text-xs"
            />
            <div className="sm:col-span-2 flex justify-end">
              <Botao type="submit" variante="primario">
                + Adicionar Exceção
              </Botao>
            </div>
          </form>

          <div className="space-y-2 max-h-60 overflow-y-auto">
            {excecoesUsuario.length === 0 ? (
              <p className="text-xs text-slate-400 text-center py-4">Nenhuma exceção individual cadastrada.</p>
            ) : (
              excecoesUsuario.map((ex) => (
                <div
                  key={ex.id}
                  className="flex items-center justify-between p-2.5 rounded-lg bg-slate-900 border border-slate-800 text-xs"
                >
                  <div>
                    <span
                      className={`px-1.5 py-0.5 rounded font-bold mr-2 ${
                        ex.efeito === "ALLOW" ? "bg-emerald-500/20 text-emerald-300" : "bg-red-500/20 text-red-300"
                      }`}
                    >
                      {ex.efeito}
                    </span>
                    <span className="text-white font-semibold">{ex.telaNome}</span>{" "}
                    <span className="text-slate-400">({ex.acao})</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => removerExcecao(ex.id)}
                    className="text-red-400 hover:underline text-xs"
                  >
                    Remover
                  </button>
                </div>
              ))
            )}
          </div>
        </div>
      </Modal>

      {/* MODAL DETALHE DO LOG (ANTES / DEPOIS) */}
      <Modal
        aberto={!!logDetalhe}
        aoFechar={() => setLogDetalhe(null)}
        titulo={`Evento de Auditoria #${logDetalhe?.id || ""}`}
      >
        {logDetalhe && (
          <div className="space-y-3 text-xs text-slate-300">
            <div className="grid grid-cols-2 gap-2 p-3 rounded-xl bg-slate-900 border border-slate-800">
              <div><strong>Operador:</strong> {logDetalhe.usuarioNome || "Sistema"}</div>
              <div><strong>IP:</strong> {logDetalhe.ip || "—"}</div>
              <div><strong>Módulo / Ação:</strong> {logDetalhe.modulo} / {logDetalhe.acao}</div>
              <div>
                <strong>Expira em (90d):</strong>{" "}
                {logDetalhe.expiraEm ? new Date(logDetalhe.expiraEm).toLocaleDateString("pt-BR") : "90 dias"}
              </div>
            </div>
            {logDetalhe.antesJson && (
              <div>
                <div className="font-bold text-amber-300 mb-1">Estado Anterior (Antes)</div>
                <pre className="p-3 rounded-xl bg-slate-950 border border-slate-800 overflow-x-auto text-[11px] font-mono">
                  {logDetalhe.antesJson}
                </pre>
              </div>
            )}
            {logDetalhe.depoisJson && (
              <div>
                <div className="font-bold text-emerald-300 mb-1">Novo Estado / Payload (Depois)</div>
                <pre className="p-3 rounded-xl bg-slate-950 border border-slate-800 overflow-x-auto text-[11px] font-mono">
                  {logDetalhe.depoisJson}
                </pre>
              </div>
            )}
          </div>
        )}
      </Modal>
    </AdminLayout>
  );
}
