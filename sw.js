// Vauverne sans réseau : la page en ligne passe toujours en premier, la dernière version lue ne sert que si le réseau manque.
// Les cartes et les données de l'IGN ne sont jamais interceptées.
const RESERVE = 'vauverne';
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin || !u.href.startsWith(self.registration.scope)) return;
  const cle = u.origin + u.pathname;
  e.respondWith((async () => {
    const reserve = await caches.open(RESERVE), gardee = () => reserve.match(cle);
    const enLigne = fetch(e.request).then(r => { if (r.ok && r.status === 200) { const copie = r.clone(); e.waitUntil(reserve.put(cle, copie).catch(() => {})); } return r; });
    // un réseau très faible ne doit pas bloquer l'ouverture sur le terrain
    const lent = new Promise(ok => setTimeout(async () => { const r = await gardee(); if (r) ok(r); }, 6000));
    try { return await Promise.race([enLigne, lent]); } catch (x) { const r = await gardee(); if (r) return r; throw x; }
  })());
});
