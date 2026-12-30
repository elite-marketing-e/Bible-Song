'use strict';

/*
 * Pont sécurisé entre le processus principal Electron et les pages
 * (panneau + affichages). Expose UNIQUEMENT une petite API de gestion de
 * fenêtres/écrans sous window.bspDesktop. contextIsolation=true : aucune
 * primitive Node ne fuit dans la page.
 *
 * Le panneau détecte window.bspDesktop pour router la projection vers de
 * VRAIES fenêtres OS (une par outputId) au lieu de la fenêtre unique du
 * mode navigateur/OBS.
 */

const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('bspDesktop', {
  isElectron: true,
  // Liste des moniteurs physiques : [{ id, index, label, primary, bounds, ... }].
  listDisplays: () => ipcRenderer.invoke('bsp:list-displays'),
  // Ouvre/refocalise une fenêtre plein écran pour outputId sur un moniteur.
  //   opts: { displayId?, fullscreen? }
  openOutput: (outputId, opts) => ipcRenderer.invoke('bsp:open-output', outputId, opts),
  closeOutput: (outputId) => ipcRenderer.invoke('bsp:close-output', outputId),
  listOpenOutputs: () => ipcRenderer.invoke('bsp:list-open-outputs'),
  // Page d'affichage d'un ÉCRAN : rend sa fenêtre visible/invisible en fondu (effacer = disparaître).
  setOutputVisible: (visible, fadeMs) => ipcRenderer.send('bsp:output-visibility', !!visible, Number(fadeMs) || 0),
  // Minuteur à fond transparent, seul sur l'écran : couche transparente (null = la retirer ;
  // late = attendre que la fenêtre de l'écran soit réapparue dessous).
  setTimerOverlay: (msg, fadeMs, late) => ipcRenderer.send('bsp:timer-overlay', msg, Number(fadeMs) || 0, !!late),
  onTimerOverlay: (cb) => ipcRenderer.on('bsp:timer-overlay-msg', (_e, msg) => cb(msg)),
  // Le panneau signale qu'un contenu est à l'antenne → pas de mise en veille pendant ce temps.
  setProjecting: (on) => ipcRenderer.send('bsp:projecting', !!on),
  // Remet la fenêtre Sous-titres au premier plan (même réduite dans la barre des tâches).
  showSubtitleWindow: () => ipcRenderer.send('bsp:subtitle-window-show'),
  showTimerWindow: () => ipcRenderer.send('bsp:timer-window-show'),
  info: () => ipcRenderer.invoke('bsp:info')
});

// API attendue par le panneau (Settings → Updates) : MISE À JOUR MANUELLE via electron-updater.
// L'UI existante (bspIsDesktopMode / bspInitUpdateUi) détecte window.BSPDesktop.
contextBridge.exposeInMainWorld('BSPDesktop', {
  isElectron: true,
  checkForUpdates: () => ipcRenderer.invoke('bsp:update-check'),
  downloadUpdate: () => ipcRenderer.invoke('bsp:update-download'),
  installUpdateNow: () => ipcRenderer.invoke('bsp:update-install'),
  // Secrets chiffrés par l'OS (token du cloud). Clés autorisées côté main uniquement.
  secretGet: (key) => ipcRenderer.invoke('bsp:secret-get', key),
  secretSet: (key, value) => ipcRenderer.invoke('bsp:secret-set', key, value),
  // cb reçoit { state:'checking'|'available'|'none'|'downloading'|'downloaded'|'error', version, percent, message }.
  onUpdateStatus: (cb) => {
    const h = (_e, data) => { try { cb(data); } catch (_) {} };
    ipcRenderer.on('bsp:update-event', h);
    return () => ipcRenderer.removeListener('bsp:update-event', h);
  }
});
