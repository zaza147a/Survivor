import assert from "node:assert/strict";
import test from "node:test";
import {baseGear} from "./survivor-tw-gacha.mjs";
import {capsuleOnHit,capsuleExpire,capsulePrize,capsuleDraw,capsuleToggle,capsuleConsume,capsuleDropFactor,
  capsuleSlotAllowed,capsuleApplyBuffs,capsuleLifeTick,capsuleGearEffects} from "./survivor-capsule.mjs";
import {rollRenewalDrops} from "./survivor-renewal-drops.mjs";

const create=({id,sockets})=>({itemId:id,cards:Array(sockets).fill(null)});
const wallet={mvpCapsules:300,inventory:[],mvpPity:{10:22}};
test("every per-mille bucket and exact boundaries",()=>{
  const counts={};
  for(let i=0;i<1000;i++){
    const key=capsulePrize(i/1000);
    counts[key]=(counts[key]??0)+1;
  }
  assert.deepEqual(counts,{"頭獎":5,1001256:5,23926:15,23436:50,gum:100,exp:150,drop:125,clear:1,dawn:1,master:10,power:269,life:269});
});
test("all targets are selectable, socketed and protected",()=>{
  for(const item of baseGear){
    const next=capsuleDraw(wallet,item.id,1,create,()=>0.00499).wallet;
    assert.deepEqual(next.inventory,[{...create(item),safe:true}]);
    assert.equal(next.capsuleState.misses,0);
  }
  assert.throws(()=>capsuleDraw(wallet,480650,1,create));
  assert.throws(()=>capsuleDraw({...wallet,mvpCapsules:0},2202,1,create));
  assert.equal(wallet.inventory.length,0);
});
test("pity survives target changes and reload, no pity for secondary prizes",()=>{
  let w=wallet;
  for(const n of [50,50,10,10,10,10,1,1,1,1,1,1,1,1,1])
    w=capsuleDraw(w,2202,n,create,()=>.006).wallet;
  assert.equal(w.capsuleState.bag[1001256],149);
  const next=capsuleDraw(JSON.parse(JSON.stringify(w)),400710,10,create,()=>.011);
  assert.equal(next.results[0],"保底");
  assert.equal(next.wallet.inventory[0].itemId,400710);
  assert.equal(next.wallet.capsuleState.misses,9);
  assert.equal(next.wallet.capsuleState.bag[23926],9);
  assert.equal(next.wallet.mvpCapsules,141);
  assert.deepEqual(next.wallet.mvpPity,wallet.mvpPity);
  const early=capsuleDraw(next.wallet,2202,1,create,()=>0);
  assert.equal(early.wallet.capsuleState.misses,0);
  assert.throws(()=>capsuleDraw(w,2202,1,()=>null));
  assert.equal(w.mvpCapsules,151);
});
test("one dose per run, mutually exclusive candy, no offline combat potion waste",()=>{
  let w={capsuleState:{bag:{exp:1,power:1,life:1,drop:5,gum:2}}};
  for(const key of ["exp","drop","life","power","gum"])w=capsuleToggle(w,key);
  const a=capsuleConsume(w,true);
  assert.deepEqual(a.used,{exp:true,gum:true});
  assert.equal(capsuleDropFactor(a.used),3);
  const b=capsuleConsume(a.wallet);
  assert.deepEqual(b.used,{power:true,life:true,gum:true});
  assert.deepEqual(capsuleConsume(b.wallet).used,{});
  assert.equal(b.wallet.capsuleState.bag.drop,5);
});
test("candy multiplies equipment and cards after run cap",()=>{
  const monster={Drops:[{Item:"a",Rate:2},{Item:"b"}]};
  const items={a:{category:"equipment",Id:1},b:{category:"card",Id:2}};
  const roll=n=>rollRenewalDrops(monster,items,{rng:()=>.015,dropBonus:2,artifactDrop:2,capsuleFactor:n});
  assert.equal(roll(2).cards.length,0);
  assert.deepEqual(roll(3).cards,[2]);
  assert.deepEqual(roll(3).equipment,[1]);
});
test("battle medicine penalty and five-second life water, suppressed by berserk",()=>{
  const stats={maxHp:1000,ext:{renewalLoadout:{damageRates:{},affinityRates:{damageClass:{}}}}};
  const g={capsuleBuffs:{power:true,life:true},hp:100,stats,time:5};
  capsuleApplyBuffs(g,stats);
  assert.equal(stats.maxHp,970);
  assert.equal(stats.ext.renewalLoadout.damageRates.matkRate,5);
  assert.equal(stats.ext.renewalLoadout.affinityRates.damageClass.all,5);
  capsuleLifeTick(g);capsuleLifeTick(g);assert.equal(g.hp,148);
  stats.ext.renewalBerserk=true;g.time=10;capsuleLifeTick(g);assert.equal(g.hp,148);
});
const fx=(...ids)=>capsuleGearEffects({stats:{str:120,luk:120},level:200},
  ids.map(id=>({inst:{itemId:id,refine:12}})),{});
