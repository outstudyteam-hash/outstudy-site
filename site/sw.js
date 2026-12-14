// Outstudy Web: works offline once opened. Pages are fetched fresh when online (network first),
// fonts and icons come from the cache. Only this site's own files are cached; analytics and forms are never cached.
const CACHE = "outstudy-web-v2";
const CORE = ["app.html", "manifest.webmanifest", "favicon.svg", "icon-192.png", "icon-512.png", "fonts/Inter-latin-var.woff2", "fonts/InterTight-latin-var.woff2"];

self.addEventListener("install", e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(CORE)).then(() => self.skipWaiting()));
});
self.addEventListener("activate", e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener("fetch", e => {
  const req = e.request, url = new URL(req.url);
  if (req.method !== "GET" || url.origin !== location.origin) return;
  if (req.mode === "navigate") {
    e.respondWith(fetch(req).then(res => { const copy = res.clone(); caches.open(CACHE).then(c => c.put(url.pathname.endsWith("/app.html") ? "app.html" : req, copy)); return res; })
      .catch(() => caches.match(req, { ignoreSearch: true }).then(r => r || caches.match("app.html"))));
    return;
  }
  e.respondWith(caches.match(req).then(r => r || fetch(req)));
});
