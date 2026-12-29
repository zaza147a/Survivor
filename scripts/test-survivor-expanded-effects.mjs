// Run the numeric regressions in the existing PR acceptance suite.
import "./test-survivor-buff-damage.mjs";
import "./test-survivor-spirit-buffs.mjs";
import "./test-survivor-summon-buffs.mjs";
import "./test-survivor-upper-buffs.mjs";
import "./test-survivor-telescope-aid.mjs";
// Renewal 1c330583, db/re/skill_db.yml and src/map/skills. Solo exceptions
// (full charms, no Zeny or SP, permanent songs, duet) are explicit fixtures.
import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {runInNewContext} from "node:vm";
import {capsuleGearEffects} from "./survivor-capsule.mjs";
const read=name=>readFileSync(new URL("./survivor-"+name,import.meta.url),"utf8");
const rows=JSON.parse(read("upper.json")),skills={};
const renewal=read("renewal-skills.js");
const dash=renewal.slice(renewal.indexOf("function survivorDashLanding("),renewal.indexOf("function survivorInvestigate("));
const api=runInNewContext(read("skill-hp.js")+"\n"+dash+read("upper.js")+`
survivorRegisterUpper();
({upperPerformance,upperResistance,upperDebuff,upperCoinCast,upperCharm,upperTarot,upperIncoming,upperOutgoing,
 upperSetups,survivorUpperDescription,survivorUpperCast,survivorUpperAim,survivorUpperReady,upperRatio,upperAttack})`,{
 survivorUpperData:rows,survivorRenewal:skills,survivorWeaponAttackKeys:new Set(),we:{bash:{}},re:{icons:new Set(),strs:new Map()},
 survivorOriginalEquipment:{1:{Attack:100}},survivorEnemyStatusImmune:e=>!!e.def.boss,survivorOriginalMonster:e=>e,
 survivorBaseSkillRank:(g,w)=>w.rank,survivorAreaScale:()=>1,survivorExtraTargetCount:()=>0,
 survivorEndowedWeaponElement:()=> "neutral",survivorRenewalValue:(a,r,d=0)=>(Array.isArray(a)?a[r-1]:a)??d,
 survivorBuffBlocksRefresh:()=>false,survivorDisplaySplitHit:(g,n,f)=>f(),survivorWeaponSkillComponents:()=>({}),
 survivorMagicComponents:()=>({}),survivorSetRenewalBuff:(g,id,d,apply)=>{g.survivorRenewalBuffs.set(id,{until:g.time+d});apply(g.stats)},
 survivorSkillLandingSafe:()=>true,ge:()=>.2
});
const batch="PR_MAGNIFICAT WZ_ESTIMATION BS_REPAIRWEAPON MO_ABSORBSPIRITS CH_SOULCOLLECT NV_HELPANGEL CG_MOONLIT CG_MARIONETTE CG_SPECIALSINGER CG_HERMODE CG_TAROTCARD WM_POEMOFNETHERWORLD WM_VOICEOFSIREN WM_DEADHILLHERE WM_LULLABY_DEEPSLEEP WM_SIRCLEOFNATURE WM_RANDOMIZESPELL WM_GLOOMYDAY WM_GREAT_ECHO WM_SONG_OF_MANA WM_SOUND_OF_DESTRUCTION WM_SATURDAY_NIGHT_FEVER WM_MELODYOFSINK WM_BEYOND_OF_WARCRY WM_UNLIMITED_HUMMING_VOICE TR_RETROSPECTION TR_KVASIR_SONATA TR_GEF_NOCTURN TR_ROKI_CAPRICCIO TR_AIN_RHAPSODY TR_NIPELHEIM_REQUIEM KO_YAMIKUMO KO_SETSUDAN KO_HAPPOKUNAI KO_MUCHANAGE KO_MAKIBISHI KO_MEIKYOUSISUI KO_ZANZOU KO_KYOUGAKU KO_JYUSATSU KO_KAHU_ENTEN KO_HYOUHU_HUBUKI KO_KAZEHU_SEIRAN KO_DOHU_KOUKAI KO_KAIHOU KO_ZENKAI KO_GENWAKU KO_IZAYOI KG_KAGEHUMI KG_KYOMU KG_KAGEMUSYA OB_ZANGETSU OB_OBOROGENSOU OB_AKAITSUKI SS_SHINKIROU SS_SHIMIRU SS_TOKEDASU SS_AKUMUKESU SS_FOUR_CHARM DC_UGLYDANCE BD_ADAPTATION NJ_NINPOU MG_SRECOVERY".split(" ");
function setup(){
 const e={x:50,y:0,def:{},hp:1e7,maxHp:1e7,Level:10,Int:10,nightmareUntil:5};
 const g={player:{x:0,y:0},hp:8000,time:0,stats:{dex:100,luk:100,atk:500,matk:500,maxHp:10000,regen:10,
 ext:{renewalLoadout:{level:200,jobLevel:60,mainWeapon:{itemId:1},upperRanks:{ro_wm_lesson:10,dagger_throwing:1}},upper:{fireCharm:1},renewalFrontAtk:{melee:200}}},
 charExp:{level:200,jobLevel:60},enemies:[e],priorityEnemies:()=>[e],enemiesInRadius:()=>[e],survivorRenewalBuffs:new Map(),
 queue:[],schedule(d,f){this.queue.push([d,f]);},damageEnemy(t,n,h){assert.ok(Number.isFinite(n));t.hp-=n;this.lastHit=h;return n;},healPlayer(n){this.hp+=n;}};
 return {g,e};
}
for(const key of batch)test("expanded "+key,()=>{
 const s=skills[rows[key].id];assert.ok(s);
 for(let r=1;r<=s.rank;r++){
  const text=api.survivorUpperDescription(s,r);
  assert.doesNotMatch(text,/undefined|NaN|目前尚未支援/);
  const {g,e}=setup(),w={id:s.id,rank:r,mod:()=>({hit:{}}),reach:()=>400};
  if(s.kind==="highUtility"){
   assert.equal(api.survivorUpperReady(g,s,r),false);assert.match(text,/前置/);continue;
  }
  const aim=api.survivorUpperAim(g,w,s);assert.ok(aim);
  assert.equal(api.survivorUpperCast(g,w,s,aim),true);
  if(s.kind==="attack"||["KO_HAPPOKUNAI","KO_MUCHANAGE"].includes(key))assert.ok(e.hp<e.maxHp);
  if(key==="KO_HAPPOKUNAI")assert.equal(e.maxHp-e.hp,500+180*(r+5));
  if(key==="KO_KAIHOU")assert.equal(g.lastHit.element,"fire");
  if(key==="SS_SHINKIROU")assert.equal(g.mirages[0].until,20);
  if(key==="SS_AKUMUKESU")assert.equal(e.nightmareUntil,0);
  if(key==="NV_HELPANGEL"||key==="KO_MEIKYOUSISUI"){g.queue.shift()[1]();assert.equal(g.hp,8000+(key==="NV_HELPANGEL"?1000:r*200));}
  if(key==="KO_ZANZOU")assert.equal(g.lure.hp,3000*(1+r));
  if(key==="KG_KAGEMUSYA"){assert.equal(api.upperIncoming(g,e,100,false,true,false,true),100);assert.equal(g.shadowBlocks,r*2-1);}
 }
});
test("duet resistance, sleep, expiry, immunity",()=>{
 const {g,e}=setup();
 for(const [k,magic] of [["TR_AIN_RHAPSODY",false],["TR_GEF_NOCTURN",true]]){
  for(const paired of [false,true])for(let r=1;r<=5;r++){
   g.stats.ext.renewalLoadout.upperRanks.ro_tr_kvasir_sonata=1;
   g.stats.ext.upper.kvasir=Number(paired);
   const target={def:{}},stat=magic?"MRES":"RES";
   assert.ok(api.upperDebuff(g,target,k,r,30));
   assert.equal(api.upperResistance(g,target,300,magic),300-(paired?10:5)*r);
   assert.equal(api.upperResistance(g,target,300,!magic),300);
   assert.equal(api.upperResistance(g,target,4,magic),0);
   const text=api.survivorUpperDescription(skills[rows[k].id],r);
   assert.ok(text.includes("降低 "+stat+" "+5*r+"（攜帶克瓦希爾奏鳴曲時降低 "+stat+" "+10*r+"）"));
   g.time=30;assert.equal(api.upperResistance(g,target,300,magic),300);g.time=0;
  }
 }
 assert.equal(api.upperPerformance(g,e,"WM_LULLABY_DEEPSLEEP",5,20,()=>0),19);
 assert.equal(api.upperOutgoing(g,e,{src:"test"},100),150);
 e.def.boss=true;assert.equal(api.upperDebuff(g,e,"WM_LULLABY_DEEPSLEEP",5,20),false);
});
test("coins use one probability roll, no Zeny, boss and mastery penalties",()=>{
 const {g,e}=setup();g.zeny=3;const b={...e,def:{boss:true}};
 api.upperCoinCast(g,{},[e,b],10,()=>0);assert.equal(e.maxHp-e.hp,50000);assert.equal(b.maxHp-b.hp,25000);
 g.stats.ext.renewalLoadout.upperRanks.dagger_throwing=0;
 api.upperCoinCast(g,{},[b],10,()=>0);assert.equal(b.maxHp-b.hp,37500);
 api.upperCoinCast(g,{},[b],10,()=>.99);assert.equal(b.maxHp-b.hp,37500);assert.equal(g.zeny,3);
});
test("Muchanage can miss at DEX + LUK 240 even at max rank",()=>{
 const {g,e}=setup();g.stats.dex=g.stats.luk=120;
 const damage=()=>e.maxHp-e.hp;
 for(const [rank,threshold] of [[1,.4],[10,.8]]){
  const before=damage();
  api.upperCoinCast(g,{},[e],rank,()=>threshold);
  assert.equal(damage(),before);
  const rolls=[threshold-.001,0];
  api.upperCoinCast(g,{},[e],rank,()=>rolls.shift());
  assert.equal(damage()-before,5000*rank);
  assert.equal(rolls.length,0);
 }
});
test("whips and ring conditional effects",()=>{
 const gear=(itemId,refine=0)=>capsuleGearEffects({},[{slot:itemId===2679?"accessory":"weapon",inst:{itemId,refine}}],{}).extra;
 assert.equal(gear(1984).skillVariableMs.WM_LULLABY_DEEPSLEEP,2000);
 assert.equal(gear(1980).procs.whipBlow,true);assert.equal(gear(2679).procs.resonanceTarot,true);
 for(const r of [1,9,10,15])assert.equal(gear(1972,r).procs.electricEel,Math.min(10,r));
});

