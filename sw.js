// Guarda só a página e os ícones. Os dados da empresa nunca passam por aqui.
const CACHE = 'empresa-leo-28';
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(
  caches.keys()
    .then(ks => Promise.all(ks.filter(k => k.startsWith('empresa-leo-') && k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim())
));
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(
    fetch(e.request).then(r => {
      if (r.ok) { const copia = r.clone(); e.waitUntil(caches.open(CACHE).then(c => c.put(e.request, copia))); }
      return r;
    }).catch(async () => (await caches.match(e.request, { ignoreSearch: true })) || Response.error())
  );
});
// Aviso na hora de cada contato. O toque abre o lugar com o que falar.
self.addEventListener('push', e => {
  let d = {};
  try { d = e.data.json(); } catch { /* aviso sem texto */ }
  e.waitUntil(self.registration.showNotification(d.titulo || 'Hora de um contato', {
    body: d.corpo || 'Toque para ver o que falar.',
    icon: 'icones/diretor-192.png', badge: 'icones/claude-mono-512.png', lang: 'pt-BR',
    tag: d.tag || 'contato', renotify: true, requireInteraction: true, vibrate: [200, 100, 200],
    data: { abre: /^#projetos(\/[\w-]+){0,2}$/.test(d.abre) ? d.abre : '#projetos' }
  }));
});
self.addEventListener('notificationclick', e => {
  e.notification.close();
  const abre = e.notification.data.abre;
  e.waitUntil((async () => {
    const [janela] = await clients.matchAll({ type: 'window' });
    if (!janela) return clients.openWindow('./' + abre);
    await janela.focus();
    janela.postMessage({ abre });
  })());
});
