// Exercise the generated client's actual skill-rate calculation, including
// the selected Climax rank, gear resolution, MDEF rounding and element.
import {readFileSync} from "node:fs";
import {runInNewContext} from "node:vm";
import assert from "node:assert/strict";
import {capsuleGearEffects,capsuleMagicPoison} from "./survivor-capsule.mjs";
import {renewalEquipmentSkillDamageRate} from "./survivor-renewal-stats.mjs";
import {twMagic,twStatusMatk} from "./survivor-taiwan-renewal.mjs";

const read=name=>readFileSync(new URL(name,import.meta.url),"utf8");
const rows=JSON.parse(read("survivor-upper.json")),skills=read("survivor-renewal-skills.js"),site=read("prepare-solo-site.py");
const fn=(src,name)=>src.match(new RegExp("function "+name+"\\([\\s\\S]*?\\n\\}"))[0];
const survivorUi={preferences:{}};
const engine=runInNewContext([
 read("survivor-upper.js"),fn(skills,"survivorSetRenewalBuff"),fn(skills,"survivorMagicComponents"),
 skills.slice(skills.indexOf("function survivorSupportPreferenceKey("),skills.indexOf("function survivorPersistentBuff(")),
 fn(site,"survivorTargetDamage"),fn(site,"survivorTaiwanBasicDamage"),fn(site,"survivorTaiwanMagicDamage"),
 "({survivorSupportSelection,survivorUpperCast,survivorUpperApply,survivorUpperDerived,survivorTargetDamage})"
].join("\n"),{
 re:{strs:new Map()},survivorOriginalEquipment:{},survivorUi,twMagic,twStatusMatk,capsuleMagicPoison,renewalEquipmentSkillDamageRate,
 survivorUpperData:rows,survivorRenewal:Object.fromEntries(Object.values(rows).map(s=>[s.id,s])),
 survivorRenewalValue:(v,r,f=0)=>(Array.isArray(v)?v[r-1]:v)??f,survivorBaseSkillRank:(_,w)=>w.rank,
 ge:()=>.5,survivorAreaScale:()=>1,survivorDisplaySplitHit:(_,n,apply)=>apply(),
 survivorOriginalHitElement:()=>100,survivorOriginalMonster:e=>e.def,survivorEnemyStatusImmune:()=>true,
 survivorMonsterCatalog:{},survivorMonsterMapping:{},renewalMonsterRecord:e=>e.def,
 survivorEnemyElementOverride:()=>null,renewalCanonicalElement:x=>x,survivorOutgoingRate:()=>100,
 survivorEffectiveMonsterStats:(g,e)=>e.def,survivorFourElementBonus:()=>0,survivorElementMagicBonus:()=>0,
 drIceSkillBonus:()=>0,renewalTargetDefensePenetration:()=>0,capsuleWindBonus:()=>0,
 survivorCrystalElementBonus:()=>0,survivorTaiwanRunDamageMultiplier:()=>1
});

const wind="AG_DESTRUCTIVE_HURRICANE",water="AG_CRYSTAL_IMPACT",earth="AG_VIOLENT_QUAKE",fire="AG_ALL_BLOOM";
const gear=[640064,400981].map((itemId,i)=>({slot:i?"head_top":"weapon",inst:{itemId,refine:i?0:12,equipmentGrade:"",cards:[]}}));
const actual=capsuleGearEffects({job:"wizard",upperJob:"arch_mage",level:285},gear,{}).extra.skills;
assert.equal(actual[fire],60);
assert.equal(actual[earth],60);

