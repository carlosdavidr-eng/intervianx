"use client";

import AdminLayout from "@/componentes/AdminLayout";
import FormularioUsuario from "@/componentes/admin/formularios/FormularioUsuario";

export default function NovoUsuario() {
  return (
    <AdminLayout>
      <FormularioUsuario />
    </AdminLayout>
  );
}