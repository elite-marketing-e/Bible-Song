'use strict';

/*
 * EEAM_BibleSong Pro — processus principal Electron.
 * ------------------------------------------------------------------
 * Rôle : transformer le projet (panneau + affichages + serveur réseau)
 * en application desktop installable.
 *
 * Architecture — pourquoi chaque fenêtre passe par HTTP local :
 *   Le serveur zéro-dépendance (server/bsp-server.js) est démarré comme
 *   processus enfant et sert déjà /panel et /?outputId=<id>. On pointe
 *   TOUTES les fenêtres (panneau + chaque affichage) sur http://127.0.0.1,
 *   donc :
 *     - même origine → le BroadcastChannel de synchro marche entre de
 *       VRAIES fenêtres OS (fini la fenêtre unique) ;
 *     - chaque fenêtre d'affichage porte son propre outputId → le design
 *       par sortie fonctionne par construction (fini « tous les écrans
 *       le même design ») ;
 *     - le relais WS/le téléphone/les médias marchent sans changement.
 */

const { app, BrowserWindow, ipcMain, screen, shell, safeStorage, powerSaveBlocker } = require('electron');
const path = require('path');
const fs = require('fs');
const http = require('http');
const { fork } = require('child_process');

const PROJECT_ROOT = path.join(__dirname, '..');
const SERVER_SCRIPT = path.join(PROJECT_ROOT, 'server', 'bsp-server.js');
const APP_NAME = 'EEAM_BibleSong Pro';
const APP_ICON = path.join(PROJECT_ROOT, 'assets', 'eeam-logo.png');
const HTTP_PORT = 5510;
const WS_PORT = 5511;
const BASE_URL = `http://127.0.0.1:${HTTP_PORT}`;

let serverProc = null;
let panelWin = null;
let serverIsExternal = false;   // un serveur tournait déjà (ex. le .bat) : on le réutilise
let serverRestartCount = 0;     // garde-fou anti-boucle de redémarrage
let serverRestartTimer = null;
// outputId -> { base, view } : les deux fenêtres d'un écran (voir openOutputWindow).
const outputWindows = new Map();

// Teste (rapidement) si un serveur EEAM répond déjà sur le port HTTP. Sert à
// RÉUTILISER un serveur lancé à part (le .bat) au lieu d'en forker un second qui
// échouerait sur EADDRINUSE — cause historique de fermeture de l'app.
function probeServer(timeoutMs = 800) {
  return new Promise((resolve) => {
    const req = http.get(`${BASE_URL}/api/info`, (res) => { res.resume(); resolve(true); });
    req.on('error', () => resolve(false));
    req.setTimeout(timeoutMs, () => { req.destroy(); resolve(false); });
  });
}

// ── Serveur réseau (enfant) ─────────────────────────────────────────
async function startServer() {
  if (serverProc || serverIsExternal) return;
  // Un serveur écoute déjà (souvent le .bat lancé par l'utilisateur) ? On l'utilise
  // tel quel : lancer un second processus se solderait par un port occupé.
  if (await probeServer()) {
    serverIsExternal = true;
    console.log('[BSP] serveur déjà présent sur ' + BASE_URL + ' — réutilisation.');
    return;
  }
  serverProc = fork(SERVER_SCRIPT, [`--http=${HTTP_PORT}`, `--ws=${WS_PORT}`, `--data=${app.getPath('userData')}`], {
    cwd: PROJECT_ROOT,
    stdio: ['ignore', 'inherit', 'inherit', 'ipc']
  });
  serverProc.on('exit', (code) => {
    serverProc = null;
    if (app.isQuittingBsp) return;
    // Le serveur ne doit JAMAIS entraîner la fermeture de l'application. S'il s'arrête
    // (plantage, port pris entre-temps…), on tente de le relancer sans toucher aux
    // fenêtres ouvertes. Si un AUTRE serveur a pris le relais (ex. le .bat), on s'y
    // raccroche au lieu de forker.
    console.error(`[BSP] serveur arrêté (code ${code}) — tentative de reprise.`);
    if (serverRestartTimer) return;
    serverRestartTimer = setTimeout(async () => {
      serverRestartTimer = null;
      if (app.isQuittingBsp) return;
      if (await probeServer()) { serverIsExternal = true; return; }
      if (serverRestartCount < 5) { serverRestartCount++; startServer(); }
      else console.error('[BSP] serveur injoignable après plusieurs tentatives — l\'app reste ouverte, la synchro est suspendue.');
    }, 1000);
  });
}

