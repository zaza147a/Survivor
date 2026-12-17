import assert from "node:assert/strict";
import {RenewalMvpScheduler,mvpFirePillarDamage,mvpWeatherSpell,mvpDirectWeaponSkill,mvpBoltSkill,mvpAttackRatio} from "./survivor-renewal-mvp-scheduler.mjs";
import {readFileSync} from "node:fs";
const catalog=JSON.parse(readFileSync(new URL("./survivor-renewal-mvp-skills.json",import.meta.url),"utf8"));
const all=new Set(["NPC_EARTHQUAKE","MG_FIREBOLT","WZ_METEOR","WZ_FIREPILLAR","NPC_SUMMONSLAVE"]);
const ctx={blocked:false,hasTarget:true,state:"attack",hpRate:.79,inRange:()=>true};
const zero=()=>0;
const orc=new RenewalMvpScheduler(catalog.monsters["1190"],new Set(["NPC_EARTHQUAKE"]));
assert.equal(orc.choose(0,{...ctx,hpRate:.8},zero),null);
assert.equal(orc.choose(1,ctx,zero).key,"NPC_EARTHQUAKE");
assert.equal(orc.choose(3.2,ctx,zero),null);
assert.equal(orc.choose(31,ctx,zero).key,"NPC_EARTHQUAKE");
const disabled=new RenewalMvpScheduler(catalog.monsters["1190"],new Set(["NPC_SUMMONSLAVE"]));
assert.equal(disabled.choose(0,ctx,zero),null);
const amon=new RenewalMvpScheduler(catalog.monsters["1511"],new Set(["WZ_METEOR"]));
assert.equal(amon.choose(0,{...ctx,state:"idle"},zero).key,"WZ_METEOR");
const reactive=new RenewalMvpScheduler(catalog.monsters["1511"].filter(r=>r.condition==="skillused"),all);
assert.equal(reactive.choose(0,{...ctx,state:"idle"},zero),null);
assert.equal(reactive.choose(1,{...ctx,state:"idle",reactive:()=>true},zero).key,"WZ_METEOR");
const dup={key:"test",state:"attack",policy:"pending-original-effect",condition:"always",rate:5000,delayMs:5000,castMs:0};
let rolls=0;
const d=new RenewalMvpScheduler([dup,dup],new Set(["test"]));
assert.equal(d.choose(0,ctx,()=>{rolls++;return .9}),null);
assert.equal(rolls,1);
assert.equal(d.choose(1,{...ctx,blocked:true},zero),null);
assert.equal(d.choose(1,{...ctx,inRange:()=>false},zero),null);
assert.equal(d.choose(2,{...ctx,hasTarget:false},zero),null);
console.log("MVP scheduler assertions passed");

const groundRows=catalog.monsters["1511"].filter(row=>row.condition==="groundattacked");
const storm=new RenewalMvpScheduler(groundRows,new Set(["WZ_STORMGUST"]));
const idle={...ctx,state:"idle"};
assert.equal(storm.choose(0,idle,zero),null);
assert.equal(storm.choose(1,{...idle,reactive:row=>row.condition==="casttargeted"},zero),null);
assert.equal(storm.choose(2,{...idle,reactive:row=>row.condition==="groundattacked"},zero).key,"WZ_STORMGUST");
const blessing=new RenewalMvpScheduler(catalog.monsters["1511"],new Set(["NPC_DARKBLESSING"]));
assert.equal(blessing.choose(0,ctx,zero),null);

assert.equal(mvpFirePillarDamage(501,1),390);
assert.equal(mvpFirePillarDamage(501,5),1191);
assert.equal(mvpFirePillarDamage(1000,10),3840);
const generator=readFileSync(new URL("./prepare-solo-site.py",import.meta.url),"utf8");
assert.match(generator,/strike\(1,"fire","magic",\{hits:level\+2,area:true,ignoreMdef:true,damageForRoll:matk=>mvpFirePillarDamage\(matk,level\)\}\)/);

assert.deepEqual(mvpWeatherSpell("WZ_METEOR",11),{pulses:7,interval:1,hits:15,spread:14,rate:125});
assert.deepEqual(mvpWeatherSpell("WZ_METEOR",10),{pulses:7,interval:1,hits:7,spread:3,rate:125});
assert.deepEqual(mvpWeatherSpell("WZ_STORMGUST",10),{pulses:10,interval:.45,hits:1,rate:570});
assert.equal(mvpWeatherSpell("WZ_STORMGUST",5).rate,320);

