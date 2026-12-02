import { SELF } from "cloudflare:test";
import { describe,expect,it } from "vitest";
async function open(room:string,id:string){
 const res=await SELF.fetch("https://game.test/ws/"+room,{headers:{Upgrade:"websocket"}});
 expect(res.status).toBe(101);const ws=res.webSocket;if(!ws)throw new Error("socket");ws.accept();
 const frames:any[]=[];ws.addEventListener("message",(e:MessageEvent)=>{try{frames.push(JSON.parse(String(e.data)));}catch{}});
 const next=async(pred:(x:any)=>boolean)=>{for(let i=0;i<100;i++){const f=frames.find(pred);if(f)return f;await scheduler.wait(10);}throw new Error("frame timeout");};
 ws.send(JSON.stringify({type:"join",playerId:id}));await next(f=>f.type==="state");return {ws,frames,next};
}
describe("Bellwald rooms",()=>{
 it("validates routes",async()=>{expect((await SELF.fetch("https://game.test/ws")).status).toBe(426);});
 it("seats one racer and refuses spectator actions",async()=>{
  const room="single-"+crypto.randomUUID();const p=await open(room,"racer");const s=await open(room,"watcher");
  const initial=await p.next(f=>f.type==="state");expect(initial.meta.game).toBe("Bellwald Cart Clash");expect(initial.status).toBe("playing");
  p.frames.length=0;p.ws.send(JSON.stringify({type:"action",action:{type:"start",mode:"race"}}));
  const started=await p.next(f=>f.view?.phase==="running");expect(started.view.time).toBe(90);
  s.frames.length=0;s.ws.send(JSON.stringify({type:"action",action:{type:"tick",steer:1,turbo:false}}));
  expect((await s.next(f=>f.type==="error")).error).toBe("spectators cannot act");
  p.frames.length=0;p.ws.send(JSON.stringify({type:"action",action:{type:"tick",steer:20,turbo:false}}));
  expect((await p.next(f=>f.type==="error")).error).toBe("state");
  p.ws.close();s.ws.close();
 });
});