function stopServer() {
  if (serverRestartTimer) { clearTimeout(serverRestartTimer); serverRestartTimer = null; }
  // On ne tue QUE le serveur qu'on a nous-mêmes forké : un serveur externe (.bat)
  // appartient à l'utilisateur et doit survivre à la fermeture de l'app.
  if (serverProc && !serverIsExternal) {
    try { serverProc.kill(); } catch (_) {}
    serverProc = null;
  }
}

// Un rendu qui plante (ex. OOM sur un très gros import) ne doit pas laisser une
// fenêtre morte ni fermer l'app : on la recharge.
function attachRendererRecovery(win) {
  win.webContents.on('render-process-gone', (_e, details) => {
    if (app.isQuittingBsp || win.isDestroyed()) return;
    console.error('[BSP] rendu interrompu (' + (details && details.reason) + ') — rechargement.');
    try { win.reload(); } catch (_) {}
  });
  win.webContents.on('unresponsive', () => {
    console.error('[BSP] fenêtre non réactive — on laisse le temps au rendu de revenir.');
  });
}

// Attend que le HTTP réponde avant d'ouvrir la moindre fenêtre.
function waitForServer(timeoutMs = 15000) {
  const start = Date.now();
  return new Promise((resolve, reject) => {
    const tryOnce = () => {
      const req = http.get(`${BASE_URL}/api/info`, (res) => {
        res.resume();
        resolve();
      });
      req.on('error', () => {
        if (Date.now() - start > timeoutMs) reject(new Error('serveur injoignable'));
        else setTimeout(tryOnce, 250);
      });
      req.setTimeout(1000, () => { req.destroy(); });
    };
    tryOnce();
  });
}

// ── Fenêtres ────────────────────────────────────────────────────────
function createPanelWindow() {
  panelWin = new BrowserWindow({
    width: 1440,
    height: 900,
    minWidth: 900,
    minHeight: 600,
    backgroundColor: '#111111',
    title: APP_NAME,
    icon: APP_ICON,
    autoHideMenuBar: true,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      backgroundThrottling: false // la synchro/le fit ne doivent pas ralentir en arrière-plan
    }
  });
  attachRendererRecovery(panelWin);
  panelWin.loadURL(`${BASE_URL}/panel`);
  panelWin.on('closed', () => {
    panelWin = null;
    // Elles dépendent du panneau.
    Object.values(childWins).forEach((w) => { if (w && !w.isDestroyed()) w.close(); });
  });
  // Les liens externes s'ouvrent dans le navigateur système, pas dans l'app.
  panelWin.webContents.setWindowOpenHandler(({ url, frameName }) => {
    // Fenêtres Sous-titres et Minuteur : pages vides remplies par le panneau (subtitle-window.js, timer.js).
    if (CHILD_WINDOWS[frameName] && url === 'about:blank') {
      const st = readChildWinState(frameName);
      return {
        action: 'allow',
        overrideBrowserWindowOptions: Object.assign({
          minWidth: 720, minHeight: 480, backgroundColor: '#0d1017', icon: APP_ICON, autoHideMenuBar: true,
          title: `${CHILD_WINDOWS[frameName].title} — ${APP_NAME}`, minimizable: true, maximizable: true, resizable: true
        }, st.bounds || {})
      };
    }
    if (url.startsWith(BASE_URL)) return { action: 'allow' };
    shell.openExternal(url);
    return { action: 'deny' };
  });
  panelWin.webContents.on('did-create-window', (win, { frameName }) => { if (CHILD_WINDOWS[frameName]) trackChildWindow(win, frameName); });
}

