// Outstudy Web: works offline once opened. Pages are fetched fresh when online (network first),
// fonts and icons come from the cache. Only this site's own files are cached; analytics and forms are never cached.
// Pages are cached by path, without the query string, so challenge and tracking links don't pile up copies.
// Offline, a page that was never cached gets a short notice instead of the app.
const CACHE = "outstudy-web-v4";
const CORE = ["app.html", "manifest.webmanifest", "favicon.svg", "icon-192.png", "icon-512.png", "fonts/Inter-latin-var.woff2", "fonts/InterTight-latin-var.woff2"];

const OFFLINE = `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>Offline – Outstudy</title><style>body{margin:0;min-height:100vh;display:flex;align-items:center;justify-content:center;background:#0A0A0D;color:#F4F4F6;font:400 17px/1.6 system-ui,sans-serif;text-align:center;padding:24px}
h1{font-size:26px;margin:0 0 8px}p{color:#D6D6DD;margin:0 0 20px}a{display:inline-flex;align-items:center;min-height:48px;padding:0 22px;border-radius:12px;background:#E0281E;color:#fff;font-weight:700;text-decoration:none}</style></head>
<body><main><h1>You're offline.</h1><p>This page isn't saved on this device yet. Outstudy Web works offline.</p><a href="app.html">Open Outstudy Web</a></main></body></html>`;

self.addEventListener("install", e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(CORE)).then(() => self.skipWaiting()));
});
self.addEventListener("activate", e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
const pageKey = url => { const p = url.pathname.replace(/\/$/, "/index.html"); return p.slice(p.lastIndexOf("/") + 1); };
self.addEventListener("fetch", e => {
  const req = e.request, url = new URL(req.url);
  if (req.method !== "GET" || url.origin !== location.origin) return;
  if (req.mode === "navigate") {
    const key = pageKey(url);
    e.respondWith(fetch(req).then(res => {
      if (res.ok) { const copy = res.clone(); caches.open(CACHE).then(c => c.put(key, copy)); }
      return res;
    }).catch(() => caches.match(key).then(r => r || (key === "app.html" ? caches.match("app.html") : new Response(OFFLINE, { headers: { "content-type": "text/html; charset=utf-8" } })))));
    return;
  }
  e.respondWith(caches.match(req).then(r => r || fetch(req)));
});
