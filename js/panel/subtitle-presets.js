    // ===== SOUS-TITRES ANIMÉS : 16 MODÈLES (complète subtitles.js) =====
    // Chargé par le panneau ET par BSP_display.html. Un sous-titre utilise un modèle quand
    // `sub.preset.id` vaut 1 à 16 (0 = habillage classique). Emplacement, taille, fond et choix du
    // modèle sont réglables PAR SORTIE (BSP_SUB_DESIGN_KEYS) ; textes et couleurs sont communs.
    // Chaque modèle = du HTML + des PISTES : [élément, propriété, de, à, début s, durée s, courbe,
    // décalage par lettre]. La SORTIE est le miroir dans le temps de l'entrée.
    // Tout passe par `transform` (pas translate/scale séparés) : compatible avec les anciens OBS.
    (function () {
      const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => '&#' + c.charCodeAt(0) + ';');
      const Ln=a=>a.map(l=>`<div class="x-ln"><div class="x-t">${esc(l)}</div></div>`).join('');
      const LL=a=>a.map(l=>`<div class="x-ln"><div class="x-t">${[...l].map(c=>`<span class="x-l">${esc(c)}</span>`).join('')}</div></div>`).join('');
      const ZN=(a,c='')=>a.length?`<div class="x-zn ${c}" data-z="n">${Ln(a)}</div>`:'',ZR=(a,c='')=>a.length?`<div class="x-zr ${c}" data-z="r">${Ln(a)}</div>`:'';
      // Pack d'icônes (tracés 24×24) des modèles 7, 8 et 13, rangé par groupe : clé → [nom, dessin].
      const PK={
      'Culte et Parole':{bible:['Bible','<path d="M5 19.500V5a2.500 2.500 0 0 1 2.500-2.500H19v19H7.500a2 2 0 0 1 0-4H19"/><path d="M12.500 6v7M10 8.500h5"/>'],
      croix:['Croix','<path d="M12 2.500v19M6 8.500h12"/>'],
      livre:['Livre ouvert','<path d="M12 6.500C10 4.800 6.500 4 2.500 4.200v14.500c4-.2 7.500.6 9.500 2.300 2-1.700 5.500-2.500 9.500-2.300V4.200C17.500 4 14 4.800 12 6.500zM12 6.500V21"/>'],
      flamme:['Flamme','<path d="M12 2.500c.6 3.700 6.500 6 6.500 12a6.500 6.500 0 0 1-13 0c0-2.400 1.100-4 2.500-5.300.2 1.600.9 2.600 2 3.100C9.600 8.500 10.200 5 12 2.500z"/>'],
      eglise:['Église','<path d="M12 1.800v5M10 3.800h4M12 6.800l5 4.200v10.500H7V11zM7 14l-4.500 2.500v5H7M17 14l4.500 2.500v5H17M10.200 21.500V18a1.800 1.800 0 0 1 3.600 0v3.500"/>'],
      couronne:['Couronne','<path d="M3 7.500l4.500 4L12 5l4.500 6.500 4.500-4-2 10.500H5zM5 21.200h14"/>'],
      coupe:['Sainte cène','<path d="M3 3h9v4.500a4.500 4.500 0 0 1-9 0zM7.500 12v8.500M4.500 20.500h6"/><circle cx="17.500" cy="16" r="4"/><path d="M17.500 14v4M15.500 16h4"/>'],
      goutte:['Baptême','<path d="M12 2.500c3.500 4.300 6.500 7.600 6.500 11.500a6.500 6.500 0 0 1-13 0C5.500 10.100 8.500 6.800 12 2.500zM9 14.500a3 3 0 0 0 3 3"/>']},
      'Orateur et musique':{micro:['Micro','<rect x="9" y="2.500" width="6" height="11" rx="3"/><path d="M5.500 11a6.500 6.500 0 0 0 13 0M12 17.500v4M8.500 21.500h7"/>'],
      orateur:['Orateur','<circle cx="12" cy="7.500" r="4.500"/><path d="M3.500 21.500a8.500 8.500 0 0 1 17 0"/>'],
      groupe:['Groupe','<circle cx="9" cy="8" r="4"/><path d="M1.800 20.500a7.200 7.200 0 0 1 14.400 0M16 4.300a4 4 0 0 1 0 7.400M18.500 14.500a7.200 7.200 0 0 1 3.700 6"/>'],
      bulle:['Parole','<path d="M21.500 11.500c0 4.400-4.200 8-9.500 8-1.300 0-2.600-.2-3.700-.6L3 21l1.600-4.400c-1.300-1.400-2.100-3.100-2.100-5.100 0-4.400 4.200-8 9.500-8s9.500 3.600 9.500 8zM8 11.500h.01M12 11.500h.01M16 11.500h.01"/>'],
      note:['Note','<circle cx="6" cy="18" r="3"/><circle cx="18" cy="16" r="3"/><path d="M9 18V5.500l12-2.500v13"/>'],
      casque:['Casque','<path d="M3 18v-5a9 9 0 0 1 18 0v5"/><rect x="3" y="14" width="4.500" height="7" rx="1.800"/><rect x="16.500" y="14" width="4.500" height="7" rx="1.800"/>'],
      piano:['Piano','<rect x="2.500" y="4" width="19" height="16" rx="2"/><path d="M8.800 20v-7M15.200 20v-7M7 4v9h3.600V4M13.400 4v9H17V4"/>'],
      video:['Vidéo','<rect x="2" y="6" width="13.500" height="12" rx="2.500"/><path d="M15.500 10.500L22 7v10l-6.500-3.500"/>']},
      'Annonces':{calendrier:['Date','<rect x="3" y="4.500" width="18" height="17" rx="2.500"/><path d="M3 10h18M8 2.500v4M16 2.500v4M8 14h.01M12 14h.01M16 14h.01M8 17.500h.01M12 17.500h.01"/>'],
      heure:['Heure','<circle cx="12" cy="12" r="9.500"/><path d="M12 6.500V12l4 2.500"/>'],
      lieu:['Lieu','<path d="M19.500 10c0 5.200-7.500 11.800-7.500 11.800S4.500 15.200 4.500 10a7.500 7.500 0 0 1 15 0z"/><circle cx="12" cy="10" r="2.700"/>'],
      annonce:['Annonce','<path d="M3 9.500v5h3.500L16 19.500v-15L6.500 9.500zM7 14.500l1.500 6h3L10 16.300M19.500 9a4.500 4.500 0 0 1 0 6"/>'],
      cloche:['Rappel','<path d="M18 9a6 6 0 0 0-12 0c0 7-3 8.500-3 8.500h18S18 16 18 9zM10 21a2.300 2.300 0 0 0 4 0"/>'],
      coeur:['Cœur','<path d="M12 21C5 15.800 2.500 12.700 2.500 8.800A5.200 5.200 0 0 1 12 6a5.200 5.200 0 0 1 9.500 2.800c0 3.900-2.500 7-9.500 12.200z"/>'],
      offrande:['Offrande','<rect x="3" y="11" width="18" height="10.500" rx="2"/><path d="M9.500 14.500h5"/><circle cx="12" cy="5" r="3"/>'],
      cadeau:['Cadeau','<rect x="2.500" y="7.500" width="19" height="4.500" rx="1"/><path d="M4.500 12v9.500h15V12M12 7.500v14M12 7.500C7 7.500 6 2.500 9 2.500c2.300 0 3 5 3 5s.7-5 3-5c3 0 2 5-3 5z"/>'],
      telephone:['Téléphone','<path d="M7.500 2.500H4.300A1.800 1.800 0 0 0 2.500 4.500 17.500 17.500 0 0 0 19.500 21.500a1.800 1.800 0 0 0 2-1.800v-3.200l-5-2-2 2.500a13 13 0 0 1-7.500-7.500l2.500-2z"/>'],
      web:['Site web','<circle cx="12" cy="12" r="9.500"/><path d="M2.500 12h19M12 2.500c5 5 5 14 0 19M12 2.500c-5 5-5 14 0 19"/>'],
      info:['Info','<circle cx="12" cy="12" r="9.500"/><path d="M12 11v6M12 7.300h.01"/>'],
      etoile:['Étoile','<path d="M12 2.500l2.900 6.100 6.600.9-4.800 4.600 1.200 6.700L12 17.600l-5.900 3.200 1.200-6.700L2.500 9.500l6.600-.9z"/>']}};
      const IK=Object.assign({},...Object.values(PK));
      const svg=(k)=>`<svg class="x-ig" viewBox="0 0 24 24" aria-hidden="true">${(IK[k]||IK.micro)[1]}</svg>`;
      // L'icône du pack OU le logo choisi dans la banque d'images. La taille est réglée sur l'enfant
      // (.x-ig) : l'animation, elle, joue sur le parent (.x-ic).
      const icon=(d)=>`<span class="x-ic">${d.img?`<img class="x-ig${d.round?' x-rd':''}" src="${esc(d.img)}" alt="">`:svg(d.icon)}</span>`;
      // ── Découpe en lignes ──
      // La touche Entrée décide ; sinon le texte passe à la ligne quand il dépasse la largeur de sa
      // zone (3 lignes au plus, équilibrées, de préférence après une ponctuation et jamais juste après
      // un petit mot). S'il ne tient toujours pas, SEUL ce texte rétrécit (facteur k).
      const cx=document.createElement('canvas').getContext('2d');let memo=new Map();
      // Une mesure prise avant l'arrivée de la police serait fausse : on ne la retient pas.
      const ready=(f)=>{try{return !document.fonts||document.fonts.check(f)}catch(_){return true}};
      const width=(t,px,f)=>{const key=f+'|'+t;let v=memo.get(key);if(v===undefined){if(memo.size>20000)memo=new Map();cx.font=f;v=cx.measureText(t).width/100*1.02;if(ready(f))memo.set(key,v)}return v*px};
      const SMALL=/^(le|la|les|un|une|de|du|des|et|ou|où|à|au|aux|en|par|sur|sous|pour|dans|avec|sans|que|qui|ne|se|ce|ces|sa|son|ses|ma|mon|mes|nos|vos|the|of|to|a|an|in|on|and|or|for|by|with|at|my|our)$/i;
      function split(words,n,W,even){
        const N=words.length;if(n>=N)return words.slice();
        let best=null;const J=(a,b)=>words.slice(a,b).join(' '),tot=W(words.join(' '))||1;
        const pen=(i)=>{const e=words[i-1];return(/[,;:.!?…]$/.test(e)?(even?0:-.15):0)+(SMALL.test(e)?.06:0)};
        const go=(st,left,ls,c,mx)=>{
          if(left===1){const x=J(st,N),m=Math.max(mx,W(x)),co=m/tot+c;if(!best||co<best.c)best={c:co,l:ls.concat(x)};return}
          for(let i=st+1;i<=N-left+1;i++){const x=J(st,i);go(i,left-1,ls.concat(x),c+pen(i),Math.max(mx,W(x)))}
        };
        go(0,n,[],0,0);return best.l;
      }
      function wrap(txt,px,f,max){
        let seg=String(txt).split(/\r?\n/).map((x)=>x.trim().replace(/\s+/g,' ')).filter(Boolean);
        if(!seg.length)return{lines:[],k:1};
        if(seg.length>3)seg=seg.slice(0,2).concat(seg.slice(2).join(' '));
        for(let k=1;;k*=.95){
          const W=(t)=>width(t,px*k,f),wide=(l)=>Math.max.apply(null,l.map(W))>max;let out=[];
          for(const x of seg){const w=x.split(' ');let n=1,l=[x];while(wide(l)&&n<3&&n<w.length){l=split(w,++n,W);if(wide(l))l=split(w,n,W,true)}out=out.concat(l)}
          if((out.length<=3&&!wide(out))||k<.08)return{lines:out,k};
        }
      }
      // Modèles « en deux temps » (2, 6, 12) : deux lignes même si le texte tient sur une seule.
      const two=(l,px,f)=>{if(l.length!==1)return l;const w=l[0].split(' ');return w.length<2?l:split(w,2,(t)=>width(t,px,f))};
      const B={ein:[.6,0,.9,.3],eout:[.1,.7,.1,1],eio:[.8,0,.2,1]};
      const STY={cine:{t:'Cinéma',io:[.83,0,.17,1],out:[.16,1,.3,1]},inout:{t:'Ease in-out',io:B.eio,out:B.eio},out:{t:'Ease out',io:B.eout,out:B.eout},in:{t:'Ease in',io:B.ein,out:B.ein},punch:{t:'Percutant',io:[.95,0,.05,1],out:[.02,.95,.1,1]},reb:{t:'Rebond',io:[.7,0,.2,1.12],out:[.3,1.5,.5,1]},lin:{t:'Sans courbe',io:[0,0,1,1],out:[0,0,1,1]}};
      const mir=b=>[1-b[2],1-b[3],1-b[0],1-b[1]], cb=b=>`cubic-bezier(${b.map(v=>+v.toFixed(3))})`;
      const I={r:'inset(0 100% 0 0)',l:'inset(0 0 0 100%)',b:'inset(0 0 100% 0)',t:'inset(100% 0 0 0)',o:'inset(0 0 0 0)'};
      const clip=(s,k,t,d,e='io')=>[s,'clipPath',I[k],I.o,t,d,e];
      const mv=(s,a,t,d,e='out',g=.1)=>[s,'translate',a,'0px 0px',t,d,e,g]; // g = décalage entre deux lignes
      const up='0px 112%',dn='0px -112%',lf='-104% 0px';
      const Y={c1:'#f7c52b',c2:'#ffffff',t1:'#1c1c1c',t2:'#ffffff'};
      // Chaque modèle : n / r = [taille, graisse, style] du texte et du libellé ; hp = marges latérales
      // des zones ; max = largeur automatique ; z = zones affichées (n texte, r libellé, x 3e ligne) ;
      // h(d) = HTML ; f(e) = ajustement avant mesure ; k(e) = pistes [sélecteur, propriété, de, à,
      // début s, durée s, courbe, décalage entre éléments].
      const P=[
      {t:'Trois bandeaux',c:{c1:'#ffd200',c2:'#4500d6',t1:'#0b0b0b',t2:'#ffffff'},z:'rnx',n:[104,900],r:[52,700,'italic'],hp:{n:78,r:36,x:44},max:1600,h:d=>(d.r.length?`<div class="x-zr x-on1 x-b1" data-z="r">${LL(d.r)}</div>`:'')+`<div class="x-zn x-on2 x-b2" data-z="n">${LL(d.n)}</div>`+(d.x.length?`<div class="x-zx x-b3" data-z="x">${LL(d.x)}</div>`:''),
       k:()=>[clip('.x-b1','r',0,.95),clip('.x-b2','r',.14,1.05),clip('.x-b3','r',.3,1.05),['.x-b1 .x-l','opacity',0,1,.55,.45,'out',.05],['.x-b2 .x-l','opacity',0,1,.85,.5,'out',.07],['.x-b3 .x-l','opacity',0,1,1.1,.45,'out',.03],['.x-b1 .x-l','translate','-14px 0px','0px 0px',.55,.5,'out',.05],['.x-b2 .x-l','translate','-26px 0px','0px 0px',.85,.6,'out',.07],['','scale',1,.86,2.05,.7,'io']]},
      {t:'Trait vertical',n:[100,900],r:[32,400],two:1,h:d=>`<div class="x-line"></div>${ZR(d.r)}${ZN(d.n)}`,k:()=>[clip('.x-line','b',0,.8),mv('.x-zn .x-t',dn,.1,.85),mv('.x-zr .x-t',up,.3,.7)]},
      {t:'Ligne et glissé',r:[32,400],hp:{n:50},h:d=>`${ZR(d.r)}<div class="x-line"></div>${ZN(d.n)}`,k:()=>[clip('.x-line','r',0,.8),mv('.x-zn .x-t',lf,.1,.95),mv('.x-zr .x-t','-130% 0px',.28,.85)]},
      {t:'Sous la ligne',r:[28,400],hp:{n:50},h:d=>`<div class="x-line"></div>${ZN(d.n)}${ZR(d.r)}`,k:()=>[clip('.x-line','r',0,.75),mv('.x-zn .x-t',dn,.14,.8),mv('.x-zr .x-t',dn,.34,.7)]},
      {t:'Derrière la barre',n:[88,900],hp:{n:8,r:36},h:d=>`${ZN(d.n,'x-m')}${ZR(d.r,'x-on1 x-bar')}`,k:()=>[clip('.x-bar','r',0,.85),mv('.x-zn .x-t',up,.12,.85),mv('.x-bar .x-t','-115% 0px',.16,.95)]},
      {t:'Bloc qui monte',n:[92,900],two:1,hp:{n:60,r:32},h:d=>`<div class="x-zn x-box x-on1 x-m" data-z="n">${Ln(d.n.slice(0,1))}</div>${d.n.length>1?`<div class="x-zn x-rest" data-z="n">${Ln(d.n.slice(1))}</div>`:''}${ZR(d.r)}`,k:()=>[mv('.x-rest .x-t',up,0,.75),clip('.x-box','t',.1,.7),mv('.x-box .x-t','0px 120%',.24,.8),mv('.x-zr .x-t',up,.34,.65)]},
      {t:'Icône qui tourne',max:1440,h:d=>`<div class="x-iw">${icon(d)}</div><div>${ZN(d.n)}${ZR(d.r)}</div>`,k:()=>[['.x-iw','scale',0,1,0,.8,'out'],['.x-ic','transform','rotate(-120deg)','rotate(0deg)',0,.95,'out'],mv('.x-zn .x-t',up,.14,.75),mv('.x-zr .x-t',up,.34,.65)]},
      {t:'Cadre qui s’ouvre',z:'n',n:[58,900],hp:{n:138},h:d=>`<div class="x-fr"><div class="x-clip8">${ZN(d.n)}</div></div><div class="x-ib">${icon(d)}</div>`,k:e=>{const f=e.querySelector('.x-fr'),w=f.offsetWidth;e.style.width=w+'px';return[['','opacity',0,1,0,.35,'out'],['','translate',(w/2-59)+'px 0px','0px 0px',0,.95,'io'],['.x-fr','width','118px',w+'px',0,.95,'io'],mv('.x-zn .x-t','-115% 0px',.3,.95)]}},
      {t:'Deux volets',n:[80,900],hp:{n:84,r:92},h:d=>`${ZN(d.n,'x-on1 x-m')}${ZR(d.r,'x-m')}`,k:()=>[clip('.x-zn','t',0,.65),clip('.x-zr','b',.14,.65),mv('.x-zn .x-t','0px 125%',.16,.8),mv('.x-zr .x-t','0px -130%',.32,.7)]},
      {t:'Bandeau qui se replie',hp:{n:60,r:60},h:d=>`<div class="x-bk"></div><div class="x-nm"><div class="x-n2">${ZN(d.n)}</div></div>${ZR(d.r)}`,
       k:e=>{const q=s=>e.querySelector(s),H=q('.x-nm').offsetHeight,r=q('.x-zr'),hb=r?r.offsetHeight+2:14,B=Math.max(H,hb);q('.x-bk').style.height=B+'px';e.style.height=H+hb+4+'px';e.style.minWidth=r?r.offsetWidth+60+'px':'';
       return[clip('.x-bk','b',0,.6),mv('.x-nm .x-t','0px -125%',.06,.65),['.x-bk','clipPath',I.o,`inset(0 0 ${B-hb}px 12px)`,.95,.65,'io'],['.x-n2','translate','0px 0px',`0px ${hb+4}px`,.95,.65,'io'],['.x-n2','color','var(--lx-t1)','var(--lx-t2)',1.17,.16,'io'],mv('.x-zr .x-t',up,1.35,.5)]}},
      {t:'Triangle',hp:{n:40,r:40},h:d=>`<div class="x-tri"></div><div class="x-txt">${ZN(d.n)}${ZR(d.r)}</div>`,
       k:e=>{const x=e.querySelector('.x-txt'),t=e.querySelector('.x-tri'),h=x.offsetHeight,H=Math.max(230,h+84),pl=Math.min(190,104*H/230);x.style.paddingLeft=pl+'px';x.style.paddingTop='38px';e.style.height=H+'px';t.style.height=H+'px';t.style.width=H*1.087+'px';x.style.position='absolute';e.style.width='';x.style.position='relative';
       return[['.x-tri','scale',0,1,0,.8,'out'],mv('.x-zn .x-t',lf,.35,.95),mv('.x-zr .x-t','-120% 0px',.55,.85)]}},
      {t:'Bloc qui se sépare',n:[84,900],r:[32,700],two:1,hp:{n:52,r:52},h:d=>ZR(d.r,'x-g')+d.n.map((l,i)=>`<div class="x-zn x-h x-h${i} x-on1 x-m" data-z="n">${Ln([l])}</div>`).join(''),
       k:e=>{const n=e.querySelectorAll('.x-h').length,K=[];for(let i=0;i<n;i++){const o=((n-1)/2-i)*10,t=i<n/2;K.push(clip('.x-h'+i,t?'t':'b',0,.6),mv(`.x-h${i} .x-t`,t?'0px 90%':'0px -90%',.05,.7));if(o)K.push(['.x-h'+i,'translate',`0px ${o}px`,'0px 0px',.95,.55,'io'])}return[...K,mv('.x-g .x-t',up,1.05,.7)]}},
      {t:'Balayage bicolore',n:[56,900],h:d=>`<div class="x-w"></div><div class="x-y"></div><div class="x-c">${icon(d)}<div>${ZN(d.n)}${ZR(d.r)}</div></div>`,k:()=>[clip('.x-w','l',0,.7),clip('.x-y','l',.16,.9),['.x-c','clipPath',I.l,I.o,.16,.9,'io'],mv('.x-c > div','75% 0px',.3,1.15),mv('.x-ic','340px 0px',.3,1.05),['.x-ic','opacity',0,1,.35,.5,'out']]},
      {t:'Carré qui devient ligne',z:'n',hp:{n:172},h:d=>`<div class="x-q0"><div class="x-q"></div></div>${ZN(d.n,'x-on1 x-m x-pn')}`,k:e=>{const w=e.offsetWidth;return[['.x-q0','translate','0px 420px','0px -60px',0,.8,'out'],['.x-q','transform','translateX(-50%) rotate(-200deg)','translateX(-50%) rotate(0deg)',0,.85,'out'],['.x-q','width','100px',w+'px',.85,.6,'io'],['.x-q','height','100px','8px',.85,.6,'io'],['.x-q','opacity',0,1,0,.2,'io'],['.x-q0','translate','0px -60px','0px 0px',.85,.6,'io'],clip('.x-pn','b',1.35,.6),mv('.x-pn .x-t','0px -150%',1.4,.7)]}},
      {t:'Coupe diagonale',n:[66,900,'italic'],r:[28,700,'italic'],hp:{n:240,r:180},h:d=>{const c=`<div class="x-in"><div class="x-zn x-on1" data-z="n"><div class="x-un">${Ln(d.n)}</div></div>${d.r.length?`<div class="x-zr" data-z="r"><div class="x-un">${Ln(d.r)}</div></div>`:''}</div>`;return`<div class="x-hf x-a">${c}</div><div class="x-hf x-b">${c}</div><div class="x-sl"></div>`},
       f:e=>e.querySelectorAll('.x-zn,.x-zr').forEach(z=>z.style.paddingInline=Math.max(z.classList.contains('x-zn')?90:70,z.offsetHeight*.325+34)+'px'),
       k:e=>{const w=e.offsetWidth,h=e.offsetHeight,c=w/2,D=.65*(h/2+90),u=c+D,l=c-D;
        e.querySelector('.x-a').style.clipPath=`polygon(-400px -90px,${u}px -90px,${l}px ${h+90}px,-400px ${h+90}px)`;e.querySelector('.x-b').style.clipPath=`polygon(${u}px -90px,${w+400}px -90px,${w+400}px ${h+90}px,${l}px ${h+90}px)`;
        const g=w/2+h*.65;return[['.x-sl','clipPath',I.b,I.o,0,.5,'io'],['.x-a .x-in','translate',g+'px 16px','0px 16px',.4,.95,'out'],['.x-b .x-in','translate',-g+'px -16px','0px -16px',.4,.95,'out'],['.x-sl','clipPath',I.o,I.t,1.4,.5,'io'],['.x-a .x-in','translate','0px 16px','0px 0px',1.4,.5,'io'],['.x-b .x-in','translate','0px -16px','0px 0px',1.4,.5,'io']]}},
      {t:'Soleil',n:[72,900],max:1440,h:d=>`<div class="x-rot"></div><div class="x-o"></div><div class="x-tx">${ZN(d.n)}${ZR(d.r)}</div>`,
       k:e=>{const q=s=>e.querySelector(s),x=q('.x-tx');x.style.paddingTop=0;const Hn=q('.x-zn').offsetHeight,T=Math.max(0,150-Hn),cy=T+Hn-20,w=x.offsetWidth+10;x.style.paddingTop=T+'px';e.style.height=Math.max(cy+130,x.offsetHeight)+'px';q('.x-o').style.top=cy-42+'px';q('.x-rot').style.top=cy+'px';
        q('.x-rot').innerHTML=`<i style="left:104px;top:12px;height:5px;width:${w}px"></i><i style="left:-108px;top:-2px;width:36px;height:5px"></i><i style="left:-2px;top:-108px;width:5px;height:36px"></i><i style="left:-2px;top:72px;width:5px;height:36px"></i>`;
        return[['.x-o','scale',0,1,0,.6,'out'],['.x-rot','transform','rotate(-85deg)','rotate(0deg)',.2,1.1,'out'],['.x-rot','opacity',0,1,.25,.45,'io'],['.x-tx','opacity',0,1,.75,.55,'io'],mv('.x-zn .x-t','0px 34px',.75,.75),mv('.x-zr .x-t','0px -26px',.85,.75)]}}
      ];
      P.forEach((p) => { p.c = p.c || Y; });

      // ── Styles (injectés une fois ; tout est préfixé pour ne rien toucher d'autre) ──
      const FACES = [[400, 'normal', 'Regular'], [400, 'italic', 'Italic'], [700, 'normal', 'Bold'], [700, 'italic', 'BoldItalic'], [900, 'normal', 'Black'], [900, 'italic', 'BlackItalic']];
      const CSS = FACES.map(([w, s, f]) => `@font-face{font-family:"BSP Montserrat";font-weight:${w};font-style:${s};font-display:block;src:url("assets/fonts/Montserrat-${f}.ttf") format("truetype")}`).join('\n') + `
.bsp-ltx,.bsp-ltx *{box-sizing:border-box}
.bsp-ltx-zoom{position:relative;flex:none}.bsp-ltx-inner{position:absolute;left:0;top:0;transform-origin:0 0}
.bsp-ltx{position:relative;width:max-content;font-family:"BSP Montserrat",Montserrat,sans-serif;font-weight:900;color:var(--lx-t2);line-height:1.18;text-align:left;letter-spacing:normal;text-transform:none;text-shadow:none;font-style:normal}
.bsp-ltx .x-t,.bsp-ltx .x-ln{white-space:nowrap}.bsp-ltx .x-m,.bsp-ltx .x-ln{overflow:hidden}.bsp-ltx .x-t{width:max-content}
.x-zn{font-size:calc(var(--lx-fn)*var(--lx-sn));padding-top:calc(var(--lx-pn,0px) + var(--lx-hn));padding-bottom:calc(var(--lx-pn,0px) + var(--lx-hn))}
.x-zr{font-size:calc(var(--lx-fr)*var(--lx-sr));padding-top:calc(var(--lx-pr,0px) + var(--lx-hr));padding-bottom:calc(var(--lx-pr,0px) + var(--lx-hr));font-weight:700}
.x-zx{font-size:calc(var(--lx-fx,32px)*var(--lx-sx));padding-top:calc(14px + var(--lx-hx));padding-bottom:calc(14px + var(--lx-hx))}
.bsp-ltx .x-ic{display:block;color:var(--lx-ic);flex:none;transform-origin:50% 50%}.bsp-ltx .x-ig{display:block;width:100%;height:100%;max-width:none;transform:scale(var(--lx-is));transform-origin:50% 50%}.bsp-ltx img.x-ig{object-fit:contain}.bsp-ltx img.x-rd{object-fit:cover;border-radius:50%}.bsp-ltx{--lx-fn:76px;--lx-fr:28px}.bsp-ltx .x-on1{background:var(--lx-c1);color:var(--lx-t1)}.bsp-ltx .x-on2{background:var(--lx-c2)}
.bsp-ltx svg{display:block;fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round;stroke-linejoin:round}.x-l{display:inline-block;white-space:pre}
.bsp-ltx.x-p1{--lx-fn:104px;--lx-fr:52px;--lx-pn:14px;--lx-pr:12px;transform-origin:var(--lx-o)}.bsp-ltx.x-p1 .x-zr{width:66%;min-width:max-content;padding-inline:18px;font-style:italic}.bsp-ltx.x-p1 .x-zn{padding-inline:18px 60px;min-width:1040px;color:var(--lx-t2)}.bsp-ltx.x-p1 .x-zx{background:#0b0b0b;color:#e9e9e9;padding-inline:22px;font-style:italic;font-weight:400}
.bsp-ltx.x-p2{--lx-fn:100px;--lx-fr:32px;padding-left:64px}.bsp-ltx.x-p2 .x-line{position:absolute;left:0;top:0;bottom:0;width:5px;background:var(--lx-c1)}.bsp-ltx.x-p2 .x-zn{line-height:1.12}.bsp-ltx.x-p2 .x-zr{font-weight:400}
.bsp-ltx.x-p3 .x-line,.bsp-ltx.x-p4 .x-line{height:5px;background:var(--lx-c1);margin:10px 0}.bsp-ltx.x-p3,.bsp-ltx.x-p4{--lx-fr:32px}.bsp-ltx.x-p3 .x-zn,.bsp-ltx.x-p4 .x-zn{padding-right:50px}.bsp-ltx.x-p3 .x-zr,.bsp-ltx.x-p4 .x-zr{font-weight:400}.bsp-ltx.x-p4 .x-line{margin-top:0}.bsp-ltx.x-p4 .x-zr{margin-top:12px;font-size:calc(28px*var(--lx-sr))}
.bsp-ltx.x-p5{--lx-fn:88px;--lx-pr:7px}.bsp-ltx.x-p5 .x-zr{padding-inline:18px;margin-top:-6px;min-width:100%}.bsp-ltx.x-p5 .x-zn{padding-inline:4px}
.bsp-ltx.x-p6{--lx-fn:92px;--lx-pn:6px}.bsp-ltx.x-p6 .x-box{padding-inline:30px;width:max-content}.bsp-ltx.x-p6 .x-rest{font-size:calc(62px*var(--lx-sn));padding-left:30px;padding-top:0}.bsp-ltx.x-p6 .x-zr{padding-left:32px}
.bsp-ltx.x-p7{display:flex;align-items:center;gap:34px}.bsp-ltx.x-p7 .x-ic{width:120px;height:120px}
.bsp-ltx.x-p8{--lx-fn:58px;--lx-pn:16px}.bsp-ltx.x-p8 .x-fr{border:6px solid var(--lx-t2);border-radius:26px;overflow:hidden;min-height:118px;display:flex;align-items:center;box-sizing:border-box}.bsp-ltx.x-p8 .x-clip8{margin-left:106px;overflow:hidden;flex:none}.bsp-ltx.x-p8 .x-zn{padding-inline:58px 80px}
.bsp-ltx.x-p8 .x-ib{position:absolute;left:0;top:0;bottom:0;width:118px;border:6px solid var(--lx-t2);border-radius:26px;display:grid;place-items:center}.bsp-ltx.x-p8 .x-ic{width:72px;height:72px}
.bsp-ltx.x-p9{--lx-fn:80px;--lx-pn:8px;--lx-pr:5px}.bsp-ltx.x-p9 .x-zn{padding-inline:42px}.bsp-ltx.x-p9 .x-zr{background:var(--lx-c2);color:var(--lx-t1);margin-top:5px;padding-inline:46px}
.bsp-ltx.x-p10{--lx-pn:5px;--lx-pr:3px}.bsp-ltx.x-p10 .x-bk{position:absolute;left:0;right:0;top:0;background:var(--lx-c1)}.bsp-ltx.x-p10 .x-nm{clip-path:inset(0 -60px -900px -60px)}.bsp-ltx.x-p10 .x-zn{padding-inline:30px}.bsp-ltx.x-p10 .x-zr{position:absolute;left:30px;top:0;color:var(--lx-t1)}
.bsp-ltx.x-p11 .x-tri{position:absolute;left:0;top:0;background:var(--lx-c1);clip-path:polygon(0 0,100% 0,50% 100%);transform-origin:50% 0}.bsp-ltx.x-p11 .x-txt{position:relative;text-shadow:0 4px 18px #0009}.bsp-ltx.x-p11 .x-ln{padding:0 40px 6px 0}.bsp-ltx.x-p11 .x-zr{margin-left:50px}
.bsp-ltx.x-p12{--lx-fn:84px;--lx-pn:4px;--lx-pr:3px}.bsp-ltx.x-p12 .x-h{padding-inline:26px}.bsp-ltx.x-p12{--lx-fr:32px}.bsp-ltx.x-p12 .x-zr{padding-inline:26px;margin-bottom:6px}.bsp-ltx.x-p12 .x-h+.x-h{margin-top:10px}
.bsp-ltx.x-p13{--lx-fn:56px;overflow:hidden;min-height:112px;display:grid}.bsp-ltx.x-p13 .x-w,.bsp-ltx.x-p13 .x-y{position:absolute;inset:0}.bsp-ltx.x-p13 .x-w{background:var(--lx-c2)}.bsp-ltx.x-p13 .x-y{background:var(--lx-c1)}.bsp-ltx.x-p13 .x-c{display:flex;gap:34px;align-items:center;padding:12px 70px 12px 30px;color:var(--lx-t1);position:relative}.bsp-ltx.x-p13 .x-ic{width:70px;height:70px}
.bsp-ltx.x-p14{--lx-pn:14px;min-width:760px}.bsp-ltx.x-p14 .x-q0{position:absolute;left:0;top:0;width:100%;height:0;z-index:1}.bsp-ltx.x-p14 .x-q{position:absolute;top:0;left:50%;background:var(--lx-c2);height:8px;width:100%;transform:translateX(-50%)}.bsp-ltx.x-p14 .x-zn{margin-top:8px;padding-inline:86px}.bsp-ltx.x-p14 .x-t,.bsp-ltx.x-p15 .x-t{margin:auto}
.bsp-ltx.x-p15{--lx-fn:66px;--lx-pn:4px;--lx-pr:16px}.bsp-ltx.x-p15 .x-hf+.x-hf{position:absolute;inset:0}.bsp-ltx.x-p15 .x-zn{transform:skewX(-33deg);margin-left:55px;font-style:italic}.bsp-ltx.x-p15 .x-zr{background:#26262aee;transform:skewX(-33deg);margin-right:55px;font-style:italic;color:var(--lx-t2)}.bsp-ltx.x-p15 .x-un{transform:skewX(33deg)}
.bsp-ltx.x-p15 .x-sl{all:unset;position:absolute;left:50%;top:-40px;bottom:-40px;width:5px;margin-left:-2px;background:var(--lx-c2);transform:skewX(-33deg)}
.bsp-ltx.x-p16{--lx-fn:72px;padding-left:220px}.bsp-ltx.x-p16 .x-o{position:absolute;left:70px;width:84px;height:84px;border-radius:50%;background:var(--lx-c1)}.bsp-ltx.x-p16 .x-rot{position:absolute;left:112px;width:0;height:0}.bsp-ltx.x-p16 .x-rot i{position:absolute;background:var(--lx-c1)}.bsp-ltx.x-p16 .x-zr{padding-left:6px;margin-top:12px}`;
      const st = document.createElement('style'); st.id = 'bsp-ltx-css'; st.textContent = CSS; (document.head || document.documentElement).appendChild(st);
      // Police chargée d'avance : le premier passage à l'antenne ne doit pas mesurer une autre police.
      if (document.fonts && document.fonts.load) FACES.forEach(([w, s]) => { try { document.fonts.load(`${s} ${w} 40px "BSP Montserrat"`, 'AÉé').catch(() => {}); } catch (_) {} });

      const find = (e, s) => s ? Array.from(e.querySelectorAll(s)) : [e];
      const css1 = (pr, v) => pr === 'translate' ? ['transform', `translate(${String(v).split(' ').join(',')})`] : pr === 'scale' ? ['transform', `scale(${v})`] : [pr, v];
      const model = (sub) => P[((sub && sub.preset && sub.preset.id) || 0) - 1] || null;
      const colorsOf = (sub) => (sub.presetColors && sub.presetColors.custom) ? sub.presetColors : model(sub).c;
      // L'icône a SA couleur : elle ne suit jamais la Forme 2. Par défaut, celle du texte voisin.
      const iconColorOf = (sub) => (sub.icon && sub.icon.color) || (model(sub) === P[12] ? colorsOf(sub).t1 : colorsOf(sub).t2);
      const zonesOf = (sub) => model(sub) ? (model(sub).z || 'nr') : '';
      // Graisse et italique d'une zone : le choix de l'utilisateur, sinon ceux du modèle.
      const Z0 = { s: 1, w: 0, h: 0, b: 0, i: null, c: '', a: '' };
      const zone = (sub, k) => (sub.zones && sub.zones[k]) || Z0;
      const base = (p, k) => k === 'n' ? (p.n || [76, 900]) : k === 'r' ? (p.r || [28, 700]) : [32, 400, 'italic'];
      const fmtOf = (sub, k) => { const b = base(model(sub), k), z = zone(sub, k); return { weight: z.b || b[1], italic: z.i === null || z.i === undefined ? b[2] === 'italic' : !!z.i }; };
      const family = (sub) => (sub.fontFamily ? sub.fontFamily + ', ' : '') + '"BSP Montserrat", Montserrat, sans-serif';

      // (Re)construit le contenu : lignes, tailles, mise en forme. Refait à chaque pose, car la
      // découpe dépend de la police (qui peut arriver après coup).
      function build(o) {
        const { e, p, sub } = o, d = o.d, A = p.max || 1540, fam = family(sub), F = {}, q = {};
        ['n', 'r', 'x'].forEach((k) => {
          const f = fmtOf(sub, k), z = zone(sub, k), px = base(p, k)[0] * z.s;
          F[k] = f; f.font = `${f.italic ? 'italic ' : ''}${f.weight} 100px ${fam}`;
          const txt = z.c === 'upper' ? d[k].toLocaleUpperCase() : z.c === 'lower' ? d[k].toLocaleLowerCase() : d[k];
          q[k] = wrap(txt, px, f.font, Math.max(60, (z.w || A) - ((p.hp || {})[k] || 0)));
        });
        if (p.two && !zone(sub, 'n').w) q.n.lines = two(q.n.lines, base(p, 'n')[0], F.n.font);
        o.lines = q.n.lines.length; o.shrink = q.n.k;
        e.className = 'bsp-ltx x-p' + (P.indexOf(p) + 1);
        e.style.cssText = '';
        const c = colorsOf(sub); ['c1', 'c2', 't1', 't2'].forEach((k) => e.style.setProperty('--lx-' + k, c[k]));
        e.style.setProperty('--lx-ic', iconColorOf(sub));
        e.style.setProperty('--lx-is', (sub.icon && sub.icon.size) || 1);
        e.style.setProperty('--lx-o', o.origin);
        ['n', 'r', 'x'].forEach((k) => { const z = zone(sub, k); e.style.setProperty('--lx-s' + k, z.s * q[k].k); e.style.setProperty('--lx-h' + k, z.h + 'px'); });
        e.style.fontFamily = fam;
        e.innerHTML = p.h({ n: q.n.lines, r: q.r.lines, x: q.x.lines, icon: d.icon, img: d.img, round: d.round });
        ['n', 'r', 'x'].forEach((k) => e.querySelectorAll(`[data-z=${k}]`).forEach((el) => {
          const z = zone(sub, k);
          el.style.fontWeight = F[k].weight; el.style.fontStyle = F[k].italic ? 'italic' : 'normal';
          if (z.w) { el.style.width = z.w + 'px'; el.style.minWidth = '0'; }
          if (z.a) el.querySelectorAll('.x-t').forEach((t) => { t.style.margin = z.a === 'center' ? '0 auto' : z.a === 'right' ? '0 0 0 auto' : '0 auto 0 0'; });
        }));
        if (zone(sub, 'n').w && (p === P[0] || p === P[13])) e.style.minWidth = '0';
        if (p.f) p.f(e);
        // Largeur imposée : on vérifie sur pièce, et on resserre si une ligne dépasse encore un peu.
        ['n', 'r', 'x'].forEach((k) => {
          if (!zone(sub, k).w) return;
          for (let i = 0; i < 4; i++) {
            const r = Math.min.apply(null, [1].concat(Array.from(e.querySelectorAll(`[data-z=${k}] .x-t`)).map((t) => t.parentElement.clientWidth / (t.offsetWidth || 1))));
            if (r >= 0.999 || r <= 0) break;
            const v = '--lx-s' + k; e.style.setProperty(v, parseFloat(e.style.getPropertyValue(v)) * r * 0.995);
            if (p.f) p.f(e);
          }
        });
        if (!o.waited && !['n', 'r', 'x'].every((k) => ready(F[k].font))) {
          o.waited = true; // police en route : on redécoupe une fois quand elle est là
          Promise.all(['n', 'r', 'x'].map((k) => document.fonts.load(F[k].font, 'AÉé'))).then(() => { if (o.dir === 1 && idle(o)) o.settle(); }).catch(() => {});
        }
      }

      // Prépare les pistes et la taille. À refaire quand la carte devient mesurable (éditeur pas
      // encore attaché, fenêtre cachée, police arrivée après coup).
      function prep(card) {
        const o = card._ltx, e = o.e;
        build(o);
        o.tracks = o.p.k(e);
        o.end = Math.max.apply(null, o.tracks.map((k) => { const n = Math.max(1, find(e, k[0]).length); return k[4] + k[5] + (k[7] ? Math.min(k[7], 0.8 / n) * (n - 1) : 0); }));
        const w = e.offsetWidth, h = e.offsetHeight;
        o.size = w + 'x' + h;
        if (!w || !h) return;
        const z = o.z = Math.min(o.sub.scale || 1, o.room[0] / w, o.room[1] / h);
        o.capped = z < (o.sub.scale || 1) - 0.001;
        o.zoom.style.width = Math.ceil(w * z) + 'px'; o.zoom.style.height = Math.ceil(h * z) + 'px';
        o.inner.style.transform = `scale(${z})`;
      }
      function stop(o) { o.anims.forEach((a) => { try { a.cancel(); } catch (_) {} }); o.anims = []; }
      // dir 1 = entrée, -1 = sortie ; at = part déjà parcourue (0 à 1). Renvoie la durée totale (ms).
      function run(o, dir, at) {
        stop(o); o.dir = dir;
        const ps = o.sub.preset, key = dir > 0 ? ps.easeIn : ps.easeOut, sty = STY[key] || STY.cine;
        const flip = ['cine', 'punch', 'reb'].indexOf(key) !== -1;
        const D = Math.max(1, o.end * 1000 * (dir > 0 ? ps.inMul : ps.outMul)), G = new Map();
        o.tracks.forEach(([s, pr, a, b, t0, du, ea, sg]) => {
          const E = find(o.e, s);
          E.forEach((el, j) => {
            let m = G.get(el); if (!m) G.set(el, m = {});
            const x = t0 + (sg ? Math.min(sg, 0.8 / E.length) * j : 0), n = css1(pr, a)[0];
            (m[n] = m[n] || []).push([x / o.end, (x + du) / o.end, css1(pr, a)[1], css1(pr, b)[1], ea]);
          });
        });
        G.forEach((m, el) => Object.keys(m).forEach((pr) => {
          if (typeof el.animate !== 'function') return;
          const seg = m[pr].sort((a, b) => a[0] - b[0]), last = seg[seg.length - 1], K = [];
          const add = (of, v, e) => K.push({ offset: Math.min(1, Math.max(0, of)), [pr]: v, easing: e || 'linear' });
          if (dir > 0) { add(0, seg[0][2]); seg.forEach(([a, b, f, g, e]) => { add(a, f, cb(sty[e])); add(b, g); }); add(1, last[3]); }
          else { add(0, last[3]); seg.slice().reverse().forEach(([a, b, f, g, e]) => { add(1 - b, g, cb(flip ? mir(sty[e]) : sty[e])); add(1 - a, f); }); add(1, seg[0][2]); }
          const an = el.animate(K, { duration: D, fill: 'both' });
          an.currentTime = Math.min(1, at) * D;
          o.anims.push(an);
        }));
        return D;
      }
      const progress = (o) => { const a = o.anims[0]; return a ? Math.min(1, (a.currentTime || 0) / a.effect.getTiming().duration) : 1; };
      const idle = (o) => progress(o) >= 1;

      // Carte complète, posée dans son état AFFICHÉ (comme la carte classique).
      function card(sub, room) {
        const p = model(sub); if (!p) return null;
        const ic = sub.icon || {}, ph = (typeof bspSubtitleT === 'function') ? bspSubtitleT('subtitle_value_ph', 'Texte…') : '';
        // Logo : la banque d'images côté panneau, la donnée embarquée (`_src`) côté écran.
        const img = ic.mode === 'logo' ? (((typeof bspResolveMediaRef === 'function' && ic.ref) ? bspResolveMediaRef(ic.ref) : '') || ic._src || '') : '';
        const d = { n: String(sub.value || '').trim() ? String(sub.value) : ph, r: String(sub.label || ''), x: String(sub.extra || ''), icon: ic.key || 'micro', img, round: !!ic.round };
        const zoom = document.createElement('div'), inner = document.createElement('div'), e = document.createElement('div');
        zoom.className = 'bsp-ltx-zoom'; inner.className = 'bsp-ltx-inner';
        const [v, h] = String(sub.position || 'bot-left').split('-');
        const origin = `${h === 'left' ? 0 : h === 'right' ? 100 : 50}% ${v === 'top' ? 0 : v === 'mid' ? 50 : 100}%`;
        inner.appendChild(e); zoom.appendChild(inner);
        const o = zoom._ltx = { e, p, d, origin, sub, zoom, inner, room: room || [1700, 860], anims: [], dir: 1, end: 1, size: '' };
        const settle = () => { stop(o); prep(zoom); run(o, 1, 1); };
        o.settle = settle;
        settle();
        if (typeof ResizeObserver === 'function') {
          const ro = new ResizeObserver(() => { if (e.offsetHeight && o.dir === 1 && idle(o) && o.size !== e.offsetWidth + 'x' + e.offsetHeight) settle(); });
          ro.observe(e);
        }
        return zoom;
      }
      // Joue l'entrée ou la sortie. Une sortie demandée pendant l'entrée repart du même endroit.
      // `maxMs` : accélère si besoin (un verset attend derrière). Renvoie la durée restante (ms).
      function play(zoom, dir, maxMs) {
        const o = zoom && zoom._ltx; if (!o) return 0;
        if (dir < 0 && o.dir < 0) return 0; // sortie déjà jouée
        const at = dir < 0 ? 1 - progress(o) : 0;
        if (dir > 0 || !o.size || o.size[0] === '0') { stop(o); prep(zoom); }
        const D = run(o, dir, at); let left = D * (1 - at);
        if (maxMs && left > maxMs) { const k = left / maxMs; o.anims.forEach((a) => { a.playbackRate = k; }); left = maxMs; }
        return left;
      }
      // Durées propres (ms) d'un modèle, sans l'afficher : pour l'éditeur et la sortie automatique.
      function times(sub) {
        const p = model(sub); if (!p) return null;
        const z = card(sub), end = z._ltx.end; stop(z._ltx);
        return { inMs: Math.round(end * 1000 * sub.preset.inMul), outMs: Math.round(end * 1000 * sub.preset.outMul), base: end };
      }

      window.bspLtx = { list: P.map((p, i) => ({ id: i + 1, name: p.t, colors: p.c, icon: [6, 7, 12].indexOf(i) !== -1, c2: [0, 8, 12, 13, 14].indexOf(i) !== -1 })), icons: PK, iconSvg: svg, iconColorOf, zonesOf, fmtOf, eases: Object.keys(STY).map((k) => [k, STY[k].t]), curves: STY, mirror: mir, card, play, times, colorsOf, model };
    })();
