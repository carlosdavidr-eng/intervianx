"use client";

import { useState } from "react";
import Link from "next/link";
import AdminLayout from "@/componentes/AdminLayout";
import ListaAdmin from "@/componentes/admin/ListaAdmin";
import Badge from "@/componentes/ui/badge";
import Botao from "@/componentes/ui/botao";
import Modal from "@/componentes/ui/modal";
import { useListaAdmin } from "@/componentes/hooks/useListaAdmin";
import { IconeWhatsApp } from "@/componentes/ui/IconesModernos";

interface Canal {
  id: number;
  nome: string;
  tipo: string;
  linkOuNumero: string;
  mensagemBoasVindas?: string;
  ativo: boolean;
  ordem: number;
}

export default function CanaisAdmin() {
  const { itens, carregando, erro, carregar, excluir } = useListaAdmin<Canal>("canais");
  const [busca, setBusca] = useState("");
  const [excluindo, setExcluindo] = useState<Canal | null>(null);
  const [excluindoRegistro, setExcluindoRegistro] = useState(false);
  const [erroExclusao, setErroExclusao] = useState("");

  const canaisFiltrados = itens.filter(
    (c) =>
      c.nome.toLowerCase().includes(busca.toLowerCase()) ||
      c.tipo.toLowerCase().includes(busca.toLowerCase()) ||
      c.linkOuNumero.toLowerCase().includes(busca.toLowerCase())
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

  const getTipoBadge = (tipo: string) => {
    switch (tipo.toLowerCase()) {
      case "whatsapp":
        return <span className="px-2.5 py-1 text-xs font-semibold rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 dark:bg-emerald-500/20 dark:text-emerald-300 dark:border-emerald-500/30">WhatsApp</span>;
      case "instagram":
        return <span className="px-2.5 py-1 text-xs font-semibold rounded-full bg-pink-50 text-pink-700 border border-pink-200 dark:bg-pink-500/20 dark:text-pink-300 dark:border-pink-500/30">Instagram</span>;
      case "telegram":
        return <span className="px-2.5 py-1 text-xs font-semibold rounded-full bg-sky-50 text-sky-700 border border-sky-200 dark:bg-sky-500/20 dark:text-sky-300 dark:border-sky-500/30">Telegram</span>;
      default:
        return <span className="px-2.5 py-1 text-xs font-semibold rounded-full bg-purple-50 text-purple-700 border border-purple-200 dark:bg-purple-500/20 dark:text-purple-300 dark:border-purple-500/30">Outro</span>;
    }
  };

  return (
    <AdminLayout>
      <ListaAdmin
        titulo="Canais de Atendimento"
        descricao="Gerencie os botões de contato (WhatsApp, Instagram, Telegram) exibidos no site"
        acao={
          <Link href="/admin/canais/novo">
            <Botao>+ Novo Canal</Botao>
          </Link>
        }
        colunas={[
          {
            rotulo: "Nome",
            render: (c) => (
              <Link href={`/admin/canais/${c.id}/editar`} className="font-semibold text-slate-900 dark:text-white hover:text-primary-600 dark:hover:text-primary-400 transition-colors">
                {c.nome}
              </Link>
            ),
          },
          { rotulo: "Tipo", render: (c) => getTipoBadge(c.tipo) },
          { rotulo: "Link / Número", render: (c) => <span className="text-sm text-slate-700 dark:text-slate-300 font-mono">{c.linkOuNumero}</span> },
          {
            rotulo: "Mensagem Boas-Vindas",
            render: (c) => (
              <span className="text-sm text-slate-600 dark:text-slate-400 truncate max-w-[200px] block" title={c.mensagemBoasVindas}>
                {c.mensagemBoasVindas || "-"}
              </span>
            ),
          },
          {
            rotulo: "Status",
            render: (c) => (c.ativo ? <Badge variante="sucesso">Ativo</Badge> : <Badge variante="erro">Inativo</Badge>),
          },
          {
            rotulo: "Ações",
            alinhamento: "direita",
            render: (c) => (
              <div className="flex items-center justify-end gap-3">
                <Link
                  href={`/admin/canais/${c.id}/editar`}
                  className="text-primary-400 hover:text-primary-300 font-medium text-sm transition-colors"
                >
                  Editar
                </Link>
                <button
                  onClick={() => setExcluindo(c)}
                  className="text-red-400 hover:text-red-300 font-medium text-sm transition-colors"
                >
                  Excluir
                </button>
              </div>
            ),
          },
        ]}
        itens={canaisFiltrados}
        chaveItem={(c) => c.id}
        carregando={carregando}
        erro={erro}
        busca={busca}
        placeholderBusca="Buscar canais..."
        aoBuscar={setBusca}
        aoTentarNovamente={carregar}
        iconeVazio={<IconeWhatsApp className="w-12 h-12 text-slate-500" />}
        textoVazio="Nenhum canal cadastrado"
        descricaoVazia={'Clique em "Novo Canal" para começar.'}
        textoVazioBusca="Nenhum canal encontrado"
        descricaoVaziaBusca="Tente buscar com outros termos."
      />

      <Modal
        aberto={!!excluindo}
        titulo="Excluir canal de atendimento"
        descricao={`Tem certeza que deseja excluir "${excluindo?.nome}"? Esta ação não pode ser desfeita.`}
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
