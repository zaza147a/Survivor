import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {capsuleTable} from "./survivor-capsule.mjs";
import book from "./survivor-pets.json" with {type:"json"};
import {petOfflineCredit,petStrike,petHurt,petResists,petApply,petCost,petDraw,petFirst,petIds,petRecipes,petRoster,petSidePool,petUnlock} from "./survivor-pets.mjs";

const wallet=(essence=0)=>({mvpCapsules:200,capsuleState:{target:42,misses:149,pet:{essence}}});
const loyal={intimacy:910};
test("Offline intimacy uses completed run time and never rolls back online progress",()=>{
  const w=wallet(),old={poring:{intimacy:890}};
  assert.equal(petOfflineCredit(w,"unknown",old,10,1,5,1000),undefined);
  assert.equal(petOfflineCredit(w,"poring",old,10,0,5,1000),undefined);
  assert.equal(petOfflineCredit(w,"poring",old,4.99,20,5,1000).gain,0);
  assert.deepEqual(petOfflineCredit(w,"poring",old,14.9,10,5,1000),{id:"poring",gain:20,after:910});
  assert.equal(old.poring.intimacy,890);
  const load=()=>petRoster(old,JSON.parse(JSON.stringify(w)));
  assert.equal(load().poring.intimacy,910);
  assert.equal(load().poring.intimacy,910);
  old.poring.intimacy=950;
  assert.equal(load().poring.intimacy,950);
  assert.equal(petOfflineCredit(w,"poring",load(),60,20,5,1000).gain,50);
  assert.equal(load().poring.intimacy,1000);
  assert.equal(petOfflineCredit(w,"poring",load(),60,1,5,1000).gain,0);
  assert.deepEqual(petRoster({},w),{});
});
test("Pet book has real sheets with idle and walk, no orphan recipes",()=>{
  assert.equal(petIds.length,134);
  assert.equal(petFirst.length,82);
  assert.equal(petRecipes.length,52);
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
test("Pet capsule odds, 100 draw guarantee, independent progress and early stop",()=>{
  const w=wallet();
  const draw=r=>petDraw(w,{},"poring",1,capsuleTable,()=>r);
  for(const r of [0,.009999])assert.deepEqual(draw(r).results,[{egg:"poring",pity:false}]);
  for(const r of [.01,.109999])assert.equal(draw(r).next.capsuleState.pet.essence,1);
  assert.equal(draw(.11).results[0].side,"clear");
  assert.equal(draw(.111).results[0].side,"dawn");
  assert.notEqual(draw(.112).results[0].side,"dawn");
  const pool=petSidePool(capsuleTable);
  assert.ok(Math.abs(pool.reduce((a,[,v])=>a+v,0)-.89)<1e-12);
  assert.ok(!pool.some(([k])=>["頭獎","1001256"].includes(k)));
  let calls=0;
  const {next,results}=petDraw(w,{},"drops",100,capsuleTable,()=>{calls++;return .07});
  assert.equal(calls,99);
  assert.equal(results.length,100);
  assert.deepEqual(results.at(-1),{egg:"drops",pity:true});
  assert.equal(next.capsuleState.pet.essence,99);
  assert.equal(next.capsuleState.pet.misses,0);
  assert.equal(next.capsuleState.misses,149);
  assert.equal(next.capsuleState.target,42);
  assert.equal(next.mvpCapsules,100);
  assert.deepEqual(w,wallet());
  const hatched=petUnlock(next,{poring:loyal},"drops");
  assert.equal(hatched.capsuleState.pet.eggs.drops,undefined);
  assert.throws(()=>petUnlock(hatched,{},"drops"));
  for(const bad of [hatched,next])assert.throws(()=>petDraw(bad,{},"drops",1,capsuleTable));
  for(const bad of ["poring","phreeoni","tw_pet_102",null])assert.throws(()=>petDraw(w,{poring:loyal},bad,1,capsuleTable));
  assert.throws(()=>petDraw(w,{},"drops",1,capsuleTable,()=>NaN));
  let progress=petDraw(w,{},"drops",50,capsuleTable,()=>.5).next;
  assert.equal(progress.capsuleState.pet.target,"drops");
  progress=JSON.parse(JSON.stringify(progress));
  const switched=petDraw(progress,{},"poring",100,capsuleTable,()=>.5);
  assert.equal(switched.results.length,50);
  assert.deepEqual(switched.results.at(-1),{egg:"poring",pity:true});
  const early=petDraw(progress,{},"poring",100,capsuleTable,()=>0);
  assert.equal(early.next.mvpCapsules,149);
  assert.equal(early.next.capsuleState.pet.misses,0);
  progress.capsuleState.pet.misses=100;
  assert.throws(()=>petDraw(progress,{},"poring",1,capsuleTable));
});
test("A complete roster keeps essence at 10% and never spends a guaranteed roll",()=>{
  const owned=Object.fromEntries(petFirst.map(id=>[id,loyal]));
  const w=wallet();
  assert.ok(Math.abs(petSidePool(capsuleTable,true).reduce((a,[,v])=>a+v,0)-.9)<1e-12);
  let i=0;
  const {next}=petDraw(w,owned,null,100,capsuleTable,()=>i++/100);
  assert.equal(next.capsuleState.pet.essence,10);
  assert.equal(next.capsuleState.pet.misses,0);
  assert.equal(Object.values(next.capsuleState.bag).reduce((a,b)=>a+b),90);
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

function petBattle(id,bond=910){
  const fx={affinity:{}};
  petApply(id,bond,fx,{resist:{}});
  return {stats:{ext:{renewalLoadout:{petEffects:fx.pet}}},player:{},hp:1,time:8,ticks:[],
    schedule(n,fn){this.ticks.push([n,fn])},trickleHeal(n){this.hp+=n}};
}
test("Pet tiers retain flat HIT and permanent monster experience",()=>{
  assert.deepEqual(book.phreeoni.stages[3].fx,{"extra.perfectHit":15,"flat.hit":18});
  assert.equal(book.willow.stages[3].fx["stats.int"],3);
  assert.equal(book.hornet.stages[3].fx["magicAttackElement.wind"],2);
  assert.deepEqual(book.tw_pet_76.stages.map(x=>x.fx["pet.exp"]),[5,5,5,5]);
  assert.deepEqual(book.tw_pet_107.stages.map(x=>x.fx["pet.exp"]??0),[0,0,0,1]);
  assert.equal(book.dark_lord.stages[3].fx["pet.speed"],25);
  assert.equal(Object.values(book).filter(p=>p.stages.some(s=>Object.keys(s.fx).length)).length,119);
});
test("Physical recovery excludes misses, magic, reflected and secondary hits, refreshes five ticks",()=>{
  const g=petBattle("moonlight"),h={survivorAttackKind:"weapon"};
  for(const patch of [{survivorRightLanded:false},{survivorSecondary:true},{final:true},{survivorAttackKind:"magic"},{survivorEquipmentProc:true}])
    petStrike(g,{...h,...patch},100,()=>0);
  petStrike(g,h,100,()=>.03);
  assert.equal(g.ticks.length,0);
  for(let i=0;i<2;i++)petStrike(g,h,100,()=>.029);
  assert.deepEqual(g.ticks.slice(5).map(([n])=>n),[1,2,3,4,5]);
  g.ticks.forEach(([,fn])=>fn());
  assert.equal(g.hp,2501);
  const d=petBattle("succubus");
  for(const r of [.03,.029])petStrike(d,h,1000,()=>r);
  assert.equal(d.hp,51);
});
test("Marionette resistance adds to neutral only, expires without altering gear or reviving",()=>{
  for(const [bond,seconds] of [[909,3],[910,5]]){
    const g=petBattle("marionette",bond),rates={resistElement:{neutral:7,water:5}};
    petHurt(g,5,false,()=>.1);
    assert.equal(g.hp,1);
    petHurt(g,5,false,()=>.099);
    assert.equal(g.hp,101);
    assert.deepEqual(petResists(g,rates).resistElement,{neutral:27,water:5});
    g.time+=seconds;
    assert.equal(petResists(g,rates).resistElement.neutral,7);
    g.hp=0;
    petHurt(g,5,true,()=>0);
    assert.equal(g.hp,0);
  }
});

test("Old wallet without pet pity preserves eggs, receipts, legacy bond and other pool progress",()=>{
  const old={poring:{intimacy:980,acc:true},npc_princess:{intimacy:770},dark_snake_lord:{intimacy:432}};
  const w=wallet(17);
  Object.assign(w.capsuleState.pet,{eggs:{drops:1},born:{poring:33,lunatic:777}});
  const owned=petRoster(old,w);
  for(const target of ["poring","drops","lunatic"])assert.throws(()=>petDraw(w,owned,target,1,capsuleTable));
  const {next}=petDraw(w,owned,"tw_pet_23",1,capsuleTable,()=>.8);
  assert.deepEqual(next.capsuleState.pet,{...w.capsuleState.pet,misses:1,target:"tw_pet_23"});
  const restored=JSON.parse(JSON.stringify(next));
  assert.deepEqual(petRoster(old,restored),{...old,lunatic:{intimacy:250,at:777}});
  const hatched=petUnlock(restored,owned,"drops",123);
  assert.equal(hatched.capsuleState.pet.born.drops,123);
  assert.equal(hatched.capsuleState.pet.misses,1);
  assert.equal(hatched.capsuleState.misses,149);
  assert.equal(hatched.capsuleState.pet.essence,17);
  assert.deepEqual(petRoster(old,hatched).poring,old.poring);
  const original={mvpCapsules:1,capsuleState:{misses:70}};
  const fresh=petDraw(original,old,"drops",1,capsuleTable,()=>.75).next;
  assert.equal(fresh.capsuleState.pet.misses,1);
  assert.equal(fresh.capsuleState.misses,70);
  assert.deepEqual(petRoster(old,fresh),old);
});

test("Marionette evolution gates and Taiwan intimacy bonuses",()=>{
  let w=wallet(15);
  assert.throws(()=>petUnlock(w,{marionette:{intimacy:909}},"xm_marionette"));
  w=petUnlock(w,{marionette:loyal},"xm_marionette");
  assert.equal(w.capsuleState.pet.essence,10);
  assert.throws(()=>petUnlock(w,{marionette:loyal},"xm_celine_kimi"));
  w=petUnlock(w,{xm_marionette:loyal},"xm_celine_kimi");
  assert.equal(w.capsuleState.pet.essence,0);
  for(const [bond,tier] of [[0,0],[100,0],[250,1],[750,2],[910,3]]){
    const doll={affinity:{}},kimi={affinity:{}};
    petApply("xm_marionette",bond,doll,{});
    petApply("xm_celine_kimi",bond,kimi,{});
    assert.equal(doll.extra.cast,Math.min(3,tier+1));
    assert.equal(doll.affinity.resistElement?.neutral??0,Math.max(0,tier-1));
    assert.equal(kimi.affinity.damageElement.all,2+tier);
    assert.equal(kimi.affinity.magicDamageElement.all,2+tier);
    assert.equal(kimi.extra?.cast??0,tier);
    assert.equal(kimi.extra?.delay??0,Math.max(0,tier-1));
  }
});
