    // ===== SOUS-TITRES DANS LA SETLIST =====
    // Une entrée de setlist peut être un SOUS-TITRE de la bibliothèque (Orateur, Thème, Officiant,
    // Note) : `{ _metaKind:'subtitle', id, subId, title, sub }`.
    //   - `subId` : le sous-titre de la bibliothèque (`bspSubtitles`) — c'est LUI qui fait foi.
    //   - `sub`   : copie de secours (sans data URL) pour qu'une setlist exportée / publiée sur le
    //               Cloud recrée le sous-titre sur un autre PC (voir bspSetlistSubRestoreFromSnapshots).
    //   - `title` : nom affiché (recherche, confirmations) — tenu à jour.
    // Une entrée sous-titre ne se projette jamais comme un chant : la cliquer ouvre l'espace de
    // droite (#bsp-ssv) avec l'aperçu, le Live « tous les écrans », un Live par écran isolé et
    // « Modifier les paramètres » (le pop-up des sous-titres, ouvert sur cette fiche).

    let bspSsvEntry = null;      // entrée de setlist ouverte dans l'espace de droite
    let bspSsvScreen = 'obs';    // écran montré par l'aperçu (outputId ; 'obs' = Live)
    let bspSsvPersistTimer = 0;
    let bspSsvResizeObs = null;

    function bspSsvT(key, fallback) {
      const v = (typeof t === 'function') ? t(key) : null;
      return (v && v !== key) ? v : fallback;
    }
    function bspSsvEsc(s) {
      return String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
    }
    function bspSsvIsEntry(e) { return !!(e && e._metaKind === 'subtitle'); }
    function bspSsvSubOf(entry) { return (entry && typeof bspGetSubtitle === 'function') ? bspGetSubtitle(entry.subId) : null; }
    function bspSsvName(sub) {
      if (!sub) return '';
      return String(sub.value || sub.label || bspSubtitleTypeLabel(sub.type) || '').split('\n')[0];
    }
    function bspSsvAccent(sub) { return (sub && sub.colors && sub.colors.accent) || bspSubtitleTypeColors(sub ? sub.type : 'note').accent; }
    function bspSsvPhoto(sub) {
      const img = sub && sub.image;
      if (!img || !img.on || !img.ref || typeof bspResolveMediaRef !== 'function') return '';
      return bspResolveMediaRef(img.ref) || '';
    }
    function bspSsvSnapshot(sub) {
      let c;
      try { c = JSON.parse(JSON.stringify(sub)); } catch (_) { c = Object.assign({}, sub); }
      return (typeof bspSubtitleStripBaked === 'function') ? bspSubtitleStripBaked(c) : c;
    }

    // Avatar : la photo du sous-titre si elle existe, sinon l'initiale de la catégorie.
    function bspSsvAvatarEl(sub, extraClass) {
      const el = document.createElement('span');
      el.className = 'bsp-ssl-avatar' + (extraClass ? ' ' + extraClass : '');
      el.setAttribute('aria-hidden', 'true');
      const accent = sub ? bspSsvAccent(sub) : '#6e6e73';
      const src = bspSsvPhoto(sub);
      if (src) {
        el.style.backgroundImage = 'url("' + String(src).replace(/"/g, '%22') + '")';
        el.style.border = '2px solid ' + accent;
      } else {
        el.textContent = sub ? (bspSubtitleTypeLabel(sub.type) || '?').charAt(0).toUpperCase() : '?';
        el.style.background = accent + '22';
        el.style.color = accent;
        el.style.border = '2px dashed ' + accent + '88';
      }
      return el;
    }
    function bspSsvBadgeEl(sub) {
      const b = document.createElement('span');
      b.className = 'bsp-ssl-badge';
      const accent = bspSsvAccent(sub);
      b.style.background = accent + '26';
      b.style.color = accent;
      b.textContent = bspSubtitleTypeLabel(sub.type);
      return b;
    }

    // Garde `title` et la copie de secours `sub` des entrées alignés sur la bibliothèque.
    function bspSetlistSubSyncSnapshots() {
      if (!Array.isArray(schedule)) return;
      schedule.forEach((e) => {
        if (!bspSsvIsEntry(e)) return;
        const sub = bspSsvSubOf(e);
        if (!sub) return;
        e.title = bspSsvName(sub);
        e.sub = bspSsvSnapshot(sub);
      });
    }
    // Setlist importée (fichier .eeamset ou Cloud) : un sous-titre absent de la bibliothèque est
    // recréé depuis sa copie de secours (même id, pour que la setlist pointe dessus).
    function bspSetlistSubRestoreFromSnapshots() {
      if (!Array.isArray(schedule)) return 0;
      if (!Array.isArray(bspSubtitles)) bspSubtitles = [];
      let n = 0;
      schedule.forEach((e) => {
        if (!bspSsvIsEntry(e) || bspSsvSubOf(e)) return;
        if (!e.sub || typeof e.sub !== 'object') return;
        const restored = bspNormalizeSubtitle(Object.assign({}, e.sub, { id: e.subId || e.sub.id }));
        if (!restored) return;
        bspSubtitles.push(bspSubtitleStripBaked(restored));
        e.subId = restored.id;
        n++;
      });
      if (n && typeof bspSubtitlesPersist === 'function') bspSubtitlesPersist();
      return n;
    }
    // Sous-titre supprimé de la bibliothèque → retiré de la setlist aussi.
    function bspSetlistSubOnLibraryDelete(subId) {
      if (!Array.isArray(schedule)) return;
      let removed = false;
      for (let i = schedule.length - 1; i >= 0; i--) {
        if (bspSsvIsEntry(schedule[i]) && schedule[i].subId === subId) {
          if (bspSsvEntry === schedule[i]) bspSsvClose();
          schedule.splice(i, 1);
          removed = true;
        }
      }
      if (removed) {
        if (typeof saveToStorageDebounced === 'function') saveToStorageDebounced();
        if (typeof sidebarTab !== 'undefined' && sidebarTab === 'schedule' && typeof renderSongs === 'function') renderSongs();
      }
    }

    // ── Ajout à la setlist ─────────────────────────────────────────────────────────
    function bspAddSubtitleToSetlist(subId, opts) {
      opts = opts || {};
      const sub = (typeof bspGetSubtitle === 'function') ? bspGetSubtitle(subId) : null;
      if (!sub || !Array.isArray(schedule)) return null;
      const entry = {
        _metaKind: 'subtitle',
        id: 'ssub_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
        subId: sub.id,
        title: bspSsvName(sub),
        sub: bspSsvSnapshot(sub)
      };
      schedule.push(entry);
      if (typeof saveState === 'function') saveState();
      if (typeof saveToStorageDebounced === 'function') saveToStorageDebounced();
      if (typeof sidebarTab !== 'undefined' && sidebarTab === 'schedule' && typeof renderSongs === 'function') renderSongs();
      if (!opts.silent && typeof showToast === 'function') showToast(bspSsvT('setlist_subtitle_added', 'Sous-titre ajouté à la setlist'));
      return entry;
    }

    // Menu « + Sous-titre » (en-tête de la setlist) : les sous-titres de la bibliothèque, puis
    // « Créer un sous-titre » par catégorie (crée, ajoute, ouvre le pop-up pour le remplir).
    let bspSslMenuEl = null;
    function bspCloseSetlistSubtitleMenu() {
      if (!bspSslMenuEl) return;
      bspSslMenuEl.remove();
      bspSslMenuEl = null;
      document.removeEventListener('mousedown', bspSslMenuOutside, true);
      document.removeEventListener('keydown', bspSslMenuKey, true);
    }
    function bspSslMenuOutside(e) {
      if (bspSslMenuEl && !bspSslMenuEl.contains(e.target) && !(e.target.closest && e.target.closest('#bsp-slh-subtitle'))) bspCloseSetlistSubtitleMenu();
    }
    function bspSslMenuKey(e) { if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); bspCloseSetlistSubtitleMenu(); } }
    function bspOpenSetlistSubtitleMenu(anchor) {
      if (bspSslMenuEl) { bspCloseSetlistSubtitleMenu(); return; }
      const menu = document.createElement('div');
      menu.className = 'bsp-ssl-menu';
      menu.setAttribute('role', 'menu');
      const head = document.createElement('div');
      head.className = 'bsp-ssl-menu__title';
      head.textContent = bspSsvT('setlist_subtitle_menu_lib', 'Ajouter un sous-titre existant');
      menu.appendChild(head);
      const lib = Array.isArray(bspSubtitles) ? bspSubtitles : [];
      if (!lib.length) {
        const em = document.createElement('div');
        em.className = 'empty';
        em.textContent = bspSsvT('setlist_subtitle_menu_empty', 'Aucun sous-titre dans la bibliothèque.');
        menu.appendChild(em);
      }
      lib.forEach((sub) => {
        const b = document.createElement('button');
        b.type = 'button'; b.setAttribute('role', 'menuitem');
        const dot = document.createElement('span'); dot.className = 'dot'; dot.style.background = bspSsvAccent(sub);
        const txt = document.createElement('span');
        txt.style.cssText = 'flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap';
        txt.textContent = bspSubtitleTypeLabel(sub.type) + ' — ' + (bspSsvName(sub) || '—');
        b.appendChild(dot); b.appendChild(txt);
        b.onclick = () => { bspCloseSetlistSubtitleMenu(); bspAddSubtitleToSetlist(sub.id); };
        menu.appendChild(b);
      });
      const sep = document.createElement('div'); sep.className = 'sep'; menu.appendChild(sep);
      const head2 = document.createElement('div');
      head2.className = 'bsp-ssl-menu__title';
      head2.textContent = bspSsvT('setlist_subtitle_menu_new', 'Créer un nouveau sous-titre');
      menu.appendChild(head2);
      ['speaker', 'officiant', 'theme', 'note'].forEach((type) => {
        const b = document.createElement('button');
        b.type = 'button'; b.setAttribute('role', 'menuitem');
        const dot = document.createElement('span'); dot.className = 'dot'; dot.style.background = bspSubtitleTypeColors(type).accent;
        const txt = document.createElement('span'); txt.textContent = '+ ' + bspSubtitleTypeLabel(type);
        b.appendChild(dot); b.appendChild(txt);
        b.onclick = () => {
          bspCloseSetlistSubtitleMenu();
          const s = bspAddSubtitle(type);
          if (!s) return;
          const entry = bspAddSubtitleToSetlist(s.id, { silent: true });
          if (entry) bspSsvOpen(entry);
          bspSsvEditSettings();
        };
        menu.appendChild(b);
      });
      document.body.appendChild(menu);
      const r = (anchor || document.getElementById('bsp-slh-subtitle') || document.body).getBoundingClientRect();
      const w = menu.offsetWidth || 280;
      menu.style.left = Math.max(8, Math.min(window.innerWidth - w - 8, r.left)) + 'px';
      menu.style.top = Math.min(window.innerHeight - 80, r.bottom + 6) + 'px';
      bspSslMenuEl = menu;
      setTimeout(() => {
        document.addEventListener('mousedown', bspSslMenuOutside, true);
        document.addEventListener('keydown', bspSslMenuKey, true);
        const first = menu.querySelector('button'); if (first) first.focus();
      }, 0);
    }

    // ── Ligne « fiche » dans la setlist (appelée par renderSongs) ─────────────────
    function bspBuildSetlistSubtitleRow(div, s, i, listEl) {
      const sub = bspSsvSubOf(s);
      const isOpen = bspSsvEntry === s;
      div.className = 'song-item bsp-ssl-row' + (isOpen ? ' active' : '') + (sub ? '' : ' is-missing');
      div.dataset.index = String(i);
      if (sub) {
        div.appendChild(bspSsvAvatarEl(sub));
        const main = document.createElement('div'); main.className = 'bsp-ssl-main';
        const top = document.createElement('div'); top.className = 'bsp-ssl-top';
        top.appendChild(bspSsvBadgeEl(sub));
        const live = (typeof bspSubtitleLiveEntries === 'function') ? bspSubtitleLiveEntries().some((e) => e.id === sub.id) : false;
        if (live) {
          const lb = document.createElement('span'); lb.className = 'bsp-ssl-live'; lb.textContent = 'LIVE';
          top.appendChild(lb);
        } else {
          const kind = document.createElement('span'); kind.className = 'bsp-ssl-kind';
          kind.textContent = bspSsvT('setlist_subtitle_kind', 'Sous-titre');
          top.appendChild(kind);
        }
        const name = document.createElement('div'); name.className = 'bsp-ssl-name'; name.textContent = bspSsvName(sub) || '—';
        name.title = bspSsvName(sub);
        main.appendChild(top); main.appendChild(name);
        if (sub.value && sub.label) {
          const line = document.createElement('div'); line.className = 'bsp-ssl-sub'; line.textContent = sub.label;
          main.appendChild(line);
        }
        div.appendChild(main);
        if (live) div.classList.add('is-live');
      } else {
        div.appendChild(bspSsvAvatarEl(null));
        const main = document.createElement('div'); main.className = 'bsp-ssl-main';
        const name = document.createElement('div'); name.className = 'bsp-ssl-name';
        name.textContent = (s.title || '—') + ' — ' + bspSsvT('setlist_subtitle_missing', 'sous-titre introuvable');
        main.appendChild(name);
        div.appendChild(main);
      }
      const tools = document.createElement('div'); tools.className = 'bsp-ssl-tools';
      const handle = document.createElement('span'); handle.className = 'drag-handle'; handle.textContent = '☰';
      const del = document.createElement('span');
      del.style.cursor = 'pointer'; del.textContent = '✕';
      del.title = bspSsvT('setlist_subtitle_remove', 'Retirer de la setlist');
      del.onclick = (e) => {
        if (bspSsvEntry === s) bspSsvClose();
        if (typeof removeFromSet === 'function') removeFromSet(i, e);
      };
      tools.appendChild(handle); tools.appendChild(del);
      div.appendChild(tools);
      div.onclick = () => { if (sub) bspSsvOpen(s); };
      div.ondblclick = (e) => { e.preventDefault(); if (sub) { bspSsvOpen(s); bspSsvEditSettings(); } };
      div.draggable = true;
      div.addEventListener('dragstart', () => { dragIndex = i; div.classList.add('dragging'); });
      div.addEventListener('dragend', () => { dragIndex = null; div.classList.remove('dragging'); if (listEl) [...listEl.children].forEach((ch) => ch.classList.remove('drop-target')); });
      div.addEventListener('dragover', (e) => { e.preventDefault(); div.classList.add('drop-target'); });
      div.addEventListener('dragleave', () => div.classList.remove('drop-target'));
      div.addEventListener('drop', (e) => {
        e.preventDefault(); div.classList.remove('drop-target');
        if (dragIndex == null || dragIndex === i) return;
        const item = schedule.splice(dragIndex, 1)[0]; schedule.splice(i, 0, item);
        saveState(); saveToStorageDebounced(); renderSongs();
      });
    }

    // ── Espace de droite ────────────────────────────────────────────────────────────
    function bspSsvContainer() {
      const host = document.getElementById('editor-container');
      if (!host) return null;
      let el = document.getElementById('bsp-ssv');
      if (!el) {
        el = document.createElement('div');
        el.id = 'bsp-ssv';
        host.appendChild(el);
      }
      return el;
    }
    function bspSsvOpen(entry) {
      if (!bspSsvIsEntry(entry) || !bspSsvSubOf(entry)) return;
      if (typeof bspSlidesClose === 'function') bspSlidesClose();
      const changed = bspSsvEntry !== entry;
      bspSsvEntry = entry;
      if (changed && typeof bspSubtitlePreviewOn !== 'undefined') {
        // L'aperçu du pop-up et celui-ci partagent l'état : on repart « aperçu inactif ».
        bspSubtitlePreviewOn = false;
        if (typeof bspSubtitlePreviewTimer !== 'undefined' && bspSubtitlePreviewTimer) { clearTimeout(bspSubtitlePreviewTimer); bspSubtitlePreviewTimer = 0; }
      }
      const host = document.getElementById('editor-container');
      if (host) host.classList.add('bsp-ssv-on');
      const list = document.getElementById('song-list');
      if (list) list.classList.add('bsp-ssv-open');
      bspSsvRender();
      if (typeof renderSongs === 'function') renderSongs();
    }
    function bspSsvClose() {
      if (!bspSsvEntry) return;
      bspSsvEntry = null;
      const host = document.getElementById('editor-container');
      if (host) host.classList.remove('bsp-ssv-on');
      const list = document.getElementById('song-list');
      if (list) list.classList.remove('bsp-ssv-open');
      const el = document.getElementById('bsp-ssv');
      if (el) el.replaceChildren();
    }
    // Le sous-titre tel qu'il sort sur l'écran choisi dans la petite liste de l'aperçu.
    function bspSsvPreviewSub(sub) {
      return sub ? bspSubtitleMergeForOutput(sub, bspSsvScreen) : sub;
    }
    // Choix d'un écran : l'aperçu montre SON design ; s'il était lancé, il rejoue l'entrée.
    function bspSsvSetScreen(id) {
      bspSsvScreen = id;
      const wasOn = !!bspSubtitlePreviewOn;
      if (bspSubtitlePreviewTimer) { clearTimeout(bspSubtitlePreviewTimer); bspSubtitlePreviewTimer = 0; }
      bspSubtitlePreviewOn = false;
      bspSsvRender();
      if (wasOn) document.getElementById('bsp-ssv-preview-btn')?.click();
      document.getElementById('bsp-ssv-screen')?.focus();
    }
    function bspSsvEditSettings() {
      const sub = bspSsvSubOf(bspSsvEntry);
      if (!sub) return;
      // On règle l'écran que l'on regarde.
      bspSubtitleDesignOutput = bspSsvScreen;
      bspSubtitleSelectedId = sub.id;
      if (typeof bspSubtitleWork !== 'undefined') bspSubtitleWork = null;
      if (typeof bspOpenSubtitleModal === 'function') bspOpenSubtitleModal();
    }

    function bspSsvField(k, v) {
      const f = document.createElement('div'); f.className = 'bsp-ssv__field';
      const a = document.createElement('span'); a.className = 'k'; a.textContent = k;
      const b = document.createElement('span'); b.className = 'v'; b.textContent = v || '—';
      f.appendChild(a); f.appendChild(b);
      return f;
    }
    function bspSsvEditField(k, control) {
      const f = document.createElement('label'); f.className = 'bsp-ssv__field is-edit';
      const a = document.createElement('span'); a.className = 'k'; a.textContent = k;
      f.appendChild(a); f.appendChild(control);
      return f;
    }
    // Saisie directe Libellé / Texte → modèle de base, sauvegarde ; bspSubtitlesPersist met aussi à
    // jour les écrans si ce sous-titre est à l'antenne.
    function bspSsvEditText(field, v) {
      const cur = bspSsvSubOf(bspSsvEntry);
      if (!cur) return;
      cur[field] = field === 'label' ? String(v).slice(0, 400) : String(v).slice(0, 4000);
      if (typeof bspSubtitleWork !== 'undefined') bspSubtitleWork = null;
      if (typeof bspSubtitlesPersist === 'function') bspSubtitlesPersist();
    }

    function bspSsvPositionLabel(p) {
      const [v, h] = String(p || 'bot-left').split('-');
      const vv = { top: 'Haut', mid: 'Milieu', bot: 'Bas' }[v] || v;
      const hh = { left: 'gauche', center: 'centre', right: 'droite' }[h] || h;
      return vv + ' ' + hh;
    }

    // Construit tout l'espace (en-tête, aperçu, contenu, écrans).
    function bspSsvRender() {
      const el = bspSsvContainer();
      const sub = bspSsvSubOf(bspSsvEntry);
      if (!el) return;
      if (!sub) { bspSsvClose(); return; }
      el.replaceChildren();
      const outputs = bspSubtitleOutputList();
      if (!outputs.some(([id]) => id === bspSsvScreen)) bspSsvScreen = 'obs'; // écran retiré
      const shownSub = bspSsvPreviewSub(sub);

      // En-tête : fiche + « Modifier les paramètres »
      const head = document.createElement('div'); head.className = 'bsp-ssv__head';
      head.appendChild(bspSsvAvatarEl(sub, 'bsp-ssv__avatar'));
      const ident = document.createElement('div'); ident.className = 'bsp-ssv__ident';
      ident.appendChild(bspSsvBadgeEl(sub));
      const h2 = document.createElement('h2'); h2.textContent = bspSsvName(sub) || '—'; ident.appendChild(h2);
      if (sub.value && sub.label) { const s2 = document.createElement('span'); s2.className = 'sub'; s2.textContent = sub.label; ident.appendChild(s2); }
      head.appendChild(ident);
      const edit = document.createElement('button');
      edit.type = 'button'; edit.className = 'bsp-ssv__edit';
      edit.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z"/></svg>';
      edit.appendChild(document.createTextNode(bspSsvT('setlist_subtitle_edit', 'Modifier les paramètres')));
      edit.onclick = bspSsvEditSettings;
      head.appendChild(edit);
      el.appendChild(head);

      // Aperçu + Live global | Contenu
      const row = document.createElement('div'); row.className = 'bsp-ssv__row';
      const pv = document.createElement('section'); pv.className = 'bsp-ssv__preview';
      const pvHead = document.createElement('div'); pvHead.className = 'bsp-ssv__preview-head';
      const pvLabel = document.createElement('span'); pvLabel.className = 'bsp-ssv__label'; pvLabel.textContent = bspSsvT('setlist_subtitle_preview', 'Aperçu du sous-titre');
      const ptag = document.createElement('span'); ptag.className = 'bsp-ssv__ptag'; ptag.id = 'bsp-ssv-ptag';
      const scr = document.createElement('select'); scr.id = 'bsp-ssv-screen'; scr.className = 'bsp-ssv__input bsp-ssv__screen-pick';
      scr.title = bspSsvT('setlist_subtitle_pick', 'Écran à prévisualiser et à jouer');
      scr.setAttribute('aria-label', scr.title);
      outputs.forEach(([id, name]) => {
        const o = document.createElement('option'); o.value = id; o.textContent = name; o.selected = id === bspSsvScreen;
        scr.appendChild(o);
      });
      scr.onchange = () => bspSsvSetScreen(scr.value);
      pvHead.appendChild(pvLabel); pvHead.appendChild(ptag); pvHead.appendChild(scr);
      const stage = document.createElement('div'); stage.className = 'bsp-ssv__stage'; stage.id = 'bsp-ssv-stage';
      const btns = document.createElement('div'); btns.className = 'bsp-ssv__btns';
      const pBtn = document.createElement('button'); pBtn.type = 'button'; pBtn.id = 'bsp-ssv-preview-btn';
      const lBtn = document.createElement('button'); lBtn.type = 'button'; lBtn.id = 'bsp-ssv-live-btn';
      const aBtn = document.createElement('button'); aBtn.type = 'button'; aBtn.id = 'bsp-ssv-live-all-btn';
      btns.appendChild(pBtn); btns.appendChild(lBtn); btns.appendChild(aBtn);
      // Boutons AU-DESSUS de l'aperçu : toujours visibles sans faire défiler.
      pv.appendChild(pvHead); pv.appendChild(btns); pv.appendChild(stage);
      row.appendChild(pv);

      const ct = document.createElement('section'); ct.className = 'bsp-ssv__content';
      const ctLabel = document.createElement('span'); ctLabel.className = 'bsp-ssv__label'; ctLabel.textContent = bspSsvT('setlist_subtitle_content', 'Contenu');
      ct.appendChild(ctLabel);
      const mdl = (window.bspLtx && window.bspLtx.model(shownSub)) || null;
      const anim = mdl ? bspSubtitleT('subtitle_model_' + shownSub.preset.id, mdl.t) : shownSub.animMode === 'segmented' ? bspSsvT('setlist_subtitle_anim_seg', 'Segmentée') : ((shownSub.anim && shownSub.anim.template) || 'fade');
      // Catégorie / Libellé / Texte : modifiables directement ici (le reste via le pop-up).
      const typeSel = document.createElement('select');
      typeSel.id = 'bsp-ssv-in-type'; typeSel.className = 'bsp-ssv__input';
      (typeof BSP_SUBTITLE_TYPES !== 'undefined' ? BSP_SUBTITLE_TYPES : ['theme', 'speaker', 'officiant', 'note']).forEach((tp) => {
        const o = document.createElement('option'); o.value = tp; o.textContent = bspSubtitleTypeLabel(tp);
        if (tp === sub.type) o.selected = true;
        typeSel.appendChild(o);
      });
      typeSel.onchange = () => {
        const cur = bspSsvSubOf(bspSsvEntry);
        if (!cur || typeof bspSubtitleSetType !== 'function') return;
        bspSubtitleSetType(cur, typeSel.value); // couleur signature + libellé par défaut, persiste
      };
      ct.appendChild(bspSsvEditField(bspSsvT('setlist_subtitle_f_type', 'Catégorie'), typeSel));
      const labelIn = document.createElement('input');
      labelIn.type = 'text'; labelIn.id = 'bsp-ssv-in-label'; labelIn.className = 'bsp-ssv__input';
      labelIn.value = sub.label || ''; labelIn.autocomplete = 'off';
      labelIn.oninput = () => bspSsvEditText('label', labelIn.value);
      ct.appendChild(bspSsvEditField(bspSsvT('setlist_subtitle_f_label', 'Libellé'), labelIn));
      const valueIn = document.createElement('textarea');
      valueIn.id = 'bsp-ssv-in-value'; valueIn.className = 'bsp-ssv__input'; valueIn.rows = 2;
      valueIn.value = sub.value || '';
      valueIn.placeholder = bspSsvT('setlist_subtitle_value_ph', 'Nom, titre…');
      valueIn.oninput = () => bspSsvEditText('value', valueIn.value);
      ct.appendChild(bspSsvEditField(bspSsvT('setlist_subtitle_f_value', 'Texte'), valueIn));
      ct.appendChild(bspSsvField(bspSsvT('setlist_subtitle_f_photo', 'Photo'), (sub.image && sub.image.on && sub.image.ref) ? bspSsvT('setlist_subtitle_photo_yes', 'Oui (banque média)') : bspSsvT('setlist_subtitle_photo_no', 'Aucune')));
      ct.appendChild(bspSsvField(bspSsvT('setlist_subtitle_f_pos', 'Position'), bspSsvPositionLabel(shownSub.position)));
      ct.appendChild(bspSsvField(bspSsvT('setlist_subtitle_f_anim', 'Animation'), anim));
      const hint = document.createElement('span'); hint.className = 'bsp-ssv__hint';
      hint.textContent = bspSsvT('setlist_subtitle_hint2', 'Photo, position, animation et design : « Modifier les paramètres ».');
      ct.appendChild(hint);
      row.appendChild(ct);
      el.appendChild(row);

      // Affichage selon les écrans
      const sc = document.createElement('section'); sc.style.cssText = 'display:flex;flex-direction:column;gap:10px';
      const scLabel = document.createElement('span'); scLabel.className = 'bsp-ssv__label'; scLabel.textContent = bspSsvT('setlist_subtitle_screens', 'Affichage selon les écrans');
      const grid = document.createElement('div'); grid.className = 'bsp-ssv__screens'; grid.id = 'bsp-ssv-screens';
      sc.appendChild(scLabel); sc.appendChild(grid);
      el.appendChild(sc);

      pBtn.onclick = () => {
        const cur = bspSsvSubOf(bspSsvEntry);
        if (!cur) return;
        bspSubtitlePreviewToggle(stage, bspSsvPreviewSub(cur), pBtn);
        bspSsvPaintPreviewState();
      };
      lBtn.onclick = () => {
        const cur = bspSsvSubOf(bspSsvEntry);
        if (cur) bspSubtitleToggleLive(cur.id, bspSsvScreen);
      };
      aBtn.onclick = () => {
        const cur = bspSsvSubOf(bspSsvEntry);
        if (cur) bspSubtitleToggleLive(cur.id, 'all');
      };

      // Rendu statique initial de l'aperçu (atténué tant que l'aperçu n'est pas lancé).
      bspSubtitleRenderStage(stage, shownSub);
      bspSsvPaintPreviewState();
      bspSsvRefreshLive();
      if (typeof ResizeObserver === 'function') {
        if (bspSsvResizeObs) bspSsvResizeObs.disconnect();
        let raf = 0;
        bspSsvResizeObs = new ResizeObserver(() => {
          if (raf) cancelAnimationFrame(raf);
          raf = requestAnimationFrame(() => {
            raf = 0;
            const cur = bspSsvSubOf(bspSsvEntry);
            if (!cur) return;
            const st = document.getElementById('bsp-ssv-stage');
            if (st && !(st.querySelector('[data-sub-card]') && bspSubtitlePreviewTimer)) bspSubtitleRenderStage(st, bspSsvPreviewSub(cur));
            bspSsvRenderScreens();
          });
        });
        bspSsvResizeObs.observe(el);
      }
    }

    function bspSsvPaintPreviewState() {
      const on = typeof bspSubtitlePreviewOn !== 'undefined' && !!bspSubtitlePreviewOn;
      const stage = document.getElementById('bsp-ssv-stage');
      const ptag = document.getElementById('bsp-ssv-ptag');
      const pBtn = document.getElementById('bsp-ssv-preview-btn');
      if (stage) { stage.classList.toggle('is-on', on); stage.classList.toggle('is-dim', !on); }
      if (ptag) { ptag.classList.toggle('on', on); ptag.textContent = on ? bspSsvT('setlist_subtitle_preview_on', 'Aperçu actif') : bspSsvT('setlist_subtitle_preview_off', 'Aperçu inactif'); }
      if (pBtn && typeof bspStyleSubtitlePreviewBtn === 'function') bspStyleSubtitlePreviewBtn(pBtn);
    }

    // Cartes « par écran » : mini-vue de ce que l'écran affiche + Live isolé sur cet écran.
    function bspSsvRenderScreens() {
      const grid = document.getElementById('bsp-ssv-screens');
      const sub = bspSsvSubOf(bspSsvEntry);
      if (!grid || !sub) return;
      grid.replaceChildren();
      const outs = (typeof bspSubtitleOutputList === 'function') ? bspSubtitleOutputList() : [['obs', 'Live']];
      outs.forEach(([id, name]) => {
        const isoId = (bspSubtitleLiveByOutput && bspSubtitleLiveByOutput[id]) || null;
        const shownId = isoId || bspSubtitleLiveId || null;
        const shown = shownId ? bspGetSubtitle(shownId) : null;
        const mineIso = isoId === sub.id;
        const card = document.createElement('div'); card.className = 'bsp-ssv__screen';
        const h = document.createElement('div'); h.className = 'bsp-ssv__screen-head';
        const n = document.createElement('strong'); n.textContent = name; n.title = name;
        const k = document.createElement('span');
        k.textContent = id === 'obs' ? bspSsvT('setlist_subtitle_out_main', 'Principal') : (String(id).indexOf('remote') === 0 ? bspSsvT('setlist_subtitle_out_screen', 'Écran') : '');
        h.appendChild(n); h.appendChild(k);
        const mini = document.createElement('div'); mini.className = 'bsp-ssv__mini' + (shown ? ' is-live' : '');
        const st = document.createElement('div'); st.className = 'bsp-ssv__status';
        if (shown) {
          const mine = shown.id === sub.id;
          st.classList.toggle('mine', mine);
          st.textContent = mine
            ? (isoId ? bspSsvT('setlist_subtitle_st_iso', 'Diffusé ici (isolé)') : bspSsvT('setlist_subtitle_st_all', 'Diffusé (tous les écrans)'))
            : bspSsvT('setlist_subtitle_st_busy', 'Occupé par :') + ' ' + bspSubtitleTypeLabel(shown.type) + ' · ' + (bspSsvName(shown) || '—');
        } else {
          st.textContent = bspSsvT('setlist_subtitle_st_none', 'Aucun sous-titre');
        }
        const b = document.createElement('button'); b.type = 'button';
        const otherIso = isoId && !mineIso;
        b.className = 'bsp-st-btn live' + (mineIso ? ' on' : '') + (otherIso ? ' swap' : '');
        b.textContent = mineIso ? ('● ' + bspSsvT('setlist_subtitle_stop_here', 'Stop sur cet écran'))
          : (otherIso ? ('⇄ ' + bspSsvT('setlist_subtitle_replace_here', 'Remplacer sur cet écran')) : ('◉ ' + bspSsvT('setlist_subtitle_live_here', 'Live sur cet écran')));
        b.onclick = () => { const cur = bspSsvSubOf(bspSsvEntry); if (cur) bspSubtitleToggleLive(cur.id, id); };
        card.appendChild(h); card.appendChild(mini); card.appendChild(st); card.appendChild(b);
        grid.appendChild(card);
        if (shown) {
          const m = (typeof bspSubtitleMergeForOutput === 'function') ? bspSubtitleMergeForOutput(shown, id) : shown;
          bspSubtitleRenderStage(mini, m);
        }
      });
    }

    // État LIVE seulement (bouton global + écrans + badges de la setlist) — sans toucher à l'aperçu.
    function bspSsvRefreshLive() {
      const sub = bspSsvSubOf(bspSsvEntry);
      // Deux boutons distincts : l'écran choisi dans la liste, et tous les écrans à la fois.
      const where = bspSubtitleOutputList().find(([id]) => id === bspSsvScreen);
      [['bsp-ssv-live-btn', bspSsvScreen, where ? where[1] : bspSsvScreen], ['bsp-ssv-live-all-btn', 'all', bspSsvT('setlist_subtitle_all_screens', 'tous les écrans')]].forEach(([btnId, target, name]) => {
        const b = document.getElementById(btnId);
        if (!sub || !b || typeof bspStyleSubtitleLiveBtn !== 'function') return;
        const liveId = bspSubtitleLiveFor(target);
        bspStyleSubtitleLiveBtn(b, liveId === sub.id, liveId && liveId !== sub.id ? liveId : null);
        b.textContent = b.textContent + ' — ' + name;
      });
      if (sub) bspSsvRenderScreens();
    }
    // Appelé par subtitles.js à chaque changement d'état LIVE.
    function bspSetlistSubOnLiveChange() {
      if (bspSsvEntry) bspSsvRefreshLive();
      if (typeof sidebarTab !== 'undefined' && sidebarTab === 'schedule' && Array.isArray(schedule) && schedule.some(bspSsvIsEntry) && typeof renderSongs === 'function') renderSongs();
    }
    // Appelé par subtitles.js à chaque modification de la bibliothèque (pop-up, téléphone…).
    function bspSetlistSubOnLibraryChange() {
      if (bspSsvPersistTimer) clearTimeout(bspSsvPersistTimer);
      bspSsvPersistTimer = setTimeout(() => {
        bspSsvPersistTimer = 0;
        bspSetlistSubSyncSnapshots();
        if (bspSsvEntry) {
          if (!bspSsvSubOf(bspSsvEntry)) bspSsvClose();
          else if (!(bspSubtitlePreviewTimer)) {
            // Re-rendu SANS perdre la saisie en cours (champ + curseur restaurés).
            const ae = document.activeElement;
            const focusId = (ae && ae.id && ae.id.indexOf('bsp-ssv-in-') === 0) ? ae.id : '';
            const selS = focusId && typeof ae.selectionStart === 'number' ? ae.selectionStart : null;
            const selE = focusId && typeof ae.selectionEnd === 'number' ? ae.selectionEnd : null;
            const scroller = document.getElementById('bsp-ssv');
            const scrollTop = scroller ? scroller.scrollTop : 0;
            bspSsvRender();
            if (scroller) scroller.scrollTop = scrollTop;
            if (focusId) {
              const n = document.getElementById(focusId);
              if (n) { n.focus(); if (selS != null && typeof n.setSelectionRange === 'function') { try { n.setSelectionRange(selS, selE); } catch (_) {} } }
            }
          }
        }
        if (typeof sidebarTab !== 'undefined' && sidebarTab === 'schedule' && Array.isArray(schedule) && schedule.some(bspSsvIsEntry) && typeof renderSongs === 'function') renderSongs();
      }, 220);
    }

    window.bspAddSubtitleToSetlist = bspAddSubtitleToSetlist;
    window.bspOpenSetlistSubtitleMenu = bspOpenSetlistSubtitleMenu;
    window.bspSsvClose = bspSsvClose;
