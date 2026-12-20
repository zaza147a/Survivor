import assert from "node:assert/strict";
import {mvpFieldPulses,RenewalMvpScheduler,mvpFirePillarDamage,mvpWeatherSpell,mvpDirectWeaponSkill,mvpBoltSkill,mvpAttackRatio} from "./survivor-renewal-mvp-scheduler.mjs";
import {readFileSync} from "node:fs";
const catalog=JSON.parse(readFileSync(new URL("./survivor-renewal-mvp-skills.json",import.meta.url),"utf8"));
const all=new Set(["NPC_EARTHQUAKE","MG_FIREBOLT","WZ_METEOR","WZ_FIREPILLAR","NPC_SUMMONSLAVE"]);
const ctx={blocked:false,hasTarget:true,state:"attack",hpRate:.79,inRange:()=>true};
const zero=()=>0;
for(const [duration,interval,count] of [[60000,500,10],[16000,500,10],[12900,1000,5],[9900,1000,5],[6900,1000,5],[3200,500,7]]){
  assert.equal(mvpFieldPulses(duration,interval),count);
}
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
    const context = {...ctx, state: row.state, hpRate: 0, playerAttacked:true, reactive: () => true};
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
        assert.equal(noEvent.choose(0, {...context, playerAttacked:false, reactive: () => false}, zero), null);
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
  ["MG_THUNDERSTORM",9,false,100],["SM_MAGNUM",7,false,240],["SM_MAGNUM",9,false,280],["MG_FIREBALL",5,false,240],["MG_FIREBALL",9,false,320],["MG_FIREBALL",10,false,340],["MG_FIREBALL",10,true,255],
  ["MC_MAMMONITE",10,false,600],["MC_MAMMONITE",22,false,1200],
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

import {fixedMvpAttack,fixedMvpEarthquake} from "./survivor-renewal-mvp-scheduler.mjs";
assert.deepEqual(fixedMvpEarthquake(10),{rate:1800,radius:416,hits:3,interval:.3});
for(const lv of [1,2,10]){
 const attack=fixedMvpAttack("NPC_COMBOATTACK",lv);
 assert.ok(attack.splitTotal);
 assert.equal(attack.rate,100+25*lv);
 assert.equal(attack.hits,lv+1);
}
for(const lv of [2,5]){
 const attack=fixedMvpAttack("LK_SPIRALPIERCE",lv);
 assert.equal(attack.rate,150+50*lv);
 assert.equal(attack.hits,5);
}
let soloRows=0;
for(const row of Object.values(catalog.monsters).flat()){
 if(row.condition!=="attackpcge"||row.policy.startsWith("disabled"))continue;
 const scheduler=new RenewalMvpScheduler([row],new Set([row.key]));
 assert.equal(scheduler.choose(0,ctx,zero),null);
 const engaged={...ctx,playerAttacked:true,warningSeconds:3};
 assert.equal(scheduler.choose(1,engaged,()=>row.rate/10000),null);
 assert.equal(scheduler.choose(2,engaged,zero),row);
 assert.equal(scheduler.ready.get(row.key),2+row.delayMs/1000);
 soloRows++;
}
assert.equal(soloRows,11);

