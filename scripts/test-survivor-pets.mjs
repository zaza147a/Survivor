import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {capsuleTable} from "./survivor-capsule.mjs";
import book from "./survivor-pets.json" with {type:"json"};
import {petApply,petCost,petDraw,petFirst,petIds,petRecipes,petRoster,petSidePool,petUnlock} from "./survivor-pets.mjs";

const wallet=(essence=0)=>({mvpCapsules:200,capsuleState:{target:42,misses:149,pet:{essence}}});
const loyal={intimacy:910};
test("Pet book has real sheets with idle and walk, no orphan recipes",()=>{
  assert.equal(petIds.length,132);
  assert.equal(petFirst.length,82);
  assert.equal(petRecipes.length,50);
  for(const id of petIds){
    const {sprite,stages}=book[id];
    const base=new URL("../client/assets/sprites/",import.meta.url);
    const sheet=JSON.parse(readFileSync(new URL(sprite+".json",base)));
    const png=readFileSync(new URL(sheet.image,base));
    assert.equal(png.readUInt32BE(0),0x89504e47);
    for(const action of ["idle","walk"]){
      const {dirs,delay}=sheet.actions[action];
      assert.ok(delay>0&&dirs.length===8,id);
      for(const seq of dirs)assert.ok(seq.length&&seq.every(n=>sheet.frames[n]),id);
    }
    assert.equal(stages.length,4);
    for(const {fx} of stages)assert.ok(Object.values(fx).every(Number.isFinite));
    const chain=new Set();
    for(let key=id;key;key=book[key].parent){
      assert.ok(book[key]&&!chain.has(key),key);
      chain.add(key);
    }
  }
});
test("Every evolution consumes only essence once and retains the parent",()=>{
  for(const id of petRecipes){
    const parent=book[id].parent;
    const cost=book[id].mvp?20:book[parent].parent?10:5;
    assert.equal(petCost(id),cost);
    const owned=parent?{[parent]:loyal}:{};
    const w=wallet(cost);
    if(parent)assert.throws(()=>petUnlock(w,{[parent]:{intimacy:909}},id));
    assert.throws(()=>petUnlock(wallet(cost-1),owned,id));
    const next=petUnlock(w,owned,id);
    assert.equal(next.capsuleState.pet.essence,0);
    assert.equal(w.capsuleState.pet.essence,cost);
    const reloaded=petRoster(owned,JSON.parse(JSON.stringify(next)));
    assert.equal(reloaded[id].intimacy,250);
    if(parent)assert.equal(reloaded[parent],loyal);
    next.capsuleState.pet.essence=100;
    assert.throws(()=>petUnlock(next,owned,id));
    assert.equal(next.capsuleState.pet.essence,100);
  }
});
test("Pet capsule odds, guarantee isolation, egg reserve and collection rollover",()=>{
  const w=wallet();
  const draw=r=>petDraw(w,{},1,capsuleTable,()=>r);
  for(const r of [0,.009999])assert.ok(draw(r).results[0].egg);
  for(const r of [.01,.109999])assert.equal(draw(r).next.capsuleState.pet.essence,1);
  assert.equal(draw(.11).results[0].side,"clear");
  assert.equal(draw(.111).results[0].side,"dawn");
  assert.notEqual(draw(.112).results[0].side,"dawn");
  const pool=petSidePool(capsuleTable);
  assert.ok(Math.abs(pool.reduce((a,[,v])=>a+v,0)-.89)<1e-12);
  assert.ok(!pool.some(([k])=>["頭獎","1001256"].includes(k)));
  const {next}=petDraw(w,{poring:loyal},150,capsuleTable,()=>0);
  assert.equal(next.capsuleState.misses,149);
  assert.equal(next.capsuleState.target,42);
  assert.equal(next.mvpCapsules,50);
  assert.equal(Object.keys(next.capsuleState.pet.eggs).length,81);
  assert.equal(next.capsuleState.pet.essence,69);
  assert.deepEqual(w,wallet());
  const hatched=petUnlock(next,{poring:loyal},"drops");
  assert.equal(hatched.capsuleState.pet.eggs.drops,undefined);
  assert.throws(()=>petUnlock(hatched,{},"drops"));
  assert.equal(petDraw(hatched,{poring:loyal},1,capsuleTable,()=>0).next.capsuleState.pet.essence,70);
  assert.throws(()=>petDraw(w,{},1,capsuleTable,()=>NaN));
});
test("Legacy intimacy takes precedence, only current tier applies",()=>{
  const old={poring:{intimacy:900,acc:true}};
  assert.equal(petRoster(old,{capsuleState:{pet:{born:{poring:1}}}}).poring.intimacy,900);
  const apply=(id,n)=>{
    const fx={affinity:{}};
    petApply(id,n,fx,{resist:{}});
    return fx;
  };
  assert.deepEqual(apply("poring",749),{affinity:{}});
  assert.equal(apply("poring",750).stats.luk,2);
  assert.equal(apply("tw_pet_97",909).extra.atk,5);
  assert.equal(apply("tw_pet_97",910).extra.atk,9);
  assert.equal(apply("kiel_",910).flat.aspdRate,7);
  assert.equal(apply("moonlight",910).flat.hit,6);
});
