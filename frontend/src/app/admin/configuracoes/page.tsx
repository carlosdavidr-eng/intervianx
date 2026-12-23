"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import AdminLayout from "@/componentes/AdminLayout";
import CabecalhoPagina from "@/componentes/admin/CabecalhoPagina";
import Skeleton from "@/componentes/ui/skeleton";
import Botao from "@/componentes/ui/botao";
import { requisicaoApi } from "@/lib/api";
import {
  IconeGrafico,
  IconeEngrenagem,
  IconeSalvar,
  IconeSucessoCirculo,
  IconeErroCirculo,
} from "@/componentes/ui/IconesModernos";

interface Configuracao {
  id: number;
  chave: string;
  valor: string;
  descricao: string | null;
}

type AbaConfiguracoes = "identidade" | "hero" | "sociais" | "ga4" | "avancado";

const CHAVES_IDENTIDADE = new Set([
  "empresa_razao_social",
  "empresa_nome_fantasia",
  "empresa_cnpj",
  "empresa_cnae_principal",
  "empresa_slogan_rodape",
  "empresa_whatsapp",
  "empresa_whatsapp_formatado",
  "empresa_whatsapp_mensagem_padrao",
  "empresa_email_comercial",
  "empresa_email_suporte",
  "empresa_horario_atendimento",
  "empresa_endereco_resumido",
  "nome_site",
  "razao_social",
  "cnpj_empresa",
  "descricao_site",
  "email_contato",
  "email_suporte",
  "telefone_contato",
  "whatsapp",
  "whatsapp_numero",
  "endereco",
  "horario_atendimento",
  "rodape_texto_direitos",
]);

const CHAVES_HERO = new Set([
  "home_hero_badge",
  "home_hero_titulo",
  "home_hero_titulo_prefixo",
  "home_hero_titulo_destaque",
  "home_hero_subtitulo",
  "home_hero_cta_primario",
  "home_hero_cta_secundario",
  "home_hero_cta_1_texto",
  "home_hero_cta_1_link",
  "home_hero_cta_2_texto",
  "home_hero_cta_2_link",
  "home_hero_cta_3_texto",
  "home_hero_cta_3_link",
  "empresa_metrica_roas_medio",
  "empresa_metrica_sla_disponibilidade",
  "empresa_metrica_retencao_clientes",
  "empresa_metrica_latencia_media",
  "home_metrica_1_valor",
  "home_metrica_1_rotulo",
  "home_metrica_2_valor",
  "home_metrica_2_rotulo",
  "home_metrica_3_valor",
  "home_metrica_3_rotulo",
  "home_metrica_4_valor",
  "home_metrica_4_rotulo",
]);

const CHAVES_SOCIAIS = new Set([
  "social_linkedin",
  "social_instagram",
  "social_whatsapp_direto",
  "redes_sociais_instagram",
  "redes_sociais_linkedin",
  "redes_sociais_github",
  "redes_sociais_facebook",
  "redes_sociais_youtube",
]);

