"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { requisicaoApi } from "@/lib/api";
import Skeleton from "@/componentes/ui/skeleton";

interface ItemConteudoSuite {
  id: string;
  plataforma: "INSTAGRAM" | "FACEBOOK";
  tipo: "REELS" | "VIDEO" | "CAROUSEL" | "IMAGE" | "TEXT";
  legenda: string;
  thumbnailUrl: string | null;
  mediaUrl: string | null;
  permalink: string;
  publicadoEm: string;
  curtidas: number;
  comentarios: number;
  compartilhamentos: number;
}

interface StoryAtivoSuite {
  id: string;
  plataforma: "INSTAGRAM";
  mediaType: string;
  mediaUrl: string | null;
  thumbnailUrl: string | null;
  permalink: string;
  publicadoEm: string;
  horasRestantes: number;
}

interface MencaoSuite {
  id: string;
  username: string;
  mediaType: string;
  legenda: string;
  thumbnailUrl: string | null;
  mediaUrl: string | null;
  permalink: string;
  publicadoEm: string;
  curtidas: number;
  comentarios: number;
}

interface ComentarioSuite {
  id: string;
  autor: string;
  texto: string;
  criadoEm: string;
  curtidas: number;
}

interface RespostaCentralSuite {
  sucessoApi: boolean;
  contaSelecionada?: {
    fbPageId: string;
    fbPageName: string;
    igUsername: string | null;
  } | null;
  postsEReels: ItemConteudoSuite[];
  storiesAtivos: StoryAtivoSuite[];
  mencoes: MencaoSuite[];
}

interface PainelBusinessSuiteConteudoProps {
  fbPageIdAtivo: string;
  contaNome: string;
  igUsername: string;
  onIrParaCriarPost: () => void;
}

type SecaoSuite = "posts-reels" | "stories" | "feed-grade" | "mencoes";

