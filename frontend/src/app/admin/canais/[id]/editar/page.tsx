"use client";

import { useParams } from "next/navigation";
import AdminLayout from "@/componentes/AdminLayout";
import FormularioCanal from "@/componentes/admin/formularios/FormularioCanal";

export default function EditarCanal() {
  const routeParams = useParams();
  const id = typeof routeParams?.id === "string" ? routeParams.id : Array.isArray(routeParams?.id) ? routeParams.id[0] : "";

  return (
    <AdminLayout>
      <FormularioCanal id={id} />
    </AdminLayout>
  );
}
