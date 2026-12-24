    // ===== DIAPOS PPTX / PDF — affichage =====
    // Chargé par BSP_display.html (couche plein écran) ET par le panneau (aperçu, mêmes boîtes).
    //
    // Le panneau envoie toujours l'état COMPLET (message SLIDES) : { all, by:{sortie: …}, fade,
    // play, sound ('all' = partout, ou un écran), vol }. Chaque écran prend by[son id] s'il existe, sinon all :
    //   objet = une diapo · 'blank' = écran arrêté (vide) · null = contenu normal (chant, verset…).
    // Renvoyer deux fois le même état ne change donc rien : la reprise après coupure est sûre.

    /** Boîte aux proportions de la diapo : image + vidéos/sons à leur place. */
    function bspSlidesBuildBox(slide, img, urlOf) {
      const box = document.createElement('div');
      box.className = 'bsp-slide-box';
      box.style.cssText = 'position:absolute;inset:0;margin:auto;overflow:hidden;';
      img.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;display:block';
      img.alt = '';
      box.appendChild(img);
      (slide.media || []).forEach((m) => {
        if (!m.src) return;
        const el = document.createElement(m.kind === 'audio' ? 'audio' : 'video');
        el.dataset.media = m.key;
        el.preload = 'auto'; el.loop = !!m.loop; el.playsInline = true; el.muted = true;
        el.style.cssText = `position:absolute;left:${m.x}%;top:${m.y}%;width:${m.w}%;height:${m.h}%;object-fit:fill;opacity:0`;
        el.src = urlOf(m.src);
        box.appendChild(el);
      });
      return box;
    }

    // ── Horloge commune ── Le panneau dit « la vidéo était à 12,40 s à telle heure du serveur ».
    // Chaque écran connaît l'écart entre son heure et celle du serveur (mesuré ici) : tous visent
    // la même seconde, même sur un autre appareil dont l'heure est mal réglée.
    const bspSlidesClock = { offset: 0, ready: false, best: Infinity };
    const bspSlidesNow = () => Date.now() + bspSlidesClock.offset;
    (function () {
      if (!/^http/.test(location.protocol)) return;
      const ask = async () => {
        try {
          const a = performance.now(), wall = Date.now();
          const r = await (await fetch('/api/clock', { cache: 'no-store' })).json();
          const rtt = performance.now() - a;
          // On garde la mesure la plus rapide : c'est la plus juste.
          if (r.now && rtt < bspSlidesClock.best) { bspSlidesClock.best = rtt; bspSlidesClock.offset = r.now - (wall + rtt / 2); bspSlidesClock.ready = true; }
        } catch (_) {}
      };
      const round = async () => { bspSlidesClock.best = Infinity; for (let i = 0; i < 6; i++) { await ask(); await new Promise((ok) => setTimeout(ok, 120)); } };
      round(); setInterval(round, 5 * 60000);
    })();

    /** Recale une vidéo sur l'horloge commune : petit écart = vitesse à peine modifiée (inaudible),
     *  gros écart = saut. L'image et le son viennent du même fichier : ils ne se décalent jamais. */
    function bspSlidesAlign(el) {
      const s = el._bspSync; if (!s) return;
      const d = el.duration > 0 && isFinite(el.duration) ? el.duration : 0;
      let want = s.pos + (s.on ? Math.max(0, bspSlidesNow() - s.at) / 1000 : 0);
      if (d) want = el.loop ? want % d : Math.min(want, d);
      if (!s.on) {
        if (!el.paused) el.pause();
        el.playbackRate = 1;
        if (el.readyState >= 1 && Math.abs(el.currentTime - want) > 0.02) el.currentTime = want;
        return;
      }
      if (d && !el.loop && want >= d) { if (!el.paused) el.pause(); return; }
      if (el.paused) {
        const p = el.play();
        // Navigateur qui refuse le son sans clic : l'image joue, le son vient au premier clic.
        if (p && p.catch) p.catch((e) => { if (e && e.name === 'NotAllowedError' && !el.muted) { el._bspBlocked = true; el.muted = true; el.play().catch(() => {}); } });
      }
      if (el.readyState < 1 || el.seeking) return;
      let gap = el.currentTime - want;
      if (el.loop && d) { if (gap > d / 2) gap -= d; else if (gap < -d / 2) gap += d; }
      const now = performance.now();
      if (Math.abs(gap) > 0.3) {
        // Un saut prend un peu de temps : on laisse la vidéo repartir avant de juger à nouveau.
        if (now - (el._bspJump || 0) > 1200) { el._bspJump = now; el.playbackRate = 1; el.currentTime = want + (el._bspJumped ? 0.08 : 0); el._bspJumped = true; }
        return;
      }
      el.playbackRate = Math.abs(gap) < 0.012 ? 1 : 1 - Math.max(-0.12, Math.min(0.12, gap * 1.2));
    }
    const bspSlidesPlaying = new Set();
    setInterval(() => bspSlidesPlaying.forEach((el) => { if (el.isConnected && el.getAttribute('src')) bspSlidesAlign(el); else bspSlidesPlaying.delete(el); }), 200);

    /** Met les vidéos/sons d'une boîte dans l'état demandé. play = { clé: {on, pos, at, loop} }. */
    function bspSlidesSyncMedia(box, play, opts) {
      box.querySelectorAll('[data-media]').forEach((el) => {
        const st = (play && play[el.dataset.media]) || { on: false, pos: 0 };
        // Horloge pas encore mesurée : on compte depuis la réception du message.
        if (st.loop != null) el.loop = !!st.loop; // bouton « Boucle » : sans recharger la vidéo
        const same = el._bspSync && el._bspSync.raw === st.at + '|' + st.pos + '|' + st.on;
        if (!same) el._bspSync = { on: !!st.on, pos: Number(st.pos) || 0, at: st.at && bspSlidesClock.ready ? st.at : bspSlidesNow(), raw: st.at + '|' + st.pos + '|' + st.on };
        el.volume = Math.max(0, Math.min(1, opts.vol == null ? 1 : Number(opts.vol)));
        el.muted = !opts.sound || !!el._bspBlocked;
        // Avant le départ, on laisse l'image choisie dans PowerPoint ; ensuite, la vidéo.
        el.style.opacity = (st.on || st.pos > 0.05) ? '1' : '0';
        el.onloadedmetadata = () => bspSlidesAlign(el);
        bspSlidesPlaying.add(el);
        bspSlidesAlign(el);
      });
    }

    var bspSlidesMode, bspSlidesDisplay;
    (function () {
      let mode = null, lastSeq = 0, key = '', token = 0, layer = null, state = null;
      // Aperçus intégrés au panneau (dont le cadre « programme » caché) : toujours muets.
      const preview = /[?&](preview|embedded)=1/.test(location.search);
      const outputId = () => (typeof BSP_OUTPUT_ID !== 'undefined' ? BSP_OUTPUT_ID : 'obs');

      bspSlidesMode = () => mode;

      function root() {
        let r = document.getElementById('slides-layer');
        if (r) return r;
        const css = document.createElement('style');
        // Même principe que les sous-titres : on masque le contenu sans toucher à ses opacités.
        css.textContent = ['#display-container', '#bg-layer', '#bg-layer-crossfade', '#lt-bg-wrap', '#custom-lt-ref-box', '#custom-lt-version-bar', '#custom-lt-main-bar', '#sd-edge-svg']
          .map((s) => 'body.bsp-slides-on ' + s).join(',') + '{opacity:0 !important;transition:opacity .32s ease !important}';
        document.head.appendChild(css);
        r = document.createElement('div');
        r.id = 'slides-layer';
        r.style.cssText = 'position:fixed;inset:0;z-index:70;pointer-events:none;overflow:hidden';
        document.body.appendChild(r);
        return r;
      }
      function addresses(u) {
        const list = [];
        if (/^http/.test(location.protocol)) list.push(u);
        if (state && state.base) list.push(state.base + u);
        return list.length ? list : [u];
      }
      function loadImage(u) {
        return new Promise((resolve, reject) => {
          const list = addresses(u);
          const next = () => {
            const src = list.shift();
            if (!src) { reject(new Error('image')); return; }
            const img = new Image();
            img.onload = () => { const done = () => resolve({ img, prefix: src.slice(0, src.length - u.length) }); if (img.decode) img.decode().then(done, done); else done(); };
            img.onerror = next;
            img.src = src;
          };
          next();
        });
      }
      const windowVisible = (ms) => { if (typeof bspApplyWindowVisible === 'function') bspApplyWindowVisible(ms); };

      function dropLayer(old, ms) {
        if (!old) return;
        old.querySelectorAll('video,audio').forEach((v) => {
          // Le son part avec l'image, sans coupure sèche.
          const v0 = v.volume, t0 = performance.now();
          const iv = setInterval(() => { const k = ms ? (performance.now() - t0) / ms : 1; if (k >= 1) { clearInterval(iv); v.pause(); } else v.volume = v0 * (1 - k); }, 40);
        });
        setTimeout(() => {
          old.querySelectorAll('video,audio').forEach((v) => { v.pause(); v.removeAttribute('src'); v.load(); });
          old.remove();
        }, ms + 60);
      }
      // ── Son ── « Partout » : chaque appareil joue le son. Plusieurs fenêtres d'un même PC sortent
      // par les mêmes haut-parleurs : une seule le joue (sinon il serait doublé), et si elle se
      // ferme une autre prend le relais aussitôt. OBS et les appareils distants jouent le leur.
      let voice = false, giveBack = null, asked = false;
      function claimVoice(want) {
        if (!navigator.locks) { voice = want; return; } // appareil distant : un seul écran, il joue
        if (want && !asked) {
          asked = true;
          const quit = new AbortController();
          giveBack = () => { voice = false; asked = false; giveBack = null; quit.abort(); };
          navigator.locks.request('bsp-slides-voice', { signal: quit.signal }, () => new Promise((free) => {
            if (!asked) { free(); return; }
            voice = true;
            giveBack = () => { voice = false; asked = false; giveBack = null; free(); };
            media();
          })).catch(() => {});
        } else if (!want && asked && giveBack) giveBack();
      }
      function media() {
        const has = !!(layer && state && layer.querySelector('[data-media]'));
        const all = has && !preview && state.sound === 'all';
        claimVoice(all);
        if (has) bspSlidesSyncMedia(layer, state.play, { vol: state.vol, sound: !preview && (all ? voice : state.sound === outputId()) });
      }
      window.addEventListener('pointerdown', () => {
        if (!layer) return;
        layer.querySelectorAll('[data-media]').forEach((el) => { el._bspBlocked = false; });
        media();
      }, true);

      async function showSlide(slide, ms, tries) {
        const mine = ++token;
        let got;
        try { got = await loadImage(slide.img); }
        catch (_) {
          // Serveur occupé ou coupé un instant : on garde ce qui est affiché et on réessaie.
          if (mine === token && tries < 8) setTimeout(() => { if (mine === token) showSlide(slide, ms, tries + 1); }, 700);
          return;
        }
        if (mine !== token) return;
        const old = layer;
        const el = document.createElement('div');
        el.style.cssText = 'position:absolute;inset:0;background:#000';
        const box = bspSlidesBuildBox(slide, got.img, (u) => got.prefix + u);
        box.style.width = `min(100vw, calc(100vh * ${slide.ar}))`;
        box.style.height = `min(100vh, calc(100vw / ${slide.ar}))`;
        el.appendChild(box);
        root().appendChild(el);
        layer = el;
        if (ms) el.animate([{ opacity: 0 }, { opacity: 1 }], { duration: ms, easing: 'ease-in-out' });
        dropLayer(old, ms);
        windowVisible(Math.max(200, ms));
        media();
        // Le contenu dessous n'est masqué qu'une fois la diapo opaque : pas de creux noir.
        setTimeout(() => { if (mode === 'slide') document.body.classList.add('bsp-slides-on'); }, ms + 20);
        if (slide.next) loadImage(slide.next).catch(() => {});
      }

      function leave(next, ms) {
        token++; key = '';
        const old = layer; layer = null;
        claimVoice(false);
        root();
        document.body.classList.toggle('bsp-slides-on', next === 'blank');
        if (old) {
          if (ms) old.animate([{ opacity: 1 }, { opacity: 0 }], { duration: ms, easing: 'ease-in-out', fill: 'forwards' });
          dropLayer(old, ms);
        }
        windowVisible(Math.max(200, ms));
      }

      bspSlidesDisplay = function (d) {
        if (d.seq) { if (d.seq <= lastSeq) return; lastSeq = d.seq; }
        const id = outputId();
        const by = d.by || {};
        const want = Object.prototype.hasOwnProperty.call(by, id) ? by[id] : d.all;
        const ms = Math.max(0, Math.min(5000, Number(d.fade) || 0));
        const before = mode;
        state = d;
        if (want && typeof want === 'object') {
          mode = 'slide';
          if (key === want.key) { media(); return; }
          key = want.key;
          showSlide(want, ms, 0);
          return;
        }
        mode = want === 'blank' ? 'blank' : null;
        if (mode !== before) leave(mode, ms);
      };
    })();
