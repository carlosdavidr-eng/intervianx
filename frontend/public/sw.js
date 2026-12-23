/**
 * Intervia - Service Worker PWA (Edição Limpa — Novembro 2026)
 * REGRA CRÍTICA NEXT.JS APP ROUTER:
 * - Nunca intercepta ou cacheia /_next/static/chunks, payloads RSC (?_rsc=),
 *   páginas HTML, rotas /api/, rotas /admin/ ou domínios externos.
 * - Evita 100% o erro "Cannot read properties of undefined (reading 'call')"
 *   causado por chunks/HTML obsoletos após novos deploys.
 */

const NOME_CACHE = "intervia-media-v2026-11-23-clean";
const ATIVOS_MIDIA = [
  "/manifest.json",
  "/icons/icon-192x192.png",
  "/icons/icon-512x512.png",
  "/icons/apple-touch-icon.png",
  "/img/logo.webp",
  "/img/logo-light.webp",
];

// Instalação: pré-cache apenas de ícones/logos estáticos (nunca HTML ou JS)
self.addEventListener("install", (evento) => {
  evento.waitUntil(
    caches
      .open(NOME_CACHE)
      .then((cache) => cache.addAll(ATIVOS_MIDIA))
      .then(() => self.skipWaiting())
      .catch(() => self.skipWaiting())
  );
});

// Ativação: remove TODO lixo de versões antigas (incluindo HTML/chunks antigos)
self.addEventListener("activate", (evento) => {
  evento.waitUntil(
    caches
      .keys()
      .then((chaves) =>
        Promise.all(
          chaves.map((chave) => {
            if (chave !== NOME_CACHE) {
              return caches.delete(chave);
            }
            return Promise.resolve(false);
          })
        )
      )
      .then(() => self.clients.claim())
  );
});

// Intercepta SOMENTE ativos de mídia/fonte do mesmo domínio
self.addEventListener("fetch", (evento) => {
  const req = evento.request;
  if (req.method !== "GET" || !req.url.startsWith("http")) {
    return;
  }

  const url = new URL(req.url);

  // Nunca intercepta terceiros, navegação HTML, RSC, Next chunks, API ou Admin
  if (
    url.origin !== self.location.origin ||
    req.mode === "navigate" ||
    req.headers.get("RSC") === "1" ||
    url.searchParams.has("_rsc") ||
    url.pathname.startsWith("/_next/") ||
    url.pathname.startsWith("/api/") ||
    url.pathname.startsWith("/admin")
  ) {
    return;
  }

  // Stale-While-Revalidate apenas para ícones, imagens e fontes estáticas
  const ehMidiaEstatica =
    url.pathname.startsWith("/icons/") ||
    url.pathname.startsWith("/img/") ||
    url.pathname === "/manifest.json" ||
    url.pathname.endsWith(".woff") ||
    url.pathname.endsWith(".woff2");

  if (!ehMidiaEstatica) {
    return;
  }

  evento.respondWith(
    caches.match(req).then((respostaCache) => {
      const fetchPromessa = fetch(req)
        .then((respostaRede) => {
          if (respostaRede && respostaRede.status === 200) {
            const respostaClonada = respostaRede.clone();
            caches.open(NOME_CACHE).then((cache) => {
              cache.put(req, respostaClonada);
            });
          }
          return respostaRede;
        })
        .catch(() => respostaCache);

      return respostaCache || fetchPromessa;
    })
  );
});
