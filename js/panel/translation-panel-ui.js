    // ===== Panneau « Translation » : poignée de partage + repli =====
    // - La poignée (#bsp-tr-splitter, sur le bord haut du panneau) règle la hauteur du champ de
    //   traduction ; les paroles (#lyric-editor, flex-grow) prennent le reste. Glisser vers le
    //   haut = plus de traduction, vers le bas = plus de paroles. Double-clic = taille par défaut.
    //   Clavier : flèches haut/bas quand la poignée a le focus.
    // - Le bouton ▾/▸ du titre replie la section (seule la barre de titre reste).
    // Les deux réglages sont mémorisés sur ce PC (localStorage).

    const BSP_TR_HEIGHT_KEY = 'bsp-tr-height-v1';
    const BSP_TR_COLLAPSED_KEY = 'bsp-tr-collapsed-v1';
    const BSP_TR_MIN = 60;          // hauteur mini du champ de traduction
    const BSP_TR_LYRICS_MIN = 90;   // place mini laissée aux paroles

    function bspTrT(key, fallback) {
      const v = (typeof t === 'function') ? t(key) : null;
      return (v && v !== key) ? v : fallback;
    }
    function bspTrEls() {
      return {
        panel: document.getElementById('song-translation-panel'),
        area: document.getElementById('song-translation-editor'),
        host: document.getElementById('editor-container'),
        splitter: document.getElementById('bsp-tr-splitter'),
        btn: document.getElementById('bsp-tr-collapse')
      };
    }
    function bspTrMaxHeight() {
      const { panel, area, host } = bspTrEls();
      if (!panel || !area || !host) return 600;
      const chrome = panel.offsetHeight - area.offsetHeight; // en-tête, options, marges du panneau
      const banner = document.getElementById('focused-editor-banner');
      const bannerH = (banner && banner.offsetParent) ? banner.offsetHeight : 0;
      return Math.max(BSP_TR_MIN, host.clientHeight - bannerH - chrome - BSP_TR_LYRICS_MIN);
    }
    function bspTrApplyHeight(h, persist) {
      const { area } = bspTrEls();
      if (!area) return;
      if (h == null) {
        area.style.height = '';
        area.style.minHeight = '140px';
        if (persist) { try { localStorage.removeItem(BSP_TR_HEIGHT_KEY); } catch (_) {} }
        return;
      }
      const v = Math.round(Math.max(BSP_TR_MIN, Math.min(bspTrMaxHeight(), h)));
      area.style.minHeight = BSP_TR_MIN + 'px';
      area.style.height = v + 'px';
      if (persist) { try { localStorage.setItem(BSP_TR_HEIGHT_KEY, String(v)); } catch (_) {} }
    }

    function bspTrSetCollapsed(on, persist) {
      const { panel, btn } = bspTrEls();
      if (!panel) return;
      panel.classList.toggle('is-collapsed', !!on);
      if (btn) {
        btn.setAttribute('aria-expanded', on ? 'false' : 'true');
        const chev = btn.querySelector('.chev'); if (chev) chev.textContent = on ? '▸' : '▾';
        btn.title = on ? bspTrT('translation_show_title', 'Afficher la section Traduction') : bspTrT('translation_hide_title', 'Masquer la section Traduction');
      }
      if (persist) { try { localStorage.setItem(BSP_TR_COLLAPSED_KEY, on ? '1' : '0'); } catch (_) {} }
    }
    function bspToggleTranslationPanel() {
      const { panel } = bspTrEls();
      if (!panel) return;
      bspTrSetCollapsed(!panel.classList.contains('is-collapsed'), true);
    }
    window.bspToggleTranslationPanel = bspToggleTranslationPanel;

    function bspTrInit() {
      const { splitter, area } = bspTrEls();
      if (!splitter || !area) return;
      // Réglages mémorisés
      let saved = null;
      try { saved = localStorage.getItem(BSP_TR_HEIGHT_KEY); } catch (_) {}
      if (saved != null && Number.isFinite(Number(saved))) { area.style.minHeight = BSP_TR_MIN + 'px'; area.style.height = Number(saved) + 'px'; }
      let collapsed = false;
      try { collapsed = localStorage.getItem(BSP_TR_COLLAPSED_KEY) === '1'; } catch (_) {}
      bspTrSetCollapsed(collapsed, false);

      let startY = 0, startH = 0, dragging = false;
      const onMove = (e) => {
        if (!dragging) return;
        e.preventDefault();
        bspTrApplyHeight(startH + (startY - e.clientY), false); // vers le haut = plus grand
      };
      const onUp = () => {
        if (!dragging) return;
        dragging = false;
        splitter.classList.remove('is-dragging');
        document.body.classList.remove('bsp-tr-resizing');
        window.removeEventListener('pointermove', onMove);
        window.removeEventListener('pointerup', onUp);
        window.removeEventListener('pointercancel', onUp);
        bspTrApplyHeight(area.offsetHeight, true);
      };
      splitter.addEventListener('pointerdown', (e) => {
        if (e.button !== 0) return;
        e.preventDefault();
        dragging = true;
        startY = e.clientY;
        startH = area.offsetHeight;
        splitter.classList.add('is-dragging');
        document.body.classList.add('bsp-tr-resizing');
        window.addEventListener('pointermove', onMove);
        window.addEventListener('pointerup', onUp);
        window.addEventListener('pointercancel', onUp);
      });
      splitter.addEventListener('dblclick', () => bspTrApplyHeight(null, true));
      splitter.addEventListener('keydown', (e) => {
        if (e.key !== 'ArrowUp' && e.key !== 'ArrowDown') return;
        e.preventDefault();
        const step = e.shiftKey ? 60 : 20;
        bspTrApplyHeight(area.offsetHeight + (e.key === 'ArrowUp' ? step : -step), true);
      });
      // Fenêtre réduite : la traduction ne doit jamais manger toute la place des paroles.
      window.addEventListener('resize', () => {
        if (area.style.height) bspTrApplyHeight(area.offsetHeight, false);
      });
    }

    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', bspTrInit);
    else bspTrInit();