test("short range infiltration, limited mirages and matching charm only",()=>{
 const {g,e}=setup();
 const s=skills.ro_ss_shimiru;
 assert.ok(!s.ranged);assert.equal(s.area,0);assert.equal(s.range,11);
 const mirage=skills.ro_ss_shinkirou;
 for(let i=0;i<3;i++)assert.ok(api.survivorUpperCast(g,{id:mirage.id,rank:1,reach:()=>160,mod:()=>({})},mirage,{e}));
 assert.equal(api.survivorUpperReady(g,mirage,1),false);
 g.time=20;assert.equal(api.survivorUpperReady(g,mirage,1),true);
 for(const [key,element,delta] of [["SS_SEKIENHOU","fire",8500],["SS_REIKETSUHOU","water",7000],["SS_RAIDENPOU","wind",8500],["SS_KINRYUUHOU","earth",5500]]){
  const ratio=()=>api.upperRatio(g,rows[key],1,api.upperAttack[key]);
  g.stats.ext.upper={fourCharm:1};
  const base=ratio();
  g.stats.ext.upper[element+"Charm"]=1;
  assert.equal(api.upperCharm(g.stats.ext.upper),element);
  assert.ok(Math.abs(ratio()-base-2*delta/100)<1e-9);
  assert.ok(api.survivorUpperReady(g,skills.ro_ko_kaihou,1));
 }
 g.stats.ext.upper={};
 for(const id of ["ro_ko_kaihou","ro_ko_zenkai"])assert.equal(api.survivorUpperReady(g,skills[id],1),false);
});
test("Tarot non-SP effects, failed roll, no reroll for SP card",()=>{
 const {g,e}=setup();
 const play=(chance,card)=>{
  const rolls=[chance,card];
  api.upperTarot(g,e,5,()=>{assert.ok(rolls.length);return rolls.shift();});
 };
 play(.99,.83);assert.equal(e.hp,e.maxHp);
 play(0,0);assert.equal(e.hp,e.maxHp);
 play(0,.83);assert.equal(e.hp,e.maxHp-4444);
 play(0,.90);assert.equal(e.tarotWorld,30);
});

