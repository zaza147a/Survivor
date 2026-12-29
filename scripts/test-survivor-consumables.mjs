import {readFileSync} from "node:fs";
import {runInNewContext} from "node:vm";
import assert from "node:assert/strict";
import {renewalApplyPlayerStatus} from "./survivor-renewal-stats.mjs";
let chosen=0,balance=0,commits=0;
const api=runInNewContext(readFileSync(new URL("survivor-skill-hp.js",import.meta.url),"utf8")+readFileSync(new URL("survivor-consumables.js",import.meta.url),"utf8")+
 "\n;({survivorStartWithMeal,survivorTakeMeal,survivorSpeedPotions,survivorConsumableLoadout,survivorNewPoison,survivorPoisons,survivorPoisonCloud,survivorRuneTick,survivorRuneShield,survivorRuneBasic,survivorStartRunes})",{
 spendZeny, survivorExpeditionSettings:()=>({meal:chosen}),Pt:()=>({zeny:balance}),
 capsuleSave:w=>{balance=w.zeny;commits++},yg:(_c,meal)=>({applyStats:()=>meal.value}),
 ge:()=>0,survivorOriginalEquipment:{1:{Weight:1000,WeaponLevel:4,Attack:100}},
 survivorEnemyStatusImmune:e=>!!e.boss,survivorOriginalMonster:()=>({Vit:10}),
 survivorSetRenewalBuff:(g,id,t,apply)=>{assert.equal(t,Infinity);apply(g.stats)}
});
for(const [value,cost] of [[10,0],[15,2000000],[30,5000000],[35,8000000]]){
 chosen=value;balance=cost;commits=0;
 const enter=(save,construct)=>{const load={};return api.survivorStartWithMeal({id:"player"},load,save,construct??(()=>load))};
 assert.throws(()=>enter(null,()=>{throw Error("load failure")}));
 assert.equal(balance,cost);
 const first=enter();
 assert.equal(first.applyStats(),value);assert.equal(balance,0);
 chosen=10;
 assert.equal(enter(first).applyStats(),value);assert.equal(commits,cost?1:0);
 chosen=value;
 if(cost){
  const skipped=enter();
  assert.ok(skipped.mealSkipped);assert.equal(skipped.applyStats,undefined);
  balance=cost;assert.equal(enter(skipped).applyStats,undefined);
  assert.equal(enter().applyStats(),value);assert.equal(balance,0);
 }
}
assert.equal(api.survivorTakeMeal({zeny:9000000},99),undefined);
const c={upperJob:"rune_knight",jobLevel:70,runeIds:[12731,12731,12728,12730,12729,22540,12725,9876]};
const items=api.survivorConsumableLoadout(c,{ro_rk_runemastery:10});
assert.deepEqual([...items.runes],[12731,12728,12729,12725]);
assert.deepEqual([...api.survivorConsumableLoadout(c,{ro_rk_runemastery:1}).runes],[12731]);
assert.equal(api.survivorConsumableLoadout({...c,upperJob:null},{ro_rk_runemastery:10}).runes.length,0);
const g={time:0,player:{},stats:{ext:{renewalLoadout:{mainWeapon:{itemId:1,refine:4}}},atk:100,str:10},loadout:{survivorConsumables:items}};
api.survivorStartRunes(g);
assert.equal(g.stats.str,40);assert.equal(g.stats.atk,240);assert.equal(g.stats.ext.runeSpeed,4);
assert.equal(api.survivorRuneBasic(g,100,()=>.29),250);
assert.equal(api.survivorRuneBasic(g,100,()=>.3),100);
g.survivorRunes=new Set([12726,12727]);
api.survivorRuneTick(g,()=>.7);
assert.equal(api.survivorRuneShield(g,2000),0);
assert.equal(api.survivorRuneShield(g,1000),0);
assert.equal(api.survivorRuneShield(g,300),300);
g.time=1;assert.equal(api.survivorRuneBasic(g,100),4200);
assert.equal(api.survivorRuneBasic(g,100,()=>0),100);
g.time=60;api.survivorRuneTick(g,()=>.1);assert.equal(g.runeState.shields,4);
for(const [id,level] of api.survivorPoisons){
 const skills={ro_gc_researchnewpoison:level,ro_gc_createnewpoison:1,ro_gc_poisoningweapon:5};
 const pc={upperJob:"guillotine_cross",newPoisonId:id};
 const load=api.survivorConsumableLoadout(pc,skills);
 assert.equal(load.poison,id);
 assert.ok(!api.survivorConsumableLoadout(pc,{...skills,ro_gc_researchnewpoison:level-1}).poison);
 const e={maxHp:10000,hp:10000},jobs=[];
 const game={loadout:{survivorConsumables:load},survivorPermanentSkills:new Set(["ro_gc_poisoningweapon"]),
  schedule:(t,fn)=>jobs.push([t,fn]),damageEnemy:(target,n)=>target.hp-=n,enemiesInRadius:()=>[e],time:0};
 assert.equal(api.survivorNewPoison(game,{boss:true},1,()=>0),false);
 assert.equal(api.survivorNewPoison(game,e,.12,()=>.12),false);
 assert.equal(api.survivorNewPoison(game,e,.12,()=>.119),true);
 assert.equal(e.newPoison,id);
 assert.equal(api.survivorNewPoison(game,e,1,()=>0),false);
 if(id===12724)assert.equal(e.hp,8500);
 if(id===12722)assert.equal(e.blindUntil,300);
 const tick=({12718:110,12721:1,12722:100,12723:300})[id];
 if(tick){jobs[0][1]();assert.equal(e.hp,10000-tick)}
 jobs.find(([t])=>t===(id===12724?15:300))[1]();
 assert.equal(e.newPoison,undefined);assert.equal(e.maxHp,10000);
 jobs.length=0;api.survivorPoisonCloud(game,{x:0,y:0},5,1,()=>.19);
 assert.equal(jobs.length,9);jobs[0][1]();assert.equal(e.newPoison,id);
}
for(const [poison,status] of [[12718,"blind"],[12718,"stun"],[12719,"curse"],[12719,"silence"]])
 assert.equal(renewalApplyPlayerStatus({stats:{ext:{newPoison:poison}}},status,5),false);
