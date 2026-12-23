"use client";

import { useState } from "react";
import Link from "next/link";
import AdminLayout from "@/componentes/AdminLayout";
import ListaAdmin from "@/componentes/admin/ListaAdmin";
import Badge from "@/componentes/ui/badge";
import Botao from "@/componentes/ui/botao";
import Modal from "@/componentes/ui/modal";
import Campo from "@/componentes/ui/campo";
import { useListaAdmin } from "@/componentes/hooks/useListaAdmin";
import { requisicaoApi } from "@/lib/api";
import { IconeUsuarios, IconeCadeado, IconeCheck } from "@/componentes/ui/IconesModernos";

interface Usuario {
  id: number;
  nome: string;
  email: string;
  perfil: string;
  ativo: boolean;
  ultimoLogin?: string | null;
  tentativasLogin?: number;
}

export default function UsuariosAdmin() {
  const { itens, carregando, erro, carregar, excluir } = useListaAdmin<Usuario>("usuarios");
  const [busca, setBusca] = useState("");
  const [excluindo, setExcluindo] = useState<Usuario | null>(null);
  const [excluindoRegistro, setExcluindoRegistro] = useState(false);
  const [erroExclusao, setErroExclusao] = useState("");

  // Estados para Reset de Senha
  const [usuarioReset, setUsuarioReset] = useState<Usuario | null>(null);
  const [novaSenhaReset, setNovaSenhaReset] = useState("");
  const [salvandoReset, setSalvandoReset] = useState(false);
  const [msgReset, setMsgReset] = useState("");
  const [erroReset, setErroReset] = useState("");

  const filtrados = itens.filter(
    (u) => u.nome.toLowerCase().includes(busca.toLowerCase()) || u.email.toLowerCase().includes(busca.toLowerCase())
  );

  const confirmarExclusao = async () => {
    if (!excluindo) return;
    setExcluindoRegistro(true);
    setErroExclusao("");
    const erroApi = await excluir(excluindo.id);
    setExcluindoRegistro(false);
    if (erroApi) {
      setErroExclusao(erroApi);
    } else {
      setExcluindo(null);
    }
  };

  const alternarStatusUsuario = async (u: Usuario) => {
    try {
      const resp = await requisicaoApi(`/admin/usuarios/${u.id}/status`, {
        method: "PATCH",
      });
      if (resp.sucesso) {
        carregar();
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleSalvarResetSenha = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!usuarioReset || !novaSenhaReset) return;

    setSalvandoReset(true);
    setErroReset("");
    setMsgReset("");

    try {
      const resp = await requisicaoApi(`/admin/usuarios/${usuarioReset.id}/resetar-senha`, {
        method: "POST",
        body: JSON.stringify({ novaSenha: novaSenhaReset }),
      });

      if (resp.sucesso) {
        setMsgReset(`Senha de ${usuarioReset.nome} redefinida com sucesso!`);
        setTimeout(() => {
          setUsuarioReset(null);
          setNovaSenhaReset("");
          setMsgReset("");
        }, 2000);
      } else {
        setErroReset(resp.erro?.mensagem || "Erro ao redefinir senha.");
      }
    } catch {
      setErroReset("Erro ao conectar com o servidor.");
    } finally {
      setSalvandoReset(false);
    }
  };

  const rotuloPerfil = (perfil: string) => {
    if (perfil === "admin") return { label: "Administrador", cor: "bg-blue-500/20 text-blue-300 border-blue-500/30" };
    if (perfil === "gestor") return { label: "Gestor", cor: "bg-emerald-500/20 text-emerald-300 border-emerald-500/30" };
    if (perfil === "editor") return { label: "Editor", cor: "bg-purple-500/20 text-purple-300 border-purple-500/30" };
    return { label: "Visualizador", cor: "bg-slate-700 text-slate-300 border-slate-600" };
  };

  return (
    <AdminLayout>
      <ListaAdmin
        titulo="Usuários & Controle de Acesso"
        descricao="Gerencie os operadores do painel, perfis hierárquicos e segurança de acessos"
        acao={
          <Link href="/admin/usuarios/novo">
            <Botao>+ Novo Usuário</Botao>
          </Link>
        }
        colunas={[
          {
            rotulo: "Nome",
            render: (u) => (
              <div>
                <Link href={`/admin/usuarios/${u.id}/editar`} className="font-semibold text-slate-900 dark:text-white hover:text-primary-600 dark:hover:text-primary-400 transition-colors">
                  {u.nome}
                </Link>
                {u.ultimoLogin && (
                  <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                    Último acesso: {new Date(u.ultimoLogin).toLocaleDateString("pt-BR")}
                  </div>
                )}
              </div>
            ),
          },
          { rotulo: "Email", render: (u) => <span className="text-slate-700 dark:text-slate-300 text-sm font-mono">{u.email}</span> },
          {
            rotulo: "Perfil RBAC",
            render: (u) => {
              const p = rotuloPerfil(u.perfil);
              return (
                <span className={`px-2.5 py-0.5 rounded-full text-xs font-semibold border ${p.cor}`}>
                  {p.label}
                </span>
              );
            },
          },
          {
            rotulo: "Status",
            render: (u) => (
              <button
                onClick={() => alternarStatusUsuario(u)}
                className="cursor-pointer hover:opacity-80 transition"
                title="Clique para alternar o status do usuário"
              >
                {u.ativo ? (
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-800 border border-emerald-200 dark:bg-emerald-500/15 dark:text-emerald-400 dark:border-emerald-500/30">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 dark:bg-emerald-400" />
                    <span>Ativo</span>
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-rose-50 text-rose-800 border border-rose-200 dark:bg-rose-500/15 dark:text-rose-400 dark:border-rose-500/30">
                    <span className="w-1.5 h-1.5 rounded-full bg-rose-500 dark:bg-rose-400" />
                    <span>Inativo</span>
                  </span>
                )}
              </button>
            ),
          },
          {
            rotulo: "Ações",
            alinhamento: "direita",
            render: (u) => (
              <div className="flex items-center justify-end gap-3">
                <button
                  onClick={() => {
                    setUsuarioReset(u);
                    setNovaSenhaReset("");
                    setMsgReset("");
                    setErroReset("");
                  }}
                  className="inline-flex items-center gap-1 text-amber-600 dark:text-amber-400 hover:text-amber-700 dark:hover:text-amber-300 font-semibold text-xs transition-colors"
                  title="Redefinir senha temporária"
                >
                  <IconeCadeado className="w-3.5 h-3.5" />
                  <span>Reset Senha</span>
                </button>
                <Link
                  href={`/admin/usuarios/${u.id}/editar`}
                  className="text-primary-600 dark:text-blue-400 hover:text-primary-700 dark:hover:text-blue-300 font-semibold text-xs transition-colors"
                >
                  Editar
                </Link>
                <button
                  onClick={() => setExcluindo(u)}
                  className="text-rose-600 dark:text-rose-400 hover:text-rose-700 dark:hover:text-rose-300 font-semibold text-xs transition-colors"
                >
                  Excluir
                </button>
              </div>
            ),
          },
        ]}
        itens={filtrados}
        chaveItem={(u) => u.id}
        carregando={carregando}
        erro={erro}
        busca={busca}
        placeholderBusca="Buscar usuários por nome ou e-mail..."
        aoBuscar={setBusca}
        aoTentarNovamente={carregar}
        iconeVazio={<IconeUsuarios className="w-12 h-12 text-slate-500" />}
        textoVazio="Nenhum usuário cadastrado"
        descricaoVazia={'Clique em "Novo Usuário" para começar.'}
        textoVazioBusca="Nenhum usuário encontrado"
        descricaoVaziaBusca="Tente buscar com outros termos."
      />

      {/* Modal de Exclusão */}
      <Modal
        aberto={!!excluindo}
        titulo="Excluir Usuário"
        descricao={`Tem certeza que deseja excluir "${excluindo?.nome}"? Esta ação não pode ser desfeita e revogará todas as sessões ativas deste operador.`}
        aoFechar={() => setExcluindo(null)}
        aoConfirmar={confirmarExclusao}
        textoConfirmar="Excluir"
        perigo
        carregando={excluindoRegistro}
      />
      {erroExclusao && (
        <div className="mt-4 p-4 rounded-xl bg-red-500/10 text-red-300 border border-red-500/30" role="alert">
          {erroExclusao}
        </div>
      )}

      {/* Modal de Reset de Senha pelo Admin */}
      <Modal
        aberto={!!usuarioReset}
        aoFechar={() => setUsuarioReset(null)}
        titulo={`Redefinir Senha de ${usuarioReset?.nome}`}
      >
        <form onSubmit={handleSalvarResetSenha} className="space-y-4">
          <p className="text-sm text-slate-600 dark:text-slate-300">
            Defina uma nova senha forte para o operador. Todas as sessões ativas dele serão desconectadas imediatamente por segurança.
          </p>

          {msgReset && (
            <div className="p-3.5 rounded-xl bg-emerald-50 dark:bg-emerald-500/15 text-emerald-800 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-500/30 text-xs font-medium">
              {msgReset}
            </div>
          )}

          {erroReset && (
            <div className="p-3.5 rounded-xl bg-red-50 dark:bg-red-500/15 text-red-800 dark:text-red-300 border border-red-300 dark:border-red-500/30 text-xs font-medium">
              {erroReset}
            </div>
          )}

          {!msgReset && (
            <Campo
              rotulo="Nova Senha Provisória"
              nome="novaSenhaReset"
              tipo="input"
              type="password"
              value={novaSenhaReset}
              onChange={(e) => setNovaSenhaReset(e.target.value)}
              placeholder="Mínimo de 8 caracteres"
              required
            />
          )}

          <div className="flex justify-end gap-3 pt-4">
            <button
              type="button"
              onClick={() => setUsuarioReset(null)}
              className="px-4 py-2 text-sm text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition"
            >
              Cancelar
            </button>
            {!msgReset && (
              <button
                type="submit"
                disabled={salvandoReset}
                className="px-5 py-2 text-sm bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white font-medium rounded-lg shadow-lg shadow-blue-600/30 transition"
              >
                {salvandoReset ? "Salvando..." : "Redefinir Senha"}
              </button>
            )}
          </div>
        </form>
      </Modal>
    </AdminLayout>
  );
}