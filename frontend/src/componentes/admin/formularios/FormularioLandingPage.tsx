"use client";

import { useState } from "react";
import Campo from "@/componentes/ui/campo";
import Alternar from "@/componentes/ui/alternar";
import FormularioEntidade from "@/componentes/admin/FormularioEntidade";
import EditorTinyMCE from "@/componentes/ui/EditorTinyMCE";

export interface ItemDiferencialLP {
  icone: string;
  titulo: string;
  descricao: string;
}

export interface ItemFaqLP {
  pergunta: string;
  resposta: string;
}

export interface ValoresLandingPage {
  titulo: string;
  slug: string;
  subtitulo: string;
  badgeTopo: string;
  conteudoRicoHtml: string;
  imagemDestaque: string;
  videoUrl: string;
  textoCta: string;
  linkCta: string;
  whatsappMensagem: string;
  textoUrgencia: string;
  mostrarUrgencia: boolean;
  mostrarProvaSocial: boolean;
  mostrarFaq: boolean;
  mostrarStickyCtaMobile: boolean;
  faqJson: string;
  diferenciaisJson: string;
  tagPixelHead: string;
  utmSourcePadrao: string;
  utmCampaignPadrao: string;
  metaTitulo: string;
  metaDescricao: string;
  ativo: boolean;
  dataInicio: string;
  dataFim: string;
}

const DIFERENCIAIS_PADRAO: ItemDiferencialLP[] = [
  {
    icone: "Code2",
    titulo: "Sistemas Web & Apps Sob Medida",
    descricao:
      "Plataformas SaaS, ERPs customizados, portais corporativos e aplicativos iOS/Android nativos com performance extrema.",
  },
  {
    icone: "Bot",
    titulo: "Agentes de IA & CRM WhatsApp",
    descricao:
      "Automação inteligente de atendimento e vendas que responde leads em 3 segundos e integra direto ao seu funil.",
  },
  {
    icone: "TrendingUp",
    titulo: "Tráfego Pago Orientado a ROI",
    descricao:
      "Campanhas de alta intenção no Google Ads e Meta Ads com rastreamento server-side e otimização contínua de CAC.",
  },
  {
    icone: "ShieldCheck",
    titulo: "Segurança & Conformidade LGPD",
    descricao:
      "Infraestrutura blindada, backups automatizados, criptografia ponta a ponta e proteção rigorosa de dados.",
  },
];

const FAQ_PADRAO: ItemFaqLP[] = [
  {
    pergunta: "Como funciona o Diagnóstico Executivo Gratuito?",
    resposta:
      "Um engenheiro de soluções sênior analisa os gargalos tecnológicos e comerciais da sua empresa em uma reunião estratégica de 30 minutos e apresenta um plano de arquitetura e ROI.",
  },
  {
    pergunta: "O código-fonte desenvolvido pertence à minha empresa?",
    resposta:
      "Sim. Em projetos sob encomenda, garantimos total transparência contratual, documentação técnica e propriedade intelectual conforme o escopo acordado.",
  },
];

const vazios: ValoresLandingPage = {
  titulo: "",
  slug: "",
  subtitulo: "",
  badgeTopo: "ENGENHARIA DE SOFTWARE & IA DE ALTA PERFORMANCE",
  conteudoRicoHtml: `<h2>Transforme a Eficiência e as Vendas da sua Operação</h2><p>Desenvolvemos ecossistemas proprietários sob medida, agentes de Inteligência Artificial no WhatsApp e estratégias de aquisição de alta conversão.</p>`,
  imagemDestaque: "/assets/images/planos/fibra-ultra.webp",
  videoUrl: "",
  textoCta: "FALAR COM ESPECIALISTA NO WHATSAPP",
  linkCta: "",
  whatsappMensagem:
    "Olá! Vi o anúncio da Intervia e gostaria de solicitar um diagnóstico executivo para minha empresa.",
  textoUrgencia:
    "Agenda Técnica de Outubro/2026: Restam apenas 2 vagas para novos projetos sob demanda neste mês.",
  mostrarUrgencia: true,
  mostrarProvaSocial: true,
  mostrarFaq: true,
  mostrarStickyCtaMobile: true,
  faqJson: JSON.stringify(FAQ_PADRAO),
  diferenciaisJson: JSON.stringify(DIFERENCIAIS_PADRAO),
  tagPixelHead: "",
  utmSourcePadrao: "google_ads",
  utmCampaignPadrao: "",
  metaTitulo: "",
  metaDescricao: "",
  ativo: true,
  dataInicio: "",
  dataFim: "",
};

