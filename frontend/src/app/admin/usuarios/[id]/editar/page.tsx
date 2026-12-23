"use client";

import { useParams } from "next/navigation";
import AdminLayout from "@/componentes/AdminLayout";
import FormularioUsuario from "@/componentes/admin/formularios/FormularioUsuario";

export default function EditarUsuario() {
  const routeParams = useParams();
  const id = typeof routeParams?.id === "string" ? routeParams.id : Array.isArray(routeParams?.id) ? routeParams.id[0] : "";

  return (
    <AdminLayout>
      <FormularioUsuario id={id} />
    </AdminLayout>
  );
}
