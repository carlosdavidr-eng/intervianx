"use client";

import React, { useState } from "react";
import Link from "next/link";

export function Rodape() {
  const [maisOpcoesAberto, setMaisOpcoesAberto] = useState(false);

  function acionarVLibras() {
    if (typeof window === "undefined") return;
    const btn = document.querySelector<HTMLElement>("[vw-access-button]");
    if (btn) {
      btn.click();
      return;
    }
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  return (
    <footer className="relative bg-[#283583] text-white overflow-hidden">
      {/* Brilho óptico sutil (Dezembro 2026 — sem poluir a leitura) */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-28 right-1/4 h-72 w-72 rounded-full bg-[#88D1F5]/10 blur-3xl"
      />

      {/* 1. FAIXA SUPERIOR EXPANSÍVEL: "Mais opções ▾" */}
      <div className="border-b border-white/12 bg-black/10">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <button
            type="button"
            onClick={() => setMaisOpcoesAberto((v) => !v)}
            aria-expanded={maisOpcoesAberto}
            className="w-full py-3.5 flex items-center justify-center gap-2 text-sm font-semibold text-white/95 hover:text-[#88D1F5] transition-colors"
          >
            <span>Mais opções</span>
            <svg
              className={`h-4 w-4 transition-transform duration-300 ${maisOpcoesAberto ? "rotate-180" : ""}`}
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
              aria-hidden="true"
            >
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.2} d="M19 9l-7 7-7-7" />
            </svg>
          </button>

          {maisOpcoesAberto && (
            <div className="pb-6 pt-2 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 text-xs border-t border-white/10">
              <div className="rounded-2xl bg-white/[0.06] border border-white/10 p-4">
                <p className="font-bold uppercase tracking-wider text-[#88D1F5] mb-2">Cidades Atendidas</p>
                <ul className="space-y-1.5 text-white/90">
                  <li><Link href="/cobertura" className="hover:text-[#88D1F5] transition-colors">Barra do Garças - MT</Link></li>
                  <li><Link href="/cobertura" className="hover:text-[#88D1F5] transition-colors">Pontal do Araguaia - MT</Link></li>
                  <li><Link href="/cobertura" className="hover:text-[#88D1F5] transition-colors">Aragarças - GO</Link></li>
                  <li><Link href="/zona-rural" className="hover:text-[#88D1F5] transition-colors">Zona Rural &amp; Vale do Araguaia</Link></li>
                </ul>
              </div>
              <div className="rounded-2xl bg-white/[0.06] border border-white/10 p-4">
                <p className="font-bold uppercase tracking-wider text-[#88D1F5] mb-2">Planos Fibra B2C</p>
                <ul className="space-y-1.5 text-white/90">
                  <li><Link href="/assinar" className="hover:text-[#88D1F5] transition-colors">Fibra Ultra 600MB a 900MB (InterviaTV + HBO Max)</Link></li>
                  <li><Link href="/servicos#catalogo-planos" className="hover:text-[#88D1F5] transition-colors">Residencial &amp; PME 500MB a 900MB (Wi-Fi 6G)</Link></li>
                  <li><Link href="/assinar" className="hover:text-[#88D1F5] transition-colors">Ver todos os 24 planos e assinar</Link></li>
                </ul>
              </div>
              <div className="rounded-2xl bg-white/[0.06] border border-white/10 p-4">
                <p className="font-bold uppercase tracking-wider text-[#88D1F5] mb-2">Empresas &amp; Agronegócio</p>
                <ul className="space-y-1.5 text-white/90">
                  <li><Link href="/planos-empresas" className="hover:text-[#88D1F5] transition-colors">Banda Larga Empresarial CNPJ</Link></li>
                  <li><Link href="/planos-empresas" className="hover:text-[#88D1F5] transition-colors">Link Dedicado + IP Fixo + SLA</Link></li>
                  <li><Link href="/zona-rural" className="hover:text-[#88D1F5] transition-colors">Zona Rural &amp; Agronegócio</Link></li>
                  <li><Link href="/zona-rural" className="hover:text-[#88D1F5] transition-colors">Pontos Via Rádio &amp; Torres de Acesso</Link></li>
                </ul>
              </div>
              <div className="rounded-2xl bg-white/[0.06] border border-white/10 p-4">
                <p className="font-bold uppercase tracking-wider text-[#88D1F5] mb-2">Diagnóstico &amp; Rede</p>
                <ul className="space-y-1.5 text-white/90">
                  <li><Link href="/teste-de-velocidade" className="hover:text-[#88D1F5] transition-colors">Teste de Velocidade Oficial</Link></li>
                  <li><Link href="/status" className="hover:text-[#88D1F5] transition-colors">Status da Rede em Tempo Real</Link></li>
                  <li><Link href="/cobertura" className="hover:text-[#88D1F5] transition-colors">Consultar Cobertura por GPS / CEP</Link></li>
                  <li><Link href="/indique" className="hover:text-[#88D1F5] transition-colors">Programa Indique a Intervia</Link></li>
                </ul>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* 2. CORPO PRINCIPAL EM 4 COLUNAS (ESTILO TELECOM MODERNO DEZ/2026) */}
      <div className="relative mx-auto max-w-7xl px-4 sm:px-6 py-12 lg:py-14 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-10">
        {/* Coluna 1: Acesso Rápido */}
        <div className="lg:col-span-3">
          <h3 className="text-sm font-bold text-white tracking-wide mb-4">Acesso rápido</h3>
          <ul className="space-y-2.5 text-sm text-[#88D1F5]">
            <li><Link href="/sac-duvidas-reclamacoes" className="hover:text-white underline-offset-4 hover:underline transition-colors">SAC - Dúvidas e Reclamações</Link></li>
            <li><Link href="/sac-duvidas-reclamacoes" className="hover:text-white underline-offset-4 hover:underline transition-colors">2ª via de fatura &amp; Pix</Link></li>
            <li><Link href="/servicos" className="hover:text-white underline-offset-4 hover:underline transition-colors">Planos Residenciais Fibra</Link></li>
            <li><Link href="/planos-empresas" className="hover:text-white underline-offset-4 hover:underline transition-colors">Empresas &amp; Link Dedicado</Link></li>
            <li><Link href="/zona-rural" className="hover:text-white underline-offset-4 hover:underline transition-colors">Zona Rural &amp; Agronegócio</Link></li>
            <li><Link href="/cobertura" className="hover:text-white underline-offset-4 hover:underline transition-colors">Verificar Cobertura (GPS / CEP)</Link></li>
            <li><Link href="/teste-de-velocidade" className="hover:text-white underline-offset-4 hover:underline transition-colors">Teste de Velocidade</Link></li>
            <li><Link href="/status" className="hover:text-white underline-offset-4 hover:underline transition-colors">Status da Rede</Link></li>
          </ul>
        </div>

        {/* Coluna 2: Regulatório e Acessibilidade */}
        <div className="lg:col-span-3">
          <h3 className="text-sm font-bold text-white tracking-wide mb-4">Regulatório e Acessibilidade</h3>
          <ul className="space-y-2.5 text-sm text-[#88D1F5]">
            <li><Link href="/scm-anatel" className="hover:text-white underline-offset-4 hover:underline transition-colors">Outorga SCM / Anatel (Ato 2.104/2012)</Link></li>
            <li><Link href="/termos-de-uso" className="hover:text-white underline-offset-4 hover:underline transition-colors">Contratos SCM e Regulamentos</Link></li>
            <li><Link href="/politica-de-privacidade" className="hover:text-white underline-offset-4 hover:underline transition-colors">Política de Privacidade (LGPD)</Link></li>
            <li><Link href="/politica-de-cookies" className="hover:text-white underline-offset-4 hover:underline transition-colors">Política de Cookies</Link></li>
            <li><Link href="/direitos-do-titular" className="hover:text-white underline-offset-4 hover:underline transition-colors">Portal de Privacidade (Art. 18)</Link></li>
            <li><Link href="/seguranca-da-informacao" className="hover:text-white underline-offset-4 hover:underline transition-colors">Segurança Cibernética (R-Ciber)</Link></li>
            <li>
              <button
                type="button"
                onClick={acionarVLibras}
                className="text-left hover:text-white underline-offset-4 hover:underline transition-colors"
              >
                Acessibilidade &amp; Tradutor em Libras
              </button>
            </li>
          </ul>
        </div>

        {/* Coluna 3: Institucional */}
        <div className="lg:col-span-2">
          <h3 className="text-sm font-bold text-white tracking-wide mb-4">Institucional</h3>
          <ul className="space-y-2.5 text-sm text-[#88D1F5]">
            <li><Link href="/quem-somos" className="hover:text-white underline-offset-4 hover:underline transition-colors">Quem Somos</Link></li>
            <li><Link href="/intervia-e-voce" className="hover:text-white underline-offset-4 hover:underline transition-colors">Intervia e Você (Notícias &amp; Social)</Link></li>
            <li><Link href="/assinar" className="hover:text-white underline-offset-4 hover:underline transition-colors">Assinar Agora (Catálogo)</Link></li>
            <li><Link href="/indique" className="hover:text-white underline-offset-4 hover:underline transition-colors">Indique a Intervia</Link></li>
            <li>
              <a href="https://wa.me/5566984130316" target="_blank" rel="noopener noreferrer" className="hover:text-white underline-offset-4 hover:underline transition-colors">
                WhatsApp: (66) 9 8413-0316
              </a>
            </li>
            <li>
              <a href="tel:+5566996808161" className="hover:text-white underline-offset-4 hover:underline transition-colors">
                Ligação: (66) 9 9680-8161
              </a>
            </li>
            <li>
              <a href="mailto:adm@intervia.net.br" className="hover:text-white underline-offset-4 hover:underline transition-colors">
                adm@intervia.net.br
              </a>
            </li>
          </ul>
        </div>

        {/* Coluna 4: Card Glass Moderno — Autoatendimento & Canais Intervia */}
        <div className="lg:col-span-4">
          <div className="rounded-2xl border border-white/15 bg-white/[0.07] backdrop-blur-md p-6 shadow-xl">
            <Link href="/" aria-label="Intervia Fibra Óptica">
              <img
                src="/imagens/marca/intervia-principal-negativa-azul-claro.svg"
                alt="Intervia"
                className="h-9 w-auto"
              />
            </Link>
            <p className="mt-3 text-sm text-white/90 leading-relaxed">
              <strong>A internet do seu jeito.</strong> Fibra óptica residencial, Link Dedicado B2B e soluções para Zona
              Rural com atendimento rápido em Barra do Garças, Pontal do Araguaia e Aragarças.
            </p>
            <div className="mt-5 flex flex-col sm:flex-row lg:flex-col gap-2.5">
              <Link
                href="/sac-duvidas-reclamacoes"
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-white hover:bg-[#F8FAFC] px-4 py-2.5 text-sm font-bold text-[#283583] shadow-sm transition-colors"
              >
                <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                </svg>
                Acessar SAC - Dúvidas e Reclamações
              </Link>
              <a
                href="https://wa.me/5566984130316"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-2 rounded-xl border border-[#88D1F5]/45 bg-white/10 hover:bg-white/20 px-4 py-2.5 text-sm font-semibold text-white transition-colors"
              >
                Atendimento via WhatsApp
              </a>
            </div>
          </div>
        </div>
      </div>

      {/* 3. FAIXA INFERIOR PROFUNDA (#1B2461 — REDES SOCIAIS, PRIVACIDADE & DADOS LEGAIS) */}
      <div className="bg-[#1B2461] border-t border-white/10">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 py-6 space-y-4">
          {/* Linha de Redes Sociais */}
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex flex-wrap items-center gap-3">
              <span className="text-sm font-bold text-white">Siga @intervianet</span>
              <div className="flex items-center gap-2">
                <a
                  href="https://www.instagram.com/intervianet/"
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="Instagram @intervianet"
                  className="flex h-9 w-9 items-center justify-center rounded-full bg-white/10 hover:bg-white hover:text-[#283583] text-white transition-all"
                >
                  <svg className="h-4 w-4" fill="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                    <path d="M7.75 2h8.5A5.75 5.75 0 0122 7.75v8.5A5.75 5.75 0 0116.25 22h-8.5A5.75 5.75 0 012 16.25v-8.5A5.75 5.75 0 017.75 2zm0 1.8A3.95 3.95 0 003.8 7.75v8.5a3.95 3.95 0 003.95 3.95h8.5a3.95 3.95 0 003.95-3.95v-8.5a3.95 3.95 0 00-3.95-3.95h-8.5zm8.9 1.35a1.15 1.15 0 110 2.3 1.15 1.15 0 010-2.3zM12 7a5 5 0 110 10 5 5 0 010-10zm0 1.8A3.2 3.2 0 1012 15.2 3.2 3.2 0 0012 8.8z" />
                  </svg>
                </a>
                <a
                  href="https://www.facebook.com/interviainternet/"
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="Facebook Intervia"
                  className="flex h-9 w-9 items-center justify-center rounded-full bg-white/10 hover:bg-white hover:text-[#283583] text-white transition-all"
                >
                  <svg className="h-4 w-4" fill="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                    <path d="M13.5 22v-8.2h2.75l.41-3.2H13.5V8.55c0-.93.26-1.56 1.59-1.56h1.7V4.13c-.29-.04-1.3-.13-2.47-.13-2.44 0-4.12 1.49-4.12 4.23v2.37H7.44v3.2h2.76V22h3.3z" />
                  </svg>
                </a>
                <a
                  href="https://www.youtube.com/channel/UCl6l5i8oV6FYjhfgfDwc62Q"
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="YouTube Intervia"
                  className="flex h-9 w-9 items-center justify-center rounded-full bg-white/10 hover:bg-white hover:text-[#283583] text-white transition-all"
                >
                  <svg className="h-4 w-4" fill="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                    <path d="M23.5 6.2a3 3 0 00-2.1-2.1C19.5 3.5 12 3.5 12 3.5s-7.5 0-9.4.6A3 3 0 00.5 6.2 31.4 31.4 0 000 12a31.4 31.4 0 00.5 5.8 3 3 0 002.1 2.1c1.9.6 9.4.6 9.4.6s7.5 0 9.4-.6a3 3 0 002.1-2.1A31.4 31.4 0 0024 12a31.4 31.4 0 00-.5-5.8zM9.6 15.6V8.4l6.3 3.6-6.3 3.6z" />
                  </svg>
                </a>
                <a
                  href="https://wa.me/5566984130316"
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="WhatsApp Intervia"
                  className="flex h-9 w-9 items-center justify-center rounded-full bg-white/10 hover:bg-[#25D366] text-white transition-all"
                >
                  <svg className="h-4 w-4" fill="currentColor" viewBox="0 0 32 32" aria-hidden="true">
                    <path d="M16.004 3.2c-7.058 0-12.8 5.742-12.8 12.8 0 2.256.59 4.46 1.71 6.404L3.2 28.8l6.554-1.718a12.74 12.74 0 006.25 1.618h.006c7.056 0 12.794-5.742 12.794-12.8 0-3.42-1.332-6.634-3.75-9.052A12.712 12.712 0 0016.004 3.2z" />
                  </svg>
                </a>
              </div>
            </div>

            {/* Links de Privacidade + Selo Anatel */}
            <div className="flex flex-wrap items-center gap-4 text-xs text-[#88D1F5]">
              <Link href="/politica-de-privacidade" className="hover:text-white underline">
                Política de Privacidade
              </Link>
              <Link href="/direitos-do-titular" className="hover:text-white underline">
                Portal de Privacidade (LGPD)
              </Link>
              <Link href="/scm-anatel" className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1 text-white font-semibold hover:bg-white/20 transition-colors">
                Anatel SCM · Ato nº 2.104/2012
              </Link>
            </div>
          </div>

          {/* Linha Jurídica Oficial */}
          <div className="pt-3 border-t border-white/15 flex flex-col md:flex-row md:items-center justify-between gap-2 text-xs text-white/95">
            <p className="text-xs text-white/95 leading-relaxed">
              © {new Date().getFullYear()} INTERVIA SOLUCOES DE INFORMATICA LTDA. Todos os direitos reservados — CNPJ:
              10.388.952/0001-88 — Rua C, Quadra 32, Lote 14, Jardim Ouro Fino, Barra do Garças - MT, CEP 78.600-584.
            </p>
            <span className="text-[#88D1F5] whitespace-nowrap font-semibold">
              CNAE 61.10-8-03 · SCM
            </span>
          </div>
        </div>
      </div>
    </footer>
  );
}

export default Rodape;
