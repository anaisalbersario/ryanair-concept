/* ===== Couche immersive : curseur, hublot révélateur, titres cinétiques, transitions, vol réel ===== */
(function(){
const RM=matchMedia("(prefers-reduced-motion: reduce)").matches;
const FINE=matchMedia("(pointer:fine)").matches;
const FOCUS={dublin:"62% 48%",barcelone:"72% 72%",lisbonne:"42% 52%",tokyo:"60% 45%"};
const SAT={dublin:"img/sat-dublin.jpg",barcelone:"img/sat-barcelone.jpg",lisbonne:"img/sat-lisbonne.jpg",tokyo:"img/sat-tokyo.jpg"};
const PLANE='<svg viewBox="0 0 24 24" fill="currentColor" width="100%" height="100%"><g transform="rotate(90 12 12)"><path d="M21 16v-2l-8-5V3.5A1.5 1.5 0 0 0 11.5 2 1.5 1.5 0 0 0 10 3.5V9l-8 5v2l8-2.5V19l-2 1.5V22l3.5-1 3.5 1v-1.5L13 19v-5.5l8 2.5z"/></g></svg>';
const lerp=(a,b,k)=>a+(b-a)*k;
const mouse={x:innerWidth/2,y:innerHeight/2,vx:0,vy:0,lx:innerWidth/2,ly:innerHeight/2};
addEventListener("pointermove",e=>{mouse.vx=e.clientX-mouse.x;mouse.vy=e.clientY-mouse.y;mouse.x=e.clientX;mouse.y=e.clientY;},{passive:true});
let lastClick={x:innerWidth/2,y:innerHeight/2};
addEventListener("pointerdown",e=>{lastClick={x:e.clientX,y:e.clientY};},true);

/* ---------- nuages procéduraux (texture réutilisable) ---------- */
function cloudTex(seed,dense){const c=document.createElement("canvas");c.width=c.height=1024;const x=c.getContext("2d");let s=seed;const r=()=>(s=(s*16807)%2147483647)/2147483647;
  for(let i=0;i<(dense?70:38);i++){const cx=r()*1024,cy=r()*1024,R=40+r()*(dense?160:120);for(let j=0;j<9;j++){const px=cx+(r()-.5)*R*1.6,py=cy+(r()-.5)*R*.7,pr=R*(.35+r()*.5);
    for(const [ox,oy] of [[0,0],[1024,0],[-1024,0],[0,1024],[0,-1024]]){const g=x.createRadialGradient(px+ox,py+oy,0,px+ox,py+oy,pr);g.addColorStop(0,"rgba(255,255,255,.55)");g.addColorStop(.6,"rgba(255,255,255,.18)");g.addColorStop(1,"rgba(255,255,255,0)");x.fillStyle=g;x.fillRect(px+ox-pr,py+oy-pr,pr*2,pr*2);}}}
  return c.toDataURL("image/png");}
const CL_A=cloudTex(7,false),CL_B=cloudTex(91,true);

/* ---------- curseur personnalisé ---------- */
let dot,ring;
if(FINE&&!RM){
  dot=document.createElement("div");dot.className="cur-dot";ring=document.createElement("div");ring.className="cur-ring";ring.innerHTML='<span class="lbl"></span>';
  document.body.append(dot,ring);document.body.classList.add("cur-on");
  addEventListener("pointerover",e=>{const t=e.target.closest("button,label,.dest,.seat,a,input,.day");
    ring.classList.toggle("text",!!(t&&t.tagName==="INPUT"&&!t.readOnly&&t.type!=="radio"&&t.type!=="checkbox"));
    const big=t&&(t.matches(".bp,.ap-cta,.dest")||t.closest(".bp,.ap-cta,.dest"));ring.classList.toggle("big",!!big);
    ring.querySelector(".lbl").textContent=big?(t.closest(".dest")?"CHOISIR":"GO"):"";});
}

/* ---------- boutons magnétiques + inclinaison 3D ---------- */
function magnet(el,force=.28){if(!FINE||RM||el._mag)return;el._mag=1;
  el.addEventListener("pointermove",e=>{const r=el.getBoundingClientRect();el.style.translate=`${(e.clientX-r.left-r.width/2)*force}px ${(e.clientY-r.top-r.height/2)*force}px`;});
  el.addEventListener("pointerleave",()=>{el.style.transition="translate .5s cubic-bezier(.2,.8,.2,1)";el.style.translate="0 0";setTimeout(()=>el.style.transition="",500);});}
function tilt(el,max=8){if(!FINE||RM||el._tilt)return;el._tilt=1;el.classList.add("tilt");if(getComputedStyle(el).position==="static")el.style.position="relative";
  el.addEventListener("pointermove",e=>{const r=el.getBoundingClientRect(),px=(e.clientX-r.left)/r.width,py=(e.clientY-r.top)/r.height;el.classList.add("on");
    el.style.transform=`perspective(900px) rotateX(${(.5-py)*max}deg) rotateY(${(px-.5)*max}deg) translateZ(0)`;el.style.setProperty("--gx",px*100+"%");el.style.setProperty("--gy",py*100+"%");});
  el.addEventListener("pointerleave",()=>{el.classList.remove("on");el.style.transform="";});}

/* ---------- titres cinétiques ---------- */
function split(el,delay=0){if(!el||el.dataset.split||RM)return;el.dataset.split=1;el.classList.add("split");el.style.setProperty("--d",delay+"ms");let i=0;
  const walk=n=>{[...n.childNodes].forEach(c=>{if(c.nodeType===3){const f=document.createDocumentFragment();c.textContent.split(/(\s+)/).forEach(w=>{if(!w)return;if(/^\s+$/.test(w)){f.append(" ");return;}
      const s=document.createElement("span");s.className="w";[...w].forEach(ch=>{const k=document.createElement("span");k.className="ch";k.style.setProperty("--i",i++);k.textContent=ch;s.append(k);});f.append(s);});c.replaceWith(f);}
    else if(c.nodeType===1&&!c.matches(".caret"))walk(c);});};walk(el);}

/* ---------- enrichissement après chaque rendu ---------- */
function enhance(){
  split(document.querySelector("h1.t"));split(document.querySelector(".hero h1"),150);split(document.querySelector("p.thanks"));
  if(!RM)[...document.querySelectorAll("#app .card, #app .days, #app .recap, #app .pass, #app .ap-cta")].forEach((c,i)=>{if(c.dataset.rise)return;c.dataset.rise=1;c.classList.add("rise");c.style.animationDelay=(i*45)+"ms";});
  document.querySelectorAll(".bp, .ap-cta").forEach(b=>magnet(b,.22));
  document.querySelectorAll(".opt.fare, .pass, .dest, .mini-pass").forEach(c=>tilt(c,c.matches(".pass")?6:10));
}
const _render=render;render=function(){_render();enhance();};

/* ---------- accueil : le curseur devient un hublot sur la vue satellite ---------- */
let hub=null;
const _s1=step1;
step1=function(){_s1();const hero=document.getElementById("hero");if(!hero)return;
  const sr=document.createElement("div");sr.className="sky-reveal";sr.innerHTML=`<div class="cl b" style="background-image:url(${CL_B})"></div><div class="cl" style="background-image:url(${CL_A})"></div>`;
  const rg=document.createElement("div");rg.className="hub-ring";rg.innerHTML=`<span class="tag"></span>`;
  hero.prepend(sr);hero.append(rg);
  const lead=hero.querySelector(".lead");if(lead&&FINE){const h=document.createElement("div");h.className="hub-hint";h.innerHTML="<i></i> Bougez la souris : regardez par le hublot";lead.after(h);}
  const setDest=()=>{sr.style.backgroundImage=`url(${SAT[S.dest]})`;rg.querySelector(".tag").textContent=`${D().city} vu d'en haut · 11 000 m`;};setDest();
  hero.querySelectorAll("input[name=dest]").forEach(r=>r.addEventListener("change",setDest));
  hub={hero,sr,rg,x:innerWidth*.72,y:innerHeight*.45,w:0,h:0,inside:!FINE,t:0};
  hero.addEventListener("pointerenter",()=>{hub.inside=true;rg.classList.add("on");});
  hero.addEventListener("pointerleave",()=>{hub.inside=false;rg.classList.remove("on");});
  if(!FINE)rg.classList.add("on");
};

/* ---------- boucle d'animation globale ---------- */
let ringX=mouse.x,ringY=mouse.y;
(function loop(t){
  if(dot){dot.style.transform=`translate(${mouse.x}px,${mouse.y}px) translate(-50%,-50%)`;ringX=lerp(ringX,mouse.x,.18);ringY=lerp(ringY,mouse.y,.18);ring.style.transform=`translate(${ringX}px,${ringY}px) translate(-50%,-50%)`;}
  if(hub&&document.body.contains(hub.hero)){
    const r=hub.hero.getBoundingClientRect();
    let tx,ty;if(FINE&&hub.inside){tx=mouse.x-r.left;ty=mouse.y-r.top;}else{hub.t+=.006;tx=r.width*(.68+.12*Math.cos(hub.t));ty=r.height*(.45+.12*Math.sin(hub.t*1.3));}
    hub.x=lerp(hub.x,tx,.12);hub.y=lerp(hub.y,ty,.12);
    const speed=Math.min(60,Math.hypot(mouse.vx,mouse.vy));mouse.vx*=.85;mouse.vy*=.85;
    const show=hub.inside||!FINE,tw=show?150+speed*.9:0,th=show?205+speed*1.2:0;
    hub.w=lerp(hub.w,tw,.1);hub.h=lerp(hub.h,th,.1);
    hub.sr.style.setProperty("--mx",hub.x+"px");hub.sr.style.setProperty("--my",hub.y+"px");hub.sr.style.setProperty("--rw",hub.w+"px");hub.sr.style.setProperty("--rh",hub.h+"px");
    hub.sr.style.backgroundPosition=`${50-(hub.x/r.width-.5)*14}% ${50-(hub.y/r.height-.5)*14}%`;
    hub.rg.style.left=hub.x+"px";hub.rg.style.top=hub.y+"px";hub.rg.style.width=hub.w*2+32+"px";hub.rg.style.height=hub.h*2+32+"px";
  }
  requestAnimationFrame(loop);
})();

/* ---------- transitions entre étapes ---------- */
let busy=false;
const _go=go;
go=function(n){
  if(RM||busy||typeof DEMO!=="undefined"&&DEMO||n===S.step||window.__noWipe){window.__noWipe=false;_go(n);return;}
  busy=true;
  const w=document.createElement("div");w.className="flyby";w.setAttribute("aria-hidden","true");
  w.innerHTML=`<div class="trail"></div><div class="pl">${PLANE}</div>`;
  document.body.appendChild(w);
  setTimeout(()=>{_go(n);window.scrollTo(0,0);},500);
  setTimeout(()=>{w.remove();busy=false;},1450);
};

/* ===================== VOL RÉEL après le paiement ===================== */
takeoff=function(done){
  if(RM){window.__noWipe=true;done();return;}
  const d=D(),c=document.createElement("div");c.className="flightcab";c.setAttribute("role","status");
  const alt0=11280;
  c.innerHTML=`<div class="rig"><div class="wall"></div><div class="light"></div>
    <div class="win"><div class="bezel"></div><div class="well"></div>
      <div class="pane"><div class="ground" style="background-image:url(${SAT[S.dest]});background-position:${FOCUS[S.dest]}"></div>
        <div class="cl b" style="background-image:url(${CL_B})"></div><div class="cl a" style="background-image:url(${CL_A})"></div>
        <div class="cl near" style="background-image:url(${CL_B});background-size:500px"></div><div class="haze"></div><div class="glass"></div></div>
      <div class="blind"><i></i></div></div></div>
    <div class="topbar"><span><b>${d.flight}</b> · ${FROM().city} → ${d.city}</span><span>Paiement confirmé · ${eur(total())}</span></div>
    <div class="seatbelt"><span id="sb1">✈</span><span id="sb2">🚭</span></div>
    <div class="hudc"><div class="ok">✓ Paiement confirmé · bon vol${S.first?", "+S.first:""} !</div>
      <div class="where">Vous survolez <span>${d.city}</span> ${d.flag}</div>
      <div class="gauges"><div>Altitude<b id="cA">${alt0.toLocaleString("fr-FR")} m</b></div><div>Vitesse<b id="cV">842 km/h</b></div><div>Heure locale<b>${d.arr.slice(0,5)}</b></div></div></div>`;
  document.body.appendChild(c);document.body.style.overflow="hidden";
  const g=c.querySelector(".ground");let gs=1;
  const mv=e=>{const dx=(e.clientX/innerWidth-.5),dy=(e.clientY/innerHeight-.5);g.style.setProperty("--gx",(-dx*60)+"px");g.style.setProperty("--gy",(-dy*40)+"px");c.querySelector(".rig").style.transform=`translate(${dx*-14}px,${dy*-10}px)`;};
  addEventListener("pointermove",mv);
  const t0=performance.now();
  (function descent(t){if(!document.body.contains(c))return;const k=Math.min(1,(t-t0)/7200);gs=1+k*.55;g.style.setProperty("--gs",gs);
    const a=c.querySelector("#cA");if(a)a.textContent=Math.round(alt0-k*k*5200).toLocaleString("fr-FR")+" m";const v=c.querySelector("#cV");if(v)v.textContent=Math.round(842-k*190)+" km/h";
    requestAnimationFrame(descent);})(t0);
  setTimeout(()=>c.classList.add("open"),900);
  setTimeout(()=>{c.querySelector("#sb1").classList.add("lit");},3800);
  setTimeout(()=>{c.classList.add("zoom");},6300);
  setTimeout(()=>{c.classList.add("flash");window.__noWipe=true;done();},7350);
  setTimeout(()=>c.classList.add("out"),7700);
  setTimeout(()=>{removeEventListener("pointermove",mv);c.remove();document.body.style.overflow="";},8250);
};

render();
})();
