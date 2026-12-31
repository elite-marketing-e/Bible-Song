'use strict';
/* Bible Song Pro — documents PPTX / PDF (onglet « Diapos »).
 *
 * Aucune dépendance : le PPTX est converti par le PowerPoint installé sur le PC (ppt.ps1),
 * le PDF par le lecteur intégré à Windows (pdf.ps1). Sans PowerPoint, on tente LibreOffice
 * (projection seulement, pas de modification).
 *
 * Un document = un dossier <data>/<id>/ :
 *   deck.json              description (diapos, textes, médias)
 *   file/<nom>.pptx|pdf    la copie de travail de la bibliothèque (jamais l'original de l'utilisateur)
 *   img/s<sid>-<rev>.png   images des diapos ; <rev> change à chaque modification (cache sûr)
 *   media/<empreinte>.mp4  vidéos et sons extraits du PPTX
 *
 * Une VIDÉO est un document d'une seule diapo (d.link = son emplacement, jamais recopiée) ;
 * un groupe de PHOTOS, un document d'une diapo par photo. Voir media.js pour les autres PC.
 */
const fs = require('fs');
const os = require('os');
const path = require('path');
const zlib = require('zlib');
const crypto = require('crypto');
const { execFile, spawn } = require('child_process');
const { VIDEO_EXT: CLIP_EXT, mp4Codecs, createCopies } = require('./media');

const MAX_FILE = 500 * 1024 * 1024;
const MAX_EDIT = 5 * 1024 * 1024;
const MAX_PHOTO = 60 * 1024 * 1024;
const PHOTO_EXT = { 'image/jpeg': '.jpg', 'image/png': '.png', 'image/webp': '.webp', 'image/gif': '.gif' };
const WIDTH = 1920;
const PPT_EXT = ['.pptx', '.ppsx', '.pptm', '.ppt', '.pps'];
const VIDEO_EXT = ['.mp4', '.m4v', '.webm', '.mov'];
const AUDIO_EXT = ['.mp3', '.m4a', '.wav', '.ogg', '.aac'];
const FILE_MIME = {
  '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.gif': 'image/gif', '.mkv': 'video/x-matroska', '.mp4': 'video/mp4', '.m4v': 'video/mp4', '.webm': 'video/webm', '.mov': 'video/mp4',
  '.mp3': 'audio/mpeg', '.m4a': 'audio/mp4', '.wav': 'audio/wav', '.ogg': 'audio/ogg', '.aac': 'audio/aac'
};

// ── ZIP minimal (lecture seule, sans charger tout le fichier en mémoire) ──────────
class ZipReader {
  constructor(file) {
    this.fd = fs.openSync(file, 'r');
    this.entries = new Map();
    const size = fs.fstatSync(this.fd).size;
    const tail = Buffer.alloc(Math.min(size, 65557));
    fs.readSync(this.fd, tail, 0, tail.length, size - tail.length);
    let e = tail.length - 22;
    while (e >= 0 && tail.readUInt32LE(e) !== 0x06054b50) e--;
    if (e < 0) throw new Error('zip');
    const dir = Buffer.alloc(tail.readUInt32LE(e + 12));
    fs.readSync(this.fd, dir, 0, dir.length, tail.readUInt32LE(e + 16));
    let p = 0;
    while (p + 46 <= dir.length && dir.readUInt32LE(p) === 0x02014b50) {
      const n = dir.readUInt16LE(p + 28);
      this.entries.set(dir.toString('utf8', p + 46, p + 46 + n), {
        method: dir.readUInt16LE(p + 10), crc: dir.readUInt32LE(p + 16),
        csize: dir.readUInt32LE(p + 20), size: dir.readUInt32LE(p + 24), at: dir.readUInt32LE(p + 42)
      });
      p += 46 + n + dir.readUInt16LE(p + 30) + dir.readUInt16LE(p + 32);
    }
  }
  read(name) {
    const e = this.entries.get(name);
    if (!e) return null;
    const h = Buffer.alloc(30);
    fs.readSync(this.fd, h, 0, 30, e.at);
    const raw = Buffer.alloc(e.csize);
    fs.readSync(this.fd, raw, 0, e.csize, e.at + 30 + h.readUInt16LE(26) + h.readUInt16LE(28));
    return e.method === 0 ? raw : zlib.inflateRawSync(raw, { maxOutputLength: MAX_FILE });
  }
  text(name) { const b = this.read(name); return b ? b.toString('utf8') : ''; }
  close() { try { fs.closeSync(this.fd); } catch (_) {} }
}

const xmlDecode = (s) => String(s || '').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&amp;/g, '&');
function attr(tag, name) {
  const m = new RegExp('(?:^|\\s)' + name + '="([^"]*)"').exec(tag);
  return m ? xmlDecode(m[1]) : '';
}
function readRels(zip, part) {
  const dir = path.posix.dirname(part);
  const xml = zip.text(dir + '/_rels/' + path.posix.basename(part) + '.rels');
  const out = {};
  for (const m of xml.matchAll(/<Relationship\s[^>]*>/g)) {
    const external = attr(m[0], 'TargetMode') === 'External';
    const target = attr(m[0], 'Target');
    out[attr(m[0], 'Id')] = {
      external, type: attr(m[0], 'Type'),
      target: external ? target : (target.startsWith('/') ? target.slice(1) : path.posix.normalize(path.posix.join(dir, target)))
    };
  }
  return out;
}

