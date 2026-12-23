"use client";

import React from "react";
import Link from "next/link";

const planosDestaque = [
  {
    titulo: "Fibra 400 Mega",
    categoria: "Residencial B2C",
    resumo: "100% fibra óptica FTTH com Wi-Fi Dual Band incluso e instalação rápida.",
    href: "/contato?plano=400+Mega",
  },
  {
    titulo: "Fibra 600 Mega + Wi-Fi 6",
    categoria: "Mais Vendido",
    resumo: "Ultra velocidade com Wi-Fi 6, baixa latência e opção Wi-Fi Mesh.",
    href: "/contato?plano=600+Mega",
  },
  {
    titulo: "Fibra 1 Giga Ultra",
    categoria: "Máxima Velocidade",
    resumo: "1000 Mega para casas inteligentes, criadores e múltiplos dispositivos.",
    href: "/contato?plano=1+Giga",
  },
  {
    titulo: "Link Dedicado B2B",
    categoria: "Empresarial CNPJ",
    resumo: "Banda 100% garantida e simétrica, IP Fixo e SLA contratual.",
    href: "/planos-empresas",
  },
];

export default function GradeServicosOficiais() {
  return (
    <section className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
      {planosDestaque.map((item) => (
        <div key={item.titulo} className="rounded-2xl border border-[#BDBCBC] bg-white p-5 flex flex-col justify-between">
          <div>
            <span className="inline-block rounded-full bg-[#283583]/10 px-2.5 py-1 text-xs font-semibold text-[#283583]">
              {item.categoria}
            </span>
            <h3 className="mt-3 text-lg font-bold text-[#283583]">{item.titulo}</h3>
            <p className="mt-2 text-sm text-[#4A4A49]">{item.resumo}</p>
          </div>
          <Link
            href={item.href}
            className="mt-5 inline-flex items-center justify-center rounded-xl bg-[#283583] hover:bg-[#1e2866] px-4 py-2.5 text-sm font-semibold text-white transition-colors"
          >
            Contratar agora
          </Link>
        </div>
      ))}
    </section>
  );
}
