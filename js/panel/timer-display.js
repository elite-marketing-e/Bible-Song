    // ===== MINUTEUR — affichage sur un écran =====
    // Chargé par BSP_display.html. Le panneau envoie toujours l'état COMPLET (message TIMER) :
    //   { cfg, run, on:{ sortie: design }, imgs:{ réf: image }, fade }.
    // Cet écran montre on[son id] s'il existe, sinon rien. Il compte tout seul à partir de l'heure
    // commune (bspSlidesNow) : une coupure du réseau n'arrête ni le décompte, ni la fin.
    var bspTimerMode, bspTimerDisplay;
    (function () {
      const E = bspTimerEngine;
      let mode = null, lastSeq = 0, state = null, design = null, layer = null, canvas = null, raf = 0, token = 0;
      const outputId = () => (typeof BSP_OUTPUT_ID !== 'undefined' ? BSP_OUTPUT_ID : 'obs');
      const windowVisible = (ms) => { if (typeof bspApplyWindowVisible === 'function') bspApplyWindowVisible(ms); };

      /** 'full' = il remplit l'écran · 'over' = fond transparent, posé sur le contenu · null = absent. */
      bspTimerMode = () => mode;

      function root() {
        if (layer) return layer;
        const css = document.createElement('style');
        css.textContent = ['#display-container', '#bg-layer', '#bg-layer-crossfade', '#lt-bg-wrap', '#custom-lt-ref-box', '#custom-lt-version-bar', '#custom-lt-main-bar', '#sd-edge-svg']
          .map((s) => 'body.bsp-timer-on ' + s).join(',') + '{opacity:0 !important;transition:opacity .32s ease !important}';
        document.head.appendChild(css);
        layer = document.createElement('div');
        layer.id = 'timer-layer';
        // Au-dessus des diapos (70) : un minuteur transparent peut se poser dessus.
        layer.style.cssText = 'position:fixed;inset:0;z-index:72;pointer-events:none;overflow:hidden;opacity:0;visibility:hidden';
        canvas = document.createElement('canvas');
        canvas.style.cssText = 'position:absolute;inset:0;margin:auto;display:block';
        layer.appendChild(canvas);
        document.body.appendChild(layer);
        return layer;
      }
      /** Écran qui n'est pas en 16/9 : le fond continue sur les bords. */
      function edges(b) {
        const img = b.type === 'image' && E.picture(b.src);
        const want = b.type === 'none' ? 'transparent' : b.type === 'color' ? b.c1
          : img ? '#000' : b.radial ? `radial-gradient(circle, ${b.c1}, ${b.c2})` : `linear-gradient(${b.angle}deg, ${b.c1}, ${b.c2})`;
        if (layer._bg !== want) { layer._bg = want; layer.style.background = want; }
      }
      function draw() {
        raf = 0;
        if (!design || !state) return;
        const w = window.innerWidth, h = window.innerHeight, cw = Math.min(w, h * 16 / 9);
        const px = Math.round(Math.min(1920, cw * Math.min(2, window.devicePixelRatio || 1)));
        if (px > 20) {
          if (canvas.width !== px) { canvas.width = px; canvas.height = Math.round(px * 9 / 16); }
          canvas.style.width = cw + 'px'; canvas.style.height = cw * 9 / 16 + 'px';
          const t = bspSlidesNow();
          if (!state.cfg.bye) state.run = E.settle(state.cfg, state.run, t);
          edges(design.bg);
          try { E.drawScreen(canvas, design, E.timeline(state.cfg, state.run), t, state.cfg); } catch (e) { console.error('minuteur', e); }
        }
        raf = requestAnimationFrame(draw);
      }
      const fadeTo = (to, ms) => {
        const from = Number(getComputedStyle(layer).opacity) || 0;
        layer.getAnimations().forEach((a) => a.cancel());
        layer.style.opacity = String(to);
        if (ms && from !== to) layer.animate([{ opacity: from }, { opacity: to }], { duration: ms, easing: 'ease-in-out' });
      };

      async function enter(next, ms) {
        const mine = ++token;
        // La police et l'image doivent être là avant d'apparaître, sans jamais attendre longtemps.
        const until = performance.now() + 1500;
        await Promise.race([E.loadFonts(document), new Promise((ok) => setTimeout(ok, 1500))]);
        while (mine === token && design && design.bg.type === 'image' && design.bg.src && !E.picture(design.bg.src) && performance.now() < until) await new Promise((ok) => setTimeout(ok, 60));
        if (mine !== token || !design) return;
        root().style.visibility = 'visible';
        if (!raf) draw();
        fadeTo(1, ms);
        cover(next, mine, ms);
        windowVisible(Math.max(200, ms));
      }
      // Le contenu dessous n'est masqué qu'une fois le minuteur opaque : pas de creux noir.
      function cover(next, mine, ms) {
        if (next !== 'full') { document.body.classList.remove('bsp-timer-on'); return; }
        setTimeout(() => { if (mine === token && mode === 'full') document.body.classList.add('bsp-timer-on'); }, ms + 20);
      }
      function leave(ms) {
        const mine = ++token;
        document.body.classList.remove('bsp-timer-on');
        // Texte de fin à l'écran : il joue d'abord sa sortie, puis le reste s'efface. Le minuteur, lui, ne revient pas.
        let wait = 0;
        if (layer && state && design) {
          const t = bspSlidesNow(), e = E.timeline(state.cfg, state.run).end(t), full = E.STY[design.end.anim] ? 900 : 500;
          if (e && (!e.leaving || e.gone * 1000 < full)) {
            wait = e.leaving ? full - e.gone * 1000 : full;
            state = { cfg: Object.assign({}, state.cfg, { bye: true }), run: e.leaving ? state.run : Object.assign({}, state.run, { out: t }) };
          }
        }
        if (layer) {
          setTimeout(() => { if (mine === token) fadeTo(0, ms); }, wait);
          setTimeout(() => {
            if (mine !== token) return;
            cancelAnimationFrame(raf); raf = 0; design = null;
            layer.style.visibility = 'hidden'; canvas.width = canvas.height = 1;
          }, wait + ms + 40);
        }
        // L'écran attend lui aussi la fin de cette sortie avant de s'effacer.
        if (wait) setTimeout(() => { if (mine === token) windowVisible(Math.max(200, ms)); }, wait);
        else windowVisible(Math.max(200, ms));
      }

      bspTimerDisplay = function (d) {
        if (d.seq) { if (d.seq <= lastSeq) return; lastSeq = d.seq; }
        E.loadFonts(document);
        Object.entries(d.imgs || {}).forEach(([ref, url]) => E.setPicture(ref, url));
        const mineOne = (d.on || {})[outputId()], ms = Math.max(0, Math.min(3000, Number(d.fade) || 0));
        const before = mode;
        mode = mineOne ? (mineOne.bg && mineOne.bg.type === 'none' ? 'over' : 'full') : null;
        if (!mode) { if (before) leave(ms); return; }
        state = { cfg: Object.assign({}, d.cfg, { air: true }), run: d.run };
        design = E.normDesign(mineOne);
        if (!before) enter(mode, ms); else if (before !== mode) { cover(mode, token, 0); windowVisible(350); }
      };
    })();