/** Vidéos et sons des diapos demandées : { sid: [ {id, kind, src|warn, …} ] }. */
function extractMedia(pptx, mediaDir, wanted, geometry) {
  const result = {};
  const zip = new ZipReader(pptx);
  try {
    const pres = zip.text('ppt/presentation.xml');
    const presRels = readRels(zip, 'ppt/presentation.xml');
    const sz = /<p:sldSz\s[^>]*>/.exec(pres);
    const W = sz ? Number(attr(sz[0], 'cx')) : 12192000, H = sz ? Number(attr(sz[0], 'cy')) : 6858000;
    for (const m of pres.matchAll(/<p:sldId\s[^>]*>/g)) {
      const sid = Number(attr(m[0], 'id'));
      if (!wanted.has(sid)) continue;
      const rel = presRels[attr(m[0], 'r:id')];
      if (!rel) continue;
      const xml = zip.text(rel.target);
      const rels = readRels(zip, rel.target);
      const list = [];
      for (const pic of xml.matchAll(/<p:pic[\s>][\s\S]*?<\/p:pic>/g)) {
        const body = pic[0];
        const tag = /<a:(videoFile|audioFile|quickTimeFile|wavAudioFile)\s[^>]*>/.exec(body);
        if (!tag) continue;
        const id = Number(attr((/<p:cNvPr\s[^>]*>/.exec(body) || [''])[0], 'id'));
        const kind = /audio/i.test(tag[1]) ? 'audio' : 'video';
        // p14:media (incorporé) d'abord, sinon le lien historique.
        const p14 = /<p14:media\s[^>]*>/.exec(body);
        const link = rels[(p14 && (attr(p14[0], 'r:embed') || attr(p14[0], 'r:link'))) || ''] ||
          rels[attr(tag[0], 'r:link') || attr(tag[0], 'r:embed')];
        const geo = (geometry[sid] || []).find((g) => g.id === id);
        const off = /<a:off\s[^>]*>/.exec(body), ext = /<a:ext\s+cx[^>]*>/.exec(body);
        const item = Object.assign({ id, kind, name: attr((/<p:cNvPr\s[^>]*>/.exec(body) || [''])[0], 'name') },
          geo ? { x: geo.x, y: geo.y, w: geo.w, h: geo.h }
            : { x: off ? attr(off[0], 'x') / W * 100 : 0, y: off ? attr(off[0], 'y') / H * 100 : 0, w: ext ? attr(ext[0], 'cx') / W * 100 : 100, h: ext ? attr(ext[0], 'cy') / H * 100 : 100 });
        // Lecture automatique ou au clic, comme réglé dans PowerPoint.
        for (const c of xml.matchAll(/<p:cTn\s[^>]*presetClass="mediacall"[^>]*>/g)) {
          const seg = xml.slice(c.index, c.index + 1500);
          const spid = /<p:spTgt\s+spid="(\d+)"/.exec(seg), cmd = /\scmd="([^"]*)"/.exec(seg);
          if (spid && Number(spid[1]) === id && cmd && /^playFrom/.test(cmd[1]) && /^(after|with)Effect$/.test(attr(c[0], 'nodeType'))) item.auto = true;
        }
        for (const n of xml.matchAll(/<p:cMediaNode[\s\S]*?<\/p:cMediaNode>/g)) {
          if (!new RegExp('spid="' + id + '"').test(n[0])) continue;
          if (/repeatCount="indefinite"/.test(n[0])) item.loop = true;
          if (/<p:cMediaNode\s[^>]*mute="1"/.test(n[0])) item.mute = true;
        }
        let data = null, extname = '', from = '';
        if (!link) item.warn = 'missing';
        else if (link.external) {
          item.file = path.basename(xmlDecode(decodeURIComponentSafe(link.target)).replace(/\\/g, '/'));
          extname = path.extname(item.file).toLowerCase();
          if (/^https?:/i.test(link.target)) item.warn = 'online';
          else {
            // Seulement un fichier d'un disque local : jamais de chemin réseau \\serveur\…
            from = decodeURIComponentSafe(link.target).replace(/^file:\/+/i, '').replace(/\//g, '\\');
            if (!/^[a-z]:\\/i.test(from) || !fs.existsSync(from)) item.warn = 'missing';
          }
        } else {
          item.file = path.basename(link.target);
          extname = path.extname(link.target).toLowerCase();
          if (!zip.entries.has(link.target)) item.warn = 'missing';
        }
        if (!item.warn && !VIDEO_EXT.concat(AUDIO_EXT).includes(extname)) item.warn = 'format';
        if (!item.warn) {
          try {
            fs.mkdirSync(mediaDir, { recursive: true });
            if (from) {
              const st = fs.statSync(from);
              item.src = 'l' + crypto.createHash('sha1').update(from + st.size + st.mtimeMs).digest('hex').slice(0, 16) + extname;
              if (!fs.existsSync(path.join(mediaDir, item.src))) fs.copyFileSync(from, path.join(mediaDir, item.src));
            } else {
              const e = zip.entries.get(link.target);
              item.src = 'm' + e.crc.toString(16) + '-' + e.size.toString(16) + extname;
              const dst = path.join(mediaDir, item.src);
              if (!fs.existsSync(dst)) { data = zip.read(link.target); fs.writeFileSync(dst, data); data = null; }
            }
          } catch (_) { delete item.src; item.warn = 'missing'; }
        }
        list.push(item);
      }
      result[sid] = list;
    }
  } finally { zip.close(); }
  return result;
}
/** Polices réellement utilisées par les textes des diapos (thème résolu). Celles incluses dans le
 *  fichier comptent aussi : ouvert sans fenêtre, PowerPoint 2016 ne les charge pas (vérifié). */
