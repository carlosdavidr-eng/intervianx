import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Diagnóstico Interno",
  robots: { index: false, follow: false },
};

export default function TesteBancoLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