assert.deepEqual(mvpDirectWeaponSkill("NPC_GROUNDATTACK",5),{range:7,rate:500,element:"earth"});
assert.deepEqual(mvpDirectWeaponSkill("CR_SHIELDCHARGE",5),{range:3,rate:200,element:"neutral"});
assert.equal(mvpDirectWeaponSkill("NPC_BLOODDRAIN",1).rate,100);
assert.equal(mvpDirectWeaponSkill("WZ_METEOR",11),null);


// Batch-check every source MVP, including those still on the legacy brain.
// These assertions exercise policy and scheduling, not damage or visual parity.
for (const [id, rows] of Object.entries(catalog.monsters)) {
  const keys = new Set(rows.map(row => row.key));
  const scheduler = new RenewalMvpScheduler(rows, keys);
  assert.deepEqual(scheduler.rows, rows.filter(row => !row.policy.startsWith("disabled")), id + ": disabled rows excluded");
  for (const row of rows) {
    const isolated = new RenewalMvpScheduler([row], keys);
    const context = {...ctx, state: row.state, hpRate: 0, reactive: () => true};
    const selected = isolated.choose(0, context, zero);
    if (row.policy.startsWith("disabled")) {
      assert.equal(selected, null, id + ": " + row.key + " disabled");
      continue;
    }
    if (row.rate > 0 && (row.condition !== "myhpltmaxrate" || Number(row.conditionValue) > 0)) {
      assert.equal(selected, row, id + ": " + row.key + " eligible");
      const blocked = new RenewalMvpScheduler([row], keys);
      assert.equal(blocked.choose(0, {...context, blocked: true}, zero), null);
      const outOfRange = new RenewalMvpScheduler([row], keys);
      assert.equal(outOfRange.choose(0, {...context, inRange: () => false}, zero), null);
      if (!["always", "myhpltmaxrate"].includes(row.condition)) {
        const noEvent = new RenewalMvpScheduler([row], keys);
        assert.equal(noEvent.choose(0, {...context, reactive: () => false}, zero), null);
      }
    }
  }
}
console.log("All source MVP scheduling policies checked");

for (const [key,element] of [["MG_FIREBOLT","fire"],["MG_COLDBOLT","water"],["MG_LIGHTNINGBOLT","wind"]]) {
  for (const level of [1,5,10,20]) assert.deepEqual(mvpBoltSkill(key,level),{range:9,rate:100,hits:level,element});
  for (const level of [0,-1,1.5,NaN]) assert.equal(mvpBoltSkill(key,level),null);
}
assert.equal(mvpBoltSkill("WZ_METEOR",10),null);
assert.match(generator,/const bolt=mvpBoltSkill\(key,level\)/);

// Both elemental monster weapon attacks use the same level-scaled ratio.
for (const [key,element] of [["NPC_GROUNDATTACK","earth"],["NPC_WATERATTACK","water"]]) {
  for (let level=1;level<=10;level++) assert.deepEqual(mvpDirectWeaponSkill(key,level),{range:7,rate:100*level,element});
}

const ratioFixtures=[
  ["MG_THUNDERSTORM",9,false,100],["SM_MAGNUM",7,false,240],["MG_FIREBALL",5,false,240],["MG_FIREBALL",9,false,320],
  ["MC_MAMMONITE",22,false,1200],
  ["SM_BASH",10,false,400],
  ["SM_MAGNUM",25,false,600],
  ["SM_MAGNUM",25,true,350],
  ["MG_FIREBALL",43,false,1000],
  ["MG_FIREBALL",43,true,750],
  ["MG_THUNDERSTORM",20,false,100],
  ["MG_FROSTDIVER",40,false,500],
];
for (const [key,level,outer,expected] of ratioFixtures)
  assert.equal(mvpAttackRatio(key,level,{outer}),expected,key);
// Verify actual fixed monster ranks, rather than hypothetical player ranks.
const expectedByKey = new Map(ratioFixtures.filter(row=>!row[2]).map(([key,level,,rate])=>[key+":"+level,{level,rate}]));
const coveredKeys = new Set();
for (const rows of Object.values(catalog.monsters)) {
  for (const row of rows) {
    if (row.policy.startsWith("disabled") || !ratioFixtures.some(([key])=>key===row.key)) continue;
    const expected=expectedByKey.get(row.key+":"+row.level);
    assert.equal(row.level,expected.level,row.key+" fixed monster level");
    assert.equal(mvpAttackRatio(row.key,row.level),expected.rate,row.key+" fixed ratio");
    coveredKeys.add(row.key+":"+row.level);
  }
}
assert.equal(coveredKeys.size,expectedByKey.size);

assert.equal(mvpAttackRatio("UNKNOWN",1),null);
assert.equal(mvpAttackRatio("SM_BASH",0),null);
assert.equal(mvpAttackRatio("SM_BASH",1.5),null);
