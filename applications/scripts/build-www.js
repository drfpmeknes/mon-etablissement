// Prépare le dossier applications/www à partir de l'index.html du site (qui n'est pas modifié) :
//   index.html = petite page d'ouverture ; page.html = l'application, avec ses bibliothèques embarquées.
const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');
const P = require('../theme/preparer.js');

const racine = path.resolve(__dirname, '..', '..');
const apps = path.resolve(__dirname, '..');
const www = path.join(apps, 'www');

fs.rmSync(www, { recursive: true, force: true });
fs.mkdirSync(path.join(www, 'libs'), { recursive: true });

// Images du site utilisées par l'application
for (const f of fs.readdirSync(racine)) if (/\.(png|jpe?g|svg|webp|ico)$/i.test(f)) fs.copyFileSync(path.join(racine, f), path.join(www, f));
if (fs.existsSync(path.join(racine, 'icons'))) fs.cpSync(path.join(racine, 'icons'), path.join(www, 'icons'), { recursive: true });
fs.copyFileSync(path.join(apps, 'assets', 'icon.png'), path.join(www, 'icone.png'));
for (const f of ['app-runtime.js', 'preparer.js', 'maj.js', 'demarrage.js']) fs.copyFileSync(path.join(apps, 'theme', f), path.join(www, f));

// Bibliothèques embarquées : l'application démarre et fonctionne sans Internet
const sources = {
  'supabase.js': '@supabase/supabase-js/dist/umd/supabase.js', 'email.min.js': '@emailjs/browser/dist/email.min.js', 'xlsx.full.min.js': 'xlsx/dist/xlsx.full.min.js',
  'jszip.min.js': 'jszip/dist/jszip.min.js', 'jspdf.umd.min.js': 'jspdf/dist/jspdf.umd.min.js', 'html2canvas.min.js': 'html2canvas/dist/html2canvas.min.js'
};
const presentes = [];
for (const [nom, rel] of Object.entries(sources)) {
  const src = path.join(apps, 'node_modules', rel);
  if (!fs.existsSync(src)) { console.warn('⚠ ' + rel + ' absent : adresse Internet conservée'); continue; }
  fs.copyFileSync(src, path.join(www, 'libs', nom)); presentes.push(nom);
}

// Sur les machines Windows de GitHub, git change les fins de ligne : sans cela, l'application croirait que le site a une autre page
const html = fs.readFileSync(path.join(racine, 'index.html'), 'utf8').replace(/\r\n/g, '\n');
const version = P.version(html);
if (!version) throw new Error('index.html incomplet ou sans numéro de version (const APP_VERSION)');
let date = Date.now(); // date du dernier dépôt de index.html : sert à savoir si le site a une page plus récente
try { date = Number(execSync('git log -1 --format=%ct -- index.html', { cwd: racine, stdio: ['ignore', 'pipe', 'ignore'] }).toString().trim()) * 1000 || date; } catch (e) { /* hors dépôt git */ }
const infos = { version, date, empreinte: P.empreinte(html) };
fs.writeFileSync(path.join(www, 'page.html'), P.preparer(html, infos, presentes));
fs.writeFileSync(path.join(www, 'livree.js'), 'window.EDUM_LIVREE=' + JSON.stringify(infos) + ';\n');
fs.copyFileSync(path.join(apps, 'theme', 'ouverture.html'), path.join(www, 'index.html'));

// Le numéro de l'application est celui de la page (3.0 → 3.0.0)
const pkg = path.join(apps, 'package.json'), j = JSON.parse(fs.readFileSync(pkg, 'utf8'));
j.version = version.split('.').concat('0', '0').slice(0, 3).join('.');
fs.writeFileSync(pkg, JSON.stringify(j, null, 2) + '\n');
console.log('applications/www prêt — version ' + version + ' (' + Math.round(html.length / 1024) + ' Ko), bibliothèques : ' + presentes.join(', '));
