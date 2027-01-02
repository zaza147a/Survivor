import {readFileSync} from "node:fs";
import assert from "node:assert/strict";
import test from "node:test";
import {renewalCardEffects,renewalCollectDamageRates,renewalEquipmentSkillDamageRate,renewalCollectAffinityRates,renewalWeaponKillHeal,renewalWeaponStatusHit} from "./survivor-renewal-stats.mjs";
const read=name=>readFileSync(new URL(name,import.meta.url),"utf8");
import {capsuleGearEffects,capsuleReaction} from "./survivor-capsule.mjs";
const items=Object.fromEntries(["survivor-renewal-drop-items.json","survivor-legacy-cards.json","survivor-raids.json"].flatMap(name=>Object.values(JSON.parse(read(name)).items)).map(v=>[v.Id,v]));
for(const {record} of JSON.parse(read("survivor-sealed-active.json")))items[record.Id]=record;
const effects=new Function("capsuleReaction","survivorOriginalEquipment","survivorSkillTree","inheritedSkills","survivorEnemyStatusImmune","renewalWeaponStatusHit",read("survivor-card-effects.js")+
  ";return {resolve:survivorResolveCard,configure:survivorConfigureCardEffects,tick:survivorCardTick,hurt:survivorCardOnHurt,hit:survivorCardOnHit}")(capsuleReaction,items,{jobs:{mage:{}}},c=>c.learned??{},e=>e.boss,renewalWeaponStatusHit);