console.log("Rune slots, cooldowns, shield overflow and all 8 poison selections passed");

for(const [job,upperJob] of [["dancer","trouvere"],["bard","troubadour"],["super_novice","hyper_novice"]]){
 for(const level of [39,40,250]){
  const rows=api.survivorSpeedPotions({job,upperJob,level});
  assert.equal(rows.find(p=>p.id===656).allowed,level>=40);
  assert.equal(rows.find(p=>p.id===657).allowed,false);
 }
}
for(const [job,level,rates] of [["rogue",39,[10]],["rogue",40,[10,15]],["rogue",84,[10,15]],["rogue",85,[10,15,20]],["priest",265,[10]],["monk",265,[10,15]],["hunter",265,[10,15]],["knight",85,[10,15,20]]]){
 assert.deepEqual(Array.from(api.survivorSpeedPotions({job,level})).filter(o=>o.allowed).map(o=>o.rate),rates);
}

import {spendZeny} from "./survivor-solo-controls.mjs";

{
 const wallet={zeny:4000000,zenyTokens:1};
 for(let n=0;n<13;n++)assert.equal(api.survivorTakeMeal(wallet,35).cost,8000000);
 assert.deepEqual(wallet,{zeny:0,zenyTokens:0});
 assert.equal(api.survivorTakeMeal(wallet,35),undefined);
}

