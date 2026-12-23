import React from "react";
import Link from "next/link";

export function BentoSolucoesIsp() {
  return (
    <section className="border-y border-[#BDBCBC]/60 dark:border-slate-800 bg-[#F8FAFC] dark:bg-[#0B1124] py-16 sm:py-20 px-4 sm:px-6">
      <div className="mx-auto max-w-7xl">
        <p className="text-sm font-semibold uppercase tracking-wider text-[#0086CD] dark:text-[#88D1F5]">
          Ecossistema Digital Intervia
        </p>
        <h2 className="mt-1.5 text-3xl sm:text-4xl font-semibold text-[#283583] dark:text-white">
          Autoatendimento e ferramentas em um clique
        </h2>

        {/* Bento Grid Assimétrico (Dezembro 2026) */}
        <div className="mt-10 grid grid-cols-1 md:grid-cols-6 gap-5">
          {/* Card 1 (Destaque 3 colunas): Teste de Velocidade */}
          <Link
            href="/teste-de-velocidade"
            className="md:col-span-3 group rounded-3xl bg-[#283583] p-7 text-white shadow-lg hover:-translate-y-1 transition-all duration-200 flex flex-col justify-between"
          >
            <div>
              <span className="inline-block rounded-full bg-white/15 px-3 py-1 text-xs font-semibold text-[#88D1F5]">
                Diagnóstico Real (512 KB a 10 MB)
              </span>
              <h3 className="mt-4 text-2xl sm:text-3xl font-bold text-white">
                Teste de Velocidade Oficial
              </h3>
              <p className="mt-2 text-sm sm:text-base text-[#88D1F5]">
                Meça download, upload, ping e jitter diretamente contra nossos servidores com classificação automática da sua faixa de conexão.
              </p>
            </div>
            <span className="mt-6 inline-flex items-center text-sm font-semibold text-white group-hover:translate-x-1 transition-transform">
              Iniciar medição agora →
            </span>
          </Link>

          {/* Card 2 (3 colunas): Central do Assinante */}
          <Link
            href="/sac-duvidas-reclamacoes"
            className="md:col-span-3 group rounded-3xl border border-[#BDBCBC]/80 dark:border-slate-800 bg-white dark:bg-[#0E152B] p-7 shadow-sm hover:shadow-xl hover:-translate-y-1 transition-all duration-200 flex flex-col justify-between"
          >
            <div>
              <span className="inline-block rounded-full bg-[#283583]/10 dark:bg-[#88D1F5]/15 px-3 py-1 text-xs font-semibold text-[#283583] dark:text-[#88D1F5]">
                Autoatendimento 24h
              </span>
              <h3 className="mt-4 text-2xl sm:text-3xl font-bold text-[#283583] dark:text-white">
                SAC - Dúvidas e Reclamações
              </h3>
              <p className="mt-2 text-sm sm:text-base text-[#4A4A49] dark:text-slate-300">
                Emita 2ª via de fatura/Pix, solicite desbloqueio em confiança, acompanhe seu protocolo de instalação ou abra um chamado técnico.
              </p>
            </div>
            <span className="mt-6 inline-flex items-center text-sm font-semibold text-[#0086CD] dark:text-[#88D1F5] group-hover:translate-x-1 transition-transform">
              Acessar Central →
            </span>
          </Link>

          {/* Card 3 (2 colunas): Cobertura por Bairro */}
          <Link
            href="/cobertura"
            className="md:col-span-2 group rounded-3xl border border-[#BDBCBC]/80 dark:border-slate-800 bg-white dark:bg-[#0E152B] p-6 shadow-sm hover:shadow-lg hover:-translate-y-1 transition-all duration-200 flex flex-col justify-between"
          >
            <div>
              <h3 className="text-xl font-bold text-[#283583] dark:text-white">Cobertura por Bairro</h3>
              <p className="mt-2 text-sm text-[#4A4A49] dark:text-slate-300">
                Consulte faixas de CEP atendidas em Barra do Garças - MT e região.
              </p>
            </div>
            <span className="mt-5 text-sm font-semibold text-[#0086CD] dark:text-[#88D1F5]">
              Ver mapa de bairros →
            </span>
          </Link>

          {/* Card 4 (2 colunas): Link Dedicado B2B */}
          <Link
            href="/planos-empresas"
            className="md:col-span-2 group rounded-3xl border border-[#BDBCBC]/80 dark:border-slate-800 bg-white dark:bg-[#0E152B] p-6 shadow-sm hover:shadow-lg hover:-translate-y-1 transition-all duration-200 flex flex-col justify-between"
          >
            <div>
              <h3 className="text-xl font-bold text-[#283583] dark:text-white">Link Dedicado B2B</h3>
              <p className="mt-2 text-sm text-[#4A4A49] dark:text-slate-300">
                Simetria 1:1, IP Fixo, SLA contratual e suporte NOC 24×7.
              </p>
            </div>
            <span className="mt-5 text-sm font-semibold text-[#0086CD] dark:text-[#88D1F5]">
              Soluções B2B →
            </span>
          </Link>

          {/* Card 5 (2 colunas): Status da Rede & Suporte */}
          <Link
            href="/status"
            className="md:col-span-2 group rounded-3xl border border-[#BDBCBC]/80 dark:border-slate-800 bg-white dark:bg-[#0E152B] p-6 shadow-sm hover:shadow-lg hover:-translate-y-1 transition-all duration-200 flex flex-col justify-between"
          >
            <div>
              <h3 className="text-xl font-bold text-[#283583] dark:text-white">Status da Rede &amp; N1</h3>
              <p className="mt-2 text-sm text-[#4A4A49] dark:text-slate-300">
                Disponibilidade do backbone e atendimento rápido pelo WhatsApp (66) 9 8413-0316 ou ligação (66) 9 9680-8161.
              </p>
            </div>
            <span className="mt-5 text-sm font-semibold text-emerald-600 dark:text-emerald-400">
              ● Conferir disponibilidade →
            </span>
          </Link>
        </div>
      </div>
    </section>
  );
}
