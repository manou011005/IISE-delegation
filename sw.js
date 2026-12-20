// Service worker : l'application se charge hors ligne. Changer VERSION à chaque mise à jour.
const VERSION = "iise-v2";
const FICHIERS = ["./", "index.html", "install.html", "css/style.css", "js/config.js", "js/schedule.js", "js/store.js", "js/app.js", "manifest.webmanifest", "assets/logo.png", "icons/icon-192.png", "icons/icon-512.png"];
self.addEventListener("install", e => { e.waitUntil(caches.open(VERSION).then(c => c.addAll(FICHIERS)).then(() => self.skipWaiting())); });
self.addEventListener("activate", e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== VERSION).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener("fetch", e => {
  const r = e.request; if (r.method !== "GET" || new URL(r.url).origin !== location.origin) return;
  e.respondWith(caches.match(r).then(hit => {
    const net = fetch(r).then(res => { if (res.ok) { const copie = res.clone(); caches.open(VERSION).then(c => c.put(r, copie)); } return res; }).catch(() => hit);
    return hit || net;
  }));
});
