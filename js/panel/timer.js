    // ===== MINUTEUR — panneau =====
    // Compte à rebours, heure cible, chrono ou heure, avec un design PAR écran (S.screens[sortie]).
    // Le panneau garde les réglages (S), la marche (C) et les écrans en direct (live), et envoie
    // toujours l'état complet (message TIMER). Les écrans comptent ensuite tout seuls.
    //
    // Un minuteur à fond plein remplace le chant, le verset, la diapo ou le sous-titre de l'écran, et
    // l'inverse. À fond transparent, il se pose sur le contenu et y reste.
    (function () {
      const E = bspTimerEngine, KEY = 'bsp-timer-v1', SESSION = 'bsp-timer-live', SIZE = 'bsp-timer-window-v1', FADE = 450;
      const L = (fr, en) => (typeof currentLanguage !== 'undefined' && currentLanguage !== 'fr' ? en : fr);
      const now = () => bspSlidesNow();
      const copy = (o) => JSON.parse(JSON.stringify(o));
      const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
      const { MODELS, ENDS, STY, FAM, PARTY, WEIGHT, STY_IN, POS, W, H, clock, p2, cl } = E;

      // ── Réglages (gardés d'une fois à l'autre) ──
      let S = { ...E.baseConfig(), label: L('Le culte commence dans', 'The service starts in'), text: L('Bienvenue à tous', 'Welcome everyone'), screens: {} };
      try {
        const o = JSON.parse(localStorage.getItem(KEY) || 'null');
        if (o) S = { ...E.normConfig(o), screens: normScreens(o.screens) };
      } catch (_) {}
      function normScreens(o) { const r = {}; Object.keys(o && typeof o === 'object' ? o : {}).forEach((id) => { r[id] = E.normDesign(o[id]); }); return r; }

      const idle = () => ({ total: S.dur * 1000, rem: S.dur * 1000, at: now(), run: false, start: S.dur, pause: 0, ended: null, text: null, out: null, auto: false, party: null, pout: null });
      let C = idle(), live = {}, entryId = null;
      // sessionStorage : survit au rechargement du panneau (Ctrl+R), pas à la fermeture de l'app.
      try {
        const o = JSON.parse(sessionStorage.getItem(SESSION) || 'null');
        if (o && o.C) { C = { ...C, ...o.C }; live = o.live || {}; entryId = o.entryId || null; }
      } catch (_) {}
      const saveSession = () => { try { sessionStorage.setItem(SESSION, JSON.stringify({ C, live, entryId })); } catch (_) {} };
      let saveT = 0;
      const save = () => { clearTimeout(saveT); saveT = setTimeout(() => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (_) {} }, 250); };

      // ── Écrans ──
      const outputs = () => (typeof bspSubtitleOutputList === 'function' ? bspSubtitleOutputList() : [['obs', 'Live']]);
      const nameOf = (id) => (outputs().find((o) => o[0] === id) || [id, id])[1];
      const design = (id) => S.screens[id] || (S.screens[id] = E.normDesign(S.screens.obs ? copy(S.screens.obs) : null));
      const full = (id) => design(id).bg.type !== 'none';
      const screenStopped = (id) => typeof bspScreensIsBlanked === 'function' && bspScreensIsBlanked(id);
      const contentLive = () => typeof isLive !== 'undefined' && !!(isLive && livePointer);
      const liveIds = () => outputs().map((o) => o[0]).filter((id) => live[id]);
      const everyLive = () => outputs().every(([id]) => live[id] || screenStopped(id)) && liveIds().length > 0;
      let sel = 'obs', tab = 'temps';

      // ── Diffusion : toujours l'état complet ──
      const cfg = () => { const { screens, ...o } = S; o.tz = new Date().getTimezoneOffset(); return o; };
      const urlOf = (ref) => (ref && typeof bspResolveMediaRef === 'function' && bspResolveMediaRef(ref)) || '';
      let sent = {}, pushT = 0;
      function broadcast(fade, everything) {
        clearTimeout(pushT); pushT = 0;
        const on = {}, imgs = {};
        // Une image pèse lourd : elle part une fois, puis à chaque écran qui (re)vient (replay).
        liveIds().forEach((id) => {
          const d = design(id), ref = d.bg.type === 'image' ? d.bg.src : ''; on[id] = d;
          if (ref && (everything || !sent[ref])) { const u = urlOf(ref); if (u) { imgs[ref] = u; sent[ref] = true; } }
        });
        broadcastMessage({ type: 'TIMER', proto: 1, sender: 'control', ts: Date.now(), seq: nextSeq(), cfg: cfg(), run: C, on, imgs, fade: fade == null ? FADE : fade });
      }
      const push = () => { if (!pushT && liveIds().length) pushT = setTimeout(() => broadcast(), 90); };
      const refreshSetlist = () => { if (typeof sidebarTab !== 'undefined' && sidebarTab === 'schedule' && typeof renderSongs === 'function') renderSongs(); };
      function changed(fade) { saveSession(); broadcast(fade); ui(); button(); phone(); refreshSetlist(); }
      const edited = () => { save(); push(); };

      function project(ids) {
        const list = ids.filter((id) => { if (!screenStopped(id)) return true; if (ids.length > 1) return false; delete bspScreensBlanked[id]; if (typeof bspScreensRenderChips === 'function') bspScreensRenderChips(); return true; });
        if (!list.length) return;
        list.forEach((id) => { live[id] = true; });
        changed(); // il part d'abord : il couvre l'écran pendant que l'ancien contenu sort
        const all = outputs().every(([id]) => live[id] || screenStopped(id));
        if (all && outputs().every(([id]) => screenStopped(id) || full(id))) {
          if (typeof bspSlidesClear === 'function') bspSlidesClear();
          if (contentLive()) clearOutput({ keepSlides: true, fade: true, transitionDuration: FADE / 1000 });
          if (typeof bspSubtitleHideAll === 'function') bspSubtitleHideAll({ silent: true });
          return;
        }
        // Le chant continue ailleurs : ici, « Arrêter » laissera l'écran vide, comme pour une diapo.
        setTimeout(() => list.forEach((id) => { if (live[id] && full(id)) under(id); }), FADE + 80);
      }
      function under(id) {
        if (typeof bspSubtitleLiveByOutput !== 'undefined' && bspSubtitleLiveByOutput[id]) { delete bspSubtitleLiveByOutput[id]; bspSubtitleBroadcast('hide', null, id); bspSubtitleRefreshLiveUi(); }
        if (typeof bspSlidesBlank === 'function') bspSlidesBlank(id);
      }
      function stop(ids) { let n = 0; ids.forEach((id) => { if (live[id]) { delete live[id]; n++; } }); if (n) changed(); return n > 0; }
      const covering = () => Object.keys(live).filter(full);

      // ── Marche ──
      const down = () => E.isDown(S), left = () => E.leftOf(C, now()), up = () => { const t = now(); return C.run ? t - C.at + C.rem : C.rem; };
      const textOn = () => C.text != null && C.out == null, partyOn = () => C.party != null && C.pout == null;
      const setTime = (ms, run) => { C.rem = Math.max(0, ms); C.at = now(); C.run = run; C.start = Math.ceil(ms / 1000); C.pause = 0; C.ended = null; };
      const hideText = () => { if (textOn()) C.out = now(); }, stopParty = () => { if (partyOn()) C.pout = now(); };
      const startParty = () => { C.party = now(); C.pout = null; };
      function toTarget() { const [h, m] = S.cible.split(':').map(Number), d = new Date(now()); d.setHours(h, m, 0, 0); let ms = d - now(); if (ms <= 0) { d.setDate(d.getDate() + 1); ms = d - now(); } return ms; }
      function load(run) {
        trial = null; C = { ...C }; hideText(); stopParty();
        if (S.mode === 'cible') {
          if (!S.cible) { const d = new Date(now() + 9e5); S.cible = p2(d.getHours()) + ':' + p2(d.getMinutes()); }
          const ms = toTarget(); C.total = ms; setTime(ms, true);
        } else if (S.mode === 'rebours') { C.total = S.dur * 1000; setTime(C.total, run); } else setTime(0, S.mode === 'chrono' && run);
        save(); changed();
      }
      const act = {
        go() {
          tick(); trial = null; const t = now(); C = { ...C };
          if (S.mode === 'chrono') { C.rem = up(); C.at = t; C.run = !C.run; }
          else if (C.run) { C.rem = S.over ? left() : Math.max(0, left()); C.run = false; C.pause = t; }
          else if (C.rem <= 0 && !S.over) return load(true);
          else { C.at = t; C.run = true; C.start = Math.ceil(C.rem / 1000); }
          changed();
        },
        reset() { load(C.run || C.ended != null); },
        more() { tick(); trial = null; C = { ...C }; if (S.mode === 'chrono') setTime(up() + 60000, C.run); else { const r = Math.max(0, left()) + 60000, was = C.ended != null; C.total = Math.max(C.total, r); setTime(r, was || C.run); hideText(); stopParty(); } changed(); },
        less() { tick(); trial = null; C = { ...C }; if (S.mode === 'chrono') setTime(Math.max(0, up() - 60000), C.run); else setTime(Math.max(1000, left() - 60000), C.run); changed(); },
        txt() { tick(); trial = null; C = { ...C }; if (textOn()) hideText(); else { C.text = now(); C.out = null; C.auto = false; } changed(); },
        fete() { tick(); trial = null; C = { ...C }; if (partyOn()) stopParty(); else startParty(); changed(); },
        all() { if (everyLive()) stop(Object.keys(live)); else project(outputs().map((o) => o[0])); }
      };
      const allowed = (k) => !(['go', 'less', 'more', 'reset'].includes(k) && (S.mode === 'heure' || S.mode === 'cible'));
      /** Ce qui arrive tout seul (0:00, fin du texte) : les écrans l'ont déjà calculé, on suit. */
      function tick() {
        const c = E.settle(S, C, now());
        if (c !== C) { C = c; saveSession(); ui(); phone(); button(); }
      }
      setInterval(tick, 400);

      // ── Essais : visibles dans l'aperçu seulement, jamais sur un vrai écran ──
      let trial = null; // { C } = fin en 5 s · { id, text } · { id, party }
      const TRY_TEXT = 6500, TRY_PARTY = 9000;
      const tryText = () => { trial = { id: sel, text: now(), party: null }; };
      const tryParty = () => { const t = trial && trial.id === sel && trial.party; trial = { id: sel, text: null, party: t || now(), until: now() + TRY_PARTY }; };
      const tryEnd = () => { trial = { C: { ...idle(), total: Math.max(S.dur * 1000, 30000), rem: 5900, start: 6, run: true }, until: now() + 16000 }; };
      function previewLine(id, t) {
        const real = E.timeline(S, C);
        if (!trial) return real;
        if (trial.until && t > trial.until + 1200) { trial = null; ui(); return real; }
        if (trial.C) { trial.C = E.settle(S, trial.C, t); return E.timeline(S, trial.C); }
        if (trial.text && t > trial.text + TRY_TEXT + 950) { trial = null; ui(); return real; }
        if (trial.id !== id) return real;
        return {
          state: real.state,
          end: (x) => trial && trial.text ? E.endAt(trial.text, x > trial.text + TRY_TEXT ? trial.text + TRY_TEXT : null, x) : real.end(x),
          party: (x) => trial && trial.party ? E.partyAt(trial.party, x > trial.until ? trial.until : null, x) : real.party(x)
        };
      }

      // ── Points d'entrée appelés par le reste du panneau ──
      window.bspTimerReplay = () => { broadcast(0, true); };
      window.bspTimerAnyLive = () => liveIds().length > 0;
      /** « Effacer » : renvoie true si un minuteur a été retiré. */
      window.bspTimerClear = () => stop(Object.keys(live));
      window.bspTimerOnContent = (sameItem, navigation) => { if (sameItem && navigation) return; stop(covering()); };
      /** Une diapo ou un sous-titre arrive sur un écran ('all' = tous). */
      window.bspTimerOnOther = (target) => { stop(covering().filter((id) => target === 'all' || id === target)); };
      window.bspTimerOnScreenStop = (id, stopped) => { if (stopped) stop([id]); else ui(); };
      window.bspTimerPhoneState = () => ({
        S: { mode: S.mode, over: S.over, sec: S.sec, h12: S.h12, tz: new Date().getTimezoneOffset() }, C: { rem: C.rem, at: C.at, run: C.run },
        fixed: !allowed('go'), text: textOn(), party: partyOn(), live: liveIds().length, every: everyLive()
      });
      window.bspTimerPhoneAction = (k) => { if (act[k] && allowed(k)) act[k](); };
      function phone() {
        // Réponse immédiate au téléphone ; la grande synchro (setlist…) suit à son rythme.
        if (typeof bspPhoneReply === 'function') bspPhoneReply({ type: 'PHONE_TIMER_STATE', ts: now(), timer: window.bspTimerPhoneState() });
        if (typeof bspPhoneScheduleSyncBroadcast === 'function') bspPhoneScheduleSyncBroadcast();
      }
      window.bspTimerExport = () => copy(S);
      window.bspTimerImport = (o) => { if (!o || typeof o !== 'object') return false; S = { ...E.normConfig(o), screens: normScreens(o.screens) }; sent = {}; entryId = null; load(false); side(); return true; };

      // ── Setlist ── Une entrée garde une copie complète : temps, textes, fête, design de chaque écran.
      const isTimer = (e) => !!(e && e._metaKind === 'timer');
      const what = (v) => ({ rebours: L('Compte à rebours, ', 'Countdown, ') + clock(v.dur), cible: L('Jusqu’à ', 'Until ') + v.cible, chrono: L('Chrono', 'Stopwatch'), heure: L('Heure', 'Clock') })[v.mode];
      const titleOf = () => (S.label || '').trim().split('\n')[0] || ({ rebours: L('Minuteur', 'Timer'), cible: L('Minuteur', 'Timer'), chrono: L('Chrono', 'Stopwatch'), heure: L('Heure', 'Clock') })[S.mode];
      function snapshot() { const { screens, ...o } = S; const r = copy(o); r.screens = {}; r.on = liveIds(); outputs().forEach(([id]) => { r.screens[id] = copy(design(id)); }); return r; }
      const keepSetlist = () => { if (typeof saveState === 'function') saveState(); if (typeof saveToStorageDebounced === 'function') saveToStorageDebounced(); refreshSetlist(); phone(); };
      function addToSetlist() {
        if (!Array.isArray(schedule)) return;
        const e = { _metaKind: 'timer', id: 'stm_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6), title: titleOf(), data: snapshot() };
        schedule.push(e); entryId = e.id; saveSession(); keepSetlist();
        tab = 'setlist'; side(); ui(); say(L('Ajouté à la setlist', 'Added to the setlist'));
      }
      function updateEntry(e) { e.data = snapshot(); e.title = titleOf(); keepSetlist(); side(); say(L('Setlist mise à jour', 'Setlist updated')); }
      function launch(e) {
        if (!isTimer(e) || !e.data) return;
        const v = E.normConfig(e.data), keep = S.screens;
        S = { ...v, screens: { ...keep, ...normScreens(e.data.screens) } };
        // Écran absent de cette setlist (autre PC) : il prend le design du Live de l'entrée.
        outputs().forEach(([id]) => { if (e.data.screens && !e.data.screens[id] && e.data.screens.obs) S.screens[id] = E.normDesign(e.data.screens.obs); });
        entryId = e.id; load(true); side();
        const saved = (Array.isArray(e.data.on) ? e.data.on : []).filter((id) => outputs().some((o) => o[0] === id)), ids = saved.length ? saved : outputs().map((o) => o[0]);
        Object.keys(live).forEach((id) => { if (!ids.includes(id)) delete live[id]; });
        project(ids);
      }
      window.bspTimerLaunch = launch;
      window.bspBuildSetlistTimerRow = function (div, s, i, listEl) {
        const on = entryId === s.id && liveIds().length > 0, mk = (cls, txt) => { const x = document.createElement('div'); x.className = cls; x.textContent = txt; return x; };
        div.className = 'song-item bsp-ssl-row bsp-stm-row' + (on ? ' is-live' : ''); div.dataset.index = String(i);
        const ic = document.createElement('span'); ic.className = 'bsp-stm-ic'; ic.innerHTML = ICON;
        const main = mk('bsp-ssl-main', ''), top = mk('bsp-ssl-top', ''), k = document.createElement('span');
        k.className = on ? 'bsp-ssl-live' : 'bsp-ssl-kind'; k.textContent = on ? 'LIVE' : L('Minuteur', 'Timer'); top.append(k);
        const nm = mk('bsp-ssl-name', s.title || L('Minuteur', 'Timer')); nm.title = s.title || '';
        main.append(top, nm, mk('bsp-ssl-sub', s.data ? what(E.normConfig(s.data)) : ''));
        const tools = mk('bsp-ssl-tools', ''), grab = document.createElement('span'), del = document.createElement('span');
        if (on) { const x = document.createElement('button'); x.type = 'button'; x.className = 'bsp-stm-stop'; x.textContent = L('Arrêter', 'Stop'); x.onclick = (ev) => { ev.stopPropagation(); stop(Object.keys(live)); }; tools.append(x); }
        grab.className = 'drag-handle'; grab.textContent = '☰'; del.textContent = '✕'; del.style.cursor = 'pointer'; del.title = L('Retirer de la setlist', 'Remove from setlist');
        del.onclick = (ev) => { if (typeof removeFromSet === 'function') removeFromSet(i, ev); };
        tools.append(grab, del); div.append(ic, main, tools);
        div.title = on ? L('En direct : cliquer pour régler', 'Live: click to adjust') : L('Cliquer pour lancer', 'Click to start');
        // Déjà en direct : un second clic ne relance jamais le décompte, il ouvre la fenêtre.
        div.onclick = () => { if (entryId === s.id && liveIds().length) open(); else launch(s); };
        div.draggable = true;
        div.addEventListener('dragstart', () => { dragIndex = i; div.classList.add('dragging'); });
        div.addEventListener('dragend', () => { dragIndex = null; div.classList.remove('dragging'); if (listEl) [...listEl.children].forEach((c) => c.classList.remove('drop-target')); });
        div.addEventListener('dragover', (ev) => { ev.preventDefault(); div.classList.add('drop-target'); });
        div.addEventListener('dragleave', () => div.classList.remove('drop-target'));
        div.addEventListener('drop', (ev) => {
          ev.preventDefault(); div.classList.remove('drop-target');
          if (dragIndex == null || dragIndex === i) return;
          schedule.splice(i, 0, schedule.splice(dragIndex, 1)[0]); saveState(); saveToStorageDebounced(); renderSongs();
        });
      };

      // ── Fenêtre ── Une vraie fenêtre ; si elle est refusée (dock OBS), un cadre dans le panneau.
      const ICON = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="14" r="8"/><path d="M12 14V9.5M9 2h6M18.5 6.5 20 5"/></svg>';
      let win = null, doc = null, frameEl = null, poll = 0, sizeT = 0, sayT = 0, rafId = 0;
      const $ = (id) => doc.getElementById(id);
      const alive = () => !!(win && !win.closed && doc && doc.body);
      function features() {
        const s = window.screen || {}, aw = s.availWidth || 1366, ah = s.availHeight || 768; let r = {};
        try { r = JSON.parse(localStorage.getItem(SIZE) || '{}') || {}; } catch (_) {}
        const w = Math.max(720, Math.min(aw, r.w || Math.round(aw * 0.94))), h = Math.max(480, Math.min(ah, r.h || Math.round(ah * 0.92)));
        return `popup=yes,resizable=yes,width=${w},height=${h},left=${Number.isFinite(r.x) ? r.x : Math.round((s.availLeft || 0) + (aw - w) / 2)},top=${Number.isFinite(r.y) ? r.y : Math.round((s.availTop || 0) + (ah - h) / 2)}`;
      }
      function open() {
        if (alive()) { try { win.focus(); } catch (_) {} if (!frameEl && window.bspDesktop && window.bspDesktop.showTimerWindow) window.bspDesktop.showTimerWindow(); return; }
        let w = null, d = null;
        try { w = window.open('about:blank', 'bsp_timer', features()); d = w && w.document; } catch (_) { d = null; }
        if (!w || !d || !d.body) {
          try { if (w) w.close(); } catch (_) {}
          frameEl = document.createElement('div'); frameEl.id = 'bsp-timer-overlay';
          const f = document.createElement('iframe'); f.title = L('Minuteur', 'Timer'); frameEl.append(f); document.body.append(frameEl);
          w = f.contentWindow; d = f.contentDocument;
        }
        win = w; doc = d; mount();
        if (!frameEl) {
          w.addEventListener('resize', () => { clearTimeout(sizeT); sizeT = setTimeout(remember, 400); });
          w.addEventListener('pagehide', () => { if (win === w) { close(); } });
          poll = setInterval(() => { if (!win || win.closed) close(); else remember(); }, 1500);
          try { w.focus(); } catch (_) {}
        }
      }
      function remember() { if (alive() && !frameEl && !doc.hidden) try { localStorage.setItem(SIZE, JSON.stringify({ w: win.outerWidth, h: win.outerHeight, x: win.screenX, y: win.screenY })); } catch (_) {} }
      function close() {
        const w = win; clearInterval(poll); win = null; doc = null; trial = null;
        if (frameEl) { frameEl.remove(); frameEl = null; } else setTimeout(() => { try { if (w && !w.closed) w.close(); } catch (_) {} }, 0);
      }
      window.addEventListener('pagehide', () => { if (win && !frameEl) try { win.close(); } catch (_) {} });
      window.bspTimerOpen = open;
      function say(msg) {
        if (!alive()) { if (typeof showToast === 'function') showToast(msg); return; }
        const el = $('say'); el.textContent = msg; el.classList.add('show'); clearTimeout(sayT); sayT = setTimeout(() => { if (alive()) $('say').classList.remove('show'); }, 2600);
      }

      function mount() {
        const d = doc; d.documentElement.lang = L('fr', 'en'); d.head.innerHTML = ''; d.title = L('Minuteur', 'Timer') + ' — EEAM_BibleSong Pro';
        const base = d.createElement('base'); base.href = document.baseURI; d.head.append(base);
        const css = d.createElement('link'); css.rel = 'stylesheet'; css.href = 'css/panel/33-timer-window.css'; d.head.append(css);
        d.body.innerHTML = `
<div class="app">
<header><h1>${L('Minuteur', 'Timer')}</h1><span class="grow"></span><button id="add">${L('Ajouter à la setlist', 'Add to setlist')}</button>${frameEl ? `<button id="shut">${L('Fermer', 'Close')}</button>` : ''}</header>
<main>
<div class="stage"><div><canvas id="big" role="img" aria-label="${L('Aperçu de l’écran choisi', 'Preview of the selected screen')}"></canvas><span id="trial" hidden></span></div></div>
<div class="bar"><div class="grp"><button id="go"></button><button id="less">−1 min</button><button id="more">+1 min</button><button id="reset">${L('Recommencer', 'Restart')}</button></div><button id="all"></button><div class="grp"><button id="txt">${L('Texte de fin', 'End text')}</button><button id="fete">${L('Fête', 'Party')}</button></div></div>
<div class="screens" id="screens"></div>
</main>
<aside><div class="tabs" role="tablist" id="tabs"></div><div id="side" role="tabpanel"></div></aside>
</div><div id="say" role="status"></div>`;
        Object.keys(act).forEach((k) => { $(k).onclick = () => { if (allowed(k)) act[k](); }; });
        $('add').onclick = addToSetlist; if (frameEl) $('shut').onclick = close;
        $('tabs').onclick = (e) => { const k = e.target.dataset.t; if (k) { tab = k; side(); $('side').scrollTop = 0; ui(); } };
        $('screens').onclick = (e) => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.l) { const id = b.dataset.l; if (live[id]) stop([id]); else project([id]); } else { sel = b.dataset.i; side(); ui(); } };
        $('side').addEventListener('click', onClick); $('side').addEventListener('change', onChange); $('side').addEventListener('input', onInput);
        E.loadFonts(document); E.loadFonts(d, document.baseURI);
        screensSig = ''; screens(); side(); ui();
        cancelAnimationFrame(rafId); const w = win; const loop = () => { if (win !== w || !alive()) return; try { frame(); } catch (err) { console.error('minuteur', err); } w.requestAnimationFrame(loop); }; loop();
      }

      // ── Interface ──
      let screensSig = '', thumbs = [];
      const TABS = () => ({ temps: L('Temps', 'Time'), design: 'Design', fin: L('Fin', 'End'), fete: L('Fête', 'Party'), setlist: 'Setlist' });
      function screens() {
        const o = outputs(), sig = JSON.stringify(o); if (sig === screensSig) return; screensSig = sig;
        if (!o.some((x) => x[0] === sel)) sel = 'obs';
        $('screens').innerHTML = o.map(([id, n]) => `<div class="scr" data-s="${esc(id)}"><button class="pick" data-i="${esc(id)}" aria-label="${esc(L('Régler l’écran ', 'Adjust screen ') + n)}"><canvas width="440" height="248"></canvas></button><div class="foot"><span title="${esc(n)}">${esc(n)}</span><button class="live" data-l="${esc(id)}"></button></div></div>`).join('');
        thumbs = [...$('screens').querySelectorAll('.scr')].map((b) => [b.dataset.s, b.querySelector('canvas')]);
      }
      function ui() {
        if (!alive()) return; screens();
        $('go').textContent = C.run ? 'Pause' : L('Démarrer', 'Start');
        ['go', 'less', 'more', 'reset'].forEach((k) => { $(k).disabled = !allowed(k); });
        $('txt').setAttribute('aria-pressed', textOn()); $('fete').setAttribute('aria-pressed', partyOn());
        const ev = everyLive(); $('all').textContent = ev ? L('Arrêter sur tous les écrans', 'Stop on all screens') : L('Diffuser sur tous les écrans', 'Show on all screens'); $('all').classList.toggle('on', ev);
        $('tabs').innerHTML = Object.entries(TABS()).map(([k, n]) => `<button role="tab" data-t="${k}" aria-selected="${k === tab}">${n}</button>`).join('');
        doc.querySelectorAll('.scr').forEach((b) => { const id = b.dataset.s, on = !!live[id], l = b.querySelector('.live'); b.classList.toggle('sel', id === sel); b.classList.toggle('off', !on); l.setAttribute('aria-pressed', on); l.textContent = on ? L('En live', 'Live') : L('Diffuser', 'Show'); });
        const tr = $('trial'); tr.hidden = !trial; tr.textContent = L('Essai : visible ici seulement', 'Trial: visible here only');
      }
      const button = () => { const on = liveIds().length > 0; ['btn-timer', 'nav-timer'].forEach((id) => { const b = document.getElementById(id); if (b) b.classList.toggle('bsp-timer-live', on); }); };

      // Noms anglais des modèles, animations et décorations (les noms français sont dans le moteur).
      const EN = { 'Anneau néon': 'Neon ring', Cartes: 'Cards', Rebond: 'Bounce', 'Halo 1': 'Glow 1', 'Halo 2': 'Glow 2', 'Halo 3': 'Glow 3', Chiffres: 'Digits', 'Deux-points': 'Colon', 'Éclat': 'Burst', 'Lettres qui tournent': 'Spinning letters', 'Rideau de lumière': 'Light curtain', 'Néon qui s’allume': 'Neon switch-on', Impact: 'Impact',
        'Titres animés (nouvelle vidéo)': 'Animated titles', Simples: 'Simple', 'Cadres et étiquettes': 'Frames and labels', 'Avec des traits': 'With lines', 'Contour qui se remplit': 'Outline that fills', 'Lumière et impact': 'Light and impact', 'Machine à écrire': 'Typewriter', 'Écho': 'Echo', 'Couleurs décalées': 'Color split', 'Étiquettes penchées': 'Tilted labels', Perspective: 'Perspective', 'Flash clair': 'Bright flash', Annonce: 'Announcement', 'Bloc glissant': 'Sliding block', 'Redressé': 'Straighten', 'Mot à mot': 'Word by word', 'Resserré': 'Tighten', 'Grand espace': 'Wide space', 'Décalé': 'Offset', 'Croisé': 'Crossed', 'Fin et gras': 'Thin and bold', 'Géant': 'Giant', 'Petit et grand': 'Small and big', Escalier: 'Staircase', Cartel: 'Plaque', 'Étiquette': 'Label', Bandeaux: 'Banners', 'Cadre tournant': 'Turning frame', 'Dans le carré': 'In the square', 'Légende': 'Caption', 'Entre deux filets': 'Between two lines', 'Haut et bas': 'Top and bottom', Tirets: 'Dashes', 'Lignes de côté': 'Side lines', 'Équerre': 'Corner', Reflet: 'Shine', 'Plein et vide': 'Solid and hollow', 'Lignes répétées': 'Repeated lines', 'Barre qui balaie': 'Sweeping bar', 'Empilé': 'Stacked', 'Bloc plein': 'Solid block', 'Fantômes': 'Ghosts',
        Feu: 'Fire', Guirlandes: 'Garlands', 'Dans l’air': 'In the air', Flammes: 'Flames', 'Contour de feu': 'Fire outline', 'Gerbes d’étincelles': 'Spark fountains', Braises: 'Embers', 'Feux d’artifice': 'Fireworks', 'Guirlande lumineuse': 'String lights', Fanions: 'Bunting', 'Ampoules autour': 'Bulbs around', 'Serpentins, confettis': 'Streamers, confetti', Ballons: 'Balloons', Lanternes: 'Lanterns', 'Pluie dorée': 'Golden rain' };
      const N = (fr) => L(fr === 'Titres animés (nouvelle vidéo)' ? 'Titres animés' : fr, EN[fr] || fr);
      const PN = { top: ['En haut', 'Top'], mid: ['Au milieu', 'Middle'], bot: ['En bas', 'Bottom'], left: ['à gauche', 'left'], center: ['au centre', 'center'], right: ['à droite', 'right'] };
      const opt = (o, v) => Object.entries(o).map(([k, n]) => `<option value="${esc(k)}"${k === String(v) ? ' selected' : ''}>${esc(n)}</option>`).join('');
      const fonts = (v) => opt(Object.fromEntries(Object.keys(WEIGHT).map((f) => [f, f])), v);
      const rg = (id, v, a, b, u = ' %') => `<span class="rg"><input type="range" id="${id}" min="${a}" max="${b}" value="${v}" data-u="${u}"><b>${v}${u}</b></span>`;
      const col = (id, n, v) => `<label>${n}<input type="color" id="${id}" value="${v}"></label>`, ck = (id, on, n) => `<label class="ck"><input type="checkbox" id="${id}"${on ? ' checked' : ''}>${n}</label>`;
      const seg = (key, list, v, cls = 'seg') => `<div class="${cls}">${list.map(([k, n]) => `<button data-set="${key}" data-v="${k}" aria-pressed="${String(k) === String(v)}">${n}</button>`).join('')}</div>`;
      const EX = () => [L('Bonne année ', 'Happy New Year ') + (new Date().getMonth() > 5 ? new Date().getFullYear() + 1 : new Date().getFullYear()), L('Joyeux Noël', 'Merry Christmas'), L('Bienvenue à tous', 'Welcome everyone')];
      const keys = () => { const a = E.lines(S.text), w = a[0] ? E.words(a[0]) : []; return `<option value="">${L('Automatique', 'Automatic')}${w.length ? ' : ' + esc(w[E.keyOf(w)]) : ''}</option>` + w.map((x, i) => `<option value="${i}"${S.key === i ? ' selected' : ''}>${esc(x)}</option>`).join(''); };
      const AL = () => [[-1, L('Gauche', 'Left')], [0, L('Centre', 'Center')], [1, L('Droite', 'Right')]];
      const who = () => `<p>${L('Réglages de l’écran', 'Settings for screen')} « ${esc(nameOf(sel))} ».</p>`;
      const VIEW = {
        temps: () => `
<section><h2>${L('Que montre le minuteur ?', 'What does the timer show?')}</h2>${seg('mode', [['rebours', L('Compte à rebours', 'Countdown')], ['cible', L('Jusqu’à une heure', 'Until a time')], ['chrono', L('Chrono', 'Stopwatch')], ['heure', L('Heure', 'Clock')]], S.mode, 'two')}
${S.mode === 'rebours' ? `<label class="f">${L('Durée', 'Duration')} <input type="text" id="time" value="${clock(S.dur)}" inputmode="numeric"></label>${seg('dur', [[60, '1 min'], [180, '3 min'], [300, '5 min'], [600, '10 min'], [900, '15 min']], S.dur)}` : ''}
${S.mode === 'cible' ? `<label class="f">${L('Heure cible', 'Target time')} <input type="time" id="cible" value="${esc(S.cible)}"></label><p>${L('Le compte à rebours se cale sur l’heure de ce PC.', 'The countdown follows this PC’s clock.')}</p>` : ''}
${S.mode === 'chrono' ? `<p>${L('Compte à partir de 0:00 jusqu’à ce que vous mettiez en pause.', 'Counts up from 0:00 until you pause it.')}</p>` : ''}
${S.mode === 'heure' ? `<p>${L('Heure de ce PC, fuseau', 'This PC’s time, zone')} ${esc(Intl.DateTimeFormat().resolvedOptions().timeZone)}.</p>${ck('sec', S.sec, L('Montrer les secondes', 'Show seconds'))}${ck('h12', S.h12, L('Format 12 heures', '12-hour format'))}` : ''}</section>
<section><h2>${L('Texte au-dessus', 'Text above')}</h2><input type="text" id="label" value="${esc(S.label)}" aria-label="${L('Texte au-dessus du minuteur', 'Text above the timer')}" placeholder="${L('Exemple : Le culte commence dans', 'Example: The service starts in')}"></section>
${down() ? `<section><h2>${L('Alerte de fin', 'End warning')}</h2>${ck('aon', S.alert.on, L('Changer les couleurs quand la fin approche', 'Change colors as the end approaches'))}${S.alert.on ? `<div class="sub"><label class="f">${L('1re couleur à', '1st color at')} <input type="text" id="aa" value="${clock(S.alert.a)}"></label><label class="f">${L('2e couleur à', '2nd color at')} <input type="text" id="ab" value="${clock(S.alert.b)}"></label><div class="cols">${col('ac1', L('1re couleur', '1st color'), S.alert.c1)}${col('ac2', L('2e couleur', '2nd color'), S.alert.c2)}</div></div>` : ''}</section>
<section><h2>${L('Après 0:00', 'After 0:00')}</h2>${ck('over', S.over, L('Compter le temps dépassé (+0:01, +0:02…)', 'Count overtime (+0:01, +0:02…)'))}<button id="test5">${L('Essayer la fin (5 secondes)', 'Try the ending (5 seconds)')}</button><p>${L('L’essai se joue dans cette fenêtre, pas sur les écrans.', 'The trial plays in this window, not on the screens.')}</p></section>` : ''}`,
        design: (d) => { const m = d.mods[d.model], M0 = MODELS[d.model], b = d.bg; return `
<section><h2>${L('Modèle', 'Style')}</h2><div class="mods">${Object.entries(MODELS).map(([k, v]) => `<button data-model="${k}" aria-pressed="${k === d.model}">${N(v.name)}</button>`).join('')}</div>${who()}<button id="allDesign">${L('Copier ce design sur tous les écrans', 'Copy this design to all screens')}</button></section>
<section><h2>${L('Position et taille', 'Position and size')}</h2><div class="f"><span>Position</span><div class="pos">${POS.map((p) => { const [v, h] = p.split('-'); return `<button data-pos="${p}" aria-pressed="${p === m.pos}" aria-label="${L(...PN[v])} ${L(...PN[h])}"></button>`; }).join('')}</div></div><label class="f">${L('Taille', 'Size')} ${rg('size', m.size, 15, 130)}</label></section>
<section><h2>${L('Police et couleurs', 'Font and colors')}</h2><label class="f">${L('Police', 'Font')} <select id="font">${fonts(m.font)}</select></label><div class="cols">${M0.colors.map((n, i) => d.model === 'ring' && i === 3 && !m.mono ? '' : col('c' + i, N(n), m.colors[i])).join('')}</div>${d.model === 'ring' ? ck('mono', m.mono, L('Couleur séparée pour les chiffres', 'Separate color for the digits')) : ''}${d.model === 'flip' ? ck('long', m.long, L('Heures, minutes et petites secondes', 'Hours, minutes and small seconds')) : ''}</section>
<section><h2>${L('Ombre portée', 'Drop shadow')}</h2>${ck('shon', m.sh.on, L('Ombre sous le modèle', 'Shadow under the style'))}${m.sh.on ? `<div class="cols">${col('shc', L('Couleur', 'Color'), m.sh.c)}</div><label class="f">Angle ${rg('shangle', m.sh.angle, 0, 360, '°')}</label><label class="f">Distance ${rg('shdist', m.sh.dist, 0, 150, ' px')}</label><label class="f">${L('Douceur', 'Softness')} ${rg('shsoft', m.sh.soft, 0, 100, ' px')}</label><label class="f">${L('Étendue', 'Spread')} ${rg('shspread', m.sh.spread, 0, 60, ' px')}</label>` : ''}</section>
<section><h2>${L('Texte au-dessus', 'Text above')}</h2>${ck('lon', d.lab.on, L('Montrer sur cet écran', 'Show on this screen'))}${d.lab.on ? `${seg('lal', AL(), d.lab.al)}<label class="f">${L('Taille', 'Size')} ${rg('lsize', d.lab.size, 50, 200)}</label><div class="cols">${col('lc', L('Couleur', 'Color'), d.lab.c)}</div>` : ''}</section>
<section><h2>${L('Fond', 'Background')}</h2>${seg('bg', [['none', 'Transparent'], ['color', L('Couleur', 'Color')], ['gradient', L('Dégradé', 'Gradient')], ['image', 'Image']], b.type)}${b.type === 'none' ? `<p>${L('Le minuteur se pose sur ce qui est déjà à l’écran (chant, verset…) et y reste. Le damier ne sera pas projeté.', 'The timer sits on top of what is on screen (song, verse…) and stays there. The checkerboard is not projected.')}</p>` : ''}${b.type === 'color' ? `<div class="cols">${col('b1', L('Couleur', 'Color'), b.c1)}</div>` : ''}${b.type === 'gradient' ? `<div class="cols">${col('b1', L('Début', 'Start'), b.c1)}${col('b2', L('Fin', 'End'), b.c2)}</div>${ck('radial', b.radial, L('Dégradé rond, depuis le centre', 'Round gradient, from the center'))}${b.radial ? '' : `<label class="f">Direction ${rg('angle', b.angle, 0, 360, '°')}</label>`}` : ''}${b.type === 'image' ? `<button id="pickImg">${b.src ? L('Changer l’image', 'Change image') : L('Choisir une image', 'Choose an image')}</button><input type="file" id="file" accept="image/*" hidden>${b.src ? `<p>${esc(b.name)}</p>` : ''}<label class="f">${L('Assombrir', 'Darken')} ${rg('dark', b.dark, 0, 85)}</label>` : ''}</section>`; },
        fin: (d) => { const e = d.end, G = (t, l) => `<h3>${t}</h3><div class="gal">${l.map(([k, n]) => `<button data-anim="${k}" aria-pressed="${k === e.anim}"><canvas width="220" height="124"></canvas>${esc(N(n))}</button>`).join('')}</div>`, by = (v) => v === 'lum' ? Object.entries(ENDS) : Object.entries(STY).filter((x) => x[1].f === v).map(([k, o]) => [k, o.n]); return `
<section><h2>${L('Texte de fin', 'End text')}</h2><textarea id="text" rows="2" aria-label="${L('Texte de fin', 'End text')}">${esc(S.text)}</textarea><div class="seg">${EX().map((t, i) => `<button data-ex="${i}">${t}</button>`).join('')}</div><label class="f">${L('Mot fort', 'Key word')} <select id="key">${keys()}</select></label><p>${L('Le mot fort est plus grand et prend la couleur 2. Écrivez la phrase sur la première ligne ; les lignes suivantes s’affichent en petit.', 'The key word is larger and uses color 2. Write the phrase on the first line; the next lines are shown small.')}</p>${ck('auto', S.autoText, L('Afficher tout seul à 0:00', 'Show automatically at 0:00'))}<label class="f">${L('Durée', 'Duration')} <select id="tdur">${opt({ 0: L('Reste affiché', 'Stays on'), 5: L('5 secondes', '5 seconds'), 10: L('10 secondes', '10 seconds'), 20: L('20 secondes', '20 seconds'), 60: '1 minute' }, S.textDur)}</select></label></section>
<section><h2>${L('Place et style', 'Place and style')}</h2>${who()}<div class="f"><span>${L('Place', 'Place')}</span>${seg('place', [['timer', L('Comme le minuteur', 'Like the timer')], ['full', L('Tout l’écran', 'Full screen')]], e.place)}</div><p>${L('« Comme le minuteur » : même endroit et même taille que le minuteur.', '“Like the timer”: same place and same size as the timer.')}</p><div class="f"><span>${L('Alignement', 'Alignment')}</span>${seg('eal', AL(), e.al)}</div><label class="f">${L('Police', 'Font')} <select id="efont">${fonts(e.font)}</select></label><label class="f">${L('Taille', 'Size')} ${rg('esize', e.size, 30, 300)}</label><div class="cols">${col('e1', L('Couleur 1', 'Color 1'), e.c1)}${col('e2', L('Couleur 2', 'Color 2'), e.c2)}</div>${ck('caps', e.caps, L('Tout en majuscules', 'All caps'))}</section>
<section><h2>${L('Animation du texte', 'Text animation')}</h2>${Object.entries(FAM).map(([k, n]) => G(N(n), by(k))).join('')}</section>`; },
        fete: (d) => `
<section><h2>${L('Décorations de l’écran', 'Decorations for screen')} « ${esc(nameOf(sel))} »</h2><p>${L('Chaque écran a ses propres décorations. Un clic les essaie ici ; le bouton « Fête » les lance sur les écrans.', 'Each screen has its own decorations. A click tries them here; the “Party” button starts them on the screens.')}</p>${Object.entries(PARTY).map(([t, o]) => `<h3>${N(t)}</h3><div class="two">${Object.entries(o).map(([k, n]) => `<button data-kind="${k}" aria-pressed="${!!d.kinds[k]}">${N(n)}</button>`).join('')}</div>`).join('')}<button id="allParty">${L('Copier cette fête sur tous les écrans', 'Copy this party to all screens')}</button></section>
<section><h2>${L('Où ?', 'Where?')}</h2>${ck('party', d.party, L('Montrer la fête sur cet écran', 'Show the party on this screen'))}${d.party ? `${seg('zone', [['timer', L('Autour du minuteur', 'Around the timer')], ['full', L('Tout l’écran', 'Full screen')]], d.zone)}${d.zone === 'timer' ? `<label class="f">${L('Étendue', 'Spread')} ${rg('amp', d.amp, 60, 180)}</label>` : ''}${ck('fest', d.festive, L('Couleurs de fête (sinon, celles du minuteur)', 'Party colors (otherwise the timer’s)'))}` : ''}</section>
<section><h2>${L('Quand ?', 'When?')}</h2>${ck('aparty', S.autoParty, L('Lancer toute seule à 0:00, sur tous les écrans', 'Start automatically at 0:00, on all screens'))}<p>${L('Le bouton « Fête » la lance aussi à tout moment.', 'The “Party” button also starts it at any time.')}</p></section>`,
        setlist: () => { const list = (Array.isArray(schedule) ? schedule : []).filter(isTimer); return `
<section><h2>${L('Minuteurs de la setlist', 'Timers in the setlist')}</h2>${list.length ? `<ul class="set">${list.map((x) => `<li><button data-play="${esc(x.id)}" aria-pressed="${x.id === entryId}">${esc(x.title)}<small>${esc(x.data ? what(E.normConfig(x.data)) : '')}</small></button>${x.id === entryId ? `<button data-up="${esc(x.id)}" class="upd">${L('Mettre à jour', 'Update')}</button>` : ''}<button data-del="${esc(x.id)}" aria-label="${L('Retirer', 'Remove')} ${esc(x.title)}">✕</button></li>`).join('')}</ul>` : `<p>${L('Aucun minuteur dans la setlist.', 'No timer in the setlist yet.')}</p>`}<p>${L('« Ajouter à la setlist » garde une copie complète : temps, textes, fête et design de chaque écran. Un clic lance le minuteur sur les écrans où il était en live au moment de l’ajout, ou sur tous.', '“Add to setlist” keeps a full copy: time, texts, party and the design of each screen. A click starts it on the screens where it was live when added, or on all of them.')}</p></section>`; }
      };
      let gal = [], galT = 0, galI = 0;
      function side() { if (!alive()) return; $('side').innerHTML = VIEW[tab](design(sel)); gal = [...$('side').querySelectorAll('[data-anim]')]; galT = now(); }

      function toAll(make, btn, msg) { const d = design(sel); outputs().forEach(([id]) => { if (id !== sel) S.screens[id] = E.normDesign(make(copy(d), design(id))); }); btn.textContent = msg; edited(); ui(); }
      function onClick(ev) {
        const t = ev.target.closest('button'); if (!t) return; const d = design(sel), q = t.dataset; let k = null;
        if (q.model) { d.model = q.model; k = `[data-model="${q.model}"]`; }
        else if (q.pos) { d.mods[d.model].pos = q.pos; k = `[data-pos="${q.pos}"]`; }
        else if (q.anim) { d.end.anim = q.anim; gal.forEach((b) => b.setAttribute('aria-pressed', b === t)); tryText(); edited(); ui(); return; }
        else if (q.kind) { if (d.kinds[q.kind]) delete d.kinds[q.kind]; else d.kinds[q.kind] = true; t.setAttribute('aria-pressed', !!d.kinds[q.kind]); tryParty(); edited(); ui(); return; }
        else if (q.ex) { S.text = EX()[q.ex]; S.key = ''; tryText(); edited(); side(); ui(); return; }
        else if (q.play) { const e = schedule.find((x) => isTimer(x) && x.id === q.play); if (e) launch(e); return; }
        else if (q.up) { const e = schedule.find((x) => isTimer(x) && x.id === q.up); if (e) updateEntry(e); return; }
        else if (q.del) { const i = schedule.findIndex((x) => isTimer(x) && x.id === q.del); if (i >= 0) { schedule.splice(i, 1); keepSetlist(); } side(); return; }
        else if (q.set) {
          const v = q.v; k = `[data-set="${q.set}"][data-v="${v}"]`;
          if (q.set === 'mode') { if (S.mode !== v) { S.mode = v; load(v !== 'rebours' && v !== 'chrono'); } }
          else if (q.set === 'dur') { S.dur = +v; load(C.run); }
          else ({ bg: () => { d.bg.type = v; }, lal: () => { d.lab.al = +v; }, eal: () => { d.end.al = +v; tryText(); }, place: () => { d.end.place = v; tryText(); }, zone: () => { d.zone = v; tryParty(); } })[q.set]();
        }
        else if (t.id === 'allParty') return toAll((c, o) => ({ ...o, kinds: c.kinds, zone: c.zone, amp: c.amp, festive: c.festive, party: c.party }), t, L('Copiée sur tous les écrans', 'Copied to all screens'));
        else if (t.id === 'allDesign') return toAll((c) => c, t, L('Copié sur tous les écrans', 'Copied to all screens'));
        else if (t.id === 'test5') { tryEnd(); ui(); return; }
        else if (t.id === 'pickImg') { $('file').click(); return; }
        edited(); side(); ui(); if (k) { const n = $('side').querySelector(k); if (n) n.focus({ preventScroll: true }); }
      }
      const parse = (v) => { const a = v.trim().split(/[:h]/).map(Number); if (!v.trim() || a.some((x) => !Number.isFinite(x) || x < 0)) return null; if (a.length === 1) a.push(0); return Math.min(86399, Math.round(a.reduce((x, y) => x * 60 + y, 0))); };
      function onChange(ev) {
        const t = ev.target, i = t.id;
        if (i === 'file') { if (t.files[0]) picture(t.files[0]); return; }
        if (i === 'cible') { if (t.value) { S.cible = t.value; load(true); } return; }
        if (!['time', 'aa', 'ab'].includes(i)) return;
        const v = parse(t.value); if (v == null || (i === 'time' && v < 1)) return side();
        if (i === 'time') { S.dur = v; load(C.run); } else { S.alert[i[1]] = v; if (S.alert.b > S.alert.a) S.alert.b = S.alert.a; edited(); }
        side();
      }
      function onInput(ev) {
        const t = ev.target, d = design(sel), m = d.mods[d.model], v = t.value, i = t.id, on = t.checked;
        if (t.type === 'range') t.nextElementSibling.textContent = v + t.dataset.u;
        const redo = (f) => () => { f(); side(); const n = $(i); if (n) n.focus({ preventScroll: true }); };
        const f = /^c\d$/.test(i) ? () => { m.colors[+i[1]] = v; } : ({
          size: () => { m.size = +v; }, font: () => { m.font = v; }, mono: redo(() => { m.mono = on; }), long: () => { m.long = on; },
          b1: () => { d.bg.c1 = v; }, b2: () => { d.bg.c2 = v; }, angle: () => { d.bg.angle = +v; }, dark: () => { d.bg.dark = +v; }, radial: redo(() => { d.bg.radial = on; }),
          text: () => { S.text = v; S.key = ''; $('key').innerHTML = keys(); }, key: () => { S.key = v === '' ? '' : +v; tryText(); ui(); }, caps: () => { d.end.caps = on; },
          label: () => { S.label = v; }, efont: () => { d.end.font = v; }, esize: () => { d.end.size = +v; }, e1: () => { d.end.c1 = v; }, e2: () => { d.end.c2 = v; },
          auto: () => { S.autoText = on; }, tdur: () => { S.textDur = +v; }, aparty: () => { S.autoParty = on; }, party: redo(() => { d.party = on; }), amp: () => { d.amp = +v; }, fest: () => { d.festive = on; },
          shon: redo(() => { m.sh.on = on; }), shc: () => { m.sh.c = v; }, shangle: () => { m.sh.angle = +v; }, shdist: () => { m.sh.dist = +v; }, shsoft: () => { m.sh.soft = +v; }, shspread: () => { m.sh.spread = +v; },
          lon: redo(() => { d.lab.on = on; }), lsize: () => { d.lab.size = +v; }, lc: () => { d.lab.c = v; },
          aon: redo(() => { S.alert.on = on; }), ac1: () => { S.alert.c1 = v; }, ac2: () => { S.alert.c2 = v; }, over: () => { S.over = on; }, sec: () => { S.sec = on; }, h12: () => { S.h12 = on; }
        })[i];
        if (f) { f(); edited(); }
      }
      /** Image de fond : réduite à la taille d'un écran, puis rangée dans la banque de médias. */
      async function picture(file) {
        const id = sel;
        try {
          const im = await createImageBitmap(file), k = Math.min(1, 1920 / Math.min(im.width, im.height * 16 / 9)), c = document.createElement('canvas');
          c.width = Math.round(im.width * k); c.height = Math.round(im.height * k); const g = c.getContext('2d'); g.fillStyle = '#000'; g.fillRect(0, 0, c.width, c.height); g.drawImage(im, 0, 0, c.width, c.height);
          const r = await bspMediaAdd({ name: file.name, type: 'image', dataUrl: c.toDataURL('image/jpeg', 0.88) });
          const b = design(id).bg; b.src = 'bank:' + r.id; b.name = file.name; b.type = 'image'; edited(); side();
        } catch (e) { console.warn('minuteur : image', e); say(L('Cette image ne s’ouvre pas. Essayez un fichier JPG ou PNG.', 'This image cannot be opened. Try a JPG or PNG file.')); }
      }

      // ── Boucle de la fenêtre ──
      let n = 0;
      function frame() {
        const t = now(), big = $('big'), dpr = Math.min(2, win.devicePixelRatio || 1), w = Math.min(1600, Math.round(big.clientWidth * dpr));
        if (w > 50 && Math.abs(big.width - w) > 2) { big.width = w; big.height = Math.round(w * 9 / 16); }
        const one = (cv, id, line) => { const d = design(id); if (d.bg.type === 'image' && d.bg.src && !E.picture(d.bg.src)) E.setPicture(d.bg.src, urlOf(d.bg.src)); E.drawScreen(cv, d, line, t, S); };
        const seen = trial; one(big, sel, previewLine(sel, t)); if (seen !== trial) ui();
        const c = E.settle(S, C, t); if (c !== C) tick();
        // Les vignettes montrent ce qui part vraiment vers chaque écran.
        if (thumbs.length) { const [id, cv] = thumbs[n++ % thumbs.length]; one(cv, id, E.timeline(S, C)); }
        for (let j = 0, tries = 0; j < 2 && gal.length && tries < gal.length; tries++) {
          const b = gal[galI++ % gal.length], cv = b.firstChild, r = b.getBoundingClientRect(); if (r.bottom < 0 || r.top > win.innerHeight) continue; j++;
          const g = cv.getContext('2d'), k = cv.width / W, e = { ...design(sel).end, size: 100 }, tt = (t - galT) / 1000 % 5, A = { x: W / 2, y: H / 2, w: W * 0.86, h: H * 0.7 }, z = tt > 4.2 ? STY_IN * (1 - E.eIO((tt - 4.2) / 0.7)) : tt, txt = S.text || L('Texte', 'Text');
          g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, cv.width, cv.height); g.setTransform(k, 0, 0, k, 0, 0);
          if (STY[b.dataset.anim]) E.styleText(g, b.dataset.anim, txt, e, z, A, S.key); else E.endText(g, txt, { ...e, anim: b.dataset.anim }, tt, k, A, S.key);
        }
      }

      // ── Démarrage ──
      const prevLang = window.refreshTranslatedRuntimeUi;
      function labels() { const b = document.getElementById('btn-timer'), v = document.getElementById('nav-timer'); if (b) { b.title = L('Minuteur', 'Timer'); b.setAttribute('aria-label', b.title); } if (v) v.textContent = L('Minuteur', 'Timer'); }
      if (typeof prevLang === 'function') window.refreshTranslatedRuntimeUi = function () { const v = prevLang.apply(this, arguments); labels(); if (alive()) mount(); return v; };
      labels(); button();
      let outSig = '';
      setInterval(() => { const s = JSON.stringify(outputs()); if (s !== outSig) { outSig = s; if (alive()) { ui(); side(); } } }, 1500);
      tick(); if (liveIds().length) setTimeout(() => broadcast(0, true), 600);
      window.bspTm = { get S() { return S; }, get C() { return C; }, get live() { return live; }, act, project, stop, launch, open, get doc() { return doc; } };
    })();
