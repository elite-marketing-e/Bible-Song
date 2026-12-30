    // ===== SOUS-TITRES (couche lower-third) — Étape 1 : bibliothèque + couleurs =====
    // Bibliothèque réutilisable de sous-titres façon « lower third » (After Effects). Chaque
    // sous-titre : { id, type, label, value, style, position, colors:{label,value,accent,bg} }.
    //   - type   : theme | speaker | officiant | note
    //   - style  : bar | box | underline | plain (habillage visuel)
    //   - position : coin/zone d'affichage à l'écran (9 zones)
    //   - colors : couleur PAR ÉLÉMENT (libellé, texte, accent barre/boîte, fond)
    // L'affichage animé sur la projection + l'enchaînement avec verset/chant = étape 2.
    // `bspSubtitles` est déclaré dans panel-app-core.js et sauvegardé (état + export config).

    const BSP_SUBTITLE_TYPES = ['theme', 'speaker', 'officiant', 'note'];
    const BSP_SUBTITLE_STYLES = ['bar', 'box', 'underline', 'plain'];
    const BSP_SUBTITLE_POSITIONS = ['top-left','top-center','top-right','mid-left','mid-center','mid-right','bot-left','bot-center','bot-right'];
    // ROUTAGE PAR SORTIE : champs « design/anim » personnalisables par sortie (écran). Le CONTENU
    // (id, type, Libellé, Texte) reste COMMUN à toutes les sorties. Chaque sortie garde sa
    // surcharge dans sub.outputs[outputId] = { ...ces champs... } ; fusion = contenu de base +
    // design de la surcharge.
    const BSP_SUB_DESIGN_KEYS = ['style', 'position', 'fontFamily', 'fontSize', 'bold', 'italic', 'align', 'wrap', 'fmt', 'scale', 'pad', 'shadow', 'radius', 'anim', 'animMode', 'seg', 'colors', 'image', 'scene', 'preset', 'zones', 'mods', 'modOf'];
    // Communs à toutes les sorties : recopiés vers la base quand on édite un écran.
    const BSP_SUB_COMMON_KEYS = ['label', 'value', 'type', 'extra', 'autoHideSec', 'presetColors', 'icon', 'looks', 'lookOf'];
    const BSP_SUB_EASES = ['cine', 'inout', 'out', 'in', 'punch', 'reb', 'lin'];

    // ── 10 templates d'animation (Web Animations API) ──
    // Chaque template décrit l'état CACHÉ ; l'état MONTRÉ = {opacity:1, transform:none, ...}.
    // ENTRÉE = caché→montré (ease-out) ; SORTIE = montré→caché (ease-in) → l'anim « se joue puis
    // disparaît ». Durées d'entrée/sortie réglables par sous-titre.
    const BSP_SUB_EASE_OUT = 'cubic-bezier(0.16,1,0.3,1)';
    const BSP_SUB_EASE_IN = 'cubic-bezier(0.7,0,0.84,0)';
    // La SORTIE utilise le MÊME easing que l'ENTRÉE (demande utilisateur : « le out se fait sur
    // le même timing que le In »). L'ancien ease-in donnait une sortie sèche/quasi linéaire.
    const BSP_SUB_ANIMS = {
      'fade':        { hidden: { opacity: 0 }, inEase: 'ease', outEase: 'ease' },
      'slide-up':    { hidden: { opacity: 0, transform: 'translateY(60px)' }, inEase: BSP_SUB_EASE_OUT, outEase: BSP_SUB_EASE_OUT },
      'slide-down':  { hidden: { opacity: 0, transform: 'translateY(-60px)' }, inEase: BSP_SUB_EASE_OUT, outEase: BSP_SUB_EASE_OUT },
      'slide-left':  { hidden: { opacity: 0, transform: 'translateX(90px)' }, inEase: BSP_SUB_EASE_OUT, outEase: BSP_SUB_EASE_OUT },
      'slide-right': { hidden: { opacity: 0, transform: 'translateX(-90px)' }, inEase: BSP_SUB_EASE_OUT, outEase: BSP_SUB_EASE_OUT },
      'zoom-in':     { hidden: { opacity: 0, transform: 'scale(0.82)' }, inEase: BSP_SUB_EASE_OUT, outEase: BSP_SUB_EASE_OUT },
      'zoom-out':    { hidden: { opacity: 0, transform: 'scale(1.18)' }, inEase: BSP_SUB_EASE_OUT, outEase: BSP_SUB_EASE_OUT },
      'slide-blur':  { hidden: { opacity: 0, transform: 'translateY(44px)', filter: 'blur(12px)' }, inEase: BSP_SUB_EASE_OUT, outEase: BSP_SUB_EASE_OUT },
      'flip-x':      { hidden: { opacity: 0, transform: 'perspective(700px) rotateX(-80deg)' }, inEase: BSP_SUB_EASE_OUT, outEase: BSP_SUB_EASE_OUT },
      'linear':      { hidden: { opacity: 0, transform: 'translateY(40px)' }, inEase: 'linear', outEase: 'linear' }
    };
    const BSP_SUB_ANIM_LIST = ['fade', 'slide-up', 'slide-down', 'slide-left', 'slide-right', 'zoom-in', 'zoom-out', 'slide-blur', 'flip-x', 'linear'];

    // CHAQUE MODÈLE GARDE SES RÉGLAGES (0 = Classique). Seuls restent communs aux modèles : les
    // textes, la sortie automatique et l'arrière-plan. Les champs « actifs » (zones, scale…) sont
    // ceux du modèle affiché ; ceux des autres modèles déjà réglés attendent dans :
    //   mods  (par sortie, modOf = modèle des champs actifs)  : zones, police, taille, emplacement, courbes
    //   looks (toutes les sorties, lookOf = idem)             : couleurs, icône ou logo
    const BSP_SUB_MOD_KEYS = ['zones', 'fontFamily', 'scale', 'position'];
    const BSP_SUB_LOOK_KEYS = ['presetColors', 'icon'];
    const BSP_SUB_EASE_KEYS = ['easeIn', 'easeOut', 'inMul', 'outMul'];
    const bspSubtitleModelId = (sub) => Math.round(bspSubNum(sub && sub.preset && sub.preset.id, 0, 28, 0));
    // Renvoie une copie dont les champs actifs sont ceux du modèle `preset.id` : si le modèle vient
    // de changer, range les réglages de l'ancien et ressort ceux du nouveau (sinon : d'origine).
    // Sans modOf/lookOf (avant la 2.4.0) : les réglages appartiennent au modèle affiché.
    function bspSubtitlePerModel(raw) {
      const id = bspSubtitleModelId(raw), out = Object.assign({}, raw);
      const swap = (store, of, keys, extra) => {
        const by = {}, src = (raw[store] && typeof raw[store] === 'object') ? raw[store] : {};
        Object.keys(src).forEach((k) => { if (/^\d{1,2}$/.test(k) && Number(k) <= 28 && src[k] && typeof src[k] === 'object') by[k] = JSON.parse(JSON.stringify(src[k])); });
        const prev = raw[of] == null ? id : Number(raw[of]);
        if (prev !== id) {
          const keep = {};
          keys.forEach((k) => { if (raw[k] !== undefined) keep[k] = JSON.parse(JSON.stringify(raw[k])); });
          if (extra) keep.ease = extra.get();
          if (keep.icon) delete keep.icon._src;
          by[prev] = keep;
          const next = by[id] || {};
          keys.forEach((k) => { out[k] = next[k]; });
          if (extra) extra.set(next.ease || {});
        }
        delete by[id];
        out[store] = by; out[of] = id;
      };
      swap('mods', 'modOf', BSP_SUB_MOD_KEYS, {
        get: () => { const e = {}; BSP_SUB_EASE_KEYS.forEach((k) => { e[k] = (raw.preset || {})[k]; }); return e; },
        set: (e) => { out.preset = Object.assign({}, e, { id: id }); }
      });
      swap('looks', 'lookOf', BSP_SUB_LOOK_KEYS);
      // Ancien sous-titre : ses couleurs servaient aussi aux écrans réglés sur un autre modèle.
      if (raw.lookOf == null && raw.outputs && typeof raw.outputs === 'object') Object.keys(raw.outputs).forEach((o) => {
        const ov = raw.outputs[o], k = ov && ov.preset ? bspSubtitleModelId(ov) : id;
        if (k === id || out.looks[k]) return;
        const l = {}; BSP_SUB_LOOK_KEYS.forEach((x) => { if (raw[x] !== undefined) l[x] = JSON.parse(JSON.stringify(raw[x])); });
        out.looks[k] = l;
      });
      return out;
    }
    // Passe un sous-titre (ou l'objet de travail d'un écran) au modèle `id`, sur place.
    function bspSubtitleSetModel(sub, id) {
      Object.assign(sub, bspNormalizeSubtitle(Object.assign({}, sub, { preset: Object.assign({}, sub.preset, { id: id }) })));
    }
    // Les couleurs viennent d'être réglées pour le modèle d'un ÉCRAN : la base reprend celles du sien.
    function bspSubtitleLookSync(baseSub) {
      const n = bspNormalizeSubtitle(baseSub);
      BSP_SUB_LOOK_KEYS.concat('looks', 'lookOf').forEach((k) => { baseSub[k] = n[k]; });
    }

    let bspSubtitleSelectedId = null;
    let bspSubtitlePreviewTimer = 0;
    let bspSubtitlePreviewOn = false; // aperçu (dans le pop-up) : true = entrée jouée/affichée
    let bspSubtitleLiveId = null; // sous-titre diffusé PARTOUT ('all')
    let bspSubtitleLiveByOutput = {}; // plays ISOLÉS : outputId ('obs'|'remote_N') -> subId
    let bspSubtitleEditorRefit = null; // redessine l'aperçu de l'éditeur ouvert (fenêtre redimensionnée)
    let bspSubtitleZone = 'n';         // zone choisie : n = texte, r = libellé, x = 3e ligne
    let bspSubtitleEditorLiveRefresh = null; // met à jour Live/▶ de l'éditeur ouvert sans le reconstruire
    let bspLocalFonts = []; // polices installées sur le PC (via queryLocalFonts, sur demande)
    let bspSubtitleDesignOutput = 'obs'; // sortie éditée dans le pop-up ('obs'=Live/base, sinon écran)
    let bspSubtitleWork = null;          // objet de travail persistant { id, outId, obj } (voir getWork)

    // Objet de sous-titre ÉDITÉ pour la sortie courante : pour 'obs' c'est la base elle-même ;
    // pour un écran, un objet fusionné (contenu de base + design de la surcharge) PERSISTANT entre
    // deux rendus (les éditions s'y accumulent), synchronisé vers la base à chaque commit. Réutilisé
    // tant que (id, sortie) ne changent pas — sinon re-fusionné depuis la base.
    function bspSubtitleGetWork(baseSub, outId) {
      if (!outId || outId === 'obs') return baseSub;
      if (bspSubtitleWork && bspSubtitleWork.id === baseSub.id && bspSubtitleWork.outId === outId) return bspSubtitleWork.obj;
      // TOUJOURS un CLONE pour un écran (jamais la base — sinon l'édition modifierait le Live).
      const merged = bspSubtitleMergeForOutput(baseSub, outId);
      let obj;
      if (merged !== baseSub) { obj = merged; } // déjà un clone normalisé (surcharge existante)
      else { let c; try { c = JSON.parse(JSON.stringify(baseSub)); } catch (_) { c = Object.assign({}, baseSub); } delete c.outputs; obj = bspNormalizeSubtitle(c); }
      bspSubtitleWork = { id: baseSub.id, outId: outId, obj: obj };
      return obj;
    }
    // Liste des sorties disponibles pour le routage : Live + écrans ajoutés.
    function bspSubtitleOutputList() {
      const list = [['obs', bspSubtitleT('subtitle_output_live', 'Live')]];
      if (typeof bspScreensAdded !== 'undefined' && Array.isArray(bspScreensAdded)) {
        bspScreensAdded.forEach((s) => { if (s && s.id) list.push([s.id, (typeof bspDesignTargetLabel === 'function' ? bspDesignTargetLabel(s.id) : (s.name || s.id))]); });
      }
      return list;
    }

    // Récupère les polices INSTALLÉES sur le PC (Local Font Access API — nécessite un geste
    // utilisateur + permission ; dispo dans l'app Electron). Les familles sont ajoutées à la liste
    // des polices proposées pour les sous-titres. Une famille installée s'utilise directement en
    // CSS `font-family:<nom>` (l'affichage doit avoir la police pour la rendre).
    async function bspLoadLocalFonts() {
      const own = (typeof window !== 'undefined') && ((window.bspSubWindow && window.bspSubWindow.win()) || window); // le clic doit venir de CETTE fenêtre
      if (!own || typeof own.queryLocalFonts !== 'function') {
        bspSubToast(bspSubtitleT('subtitle_fonts_pc_na', 'Polices du PC indisponibles ici (ouvrez l’app).'));
        return false;
      }
      try {
        const fonts = await own.queryLocalFonts();
        const set = new Set(bspLocalFonts);
        (fonts || []).forEach((f) => { if (f && f.family) set.add(f.family); });
        bspLocalFonts = Array.from(set).sort((a, b) => String(a).localeCompare(String(b)));
        bspSubToast(bspSubtitleT('subtitle_fonts_pc_ok', 'Polices du PC chargées') + ' (' + bspLocalFonts.length + ')');
        return true;
      } catch (e) {
        bspSubToast(bspSubtitleT('subtitle_fonts_pc_fail', 'Chargement des polices du PC refusé'));
        return false;
      }
    }
    if (typeof window !== 'undefined') window.bspLoadLocalFonts = bspLoadLocalFonts;

    // Éléments de l'éditeur : ils vivent dans la page du panneau OU dans la fenêtre Sous-titres
    // (subtitle-window.js, qui les y déplace) → toujours les chercher par ici.
    function bspStEl(id) {
      const w = (typeof window !== 'undefined') && window.bspSubWindow && window.bspSubWindow.doc();
      return (w && w.getElementById(id)) || document.getElementById(id);
    }
    function bspSubToast(msg) {
      if (typeof window !== 'undefined' && window.bspSubWindow && window.bspSubWindow.toast(msg)) return;
      if (typeof showToast === 'function') showToast(msg);
    }

    function bspSubtitleUid() { return 'sub_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6); }

    function bspSubtitleT(key, fallback) {
      const v = (typeof t === 'function') ? t(key) : null;
      return (v && v !== key) ? v : fallback;
    }
    function bspSubtitleTypeLabel(type) {
      return bspSubtitleT('subtitle_type_' + type, ({ theme: 'Thème', speaker: 'Orateur', officiant: 'Officiant', note: 'Note' })[type] || type);
    }
    function bspSubtitleDefaultColors() { return { label: '#FF2D55', value: '#FFFFFF', accent: '#FF2D55', bg: '#000000B3' }; }
    // Couleur SIGNATURE par catégorie (chaque type a sa couleur). Utilisée à la création et quand
    // on change la catégorie d'un sous-titre.
    function bspSubtitleTypeColors(type) {
      const map = {
        theme: '#0AA2FF',      // bleu
        speaker: '#FF2D55',    // rouge/rose
        officiant: '#FFD24A',  // ambre
        note: '#34C759'        // vert
      };
      const accent = map[type] || '#FF2D55';
      return { label: accent, value: '#FFFFFF', accent: accent, bg: '#000000B3' };
    }
    function bspSubNum(v, lo, hi, d) { const n = Number(v); return Number.isFinite(n) ? Math.max(lo, Math.min(hi, n)) : d; }

    function bspNormalizeSubtitle(raw) {
      if (!raw || typeof raw !== 'object') return null;
      raw = bspSubtitlePerModel(raw);
      const type = BSP_SUBTITLE_TYPES.indexOf(raw.type) !== -1 ? raw.type : 'note';
      const dc = bspSubtitleDefaultColors();
      const c = (raw.colors && typeof raw.colors === 'object') ? raw.colors : {};
      const p = (raw.pad && typeof raw.pad === 'object') ? raw.pad : {};
      return {
        id: raw.id || bspSubtitleUid(),
        type,
        label: (raw.label != null) ? String(raw.label) : bspSubtitleTypeLabel(type),
        value: (raw.value != null) ? String(raw.value) : '',
        // 3e ligne (modèles 1 et 21) et sortie automatique : communes à toutes les sorties.
        extra: (raw.extra != null) ? String(raw.extra) : '',
        autoHideSec: bspSubNum(raw.autoHideSec, 0, 600, 0),
        // MODÈLE ANIMÉ (subtitle-presets.js) : 0 = habillage classique, 1 à 28 = modèle. Réglable par
        // sortie. Les couleurs du modèle sont COMMUNES (custom:false = couleurs d'origine).
        preset: (function () { const q = (raw.preset && typeof raw.preset === 'object') ? raw.preset : {};
          const ease = (v) => BSP_SUB_EASES.indexOf(v) !== -1 ? v : 'cine';
          return { id: Math.round(bspSubNum(q.id, 0, 28, 0)), easeIn: ease(q.easeIn), easeOut: ease(q.easeOut),
                   inMul: bspSubNum(q.inMul, 0.3, 3, 1), outMul: bspSubNum(q.outMul, 0.3, 3, 1) }; })(),
        presetColors: (function () { const q = (raw.presetColors && typeof raw.presetColors === 'object') ? raw.presetColors : {};
          const hex = (v, d) => /^#[0-9a-f]{6}([0-9a-f]{2})?$/i.test(String(v || '')) ? String(v) : d;
          return { custom: !!q.custom, c1: hex(q.c1, '#f7c52b'), c2: hex(q.c2, '#ffffff'), t1: hex(q.t1, '#1c1c1c'), t2: hex(q.t2, '#ffffff'), t3: hex(q.t3, '') }; })(),
        // Modèle animé : taille et mise en forme de CHAQUE zone (n = texte, r = libellé, x = 3e ligne),
        // par sortie. s = taille du texte, w = largeur (0 = automatique), h = hauteur ajoutée,
        // b = épaisseur (0 = celle du modèle), i = italique (null = modèle), c = casse, a = alignement.
        zones: (function () { const z = (raw.zones && typeof raw.zones === 'object') ? raw.zones : {};
          const one = (k) => { const q = (z[k] && typeof z[k] === 'object') ? z[k] : {};
            return { s: bspSubNum(q.s, 0.5, 2, 1), w: Number(q.w) > 0 ? bspSubNum(q.w, 200, 1700, 0) : 0, h: bspSubNum(q.h, 0, 120, 0),
                     b: [400, 700, 900].indexOf(Number(q.b)) !== -1 ? Number(q.b) : 0, i: typeof q.i === 'boolean' ? q.i : null,
                     c: ['upper', 'lower'].indexOf(q.c) !== -1 ? q.c : '', a: ['left', 'center', 'right'].indexOf(q.a) !== -1 ? q.a : '' }; };
          return { n: one('n'), r: one('r'), x: one('x') }; })(),
        // Réglages des AUTRES modèles, en attente (voir bspSubtitlePerModel).
        mods: raw.mods, modOf: raw.modOf, looks: raw.looks, lookOf: raw.lookOf,
        // Modèles 7, 8 et 13 : une ICÔNE du pack ou un LOGO de la banque d'images (au choix, commun à
        // toutes les sorties). `color` vide = couleur du texte voisin ; jamais liée à la Forme 2.
        icon: (function () { const had = raw.icon && typeof raw.icon === 'object', q = had ? raw.icon : {}, im = raw.image || {};
          const old = !had && im.on && im.ref && raw.preset && raw.preset.id; // ancienne photo d'un modèle
          const o = { mode: (q.mode === 'logo' || old) ? 'logo' : 'icon', key: /^[a-z]{2,20}$/.test(q.key || '') ? q.key : 'micro',
                      size: bspSubNum(q.size, 0.5, 1.3, 1), color: /^#[0-9a-f]{6}$/i.test(q.color || '') ? q.color : '',
                      ref: old ? String(im.ref) : (typeof q.ref === 'string' ? q.ref : ''), round: old ? true : !!q.round };
          if (typeof q._src === 'string' && q._src) o._src = q._src;
          return o; })(),
        style: BSP_SUBTITLE_STYLES.indexOf(raw.style) !== -1 ? raw.style : 'bar',
        position: BSP_SUBTITLE_POSITIONS.indexOf(raw.position) !== -1 ? raw.position : 'bot-left',
        // Typographie (échelle « canvas » 1920×1080 ; l'aperçu et l'affichage réel s'y calent).
        // fontFamily / wrap restent COMMUNS ; taille/gras/italique/casse/alignement sont SÉPARÉS
        // pour le Libellé et le Texte (voir `fmt`). fontSize/bold/italic/align conservés pour
        // compat/migration.
        fontFamily: (raw.fontFamily != null) ? String(raw.fontFamily) : '',
        fontSize: bspSubNum(raw.fontSize, 8, 400, 48),
        bold: (raw.bold != null) ? !!raw.bold : true,
        italic: !!raw.italic,
        align: ['left', 'center', 'right'].indexOf(raw.align) !== -1 ? raw.align : 'left',
        wrap: !!raw.wrap,
        // Formatage SÉPARÉ Libellé / Texte : taille, gras, italique, casse (none/upper/lower),
        // alignement — chacun le sien. Migré depuis les anciens champs communs si `fmt` absent.
        fmt: (function () {
          const f = (raw.fmt && typeof raw.fmt === 'object') ? raw.fmt : {};
          const baseSize = bspSubNum(raw.fontSize, 8, 400, 48);
          const baseBold = (raw.bold != null) ? !!raw.bold : true;
          const baseItalic = !!raw.italic;
          const baseAlign = ['left', 'center', 'right'].indexOf(raw.align) !== -1 ? raw.align : 'left';
          const one = (src, defs) => {
            const s = (src && typeof src === 'object') ? src : {};
            return {
              size: bspSubNum(s.size, 6, 400, defs.size),
              bold: (s.bold != null) ? !!s.bold : defs.bold,
              italic: (s.italic != null) ? !!s.italic : defs.italic,
              transform: ['none', 'upper', 'lower'].indexOf(s.transform) !== -1 ? s.transform : defs.transform,
              align: ['left', 'center', 'right'].indexOf(s.align) !== -1 ? s.align : defs.align
            };
          };
          return {
            label: one(f.label, { size: Math.max(8, Math.round(baseSize * 0.42)), bold: true, italic: false, transform: 'upper', align: baseAlign }),
            value: one(f.value, { size: baseSize, bold: baseBold, italic: baseItalic, transform: 'none', align: baseAlign })
          };
        })(),
        scale: bspSubNum(raw.scale, 0.3, 3, 1),                 // taille GLOBALE (multiplicateur)
        pad: {                                                   // padding INTERNE (px canvas)
          top: bspSubNum(p.top, 0, 400, 14), right: bspSubNum(p.right, 0, 400, 26),
          bottom: bspSubNum(p.bottom, 0, 400, 14), left: bspSubNum(p.left, 0, 400, 26)
        },
        shadow: (function () { const s = (raw.shadow && typeof raw.shadow === 'object') ? raw.shadow : {};
          return { on: (s.on != null) ? !!s.on : true, color: String(s.color || '#000000CC'),
                   blur: bspSubNum(s.blur, 0, 100, 10), x: bspSubNum(s.x, -60, 60, 0), y: bspSubNum(s.y, -60, 60, 4) }; })(),
        // Coins arrondis du fond (plaque) : uniforme (all) OU par coin (tl/tr/br/bl). px canvas.
        radius: (function () { const r = (raw.radius && typeof raw.radius === 'object') ? raw.radius : {};
          return { uniform: (r.uniform != null) ? !!r.uniform : true, all: bspSubNum(r.all, 0, 300, 0),
                   tl: bspSubNum(r.tl, 0, 300, 0), tr: bspSubNum(r.tr, 0, 300, 0), br: bspSubNum(r.br, 0, 300, 0), bl: bspSubNum(r.bl, 0, 300, 0) }; })(),
        anim: (function () { const a = (raw.anim && typeof raw.anim === 'object') ? raw.anim : {};
          return { template: BSP_SUB_ANIM_LIST.indexOf(a.template) !== -1 ? a.template : 'slide-up',
                   inMs: bspSubNum(a.inMs, 0, 5000, 500), outMs: bspSubNum(a.outMs, 0, 5000, 450) }; })(),
        // Module d'animation : 'global' (tout ensemble) OU 'segmented' (chaque élément — accent,
        // libellé, texte — a SA propre animation, jouée en séquence).
        animMode: (raw.animMode === 'segmented') ? 'segmented' : 'global',
        seg: (function () {
          // bg (plaque de fond) et image (photo) utilisent par défaut un révélé NON translatant
          // (zoom) pour éviter d'emporter le texte qu'ils contiennent/accompagnent.
          const segDef = {
            bg: { template: 'zoom-in', inMs: 350, outMs: 300 },
            image: { template: 'zoom-in', inMs: 350, outMs: 300 },
            accent: { template: 'slide-right', inMs: 350, outMs: 300 },
            label: { template: 'slide-up', inMs: 400, outMs: 300 },
            value: { template: 'slide-up', inMs: 450, outMs: 350 }
          };
          const sr = (raw.seg && typeof raw.seg === 'object') ? raw.seg : {};
          const one = (k) => { const s = (sr[k] && typeof sr[k] === 'object') ? sr[k] : {}; const d = segDef[k];
            return { template: BSP_SUB_ANIM_LIST.indexOf(s.template) !== -1 ? s.template : d.template, inMs: bspSubNum(s.inMs, 0, 5000, d.inMs), outMs: bspSubNum(s.outMs, 0, 5000, d.outMs) }; };
          // Ordre d'apparition CHOISI par l'utilisateur : permutation des éléments connus (les
          // manquants sont complétés dans l'ordre par défaut, doublons/inconnus retirés).
          const KEYS = ['bg', 'image', 'accent', 'label', 'value'];
          let order = Array.isArray(sr.order) ? sr.order.filter((k) => KEYS.indexOf(k) !== -1) : [];
          order = order.filter((k, i) => order.indexOf(k) === i);
          KEYS.forEach((k) => { if (order.indexOf(k) === -1) order.push(k); });
          return { bg: one('bg'), image: one('image'), accent: one('accent'), label: one('label'), value: one('value'), order: order };
        })(),
        colors: {
          label: String(c.label || dc.label),
          value: String(c.value || dc.value),
          accent: String(c.accent || dc.accent),
          bg: String(c.bg || dc.bg)
        },
        // Photo (Orateur/Officiant… — tous types). Réf. légère vers la banque média
        // (`bank:<id>`) : les octets vivent dans IndexedDB, l'export config ne garde que la
        // réf. La vignette est un CERCLE placé au-dessus / à gauche / à droite du texte ; le
        // fond derrière la photo peut être VIDE (transparent) pour les PNG détourés.
        image: (function () {
          const im = (raw.image && typeof raw.image === 'object') ? raw.image : {};
          const o = {
            on: !!im.on,
            ref: (typeof im.ref === 'string' && im.ref) ? im.ref : '',
            shape: 'circle',
            position: ['above', 'left', 'right'].indexOf(im.position) !== -1 ? im.position : 'left',
            size: bspSubNum(im.size, 40, 480, 120),
            bg: (typeof im.bg === 'string') ? im.bg : '' // '' = transparent
          };
          // `_src` = data URL EMBARQUÉE par la diffusion (l'affichage re-normalise et n'a pas
          // accès à la banque média). Transitoire : jamais présent dans les modèles du panneau,
          // donc jamais persisté/exporté ; on le préserve seulement s'il arrive dans `raw`.
          if (typeof im._src === 'string' && im._src) o._src = im._src;
          return o;
        })(),
        // Fond de SCÈNE plein cadre (16:9), DERRIÈRE tout le sous-titre. Couleur unie, dégradé,
        // ou image (banque média, réf. légère + data URL embarquée en diffusion). `opacity` = tout
        // le calque (transparence : là où c'est transparent, la projection passe à travers).
        scene: (function () {
          const sc = (raw.scene && typeof raw.scene === 'object') ? raw.scene : {};
          const o = {
            type: ['none', 'solid', 'gradient', 'image'].indexOf(sc.type) !== -1 ? sc.type : 'none',
            color: String(sc.color || '#000000FF'),
            gradFrom: String(sc.gradFrom || '#000000FF'),
            gradTo: String(sc.gradTo || '#00000000'),
            gradAngle: bspSubNum(sc.gradAngle, 0, 360, 180),
            ref: (typeof sc.ref === 'string' && sc.ref) ? sc.ref : '',
            // Étendue : tout l'écran, ou un cadre autour du sous-titre seul.
            extent: sc.extent === 'card' ? 'card' : 'screen',
            fit: ['cover', 'contain'].indexOf(sc.fit) !== -1 ? sc.fit : 'cover',
            opacity: bspSubNum(sc.opacity, 0, 100, 100),
            // Fondu du fond de scène (entrée/sortie), durées réglables dans les paramètres d'animation.
            fadeInMs: bspSubNum(sc.fadeInMs, 0, 5000, 400),
            fadeOutMs: bspSubNum(sc.fadeOutMs, 0, 5000, 400)
          };
          if (typeof sc._src === 'string' && sc._src) o._src = sc._src; // data URL embarquée (diffusion)
          return o;
        })(),
        // Surcharges de design PAR SORTIE (écran). Stockées telles quelles (champs design bruts) ;
        // normalisées à la fusion. 'obs' (Live) = base, jamais stocké ici.
        outputs: (function () {
          const src = (raw.outputs && typeof raw.outputs === 'object') ? raw.outputs : {};
          const out = {};
          Object.keys(src).forEach((id) => {
            if (!id || id === 'obs') return;
            const ov = src[id];
            if (ov && typeof ov === 'object') {
              const clean = {};
              BSP_SUB_DESIGN_KEYS.forEach((k) => { if (ov[k] !== undefined) clean[k] = ov[k]; });
              // Avant la 2.4.0 : ces réglages sont ceux du modèle de CET écran, pas de celui du Live.
              if (clean.preset && clean.modOf == null) { clean.modOf = bspSubtitleModelId(clean); clean.mods = {}; }
              out[id] = clean;
            }
          });
          return out;
        })()
      };
    }

    // Clone des champs DESIGN d'un sous-titre (pour initialiser une surcharge de sortie depuis la base).
    function bspSubtitleDesignClone(sub) {
      const o = {};
      BSP_SUB_DESIGN_KEYS.forEach((k) => { try { o[k] = JSON.parse(JSON.stringify(sub[k])); } catch (_) { o[k] = sub[k]; } });
      return o;
    }
    // Sous-titre EFFECTIF pour une sortie : contenu de base + design de la surcharge (si elle
    // existe), re-normalisé. 'obs'/absent → la base telle quelle.
    function bspSubtitleMergeForOutput(sub, outId) {
      if (!outId || outId === 'obs' || !sub.outputs || !sub.outputs[outId]) return sub;
      let merged;
      try { merged = JSON.parse(JSON.stringify(sub)); } catch (_) { merged = sub; }
      const ov = sub.outputs[outId] || {};
      BSP_SUB_DESIGN_KEYS.forEach((k) => { if (ov[k] !== undefined) { try { merged[k] = JSON.parse(JSON.stringify(ov[k])); } catch (_) { merged[k] = ov[k]; } } });
      delete merged.outputs;
      return bspNormalizeSubtitle(merged);
    }

    // Persistance / (dé)sérialisation — appelées par bootstrap (boot) et config-io (export/import).
    // `_src` (data URL de diffusion) ne doit JAMAIS vivre dans les modèles du panneau : on purge
    // ceux collés par d'anciennes versions (photo figée dans l'aperçu + fichiers alourdis).
    function bspSubtitleStripBaked(s) {
      if (!s || typeof s !== 'object') return s;
      if (s.image) delete s.image._src;
      if (s.icon) delete s.icon._src;
      if (s.looks) Object.keys(s.looks).forEach((k) => { if (s.looks[k] && s.looks[k].icon) delete s.looks[k].icon._src; });
      if (s.scene) delete s.scene._src;
      if (s.outputs && typeof s.outputs === 'object') Object.keys(s.outputs).forEach((id) => {
        const o = s.outputs[id]; if (o && o.image) delete o.image._src; if (o && o.scene) delete o.scene._src;
      });
      return s;
    }
    function bspSubtitlesLoad(list) {
      bspSubtitles = Array.isArray(list) ? list.map(bspNormalizeSubtitle).filter(Boolean).map(bspSubtitleStripBaked) : [];
    }
    function bspSubtitlesExport() {
      return Array.isArray(bspSubtitles) ? JSON.parse(JSON.stringify(bspSubtitles)).map(bspSubtitleStripBaked) : [];
    }
    // Appelé à CHAQUE cran d'un curseur de l'éditeur : le point d'annulation (saveState, qui
    // photographie aussi setlist/chants) n'est posé qu'en FIN de geste (500 ms sans changement).
    // Le faire à chaque cran gelait l'interface → curseurs « instables » qui n'avançaient plus.
    let bspSubtitlesUndoTimer = 0;
    function bspSubtitlesPersist() {
      if (bspSubtitlesUndoTimer) clearTimeout(bspSubtitlesUndoTimer);
      bspSubtitlesUndoTimer = setTimeout(() => { bspSubtitlesUndoTimer = 0; if (typeof saveState === 'function') saveState(); }, 500);
      if (typeof saveToStorageDebounced === 'function') saveToStorageDebounced();
      bspSubtitleLiveRefresh();
      // Setlist : fiches + espace sous-titre suivent les modifications (voir setlist-subtitles.js).
      if (typeof bspSetlistSubOnLibraryChange === 'function') bspSetlistSubOnLibraryChange();
    }

    // ── PRESET ISOLÉ : export/import des SOUS-TITRES SEULS (fichier .json à part) ──
    // Le preset est AUTONOME : il embarque les médias (photos/scènes) référencés par `bank:<id>`,
    // pour que les images survivent à l'import sur une autre machine.
    function bspSubtitlesMediaRefs(list) {
      const ids = new Set();
      const add = (ref) => { if (typeof ref === 'string' && ref.indexOf('bank:') === 0) ids.add(ref.slice(5)); };
      (list || []).forEach((s) => {
        if (!s) return;
        if (s.image) add(s.image.ref);
        if (s.icon) add(s.icon.ref);
        if (s.looks) Object.keys(s.looks).forEach((k) => { const l = s.looks[k]; if (l && l.icon) add(l.icon.ref); });
        if (s.scene) add(s.scene.ref);
        if (s.outputs) Object.keys(s.outputs).forEach((oid) => { const ov = s.outputs[oid] || {}; if (ov.image) add(ov.image.ref); if (ov.scene) add(ov.scene.ref); });
      });
      return Array.from(ids);
    }
    function bspSubtitlesExportPreset() {
      const subs = bspSubtitlesExport();
      const media = [];
      bspSubtitlesMediaRefs(subs).forEach((id) => { const m = (typeof bspMediaGet === 'function') ? bspMediaGet(id) : null; if (m && m.dataUrl) media.push({ id: m.id, name: m.name, type: m.type, dataUrl: m.dataUrl }); });
      const preset = { app: 'Bible Song Pro', kind: 'subtitle', bspSubtitlePreset: 1, exportedAt: Date.now(), count: subs.length, subtitles: subs, media: media };
      try {
        const blob = new Blob([JSON.stringify(preset, null, 2)], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url; a.download = 'EEAM-sous-titres_' + new Date().toISOString().slice(0, 10) + '.eeamsub';
        document.body.appendChild(a); a.click(); a.remove();
        setTimeout(() => URL.revokeObjectURL(url), 30000);
        bspSubToast(bspSubtitleT('subtitle_preset_saved', 'Preset sous-titres exporté') + ' (' + subs.length + ')');
      } catch (e) { bspSubToast(bspSubtitleT('subtitle_preset_err', 'Échec de l’export du preset')); }
    }
    async function bspSubtitlesApplyPreset(data, mode) {
      // ENCODAGE DÉDIÉ : on n'accepte QU'un fichier sous-titres (.eeamsub) — refus d'un autre type.
      if (!data || (data.kind && data.kind !== 'subtitle') || !Array.isArray(data.subtitles)) { bspSubToast(bspSubtitleT('subtitle_preset_bad', 'Fichier de preset invalide (attendu : .eeamsub)')); return; }
      // Restaure les médias en GARDANT leur id (les refs bank:<id> résolvent alors).
      if (Array.isArray(data.media) && typeof bspMediaBank !== 'undefined') {
        for (const m of data.media) {
          if (!m || !m.id || !m.dataUrl || bspMediaBank[m.id]) continue;
          const rec = { id: m.id, name: m.name || 'media', type: m.type === 'video' ? 'video' : 'image', dataUrl: m.dataUrl, size: (m.dataUrl || '').length, createdAt: Date.now() };
          bspMediaBank[m.id] = rec;
          try { if (typeof openDb === 'function') await openDb(); if (typeof idbPut === 'function') await idbPut(STORE_MEDIA, rec); } catch (_) {}
        }
      }
      const incoming = data.subtitles.map(bspNormalizeSubtitle).filter(Boolean);
      if (mode === 'replace') { bspSubtitles = incoming; }
      else { incoming.forEach((s) => { s.id = bspSubtitleUid(); bspSubtitles.push(s); }); } // ajout : ids neufs
      bspSubtitleSelectedId = (mode === 'replace') ? (bspSubtitles[0] && bspSubtitles[0].id) : (incoming[0] && incoming[0].id);
      bspSubtitleWork = null;
      bspSubtitlesPersist();
      bspRenderSubtitleLibrary();
      if (typeof bspPhoneScheduleSyncBroadcast === 'function') bspPhoneScheduleSyncBroadcast();
      bspSubToast(bspSubtitleT('subtitle_preset_loaded', 'Preset chargé') + ' (' + incoming.length + ')');
    }
    // `replace` optionnel (bouton dédié). Par défaut : AJOUT (non destructif).
    function bspSubtitlesImportPreset(replace) {
      const doc = (window.bspSubWindow && window.bspSubWindow.doc()) || document;
      const inp = doc.createElement('input');
      inp.type = 'file'; inp.accept = '.eeamsub,application/json,.json'; inp.style.display = 'none';
      inp.onchange = () => {
        const file = inp.files && inp.files[0]; if (!file) return;
        const reader = new FileReader();
        reader.onload = () => {
          let data; try { data = JSON.parse(reader.result); } catch (_) { bspSubToast(bspSubtitleT('subtitle_preset_bad', 'Fichier de preset invalide')); return; }
          bspSubtitlesApplyPreset(data, replace ? 'replace' : 'append');
        };
        reader.readAsText(file);
      };
      doc.body.appendChild(inp); inp.click(); setTimeout(() => inp.remove(), 1500);
    }
    if (typeof window !== 'undefined') {
      window.bspSubtitlesExportPreset = bspSubtitlesExportPreset;
      window.bspSubtitlesImportPreset = bspSubtitlesImportPreset;
    }
    function bspGetSubtitle(id) { return (Array.isArray(bspSubtitles) ? bspSubtitles.find((x) => x && x.id === id) : null) || null; }

    // ── Diffusion sur la projection RÉELLE (Live + écrans) ──
    // Envoie un message SUBTITLE via le même canal que les UPDATE (broadcastMessage → OBS/écrans/
    // relais). L'affichage (BSP_display) fait l'enchaînement : fondu du verset/chant → sous-titre,
    // et inverse au retour du contenu.
    // Bake les data URL image/scène d'un sous-titre normalisé (diffusion).
    // Travaille sur une COPIE : bspSubtitleMergeForOutput renvoie le modèle D'ORIGINE quand la sortie
    // n'a pas de surcharge — cuire `_src` dessus collait la data URL au modèle (sauvegardée, et
    // prioritaire dans l'aperçu : changer de photo n'avait plus d'effet).
    function bspSubtitleBakeSrc(m) {
      try { m = JSON.parse(JSON.stringify(m)); } catch (_) { m = Object.assign({}, m); }
      if (m.image && m.image.on && m.image.ref && typeof bspResolveMediaRef === 'function') m.image._src = bspResolveMediaRef(m.image.ref) || '';
      if (m.icon && m.icon.mode === 'logo' && m.icon.ref && m.preset && m.preset.id && typeof bspResolveMediaRef === 'function') m.icon._src = bspResolveMediaRef(m.icon.ref) || '';
      if (m.scene && m.scene.type === 'image' && m.scene.ref && typeof bspResolveMediaRef === 'function') m.scene._src = bspResolveMediaRef(m.scene.ref) || '';
      return m;
    }
    // `target` : 'all' (partout, défaut) OU un outputId ('obs' = Live/OBS seul, 'remote_N' = un
    // écran seul). Un message ciblé porte `msg.target` : seul cet affichage y réagit.
    function bspSubtitleBroadcast(action, sub, target) {
      if (typeof broadcastMessage !== 'function') return;
      target = target || 'all';
      const msg = { type: 'SUBTITLE', proto: 1, sender: 'control', ts: Date.now(), action: action };
      if (typeof nextSeq === 'function') msg.seq = nextSeq();
      if (target !== 'all') msg.target = target;
      if ((action === 'show' || action === 'update') && sub) {
        if (target !== 'all') {
          // Play ISOLÉ : on envoie DIRECTEMENT la variante de cette sortie ('obs' = base).
          const m = bspSubtitleBakeSrc(bspSubtitleMergeForOutput(sub, target));
          msg.sub = JSON.parse(JSON.stringify(m));
        } else {
          const norm = bspSubtitleBakeSrc(bspNormalizeSubtitle(sub));
          msg.sub = JSON.parse(JSON.stringify(norm));
          // Partout : chaque écran applique subByOutput[son id] s'il existe, sinon la base.
          if (sub.outputs && Object.keys(sub.outputs).length) {
            const byOut = {};
            Object.keys(sub.outputs).forEach((id) => { byOut[id] = JSON.parse(JSON.stringify(bspSubtitleBakeSrc(bspSubtitleMergeForOutput(sub, id)))); });
            msg.subByOutput = byOut;
          }
        }
      }
      broadcastMessage(msg);
    }
    // Toute modification d'un sous-titre À L'ANTENNE (modèle, couleurs, texte, emplacement, fond…)
    // part vers les écrans sans avoir à le masquer puis le relancer. Message 'update' : l'écran le
    // redessine sur place, et ne rejoue l'entrée que si le modèle a changé.
    const bspSubtitleSentSig = {}; // cible → dernier état envoyé
    let bspSubtitleLiveRefreshTimer = 0;
    function bspSubtitleLiveRefresh() {
      clearTimeout(bspSubtitleLiveRefreshTimer);
      bspSubtitleLiveRefreshTimer = setTimeout(() => {
        let sent = false;
        bspSubtitleLiveEntries().forEach((e) => {
          const sub = bspGetSubtitle(e.id), sig = sub && JSON.stringify(sub);
          if (!sub || bspSubtitleSentSig[e.target] === sig) return;
          bspSubtitleSentSig[e.target] = sig; sent = true;
          bspSubtitleBroadcast('update', sub, e.target);
        });
        if (sent && typeof bspPhoneScheduleSyncBroadcast === 'function') bspPhoneScheduleSyncBroadcast();
      }, 200);
    }
    // Sortie automatique : masque après N secondes, comptées à partir de la fin de l'entrée.
    const bspSubtitleAutoTimers = {};
    function bspSubtitleAutoHide(sub, target) {
      clearTimeout(bspSubtitleAutoTimers[target]); delete bspSubtitleAutoTimers[target];
      if (!sub || !sub.autoHideSec) return;
      let inMs = (sub.anim && sub.anim.inMs) || 0;
      if (sub.preset && sub.preset.id && window.bspLtx) { try { inMs = window.bspLtx.times(sub).inMs; } catch (_) {} }
      bspSubtitleAutoTimers[target] = setTimeout(() => {
        delete bspSubtitleAutoTimers[target];
        const cur = target === 'all' ? bspSubtitleLiveId : bspSubtitleLiveByOutput[target];
        if (cur === sub.id) bspSubtitleHideLive(target);
      }, 300 + inMs + sub.autoHideSec * 1000);
    }
    function bspSubtitleGoLive(id, target) {
      const sub = bspGetSubtitle(id || bspSubtitleSelectedId);
      if (!sub) return;
      target = target || 'all';
      if (target === 'all') bspSubtitleLiveId = sub.id; else bspSubtitleLiveByOutput[target] = sub.id;
      bspSubtitleSentSig[target] = JSON.stringify(sub);
      bspSubtitleBroadcast('show', sub, target);
      bspSubtitleAutoHide(sub, target);
      if (typeof bspSlidesOnSubtitle === 'function') bspSlidesOnSubtitle(target); // le sous-titre remplace la diapo
      if (typeof bspTimerOnOther === 'function') bspTimerOnOther(target); // … et le minuteur à fond plein
      bspSubToast(bspSubtitleT('subtitle_broadcasting', 'Sous-titre diffusé') + (target !== 'all' ? ' — ' + bspSubtitleOutputName(target) : ''));
      bspSubtitleRefreshLiveUi();
      if (typeof bspPhoneScheduleSyncBroadcast === 'function') bspPhoneScheduleSyncBroadcast();
    }
    function bspSubtitleHideLive(target) {
      target = target || 'all';
      if (target === 'all') bspSubtitleLiveId = null; else delete bspSubtitleLiveByOutput[target];
      bspSubtitleAutoHide(null, target);
      bspSubtitleBroadcast('hide', null, target);
      bspSubToast(bspSubtitleT('subtitle_hidden', 'Sous-titre masqué'));
      bspSubtitleRefreshLiveUi();
      if (typeof bspPhoneScheduleSyncBroadcast === 'function') bspPhoneScheduleSyncBroadcast();
    }
    // Sous-titre actuellement live pour une cible ('all' ou un outputId).
    function bspSubtitleLiveFor(target) {
      target = target || 'all';
      return target === 'all' ? bspSubtitleLiveId : (bspSubtitleLiveByOutput[target] || null);
    }
    // Bascule : play(ON) = diffuser sur la cible ; play(OFF) = masquer sur la cible.
    function bspSubtitleToggleLive(id, target) {
      const wanted = id || bspSubtitleSelectedId;
      if (bspSubtitleLiveFor(target) === wanted) bspSubtitleHideLive(target);
      else bspSubtitleGoLive(wanted, target);
    }
    // ── « À L'ANTENNE » : ce qui est RÉELLEMENT diffusé, quel que soit le sous-titre ouvert ──
    // Une entrée par cible : 'all' (Live = partout) puis chaque play isolé (outputId).
    function bspSubtitleLiveEntries() {
      const out = [];
      if (bspSubtitleLiveId) out.push({ target: 'all', id: bspSubtitleLiveId });
      Object.keys(bspSubtitleLiveByOutput || {}).forEach((tg) => {
        if (bspSubtitleLiveByOutput[tg]) out.push({ target: tg, id: bspSubtitleLiveByOutput[tg] });
      });
      return out;
    }
    function bspSubtitleAnyLive() { return bspSubtitleLiveEntries().length > 0; }
    // Masque TOUS les sous-titres de TOUTES les sorties (un seul message non ciblé : chaque écran
    // masque le sien, play isolé compris).
    function bspSubtitleHideAll(opts) {
      opts = opts || {};
      if (!bspSubtitleAnyLive()) return false;
      bspSubtitleLiveId = null;
      Object.keys(bspSubtitleLiveByOutput).forEach((k) => { delete bspSubtitleLiveByOutput[k]; });
      bspSubtitleBroadcast('hide', null, 'all');
      if (!opts.silent && typeof showToast === 'function') showToast(bspSubtitleT('subtitle_all_hidden', 'Sous-titres masqués'));
      bspSubtitleRefreshLiveUi();
      if (typeof bspPhoneScheduleSyncBroadcast === 'function') bspPhoneScheduleSyncBroadcast();
      return true;
    }
    // Un nouveau contenu (verset/chant) part à l'antenne : les écrans font SORTIR le sous-titre
    // GLOBAL (enchaînement sous-titre → contenu, cf. BSP_display). On reflète cet état, sinon la
    // barre « À l'antenne » et le bouton Live le croiraient encore affiché. Les plays isolés restent.
    function bspSubtitleOnContentUpdate() {
      if (!bspSubtitleLiveId) return;
      bspSubtitleLiveId = null;
      bspSubtitleRefreshLiveUi();
      if (typeof bspPhoneScheduleSyncBroadcast === 'function') bspPhoneScheduleSyncBroadcast();
    }
    // L'opérateur PROJETTE un nouveau verset/chant (action volontaire — projectLive(true)) : les
    // sous-titres joués en ISOLÉ sur un écran sont remplacés par ce contenu, comme le Live global.
    // (Les renvois automatiques du même verset — battement, resync, réglages — passent par
    // postUpdate sans cet appel : le play isolé reste alors affiché, cf. fix #5.)
    function bspSubtitleHideIsolatedForContent() {
      const targets = Object.keys(bspSubtitleLiveByOutput || {}).filter((k) => bspSubtitleLiveByOutput[k]);
      if (!targets.length) return false;
      targets.forEach((tg) => { delete bspSubtitleLiveByOutput[tg]; bspSubtitleBroadcast('hide', null, tg); });
      bspSubtitleRefreshLiveUi();
      if (typeof bspPhoneScheduleSyncBroadcast === 'function') bspPhoneScheduleSyncBroadcast();
      return true;
    }
    window.bspSubtitleHideIsolatedForContent = bspSubtitleHideIsolatedForContent;
    function bspSubtitleShortName(id) {
      const sub = bspGetSubtitle(id);
      if (!sub) return '—';
      return bspSubtitleTypeLabel(sub.type) + ' — ' + (sub.value || sub.label || '—');
    }
    // En haut de la colonne de gauche : UN bouton « Tout arrêter » (actif dès qu'un sous-titre est
    // à l'antenne, sur n'importe quelle sortie). L'arrêt d'UN sous-titre se fait sur sa ligne.
    function bspRenderSubtitleOnAir() {
      const el = bspStEl('subtitle-onair');
      if (!el) return;
      const n = bspSubtitleLiveEntries().length;
      el.innerHTML = '';
      el.classList.toggle('is-on', n > 0);
      const b = document.createElement('button');
      b.type = 'button'; b.className = 'oa-stopall';
      b.disabled = !n;
      b.textContent = n ? ('■ ' + bspSubtitleT('subtitle_onair_cut_all', 'Tout arrêter') + (n > 1 ? ' (' + n + ')' : ''))
        : bspSubtitleT('subtitle_onair_none', 'Rien à l’antenne');
      b.title = n ? bspSubtitleT('subtitle_onair_cut_all_title', 'Arrêter tous les sous-titres sur toutes les sorties') : '';
      b.onclick = () => bspSubtitleHideAll();
      el.appendChild(b);
    }
    // Rafraîchit l'état LIVE (barre, badges de la liste, boutons de l'éditeur) SANS reconstruire
    // l'éditeur (pas de perte de saisie / d'aperçu en cours).
    function bspSubtitleRefreshLiveUi() {
      bspRenderSubtitleOnAir();
      bspSubtitleRenderListBadges();
      if (typeof bspSubtitleEditorLiveRefresh === 'function') { try { bspSubtitleEditorLiveRefresh(); } catch (_) {} }
      if (typeof bspSetlistSubOnLiveChange === 'function') { try { bspSetlistSubOnLiveChange(); } catch (_) {} }
    }
    function bspSubtitleRenderListBadges() {
      const listEl = bspStEl('subtitle-lib-list');
      if (!listEl) return;
      const entries = bspSubtitleLiveEntries();
      listEl.querySelectorAll('.bsp-st-row').forEach((row) => {
        const old = row.querySelector('.bsp-st-stops');
        if (old) old.remove();
        const mine = entries.filter((e) => e.id === row.dataset.subId);
        row.classList.toggle('is-live', mine.length > 0);
        if (!mine.length) return;
        const meta = row.querySelector('.meta');
        if (!meta) return;
        const box = document.createElement('div');
        box.className = 'bsp-st-stops';
        mine.forEach((e) => {
          const b = document.createElement('button');
          b.type = 'button'; b.className = 'bsp-st-stop';
          // Une seule sortie : « Arrêter » + où ; plusieurs : le nom de chaque sortie.
          const where = (e.target === 'all') ? bspSubtitleT('subtitle_target_all_short', 'Partout') : bspSubtitleOutputName(e.target); // court : colonne étroite
          b.textContent = '■ ' + (mine.length === 1 ? bspSubtitleT('subtitle_stop', 'Arrêter') + ' · ' : '') + where;
          b.title = bspSubtitleT('subtitle_onair_cut_title', 'Arrêter sur cette sortie') + ' — ' + bspSubtitleOutputName(e.target);
          b.onclick = (ev) => { ev.stopPropagation(); bspSubtitleHideLive(e.target); };
          box.appendChild(b);
        });
        row.appendChild(box); // ligne pleine largeur sous le sous-titre
      });
    }
    window.bspSubtitleHideAll = bspSubtitleHideAll;
    window.bspSubtitleAnyLive = bspSubtitleAnyLive;
    window.bspSubtitleOnContentUpdate = bspSubtitleOnContentUpdate;

    function bspSubtitleOutputName(id) {
      if (id === 'all') return bspSubtitleT('subtitle_target_all', 'Tous les écrans');
      if (id === 'obs') return bspSubtitleT('subtitle_output_live', 'Live');
      return (typeof bspDesignTargetLabel === 'function' ? bspDesignTargetLabel(id) : id);
    }
    window.bspSubtitleGoLive = bspSubtitleGoLive;
    window.bspSubtitleHideLive = bspSubtitleHideLive;
    window.bspSubtitleToggleLive = bspSubtitleToggleLive;

    // ── CRUD ──────────────────────────────────────────────────────────────────────
    function bspAddSubtitle(type) {
      if (!Array.isArray(bspSubtitles)) bspSubtitles = [];
      const t = BSP_SUBTITLE_TYPES.indexOf(type) !== -1 ? type : 'note';
      const s = bspNormalizeSubtitle({ type: t, colors: bspSubtitleTypeColors(t) });
      bspSubtitles.push(s);
      bspSubtitleSelectedId = s.id;
      bspSubtitlesPersist();
      bspRenderSubtitleLibrary();
      return s;
    }
    // Duplique un sous-titre (design + anim + surcharges par sortie), nouvelle id, inséré juste
    // après l'original et sélectionné — pour re-servir la même config et juste changer la catégorie.
    function bspSubtitleDuplicate(id) {
      const i = bspSubtitles.findIndex((x) => x && x.id === id);
      if (i === -1) return null;
      let clone;
      try { clone = JSON.parse(JSON.stringify(bspSubtitles[i])); } catch (_) { clone = Object.assign({}, bspSubtitles[i]); }
      clone.id = bspSubtitleUid();
      const s = bspNormalizeSubtitle(clone);
      bspSubtitles.splice(i + 1, 0, s);
      bspSubtitleSelectedId = s.id;
      bspSubtitleWork = null;
      bspSubtitlesPersist();
      bspRenderSubtitleLibrary();
      return s;
    }
    // Change la CATÉGORIE d'un sous-titre : applique la couleur signature de la catégorie et, si le
    // libellé était celui par défaut de l'ancienne catégorie, le met à jour.
    function bspSubtitleSetType(baseSub, newType) {
      if (!baseSub || BSP_SUBTITLE_TYPES.indexOf(newType) === -1) return;
      const oldDefaultLabel = bspSubtitleTypeLabel(baseSub.type);
      baseSub.type = newType;
      if (!baseSub.label || baseSub.label === oldDefaultLabel) baseSub.label = bspSubtitleTypeLabel(newType);
      baseSub.colors = bspSubtitleTypeColors(newType);
      bspSubtitleWork = null;
      bspSubtitlesPersist();
      bspRenderSubtitleLibrary();
    }
    function bspDeleteSubtitleNow(id) {
      const i = bspSubtitles.findIndex((x) => x && x.id === id);
      if (i === -1) return;
      bspSubtitles.splice(i, 1);
      if (bspSubtitleSelectedId === id) { bspSubtitleSelectedId = bspSubtitles.length ? bspSubtitles[0].id : null; bspSubtitleWork = null; }
      if (typeof bspSetlistSubOnLibraryDelete === 'function') bspSetlistSubOnLibraryDelete(id);
      bspSubtitlesPersist();
      bspRenderSubtitleLibrary();
    }
    // Suppression AVEC confirmation (pop-up d'avertissement — action irréversible).
    function bspDeleteSubtitle(id) {
      const sub = bspGetSubtitle(id);
      if (!sub) return;
      const name = (sub.value || sub.label || bspSubtitleTypeLabel(sub.type) || '').toString().slice(0, 60);
      const title = bspSubtitleT('subtitle_delete_title', 'Supprimer ce sous-titre ?');
      const msg = bspSubtitleT('subtitle_delete_confirm', 'Cette action est irréversible.') + (name ? ('\n\n« ' + name + ' »') : '');
      if (window.bspSubWindow && window.bspSubWindow.confirm(title, msg, bspSubtitleT('common_delete', 'Supprimer'), () => bspDeleteSubtitleNow(id))) return;
      if (typeof showConfirm === 'function') {
        showConfirm(title, msg, (ok) => { if (ok) bspDeleteSubtitleNow(id); });
        // La modale de confirmation partage le z-index de la modale sous-titres : on la met AU-DESSUS.
        const cm = document.getElementById('confirmModal'); if (cm) cm.style.zIndex = '3000';
      } else if (typeof window !== 'undefined' && window.confirm) {
        if (window.confirm(title + '\n' + msg)) bspDeleteSubtitleNow(id);
      } else {
        bspDeleteSubtitleNow(id);
      }
    }
    function bspSelectSubtitle(id) { bspSubtitleSelectedId = id; bspRenderSubtitleLibrary(); }
    // Réordonne la LISTE : place le sous-titre `fromId` à l'emplacement de `toId` (glisser-déposer).
    function bspReorderSubtitle(fromId, toId) {
      if (!fromId || !toId || fromId === toId) return;
      const fi = bspSubtitles.findIndex((x) => x && x.id === fromId);
      const ti = bspSubtitles.findIndex((x) => x && x.id === toId);
      if (fi === -1 || ti === -1) return;
      const [moved] = bspSubtitles.splice(fi, 1);
      const ti2 = bspSubtitles.findIndex((x) => x && x.id === toId);
      bspSubtitles.splice(fi < ti ? ti2 + 1 : ti2, 0, moved); // vers le bas → après la cible ; vers le haut → avant
      bspSubtitlesPersist();
      bspRenderSubtitleLibrary();
      if (typeof bspPhoneScheduleSyncBroadcast === 'function') bspPhoneScheduleSyncBroadcast();
    }

    // ── Rendu de la carte lower-third (réutilisé par l'aperçu ; l'étape 2 le réutilisera pour
    //    l'affichage réel). Retourne un élément positionné dans un « stage » 16:9. ──
    function bspSubtitleCardHtml(sub) {
      const c = sub.colors || bspSubtitleDefaultColors();
      const esc = (s) => String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
      const scale = sub.scale || 1;
      // Formatage SÉPARÉ Libellé (lf) / Texte (vf) : taille, gras, italique, casse, alignement.
      const fmt = sub.fmt || {};
      const lf = fmt.label || { size: 20, bold: true, italic: false, transform: 'upper', align: 'left' };
      const vf = fmt.value || { size: 48, bold: true, italic: false, transform: 'none', align: 'left' };
      const caseCss = (tr) => tr === 'upper' ? 'text-transform:uppercase;' : (tr === 'lower' ? 'text-transform:lowercase;' : 'text-transform:none;');
      const lSize = Math.max(6, (lf.size || 20) * scale);
      const vSize = Math.max(6, (vf.size || 48) * scale);
      const p = sub.pad || { top: 14, right: 26, bottom: 14, left: 26 };
      const padCss = `${p.top * scale}px ${p.right * scale}px ${p.bottom * scale}px ${p.left * scale}px`;
      const ff = sub.fontFamily ? `font-family:${sub.fontFamily};` : '';
      const align = vf.align || 'left'; // alignement « conteneur » = celui du Texte
      const ws = sub.wrap ? 'normal' : 'nowrap';
      const sh = sub.shadow || {};
      const shOn = sh.on !== false;
      const shCol = sh.color || '#000000CC';
      const txtShadow = shOn ? `text-shadow:${(sh.x || 0) * scale}px ${(sh.y || 0) * scale}px ${(sh.blur || 0) * scale}px ${shCol};` : '';
      const boxShadow = shOn ? `box-shadow:${(sh.x || 0) * scale}px ${(sh.y || 0) * scale}px ${((sh.blur || 0) + 6) * scale}px ${shCol};` : '';
      const label = esc(sub.label);
      const rawVal = (sub.value != null ? String(sub.value) : '');
      const value = rawVal ? esc(rawVal).replace(/\n/g, '<br>') : `<span style="opacity:.4">${esc(bspSubtitleT('subtitle_value_ph', 'Texte…'))}</span>`;
      const lStyle = `margin:0;color:${c.label};font-size:${lSize}px;font-weight:${lf.bold ? 800 : 400};font-style:${lf.italic ? 'italic' : 'normal'};${caseCss(lf.transform)}text-align:${lf.align || 'left'};letter-spacing:.04em;line-height:1.15;${ff}${txtShadow}`;
      const vStyle = `margin:0;color:${c.value};font-size:${vSize}px;font-weight:${vf.bold ? 800 : 400};font-style:${vf.italic ? 'italic' : 'normal'};${caseCss(vf.transform)}text-align:${vf.align || 'left'};line-height:1.18;${ff}${txtShadow}`;
      const labelHtml = label ? `<div data-sub-el="label" style="${lStyle}">${label}</div>` : '';
      const valueHtml = `<div data-sub-el="value" style="${vStyle}">${value}</div>`;
      // Coins arrondis de la plaque de fond (uniforme OU par coin, × échelle).
      const rd = sub.radius || { uniform: true, all: 0, tl: 0, tr: 0, br: 0, bl: 0 };
      const brad = rd.uniform
        ? `border-radius:${(rd.all || 0) * scale}px;`
        : `border-radius:${(rd.tl || 0) * scale}px ${(rd.tr || 0) * scale}px ${(rd.br || 0) * scale}px ${(rd.bl || 0) * scale}px;`;
      // Avec une photo, le texte ne doit plus être bridé à 70% de LUI-MÊME (dans un flex
      // shrink-to-fit la plaque se retrouvait rognée) : on laisse la plaque prendre tout le
      // texte et on plafonne au niveau du conteneur photo.
      const imgOn = !!(sub.image && sub.image.on);
      const maxW = imgOn ? '100%' : '70%';
      const base = `display:inline-block;max-width:${maxW};text-align:${align};white-space:${ws};box-sizing:border-box;`;
      // La PLAQUE de fond est une couche À PART (`data-sub-el="bg"`), absolue DERRIÈRE le contenu :
      // elle peut donc s'animer indépendamment (sans masquer le texte) et le mode segmenté la
      // trouve comme n'importe quel autre élément. Le contenu est un frère au-dessus (z-index 1).
      const plateWrap = (contentHtml) => `<div style="${base}position:relative;padding:${padCss}"><div data-sub-el="bg" style="position:absolute;inset:0;background:${c.bg};${brad}${boxShadow};z-index:0"></div><div style="position:relative;z-index:1;text-align:${align}">${contentHtml}</div></div>`;
      let inner;
      if (sub.style === 'bar') {
        const barW = Math.max(3, 6 * scale);
        inner = plateWrap(`<div style="display:flex;align-items:stretch;gap:${Math.round(12 * scale)}px;text-align:${align}"><div data-sub-el="accent" style="flex:none;width:${barW}px;background:${c.accent};border-radius:${Math.round(barW / 2)}px"></div><div style="min-width:0">${labelHtml}${valueHtml}</div></div>`);
      } else if (sub.style === 'box') {
        // 'box' : pas de plaque unifiée (chip libellé + chip texte, chacun son fond).
        const lbox = label ? `<div data-sub-el="label" style="display:inline-block;background:${c.accent};color:${c.label};font-size:${lSize}px;font-weight:${lf.bold ? 800 : 400};font-style:${lf.italic ? 'italic' : 'normal'};${caseCss(lf.transform)}letter-spacing:.04em;padding:${Math.round(4 * scale)}px ${Math.round(12 * scale)}px;${brad}${ff}${boxShadow}">${label}</div>` : '';
        inner = `<div style="${base}text-align:${align}">${lbox}<div data-sub-el="value" style="${vStyle};background:${c.bg};padding:${padCss};display:inline-block;${brad}${boxShadow}">${value}</div></div>`;
      } else if (sub.style === 'underline') {
        const uW = Math.max(2, 4 * scale);
        inner = plateWrap(`${labelHtml}<div style="display:inline-block"><div data-sub-el="value" style="${vStyle}">${value}</div><div data-sub-el="accent" style="height:${uW}px;background:${c.accent};margin-top:${Math.round(3 * scale)}px;border-radius:${uW}px"></div></div>`);
      } else {
        inner = plateWrap(`${labelHtml}${valueHtml}`);
      }
      // Vignette photo (cercle) — au-dessus / gauche / droite du texte. `_src` = data URL
      // embarquée (diffusion) ; sinon on résout la réf. banque (aperçu panneau). Fond
      // derrière la photo réglable, VIDE = transparent (PNG détourés).
      const img = sub.image || {};
      if (img.on) {
        // Panneau : la photo CHOISIE (réf. banque) prime ; `_src` ne sert qu'à l'affichage, qui n'a
        // pas la banque. (Un `_src` resté collé faisait que changer de photo ne changeait rien.)
        const src = ((typeof bspResolveMediaRef === 'function' && img.ref) ? bspResolveMediaRef(img.ref) : '') || img._src || '';
        const sz = Math.max(20, (img.size || 120) * scale);
        const bg = img.bg ? img.bg : 'transparent';
        const media = src
          ? `<img src="${src}" alt="" style="width:100%;height:100%;object-fit:cover;display:block">`
          : `<div style="width:100%;height:100%;display:flex;align-items:center;justify-content:center;color:rgba(255,255,255,.55);font-size:${Math.round(sz * 0.42)}px">👤</div>`;
        const avatar = `<div data-sub-el="image" style="flex:none;width:${sz}px;height:${sz}px;border-radius:50%;overflow:hidden;background:${bg};${boxShadow}">${media}</div>`;
        const gap = Math.round(18 * scale);
        if (img.position === 'above') {
          const ai = align === 'right' ? 'flex-end' : (align === 'center' ? 'center' : 'flex-start');
          // La colonne se dimensionne au contenu (texte), la plaque prend donc toute sa largeur ;
          // on plafonne au conteneur (78% du canvas) au lieu de brider la plaque à 70% d'elle-même.
          return `<div style="display:inline-flex;flex-direction:column;gap:${gap}px;align-items:${ai};max-width:78%">${avatar}${inner}</div>`;
        }
        const parts = img.position === 'right' ? (inner + avatar) : (avatar + inner);
        return `<div style="display:inline-flex;gap:${gap}px;align-items:center;max-width:84%">${parts}</div>`;
      }
      return inner;
    }

    // Style CSS du fond de SCÈNE plein cadre (couleur / dégradé / image). `_src` = data URL
    // embarquée (diffusion) ; sinon on résout la réf. banque (aperçu panneau). L'opacité du
    // calque est appliquée à part (transparence globale).
    function bspSubtitleSceneStyle(scene) {
      if (!scene || scene.type === 'none') return '';
      let bg = '';
      if (scene.type === 'solid') bg = `background:${scene.color};`;
      else if (scene.type === 'gradient') bg = `background:linear-gradient(${scene.gradAngle || 0}deg, ${scene.gradFrom}, ${scene.gradTo});`;
      else if (scene.type === 'image') {
        const src = ((typeof bspResolveMediaRef === 'function' && scene.ref) ? bspResolveMediaRef(scene.ref) : '') || scene._src || '';
        if (src) bg = `background:url("${src}") center/${scene.fit === 'contain' ? 'contain' : 'cover'} no-repeat;`;
      }
      if (!bg) return '';
      const op = (scene.opacity == null ? 100 : scene.opacity) / 100;
      return `${bg}opacity:${op};`;
    }

    // Élément « carte » (racine du lower-third) dans un stage rendu — à travers le conteneur
    // positionné `[data-sub-card]` (le calque de scène est un frère derrière, on ne l'anime pas ici).
    function bspSubtitleCardEl(stageEl) {
      if (!stageEl) return null;
      const host = stageEl.querySelector('[data-sub-card]');
      return host ? host.firstElementChild : null;
    }

    // Sections repliables de l'éditeur : clic sur le titre. L'état est mémorisé (localStorage) pour
    // survivre aux re-rendus de l'éditeur (fréquents) et aux redémarrages.
    const BSP_ST_COLLAPSE_KEY = 'bsp-st-collapsed-v1';
    let bspStCollapsed = null;
    function bspStCollapsedMap() {
      if (bspStCollapsed) return bspStCollapsed;
      try { bspStCollapsed = JSON.parse(localStorage.getItem(BSP_ST_COLLAPSE_KEY) || '{}') || {}; } catch (_) { bspStCollapsed = {}; }
      return bspStCollapsed;
    }
    function bspSubtitleMakeCollapsible(container, head, key) {
      if (!container || !head) return;
      const chev = document.createElement('span'); chev.className = 'chev'; chev.setAttribute('aria-hidden', 'true');
      head.appendChild(chev);
      head.setAttribute('role', 'button'); head.tabIndex = 0;
      const apply = (c) => { container.classList.toggle('collapsed', !!c); head.setAttribute('aria-expanded', c ? 'false' : 'true'); };
      apply(bspStCollapsedMap()[key]);
      const toggle = () => {
        const map = bspStCollapsedMap(); map[key] = !map[key]; if (!map[key]) delete map[key];
        try { localStorage.setItem(BSP_ST_COLLAPSE_KEY, JSON.stringify(map)); } catch (_) {}
        apply(map[key]);
      };
      head.addEventListener('click', toggle);
      head.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); toggle(); } });
    }

    // Adapte la carte quand l'espace manque (texte long, grande taille, écran étroit) :
    //   1) passe à la ligne (si « Retour à la ligne » est désactivé, le texte débordait et était
    //      COUPÉ : augmenter la taille semblait « ne rien faire ») ;
    //   2) seulement si ça ne tient toujours pas, réduit la police par paliers — avec un PLANCHER
    //      à 60 % de la taille réglée, pour ne jamais devenir illisible.
    // Mesures en px LOGIQUES du canvas 1920×1080 (offsetWidth/scrollWidth ignorent la mise à
    // l'échelle CSS). Stage détaché/caché → mesures nulles → rien n'est touché.
    function bspSubtitleFitCard(host, edge) {
      const card = host && host.firstElementChild;
      if (!card || !card.offsetWidth) return;
      const availW = 1920 - (edge || 0) * 2;
      const availH = Math.round(1080 * 0.5);
      const boxes = [card].concat(Array.from(card.querySelectorAll('div')));
      const overflowing = () => card.offsetWidth > availW + 1 || card.offsetHeight > availH + 1 ||
        boxes.some((b) => b.scrollWidth > b.clientWidth + 2);
      if (!overflowing()) return;
      boxes.forEach((b) => { if (b.style.whiteSpace === 'nowrap') b.style.whiteSpace = 'normal'; });
      if (!overflowing()) return;
      const texts = Array.from(card.querySelectorAll('[data-sub-el="label"],[data-sub-el="value"]'));
      const orig = texts.map((el) => parseFloat(el.style.fontSize) || 0);
      for (let k = 0.92; k >= 0.6; k -= 0.08) {
        texts.forEach((el, i) => { if (orig[i]) el.style.fontSize = (orig[i] * k).toFixed(1) + 'px'; });
        if (!overflowing()) return;
      }
    }

    // Rend un sous-titre dans un « stage » 16:9 : canvas logique 1920×1080 (mêmes px que
    // l'affichage réel), avec le fond de scène DERRIÈRE (z-index 0) et la carte positionnée
    // DEVANT (z-index 1). Mis à l'échelle pour tenir dans le stage. Réutilisé par l'aperçu ET
    // par l'affichage de projection.
    function bspSubtitleRenderStage(stageEl, sub) {
      if (!stageEl) return;
      stageEl.innerHTML = '';
      const [v, h] = String(sub.position || 'bot-left').split('-');
      const vy = v === 'top' ? 'flex-start' : (v === 'mid' ? 'center' : 'flex-end');
      const hx = h === 'left' ? 'flex-start' : (h === 'right' ? 'flex-end' : 'center');
      const EDGE = 56; // marge écran pour ne pas coller aux bords
      // Fond de scène : PLEIN CADRE — remplit tout le stage/overlay (pas seulement le canvas 16:9),
      // pour couvrir l'écran quelle que soit sa résolution/ratio. Placé DERRIÈRE le canvas.
      const sceneStyle = bspSubtitleSceneStyle(sub.scene);
      const onCard = !!(sub.scene && sub.scene.extent === 'card'); // fond limité au sous-titre
      if (sceneStyle && !onCard) {
        const scene = document.createElement('div');
        scene.setAttribute('data-sub-scene', '');
        scene.style.cssText = `position:absolute;inset:0;z-index:0;${sceneStyle}`;
        stageEl.appendChild(scene);
      }
      // Canvas logique 1920×1080 (pour positionner la carte), mis à l'échelle par la largeur.
      const canvas = document.createElement('div');
      canvas.style.cssText = 'position:absolute;top:0;left:0;width:1920px;height:1080px;transform-origin:top left;z-index:1';
      const host = document.createElement('div');
      host.setAttribute('data-sub-card', '');
      host.style.cssText = `position:absolute;inset:0;display:flex;justify-content:${hx};align-items:${vy};padding:${EDGE}px;box-sizing:border-box`;
      const animated = (sub.preset && sub.preset.id && window.bspLtx) ? window.bspLtx.card(sub, (sceneStyle && onCard) ? [1600, 800] : [1700, 860]) : null;
      if (animated) { host.style.padding = '110px'; host.appendChild(animated); }
      else host.innerHTML = bspSubtitleCardHtml(sub);
      canvas.appendChild(host);
      stageEl.appendChild(canvas);
      if (animated) animated._ltx.settle(); // mesurable seulement une fois posé dans la page
      else bspSubtitleFitCard(host, EDGE);
      const cardEl = host.firstElementChild;
      if (sceneStyle && onCard && cardEl) {
        const back = document.createElement('div');
        back.setAttribute('data-sub-scene', '');
        back.style.cssText = `position:absolute;inset:-36px -44px;z-index:-1;border-radius:14px;${sceneStyle}`;
        cardEl.style.position = 'relative'; cardEl.style.isolation = 'isolate';
        cardEl.insertBefore(back, cardEl.firstChild);
      }
      const fit = () => { const w = stageEl.clientWidth || 1; canvas.style.transform = `scale(${w / 1920})`; };
      fit();
      requestAnimationFrame(fit);
    }

    // Anime la CARTE (indépendant de la mise à l'échelle du canvas). direction 'in' = caché→montré
    // (entrée), 'out' = montré→caché (sortie). Retourne l'Animation (Web Animations API).
    function bspSubtitleAnimate(el, template, direction, ms, delay) {
      if (!el || typeof el.animate !== 'function') return null;
      const tpl = BSP_SUB_ANIMS[template] || BSP_SUB_ANIMS.fade;
      const base = { opacity: 1, transform: 'none', filter: 'blur(0px)' };
      const shown = Object.assign({}, base, tpl.shown || {});
      const hidden = Object.assign({}, base, tpl.hidden || {});
      const from = direction === 'in' ? hidden : shown;
      const to = direction === 'in' ? shown : hidden;
      const easing = direction === 'in' ? (tpl.inEase || 'ease') : (tpl.outEase || 'ease');
      return el.animate([from, to], { duration: Math.max(0, Number(ms) || 0), delay: Math.max(0, Number(delay) || 0), easing, fill: 'both' });
    }

    // Joue l'animation d'un sous-titre sur sa carte, selon le MODULE : 'global' (toute la carte)
    // ou 'segmented' (accent → libellé → texte, chacun sa propre anim/durée, EN SÉQUENCE ; ordre
    // inversé en sortie). Retourne la durée totale (ms) — utile pour enchaîner. Réutilisé par
    // l'aperçu ET (étape 2) par l'affichage réel.
    // `maxMs` (facultatif) : durée maximale de la sortie d'un modèle animé (contenu en attente).
    function bspSubtitlePlaySequence(cardEl, sub, direction, maxMs) {
      if (!cardEl) return 0;
      const animatedMs = cardEl._ltx ? window.bspLtx.play(cardEl, direction === 'in' ? 1 : -1, maxMs) : null;
      let sceneMs = 0;
      // Fond de scène plein cadre : fondu global (opacité → son opacité réglée), en parallèle
      // de l'animation de la carte, quel que soit le mode.
      const host = (cardEl.closest && cardEl.closest('[data-sub-card]')) || null;
      const canvasEl = host && host.parentElement;
      const stageForScene = canvasEl && canvasEl.parentElement; // le fond de scène est frère du canvas
      const sceneEl = stageForScene && stageForScene.querySelector('[data-sub-scene]');
      if (sceneEl && typeof sceneEl.animate === 'function') {
        const sc = sub.scene || {};
        const op = (sc.opacity == null ? 100 : sc.opacity) / 100;
        // Fondu du fond de scène : durées PROPRES (scene.fadeInMs / fadeOutMs), réglées dans les
        // paramètres d'animation — indépendantes de l'anim de la carte.
        const fadeMs = direction === 'in' ? (sc.fadeInMs != null ? sc.fadeInMs : 400) : (sc.fadeOutMs != null ? sc.fadeOutMs : 400);
        sceneMs = Math.max(0, Number(fadeMs) || 0);
        if (animatedMs != null && maxMs) sceneMs = Math.min(sceneMs, maxMs);
        // Modèle animé : à la sortie, le fond s'en va EN DERNIER (il finit avec le texte).
        const wait = (animatedMs != null && direction === 'out') ? Math.max(0, animatedMs - sceneMs) : 0;
        sceneEl.animate(direction === 'in' ? [{ opacity: 0 }, { opacity: op }] : [{ opacity: op }, { opacity: 0 }],
          { duration: sceneMs, delay: wait, easing: animatedMs != null ? 'ease-in-out' : BSP_SUB_EASE_OUT, fill: 'both' });
      }
      if (animatedMs != null) return Math.max(animatedMs, sceneMs);
      if (sub.animMode === 'segmented') {
        const seg = sub.seg || {};
        // Ordre d'apparition CHOISI (seg.order) ; à défaut, l'ordre par défaut. Inversé en sortie.
        const orderIn = (Array.isArray(seg.order) && seg.order.length) ? seg.order.slice() : ['bg', 'image', 'accent', 'label', 'value'];
        const order = direction === 'in' ? orderIn : orderIn.slice().reverse();
        let cursor = 0;
        order.forEach((k) => {
          const el = cardEl.querySelector('[data-sub-el="' + k + '"]');
          if (!el) return;
          const spec = seg[k] || {};
          const ms = direction === 'in' ? spec.inMs : spec.outMs;
          bspSubtitleAnimate(el, spec.template, direction, ms, cursor);
          cursor += Math.max(0, Number(ms) || 0); // l'un après l'autre
        });
        cardEl.style.opacity = '1'; cardEl.style.transform = 'none';
        return cursor;
      }
      const a = sub.anim || {};
      const ms = direction === 'in' ? a.inMs : a.outMs;
      bspSubtitleAnimate(cardEl, a.template, direction, ms);
      return Math.max(0, Number(ms) || 0);
    }

    // Lecteur d'aperçu : rejoue l'animation d'ENTRÉE, tient un court instant, puis l'animation de
    // SORTIE — « l'animation se joue et disparaît ». Réutilisé par le bouton Aperçu du modal.
    function bspSubtitlePlayPreview(stageEl, sub) {
      if (!stageEl || !sub) return;
      if (bspSubtitlePreviewTimer) { clearTimeout(bspSubtitlePreviewTimer); bspSubtitlePreviewTimer = 0; }
      bspSubtitleRenderStage(stageEl, sub);
      const card = bspSubtitleCardEl(stageEl);
      if (!card) return;
      const holdMs = 1400;
      const inTotal = bspSubtitlePlaySequence(card, sub, 'in');
      bspSubtitlePreviewTimer = setTimeout(() => { bspSubtitlePlaySequence(card, sub, 'out'); }, inTotal + holdMs);
    }

    // Aperçu EN BASCULE (ON/OFF) : ON = joue l'ENTRÉE et laisse affiché ; OFF = joue la SORTIE.
    // Permet de voir séparément l'entrée puis la sortie (demande utilisateur). `btn` est restylé.
    function bspSubtitlePreviewToggle(stageEl, sub, btn) {
      if (!stageEl || !sub) return;
      if (bspSubtitlePreviewTimer) { clearTimeout(bspSubtitlePreviewTimer); bspSubtitlePreviewTimer = 0; }
      if (!bspSubtitlePreviewOn) {
        bspSubtitleRenderStage(stageEl, sub);
        const card = bspSubtitleCardEl(stageEl);
        if (card) bspSubtitlePlaySequence(card, sub, 'in');
        bspSubtitlePreviewOn = true;
      } else {
        const card = bspSubtitleCardEl(stageEl);
        if (card) bspSubtitlePlaySequence(card, sub, 'out');
        bspSubtitlePreviewOn = false;
      }
      if (btn) bspStyleSubtitlePreviewBtn(btn);
    }
    // Habillage des boutons Aperçu / Diffuser — DEUX couleurs distinctes, état ON/OFF lisible.
    function bspStyleSubtitlePreviewBtn(btn) {
      btn.className = 'bsp-st-btn preview' + (bspSubtitlePreviewOn ? ' on' : '');
      btn.textContent = (bspSubtitlePreviewOn ? '■ ' : '▶ ') + bspSubtitleT(bspSubtitlePreviewOn ? 'subtitle_preview_off' : 'subtitle_preview_on', bspSubtitlePreviewOn ? 'Aperçu : sortie' : 'Aperçu : entrée');
    }
    // otherLiveId : un AUTRE sous-titre est diffusé partout → le bouton devient « Remplacer ».
    function bspStyleSubtitleLiveBtn(btn, isLive, otherLiveId) {
      btn.className = 'bsp-st-btn live' + (isLive ? ' on' : '') + (otherLiveId ? ' swap' : '');
      if (otherLiveId) {
        btn.textContent = '⇄ ' + bspSubtitleT('subtitle_live_replace', 'Live : remplacer');
        btn.title = bspSubtitleT('subtitle_live_replace_title', 'Remplace le sous-titre diffusé :') + ' ' + bspSubtitleShortName(otherLiveId);
        return;
      }
      btn.title = '';
      btn.textContent = (isLive ? '● ' : '◉ ') + bspSubtitleT(isLive ? 'subtitle_live_off' : 'subtitle_live_on', isLive ? 'Live : masquer' : 'Live : diffuser');
    }

    // ── Modal bibliothèque ──────────────────────────────────────────────────────────
    function bspOpenSubtitleModal() {
      if (!(window.bspSubWindow && window.bspSubWindow.open()) && typeof openModal === 'function') openModal('subtitleModal');
      if (!Array.isArray(bspSubtitles)) bspSubtitles = [];
      if ((!bspSubtitleSelectedId || !bspGetSubtitle(bspSubtitleSelectedId)) && bspSubtitles.length) bspSubtitleSelectedId = bspSubtitles[0].id;
      bspRenderSubtitleLibrary();
    }

    function bspRenderSubtitleLibrary() {
      const listEl = bspStEl('subtitle-lib-list');
      const edEl = bspStEl('subtitle-editor');
      if (!listEl || !edEl) return;
      bspRenderSubtitleOnAir();
      // Liste
      listEl.innerHTML = '';
      if (!bspSubtitles.length) {
        const empty = document.createElement('div');
        empty.style.cssText = 'padding:14px;color:var(--text-secondary);font-size:12px;text-align:center';
        empty.textContent = bspSubtitleT('subtitle_empty', 'Aucun sous-titre. Ajoutez-en un ci-dessus.');
        listEl.appendChild(empty);
      }
      bspSubtitles.forEach((sub) => {
        const row = document.createElement('div');
        row.className = 'bsp-st-row' + (sub.id === bspSubtitleSelectedId ? ' is-active' : '');
        // ── Glisser-déposer pour réordonner la liste (poignée ⠿ ; ne gêne pas le clic-sélection) ──
        row.dataset.subId = sub.id;
        row.draggable = false;
        row.addEventListener('dragstart', (e) => { try { e.dataTransfer.effectAllowed = 'move'; e.dataTransfer.setData('text/plain', sub.id); } catch (_) {} row.style.opacity = '0.45'; });
        row.addEventListener('dragend', () => { row.style.opacity = ''; row.style.boxShadow = ''; row.draggable = false; });
        row.addEventListener('dragover', (e) => { e.preventDefault(); try { e.dataTransfer.dropEffect = 'move'; } catch (_) {} row.style.boxShadow = 'inset 0 2px 0 var(--accent,#3b82f6)'; });
        row.addEventListener('dragleave', () => { row.style.boxShadow = ''; });
        row.addEventListener('drop', (e) => { e.preventDefault(); row.style.boxShadow = ''; let from = ''; try { from = e.dataTransfer.getData('text/plain'); } catch (_) {} bspReorderSubtitle(from, sub.id); });
        const grip = document.createElement('span');
        grip.className = 'bsp-st-grip'; grip.textContent = '⠿'; grip.title = bspSubtitleT('subtitle_seg_drag', 'Glisser pour réordonner');
        grip.style.cssText = 'flex:none;cursor:grab;color:#7d8ba6;font-size:15px;line-height:1;user-select:none';
        grip.addEventListener('mousedown', () => { row.draggable = true; });
        grip.addEventListener('mouseup', () => { row.draggable = false; });
        const dot = document.createElement('span');
        dot.className = 'dot';
        dot.style.background = (sub.colors && sub.colors.accent) || '#FF2D55';
        const txt = document.createElement('div');
        txt.className = 'meta';
        txt.innerHTML = `<div class="kind">${bspSubtitleTypeLabel(sub.type)}</div>` +
          `<div class="name">${(sub.value || sub.label || '—').replace(/</g, '&lt;')}</div>`;
        const dup = document.createElement('span');
        dup.className = 'act'; dup.textContent = '⎘'; dup.title = bspSubtitleT('subtitle_duplicate', 'Dupliquer');
        dup.onclick = (e) => { e.stopPropagation(); bspSubtitleDuplicate(sub.id); };
        const del = document.createElement('span');
        del.className = 'act del'; del.textContent = '✕'; del.title = bspSubtitleT('common_delete', 'Delete');
        del.onclick = (e) => { e.stopPropagation(); bspDeleteSubtitle(sub.id); };
        row.onclick = () => bspSelectSubtitle(sub.id);
        row.appendChild(grip); row.appendChild(dot); row.appendChild(txt); row.appendChild(dup); row.appendChild(del);
        listEl.appendChild(row);
      });
      bspSubtitleRenderListBadges();
      // Éditeur
      const sub = bspGetSubtitle(bspSubtitleSelectedId);
      // Chaque réglage reconstruit l'éditeur : on garde la position de défilement.
      const scrolls = [edEl].concat(Array.from(edEl.querySelectorAll('.bsp-st-sets'))).map((n) => n.scrollTop);
      const keep = edEl.dataset.subId === String(sub && sub.id);
      edEl.dataset.subId = String((sub && sub.id) || '');
      edEl.innerHTML = '';
      if (!sub) {
        bspSubtitleEditorLiveRefresh = null;
        const hint = document.createElement('div');
        hint.style.cssText = 'padding:24px;color:var(--text-secondary);font-size:13px;text-align:center';
        hint.textContent = bspSubtitleT('subtitle_pick_hint', 'Sélectionnez ou créez un sous-titre pour l’éditer.');
        edEl.appendChild(hint);
        return;
      }
      edEl.appendChild(bspSubtitleEditorEl(sub));
      if (typeof bspSubtitleEditorRefit === 'function') bspSubtitleEditorRefit(); // mesures justes une fois posé
      if (keep) [edEl].concat(Array.from(edEl.querySelectorAll('.bsp-st-sets'))).forEach((n, i) => { n.scrollTop = scrolls[i] || 0; });
    }

    function bspSubtitleEditorEl(baseSub) {
      bspSubtitlePreviewOn = false; // le stage est re-rendu en état « affiché » → aperçu repart d'OFF
      // ROUTAGE PAR SORTIE : `sub` = l'objet ÉDITÉ pour la sortie choisie. Pour 'obs' c'est la base ;
      // pour un écran, un objet de travail (contenu de base + design de la surcharge). Tout le corps
      // édite `sub` ; `commit` renvoie le contenu vers la base (commun) et le design vers la
      // surcharge de la sortie — d'où AUCUN recâblage des contrôles.
      const outputList = bspSubtitleOutputList();
      if (!outputList.some((o) => o[0] === bspSubtitleDesignOutput)) bspSubtitleDesignOutput = 'obs';
      const editOut = bspSubtitleDesignOutput || 'obs';
      const isBaseOut = (editOut === 'obs');
      const sub = bspSubtitleGetWork(baseSub, editOut);
      const wrap = document.createElement('div');
      wrap.className = 'bsp-st-edwrap';
      // Colonne principale (aperçu, boutons, modèles) + colonne des réglages. Côte à côte dans la
      // fenêtre Sous-titres, l'une sous l'autre dans l'ancien pop-up.
      const mainCol = document.createElement('div'); mainCol.className = 'bsp-st-main';
      const setsCol = document.createElement('div'); setsCol.className = 'bsp-st-sets';
      wrap.appendChild(mainCol); wrap.appendChild(setsCol);

      // Aperçu (canvas 1920×1080 mis à l'échelle pour tenir)
      const stage = document.createElement('div');
      stage.className = 'bsp-st-stage';
      const stageWrap = document.createElement('div'); stageWrap.className = 'bsp-st-stagewrap';
      stageWrap.appendChild(stage); mainCol.appendChild(stageWrap);
      let zbox = null; // cadre à poignées de la zone choisie (modèles animés)
      const previewInner = () => { bspSubtitleRenderStage(stage, sub); if (zbox) zbox.place(); };
      bspSubtitleEditorRefit = () => {
        previewInner();
        const gal = mainCol.querySelector('.bsp-st-models'), v = gal && gal.querySelector('.vw'); // vignettes à la largeur des cartes
        if (v && v.clientWidth) gal.style.setProperty('--tv', v.clientWidth / 1040);
      };
      previewInner();
      // Barre d'actions : Aperçu (violet) + Live (vert/rouge) + Routage (sélecteur de sortie).
      const playBar = document.createElement('div');
      playBar.className = 'bsp-st-actions';
      const previewBtn = document.createElement('button');
      previewBtn.type = 'button';
      bspStyleSubtitlePreviewBtn(previewBtn);
      previewBtn.onclick = () => { bspSubtitlePreviewToggle(stage, sub, previewBtn); if (zbox) zbox.hide(bspSubtitlePreviewOn); };
      playBar.appendChild(previewBtn);
      const liveBtn = document.createElement('button');
      liveBtn.type = 'button';
      liveBtn.onclick = () => { bspSubtitleToggleLive(sub.id); };
      playBar.appendChild(liveBtn);
      // ── Routage : sélecteur de SORTIE (barre distincte) + play isolé + reprendre le Live ──
      const outWrap = document.createElement('div');
      outWrap.className = 'bsp-st-route' + (isBaseOut ? '' : ' edit-screen');
      const outLbl = document.createElement('span');
      outLbl.className = 'rl';
      outLbl.textContent = bspSubtitleT('subtitle_output', 'Sortie');
      const outSel = document.createElement('select');
      outputList.forEach(([id, lbl]) => { const o = document.createElement('option'); o.value = id; o.textContent = lbl + (id !== 'obs' && baseSub.outputs && baseSub.outputs[id] ? '  •' : ''); if (id === editOut) o.selected = true; outSel.appendChild(o); });
      outSel.onchange = () => { bspSubtitleDesignOutput = outSel.value; bspSubtitleWork = null; bspRenderSubtitleLibrary(); };
      outWrap.appendChild(outLbl); outWrap.appendChild(outSel);
      // Quand on édite un écran : bouton pour REVENIR au design du Live (supprime la surcharge).
      if (!isBaseOut) {
        const resetBtn = document.createElement('button');
        resetBtn.type = 'button'; resetBtn.className = 'reset';
        resetBtn.textContent = '↺ ' + bspSubtitleT('subtitle_output_reset', 'Reprendre le Live');
        resetBtn.onclick = () => {
          if (baseSub.outputs) delete baseSub.outputs[editOut];
          bspSubtitleWork = null;
          if (typeof bspSubtitlesPersist === 'function') bspSubtitlesPersist();
          bspRenderSubtitleLibrary();
        };
        outWrap.appendChild(resetBtn);
      }
      // PLAY ISOLÉ : projette/masque UNIQUEMENT la sortie sélectionnée.
      const isoBtn = document.createElement('button');
      isoBtn.type = 'button';
      isoBtn.onclick = () => { bspSubtitleToggleLive(sub.id, editOut); };
      outWrap.appendChild(isoBtn);
      // État des 2 boutons, recalculé à chaque changement d'antenne (barre, téléphone, verset…).
      const subId = sub.id;
      bspSubtitleEditorLiveRefresh = (force) => {
        if (!force && !liveBtn.isConnected) return; // éditeur remplacé entre-temps
        const liveAll = bspSubtitleLiveFor('all');
        bspStyleSubtitleLiveBtn(liveBtn, liveAll === subId, liveAll && liveAll !== subId ? liveAll : null);
        const liveIso = bspSubtitleLiveFor(editOut);
        const isoOn = (liveIso === subId);
        isoBtn.className = 'iso' + (isoOn ? ' on' : '') + (liveIso && !isoOn ? ' swap' : '');
        isoBtn.textContent = isoOn ? '■' : '▶';
        isoBtn.title = isoOn
          ? bspSubtitleT('subtitle_iso_stop', 'Masquer sur cette sortie')
          : (liveIso
            ? bspSubtitleT('subtitle_iso_replace', 'Remplacer sur cette sortie :') + ' ' + bspSubtitleShortName(liveIso)
            : bspSubtitleT('subtitle_play_isolated', 'Projeter cette sortie seule'));
      };
      bspSubtitleEditorLiveRefresh(true); // 1er rendu : pas encore attaché au DOM
      playBar.appendChild(outWrap);
      mainCol.appendChild(playBar);

      // Sections rangées proprement (une carte titrée par groupe de réglages).
      const sectionGrids = {};
      const makeSection = (key, titleText) => {
        const card = document.createElement('div');
        card.className = 'bsp-st-section';
        const h = document.createElement('div');
        h.className = 'bsp-st-shead';
        h.textContent = titleText;
        bspSubtitleMakeCollapsible(card, h, 'sec:' + key);
        const g = document.createElement('div');
        g.className = 'bsp-st-grid';
        card.appendChild(h); card.appendChild(g);
        setsCol.appendChild(card);
        sectionGrids[key] = g;
        return g;
      };
      const secContent = makeSection('content', bspSubtitleT('subtitle_sec_content', 'Contenu'));
      const secType = makeSection('type', bspSubtitleT('subtitle_sec_type', 'Police & texte'));
      const secIcon = makeSection('icon', bspSubtitleT('subtitle_sec_icon', 'Icône ou logo'));
      const secModel = makeSection('model', bspSubtitleT('subtitle_sec_model_opts', 'Couleurs et animation du modèle'));
      const secLayout = makeSection('layout', bspSubtitleT('subtitle_sec_layout', 'Position & espacement'));
      const secImage = makeSection('image', bspSubtitleT('subtitle_sec_image', 'Image (photo)'));
      const secScene = makeSection('scene', bspSubtitleT('subtitle_sec_scene', 'Arrière-plan'));
      const secShadow = makeSection('shadow', bspSubtitleT('subtitle_sec_shadow', 'Ombre portée'));
      const secAnim = makeSection('anim', bspSubtitleT('subtitle_sec_anim', 'Animation'));
      const secColors = makeSection('colors', bspSubtitleT('subtitle_sec_colors', 'Couleurs'));
      // `grid` = section courante ; on le réaffecte avant chaque groupe de champs.
      let grid = secContent;

      const field = (labelText, controlEl, full) => {
        const f = document.createElement('div');
        f.className = 'bsp-st-field' + (full ? ' full' : '');
        const l = document.createElement('label');
        l.className = 'bsp-st-flabel';
        l.textContent = labelText;
        f.appendChild(l); f.appendChild(controlEl);
        return f;
      };
      const textInput = (val, ph, onInput) => {
        const i = document.createElement('input');
        i.type = 'text'; i.value = val || ''; i.placeholder = ph || '';
        i.className = 'bsp-st-input';
        i.oninput = () => onInput(i.value);
        return i;
      };
      const seg = (options, current, onPick) => {
        const s = document.createElement('div');
        s.className = 'bsp-st-seg';
        options.forEach(([val, lbl]) => {
          const b = document.createElement('button');
          b.type = 'button'; b.textContent = lbl;
          b.className = 'bsp-st-segbtn' + (val === current ? ' is-active' : '');
          b.onclick = () => onPick(val);
          s.appendChild(b);
        });
        return s;
      };
      const colorCtl = (val, withAlpha, onChange) => {
        const box = document.createElement('div');
        box.className = 'bsp-st-color';
        const hex6 = (v) => { const m = /^#?([0-9a-f]{6})/i.exec(String(v || '')); return m ? ('#' + m[1]) : '#000000'; };
        const alphaOf = (v) => { const m = /^#?[0-9a-f]{6}([0-9a-f]{2})$/i.exec(String(v || '')); return m ? Math.round(parseInt(m[1], 16) / 255 * 100) : 100; };
        const pick = document.createElement('input');
        pick.type = 'color'; pick.value = hex6(val); pick.className = 'bsp-st-swatch';
        let alpha = withAlpha ? alphaOf(val) : 100;
        let aRange = null, av = null;
        const composed = () => {
          let out = pick.value;
          if (withAlpha && alpha < 100) out = pick.value + ('0' + Math.round(alpha / 100 * 255).toString(16)).slice(-2);
          return out;
        };
        // Champ HEXADÉCIMAL éditable (#RRGGBB ou #RRGGBBAA) — demandé partout où il y a une couleur.
        const hexIn = document.createElement('input');
        hexIn.type = 'text'; hexIn.spellcheck = false; hexIn.setAttribute('aria-label', 'Hex'); hexIn.className = 'bsp-st-hex';
        const syncHex = () => { hexIn.value = composed().toUpperCase(); };
        const emit = () => { syncHex(); onChange(composed()); };
        pick.oninput = emit;
        hexIn.value = composed().toUpperCase();
        hexIn.oninput = () => {
          const m = /^#?([0-9a-fA-F]{6})([0-9a-fA-F]{2})?$/.exec(hexIn.value.trim());
          if (!m) return; // saisie invalide/incomplète : on ne l'écrase pas
          pick.value = '#' + m[1];
          if (withAlpha) { alpha = m[2] ? Math.round(parseInt(m[2], 16) / 255 * 100) : 100; if (aRange) aRange.value = String(alpha); if (av) av.textContent = alpha + '%'; }
          onChange(composed());
        };
        box.appendChild(pick); box.appendChild(hexIn);
        if (withAlpha) {
          aRange = document.createElement('input');
          aRange.type = 'range'; aRange.min = '0'; aRange.max = '100'; aRange.value = String(alpha); aRange.className = 'bsp-st-range';
          aRange.style.minWidth = '64px';
          av = document.createElement('span');
          av.className = 'bsp-st-numval'; av.style.minWidth = '34px';
          av.textContent = alpha + '%';
          aRange.oninput = () => { alpha = Number(aRange.value); av.textContent = alpha + '%'; emit(); };
          box.appendChild(aRange); box.appendChild(av);
        }
        return box;
      };
      const textarea = (val, ph, onInput) => {
        const ta = document.createElement('textarea');
        ta.value = val || ''; ta.placeholder = ph || ''; ta.rows = 2;
        ta.className = 'bsp-st-textarea';
        ta.oninput = () => onInput(ta.value);
        return ta;
      };
      const toggleBtns = (items) => {
        const s = document.createElement('div');
        s.className = 'bsp-st-seg';
        items.forEach(([lbl, isOn, onClick, title]) => {
          const b = document.createElement('button');
          b.type = 'button'; b.textContent = lbl; if (title) b.title = title;
          b.className = 'bsp-st-segbtn' + (isOn ? ' is-active' : '');
          b.onclick = onClick;
          s.appendChild(b);
        });
        return s;
      };
      const numRow = (val, lo, hi, step, unit, onChange) => {
        const box = document.createElement('div');
        box.className = 'bsp-st-num';
        const r = document.createElement('input');
        r.type = 'range'; r.min = String(lo); r.max = String(hi); r.step = String(step || 1); r.value = String(val);
        r.className = 'bsp-st-range';
        const out = document.createElement('span');
        out.className = 'bsp-st-numval';
        out.textContent = val + (unit || '');
        r.oninput = () => { const n = Number(r.value); out.textContent = n + (unit || ''); onChange(n); };
        box.appendChild(r); box.appendChild(out);
        return box;
      };
      const padInput = (val, onChange) => {
        const i = document.createElement('input');
        i.type = 'number'; i.min = '0'; i.max = '400'; i.value = String(val);
        i.className = 'bsp-st-input'; i.style.width = '100%'; i.style.padding = '7px 8px'; i.style.textAlign = 'center';
        i.oninput = () => { let n = Number(i.value); if (!Number.isFinite(n)) n = 0; onChange(Math.max(0, Math.min(400, n))); };
        return i;
      };
      const fontOptions = () => {
        const opts = [['', bspSubtitleT('subtitle_font_inherit', 'Hérité')]];
        const seen = new Set();
        const selEl = document.getElementById('font-family');
        if (selEl && selEl.options) { for (let k = 0; k < selEl.options.length; k++) { const o = selEl.options[k]; if (o.value) { opts.push([o.value, o.textContent || o.value]); seen.add(o.value); } } }
        // Polices récupérées du PC (bspLoadLocalFonts) : ajoutées si pas déjà listées.
        (bspLocalFonts || []).forEach((fam) => { if (fam && !seen.has(fam)) { opts.push([fam, fam]); seen.add(fam); } });
        return opts;
      };
      const selectCtl = (options, current, onPick) => {
        const s = document.createElement('select');
        s.className = 'bsp-st-select';
        options.forEach(([val, lbl]) => { const o = document.createElement('option'); o.value = val; o.textContent = lbl; if (val === current) o.selected = true; s.appendChild(o); });
        s.onchange = () => onPick(s.value);
        return s;
      };
      // Sélecteur d'image réutilisable (banque média) : bandeau de vignettes + Importer + Aucune.
      // `onPick('bank:<id>' | '')` reçoit la réf. choisie ; re-rend l'éditeur pour refléter l'état.
      const mediaPickerEl = (currentRef) => {
        const picker = document.createElement('div');
        picker.style.cssText = 'grid-column:1/-1;display:flex;flex-direction:column;gap:8px';
        const strip = document.createElement('div');
        strip.style.cssText = 'display:flex;gap:8px;flex-wrap:wrap;max-height:150px;overflow:auto;padding:2px';
        const items = (typeof bspMediaList === 'function' ? bspMediaList() : []).filter((m) => m && m.type === 'image');
        if (!items.length) {
          const em = document.createElement('div');
          em.style.cssText = 'font-size:11px;color:var(--text-secondary);padding:6px';
          em.textContent = bspSubtitleT('subtitle_image_empty', 'Aucune photo dans la banque. Importez-en une.');
          strip.appendChild(em);
        }
        items.forEach((m) => {
          const ref = 'bank:' + m.id;
          const th = document.createElement('button');
          th.type = 'button'; th.title = m.name || '';
          const sel = (currentRef === ref);
          th.style.cssText = 'flex:none;width:64px;height:44px;border-radius:6px;overflow:hidden;cursor:pointer;padding:0;background:#0a0d14;' +
            (sel ? 'border:3px solid var(--accent)' : 'border:1px solid var(--border)');
          th.innerHTML = `<img src="${m.dataUrl}" alt="" style="width:100%;height:100%;object-fit:cover;display:block">`;
          th.onclick = () => { picker._onPick && picker._onPick(ref); };
          strip.appendChild(th);
        });
        picker.appendChild(strip);
        const bar = document.createElement('div');
        bar.style.cssText = 'display:flex;gap:8px;flex-wrap:wrap';
        const importBtn = document.createElement('button');
        importBtn.type = 'button'; importBtn.className = 'btn'; importBtn.style.cssText = 'background:var(--bg-dark)';
        importBtn.textContent = '＋ ' + bspSubtitleT('subtitle_image_import', 'Importer une photo');
        const fileIn = document.createElement('input');
        fileIn.type = 'file'; fileIn.accept = 'image/*'; fileIn.style.display = 'none';
        fileIn.onchange = async () => {
          if (!fileIn.files || !fileIn.files.length || typeof bspMediaImportFiles !== 'function') return;
          const before = (typeof bspMediaList === 'function' ? bspMediaList() : []).filter((m) => m.type === 'image');
          await bspMediaImportFiles(fileIn.files);
          const after = (typeof bspMediaList === 'function' ? bspMediaList() : []).filter((m) => m.type === 'image');
          const added = after.find((m) => !before.some((b) => b.id === m.id));
          if (added && picker._onPick) picker._onPick('bank:' + added.id);
        };
        importBtn.onclick = () => fileIn.click();
        bar.appendChild(importBtn); bar.appendChild(fileIn);
        if (currentRef) {
          const none = document.createElement('button');
          none.type = 'button'; none.className = 'btn'; none.style.cssText = 'background:var(--bg-dark)';
          none.textContent = '✕ ' + bspSubtitleT('subtitle_image_none', 'Aucune');
          none.onclick = () => { picker._onPick && picker._onPick(''); };
          bar.appendChild(none);
        }
        picker.appendChild(bar);
        return picker;
      };
      const commit = (rerenderList) => {
        if (!isBaseOut) {
          // Contenu COMMUN → base ; design → surcharge de la sortie éditée.
          BSP_SUB_COMMON_KEYS.forEach((k) => { baseSub[k] = (sub[k] && typeof sub[k] === 'object') ? Object.assign({}, sub[k]) : sub[k]; });
          if (!baseSub.outputs || typeof baseSub.outputs !== 'object') baseSub.outputs = {};
          const ov = {};
          BSP_SUB_DESIGN_KEYS.forEach((k) => { try { ov[k] = JSON.parse(JSON.stringify(sub[k])); } catch (_) { ov[k] = sub[k]; } });
          baseSub.outputs[editOut] = ov;
          bspSubtitleLookSync(baseSub);
        }
        bspSubtitlesPersist();
        if (rerenderList) bspRenderSubtitleLibrary(); else previewInner();
      };

      // Champs — Catégorie (change le type + applique sa couleur signature) ; opère sur la base
      // car le CONTENU/catégorie est commun à toutes les sorties.
      grid.appendChild(field(bspSubtitleT('subtitle_field_category', 'Catégorie'), selectCtl(
        BSP_SUBTITLE_TYPES.map((t) => [t, bspSubtitleTypeLabel(t)]), baseSub.type, (v) => bspSubtitleSetType(baseSub, v)
      ), true));
      grid.appendChild(field(bspSubtitleT('subtitle_field_label', 'Libellé'), textInput(sub.label, bspSubtitleTypeLabel(sub.type), (v) => { sub.label = v; commit(false); })));
      grid.appendChild(field(bspSubtitleT('subtitle_field_value', 'Texte'), textarea(sub.value, bspSubtitleT('subtitle_value_ph', 'Texte…'), (v) => { sub.value = v; commit(false); }), true));

      const ps = sub.preset, ltx = window.bspLtx, isLt = !!(ps.id && ltx);
      if (isLt && ltx.zonesOf(sub).indexOf('x') !== -1) grid.appendChild(field(bspSubtitleT('subtitle_field_extra', 'Troisième ligne'), textInput(sub.extra, bspSubtitleT('subtitle_field_extra_ph', 'Culte du dimanche…'), (v) => { sub.extra = v; commit(false); }), true));
      grid.appendChild(field(bspSubtitleT('subtitle_autohide', 'Sortie automatique'), selectCtl(
        [['0', bspSubtitleT('subtitle_autohide_no', 'Non, au clic')]].concat([3, 5, 10, 15, 30].map((n) => [String(n), bspSubtitleT('subtitle_autohide_after', 'Après') + ' ' + n + ' s'])),
        String(sub.autoHideSec || 0), (v) => { sub.autoHideSec = Number(v); commit(false); })));

      // ── MODÈLE ANIMÉ : galerie (survol = l'animation se joue), couleurs, courbes, durées ──
      if (ltx) bspSubtitleModelSection(secModel, sub, { field, selectCtl, colorCtl, numRow, commit, stage, mainCol, applyAll: () => bspSubtitleApplyDesignToAll(baseSub, sub) });
      else secModel.parentElement.style.display = 'none';

      // Police : famille (+ bouton « PC » pour récupérer les polices installées), gras/italique…
      grid = secType;
      const fontWrap = document.createElement('div');
      fontWrap.style.cssText = 'display:flex;gap:6px;align-items:stretch';
      const fontSel = selectCtl(fontOptions(), sub.fontFamily || '', (v) => { sub.fontFamily = v; commit(false); });
      fontSel.style.flex = '1'; fontSel.style.minWidth = '0';
      const pcBtn = document.createElement('button');
      pcBtn.type = 'button'; pcBtn.title = bspSubtitleT('subtitle_fonts_pc', 'Récupérer les polices du PC');
      pcBtn.textContent = '🖥 ' + bspSubtitleT('subtitle_fonts_pc_short', 'PC');
      pcBtn.style.cssText = 'flex:none;padding:0 10px;border-radius:6px;border:1px solid var(--border);background:#0a0d14;color:var(--text);font-size:11px;font-weight:600;cursor:pointer';
      pcBtn.onclick = async () => { pcBtn.disabled = true; await bspLoadLocalFonts(); pcBtn.disabled = false; bspRenderSubtitleLibrary(); };
      fontWrap.appendChild(fontSel); fontWrap.appendChild(pcBtn);
      grid.appendChild(field(bspSubtitleT('subtitle_field_font', 'Police'), fontWrap));
      // Formatage SÉPARÉ du Libellé et du Texte : taille, gras/italique, casse, alignement.
      const fmtBlock = (key, title) => {
        const el = sub.fmt[key];
        const blk = document.createElement('div');
        blk.className = 'bsp-st-subblock';
        blk.style.cssText += 'display:grid;grid-template-columns:1fr 1fr;gap:9px 12px;align-items:end';
        const tt = document.createElement('div'); tt.className = 'bh'; tt.style.gridColumn = '1/-1'; tt.textContent = title; blk.appendChild(tt);
        bspSubtitleMakeCollapsible(blk, tt, 'fmt:' + key);
        blk.appendChild(field(bspSubtitleT('subtitle_field_size', 'Taille'), numRow(el.size, 6, 200, 1, 'px', (n) => { el.size = n; commit(false); })));
        blk.appendChild(field(bspSubtitleT('subtitle_field_style_b', 'Gras / Italique'), toggleBtns([
          ['B', !!el.bold, () => { el.bold = !el.bold; bspRenderSubtitleLibrary(); commit(false); }, bspSubtitleT('subtitle_bold', 'Gras')],
          ['I', !!el.italic, () => { el.italic = !el.italic; bspRenderSubtitleLibrary(); commit(false); }, bspSubtitleT('subtitle_italic', 'Italique')]
        ])));
        blk.appendChild(field(bspSubtitleT('subtitle_field_case', 'Casse'), toggleBtns([
          ['Aa', el.transform === 'none', () => { el.transform = 'none'; bspRenderSubtitleLibrary(); commit(false); }, bspSubtitleT('subtitle_case_normal', 'Normal')],
          ['AA', el.transform === 'upper', () => { el.transform = 'upper'; bspRenderSubtitleLibrary(); commit(false); }, bspSubtitleT('subtitle_case_upper', 'Majuscules')],
          ['aa', el.transform === 'lower', () => { el.transform = 'lower'; bspRenderSubtitleLibrary(); commit(false); }, bspSubtitleT('subtitle_case_lower', 'Minuscules')]
        ])));
        blk.appendChild(field(bspSubtitleT('subtitle_field_align', 'Alignement'), toggleBtns([
          ['⇤', el.align === 'left', () => { el.align = 'left'; bspRenderSubtitleLibrary(); commit(false); }, bspSubtitleT('subtitle_align_left', 'Gauche')],
          ['↔', el.align === 'center', () => { el.align = 'center'; bspRenderSubtitleLibrary(); commit(false); }, bspSubtitleT('subtitle_align_center', 'Centre')],
          ['⇥', el.align === 'right', () => { el.align = 'right'; bspRenderSubtitleLibrary(); commit(false); }, bspSubtitleT('subtitle_align_right', 'Droite')]
        ])));
        return blk;
      };
      if (isLt) {
        zbox = bspSubtitleZoneBox(stageWrap, stage, sub, commit);
        bspSubtitleZoneControls(grid, sub, { field, toggleBtns, numRow, commit, zbox, applyAll: () => bspSubtitleApplyDesignToAll(baseSub, sub) });
        zbox.place();
      }
      if (isLt && ltx.list[ps.id - 1].icon) bspSubtitleIconSection(secIcon, sub, { field, seg, toggleBtns, colorCtl, numRow, commit, mediaPickerEl });
      else secIcon.parentElement.style.display = 'none';
      if (!isLt) {
      grid.appendChild(fmtBlock('label', bspSubtitleT('subtitle_fmt_label', 'Libellé')));
      grid.appendChild(fmtBlock('value', bspSubtitleT('subtitle_fmt_value', 'Texte')));
      grid.appendChild(field(bspSubtitleT('subtitle_field_wrap', 'Retour à la ligne'), toggleBtns([
        [bspSubtitleT('common_on', 'On'), !!sub.wrap, () => { sub.wrap = true; bspRenderSubtitleLibrary(); commit(false); }],
        [bspSubtitleT('common_off', 'Off'), !sub.wrap, () => { sub.wrap = false; bspRenderSubtitleLibrary(); commit(false); }]
      ])));

      grid.appendChild(field(bspSubtitleT('subtitle_field_style', 'Style'), seg(
        [['bar', bspSubtitleT('subtitle_style_bar', 'Barre')], ['box', bspSubtitleT('subtitle_style_box', 'Boîte')], ['underline', bspSubtitleT('subtitle_style_underline', 'Souligné')], ['plain', bspSubtitleT('subtitle_style_plain', 'Simple')]],
        sub.style, (v) => { sub.style = v; bspRenderSubtitleLibrary(); commit(false); }
      ), true));
      } // fin habillage classique

      // Position 3×3
      grid = secLayout;
      const posGrid = document.createElement('div');
      posGrid.style.cssText = 'display:grid;grid-template-columns:repeat(3,1fr);gap:4px;max-width:120px';
      const posNames = { 'top-left': 'En haut à gauche', 'top-center': 'En haut au centre', 'top-right': 'En haut à droite', 'mid-left': 'Au milieu à gauche', 'mid-center': 'Centre', 'mid-right': 'Au milieu à droite', 'bot-left': 'En bas à gauche', 'bot-center': 'En bas au centre', 'bot-right': 'En bas à droite' };
      Object.keys(posNames).forEach((k) => { posNames[k] = bspSubtitleT('subtitle_pos_' + k.replace('-', '_'), posNames[k]); });
      BSP_SUBTITLE_POSITIONS.forEach((p) => {
        const b = document.createElement('button');
        b.type = 'button';
        b.style.cssText = 'height:26px;border-radius:5px;border:1px solid var(--border);cursor:pointer;' + (p === sub.position ? 'background:var(--accent)' : 'background:#0a0d14');
        b.title = posNames[p] || p; b.setAttribute('aria-label', b.title);
        b.onclick = () => { sub.position = p; bspRenderSubtitleLibrary(); commit(false); };
        posGrid.appendChild(b);
      });
      grid.appendChild(field(bspSubtitleT('subtitle_field_position', 'Position'), posGrid, true));

      // Taille globale + padding interne (pour ne pas coller aux bords)
      grid.appendChild(field(bspSubtitleT('subtitle_field_scale', 'Taille globale'), numRow(Math.round((sub.scale || 1) * 100), 30, 300, 5, '%', (n) => { sub.scale = n / 100; commit(false); }), true));
      if (!isLt) {
      const padWrap = document.createElement('div');
      padWrap.style.cssText = 'display:grid;grid-template-columns:repeat(4,1fr);gap:6px';
      [['top', bspSubtitleT('subtitle_pad_top', 'Haut')], ['right', bspSubtitleT('subtitle_pad_right', 'Droite')], ['bottom', bspSubtitleT('subtitle_pad_bottom', 'Bas')], ['left', bspSubtitleT('subtitle_pad_left', 'Gauche')]].forEach(([k, lbl]) => {
        const cell = document.createElement('div');
        cell.style.cssText = 'display:flex;flex-direction:column;gap:3px';
        const cl = document.createElement('label'); cl.style.cssText = 'font-size:10px;color:var(--text-secondary);text-align:center'; cl.textContent = lbl;
        cell.appendChild(cl); cell.appendChild(padInput(sub.pad[k], (n) => { sub.pad[k] = n; commit(false); }));
        padWrap.appendChild(cell);
      });
      grid.appendChild(field(bspSubtitleT('subtitle_field_padding', 'Padding interne'), padWrap, true));

      // Coins arrondis du fond — uniforme (un seul rayon) OU par coin (4 rayons).
      grid.appendChild(field(bspSubtitleT('subtitle_radius_mode', 'Coins arrondis'), toggleBtns([
        [bspSubtitleT('subtitle_radius_uniform', 'Uniforme'), sub.radius.uniform !== false, () => { sub.radius.uniform = true; bspRenderSubtitleLibrary(); commit(false); }],
        [bspSubtitleT('subtitle_radius_each', 'Par coin'), sub.radius.uniform === false, () => { sub.radius.uniform = false; bspRenderSubtitleLibrary(); commit(false); }]
      ]), true));
      if (sub.radius.uniform !== false) {
        grid.appendChild(field(bspSubtitleT('subtitle_radius_all', 'Rayon'), numRow(sub.radius.all, 0, 200, 1, 'px', (n) => { sub.radius.all = n; commit(false); }), true));
      } else {
        const rWrap = document.createElement('div');
        rWrap.style.cssText = 'display:grid;grid-template-columns:repeat(4,1fr);gap:6px';
        [['tl', bspSubtitleT('subtitle_radius_tl', 'H-G')], ['tr', bspSubtitleT('subtitle_radius_tr', 'H-D')], ['br', bspSubtitleT('subtitle_radius_br', 'B-D')], ['bl', bspSubtitleT('subtitle_radius_bl', 'B-G')]].forEach(([k, lbl]) => {
          const cell = document.createElement('div');
          cell.style.cssText = 'display:flex;flex-direction:column;gap:3px';
          const cl = document.createElement('label'); cl.style.cssText = 'font-size:10px;color:var(--text-secondary);text-align:center'; cl.textContent = lbl;
          cell.appendChild(cl); cell.appendChild(padInput(sub.radius[k], (n) => { sub.radius[k] = n; commit(false); }));
          rWrap.appendChild(cell);
        });
        grid.appendChild(field(bspSubtitleT('subtitle_radius_each', 'Rayon par coin'), rWrap, true));
      }

      } // fin habillage classique

      // Ombre portée (drop shadow)
      grid = secShadow;
      grid.appendChild(field(bspSubtitleT('subtitle_field_shadow', 'Ombre portée'), toggleBtns([
        [bspSubtitleT('common_on', 'On'), (sub.shadow.on !== false), () => { sub.shadow.on = true; bspRenderSubtitleLibrary(); commit(false); }],
        [bspSubtitleT('common_off', 'Off'), (sub.shadow.on === false), () => { sub.shadow.on = false; bspRenderSubtitleLibrary(); commit(false); }]
      ])));
      if (sub.shadow.on !== false) {
        grid.appendChild(field(bspSubtitleT('subtitle_shadow_color', 'Couleur ombre'), colorCtl(sub.shadow.color, true, (v) => { sub.shadow.color = v; commit(false); })));
        grid.appendChild(field(bspSubtitleT('subtitle_shadow_blur', 'Flou ombre'), numRow(sub.shadow.blur, 0, 60, 1, 'px', (n) => { sub.shadow.blur = n; commit(false); })));
        grid.appendChild(field(bspSubtitleT('subtitle_shadow_x', 'Décalage X'), numRow(sub.shadow.x, -40, 40, 1, 'px', (n) => { sub.shadow.x = n; commit(false); })));
        grid.appendChild(field(bspSubtitleT('subtitle_shadow_y', 'Décalage Y'), numRow(sub.shadow.y, -40, 40, 1, 'px', (n) => { sub.shadow.y = n; commit(false); })));
      }

      // Animation : template (10) + durées d'entrée/sortie
      const animLabels = { 'fade': 'Fondu', 'slide-up': 'Glissé haut', 'slide-down': 'Glissé bas', 'slide-left': 'Glissé gauche', 'slide-right': 'Glissé droite', 'zoom-in': 'Zoom avant', 'zoom-out': 'Zoom arrière', 'slide-blur': 'Glissé + flou', 'flip-x': 'Bascule', 'linear': 'Linéaire' };
      const animKeyMap = { 'fade': 'fade', 'slide-up': 'slideup', 'slide-down': 'slidedown', 'slide-left': 'slideleft', 'slide-right': 'slideright', 'zoom-in': 'zoomin', 'zoom-out': 'zoomout', 'slide-blur': 'slideblur', 'flip-x': 'flip', 'linear': 'linear' };
      const animOpts = BSP_SUB_ANIM_LIST.map((k) => [k, bspSubtitleT('subtitle_anim_' + animKeyMap[k], animLabels[k] || k)]);
      // Module d'animation : Global (tout ensemble) vs Segmenté (par élément, en séquence)
      grid = secAnim;
      grid.appendChild(field(bspSubtitleT('subtitle_anim_mode', 'Mode animation'), toggleBtns([
        [bspSubtitleT('subtitle_anim_global', 'Global'), sub.animMode !== 'segmented', () => { sub.animMode = 'global'; bspRenderSubtitleLibrary(); commit(false); }],
        [bspSubtitleT('subtitle_anim_segmented', 'Segmenté'), sub.animMode === 'segmented', () => { sub.animMode = 'segmented'; bspRenderSubtitleLibrary(); commit(false); }]
      ]), true));
      if (sub.animMode === 'segmented') {
        const hint = document.createElement('div');
        hint.style.cssText = 'grid-column:1/-1;font-size:11px;color:var(--text-secondary)';
        hint.textContent = bspSubtitleT('subtitle_seg_hint', 'Les éléments s’animent l’un après l’autre dans l’ordre ci-dessous (▲▼ pour réordonner ; ordre inversé en sortie).');
        grid.appendChild(hint);
        // Éléments VISIBLES dans la séquence (la photo seulement si active) — réordonnables.
        const segLabels = { bg: bspSubtitleT('subtitle_seg_bg', 'Fond (plaque)'), image: bspSubtitleT('subtitle_seg_image', 'Photo'), accent: bspSubtitleT('subtitle_seg_accent', 'Accent'), label: bspSubtitleT('subtitle_seg_label', 'Libellé'), value: bspSubtitleT('subtitle_seg_value', 'Texte') };
        const segVisible = ['bg']; if (sub.image && sub.image.on) segVisible.push('image'); segVisible.push('accent', 'label', 'value');
        // Ordre AFFICHÉ = seg.order filtré aux éléments visibles.
        const segDisplay = (sub.seg.order || []).filter((k) => segVisible.indexOf(k) !== -1);
        // Déplace `k` d'un cran parmi les éléments VISIBLES (échange leurs positions dans l'ordre
        // complet ; les éléments cachés restent ancrés).
        const segMove = (k, dir) => {
          const vis = segDisplay.slice();
          const vi = vis.indexOf(k);
          const other = vis[vi + dir];
          if (!other) return;
          const ord = sub.seg.order.slice();
          const ia = ord.indexOf(k), ib = ord.indexOf(other);
          if (ia === -1 || ib === -1) return;
          ord[ia] = other; ord[ib] = k;
          sub.seg.order = ord;
          bspRenderSubtitleLibrary(); commit(false);
        };
        // Glisser-déposer : place `fromKey` à l'emplacement de `toKey` (les éléments cachés
        // restent ancrés — on ne bouge que l'ordre relatif).
        const segReorderTo = (fromKey, toKey) => {
          if (!fromKey || !toKey || fromKey === toKey) return;
          const ord = sub.seg.order.slice();
          const fi = ord.indexOf(fromKey), ti = ord.indexOf(toKey);
          if (fi === -1 || ti === -1) return;
          ord.splice(fi, 1);
          const ti2 = ord.indexOf(toKey);
          ord.splice(fi < ti ? ti2 + 1 : ti2, 0, fromKey); // vers le bas → après la cible ; vers le haut → avant
          sub.seg.order = ord;
          bspRenderSubtitleLibrary(); commit(false);
        };
        segDisplay.forEach((k, idx) => {
          const blk = document.createElement('div');
          blk.className = 'bsp-st-subblock';
          blk.style.cssText += 'display:grid;grid-template-columns:1.2fr 1fr 1fr;gap:9px;align-items:end';
          // ── Glisser-déposer : SEULE la poignée (⠿) démarre le drag, pour ne pas gêner les
          //    selects/curseurs à l'intérieur du bloc. ──
          blk.draggable = false;
          blk.dataset.segKey = k;
          blk.addEventListener('dragstart', (e) => { try { e.dataTransfer.effectAllowed = 'move'; e.dataTransfer.setData('text/plain', k); } catch (_) {} blk.style.opacity = '0.45'; });
          blk.addEventListener('dragend', () => { blk.style.opacity = ''; blk.style.borderColor = ''; blk.draggable = false; });
          blk.addEventListener('dragover', (e) => { e.preventDefault(); try { e.dataTransfer.dropEffect = 'move'; } catch (_) {} blk.style.borderColor = 'var(--accent)'; });
          blk.addEventListener('dragleave', () => { blk.style.borderColor = ''; });
          blk.addEventListener('drop', (e) => { e.preventDefault(); blk.style.borderColor = ''; let from = ''; try { from = e.dataTransfer.getData('text/plain'); } catch (_) {} segReorderTo(from, k); });
          const head = document.createElement('div');
          head.className = 'bh'; head.style.gridColumn = '1/-1'; head.style.marginBottom = '2px';
          const grip = document.createElement('span');
          grip.textContent = '⠿'; grip.title = bspSubtitleT('subtitle_seg_drag', 'Glisser pour réordonner');
          grip.className = 'bsp-st-grip';
          grip.addEventListener('mousedown', () => { blk.draggable = true; });
          grip.addEventListener('mouseup', () => { blk.draggable = false; });
          head.appendChild(grip);
          const title = document.createElement('div');
          title.style.cssText = 'flex:1';
          title.textContent = (idx + 1) + '. ' + (segLabels[k] || k);
          head.appendChild(title);
          const mkMove = (arrow, dir, disabled) => {
            const b = document.createElement('button');
            b.type = 'button'; b.textContent = arrow; b.title = dir < 0 ? bspSubtitleT('subtitle_seg_up', 'Monter') : bspSubtitleT('subtitle_seg_down', 'Descendre');
            b.style.cssText = 'width:26px;height:24px;border-radius:7px;border:1px solid rgba(255,255,255,.12);background:rgba(255,255,255,.05);color:#cdd6e4;font-size:12px;' + (disabled ? 'opacity:.3;cursor:default' : 'cursor:pointer');
            if (!disabled) b.onclick = () => segMove(k, dir);
            return b;
          };
          head.appendChild(mkMove('▲', -1, idx === 0));
          head.appendChild(mkMove('▼', 1, idx === segDisplay.length - 1));
          blk.appendChild(head);
          blk.appendChild(field(bspSubtitleT('subtitle_field_anim', 'Animation'), selectCtl(animOpts, sub.seg[k].template, (v) => { sub.seg[k].template = v; commit(false); })));
          blk.appendChild(field(bspSubtitleT('subtitle_anim_in', 'Entrée'), numRow(sub.seg[k].inMs, 0, 3000, 50, 'ms', (n) => { sub.seg[k].inMs = n; commit(false); })));
          blk.appendChild(field(bspSubtitleT('subtitle_anim_out', 'Sortie'), numRow(sub.seg[k].outMs, 0, 3000, 50, 'ms', (n) => { sub.seg[k].outMs = n; commit(false); })));
          grid.appendChild(blk);
        });
      } else {
        grid.appendChild(field(bspSubtitleT('subtitle_field_anim', 'Animation'), selectCtl(animOpts, sub.anim.template, (v) => { sub.anim.template = v; commit(false); })));
        grid.appendChild(field(bspSubtitleT('subtitle_anim_in', 'Durée entrée'), numRow(sub.anim.inMs, 0, 3000, 50, 'ms', (n) => { sub.anim.inMs = n; commit(false); })));
        grid.appendChild(field(bspSubtitleT('subtitle_anim_out', 'Durée sortie'), numRow(sub.anim.outMs, 0, 3000, 50, 'ms', (n) => { sub.anim.outMs = n; commit(false); })));
      }
      // Fondu du FOND DE SCÈNE plein cadre (fade-in / fade-out), durées propres — visible dès
      // qu'un fond de scène est actif.
      if (sub.scene && sub.scene.type !== 'none') {
        const sfHint = document.createElement('div');
        sfHint.style.cssText = 'grid-column:1/-1;font-size:11px;color:var(--text-secondary);margin-top:2px';
        sfHint.textContent = bspSubtitleT('subtitle_scene_fade_hint', 'Fondu du fond de scène (plein cadre) :');
        grid.appendChild(sfHint);
        grid.appendChild(field(bspSubtitleT('subtitle_scene_fade_in', 'Fondu entrée (fond)'), numRow(sub.scene.fadeInMs, 0, 5000, 50, 'ms', (n) => { sub.scene.fadeInMs = n; commit(false); })));
        grid.appendChild(field(bspSubtitleT('subtitle_scene_fade_out', 'Fondu sortie (fond)'), numRow(sub.scene.fadeOutMs, 0, 5000, 50, 'ms', (n) => { sub.scene.fadeOutMs = n; commit(false); })));
      }

      // Couleurs par élément
      grid = secColors;
      grid.appendChild(field(bspSubtitleT('subtitle_color_label', 'Couleur libellé'), colorCtl(sub.colors.label, false, (v) => { sub.colors.label = v; commit(false); })));
      grid.appendChild(field(bspSubtitleT('subtitle_color_value', 'Couleur texte'), colorCtl(sub.colors.value, false, (v) => { sub.colors.value = v; commit(false); })));
      grid.appendChild(field(bspSubtitleT('subtitle_color_accent', 'Couleur accent'), colorCtl(sub.colors.accent, false, (v) => { sub.colors.accent = v; commit(false); bspTouchSubtitleListRow(sub); })));
      grid.appendChild(field(bspSubtitleT('subtitle_color_bg', 'Fond'), colorCtl(sub.colors.bg, true, (v) => { sub.colors.bg = v; commit(false); })));

      // ── Image (photo) : vignette ronde depuis la banque média, tous types ──
      grid = secImage;
      grid.appendChild(field(bspSubtitleT('subtitle_image_show', 'Afficher une photo'), toggleBtns([
        [bspSubtitleT('common_on', 'On'), !!sub.image.on, () => { sub.image.on = true; bspRenderSubtitleLibrary(); commit(false); }],
        [bspSubtitleT('common_off', 'Off'), !sub.image.on, () => { sub.image.on = false; bspRenderSubtitleLibrary(); commit(false); }]
      ]), true));
      if (sub.image.on) {
        // Sélecteur : bandeau de vignettes de la banque média (images) + Importer + Aucune.
        const picker = document.createElement('div');
        picker.style.cssText = 'grid-column:1/-1;display:flex;flex-direction:column;gap:8px';
        const strip = document.createElement('div');
        strip.style.cssText = 'display:flex;gap:8px;flex-wrap:wrap;max-height:150px;overflow:auto;padding:2px';
        const items = (typeof bspMediaList === 'function' ? bspMediaList() : []).filter((m) => m && m.type === 'image');
        if (!items.length) {
          const em = document.createElement('div');
          em.style.cssText = 'font-size:11px;color:var(--text-secondary);padding:6px';
          em.textContent = bspSubtitleT('subtitle_image_empty', 'Aucune photo dans la banque. Importez-en une.');
          strip.appendChild(em);
        }
        items.forEach((m) => {
          const ref = 'bank:' + m.id;
          const th = document.createElement('button');
          th.type = 'button'; th.title = m.name || '';
          const sel = (sub.image.ref === ref);
          th.style.cssText = 'flex:none;width:64px;height:64px;border-radius:50%;overflow:hidden;cursor:pointer;padding:0;background:#0a0d14;' +
            (sel ? 'border:3px solid var(--accent)' : 'border:1px solid var(--border)');
          th.innerHTML = `<img src="${m.dataUrl}" alt="" style="width:100%;height:100%;object-fit:cover;display:block">`;
          th.onclick = () => { sub.image.ref = ref; bspRenderSubtitleLibrary(); commit(false); };
          strip.appendChild(th);
        });
        picker.appendChild(strip);
        const pickerBar = document.createElement('div');
        pickerBar.style.cssText = 'display:flex;gap:8px;flex-wrap:wrap';
        const importBtn = document.createElement('button');
        importBtn.type = 'button'; importBtn.className = 'btn'; importBtn.style.cssText = 'background:var(--bg-dark)';
        importBtn.textContent = '＋ ' + bspSubtitleT('subtitle_image_import', 'Importer une photo');
        const fileIn = document.createElement('input');
        fileIn.type = 'file'; fileIn.accept = 'image/*'; fileIn.style.display = 'none';
        fileIn.onchange = async () => {
          if (!fileIn.files || !fileIn.files.length || typeof bspMediaImportFiles !== 'function') return;
          const before = (typeof bspMediaList === 'function' ? bspMediaList() : []).filter((m) => m.type === 'image');
          await bspMediaImportFiles(fileIn.files);
          const after = (typeof bspMediaList === 'function' ? bspMediaList() : []).filter((m) => m.type === 'image');
          const added = after.find((m) => !before.some((b) => b.id === m.id)); // le plus récent nouvel élément
          if (added) sub.image.ref = 'bank:' + added.id;
          bspRenderSubtitleLibrary(); commit(false);
        };
        importBtn.onclick = () => fileIn.click();
        pickerBar.appendChild(importBtn); pickerBar.appendChild(fileIn);
        if (sub.image.ref) {
          const none = document.createElement('button');
          none.type = 'button'; none.className = 'btn'; none.style.cssText = 'background:var(--bg-dark)';
          none.textContent = '✕ ' + bspSubtitleT('subtitle_image_none', 'Aucune');
          none.onclick = () => { sub.image.ref = ''; bspRenderSubtitleLibrary(); commit(false); };
          pickerBar.appendChild(none);
        }
        picker.appendChild(pickerBar);
        grid.appendChild(picker);
        // Position (au-dessus / gauche / droite) + taille + fond (transparent possible)
        if (!isLt) {
        grid.appendChild(field(bspSubtitleT('subtitle_image_position', 'Position photo'), toggleBtns([
          [bspSubtitleT('subtitle_image_pos_above', 'Au-dessus'), sub.image.position === 'above', () => { sub.image.position = 'above'; bspRenderSubtitleLibrary(); commit(false); }],
          [bspSubtitleT('subtitle_image_pos_left', 'Gauche'), sub.image.position === 'left', () => { sub.image.position = 'left'; bspRenderSubtitleLibrary(); commit(false); }],
          [bspSubtitleT('subtitle_image_pos_right', 'Droite'), sub.image.position === 'right', () => { sub.image.position = 'right'; bspRenderSubtitleLibrary(); commit(false); }]
        ]), true));
        grid.appendChild(field(bspSubtitleT('subtitle_image_size', 'Taille photo'), numRow(sub.image.size, 40, 480, 5, 'px', (n) => { sub.image.size = n; commit(false); })));
        const bgBox = document.createElement('div');
        bgBox.style.cssText = 'display:flex;align-items:center;gap:8px;flex-wrap:wrap';
        bgBox.appendChild(colorCtl(sub.image.bg || '#00000000', true, (v) => { sub.image.bg = v; commit(false); }));
        const clearBg = document.createElement('button');
        clearBg.type = 'button'; clearBg.style.cssText = 'padding:6px 10px;border-radius:6px;border:1px solid var(--border);cursor:pointer;font-size:11px;font-weight:600;background:#0a0d14;color:var(--text)';
        clearBg.textContent = bspSubtitleT('subtitle_image_bg_none', 'Transparent');
        clearBg.onclick = () => { sub.image.bg = ''; bspRenderSubtitleLibrary(); commit(false); };
        bgBox.appendChild(clearBg);
        grid.appendChild(field(bspSubtitleT('subtitle_image_bg', 'Fond derrière la photo'), bgBox));
        }
      }

      // ── Fond de scène plein cadre : couleur unie / dégradé / image, + opacité (transparence) ──
      grid = secScene;
      grid.appendChild(field(bspSubtitleT('subtitle_scene_type', 'Type de fond'), seg([
        ['none', bspSubtitleT('subtitle_scene_none', 'Aucun')],
        ['solid', bspSubtitleT('subtitle_scene_solid', 'Couleur')],
        ['gradient', bspSubtitleT('subtitle_scene_gradient', 'Dégradé')],
        ['image', bspSubtitleT('subtitle_scene_image', 'Image')]
      ], sub.scene.type, (v) => { sub.scene.type = v; bspRenderSubtitleLibrary(); commit(false); }), true));
      if (sub.scene.type !== 'none') {
        grid.appendChild(field(bspSubtitleT('subtitle_scene_extent', 'Étendue'), seg([
          ['screen', bspSubtitleT('subtitle_scene_extent_screen', "Tout l'écran")],
          ['card', bspSubtitleT('subtitle_scene_extent_card', 'Sous-titre seul')]
        ], sub.scene.extent, (v) => { sub.scene.extent = v; bspRenderSubtitleLibrary(); commit(false); }), true));
      }
      if (sub.scene.type === 'solid') {
        grid.appendChild(field(bspSubtitleT('subtitle_scene_color', 'Couleur (hex + alpha)'), colorCtl(sub.scene.color, true, (v) => { sub.scene.color = v; commit(false); }), true));
      } else if (sub.scene.type === 'gradient') {
        grid.appendChild(field(bspSubtitleT('subtitle_scene_grad_from', 'Couleur début'), colorCtl(sub.scene.gradFrom, true, (v) => { sub.scene.gradFrom = v; commit(false); })));
        grid.appendChild(field(bspSubtitleT('subtitle_scene_grad_to', 'Couleur fin'), colorCtl(sub.scene.gradTo, true, (v) => { sub.scene.gradTo = v; commit(false); })));
        grid.appendChild(field(bspSubtitleT('subtitle_scene_grad_angle', 'Angle'), numRow(sub.scene.gradAngle, 0, 360, 5, '°', (n) => { sub.scene.gradAngle = n; commit(false); }), true));
      } else if (sub.scene.type === 'image') {
        const picker = mediaPickerEl(sub.scene.ref);
        picker._onPick = (ref) => { sub.scene.ref = ref; bspRenderSubtitleLibrary(); commit(false); };
        grid.appendChild(picker);
        grid.appendChild(field(bspSubtitleT('subtitle_scene_fit', 'Cadrage'), seg([
          ['cover', bspSubtitleT('subtitle_scene_fit_cover', 'Remplir')],
          ['contain', bspSubtitleT('subtitle_scene_fit_contain', 'Contenir')]
        ], sub.scene.fit, (v) => { sub.scene.fit = v; commit(false); })));
      }
      if (sub.scene.type !== 'none') {
        grid.appendChild(field(bspSubtitleT('subtitle_scene_opacity', 'Opacité (transparence)'), numRow(sub.scene.opacity, 0, 100, 1, '%', (n) => { sub.scene.opacity = n; commit(false); }), true));
      }

      // Modèle animé : les réglages de l'habillage classique ne s'appliquent pas → masqués.
      if (isLt) {
        [secShadow, secColors, secAnim, secImage].forEach((g) => { g.parentElement.style.display = 'none'; });
      }

      if (!isLt) secModel.parentElement.style.display = 'none';

      // Supprimer (pleine largeur, sous les sections)
      const del = document.createElement('button');
      del.type = 'button'; del.className = 'bsp-st-btn';
      del.style.cssText = 'align-self:start;background:rgba(255,59,48,.12);color:#ff8a8a;border-color:rgba(255,59,48,.35)';
      del.textContent = '🗑  ' + bspSubtitleT('subtitle_delete', 'Supprimer ce sous-titre');
      del.onclick = () => bspDeleteSubtitle(sub.id);
      setsCol.appendChild(del);

      return wrap;
    }

    function bspSubtitleApplyDesignToAll(baseSub, sub) {
      const design = bspSubtitleDesignClone(sub);
      BSP_SUB_DESIGN_KEYS.forEach((k) => { baseSub[k] = design[k]; });
      bspSubtitleLookSync(baseSub);
      baseSub.outputs = {};
      bspSubtitleWork = null; bspSubtitlesPersist(); bspRenderSubtitleLibrary();
      bspSubToast(bspSubtitleT('subtitle_apply_all_done', 'Réglages appliqués à tous les écrans'));
    }
    const bspSubtitleZoneName = (k) => k === 'r' ? bspSubtitleT('subtitle_fmt_label', 'Libellé') : k === 'x' ? bspSubtitleT('subtitle_field_extra', 'Troisième ligne') : bspSubtitleT('subtitle_fmt_value', 'Texte');
    // Zones réellement affichées par le modèle (ordre : libellé, texte, 3e ligne).
    function bspSubtitleZoneList(sub) {
      const z = window.bspLtx.zonesOf(sub);
      return ['r', 'n', 'x'].filter((k) => z.indexOf(k) !== -1);
    }

    // Cadre à poignées sur l'aperçu : largeur et hauteur de la zone (bleu), taille du texte (jaune).
    // Un clic sur un texte de l'aperçu choisit sa zone.
    function bspSubtitleZoneBox(wrapEl, stage, sub, commit) {
      const box = document.createElement('div'); box.className = 'bsp-st-zbox'; box.hidden = true;
      const right = /right$/.test(sub.position), mid = /center$/.test(sub.position);
      box.classList.toggle('is-right', right);
      const zone = () => sub.zones[bspSubtitleZone];
      const parts = () => Array.from(stage.querySelectorAll(`[data-z="${bspSubtitleZone}"]`));
      const card = () => { const c = bspSubtitleCardEl(stage); return c && c._ltx ? c._ltx : null; };
      let hidden = false;
      const api = {
        place() {
          if (bspSubtitleZoneList(sub).indexOf(bspSubtitleZone) === -1) bspSubtitleZone = 'n';
          const L = hidden ? [] : parts(), o = card();
          box.hidden = !L.length || !o || o.dir < 0;
          if (box.hidden) return;
          const b = wrapEl.getBoundingClientRect(), R = L.map((e) => e.getBoundingClientRect());
          const l = Math.min(...R.map((r) => r.left)), t = Math.min(...R.map((r) => r.top)), r = Math.max(...R.map((x) => x.right)), d = Math.max(...R.map((x) => x.bottom));
          if (r - l < 2) { box.hidden = true; return; }
          const q = (b.width / (wrapEl.offsetWidth || 1)) || 1; // pop-up en cours d'ouverture : il est encore réduit
          box.style.left = ((l - b.left) / q - 4) + 'px'; box.style.top = ((t - b.top) / q - 4) + 'px';
          box.style.width = ((r - l) / q + 8) + 'px'; box.style.height = ((d - t) / q + 8) + 'px';
        },
        hide(on) { hidden = !!on; api.place(); },
        info() { const o = card(); return o ? { lines: o.lines, shrink: o.shrink, capped: o.capped } : null; },
        onDrag: null
      };
      [['w', bspSubtitleT('subtitle_zone_width', 'Largeur')], ['h', bspSubtitleT('subtitle_zone_height', 'Hauteur')], ['s', bspSubtitleT('subtitle_zone_size', 'Taille du texte')]].forEach(([k, name]) => {
        const g = document.createElement('i'); g.className = 'h-' + k; g.title = name; box.appendChild(g);
        g.addEventListener('pointerdown', (e) => {
          const el = parts()[0], o = card(); if (!el || !o) return;
          e.preventDefault(); e.stopPropagation();
          try { g.setPointerCapture(e.pointerId); } catch (_) {}
          const doc = g.ownerDocument; // toute la fenêtre : le curseur quitte vite la poignée
          const z = zone(), x0 = e.clientX, y0 = e.clientY, w0 = el.offsetWidth, h0 = z.h, s0 = z.s, bh = box.offsetHeight || 1;
          const px = (stage.clientWidth / 1920) * (o.z || 1) * (sub.preset.id === 1 ? 0.86 : 1) || 1;
          const move = (v) => {
            const dx = (v.clientX - x0) * (right ? -1 : 1) * (mid ? 2 : 1), dy = y0 - v.clientY;
            if (k === 'w') z.w = Math.round(Math.max(200, Math.min(1700, w0 + dx / px)));
            else if (k === 'h') z.h = Math.round(Math.max(0, Math.min(120, h0 + dy / px / 2)));
            else z.s = Math.round(Math.max(0.5, Math.min(2, s0 * (1 + dy / bh))) * 100) / 100;
            commit(false); if (api.onDrag) api.onDrag();
          };
          const evs = [['pointermove', (v) => { if (v.buttons) move(v); else end(); }], ['pointerup', () => end()], ['pointercancel', () => end()]];
          const end = () => evs.forEach(([n, fn]) => doc.removeEventListener(n, fn));
          evs.forEach(([n, fn]) => doc.addEventListener(n, fn));
        });
      });
      stage.addEventListener('click', (e) => {
        const hit = bspSubtitleZoneList(sub).find((k) => Array.from(stage.querySelectorAll(`[data-z="${k}"]`)).some((el) => { const r = el.getBoundingClientRect(); return e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom; }));
        if (hit && hit !== bspSubtitleZone) { bspSubtitleZone = hit; bspRenderSubtitleLibrary(); }
      });
      wrapEl.appendChild(box);
      return api;
    }

    // « Police & texte » d'un modèle animé : mise en forme et taille de la zone choisie.
    function bspSubtitleZoneControls(grid, sub, ui) {
      const TR = bspSubtitleT, list = bspSubtitleZoneList(sub);
      if (list.indexOf(bspSubtitleZone) === -1) bspSubtitleZone = 'n';
      const z = sub.zones[bspSubtitleZone], f = window.bspLtx.fmtOf(sub, bspSubtitleZone);
      const redo = () => { bspRenderSubtitleLibrary(); ui.commit(false); };
      const set = (k, v) => () => { z[k] = v; redo(); };
      grid.appendChild(ui.field(TR('subtitle_zone', 'Zone à régler'), ui.toggleBtns(list.map((k) => [bspSubtitleZoneName(k), k === bspSubtitleZone, () => { bspSubtitleZone = k; bspRenderSubtitleLibrary(); }])), true));
      grid.appendChild(ui.field(TR('subtitle_zone_weight', 'Épaisseur'), ui.toggleBtns([[400, TR('subtitle_weight_normal', 'Normal')], [700, TR('subtitle_bold', 'Gras')], [900, TR('subtitle_weight_black', 'Très gras')]].map(([w, n]) => [n, f.weight === w, set('b', w)])), true));
      grid.appendChild(ui.field(TR('subtitle_field_style', 'Style'), ui.toggleBtns([
        [TR('subtitle_italic', 'Italique'), f.italic, set('i', !f.italic)],
        ['AA', z.c === 'upper', set('c', z.c === 'upper' ? '' : 'upper'), TR('subtitle_case_upper', 'Majuscules')],
        ['aa', z.c === 'lower', set('c', z.c === 'lower' ? '' : 'lower'), TR('subtitle_case_lower', 'Minuscules')]
      ])));
      grid.appendChild(ui.field(TR('subtitle_field_align', 'Alignement'), ui.toggleBtns([['left', '⇤', TR('subtitle_align_left', 'Gauche')], ['center', '↔', TR('subtitle_align_center', 'Centre')], ['right', '⇥', TR('subtitle_align_right', 'Droite')]].map(([a, s, n]) => [s, z.a === a, set('a', z.a === a ? '' : a), n]))));
      const note = document.createElement('div'); note.className = 'bsp-st-note';
      const say = () => {
        const i = ui.zbox.info(), q = [];
        if (i && i.shrink < 0.99) q.push(TR('subtitle_zone_shrunk', 'Texte réduit pour tenir sur 3 lignes au maximum :') + ' ' + Math.round(i.shrink * 100) + ' %.');
        if (i && i.capped) q.push(TR('subtitle_zone_capped', "Ensemble réduit pour rester dans l'écran."));
        note.textContent = q.join(' ') || TR('subtitle_zone_hint', "La touche Entrée coupe la ligne. Sur l'aperçu, cliquez un texte puis tirez ses poignées.");
      };
      const row = (label, val, lo, hi, step, unit, fn, show) => {
        const c = ui.numRow(val, lo, hi, step, unit, (n) => { fn(n); ui.commit(false); sync(); });
        grid.appendChild(ui.field(label, c, true));
        return { r: c.querySelector('input'), o: c.querySelector('.bsp-st-numval'), show };
      };
      const rows = {};
      const sync = () => {
        rows.s.r.value = Math.round(z.s * 100); rows.s.o.textContent = Math.round(z.s * 100) + ' %';
        rows.w.r.value = z.w || 1000; rows.w.o.textContent = z.w ? z.w + ' px' : 'Auto'; auto.hidden = !z.w;
        rows.h.r.value = z.h; rows.h.o.textContent = '+ ' + z.h + ' px';
        say();
      };
      const auto = document.createElement('button'); auto.type = 'button'; auto.className = 'bsp-st-btn'; auto.style.cssText = 'grid-column:1/-1;justify-self:start';
      auto.textContent = TR('subtitle_zone_auto', 'Largeur automatique'); auto.onclick = () => { z.w = 0; ui.commit(false); sync(); };
      rows.s = row(TR('subtitle_zone_size', 'Taille du texte'), 100, 50, 200, 5, ' %', (n) => { z.s = n / 100; });
      rows.w = row(TR('subtitle_zone_w_long', 'Largeur de la zone (décide du retour à la ligne)'), 1000, 200, 1700, 10, ' px', (n) => { z.w = n; });
      grid.appendChild(auto);
      rows.h = row(TR('subtitle_zone_h_long', 'Hauteur de la zone'), 0, 0, 120, 2, ' px', (n) => { z.h = n; });
      grid.appendChild(note);
      sync(); ui.zbox.onDrag = sync;
      const bar = document.createElement('div'); bar.className = 'bsp-st-actions'; bar.style.gridColumn = '1/-1';
      const reset = document.createElement('button'); reset.type = 'button'; reset.className = 'bsp-st-btn'; reset.textContent = '↺ ' + TR('subtitle_zone_reset', "Réglages d'origine");
      reset.onclick = () => { Object.keys(sub.zones).forEach((k) => { sub.zones[k] = { s: 1, w: 0, h: 0, b: 0, i: null, c: '', a: '' }; }); redo(); };
      const all = document.createElement('button'); all.type = 'button'; all.className = 'bsp-st-btn'; all.textContent = TR('subtitle_apply_all', 'Appliquer ces réglages à tous les écrans'); all.onclick = ui.applyAll;
      bar.appendChild(reset); bar.appendChild(all); grid.appendChild(bar);
    }

    // Modèles 7, 8 et 13 : icône du pack OU logo de la banque d'images, couleur et taille à part.
    function bspSubtitleIconSection(grid, sub, ui) {
      const TR = bspSubtitleT, ic = sub.icon, ltx = window.bspLtx;
      const redo = () => { bspRenderSubtitleLibrary(); ui.commit(false); };
      grid.appendChild(ui.field(TR('subtitle_icon_mode', 'Afficher'), ui.seg([['icon', TR('subtitle_icon_mode_icon', 'Une icône')], ['logo', TR('subtitle_icon_mode_logo', 'Mon logo')]], ic.mode, (v) => { ic.mode = v; redo(); }), true));
      if (ic.mode === 'logo') {
        const pick = ui.mediaPickerEl(ic.ref);
        pick._onPick = (ref) => { ic.ref = ref; redo(); };
        grid.appendChild(pick);
        if (!ic.ref) { const n = document.createElement('div'); n.className = 'bsp-st-note'; n.textContent = TR('subtitle_logo_none', "Choisissez une image : en attendant, l'icône reste affichée."); grid.appendChild(n); }
        grid.appendChild(ui.field(TR('subtitle_logo_shape', 'Forme du logo'), ui.toggleBtns([[TR('subtitle_logo_full', 'Entier'), !ic.round, () => { ic.round = false; redo(); }], [TR('subtitle_logo_round', 'Rond (photo)'), !!ic.round, () => { ic.round = true; redo(); }]]), true));
      } else {
        const pack = document.createElement('div'); pack.className = 'bsp-st-icons';
        Object.keys(ltx.icons).forEach((g, i) => {
          const h = document.createElement('div'); h.className = 'gh'; h.textContent = TR('subtitle_icon_group_' + (i + 1), g); pack.appendChild(h);
          Object.keys(ltx.icons[g]).forEach((k) => {
            const b = document.createElement('button'); b.type = 'button'; b.dataset.icon = k;
            b.className = 'ib' + (k === ic.key ? ' is-active' : ''); b.setAttribute('aria-pressed', k === ic.key ? 'true' : 'false');
            b.title = TR('subtitle_icon_' + k, ltx.icons[g][k][0]); b.setAttribute('aria-label', b.title);
            b.innerHTML = ltx.iconSvg(k); b.onclick = () => { ic.key = k; redo(); };
            pack.appendChild(b);
          });
        });
        grid.appendChild(pack);
      }
      if (ic.mode !== 'logo' || !ic.ref) {
        const warn = document.createElement('div'); warn.className = 'bsp-st-note is-warn';
        const lum = (h) => { const v = [1, 3, 5].map((i) => parseInt(String(h).slice(i, i + 2), 16) / 255).map((x) => x <= 0.04045 ? x / 12.92 : Math.pow((x + 0.055) / 1.055, 2.4)); return 0.2126 * v[0] + 0.7152 * v[1] + 0.0722 * v[2]; };
        const check = () => { // seul le modèle 13 pose l'icône sur la Forme 1
          const a = lum(ltx.iconColorOf(sub)), b = lum(ltx.colorsOf(sub).c1), r = (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
          warn.textContent = (sub.preset.id === 13 && r < 1.8) ? TR('subtitle_icon_low', 'L’icône se voit mal sur la Forme 1 : prenez une couleur plus contrastée.') : '';
          warn.hidden = !warn.textContent;
        };
        grid.appendChild(ui.field(TR('subtitle_icon_color', "Couleur de l'icône (à part des Formes)"), ui.colorCtl(ltx.iconColorOf(sub), false, (v) => { ic.color = v; check(); ui.commit(false); }), true));
        if (ic.color) { const b = document.createElement('button'); b.type = 'button'; b.className = 'bsp-st-btn'; b.style.cssText = 'grid-column:1/-1;justify-self:start'; b.textContent = TR('subtitle_icon_color_auto', "Couleur d'origine"); b.onclick = () => { ic.color = ''; redo(); }; grid.appendChild(b); }
        check(); grid.appendChild(warn);
      }
      grid.appendChild(ui.field(ic.mode === 'logo' ? TR('subtitle_logo_size', 'Taille du logo') : TR('subtitle_icon_size', "Taille de l'icône"), ui.numRow(Math.round(ic.size * 100), 50, 130, 5, ' %', (n) => { ic.size = n / 100; ui.commit(false); }), true));
    }

    // Section « Modèle animé » de l'éditeur. La galerie montre les 28 modèles avec les vrais textes.
    const BSP_SUB_PALETTES = [['#d4a017', '#ffffff', '#1b1b1b', '#ffffff'], ['#1f6feb', '#ffffff', '#ffffff', '#ffffff'], ['#c62839', '#ffffff', '#ffffff', '#ffffff'], ['#0f8a5f', '#f4e7b0', '#ffffff', '#ffffff'], ['#ffffff', '#e0a526', '#1b1b1b', '#ffffff'], ['#e9632b', '#23314f', '#ffffff', '#ffffff']];
    let bspSubtitleGalleryScroll = 0;
    function bspSubtitleModelSection(grid, sub, ui) {
      const ltx = window.bspLtx, ps = sub.preset, TR = bspSubtitleT;
      const redo = () => { bspRenderSubtitleLibrary(); ui.commit(false); };
      const note = document.createElement('div');
      note.className = 'bsp-st-note bsp-st-gnote';
      note.textContent = TR('subtitle_model_hint', "Le modèle, l'emplacement, la taille et l'arrière-plan se règlent pour l'écran choisi dans « Sortie ». Chaque modèle garde ses propres réglages ; l'arrière-plan et les textes restent les mêmes.");
      ui.mainCol.appendChild(note);
      const gal = document.createElement('div');
      gal.className = 'bsp-st-models';
      // Vignette : le modèle avec SES réglages, mais cadrée (taille 1, coin fixe, sans fond).
      const mini = (id) => { const c = JSON.parse(JSON.stringify(sub)); c.outputs = {}; bspSubtitleSetModel(c, id); c.scale = 1; c.position = 'bot-left'; c.scene.type = 'none'; return c; };
      [{ id: 0, name: TR('subtitle_model_classic', 'Classique') }].concat(ltx.list).forEach((m) => {
        const b = document.createElement('button');
        b.type = 'button'; b.className = 'bsp-st-model' + (m.id === ps.id ? ' is-active' : '');
        b.setAttribute('aria-pressed', m.id === ps.id ? 'true' : 'false');
        b.dataset.model = String(m.id);
        const box = document.createElement('span'); box.className = 'vw';
        const cap = document.createElement('span'); cap.className = 'nm'; cap.textContent = (m.id ? m.id + '. ' : '') + TR('subtitle_model_' + m.id, m.name);
        b.appendChild(box); b.appendChild(cap); gal.appendChild(b);
        const ms = mini(m.id);
        const host = document.createElement('span'); host.className = 'cv';
        if (m.id) host.appendChild(ltx.card(ms, [940, 420])); else host.innerHTML = bspSubtitleCardHtml(ms);
        box.appendChild(host);
        if (m.id) {
          const card = host.firstElementChild; let tm = 0;
          b.onmouseenter = () => { clearTimeout(tm); ltx.play(card, 1); tm = setTimeout(() => { const out = ltx.play(card, -1); tm = setTimeout(() => ltx.play(card, 1), out + 150); }, ltx.times(ms).inMs + 900); };
          b.onmouseleave = () => { clearTimeout(tm); card._ltx.settle(); };
        }
        b.onclick = () => {
          bspSubtitleGalleryScroll = gal.scrollTop; bspSubtitleSetModel(sub, m.id); redo();
          // Montre tout de suite l'animation choisie dans le grand aperçu.
          const st = (bspStEl('subtitle-editor') || document).querySelector('.bsp-st-stage'), c = st && bspSubtitleCardEl(st);
          if (m.id && c && c._ltx) ltx.play(c, 1);
        };
      });
      gal.addEventListener('scroll', () => { bspSubtitleGalleryScroll = gal.scrollTop; });
      ui.mainCol.appendChild(gal);
      setTimeout(() => { gal.scrollTop = bspSubtitleGalleryScroll; }, 0);
      if (!ps.id) return;

      // Couleurs (communes à tous les écrans)
      const cur = ltx.colorsOf(sub);
      const pals = document.createElement('div'); pals.className = 'bsp-st-pals';
      const orig = document.createElement('button'); orig.type = 'button'; orig.className = 'bsp-st-segbtn' + (sub.presetColors.custom ? '' : ' is-active');
      orig.textContent = TR('subtitle_model_colors_orig', 'Couleurs d’origine');
      orig.onclick = () => { sub.presetColors.custom = false; redo(); };
      pals.appendChild(orig);
      BSP_SUB_PALETTES.forEach((p, i) => {
        const b = document.createElement('button'); b.type = 'button'; b.className = 'pal'; b.title = TR('subtitle_model_palette', 'Palette') + ' ' + (i + 1); b.setAttribute('aria-label', b.title);
        b.style.background = `linear-gradient(90deg, ${p[0]} 50%, ${p[1]} 50%)`;
        b.onclick = () => { sub.presetColors = { custom: true, c1: p[0], c2: p[1], t1: p[2], t2: p[3] }; redo(); };
        pals.appendChild(b);
      });
      grid.appendChild(ui.field(TR('subtitle_model_colors', 'Couleurs (tous les écrans)'), pals, true));
      const mdl = ltx.list[ps.id - 1];
      // Deux blocs (9, 21, 26) : chacun a sa forme et sa couleur de texte.
      const duo = [['c1', TR('subtitle_model_duo_c1', 'Forme du texte')], ['t1', TR('subtitle_model_duo_t1', 'Couleur du texte')], ['c2', TR('subtitle_model_duo_c2', 'Forme du libellé')], ['t3', TR('subtitle_model_duo_t3', 'Couleur du libellé')]];
      if (mdl.duo && ltx.zonesOf(sub).indexOf('x') !== -1) duo.push(['t2', TR('subtitle_field_extra', 'Troisième ligne')]);
      (mdl.duo ? duo : [['c1', TR('subtitle_model_c1', 'Forme 1')], ['c2', TR('subtitle_model_c2', 'Forme 2')], ['t1', TR('subtitle_model_t1', 'Texte sur la forme')], ['t2', TR('subtitle_model_t2', 'Texte hors forme')]].filter(([k]) => k !== 'c2' || mdl.c2)).forEach(([k, lbl]) => {
        grid.appendChild(ui.field(lbl, ui.colorCtl(k === 't3' ? ltx.labelColorOf(sub) : cur[k], false, (v) => {
          const t3 = mdl.duo ? ltx.labelColorOf(sub) : '';
          if (!sub.presetColors.custom) sub.presetColors = Object.assign({}, ltx.model(sub).c, { custom: true });
          if (t3) sub.presetColors.t3 = t3; // régler le texte ne change plus le libellé
          sub.presetColors[k] = v; orig.classList.remove('is-active'); ui.commit(false);
        })));
      });

      // Courbes + dessin
      const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
      svg.setAttribute('viewBox', '0 0 600 60'); svg.setAttribute('class', 'bsp-st-curve'); svg.setAttribute('preserveAspectRatio', 'none');
      const draw = () => {
        const path = (b, x, col) => { const X = (v) => (x + v * 240).toFixed(1), Y = (v) => (48 - v * 36).toFixed(1); return `<path d="M${X(0)} ${Y(0)}C${X(b[0])} ${Y(b[1])} ${X(b[2])} ${Y(b[3])} ${X(1)} ${Y(1)}" fill="none" stroke="${col}" stroke-width="3" vector-effect="non-scaling-stroke"/>`; };
        const a = ltx.curves[ps.easeIn], o = ltx.curves[ps.easeOut], f = ['cine', 'punch', 'reb'].indexOf(ps.easeOut) !== -1 ? ltx.mirror : (b) => b;
        svg.innerHTML = path(a.io, 30, '#2f9e5b') + path(a.out, 30, '#8fe0ae') + path(f(o.io), 330, '#e0503f') + path(f(o.out), 330, '#ff9d92');
      };
      draw();
      const eases = ltx.eases.map(([k, n]) => [k, TR('subtitle_ease_' + k, n)]);
      const show = (dir) => { const c = bspSubtitleCardEl(ui.stage); if (c && c._ltx) { if (dir < 0) { ltx.play(c, -1); setTimeout(() => { if (c.isConnected) c._ltx.settle(); }, ltx.times(sub).outMs + 500); } else ltx.play(c, 1); } };
      grid.appendChild(ui.field(TR('subtitle_model_ease_in', "Courbe d'entrée"), ui.selectCtl(eases, ps.easeIn, (v) => { ps.easeIn = v; draw(); ui.commit(false); show(1); })));
      grid.appendChild(ui.field(TR('subtitle_model_ease_out', 'Courbe de sortie'), ui.selectCtl(eases, ps.easeOut, (v) => { ps.easeOut = v; draw(); ui.commit(false); show(-1); })));
      grid.appendChild(svg);
      const tms = ltx.times(sub), base = tms.base, outBase = tms.outBase, sec = (m, b = base) => Math.round(b * m * 10) / 10;
      grid.appendChild(ui.field(TR('subtitle_model_in', "Durée d'entrée"), ui.numRow(sec(ps.inMul), sec(0.4), sec(2.5), 0.1, ' s', (n) => { ps.inMul = n / base; ui.commit(false); })));
      grid.appendChild(ui.field(TR('subtitle_model_out', 'Durée de sortie'), ui.numRow(sec(ps.outMul, outBase), sec(0.4, outBase), sec(2.5, outBase), 0.1, ' s', (n) => { ps.outMul = n / outBase; ui.commit(false); })));
      const all = document.createElement('button'); all.type = 'button'; all.className = 'bsp-st-btn'; all.style.gridColumn = '1/-1'; all.style.justifySelf = 'start';
      all.textContent = TR('subtitle_apply_all', 'Appliquer ces réglages à tous les écrans');
      all.onclick = ui.applyAll;
      grid.appendChild(all);
    }

    // Rafraîchit juste l'aperçu de la ligne de liste sélectionnée sans tout re-rendre (préserve
    // le focus des champs texte pendant la frappe).
    function bspTouchSubtitleListRow() { /* léger : la liste se resync au prochain rendu complet */ }

    if (typeof window !== 'undefined') {
      window.bspOpenSubtitleModal = bspOpenSubtitleModal;
      window.bspAddSubtitle = bspAddSubtitle;
      window.bspSubtitlesLoad = bspSubtitlesLoad;
      window.bspSubtitlesExport = bspSubtitlesExport;
      window.bspSubtitleCardEl = bspSubtitleCardEl;
    }