export default function ConfiguracoesAdmin() {
  const [configuracoes, setConfiguracoes] = useState<Configuracao[]>([]);
  const [valoresEditados, setValoresEditados] = useState<Record<string, string>>({});
  const [abaAtiva, setAbaAtiva] = useState<AbaConfiguracoes>("identidade");
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState("");
  const [mensagem, setMensagem] = useState("");
  const [salvando, setSalvando] = useState<string | null>(null);

  // Estados dedicados para o Google Analytics
  const [gaId, setGaId] = useState("");
  const [gaPropertyId, setGaPropertyId] = useState("");
  const [gaServiceAccountJson, setGaServiceAccountJson] = useState("");
  const [testandoConexaoGA, setTestandoConexaoGA] = useState(false);
  const [resultadoTesteGA, setResultadoTesteGA] = useState<{
    sucesso?: boolean;
    mensagem?: string;
  } | null>(null);

  const carregarConfiguracoes = async () => {
    setErro("");
    const resposta = await requisicaoApi<Configuracao[]>("/admin/configuracoes");
    if (resposta.sucesso) {
      setConfiguracoes(resposta.dados);

      const mapaValores: Record<string, string> = {};
      for (const c of resposta.dados) {
        mapaValores[c.chave] = c.valor ?? "";
      }
      setValoresEditados(mapaValores);

      setGaId(mapaValores["google_analytics_id"] || "");
      setGaPropertyId(mapaValores["google_analytics_property_id"] || "");
      setGaServiceAccountJson(mapaValores["google_service_account_json"] || "");
    } else {
      setErro(resposta.erro?.mensagem || "Erro ao carregar configurações");
    }
    setCarregando(false);
  };

  useEffect(() => {
    carregarConfiguracoes();
  }, []);

  const salvarConfiguracao = async (chave: string, valor: string, descricao?: string) => {
    setSalvando(chave);
    setErro("");
    setResultadoTesteGA(null);
    const resposta = await requisicaoApi(`/admin/configuracoes/${chave}`, {
      method: "PUT",
      body: JSON.stringify({ valor, descricao }),
    });
    if (resposta.sucesso) {
      setMensagem(`Configuração '${chave}' salva com sucesso!`);
      setTimeout(() => setMensagem(""), 4000);
      carregarConfiguracoes();
    } else {
      setErro(resposta.erro?.mensagem || "Erro ao salvar configuração");
    }
    setSalvando(null);
  };

  const salvarLoteDaAba = async (lista: Configuracao[]) => {
    if (lista.length === 0) return;
    setSalvando("lote_aba");
    setErro("");
    const payload = {
      configuracoes: lista.map((item) => ({
        chave: item.chave,
        valor: valoresEditados[item.chave] ?? item.valor ?? "",
        descricao: item.descricao || undefined,
      })),
    };

    const resposta = await requisicaoApi("/admin/configuracoes", {
      method: "PUT",
      body: JSON.stringify(payload),
    });

    if (resposta.sucesso) {
      setMensagem("Todas as configurações desta seção foram salvas e publicadas no site!");
      setTimeout(() => setMensagem(""), 4000);
      carregarConfiguracoes();
    } else {
      setErro(resposta.erro?.mensagem || "Erro ao salvar lote de configurações");
    }
    setSalvando(null);
  };

  const salvarTodasConfiguracoesGA = async () => {
    setSalvando("ga_todos");
    setErro("");
    setResultadoTesteGA(null);

    try {
      await Promise.all([
        requisicaoApi("/admin/configuracoes/google_analytics_id", {
          method: "PUT",
          body: JSON.stringify({
            valor: gaId.trim(),
            descricao: "ID de Medição do Google Analytics 4 (ex: G-XXXXXXXXXX)",
          }),
        }),
        requisicaoApi("/admin/configuracoes/google_analytics_property_id", {
          method: "PUT",
          body: JSON.stringify({
            valor: gaPropertyId.trim(),
            descricao: "ID numérico da propriedade no GA4 (ex: 475891835)",
          }),
        }),
      ]);

      setMensagem("Parâmetros públicos do Google Analytics 4 atualizados com sucesso!");
      setTimeout(() => setMensagem(""), 4000);
      carregarConfiguracoes();
    } catch (err: any) {
      setErro(err?.message || "Erro ao salvar parâmetros do Google Analytics");
    } finally {
      setSalvando(null);
    }
  };

  const testarConexaoGA = async () => {
    setTestandoConexaoGA(true);
    setResultadoTesteGA(null);

    const resposta = await requisicaoApi<{ sucesso: boolean; mensagem: string }>(
      "/admin/analytics/google/testar",
      { method: "POST" }
    );

    if (resposta.sucesso) {
      setResultadoTesteGA({
        sucesso: true,
        mensagem:
          resposta.mensagem || "Conexão com a Google Analytics Data API validada com sucesso!",
      });
    } else {
      setResultadoTesteGA({
        sucesso: false,
        mensagem:
          resposta.erro?.mensagem ||
          "Não foi possível conectar com o Google Analytics. Verifique o Property ID e o JSON da Conta de Serviço.",
      });
    }

    setTestandoConexaoGA(false);
  };

  const configuracoesSemGA = configuracoes.filter(
    (c) =>
      !c.chave.startsWith("google_analytics_") &&
      !c.chave.startsWith("google_service_account_")
  );

  const listaIdentidade = configuracoesSemGA.filter((c) => CHAVES_IDENTIDADE.has(c.chave));
  const listaHero = configuracoesSemGA.filter((c) => CHAVES_HERO.has(c.chave));
  const listaSociais = configuracoesSemGA.filter((c) => CHAVES_SOCIAIS.has(c.chave));
  const listaAvancado = configuracoesSemGA.filter(
    (c) =>
      !CHAVES_IDENTIDADE.has(c.chave) &&
      !CHAVES_HERO.has(c.chave) &&
      !CHAVES_SOCIAIS.has(c.chave)
  );

  const abas: { id: AbaConfiguracoes; rotulo: string; resumo: string }[] = [
    {
      id: "identidade",
      rotulo: "Identidade, Contatos & Rodapé",
      resumo: "CNPJ, WhatsApp, e-mails e endereço",
    },
    {
      id: "hero",
      rotulo: "Hero da Home & Métricas",
      resumo: "Headline, subtítulo, CTAs e contadores",
    },
    {
      id: "sociais",
      rotulo: "Redes Sociais",
      resumo: "Links oficiais de Instagram, LinkedIn e GitHub",
    },
    {
      id: "ga4",
      rotulo: "Google Analytics 4 (GA4)",
      resumo: "ID de medição e credenciais da Data API",
    },
    {
      id: "avancado",
      rotulo: "Outras Chaves Globais",
      resumo: "Parâmetros extras do sistema",
    },
  ];

  const renderizarGradeConfiguracoes = (
    tituloSecao: string,
    descricaoSecao: string,
    itensSecao: Configuracao[]
  ) => (
    <div className="bg-white dark:bg-slate-900/60 border border-slate-200/80 dark:border-slate-800 shadow-sm rounded-3xl p-6 md:p-8 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-200 dark:border-slate-800">
        <div>
          <h2 className="text-sm font-heading font-bold text-slate-900 dark:text-white">{tituloSecao}</h2>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-0.5">{descricaoSecao}</p>
        </div>
        {itensSecao.length > 0 && (
          <Botao
            variante="primario"
            tamanho="sm"
            carregando={salvando === "lote_aba"}
            onClick={() => salvarLoteDaAba(itensSecao)}
            className="!rounded-xl inline-flex items-center gap-2"
          >
            <IconeSalvar className="w-4 h-4" />
            <span>Salvar Todos desta Seção</span>
          </Botao>
        )}
      </div>

      {itensSecao.length === 0 ? (
        <p className="text-xs text-slate-500 py-4">
          Nenhuma chave cadastrada nesta categoria no momento.
        </p>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {itensSecao.map((config) => (
            <div
              key={config.chave}
              className="space-y-2 p-4 rounded-2xl bg-slate-50 dark:bg-slate-950/40 border border-slate-200/80 dark:border-slate-800/60"
            >
              <label
                htmlFor={`config-${config.chave}`}
                className="block text-sm font-medium text-slate-700 dark:text-slate-200"
              >
                {config.descricao || config.chave}
              </label>
              <div className="flex gap-2">
                <input
                  id={`config-${config.chave}`}
                  type="text"
                  value={valoresEditados[config.chave] ?? config.valor ?? ""}
                  onChange={(e) =>
                    setValoresEditados((prev) => ({
                      ...prev,
                      [config.chave]: e.target.value,
                    }))
                  }
                  className="w-full px-4 py-2 text-sm border border-slate-200 dark:border-slate-700 rounded-xl bg-white dark:bg-slate-900 text-slate-900 dark:text-white focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 transition"
                  autoComplete="off"
                />
                <Botao
                  variante="secundario"
                  tamanho="sm"
                  carregando={salvando === config.chave}
                  onClick={() =>
                    salvarConfiguracao(
                      config.chave,
                      valoresEditados[config.chave] ?? config.valor ?? "",
                      config.descricao || undefined
                    )
                  }
                  className="!rounded-xl"
                >
                  Salvar
                </Botao>
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400 font-mono">{config.chave}</p>
            </div>
          ))}
        </div>
      )}
    </div>
  );

  return (
    <AdminLayout>
      <CabecalhoPagina
        titulo="Configurações Globais & Conteúdo Dinâmico"
        descricao="Gerencie os textos da Home, dados institucionais, rodapé, redes sociais e Google Analytics 4 em tempo real"
      />

      {erro && (
        <div
          className="p-4 rounded-xl mb-6 bg-red-500/10 text-red-300 border border-red-500/30 flex items-center justify-between"
          role="alert"
        >
          <span>{erro}</span>
          <button
            onClick={carregarConfiguracoes}
            className="underline font-medium text-red-300 hover:text-red-200"
          >
            Tentar novamente
          </button>
        </div>
      )}

      {mensagem && (
        <div
          className="p-4 rounded-xl mb-6 bg-emerald-500/10 text-emerald-300 border border-emerald-500/30 flex items-center gap-3 animate-fade-in"
          role="alert"
        >
          <svg
            className="w-5 h-5 text-emerald-400 flex-shrink-0"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"
            />
          </svg>
          {mensagem}
        </div>
      )}

      {/* Navegação por Abas */}
      <div className="flex flex-wrap gap-2 mb-6">
        {abas.map((aba) => {
          const ativa = abaAtiva === aba.id;
          return (
            <button
              key={aba.id}
              type="button"
              onClick={() => setAbaAtiva(aba.id)}
              className={`px-4 py-2.5 rounded-2xl text-left border transition-all ${
                ativa
                  ? "bg-indigo-50 border-indigo-400 text-indigo-950 dark:bg-indigo-600/20 dark:border-indigo-500/50 dark:text-white shadow-sm dark:shadow-lg dark:shadow-indigo-500/10"
                  : "bg-white dark:bg-slate-900/60 border-slate-200/80 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-900 hover:text-slate-900 dark:hover:text-white shadow-sm"
              }`}
            >
              <div className="text-xs font-bold">{aba.rotulo}</div>
              <div className="text-[11px] text-slate-500 dark:text-slate-400">{aba.resumo}</div>
            </button>
          );
        })}
      </div>

      {carregando ? (
        <div className="space-y-6">
          <div className="bg-white dark:bg-slate-900/60 border border-slate-200/80 dark:border-slate-800 rounded-2xl p-6 shadow-sm">
            <Skeleton largura="w-1/3" altura="h-6" className="mb-4" />
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {[1, 2, 3, 4].map((i) => (
                <Skeleton key={i} largura="w-full" altura="h-16" />
              ))}
            </div>
          </div>
        </div>
      ) : (
        <div className="space-y-8">
          {abaAtiva === "identidade" &&
            renderizarGradeConfiguracoes(
              "Identidade Corporativa, Contatos & Rodapé",
              "Altere o telefone, WhatsApp, e-mails, endereço e textos institucionais exibidos no cabeçalho, rodapé e páginas públicas.",
              listaIdentidade
            )}

          {abaAtiva === "hero" &&
            renderizarGradeConfiguracoes(
              "Hero da Página Inicial (Home) & Métricas de Autoridade",
              "Personalize a chamada principal, subtítulo, botões de ação e contadores exibidos na página principal.",
              listaHero
            )}

          {abaAtiva === "sociais" &&
            renderizarGradeConfiguracoes(
              "Redes Sociais & Perfis Oficiais",
              "URLs oficiais exibidas no rodapé e nos metadados estruturados da empresa.",
              listaSociais
            )}

          {abaAtiva === "avancado" &&
            renderizarGradeConfiguracoes(
              "Outras Configurações da Plataforma",
              "Chaves e parâmetros globais adicionais armazenados no banco de dados.",
              listaAvancado
            )}

          {abaAtiva === "ga4" && (
            <div className="relative overflow-hidden rounded-3xl border border-indigo-200 dark:border-indigo-500/30 bg-white dark:bg-gradient-to-b dark:from-slate-900/90 dark:via-slate-900/60 dark:to-slate-950/90 p-6 md:p-8 shadow-sm dark:shadow-2xl backdrop-blur-xl">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-slate-200 dark:border-indigo-500/20">
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 rounded-2xl bg-amber-500/10 dark:bg-gradient-to-br dark:from-amber-500/20 dark:to-indigo-500/20 border border-amber-500/30 flex items-center justify-center shadow-glow-primary">
                    <IconeGrafico className="w-6 h-6 text-amber-500 dark:text-amber-400" />
                  </div>
                  <div>
                    <h2 className="text-sm font-heading font-bold text-slate-900 dark:text-white flex items-center gap-2">
                      Google Analytics 4 (GA4)
                      <span className="text-xs px-2.5 py-0.5 rounded-full bg-emerald-500/10 text-emerald-800 dark:text-emerald-400 border border-emerald-500/30 font-semibold">
                        Ativo no Site
                      </span>
                    </h2>
                    <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-0.5">
                      Altere o ID a qualquer momento. O site público atualiza imediatamente sem reiniciar o servidor.
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <Link href="/admin/analytics">
                    <Botao
                      variante="primario"
                      tamanho="sm"
                      className="!rounded-xl shadow-glow-primary inline-flex items-center gap-1.5"
                    >
                      <IconeGrafico className="w-3.5 h-3.5" />
                      <span>Ver Gráficos do GA4</span>
                    </Botao>
                  </Link>
                </div>
              </div>

              <div className="mt-6 space-y-6">
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <label
                      htmlFor="ga-measurement-id"
                      className="block text-sm font-semibold text-slate-800 dark:text-slate-200"
                    >
                      ID de Medição do Google Analytics (Measurement ID)
                    </label>
                    <span className="text-xs text-indigo-600 dark:text-indigo-400 font-mono">
                      Chave: google_analytics_id
                    </span>
                  </div>
                  <div className="flex flex-col sm:flex-row gap-2">
                    <input
                      id="ga-measurement-id"
                      type="text"
                      value={gaId}
                      onChange={(e) => setGaId(e.target.value)}
                      placeholder="Ex: G-ABC123XYZ4"
                      className="w-full px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/80 text-slate-900 dark:text-white font-mono placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/30 transition"
                    />
                    <Botao
                      variante="secundario"
                      tamanho="sm"
                      carregando={salvando === "google_analytics_id"}
                      onClick={() =>
                        salvarConfiguracao(
                          "google_analytics_id",
                          gaId.trim(),
                          "ID de Medição do Google Analytics 4 (ex: G-XXXXXXXXXX)"
                        )
                      }
                      className="sm:w-32 justify-center shrink-0 !rounded-xl"
                    >
                      Salvar ID
                    </Botao>
                  </div>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Encontrado no painel do Google Analytics em:{" "}
                    <em>Administrador &gt; Fluxos de dados &gt; Web &gt; ID da métrica</em>.
                  </p>
                </div>

                <div className="p-5 rounded-2xl bg-slate-50 dark:bg-slate-950/60 border border-slate-200/80 dark:border-slate-800/80 space-y-4">
                  <div className="flex items-center gap-2 text-sm font-semibold text-amber-600 dark:text-amber-400">
                    <IconeEngrenagem className="w-4 h-4 text-amber-500 dark:text-amber-400" />
                    <span>Configuração da API de Relatórios (Para exibir gráficos no painel)</span>
                  </div>
                  <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                    Para que a área administrativa consulte as estatísticas reais via{" "}
                    <strong>Google Analytics Data API</strong>, forneça o ID numérico da propriedade
                    e o JSON da Conta de Serviço (Service Account) com permissão de leitor. Estas
                    chaves são protegidas e jamais são expostas na API pública.
                  </p>

                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 pt-2">
                    <div className="space-y-1.5">
                      <label
                        htmlFor="ga-property-id"
                        className="block text-xs font-medium text-slate-700 dark:text-slate-300"
                      >
                        ID da Propriedade no GA4 (Property ID - Apenas números)
                      </label>
                      <input
                        id="ga-property-id"
                        type="text"
                        value={gaPropertyId}
                        onChange={(e) => setGaPropertyId(e.target.value)}
                        placeholder="Ex: 468123456"
                        className="w-full px-3.5 py-2 text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900/90 text-slate-900 dark:text-white font-mono placeholder:text-slate-400 dark:placeholder:text-slate-600 focus:border-amber-500 focus:ring-2 focus:ring-amber-500/20 transition"
                      />
                      <p className="text-[11px] text-slate-500">
                        Localizado em:{" "}
                        <em>
                          Administrador &gt; Configurações da propriedade &gt; Detalhes da
                          propriedade
                        </em>
                        .
                      </p>
                    </div>

                    <div className="space-y-1.5">
                      <span className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                        Cofre Criptográfico da Conta de Serviço (AES-256-GCM)
                      </span>
                      <div className="p-3.5 rounded-xl border border-emerald-500/30 bg-emerald-500/5 text-xs text-slate-700 dark:text-slate-300 space-y-2">
                        <div className="font-semibold text-emerald-800 dark:text-emerald-300">
                          🔒 Chave JSON Protegida no Cofre AES-256-GCM (`integracoes_credenciais`)
                        </div>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400">
                          Por segurança Zero-Trust, a chave privada da Service Account (`google-analytic-intervia@intervia-508115.iam.gserviceaccount.com`) é armazenada criptografada e gerenciada exclusivamente na Central do GA4.
                        </p>
                        <Link
                          href="/admin/analytics"
                          className="inline-block text-indigo-600 dark:text-indigo-400 hover:text-indigo-700 dark:hover:text-indigo-300 font-semibold underline"
                        >
                          Gerenciar Cofre AES-256-GCM e Propriedade 475891835 →
                        </Link>
                      </div>
                    </div>
                  </div>

                  <div className="pt-2 flex flex-wrap items-center justify-between gap-3">
                    <Botao
                      variante="secundario"
                      tamanho="sm"
                      carregando={salvando === "ga_todos"}
                      onClick={salvarTodasConfiguracoesGA}
                      className="!rounded-xl inline-flex items-center gap-1.5"
                    >
                      <IconeSalvar className="w-3.5 h-3.5 text-primary-300" />
                      <span>Salvar Todos os Parâmetros do GA4</span>
                    </Botao>

                    <Botao
                      variante="fantasma"
                      tamanho="sm"
                      carregando={testandoConexaoGA}
                      onClick={testarConexaoGA}
                      className="!rounded-xl border border-amber-500/30 text-amber-300 hover:bg-amber-500/10 inline-flex items-center gap-1.5"
                    >
                      <svg
                        className="w-3.5 h-3.5 text-amber-400"
                        fill="none"
                        viewBox="0 0 24 24"
                        stroke="currentColor"
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth={1.8}
                          d="M13 10V3L4 14h7v7l9-11h-7z"
                        />
                      </svg>
                      <span>Testar Conexão com a Google Data API</span>
                    </Botao>
                  </div>

                  {resultadoTesteGA && (
                    <div
                      className={`p-3.5 rounded-xl text-xs flex items-start gap-2 border ${
                        resultadoTesteGA.sucesso
                          ? "bg-emerald-500/10 text-emerald-300 border-emerald-500/30"
                          : "bg-rose-500/10 text-rose-300 border-rose-500/30"
                      }`}
                    >
                      <span className="shrink-0 mt-0.5">
                        {resultadoTesteGA.sucesso ? (
                          <IconeSucessoCirculo className="w-4 h-4 text-emerald-400" />
                        ) : (
                          <IconeErroCirculo className="w-4 h-4 text-rose-400" />
                        )}
                      </span>
                      <div className="flex-1">
                        <p className="font-semibold">{resultadoTesteGA.mensagem}</p>
                        {!resultadoTesteGA.sucesso && (
                          <p className="text-[11px] text-rose-400/90 mt-1">
                            Dica: Verifique se a <strong>Google Analytics Data API</strong> está
                            ativada no seu projeto do Google Cloud e se você concedeu acesso ao
                            e-mail da conta de serviço.
                          </p>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>
      )}
    </AdminLayout>
  );
}
