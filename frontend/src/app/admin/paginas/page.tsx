"use client";

import { useState } from "react";
import Link from "next/link";
import AdminLayout from "@/componentes/AdminLayout";
import ListaAdmin from "@/componentes/admin/ListaAdmin";
import Badge from "@/componentes/ui/badge";
import Botao from "@/componentes/ui/botao";
import Modal from "@/componentes/ui/modal";
import { useListaAdmin } from "@/componentes/hooks/useListaAdmin";
import { IconeDocumento } from "@/componentes/ui/IconesModernos";

interface Pagina {
  id: number;
  titulo: string;
  slug: string;
  ativo: boolean;
  ordem: number;
  dataCriacao: string;
}

export default function PaginasAdmin() {
  const { itens, carregando, erro, carregar, excluir } = useListaAdmin<Pagina>("paginas");
  const [busca, setBusca] = useState("");
  const [excluindo, setExcluindo] = useState<Pagina | null>(null);
  const [excluindoRegistro, setExcluindoRegistro] = useState(false);
  const [erroExclusao, setErroExclusao] = useState("");

  const paginasFiltradas = itens.filter(
    (p) =>
      p.titulo.toLowerCase().includes(busca.toLowerCase()) ||
      p.slug.toLowerCase().includes(busca.toLowerCase())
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

  return (
    <AdminLayout>
      <ListaAdmin
        titulo="Páginas"
        descricao="Gerencie as páginas do seu site"
        acao={
          <Link href="/admin/paginas/novo">
            <Botao>+ Nova Página</Botao>
          </Link>
        }
        colunas={[
          {
            rotulo: "Título",
            render: (p) => (
              <Link href={`/admin/paginas/${p.id}/editar`} className="font-semibold text-slate-900 dark:text-white hover:text-primary-600 dark:hover:text-primary-400 transition-colors">
                {p.titulo}
              </Link>
            ),
          },
          { rotulo: "Slug", render: (p) => <span className="text-sm text-slate-600 dark:text-slate-400 font-mono">{p.slug}</span> },
          {
            rotulo: "Status",
            render: (p) => (p.ativo ? <Badge variante="sucesso">Ativo</Badge> : <Badge variante="erro">Inativo</Badge>),
          },
          { rotulo: "Ordem", render: (p) => <span className="text-slate-700 dark:text-slate-300">{p.ordem}</span> },
          {
            rotulo: "Ações",
            alinhamento: "direita",
            render: (p) => (
              <div className="flex items-center justify-end gap-3">
                <Link
                  href={`/admin/paginas/${p.id}/editar`}
                  className="text-primary-400 hover:text-primary-300 font-medium text-sm transition-colors"
                >
                  Editar
                </Link>
                <button
                  onClick={() => setExcluindo(p)}
                  className="text-red-400 hover:text-red-300 font-medium text-sm transition-colors"
                >
                  Excluir
                </button>
              </div>
            ),
          },
        ]}
        itens={paginasFiltradas}
        chaveItem={(p) => p.id}
        carregando={carregando}
        erro={erro}
        busca={busca}
        placeholderBusca="Buscar páginas..."
        aoBuscar={setBusca}
        aoTentarNovamente={carregar}
        iconeVazio={<IconeDocumento className="w-12 h-12 text-slate-500" />}
        textoVazio="Nenhuma página cadastrada"
        descricaoVazia={'Clique em "Nova Página" para começar.'}
        textoVazioBusca="Nenhuma página encontrada"
        descricaoVaziaBusca="Tente buscar com outros termos."
      />

      <Modal
        aberto={!!excluindo}
        titulo="Excluir página"
        descricao={`Tem certeza que deseja excluir "${excluindo?.titulo}"? Esta ação não pode ser desfeita.`}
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
    </AdminLayout>
  );
}