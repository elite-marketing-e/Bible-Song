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
// outputId -> BrowserWindow pour les fenêtres d'affichage (Live/écrans).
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

// Ouvre (ou refocalise) une fenêtre d'affichage pour un outputId donné, en
// plein écran sur le moniteur choisi.
function openOutputWindow(outputId, opts = {}) {
  if (!outputId) return { ok: false, error: 'outputId manquant' };

  let win = outputWindows.get(outputId);
  if (win && !win.isDestroyed()) {
    if (opts.displayId != null) moveToDisplay(win, opts.displayId);
    bspFadeWindow(win, 1, 0); // une fenêtre « effacée » (invisible) redevient visible à la réouverture
    win.show();
    win.focus();
    return { ok: true, reused: true, outputId };
  }

  const disp = opts.displayId != null ? displayById(opts.displayId) : null;
  const bounds = disp ? disp.bounds : null;

  win = new BrowserWindow({
    x: bounds ? bounds.x : undefined,
    y: bounds ? bounds.y : undefined,
    width: bounds ? bounds.width : 1280,
    height: bounds ? bounds.height : 720,
    backgroundColor: '#000000',
    title: `${APP_NAME} — ${outputId}`,
    icon: APP_ICON,
    frame: false,
    fullscreen: !!bounds || opts.fullscreen !== false,
    autoHideMenuBar: true,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      autoplayPolicy: 'no-user-gesture-required', // vidéos des diapos avec le son, sans clic sur l'écran
      backgroundThrottling: false // un affichage ne doit jamais être throttlé (timers du fit/anim)
    }
  });

  attachRendererRecovery(win);
  const q = new URLSearchParams({ outputId });
  win.loadURL(`${BASE_URL}/?${q.toString()}`);
  win.on('closed', () => { outputWindows.delete(outputId); closeTimerOverlay(outputId); });
  win.on('focus', () => { const o = timerOverlays.get(outputId); if (o && o.ready && !o.win.isDestroyed()) o.win.moveTop(); });
  win.webContents.on('did-start-navigation', (d) => { if (d.isMainFrame && !d.isSameDocument) closeTimerOverlay(outputId); });
  outputWindows.set(outputId, win);
  return { ok: true, reused: false, outputId };
}

// ── Visibilité des fenêtres d'ÉCRAN (fondu d'opacité) ───────────────
// Sur un écran de projection, « effacer » doit faire DISPARAÎTRE la fenêtre (on voit ce qu'il
// y a derrière : bureau ou autre appli), pas laisser un écran noir (fond de fenêtre #000).
// On anime l'opacité de la fenêtre au lieu de hide()/show() : la fenêtre reste en plein écran
// sur son moniteur. À 0, les clics la traversent (setIgnoreMouseEvents) ; elle redevient visible
// dès que l'affichage reçoit un contenu. Demandé par la page d'affichage via preload.
const bspWinFades = new WeakMap();
function bspFadeWindow(win, target, ms) {
  if (!win || win.isDestroyed()) return;
  const prev = bspWinFades.get(win);
  if (prev) { clearInterval(prev); bspWinFades.delete(win); }
  const to = target > 0 ? 1 : 0;
  if (to === 1) win.setIgnoreMouseEvents(false);
  const from = win.getOpacity();
  const dur = Math.max(0, Math.min(10000, Number(ms) || 0));
  const done = () => { if (!win.isDestroyed() && to === 0) win.setIgnoreMouseEvents(true); };
  if (!dur || from === to) { win.setOpacity(to); done(); return; }
  const t0 = Date.now();
  const iv = setInterval(() => {
    if (win.isDestroyed()) { clearInterval(iv); return; }
    const k = Math.min(1, (Date.now() - t0) / dur);
    const e = k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2; // ease-in-out
    win.setOpacity(from + (to - from) * e);
    if (k >= 1) { clearInterval(iv); bspWinFades.delete(win); done(); }
  }, 16);
  bspWinFades.set(win, iv);
}