function usedFonts(pptx, boxFonts) {
  const zip = new ZipReader(pptx);
  try {
    const theme = zip.text('ppt/theme/theme1.xml');
    const themed = (k) => { const m = new RegExp('<a:' + k + 'Font>[\\s\\S]*?<a:latin\\s[^>]*>').exec(theme); return m ? attr(m[0].slice(m[0].lastIndexOf('<')), 'typeface') : ''; };
    const names = new Map();
    const add = (n) => {
      if (/^\+mj/.test(n)) n = themed('major'); else if (/^\+mn/.test(n)) n = themed('minor');
      if (n && !n.startsWith('+') && !names.has(n.toLowerCase())) names.set(n.toLowerCase(), n);
    };
    boxFonts.forEach((n) => add(String(n || '')));
    for (const part of zip.entries.keys()) {
      if (!/^ppt\/(slides|charts|diagrams)\/[^/]+\.xml$/.test(part)) continue;
      // Seulement les morceaux qui portent du texte : un style jamais employé ne manque à personne.
      for (const run of zip.text(part).matchAll(/<a:(r|fld)[ >][\s\S]*?<\/a:\1>/g)) {
        const m = /<a:latin\s[^>]*>/.exec(run[0]);
        if (m && /<a:t>[^<]*\S[^<]*<\/a:t>/.test(run[0])) add(attr(m[0], 'typeface'));
      }
    }
    return [...names.values()].slice(0, 200);
  } finally { zip.close(); }
}
function decodeURIComponentSafe(s) { try { return decodeURIComponent(s); } catch (_) { return String(s); } }

