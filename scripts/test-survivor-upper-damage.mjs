import "./test-survivor-consumables.mjs";
import {capsuleFrontierActive,capsuleGearEffects,capsuleProcStats} from "./survivor-capsule.mjs";
import "./test-survivor-climax.mjs";
// Numeric fixtures from landgris ROCalculator skills.json, SHA-256
// 737fb62c0e30e91c530de35cc541e0d15ed1bbc2886cdc6938b1e7ce0434a8a9.
// Calculator defaults for prerequisite ranks, explicit stats below. Values are
// percentages before DEF, except Dragon Breath which is HP/SP-based raw damage.
import {readFileSync} from "node:fs";
import {runInNewContext} from "node:vm";
import assert from "node:assert/strict";
const read=file=>readFileSync(new URL(file,import.meta.url),"utf8");
const rows=JSON.parse(read("survivor-upper.json"));
const expected=JSON.parse(read("survivor-upper-reference.json"));
const helpers={
 survivorSharedAttackInterval:()=>.25,survivorRaidDamage:(_,n)=>n,
 survivorSkillLandingSafe:()=>true, // damage fixtures have no active warnings
 survivorRenewal:Object.fromEntries(Object.values(rows).map(s=>[s.id,s])),
 re:{},survivorBaseSkillRank:(_,w)=>w.rank,survivorAreaScale:()=>1,
 ge:()=>0, // force the three-hit calculator variant of Frenzy Shot
 survivorDisplaySplitHit:(_,n,apply)=>apply(),survivorWeaponSkillComponents:()=>({}),survivorMagicComponents:()=>({}),
 survivorOriginalMonster:e=>e,survivorEnemyStatusImmune:()=>true,
 survivorUpperData:rows,survivorOriginalEquipment:{1:{Weight:1200,WeaponLevel:4}},
 survivorEndowedWeaponElement:()=> "neutral",
 survivorRenewalValue:(a,r,f=0)=>(Array.isArray(a)?a[r-1]:a)??f
};
const {upperSpiritHealing,upperFuture285,upperFollowUp,shadowBasicMod,frontierAfterCast,upperFrontierProc,upperAutoSquare,upperSpendAbyssOrb,upperIncoming,upperOutgoing,upperProfile,upperExceed,upperSummon,upperBreath,upperAttack,upperStrike,upperTrapBonus,survivorUpperApply,survivorUpperDerived,survivorUpperCast,survivorUpperAim,windhawkField,geneticField,survivorUpperReady,survivorUpperDescription}=runInNewContext(
 read("survivor-renewal-skills.js").match(/function survivorGunBleeding[\s\S]*?\n\}/)[0]+"\n"+read("survivor-skill-hp.js")+"\n"+read("survivor-upper.js")+"\n;({upperSpiritHealing,upperFuture285,upperFollowUp,shadowBasicMod,frontierAfterCast,upperFrontierProc,upperAutoSquare,upperSpendAbyssOrb,upperIncoming,upperOutgoing,upperProfile,upperExceed,upperSummon,upperBreath,upperAttack,upperStrike,upperTrapBonus,survivorUpperApply,survivorUpperDerived,survivorUpperCast,survivorUpperAim,windhawkField,geneticField,survivorUpperReady,survivorUpperDescription})",helpers);
