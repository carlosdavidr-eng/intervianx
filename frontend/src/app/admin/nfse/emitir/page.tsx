"use client";

import Link from "next/link";
import AdminLayout from "@/componentes/AdminLayout";
import CabecalhoPagina from "@/componentes/admin/CabecalhoPagina";
import Botao from "@/componentes/ui/botao";
import FormularioEmissaoNfse from "@/componentes/admin/formularios/FormularioEmissaoNfse";

export default function EmitirNovaNfsePage() {
  return (
    <AdminLayout>
      <div className="space-y-6">
        <CabecalhoPagina
          titulo="Emitir Nova NFS-e Padrão Nacional (DPS v1.01)"
          descricao="Preenchimento assistido com busca automática de CNPJ/CEP, catálogo oficial CNAE (IBGE) × LC 116/03 × NBS e apuração da Reforma Tributária 2026 (IBS/CBS)."
          acao={
            <Link href="/admin/nfse">
              <Botao type="button" variante="secundario">
                ← Voltar ao Cockpit NFS-e
              </Botao>
            </Link>
          }
        />

        <FormularioEmissaoNfse />
      </div>
    </AdminLayout>
  );
}
