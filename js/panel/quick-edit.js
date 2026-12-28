    // ===== QUICK SLIDE EDIT (songs only) =====
    // A pencil on each slide of the workspace opens plain-text editing in place:
    // Enter commits, Shift+Enter adds a line, Escape cancels.
    //
    // Writing back is deliberately conservative. Page splitting FILTERS lines out of the
    // song (solfa notation, category markers, punctuation-only lines), so rebuilding the
    // song from its pages would silently delete them. Instead the edited page's lines are
    // located as a contiguous run inside the original content and only that run is
    // replaced. If the run can't be found unambiguously, the edit is refused rather than
    // risking a corrupted song.

    let bspQuickEditRow = null; // the row currently being edited

    function bspSplitLines(text) {
      return String(text == null ? '' : text).replace(/\r\n?/g, '\n').split('\n');
    }

    // Finds the page's lines inside the content lines, comparing trimmed text so that
    // indentation differences don't defeat the match. Returns null when missing. When the same
    // block appears more than once (repeated line or chorus), `expectedStart` — the content
    // line this very slide comes from, see bspPageContentStart — picks the right copy;
    // without it the answer stays 'ambiguous', since replacing the wrong copy would be
    // worse than doing nothing.
    function bspLocatePageRange(contentLines, pageLines, expectedStart) {
      const norm = (s) => String(s == null ? '' : s).trim();
      const target = pageLines.map(norm).filter(l => l !== '');
      if (!target.length) return null;

      const matches = [];
      for (let i = 0; i < contentLines.length; i++) {
        // A run never starts on a blank line, otherwise the block after it would count twice.
        if (norm(contentLines[i]) === '') continue;
        let j = i, k = 0;
        while (j < contentLines.length && k < target.length) {
          const line = norm(contentLines[j]);
          if (line === '') { j++; continue; }      // blank lines are not part of a page
          if (line !== target[k]) break;
          j++; k++;
        }
        if (k === target.length) {
          matches.push({ start: i, end: j - 1 });
        }
      }
      if (matches.length > 1) return matches.find(m => m.start === expectedStart) || 'ambiguous';
      return matches[0] || null;
    }

    // Content line where slide `pageIndex` starts. The slides hold the song's lines in order
    // (minus the filtered ones), so walking both together tells identical lines apart.
    // Returns -1 when a line can't be followed: the caller must then not guess.
    function bspPageContentStart(contentLines, pages, pageIndex) {
      const norm = (s) => String(s == null ? '' : s).trim();
      const same = (raw, want) => {
        const line = norm(raw);
        if (line === want) return true;
        // Section headers are rewritten when slides are built ("1. Text" → "1: Text" or "Text").
        const num = parseSongVerseHeader(line, true);
        if (num && (want === norm(`${num.number}: ${num.text}`) || want === num.text)) return true;
        const named = parseNamedSongSectionHeader(line);
        return !!(named && named.text && want === named.text);
      };
      let at = 0;
      for (let p = 0; p <= pageIndex; p++) {
        const lines = bspSplitLines(pages[p] && pages[p].raw).map(norm).filter(l => l !== '');
        for (let n = 0; n < lines.length; n++) {
          while (at < contentLines.length && !same(contentLines[at], lines[n])) at++;
          if (at >= contentLines.length) return -1;
          if (p === pageIndex) return at;
          at++;
        }
      }
      return -1;
    }

    function bspCommitQuickEdit(item, pageIndex, newText) {
      if (!item) return { ok: false, reason: 'no-item' };
      const pages = getPagesFromItem(item, false);
      const page = pages[pageIndex];
      if (!page) return { ok: false, reason: 'no-page' };

      const contentLines = bspSplitLines(item.content || '');
      const range = bspLocatePageRange(contentLines, bspSplitLines(page.raw || ''),
        bspPageContentStart(contentLines, pages, pageIndex));
      if (range === 'ambiguous') return { ok: false, reason: 'ambiguous' };
      if (!range) return { ok: false, reason: 'not-found' };

      const replacement = bspSplitLines(newText).map(l => l.replace(/\s+$/, ''));
      // Drop leading/trailing blank lines so the slide keeps its shape.
      while (replacement.length && !replacement[0].trim()) replacement.shift();
      while (replacement.length && !replacement[replacement.length - 1].trim()) replacement.pop();
      if (!replacement.length) return { ok: false, reason: 'empty' };

      const next = contentLines.slice(0, range.start)
        .concat(replacement)
        .concat(contentLines.slice(range.end + 1));
      item.content = next.join('\n');

      // Pages are memoised on a content hash, but clear anyway so a stale entry can never
      // outlive the edit.
      try { if (typeof ITEM_PAGES_CACHE !== 'undefined' && ITEM_PAGES_CACHE.clear) ITEM_PAGES_CACHE.clear(); } catch (_) {}
      return { ok: true };
    }

    function bspCancelQuickEdit() {
      if (!bspQuickEditRow) return;
      bspQuickEditRow = null;
      if (typeof updateButtonView === 'function') updateButtonView({ preserveScroll: true });
    }

    function bspStartQuickEdit(rowEl, pageIndex) {
      if (!rowEl || !currentItem) return;
      // Songs only, by request. A verse added to the setlist has no `version`, so the
      // setlist marker is checked as well — otherwise scripture would be editable here.
      if (getIsBibleItem(currentItem) || currentItem._metaKind === 'bible_verse') return;
      const pages = getPagesFromItem(currentItem, false);
      const page = pages[pageIndex];
      if (!page) return;

      bspQuickEditRow = rowEl;
      const btn = rowEl.querySelector('.lyric-btn');
      if (btn) btn.style.display = 'none';
      rowEl.querySelectorAll('.lyric-go-live, .quick-add, .lyric-edit').forEach(el => { el.style.display = 'none'; });

      const wrap = document.createElement('div');
      wrap.className = 'lyric-quick-edit';

      const ta = document.createElement('textarea');
      ta.className = 'lyric-quick-edit__input';
      ta.value = page.raw || '';
      ta.rows = Math.max(2, bspSplitLines(page.raw || '').length);
      ta.spellcheck = false;

      const hint = document.createElement('div');
      hint.className = 'lyric-quick-edit__hint';
      hint.textContent = t('quick_edit_hint');

      const commit = () => {
        const res = bspCommitQuickEdit(currentItem, pageIndex, ta.value);
        bspQuickEditRow = null;
        if (!res.ok) {
          const msgKey = res.reason === 'ambiguous' ? 'quick_edit_ambiguous'
            : res.reason === 'empty' ? 'quick_edit_empty'
            : 'quick_edit_failed';
          showToast(t(msgKey));
          if (typeof updateButtonView === 'function') updateButtonView({ preserveScroll: true });
          return;
        }
        // Persist, redraw, and refresh the output if this slide is the one on air.
        if (typeof saveState === 'function') saveState();
        if (typeof saveToStorageDebounced === 'function') saveToStorageDebounced();
        if (typeof renderSongs === 'function') renderSongs();
        if (typeof updateButtonView === 'function') updateButtonView({ preserveScroll: true });
        if (typeof isLive !== 'undefined' && isLive && typeof livePointer !== 'undefined' && livePointer &&
            typeof scheduleLiveUpdate === 'function') {
          scheduleLiveUpdate();
        }
        showToast(t('quick_edit_saved'));
      };

      ta.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' && !e.shiftKey) {   // Shift+Enter keeps its newline
          e.preventDefault();
          commit();
        } else if (e.key === 'Escape') {
          e.preventDefault();
          e.stopPropagation();
          bspCancelQuickEdit();
        }
        e.stopPropagation();   // don't let panel shortcuts fire while typing
      });
      ta.addEventListener('blur', () => { if (bspQuickEditRow === rowEl) commit(); });

      wrap.appendChild(ta);
      wrap.appendChild(hint);
      rowEl.appendChild(wrap);
      ta.focus();
      ta.setSelectionRange(ta.value.length, ta.value.length);
    }
