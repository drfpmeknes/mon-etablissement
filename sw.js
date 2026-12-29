// EduManager Pro — Service Worker (v3)
// Garde sur l'appareil la dernière page qui marche, pour qu'EduManager s'ouvre même sans internet.
//  · base de données et fichiers : jamais touchés, jamais gardés ;
//  · page de l'application       : toujours la plus récente du site ; à défaut (pas d'internet, page absente
//                                  pendant un dépôt sur GitHub, erreur du site), la dernière gardée ;
//  · bibliothèques et polices    : prises sur l'appareil, rafraîchies en arrière-plan.
const CACHE = 'edumgr-v3';
const PAGE = new URL('./index.html', self.location).href;
const BIBLIOTHEQUES = [
  'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/dist/umd/supabase.min.js',
  'https://cdn.jsdelivr.net/npm/@emailjs/browser@4/dist/email.min.js',
  'https://cdnjs.cloudflare.com/ajax/libs/xlsx/0.18.5/xlsx.full.min.js',
  'https://cdnjs.cloudflare.com/ajax/libs/jszip/3.10.1/jszip.min.js'
];

self.addEventListener('install', function (event) {
  event.waitUntil(caches.open(CACHE).then(function (c) {
    const garder = function (u, mode) { return fetch(u, { mode: mode, cache: 'no-cache' }).then(function (r) { if (r.ok) return c.put(u, r); }).catch(function () {}); };
    return Promise.all([garder(PAGE, 'same-origin'), garder(new URL('./manifest.json', self.location).href, 'same-origin')].concat(BIBLIOTHEQUES.map(function (u) { return garder(u, 'cors'); })));
  }).then(function () { return self.skipWaiting(); }));
});

self.addEventListener('activate', function (event) {
  event.waitUntil(caches.keys().then(function (l) {
    return Promise.all(l.filter(function (k) { return k.indexOf('edumgr-') === 0 && k !== CACHE; }).map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});

// Les chemins /rest/v1/, /auth/v1/… couvrent n'importe quel serveur : la règle ne dépend pas de son adresse.
function estAppelServeur(url) { return /\/(rest|auth|storage|realtime|functions)\/v1\//.test(url) || /supabase\.co|duckdns\.org|api\.(github|emailjs|brevo)\.com/.test(url); }

const RACINE = new URL('./', self.location).pathname;
const HOTES = /^https:\/\/(cdn\.jsdelivr\.net|cdnjs\.cloudflare\.com|fonts\.googleapis\.com|fonts\.gstatic\.com)\//; // rien d'autre n'est gardé

self.addEventListener('fetch', function (event) {
  const rq = event.request, url = rq.url;
  if (rq.method !== 'GET' || !/^https?:/.test(url) || estAppelServeur(url)) return;
  const u = new URL(url), local = u.origin === self.location.origin;

  if (local && (u.pathname === RACINE || u.pathname === RACINE + 'index.html')) {
    event.respondWith(caches.open(CACHE).then(function (c) {
      const gardee = function () { return c.match(PAGE); };
      const site = fetch(rq).then(function (r) { if (r.ok) c.put(PAGE, r.clone()); return r; });
      event.waitUntil(site.catch(function () {}));
      const attente = new Promise(function (ok) { setTimeout(ok, 8000); }); // au bout de 8 s sans réponse, on ouvre la page gardée
      return Promise.race([site, attente]).then(function (r) { return r && r.ok ? r : gardee().then(function (g) { return g || r || site; }); })
        .catch(function () { return gardee().then(function (g) { return g || Response.error(); }); });
    }));
    return;
  }
  if (rq.mode === 'navigate' || !(local || HOTES.test(url))) return;

  event.respondWith(caches.open(CACHE).then(function (c) {
    return c.match(url).then(function (g) {
      // « cors » : sinon la réponse est opaque et l'on ne saurait pas distinguer une bibliothèque d'une page d'erreur
      const frais = (local ? fetch(rq) : fetch(url, { mode: 'cors', credentials: 'omit' })).then(function (r) { if (r.ok) c.put(url, r.clone()); return r; });
      if (g) { event.waitUntil(frais.catch(function () {})); return g; }
      return frais;
    });
  }));
});