// ── Fenêtres Sous-titres et Minuteur : taille, place et état agrandi retenus d'une fois à l'autre ──
const CHILD_WINDOWS = {
  bsp_subtitles: { title: 'Sous-titres', file: 'bsp-subtitle-window.json' },
  bsp_timer: { title: 'Minuteur', file: 'bsp-timer-window.json' }
};
const childWins = {};
const childWinFile = (name) => path.join(app.getPath('userData'), CHILD_WINDOWS[name].file);
function readChildWinState(name) {
  let st = null;
  try { st = JSON.parse(fs.readFileSync(childWinFile(name), 'utf8')); } catch (_) {}
  if (!st || !st.bounds) return { bounds: null, maximized: true }; // 1re ouverture : plein cadre
  // Un écran a pu être débranché : on ne garde la place que si elle est encore visible.
  const b = st.bounds;
  const seen = screen.getAllDisplays().some((d) => b.x + 80 < d.workArea.x + d.workArea.width && b.x + b.width - 80 > d.workArea.x
    && b.y + 30 < d.workArea.y + d.workArea.height && b.y >= d.workArea.y - 10);
  return seen ? st : { bounds: null, maximized: !!st.maximized };
}
function trackChildWindow(win, name) {
  childWins[name] = win;
  // Remplie par le panneau : la recharger la laisserait vide, on la ferme (il suffit de la rouvrir).
  win.webContents.on('render-process-gone', () => { if (!win.isDestroyed()) win.destroy(); });
  if (readChildWinState(name).maximized) win.maximize();
  let timer = null;
  const save = () => {
    if (win.isDestroyed() || win.isMinimized()) return;
    try { fs.writeFileSync(childWinFile(name), JSON.stringify({ bounds: win.getNormalBounds(), maximized: win.isMaximized() })); } catch (_) {}
  };
  const later = () => { clearTimeout(timer); timer = setTimeout(save, 400); };
  ['resize', 'move', 'maximize', 'unmaximize'].forEach((ev) => win.on(ev, later));
  win.on('close', () => { clearTimeout(timer); save(); });
  win.on('closed', () => { if (childWins[name] === win) delete childWins[name]; });
}

function displayById(displayId) {
  const all = screen.getAllDisplays();
  return all.find((d) => String(d.id) === String(displayId)) || null;
}

