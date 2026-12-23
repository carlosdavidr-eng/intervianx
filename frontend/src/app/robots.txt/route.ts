import { NextResponse } from "next/server";

export async function GET() {
  const conteudo = [
    "# Intervia Fibra Óptica — robots.txt",
    "User-agent: *",
    "Content-Signal: search=yes, ai-input=yes, ai-train=no",
    "Allow: /",
    "Disallow: /admin",
    "Disallow: /admin/",
    "Disallow: /api/admin",
    "",
    "Sitemap: https://intervia.net.br/sitemap.xml",
    "",
  ].join("\n");

  return new NextResponse(conteudo, {
    status: 200,
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "public, max-age=3600",
    },
  });
}
