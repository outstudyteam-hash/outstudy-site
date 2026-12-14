// Outstudy Web: works offline once opened. Pages are fetched fresh when online (network first),
// fonts and icons come from the cache. Only this site's own files are cached; analytics and forms are never cached.
const CACHE = "outstudy-web-v4";
const CORE = ["app.html", "manifest.webmanifest", "favicon.svg", "icon-192.png", "icon-512.png", "icon-maskable-512.png", "fonts/Inter-latin-var.woff2", "fonts/InterTight-latin-var.woff2"];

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
    // Pages are cached by path only, so challenge and tracking links (?c=, ?utm_source=) don't each add an entry.
    // Offline, a page that was never cached gets a short notice, not the app.
    const isApp = url.pathname.endsWith("/app.html");
    const key = isApp ? "app.html" : url.pathname;
    e.respondWith(fetch(req).then(res => { if (res.ok) { const copy = res.clone(); caches.open(CACHE).then(c => c.put(key, copy)); } return res; })
      .catch(() => caches.match(key).then(r => r || offline())));
    return;
  }
  e.respondWith(caches.match(req).then(r => r || fetch(req)));
});

const offline = () => new Response('<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Offline · Outstudy</title>'
  + '<body style="margin:0;min-height:100vh;display:grid;place-items:center;background:#0A0A0D;color:#F4F4F6;font:17px/1.6 system-ui,sans-serif;text-align:center;padding:24px">'
  + '<main><h1 style="font-size:24px;margin:0 0 8px">You\'re offline</h1><p style="color:#9A9AA6;margin:0 0 20px">This page needs a connection. Outstudy Web works offline.</p>'
  + '<a href="app.html" style="color:#fff;background:#E0281E;padding:12px 20px;border-radius:12px;text-decoration:none;font-weight:700">Open Outstudy Web</a></main></body></html>',
  { status: 503, headers: { "content-type": "text/html; charset=utf-8" } });