function cast(key,climax,bonus,{mdef=0,level=100,card=0}={}){
 const e={x:20,y:0,hp:1e10,def:{Element:"Neutral",hardMdef:mdef,softMdef:mdef}},s=rows[key],events=[],queue=[];
 const ctx={complete:true,level,jobLevel:45,weaponType:"Staff",traits:{},traitValues:{SPL:0},
  skillWeapons:{skills:{[key]:bonus}},resolvedCards:card?[{Type:"Card",Script:'bonus2 bSkillAtk,"'+key+'",'+card+';'}]:[]};
 survivorUi.preferences={climaxLevels:{"1-arch_mage":climax},supportDisabled:{"1-arch_mage":climax?[]:["ro_ag_climax"]}};
 const rank=engine.survivorSupportSelection({id:1,job:"arch_mage"},{ro_ag_climax:5}).ro_ag_climax;
 assert.equal(rank??0,climax);
 const g={time:0,player:{x:0,y:0},charExp:{level},survivorRenewalBuffs:new Map(),loadout:{survivorPassiveRanks:{}},
  enemiesInRadius:()=>[e],walk:{lineClear:()=>true},fxRoom:()=>false,addBuff(){},schedule:(t,fn)=>queue.push([t,fn]),
  recomputeStats(){
   g.stats={matk:100,int:50,dex:0,luk:0,ext:{renewalLoadout:ctx,renewalConditional:{baseAtk:0},renewalDerived:{hardDef:0,hardMdef:0,hit:0,flee:0}}};
   if(rank)engine.survivorUpperApply(g.stats,rows.AG_CLIMAX,rank);
   for(const buff of g.survivorRenewalBuffs.values())buff.apply(g.stats);
   engine.survivorUpperDerived(g.stats,ctx);
  },
  damageEnemy(target,raw,hit){
   assert.equal(hit.element,s.element.toLowerCase());
   const {damage}=engine.survivorTargetDamage(g,target,{hit,raw,accuracy:null,critical:false});
   events.push(damage);
   return damage;
  }};
 g.recomputeStats();
 assert.ok(engine.survivorUpperCast(g,{id:s.id,rank:s.max,mod:()=>({})},s,{e}));
 for(const [t,fn] of queue.sort((a,b)=>a[0]-b[0]))if(t<=6){g.time=t;fn()}
 return {events,g,e};
}

// Isolate the skill line from other gear stats. Use an equivalent test line
// for wind/water, which are not enhanced by this particular staff.
for(const [key,base,points] of [[wind,16850,150],[water,7400,50],[earth,6200,200],[fire,6200,300]]){
 for(const rank of [0,3])for(const bonus of [0,actual[key]??60])for(const mdef of [0,100]){
  const {events}=cast(key,rank,bonus,{mdef});
  const defended=mdef?Math.floor(base*55/100)-100:base;
  assert.equal(events.length,key===wind||key===fire&&!rank?10:key===water?2:20);
  events.forEach((n,i)=>{
   const extra=rank===3&&(key!==water||!i)?points:0;
   assert.equal(n,Math.floor(defended*(100+bonus+extra)/100),[key,rank,bonus,mdef,i].join("/"));
  });
 }
}
assert.equal(cast(fire,3,60,{card:20}).events[0],29760);
assert.equal(cast(fire,3,60,{mdef:100}).events[0],15226);
assert.equal(cast(earth,1,60).events[0],6820);
assert.deepEqual(cast(water,4,60).events,[8140,22940]);
assert.equal(cast(wind,5,60).events[0],23590);
assert.deepEqual(cast(wind,1,60,{mdef:100}).events.slice(0,2),[14667,10840]);
assert.equal(cast(fire,5,60).events.at(-1),136000);
const aura=cast(wind,4,0);
assert.equal(aura.g.stats.ext.renewalConditional.baseAtk,0);
assert.equal(aura.g.damageEnemy(aura.e,100,{src:rows[wind].id,element:"wind",survivorAttackKind:"magic",survivorTaiwanRatio:1}),260);
const crystal=cast(water,1,0);
assert.equal(crystal.g.stats.ext.renewalDerived.hardDef,300);
assert.equal(crystal.g.stats.ext.renewalDerived.hardMdef,100);
assert.equal(crystal.g.stats.ext.renewalLoadout.affinityRates.resistElement.water,30);
assert.equal(crystal.g.damageEnemy(crystal.e,100,{src:rows[water].id,element:"water",survivorAttackKind:"magic",survivorTaiwanRatio:1}),130);
for(const key of [fire,earth]){
 const {g,e,events}=cast(key,4,0);
 assert.equal(events.length,0);
 const hit={src:rows[key].id,element:rows[key].element.toLowerCase(),survivorAttackKind:"magic",survivorTaiwanRatio:1};
 g.time=29.99;assert.equal(g.damageEnemy(e,100,hit),200);
 g.time=30;assert.equal(g.damageEnemy(e,100,hit),100);
}
console.log("CLIMAX_GEAR_MDEF_OK");