function resolve(id,refine=0,c={},itemId=700008,other=[]){
  const inst={itemId,refine,cards:[id,...other]};
  return effects.resolve(items[id],c,inst,[{inst,slot:"weapon"}]);
}
function flat(...args){return renewalCardEffects(resolve(...args)).effects}
test("weapon size cards apply to their listed sizes and attack channels",()=>{
 for(const [id,physical,magic] of [
  [4126,{large:15},{}],[27175,{small:10},{small:10}],[27286,{},{large:15}],
  [27289,{},{medium:15}],[27339,{small:25,large:25},{}],[300231,{small:20,medium:20},{}],
  [4137,{},{}],[4246,{},{}]
 ]){
  const rates=renewalCollectAffinityRates([resolve(id)]);
  assert.deepEqual(rates.damageSize,physical,String(id));
  assert.deepEqual(rates.magicDamageSize,magic,String(id));
 }
 assert.equal(renewalCardEffects(resolve(4137)).flags.noSizeFix,true);
 for(const [id,key,n] of [[4126,"baseAtk",5],[27286,"matk",5],[27289,"matk",5],[27339,"baseAtk",20]])
  assert.equal(flat(id)[key],n,String(id));
});
test("weapon set rates count once while each socket retains its individual effects",()=>{
 const rates=(sockets,other=[])=>{
  const host={itemId:700008,cards:sockets},equipped=[{slot:"weapon",inst:host},{slot:other.includes(27170)?"acc1":"armor",inst:{itemId:1,cards:other}}];
  const cards=sockets.map(id=>effects.resolve(items[id],{},host,equipped));
  const individual=renewalCollectAffinityRates(cards),set=capsuleGearEffects({},equipped,{});
  return ["damageSize","magicDamageSize"].map(key=>(individual[key].small??0)+(set.affinity[key]?.small??0)).concat([set.rates.atkRate??0,set.rates.matkRate??0]);
 };
 assert.deepEqual(rates([27172,27172],[27170]),[15,15,0,0]);
 assert.deepEqual(rates([27172,27175,27175],[27170]),[45,45,0,0]);
 assert.deepEqual(rates([27175,27175]),[20,20,0,0]);
 assert.deepEqual(rates([27339,27339],[4047]),[50,0,10,0]);
 assert.deepEqual(rates([27339,27339]),[50,0,0,0]);
});
test("不祥烏龜將軍與普通烏龜將軍套卡只計一次，與封印版分開",()=>{
  for(const [weapon,shield,paired] of [[[],27119,false],[[4494],27119,false],[[4305],27119,true],[[4305,4305],27119,true],[[4305],300205,false]]){
    const host={itemId:2102,cards:[shield]};
    const gear=[{slot:"shield",inst:host},{slot:"weapon",inst:{itemId:1202,cards:weapon}}];
    const card=effects.resolve(items[shield],{},host,gear),base=shield===27119?25:15;
    const stats=renewalCardEffects(card).effects,rates=renewalCollectAffinityRates([card]);
    assert.equal(stats.hit??0,paired?25:0);
    assert.equal(rates.resistSize.all,base+(paired?5:0));
    assert.equal(rates.damageSize.all??0,paired?20:0);
    assert.deepEqual(rates.magicDamageSize,{});
    assert.equal(stats.def,shield===27119?30:15);
    assert.equal(stats.mdef,shield===27119?5:3);
  }
});
test("Copo on the offhand reads main weapon level but offhand refine",()=>{
 items[999992]={WeaponLevel:5};
 try{
  for(const [main,off,n] of [[700008,999992,0],[999992,700008,28]]){
   const host={itemId:off,refine:12,cards:[300455]};
   const card=effects.resolve(items[300455],{},host,[{slot:"shield",inst:host},{slot:"weapon",inst:{itemId:main,refine:0}}]);
   const rates=renewalCollectAffinityRates([card]);
   for(const k of ["damageSize","magicDamageSize"]){
    assert.equal(rates[k].small,30);
    assert.equal(rates[k].medium??0,n);
   }
  }
 }finally{delete items[999992]}
});
test("Copo cards use main weapon tier and independent refine steps",()=>{
  const normal=700008,fifth=999991;
  items[fifth]={WeaponLevel:5};
  try{
    for(const [r,small,medium] of [[0,15,12],[3,15,16],[4,20,16],[11,25,24],[12,30,28]]){
      for(const host of [normal,fifth]){
        const a=renewalCollectAffinityRates([resolve(300455,r,{},host)]);
        for(const key of ["damageSize","magicDamageSize"]){
          assert.equal(a[key].small,small);
          assert.equal(a[key].medium??0,host===fifth?medium:0);
          assert.equal(a[key].large??0,0);
        }
        const soldier=resolve(300461,r,{},host);
        assert.equal(renewalCardEffects(soldier).effects.baseAtk,40);
        assert.equal(renewalCollectDamageRates([soldier]).meleeDamage,r<10?5:host===fifth?20:10);
      }
    }
  }finally{delete items[fifth]}
  const bear=renewalCollectAffinityRates([resolve(300470)]).magicAttackElement;
  for(const k of ["dark","ghost","neutral"])assert.equal(bear[k],25);
  const fallen=resolve(300471),a=renewalCollectAffinityRates([fallen]);
  assert.equal(renewalCardEffects(fallen).effects.maxHpRate,-20);
  for(const k of ["brute","demon"])assert.equal(a.damageRace[k],25);
  for(const k of ["dark","water"])assert.equal(a.damageElement[k],25);
});
test("Copo sets activate once and use shoe refine, not weapon refine",()=>{
  const gear=globalThis.survivorOriginalEquipment;
  globalThis.survivorOriginalEquipment={1:{ArmorLevel:1},2:{ArmorLevel:2}};
  try{
    for(const itemId of [1,2])for(const refine of [8,9,10,11,12]){
      const load=(cid,pair)=>{const traits={};return {traits,...capsuleGearEffects({},[{inst:{itemId,refine,cards:[cid]}},
        {inst:{itemId:3,refine:17,cards:pair?[300455,300455]:[]}}],traits)}};
      const seaweed=load(300360,false);
      assert.equal(seaweed.extra.atk,10);assert.equal(seaweed.special.patk,1);
      assert.equal(seaweed.rates.meleeDamage,refine>=9?5:3);
      assert.equal(seaweed.extra.cast??0,refine>=11?5:0);
      for(const pair of [true,false]){
        const egg=load(300456,pair);
        assert.equal(egg.extra.delay,refine<10?3:itemId===2?7:5);
        assert.equal(egg.extra.cast??0,pair?5:0);
        for(const id of [300457,300458]){
          const fx=load(id,pair),phy=id===300457;
          assert.equal(fx.rates[phy?"atkRate":"matkRate"],5);
          assert.equal(fx.extra.cast,itemId===2?8:5);
          for(const k of [phy?"POW":"SPL","CON"])assert.equal(fx.traits[k]??0,itemId===2?3:0);
          for(const k of ["damageSize","magicDamageSize"])assert.equal(fx.affinity[k]?.large??0,
            pair&&phy===(k==="damageSize")?10+3*Math.floor(refine/2):0);
        }
      }
    }
  }finally{if(gear===undefined)delete globalThis.survivorOriginalEquipment;else globalThis.survivorOriginalEquipment=gear}
});
test("Sanctuary and pit shields preserve penalties, armor levels and refine boundaries",()=>{
  const old=globalThis.survivorOriginalEquipment;
  globalThis.survivorOriginalEquipment={1:{ArmorLevel:1},2:{ArmorLevel:2},5:{WeaponLevel:5}};
  try{
    const load=(itemId,refine,...cards)=>capsuleGearEffects({},[{inst:{itemId,refine,cards}}],{});
    for(const r of [0,6,7,9,10,11,12,15]){
      const g=load(1,r,300465);
      assert.deepEqual([g.stats.str,g.stats.vit,g.stats.luk],[10,15,-25]);
      assert.equal(g.affinity.resistSize.all,20);
      assert.equal(g.flat.def??0,20*r);assert.equal(g.special.res??0,5*r);
      for(const e of ["holy","dark","ghost","poison"])assert.equal(g.affinity.magicDamageElement[e],-25);
      for(const e of ["water","wind","earth","fire"])assert.equal(g.affinity.damageElement?.[e]??0,r>=7?25:0);
      for(const k of ["meleeDamage","rangedDamage"])assert.equal(g.rates[k]??0,r>=10?10:0);
      for(const tier of [1,2]){
        const f=load(tier,r,300379);
        assert.equal(f.affinity.resistRace.all,15);
        assert.equal(f.affinity.resistSize.all,r>=12?25:-25);
        for(const k of ["res","mres"])assert.equal(f.special[k]??0,tier===2?50:0);
      }
    }
    const b=load(1,0,300373);
    assert.equal(b.flat.def,-30);assert.equal(b.special.res,15);
    assert.deepEqual([b.affinity.resistElement.earth,b.affinity.resistRace.insect,b.affinity.resistSize.small],[15,15,15]);
    assert.equal(load(1,10,300372).affinity.resistElement.neutral,15);
    const lamp=capsuleGearEffects({},[{slot:"shield",inst:{itemId:1,refine:10,cards:[300372]}},{slot:"acc1",inst:{itemId:490097,cards:[300369]}}],{});
    assert.equal(lamp.affinity.resistElement.neutral,20);assert.equal(lamp.affinity.magicAttackElement.ghost,30);
    for(const [card,els] of [[300460,["neutral","dark","ghost"]],[300462,["fire","wind","earth"]],[300463,["water","poison","holy"]]]){
      for(const tier of [1,5])for(const r of [9,10]){
        const n=r<10?5:tier===5?20:10;
        const fx=load(tier,r,card,card,300459);
        assert.equal(fx.extra.matk,80);
        for(const el of els)assert.equal(fx.affinity.magicAttackElement[el],2*n+15);
      }
    }
    const bishop=load(1,0,300459,300461,300466);
    assert.deepEqual([bishop.special.patk,bishop.special.smatk,bishop.extra.cast],[2,2,3]);
    assert.equal(bishop.rates.meleeDamage,15);assert.equal(bishop.rates.rangedDamage,15);
  }finally{if(old===undefined)delete globalThis.survivorOriginalEquipment;else globalThis.survivorOriginalEquipment=old}
});
function setup(ids,refine,c={}){
  const cardSpecial={},skills={delay:0};
  effects.configure(ids.map(i=>resolve(i,refine,c)),cardSpecial,skills,c);
  return {time:10,hp:100,player:{},skills,stats:{maxHp:500,ext:{renewalLoadout:{cardSpecial}}}};
}
test("Refine and class boundaries use the original item script without mutating it",()=>{
  assert.deepEqual(flat(4150,5),{def:2,mdef:5});
  assert.deepEqual(flat(4150,6),{});
  assert.deepEqual(flat(4160,8),{str:2});
  assert.deepEqual(flat(4160,9),{str:2,maxHpRate:10});
  assert.deepEqual(flat(4402,0,{job:"wizard"}),{int:2});
  assert.deepEqual(flat(4402,0,{job:"rogue"}),{str:2,maxHpRate:5});
  assert.equal(flat(4466,14).aspdFlat,2);
  assert.equal(flat(4466,14,{},600008).aspdFlat,undefined);
  assert.equal(flat(27176,0,{stats:{str:119}}).baseAtk,33);
  assert.equal(flat(27176,0,{stats:{str:120}}).baseAtk,76);
  assert.deepEqual(flat(27114,9,{level:160},700008,[27115]),{maxHpRate:16,vit:3,def:100});
  assert.deepEqual(flat(27114,9,{level:159}),{maxHpRate:13,def:50});
  assert.equal(renewalCollectDamageRates([resolve(4513,9,{job:"assassin"})]).criticalDamage,6);
  assert.equal(renewalCollectAffinityRates([resolve(27348,9)]).magicDamageElement.neutral,15);
  assert.equal(renewalEquipmentSkillDamageRate([resolve(4319,8)],"SM_BASH"),1);
  assert.equal(renewalEquipmentSkillDamageRate([resolve(4319,9)],"SM_BASH"),1.1);
  assert.equal(renewalEquipmentSkillDamageRate([resolve(4684,10)],"GC_CROSSIMPACT"),1.6);
  assert.equal(renewalEquipmentSkillDamageRate([resolve(27363,0,{},700008,[4168])],"WZ_METEOR"),1.15);
  assert.match(items[4160].Script,/getrefine/);
});
test("Skill-specific casting, after-cast delay, HP regeneration and physical kills",()=>{
  const g=setup([4416,4433,27026,4403,27147,27148,4352,4435,27015],7);
  assert.equal(g.skills.delay,33);
  assert.deepEqual(g.stats.ext.renewalLoadout.cardSpecial.cast,{MG_COLDBOLT:.25,MG_FIREBOLT:.25,MG_FIREBALL:.5});
  effects.tick(g);effects.tick(g);assert.equal(g.hp,150);
  const enemy={hp:1},hit={survivorAttackKind:"weapon"};
  assert.equal(renewalWeaponKillHeal(g,enemy,hit,2,"ranged"),0);
  assert.equal(renewalWeaponKillHeal(g,enemy,hit,2,"melee"),90);
  assert.equal(renewalWeaponKillHeal(g,enemy,hit,2,"melee"),0);
});
test("Infinite Osiris restores HP only on lethal melee weapon hits and enables Morroc shawls",()=>{
  const g=setup([4647],0),enemy={hp:20},hit={survivorAttackKind:"weapon"};
  assert.equal(renewalWeaponKillHeal(g,enemy,hit,19,"melee"),0);
  assert.equal(renewalWeaponKillHeal(g,enemy,hit,20,"ranged"),0);
  assert.equal(renewalWeaponKillHeal(g,enemy,{survivorAttackKind:"magic"},20,"melee"),0);
  assert.equal(renewalWeaponKillHeal(g,enemy,hit,20,"melee"),300);
  assert.equal(renewalWeaponKillHeal(g,enemy,hit,20,"melee"),0);
  assert.equal(renewalWeaponKillHeal(g,{hp:1},hit,1,"melee"),100);
  assert.equal(g.hp,g.stats.maxHp);
  const pair=setup([4647,4647],0);
  pair.stats.maxHp=1000;
  assert.equal(renewalWeaponKillHeal(pair,{hp:1},hit,1,"melee"),600);
  for(const itemId of [480480,480481]){
    const set=capsuleGearEffects({},[{slot:"garment",inst:{itemId,refine:0,cards:[]}},
      {slot:"acc1",inst:{itemId:490097,cards:[4647]}}],{});
    assert.equal(set.extra.noSizeFix,true);
    assert.equal(set.affinity.resistElement.dark,50);
    assert.equal(set.affinity.resistElement.fire,-30);
    if(itemId===480481)assert.equal(set.affinity.damageClass.boss,20);
  }
});
test("React only on allowed damage and preserve boss immunity",()=>{
  const g=setup([4194,4191],0,{stats:{dex:77}}),events=[];
  g.applyStatus=(_,hit)=>events.push(hit);
  g.schedule=()=>events.push("heal");
  const hurt=(enemy,roll,kind="weapon")=>effects.hurt(g,enemy,10,false,true,false,kind,()=>roll);
  hurt({},.09);hurt({boss:true},.08);hurt({},0,"magic");assert.deepEqual(events,[]);
  hurt({},.089);assert.equal(events[0].stunChance,1);
  hurt({},.049);assert.equal(events[1],"heal");
});
test("Marduk is a normal Sphinx 3F drop with a set-only headgear card",()=>{
  const data=name=>JSON.parse(read("survivor-"+name+".json"));
  const id=data("renewal-monster-map").mapping.marduk;
  assert.equal(id,1140);
  const spawns=data("renewal-spawns").regions.sphinx.maps.in_sphinx3;
  assert.equal(spawns.find(x=>x.id===id).count,65);
  assert.equal(data("renewal-monsters").monsters[id].Drops.find(x=>x.Item===items[4112].AegisName).Rate,1);
  assert.ok(data("region-release").cards.includes(4112));
  assert.equal(resolve(4112).Script,"");
});
test("Every reviewed card resolves at low and high investment without non-finite values",()=>{
  for(const id of Object.keys(JSON.parse(read("survivor-card-review.json")))){
    for(const r of [0,5,7,9,10,12,14,20]){
      const row=resolve(+id,r,{job:"mage",jobLevel:70,level:200,stats:{int:120}});
      assert.equal(row.Id,+id);
      assert.doesNotMatch(row.Script,/NaN|undefined|Infinity/);
      assert.ok(Object.values(renewalCardEffects(row).effects).every(Number.isFinite));
    }
  }
});
test("Tomb MVP job, level and refine gates are independent for all thirteen cards",()=>{
 for(let id=4671;id<=4683;id++){
   const job=items[id].Script.match(/BaseJob == Job_(\w+)/)[1].toLowerCase();
   for(const level of [174,175])for(const refine of [9,10]){
     const expected=(level>=175?10:0)+(refine>=10?10:0);
     const c={job,level};
     assert.equal(flat(id,refine,c).str??0,expected);
     assert.equal(resolve(id,refine,c).Script,resolve(id,refine,{...c,job:"novice",upperJob:"other"}).Script);
     assert.notEqual(resolve(id,refine,{...c,upperJob:"active"}).Script,resolve(id,refine,c).Script);
   }
 }
 assert.equal(renewalCollectAffinityRates([resolve(4674,0,{job:"assassin",upperJob:"guillotine_cross"})]).damageRace.all,15);
 assert.equal(renewalCollectDamageRates([resolve(4678,0,{job:"wizard",upperJob:"warlock"})]).matkRate,15);
});
test("Field MVP stats and reactions use the host refine and base attributes",()=>{
 assert.equal(flat(4662,0,{stats:{str:39}}).baseAtk,10);
 assert.equal(flat(4662,0,{stats:{str:50}}).baseAtk??0,0);
 assert.equal(flat(4563,0,{stats:{str:109}}).critical,20);
 assert.equal(flat(4563,0,{stats:{str:110}}).critical,40);
 assert.equal(renewalCollectAffinityRates([resolve(27113,10)]).magicAttackElement.water,50);
 assert.equal(renewalCollectAffinityRates([resolve(27298,10)]).resistClass.boss,50);
 assert.equal(renewalCollectAffinityRates([resolve(4509,9)]).resistRace.insect,15);
 const g=setup([4367,4419,4565,4563,4562],0);
 assert.equal(g.stats.ext.renewalLoadout.cardSpecial.hurtSkills.length,4);
 effects.hit(g,{}, {survivorAttackKind:"weapon"},500,()=>0);
 assert.equal(g.hp,200);
});

