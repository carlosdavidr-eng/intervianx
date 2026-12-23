export interface ItemMegaMenu {
  href: string;
  titulo: string;
  beneficio: string;
  badge?: string;
  destaque?: boolean;
  icone: "web" | "crm" | "mobile" | "ads" | "cloud" | "calc" | "money" | "grid";
}

export interface ItemMenuMobile {
  href: string;
  rotulo: string;
  destaque?: boolean;
  badge?: string;
  aoVivo?: boolean;
}

/**
 * Gerenciador Orientado a Objetos para navegação ISP Intervia Fibra Óptica.
 */
export class NavigationManager {
  private readonly whatsappBase = "https://wa.me/5566984130316";

  private readonly produtosCore: ItemMegaMenu[] = [
    {
      href: "/servicos",
      titulo: "Fibra Residencial (400M, 600M e 1 Giga)",
      beneficio: "100% fibra óptica FTTH com Wi-Fi 6 e instalação rápida",
      badge: "Para Você",
      destaque: true,
      icone: "web",
    },
    {
      href: "/planos-empresas",
      titulo: "Planos Empresariais & Link Dedicado",
      beneficio: "Banda 100% garantida e simétrica, IP Fixo e SLA contratual",
      badge: "Para Empresas",
      destaque: true,
      icone: "cloud",
    },
    {
      href: "/zona-rural",
      titulo: "Zona Rural & Agronegócio",
      beneficio: "Fibra Rural, Rádio AirGrid e montagem de torres de acesso",
      icone: "crm",
    },
    {
      href: "/cobertura",
      titulo: "Verificar Cobertura por CEP",
      beneficio: "Consulte disponibilidade em Barra do Garças - MT e região",
      badge: "Instantâneo",
      icone: "grid",
    },
  ];

  private readonly ferramentasEPortfolio: ItemMegaMenu[] = [
    {
      href: "/teste-de-velocidade",
      titulo: "Teste de Velocidade",
      beneficio: "Meça download, upload, ping e jitter da sua fibra",
      badge: "Oficial",
      icone: "calc",
    },
    {
      href: "/sac-duvidas-reclamacoes",
      titulo: "SAC - Dúvidas e Reclamações",
      beneficio: "2ª via de fatura/Pix, desbloqueio em confiança e chamados",
      badge: "24h",
      icone: "grid",
    },
    {
      href: "/contato",
      titulo: "Contratar & Agendar Instalação",
      beneficio: "Escolha seu plano e agende a visita técnica em 3 etapas",
      badge: "Online",
      icone: "mobile",
    },
    {
      href: "/status",
      titulo: "Status da Rede",
      beneficio: "Disponibilidade do backbone e avisos de manutenção",
      icone: "cloud",
    },
  ];

  private readonly linksMobile: ItemMenuMobile[] = [
    { href: "/", rotulo: "Início" },
    { href: "/cobertura", rotulo: "Cobertura CEP", destaque: true },
    { href: "/servicos", rotulo: "Planos Residenciais" },
    { href: "/planos-empresas", rotulo: "Planos Empresas" },
    { href: "/teste-de-velocidade", rotulo: "Teste de Velocidade" },
    { href: "/sac-duvidas-reclamacoes", rotulo: "SAC - Dúvidas e Reclamações" },
    { href: "/status", rotulo: "Status da Rede" },
    { href: "/contato", rotulo: "Contato" },
  ];

  public obterProdutosCore(): ItemMegaMenu[] {
    return this.produtosCore;
  }

  public obterFerramentas(): ItemMegaMenu[] {
    return this.ferramentasEPortfolio;
  }

  public obterLinksMobile(): ItemMenuMobile[] {
    return this.linksMobile;
  }

  public isRotaAtiva(pathname: string, prefixos: string[]): boolean {
    return prefixos.some((p) => pathname === p || pathname.startsWith(`${p}/`));
  }

  public obterUrlWhatsappContextual(pathname: string): string {
    let msg = "Olá! Gostaria de verificar cobertura e conhecer os planos de Fibra Óptica da Intervia.";
    if (pathname.startsWith("/planos-empresas")) {
      msg = "Olá! Quero cotar Banda Larga Empresarial ou Link Dedicado da Intervia.";
    } else if (pathname.startsWith("/cobertura")) {
      msg = "Olá! Acabei de consultar meu CEP na Intervia e gostaria de contratar Fibra Óptica.";
    } else if (pathname.startsWith("/sac-duvidas-reclamacoes")) {
      msg = "Olá! Preciso de atendimento no SAC - Dúvidas e Reclamações Intervia.";
    } else if (pathname.startsWith("/contato")) {
      msg = "Olá! Estou agendando minha instalação técnica de Fibra Óptica Intervia.";
    }
    return `${this.whatsappBase}?text=${encodeURIComponent(msg)}`;
  }
}

export const navigationManager = new NavigationManager();