// Keep the real entry and stat refresh paths separate from the rune stub above.
import * as renewalStats from "./survivor-renewal-stats.mjs";
{
 const read=name=>readFileSync(new URL(name,import.meta.url),"utf8");
 const site=read("prepare-solo-site.py");
 const refresh=site.match(/function survivorRefreshRenewalStats\(stats\)\{[\s\S]*?\n\}/)[0];
 const timing=site.slice(site.indexOf("function survivorEffectiveRunAspd("),site.indexOf("function survivorAttachRecovery("));
 const revive=site.match(/'(this\.hp<=0&&this\.revivesUsed<Math\.max[^']+)'/)[1];
 const damage=site.match(/const ownerDamage=([^;]+);/)[1];
 const ui={preferences:{}},inputs=[];
 const document={createElement(tag){
  const el={style:{},append(){}};
  if(tag==="input")inputs.push(el);
  return el;
 }};
 const engine=runInNewContext([
  read("survivor-consumables.js"),read("survivor-renewal-skills.js"),refresh,timing,
  "({survivorConsumablePanel,survivorConsumableLoadout,survivorSupportSelection,survivorStartBuffs,"+
  "survivorRenewalStats,survivorRefreshRenewalStats,survivorSharedAttackInterval,survivorHomunculusDamage,"+
  "damage(s,t,survivorNormal){return "+damage+"},canRevive(){return "+revive+"}})"
 ].join("\n"),{
  ...renewalStats,document,survivorUi:ui,survivorSkillCatalog:{renewal:{}},survivorDamageSp:{},
  survivorAspdTable:{genetic:{Fist:150},biolo:{Fist:150}},runeActionSpeed:()=>1
 });
 const owner={id:7,job:"alchemist",upperJob:"biolo",homunculusS:"dieter"};
 const learned={call_homunculus:1};
 const species=["dieter","bayeri","eira","sera","eleanor"];
 let saved;
 function panel(character,skills){
  inputs.length=0;
  engine.survivorConsumablePanel(document.createElement("div"),character,skills,value=>saved=value);
 }
 panel(owner,{homunculus:1});
 assert.ok(inputs.length===6&&inputs.every(el=>el.disabled));
 assert.equal(engine.survivorConsumableLoadout(owner,{homunculus:1}).homunculusS,undefined);
 panel(owner,learned);
 assert.deepEqual(inputs.map(el=>el.value).sort(),["",...species].sort());
 assert.ok(inputs.every(el=>el.type==="radio"&&el.name===inputs[0].name&&!el.disabled));
 assert.deepEqual(inputs.filter(el=>el.checked).map(el=>el.value),["dieter"]);
 const eira=inputs.find(el=>el.value==="eira");
 eira.checked=true;eira.onchange();
 assert.equal(saved.homunculusS,"eira");
 panel(saved,learned);
 const boost=inputs.find(el=>el.type==="checkbox");
 assert.equal(boost.checked,true);
 boost.checked=false;boost.onchange();
 assert.equal(saved.overedBoost,false);

 // Reuse the same gear and trait objects across runs to catch leaked bonuses.
 const traits=Object.freeze({patk:12,res:18,mres:26});
 const bonuses=Object.freeze({def:101,mdef:42,aspdFlat:50,aspdRate:0});
 function enter(character,skills=learned,disabled=false){
  ui.preferences.supportDisabled={"7-alchemist":disabled?["call_homunculus"]:[]};
  const loadout={survivorConsumables:engine.survivorConsumableLoadout(character,skills),
   survivorSupportRanks:engine.survivorSupportSelection(character,skills)};
  const context={level:275,upperJob:character.upperJob,weaponType:"Fist",traits,bonuses};
  const game={time:0,loadout,weapons:[{id:"call_homunculus"}],hp:0,revivesUsed:0,
   addBuff(id,value,duration){assert.equal(id,"ro_homunculus");assert.equal(duration,Infinity)},
   recomputeStats(){
    this.stats={atk:100,agi:60,dex:50,luk:25,haste:.5,ext:{renewalLoadout:context,impositio:25}};
    engine.survivorRenewalStats(this,this.stats);
    engine.survivorRefreshRenewalStats(this.stats);
   }};
  game.recomputeStats();
  engine.survivorStartBuffs(game);
  assert.equal(game.survivorPermanentSkills.has("call_homunculus"),false);
  return game;
 }
 const disabled=enter(owner,learned,true);
 assert.equal(disabled.loadout.survivorConsumables.homunculusS,"dieter");
 assert.equal(disabled.loadout.survivorSupportRanks.call_homunculus,undefined);
 for(const game of [
  enter(owner,{homunculus:1}),disabled,enter({...owner,upperJob:"creator"}),
  enter({...owner,job:"knight"}),enter({...owner,homunculusS:""}),enter({...owner,homunculusS:"constructor"}),
  enter({...owner,homunculusS:["dieter"]}),enter({...owner,homunculusS:["dieter","bayeri"]})
 ]){
  assert.equal(game.survivorRenewalBuffs?.size??0,0);
  assert.equal(game.stats.ext.homunculusS,undefined);
  assert.equal(game.stats.atk,100);
 }
 for(const upperJob of ["genetic","biolo"])for(const choice of [...species,"eira-off"]){
  const character=choice==="eira-off"?saved:{...owner,homunculusS:choice};
  const game=enter({...character,upperJob});
  const id=character.homunculusS,active=id!=="eleanor";
  assert.equal(game.loadout.survivorConsumables.homunculusS,id);
  assert.equal(game.survivorRenewalBuffs?.size??0,active?1:0);
  if(active)assert.equal(game.survivorRenewalBuffs.get("homunculus").until,Infinity);
  for(const time of [0,720,3600]){
   game.time=time;
   if(time)game.recomputeStats();
   const {ext,atk}=game.stats,d=ext.renewalDerived;
   assert.equal(ext.homunculusS,active?id:undefined);
   assert.equal(atk,id==="dieter"?575:100);
   assert.equal(ext.renewalConditional.baseAtk,id==="dieter"?500:25);
   assert.deepEqual({...ext.renewalLoadout.traits},id==="dieter"?{...traits,patk:27}:id==="bayeri"?{...traits,res:48,mres:56}:traits);
   assert.equal(d.hardDef,id==="bayeri"?601:choice==="eira"?50:101);
   assert.equal(d.hardMdef,id==="bayeri"?192:42);
   assert.equal(d.flee,choice==="eira"?600:440);
   assert.equal(d.equipmentAspd,choice==="eira"?190:193);
   assert.equal(d.baseAttackInterval,choice==="eira"?0.2:0.14);
   assert.equal(engine.survivorSharedAttackInterval(game),choice==="eira"?0.2:0.14/1.1);
   assert.equal(engine.damage.call(game,false,{},true)(2009),id==="dieter"?1809:id==="sera"?409:2009);
   assert.equal(engine.damage.call(game,false,{},false)(2009),id==="dieter"?1809:2009);
   assert.equal(engine.damage.call(game,true,{},true)(2009),2009,"Fixed damage");
   assert.equal(engine.damage.call(game,false,null,true)(2009),2009,"No attacker");
   assert.equal(engine.canRevive.call(game),id==="eira"&&time===0);
   if(id==="eira")game.revivesUsed=1;
  }
 }
 assert.equal(engine.survivorHomunculusDamage("sera",1599,true),0);
 assert.equal(engine.survivorHomunculusDamage("sera",1600,true),0);
 const withOsiris=enter(saved);
 withOsiris.stats.ext.renewalLoadout.cardSpecial={osirisRevive:true};
 withOsiris.revivesUsed=1;assert.equal(engine.canRevive.call(withOsiris),true);
 withOsiris.revivesUsed=2;assert.equal(engine.canRevive.call(withOsiris),false);
 console.log("Homunculus S selection, support requirements, owner effects and stat refresh passed");
}
