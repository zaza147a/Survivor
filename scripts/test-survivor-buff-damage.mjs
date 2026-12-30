// Exercise the generated client functions. Fix weapon variance, target stats
// and element rate, then change a single buff or its equipment equivalent.
import {readFileSync} from "node:fs";
import {createContext,runInContext} from "node:vm";
import assert from "node:assert/strict";
import * as renewal from "./survivor-renewal-stats.mjs";
import * as tw from "./survivor-taiwan-renewal.mjs";

const read=name=>readFileSync(new URL(name,import.meta.url),"utf8");
const site=read("prepare-solo-site.py");
const fn=name=>site.match(new RegExp("function "+name+"\\([\\s\\S]*?\\n\\}"))[0];
const skills=JSON.parse(read("survivor-job-skills.json"));
const rows=JSON.parse(read("survivor-upper.json"));
skills.renewal[rows.RK_DRAGONBREATH.id]=rows.RK_DRAGONBREATH;
const weapon={Type:"Weapon",SubType:"Dagger",Attack:100,MagicAttack:0,WeaponLevel:1};
const q=createContext({
 ...renewal,...tw,survivorSkillCatalog:skills,survivorUpperData:rows,survivorDamageSp:{},
 survivorWeaponRecords:new Map([[1,weapon]]),survivorOriginalEquipment:{1:weapon},survivorOriginalCards:{},
 survivorMonsterCatalog:{},survivorMonsterMapping:{},survivorAspdTable:{},survivorWeaponAttackKeys:new Set(),
 we:{basic:{tags:["melee"]}},re:{strs:new Map()},ge:()=>.5,coffeeEffects:()=>null,coffeePlayImpact(){},
 survivorAilmentStats:(game,stats)=>stats,survivorMvpEffectiveDefender:(game,e)=>e.def,
 renewalMonsterRecord:e=>e.def,
 survivorFourElementBonus:()=>0,survivorCrystalElementBonus:()=>0,
 capsulePerfectHit:()=>false,capsuleMaxMatk:()=>false,capsuleWindBonus:()=>0,capsuleMagicPoison:()=>1,
 drIceSkillBonus:()=>0,survivorCoatedMelee:()=>false
});
runInContext([
 read("survivor-skill-hp.js"),read("survivor-renewal-skills.js"),read("survivor-rebirth.js"),read("survivor-upper.js"),
 fn("survivorRefreshRenewalStats"),fn("survivorFixedAtk"),fn("survivorCardSpiritSpheres"),
 site.slice(site.indexOf("function survivorCriticalEnabled("),site.indexOf("function survivorSkinTemperMultiplier("))
].join("\n"),q);
Object.assign(q,{survivorOriginalHitElement:()=>100,survivorOutgoingRate:()=>100,survivorEffectiveMonsterStats:(game,e)=>e.def,survivorEnemyElementOverride:()=>null});
const target={x:0,y:0,hp:100000,def:{Race:"Plant",Class:"Normal",Element:"Neutral",Size:"Small",flee:0,
 hardDef:0,softDef:0,hardMdef:0,softMdef:0}};
