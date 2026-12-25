import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {renewalSkillWeaponBonuses} from "./survivor-renewal-stats.mjs";
import {capsuleGearEffects} from "./survivor-capsule.mjs";
const read=name=>readFileSync(new URL("survivor-"+name,import.meta.url),"utf8");
const data=JSON.parse(read("upper.json"));
const source=read("upper.js");
const afterCast=Function("upperId","survivorRenewal","shadowBasicMod","survivorRenewalValue","survivorAreaScale","upperStrike",
 source.slice(source.indexOf("function frontierAfterCast("),source.indexOf("function survivorUpperCast("))+"\nreturn frontierAfterCast;");
const gear=(weapon,hat,skills={},r=12,grade="A")=>capsuleGearEffects({capsuleRanks:skills},
 [weapon,hat].filter(Boolean).map((itemId,i)=>({slot:i?"head_top":"weapon",inst:{itemId,refine:r,equipmentGrade:grade,cards:[]}})),{}).extra;
test("恩比聖光棒精煉與二道聖光",()=>{
 const row=JSON.parse(read("renewal-drop-items.json")).items.Ep172_1h_Hammer;
 for(let refine=0;refine<=20;refine++){
  const fx=renewalSkillWeaponBonuses([{inst:{itemId:590006,refine}}],{590006:row});
  assert.equal(fx.matk,12*Math.floor(refine/3));
  assert.equal(fx.aspd,refine>=9?10:0);
  assert.equal(fx.skillFixedRate?.AB_DUPLELIGHT,refine>=11?50:undefined);
  assert.equal(fx.skills.AB_DUPLELIGHT,refine>=11?70:refine>=7?35:15);
 }
});
test("次元、光輝與邊界套裝追擊，無耗材，卸裝移除",()=>{
 const hits=[],target={x:1,y:2},skills={ro_ab_adoramus:10,ro_cd_petitio:10};
 const cast=afterCast(k=>"ro_"+k.toLowerCase(),Object.fromEntries(Object.values(data).map(s=>[s.id,s])),()=>0,()=>1,()=>1,
   (g,w,s,r)=>hits.push([s.key,r]));
 const load={upperRanks:skills};
 const g={time:2,stats:{ext:{renewalLoadout:load}},recomputeStats(){},enemiesInRadius:()=>[target]};
 const use=k=>cast(g,k,target);
 load.capsuleProcs=gear(550130,400537,skills).procs;
 skills.ro_ab_adoramus=6;use("CD_ARBITRIUM");skills.ro_ab_adoramus=0;use("CD_ARBITRIUM");
 assert.deepEqual(hits.splice(0),[["AB_ADORAMUS",6]]);
 skills.ro_ab_adoramus=10;
 load.capsuleProcs=gear(540147,401524,skills).procs;
 use("CD_PUNITIO");assert.deepEqual(hits.splice(0),[["CD_PETITIO",7]]);
 load.capsuleProcs=gear(550176,400983,skills).procs;
 use("CD_DIVINUS_FLOS");use("CD_REPARATIO");use("CD_DIVINUS_FLOS");
 assert.equal(g.capsuleUntil.frontierSet,62);
 g.time=62;use("CD_DIVINUS_FLOS");
 assert.deepEqual(hits.splice(0),[["AB_ADORAMUS",10]]);
 load.capsuleProcs=gear(550176,null,skills).procs;
 use("CD_REPARATIO");use("CD_DIVINUS_FLOS");assert.deepEqual(hits,[]);
});
test("謳歌降敏不刷新，黑暗另判，首領免疫",()=>{
 const apply=Function("survivorEnemyStatusImmune","survivorMonsterStatus",
  source.slice(source.indexOf("function cardinalAdoramus("),source.indexOf("function cardinalHeal("))+"\nreturn cardinalAdoramus;")(
   e=>e.boss,(_g,_e,status,chance,duration)=>({chance,duration}));
 const g={time:1,charExp:{jobLevel:60}},e={},boss={boss:true};
 apply(g,boss,10,()=>0);assert.equal(boss.adoramusUntil,undefined);assert.equal(boss.blindUntil,undefined);
 apply(g,e,10,()=>.70);assert.deepEqual(e,{});
 apply(g,e,10,()=>.69);assert.deepEqual(e,{blindUntil:18,adoramusUntil:61,adoramusAgi:12});
 g.time=20;apply(g,e,10,()=>0);assert.equal(e.blindUntil,37);assert.equal(e.adoramusUntil,61);
 g.time=61;apply(g,e,1,()=>0);assert.equal(e.adoramusUntil,76);assert.equal(e.adoramusAgi,3);
});

