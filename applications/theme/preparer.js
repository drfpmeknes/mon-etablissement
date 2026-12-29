/* Transforme la page du site en page d'application : bibliothèques embarquées au lieu des adresses Internet,
   et adaptations Windows / Android. Utilisé à la compilation (Node) et dans l'application, quand elle
   télécharge une nouvelle version de la page. */
(function (racine) {
  'use strict';
  var LIBS = {
    'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/dist/umd/supabase.min.js': 'supabase.js',
    'https://cdn.jsdelivr.net/npm/@emailjs/browser@4/dist/email.min.js': 'email.min.js',
    'https://cdnjs.cloudflare.com/ajax/libs/xlsx/0.18.5/xlsx.full.min.js': 'xlsx.full.min.js',
    'https://cdnjs.cloudflare.com/ajax/libs/jszip/3.10.1/jszip.min.js': 'jszip.min.js',
    'https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js': 'jspdf.umd.min.js',
    'https://cdnjs.cloudflare.com/ajax/libs/html2canvas/1.4.1/html2canvas.min.js': 'html2canvas.min.js'
  };
  var api = {
    LIBS: LIBS,
    // Numéro de version écrit dans la page, ou '' si ce n'est pas la bonne page (page d'erreur, téléchargement coupé…)
    version: function (html) {
      if (typeof html !== 'string' || html.length < 2000000 || !/<\/html>\s*$/i.test(html.slice(-200)) || html.indexOf('function doLogin') < 0) return '';
      var m = /const APP_VERSION = '(\d+(?:\.\d+)*)'/.exec(html); return m ? m[1] : '';
    },
    // Empreinte du contenu : le site change la date de tous ses fichiers à chaque dépôt, même quand la page est la même
    empreinte: function (html) { var h = 2166136261; for (var i = 0; i < html.length; i++) { h ^= html.charCodeAt(i); h = Math.imul(h, 16777619); } return (h >>> 0).toString(36) + '-' + html.length; },
    // > 0 si a est plus récente que b
    comparer: function (a, b) {
      a = String(a || '0').split('.'); b = String(b || '0').split('.');
      for (var i = 0; i < Math.max(a.length, b.length); i++) { var d = (+a[i] || 0) - (+b[i] || 0); if (d) return d; }
      return 0;
    },
    preparer: function (html, infos, presentes) {
      Object.keys(LIBS).forEach(function (url) { if (!presentes || presentes.indexOf(LIBS[url]) >= 0) html = html.split(url).join('libs/' + LIBS[url]); });
      var ancre = html.indexOf('<meta charset="UTF-8">') >= 0 ? '<meta charset="UTF-8">' : '<head>'; // la balise charset doit rester dans les premiers octets
      if (html.indexOf(ancre) < 0) throw new Error('Balise <head> introuvable dans index.html');
      return html.replace(ancre, function () { return ancre + '\n<script>window.EDUM_PAGE=' + JSON.stringify(infos) + '</' + 'script>\n<script src="app-runtime.js"></' + 'script>\n<script src="preparer.js"></' + 'script>\n<script src="maj.js"></' + 'script>'; });
    }
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else racine.EDUM_PREPARER = api;
})(this);
