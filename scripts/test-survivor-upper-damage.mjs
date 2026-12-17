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
 ge:()=>0, // force the three-hit calculator variant of Frenzy Shot
 survivorDisplaySplitHit:(_,n,apply)=>apply(),survivorWeaponSkillComponents:()=>({}),survivorMagicComponents:()=>({}),
 survivorOriginalMonster:e=>e,survivorEnemyStatusImmune:()=>true,
 survivorUpperData:rows,survivorOriginalEquipment:{1:{Weight:1200,WeaponLevel:4}},
 survivorEndowedWeaponElement:()=> "neutral",
 survivorRenewalValue:(a,r,f=0)=>(Array.isArray(a)?a[r-1]:a)??f
};
const {upperOutgoing,upperProfile,upperExceed,upperSummon,upperBreath,upperAttack,upperStrike,upperTrapBonus,windhawkField,survivorUpperDescription}=runInNewContext(
 read("survivor-upper.js")+"\n;({upperOutgoing,upperProfile,upperExceed,upperSummon,upperBreath,upperAttack,upperStrike,upperTrapBonus,windhawkField,survivorUpperDescription})",helpers);
const buffs={SKE_MIDNIGHT_KICK:"SKE_ENCHANTING_SKY",
 RK_HUNDREDSPEAR:"DK_DRAGONIC_AURA",DK_DRAGONIC_BREATH:"DK_DRAGONIC_AURA",DK_DRAGONIC_PIERCE:"DK_DRAGONIC_AURA",
 SHC_SAVAGE_IMPACT:"SHC_SHADOW_EXCEED",SHC_ETERNAL_SLASH:"SHC_SHADOW_EXCEED",SHC_SHADOW_STAB:"GC_CLOAKINGEXCEED",SHC_CROSS_SLASH:"SHC_SHADOW_EXCEED",
 RA_AIMEDBOLT:"RA_FEARBREEZE",RA_ARROWSTORM:"RA_FEARBREEZE",LG_CANNONSPEAR:"IG_GRAND_JUDGEMENT",LG_BANISHINGPOINT:"IG_GRAND_JUDGEMENT",
 LG_OVERBRAND:"LG_MOONSLASHER",IG_CROSS_RAIN:"IG_HOLY_SHIELD",IG_RADIANT_SPEAR:"IG_GRAND_JUDGEMENT",IG_IMPERIAL_CROSS:"IG_GRAND_JUDGEMENT",
 SC_FATALMENACE:"ABC_ABYSS_DAGGER",ABC_UNLUCKY_RUSH:"ABC_HIT_AND_SLIDING",ABC_CHASING_SHOT:"ABC_HIT_AND_SLIDING",ABC_CHASING_BREAK:"ABC_HIT_AND_SLIDING"
};
const races={DK_DRAGONIC_AURA:"Angel",SHC_FATAL_SHADOW_CROW:"Dragon",IG_JUDGEMENT_CROSS:"Plant",IG_GRAND_JUDGEMENT:"Insect",SKE_ALL_IN_THE_SKY:"Demon",ABC_ABYSS_STRIKE:"Angel"};
function setup(key,ex){
 const ctx={level:237,baseStr:90,traitValues:{POW:55,SPL:41,CON:37},traits:{patk:25},mainWeapon:{itemId:1},shieldGear:{weight:85,refine:11},
  weaponType:key==="RK_WINDCUTTER"?"2hSword":key==="SC_FATALMENACE"?"Dagger":"Bow"};
 const passives=Object.fromEntries(Object.values(rows).map(s=>[s.id,s.max]));
 passives.ro_ht_steelcrow=10;
 return {stats:{ext:{renewalLoadout:ctx},str:109,agi:81,dex:92,int:76,vit:84,maxHp:23457,maxSp:1028},
  hp:21111,sp:802,charExp:{jobLevel:47},time:1,schedule:(t,fn)=>fn(),
  loadout:{survivorPassiveRanks:passives,survivorAttackRanks:{bash:10,ro_lk_spiralpierce:5}},
  survivorRenewalBuffs:new Map(ex&&buffs[key]?[["ro_"+buffs[key].toLowerCase(),{until:9}]]:[]),
  upperStacks:{spin:{count:10,until:9},bolt:{count:ex?3:0,until:9}}};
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
 for(const [key,percent] of [["BO_EXPLOSIVE_POWDER",4525],["BO_MAYHEMIC_THORNS",2375],["BO_DUST_EXPLOSION",4975]]){
   assert.equal(upperProfile(g,rows[key],5).ratio,Math.floor(percent*2.37+1e-8)/100,key);
 }
 for(const race of ["Plant","Formless","Demon"]){
   const percent=race==="Demon"?3412:5118;
   assert.equal(upperProfile(g,rows.BO_ACIDIFIED_ZONE_WATER,5,race).ratio,Math.floor(percent*237/100)/100,race);
 }
}
// Full cart, actual learned rank, floor division and 120 base STR ceiling.
for(const [baseStr,cart,percent] of [[1,1,307],[90,5,625],[120,5,800],[130,5,800]]){
 const g=setup("GN_CART_TORNADO",false);
 Object.assign(g.stats.ext.renewalLoadout,{baseStr,upperRanks:{ro_gn_remodeling_cart:cart}});
 g.stats.str=200;
 const profile=upperProfile(g,rows.GN_CART_TORNADO,1);
 assert.equal(profile.hits,3);
 assert.equal(profile.ratio,percent/100);
}
const references=new Set(Object.keys(expected).map(id=>id.split("(")[0]));
// Other direct attacks use rAthena renewal at 1c3305835acb7387463b9e1395c2b58082bc8a1b.
// Compute fixture percentages separately from the skill dispatcher and its tables.
const floor=Math.floor,lv=(x,d=100)=>floor(x*237/d);
const formulas={
 GN_CART_TORNADO:r=>200*r+175+250,GN_CARTCANNON:r=>lv(350*r+152),GN_SPORE_EXPLOSION:r=>lv(400+200*r),
 BO_EXPLOSIVE_POWDER:r=>lv(775+650*r),BO_MAYHEMIC_THORNS:r=>lv(475+340*r),
 BO_MYSTERY_POWDER:r=>lv(1775+4000*r),BO_DUST_EXPLOSION:r=>lv(775+620*r),
 ...Object.fromEntries(["FIRE","GROUND","WATER","WIND"].map(element=>["BO_ACIDIFIED_ZONE_"+element,r=>lv(400*r+275)])),
 RK_PHANTOMTHRUST:r=>lv(50*r+100,150),
 LG_PINPOINTATTACK:r=>lv(100*r+405,120),LG_RAGEBURST:()=>lv(3000+2346),
 LG_MOONSLASHER:r=>lv(120*r+400),LG_HESPERUSLIT:r=>lv(300*r+14),
 RA_CLUSTERBOMB:r=>200+100*r,RA_WUGDASH:()=>300,RA_WUGSTRIKE:r=>200*r,
 RA_WUGBITE:r=>400+200*r+(r===5?100:0),RA_SENSITIVEKEEN:r=>100+50*r,
 RA_FIRINGTRAP:()=>100,RA_ICEBOUNDTRAP:()=>100,GC_DARKILLUSION:()=>100,
 GC_COUNTERSLASH:r=>lv(300+150*r,120)+162+188,GC_VENOMPRESSURE:()=>1000,
 GC_PHANTOMMENACE:()=>300,GC_DARKCROW:r=>100*r,SC_FEINTBOMB:r=>lv((r+1)*46*4,120),
 DK_SERVANT_W_PHANTOM:r=>lv(200+300*r+275),DK_SERVANT_W_DEMOL:r=>lv(500*r+275),
 WH_HAWKRUSH:r=>lv(floor((500*r+185)*1.5)),WH_HAWKBOOMERANG:r=>lv((600*r+370)*1.5),
 SHC_DANCING_KNIFE:r=>lv(200*r+275),
 SKE_RISING_SUN:r=>lv(775+650*r),SKE_RISING_MOON:r=>lv(975+500*r),
 SKE_TWINKLING_GALAXY:r=>lv(525+630*r),SKE_STAR_BURST:r=>lv(775+430*r),
 SKE_SUNSET_BLAST:r=>lv(1475+550*r),SKE_DAWN_BREAK:r=>lv(1025+900*r),SKE_STAR_CANNON:r=>lv(425+700*r)
};
for(const key of ["WH_DEEPBLINDTRAP","WH_SOLIDTRAP","WH_SWIFTTRAP","WH_FLAMETRAP"])formulas[key]=r=>2*lv(850*r+185);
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
assert.deepEqual(Object.keys(upperAttack).filter(k=>!references.has(k)&&!formulas[k]).sort(),
 ["RA_DETONATOR","RK_DRAGONBREATH_WATER"]);
