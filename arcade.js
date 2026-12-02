
import {games,createMini,updateMini,inputMini} from "./mini-rules.js?v=4";
import {drawMini} from "./mini-renderer.js?v=4";
export function mountArcade({shell,images,sound,onExit,onCart,settings}){
 const root=document.createElement("section");root.id="arcade";root.hidden=true;root.setAttribute("aria-label","Bellwald Bergspiele");shell.appendChild(root);
 let mode="library",selected=games[0],level=1,state=null,last=0,filter="Alle",pointer=null,actionPointer=null,counter=0,frame=0;
 let records={};try{const v=JSON.parse(localStorage.getItem("bellwald-minis-v1")||"{}");if(v&&typeof v==="object")records=v;}catch{}
 const best=id=>Number.isFinite(records[id]?.best)?records[id].best:0;
 const won=id=>Boolean(records[id]?.won);
 const button=(label,action,cls="mini-primary")=>'<button class="'+cls+'" data-do="'+action+'">'+label+'</button>';
 const header=(title,subtitle,action="library")=>'<header class="mini-header">'+button(action==="exit"?"MENÜ":"AUSWAHL",action,"mini-small")+'<div><small>'+subtitle+'</small><strong>'+title+'</strong></div>'+button("TON", "sound","mini-small mini-sound")+'</header>';
 const cards=()=>games.filter(g=>filter==="Alle"||g.category===filter);
 function syncSound(){root.querySelectorAll(".mini-sound").forEach(b=>{b.textContent=sound.enabled?"TON AN":"TON AUS";b.setAttribute("aria-pressed",String(sound.enabled));});}
 function library(){
  mode="library";state=null;pointer=null;
  root.innerHTML=header("DEIN BERG. DEINE SPIELE.","BELLWALD / 16 ABENTEUER","exit")+
  '<div class="mini-library"><div class="mini-overview"><div><b>'+games.filter(g=>won(g.id)).length+' / 15</b><span>Neue Herausforderungen geschafft</span></div>'+button("ZUFALLSSPIEL","random","mini-small")+'</div>'+
  '<div class="mini-filters" role="group" aria-label="Spielkategorien">'+["Alle","Action","Geschick","Köpfchen","Reaktion"].map(f=>'<button data-filter="'+f+'" aria-pressed="'+(f===filter)+'">'+f+'</button>').join("")+'</div>'+
  (filter==="Alle"?'<button class="mini-cart" data-game="cart"><div><small>DAS ORIGINAL</small><h2>Cart Clash</h2><p>Die Mountaincart-Abfahrt durch Bellwald</p></div><span>FAHREN</span></button>':'')+
  '<div class="mini-grid">'+cards().map(g=>'<button class="mini-card" data-game="'+g.id+'"><canvas width="360" height="420" data-preview="'+g.id+'" aria-hidden="true"></canvas><div><small>'+g.tag+'</small><h3>'+g.name+'</h3><p>'+(won(g.id)?"GESCHAFFT · ":"")+ (best(g.id)?"Bestleistung "+best(g.id):"Jetzt entdecken")+'</p></div></button>').join("")+'</div><p class="mini-note">Alle Spiele frei spielbar. Rekorde bleiben auf diesem Gerät.</p></div>';
  root.querySelectorAll("[data-preview]").forEach(cv=>{const preview=createMini(cv.dataset.preview,level,9271);if(["jump","slalom","flight"].includes(preview.id))for(let i=0;i<110;i++)updateMini(preview,1/60);drawMini(cv.getContext("2d"),preview,images);});syncSound();
 }
 function brief(id){
  selected=games.find(g=>g.id===id)||games[0];mode="brief";pointer=null;state=createMini(selected.id,level,9271);
  root.innerHTML=header(selected.name,selected.tag)+
  '<div class="mini-brief"><canvas class="mini-preview-large" width="360" height="420" aria-hidden="true"></canvas><div class="mini-brief-copy"><span class="mini-kicker">'+selected.category+' / '+Math.round(state.limit)+' SEKUNDEN</span><h2>'+selected.name+'</h2><p>'+selected.rule+'</p>'+
  '<div class="mini-levels" role="group" aria-label="Schwierigkeit">'+["Entspannt","Sportlich","Profi"].map((n,i)=>'<button data-level="'+i+'" aria-pressed="'+(level===i)+'">'+n+'</button>').join("")+'</div>'+button("SPIEL STARTEN","start")+'</div></div>';
  drawMini(root.querySelector("canvas").getContext("2d"),state,images);syncSound();
 }
 function start(){
  state=createMini(selected.id,level,(Date.now()+counter++)>>>0);mode="playing";pointer=null;actionPointer=null;last=performance.now();
  root.innerHTML=header(selected.name,selected.tag)+
  '<div class="mini-hud"><div><small>ZEIT</small><b id="mini-time"></b></div><div><small>ZIEL</small><b id="mini-score"></b></div><div><small>VERSUCHE</small><b id="mini-lives"></b></div>'+button("PAUSE","pause","mini-small")+'</div>'+
  '<div class="mini-stage"><canvas id="mini-board" aria-label="'+selected.name+' Spielfläche"></canvas></div>'+
  '<div class="mini-footer"><p>'+selected.hint+'</p>'+(selected.action?button(selected.action,"action"):'')+'<small>Computer: klicken und ziehen'+(selected.action?" · Leertaste":"")+'</small></div>';
  const canvas=root.querySelector("#mini-board");
  canvas.addEventListener("pointerdown",e=>{if(mode!=="playing"||pointer!==null||e.button>0)return;e.preventDefault();pointer=e.pointerId;canvas.setPointerCapture(pointer);const p=coords(e,canvas);act("down",...p);});
  canvas.addEventListener("pointermove",e=>{if(e.pointerId!==pointer)return;e.preventDefault();act("move",...coords(e,canvas));});
  canvas.addEventListener("pointerup",e=>{if(e.pointerId!==pointer)return;act("up",...coords(e,canvas));pointer=null;});
  const cancel=()=>{if(pointer!==null){act("cancel");pointer=null;}};
  canvas.addEventListener("pointercancel",cancel);canvas.addEventListener("lostpointercapture",cancel);canvas.addEventListener("contextmenu",e=>e.preventDefault());
  for(const n of ["touchstart","touchmove"])canvas.addEventListener(n,e=>{if(e.cancelable)e.preventDefault();},{passive:false});
  const action=root.querySelector('[data-do="action"]');
  if(action){action.addEventListener("pointerdown",e=>{e.preventDefault();actionPointer=e.pointerId;action.setPointerCapture(e.pointerId);act("action");});action.addEventListener("pointerup",()=>{actionPointer=null;act("up");});action.addEventListener("pointercancel",()=>{actionPointer=null;act("cancel");});}
  const pb=root.querySelector('[data-do="pause"]');let tap=null;
  pb.addEventListener("pointerdown",e=>{tap={x:e.clientX,y:e.clientY,valid:true};pb.setPointerCapture(e.pointerId);});
  pb.addEventListener("pointercancel",()=>{tap=null;});
  pb.addEventListener("pointermove",e=>{if(tap&&Math.hypot(e.clientX-tap.x,e.clientY-tap.y)>10)tap.valid=false;});
  pb.addEventListener("click",e=>{if(e.detail&&(!tap||!tap.valid)){e.stopImmediatePropagation();}tap=null;});
  draw();hud();syncSound();sound.init();
 }
 function coords(e,cv){const r=cv.getBoundingClientRect(),scale=Math.min(r.width/360,r.height/420);return[(e.clientX-r.left-(r.width-360*scale)/2)/scale,(e.clientY-r.top-(r.height-420*scale)/2)/scale];}
 function act(type,x=180,y=210){if(mode!=="playing")return;const ev=state.events;inputMini(state,type,x,y);if(ev!==state.events)sound.fx(state.good?"coin":"hit");if(state.phase!=="playing")finish();else{hud();draw();}}
 function hud(){if(mode!=="playing")return;root.querySelector("#mini-time").textContent=Math.ceil(state.time)+" s";root.querySelector("#mini-score").textContent=Math.floor(state.score)+" / "+state.goal;root.querySelector("#mini-lives").textContent=state.hearts+" / 3";}
 function draw(){const cv=root.querySelector("#mini-board");if(!cv||!state)return;const r=cv.getBoundingClientRect(),d=Math.min(devicePixelRatio||1,1.6);if(cv.width!==Math.round(r.width*d)||cv.height!==Math.round(r.height*d)){cv.width=Math.round(r.width*d);cv.height=Math.round(r.height*d);}
  const c=cv.getContext("2d"),scale=Math.min(cv.width/360,cv.height/420);c.setTransform(1,0,0,1,0,0);c.fillStyle="#102b24";c.fillRect(0,0,cv.width,cv.height);c.setTransform(scale,0,0,scale,(cv.width-360*scale)/2,(cv.height-420*scale)/2);drawMini(c,state,images);
 }
 function pause(){if(mode!=="playing")return;inputMini(state,"cancel");pointer=null;mode="paused";const div=document.createElement("div");div.className="mini-modal";div.innerHTML='<div><span class="mini-kicker">PAUSE</span><h2>Dein Berg wartet.</h2><p>Zeit und Spiel bleiben stehen.</p>'+button("WEITERSPIELEN","resume")+button("NEU STARTEN","start","mini-secondary")+button("SPIELAUSWAHL","library","mini-secondary")+'</div>';root.appendChild(div);}
 function finish(){
  if(mode!=="playing")return;mode="result";pointer=null;const success=state.phase==="won",value=Math.round(success?1000+state.time*20+state.hearts*50:600*state.score/state.goal),old=records[state.id]||{};
  records[state.id]={best:Math.max(best(state.id),value),won:Boolean(old.won)||success,level:Math.max(Number(old.level)||0,success?level+1:0)};
  let saved=true;try{localStorage.setItem("bellwald-minis-v1",JSON.stringify(records));}catch{saved=false;}
  sound.fx(success?"finish":"hit");
  root.innerHTML=header(selected.name,success?"GESCHAFFT":"NOCH EIN VERSUCH")+
  '<div class="mini-result"><span class="mini-kicker">'+(success?["BRONZE","SILBER","GOLD"][level]:"WEITER ÜBEN")+'</span><h2>'+(success?"Gipfel geschafft.":"Der nächste Versuch zählt.")+'</h2><div class="mini-big">'+value+'</div><p>Punkte · '+Math.floor(state.score)+' / '+state.goal+' Ziel erreicht</p><p class="mini-note">'+(saved?"Deine Bestleistung: "+best(state.id):"Rekord konnte hier nicht gespeichert werden.")+'</p>'+button("NOCH EINMAL","start")+button("NÄCHSTES SPIEL","next","mini-secondary")+button("SPIELAUSWAHL","library","mini-secondary")+'</div>';syncSound();
 }
 root.addEventListener("click",e=>{
  const el=e.target.closest("button");if(!el)return;
  if(el.dataset.game){if(el.dataset.game==="cart"){root.hidden=true;mode="library";state=null;onCart();}else brief(el.dataset.game);return;}
  if(el.dataset.filter){filter=el.dataset.filter;library();return;}
  if(el.dataset.level!==undefined){level=Number(el.dataset.level);brief(selected.id);return;}
  const cmd=el.dataset.do;
  if(cmd==="exit"){root.hidden=true;mode="library";state=null;onExit();}
  if(cmd==="library")library();
  if(cmd==="random")brief(games[Math.floor(Math.random()*games.length)].id);
  if(cmd==="start")start();
  if(cmd==="next")brief(games[(games.indexOf(selected)+1)%games.length].id);
  if(cmd==="pause")pause();
  if(cmd==="resume"){root.querySelector(".mini-modal")?.remove();mode="playing";last=performance.now();}
  if(cmd==="sound"){sound.enabled=!sound.enabled;settings().sound=sound.enabled;try{const p=JSON.parse(localStorage.getItem("bellwald-cart-v1")||"{}");p.settings={...p.settings,sound:sound.enabled};localStorage.setItem("bellwald-cart-v1",JSON.stringify(p));}catch{}syncSound();}
  if(cmd==="action"&&e.detail===0)act("action");
 });
 window.addEventListener("keydown",e=>{
  if(root.hidden||!["Space","Escape","KeyP","ArrowLeft","ArrowRight"].includes(e.code))return;e.preventDefault();e.stopImmediatePropagation();if(e.repeat)return;
  if(e.code==="Escape"||e.code==="KeyP"){if(mode==="playing")pause();else if(mode==="paused")root.querySelector('[data-do="resume"]').click();return;}
  if(mode!=="playing")return;
  if(e.code==="Space"&&selected.action)act("action");
  if(e.code.startsWith("Arrow")){const d=e.code==="ArrowLeft"?-1:1;if(state.id==="balance")act("move",180+d*100);if(state.id==="slalom")act("move",state.x+d*30);if(state.id==="tune")act("move",40+(state.p+d*.035)*280);}
 });
 window.addEventListener("keyup",e=>{if(!root.hidden&&mode==="playing"){if(e.code==="Space")act("up");if(state.id==="balance"&&e.code.startsWith("Arrow"))act("move",180);}});
 window.addEventListener("blur",()=>{if(!root.hidden&&pointer===null&&actionPointer===null)act("cancel");});
 document.addEventListener("visibilitychange",()=>{if(document.hidden&&!root.hidden)pause();});window.addEventListener("pagehide",()=>{if(!root.hidden)pause();});
 function loop(t){const dt=Math.min(.04,(t-(last||t))/1000);last=t;if(!root.hidden&&mode==="playing"){const ev=state.events;updateMini(state,dt);if(state.events!==ev)sound.fx(state.good?"coin":"hit");if(state.phase!=="playing")finish();else{draw();if(frame++%3===0)hud();}}requestAnimationFrame(loop);}
 requestAnimationFrame(loop);
 if(new URLSearchParams(location.search).has("debug"))window.__mini={games,open:()=>{root.hidden=false;library();},choose:brief,start,pause,get mode(){return mode;},get state(){return state;},input:act,get records(){return records;}};
 return {open(){root.hidden=false;library();},refresh(){if(!root.hidden&&mode==="library")library();},get playing(){return !root.hidden&&mode==="playing";}};
}

