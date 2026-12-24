    // ===== DIAPOS PPTX / PDF — affichage =====
    // Chargé par BSP_display.html (couche plein écran) ET par le panneau (aperçu, mêmes boîtes).
    //
    // Le panneau envoie toujours l'état COMPLET (message SLIDES) : { all, by:{sortie: …}, fade,
    // play, sound, vol }. Chaque écran prend by[son id] s'il existe, sinon all :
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

    /** Met les vidéos/sons d'une boîte dans l'état demandé. play = { clé: {on, pos} }. */
    function bspSlidesSyncMedia(box, play, opts) {
      box.querySelectorAll('[data-media]').forEach((el) => {
        const st = (play && play[el.dataset.media]) || { on: false, pos: 0 };
        const t0 = performance.now();
        const where = () => {
          let p = Number(st.pos) || 0;
          if (st.on) p += (performance.now() - t0) / 1000;
          const d = el.duration;
          return (d > 0 && isFinite(d)) ? (el.loop ? p % d : Math.min(p, d)) : p;
        };
        el.volume = Math.max(0, Math.min(1, opts.vol == null ? 1 : Number(opts.vol)));
        el.muted = !opts.sound;
        // Avant le départ, on laisse l'image choisie dans PowerPoint ; ensuite, la vidéo.
        el.style.opacity = (st.on || st.pos > 0.05) ? '1' : '0';
        const apply = () => {
          const target = where();
          if (Math.abs(el.currentTime - target) > 0.6 || (!st.on && Math.abs(el.currentTime - target) > 0.05)) {
            try { el.currentTime = target; } catch (_) {}
          }
          if (st.on && !(el.duration > 0 && target >= el.duration && !el.loop)) {
            const p = el.play();
            // Navigateur qui refuse le son sans clic : on joue au moins l'image.
            if (p && p.catch) p.catch((e) => { if (e && e.name === 'NotAllowedError' && !el.muted) { el.muted = true; el.play().catch(() => {}); } });
          } else if (!el.paused) el.pause();
        };
        el.onloadedmetadata = apply;
        if (el.readyState >= 1) apply(); else if (st.on) apply();
      });
    }

    var bspSlidesMode, bspSlidesDisplay;
    (function () {
      let mode = null, lastSeq = 0, key = '', token = 0, layer = null, state = null;
      const preview = /[?&]preview=1/.test(location.search);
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
      const media = () => { if (layer) bspSlidesSyncMedia(layer, state.play, { vol: state.vol, sound: !preview && state.sound === outputId() }); };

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
