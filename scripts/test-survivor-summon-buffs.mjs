// Renewal 1c330583, src/map/skill.cpp, battle.cpp, status.cpp and db/re/elemental_db.yml.
// Overdrive Protocol is the kRO 285 skill 6610. Test real strikes and spell settlement.
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {createContext,runInContext} from "node:vm";
import {soloSettings} from "./survivor-solo-controls.mjs";
import {twMagic,twStatusMatk} from "./survivor-taiwan-renewal.mjs";
const read=f=>readFileSync(new URL(f,import.meta.url),"utf8");
const rows=JSON.parse(read("survivor-upper.json")),catalog=JSON.parse(read("survivor-job-skills.json"));
const site=read("prepare-solo-site.py");
const extract=name=>site.match(new RegExp("function "+name+"\\([\\s\\S]*?\\n\\}"))[0];
const q=createContext({
 survivorSkillCatalog:catalog,survivorUpperData:rows,survivorWeaponAttackKeys:new Set(),
 we:{bash:{}},re:{icons:new Set(),strs:new Map()},survivorOriginalEquipment:{},ge:()=>.5,coffeePlayImpact(){},survivorSkillFx:{},
 survivorMonsterCatalog:{},survivorMonsterMapping:{},renewalMonsterRecord:e=>e.def,
 twMagic,twStatusMatk,renewalCanonicalElement:e=>e,survivorOutgoingRate:()=>100,
 survivorEffectiveMonsterStats:(_,e)=>e.def,survivorFourElementBonus:()=>0,renewalTargetDefensePenetration:()=>0,
 capsuleMagicPoison:()=>1,capsuleWindBonus:()=>0,survivorCrystalElementBonus:()=>0,survivorTaiwanRunDamageMultiplier:()=>1
});
runInContext([read("survivor-skill-hp.js"),read("survivor-renewal-skills.js"),read("survivor-upper.js"),
 extract("survivorCriticalEnabled"),extract("survivorTaiwanMagicDamage"),"survivorRegisterUpper()"].join("\n"),q);
