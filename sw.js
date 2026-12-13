// Guarda a tela para abrir mesmo sem internet; o dados.json vem sempre da rede (com cópia de reserva).
const CACHE = 'profitway-v2';
const BASE = ['./', 'index.html', 'painel.css', 'painel.js', 'manifest.webmanifest', 'logo.png', 'icones/apple-touch-icon.png', 'icones/icon-192.png'];
self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(BASE))); self.skipWaiting(); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k))))); self.clients.claim(); });
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (u.origin !== location.origin) return;
  if (u.pathname.endsWith('dados.json')) {
    e.respondWith(fetch(e.request).then(r => { const c = r.clone(); caches.open(CACHE).then(k => k.put('dados.json', c)); return r; }).catch(() => caches.match('dados.json')));
    return;
  }
  e.respondWith(fetch(e.request).then(r => { const c = r.clone(); caches.open(CACHE).then(k => k.put(e.request, c)); return r; }).catch(() => caches.match(e.request)));
});
