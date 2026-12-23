import crypto from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { revalidatePath, revalidateTag } from "next/cache";

function segredoValido(recebido: string, esperado: string): boolean {
  if (!recebido || !esperado) return false;
  const a = Buffer.from(recebido, "utf8");
  const b = Buffer.from(esperado, "utf8");
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

export async function POST(req: NextRequest) {
  const segredoEsperado = process.env.CACHE_SECRET?.trim() || "";
  const segredoRecebido = (req.headers.get("x-cache-secret") || "").trim();

  if (!segredoValido(segredoRecebido, segredoEsperado)) {
    return NextResponse.json(
      { sucesso: false, erro: { codigo: "NAO_AUTORIZADO", mensagem: "Segredo de cache inválido." } },
      { status: 401 }
    );
  }

  let body: { tags?: string[]; paths?: string[] } = {};
  try {
    body = await req.json();
  } catch {
    // Corpo vazio revalida tags padrão
  }

  const tags =
    Array.isArray(body.tags) && body.tags.length > 0
      ? body.tags
      : ["home", "servicos", "faqs", "projetos", "artigos", "depoimentos"];

  for (const tag of tags) {
    if (typeof tag === "string" && tag.trim().length > 0) {
      revalidateTag(tag.trim(), "max");
    }
  }

  const paths = Array.isArray(body.paths) ? body.paths : ["/", "/servicos", "/servicos", "/cobertura"];
  for (const p of paths) {
    if (typeof p === "string" && p.startsWith("/")) {
      revalidatePath(p);
    }
  }

  return NextResponse.json({
    sucesso: true,
    revalidado: { tags, paths },
    timestamp: new Date().toISOString(),
  });
}
