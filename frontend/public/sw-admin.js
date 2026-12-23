/**
 * Intervia — Service Worker Exclusivo da Área Administrativa (/admin)
 * Política Zero Trust:
 * - NUNCA faz cache de APIs (/api/*), páginas autenticadas (/admin/*), tokens ou chunks Next.js.
 * - Armazena apenas ícones estáticos e o manifesto para habilitar instalação nativa PWA no celular.
 */

const CACHE_ADMIN_ICONS = "intervia-admin-pwa-v1";
const ATIVOS_SEGUROS = [
  "/manifest-admin.webmanifest",
  "/icons/icon-192x192.png",
  "/icons/icon-512x512.png",
  "/icons/apple-touch-icon.png",
  "/img/logo.webp",
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(CACHE_ADMIN_ICONS)
      .then((cache) => cache.addAll(ATIVOS_SEGUROS))
      .then(() => self.skipWaiting())
      .catch(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((key) => key.startsWith("intervia-admin-pwa-") && key !== CACHE_ADMIN_ICONS)
            .map((key) => caches.delete(key))
        )
      )
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET" || !req.url.startsWith("http")) return;

  const url = new URL(req.url);

  // Zero Trust: jamais intercepta HTML, navegação, RSC, chunks Next.js, APIs ou rotas /admin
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

  const ehAtivoPublicoSeguro =
    url.pathname.startsWith("/icons/") ||
    url.pathname === "/manifest-admin.webmanifest" ||
    url.pathname === "/img/logo.webp";

  if (!ehAtivoPublicoSeguro) return;

  event.respondWith(
    caches.match(req).then((cached) => {
      const network = fetch(req)
        .then((res) => {
          if (res && res.status === 200) {
            const clone = res.clone();
            caches.open(CACHE_ADMIN_ICONS).then((cache) => cache.put(req, clone));
          }
          return res;
        })
        .catch(() => cached);
      return cached || network;
    })
  );
});
