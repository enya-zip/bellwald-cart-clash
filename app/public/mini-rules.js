
export const games=[
{id:"balance",name:"Seilbahn im Wind",category:"Geschick",tag:"BALANCE",rule:"Ziehe nach links oder rechts und halte die Kabine im grünen Bereich. Starker Wind verlangt Gegensteuern.",hint:"Ziehen und den Wind ausgleichen",goal:700,time:45},
{id:"jump",name:"Gipfelsprung",category:"Action",tag:"SPRINGEN",rule:"Tippe zum Springen über die Felsen. Acht saubere Sprünge bringen dich auf den Gipfel.",hint:"Felsen überspringen",action:"SPRINGEN",goal:8,time:45},
{id:"slalom",name:"Alpen-Slalom",category:"Action",tag:"LINIE FINDEN",rule:"Ziehe deine Spur durch die offenen Tore. Zehn Tore ohne drei Fehler gewinnen die Runde.",hint:"Zwischen den Fahnen durchfahren",goal:10,time:50},
{id:"marmot",name:"Murmeltier-Safari",category:"Reaktion",tag:"ENTDECKEN",rule:"Tippe die auftauchenden Murmeltiere an. Die Eulen lässt du in Ruhe. Sammle zehn Fotos.",hint:"Nur Murmeltiere antippen",goal:10,time:35},
{id:"pack",name:"Rucksack-Tetris",category:"Köpfchen",tag:"PACKEN",rule:"Wähle ein Gepäckstück, drehe es bei Bedarf und tippe auf seine linke obere Ecke im Rucksack. Alles muss hineinpassen. Ein gepacktes Stück kannst du wieder herausnehmen.",hint:"Gepäck wählen, dann im Raster platzieren",action:"GEWÄHLTES STÜCK DREHEN",goal:16,time:100},
{id:"stone",name:"Steine am Bergsee",category:"Geschick",tag:"ZIELEN",rule:"Ziehe den Stein nach hinten und lasse los. Er gleitet in die Gegenrichtung. Triff drei schwimmende Zielringe.",hint:"Stein zurückziehen und loslassen",goal:3,time:50},
{id:"bridge",name:"Die sichere Brücke",category:"Köpfchen",tag:"MERKEN",rule:"Merke dir die leuchtenden Trittflächen. Tippe danach dieselbe Reihenfolge. Vier Folgen führen über die Brücke.",hint:"Erst merken, dann nachtippen",goal:4,time:65},
{id:"tune",name:"Gipfel-Funk",category:"Geschick",tag:"FREQUENZ",rule:"Ziehe am Frequenzregler, bis der Empfang stark ist. Halte das Signal zwei Sekunden. Finde drei Funkkanäle.",hint:"Regler ziehen und starken Empfang halten",goal:3,time:45},
{id:"slide",name:"Chalet-Puzzle",category:"Köpfchen",tag:"SCHIEBEN",rule:"Tippe ein Feld neben der freien Stelle. Bringe die acht Teile in die Reihenfolge 1 bis 8. Die freie Stelle gehört unten rechts hin.",hint:"Nachbarfeld in die Lücke schieben",goal:8,time:120},
{id:"weather",name:"Das Wetterfenster",category:"Reaktion",tag:"TIMING",rule:"Starte genau dann, wenn die helle Markierung im grünen Fenster steht. Sechs gute Wetterfenster gewinnen.",hint:"Im grünen Fenster tippen",action:"JETZT LOS",goal:6,time:40},
{id:"rope",name:"Seilteam",category:"Geschick",tag:"ROUTE ZEICHNEN",rule:"Ziehe das Seil von Punkt 1 über die nächsten Nummern bis Punkt 5. Umgehe den Felsen. Du darfst an jedem erreichten Punkt neu ansetzen.",hint:"Nummern verbinden, Felsen umgehen",goal:4,time:45},
{id:"flowers",name:"Alpenblüten",category:"Reaktion",tag:"GENAU HINSEHEN",rule:"Finde die oben gezeigte Blüte im Feld und tippe sie an. Nach jedem Fund wechselt die gesuchte Sorte.",hint:"Gesuchte Blüte im Feld antippen",goal:8,time:40},
{id:"serve",name:"Picknick-Express",category:"Reaktion",tag:"BESTELLUNGEN",rule:"Stelle sechs Picknicks zusammen. Tippe die Zutaten genau in der Reihenfolge auf dem Bestellzettel an.",hint:"Zutaten in der bestellten Reihenfolge",goal:6,time:60},
{id:"pipes",name:"Wasser für die Alp",category:"Köpfchen",tag:"WEGE DREHEN",rule:"Drehe die Rohrstücke durch Antippen. Verbinde den Zulauf oben links mit dem Auslauf unten rechts. Wasser fliesst nur durch passende Anschlüsse.",hint:"Rohrstücke antippen und verbinden",goal:9,time:100},
{id:"flight",name:"Adlerflug",category:"Action",tag:"FLIEGEN",rule:"Halte den Bildschirm oder die Taste gedrückt, um zu steigen. Lasse los, um zu sinken. Fliege durch acht Felsspalten.",hint:"Halten: steigen. Loslassen: sinken.",action:"HALTEN ZUM STEIGEN",goal:8,time:50}
];
export const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
const dist=(a,b,x,y)=>Math.hypot(a-x,b-y);
function rng(s){s.seed=(Math.imul(s.seed,1664525)+1013904223)>>>0;return s.seed/4294967296;}
function rnd(s,n){return Math.floor(rng(s)*n);}
export function createMini(id,level=1,seed=9271){
 const g=games.find(g=>g.id===id);if(!g)throw Error("Unknown game");
 const s={id,level:clamp(level,0,2),seed:seed>>>0,phase:"playing",t:0,time:g.time*(1.15-level*.15),limit:g.time*(1.15-level*.15),score:0,goal:g.goal,hearts:3,flash:0,note:"",cool:0,events:0,combo:0};
 const l=s.level;
 if(id==="balance")Object.assign(s,{tilt:0,v:0,control:0,danger:0});
 if(id==="jump")Object.assign(s,{y:320,vy:0,items:[],spawn:.7});
 if(id==="slalom")Object.assign(s,{x:180,items:[],spawn:.2,gates:0});
 if(id==="marmot")Object.assign(s,{hole:4,owl:false,spawn:1.2});
 if(id==="pack")Object.assign(s,{board:Array(16).fill(-1),selected:0,pieces:[
 {name:"Jacke",cells:[[0,0],[1,0],[0,1],[1,1]]},{name:"Seil",cells:[[0,0],[1,0],[0,1],[0,2]]},
 {name:"Flasche",cells:[[0,0],[0,1]]},{name:"Proviant",cells:[[0,0],[1,0],[2,0]]},
 {name:"Lampe",cells:[[0,0]]},{name:"Karte",cells:[[0,0],[1,0]]}].map(p=>({...p,placed:false}))});
 if(id==="stone"){Object.assign(s,{x:180,y:330,vx:0,vy:0,flying:false,drag:false,dx:180,dy:330,reset:0});stoneTarget(s);}
 if(id==="bridge"){Object.assign(s,{round:0,seq:[],index:0,show:0,preview:true,lit:-1});sequence(s);}
 if(id==="tune")Object.assign(s,{p:.5,target:.15+rng(s)*.7,hold:0});
 if(id==="slide"){
  s.board=[1,2,3,4,5,6,7,8,0];let prev=-1;
  for(let i=0;i<25+l*20;i++){const b=s.board.indexOf(0),choices=[b-3,b+3,b%3?b-1:-1,b%3<2?b+1:-1].filter(v=>v>=0&&v<9&&v!==prev);const n=choices[rnd(s,choices.length)];[s.board[n],s.board[b]]=[s.board[b],s.board[n]];prev=b;}
  if(s.board.every((n,i)=>n===(i+1)%9))[s.board[7],s.board[8]]=[s.board[8],s.board[7]];
  s.score=s.board.filter((n,i)=>n===i+1).length;
 }
 if(id==="weather")Object.assign(s,{p:.5,target:.25+rng(s)*.5});
 if(id==="rope")Object.assign(s,{points:[[45,335],[90,250],[275,285],[300,95],[65,85]],path:[[45,335]],drawing:false,rock:{x:130-l*3,y:150,w:90+l*6,h:70}});
 if(id==="flowers")flowers(s);
 if(id==="serve")order(s);
 if(id==="pipes"){
  s.board=Array.from({length:16},()=>rng(s)<.5?3:5);const route=[0,1,2,6,10,9,13,14,15];
  for(let i=0;i<route.length;i++){const n=route[i],prev=i?route[i-1]:-1,next=i<route.length-1?route[i+1]:16;
   const bit=(to)=>to===n-4?1:to===n+4?4:to===n-1?8:2;
   s.board[n]=(i?bit(prev):8)|(i<route.length-1?bit(next):2);
  }
  s.board=s.board.map(v=>{for(let i=0,n=rnd(s,4);i<n;i++)v=rotateMask(v);return v;});flow(s);
  if(s.score>=9){s.board[0]=rotateMask(s.board[0]);flow(s);}
 }
 if(id==="flight")Object.assign(s,{y:210,vy:0,held:false,items:[],spawn:.7,inv:0});
 return s;
}
function say(s,text,good=true){s.note=text;s.flash=.8;s.events++;s.good=good;}
function hit(s,text){if(s.cool>0)return;s.hearts--;s.cool=.6;say(s,text,false);}
function winCheck(s){if(s.score>=s.goal){s.phase="won";s.score=s.goal;}else if(s.hearts<=0||s.time<=0)s.phase="lost";}
function stoneTarget(s){s.tx=70+rng(s)*220;s.ty=125+rng(s)*90;}
function sequence(s){s.seq=Array.from({length:3+Math.floor(s.round/2)+Math.max(0,s.level-1)},()=>rnd(s,6));s.preview=true;s.show=0;s.index=0;}
function flowers(s){s.target=rnd(s,4);s.field=Array.from({length:16},()=>rnd(s,4));s.field[rnd(s,16)]=s.target;}
function order(s){s.order=Array.from({length:2+Math.min(2,Math.floor(s.score/2)+s.level)},()=>rnd(s,4));s.index=0;}
export function rotateMask(v){return ((v<<1)&15)|(v>>3);}
function flow(s){
 const wet=new Set(),q=(s.board[0]&8)?[0]:[];
 while(q.length){const i=q.pop();if(wet.has(i))continue;wet.add(i);
  for(const [bit,opp,d] of [[1,4,-4],[2,8,1],[4,1,4],[8,2,-1]]){const n=i+d;if(!(s.board[i]&bit)||n<0||n>15||(d===1&&i%4===3)||(d===-1&&i%4===0))continue;if(s.board[n]&opp)q.push(n);}
 }
 s.wet=[...wet];s.score=wet.has(15)&&(s.board[15]&2)?9:Math.min(8,wet.size);
}
export function updateMini(s,dt){
 if(s.phase!=="playing")return s;dt=clamp(dt,0,.05);s.t+=dt;s.time=Math.max(0,s.time-dt);s.flash=Math.max(0,s.flash-dt);s.cool=Math.max(0,s.cool-dt);
 const l=s.level;
 if(s.id==="balance"){
  const wind=(Math.sin(s.t*.55+s.seed%17)*1.1+Math.sin(s.t*1.7)*.4+.45)*(1+l*.25);
  s.v+=(wind+s.control*2.1-s.tilt*.3)*dt;s.v*=Math.exp(-1.3*dt);s.tilt+=s.v*dt;
  if(Math.abs(s.tilt)<.32)s.score+=dt*45;
  s.danger=Math.abs(s.tilt)>.95?s.danger+dt:Math.max(0,s.danger-dt*2);
  if(s.danger>.8){hit(s,"Zu weit gekippt");s.tilt=0;s.v=0;s.danger=0;}
 }
 if(s.id==="jump"){
  s.vy+=900*dt;s.y+=s.vy*dt;if(s.y>=320){s.y=320;s.vy=0;}
  s.spawn-=dt;if(s.spawn<=0){s.items.push({x:400,done:false,hit:false});s.spawn=1.65-l*.15+rng(s)*.4;}
  for(const o of s.items){o.x-=(115+l*24)*dt;if(!o.hit&&Math.abs(o.x-90)<28&&s.y>283){hit(s,"Felsen berührt");o.hit=true;}if(o.x<56&&!o.done){o.done=true;if(!o.hit){s.score++;say(s,"Sauber gesprungen");}}}s.items=s.items.filter(o=>o.x>-60);
 }
 if(s.id==="slalom"){
  s.spawn-=dt;if(s.spawn<=0){s.items.push({y:-20,x:(s.gates++%2?240:75)+rng(s)*45,done:false});s.spawn=1.5-l*.1;}
  for(const o of s.items){o.y+=(86+l*22)*dt;if(o.y>=330&&!o.done){o.done=true;if(Math.abs(s.x-o.x)<(66-l*10)-12){s.score++;say(s,"Tor getroffen");}else hit(s,"Tor verpasst");}}s.items=s.items.filter(o=>o.y<470);
 }
 if(s.id==="marmot"){s.spawn-=dt;if(s.spawn<=0){s.hole=rnd(s,9);s.owl=rng(s)<.23;s.spawn=1.45-l*.22;}}
 if(s.id==="stone"){
  if(s.reset>0){s.reset-=dt;if(s.reset<=0){s.x=180;s.y=330;s.flying=false;s.vx=0;s.vy=0;stoneTarget(s);}}
  else if(s.flying){
   s.x+=s.vx*dt;s.y+=s.vy*dt;s.vx*=Math.exp(-1.7*dt);s.vy*=Math.exp(-1.7*dt);
   if(dist(s.x,s.y,s.tx,s.ty)<25-l*3){s.score++;s.reset=.5;say(s,"Voll im Ring");}
   else if(Math.hypot(s.vx,s.vy)<15||s.x<0||s.x>360||s.y<0){s.reset=.35;say(s,"Noch ein Wurf",false);}
  }
 }
 if(s.id==="bridge"&&s.preview){s.show+=dt;if(s.show>s.seq.length*.7+.5){s.preview=false;s.lit=-1;}}
 if(s.id==="tune"){
  if(Math.abs(s.p-s.target)<.07-l*.015)s.hold+=dt;else s.hold=Math.max(0,s.hold-dt*1.5);
  if(s.hold>=2){s.score++;s.hold=0;s.target=.12+rng(s)*.76;say(s,"Verbindung steht");}
 }
 if(s.id==="weather")s.p=.5+.5*Math.sin(s.t*(1.9+l*.5));
 if(s.id==="flight"){
  s.inv=Math.max(0,s.inv-dt);s.vy=clamp(s.vy+(s.held?-360:300)*dt,-160,170);s.y+=s.vy*dt;
  if((s.y<24||s.y>396)&&!s.inv){hit(s,"Höhe halten");s.y=210;s.vy=0;s.inv=1;}
  s.spawn-=dt;if(s.spawn<=0){s.items.push({x:410,y:140+rng(s)*140,done:false});s.spawn=2-l*.15;}
  for(const o of s.items){o.x-=(100+l*20)*dt;if(Math.abs(o.x-90)<30&&Math.abs(s.y-o.y)>(85-l*12)-12&&!s.inv){hit(s,"Fels berührt");s.inv=1.1;}
   if(o.x<60&&!o.done){o.done=true;s.score++;say(s,"Spalte geschafft");}}s.items=s.items.filter(o=>o.x>-55);
 }
 winCheck(s);return s;
}
export function inputMini(s,type,x=180,y=210){
 if(s.phase!=="playing")return s;
 const tap=type==="down"||type==="action";
 if(s.id==="balance"&&(tap||type==="move"))s.control=clamp((x-180)/150,-1,1);
 if(s.id==="jump"&&tap&&s.y>=319)s.vy=-365;
 if(s.id==="slalom"&&(tap||type==="move"))s.x=clamp(x,25,335);
 if(s.id==="marmot"&&tap&&s.hole>=0){
  const i=Math.round((y-130)/105)*3+Math.round((x-70)/110);
  if(i===s.hole&&dist(x,y,70+(i%3)*110,130+Math.floor(i/3)*105)<48){if(s.owl)hit(s,"Eulen in Ruhe lassen");else{s.score++;say(s,"Foto im Kasten");}s.hole=-1;}
 }
 if(s.id==="pack"){
  if(type==="action"&&s.selected>=0){const p=s.pieces[s.selected];if(!p.placed){p.cells=p.cells.map(([a,b])=>[-b,a]);const minX=Math.min(...p.cells.map(c=>c[0])),minY=Math.min(...p.cells.map(c=>c[1]));p.cells=p.cells.map(([a,b])=>[a-minX,b-minY]);}}
  if(type==="down"){
   if(y>=320){const i=Math.floor((x-15)/110)+Math.floor((y-320)/50)*3;if(i>=0&&i<6&&!s.pieces[i].placed)s.selected=i;}
   else if(x>=60&&x<300&&y>=50&&y<290){
    const col=Math.floor((x-60)/60),row=Math.floor((y-50)/60),at=row*4+col;
    if(s.board[at]>=0){const i=s.board[at];s.board=s.board.map(v=>v===i?-1:v);s.pieces[i].placed=false;s.selected=i;}
    else if(s.selected>=0){const i=s.selected,p=s.pieces[i];const cells=p.cells.map(([a,b])=>[col+a,row+b]);
     if(cells.every(([a,b])=>a>=0&&a<4&&b>=0&&b<4&&s.board[b*4+a]<0)){cells.forEach(([a,b])=>s.board[b*4+a]=i);p.placed=true;s.selected=s.pieces.findIndex(p=>!p.placed);say(s,"Passt hinein");}
     else say(s,"Hier passt es noch nicht",false);
    }s.score=s.board.filter(v=>v>=0).length;
   }
  }
 }
 if(s.id==="stone"&&!s.flying){
  if(type==="down"&&dist(x,y,s.x,s.y)<45){s.drag=true;s.dx=x;s.dy=y;}
  if(type==="move"&&s.drag){s.dx=x;s.dy=y;}
  if(type==="up"&&s.drag){s.drag=false;s.vx=clamp((s.x-x)*3,-360,360);s.vy=clamp((s.y-y)*3,-480,180);s.flying=true;}
 }
 if(s.id==="bridge"&&type==="down"&&!s.preview){
  const col=Math.round((x-80)/100),row=Math.round((y-195)/100),i=row*3+col;
  if(col>=0&&col<3&&row>=0&&row<2&&dist(x,y,80+col*100,195+row*100)<43){
   s.lit=i;
   if(i===s.seq[s.index]){s.index++;say(s,"Richtig");if(s.index===s.seq.length){s.score++;s.round++;if(s.score<s.goal)sequence(s);}}
   else {hit(s,"Folge noch einmal merken");sequence(s);}
  }
 }
 if(s.id==="tune"&&(tap||type==="move"))s.p=clamp((x-40)/280,0,1);
 if(s.id==="slide"&&type==="down"){
  const col=Math.floor((x-54)/84),row=Math.floor((y-60)/84),i=row*3+col,b=s.board.indexOf(0);
  if(col>=0&&col<3&&row>=0&&row<3&&Math.abs(col-b%3)+Math.abs(row-Math.floor(b/3))===1){[s.board[i],s.board[b]]=[s.board[b],s.board[i]];s.score=s.board.filter((v,i)=>v===i+1).length;say(s,"Teil verschoben");}
 }
 if(s.id==="weather"&&tap&&s.cool===0){
  if(Math.abs(s.p-s.target)<.11-s.level*.022){s.score++;say(s,"Perfektes Wetter");s.cool=.65;s.target=.18+rng(s)*.64;}
  else hit(s,"Zu früh oder zu spät");
 }
 if(s.id==="rope"){
  const last=s.points[Math.floor(s.score)];
  if(type==="down"&&dist(x,y,...last)<32){s.drawing=true;s.path=[...s.path,last];}
  if(type==="move"&&s.drawing){
   const from=s.path[s.path.length-1],r=s.rock,n=Math.max(1,Math.ceil(dist(x,y,...from)/5));
   let blocked=false;for(let i=1;i<=n;i++){const xx=from[0]+(x-from[0])*i/n,yy=from[1]+(y-from[1])*i/n;if(xx>r.x-5&&xx<r.x+r.w+5&&yy>r.y-5&&yy<r.y+r.h+5)blocked=true;}
   if(blocked){hit(s,"Seil am Felsen");s.drawing=false;s.score=0;s.path=[s.points[0]];}
   else{if(s.path.length<400)s.path.push([x,y]);const next=s.points[s.score+1];if(next&&dist(x,y,...next)<25){s.score++;s.path.push(next);say(s,"Gesichert");}}
  }
  if(type==="up"||type==="cancel"){s.drawing=false;s.path=s.path.slice(0,400);}
 }
 if(s.id==="flowers"&&type==="down"){
  const col=Math.round((x-60)/80),row=Math.round((y-130)/75),i=row*4+col;
  if(col>=0&&col<4&&row>=0&&row<4&&dist(x,y,60+col*80,130+row*75)<32){if(s.field[i]===s.target){s.score++;say(s,"Gefunden");flowers(s);}else hit(s,"Andere Blüte gesucht");}
 }
 if(s.id==="serve"&&type==="down"){
  const col=x<180?0:1,row=y<300?0:1,i=row*2+col;
  if(y>=210&&y<390){if(i===s.order[s.index]){s.index++;say(s,"Liegt im Korb");if(s.index>=s.order.length){s.score++;order(s);}}else{s.index=0;hit(s,"Reihenfolge beachten");}}
 }
 if(s.id==="pipes"&&type==="down"){
  const col=Math.floor((x-52)/64),row=Math.floor((y-65)/64),i=row*4+col;
  if(col>=0&&col<4&&row>=0&&row<4){s.board[i]=rotateMask(s.board[i]);flow(s);say(s,"Rohr gedreht");}
 }
 if(s.id==="flight"){if(type==="down"||type==="action")s.held=true;if(type==="up"||type==="cancel")s.held=false;}
 if(type==="cancel"){if(s.id==="stone")s.drag=false;if(s.id==="balance")s.control=0;}
 winCheck(s);return s;
}

