/* ===== Couche « futur » : météo vivante, globe 3D du trajet, avant-première immersive ===== */
(function(){
const RM=matchMedia("(prefers-reduced-motion: reduce)").matches;
const COORD={BVA:[49.454,2.112],CDG:[49.009,2.548],DUB:[53.421,-6.27],BCN:[41.297,2.078],LIS:[38.774,-9.134],HND:[35.549,139.78]};
const WX={dublin:"rain",barcelone:"sun",lisbonne:"clouds",tokyo:"clear"};
const PLANE_SVG='<svg viewBox="0 0 24 24" fill="currentColor"><path d="M21 16v-2l-8-5V3.5A1.5 1.5 0 0 0 11.5 2 1.5 1.5 0 0 0 10 3.5V9l-8 5v2l8-2.5V19l-2 1.5V22l3.5-1 3.5 1v-1.5L13 19v-5.5l8 2.5z"/></svg>';

/* ---------- géo ---------- */
const rad=d=>d*Math.PI/180,deg=r=>r*180/Math.PI;
function vec([la,lo]){la=rad(la);lo=rad(lo);return [Math.cos(la)*Math.cos(lo),Math.cos(la)*Math.sin(lo),Math.sin(la)];}
function slerp(a,b,t){const A=vec(a),B=vec(b),d=Math.acos(Math.min(1,A[0]*B[0]+A[1]*B[1]+A[2]*B[2]));if(d<1e-6)return a;const s=Math.sin(d),k1=Math.sin((1-t)*d)/s,k2=Math.sin(t*d)/s;const v=A.map((x,i)=>k1*x+k2*B[i]);return [deg(Math.asin(v[2])),deg(Math.atan2(v[1],v[0]))];}
function km(a,b){const A=vec(a),B=vec(b);return Math.round(6371*Math.acos(Math.min(1,A[0]*B[0]+A[1]*B[1]+A[2]*B[2])));}
function bearing(a,b){const [la1,lo1]=a.map(rad),[la2,lo2]=b.map(rad);const y=Math.sin(lo2-lo1)*Math.cos(la2),x=Math.cos(la1)*Math.sin(la2)-Math.sin(la1)*Math.cos(la2)*Math.cos(lo2-lo1);return (deg(Math.atan2(y,x))+360)%360;}
const route=()=>{const f=COORD[FROM().code],t=COORD[D().code];return {f,t,km:km(f,t)};};

/* ---------- météo vivante (canvas) ---------- */
function weather(host,type){
  host.querySelectorAll("canvas.wx").forEach(c=>{c._stop&&c._stop();c.remove();});
  const c=document.createElement("canvas");c.className="wx";host.appendChild(c);
  const x=c.getContext("2d");let W,H,P=[],raf;
  const size=()=>{const r=host.getBoundingClientRect();W=c.width=Math.max(1,r.width);H=c.height=Math.max(1,r.height);};size();
  const N={rain:170,sun:46,clouds:9,clear:120}[type]||0;
  const mk=()=>({rain:{x:Math.random()*W*1.2,y:Math.random()*H,l:12+Math.random()*18,v:9+Math.random()*7},
    sun:{x:Math.random()*W,y:Math.random()*H,r:1+Math.random()*2.5,v:.15+Math.random()*.35,a:Math.random()*6.28},
    clouds:{x:Math.random()*W,y:Math.random()*H*.6,r:140+Math.random()*220,v:.12+Math.random()*.25},
    clear:{x:Math.random()*W,y:Math.random()*H*.55,r:.5+Math.random()*1.6,a:Math.random()*6.28,s:.01+Math.random()*.03}})[type];
  for(let i=0;i<N;i++)P.push(mk());
  function frame(){
    x.clearRect(0,0,W,H);
    if(type==="sun"){const g=x.createRadialGradient(W*.85,H*.05,0,W*.85,H*.05,W*.55);g.addColorStop(0,"rgba(255,214,120,.35)");g.addColorStop(1,"rgba(255,214,120,0)");x.fillStyle=g;x.fillRect(0,0,W,H);}
    for(const p of P){
      if(type==="rain"){x.strokeStyle="rgba(200,220,255,.35)";x.lineWidth=1.2;x.beginPath();x.moveTo(p.x,p.y);x.lineTo(p.x-p.l*.35,p.y+p.l);x.stroke();p.x-=p.v*.35;p.y+=p.v;if(p.y>H){p.y=-20;p.x=Math.random()*W*1.2;}}
      if(type==="sun"){p.a+=.01;p.y-=p.v;p.x+=Math.sin(p.a)*.3;x.fillStyle=`rgba(255,226,150,${.35+.3*Math.sin(p.a*2)})`;x.beginPath();x.arc(p.x,p.y,p.r,0,7);x.fill();if(p.y<-5){p.y=H+5;p.x=Math.random()*W;}}
      if(type==="clouds"){const g=x.createRadialGradient(p.x,p.y,0,p.x,p.y,p.r);g.addColorStop(0,"rgba(255,255,255,.18)");g.addColorStop(1,"rgba(255,255,255,0)");x.fillStyle=g;x.fillRect(p.x-p.r,p.y-p.r,p.r*2,p.r*2);p.x+=p.v;if(p.x-p.r>W)p.x=-p.r;}
      if(type==="clear"){p.a+=p.s;x.fillStyle=`rgba(255,255,255,${.25+.55*Math.abs(Math.sin(p.a))})`;x.beginPath();x.arc(p.x,p.y,p.r,0,7);x.fill();}
    }
    if(!RM)raf=requestAnimationFrame(frame);
  }
  frame();
  const ro=new ResizeObserver(size);ro.observe(host);
  c._stop=()=>{cancelAnimationFrame(raf);ro.disconnect();};
  return c;
}

/* ---------- ambiance : Ken Burns + parallaxe + météo ---------- */
const scene=document.getElementById("scene");
const kb=document.createElement("div");kb.className="kb";scene.appendChild(kb);
let wxType=null;
const _rb=renderBanner;
renderBanner=function(){_rb();
  if(S.step>1){const t=WX[S.dest];if(t!==wxType||!scene.querySelector("canvas.wx")){wxType=t;weather(scene,t);}}
};
const _s1=step1;
step1=function(){_s1();const h=document.getElementById("hero");weather(h,WX[S.dest]);
  document.querySelectorAll("input[name=dest]").forEach(r=>r.addEventListener("change",()=>weather(h,WX[S.dest])));};
if(!RM)addEventListener("mousemove",e=>{const dx=(e.clientX/innerWidth-.5)*-18,dy=(e.clientY/innerHeight-.5)*-12;scene.style.setProperty("--px",dx+"px");scene.style.setProperty("--py",dy+"px");});

/* ---------- globe 3D du trajet ---------- */
let globe=null,gRaf=null;
function makeGlobe(el,{h,interactive=true,speed=6000,onProgress,zoom=1}={}){
  const {f,t,km:dist}=route();
  const mid=slerp(f,t,.5);
  const plane={lat:f[0],lng:f[1],t:0};
  const g=Globe()(el).width(el.clientWidth).height(h||el.clientHeight)
    .backgroundColor("rgba(0,0,0,0)").globeImageUrl("img/earth-night.jpg")
    .atmosphereColor("#3E6FC4").atmosphereAltitude(.22)
    .arcsData([{startLat:f[0],startLng:f[1],endLat:t[0],endLng:t[1]}])
    .arcColor(()=>["rgba(241,201,51,.25)","#F1C933","#FFFFFF"]).arcStroke(.9)
    .arcDashLength(.5).arcDashGap(.15).arcDashAnimateTime(2400).arcAltitudeAutoScale(.45)
    .pointsData([{lat:f[0],lng:f[1]},{lat:t[0],lng:t[1]}]).pointColor(()=>"#F1C933").pointAltitude(.012).pointRadius(.45)
    .ringsData([{lat:t[0],lng:t[1]}]).ringColor(()=>a=>`rgba(241,201,51,${1-a})`).ringMaxRadius(4).ringPropagationSpeed(2).ringRepeatPeriod(1200)
    .htmlElementsData([{lat:f[0],lng:f[1],kind:"label",txt:FROM().code},{lat:t[0],lng:t[1],kind:"label",txt:D().code+" "+D().flag},plane])
    .htmlElement(d=>{const e=document.createElement("div");if(d===plane){e.innerHTML=`<div class="gplane">${PLANE_SVG}</div>`;d.el=e.firstChild;}else{e.className="glabel";e.textContent=d.txt;}return e;})
    .htmlAltitude(d=>d===plane?.08*Math.sin(Math.PI*plane.t)+.01:.02);
  g.pointOfView({lat:mid[0],lng:mid[1],altitude:Math.min(2.6,zoom*Math.max(.28,dist/2500))},0);
  const ctr=g.controls();ctr.enableZoom=false;ctr.autoRotate=false;if(!interactive){ctr.enabled=false;}
  const t0=performance.now();
  (function loop(now){
    const k=((now-t0)%speed)/speed;plane.t=k;
    const p=slerp(f,t,k),q=slerp(f,t,Math.min(1,k+.01));plane.lat=p[0];plane.lng=p[1];
    if(plane.el)plane.el.style.transform=`rotate(${bearing(p,q)}deg)`;
    g.htmlElementsData(g.htmlElementsData());
    onProgress&&onProgress(k);
    el._raf=requestAnimationFrame(loop);
  })(t0);
  el._globe=g;return g;
}
function killGlobe(el){if(!el)return;cancelAnimationFrame(el._raf);try{el._globe&&el._globe._destructor&&el._globe._destructor();}catch(e){}el.innerHTML="";}

const _s2=step2;
step2=function(){_s2();
  const fc=document.querySelector(".flight");if(!fc)return;
  const {km:dist}=route();const d=D();
  const card=document.createElement("div");card.className="card globe-card fade";
  card.innerHTML=`<h3>Votre trajet, en direct <span class="live">EN APERÇU</span></h3>
    <div id="globe" aria-label="Globe 3D montrant le trajet ${FROM().city} → ${d.city}"></div>
    <div class="gstats"><div>Distance<b>${dist.toLocaleString("fr-FR")} km</b></div><div>Durée<b>${d.dur}</b></div><div>Altitude de croisière<b>11 000 m</b></div><div>Décalage horaire<b>${d.offset?(d.offset>0?"+":"−")+Math.abs(d.offset)+" h":"aucun"}</b></div></div>`;
  fc.closest(".card").after(card);
  const el=card.querySelector("#globe");
  setTimeout(()=>{if(!document.body.contains(el))return;killGlobe(globe);globe=el;makeGlobe(el,{h:340,speed:Math.min(9000,3500+dist*1.2)});},750);
};
const _go=go;go=function(n){killGlobe(globe);globe=null;_go(n);};

/* ---------- avant-première immersive ---------- */
function depDate(){const d=D(),day=+DAYS[S.day].split(" ")[1],[hh,mm]=d.dep.split(":").map(Number);return new Date(2026,11,day,hh,mm);}
const arrH=()=>{const [h,m]=D().arr.match(/(\d\d):(\d\d)/).slice(1).map(Number);return h+m/60;};
function countUp(el,to,ms,fmt=v=>Math.round(v)){const t0=performance.now();(function f(t){const k=Math.min(1,(t-t0)/ms),e=1-Math.pow(1-k,3);el.textContent=fmt(to*e);if(k<1&&document.body.contains(el))requestAnimationFrame(f);})(t0);}

function scenes(){
  const d=D(),name=S.first||"",days=Math.max(0,Math.floor((depDate()-Date.now())/864e5)),dist=route().km;
  return [
  {dur:6500,html:`<div class="bg" style="background-image:url(${d.img});filter:blur(14px) brightness(.45)"></div>
     <div class="center"><div class="kicker up">Votre voyage commence maintenant</div>
     <div class="cd-big up" style="animation-delay:.2s"><span id="cdN">0</span></div>
     <h2 class="up" style="animation-delay:.5s">jours avant ${d.city} ${d.flag}</h2>
     <p class="lead up" style="animation-delay:.8s">${name?name+", d":"D"}ans ${days} jours, vous décollez à ${d.dep} de ${FROM().city}.</p>
     <div class="cd-live up" style="animation-delay:1.1s"><div><b id="cdD">--</b><span>jours</span></div><div><b id="cdH">--</b><span>heures</span></div><div><b id="cdM">--</b><span>min</span></div><div><b id="cdS">--</b><span>sec</span></div></div></div>`,
   go(st){countUp(st.querySelector("#cdN"),days,1600);const tick=()=>{let s=Math.max(0,(depDate()-Date.now())/1000);const p=[86400,3600,60,1].map(u=>{const v=Math.floor(s/u);s-=v*u;return v;});["cdD","cdH","cdM","cdS"].forEach((id,i)=>{const e=st.querySelector("#"+id);if(e)e.textContent=String(p[i]).padStart(2,"0");});};tick();const iv=setInterval(tick,1000);return()=>clearInterval(iv);}},
  {dur:6500,html:`<div class="shade" style="background:radial-gradient(ellipse at 50% 120%,#173B8C 0%,#020817 65%)"></div><div class="runway"></div>
     <div class="center" style="justify-content:flex-start;padding-top:12vh"><div class="kicker up">Jour J · ${DAYS[S.day]} · ${d.dep}</div>
     <h2 class="up" style="animation-delay:.2s">Embarquement à ${FROM().city}</h2>
     <div class="mini-pass" style="margin-top:22px"><div class="l"><div style="font-size:12px;color:#5F6472">Carte d'embarquement · ${d.flight}</div>
       <div class="codes2"><span>${FROM().code}</span><span style="font-size:22px">✈</span><span>${d.code}</span></div>
       <div style="font-size:13px;color:#5F6472">Passager <b style="color:#1A1A2E">${(S.first+" "+S.last).trim()||"—"}</b> · Siège <b style="color:#1A1A2E">${S.seatChoice==="pick"&&S.seat?S.seat:"attribué"}</b></div></div>
       <div class="r"><div style="width:80px;height:80px;background:#fff;border-radius:8px;display:grid;place-items:center;color:#073590;font-weight:800">QR</div></div><div class="scan"></div></div>
     <div class="ok-chip">✓ Carte validée · porte B12 · bon embarquement</div></div>`},
  {dur:9000,html:`<div id="apGlobe"></div><div class="flight-title"><div class="kicker up">En vol · ${d.flight}</div><h2 class="up" style="animation-delay:.2s;font-size:clamp(26px,3.4vw,44px)">${FROM().city} → ${d.city}</h2></div>
     <div class="hud"><div><span>Altitude</span><b><span id="hA">0</span><small>m</small></b></div><div><span>Vitesse</span><b><span id="hV">0</span><small>km/h</small></b></div>
     <div><span>Distance restante</span><b><span id="hD">${dist}</span><small>km</small></b></div><div><span>Heure à ${d.city}</span><b id="hT">--:--</b></div></div>
     <div class="porthole"><div class="sky"></div><div class="cl2" style="top:30%"></div><div class="cl2" style="top:62%;animation-delay:-1.7s"></div></div>`,
   go(st){const el=st.querySelector("#apGlobe");const [dh,dm]=d.dep.split(":").map(Number);const depLocal=dh*60+dm+d.offset*60;const durMin=(()=>{const m=d.dur.match(/(\d+) h (\d+)?/);return (+m[1])*60+(+(m[2]||0));})();
     requestAnimationFrame(()=>makeGlobe(el,{h:innerHeight,interactive:false,speed:8600,zoom:2,onProgress:k=>{
       const climb=Math.min(1,k/.18),desc=Math.min(1,(1-k)/.15),f=Math.min(climb,desc);
       const A=st.querySelector("#hA");if(!A)return;A.textContent=Math.round(11000*f).toLocaleString("fr-FR");
       st.querySelector("#hV").textContent=Math.round(250+590*f);st.querySelector("#hD").textContent=Math.round(dist*(1-k)).toLocaleString("fr-FR");
       const m=(depLocal+durMin*k+1440)%1440;st.querySelector("#hT").textContent=String(Math.floor(m/60)).padStart(2,"0")+":"+String(Math.floor(m%60)).padStart(2,"0");}}));
     return()=>killGlobe(el);}},
  {dur:7500,html:(()=>{const h=arrH(),night=h<7||h>=18,dawn=h>=7&&h<10;
     const tint=night?"linear-gradient(180deg,rgba(2,8,23,.55),rgba(7,30,80,.75))":dawn?"linear-gradient(180deg,rgba(255,160,80,.35),rgba(7,30,80,.55))":"linear-gradient(180deg,rgba(255,255,255,.05),rgba(7,30,80,.55))";
     return `<div class="bg" style="background-image:url(${d.img})"></div><div class="shade" style="background:${tint}"></div><div class="shade" id="apWx"></div>
     <div class="center"><div class="kicker up">Atterrissage · ${d.arr.replace(" (+1)"," le lendemain")} heure locale</div>
     <div class="typed" id="tp"></div><p class="lead up" style="animation-delay:2.2s">${d.helloFr}${name?", "+name:""} !</p>
     <div class="arr-chips up" style="animation-delay:2.6s"><span>🕒 ${d.arr.slice(0,5)} à ${d.city}</span><span>${{rain:"🌧",sun:"☀️",clouds:"⛅",clear:"✨"}[WX[S.dest]]} ${d.weather}</span><span>💬 ${d.phrase}</span></div></div>`;})(),
   go(st){weather(st.querySelector("#apWx"),WX[S.dest]);const tp=st.querySelector("#tp"),txt=d.hello.split(" · ")[0];let i=0;tp.innerHTML='<span class="caret"></span>';
     const iv=setInterval(()=>{i++;tp.innerHTML=txt.slice(0,i)+'<span class="caret"></span>';if(i>=txt.length)clearInterval(iv);},70);return()=>clearInterval(iv);}},
  {dur:0,html:`<div class="bg" style="background-image:url(${d.img});filter:blur(10px) brightness(.4)"></div>
     <div class="center"><div class="kicker up">Votre premier soir à ${d.city}</div><h2 class="up" style="animation-delay:.2s">Tout est prêt${name?", "+name:""}.</h2>
     <div class="tips">${d.guide.there.slice(0,3).map((x,i)=>`<div style="animation-delay:${.5+i*.35}s"><b>${["💬","🔌","✨"][i]}</b>${x}</div>`).join("")}</div>
     <div class="ap-end"><button id="apRe">↺ Revoir</button><button class="y" id="apClose">Retour à ma réservation</button></div></div>`,
   go(st){st.querySelector("#apRe").onclick=()=>show(0);st.querySelector("#apClose").onclick=close;}}
  ];
}
let AP=null,cur=0,timer=null,cleanup=null,paused=false,startT=0,remain=0;
function open(){
  AP=document.createElement("div");AP.id="ap";AP.setAttribute("role","dialog");AP.setAttribute("aria-label","Avant-première de votre voyage");
  const sc=scenes();AP._sc=sc;
  AP.innerHTML=`<div class="bars">${sc.map(()=>"<i><b></b></i>").join("")}</div>
   <div class="ctrl"><button id="apP" aria-label="Pause">❚❚</button><button id="apX" aria-label="Fermer">✕</button></div>
   <div class="nav prev" aria-hidden="true"></div><div class="nav next" aria-hidden="true"></div><div class="stage"></div>`;
  document.body.appendChild(AP);document.body.style.overflow="hidden";
  AP.querySelector("#apX").onclick=close;AP.querySelector("#apP").onclick=togglePause;
  AP.querySelector(".nav.prev").onclick=()=>show(Math.max(0,cur-1));AP.querySelector(".nav.next").onclick=()=>show(Math.min(sc.length-1,cur+1));
  addEventListener("keydown",keys);show(0);
}
function keys(e){if(!AP)return;if(e.key==="Escape")close();if(e.key==="ArrowRight")show(Math.min(AP._sc.length-1,cur+1));if(e.key==="ArrowLeft")show(Math.max(0,cur-1));if(e.key===" "){e.preventDefault();togglePause();}}
function show(i){
  clearTimeout(timer);cleanup&&cleanup();cleanup=null;cur=i;paused=false;AP.querySelector("#apP").textContent="❚❚";
  const sc=AP._sc[i],st=AP.querySelector(".stage");
  st.innerHTML=`<div class="scene">${sc.html}</div>`;const s=st.firstChild;
  cleanup=sc.go?sc.go(s)||null:null;
  AP.querySelectorAll(".bars b").forEach((b,j)=>{b.style.transition="none";b.style.width=j<i?"100%":"0";});
  if(sc.dur){const b=AP.querySelectorAll(".bars b")[i];requestAnimationFrame(()=>{b.style.transition=`width ${sc.dur}ms linear`;b.style.width="100%";});
    startT=performance.now();remain=sc.dur;timer=setTimeout(()=>show(i+1),sc.dur);}
  else AP.querySelectorAll(".bars b")[i].style.width="100%";
}
function togglePause(){const sc=AP._sc[cur];if(!sc.dur)return;const b=AP.querySelectorAll(".bars b")[cur];
  if(!paused){paused=true;clearTimeout(timer);remain-=performance.now()-startT;const w=getComputedStyle(b).width;b.style.transition="none";b.style.width=w;AP.querySelector(".stage").style.animationPlayState="paused";AP.querySelectorAll(".stage *").forEach(e=>e.style.animationPlayState="paused");AP.querySelector("#apP").textContent="▶";}
  else{paused=false;startT=performance.now();b.style.transition=`width ${remain}ms linear`;b.style.width="100%";AP.querySelectorAll(".stage *").forEach(e=>e.style.animationPlayState="");timer=setTimeout(()=>show(cur+1),remain);AP.querySelector("#apP").textContent="❚❚";}}
function close(){if(!AP)return;clearTimeout(timer);cleanup&&cleanup();cleanup=null;removeEventListener("keydown",keys);const a=AP;AP=null;a.classList.add("out");document.body.style.overflow="";setTimeout(()=>a.remove(),450);}
window.avantPremiere=open;

/* ---------- ajout de la carte d'embarquement à Wallet (démo) ---------- */
function walletFx(name,btn){
  const d=D(),seat=S.seatChoice==="pick"&&S.seat?S.seat:"À l'enreg.";
  const done=()=>{btn.classList.add("added");btn.innerHTML=`<span class="ck">✓</span><span><small>Ajoutée à</small>${name}</span>`;toast(`<span class="ok">✓</span> Carte d'embarquement ajoutée à ${name} (démo)`);};
  if(RM){done();return;}
  const src=document.querySelector(".pass").getBoundingClientRect();
  const fx=document.createElement("div");fx.className="wfx";
  fx.innerHTML=`<div class="wphone"><div class="wtop"><b>Wallet</b><span>+</span></div>
     <div class="wstack"><i style="background:#2B2B2B"></i><i style="background:#3A6EA5"></i></div>
     <div class="wdone">✓ Ajoutée à ${name}</div></div>
   <div class="wcard"><div class="wc1"><b>RYANAIR</b><span>${d.flight}</span></div>
     <div class="wc2"><div><small>${FROM().city}</small><b>${FROM().code}</b></div><span>✈</span><div style="text-align:right"><small>${d.city}</small><b>${d.code}</b></div></div>
     <div class="wc3"><div><small>Passager</small>${(S.first+" "+S.last).trim()||"—"}</div><div><small>Départ</small>${d.dep}</div><div><small>Siège</small>${seat}</div><i></i></div></div>`;
  document.body.appendChild(fx);
  const card=fx.querySelector(".wcard"),ph=fx.querySelector(".wphone");
  requestAnimationFrame(()=>{
    const pr=ph.getBoundingClientRect(),cw=card.offsetWidth,chh=card.offsetHeight;
    const sx=src.left+src.width/2-cw/2,sy=src.top+src.height/2-chh/2,sc=src.width/cw;
    const tx=innerWidth/2-cw/2,ty=innerHeight-360+92;
    card.animate([{transform:`translate(${sx}px,${sy}px) scale(${sc})`,opacity:.0},{transform:`translate(${sx}px,${sy}px) scale(${sc})`,opacity:1,offset:.12},
      {transform:`translate(${(sx+tx)/2}px,${Math.min(sy,ty)-80}px) scale(.9) rotate(-6deg)`,opacity:1,offset:.55},
      {transform:`translate(${tx}px,${ty}px) scale(.86) rotate(0deg)`,opacity:1}],{duration:1300,easing:"cubic-bezier(.5,0,.2,1)",fill:"forwards"});
    setTimeout(()=>fx.classList.add("in"),1250);
    setTimeout(()=>{fx.classList.add("out");done();},2700);
    setTimeout(()=>fx.remove(),3200);
  });
}


const _s6=step6;
step6=function(){_s6();
  const anchor=document.querySelector(".pass");if(!anchor)return;
  const b=document.createElement("button");b.className="ap-cta fade";
  b.innerHTML=`<span class="play" aria-hidden="true"><svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor"><path d="M8 5v14l11-7z"/></svg></span><span><b>Vivez votre voyage en avant-première</b><span>Compte à rebours, embarquement, vol en 3D et arrivée à ${D().city} · 40 secondes</span></span>`;
  b.onclick=open;anchor.before(b);
  const w=document.createElement("a");w.className="wdg-link fade";w.target="_blank";w.rel="noopener";
  w.href=`widget.html?dest=${S.dest}&name=${encodeURIComponent(S.first||"")}&seat=${S.seatChoice==="pick"&&S.seat?S.seat:""}`;
  w.innerHTML=`<span aria-hidden="true">📱</span><span><b>Ajoutez le décompte à votre écran d'accueil</b><span>Un widget qui suit votre voyage : décompte, enregistrement, porte, vol, arrivée</span></span><span aria-hidden="true">→</span>`;
  anchor.before(w);
  const wl=document.createElement("div");wl.className="wallet-row fade";
  const WI='<svg viewBox="0 0 24 24" width="22" height="22" fill="none" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="3" fill="currentColor" opacity=".25"/><rect x="3" y="8" width="18" height="11" rx="3" fill="currentColor"/><circle cx="16.5" cy="13.5" r="1.6" fill="#073590"/></svg>';
  wl.innerHTML=`<button class="wbtn dark" data-w="Apple Wallet">${WI}<span><small>Ajouter à</small>Apple Wallet</span></button>
    <button class="wbtn light" data-w="Google Wallet">${WI}<span><small>Ajouter à</small>Google Wallet</span></button>
    <span class="wnote">Votre carte d'embarquement reste disponible hors ligne, sur l'écran verrouillé, même sans ouvrir l'app.</span>`;
  anchor.after(wl);
  wl.querySelectorAll(".wbtn").forEach(btn=>btn.onclick=()=>walletFx(btn.dataset.w,btn));
};

render();
})();
