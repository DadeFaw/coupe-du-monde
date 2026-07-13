/* Service worker : le jeu fonctionne HORS-LIGNE.
   Une fois ouvert une premiere fois, il marche sans internet. */

const CACHE = 'coupe-du-monde-v2';

const FICHIERS = [
  './',
  './index.html',
  './manifest.json',
  './icone-180.png',
  './icone-192.png',
  './icone-512.png',
];

// Installation : on met tout en cache
self.addEventListener('install', e => {
  e.waitUntil(
    caches.open(CACHE)
      .then(c => c.addAll(FICHIERS))
      .then(() => self.skipWaiting())
      .catch(() => {})
  );
});

// Activation : on supprime les vieux caches
self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys()
      .then(cles => Promise.all(
        cles.filter(c => c !== CACHE).map(c => caches.delete(c))
      ))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;

  const estPage = e.request.mode === 'navigate'
               || e.request.destination === 'document';

  if (estPage) {
    /* LA PAGE DU JEU : on essaie d'abord INTERNET (pour avoir les mises a jour),
       et si ca echoue (avion, pas de reseau) on sert la version en cache. */
    e.respondWith(
      fetch(e.request)
        .then(rep => {
          const copie = rep.clone();
          caches.open(CACHE).then(c => c.put('./index.html', copie));
          return rep;
        })
        .catch(() => caches.match('./index.html')
                       .then(r => r || caches.match('./')))
    );
    return;
  }

  /* LE RESTE (icones, manifest) : le cache d'abord, c'est plus rapide. */
  e.respondWith(
    caches.match(e.request).then(rep => {
      if (rep) return rep;
      return fetch(e.request).then(r => {
        if (r && r.status === 200) {
          const copie = r.clone();
          caches.open(CACHE).then(c => c.put(e.request, copie));
        }
        return r;
      }).catch(() => rep);
    })
  );
});
