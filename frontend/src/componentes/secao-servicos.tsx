"use client";

import Link from "next/link";
import { useReveal } from "@/componentes/hooks/useReveal";
import Conteiner from "./layout/conteiner";

const servicos = [
  {
    titulo: "Desenvolvimento Web",
    descricao: "Sites e aplicações web modernas, responsivas e otimizadas para SEO.",
    icone: (
      <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 20l4-16m4 4l4 4-4 4M6 16l-4-4 4-4" />
      </svg>
    ),
  },
  {
    titulo: "Aplicativos Mobile",
    descricao: "Apps nativos e híbridos para iOS e Android com excelente UX.",
    icone: (
      <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 18h.01M8 21h8a2 2 0 002-2V5a2 2 0 00-2-2H8a2 2 0 00-2 2v14a2 2 0 002 2z" />
      </svg>
    ),
  },
  {
    titulo: "Consultoria TI",
    descricao: "Consultoria especializada em transformação digital e arquitetura de software.",
    icone: (
      <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
      </svg>
    ),
  },
];

export default function SecaoServicos() {
  const { ref, isVisible } = useReveal();

  return (
    <section className="py-20 bg-surface-50">
      <Conteiner>
        <div className="text-center mb-16">
          <h2 className="mb-4">Nossos Serviços</h2>
          <p className="text-xl text-ink-500 max-w-2xl mx-auto">
            Oferecemos soluções completas para seu negócio digital
          </p>
        </div>

        <div ref={ref} className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
          {servicos.map((servico, index) => (
            <div
              key={servico.titulo}
              className={`
                cartao p-8
                transition-all duration-500 ease-soft
                ${isVisible ? "opacity-100 translate-y-0" : "opacity-0 translate-y-8"}
              `}
              style={{ transitionDelay: `${index * 100}ms` }}
            >
              <div className="w-12 h-12 bg-primary-100 rounded-lg flex items-center justify-center mb-4 text-primary-600">
                {servico.icone}
              </div>
              <h3 className="text-xl font-semibold mb-2">{servico.titulo}</h3>
              <p className="text-ink-500 mb-4">{servico.descricao}</p>
              <div className="flex items-center justify-between gap-3">
                <Link href="/servicos" className="text-primary-600 font-semibold inline-flex items-center gap-1 hover:gap-2 transition-all duration-150">
                  Saiba mais
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                  </svg>
                </Link>
                <Link href="/contato" className="text-xs font-bold px-3 py-1.5 rounded-lg bg-primary-600/10 text-primary-600 hover:bg-primary-600 hover:text-white transition-colors">
                  Agendar →
                </Link>
              </div>
            </div>
          ))}
        </div>
      </Conteiner>
    </section>
  );
}