// Target selection is a preference, never a new combo prerequisite.
for(const [key,rule] of api.upperSetups)test("AI setup "+key,()=>{
 const {g,e}=setup(),s=skills[rows[key].id];
 e.nightmareUntil=0;
 const w={id:s.id,rank:5,reach:()=>320},aim=()=>api.survivorUpperAim(g,w,s)?.e;
 const a={id:rule.ids[0],timer:0,aim:()=>({e})};
 assert.ok(skills[a.id]);assert.ok(!api.upperSetups.has(skills[a.id].key));
 g.weapons=[w];g.survivorCanAttack=()=>true;
 if(key==="IG_RADIANT_SPEAR"||key==="IG_IMPERIAL_CROSS"){
  assert.equal(aim(),undefined);
  g.survivorRenewalBuffs.set(rows.IG_ATTACK_STANCE.id,{until:Infinity});
 }
 assert.equal(aim(),e);
 g.weapons.push(a);
 a.timer=.2;assert.equal(aim(),e);
 a.timer=0;g.survivorCanAttack=()=>false;assert.equal(aim(),e);
 g.survivorCanAttack=()=>true;a.aim=()=>({e:{}});assert.equal(aim(),e);
 a.aim=()=>({e});w.casting=true;assert.equal(aim(),e);
 w.casting=false;assert.equal(aim(),undefined);assert.equal(aim(),e);
 if(a.id==="ro_tr_soundblend"){
  e.upperSoundBlendUntil=20;
  assert.equal(aim(),e);
  // A previous field must not block a new cast after cooldown.
  assert.equal(api.survivorUpperAim(g,w,skills[a.id]).e,e);
  g.time=20;assert.equal(aim(),undefined);
 }
});