function createSlides({ dataDir, hasPair, log }) {
  fs.mkdirSync(dataDir, { recursive: true });
  const decks = new Map();
  const dirOf = (id) => path.join(dataDir, id);
  const fileOf = (d) => path.join(dirOf(d.id), 'file', d.file);
  const save = (d) => {
    const f = path.join(dirOf(d.id), 'deck.json');
    fs.writeFileSync(f + '.tmp', JSON.stringify(d));
    fs.renameSync(f + '.tmp', f);
  };

  for (const id of fs.readdirSync(dataDir)) {
    try {
      const d = JSON.parse(fs.readFileSync(path.join(dataDir, id, 'deck.json'), 'utf8'));
      if (d.id !== id) continue;
      if (d.status === 'converting') { d.status = d.slides.length ? 'ready' : 'error'; d.error = 'interrupted'; }
      decks.set(id, d);
    } catch (_) {}
  }

  // ── Fichiers d'un document (pour les copies sur les autres PC) ──
  const sizes = new Map();
  function filesOf(d) {
    const out = new Map();
    const add = (kind, f) => {
      if (!f) return;
      const u = `/slides/${d.id}/${kind}/${f}`;
      if (!sizes.has(u)) { try { sizes.set(u, d.link && kind === 'media' ? d.size : fs.statSync(path.join(dirOf(d.id), kind, f)).size); } catch (_) { return; } }
      if (sizes.get(u)) out.set(u, { u, s: sizes.get(u) }); // un nom ne change jamais de contenu
    };
    (d.slides || []).forEach((s) => { add('img', s.img); (s.media || []).forEach((m) => add('media', m.src)); });
    return [...out.values()];
  }
  const copies = createCopies({ dataDir, decks, filesOf, log });

  // ── Vidéos lues à leur emplacement d'origine ──
  const gone = new Set(), looked = new Map();
  const clipName = (from, st) => 'v' + crypto.createHash('sha1').update(from + st.size + st.mtimeMs).digest('hex').slice(0, 16) + path.extname(from).toLowerCase();
  function setClip(d, from, st) {
    d.link = from; d.size = st.size; d.mtime = st.mtimeMs; d.rev = (d.rev || 0) + 1; d.codecs = mp4Codecs(from); d.info = null;
    const old = d.slides[0] || { sid: 1, hidden: false, img: '', th: '', boxes: [], media: [{ id: 1, kind: 'video', x: 0, y: 0, w: 100, h: 100 }] };
    old.media[0].src = clipName(from, st); old.media[0].file = path.basename(from);
    d.slides = [old]; d.status = 'ready'; d.error = '';
    gone.delete(d.id); save(d);
  }
  /** Fichier déplacé, clé USB retirée, vidéo ré-exportée ? Lecture asynchrone : un disque lent ne bloque rien. */
  function checkLink(d) {
    if (Date.now() - (looked.get(d.id) || 0) < 2000) return;
    looked.set(d.id, Date.now());
    fs.stat(d.link, (err, st) => {
      if (!decks.has(d.id)) return;
      if (err || !st.isFile()) { gone.add(d.id); return; }
      gone.delete(d.id);
      if (st.size !== d.size || st.mtimeMs !== d.mtime) setClip(d, d.link, st);
    });
  }

  // ── Programmes de conversion ──
  let pptCache = null, sofficeCache = null;
  function hasPowerPoint() {
    if (pptCache !== null) return Promise.resolve(pptCache);
    if (process.platform !== 'win32') return Promise.resolve(pptCache = false);
    return new Promise((resolve) => execFile('reg.exe', ['query', 'HKCR\\PowerPoint.Application\\CLSID'], { windowsHide: true }, (err) => resolve(pptCache = !err)));
  }
  function sofficePath() {
    if (sofficeCache !== null) return sofficeCache;
    const c = [process.env.ProgramFiles, process.env['ProgramFiles(x86)']].filter(Boolean).map((p) => path.join(p, 'LibreOffice', 'program', 'soffice.exe'));
    return (sofficeCache = c.find((p) => fs.existsSync(p)) || '');
  }
  function run(cmd, args, timeout) {
    return new Promise((resolve, reject) => execFile(cmd, args, { windowsHide: true, timeout, maxBuffer: 4e6 }, (err, out, stderr) => {
      if (err) { const e = new Error(err.killed ? 'timeout' : String(stderr || err.message).slice(0, 400)); reject(e); } else resolve(out);
    }));
  }
  async function runScript(script, args, work) {
    if (process.platform !== 'win32') throw new Error('windows-only');
    const argFile = path.join(work, 'args.json');
    fs.writeFileSync(argFile, JSON.stringify(args));
    await run('powershell.exe', ['-NoProfile', '-NonInteractive', '-ExecutionPolicy', 'Bypass', '-File', path.join(__dirname, script), argFile], 10 * 60000);
    const meta = JSON.parse(fs.readFileSync(path.join(args.outDir, 'meta.json'), 'utf8'));
    if (!meta.ok) throw new Error(meta.error || 'conversion');
    return meta;
  }

  // Un seul travail à la fois : PowerPoint n'aime pas les demandes simultanées.
  let chain = Promise.resolve();
  const queue = (job) => { const p = chain.then(job, job); chain = p.catch(() => {}); return p; };

  // Conversions en cours : { id: { out, n, total } }. Les scripts écrivent « 10/22 » dans progress.txt.
  const running = new Map();
  function progressOf(d) {
    if (d.status !== 'converting') return null;
    const r = running.get(d.id);
    if (!r) return { step: 'wait' };
    try { const m = /^(\d+)\/(\d+)$/.exec(fs.readFileSync(path.join(r.out, 'progress.txt'), 'utf8').trim()); if (m) { r.n = Number(m[1]); r.total = Number(m[2]); } } catch (_) {}
    return r.total ? { step: 'slides', n: r.n, total: r.total } : { step: 'open' };
  }
  async function missingFonts(src, meta, work) {
    try {
      const names = usedFonts(src, [].concat(...meta.slides.map((s) => [].concat(s.boxes || []).map((b) => b.font))));
      if (!names.length) return [];
      const out = path.join(work, 'fonts'); fs.mkdirSync(out);
      return [].concat((await runScript('fonts.ps1', { names, outDir: out }, work)).missing || []);
    } catch (e) { log('slides_fonts_error', e.message); return []; }
  }

  /** Convertit le document. edits = null : tout ; sinon applique puis ne refait que l'utile. */
  async function convert(d, edits) {
    const work = fs.mkdtempSync(path.join(os.tmpdir(), 'bsp-slides-'));
    const out = path.join(work, 'out'); fs.mkdirSync(out);
    running.set(d.id, { out, n: 0, total: 0 });
    try {
      let src = fileOf(d);
      const stat0 = fs.statSync(src);
      const ext = path.extname(src).toLowerCase();
      const copy = path.join(work, 'work' + ext);
      fs.copyFileSync(src, copy);
      let meta, media = {}, engine;
      if (ext === '.pdf') { engine = 'pdf'; meta = await runScript('pdf.ps1', { file: copy, outDir: out, width: WIDTH }, work); }
      else if (await hasPowerPoint()) {
        engine = 'powerpoint';
        const legacy = ext !== '.pptx' && !edits;
        const saveAs = legacy ? path.join(work, 'converted.pptx') : '';
        meta = await runScript('ppt.ps1', { op: 'export', file: copy, outDir: out, width: WIDTH, edits: edits || null, saveAs }, work);
        const result = legacy ? saveAs : copy;
        if (legacy || edits) {
          // La copie modifiée remplace celle de la bibliothèque (échoue si PowerPoint la tient ouverte).
          const target = legacy ? path.join(path.dirname(src), path.basename(src, path.extname(src)) + '.pptx') : src;
          const now = fs.statSync(src);
          if (now.mtimeMs !== stat0.mtimeMs) { const e = new Error('changed'); e.code = 'CHANGED'; throw e; }
          fs.copyFileSync(result, target + '.new');
          try { fs.renameSync(target + '.new', target); } catch (e) { try { fs.unlinkSync(target + '.new'); } catch (_) {} e.code = 'LOCKED'; throw e; }
          if (target !== src) { try { fs.unlinkSync(src); } catch (_) {} d.file = path.basename(target); src = target; }
        }
      } else if (!edits && sofficePath()) {
        engine = 'libreoffice';
        await run(sofficePath(), ['--headless', '--norestore', '-env:UserInstallation=file:///' + path.join(work, 'lo').replace(/\\/g, '/').replace(/ /g, '%20'), '--convert-to', 'pdf', '--outdir', work, copy], 5 * 60000);
        meta = await runScript('pdf.ps1', { file: path.join(work, 'work.pdf'), outDir: out, width: WIDTH }, work);
        try { // les vraies références de diapos, pour retrouver les vidéos
          const z = new ZipReader(copy);
          const ids = [...z.text('ppt/presentation.xml').matchAll(/<p:sldId\s[^>]*>/g)].map((m) => Number(attr(m[0], 'id')));
          z.close();
          if (ids.length === meta.slides.length) meta.slides.forEach((s, i) => { s.png = s.sid; s.sid = ids[i]; });
        } catch (_) {}
      } else { const e = new Error('no-powerpoint'); e.code = 'NOPPT'; throw e; }

      // Une modification faite ici n'ajoute pas de police : inutile de revérifier.
      const fonts = edits ? d.fonts || [] : path.extname(src).toLowerCase() === '.pptx' ? await missingFonts(src, meta, work) : [];
      if (!decks.has(d.id)) throw new Error('cancelled');

      const rev = (d.rev || 0) + 1;
      const done = new Set(meta.slides.filter((s) => s.done).map((s) => s.sid));
      if (ext !== '.pdf' && done.size && path.extname(src).toLowerCase() === '.pptx') {
        const geo = {}; meta.slides.forEach((s) => { geo[s.sid] = [].concat(s.media || []); });
        try { media = extractMedia(src, path.join(dirOf(d.id), 'media'), done, geo); } catch (e) { log('slides_media_error', e.message); }
      }
      const imgDir = path.join(dirOf(d.id), 'img'); fs.mkdirSync(imgDir, { recursive: true });
      const before = d.slides || [];
      const slides = meta.slides.map((s) => {
        const old = before.find((o) => o.sid === s.sid);
        if (!s.done && old) return Object.assign({}, old, { hidden: !!s.hidden });
        const r = { sid: s.sid, hidden: !!s.hidden, img: `s${s.sid}-${rev}.png`, th: `s${s.sid}-${rev}.th.png`, boxes: [].concat(s.boxes || []), media: media[s.sid] || [] };
        fs.copyFileSync(path.join(out, `s${s.png || s.sid}.png`), path.join(imgDir, r.img));
        fs.copyFileSync(path.join(out, `s${s.png || s.sid}.th.png`), path.join(imgDir, r.th));
        if (s.bg) { r.bg = `s${s.sid}-${rev}.bg.png`; fs.copyFileSync(path.join(out, `s${s.sid}.bg.png`), path.join(imgDir, r.bg)); }
        if (s.ar && Math.abs(s.ar - meta.ar) > 0.001) r.ar = s.ar;
        return r;
      });
      // On garde aussi les images de la version précédente : un écran peut encore les montrer.
      const keep = new Set(); [...before, ...slides].forEach((s) => { keep.add(s.img); keep.add(s.th); keep.add(s.bg); });
      fs.readdirSync(imgDir).forEach((f) => { if (!keep.has(f)) { try { fs.unlinkSync(path.join(imgDir, f)); } catch (_) {} } });
      const st = fs.statSync(src);
      Object.assign(d, { slides, rev, fonts, ar: meta.ar, engine, editable: engine === 'powerpoint', status: 'ready', error: '', mtime: st.mtimeMs, size: st.size });
      save(d);
    } finally { running.delete(d.id); fs.rm(work, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 }, () => {}); }
  }

  function startConvert(d) {
    d.status = 'converting'; d.error = ''; save(d);
    return queue(async () => {
      if (!decks.has(d.id)) return;
      try { await convert(d, null); log('slides_ready', `${d.name} (${d.slides.length})`); }
      catch (e) {
        if (!decks.has(d.id)) { log('slides_cancelled', d.name); return; }
        log('slides_error', e.message);
        // Fichier enregistré en cours de lecture : on garde l'ancienne version et on réessaie.
        const st = (() => { try { return fs.statSync(fileOf(d)); } catch (_) { return null; } })();
        if (d.slides.length) { d.status = 'ready'; d.error = 'reload'; if (st) d.mtime = st.mtimeMs; } else { d.status = 'error'; d.error = e.code === 'NOPPT' ? 'no-powerpoint' : e.message; }
        save(d);
      }
    });
  }

  // Fichier enregistré depuis PowerPoint → nouvelle conversion (vérifié à chaque interrogation du panneau).
  const seen = new Map();
  function checkChanged(d) {
    if (d.type === 'video' && d.link) { checkLink(d); return; }
    if (d.type === 'video' || d.type === 'photo') return;
    if (d.status !== 'ready') return;
    let st; try { st = fs.statSync(fileOf(d)); } catch (_) { return; }
    if (st.mtimeMs === d.mtime) return;
    // Attendre deux lectures identiques : PowerPoint a fini d'écrire.
    if (seen.get(d.id) !== st.mtimeMs) { seen.set(d.id, st.mtimeMs); return; }
    seen.delete(d.id);
    startConvert(d);
  }

  const summary = (d) => ({ id: d.id, name: d.name, type: d.type, status: d.status, error: d.error, rev: d.rev || 0, count: (d.slides || []).length, editable: !!d.editable, fonts: d.fonts || [], progress: progressOf(d), ar: d.ar, thumb: d.slides && d.slides[0] ? d.slides[0].th : '', createdAt: d.createdAt, missing: gone.has(d.id) || undefined, info: d.info, size: d.size });
  const json = (res, code, obj) => { res.writeHead(code, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store', 'Access-Control-Allow-Origin': '*' }); res.end(JSON.stringify(obj)); };
  const isLocal = (req) => ['127.0.0.1', '::1', '::ffff:127.0.0.1'].includes(String((req.socket && req.socket.remoteAddress) || ''));

  function cleanName(raw) {
    const base = path.basename(String(raw || '').replace(/\\/g, '/'));
    const ext = path.extname(base).toLowerCase();
    let name = base.slice(0, base.length - ext.length).replace(/[<>:"/\\|?*\u0000-\u001f]/g, ' ').replace(/\s+/g, ' ').replace(/^[. ~$]+|[. ]+$/g, '').slice(0, 80);
    if (!name || /^(con|prn|aux|nul|com\d|lpt\d)$/i.test(name)) name = 'document';
    return { name, ext };
  }

  function receive(req, res, url) {
    const { name, ext } = cleanName(url.searchParams.get('name'));
    const clip = CLIP_EXT.includes(ext);
    if (ext !== '.pdf' && !PPT_EXT.includes(ext) && !clip) return json(res, 415, { error: 'type' });
    if (clip) {
      // Panneau ouvert dans un navigateur : l'emplacement est inconnu, il faut une copie. On garde 1 Go libre.
      let free = 0; try { const f = fs.statfsSync(dataDir); free = f.bavail * f.bsize; } catch (_) {}
      if (!(Number(req.headers['content-length']) + 1e9 < free)) { req.resume(); return json(res, 507, { error: 'space' }); }
    }
    const id = 'd' + crypto.randomBytes(9).toString('hex');
    fs.mkdirSync(path.join(dirOf(id), 'file'), { recursive: true });
    const dst = path.join(dirOf(id), 'file', name + ext);
    const out = fs.createWriteStream(dst);
    let size = 0, failed = false, head = null;
    const fail = (code, error) => {
      if (failed) return; failed = true;
      out.destroy(); out.once('close', () => fs.rm(dirOf(id), { recursive: true, force: true }, () => {}));
      json(res, code, { error });
    };
    req.on('data', (c) => {
      if (failed) return;
      if (!head) head = c.slice(0, 8);
      size += c.length;
      if (size > MAX_FILE && !clip) { fail(413, 'too-large'); req.resume(); return; }
      if (!out.write(c)) { req.pause(); out.once('drain', () => req.resume()); }
    });
    req.on('aborted', () => fail(400, 'aborted'));
    out.on('error', () => fail(500, 'disk'));
    req.on('end', () => {
      if (failed) return;
      if (clip) {
        out.end(() => {
          const d = { id, name, file: name + ext, type: 'video', createdAt: Date.now(), rev: 0, slides: [], ar: 16 / 9, status: 'ready' };
          try { setClip(d, dst, fs.statSync(dst)); } catch (_) { return fail(500, 'disk'); }
          decks.set(id, d); json(res, 200, summary(d));
        });
        return;
      }
      const sig = (head || Buffer.alloc(0)).toString('latin1');
      const ok = ext === '.pdf' ? sig.startsWith('%PDF') : (sig.startsWith('PK\x03\x04') || sig.startsWith('\xd0\xcf\x11\xe0'));
      if (!ok) return fail(415, 'content');
      out.end(() => {
        const d = { id, name, file: name + ext, type: ext === '.pdf' ? 'pdf' : 'pptx', createdAt: Date.now(), rev: 0, slides: [], status: 'converting' };
        decks.set(id, d);
        startConvert(d);
        json(res, 200, summary(d));
      });
    });
  }

  function readJson(req, cb) {
    const chunks = []; let size = 0;
    req.on('data', (c) => { size += c.length; if (size <= MAX_EDIT) chunks.push(c); });
    req.on('end', () => { let o = null; try { if (size <= MAX_EDIT) o = JSON.parse(Buffer.concat(chunks).toString('utf8')); } catch (_) {} cb(o); });
  }

  /** Vidéo choisie dans l'application, sur CE PC : on retient son emplacement. */
  function linkClip(res, body) {
    const from = path.normalize(String((body && body.path) || ''));
    const ext = path.extname(from).toLowerCase();
    if (!/^[a-z]:\\/i.test(from) && !(process.platform !== 'win32' && from.startsWith('/'))) return json(res, 400, { error: 'path' });
    if (!CLIP_EXT.includes(ext)) return json(res, 415, { error: 'type' });
    fs.stat(from, (err, st) => {
      if (err || !st.isFile() || !st.size) return json(res, 404, { error: 'missing' });
      let d = body.id ? decks.get(String(body.id)) : null;
      if (d && d.type !== 'video') return json(res, 400, { error: 'type' });
      if (!d) {
        const id = 'd' + crypto.randomBytes(9).toString('hex');
        fs.mkdirSync(path.join(dirOf(id), 'img'), { recursive: true });
        d = { id, name: path.basename(from, path.extname(from)).slice(0, 120), file: path.basename(from), type: 'video', createdAt: Date.now(), rev: 0, slides: [], ar: 16 / 9 };
        decks.set(id, d);
      }
      setClip(d, from, st);
      log('clip_linked', d.name);
      json(res, 200, d);
    });
  }
  function newPhotos(res, body) {
    const id = 'd' + crypto.randomBytes(9).toString('hex');
    fs.mkdirSync(path.join(dirOf(id), 'img'), { recursive: true });
    const d = { id, name: String((body && body.name) || 'Photos').slice(0, 120), file: '', type: 'photo', createdAt: Date.now(), rev: 1, slides: [], ar: 16 / 9, status: 'ready', size: 0 };
    decks.set(id, d); save(d); json(res, 200, d);
  }
  const imageKind = (b) => (b[0] === 0xff && b[1] === 0xd8 ? 'image/jpeg' : b.toString('latin1', 0, 4) === '\x89PNG' ? 'image/png' : b.toString('latin1', 0, 4) === 'RIFF' && b.toString('latin1', 8, 12) === 'WEBP' ? 'image/webp' : b.toString('latin1', 0, 4) === 'GIF8' ? 'image/gif' : '');
  /** Corps = miniature puis image (« th » = taille de la miniature). Pour une vidéo : la miniature seule. */
  function addPicture(req, res, url, d) {
    const chunks = []; let size = 0;
    req.on('data', (c) => { size += c.length; if (size <= MAX_PHOTO) chunks.push(c); });
    req.on('end', () => {
      if (size > MAX_PHOTO) return json(res, 413, { error: 'too-large' });
      const all = Buffer.concat(chunks), n = Number(url.searchParams.get('th')) || 0;
      const th = all.subarray(0, n), img = all.subarray(n);
      if (imageKind(th) !== 'image/jpeg' || !decks.has(d.id)) return json(res, 415, { error: 'type' });
      const tag = crypto.randomBytes(5).toString('hex'), dir = path.join(dirOf(d.id), 'img');
      fs.mkdirSync(dir, { recursive: true });
      try {
        if (d.type === 'video') {
          const old = d.slides[0].th;
          d.slides[0].th = `p${tag}.th.jpg`; fs.writeFileSync(path.join(dir, d.slides[0].th), th);
          if (old) fs.unlink(path.join(dir, old), () => {});
          const q = (k, hi) => num(url.searchParams.get(k), 0, hi);
          d.info = { dur: q('dur', 1e6), w: Math.round(q('w', 20000)), h: Math.round(q('h', 20000)) };
          if (d.info.w && d.info.h) d.ar = d.info.w / d.info.h;
        } else {
          const kind = imageKind(img); if (!kind) return json(res, 415, { error: 'type' });
          const s = { sid: 1 + d.slides.reduce((m, x) => Math.max(m, x.sid), 0), hidden: false, img: `f${tag}${PHOTO_EXT[kind]}`, th: `f${tag}.th.jpg`, boxes: [], media: [], name: String(url.searchParams.get('name') || '').slice(0, 120) };
          fs.writeFileSync(path.join(dir, s.img), img); fs.writeFileSync(path.join(dir, s.th), th);
          d.slides.push(s); d.size = (d.size || 0) + img.length;
        }
        d.rev = (d.rev || 0) + 1; save(d);
      } catch (e) { log('picture_error', e.message); return json(res, 507, { error: 'space' }); }
      json(res, 200, d);
    });
  }
  /** Réglages d'un document : nom, lecture, ordre des photos, photo retirée. */
  function setOptions(res, d, b) {
    if (!b) return json(res, 400, { error: 'body' });
    if (typeof b.name === 'string' && b.name.trim()) { d.name = b.name.trim().slice(0, 120); d.rev++; }
    if (b.opts && typeof b.opts === 'object') {
      const o = Object.assign({}, d.opts, b.opts);
      if (JSON.stringify(o).length < 200000) d.opts = o;
    }
    if (d.type === 'photo') {
      if (Array.isArray(b.order) && b.order.length === d.slides.length && new Set(b.order).size === d.slides.length && b.order.every((x) => d.slides.some((s) => s.sid === x))) { d.slides = b.order.map((x) => d.slides.find((s) => s.sid === x)); d.rev++; }
      if (b.removePhoto) {
        const s = d.slides.find((x) => x.sid === b.removePhoto);
        if (s) { d.slides = d.slides.filter((x) => x !== s); d.rev++; [s.img, s.th].forEach((f) => fs.unlink(path.join(dirOf(d.id), 'img', f), () => {})); }
      }
    }
    save(d); json(res, 200, d);
  }

  const num = (v, lo, hi) => Math.min(hi, Math.max(lo, Number(v) || 0));
  /** Ne garde des modifications reçues que ce que ppt.ps1 sait appliquer. */
  function cleanEdits(d, body) {
    const ids = new Set(d.slides.map((s) => s.sid));
    const slides = (Array.isArray(body.slides) ? body.slides : []).filter((s) => s && ids.has(Number(s.id))).map((s) => ({
      id: Number(s.id),
      deleted: (Array.isArray(s.deleted) ? s.deleted : []).map(Number).filter(Number.isInteger),
      boxes: (Array.isArray(s.boxes) ? s.boxes : []).filter(Boolean).map((b) => {
        const o = { isNew: !!b.isNew };
        if (!o.isNew) o.id = Number(b.id) || 0;
        if (typeof b.t === 'string') o.t = b.t.slice(0, 20000).replace(/[\u0000-\u0008\u000b-\u001f]/g, '');
        if (o.isNew && !o.t) o.t = '';
        if (b.geom || o.isNew) Object.assign(o, { geom: true, x: num(b.x, -100, 200), y: num(b.y, -100, 200), w: num(b.w, 0.5, 200), h: num(b.h, 0.5, 200) });
        if (b.scale) o.scale = num(b.scale, 0.05, 20);
        if (o.isNew) o.f = num(b.f, 0.2, 40);
        if (['left', 'center', 'right', 'justify'].includes(b.al)) o.al = b.al;
        const m = /^#([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i.exec(b.color || '');
        if (o.isNew && m) { o.color = true; o.bgr = parseInt(m[3] + m[2] + m[1], 16); }
        return o;
      })
    }));
    let order = null;
    if (Array.isArray(body.order)) {
      const o = body.order.map(Number);
      if (o.length === ids.size && new Set(o).size === ids.size && o.every((x) => ids.has(x))) order = o;
    }
    return slides.length || order ? { slides, order } : null;
  }

  function sendFile(req, res, file, type, extra) {
    let st; try { st = fs.statSync(file); } catch (_) { res.writeHead(404); res.end('Not found'); return; }
    const head = Object.assign({ 'Content-Type': type, 'Accept-Ranges': 'bytes', 'Access-Control-Allow-Origin': '*', 'X-Content-Type-Options': 'nosniff' }, extra);
    // « Range » : indispensable pour avancer/reculer dans une vidéo.
    const m = /^bytes=(\d*)-(\d*)$/.exec(req.headers.range || '');
    let start = 0, end = st.size - 1, code = 200;
    if (m && (m[1] || m[2])) {
      if (m[1]) { start = Number(m[1]); if (m[2]) end = Math.min(end, Number(m[2])); } else start = Math.max(0, st.size - Number(m[2]));
      if (start > end) { res.writeHead(416, { 'Content-Range': 'bytes */' + st.size }); res.end(); return; }
      code = 206; head['Content-Range'] = `bytes ${start}-${end}/${st.size}`;
    }
    head['Content-Length'] = st.size ? end - start + 1 : 0;
    res.writeHead(code, head);
    if (req.method === 'HEAD' || !st.size) { res.end(); return; }
    const s = fs.createReadStream(file, { start, end });
    s.on('error', () => res.destroy()); res.on('close', () => s.destroy());
    s.pipe(res);
  }

  /** Renvoie true si la requête concernait les diapos. */
  return function handle(req, res, urlPath) {
    // Images et médias : identifiants aléatoires, noms versionnés → cache long.
    let m = /^\/slides\/(d[0-9a-f]{18})\/(img|media)\/([\w-]+(?:\.(?:bg|th))?\.\w+)$/.exec(urlPath);
    if (m) {
      const type = FILE_MIME[path.extname(m[3]).toLowerCase()];
      if (!type || !['GET', 'HEAD'].includes(req.method)) { res.writeHead(404); res.end(); return true; }
      const k = decks.get(m[1]);
      if (m[2] === 'media' && k && k.link) {
        // Pas de cache : le navigateur garderait des gigaoctets d'une vidéo déjà présente sur ce disque.
        if (!k.slides[0] || k.slides[0].media[0].src !== m[3]) { res.writeHead(404); res.end(); return true; }
        sendFile(req, res, k.link, type, { 'Cache-Control': 'no-store' });
        return true;
      }
      sendFile(req, res, path.join(dirOf(m[1]), m[2], m[3]), type, { 'Cache-Control': 'public, max-age=31536000, immutable' });
      return true;
    }
    if (urlPath !== '/api/slides' && !urlPath.startsWith('/api/slides/')) return false;
    if (req.method === 'OPTIONS') { res.writeHead(204, { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Methods': 'GET,POST,DELETE', 'Access-Control-Allow-Headers': 'Content-Type' }); res.end(); return true; }
    if (!hasPair(req)) { json(res, 401, { error: 'pair' }); return true; }
    const url = new URL(req.url, 'http://x');

    if (urlPath === '/api/slides') {
      if (req.method === 'POST') { receive(req, res, url); return true; }
      decks.forEach(checkChanged);
      hasPowerPoint().then((ppt) => json(res, 200, { powerpoint: ppt, libreoffice: !!sofficePath(), decks: [...decks.values()].sort((a, b) => b.createdAt - a.createdAt).map(summary), devices: copies.devices() }));
      return true;
    }
    if (urlPath === '/api/slides/copies' && req.method === 'POST') {
      readJson(req, (b) => { const o = b && copies.report(req, b); json(res, o ? 200 : 400, o || { error: 'body' }); });
      return true;
    }
    if (urlPath === '/api/slides/link' && req.method === 'POST') {
      if (!isLocal(req)) { json(res, 403, { error: 'local-only' }); return true; }
      readJson(req, (b) => linkClip(res, b)); return true;
    }
    if (urlPath === '/api/slides/photos' && req.method === 'POST') { readJson(req, (b) => newPhotos(res, b)); return true; }
    m = /^\/api\/slides\/(d[0-9a-f]{18})(?:\/(edits|open|file|retry|picture|options|copy))?$/.exec(urlPath);
    const d = m && decks.get(m[1]);
    if (!d) { json(res, 404, { error: 'unknown' }); return true; }
    const action = m[2] || '';

    if (action === 'picture' && req.method === 'POST' && ['video', 'photo'].includes(d.type)) { addPicture(req, res, url, d); return true; }
    if (action === 'options' && req.method === 'POST') { readJson(req, (b) => setOptions(res, d, b)); return true; }
    if (action === 'copy' && req.method === 'POST') {
      readJson(req, (b) => { const ok = b && ['send', 'pause', 'remove'].includes(b.state) && copies.set(d.id, String(b.dev), b.state); json(res, ok ? 200 : 400, ok ? { devices: copies.devices() } : { error: 'device' }); });
      return true;
    }
    if (['video', 'photo'].includes(d.type) && ['open', 'file', 'retry', 'edits'].includes(action)) { json(res, 405, { error: 'method' }); return true; }
    if (!action && req.method === 'DELETE') copies.forget(d.id);
    if (!action && req.method === 'GET') { checkChanged(d); json(res, 200, d); return true; }
    if (!action && req.method === 'DELETE' && d.status === 'converting') {
      // Import en cours : le document disparaît tout de suite, le script s'arrête à la diapo
      // suivante (en refermant PowerPoint proprement), puis le dossier est effacé.
      decks.delete(d.id);
      try { fs.unlinkSync(path.join(dirOf(d.id), 'deck.json')); } catch (_) {}
      const r = running.get(d.id);
      if (r) { try { fs.writeFileSync(path.join(r.out, 'stop'), ''); } catch (_) {} }
      queue(() => new Promise((resolve) => fs.rm(dirOf(d.id), { recursive: true, force: true, maxRetries: 5, retryDelay: 200 }, resolve)));
      json(res, 200, { ok: true });
      return true;
    }
    if (!action && req.method === 'DELETE') {
      queue(() => new Promise((resolve) => {
        fs.rm(dirOf(d.id), { recursive: true, force: true, maxRetries: 3, retryDelay: 200 }, (err) => {
          if (err) json(res, 409, { error: 'locked' }); else { decks.delete(d.id); json(res, 200, { ok: true }); }
          resolve();
        });
      }));
      return true;
    }
    if (action === 'file' && req.method === 'GET') {
      sendFile(req, res, fileOf(d), 'application/octet-stream', { 'Cache-Control': 'no-store', 'Content-Disposition': `attachment; filename="document${path.extname(d.file)}"; filename*=UTF-8''${encodeURIComponent(d.file)}` });
      return true;
    }
    if (action === 'retry' && req.method === 'POST') { pptCache = null; sofficeCache = null; if (d.status !== 'converting') startConvert(d); json(res, 200, summary(d)); return true; }
    if (action === 'open' && req.method === 'POST') {
      // Ouvre un programme sur CE PC : seulement à la demande du panneau de ce PC.
      if (!isLocal(req) || process.platform !== 'win32') { json(res, 403, { error: 'local-only' }); return true; }
      try { spawn('explorer.exe', [fileOf(d)], { detached: true, stdio: 'ignore' }).unref(); json(res, 200, { ok: true }); } catch (_) { json(res, 500, { error: 'open' }); }
      return true;
    }
    if (action === 'edits' && req.method === 'POST') {
      readJson(req, (body) => {
        if (!body || !d.editable) return json(res, 400, { error: 'not-editable' });
        const edits = cleanEdits(d, body);
        if (!edits) return json(res, 200, d);
        queue(async () => {
          // Ouvert dans PowerPoint : enregistrer par-dessus ferait perdre l'un des deux travaux.
          if (fs.existsSync(path.join(dirOf(d.id), 'file', '~$' + d.file))) return json(res, 409, { error: 'locked' });
          if (fs.statSync(fileOf(d)).mtimeMs !== d.mtime) return json(res, 409, { error: 'changed' });
          await convert(d, edits);
          log('slides_saved', d.name);
          json(res, 200, d);
        }).catch((e) => { log('slides_error', e.message); json(res, ['LOCKED', 'EBUSY', 'EPERM'].includes(e.code) ? 409 : e.code === 'CHANGED' ? 409 : 500, { error: e.code === 'CHANGED' ? 'changed' : ['LOCKED', 'EBUSY', 'EPERM'].includes(e.code) ? 'locked' : e.message }); });
      });
      return true;
    }
    json(res, 405, { error: 'method' });
    return true;
  };
}

module.exports = { createSlides };
