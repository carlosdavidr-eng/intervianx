"use client";

import AdminLayout from "@/componentes/AdminLayout";
import CabecalhoPagina from "@/componentes/admin/CabecalhoPagina";
import PainelGoogleBusiness from "@/componentes/admin/PainelGoogleBusiness";

export default function AdminGoogleBusinessPage() {
  return (
    <AdminLayout>
      <CabecalhoPagina
        titulo="Google Business Profile & SEO Local (Vale do Araguaia)"
        descricao="Gestão bidirecional do perfil confirmado Intervia (Location #10891585428540635675 • FID 11779331366005376259) para Barra do Garças - MT, Pontal do Araguaia - MT e Aragarças - GO"
      />
      <PainelGoogleBusiness />
    </AdminLayout>
  );
}