function formatarDataHoraBr(iso: string): string {
  try {
    return new Date(iso).toLocaleString("pt-BR", {
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  } catch {
    return iso;
  }
}

export default function PainelBusinessSuiteConteudo({
  fbPageIdAtivo,
  contaNome,
  igUsername,
  onIrParaCriarPost,
}: PainelBusinessSuiteConteudoProps) {
  const [secao, setSecao] = useState<SecaoSuite>("posts-reels");
  const [dados, setDados] = useState<RespostaCentralSuite | null>(null);
  const [carregando, setCarregando] = useState(true);

  // Filtros de Posts e Reels
  const [busca, setBusca] = useState("");
  const [filtroPlataforma, setFiltroPlataforma] = useState<"TODOS" | "INSTAGRAM" | "FACEBOOK">("TODOS");
  const [filtroTipo, setFiltroTipo] = useState<"TODOS" | "REELS" | "IMAGE" | "CAROUSEL" | "VIDEO">("TODOS");

  // Modo Instagram no Feed e Grade (Grade 3x3 vs Feed)
  const [modoIgGrade, setModoIgGrade] = useState<"GRADE" | "FEED">("GRADE");

  // Modal/Painel de Comentários
  const [postComentarios, setPostComentarios] = useState<ItemConteudoSuite | null>(null);
  const [comentarios, setComentarios] = useState<ComentarioSuite[]>([]);
  const [carregandoComentarios, setCarregandoComentarios] = useState(false);
  const [respostasTexto, setRespostasTexto] = useState<Record<string, string>>({});
  const [enviandoRespostaId, setEnviandoRespostaId] = useState<string | null>(null);
  const [avisoComentario, setAvisoComentario] = useState<string | null>(null);

  const carregarConteudo = useCallback(async () => {
    setCarregando(true);
    try {
      const qs = fbPageIdAtivo ? `?fbPageId=${encodeURIComponent(fbPageIdAtivo)}` : "";
      const res = await requisicaoApi<RespostaCentralSuite>(
        `/admin/meta-social/suite/conteudo${qs}`
      );
      if (res.sucesso && res.dados) {
        setDados(res.dados);
      }
    } finally {
      setCarregando(false);
    }
  }, [fbPageIdAtivo]);

  useEffect(() => {
    carregarConteudo();
  }, [carregarConteudo]);

  const postsFiltrados = useMemo(() => {
    const lista = dados?.postsEReels || [];
    const q = busca.trim().toLowerCase();
    return lista.filter((item) => {
      if (filtroPlataforma !== "TODOS" && item.plataforma !== filtroPlataforma) return false;
      if (filtroTipo !== "TODOS" && item.tipo !== filtroTipo) return false;
      if (q && !item.legenda.toLowerCase().includes(q) && !item.id.toLowerCase().includes(q)) {
        return false;
      }
      return true;
    });
  }, [dados, busca, filtroPlataforma, filtroTipo]);

  const postsFb = useMemo(
    () => (dados?.postsEReels || []).filter((p) => p.plataforma === "FACEBOOK"),
    [dados]
  );

  const postsIg = useMemo(
    () => (dados?.postsEReels || []).filter((p) => p.plataforma === "INSTAGRAM"),
    [dados]
  );

  const abrirComentarios = async (item: ItemConteudoSuite) => {
    setPostComentarios(item);
    setComentarios([]);
    setAvisoComentario(null);
    setCarregandoComentarios(true);
    try {
      const qs = new URLSearchParams({
        mediaId: item.id,
        plataforma: item.plataforma,
        fbPageId: fbPageIdAtivo,
      }).toString();
      const res = await requisicaoApi<{ ok: boolean; comentarios: ComentarioSuite[]; erro?: string }>(
        `/admin/meta-social/suite/comentarios?${qs}`
      );
      if (res.sucesso && res.dados) {
        setComentarios(res.dados.comentarios || []);
      } else {
        setAvisoComentario("Não foi possível carregar os comentários deste post.");
      }
    } finally {
      setCarregandoComentarios(false);
    }
  };

  const enviarResposta = async (commentId: string) => {
    if (!postComentarios) return;
    const texto = (respostasTexto[commentId] || "").trim();
    if (!texto) return;
    setEnviandoRespostaId(commentId);
    setAvisoComentario(null);
    try {
      const res = await requisicaoApi<{ ok: boolean; erro?: string }>(
        "/admin/meta-social/suite/comentarios/responder",
        {
          method: "POST",
          body: JSON.stringify({
            commentId,
            mensagem: texto,
            plataforma: postComentarios.plataforma,
            fbPageId: fbPageIdAtivo,
          }),
        }
      );
      if (res.sucesso) {
        setRespostasTexto((prev) => ({ ...prev, [commentId]: "" }));
        setAvisoComentario("Resposta publicada com sucesso na Meta!");
        await abrirComentarios(postComentarios);
      } else {
        setAvisoComentario("Não foi possível enviar a resposta.");
      }
    } finally {
      setEnviandoRespostaId(null);
    }
  };

  return (
    <div className="space-y-5">
      {/* Cabeçalho estilo Meta Business Suite — Central de Conteúdo */}
      <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-5 shadow-sm flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h3 className="text-base font-bold text-slate-900 dark:text-white">
            Central de Conteúdo (Estilo Meta Business Suite) — {contaNome} ({igUsername})
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Posts e Reels publicados, Stories ativos (24h), Feed & Grade 3×3 (FB × IG), Menções e
            Moderação de Comentários ao vivo via Graph API v27.0.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={carregarConteudo}
            disabled={carregando}
            className="px-3.5 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 text-xs font-bold transition disabled:opacity-50"
          >
            {carregando ? "Atualizando..." : "Atualizar da Meta"}
          </button>
          <button
            type="button"
            onClick={onIrParaCriarPost}
            className="px-4 py-2 rounded-xl bg-pink-600 hover:bg-pink-500 text-white text-xs font-bold transition shadow-sm"
          >
            + Criar Post / Reel / Story
          </button>
        </div>
      </div>

      {/* Menu lateral/horizontal das seções do Business Suite */}
      <div className="flex flex-wrap gap-2">
        {[
          {
            id: "posts-reels",
            rotulo: `Posts e Reels (${dados?.postsEReels?.length || 0})`,
          },
          {
            id: "stories",
            rotulo: `Stories Ativos 24h (${dados?.storiesAtivos?.length || 0})`,
          },
          {
            id: "feed-grade",
            rotulo: "Feed e Grade (FB × IG)",
          },
          {
            id: "mencoes",
            rotulo: `Menções e Marcações (${dados?.mencoes?.length || 0})`,
          },
        ].map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setSecao(item.id as SecaoSuite)}
            className={`px-3.5 py-2 rounded-xl text-xs font-bold transition ${
              secao === item.id
                ? "bg-indigo-600 text-white shadow-sm"
                : "bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
            }`}
          >
            {item.rotulo}
          </button>
        ))}
      </div>

      {carregando && !dados ? (
        <div className="space-y-3">
          <Skeleton className="h-24 rounded-2xl" />
          <Skeleton className="h-24 rounded-2xl" />
          <Skeleton className="h-24 rounded-2xl" />
        </div>
      ) : (
        <>
          {/* SEÇÃO 1: POSTS E REELS (PUBLICADOS + FILTROS + COMENTÁRIOS) */}
          {secao === "posts-reels" && (
            <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-5 shadow-sm space-y-4">
              <div className="flex flex-wrap items-center gap-2.5">
                <input
                  type="text"
                  value={busca}
                  onChange={(e) => setBusca(e.target.value)}
                  placeholder="Pesquisar por ID ou legenda..."
                  className="flex-1 min-w-[220px] rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-xs text-slate-900 dark:text-white"
                />
                <select
                  aria-label="Filtrar por plataforma"
                  value={filtroPlataforma}
                  onChange={(e) => setFiltroPlataforma(e.target.value as any)}
                  className="rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-xs font-semibold text-slate-800 dark:text-slate-200"
                >
                  <option value="TODOS">Todas as redes</option>
                  <option value="INSTAGRAM">Instagram</option>
                  <option value="FACEBOOK">Facebook</option>
                </select>
                <select
                  aria-label="Filtrar por tipo de post"
                  value={filtroTipo}
                  onChange={(e) => setFiltroTipo(e.target.value as any)}
                  className="rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-xs font-semibold text-slate-800 dark:text-slate-200"
                >
                  <option value="TODOS">Todos os tipos</option>
                  <option value="REELS">Reels</option>
                  <option value="IMAGE">Foto / Imagem</option>
                  <option value="CAROUSEL">Carrossel</option>
                  <option value="VIDEO">Vídeo</option>
                </select>
              </div>

              {postsFiltrados.length === 0 ? (
                <p className="text-xs text-slate-500 dark:text-slate-400 py-6 text-center">
                  Nenhuma publicação encontrada com os filtros atuais.
                </p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs border-collapse">
                    <thead>
                      <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400 uppercase text-[11px]">
                        <th className="py-2.5 pr-3">Publicação</th>
                        <th className="py-2.5 px-2">Rede / Tipo</th>
                        <th className="py-2.5 px-2">Data</th>
                        <th className="py-2.5 px-2 text-right">Curtidas</th>
                        <th className="py-2.5 px-2 text-right">Comentários</th>
                        <th className="py-2.5 px-2 text-right">Shares</th>
                        <th className="py-2.5 pl-2 text-right">Ações</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
                      {postsFiltrados.map((item) => (
                        <tr
                          key={`${item.plataforma}_${item.id}`}
                          className="hover:bg-slate-50 dark:hover:bg-slate-800/40"
                        >
                          <td className="py-3 pr-3 max-w-md">
                            <div className="flex items-center gap-3">
                              {item.thumbnailUrl ? (
                                 
                                <img
                                  src={item.thumbnailUrl}
                                  alt="Miniatura"
                                  className="w-12 h-12 rounded-lg object-cover shrink-0 border border-slate-200 dark:border-slate-700"
                                />
                              ) : (
                                <div className="w-12 h-12 rounded-lg bg-slate-200 dark:bg-slate-800 flex items-center justify-center text-xs font-bold text-slate-500 shrink-0">
                                  {item.tipo.slice(0, 3)}
                                </div>
                              )}
                              <div className="min-w-0">
                                <p className="font-semibold text-slate-900 dark:text-white line-clamp-2">
                                  {item.legenda}
                                </p>
                                <p className="text-[10px] font-mono text-slate-400 mt-0.5">
                                  ID: {item.id}
                                </p>
                              </div>
                            </div>
                          </td>
                          <td className="py-3 px-2 whitespace-nowrap">
                            <span
                              className={`inline-flex px-2 py-0.5 rounded-full text-[10px] font-bold mr-1 ${
                                item.plataforma === "INSTAGRAM"
                                  ? "bg-pink-100 text-pink-800 dark:bg-pink-950/60 dark:text-pink-300"
                                  : "bg-blue-100 text-blue-800 dark:bg-blue-950/60 dark:text-blue-300"
                              }`}
                            >
                              {item.plataforma === "INSTAGRAM" ? "IG" : "FB"}
                            </span>
                            <span className="text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                              {item.tipo}
                            </span>
                          </td>
                          <td className="py-3 px-2 whitespace-nowrap text-slate-600 dark:text-slate-400">
                            {formatarDataHoraBr(item.publicadoEm)}
                          </td>
                          <td className="py-3 px-2 text-right font-bold tabular-nums text-slate-900 dark:text-white">
                            {item.curtidas.toLocaleString("pt-BR")}
                          </td>
                          <td className="py-3 px-2 text-right font-bold tabular-nums text-indigo-600 dark:text-indigo-400">
                            {item.comentarios.toLocaleString("pt-BR")}
                          </td>
                          <td className="py-3 px-2 text-right tabular-nums text-slate-600 dark:text-slate-400">
                            {item.compartilhamentos.toLocaleString("pt-BR")}
                          </td>
                          <td className="py-3 pl-2 text-right whitespace-nowrap space-x-1.5">
                            <button
                              type="button"
                              onClick={() => abrirComentarios(item)}
                              className="px-2.5 py-1 rounded-lg bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 font-bold hover:bg-indigo-100 dark:hover:bg-indigo-900/60 transition"
                            >
                              Comentários
                            </button>
                            <a
                              href={item.permalink}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-block px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 font-bold hover:bg-slate-200 dark:hover:bg-slate-700 transition"
                            >
                              Abrir ↗
                            </a>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}

          {/* SEÇÃO 2: STORIES ATIVOS (24H) */}
          {secao === "stories" && (
            <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-5 shadow-sm">
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h4 className="text-sm font-bold text-slate-900 dark:text-white">
                    Stories Ativos nas últimas 24 horas ({igUsername})
                  </h4>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Stories publicados atualmente no ar no Instagram Business.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={onIrParaCriarPost}
                  className="px-3.5 py-1.5 rounded-xl bg-pink-600 hover:bg-pink-500 text-white text-xs font-bold"
                >
                  + Publicar Novo Story
                </button>
              </div>

              {!dados?.storiesAtivos || dados.storiesAtivos.length === 0 ? (
                <div className="rounded-xl border border-dashed border-slate-300 dark:border-slate-700 p-8 text-center text-xs text-slate-500 dark:text-slate-400">
                  Nenhum Story ativo no momento nas últimas 24 horas para {igUsername}.
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
                  {dados.storiesAtivos.map((st) => (
                    <div
                      key={st.id}
                      className="rounded-2xl border border-slate-200 dark:border-slate-800 overflow-hidden bg-slate-50 dark:bg-slate-950 shadow-sm flex flex-col"
                    >
                      <div className="aspect-[9/14] bg-slate-900 relative overflow-hidden">
                        {st.mediaType === "VIDEO" && st.mediaUrl ? (
                          <video
                            src={st.mediaUrl}
                            controls
                            muted
                            playsInline
                            className="w-full h-full object-cover"
                          />
                        ) : st.thumbnailUrl ? (
                           
                          <img
                            src={st.thumbnailUrl}
                            alt="Story ativo"
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center text-xs text-slate-400">
                            Story ({st.mediaType})
                          </div>
                        )}
                        <span className="absolute top-2.5 left-2.5 px-2.5 py-1 rounded-full bg-pink-600/90 text-white text-[10px] font-bold">
                          {st.horasRestantes}h restantes
                        </span>
                      </div>
                      <div className="p-3 flex items-center justify-between text-[11px]">
                        <span className="text-slate-500">{formatarDataHoraBr(st.publicadoEm)}</span>
                        <a
                          href={st.permalink}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="font-bold text-pink-600 dark:text-pink-400 hover:underline"
                        >
                          Ver Story ↗
                        </a>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* SEÇÃO 3: FEED E GRADE LADO A LADO (FACEBOOK x INSTAGRAM) */}
          {secao === "feed-grade" && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Esquerda: Feed Página do Facebook */}
              <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-5 shadow-sm space-y-4">
                <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-3">
                  <div>
                    <h4 className="text-sm font-bold text-slate-900 dark:text-white">
                      {contaNome} — Feed do Facebook
                    </h4>
                    <p className="text-[11px] text-slate-500">
                      {postsFb.length} publicações recentes da Página
                    </p>
                  </div>
                  <span className="px-2.5 py-1 rounded-full bg-blue-100 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 text-[10px] font-bold">
                    FACEBOOK
                  </span>
                </div>

                <div className="space-y-4 max-h-[680px] overflow-y-auto pr-1">
                  {postsFb.slice(0, 10).map((p) => (
                    <div
                      key={p.id}
                      className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 overflow-hidden"
                    >
                      <div className="p-3.5 space-y-2">
                        <div className="flex items-center justify-between text-[11px] text-slate-500">
                          <strong className="text-slate-900 dark:text-white">{contaNome}</strong>
                          <span>{formatarDataHoraBr(p.publicadoEm)}</span>
                        </div>
                        <p className="text-xs text-slate-700 dark:text-slate-300 whitespace-pre-line line-clamp-4">
                          {p.legenda}
                        </p>
                      </div>
                      {p.thumbnailUrl && (
                         
                        <img
                          src={p.thumbnailUrl}
                          alt="Post Facebook"
                          className="w-full max-h-72 object-cover bg-slate-900"
                        />
                      )}
                      <div className="px-3.5 py-2.5 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between text-[11px] text-slate-600 dark:text-slate-400">
                        <span>
                          👍 {p.curtidas} • 💬 {p.comentarios} • ↗ {p.compartilhamentos}
                        </span>
                        <div className="space-x-2">
                          <button
                            type="button"
                            onClick={() => abrirComentarios(p)}
                            className="font-bold text-indigo-600 dark:text-indigo-400 hover:underline"
                          >
                            Comentários
                          </button>
                          <a
                            href={p.permalink}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="font-bold text-blue-600 dark:text-blue-400 hover:underline"
                          >
                            Abrir ↗
                          </a>
                        </div>
                      </div>
                    </div>
                  ))}
                  {postsFb.length === 0 && (
                    <p className="text-xs text-slate-500 text-center py-6">
                      Nenhuma publicação do Facebook carregada.
                    </p>
                  )}
                </div>
              </div>

              {/* Direita: Perfil do Instagram (Grade 3x3 ou Feed) */}
              <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-5 shadow-sm space-y-4">
                <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-3">
                  <div>
                    <h4 className="text-sm font-bold text-slate-900 dark:text-white">
                      {igUsername} — Perfil do Instagram
                    </h4>
                    <p className="text-[11px] text-slate-500">
                      {postsIg.length} mídias recentes (Grade 3×3 e Feed)
                    </p>
                  </div>
                  <div className="inline-flex rounded-xl bg-slate-100 dark:bg-slate-800 p-1 gap-1">
                    {(["GRADE", "FEED"] as const).map((m) => (
                      <button
                        key={m}
                        type="button"
                        onClick={() => setModoIgGrade(m)}
                        className={`px-2.5 py-1 rounded-lg text-[10px] font-bold transition ${
                          modoIgGrade === m
                            ? "bg-white dark:bg-slate-950 text-slate-900 dark:text-white shadow-sm"
                            : "text-slate-500"
                        }`}
                      >
                        {m === "GRADE" ? "Grade 3×3" : "Feed"}
                      </button>
                    ))}
                  </div>
                </div>

                {modoIgGrade === "GRADE" ? (
                  <div className="grid grid-cols-3 gap-1.5 max-h-[680px] overflow-y-auto">
                    {postsIg.map((p) => (
                      <a
                        key={p.id}
                        href={p.permalink}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="group relative aspect-square bg-slate-900 rounded-lg overflow-hidden block"
                      >
                        {p.thumbnailUrl ? (
                           
                          <img
                            src={p.thumbnailUrl}
                            alt={p.legenda.slice(0, 40)}
                            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                          />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center text-[10px] text-slate-400">
                            {p.tipo}
                          </div>
                        )}
                        <span className="absolute top-1.5 right-1.5 px-1.5 py-0.5 rounded bg-black/70 text-white text-[9px] font-bold">
                          {p.tipo}
                        </span>
                        <div className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 transition flex items-center justify-center gap-3 text-white text-xs font-bold">
                          <span>❤️ {p.curtidas}</span>
                          <span>💬 {p.comentarios}</span>
                        </div>
                      </a>
                    ))}
                  </div>
                ) : (
                  <div className="space-y-4 max-h-[680px] overflow-y-auto pr-1">
                    {postsIg.slice(0, 10).map((p) => (
                      <div
                        key={p.id}
                        className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 overflow-hidden"
                      >
                        {p.thumbnailUrl && (
                           
                          <img
                            src={p.thumbnailUrl}
                            alt="Post Instagram"
                            className="w-full max-h-72 object-cover bg-slate-900"
                          />
                        )}
                        <div className="p-3.5 space-y-2">
                          <div className="flex items-center justify-between text-[11px] text-slate-500">
                            <strong className="text-slate-900 dark:text-white">{igUsername}</strong>
                            <span>{formatarDataHoraBr(p.publicadoEm)}</span>
                          </div>
                          <p className="text-xs text-slate-700 dark:text-slate-300 line-clamp-3">
                            {p.legenda}
                          </p>
                          <div className="flex items-center justify-between text-[11px] pt-1">
                            <span className="text-slate-600 dark:text-slate-400">
                              ❤️ {p.curtidas} • 💬 {p.comentarios}
                            </span>
                            <button
                              type="button"
                              onClick={() => abrirComentarios(p)}
                              className="font-bold text-pink-600 dark:text-pink-400 hover:underline"
                            >
                              Ver / Responder Comentários
                            </button>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* SEÇÃO 4: MENÇÕES E MARCAÇÕES (@TAGS) */}
          {secao === "mencoes" && (
            <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-5 shadow-sm">
              <h4 className="text-sm font-bold text-slate-900 dark:text-white mb-1">
                Menções e Marcações de {igUsername} ({dados?.mencoes?.length || 0})
              </h4>
              <p className="text-xs text-slate-500 dark:text-slate-400 mb-4">
                Posts e Reels de clientes e parceiros que marcaram seu perfil no Instagram.
              </p>

              {!dados?.mencoes || dados.mencoes.length === 0 ? (
                <div className="rounded-xl border border-dashed border-slate-300 dark:border-slate-700 p-8 text-center text-xs text-slate-500">
                  Nenhuma marcação retornada pela API para {igUsername}.
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
                  {dados.mencoes.map((m) => (
                    <a
                      key={m.id}
                      href={m.permalink}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="group rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 overflow-hidden shadow-sm hover:border-pink-400 transition flex flex-col"
                    >
                      <div className="aspect-[4/5] bg-slate-900 relative overflow-hidden">
                        {m.thumbnailUrl ? (
                           
                          <img
                            src={m.thumbnailUrl}
                            alt={m.username}
                            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                          />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center text-xs text-slate-400">
                            {m.mediaType}
                          </div>
                        )}
                        <span className="absolute top-2 right-2 px-2 py-0.5 rounded bg-black/70 text-white text-[10px] font-bold">
                          {m.mediaType}
                        </span>
                      </div>
                      <div className="p-3 space-y-1.5 flex-1 flex flex-col justify-between">
                        <div>
                          <p className="text-xs font-bold text-slate-900 dark:text-white">
                            {m.username}
                          </p>
                          <p className="text-[11px] text-slate-600 dark:text-slate-400 line-clamp-2 mt-0.5">
                            {m.legenda || "Publicação marcada"}
                          </p>
                        </div>
                        <div className="flex items-center justify-between text-[11px] text-slate-500 pt-1">
                          <span>
                            ❤️ {m.curtidas} • 💬 {m.comentarios}
                          </span>
                          <span>{new Date(m.publicadoEm).toLocaleDateString("pt-BR")}</span>
                        </div>
                      </div>
                    </a>
                  ))}
                </div>
              )}
            </div>
          )}
        </>
      )}

      {/* MODAL DE MODERAÇÃO DE COMENTÁRIOS (RESPONDER DIRETO NA META API V27.0) */}
      {postComentarios && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-2xl rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 shadow-2xl overflow-hidden max-h-[85vh] flex flex-col">
            <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
              <div>
                <h4 className="text-sm font-bold text-slate-900 dark:text-white">
                  Comentários ({postComentarios.plataforma}) — Moderação ao Vivo
                </h4>
                <p className="text-[11px] text-slate-500 line-clamp-1">
                  {postComentarios.legenda}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setPostComentarios(null)}
                className="px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 text-xs font-bold text-slate-700 dark:text-slate-300"
              >
                Fechar ✕
              </button>
            </div>

            <div className="p-5 overflow-y-auto space-y-3 flex-1">
              {avisoComentario && (
                <div className="rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-300 dark:border-emerald-800 px-3 py-2 text-xs font-semibold text-emerald-800 dark:text-emerald-200">
                  {avisoComentario}
                </div>
              )}

              {carregandoComentarios ? (
                <Skeleton className="h-24 rounded-xl" />
              ) : comentarios.length === 0 ? (
                <p className="text-xs text-slate-500 text-center py-6">
                  Nenhum comentário encontrado nesta publicação.
                </p>
              ) : (
                comentarios.map((c) => (
                  <div
                    key={c.id}
                    className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 p-3.5 space-y-2"
                  >
                    <div className="flex items-center justify-between text-[11px]">
                      <strong className="text-slate-900 dark:text-white">{c.autor}</strong>
                      <span className="text-slate-500">{formatarDataHoraBr(c.criadoEm)}</span>
                    </div>
                    <p className="text-xs text-slate-800 dark:text-slate-200">{c.texto}</p>
                    <div className="flex gap-2 pt-1">
                      <input
                        type="text"
                        value={respostasTexto[c.id] || ""}
                        onChange={(e) =>
                          setRespostasTexto((prev) => ({ ...prev, [c.id]: e.target.value }))
                        }
                        placeholder="Escreva uma resposta para publicar direto no Instagram/Facebook..."
                        className="flex-1 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-1.5 text-xs text-slate-900 dark:text-white"
                      />
                      <button
                        type="button"
                        disabled={enviandoRespostaId === c.id}
                        onClick={() => enviarResposta(c.id)}
                        className="px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold disabled:opacity-50"
                      >
                        {enviandoRespostaId === c.id ? "Enviando..." : "Responder"}
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
