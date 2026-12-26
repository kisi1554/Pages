/* オフラインでも本棚を開けるようにする。つながるときは必ず新しいファイルを使う（ネット優先） */
const CACHE = "manga-hondana-1";
const FILES = ["./", "style.css", "scan-pdf.js", "app.js", "manifest.webmanifest", "icon.svg", "icon-180.png"];
self.addEventListener("install", e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting())));
self.addEventListener("activate", e => e.waitUntil(
  caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith("manga-hondana-") && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener("fetch", e => {
  const u = new URL(e.request.url);
  if (e.request.method !== "GET" || !u.href.startsWith(self.registration.scope)) return;
  const key = u.origin + u.pathname.replace(/index\.html$/, "");
  e.respondWith(fetch(e.request).then(r => {
    if (r.ok) { const copy = r.clone(); e.waitUntil(caches.open(CACHE).then(c => c.put(key, copy))); }
    return r;
  }).catch(() => caches.open(CACHE).then(c => c.match(key)).then(r => r || Response.error())));
});
