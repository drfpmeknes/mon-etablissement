// EduManager Pro — application Windows (Electron)
const { app, BrowserWindow, protocol, net, shell, ipcMain, Menu, dialog } = require('electron');
const path = require('path');
const { pathToFileURL } = require('url');

const WWW = path.join(__dirname, '..', 'www');
const ORIGINE = 'app://edumanager';

// Origine propre (app://edumanager) plutôt que file:// : stockage local stable,
// fenêtres d'impression et appels à la base de données fonctionnent normalement.
protocol.registerSchemesAsPrivileged([{
  scheme: 'app',
  privileges: { standard: true, secure: true, supportFetchAPI: true, corsEnabled: true, stream: true }
}]);

if (!app.requestSingleInstanceLock()) app.quit();

let fenetre = null;

function estExterne(url) {
  return /^(https?:|mailto:|tel:|whatsapp:)/i.test(url);
}

function creerFenetre() {
  fenetre = new BrowserWindow({
    width: 1440,
    height: 900,
    minWidth: 1024,
    minHeight: 640,
    title: 'EduManager Pro',
    icon: path.join(__dirname, '..', 'assets', 'icon.png'),
    backgroundColor: '#f3f7f7',
    autoHideMenuBar: true,
    show: false,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      spellcheck: true
    }
  });
  fenetre.once('ready-to-show', () => { fenetre.maximize(); fenetre.show(); });

  const wc = fenetre.webContents;
  wc.setWindowOpenHandler(({ url }) => {
    if (url.startsWith('blob:') || url === 'about:blank' || url === '' || url.startsWith(ORIGINE)) {
      return {
        action: 'allow',
        overrideBrowserWindowOptions: {
          width: 1100, height: 850, autoHideMenuBar: true,
          backgroundColor: '#ffffff', title: 'Impression — EduManager Pro',
          webPreferences: {
            preload: path.join(__dirname, 'preload.js'),
            contextIsolation: true,
            nodeIntegration: false
          },
          icon: path.join(__dirname, '..', 'assets', 'icon.png')
        }
      };
    }
    if (estExterne(url)) shell.openExternal(url);
    return { action: 'deny' };
  });
  wc.on('will-navigate', (ev, url) => {
    if (!url.startsWith(ORIGINE)) { ev.preventDefault(); if (estExterne(url)) shell.openExternal(url); }
  });

  // Fermer ou recharger pendant une saisie : Electron bloquait la fenêtre sans rien dire. On pose la question.
  wc.on('will-prevent-unload', (ev) => {
    const n = dialog.showMessageBoxSync(fenetre, { type: 'question', buttons: ['Rester', 'Quitter sans enregistrer'], defaultId: 0, cancelId: 0, noLink: true,
      title: 'EduManager Pro', message: 'Ce que vous êtes en train de saisir n\'est pas enregistré.' });
    if (n === 1) ev.preventDefault(); // « preventDefault » = laisser partir
  });

  fenetre.loadURL(ORIGINE + '/index.html');
}

// window.prompt() n'existe pas dans Electron : petite fenêtre de question (mot de passe, confirmation d'une restauration…)
ipcMain.on('edumanager:demander', (ev, question, defaut) => {
  const parent = BrowserWindow.fromWebContents(ev.sender); let reponse = null;
  const w = new BrowserWindow({ parent, modal: true, width: 520, height: 420, resizable: true, minimizable: false, maximizable: false, autoHideMenuBar: true, title: 'EduManager Pro', backgroundColor: '#ffffff', webPreferences: { contextIsolation: true, nodeIntegration: false, sandbox: true } });
  const texte = String(question == null ? '' : question).replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c])), d = String(defaut == null ? '' : defaut).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const page = `<!DOCTYPE html><meta charset="utf-8"><title>EduManager Pro</title><style>html,body{height:100%;margin:0}body{font:15px/1.5 system-ui,sans-serif;color:#1b2b2c;display:flex;flex-direction:column}main{flex:1;overflow:auto;padding:20px 22px 8px;white-space:pre-wrap}form{padding:12px 22px 20px}input{width:100%;box-sizing:border-box;font:inherit;padding:10px 12px;border:1px solid #9bb;border-radius:8px}div{display:flex;justify-content:flex-end;gap:10px;margin-top:14px}button{font:600 14px system-ui;padding:9px 18px;border-radius:8px;border:1px solid #9bb;background:#fff}button[type=submit]{background:#12908c;border-color:#12908c;color:#fff}</style><main>${texte}</main><form><input value="${d}" autofocus><div><button type="button" id="non">Annuler</button><button type="submit">OK</button></div></form><script>const f=document.forms[0];f.onsubmit=e=>{e.preventDefault();document.title='OK:'+f.elements[0].value};document.getElementById('non').onclick=()=>{document.title='NON'};addEventListener('keydown',e=>{if(e.key==='Escape')document.title='NON'})</script>`;
  w.webContents.on('page-title-updated', (e, titre) => { if (titre.startsWith('OK:')) { reponse = titre.slice(3); w.close(); } else if (titre === 'NON') w.close(); });
  w.on('closed', () => { ev.returnValue = reponse; });
  w.loadURL('data:text/html;charset=utf-8,' + encodeURIComponent(page));
});

// Impression avec l'orientation demandée par la page (paysage / portrait)
ipcMain.on('edumanager:imprimer', (ev, opts) => {
  const paysage = !!(opts && opts.paysage);
  ev.sender.print({ silent: false, printBackground: true, landscape: paysage }, (ok, raison) => {
    if (!ok && raison && raison !== 'cancelled') console.error('Impression :', raison);
  });
});

ipcMain.on('edumanager:deconnexion', (ev) => {
  const w = BrowserWindow.fromWebContents(ev.sender);
  if (w) w.webContents.reloadIgnoringCache();
});

app.on('second-instance', () => {
  if (fenetre) { if (fenetre.isMinimized()) fenetre.restore(); fenetre.focus(); }
});

app.whenReady().then(() => {
  protocol.handle('app', (req) => {
    const { pathname } = new URL(req.url);
    let rel = decodeURIComponent(pathname).replace(/^\/+/, '') || 'index.html';
    const fichier = path.normalize(path.join(WWW, rel));
    if (!fichier.startsWith(WWW)) return new Response('Interdit', { status: 403 });
    return net.fetch(pathToFileURL(fichier).toString());
  });

  // Menu minimal (Alt pour l'afficher) : zoom, plein écran, rechargement.
  Menu.setApplicationMenu(Menu.buildFromTemplate([
    { label: 'Affichage', submenu: [
      { role: 'reload', label: 'Recharger' },
      { role: 'resetZoom', label: 'Taille normale' },
      { role: 'zoomIn', label: 'Agrandir' },
      { role: 'zoomOut', label: 'Réduire' },
      { type: 'separator' },
      { role: 'togglefullscreen', label: 'Plein écran' },
      { role: 'toggleDevTools', label: 'Outils de développement' }
    ] }
  ]));

  creerFenetre();
});

app.on('window-all-closed', () => app.quit());