console.log("Renewal",Object.keys(formulas).length,"skills",other,"ranks");
// Use the actual strike dispatcher to catch visual splits becoming extra damage,
// and to verify multiple targets do not inherit the primary target's bonus.
function strike(key){
 const g=setup(key,false),s=rows[key];
 const targets=["Brute","Demon","DemiHuman"].map((Race,i)=>({Race,x:40+i*40,y:0,damage:[]}));
 Object.assign(g,{player:{x:0,y:0},enemiesInRadius:()=>targets,damageEnemy:(e,n)=>e.damage.push(n)});
 Object.assign(g.stats,{atk:100,atkRanged:100,matk:100});
 upperStrike(g,{mod:()=>({})},s,s.max,targets,{x:40,y:0},120,targets[0]);
 return targets.map(e=>e.damage);
}
for(const [key,counts] of Object.entries({
 SKE_ALL_IN_THE_SKY:[1,3,3],ABC_ABYSS_SQUARE:[20,10,10],ABC_ABYSS_FLAME:[5,3,3],
 RK_SONICWAVE:[1,1,1],DK_STORMSLASH:[5,5,5],ABC_CHAIN_REACTION_SHOT:[2,2,2]
}))assert.deepEqual(strike(key).map(arr=>arr.length),counts,key);
assert.deepEqual(strike("ABC_CHAIN_REACTION_SHOT")[0],[4250,13550].map(v=>Math.round((v+555)*2.37)));
assert.deepEqual(strike("RK_DRAGONBREATH_WATER"),strike("RK_DRAGONBREATH"));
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
check("IG_IMPERIAL_PRESSURE",2,5600+1850*2+50*2+41*7);
check("IG_SHIELD_SHOOTING",2,1000+(3500+150*8)*2+55*10+1100+85);
check("WH_WILD_WALK",1,1800+2800+37*5+30*7);
sparse.upperStacks.bolt={count:2,until:3};
check("WH_CRESCIVE_BOLT",5,(500+1300*5+370)*1.4);
sparse.time=3;
check("WH_CRESCIVE_BOLT",5,500+1300*5+370);
assert.equal(upperProfile(sparse,rows.WH_HAWKBOOMERANG,1,"Fish").ratio,lv(floor(970*1.3*1.5))/100);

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
   const damage=lv(powder?775+650*r+(active?100*r:0):475+340*r+(active?200:0));
   for(const hits of events)assert.deepEqual(hits,Array(active?enhanced:3).fill(damage),key+" rank "+r+" time "+time);
  }
 }
}
let split=1,casts=0;
helpers.survivorDisplaySplitHit=(_,parts,apply)=>{
 const prior=split;
 try{split=parts;apply()}finally{split=prior}
};
for(const key of Object.keys(upperAttack)){
 const s=rows[key];
 const variants=Object.keys(expected).filter(id=>id.split("(")[0]===key&&!id.endsWith("(2)"));
 if(!variants.length)variants.push(key);
 for(const id of variants)for(let rank=1;rank<=s.max;rank++){
  const ex=/\((ex|max)\)$/.test(id),g=setup(key,ex);
  g.loadout.survivorPassiveRanks.ro_kn_spearmastery=10;
  const e={Race:ex?races[key]:"",x:ex?40:100,y:0},events=[],extra=[];
  Object.assign(g.stats,{atk:100,atkRanged:100,matk:100});
  Object.assign(g,{player:{x:0,y:0},enemiesInRadius:()=>[e],walk:{lineClear:()=>false},
   damageEnemy:(_,n,h)=>h.survivorSecondary?extra.push(n):events.push([n,split])});
  upperStrike(g,{mod:()=>({})},s,rank,[e],e,128,id.endsWith("(all)")?{}:e);
  const ref=expected[id],count=ref?(ref[0]==="SLV"?rank:+ref[0]):s.hits??1;
  const rate=key.startsWith("RK_DRAGONBREATH")?expected.RK_DRAGONBREATH[1][rank-1]/1.25:
   ref?ref[1][rank-1]:formulas[key]?.(rank)??((100+150*rank)*2.37);
  const pulses=["SHC_DANCING_KNIFE"].includes(key)?4:1;
  const wanted=Array.from({length:Math.max(count,1)*pulses},()=>[Math.round(rate),count<0?-count:1]);
  if(key==="ABC_CHAIN_REACTION_SHOT")wanted.push([Math.round(expected[key+"(2)"][1][rank-1]),1]);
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
 assert.equal(upperProfile(g,rows.SHC_SAVAGE_IMPACT,r).hits,5);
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
for(let r=1;r<=5;r++){
 for(const boss of [false,true]){
  const g=setup("GC_DARKCROW",false),e={x:5,y:0,hp:1e6,Class:boss?"Boss":"Normal"},hits=[];
  Object.assign(g,{basicAttack:"dagger",player:{x:0,y:0},damageEnemy(t,n,h){
   const damage=upperOutgoing(g,t,h,n);hits.push(damage);t.hp-=damage;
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
  g.damageEnemy=(t,n)=>{t.hp-=n};
  cast("SHC_FATAL_SHADOW_CROW");assert.equal(e.upperCrow,undefined);
  g.stats.ext.renewalLoadout.upperRanks={ro_gc_darkcrow:r};
  cast("SHC_FATAL_SHADOW_CROW");
  assert.equal(e.upperCrow.until,g.time+10);
  assert.equal(hit("dagger"),boosted);
 }
}
console.log("Dark Claw: all ranks, normal and boss, missed cast, damage channels and expiry");
