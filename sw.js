/* Service worker: guarda o app e o emulador (js-dos) para jogar offline. */
const VERSION = "carmen-ptbr-v7";
const SHELL = ["./", "./index.html", "./manifest.webmanifest", "./icon-192.png", "./icon-512.png", "./icon-maskable-512.png", "./apple-touch-icon.png", "./emu/js-dos.js", "./emu/wdosbox.js", "./emu/wdosbox.wasm.js"];
const CDN_HOSTS = ["cdn.jsdelivr.net", "unpkg.com", "js-dos.com"];

self.addEventListener("install", e => {
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(SHELL)).then(() => self.skipWaiting()));
});
self.addEventListener("activate", e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== VERSION).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener("fetch", e => {
  const req = e.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  const isCdn = CDN_HOSTS.includes(url.hostname);
  const isOwn = url.origin === location.origin;
  if (!isCdn && !isOwn) return;
  e.respondWith(caches.open(VERSION).then(async cache => {
    const hit = await cache.match(req, { ignoreSearch: isOwn });
    if (hit && isCdn) return hit;
    try {
      const res = await fetch(req);
      if (res && (res.ok || res.type === "opaque")) cache.put(req, res.clone());
      return res;
    } catch (err) {
      if (hit) return hit;
      if (req.mode === "navigate") { const h = await cache.match("./index.html"); if (h) return h; }
      throw err;
    }
  }));
});
