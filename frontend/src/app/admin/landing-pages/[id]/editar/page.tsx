"use client";

import { useParams } from "next/navigation";
import AdminLayout from "@/componentes/AdminLayout";
import FormularioLandingPage from "@/componentes/admin/formularios/FormularioLandingPage";

export default function EditarLandingPageAdmin() {
  const routeParams = useParams();
  const id =
    typeof routeParams?.id === "string"
      ? routeParams.id
      : Array.isArray(routeParams?.id)
      ? routeParams.id[0]
      : "";

  return (
    <AdminLayout>
      <FormularioLandingPage id={id} />
    </AdminLayout>
  );
}

