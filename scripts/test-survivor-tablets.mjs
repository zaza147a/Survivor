import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
const book=JSON.parse(fs.readFileSync(new URL("survivor-tablets.json",import.meta.url)));
const source=fs.readFileSync(new URL("survivor-tablets.js",import.meta.url),"utf8");
const {tabletChange:change,tabletApply:apply,tabletLoot:loot,tabletChance:chance,svBagOrder:order}=Function("tabletBook","survivorUpperData","survivorRaidMaterials","capsuleDropFactor",source+fs.readFileSync(new URL("survivor-vault.js",import.meta.url),"utf8").match(/function svBagOrder[^]*?\n\}/)[0]+";return {tabletChange,tabletApply,tabletLoot,tabletChance,svBagOrder}")(book,{}, {},()=>1);
test("six chapters, red sets and attainable material sources",()=>{
 assert.deepEqual(["EP17","EP18","EP19","EP20","EP21","CH1"].map(c=>book.sets.filter(x=>x.chapter===c).length),[8,2,2,3,3,2]);
 assert.equal(Object.keys(book.frag).length,54);
 for(const it of Object.values(book.items)){
  if(it.card)continue;
  const mob=Object.keys(it.sources)[0],g={stats:{ext:{runDrop:1}}};
  loot(g,mob,()=>.1);assert.ok(!g.raidDrops);
  loot(g,mob,()=>.099);assert.ok(g.raidDrops.includes(it.id));
 }
});
test("account wallet costs, thresholds, switched bonus, pity and cap for every set",()=>{
 for(const set of book.sets){
  let w={cards:{},raidMaterials:{},mvpCapsules:16};
  for(const it of Object.values(book.items))if(it.card)w.cards[it.card]=9999;else w.raidMaterials[it.id]=9999;
  assert.throws(()=>change(w,set,"unlock"));
  assert.throws(()=>change({cards:{},raidMaterials:{}},set,"light",set.keys[0]));
  for(const key of set.keys){
   const prior=structuredClone(w),next=change(w,set,"light",key).w;
   assert.deepEqual(w,prior);
   for(const [name,n] of book.frag[key]){
    const {card,id}=book.items[name],bag=card?"cards":"raidMaterials";
    assert.equal(next[bag][card||id],w[bag][card||id]-n);
   }
   assert.throws(()=>change(next,set,"light",key));w=next;
  }
  w=change(w,set,"unlock").w;
  w=change(w,set,"equip").w;
  const initial=chance(set);
  assert.ok(initial.rate>=14.999&&initial.rate<=30.001);
  w=change(w,set,"upgrade",null,()=>.999).w;
  const state=()=>w.capsuleState.tablets.sets[set.id];
  assert.equal(state().level,0);assert.equal(chance(set,state()).rate,initial.rate+initial.step);
  for(let i=0;i<15;i++){
   if(i===14)assert.ok(chance(set,state()).rate>=.5&&chance(set,state()).rate<=1.5);
   w=change(w,set,"upgrade",null,()=>0).w;
   assert.equal(state().miss,0);
  }
  assert.equal(w.mvpCapsules,0);assert.equal(state().level,15);
  assert.throws(()=>change({...w,mvpCapsules:1},set,"upgrade"));
  const fx={affinity:{}};apply(w.capsuleState.tablets,fx);
  if(set.name!=="火焰狼牙組")assert.notDeepEqual(fx,{affinity:{}});
  if(set.name==="集團")assert.deepEqual(fx.rates,{meleeDamage:15,rangedDamage:15,criticalDamage:60});
  if(set.name==="侵蝕")assert.deepEqual(fx.affinity.damageClass,{boss:35,normal:20});
  if(set.name==="捕食者")assert.equal(fx.tabletKillHeal,525);
  w=change(w,set,"equip").w;const none={affinity:{}};apply(w.capsuleState.tablets,none);assert.deepEqual(none,{affinity:{}});
 }
});
test("bag ordering groups identical weapons without mutating wallet",()=>{
 const gear={1:{slot:"weapon"},2:{slot:"weapon"},3:{slot:"armor"}};
 const bag=[1,3,2,1].map((itemId,i)=>({itemId,refine:i,uid:i}));
 assert.deepEqual(bag.slice().sort((a,b)=>order(gear,a,b)).filter(x=>x.itemId!==3).map(x=>x.uid),[3,0,2]);
 assert.deepEqual(bag.map(x=>x.uid),[0,1,2,3]);
});

