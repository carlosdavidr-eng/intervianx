"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { obterUrlApi, requisicaoApi } from "@/lib/api";
import Botao from "@/componentes/ui/botao";
import Skeleton from "@/componentes/ui/skeleton";

export interface ContaStudioResumo {
  fbPageId: string;
  fbPageName: string;
  igBusinessAccountId: string | null;
  igUsername: string | null;
  fbSeguidores: number;
  igSeguidores: number;
}

interface MidiaStudioItem {
  url: string;
  tipo: "IMAGE" | "VIDEO";
}

interface AgendamentoStudio {
  id: number;
  fbPageId: string;
  igBusinessAccountId: string | null;
  tituloInterno: string;
  canais: string[];
  formato: string;
  legenda: string;
  hashtags: string | null;
  primeiroComentario: string | null;
  linkDestino: string | null;
  linkComUtm: string | null;
  midias: MidiaStudioItem[];
  crossPostGbp: boolean;
  status: string;
  agendadoPara: string | null;
  publicadoEm: string | null;
  igMediaIdPublicado: string | null;
  fbPostIdPublicado: string | null;
  gbpPostIdPublicado: string | null;
  ultimoErro: string | null;
  criadoEm: string;
}

interface PainelSocialStudioProps {
  contaSelecionada: ContaStudioResumo | null;
  fbPageIdAtivo: string;
}

const COR_STATUS: Record<string, string> = {
  PUBLICADO:
    "bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300 border-emerald-300 dark:border-emerald-800",
  AGENDADO:
    "bg-indigo-100 text-indigo-800 dark:bg-indigo-950/60 dark:text-indigo-300 border-indigo-300 dark:border-indigo-800",
  RASCUNHO:
    "bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300 border-slate-300 dark:border-slate-700",
  EM_APROVACAO:
    "bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300 border-amber-300 dark:border-amber-800",
  PUBLICANDO:
    "bg-sky-100 text-sky-800 dark:bg-sky-950/60 dark:text-sky-300 border-sky-300 dark:border-sky-800",
  ERRO: "bg-rose-100 text-rose-800 dark:bg-rose-950/60 dark:text-rose-300 border-rose-300 dark:border-rose-800",
};

