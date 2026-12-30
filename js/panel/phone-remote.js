    // ===== PHONE REMOTE (panel side) =====
    // The phone page (BSP_phone.html, served by the network server) holds no data of its
    // own: it asks the panel over the relay and the panel answers. All messages are
    // PHONE_* payloads inside the ordinary RS_ENVELOPE flow — the server relays them like
    // anything else, and enforces that only the slot-holding phone can send commands.
    //
    // Slides sent to the phone are built with getPagesFromItem() using the CURRENT
    // panel settings (no override), so the page index the phone taps is exactly the
    // page index the panel projects — what you tap is what appears.

    function bspPhoneStripHtml(s) {
      const div = document.createElement('div');
      div.innerHTML = String(s == null ? '' : s);
      return (div.textContent || '').replace(/\s+/g, ' ').trim();
    }

    // Lignes-par-page PROPRES au type (verset/chant), lues depuis le profil du type, et NON
    // le global `linesPerPage` (qui suit l'onglet affiché sur le PC). Sans ça, le téléphone
    // pouvait paginer un chant avec la valeur de l'onglet Bible → l'index tapé ne tombait pas
    // sur la même page que la projection → « ce n'est pas la ligne correspondante qui passe ».
    function bspPhoneKindLinesPerPage(isBible) {
      try {
        const prof = (typeof ensureProjectionSettingsProfiles === 'function')
          ? ensureProjectionSettingsProfiles()[isBible ? 'bible' : 'songs'] : null;
        const n = prof ? Number(prof.linesPerPage) : NaN;
        return (Number.isFinite(n) && n >= 1) ? n : null;
      } catch (_) { return null; }
    }

    function bspPhoneNorm(s) {
      return String(s == null ? '' : s).replace(/\s+/g, ' ').trim();
    }

    // Dit au téléphone ce qui est RÉELLEMENT à l'antenne (d'où que vienne la projection : PC,
    // téléphone, setlist). Sans ça, le téléphone supposait que sa dernière diapo tapée l'était
    // toujours : surlignage faux, et « re-taper = effacer » effaçait au lieu de projeter.
    function bspPhoneNotifyLive() {
      try {
        if (!isLive || !livePointer) { bspPhoneReply({ type: 'PHONE_LIVE', kind: '' }); return; }
        const msg = { type: 'PHONE_LIVE', page: Number(liveLineCursor) || 0 };
        let item = null, isBible = false;
        if (livePointer.source === 'schedule') {
          msg.kind = 'setlist'; msg.i = livePointer.index; item = schedule[livePointer.index];
          isBible = !!(item && (item._metaKind === 'bible_verse' || item.version));
        } else if (livePointer.kind === 'bible') {
          msg.kind = 'bible'; msg.version = livePointer.version; msg.chapterIndex = livePointer.index;
          item = (bibles[livePointer.version] || [])[livePointer.index]; isBible = true;
        } else {
          msg.kind = 'song'; msg.i = livePointer.index; item = songs[livePointer.index];
          msg.id = (item && item.id) || '';
        }
        if (item) {
          const lpp = Math.max(1, Number(liveLinesPerPage) || Number(linesPerPage) || 1);
          const pages = getPagesFromItem(item, isBible, lpp);
          const p = pages[Math.max(0, Math.min(msg.page, pages.length - 1))];
          msg.text = p ? bspPhoneNorm(bspPhoneStripHtml(p.raw || p.text || '')) : '';
        }
        bspPhoneReply(msg);
      } catch (_) {}
    }
    window.bspPhoneNotifyLive = bspPhoneNotifyLive;

    function bspPhoneSlidesFor(item, isBible) {
      try {
        // Même pagination que la projection : on fixe sur les lignes-par-page du TYPE.
        const lc = bspPhoneKindLinesPerPage(isBible);
        return getPagesFromItem(item, isBible, lc).map(p => bspPhoneStripHtml(p.raw || p.text || ''));
      } catch (_) {
        return [];
      }
    }

    // Books of a version, in canon order of appearance: [{name, chapters}].
    function bspPhoneBooksIndex(version) {
      const chapters = bibles[version] || [];
      const books = [];
      const byName = {};
      chapters.forEach((ch) => {
        const name = ch.book || '';
        if (!name) return;
        if (!byName[name]) {
          byName[name] = { name, chapters: 0, nums: [] };
          books.push(byName[name]);
        }
        byName[name].chapters++;
        // Numéros RÉELS (Bibles partielles : NT seul, chapitres manquants…) — le téléphone ne
        // suppose plus 1..N.
        byName[name].nums.push(String(ch.chapter == null ? byName[name].chapters : ch.chapter));
      });
      return books;
    }

    function bspPhoneChapterIndex(version, book, chapterNo) {
      const chapters = bibles[version] || [];
      for (let i = 0; i < chapters.length; i++) {
        if ((chapters[i].book || '') === book && String(chapters[i].chapter) === String(chapterNo)) return i;
      }
      return -1;
    }

    function bspPhoneReply(msg) {
      if (typeof relaySend === 'function') relaySend(msg);
    }

    // Découpage en vigueur (lignes/page par type + sections) : envoyé au téléphone pour qu'il
    // sache quand ses diapos sont périmées (ex. passage de 2 à 1 ligne sur le PC) et les
    // redemande — sinon il affichait un découpage et l'écran en projetait un autre.
    function bspPhonePaging() {
      return {
        songs: bspPhoneKindLinesPerPage(false),
        bible: bspPhoneKindLinesPerPage(true),
        sections: (typeof shouldDisplaySongsBySection === 'function') ? !!shouldDisplaySongsBySection() : false
      };
    }

    // Retrouve un chant par son IDENTIFIANT (stable), pas par sa position : la liste peut
    // être réordonnée entre-temps (tri A-Z au chargement/import, suppression, synchro cloud) ;
    // la position seule visait alors un AUTRE chant. Repli sur la position si pas d'id.
    function bspPhoneResolveSongIndex(payload) {
      const id = String((payload && payload.id) || '');
      if (id) {
        const k = songs.findIndex((s) => s && String(s.id || '') === id);
        if (k >= 0) return k;
      }
      const i = Number(payload && payload.i);
      if (!Number.isInteger(i) || !songs[i]) return -1;
      // Un id était donné mais ne correspond plus à cette position : chant déplacé/supprimé.
      if (id && songs[i].id && String(songs[i].id) !== id) return -1;
      return i;
    }

    // Même idée pour la setlist (les doublons y sont autorisés : on vérifie le titre).
    function bspPhoneResolveSetlistIndex(payload) {
      const i = Number(payload && payload.i);
      const title = String((payload && payload.title) || '');
      if (Number.isInteger(i) && schedule[i] && (!title || String(schedule[i].title || '') === title)) return i;
      if (!title) return -1;
      let best = -1, bestDist = Infinity;
      schedule.forEach((e, k) => {
        if (e && String(e.title || '') === title && Math.abs(k - i) < bestDist) { best = k; bestDist = Math.abs(k - i); }
      });
      return best;
    }

    function bspPhoneBuildSync() {
      return {
        type: 'PHONE_SYNC',
        ts: Date.now(),
        paging: bspPhonePaging(),
        bibleVersions: Object.keys(bibles),
        bibleLanguages: (typeof bspBibleLangs === 'object' && bspBibleLangs) ? bspBibleLangs : {},
        songs: songs.map((s, i) => ({ i, id: (s && s.id) || '', title: s.title || ('Chant ' + (i + 1)) })),
        setlist: schedule.map((e, i) => (e && e._metaKind === 'subtitle') ? {
          i,
          title: e.title || ('Sous-titre ' + (i + 1)),
          kind: 'subtitle',
          subId: e.subId || ''
        } : (e && e._metaKind === 'slides') ? {
          i,
          title: e.title || 'Diapos',
          kind: 'slides',
          deckId: e.deckId || ''
        } : (e && e._metaKind === 'timer') ? {
          i,
          title: e.title || 'Minuteur',
          kind: 'timer'
        } : (e && e._metaKind === 'section') ? {
          i,
          title: e.title || '',
          kind: 'section'
        } : {
          i,
          title: e.title || ('Élément ' + (i + 1)),
          kind: (e._metaKind === 'bible_verse' || e.version) ? 'bible' : 'song'
        }),
        slidesLive: (typeof bspSlidesPhoneState === 'function') ? bspSlidesPhoneState() : {},
        timer: (typeof bspTimerPhoneState === 'function') ? bspTimerPhoneState() : null,
        setlistMeta: {
          title: (typeof setlistMeta !== 'undefined' && setlistMeta.title) || '',
          comment: (typeof setlistMeta !== 'undefined' && setlistMeta.comment) || ''
        },
        // Sous-titres : contrôle depuis le téléphone (afficher/masquer + éditer Libellé/Texte).
        // On n'envoie que l'essentiel (le design/anim reste piloté par le PC).
        subtitles: (Array.isArray(bspSubtitles) ? bspSubtitles : []).map((s) => ({
          id: s.id, type: s.type, label: s.label || '', value: s.value || ''
        })),
        subtitleLiveId: (typeof bspSubtitleLiveId !== 'undefined') ? bspSubtitleLiveId : null,
        subtitleLiveByOutput: (typeof bspSubtitleLiveByOutput !== 'undefined') ? bspSubtitleLiveByOutput : {},
        // Sorties disponibles (Live + écrans) : pour le play isolé depuis le téléphone.
        subtitleOutputs: [{ id: 'all', name: (typeof t === 'function' ? t('subtitle_target_all') : 'Tous les écrans') }, { id: 'obs', name: (typeof t === 'function' ? t('subtitle_output_live') : 'Live') }]
          .concat((typeof bspScreensAdded !== 'undefined' && Array.isArray(bspScreensAdded) ? bspScreensAdded : []).map((s) => ({ id: s.id, name: (typeof bspDesignTargetLabel === 'function' ? bspDesignTargetLabel(s.id) : (s.name || s.id)) })))
      };
    }

    // The phone must FOLLOW the panel: whenever the library or the setlist changes on
    // the PC, an updated sync is pushed — the phone never has to ask again. Debounced,
    // and skipped when nothing visible to the phone actually changed (saveState fires
    // on many mutations that don't concern it).
    let bspPhoneSyncTimer = 0;
    let bspPhoneSyncLastHash = '';

    function bspPhoneScheduleSyncBroadcast() {
      if (bspPhoneSyncTimer) return;
      bspPhoneSyncTimer = setTimeout(() => {
        bspPhoneSyncTimer = 0;
        try {
          const msg = bspPhoneBuildSync();
          const hash = JSON.stringify([msg.paging, msg.bibleVersions, msg.bibleLanguages, msg.songs, msg.setlist, msg.setlistMeta, msg.subtitles, msg.subtitleLiveId, msg.subtitleLiveByOutput, msg.subtitleOutputs, msg.slidesLive, msg.timer]);
          if (hash === bspPhoneSyncLastHash) return;
          bspPhoneSyncLastHash = hash;
          bspPhoneReply(msg);
        } catch (_) {}
      }, 800);
    }

    async function bspHandlePhoneMessage(payload) {
      const type = payload && payload.type;
      try {
        if (type === 'PHONE_SYNC_REQUEST') {
          bspPhoneReply(bspPhoneBuildSync());
          return;
        }

        if (type === 'PHONE_BOOKS_GET') {
          const version = String(payload.version || '');
          if (!(version in bibles)) { bspPhoneReply({ type: 'PHONE_BOOKS', version, books: [] }); return; }
          if (typeof ensureBibleLoaded === 'function') await ensureBibleLoaded(version);
          bspPhoneReply({ type: 'PHONE_BOOKS', version, books: bspPhoneBooksIndex(version) });
          return;
        }

        if (type === 'PHONE_BIBLE_GET') {
          const version = String(payload.version || '');
          if (typeof ensureBibleLoaded === 'function' && (version in bibles)) await ensureBibleLoaded(version);
          const idx = bspPhoneChapterIndex(version, String(payload.book || ''), payload.chapter);
          const item = idx >= 0 ? (bibles[version] || [])[idx] : null;
          bspPhoneReply({
            type: 'PHONE_BIBLE',
            version, book: payload.book, chapter: payload.chapter, chapterIndex: idx,
            lpp: bspPhoneKindLinesPerPage(true),
            slides: item ? bspPhoneSlidesFor(item, true) : []
          });
          return;
        }

        // Recherche de versets depuis le téléphone — EXACTEMENT la recherche du PC : une
        // référence (« Gen 1:1 », « Jean 3 », « 1 Co 13:4 ») via findBibleReferenceMatches,
        // sinon un mot-clé via findBibleKeywordMatches. Chaque résultat porte l'index de PAGE
        // (même découpage getPagesFromItem que les slides envoyées au téléphone), pour ouvrir
        // le chapitre sur le bon verset, le projeter ou l'ajouter à la setlist.
        if (type === 'PHONE_BIBLE_SEARCH') {
          const version = String(payload.version || '');
          const query = String(payload.query || '').trim().slice(0, 120);
          const reply = (results, mode) => bspPhoneReply({ type: 'PHONE_BIBLE_SEARCH_RESULT', version, query, mode, results });
          if (!query || !(version in bibles)) { reply([], 'none'); return; }
          if (typeof ensureBibleLoaded === 'function') await ensureBibleLoaded(version);
          const list = bibles[version] || [];
          let mode = 'ref';
          let raw = (typeof isBibleReferenceQuery === 'function' && isBibleReferenceQuery(query))
            ? findBibleReferenceMatches(query, { versionId: version }) : [];
          if (!raw.length) {
            mode = 'keyword';
            raw = (typeof findBibleKeywordMatches === 'function') ? findBibleKeywordMatches(query, { versionId: version, maxResults: 80 }) : [];
          }
          const pagesByChapter = {};
          const results = raw.slice(0, 80).map((r) => {
            const ch = list[r.chapterIndex];
            if (!ch) return null;
            if (!pagesByChapter[r.chapterIndex]) {
              try { pagesByChapter[r.chapterIndex] = getPagesFromItem(ch, true); } catch (_) { pagesByChapter[r.chapterIndex] = []; }
            }
            const pages = pagesByChapter[r.chapterIndex];
            const page = (typeof findBiblePageByVerse === 'function') ? findBiblePageByVerse(pages, r.verse) : null;
            return {
              chapterIndex: r.chapterIndex,
              book: String(r.book || ch.book || ''),
              chapter: String(r.chapter || ch.chapter || ''),
              verse: String(r.verse || ''),
              text: String(r.text || '').slice(0, 240),
              pageIndex: page ? Math.max(0, pages.indexOf(page)) : 0
            };
          }).filter(Boolean);
          reply(results, mode);
          return;
        }

        if (type === 'PHONE_SONG_GET') {
          const k = bspPhoneResolveSongIndex(payload);
          const song = k >= 0 ? songs[k] : null;
          bspPhoneReply({
            type: 'PHONE_SONG',
            i: Number(payload.i), // la position DEMANDÉE (le téléphone s'en sert pour filtrer)
            at: k,                // la position RÉELLE actuelle
            id: song ? (song.id || '') : String(payload.id || ''),
            title: song ? (song.title || '') : '',
            lpp: bspPhoneKindLinesPerPage(false),
            slides: song ? bspPhoneSlidesFor(song, false) : []
          });
          return;
        }

        if (type === 'PHONE_SETLIST_GET') {
          const i = Number(payload.i);
          const entry = schedule[i];
          const isBible = !!(entry && (entry._metaKind === 'bible_verse' || entry.version));
          bspPhoneReply({
            type: 'PHONE_SETLIST_ITEM', i,
            title: entry ? (entry.title || '') : '',
            lpp: bspPhoneKindLinesPerPage(isBible),
            slides: entry ? bspPhoneSlidesFor(entry, isBible) : []
          });
          return;
        }

        if (type === 'PHONE_PROJECT') {
          const kind = payload.kind;
          const pageIndex = Math.max(0, Number(payload.pageIndex) || 0);
          if (kind === 'bible') {
            const version = String(payload.version || '');
            if (!(version in bibles)) return;
            if (typeof ensureBibleLoaded === 'function') await ensureBibleLoaded(version);
            activeBibleVersion = version;
            if (typeof evictInactiveBibles === 'function') evictInactiveBibles();
            const idx = Number(payload.chapterIndex);
            if (!Number.isInteger(idx) || idx < 0 || idx >= (bibles[version] || []).length) return;
            buttonContextTab = 'bible';
            selectItem(idx, { skipButtonView: false });
          } else if (kind === 'song') {
            const i = bspPhoneResolveSongIndex(payload);
            if (i < 0) return;
            buttonContextTab = 'songs';
            selectItem(i);
          } else if (kind === 'setlist') {
            const i = bspPhoneResolveSetlistIndex(payload);
            if (i < 0) return;
            payload.i = i;
            buttonContextTab = 'schedule';
            selectItem(i);
          } else return;
          lineCursor = pageIndex;
          // Picking a slide from the phone behaves like clicking it in the workspace:
          // it never yanks the setlist selection forward.
          // On FIXE la pagination live sur les lignes-par-page du TYPE projeté — EXACTEMENT ce
          // qu'a utilisé le téléphone pour construire ses slides (bspPhoneSlidesFor) — pour que
          // la page tapée = la page projetée, quel que soit l'onglet affiché sur le PC. Le
          // global `linesPerPage` est restauré après (l'UI du panneau ne bouge pas) ; projectLive
          // a posé liveLinesPerPage = lc, qui pilote ensuite buildLivePayload.
          const projIsBible = (kind === 'bible') ||
            (kind === 'setlist' && !!(schedule[Number(payload.i)] &&
              (schedule[Number(payload.i)]._metaKind === 'bible_verse' || schedule[Number(payload.i)].version)));
          // Découpage : celui avec lequel le TÉLÉPHONE a construit la diapo tapée (envoyé dans
          // `lpp`), sinon celui du type. Puis on vérifie la page par son TEXTE : si le contenu ou
          // le découpage a bougé entre-temps, on projette quand même exactement la diapo affichée
          // sur le téléphone (au lieu de « la même position » qui pointait ailleurs).
          const phoneLpp = Number(payload.lpp);
          const bspLc = (Number.isFinite(phoneLpp) && phoneLpp >= 1) ? phoneLpp : bspPhoneKindLinesPerPage(projIsBible);
          const wantText = bspPhoneNorm(payload.text);
          if (wantText && currentItem) {
            try {
              const pages = getPagesFromItem(currentItem, projIsBible, bspLc);
              const txt = (p) => bspPhoneNorm(bspPhoneStripHtml(p.raw || p.text || ''));
              if (!(pages[pageIndex] && txt(pages[pageIndex]) === wantText)) {
                let best = -1, bestDist = Infinity;
                pages.forEach((p, k) => { if (txt(p) === wantText && Math.abs(k - pageIndex) < bestDist) { best = k; bestDist = Math.abs(k - pageIndex); } });
                if (best >= 0) lineCursor = best;
              }
            } catch (_) {}
          }
          if (bspLc != null) {
            const savedLpp = linesPerPage;
            linesPerPage = bspLc;
            try { projectLive(true, { advanceSetlist: false }); }
            finally { linesPerPage = savedLpp; }
          } else {
            projectLive(true, { advanceSetlist: false });
          }
          if (typeof updateButtonView === 'function') updateButtonView({ preserveScroll: true });
          return;
        }

        if (type === 'PHONE_ADD_TO_SETLIST') {
          // Reuses the panel's own add paths, so a phone add behaves exactly like the
          // context-menu add: dedup (moved to top), snapshots for verses, persistence —
          // and the saveState() inside triggers the auto-sync back to the phone.
          if (payload.kind === 'song') {
            const i = Number(payload.i);
            if (!songs[i]) { bspPhoneReply({ type: 'PHONE_ADDED', ok: false }); return; }
            insertIntoSchedule({ ...songs[i] }, {
              successMessage: t('setlist_added'),
              duplicateMessage: t('setlist_duplicate_moved_top')
            });
            bspPhoneReply({ type: 'PHONE_ADDED', ok: true, what: songs[i].title || '' });
          } else if (payload.kind === 'bible') {
            const version = String(payload.version || '');
            const idx = Number(payload.chapterIndex);
            if (!bibles[version] || !Number.isInteger(idx) || idx < 0 || idx >= bibles[version].length) {
              bspPhoneReply({ type: 'PHONE_ADDED', ok: false });
              return;
            }
            // quickAddVerseToSetlist reads the current bible selection; point it at the
            // requested chapter first (same move PHONE_PROJECT makes, minus projecting).
            activeBibleVersion = version;
            buttonContextTab = 'bible';
            selectItem(idx, { skipButtonView: true });
            quickAddVerseToSetlist(Math.max(0, Number(payload.pageIndex) || 0));
            bspPhoneReply({ type: 'PHONE_ADDED', ok: true, what: (bibles[version][idx] || {}).title || '' });
          } else if (payload.kind === 'bible_chapter') {
            // Chapitre ENTIER, comme « Ajouter à la setlist » sur un chapitre au PC.
            const version = String(payload.version || '');
            if (typeof ensureBibleLoaded === 'function' && (version in bibles)) await ensureBibleLoaded(version);
            const idx = Number(payload.chapterIndex);
            const chapter = (bibles[version] || [])[idx];
            if (!chapter || !Number.isInteger(idx)) { bspPhoneReply({ type: 'PHONE_ADDED', ok: false }); return; }
            insertIntoSchedule({ ...chapter }, { successMessage: t('setlist_added') });
            bspPhoneReply({ type: 'PHONE_ADDED', ok: true, what: chapter.title || '' });
          } else {
            bspPhoneReply({ type: 'PHONE_ADDED', ok: false });
          }
          return;
        }

        if (type === 'PHONE_CLEAR') {
          if (typeof clearOutput === 'function') clearOutput({ fade: true, withSubtitles: true });
          return;
        }

        // ── Diapos PPTX/PDF de la setlist : projeter/arrêter, avancer, reculer ──
        if (type === 'PHONE_SLIDES') {
          if (typeof bspSlidesPhoneAction === 'function') bspSlidesPhoneAction(String(payload.deckId || ''), String(payload.action || ''));
          return;
        }

        // ── Minuteur : pause, ±1 min, texte, fête, tous les écrans ──
        if (type === 'PHONE_TIMER') {
          if (typeof bspTimerPhoneAction === 'function') bspTimerPhoneAction(String(payload.action || ''));
          return;
        }

        // ── Sous-titres pilotés depuis le téléphone ──
        if (type === 'PHONE_SUB_SHOW') {
          const id = String(payload.id || '');
          const target = payload.target ? String(payload.target) : 'all';
          if (typeof bspSubtitleGoLive === 'function') bspSubtitleGoLive(id, target);
          bspPhoneScheduleSyncBroadcast();
          return;
        }
        if (type === 'PHONE_SUB_HIDE') {
          const target = payload.target ? String(payload.target) : 'all';
          if (typeof bspSubtitleHideLive === 'function') bspSubtitleHideLive(target);
          bspPhoneScheduleSyncBroadcast();
          return;
        }
        if (type === 'PHONE_SUB_EDIT') {
          const id = String(payload.id || '');
          const sub = (Array.isArray(bspSubtitles) ? bspSubtitles : []).find((s) => s && s.id === id);
          if (!sub) return;
          if (typeof payload.label === 'string') sub.label = payload.label.slice(0, 400);
          if (typeof payload.value === 'string') sub.value = payload.value.slice(0, 4000);
          if (typeof bspSubtitlesPersist === 'function') bspSubtitlesPersist(); // → saveState → resync téléphone
          // Si le sous-titre édité est CELUI diffusé, on relance la diffusion pour refléter en direct.
          if (typeof bspSubtitleLiveId !== 'undefined' && bspSubtitleLiveId === id && typeof bspSubtitleGoLive === 'function') {
            bspSubtitleGoLive(id);
          }
          // Rafraîchit le modal du panneau s'il est ouvert.
          if (typeof bspRenderSubtitleLibrary === 'function') bspRenderSubtitleLibrary();
          bspPhoneScheduleSyncBroadcast();
          return;
        }

        if (type === 'PHONE_ADD_SONG') {
          const title = String(payload.title || '').trim().slice(0, 200);
          const content = String(payload.content || '').trim().slice(0, 20000);
          if (!title || !content) { bspPhoneReply({ type: 'PHONE_ADD_SONG_RESULT', ok: false }); return; }
          // By decision: a song added from the phone lands in BOTH the permanent
          // library and the running setlist.
          const song = { id: 'phone_' + Date.now().toString(36), title, content };
          bspInsertSongsFirst(song);
          schedule.push({ title, content });
          if (typeof saveState === 'function') saveState();
          if (typeof saveToStorageDebounced === 'function') saveToStorageDebounced();
          if (typeof renderSongs === 'function') renderSongs();
          bspPhoneReply({ type: 'PHONE_ADD_SONG_RESULT', ok: true, i: songs.indexOf(song) });
          return;
        }
      } catch (err) {
        console.error('[BSP] phone message failed', type, err);
      }
    }
