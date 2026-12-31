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
      box.style.cssText = 'position:absolute;inset:0;margin:auto;overflow:hidden;' + (slide.kind ? 'container-type:size;' : '');
      if (img) {
        const pic = 'position:absolute;inset:0;width:100%;height:100%;display:block';
        img.alt = '';
        if (slide.kind === 'photo') {
          img.style.cssText = pic + ';object-fit:' + (slide.fit === 'remplir' ? 'cover' : 'contain');
          if (slide.fit === 'flou') { // la même photo, agrandie et floutée, remplit les bords
            const back = img.cloneNode();
            back.style.cssText = 'position:absolute;left:-8%;top:-8%;width:116%;height:116%;object-fit:cover;filter:blur(4cqh) brightness(.55)';
            box.appendChild(back);
          }
        } else img.style.cssText = pic;
        box.appendChild(img);
      }
      (slide.media || []).forEach((m) => {
        if (!m.src) return;
        const el = document.createElement(m.kind === 'audio' ? 'audio' : 'video');
        el.dataset.media = m.key;
        el.preload = 'auto'; el.loop = !!m.loop; el.playsInline = true; el.muted = true;
        el.style.cssText = `position:absolute;left:${m.x}%;top:${m.y}%;width:${m.w}%;height:${m.h}%;object-fit:${slide.kind ? (slide.fit === 'cover' ? 'cover' : 'contain') : 'fill'};opacity:0`;
        if (slide.kind) el.dataset.full = '1';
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
      const full = el.duration > 0 && isFinite(el.duration) ? el.duration : 0;
      // Extrait choisi : de « a » à « d ».
      const a = s.a || 0, d = s.b > a && (!full || s.b < full) ? s.b : full;
      el.loop = s.loop && !a && d === full;
      const raw = bspSlidesWant(el), over = !!d && raw >= d;
      const want = !over ? raw : s.loop ? a + (raw - a) % (d - a) : d;
      if (!s.on || bspSlidesNow() < s.at) {
        if (!el.paused) el.pause();
        el.playbackRate = 1;
        if (el.readyState >= 1 && Math.abs(el.currentTime - want) > 0.02) el.currentTime = want;
        return;
      }
      if (over && !s.loop) { if (!el.paused) el.pause(); if (d < full && Math.abs(el.currentTime - d) > 0.3 && !el.seeking) el.currentTime = d; return; }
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

    /** Seconde visée, sans tenir compte de la fin ni de la boucle. */
    const bspSlidesWant = (el) => { const s = el._bspSync; return s.pos + (s.on ? Math.max(0, bspSlidesNow() - s.at) / 1000 : 0); };
    /** Fondus de la vidéo (image et son), calculés sur la position : identiques sur tous les écrans. */
    function bspSlidesFade(el) {
      const s = el._bspSync; if (!s || el._bspLeaving) return;
      const a = s.a || 0, d = s.b > a ? s.b : (isFinite(el.duration) && el.duration) || 0, w = bspSlidesWant(el);
      let k = 1;
      if (s.on) {
        if (s.fi && w < a + s.fi) k = Math.max(0, (w - a) / s.fi);
        if (s.fo && d && !s.loop) k = Math.min(k, Math.max(0, (d - w) / s.fo));
      }
      el.style.opacity = s.shown ? String(k) : '0';
      el.volume = Math.max(0, Math.min(1, s.vol * k));
    }
    setInterval(() => bspSlidesPlaying.forEach((el) => { const s = el._bspSync; if (s && (s.fi || s.fo)) bspSlidesFade(el); }), 40);

    /** Met les vidéos/sons d'une boîte dans l'état demandé. play = { clé: {on, pos, at, loop} }. */
    function bspSlidesSyncMedia(box, play, opts) {
      box.querySelectorAll('[data-media]').forEach((el) => {
        const st = (play && play[el.dataset.media]) || { on: false, pos: 0 };
        // Horloge pas encore mesurée : on compte depuis la réception du message.
        const same = el._bspSync && el._bspSync.raw === st.at + '|' + st.pos + '|' + st.on;
        if (!same) el._bspSync = { on: !!st.on, pos: Number(st.pos) || 0, at: st.at && bspSlidesClock.ready ? st.at : bspSlidesNow(), raw: st.at + '|' + st.pos + '|' + st.on };
        // Réglages : appliqués sans recharger la vidéo.
        const vol = opts.vol === 0 ? 0 : st.vol != null ? st.vol : opts.vol;
        Object.assign(el._bspSync, {
          loop: st.loop != null ? !!st.loop : el.loop, a: Number(st.a) || 0, b: Number(st.b) || 0, fi: Number(st.fi) || 0, fo: Number(st.fo) || 0,
          vol: vol == null ? 1 : Number(vol) || 0, end: st.end || '',
          // Avant le départ, on laisse l'image choisie dans PowerPoint ; ensuite, la vidéo.
          shown: !!el.dataset.full || !!st.on || st.pos > (Number(st.a) || 0) + 0.05
        });
        el.muted = !opts.sound || !!el._bspBlocked;
        bspSlidesFade(el);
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
      /** Copie gardée sur ce PC (écran distant), sinon rien : lecture par le réseau. */
      const localOf = (u) => (typeof bspCopyUrl === 'function' && u ? bspCopyUrl(u) : Promise.resolve(null));
      async function loadImage(u) {
        const mine = await localOf(u);
        return new Promise((resolve, reject) => {
          const list = (mine ? [mine] : []).concat(addresses(u));
          const next = () => {
            const src = list.shift();
            if (!src) { reject(new Error('image')); return; }
            const img = new Image();
            img.onload = () => { const done = () => resolve({ img, prefix: src === mine ? '' : src.slice(0, src.length - u.length) }); if (img.decode) img.decode().then(done, done); else done(); };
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
          v._bspLeaving = true;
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
        try { got = slide.img ? await loadImage(slide.img) : { img: null, prefix: addresses('')[0] }; }
        catch (_) {
          // Serveur occupé ou coupé un instant : on garde ce qui est affiché et on réessaie.
          if (mine === token && tries < 8) setTimeout(() => { if (mine === token) showSlide(slide, ms, tries + 1); }, 700);
          return;
        }
        const kept = {};
        await Promise.all((slide.media || []).map(async (m) => { kept[m.src] = await localOf(m.src); }));
        if (mine !== token) return;
        const old = layer;
        const el = document.createElement('div');
        el.style.cssText = 'position:absolute;inset:0;background:#000';
        const box = bspSlidesBuildBox(slide, got.img, (u) => kept[u] || got.prefix + u);
        if (!slide.kind) {
          box.style.width = `min(100vw, calc(100vh * ${slide.ar}))`;
          box.style.height = `min(100vh, calc(100vw / ${slide.ar}))`;
        }
        // Copie abîmée : on retombe sur le réseau.
        (slide.media || []).forEach((m) => { const v = kept[m.src] && [...box.querySelectorAll('[data-media]')].find((e) => e.dataset.media === m.key); if (v) v.onerror = () => { v.onerror = null; v.src = got.prefix + m.src; }; });
        el.appendChild(box);
        root().appendChild(el);
        if (slide.kind === 'video') {
          // On attend la première image : pas d'éclair noir, et l'ancien contenu reste jusque-là.
          el.style.visibility = 'hidden';
          bspSlidesSyncMedia(el, (state && state.play) || {}, { vol: 0, sound: false });
          const v = el.querySelector('video'), t0 = performance.now();
          while (v && !v.error && (v.readyState < 2 || v.seeking) && performance.now() - t0 < 4000 && mine === token) await new Promise((ok) => setTimeout(ok, 30));
          if (mine !== token) { if (v) { v.pause(); v.removeAttribute('src'); v.load(); } el.remove(); return; }
          el.style.visibility = '';
        }
        layer = el;
        if (ms) el.animate([{ opacity: 0 }, { opacity: 1 }], { duration: ms, easing: 'ease-in-out' });
        dropLayer(old, ms);
        windowVisible(Math.max(200, ms));
        media();
        // Le contenu dessous n'est masqué qu'une fois la diapo opaque : pas de creux noir.
        setTimeout(() => { if (mode === 'slide') document.body.classList.add('bsp-slides-on'); }, ms + 20);
        if (slide.next) loadImage(slide.next).catch(() => {});
      }

      // Vidéo finie avec « Écran vide » : l'écran se vide lui-même, même si le réseau est coupé.
      setInterval(() => {
        const v = layer && layer.querySelector('[data-full]'), s = v && v._bspSync; if (!s) return;
        const d = s.b > (s.a || 0) ? s.b : (isFinite(v.duration) && v.duration) || 0;
        const over = s.on && s.end === 'vide' && !s.loop && d && bspSlidesWant(v) >= d;
        layer.style.transition = 'opacity .3s ease-in-out'; layer.style.opacity = over ? '0' : '1';
      }, 200);

      function leave(next, ms) {
        token++; key = '';
        const old = layer; layer = null;
        claimVoice(false);
        root();
        document.body.classList.toggle('bsp-slides-on', next === 'blank');
        if (old) {
          if (ms) old.animate([{ opacity: getComputedStyle(old).opacity }, { opacity: 0 }], { duration: ms, easing: 'ease-in-out', fill: 'forwards' });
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