// ── Minuteur à fond transparent, seul sur un écran ──────────────────
// La fenêtre de l'écran a un fond noir : elle s'efface, et le minuteur est dessiné dans cette couche
// transparente, qui laisse passer les clics et ne prend jamais le focus. Jamais « toujours au-dessus » :
// elle passe derrière la fenêtre qu'on active, et revient devant avec la fenêtre de l'écran (Alt+Tab).
const timerOverlays = new Map(); // outputId → { win, ready, msg, bye }
function closeTimerOverlay(id) {
  const o = timerOverlays.get(id);
  if (!o) return;
  timerOverlays.delete(id);
  clearTimeout(o.bye);
  if (!o.win.isDestroyed()) o.win.destroy();
}
function setTimerOverlay(id, msg, fadeMs, late) {
  let o = timerOverlays.get(id);
  const ms = Math.max(0, Math.min(3000, Number(fadeMs) || 0));
  if (!msg) {
    if (!o) return;
    clearTimeout(o.bye);
    if (late) { o.bye = setTimeout(() => closeTimerOverlay(id), ms + 80); return; }
    o.msg = { on: {}, fade: ms };
    if (o.ready) o.win.webContents.send('bsp:timer-overlay-msg', o.msg);
    o.bye = setTimeout(() => closeTimerOverlay(id), ms + 200);
    return;
  }
  const parent = outputWindows.get(id);
  if (!parent || parent.isDestroyed()) return;
  if (!o) {
    const win = new BrowserWindow({
      ...parent.getBounds(), show: false, frame: false, transparent: true, backgroundColor: '#00000000', hasShadow: false,
      resizable: false, focusable: false, skipTaskbar: true, title: `${APP_NAME} — ${id} (minuteur)`, icon: APP_ICON,
      webPreferences: { preload: path.join(__dirname, 'preload.js'), contextIsolation: true, nodeIntegration: false, backgroundThrottling: false }
    });
    o = { win, ready: false, msg, bye: 0 };
    timerOverlays.set(id, o);
    win.setIgnoreMouseEvents(true);
    const mine = o;
    win.webContents.on('did-finish-load', () => {
      if (win.isDestroyed()) return;
      mine.ready = true;
      win.showInactive();
      win.moveTop(); // devant au lancement ; ensuite, une autre fenêtre activée passe devant lui
      win.webContents.send('bsp:timer-overlay-msg', mine.msg);
    });
    win.loadFile(path.join(__dirname, 'timer-overlay.html'), { query: { outputId: id } });
    return;
  }
  clearTimeout(o.bye);
  o.msg = msg;
  if (o.ready) o.win.webContents.send('bsp:timer-overlay-msg', msg);
}
function outputIdOfWindow(win) {
  for (const [id, w] of outputWindows) if (w === win) return id;
  return null;
}

function moveToDisplay(win, displayId) {
  const disp = displayById(displayId);
  if (!disp) return;
  win.setFullScreen(false);
  win.setBounds(disp.bounds);
  win.setFullScreen(true);
  const over = timerOverlays.get(outputIdOfWindow(win));
  if (over && !over.win.isDestroyed()) over.win.setBounds(disp.bounds);
}

function closeOutputWindow(outputId) {
  const win = outputWindows.get(outputId);
  if (win && !win.isDestroyed()) win.close();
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
  // Fondu de visibilité demandé par une page d'affichage (écrans uniquement, jamais le Live 'obs').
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
  ipcMain.on('bsp:output-visibility', (e, visible, fadeMs) => {
    const win = BrowserWindow.fromWebContents(e.sender);
    const id = outputIdOfWindow(win);
    if (!id || id === 'obs') return;
    bspFadeWindow(win, visible ? 1 : 0, fadeMs);
  });
  ipcMain.on('bsp:timer-overlay', (e, msg, fadeMs, late) => {
    const id = outputIdOfWindow(BrowserWindow.fromWebContents(e.sender));
    if (id && id !== 'obs') setTimerOverlay(id, msg, fadeMs, late);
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
