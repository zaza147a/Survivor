// See rAthena 1c330583 pc_checkskill_summoner and twRO 5054, 5435, 5436, 5447.
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {runInNewContext} from "node:vm";
import test from "node:test";
import {traitBonuses} from "./survivor-ro-job-progress.mjs";
const read=file=>readFileSync(new URL(file,import.meta.url),"utf8");
const upper=JSON.parse(read("survivor-upper.json")),skills={};
const engine=runInNewContext([
 read("survivor-skill-hp.js"),read("survivor-renewal-skills.js"),read("survivor-upper.js"),read("survivor-druid.js"),
 read("prepare-solo-site.py").match(/function survivorCriticalEnabled\(game,key\)\{[\s\S]*?\n\}/)[0],
 `survivorRegisterUpper();
 ({survivorUpperApply,survivorUpperDerived,survivorUpperReady,survivorUpperResolve,upperCastArea,
  survivorResolveSongs,survivorCriticalEnabled,doramLandTrigger,upperIncoming,survivorUsesSupportChannel})`
].join("\n"),{
 survivorUpperData:upper,survivorSkillCatalog:{renewal:skills},survivorWeaponAttackKeys:new Set(),we:{bash:{}},
 re:{icons:new Set(),strs:new Map()},traitBonuses,ge:()=>.99
});
const row=k=>skills[upper[k].id];
const base={POW:0,SPL:0,CON:0,STA:0,WIS:0,CRT:0};
function fixture(ranks={},buffs={},traits=base){
 const gear=Object.freeze({matkRate:30,rangedDamage:17}),ctx={level:237,jobLevel:47,weaponType:"Fist",
  upperRanks:ranks,damageRates:gear,traits:traitBonuses(null,traits),traitValues:traits,castHeal:{healRate:1+traits.CRT/100}};
 const g={time:0,hp:10000,player:{},loadout:{},weapons:[],tasks:[],survivorRenewalBuffs:new Map(),survivorPermanentSkills:new Set(),
  schedule(t,f){this.tasks.push([this.time+t,f])},addBuff(){},healPlayer(n){this.healed=n},
  recomputeStats(){
   const d={hit:504,flee:418,criticalTenths:0,perfectFleeTenths:0,hardDef:0,hardMdef:0};
   this.stats={agi:50,int:76,atk:100,matk:198,maxHp:10000,speedMult:1,
    ext:{renewalLoadout:ctx,renewalDerived:d,upper:{},renewalConditional:{baseAtk:0}}};
   for(const [key,rank] of Object.entries(buffs))engine.survivorUpperApply(this.stats,row(key),rank);
   for(const b of this.survivorRenewalBuffs.values())if(b.until>this.time)b.apply(this.stats);
   engine.survivorUpperDerived(this.stats,ctx);
  },
  advance(t){
   this.time=t;
   const due=this.tasks.filter(([at])=>at<=t);
   this.tasks=this.tasks.filter(([at])=>at>t);
   for(const [,f] of due)f();
  }};
 g.recomputeStats();
 return g;
}
test("Doram branches use seven learned ranks, threshold 19/20 and no stacking on refresh",()=>{
 const effects={SU_POWEROFLAND:1,SU_POWEROFLIFE:1,SU_POWEROFSEA:1,SU_ARCLOUSEDASH:5,SU_BUNCHOFSHRIMP:5};
 for(const n of [4,5]){
  const ranks={ro_su_sv_stemspear:5,ro_su_cn_meteor:5,ro_su_sv_roottwist:5,ro_su_meowmeow:n,
   ro_su_pickypeck:5,ro_su_scaroftarou:5,ro_su_arclousedash:5,ro_su_hiss:n,
   ro_su_freshshrimp:5,ro_su_tunabelly:5,ro_su_bunchofshrimp:5,ro_su_grooming:n};
  const g=fixture(ranks,effects),s=g.stats;
  for(let i=0;i<2;i++){
   const c=s.ext.renewalLoadout;
   assert.equal(c.damageRates.matkRate,n===5?60:40);
   assert.equal(c.damageRates.rangedDamage,n===5?47:27);
   assert.equal(c.damageRates.atkRate,10);
   assert.equal(c.castHeal.healRate,n===5?1.3:1.1);
   assert.equal(s.maxHp,n===5?14000:11000);
   assert.equal(s.int,96);
   engine.survivorUpperDerived(s,c);
  }
  assert.equal(fixture(ranks).stats.ext.renewalLoadout.damageRates.matkRate,30);
 }
});
test("Land Spirit timers are independent and an expired callback cannot remove a renewed bonus",()=>{
 const off=fixture(),g=fixture({ro_su_spiritofland:1,ro_su_sv_stemspear:5});
 engine.doramLandTrigger(off,"SU_NYANGGRASS");
 assert.equal(off.stats.ext.upperMatk,0);
 engine.doramLandTrigger(g,"SU_NYANGGRASS");
 engine.doramLandTrigger(g,"SU_CN_POWDERING");
 engine.doramLandTrigger(g,"SU_SV_STEMSPEAR");
 assert.equal(g.stats.ext.upperMatk,237);
 assert.equal(g.stats.ext.renewalConditional.baseAtk,0);
 assert.equal(g.stats.ext.renewalDerived.perfectFleeTenths,197);
 assert.equal(g.stats.speedMult,2);
 g.advance(2);
 engine.doramLandTrigger(g,"SU_SV_ROOTTWIST");
 g.advance(3);
 assert.equal(g.stats.ext.upperMatk,237);
 assert.equal(g.stats.speedMult,1);
 assert.equal(g.stats.ext.renewalDerived.perfectFleeTenths,0);
 g.advance(5); assert.equal(g.stats.ext.upperMatk,0);
 engine.doramLandTrigger(g,"SU_CN_METEOR");
 const e={def:{},x:5,y:0};
 engine.upperIncoming(g,e,100,false,true,false,true,"neutral");
 assert.equal(g.tasks.length,1);
 engine.upperIncoming(g,e,100,false,true,true,true,"neutral");
 engine.upperIncoming(g,e,100,true,false,false,false,"fire");
 assert.equal(g.tasks.length,3);
 e.dead=true;g.advance(8);assert.equal(g.tasks.length,0);
});
test("Communion requires a link, unlocks claw crit and Howling range and preserves CRT plus H.PLUS",()=>{
 const off=fixture(),s=row("SH_TEMPORARY_COMMUNION"),howl=row("SH_HOWLING_OF_CHUL_HO");
 assert.equal(engine.survivorUpperReady(off,s,5),false);
 assert.equal(engine.survivorCriticalEnabled(off,"SH_CHUL_HO_SONIC_CLAW"),false);
 assert.equal(engine.upperCastArea(off,howl,7),4);
 for(const type of ["chul_ho","hyun_rok","ki_sul"]){
  const ranks={["ro_sh_commune_with_"+type]:1,ro_sh_mystical_creature_mastery:10};
  const bare=fixture(ranks);
  assert.equal(engine.survivorUpperReady(bare,s,5),true);
  assert.equal(engine.survivorCriticalEnabled(bare,"SH_CHUL_HO_SONIC_CLAW"),type==="chul_ho");
  const g=fixture(ranks,{SH_MARINE_FESTIVAL_OF_KI_SUL:5,SH_TEMPORARY_COMMUNION:5},{...base,CRT:8});
  g.survivorRenewalBuffs.set(s.id,{until:Infinity});
  assert.equal(engine.survivorCriticalEnabled(g,"SH_CHUL_HO_SONIC_CLAW"),true);
  assert.equal(engine.upperCastArea(g,howl,7),5);
  const {renewalDerived:d,renewalLoadout:c}=g.stats.ext;
  assert.equal(d.hit,524);assert.equal(d.flee,438);
  assert.equal(c.traitValues.CRT,18);assert.equal(c.traits.hplus,33);
  assert.equal(c.castHeal.healRate,1.33);
  g.hp=4000;
  const water=row("SH_KI_SUL_WATER_SPRAYING");
  assert.ok(engine.survivorUpperResolve(g,{id:water.id,rank:7},water,{}));
  assert.equal(g.healed,Math.floor((4500*1.5+380)*133*237/10000));
 }
});
test("Dispel and shrimp heal use support actions without refreshing the permanent stat buff",()=>{
 const g=fixture({},{SU_GROOMING:5,SU_BUNCHOFSHRIMP:5});
 for(const key of ["SU_GROOMING","SU_PURRING","SU_BUNCHOFSHRIMP"]){
  const s=row(key),w={id:s.id,rank:5};
  assert.ok(engine.survivorUsesSupportChannel(s.id));
  g.survivorPermanentSkills.add(s.id);g.survivorRenewalBuffs.set(s.id,{until:Infinity});
  assert.equal(engine.survivorUpperReady(g,s,5),false);
  if(key==="SU_BUNCHOFSHRIMP")g.hp=6000;
  else g.survivorPlayerStatuses={poison:4,bleeding:2,curse:8};
  assert.ok(engine.survivorUpperResolve(g,w,s,{}));
  if(key==="SU_BUNCHOFSHRIMP")assert.equal(g.healed,930);
  else assert.deepEqual(g.survivorPlayerStatuses,{curse:8});
  assert.equal(g.survivorRenewalBuffs.get(s.id).until,Infinity);
 }
});
test("Soul choice respects order. Powerful Faith and Nature Logic affect only their advertised pools",()=>{
 const ids=["ro_sp_soulshadow","ro_sp_soulfairy","ro_sp_soulgolem","ro_sp_soulfalcon"];
 for(const start of ids){
  const {active,blocked}=engine.survivorResolveSongs({[start]:5,...Object.fromEntries(ids.map(id=>[id,5]))});
  assert.deepEqual(Object.keys(active),[start]);
  assert.equal(Object.keys(blocked).length,3);
 }
 const faith=fixture({},{IQ_POWERFUL_FAITH:5}).stats.ext;
 assert.equal(faith.renewalConditional.baseAtk,30);assert.equal(faith.renewalLoadout.traits.patk,15);
 assert.equal(faith.renewalLoadout.traits.smatk,0);
 const g=fixture(),s=g.stats;
 s.ext.upper.druid={6548:10};
 engine.survivorUpperDerived(s,s.ext.renewalLoadout);
 assert.equal(s.ext.upperMatk,70);assert.equal(s.ext.renewalConditional.baseAtk,0);
});
