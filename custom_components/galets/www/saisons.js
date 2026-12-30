/* Galets : effets de saison (neige, pétales, pissenlits, feuilles). Fichier à part de galets.js. */
const CALM = matchMedia("(prefers-reduced-motion: reduce)");
const SURFACES = (window.galetsSurfaces ??= new Set());
/* --- Effets de saison : neige, pétales, pissenlits, feuilles. Seulement sur les pages qui ont des cartes Galets. --- */
(() => {
if (window.__galetsSaisons) return;
window.__galetsSaisons = true;
const PAS=3,MAX=9,PLAQUE='position:fixed;left:0;top:0;width:100vw;height:100vh;height:100lvh;pointer-events:none;z-index:5';
let cv=null,x,W=0,H=0,S=null,grains=[],chute=[],tas=[],avant=0,boucle=0;
const stocks=new WeakMap();
const alea=(a,b)=>a+Math.random()*(b-a),choix=l=>l[Math.floor(Math.random()*l.length)];
const FEUILLES=['#e8853a','#c9452f','#e0ad3c','#a8622b'],PETALES=['#ffd3e4','#f9a8cb','#fff0f5'];
const SAISONS={hiver:{n:7000},printemps:{n:16000,v:[18,38],r:[3,5.5],c:PETALES,pose:1/13},ete:{n:24000},automne:{n:30000,v:[28,55],r:[6,10],c:FEUILLES,pose:1/16}};
function grain(y){
  const z=Math.random(),c=SAISONS[S];
  if(S==='hiver')return{x:alea(0,W),y:y??-8,r:.7+z*z*2.1,v:14+z*34,p:alea(0,6.3),a:.35+z*.55,f:[0,1,2,3,4].map(()=>alea(.6,1.35))};
  if(S==='papillons')return{x:alea(0,W),y:alea(0,H),r:alea(7,11),p:alea(0,6.3),cap:alea(0,6.3),v:alea(28,48),c:choix(['#ffb43d','#ff7a59','#7ec8ff','#ffe066','#c79bff']),a:.95,repos:0,libre:alea(1,8)};
  if(S==='ete')return{x:y===undefined?-20:alea(0,W),y:alea(0,H),r:alea(7,13),p:alea(0,6.3),v:alea(14,38),a:alea(.55,.95)};
  if(S==='bulles')return{x:alea(0,W),y:y===undefined?H+20:alea(0,H),r:alea(4,13),p:alea(0,6.3),v:alea(14,34),a:.9};
  return{x:alea(0,W),y:y??-14,r:alea(...c.r),v:alea(...c.v),p:alea(0,6.3),g:alea(0,6.3),t:alea(-1.6,1.6),c:choix(c.c),a:.95};
}
function dessiner(f){
  x.globalAlpha=Math.max(0,f.a);
  if(S==='hiver'){x.fillStyle='#fff';x.beginPath();f.f.forEach((m,i)=>{const a=i*1.2566+f.p;x[i?'lineTo':'moveTo'](f.x+Math.cos(a)*f.r*m,f.y+Math.sin(a)*f.r*m)});x.fill();return}
  if(S==='papillons'){const o=f.pose?.55+.45*Math.abs(Math.sin(f.p*1.5)):.15+.85*Math.abs(Math.sin(f.p*9)),r=f.r;
    x.save();x.translate(f.x,f.y);x.rotate(f.pose?0:Math.cos(f.cap)*.35);x.fillStyle=f.c;
    for(const c of[-1,1]){x.save();x.scale(c*o,1);x.beginPath();x.moveTo(0,0);x.bezierCurveTo(r*.3,-r*1.2,r*1.4,-r,r,-r*.1);x.bezierCurveTo(r*1.1,r*.8,r*.3,r*.9,0,r*.15);x.fill();x.restore()}
    x.fillStyle='#3a2418';x.fillRect(-1,-r*.45,2,r*.95);x.restore();return}
  if(S==='ete'){const r=f.r;x.save();x.translate(f.x,f.y);x.rotate(Math.sin(f.p)*.3);x.strokeStyle='#fff8e6';x.fillStyle='#fff';x.lineWidth=.8;x.beginPath();x.moveTo(0,r*1.5);x.quadraticCurveTo(r*.15,r*.7,0,0);
    const bouts=[];for(let k=0;k<11;k++){const a=-3.45+k*.375,l=r*(k%2?1:.82),b=[Math.cos(a)*l,Math.sin(a)*l];bouts.push(b);x.moveTo(0,0);x.lineTo(...b)}x.stroke();
    x.beginPath();for(const[a,b]of bouts){x.moveTo(a+1.1,b);x.arc(a,b,1.1,0,6.3)}x.fill();
    x.fillStyle='#e8c98a';x.beginPath();x.ellipse(0,r*1.5,1.3,2.6,0,0,6.3);x.fill();x.restore();return}
  if(S==='bulles'){const r=f.r*(f.eclat?1+f.eclat*4:1);x.strokeStyle='rgba(190,235,255,.85)';x.lineWidth=1.2;
    if(f.eclat){x.globalAlpha=Math.max(0,1-f.eclat*5);x.setLineDash([3,5]);x.beginPath();x.arc(f.x,f.y,r,0,6.3);x.stroke();x.setLineDash([]);return}
    x.fillStyle='rgba(150,215,255,.12)';x.beginPath();x.arc(f.x,f.y,r,0,6.3);x.fill();x.stroke();
    x.strokeStyle='rgba(255,255,255,.9)';x.beginPath();x.arc(f.x,f.y,r*.65,3.5,4.6);x.stroke();return}
  const r=f.r;x.save();x.translate(f.x,f.y);x.rotate(f.g);x.scale(1,f.pose?.55:.35+.65*Math.abs(Math.cos(f.p)));x.fillStyle=f.c;x.beginPath();
  if(S==='automne'){x.moveTo(-r,0);x.quadraticCurveTo(-r*.3,-r*.85,r,0);x.quadraticCurveTo(-r*.3,r*.85,-r,0);x.fill();
    x.strokeStyle='rgba(60,20,5,.45)';x.lineWidth=1;x.beginPath();x.moveTo(-r*1.35,0);x.lineTo(r*.6,0);x.stroke()}
  else{x.moveTo(-r,0);x.bezierCurveTo(-r*.5,-r,r,-r*.7,r*.7,-r*.15);x.lineTo(r*.45,0);x.lineTo(r*.7,r*.15);x.bezierCurveTo(r,r*.7,-r*.5,r,-r,0);x.fill()}
  x.restore();
}
/* la neige s'arrête avant que le coin ne devienne raide, et s'épaissit vers le plat */
const rayonEn=(t,i)=>{const g=i*PAS,d=t.w-g;return g<d?[Math.max(0,g),t.rg]:[Math.max(0,d),t.rd]};
const plafond=(t,i)=>{const[e,R]=rayonEn(t,i),q=Math.min(1,Math.max(0,(e-R*.55)/(R*.8+6)));return MAX*Math.sin(q*1.57)};
function poser(t,px,q){t.sale=true;const i=Math.round(px/PAS);for(let k=-3;k<=3;k++){const j=i+k;if(j>=0&&j<t.h.length)t.h[j]=Math.min(plafond(t,j),t.h[j]+q*Math.exp(-k*k/4))}}
const bord=(t,i)=>{const[e,R]=rayonEn(t,i);return e<R?R-Math.sqrt(R*R-(R-e)**2):0};
/* arrondis réels de la carte, réduits comme le fait le navigateur quand elle est petite */
function arrondis(t){
  const c=getComputedStyle(t.el),[hg,hd,bd,bg]=['TopLeft','TopRight','BottomRight','BottomLeft'].map(k=>parseFloat(c['border'+k+'Radius'])||0);
  const w=t.el.offsetWidth,h=t.el.offsetHeight,f=Math.min(1,w/(hg+hd||1),w/(bg+bd||1),h/(hg+bg||1),h/(hd+bd||1));
  if(Math.abs((t.rg??-9)-hg*f)>.5||Math.abs((t.rd??-9)-hd*f)>.5)t.sale=true;
  t.rg=hg*f;t.rd=hd*f;t.h.forEach((v,i)=>{t.h[i]=Math.min(v,plafond(t,i))});
}
function deposer(t,px,f){if(t.objets.length>=t.w*SAISONS[S].pose)return false;
  const i=Math.round(px/PAS);f.pose=true;f.px=px;f.dy=bord(t,i)-alea(0,3);f.g=alea(-.4,.4);f.a=.95;t.objets.push(f);t.sale=true;return true}

/* les cartes visibles sur lesquelles quelque chose peut se poser */
function surfaces(){
  const liste=[];
  for(const carte of SURFACES){
    if(!carte.isConnected||carte.localName==='galets-titre')continue;
    const cible=carte.shadowRoot.querySelector('ha-card')??carte,w=cible.offsetWidth;
    if(w<60||!cible.offsetHeight)continue;
    let t=stocks.get(cible);
    if(!t||t.w!==w||t.s!==S){
      t?.cv.remove();
      t={el:cible,w,s:S,h:new Float32Array(Math.ceil(w/PAS)+1),objets:[]};stocks.set(cible,t);
      t.cv=document.createElement('canvas');t.cv.className='galets-tas';t.cv.style.cssText='position:absolute;pointer-events:none;z-index:2';t.sale=true;arrondis(t);
      if(S==='hiver')for(let k=0;k<t.h.length*3;k++)poser(t,alea(0,w),.5);
      const c=SAISONS[S];if(c.pose)for(let k=0;k<w*c.pose*.4;k++)deposer(t,alea(8,w-8),grain(0));
    }
    arrondis(t);
    if(!t.cv.isConnected){carte.style.position='relative';carte.shadowRoot.append(t.cv);t.sale=true}
    liste.push(t);
  }
  return liste;
}
function saisonDuJour(){
  const m=new Date().getMonth();
  return window.galetsSaison??(m<2||m===11?'hiver':m<5?'printemps':m<8?'ete':'automne');
}
/* interrupteur « Effets de saison » de l'intégration, cherché seulement quand la liste des entités change */
let entites,interrupteur;
function effetsCoupes(hass){
  if(hass&&hass.entities!==entites){entites=hass.entities;interrupteur=Object.values(entites).find(e=>e.platform==='galets'&&e.translation_key==='seasonal_effects')?.entity_id}
  return hass?.states[interrupteur]?.state==='off';
}
/* toutes les secondes : allume, éteint ou change de saison */
function veiller(){
  const ha=document.querySelector('home-assistant');
  const actif=!CALM.matches&&!effetsCoupes(ha?.hass)
    &&!ha?.shadowRoot?.querySelector('.galets-plein')
    &&[...SURFACES].some(c=>c.isConnected&&c.offsetWidth);
  if(!actif){if(S)eteindre();return}
  const s=saisonDuJour();
  if(s!==S){eteindre();S=s;allumer()}else tas=surfaces();
}
function eteindre(){cancelAnimationFrame(boucle);for(const c of SURFACES)c.shadowRoot.querySelector('.galets-tas')?.remove();cv?.remove();cv=null;S=null;grains=[];chute=[];tas=[]}
function allumer(){
  cv=document.createElement('canvas');cv.id='galets-saisons';cv.style.cssText=PLAQUE;document.body.append(cv);x=cv.getContext('2d');W=0;
  tas=[];avant=0;boucle=requestAnimationFrame(image);
}
function image(n){
  boucle=requestAnimationFrame(image);
  if(n-avant<30)return; /* 30 images par seconde suffisent */
  const dt=Math.min(.05,(n-avant)/1000||0);
  avant=n;
  if(cv.clientWidth!==W||cv.clientHeight!==H){
    const refaire=cv.clientWidth!==W,d=Math.min(devicePixelRatio||1,1.5);W=cv.clientWidth;H=cv.clientHeight;cv.width=W*d;cv.height=H*d;x.setTransform(d,0,0,d,0,0);
    if(refaire){grains=Array.from({length:Math.round(W*H/SAISONS[S].n)},()=>grain(alea(0,H)));tas=surfaces()}
  }
  x.clearRect(0,0,W,H);
  /* rien au-dessus de la barre du haut */
  const boites=tas.map(t=>{const b=t.el.getBoundingClientRect();return b.width&&b.top>58&&b.top<H?b:null});
  grains.forEach((f,k)=>{
    /* les pissenlits ne tombent pas : la brise les porte de gauche à droite */
    if(S==='ete'){f.p+=dt*1.3;f.x+=f.v*dt;f.y+=(Math.sin(f.p)*14-5)*dt;if(f.x>W+20||f.y<-24)grains[k]=grain();else dessiner(f);return}
    const py=f.y,hiver=S==='hiver';f.p+=dt*(hiver?.8:2.2);f.y+=f.v*dt;f.x=(f.x+Math.sin(f.p)*(hiver?9:30)*dt+W)%W;if(!hiver)f.g+=f.t*dt;
    for(let j=0;j<tas.length;j++){const b=boites[j],t=tas[j];if(!b||f.x<b.left+4||f.x>b.right-4||(hiver&&f.r<1.2))continue;
      const i=Math.round((f.x-b.left)/PAS),sol=b.top+bord(t,i)-(hiver?t.h[i]:2);
      if(py<sol&&f.y>=sol&&Math.random()<(hiver?.6:.35)){
        if(hiver)poser(t,f.x-b.left,f.r*.45);else if(!deposer(t,f.x-b.left,f))continue;
        grains[k]=grain();return}}
    if(f.y>H+14)grains[k]=grain();else dessiner(f);
  });
  chute=chute.filter(f=>{if(S==='ete'){const k=Math.pow(.25,dt);f.v=f.v*k-6*dt;f.vx=f.vx*k+12*dt}else f.v+=(S==='hiver'?260:120)*dt;f.y+=f.v*dt;f.x+=(f.vx||0)*dt;f.p+=dt*8;f.g+=(f.t||0)*dt*3;f.a-=dt*.6;if(f.a>0&&f.y<H){dessiner(f);return true}return false});
  tas.forEach(t=>{if(t.sale)peindre(t)});
}
function peindre(t){
  t.sale=false;
  const d=devicePixelRatio||1,dessus=18,large=t.w+16,haut=dessus+Math.ceil(Math.max(t.rg,t.rd))+12;
  if(t.cv.width!==Math.round(large*d)||t.cv.height!==Math.round(haut*d)){t.cv.width=Math.round(large*d);t.cv.height=Math.round(haut*d);t.cv.style.width=large+'px';t.cv.style.height=haut+'px'}
  t.cv.style.left=(t.el===t.cv.getRootNode().host?0:t.el.offsetLeft)-8+'px';
  t.cv.style.top=(t.el===t.cv.getRootNode().host?0:t.el.offsetTop)-dessus+'px';
  const ciel=x;x=t.cv.getContext('2d');x.setTransform(d,0,0,d,8*d,dessus*d);x.clearRect(-8,-dessus,large,haut);
  if(S==='hiver'){const y=i=>bord(t,i),px=i=>Math.min(i*PAS,t.w);x.globalAlpha=.93;x.fillStyle='#fff';
    x.beginPath();x.moveTo(px(0),y(0));t.h.forEach((h,i)=>x.lineTo(px(i),y(i)-h));
    for(let i=t.h.length-1;i>=0;i--)x.lineTo(px(i),y(i)+Math.min(1.5,t.h[i]));x.fill()}
  t.objets.forEach(f=>{f.x=f.px;f.y=f.dy;dessiner(f)});
  x=ciel;
}
/* un pissenlit touché par la souris ou le doigt éclate en petites aigrettes */
function eclater(e){
  if(S!=='ete')return;
  grains.forEach((f,k)=>{
    if(Math.hypot(f.x-e.clientX,f.y-e.clientY)>f.r+22)return;
    for(let i=0;i<9&&chute.length<150;i++){const a=i*.7+alea(-.3,.3),v=alea(60,190);
      chute.push({x:f.x,y:f.y,r:f.r*alea(.4,.6),p:alea(0,6.3),vx:Math.cos(a)*v,v:Math.sin(a)*v,a:1})}
    grains[k]=grain()});
}
addEventListener('pointerdown',eclater,{passive:true,capture:true});
addEventListener('pointermove',e=>{
  eclater(e);
  if(!S)return;
  tas.forEach(t=>{const b=t.el.getBoundingClientRect();if(e.clientX<b.left||e.clientX>b.right||Math.abs(e.clientY-b.top)>22)return;
    const px=e.clientX-b.left,envol=f=>{f.pose=false;f.v=alea(-70,20);f.vx=alea(-60,60);chute.push(f)};
    t.objets=t.objets.filter(f=>{if(Math.abs(f.px-px)>24)return true;t.sale=true;f.x=b.left+f.px;f.y=b.top+f.dy;envol(f);return false});
    if(S!=='hiver')return;t.sale=true;const i=Math.round(px/PAS);
    for(let j=Math.max(0,i-6);j<Math.min(t.h.length,i+7);j++){if(t.h[j]>1.5){const f=grain(b.top-t.h[j]/2);f.x=b.left+j*PAS;f.v=alea(0,40);f.r=alea(1.2,2.6);f.a=.9;chute.push(f)}t.h[j]=0}})},{passive:true,capture:true});
setInterval(veiller,1000);
})();

