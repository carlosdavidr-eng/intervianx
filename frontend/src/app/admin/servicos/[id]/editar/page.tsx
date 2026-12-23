"use client";

import { useEffect, useState } from "react";
import { useRouter, useParams } from "next/navigation";
import Link from "next/link";
import AdminLayout from "@/componentes/AdminLayout";
import EditorTinyMCE from "@/componentes/ui/EditorTinyMCE";
import Campo from "@/componentes/ui/campo";
import Alternar from "@/componentes/ui/alternar";
import { obterUrlApi } from "@/lib/api";
import {
  IconeSalvar,
  IconeVoltar,
  IconeAlerta,
  IconeCheck,
  IconeLinkExterno,
} from "@/componentes/ui/IconesLGPD";
import { IconeRaio } from "@/componentes/ui/IconesServicos";

export default function EditarServicoPage() {
  const params = useParams();
  const router = useRouter();
  const id = params.id as string;

  const [carregando, setCarregando] = useState(true);
  const [salvando, setSalvando] = useState(false);
  const [mensagemSucesso, setMensagemSucesso] = useState<string | null>(null);
  const [erro, setErro] = useState<string | null>(null);

  // Campos do formulário
  const [titulo, setTitulo] = useState("");
  const [slug, setSlug] = useState("");
  const [subtitulo, setSubtitulo] = useState("");
  const [resumoComercial, setResumoComercial] = useState("");
  const [descricaoRicaHtml, setDescricaoRicaHtml] = useState("");
  const [categoria, setCategoria] = useState("DESENVOLVIMENTO");
  const [iconeBadge, setIconeBadge] = useState("Globe");
  const [tags, setTags] = useState<string[]>([]);
  const [novaTag, setNovaTag] = useState("");
  const [ordemExibicao, setOrdemExibicao] = useState(0);
  const [destaque, setDestaque] = useState(false);
  const [ativo, setAtivo] = useState(true);
  const [metaTitulo, setMetaTitulo] = useState("");
  const [metaDescricao, setMetaDescricao] = useState("");

  useEffect(() => {
    const carregarServico = async () => {
      setCarregando(true);
      setErro(null);
      const token = localStorage.getItem("token");
      const urlApi = obterUrlApi();

      try {
        const res = await fetch(`${urlApi}/admin/servicos/${id}`, {
          headers: { Authorization: `Bearer ${token}` },
        });

        const data = await res.json();
        if (res.ok && data.sucesso) {
          const s = data.dados;
          setTitulo(s.titulo);
          setSlug(s.slug);
          setSubtitulo(s.subtitulo || "");
          setResumoComercial(s.resumoComercial || "");
          setDescricaoRicaHtml(s.descricaoRicaHtml || "");
          setCategoria(s.categoria);
          setIconeBadge(s.iconeBadge || "Globe");
          setTags(s.stackTags || []);
          setOrdemExibicao(s.ordemExibicao || 0);
          setDestaque(s.destaque);
          setAtivo(s.ativo);
          setMetaTitulo(s.metaTitulo || "");
          setMetaDescricao(s.metaDescricao || "");
        } else {
          setErro(data.erro?.mensagem || "Erro ao carregar dados do serviço.");
        }
      } catch {
        setErro("Falha de conexão ao buscar dados.");
      } finally {
        setCarregando(false);
      }
    };

    if (id) carregarServico();
  }, [id]);

  const adicionarTag = (e: React.KeyboardEvent | React.MouseEvent) => {
    if ("key" in e && e.key !== "Enter") return;
    e.preventDefault();
    if (novaTag.trim() && !tags.includes(novaTag.trim())) {
      setTags([...tags, novaTag.trim()]);
      setNovaTag("");
    }
  };

  const removerTag = (tagRemover: string) => {
    setTags(tags.filter((t) => t !== tagRemover));
  };

  const salvarServico = async (e: React.FormEvent) => {
    e.preventDefault();
    setSalvando(true);
    setErro(null);
    setMensagemSucesso(null);

    const token = localStorage.getItem("token");
    const urlApi = obterUrlApi();

    try {
      const res = await fetch(`${urlApi}/admin/servicos/${id}`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          titulo,
          slug,
          subtitulo,
          resumoComercial,
          descricaoRicaHtml,
          categoria,
          iconeBadge,
          stackTags: tags,
          ordemExibicao: Number(ordemExibicao),
          destaque,
          ativo,
          metaTitulo,
          metaDescricao,
        }),
      });

      const data = await res.json();
      if (res.ok && data.sucesso) {
        setMensagemSucesso("Serviço atualizado com sucesso!");
      } else {
        setErro(data.erro?.mensagem || "Erro ao salvar alterações no serviço.");
      }
    } catch {
      setErro("Falha de conexão com o servidor.");
    } finally {
      setSalvando(false);
    }
  };

  return (
    <AdminLayout>
      <div className="space-y-6 max-w-5xl mx-auto">
        {/* Barra Superior */}
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pb-6 border-b border-white/10">
          <div className="flex items-center gap-3">
            <Link
              href="/admin/servicos"
              className="p-2 rounded-xl text-slate-400 hover:text-white hover:bg-white/[0.06] transition"
            >
              <IconeVoltar className="w-5 h-5" />
            </Link>
            <div>
              <div className="flex items-center gap-2">
                <span className="p-1 rounded-lg bg-indigo-500/10 border border-indigo-500/20 text-indigo-400">
                  <IconeRaio className="w-4 h-4" />
                </span>
                <h1 className="text-base xl:text-lg font-heading font-bold text-white tracking-tight">
                  Editar Serviço Prestado (TinyMCE)
                </h1>
              </div>
              <p className="text-xs text-slate-400">
                Slug: <code className="text-indigo-300">/{slug}</code> | Categoria: {categoria}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <Link
              href="/servicos"
              target="_blank"
              className="btn-secundario btn-sm !rounded-xl inline-flex items-center gap-1.5"
            >
              <IconeLinkExterno className="w-3.5 h-3.5" />
              Ver Página Pública
            </Link>
          </div>
        </div>

        {mensagemSucesso && (
          <div className="p-4 rounded-2xl bg-emerald-950/40 border border-emerald-500/40 text-xs text-emerald-300 flex items-center gap-2">
            <IconeCheck className="w-4 h-4 shrink-0" />
            <span>{mensagemSucesso}</span>
          </div>
        )}

        {erro && (
          <div className="p-4 rounded-2xl bg-rose-950/40 border border-rose-500/40 text-xs text-rose-300 flex items-center gap-2">
            <IconeAlerta className="w-4 h-4 shrink-0" />
            <span>{erro}</span>
          </div>
        )}

        {carregando ? (
          <div className="py-20 text-center text-slate-400 flex items-center justify-center gap-3">
            <span className="w-5 h-5 rounded-full border-2 border-primary-500 border-t-transparent animate-spin" />
            Carregando formulário e editor rico...
          </div>
        ) : (
          <form onSubmit={salvarServico} className="space-y-6">
            <div className="bg-white dark:bg-[#0b1021]/80 backdrop-blur-xl border border-slate-200/80 dark:border-white/10 rounded-3xl p-6 sm:p-8 shadow-sm dark:shadow-glass space-y-6">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                <Campo
                  rotulo="Título Oficial do Serviço *"
                  nome="titulo"
                  tipo="input"
                  value={titulo}
                  onChange={(e) => setTitulo(e.target.value)}
                  placeholder="Ex: Criação de Aplicativos Web"
                  required
                />

                <Campo
                  rotulo="Slug URL *"
                  nome="slug"
                  tipo="input"
                  value={slug}
                  onChange={(e) => setSlug(e.target.value)}
                  placeholder="criacao-aplicativos-web"
                  required
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
                <div>
                  <label className="block text-xs font-semibold text-slate-900 dark:text-white mb-2">
                    Categoria *
                  </label>
                  <select
                    value={categoria}
                    onChange={(e) => setCategoria(e.target.value)}
                    className="w-full px-4 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-white/10 text-xs text-slate-900 dark:text-white outline-none"
                  >
                    <option value="DESENVOLVIMENTO">DESENVOLVIMENTO</option>
                    <option value="MOBILE_ENTERPRISE">MOBILE_ENTERPRISE</option>
                    <option value="MARKETING_PERFORMANCE">MARKETING_PERFORMANCE</option>
                    <option value="IA_AUTOMACAO">IA_AUTOMACAO</option>
                    <option value="DATA_ML">DATA_ML</option>
                    <option value="ENGENHARIA_SOB_DEMANDA">ENGENHARIA_SOB_DEMANDA</option>
                    <option value="DEVOPS_CLOUD">DEVOPS_CLOUD</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-900 dark:text-white mb-2">
                    Ícone do Badge *
                  </label>
                  <select
                    value={iconeBadge}
                    onChange={(e) => setIconeBadge(e.target.value)}
                    className="w-full px-4 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-white/10 text-xs text-slate-900 dark:text-white outline-none"
                  >
                    <option value="Globe">Globo (Web / Global)</option>
                    <option value="Smartphone">Smartphone (Mobile)</option>
                    <option value="TrendingUp">Gráfico (Tráfego / Escala)</option>
                    <option value="Users">Usuários (CRM / Clientes)</option>
                    <option value="Bot">Robô (IA / Agentes)</option>
                    <option value="Database">Banco de Dados (Data / ML)</option>
                    <option value="Code2">Código (Engenharia / Sob Demanda)</option>
                    <option value="Cloud">Nuvem (DevOps / Cloud)</option>
                  </select>
                </div>

                <Campo
                  rotulo="Ordem de Exibição (0, 1, 2...)"
                  nome="ordemExibicao"
                  tipo="input"
                  value={String(ordemExibicao)}
                  onChange={(e) => setOrdemExibicao(Number(e.target.value))}
                />
              </div>

              <Campo
                rotulo="Subtítulo Persuasivo / Headline (AIDA / CRO) *"
                nome="subtitulo"
                tipo="textarea"
                value={subtitulo}
                onChange={(e) => setSubtitulo(e.target.value)}
                placeholder="Headline focada no benefício e impacto financeiro..."
                rows={2}
                required
              />

              <Campo
                rotulo="Resumo Comercial (Card Público)"
                nome="resumoComercial"
                tipo="textarea"
                value={resumoComercial}
                onChange={(e) => setResumoComercial(e.target.value)}
                placeholder="Breve resumo comercial exibido no card da grade..."
                rows={2}
              />

              {/* Gerenciamento de Stack Tags */}
              <div className="p-4 rounded-2xl bg-slate-50 dark:bg-white/[0.02] border border-slate-200 dark:border-white/10 space-y-3">
                <label className="block text-xs font-semibold text-slate-900 dark:text-white">
                  Stack e Tecnologias Empregadas (Badges)
                </label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={novaTag}
                    onChange={(e) => setNovaTag(e.target.value)}
                    onKeyDown={adicionarTag}
                    placeholder="Ex: Next.js 14, Clean Architecture, AWS..."
                    className="flex-1 px-3.5 py-2 rounded-xl bg-white dark:bg-slate-950 border border-slate-200 dark:border-white/10 text-xs text-slate-900 dark:text-white outline-none"
                  />
                  <button
                    type="button"
                    onClick={adicionarTag}
                    className="px-4 py-2 rounded-xl text-xs font-semibold bg-white hover:bg-slate-100 text-slate-700 border border-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 dark:text-white dark:border-transparent transition shadow-sm"
                  >
                    + Adicionar Tag
                  </button>
                </div>

                <div className="flex flex-wrap gap-2 pt-1">
                  {tags.map((tag) => (
                    <span
                      key={tag}
                      className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-mono bg-indigo-50 text-indigo-700 border border-indigo-200 dark:bg-indigo-500/20 dark:text-indigo-300 dark:border-indigo-500/30"
                    >
                      {tag}
                      <button
                        type="button"
                        onClick={() => removerTag(tag)}
                        className="text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 transition ml-1"
                      >
                        ×
                      </button>
                    </span>
                  ))}
                </div>
              </div>

              {/* Editor Visual TinyMCE */}
              <div className="space-y-2">
                <EditorTinyMCE
                  rotulo="Descrição Técnica Rica e Apresentação da Arquitetura (TinyMCE)"
                  valor={descricaoRicaHtml}
                  onChange={(novoHtml) => setDescricaoRicaHtml(novoHtml)}
                  placeholder="Redija a descrição detalhada com Clean Architecture, benefícios, processos e diferenciais..."
                  altura={450}
                  obrigatorio
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 pt-2">
                <Alternar
                  rotulo="Serviço em Destaque (Badge Alta Demanda 2026)"
                  dica="Exibe badge de destaque dourado no topo do card."
                  checked={destaque}
                  onChange={(e) => setDestaque(e.target.checked)}
                />
                <Alternar
                  rotulo="Serviço Ativo no Site"
                  dica="Disponibiliza o serviço publicamente na grade."
                  checked={ativo}
                  onChange={(e) => setAtivo(e.target.checked)}
                />
              </div>

              <div className="pt-4 border-t border-slate-200 dark:border-white/10 flex items-center justify-end gap-3">
                <Link
                  href="/admin/servicos"
                  className="px-5 py-2.5 rounded-xl text-xs font-semibold bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 dark:text-slate-300 dark:border-transparent transition shadow-sm"
                >
                  Cancelar
                </Link>
                <button
                  type="submit"
                  disabled={salvando}
                  className="btn-primario px-6 py-2.5 rounded-xl text-xs font-semibold !text-white bg-gradient-to-r from-primary-600 to-indigo-600 hover:from-primary-500 hover:to-indigo-500 shadow-sm transition disabled:opacity-50 flex items-center gap-2"
                >
                  <IconeSalvar className="w-4 h-4" />
                  {salvando ? "Salvando Alterações..." : "Salvar Serviço"}
                </button>
              </div>
            </div>
          </form>
        )}
      </div>
    </AdminLayout>
  );
}