import {RaceRenderer} from "./renderer.js?v=3";
import {setup,applyAction,isGameOver} from "./rules.js?v=2";
import {Sound} from "./audio.js";
const $=id=>document.getElementById(id),shell=$("shell"),canvas=$("race"),ctx=canvas.getContext("2d",{alpha:false});
const sound=new Sound(),player="local";
const qa=new URLSearchParams(location.search).get("qa")==="1",profileKey=(qa?"qa:":"")+"bellwald-cart-v2";let runToken=null,runFrames=[];const query=qa?"?qa=1":"";
const TXT={stages:["01 / BERGWIESEN","02 / LÄRCHENWALD","03 / DORFEINFAHRT"],events:{coin:"+100",boost:"TURBO",jump:"SPRUNG",shortcut:"LINIENBONUS",hit:"FELSEN GETROFFEN"}};
let profile={id:crypto.randomUUID(),intro:false,name:"",best:0,coins:0,runs:[],paint:0,ghost:[],fastest:null,settings:{sound:true,music:true,motion:!matchMedia("(prefers-reduced-motion: reduce)").matches,large:false,ghost:true}};
try{const p=JSON.parse(localStorage.getItem(profileKey));if(p&&typeof p==="object")profile={...profile,...p,settings:{...profile.settings,...p.settings}};}catch{}
let state=setup([player]),screen="cover",sheetFrom="menu",count=0,countStart=0,pendingMode="race",frame=0,last=0,acc=0,W=390,H=844,axis=0,turbo=false,pointer=null,origin=0,inputAxis=0,keyAxis=0,annUntil=0,lastEvent=0,training=false,recording=[],bestGhost=[],frameCount=0,fps=60,fpsTime=0,maxFrame=0,perfSamples=[];
const keys=new Set(),images={},props=[],proj={x:0,y:0,w:0,k:0},prevProj={x:0,y:0,w:0,k:0};
let targetX=0,renderDt=1/60;
const renderer=new RaceRenderer(canvas,images);
const hasDebug=new URLSearchParams(location.search).has("debug");
const assetNames=["cart","cart-blue","cart-gold","cart-rear","tree","chalet","rock","panorama","gravel","grass"];
const assetPromise=Promise.all(assetNames.map(name=>new Promise((res,reject)=>{const i=new Image();i.onload=()=>{images[name]=i;res();};i.onerror=()=>reject(new Error("Bild fehlt: "+name));i.src="./assets/"+name+".webp";})));
let terrainPattern=null,roadPattern=null;let ready=false;assetPromise.then(()=>{terrainPattern=ctx.createPattern(images.grass,"repeat");roadPattern=ctx.createPattern(images.gravel,"repeat");ready=true;}).catch(e=>{toast(e.message);$("play").disabled=true;$("play").textContent="Bilder konnten nicht geladen werden";});
function save(){try{localStorage.setItem(profileKey,JSON.stringify(profile));}catch{toast("Rekorde können hier nicht dauerhaft gespeichert werden.");}}
function settings(){sound.enabled=profile.settings.sound;sound.music=profile.settings.music;document.body.classList.toggle("reduced",!profile.settings.motion);document.body.classList.toggle("large-text",profile.settings.large);}
settings();
function show(name){document.querySelectorAll(".screen").forEach(e=>e.classList.remove("active"));$(name).classList.add("active");screen=name;document.body.classList.toggle("racing",name==="hud"||(name==="sheet"&&sheetFrom==="hud"));if(name==="menu"){$("menu-best").textContent=profile.best?num(profile.best):"–";$("menu-coins").textContent=profile.coins+" Münzen";} }
function num(v){return Math.floor(v).toLocaleString("de-CH");}
function toast(t){$("toast").textContent=t;$("toast").classList.add("show");setTimeout(()=>$("toast").classList.remove("show"),2400);}
function blip(){sound.init();sound.fx("click");}
$("enter").onclick=()=>{blip();show("menu");};
document.querySelectorAll("[data-open]").forEach(b=>b.onclick=()=>{blip();openSheet(b.dataset.open);});
$("play").onclick=()=>start(profile.intro?"race":"training");
$("back").onclick=()=>{blip();if(sheetFrom==="hud"){resume();}else show("menu");};
function openSheet(kind){
 sheetFrom=screen==="hud"?"hud":"menu";show("sheet");
 $("sheet-label").textContent={training:"SO FÄHRST DU",garage:"DEINE GARAGE",records:"DEINE BESTLEISTUNGEN",settings:"EINSTELLUNGEN",pause:"DURCHATMEN",result:"ZIELAUSWERTUNG"}[kind]||"CART CLASH";
 const b=$("sheet-body");
 if(kind==="training"){
 b.innerHTML='<span class="badge">IN WENIGEN SEKUNDEN STARTKLAR</span><h2>EIN DAUMEN.<br>VOLLE KONTROLLE.</h2><div class="instructions"><div class="feature"><div><strong>Ziehen zum Lenken</strong><p>Finger auf die Strecke legen und das Cart nach links oder rechts ziehen. Es folgt deiner Bewegung. Am Computer: Pfeiltasten oder A / D.</p></div></div><div class="feature"><div><strong>Kurven laden deinen Turbo</strong><p>Lenken und auf der Strecke bleiben. Ab 55 % den Turbo tippen – oder die Leertaste drücken.</p></div></div><div class="feature"><div><strong>Such dir die beste Linie</strong><p>Münzen sammeln, über Rampen springen, zwischen den grünen Fahnen Bonuspunkte holen. Felsen ausweichen.</p></div></div></div><p class="note">Im Training verlierst du keine Leben. Im Rennen erreichst du das Dorf vor Ablauf der 90 Sekunden.</p><button id="start-training" class="primary">TRAINING STARTEN </button>';
 $("start-training").onclick=()=>start("training");
 }else if(kind==="settings"){
 b.innerHTML='<h2>DEIN SPIEL.<br>DEIN GEFÜHL.</h2>'+[
 ["sound","Soundeffekte","Fahrt, Treffer und Rückmeldungen."],["music","Musik","Instrumentaler Soundtrack während der Fahrt."],["motion","Bewegungseffekte","Dezente Neigung des Fahrers beim Lenken."],["large","Grössere Schrift","Mehr Platz für gut lesbare Texte."],["ghost","Vergleichsfahrt","Deine bisher schnellste Zielfahrt als Vergleich."]
 ].map(([key,title,detail])=>'<div class="setting"><div><strong>'+title+'</strong><small>'+detail+'</small></div><button class="switch '+(profile.settings[key]?"on":"")+'" data-setting="'+key+'" role="switch" aria-checked="'+profile.settings[key]+'" aria-label="'+title+'"></button></div>').join("")+'<p class="note">Einstellungen und Bestleistungen werden auf diesem Gerät gespeichert. Pause: P oder Escape.</p>';
 b.insertAdjacentHTML('beforeend','<button id="settings-training" class="outline">Anleitung erneut anzeigen</button>');$('settings-training').onclick=()=>openSheet('training');
 b.querySelectorAll("[data-setting]").forEach(btn=>btn.onclick=()=>{const k=btn.dataset.setting;profile.settings[k]=!profile.settings[k];btn.classList.toggle("on",profile.settings[k]);btn.setAttribute("aria-checked",profile.settings[k]);settings();save();sound.init();});
 }else if(kind==="garage"){
 const paints=[["ALPENROT","#cc4534",0],["GLETSCHERBLAU","#457cba",12],["BERGGOLD","#d5a530",30]];
 b.innerHTML='<h2>DEIN CART.<br>DEIN STYLE.</h2><p class="note">Alle Carts fahren gleich schnell. Deine Münzen schalten neue Lackierungen frei.</p><img id="garage-image" class="garage-art" src="./assets/'+["cart","cart-blue","cart-gold"][profile.paint]+'.webp" alt="Dein Mountaincart"><div class="paint-grid">'+paints.map(([title,color,need],i)=>'<button class="paint '+(profile.paint===i?"selected":"")+'" data-paint="'+i+'" '+(profile.coins<need?'disabled':'')+'><span class="swatch" style="background:'+color+'"></span>'+title+'<br><small>'+(profile.coins>=need?'FREI':need+' Münzen')+'</small></button>').join("")+'</div><p class="note">'+profile.coins+' Münzen gesammelt · Freischaltungen bleiben erhalten.</p>';
 b.querySelectorAll("[data-paint]").forEach(btn=>btn.onclick=()=>{blip();profile.paint=Number(btn.dataset.paint);save();openSheet("garage");});
 }else if(kind==="records"){
 b.innerHTML='<h2>DIE BESTEN<br>LINIEN.</h2><p class="note">Dein Rekord: '+num(profile.best)+' Punkte. Rangfolge: Punkte, kürzere Fahrt, früherer Eintrag.</p><div id="board-list" role="status">Bestenliste wird geladen …</div><button id="board-retry" class="outline" hidden>Erneut laden</button>';
 loadBoard();
 }else if(kind==="pause"){
 b.innerHTML='<span class="badge">RENNEN PAUSIERT</span><h2>DIE BERGE<br>LAUFEN NICHT WEG.</h2><p>Deine Zeit bleibt stehen. Bereit für die nächste Kurve?</p><div class="result-actions"><button id="resume" class="primary">WEITERFAHREN </button><button id="restart" class="outline">Neu starten</button><button id="quit" class="share-btn">Zurück ins Menü</button></div>';
 $("resume").onclick=resume;$("restart").onclick=()=>start(state.mode);$("quit").onclick=()=>{state=setup([player]);sheetFrom="menu";show("menu");};
 }
}
async function start(mode){
 if(!ready){toast("Die Bilder laden noch einen Moment.");return;}
 sound.init();training=mode==="training";runFrames=[];runToken=null;
 if(!training){sheetFrom="menu";show("sheet");$("sheet-label").textContent="RENNSTART";$("sheet-body").innerHTML='<h2>DEIN CART<br>IST BEREIT.</h2><p role="status">Verbindung zur Bestenliste …</p>';try{const r=await fetch('/api/start/solo-v2-'+profile.id+query,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({playerId:profile.id,mode:'race'})}),d=await r.json();if(!r.ok)throw Error(d.error||'Rennstart fehlgeschlagen.');runToken=d.token}catch(e){$("sheet-body").innerHTML='<h2>KURZER HALT.</h2><p id="connection-error"></p><button id="connect-retry" class="primary">ERNEUT VERSUCHEN</button>';$("connection-error").textContent=e.message;$("connect-retry").onclick=()=>start(mode);return;}}
 state=applyAction(setup([player]),player,{type:"start",mode});pendingMode=mode;count=0;countStart=performance.now();recording=[];bestGhost=profile.ghost||[];lastEvent=0;axis=0;inputAxis=0;keyAxis=0;keys.clear();turbo=false;pointer=null;
 makeScenery();show("hud");$("skip-training").hidden=!training;$("countdown").textContent="";$("announcement").classList.remove("show");$("hint").style.opacity="1";last=performance.now();acc=0;
}
function pause(){if(screen!=="hud")return;if(count){count=0;state=applyAction(state,player,{type:"start",mode:pendingMode});}
 if(state.phase==="running"){state=applyAction(state,player,{type:"pause"});keys.clear();inputAxis=0;turbo=false;pointer=null;$("countdown").textContent="";openSheet("pause");}}