function fixture(ext={},gear={},passives=[]){
 const ctx={complete:true,job:"thief",weaponType:"Dagger",mainWeapon:{itemId:1},level:100,jobLevel:50,
  equipAtk:25,otherMatk:25,traits:{},traitValues:{},bonuses:{aspdFlat:0,aspdRate:0},damageRates:{},affinityRates:{},...gear};
 const game={time:0,hp:1000,player:{x:0,y:0},basicAttack:"basic",weaponBasic:"basic",loadout:{},
  damageMultiplier:()=>1,buffValue:()=>0,petrifiedMult:()=>1,skillLevel:()=>0,addBuff(){},schedule(){},fxRoom:()=>false,
  recomputeStats(){
   const s=this.stats={str:50,int:100,agi:0,vit:80,luk:0,dex:0,def:0,atk:125,matk:25,maxHp:1000,critMult:1.4,
    critChance:0,flee:0,speedMult:1,ext:{renewalLoadout:ctx,...ext}};
   for(const [kind,rank] of passives)q.survivorRenewalPassive(s,rank,{kind});
   q.survivorRenewalStats(game,s);
   const front=2*renewal.renewalBaseStats(ctx.level,s).statusAtk*(s.ext.songAtkMultiplier??1);
   s.ext.renewalFrontAtk={melee:front,ranged:front};
   s.atk+=front;
   s.matk+=tw.twStatusMatk(ctx.level,s);
   q.survivorRefreshRenewalStats(s);
  }};
 game.recomputeStats();
 return game;
}
const damage=(g,hit,raw,critical=false,accuracy=null)=>q.survivorTargetDamage(g,target,{hit,raw,critical,accuracy}).damage;
const basic=(g,crit=false,opts={})=>damage(g,{src:"basic",survivorCritical:crit,...opts},g.stats.atk,crit,{critical:crit,profile:{multiplier:1}});
const strike=(g,crit=false,src="bash")=>damage(g,{src,survivorAttackKind:"weapon",survivorWeaponRange:"melee",
 ...q.survivorWeaponSkillComponents(g,g.stats.atk)},g.stats.atk*2,crit);
const spell=g=>damage(g,{src:"firebolt",survivorAttackKind:"magic",survivorTaiwanRatio:1,element:"fire"},g.stats.matk);
const support=(game,id,rank)=>assert.equal(q.survivorRenewalSupport(game,{id,rank},skills.renewal[id]),true,id);
const plain=fixture();
assert.deepEqual([basic(plain),strike(plain),spell(plain)],[300,600,200]);

