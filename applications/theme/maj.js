/* L'application suit le site toute seule : quand une nouvelle page y est déposée, elle est téléchargée en arrière-plan
   et s'ouvre au démarrage suivant (ou tout de suite, sur demande). Plus besoin de réinstaller à chaque version. */
(function () {
  'use strict';
  var SITE = 'https://drfpmeknes.github.io/mon-etablissement/', P = window.EDUM_PREPARER, page = window.EDUM_PAGE || { version: '0', date: 0 }, VU = 'edum_maj_vu';
  function lire(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function ecrire(k, v) { try { if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, v); } catch (e) { /* rien */ } }

  // La page a démarré : elle est bonne, on la garde
  document.addEventListener('DOMContentLoaded', function () { if (typeof window.doLogin === 'function' && document.getElementById('li-u')) ecrire('edum_maj_essais', null); });

  function garder(o) {
    return new Promise(function (ok, ko) {
      var r = indexedDB.open('edum_maj', 1); r.onupgradeneeded = function () { r.result.createObjectStore('page'); }; r.onerror = function () { ko(r.error); };
      r.onsuccess = function () { var d = r.result, t = d.transaction('page', 'readwrite'); t.objectStore('page').put(o, 'page'); t.oncomplete = function () { d.close(); ok(); }; t.onerror = t.onabort = function () { d.close(); ko(t.error); }; };
    });
  }
  function occupe() { return !!window._notesUnsaved || [].some.call(document.querySelectorAll('.mo.open'), function (m) { return m._modifie; }); }
  function annoncer(version) {
    if (document.getElementById('edum-maj')) return; var b = document.createElement('div'); b.id = 'edum-maj';
    b.style.cssText = 'position:fixed;left:50%;bottom:20px;transform:translateX(-50%);z-index:100000;background:#0f5457;color:#fff;border-radius:12px;padding:12px 16px;font:600 14px/1.4 system-ui,sans-serif;display:flex;gap:12px;align-items:center;flex-wrap:wrap;justify-content:center;box-shadow:0 10px 30px rgba(0,0,0,.35);width:max-content;max-width:92vw';
    var t = document.createElement('span'); t.textContent = '🎉 La version ' + version + ' est prête.'; b.appendChild(t);
    function bouton(texte, fond, couleur, f) { var x = document.createElement('button'); x.textContent = texte; x.style.cssText = 'border:0;border-radius:8px;padding:8px 14px;font:700 13px system-ui,sans-serif;cursor:pointer;background:' + fond + ';color:' + couleur; x.onclick = f; b.appendChild(x); }
    bouton('Ouvrir maintenant', '#fff', '#0f5457', function () { if (occupe()) { t.textContent = 'Enregistrez d\'abord ce que vous êtes en train de saisir.'; return; } location.reload(); });
    bouton('Au prochain démarrage', 'transparent', '#fff', function () { b.remove(); });
    document.body.appendChild(b);
  }
  function chercher() {
    if (navigator.onLine === false || !P) return Promise.resolve(false);
    return fetch(SITE + 'index.html', { method: 'HEAD', cache: 'no-store' }).then(function (r) {
      if (!r.ok) return false; var date = Date.parse(r.headers.get('last-modified') || '') || 0;
      if (!date || String(date) === lire(VU) || date <= page.date) return false;
      return fetch(SITE + 'index.html', { cache: 'no-store' }).then(function (r2) { return r2.ok ? r2.text() : ''; }).then(function (html) {
        var v = P.version(html); if (!v) return false; // page d'erreur ou téléchargement coupé : on réessaiera
        var infos = { version: v, date: date, empreinte: P.empreinte(html) }; ecrire(VU, String(date));
        if (infos.empreinte === page.empreinte || P.comparer(v, page.version) < 0) return false; // la même page, ou une plus ancienne
        return garder({ html: P.preparer(html, infos), version: v, date: date }).then(function () { annoncer(v); return true; });
      });
    }).catch(function () { return false; });
  }
  window.EDUM_MAJ = { chercher: chercher };
  window.addEventListener('load', function () { setTimeout(chercher, 8000); }); setInterval(chercher, 4 * 3600 * 1000);

  // Une image ajoutée au site après la compilation n'est pas dans l'application : la prendre sur le site
  window.addEventListener('error', function (e) {
    var t = e.target; if (!t || t.tagName !== 'IMG' || t.dataset.site) return; var u = t.src || '', ici = location.origin + '/';
    if (u.indexOf(ici) === 0) { t.dataset.site = '1'; t.src = SITE + u.slice(ici.length); }
  }, true);
})();
