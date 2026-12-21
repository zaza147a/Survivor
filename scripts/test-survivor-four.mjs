import test from "node:test";
import assert from "node:assert/strict";
import {capsuleGearEffects,capsuleFrontierActive,capsuleProcStats} from "./survivor-capsule.mjs";
import frontier from "./survivor-frontier.json" with {type:"json"};
import depth from "./survivor-depth-gear.json" with {type:"json"};
const equipment=[...frontier,...depth];
const gear=(weapon,hat,r=12,grade="A")=>capsuleGearEffects({},
 [weapon,hat].filter(Boolean).map((itemId,i)=>({slot:i?"head_top":"weapon",inst:{itemId,refine:r,equipmentGrade:grade,cards:[]}})),{}).extra;
for(const [job,w,crown] of [["meister",620058,400977],["elemental_master",540110,400982],["troubadour",570087,400986],["trouvere",580087,400986],["night_watch",810049,400988]]){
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

test("邊界舞靈皮鞭與天籟小提琴全精煉、評級與冠冕效果一致",()=>{
 const fx=(id,refine,equipmentGrade,crown)=>capsuleGearEffects({},[
  {slot:"weapon",inst:{itemId:id,refine,equipmentGrade,cards:[]}},
  ...(crown?[{slot:"head_top",inst:{itemId:400986,refine,equipmentGrade,cards:[]}}]:[])
 ],{});
 for(let r=0;r<=20;r++)for(const grade of ["","D","C","B","A"])for(const hat of [false,true]){
  const violin=fx(570087,r,grade,hat);
  for(const effect of [violin.extra,violin.extra.procs]){
   if(effect?.depthWeapon===570087)effect.depthWeapon=580087;
  }
  const set=violin.extra.procs?.frontierSet;
  if(set)set.job="trouvere";
  assert.deepEqual(fx(580087,r,grade,hat),violin);
 }
 const {rates,special,extra}=fx(580087,12,"A",false);
 assert.equal(extra.atk,150);
 assert.equal(special.patk,37);
 assert.deepEqual(rates,{atkRate:6,hitDamage:15,rangedDamage:25});
 assert.deepEqual(extra.skills,{TR_RHYTHMSHOOTING:70,TR_ROSEBLOSSOM:25});
});

test("舞靈皮鞭與冠冕雙 A +12，神秘交響曲常駐期間追加與小提琴相同的效果",()=>{
 for(const id of [570087,580087]){
  const stats={ext:{renewalLoadout:{capsuleProcs:gear(id,400986).procs}}};
  const game={time:610,survivorRenewalBuffs:new Map([["ro_tr_mystic_symphony",{until:Infinity}]])};
  capsuleProcStats(game,stats,()=>({}));
  const {skillWeapons,damageRates}=stats.ext.renewalLoadout;
  assert.equal(skillWeapons.skills.TR_ROSEBLOSSOM,20);
  assert.equal(skillWeapons.skills.WM_SEVERE_RAINSTORM,1050);
  assert.equal(skillWeapons.cooldowns.WM_SEVERE_RAINSTORM,-1500);
  assert.equal(damageRates.hitDamage,24);
  assert.equal(damageRates.rangedDamage,96);
 }
});
