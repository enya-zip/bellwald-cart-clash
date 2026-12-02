
import assert from "node:assert/strict";
import {games,createMini,inputMini,updateMini,rotateMask} from "../public/mini-rules.js";
const tick=(s,n=1)=>{for(let i=0;i<n&&s.phase==="playing";i++)updateMini(s,1/60);};
const tap=(s,x,y)=>inputMini(s,"down",x,y);
const results=[];
for(const g of games){
 const s=createMini(g.id,1,9357);
 if(g.id==="pack"){
  const spots=[[0,0],[2,0],[3,1],[0,3],[3,3],[0,2]];
  spots.forEach(([x,y],i)=>{tap(s,50+i%3*110,340+Math.floor(i/3)*50);tap(s,75+x*60,65+y*60);});
 }
 else if(g.id==="rope"){tap(s,...s.points[0]);for(const p of s.points.slice(1))inputMini(s,"move",...p);inputMini(s,"up");}
 else if(g.id==="slide"){
  // A* solves the shuffled board using only legal neighbouring-tile taps.
  const start=s.board.join(""),goal="123456780",open=[{key:start,g:0,path:[]}],visited=new Map([[start,0]]);
  const h=k=>[...k].reduce((n,v,i)=>v==="0"?n:n+Math.abs(i%3-(Number(v)-1)%3)+Math.abs(Math.floor(i/3)-Math.floor((Number(v)-1)/3)),0);
  let solution=null;
  while(open.length){open.sort((a,b)=>(a.g+h(a.key))-(b.g+h(b.key)));const a=open.shift();if(a.key===goal){solution=a.path;break;}const at=a.key.indexOf("0");
   for(const n of [at-3,at+3,at%3?at-1:-1,at%3<2?at+1:-1].filter(v=>v>=0&&v<9)){
    const arr=[...a.key];[arr[at],arr[n]]=[arr[n],arr[at]];const key=arr.join(""),cost=a.g+1;if(cost<(visited.get(key)??Infinity)){visited.set(key,cost);open.push({key,g:cost,path:[...a.path,n]});}
   }
  }
  assert.ok(solution,"slide puzzle solvable");for(const i of solution)tap(s,54+i%3*84+42,60+Math.floor(i/3)*84+42);
 }
 else if(g.id==="pipes"){
  const solution={0:10,1:10,2:12,6:5,10:9,9:6,13:3,14:10,15:10};
  for(const [k,v]of Object.entries(solution)){const i=Number(k);for(let n=0;n<4&&s.board[i]!==v;n++)tap(s,52+i%4*64+32,65+Math.floor(i/4)*64+32);}
 }
 else for(let n=0;n<9000&&s.phase==="playing";n++){
  if(g.id==="balance")inputMini(s,"move",180+Math.max(-1,Math.min(1,-s.tilt*2-s.v*1.5))*150);
  if(g.id==="jump"&&s.y>=319&&s.items.some(o=>!o.done&&o.x>90&&o.x<158))inputMini(s,"action");
  if(g.id==="slalom"){const o=s.items.find(o=>!o.done);if(o)inputMini(s,"move",o.x,330);}
  if(g.id==="marmot"&&s.hole>=0&&!s.owl)tap(s,70+s.hole%3*110,130+Math.floor(s.hole/3)*105);
  if(g.id==="stone"&&!s.flying){tap(s,180,330);inputMini(s,"move",180-(s.tx-180)*2/3,330-(s.ty-330)*2/3);inputMini(s,"up",180-(s.tx-180)*2/3,330-(s.ty-330)*2/3);}
  if(g.id==="bridge"&&!s.preview){const i=s.seq[s.index];tap(s,80+i%3*100,195+Math.floor(i/3)*100);}
  if(g.id==="tune")inputMini(s,"move",40+s.target*280,280);
  if(g.id==="weather"&&!s.cool&&Math.abs(s.p-s.target)<.04)inputMini(s,"action");
  if(g.id==="flowers"){const i=s.field.indexOf(s.target);tap(s,60+i%4*80,130+Math.floor(i/4)*75);}
  if(g.id==="serve"){const i=s.order[s.index];tap(s,i%2?260:90,i<2?250:340);}
  if(g.id==="flight"){const next=s.items.find(o=>o.x>60),y=next?next.y:210;inputMini(s,s.y+s.vy*.25>y?"down":"up");}
  tick(s);
 }
 assert.equal(s.phase,"won",g.id+" should be completable: "+JSON.stringify({score:s.score,hearts:s.hearts,time:s.time}));
 results.push({id:g.id,seconds:Math.round(s.limit-s.time),hearts:s.hearts});
 for(let level=0;level<3;level++){
  const idle=createMini(g.id,level,1);for(let i=0;i<12000&&idle.phase==="playing";i++)updateMini(idle,.05);assert.equal(idle.phase,"lost",g.id+" idle game must end");
 }
}
assert.equal(new Set(games.map(g=>g.id)).size,15);
const pack=createMini("pack");tap(pack,75,65);const prior=pack.score;tap(pack,165,340);tap(pack,75,65);assert.ok(pack.score<prior,"packed item can be removed");
const rope=createMini("rope");tap(rope,...rope.points[0]);inputMini(rope,"move",170,175);assert.equal(rope.hearts,2,"rope cannot tunnel through rock");
const weather=createMini("weather");weather.p=0;weather.target=.8;inputMini(weather,"action");assert.equal(weather.hearts,2);
const flight=createMini("flight");inputMini(flight,"down");inputMini(flight,"cancel");assert.equal(flight.held,false);
console.log(JSON.stringify({status:"passed",games:results}));

