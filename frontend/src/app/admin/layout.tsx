import type { Metadata, Viewport } from "next";
import BannerPWAAdmin from "@/componentes/pwa/BannerPWAAdmin";

export const metadata: Metadata = {
  title: {
    default: "Área Administrativa | Intervia",
    template: "%s | Admin Intervia",
  },
  description: "Painel administrativo corporativo INTERVIA SOLUCOES DE INFORMATICA LTDA.",
  manifest: "/manifest-admin.webmanifest",
  robots: {
    index: false,
    follow: false,
  },
  appleWebApp: {
    capable: true,
    title: "Intervia Admin",
    statusBarStyle: "black-translucent",
  },
};

export const viewport: Viewport = {
  themeColor: "#09090B",
};

export default function AdminRootLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      {children}
      <BannerPWAAdmin />
    </>
  );
}
