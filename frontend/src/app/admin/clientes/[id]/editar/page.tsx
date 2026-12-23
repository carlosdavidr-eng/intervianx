"use client";

import { use } from "react";
import Link from "next/link";
import AdminLayout from "@/componentes/AdminLayout";
import CabecalhoPagina from "@/componentes/admin/CabecalhoPagina";
import Botao from "@/componentes/ui/botao";
import FormularioCliente from "@/componentes/admin/clientes/FormularioCliente";

interface EditarClientePageProps {
  params: Promise<{ id: string }>;
}

export default function EditarClientePage({ params }: EditarClientePageProps) {
  const resolvedParams = use(params);
  const clienteId = resolvedParams.id;

  return (
    <AdminLayout>
      <div className="space-y-6 max-w-6xl mx-auto">
        <CabecalhoPagina
          titulo={`Editar Dados Cadastrais & Fiscais do Cliente #${clienteId}`}
          descricao="Atualize dados oficiais, regime tributário, parâmetros de retenção fiscal e endereço nacional vinculado ao IBGE."
          acao={
            <Link href="/admin/clientes">
              <Botao type="button" variante="secundario">
                ← Voltar para Lista de Clientes
              </Botao>
            </Link>
          }
        />

        <FormularioCliente clienteId={clienteId} />
      </div>
    </AdminLayout>
  );
}