function resume(){state=applyAction(state,player,{type:"resume"});show("hud");last=performance.now();acc=0;sound.init();}
// A pause is a deliberate tap, never the end of a steering swipe.
const pauseButton=$("pause");let pauseTap=null;
pauseButton.addEventListener("pointerdown",e=>{
 if(pointer!==null||e.button>0){pauseTap=null;return;}
 pauseTap={id:e.pointerId,x:e.clientX,y:e.clientY,valid:true,ended:false};
 pauseButton.setPointerCapture(e.pointerId);
});
pauseButton.addEventListener("pointermove",e=>{
 if(pauseTap&&e.pointerId===pauseTap.id&&Math.hypot(e.clientX-pauseTap.x,e.clientY-pauseTap.y)>10)pauseTap.valid=false;
});
pauseButton.addEventListener("pointerup",e=>{
 if(!pauseTap||e.pointerId!==pauseTap.id)return;
 const r=pauseButton.getBoundingClientRect();
 pauseTap.ended=true;pauseTap.valid=pauseTap.valid&&Math.hypot(e.clientX-pauseTap.x,e.clientY-pauseTap.y)<=10&&e.clientX>=r.left&&e.clientX<=r.right&&e.clientY>=r.top&&e.clientY<=r.bottom;
});
pauseButton.addEventListener("pointercancel",()=>{pauseTap=null;});
pauseButton.onclick=e=>{
 const allowed=e.detail===0||Boolean(pauseTap&&pauseTap.valid&&pauseTap.ended);
 pauseTap=null;if(pointer===null&&allowed)pause();
};
document.addEventListener("visibilitychange",()=>{if(document.hidden)pause();});
window.addEventListener("pagehide",pause);
// iOS embedded browsers can blur a still-visible page during a touch gesture.
// Drop keyboard input, but preserve the active drag and leave the race running.
window.addEventListener("blur",()=>{keys.clear();keyAxis=0;turbo=false;if(document.hidden)pause();});
// Explicitly suppress native page gestures on the steering surface (older WebKit too).
for(const name of ["touchstart","touchmove"]){
 canvas.addEventListener(name,e=>{if(screen==="hud"&&e.cancelable)e.preventDefault();},{passive:false});
}
const turboBtn=$("turbo");
turboBtn.onpointerdown=e=>{e.preventDefault();e.stopPropagation();if(state.energy>=55){turbo=true;blip();}else toast("Kurvenfahren und Münzen sammeln laden den Turbo.");};
canvas.addEventListener("pointerdown",e=>{if(screen!=="hud"||pointer!==null||(e.pointerType==="mouse"&&e.button!==0))return;e.preventDefault();pointer=e.pointerId;origin=e.clientX;targetX=state.x;inputAxis=state.x;canvas.setPointerCapture(pointer);sound.init();});
canvas.addEventListener("pointermove",e=>{if(e.pointerId===pointer){e.preventDefault();targetX=Math.max(-1.25,Math.min(1.25,inputAxis+(e.clientX-origin)/(W*.34)));}});
function release(e){if(e.pointerId===pointer){pointer=null;inputAxis=0;}}
canvas.addEventListener("pointerup",release);canvas.addEventListener("pointercancel",release);canvas.addEventListener("lostpointercapture",release);
canvas.addEventListener("contextmenu",e=>e.preventDefault());
window.addEventListener("keydown",e=>{if(["ArrowLeft","ArrowRight","Space","KeyA","KeyD","KeyP","Escape"].includes(e.code)){if(screen==="hud")e.preventDefault();if(e.code==="KeyP"||e.code==="Escape"){if(screen==="hud")pause();else if(screen==="sheet"&&state.phase==="paused")resume();return;}keys.add(e.code);if(e.code==="Space")turbo=true;}});
window.addEventListener("keyup",e=>keys.delete(e.code));
function readAxis(){keyAxis=(keys.has("ArrowRight")||keys.has("KeyD")?1:0)-(keys.has("ArrowLeft")||keys.has("KeyA")?1:0);let pad=0;const gp=navigator.getGamepads?.()[0];if(gp){pad=Math.abs(gp.axes[0])>.15?gp.axes[0]:0;if(gp.buttons[0]?.pressed)turbo=true;if(gp.buttons[9]?.pressed)pause();}return pointer!==null?Math.max(-1,Math.min(1,(targetX-state.x)*5)):keyAxis||pad;}
function finish(){
 const won=state.phase==="won";const total=Math.floor(state.score),priorBest=profile.best;if(training){profile.intro=true;save();}
 if(!training){const prior=profile.best;profile.best=Math.max(prior,total);profile.coins+=state.coins;profile.runs.unshift({score:total,won,date:new Date().toLocaleDateString("de-CH")});profile.runs=profile.runs.slice(0,5);
 if(won&&(!profile.fastest||state.elapsed<profile.fastest)){profile.fastest=state.elapsed;profile.ghost=recording;}save();}
 sheetFrom="menu";show("sheet");$("sheet-label").textContent=training?"TRAINING":"DEINE TALFAHRT";
 $("sheet-body").innerHTML='<span class="badge">'+(training?"BEREIT FÜR DAS RENNEN":won?"WILLKOMMEN IN BELLWALD":"DER NÄCHSTE VERSUCH ZÄHLT")+'</span><h2>'+(won?"DAS WAR<br>DEIN BERG.":state.hearts<=0?"STAUB AB.<br>WEITER GEHT’S.":"KNAPP DANEBEN.<br>NOCHMAL?")+'</h2><span class="eyebrow">DEINE PUNKTE</span><div class="big-number">'+num(total)+'</div><div class="results-stats"><div><small>MÜNZEN</small><strong>'+state.coins+' Münzen</strong></div><div><small>'+(won?"FAHRZEIT":"GESCHAFFT")+'</small><strong>'+(won?state.elapsed.toFixed(1)+' s':Math.floor(state.distance/state.goal*100)+' %')+'</strong></div><div><small>DRIFTZEIT</small><strong>'+state.drifts.toFixed(1)+' s</strong></div><div><small>BONUSTORE</small><strong>'+state.shortcuts+'</strong></div></div><div class="result-actions"><button id="again" class="primary">'+(training?"JETZT DAS RENNEN":"NOCH EINE ABFAHRT")+' </button><button id="result-menu" class="outline">Zurück ins Menü</button><button id="share" class="share-btn">Ergebnis teilen</button><a class="share-btn" style="text-align:center;padding:10px" href="https://www.bellwald.ch/sommer/outdoor-abenteuer/mountain-cart" target="_blank" rel="noopener noreferrer">Mountaincart in echt erleben</a></div>';
 if(!training){$("sheet-body").querySelector('.results-stats').insertAdjacentHTML('beforebegin','<p class="note">'+(total>priorBest?'Neuer persönlicher Rekord!':total===priorBest?'Persönlicher Rekord eingestellt.':'Dein Rekord: '+num(priorBest)+' · '+num(priorBest-total)+' Punkte fehlen.')+'</p>');$("sheet-body").querySelector('.result-actions').insertAdjacentHTML('beforebegin','<form id="score-form"><label for="score-name">Dein Name für die Bestenliste</label><input id="score-name" minlength="2" maxlength="20" autocomplete="nickname" placeholder="Anzeigename" required><button class="outline" type="submit">Highscore speichern</button><p id="save-status" role="status"></p></form>');$("score-name").value=profile.name||'';$("score-form").onsubmit=saveScore;}
 $("again").onclick=()=>start("race");$("result-menu").onclick=()=>show("menu");$("share").onclick=async()=>{const text="Ich habe "+num(total)+" Punkte bei Bellwald Cart Clash geholt. Schaffst du mehr?";try{if(navigator.share)await navigator.share({title:"Bellwald Cart Clash",text,url:location.origin});else{await navigator.clipboard.writeText(text+" "+location.origin);toast("Ergebnis und Link kopiert.");}}catch(e){if(e.name!=="AbortError")toast("Teilen ist in diesem Browser nicht verfügbar.");}};
}
function makeScenery(){renderer.reset();props.length=0;for(let i=0;i<250;i++){const z=20+i*13.1;const village=z>1950;props.push({z,x:(i%2?1:-1)*(5+(i*7%13)*.6),type:village&&i%3===0?"chalet":"tree",size:village&&i%3===0?7:7.5+(i%5)*.7});} }
makeScenery();
function resize(){W=shell.clientWidth;H=shell.clientHeight;const d=Math.min(devicePixelRatio||1,1.65);canvas.width=Math.floor(W*d);canvas.height=Math.floor(H*d);ctx.setTransform(d,0,0,d,0,0);}
new ResizeObserver(resize).observe(shell);resize();
function paintRace(){if(ready)renderer.draw(state,profile,renderDt,W,H,bestGhost,training);}
function updateHud(){
 $("time").textContent=Math.floor(Math.ceil(state.time)/60)+":"+String(Math.ceil(state.time)%60).padStart(2,"0");
 $("score").textContent=String(Math.floor(state.score)).padStart(5,"0");
 $("lives").textContent=training?"TRAINING":state.hearts+" / 3 LEBEN";
 $("lives").setAttribute("aria-label",state.hearts+" Leben");
 $("coins").textContent=state.coins+" Münzen";$("progress-fill").style.width=state.distance/state.goal*100+"%";
 $("stage").textContent=TXT.stages[state.distance<900?0:state.distance<1920?1:2];
 $("meters").textContent=num(Math.max(0,state.goal-state.distance))+" m";
 $("speed").textContent=Math.round(state.speed*1.6);
 $("energy").style.width=state.energy+"%";turboBtn.classList.toggle("ready",state.energy>=55);turboBtn.setAttribute("aria-label","Turbo "+Math.floor(state.energy)+" Prozent");
 $("hint").style.opacity=state.elapsed<6?"1":"0";
 if(state.event&&state.eventId!==lastEvent){lastEvent=state.eventId;sound.fx(state.event);if(state.event!=="coin"&&TXT.events[state.event]){$("announcement").textContent=TXT.events[state.event];$("announcement").classList.add("show");annUntil=performance.now()+950;}}
 if(performance.now()>annUntil)$("announcement").classList.remove("show");
}
function animate(t){
 const dt=Math.min((t-(last||t))/1000,.05);last=t;renderDt=dt;frameCount++;
 if(t-fpsTime>=1000){fps=Math.round(frameCount*1000/(t-fpsTime));frameCount=0;fpsTime=t;}
 const begin=performance.now();
 if(screen==="hud"){
  if(count){const n=3-Math.floor((t-countStart)/850);if(n!==count&&n>0)sound.tone(500,.07,"sine",.15);count=n;$("countdown").textContent=n>0?String(n):"";if(n<=0){state=applyAction(state,player,{type:"start",mode:pendingMode});sound.tone(880,.16,"triangle",.2);}}
  else if(state.phase==="running"){acc+=dt;axis=readAxis();while(acc>=1/60&&state.phase==="running"){const steer=Math.round(Math.max(-1,Math.min(1,axis))*1000),boost=turbo?1:0;
 if(!training){const tail=runFrames.at(-1);if(tail&&tail[0]<600&&tail[1]===steer&&tail[2]===boost)tail[0]++;else runFrames.push([1,steer,boost]);}
 state=applyAction(state,player,{type:"tick",steer:steer/1000,turbo});turbo=false;acc-=1/60;if(state.tick%6===0&&!training)recording.push({d:Math.round(state.distance*100)/100,x:Math.round(state.x*100)/100});if(state.event&&state.eventId!==lastEvent)updateHud();}if(isGameOver(state).over){updateHud();finish();}}
  paintRace();if(frame%3===0)updateHud();
 }
 sound.update(screen==="hud"&&state.phase==="running");
 frame++;const renderTime=performance.now()-begin;if(screen==="hud"){maxFrame=Math.max(maxFrame,renderTime);if(perfSamples.length<1200)perfSamples.push(renderTime);}
 if(hasDebug)$("debug").textContent=fps+" fps · "+renderTime.toFixed(1)+" ms · "+state.phase;
 requestAnimationFrame(animate);
}
requestAnimationFrame(animate);

