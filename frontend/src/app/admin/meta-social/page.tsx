"use client";

import AdminLayout from "@/componentes/AdminLayout";
import CabecalhoPagina from "@/componentes/admin/CabecalhoPagina";
import PainelMetaSocial from "@/componentes/admin/PainelMetaSocial";

export default function AdminMetaSocialPage() {
  return (
    <AdminLayout>
      <CabecalhoPagina
        titulo="Meta Social Insights — Instagram Business & Facebook Page"
        descricao="Inteligência analítica & Social Studio via Meta Graph API v27.0 (Alcance, Reels, Carrosséis, Agendamento, Publicação e Demografia Regional no Vale do Araguaia)"
      />
      <PainelMetaSocial />
    </AdminLayout>
  );
}
