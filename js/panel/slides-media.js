    // ===== DIAPOS — vidéos, photos et copies sur les autres PC (panneau) =====
    // Une vidéo est un document d'une seule diapo, un groupe de photos un document d'une diapo par
    // photo : projection, arrêt et setlist restent ceux de slides.js. Ici : le lecteur, ses réglages
    // (aussi pour les vidéos des PowerPoint), le diaporama et l'envoi vers les autres PC.

    Object.assign(I18N.en, {
      slides_import: '+ Import', slides_import_hint: 'PowerPoint, PDF, video or photos, or drop the files here',
      slides_empty_text: 'Import a PowerPoint, a PDF, a video or photos: they stay in this list, ready to project.', slides_bad_type: '“{name}”: this type of file cannot be imported.',
      clip_photos: '{n} photos', clip_photos_1: '1 photo', clip_photos_name: 'Photos of {date}', clip_missing: 'File not found', clip_missing_text: 'The video is no longer at this place: {path}. Put it back there (or plug the drive in again), or show where it is now.', clip_find: 'Choose the file',
      clip_unreadable: '“{name}” cannot be played. Convert it to MP4 (H.264), then import it again.', clip_bad_sound: 'The sound of this video ({c}) cannot be played here. Convert it to MP4 with AAC sound.', clip_hevc: 'This video is in HEVC (H.265). It plays on this PC, but may stay black in OBS or on another PC. MP4 in H.264 plays everywhere.', clip_space: 'Not enough free space on this disk to copy the video.',
      clip_rename: 'Rename', clip_rename_text: 'Name shown in the list:', clip_start0: 'Back to the start', clip_left: '{t} left', clip_mark: '+ Bookmark here', clip_mark_n: 'Bookmark {n}', clip_marks: 'Bookmarks:', clip_mark_tip: 'Click to go there, double-click to rename', clip_mark_del: 'Remove the bookmark', clip_sound: 'Sound', clip_muted: 'Muted', clip_keys: 'Space: play / pause · ← →: 5 s', clip_from: 'Start of playback', clip_to: 'End of playback',
      clip_play_t: 'Playback', clip_begin: 'Start', clip_auto: 'Automatically', clip_click: 'On click', clip_end: 'At the end', clip_end_vide: 'Empty screen', clip_end_image: 'Keep the last image', clip_end_debut: 'Back to the start', clip_end_suite: 'Next in the list', clip_end_suite_p: 'Next slide', clip_loop: 'Loop', clip_fi: 'Fade in (s)', clip_fo: 'Fade out (s)', clip_cut: 'Trim', clip_all: 'All', clip_fit: 'Image on screen', clip_contain: 'Whole', clip_cover: 'Fill the screen', clip_cut_help: 'The yellow handles choose the start and the end. The original file is not changed.',
      copy_t: 'Copy on the screens', copy_here: 'Screens of this PC', copy_ready: 'Ready', copy_here_text: 'Read directly from its folder: no copy, no space used.', copy_send: 'Send', copy_pause: 'Pause', copy_resume: 'Resume', copy_remove: 'Remove the copy', copy_paused: 'Paused', copy_none: 'Not sent', copy_none_text: 'Send it before the service: it will be played from that PC, picture and sound, even if the network is weak.', copy_done_text: 'Saved on the other PC: played on the spot, even if the network is weak.', copy_going: '{got} of {size}', copy_eta: 'about {t} left', copy_off: 'Not connected', copy_off_text: 'Open this screen’s link on the other PC (OBS or a browser).', copy_wait: 'It resumes by itself when the screen is back.', copy_space: 'Not enough space on that PC: free some, then press Resume.', copy_nofile: 'The file is no longer on the main PC.', copy_no_remote: 'To project on another PC, add a remote screen in “Screens”.',
      copy_ask: '{names}: the copy is not finished ({p} %).', copy_ask_text: 'The other screens are ready.', copy_ask_ready: 'Project on the ready screens', copy_ask_all: 'Everywhere, over the network', copy_ask_wait: 'Wait',
      ph_show: 'Display', ph_fit: 'Photo that does not fill the screen', ph_flou: 'Blurred edges', ph_noir: 'Black edges', ph_remplir: 'Fill', ph_every: 'Change every (s)', ph_loop: 'Start again at the end', ph_run: 'Start the slideshow', ph_pause: 'Pause the slideshow', ph_add: '+ Add', ph_del: 'Remove this photo', ph_help: 'A click shows the photo. Drag to change the order.', ph_none: 'No photo yet.', ph_prev: 'Previous photo', ph_next: 'Next photo'
    });
    Object.assign(I18N.fr, {
      slides_import: '+ Importer', slides_import_hint: 'PowerPoint, PDF, vidéo ou photos, ou glisse les fichiers ici',
      slides_empty_text: 'Importe un PowerPoint, un PDF, une vidéo ou des photos : ils restent dans cette liste, prêts à projeter.', slides_bad_type: '« {name} » : ce type de fichier ne peut pas être importé.',
      clip_photos: '{n} photos', clip_photos_1: '1 photo', clip_photos_name: 'Photos du {date}', clip_missing: 'Fichier introuvable', clip_missing_text: 'La vidéo n’est plus à cet endroit : {path}. Remets-la à sa place (ou rebranche le disque), ou montre où elle est maintenant.', clip_find: 'Choisir le fichier',
      clip_unreadable: '« {name} » ne peut pas être lue. Convertis-la en MP4 (H.264), puis importe-la à nouveau.', clip_bad_sound: 'Le son de cette vidéo ({c}) ne peut pas être lu ici. Convertis-la en MP4 avec un son AAC.', clip_hevc: 'Cette vidéo est en HEVC (H.265). Elle se lit sur ce PC, mais peut rester noire dans OBS ou sur un autre PC. Un MP4 en H.264 se lit partout.', clip_space: 'Pas assez de place sur ce disque pour copier la vidéo.',
      clip_rename: 'Renommer', clip_rename_text: 'Nom affiché dans la liste :', clip_start0: 'Revenir au début', clip_left: 'reste {t}', clip_mark: '+ Signet ici', clip_mark_n: 'Signet {n}', clip_marks: 'Signets :', clip_mark_tip: 'Un clic pour y aller, un double-clic pour renommer', clip_mark_del: 'Retirer le signet', clip_sound: 'Son', clip_muted: 'Son coupé', clip_keys: 'Espace : lecture / pause · ← → : 5 s', clip_from: 'Début de la lecture', clip_to: 'Fin de la lecture',
      clip_play_t: 'Lecture', clip_begin: 'Démarrer', clip_auto: 'Automatiquement', clip_click: 'Au clic', clip_end: 'À la fin', clip_end_vide: 'Écran vide', clip_end_image: 'Garder la dernière image', clip_end_debut: 'Revenir au début', clip_end_suite: 'Suivant dans la liste', clip_end_suite_p: 'Diapo suivante', clip_loop: 'Lire en boucle', clip_fi: 'Fondu au début (s)', clip_fo: 'Fondu à la fin (s)', clip_cut: 'Découper', clip_all: 'Tout', clip_fit: 'Image à l’écran', clip_contain: 'Entière', clip_cover: 'Remplir l’écran', clip_cut_help: 'Les poignées jaunes choisissent le début et la fin. Le fichier d’origine n’est pas modifié.',
      copy_t: 'Copie sur les écrans', copy_here: 'Écrans de ce PC', copy_ready: 'Prête', copy_here_text: 'Lecture directe depuis ton dossier : aucune copie, aucune place prise.', copy_send: 'Envoyer', copy_pause: 'Mettre en pause', copy_resume: 'Reprendre', copy_remove: 'Retirer la copie', copy_paused: 'En pause', copy_none: 'Pas envoyée', copy_none_text: 'Envoie-la avant le culte : elle sera lue depuis l’autre PC, image et son, même si le réseau faiblit.', copy_done_text: 'Enregistrée sur l’autre PC : lue sur place, même si le réseau faiblit.', copy_going: '{got} sur {size}', copy_eta: 'encore {t} environ', copy_off: 'Pas connecté', copy_off_text: 'Ouvre le lien de cet écran sur l’autre PC (OBS ou un navigateur).', copy_wait: 'Elle reprend toute seule quand l’écran revient.', copy_space: 'Pas assez de place sur l’autre PC : libère de la place, puis clique sur Reprendre.', copy_nofile: 'Le fichier n’est plus sur le PC principal.', copy_no_remote: 'Pour projeter sur un autre PC, ajoute un écran distant dans « Écrans ».',
      copy_ask: '{names} : la copie n’est pas finie ({p} %).', copy_ask_text: 'Les autres écrans sont prêts.', copy_ask_ready: 'Projeter sur les écrans prêts', copy_ask_all: 'Partout, par le réseau', copy_ask_wait: 'Attendre',
      ph_show: 'Affichage', ph_fit: 'Photo qui ne remplit pas l’écran', ph_flou: 'Bords flous', ph_noir: 'Bords noirs', ph_remplir: 'Remplir', ph_every: 'Changer toutes les (s)', ph_loop: 'Recommencer à la fin', ph_run: 'Lancer le diaporama', ph_pause: 'Pause du diaporama', ph_add: '+ Ajouter', ph_del: 'Retirer cette photo', ph_help: 'Un clic affiche la photo. Fais glisser pour changer l’ordre.', ph_none: 'Aucune photo.', ph_prev: 'Photo précédente', ph_next: 'Photo suivante'
    });

    /** Reçoit les outils de slides.js (C) et rend les morceaux propres aux vidéos, photos et copies. */
    function bspSlidesMediaKit(C) {
      const { SL, T, h, btn, seg, select, toast, call, deck, mkey, posOf, setPlay, deckLive, outputs, slideOf } = C;
      const VIDEO = /\.(mp4|m4v|webm|mov|mkv)$/i, PHOTO = /\.(jpe?g|png|webp|gif|bmp|avif)$/i;
      const isClip = (d) => !!d && d.type === 'video', isPhotos = (d) => !!d && d.type === 'photo';
      const JSONPOST = (o) => ({ method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(o) });

      const hms = (n) => { n = Math.max(0, Math.floor(n || 0)); const H = Math.floor(n / 3600), m = Math.floor(n % 3600 / 60), s = String(n % 60).padStart(2, '0'); return H ? `${H}:${String(m).padStart(2, '0')}:${s}` : `${m}:${s}`; };
      const long = (n) => { n = Math.round(n || 0); const H = Math.floor(n / 3600), m = Math.floor(n % 3600 / 60), s = n % 60; return [H && H + ' h', m && m + ' min', !H && s && s + ' s'].filter(Boolean).join(' ') || '0 s'; };
      const french = () => t('slides_play') === I18N.fr.slides_play;
      const comma = (s) => (french() ? s.replace('.', ',') : s);
      const bytes = (n) => { const u = french() ? ['Mo', 'Go'] : ['MB', 'GB']; return n >= 1e9 ? comma((n / 1e9).toFixed(2)) + ' ' + u[1] : Math.max(n ? 1 : 0, Math.round(n / 1e6)) + ' ' + u[0]; };

      // ── Réglages de lecture : par vidéo, gardés avec le document ──
      function opt(d, s, m) {
        const own = (d.opts && d.opts[s.sid + '/' + m.id]) || {}, old = SL.loop[mkey(d, s, m)];
        return Object.assign(isClip(d)
          ? { start: 'auto', end: 'vide', loop: false, a: 0, b: 0, fi: 1, fo: 1, fit: 'contain', vol: 0.8, mute: false, marks: [] }
          : { start: m.auto ? 'auto' : 'clic', end: 'image', loop: old != null ? !!old : !!m.loop, a: 0, b: 0, fi: 0, fo: 0, vol: SL.vol, mute: false, marks: [] }, own);
      }
      const NONE = { a: 0, b: 0, fi: 0, fo: 0, end: '', start: 'clic', marks: [] };
      function find(k) {
        const p = k.split('/'), d = SL.full[p[0]], s = d && d.slides.find((x) => String(x.sid) === p[1]), m = s && (s.media || []).find((x) => String(x.id) === p[2]);
        return m ? { d, s, m, o: opt(d, s, m) } : { o: NONE };
      }
      /** Début et fin choisis, en secondes. */
      function span(k, o) { o = o || find(k).o; const dur = SL.dur[k] || 0; return [o.a || 0, o.b > (o.a || 0) && (!dur || o.b < dur) ? o.b : dur]; }
      const pending = new Map();
      function saveOpts(d, patch) {
        d.opts = Object.assign({}, d.opts, patch);
        const p = pending.get(d.id) || { o: {}, t: 0 };
        Object.assign(p.o, patch); clearTimeout(p.t);
        p.t = setTimeout(() => { pending.delete(d.id); call('/' + d.id + '/options', JSONPOST({ opts: p.o })).catch(() => toast(t('slides_save_failed'))); }, 400);
        pending.set(d.id, p);
      }
      function setOpt(k, patch, quiet) {
        const f = find(k); if (!f.d) return;
        const id = f.s.sid + '/' + f.m.id, pos = posOf(k);
        saveOpts(f.d, { [id]: Object.assign({}, f.d.opts && f.d.opts[id], patch) });
        const p = SL.play[k], [a, b] = span(k);
        if (p) setPlay(k, p.on, Math.max(a, b ? Math.min(b, pos) : pos), opt(f.d, f.s, f.m).loop);
        if (!quiet) C.send(f.d);
      }
      const photoOpt = (d) => Object.assign({ fit: 'flou', every: 6, loop: true }, d.opts && d.opts.photo);

      // ── Import ──
      const sortFiles = (files) => {
        const o = { docs: [], clips: [], photos: [] };
        files.forEach((f) => { if (VIDEO.test(f.name)) o.clips.push(f); else if (PHOTO.test(f.name)) o.photos.push(f); else o.docs.push(f); });
        return o;
      };
      /** Vrai si la vidéo a été reliée à son emplacement ; faux : il faut l'envoyer en copie (navigateur). */
      async function linkClip(f, id) {
        const path = window.bspDesktop && window.bspDesktop.pathOf ? window.bspDesktop.pathOf(f) : '';
        if (!path) return false;
        try { const d = await call('/link', JSONPOST({ path, id })); fresh(d, !id); return true; }
        catch (e) { if (['local-only', 'path'].includes(e.code)) return false; toast(e.code === 'type' ? T('slides_bad_type', { name: f.name }) : t('slides_import_failed')); return true; }
      }
      const justIn = new Set(), probing = new Set();
      function fresh(d, isNew) {
        if (isNew) justIn.add(d.id);
        if (d.slides) SL.full[d.id] = d;
        SL.cur = d.id; if (!SL.decks.some((x) => x.id === d.id)) SL.decks.unshift(Object.assign({ count: 1 }, d, { status: 'ready' }));
        C.show();
      }
      /** Première lecture d'une vidéo : durée, taille, miniature, et vérification qu'elle se lit. */
      async function probe(d) {
        if (d.info || probing.has(d.id) || SL.bad[d.id] === d.rev || !d.slides[0]) return;
        probing.add(d.id);
        const v = document.createElement('video'), m = d.slides[0].media[0];
        v.muted = true; v.preload = 'auto'; v.crossOrigin = 'anonymous';
        const event = (ok, ms) => new Promise((yes, no) => { v.addEventListener(ok, yes, { once: true }); v.addEventListener('error', no, { once: true }); setTimeout(no, ms); });
        try {
          const ready = event('loadeddata', 20000);
          v.src = (C.base() || '') + `/slides/${d.id}/media/${m.src}`;
          await ready;
          if (!v.videoWidth) throw new Error('no image');
          const seek = event('seeked', 15000); v.currentTime = Math.min(5, (isFinite(v.duration) ? v.duration : 0) * 0.1) || 0.01; await seek;
          const th = await shrink(v, v.videoWidth, v.videoHeight, 480, 480, 0.8);
          const full = await call('/' + d.id + '/picture', { method: 'POST', body: th }, `&th=${th.size}&dur=${isFinite(v.duration) ? v.duration : 0}&w=${v.videoWidth}&h=${v.videoHeight}`);
          SL.full[d.id] = full; SL.sig = '';
        } catch (e) {
          if (justIn.has(d.id)) {
            toast(T('clip_unreadable', { name: d.name }));
            await call('/' + d.id, { method: 'DELETE' }).catch(() => {});
            delete SL.full[d.id]; SL.decks = SL.decks.filter((x) => x.id !== d.id); if (SL.cur === d.id) SL.cur = SL.decks[0] ? SL.decks[0].id : null;
          } else SL.bad[d.id] = d.rev;
        }
        justIn.delete(d.id); probing.delete(d.id); v.removeAttribute('src'); v.load();
        C.render(); C.poll();
      }
      function shrink(src, w, hh, W, H, q) {
        const k = Math.min(1, W / w, H / hh), c = document.createElement('canvas');
        c.width = Math.max(1, Math.round(w * k)); c.height = Math.max(1, Math.round(hh * k));
        c.getContext('2d').drawImage(src, 0, 0, c.width, c.height);
        return new Promise((ok, no) => c.toBlob((b) => (b ? ok(b) : no(new Error('image'))), 'image/jpeg', q));
      }
      async function importPhotos(list, into) {
        let d = into || null, n = 0; const bad = [];
        const up = { name: '', pct: 0, stop: false, cancel: () => { up.stop = true; } };
        for (const f of list) {
          if (up.stop) break;
          up.name = f.name; up.pct = Math.round(n / list.length * 100); SL.upload = up; C.render();
          try {
            const bmp = await createImageBitmap(f, { imageOrientation: 'from-image' });
            const th = await shrink(bmp, bmp.width, bmp.height, 480, 480, 0.8);
            // Une photo d'appareil est bien plus grande que l'écran : on garde au plus la 4K.
            const keep = f.size < 8e6 && bmp.width <= 3840 && bmp.height <= 3840 && /\.(jpe?g|png|webp|gif)$/i.test(f.name);
            const img = keep ? f : await shrink(bmp, bmp.width, bmp.height, 3840, 3840, 0.9);
            bmp.close();
            if (!d) d = await call('/photos', JSONPOST({ name: list.length === 1 ? f.name.replace(/\.\w+$/, '') : T('clip_photos_name', { date: new Date().toLocaleDateString(french() ? 'fr' : 'en', { day: 'numeric', month: 'long' }) }) }));
            d = await call('/' + d.id + '/picture', { method: 'POST', body: new Blob([th, img]) }, `&th=${th.size}&name=${encodeURIComponent(f.name)}`);
          } catch (e) { if (e && e.code === 'space') { toast(t('clip_space')); break; } bad.push(f.name); }
          n++;
        }
        SL.upload = null;
        if (bad.length) toast(T('slides_bad_type', { name: bad.slice(0, 3).join(', ') + (bad.length > 3 ? '…' : '') }));
        if (d) { fresh(d); SL.sig = ''; if (deckLive(d.id)) C.changed(); }
        C.render(); C.poll();
      }

      // ── Lecteur ──
      function toggle(k) {
        const p = posOf(k), [a, e] = span(k), over = e && p >= e - 0.05;
        setPlay(k, !SL.play[k].on || over, over ? a : p); C.send(find(k).d);
      }
      function seek(k, v, quiet) { const [a, e] = span(k); setPlay(k, SL.play[k].on, Math.max(a, e ? Math.min(e, v) : v)); C.send(find(k).d, quiet); }

      function timeline(k) {
        const el = h('div', { class: 'bsp-sl-tl', tabindex: '0', role: 'slider', 'aria-label': t('slides_position'), 'aria-valuemin': '0', data: { tl: k } },
          h('i', { class: 'bg' }), h('i', { class: 'cut' }), h('i', { class: 'pr' }), h('i', { class: 'cu' }));
        find(k).o.marks.forEach((m) => { const b = h('i', { class: 'mk', title: m[1], data: { at: m[0] } }, '◆'); el.append(b); });
        const handle = (which) => h('i', { class: 'hd ' + which, title: t(which === 'a' ? 'clip_from' : 'clip_to'), tabindex: '0', role: 'slider', 'aria-label': t(which === 'a' ? 'clip_from' : 'clip_to'), 'aria-valuemin': '0', onkeydown: (e) => {
          const n = { ArrowLeft: -1, ArrowRight: 1 }[e.key]; if (!n) return;
          e.preventDefault(); e.stopPropagation(); trim(k, which, span(k)[which === 'a' ? 0 : 1] + n);
        } });
        el.append(handle('a'), handle('b'));
        let drag = '';
        const at = (e) => { const r = el.getBoundingClientRect(); return Math.min(1, Math.max(0, (e.clientX - r.left) / r.width)) * (SL.dur[k] || 0); };
        const move = (e, end) => { if (drag === 'p') seek(k, at(e), !end); else trim(k, drag, at(e), !end); };
        el.addEventListener('pointerdown', (e) => {
          if (e.button || !SL.dur[k]) return;
          drag = e.target.classList.contains('hd') ? (e.target.classList.contains('a') ? 'a' : 'b') : 'p';
          if (e.target.classList.contains('mk')) { drag = ''; seek(k, Number(e.target.dataset.at)); return; }
          SL.drag = true; el.setPointerCapture(e.pointerId); move(e);
        });
        el.addEventListener('pointermove', (e) => { if (drag) move(e); });
        const up = (e) => { if (!drag) return; if (e.type === 'pointerup') move(e, true); else C.send(find(k).d); drag = ''; SL.drag = false; };
        el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up);
        el.addEventListener('keydown', (e) => { const n = { ArrowLeft: -5, ArrowRight: 5 }[e.key]; if (!n || e.target !== el) return; e.preventDefault(); e.stopPropagation(); seek(k, posOf(k) + n); });
        return el;
      }
      function trim(k, which, v, quiet) {
        const dur = SL.dur[k] || 0, [a, b] = span(k), gap = Math.min(1, dur / 10);
        if (which === 'a') setOpt(k, { a: Math.max(0, Math.min(v, b - gap)) }, true);
        else { const e = Math.min(dur, Math.max(v, a + gap)); setOpt(k, { b: e > dur - 0.05 ? 0 : e }, true); }
        C.send(find(k).d, quiet);
      }

      function readDuration(d, m, k) {
        if (SL.dur[k]) return;
        if (isClip(d) && d.info && d.info.dur) { SL.dur[k] = d.info.dur; return; }
        const v = document.createElement(m.kind === 'audio' ? 'audio' : 'video');
        v.preload = 'metadata'; v.muted = true;
        v.onloadedmetadata = () => { SL.dur[k] = isFinite(v.duration) ? v.duration : 0; v.removeAttribute('src'); v.load(); C.tick(); };
        v.src = (C.base() || '') + `/slides/${d.id}/media/${m.src}`;
      }
      function transport(d, s) {
        const list = s.media || []; if (!list.length) return null;
        const card = h('div', { class: 'bsp-sl-med' });
        list.forEach((m) => {
          if (!m.src) { card.append(h('p', { class: 'warn' }, T('slides_warn_' + (m.warn || 'missing'), { name: m.file || m.name || t('slides_' + m.kind) }))); return; }
          const k = mkey(d, s, m), o = opt(d, s, m);
          if (!SL.play[k]) setPlay(k, false, o.a, o.loop);
          readDuration(d, m, k);
          if (!isClip(d)) card.append(h('b', {}, t('slides_media_' + m.kind) + (list.length > 1 ? ' — ' + (m.name || '') : '')));
          const vol = h('input', { type: 'range', min: '0', max: '100', 'aria-label': t('slides_volume'), oninput: () => { setOpt(k, { vol: vol.value / 100, mute: false }, true); C.sendSoon(d); } }); vol.value = Math.round(o.vol * 100);
          card.append(timeline(k),
            h('div', { class: 'ctl' },
              btn('|◀', () => seek(k, 0), 'nx', { title: t('clip_start0'), 'aria-label': t('clip_start0') }), btn('− 10 s', () => seek(k, posOf(k) - 10)),
              btn('', () => toggle(k), 'pl', { data: { play: k } }), btn('+ 10 s', () => seek(k, posOf(k) + 10)),
              h('span', { class: 'time grow', data: { time: k } }),
              btn(t('clip_mark'), () => { const M = opt(d, s, m).marks.slice(); M.push([Math.round(posOf(k) * 10) / 10, T('clip_mark_n', { n: M.length + 1 })]); M.sort((x, y) => x[0] - y[0]); setOpt(k, { marks: M }, true); C.render(); })),
            h('div', { class: 'ctl' }, btn('', () => setOpt(k, { mute: !find(k).o.mute }), '', { data: { mute: k } }), vol, h('span', { data: { vol: k } }), isClip(d) ? h('span', { class: 'dim grow' }, t('clip_keys')) : null));
          if (o.marks.length) card.append(h('div', { class: 'ctl marks' }, h('span', { class: 'dim' }, t('clip_marks')), o.marks.map((mk, i) => h('span', { class: 'mark' },
            btn(`${mk[1]} · ${hms(mk[0])}`, () => seek(k, mk[0]), '', { title: t('clip_mark_tip'), ondblclick: () => showConfirm(t('clip_rename'), t('clip_mark_n').replace('{n}', i + 1), (v) => { if (!String(v).trim()) return; const M = o.marks.slice(); M[i] = [mk[0], String(v).trim().slice(0, 60)]; setOpt(k, { marks: M }, true); C.render(); }, true, mk[1]) }),
            btn('✕', () => { setOpt(k, { marks: o.marks.filter((_, n) => n !== i) }, true); C.render(); }, 'x', { title: t('clip_mark_del'), 'aria-label': t('clip_mark_del') + ' : ' + mk[1] })))));
        });
        return card;
      }
      const field = (label, el) => h('label', { class: 'f' }, h('span', {}, label), el);
      const check = (v, on) => { const c = h('input', { type: 'checkbox', onchange: () => on(c.checked) }); c.checked = !!v; return c; };
      const numb = (v, lo, hi, step, on) => { const c = h('input', { type: 'number', min: lo, max: hi, step, onchange: () => { c.value = Math.max(lo, Math.min(hi, Number(c.value) || 0)); on(Number(c.value)); } }); c.value = v; return c; };
      function settings(d, s) {
        const list = (s.media || []).filter((m) => m.src); if (!list.length) return null;
        const card = h('div', { class: 'bsp-sl-med bsp-sl-set' }, h('b', {}, t('clip_play_t')));
        list.forEach((m) => {
          const k = mkey(d, s, m), o = opt(d, s, m), clip = isClip(d);
          if (list.length > 1) card.append(h('span', { class: 'dim' }, m.name || t('slides_' + m.kind)));
          card.append(
            field(t('clip_begin'), select([['auto', t('clip_auto')], ['clic', t('clip_click')]], o.start, (v) => setOpt(k, { start: v }))),
            field(t('clip_end'), select([['vide', t('clip_end_vide')], ['image', t('clip_end_image')], ['debut', t('clip_end_debut')], ['suite', t(clip ? 'clip_end_suite' : 'clip_end_suite_p')]], o.end, (v) => setOpt(k, { end: v }))),
            field(t('clip_loop'), check(o.loop, (v) => {
              const p = posOf(k), e = span(k)[1], done = v && !SL.play[k].on && e && p >= e - 0.05;
              setOpt(k, { loop: v }, true);
              if (done && deckLive(d.id)) setPlay(k, true, o.a, true); // déjà finie à l'antenne : elle repart
              C.send(d);
            })),
            field(t('clip_fi'), numb(o.fi, 0, 10, 0.5, (v) => setOpt(k, { fi: v }))), field(t('clip_fo'), numb(o.fo, 0, 10, 0.5, (v) => setOpt(k, { fo: v }))),
            h('div', { class: 'f' }, h('span', {}, t('clip_cut')), h('span', { class: 'time' }, h('span', { data: { cut: k } }), ' ', btn(t('clip_all'), () => setOpt(k, { a: 0, b: 0 }), 'sm'))));
          if (clip) card.append(field(t('clip_fit'), select([['contain', t('clip_contain')], ['cover', t('clip_cover')]], o.fit, (v) => { setOpt(k, { fit: v }, true); C.changed(); })));
        });
        card.append(field(t('slides_sound_on'), select([['all', t('slides_all')], ...outputs()], outputs().some((x) => x[0] === SL.sound) ? SL.sound : 'all', (v) => { SL.sound = v; C.savePrefs(); C.send(d); })), h('p', { class: 'dim' }, t('clip_cut_help')));
        return card;
      }
      function tick(w) {
        const each = (n, f) => w.querySelectorAll('[data-' + n + ']').forEach((e) => f(e, e.dataset[n]));
        each('play', (b, k) => { const on = !!(SL.play[k] && SL.play[k].on), v = on ? '❚❚' : '▶'; if (b.textContent !== v) { b.textContent = v; b.setAttribute('aria-label', t(on ? 'slides_pause' : 'slides_play')); } });
        each('time', (b, k) => { const p = posOf(k); b.textContent = `${hms(p)} / ${hms(SL.dur[k])} · ${T('clip_left', { t: hms(span(k)[1] - p) })}`; });
        each('cut', (b, k) => { const [a, e] = span(k); b.textContent = hms(a) + ' → ' + hms(e); });
        each('mute', (b, k) => { const m = find(k).o.mute; b.textContent = t(m ? 'clip_muted' : 'clip_sound'); b.setAttribute('aria-pressed', String(!m)); });
        each('vol', (b, k) => { const o = find(k).o; b.textContent = (o.mute ? 0 : Math.round(o.vol * 100)) + ' %'; });
        each('tl', (el, k) => {
          const dur = SL.dur[k] || 0, [a, e] = span(k), p = posOf(k), x = (v) => (dur ? v / dur * 100 : 0) + '%', q = (c) => el.querySelector('.' + c).style;
          q('cut').left = x(a); q('cut').width = x(e - a); q('pr').left = x(a); q('pr').width = x(Math.max(0, p - a)); q('cu').left = x(p); q('hd.a').left = x(a); q('hd.b').left = dur ? x(e) : '100%';
          el.querySelectorAll('.mk').forEach((m) => { m.style.left = x(Number(m.dataset.at)); });
          el.setAttribute('aria-valuemax', Math.round(dur)); el.setAttribute('aria-valuenow', Math.round(p)); el.setAttribute('aria-valuetext', hms(p));
          [['.a', a], ['.b', e]].forEach((y) => { const hd = el.querySelector('.hd' + y[0]); hd.setAttribute('aria-valuemax', Math.round(dur)); hd.setAttribute('aria-valuenow', Math.round(y[1])); hd.setAttribute('aria-valuetext', hms(y[1])); });
        });
      }

      // ── Copies sur les autres PC ──
      const remotes = () => (typeof bspScreensAdded !== 'undefined' && Array.isArray(bspScreensAdded) ? bspScreensAdded : []).filter((s) => s && s.isRemote).map((s) => s.id);
      const nameOut = (id) => (outputs().find((o) => o[0] === id) || [id, id])[1];
      const names = (v) => v.outs.map(nameOut).join(', ') || '—';
      const pct = (c) => (c && c.size ? Math.floor(c.got / c.size * 100) : 0);
      const setCopy = (d, dev, state) => call('/' + d.id + '/copy', JSONPOST({ dev, state })).then((r) => { SL.devices = r.devices; C.render(); C.poll(); }, () => toast(t('slides_save_failed')));
      function copyText(v, c) {
        if (!c) return t('copy_none_text');
        if (c.ready) return t('copy_done_text');
        const so = T('copy_going', { got: bytes(c.got), size: bytes(c.size) });
        if (c.err) return so + ' · ' + t(c.err === 'space' ? 'copy_space' : 'copy_nofile');
        if (!v.online) return so + ' · ' + t('copy_wait');
        return so + (c.state === 'send' && v.rate > 1e4 ? ` · ${comma((v.rate / 1e6).toFixed(v.rate < 1e7 ? 1 : 0))} ${bytes(1e6).split(' ')[1]}/s · ${T('copy_eta', { t: long((c.size - c.got) / v.rate) })}` : '');
      }
      const copyState = (v, c) => (!c ? [v.online ? 'copy_none' : 'copy_off', 'wa'] : c.ready ? ['copy_ready', 'ok'] : !v.online ? ['copy_off', 'wa'] : c.state === 'pause' ? ['copy_paused', 'wa'] : [null, 'wa']);
      function copies(d) {
        const devs = SL.devices || [], far = remotes(), clip = isClip(d);
        if (!clip && !isPhotos(d) && !far.length && !devs.length) return null;
        const row = (title, state, cls, text, ...more) => h('div', { class: 'cp' }, h('div', { class: 'top' }, h('b', {}, title), h('span', { class: cls }, state)), ...more, text ? h('span', { class: 'dim' }, text) : null);
        const card = h('div', { class: 'bsp-sl-med bsp-sl-cp' }, h('b', {}, t('copy_t')), row(t('copy_here'), t('copy_ready'), 'ok', clip && d.link && !d.link.includes(d.id) ? t('copy_here_text') : ''));
        devs.forEach((v) => {
          const c = v.decks[d.id], [st, cls] = copyState(v, c), b = [];
          if (!v.online && !c) return;
          if (!c) b.push(btn(t('copy_send'), () => setCopy(d, v.dev, 'send'), 'ok'));
          else {
            if (!c.ready) b.push(c.err || c.state === 'pause' ? btn(t('copy_resume'), async () => { if (c.state === 'send') await call('/' + d.id + '/copy', JSONPOST({ dev: v.dev, state: 'pause' })).then(() => new Promise((ok) => setTimeout(ok, 4500)), () => {}); setCopy(d, v.dev, 'send'); }, 'ok') : btn(t('copy_pause'), () => setCopy(d, v.dev, 'pause')));
            b.push(btn(t('copy_remove'), () => setCopy(d, v.dev, 'remove')));
          }
          const r = row(names(v), st ? t(st) : pct(c) + ' %', cls, copyText(v, c), c && !c.ready ? C.bar(pct(c), { data: { cpbar: v.dev }, 'aria-label': t('copy_t') }) : null);
          r.querySelector('.top span').dataset.cpst = v.dev; r.lastChild.dataset.cptx = v.dev;
          r.append(h('div', { class: 'ctl' }, b)); card.append(r);
        });
        far.filter((id) => !devs.some((v) => (v.online || v.decks[d.id]) && v.outs.includes(id))).forEach((id) => card.append(row(nameOut(id), t('copy_off'), 'wa', t('copy_off_text'))));
        if (!far.length && !devs.length) card.append(h('span', { class: 'dim' }, t('copy_no_remote')));
        return card;
      }
      /** Avancement sur place, sans redessiner. */
      function syncCopies() {
        const w = document.getElementById('bsp-slw');
        (SL.devices || []).forEach((v) => {
          const c = v.decks[SL.cur], q = (n) => w && w.querySelector(`[data-${n}="${v.dev}"]`);
          if (c && !c.ready) { if (q('cpst')) { const st = copyState(v, c)[0]; q('cpst').textContent = st ? t(st) : pct(c) + ' %'; } if (q('cptx')) q('cptx').textContent = copyText(v, c); if (q('cpbar')) C.setBar(q('cpbar'), pct(c)); }
        });
        document.querySelectorAll('[data-cplist]').forEach((e) => { e.textContent = copyLine(e.dataset.cplist); });
      }
      const running = (id) => (SL.devices || []).find((v) => v.decks[id] && !v.decks[id].ready);
      const copyLine = (id) => { const v = running(id); return v ? `${names(v)} : ${pct(v.decks[id])} %` : ''; };
      const copySig = () => (SL.devices || []).map((v) => [v.dev, v.online, v.outs, Object.entries(v.decks).map(([id, c]) => [id, c.ready, c.state, c.err])]);
      /** Écrans d'un autre PC qui n'ont pas toute la vidéo, parmi ceux visés. */
      function notReady(d, target) {
        if (!isClip(d)) return null;
        const outs = target === 'all' ? outputs().map((o) => o[0]) : [target];
        const late = (SL.devices || []).filter((v) => v.online && v.outs.some((o) => outs.includes(o)) && !(v.decks[d.id] && v.decks[d.id].ready));
        if (!late.length) return null;
        const no = [].concat(...late.map((v) => v.outs)).filter((o) => outs.includes(o));
        return { no, ready: outs.filter((o) => !no.includes(o)), p: Math.min(...late.map((v) => pct(v.decks[d.id]))) };
      }
      function askBox(d) {
        if (!SL.ask || SL.ask.id !== d.id) return null;
        const r = notReady(d, SL.ask.target); if (!r) { SL.ask = null; return null; }
        const go = (f) => () => { const target = SL.ask.target; SL.ask = null; f(target); C.render(); };
        return h('div', { class: 'bsp-sl-warn', role: 'alert' }, h('b', {}, T('copy_ask', { names: r.no.map(nameOut).join(', '), p: r.p })), r.ready.length ? ' ' + t('copy_ask_text') : '',
          h('div', { class: 'ctl' }, r.ready.length ? btn(t('copy_ask_ready'), go(() => r.ready.forEach((o) => C.project(d.id, o))), 'ok') : null, btn(t('copy_ask_all'), go((x) => C.project(d.id, x))), btn(t('copy_ask_wait'), go(() => {}))));
      }

      // ── Photos ──
      function autoTick() {
        Object.keys(SL.auto).forEach((id) => {
          const a = SL.auto[id], d = SL.full[id], lv = deckLive(id);
          if (!d || (a.live && !lv)) { delete SL.auto[id]; if (SL.open) C.render(); return; }
          a.live = lv;
          const o = photoOpt(d); if (Date.now() - a.at < o.every * 1000 || SL.off[id]) return;
          const i = d.slides.indexOf(slideOf(d)), n = d.slides[i + 1] || (o.loop ? d.slides[0] : null);
          if (!n || n === d.slides[i]) { delete SL.auto[id]; C.render(); return; }
          a.at = Date.now(); C.showSlide(d, n.sid);
        });
      }
      const nudge = (id) => { if (SL.auto[id]) SL.auto[id].at = Date.now(); };
      const photoSave = (d, o) => call('/' + d.id + '/options', JSONPOST(o)).then((x) => { SL.full[d.id] = x; SL.sig = ''; if (deckLive(d.id)) C.changed(); else C.render(); C.poll(); }, () => toast(t('slides_save_failed')));

      // ── Espace de travail d'une vidéo ou d'un groupe de photos ──
      let bigKey = '', bigEl = null, dragFrom = -1;
      function space(d, sum, bar, live, off, liveText) {
        const s = slideOf(d), out = [], clip = isClip(d);
        out.push(h('div', { class: 'bsp-sl-hd' }, h('span', { class: 'bsp-sl-ic ' + d.type }, label(d.type)),
          h('div', { class: 'ttl' }, h('strong', { title: d.name }, d.name), h('small', {}, count(d))),
          btn(t('slides_to_setlist'), C.addToSetlist),
          btn(t('clip_rename'), () => showConfirm(t('clip_rename'), t('clip_rename_text'), (v) => { if (String(v).trim()) photoSave(d, { name: String(v) }); }, true, d.name)),
          btn(t('slides_delete'), () => C.remove(d))));
        const warn = (x) => out.push(h('p', { class: 'bsp-sl-warn' }, x));
        if (clip) {
          const c = d.codecs || [], snd = c.find((x) => /^(ac-3|ec-3|dts[a-z])$/.test(x));
          if (sum.missing) out.push(h('div', { class: 'bsp-sl-warn' }, h('b', {}, t('clip_missing')), h('p', {}, T('clip_missing_text', { path: d.link || '' })), btn(t('clip_find'), () => C.pickFile({ clip: d.id }), 'ok')));
          else if (SL.bad[d.id] === d.rev) warn(T('clip_unreadable', { name: d.name }));
          if (snd) warn(T('clip_bad_sound', { c: { 'ac-3': 'Dolby AC-3', 'ec-3': 'Dolby E-AC-3' }[snd] || 'DTS' }));
          if (c.some((x) => /^(hvc1|hev1)$/.test(x))) warn(t('clip_hevc'));
          if (!sum.missing) probe(d);
        }
        out.push(bar); const ask = askBox(d); if (ask) out.push(ask);
        if (!s) { out.push(h('p', { class: 'dim' }, t('ph_none')), btn(t('ph_add'), () => C.pickFile({ photos: d.id }), 'ok')); return out; }

        const m = clip ? s.media[0] : null, k = clip ? mkey(d, s, m) : '', fit = clip ? opt(d, s, m).fit : photoOpt(d).fit;
        const key = d.id + (clip ? m.src : s.img) + fit;
        if (key !== bigKey || !bigEl) {
          let img = null; if (!clip) { img = new Image(); img.decoding = 'sync'; img.src = C.pic(d, s.img); }
          bigEl = h('div', { class: 'bsp-sl-st', id: 'bsp-sl-big' }, bspSlidesBuildBox({ kind: d.type, fit, media: clip ? [Object.assign({}, m, { key: k, src: (C.base() || '') + `/slides/${d.id}/media/${m.src}` })] : [] }, img, (u) => u));
          bigKey = key;
        }
        bigEl.style.maxWidth = `max(320px, calc((100vh - ${clip ? 510 : 625}px) * 1.7778))`; // les boutons restent visibles sans défiler
        bigEl.classList.toggle('live', live && !off); bigEl.classList.toggle('is-off', off);
        const cap = h('div', { class: 'cap' }, h('span', { class: live ? 'lv' : '' }, liveText));
        if (clip) { out.push(h('div', { class: 'bsp-sl-row' }, h('div', { class: 'main' }, cap, bigEl, transport(d, s)), h('div', { class: 'side' }, remotes().length || (SL.devices || []).length ? [copies(d), settings(d, s)] : [settings(d, s), copies(d)]))); return out; }

        const i = d.slides.indexOf(s), n = d.slides.length, o = photoOpt(d), run = !!SL.auto[d.id];
        const setP = (patch) => { saveOpts(d, { photo: Object.assign({}, d.opts && d.opts.photo, patch) }); C.changed(); };
        const go = (x) => C.showSlide(d, d.slides[(i + x + n) % n].sid);
        out.push(h('div', { class: 'bsp-sl-row' },
          h('div', { class: 'main' }, cap, bigEl, h('div', { class: 'ctl' }, btn('←', () => go(-1), 'nx', { 'aria-label': t('ph_prev') }), h('span', { class: 'time' }, `${i + 1} / ${n}`), btn('→', () => go(1), 'nx', { 'aria-label': t('ph_next') }),
            btn(t(run ? 'ph_pause' : 'ph_run'), () => { if (run) delete SL.auto[d.id]; else SL.auto[d.id] = { at: Date.now(), live }; C.render(); }, run ? 'ok' : '', { disabled: n < 2 }),
            h('span', { class: 'grow' }), btn(t('ph_del'), () => { if (n === 1) C.remove(d); else photoSave(d, { removePhoto: s.sid }); }))),
          h('div', { class: 'side' }, h('div', { class: 'bsp-sl-med bsp-sl-set' }, h('b', {}, t('ph_show')), h('span', { class: 'dim' }, t('ph_fit')),
            seg([['flou', t('ph_flou')], ['noir', t('ph_noir')], ['remplir', t('ph_remplir')]], o.fit, (v) => setP({ fit: v }), t('ph_fit')),
            field(t('ph_every'), numb(o.every, 1, 600, 1, (v) => setP({ every: v }))), field(t('ph_loop'), check(o.loop, (v) => setP({ loop: v })))), copies(d))));
        const strip = h('div', { class: 'bsp-sl-th' }, d.slides.map((x, j) => {
          const b = C.thumb(d, x, j, x === s, live);
          b.addEventListener('click', () => C.pick(x.sid));
          b.draggable = true;
          b.addEventListener('dragstart', (e) => { dragFrom = j; e.dataTransfer.effectAllowed = 'move'; e.dataTransfer.setData('text/plain', ''); });
          b.addEventListener('dragend', () => { dragFrom = -1; });
          b.addEventListener('dragover', (e) => { if (dragFrom < 0) return; e.preventDefault(); b.classList.add('over'); });
          b.addEventListener('dragleave', () => b.classList.remove('over'));
          b.addEventListener('drop', (e) => { if (dragFrom < 0) return; e.preventDefault(); const ids = d.slides.map((y) => y.sid); ids.splice(j, 0, ids.splice(dragFrom, 1)[0]); dragFrom = -1; photoSave(d, { order: ids }); });
          return b;
        }), h('button', { type: 'button', class: 'bsp-sl-tb', onclick: () => C.pickFile({ photos: d.id }) }, h('span', { class: 'bsp-sl-st add' }, t('ph_add')), ' '));
        out.push(h('div', {}, h('div', { class: 'cap' }, t('ph_help')), strip));
        return out;
      }

      const label = (type) => ({ pdf: 'PDF', video: t('slides_video').toUpperCase(), photo: 'PHOTO' }[type] || 'PPTX');
      function count(d, short) {
        if (isPhotos(d)) { const n = d.count != null ? d.count : d.slides.length; return (n === 1 ? t('clip_photos_1') : T('clip_photos', { n })) + (d.size ? ' · ' + bytes(d.size) : ''); }
        return [d.size && bytes(d.size), d.info && d.info.dur && long(d.info.dur), !short && d.info && d.info.w && `${d.info.w} × ${d.info.h}`].filter(Boolean).join(' · ');
      }
      /** Barre d'espace et flèches pour une vidéo. Vrai si la touche est prise. */
      function key(e, d) {
        if (!isClip(d) || !d.slides[0]) return false;
        const k = mkey(d, d.slides[0], d.slides[0].media[0]); if (!SL.play[k]) return false;
        if (e.key === ' ') toggle(k); else if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') seek(k, posOf(k) + (e.key === 'ArrowLeft' ? -5 : 5)); else return false;
        return true;
      }
      return { isClip, isPhotos, opt, find, span, photoOpt, sortFiles, linkClip, fresh, importPhotos, transport, settings, copies, tick, syncCopies, copyLine, copySig, running, notReady, autoTick, nudge, space, label, count, key };
    }