$('skip-training').onclick=()=>{profile.intro=true;save();start('race')};
async function loadBoard(){const box=$('board-list');if(!box)return;box.textContent='Bestenliste wird geladen …';$('board-retry').hidden=true;try{const r=await fetch('/api/leaderboard'+query,{cache:'no-store'}),d=await r.json();if(!r.ok)throw Error(d.error||'Bestenliste gerade nicht erreichbar.');box.replaceChildren();if(!d.records.length)box.textContent='Noch keine Einträge. Deine Linie macht den Anfang.';d.records.forEach((row,i)=>{const div=document.createElement('div');div.className='recordrow';const label=document.createElement('span'),points=document.createElement('strong');label.textContent=(i+1)+'. '+row.name+' · '+new Date(row.date).toLocaleDateString('de-CH');points.textContent=num(row.score);div.append(label,points);box.append(div)});}catch(e){box.textContent=e.message;$('board-retry').hidden=false;$('board-retry').onclick=loadBoard}}
async function saveScore(e){e.preventDefault();const btn=e.target.querySelector('button'),status=$('save-status');btn.disabled=true;status.textContent='Fahrt wird geprüft …';profile.name=$('score-name').value.trim();save();try{const r=await fetch('/api/submit/solo-v2-'+profile.id+query,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({playerId:profile.id,name:profile.name,token:runToken,frames:runFrames})}),d=await r.json();if(!r.ok)throw Error(d.error||'Speichern fehlgeschlagen. Bitte erneut versuchen.');status.textContent='Gespeichert. Dein Rekord ist online sichtbar.';btn.textContent='Gespeichert';}catch(e){status.textContent=e.message;btn.disabled=false;btn.textContent='Erneut speichern'}}
window.cartClash={get state(){return state},get profile(){return profile},get frameCount(){return runFrames.reduce((n,r)=>n+r[0],0)}};
