/* Première page de l'application : ouvre la version la plus récente d'EduManager Pro, c'est-à-dire celle livrée avec
   l'application, ou celle téléchargée depuis le site si elle est plus récente (voir maj.js). */
(function () {
  'use strict';
  var ESSAIS = 'edum_maj_essais', P = window.EDUM_PREPARER, livree = window.EDUM_LIVREE || { version: '0', date: 0 };
  function base() {
    return new Promise(function (ok, ko) {
      var r = indexedDB.open('edum_maj', 1);
      r.onupgradeneeded = function () { r.result.createObjectStore('page'); };
      r.onsuccess = function () { ok(r.result); }; r.onerror = function () { ko(r.error); };
    });
  }
  function action(mode, f) { return base().then(function (d) { return new Promise(function (ok, ko) { var t = d.transaction('page', mode), r = f(t.objectStore('page')); t.oncomplete = function () { d.close(); ok(r && r.result); }; t.onerror = t.onabort = function () { d.close(); ko(t.error); }; }); }); }
  function ouvrir(html) { document.open('text/html', 'replace'); document.write(html); document.close(); }
  function pageLivree() { return fetch('page.html').then(function (r) { return r.text(); }); }
  var essais = 0; try { essais = +localStorage.getItem(ESSAIS) || 0; } catch (e) { /* stockage indisponible */ }
  action('readonly', function (s) { return s.get('page'); }).catch(function () { return null; }).then(function (m) {
    var recente = m && m.html && (P.comparer(m.version, livree.version) > 0 || (m.version === livree.version && m.date > livree.date));
    if (recente && essais < 3) { try { localStorage.setItem(ESSAIS, essais + 1); } catch (e) { /* rien */ } return m.html; } // maj.js remet le compteur à zéro quand la page a bien démarré
    if (m) action('readwrite', function (s) { return s.delete('page'); }).catch(function () {}); // dépassée, ou elle n'a pas démarré trois fois de suite
    try { localStorage.removeItem(ESSAIS); } catch (e) { /* rien */ }
    return pageLivree();
  }).then(ouvrir).catch(function (e) {
    pageLivree().then(ouvrir).catch(function () { document.getElementById('etat').textContent = 'L\'application ne démarre pas : ' + (e && e.message || e); });
  });
})();
