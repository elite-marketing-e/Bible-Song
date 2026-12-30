    // ===== ANTI-VEILLE =====
    // Tant qu'un contenu est projeté (chant, verset, sous-titre, diapo — sur le Live ou sur
    // n'importe quel écran), l'ordinateur et ses écrans ne se mettent pas en veille. Dès que plus
    // rien n'est à l'antenne, la mise en veille de Windows reprend normalement.
    //   App Electron : powerSaveBlocker (electron/main.js). Navigateur : Screen Wake Lock.
    (function () {
      let state = null, lock = null, asking = false;
      function projecting() {
        if (isLive && livePointer) return true;
        if (typeof bspSubtitleAnyLive === 'function' && bspSubtitleAnyLive()) return true;
        if (typeof bspTimerAnyLive === 'function' && bspTimerAnyLive()) return true;
        const s = typeof bspSl !== 'undefined' ? bspSl.live : null;
        return !!s && (!!s.all || Object.values(s.by).some((v) => v !== 'blank' && v !== 'content'));
      }
      async function browserLock(on) {
        if (!navigator.wakeLock) return;
        if (!on) { if (lock) { const l = lock; lock = null; l.release().catch(() => {}); } return; }
        // Le navigateur relâche le verrou quand l'onglet est caché : on le redemande au retour.
        if (lock || asking || document.visibilityState !== 'visible') return;
        asking = true;
        try { lock = await navigator.wakeLock.request('screen'); lock.addEventListener('release', () => { lock = null; }); } catch (_) {}
        asking = false;
      }
      function check() {
        let on = false;
        try { on = projecting(); } catch (_) {}
        const app = window.bspDesktop;
        if (app && typeof app.setProjecting === 'function') { if (on !== state) app.setProjecting(on); }
        else browserLock(on);
        state = on;
      }
      window.bspKeepAwakeState = () => ({ projecting: state, browserLock: !!lock });
      setInterval(check, 1500);
      document.addEventListener('visibilitychange', check);
    })();
