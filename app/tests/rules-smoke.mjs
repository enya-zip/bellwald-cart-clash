import assert from "node:assert/strict";
import {meta,setup,validateAction,applyAction,isGameOver} from "../src/logic.js";
assert.equal(meta.maxPlayers,1);
const base=setup(["p"]),snapshot=JSON.stringify(base);
let s=applyAction(base,"p",{type:"start",mode:"race"});
assert.equal(JSON.stringify(base),snapshot);
assert.equal(validateAction(s,"intruder",{type:"tick",steer:0,turbo:false}).ok,false);
for(const steer of [NaN,Infinity,2,-2,"0"])assert.equal(validateAction(s,"p",{type:"tick",steer,turbo:false}).ok,false);
const paused=applyAction(s,"p",{type:"pause"});assert.strictEqual(applyAction(paused,"p",{type:"tick",steer:0,turbo:false}),paused);
const play=(mode)=>{let t=applyAction(setup(["p"]),"p",{type:"start",mode});
 for(let i=0;i<6000&&!isGameOver(t).over;i++){
 const obj=t.objects[t.cursor];let target=0;
 if(obj&&obj.z-t.distance<90){target=obj.kind==="rock"?(obj.x>0?-.64:.64):obj.x;}
 const curve=Math.cos(t.distance/180)*.10+Math.cos(t.distance/65)*.077;
 const steer=Math.max(-1,Math.min(1,(target-t.x)*4+curve*t.speed*.025/1.55));
 t=applyAction(t,"p",{type:"tick",steer,turbo:t.energy>=55});
 }return t;};
const won=play("race"),won2=play("race");assert.equal(won.phase,"won");assert.deepEqual(won,won2);assert.ok(won.coins>0);assert.ok(won.drifts>0);assert.ok(won.shortcuts>0);
const tr=play("training");assert.equal(tr.phase,"won");assert.equal(tr.hearts,3);
const hit=applyAction({...s,objects:[{id:0,z:.1,x:s.x,kind:"rock"}]},"p",{type:"tick",steer:0,turbo:false});assert.equal(hit.hearts,2);
const inv=applyAction({...s,invincible:1,objects:[{id:0,z:.1,x:s.x,kind:"rock"}]},"p",{type:"tick",steer:0,turbo:false});assert.equal(inv.hearts,3);
assert.equal(applyAction({...s,hearts:1,objects:[{id:0,z:.1,x:s.x,kind:"rock"}]},"p",{type:"tick",steer:0,turbo:false}).phase,"lost");
assert.equal(applyAction({...s,time:.001},"p",{type:"tick",steer:0,turbo:false}).phase,"lost");
assert.ok(Number.isFinite(won.score));console.log(JSON.stringify({tests:"passed",raceSeconds:won.elapsed,coins:won.coins,score:won.score,shortcuts:won.shortcuts,hearts:won.hearts,trainingSeconds:tr.elapsed}));


// Regression: steering must have a quick, progressive response and settle after release.
const steerRun=(steer,frames)=>{let t=applyAction(setup(["p"]),"p",{type:"start",mode:"training"});for(let i=0;i<frames;i++)t=applyAction(t,"p",{type:"tick",steer,turbo:false});return t;};
const right=steerRun(1,45),left=steerRun(-1,45);
assert.ok(right.x-left.x>1.1,"steering changes the vehicle's world position");
let released=right;for(let i=0;i<30;i++)released=applyAction(released,"p",{type:"tick",steer:0,turbo:false});
assert.ok(Math.abs(released.vx)<.04,"lateral motion settles after release");
assert.equal(steerRun(1,300).x,1.35,"edge is bounded");
const gate=applyAction({...s,speed:35,objects:[{id:0,z:.1,x:s.x,kind:"gate"}]},"p",{type:"tick",steer:0,turbo:false});
assert.equal(gate.shortcuts,1);assert.ok(gate.distance-s.distance<1,"bonus gate cannot teleport vehicle");
assert.equal((await import("../public/rules.js")).applyAction.toString(),applyAction.toString(),"browser and source rules agree");
console.log("Steering, release, boundary and non-teleport regression checks passed.");
