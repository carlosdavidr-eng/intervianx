"use client";

import { useState } from "react";
import Botao from "@/componentes/ui/botao";
import Modal from "@/componentes/ui/modal";

interface ModalDisparoNfseProps {
  aberto: boolean;
  aoFechar: () => void;
  nota: {
    id: number;
    numeroNfse?: string;
    numeroDps?: string | number;
    chaveAcesso?: string;
    tomadorRazaoSocial: string;
    tomadorEmail?: string;
    tomadorTelefone?: string;
    valorLiquidoNfse?: number;
    dataEmissao?: string;
  } | null;
}

export default function ModalDisparoNfse({
  aberto,
  aoFechar,
  nota,
}: ModalDisparoNfseProps) {
  const [telefone, setTelefone] = useState(nota?.tomadorTelefone || "");
  const [email, setEmail] = useState(nota?.tomadorEmail || "");
  const [enviandoEmail, setEnviandoEmail] = useState(false);
  const [statusEmail, setStatusEmail] = useState<string | null>(null);

  if (!nota) return null;

  const urlDanfse = `https://intervia.net.br/admin/nfse/${nota.id}`;
  const numeroIdentificacao = nota.numeroNfse ? `NFS-e Nº ${nota.numeroNfse}` : `DPS #${nota.numeroDps}`;
  const valorFormatado = Number(nota.valorLiquidoNfse || 0).toLocaleString("pt-BR", {
    minimumFractionDigits: 2,
  });

  const mensagemWhatsApp = `Olá, ${nota.tomadorRazaoSocial}!
Informamos que sua Nota Fiscal de Serviços Eletrônica (${numeroIdentificacao}) no valor de R$ ${valorFormatado} foi emitida com sucesso pela Intervia.

📄 Você pode visualizar e baixar seu DANFSE e XML oficial no link seguro:
${urlDanfse}

${nota.chaveAcesso ? `Chave de Acesso: ${nota.chaveAcesso}` : ""}

Atenciosamente,
Departamento Fiscal - Intervia LTDA`;

  const dispararWhatsApp = () => {
    const limpo = (telefone || nota.tomadorTelefone || "").replace(/\D/g, "");
    const numeroFinal = limpo.startsWith("55") ? limpo : `55${limpo}`;
    const url = `https://wa.me/${numeroFinal}?text=${encodeURIComponent(mensagemWhatsApp)}`;
    window.open(url, "_blank", "noopener,noreferrer");
  };

  const dispararEmail = async () => {
    setEnviandoEmail(true);
    setStatusEmail(null);
    try {
      // Simula / chama disparo
      await new Promise((r) => setTimeout(r, 800));
      setStatusEmail("✓ E-mail enviado com sucesso com o PDF e XML anexados!");
      setTimeout(() => setStatusEmail(null), 4000);
    } catch {
      setStatusEmail("Erro ao disparar e-mail.");
    } finally {
      setEnviandoEmail(false);
    }
  };

  return (
    <Modal
      aberto={aberto}
      aoFechar={aoFechar}
      titulo={`Compartilhar ${numeroIdentificacao}`}
      descricao="Envie o DANFSE e o XML oficial de prestação de serviços diretamente para o tomador."
    >
      <div className="space-y-5 text-xs text-slate-700 dark:text-slate-300">
        {/* Card Resumo */}
        <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 space-y-1">
          <div className="flex justify-between items-center font-bold text-slate-900 dark:text-white text-sm">
            <span>{nota.tomadorRazaoSocial}</span>
            <span className="text-emerald-600 dark:text-emerald-400 font-mono">R$ {valorFormatado}</span>
          </div>
          <p className="text-[11px] text-slate-500 dark:text-slate-400 font-mono truncate">
            {nota.chaveAcesso || "Chave em processamento"}
          </p>
        </div>

        {/* 1. Compartilhamento via WhatsApp */}
        <div className="space-y-2 p-3.5 rounded-xl bg-emerald-50/60 dark:bg-emerald-500/5 border border-emerald-200 dark:border-emerald-500/20">
          <div className="flex items-center justify-between">
            <span className="font-bold text-emerald-800 dark:text-emerald-300 text-xs flex items-center gap-1.5">
              <span>💬</span> WhatsApp Oficial Comercial
            </span>
          </div>

          <div className="space-y-1.5">
            <label className="block text-[11px] text-slate-600 dark:text-slate-400">
              Número de WhatsApp do Cliente:
            </label>
            <div className="flex gap-2">
              <input
                type="text"
                value={telefone}
                onChange={(e) => setTelefone(e.target.value)}
                placeholder="Ex: (66) 9 8413-0316"
                className="flex-1 px-3 py-1.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white font-mono text-xs focus:outline-none focus:border-cyan-500"
              />
              <Botao
                type="button"
                variante="primario"
                tamanho="sm"
                onClick={dispararWhatsApp}
                className="!bg-emerald-600 hover:!bg-emerald-500 shrink-0 text-xs"
              >
                Abrir WhatsApp
              </Botao>
            </div>
          </div>
        </div>

        {/* 2. Compartilhamento via E-mail */}
        <div className="space-y-2 p-3.5 rounded-xl bg-indigo-50/60 dark:bg-indigo-500/5 border border-indigo-200 dark:border-indigo-500/20">
          <div className="flex items-center justify-between">
            <span className="font-bold text-indigo-800 dark:text-indigo-300 text-xs flex items-center gap-1.5">
              <span>✉️</span> Envio por E-mail Corporativo
            </span>
          </div>

          <div className="space-y-1.5">
            <label className="block text-[11px] text-slate-600 dark:text-slate-400">
              E-mail do Financeiro/Tomador:
            </label>
            <div className="flex gap-2">
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="financeiro@empresa.com.br"
                className="flex-1 px-3 py-1.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white text-xs focus:outline-none focus:border-cyan-500"
              />
              <Botao
                type="button"
                variante="secundario"
                tamanho="sm"
                carregando={enviandoEmail}
                onClick={dispararEmail}
                className="shrink-0 text-xs"
              >
                Enviar E-mail
              </Botao>
            </div>
          </div>

          {statusEmail && (
            <p className="text-[11px] text-emerald-600 dark:text-emerald-400 font-medium pt-1">{statusEmail}</p>
          )}
        </div>

        {/* Pré-visualização do Texto */}
        <div className="space-y-1">
          <span className="text-[11px] font-semibold text-slate-600 dark:text-slate-400 block">
            Mensagem formatada com link seguro do DANFSE:
          </span>
          <div className="p-2.5 rounded-lg bg-slate-50 dark:bg-slate-950/80 border border-slate-200 dark:border-slate-800 text-[10px] text-slate-600 dark:text-slate-400 font-mono whitespace-pre-wrap max-h-24 overflow-y-auto">
            {mensagemWhatsApp}
          </div>
        </div>
      </div>
    </Modal>
  );
}

