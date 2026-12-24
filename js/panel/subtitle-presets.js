    // ===== SOUS-TITRES ANIMÉS : 28 MODÈLES (complète subtitles.js) =====
    // Chargé par le panneau ET par BSP_display.html. Un sous-titre utilise un modèle quand
    // `sub.preset.id` vaut 1 à 28 (0 = habillage classique). Emplacement, taille, fond et choix du
    // modèle sont réglables PAR SORTIE (BSP_SUB_DESIGN_KEYS) ; textes et couleurs sont communs
    // aux écrans. Chaque modèle garde SES réglages, fond excepté (bspSubtitlePerModel).
    // Chaque modèle = du HTML + des PISTES : [élément, propriété, de, à, début s, durée s, courbe,
    // décalage par lettre]. La SORTIE est le miroir dans le temps de l'entrée, sauf si
    // le modèle fournit les siennes (`o`, modèles 17 à 28).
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
      const I={r:'inset(0 100% 0 0)',l:'inset(0 0 0 100%)',b:'inset(0 0 100% 0)',t:'inset(100% 0 0 0)',o:'inset(0 0 0 0)',v:'inset(50% 0 50% 0)',h:'inset(0 50% 0 50%)'};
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
      {t:'Deux volets',duo:1,n:[80,900],hp:{n:84,r:92},h:d=>`${ZN(d.n,'x-on1 x-m')}${ZR(d.r,'x-m')}`,k:()=>[clip('.x-zn','t',0,.65),clip('.x-zr','b',.14,.65),mv('.x-zn .x-t','0px 125%',.16,.8),mv('.x-zr .x-t','0px -130%',.32,.7)]},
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
      // ── Modèles 17 à 28 : « contours en écho » ──
      // Texte avec petites coupures : x-gm = le texte, percé d'une fente un court instant ; x-gc = les
      // deux tranches décalées qu'on voit dans la fente.
      const lt=(l,w)=>w?[...l].map((c)=>`<span class="x-l">${esc(c)}</span>`).join(''):esc(l);
      const Lg=(a,w,ol)=>a.map((l)=>{const t=lt(l,w);return`<div class="x-ln"><div class="x-t">${ol?`<span class="x-ol">${t}</span><span class="x-fl">`:''}<span class="x-gm">${t}</span><span class="x-gc x-ga">${t}</span><span class="x-gc x-gb">${t}</span>${ol?'</span>':''}</div></div>`}).join('');
      // Écho : 5 contours vides, de plus en plus loin et de plus en plus pâles (décalage en em).
      const EO=[.48,.38,.29,.2,.12];
      const EC=(a,dx,dy,w)=>`<div class="x-ec">${EO.map((_,i)=>`<div class="x-e x-e${i+1}" style="opacity:0;transform:translate(${(dx*(i+1)).toFixed(3)}em,${(dy*(i+1)).toFixed(3)}em)">${a.map((l)=>`<div class="x-ln"><div class="x-t">${lt(l,w)}</div></div>`).join('')}</div>`).join('')}</div>`;
      const Z=(k,a,c='',ec,w,ol)=>a.length?`<div class="x-z${k} ${c}" data-z="${k}">${ec?EC(a,ec[0],ec[1],w):''}${Lg(a,w,ol)}</div>`:'';
      const T_=(k)=>`.x-z${k}>.x-ln>.x-t`,TN=T_('n'),TR=T_('r'),TX=T_('x');
      // L'écho file, puis s'efface en fondu : au repos, il ne reste que le texte.
      const ecK=(z,dx,dy,t,d)=>EO.reduce((K,o,i)=>K.concat([[`${z} .x-e${i+1}`,'translate','0em 0em',`${(dx*(i+1)).toFixed(3)}em ${(dy*(i+1)).toFixed(3)}em`,t,d,'out'],[`${z} .x-e${i+1}`,'opacity',0,o,t,.25,'out'],[`${z} .x-e${i+1}`,'opacity',o,0,t+.55,.6,'io']]),[]);
      // Sortie (écrite à l'envers, comme les autres) : il réapparaît et s'étire d'abord, puis part avec le texte.
      const ecO=(z,dx,dy,t=.08,d=.5)=>EO.reduce((K,o,i)=>K.concat([[`${z} .x-e${i+1}`,'opacity',0,o,t,d,'io'],[`${z} .x-e${i+1}`,'opacity',o,0,.85,.25,'io'],[`${z} .x-e${i+1}`,'translate',`${(dx*(i+1)).toFixed(3)}em ${(dy*(i+1)).toFixed(3)}em`,'0em 0em',.68,.42,'io']]),[]);
      const fente=(a,b,c,d)=>`polygon(evenodd,-5% -30%,105% -30%,105% 130%,-5% 130%,-5% -30%,${a}% ${c}%,${b}% ${c}%,${b}% ${d}%,${a}% ${d}%,${a}% ${c}%)`,PLEIN=fente(50,50,50,50);
      // Coupures : liste de [début s, gauche %, droite %, haut %, bas %] sur une zone.
      const gl=(z,L)=>L.reduce((K,[t,a0,b0,c0,d0],i)=>{const w=(b0-a0)*.13,a=a0<1?a0:a0+w,b=b0>99?b0:b0-w,v=(d0-c0)*.14,c=c0+v,d=d0-v,m=(c+d)/2,q=`${z} .x-gm`,A=`${z} .x-ga`,G=`${z} .x-gb`,s=i%2?-1:1,e=t+.11,
        ba=`inset(${c}% ${100-b}% ${100-m}% ${a}%)`,bb=`inset(${m}% ${100-b}% ${100-d}% ${a}%)`;
        return K.concat([[q,'clipPath',PLEIN,fente(a,b,c,d),t,0,'io'],[q,'clipPath',fente(a,b,c,d),PLEIN,e,0,'io'],
        [A,'clipPath',ba,ba,t,0,'io'],[G,'clipPath',bb,bb,t,0,'io'],[A,'opacity',0,1,t,0,'io'],[A,'opacity',1,0,e,0,'io'],[G,'opacity',0,1,t,0,'io'],[G,'opacity',1,0,e,0,'io'],
        [A,'translate',`${.11*s}em 0em`,`${.11*s}em 0em`,t,0,'io'],[G,'translate',`${-.08*s}em 0em`,`${-.08*s}em 0em`,t,0,'io']])},[]);
      // Texte qui bascule en sortant de derrière sa ligne.
      const sw=(s,y,r,t,d)=>[s,'transform',`translate(0%,${y}%) rotate(${r}deg)`,'translate(0%,0%) rotate(0deg)',t,d,'out',.1];
      const W={c1:'#ffffff',c2:'#141412',t1:'#0b0b0b',t2:'#ffffff'};
      const W2=Object.assign({},W,{c2:'#ffffff'}); // deux blocs indépendants : c1 = texte, c2 = libellé
      const pousse=(x,t)=>['','translate',`${x}px 0px`,'0px 0px',t,.95,'io'];
      // k = pistes d'ENTRÉE ; o = pistes de SORTIE, écrites elles aussi « du caché vers l'affiché » et
      // jouées à l'envers (comme la sortie miroir des autres modèles).
      P.push(
      {t:'Bandeau et écho',c:W,r:[46,700],hp:{n:36,r:6},h:d=>Z('n',d.n,'x-on1')+Z('r',d.r,'',[.05,.06]),
       k:()=>[clip('.x-zn','r',0,1.25),mv(TN,up,1,.75),mv(TR,dn,1.45,.6),pousse(-46,1.9),...ecK('.x-zr',.05,.06,2,.85),...gl('.x-zn',[[2.35,0,26,34,60]])],
       o:()=>[clip('.x-zn','r',0,.75),mv(TN,up,.25,.5),mv(TR,dn,.3,.5),...ecO('.x-zr',.05,.06)]},
      {t:'Barre et bascule',c:W,n:[84,700],r:[60,400],hp:{n:8,r:8},h:d=>`<div class="x-br"></div><div class="x-tx">${Z('n',d.n)}${Z('r',d.r,'',[.05,.065])}</div>`,
       k:()=>[['.x-br','transform','translate(0%,240%) scale(1,0)','translate(0%,0%) scale(1,2.3)',0,.5,'io'],['.x-br','transform','translate(0%,0%) scale(1,2.3)','translate(0%,0%) scale(1,1)',.5,.6,'out'],sw(TN,112,13,.35,1.05),sw(TR,-115,-13,.35,.95),pousse(-46,1.7),...ecK('.x-zr',.05,.065,1.9,.9),...gl('.x-zr',[[1.6,-4,62,30,62]]),...gl('.x-zn',[[1.8,70,103,38,62],[1.98,30,62,34,56]])],
       o:()=>[clip('.x-br','b',0,.6),['.x-tx','translate','120px 0px','0px 0px',.1,.6,'io'],['.x-tx','opacity',0,1,.1,.5,'io'],...ecO('.x-zr',.05,.065)]},
      {t:'Panneau inversé',c:W,n:[80,700],r:[50,700],hp:{n:150,r:150},h:d=>`<div class="x-dk"></div><div class="x-pd x-bs">${Z('n',d.n)}${Z('r',d.r)}</div><div class="x-pd x-ov x-on1">${Z('n',d.n)}${Z('r',d.r)}</div>`,
       k:()=>[sw('.x-bs '+TN,112,13,0,1.05),sw('.x-bs '+TR,-115,-13,0,.95),clip('.x-dk','r',.85,1.05),clip('.x-ov','r',.95,1.25),pousse(-46,1.8),...gl('.x-ov .x-zn',[[2.35,66,100,36,60]])],
       o:()=>[clip('.x-ov','r',0,.85),['.x-bs','opacity',0,0,0,.85,'io'],['.x-dk','opacity',0,0,0,.85,'io']]},
      {t:'Écho vers le haut',c:W,n:[88,700],r:[40,700],hp:{n:4,r:40},h:d=>Z('n',d.n,'',[0,-.075])+Z('r',d.r,'x-on1'),
       k:()=>[clip('.x-zr','r',0,1.25),mv(TN,dn,.55,.85),mv(TR,up,.75,.75),['','translate','0px -34px','0px 0px',1.85,.95,'io'],...ecK('.x-zn',0,-.075,1.9,1),...gl('.x-zr',[[2.1,50,104,44,74]]),...gl('.x-zn',[[2.3,-3,18,44,66],[2.45,66,104,42,64]])],
       o:()=>[clip('.x-zr','r',0,.75),mv(TN,up,.2,.5),mv(TR,dn,.3,.45),...ecO('.x-zn',0,-.075)]},
      {t:'Trois étages',duo:1,c:W2,z:'nxr',n:[80,900],r:[42,700],x:[42,700],hp:{n:40,r:36,x:14},h:d=>Z('n',d.n,'x-on1')+Z('x',d.x,'',[0,.055])+(d.r.length?`<div class="x-dn">${Z('r',d.r,'x-on3')}</div>`:''),
       k:e=>{const x=e.querySelector('.x-zx'),H=x?x.offsetHeight:0;return[clip('.x-zn','l',0,1.3),['.x-zn','translate','80px 0px','0px 0px',0,1.35,'out'],clip('.x-zr','l',.3,1.1),['.x-zr','translate','60px 0px','0px 0px',.3,1.15,'out'],['.x-dn','translate',`0px ${-H}px`,'0px 0px',1.85,.6,'io'],mv(TX,dn,2,.6),...ecK('.x-zx',0,.055,2.2,.75),...gl('.x-zn',[[1.45,10,34,34,58],[1.6,74,103,44,66]]),...gl('.x-zr',[[1.45,-4,50,30,60],[1.72,45,104,36,66]])]},
       o:()=>[clip('.x-zn','l',0,.75),clip('.x-zr','l',0,.7),mv(TX,dn,.4,.4),...ecO('.x-zx',0,.055)]},
      {t:'Étiquette au-dessus',c:W,n:[80,900],r:[54,700],hp:{n:4,r:40},h:d=>Z('r',d.r,'x-on1')+Z('n',d.n),
       k:()=>[clip('.x-zr','t',0,1),mv(TR,up,.6,.65),sw(TN,-118,9,.6,1),pousse(-46,1.8),...gl('.x-zn',[[1.45,-3,24,40,64],[1.75,74,103,44,66]]),...gl('.x-zr',[[1.52,-4,30,30,56],[1.64,70,104,34,60],[1.95,-4,34,24,50]])],
       o:()=>[clip('.x-zr','l',.05,.7),mv(TN,dn,0,.4)]},
      {t:'Texte en contour',c:W,n:[84,700],r:[60,700],hp:{n:66,r:32},h:d=>Z('n',d.n,'x-on2','',0,1)+Z('r',d.r,'x-on1'),
       k:()=>[clip('.x-zn','l',0,1.35),['.x-zn','translate','60px 0px','0px 0px',0,1.4,'out'],clip('.x-zr','l',.1,1.3),['.x-zr','translate','60px 0px','0px 0px',.1,1.35,'out'],...gl('.x-zn',[[1.3,20,50,34,60],[1.72,74,103,40,64]]),...gl('.x-zr',[[1.42,40,74,30,58],[1.8,-4,32,40,66]]),// Un balayage vide les lettres (il ne reste que leur contour), un second les remplit.
        ['.x-zn .x-ol','opacity',0,1,1.85,.12,'io'],['.x-zn .x-fl','clipPath',I.o,I.t,1.95,.45,'io'],['.x-zn .x-fl','clipPath',I.t,I.o,2.65,.5,'io'],['.x-zn .x-ol','opacity',1,0,3.05,.15,'io']],
       o:()=>[clip('.x-zn','l',0,.75),clip('.x-zr','l',0,.75),['.x-zn','opacity',0,1,.05,.6,'io'],['.x-zn .x-fl','clipPath',I.t,I.o,.6,.4,'io'],['.x-zn .x-ol','opacity',1,0,.95,.1,'io']]},
      {t:'Barre et écho',c:W,n:[88,900],r:[62,700],hp:{n:8,r:8},h:d=>Z('n',d.n,'',[.025,-.065])+'<div class="x-br"></div>'+Z('r',d.r),
       k:()=>[clip('.x-br','l',0,1.3),sw(TN,112,-8,.55,1),sw(TR,-118,14,.7,.95),pousse(-46,1.85),...ecK('.x-zn',.025,-.065,1.75,1),...gl('.x-zn',[[1.4,-3,26,44,66],[1.52,60,92,32,54],[1.68,62,94,40,62]]),...gl('.x-zr',[[1.6,40,104,36,64]])],
       o:()=>[clip('.x-br','l',0,.75),mv(TN,up,.25,.45),mv(TR,dn,.25,.45),...ecO('.x-zn',.025,-.065)]},
      {t:'Double trait penché',c:W,z:'n',n:[84,700],hp:{n:40},h:d=>`<div class="x-mn">${Z('n',d.n,'',[.05,-.055],1)}</div><div class="x-ba"><div class="x-iv">${Z('n',d.n,'','',1)}</div></div><div class="x-bb"></div>`,
       // Le premier trait passe DEVANT le texte : une copie du texte, redressée, y apparaît en « texte sur la forme ».
       f:e=>{const q=(s)=>e.querySelector(s),w=e.offsetWidth||760,h=q('.x-mn').offsetHeight||100,a=Math.atan(36/w)*57.2958;e._a=a;
        q('.x-ba').style.transform=q('.x-bb').style.transform=`rotate(${a}deg)`;const v=q('.x-iv');v.style.transformOrigin=`${w}px ${h+8}px`;v.style.top=-h+'px';v.style.width=w+'px';v.style.transform=`rotate(${-a}deg)`},
       k:e=>{const a=e._a||2.6;return[clip('.x-bb','r',0,1.1),clip('.x-ba','l',.25,1.1),['.x-mn>.x-zn>.x-ln .x-gm .x-l','translate','0px 70%','0px 0px',.55,.5,'out',.06],['.x-mn>.x-zn>.x-ln .x-gm .x-l','opacity',0,1,.55,.45,'out',.06],
        ['.x-ba','transform','rotate(0deg)',`rotate(${a}deg)`,1.75,.8,'io'],['.x-iv','transform','rotate(0deg)',`rotate(${-a}deg)`,1.75,.8,'io'],['.x-bb','transform','rotate(0deg)',`rotate(${a}deg)`,2.05,.85,'io'],...ecK('.x-mn',.05,-.055,1.75,1),...gl('.x-mn',[[1.62,0,20,42,72],[1.8,68,92,40,66],[2.05,40,58,18,40]])]},
       o:()=>[clip('.x-bb','r',0,.75),clip('.x-ba','l',0,.75),['.x-mn','opacity',0,1,.05,.55,'io'],['.x-iv','opacity',0,1,.3,.4,'io'],...ecO('.x-mn',.05,-.055)]},
      {t:'Centré qui grandit',duo:1,c:W2,n:[80,700],r:[32,700],hp:{n:52,r:52},h:d=>Z('n',d.n,'x-on1')+Z('r',d.r,'x-on3'),
       k:()=>[clip('.x-zn','v',0,.95),mv(TN,dn,.65,.7),clip('.x-zr','v',.45,.9),mv(TR,up,.95,.6),['','scale',.91,1,1.95,.95,'io'],...gl('.x-zn',[[1.5,-3,30,24,50],[1.62,62,103,40,64],[1.85,-3,34,30,54],[1.98,56,88,28,60]]),...gl('.x-zr',[[1.75,40,104,30,60]])],
       o:()=>[clip('.x-zn','h',.05,.7),clip('.x-zr','h',0,.75)]},
      {t:'Bloc et socle',c:W,n:[64,700],r:[38,700],hp:{n:170,r:170},h:d=>`<div class="x-bx">${Z('n',d.n,'x-on1')}${d.r.length?`<div class="x-sc">${Z('r',d.r,'x-on2')}<div class="x-cv"></div></div>`:''}</div><i class="x-nb"></i>`,
       k:()=>[clip('.x-bx','b',0,.95),mv(TN,up,.7,.65),['.x-cv','clipPath',I.o,I.b,1.2,.5,'io'],['.x-cv','opacity',1,0,1.7,0,'io'],mv(TR,dn,1.4,.5),['','scale',.93,1,1.95,.95,'io'],...gl('.x-zn',[[1.7,0,28,32,56],[2.25,0,28,28,52]]),...gl('.x-zr',[[1.82,42,104,34,64],[2.08,40,104,30,62]]),['.x-nb','opacity',0,1,1.95,0,'io'],['.x-nb','opacity',1,0,2.05,0,'io']],
       o:()=>[clip('.x-bx','h',0,.65),mv(TN,up,.4,.4),mv(TR,dn,.55,.35)]},
      {t:'Glissé et étiquette',c:W,n:[76,700],r:[46,700],hp:{n:32,r:6},h:d=>Z('n',d.n,'x-on1')+Z('r',d.r,'',[.05,.06]),
       k:()=>[clip('.x-zn','r',0,1.3),[TN,'translate','45% 0%','0% 0%',.4,1.15,'out',.05],mv(TR,dn,.6,.55),['','scale',.9,1,1.85,1.05,'io'],...ecK('.x-zr',.05,.06,2.05,.85),...gl('.x-zn',[[1.95,0,24,32,56],[2.2,60,100,30,50],[2.32,34,62,40,62]]),...gl('.x-zr',[[2.1,42,104,46,74]])],
       o:()=>[clip('.x-zn','l',0,.8),mv(TR,dn,.25,.45),...ecO('.x-zr',.05,.06)]}
      );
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
.bsp-ltx.x-p9{--lx-fn:80px;--lx-pn:8px;--lx-pr:5px}.bsp-ltx.x-p9 .x-zn{padding-inline:42px}.bsp-ltx.x-p9 .x-zr{background:var(--lx-c2);color:var(--lx-t3);margin-top:5px;padding-inline:46px}
.bsp-ltx.x-p10{--lx-pn:5px;--lx-pr:3px}.bsp-ltx.x-p10 .x-bk{position:absolute;left:0;right:0;top:0;background:var(--lx-c1)}.bsp-ltx.x-p10 .x-nm{clip-path:inset(0 -60px -900px -60px)}.bsp-ltx.x-p10 .x-zn{padding-inline:30px}.bsp-ltx.x-p10 .x-zr{position:absolute;left:30px;top:0;color:var(--lx-t1)}
.bsp-ltx.x-p11 .x-tri{position:absolute;left:0;top:0;background:var(--lx-c1);clip-path:polygon(0 0,100% 0,50% 100%);transform-origin:50% 0}.bsp-ltx.x-p11 .x-txt{position:relative;text-shadow:0 4px 18px #0009}.bsp-ltx.x-p11 .x-ln{padding:0 40px 6px 0}.bsp-ltx.x-p11 .x-zr{margin-left:50px}
.bsp-ltx.x-p12{--lx-fn:84px;--lx-pn:4px;--lx-pr:3px}.bsp-ltx.x-p12 .x-h{padding-inline:26px}.bsp-ltx.x-p12{--lx-fr:32px}.bsp-ltx.x-p12 .x-zr{padding-inline:26px;margin-bottom:6px}.bsp-ltx.x-p12 .x-h+.x-h{margin-top:10px}
.bsp-ltx.x-p13{--lx-fn:56px;overflow:hidden;min-height:112px;display:grid}.bsp-ltx.x-p13 .x-w,.bsp-ltx.x-p13 .x-y{position:absolute;inset:0}.bsp-ltx.x-p13 .x-w{background:var(--lx-c2)}.bsp-ltx.x-p13 .x-y{background:var(--lx-c1)}.bsp-ltx.x-p13 .x-c{display:flex;gap:34px;align-items:center;padding:12px 70px 12px 30px;color:var(--lx-t1);position:relative}.bsp-ltx.x-p13 .x-ic{width:70px;height:70px}
.bsp-ltx.x-p14{--lx-pn:14px;min-width:760px}.bsp-ltx.x-p14 .x-q0{position:absolute;left:0;top:0;width:100%;height:0;z-index:1}.bsp-ltx.x-p14 .x-q{position:absolute;top:0;left:50%;background:var(--lx-c2);height:8px;width:100%;transform:translateX(-50%)}.bsp-ltx.x-p14 .x-zn{margin-top:8px;padding-inline:86px}.bsp-ltx.x-p14 .x-t,.bsp-ltx.x-p15 .x-t{margin:auto}
.bsp-ltx.x-p15{--lx-fn:66px;--lx-pn:4px;--lx-pr:16px}.bsp-ltx.x-p15 .x-hf+.x-hf{position:absolute;inset:0}.bsp-ltx.x-p15 .x-zn{transform:skewX(-33deg);margin-left:55px;font-style:italic}.bsp-ltx.x-p15 .x-zr{background:#26262aee;transform:skewX(-33deg);margin-right:55px;font-style:italic;color:var(--lx-t2)}.bsp-ltx.x-p15 .x-un{transform:skewX(33deg)}
.bsp-ltx.x-p15 .x-sl{all:unset;position:absolute;left:50%;top:-40px;bottom:-40px;width:5px;margin-left:-2px;background:var(--lx-c2);transform:skewX(-33deg)}
.bsp-ltx.x-p16{--lx-fn:72px;padding-left:220px}.bsp-ltx.x-p16 .x-o{position:absolute;left:70px;width:84px;height:84px;border-radius:50%;background:var(--lx-c1)}.bsp-ltx.x-p16 .x-rot{position:absolute;left:112px;width:0;height:0}.bsp-ltx.x-p16 .x-rot i{position:absolute;background:var(--lx-c1)}.bsp-ltx.x-p16 .x-zr{padding-left:6px;margin-top:12px}
.bsp-ltx.x-ech .x-t{position:relative}.bsp-ltx .x-gm,.bsp-ltx .x-ol,.bsp-ltx .x-fl{display:inline-block;position:relative}.bsp-ltx .x-gc{position:absolute;left:0;top:0;opacity:0}.bsp-ltx .x-ol{position:absolute;left:0;top:0;color:transparent;-webkit-text-stroke:.028em var(--lx-t2)}
.bsp-ltx .x-ec{position:absolute;inset:0;pointer-events:none}.bsp-ltx .x-e{position:absolute;inset:0;padding:inherit;color:transparent;-webkit-text-stroke:.012em var(--lx-t2)}.bsp-ltx .x-ec,.bsp-ltx .x-e{padding:inherit}.bsp-ltx .x-ec .x-ln{overflow:visible}
.bsp-ltx.x-ech .x-zn,.bsp-ltx.x-ech .x-zr,.bsp-ltx.x-ech .x-zx{position:relative;line-height:1.16;color:var(--lx-t2)}.bsp-ltx.x-ech>.x-zn,.bsp-ltx.x-ech .x-tx>.x-zn{max-width:none}.bsp-ltx.x-ech .x-on1,.bsp-ltx.x-ech .x-on1 .x-zn,.bsp-ltx.x-ech .x-on1 .x-zr{color:var(--lx-t1)}.bsp-ltx.x-ech .x-on3{background:var(--lx-c2);color:var(--lx-t3)}.bsp-ltx.x-ech .x-z-n>.x-ln{position:relative}.bsp-ltx.x-ech .x-zx{padding-top:calc(6px + var(--lx-hx));padding-bottom:calc(4px + var(--lx-hx))}
.bsp-ltx.x-p17{--lx-fr:46px;--lx-pn:3px;--lx-pr:4px}.bsp-ltx.x-p17 .x-zn{padding-inline:18px}.bsp-ltx.x-p17 .x-zr{padding-inline:0 6px}
.bsp-ltx.x-p18{--lx-fn:84px;--lx-fr:60px;padding-left:66px}.bsp-ltx.x-p18 .x-br{position:absolute;left:0;top:6px;bottom:4px;width:32px;background:var(--lx-c1);transform-origin:50% 0}.bsp-ltx.x-p18 .x-zn{line-height:1.12}.bsp-ltx.x-p18 .x-t{transform-origin:0 100%}.bsp-ltx.x-p18 .x-zr .x-t{transform-origin:0 0}
.bsp-ltx.x-p19{--lx-fn:80px;--lx-fr:50px}.bsp-ltx.x-p19 .x-pd{padding:22px 90px 20px 50px}.bsp-ltx.x-p19 .x-bs{position:relative}.bsp-ltx.x-p19 .x-dk,.bsp-ltx.x-p19 .x-ov{position:absolute;inset:0}.bsp-ltx.x-p19 .x-dk{background:var(--lx-c2)}.bsp-ltx.x-p19 .x-t{transform-origin:0 100%}.bsp-ltx.x-p19 .x-zr .x-t{transform-origin:0 0}.bsp-ltx.x-p19 .x-zn,.bsp-ltx.x-p19 .x-zr{line-height:1.12}
.bsp-ltx.x-p20{--lx-fn:88px;--lx-fr:40px;--lx-pr:7px}.bsp-ltx.x-p20 .x-zr{padding-inline:14px 26px;min-width:100%}
.bsp-ltx.x-p21,.bsp-ltx.x-p22,.bsp-ltx.x-p23,.bsp-ltx.x-p24{display:flex;flex-direction:column;align-items:flex-end}.bsp-ltx.x-p21 .x-t,.bsp-ltx.x-p22 .x-t,.bsp-ltx.x-p23 .x-t,.bsp-ltx.x-p24 .x-t{margin-left:auto}
.bsp-ltx.x-p21{--lx-fn:80px;--lx-fr:42px;--lx-fx:42px;--lx-pn:4px;--lx-pr:5px}.bsp-ltx.x-p21 .x-zn{padding-inline:20px}.bsp-ltx.x-p21 .x-zr{padding-inline:18px}.bsp-ltx.x-p21 .x-zx{padding-inline:7px;font-weight:700}.bsp-ltx.x-p21 .x-dn{margin-top:10px}
.bsp-ltx.x-p22{--lx-fn:80px;--lx-fr:54px;--lx-pr:7px}.bsp-ltx.x-p22 .x-zr{padding-inline:20px}.bsp-ltx.x-p22 .x-zn .x-t{transform-origin:100% 0}.bsp-ltx.x-p22 .x-zn{margin-top:4px}
.bsp-ltx.x-p23{--lx-fn:84px;--lx-fr:60px;--lx-pn:8px;--lx-pr:6px}.bsp-ltx.x-p23 .x-zn{padding-inline:40px 26px}.bsp-ltx.x-p23 .x-zr{padding-inline:16px;margin-top:8px}.bsp-ltx.x-p23 .x-ol{opacity:0}
.bsp-ltx.x-p24{--lx-fn:88px;--lx-fr:62px}.bsp-ltx.x-p24 .x-br{width:100%;height:21px;background:var(--lx-c1);margin:4px 0 2px}.bsp-ltx.x-p24 .x-zn .x-t{transform-origin:100% 100%}.bsp-ltx.x-p24 .x-zr .x-t{transform-origin:100% 0}
.bsp-ltx.x-p25{--lx-fn:84px;padding-bottom:40px}.bsp-ltx.x-p25 .x-zn{padding-inline:20px}.bsp-ltx.x-p25 .x-ba,.bsp-ltx.x-p25 .x-bb{position:relative;height:16px;background:var(--lx-c1);overflow:hidden;transform-origin:100% 50%}.bsp-ltx.x-p25 .x-bb{margin-top:14px}.bsp-ltx.x-p25 .x-iv{position:absolute;left:0}.bsp-ltx.x-p25 .x-ba .x-zn{color:var(--lx-t1)}
.bsp-ltx.x-p26,.bsp-ltx.x-p27,.bsp-ltx.x-p28{text-align:center}.bsp-ltx.x-p26 .x-t,.bsp-ltx.x-p27 .x-t,.bsp-ltx.x-p28 .x-t{margin-inline:auto}.bsp-ltx.x-p26,.bsp-ltx.x-p28{display:flex;flex-direction:column;align-items:center}.bsp-ltx.x-p26,.bsp-ltx.x-p27,.bsp-ltx.x-p28{transform-origin:var(--lx-o)}
.bsp-ltx.x-p26{--lx-fn:80px;--lx-fr:32px;--lx-pn:8px;--lx-pr:5px}.bsp-ltx.x-p26 .x-zn,.bsp-ltx.x-p26 .x-zr{padding-inline:26px}.bsp-ltx.x-p26 .x-zr{margin-top:6px}
.bsp-ltx.x-p27{--lx-fn:64px;--lx-fr:38px;--lx-pn:22px;--lx-pr:5px}.bsp-ltx.x-p27 .x-zn,.bsp-ltx.x-p27 .x-zr{padding-inline:85px}.bsp-ltx.x-p27 .x-sc{position:relative}.bsp-ltx.x-p27 .x-cv{position:absolute;inset:-1px 0 0;background:var(--lx-c1);opacity:0}.bsp-ltx.x-p27 .x-zr{color:var(--lx-t2)}.bsp-ltx.x-p27 .x-nb{position:absolute;right:-14px;top:20%;width:14px;height:9px;background:var(--lx-c1);opacity:0}.bsp-ltx.x-p27 .x-bx{padding:0 2px 2px 0}
.bsp-ltx.x-p28{--lx-fn:76px;--lx-fr:46px;--lx-pr:3px;--lx-pn:3px}.bsp-ltx.x-p28 .x-zn{padding-inline:16px}.bsp-ltx.x-p28 .x-zr{padding-inline:0 6px}`;
      const st = document.createElement('style'); st.id = 'bsp-ltx-css'; st.textContent = CSS; (document.head || document.documentElement).appendChild(st);
      // Police chargée d'avance : le premier passage à l'antenne ne doit pas mesurer une autre police.
      if (document.fonts && document.fonts.load) FACES.forEach(([w, s]) => { try { document.fonts.load(`${s} ${w} 40px "BSP Montserrat"`, 'AÉé').catch(() => {}); } catch (_) {} });

      const find = (e, s) => s ? Array.from(e.querySelectorAll(s)) : [e];
      const css1 = (pr, v) => pr === 'translate' ? ['transform', `translate(${String(v).split(' ').join(',')})`] : pr === 'scale' ? ['transform', `scale(${v})`] : [pr, v];
      const model = (sub) => P[((sub && sub.preset && sub.preset.id) || 0) - 1] || null;
      const colorsOf = (sub) => (sub.presetColors && sub.presetColors.custom) ? sub.presetColors : model(sub).c;
      // L'icône a SA couleur : elle ne suit jamais la Forme 2. Par défaut, celle du texte voisin.
      // Modèles à deux blocs (9, 21, 26) : couleur du libellé. Pas choisie = celle du texte si elle se
      // lit sur le bloc du libellé, sinon noir ou blanc.
      const lum = (h) => { const n = parseInt(String(h).slice(1, 7), 16), f = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }; return 0.2126 * f(n >> 16 & 255) + 0.7152 * f(n >> 8 & 255) + 0.0722 * f(n & 255); };
      const labelColorOf = (sub) => { const c = colorsOf(sub); if (c.t3) return c.t3; const a = lum(c.t1), b = lum(c.c2); return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05) >= 3 ? c.t1 : b > 0.18 ? '#0b0b0b' : '#ffffff'; };
      const iconColorOf = (sub) => (sub.icon && sub.icon.color) || (model(sub) === P[12] ? colorsOf(sub).t1 : colorsOf(sub).t2);
      const zonesOf = (sub) => model(sub) ? (model(sub).z || 'nr') : '';
      // Graisse et italique d'une zone : le choix de l'utilisateur, sinon ceux du modèle.
      const Z0 = { s: 1, w: 0, h: 0, b: 0, i: null, c: '', a: '' };
      const zone = (sub, k) => (sub.zones && sub.zones[k]) || Z0;
      const base = (p, k) => k === 'n' ? (p.n || [76, 900]) : k === 'r' ? (p.r || [28, 700]) : (p.x || [32, 400, 'italic']);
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
        e.className = 'bsp-ltx x-p' + (P.indexOf(p) + 1) + (p.o ? ' x-ech' : '');
        e.style.cssText = '';
        const c = colorsOf(sub); ['c1', 'c2', 't1', 't2'].forEach((k) => e.style.setProperty('--lx-' + k, c[k]));
        if (p.duo) e.style.setProperty('--lx-t3', labelColorOf(sub));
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
        const long = (T) => Math.max.apply(null, T.map((k) => { const n = Math.max(1, find(e, k[0]).length); return k[4] + k[5] + (k[7] ? Math.min(k[7], 0.8 / n) * (n - 1) : 0); }));
        o.tracks = o.p.k(e); o.end = long(o.tracks);
        o.outT = o.p.o ? o.p.o(e) : o.tracks; o.outEnd = o.p.o ? long(o.outT) : o.end; // sortie propre au modèle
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
        // Sortie demandée en pleine entrée : on rembobine l'entrée, sans saut.
        const own = dir < 0 && !(at > 0.01), end = own ? o.outEnd : o.end;
        const D = Math.max(1, end * 1000 * (dir > 0 ? ps.inMul : ps.outMul)), G = new Map();
        (own ? o.outT : o.tracks).forEach(([s, pr, a, b, t0, du, ea, sg]) => {
          const E = find(o.e, s);
          E.forEach((el, j) => {
            let m = G.get(el); if (!m) G.set(el, m = {});
            const x = t0 + (sg ? Math.min(sg, 0.8 / E.length) * j : 0), n = css1(pr, a)[0];
            (m[n] = m[n] || []).push([x / end, (x + du) / end, css1(pr, a)[1], css1(pr, b)[1], ea]);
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
        const z = card(sub), end = z._ltx.end, outEnd = z._ltx.outEnd; stop(z._ltx);
        return { inMs: Math.round(end * 1000 * sub.preset.inMul), outMs: Math.round(outEnd * 1000 * sub.preset.outMul), base: end, outBase: outEnd };
      }

      window.bspLtx = { list: P.map((p, i) => ({ id: i + 1, name: p.t, colors: p.c, icon: [6, 7, 12].indexOf(i) !== -1, c2: [0, 8, 12, 13, 14, 18, 20, 22, 25, 26].indexOf(i) !== -1, duo: !!p.duo })), icons: PK, iconSvg: svg, iconColorOf, labelColorOf, zonesOf, fmtOf, eases: Object.keys(STY).map((k) => [k, STY[k].t]), curves: STY, mirror: mir, card, play, times, colorsOf, model };
    })();