test("Celia only schedules Land Protector on magic damage below the 10% boundary",()=>{
 const g=setup([4561],0),pending=[];
 g.schedule=(_,go)=>pending.push(go);
 for(const [kind,roll] of [["weapon",0],["magic",.1],["singleMagic",.09999]])effects.hurt(g,{},10,false,true,false,kind,()=>roll);
 assert.equal(pending.length,1);
});

test("Field MVP and regular cards use actual attack groups, levels and refine boundaries",()=>{
  const affinity=(...a)=>renewalCollectAffinityRates([resolve(...a)]);
  const rates=(...a)=>renewalCollectDamageRates([resolve(...a)]);
  assert.equal(rates(300151).rangedDamage,25);
  assert.equal(flat(300014).maxHpRate,40);
  assert.equal(flat(300013).maxHpRate,-15);
  const game=setup([],0);
  game.stats.ext.renewalLoadout.cardSpecial.ingrid=1;
  game.hp=2500;
  for(const [time,hp] of [[3.99,2500],[4,1500],[4.03,1500],[8,500],[12,1]]){
    game.time=time;effects.tick(game);assert.equal(game.hp,hp);
  }
  assert.deepEqual(affinity(300021).damageRace,{undead:40,dragon:40});
  assert.deepEqual(affinity(300021).damageElement,{ghost:40,undead:40});
  assert.equal(affinity(300217).resistElement.all,-15);
  assert.equal(rates(300217).meleeDamage,20);
  for(const [id,a,b] of [[300281,"fish","insect"],[300262,"undead","dragon"],[300248,"demon","formless"]]){
    assert.deepEqual(affinity(id).magicDamageRace,{[a]:50,[b]:50});
    assert.equal(rates(id).matkRate,10);
  }
  assert.equal(rates(300377).matkRate,5);
  assert.equal(rates(300377).atkRate,5);
  assert.equal(affinity(300297).resistRace.brute,-10);
  assert.equal(affinity(300297).damageRace.brute,35);
  assert.equal(affinity(300450,11).magicAttackElement.wind,33);
  assert.deepEqual(affinity(300445).damageRace,{plant:40,demihuman:40});
  assert.deepEqual(affinity(300445).damageElement,{neutral:40,earth:40});
  assert.equal(affinity(300019).damageRace.dragon,5);
  assert.equal(affinity(300020).damageRace.brute,5);
  for(const [id,element] of [[300253,"poison"],[300258,"dark"],[300259,"earth"]]){
    assert.equal(flat(id).matk,15);
    assert.equal(affinity(id).magicAttackElement[element],7);
  }
  for(const level of [199,200]){
    assert.equal(affinity(300249,0,{level}).damageRace.formless,level===199?5:20);
    assert.equal(affinity(300442,9,{level},1602).magicAttackElement.all,level===199?16:25);
  }
  for(const r of [0,6,7,8,9,10,11,20]){
    assert.equal(flat(300246,r).mdef??0,r>=9?8:0);
    assert.equal(flat(300246,r).variableCastRate,5-r);
    assert.equal(rates(300244,r).rangedDamage,r>=11?3:r>=9?1:0);
    assert.equal(affinity(300443,r).damageElement.earth??0,r>=9?17:r>=7?10:0);
  }
});

