"use client";

import { useParams } from "next/navigation";
import AdminLayout from "@/componentes/AdminLayout";
import FormularioDepoimento from "@/componentes/admin/formularios/FormularioDepoimento";

export default function EditarDepoimentoPage() {
  const routeParams = useParams();
  const id =
    typeof routeParams?.id === "string"
      ? routeParams.id
      : Array.isArray(routeParams?.id)
      ? routeParams.id[0]
      : "";

  return (
    <AdminLayout>
      <FormularioDepoimento id={id} />
    </AdminLayout>
  );
}

