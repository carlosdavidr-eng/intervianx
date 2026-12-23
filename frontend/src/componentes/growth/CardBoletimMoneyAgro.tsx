"use client";

import { useState } from "react";
import { obterUrlApi } from "@/lib/api";

export function CardBoletimMoneyAgro() {
  const [nome, setNome] = useState("");
  const [email, setEmail] = useState("");
  const [whatsapp, setWhatsapp] = useState("");
  const [perfil, setPerfil] = useState("Produtor Rural / Agronegócio");
  const [enviando, setEnviando] = useState(false);
  const [sucesso, setSucesso] = useState<string | null>(null);
  const [erro, setErro] = useState<string | null>(null);

  const inscrever = async (e: React.FormEvent) => {
    e.preventDefault();
    setEnviando(true);
    setErro(null);
    setSucesso(null);

    try {
      const res = await fetch(`${obterUrlApi()}/ferramentas/boletim-money`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ nome, email, whatsapp, perfil }),
      });
      const json = await res.json();
      if (res.ok && json.sucesso) {
        setSucesso(json.dados?.mensagem || "Inscrição confirmada com sucesso!");
        setNome("");
        setEmail("");
        setWhatsapp("");
      } else {
        setErro(json?.erro?.mensagem || "Não foi possível confirmar sua inscrição.");
      }
    } catch {
      setErro("Erro de comunicação. Tente novamente em instantes.");
    } finally {
      setEnviando(false);
    }
  };

  return (
    <div className="cartao p-6 sm:p-8 dark:bg-[#18181B] dark:border-white/[0.1]">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
        <div className="lg:col-span-5 space-y-2">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-50 dark:bg-emerald-500/15 border border-emerald-200 dark:border-emerald-500/30 text-[11px] font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-300">
            Boletim Diário Gratuito • 08h BRT
          </span>
          <h2 className="text-lg sm:text-xl font-heading font-bold text-slate-900 dark:text-white">
            Receba Boi Gordo, Soja, Milho (MT) &amp; Dólar todo dia cedo
          </h2>
          <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
            Fechamento diário de Barra do Garças, Mato Grosso, Bolsa B3 e taxa Selic direto na sua caixa de entrada — 100% gratuito e sem spam.
          </p>
        </div>

        <form onSubmit={inscrever} className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-3">
          <input
            type="text"
            required
            placeholder="Seu nome"
            value={nome}
            onChange={(e) => setNome(e.target.value)}
            className="campo"
          />
          <input
            type="email"
            required
            placeholder="Seu melhor e-mail"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="campo"
          />
          <input
            type="tel"
            placeholder="WhatsApp (opcional)"
            value={whatsapp}
            onChange={(e) => setWhatsapp(e.target.value)}
            className="campo"
          />
          <select value={perfil} onChange={(e) => setPerfil(e.target.value)} className="campo">
            <option>Produtor Rural / Agronegócio</option>
            <option>Empresário / Comércio</option>
            <option>Investidor / Mercado Financeiro</option>
          </select>

          <div className="sm:col-span-2 flex flex-col sm:flex-row sm:items-center gap-3">
            <button type="submit" disabled={enviando} className="btn-primario btn-md whitespace-nowrap">
              {enviando ? "Ativando boletim..." : "Ativar Boletim Gratuito →"}
            </button>
            {sucesso && <span className="text-xs font-bold text-emerald-700 dark:text-emerald-400">{sucesso}</span>}
            {erro && <span className="text-xs font-bold text-rose-600 dark:text-rose-400">{erro}</span>}
          </div>
        </form>
      </div>
    </div>
  );
}
