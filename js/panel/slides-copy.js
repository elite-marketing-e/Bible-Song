    // ===== DIAPOS — copies gardées sur un autre PC =====
    // Chargé par BSP_display.html seulement. Sur un écran d'un AUTRE PC (OBS, navigateur), garde sur le
    // disque de ce PC les vidéos, photos et diapos demandées par le panneau, pour les lire sur place.
    //
    // La page demande au serveur ce qu'elle doit avoir (POST /api/slides/copies), télécharge ce qui
    // manque par morceaux de 8 Mo, et efface ce qui n'est plus demandé. Coupure, page fermée : elle
    // reprend au dernier morceau écrit. IndexedDB : le seul stockage permis à une page http du réseau.
    var bspCopyUrl;
    (function () {
      const here = ['localhost', '127.0.0.1', '[::1]'].includes(location.hostname);
      if (!/^http/.test(location.protocol) || here || /[?&](preview|embedded)=1/.test(location.search) || !window.indexedDB) return;
      const PART = 8 * 1024 * 1024;
      const MIME = { mp4: 'video/mp4', m4v: 'video/mp4', mov: 'video/mp4', webm: 'video/webm', mkv: 'video/x-matroska', mp3: 'audio/mpeg', m4a: 'audio/mp4', wav: 'audio/wav', ogg: 'audio/ogg', aac: 'audio/aac', png: 'image/png', jpg: 'image/jpeg', webp: 'image/webp', gif: 'image/gif' };
      const rnd = () => Array.from({ length: 3 }, () => Math.random().toString(36).slice(2, 9)).join('').padEnd(16, '0');
      const page = rnd(), wait = (ms) => new Promise((ok) => setTimeout(ok, ms));
      const pair = new URLSearchParams(location.search).get('pair') || new URLSearchParams(location.search).get('token') || '';
      const out = new URLSearchParams(location.search).get('outputId') || 'obs';
      let db = null, dev = '', files = new Map(), want = [], boss = false, err = {}, rate = 0, busy = false;
      const urls = new Map();

      const done = (x) => new Promise((ok, ko) => { x.oncomplete = () => ok(); x.onabort = x.onerror = () => ko(x.error || new Error('idb')); });
      const ask = (r) => new Promise((ok, ko) => { r.onsuccess = () => ok(r.result); r.onerror = () => ko(r.error); });
      const range = (u) => IDBKeyRange.bound([u, 0], [u, Infinity]);
      const opened = (async () => {
        const r = indexedDB.open('bsp-copies', 1);
        r.onupgradeneeded = () => { r.result.createObjectStore('files', { keyPath: 'u' }); r.result.createObjectStore('parts'); r.result.createObjectStore('me'); };
        db = await ask(r);
        dev = await ask(db.transaction('me').objectStore('me').get('dev'));
        if (!dev) { dev = rnd(); const x = db.transaction('me', 'readwrite'); x.objectStore('me').put(dev, 'dev'); await done(x); }
        await reload();
      })();
      async function reload() { files = new Map((await ask(db.transaction('files').objectStore('files').getAll())).map((f) => [f.u, f])); }

      /** Adresse de la copie complète gardée ici, ou null. */
      bspCopyUrl = async function (u) {
        try {
          if (urls.has(u)) return urls.get(u);
          await opened;
          const x = db.transaction(['files', 'parts']);
          const f = await ask(x.objectStore('files').get(u));
          if (!f || f.got < f.size) return null;
          const parts = await ask(x.objectStore('parts').getAll(range(u)));
          const b = new Blob(parts, { type: MIME[u.split('.').pop().toLowerCase()] || '' });
          if (b.size !== f.size) return null;
          if (!urls.has(u)) urls.set(u, URL.createObjectURL(b));
          return urls.get(u);
        } catch (_) { return null; }
      };

      async function drop(u) {
        const src = urls.get(u);
        // À l'écran en ce moment : on l'effacera quand elle n'y sera plus.
        if (src && [...document.querySelectorAll('#slides-layer img, #slides-layer video, #slides-layer audio')].some((e) => e.src === src)) return;
        const x = db.transaction(['files', 'parts'], 'readwrite');
        x.objectStore('files').delete(u); x.objectStore('parts').delete(range(u));
        await done(x);
        files.delete(u); if (src) { URL.revokeObjectURL(src); urls.delete(u); }
      }

      async function report() {
        const r = await fetch('/api/slides/copies?pair=' + encodeURIComponent(pair), {
          method: 'POST', cache: 'no-store', headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ dev, page, out, have: Object.fromEntries([...files.values()].map((f) => [f.u, f.got])), err, rate })
        });
        if (!r.ok) throw new Error('http ' + r.status);
        const j = await r.json();
        if (j.local) return false;
        const was = boss; boss = !!j.boss;
        if (boss && !was) await reload(); // une autre source du même OBS a pu avancer la copie
        const key = (w) => JSON.stringify((w || []).map((d) => [d.deck, d.state]));
        if (key(j.want) !== key(want)) err = {}; // « Reprendre » : on retente ce qui avait échoué
        want = j.want || [];
        if (boss && !busy) {
          const keep = new Set([].concat(...want.map((d) => d.files.map((f) => f.u))));
          for (const u of [...files.keys()]) if (!keep.has(u)) await drop(u);
        }
        return true;
      }
      const next = () => {
        for (const d of want) if (d.state === 'send') for (const f of d.files) { const h = files.get(f.u); if (!err[f.u] && !(h && h.got >= f.s)) return f; }
        return null;
      };
      const wanted = (u) => boss && want.some((d) => d.state === 'send' && d.files.some((f) => f.u === u));

      async function fetchFile(f) {
        const h = files.get(f.u) || { u: f.u, size: f.s, got: 0 };
        const marks = [];
        while (h.got < f.s && wanted(f.u)) {
          const end = Math.min(h.got + PART, f.s);
          const stop = new AbortController(), limit = setTimeout(() => stop.abort(), 60000);
          let b;
          try {
            const r = await fetch(f.u, { headers: { Range: `bytes=${h.got}-${end - 1}` }, cache: 'no-store', signal: stop.signal });
            if (r.status === 404) { err[f.u] = 'missing'; return; }
            if (!r.ok) throw new Error('http');
            b = await r.blob();
          } finally { clearTimeout(limit); }
          if (r206(b, end - h.got)) throw new Error('short');
          const x = db.transaction(['files', 'parts'], 'readwrite');
          x.objectStore('parts').put(b, [f.u, Math.floor(h.got / PART)]);
          x.objectStore('files').put({ u: f.u, size: f.s, got: end });
          try { await done(x); }
          catch (e) { if (/Quota/i.test((e && e.name) || '') || (e && e.code === 22)) { err[f.u] = 'space'; return; } throw e; }
          h.got = end; files.set(f.u, h);
          marks.push([performance.now(), end]); if (marks.length > 12) marks.shift();
          const a = marks[0]; if (marks.length > 1) rate = Math.round((end - a[1]) / (performance.now() - a[0]) * 1000);
        }
      }
      const r206 = (b, n) => b.size !== n;

      (async () => {
        try { await opened; } catch (_) { return; } // stockage refusé : lecture par le réseau, comme avant
        (async () => { for (;;) { let far = true; try { far = await report(); } catch (_) {} if (!far) return; await wait(busy ? 1200 : 4000); } })();
        for (;;) {
          const f = next();
          if (!f || !boss) { busy = false; rate = 0; await wait(500); continue; }
          busy = true;
          try { await fetchFile(f); if (!next()) report().catch(() => {}); } catch (_) { rate = 0; await wait(2000); }
        }
      })();
    })();
