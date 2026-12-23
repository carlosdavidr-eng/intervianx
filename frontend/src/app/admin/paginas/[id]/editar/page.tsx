"use client";

import { useParams } from "next/navigation";
import AdminLayout from "@/componentes/AdminLayout";
import FormularioPagina from "@/componentes/admin/formularios/FormularioPagina";

export default function EditarPagina() {
  const routeParams = useParams();
  const id = typeof routeParams?.id === "string" ? routeParams.id : Array.isArray(routeParams?.id) ? routeParams.id[0] : "";

  return (
    <AdminLayout>
      <FormularioPagina id={id} />
    </AdminLayout>
  );
}