test("all converted and LT targets stay out of ordinary automatic sales, including legacy rolls",async()=>{
 const {autoSellRunLoot,isCapsuleEquipment}=await import("./survivor-solo-controls.mjs");
 const {ltGear}=await import("./survivor-tw-gacha.mjs");
 const targets=["mine-weapons","frontier","depth-gear"].flatMap(key=>
   Object.values(JSON.parse(fs.readFileSync(new URL("survivor-"+key+".json",import.meta.url)))).filter(o=>o.fromId));
 assert.ok(targets.length>=60);
 const loot=[...targets,...ltGear].map(({id})=>({itemId:id,quality:0}));
 for(const item of loot)assert.ok(isCapsuleEquipment(item.itemId),String(item.itemId));
 for(const limit of [0,1,2,3,4,5])assert.deepEqual(autoSellRunLoot(loot,limit,()=>1).kept,loot);
});
test("complete +15 tablets apply their own numerical bonuses without leaking across sets",()=>{
 const expected={
  "秘密設施組":{"affinity.damageElement.poison":10,"affinity.magicDamageElement.poison":10,"flat.aspdRate":4},
  "秘密組":{"rates.criticalDamage":17},
  "魔力中毒組":{"extra.matk":30,"affinity.magicAttackElement.all":5},
  "庭園管理組":{"affinity.damageRace.plant":5,"affinity.magicDamageRace.insect":6,"affinity.resistTargetElement.all":3},
  "溫室管理組":{"affinity.damageRace.formless":5,"affinity.magicDamageRace.demihuman":6,"rates.atkRate":7,"rates.matkRate":7},
  "故障原因組":{"affinity.damageSize.large":5,"rates.rangedDamage":7},
  "翅膀組":{"extra.atk":75,"extra.matk":75,"extra.hpRate":7},
  "最強組":{"affinity.damageRace.demihuman":7,"affinity.magicDamageRace.demihuman":7},
  "火焰狼牙組":{},
  "半神組":{"affinity.damageClass.boss":40,"affinity.magicDamageClass.boss":40},
  "終極青翅巨鳥組":{"special.res":80,"special.mres":80,"traits.WIS":10,"traits.STA":10},
  "融合體組":{"special.smatk":15,"affinity.resistElement.all":0,"affinity.magicAttackElement.dark":4},
  "聖地清掃":{"extra.hpRate":15,"traits.POW":13,"traits.CON":13},
  "掠食者":{"special.patk":20,"affinity.resistElement.all":-5,"rates.meleeDamage":20,"rates.rangedDamage":20},
  "天使冰蛞蝓":{"extra.hpRate":15,"traits.SPL":13,"traits.CON":13},
  "集團":{"rates.meleeDamage":15,"rates.rangedDamage":15,"special.patk":20,"flat.critical":15,"rates.criticalDamage":60},
  "冰凍的角":{"special.smatk":40,"affinity.magicAttackElement.water":40},
  "侵蝕":{"affinity.damageClass.boss":35,"affinity.damageClass.normal":20},
  "火":{"affinity.magicDamageClass.boss":25,"affinity.magicDamageClass.normal":10},
  "捕食者":{"tabletKillHeal":525,"affinity.magicAttackElement.neutral":5}
 };
 const t={lit:Object.fromEntries(Object.keys(book.frag).map(k=>[k,true])),sets:Object.fromEntries(book.sets.map(s=>[s.id,{level:15,active:true}]))};
 for(const {id,name} of book.sets){
  const fx={affinity:{}};
  apply({...t,current:id},fx);
  for(const [path,n] of Object.entries(expected[name]))assert.equal(path.split(".").reduce((o,k)=>o?.[k],fx),n,name+" "+path);
  if(name==="火焰狼牙組")assert.deepEqual(fx,{affinity:{}});
 }
});