// Un écran = DEUX fenêtres, pour que « pas d'arrière-plan » montre vraiment ce qu'il y a derrière :
//   base : invisible (opacité 0), en vrai plein écran sur le moniteur. Elle tient la place (barre des
//          tâches, Alt+Tab). Une fenêtre transparente ne peut pas être elle-même en vrai plein écran.
//   view : transparente, posée exactement dessus. Elle affiche tout (chants, Bible, sous-titres,
//          diapos, minuteur). Liée à base : même ordre d'empilement, jamais « toujours au-dessus » ;
//          une autre fenêtre qu'on active passe donc devant les deux.
function openOutputWindow(outputId, opts = {}) {
  if (!outputId) return { ok: false, error: 'outputId manquant' };

  const open = outputWindows.get(outputId);
  if (open && !open.base.isDestroyed()) {
    if (opts.displayId != null) moveToDisplay(open, opts.displayId);
    open.base.show();
    open.base.focus();
    return { ok: true, reused: true, outputId };
  }

  const disp = opts.displayId != null ? displayById(opts.displayId) : null;
  const bounds = disp ? disp.bounds : null;
  const place = bounds ? { x: bounds.x, y: bounds.y, width: bounds.width, height: bounds.height } : { width: 1280, height: 720 };

  const base = new BrowserWindow({
    ...place, show: false, opacity: 0, backgroundColor: '#000000', title: `${APP_NAME} — ${outputId}`, icon: APP_ICON,
    frame: false, fullscreen: !!bounds || opts.fullscreen !== false, autoHideMenuBar: true
  });
  base.setIgnoreMouseEvents(true);
  const view = new BrowserWindow({
    ...place, parent: base, show: false, frame: false, transparent: true, backgroundColor: '#00000000', hasShadow: false,
    resizable: false, focusable: false, skipTaskbar: true, title: `${APP_NAME} — ${outputId}`, icon: APP_ICON,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      autoplayPolicy: 'no-user-gesture-required', // vidéos des diapos avec le son, sans clic sur l'écran
      backgroundThrottling: false // un affichage ne doit jamais être throttlé (timers du fit/anim)
    }
  });
  const entry = { base, view };
  outputWindows.set(outputId, entry);

  // La vue suit la base : changement de moniteur, de résolution ou d'échelle.
  const follow = () => {
    if (base.isDestroyed() || view.isDestroyed() || base.isMinimized()) return;
    const b = base.isFullScreen() ? screen.getDisplayMatching(base.getBounds()).bounds : base.getBounds();
    const v = view.getBounds();
    if (b.x !== v.x || b.y !== v.y || b.width !== v.width || b.height !== v.height) view.setBounds(b);
  };
  ['resize', 'move', 'enter-full-screen', 'restore'].forEach((ev) => base.on(ev, follow));
  // La base a le focus : la touche « d » (journal de diagnostic) est transmise à la vue.
  base.webContents.on('before-input-event', (_e, k) => {
    if (k.type === 'keyDown' && String(k.key).toLowerCase() === 'd' && !k.control && !k.alt && !k.meta && !view.isDestroyed()) view.webContents.sendInputEvent({ type: 'keyDown', keyCode: 'd' });
  });
  base.on('closed', () => {
    if (outputWindows.get(outputId) === entry) outputWindows.delete(outputId);
    if (!view.isDestroyed()) view.destroy();
  });
  view.on('closed', () => { if (!base.isDestroyed()) base.close(); });
  view.once('ready-to-show', () => {
    if (view.isDestroyed()) return;
    follow();
    view.showInactive();
    // APRÈS l'affichage, jamais avant : sinon Windows laisse un voile sous la page (gris en thème
    // sombre, blanc en thème clair). La vue laisse toujours passer les clics ; c'est la base qui
    // les arrête (voir bsp:output-solid).
    view.setIgnoreMouseEvents(true);
  });

  attachRendererRecovery(view);
  base.loadURL('about:blank');
  view.loadURL(`${BASE_URL}/?${new URLSearchParams({ outputId })}`);
  base.show();
  base.focus();
  return { ok: true, reused: false, outputId };
}
function outputIdOfWindow(win) {
  for (const [id, o] of outputWindows) if (o.view === win) return id;
  return null;
}

function moveToDisplay({ base }, displayId) {
  const disp = displayById(displayId);
  if (!disp) return;
  base.setFullScreen(false);
  base.setBounds(disp.bounds);
  base.setFullScreen(true); // la vue suit (voir follow)
}

function closeOutputWindow(outputId) {
  const o = outputWindows.get(outputId);
  if (o && !o.base.isDestroyed()) o.base.close();
  outputWindows.delete(outputId);
  return { ok: true };
}

function serializeDisplays() {
  const primary = screen.getPrimaryDisplay();
  return screen.getAllDisplays().map((d, i) => ({
    id: String(d.id),
    index: i,
    label: d.label || `Écran ${i + 1}`,
    primary: d.id === primary.id,
    bounds: d.bounds,
    workArea: d.workArea,
    scaleFactor: d.scaleFactor,
    internal: d.internal
  }));
}