// Korean live server. Per-rank base percentages before mastery, traits and Base Lv.
// kROM rank tables and single-player exceptions: docs/spirits-and-doram-acceptance.md.
const spiritBase={SOA_EXORCISM_OF_MALICIOUS_SOUL:[150,300,450,600,750],SOA_FIELD_OF_KIRIN:[2400,3950,5500,7050,8600],
 "SH_CHUL_HO_BATTERING": [ 800, 1050, 1300, 1550, 1800, 2050, 2300
 ],
 "SH_CHUL_HO_SONIC_CLAW": [ 4100, 6750, 9400, 12050, 14700, 17350, 20000
 ],
 "SH_HOGOGONG_STRIKE": [ 380, 580, 780, 980, 1180, 1380, 1580
 ],
 "SH_HOWLING_OF_CHUL_HO": [ 1650, 2700, 3750, 4800, 5850, 6900, 7950
 ],
 "SH_HYUN_ROK_CANNON": [ 3700, 5950, 8200, 10450, 12700, 14950, 17200
 ],
 "SH_HYUN_ROK_SPIRIT_POWER": [ 550, 750, 950, 1150, 1350, 1550, 1750
 ],
 "SH_HYUN_ROKS_BREEZE": [ 1400, 2150, 2900, 3650, 4400, 5150, 5900
 ],
 "SOA_CIRCLE_OF_DIRECTIONS_AND_ELEMENTALS": [ 2500, 4500, 6500, 8500, 10500
 ],
 "SOA_TALISMAN_OF_BLACK_TORTOISE": [ 3750, 5350, 6950, 8550, 10150
 ],
 "SOA_TALISMAN_OF_BLUE_DRAGON": [ 3900, 6550, 9200, 11850, 14500
 ],
 "SOA_TALISMAN_OF_FOUR_BEARING_GOD": [ 300, 550, 800, 1050, 1300
 ],
 "SOA_TALISMAN_OF_RED_PHOENIX": [ 3800, 5950, 8100, 10250, 12400
 ],
 "SOA_TALISMAN_OF_SOUL_STEALING": [ 1750, 3000, 4250, 5500, 6750
 ],
 "SOA_TALISMAN_OF_WHITE_TIGER": [ 1800, 3000, 4200, 5400, 6600
 ],
 "SP_CURSEEXPLOSION": [ 500, 600, 700, 800, 900, 1000, 1100, 1200, 1300, 1400
 ],
 "SP_SHA": [ 5, 10, 15, 20, 25
 ],
 "SP_SPA": [ 750, 1000, 1250, 1500, 1750, 2000, 2250, 2500, 2750, 3000
 ],
 "SP_SWHOO": [ 1700, 1900, 2100, 2300, 2500, 2700, 2900, 3100, 3300, 3500
 ],
 "SU_BITE": [ 200
 ],
 "SU_CN_METEOR": [ 300, 400, 500, 600, 700
 ],
 "SU_LUNATICCARROTBEAT": [ 300, 400, 500, 600, 700
 ],
 "SU_PICKYPECK": [ 300, 400, 500, 600, 700
 ],
 "SU_SCAROFTAROU": [ 100, 200, 300, 400, 500
 ],
 "SU_SCRATCH": [ 100, 150, 200
 ],
 "SU_SV_STEMSPEAR": [ 700, 700, 700, 700, 700
 ],
 "SU_SVG_SPIRIT": [ 400, 550, 700, 850, 1000
 ]
};
const koreanBase={...spiritBase,
 DK_HACKANDSLASHER:[1500,2500,3500,4500,5500,6500,7500,8500,9500,10500],
 DK_DRAGONIC_BREATH:[650,1050,1450,1850,2250,2650,3050,3450,3850,4250],
 DK_MADNESS_CRUSHER:[6100,10450,14800,19150,23500],
 DK_DRAGONIC_PIERCE:[1630,2360,3090,3820,4550],
 IG_OVERSLASH:[260,520,780,1040,1300,1560,1820,2080,2340,2600],
 IG_IMPERIAL_PRESSURE:[6400,9050,11700,14350,17000],
 SHC_SAVAGE_IMPACT:[130,260,390,520,650,780,910,1040,1170,1300],
 SHC_SHADOW_STAB:[650,1300,1950,2600,3250],
 SHC_IMPACT_CRATER:[200,400,600,800,1000],
 ABC_ABYSS_SQUARE:[900,1800,2700,3600,4500],
 ABC_FRENZY_SHOT:[1175,2000,2825,3650,4475,5300,6125,6950,7775,8600],
 ABC_CHASING_SHOT:[2600,3450,4300,5150,6000],
 SKE_NOON_BLAST:[3300,4850,6400,7950,9500],
 SKE_MIDNIGHT_KICK:[2550,4250,5950,7650,9350],
 SKE_SKY_SUN:[1900,3550,5200,6850,8500],
 SKE_SKY_MOON:[1750,2250,2750,3250,3750],
 BO_MAYHEMIC_THORNS:[540,880,1220,1560,1900,2240,2580,2920,3260,3600],
 BO_DUST_EXPLOSION:[1120,1740,2360,2980,3600],
 IQ_MASSIVE_F_BLASTER:[2500,5000,7500,10000,12500,15000,17500,20000,22500,25000],
 IQ_SECOND_JUDGEMENT:[2500,3000,3500,4000,4500],
 IQ_THIRD_CONSECRATION:[1250,2500,3750,5000,6250],
 AG_DESTRUCTIVE_HURRICANE:[3850,7100,10350,13600,16850],
 AG_SOUL_VC_STRIKE:[380,710,1040,1370,1700],
 AG_CRYSTAL_IMPACT:[1800,3200,4600,6000,7400],
 AG_ASTRAL_STRIKE:[3300,5900,8500,11100,13700,16300,18900,21500,24100,26700],
 HN_SHIELD_CHAIN_RUSH:[1900,3200,4500,5800,7100,8400,9700,11000,12300,13600],
 HN_METEOR_STORM_BUSTER:[900,1500,2100,2700,3300,3900,4500,5100,5700,6300],
 HN_MEGA_SONIC_BLOW:[1725,2550,3375,4200,5025,5850,6675,7500,8325,9150],
 SS_KUNAIKAITEN:[2350,3700,5050,6400,7750],
 SS_KUNAIKUSSETSU:[750,1200,1650,2100,2550,3000,3450,3900,4350,4800],
 SS_HITOUAKUMU:[22500],
 SS_KAGEAKUMU:[22500],
 SS_ANKOKURYUUAKUMU:[17500],
 CD_ARBITRIUM:[1200,2400,3600,4800,6000,7200,8400,9600,10800,12000],
 CD_EFFLIGO:[1800,3600,5400,7200,9000,10800,12600,14400,16200,18000],
 CD_PETITIO:[1375,2750,4125,5500,6875,8250,9625,11000,12375,13750],
 CD_FRAMEN:[1550,3100,4650,6200,7750],
 EM_DIAMOND_STORM:[3600,6600,9600,12600,15600],
 EM_TERRA_DRIVE:[3600,6600,9600,12600,15600],
 EM_PSYCHIC_STREAM:[5600,9450,13300,17150,21000],
 MT_RUSH_STRIKE:[4400,8150,11900,15650,19400],
 MT_POWERFUL_SWING:[1180,2060,2940,3820,4700],
 NW_THE_VIGILANTE_AT_NIGHT:[350,700,1050,1400,1750],
 NW_WILD_FIRE:[5050,8600,12150,15700,19250],
 NW_WILD_SHOT:[1080,1310,1540,1770,2000],
 NW_MIDNIGHT_FALLEN:[3350,4200,5050,5900,6750],
};
for(const [key,values] of Object.entries(koreanBase)){
 const [base,step]=upperAttack[key]??upperFuture285[key];
 assert.equal(values.length,rows[key].max,key);
 assert.deepEqual(values.map((_,i)=>base+step*(i+1)),values,key);
}
const buffs={SKE_MIDNIGHT_KICK:"SKE_ENCHANTING_SKY",
 RK_HUNDREDSPEAR:"DK_DRAGONIC_AURA",DK_DRAGONIC_BREATH:"DK_DRAGONIC_AURA",DK_DRAGONIC_PIERCE:"DK_DRAGONIC_AURA",
 SHC_SAVAGE_IMPACT:"SHC_SHADOW_EXCEED",SHC_ETERNAL_SLASH:"SHC_SHADOW_EXCEED",SHC_SHADOW_STAB:"GC_CLOAKINGEXCEED",SHC_CROSS_SLASH:"SHC_SHADOW_EXCEED",
 RA_AIMEDBOLT:"RA_FEARBREEZE",RA_ARROWSTORM:"RA_FEARBREEZE",LG_CANNONSPEAR:"IG_GRAND_JUDGEMENT",LG_BANISHINGPOINT:"IG_GRAND_JUDGEMENT",
 LG_OVERBRAND:"LG_MOONSLASHER",IG_CROSS_RAIN:"IG_HOLY_SHIELD",IG_RADIANT_SPEAR:"IG_GRAND_JUDGEMENT",IG_IMPERIAL_CROSS:"IG_GRAND_JUDGEMENT",
 SC_FATALMENACE:"ABC_ABYSS_DAGGER",ABC_UNLUCKY_RUSH:"ABC_HIT_AND_SLIDING",ABC_CHASING_SHOT:"ABC_HIT_AND_SLIDING",ABC_CHASING_BREAK:"ABC_HIT_AND_SLIDING"
};
const races={DK_DRAGONIC_AURA:"Angel",SHC_FATAL_SHADOW_CROW:"Dragon",IG_JUDGEMENT_CROSS:"Plant",IG_GRAND_JUDGEMENT:"Insect",SKE_ALL_IN_THE_SKY:"Demon",ABC_ABYSS_STRIKE:"Angel"};
function setup(key,ex){
 const ctx={level:237,traitValues:{POW:55,SPL:41,CON:37},traits:{patk:25},mainWeapon:{itemId:1},shieldGear:{weight:85,refine:11},
  weaponType:key==="RK_WINDCUTTER"?"2hSword":key==="SC_FATALMENACE"?"Dagger":"Bow"};
 const passives=Object.fromEntries(Object.values(rows).map(s=>[s.id,s.max]));
 passives.dagger_throwing=10;passives.ro_ht_steelcrow=10;
 return {stats:{ext:{renewalLoadout:ctx},str:109,agi:81,dex:92,int:76,vit:84,maxHp:23457,maxSp:1028},
  hp:21111,sp:802,charExp:{jobLevel:47},time:1,schedule:(t,fn)=>fn(),
  loadout:{survivorPassiveRanks:passives,survivorAttackRanks:{huuma:5,bash:10,ro_lk_spiralpierce:5}},
  survivorRenewalBuffs:new Map(ex&&buffs[key]?[["ro_"+buffs[key].toLowerCase(),{until:9}]]:[]),
  upperStacks:{spin:{count:10,until:9},bolt:{count:ex?3:0,until:9}}};
}
// Descriptions should refer to the same skills as the activation and hit checks.
for(const [key,refs] of Object.entries({
 IG_SHIELD_SLAM:["IG_HOLY_SHIELD","IG_SHIELD_MASTERY"],
 DK_SERVANT_W_CLEAVE:["DK_SERVANTWEAPON","DK_VIGOR"],
 SKE_SEVENTH_KICK:["SKE_ENCHANTING_SKY"],
 SKE_SKY_SUN:["SKE_ENCHANTING_SKY"],
 SKE_SKY_MOON:["SKE_ENCHANTING_SKY"],
 SKE_STAR_LIGHT_KICK:["SKE_ENCHANTING_SKY"],
 NW_AUTO_FIRING_LAUNCHER:["NW_BASIC_GRENADE","NW_HASTY_FIRE_IN_THE_HOLE","NW_GRENADES_DROPPING"]
})){
 const tip=survivorUpperDescription(rows[key],rows[key].max);
 for(const ref of refs)assert.ok(tip.includes(rows[ref].name),key+" missing "+ref+" in "+tip);
 if(key==="IG_SHIELD_SLAM")assert.ok(!tip.includes(rows.CD_ARGUTUS_TELUM.name));
}
// Lex Expiatrix uses a different per-hit table during Competentia. Ancilla
// changes all three hits without changing the ratio or other holy spells.
{
 const s=rows.CD_LEX_EXPIATRIX,normal=[2500,3500,4500,5500,6500],powered=[2850,4200,5550,6900,8250];
 assert.deepEqual([s.max,s.requires,s.cast,s.fixed,s.delay,s.cd],[5,{CD_FRAMEN:5},3000,1500,350,500]);
 for(let r=1;r<=5;r++){
  const tip=survivorUpperDescription(s,r);
  for(const text of ["3 次聖屬性魔法","安希拉","無屬性","MATK "+normal[r-1]+"%","神聖權能","MATK "+powered[r-1]+"%","靈魂忠誠等級 × 50"])
   assert.ok(tip.includes(text),tip);
  for(const [level,SPL,fidus] of [[100,0,0],[237,41,5],[285,43,10]])
  for(const empowered of [false,true])for(const ancilla of [false,true]){
   const g=setup(s.key,false),e={x:32,y:0,hp:1e12,def:{boss:true}},hits=[];
   g.time=510;g.charExp.level=level;g.stats.matk=100;g.player={x:0,y:0};
   g.stats.ext.renewalLoadout.traitValues.SPL=SPL;
   g.loadout.survivorPassiveRanks[rows.CD_FIDUS_ANIMUS.id]=fidus;
   if(empowered)g.survivorRenewalBuffs.set(rows.CD_COMPETENTIA.id,{until:Infinity});
   if(ancilla)g.survivorRenewalBuffs.set(rows.AB_ANCILLA.id,{until:Infinity});
   g.damageEnemy=(_,n,h)=>{hits.push([n,h.element,h.survivorAttackKind]);return n};
   upperStrike(g,{mod:()=>({})},s,r,[e],e,0,e);
   const value=Math.floor(((empowered?powered:normal)[r-1]+fidus*50+SPL*5)*level/100);
   assert.deepEqual(hits,Array(3).fill([value,ancilla?"neutral":"holy","magic"]));
   upperStrike(g,{mod:()=>({})},rows.CD_FRAMEN,5,[e],e,0,e);
   assert.equal(hits[3][1],"holy");
  }
 }
}
// Target-specific Renewal checks in addition to the per-rank tables below.
{
 const roll=helpers.ge,immune=helpers.survivorEnemyStatusImmune;
 const trial=(key,level,chance,boss=false,dead=false)=>{
  const g=setup(key,false),s=rows[key],e={x:32,y:0,hp:1e8,maxHp:1e8,def:{boss}},queue=[],hits=[];
  g.charExp.level=level;g.loadout.survivorPassiveRanks={};
  Object.assign(g.stats,{atk:100,atkRanged:100,matk:100});
  Object.assign(g,{player:{x:0,y:0},enemiesInRadius:()=>[e],schedule:(t,f)=>queue.push([t,f]),
   damageEnemy:(_,n,h)=>{hits.push([n,h.element]);e.hp-=n;return n}});
  helpers.ge=()=>chance;
  upperStrike(g,{mod:()=>({})},s,s.max,[e],{x:e.x,y:e.y},96,e);
  if(dead)e.dead=true;
  for(const [,fn] of queue)fn();
  return {hits,waits:queue.map(([t])=>t),e};
 };
 for(const k of ["SU_SCAROFTAROU","SU_BITE","SU_PICKYPECK","SU_SCRATCH","SU_SV_STEMSPEAR"]){
  assert.equal(trial(k,29,0).hits.length,1,k);
  assert.deepEqual(trial(k,30,.099).waits,[1.25],k);
  assert.equal(trial(k,30,.10).hits.length,1,k);
  assert.equal(trial(k,285,.949).hits.length,2,k);
  assert.equal(trial(k,285,.95).hits.length,1,k);
  assert.equal(trial(k,285,0,false,true).hits.length,1,k);
 }
 assert.equal(trial("SU_SCAROFTAROU",100,.9,true).hits[0][0],2*trial("SU_SCAROFTAROU",100,.9).hits[0][0]);
 const rain=trial("SU_CN_METEOR",100,.5);
 assert.deepEqual(rain.waits,[.7,1.4,2.1,2.8,3.5,4.2,4.9]);
 assert.equal(rain.hits.length,7);assert.equal(trial("SU_CN_METEOR",100,0).hits.length,0);
 assert.deepEqual(rows.SH_HYUN_ROKS_BREEZE.area,[2,2,3,3,4,4,5]);
 assert.equal(trial("SP_SHA",100,.99).e.upperShaUntil,undefined);
 helpers.survivorEnemyStatusImmune=()=>false;
 assert.equal(trial("SP_SHA",100,.99).e.upperShaUntil,8);
 helpers.ge=roll;helpers.survivorEnemyStatusImmune=immune;
}
// Buff-gated 285 variants stay active across a long run and revert on removal.
for(const [key,status] of [
 ["DK_SERVANT_W_CLEAVE","DK_VIGOR"],["IG_SHIELD_SLAM","IG_HOLY_SHIELD"],
 ["BO_RAMPANT_VINE","BO_CREEPER"],["CD_LEX_EXPIATRIX","CD_COMPETENTIA"],
 ["IQ_BROKENHEAVEN","IQ_JUDGE"],["IQ_BROKENHEAVEN","IQ_THIRD_EXOR_FLAME"],
 ["TR_FUGUE_DES_FLECHES","TR_MYSTIC_SYMPHONY"],["SS_KAGEGEKIRYU","SS_NOBORU"]
]){
 const g=setup(key,false),id=rows[status].id;
 const profile=()=>upperProfile(g,rows[key],rows[key].max);
 const base=profile();
 g.survivorRenewalBuffs.set(id,{until:Infinity});
 const enhanced=profile();
 assert.notDeepEqual(enhanced,base,key);
 g.time=3600;
 assert.deepEqual(profile(),enhanced,key);
 g.survivorRenewalBuffs.delete(id);
 assert.deepEqual(profile(),base,key);
}
// kROM 6001 normal coefficient is 250 + 400 per learned rank.
// The aura entry scales the HP and SP contributions by the learned rank.
for(const aura of [false,true]){
 const key="DK_DRAGONIC_BREATH",g=setup(key,aura);
 g.stats.maxHp=40000;delete g.stats.maxSp;
 Object.assign(g.stats.ext.renewalLoadout,{level:250,traitValues:{POW:100}});
 for(let r=1;r<=10;r++){
   const p=upperProfile(g,rows[key],r);
   assert.equal(p.hits,-2);
   assert.equal(p.ranged,true);
   assert.ok(Math.abs(p.ratio*100-(aura?(950+(400+350+.0175*9987)*r)*2.5:(950+(400+250+.0125*9987)*r)*2.5))<1e-8);
 }
}
// kRO 5201/5204/5205/6608 per-hit tables. ROCalc V10 supplies POW only for the first three.
// https://ro.gnjoy.com/guide/runemidgarts/skillview.asp?lineseq=2&skillid=6608 confirms POW but omits coefficient.
for(const level of [200,285])for(const pow of [0,100,175])for(let r=1;r<=5;r++){
 const g=setup("DK_SERVANTWEAPON",false);
 g.charExp.level=level;
 g.stats.ext.renewalLoadout.traitValues.POW=pow;
 const hits=[];
 upperSummon(g,"DK_SERVANTWEAPON",r,(_,v)=>hits.push(v));
 assert.equal(hits.length,3);
 for(const v of hits)assert.ok(Math.abs(v-(600+850*r+pow*5)*level/100)<1e-7);
 for(const [key,base] of [["DK_SERVANT_W_PHANTOM",200+300*r],["DK_SERVANT_W_DEMOL",500*r]]){
  const p=upperProfile(g,rows[key],r);
  assert.equal(p.hits,5);assert.ok(Math.abs(p.ratio-Math.floor((base+pow*5)*level/100)/100)<1e-7,key);
 }
 for(const vigor of [false,true]){
  if(vigor)g.survivorRenewalBuffs.set(rows.DK_VIGOR.id,{until:Infinity});
  const p=upperProfile(g,rows.DK_SERVANT_W_CLEAVE,r);
  assert.equal(p.hits,vigor?4:3);
  assert.ok(Math.abs(p.ratio-Math.floor(((vigor?150+1050*r:300+750*r)+pow*5)*level/100)/100)<1e-7);
 }
}
// kROM level tables (Divine Pride). Same fixture stats and hit counts as above.
const korean={
 DK_HACKANDSLASHER:[885,1000],DK_MADNESS_CRUSHER:[2780,4350],DK_DRAGONIC_PIERCE:[1285,730],"DK_DRAGONIC_PIERCE(ex)":[1650,780],
 SHC_SAVAGE_IMPACT:[275,130],"SHC_SAVAGE_IMPACT(ex)":[385,160],SHC_IMPACT_CRATER:[165,200],SHC_SHADOW_STAB:[275,650],"SHC_SHADOW_STAB(ex)":[275,650],
 IG_OVERSLASH:[385,860],IG_IMPERIAL_PRESSURE:[4537,2650],
 ABC_ABYSS_SQUARE:[205,1400],"ABC_ABYSS_SQUARE(ex)":[205,1400],"ABC_CHAIN_REACTION_SHOT(2)":[1505,2650],
 ABC_FRENZY_SHOT:[905,825],ABC_CHASING_SHOT:[1935,850],"ABC_CHASING_SHOT(ex)":[2370,850],
 SKE_MIDNIGHT_KICK:[1125,1750],"SKE_MIDNIGHT_KICK(ex)":[2075,2050],
 SKE_NOON_BLAST:[2025,1600],"SKE_NOON_BLAST(ex)":[2025,1600],SKE_SKY_SUN:[525,1720],SKE_SKY_MOON:[1635,590]
};
for(const [id,[,values]] of Object.entries(expected)){
 if(korean[id]){const [base,step]=korean[id];expected[id][1]=values.map((_,i)=>(base+step*(i+1))*2.37)}
 if(id==="DK_DRAGONIC_BREATH")expected[id][1]=values.map((_,i)=>(635+(400+.00625*23457+.0125*1028)*(i+1))*2.37);
 if(id==="DK_DRAGONIC_BREATH(ex)")expected[id][1]=values.map((_,i)=>(635+(400+.00875*23457+.0175*1028)*(i+1))*2.37);
}
const failures=[];
let total=0;
for(const [id,[n,values]] of Object.entries(expected)){
 const [key,mode]=id.split("("),ex=mode==="ex)"||mode==="max)";
 const g=setup(key,ex),s=rows[key];
 assert.equal(values.length,s.max);
 values.forEach((target,i)=>{
  const r=i+1;
  let value,hits=1;
  if(key==="LG_EXEEDBREAK")value=upperExceed(g,r)*100;
  else if(key==="RK_DRAGONBREATH")value=upperBreath(g,r)*1.25;
  else if(key==="DK_SERVANTWEAPON"||key==="ABC_FROM_THE_ABYSS"){
    hits=0;upperSummon(g,key,r,(_,v)=>{value=v;hits++});
  }else{
   const p=upperProfile(g,s,r,ex?races[key]:"",ex,mode==="2)",mode==="all)");
   value=p.ratio*100;hits=p.hits;
  }
  total++;
  if(!(Math.abs(value-target)<1e-5)||hits!==(key==="ABC_FRENZY_SHOT"?2:n==="SLV"?r:Number(n)))failures.push({id,r,value,target,hits,n});
 });
}
console.log(total,"checks",failures.length,"failed",failures.filter(x=>x.r===1).map(x=>x.id));
if(failures.length)console.log(failures.slice(0,3));
assert.equal(failures.length,0);
{
 const g=setup("BO_RESEARCHREPORT",false);
 g.survivorRenewalBuffs.set("ro_bo_researchreport",{until:2});
 for(const [key,percent] of [["BO_EXPLOSIVE_POWDER",4800],["BO_MAYHEMIC_THORNS",2650],["BO_DUST_EXPLOSION",4755]]){
   assert.equal(upperProfile(g,rows[key],5).ratio,percent*237/10000,key);
 }
 for(const race of ["Plant","Formless","Demon"])for(const element of ["WATER","WIND","FIRE","GROUND"]){
   const percent=race==="Demon"?3495:3742.5;
   assert.equal(upperProfile(g,rows["BO_ACIDIFIED_ZONE_"+element],5,race).ratio,percent*237/100/100,race);
 }
}
for(const [str,percent] of [[1,2320],[90,2425],[120,2600],[130,2600]]){
 const g=setup("GN_CART_TORNADO",false);
 g.stats.str=str;
 const profile=upperProfile(g,rows.GN_CART_TORNADO,10);
 assert.equal(profile.hits,-3);
 assert.equal(profile.ratio,percent/100);
}
for(const [key,n] of Object.entries({GN_CRAZYWEED:-2,GN_HELLS_PLANT:1,GN_SPORE_EXPLOSION:-2,BO_MYSTERY_POWDER:1,GN_CARTCANNON:1,BO_DUST_EXPLOSION:5})){
 assert.equal(upperProfile(setup(key,false),rows[key],1).hits,n,key);
}
// Run registration and entry casting, including the difference between learning
// a summon and carrying it. The four Biolo species may coexist.
{
 const source=read("survivor-renewal-skills.js"),fn=name=>source.match(new RegExp("function "+name+"\\([\\s\\S]*?\\n\\}"))[0];
 const skills=["GN_CARTBOOST","WS_CARTBOOST","BO_CREEPER","BO_WOODENWARRIOR","BO_WOODEN_FAIRY","BO_HELLTREE","BO_BIONICS_M",
  "WS_CARTTERMINATION","GN_CART_TORNADO","GN_CARTCANNON","GN_SPORE_EXPLOSION","BO_RAMPANT_VINE"];
 const q={...helpers,we:{bash:{}},re:{icons:new Set(),strs:new Map()},survivorRenewal:{},survivorRenewalClients:{},survivorRenewalWeapons:{},
  survivorUpperData:Object.fromEntries(skills.map(k=>[k,rows[k]])),survivorWeaponAttackKeys:new Set(),survivorEntrySupports:new Set(),survivorPrerequisiteOnly:{}};
 runInNewContext([read("survivor-skill-hp.js"),read("survivor-upper.js"),...["survivorWeaponMasteryBonus","survivorTenRank","survivorRenewalAllowed",
  "survivorAutomaticSupport","survivorUsesSupportChannel","survivorPersistentBuff","survivorBuffBlocksRefresh",
  "survivorSetRenewalBuff","survivorStartBuffs","survivorRenewalIsPassive","survivorApplyRenewalDefinitions"].map(fn),
  "survivorRegisterUpper();survivorApplyRenewalDefinitions(we)"].join("\n"),q);
 const skill=k=>q.survivorRenewal[rows[k].id];
 assert.equal(skill("BO_BIONICS_M").kind,"upperPassive");
 const enter=(supports,agi=false,mado=false)=>{
  const g=setup("GN_CARTCANNON",false),ctx={...g.stats.ext.renewalLoadout,weaponType:"1hSword",
   damageRates:{rangedDamage:45},affinityRates:{damageRace:{formless:12,plant:5,demon:7},magicDamageRace:{plant:20}}};
  g.drEntryPlayed=true;g.player={x:0,y:0};g.buffs=new Map();g.addBuff=(id,_,t)=>g.buffs.set(id,t);
  g.weapons=Object.entries(supports).map(([key,rank])=>({id:skill(key).id,rank,mod:()=>({})}));
  g.loadout.survivorSupportRanks=Object.fromEntries(g.weapons.map(w=>[w.id,w.rank]));
  g.recomputeStats=()=>{
   g.stats.speedMult=agi?1.25:1;
   g.stats.ext={renewalLoadout:ctx,renewalIncreaseAgi:agi?10:0,madoActive:mado,renewalConditional:{baseAtk:0},renewalDerived:{hit:0,hardDef:0,geneticSwordAtk:60}};
   q.we[rows.BO_BIONICS_M.id].passive(g.stats,1,10);
   for(const entry of g.survivorRenewalBuffs.values())entry.apply(g.stats);
   q.survivorUpperDerived(g.stats,ctx);
  };
  g.recomputeStats();q.survivorStartBuffs(g);g.recomputeStats();
  for(const {id,rank} of g.weapons){
   assert.ok(q.survivorAutomaticSupport(id)&&q.survivorUsesSupportChannel(id),id);
   assert.ok(g.survivorPermanentSkills.has(id),id);
   assert.equal(g.survivorRenewalBuffs.get(id).until,Infinity,id);
   assert.equal(q.survivorUpperReady(g,q.survivorRenewal[id],rank),false,id);
   assert.doesNotMatch(q.survivorUpperDescription(q.survivorRenewal[id],rank),/undefined|NaN/);
  }
  assert.equal(ctx.damageRates.rangedDamage,45);
  assert.equal(ctx.affinityRates.damageRace.formless,12);
  return g;
 };
 for(const enabled of [false,true]){
  const g=enter(enabled?{BO_CREEPER:3,BO_WOODENWARRIOR:3,BO_WOODEN_FAIRY:3,BO_HELLTREE:1}:{});
  const load=g.stats.ext.renewalLoadout;
  assert.equal(load.damageRates.rangedDamage,enabled?65:45);
  assert.deepEqual({...load.affinityRates.damageRace},{formless:enabled?62:12,plant:enabled?55:5,demon:7});
  assert.deepEqual({...load.affinityRates.magicDamageRace},{plant:20});
  const check=(key,r,hits,ratio)=>{
   const p=q.upperProfile(g,skill(key),r);
   assert.equal(p.hits,hits,key);
   assert.ok(Math.abs(p.ratio-ratio)<1e-9,key+" Lv."+r+" "+p.ratio+" vs "+ratio);
  };
  for(let r=1;r<=10;r++){
   check("GN_CART_TORNADO",r,-3,((enabled?400:200)*r+250+256)/100);
   check("GN_SPORE_EXPLOSION",r,-2,(400+(enabled?500:200)*r+76)*237/10000);
  }
  check("GN_CARTCANNON",5,enabled?2:1,1902*237/10000);
  check("BO_RAMPANT_VINE",5,enabled?5:2,Math.floor(5175*237/100)/100);
  const e={x:24,y:0,hp:1e12,def:{}},hits=[],s=skill("GN_CARTCANNON");
  Object.assign(g.stats,{atk:100,atkRanged:100});
  g.damageEnemy=(_,n)=>{hits.push(n);return n};
  q.upperStrike(g,{id:s.id,rank:5,mod:()=>({})},s,5,[e],e,96,e);
  assert.equal(hits.length,enabled?2:1);
  assert.ok(hits.every(n=>n>0&&n===hits[0]));
 }
 for(let r=1;r<=5;r++)for(const agi of [false,true]){
  const g=enter({GN_CARTBOOST:r},agi),ext=g.stats.ext;
  assert.equal(g.stats.speedMult,r<3?2:2.5);
  assert.equal(q.survivorWeaponMasteryBonus(ext),60+10*r);
  assert.equal(q.survivorWeaponMasteryBonus({...ext,renewalLoadout:{weaponType:"Mace"}}),10*r);
  assert.equal(q.survivorUpperReady(g,skill("WS_CARTTERMINATION"),10),false);
 }
 const ws=enter({WS_CARTBOOST:1});
 assert.equal(q.survivorUpperReady(ws,skill("WS_CARTTERMINATION"),10),true);
 assert.equal(q.survivorWeaponMasteryBonus(ws.stats.ext),60);
 assert.equal(ws.stats.speedMult,1.25);
 assert.equal(enter({WS_CARTBOOST:1},true).stats.speedMult,1.25);
 assert.equal(enter({WS_CARTBOOST:1},false,true).stats.speedMult,1);
}
const references=new Set(Object.keys(expected).map(id=>id.split("(")[0]));
// Other direct attacks use rAthena renewal at 1c3305835acb7387463b9e1395c2b58082bc8a1b.
// Compute fixture percentages separately from the skill dispatcher and its tables.
const floor=Math.floor,lv=(x,d=100)=>floor(x*237/d);
const formulas={
 AB_JUDEX:r=>lv(300+70*r),AB_ADORAMUS:r=>lv(300+250*r),
 CD_ARBITRIUM:r=>lv(1200*r+637),CD_FRAMEN:r=>lv(1600*r+123),CD_DIVINUS_FLOS:r=>lv(4000*r+1110),
 CD_PNEUMATICUS_PROCELLA:r=>lv(590+2100*r),CD_EFFLIGO:r=>lv(1800*r+465),CD_PETITIO:r=>lv(1875*r+275),
 CD_PUNITIO:r=>lv(1625+550*r),CD_LEX_EXPIATRIX:r=>lv(2205+1000*r),
 // kRO 285 draft, 237 Base, 55 POW, 37 CON and maxed prerequisites.
 DK_SERVANT_W_CLEAVE:r=>lv(575+750*r),IG_SHIELD_SLAM:r=>lv(4275+4000*r),
 BO_RAMPANT_VINE:r=>lv(1675+700*r),ABC_PHANTOM_DAGGER:r=>lv(7275+1150*r),
 AG_WRAITH_DASH:r=>lv(3000+4000*r),IQ_BROKENHEAVEN:r=>lv(2725+1100*r),
 WH_FRAGMENT_BOLT:r=>lv(3185+800*r),TR_FUGUE_DES_FLECHES:r=>lv(485+250*r),
 SS_KAGEGEKIRYU:r=>lv(650*r+1200),SKE_SEVENTH_KICK:r=>lv(7000*r+275),
 HN_WIND_CUTTER_TURBO:r=>lv(550*r+425),HN_HIGH_MAGNUM_BREAK:r=>lv(1600*r+425),
 ...Object.fromEntries(["SOLID","DEEPBLIND","SWIFT","FLAME"].map(t=>["WH_"+t+"TRAP_ATK",r=>lv(3950*r+435)])),
 WM_GREAT_ECHO:r=>(750+500*r)*2*2.37,KO_SETSUDAN:r=>100*r*2.37,KO_KAIHOU:()=>2000*2.37,SS_SHIMIRU:r=>(700*r+185)*2.37,SS_TOKEDASU:r=>(700*r+185)*2.37,
 CG_ARROWVULCAN:r=>(500+100*r)*2.37,WM_METALICSOUND:r=>(600+120*r)*2.37,WM_REVERBERATION:r=>(700+300*r)*2.37,
 WM_SEVERE_RAINSTORM:r=>(100*r+86.5)*2.37,KO_HUUMARANKA:r=>(609+150*r)*2.37,KO_BAKURETSU:r=>292*r*2.37+470,KO_JYUMONJIKIRI:r=>200*r*2.37,
 TR_SOUNDBLEND:r=>(120*r+205)*2.37,TR_ROSEBLOSSOM:r=>(200+2000*r+37*15)*2.37,TR_RHYTHMSHOOTING:r=>(550+950*r+37*25)*2.37,
 TR_METALIC_FURY:r=>(3850*r+41*7.5)*2.37,TR_RHYTHMICAL_WAVE:r=>(250+3650*r+820)*2.37,
 HN_DOUBLEBOWLINGBASH:r=>(360+430*r)*2.37,HN_MEGA_SONIC_BLOW:r=>(1120+875*r)*2.37,
 HN_SHIELD_CHAIN_RUSH:r=>(765+1330*r)*2.37,HN_SPIRAL_PIERCE_MAX:r=>(1165+1530*r)*2.37,
 HN_METEOR_STORM_BUSTER:r=>(423+650*r)*2.37,HN_JUPITEL_THUNDER_STORM:r=>(1830*r+123)*2.37,
 HN_JACK_FROST_NOVA:r=>(564+530*r)*2.37,HN_HELLS_DRIVE:r=>(1823+940*r)*2.37,
 HN_NAPALM_VULCAN_STRIKE:r=>(473+690*r)*2.37,HN_GROUND_GRAVITATION:r=>(3410+1540*r)*2.37,
 SS_SEKIENHOU:r=>(805+1800*r)*2.37,SS_REIKETSUHOU:r=>(655+1350*r)*2.37,SS_RAIDENPOU:r=>(805+1800*r)*2.37,
 SS_KINRYUUHOU:r=>(1005+1650*r)*2.37,SS_ANTENPOU:r=>(655+950*r)*2.37,SS_ANKOKURYUUAKUMU:()=>17910*2.37,
 SS_KUNAIWAIKYOKU:r=>(465+700*r)*2.37,SS_KUNAIKAITEN:r=>(1220+2350*r)*2.37,SS_KUNAIKUSSETSU:r=>(575+500*r)*2.37,
 SS_HITOUAKUMU:()=>23050*2.37,SS_FUUMASHOUAKU:r=>(1015+400*r)*2.37,SS_FUUMAKOUCHIKU:r=>(1175+2750*r)*2.37,
 SS_KAGEGARI:r=>(765+950*r)*2.37,SS_KAGENOMAI:r=>(970+1600*r)*2.37,SS_KAGEGISSEN:r=>(1775+2450*r)*2.37,SS_KAGEAKUMU:r=>(22500*r+550)*2.37,
 WL_TETRAVORTEX:r=>800+400*r,
 WL_CRIMSONROCK:r=>(700+r*600)*237/100,
 WL_EARTHSTRAIN:r=>(1000+r*600)*237/100,
 WL_JACKFROST:r=>(1000+r*300)*237/100,
 WL_CHAINLIGHTNING:r=>(400+r*100)*237/100+800,
 WL_SOULEXPANSION:r=>(1000+r*200+76)*237/100,
 WL_HELLINFERNO:r=>400*r*2.37,
 WL_COMET:r=>(2500+r*700)*237/100,
 AG_FLORAL_FLARE_ROAD:r=>(50+r*740+41*5)*237/100,
 AG_ALL_BLOOM:r=>(200+r*1200+41*5)*237/100,
 AG_RAIN_OF_CRYSTAL:r=>(180+r*760+41*5)*237/100,
 AG_FROZEN_SLASH:r=>(450+r*950+41*5)*237/100,
 AG_CRYSTAL_IMPACT:r=>(400+r*1400+41*10)*237/100,
 AG_TORNADO_STORM:r=>(100+r*760+41*5)*237/100,
 AG_STORM_CANNON:r=>(r*1550+41*5)*237/100,
 AG_DESTRUCTIVE_HURRICANE:r=>(600+r*3250+41*10)*237/100,
 AG_STRANTUM_TREMOR:r=>(100+r*730+41*5)*237/100,
 AG_ROCK_DOWN:r=>(r*1550+41*5)*237/100,
 AG_VIOLENT_QUAKE:r=>(200+r*1200+41*5)*237/100,
 AG_DEADLY_PROJECTION:r=>(r*2800+41*5)*237/100,
 AG_MYSTERY_ILLUSION:r=>(r*950+41*5)*237/100,
 AG_SOUL_VC_STRIKE:r=>(50+r*330+41*3)*237/100,
 AG_ASTRAL_STRIKE:r=>(700+r*2600+41*3)*237/100,
 WL_FROSTMISTY:r=>(200+100*r)*2.37,
 WL_DRAINLIFE:r=>(500+100*r+76)*2.37,
 AG_CRIMSON_ARROW:r=>(400*r+123)*2.37,

 SR_DRAGONCOMBO:r=>lv(100+80*r),SR_SKYNETBLOW:r=>lv(200*r+13),SR_EARTHSHAKER:r=>lv(300*r)+218,
 SR_FALLENEMPIRE:r=>lv(100+300*r,150),SR_TIGERCANNON:r=>(23457*(10+2*r)+1028*(5+r))*2.37/400,
 SR_RAMPAGEBLASTER:r=>(350*r)*2.37,SR_KNUCKLEARROW:r=>(500+100*r)*2.37,
 SR_WINDMILL:()=>lv(329),SR_GATEOFHELL:r=>500*r*2.37,SR_GENTLETOUCH_QUIET:r=>lv(100*r+92),
 SR_HOWLINGOFLION:r=>lv(500*r),SR_RIDEINLIGHTNING:r=>40*r*2.37,
 IQ_OLEUM_SANCTUM:r=>(775+2000*r)*2.37,IQ_MASSIVE_F_BLASTER:r=>(825+2500*r)*2.37,
 IQ_EXPOSION_BLASTER:r=>(1000+2600*r)*2.37,IQ_FIRST_BRAND:r=>(275+1200*r)*2.37,
 IQ_SECOND_FLAME:r=>(695+2900*r)*2.37,IQ_SECOND_FAITH:r=>(375+2300*r)*2.37,
 IQ_SECOND_JUDGEMENT:r=>(2385+500*r)*2.37,IQ_THIRD_PUNISH:r=>(1000+1800*r)*2.37,
 IQ_THIRD_FLAME_BOMB:r=>(5241+650*r)*2.37,IQ_THIRD_CONSECRATION:r=>(550+1250*r)*2.37,
 IQ_BLAZING_FLAME_BLAST:r=>(2275+3800*r)*2.37,
 // ROCalculator presets at STR 109, INT 76, POW 55 and Base 237.
 GN_CRAZYWEED:r=>(700+100*r)*2.37,GN_HELLS_PLANT:r=>(100*r+380)*2.37,
 GN_CART_TORNADO:r=>506+200*r,GN_CARTCANNON:r=>(350*r+152)*2.37,GN_SPORE_EXPLOSION:r=>(476+200*r)*2.37,
 BO_EXPLOSIVE_POWDER:r=>(885+650*r)*2.37,BO_MAYHEMIC_THORNS:r=>(585+340*r)*2.37,
 BO_MYSTERY_POWDER:r=>(1555+4000*r)*2.37,BO_DUST_EXPLOSION:r=>(555+620*r)*2.37,
 ...Object.fromEntries(["FIRE","GROUND","WATER","WIND"].map(element=>["BO_ACIDIFIED_ZONE_"+element,r=>(400*r+330)*2.37])),
 RK_PHANTOMTHRUST:r=>lv(180+20*r,150),
 LG_PINPOINTATTACK:r=>lv(100*r+405,120),LG_RAGEBURST:()=>lv(3000+2346),
 LG_MOONSLASHER:r=>lv(120*r+400),LG_HESPERUSLIT:r=>lv(300*r+14),
 RA_CLUSTERBOMB:r=>200+100*r,RA_WUGDASH:()=>300,RA_WUGSTRIKE:r=>200*r,
 RA_WUGBITE:r=>400+200*r+(r===5?100:0),RA_SENSITIVEKEEN:r=>100+50*r,
 RA_FIRINGTRAP:()=>100,RA_ICEBOUNDTRAP:()=>100,GC_DARKILLUSION:()=>100,
 GC_COUNTERSLASH:r=>lv(300+150*r,120)+162+188,GC_VENOMPRESSURE:()=>1000,
 GC_PHANTOMMENACE:()=>300,GC_DARKCROW:r=>100*r,SC_FEINTBOMB:r=>lv((r+1)*46*4,120),
 DK_SERVANT_W_SIGN:r=>lv(1300+2200*r+275),DK_SERVANT_W_PHANTOM:r=>lv(200+300*r+275),DK_SERVANT_W_DEMOL:r=>lv(500*r+275),
 WH_HAWKRUSH:r=>lv(floor((500*r+185)*1.5)),WH_HAWKBOOMERANG:r=>lv((600*r+370)*1.5),
 SHC_DANCING_KNIFE:r=>lv(200*r+275),
 SKE_RISING_SUN:r=>lv(775+650*r),SKE_RISING_MOON:r=>lv(975+500*r),
 SKE_TWINKLING_GALAXY:r=>lv(525+630*r),SKE_STAR_BURST:r=>lv(775+450*r),
 SKE_SUNSET_BLAST:r=>lv(1475+550*r),SKE_DAWN_BREAK:r=>lv(1025+900*r),SKE_STAR_CANNON:r=>lv(425+700*r)
};
for(const key of ["WH_DEEPBLINDTRAP","WH_SOLIDTRAP","WH_SWIFTTRAP","WH_FLAMETRAP"])formulas[key]=r=>2*lv(850*r+185);
// TW calculator defaults and pinned Renewal expressions, without active statuses.
for(const [key,[base,step]] of Object.entries({
 SO_PSYCHIC_WAVE:[228,70],SO_VARETYR_SPEAR:[902,38],SO_DIAMONDDUST:[652,76],SO_EARTHGRAVE:[652,76],SO_CLOUD_KILL:[228,40],SO_POISON_BUSTER:[1076,300],
 EM_DIAMOND_STORM:[805,3000],EM_TERRA_DRIVE:[805,3000],EM_LIGHTNING_LAND:[905,1100],EM_VENOM_SWAMP:[905,1100],EM_CONFLAGRATION:[905,1100],EM_ELEMENTAL_BUSTER:[960,2650],EM_PSYCHIC_STREAM:[2037,3850],
 NC_BOOSTKNUCKLE:[192,240],NC_VULCANARM:[92,230],NC_ARMSCANNON:[400,350],NC_AXETORNADO:[284,180],NC_AXEBOOMERANG:[280,40],NC_POWERSWING:[400,100],NC_PILEBUNKER:[409,100],
 MT_AXE_STOMP:[725,1150],MT_MIGHTY_SMASH:[465,240],MT_TRIPLE_LASER:[1310,1150],MT_SPARK_BLASTER:[985,1400],MT_RUSH_STRIKE:[705,3750],MT_POWERFUL_SWING:[355,880],MT_ENERGY_CANNONADE:[305,750],MT_RUSH_QUAKE:[550,3600],MT_A_MACHINE:[425,700],
 RL_R_TRIP:[500,200],RL_D_TAIL:[500,200],RL_FIREDANCE:[200,100],
 NW_BASIC_GRENADE:[2185,2100],NW_HASTY_FIRE_IN_THE_HOLE:[1885,1500],NW_GRENADES_DROPPING:[1035,850],NW_MISSION_BOMBARD:[6185,1800],
 NW_MAGAZINE_FOR_ONE:[374,800],NW_THE_VIGILANTE_AT_NIGHT:[961,800],NW_ONLY_ONE_BULLET:[1311,3400],NW_SPIRAL_SHOOTING:[1511,2800],NW_WILD_FIRE:[1611,3550],NW_WILD_SHOT:[887,230],NW_MIDNIGHT_FALLEN:[2537,850]
}))formulas[key]=r=>(base+step*r)*2.37;
Object.assign(formulas,{GS_DISARM:()=>100,WS_CARTTERMINATION:r=>Math.floor(8000/(16-r)),RL_AM_BLAST:r=>3500+300*r,RL_SLUGSHOT:r=>1200*r,NC_MAGMA_ERUPTION:r=>450+50*r,RL_QD_SHOT:()=>100});
Object.assign(formulas,{NC_FLAMELAUNCHER:r=>lv(300+300*r,150),NC_COLDSLOWER:r=>lv(300+300*r,150),RL_HAMMER_OF_GOD:r=>lv(100*r),RL_MASS_SPIRAL:r=>200*r,RL_H_MINE:r=>200+200*r,RL_FIRE_RAIN:r=>3500+300*r,RL_S_STORM:r=>1700+200*r,RL_BANISHING_BUSTER:r=>(1000+200*r)*237/120,MT_OVERDRIVE_PROTOCAL:r=>lv(3375+1050*r)});
for(const k of ["EM_BURNING_FLAME","EM_FROZEN_HAIL","EM_STORM_RISE","EM_TERRA_BURST","EM_VENOM_BOMBARD"]){rows[k]={key:k,max:5,kro:6616,magic:true,hits:3};formulas[k]=r=>lv(4605+400*r);}
let other=0;
for(const [key,formula] of Object.entries(formulas)){
 const g=setup(key,false),s=rows[key];
 g.loadout.survivorPassiveRanks.ro_kn_spearmastery=10;
 for(let r=1;r<=s.max;r++){
   assert.ok(Math.abs(upperProfile(g,s,r).ratio*100-formula(r))<1e-6,key+" "+r);
   if(key==="RA_CLUSTERBOMB"||key==="RA_FIRINGTRAP"||key==="RA_ICEBOUNDTRAP"){
    const raw=92*r+380;
    assert.equal(upperTrapBonus(g,key,r),(floor(raw*1.5)+lv(raw))*(key==="RA_CLUSTERBOMB"?4:2));
   }
   other++;
 }
}
assert.deepEqual(Object.keys(upperAttack).filter(k=>!references.has(k)&&!formulas[k]&&!spiritBase[k]).sort(),
 ["RA_DETONATOR","RK_DRAGONBREATH_WATER"]);