function formatarDataBr(iso: string | null | undefined): string {
  if (!iso) return "Sem data";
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

export default function PainelSocialStudio({
  contaSelecionada,
  fbPageIdAtivo,
}: PainelSocialStudioProps) {
  const [agendamentos, setAgendamentos] = useState<AgendamentoStudio[]>([]);
  const [carregando, setCarregando] = useState(true);
  const [modoVisao, setModoVisao] = useState<"compositor" | "calendario" | "fila">("compositor");
  const [previewRede, setPreviewRede] = useState<"INSTAGRAM" | "REELS" | "FACEBOOK">("INSTAGRAM");
  const [executando, setExecutando] = useState<string | null>(null);
  const [enviandoMidia, setEnviandoMidia] = useState(false);
  const [previewLocal, setPreviewLocal] = useState<MidiaStudioItem | null>(null);
  const [mapaPreviewLocal, setMapaPreviewLocal] = useState<Record<string, string>>({});
  const [indicePreview, setIndicePreview] = useState(0);
  const [mensagem, setMensagem] = useState<{ tipo: "sucesso" | "erro"; texto: string } | null>(
    null
  );

  // Estados do Compositor (Estilo mLabs)
  const [tituloInterno, setTituloInterno] = useState("");
  const [temaIa, setTemaIa] = useState("");
  const [canais, setCanais] = useState<string[]>(["INSTAGRAM", "FACEBOOK"]);
  const [formato, setFormato] = useState<
    "FEED_IMAGEM" | "CAROUSEL" | "REELS" | "STORIES" | "TEXTO_LINK"
  >("FEED_IMAGEM");
  const [legenda, setLegenda] = useState("");
  const [hashtags, setHashtags] = useState(
    "#intervia #BarraDoGarcas #PontalDoAraguaia #Aragarcas #ValeDoAraguaia"
  );
  const [primeiroComentario, setPrimeiroComentario] = useState("");
  const [linkDestino, setLinkDestino] = useState("/contato");
  const [crossPostGbp, setCrossPostGbp] = useState(true);
  const [agendadoPara, setAgendadoPara] = useState("");
  const [novaMidiaUrl, setNovaMidiaUrl] = useState("");
  const [novaMidiaTipo, setNovaMidiaTipo] = useState<"IMAGE" | "VIDEO">("IMAGE");
  const [midias, setMidias] = useState<MidiaStudioItem[]>([]);
  const [melhoresHorarios, setMelhoresHorarios] = useState<
    Array<{ dia: string; horario: string; motivo: string }>
  >([]);

  const carregarAgendamentos = useCallback(async () => {
    setCarregando(true);
    try {
      const res = await requisicaoApi<AgendamentoStudio[]>(
        `/admin/meta-social/studio/agendamentos?fbPageId=${encodeURIComponent(fbPageIdAtivo)}`
      );
      if (res.sucesso && Array.isArray(res.dados)) {
        setAgendamentos(res.dados);
      }
    } finally {
      setCarregando(false);
    }
  }, [fbPageIdAtivo]);

  useEffect(() => {
    carregarAgendamentos();
  }, [carregarAgendamentos]);

  const alternarCanal = (canal: string) => {
    setCanais((prev) =>
      prev.includes(canal) ? prev.filter((c) => c !== canal) : [...prev, canal]
    );
  };

  const adicionarMidiaPorUrl = () => {
    const limpa = novaMidiaUrl.trim();
    if (!limpa) return;
    setMidias((prev) => [...prev, { url: limpa, tipo: novaMidiaTipo }]);
    setNovaMidiaUrl("");
  };

  const removerMidia = (idx: number) => {
    setMidias((prev) => prev.filter((_, i) => i !== idx));
  };

  const handleUploadArquivo = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const tipoDetectado: "IMAGE" | "VIDEO" =
      file.type.startsWith("video/") || /\.(mp4|mov|webm|m4v)$/i.test(file.name)
        ? "VIDEO"
        : "IMAGE";

    const blobUrl = URL.createObjectURL(file);
    setPreviewLocal({ url: blobUrl, tipo: tipoDetectado });
    if (tipoDetectado === "VIDEO") {
      setPreviewRede("REELS");
    }

    setEnviandoMidia(true);
    setMensagem(null);
    try {
      const token =
        typeof window !== "undefined" ? localStorage.getItem("token") || "" : "";
      const formData = new FormData();
      formData.append("arquivo", file);
      const res = await fetch(`${obterUrlApi()}/admin/arquivos/upload`, {
        method: "POST",
        headers: token ? { Authorization: `Bearer ${token}` } : undefined,
        body: formData,
      });
      const json = await res.json();
      const urlRetornada = json?.dados?.url || json?.url || "";
      if (res.ok && urlRetornada) {
        const urlCompleta = urlRetornada.startsWith("http")
          ? urlRetornada
          : `https://api.intervia.net.br${urlRetornada.startsWith("/") ? "" : "/"}${urlRetornada}`;
        setMapaPreviewLocal((prev) => ({ ...prev, [urlCompleta]: blobUrl }));
        setMidias((prev) => {
          const proximas = [...prev, { url: urlCompleta, tipo: tipoDetectado }];
          setIndicePreview(proximas.length - 1);
          return proximas;
        });
        setPreviewLocal(null);
        setMensagem({ tipo: "sucesso", texto: "Mídia enviada com sucesso para o servidor HTTPS!" });
      } else {
        URL.revokeObjectURL(blobUrl);
        setPreviewLocal(null);
        setMensagem({
          tipo: "erro",
          texto: json?.erro?.mensagem || "Falha no upload. Você também pode colar uma URL HTTPS.",
        });
      }
    } catch {
      URL.revokeObjectURL(blobUrl);
      setPreviewLocal(null);
      setMensagem({ tipo: "erro", texto: "Erro ao enviar mídia para o servidor." });
    } finally {
      setEnviandoMidia(false);
      e.target.value = "";
    }
  };

  const gerarCopyComIa = async () => {
    setExecutando("gerar_ia");
    setMensagem(null);
    try {
      const res = await requisicaoApi<any>("/admin/meta-social/studio/ia/gerar-copy", {
        method: "POST",
        body: JSON.stringify({
          tema: temaIa || tituloInterno || "CRM WhatsApp com IA e Sites Sob Medida",
          formato,
          cidadeFoco: "Barra do Garças - MT",
          contaNome: contaSelecionada?.fbPageName || "Intervia",
        }),
      });
      if (res.sucesso && res.dados) {
        if (!tituloInterno) setTituloInterno(res.dados.tituloInterno || "");
        setLegenda(res.dados.legenda || "");
        setHashtags(res.dados.hashtags || "");
        setPrimeiroComentario(res.dados.primeiroComentario || "");
        if (Array.isArray(res.dados.melhoresHorarios)) {
          setMelhoresHorarios(res.dados.melhoresHorarios);
        }
        setMensagem({
          tipo: "sucesso",
          texto: "Legenda, hashtags locais e melhores horários gerados com sucesso!",
        });
      }
    } finally {
      setExecutando(null);
    }
  };

  const submeterPost = async (acao: "RASCUNHO" | "AGENDADO" | "PUBLICAR_AGORA") => {
    if (!tituloInterno.trim() || !legenda.trim()) {
      setMensagem({ tipo: "erro", texto: "Preencha o título interno e a legenda da publicação." });
      return;
    }
    if (acao === "AGENDADO" && !agendadoPara) {
      setMensagem({
        tipo: "erro",
        texto: "Selecione a data e o horário para agendar a publicação.",
      });
      return;
    }

    setExecutando(acao);
    setMensagem(null);
    try {
      const res = await requisicaoApi<any>("/admin/meta-social/studio/agendamentos", {
        method: "POST",
        body: JSON.stringify({
          fbPageId: fbPageIdAtivo,
          igBusinessAccountId: contaSelecionada?.igBusinessAccountId || null,
          tituloInterno,
          canais,
          formato,
          legenda,
          hashtags,
          primeiroComentario,
          linkDestino,
          midias,
          crossPostGbp,
          acao,
          agendadoPara: agendadoPara ? new Date(agendadoPara).toISOString() : null,
        }),
      });
      if (res.sucesso && res.dados) {
        setMensagem({
          tipo: res.dados.erros?.length && !res.dados.publicadoImediatamente ? "erro" : "sucesso",
          texto: res.dados.mensagem || "Publicação salva com sucesso!",
        });
        setTituloInterno("");
        setLegenda("");
        setMidias([]);
        await carregarAgendamentos();
        setModoVisao("fila");
      } else {
        setMensagem({
          tipo: "erro",
          texto: res.erro?.mensagem || "Falha ao processar publicação.",
        });
      }
    } finally {
      setExecutando(null);
    }
  };

  const publicarItemDaFila = async (id: number) => {
    setExecutando(`pub_${id}`);
    setMensagem(null);
    try {
      const res = await requisicaoApi<any>(
        `/admin/meta-social/studio/agendamentos/${id}/publicar`,
        { method: "POST" }
      );
      if (res.sucesso && res.dados) {
        setMensagem({
          tipo: res.dados.publicadoImediatamente ? "sucesso" : "erro",
          texto: res.dados.mensagem || "Ação concluída.",
        });
        await carregarAgendamentos();
      } else {
        setMensagem({
          tipo: "erro",
          texto: res.erro?.mensagem || "Erro ao publicar item da fila.",
        });
      }
    } finally {
      setExecutando(null);
    }
  };

  const duplicarItem = async (id: number) => {
    setExecutando(`dup_${id}`);
    try {
      await requisicaoApi<any>(`/admin/meta-social/studio/agendamentos/${id}/duplicar`, {
        method: "POST",
      });
      setMensagem({ tipo: "sucesso", texto: "Publicação duplicada como rascunho!" });
      await carregarAgendamentos();
    } finally {
      setExecutando(null);
    }
  };

  const excluirItem = async (id: number) => {
    setExecutando(`del_${id}`);
    try {
      await requisicaoApi<any>(`/admin/meta-social/studio/agendamentos/${id}`, {
        method: "DELETE",
      });
      await carregarAgendamentos();
    } finally {
      setExecutando(null);
    }
  };

  // Agrupamento simples por data para o Calendário Editorial
  const diasCalendario = useMemo(() => {
    const mapa = new Map<string, AgendamentoStudio[]>();
    for (const item of agendamentos) {
      const ref = item.agendadoPara || item.publicadoEm || item.criadoEm;
      const diaChave = ref ? new Date(ref).toLocaleDateString("pt-BR") : "Sem data";
      const arr = mapa.get(diaChave) || [];
      arr.push(item);
      mapa.set(diaChave, arr);
    }
    return Array.from(mapa.entries());
  }, [agendamentos]);

  return (
    <div className="space-y-6">
      {/* Barra de Modo do Social Studio (Estilo mLabs) */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-4 shadow-sm">
        <div>
          <h3 className="text-base font-bold text-slate-900 dark:text-white">
            Intervia Social Studio — Publicador & Calendário Editorial (mLabs Style)
          </h3>
          <p className="text-xs text-slate-600 dark:text-slate-400">
            Publicando na conta:{" "}
            <strong className="text-slate-900 dark:text-white">
              {contaSelecionada?.fbPageName || "intervia"}
            </strong>{" "}
            {contaSelecionada?.igUsername ? `(${contaSelecionada.igUsername})` : ""} • Fila
            automática via Cron Job (5 em 5 min).
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          {[
            { id: "compositor", rotulo: "+ Criar / Agendar Post" },
            { id: "fila", rotulo: `Fila & Publicados (${agendamentos.length})` },
            { id: "calendario", rotulo: "Calendário Editorial" },
          ].map((m) => (
            <button
              key={m.id}
              type="button"
              onClick={() => setModoVisao(m.id as any)}
              className={`px-3.5 py-2 rounded-xl text-xs font-bold transition ${
                modoVisao === m.id
                  ? "bg-indigo-600 text-white shadow-sm"
                  : "bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700"
              }`}
            >
              {m.rotulo}
            </button>
          ))}
        </div>
      </div>

      {mensagem && (
        <div
          className={`rounded-xl border px-4 py-3 text-sm font-medium ${
            mensagem.tipo === "sucesso"
              ? "bg-emerald-50 border-emerald-300 text-emerald-900 dark:bg-emerald-950/40 dark:border-emerald-800 dark:text-emerald-200"
              : "bg-rose-50 border-rose-300 text-rose-900 dark:bg-rose-950/40 dark:border-rose-800 dark:text-rose-200"
          }`}
        >
          {mensagem.texto}
        </div>
      )}

      {/* MODO 1: COMPOSITOR MULTI-REDE + LIVE PREVIEW */}
      {modoVisao === "compositor" && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Coluna Esquerda: Editor Completo */}
          <div className="lg:col-span-7 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-6 shadow-sm space-y-5">
            {/* Assistente IA */}
            <div className="rounded-xl bg-indigo-50/70 dark:bg-indigo-950/30 border border-indigo-200 dark:border-indigo-800/60 p-4 space-y-2.5">
              <p className="text-xs font-bold text-indigo-900 dark:text-indigo-200">
                ✨ Assistente de Copy, Hashtags Locais & Melhores Horários (IA)
              </p>
              <div className="flex flex-col sm:flex-row gap-2">
                <input
                  type="text"
                  value={temaIa}
                  onChange={(e) => setTemaIa(e.target.value)}
                  placeholder="Sobre o que será o post? Ex: CRM WhatsApp com IA em Barra do Garças"
                  className="w-full rounded-xl border border-indigo-200 dark:border-indigo-700 bg-white dark:bg-slate-950 px-3 py-2 text-xs text-slate-900 dark:text-white"
                />
                <Botao
                  type="button"
                  variante="primario"
                  tamanho="sm"
                  carregando={executando === "gerar_ia"}
                  onClick={gerarCopyComIa}
                  className="!rounded-xl shrink-0"
                >
                  Gerar com IA
                </Botao>
              </div>
              {melhoresHorarios.length > 0 && (
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 pt-1">
                  {melhoresHorarios.map((h, i) => (
                    <div
                      key={i}
                      className="rounded-lg bg-white dark:bg-slate-900 border border-indigo-200/70 dark:border-indigo-800/50 p-2 text-[11px]"
                    >
                      <p className="font-bold text-indigo-700 dark:text-indigo-300">
                        {h.dia} • {h.horario}
                      </p>
                      <p className="text-slate-600 dark:text-slate-400 mt-0.5">{h.motivo}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Canais & Formato */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-2">
                  Canais de Destino
                </label>
                <div className="flex flex-wrap gap-2">
                  <label className="inline-flex items-center gap-2 px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-xs font-semibold text-slate-800 dark:text-slate-200 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={canais.includes("INSTAGRAM")}
                      onChange={() => alternarCanal("INSTAGRAM")}
                    />
                    <span>Instagram</span>
                  </label>
                  <label className="inline-flex items-center gap-2 px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-xs font-semibold text-slate-800 dark:text-slate-200 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={canais.includes("FACEBOOK")}
                      onChange={() => alternarCanal("FACEBOOK")}
                    />
                    <span>Facebook Page</span>
                  </label>
                  <label className="inline-flex items-center gap-2 px-3 py-2 rounded-xl border border-emerald-200 dark:border-emerald-800 bg-emerald-50/70 dark:bg-emerald-950/40 text-xs font-semibold text-emerald-900 dark:text-emerald-200 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={crossPostGbp}
                      onChange={(e) => setCrossPostGbp(e.target.checked)}
                    />
                    <span>+ Cross-Post Google Business</span>
                  </label>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-2">
                  Formato da Publicação
                </label>
                <select
                  value={formato}
                  onChange={(e) => setFormato(e.target.value as any)}
                  className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-xs font-semibold text-slate-900 dark:text-white"
                >
                  <option value="FEED_IMAGEM">Feed (Imagem Única)</option>
                  <option value="CAROUSEL">Carrossel (2 a 10 Mídias)</option>
                  <option value="REELS">Reels (Vídeo Vertical 9:16)</option>
                  <option value="STORIES">Story (24h)</option>
                  <option value="TEXTO_LINK">Facebook Texto / Link UTM</option>
                </select>
              </div>
            </div>

            {/* Título & Legenda */}
            <div className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Título Interno / Campanha *
                </label>
                <input
                  type="text"
                  value={tituloInterno}
                  onChange={(e) => setTituloInterno(e.target.value)}
                  placeholder="Ex: Campanha CRM WhatsApp IA — Novembro"
                  className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-xs text-slate-900 dark:text-white"
                />
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                    Legenda da Publicação *
                  </label>
                  <span className="text-[11px] font-mono text-slate-500">
                    {legenda.length} / 2200 caracteres
                  </span>
                </div>
                <textarea
                  rows={5}
                  value={legenda}
                  onChange={(e) => setLegenda(e.target.value)}
                  placeholder="Escreva a legenda ou clique em 'Gerar com IA' acima..."
                  className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2.5 text-xs text-slate-900 dark:text-white"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Hashtags
                  </label>
                  <input
                    type="text"
                    value={hashtags}
                    onChange={(e) => setHashtags(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-xs text-slate-900 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Link de Destino (Recebe UTM Automática)
                  </label>
                  <input
                    type="text"
                    value={linkDestino}
                    onChange={(e) => setLinkDestino(e.target.value)}
                    placeholder="/agendamento ou https://intervia.net.br/..."
                    className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-xs text-slate-900 dark:text-white"
                  />
                </div>
              </div>
            </div>

            {/* Mídias (Upload HTTPS ou URL Direta) */}
            <div className="rounded-xl border border-dashed border-slate-300 dark:border-slate-700 p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-bold text-slate-800 dark:text-slate-200">
                  Mídias da Publicação ({midias.length}/10)
                </span>
                <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-900 dark:bg-indigo-600 text-white text-xs font-semibold cursor-pointer hover:opacity-90">
                  <span>{enviandoMidia ? "Enviando..." : "📤 Upload Imagem / Vídeo"}</span>
                  <input
                    type="file"
                    accept="image/*,video/mp4,video/quicktime"
                    onChange={handleUploadArquivo}
                    className="hidden"
                  />
                </label>
              </div>

              <div className="flex flex-col sm:flex-row gap-2">
                <select
                  value={novaMidiaTipo}
                  onChange={(e) => setNovaMidiaTipo(e.target.value as any)}
                  className="rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-2.5 py-2 text-xs text-slate-900 dark:text-white"
                >
                  <option value="IMAGE">Imagem</option>
                  <option value="VIDEO">Vídeo</option>
                </select>
                <input
                  type="url"
                  value={novaMidiaUrl}
                  onChange={(e) => setNovaMidiaUrl(e.target.value)}
                  placeholder="Ou cole a URL pública HTTPS da imagem/vídeo..."
                  className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-xs text-slate-900 dark:text-white"
                />
                <Botao
                  type="button"
                  variante="secundario"
                  tamanho="sm"
                  onClick={adicionarMidiaPorUrl}
                  className="!rounded-xl shrink-0"
                >
                  + Adicionar
                </Botao>
              </div>

              {midias.length > 0 && (
                <div className="flex flex-wrap gap-2 pt-1">
                  {midias.map((m, idx) => (
                    <div
                      key={idx}
                      className="flex items-center gap-2 px-2.5 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs"
                    >
                      <span className="font-mono font-bold text-indigo-600 dark:text-indigo-400">
                        #{idx + 1} {m.tipo}
                      </span>
                      <span className="max-w-[160px] truncate text-slate-700 dark:text-slate-300">
                        {m.url}
                      </span>
                      <button
                        type="button"
                        onClick={() => removerMidia(idx)}
                        className="text-rose-600 dark:text-rose-400 font-bold"
                      >
                        ✕
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Agendamento & Botões de Ação */}
            <div className="pt-2 border-t border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
              <div className="w-full sm:w-64">
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Data e Horário do Agendamento
                </label>
                <input
                  type="datetime-local"
                  value={agendadoPara}
                  onChange={(e) => setAgendadoPara(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-xs text-slate-900 dark:text-white"
                />
              </div>

              <div className="flex flex-wrap gap-2">
                <Botao
                  type="button"
                  variante="secundario"
                  tamanho="sm"
                  carregando={executando === "RASCUNHO"}
                  onClick={() => submeterPost("RASCUNHO")}
                  className="!rounded-xl"
                >
                  Salvar Rascunho
                </Botao>
                <Botao
                  type="button"
                  variante="secundario"
                  tamanho="sm"
                  carregando={executando === "AGENDADO"}
                  onClick={() => submeterPost("AGENDADO")}
                  className="!rounded-xl"
                >
                  Agendar Post
                </Botao>
                <Botao
                  type="button"
                  variante="primario"
                  tamanho="sm"
                  carregando={executando === "PUBLICAR_AGORA"}
                  onClick={() => submeterPost("PUBLICAR_AGORA")}
                  className="!rounded-xl"
                >
                  Publicar Agora
                </Botao>
              </div>
            </div>
          </div>

          {/* Coluna Direita: Live Preview Fiel */}
          <div className="lg:col-span-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-6 shadow-sm space-y-4 h-fit">
            <div className="flex items-center justify-between gap-2">
              <h4 className="text-sm font-bold text-slate-900 dark:text-white">
                Pré-Visualização ao Vivo
              </h4>
              <div className="inline-flex rounded-xl bg-slate-100 dark:bg-slate-800 p-1 gap-1">
                {(["INSTAGRAM", "REELS", "FACEBOOK"] as const).map((r) => (
                  <button
                    key={r}
                    type="button"
                    onClick={() => setPreviewRede(r)}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition ${
                      previewRede === r
                        ? "bg-white dark:bg-slate-950 text-slate-900 dark:text-white shadow-sm"
                        : "text-slate-600 dark:text-slate-400"
                    }`}
                  >
                    {r}
                  </button>
                ))}
              </div>
            </div>

            <div className="mx-auto max-w-sm rounded-2xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 overflow-hidden shadow-md">
              <div className="px-4 py-3 flex items-center gap-2.5 border-b border-slate-200 dark:border-slate-800">
                <div className="w-8 h-8 rounded-full bg-gradient-to-tr from-pink-500 to-indigo-600 text-white text-xs font-bold flex items-center justify-center">
                  AS
                </div>
                <div>
                  <p className="text-xs font-bold text-slate-900 dark:text-white">
                    {previewRede === "FACEBOOK"
                      ? contaSelecionada?.fbPageName || "intervia"
                      : contaSelecionada?.igUsername || "@intervia"}
                  </p>
                  <p className="text-[10px] text-slate-500">Barra do Garças - MT • Agora</p>
                </div>
              </div>

              <div
                className={`relative w-full ${
                  previewRede === "REELS" ? "aspect-[9/14]" : "aspect-square"
                } bg-slate-200 dark:bg-slate-900 flex items-center justify-center overflow-hidden`}
              >
                {(() => {
                  const midiaAtiva =
                    previewLocal || midias[indicePreview] || midias[0] || null;
                  const srcPreview = midiaAtiva?.url
                    ? mapaPreviewLocal[midiaAtiva.url] || midiaAtiva.url
                    : "";
                  if (srcPreview && midiaAtiva?.tipo === "IMAGE") {
                    return (
                       
                      <img
                        src={srcPreview}
                        alt="Prévia da publicação"
                        className="w-full h-full object-cover"
                      />
                    );
                  }
                  if (srcPreview && midiaAtiva?.tipo === "VIDEO") {
                    return (
                      <video
                        key={srcPreview}
                        src={srcPreview}
                        controls
                        autoPlay
                        playsInline
                        muted
                        loop
                        preload="auto"
                        className="w-full h-full object-cover bg-black"
                      />
                    );
                  }
                  return (
                    <div className="text-center p-6 space-y-1.5">
                      <p className="text-xs font-semibold text-slate-600 dark:text-slate-400">
                        Prévia Visual ({formato})
                      </p>
                      <p className="text-[11px] text-slate-500">
                        Faça upload de uma imagem/vídeo ou cole uma URL HTTPS à esquerda.
                      </p>
                    </div>
                  );
                })()}

                {enviandoMidia && (
                  <div className="absolute top-3 left-3 px-2.5 py-1 rounded-full bg-slate-900/80 text-white text-[11px] font-semibold backdrop-blur-sm">
                    Enviando mídia...
                  </div>
                )}

                {!previewLocal && midias.length > 1 && (
                  <div className="absolute bottom-3 inset-x-0 flex items-center justify-center gap-1.5">
                    {midias.map((_, idx) => (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => setIndicePreview(idx)}
                        aria-label={`Ver mídia ${idx + 1}`}
                        className={`h-2 rounded-full transition-all ${
                          (indicePreview < midias.length ? indicePreview : 0) === idx
                            ? "w-5 bg-white shadow"
                            : "w-2 bg-white/60 hover:bg-white/90"
                        }`}
                      />
                    ))}
                  </div>
                )}
              </div>

              <div className="p-4 space-y-2 text-xs">
                <div className="flex items-center gap-3 text-slate-700 dark:text-slate-300 font-semibold">
                  <span>❤️ Curtir</span>
                  <span>💬 Comentar</span>
                  <span>✈️ Compartilhar</span>
                </div>
                <p className="text-slate-800 dark:text-slate-200 whitespace-pre-line line-clamp-6">
                  <strong className="mr-1">
                    {contaSelecionada?.igUsername || "@intervia"}
                  </strong>
                  {legenda || "Sua legenda aparecerá aqui em tempo real..."}
                </p>
                {hashtags && (
                  <p className="text-[11px] text-indigo-600 dark:text-indigo-400 break-words">
                    {hashtags}
                  </p>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* MODO 2: FILA DE AGENDAMENTOS & PUBLICADOS */}
      {modoVisao === "fila" && (
        <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-6 shadow-sm space-y-4">
          {carregando ? (
            <Skeleton className="h-40 w-full rounded-xl" />
          ) : agendamentos.length === 0 ? (
            <div className="rounded-xl border border-dashed border-slate-300 dark:border-slate-700 p-8 text-center space-y-2">
              <p className="text-sm font-bold text-slate-800 dark:text-slate-200">
                Nenhuma publicação agendada ou rascunho ainda para esta conta.
              </p>
              <Botao
                type="button"
                variante="primario"
                tamanho="sm"
                onClick={() => setModoVisao("compositor")}
                className="!rounded-xl"
              >
                + Criar Primeira Publicação
              </Botao>
            </div>
          ) : (
            <div className="space-y-3">
              {agendamentos.map((item) => (
                <div
                  key={item.id}
                  className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/60 p-4 space-y-2.5"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${
                          COR_STATUS[item.status] || COR_STATUS.RASCUNHO
                        }`}
                      >
                        {item.status}
                      </span>
                      <span className="text-xs font-bold text-slate-900 dark:text-white">
                        {item.tituloInterno}
                      </span>
                      <span className="text-[11px] font-mono text-slate-500">
                        {item.formato} • {item.canais.join(" + ")}
                        {item.crossPostGbp ? " + GBP" : ""}
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      {item.status !== "PUBLICADO" && (
                        <Botao
                          type="button"
                          variante="primario"
                          tamanho="sm"
                          carregando={executando === `pub_${item.id}`}
                          onClick={() => publicarItemDaFila(item.id)}
                          className="!rounded-lg !text-xs"
                        >
                          Publicar Agora
                        </Botao>
                      )}
                      <Botao
                        type="button"
                        variante="secundario"
                        tamanho="sm"
                        carregando={executando === `dup_${item.id}`}
                        onClick={() => duplicarItem(item.id)}
                        className="!rounded-lg !text-xs"
                      >
                        Duplicar
                      </Botao>
                      <button
                        type="button"
                        onClick={() => excluirItem(item.id)}
                        className="px-2.5 py-1.5 rounded-lg text-xs font-semibold text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40"
                      >
                        Excluir
                      </button>
                    </div>
                  </div>

                  <p className="text-xs text-slate-700 dark:text-slate-300 line-clamp-2">
                    {item.legenda}
                  </p>

                  <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500">
                    <span>
                      Agendado: <strong>{formatarDataBr(item.agendadoPara)}</strong>
                      {item.publicadoEm ? ` • Publicado: ${formatarDataBr(item.publicadoEm)}` : ""}
                    </span>
                    {item.ultimoErro && (
                      <span className="text-rose-600 dark:text-rose-400 font-medium">
                        ⚠️ {item.ultimoErro}
                      </span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* MODO 3: CALENDÁRIO EDITORIAL AGRUPADO POR DIA */}
      {modoVisao === "calendario" && (
        <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-6 shadow-sm space-y-4">
          {diasCalendario.length === 0 ? (
            <p className="text-xs text-slate-500 text-center py-8">
              Nenhum item no calendário editorial ainda. Crie ou agende seu primeiro post na aba
              "+ Criar / Agendar Post".
            </p>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {diasCalendario.map(([dia, itens]) => (
                <div
                  key={dia}
                  className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-950/60 p-4 space-y-3"
                >
                  <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-2">
                    <span className="text-xs font-extrabold text-slate-900 dark:text-white">
                      📅 {dia}
                    </span>
                    <span className="text-[11px] font-semibold text-indigo-600 dark:text-indigo-400">
                      {itens.length} post(s)
                    </span>
                  </div>
                  <div className="space-y-2">
                    {itens.map((p) => (
                      <div
                        key={p.id}
                        className="rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-2.5 text-xs space-y-1"
                      >
                        <div className="flex items-center justify-between gap-1">
                          <span className="font-bold text-slate-900 dark:text-white truncate">
                            {p.tituloInterno}
                          </span>
                          <span
                            className={`px-1.5 py-0.5 rounded text-[10px] font-bold border ${
                              COR_STATUS[p.status] || COR_STATUS.RASCUNHO
                            }`}
                          >
                            {p.status}
                          </span>
                        </div>
                        <p className="text-[11px] text-slate-500">
                          {p.formato} • {p.canais.join(" + ")}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