// ── Mise à jour MANUELLE (electron-updater + GitHub Releases) ───────
// Pas d'auto-update : l'utilisateur clique « Rechercher une mise à jour » dans Settings.
// checkForUpdates → (si dispo) downloadUpdate → quitAndInstall. Les événements sont renvoyés
// au panneau. electron-updater est optionnel : si absent, le bouton l'indique.
let bspUpdaterAvailable = false;
function setupAutoUpdater() {
  let autoUpdater;
  try { autoUpdater = require('electron-updater').autoUpdater; } catch (_) { bspUpdaterAvailable = false; return; }
  bspUpdaterAvailable = true;
  autoUpdater.autoDownload = false;             // on télécharge sur action explicite
  autoUpdater.autoInstallOnAppQuit = true;
  const send = (state, payload) => {
    try { if (panelWin && !panelWin.isDestroyed()) panelWin.webContents.send('bsp:update-event', Object.assign({ state }, payload || {})); } catch (_) {}
  };
  autoUpdater.on('checking-for-update', () => send('checking'));
  autoUpdater.on('update-available', (info) => send('available', { version: info && info.version, releaseNotes: info && info.releaseNotes }));
  autoUpdater.on('update-not-available', (info) => send('none', { version: info && info.version }));
  autoUpdater.on('error', (err) => send('error', { message: String((err && err.message) || err) }));
  autoUpdater.on('download-progress', (p) => send('downloading', { percent: Math.round((p && p.percent) || 0) }));
  autoUpdater.on('update-downloaded', (info) => send('downloaded', { version: info && info.version }));

  ipcMain.handle('bsp:update-check', async () => {
    try { const r = await autoUpdater.checkForUpdates(); return { ok: true, version: r && r.updateInfo && r.updateInfo.version }; }
    catch (e) { return { ok: false, error: String((e && e.message) || e) }; }
  });
  ipcMain.handle('bsp:update-download', async () => {
    try { await autoUpdater.downloadUpdate(); return { ok: true }; }
    catch (e) { return { ok: false, error: String((e && e.message) || e) }; }
  });
  ipcMain.handle('bsp:update-install', () => {
    try { setImmediate(() => autoUpdater.quitAndInstall()); return { ok: true }; }
    catch (e) { return { ok: false, error: String((e && e.message) || e) }; }
  });
}

