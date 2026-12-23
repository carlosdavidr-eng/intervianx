"use client";

import AdminLayout from "@/componentes/AdminLayout";
import FormularioDepoimento from "@/componentes/admin/formularios/FormularioDepoimento";

export default function NovoDepoimentoPage() {
  return (
    <AdminLayout>
      <FormularioDepoimento />
    </AdminLayout>
  );
}

