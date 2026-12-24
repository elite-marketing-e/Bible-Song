    // ===== FENÊTRE SOUS-TITRES (complète subtitles.js) =====
    // L'éditeur de sous-titres s'ouvre dans une VRAIE fenêtre, à agrandir, réduire ou poser sur un
    // autre écran. Le code et les données restent ceux du panneau : seul l'affichage (le contenu du
    // pop-up #subtitleModal) est déplacé dans la fenêtre, puis remis en place à la fermeture. Rien à
    // synchroniser. Si la fenêtre est refusée (dock OBS), l'ancien pop-up prend le relais.
    (function () {
      const SIZE_KEY = 'bsp-sub-window-v1';
      let win = null, box = null, watch = 0, toastTimer = 0, sizeTimer = 0;
      const T = (k, d) => (typeof bspSubtitleT === 'function') ? bspSubtitleT(k, d) : d;
      const alive = () => !!(win && !win.closed && box);
      const modal = () => document.getElementById('subtitleModal');

      // Rend le contenu au panneau (fermeture de la fenêtre, quelle qu'en soit la cause).
      function restore() {
        clearInterval(watch); watch = 0;
        const w = win, m = modal(); win = null;
        if (box && m && box.ownerDocument !== document) m.appendChild(document.adoptNode(box));
        box = null;
        return w;
      }
      function saved() { try { return JSON.parse(localStorage.getItem(SIZE_KEY) || 'null'); } catch (_) { return null; } }
      function features() {
        const s = window.screen || {}, aw = s.availWidth || 1366, ah = s.availHeight || 768, r = saved() || {};
        const width = Math.max(720, Math.min(aw, r.w || Math.round(aw * 0.96))), height = Math.max(480, Math.min(ah, r.h || Math.round(ah * 0.94)));
        const left = Number.isFinite(r.x) ? r.x : Math.round((s.availLeft || 0) + (aw - width) / 2), top = Number.isFinite(r.y) ? r.y : Math.round((s.availTop || 0) + (ah - height) / 2);
        return `popup=yes,resizable=yes,width=${width},height=${height},left=${left},top=${top}`;
      }

      function open() {
        if (alive()) {
          try { win.focus(); } catch (_) {}
          if (window.bspDesktop && window.bspDesktop.showSubtitleWindow) window.bspDesktop.showSubtitleWindow();
          return true;
        }
        if (win) restore();
        const m = modal(); const content = m && m.querySelector('.modal-content');
        if (!content) return false;
        let w = null, d = null;
        try { w = window.open('about:blank', 'bsp_subtitles', features()); d = w && w.document; } catch (_) { d = null; }
        if (!w || !d || !d.body) { try { if (w) w.close(); } catch (_) {} return false; }
        win = w; box = content;
        d.documentElement.lang = document.documentElement.lang || 'fr';
        d.documentElement.className = document.documentElement.className;
        d.documentElement.style.cssText = document.documentElement.style.cssText;
        d.head.innerHTML = ''; d.body.innerHTML = '';
        d.title = T('subtitle_library_title', 'Sous-titres') + ' — EEAM_BibleSong Pro';
        const base = d.createElement('base'); base.href = document.baseURI; d.head.appendChild(base);
        // Mêmes styles que le panneau.
        document.querySelectorAll('link[rel="stylesheet"], style').forEach((n) => d.head.appendChild(d.importNode(n, true)));
        d.body.className = document.body.className; d.body.classList.add('bsp-sub-window-body');
        d.body.style.cssText = document.body.style.cssText;
        const root = d.createElement('div'); root.id = 'subtitleModal'; root.className = 'bsp-sub-window';
        root.appendChild(d.adoptNode(content)); d.body.appendChild(root);
        // Boutons du haut (onclick="…") : ils cherchent leurs fonctions dans CETTE fenêtre.
        ['bspAddSubtitle', 'bspSubtitlesExportPreset', 'bspSubtitlesImportPreset'].forEach((f) => { w[f] = (...a) => window[f](...a); });
        w.closeModal = () => w.close();
        w.bspCloudOpenShared = (...a) => { try { window.focus(); } catch (_) {} bspCloudOpenShared(...a); }; // s'ouvre dans la fenêtre principale
        w.addEventListener('pagehide', () => { if (win === w) { restore(); setTimeout(() => { try { if (!w.closed) w.close(); } catch (_) {} }, 0); } });
        let raf = 0;
        w.addEventListener('resize', () => {
          w.cancelAnimationFrame(raf); raf = w.requestAnimationFrame(refit);
          clearTimeout(sizeTimer); sizeTimer = setTimeout(remember, 400);
        });
        watch = setInterval(() => { if (!win || win.closed) restore(); else remember(); }, 1500);
        // La police des modèles doit être prête dans cette fenêtre avant de juger de l'aperçu.
        if (d.fonts && d.fonts.ready) d.fonts.ready.then(() => { if (win === w) refit(); }).catch(() => {});
        w.addEventListener('load', refit); setTimeout(refit, 300);
        try { w.focus(); } catch (_) {}
        return true;
      }
      function refit() { if (alive() && typeof bspSubtitleEditorRefit === 'function') { try { bspSubtitleEditorRefit(); } catch (_) {} } }
      function remember() {
        if (!alive() || win.document.hidden) return;
        try { localStorage.setItem(SIZE_KEY, JSON.stringify({ w: win.outerWidth, h: win.outerHeight, x: win.screenX, y: win.screenY })); } catch (_) {}
      }

      function toast(msg) {
        if (!alive()) return false;
        const d = win.document; let el = d.getElementById('bsp-sub-toast');
        if (!el) { el = d.createElement('div'); el.id = 'bsp-sub-toast'; el.setAttribute('role', 'status'); d.body.appendChild(el); }
        el.textContent = msg; el.classList.add('show');
        clearTimeout(toastTimer); toastTimer = setTimeout(() => el.classList.remove('show'), 3000);
        return true;
      }
      function confirmBox(title, msg, yes, done) {
        if (!alive()) return false;
        const d = win.document, old = d.getElementById('bsp-sub-confirm'); if (old) old.remove();
        const back = d.activeElement;
        const o = d.createElement('div'); o.id = 'bsp-sub-confirm';
        const c = d.createElement('div'); c.className = 'cbox'; c.setAttribute('role', 'alertdialog'); c.setAttribute('aria-modal', 'true'); c.setAttribute('aria-label', title);
        const h = d.createElement('h3'), p = d.createElement('p'), r = d.createElement('div'), no = d.createElement('button'), ok = d.createElement('button');
        h.textContent = title; p.textContent = msg; r.className = 'crow';
        no.type = ok.type = 'button'; no.className = 'bsp-st-btn'; ok.className = 'bsp-st-btn danger';
        no.textContent = T('subtitle_confirm_no', 'Annuler'); ok.textContent = T('subtitle_confirm_yes', yes);
        const end = (go) => { o.remove(); if (back && back.isConnected) back.focus(); if (go) done(); };
        no.onclick = () => end(false); ok.onclick = () => end(true);
        o.onclick = (e) => { if (e.target === o) end(false); };
        o.onkeydown = (e) => {
          if (e.key === 'Escape') { e.preventDefault(); end(false); }
          if (e.key === 'Tab') { e.preventDefault(); (d.activeElement === no ? ok : no).focus(); }
        };
        r.appendChild(no); r.appendChild(ok); c.appendChild(h); c.appendChild(p); c.appendChild(r); o.appendChild(c); d.body.appendChild(o);
        no.focus();
        return true;
      }

      // Le panneau se recharge ou se ferme : la fenêtre (qui n'a pas de code à elle) se ferme avec lui.
      window.addEventListener('pagehide', () => { const w = win; win = null; clearInterval(watch); try { if (w && !w.closed) w.close(); } catch (_) {} });

      window.bspSubWindow = {
        open, toast, confirm: confirmBox,
        doc: () => alive() ? win.document : null,
        win: () => alive() ? win : null,
        close: () => { if (alive()) win.close(); }
      };
    })();
