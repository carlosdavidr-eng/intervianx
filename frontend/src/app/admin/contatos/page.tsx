"use client";

import { useState } from "react";
import Link from "next/link";
import AdminLayout from "@/componentes/AdminLayout";
import ListaAdmin from "@/componentes/admin/ListaAdmin";
import Badge from "@/componentes/ui/badge";
import { useListaAdmin } from "@/componentes/hooks/useListaAdmin";
import { requisicaoApi } from "@/lib/api";
import { IconeEmail } from "@/componentes/ui/IconesModernos";

interface Contato {
  id: number;
  nome: string;
  email: string;
  telefone: string | null;
  empresa: string | null;
  assunto: string | null;
  status: string;
  dataCriacao: string;
}

const statusLabels: Record<string, string> = {
  novo: "Novo",
  em_andamento: "Em andamento",
  respondido: "Respondido",
  arquivado: "Arquivado",
};

const statusVariante: Record<string, "informacao" | "atencao" | "sucesso" | "neutro"> = {
  novo: "informacao",
  em_andamento: "atencao",
  respondido: "sucesso",
  arquivado: "neutro",
};

export default function ContatosAdmin() {
  const { itens, carregando, erro, carregar } = useListaAdmin<Contato>("formularios/contato");
  const [busca, setBusca] = useState("");
  const [atualizandoStatus, setAtualizandoStatus] = useState<number | null>(null);

  const filtrados = itens.filter(
    (c) =>
      c.nome.toLowerCase().includes(busca.toLowerCase()) ||
      c.email.toLowerCase().includes(busca.toLowerCase())
  );

  const atualizarStatus = async (id: number, status: string) => {
    setAtualizandoStatus(id);
    await requisicaoApi(`/admin/formularios/contato/${id}/status`, {
      method: "PUT",
      body: JSON.stringify({ status }),
    });
    await carregar();
    setAtualizandoStatus(null);
  };

  return (
    <AdminLayout>
      <ListaAdmin
        titulo="Contatos"
        descricao="Mensagens recebidas pelo site"
        colunas={[
          {
            rotulo: "Nome",
            render: (c) => (
              <div>
                <div className="font-semibold text-slate-900 dark:text-white">{c.nome}</div>
                {c.empresa && <div className="text-sm text-slate-500 dark:text-slate-400">{c.empresa}</div>}
              </div>
            ),
          },
          { rotulo: "Email", render: (c) => <span className="text-slate-700 dark:text-slate-300 text-sm">{c.email}</span> },
          { rotulo: "Assunto", render: (c) => <span className="text-slate-700 dark:text-slate-300 text-sm">{c.assunto || "-"}</span> },
          {
            rotulo: "Status",
            render: (c) => (
              <div className="flex items-center gap-2">
                <Badge variante={statusVariante[c.status] || "neutro"}>{statusLabels[c.status] || c.status}</Badge>
                <select
                  value={c.status}
                  onChange={(e) => atualizarStatus(c.id, e.target.value)}
                  disabled={atualizandoStatus === c.id}
                  aria-label={`Alterar status de ${c.nome}`}
                  className="px-2 py-1 rounded-lg text-xs font-semibold border border-slate-300 dark:border-ink-700 bg-white dark:bg-ink-800 text-slate-900 dark:text-white focus:border-primary-500 focus:ring-2 focus:ring-primary-500 transition-all disabled:opacity-50"
                >
                  {Object.entries(statusLabels).map(([valor, rotulo]) => (
                    <option key={valor} value={valor}>
                      {rotulo}
                    </option>
                  ))}
                </select>
              </div>
            ),
          },
          { rotulo: "Data", render: (c) => <span className="text-slate-600 dark:text-slate-400 text-sm">{new Date(c.dataCriacao).toLocaleDateString("pt-BR")}</span> },
          {
            rotulo: "Ações",
            alinhamento: "direita",
            render: (c) => (
              <div className="flex items-center justify-end gap-3">
                <Link
                  href={`/admin/contatos/${c.id}`}
                  className="text-primary-400 hover:text-primary-300 font-medium text-sm transition-colors"
                >
                  Ver detalhes
                </Link>
              </div>
            ),
          },
        ]}
        itens={filtrados}
        chaveItem={(c) => c.id}
        carregando={carregando}
        erro={erro}
        busca={busca}
        placeholderBusca="Buscar contatos..."
        aoBuscar={setBusca}
        aoTentarNovamente={carregar}
        iconeVazio={<IconeEmail className="w-12 h-12 text-slate-500" />}
        textoVazio="Nenhum contato recebido"
        descricaoVazia="As mensagens recebidas pelo formulário de contato aparecerão aqui."
        textoVazioBusca="Nenhum contato encontrado"
        descricaoVaziaBusca="Tente buscar com outros termos."
      />
    </AdminLayout>
  );
}