console.log("Renewal",Object.keys(formulas).length,"skills",other,"ranks");
// Use the actual strike dispatcher to catch visual splits becoming extra damage,
// and to verify multiple targets do not inherit the primary target's bonus.
// No previous casts, learned combo ranks, AP or sphere inventory.
{
 const s=rows.IQ_THIRD_FLAME_BOMB,g=setup(s.key,false),w={rank:5,mod:()=>({}),reach:()=>96};
 const target={x:48,y:0},damage=[];
 Object.assign(g,{loadout:{survivorAttackRanks:{[s.id]:5}},player:{x:0,y:0},
  priorityEnemies:()=>[target],enemiesInRadius:()=>[target],damageEnemy:(_,n)=>damage.push(n)});
 Object.assign(g.stats,{atk:100,atkRanged:100});
 g.stats.ext.skillMaxHp=20004;
 assert.equal(survivorUpperAim(g,w,s),null);
 g.survivorRenewalBuffs.set(rows.IQ_THIRD_EXOR_FLAME.id,{until:Infinity});
 for(let i=0;i<2;i++){
  const aim=survivorUpperAim(g,w,s);
  assert.equal(aim.e,target);
  assert.equal(survivorUpperCast(g,w,s,aim),true);
  assert.deepEqual(damage.splice(0),[18486,18486,18486]);
  g.time+=2;
 }
}
for(const [key,active,rank,chain] of [
 ["SKE_SKY_MOON",true,5,["SKE_DAWN_BREAK","SKE_MIDNIGHT_KICK"]],
 ["SKE_DAWN_BREAK",true,5,["SKE_MIDNIGHT_KICK"]],
 ["SKE_SKY_MOON",false,5,[]],["SKE_SKY_MOON",true,4,[]]]){
 const g=setup(key,false),s=rows[key],target={x:24,y:0},hits=[];
 Object.assign(g,{time:500,player:{x:0,y:0},weapons:[],enemiesInRadius:()=>[target],
  damageEnemy:(_,n,h)=>{assert.ok(n>0);if(hits.at(-1)!==h.src)hits.push(h.src)}});
 Object.assign(g.stats,{atk:100,atkRanged:100,matk:100});
 Object.assign(g.stats.ext.renewalLoadout,{weaponType:"Book",upperRanks:{ro_ske_dawn_break:rank,ro_ske_midnight_kick:5},capsuleProcs:{dimension:{id:540115,refine:12}}});
 if(active)g.survivorRenewalBuffs.set("ro_ske_enchanting_sky",{until:Infinity});
 const ready=active||key!=="SKE_SKY_MOON";
 assert.equal(survivorUpperCast(g,{id:s.id,rank:5,mod:()=>({})},s,{e:target}),ready);
 assert.deepEqual(hits,ready?[key,...chain].map(k=>rows[k].id):[]);
}
// Compare damage sent to the combat pipeline before monster mitigation.
// Same stats, no consumable SP in the live case, explicit zero in the old case.
function spHit(key,old,aura=false){
 const g=setup(key,aura),s=rows[key],enemy={x:40,y:0,Level:285},hits=[];
 Object.assign(g.stats,{atk:10000,atkRanged:10000,maxHp:500000,vit:200});
 Object.assign(g.stats.ext.renewalLoadout,{level:285,traitValues:{POW:120},traits:{patk:0}});
 Object.assign(g,{hp:500000,player:{x:0,y:0},enemiesInRadius:()=>[enemy],damageEnemy:(_,n)=>hits.push(n)});
 if(old){g.sp=0;g.stats.maxSp=0}else{delete g.sp;delete g.stats.maxSp}
 upperStrike(g,{mod:()=>({})},s,s.max,[enemy],enemy,120,enemy);
 assert.ok(hits.length,key);
 return hits.reduce((a,b)=>a+b,0);
}
for(const key of ["RK_DRAGONBREATH","RK_DRAGONBREATH_WATER","DK_DRAGONIC_BREATH","SR_TIGERCANNON","SR_GATEOFHELL"]){
 for(const aura of key==="DK_DRAGONIC_BREATH"?[false,true]:[false]){
  const old=spHit(key,true,aura),now=spHit(key,false,aura);
  console.log("SP_COMPARE",key,aura,old,now);
  const reference={
   RK_DRAGONBREATH:[467400,584063],RK_DRAGONBREATH_WATER:[467400,584063],
   DK_DRAGONIC_BREATH:aura?[13919400,14417502]:[10356900,10712687],
   SR_TIGERCANNON:[10701300,10809971],SR_GATEOFHELL:[1427850,1458354]
  };
  assert.deepEqual([old,now],reference[key],key);
 }
}
// A multi-hit cast must not create a stack of identical effects on one target.
{
 const key="ABC_ABYSS_FLAME",s={...rows[key],kind:"attack"},g=setup(key,false);
 const targets=[40,80,120].map(x=>({x,y:0,hp:1000})),seen=[];
 const art="str_abc_abyss_flame_1",old=helpers.re,impact=helpers.coffeePlayImpact;
 try{
  helpers.re={manifest:{advancedJobs:JSON.parse(read("../client/assets/advanced/catalog.json")).jobs},
    strs:new Map([[art,{data:{ready:true}}]])};
  helpers.coffeePlayImpact=(game,e,id)=>seen.push([e.x,id]);
  Object.assign(g.stats,{atk:100,matk:100,atkRanged:100});
  Object.assign(g,{player:{x:0,y:0},fxRoom:()=>true,enemiesInRadius:()=>targets,damageEnemy:e=>{
   if(e===targets[0])e.hp--;
   // The second target is immortal. The third takes no damage.
   return e===targets[2]?0:1;
  }});
  upperStrike(g,{mod:()=>({})},s,s.max,targets,targets[0],120,targets[0]);
  assert.deepEqual(seen,[[40,art],[80,art]]);
 }finally{helpers.re=old;helpers.coffeePlayImpact=impact}
}
function strike(key){
 const g=setup(key,false),s=rows[key];
 const targets=["Brute","Demon","DemiHuman"].map((Race,i)=>({Race,x:40+i*40,y:0,damage:[]}));
 Object.assign(g,{player:{x:0,y:0},enemiesInRadius:()=>targets,damageEnemy:(e,n)=>e.damage.push(n)});
 Object.assign(g.stats,{atk:100,atkRanged:100,matk:100});
 upperStrike(g,{mod:()=>({})},s,s.max,targets,{x:40,y:0},120,targets[0]);
 return targets.map(e=>e.damage);
}
for(const [key,counts] of Object.entries({
 SKE_ALL_IN_THE_SKY:[1,3,3],ABC_ABYSS_SQUARE:[20,20,20],ABC_ABYSS_FLAME:[5,3,3],
 RK_SONICWAVE:[1,1,1],DK_STORMSLASH:[5,5,5],ABC_CHAIN_REACTION_SHOT:[2,2,2]
}))assert.deepEqual(strike(key).map(arr=>arr.length),counts,key);
assert.deepEqual(strike("ABC_CHAIN_REACTION_SHOT")[0],[4250,14200].map(v=>Math.round((v+555)*2.37)));
assert.deepEqual(strike("RK_DRAGONBREATH_WATER"),strike("RK_DRAGONBREATH"));
for(const aura of [false,true]){
 const key="DK_DRAGONIC_BREATH",g=setup(key,aura);
 const initial=upperProfile(g,rows[key],10).ratio;
 g.stats.ext.skillMaxHp=g.stats.maxHp;
 g.stats.maxHp*=3;
 assert.equal(upperProfile(g,rows[key],10).ratio,initial);
 g.stats.ext.skillMaxHp+=1000;
 assert.ok(upperProfile(g,rows[key],10).ratio>initial);
}
const spin=setup("SHC_IMPACT_CRATER",false);
spin.upperStacks.spin.count=2;
assert.equal(upperProfile(spin,rows.SHC_IMPACT_CRATER,5).hits,2);
spin.charExp.level=99;
assert.equal(upperProfile(spin,rows.LG_PINPOINTATTACK,1).ratio,5.05);
// Distinguish prerequisites that happen to share the same max rank in calculator presets.
const sparse=setup("IG_CROSS_RAIN",false),ctx=sparse.stats.ext.renewalLoadout;
ctx.upperRanks={ro_ig_spear_sword_m:2,ro_ig_shield_mastery:8,ro_wh_naturefriendly:3,ro_ht_steelcrow:4,ro_ra_rangermain:9};
const check=(k,r,v)=>assert.ok(Math.abs(upperProfile(sparse,rows[k],r).ratio*100-v*2.37)<1e-6,k);
check("IG_CROSS_RAIN",3,470*3+41*7);
check("IG_IMPERIAL_PRESSURE",2,3750+2650*2+50*2+41*7);
check("IG_SHIELD_SHOOTING",2,1000+(3500+150*8)*2+55*10+1100+85);
check("WH_WILD_WALK",1,1800+2800+37*5+30*7);
sparse.upperStacks.bolt={count:2,until:3};
check("WH_CRESCIVE_BOLT",5,(500+1300*5+370)*1.4);
sparse.time=3;
check("WH_CRESCIVE_BOLT",5,500+1300*5+370);
assert.equal(upperProfile(sparse,rows.WH_HAWKBOOMERANG,1,"Fish").ratio,lv(floor(970*1.3*1.5))/100);

