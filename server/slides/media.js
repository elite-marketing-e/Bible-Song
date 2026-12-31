'use strict';
/* Bible Song Pro — vidéos, photos et copies sur les autres PC (onglet « Diapos »).
 *
 * Une vidéo du PC principal n'est JAMAIS recopiée : on retient son emplacement et on la lit là-bas.
 *
 * Copies : un écran ouvert sur un autre PC (OBS, navigateur) demande régulièrement « que dois-je
 * avoir ? » (POST /api/slides/copies) et dit ce qu'il a déjà. Il télécharge le manque et efface le
 * reste. Rien n'est « envoyé » : une coupure ou un redémarrage n'abîme donc rien, ça reprend.
 */
const fs = require('fs');
const path = require('path');

const VIDEO_EXT = ['.mp4', '.m4v', '.webm', '.mov', '.mkv'];

/** Formats contenus dans un MP4/MOV (« avc1 », « mp4a »…), sans lire toute la vidéo. */
function mp4Codecs(file) {
  let fd;
  try {
    fd = fs.openSync(file, 'r');
    const size = fs.fstatSync(fd).size, h = Buffer.alloc(16);
    for (let at = 0, n = 0; at + 8 <= size && n < 200; n++) {
      fs.readSync(fd, h, 0, 16, at);
      let len = h.readUInt32BE(0);
      const type = h.toString('latin1', 4, 8);
      if (len === 1) len = Number(h.readBigUInt64BE(8)); else if (len === 0) len = size - at;
      if (len < 8) return [];
      if (type === 'moov') {
        if (len > 200 * 1024 * 1024) return [];
        const b = Buffer.alloc(len); fs.readSync(fd, b, 0, len, at);
        const out = [];
        for (let i = b.indexOf('stsd'); i >= 0; i = b.indexOf('stsd', i + 4)) {
          const c = b.toString('latin1', i + 16, i + 20);
          if (/^[\w-]{4}$/.test(c)) out.push(c);
        }
        return out;
      }
      at += len;
    }
  } catch (_) {} finally { if (fd != null) fs.closeSync(fd); }
  return [];
}

function createCopies({ dataDir, decks, filesOf, log }) {
  const store = path.join(dataDir, 'copies.json');
  // wants = { appareil: { outs: [sorties], decks: { document: 'send' | 'pause' } } } — gardé sur disque.
  let wants = {};
  try { wants = JSON.parse(fs.readFileSync(store, 'utf8')) || {}; } catch (_) {}
  const save = () => { try { fs.writeFileSync(store + '.tmp', JSON.stringify(wants)); fs.renameSync(store + '.tmp', store); } catch (e) { log('copies_error', e.message); } };
  const live = new Map(); // appareil → { pages, boss, have, err, rate }

  const local = (req) => {
    const s = req.socket || {}, a = String(s.remoteAddress || '');
    return ['127.0.0.1', '::1', '::ffff:127.0.0.1'].includes(a) || a === s.localAddress;
  };

  /** Un écran dit ce qu'il a ; on lui répond ce qu'il doit avoir. */
  function report(req, b) {
    if (local(req)) return { local: true };
    const dev = String(b.dev || ''), page = String(b.page || '');
    if (!/^[a-z0-9]{12,40}$/.test(dev) || !/^[a-z0-9]{6,40}$/.test(page)) return null;
    if (!live.has(dev) && live.size >= 64) return null;
    const now = Date.now();
    const d = live.get(dev) || { pages: new Map(), boss: '', have: {}, err: {}, rate: 0 };
    live.set(dev, d);
    d.pages.set(page, { out: String(b.out || 'obs').slice(0, 40), seen: now });
    d.pages.forEach((p, k) => { if (now - p.seen > 15000) d.pages.delete(k); });
    // Deux sources du même OBS partagent le même stockage : une seule télécharge.
    if (!d.pages.has(d.boss)) d.boss = page;
    const boss = d.boss === page;
    if (boss && b.have && typeof b.have === 'object') { d.have = b.have; d.err = b.err && typeof b.err === 'object' ? b.err : {}; d.rate = Number(b.rate) || 0; }
    const w = wants[dev];
    const outs = [...new Set([...d.pages.values()].map((p) => p.out))].sort();
    if (w && JSON.stringify(w.outs) !== JSON.stringify(outs)) { w.outs = outs; save(); }
    const want = [];
    if (w) Object.keys(w.decks).forEach((id) => { const k = decks.get(id); if (k) want.push({ deck: id, state: w.decks[id], files: filesOf(k) }); });
    return { boss, want };
  }

  /** État par appareil, pour le panneau. */
  function devices() {
    const now = Date.now(), out = [];
    new Set([...live.keys(), ...Object.keys(wants)]).forEach((dev) => {
      const d = live.get(dev), w = wants[dev];
      const online = !!d && [...d.pages.values()].some((p) => now - p.seen < 12000);
      if (!online && !w) { live.delete(dev); return; }
      const st = {};
      if (w) Object.keys(w.decks).forEach((id) => {
        const k = decks.get(id); if (!k) return;
        let got = 0, size = 0, err = '';
        filesOf(k).forEach((f) => { size += f.s; if (d) { got += Math.min(f.s, Number(d.have[f.u]) || 0); err = err || d.err[f.u] || ''; } });
        st[id] = { got, size, ready: !!d && size > 0 && got >= size, state: w.decks[id], err: String(err).slice(0, 20) };
      });
      out.push({ dev, online, rate: d ? d.rate : 0, outs: online ? [...new Set([...d.pages.values()].map((p) => p.out))] : (w && w.outs) || [], decks: st });
    });
    return out;
  }

  function set(id, dev, state) {
    if (!live.has(dev) && !wants[dev]) return false;
    if (state === 'remove') { if (wants[dev]) { delete wants[dev].decks[id]; if (!Object.keys(wants[dev].decks).length) delete wants[dev]; } }
    else {
      if (!wants[dev]) wants[dev] = { outs: [...new Set([...live.get(dev).pages.values()].map((p) => p.out))].sort(), decks: {} };
      wants[dev].decks[id] = state;
    }
    save(); return true;
  }
  function forget(id) {
    let hit = false;
    Object.keys(wants).forEach((dev) => { if (wants[dev].decks[id]) { hit = true; delete wants[dev].decks[id]; if (!Object.keys(wants[dev].decks).length) delete wants[dev]; } });
    if (hit) save();
  }
  return { report, devices, set, forget };
}

module.exports = { VIDEO_EXT, mp4Codecs, createCopies };
