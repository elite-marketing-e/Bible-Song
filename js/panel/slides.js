    // ===== DIAPOS PPTX / PDF — panneau =====
    // Onglet « Diapos » : bibliothèque à gauche, espace de projection à droite. Le serveur
    // (server/slides/) convertit les fichiers ; l'affichage est dans slides-display.js.
    //
    // UN SEUL CONTENU PAR ÉCRAN. live = { all, by } dit ce que chaque sortie montre :
    //   all : document projeté partout (ou null) · by[sortie] : un document, 'blank' (arrêté, écran
    //   vide) ou 'content' (le contenu normal, même si un document est projeté partout).
    // Projeter partout efface le chant/verset et les sous-titres ; projeter un chant, un verset ou
    // un sous-titre retire les diapos des écrans concernés. Seule exception : passer d'une strophe
    // à l'autre du chant DÉJÀ à l'antenne ne reprend pas un écran où l'on a mis des diapos.

    Object.assign(I18N.en, {
      ui_tab_slides: 'Slides', slides_import_short: 'Import',
      slides_empty_title: 'No document yet',
      slides_pick: 'Choose a document on the left.', slides_bad_pair: 'The server refused the pairing code. Open the panel with the new link shown on the main PC.', slides_no_server: 'The slide reader needs the app’s server. Open the panel from the EEAM_BibleSong Pro app.',
      slides_count: '{n} slides', slides_count_1: '1 slide', slides_pages: '{n} pages', slides_pages_1: '1 page', slides_converting: 'Preparing the slides…', slides_uploading: 'Importing… {n} %', slides_prog_wait: 'Waiting…', slides_prog_open: 'Opening the file…', slides_prog: 'Preparing {p} % · slide {n} of {total}', slides_cancel: 'Cancel the import', slides_cancelled: 'Import cancelled', slides_fonts_1: '1 missing font', slides_fonts_n: '{n} missing fonts', slides_fonts_text: 'Not on this PC: {names}. PowerPoint used another font instead, so the texts may look different.', slides_fonts_help: 'Install the font, close PowerPoint, then convert again. Or import the document as a PDF made on the PC where it looks right.', slides_fonts_redo: 'Convert again', slides_fonts_ok: 'Hide',
      slides_too_large: 'This file is too large (500 MB maximum).', slides_import_failed: 'The import failed. Try again.',
      slides_err_noppt: 'PowerPoint is not installed on this PC, so this file cannot be converted. Save it as a PDF, then import the PDF.', slides_err_convert: 'This document could not be converted. It may be protected by a password or damaged.', slides_err_reload: 'The last version could not be read. The previous one is still shown.', slides_retry: 'Try again',
      slides_edit: 'Edit the slide', slides_open_ppt: 'Open in PowerPoint', slides_open_ppt_done: 'Save in PowerPoint: the slides reload by themselves.', slides_open_ppt_local: 'This only works on the PC where the app runs.', slides_copy: 'Save a copy', slides_delete: 'Delete', slides_delete_confirm: 'Remove “{name}” from the app? Your original file is not touched.', slides_delete_live: 'This document is on a screen. Stop it first.', slides_to_setlist: '+ Setlist', slides_in_setlist: 'Document added to the setlist', slides_reloaded: 'Slides reloaded',
      slides_all: 'All screens', slides_project: 'Project', slides_replace: 'Replace', slides_stop: 'Stop', slides_everywhere: 'everywhere', slides_on: 'on {name}',
      slides_view_one: 'Slide', slides_view_grid: 'Grid', slides_prev: 'Previous slide', slides_next: 'Next slide', slides_fade: 'Fade', slides_none: 'None', slides_size: 'Size',
      slides_live_all: 'Live: all screens', slides_live_on: 'Live: {names}', slides_preview: 'Preview, not projected yet', slides_next_one: 'Next slide', slides_end: 'End', slides_all_slides: 'All slides: click to go there', slides_all_live: 'All slides: click to show, click again to empty the screen',
      slides_off: 'Screen empty: click the slide again to bring it back', slides_grid_live: 'A click shows the slide, a second click on it empties the screen.', slides_grid_pick: 'A click chooses the slide, a double-click opens it large.', slides_grid_drag: 'Drag to change the order.', slides_hidden: 'hidden', slides_video: 'video', slides_audio: 'sound',
      slides_media_video: 'Video on this slide', slides_media_audio: 'Sound on this slide', slides_loop: 'Loop', slides_loop_tip: 'Play again and again', slides_play: 'Play', slides_pause: 'Pause', slides_position: 'Position', slides_volume: 'Volume', slides_sound_on: 'Sound on', slides_warn_format: '“{name}”: this format cannot be played here (WMV, AVI, WMA…). In PowerPoint, replace it with an MP4 or MP3.', slides_warn_missing: '“{name}”: file not found. In PowerPoint, insert the file into the presentation instead of linking to it.', slides_warn_online: '“{name}”: online video, not playable here.',
      slides_edit_live: 'Editing slide {n}. The screens keep the old version until you save.', slides_edit_hint: 'Editing slide {n}. Click a text to write, pull the handles to resize it.', slides_edit_none: 'This slide has no editable text. Add one, or open it in PowerPoint.', slides_add_text: '+ Text', slides_new_text: 'New text', slides_smaller: 'Smaller text', slides_bigger: 'Larger text', slides_center: 'Centre', slides_remove_text: 'Delete', slides_undo: 'Undo', slides_discard: 'Discard', slides_save: 'Save', slides_saving: 'Saving…', slides_saved: 'Slide saved', slides_move: 'Move (arrow keys)', slides_text: 'Text',
      slides_locked: 'This document is open in PowerPoint. Close it there, then save again.', slides_changed: 'This document was just changed in PowerPoint. Discard your changes here, then start again on the new version.', slides_save_failed: 'The changes could not be saved.',
      slides_screens: 'What each screen shows right now', slides_clear_all: 'Clear everything', slides_nothing: 'Nothing', slides_song: 'Song', slides_verse: 'Verse', slides_subtitle: 'Subtitle', slides_back: 'Show the song again', slides_back_verse: 'Show the verse again', slides_missing: 'document not found', slides_setlist_kind: 'Slides'
    });
    Object.assign(I18N.fr, {
      ui_tab_slides: 'Diapos', slides_import_short: 'Importer',
      slides_empty_title: 'Aucun document',
      slides_pick: 'Choisis un document à gauche.', slides_bad_pair: 'Le serveur a refusé le code d’appairage. Ouvre le panneau avec le nouveau lien affiché sur le PC principal.', slides_no_server: 'Le lecteur de diapos a besoin du serveur de l’app. Ouvre le panneau depuis l’application EEAM_BibleSong Pro.',
      slides_count: '{n} diapos', slides_count_1: '1 diapo', slides_pages: '{n} pages', slides_pages_1: '1 page', slides_converting: 'Préparation des diapos…', slides_uploading: 'Import… {n} %', slides_prog_wait: 'En attente…', slides_prog_open: 'Ouverture du fichier…', slides_prog: 'Préparation {p} % · diapo {n} sur {total}', slides_cancel: 'Annuler l’import', slides_cancelled: 'Import annulé', slides_fonts_1: '1 police manquante', slides_fonts_n: '{n} polices manquantes', slides_fonts_text: 'Introuvable sur ce PC : {names}. PowerPoint a mis une autre police à la place : les textes peuvent être différents de l’original.', slides_fonts_help: 'Installe la police, ferme PowerPoint, puis reconvertis. Ou importe le document en PDF, créé sur le PC où il s’affiche bien.', slides_fonts_redo: 'Reconvertir', slides_fonts_ok: 'Masquer',
      slides_too_large: 'Ce fichier est trop lourd (500 Mo maximum).', slides_import_failed: 'L’import a échoué. Réessaie.',
      slides_err_noppt: 'PowerPoint n’est pas installé sur ce PC : ce fichier ne peut pas être converti. Enregistre-le en PDF, puis importe le PDF.', slides_err_convert: 'Ce document n’a pas pu être converti. Il est peut-être protégé par un mot de passe ou abîmé.', slides_err_reload: 'La dernière version n’a pas pu être lue. La précédente reste affichée.', slides_retry: 'Réessayer',
      slides_edit: 'Modifier la diapo', slides_open_ppt: 'Ouvrir dans PowerPoint', slides_open_ppt_done: 'Enregistre dans PowerPoint : les diapos se rechargent toutes seules.', slides_open_ppt_local: 'Possible seulement sur le PC où tourne l’application.', slides_copy: 'Enregistrer une copie', slides_delete: 'Supprimer', slides_delete_confirm: 'Retirer « {name} » de l’application ? Ton fichier d’origine n’est pas touché.', slides_delete_live: 'Ce document est sur un écran. Arrête-le d’abord.', slides_to_setlist: '+ Setlist', slides_in_setlist: 'Document ajouté à la setlist', slides_reloaded: 'Diapos rechargées',
      slides_all: 'Tous les écrans', slides_project: 'Projeter', slides_replace: 'Remplacer', slides_stop: 'Arrêter', slides_everywhere: 'partout', slides_on: 'sur {name}',
      slides_view_one: 'Diapo', slides_view_grid: 'Grille', slides_prev: 'Diapo précédente', slides_next: 'Diapo suivante', slides_fade: 'Fondu', slides_none: 'Aucun', slides_size: 'Taille',
      slides_live_all: 'En direct : tous les écrans', slides_live_on: 'En direct : {names}', slides_preview: 'Aperçu, pas encore projeté', slides_next_one: 'Diapo suivante', slides_end: 'Fin', slides_all_slides: 'Toutes les diapos : un clic pour y aller', slides_all_live: 'Toutes les diapos : un clic affiche, un second clic vide l’écran',
      slides_off: 'Écran vide : reclique sur la diapo pour la remettre', slides_grid_live: 'Un clic affiche la diapo, un second clic dessus vide l’écran.', slides_grid_pick: 'Un clic choisit la diapo, un double-clic l’ouvre en grand.', slides_grid_drag: 'Fais glisser pour changer l’ordre.', slides_hidden: 'masquée', slides_video: 'vidéo', slides_audio: 'son',
      slides_media_video: 'Vidéo de la diapo', slides_media_audio: 'Son de la diapo', slides_loop: 'Boucle', slides_loop_tip: 'Rejouer sans arrêt', slides_play: 'Lecture', slides_pause: 'Pause', slides_position: 'Position', slides_volume: 'Volume', slides_sound_on: 'Son sur', slides_warn_format: '« {name} » : ce format ne se lit pas ici (WMV, AVI, WMA…). Dans PowerPoint, remplace-le par un MP4 ou un MP3.', slides_warn_missing: '« {name} » : fichier introuvable. Dans PowerPoint, insère le fichier dans la présentation au lieu d’un lien.', slides_warn_online: '« {name} » : vidéo en ligne, non lisible ici.',
      slides_edit_live: 'Tu modifies la diapo {n}. Les écrans gardent l’ancienne version jusqu’à « Enregistrer ».', slides_edit_hint: 'Tu modifies la diapo {n}. Clique dans un texte pour écrire, tire les poignées pour l’agrandir.', slides_edit_none: 'Cette diapo n’a pas de texte modifiable. Ajoutes-en un, ou ouvre-la dans PowerPoint.', slides_add_text: '+ Texte', slides_new_text: 'Nouveau texte', slides_smaller: 'Texte plus petit', slides_bigger: 'Texte plus grand', slides_center: 'Centrer', slides_remove_text: 'Supprimer', slides_undo: 'Annuler', slides_discard: 'Abandonner', slides_save: 'Enregistrer', slides_saving: 'Enregistrement…', slides_saved: 'Diapo enregistrée', slides_move: 'Déplacer (flèches du clavier)', slides_text: 'Texte',
      slides_locked: 'Ce document est ouvert dans PowerPoint. Ferme-le là-bas, puis enregistre à nouveau.', slides_changed: 'Ce document vient d’être modifié dans PowerPoint. Abandonne tes changements ici, puis reprends sur la nouvelle version.', slides_save_failed: 'Les modifications n’ont pas pu être enregistrées.',
      slides_screens: 'Ce que montre chaque écran en ce moment', slides_clear_all: 'Tout effacer', slides_nothing: 'Rien', slides_song: 'Chant', slides_verse: 'Verset', slides_subtitle: 'Sous-titre', slides_back: 'Remettre le chant', slides_back_verse: 'Remettre le verset', slides_missing: 'document introuvable', slides_setlist_kind: 'Diapos'
    });

    const bspSl = {
      decks: [], full: {}, cur: null, idx: {}, target: 'all', fade: 600, view: 'one', tile: 230,
      vol: 0.8, sound: 'all', live: { all: null, by: {} }, off: {}, play: {}, loop: {}, dur: {}, fontsOk: {}, drafts: {}, busy: '', auto: {}, bad: {}, devices: [], ask: null, drag: false,
      tab: false, open: false, upload: null, loaded: false, offline: false, watchUntil: 0, sig: ''
    };
    (function () {
      const SL = bspSl;
      const PREF = 'bspSlidesPrefs', SESSION = 'bspSlidesLive';
      const T = (k, v) => { let s = t(k); Object.keys(v || {}).forEach((n) => { s = s.replace('{' + n + '}', v[n]); }); return s; };
      const $ = (id) => document.getElementById(id);
      const toast = (m) => { if (typeof showToast === 'function') showToast(m); };
      function h(tag, props, ...kids) {
        const e = document.createElement(tag);
        Object.entries(props || {}).forEach(([k, v]) => {
          if (v == null || v === false) return;
          if (k.startsWith('on')) e.addEventListener(k.slice(2), v);
          else if (k === 'class') e.className = v;
          else if (k === 'data') Object.assign(e.dataset, v);
          else if (k === 'style') e.style.cssText = v;
          else e.setAttribute(k, v === true ? '' : v);
        });
        kids.flat().forEach((c) => { if (c != null && c !== false) e.append(c); });
        return e;
      }

      // ── Préférences et état ──
      try {
        const p = JSON.parse(localStorage.getItem(PREF) || '{}');
        ['target', 'fade', 'view', 'tile', 'vol'].forEach((k) => { if (p[k] != null) SL[k] = p[k]; });
        if (p.loop && typeof p.loop === 'object') SL.loop = p.loop;
        if (p.fontsOk && typeof p.fontsOk === 'object') SL.fontsOk = p.fontsOk;
        if (p.voice) SL.sound = p.voice; // « sound » (v2.3.0) valait toujours « Live » : ignoré
      } catch (_) {}
      const savePrefs = () => { try { localStorage.setItem(PREF, JSON.stringify({ target: SL.target, fade: SL.fade, view: SL.view, tile: SL.tile, vol: SL.vol, voice: SL.sound, loop: SL.loop, fontsOk: SL.fontsOk })); } catch (_) {} };
      // sessionStorage : survit au rechargement du panneau (Ctrl+R), pas à la fermeture de l'app.
      try {
        const s = JSON.parse(sessionStorage.getItem(SESSION) || 'null');
        if (s && s.live) { SL.live = { all: s.live.all || null, by: s.live.by || {} }; SL.idx = s.idx || {}; SL.off = s.off || {}; SL.play = s.play || {}; SL.cur = s.cur || null; }
      } catch (_) {}
      const saveSession = () => { try { sessionStorage.setItem(SESSION, JSON.stringify({ live: SL.live, off: SL.off, idx: SL.idx, play: SL.play, cur: SL.cur })); } catch (_) {} };

      // ── Serveur ──
      const base = () => /^http/.test(location.protocol) ? '' : ((typeof bspMediaServerBase === 'function' && bspMediaServerBase()) || null);
      const absBase = () => /^http/.test(location.protocol) ? location.origin : (base() || '');
      const pair = () => encodeURIComponent((typeof getRemoteShowPairCode === 'function' && getRemoteShowPairCode()) || '');
      let kit = null; // vidéos, photos, copies : slides-media.js
      const api = (p, q) => base() + '/api/slides' + (p || '') + '?pair=' + pair() + (q || '');
      const fileUrl = (d, kind, f) => `/slides/${d.id}/${kind}/${f}`;
      const pic = (d, f) => (base() || '') + fileUrl(d, 'img', f);
      /** Code refusé : relit celui du serveur. Vrai s'il a changé (on peut réessayer). */
      async function freshPair() {
        const old = pair();
        if (typeof bspRefreshServerLanIps === 'function') await bspRefreshServerLanIps();
        return pair() !== old;
      }
      async function call(p, opts, q) {
        if (base() == null) throw Object.assign(new Error('offline'), { code: 'offline' });
        let r = await fetch(api(p, q), Object.assign({ cache: 'no-store' }, opts));
        if (r.status === 401 && await freshPair()) r = await fetch(api(p, q), Object.assign({ cache: 'no-store' }, opts));
        const j = await r.json().catch(() => ({}));
        if (!r.ok) throw Object.assign(new Error(j.error || r.status), { code: j.error });
        return j;
      }

      const deck = (id) => SL.full[id || SL.cur] || null;
      const slideOf = (d) => {
        if (!d || !d.slides.length) return null;
        return d.slides.find((s) => s.sid === SL.idx[d.id]) || d.slides.find((s) => !s.hidden) || d.slides[0];
      };
      const mkey = (d, s, m) => `${d.id}/${s.sid}/${m.id}`;
      /** En boucle ? Le choix fait ici (bouton « Boucle ») passe avant celui de PowerPoint. */
      const loopOf = (d, s, m) => !!kit.opt(d, s, m).loop;

      // ── Qui montre quoi ──
      const outputs = () => (typeof bspSubtitleOutputList === 'function' ? bspSubtitleOutputList() : [['obs', 'Live']]);
      const nameOf = (id) => (outputs().find((o) => o[0] === id) || [id, id])[1];
      const shownOn = (id) => { const v = SL.live.by[id]; return v === 'blank' || v === 'content' ? null : (v || SL.live.all || null); };
      const isBlank = (id) => SL.live.by[id] === 'blank';
      const contentLive = () => typeof isLive !== 'undefined' && !!(isLive && livePointer);
      const screenStopped = (id) => typeof bspScreensIsBlanked === 'function' && bspScreensIsBlanked(id);
      const subtitleOn = (id) => { try { return bspSubtitleLiveByOutput[id] || bspSubtitleLiveId || null; } catch (_) { return null; } };
      const deckLive = (id) => SL.live.all === id || Object.values(SL.live.by).includes(id);
      const anyLive = () => !!SL.live.all || Object.values(SL.live.by).some((v) => v !== 'blank' && v !== 'content');
      const targets = () => (SL.target === 'all' ? outputs().map((o) => o[0]) : [SL.target]);
      const busyOther = (id) => { const s = shownOn(id); if (s) return s !== SL.cur; return !!subtitleOn(id) || (contentLive() && !isBlank(id) && !screenStopped(id)); };

      // ── Lecture des vidéos : une horloge côté panneau, les écrans la suivent ──
      function posOf(k) {
        const p = SL.play[k]; if (!p) return 0;
        const [a, e] = kit.span(k), v = p.pos + (p.on ? Math.max(0, Date.now() - p.t0) / 1000 : 0);
        return Math.max(a, e && v >= e ? (p.loop ? a + (v - a) % (e - a) : e) : v);
      }
      const setPlay = (k, on, pos, loop) => { SL.play[k] = { on, pos, t0: Date.now(), loop: loop != null ? loop : !!(SL.play[k] && SL.play[k].loop) }; };
      function playState() {
        const o = {}, now = Date.now();
        Object.keys(SL.play).forEach((k) => {
          const p = SL.play[k], x = kit.find(k).o, [a, e] = kit.span(k), again = p.loop && e && p.pos + (now - p.t0) / 1000 >= e;
          o[k] = {
            on: p.on, pos: posOf(k), at: bspSlidesNow() + Math.max(0, p.t0 - now), loop: !!p.loop, a, b: x.b ? e : 0, end: x.end,
            fi: x.start === 'auto' && !again ? x.fi : 0, fo: x.end === 'image' ? 0 : x.fo, vol: x.mute ? 0 : x.vol != null ? x.vol : SL.vol
          };
        });
        return o;
      }
      /** La diapo arrive à l'antenne : départ automatique si PowerPoint le demande. */
      function armMedia(d) {
        const s = slideOf(d), was = {}, lv = deckLive(d.id);
        Object.keys(SL.play).forEach((k) => { if (k.startsWith(d.id + '/')) { was[k] = posOf(k); delete SL.play[k]; } });
        if (s) (s.media || []).forEach((m) => {
          if (!m.src) return;
          const k = mkey(d, s, m), o = kit.opt(d, s, m), [a, e] = kit.span(k, o), clip = kit.isClip(d);
          // Une vidéo part de l'endroit choisi dans l'aperçu ; un court délai laisse les écrans la charger.
          setPlay(k, o.start === 'auto' && lv, clip && was[k] && (!e || was[k] < e - 0.05) ? was[k] : a, o.loop);
          if (clip) SL.play[k].t0 += 800;
        });
      }

      // ── Diffusion : toujours l'état complet ──
      function payloadOf(id) {
        const d = deck(id), s = slideOf(d);
        if (!s) return null;
        if (SL.off[id]) return 'blank'; // second clic sur la diapo : écran vide, prêt à revenir
        const i = d.slides.indexOf(s), next = d.slides.slice(i + 1).find((x) => !x.hidden);
        const clip = kit.isClip(d), kind = clip || kit.isPhotos(d) ? d.type : '';
        const fit = clip ? kit.opt(d, s, s.media[0]).fit : kind ? kit.photoOpt(d).fit : '';
        return {
          key: kind ? `${d.id}/${clip ? s.media[0].src : s.img}/${fit}` : `${d.id}/${s.sid}/${s.img}`, kind, fit, img: s.img ? fileUrl(d, 'img', s.img) : '', ar: s.ar || d.ar || 16 / 9,
          media: (s.media || []).filter((m) => m.src).map((m) => ({ key: mkey(d, s, m), kind: m.kind, src: fileUrl(d, 'media', m.src), x: m.x, y: m.y, w: m.w, h: m.h, loop: loopOf(d, s, m) })),
          next: next ? fileUrl(d, 'img', next.img) : ''
        };
      }
      /** Écran choisi pour le son, sauf s'il ne montre pas de diapo : jamais de vidéo sans son. */
      const voiceOf = () => (SL.sound !== 'all' && shownOn(SL.sound) ? SL.sound : 'all');
      async function broadcast(fade) {
        Object.keys(SL.off).forEach((id) => { if (!deckLive(id)) delete SL.off[id]; });
        saveSession();
        // Après un rechargement du panneau, les documents à l'antenne ne sont pas encore relus.
        const need = [SL.live.all, ...Object.values(SL.live.by)].filter((v) => v && v !== 'blank' && v !== 'content' && !SL.full[v]);
        if (need.length) {
          const r = await Promise.all(need.map((id) => loadDeck(id).then(() => null, (e) => e)));
          if (r.some((e) => e && e.code !== 'unknown')) return false; // serveur pas prêt : on ne touche à rien
          need.forEach((id) => { if (!SL.full[id]) forget(id); });
        }
        const by = {};
        Object.keys(SL.live.by).forEach((id) => { const v = SL.live.by[id]; by[id] = v === 'blank' ? 'blank' : v === 'content' ? null : payloadOf(v); });
        const msg = {
          type: 'SLIDES', proto: 1, sender: 'control', ts: Date.now(), seq: nextSeq(), base: absBase(),
          all: SL.live.all ? payloadOf(SL.live.all) : null, by,
          fade: fade != null ? fade : SL.fade, play: playState(), sound: voiceOf(), vol: SL.vol
        };
        broadcastMessage(msg);
        return true;
      }
      const forget = (id) => { if (SL.live.all === id) SL.live.all = null; Object.keys(SL.live.by).forEach((k) => { if (SL.live.by[k] === id) delete SL.live.by[k]; }); };
      const changed = (fade) => { broadcast(fade); render(); if (typeof bspPhoneScheduleSyncBroadcast === 'function') bspPhoneScheduleSyncBroadcast(); refreshSetlist(); };
      const refreshSetlist = () => { if (typeof sidebarTab !== 'undefined' && sidebarTab === 'schedule' && typeof renderSongs === 'function') renderSongs(); };

      function project(id, target) {
        const d = deck(id); if (!d || !slideOf(d)) return;
        target = target || SL.target;
        const wasLive = deckLive(d.id);
        if (SL.off[d.id]) toggleOff(d);
        if (target === 'all') {
          SL.live = { all: d.id, by: {} };
          // Un écran arrêté à la main dans « Écrans » le reste, comme pour un chant.
          outputs().forEach((o) => { if (screenStopped(o[0])) SL.live.by[o[0]] = 'blank'; });
        }
        else {
          SL.live.by[target] = d.id;
          // Écran arrêté à la main dans « Écrans » : projeter dessus le remet en service.
          if (screenStopped(target)) { delete bspScreensBlanked[target]; if (typeof bspScreensRenderChips === 'function') bspScreensRenderChips(); }
        }
        if (!wasLive) armMedia(d);
        if (typeof bspTimerOnOther === 'function') bspTimerOnOther(target); // le minuteur à fond plein laisse la place
        // Les diapos partent d'abord : elles couvrent l'écran pendant que l'ancien contenu sort.
        changed();
        if (target === 'all') {
          if (contentLive()) clearOutput({ keepSlides: true, fade: SL.fade > 0, transitionDuration: Math.max(0.05, SL.fade / 1000) });
          if (typeof bspSubtitleHideAll === 'function') bspSubtitleHideAll({ silent: true });
        } else if (typeof bspSubtitleLiveByOutput !== 'undefined' && bspSubtitleLiveByOutput[target]) {
          delete bspSubtitleLiveByOutput[target];
          bspSubtitleBroadcast('hide', null, target);
          bspSubtitleRefreshLiveUi();
        }
        render();
      }
      /** Arrêter = écran vide. Si un chant tourne ailleurs, il ne revient pas tout seul ici. */
      function stop(target) {
        const under = (id) => contentLive() || !!subtitleOn(id) || !!SL.live.all;
        if (target === 'all') {
          const shown = outputs().map((o) => o[0]).filter(shownOn);
          SL.live.all = null;
          shown.forEach((id) => { if (contentLive() || subtitleOn(id)) SL.live.by[id] = 'blank'; else delete SL.live.by[id]; });
          Object.keys(SL.live.by).forEach((id) => { if (SL.live.by[id] !== 'blank') delete SL.live.by[id]; });
        } else if (under(target)) SL.live.by[target] = 'blank';
        else delete SL.live.by[target];
        Object.keys(SL.play).forEach((k) => { if (!deckLive(k.split('/')[0])) { SL.play[k] = { on: false, pos: 0, t0: Date.now(), loop: SL.play[k].loop }; } });
        changed();
      }
      /** Vidéo terminée : les écrans qui la montrent se vident, ou passent à la suite. */
      function leaveDeck(id) {
        const on = outputs().map((o) => o[0]).filter((o) => shownOn(o) === id), all = SL.live.all === id;
        if (all) SL.live.all = null;
        on.forEach((o) => { if (contentLive() || subtitleOn(o) || SL.live.all) SL.live.by[o] = 'blank'; else delete SL.live.by[o]; });
        return all ? ['all'] : on;
      }
      async function finished(k) {
        const { d, s, o } = kit.find(k), p = SL.play[k]; if (!d || !p) return;
        const lv = deckLive(d.id) && !SL.off[d.id];
        if (o.end === 'debut' || (lv && o.end !== 'image')) p.pos = kit.span(k, o)[0];
        if (!lv || o.end === 'image') return;
        if (o.end === 'debut') { broadcast(); return; }
        if (o.end === 'suite') {
          if (!kit.isClip(d)) { step(1, d.id); return; }
          const n = SL.decks[SL.decks.findIndex((x) => x.id === d.id) + 1];
          if (n && n.status === 'ready' && !n.missing) {
            try { if (!SL.full[n.id]) await loadDeck(n.id); } catch (_) {}
            if (deck(n.id) && slideOf(deck(n.id)) && deckLive(d.id)) {
              const to = SL.live.all === d.id ? ['all'] : outputs().map((x) => x[0]).filter((x) => shownOn(x) === d.id);
              if (SL.cur === d.id) SL.cur = n.id;
              to.forEach((x) => project(n.id, x)); return;
            }
          }
        }
        leaveDeck(d.id); changed();
      }
      /** Vide l'écran sans quitter la diapo, ou la remet. La vidéo se met en pause puis reprend. */
      function toggleOff(d) {
        const off = !SL.off[d.id], s = slideOf(d);
        if (off) SL.off[d.id] = true; else delete SL.off[d.id];
        (s.media || []).forEach((m) => {
          const k = mkey(d, s, m), p = SL.play[k]; if (!p) return;
          if (off) { const on = p.on; setPlay(k, false, posOf(k)); SL.play[k].back = on; }
          else if (p.back) setPlay(k, true, p.pos);
        });
      }
      /** Clic sur une vignette. Comme pour les chants : recliquer sur la diapo à l'antenne vide
       *  l'écran, recliquer encore la remet, cliquer sur une autre affiche celle-là. */
      function pick(sid) {
        const d = deck(); if (!d) return;
        if (SL.drafts[d.id] || !deckLive(d.id) || slideOf(d).sid !== sid) { go(sid); return; }
        toggleOff(d);
        changed();
      }
      function go(sid, opts) {
        const d = deck(); if (!d) return;
        const dr = SL.drafts[d.id];
        if (dr) { dr.sid = sid; dr.sel = -1; render(); return; }
        if (!d.slides.some((s) => s.sid === sid)) return;
        if (slideOf(d).sid === sid && !(opts && opts.force)) return;
        showSlide(d, sid);
      }
      function step(n, id) {
        const d = deck(id); if (!d) return;
        const dr = SL.drafts[d.id];
        const list = d.slides.filter((s) => !s.hidden || s === slideOf(d) || dr);
        const at = list.findIndex((s) => s.sid === (dr && !id ? dr.sid : slideOf(d).sid));
        const s = list[at + n];
        if (!s) return;
        if (!id || id === SL.cur) go(s.sid);
        else showSlide(d, s.sid);
      }
      /** Affiche une diapo d'un document, même s'il n'est pas ouvert dans le panneau (diaporama). */
      function showSlide(d, sid) {
        SL.idx[d.id] = sid; delete SL.off[d.id]; kit.nudge(d.id); armMedia(d);
        if (deckLive(d.id)) changed(); else { saveSession(); render(); }
      }

      // ── Points d'entrée appelés par le reste du panneau ──
      window.bspSlidesReplay = () => { broadcast(0); };
      /** Un chant ou un verset est projeté volontairement (projectLive). */
      window.bspSlidesOnContent = function (sameItem, navigation) {
        if (!SL.live.all && !Object.keys(SL.live.by).length) return;
        // Strophe suivante du même chant : l'écran qui montre les diapos (ou arrêté) le reste.
        if (sameItem && navigation) return;
        SL.live = { all: null, by: {} };
        changed();
      };
      window.bspSlidesOnSubtitle = function (target) {
        if (target === 'all') { if (!SL.live.all && !Object.keys(SL.live.by).length) return; SL.live = { all: null, by: {} }; }
        else if (SL.live.all) SL.live.by[target] = 'content';
        else if (SL.live.by[target]) delete SL.live.by[target];
        else return;
        changed();
      };
      /** « Effacer » : renvoie true si des diapos ont été retirées. */
      window.bspSlidesClear = function () {
        const had = anyLive();
        if (!had && !Object.keys(SL.live.by).length) return false;
        SL.live = { all: null, by: {} };
        Object.values(SL.play).forEach((p) => { p.on = false; p.pos = 0; });
        changed();
        return had;
      };
      /** Le minuteur couvre cet écran : vide dessous, pour que rien ne revienne à son arrêt. */
      window.bspSlidesBlank = function (id) {
        if (contentLive() || subtitleOn(id) || SL.live.all) SL.live.by[id] = 'blank';
        else if (SL.live.by[id]) delete SL.live.by[id];
        else return;
        changed();
      };
      window.bspSlidesOnScreenStop = function (id, stopped) {
        if (stopped && shownOn(id)) SL.live.by[id] = 'blank';
        else if (!stopped && isBlank(id)) delete SL.live.by[id];
        else return;
        changed();
      };
      window.bspSlidesPhoneState = function () {
        const o = {};
        [SL.live.all, ...Object.values(SL.live.by)].forEach((id) => {
          const d = id && SL.full[id]; if (!d || o[id]) return;
          o[id] = { n: d.slides.indexOf(slideOf(d)) + 1, count: d.slides.length };
        });
        return o;
      };
      window.bspSlidesPhoneAction = async function (id, action) {
        if (!SL.full[id]) { try { await loadDeck(id); } catch (_) { return; } }
        if (action === 'next' || action === 'prev') step(action === 'next' ? 1 : -1, id);
        else if (deckLive(id)) stop('all'); else project(id, 'all');
        if (SL.open) render();
      };

      // ── Chargement ──
      async function loadDeck(id) { const d = await call('/' + id); SL.full[id] = d; return d; }
      const fetching = new Set();
      function fetchNow(id) {
        if (fetching.has(id)) return; fetching.add(id);
        loadDeck(id).then(() => { fetching.delete(id); render(); }, () => setTimeout(() => fetching.delete(id), 1500));
      }
      let timer = 0, polling = false;
      async function poll() {
        if (polling) return; polling = true;
        let conv = false;
        try {
          const r = await call('');
          SL.offline = false; SL.loaded = true;
          // L'avancement ne compte pas : il se met à jour sur place, sans redessiner l'espace de travail.
          const sig = JSON.stringify([r.decks.map((d) => Object.assign({}, d, { progress: null })), kit.copySig.call(null, SL.devices = r.devices || [])]);
          const before = new Map(SL.decks.map((d) => [d.id, d.status]));
          const moved = sig !== SL.sig; SL.sig = sig; SL.decks = r.decks;
          conv = r.decks.some((d) => d.status === 'converting');
          syncProgress(); kit.syncCopies();
          for (const s of r.decks) {
            const was = before.get(s.id);
            if (was === 'converting' && s.status === 'ready' && fontsMissing(s).length) toast(s.name + ' — ' + fontsTitle(s));
            const mine = SL.full[s.id];
            if (s.status !== 'ready' || (mine && mine.rev === s.rev)) continue;
            if (!mine && s.id !== SL.cur && !deckLive(s.id)) continue;
            await loadDeck(s.id);
            if (mine && !SL.busy && !s.info && !kit.isPhotos(s)) toast(t('slides_reloaded'));
            if (deckLive(s.id)) broadcast();
          }
          Object.keys(SL.full).forEach((id) => { if (!r.decks.some((d) => d.id === id)) { delete SL.full[id]; if (deckLive(id)) { forget(id); broadcast(); } } });
          if (SL.cur && !r.decks.some((d) => d.id === SL.cur)) SL.cur = null;
          if (!SL.cur && SL.tab && r.decks.length) { SL.cur = r.decks[0].id; if (r.decks[0].status === 'ready') await loadDeck(SL.cur); }
          if (moved) { render(); refreshSetlist(); }
        } catch (e) {
          const why = e && e.code === 'pair' ? 'pair' : 'server';
          if (!SL.loaded && SL.offline !== why) { SL.offline = why; render(); }
        }
        polling = false;
        clearTimeout(timer);
        if (SL.tab || SL.open || conv || anyLive() || SL.devices.some((v) => v.online && v.rate) || Date.now() < SL.watchUntil) timer = setTimeout(poll, conv || SL.devices.some((v) => v.rate) ? 1000 : 3000);
      }

      // ── Import ──
      function importFiles(files, into) {
        const g = kit.sortFiles([...(files || [])]);
        const list = [...g.clips, ...g.docs];
        const next = async () => {
          const f = list.shift();
          if (!f) { if (g.photos.length && base() != null) await kit.importPhotos(g.photos.splice(0), into && into.photos ? deck(into.photos) : null); return; }
          const clip = kit.sortFiles([f]).clips.length > 0;
          if (!clip && !/\.(pptx|ppsx|pptm|ppt|pps|pdf)$/i.test(f.name)) { toast(T('slides_bad_type', { name: f.name })); next(); return; }
          if (clip && base() != null && await kit.linkClip(f, into && into.clip)) { poll(); next(); return; }
          if (!clip && f.size > 500 * 1048576) { toast(t('slides_too_large')); next(); return; }
          if (base() == null) { toast(t('slides_no_server')); return; }
          // XMLHttpRequest : le seul moyen simple d'avoir la progression de l'envoi.
          const send = (again) => {
          const x = new XMLHttpRequest();
          let stopped = false;
          SL.upload = { name: f.name, pct: 0, cancel: () => { stopped = true; x.abort(); } }; render();
          x.upload.onprogress = (e) => { if (e.lengthComputable) { SL.upload.pct = Math.round(e.loaded / e.total * 100); const o = $('bsp-sl-up'); if (o) o.textContent = T('slides_uploading', { n: SL.upload.pct }); setBar($('bsp-sl-upbar'), SL.upload.pct); } };
          x.onloadend = async () => {
            if (stopped) { SL.upload = null; toast(t('slides_cancelled')); render(); next(); return; }
            if ((x.status === 401 || !x.status) && !again && await freshPair()) { send(true); return; }
            SL.upload = null;
            let j = {}; try { j = JSON.parse(x.responseText); } catch (_) {}
            if (x.status === 200) { if (clip) kit.fresh(j, true); SL.cur = j.id; SL.decks = SL.decks.filter((y) => y.id !== j.id); SL.decks.unshift(j); if (SL.tab) openWorkspace(); }
            else if (['type', 'content'].includes(j.error)) toast(T('slides_bad_type', { name: f.name }));
            else toast(t(j.error === 'space' ? 'clip_space' : j.error === 'too-large' ? 'slides_too_large' : j.error === 'pair' ? 'slides_bad_pair' : 'slides_import_failed'));
            render(); poll(); next();
          };
          x.open('POST', api('', '&name=' + encodeURIComponent(f.name)));
          x.send(f);
          };
          send(false);
        };
        next();
      }
      let pickInto = null;
      function pickFile(into) {
        pickInto = into && !into.type ? into : null;
        let i = $('bsp-sl-file');
        if (!i) { i = h('input', { type: 'file', id: 'bsp-sl-file', multiple: true, style: 'display:none', onchange: () => { importFiles(i.files, pickInto); i.value = ''; } }); document.body.append(i); }
        i.accept = pickInto && pickInto.clip ? '.mp4,.m4v,.mov,.webm,.mkv' : pickInto ? 'image/*' : '.pptx,.ppsx,.pptm,.ppt,.pps,.pdf,.mp4,.m4v,.mov,.webm,.mkv,.jpg,.jpeg,.png,.webp,.gif,.bmp,.avif';
        i.click();
      }
      // Glisser-déposer un fichier n'importe où quand l'onglet Diapos est ouvert.
      const hasFiles = (e) => SL.tab && e.dataTransfer && [...e.dataTransfer.types].includes('Files');
      document.addEventListener('dragover', (e) => { if (!hasFiles(e)) return; e.preventDefault(); e.stopPropagation(); document.body.classList.add('bsp-sl-drag'); }, true);
      document.addEventListener('dragleave', (e) => { if (!e.relatedTarget) document.body.classList.remove('bsp-sl-drag'); }, true);
      document.addEventListener('drop', (e) => { document.body.classList.remove('bsp-sl-drag'); if (!hasFiles(e)) return; e.preventDefault(); e.stopPropagation(); importFiles(e.dataTransfer.files); }, true);

      // ── Ouverture / fermeture ──
      window.bspSlidesOpenTab = function () {
        if (typeof bspSsvClose === 'function') bspSsvClose();
        SL.tab = true;
        document.querySelectorAll('.sidebar-tabs .tab').forEach((x) => x.classList.toggle('active', x.id === 'tab-slides'));
        document.querySelectorAll('#page-nav-bar .page-nav-btn[data-side-tab]').forEach((b) => b.classList.toggle('active', b.dataset.sideTab === 'slides'));
        $('sidebar').classList.add('bsp-sl-tab');
        if (!SL.cur && SL.decks.length) SL.cur = SL.decks[0].id;
        openWorkspace(); poll();
      };
      function openWorkspace() {
        SL.open = true;
        $('editor-container').classList.add('bsp-sl-on');
        document.body.classList.add('bsp-sl-open');
        render(); poll();
      }
      /** Ouvre un document depuis la setlist : la setlist reste affichée à gauche. */
      window.bspSlidesOpenEntry = function (entry) {
        if (typeof bspSsvClose === 'function') bspSsvClose();
        if (SL.loaded && !SL.decks.some((d) => d.id === entry.deckId)) { toast((entry.title || '') + ' — ' + t('slides_missing')); return; }
        SL.cur = entry.deckId;
        openWorkspace(); refreshSetlist();
      };
      window.bspSlidesClose = function () {
        if (!SL.open && !SL.tab) return;
        SL.open = SL.tab = false;
        $('sidebar').classList.remove('bsp-sl-tab');
        $('editor-container').classList.remove('bsp-sl-on');
        document.body.classList.remove('bsp-sl-open');
        const w = $('bsp-slw'); if (w) { w.querySelectorAll('video,audio').forEach((v) => v.pause()); w.replaceChildren(); }
      };

      // ── Modification sur la diapo ──
      const EDIT = ['id', 't', 'x', 'y', 'w', 'h', 'f', 'al', 'font', 'b', 'i', 'color', 'va', 'ml', 'mr', 'mt', 'mb', 'ls', 'rot'];
      const newId = () => 'n' + Math.random().toString(36).slice(2, 9);
      function startEdit() {
        const d = deck(); if (!d || !d.editable) return;
        SL.view = 'one';
        SL.drafts[d.id] = {
          sid: slideOf(d).sid, rev: d.rev, sel: -1, undo: [],
          slides: Object.fromEntries(d.slides.map((s) => [s.sid, (s.boxes || []).map((b) => Object.fromEntries(EDIT.map((k) => [k, b[k]])))]))
        };
        render();
      }
      const draft = () => SL.drafts[SL.cur] || null;
      const boxes = () => { const r = draft(); return r ? r.slides[r.sid] || (r.slides[r.sid] = []) : []; };
      const lim = (v, a, b) => Math.max(a, Math.min(b, v));
      function keep() { const r = draft(); r.undo.push([r.sid, JSON.stringify(r.slides)]); if (r.undo.length > 60) r.undo.shift(); const u = $('bsp-sl-undo'); if (u) u.disabled = false; }
      function undo() { const r = draft(), u = r && r.undo.pop(); if (!u) return; r.sid = u[0]; r.slides = JSON.parse(u[1]); r.sel = -1; render(); }
      function tool(k) {
        const r = draft(), B = boxes(), o = B[r.sel];
        if (k !== 'add' && !o) return;
        keep();
        if (k === 'add') {
          const like = B[B.length - 1];
          B.push({ id: newId(), t: t('slides_new_text'), x: 25, y: 42, w: 50, h: 12, f: 3.5, al: 'left', font: like ? like.font : 'Calibri', b: false, i: false, color: like ? like.color : guessInk(), va: 'top', ml: 0.75, mr: 0.75, mt: 0.375, mb: 0.375, ls: 1, rot: 0 });
          r.sel = B.length - 1;
        }
        if (k === 'del') { B.splice(r.sel, 1); r.sel = -1; }
        if (k === 'small') o.f = Math.max(0.5, o.f / 1.1);
        if (k === 'big') o.f = Math.min(30, o.f * 1.1);
        if (k === 'center') o.al = o.al === 'center' ? 'left' : 'center';
        render();
      }
      /** Couleur lisible pour un nouveau texte sur une diapo sans texte. */
      function guessInk() {
        try {
          const img = document.querySelector('#bsp-sl-big img'), c = document.createElement('canvas'); c.width = c.height = 8;
          const g = c.getContext('2d'); g.drawImage(img, 0, 0, 8, 8);
          const p = g.getImageData(0, 0, 8, 8).data; let sum = 0;
          for (let i = 0; i < p.length; i += 4) sum += p[i] * 0.3 + p[i + 1] * 0.59 + p[i + 2] * 0.11;
          return sum / 64 > 128 ? '#1c1c1e' : '#ffffff';
        } catch (_) { return '#1c1c1e'; }
      }
      const near = (a, b) => Math.abs(a - b) < 0.005;
      function diff() {
        const d = deck(), r = draft();
        return d.slides.map((s) => {
          const now = r.slides[s.sid] || [], was = s.boxes || [];
          const out = { id: s.sid, deleted: was.filter((b) => !now.some((n) => n.id === b.id)).map((b) => b.id), boxes: [] };
          now.forEach((n) => {
            const o = was.find((b) => b.id === n.id);
            if (!o) { if (n.t.trim()) out.boxes.push({ isNew: true, t: n.t, x: n.x, y: n.y, w: n.w, h: n.h, f: n.f, al: n.al, color: n.color }); return; }
            const c = { id: n.id };
            if (n.t !== o.t) c.t = n.t;
            if (!near(n.x, o.x) || !near(n.y, o.y) || !near(n.w, o.w) || !near(n.h, o.h)) Object.assign(c, { geom: true, x: n.x, y: n.y, w: n.w, h: n.h });
            if (!near(n.f, o.f)) c.scale = n.f / o.f;
            if (n.al !== o.al) c.al = n.al;
            if (Object.keys(c).length > 1) out.boxes.push(c);
          });
          return out;
        }).filter((s) => s.deleted.length || s.boxes.length);
      }
      async function send(body, id) {
        const d = SL.full[id];
        SL.busy = id; render();
        try {
          SL.full[id] = await call('/' + id + '/edits', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
          SL.busy = '';
          if (deckLive(id)) broadcast();
          return true;
        } catch (e) {
          SL.busy = ''; SL.full[id] = d;
          toast(t(e.code === 'locked' ? 'slides_locked' : e.code === 'changed' ? 'slides_changed' : 'slides_save_failed'));
          return false;
        } finally { render(); poll(); }
      }
      async function saveEdit() {
        const id = SL.cur, r = draft(); if (!r || SL.busy) return;
        const slides = diff();
        if (!slides.length) { discard(); return; }
        if (r.rev !== deck().rev) { toast(t('slides_changed')); return; }
        if (await send({ slides }, id)) {
          delete SL.drafts[id];
          // Pas à l'antenne : on reste sur la diapo modifiée. À l'antenne : l'écran ne saute pas.
          if (!deckLive(id)) SL.idx[id] = r.sid;
          toast(t('slides_saved')); render();
        }
      }
      function discard() { delete SL.drafts[SL.cur]; render(); }
      async function reorder(from, to) {
        const d = deck(); if (!d || SL.busy || from === to) return;
        const cur = slideOf(d).sid; SL.idx[d.id] = cur;
        const list = d.slides.slice(); list.splice(to, 0, list.splice(from, 1)[0]);
        SL.full[d.id] = Object.assign({}, d, { slides: list });
        const ok = await send({ order: list.map((s) => s.sid) }, d.id);
        if (!ok) { SL.full[d.id] = d; render(); }
      }

      const boxCss = (o) => `left:${o.x}%;top:${o.y}%;width:${o.w}%;height:${o.h}%;${o.rot ? `transform:rotate(${o.rot}deg);` : ''}justify-content:${{ middle: 'center', bottom: 'flex-end' }[o.va] || 'flex-start'};padding:${o.mt}cqw ${o.mr}cqw ${o.mb}cqw ${o.ml}cqw;font-size:${o.f}cqw;line-height:${(1.2 * (o.ls || 1)).toFixed(2)};text-align:${o.al};color:${o.color};font-family:"${String(o.font || '').replace(/["\\;]/g, '')}",Calibri,sans-serif;font-weight:${o.b ? 700 : 400};font-style:${o.i ? 'italic' : 'normal'}`;
      const HANDLES = [['0', '0', 'nw'], ['100', '0', 'ne'], ['100', '50', 'e'], ['100', '100', 'se'], ['50', '100', 's'], ['0', '100', 'sw'], ['0', '50', 'w']];
      function editor(d) {
        const r = draft(), s = d.slides.find((x) => x.sid === r.sid) || slideOf(d);
        const st = h('div', { class: 'bsp-sl-st is-edit', id: 'bsp-sl-big', style: `aspect-ratio:${s.ar || d.ar}` }, h('img', { src: pic(d, s.bg || s.img), alt: '', draggable: 'false' }));
        const pick = (n) => {
          r.sel = n;
          st.querySelectorAll('.bsp-sl-bx').forEach((e, j) => e.classList.toggle('sel', j === n));
          document.querySelectorAll('#bsp-slw [data-needsel]').forEach((b) => { b.disabled = n < 0; });
        };
        boxes().forEach((o, n) => {
          const txt = h('div', { class: 't', contenteditable: 'plaintext-only', role: 'textbox', 'aria-multiline': 'true', 'aria-label': t('slides_text') });
          txt.textContent = o.t;
          let typing = false;
          txt.addEventListener('focus', () => pick(n));
          txt.addEventListener('beforeinput', () => { if (!typing) { typing = true; keep(); } });
          txt.addEventListener('blur', () => { typing = false; });
          txt.addEventListener('input', () => { o.t = txt.innerText.replace(/\r/g, '').replace(/\n$/, ''); });
          const bx = h('div', { class: 'bsp-sl-bx', style: boxCss(o) }, txt,
            h('button', { type: 'button', class: 'mv', 'aria-label': t('slides_move'), title: t('slides_move') }, '✥'),
            HANDLES.map((p) => h('button', { type: 'button', class: 'h', tabindex: '-1', 'aria-hidden': 'true', data: { h: p[2] }, style: `left:calc(${p[0]}% - 8px);top:calc(${p[1]}% - 8px);cursor:${p[2]}-resize` })));
          bx.addEventListener('pointerdown', (e) => {
            pick(n);
            const b = e.target.closest('button'); if (!b) return;
            e.preventDefault(); b.focus(); keep();
            const z = Object.assign({}, o), R = st.getBoundingClientRect(), X = e.clientX, Y = e.clientY, H = b.dataset.h || '';
            b.setPointerCapture(e.pointerId);
            b.onpointermove = (m) => {
              const dx = (m.clientX - X) / R.width * 100, dy = (m.clientY - Y) / R.height * 100;
              if (!H) { o.x = lim(z.x + dx, -z.w + 5, 95); o.y = lim(z.y + dy, -z.h + 5, 95); }
              if (H.includes('e')) o.w = Math.max(4, z.w + dx);
              if (H.includes('s')) o.h = Math.max(3, z.h + dy);
              if (H.includes('w')) { o.w = Math.max(4, z.w - dx); o.x = z.x + z.w - o.w; }
              if (H.includes('n')) { o.h = Math.max(3, z.h - dy); o.y = z.y + z.h - o.h; }
              bx.style.cssText = boxCss(o);
            };
            b.onpointerup = b.onpointercancel = () => { b.onpointermove = null; };
          });
          bx.querySelector('.mv').addEventListener('keydown', (e) => {
            const v = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
            if (e.key === 'Delete') { tool('del'); return; }
            if (!v) return;
            e.preventDefault(); keep(); o.x += v[0]; o.y += v[1]; bx.style.cssText = boxCss(o);
          });
          st.append(bx);
        });
        st.addEventListener('pointerdown', (e) => { if (!e.target.closest('.bsp-sl-bx')) pick(-1); });
        setTimeout(() => pick(boxes()[r.sel] ? r.sel : -1), 0);
        return st;
      }

      // ── Rendu ──
      // Images réutilisées d'un rendu à l'autre : sans cela, elles clignotent à chaque clic.
      let pool = new Map(), used = new Map();
      function still(slot, url) {
        const k = slot + '|' + url;
        let e = pool.get(k);
        if (!url) return h('span');
        if (!e) { e = h('img', { src: url, alt: '', class: 'fit', draggable: 'false' }); e.decoding = 'sync'; }
        used.set(k, e); return e;
      }
      const btn = (label, on, cls, attrs) => h('button', Object.assign({ type: 'button', class: 'bsp-sl-b' + (cls ? ' ' + cls : ''), onclick: on }, attrs), label);
      const seg = (items, cur, on, label, disabled) => h('div', { class: 'bsp-sl-seg', role: 'group', 'aria-label': label }, items.map((o) => h('button', { type: 'button', 'aria-pressed': String(o[0] === cur), disabled, onclick: () => on(o[0]) }, o[1])));
      const countText = (d) => { if (kit.isClip(d) || kit.isPhotos(d)) return kit.count(d, true); const n = d.count != null ? d.count : d.slides.length; const k = d.type === 'pdf' ? 'slides_pages' : 'slides_count'; return n === 1 ? t(k + '_1') : T(k, { n }); };
      const mediaTag = (s) => { const m = (s.media || []); return (s.hidden ? ' · ' + t('slides_hidden') : '') + (m.some((x) => x.kind === 'video') ? ' · ' + t('slides_video') : m.length ? ' · ' + t('slides_audio') : ''); };

      // ── Avancement : 0 à 100, ou null quand on ne peut pas encore le mesurer ──
      const pctOf = (d) => { const g = d && d.progress; return g && g.step === 'slides' && g.total ? Math.round(g.n / g.total * 100) : null; };
      const progText = (d, short) => { const g = d && d.progress, p = pctOf(d); return p != null ? short ? `${p} % · ${Math.min(g.n + 1, g.total)}/${g.total}` : T('slides_prog', { p, n: Math.min(g.n + 1, g.total), total: g.total }) : t(g && g.step === 'open' ? 'slides_prog_open' : g && g.step === 'wait' ? 'slides_prog_wait' : 'slides_converting'); };
      function setBar(el, pct) {
        if (!el) return;
        el.classList.toggle('any', pct == null);
        el.firstChild.style.width = pct == null ? '' : pct + '%';
        if (pct == null) el.removeAttribute('aria-valuenow'); else el.setAttribute('aria-valuenow', pct);
      }
      const bar = (pct, attrs) => { const b = h('span', Object.assign({ class: 'bsp-sl-pg', role: 'progressbar', 'aria-valuemin': '0', 'aria-valuemax': '100', 'aria-label': t('slides_converting') }, attrs), h('i')); setBar(b, pct); return b; };
      function syncProgress() {
        SL.decks.forEach((d) => {
          if (d.status !== 'converting') return;
          document.querySelectorAll('[data-prog="' + d.id + '"]').forEach((e) => { if (e.classList.contains('bsp-sl-pg')) setBar(e, pctOf(d)); else e.textContent = progText(d, e.tagName === 'SMALL'); });
        });
      }

      // ── Polices absentes du PC ──
      const fontsMissing = (d) => (d && d.fonts) || [];
      const fontsTitle = (d) => { const n = fontsMissing(d).length; return n === 1 ? t('slides_fonts_1') : T('slides_fonts_n', { n }); };
      const fontsKey = (d) => fontsMissing(d).join('|');
      const redo = (sum) => { sum.status = 'converting'; sum.progress = null; SL.watchUntil = Date.now() + 60e3; render(); call('/' + sum.id + '/retry', { method: 'POST' }).catch(() => {}).then(poll); };

      const TRASH = '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 6h18M8 6V4a1 1 0 0 1 1-1h6a1 1 0 0 1 1 1v2M19 6l-1 14a1 1 0 0 1-1 1H7a1 1 0 0 1-1-1L5 6M10 11v6M14 11v6"/></svg>';
      const CROSS = '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>';
      const iconBtn = (svg, label, on) => { const b = h('button', { type: 'button', class: 'bsp-sl-x', title: label, 'aria-label': label, onclick: on }); b.innerHTML = svg; return b; };
      /** Premier import en cours : on l'annule sans question, le fichier d'origine n'est pas touché. */
      const importing = (d) => d.status === 'converting' && !d.count;
      async function cancelImport(d) {
        try { await call('/' + d.id, { method: 'DELETE' }); } catch (e) { if (e.code !== 'unknown') { toast(t('slides_save_failed')); return; } }
        SL.decks = SL.decks.filter((x) => x.id !== d.id); if (SL.cur === d.id) SL.cur = SL.decks[0] ? SL.decks[0].id : null;
        toast(t('slides_cancelled')); SL.sig = ''; render(); poll();
      }

      function renderSide() {
        const host = $('bsp-sl-side'); if (!host) return;
        const list = h('div', { class: 'bsp-sl-list' });
        SL.decks.forEach((d) => {
          const lv = deckLive(d.id), conv = d.status === 'converting', warn = !conv && fontsMissing(d).length > 0;
          const main = h('button', { type: 'button', class: 'bsp-sl-it' + (d.id === SL.cur ? ' on' : ''), 'aria-current': d.id === SL.cur ? 'true' : null, onclick: () => { SL.cur = d.id; openWorkspace(); } },
            h('span', { class: 'ic ' + d.type }, kit.label(d.type)),
            h('span', { class: 'tx' }, h('b', { title: d.name }, d.name), h('small', { data: conv ? { prog: d.id } : {} }, conv ? progText(d, true) : d.status === 'error' ? t('slides_import_failed') : countText(d)),
              conv ? bar(pctOf(d), { data: { prog: d.id } }) : null, warn ? h('small', { class: 'warn' }, '⚠ ' + fontsTitle(d)) : null,
              d.missing ? h('small', { class: 'warn' }, '⚠ ' + t('clip_missing')) : kit.running(d.id) ? h('small', { class: 'warn', data: { cplist: d.id } }, kit.copyLine(d.id)) : null),
            lv ? h('em', {}, 'LIVE') : null);
          list.append(h('div', { class: 'bsp-sl-li' }, main, importing(d) ? iconBtn(CROSS, t('slides_cancel') + ' : ' + d.name, () => cancelImport(d)) : iconBtn(TRASH, t('slides_delete') + ' : ' + d.name, () => remove(d))));
        });
        const up = SL.upload ? h('div', { class: 'bsp-sl-up' }, h('div', { class: 'tx' }, h('b', {}, SL.upload.name), h('span', { id: 'bsp-sl-up' }, T('slides_uploading', { n: SL.upload.pct })), bar(SL.upload.pct, { id: 'bsp-sl-upbar' })), iconBtn(CROSS, t('slides_cancel') + ' : ' + SL.upload.name, () => { if (SL.upload) SL.upload.cancel(); })) : null;
        host.replaceChildren(...[up, list, h('button', { type: 'button', class: 'bsp-sl-drop', onclick: pickFile }, h('b', {}, t('slides_import')), t('slides_import_hint'))].filter(Boolean));
      }

      const message = (title, text, ...more) => h('div', { class: 'bsp-sl-msg' }, title ? h('b', {}, title) : null, text ? h('p', {}, text) : null, ...more);

      function screenCard(o) {
        const id = o[0], dk = shownOn(id), sub = !dk && !isBlank(id) && subtitleOn(id);
        const box = h('div', { class: 'bsp-sl-st' }); let label = t('slides_nothing'), extra = null;
        const text = (s, cls) => box.append(h('div', { class: 'tx ' + (cls || '') }, s));
        if (dk && !SL.off[dk]) {
          const d = SL.full[dk], s = slideOf(d);
          if (s) { box.style.aspectRatio = '16/9'; box.append(still('scr' + id, s.th || s.img ? pic(d, s.th || s.img) : '')); label = `${kit.isClip(d) || kit.isPhotos(d) ? kit.label(d.type).toLowerCase().replace(/^./, (c) => c.toUpperCase()) : t('slides_setlist_kind')} : ${d.name}`; }
        } else if (sub && typeof bspGetSubtitle === 'function') {
          const b = bspGetSubtitle(sub), v = b ? (b.value || b.label || '') : ''; text(v, 'low'); label = `${t('slides_subtitle')} : ${v}`;
        } else if (contentLive() && !isBlank(id) && !screenStopped(id)) {
          const bible = liveKind === 'bible';
          const tmp = document.createElement('div'); tmp.innerHTML = String((lastLiveState && lastLiveState.payload && lastLiveState.payload.text) || '').replace(/<br\s*\/?>/gi, '\n').replace(/<\/(div|p)>/gi, '\n');
          const v = tmp.textContent.replace(/\n{2,}/g, '\n').trim().slice(0, 140);
          text(v); label = `${t(bible ? 'slides_verse' : 'slides_song')} : ${v.split('\n')[0]}`;
        }
        if (isBlank(id) && contentLive()) extra = btn(t(liveKind === 'bible' ? 'slides_back_verse' : 'slides_back'), () => { delete SL.live.by[id]; changed(); }, 'sm');
        const on = box.childElementCount > 0;
        box.classList.toggle('live', on);
        return h('div', { class: 'bsp-sl-scr' }, box, h('b', {}, o[1]), h('small', { title: label }, label), extra);
      }
      const screensSig = () => JSON.stringify([outputs(), SL.live, SL.off, contentLive(), typeof liveKind !== 'undefined' ? liveKind : '', lastLiveState && lastLiveState.payload ? lastLiveState.payload.seq : 0, outputs().map((o) => [subtitleOn(o[0]), screenStopped(o[0])])]);
      let shownSig = '';

      /** Réglage changé : aux écrans si c'est à l'antenne, sinon dans l'aperçu seulement. */
      function send(d, quiet) {
        syncBig(); tick();
        if (quiet || !d) return;
        if (deckLive(d.id)) broadcast(); else saveSession();
      }
      let soon = 0; const broadcastSoon = () => { clearTimeout(soon); soon = setTimeout(() => broadcast(), 120); };
      const select = (items, cur, on) => { const s = h('select', { onchange: () => on(s.value) }, items.map((o) => h('option', { value: o[0] }, o[1]))); s.value = cur; return s; };

      const syncBig = () => { const b = document.querySelector('#bsp-sl-big .bsp-slide-box'); if (b) bspSlidesSyncMedia(b, playState(), { vol: 0, sound: false }); };
      function tick() {
        Object.keys(SL.play).forEach((k) => {
          const p = SL.play[k], e = kit.span(k)[1];
          if (p.on && e && !p.loop && !SL.drag && posOf(k) >= e) { p.on = false; p.pos = e; finished(k); }
        });
        const w = $('bsp-slw'); if (w && SL.open) kit.tick(w);
      }
      setInterval(() => { tick(); kit.autoTick(); }, 250);
      setInterval(() => {
        // Un autre onglet, le téléphone… ont pu changer ce qui est à l'antenne.
        if (SL.open && !SL.drag && !draft() && screensSig() !== shownSig && !document.querySelector('#bsp-slw select:focus')) render();
      }, 500);

      let bigKey = '', bigEl = null, dragFrom = -1;
      function render() {
        if (SL.drag) return; // une poignée est tenue : on redessinera au relâchement
        renderSide();
        const host = $('editor-container'); if (!host || !SL.open) return;
        let w = $('bsp-slw');
        if (!w) { w = h('div', { id: 'bsp-slw' }); host.append(w); }
        const strip = w.querySelector('.bsp-sl-th'), stripX = strip ? strip.scrollLeft : 0, y = w.scrollTop;
        shownSig = screensSig();
        const out = [];
        const sum = SL.decks.find((x) => x.id === SL.cur), d = deck();
        if (base() == null || SL.offline) out.push(message('', t(SL.offline === 'pair' ? 'slides_bad_pair' : 'slides_no_server')));
        else if (!SL.decks.length && SL.loaded) out.push(message(t('slides_empty_title'), t('slides_empty_text'), btn(t('slides_import_short'), pickFile, 'ok')));
        else if (!sum) out.push(message('', SL.loaded ? t('slides_pick') : ''));
        else if (sum.status === 'error') out.push(message(sum.name, t(sum.error === 'no-powerpoint' ? 'slides_err_noppt' : 'slides_err_convert'),
          h('div', { class: 'row' }, btn(t('slides_retry'), () => redo(sum), 'ok'), btn(t('slides_delete'), () => remove(sum)))));
        else if (!d || (!d.slides.length && !kit.isPhotos(d))) { out.push(sum.status === 'converting' ? message(sum.name, '', h('p', { data: { prog: sum.id } }, progText(sum)), bar(pctOf(sum), { data: { prog: sum.id } }), importing(sum) ? btn(t('slides_cancel'), () => cancelImport(sum)) : null) : message(sum.name, t('slides_converting'))); if (sum.status === 'ready') fetchNow(sum.id); }
        else out.push(...workspace(d, sum));
        out.push(h('div', { class: 'bsp-sl-foot' },
          h('div', { class: 'cap' }, h('span', {}, t('slides_screens')), btn(t('slides_clear_all'), clearAll, 'sm')),
          h('div', { class: 'scrs' }, outputs().map(screenCard))));
        w.replaceChildren(...out);
        pool = used; used = new Map();
        w.scrollTop = y;
        const th = w.querySelector('.bsp-sl-th');
        if (th) {
          th.scrollLeft = stripX;
          const c = th.querySelector('.cur');
          if (c && (c.offsetLeft < th.scrollLeft || c.offsetLeft + c.offsetWidth > th.scrollLeft + th.clientWidth)) th.scrollLeft = c.offsetLeft - 60;
        }
        syncBig(); tick();
      }
      function clearAll() {
        window.bspSlidesClear();
        if (contentLive()) clearOutput({ keepSlides: true });
        if (typeof bspSubtitleHideAll === 'function') bspSubtitleHideAll({ silent: true });
        render();
      }
      function remove(d) {
        if (deckLive(d.id)) { toast(t('slides_delete_live')); return; }
        showConfirm(t('slides_delete'), T('slides_delete_confirm', { name: d.name }), async () => {
          try { await call('/' + d.id, { method: 'DELETE' }); delete SL.full[d.id]; delete SL.drafts[d.id]; delete SL.fontsOk[d.id]; Object.keys(SL.loop).forEach((k) => { if (k.startsWith(d.id + '/')) delete SL.loop[k]; }); savePrefs(); SL.decks = SL.decks.filter((x) => x.id !== d.id); if (SL.cur === d.id) SL.cur = SL.decks[0] ? SL.decks[0].id : null; }
          catch (e) { toast(t(e.code === 'locked' ? 'slides_locked' : 'slides_save_failed')); }
          SL.sig = ''; render(); poll();
        });
      }

      function workspace(d, sum) {
        const r = draft(), s = r ? (d.slides.find((x) => x.sid === r.sid) || slideOf(d)) : slideOf(d), i = d.slides.indexOf(s);
        const ppt = d.type === 'pptx', grid = SL.view === 'grid' && !r, saving = SL.busy === d.id;
        const on = outputs().filter((o) => shownOn(o[0]) === d.id), live = on.length > 0;
        const out = [], media = kit.isClip(d) || kit.isPhotos(d);

        if (!media) out.push(h('div', { class: 'bsp-sl-hd' },
          h('div', { class: 'ttl' }, h('strong', { title: d.name }, d.name), h('small', {}, countText(d) + (sum.status === 'converting' ? ' · ' + t('slides_converting') : ''))),
          d.editable ? btn(t('slides_edit'), startEdit, '', { disabled: !!r || saving || sum.status === 'converting' }) : null,
          ppt ? btn(t('slides_open_ppt'), openPpt) : null,
          btn(t('slides_to_setlist'), addToSetlist),
          ppt ? h('a', { class: 'bsp-sl-b', href: api('/' + d.id + '/file'), download: d.file }, t('slides_copy')) : null,
          btn(t('slides_delete'), () => remove(d))));
        if (d.error === 'reload' || sum.error === 'reload') out.push(h('p', { class: 'bsp-sl-warn' }, t('slides_err_reload')));
        if (fontsMissing(sum).length && sum.status !== 'converting' && SL.fontsOk[d.id] !== fontsKey(sum)) out.push(h('div', { class: 'bsp-sl-warn bsp-sl-fonts', role: 'status' },
          h('div', {}, h('b', {}, '⚠ ' + fontsTitle(sum)), h('p', {}, T('slides_fonts_text', { names: fontsMissing(sum).join(', ') })), h('p', {}, t('slides_fonts_help'))),
          h('div', { class: 'row' }, btn(t('slides_fonts_redo'), () => redo(sum), 'ok', { disabled: !!r || saving }), btn(t('slides_fonts_ok'), () => { SL.fontsOk[d.id] = fontsKey(sum); savePrefs(); render(); }))));

        // Barre de commande, toujours au-dessus de la diapo.
        const tg = targets(), mine = tg.some((x) => shownOn(x) === d.id) && tg.every((x) => shownOn(x) === d.id || screenStopped(x)), busy = !mine && tg.some(busyOther);
        const where = SL.target === 'all' ? t('slides_everywhere') : T('slides_on', { name: nameOf(SL.target) });
        const theBar = h('div', { class: 'bsp-sl-bar' },
          seg([['all', t('slides_all')], ...outputs()], SL.target, (v) => { SL.target = v; savePrefs(); render(); }, t('slides_screens')),
          btn(t(mine ? 'slides_stop' : busy ? 'slides_replace' : 'slides_project') + ' ' + where, () => {
            if (mine) { SL.ask = null; stop(SL.target); return; }
            if (kit.notReady(d, SL.target)) { SL.ask = { id: d.id, target: SL.target }; render(); return; }
            project(d.id);
          }, 'go' + (mine ? ' on' : busy ? ' swap' : ''), { id: 'bsp-sl-go', disabled: !s }),
          media ? null : seg([['one', t('slides_view_one')], ['grid', t('slides_view_grid')]], r ? 'one' : SL.view, (v) => { SL.view = v; savePrefs(); render(); }, t('slides_view_grid'), !!r),
          media ? null : h('div', { class: 'nav' }, btn('←', () => step(-1), '', { 'aria-label': t('slides_prev'), disabled: i <= 0 }), h('output', {}, `${i + 1} / ${d.slides.length}`), btn('→', () => step(1), '', { 'aria-label': t('slides_next'), disabled: i >= d.slides.length - 1 })),
          h('label', {}, t('slides_fade'), select([['0', t('slides_none')], ['300', '0,3 s'], ['600', '0,6 s'], ['1200', '1,2 s'], ['2000', '2 s']], String(SL.fade), (v) => { SL.fade = Number(v); savePrefs(); })));
        if (!media) out.push(theBar);

        const off = live && !!SL.off[d.id];
        const liveText = off ? t('slides_off') : live ? (on.length === outputs().length ? t('slides_live_all') : T('slides_live_on', { names: on.map((o) => o[1]).join(', ') })) : t('slides_preview');
        if (media) return kit.space(d, sum, theBar, live, off, kit.isClip(d) || !off ? liveText : t('slides_off'));
        if (grid) {
          const g = h('div', { class: 'bsp-sl-grid', style: `--gw:${SL.tile}px` });
          d.slides.forEach((x, n) => {
            const b = thumb(d, x, n, x === s, live, true);
            // Pas encore projeté : un double-clic ouvre la diapo en grand (e.detail = nº du clic).
            b.addEventListener('click', (e) => { if (!live && e.detail === 2) { SL.view = 'one'; savePrefs(); render(); } else pick(x.sid); });
            if (d.editable) {
              b.draggable = true;
              b.addEventListener('dragstart', (e) => { dragFrom = n; e.dataTransfer.effectAllowed = 'move'; e.dataTransfer.setData('text/plain', ''); });
              b.addEventListener('dragend', () => { dragFrom = -1; });
              b.addEventListener('dragover', (e) => { if (dragFrom < 0) return; e.preventDefault(); b.classList.add('over'); });
              b.addEventListener('dragleave', () => b.classList.remove('over'));
              b.addEventListener('drop', (e) => { if (dragFrom < 0) return; e.preventDefault(); b.classList.remove('over'); reorder(dragFrom, n); dragFrom = -1; });
            }
            g.append(b);
          });
          const size = h('input', { type: 'range', min: '130', max: '460', oninput: () => { SL.tile = Number(size.value); g.style.setProperty('--gw', SL.tile + 'px'); savePrefs(); } }); size.value = SL.tile;
          out.push(h('div', { class: 'cap' }, h('span', { class: live ? 'lv' : '' }, liveText), h('span', { class: 'grow' }, saving ? t('slides_saving') : t(live ? 'slides_grid_live' : 'slides_grid_pick') + (d.editable ? ' ' + t('slides_grid_drag') : '')), h('label', {}, t('slides_size'), size)), g);
          const m = kit.transport(d, s); if (m && live) out.push(m);
          return out;
        }

        // Grande diapo : on garde l'élément tant que l'image ne change pas (la vidéo ne repart pas).
        let big;
        if (r) { big = editor(d); bigKey = ''; bigEl = null; }
        else {
          const key = d.id + s.img;
          if (key !== bigKey || !bigEl) {
            const img = new Image(); img.src = pic(d, s.img);
            bigEl = h('div', { class: 'bsp-sl-st', id: 'bsp-sl-big' }, bspSlidesBuildBox({ media: (s.media || []).map((m) => (m.src ? Object.assign({}, m, { key: mkey(d, s, m), src: (base() || '') + fileUrl(d, 'media', m.src) }) : m)) }, img, (u) => u));
            bigKey = key;
          }
          big = bigEl;
          big.style.aspectRatio = s.ar || d.ar;
          big.classList.toggle('live', live && !off);
          big.classList.toggle('is-off', off);
        }
        // Une page en portrait reste entière sans faire défiler l'écran.
        big.style.maxWidth = `calc(48vh * ${s.ar || d.ar})`;
        const tools = r ? h('div', { class: 'bsp-sl-tools' },
          btn(t('slides_add_text'), () => tool('add')), btn('A−', () => tool('small'), '', { 'aria-label': t('slides_smaller'), data: { needsel: '1' } }), btn('A+', () => tool('big'), '', { 'aria-label': t('slides_bigger'), data: { needsel: '1' } }),
          btn(t('slides_center'), () => tool('center'), '', { data: { needsel: '1' } }), btn(t('slides_remove_text'), () => tool('del'), '', { data: { needsel: '1' } }), btn(t('slides_undo'), undo, '', { id: 'bsp-sl-undo', disabled: !r.undo.length }),
          h('span', { class: 'grow' }), btn(t('slides_discard'), discard, '', { disabled: saving }), btn(saving ? t('slides_saving') : t('slides_save'), saveEdit, 'ok', { disabled: saving })) : null;
        const cap = r ? T(live ? 'slides_edit_live' : 'slides_edit_hint', { n: i + 1 }) + (boxes().length ? '' : ' ' + t('slides_edit_none')) : liveText;
        const nx = d.slides.slice(i + 1).find((x) => !x.hidden);
        out.push(h('div', { class: 'bsp-sl-row' },
          h('div', {}, tools, h('div', { class: 'cap' }, h('span', { class: live && !r ? 'lv' : '' }, cap)), big, r ? null : kit.transport(d, s)),
          h('div', { class: 'side' },
            r ? null : h('div', {}, h('div', { class: 'cap' }, t('slides_next_one')), nx ? h('button', { type: 'button', class: 'bsp-sl-st bsp-sl-nx', style: `aspect-ratio:${d.ar}`, title: t('slides_next'), 'aria-label': t('slides_next'), onclick: () => go(nx.sid) }, still('nx', pic(d, nx.th || nx.img))) : h('div', { class: 'bsp-sl-st', style: `aspect-ratio:${d.ar}` }, h('div', { class: 'tx vide' }, t('slides_end')))),
            r ? null : kit.settings(d, s), r ? null : kit.copies(d))));
        out.push(h('div', {}, h('div', { class: 'cap' }, t(live && !r ? 'slides_all_live' : 'slides_all_slides')), h('div', { class: 'bsp-sl-th' }, d.slides.map((x, n) => { const b = thumb(d, x, n, x === s, live && !r); b.addEventListener('click', () => pick(x.sid)); return b; }))));
        return out;
      }
      function thumb(d, x, n, cur, live, big) {
        return h('button', { type: 'button', class: 'bsp-sl-tb' + (cur ? ' cur' : '') + (cur && live ? (SL.off[d.id] ? ' is-off' : ' live') : '') + (x.hidden ? ' off' : ''), 'aria-current': cur ? 'true' : null },
          h('span', { class: 'bsp-sl-st', style: `aspect-ratio:${d.ar}` }, still(big ? 'g' : 't', x.th || x.img ? pic(d, x.th || x.img) : '')), String(n + 1) + mediaTag(x));
      }
      async function openPpt() {
        try { await call('/' + SL.cur + '/open', { method: 'POST' }); SL.watchUntil = Date.now() + 4 * 3600e3; toast(t('slides_open_ppt_done')); }
        catch (e) { toast(t(e.code === 'local-only' ? 'slides_open_ppt_local' : 'slides_save_failed')); }
      }

      // ── Setlist ──
      function addToSetlist() {
        const d = deck(); if (!d || !Array.isArray(schedule)) return;
        schedule.push({ _metaKind: 'slides', id: 'ssl_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6), deckId: d.id, title: d.name, type: d.type });
        if (typeof saveState === 'function') saveState();
        if (typeof saveToStorageDebounced === 'function') saveToStorageDebounced();
        toast(t('slides_in_setlist')); refreshSetlist();
      }
      window.bspBuildSetlistSlidesRow = function (div, s, i, listEl) {
        const d = SL.decks.find((x) => x.id === s.deckId), lv = deckLive(s.deckId), miss = SL.loaded && !d;
        div.className = 'song-item bsp-ssl-row' + (SL.open && SL.cur === s.deckId ? ' active' : '') + (miss ? ' is-missing' : '') + (lv ? ' is-live' : '');
        div.dataset.index = String(i);
        const name = (d ? d.name : s.title) || '—';
        div.append(h('span', { class: 'bsp-sl-ic ' + (s.type || 'pptx') }, kit.label(s.type)),
          h('div', { class: 'bsp-ssl-main' }, h('div', { class: 'bsp-ssl-top' }, lv ? h('span', { class: 'bsp-ssl-live' }, 'LIVE') : h('span', { class: 'bsp-ssl-kind' }, t('slides_setlist_kind'))),
            h('div', { class: 'bsp-ssl-name', title: name }, miss ? name + ' — ' + t('slides_missing') : name), d ? h('div', { class: 'bsp-ssl-sub' }, countText(d)) : null),
          h('div', { class: 'bsp-ssl-tools' }, h('span', { class: 'drag-handle' }, '☰'), h('span', { style: 'cursor:pointer', title: t('setlist_subtitle_remove'), onclick: (e) => { if (typeof removeFromSet === 'function') removeFromSet(i, e); } }, '✕')));
        div.onclick = () => window.bspSlidesOpenEntry(s);
        div.draggable = true;
        div.addEventListener('dragstart', () => { dragIndex = i; div.classList.add('dragging'); });
        div.addEventListener('dragend', () => { dragIndex = null; div.classList.remove('dragging'); if (listEl) [...listEl.children].forEach((c) => c.classList.remove('drop-target')); });
        div.addEventListener('dragover', (e) => { e.preventDefault(); div.classList.add('drop-target'); });
        div.addEventListener('dragleave', () => div.classList.remove('drop-target'));
        div.addEventListener('drop', (e) => {
          e.preventDefault(); div.classList.remove('drop-target');
          if (dragIndex == null || dragIndex === i) return;
          schedule.splice(i, 0, schedule.splice(dragIndex, 1)[0]);
          saveState(); saveToStorageDebounced(); renderSongs();
        });
      };

      // ── Clavier : ← → (ou la télécommande) changent de diapo quand l'espace est ouvert ──
      window.addEventListener('keydown', (e) => {
        if (!SL.open || !e.target || !e.target.closest) return;
        if (document.querySelector('.modal.open, .modal.show, dialog[open]')) return;
        const mine = e.target.closest('#bsp-slw');
        if (e.target.isContentEditable && mine) {
          e.stopPropagation(); // les raccourcis du panneau (D, I, 1-6…) ne doivent pas capter la frappe
          if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') { e.preventDefault(); undo(); }
          return;
        }
        if (/^(INPUT|SELECT|TEXTAREA)$/.test(e.target.tagName)) { if (mine && e.key === ' ') e.stopPropagation(); return; }
        if (draft()) { if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') { e.preventDefault(); e.stopPropagation(); undo(); } return; }
        if (e.ctrlKey || e.metaKey || e.altKey) return;
        if (e.key === ' ' && e.target.closest('button,a')) { e.stopPropagation(); return; }
        if (e.target.closest('[data-tl]') && e.key !== ' ') return; // la barre de temps a ses propres flèches
        if (deck() && kit.key(e, deck())) { e.preventDefault(); e.stopPropagation(); return; }
        const n = { ArrowRight: 1, PageDown: 1, ArrowLeft: -1, PageUp: -1 }[e.key];
        if (n) { e.preventDefault(); e.stopPropagation(); step(n); return; }
        if (e.key === 'Enter') { if (e.target.closest('button,a')) { e.stopPropagation(); return; } e.preventDefault(); e.stopPropagation(); const d = deck(); if (d && !targets().every((x) => shownOn(x) === d.id)) $('bsp-sl-go').click(); return; }
        if (['ArrowUp', 'ArrowDown'].includes(e.key) || /^[1-6]$/.test(e.key)) e.stopPropagation();
      }, true);

      // ── Démarrage ──
      kit = bspSlidesMediaKit({
        SL, T, h, btn, seg, select, toast, call, deck, mkey, posOf, setPlay, deckLive, outputs, slideOf, base, pic, thumb, pick, pickFile, remove, addToSetlist, savePrefs, bar, setBar, project,
        render: () => render(), poll: () => poll(), changed: () => changed(), tick: () => tick(), send, showSlide, show: () => { if (SL.tab || SL.open) openWorkspace(); else render(); },
        sendSoon: (d) => { syncBig(); tick(); if (deckLive(d.id)) broadcastSoon(); }
      });
      const side = h('div', { id: 'bsp-sl-side' });
      const tabs = document.querySelector('#sidebar .sidebar-tabs'); if (tabs) tabs.after(side);
      const prevLang = window.refreshTranslatedRuntimeUi;
      if (typeof prevLang === 'function') window.refreshTranslatedRuntimeUi = function () { const v = prevLang.apply(this, arguments); render(); return v; };
      poll().then(() => { if (anyLive()) broadcast(0); });
      Object.assign(bspSl, { project, stop, go, step });
    })();