// No inventory or consumables. Resolve the whole field on a simulated clock.
for(const key of ["GN_CRAZYWEED","GN_HELLS_PLANT"]){
 const s=rows[key],plant=key==="GN_HELLS_PLANT";
 for(let r=1;r<=s.max;r++){
  const g=setup(key,false),queue=[],events=[];
  g.player={x:0,y:0};g.stats.atk=100;
  g.schedule=(delay,fn)=>queue.push([g.time+delay,fn]);
  g.enemiesInRadius=(x,y,radius)=>{assert.equal(radius,64);return [{x,y}]};
  g.damageEnemy=(e,n,hit)=>events.push([e.x,e.y,g.time,n,hit.stunChance]);
  assert.ok(survivorUpperReady(g,s,r));
  geneticField(g,{mod:()=>({})},s,r,{x:120,y:80},64);
  if(plant){
   // Readiness checks active fields only. The scheduler owns the delay.
   assert.ok(survivorUpperReady(g,s,r));
   const second=setup(key,false);
   second.player={x:0,y:0};second.stats.atk=100;
   const pulses=[];
   second.schedule=(delay,fn)=>pulses.push([second.time+delay,fn]);
   second.enemiesInRadius=g.enemiesInRadius;
   let count=0;
   second.damageEnemy=()=>count++;
   for(const t of [1,2])pulses.push([t,()=>geneticField(second,{mod:()=>({})},s,r,{x:120,y:80},64)]);
   while(pulses.length){
    pulses.sort((a,b)=>a[0]-b[0]);
    const [t,fn]=pulses.shift();second.time=t;fn();
   }
   assert.equal(count,2*Math.floor(s.duration[r-1]/333));
  }
  while(queue.length){
   const [time,fn]=queue.shift();g.time=time;g.player.x++;fn();
   assert.ok(events.length<=541);
  }
  assert.equal(events.length,plant?Math.floor(s.duration[r-1]/333):3+Math.floor(r/2));
  events.forEach(([x,y,time,n,stun],i)=>{
   assert.equal(x,plant?i+1:56);assert.equal(y,plant?0:16);
   assert.ok(Math.abs(time-1-(plant?.333*(i+1):.15*i))<1e-7);
   assert.equal(n,Math.round(((plant?380:700)+100*r)*237/100));
   if(plant)assert.equal(stun,(20+10*r)/100);
  });
  if(plant){g.time=1+s.duration[r-1]/1000;assert.ok(survivorUpperReady(g,s,r))}
 }
}
// Exercise the dispatcher, not just its ratio helper. Isolate the primary
// target and keep secondary trap damage separate from the weapon strike.
helpers.survivorSetRenewalBuff=()=>{};
// Verify actual damage events on both targets, including the exact expiry tick.
for(const [key,enhanced] of [["BO_EXPLOSIVE_POWDER",5],["BO_MAYHEMIC_THORNS",4]]){
 const s=rows[key],g=setup(key,false),targets=[{x:10,y:0},{x:20,y:0}];
 g.stats.atk=100;
 g.player={x:0,y:0};
 for(const time of [1,2,152]){
  g.time=time;
  if(time===2)g.survivorRenewalBuffs.set("ro_bo_researchreport",{until:152});
  for(let r=1;r<=s.max;r++){
   const events=targets.map(()=>[]);
   g.damageEnemy=(e,n)=>events[targets.indexOf(e)].push(n);
   upperStrike(g,{mod:()=>({})},s,r,targets,targets[0],128,targets[0]);
   const active=time===2,powder=key==="BO_EXPLOSIVE_POWDER";
   const damage=Math.round((powder?(active?1050+750*r:885+650*r):(active?950+340*r:585+340*r))*237/100);
   for(const hits of events)assert.deepEqual(hits,Array(active?enhanced:3).fill(damage),key+" rank "+r+" time "+time);
  }
 }
}
// rAthena #10131. Check each actual hit after the original buff duration.
for(const [key,mult] of [["HN_HIGH_MAGNUM_BREAK",2],["HN_WIND_CUTTER_TURBO",2.2]]){
 const s=rows[key],g=setup(key,false),e={x:10,y:0};
 g.player={x:0,y:0};
 g.time=1800;
 g.stats.atk=10000;
 const run=active=>{
  g.stats.ext.upper={};
  if(active)survivorUpperApply(g.stats,rows.HN_BREAKINGLIMIT,1);
  const hits=[];
  g.damageEnemy=(_,n)=>hits.push(n);
  upperStrike(g,{mod:()=>({})},s,s.max,[e],e,128,e);
  return hits;
 };
 const base=run(false);
 assert.ok(base.length>0&&base.every(n=>n>0));
 assert.deepEqual(run(true),base.map(n=>Math.round(n*mult)),key);
 assert.deepEqual(run(false),base,key);
}
let split=1,casts=0;
helpers.survivorDisplaySplitHit=(_,parts,apply)=>{
 const prior=split;
 try{split=parts;return apply()}finally{split=prior}
};
for(const key of Object.keys(upperAttack)){
 const s=rows[key];
 const variants=Object.keys(expected).filter(id=>id.split("(")[0]===key&&!id.endsWith("(2)"));
 if(!variants.length)variants.push(key);
 for(const id of variants)for(let rank=1;rank<=s.max;rank++){
  const ex=/\((ex|max)\)$/.test(id),g=setup(key,ex);
  helpers.ge=key==="SU_CN_METEOR"?()=>.5:()=>0;
  if(spiritBase[key])g.loadout.survivorPassiveRanks={};
  if(key==="SOA_EXORCISM_OF_MALICIOUS_SOUL")g.spiritCastCount=1;
  g.loadout.survivorPassiveRanks.ro_kn_spearmastery=10;
  const e={Level:103,Race:ex?races[key]:"",x:ex?40:100,y:0},events=[],extra=[];
  Object.assign(g.stats,{atk:100,atkRanged:100,matk:100});
  Object.assign(g,{player:{x:0,y:0},enemiesInRadius:()=>[e],walk:{lineClear:()=>key.startsWith("AG_")||key.startsWith("WL_")},
   healPlayer(){},damageEnemy(_,n,h){if(h.survivorSecondary)extra.push(n);else events.push([n,split]);return n}});
  if(key==="ABC_ABYSS_SQUARE")g.walk.lineClear=()=>true;
  upperStrike(g,{mod:()=>({})},s,rank,[e],e,key==="ABC_ABYSS_SQUARE"?96:128,id.endsWith("(all)")?{}:e);
  const ref=expected[id],count=key==="ABC_PHANTOM_DAGGER"?4:ref?(ref[0]==="SLV"?rank:+ref[0]):Array.isArray(s.hits)?s.hits[rank-1]:s.hits??1;
  const rate=key.startsWith("RK_DRAGONBREATH")?expected.RK_DRAGONBREATH[1][rank-1]/1.25:
   key==="SU_LUNATICCARROTBEAT"?lv(spiritBase[key][rank-1]+109):
   key==="SU_CN_METEOR"?lv(spiritBase[key][rank-1]+380):
   key.startsWith("SU_")||key==="SP_SHA"?spiritBase[key][rank-1]:
   spiritBase[key]?lv(spiritBase[key][rank-1]+(key==="SOA_TALISMAN_OF_SOUL_STEALING"?123:key==="SOA_EXORCISM_OF_MALICIOUS_SOUL"?41:key==="SOA_FIELD_OF_KIRIN"?287:key.startsWith("SOA_")?205:key.startsWith("SH_")?(s.magic?205:275):0)):
   ref?ref[1][rank-1]:formulas[key]?.(rank)??((100+150*rank)*2.37);
  const pulses=({SU_CN_METEOR:rank+2,SU_BITE:2,SU_SCRATCH:2,SU_SV_STEMSPEAR:2,SU_SCAROFTAROU:2,SU_PICKYPECK:2,SH_HYUN_ROKS_BREEZE:15,SO_PSYCHIC_WAVE:rank+2,SO_CLOUD_KILL:rank*2,EM_VENOM_SWAMP:10,EM_CONFLAGRATION:10,EM_LIGHTNING_LAND:10,CD_PNEUMATICUS_PROCELLA:4,SS_KUNAIKAITEN:4,SS_KUNAIKUSSETSU:8,SS_FUUMASHOUAKU:20,WM_SEVERE_RAINSTORM:12})[key]??1;
  const flat=key==="SR_TIGERCANNON"?240*rank+4120:key==="SR_GATEOFHELL"?2346+2370+802*(1+Math.floor(rank/5)):0;
  const wanted=Array.from({length:Math.max(count,1)*pulses},()=>[Math.round(rate+flat),count<0?-count:1]);
  if(key==="NW_MISSION_BOMBARD")for(let j=1;j<=40;j++)wanted.push([Math.round((800+rank*200+10*30+37*5)*2.37),3]);
  if(key==="ABC_CHAIN_REACTION_SHOT")wanted.push([Math.round(expected[key+"(2)"][1][rank-1]),1]);
  if(key==="AG_ASTRAL_STRIKE")for(let i=0;i<12;i++)wanted.push([Math.round((650*rank+123)*2.37),1]);
  if(key==="WL_CHAINLIGHTNING")for(let i=1;i<4;i++)wanted.push([Math.round(rate)-100*i,1]);
  if(key==="CD_ARBITRIUM")wanted[1]=[lv(1200*rank+637),1];
  if(key==="WL_HELLINFERNO")wanted[1]=[Math.round(600*rank*2.37),3];
  if(key==="AG_CRIMSON_ARROW")wanted[1]=[Math.round((750*rank+205)*2.37),2];
  if(key==="TR_ROSEBLOSSOM")wanted.push([Math.round((550+3850*rank+555)*2.37),1]);
  if(key==="HN_METEOR_STORM_BUSTER"){
   wanted.length=0;
   for(let i=0;i<[3,3,4,4,5,5,5,6,6,7][rank-1];i++)wanted.push([Math.round(rate),3],[Math.round((573+350*rank)*2.37),1]);
  }
  if(key==="HN_JACK_FROST_NOVA"){
   wanted[0]=[Math.round((82+230*rank)*2.37),1];
   for(let i=0;i<Math.min(rank+2,10);i++)wanted.push([Math.round(rate),2]);
  }
  if(key==="HN_GROUND_GRAVITATION"){
   wanted[0][1]=2;
   for(let i=0;i<10;i++)wanted.push([Math.round((882+720*rank)*2.37),1]);
  }
  if(key==="NC_MAGMA_ERUPTION")for(let i=0;i<10;i++)wanted.push([800+200*rank,1]);
  assert.deepEqual(events,wanted,id+" rank "+rank);
  if(upperTrapBonus(g,key,rank))assert.deepEqual(extra,Array(events.length).fill(upperTrapBonus(g,key,rank)),id);
  casts++;
 }
}
console.log("Upper strike matrix",Object.keys(upperAttack).length,"attacks",casts,"rank and condition cases");

