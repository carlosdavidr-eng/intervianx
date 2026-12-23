"use client";

import Link from "next/link";
import AdminLayout from "@/componentes/AdminLayout";
import CabecalhoPagina from "@/componentes/admin/CabecalhoPagina";
import Botao from "@/componentes/ui/botao";
import FormularioCliente from "@/componentes/admin/clientes/FormularioCliente";

export default function NovoClientePage() {
  return (
    <AdminLayout>
      <div className="space-y-6 max-w-6xl mx-auto">
        <CabecalhoPagina
          titulo="Cadastrar Novo Cliente / Tomador de Serviço"
          descricao="Preenchimento inteligente com consulta automática de CNPJ na base pública da Receita Federal, enriquecimento de CEP e código IBGE de 7 dígitos para NFS-e Nacional."
          acao={
            <Link href="/admin/clientes">
              <Botao type="button" variante="secundario">
                ← Voltar para Lista de Clientes
              </Botao>
            </Link>
          }
        />

        <FormularioCliente />
      </div>
    </AdminLayout>
  );
}

