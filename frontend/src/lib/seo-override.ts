import type { Metadata } from "next";
import { obterUrlBackendSSR } from "@/lib/api";

export interface MetaOverrideRemoto {
  caminho: string;
  metaTitulo: string;
  metaDescricao: string;
  subtituloHero?: string | null;
  atualizadoEm?: string;
}

/**
 * Busca Meta Override publicado pelo Motor Autônomo de SEO (com cache ISR + tag "seo").
 * Falha de forma silenciosa (timeout 2s) preservando sempre o metadata padrão da rota.
 */
export async function aplicarMetaOverrideSSR(
  caminho: string,
  base: Metadata
): Promise<Metadata> {
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 2000);
    const url = obterUrlBackendSSR(`/seo/meta-override?caminho=${encodeURIComponent(caminho)}`);
    const res = await fetch(url, {
      next: { revalidate: 300, tags: ["seo", "home"] },
      signal: controller.signal,
    });
    clearTimeout(timer);

    if (!res.ok) return base;
    const json = await res.json();
    const ov: MetaOverrideRemoto | null = json?.sucesso ? json.dados : null;
    if (!ov || !ov.metaTitulo || !ov.metaDescricao) return base;

    return {
      ...base,
      title: ov.metaTitulo,
      description: ov.metaDescricao,
      openGraph: {
        ...(base.openGraph || {}),
        title: ov.metaTitulo,
        description: ov.metaDescricao,
      },
      twitter: {
        ...(base.twitter || {}),
        title: ov.metaTitulo,
        description: ov.metaDescricao,
      },
    };
  } catch {
    return base;
  }
}