// twRO descriptions specify full hits under weapon, buff and recast conditions.
for(let r=1;r<=10;r++){
 const k="SC_FATALMENACE",g=setup(k,false),ctx=g.stats.ext.renewalLoadout;
 ctx.level=100;g.stats.agi=0;
 const tip=survivorUpperDescription(rows[k],r);
 assert.ok(tip.includes(120*r+"% × 2"));
 for(const type of ["Dagger","1hSword","Bow"]){
  ctx.weaponType=type;
  const p=upperProfile(g,rows[k],r);
  assert.equal(p.hits,type==="Dagger"?2:1);
  assert.equal(p.ratio*100,r*120);
 }
 g.survivorRenewalBuffs.set("ro_gc_cloakingexceed",{until:10});
 assert.equal(upperProfile(g,rows.SHC_SAVAGE_IMPACT,r).hits,3);
 const frenzy=rows.ABC_FRENZY_SHOT,e={x:25,y:0};
 for(const roll of [r/20-.001,r/20]){
  helpers.ge=()=>roll;
  let count=0;
  Object.assign(g,{player:{x:0,y:0},damageEnemy:()=>count++});
  g.stats.atk=100;
  upperStrike(g,{mod:()=>({})},frenzy,r,[e],e,0,e);
  assert.equal(count,roll<r/20?3:2);
 }
}
{
 const g=setup("SHC_ETERNAL_SLASH",false),e={x:10,y:0};
 const amounts=[];
 g.stats.atk=100;
 Object.assign(g,{player:{x:0,y:0},damageEnemy:(_,v)=>amounts.push(v)});
 for(const n of [1,2,3,4,5,5,1]){
  if(amounts.length===20)g.time+=4;
  const start=amounts.length;
  upperStrike(g,{mod:()=>({})},rows.SHC_ETERNAL_SLASH,5,[e],e,0,e);
  assert.equal(amounts.length-start,n);
 }
 assert.equal(new Set(amounts).size,1);
}
for(const k of ["WH_SOLIDTRAP","WH_FLAMETRAP","WH_DEEPBLINDTRAP","WH_SWIFTTRAP"]){
 for(let r=1;r<=5;r++){
  const g=setup(k,false);g.player={};
  let count=0;
  windhawkField(g,rows[k],r,()=>count++);
  assert.equal(count,5+r+10);
 }
}
// The three hits share a cast, so none benefit from their own new wound.
helpers.survivorRenewal={};
helpers.survivorPhysicalRanged=id=>id==="bow";
{
 const g=setup("IQ_OLEUM_SANCTUM",false),e={x:32,y:0,hp:1e7},plain={...e};
 Object.assign(g.stats,{atk:100,atkRanged:100});
 Object.assign(g,{player:{x:0,y:0},damageEnemy(target,n){target.hp-=n;return n}});
 const cast=(key,targets)=>upperStrike(g,{mod:()=>({})},rows[key],5,targets,e,128,e);
 cast("IQ_OLEUM_SANCTUM",[e]);
 assert.equal(e.upperOil.until,8);
 const before=e.hp;
 cast("IQ_EXPOSION_BLASTER",[e,plain]);
 assert.equal(before-e.hp,Math.round((450+3550*5+15*55)*2.37));
 assert.equal(1e7-plain.hp,Math.round((450+2600*5+10*55)*2.37));
 const damage=(range,kind="weapon")=>upperOutgoing(g,e,{src:"skill",survivorWeaponRange:range,survivorAttackKind:kind},100);
 assert.equal(damage("ranged"),115);assert.equal(damage("melee"),100);assert.equal(damage("ranged","magic"),100);
 g.time=8;assert.equal(damage("ranged"),100);
 const massive=rows.IQ_MASSIVE_F_BLASTER;
 for(const race of ["Demon","Brute","Angel"]){
  const profile=upperProfile(g,massive,10,race);
  assert.ok(Math.abs(profile.ratio-(race==="Angel"?25825:28150)*.0237)<1e-6);
  assert.equal(profile.hits,3);
 }
 g.massiveFlameUntil=10;
 const blast=()=>upperProfile(g,rows.IQ_BLAZING_FLAME_BLAST,5).ratio;
 assert.ok(Math.abs(blast()-24940*.0237)<1e-6);
 g.time=10;assert.ok(Math.abs(blast()-21275*.0237)<1e-6);
 for(const key of ["IQ_FIRM_FAITH","IQ_POWERFUL_FAITH","SR_GENTLETOUCH_CHANGE","SR_GENTLETOUCH_REVITALIZE","SR_RAISINGDRAGON"]){
  const stats={maxHp:20000,ext:{skillMaxHp:10000,renewalConditional:{baseAtk:0},renewalDerived:{hit:0,hardDef:0}}};
  survivorUpperApply(stats,rows[key],5);
  survivorUpperDerived(stats,{traits:{}});
  const pct=key==="SR_RAISINGDRAGON"?5:["IQ_FIRM_FAITH","SR_GENTLETOUCH_REVITALIZE"].includes(key)?10:0;
  assert.equal(stats.maxHp,20000+200*pct);
  assert.equal(stats.ext.skillMaxHp,10000+100*pct);
  assert.equal(stats.ext.renewalLoadout.traits.res,key==="IQ_FIRM_FAITH"?40:0);
  assert.equal(stats.ext.renewalLoadout.traits.patk,key==="IQ_POWERFUL_FAITH"?15:0);
  assert.equal(stats.ext.renewalConditional.baseAtk,key==="IQ_POWERFUL_FAITH"?30:key==="SR_GENTLETOUCH_CHANGE"?40:0);
 }
}
for(let r=1;r<=5;r++){
 for(const boss of [false,true]){
  const g=setup("GC_DARKCROW",false),e={x:5,y:0,hp:1e6,Class:boss?"Boss":"Normal"},hits=[];
  Object.assign(g,{basicAttack:"dagger",player:{x:0,y:0},damageEnemy(t,n,h){
   const damage=upperOutgoing(g,t,h,n);hits.push(damage);t.hp-=damage;return damage;
  }});
  Object.assign(g.stats,{atk:100,atkRanged:100});
  const cast=key=>upperStrike(g,{mod:()=>({})},rows[key],r,[e],e,0,e);
  cast("GC_DARKCROW");
  assert.deepEqual(hits,[100*r,100*r,100*r]);
  assert.equal(e.upperCrow.until,g.time+20);
  const hit=(src,range,kind="weapon")=>upperOutgoing(g,e,{src,survivorWeaponRange:range,survivorAttackKind:kind},100);
  const boosted=100+(boss?15:30)*r;
  assert.equal(hit("dagger"),boosted);
  assert.equal(hit("bash","melee"),boosted);
  assert.equal(hit("fire","melee","magic"),100);
  assert.equal(hit("bow","ranged"),100);
  g.time+=20;assert.equal(hit("dagger"),100);
  delete e.upperCrow;
  g.damageEnemy=()=>{};cast("GC_DARKCROW");assert.equal(e.upperCrow,undefined);
  g.damageEnemy=(t,n)=>{t.hp-=n;return n};
  cast("SHC_FATAL_SHADOW_CROW");assert.equal(e.upperCrow,undefined);
  g.stats.ext.renewalLoadout.upperRanks={ro_gc_darkcrow:r};
  cast("SHC_FATAL_SHADOW_CROW");
  assert.equal(e.upperCrow.until,g.time+10);
  assert.equal(hit("dagger"),boosted);
 }
}
console.log("Dark Claw: all ranks, normal and boss, missed cast, damage channels and expiry");

helpers.ge=()=>0;
helpers.survivorBuffBlocksRefresh=()=>false;
// TW item_desc_twro.json @ landgris/ROCalculator b70700e2, card 4363.
// Keep the existing db/re chance. The TW skill rank determines DEF and duration.
{
 const saved=helpers.survivorSetRenewalBuff;
 helpers.survivorRenewal.ro_hp_assumptio=rows.HP_ASSUMPTIO;
 const calls=[];
 helpers.survivorSetRenewalBuff=(g,id,duration,apply)=>{calls.push([id,duration]);apply(g.stats)};
 const g={time:1,stats:{ext:{upper:{},renewalLoadout:{cardIds:[4363],capsuleProcs:{}}}},survivorRenewalBuffs:new Map()};
 const hit=(magic,amount=100)=>upperIncoming(g,null,amount,magic,!magic,false,!magic,"neutral");
 hit(false,0);
 helpers.ge=()=>.05;
 hit(true);
 assert.equal(calls.length,0);
 helpers.ge=()=>0;
 for(const magic of [true,false]){
  g.stats.ext.upper={};
  hit(magic);
  assert.equal(g.stats.ext.upper.assumptio,1);
  assert.deepEqual(calls.at(-1),["gear_assumptio",20]);
  hit(magic);
  g.stats.ext.upper.assumptio=5;
  hit(magic);
  assert.equal(g.stats.ext.upper.assumptio,5);
 }
 assert.equal(calls.length,2);
 g.stats.ext.upper={};
 g.stats.ext.renewalLoadout.capsuleProcs.resonanceTarot=true;
 hit(false);
 assert.equal(g.stats.ext.upper.assumptio,3);
 assert.equal(calls.length,3);
 helpers.survivorSetRenewalBuff=saved;
 delete helpers.survivorRenewal.ro_hp_assumptio;
}
for(let rank=1;rank<=5;rank++){
 const g={time:1,player:{x:0,y:0},stats:{maxHp:10000,atk:300,dex:60,ext:{upper:{elbow:rank,lightningWalk:rank}}},charExp:{level:125,jobLevel:70},
 hp:10000,survivorRenewalBuffs:new Map(),recomputeStats(){},damageEnemy(e,n){e.hp-=n;return n},healPlayer(n){this.hp+=n}};
 const e={x:160,y:0,hp:10000};
 const hit=(range,magic=false)=>upperIncoming(g,e,100,magic,true,range,!magic,"neutral");
 const arm=k=>g.survivorRenewalBuffs.set(rows[k].id,{until:10});
 arm("SR_LIGHTNINGWALK");
 assert.equal(hit(true,true),100);
 assert.equal(hit(true),0);assert.equal(g.player.x,128);
 assert.equal(hit(true),100);
 g.player.x=0;g.walk={walkable:()=>true,lineClear:()=>false};arm("SR_LIGHTNINGWALK");
 assert.equal(hit(true),0);assert.equal(g.player.x,0);
 arm("SR_CRESCENTELBOW");
 assert.equal(hit(true),100);assert.equal(hit(false),100);
 assert.equal(e.hp,9900-320*rank);assert.equal(g.hp,9990-32*rank);
 hit(false);assert.equal(e.hp,9900-320*rank);
 const cure=rows.SR_GENTLETOUCH_CURE;
 g.hp=10000;
 assert.equal(survivorUpperReady(g,cure,rank),false);
 g.survivorPlayerStatuses={poison:5,blind:6,curse:7};
 assert.equal(survivorUpperReady(g,cure,rank),true);
 g.hp=1;
 assert.ok(survivorUpperCast(g,{rank},cure));
 assert.equal(g.hp,1+220*rank);assert.deepEqual(g.survivorPlayerStatuses,{curse:7});
}

for(let r=1;r<=5;r++){
 const g={time:0};
 assert.equal(upperSpendAbyssOrb(g,r,()=>.25),false);
 for(let i=0;i<5;i++)assert.equal(upperSpendAbyssOrb(g,r,()=>.24999),true);
 assert.equal(upperSpendAbyssOrb(g,r,()=>0),false);
 g.time=3-.5*r-.001;
 assert.equal(upperSpendAbyssOrb(g,r,()=>0),false);
 g.time=3-.5*r;
 assert.equal(upperSpendAbyssOrb(g,r,()=>0),true);
 assert.equal(upperSpendAbyssOrb(g,r,()=>0),false);
 g.time=100;
 assert.equal(upperSpendAbyssOrb(g,r,()=>0),true);
 assert.equal(g.abyssPool.count,4);
}

{
 const s=rows.ABC_ABYSS_SQUARE,g=setup(s.key,false),e={x:30,y:0},queue=[],hits=[];
 helpers.survivorRenewal[s.id]=s;
 Object.assign(g,{player:{x:0,y:0},enemiesInRadius:()=>[e],damageEnemy:(_,n,h)=>hits.push([n,h.element]),schedule:(dt,fn)=>queue.push([dt,fn])});
 g.stats.matk=100;
 const ranks=g.stats.ext.renewalLoadout.upperRanks={};
 assert.equal(upperAutoSquare(g,e,()=>0),false);
 ranks[s.id]=5;
 assert.equal(upperAutoSquare(g,e,()=>.2),false);
 g.abyssPool={count:0,next:10};
 const art=[];
 helpers.coffeePlayImpact=()=>{};
 helpers.re.strs=new Map([["str_abc_abyss_square_0",{data:{ready:true}}]]);
 helpers.xt=(...args)=>({args,update:()=>false});
 Object.assign(g,{time:0,fxRoom:()=>true,addFx:effect=>art.push(effect)});
 const savedScale=helpers.survivorAreaScale;
 helpers.survivorAreaScale=()=>1.25;
 try{assert.ok(upperAutoSquare(g,e,()=>.19999))}finally{helpers.survivorAreaScale=savedScale}
 assert.equal(hits.length,2);
 assert.equal(queue.length,9);
 assert.equal(art.length,1);
 assert.deepEqual(art[0].args,["str_abc_abyss_square_0",30,0,1.25,0,3000]);
 g.time=2.99;assert.equal(art[0].update(16),false);
 g.time=3;assert.equal(art[0].update(16),true);
 g.fxRoom=()=>false;
 for(const [dt,fn] of queue){g.player.x=dt<1.5?10:300;fn()}
 assert.equal(hits.length,15);
 assert.ok(hits.every(([n,el])=>n>0&&el==="neutral"));
 assert.equal(g.abyssPool.count,0);
}