// ── IPC (pont pour le panneau) ──────────────────────────────────────
function registerIpc() {
  ipcMain.handle('bsp:list-displays', () => serializeDisplays());
  ipcMain.handle('bsp:open-output', (_e, outputId, opts) => openOutputWindow(outputId, opts || {}));
  ipcMain.handle('bsp:close-output', (_e, outputId) => closeOutputWindow(outputId));
  ipcMain.handle('bsp:list-open-outputs', () => Array.from(outputWindows.keys()));
  // ── Secrets (token du cloud) chiffrés par l'OS (safeStorage = DPAPI sous Windows) ──
  // Stockés dans userData/bsp-secrets.json, jamais en clair. Clés autorisées uniquement.
  const SECRET_KEYS = new Set(['cloudToken']);
  const secretsFile = () => path.join(app.getPath('userData'), 'bsp-secrets.json');
  const readSecrets = () => { try { return JSON.parse(fs.readFileSync(secretsFile(), 'utf8')) || {}; } catch (_) { return {}; } };
  ipcMain.handle('bsp:secret-get', (_e, key) => {
    if (!SECRET_KEYS.has(key)) return null;
    const enc = readSecrets()[key];
    if (!enc) return null;
    try { return safeStorage.isEncryptionAvailable() ? safeStorage.decryptString(Buffer.from(enc, 'base64')) : null; } catch (_) { return null; }
  });
  ipcMain.handle('bsp:secret-set', (_e, key, value) => {
    if (!SECRET_KEYS.has(key)) return { ok: false, error: 'clé non autorisée' };
    const all = readSecrets();
    if (!value) delete all[key];
    else {
      if (!safeStorage.isEncryptionAvailable()) return { ok: false, error: 'chiffrement indisponible' };
      all[key] = safeStorage.encryptString(String(value)).toString('base64');
    }
    try { fs.writeFileSync(secretsFile(), JSON.stringify(all), { mode: 0o600 }); return { ok: true }; }
    catch (err) { return { ok: false, error: String((err && err.message) || err) }; }
  });
  // Anti-veille : actif seulement pendant une projection (Windows le libère seul à la fermeture).
  let awakeId = -1;
  const showChildWin = (name) => {
    const w = childWins[name];
    if (!w || w.isDestroyed()) return;
    if (w.isMinimized()) w.restore();
    w.focus();
  };
  ipcMain.on('bsp:subtitle-window-show', () => showChildWin('bsp_subtitles'));
  ipcMain.on('bsp:timer-window-show', () => showChildWin('bsp_timer'));
  ipcMain.on('bsp:projecting', (e, on) => {
    if (!panelWin || e.sender !== panelWin.webContents) return;
    const active = awakeId !== -1 && powerSaveBlocker.isStarted(awakeId);
    if (on && !active) awakeId = powerSaveBlocker.start('prevent-display-sleep');
    if (!on && active) { powerSaveBlocker.stop(awakeId); awakeId = -1; }
  });
  // Un écran plein arrête les clics (on n'active pas par erreur ce qu'il y a derrière) ; sans
  // arrière-plan, les clics vont à ce qu'on voit.
  ipcMain.on('bsp:output-solid', (e, solid) => {
    const o = outputWindows.get(outputIdOfWindow(BrowserWindow.fromWebContents(e.sender)));
    if (!o || o.base.isDestroyed()) return;
    o.base.setIgnoreMouseEvents(!solid);
    o.base.setOpacity(solid ? 0.01 : 0); // à 0, Windows laisserait passer les clics
  });
  // Vignette (Alt+Tab, vue des tâches) : la base invisible porte une photo de la vue. Le damier = transparent.
  ipcMain.on('bsp:output-painted', async (e) => {
    const o = outputWindows.get(outputIdOfWindow(BrowserWindow.fromWebContents(e.sender)));
    if (!o || o.shooting) return;
    o.shooting = true;
    try {
      const url = (await o.view.webContents.capturePage()).resize({ width: 640 }).toDataURL();
      if (!o.base.isDestroyed()) await o.base.webContents.executeJavaScript(`document.documentElement.style.cssText = ${JSON.stringify(`height:100%;background:url(${url}) center/100% 100% no-repeat, repeating-conic-gradient(#3a3f4b 0 25%, #2b2f39 0 50%) 0 0/80px 80px`)}; 0`);
    } catch (_) {}
    o.shooting = false;
  });
  ipcMain.handle('bsp:info', () => ({ baseUrl: BASE_URL, httpPort: HTTP_PORT, wsPort: WS_PORT, version: app.getVersion(), updater: bspUpdaterAvailable }));
  setupAutoUpdater();
}

// ── Cycle de vie ────────────────────────────────────────────────────
// Ne jamais « endormir » une fenêtre recouverte : sur un PC à un seul écran, la projection plein
// écran recouvre le panneau ; Chromium suspendait alors son rendu (rAF/minuteurs) et les envois
// vers les écrans restaient bloqués (le panneau montrait une ligne, l'écran une autre).
app.commandLine.appendSwitch('disable-backgrounding-occluded-windows');
app.commandLine.appendSwitch('disable-renderer-backgrounding');
app.commandLine.appendSwitch('disable-background-timer-throttling');

// Une seule instance : un second lancement refocalise le panneau existant.
const gotLock = app.requestSingleInstanceLock();
if (!gotLock) {
  app.quit();
} else {
  app.on('second-instance', () => {
    if (panelWin) { if (panelWin.isMinimized()) panelWin.restore(); panelWin.focus(); }
  });

  app.whenReady().then(async () => {
    app.setName(APP_NAME);
    // Regroupe les fenêtres sous la bonne icône/nom dans la barre des tâches Windows.
    if (process.platform === 'win32') app.setAppUserModelId('org.eeam.biblesongpro.app');
    // Vide le cache HTTP au démarrage : garantit que le panneau et les affichages chargent
    // TOUJOURS le dernier code (fini « mes corrections ne changent rien » à cause d'un JS
    // en cache Electron).
    try { const { session } = require('electron'); await session.defaultSession.clearCache(); } catch (_) {}
    registerIpc();
    await startServer();
    try {
      await waitForServer();
    } catch (err) {
      console.error('[BSP]', err.message);
    }
    createPanelWindow();

    app.on('activate', () => {
      if (BrowserWindow.getAllWindows().length === 0) createPanelWindow();
    });
  });

  app.on('window-all-closed', () => {
    app.quit();
  });

  app.on('before-quit', () => {
    app.isQuittingBsp = true;
    stopServer();
  });
}
