"use client";

import { use } from "react";
import Link from "next/link";
import AdminLayout from "@/componentes/AdminLayout";
import CabecalhoPagina from "@/componentes/admin/CabecalhoPagina";
import Botao from "@/componentes/ui/botao";
import FormularioEmissaoNfse from "@/componentes/admin/formularios/FormularioEmissaoNfse";

export default function EditarRascunhoNfsePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const emissaoId = Number(id);

  return (
    <AdminLayout>
      <div className="space-y-6">
        <CabecalhoPagina
          titulo={`Editar Rascunho / DPS #${emissaoId}`}
          descricao="Atualize os dados do tomador, enquadramento CNAE/LC 116 ou valores antes de transmitir para a Sefin Nacional."
          acao={
            <Link href={`/admin/nfse/${emissaoId}`}>
              <Botao type="button" variante="secundario">
                ← Voltar aos Detalhes da Nota
              </Botao>
            </Link>
          }
        />

        <FormularioEmissaoNfse emissaoId={emissaoId} />
      </div>
    </AdminLayout>
  );
}
