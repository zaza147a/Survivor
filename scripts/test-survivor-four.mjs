import test from "node:test";
import assert from "node:assert/strict";
import {capsuleGearEffects,capsuleFrontierActive} from "./survivor-capsule.mjs";
import frontier from "./survivor-frontier.json" with {type:"json"};
import depth from "./survivor-depth-gear.json" with {type:"json"};
const equipment=[...frontier,...depth];
const gear=(weapon,hat,r=12,grade="A")=>capsuleGearEffects({},
 [weapon,hat].filter(Boolean).map((itemId,i)=>({slot:i?"head_top":"weapon",inst:{itemId,refine:r,equipmentGrade:grade,cards:[]}})),{}).extra;
for(const [job,w,crown] of [["meister",620058,400977],["elemental_master",540110,400982],["troubadour",570087,400986],["night_watch",810049,400988]]){
 test(job+" 邊界雙 A 與精煉門檻",()=>{
   const proc=(...a)=>gear(...a).procs?.frontierSet;
   assert.deepEqual(proc(w,crown),{job,refine:12});
   assert.equal(proc(w,crown,11),undefined);
   assert.equal(proc(w,crown,12,"B"),undefined);
   assert.equal(proc(w),undefined);
   assert.equal(gear(w,crown).skills?.undefined,undefined);
   for(const item of equipment.filter(i=>i.upper===job&&i.effects?.length)){
     for(const [r,g] of [[0,""],[9,"C"],[12,"A"],[20,"A"]]){
       const result=gear(item.id,item.crown,r,g);
       JSON.stringify(result,(_,v)=>{if(typeof v==="number")assert.ok(Number.isFinite(v),item.id+" "+r);return v});
     }
   }
 });
}
test("魔力拳需要箭術、聖靈召喚 10 與套裝，移除常駐狀態時失效",()=>{
 const g={time:999,loadout:{survivorAttackRanks:{napalm:10,firebolt:1}},survivorRenewalBuffs:new Map([["ro_so_spellfist",{until:Infinity}]])};
 const ctx={capsuleProcs:gear(540110,400982).procs};
 assert.ok(capsuleFrontierActive(g,ctx));
 g.loadout.survivorAttackRanks.napalm=9;
 assert.ok(!capsuleFrontierActive(g,ctx));
 g.loadout.survivorAttackRanks.napalm=10;
 g.survivorRenewalBuffs.clear();
 assert.ok(!capsuleFrontierActive(g,ctx));
});
