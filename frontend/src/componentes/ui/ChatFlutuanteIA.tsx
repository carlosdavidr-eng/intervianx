"use client";

import { usePathname } from "next/navigation";

const WHATSAPP_NUMERO = "5566984130316";
const TELEFONE_LIGACAO = "+5566996808161";

function montarMensagemContextual(pathname: string | null): string {
  if (!pathname || pathname === "/") {
    return "Olá! Vim pelo site da Intervia Fibra Óptica e gostaria de falar com o atendimento.";
  }
  if (pathname.startsWith("/cobertura")) {
    return "Olá! Gostaria de verificar a cobertura de Fibra Óptica Intervia no meu CEP/bairro.";
  }
  if (pathname.startsWith("/planos-empresas")) {
    return "Olá! Gostaria de falar com um consultor sobre Planos Empresariais ou Link Dedicado da Intervia.";
  }
  if (pathname.startsWith("/servicos")) {
    return "Olá! Vi os planos de Fibra Óptica da Intervia no site e gostaria de assinar.";
  }
  if (pathname.startsWith("/contato")) {
    return "Olá! Preciso de ajuda para agendar a instalação da minha Fibra Óptica Intervia.";
  }
  if (pathname.startsWith("/teste-de-velocidade")) {
    return "Olá! Fiz o teste de velocidade no site da Intervia e gostaria de suporte técnico.";
  }
  if (pathname.startsWith("/sac-duvidas-reclamacoes")) {
    return "Olá! Sou assinante Intervia e preciso de atendimento (2ª via / suporte / desbloqueio).";
  }
  if (pathname.startsWith("/scm-anatel") || pathname.startsWith("/direitos-do-titular")) {
    return "Olá! Tenho uma dúvida sobre Transparência Regulatória (Anatel/SCM) ou LGPD da Intervia.";
  }
  return "Olá! Vim pelo site da Intervia e gostaria de atendimento pelo WhatsApp.";
}

export default function ChatFlutuanteIA() {
  const pathname = usePathname();

  // Não renderiza os botões flutuantes na área administrativa
  if (pathname?.startsWith("/admin")) {
    return null;
  }

  const mensagem = montarMensagemContextual(pathname);
  const hrefWhatsApp = `https://wa.me/${WHATSAPP_NUMERO}?text=${encodeURIComponent(mensagem)}`;

  return (
    <div className="fixed bottom-5 sm:bottom-6 right-4 sm:right-6 z-50 flex flex-col items-end gap-3 pointer-events-auto">
      {/* Botão Flutuante Superior: Ligação Telefônica (66) 9 9680-8161 */}
      <a
        href={`tel:${TELEFONE_LIGACAO}`}
        aria-label="Ligar para a Intervia (66) 9 9680-8161"
        title="Ligação: (66) 9 9680-8161"
        className="
          group relative flex h-12 w-12 sm:h-13 sm:w-13 items-center justify-center rounded-full
          bg-[#283583] hover:bg-[#1e2866] text-white
          border-2 border-white/90 dark:border-[#070B19]
          shadow-[0_8px_22px_rgba(40,53,131,0.38)]
          transition-all duration-200 hover:scale-105 active:scale-95
        "
      >
        <svg className="h-5 w-5 sm:h-6 sm:w-6" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={2}
            d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z"
          />
        </svg>
      </a>

      {/* Botão Flutuante Principal: Atendimento WhatsApp (66) 9 8413-0316 */}
      <a
        href={hrefWhatsApp}
        target="_blank"
        rel="noopener noreferrer"
        aria-label="Atendimento ao Cliente via WhatsApp — Intervia (66) 9 8413-0316"
        title="Atendimento WhatsApp — (66) 9 8413-0316"
        className="
          group relative flex h-14 w-14 sm:h-15 sm:w-15 items-center justify-center rounded-full
          bg-gradient-to-tr from-[#128C7E] via-[#25D366] to-[#2EE673]
          hover:from-[#0f7a6d] hover:via-[#20bd5a] hover:to-[#25D366]
          text-white border-2 border-white/95 dark:border-[#070B19]
          shadow-[0_12px_28px_rgba(37,211,102,0.45)] hover:shadow-[0_14px_34px_rgba(37,211,102,0.6)]
          transition-all duration-300 hover:scale-105 active:scale-95
          focus:outline-none focus:ring-2 focus:ring-[#25D366] focus:ring-offset-2
        "
      >
        <span
          aria-hidden="true"
          className="absolute -inset-1 rounded-full bg-[#25D366]/25 animate-ping pointer-events-none"
        />
        <svg
          viewBox="0 0 32 32"
          fill="currentColor"
          aria-hidden="true"
          className="relative h-8 w-8 text-white drop-shadow-sm transition-transform duration-300 group-hover:scale-110"
        >
          <path d="M16.004 3.2c-7.058 0-12.8 5.742-12.8 12.8 0 2.256.59 4.46 1.71 6.404L3.2 28.8l6.554-1.718a12.74 12.74 0 006.25 1.618h.006c7.056 0 12.794-5.742 12.794-12.8 0-3.42-1.332-6.634-3.75-9.052A12.712 12.712 0 0016.004 3.2zm0 23.338h-.004a10.56 10.56 0 01-5.388-1.474l-.386-.23-3.89 1.02 1.038-3.792-.252-.4a10.54 10.54 0 01-1.622-5.662c0-5.822 4.738-10.56 10.566-10.56 2.82 0 5.47 1.1 7.464 3.096a10.49 10.49 0 013.094 7.468c0 5.824-4.74 10.534-10.62 10.534zm5.792-7.9c-.318-.16-1.88-.928-2.172-1.034-.292-.106-.504-.16-.716.16-.212.318-.822 1.034-1.008 1.246-.186.212-.372.238-.69.08-.318-.16-1.342-.494-2.556-1.578-.944-.842-1.582-1.882-1.768-2.2-.186-.318-.02-.49.14-.648.144-.144.318-.372.478-.558.16-.186.212-.318.318-.53.106-.212.054-.398-.026-.558-.08-.16-.716-1.726-.982-2.362-.258-.62-.522-.536-.716-.546h-.61c-.212 0-.558.08-.85.398-.292.318-1.114 1.088-1.114 2.654s1.14 3.08 1.3 3.292c.16.212 2.244 3.428 5.436 4.806.76.328 1.352.524 1.814.67.762.242 1.456.208 2.004.126.612-.092 1.88-.768 2.144-1.51.266-.742.266-1.378.186-1.51-.08-.132-.292-.212-.61-.372z" />
        </svg>

        {/* Badge de notificação "1" (igual à referência) */}
        <span
          aria-hidden="true"
          className="absolute -top-1 -right-0.5 flex h-5 w-5 items-center justify-center rounded-full bg-[#E40521] text-[10px] font-bold text-white border-2 border-white shadow"
        >
          1
        </span>
      </a>
    </div>
  );
}