Object.assign(q,{survivorOutgoingRate:()=>100,survivorEffectiveMonsterStats:(_,e)=>e.def,survivorEnemyElementOverride:()=>null});
const skills=catalog.renewal;
const target={def:{boss:true,Race:"Plant",Class:"Boss",Size:"Large",Element:"Neutral",hardMdef:0,softMdef:0},x:40,y:0,hp:1e9};
function fixture(ranks={},weaponType="Staff"){
 const ctx={complete:true,level:200,jobLevel:50,weaponType,upperRanks:ranks,traits:{},traitValues:{CON:30},
  affinityRates:{magicAttackElement:{fire:20}},damageRates:{}};
 const g={time:0,player:{x:0,y:0},charExp:{level:200,jobLevel:50},basicAttack:"normal",weaponBasic:"normal",
  loadout:{survivorAttackRanks:{...ranks}},survivorRenewalBuffs:new Map(),weapons:[],survivorMado:"on",hits:[],queue:[],healed:0,
  schedule(t,fn){this.queue.push(fn)},enemiesInRadius:()=>[target],healPlayer(n){this.healed+=n},
  damageEnemy(e,n,h){assert.ok(n>0);this.hits.push({...h,n});return n},
  flush(){while(this.queue.length)this.queue.shift()();return this.hits.splice(0)},
  strike(key,rank=1){const skill=skills[rows[key].id];q.upperStrike(this,{id:skill.id,mod:()=>({})},skill,rank,[target],target,96,target);return this.flush()},
  proc(roll,h={}){q.survivorBlitzBeatProc(this,target,{src:this.basicAttack,...h},1,()=>roll);return this.flush()},
  choose(id){assert.ok(q.survivorSelectAttackElement(this,"spirit",id),id)},
  recomputeStats(){
   const s=this.stats={int:100,dex:0,luk:30,str:0,agi:0,maxHp:10000,speedMult:1,regen:100,matk:100,atk:100,atkRanged:100,
    ext:{renewalLoadout:ctx,renewalDerived:{hit:100,flee:200,hardDef:100},renewalConditional:{baseAtk:0}}};
   q.survivorRenewalStats(this,s);
   q.survivorUpperDerived(s,ctx);
  }};
 g.recomputeStats();
 return g;
}
for(const twin of [false,true])for(const infinity of [false,true]){
 const g=fixture({},"2hAxe");
 if(twin)g.survivorRenewalBuffs.set(rows.MT_SUMMON_ABR_DUAL_CANNON.id,{until:Infinity});
 if(infinity)g.survivorRenewalBuffs.set(rows.MT_SUMMON_ABR_INFINITY.id,{until:Infinity});
 for(const key of ["NC_BOOSTKNUCKLE","NC_VULCANARM","NC_ARMSCANNON","MT_OVERDRIVE_PROTOCAL"]){
  const overdrive=key==="MT_OVERDRIVE_PROTOCAL";
  assert.ok(q.survivorUpperReady(g,skills[rows[key].id],1),key);
  const hits=g.strike(key);
  assert.equal(hits.length,(twin?2:1)*(overdrive?2:1),key);
  assert.ok(hits.every(h=>h.n===hits[0].n));
 }
 assert.equal(q.survivorCriticalEnabled(g,"MT_OVERDRIVE_PROTOCAL"),infinity);
}
const all={ro_so_el_control:2};
for(const s of Object.values(rows))if(/^(SO_SUMMON_|EM_SUMMON_ELEMENTAL_)/.test(s.key)){
 all[s.id]=s.max;
 for(let i=1;i<=s.max;i++)assert.doesNotMatch(q.survivorUpperDescription(skills[s.id],i),/undefined|NaN/);
}
const g=fixture(all);
const options=q.survivorElementOptions(g,"spirit");
assert.equal(options.length,30);
for(const id of options){
 const saved=soloSettings({expeditions:{a:{spirit:id}}}).expeditions.a;
 assert.equal(saved.spirit,id);
 if(id!=="none")assert.doesNotMatch(q.survivorSpiritLabel(id),/undefined/);
 q.survivorRestoreAttackElements(g,saved);
 assert.equal(g.survivorElementalSpirit,id);
}
const novice=fixture({ro_so_summon_agni:1,ro_so_el_control:1});
for(const id of ["fire2","fire2_guard","high_fire","earth","water3_guard"])assert.equal(q.survivorSelectAttackElement(novice,"spirit",id),false);
novice.survivorElementalSpirit="high_fire";
novice.recomputeStats();assert.equal(novice.survivorElementalSpirit,"none");
assert.equal(novice.stats.ext.upper?.elemental,undefined);
for(const spirit of [null,"water4","high_fire2","fire_guard","earth3_guard",["fire"]])
 assert.equal(soloSettings({expeditions:{a:{spirit}}}).expeditions.a.spirit,undefined);