{
 const g=setup("ABC_FROM_THE_ABYSS",false),hits=[];
 g.basicAttack="atk_dagger";
 g.weapons=[{id:"other",mod:()=>({dmg:9})},{id:g.basicAttack,mod:()=>({dmg:1.4,area:.6,cd:.5,hit:{final:true}})}];
 assert.deepEqual(JSON.parse(JSON.stringify(shadowBasicMod(g))),{dmg:1.4,area:.6,cd:.5,hit:{}});
 g.schedule=(_,fn)=>fn();
 for(const rate of [.08,.07999]){
   upperFrontierProc(g,{}, {frontierDagger:true},(...a)=>hits.push(a),()=>rate);
   assert.equal(hits.length,rate===.08?0:5);
 }
 assert.ok(hits.every(([key,n,m,el])=>key==="ABC_FROM_THE_ABYSS"&&n>0&&m&&el==="neutral"));
}

// Check elapsed game time, targeting and the actual STR loop arguments.
{
 const {archFields,archFieldEffect}=runInNewContext("({archFields,archFieldEffect})",helpers);
 const timing={AG_RAIN_OF_CRYSTAL:[4,8],AG_MYSTERY_ILLUSION:[4,14],AG_TORNADO_STORM:[3,10],
  AG_STRANTUM_TREMOR:[4,5],AG_FLORAL_FLARE_ROAD:[5,5],AG_ASTRAL_STRIKE:[6,13],
  AG_VIOLENT_QUAKE:[6,20],AG_ALL_BLOOM:[6,10]};
 for(const [key,[seconds,count]] of Object.entries(timing)){
  const g=setup(key,false),s=rows[key],p={x:48,y:0},wall={x:90,y:0},moved={x:49,y:0},entered={x:50,y:0},hits=[],queue=[],art=[];
  let enemies=[p,moved,wall];
  Object.assign(g,{time:0,player:{x:0,y:0},fxRoom:()=>true,addFx:fx=>art.push(fx),
   walk:{lineClear:(x,y,x2)=>x2!==90},enemiesInRadius:()=>enemies,
   damageEnemy:(e,n)=>hits.push([e,n,g.time]),schedule:(t,fn)=>queue.push([t,fn])});
  g.stats.matk=100;
  helpers.re.strs=new Map([[archFields[key],{data:{ready:true}}]]);
  helpers.xt=(...args)=>({args,update:()=>false});
  archFieldEffect(g,p,s,s.max,archFields[key],2);
  assert.equal(art[0].args[3],2,key);
  assert.equal(art[0].args[5],seconds*1000,key);
  upperStrike(g,{mod:()=>({})},s,s.max,enemies,{...p},128,p);
  enemies=[p,entered,wall];
  for(const [t,fn] of queue){g.time=t;fn()}
  assert.equal(hits.filter(([target])=>target===p).length,count,key);
  assert.equal(hits.filter(([target])=>target===entered).length,count-1,key);
  assert.equal(hits.filter(([target])=>target===moved).length,1,key);
  assert.equal(hits.filter(([target])=>target===wall).length,0,key);
  assert.ok(g.time<=seconds&&g.time>=seconds*.75,key);
  g.time=seconds-.01;assert.equal(art[0].update(10),false);
  g.time=seconds;assert.equal(art[0].update(10),true);
 }
 for(const k of ["WL_TETRAVORTEX","WL_CHAINLIGHTNING"]){
  const g=setup(k,false),a={x:15,y:0},b={x:110,y:95},hits=[];
  Object.assign(g,{player:{x:0,y:0},enemiesInRadius:()=>[a,b],walk:{lineClear:()=>true},
   damageEnemy:(e,n,h)=>hits.push([e,h.element]),schedule:(dt,fn)=>{g.time+=dt;fn()}});
  g.stats.matk=100;
  upperStrike(g,{mod:()=>({})},rows[k],5,[a],a,0,a);
  if(k==="WL_TETRAVORTEX")assert.deepEqual(hits.map(x=>x[1]),["fire","water","wind","earth"]);
  else{
   assert.equal(hits.length,9);assert.ok(hits.every(([t,ele],i)=>t===(i%2?b:a)&&ele==="wind"));
   assert.ok(Math.abs(g.time-6.2)<.0001);
  }
 }
 console.log("ARCH_FIELD_CLOCK_OK",Object.keys(timing).length);
}
{
 // Exercise the cast dispatcher too: auras and debuffs replace attacks at specific ranks.
 const wind="AG_DESTRUCTIVE_HURRICANE",ice="AG_CRYSTAL_IMPACT",quake="AG_VIOLENT_QUAKE",bloom="AG_ALL_BLOOM";
 const {ge,survivorEnemyStatusImmune,survivorSetRenewalBuff}=helpers;
 helpers.survivorEnemyStatusImmune=runInNewContext("("+read("survivor-renewal-skills.js").match(/function survivorEnemyStatusImmune[\s\S]*?\n\}/)[0]+")",helpers);
 helpers.survivorSetRenewalBuff=(g,id,seconds,apply)=>{g.survivorRenewalBuffs.set(id,{until:g.time+seconds});apply(g.stats)};
 const mob=(x=1,y=0)=>({x:x*32,y:y*32,hp:1e9,def:{radius:8}});
 const cast=(k,level,enemies=[mob()],{roll=()=>.5,walk={},move,baseLevel=100}={})=>{
  const g=setup(k,false),s=rows[k],hits=[],queue=[];
  helpers.ge=roll;
  g.stats.matk=100;g.charExp.level=baseLevel;
  if(level)survivorUpperApply(g.stats,rows.AG_CLIMAX,level);
  Object.assign(g,{time:0,player:{x:0,y:0},fxRoom:()=>false,walk:{lineClear:()=>true,...walk},
   enemiesInRadius:(x,y,r)=>enemies.filter(e=>Math.hypot(e.x-x,e.y-y)<=r),
   schedule:(dt,fn)=>queue.push([g.time+dt,fn]),
   damageEnemy(e,d,h){hits.push({e,d,ms:Math.round(g.time*1000),bonus:h.survivorClimaxBonus??0,element:h.element,finale:!!h.survivorBloomFinale});return d}});
  assert.ok(survivorUpperCast(g,{id:s.id,rank:s.max,mod:()=>({}),reach:()=>288},s,{e:enemies[0]}),k);
  move?.();
  while(queue.length){
   const [t,fn]=queue.sort((a,b)=>a[0]-b[0]).shift();
   g.time=t;fn();
  }
  return {g,hits,count:e=>hits.filter(h=>h.e===e).length};
 };
 for(let i=0;i<=5;i++){
  const w=cast(wind,i),c=cast(ice,i),q=cast(quake,i),f=cast(bloom,i);
  assert.deepEqual(w.hits.map(h=>h.d).sort((a,b)=>a-b),i===4?[]:[...(i===1?[12500]:[]),...Array(10).fill(17260)],wind+i);
  assert.ok(w.hits.every(h=>h.bonus===(i===3?150:i===5?-20:0)),wind+i);
  assert.deepEqual(c.hits.map(h=>h.bonus),[[0,0],[],[0,0,0],[50,0],[-50,150],[0,0]][i],ice+i);
  assert.ok(c.hits.every(h=>h.d===7810),ice+i);
  assert.equal(q.hits.length,i===4?0:i===1?40:20,quake+i);
  q.hits.forEach(({d,ms,bonus,element},j)=>{
   assert.deepEqual([d,ms,bonus,element],[6405,i===1?Math.floor(j/2)*300:j*300,i===1?-50:i===3?200:0,"earth"],quake+i);
  });
  assert.equal(f.hits.length,!i?10:i===4?0:i===2?40:i===5?21:20,bloom+i);
  f.hits.forEach(({d,ms,bonus,element,finale},j)=>{
   assert.equal(finale,j===20&&i===5);
   assert.deepEqual([d,ms,bonus,element],[j===20&&i===5?85000:6405,i===2?Math.floor(j/2)*300:j*(!i?600:i===1?150:300),i===3?300:0,"fire"],bloom+i);
  });
  if(i===1||i===4){
   const {g}=i===1?c:w;
   assert.equal(g.survivorRenewalBuffs.get(rows[i===1?ice:wind].id).until,900);
   assert.equal(g.stats.ext.upper[i===1?"crystalAura":"windAura"],1);
   assert.equal(g.stats.matk,i===1?100:200);
  }
  for(const k of ["AG_ROCK_DOWN","AG_STORM_CANNON"])assert.equal(cast(k,i).hits[0].d,i?9455:7955,k+i);
  assert.equal(cast("AG_FROZEN_SLASH",i).hits[0].d,i?7305:5405);
  assert.deepEqual(cast("AG_CRIMSON_ARROW",i).hits.map(h=>h.d),i?[2123,3955,3955]:[2123,3955]);
 }
 const wall=mob(2),walk={lineClear:(x,y,tx)=>tx!==wall.x};
 for(const k of [quake,bloom]){
  const center=mob(),corner=mob(4,3),outer=mob(5,4),beyond=mob(5.1,4),targets=[center,corner,outer,beyond,wall];
  // The original circular, fixed-pulse spell must not roll drop positions without Climax.
  const off=cast(k,0,targets,{walk,roll:()=>assert.fail("Unexpected random drop without Climax")});
  assert.deepEqual(targets.map(off.count),[k===quake?20:10,0,0,0,0],k);
  const plain=cast(k,3,targets,{walk});
  assert.deepEqual(targets.map(plain.count),[20,20,0,0,0],k);
  if(k===quake)assert.deepEqual(targets.map(cast(k,2,targets,{walk}).count),[20,20,20,0,0]);
  const edge=()=>.9999;
  assert.deepEqual(targets.map(cast(k,3,targets,{walk,roll:edge}).count),[0,20,20,20,0],k);
  assert.deepEqual(targets.map(cast(k,5,targets,{walk,roll:edge}).count),k===quake?[20,20,20,20,0]:[1,21,21,20,0],k);
  const blocked={lineClear:(x,y,tx)=>x!==outer.x||tx!==corner.x};
  assert.equal(cast(k,3,targets,{walk:blocked,roll:edge}).count(corner),0,k);
  const field=k===quake?"climaxEarthUntil":"climaxFireUntil";
  cast(k,4,targets,{walk});
  assert.deepEqual(targets.map(e=>e[field]),[30,30,30,undefined,undefined],k);
  // Each simultaneous pair rolls two independent positions.
  let n=0;
  const pair=[mob(),mob(8,7)];
  assert.deepEqual(pair.map(cast(k,k===quake?1:2,pair,{roll:()=>n++%4<2?.5:.9999}).count),[20,20],k);
 }
 // The centered finale still lands when every random drop misses the target.
 const final=cast(bloom,5,[mob()],{roll:()=>.9999,baseLevel:285});
 assert.deepEqual(final.hits.map(h=>[h.ms,h.d,h.element]),[[6000,242250,"fire"]]);
 // At 90 ms each original impact has a fresh 5x5 query. Overlapping splashes stack.
 const a=mob(6,6),b=mob(7,7),enter=mob(12,12),out=mob(9.1,9);
 const splash=cast(ice,5,[a,b,enter,out,wall],{walk,move(){a.x=500;enter.x=enter.y=256}});
 assert.deepEqual([a,b,enter,out,wall].map(splash.count),[1,3,2,0,0]);
 assert.deepEqual(splash.hits.map(h=>h.ms),[0,0,90,90,90,90]);
 const edge=mob(9,9),outside=mob(9.1,9);
 assert.deepEqual([edge,outside].map(cast(wind,5,[mob(),edge,outside],{walk}).count),[10,0]);
 for(const [key,range] of [[wind,9],[ice,7]]){
  const g=setup(key,false),s=rows[key],corner=mob(range,range),tooFar=mob(range+.1);
  g.stats.ext.upper={climax:5};g.player=mob(0);
  g.priorityEnemies=(n,dist)=>[...Array(32).fill(tooFar),corner].filter(t=>Math.hypot(t.x,t.y)<=dist).slice(0,n);
  assert.equal(survivorUpperAim(g,{id:s.id,rank:s.max},s)?.e,corner);
 }
 const normal=mob(),boss=mob(3),immune=mob(4),swept=[];
 boss.def.boss=true;immune.Modes={StatusImmune:true};
 cast(wind,2,[normal,boss,immune],{walk:{resolveSwept(x,y,tx,ty){swept.push([x,y,tx,ty]);return [80,0]}}});
 assert.deepEqual(swept,[[32,0,96,0]]);
 assert.deepEqual([normal.x,boss.x,immune.x],[80,96,128]);
 Object.assign(helpers,{ge,survivorEnemyStatusImmune,survivorSetRenewalBuff});
 console.log("CLIMAX_LEVELS_OK");
}
for(const [k,rank] of [["AG_CRYSTAL_IMPACT",1],["AG_DESTRUCTIVE_HURRICANE",4]]){
 const g=setup(k,false),s=rows[k];
 g.stats.ext.upper={climax:rank};
 assert.ok(survivorUpperReady(g,s,s.max));
 g.survivorRenewalBuffs.set(s.id,{until:901});
 assert.equal(survivorUpperReady(g,s,s.max),false);
 g.stats.ext.upper.climax=3;
 assert.ok(survivorUpperReady(g,s,s.max));
 g.stats.ext.upper.climax=rank;
 g.time=901;
 assert.ok(survivorUpperReady(g,s,s.max));
}
for(const k of ["WL_TETRAVORTEX","AG_ROCK_DOWN"]){
 const g=setup(k,false),s=rows[k],e={x:10,y:2};
 Object.assign(g,{player:{x:0,y:0},enemiesInRadius:()=>[e],walk:{lineClear:()=>false},
   damageEnemy:()=>assert.fail(k+" crossed a wall")});
 upperStrike(g,{mod:()=>({})},s,s.max,[e],g.player,128,e);
}
{
 const {renewalEffectiveMonsterStats}=await import("./survivor-renewal-stats.mjs");
 const {twWeaponMatk,twStatusMatk}=await import("./survivor-taiwan-renewal.mjs");
 const {capsuleMaxMatk}=await import("./survivor-capsule.mjs");
 const body=read("survivor-renewal-skills.js").split("function survivorCrasherMatk(game){")[1].split("function survivorRenewalAttack(")[0];
 const roll=runInNewContext("function survivorCrasherMatk(game){"+body+";survivorCrasherMatk",{
  twWeaponMatk,twStatusMatk,capsuleMaxMatk,ge:()=>0,survivorWeaponRecords:new Map(),
  renewalEquippedWeaponStats:()=>({itemMatk:180,refineMatk:20,weaponLevel:4,overrefine:0})
 });
 for(let r=1;r<=5;r++){
  const monster={Agi:111,Dex:109,Level:70},marsh={r,until:30};
  const next=renewalEffectiveMonsterStats(monster,29,{rank:1,until:30},0,marsh);
  assert.equal(next.hit,220+99-Math.floor(99*6*r/100));
  assert.equal(next.flee,170+101-Math.floor(101*6*r/100));
  assert.equal(renewalEffectiveMonsterStats(monster,30,null,0,marsh).flee,281);
  const g=setup("WL_RECOGNIZEDSPELL",false),ctx=g.stats.ext.renewalLoadout;
  ctx.complete=true;
  const status=twStatusMatk(ctx.level,g.stats);
  assert.equal(roll(g),status+120);
  survivorUpperApply(g.stats,rows.WL_RECOGNIZEDSPELL,r);
  assert.equal(roll(g),status+280);
  ctx.capsuleProcs={ltMagic:true};
  assert.equal(roll(g),status+280);
 }
 console.log("WIZARD_THREE_OK");
}