test("Awakened root rolls once per spell and excludes distant, obstructed and immune enemies",()=>{
  const cast=new Function("survivorSageOrdinaryTarget","survivorEnemyStatusImmune","survivorStoneCurse","survivorMonsterStatus",read("survivor-card-effects.js")+";return survivorRootSpells")(
    (_,e)=>!e.dead,e=>e.immune,(_,e,spell)=>e.stone=spell.duration2,(_,e,k,p,t)=>({chance:p,duration:t}));
  const enemies=[{x:160,y:160},{x:177,y:0},{x:32,y:0,immune:true},{x:0,y:-64}];
  const game={player:{x:0,y:0},time:1,enemiesInRadius:()=>enemies,walk:{lineClear:(x,y,a,b)=>b>=0}};
  cast(game,1,()=>.05);
  assert.ok(enemies.every(e=>!e.stone&&!e.survivorSleepUntil&&!e.survivorCurseUntil));
  cast(game,1,()=>.049);
  assert.equal(enemies[0].stone,17000);
  assert.equal(enemies[0].survivorSleepUntil,19);assert.equal(enemies[0].survivorCurseUntil,19);
  assert.ok(enemies.slice(1).every(e=>!e.stone&&!e.survivorSleepUntil&&!e.survivorCurseUntil));
});