test("slot, set, refinement and trait thresholds",()=>{
  for(const {id} of baseGear)assert.doesNotMatch(JSON.stringify(fx(id)),/null/);
  assert.equal(capsuleSlotAllowed({id:491101},"acc1"),false);
  assert.equal(fx(28502,2202).rates.criticalDamage,30);
  assert.equal(fx(28502,19181).rates.criticalDamage,undefined);
  assert.equal(fx(32243,420087,19393).extra.fixed,400);
  assert.equal(fx(400710).rates.meleeDamage,28);
  assert.equal(fx(450355).extra.matk,200);
  assert.equal(fx(450356).extra.atk,200);
});

test("number balls accumulate without pity or consumption",()=>{
  let w=wallet;
  for(const [key,roll] of [["clear",.45],["dawn",.451],["master",.452]]){
    w=capsuleDraw(w,400401,10,create,()=>roll).wallet;
    assert.equal(w.capsuleState.bag[key],10);
    assert.throws(()=>capsuleToggle(w,key));
  }
  assert.equal(w.capsuleState.misses,30);
  assert.deepEqual(capsuleConsume(w).wallet.capsuleState.bag,{clear:10,dawn:10,master:10});
});

test("refined procs refresh, expire and never reapply on secondary hits",()=>{
  const c=fx(470187,480149);
  assert.equal(c.affinity.damageClass.boss,12);
  assert.equal(c.extra.cooldowns.SR_LIONSHOWL,-8000);
  const {extra}=capsuleGearEffects({},[{inst:{itemId:470187,refine:13}}],{});
  let refresh=0;
  const g={time:4,stats:{ext:{renewalLoadout:{capsuleProcs:extra.procs}}},recomputeStats(){refresh++}};
  const hit={survivorAttackKind:"weapon"};
  capsuleOnHit(g,{...hit,survivorSecondary:true},10,()=>0);
  capsuleOnHit(g,hit,10,()=>.03);
  assert.equal(refresh,0);
  capsuleOnHit(g,hit,10,()=>.02);
  assert.equal(g.capsuleUntil.beast,14);
  g.time=8;capsuleOnHit(g,hit,10,()=>0);
  assert.equal(g.capsuleUntil.beast,18);
  g.time=18;capsuleExpire(g);
  assert.equal(refresh,3);
  assert.equal(g.capsuleUntil.beast,undefined);
});
test("shadow spell level and cloak refinement are separate conditions",()=>{
  const worn=[{inst:{itemId:480175,refine:13}}];
  const a=capsuleGearEffects({capsuleShadow:9},worn,{});
  const b=capsuleGearEffects({capsuleShadow:10},worn,{});
  assert.equal(a.extra.autoStorm,true);
  assert.equal(b.extra.matk-a.extra.matk,150);
  assert.equal(b.extra.pen.mdefClass.all,15);
});