// kRO 5203, solo POW x5. Exercise aim, release and the actual damage callback.
{
 const sign=rows.DK_SERVANT_W_SIGN,phantom=rows.DK_SERVANT_W_PHANTOM,demol=rows.DK_SERVANT_W_DEMOL;
 const g=setup(sign.key,false),w={rank:5,mod:()=>({}),reach:()=>288};
 const enemy=x=>({x,y:0,hp:1e9}),a=enemy(96),b=enemy(192),c=enemy(150),d=enemy(257);
 const mobs=[a,b,c,d],hits=[];
 Object.assign(g.stats,{atk:100,atkRanged:100});
 Object.assign(g,{player:{x:0,y:0},priorityEnemies:()=>mobs,
  enemiesInRadius:(x,y,r)=>mobs.filter(t=>Math.hypot(t.x-x,t.y-y)<=r),
  damageEnemy:(e,n)=>{hits.push(e);e.hp-=n;return n}});
 const oldStrs=helpers.re.strs;
 helpers.survivorDashLanding=()=>({x:32,y:0});
 helpers.re.strs=new Map();
 const aim=s=>survivorUpperAim(g,{...w,id:s.id},s);
 const cast=(s,e)=>survivorUpperCast(g,{...w,id:s.id},s,{e});
 for(const s of [phantom,demol]){assert.equal(aim(s),null);assert.equal(cast(s,a),false)}
 const hit=g.damageEnemy;g.damageEnemy=()=>{};
 assert.ok(cast(sign,a));assert.equal(a.upperEffects,undefined);g.damageEnemy=hit;
 for(const level of [200,285])for(const pow of [0,100,175])for(const [i,base] of [3500,5700,7900,10100,12300].entries()){
  g.charExp.level=level;g.stats.ext.renewalLoadout.traitValues.POW=pow;w.rank=i+1;
  assert.equal(aim(sign).e,a);
  const hp=a.hp;
  assert.ok(cast(sign,a));assert.equal(hp-a.hp,Math.floor((base+5*pow)*level/100));
  assert.equal(a.upperEffects[sign.key].until,g.time+2*w.rank);
  assert.equal(aim(sign).e,b);
  g.time+=2*w.rank;
  assert.equal(aim(phantom),null);assert.equal(aim(demol),null);
 }
 assert.ok(cast(sign,a));assert.ok(cast(sign,b));hits.length=0;
 assert.ok(cast(demol,aim(demol).e));assert.equal(hits.length,10);
 for(const m of [a,b])assert.equal(hits.filter(t=>t===m).length,5);
 hits.length=0;
 assert.ok(cast(phantom,aim(phantom).e));assert.equal(hits.length,15);
 for(const m of [a,b,c])assert.equal(hits.filter(t=>t===m).length,5);
 g.priorityEnemies=()=>[a];g.weapons=[{id:sign.id},{id:phantom.id}];
 assert.equal(aim(sign),null);
 g.weapons.pop();assert.equal(aim(sign).e,a);
 const old=aim(phantom);g.time+=10;
 assert.equal(cast(phantom,old.e),false);assert.equal(cast(demol,a),false);
 delete helpers.survivorDashLanding;helpers.re.strs=oldStrs;
}
// Verify real pulse clocks rather than just the aggregated damage.
for(const [key,total,step] of [["WM_SEVERE_RAINSTORM",12,.3],["SS_FUUMASHOUAKU",20,.25],["SS_KUNAIKAITEN",4,.5],["SS_KUNAIKUSSETSU",8,.25]]){
 const s=rows[key],g=setup(key,false),e={x:10,y:0},queue=[],hits=[];
 Object.assign(g.stats,{atk:100,atkRanged:100,matk:100});
 Object.assign(g,{player:{x:0,y:0},enemiesInRadius:()=>[e],damageEnemy:(_,n)=>hits.push(n),schedule:(dt,fn)=>queue.push([dt,fn])});
 upperStrike(g,{mod:()=>({})},s,s.max,[e],e,128,e);
 assert.equal(queue.length,total-1,key);
 for(const [i,[dt,fn]] of queue.entries()){assert.equal(dt,(i+1)*step);fn()}
 assert.equal(hits.length,total,key);
}
{
 const g=setup("TR_ROSEBLOSSOM",false),e={x:10,y:0},other={x:25,y:0},queue=[],hits=[];
 Object.assign(g.stats,{atk:100,atkRanged:100,matk:100});
 Object.assign(g,{player:{x:0,y:0},enemiesInRadius:()=>[e,other],damageEnemy:(target,n)=>hits.push([target.x,n]),schedule:(dt,fn)=>queue.push([dt,fn])});
 const cast=key=>upperStrike(g,{mod:()=>({})},rows[key],5,[e],e,128,e);
 cast("TR_SOUNDBLEND");
 assert.equal(hits.length,0);assert.equal(queue[0][0],20);
 // Landgris TR_RHYTHMSHOOTING and TR_RHYTHMSHOOTING(ex), same cast on two targets.
 upperStrike(g,{mod:()=>({})},rows.TR_RHYTHMSHOOTING,5,[e,other],e,128,e);
 const drain=()=>{for(const [,fn] of queue.splice(1))fn();return hits.splice(0)};
 const pair=(a,b)=>[[10,Math.round(a*2.37)],[25,Math.round(b*2.37)]];
 const arrows=pair(850+1050*5+37*35,550+950*5+37*25);
 assert.deepEqual(drain(),[...arrows,...arrows,...arrows]);
 const both=key=>{upperStrike(g,{mod:()=>({})},rows[key],5,[e,other],e,128,e);return drain()};
 const metal=pair(600+156*5,600+120*5);
 assert.deepEqual(both("WM_METALICSOUND"),[...metal,...metal]);
 const fury=pair(4650*5+41*10,3850*5+41*7.5);
 assert.deepEqual(both("TR_METALIC_FURY"),[...fury,fury[0]]);
 const wave=250+3650*5+820,ex=450+4650*5+41*35;
 assert.equal(rows.TR_RHYTHMICAL_WAVE.hits,-5);
 assert.deepEqual(both("TR_RHYTHMICAL_WAVE"),pair(wave,wave));
 (g.stats.ext.upper??={}).mystic=true;
 assert.deepEqual(both("TR_RHYTHMICAL_WAVE"),pair(ex,ex));
 g.stats.ext.upper.mystic=false;
 cast("TR_ROSEBLOSSOM");
 assert.equal(queue[1][0],.5);queue[1][1]();
 assert.deepEqual(hits,[[10,Math.round((200+2200*5+555)*2.37)],[10,Math.round((550+4050*5+555)*2.37)],[25,Math.round((550+3850*5+555)*2.37)]]);
 g.time+=20;queue[0][1]();
 assert.equal(hits.at(-1)[1],Math.round((600+205)*2.37));
}

{
 const g=setup("NW_MISSION_BOMBARD",false),e={x:0,y:0},timers=[],radii=[];
 Object.assign(g,{player:{x:0,y:0},schedule:(delay,fn)=>timers.push([delay,fn]),enemiesInRadius:(x,y,r)=>{radii.push(r);return []}});
 upperStrike(g,{mod:()=>({})},rows.NW_MISSION_BOMBARD,10,[e],e,128,e);
 assert.equal(timers.length,40);
 timers.forEach(([delay,fn],i)=>{assert.equal(delay,(i+1)/4);fn()});
 assert.deepEqual(radii,[128,...Array(40).fill(64)]);
}
// Sonata can be applied before or after each song. Recomputing must not compound the bonus.
for(const [key,stat,amount] of [["TR_PRON_MARCH","patk",r=>6*r],["TR_JAWAII_SERENADE","smatk",r=>6*r],["TR_MUSICAL_INTERLUDE","res",r=>10+10*r]]){
 for(const order of ["off","before","after"])for(let rank=1;rank<=rows[key].max;rank++){
  const g=setup(key,false),stats=g.stats,ctx=stats.ext.renewalLoadout;
  stats.speedMult=1;stats.ext.renewalDerived={hit:0,hardDef:0};stats.ext.renewalConditional={baseAtk:0};
  ctx.traits={patk:11,smatk:14,res:17};
  ctx.upperRanks={...ctx.upperRanks,ro_tr_kvasir_sonata:1};
  if(order==="before")survivorUpperApply(stats,rows.TR_KVASIR_SONATA,1);
  survivorUpperApply(stats,rows[key],rank);
  if(order==="after")survivorUpperApply(stats,rows.TR_KVASIR_SONATA,1);
  for(let pass=0;pass<2;pass++){
   survivorUpperDerived(stats,stats.ext.renewalLoadout);
   for(const name of Object.keys(ctx.traits))
    assert.equal(stats.ext.renewalLoadout.traits[name],ctx.traits[name]+(stat===name?amount(rank)/(order==="off"?2:1):0),key+" "+rank);
  }
 }
}
for(let rank=1;rank<=10;rank++){
 const s=rows.HN_MEGA_SONIC_BLOW,g=setup(s.key,false),e={x:20,y:0,maxHp:100},hits=[];
 assert.equal(s.critical,true);
 Object.assign(g.stats,{atk:100,atkRanged:100});
 Object.assign(g,{player:{x:0,y:0},damageEnemy:(_,n,h)=>hits.push({n,h})});
 for(const hp of [51,50,49]){
  e.hp=hp;
  upperStrike(g,{mod:()=>({})},s,rank,[e],e,0,e);
 }
 assert.equal(hits.length,3);
 assert.equal(hits[0].n,hits[1].n);
 assert.ok(Math.abs(hits[2].n-2*hits[1].n)<=1);
 assert.equal(hits[0].h.stunChance,(10+2*rank)/100);
 assert.equal(hits[0].h.stun,5);
}
for(let rank=1;rank<=5;rank++){
 const s=rows.HN_OVERCOMING_CRISIS,stats={maxHp:20000,ext:{skillMaxHp:10000,renewalConditional:{baseAtk:0},renewalDerived:{hit:0,hardDef:0}}};
 survivorUpperApply(stats,s,rank);
 survivorUpperDerived(stats,{upperJob:"hyper_novice",traits:{patk:6,smatk:4}});
 assert.equal(stats.maxHp,20000+15000*rank);
 assert.equal(stats.ext.skillMaxHp,10000+15000*rank);
 assert.equal(stats.ext.renewalLoadout.traits.patk,6+3*rank);
 assert.equal(stats.ext.renewalLoadout.traits.smatk,4+3*rank);
}
for(const [key,factor] of Object.entries({HN_DOUBLEBOWLINGBASH:2.2,HN_SHIELD_CHAIN_RUSH:2.2,HN_MEGA_SONIC_BLOW:2,HN_SPIRAL_PIERCE_MAX:2,HN_METEOR_STORM_BUSTER:1.5,HN_JUPITEL_THUNDER_STORM:1.7,HN_JACK_FROST_NOVA:1.7,HN_HELLS_DRIVE:1.7,HN_NAPALM_VULCAN_STRIKE:1.4,HN_GROUND_GRAVITATION:1.5})){
 const g=setup(key,false),s=rows[key],e={x:20,y:0},hits=[];
 Object.assign(g.stats,{atk:100,atkRanged:100,matk:100});
 Object.assign(g,{player:{x:0,y:0},enemiesInRadius:()=>[e],damageEnemy:(_,n)=>hits.push(n)});
 const cast=()=>{upperStrike(g,{mod:()=>({})},s,s.max,[e],e,128,e);return hits.splice(0)};
 const before=cast();assert.ok(before.length,key);
 survivorUpperApply(g.stats,rows[s.magic?"HN_RULEBREAK":"HN_BREAKINGLIMIT"],1);
 const after=cast();assert.equal(after.length,before.length);
 after.forEach((n,i)=>assert.ok(Math.abs(n-factor*before[i])<=2,key+" "+i));
}

// Vary only Base Lv. Test the unregistered Nature Rage formula separately.
{
 const attacks=Object.values(rows).filter(s=>s.kro&&upperAttack[s.key]);
 assert.equal(attacks.length,20);
 for(const s of [...attacks,{key:"AT_NATURE_RAGE",kro:6643,max:5,magic:true,hits:5}]){
  const g=setup(s.key,false);
  const ratio=level=>{g.charExp.level=level;return upperProfile(g,s,s.max).ratio};
  const base=ratio(100);
  for(const level of [275,285])assert.equal(ratio(level),Math.floor(Math.round(base*100)*level/100)/100,s.key);
  assert.ok(ratio(285)>ratio(275),s.key);
 }
 const g=setup("SKE_SEVENTH_KICK",false),s=rows.SKE_SEVENTH_KICK;
 const hits=[],e={hp:1e9,x:10,y:0};
 Object.assign(g.stats,{atk:100,atkRanged:100});
 Object.assign(g,{player:{x:0,y:0},damageEnemy:(_,n)=>hits.push(n)});
 const cast=()=>upperStrike(g,{mod:()=>({})},s,5,[e],e,0,e);
 assert.equal(survivorUpperReady(g,s,5),false);
 g.survivorRenewalBuffs.set("ro_ske_enchanting_sky",{until:Infinity});
 for(let i=0;i<9;i++)cast();
 assert.deepEqual(hits,[...Array(7).fill(lv(35275)),lv(46895),lv(35275)]);
 for(let i=0;i<6;i++)cast();
 g.time+=11;cast();assert.equal(hits.at(-1),lv(35275));
 console.log("Base Lv scaling and seventh kick cycle OK");
}

// Granted follow-ups are independent of the caster's normal skill tree.
for(const [radiance,cast,key] of [
 [500159,"HN_SHIELD_CHAIN_RUSH","IG_SHIELD_SHOOTING"],
 [540142,"SKE_NOON_BLAST","SKE_SKY_SUN"],
 [650067,"SS_KAGEGISSEN","SS_KAGEGEKIRYU"],
 [986817,"TR_METALIC_FURY","TR_RHYTHMICAL_WAVE"],
 [600088,"DK_SERVANT_W_CLEAVE","DK_SERVANTWEAPON"]
]){
 const g=setup(key,false),e={x:8,y:0},hits=[],ctx=g.stats.ext.renewalLoadout;
 helpers.survivorRenewal[rows[key].id]=rows[key];
 ctx.capsuleProcs={radiance};
 ctx.upperRanks=radiance===500159?{}:{[rows[key].id]:rows[key].max};
 Object.assign(g.stats,{atk:100,matk:100});
 Object.assign(g,{player:{x:0,y:0},enemiesInRadius:()=>[e],damageEnemy:(_,n,h)=>hits.push([n,h.src])});
 if(radiance===540142){
  frontierAfterCast(g,cast,e);
  assert.equal(hits.length,0);
  g.survivorRenewalBuffs.set("ro_ske_enchanting_sky",{until:10});
 }
 frontierAfterCast(g,cast,e);
 assert.ok(hits.some(([n,src])=>n>0&&src===rows[key].id),key);
}

// Single-player toggles. Learned spirits are independent of the attack proc.
{
 const source=read("survivor-renewal-skills.js");
 const {options,select,restore}=runInNewContext(source.slice(source.indexOf("const survivorArrowElements="),source.indexOf("function survivorRestoreAttackElements")+source.slice(source.indexOf("function survivorRestoreAttackElements")).indexOf("\n}")+2)+";({options:survivorElementOptions,select:survivorSelectAttackElement,restore:survivorRestoreAttackElements})");
 const g=setup("",false);
 g.stats.ext.renewalLoadout.upperRanks={ro_em_summon_elemental_ardor:1,ro_so_summon_aqua:3,ro_nc_madolicence:5};
 survivorUpperApply(g.stats,rows.EM_ELEMENTAL_INTEGRATION,3);
 g.survivorSpirit={id:"ro_sl_sage",until:Infinity};
 restore(g,{integration:"water",spirit:"high_fire",mado:"on"});
 assert.equal(g.survivorIntegration,"water");
 assert.equal(g.survivorElementalSpirit,"high_fire");
 assert.equal(g.survivorSpirit.id,"ro_sl_sage");
 assert.equal(g.survivorMado,"on");
 assert.equal(select(g,"integration","earth"),false);
 assert.equal(select(g,"spirit","high_water"),false);
 assert.equal(survivorUpperReady(g,rows.EM_ELEMENTAL_BUSTER,1),true);
 assert.equal(select(g,"spirit","water"),true);
 assert.equal(survivorUpperReady(g,rows.EM_ELEMENTAL_BUSTER,1),false);
 assert.equal(g.survivorIntegration,"water");
 const t=rows.NW_TACTICAL_REPOSITIONING,w={rank:1},aim={e:{x:260,y:0}};
 g.player={x:0,y:0};
 assert.equal(survivorUpperCast(g,w,t,aim),false);
 survivorUpperApply(g.stats,rows.NW_INTENSIVE_AIM,1);
 g.survivorRenewalBuffs.set(rows.NW_INTENSIVE_AIM.id,{until:Infinity});
 const ratio=()=>upperProfile(g,rows.NW_ONLY_ONE_BULLET,5).ratio;
 const before=ratio();
 g.time=10;
 const target={x:30,y:0};
 g.damageEnemy=()=>{};g.enemiesInRadius=()=>[target];g.weapons=[];g.stats.atk=g.stats.atkRanged=100;
 const fire=()=>upperStrike(g,{mod:()=>({})},rows.NW_ONLY_ONE_BULLET,5,[target],target,0,target);
 fire();
 assert.equal(ratio(),before);
 g.time=10.4;fire();assert.equal(ratio(),before);
 assert.ok(survivorUpperCast(g,w,t,aim));
 assert.equal(ratio(),before);
 g.time=3600;
 assert.equal(g.stats.ext.upper.aimCount,10);
 assert.equal(ratio(),before);
 for(const key of ["NW_MAGAZINE_FOR_ONE","NW_THE_VIGILANTE_AT_NIGHT","NW_ONLY_ONE_BULLET","NW_SPIRAL_SHOOTING","NW_WILD_FIRE"]){
   g.time+=5;
   const charged=upperProfile(g,rows[key],5).ratio;
   upperStrike(g,{mod:()=>({})},rows[key],5,[target,{x:32,y:0}],target,64,target);
   for(const dt of [0,.499,.001,4.5]){
     g.time+=dt;
     assert.equal(upperProfile(g,rows[key],5).ratio,charged,key);
     assert.equal(ratio(),before);
   }
   g.survivorRenewalBuffs.delete(rows.NW_INTENSIVE_AIM.id);
   assert.ok(upperProfile(g,rows[key],5).ratio<charged,key);
   g.survivorRenewalBuffs.set(rows.NW_INTENSIVE_AIM.id,{until:Infinity});
 }
 g.time+=5;assert.equal(ratio(),before);
 g.survivorRenewalBuffs.clear();
 assert.ok(ratio()<before);
}

