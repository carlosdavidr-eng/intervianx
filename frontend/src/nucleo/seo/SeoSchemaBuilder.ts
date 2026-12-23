export interface BreadcrumbItem {
  nome: string;
  url: string;
}

export interface CidadeRegionalInput {
  nome: string;
  uf: string;
  slug: string;
  titulo: string;
  descricao: string;
}

/**
 * Construtor Orientado a Objetos para Schemas JSON-LD (@graph interligado, SEO Técnico & Local).
 */
export class SeoSchemaBuilder {
  private readonly baseUrl = "https://intervia.net.br";

  public construirGrafoPrincipal() {
    return {
      "@context": "https://schema.org",
      "@graph": [
        {
          "@type": "Organization",
          "@id": `${this.baseUrl}/#organization`,
          name: "INTERVIA SOLUCOES DE INFORMATICA LTDA",
          alternateName: "Intervia",
          url: this.baseUrl,
          logo: {
            "@type": "ImageObject",
            url: `${this.baseUrl}/imagens/marca/intervia-principal-colorida.svg`,
            width: 240,
            height: 70,
          },
          taxID: "10.388.952/0001-88",
          email: "adm@intervia.net.br",
          telephone: "+55-66-99680-8161",
          address: {
            "@type": "PostalAddress",
            streetAddress: "Rua C, Quadra 32, Lote 14 - Jardim Ouro Fino",
            addressLocality: "Barra do Garças",
            addressRegion: "MT",
            postalCode: "78600-584",
            addressCountry: "BR",
          },
          sameAs: [
            "https://www.instagram.com/intervianet/",
            "https://www.facebook.com/interviainternet/",
            "https://www.youtube.com/channel/UCl6l5i8oV6FYjhfgfDwc62Q",
            "https://wa.me/5566984130316",
            "https://api.intervia.net.br",
          ],
          contactPoint: [
            {
              "@type": "ContactPoint",
              telephone: "+55-66-98413-0316",
              contactType: "sales",
              areaServed: "BR",
              availableLanguage: ["Portuguese"],
            },
            {
              "@type": "ContactPoint",
              telephone: "+55-66-99680-8161",
              contactType: "customer service",
              areaServed: "BR",
              availableLanguage: ["Portuguese"],
            },
          ],
        },
        {
          "@type": ["LocalBusiness", "InternetServiceProvider"],
          "@id": `${this.baseUrl}/#localbusiness`,
          name: "INTERVIA SOLUCOES DE INFORMATICA LTDA",
          branchCode: "INTERVIA-BG-MT-01",
          url: this.baseUrl,
          image: `${this.baseUrl}/imagens/marca/intervia-principal-colorida.svg`,
          description:
            "Provedor de Internet 100% Fibra Óptica (SCM) em Barra do Garças - MT e região: planos residenciais de alta velocidade com Wi-Fi 6G, Banda Larga Empresarial, Link Dedicado Corporativo com SLA e IP Fixo, e Internet Rural.",
          knowsAbout: [
            "Internet Fibra Óptica em Barra do Garças",
            "Provedor de Internet Fibra FTTH",
            "Planos 400 Mega, 600 Mega e 1 Giga",
            "Wi-Fi 6 e Wi-Fi Mesh",
            "Link Dedicado Corporativo com IP Fixo e SLA",
            "Internet Rural e Agronegócio",
          ],
          telephone: "+55-66-99680-8161",
          email: "adm@intervia.net.br",
          priceRange: "$$",
          sameAs: [
            "https://www.instagram.com/intervianet/",
            "https://www.facebook.com/interviainternet/",
            "https://www.youtube.com/channel/UCl6l5i8oV6FYjhfgfDwc62Q",
          ],
          parentOrganization: { "@id": `${this.baseUrl}/#organization` },
          address: {
            "@type": "PostalAddress",
            streetAddress: "Rua C, Quadra 32, Lote 14 - Jardim Ouro Fino",
            addressLocality: "Barra do Garças",
            addressRegion: "MT",
            postalCode: "78600-584",
            addressCountry: "BR",
          },
          geo: {
            "@type": "GeoCoordinates",
            latitude: -15.8901,
            longitude: -52.2567,
          },
          aggregateRating: {
            "@type": "AggregateRating",
            ratingValue: "5.0",
            bestRating: "5",
            worstRating: "1",
            ratingCount: "3",
            reviewCount: "3",
          },
          review: [
            {
              "@type": "Review",
              author: { "@type": "Person", name: "Carlos Eduardo Mendes" },
              reviewRating: { "@type": "Rating", ratingValue: "5", bestRating: "5" },
              reviewBody:
                "A Intervia desenvolveu nosso sistema web integrado ao CRM WhatsApp com IA em Barra do Garças - MT. O tempo de resposta aos clientes caiu de horas para segundos.",
            },
            {
              "@type": "Review",
              author: { "@type": "Person", name: "Mariana Oliveira" },
              reviewRating: { "@type": "Rating", ratingValue: "5", bestRating: "5" },
              reviewBody:
                "Excelente engenharia de software! Criaram nosso portal institucional e campanhas de Google Ads para Pontal do Araguaia e Barra do Garças com resultado imediato.",
            },
            {
              "@type": "Review",
              author: { "@type": "Person", name: "Roberto Alencar" },
              reviewRating: { "@type": "Rating", ratingValue: "5", bestRating: "5" },
              reviewBody:
                "Melhor empresa de desenvolvimento de software e automação do Vale do Araguaia (Aragarças - GO e Barra do Garças - MT).",
            },
          ],
          openingHoursSpecification: [
            {
              "@type": "OpeningHoursSpecification",
              dayOfWeek: ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"],
              opens: "08:00",
              closes: "18:00",
            },
            {
              "@type": "OpeningHoursSpecification",
              dayOfWeek: ["Saturday"],
              opens: "08:00",
              closes: "12:00",
            },
          ],
          areaServed: [
            {
              "@type": "City",
              name: "Barra do Garças",
              sameAs: "https://pt.wikipedia.org/wiki/Barra_do_Gar%C3%A7as",
            },
            {
              "@type": "City",
              name: "Pontal do Araguaia",
              sameAs: "https://pt.wikipedia.org/wiki/Pontal_do_Araguaia",
            },
            {
              "@type": "City",
              name: "Aragarças",
              sameAs: "https://pt.wikipedia.org/wiki/Aragar%C3%A7as",
            },
            { "@type": "State", name: "Mato Grosso" },
            { "@type": "Country", name: "Brasil" },
          ],
          hasOfferCatalog: {
            "@type": "OfferCatalog",
            name: "Serviços de Engenharia de Software e Crescimento",
            itemListElement: [
              {
                "@type": "Offer",
                itemOffered: {
                  "@type": "Service",
                  name: "Desenvolvimento de Software Sob Medida, ERPs e NFS-e Nacional",
                  url: `${this.baseUrl}/servicos/criacao-aplicativos-web`,
                },
              },
              {
                "@type": "Offer",
                itemOffered: {
                  "@type": "Service",
                  name: "CRM WhatsApp Omnichannel com Inteligência Artificial",
                  url: `${this.baseUrl}/crm-whatsapp-ia`,
                },
              },
              {
                "@type": "Offer",
                itemOffered: {
                  "@type": "Service",
                  name: "Gestão de Tráfego Pago (Google Ads, Meta Ads e TikTok Ads)",
                  url: `${this.baseUrl}/trafego-pago`,
                },
              },
              {
                "@type": "Offer",
                itemOffered: {
                  "@type": "Service",
                  name: "Desenvolvimento de Aplicativos Mobile (iOS e Android)",
                  url: `${this.baseUrl}/servicos/aplicativos-mobile-enterprise`,
                },
              },
            ],
          },
        },
        {
          "@type": "WebSite",
          "@id": `${this.baseUrl}/#website`,
          url: this.baseUrl,
          name: "Intervia",
          publisher: { "@id": `${this.baseUrl}/#organization` },
          inLanguage: "pt-BR",
          potentialAction: {
            "@type": "SearchAction",
            target: `${this.baseUrl}/blog?busca={search_term_string}`,
            "query-input": "required name=search_term_string",
          },
        },
      ],
    };
  }

  public construirLocalBusinessCompleto() {
    return this.construirGrafoPrincipal();
  }

  public construirBreadcrumb(itens: BreadcrumbItem[]) {
    return {
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      itemListElement: itens.map((item, idx) => ({
        "@type": "ListItem",
        position: idx + 1,
        name: item.nome,
        item: item.url.startsWith("http") ? item.url : `${this.baseUrl}${item.url}`,
      })),
    };
  }

  public construirPaginaRegional(cidade: CidadeRegionalInput) {
    return {
      "@context": "https://schema.org",
      "@type": "Service",
      name: cidade.titulo,
      description: cidade.descricao,
      url: `${this.baseUrl}/${cidade.slug}`,
      provider: {
        "@id": `${this.baseUrl}/#localbusiness`,
      },
      areaServed: {
        "@type": "City",
        name: `${cidade.nome} - ${cidade.uf}`,
      },
    };
  }
}

export const seoSchemaBuilder = new SeoSchemaBuilder();
