import { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import Cabecalho from "../../../componentes/cabecalho";
import Rodape from "../../../componentes/rodape";
import Conteiner from "../../../componentes/layout/conteiner";
import { obterUrlBackendSSR } from "@/lib/api";

interface Props {
  params: Promise<{
    slug: string;
  }>;
}

interface DetalhePagina {
  titulo: string;
  slug: string;
  conteudoHtml: string;
  resumo?: string;
  atualizadoEm?: string;
}

const paginasPadrao: Record<string, DetalhePagina> = {
  "sobre": {
    titulo: "Sobre a Intervia",
    slug: "sobre",
    resumo: "Conheça a história, missão e o propósito da Intervia na transformação digital.",
    conteudoHtml: `
      <h2>Engenharia de Software de Alto Nível</h2>
      <p>A <strong>Intervia</strong> é uma empresa especializada em desenvolvimento de software sob medida, aplicativos mobile, inteligência artificial e consultoria em computação em nuvem.</p>
      <p>Nossa missão é transformar desafios corporativos complexos em soluções digitais elegantes, rápidas, seguras e com alto retorno sobre investimento.</p>
      
      <h2>Nossos Valores</h2>
      <ul>
        <li><strong>Excelência Técnica:</strong> Código limpo, testes automatizados e arquiteturas modernas.</li>
        <li><strong>Foco em Resultados:</strong> Cada linha de código deve gerar impacto mensurável para nossos parceiros.</li>
        <li><strong>Transparência e Agilidade:</strong> Sprints contínuos, entregas frequentes e comunicação clara.</li>
        <li><strong>Segurança Absoluta:</strong> Conformidade com normas internacionais e proteção de dados.</li>
      </ul>
    `,
  },
  "politica-de-privacidade": {
    titulo: "Política de Privacidade",
    slug: "politica-de-privacidade",
    resumo: "Diretrizes de proteção e privacidade de dados da Intervia.",
    conteudoHtml: `
      <p>Na Intervia, a privacidade e a segurança das suas informações são prioridades inegociáveis.</p>
      <h2>Coleta e Tratamento de Dados</h2>
      <p>Coletamos apenas as informações estritamente necessárias para prestação de serviços, contato comercial e melhoria contínua da experiência do usuário em nosso portal.</p>
      <h2>Segurança da Informação</h2>
      <p>Empregamos criptografia de ponta a ponta, firewalls ativos e políticas de acesso restrito (RBAC) para garantir a confidencialidade e integridade de todos os dados sob nossa custódia.</p>
    `,
  },
  "termos-de-uso": {
    titulo: "Termos de Uso",
    slug: "termos-de-uso",
    resumo: "Termos e condições para utilização do site e dos serviços da Intervia.",
    conteudoHtml: `
      <p>Ao navegar em nosso portal e contratar nossos serviços, você concorda com nossos termos e diretrizes de utilização ética e legal dos sistemas desenvolvidos.</p>
      <h2>Propriedade Intelectual</h2>
      <p>Todos os direitos autorais, marcas e metodologias proprietárias pertencem à Intervia e aos respectivos clientes parceiros conforme contrato de prestação de serviços.</p>
    `,
  },
};

async function obterDetalhePagina(slug: string): Promise<DetalhePagina | null> {
  try {
    const url = obterUrlBackendSSR(`/paginas/${slug}`);
    const res = await fetch(url, { next: { revalidate: 60 } });
    const json = await res.json();
    if (json.sucesso && json.dados) {
      const p = json.dados;
      const dataModificacao = p.dataAtualizacao || p.updatedAt;
      return {
        titulo: p.titulo,
        slug: p.slug || slug,
        conteudoHtml: p.conteudo || p.conteudoHtml || "",
        resumo: p.resumo || p.descricao,
        atualizadoEm: dataModificacao ? new Date(dataModificacao).toLocaleDateString("pt-BR") : undefined,
      };
    }
  } catch {
    // Continua para páginas padrão
  }

  return paginasPadrao[slug] || null;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const resolvedParams = await params;
  const pagina = await obterDetalhePagina(resolvedParams.slug);
  if (!pagina) {
    return { title: "Página não encontrada | Intervia" };
  }
  return {
    title: `${pagina.titulo} | Intervia`,
    description: pagina.resumo || pagina.titulo,
  };
}

export default async function DetalhePaginaInstitucional({ params }: Props) {
  const resolvedParams = await params;

  if (resolvedParams.slug === "sobre" || resolvedParams.slug === "sobre-nos" || resolvedParams.slug === "quem-somos") {
    redirect("/quem-somos");
  }

  const pagina = await obterDetalhePagina(resolvedParams.slug);

  if (!pagina) {
    notFound();
  }

  return (
    <>
      <Cabecalho />
      <main className="relative overflow-hidden pt-36 sm:pt-40 md:pt-44 pb-16 md:pb-20">
        {/* Fundo Aurora */}
        <div className="absolute inset-0 pointer-events-none -z-10" aria-hidden="true">
          <div className="absolute top-1/4 left-1/2 -translate-x-1/2 w-[700px] h-[500px] bg-primary-600/15 rounded-full blur-[140px]" />
          <div className="absolute bottom-10 -right-40 w-[500px] h-[500px] bg-cyan-600/15 rounded-full blur-[130px]" />
        </div>

        <Conteiner>
          {/* Breadcrumb */}
          <div className="flex items-center gap-2 text-xs font-semibold text-slate-500 dark:text-slate-400 mb-8">
            <Link href="/" className="hover:text-slate-950 dark:hover:text-white transition-colors">Início</Link>
            <span>/</span>
            <span className="text-primary-700 dark:text-primary-400 truncate max-w-xs">{pagina.titulo}</span>
          </div>

          <article className="max-w-4xl mx-auto">
            <div className="text-center mb-12">
              <h1 className="text-2xl sm:text-3xl md:text-4xl font-heading font-extrabold text-slate-900 dark:text-white mb-4 leading-tight">
                {pagina.titulo}
              </h1>

              {pagina.resumo && (
                <p className="text-sm sm:text-base md:text-lg text-slate-600 dark:text-slate-300 max-w-2xl mx-auto leading-relaxed">
                  {pagina.resumo}
                </p>
              )}
            </div>

            <div className="cartao p-8 sm:p-14 relative overflow-hidden shadow-glow-primary">
              <div
                className="prose prose-slate dark:prose-invert prose-lg max-w-none text-slate-600 dark:text-slate-300 leading-relaxed
                  prose-headings:font-heading prose-headings:text-white prose-headings:font-bold
                  prose-a:text-primary-400 hover:prose-a:text-primary-300
                  prose-strong:text-white prose-code:text-primary-300"
                dangerouslySetInnerHTML={{ __html: pagina.conteudoHtml }}
              />

              <div className="mt-14 pt-8 border-t border-slate-200 dark:border-white/10 flex items-center justify-between">
                <Link
                  href="/"
                  className="inline-flex items-center gap-2 text-sm font-bold text-primary-700 dark:text-primary-400 hover:text-primary-700 dark:hover:text-primary-300 transition-colors"
                >
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 19l-7-7m0 0l7-7m-7 7h18" />
                  </svg>
                  <span>Voltar para a página inicial</span>
                </Link>

                <Link href="/contato" className="btn-primario btn-sm !rounded-xl">
                  Fale Conosco
                </Link>
              </div>
            </div>
          </article>
        </Conteiner>
      </main>
      <Rodape />
    </>
  );
}