import {rebirth,switchJob,promoteUpper,upperPromotion,traitAllocation} from "./survivor-ro-job-progress.mjs";
test("祭司轉生至樞機主教，與武術宗師分開記憶",()=>{
 for(const gender of ["f","m"]){
  const source={job:"priest",level:99,jobLevel:50,look:{gender},stats:{int:90},equipped:{},jobProgress:{acolyte:{level:50}},otherRoutes:{monk:{acolyte:{level:50},monk:{level:70,skills:{ro_ch_tigerfist:3}}}}};
  const first=rebirth(source,"priest");
  assert.equal(first.job,"acolyte");
  assert.equal(switchJob({...first,jobLevel:49},"priest",true),null);
  const high=switchJob({...first,jobLevel:50},"priest",true);
  assert.equal(upperPromotion(high).ready,false);
  const bishop=promoteUpper({...high,jobLevel:70},"arch_bishop");
  assert.equal(upperPromotion({...bishop,level:199,jobLevel:70}).ready,false);
  const cardinal=promoteUpper({...bishop,level:200,jobLevel:70},"cardinal");
  assert.equal(cardinal.jobLevel,1);
  assert.equal(traitAllocation(cardinal).budget,7);
  const monk=switchJob({...cardinal,roSkills:{ro_cd_framen:1}},"monk",true,"monk");
  assert.equal(monk.roSkills.ro_ch_tigerfist,3);
  const saved=switchJob(JSON.parse(JSON.stringify(monk)),"priest",true,"priest");
  assert.equal(saved.upperJob,"cardinal");
  assert.equal(saved.roSkills.ro_cd_framen,1);
 }
});

import {enchantSlots,enchantOptions,enchantApply} from "./survivor-enchant.mjs";
test("六件專裝各槽皆有選項，調節器與主教之魂逐階套用",()=>{
 for(const [itemId,n] of [[550156,2],[550130,2],[540081,2],[400537,3],[400983,3],[550176,3]]){
  const slots=enchantSlots({itemId});
  assert.equal(slots.length,n);
  for(const i of slots.keys())assert.ok(enchantOptions({itemId},i).length);
 }
 for(const [id,k,gains] of [
  [311049,"CD_FRAMEN",[5,8,8,12,18]],[311050,"CD_ARBITRIUM",[10,17,17,25,35]],
  [312217,"CD_ARBITRIUM"],[312218,"CD_FRAMEN"],[312219,"CD_PETITIO"],[313564,"CD_DIVINUS_FLOS"]
 ]){
  const inst={itemId:gains?21063:480471,refine:12,enchantments:[]};
  const slot=enchantSlots(inst).findIndex(paths=>paths.flat().includes(id));
  assert.ok(slot>=0);
  inst.enchantments[slot]=id;
  for(const [grade,name] of ["","D","C","B","A"].entries()){
   inst.equipmentGrade=name;
   const fx={extra:{},affinity:{}};
   enchantApply({},[{inst}],fx);
   assert.equal(fx.extra.skills[k],gains?gains[grade]:8);
   if(gains){
    assert.equal(fx.extra.heal??0,[0,6,6,12,18][grade]);
    assert.equal(fx.affinity.magicDamageSize?.all??0,grade>=2?10:0);
   }
  }
 }
});

test("天空雙 A 套裝只在指定招式追加一次正確等級的技能",()=>{
 const hits=[],target={x:32,y:0};
 const cast=afterCast(k=>"ro_"+k.toLowerCase(),Object.fromEntries(Object.values(data).map(s=>[s.id,s])),()=>0,()=>1,()=>1,
   (g,w,s,r)=>hits.push([s.key,r]));
 for(const [weapon,hat,trigger,key,level] of [
  [510199,401059,"ABC_CHASING_BREAK","ABC_DEFT_STAB",10],
  [28145,401115,"MT_RUSH_STRIKE","MT_POWERFUL_SWING",5],
  [700125,401116,"WH_CRESCIVE_BOLT","WH_HAWKRUSH",5],
  [500134,401117,"HN_NAPALM_VULCAN_STRIKE","WL_CHAINLIGHTNING",5],
  [550190,401118,"CD_ARBITRIUM","CD_FRAMEN",5],
  [560086,401119,"IQ_THIRD_FLAME_BOMB","SR_TIGERCANNON",10],
  [540122,401120,"SKE_STAR_LIGHT_KICK","SKE_SKY_MOON",5],
  [540125,401217,"EM_PSYCHIC_STREAM","EM_TERRA_DRIVE",5],
  [650062,401218,"SS_RAIDENPOU","SS_REIKETSUHOU",10],
  [830047,401219,"NW_THE_VIGILANTE_AT_NIGHT","NW_MIDNIGHT_FALLEN",5]
 ]){
  const skills=weapon===500134?{}:{[data[key].id]:level};
  const load={upperRanks:skills,capsuleProcs:gear(weapon,hat,skills).procs};
  const g={player:{x:0,y:0},stats:{ext:{renewalLoadout:load}},enemiesInRadius:()=>[target]};
  cast(g,key,target);
  cast(g,trigger,target);
  assert.deepEqual(hits.splice(0),[[key,level]],trigger);
  load.capsuleProcs=gear(weapon,hat,skills,11).procs;
  cast(g,trigger,target);
  assert.equal(hits.length,0);
 }
});
