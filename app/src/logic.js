export const meta={game:"Bellwald Cart Clash",minPlayers:1,maxPlayers:1};
const lanes=[-.64,.12,.62,-.18,.72,-.72,.32,-.42];
function objects(){const a=[];for(let i=0;i<82;i++){const kind=["coin","rock","coin","ramp","coin","gate","rock","coin"][i%8];a.push({id:i,z:100+i*36,x:lanes[(i*3+2)%8],kind});}return a;}
export function setup(players){return {players:[...players],phase:"ready",mode:"race",distance:0,x:0,speed:0,steer:0,vx:0,time:90,elapsed:0,tick:0,hearts:3,energy:20,boost:0,jump:0,invincible:0,score:0,coins:0,drifts:0,shortcuts:0,hits:0,cursor:0,goal:3000,objects:objects(),event:"",eventId:0};}
export function validateAction(s,id,a){
 if(!s.players.includes(id))return {ok:false,error:"player"};
 if(!a||typeof a!=="object")return {ok:false,error:"action"};
 if(a.type==="start"&&s.phase==="ready"&&(a.mode==="race"||a.mode==="training"))return {ok:true};
 if(a.type==="pause"&&s.phase==="running")return {ok:true};
 if(a.type==="resume"&&s.phase==="paused")return {ok:true};
 if(a.type==="tick"&&s.phase==="running"&&Number.isFinite(a.steer)&&Math.abs(a.steer)<=1&&typeof a.turbo==="boolean")return {ok:true};
 return {ok:false,error:"state"};
}
export function applyAction(s,id,a){
 if(!validateAction(s,id,a).ok)return s;
 if(a.type==="start")return {...s,phase:"running",mode:a.mode,goal:a.mode==="training"?800:3000,time:a.mode==="training"?35:90,speed:8};
 if(a.type==="pause")return {...s,phase:"paused"};
 if(a.type==="resume")return {...s,phase:"running"};
 const dt=1/60,n={...s,event:"",tick:s.tick+1,elapsed:s.elapsed+dt,time:Math.max(0,s.time-dt),boost:Math.max(0,s.boost-dt),jump:Math.max(0,s.jump-dt),invincible:Math.max(0,s.invincible-dt)};
 function event(name){n.event=name;n.eventId++;}
 if(a.turbo&&n.energy>=55&&n.boost===0){n.boost=2.8;n.energy-=55;event("boost");}
 const curve=Math.cos(s.distance/180)*.10+Math.cos(s.distance/65)*.077;
 n.steer=(s.steer||0)+(a.steer-(s.steer||0))*(1-Math.exp(-14*dt));
 const lateralTarget=n.steer*1.45*(.65+.35*Math.min(1,s.speed/38));
 n.vx=(s.vx||0)+(lateralTarget-(s.vx||0))*(1-Math.exp(-12*dt));
 n.x=Math.max(-1.35,Math.min(1.35,s.x+n.vx*dt-curve*s.speed*.012*dt));
 const off=Math.abs(n.x)>1.06;
 const target=off?17:n.boost>0?52:35+Math.min(s.elapsed/20,3);
 n.speed=s.speed+(target-s.speed)*Math.min(1,dt*3.2);
 n.distance=Math.min(n.goal,s.distance+n.speed*dt);
 const drifting=Math.abs(n.steer)>.22&&!off&&n.speed>25;
 if(drifting){n.energy=Math.min(100,n.energy+19*dt);n.drifts+=dt;n.score+=14*dt;}
 else n.energy=Math.min(100,n.energy+1.8*dt);
 n.score+=n.speed*dt*.45;
 while(n.cursor<n.objects.length&&n.objects[n.cursor].z<=n.distance){
  const o=n.objects[n.cursor++];const near=Math.abs(n.x-o.x);
  if(o.kind==="coin"&&near<.31){n.coins++;n.score+=100;n.energy=Math.min(100,n.energy+8);event("coin");}
  if(o.kind==="ramp"&&near<.38){n.jump=1.05;n.score+=160;n.energy=Math.min(100,n.energy+12);event("jump");}
  if(o.kind==="gate"&&near<.4){n.shortcuts++;n.score+=250;n.energy=Math.min(100,n.energy+18);event("shortcut");}
  if(o.kind==="rock"&&near<.31&&n.jump<=0&&n.invincible<=0){n.hearts-=n.mode==="training"?0:1;n.hits++;n.speed=12;n.invincible=1.65;n.energy=Math.max(0,n.energy-8);event("hit");}
 }
 if(n.distance>=n.goal){n.phase="won";n.score=Math.round(n.score+n.time*45+n.hearts*120);event("finish");}
 else if(n.hearts<=0||n.time<=0){n.phase="lost";n.score=Math.round(n.score);event("finish");}
 return n;
}
export function isGameOver(s){return s.phase==="won"||s.phase==="lost"?{over:true,winner:s.phase==="won"?s.players[0]:null}:{over:false};}
export function viewFor(s,id){return {...s,yourGame:s.players.includes(id)};}
