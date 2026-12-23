"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import AdminLayout from "@/componentes/AdminLayout";
import CabecalhoPagina from "@/componentes/admin/CabecalhoPagina";
import Badge from "@/componentes/ui/badge";
import Skeleton from "@/componentes/ui/skeleton";
import Botao from "@/componentes/ui/botao";
import { requisicaoApi } from "@/lib/api";

interface Contato {
  id: number;
  nome: string;
  email: string;
  telefone: string | null;
  empresa: string | null;
  assunto: string | null;
  mensagem: string;
  origem: string | null;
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

export default function DetalheContato() {
  const routeParams = useParams();
  const id = typeof routeParams?.id === "string" ? routeParams.id : Array.isArray(routeParams?.id) ? routeParams.id[0] : "";
  const [contato, setContato] = useState<Contato | null>(null);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState("");

  useEffect(() => {
    if (!id) return;
    (async () => {
      const resposta = await requisicaoApi<Contato>(`/admin/formularios/contato/${id}`);
      if (resposta.sucesso) {
        setContato(resposta.dados);
      } else {
        setErro(resposta.erro?.mensagem || "Erro ao carregar o contato.");
      }
      setCarregando(false);
    })();
  }, [id]);

  const atualizarStatus = async (status: string) => {
    if (!id) return;
    await requisicaoApi(`/admin/formularios/contato/${id}/status`, {
      method: "PUT",
      body: JSON.stringify({ status }),
    });
    setContato((c) => (c ? { ...c, status } : c));
  };

  if (carregando) {
    return (
      <AdminLayout>
        <div className="bg-white/5 border border-white/10 rounded-xl p-6 space-y-4">
          {[1, 2, 3, 4, 5].map((i) => (
            <Skeleton key={i} largura="w-full" altura="h-6" />
          ))}
        </div>
      </AdminLayout>
    );
  }

  if (erro) {
    return (
      <AdminLayout>
        <div className="p-4 rounded-xl bg-red-500/10 text-red-300 border border-red-500/30" role="alert">
          {erro}
        </div>
      </AdminLayout>
    );
  }

  if (!contato) return null;

  return (
    <AdminLayout>
      <CabecalhoPagina
        titulo={`Contato de ${contato.nome}`}
        descricao={new Date(contato.dataCriacao).toLocaleString("pt-BR")}
        acao={
          <Link href="/admin/contatos">
            <Botao variante="fantasma">Voltar para contatos</Botao>
          </Link>
        }
      />

      <div className="bg-white dark:bg-white/5 border border-slate-200/80 dark:border-white/10 rounded-2xl overflow-hidden mb-8 shadow-sm backdrop-blur-sm">
        <div className="p-6 md:p-8">
          <div className="flex flex-wrap items-center gap-3 mb-6">
            <Badge variante={statusVariante[contato.status] || "neutro"}>
              {statusLabels[contato.status] || contato.status}
            </Badge>
            <select
              value={contato.status}
              onChange={(e) => atualizarStatus(e.target.value)}
              aria-label="Alterar status do contato"
              className="px-2.5 py-1 rounded-lg text-xs font-semibold border border-slate-200 dark:border-ink-700 bg-white dark:bg-ink-800 text-slate-900 dark:text-white focus:border-primary-500 focus:ring-2 focus:ring-primary-500 transition-all shadow-sm"
            >
              {Object.entries(statusLabels).map(([valor, rotulo]) => (
                <option key={valor} value={valor}>
                  {rotulo}
                </option>
              ))}
            </select>
          </div>

          <dl className="grid grid-cols-1 sm:grid-cols-2 gap-6">
            <div>
              <dt className="text-xs font-semibold text-primary-700 dark:text-primary-300 uppercase tracking-wider mb-1">Nome</dt>
              <dd className="text-slate-900 dark:text-white font-medium">{contato.nome}</dd>
            </div>
            <div>
              <dt className="text-xs font-semibold text-primary-700 dark:text-primary-300 uppercase tracking-wider mb-1">Email</dt>
              <dd>
                <a href={`mailto:${contato.email}`} className="text-primary-600 dark:text-primary-400 hover:underline">
                  {contato.email}
                </a>
              </dd>
            </div>
            {contato.telefone && (
              <div>
                <dt className="text-xs font-semibold text-primary-700 dark:text-primary-300 uppercase tracking-wider mb-1">Telefone</dt>
                <dd className="text-slate-900 dark:text-white">{contato.telefone}</dd>
              </div>
            )}
            {contato.empresa && (
              <div>
                <dt className="text-xs font-semibold text-primary-700 dark:text-primary-300 uppercase tracking-wider mb-1">Empresa</dt>
                <dd className="text-slate-900 dark:text-white">{contato.empresa}</dd>
              </div>
            )}
            <div>
              <dt className="text-xs font-semibold text-primary-700 dark:text-primary-300 uppercase tracking-wider mb-1">Assunto</dt>
              <dd className="text-slate-900 dark:text-white">{contato.assunto || "-"}</dd>
            </div>
            <div>
              <dt className="text-xs font-semibold text-primary-700 dark:text-primary-300 uppercase tracking-wider mb-1">Origem</dt>
              <dd className="text-slate-900 dark:text-white">{contato.origem || "-"}</dd>
            </div>
          </dl>

          <div className="mt-8">
            <dt className="text-xs font-semibold text-primary-700 dark:text-primary-300 uppercase tracking-wider mb-2">Mensagem</dt>
            <dd className="bg-slate-50 dark:bg-ink-800/60 border border-slate-200 dark:border-white/5 rounded-xl p-5 text-slate-800 dark:text-ink-200 leading-relaxed whitespace-pre-wrap">
              {contato.mensagem}
            </dd>
          </div>
        </div>
      </div>
    </AdminLayout>
  );
}