function parsearJsonSeguro<T>(texto: string | null | undefined, padrao: T[]): T[] {
  if (!texto) return padrao;
  try {
    const parsed = JSON.parse(texto);
    return Array.isArray(parsed) ? parsed : padrao;
  } catch {
    return padrao;
  }
}

function formatarDataParaInput(valor?: string | null): string {
  if (!valor) return "";
  try {
    const d = new Date(valor);
    if (isNaN(d.getTime())) return "";
    return d.toISOString().slice(0, 16);
  } catch {
    return "";
  }
}

interface Props {
  id?: string;
}

type AbaEditorLP = "copy" | "oferta" | "blocos" | "trafego" | "seo";

export default function FormularioLandingPage({ id }: Props) {
  const [abaAtiva, setAbaAtiva] = useState<AbaEditorLP>("copy");
  const [previewAberto, setPreviewAberto] = useState(false);
  const [dispositivoPreview, setDispositivoPreview] = useState<"mobile" | "tablet" | "desktop">(
    "desktop"
  );

  const abas: { id: AbaEditorLP; rotulo: string; subtitulo: string }[] = [
    { id: "copy", rotulo: "1. Copywriting & Hero", subtitulo: "Headline, UVP e Argumentação" },
    { id: "oferta", rotulo: "2. Conversão & Mídia", subtitulo: "CTA, WhatsApp e Vídeo VSL" },
    { id: "blocos", rotulo: "3. Blocos & FAQ Visual", subtitulo: "Diferenciais, Urgência e FAQ" },
    { id: "trafego", rotulo: "4. Tráfego & Pixels", subtitulo: "UTMs, Meta Ads e Google Ads" },
    { id: "seo", rotulo: "5. SEO & Vigência", subtitulo: "Indexação e Agendamento" },
  ];

  return (
    <FormularioEntidade<ValoresLandingPage>
      rota="landing-pages"
      titulo={id ? "Editar Landing Page de Conversão" : "Nova Landing Page de Alta Conversão"}
      descricao={
        id
          ? "Personalize a estrutura persuasiva, argumentos, FAQ, UTMs e gatilhos de conversão da campanha."
          : "Crie uma página de vendas dedicada (/lp/seu-slug) otimizada para Google Ads, Meta Ads e WhatsApp."
      }
      acaoTexto={id ? "Salvar alterações da campanha" : "Publicar Landing Page"}
      id={id}
      valoresVazios={vazios}
      campos={(v, a) => {
        const diferenciais = parsearJsonSeguro<ItemDiferencialLP>(
          v.diferenciaisJson,
          DIFERENCIAIS_PADRAO
        );
        const faqs = parsearJsonSeguro<ItemFaqLP>(v.faqJson, FAQ_PADRAO);

        const atualizarDiferenciais = (lista: ItemDiferencialLP[]) => {
          a("diferenciaisJson", JSON.stringify(lista));
        };

        const atualizarFaqs = (lista: ItemFaqLP[]) => {
          a("faqJson", JSON.stringify(lista));
        };

        return (
          <div className="space-y-6">
            {/* Barra de Abas + Botão de Preview Responsivo */}
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-4 border-b border-white/10">
              <div className="flex flex-wrap gap-2">
                {abas.map((aba) => {
                  const selecionada = abaAtiva === aba.id;
                  return (
                    <button
                      key={aba.id}
                      type="button"
                      onClick={() => setAbaAtiva(aba.id)}
                      className={`px-4 py-2.5 rounded-xl text-left transition-all border ${
                        selecionada
                          ? "bg-primary-600/20 border-primary-500/50 text-white shadow-lg shadow-primary-500/10"
                          : "bg-white/[0.03] border-white/10 text-ink-300 hover:bg-white/[0.06] hover:text-white"
                      }`}
                    >
                      <div className="text-xs font-bold tracking-wide">{aba.rotulo}</div>
                      <div className="text-[11px] text-ink-400">{aba.subtitulo}</div>
                    </button>
                  );
                })}
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setPreviewAberto(true)}
                  className="px-4 py-2.5 rounded-xl bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/30 text-emerald-300 text-xs font-semibold transition-all flex items-center gap-2"
                >
                  <span>📱</span>
                  <span>Simular Preview (Mobile / Tablet / Desktop)</span>
                </button>
              </div>
            </div>

            {/* ABA 1: COPYWRITING & HERO */}
            {abaAtiva === "copy" && (
              <div className="space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <Campo
                    rotulo="Headline Principal (H1 de Alto Impacto)"
                    nome="titulo"
                    tipo="input"
                    value={v.titulo ?? ""}
                    onChange={(e) => a("titulo", e.target.value)}
                    placeholder="Ex.: Transforme sua Operação com Sistemas Sob Medida e IA"
                    required
                  />
                  <Campo
                    rotulo="Slug da URL Pública (/lp/[slug])"
                    nome="slug"
                    tipo="input"
                    value={v.slug ?? ""}
                    onChange={(e) => a("slug", e.target.value)}
                    placeholder="Ex.: desenvolvimento-sistemas-sob-medida"
                    dica="Apenas letras minúsculas, números e hífens. Deixe vazio para gerar do título."
                  />
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <Campo
                    rotulo="Badge de Autoridade no Topo"
                    nome="badgeTopo"
                    tipo="input"
                    value={v.badgeTopo ?? ""}
                    onChange={(e) => a("badgeTopo", e.target.value)}
                    placeholder="Ex.: ENGENHARIA DE SOFTWARE & IA DE MISSÃO CRÍTICA"
                  />
                  <div className="flex items-center pt-4">
                    <Alternar
                      rotulo="Campanha Ativa (No Ar)"
                      dica="Quando ativa, pode ser acessada em /lp/[slug] pelos anúncios."
                      checked={Boolean(v.ativo)}
                      onChange={(e) => a("ativo", e.target.checked)}
                    />
                  </div>
                </div>

                <Campo
                  rotulo="Subtítulo / Proposta Única de Valor (UVP)"
                  nome="subtitulo"
                  tipo="textarea"
                  value={v.subtitulo ?? ""}
                  onChange={(e) => a("subtitulo", e.target.value)}
                  placeholder="Explique em 2 linhas como sua solução resolve a dor principal do cliente e gera ROI..."
                  rows={3}
                />

                <EditorTinyMCE
                  rotulo="Argumentação Completa de Vendas (HTML Rico)"
                  valor={v.conteudoRicoHtml ?? ""}
                  onChange={(novoHtml) => a("conteudoRicoHtml", novoHtml)}
                  placeholder="Estruture os argumentos técnicos e comerciais, provas de valor e garantias..."
                  altura={420}
                  obrigatorio
                />
              </div>
            )}

            {/* ABA 2: OFERTA, MÍDIA & CONVERSÃO */}
            {abaAtiva === "oferta" && (
              <div className="space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <Campo
                    rotulo="Texto do Botão Principal (CTA)"
                    nome="textoCta"
                    tipo="input"
                    value={v.textoCta ?? ""}
                    onChange={(e) => a("textoCta", e.target.value)}
                    placeholder="Ex.: SOLICITAR DIAGNÓSTICO EXECUTIVO GRATUITO"
                    required
                  />
                  <Campo
                    rotulo="Link Direto Customizado do CTA (Opcional)"
                    nome="linkCta"
                    tipo="input"
                    value={v.linkCta ?? ""}
                    onChange={(e) => a("linkCta", e.target.value)}
                    placeholder="Deixe em branco para abrir o WhatsApp Oficial com a mensagem abaixo"
                    dica="Se preenchido, redireciona para este link em vez do WhatsApp automático."
                  />
                </div>

                <Campo
                  rotulo="Mensagem Pré-Formatada do WhatsApp Comercial"
                  nome="whatsappMensagem"
                  tipo="textarea"
                  value={v.whatsappMensagem ?? ""}
                  onChange={(e) => a("whatsappMensagem", e.target.value)}
                  placeholder="Olá! Vim pela página da campanha e gostaria de solicitar uma proposta comercial."
                  rows={2}
                  dica="Esta mensagem chega pronta no WhatsApp (66) 9 8413-0316 junto com a origem UTM do anúncio."
                />

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <Campo
                    rotulo="Imagem de Destaque / Mockup no Hero (URL ou caminho)"
                    nome="imagemDestaque"
                    tipo="input"
                    value={v.imagemDestaque ?? ""}
                    onChange={(e) => a("imagemDestaque", e.target.value)}
                    placeholder="/assets/images/planos/fibra-ultra.webp ou https://..."
                  />
                  <Campo
                    rotulo="Vídeo de Vendas / VSL (URL Embed YouTube ou Vimeo - Opcional)"
                    nome="videoUrl"
                    tipo="input"
                    value={v.videoUrl ?? ""}
                    onChange={(e) => a("videoUrl", e.target.value)}
                    placeholder="https://www.youtube.com/embed/..."
                    dica="Se informado, exibe um player de vídeo de alta conversão no Hero da Landing Page."
                  />
                </div>
              </div>
            )}

            {/* ABA 3: BLOCOS & CONSTRUTOR VISUAL (DIFERENCIAIS + FAQ) */}
            {abaAtiva === "blocos" && (
              <div className="space-y-8">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6 p-5 rounded-xl bg-white/[0.02] border border-white/10">
                  <Alternar
                    rotulo="Exibir Barra Superior de Escassez / Urgência"
                    dica="Faixa de destaque no topo da página para aumentar a conversão imediata."
                    checked={Boolean(v.mostrarUrgencia)}
                    onChange={(e) => a("mostrarUrgencia", e.target.checked)}
                  />
                  <Alternar
                    rotulo="Exibir Barra Flutuante de WhatsApp no Mobile (Sticky CTA)"
                    dica="Mantém o botão de conversão fixo na base da tela em celulares."
                    checked={Boolean(v.mostrarStickyCtaMobile)}
                    onChange={(e) => a("mostrarStickyCtaMobile", e.target.checked)}
                  />
                  <Alternar
                    rotulo="Exibir Seção de Provas Sociais (Depoimentos Reais)"
                    dica="Carrega automaticamente os depoimentos ativos cadastrados no sistema."
                    checked={Boolean(v.mostrarProvaSocial)}
                    onChange={(e) => a("mostrarProvaSocial", e.target.checked)}
                  />
                  <Alternar
                    rotulo="Exibir Acordeão de Perguntas Frequentes (FAQ + Schema.org)"
                    dica="Quebra objeções de compra e gera dados estruturados JSON-LD para o Google."
                    checked={Boolean(v.mostrarFaq)}
                    onChange={(e) => a("mostrarFaq", e.target.checked)}
                  />
                </div>

                {v.mostrarUrgencia && (
                  <Campo
                    rotulo="Texto da Barra de Urgência / Escassez"
                    nome="textoUrgencia"
                    tipo="input"
                    value={v.textoUrgencia ?? ""}
                    onChange={(e) => a("textoUrgencia", e.target.value)}
                    placeholder="Ex.: Agenda Técnica de Outubro/2026: Restam apenas 2 vagas para novos projetos neste mês."
                  />
                )}

                {/* Construtor Visual de Diferenciais */}
                <div className="p-5 rounded-xl bg-white/[0.02] border border-white/10 space-y-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <h3 className="text-base font-bold text-white">
                        Cards de Diferenciais & Benefícios ({diferenciais.length})
                      </h3>
                      <p className="text-xs text-ink-400">
                        Blocos Bento Grid exibidos na Landing Page para destacar seus diferenciais competitivos.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        atualizarDiferenciais([
                          ...diferenciais,
                          {
                            icone: "Sparkles",
                            titulo: "Novo Diferencial Estratégico",
                            descricao: "Descreva o benefício direto para o cliente.",
                          },
                        ])
                      }
                      className="px-3 py-1.5 rounded-lg bg-primary-600/20 hover:bg-primary-600/30 border border-primary-500/40 text-primary-300 text-xs font-semibold"
                    >
                      + Adicionar Card
                    </button>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {diferenciais.map((item, idx) => (
                      <div
                        key={idx}
                        className="p-4 rounded-xl bg-black/30 border border-white/10 space-y-3"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-mono text-primary-400">
                            Card #{idx + 1}
                          </span>
                          <button
                            type="button"
                            onClick={() =>
                              atualizarDiferenciais(diferenciais.filter((_, i) => i !== idx))
                            }
                            className="text-xs text-red-400 hover:text-red-300"
                          >
                            Remover
                          </button>
                        </div>
                        <input
                          type="text"
                          value={item.titulo}
                          onChange={(e) => {
                            const copia = [...diferenciais];
                            copia[idx] = { ...copia[idx], titulo: e.target.value };
                            atualizarDiferenciais(copia);
                          }}
                          placeholder="Título do benefício"
                          className="w-full px-3 py-2 rounded-lg bg-white/5 border border-white/10 text-sm text-white"
                        />
                        <textarea
                          rows={2}
                          value={item.descricao}
                          onChange={(e) => {
                            const copia = [...diferenciais];
                            copia[idx] = { ...copia[idx], descricao: e.target.value };
                            atualizarDiferenciais(copia);
                          }}
                          placeholder="Descrição persuasiva do diferencial"
                          className="w-full px-3 py-2 rounded-lg bg-white/5 border border-white/10 text-xs text-ink-200"
                        />
                      </div>
                    ))}
                  </div>
                </div>

                {/* Construtor Visual de FAQ */}
                <div className="p-5 rounded-xl bg-white/[0.02] border border-white/10 space-y-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <h3 className="text-base font-bold text-white">
                        Perguntas Frequentes — Quebra de Objeções ({faqs.length})
                      </h3>
                      <p className="text-xs text-ink-400">
                        Adicione perguntas e respostas para eliminar dúvidas antes do clique no WhatsApp.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        atualizarFaqs([
                          ...faqs,
                          {
                            pergunta: "Qual o prazo médio de entrega?",
                            resposta:
                              "Trabalhamos com entregas ágeis semanais e cronograma executivo validado na primeira reunião.",
                          },
                        ])
                      }
                      className="px-3 py-1.5 rounded-lg bg-primary-600/20 hover:bg-primary-600/30 border border-primary-500/40 text-primary-300 text-xs font-semibold"
                    >
                      + Adicionar Pergunta
                    </button>
                  </div>

                  <div className="space-y-3">
                    {faqs.map((item, idx) => (
                      <div
                        key={idx}
                        className="p-4 rounded-xl bg-black/30 border border-white/10 space-y-3"
                      >
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-mono text-emerald-400">
                            Pergunta #{idx + 1}
                          </span>
                          <button
                            type="button"
                            onClick={() => atualizarFaqs(faqs.filter((_, i) => i !== idx))}
                            className="text-xs text-red-400 hover:text-red-300"
                          >
                            Remover
                          </button>
                        </div>
                        <input
                          type="text"
                          value={item.pergunta}
                          onChange={(e) => {
                            const copia = [...faqs];
                            copia[idx] = { ...copia[idx], pergunta: e.target.value };
                            atualizarFaqs(copia);
                          }}
                          placeholder="Pergunta frequente do cliente"
                          className="w-full px-3 py-2 rounded-lg bg-white/5 border border-white/10 text-sm text-white"
                        />
                        <textarea
                          rows={2}
                          value={item.resposta}
                          onChange={(e) => {
                            const copia = [...faqs];
                            copia[idx] = { ...copia[idx], resposta: e.target.value };
                            atualizarFaqs(copia);
                          }}
                          placeholder="Resposta clara e convincente"
                          className="w-full px-3 py-2 rounded-lg bg-white/5 border border-white/10 text-xs text-ink-200"
                        />
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* ABA 4: TRÁFEGO PAGO & PIXELS */}
            {abaAtiva === "trafego" && (
              <div className="space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <Campo
                    rotulo="UTM Source Padrão"
                    nome="utmSourcePadrao"
                    tipo="input"
                    value={v.utmSourcePadrao ?? ""}
                    onChange={(e) => a("utmSourcePadrao", e.target.value)}
                    placeholder="Ex.: google_ads, meta_ads, linkedin_ads"
                    dica="Usado quando o visitante acessa sem parâmetro utm_source na URL."
                  />
                  <Campo
                    rotulo="UTM Campaign Padrão"
                    nome="utmCampaignPadrao"
                    tipo="input"
                    value={v.utmCampaignPadrao ?? ""}
                    onChange={(e) => a("utmCampaignPadrao", e.target.value)}
                    placeholder="Ex.: campanha_software_outubro_2026"
                  />
                </div>

                <Campo
                  rotulo="IDs / Tags de Pixel de Conversão (Meta Pixel ID / Google Ads AW-XXXX)"
                  nome="tagPixelHead"
                  tipo="textarea"
                  value={v.tagPixelHead ?? ""}
                  onChange={(e) => a("tagPixelHead", e.target.value)}
                  placeholder="Ex.: AW-123456789 ou Meta Pixel ID: 9876543210"
                  rows={4}
                  dica="Identificadores de rastreamento para disparo de evento de Lead quando o visitante clica no CTA."
                />
              </div>
            )}

            {/* ABA 5: SEO & VIGÊNCIA */}
            {abaAtiva === "seo" && (
              <div className="space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <Campo
                    rotulo="Título SEO (Meta Title)"
                    nome="metaTitulo"
                    tipo="input"
                    value={v.metaTitulo ?? ""}
                    onChange={(e) => a("metaTitulo", e.target.value)}
                    placeholder="Deixe vazio para usar a Headline Principal"
                  />
                  <Campo
                    rotulo="Descrição SEO (Meta Description)"
                    nome="metaDescricao"
                    tipo="textarea"
                    value={v.metaDescricao ?? ""}
                    onChange={(e) => a("metaDescricao", e.target.value)}
                    placeholder="Resumo persuasivo para compartilhamento no WhatsApp, LinkedIn e Google."
                    rows={2}
                  />
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <Campo
                    rotulo="Início da Veiculação (Opcional)"
                    nome="dataInicio"
                    tipo="input"
                    type="datetime-local"
                    value={formatarDataParaInput(v.dataInicio)}
                    onChange={(e) => a("dataInicio", e.target.value)}
                    dica="Deixe vazio para liberar imediatamente."
                  />
                  <Campo
                    rotulo="Encerramento Automático da Campanha (Opcional)"
                    nome="dataFim"
                    tipo="input"
                    type="datetime-local"
                    value={formatarDataParaInput(v.dataFim)}
                    onChange={(e) => a("dataFim", e.target.value)}
                    dica="Deixe vazio para manter a campanha sempre disponível."
                  />
                </div>
              </div>
            )}

            {/* MODAL DE SIMULAÇÃO RESPONSIVA (MOBILE / TABLET / DESKTOP) */}
            {previewAberto && (
              <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex flex-col p-4 md:p-6">
                <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-white/10">
                  <div>
                    <h3 className="text-sm font-bold text-white">
                      Simulador Responsivo da Landing Page (Outubro 2026)
                    </h3>
                    <p className="text-xs text-ink-400">
                      Visualize como sua oferta aparece em celulares, tablets e desktops antes de salvar.
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    {(["mobile", "tablet", "desktop"] as const).map((disp) => (
                      <button
                        key={disp}
                        type="button"
                        onClick={() => setDispositivoPreview(disp)}
                        className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-all ${
                          dispositivoPreview === disp
                            ? "bg-primary-600 text-white border-primary-500"
                            : "bg-white/5 text-ink-300 border-white/10 hover:text-white"
                        }`}
                      >
                        {disp === "mobile"
                          ? "📱 Celular (390px)"
                          : disp === "tablet"
                          ? "📟 Tablet (768px)"
                          : "🖥️ Desktop (100%)"}
                      </button>
                    ))}
                    <button
                      type="button"
                      onClick={() => setPreviewAberto(false)}
                      className="px-4 py-1.5 rounded-lg bg-red-500/20 hover:bg-red-500/30 border border-red-500/40 text-red-200 text-xs font-semibold ml-2"
                    >
                      Fechar Preview
                    </button>
                  </div>
                </div>

                <div className="flex-1 overflow-y-auto flex justify-center py-6">
                  <div
                    className={`bg-[#050814] text-white rounded-2xl border border-white/15 overflow-y-auto shadow-2xl transition-all duration-300 ${
                      dispositivoPreview === "mobile"
                        ? "w-[390px]"
                        : dispositivoPreview === "tablet"
                        ? "w-[768px]"
                        : "w-full max-w-6xl"
                    }`}
                  >
                    {v.mostrarUrgencia && v.textoUrgencia && (
                      <div className="bg-gradient-to-r from-indigo-600 via-purple-600 to-emerald-600 px-4 py-2 text-center text-xs font-bold text-white">
                        ⚡ {v.textoUrgencia}
                      </div>
                    )}
                    <div className="p-6 md:p-12 space-y-8">
                      <div className="space-y-4 text-center max-w-3xl mx-auto">
                        {v.badgeTopo && (
                          <span className="inline-block px-3.5 py-1 rounded-full bg-indigo-500/15 border border-indigo-500/30 text-indigo-300 text-xs font-bold tracking-wider uppercase">
                            {v.badgeTopo}
                          </span>
                        )}
                        <h1 className="text-base xl:text-lg font-extrabold tracking-tight text-white">
                          {v.titulo || "Headline Principal da Sua Oferta"}
                        </h1>
                        {v.subtitulo && (
                          <p className="text-sm md:text-base text-slate-300 leading-relaxed">
                            {v.subtitulo}
                          </p>
                        )}
                        <div className="pt-2">
                          <span className="inline-flex items-center gap-2 px-6 py-3.5 rounded-xl bg-emerald-500 text-slate-950 font-extrabold text-sm shadow-lg shadow-emerald-500/25">
                            {v.textoCta || "FALAR COM ESPECIALISTA AGORA"}
                          </span>
                        </div>
                      </div>

                      {diferenciais.length > 0 && (
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-4">
                          {diferenciais.map((d, i) => (
                            <div
                              key={i}
                              className="p-5 rounded-xl bg-white/[0.03] border border-white/10"
                            >
                              <h3 className="font-bold text-white text-sm mb-1">{d.titulo}</h3>
                              <p className="text-xs text-slate-400">{d.descricao}</p>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        );
      }}
    />
  );
}