import {mvpBands,mvpLevelRatio} from "./survivor-renewal-mvp-scheduler.mjs";
for(const key of ["LK_SPIRALPIERCE","ASC_METEORASSAULT","ASC_BREAKER"]){
  assert.equal(mvpLevelRatio(key,401,99),401);
  assert.equal(mvpLevelRatio(key,401,100),401);
  assert.equal(mvpLevelRatio(key,401,176),705);
}
assert.equal(mvpLevelRatio("AS_SONICBLOW",1200,176),1200);
for(const key of ["NPC_GRANDDARKNESS","CR_GRANDCROSS"]){
  let cells=0;
  for(let x=-5;x<=5;x++)for(let y=-5;y<=5;y++){
    const hits=mvpBands(key).filter(([dy,w,h])=>Math.abs(x)<w/2&&Math.abs(y-dy)<h/2).length;
    assert.ok(hits<=1);
    cells+=hits;
  }
  assert.equal(cells,29);
}
for(const [dx,dy,count] of [[1,0,3],[0,1,3],[1,1,5],[1,-1,5],[-1,1,5],[-1,-1,5]]){
 const bands=mvpBands("MG_FIREWALL",0,dx,dy);
 assert.equal(bands.reduce((sum,[,w,h])=>sum+w*h,0),count);
}
assert.equal(fixedMvpAttack("WZ_WATERBALL",10).hits,81);
assert.equal(JSON.parse(readFileSync(new URL("./survivor-mvp-extra.json",import.meta.url))).profiles.WZ_JUPITEL[28].hits,30);
import {mvpHitBonus} from "./survivor-renewal-mvp-scheduler.mjs";
assert.equal(mvpHitBonus("SM_MAGNUM",7),70);
assert.equal(fixedMvpAttack("SM_MAGNUM",7).radius,64);
assert.equal(mvpHitBonus("NPC_ICEBREATH2",5),100);
assert.equal(mvpHitBonus("NPC_STUNATTACK",5),20);
assert.equal(mvpLevelRatio("LK_SPIRALPIERCE",250,141),352);
const extra=JSON.parse(readFileSync(new URL("./survivor-mvp-extra.json",import.meta.url)));
assert.ok(extra.statusOnly.includes("NPC_DRAGONFEAR"));
for(const key of extra.statusOnly)assert.ok(!extra.profiles[key]);
for(const [key,ranks] of Object.entries(extra.profiles))for(const p of Object.values(ranks)){
  assert.equal(p.status,undefined);
  if(!p.length)continue;
  for(const dx of [-1,0,1])for(const dy of [-1,0,1]){
    if(!dx&&!dy)continue;
    const bands=mvpBands(key,p.area,dx,dy,p.length,(x,y)=>x!==2);
    for(let x=-20;x<=20;x++)for(let y=-20;y<=20;y++){
      const count=bands.filter(([cy,w,h,cx])=>Math.abs(y-cy)<h/2&&Math.abs(x-cx)<w/2).length;
      const u=dx*x+dy*y,v=Math.abs(dy*x-dx*y),factor=dx*dx+dy*dy;
      assert.equal(count,Number(x!==2&&u>=0&&u<=(p.length-1)*factor&&v<=p.area*factor),key+" "+[dx,dy,x,y]);
    }
  }
}
assert.deepEqual(fixedMvpEarthquake(2),{rate:500,radius:224,hits:3,interval:.3});
assert.deepEqual(fixedMvpEarthquake(5),{rate:1000,radius:416,hits:3,interval:.3});
for(const lv of [0,11,2.5])assert.equal(fixedMvpEarthquake(lv),null);
assert.deepEqual(mvpBands("NPC_EVILLAND",5),[[0,13,13]]);
assert.deepEqual(mvpBands("NPC_HELLJUDGEMENT",14),[[0,29,29]]);
assert.equal(mvpBands("MG_FIREBOLT",0),null);
assert.equal(fixedMvpAttack("MG_THUNDERSTORM",9).radius,64);
assert.equal(fixedMvpAttack("MG_FIREBALL",43).radius,96);

// Exercise the actual cast, not just the coefficient table.
{
 const cast=new Function("survivorOriginalMonster","mvpLevelRatio","mvpBands","mvpFieldPulses",
   readFileSync(new URL("./survivor-mvp-extra.js",import.meta.url),"utf8")+";return survivorMvpExtra")(
   ()=>({Level:189}),mvpLevelRatio,mvpBands,mvpFieldPulses);
 for(const key of ["NPC_CLOUD_KILL","NPC_EVILLAND","NPC_PSYCHIC_WAVE"]){
   for(const [level,p] of Object.entries(extra.profiles[key])){
     const queue=[],player={x:0,y:0};
     cast({player,stats:{}},player,{key,level:Number(level),extra:p},player,null,()=>{},()=>{},()=>true,3000,t=>queue.push(t));
     const step=key==="NPC_EVILLAND"?1:.5;
     assert.equal(queue.length+1,Math.ceil(Math.min(5,p.duration/1000)/step));
     assert.ok(queue.every(t=>t<5));
   }
 }
 const key="NPC_IGNITIONBREAK",level=5;
 const row={key,level,extra:extra.profiles[key][level]};
 for(const [cells,mult] of [[0,30],[1,30],[2,27.5],[3,27.5],[4,25],[5,25]]){
   const player={x:cells*32,y:0},hits=[];
   cast({player,stats:{}},{x:0,y:0},row,player,null,(x,y,r,ms,fx,go,end,box)=>{
     assert.equal(ms,3000);
     assert.deepEqual(box,[0,11,11]);
     go();
   },(ratio,element,kind)=>hits.push([ratio,element,kind]),()=>true,3000);
   assert.deepEqual(hits,[[mult,"fire","weapon"]]);
 }
}

for(const templateMob of [undefined,20891]){
  const row={...dup,templateMob,state:"attack",condition:"always",rate:10000,delayMs:1000};
  const s=new RenewalMvpScheduler([row],new Set([row.key]));
  const contact={...ctx,warningSeconds:3};
  assert.ok(s.choose(0,contact,zero));
  assert.equal(s.choose(2.99,contact,zero),null);
  if(templateMob)assert.equal(s.choose(7.999,contact,zero),null);
  assert.equal(s.choose(5.999,contact,zero),null);
  assert.ok(s.choose(templateMob?8:6,contact,zero));
}

{
  const beetle=new RenewalMvpScheduler(catalog.monsters[1086],new Set(["MC_MAMMONITE","SM_MAGNUM"]));
  const contact={...ctx,warningSeconds:3};
  const first=beetle.choose(0,contact,zero);
  assert.equal(beetle.ready.get(first.key),5);
  assert.equal(beetle.choose(3.2,contact,zero),null);
  assert.equal(beetle.choose(5.999,contact,zero),null);
  const other=beetle.choose(6,{...contact,inRange:r=>r.key!==first.key},zero);
  assert.notEqual(other.key,first.key);
  assert.equal(beetle.next,12);
  assert.equal(beetle.choose(12,{...contact,warningSeconds:6},zero).key,first.key);
  assert.equal(beetle.next,21);
}