// Player-selected modes are independent, learned-only and restored per battle.
{
 const src=read("survivor-renewal-skills.js");
 const {restore,select,hit}=runInNewContext(src.slice(src.indexOf("const survivorArrowElements="),src.indexOf("function survivorMildWindElement("))+";({restore:survivorRestoreAttackElements,select:survivorSelectAttackElement,hit:survivorBasicElementOverride})",helpers);
 const g=setup("",false);
 g.basicAttack=g.weaponBasic="weapon";
 g.loadout.survivorAttackRanks.firebolt=8;
 g.loadout.survivorAttackRanks.lightning=3;
 survivorUpperApply(g.stats,rows.SO_SPELLFIST,10);
 survivorUpperApply(g.stats,rows.NW_GRENADE_FRAGMENT,6);
 restore(g,{fist:"lightning",fragment:"holy"});
 assert.equal(g.survivorFragment,"holy");
 assert.equal(select(g,"fragment","clear"),false);
 assert.equal(select(g,"fist","coldbolt"),false);
 assert.equal(hit(g,{src:"weapon"}).survivorFistRatio,7.5);
 assert.equal(select(g,"fist","firebolt"),true);
 assert.equal(hit(g,{src:"weapon"}).survivorFistRatio,12.5);
 assert.equal(hit(g,{src:"bash"}).survivorFistRatio,undefined);
}
{
 const g=setup("RL_HAMMER_OF_GOD",false),e={x:1,y:0,hp:1e9},w={rank:10,mod:()=>({})};
 const hits=[];
 g.player={x:0,y:0};g.stats.atk=100;g.stats.ext.renewalLoadout.weaponType="Rifle";
 g.enemiesInRadius=()=>[e];g.damageEnemy=(_,n)=>hits.push(n);
 for(const marked of [false,true]){
  g.survivorCoins=10;
  if(marked)e.upperEffects={RL_C_MARKER:{until:31}};
  upperStrike(g,w,rows.RL_HAMMER_OF_GOD,10,[e],e,96,e);
  assert.equal(g.survivorCoins,0);
 }
 assert.deepEqual(hits,[5925,11850]);
 helpers.survivorSelectAttackElement=(g,k,v)=>{g.survivorMado=v};
 g.survivorMado="on";g.stats.ext.renewalLoadout.upperRanks={ro_nc_mainframe:4};
 const destruct=rows.NC_SELFDESTRUCTION;
 w.rank=3;
 assert.equal(survivorUpperAim(g,w,destruct),null);
 g.manualDestructUntil=4;
 assert.equal(survivorUpperCast(g,w,destruct,survivorUpperAim(g,w,destruct)),true);
 assert.equal(g.survivorMado,"off");
 assert.equal(hits.at(-1),21111+Math.floor(4*12*(84+802)*237/100));
 delete g.sp;delete g.stats.maxSp;
 g.survivorMado="on";g.manualDestructUntil=4;
 assert.equal(survivorUpperCast(g,w,destruct,survivorUpperAim(g,w,destruct)),true);
 assert.equal(hits.at(-1),21111+Math.floor(4*12*(84+9661)*237/100));
}

{
 Object.assign(helpers,{survivorShadowProc(){},survivorDeadlyPoison(){},survivorPhysicalRanged:()=>true});
 const g=setup("",false),e={x:0,y:0,hp:1e9},hits=[];
 g.stats.atk=g.stats.matk=100;g.player={x:0,y:0};g.basicAttack="atk_book";
 g.damageEnemy=(_,n,h)=>hits.push([n,h.src,h.element]);g.enemiesInRadius=()=>[e];
 survivorUpperApply(g.stats,rows.EM_ELEMENTAL_INTEGRATION,5);
 for(const element of ["fire","water","wind","earth","poison"]){
  g.survivorIntegration=element;
  for(const boosted of [false,true]){
   g.survivorElementalSpirit=boosted?"high_"+element:"none";
   upperFollowUp(g,e,{src:g.basicAttack},1);
   assert.equal(hits.length,3,element);
   assert.ok(hits.every(([n,id,el])=>el===element&&id.startsWith("ro_em_")&&n===Math.floor((4400+400*5+5*41+(boosted?700:0))*237/100)),JSON.stringify(hits));
   hits.length=0;
  }
 }
 g.stats.ext.upper={launcher:5};
 for(const s of Object.values(rows))if(s.key.startsWith("NW_"))helpers.survivorRenewal[s.id]=s;
 const ids=["ro_nw_basic_grenade","ro_nw_hasty_fire_in_the_hole","ro_nw_grenades_dropping"];
 g.stats.ext.renewalLoadout.upperRanks=Object.fromEntries(ids.map(id=>[id,1]));
 upperFollowUp(g,e,{src:g.basicAttack},1);
 assert.deepEqual(new Set(hits.map(h=>h[1])),new Set(ids));
 hits.length=0;
 upperFollowUp(g,e,{src:g.basicAttack,survivorSecondary:true},1);
 assert.equal(hits.length,0);
}

for(let rank=1;rank<=5;rank++){
 const {stats}=setup("MT_D_MACHINE",false);
 stats.ext.renewalDerived={hit:0,hardDef:100};stats.ext.renewalConditional={baseAtk:0};
 stats.ext.renewalLoadout.traits.res=17;
 survivorUpperApply(stats,rows.MT_D_MACHINE,rank);
 survivorUpperDerived(stats,stats.ext.renewalLoadout);
 assert.equal(stats.ext.renewalLoadout.traits.res,17+20*rank);
 assert.equal(stats.ext.renewalDerived.hardDef,300+50*rank);
}

{
 const heals=[];
 const g={stats:{int:100,ext:{upper:{protectionCharmRank:5},renewalLoadout:{level:200,upperRanks:{ro_soa_talisman_mastery:5},traitValues:{CRT:10}}}},healPlayer:n=>heals.push(n)};
 for(const time of [0,.1,1,3,3.1,6.1]){g.time=time;upperSpiritHealing(g)}
 assert.deepEqual(heals,[7680,7680,7680]);
 const t={time:2,hp:1,player:{x:0,y:0},stats:g.stats,healPlayer:n=>heals.push(n),spiritTotem:{x:0,y:0,r:5,next:2,until:30}};
 t.stats.ext.upper={soulUnity:5};
 upperSpiritHealing(t);assert.equal(heals.at(-1),9000);
 t.time=3;upperSpiritHealing(t);assert.equal(heals.at(-1),750);
 t.time=4;t.player.x=100;upperSpiritHealing(t);assert.equal(heals.at(-1),750);
 g.tunaShield={hp:150,until:30};
 const hit=()=>upperIncoming(g,null,100,false,true,false,true,"neutral");
 assert.equal(hit(),0);assert.equal(hit(),50);assert.equal(hit(),100);
 g.stats.ext.upper.stoop=1;assert.equal(hit(),10);
}

for(const [effect,cast,key,required] of [
 [{sky:550187},"SH_CHUL_HO_BATTERING","SH_HOGOGONG_STRIKE",7],
 [{radiance:550235},"SOA_TALISMAN_OF_RED_PHOENIX","SOA_TALISMAN_OF_BLACK_TORTOISE",5],
 [{bio:{id:550244}},"SOA_TALISMAN_OF_FOUR_BEARING_GOD","SOA_FIELD_OF_KIRIN",5],
 [{depthWeapon:550131},"SOA_TALISMAN_OF_BLUE_DRAGON","SOA_TALISMAN_OF_RED_PHOENIX",1],
 [{depthWeapon:550132},"SOA_TALISMAN_OF_WHITE_TIGER","SOA_TALISMAN_OF_BLACK_TORTOISE",1]
]){
 const g=setup(key,false),e={x:8,y:0},hits=[],ctx=g.stats.ext.renewalLoadout;
 Object.assign(g.stats,{atk:100,matk:100});
 Object.assign(g,{player:{x:0,y:0},enemiesInRadius:()=>[e],damageEnemy:(_,n,h)=>hits.push([n,h.src])});
 helpers.survivorRenewal[rows[key].id]=rows[key];
 ctx.capsuleProcs=effect;
 ctx.upperRanks={[rows[key].id]:0};
 frontierAfterCast(g,cast,e);assert.equal(hits.length,0,key);
 ctx.upperRanks[rows[key].id]=required;
 frontierAfterCast(g,cast,e);assert.ok(hits.some(([n,src])=>n>0&&src===rows[key].id),key);
}
{
 const g=setup("SH_HYUN_ROKS_BREEZE",false);
 g.stats.ext.renewalLoadout.capsuleProcs={bio:{id:550246}};
 g.recomputeStats=()=>{};
 frontierAfterCast(g,"SH_HYUN_ROK_CANNON",{});assert.equal(g.capsuleUntil?.bio,undefined);
 frontierAfterCast(g,"SH_HYUN_ROKS_BREEZE",{});assert.equal(g.capsuleUntil.bio,g.time+30);
}

// Exercise the real set gate, cooldown and 40% follow-up with a controlled roll.
{
 const key="SH_HYUN_ROKS_BREEZE",id=rows[key].id,roll=helpers.ge;
 helpers.capsuleFrontierActive=capsuleFrontierActive;
 helpers.survivorRenewal[id]=rows[key];
 for(const [grade,refine,rank,active,chance,expected] of [
  ["A",12,7,true,.399999,15],["A",12,7,true,.4,0],["B",12,7,true,0,0],
  ["A",11,7,true,0,0],["A",12,6,true,0,0],["A",12,7,false,0,0]
 ]){
  const g=setup(key,false),ctx=g.stats.ext.renewalLoadout,e={x:8,y:0},hits=[];
  const gear=[550178,400992].map((itemId,i)=>({slot:i?"head_top":"weapon",
   inst:{itemId,refine:i?refine:12,equipmentGrade:i?grade:"A"}}));
  ctx.capsuleProcs=capsuleGearEffects({},gear,{}).extra.procs;
  ctx.upperRanks={[id]:rank};
  ctx.skillWeapons={};
  if(active)g.survivorRenewalBuffs.set("ro_sh_temporary_communion",{until:Infinity});
  Object.assign(g.stats,{atk:100,matk:100});
  Object.assign(g,{player:{x:0,y:0},enemiesInRadius:()=>[e],damageEnemy:(_,n,h)=>hits.push([n,h.src])});
  helpers.ge=()=>chance;
  capsuleProcStats(g,g.stats,()=>({}));
  assert.equal(g.stats.ext.renewalLoadout.skillWeapons.cooldowns?.SH_HYUN_ROK_SPIRIT_POWER??0,
   grade==="A"&&refine===12&&rank===7&&active?-200:0);
  frontierAfterCast(g,"SH_HYUN_ROK_SPIRIT_POWER",e);
  assert.equal(hits.length,expected);
  assert.ok(hits.every(([damage,src])=>damage>0&&src===id));
 }
 helpers.ge=roll;
}

// Verify both dimension weapon triggers independently of enchants.
{
 const k="SOA_TALISMAN_OF_BLACK_TORTOISE",g=setup(k,false),e={x:8,y:0},hits=[];
 Object.assign(g.stats,{atk:100,matk:100});
 Object.assign(g,{player:{x:0,y:0},enemiesInRadius:()=>[e],damageEnemy:(_,n,h)=>hits.push([n,h.src])});
 helpers.survivorRenewal[rows[k].id]=rows[k];
 const ctx=g.stats.ext.renewalLoadout;
 ctx.capsuleProcs={dimension:{id:550195,refine:12}};
 ctx.upperRanks={ro_soa_talisman_of_white_tiger:4};
 frontierAfterCast(g,"SOA_TALISMAN_OF_WHITE_TIGER",e);
 assert.equal(hits.length,0);
 ctx.upperRanks.ro_soa_talisman_of_white_tiger=5;
 frontierAfterCast(g,"SOA_TALISMAN_OF_WHITE_TIGER",e);
 assert.ok(hits.some(([n,id])=>n>0&&id===rows[k].id));
}
{
 const g=setup("SH_HOWLING_OF_CHUL_HO",false);
 g.stats.ext.renewalLoadout.capsuleProcs={dimension:{id:550196,refine:12}};
 g.recomputeStats=()=>{};
 frontierAfterCast(g,"SH_CHUL_HO_SONIC_CLAW",{});
 assert.equal(g.capsuleUntil?.dimension,undefined);
 frontierAfterCast(g,"SH_HOWLING_OF_CHUL_HO",{});
 assert.equal(g.capsuleUntil.dimension,g.time+30);
}
{
 const catalog=JSON.parse(read("../client/assets/advanced/catalog.json"));
 const art=runInNewContext("("+read("survivor-upper.js").match(/function survivorUpperArt[\s\S]*?\n\}/)[0]+")",{re:{manifest:{advancedJobs:catalog.jobs}}});
 const checked=new Set();
 for(const row of Object.values(rows)){
  const effects=catalog.jobs[row.owner]?.skills[row.key.toLowerCase()]?.effects;
  if(!effects?.length)continue;
  const id=art(row);
  assert.equal(id,row.key==="WL_CHAINLIGHTNING"?"str_wl_chainlightning_1":effects[0].id,row.key);
  checked.add(id);
 }
 assert.ok(checked.has("str_sh_chul_ho_battering_0")&&checked.has("str_soa_talisman_of_white_tiger_0"));
 const textures=new Set();
 for(const [animation,file] of Object.entries(catalog.str)){
  const fx=JSON.parse(read("../client/assets/"+file));
  assert.ok(fx.fps>0&&fx.maxKey>0&&fx.layers.length,file);
  for(const layer of fx.layers){
   assert.ok(layer.keys.length&&layer.tex.length,file);
   for(const png of layer.tex){
    // Existing optional Effligo hit segment has an unresolved texture, never use it as the cast effect.
    if(animation==="str_cd_effligo_1"&&png==="a79246fb5dcd05b249389b79.png"){
     assert.ok(!checked.has(animation));
     continue;
    }
    textures.add(png);
   }
  }
 }
 for(const file of textures){
  const png=readFileSync(new URL("../client/assets/advanced/effects/"+file,import.meta.url));
  assert.ok(png.readUInt32BE(0)===0x89504e47&&png.readUInt32BE(16)>1&&png.readUInt32BE(20)>1,file);
 }
 console.log("Upper FX",checked.size,"selected",Object.keys(catalog.str).length,"animations",textures.size,"textures");
}

// kRO notice 8366 supersedes db/re 1c330583 for these two cooldowns.
assert.equal(rows.EM_PSYCHIC_STREAM.cd[4],1500);
assert.equal(rows.SKE_ALL_IN_THE_SKY.cd,1000);
{
 const source=read("survivor-ordinary.js");
 const effects=[],target={x:20,y:40},game={fxRoom:()=>true};
 const {cue,mapping}=runInNewContext(source.slice(source.indexOf("const survivorMobImpactFx="),source.indexOf("function survivorMobResolve("))+
   "({cue:survivorMobCue,mapping:survivorMobImpactFx})",{
     coffeePlayImpact:(g,t,id)=>{assert.equal(t,target);effects.push(id)},
     survivorSkillFx:{fire:"str_firehit"}
   });
 for(const [key,id] of Object.entries(mapping)){
   cue(game,key,target);assert.equal(effects.pop(),id);
   cue(game,key,target,"fire");assert.equal(effects.pop(),key==="NPC_RAYOFGENESIS"?"str_lg_rayofgenesis_1":key==="MG_FIREWALL"?"str_firehit":id);
   cue({fxRoom:()=>false},key,target,"fire");assert.equal(effects.length,0);
 }
 cue(game,"NPC_FIREATTACK",target,"fire");assert.deepEqual(effects,["str_firehit"]);
 assert.equal(mapping.TF_SPRINKLESAND,"str_dust");
 for(const key of ["WZ_EARTHSPIKE","WZ_HEAVENDRIVE"])assert.equal(mapping[key],"fx_grounddrift");
 for(const key of ["WZ_FROSTNOVA","WZ_STORMGUST","NPC_STORMGUST2"])assert.equal(mapping[key],"str_freeze");
}
{
 // One crystal effect at warning expiry per MVP pulse, even across multiple bands.
 const source=read("survivor-ordinary.js");
 const extra=runInNewContext(source.slice(source.indexOf("function survivorMobFrostPulse"),source.indexOf("function survivorMobProjectile"))+
   read("survivor-mvp-extra.js")+"\nsurvivorMvpExtra",{
     survivorNativeFrostFx:(game,x,y)=>[x,y],
     mvpFieldPulses:()=>1,mvpBands:()=>[[0,3,1],[1,1,1]]
   });
 for(const key of ["NPC_STORMGUST2","WZ_FROSTNOVA"]){
   const ends=[],effects=[],self=key==="WZ_FROSTNOVA";
   const game={world3d:{scene:{}},fxRoom:()=>true,addFx:fx=>effects.push(fx)};
   const enemy={x:1,y:2},pos={x:3,y:4};
   extra(game,enemy,{key,level:1,extra:{self,area:5,element:"Water"}},pos,null,
     (x,y,r,ms,fx,hit,end)=>{if(end)ends.push(end)},null,()=>true,500,(delay,fn)=>fn());
   assert.equal(effects.length,0);
   assert.equal(ends.length,self?1:10);
   pos.x=enemy.x=100;
   for(const end of ends)end();
   assert.deepEqual(effects,Array(ends.length).fill(self?[1,2]:[3,4]));
   game.fxRoom=()=>false;
   ends[0]();
   assert.equal(effects.length,ends.length);
 }
}

{
 const s=rows.SS_KAGEGISSEN;
 assert.equal(s.critical,true);
 assert.equal(s.requires.SS_KAGENOMAI,5);
 assert.equal(s.range,2);
 for(let lv=1;lv<=10;lv++)assert.equal(s.area[lv-1]*2+1,lv<=5?5:7);
}