test("TW sealed thresholds, base stats, reactions and recovery",()=>{
 for(const refine of [9,10,12,14,15]){
  const high=refine>=15,s={};
  effects.configure([4482,4491,4495,4501,4543,27212,300204].map(id=>resolve(id,refine)),s,{},{});
  assert.equal(s.sealedReflect,high?30:15);
  assert.equal(s.bossPhysicalResist,high?35:refine>=10?25:15);
  assert.equal(s.sealedAssumptio,high?35:25);
  assert.deepEqual(s.reactions,[["freeze",high?4000:2500,false,4543]]);
  assert.deepEqual(s.hurtSkills,[["ro_pr_kyrie",high?8:5,15,4495]]);
  const game={hp:100,time:9,stats:{maxHp:500,ext:{renewalLoadout:{cardSpecial:s}}}};
  effects.tick(game);assert.equal(game.hp,100);
  game.time=10;effects.tick(game);assert.equal(game.hp,high?150:100);
  game.time=15;effects.tick(game);effects.tick(game);assert.equal(game.hp,150);
  effects.hit(game,{}, {src:"bash",survivorAttackKind:"weapon"},1000,()=>0);
  assert.equal(game.hp,high?200:250);
  const tao=flat(4493,refine);
  assert.equal(tao.def,-50);assert.equal(tao.mdef,-50);assert.equal(tao.maxHpRate,high?75:50);
  assert.equal(flat(300194,refine).maxHpRate,high?12:refine>=12?8:0);
  for(const luk of [109,110])assert.equal(flat(27217,refine,{stats:{luk}}).hit,(high?15:10)*(luk>=110?2:1));
  const pair=resolve(300205,refine,{},700008,[4494]);
  assert.equal(renewalCollectAffinityRates([pair]).resistSize.all,high?22:18);
  assert.equal(renewalCollectAffinityRates([pair]).damageSize.all,10);
 }
});
