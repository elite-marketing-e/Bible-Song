    // ===== MINUTEUR — moteur de rendu =====
    // Chargé par BSP_display.html (chaque écran dessine le sien) ET par le panneau (aperçus) : mêmes
    // images partout. Tout est calculé à partir de l'heure commune (bspSlidesNow) : deux écrans qui
    // reçoivent le même état montrent la même chose au même instant, sans autre message.
    const bspTimerEngine = (function () {
    const W = 1920, H = 1080, M = 64, TAU = Math.PI * 2;
    const cl = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
    const lerp = (a, b, t) => a + (b - a) * t;
    const eOut = t => 1 - (1 - cl(t)) ** 4, eIn = t => cl(t) ** 3;
    const eIO = t => (t = cl(t)) < .5 ? 8 * t ** 4 : 1 - (-2 * t + 2) ** 4 / 2;
    const eBack = t => { t = cl(t) - 1; return 1 + 2.4 * t ** 3 + 1.4 * t ** 2 };
    const hash = (i, k) => { const v = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return v - Math.floor(v) };
    const rgba = (h, a) => { const n = parseInt(h.slice(1), 16); return `rgba(${n >> 16},${n >> 8 & 255},${n & 255},${a})` };
    const WEIGHT = { Nunito: 300, Montserrat: 800, Anton: 400, Oswald: 600, 'Bebas Neue': 400, Poppins: 600, Orbitron: 700, 'Playfair Display': 700 };
    const LIGHT = { Montserrat: 300, Poppins: 300, Oswald: 300 };
    const font = (f, px, l) => `${l && LIGHT[f] || WEIGHT[f] || 600} ${px}px "${f}", "BSP Montserrat Local", sans-serif`;
    const HMS = s => [Math.floor(s / 3600), Math.floor(s / 60) % 60, s % 60], p2 = n => String(n).padStart(2, '0');
    const clock = s => { const [h, m, x] = HMS(s); return h ? `${h}:${p2(m)}:${p2(x)}` : `${m}:${p2(x)}` };
    // Texte affiché : heure du PC (HH:MM ou HH:MM:SS), temps dépassé (+) ou durée.
    const show = (st, s) => { if (st.heure) { const [h, m, x] = HMS(s); return `${p2(h)}:${p2(m)}` + (st.sec ? ':' + p2(x) : '') } return (st.over ? '+' : '') + clock(s) };

    // ---------- Fonds ----------
    // Images de fond : le design ne porte qu'une référence (« bank:… ») ; l'image est rangée ici.
    const pictures = new Map();
    function setPicture(ref, url) {
      const old = pictures.get(ref); if (!ref || !url || (old && old.url === url)) return;
      const img = new Image(); pictures.set(ref, { url, img, ok: false });
      img.onload = () => { const p = pictures.get(ref); if (p && p.img === img) p.ok = true }; img.src = url;
    }
    const picture = ref => { const p = pictures.get(ref); return p && p.ok ? p.img : null };
    function drawBg(g, b, air) {
      g.clearRect(0, 0, W, H); const im = b.type === 'image' ? picture(b.src) : null;
      if (b.type === 'none') { if (air) return; const s = 60; for (let y = 0; y < H; y += s) for (let x = 0; x < W; x += s) { g.fillStyle = (x + y) / s % 2 ? '#2b2d33' : '#36383f'; g.fillRect(x, y, s, s) } return }
      if (b.type === 'color') { g.fillStyle = b.c1; g.fillRect(0, 0, W, H); return }
      if (!im) {
        let k; if (b.radial) k = g.createRadialGradient(W / 2, H / 2, 0, W / 2, H / 2, W * .58);
        else { const a = b.angle * Math.PI / 180, r = (Math.abs(W * Math.sin(a)) + Math.abs(H * Math.cos(a))) / 2, x = Math.sin(a) * r, y = -Math.cos(a) * r; k = g.createLinearGradient(W / 2 - x, H / 2 - y, W / 2 + x, H / 2 + y) }
        k.addColorStop(0, b.c1); k.addColorStop(1, b.c2); g.fillStyle = k; g.fillRect(0, 0, W, H); return;
      }
      const s = Math.max(W / im.width, H / im.height);
      g.drawImage(im, (W - im.width * s) / 2, (H - im.height * s) / 2, im.width * s, im.height * s);
      g.fillStyle = `rgba(0,0,0,${b.dark / 100})`; g.fillRect(0, 0, W, H);
    }

    // ---------- Modèle 1 : anneau néon ----------
    function ring(g, k, m, st) {
      const [c1, c2, c3, cd] = m.colors, cone = (a) => {
        const q = g.createConicGradient(-Math.PI / 2, 0, 0);
        [[0, c2], [.2, c2], [.38, c3], [.52, c3], [.66, c2], [.78, c1], [.9, c1], [1, c2]].forEach(([p, c]) => q.addColorStop(p, rgba(c, a))); return q;
      };
      g.save(); g.scale(k, k); g.lineCap = 'round';
      const beat = 1 + .3 * Math.exp(-st.p * 5) * (st.run ? 1 : 0), N = 90, now = st.now / 1000, turn = now / 24, arc = (f, c) => { const x = Math.abs(((f - turn - c) % 1 + 1) % 1); return Math.min(x, 1 - x) };
      // Rayons : plus longs en haut à gauche, ils respirent à chaque seconde.
      g.save(); g.globalCompositeOperation = 'lighter';
      for (let z = 1; z <= 9; z++) {
        const len = z / 9, al = .085, wd = 1.5 + z * .1;
        g.beginPath();
        for (let i = 0; i < N; i++) {
          const a = i / N * TAU - Math.PI / 2, f = i / N, peak = Math.exp(-((arc(f, .82) / .13) ** 2)), low = Math.exp(-((arc(f, .36) / .2) ** 2)) * .45;
          const L = (13 + 30 * peak + 26 * low + 6 * Math.sin((f - turn) * TAU * 8 - now * .9)) * len * beat, r0 = 132, r1 = r0 + L, da = wd / 200;
          g.moveTo(Math.cos(a - da * .5) * r0, Math.sin(a - da * .5) * r0); g.lineTo(Math.cos(a - da) * r1, Math.sin(a - da) * r1); g.lineTo(Math.cos(a + da) * r1, Math.sin(a + da) * r1); g.lineTo(Math.cos(a + da * .5) * r0, Math.sin(a + da * .5) * r0);
        }
        g.fillStyle = cone(al); g.fill();
      }
      for (const [w, al] of [[6, .16], [2.5, .95]]) {
        g.beginPath(); for (let i = 0; i < N; i++) { const a = i / N * TAU - Math.PI / 2; g.moveTo(Math.cos(a) * 128.5, Math.sin(a) * 128.5); g.lineTo(Math.cos(a) * 131.5, Math.sin(a) * 131.5) }
        g.lineWidth = w; g.strokeStyle = cone(al); g.stroke();
      }
      for (const [w, al] of [[20, .05], [11, .1], [6, .2], [2.8, 1]]) { g.beginPath(); g.arc(0, 0, 102, 0, TAU); g.lineWidth = w; g.strokeStyle = cone(al); g.stroke() }
      g.restore();
      // Arc de progression.
      const fr = cl(st.frac); if (fr > .001) {
        for (const [w, al] of [[25, .1], [17, .18], [10, 1]]) { g.beginPath(); g.arc(0, 0, 115.5, -Math.PI / 2, -Math.PI / 2 + fr * TAU); g.lineWidth = w; g.strokeStyle = cone(al); g.stroke() }
        g.beginPath(); g.arc(0, 0, 115.5, -Math.PI / 2, -Math.PI / 2 + fr * TAU); g.lineWidth = 7.5; g.strokeStyle = 'rgba(255,255,255,.34)'; g.stroke();
      }
      // Chiffres.
      const t = show(st, st.s); let px = 66; const cells = slots(g, t, m.font, px); const sc = Math.min(1, 164 / cells.w); g.scale(sc, sc);
      const q = g.createLinearGradient(-cells.w / 2, -20, cells.w / 2, 20); q.addColorStop(0, rgba(m.mono ? cd : c2, 1)); q.addColorStop(1, rgba(m.mono ? cd : c3, 1));
      g.textAlign = 'center'; g.textBaseline = 'alphabetic'; g.font = font(m.font, px); const by = px * .355;
      for (const [ch, x] of cells.list) { g.fillStyle = q; g.shadowColor = m.mono ? cd : c2; g.shadowBlur = 22 * k; g.fillText(ch, x, by); g.shadowBlur = 0; g.globalAlpha = .38; g.fillStyle = '#fff'; g.fillText(ch, x, by); g.globalAlpha = 1 }
      g.restore();
    }
    // Largeur fixe par chiffre : rien ne bouge quand le temps change.
    function slots(g, t, f, px) {
      g.font = font(f, px); let dw = 0; for (let i = 0; i < 10; i++) dw = Math.max(dw, g.measureText(i).width); dw *= 1.02; const cw = g.measureText(':').width * 1.12, sw = g.measureText('+').width * 1.05, z = c => c === ':' ? cw : c === '+' ? sw : dw;
      let w = 0; for (const c of t) w += z(c); let x = -w / 2; const list = [];
      for (const c of t) { const a = z(c); list.push([c, x + a / 2]); x += a } return { w, list };
    }

    // ---------- Modèle 2 : cartes qui se retournent ----------
    const tex = new Map(); let fontRev = 0;
    function cardTex(txt, s, m, tag) {
      const key = [txt, s, m.font, m.colors, tag, fontRev].join(); let c = tex.get(key); if (c) return c;
      if (tex.size > 160) tex.clear();
      c = document.createElement('canvas'); c.width = c.height = s; const g = c.getContext('2d'), [cc, cd] = m.colors;
      g.beginPath(); g.roundRect(0, 0, s, s, s * .045); g.fillStyle = cc; g.fill(); g.save(); g.clip();
      let k = g.createLinearGradient(0, 0, 0, s); k.addColorStop(0, 'rgba(255,255,255,.075)'); k.addColorStop(.5, 'rgba(255,255,255,0)'); k.addColorStop(.501, 'rgba(0,0,0,.12)'); k.addColorStop(1, 'rgba(0,0,0,.34)'); g.fillStyle = k; g.fillRect(0, 0, s, s);
      let px = s * .82; g.font = font(m.font, px); let mm = g.measureText('88'), hh = g.measureText('8').actualBoundingBoxAscent; px *= Math.min(s * .8 / mm.width, s * .7 / hh); g.font = font(m.font, px);
      hh = g.measureText('8').actualBoundingBoxAscent; g.textAlign = 'center'; g.fillStyle = cd; g.fillText(txt, s / 2, s / 2 + hh / 2);
      k = g.createLinearGradient(0, s * .5, 0, s); k.addColorStop(0, 'rgba(0,0,0,.26)'); k.addColorStop(.6, 'rgba(0,0,0,0)'); g.fillStyle = k; g.fillRect(0, s / 2, s, s / 2);
      if (tag) { g.font = font(m.font, s * .075); g.textAlign = 'left'; g.fillText(tag, s * .06, s * .945) }
      g.restore(); tex.set(key, c); return c;
    }
    function card(g, x, y, s, cur, prev, p, m, res, tag) {
      const R = Math.max(40, Math.round(s * res)), A = cardTex(cur, R, m, tag), B = prev === cur ? A : cardTex(prev, R, m, tag), h = R / 2, mid = y + s / 2;
      g.fillStyle = 'rgba(255,255,255,.05)'; g.beginPath(); g.roundRect(x + s * .012, y - s * .014, s * .976, s * .1, s * .04); g.fill();
      const go = p < 1 && prev !== cur, th = Math.PI * (p < .8 ? eIO(p / .8) : 1 - .035 * Math.sin((p - .8) / .2 * Math.PI));
      g.drawImage(A, 0, 0, R, h, x, y, s, s / 2); g.drawImage(go ? B : A, 0, h, R, h, x, mid, s, s / 2);
      if (go) {
        const sn = Math.sin(th), cs = Math.cos(th), up = cs > 0, N = Math.max(18, Math.min(70, Math.round(s * res / 7))), T = up ? B : A;
        g.fillStyle = `rgba(0,0,0,${.45 * (up ? 1 - cs : 0)})`; g.fillRect(x, mid, s, s / 2);
        g.fillStyle = `rgba(0,0,0,${.4 * (up ? cs : 0)})`; g.beginPath(); g.roundRect(x, y, s, s / 2, [s * .045, s * .045, 0, 0]); g.fill();
        const row = d => { const f = 1 / (1 - d * sn / (s * 2.1)); return [mid - d * cs * f, f] };
        g.save(); g.beginPath(); const e = row(s / 2); g.moveTo(x, mid); g.lineTo(x + s / 2 - s / 2 * e[1], e[0]); g.lineTo(x + s / 2 + s / 2 * e[1], e[0]); g.lineTo(x + s, mid);
        for (let i = 0; i < N; i++) {
          const d0 = i / N * s / 2, d1 = (i + 1) / N * s / 2, a = row(d0), b = row(d1), ww = s * (a[1] + b[1]) / 2, sy = up ? h - (i + 1) / N * h : h + i / N * h;
          g.drawImage(T, 0, sy, R, h / N, x + s / 2 - ww / 2, Math.min(a[0], b[0]) - .4, ww, Math.abs(a[0] - b[0]) + .8);
        }
        g.fillStyle = `rgba(0,0,0,${.55 * sn * (up ? .8 : 1)})`; g.fill(); g.restore();
      }
      g.fillStyle = 'rgba(0,0,0,.92)'; g.fillRect(x - s * .004, mid - s * .0065, s * 1.008, s * .013);
    }
    function flipParts(m, st) {
      const long = m.long || st.heure || st.s >= 3600, a = HMS(st.s), b = HMS(st.prev), plus = st.over ? 74 : 0, small = long && !(st.heure && !st.sec);
      return { long, small, plus, w: 226 * 2 + 12 + (small ? 98 : 0) + plus * 2, a, b };
    }
    function flip(g, k, m, st, res) {
      const f = flipParts(m, st), s = 226 * k, y = -s / 2; let x = -f.w * k / 2 + f.plus * k; if (f.plus) { g.font = font(m.font, 120 * k); g.textAlign = 'center'; g.fillStyle = m.colors[1]; g.fillText('+', x - 40 * k, 42 * k) } const p = cl(st.p / .62), i = f.long ? 0 : 1;
      card(g, x, y, s, f.long ? String(f.a[0]).padStart(2, '0') : p2(f.a[1]), f.long ? p2(f.b[0]) : p2(f.b[1]), p, m, res, f.long ? 'H' : 'MIN'); x += s + 12 * k;
      card(g, x, y, s, p2(f.a[i + 1]), p2(f.b[i + 1]), p, m, res, f.long ? 'MIN' : 'SEC'); x += s + 10 * k;
      if (f.small) card(g, x, s / 2 - 88 * k, 88 * k, p2(f.a[2]), p2(f.b[2]), p, m, res, '');
    }

    // ---------- Modèle 3 : chiffres qui sautent (vidéo) ----------
    function pop(g, k, m, st, res) {
      const t = show(st, st.s), o = show(st, st.prev).padStart(t.length), c = slots(g, t, m.font, 447), last = t.length - 1; g.save(); g.scale(k, k); g.textAlign = 'center';
      c.list.forEach(([ch, x], i) => {
        let s = 1, a = 1, b = 0; const q = st.p;
        if (ch !== ':' && o[i] !== ch && st.anim) s = lerp(1.13, 1, eOut(q / .3));
        if (ch !== ':' && st.run && i === last && !(st.heure && !st.sec)) { const z = eIO((q - .3) / .7); s *= lerp(1, .9, z); a = lerp(1, .5, z); b = z * 7 }
        g.save(); g.translate(x, 0); g.scale(s, s); g.globalAlpha *= a; if (b > .3) g.filter = `blur(${b * k * res}px)`; g.font = font(m.font, 447); g.fillStyle = ch === ':' ? m.colors[1] : m.colors[0]; g.fillText(ch, 0, 447 * .35); g.restore();
      }); g.restore();
    }

    const MODELS = {
      ring: { name: 'Anneau néon', sub: 'votre image 1', k: 2.4, box: () => [372, 372], draw: ring, colors: ['Halo 1', 'Halo 2', 'Halo 3', 'Chiffres'], def: () => ({ font: 'Nunito', size: 100, pos: 'mid-center', colors: ['#27d3e6', '#7a72ff', '#f25ad6', '#ffffff'], mono: false }) },
      flip: { name: 'Cartes', sub: 'votre image 2', k: 2.5, box: (g, m, st) => [flipParts(m, st).w, 232], draw: flip, colors: ['Cartes', 'Chiffres'], def: () => ({ font: 'Anton', size: 100, pos: 'mid-center', colors: ['#232323', '#b9b9b9'], long: false }) },
      pop: { name: 'Rebond', sub: 'votre vidéo', k: 1, box: (g, m, st) => [slots(g, show(st, st.s), m.font, 447).w, 330], draw: pop, colors: ['Chiffres', 'Deux-points'], def: () => ({ font: 'Montserrat', size: 100, pos: 'mid-center', colors: ['#ffffff', '#ffffff'] }) }
    };

    // ---------- Texte de fin ----------
    const ENDS = { eclat: 'Éclat', lettres: 'Lettres qui tournent', rideau: 'Rideau de lumière', neon: 'Néon qui s’allume', zoom: 'Impact' };
    function layout(g, D, e, A) {
      const P = 100, sz = D.l.map((t, i) => i === D.k ? 1 : .8), m = (t, z) => { g.font = font(e.font, P * z); return g.measureText(t).width }, wide = Math.max(0, ...D.l.map((t, i) => i === D.k ? 0 : m(t, .8)));
      if (wide) sz[D.k] = Math.max(1, Math.min(2.2, wide / m(D.l[D.k], 1)));
      const L = [...D.l.map((t, i) => ({ t, z: sz[i] })), ...D.s.map(t => ({ t, z: .36 }))]; let h = 0; L.forEach((l, i) => { l.w = m(l.t, l.z); h += (i ? P * .3 : 0) + l.z * P * (/[ÀÂÄÉÈÊËÎÏÔÖÙÛÜ]/.test(l.t) ? .94 : .74); l.b = h; if (/[gjpqyç]/.test(l.t) && i < L.length - 1) h += l.z * P * .15 });
      const full = Math.max(...L.map(l => l.w)), k = Math.min(A.w / full, A.h / h, A.w / 520) * e.size / 100, al = e.al || 0, out = []; let n = 0;
      L.forEach(l => { const px = P * l.z * k; g.font = font(e.font, px); const x0 = -l.w * k / 2 + al * (full - l.w) * k / 2; [...l.t].forEach((c, i) => { const a = g.measureText(l.t.slice(0, i)).width, b = g.measureText(l.t.slice(0, i + 1)).width; if (c.trim()) out.push({ c, px, x: x0 + (a + b) / 2, y: (l.b - h / 2) * k, i: n++ }) }) });
      return { out, n, w: full * k, h: h * k };
    }
    function endText(g, txt, e, t, k, A, key) {
      const D = phrase(txt, key, e.caps); if (!D) return; const T = layout(g, D, e, A), Q = A.w / (W * .86); g.save(); g.translate(A.x + (e.al || 0) * (A.w - T.w) / 2, A.y); g.textAlign = 'center';
      const grad = g.createLinearGradient(-T.w / 2, -T.h / 2, T.w / 2, T.h / 2); grad.addColorStop(0, e.c1); grad.addColorStop(1, e.c2);
      const step = Math.min(.07, .9 / T.n), done = T.n * step + .8;
      const wave = (t0, col) => { const q = (t - t0) / 1.1; if (q > 0 && q < 1) { g.save(); g.globalCompositeOperation = 'lighter'; g.strokeStyle = rgba(col, .3 * (1 - q) ** 2); g.lineWidth = (70 * (1 - q) + 1) * Q; g.beginPath(); g.ellipse(0, 0, eOut(q) * W * .55 * Q, eOut(q) * W * .3 * Q, 0, 0, TAU); g.stroke(); g.restore() } };
      const put = (o, fn) => { g.save(); g.translate(o.x, o.y - o.px * .35); fn(o); g.font = font(e.font, o.px); g.restore() };
      const base = o => { g.font = font(e.font, o.px); g.fillText(o.c, 0, o.px * .35) };
      const fillAt = o => { const q = g.createLinearGradient(-T.w / 2 - o.x, -T.h / 2 - o.y, T.w / 2 - o.x, T.h / 2 - o.y); q.addColorStop(0, e.c1); q.addColorStop(1, e.c2); return q };
      if (e.anim === 'eclat') {
        wave(.05, e.c1); wave(.22, e.c2);
        T.out.forEach(o => { const mid = Math.abs(o.i - (T.n - 1) / 2), q = (t - .1 - mid * step) / .75; if (q <= 0) return; put(o, () => { g.globalAlpha *= cl(q * 2.5); g.translate(0, (1 - eOut(q)) * 170); const s = lerp(.3, 1, eBack(q)); g.scale(s, s); g.shadowColor = e.c1; g.shadowBlur = 90 * (1 - eOut(q * .7)) * k; g.fillStyle = fillAt(o); base(o) }) });
      } else if (e.anim === 'lettres') {
        T.out.forEach(o => { const q = (t - .1 - o.i * step) / .8; if (q <= 0) return; put(o, () => { const v = eBack(q), up = o.i % 2 ? 1 : -1; g.globalAlpha *= cl(q * 4); g.translate(0, up * (1 - eOut(q)) * 120); g.rotate((1 - v) * .5 * up); g.scale(Math.max(.02, Math.abs(Math.cos((1 - eOut(q)) * Math.PI * 1.5))), 1); g.fillStyle = fillAt(o); base(o) }) });
      } else if (e.anim === 'rideau') {
        const g1 = eOut(t / .5), op = eIO((t - .25) / 1.1), hw = op * (T.w / 2 + 90), hh = T.h / 2 + 50;
        g.save(); g.beginPath(); g.rect(-hw, -H, hw * 2, H * 2); g.clip(); g.fillStyle = grad; T.out.forEach(o => { g.save(); g.translate(o.x * lerp(.8, 1, op), o.y - o.px * .35); base(o); g.restore() }); g.restore();
        const al = 1 - eIO((t - 1.2) / .5); if (al > 0) { g.save(); g.globalCompositeOperation = 'lighter'; for (const sx of [-1, 1]) for (const [w, a] of [[90, .1], [36, .22], [8, 1]]) { const y = hh * g1, q = g.createLinearGradient(0, -y, 0, y); q.addColorStop(0, rgba(e.c2, 0)); q.addColorStop(.5, rgba(a === 1 ? '#ffffff' : e.c1, a * al)); q.addColorStop(1, rgba(e.c2, 0)); g.fillStyle = q; g.fillRect(sx * hw - w / 2, -y, w, y * 2) } g.restore() }
      } else if (e.anim === 'neon') {
        T.out.forEach(o => { const q = t - hash(o.i, 3) * .8; if (q <= 0) return; const on = q > .75 ? 1 : (hash(Math.floor(q * 18), o.i) > .5 ? .9 : .12), hum = q > .75 ? .92 + .08 * Math.sin(t * 9 + o.i * 2) : 1; put(o, () => { g.globalAlpha *= on * hum; g.shadowColor = o.i % 2 ? e.c1 : e.c2; g.lineJoin = 'round'; g.font = font(e.font, o.px); g.strokeStyle = fillAt(o); for (const [w, b] of [[o.px * .05, 70], [o.px * .03, 26]]) { g.shadowBlur = b * k; g.lineWidth = w; g.strokeText(o.c, 0, o.px * .35) } g.shadowBlur = 0; g.strokeStyle = 'rgba(255,255,255,.85)'; g.lineWidth = o.px * .01; g.strokeText(o.c, 0, o.px * .35) }) });
      } else {
        const q = t / .55, hit = t - .5, s = lerp(7, 1, eOut(q)), sh = hit > 0 ? Math.exp(-hit * 7) * 22 * Q : 0; wave(.42, e.c1); wave(.55, '#ffffff');
        g.globalAlpha *= cl(q * 1.6); g.translate(Math.sin(t * 90) * sh, Math.cos(t * 77) * sh); g.scale(s, s); if (s > 1.02) g.filter = `blur(${Math.min(20, (s - 1) * 8) * k}px)`; g.fillStyle = grad; T.out.forEach(o => { g.save(); g.translate(o.x, o.y - o.px * .35); base(o); g.restore() }); g.filter = 'none';
      }
      // Reflet qui repasse de temps en temps, une fois le texte posé.
      const r = t - Math.max(done, 1.9); if (r > 0 && e.anim !== 'neon') { const q = r % 5 / 1.3; if (q < 1) { const x = lerp(-T.w / 2 - 260, T.w / 2 + 260, eIO(q)), s = g.createLinearGradient(x - 130, -40, x + 130, 40); s.addColorStop(0, 'rgba(255,255,255,0)'); s.addColorStop(.5, 'rgba(255,255,255,.85)'); s.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = s; T.out.forEach(o => { g.font = font(e.font, o.px); g.fillText(o.c, o.x, o.y) }) } }
      g.restore();
    }

    // ---------- Texte animé ----------
    // 1. La phrase est analysée : un mot fort (l'année, l'heure, sinon le mot principal), le reste du titre autour, puis les lignes suivantes en sous-titre.
    // 2. Chaque modèle suit les mêmes règles : mot fort = le plus grand, en couleur 2 ; reste = couleur 1 ; sous-titre = petit, en dernier.
    // 3. Tout dépend du temps t : la sortie rejoue la même animation à l'envers.
    const lum = h => { const n = parseInt(h.slice(1), 16); return (.3 * (n >> 16) + .59 * (n >> 8 & 255) + .11 * (n & 255)) / 255 };
    const words = s => s.trim().replace(/\s+([!?:;»…])/g, '\u00a0$1').replace(/«\s+/g, '«\u00a0').split(/[ \t]+/).filter(Boolean); // « Bienvenue ! » reste d'un seul tenant
    const SMALL = /^(à|a|de|du|des|la|le|les|un|une|en|et|au|aux|ma|mon|mes|ta|ton|tes|sa|son|ses|nos|vos|notre|votre|ce|cette|pour|par|sur|dans|est|que|qui|the|of|to|in|and|is|for)$/i;
    // Coupe en lignes équilibrées, sans finir une ligne sur un petit mot.
    const chunk = (w, max) => { const s = w.join(' '); if (s.length <= max || w.length < 2) return s ? [s] : []; const aim = s.length / Math.ceil(s.length / max), o = []; let c = []; w.forEach((x, i) => { const l = c.join(' ').length; if (c.length && l + x.length + 1 > aim + 3 && !SMALL.test(c[c.length - 1])) { o.push(c.join(' ')); c = [] } c.push(x) }); o.push(c.join(' ')); return o };
    const lines = txt => { const L = txt.split('\n').map(s => s.trim()).filter(Boolean); if (L[1] && /^\d{2,4}\s*!?$/.test(L[1])) L.splice(0, 2, L[0] + ' ' + L[1]); return L };
    const keyOf = w => { let i = w.findIndex(x => /\d{4}/.test(x)); if (i < 0) i = w.findIndex(x => /\d/.test(x)); if (i >= 0) return i; if (w.length < 3) return w.length - 1; let b = 0; w.forEach((x, j) => { const n = y => SMALL.test(y) ? 0 : y.replace(/[^\p{L}]/gu, '').length; if (n(x) >= n(w[b])) b = j }); return b };
    function phrase(txt, key, caps) {
      if (caps) txt = txt.toLocaleUpperCase('fr'); const L = lines(txt); if (!L.length) return null; const w = words(L[0]); let i = Number.isInteger(key) && key < w.length ? key : keyOf(w), j = i + 1; while (i > 0 && SMALL.test(w[i - 1]) && !/^(est|que|qui|et|is|and)$/i.test(w[i - 1])) i--; // « à 10h », « du Christ » restent ensemble
      if (w.slice(0, i).join(' ').length < 4) i = 0; if (w.slice(j).join(' ').length < 4) j = w.length;
      const a = chunk(w.slice(0, i), 17), b = chunk(w.slice(j), 17); return { l: [...a, w.slice(i, j).join(' '), ...b], k: a.length, s: L.slice(1).flatMap(s => chunk(words(s), 34)).slice(0, 4) };
    }
    const R = (t, s, o = {}) => ({ t, s, in: 'let', d: 0, c: 1, ...o });
    // Titre : le mot fort s'élargit (fw) jusqu'à la largeur du reste. Sous-titre : toujours la même taille.
    const TT = (D, f = () => ({}), kf = f, s = .8) => D.l.map((t, i) => i === D.k ? R(t, 1, { c: 2, key: 1, fw: D.l.length > 1 ? 2.2 : 0, ...kf(i, t) }) : R(t, s, f(i, t)));
    const SS = (D, o = {}) => D.s.map((t, i) => R(t, .34, { in: 'up', d: 1.1 + i * .15, gap: i ? .2 : .42, sub: 1, ...o }));
    const duoL = D => D.wide && D.l.length === 2 && D.k === 1 && D.l.join(' ').length <= 17; // assez court pour tenir sur une ligne
    const FAM = { neuf: 'Titres animés (nouvelle vidéo)', simple: 'Simples', cadre: 'Cadres et étiquettes', trait: 'Avec des traits', plein: 'Contour qui se remplit', lum: 'Lumière et impact' };
    const STY = {
      // --- Nouvelle vidéo ---
      frappe: { n: 'Machine à écrire', f: 'neuf', cam: t => lerp(.8, 1, eIO((t - 1.5) / .5)), rows: D => { let n = 0; return [...TT(D, (i, t) => { const d = n * .045; n += t.length; return { in: 'flip', d } }), ...SS(D, { d: 1.3 })] } },
      echo: { n: 'Écho', f: 'neuf', rows: D => [...TT(D, i => ({ it: 1, in: 'word', d: .55 + i * .2 })), ...SS(D, { it: 1, d: 1.4 })], back: x => { const r = x.key, n = 5, z = Math.min(x.T.h * 1.45 / (n * 1.12 * r.th), x.w * 1.1 / r.w), H1 = r.th * z * 1.12; for (let i = 0; i < n; i++) { const p = x.t > .05 + i * .08 && x.t < 1 + i * .12 ? 1 : 0; if (p) x.txt(r, x.T.x + x.T.w / 2 - r.x - r.w / 2, x.T.y + x.T.h / 2 - r.y - r.h / 2 + (i - (n - 1) / 2) * H1, { a: .32, z: z * lerp(1.1, .92, cl(x.t / 1.4)), c: 1 }) } } },
      couleurs: { n: 'Couleurs décalées', f: 'neuf', rows: D => [...TT(D, i => ({ in: 'rgb', d: .05 + i * .22 })), ...SS(D)] },
      penche: { n: 'Étiquettes penchées', f: 'neuf', ctr: 1, cam: t => lerp(.82, 1, eIO((t - 1.2) / .6)), rows: D => [...TT(D, i => ({ box: 'sl', in: 'fade', rot: [-.045, .055, 0, -.03][i % 4], from: i % 2 ? 1 : -1, d: .1 + i * .22, gap: .3 })), ...SS(D)] },
      perspective: { n: 'Perspective', f: 'neuf', m: 14, sh: -.13, rows: D => [...TT(D, i => ({ in: 'chup', it: 1, d: .1 + i * .18, dx: i * .18 })), ...SS(D, { it: 1 })], back: x => x.r.filter(r => !r.sub).forEach((r, i) => { const q = x.a(.75 + i * .12, .7); x.txt(r, -r.w * .02, (r.y + r.h / 2 - x.T.y - x.T.h / 2) * .22 * q, { a: .24 * q, z: lerp(1.02, 1.24, q), c: 1 }) }) },
      flash: { n: 'Flash clair', f: 'neuf', panel: 1, rows: D => [...TT(D, i => ({ it: 1, in: 'word', d: .4 + i * .2 })), ...SS(D, { it: 1, d: 1.2 })], back: x => { if (x.dark) x.r.filter(r => !r.sub).forEach((r, i) => { const q = x.a(.4 + i * .2, .5); x.txt(r, 0, (r.y + r.h / 2 - x.T.y - x.T.h / 2) * .4 + (1 - q) * 40, { a: .2 * q, z: 1.5 }) }) } },
      annonce: { n: 'Annonce', f: 'neuf', ctr: 1, mx: 60, rows: D => [...TT(D, i => ({ in: 'chup', d: .05 + i * .2, lead: 1, gap: .3 }), i => ({ in: 'cfade', d: 1.15, fw: 0, s: 1.25 }), .5), ...SS(D, { d: 1.7 })], shift: (r, x) => r.lead ? (x.h / 2 - r.y - r.h / 2) * (1 - x.a(.9, .5)) * (x.r.filter(q => q.lead).length === 1 ? 1 : 0) : 0, deco: x => { const r = x.r.find(r => r.lead) || x.key, y = r.y + r.h / 2 + (r.lead ? STY.annonce.shift(r, x) : 0), q = x.a(.55, .5); x.ln(r.x - 26, y, r.x - 86, y, q, 6, 2); x.ln(r.x + r.w + 26, y, r.x + r.w + 86, y, q, 6, 2) } },
      glisse: { n: 'Bloc glissant', f: 'neuf', rows: D => { const s = duoL(D); return [...TT(D, i => ({ in: 'chup', d: .05 + i * .2 }), i => ({ box: 'sl', from: 2, in: 'rfade', d: .7, gap: .34, ...s ? { side: .3, fw: 0, s: .8 } : {} })), ...SS(D, { d: 1.5 })] } },
      redresse: { n: 'Redressé', f: 'neuf', sh: t => -.15 * (1 - eIO((t - .95) / .5)), m: 30, rows: D => [...TT(D, i => ({ in: 'up', d: .1 + i * .1, dx: i * .55 }), i => ({ in: 'up', d: .1 + i * .1, dx: i * .55 })), ...SS(D, { d: 1.3 })] },
      mots: { n: 'Mot à mot', f: 'neuf', rows: D => { let n = 0; return [...TT(D, (i, t) => { const d = .1 + n * .17; n += t.split(' ').length; return { it: 1, in: 'word', d, heat: 1, dx: i * .12 } }), ...SS(D, { it: 1, in: 'word', d: .2 + n * .17 })] } },
      resserre: { n: 'Resserré', f: 'neuf', ctr: 1, rows: D => [...TT(D, i => ({ in: 'track', d: .1 + Math.abs(i - D.k) * .2 })), ...SS(D)] },
      espace: { n: 'Grand espace', f: 'neuf', ctr: 1, rows: D => [...TT(D, i => ({ ls: .2, l: 1, in: 'word', d: .1 + i * .22, gap: .4 }), i => ({ ls: .2, l: 1, in: 'word', d: .1 + i * .22, gap: .4, fw: 1.6 })), ...SS(D, { ls: .12 })], back: x => x.r.filter(r => !r.sub).forEach((r, i) => { const q = cl((x.t - .15 - i * .2) / 1.4); if (q > 0 && q < 1) x.txt(r, (i % 2 ? -1 : 1) * (q - .5) * 90, (i - (x.r.length - 1) / 2) * r.h * 1.3, { a: .2 * Math.sin(Math.PI * q), z: 2.3, c: 1 }) }) },
      // --- Simples ---
      decale: { n: 'Décalé', f: 'simple', pr: 1.1, rows: D => [...TT(D, i => ({ l: 1, dx: i * .55, d: i * .2 }), i => ({ dx: i * .55, d: i * .2 })), ...SS(D, { dx: D.l.length * .55 })], deco: x => { const r = x.r[0]; for (let i = 0; i < 3; i++) x.poly([[r.x + r.w + 58 + i * 26, r.y + 4], [r.x + r.w + 38 + i * 26, r.y + r.h / 2], [r.x + r.w + 58 + i * 26, r.y + r.h - 4]], x.a(.7 + i * .12, .5), 4, 2, x.a(.7 + i * .12, .3)) } },
      croise: { n: 'Croisé', f: 'simple', rows: D => [...TT(D, i => ({ it: 1, in: i % 2 ? 'R' : 'L', d: i * .16 })), ...SS(D, { it: 1, in: 'fade' })] },
      mixte: { n: 'Fin et gras', f: 'simple', rows: D => [...TT(D, i => ({ l: 1, d: i * .2 }), i => ({ d: i * .2, ...duoL(D) ? { side: .3, fw: 0, s: .8 } : {} })), ...SS(D, { l: 1 })] },
      geant: { n: 'Géant', f: 'simple', rows: D => [...TT(D, i => ({ in: 'L', d: .3 + i * .1 }), () => ({ in: 'up', fw: 3.4, s: 1.2 }), .5), ...SS(D)] },
      contraste: { n: 'Petit et grand', f: 'simple', rows: D => [...TT(D, i => ({ in: 'type', d: .1 + i * .3 }), i => ({ in: 'up', d: .45, ...duoL(D) ? { side: .22, fw: 0, s: 1.25 } : {} }), .5), ...SS(D)] },
      cascade: { n: 'Escalier', f: 'simple', rows: D => [...TT(D, i => ({ in: 'up', d: i * .22, dx: i * .4 })), ...SS(D, { dx: D.l.length * .4 })] },
      // --- Cadres et étiquettes ---
      cartel: { n: 'Cartel', f: 'cadre', rows: D => [...TT(D, i => ({ in: i % 2 ? 'R' : 'L', d: i * .12 }), i => ({ in: 'fade', box: 'st', d: .55, gap: .34 })), ...SS(D)] },
      etiquette: { n: 'Étiquette', f: 'cadre', rows: D => [...TT(D, i => ({ d: i * .2 }), () => ({ box: 'f', in: 'fade', d: .6, gap: .34 })), ...SS(D)] },
      bandeaux: { n: 'Bandeaux', f: 'cadre', ml: 46, rows: D => [...TT(D, i => ({ box: 'ps', dx: i * .16, d: .2 + i * .22, gap: .16 }), i => ({ box: 'pf', dx: i * .16, d: .2 + i * .22, gap: .16 }), .62), ...SS(D, { dx: D.l.length * .16 })], deco: x => x.ln(-34, -10, -34 + x.h * .1, x.h + 10, x.a(0, .8), 6, 2) },
      cadre: { n: 'Cadre tournant', f: 'cadre', ctr: 1, m: 78, rows: D => [...TT(D, i => ({ in: 'fade', d: .55 + i * .15 })), ...SS(D)], back: x => { const q = x.a(.1, 1.2), s = lerp(1.3, 1, q), h = x.h / 2 + 62, w = x.w / 2 + 62; x.g.save(); x.g.translate(x.w / 2, x.h / 2); x.g.rotate((1 - q) * .9); x.g.scale(s, s); const P = [[-w, -h], [w, -h], [w, h], [-w, h]]; P.forEach((p, i) => { const z = P[(i + 1) % 4]; x.ln(p[0], p[1], z[0], z[1], x.a(.05 + i * .08, .8), 6, 2) }); x.g.restore() } },
      carre: { n: 'Dans le carré', f: 'cadre', m: 62, rows: D => [...TT(D, i => ({ in: 'type', d: 1.3 + i * .15 }), () => ({ ...D.l.length + D.s.length > 1 ? { move: .85 } : {} })), ...SS(D, { d: 1.6 })], back: x => { const p = 50, a = [[-p, -p], [x.w + p, -p], [x.w + p, x.h + p], [-p, x.h + p]]; a.forEach((q, i) => { const z = a[(i + 1) % 4]; x.ln(q[0], q[1], z[0], z[1], x.a(.95 + i * .12, .6), 6, 2) }) } },
      legende: { n: 'Légende', f: 'cadre', m: 36, rows: D => [...TT(D, i => ({ l: 1, in: 'type', d: .9 + i * .2, gap: .32 }), () => ({ box: 'st', d: .1, gap: .32 }), .6), ...SS(D)], deco: x => { const r = x.key, q = x.a(.5, .6), X = r.x + r.w + 26, Y = r.y - 30; x.g.save(); x.g.globalAlpha *= q; x.g.translate((1 - q) * 30, (q - 1) * 30); x.ln(X - 22, Y - 10, X + 10, Y + 22, 1, 6, 2); x.poly([[X + 10, Y - 6], [X + 10, Y + 22], [X - 18, Y + 22]], 1, 6, 2); x.g.restore() } },
      // --- Avec des traits ---
      filets: { n: 'Entre deux filets', f: 'trait', m: 26, rows: D => [...TT(D, i => ({ it: 1, d: i * .2, gap: .5 })), ...SS(D, { it: 1, gap: .55 })], deco: x => { const r = x.key; x.ln(0, r.y - 24, x.w, r.y - 24, x.a(.4, .9), 6, 2); x.ln(x.w, r.y + r.h + 24, 0, r.y + r.h + 24, x.a(.55, .9), 6, 2) } },
      filet2: { n: 'Haut et bas', f: 'trait', m: 38, rows: D => [...TT(D, i => ({ in: 'mid', d: .25 + i * .18 })), ...SS(D)], deco: x => { x.ln(0, -32, x.w, -32, x.a(.05, 1), 7, 2); x.ln(x.w, x.h + 32, 0, x.h + 32, x.a(.05, 1), 7, 2) } },
      tirets: { n: 'Tirets', f: 'trait', ctr: 1, mx: 116, rows: D => [...TT(D, i => ({ in: 'fade', d: .1 + i * .25 })), ...SS(D)], deco: x => x.r.filter(r => !r.sub).forEach((r, i) => { const q = x.a(.6 + i * .15, .6), y = r.y + r.h / 2; if (i % 2) x.ln(r.x - 26, y, r.x - 112, y, q, 7, 2); else x.ln(r.x + r.w + 26, y, r.x + r.w + 112, y, q, 7, 2) }) },
      lignes: { n: 'Lignes de côté', f: 'trait', ctr: 1, rows: D => [...TT(D, i => ({ in: 'up', d: .7 + i * .1, sd: 1, gap: .34 }), () => ({ in: 'mid', gap: .34, fw: 0, s: 1.3 }), .42), ...SS(D)], deco: x => { const q = x.a(.5, .9), L = Math.min(0, ...x.r.filter(r => r.sd).map(r => r.x - 80)), R1 = x.w - L; x.r.filter(r => r.sd).forEach(r => { const y = r.y + r.h / 2; x.ln(r.x - 22, y, L, y, q, 6, 2); x.ln(r.x + r.w + 22, y, R1, y, q, 6, 2) }) }, mx: 80 },
      equerre: { n: 'Équerre', f: 'trait', m: 34, rows: D => [...TT(D, i => ({ l: 1, d: i * .2, gap: .4 }), i => ({ d: i * .2, gap: .4 })), ...SS(D, { gap: .56 })], deco: x => { const r = x.key, e = r.x + r.w + 28, y1 = r.y + r.h + 24; x.ln(e, r.y + r.h * .3, e, y1, x.a(.6, .3), 6, 2); x.ln(e, y1, r.x - 28, y1, x.a(.8, .7), 6, 2); x.ln(r.x - 28, y1, r.x - 28, r.y + r.h * .3, x.a(1.35, .3), 6, 2) } },
      reflet: { n: 'Reflet', f: 'trait', rows: D => [...TT(D, i => ({ it: 1, d: i * .2 })), ...SS(D, { it: 1 })], deco: x => { const r = x.T, q = x.a(.1, 1.3), v = Math.sin(Math.PI * cl(q)) ** .6; x.ln(lerp(r.x - 60, r.x + r.w * .7, q), r.y - 28, lerp(r.x, r.x + r.w, q), r.y - 28, 1, 6, 2, 0, v); x.ln(lerp(r.x + r.w, r.x, q), r.y + r.h + 26, lerp(r.x + r.w, r.x + r.w * .28, q), r.y + r.h + 26, 1, 6, 2, 0, v) } },
      // --- Contour qui se remplit ---
      duo: { n: 'Plein et vide', f: 'plein', m: 18, rows: D => [...TT(D, i => ({ o: D.l.length > 1, d: i * .2 }), i => ({ in: 'fill', d: i * .2 })), ...SS(D, { gap: .56 })], deco: x => { const r = x.key; x.ln(r.x, r.y + r.h + 22, r.x + r.w, r.y + r.h + 22, x.a(.9, .7), 7, 2) } },
      vague: { n: 'Lignes répétées', f: 'plein', rows: D => [...TT(D, i => ({ it: 1, in: 'up', d: 1.5 + i * .1 }), () => ({ it: 1, in: 'fill' })), ...SS(D, { it: 1, d: 1.7 })], back: x => { const q = x.a(.5, .5) * (1 - x.a(1.3, .5)); if (q < .01) return; const r = x.key; for (let i = -3; i <= 3; i++) if (i) x.txt(r, (i % 2 ? 1 : -1) * (x.t - 1.1) * 34, i * r.h * 1.25, { o: 1, a: q * .55 * (1 - Math.abs(i) * .2) }) } },
      barre: { n: 'Barre qui balaie', f: 'plein', ml: 34, rows: D => [...TT(D, () => ({ in: 'sweep' })), ...SS(D, { d: 1.6 })], deco: x => { const q1 = x.a(.15, .7), q2 = x.a(.95, .8), X = lerp(lerp(-30, x.w + 24, q1), -30, q2); x.ln(X, -14, X, x.h + 14, x.a(0, .4), 7, 2, .5) } },
      empile: { n: 'Empilé', f: 'plein', ctr: 1, rows: D => [...TT(D, i => ({ in: 'fillv', d: i * .2 })), ...SS(D)] },
      bloc: { n: 'Bloc plein', f: 'plein', ctr: 1, rows: D => [...TT(D, i => ({ in: 'up', d: .9 + i * .12, gap: .34 }), () => ({ box: 'fb', in: 'fillv', gap: .34 })), ...SS(D, { d: 1.3 })] },
      fantomes: { n: 'Fantômes', f: 'plein', rows: D => [...TT(D, i => ({ in: 'fill', d: i * .2 })), ...SS(D)], back: x => x.r.filter(r => !r.sub).forEach((r, i) => { const q = cl((x.t - .3 - i * .16) / 1.5); if (q > 0 && q < 1) x.txt(r, (1 - eOut(q)) * r.w * .5, (1 - eOut(q)) * r.h * (.6 - i * .5), { a: .3 * Math.sin(Math.PI * q), z: lerp(1.9, 1, eOut(q)) }) }) }
    };
    const STY_IN = 2.9;
    function styleText(g, id, txt, e, t, A, key) {
      const D = phrase(txt, key, e.caps); if (!D) return; D.wide = (A.ratio || A.w / A.h) > (A.ax === undefined ? 2.4 : 3.6); const Y = STY[id], al = e.al || 0, rows = Y.rows(D), EM = 100;
      const F = (r, z = 1) => { g.font = (r.it ? 'italic ' : '') + font(e.font, r.s * EM * z, r.l); g.letterSpacing = (r.ls || 0) * r.s * EM * z + 'px' };
      const size = r => { F(r); const fs = r.s * EM, pad = r.box ? [r.box[0] === 'p' ? .42 : .3, .24] : [0, 0]; r.tw = g.measureText(r.t).width - (r.ls || 0) * fs + (r.it ? fs * .06 : 0); r.th = fs * .74; r.px = pad[0] * fs; r.py = pad[1] * fs; r.w = r.tw + r.px * 2; r.h = r.th + r.py * 2; r.up = r.box ? 0 : /[ÀÂÄÉÈÊËÎÏÔÖÙÛÜ]/.test(r.t) ? fs * .2 : 0; r.dn = r.box ? 0 : /[gjpqyçÇ,]/.test(r.t) ? fs * .15 : 0 };
      // Mesures.
      rows.forEach(size); const kr = rows.find(r => r.key), wide = Math.max(0, ...rows.filter(r => !r.key && !r.sub).map(r => r.w)); if (kr.fw && wide) { kr.s *= Math.max(1, Math.min(kr.fw, wide / kr.w)); size(kr) }
      const groups = []; for (const r of rows) {
        if (r.side && groups.length) { const G = groups[groups.length - 1]; r.gx = G.w + r.side * EM; G.i.push(r); G.w = r.gx + r.w; G.h = Math.max(G.h, r.h) } else { r.gx = 0; groups.push({ i: [r], w: r.w, h: r.h, up: r.up, dn: r.dn, dx: (r.dx || 0) * EM, gap: (r.gap ?? .28) * EM }) }
      }
      const w = Math.max(...groups.map(G => G.w + G.dx)), stag = groups.some(G => G.dx); let h = 0;
      groups.forEach((G, i) => { if (i) h += G.gap + G.up + groups[i - 1].dn; const x = al < 0 ? G.dx : al > 0 ? w - G.w - G.dx : stag ? G.dx : (w - G.w) / 2; G.i.forEach(r => { r.x = x + r.gx; const bp = Math.max(...G.i.map(q => q.py)); r.y = h + G.h - bp - r.th - r.py }); h += G.h });
      const SH = typeof Y.sh === 'function' ? Y.sh(t) : Y.sh || 0, mt = (Y.m || 0) + (Y.sh ? w * .07 : 0), ml = (Y.ml || 0) + (Y.mx || 0) + mt, mr = (Y.pr || 0) * EM + (Y.mx || 0) + mt, bw = w + ml + mr, bh = h + mt * 2, k = Math.min(A.w / bw, A.h / bh, A.w / 320) * e.size / 100, Z = Y.cam ? Y.cam(t) : 1;
      g.save(); g.translate(A.x + (A.ax ?? al) * (A.w - bw * k) / 2, A.y + (A.ay || 0) * (A.h - bh * k) / 2); g.scale(k * Z, k * Z); if (SH) g.transform(1, SH, 0, 1, 0, 0); g.translate(-bw / 2 + ml, -h / 2); g.textAlign = 'left'; g.lineJoin = 'round'; g.lineCap = 'butt';
      let dark = 0; const col = c => dark ? dark : c[0] === '#' ? c : c === 2 ? e.c2 : e.c1, a = (d, u) => eIO((t - d) / u);
      const x = {
        g, t, w, h, r: rows, a, al, key: kr, get dark() { return dark }, T: (q => { const x0 = Math.min(...q.map(r => r.x)), y0 = Math.min(...q.map(r => r.y)); return { x: x0, y: y0, w: Math.max(...q.map(r => r.x + r.w)) - x0, h: Math.max(...q.map(r => r.y + r.h)) - y0 } })(rows.filter(r => !r.sub)),
        ln(x1, y1, x2, y2, q, lw, c, from = 0, al = 1) { if (q <= .001 || al <= .01) return; g.save(); g.globalAlpha *= al; const s = from * (1 - q), z = s + q; g.beginPath(); g.moveTo(lerp(x1, x2, s), lerp(y1, y2, s)); g.lineTo(lerp(x1, x2, z), lerp(y1, y2, z)); g.strokeStyle = col(c); g.lineWidth = lw; g.lineCap = 'square'; g.stroke(); g.restore() },
        poly(P, q, lw, c, al = 1) { if (q <= .01) return; g.save(); g.globalAlpha *= al; g.beginPath(); P.forEach((p, i) => g[i ? 'lineTo' : 'moveTo'](p[0], p[1])); g.strokeStyle = col(c); g.lineWidth = lw; g.lineCap = 'square'; g.stroke(); g.restore() },
        txt(r, dx, dy, o) { g.save(); g.globalAlpha *= o.a ?? 1; g.translate(r.x + r.px + r.tw / 2 + dx + (o.sx || 0), r.y + r.py + r.th / 2 + dy); g.scale(o.z || 1, o.z || 1); F(r); if (o.o) { g.strokeStyle = col(o.c || r.c); g.lineWidth = 2.2; g.strokeText(r.t, -r.tw / 2, r.th / 2) } else { g.fillStyle = col(o.c || r.c); g.fillText(r.t, -r.tw / 2, r.th / 2) } g.restore() }
      };
      const paint = () => { if (Y.back) Y.back(x);
      rows.forEach(r => {
        const n = [...r.t].length, st = Math.min(.05, .75 / n), fs = r.s * EM; g.save(); F(r); if (Y.shift) g.translate(0, Y.shift(r, x)); if (r.rot) { const X = r.x + r.w / 2, V = r.y + r.h / 2; g.translate(X, V); g.rotate(r.rot); g.translate(-X, -V) } let ink = col(r.c); const q = a(r.d, .8);
        if (r.move) { const v = a(r.move, .8), z = lerp(1.55, 1, v); g.translate(lerp(w / 2, r.x + r.w / 2, v), lerp(h / 2, r.y + r.h / 2, v)); g.scale(z, z); g.translate(-r.x - r.w / 2, -r.y - r.h / 2) }
        if (r.box) {
          const c = col(r.bc || r.c), sk = r.box[0] === 'p' ? r.h * .16 : 0, q1 = a(r.d - .15, .45), q2 = a(r.d + .1, .75), bx = r.x + r.w / 2, hw = Math.max(1.5, r.w / 2 * q2), hh = r.h / 2 * q1, my = r.y + r.h / 2;
          if (r.box === 'fb') { const z = r.h * a(.7, .7); g.fillStyle = c; g.fillRect(r.x, r.y + r.h - z, r.w, z) }
          else if (r.box === 'sl') { const v = a(r.d, .55), far = r.from === 2 ? (1 - v) * (w * .5 + 90) : 0, W1 = r.from === 2 ? lerp(24, r.w, v) : r.w * v, x0 = r.from === -1 ? r.x : r.x + r.w - W1 + far; if (v > .005) { g.fillStyle = c; g.globalAlpha *= cl(v * 8); g.fillRect(x0, r.y, W1, r.h) } }
          else if (q1 > .01) { g.beginPath(); if (sk) { const X = r.x + r.w * q2; g.moveTo(r.x, r.y); g.lineTo(X, r.y); g.lineTo(X + sk, r.y + r.h); g.lineTo(r.x + sk, r.y + r.h); g.closePath(); g.save(); g.globalAlpha *= q1 } else { g.rect(bx - hw, my - hh, hw * 2, hh * 2); g.save() } if (r.box === 'pf' || r.box === 'f') { g.fillStyle = c; g.fill() } else { g.strokeStyle = c; g.lineWidth = 4; g.stroke() } g.restore() }
          if (r.box === 'pf' || r.box === 'f' || r.box === 'fb' || r.box === 'sl') ink = lum(c) > .5 ? '#0b0b10' : '#ffffff';
          if (sk) g.translate(sk / 2, 0);
        }
        const X = r.x + r.px, B = r.y + r.py + r.th, chars = [...r.t], px = i => g.measureText(chars.slice(0, i).join('')).width;
        if (r.sh) { g.shadowColor = 'rgba(0,0,0,.55)'; g.shadowBlur = 14 }
        g.fillStyle = ink; g.strokeStyle = ink; g.lineWidth = 2.4; const face = (s, xx, yy) => r.o ? g.strokeText(s, xx, yy) : g.fillText(s, xx, yy);
        const outl = (c = ink) => { g.strokeStyle = c; chars.forEach((c, i) => { const v = eOut((t - r.d - i * st) / .5); if (v > 0) { g.save(); g.globalAlpha *= v * .9; g.strokeText(c, X + px(i) + (1 - v) * .3 * fs, B); g.restore() } }) };
        const wipe = (x0, y0, ww, hh, f) => { if (ww <= 0 || hh <= 0) return; g.save(); g.beginPath(); g.rect(x0, y0, ww, hh); g.clip(); f(); g.restore() }, all = () => g.fillText(r.t, X, B), H0 = r.y + r.py - fs * .3, HH = r.th + fs * .62, P = fs * .12;
        if (r.in === 'let') chars.forEach((c, i) => { const v = eOut((t - r.d - i * st) / .6); if (v > 0) { g.save(); g.globalAlpha *= v; face(c, X + px(i) + (1 - v) * .45 * fs, B); g.restore() } });
        else if (r.in === 'type') { const m = Math.floor((t - r.d) / Math.min(.05, .9 / n)); if (m > 0) { if (r.hl) { const W1 = words(r.t), last = W1[W1.length - 1], from = r.t.length - last.length, v = a(r.d + 1, .5); if (v > 0) { g.save(); g.fillStyle = col(1); g.fillRect(X + px(from) - fs * .12, r.y - fs * .16, (r.tw - px(from) + fs * .24) * v, r.h + fs * .34); g.restore() } face(chars.slice(0, Math.min(m, from)).join(''), X, B); if (m > from) { if (v > .5) g.fillStyle = lum(col(1)) > .5 ? '#0b0b10' : '#ffffff'; face(chars.slice(from, m).join(''), X + px(from), B) } } else face(chars.slice(0, m).join(''), X, B); if (m < n) { g.fillStyle = ink; g.fillRect(X + px(m) + 3, B - r.th, fs * .07, r.th) } } }
        else if (r.in === 'flip') chars.forEach((ch, i) => { const v = t - r.d - i * .045; if (v > 0) { g.fillStyle = mix(col(2), ink, cl((v - .3) / .25)); g.fillText(ch, X + px(i), B) } });
        else if (r.in === 'chup' || r.in === 'cfade' || r.in === 'rfade') chars.forEach((ch, i) => { const j = r.in === 'rfade' ? n - 1 - i : i, v = eOut((t - r.d - (r.in === 'rfade' ? .35 : 0) - j * st) / .45); if (v <= 0) return; if (r.in === 'chup') wipe(X + px(i) - P, H0, g.measureText(ch).width + P * 2.4, HH, () => { g.globalAlpha *= cl(v * 2); face(ch, X + px(i), B + (1 - v) * r.th * 1.1) }); else { g.save(); g.globalAlpha *= v; face(ch, X + px(i), B); g.restore() } });
        else if (r.in === 'word') { let at = 0; r.t.split(' ').forEach((wd, i) => { const v = eOut((t - r.d - i * .16) / .5), x0 = X + g.measureText(r.t.slice(0, at)).width; at += wd.length + 1; if (v > 0) wipe(x0 - P, H0, g.measureText(wd).width + P * 3, HH, () => { if (r.heat && r.c === 2) g.fillStyle = mix(col(1), ink, cl((t - r.d - i * .16 - .4) / .35)); g.globalAlpha *= cl(v * 2); face(wd, x0, B + (1 - v) * r.th * 1.15) }) }) }
        else if (r.in === 'rgb') { const G = ['#2f6bff', '#35c759', '#ff3b3b', '#ffd23f'], O = [[-.22, -.2], [.2, .12], [-.1, .22], [.16, -.12]]; G.forEach((c, i) => { const v = (t - r.d - i * .07) / .62; if (v > 0 && v < 1) { const z = 1 - eIO(v), z0 = Math.min(fs, 110) * 1.4; g.save(); g.globalCompositeOperation = 'lighter'; g.globalAlpha *= .75 * (1 - v ** 3); g.fillStyle = c; g.fillText(r.t, X + O[i][0] * z * z0, B + O[i][1] * z * z0); g.restore() } }); const v = cl((t - r.d - .32) / .25); if (v > 0) { g.globalAlpha *= v; face(r.t, X, B) } }
        else if (r.in === 'track') { const v = eOut((t - r.d) / 1.1), mid = X + r.tw / 2, put = (z, al, sp) => { g.save(); g.globalAlpha *= al; chars.forEach((ch, i) => { const c0 = X + px(i) + g.measureText(ch).width / 2 - mid; g.save(); g.translate(mid + c0 * sp, B - r.th / 2); g.scale(z, z); g.fillText(ch, -g.measureText(ch).width / 2, r.th / 2); g.restore() }); g.restore() }; if (v > 0) { const gh = 1 - a(r.d + .55, .8); if (gh > .01) put(1.35, .3 * gh * cl(v * 3), lerp(1.6, 1.35, v)); put(lerp(.7, 1, v), cl(v * 2.5), lerp(1.35, 1, v)) } }
        else if (r.in === 'up') wipe(X - P, H0, r.tw + P * 2, HH, () => { g.translate(0, (1 - q) * HH); g.globalAlpha *= cl(q * 3); face(r.t, X, B) });
        else if (r.in === 'mid') wipe(r.x + r.w / 2 - (r.w / 2 + P) * q, H0, (r.w + P * 2) * q, HH, () => face(r.t, X, B));
        else if (r.in === 'L' || r.in === 'R') { const s = r.in === 'L' ? -1 : 1, v = eOut((t - r.d) / 1); wipe(-ml - 60, H0, w + ml + mr + 120, HH, () => { g.globalAlpha *= cl(v * 2); face(r.t, X + s * (1 - v) * (w * .7 + 80), B) }) }
        else if (r.in === 'fade') { const v = a(r.d + (r.box === 'sl' ? .35 : 0), r.box === 'sl' ? .4 : .7); g.globalAlpha *= v; face(r.t, X, B + (1 - v) * fs * .18) }
        else if (r.in === 'fill') { const v = a(r.d + .55, .8); if (v < 1) outl(); wipe(X - P, H0, (r.tw + P * 2) * v, HH, all) }
        else if (r.in === 'fillv') { const v = r.box === 'fb' ? a(.7, .7) : a(r.d + .6, .8); if (v < 1) outl(r.box === 'fb' ? col(r.c) : ink); wipe(X - P, H0 + HH * (1 - v), r.tw + P * 2, HH * v, all) }
        else if (r.in === 'sweep') { const e1 = lerp(-30, w + 24, a(.15, .7)), e2 = lerp(w + 24, -30, a(.95, .8)); if (t < .95) wipe(-40, H0, e1 + 40, HH, () => g.strokeText(r.t, X, B)); else { wipe(-40, H0, e2 + 40, HH, () => g.strokeText(r.t, X, B)); wipe(e2, H0, w + 90 - e2, HH, all) } }
        g.restore();
      });
      if (Y.deco) Y.deco(x) };
      if (Y.panel) {
        // Un panneau clair traverse la zone : la phrase y est sombre, puis reprend ses couleurs quand il s'en va.
        const M1 = g.getTransform(), full = A.w > W * .7, X0 = full ? 0 : A.x - A.w / 2 - 20, X1 = full ? W : A.x + A.w / 2 + 20, Y0 = full ? 0 : A.y - A.h / 2 - 20, Y1 = full ? H : A.y + A.h / 2 + 20, sk = (Y1 - Y0) * .16, at = q => lerp(X0 - sk, X1 + sk, q), f = at(a(0, .5)), b = at(a(1.6, .55));
        g.restore(); const poly = rule => { g.beginPath(); if (rule) g.rect(-W, -H, W * 3, H * 3); g.moveTo(b + sk, Y0); g.lineTo(f + sk, Y0); g.lineTo(f - sk, Y1); g.lineTo(b - sk, Y1); g.closePath() };
        const run = () => { g.setTransform(M1); g.textAlign = 'left'; g.lineJoin = 'round'; paint() };
        if (f - b > 1) { g.save(); poly(); if (full) { g.clip(); g.fillStyle = e.c1; g.fillRect(0, 0, W, H) } else { g.fillStyle = e.c1; g.fill(); g.clip() } dark = lum(e.c1) > .5 ? '#0b0b10' : '#ffffff'; run(); dark = 0; g.restore() }
        g.save(); if (f - b > 1) { poly(1); g.clip('evenodd') } run(); g.restore();
      } else { paint(); g.restore() }
    }
    // ---------- Décorations de fête ----------
    // Z = zone de la fête. Autour du minuteur : tout naît près de lui et s'éteint de lui-même (z.f), sans bord net.
    const FEST = ['#ff3b5c', '#ffc42e', '#2ec4ff', '#4be38a', '#ff7ad9', '#ffffff'], GOLD = ['#ffe7a3', '#ffc64a', '#ff9f2e', '#fff6dc'];
    const PARTY = {
      Feu: { flammes: 'Flammes', cercle: 'Contour de feu', gerbes: 'Gerbes d’étincelles', braises: 'Braises', feux: 'Feux d’artifice' },
      Guirlandes: { guirlande: 'Guirlande lumineuse', fanions: 'Fanions', cadre: 'Ampoules autour' },
      'Dans l’air': { fils: 'Serpentins, confettis', ballons: 'Ballons', lanternes: 'Lanternes', pluie: 'Pluie dorée' }
    };
    const sprites = {}; function glow(col) { if (sprites[col]) return sprites[col]; const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), k = g.createRadialGradient(32, 32, 0, 32, 32, 32); k.addColorStop(0, rgba(col, 1)); k.addColorStop(.35, rgba(col, .45)); k.addColorStop(1, rgba(col, 0)); g.fillStyle = k; g.fillRect(0, 0, 64, 64); return sprites[col] = c }
    const dot = (g, col, x, y, r, a) => { if (a < .004 || r < .3) return; g.globalAlpha = a; g.drawImage(glow(col), x - r, y - r, r * 2, r * 2) };
    const sm = t => (t = cl(t)) * t * (3 - 2 * t);
    function zone(B, full, amp) {
      if (full) return { full, l: 0, t: 0, w: W, h: H, r: W, b: H, cx: W / 2, cy: H / 2, u: 1, B, f: () => 1 };
      const k = amp / 100, w = (B.full.w * 1.55 + 190) * k, h = (B.full.h * 1.5 + 210) * k, u = cl(Math.min(w / 1500, h / 820), .26, 1), cx = B.full.x, cy = B.full.y;
      return { full: false, l: cx - w / 2, r: cx + w / 2, t: cy - h / 2, b: cy + h / 2, w, h, cx, cy, u, B, f: (x, y) => 1 - sm((Math.hypot((x - cx) / (w * .62), (y - cy) / (h * .68)) - .62) / .38) };
    }
    // Point p (0 à 1) du contour du minuteur, avec la direction vers l'extérieur.
    function outline(B, p, m) {
      if (B.round) { const a = p * TAU - Math.PI / 2, r = B.w / 2 * .88 + m; return [B.x + Math.cos(a) * r, B.y + Math.sin(a) * r, Math.cos(a), Math.sin(a)] }
      B = B.full; const w = B.w + m * 2, h = B.h + m * 2, L = 2 * (w + h); let d = p * L; const x = B.x - w / 2, y = B.y - h / 2;
      if (d < w) return [x + d, y, 0, -1]; if ((d -= w) < h) return [x + w, y + d, 1, 0]; if ((d -= h) < w) return [x + w - d, y + h, 0, 1]; return [x, y + h - (d - w), -1, 0];
    }
    const FIRE = f => f < .28 ? '#ffe9a0' : f < .6 ? '#ff9a26' : '#e8361b';
    function partyBack(g, on, t, al, cols, q, Z) {
      const u = Z.u, start = eIO(t / .9); g.save(); g.globalCompositeOperation = 'lighter'; g.lineCap = 'round';
      if (on.flammes) {
        const J = Z.full ? 7 : 11, n = Math.round((Z.full ? 46 : 24) * q), room = cl(Z.B.h * .3, 60, 130), base = Z.full ? H + 20 : Math.min(H + 10, Z.B.y + Z.B.h / 2 + room), span = Z.full ? W : Z.B.w * (Z.B.round ? .95 : 1.12), l = Z.cx - span / 2;
        for (let j = 0; j < J; j++) {
          const x = l + span * (j + .5) / J, c = (t + Math.abs(j - (J - 1) / 2) * .16) % 2.6, env = Z.full ? eOut(c / .3) * (1 - eIO((c - 1.25) / .8)) : start * (.72 + .28 * Math.sin(t * 2.3 + j * 1.9)); if (env < .02) continue;
          const tap = Z.full ? 1 : .35 + .65 * Math.sin(Math.PI * (j + .5) / J), hgt = (Z.full ? 430 + 150 * hash(j, 2) : room * 1.5 + Z.B.h * .32 + 50 * hash(j, 2)) * env * tap, rr = Z.full ? 92 : cl(span / J * 1.05, 26, 92);
          for (let i = 0; i < n; i++) { const f = (t * 1.5 + i / n + hash(i, j)) % 1, sx = (Math.sin(f * 7 + i * 1.7 + t * 5) * 34 * f + (hash(i, 5) - .5) * 40 * (1 - f)) * (Z.full ? 1 : rr / 60); dot(g, FIRE(f), x + sx, base - f * hgt, (1 - f * .75) * rr * (Z.full ? 1 : Math.min(1, .5 + f * 2.4)) * (.5 + env / 2), al * env * (1 - f) * Math.min(1, f * 9) * (Z.full ? .5 : .36)) }
          dot(g, '#ff7a1e', x, base, rr * 3.4 * env * tap, al * (Z.full ? .2 : .1) * env);
        }
      }
      if (on.cercle) {
        const per = Z.B.round ? Z.B.w * 3 : 2 * (Z.B.w + Z.B.h), s = cl(Math.min(Z.B.w, Z.B.h) / 260, .62, 1.6) * (Z.B.round ? .8 : 1), n = Math.round(cl(per / (13 * s + 4), 60, 200) * (.5 + q / 2)), sweep = eIO(t / 1.4);
        for (let i = 0; i < n; i++) { const p = i / n; if (Math.abs(p - .5) < .5 - sweep / 2 - .001) continue; const [x, y, nx, ny] = outline(Z.B, p, 16 * s), lick = .6 + .4 * Math.sin(t * 3.1 + i * .9) + .35 * Math.sin(t * 5.3 + i * 2.3); for (let j = 0; j < 5; j++) { const f = (t * 1.25 + j / 5 + hash(i, 3)) % 1, d = f * 74 * s * lick; dot(g, FIRE(f), x + nx * d * .75 + Math.sin(t * 6 + i + f * 5) * 9 * s * f, y + ny * d * .55 - f * 62 * s * lick, (1 - f * .7) * 27 * s, al * (1 - f) * Math.min(1, f * 6) * .5) } }
      }
      if (on.gerbes) {
        const s = Z.full ? 1 : cl(u * 1.6, .62, 1), y0 = Z.full ? H + 6 : Math.min(H, Z.B.y + Z.B.h / 2 + 24 * u), P = Z.full ? [.1, .3, .7, .9].map(v => W * v) : [Z.B.x - Z.B.w / 2 - 70 * s, Z.B.x + Z.B.w / 2 + 70 * s], n = Math.round(80 * q);
        P.forEach((x0, j) => { const pw = start * (.8 + .2 * Math.sin(t * 2.1 + j)); for (let i = 0; i < n; i++) { const f = (t * .95 + i / n + hash(i, j) * .3) % 1, id = i + j * 200, an = -Math.PI / 2 + (hash(id, 1) - .5) * .6, sp = (720 + 420 * hash(id, 2)) * s * pw, at = z => { const e = z * 1.15; return [x0 + Math.cos(an) * sp * e * .8, y0 + Math.sin(an) * sp * e * .8 + 560 * s * e * e * .8] }, A = at(f), B = at(Math.max(0, f - .055)); g.globalAlpha = al * (1 - f) ** 1.2; g.strokeStyle = GOLD[id % 4]; g.lineWidth = 3.4 * s + .5; g.beginPath(); g.moveTo(B[0], B[1]); g.lineTo(A[0], A[1]); g.stroke(); if (f > .55 && hash(id, Math.floor(t * 20)) > .7) dot(g, '#fff6dc', A[0], A[1], 13 * s, al * (1 - f)) } dot(g, '#ffd27a', x0, y0, 120 * s * pw, al * .8); dot(g, '#ffffff', x0, y0, 36 * s, al * pw) });
      }
      if (on.braises) { const n = Math.round((Z.full ? 90 : 56) * (.5 + q / 2)); for (let i = 0; i < n; i++) { const T0 = 3 + 3 * hash(i, 1), f = (t / T0 + hash(i, 2)) % 1, x = Z.l + Z.w * (.06 + .88 * hash(i, 3)) + Math.sin(t * 1.4 + i) * 34 * u, y = Z.b - f * Z.h * (Z.full ? 1.05 : .95); dot(g, i % 3 ? '#ff8a2a' : '#ffd27a', x, y, (9 + 10 * hash(i, 4)) * (.5 + u / 2), al * start * Math.sin(Math.PI * f) * (.55 + .45 * Math.sin(t * 9 + i * 3)) * Z.f(x, y)) } }
      if (on.feux) {
        const every = Z.full ? .5 : .62, s = Z.full ? 1 : cl(u * .95, .28, 1);
        for (let n = Math.max(0, Math.floor((t - 2.9) / every)); n <= t / every; n++) {
          const a = t - n * every; if (a < 0) continue; let x, y; if (Z.full) { x = W * (.1 + .8 * hash(n, 1)); y = H * (.14 + .34 * hash(n, 2)) } else { const an = Math.PI * (1.02 + .96 * ((n * .382 + hash(n, 1) * .2) % 1)); x = Z.cx + Math.cos(an) * Z.w * .36; y = Z.cy + Math.sin(an) * Z.h * .36 }
          const col = cols[n % cols.length], c2 = cols[(n + 2) % cols.length], up = .75, from = Z.full ? H : Math.min(H, Z.cy + Z.h * .3);
          if (a < up) { const v = eOut(a / up * .9), yy = lerp(from, y, v), al0 = Z.full ? 1 : cl(a / .25); for (let i = 0; i < 6; i++) dot(g, '#ffe2a8', x + Math.sin(a * 20 + i) * 2, yy + i * 16 * s, (15 - i * 2) * (.4 + s * .6), al * al0 * (1 - i / 6)); continue }
          const b = a - up, life = 2, f = b / life; if (f > 1) continue; if (b < .16) dot(g, '#ffffff', x, y, (260 * (1 - b / .16) + 60) * s, al * .8);
          const N = Math.round((Z.full ? 110 : 76) * q), P = (v, i) => { const an = i / N * TAU + hash(i, n) * .1, z = (i % 2 ? 250 + 110 * hash(i, 9) : 60 + 210 * hash(i, 9)) * (1 - Math.exp(-v * 3)) * (.8 + .5 * hash(n, 4)) * s; return [x + Math.cos(an) * z, y + Math.sin(an) * z + 95 * v * v * s] };
          for (let z = 0; z < 2; z++) { g.beginPath(); for (let i = z; i < N; i += 2) { const A = P(b, i), B = P(Math.max(0, b - .3), i); g.moveTo(A[0], A[1]); g.lineTo(B[0], B[1]) } g.strokeStyle = z ? c2 : col; g.globalAlpha = al * (1 - f) ** 1.3; g.lineWidth = (5 * (1 - f) + 1.5) * (.35 + s * .65); g.stroke(); g.globalAlpha *= .25; g.lineWidth = 16 * s; g.stroke() }
          if (f > .45) for (let i = 0; i < N; i += 2) if (hash(i, Math.floor(t * 16)) > .6) { const A = P(b, i); dot(g, '#ffffff', A[0], A[1], 11 * (.4 + s * .6), al * (1 - f)) }
        }
      }
      if (on.pluie) { const n = Math.round((Z.full ? 90 : 46) * (.5 + q / 2)); for (let i = 0; i < n; i++) { const f = (t / (2.2 + 1.6 * hash(i, 1)) + hash(i, 2)) % 1, x = Z.l + Z.w * (Z.full ? hash(i, 3) : .08 + .84 * hash(i, 3)), y = Z.t + Z.h * f * (Z.full ? 1.05 : 1), L = (70 + 90 * hash(i, 4)) * u, a = al * start * Z.f(x, y) * (Z.full ? Math.min(1, f * 6) * (1 - eIn(f)) : Math.sin(Math.PI * f)); if (a < .01) continue; const k = g.createLinearGradient(0, y - L, 0, y); k.addColorStop(0, 'rgba(255,190,70,0)'); k.addColorStop(1, 'rgba(255,214,120,.85)'); g.globalAlpha = a; g.strokeStyle = k; g.lineWidth = 2 + 2 * u; g.beginPath(); g.moveTo(x, y - L); g.lineTo(x, y); g.stroke(); dot(g, '#fff1c4', x, y, (9 + 9 * Math.abs(Math.sin(t * 7 + i))) * (.5 + u / 2), a) } }
      g.globalCompositeOperation = 'source-over';
      if (on.lanternes) { const n = Z.full ? 13 : 8, s = Z.full ? 1 : cl(u * 1.15, .4, 1); for (let i = 0; i < n; i++) { const T0 = 9 + 4 * hash(i, 1), raw = t / T0 + (Z.full ? hash(i, 2) * .7 - .15 : i / n * .8), f = ((raw % 1) + 1) % 1, z = (.6 + .6 * hash(i, 5)) * s, x = Z.l + Z.w * ((i + .5) / n * .9 + .05) + Math.sin(t * .7 + i * 2) * 26 * u, y = lerp(Z.b + (Z.full ? 90 : 0), Z.t - (Z.full ? 90 : 0), f), a = al * start * (Z.full ? 1 : Math.sin(Math.PI * f) ** .8 * Z.f(x, y)); if (a < .01) continue; g.save(); g.globalCompositeOperation = 'lighter'; dot(g, '#ff9a3c', x, y, 125 * z, a * .5); g.restore(); g.globalAlpha = a; g.save(); g.translate(x, y); g.rotate(Math.sin(t * .8 + i) * .08); g.scale(z, z); const k = g.createLinearGradient(0, -46, 0, 40); k.addColorStop(0, '#e2572b'); k.addColorStop(.6, '#ffae4d'); k.addColorStop(1, '#fff0b8'); g.fillStyle = k; g.beginPath(); g.moveTo(-26, 36); g.bezierCurveTo(-44, -10, -36, -48, 0, -48); g.bezierCurveTo(36, -48, 44, -10, 26, 36); g.closePath(); g.fill(); g.fillStyle = '#7c2d12'; g.fillRect(-26, 34, 52, 5); g.restore() } }
      if (on.ballons) { const n = Z.full ? 15 : 9, s = Z.full ? 1 : cl(u * 1.15, .4, 1); for (let i = 0; i < n; i++) { const T0 = 6.5 + 3 * hash(i, 1), c = t / T0 - (Z.full ? hash(i, 2) * .9 : i / n * .5); if (c < 0) continue; const f = c % 1, z = (.75 + .5 * hash(i, 5)) * s, x = Z.l + Z.w * (((i * 7) % n + .5) / n * .92 + .04) + Math.sin(t * .9 + i * 1.7) * 30 * u, y = lerp(Z.b + (Z.full ? 160 : -10), Z.t - (Z.full ? 260 : -10), f), a = al * (Z.full ? 1 : sm(f / .22) * sm((1 - f) / .3) * Z.f(x, y)); if (a < .01) continue; const col = cols[i % cols.length]; g.globalAlpha = a; g.save(); g.translate(x, y); g.rotate(Math.sin(t * .9 + i) * .09); g.scale(z, z); g.strokeStyle = 'rgba(255,255,255,.5)'; g.lineWidth = 2; g.beginPath(); g.moveTo(0, 62); g.bezierCurveTo(-12, 95, 14, 118, Math.sin(t * 2 + i) * 9, 156); g.stroke(); g.fillStyle = col; g.beginPath(); g.moveTo(0, 58); g.bezierCurveTo(-32, 42, -50, 14, -50, -14); g.bezierCurveTo(-50, -48, -26, -64, 0, -64); g.bezierCurveTo(26, -64, 50, -48, 50, -14); g.bezierCurveTo(50, 14, 32, 42, 0, 58); g.fill(); g.beginPath(); g.moveTo(-7, 66); g.lineTo(7, 66); g.lineTo(0, 55); g.fill(); const k = g.createRadialGradient(-18, -32, 2, -6, -10, 66); k.addColorStop(0, 'rgba(255,255,255,.75)'); k.addColorStop(.25, 'rgba(255,255,255,.12)'); k.addColorStop(1, 'rgba(0,0,0,.28)'); g.fillStyle = k; g.beginPath(); g.ellipse(0, -5, 50, 60, 0, 0, TAU); g.fill(); g.restore() } }
      g.restore(); g.save(); g.globalAlpha = 1;
      if (on.fanions) rope(g, t, al, cols, Z, true); if (on.guirlande) rope(g, t, al, cols, Z, false);
      if (on.cadre) { const s = cl(Math.min(Z.B.w, Z.B.h) / 330, .55, 1.3), per = Z.B.round ? Math.PI * Z.B.w : 2 * (Z.B.full.w + Z.B.full.h), n = 3 * Math.round(per / (54 * s) / 3), show = eIO(t / 1.2) * n; for (let i = 0; i < n && i < show; i++) { const [x, y] = outline(Z.B, i / n, 34 * s), lit = ((Math.floor(t * 3.5) + i) % 3) === 0 ? 1 : .32, c = cols[i % cols.length]; g.save(); g.globalCompositeOperation = 'lighter'; dot(g, c, x, y, 52 * s * (.6 + lit * .4), al * lit * .75); g.restore(); g.globalAlpha = al; g.fillStyle = c; g.beginPath(); g.arc(x, y, 9.5 * s, 0, TAU); g.fill(); g.fillStyle = `rgba(255,255,255,${lit * .85})`; g.beginPath(); g.arc(x, y, 5.5 * s, 0, TAU); g.fill() } }
      g.restore();
    }
    // Guirlande d'ampoules ou de fanions. Autour du minuteur, elle est accrochée à deux petits clous au-dessus de lui.
    function rope(g, t, al, cols, Z, flags) {
      g.save(); g.globalAlpha = al; const s = Z.full ? 1 : cl(Z.u * 1.2, .42, 1), grow = eIO(t / 1.2), F = Z.B.full, top = Math.max(12, F.y - F.h / 2 - 118 * s), hw = F.w / 2 + 70 * s;
      if (Z.full) g.translate(0, -330 * (1 - eBack(t / 1.3)) - 330 * (1 - al));
      const L = Z.full ? (flags ? [[5, 22, 95, 0, 0, W]] : [[4, 40, 118, 0, 0, W], [3, 8, 205, 1, 0, W]]) : flags ? [[1, top - 8 * s, 62 * s, 0, F.x - hw, hw * 2]] : [[2, top, 58 * s, 0, F.x - hw, hw * 2]];
      L.forEach(([n, y0, sag, r, x0, len]) => {
        const w = len / n, Y = f => y0 + sag * 4 * f * (1 - f), sw = Math.sin(t * 1.3 + r) * 7 * s, at = (j, f) => { const X = x0 + (j + f) * w + sw * 4 * f * (1 - f); return Z.full ? X : lerp(F.x, X, grow) }; g.beginPath();
        for (let j = 0; j < n; j++) for (let i = 0; i <= 24; i++) g[i || j ? 'lineTo' : 'moveTo'](at(j, i / 24), Y(i / 24));
        g.lineJoin = 'round'; g.strokeStyle = '#0c0c10'; g.lineWidth = 7 * s; g.stroke(); g.strokeStyle = flags ? '#d9d4c8' : '#4a4c58'; g.lineWidth = 3 * s; g.stroke();
        if (!Z.full) for (let j = 0; j <= n; j++) { g.fillStyle = '#c9ccd6'; g.beginPath(); g.arc(at(j, 0), y0, 6 * s, 0, TAU); g.fill() }
        const m = Z.full ? 10 : Math.max(5, Math.round(w / (52 * s)));
        for (let j = 0; j < n; j++) for (let i = flags ? 0 : 1; i < m; i++) {
          const id = j * m + i, c = cols[id % cols.length];
          if (flags) { const f0 = (i + .12) / m, f1 = (i + .88) / m, A = [at(j, f0), Y(f0)], B = [at(j, f1), Y(f1)], fl = Math.sin(t * 2.4 + id * .8) * 7 * s, C = [(A[0] + B[0]) / 2 + fl, (A[1] + B[1]) / 2 + (Z.full ? 92 : Math.min(74 * s, Math.abs(B[0] - A[0]) * 1.35))]; g.beginPath(); g.moveTo(...A); g.lineTo(...B); g.lineTo(...C); g.closePath(); g.fillStyle = c; g.fill(); const k = g.createLinearGradient(A[0], 0, B[0] + 1, 0); k.addColorStop(0, 'rgba(0,0,0,.22)'); k.addColorStop(.5 + fl / 30, 'rgba(255,255,255,.18)'); k.addColorStop(1, 'rgba(0,0,0,.2)'); g.fillStyle = k; g.fill(); continue }
          const f = i / m, x = at(j, f), y = Y(f) + 20 * s, tw = .55 + .45 * Math.sin(t * 3.2 + id * 2.1); g.fillStyle = '#33353f'; g.fillRect(x - 5 * s, y - 20 * s, 10 * s, 13 * s); g.save(); g.globalCompositeOperation = 'lighter'; dot(g, c, x, y + 4 * s, 64 * s, al * .55 * tw); g.restore(); g.fillStyle = c; g.beginPath(); g.ellipse(x, y + 5 * s, 10 * s, 14 * s, 0, 0, TAU); g.fill(); g.fillStyle = `rgba(255,255,255,${.75 * tw})`; g.beginPath(); g.ellipse(x - 2 * s, y + 2 * s, 5 * s, 8 * s, 0, 0, TAU); g.fill();
        }
      }); g.restore();
    }
    // Devant = false : serpentins et confettis derrière le minuteur ; true : quelques confettis devant.
    function paper(g, on, t, al, cols, q, front, Z) {
      if (!on.fils) return; g.save(); const u = Z.full ? 1 : cl(Z.u, .3, 1), every = 2.3, life = Z.full ? 6.2 : 4.4; g.lineCap = 'round'; g.lineJoin = 'round';
      const X0 = L => Z.full ? (L ? -20 : W + 20) : Z.B.x + (L ? -1 : 1) * (Z.B.w / 2 + 46 * u), Y0 = Z.full ? H * .93 : Math.min(H, Z.B.y + Z.B.h / 2 + 40 * u), aim = Z.full ? 1 : .34;
      const pos = (v, x, y, vx, vy, kd, vt) => { const e = (1 - Math.exp(-kd * v)) / kd; return [x + vx * e, y + vy * e + vt * (v - e)] };
      for (let n = Math.max(0, Math.floor((t - life) / every)); n <= t / every; n++) {
        const a = t - n * every; if (a < 0 || a > life) continue; const fade = al * (1 - eIn((a - life + 1.6) / 1.6)), N = Math.round((Z.full ? 84 : 64) * q), S = Math.round((Z.full ? 14 : 9) * Math.max(.6, q)), ps = Z.full ? 1 : .45 + u * .5;
        for (let i = 0; i < N; i++) { if ((i % 6 === 0) !== front) continue; const L = hash(i, 8) > .5 ? 1 : 0, id = n * 997 + i, sp = (1500 + 2100 * hash(id, 1)) * u, an = -(Z.full ? .95 + .5 * hash(id, 2) : 1.02 + .72 * hash(id, 2)), vx = Math.cos(an) * sp * (L ? 1 : -1), P = pos(a, X0(L), Y0, vx, Math.sin(an) * sp, 1.7, (330 + 90 * hash(id, 3)) * u), x = P[0] + Math.sin(a * 3 + id) * 26 * u, o = fade * Z.f(x, P[1]); if (o < .01) continue; g.save(); g.translate(x, P[1]); g.rotate(a * (hash(id, 4) * 8 - 4) + id); g.scale(1, Math.cos(a * (5 + hash(id, 5) * 6) + id)); g.globalAlpha = o; g.fillStyle = cols[id % cols.length]; const z = (13 + 9 * hash(id, 6)) * ps; id % 5 ? g.fillRect(-z, -z * .45, z * 2, z * .9) : (g.beginPath(), g.arc(0, 0, z * .7, 0, TAU), g.fill()); g.restore() }
        for (let i = 0; i < S && !front; i++) { const L = i % 2, id = n * 613 + i + 50, sp = (1900 + 1500 * hash(id, 1)) * u, an = -(Z.full ? .8 + .55 * hash(id, 2) : 1 + .7 * hash(id, 2)), vx = Math.cos(an) * sp * (L ? 1 : -1), vy = Math.sin(an) * sp, pts = []; for (let j = 0; j <= 30; j++) { const v = a - j * .021; if (v < 0) break; const p = pos(v, X0(L), Y0, vx, vy, 1.5, 240 * u), w = j * .42 - a * 4 + id; pts.push([p[0] + Math.cos(w) * lerp(8, 34, cl(a)) * (.35 + j / 30) * ps, p[1] - j * 11 * cl(a * .8) * ps]) } if (pts.length < 2) continue; const e = pts[pts.length - 1], o = fade * Math.min(Z.f(...pts[0]), Z.f(...e)); if (o < .01) continue; g.globalAlpha = o; const col = cols[id % cols.length]; for (const [w, c, d] of [[13, col, 0], [4, 'rgba(255,255,255,.4)', -3]]) { g.beginPath(); pts.forEach((p, j) => g[j ? 'lineTo' : 'moveTo'](p[0] + d * ps, p[1] + d * ps)); g.strokeStyle = c; g.lineWidth = w * ps; g.stroke() } }
      } g.restore();
    }
    // ---------- Une image d'un écran ----------
    const mix = (a, b, t) => { const p = h => { const n = parseInt(h.slice(1), 16); return [n >> 16, n >> 8 & 255, n & 255] }, A = p(a), B = p(b); return '#' + A.map((v, i) => Math.round(lerp(v, B[i], t)).toString(16).padStart(2, '0')).join('') };
    function labelBox(g, lab, txt, m, k) { if (!txt.trim()) return { h: 0, w: 0 }; const px = 62 * lab.size / 100 * cl(k, .42, 1.1); g.font = font(m.font, px); return { px, w: g.measureText(txt).width, h: px * 1.35 } }
    function place(g, m, M0, st, d) {
      let k = M0.k * m.size / 100, [w, h] = M0.box(g, m, st); k *= Math.min(1, (W - M) / (w * k), (H - M) / (h * k)); let L = d.lab.on ? labelBox(g, d.lab, st.label || '', m, m.size / 100) : { h: 0, w: 0 };
      if (h * k + L.h > H - M) k *= (H - M - L.h) / (h * k); const tw = w * k, th = h * k; if (L.w > W - M * 2) { const z = (W - M * 2) / L.w; L = { px: L.px * z, w: L.w * z, h: L.h * z } } w = Math.max(tw, L.w); h = th + L.h;
      const [v, z] = m.pos.split('-'), fx = { left: 0, center: .5, right: 1 }[z], fy = { top: 0, mid: .5, bot: 1 }[v], mx = Math.min(M, (W - w) / 2), my = Math.min(M, (H - h) / 2), X = mx + (W - w - 2 * mx) * fx, Y = my + (H - h - 2 * my) * fy, a = d.lab.al;
      return { k, x: X + (w - tw) * fx + tw / 2, y: Y + L.h + th / 2, w: tw, h: th, L, lx: a < 0 ? X : a > 0 ? X + w : X + w / 2, ly: Y + L.h * .66, full: { x: X + w / 2, y: Y + h / 2, w, h } };
    }
    // ---------- Ombre portée du modèle ----------
    // La silhouette du modèle seul (ni texte, ni décor) est dessinée à part, élargie, teintée, puis
    // posée floutée sous le modèle. Angle : 0° vers le haut, 90° à droite, 135° en bas à droite.
    const shade = [0, 1].map(() => { let c = null; return () => c || (c = document.createElement('canvas')) });
    function dropShadow(g, sh, res, alpha, paint) {
      const r = sh.soft < 6 || res < .35 ? res : res / 2, w = Math.round(W * r), h = Math.round(H * r);
      let a = shade[0](), b = shade[1]();
      const wipe = c => { const x = c.getContext('2d'); if (c.width !== w || c.height !== h) { c.width = w; c.height = h } x.setTransform(1, 0, 0, 1, 0, 0); x.globalAlpha = 1; x.globalCompositeOperation = 'source-over'; x.clearRect(0, 0, w, h); return x };
      let x = wipe(a); x.save(); x.setTransform(r, 0, 0, r, 0, 0); paint(x); x.restore();
      if (sh.spread > 0) for (const f of [.14, .29, .57]) {
        const y = wipe(b), z = sh.spread * f * r; y.drawImage(a, 0, 0);
        for (let i = 0; i < 8; i++) y.drawImage(a, Math.cos(i * TAU / 8) * z, Math.sin(i * TAU / 8) * z);
        [a, b] = [b, a]; x = y;
      }
      x.setTransform(1, 0, 0, 1, 0, 0); x.globalAlpha = 1; x.globalCompositeOperation = 'source-in'; x.fillStyle = sh.c; x.fillRect(0, 0, w, h);
      const A = sh.angle * Math.PI / 180;
      g.save(); g.globalAlpha = alpha; if (sh.soft > 0) g.filter = `blur(${sh.soft * res / 2}px)`;
      g.drawImage(a, Math.sin(A) * sh.dist, -Math.cos(A) * sh.dist, W, H); g.restore();
    }
    // Marge pour ce qui déborde du texte lui-même : écho, styles penchés, bandeaux.
    const LW = .9, LH = .78, WIDER = { annonce: .74, barre: .84, bandeaux: .84 };
    /** Au-delà de 100 %, la place du texte s'agrandit depuis son bord d'ancrage, sans jamais sortir de l'écran. */
    function grow(A, size, anim) {
      const f = size / 100, z = WIDER[anim] || 1; if (f <= 1) return A;
      const w = Math.max(A.w, Math.min(W * LW * z, A.w * f)), h = Math.max(A.h, Math.min(H * LH * z, A.h * f));
      return { ...A, ratio: A.w / A.h, w, h, x: cl(A.x - (A.ax || 0) * (w - A.w) / 2, w / 2 + M / z ** 4 * .75, W - w / 2 - M / z ** 4 * .75), y: cl(A.y - (A.ay || 0) * (h - A.h) / 2, h / 2 + M / z ** 4 * .75, H - h / 2 - M / z ** 4 * .75) };
    }
    function drawScreen(cv, d, T, now, S) {
      const g = cv.getContext('2d'), res = cv.width / W, q = res < .35 ? .45 : 1; g.setTransform(res, 0, 0, res, 0, 0); g.globalAlpha = 1; g.filter = 'none'; drawBg(g, d.bg, S.air);
      const st = T.state(now), M0 = MODELS[d.model], m0 = d.mods[d.model]; let m = m0;
      if (st.alert) { const [c, f0] = st.alert, f = Math.round(f0 * 6) / 6; m = { ...m0, mono: m0.mono, colors: m0.colors.map((v, i) => d.model === 'flip' && !i ? v : mix(v, c, d.model === 'ring' && i < 3 ? f * (.72 + .14 * i) : f)) } }
      const P = place(g, m, M0, st, d), cols = d.festive ? FEST : [...m0.colors.filter(c => c !== '#232323'), '#ffffff'], pa = T.party(now, d), Z = pa && d.party ? zone({ ...P, round: d.model === 'ring' }, d.zone === 'full', d.amp) : null;
      if (Z) { partyBack(g, d.kinds, pa.t, pa.a, cols, q, Z); paper(g, d.kinds, pa.t, pa.a, cols, q, false, Z) }
      const e = T.end(now, d), neu = !!STY[d.end.anim], TO = neu ? .9 : .5, out = S.bye ? 1 : e ? e.leaving ? 1 - eOut((e.gone - TO * .5) / .5) : eIO(e.t / .55) : 0;
      if (out < 1) { const s = (1 + eIn(out) * .5) * (st.alert && st.alert[2] ? 1 + .035 * Math.exp(-st.p * 6) : 1), body = x => { x.translate(P.x, P.y); x.scale(s, s); M0.draw(x, P.k, m, st, res) }; if (m0.sh.on) dropShadow(g, m0.sh, res, 1 - out, body); g.save(); g.globalAlpha = 1 - out; if (P.L.h) { g.font = font(m.font, P.L.px); g.textAlign = d.lab.al < 0 ? 'left' : d.lab.al > 0 ? 'right' : 'center'; g.textBaseline = 'alphabetic'; g.fillStyle = d.lab.c; g.shadowColor = 'rgba(0,0,0,.85)'; g.shadowBlur = 20 * res; g.fillText(st.label, P.lx, P.ly); g.shadowBlur = 0 } body(g); g.restore() }
      if (e && e.t > .35) {
        const F = P.full, [pv, ph] = d.mods[d.model].pos.split('-'), ax = ph === 'left' ? -1 : ph === 'right' ? 1 : 0, ay = pv === 'top' ? -1 : pv === 'bot' ? 1 : 0, zw = Math.min(W - M, Math.max(F.w, F.h * 1.55)), zh = F.h;
        // Le texte occupe la place du minuteur : même coin, même taille. Il partage ses bords du côté où il est posé.
        const A0 = d.end.place === 'timer' ? { x: cl(F.x + ax * (F.w - zw) / 2, zw / 2 + M / 2, W - zw / 2 - M / 2), y: F.y, w: zw, h: zh, ax, ay } : { x: W / 2, y: H / 2, w: W * .86, h: H * .62 }, A = grow(A0, d.end.size, d.end.anim), end = { ...d.end, size: Math.min(100, d.end.size) };
        g.save(); if (neu) styleText(g, d.end.anim, S.text, end, e.leaving ? Math.min(STY_IN, e.t - .35 - e.gone) * (1 - eIO(e.gone / TO)) : e.t - .35, A, S.key); else { g.globalAlpha = e.leaving ? 1 - eOut(e.gone / .5) : 1; endText(g, S.text, end, e.t - .35, res, A, S.key) } g.restore();
      }
      if (Z) paper(g, d.kinds, pa.t, pa.a, cols, q, true, Z);
    }

    // ---------- Temps ----------
    // C = la marche du minuteur : { total, rem, at, run, start, pause, ended, text, out, auto, party, pout }.
    //   rem = temps restant (ou écoulé pour le chrono) à l'instant at ; text/out et party/pout = départ
    //   et sortie du texte de fin et de la fête. Tous les instants sont à l'heure commune, en ms.
    const TEXT_OUT = 950, PARTY_OUT = 1200;
    const isDown = S => S.mode === 'rebours' || S.mode === 'cible';
    const leftOf = (C, t) => C.run ? C.rem - (t - C.at) : C.rem;
    /** Applique ce qui arrive tout seul (0:00, fin du texte…). Rend le même objet si rien ne change. */
    function settle(S, C, t) {
      let c = C; const set = o => { c = { ...c, ...o } };
      if (isDown(S) && c.run && c.ended == null && leftOf(c, t) <= 0) {
        const E = c.at + c.rem; set({ ended: E });
        if (!S.over) set({ run: false, rem: 0, at: E, pause: E });
        if (S.autoText && S.text.trim()) set({ text: E, out: null, auto: true });
        if (S.autoParty) set({ party: E, pout: null });
      }
      if (c.auto && c.text != null && c.out == null && S.textDur && t > c.text + S.textDur * 1000) set({ out: c.text + S.textDur * 1000 });
      if (c.out != null && t - c.out > TEXT_OUT) set({ text: null, out: null, auto: false });
      if (c.pout != null && t - c.pout > PARTY_OUT) set({ party: null, pout: null });
      return c;
    }
    const endAt = (text, out, t) => text == null || t < text ? null : out != null ? { t: (t - text) / 1000, leaving: true, gone: (t - out) / 1000 } : { t: (t - text) / 1000 };
    const partyAt = (party, out, t) => party == null || t < party ? null : { t: (t - party) / 1000, a: out != null ? cl(1 - (t - out) / PARTY_OUT) : 1 };
    /** Ce que drawScreen demande : état du compteur, du texte de fin et de la fête à l'instant t. */
    function timeline(S, C) {
      return {
        state(t) {
          const b = { now: t, run: C.run, label: S.label };
          if (S.mode === 'heure') { const d = new Date(t - (S.tz || 0) * 60000), h = d.getUTCHours(), x = d.getUTCSeconds(), ms = d.getUTCMilliseconds(), s = (S.h12 ? h % 12 || 12 : h) * 3600 + d.getUTCMinutes() * 60 + x; return { ...b, heure: true, sec: S.sec, run: true, s, prev: S.sec ? s - 1 : x ? s : s - 1, p: ms / 1000, anim: true, frac: (x + ms / 1000) / 60 } }
          if (S.mode === 'chrono') { const e = Math.max(0, C.run ? t - C.at + C.rem : C.rem), s = Math.floor(e / 1000), p = e / 1000 - s; return { ...b, s, prev: s && C.run ? s - 1 : s, p: C.run ? p : 1, anim: s > 0, frac: e / 60000 % 1 } }
          const r = S.over ? leftOf(C, t) : Math.max(0, leftOf(C, t)), A = S.alert;
          if (r <= 0 && S.over) { const s = Math.floor(-r / 1000); return { ...b, over: true, s, prev: s ? s - 1 : 0, p: -r / 1000 - s, anim: s > 0, frac: 1, alert: [A.c2, 1, true] } }
          const s = Math.ceil(r / 1000), anim = s < C.start, z = r / 1000; let p = s - z, al = null; if (!C.run) p += (t - C.pause) / 1000;
          if (A.on && z <= A.b) al = [mix(A.c1, A.c2, cl(A.b - z)), 1, C.run]; else if (A.on && z <= A.a) al = [A.c1, cl(A.a - z), false];
          return { ...b, s, prev: anim ? s + 1 : s, p: cl(p), anim, frac: C.total ? cl(r / C.total) : 0, alert: al };
        },
        end: t => endAt(C.text, C.out, t), party: t => partyAt(C.party, C.pout, t)
      };
    }

    // ---------- Polices ----------
    // Celles de Google si internet répond ; sinon la Montserrat de l'app, la même sur chaque écran.
    const LOCAL = [['400', 'Regular'], ['700', 'Bold'], ['900', 'Black']];
    /** Charge les polices dans un document (chaque fenêtre a les siennes). Rend une promesse. */
    function loadFonts(doc, base) {
      if (doc._bspTimerFonts) return doc._bspTimerFonts;
      const css = doc.createElement('style');
      css.textContent = LOCAL.map(([w, f]) => `@font-face{font-family:"BSP Montserrat Local";font-weight:${w};src:url("${new URL('assets/fonts/Montserrat-' + f + '.ttf', base || document.baseURI).href}") format("truetype")}`).join('');
      doc.head.appendChild(css);
      const q = Object.keys(WEIGHT).map(f => 'family=' + f.replace(/ /g, '+') + ':wght@' + [LIGHT[f], WEIGHT[f]].filter(Boolean).join(';')).join('&');
      const all = l => Promise.all(l.map(f => doc.fonts.load(f, 'Aé0:').catch(() => 0)));
      const web = new Promise(ok => { const l = doc.createElement('link'); l.rel = 'stylesheet'; l.href = 'https://fonts.googleapis.com/css2?' + q + '&display=swap'; l.onload = l.onerror = ok; doc.head.appendChild(l) })
        .then(() => all(Object.keys(WEIGHT).flatMap(f => [font(f, 40), font(f, 40, 1)])));
      const ready = Promise.all([all(LOCAL.map(([w]) => `${w} 40px "BSP Montserrat Local"`)), web]).then(() => { fontRev++ });
      return doc._bspTimerFonts = ready;
    }

    // ---------- Réglages : valeurs de départ et contrôle ----------
    const POS = ['top', 'mid', 'bot'].flatMap(v => ['left', 'center', 'right'].map(h => v + '-' + h));
    const baseDesign = () => ({ model: 'ring', mods: Object.fromEntries(Object.entries(MODELS).map(([k, v]) => [k, { ...v.def(), sh: { on: false, c: '#000000', angle: 135, dist: 16, soft: 20, spread: 0 } }])), lab: { on: true, size: 100, c: '#ffffff', al: 0 }, bg: { type: 'gradient', c1: '#191c3d', c2: '#030308', angle: 180, radial: false, dark: 35, src: '', name: '' }, end: { anim: 'perspective', caps: false, font: 'Montserrat', size: 100, c1: '#ffffff', c2: '#ff3d68', al: 0, place: 'timer' }, party: true, kinds: { cercle: true, guirlande: true, fils: true }, zone: 'timer', amp: 100, festive: true });
    const baseConfig = () => ({ mode: 'rebours', dur: 300, cible: '', h12: false, sec: true, label: '', text: '', key: '', autoText: true, textDur: 0, over: false, alert: { on: true, a: 60, b: 10, c1: '#ff9f1a', c2: '#ff3b30' }, autoParty: true });
    /** Garde seulement ce qui a la même forme que le modèle : un vieux fichier ne casse rien. */
    function fit(o, m) {
      if (!o || typeof o !== 'object') return m;
      for (const k in m) {
        const v = o[k], d = m[k];
        if (d && typeof d === 'object' && !Array.isArray(d)) { if (k !== 'kinds') fit(v, d) }
        else if (Array.isArray(d)) { if (Array.isArray(v)) d.forEach((c, i) => { if (/^#[0-9a-f]{6}$/i.test(v[i])) d[i] = v[i] }) }
        else if (typeof v !== typeof d || (typeof v === 'number' && !isFinite(v))) continue;
        else if (typeof d === 'string' && d[0] === '#') { if (/^#[0-9a-f]{6}$/i.test(v)) m[k] = v }
        else m[k] = v;
      }
      return m;
    }
    const KINDS = Object.values(PARTY).flatMap(o => Object.keys(o));
    function normDesign(o) {
      const b = baseDesign(), d = fit(o, baseDesign());
      if (!MODELS[d.model]) d.model = b.model;
      for (const k in d.mods) { const m = d.mods[k], n = b.mods[k]; if (!WEIGHT[m.font]) m.font = n.font; if (!POS.includes(m.pos)) m.pos = n.pos; m.size = cl(m.size, 15, 130); const s = m.sh; s.angle = cl(s.angle, 0, 360); s.dist = cl(s.dist, 0, 150); s.soft = cl(s.soft, 0, 100); s.spread = cl(s.spread, 0, 60) }
      if (!WEIGHT[d.end.font]) d.end.font = b.end.font; if (!ENDS[d.end.anim] && !STY[d.end.anim]) d.end.anim = b.end.anim; d.end.size = cl(d.end.size, 30, 300);
      if (!['none', 'color', 'gradient', 'image'].includes(d.bg.type)) d.bg.type = b.bg.type;
      if (o && o.kinds && typeof o.kinds === 'object') d.kinds = Object.fromEntries(KINDS.filter(k => o.kinds[k]).map(k => [k, true]));
      d.lab.size = cl(d.lab.size, 50, 200); d.amp = cl(d.amp, 60, 180); return d;
    }
    function normConfig(o) {
      const c = fit(o, baseConfig()); if (o && Number.isInteger(o.key)) c.key = o.key;
      if (!['rebours', 'cible', 'chrono', 'heure'].includes(c.mode)) c.mode = 'rebours';
      if (c.cible && !/^\d{2}:\d{2}$/.test(c.cible)) c.cible = ''; c.dur = Math.round(cl(c.dur, 1, 86399)); return c;
    }

    return { W, H, STY_IN, WEIGHT, MODELS, ENDS, STY, FAM, PARTY, POS, cl, eIO, p2, clock, show, lines, words, keyOf, drawScreen, styleText, endText, setPicture, picture, isDown, leftOf, settle, timeline, endAt, partyAt, loadFonts, baseDesign, baseConfig, normDesign, normConfig };
    })();