// Equipment and buff percentages share the same noncritical or critical pool.
{
 const venom=fixture({upper:{venomIgnition:5}});
 assert.equal(venom.stats.ext.renewalDerived.hit-plain.stats.ext.renewalDerived.hit,150);
 assert.equal(q.survivorCriticalChance(venom,target,{src:"basic"},target.def,"basic"),0);
 assert.deepEqual([basic(venom),strike(venom),spell(venom)],[600,1200,200]);
 const boosted=fixture({upper:{venomIgnition:5}},{damageRates:{hitDamage:30}});
 assert.equal(basic(boosted),690);
 assert.equal(strike(boosted,false,"ro_rk_dragonbreath"),600);
 const moon=fixture({upper:{noboru:5}});
 const moonGear=fixture({}, {damageRates:{meleeDamage:150,hitDamage:50,criticalDamage:50}});
 assert.deepEqual([basic(moon),basic(moon,true)],[basic(moonGear),basic(moonGear,true)]);
 const poison=fixture();
 const s={...rows.GC_POISONINGWEAPON,kind:"highSupport",upper:true};
 skills.renewal[s.id]={...s,rank:s.max};
 poison.loadout.survivorConsumables={poison:12722};
 assert.equal(q.survivorUpperCast(poison,{id:s.id,rank:5},skills.renewal[s.id],{}),true);
 const critical=g=>damage(g,{src:"bash",survivorAttackKind:"weapon"},1000,true);
 assert.equal(critical(plain),1400);
 assert.equal(critical(poison),1505);
 assert.equal(basic(poison),basic(plain)*1.15);
 assert.equal(basic(poison,true),basic(fixture({}, {damageRates:{criticalDamage:15}}),true)*1.15);
 assert.equal(strike(poison),strike(plain));
 assert.equal(critical(poison),critical(fixture({},{damageRates:{criticalDamage:15}})));
 poison.stats.ext.runCritical+=20;poison.stats.critMult+=.2;
 assert.equal(critical(poison),critical(fixture({},{damageRates:{criticalDamage:35}})));
 const moonAtk=fixture();
 moonAtk.crescentAtk=150;
 assert.equal(strike(moonAtk),900);
 moonAtk.crescentAtk=-150;
 assert.equal(strike(moonAtk),350,"negative main weapon ATK clamps to zero");
}
{
 const mage=fixture();
 q.survivorHighSupport(mage,{id:"ro_hw_magicpower"},{key:"HW_MAGICPOWER",duration:60000},10);
 assert.equal(spell(mage),287,"only status and weapon MATK receive +50%");
 assert.equal(basic(mage),300);
 const smith=fixture();
 support(smith,"ro_bs_overthrust",5);
 assert.deepEqual([basic(smith),strike(smith),spell(smith)],[375,675,200]);
 smith.stats.ext.upper={overMax:5};
 assert.deepEqual([basic(smith),strike(smith)],[600,900],"Overthrust Max replaces Overthrust");
 for(const [kind,amount] of Object.entries({swordMastery:40,twohandMastery:40,spearMastery:40,maceMastery:30,axeMastery:30,katarMastery:30})){
  const armed=fixture({}, {},[[kind,10]]);
  assert.equal(basic(armed),300+amount,kind);
  assert.equal(strike(armed),600+2*amount,kind);
 }
 const pass=fixture({}, {},[["weaponResearch",10],["hiltBinding",1]]);
 assert.equal(basic(pass),326);
 assert.equal(strike(pass)-strike(pass,false,"cart_revolution"),8);
 const merchant=fixture();
 support(merchant,"crazy_uproar",1);
 assert.equal(basic(merchant),340);
 const defense=fixture({}, {},[["angelus",10],["dodge",10]]);
 const d=defense.stats.ext.renewalDerived,base=plain.stats.ext.renewalDerived;
 assert.equal(d.flee-base.flee,30);
 assert.equal(defense.stats.maxHp-plain.stats.maxHp,500);
 assert.equal(renewal.renewalDefenseDamage(1000,base,"weapon")-renewal.renewalDefenseDamage(1000,d,"weapon"),20);
 const eye=fixture({}, {weaponType:"Rifle"},[["snakeeye",10]]);
 assert.equal(eye.stats.ext.renewalDerived.hit-base.hit,10);
 const bow=fixture({}, {weaponType:"Bow"},[["vulture",10]]);
 target.def.flee=base.hit-50;
 const lands=(g,roll)=>q.survivorBasicAccuracy(g,target,100,{src:"basic"},()=>roll).landed;
 assert.equal(lands(plain,.59),false);assert.equal(lands(bow,.59),true);
 target.def.flee=base.hit+2;
 assert.equal(lands(plain,.07),false);assert.equal(lands(bow,.07),true);
 target.def.flee=0;
}
{
 for(const [buff,amount] of [[{breakthrough:5},100],[{pAlter:5},100],[{chattering:1},100],[{falconSoul:5},50]]){
  const g=fixture({upper:buff});
  assert.equal(basic(g),300+amount);
  assert.equal(strike(g),600+2*amount);
  g.recomputeStats();assert.equal(strike(g),600+2*amount);
 }
 const fire=fixture();
 assert.equal(q.survivorApplyField(fire,{id:"volcano"},5),true);
 assert.deepEqual([basic(fire),strike(fire),spell(fire)],[330,660,276]);
 q.survivorApplyField(fire,{id:"deluge"},5);
 assert.deepEqual([basic(fire),strike(fire),spell(fire)],[300,600,200]);
 const song=fixture({songDissonance:80});
 assert.deepEqual([basic(song),strike(song),spell(song)],[380,680,280]);
 assert.equal(damage(song,{src:"basic",final:true},300),300);
 assert.equal(basic(fixture({songAtkMultiplier:1.2})),360);
 assert.equal(basic(fixture({renewalKihop:5})),600);
 assert.equal(basic(fixture({survivorMadnessCancel:true})),400);
 assert.equal(basic(fixture({survivorGatlingFever:10})),420);
 assert.equal(basic(fixture({survivorMagicalBullet:true})),500);
 const low=fixture({renewalAutoBerserk:true});low.hp=250;
 assert.equal(basic(low),396);
 const reactive=fixture();
 reactive.survivorPoisonReact={rank:5,until:10,boost:true};
 const counter=()=>basic(reactive,false,{survivorReactRate:q.survivorPoisonReactBoost(reactive,target)});
 assert.deepEqual([counter(),counter()],[750,300]);
 target.def.Race="Dragon";
 const sage=fixture({renewalDragonology:5});
 assert.deepEqual([basic(sage),strike(sage),spell(sage)],[330,660,220]);
 target.def.Race="Brute";
 const hunt=fixture({renewalBeastBane:10});
 assert.equal(basic(hunt),340);
 hunt.survivorSpirit={id:"ro_sl_hunter",until:Infinity};assert.equal(basic(hunt),390);
 target.def.Race="Demon";
 assert.equal(basic(fixture({renewalDemonBane:10})),380);
 target.def.hardDef=1000;
 const chaos=fixture({songChaos:true});
 assert.equal(basic(chaos),300);
 target.def.boss=true;assert.equal(basic(chaos),basic(plain));assert.ok(basic(chaos)<300);
}
{
 const run=(level,stop,armed=false,moved=true)=>{
  const g=fixture({},armed?{}:{mainWeapon:null,weaponType:"Fist"});
  g.buffs=new Map([["speed",{skill:"sprint",total:5,until:5}]]);
  g.loadout.survivorSupportRanks={sprint:level};
  assert.equal(q.survivorSprintStop(g,true),false);
  if(moved)g.player.x++;
  g.time=stop;q.survivorSprintStop(g,false);
  return g;
 };
 for(const g of [run(6,.5),run(7,1.01),run(7,.5,true),run(7,.5,false,false)])assert.equal(g.stats.str,50);
 const sprint=run(7,1);assert.equal(sprint.stats.str,60);
 sprint.time=151;sprint.recomputeStats();assert.equal(sprint.stats.str,50);
}
{
 const agi=[["increaseAgi",10]];
 assert.equal(fixture({}, {},agi).stats.speedMult,1.25);
 assert.equal(fixture({windWalk:20}).stats.speedMult,150/120);
 assert.equal(fixture({windWalk:20}, {},agi).stats.speedMult,1.25);
 assert.equal(fixture({upper:{wsBoost:1}}, {},agi).stats.speedMult,1.25);
 assert.equal(fixture({upper:{geneticCart:5}}, {},agi).stats.speedMult,2.5);
 assert.equal(fixture({upper:{wsBoost:1},madoActive:true}, {},agi).stats.speedMult,1);
}
// Party versions inherit learned levels even when the solo toggles are off.
for(let rank=1;rank<=10;rank++)for(const jobLevel of [9,10,65,70]){
 for(const order of ["solo","party","solo-first","party-first"]){
  const stats={str:0,dex:0,int:0,agi:0,speedMult:1,ext:{renewalLoadout:{jobLevel,upperRanks:{blessing:rank,increase_agi:rank}}}};
  const solo=()=>{for(const kind of ["increaseAgi","blessing"])q.survivorRenewalPassive(stats,rank,{kind})};
  const party=()=>{for(const key of ["AB_CLEMENTIA","AB_CANTO"])q.survivorUpperApply(stats,rows[key],3)};
  if(order==="solo"||order==="solo-first")solo();
  if(order!=="solo")party();
  if(order==="party-first")solo();
  const bonus=order==="solo"?0:Math.floor(jobLevel/10);
  assert.deepEqual([stats.str,stats.dex,stats.int,stats.agi],[rank+bonus,rank+bonus,rank+bonus,rank+2+bonus]);
  assert.equal(stats.ext.renewalBlessingHit,2*rank);
  assert.equal(stats.ext.renewalIncreaseAgi,rank);
  assert.equal(stats.speedMult,1.25);
 }
}
{
 const g=fixture({upper:{spellFist:10}},{upperRanks:{firebolt:10}});
 g.loadout.survivorAttackRanks={};
 const h=q.survivorBasicElementOverride(g,{src:"basic"});
 const value=damage(g,h,100);
 assert.ok(value>0);
 assert.equal(damage(g,{...h,survivorFistDouble:true},100),value*2);
 assert.equal(q.survivorSpreadKind(g,h),"echo");
}
console.log("BUFF_DAMAGE_OK");
