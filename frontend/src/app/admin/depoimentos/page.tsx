"use client";

import { useState } from "react";
import Link from "next/link";
import AdminLayout from "@/componentes/AdminLayout";
import ListaAdmin from "@/componentes/admin/ListaAdmin";
import Badge from "@/componentes/ui/badge";
import Botao from "@/componentes/ui/botao";
import Modal from "@/componentes/ui/modal";
import { useListaAdmin } from "@/componentes/hooks/useListaAdmin";
import { IconeUsuarios } from "@/componentes/ui/IconesModernos";

interface Depoimento {
  id: number;
  nome: string;
  cargo?: string | null;
  empresa?: string | null;
  foto?: string | null;
  texto: string;
  avaliacao: number;
  destaque: boolean;
  ativo: boolean;
  dataCriacao: string;
}

export default function DepoimentosAdminPage() {
  const { itens, carregando, erro, carregar, excluir } = useListaAdmin<Depoimento>("depoimentos");
  const [busca, setBusca] = useState("");
  const [excluindo, setExcluindo] = useState<Depoimento | null>(null);
  const [excluindoRegistro, setExcluindoRegistro] = useState(false);
  const [erroExclusao, setErroExclusao] = useState("");

  const depoimentosFiltrados = itens.filter(
    (d) =>
      d.nome.toLowerCase().includes(busca.toLowerCase()) ||
      (d.empresa || "").toLowerCase().includes(busca.toLowerCase()) ||
      d.texto.toLowerCase().includes(busca.toLowerCase())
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
        titulo="Depoimentos & Cases"
        descricao="Gerencie as provas sociais exibidas na Home e nas Landing Pages de alta conversão"
        acao={
          <Link href="/admin/depoimentos/novo">
            <Botao>+ Novo Depoimento</Botao>
          </Link>
        }
        colunas={[
          {
            rotulo: "Cliente / Empresa",
            render: (d) => (
              <div>
                <Link
                  href={`/admin/depoimentos/${d.id}/editar`}
                  className="font-semibold text-slate-900 dark:text-white hover:text-primary-600 dark:hover:text-primary-400 transition-colors block"
                >
                  {d.nome}
                </Link>
                <span className="text-xs text-slate-500 dark:text-slate-400">
                  {[d.cargo, d.empresa].filter(Boolean).join(" • ") || "Parceiro Intervia"}
                </span>
              </div>
            ),
          },
          {
            rotulo: "Relato",
            render: (d) => (
              <p className="text-sm text-slate-700 dark:text-slate-300 line-clamp-2 max-w-md">{d.texto}</p>
            ),
          },
          {
            rotulo: "Avaliação",
            render: (d) => (
              <span className="text-amber-400 font-semibold text-sm">
                {"★".repeat(Math.max(1, Math.min(5, d.avaliacao || 5)))}
              </span>
            ),
          },
          {
            rotulo: "Status",
            render: (d) => (
              <div className="flex items-center gap-2">
                {d.ativo ? (
                  <Badge variante="sucesso">Ativo</Badge>
                ) : (
                  <Badge variante="erro">Inativo</Badge>
                )}
                {d.destaque && <Badge variante="informacao">Destaque</Badge>}
              </div>
            ),
          },
          {
            rotulo: "Ações",
            alinhamento: "direita",
            render: (d) => (
              <div className="flex items-center justify-end gap-3">
                <Link
                  href={`/admin/depoimentos/${d.id}/editar`}
                  className="text-primary-400 hover:text-primary-300 font-medium text-sm transition-colors"
                >
                  Editar
                </Link>
                <button
                  onClick={() => setExcluindo(d)}
                  className="text-red-400 hover:text-red-300 font-medium text-sm transition-colors"
                >
                  Excluir
                </button>
              </div>
            ),
          },
        ]}
        itens={depoimentosFiltrados}
        chaveItem={(d) => d.id}
        carregando={carregando}
        erro={erro}
        busca={busca}
        placeholderBusca="Buscar por cliente, empresa ou texto..."
        aoBuscar={setBusca}
        aoTentarNovamente={carregar}
        iconeVazio={<IconeUsuarios className="w-12 h-12 text-slate-500" />}
        textoVazio="Nenhum depoimento cadastrado"
        descricaoVazia={'Clique em "+ Novo Depoimento" para adicionar provas sociais.'}
        textoVazioBusca="Nenhum depoimento encontrado"
        descricaoVaziaBusca="Tente buscar com outros termos."
      />

      <Modal
        aberto={!!excluindo}
        titulo="Excluir depoimento"
        descricao={`Tem certeza que deseja excluir o depoimento de "${excluindo?.nome}"? Esta ação não pode ser desfeita.`}
        aoFechar={() => setExcluindo(null)}
        aoConfirmar={confirmarExclusao}
        textoConfirmar="Excluir"
        perigo
        carregando={excluindoRegistro}
      />
      {erroExclusao && (
        <div
          className="mt-4 p-4 rounded-xl bg-red-500/10 text-red-300 border border-red-500/30"
          role="alert"
        >
          {erroExclusao}
        </div>
      )}
    </AdminLayout>
  );
}