const wave=()=>g.strike("SO_PSYCHIC_WAVE",5)[0];
g.choose("none");
const ordinary=wave();
for(const e of ["fire","water","earth","wind"]){
 for(let n=1;n<=3;n++){
  g.choose(e+(n>1?n:""));
  const {ext,maxHp}=g.stats;
  assert.equal(ext.renewalConditional.baseAtk,e==="fire"?60*n:0);
  assert.equal(ext.upperMatk,e==="water"?40*n:0);
  assert.equal(ext.spiritAspd??0,e==="wind"?5:0);
  assert.equal(q.survivorFixedCastMs(g,{fixed:1500},1),e==="wind"?500:1500);
  assert.equal(maxHp,e==="earth"?10000+500*n:10000);
  const h=wave();
  assert.equal(h.element,n===2?e:ordinary.element);
  assert.equal(h.n,ordinary.n+(n===2?40:0));
 }
 g.choose(e+"2_guard");
 assert.equal(g.stats.ext.renewalLoadout.affinityRates.resistElement[e],100);
 assert.equal(wave().element,ordinary.element);
}
for(const e of ["fire","water","wind","earth","poison"]){
 const id="high_"+e;
 g.choose(id);
 const magic=g.stats.ext.renewalLoadout.affinityRates.magicAttackElement;
 assert.equal(magic[e],e==="fire"?30:10);
 assert.equal(wave().element,e);
 assert.equal(g.strike("EM_ELEMENTAL_BUSTER")[0].element,e);
 const cloud=g.strike("SO_CLOUD_KILL")[0].n;
 g.choose(id+"_guard");
 assert.equal(g.stats.ext.renewalLoadout.affinityRates.magicAttackElement[e],magic[e]);
 assert.equal(g.stats.ext.renewalLoadout.affinityRates.resistElement[e],100);
 assert.equal(wave().element,ordinary.element);
 assert.equal(g.strike("EM_ELEMENTAL_BUSTER")[0].element,e);
 assert.equal(cloud,g.strike("SO_CLOUD_KILL")[0].n*(e==="poison"?16:1));
}
g.choose("earth_guard");assert.equal(g.stats.maxHp,12000);assert.equal(g.stats.ext.renewalDerived.hardDef,133);
g.choose("wind_guard");assert.equal(g.stats.speedMult,2);assert.equal(g.stats.ext.renewalDerived.flee,300);
g.choose("water_guard");g.time=9;q.upperSpiritHealing(g);assert.equal(g.healed,0);
g.time=10;q.upperSpiritHealing(g);assert.equal(g.healed,1000);
g.choose("none");g.time=20;q.upperSpiritHealing(g);assert.equal(g.healed,1000);
assert.equal(g.stats.ext.renewalLoadout.affinityRates.magicAttackElement.fire,20);
const fireHit={src:"firebolt",element:"fire",survivorAttackKind:"magic",survivorTaiwanRatio:1};
const fireDamage=()=>q.survivorTaiwanMagicDamage(g,target,fireHit);
assert.equal(fireDamage(),252);
g.choose("fire");assert.equal(fireDamage(),283);
g.choose("high_fire");assert.equal(fireDamage(),273);
assert.equal(g.proc(.07).length,0);
const fire=g.proc(.069);assert.equal(fire.length,1);assert.equal(fire[0].survivorTaiwanRatio,5);
assert.equal(q.survivorTaiwanMagicDamage(g,target,fire[0]),1365);
g.choose("fire3");assert.equal(g.proc(.25).length,0);assert.equal(g.proc(.249).length,5);
g.choose("high_fire_guard");assert.equal(g.proc(0).length,0);
g.choose("high_earth");assert.equal(g.proc(0)[0].survivorTaiwanRatio,18);
g.choose("high_poison");assert.equal(g.proc(0)[0].src,rows.SO_POISON_BUSTER.id);
g.choose("high_water");assert.equal(g.proc(0)[0].survivorTaiwanRatio,5);
g.choose("high_wind");assert.equal(g.proc(0)[0].survivorTaiwanRatio,5);
const wolf=fixture({ro_ra_wugstrike:5},"Bow");
assert.equal(wolf.proc(.101).length,1);assert.equal(wolf.proc(.102).length,0);
wolf.loadout.survivorAttackRanks={};assert.equal(wolf.proc(0).length,0);
const hawk=fixture({ro_ra_wugstrike:5,ro_wh_hawkrush:5,ro_wh_naturefriendly:5},"Bow");
assert.equal(hawk.proc(.033).length,3);assert.equal(hawk.proc(.034).length,2);
assert.equal(hawk.proc(.202).length,2);assert.equal(hawk.proc(.203).length,0);
for(const h of [{part:"技能"},{survivorSecondary:true},{survivorFireExtra:true},{final:true}])assert.equal(hawk.proc(0,h).length,0);
hawk.stats.ext.renewalLoadout.weaponType="Dagger";assert.equal(hawk.proc(.1).length,0);
q.survivorUpperApply(hawk.stats,rows.WH_NATUREFRIENDLY,5);
q.survivorUpperDerived(hawk.stats,hawk.stats.ext.renewalLoadout);assert.equal(hawk.stats.regen,100);
q.survivorUpperApply(hawk.stats,rows.WM_SIRCLEOFNATURE,5);
q.survivorUpperDerived(hawk.stats,hawk.stats.ext.renewalLoadout);assert.equal(hawk.stats.regen,350);
console.log("ABR hit and critical matrix, 30 spirit choices, real elemental hits, wolf and hawk thresholds passed");
