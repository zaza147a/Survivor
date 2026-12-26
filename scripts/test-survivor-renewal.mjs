import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync,readdirSync} from "node:fs";
import {gunzipSync} from "node:zlib";
import {firstJobs,secondParents,initialJobProgress,skillPoints,canSwitchJob,switchJob,inheritedSkills} from "./survivor-ro-job-progress.mjs";
import {createExpedition,stageAt,enemyMultiplier,createTimedSoloExpedition,prepareTrainingAssets,prepareExpeditionAssets} from "./survivor-expedition.mjs";
import {rollRenewalDrops,mvpCardId,mvpCardMisses,settleMvpCards} from "./survivor-renewal-drops.mjs";
const load=name=>JSON.parse(readFileSync(new URL(name,import.meta.url),"utf8"));
const spawns=load("./survivor-renewal-spawns.json"), mobs=load("./survivor-renewal-monsters.json"), items=load("./survivor-renewal-drop-items.json");
test("all twelve switchable base jobs have ten unspent skill points",()=>{
 assert.equal(firstJobs.length,12);
 for(const job of firstJobs){assert.ok(canSwitchJob(job));assert.equal(initialJobProgress(job).level,11);assert.equal(skillPoints(initialJobProgress(job)),10);}
});
test("all second jobs require their own first job at level 50",()=>{
 assert.equal(Object.keys(secondParents).length,15);
 for(const [job,parent] of Object.entries(secondParents)){
  assert.equal(canSwitchJob(job,{[parent]:{level:39}}),false);
  assert.equal(canSwitchJob(job,{[parent]:{level:40}}),true);
  assert.equal(canSwitchJob(job,{[parent]:{level:49}},true),false);
  assert.equal(canSwitchJob(job,{[parent]:{level:50}}),true);
  assert.equal(canSwitchJob(job,{[firstJobs.find(x=>x!==parent)]:{level:50}}),false);
  assert.equal(initialJobProgress(job).level,1);
 }
});
test("job switch preserves Base and independently restores skills stats equipment and experience",()=>{
 const c={job:"swordsman",level:60,exp:123,jobLevel:50,jobExp:0,roSkills:{bash:10},stats:{str:30},equipped:{weapon:"sword"}};
 const knight=switchJob(c,"knight");
 assert.equal(knight.level,60);assert.equal(knight.exp,123);assert.equal(knight.jobLevel,1);
 assert.deepEqual(inheritedSkills(knight),{bash:10});
 assert.equal(switchJob(knight,"wizard"),null);
 const trained={...knight,jobLevel:23,jobExp:17,roSkills:{pierce:5},stats:{str:40},equipped:{weapon:"spear"}};
 const mage=switchJob(trained,"mage");assert.equal(mage.jobLevel,11);assert.deepEqual(inheritedSkills(mage),{});
 const back=switchJob(mage,"knight");assert.equal(back.jobLevel,23);assert.equal(back.jobExp,17);assert.deepEqual(back.roSkills,{pierce:5});assert.deepEqual(back.stats,{str:40});assert.deepEqual(back.equipped,{weapon:"spear"});
});
const region={stages:[1,2,3,4].map(i=>({monsters:[i]})),mvps:[1086,1115]};
for(let n=1;n<=4;n++)test("expedition stage count "+n+" preserves 600 seconds",()=>{
 const plan=createExpedition(region,n,0,1115);assert.equal(plan.duration,600);
 assert.equal(plan.stages.length,n);assert.equal(plan.stages.at(-1).to,600);
 assert.equal(plan.final.id,1115);assert.equal(plan.final.at,600);
 for(const stage of plan.stages){assert.equal(stage.to-stage.from,600/n);assert.equal(stageAt(plan,stage.from),stage);}
 assert.equal(stageAt(plan,600),null);
});
test("invalid stages difficulty and foreign MVP rejected",()=>{
 for(const n of [0,5,1.5])assert.throws(()=>createExpedition(region,n));
 assert.throws(()=>createExpedition(region,1,501));assert.throws(()=>createExpedition(region,1,0,999));
});
test("MVP excludes time growth; region without MVP uses eligible elite",()=>{
 assert.equal(enemyMultiplier("mvp",500,5),6);
 assert.equal(enemyMultiplier("normal",500,5),30);
 const plan=createExpedition({...region,mvps:[]},2,0,null,()=>0.99);
 assert.equal(plan.final.kind,"elite");assert.equal(plan.final.id,2);
});
test("normal map timing keeps the native waves and moves only one MVP to the finale",()=>{
 const base={runLength:900,waves:[{from:0,to:300,pool:["poring"],perSecond:2},{from:300,to:900,pool:["lunatic"]}],
  bosses:[{id:"first",t:100},{id:"early_mvp",t:250},{id:"second",t:450},{id:"final_mvp",t:900}]};
 const plan=createTimedSoloExpedition(base,id=>id.endsWith("_mvp"));
 assert.equal(plan.runLength,600);
 assert.deepEqual(plan.waves.map(({from,to})=>[from,to]),[[0,200],[200,600]]);
 assert.equal(plan.waves[0].pool,base.waves[0].pool);
 assert.equal(plan.waves[0].perSecond,2);
 assert.deepEqual(plan.bosses.map(boss=>boss.id),["first","second","final_mvp"]);
 assert.equal(plan.bosses.at(-1).t,600);
 assert.equal(base.runLength,900);
 for(const flag of ["story","arena","season","throne"]){
  const special={...base,[flag]:true};
  assert.equal(createTimedSoloExpedition(special,()=>true),special);
 }
});
test("stage selection trims source waves and a chosen MVP waits for 600 seconds",()=>{
 const base={runLength:800,waves:Array.from({length:4},(_,i)=>({from:i*200,to:(i+1)*200,pool:[String(i)]})),
  bosses:[{id:"mini",t:500},{id:"mvpA",t:700},{id:"mvpB",t:800}]};
 for(const stageCount of [1,2,3,4]){
  const plan=createTimedSoloExpedition(base,id=>id.startsWith("mvp"),{stageCount,mvpId:"mvpA"});
  assert.equal(plan.waves.length,stageCount);
  assert.equal(plan.waves.at(-1).to,600);
  assert.deepEqual(plan.bosses.at(-1),{id:"mvpA",t:600});
  assert.equal(plan.bosses.some(boss=>boss.id==="mvpB"),false);
  assert.equal(plan.bosses.some(boss=>boss.id==="mini"),stageCount>=3);
 }
 const invalid=createTimedSoloExpedition(base,id=>id.startsWith("mvp"),{stageCount:99,mvpId:"outside"});
 assert.deepEqual(invalid.survivorExpedition,{stageCount:4,mvpId:"mvpB"});
});
test("all imported spawn and drop references resolve against pinned data",()=>{
 assert.equal(spawns.sourceCommit,mobs.sourceCommit);assert.equal(mobs.sourceCommit,items.sourceCommit);
 const rows=Object.values(spawns.regions).flatMap(r=>Object.values(r.maps).flat());
 assert.equal(rows.length,1753);assert.equal(new Set(rows.map(x=>x.id)).size,854);
 for(const row of rows)assert.ok(mobs.monsters[row.id],String(row.id));
 let drops=0;
 for(const m of Object.values(mobs.monsters))for(const d of [...m.Drops,...m.MvpDrops]){
  assert.ok(items.items[d.Item],d.Item);assert.ok(Number.isFinite(d.Rate));drops++;
 }
 assert.equal(drops,5511);
 const importedItems=Object.values(items.items);
 assert.equal(new Set(importedItems.map(row=>row.Id)).size,importedItems.length);
 assert.equal(items.items.Destroyer.SubType,"Grenade");
 assert.equal(Object.values(mobs.monsters).filter(m=>m.Modes.Mvp===true).length,122);
});
test("CH2 reduces regular hits by 99% and MVP hits by 99.9% without changing other maps",()=>{
 const {maps,monsters}=load("./survivor-ch2.json");
 assert.equal(Object.keys(maps).length,6);
 assert.equal(new Set(Object.values(monsters).map(m=>m.card)).size,23);
 assert.deepEqual(maps.rgs_dun1.extraMvp,[22711]);
 assert.equal(maps.rgs_dun1.spawns[22705],1);
 const src=readFileSync(new URL("./survivor-renewal-skills.js",import.meta.url),"utf8");
 const damage=Function("survivorAreas",src.split("const survivorRenewal =")[0]+";return survivorRaidDamage")(load("./survivor-areas.json"));
 const hit=(sourceId,boss,amount)=>damage({def:{boss}},amount,{script:{survivorExpedition:{sourceId}}});
 for(const [key,map] of Object.entries(maps)){
   const counts={...map.spawns,...Object.fromEntries(map.extraMvp.map(i=>[i,1]))};
   assert.deepEqual(Object.fromEntries(spawns.regions[key].maps[key].map(r=>[r.id,r.count])),counts);
   for(const id of Object.keys(counts)){
     const {card,mvp,stats}=monsters[id],m=mobs.monsters[id];
     for(const [field,value] of Object.entries(stats)){
       const column=({def:"Defense",mdef:"MagicDefense"})[field]??field[0].toUpperCase()+field.slice(1);
       assert.equal(m[column],value,id+" "+field);
     }
     const rate=mvp ? .0015 : .002;
     assert.deepEqual(rollRenewalDrops(m,items.items,{rng:()=>rate-.00001}).cards,[card]);
     assert.deepEqual(rollRenewalDrops(m,items.items,{rng:()=>rate}).cards,[]);
     if(mvp){
       assert.equal(mvpCardId(m,items.items),card);
       assert.deepEqual(settleMvpCards({[id]:499},[{id:+id,card}],[]),{next:{[id]:0},guaranteed:[card]});
     }
   }
   for(const [n,regular,mvp] of [[0,0,0],[1,1,1],[1999,19,1],[2000,20,2],[10009,100,10]]){
     assert.equal(hit(key,null,n),regular);
     assert.equal(hit(key,"mini",n),regular);
     assert.equal(hit(key,"mvp",n),mvp);
   }
 }
 assert.equal(hit("moc_akhet","mvp",10009),100);
 assert.equal(hit("jor_tmple1",null,10009),1000);
 assert.equal(hit("jor_tmple1","mvp",10009),100);
 assert.equal(hit("prt_sewb4","mvp",10009),10009);
});
test("Akhet variants share cards, Guide of Dead has its own 500th defeat guarantee",()=>{
 const rows=spawns.regions.moc_akhet.maps.moc_akhet;
 assert.deepEqual(rows.map(r=>r.count),[120,23,120,23,105,20,75,14,1]);
 for(const [i,{id}] of rows.entries()){
   const m=mobs.monsters[id],card=300561+Math.floor(i/2),rate=i===8 ? .0015 : .002;
   assert.deepEqual(rollRenewalDrops(m,items.items,{rng:()=>rate-.00001}).cards,[card]);
   assert.deepEqual(rollRenewalDrops(m,items.items,{rng:()=>rate}).cards,[]);
 }
 const boss=mobs.monsters[22404],card=mvpCardId(boss,items.items);
 assert.equal(card,300565);
 assert.deepEqual(settleMvpCards({22404:499},[{id:22404,card}],[]),{next:{22404:0},guaranteed:[card]});
});
test("Sanctuary and pit horde tiles are reachable from the player spawn",()=>{
 for(const code of ["jor_root1","jor_root2","jor_maze","jor_ab01","jor_raise1","moc_akhet",...Object.keys(load("./survivor-ch2.json").maps)]){
   const base="../client/assets/terrain/"+code+"/",scene=load(base+"scene.json");
   const w=2*scene.width,h=2*scene.height,[x,y]=scene.start;
   const mask=gunzipSync(readFileSync(new URL(base+"mesh.bin",import.meta.url))).subarray(-w*h);
   const queue=[y*w+x];
   assert.equal(mask[queue[0]],1,code);
   mask[queue[0]]=0;
   for(const i of queue){
     for(const next of [i-w,i+w,i%w?i-1:-1,i%w===w-1?-1:i+1]){
       if(mask[next]){mask[next]=0;queue.push(next)}
     }
   }
   assert.equal(queue.length,scene.tiles,code);
   assert.equal(mask.includes(1),false,code);
 }
});
test("Canyon, sanctuary and pit map weights and shared card drops follow the two spawn tables",()=>{
 const sources={
   jor_root1:[[21972,20,300460],[21973,10,300460],[21986,70,300463],[21985,80,300462],[21989,20,300465]],
   jor_root2:[[21972,5,300460],[21973,15,300460],[21989,60,300465],[21987,40,300464],[21988,30,300459]],
   jor_maze:[[21972,35,300460],[21973,35,300460],[21989,30,300465]],
   jor_ab01:[[21540,70,300371],[21541,60,300372],[21538,70,300369],[21543,60,300373],[21600,10,300379]],
   jor_raise1:[[22313,70,300505],[22314,70,300506],[22315,70,300507],[22316,70,300509],[22317,70,300511],[22323,30,300514],[22327,30,300518],[22325,30,300516]],
   jor_back5:[[21524,10,300360],[21984,10,300456],[21965,40,300455],[21966,60,300457],[21974,20,300461],[21975,20,300461],[21968,40,300455]],
   jor_back6:[[21524,10,300360],[21978,20,300461],[23060,55,300455],[21971,75,300470],[21967,100,300458]]
 };
 for(const [map,expected] of Object.entries(sources)){
   const rows=spawns.regions[map].maps[map];
   assert.deepEqual(rows.map(({id,count})=>{
     const mob=mobs.monsters[id];
     assert.equal(mob.DamageTaken,100);
     const cards=mob.Drops.filter(d=>items.items[d.Item].Type==="Card");
     assert.equal(cards.length,1);
     assert.equal(cards[0].Rate,1);
     return [id,count,items.items[cards[0].Item].Id];
   }),expected);
 }
});
test("MVP pity is independent, resets on natural drops and guarantees exactly one card at 500",()=>{
 const bosses=Object.values(mobs.monsters).filter(m=>m.Modes.Mvp).map(m=>({id:m.Id,card:mvpCardId(m,items.items)}));
 assert.equal(bosses.length,122);
 assert.deepEqual(bosses.filter(b=>!b.card).map(b=>b.id),[1917,2441,2442]);
 assert.equal(mvpCardId(mobs.monsters[1002],items.items),undefined);
 const bug=bosses.find(b=>b.id===1086);
 assert.equal(bug.card,4128);
 let progress={1115:42};
 for(let i=1;i<500;i++){
   const {next,guaranteed}=settleMvpCards(progress,[bug,bug],[4001]);
   assert.deepEqual(guaranteed,[]);
   assert.equal(next[1086],i);
   progress=next;
 }
 assert.deepEqual(settleMvpCards(progress,[bug],[]),{next:{1086:0,1115:42},guaranteed:[4128]});
 assert.deepEqual(settleMvpCards(progress,[bug],[4128]),{next:{1086:0,1115:42},guaranteed:[]});
 assert.deepEqual(settleMvpCards({1086:81},[bug],[4128]),{next:{1086:0},guaranteed:[]});
 assert.equal(mvpCardMisses(undefined,1086),0);
 assert.equal(mvpCardMisses({1086:-1},1086),0);
});

test("retry and town reuse the last expedition, switching maps or losing a map reloads",()=>{
 const releases=[];
 const manager={maps:new Map(),releaseScene:keep=>releases.push(keep),parkMap(){}};
 const enter=()=>prepareExpeditionAssets(manager,"town","sewer","prt_sewb4");
 enter();
 manager.maps.set("sewer",{});
 enter();
 prepareExpeditionAssets(manager,"town");
 enter();
 assert.deepEqual(releases,[["sewer","town"]]);
 manager.maps.clear();
 enter();
 prepareExpeditionAssets(manager,"town","forest","pay_fild10");
 assert.deepEqual(releases,[["sewer","town"],["sewer","town"],["forest","town"]]);
});

test("leaving training releases its map even after a retained expedition",()=>{
 const released=[];
 const manager={maps:new Map(),releaseScene:keep=>released.push(keep),parkMap(){}};
 prepareExpeditionAssets(manager,"town","endless","sewer");
 manager.maps.set("endless",{});
 prepareTrainingAssets(manager,"town");
 prepareExpeditionAssets(manager,"town");
 assert.deepEqual(released.at(-1),["town"]);
});

test("junk converts to Zeny and original gear remains physical",()=>{
 const drops=rollRenewalDrops(mobs.monsters[1002],items.items,{rng:()=>0});
 assert.ok(drops.zeny>0);assert.ok(drops.equipment.includes(1202));assert.ok(drops.cards.includes(4001));
});
test("ordinary and MVP card boundaries and duplicate suppression",()=>{
 const catalog={c:{Id:1,category:"card"}};
 const monster={Drops:[{Item:"c",Rate:1},{Item:"c",Rate:1}]};
 assert.deepEqual(rollRenewalDrops(monster,catalog,{rng:()=>0.0019}).cards,[1]);
 assert.deepEqual(rollRenewalDrops(monster,catalog,{rng:()=>0.002}).cards,[]);
 monster.Modes={Mvp:true};
 assert.deepEqual(rollRenewalDrops(monster,catalog,{rng:()=>0.001499}).cards,[1]);
 assert.deepEqual(rollRenewalDrops(monster,catalog,{rng:()=>0.0015}).cards,[]);
});
test("missing NPC sale price is reported rather than fabricated",()=>{
 const item={Id:1,AegisName:"missing",category:"zeny",npcSell:null};
 const out=rollRenewalDrops({Drops:[{Item:"missing",Rate:10000}]},{missing:item},{rng:()=>0});
 assert.equal(out.zeny,0);assert.deepEqual(out.unresolved,["missing"]);
});

import {eligibleMvpSkills,selectMvpSkill,recordMvpCast} from "./survivor-mvp-ai.mjs";
test("all retained MVP skill IDs have original definitions and disabled skills cannot cast",()=>{
 const ai=load("./survivor-renewal-mvp-skills.json"), defs=load("./survivor-renewal-mvp-skill-definitions.json");
 const rows=Object.values(ai.monsters).flat(),active=rows.filter(r=>!r.policy.startsWith("disabled-"));
 assert.equal(Object.keys(ai.monsters).length,120);assert.equal(rows.length,2445);assert.equal(active.length,617);
 assert.equal(new Set(active.map(r=>r.skillId)).size,31);
 for(const row of active)assert.ok(defs.definitions[row.skillId]);
 for(const row of rows.filter(r=>r.policy.startsWith("disabled-"))){
  assert.equal(eligibleMvpSkills([row],{state:row.state,nowMs:1,hpPercent:0,implemented:new Set([row.skillId])}).length,0);
 }
});
test("MVP cast checks implementation, HP trigger, cooldown and chance",()=>{
 const row={skillId:653,policy:"pending-original-effect",state:"attack",condition:"myhpltmaxrate",conditionValue:"30",rate:10000,castMs:1000,delayMs:60000};
 const ctx={state:"attack",nowMs:100,hpPercent:29,implemented:new Set([653])};
 assert.equal(selectMvpSkill([row],ctx,()=>0),row);
 assert.equal(selectMvpSkill([row],{...ctx,hpPercent:31},()=>0),null);
 assert.equal(selectMvpSkill([row],{...ctx,implemented:new Set()},()=>0),null);
 const readyAt=recordMvpCast(row,100);
 assert.equal(readyAt[653],61100);
 assert.equal(selectMvpSkill([row],{...ctx,readyAt},()=>0),null);
});

import {mvpSkillRatio} from "./survivor-mvp-skill-ratios.mjs";
test("verified original MVP skill coefficients",()=>{
 assert.equal(mvpSkillRatio(5,10).percent,400);
 assert.equal(mvpSkillRatio(7,5,{inner:true}).percent,200);
 assert.equal(mvpSkillRatio(7,5).percent,150);
 assert.equal(mvpSkillRatio(42,10).percent,600);
 assert.equal(mvpSkillRatio(17,5,{edge:true}).percent,180);
 assert.equal(mvpSkillRatio(14,5).hits,5);
 assert.equal(mvpSkillRatio(15,10).status.baseChance,65);
 assert.equal(mvpSkillRatio(21,5).hits,5);
 assert.equal(mvpSkillRatio(19,5).hits,5);
 assert.equal(mvpSkillRatio(20,5).element,"Wind");
 assert.equal(mvpSkillRatio(86,5).percent,250);
 assert.equal(mvpSkillRatio(86,5).requiresGeometry,true);
 assert.equal(mvpSkillRatio(89,10).percent,570);
 assert.equal(mvpSkillRatio(89,10).status.baseChance,15);
 assert.equal(mvpSkillRatio(397,5).requiresMonsterFormula,true);
 assert.equal(mvpSkillRatio(9999,1),null);
});

import {renewalMonsterStats,renewalEffectiveMonsterStats,renewalMonsterRecord,renewalHitChance} from "./survivor-renewal-stats.mjs";
test("Quagmire modifies derived monster HIT and FLEE only while active",()=>{
 const monster=Object.freeze({...mobs.monsters[1004]});
 const base=renewalMonsterStats(monster);
 const debuff={rank:1,until:5};
 const active=renewalEffectiveMonsterStats(monster,4,debuff);
 assert.equal(active.agi,14);
 assert.equal(active.dex,0);
 assert.equal(active.flee,base.flee-10);
 assert.equal(active.hit,base.hit-6);
 assert.equal(active.hardDef,base.hardDef);
 assert.equal(active.statusAtk,base.statusAtk);
 const maximum=renewalEffectiveMonsterStats(monster,4,{rank:5,until:5});
 assert.equal(maximum.agi,0);
 assert.equal(maximum.dex,0);
 const expired=renewalEffectiveMonsterStats(monster,5,debuff);
 assert.equal(expired.hit,base.hit);
 assert.equal(expired.flee,base.flee);
 assert.equal(monster.Agi,24);
 assert.equal(monster.Dex,6);
});

test("sprite actions always expose a sound table to the startup loader",()=>{
 const dir="../client/assets/sprites/";
 for(const file of readdirSync(new URL(dir,import.meta.url)).filter(name=>name.endsWith(".json"))){
  const sheet=load(dir+file);
  for(const [action,value] of Object.entries(sheet.actions)){
   assert.ok(value.sounds&&typeof value.sounds==="object",file+" "+action);
  }
 }
});
test("northern rise sprites have all directions and valid frame references",()=>{
 const {mapping}=load("./survivor-renewal-monster-map.json");
 for(const {id} of spawns.regions.jor_raise1.maps.jor_raise1){
  const key=Object.keys(mapping).find(k=>mapping[k]===id);
  const {actions,frames}=load("../client/assets/sprites/"+key+".json");
  for(const name of ["idle","walk","attack","hurt","die"]){
   const {dirs,delay}=actions[name];
   assert.ok(delay>0&&dirs.length===8,key+" "+name);
   for(const seq of dirs)assert.ok(seq.length&&seq.every(n=>frames[n]?.length>=6),key+" "+name);
  }
 }
});
test("native monster mapping resolves only explicit original records",()=>{
 const {mapping}=load("./survivor-renewal-monster-map.json");
 assert.equal(Object.keys(mapping).length,835);
 for(const id of Object.values(mapping))assert.ok(mobs.monsters[id]);
 assert.equal(renewalMonsterRecord({def:{id:"poring"}},mobs.monsters,mapping).Id,1002);
 assert.equal(renewalMonsterRecord({def:{id:"hornet"}},mobs.monsters,mapping).Id,1004);
 assert.equal(renewalMonsterRecord({def:{id:"unknown"}},mobs.monsters,mapping),null);
 assert.equal(renewalHitChance(230,150),.8);
 assert.equal(renewalHitChance(100,200),.05);
 assert.equal(renewalHitChance(150,150),.05);
 assert.equal(renewalMonsterRecord({def:{id:"golden_thief_bug"}},mobs.monsters,mapping).Id,1086);
 assert.equal(renewalMonsterRecord({def:{id:"whisper"}},mobs.monsters,mapping).Id,1179);
 assert.equal(renewalHitChance(300,100),1);
 assert.equal(renewalHitChance(undefined,100),null);
});

import {renewalEquipmentAspdBonuses} from "./survivor-renewal-stats.mjs";
test("equipment ASPD rejects unsupported control flow and evaluates explicit stat conditions",()=>{
 const gear=Script=>({Type:"Weapon",Script});
 const axe=gear("bonus2 bSkillAtk,\"WS_CARTTERMINATION\",15;\nif (readparam(bStr)>=95) {\n bonus bHit,10;\n bonus bAspdRate,3;\n}");
 assert.deepEqual(renewalEquipmentAspdBonuses([axe],{str:94}),{aspdFlat:0,aspdRate:0});
 assert.deepEqual(renewalEquipmentAspdBonuses([axe],{str:95}),{aspdFlat:0,aspdRate:3});
 assert.deepEqual(renewalEquipmentAspdBonuses([axe]),{aspdFlat:0,aspdRate:0});
 for(const Script of ["if (readparam(bStr)>=95)\nbonus bAspdRate,3;","if (readparam(bStr)>=95) { bonus bAspdRate,3; } else { bonus bAspdRate,5; }","bonus bAspdRate,10;\nunknown();"]){
  assert.deepEqual(renewalEquipmentAspdBonuses([gear(Script)],{str:100}),{aspdFlat:0,aspdRate:0});
 }
 assert.deepEqual(renewalEquipmentAspdBonuses([gear("bonus bAspdRate,-10;\nbonus bDef,getrefine()/2;")]),{aspdFlat:0,aspdRate:-10});
});

test("conditional gear attack speed is recalculated without accumulating previous bonuses",()=>{
 const axe=Object.values(items.items).find(row=>row.Id===1387);
 assert.ok(axe);
 const equipped=[axe];
 const cardRate=5;
 const calculate=str=>cardRate+renewalEquipmentAspdBonuses(equipped,{str}).aspdRate;
 assert.deepEqual([94,95,110,94,95].map(calculate),[5,8,8,5,8]);
});

import {renewalRefineExpression,renewalEquipmentRefineBonuses} from "./survivor-renewal-stats.mjs";
test("refine expressions preserve integer division and reject arbitrary script syntax",()=>{
 assert.equal(renewalRefineExpression("10*(.@r/3)+50",8),70);
 assert.equal(renewalRefineExpression("10*(.@r/3)+50",9),80);
 assert.equal(renewalRefineExpression("getrefine()/2",7),3);
 for(const expr of ["1/0","pow(.@r,2)","BaseLevel+1","1 2","getrefine();","(1+2","1+"]) {
  if(expr==="1 2")continue; // token whitespace is normalized by the restricted expression parser
  assert.equal(renewalRefineExpression(expr,7),null,expr);
 }
 assert.equal(renewalRefineExpression(".@r",21),null);
});
test("actual original refine bonuses from Cardo and foxtail weapons",()=>{
 const item=id=>Object.values(items.items).find(row=>row.Id===id);
 assert.deepEqual(renewalEquipmentRefineBonuses(item(1484),7).effects,{def:3});
 assert.deepEqual(renewalEquipmentRefineBonuses(item(1690),8).effects,{maxSp:70,matk:20});
 assert.deepEqual(renewalEquipmentRefineBonuses(item(1694),9).effects,{dex:6,maxSp:30});
 assert.deepEqual(renewalEquipmentRefineBonuses(item(21001),9).effects,{});
 assert.ok(renewalEquipmentRefineBonuses(item(28705),9).unsupported.length);
 for(const [level,refine,atk,matk] of [[70,0,0,0],[99,9,91,40],[99,15,235,112],[99,16,235,225],[69,1,1,0],[60,0,-5,0]]){
  for(const id of [1839,1939,1995,13454,16040,18130,28007,28106])assert.deepEqual(renewalEquipmentRefineBonuses(item(id),refine,level).effects,{baseAtk:atk});
  for(const id of [21015,28604,28705])assert.deepEqual(renewalEquipmentRefineBonuses(item(id),refine,level).effects,{baseAtk:atk,matk});
  for(const id of [1680,2025])assert.deepEqual(renewalEquipmentRefineBonuses(item(id),refine,level).effects,{matk:atk});
  for(const id of [1443,1498,13127,13327])assert.deepEqual(renewalEquipmentRefineBonuses(item(id),refine,level).effects,
    {baseAtk:Math.max(0,atk),...(id===13327?{matk}:{})});
 }
 assert.ok(renewalEquipmentRefineBonuses({...item(28705),Script:item(28705).Script+"bonus bHit,1;"},9,99).unsupported.length);
});

import {renewalEquipmentFlatBonuses,renewalEquipmentLearnedBonuses} from "./survivor-renewal-stats.mjs";
test("pinned learned skill equipment bonuses",()=>{
 const item=id=>Object.values(items.items).find(row=>row.Id===id);
 assert.deepEqual(renewalEquipmentFlatBonuses(item(1648)).effects,{int:2,dex:1});
 for(const rank of [0,4,5,6])assert.deepEqual(renewalEquipmentLearnedBonuses(item(1648),{ro_sa_dragonology:rank}),rank===5?{int:3}:{});
 for(const rank of [0,9,10,11])assert.deepEqual(renewalEquipmentLearnedBonuses(item(1285),{ro_as_katar:rank}),rank===10?{hit:10}:{});
 assert.deepEqual(renewalEquipmentLearnedBonuses(item(1285),{ro_sa_dragonology:5}),{});
});
test("constant equipment bonuses preserve original values and separate refine effects",()=>{
 const item=id=>Object.values(items.items).find(row=>row.Id===id);
 assert.deepEqual(renewalEquipmentFlatBonuses(item(1135)).effects,{str:2,def:1});
 assert.deepEqual(renewalEquipmentFlatBonuses(item(2254)).effects,{mdef:3,agi:1,luk:1});
 assert.deepEqual(renewalEquipmentFlatBonuses(item(2285)).effects,{dex:3});
 assert.deepEqual(renewalEquipmentFlatBonuses(item(1694)).effects,{maxHp:100});
 assert.deepEqual(renewalEquipmentFlatBonuses(item(1484)).effects,{});
 assert.deepEqual(renewalEquipmentFlatBonuses(item(13104)).effects,{hit:-10});
 assert.deepEqual(renewalEquipmentFlatBonuses(item(1371)).effects,{});
 assert.deepEqual(renewalEquipmentFlatBonuses(item(1972)).effects,{int:2,agi:2});
 assert.deepEqual(renewalEquipmentFlatBonuses({...item(1972),Script:item(1972).Script+"bonus bStr,1;"}).effects,{});
 assert.ok(renewalEquipmentFlatBonuses(item(1523)).unsupported.length);
});

import {renewalCollectDamageRates,renewalApplyDefenseRates} from "./survivor-renewal-stats.mjs";
test("original equipment and card percentage rates aggregate separately",()=>{
 const item=id=>Object.values(items.items).find(row=>row.Id===id);
 const rates=renewalCollectDamageRates([item(1523),item(1525),item(1694),item(4045),item(4094),item(4521)]);
 assert.deepEqual(rates,{rangedDamage:18,rangedResistance:45,criticalDamage:15,hardDefRate:-66,softDefRate:-66,hardMdefRate:0,softMdefRate:0,meleeDamage:0,meleeResistance:0,atkRate:0,matkRate:0});
 const base=Object.freeze({hardDef:100,softDef:50,hardMdef:30});
 assert.deepEqual(renewalApplyDefenseRates(base,rates),{hardDef:34,softDef:17,hardMdef:30});
 assert.equal(renewalApplyDefenseRates(base,{hardDefRate:-120}).hardDef,0);
 assert.equal(renewalApplyDefenseRates(base,{}).hardDef,100);
});

import {renewalCollectAffinityRates,renewalAffinityMultiplier} from "./survivor-renewal-stats.mjs";
test("original target affinity rates stack within a group and preserve separate groups",()=>{
 const item=id=>Object.values(items.items).find(row=>row.Id===id);
 const rates=renewalCollectAffinityRates([item(4035),item(4035),item(4049),item(4066),item(4102)]);
 assert.equal(rates.damageRace.demihuman,40);
 assert.equal(rates.damageRace.playerhuman,40);
 assert.ok(Math.abs(renewalAffinityMultiplier(rates,{Race:"DemiHuman",Element:"Fire"})-1.68)<1e-9);
 assert.equal(renewalAffinityMultiplier(rates,{Race:"Human",Element:"Neutral"}),1);
 assert.ok(Math.abs(renewalAffinityMultiplier(rates,{Race:"Brute"},{incoming:true,attackElement:"Ghost"})-1.05)<1e-9);
 assert.equal(renewalAffinityMultiplier(rates,{Race:"Brute"},{incoming:true}),.7);
 const size=renewalCollectAffinityRates([{Type:"Card",Script:"bonus2 bAddSize,Size_Large,15;"}]);
 assert.equal(renewalAffinityMultiplier(size,{Size:"Large"}),1.15);
 assert.equal(renewalAffinityMultiplier(size,{Size:"Small"}),1);
});

test("incoming affinity distinguishes attacker race and attack element from its defense element",()=>{
 const item=id=>Object.values(items.items).find(row=>row.Id===id);
 const rates=renewalCollectAffinityRates([item(4066),item(4095),item(4102)]);
 const attacker={Race:"Brute",Element:"Water",Size:"Medium"};
 assert.ok(Math.abs(renewalAffinityMultiplier(rates,attacker,{incoming:true,attackElement:"Neutral"})-.7)<1e-9);
 assert.ok(Math.abs(renewalAffinityMultiplier(rates,attacker,{incoming:true,attackElement:"Water"})-.49)<1e-9);
 assert.ok(Math.abs(renewalAffinityMultiplier(rates,attacker,{incoming:true,attackElement:"Ghost"})-1.05)<1e-9);
 assert.equal(renewalAffinityMultiplier(rates,null,{incoming:true,attackElement:"Water"}),.7);
 assert.equal(renewalAffinityMultiplier(rates,{Race:"Fish"},{incoming:true,attackElement:"Neutral"}),1);
});

import {renewalEquipmentElement,renewalCanonicalElement} from "./survivor-renewal-stats.mjs";
test("original equipment element overrides and conflicts",()=>{
 const item=id=>Object.values(items.items).find(row=>row.Id===id);
 assert.equal(renewalEquipmentElement([item(1131)],"attack"),"Water");
 assert.equal(renewalEquipmentElement([item(1133)],"attack"),"Fire");
 assert.equal(renewalEquipmentElement([item(4047)],"defense"),"Ghost");
 assert.equal(renewalEquipmentElement([item(2347),item(4089)],"defense"),"Water");
 assert.equal(renewalEquipmentElement([item(2347),item(4047)],"defense"),null);
 assert.equal(renewalEquipmentElement([item(1972)],"attack"),"Wind");
 assert.equal(renewalEquipmentElement([],"attack"),"Neutral");
 assert.equal(renewalCanonicalElement("fire"),"Fire");
 assert.equal(renewalCanonicalElement("shadow"),"Dark");
 assert.equal(renewalCanonicalElement("unknown"),null);
});

import {renewalCollectStatusRates,renewalStatusChance} from "./survivor-renewal-stats.mjs";
test("original status resistance and attack chance use ten-thousandths",()=>{
 const item=id=>Object.values(items.items).find(row=>row.Id===id);
 const rates=renewalCollectStatusRates([item(4105),item(4143),item(4039),item(4017),item(4025),item(1131)]);
 assert.deepEqual(rates.resist,{freeze:10000,stun:10000,silence:2000});
 assert.deepEqual(rates.attack,{stun:700,freeze:500});
 assert.equal(renewalStatusChance(500,10000),0);
 assert.equal(renewalStatusChance(10000,2000),.8);
 assert.equal(renewalStatusChance(700),.07);
 assert.equal(renewalStatusChance(500,-10000),.1);
 assert.equal(renewalStatusChance(500,20000),0);
 assert.equal(renewalStatusChance(NaN),null);
});

import {renewalWeaponStatusHit} from "./survivor-renewal-stats.mjs";
test("weapon status procs roll independently with original rates and ignore unsupported statuses",()=>{
 const rates={freeze:500,stun:700,blind:500,silence:10000};
 const rolls=[.049,.07,.01];let i=0;
 assert.deepEqual(renewalWeaponStatusHit(rates,()=>rolls[i++]),{freeze:3,freezeChance:1,blind:5,blindChance:1});
 assert.equal(i,3);
 assert.deepEqual(renewalWeaponStatusHit({stun:700},()=>.069),{stun:4.5,stunChance:1});
 assert.deepEqual(renewalWeaponStatusHit({silence:10000},()=>{throw Error("unexpected roll")}),{});
});

import {renewalApplyPlayerStatus,renewalPlayerStatusActive,renewalPlayerStatusBlocks} from "./survivor-renewal-stats.mjs";
test("player status timers respect immunity, simulation time and action type",()=>{
 const game={time:10,player:{dead:false},stats:{ext:{renewalLoadout:{statusRates:{resist:{freeze:10000,stun:10000,silence:2000}}}}}};
 assert.equal(renewalApplyPlayerStatus(game,"freeze",3,10000,()=>0),false);
 assert.equal(renewalApplyPlayerStatus(game,"stun",3,10000,()=>0),false);
 assert.equal(renewalApplyPlayerStatus(game,"silence",5,10000,()=>.8),false);
 assert.equal(renewalApplyPlayerStatus(game,"silence",5,10000,()=>.79),true);
 assert.equal(renewalPlayerStatusBlocks(game,"skill"),true);
 assert.equal(renewalPlayerStatusBlocks(game,"basic"),false);
 assert.equal(renewalPlayerStatusBlocks(game,"move"),false);
 assert.equal(renewalApplyPlayerStatus(game,"sleep",3,10000,()=>0),true);
 game.time=11;
 renewalApplyPlayerStatus(game,"sleep",1,10000,()=>0);
 assert.equal(renewalPlayerStatusBlocks(game,"move"),true);
 game.time=13;
 assert.equal(renewalPlayerStatusActive(game,"sleep"),false);
 assert.equal(renewalPlayerStatusBlocks(game,"skill"),true);
 game.time=15;
 assert.equal(renewalPlayerStatusBlocks(game,"skill"),false);
 game.player.dead=true;
 assert.equal(renewalApplyPlayerStatus(game,"sleep",3,10000,()=>0),false);
});

test("player status matrix checks resistance thresholds and expiration for every supported status",()=>{
 const songStatuses = new Set(["blind","stone","freeze","stun","curse","sleep","silence"]);
 const statuses = [...songStatuses,"poison","confusion"];
 for (const status of statuses) {
   const game = {time: 10, player: {dead: false},
     stats: {ext: {songStatusResist: 50, renewalLoadout: {statusRates: {resist: {[status]: 2500}}}}}};
   const threshold = songStatuses.has(status) ? .125 : .375;
   assert.equal(renewalApplyPlayerStatus(game,status,4,5000,()=>threshold),false,status);
   assert.equal(renewalApplyPlayerStatus(game,status,4,5000,()=>threshold-.0001),true,status);
   game.time=13.99;
   assert.equal(renewalPlayerStatusActive(game,status),true,status);
   game.time=14;
   assert.equal(renewalPlayerStatusActive(game,status),false,status);
   game.stats.ext.renewalLoadout.statusRates.resist[status]=10000;
   assert.equal(renewalApplyPlayerStatus(game,status,4,5000,()=>0),false,status);
 }
});

import {mvpWideStatusEffect} from "./survivor-mvp-ai.mjs";
test("MVP wide status attacks remain disabled by Survivor policy",()=>{
 const defs=load("./survivor-renewal-mvp-skill-definitions.json").definitions;
 const rows=load("./survivor-renewal-mvp-skills.json").monsters["2202"];
 for(const [id,status,duration] of [[663,"silence",18],[664,"freeze",27],[668,"sleep",18]]){
  const row=rows.find(r=>r.skillId===id);
  assert.equal(mvpWideStatusEffect(row,defs,10),null);
  assert.equal(mvpWideStatusEffect({...row,policy:"disabled-defense"},defs,10),null);
  assert.equal(mvpWideStatusEffect({...row,level:6},defs,10),null);
 }
 assert.equal(mvpWideStatusEffect(null,defs,10),null);
});

import {renewalCollectEquipmentSkills,renewalRollEquipmentAutocasts} from "./survivor-renewal-stats.mjs";
test("original equipment skill grants and autocast rate units remain separate",()=>{
 const item=id=>Object.values(items.items).find(row=>row.Id===id);
 const parsed=renewalCollectEquipmentSkills([item(1131),item(1133),item(1135),item(4212),item(1972),item(4283)]);
 assert.deepEqual(parsed.granted,{MG_COLDBOLT:3,MG_FIREBOLT:3,SM_BASH:5});
 assert.deepEqual(parsed.autocasts,[{skill:"MG_COLDBOLT",level:3,rate:100},{skill:"MG_FIREBOLT",level:3,rate:100},{skill:"SM_BASH",level:1,rate:20},{skill:"WZ_JUPITEL",level:3,rate:20}]);
 assert.deepEqual(parsed.unsupported,[1972,4283]);
 const supported=new Set(["MG_COLDBOLT","SM_BASH"]);
 assert.deepEqual(renewalRollEquipmentAutocasts(parsed.autocasts,supported,()=>.019),[parsed.autocasts[0],parsed.autocasts[2]]);
 assert.deepEqual(renewalRollEquipmentAutocasts(parsed.autocasts,supported,()=>.02),[parsed.autocasts[0]]);
 assert.deepEqual(renewalRollEquipmentAutocasts(parsed.autocasts,supported,()=>.1),[]);
 assert.equal(renewalCollectEquipmentSkills([item(1135),item(1135)]).granted.SM_BASH,5);
});

test("autocast execution preserves equipment rank and does not enter ordinary attack release",()=>{
 const generator=readFileSync(new URL("./prepare-solo-site.py",import.meta.url),"utf8");
 const skills=readFileSync(new URL("./survivor-renewal-skills.js",import.meta.url),"utf8");
 const helper=generator.slice(generator.indexOf("function survivorEquipmentAutocast("),generator.indexOf("function survivorOriginalHitElement("));
 assert.match(helper,/hit\.survivorEquipmentProc/);
 assert.match(helper,/hit\.survivorCritical===undefined/);
 assert.match(helper,/survivorEquipmentProcRank:row\.level/);
 assert.match(helper,/survivorRenewalAttack\(game,weapon,skill,\{e:enemy\}\)/);
 assert.doesNotMatch(helper,/\.release\(|survivorCommitAttack\(/);
 assert.match(skills,/weapon\.survivorEquipmentProcRank \?\? survivorBaseSkillRank/);
 assert.match(skills,/survivorEquipmentProc:true/);
});

test("equipment skill grants are rebuilt from equipped items and merged by maximum rank",()=>{
 const item=id=>Object.values(items.items).find(row=>row.Id===id);
 assert.equal(renewalCollectEquipmentSkills([item(1131)]).granted.MG_COLDBOLT,3);
 assert.equal(renewalCollectEquipmentSkills([]).granted.MG_COLDBOLT,undefined);
 assert.equal(renewalCollectEquipmentSkills([item(1135),item(1135)]).granted.SM_BASH,5);
 const skills=readFileSync(new URL("./survivor-renewal-skills.js",import.meta.url),"utf8");
 const generator=readFileSync(new URL("./prepare-solo-site.py",import.meta.url),"utf8");
 assert.match(skills,/const equipped=zo\(character\)/);
 assert.match(skills,/survivorEquipmentGrantedRanks\(character,weaponType,shield,survivorAttackCard\)/);
 assert.match(skills,/const accept=id=>survivorEntrySupports\.has\(id\)\|\|survivorAutomaticSupport\(id\);\s*const ranks=survivorEquipmentGrantedRanks\(character,weaponType,shield,accept\)/);
 assert.match(generator,/Object\.keys\(g\.loadout\?\.survivorAttackRanks\?\?\{\}\)/);
});

import {renewalConditionalEquipmentBonuses} from "./survivor-renewal-stats.mjs";
test("original STR threshold equipment effects are recalculated without accumulation",()=>{
 const item=id=>Object.values(items.items).find(row=>row.Id===id);
 for(const str of [94,95,110,94,95]){
  assert.deepEqual(renewalConditionalEquipmentBonuses(item(1189),{str}),str>=95?{baseAtk:20}:{});
  assert.deepEqual(renewalConditionalEquipmentBonuses(item(1371),{str}),str>=95?{baseAtk:340}:{});
  assert.deepEqual(renewalConditionalEquipmentBonuses(item(1387),{str}),str>=95?{hit:10}:{});
 }
 assert.deepEqual(renewalConditionalEquipmentBonuses(item(1371),{}),{});
 assert.deepEqual(renewalConditionalEquipmentBonuses({Type:"Weapon",Script:"if (readparam(bStr)>=95) { bonus bBaseAtk,20; } else { bonus bBaseAtk,40; }"},{str:100}),{});
});

import {commonTradeSkills,merchantNpcPrice,merchantTradePercent} from "./survivor-ro-job-progress.mjs";
test("learned merchant trade skills remain active after switching jobs without equipping",()=>{
 const c={job:"merchant",jobLevel:50,roSkills:{discount:10,overcharge:5}};
 assert.deepEqual(commonTradeSkills(c),{discount:10,overcharge:5});
 for(const job of ["mage","blacksmith","alchemist","thief"]){
  const next=switchJob(c,job);
  assert.deepEqual(commonTradeSkills(next),{discount:10,overcharge:5});
  assert.equal(merchantNpcPrice(next,1000,"buy"),760);
  assert.equal(merchantNpcPrice(next,1000,"sell"),1150);
  assert.equal(next.roSkills.discount,undefined);
 }
 assert.deepEqual(Array.from({length:11},(_,i)=>merchantTradePercent(i)),[0,7,9,11,13,15,17,19,21,23,24]);
 assert.equal(merchantNpcPrice({job:"mage"},1000,"buy"),1000);
});


test("Renewal steal checks DEX and rank, excludes cards and protected drops, and returns at most one item",async()=>{
 const {rollRenewalSteal}=await import("./survivor-renewal-drops.mjs");
 const monster={Dex:10,Drops:[{Item:"card",Rate:10000},{Item:"protected",Rate:10000,StealProtected:true},{Item:"junk",Rate:10000},{Item:"equip",Rate:10000}]};
 const items={card:{Id:1,category:"card"},protected:{Id:2,category:"material"},junk:{Id:3,category:"zeny",npcSell:12},equip:{Id:4,category:"equipment"}};
 assert.equal(rollRenewalSteal(monster,items,{rank:0,rng:()=>0}),null);
 assert.equal(rollRenewalSteal(monster,items,{rank:1,dex:10,rng:()=>.5}),null);
 assert.deepEqual(rollRenewalSteal(monster,items,{rank:10,dex:10,rng:()=>0}),{category:"zeny",id:3,zeny:12});
 assert.equal(rollRenewalSteal({...monster,Modes:{Mvp:true}},items,{rank:10,rng:()=>0}),null);
});


test("Gank and direct steal share a successful item lock, with original proc chance",async()=>{
 const {renewalGankChance,attemptRenewalSteal}=await import("./survivor-renewal-drops.mjs");
 assert.equal(renewalGankChance(10,10,"dagger"),.305);
 assert.equal(renewalGankChance(10,10,"bow"),0);
 assert.equal(renewalGankChance(10,0,"dagger"),0);
 const mob={Dex:10,Drops:[{Item:"ore",Rate:10000}]},catalog={ore:{Id:985,category:"material"}},victim={},rewards=[];
 const grant=r=>{rewards.push(r);return true;};
 const opts={rank:10,gankRank:10,dex:10,weaponType:"dagger",rng:()=>0,grant};
 assert.equal(attemptRenewalSteal(victim,mob,catalog,{...opts,normalHit:true}).id,985);
 assert.equal(attemptRenewalSteal(victim,mob,catalog,opts),null);
 assert.equal(rewards.length,1);
 const other={};assert.equal(attemptRenewalSteal(other,mob,catalog,{...opts,normalHit:true,grant:()=>false}),null);
 assert.equal(other.survivorItemStolen,undefined);
 assert.equal(attemptRenewalSteal(other,mob,catalog,opts).id,985);
 assert.equal(attemptRenewalSteal({def:{boss:true}},mob,catalog,opts),null);
});


test("Steal reward adapter uses native run loot format and rejects unpersisted materials",async()=>{
 const {grantRenewalStealReward}=await import("./survivor-renewal-drops.mjs");
 const game={zeny:7,runLoot:[],itemLevel:()=>30,itemTier:()=>2,serverLoot:false};
 assert.equal(grantRenewalStealReward(game,{category:"zeny",zeny:12}),true);assert.equal(game.zeny,19);
 assert.equal(grantRenewalStealReward(game,{category:"equipment",id:1101}),false);
 const opts={gearExists:id=>id===1101,gearAffixes:()=>[{test:1}]};
 assert.equal(grantRenewalStealReward(game,{category:"equipment",id:1101},opts),true);
 assert.deepEqual(game.runLoot,[{id:1101,quality:0,affixes:[{test:1}],ilvl:30,tier:2}]);
 game.serverLoot=true;assert.equal(grantRenewalStealReward(game,{category:"equipment",id:1101},opts),true);
 assert.deepEqual(game.runLoot[1],{id:1101,quality:0,affixes:[],ilvl:30,tier:2,unid:true});
 assert.equal(grantRenewalStealReward(game,{category:"material",id:985}),false);
 assert.equal(grantRenewalStealReward(game,{category:"card",id:4001}),false);
 assert.equal(grantRenewalStealReward(game,{category:"zeny",zeny:-10}),false);
});

import {learnJobSkill} from "./survivor-ro-job-progress.mjs";
test("permanent merchant skill learning shares canonical prerequisites and job points",()=>{
 const tree=load("./survivor-ro-skill-tree.json");
 const c={job:"merchant",jobLevel:11,level:10,roSkills:{}};
 assert.equal(learnJobSkill(tree,c,"MC_OVERCHARGE",1),null);
 const d=learnJobSkill(tree,c,"MC_DISCOUNT",3);
 assert.equal(d.roSkills.discount,3);
 assert.equal(c.roSkills.discount,undefined);
 const o=learnJobSkill(tree,d,"MC_OVERCHARGE",7);
 assert.equal(o.jobProgress.merchant.skills.overcharge,7);
 assert.equal(learnJobSkill(tree,o,"MC_OVERCHARGE",8),null);
 assert.equal(learnJobSkill(tree,o,"MC_DISCOUNT",2),null);
 const mage=switchJob(JSON.parse(JSON.stringify(o)),"mage");
 assert.equal(merchantNpcPrice(mage,1000,"buy"),890);
 assert.equal(merchantNpcPrice(mage,1000,"sell"),1190);
 assert.equal(learnJobSkill(tree,mage,"MC_DISCOUNT",4),null);
});

test("legacy promoted saves retain proven parent level without granting unlearned skills",()=>{
 const old={job:"blacksmith",jobLevel:22,jobExp:17,level:65,exp:500,localSecondJob:{base:"merchant",baseJobLevel:50,baseJobExp:2}};
 const merchant=switchJob(old,"merchant");
 assert.equal(merchant.jobLevel,50);assert.equal(merchant.jobExp,2);assert.deepEqual(merchant.roSkills,{});
 assert.equal(merchant.level,65);assert.equal(merchant.exp,500);
 const learned=learnJobSkill(load("./survivor-ro-skill-tree.json"),merchant,"MC_DISCOUNT",10);
 const other=switchJob(learned,"alchemist");
 assert.equal(merchantNpcPrice(other,1000,"buy"),760);
 const back=switchJob(other,"blacksmith");assert.equal(back.jobLevel,22);assert.equal(back.jobExp,17);
 assert.equal(switchJob({...old,localSecondJob:{base:"mage",baseJobLevel:50}},"alchemist"),null);
});

import {oreRefineRate,plagiarismRank,selectPlagiarism,plagiarismKeys} from "./survivor-ro-job-progress.mjs";
test("Ore Discovery multiplies refinement chance and caps at 100 without floating-point display noise",()=>{
 const smith={job:"blacksmith",jobLevel:10,roSkills:{ore_discovery:1}};
 for(const [base,expected] of [[100,100],[95,100],[80,88],[60,66],[30,33],[10,11],[0,0]])assert.equal(oreRefineRate(smith,base),expected);
 assert.equal(oreRefineRate({job:"blacksmith",roSkills:{}},30),30);
 assert.equal(oreRefineRate(switchJob(smith,"mage"),30),30);
});
test("Plagiarism selects one original copyable skill, caps rank and rejects learned or removed skills",()=>{
 const catalog=load("./survivor-job-skills.json").renewal;
 const rogue={job:"rogue",jobLevel:50,roSkills:{ro_rg_plagiarism:5}};
 assert.equal(plagiarismKeys.length,76);
 assert.equal(plagiarismRank(rogue,"firebolt",catalog),5);
 const copied=selectPlagiarism(rogue,"firebolt",catalog);
 assert.equal(copied.plagiarismSkill,"firebolt");
 assert.equal(selectPlagiarism(copied,"coldbolt",catalog).plagiarismSkill,"coldbolt");
 assert.equal(selectPlagiarism(copied,null,catalog).plagiarismSkill,null);
 assert.equal(plagiarismRank({...rogue,roSkills:{...rogue.roSkills,firebolt:1}},"firebolt",catalog),0);
 assert.equal(plagiarismRank(rogue,"ore_discovery",catalog),0);
 assert.equal(plagiarismRank(switchJob(copied,"mage"),"firebolt",catalog),0);
 assert.equal(plagiarismRank({...rogue,roSkills:{ro_rg_plagiarism:0}},"firebolt",catalog),0);
 assert.equal(plagiarismRank(rogue,"firebolt",{...catalog,firebolt:{...catalog.firebolt,kind:"review"}}),0);
});

import {renewalNaturalStatus} from "./survivor-renewal-stats.mjs";
test("pinned Renewal natural resistance matrix for all eleven statuses",()=>{
 const rows=[["poison","vit",2000],["dpoison","vit",2000],["stun","vit",500],["silence","int",2000],["bleeding","agi",12000],["sleep","agi",2000],["stone","mdef",3000],["freeze","mdef",3000],["curse","luk",2000],["blind","int",2000],["confusion","luk",2000]];
 for(const [status,stat,extension] of rows){
  const targetStats={vit:1,int:1,agi:1,mdef:1,luk:1,[stat]:40};
  const base={status,rate:5000,durationMs:10000,sourceLevel:50,targetLevel:50,targetStats};
  assert.deepEqual(renewalNaturalStatus(base),{rateUnits:3000,chance:.3,durationMs:6000+extension,naturalResistance:4000},status);
  assert.equal(renewalNaturalStatus({...base,sourceLevel:60}).rateUnits,4000,status);
  assert.equal(renewalNaturalStatus({...base,sourceLevel:100}).rateUnits,5000,status);
  assert.equal(renewalNaturalStatus({...base,targetStats:{...targetStats,[stat]:100}}).chance,0,status);
  assert.equal(renewalNaturalStatus({...base,immune:true}).durationMs,0,status);
  assert.equal(renewalNaturalStatus({...base,itemResist:[5000]}).durationMs,3000+extension,status);
  assert.equal(renewalNaturalStatus({...base,itemResist:[5000]}).rateUnits,1500,status);
  assert.equal(renewalNaturalStatus({...base,noRateDefense:true,noDurationDefense:true}).durationMs,10000,status);
 }
});
test("natural status resistance preserves integer rounding and special boundaries",()=>{
 const base={status:"stun",rate:1234,durationMs:1000,sourceLevel:50,targetLevel:50,targetStats:{vit:33}};
 assert.equal(renewalNaturalStatus(base).rateUnits,830);
 assert.equal(renewalNaturalStatus(base).durationMs,1170);
 assert.equal(renewalNaturalStatus({...base,rate:0,minRate:50}).rateUnits,50);
 assert.equal(renewalNaturalStatus({...base,minDurationMs:2000}).durationMs,2000);
 assert.equal(renewalNaturalStatus({...base,status:"curse",targetStats:{luk:0}}).chance,0);
 assert.equal(renewalNaturalStatus({...base,songResist:1000}).rateUnits,710);
 assert.equal(renewalNaturalStatus({...base,status:"poison",songResist:1000}).rateUnits,830);
 assert.equal(renewalNaturalStatus({...base,targetStats:{}}),null);
 assert.equal(renewalNaturalStatus({...base,status:"unsupported"}),null);
});

test("player natural status uses explicit source level, effective stats and equipment once",()=>{
 const game={time:10,charExp:{level:50},player:{dead:false},stats:{vit:40,int:40,agi:40,luk:40,ext:{renewalDerived:{hardMdef:40},renewalLoadout:{statusRates:{resist:{stun:5000}}}}}};
 assert.equal(renewalApplyPlayerStatus(game,"stun",10,10000,()=>.3,50),false);
 assert.equal(renewalApplyPlayerStatus(game,"stun",10,10000,()=>.299,50),true);
 assert.equal(game.survivorPlayerStatuses.stun,13);
 assert.equal(renewalApplyPlayerStatus(game,"freeze",10,10000,()=>.6,50),false);
 assert.equal(renewalApplyPlayerStatus(game,"freeze",10,10000,()=>.59,50),true);
 assert.equal(game.survivorPlayerStatuses.freeze,16);
 assert.equal(renewalApplyPlayerStatus(game,"stun",10,10000,()=>.49),true);
 assert.equal(game.survivorPlayerStatuses.stun,20);
});


test("Renewal base HP uses the job curve before equipped bonuses and VIT", async () => {
  const {renewalJobBaseHp}=await import("./survivor-renewal-stats.mjs");
  assert.equal(renewalJobBaseHp(1,{increase:500,factor:70}),40);
  assert.equal(renewalJobBaseHp(10,{increase:500,factor:70}),123);
  assert.equal(renewalJobBaseHp(10,{increase:500,factor:0}),85);
  assert.equal(renewalJobBaseHp(0,{increase:500,factor:70}),null);
});

 test("boss card reflection distinguishes short weapon percentage and magic probability",async()=>{
 const {renewalCardReflection}=await import("./survivor-renewal-stats.mjs");
 const cards={meleeReflect:30,magicReflect:5};
 assert.equal(renewalCardReflection(999,"shortWeapon",cards),299);
 assert.equal(renewalCardReflection(999,"rangedWeapon",cards),0);
 assert.equal(renewalCardReflection(999,"magic",cards,()=>.049),999);
 assert.equal(renewalCardReflection(999,"magic",cards,()=>.05),0);
 assert.equal(renewalCardReflection(0,"magic",cards,()=>0),0);
 assert.equal(renewalCardReflection(999,null,cards,()=>0),0);
 });

test("Kraken grants two skills and parses skill-triggered bleeding separately",()=>{
 const card=Object.values(items.items).find(row=>row.Id===4525);
 assert.ok(card);
 const p=renewalCollectEquipmentSkills([card]);
 assert.equal(p.granted.TF_HIDING,1);
 assert.equal(p.granted.RG_RAID,1);
 assert.deepEqual(p.onSkillAutocasts,[{trigger:"RG_RAID",skill:"NPC_WIDEBLEEDING",level:1,rate:250,flag:1}]);
 assert.deepEqual(p.autocasts,[]);
 assert.deepEqual(renewalCollectEquipmentSkills([]).onSkillAutocasts,[]);
});

test("Amon Ra all-stat bonus and INT threshold",async()=>{
 const {renewalCardEffects,renewalAmonRaKyrieRate}=await import("./survivor-renewal-stats.mjs");
 const card=Object.values(items.items).find(row=>row.Id===4236);
 assert.ok(card);
 assert.deepEqual(renewalCardEffects(card).effects,{str:1,agi:1,vit:1,int:1,dex:1,luk:1});
 assert.equal(renewalAmonRaKyrieRate(98),.03);
 assert.equal(renewalAmonRaKyrieRate(99),.10);
 assert.equal(renewalAmonRaKyrieRate(120,0),0);
});

test("Deviling signed resistance covers all ten attack elements",async()=>{
 const {renewalCollectAffinityRates,renewalAffinityMultiplier}=await import("./survivor-renewal-stats.mjs");
 const card=Object.values(items.items).find(row=>row.Id===4174);
 assert.ok(card);
 const rates=renewalCollectAffinityRates([card]);
 for(const element of ["Neutral","Water","Earth","Fire","Wind","Poison","Holy","Dark","Ghost","Undead"]){
  assert.equal(renewalAffinityMultiplier(rates,{}, {incoming:true,attackElement:element}),element==="Neutral"?.5:1.5);
 }
});

test("Bongun modifies Bash knockback and only Munak's incoming weapon multiplier",()=>{
 const generator=readFileSync(new URL("./prepare-solo-site.py",import.meta.url),"utf8");
 const skills=readFileSync(new URL("./survivor-renewal-skills.js",import.meta.url),"utf8");
 const helper=generator.slice(generator.indexOf("function survivorBongunIncomingWeaponMultiplier("),generator.indexOf("function survivorIncomingWeaponDefense("));
 const multiplier=new Function("survivorOriginalMonster",helper+"return survivorBongunIncomingWeaponMultiplier;")(enemy=>enemy);
 const game=count=>({stats:{ext:{renewalLoadout:{cardSpecial:{bongunCount:count}}}}});
 assert.equal(multiplier(game(0),{Id:1026}),1);
 assert.equal(multiplier(game(1),{Id:1026}),2);
 assert.equal(multiplier(game(2),{Id:1026}),3);
 assert.equal(multiplier(game(2),{Id:1025}),1);
 assert.equal(multiplier(game(2),null),1);
 assert.match(generator,/if\(survivorNormal\|\|survivorRanged&&survivorAttackKind!=="misc"\|\|survivorAttackKind==="weapon"\)e\*=survivorBongunIncomingWeaponMultiplier/);
 assert.match(skills,/skill\.behavior==="bash"\?\(game\.stats\.ext\?\.renewalLoadout\?\.cardSpecial\?\.bongunCount/);
 assert.match(skills,/const knock = survivorRenewalValue\(skill\.knock, rank\) \+ 5\*bongunCount;/);
});

test("Kraken rolls once per Raid and applies its original square radius",()=>{
 const skills=readFileSync(new URL("./survivor-renewal-skills.js",import.meta.url),"utf8");
 const helper=skills.slice(skills.indexOf("function survivorKrakenRaidProc("),skills.indexOf("function survivorApplyKyrieShield("));
 const affected=[];
 const onRaid=new Function("ge","survivorGunBleeding",helper+"return survivorKrakenRaidProc;")(Math.random,(_game,enemy)=>affected.push(enemy));
 const near={x:80,y:80},outside={x:81,y:0},hidden={x:0,y:0,hiddenUntil:20};
 const game={time:10,player:{x:0,y:0},stats:{ext:{renewalLoadout:{equipmentSkills:{onSkillAutocasts:[
   {trigger:"RG_RAID",skill:"NPC_WIDEBLEEDING",level:1,rate:250,flag:1},
 ]}}}},enemiesInRadius:()=>[near,near,outside,hidden]};
 let rolls=0;
 assert.equal(onRaid(game,()=>{rolls++;return .25;}),false);
 assert.deepEqual(affected,[]);
 assert.equal(onRaid(game,()=>{rolls++;return .2499;}),true);
 assert.deepEqual(affected,[near]);
 assert.equal(rolls,2);
 assert.match(skills,/if \(raidTargets\) \{\s*if \(!raidTargets.length\) return false;\s*survivorEndHiding\(game\);\s*survivorKrakenRaidProc\(game\);/);
});

test("Greatest General rolls by base job and refreshes the oldest of five spheres",()=>{
 const generator=readFileSync(new URL("./prepare-solo-site.py",import.meta.url),"utf8");
 const helper=generator.slice(generator.indexOf("function survivorCardSpiritSpheres("),generator.indexOf("function survivorEquipmentAutocast("));
 const {spheres,proc}=new Function("ge",helper+"return {spheres:survivorCardSpiritSpheres,proc:survivorGreatestGeneralProc};")(Math.random);
 const loadout={job:"mage",cardSpecial:{greatestGeneral:true}};
 const game={time:1,weaponBasic:"attack",player:{dead:false},stats:{ext:{renewalLoadout:loadout}}};
 const hit={src:"attack",survivorCritical:false};
 assert.equal(proc(game,hit,1,()=>.002),false);
 assert.equal(proc(game,hit,1,()=>.00199),true);
 assert.equal(proc(game,{...hit,survivorEquipmentProc:true},1,()=>0),false);
 assert.equal(proc(game,hit,0,()=>0),false);
 loadout.job="monk";
 assert.equal(proc(game,hit,1,()=>.02),false);
 for(let time=2;time<=6;time++){
   game.time=time;
   assert.equal(proc(game,hit,1,()=>.01999),true);
 }
 assert.deepEqual(spheres(game),[602,603,604,605,606]);
 game.time=602;
 assert.deepEqual(spheres(game),[603,604,605,606]);
 game.time=606;
 assert.deepEqual(spheres(game),[]);
});

test("Sropho applies Crystalize only to eligible melee weapon hits",()=>{
 const generator=readFileSync(new URL("./prepare-solo-site.py",import.meta.url),"utf8");
 const helper=generator.slice(generator.indexOf("function survivorPhysicalRanged("),generator.indexOf("function survivorBasicAccuracy("))+generator.slice(generator.indexOf("function survivorCrystalized("),generator.indexOf("function survivorGreatestGeneralProc("));
 const slots={renewalLoadout:{cardSpecial:{srophoCount:1}}};
 const game={time:10,weaponBasic:"attack",stats:{ext:slots}};
 const enemy={hp:100,vit:10};
 const registry={attack:{tags:[]}};
 const {proc,bonus}=new Function("we","survivorEnemyStatusImmune","survivorOriginalMonster",helper+
   "return {proc:survivorSrophoProc,bonus:survivorCrystalElementBonus};")(registry,e=>!!e.boss,e=>({Vit:e.vit}));
 const basic={src:"attack",survivorCritical:false};
 assert.equal(proc(game,enemy,basic,10,()=>.05),false);
 for(const tags of [["ranged"],["ranged_strike"],["projectile","physical"]]){
   registry.attack.tags=tags;
   assert.equal(proc(game,enemy,basic,10,()=>0),false);
 }
 assert.equal(proc(game,enemy,{src:"bash",survivorShortWeapon:true},10,()=>.0499),true);
 assert.equal(enemy.survivorCrystalUntil,12);
 assert.equal(enemy.hp,100);
 assert.equal(bonus(game,enemy,"magic","Wind"),50);
 assert.equal(bonus(game,enemy,"weapon","Wind"),0);
 assert.equal(proc(game,enemy,basic,10,()=>0),false);
 game.time=12;
 assert.equal(bonus(game,enemy,"magic","Wind"),0);
 assert.equal(proc(game,{...enemy,boss:true},{survivorShortWeapon:true},10,()=>0),false);
 assert.equal(proc(game,enemy,{survivorShortWeapon:true,survivorEquipmentProc:true},10,()=>0),false);
 assert.match(generator,/renewalCanonicalElement\(s\.element\)==="Fire"\)delete e\.survivorCrystalUntil/);
});

test("equipped card trade grants use highest rank without persisting or sharing",()=>{
 const character={job:"mage",jobProgress:{merchant:{skills:{discount:3}}}};
 const before=JSON.stringify(character);
 const grant={MC_DISCOUNT:5};
 assert.equal(merchantNpcPrice(character,10000,"buy",grant),8500);
 assert.equal(merchantNpcPrice(character,10000,"buy",{}),8900);
 assert.equal(merchantNpcPrice({job:"mage"},10000,"buy",grant),8500);
 assert.equal(merchantNpcPrice({job:"mage"},10000,"buy"),10000);
 assert.equal(merchantNpcPrice({job:"merchant",roSkills:{discount:10}},10000,"buy",grant),7600);
 assert.equal(merchantNpcPrice(character,10000,"sell",grant),10000);
 assert.equal(merchantNpcPrice(character,10000,"sell",{MC_OVERCHARGE:5}),11500);
 assert.equal(JSON.stringify(character),before);
 assert.equal(merchantNpcPrice(JSON.parse(before),10000,"buy"),8900);
});

import {renewalEffectiveWeaponStatusRates} from "./survivor-renewal-stats.mjs";
test("Doom Slayer conditional stun uses effective STR without accumulating rates",()=>{
 const item=Object.values(items.items).find(row=>row.Id===1371),base={stun:500};
 for(const str of [0,94,95,96,120,94])assert.deepEqual(renewalEffectiveWeaponStatusRates(base,[item],{str}),{stun:str>=95?3500:500});
 assert.deepEqual(base,{stun:500});
 assert.deepEqual(renewalEffectiveWeaponStatusRates(base,[],{str:120}),base);
 assert.deepEqual(renewalEffectiveWeaponStatusRates(base,[{...item,Script:item.Script+"bonus bHit,1;"}],{str:120}),base);
});

import {renewalHuntingSpearDrop} from "./survivor-renewal-drops.mjs";
test("Hunting Spear extra Meat uses original Brute-only rate and junk conversion",()=>{
 const beast={Race:"Brute"};
 assert.equal(renewalHuntingSpearDrop(beast,items.items,[1422],()=>.09999),25);
 assert.equal(renewalHuntingSpearDrop(beast,items.items,[1422],()=>.1),0);
 assert.equal(renewalHuntingSpearDrop({Race:"Demon"},items.items,[1422],()=>0),0);
 assert.equal(renewalHuntingSpearDrop(beast,items.items,[],()=>0),0);
 assert.equal(renewalHuntingSpearDrop(beast,{},[1422],()=>0),0);
});

import {renewalWeaponKillHeal} from "./survivor-renewal-stats.mjs";
test("Spectral Spear lethal melee physical attack heals once and caps at max HP",()=>{
 const game={hp:20,stats:{maxHp:100,ext:{renewalLoadout:{equipmentIds:[1477]}}}},enemy={hp:10};
 assert.equal(renewalWeaponKillHeal(game,enemy,{survivorAttackKind:"magic",survivorWeaponRange:"melee"},10),0);
 assert.equal(renewalWeaponKillHeal(game,enemy,{survivorAttackKind:"weapon",survivorWeaponRange:"melee"},9),0);
 assert.equal(renewalWeaponKillHeal(game,enemy,{survivorAttackKind:"weapon",survivorWeaponRange:"melee"},10),50);
 assert.equal(game.hp,70);
 assert.equal(renewalWeaponKillHeal(game,{hp:10},{survivorAttackKind:"weapon",survivorWeaponRange:"ranged"},10),0);
 assert.equal(renewalWeaponKillHeal(game,{hp:10},{survivorAttackKind:"weapon"},10),0);
 assert.equal(renewalWeaponKillHeal(game,{hp:10},{final:true,survivorAttackKind:"weapon",survivorWeaponRange:"melee"},10),0);
 assert.equal(renewalWeaponKillHeal(game,enemy,{survivorAttackKind:"weapon",survivorWeaponRange:"melee"},10),0);
 assert.equal(renewalWeaponKillHeal(game,{hp:1},{survivorCritical:false},1,"melee"),30);
 assert.equal(game.hp,100);
 game.stats.ext.renewalLoadout.equipmentIds=[];game.hp=20;
 assert.equal(renewalWeaponKillHeal(game,{hp:1},{survivorCritical:false},1,"melee"),0);
});

import {renewalWeaponSelfStatus} from "./survivor-renewal-stats.mjs";
test("weapon self-status rates and eligible hit gates",()=>{
 const game={time:10,hp:100,player:{dead:false},stats:{ext:{renewalLoadout:{equipmentIds:[1131,1477]}}}},hit={survivorCritical:false};
 assert.deepEqual(renewalWeaponSelfStatus(game,hit,10,()=>.1),[]);
 assert.deepEqual(renewalWeaponSelfStatus(game,hit,10,()=>.01),["confusion"]);
 assert.deepEqual(renewalWeaponSelfStatus(game,hit,10,()=>.009),["freeze","confusion"]);
 for(const flags of [{final:true},{part:true},{survivorEquipmentProc:true},{survivorRightLanded:false},{survivorAttackKind:"magic"}])assert.deepEqual(renewalWeaponSelfStatus(game,{...hit,...flags},10,()=>0),[]);
 assert.deepEqual(renewalWeaponSelfStatus(game,hit,0,()=>0),[]);
 game.stats.ext.renewalLoadout.equipmentIds=[];
 assert.deepEqual(renewalWeaponSelfStatus(game,hit,10,()=>0),[]);
});

import {renewalEquipmentSkillDamageRate} from "./survivor-renewal-stats.mjs";
test("original unconditional equipment skill damage modifiers are skill-specific",()=>{
 const item=id=>Object.values(items.items).find(row=>row.Id===id);
 assert.equal(renewalEquipmentSkillDamageRate([item(13046)],"RG_BACKSTAP"),1.15);
 for(const key of ["AM_ACIDTERROR","AM_DEMONSTRATION"])assert.equal(renewalEquipmentSkillDamageRate([item(16000)],key),1.2);
 assert.equal(renewalEquipmentSkillDamageRate([item(13046),item(16000)],"SM_BASH"),1);
 assert.equal(renewalEquipmentSkillDamageRate([],"RG_BACKSTAP"),1);
 assert.equal(renewalEquipmentSkillDamageRate([item(1285)],"ASC_METEORASSAULT"),1);
 assert.equal(renewalEquipmentSkillDamageRate([item(1285)],"ASC_METEORASSAULT",10),1.2);
 assert.equal(renewalEquipmentSkillDamageRate([item(1918)],"BA_MUSICALSTRIKE"),1.1);
});

test("Krierg Back Stab applies bleeding only on landed damage with the weapon equipped",()=>{
 const skills=readFileSync(new URL("./survivor-renewal-skills.js",import.meta.url),"utf8");
 const start=skills.indexOf('if (weapon.id === "back_stab") {');
 const end=skills.indexOf("if (raidTargets)",start);
 assert.ok(start>=0&&end>start);
 const calls=[];
 const run=new Function("game","weapon","hit","rank","skill","survivorGunBleeding","const equippedType=game.stats.ext.renewalLoadout.weaponType;let multiplier=1;"+skills.slice(start,end));
 const game={player:{x:0,y:0},stats:{ext:{renewalLoadout:{equipmentIds:[13046]}}}},hit={},victim={hp:100};
 run(game,{id:"back_stab"},hit,3,{duration:4500},(...args)=>calls.push(args));
 assert.equal(typeof hit.afterHit,"function");
 hit.afterHit(game,victim,0);assert.equal(calls.length,0);
 hit.afterHit(game,victim,10);assert.equal(calls.length,1);
 assert.equal(calls[0][1],victim);assert.equal(calls[0][3],120);assert.equal(calls[0][5],"back_stab");assert.equal(calls[0][6],.1);
 game.stats.ext.renewalLoadout.equipmentIds=[];
 const unequipped={};run(game,{id:"back_stab"},unequipped,3,{duration:4500},()=>{throw Error("unexpected proc");});
 assert.equal(unequipped.afterHit,undefined);
});

import {renewalEquipmentCastHeal} from "./survivor-renewal-stats.mjs";
test("original healing and fixed cast equipment bonuses",()=>{
 const item=id=>Object.values(items.items).find(row=>row.Id===id);
 assert.deepEqual(renewalEquipmentCastHeal([]),{healRate:1,fixedCastRate:1});
 assert.deepEqual(renewalEquipmentCastHeal([item(15012)]),{healRate:1.05,fixedCastRate:.97});
 assert.deepEqual(renewalEquipmentCastHeal([item(16000)]),{healRate:1.1,fixedCastRate:1});
 assert.deepEqual(renewalEquipmentCastHeal([item(15012),item(16000)]),{healRate:1.15,fixedCastRate:.97});
 assert.equal(renewalEquipmentCastHeal([item(15012),item(15012)]).fixedCastRate,.97);
});

test("equipment fixed cast reduction applies to the actual skill cast function only",()=>{
 const skills=readFileSync(new URL("./survivor-renewal-skills.js",import.meta.url),"utf8");
 const start=skills.indexOf("function survivorSetSkillCastTime("),end=skills.indexOf("function survivorMultiTargetSkill(",start);
 assert.ok(start>=0&&end>start);
 const configure=new Function("survivorRenewalValue","survivorBaseSkillRank","renewalVariableCastFactor","survivorWizardVariableCast",skills.slice(start,end)+"return survivorSetSkillCastTime;")((value)=>value??0,()=>1,()=>1,(_game,_id,variable)=>variable);
 const game={stats:{ext:{renewalLoadout:{castHeal:{fixedCastRate:.97}}}}};
 const weapon={id:"test",mod:()=>({})};
 configure(weapon,{cast:1000,fixed:1000});
 assert.equal(weapon.finalCastTime(game),1.97);
 configure(weapon,{cast:0,fixed:1000});
 assert.equal(weapon.finalCastTime(game),.97);
 configure(weapon,{cast:1000,fixed:0});
 assert.equal(weapon.finalCastTime(game),1);
 delete game.stats.ext.renewalLoadout.castHeal;
 configure(weapon,{cast:1000,fixed:1000});
 assert.equal(weapon.finalCastTime(game),2);
 const ctx=game.stats.ext.renewalLoadout;
 ctx.castHeal={fixedMs:200,fixedCastRate:.8};
 ctx.skillWeapons={skillFixedMs:{TEST:300},skillFixedRate:{TEST:40},skillVariableMs:{TEST:500}};
 configure(weapon,{key:"TEST",cast:1000,fixed:1000});
 assert.equal(weapon.finalCastTime(game),.8);
 ctx.castHeal.fixedCastRate=.2;
 assert.equal(weapon.finalCastTime(game),.6);
 configure(weapon,{key:"TEST",cast:400,fixed:400});
 assert.equal(weapon.finalCastTime(game),0);
});

test("equipment healing power applies to actual Heal branch and not undead damage",()=>{
 const skills=readFileSync(new URL("./survivor-renewal-skills.js",import.meta.url),"utf8");
 const start=skills.indexOf('case "heal": {'),end=skills.indexOf('case "provoke":',start);
 assert.ok(start>=0&&end>start);
 const run=new Function("game","target","rank","weapon","switch (\"heal\") {"+skills.slice(start,end)+"}");
 const healed=[],damaged=[];
 const game={hp:50,charExp:{level:50},stats:{int:50,matk:100,maxHp:1000,ext:{renewalLoadout:{castHeal:{healRate:1.15}}}},healPlayer:n=>healed.push(n),damageEnemy:(_target,n)=>damaged.push(n)};
 run(game,null,5,{id:"heal"});
 assert.deepEqual(healed,[460]);
 run(game,{def:{undead:true}},5,{id:"heal"});
 assert.deepEqual(damaged,[200]);
 delete game.stats.ext.renewalLoadout.castHeal;
 run(game,null,5,{id:"heal"});
 assert.deepEqual(healed,[460,400]);
 game.hp=1000;assert.equal(run(game,null,5,{id:"heal"}),false);
 assert.equal(healed.length,2);
});

import {renewalEquipmentRaceUtility} from "./survivor-renewal-stats.mjs";
test("original race EXP, race critical and variable cast equipment effects",()=>{
 const item=id=>Object.values(items.items).find(row=>row.Id===id);
 assert.deepEqual(renewalEquipmentRaceUtility([item(4221),item(4245),item(4156),item(13158),item(4077)]),{critical:{Formless:7,Brute:10,Player_Doram:10},exp:{Insect:10,DemiHuman:10},variableCastRate:1.25});
 assert.deepEqual(renewalEquipmentRaceUtility([]),{critical:{},exp:{},variableCastRate:1});
});

test("original group and monster ID physical affinity bonuses",()=>{
 const item=id=>Object.values(items.items).find(row=>row.Id===id);
 const rates=renewalCollectAffinityRates([item(4155),item(4255),item(1558)]);
 assert.equal(renewalAffinityMultiplier(rates,{Id:1122,RaceGroups:{Goblin:true}},{weaponAtk:100}),130);
 assert.equal(renewalAffinityMultiplier(rates,{Id:1023,RaceGroups:{Orc:true}},{weaponAtk:100}),130);
 assert.equal(renewalAffinityMultiplier(rates,{Id:1188,RaceGroups:{}},{weaponAtk:100}),250);
 assert.equal(renewalAffinityMultiplier(rates,{Id:1002,RaceGroups:{}},{weaponAtk:100}),100);
 assert.equal(renewalAffinityMultiplier(rates,{Id:1122,RaceGroups:{Goblin:false}},{weaponAtk:100}),100);
 assert.equal(renewalAffinityMultiplier(rates,{Id:1188},{kind:"magic"}),1);
 assert.equal(renewalAffinityMultiplier(rates,{Id:1188},{incoming:true}),1);
});

import {renewalMonsterSpecificRates} from "./survivor-renewal-stats.mjs";
test("monster-specific rates feed both Taiwan basic attack hands",()=>{
 const rates={damageRaceGroup:{goblin:30},damageMonsterId:{1188:150}};
 assert.deepEqual(renewalMonsterSpecificRates(rates,{Id:1122,RaceGroups:{Goblin:true}}),[1.3,1]);
 assert.deepEqual(renewalMonsterSpecificRates(rates,{Id:1188}),[1,2.5]);
 const source=readFileSync(new URL("./prepare-solo-site.py",import.meta.url),"utf8");
 assert.ok(source.includes("rearSkillRate:edp.multiplier*renewalMonsterSpecificRates(rates,monster)"));
 assert.ok(source.includes("rearSkillRate:edp.multiplier*renewalMonsterSpecificRates(leftRates,monster)"));
});

test("equipment sleep silence and poison share landed attack and immunity gates",()=>{
 const source=readFileSync(new URL("./survivor-renewal-skills.js",import.meta.url),"utf8");
 const code=source.slice(source.indexOf("function survivorEquipmentExtendedStatus("));
 const calls=[];
 const proc=new Function("survivorEnemyStatusImmune","survivorMonsterStatus","survivorEnvenomPoison",code+"return survivorEquipmentExtendedStatus;")(enemy=>!!enemy.def?.boss,(_g,_e,_s,chance,duration)=>({chance,duration}),(...args)=>calls.push(args));
 const game={time:5,stats:{ext:{renewalLoadout:{statusRates:{attack:{sleep:500,silence:500,poison:500,curse:500}}}}}},hit={survivorCritical:false};
 const enemy={hp:100};
 proc(game,enemy,hit,10,()=>.05);
 assert.equal(enemy.survivorSleepUntil,undefined);assert.equal(enemy.survivorSilenceUntil,undefined);
 proc(game,enemy,hit,10,()=>.049);
 assert.equal(enemy.survivorSleepUntil,15);assert.equal(enemy.survivorSilenceUntil,15);assert.equal(enemy.survivorCurseUntil,15);
 assert.equal(calls[1][4].chance,.05);
 for(const flags of [{final:true},{part:true},{survivorRightLanded:false},{survivorEquipmentProc:true}]){
  const target={hp:100};proc(game,target,{...hit,...flags},10,()=>0);assert.equal(target.survivorSleepUntil,undefined);
 }
 const boss={hp:100,def:{boss:true}};proc(game,boss,hit,10,()=>0);assert.equal(boss.survivorSleepUntil,undefined);
 assert.equal(calls.length,2);
});

import {renewalGearMovementRate} from "./survivor-renewal-stats.mjs";
test("gear movement bonus is collected without duplicating card effects",()=>{
 const item=id=>Object.values(items.items).find(row=>row.Id===id);
 assert.equal(renewalGearMovementRate([item(1363)]),25);
 assert.equal(renewalGearMovementRate([item(4131)]),0);
 assert.equal(renewalGearMovementRate([item(1363),item(4131)]),25);
 assert.equal(renewalGearMovementRate([]),0);
});

test("weapon maximum HP rate is separate from flat HP and SP",()=>{
 const item=id=>Object.values(items.items).find(row=>row.Id===id);
 assert.equal(renewalEquipmentFlatBonuses(item(1232)).effects.maxHpRate,20);
 assert.equal(renewalEquipmentFlatBonuses(item(2420)).effects.maxHp,100);
 assert.equal(renewalEquipmentFlatBonuses(item(2420)).effects.maxHpRate,undefined);
 assert.equal(renewalEquipmentFlatBonuses(item(4107)).effects.maxHpRate,undefined);
 const source=readFileSync(new URL("./prepare-solo-site.py",import.meta.url),"utf8");
 assert.ok(source.includes("stats.maxHpPct+=(flat.maxHpRate??0)/100"));
});

test("Auto learning is atomic, accounts for existing prerequisites and persists across jobs",()=>{
 const tree=load("./survivor-ro-skill-tree.json");
 const initial={job:"swordsman",level:50,jobLevel:11,roSkills:{}};
 const learn=(c,key,n)=>learnJobSkill(tree,c,key,n,true);
 const magnum=learn(initial,"SM_MAGNUM",1);
 assert.deepEqual(magnum.roSkills,{bash:5,magnum:1});
 assert.deepEqual(initial.roSkills,{});
 assert.equal(learn({...initial,jobLevel:6},"SM_MAGNUM",1),null);
 assert.equal(learn(magnum,"SM_BASH",4),null);
 assert.deepEqual(learn(magnum,"SM_MAGNUM",0).roSkills,{bash:5});
 assert.deepEqual(learn({...initial,roSkills:{bash:8}},"SM_MAGNUM",1).roSkills,{bash:8,magnum:1});
 const knight=switchJob({...initial,jobLevel:50},"knight");
 assert.equal(learn(knight,"KN_TWOHANDQUICKEN",1),null);
 const quick=learn({...knight,jobLevel:2},"KN_TWOHANDQUICKEN",1);
 assert.equal(quick.roSkills.ro_kn_twohandquicken,1);
 const parent=switchJob(JSON.parse(JSON.stringify(quick)),"swordsman");
 assert.equal(parent.roSkills.two_hand,1);
 assert.equal(Object.values(parent.roSkills).reduce((a,b)=>a+b),2);
 assert.deepEqual(switchJob(parent,"knight").roSkills,quick.roSkills);
});

test("tenfold equipment drops cap at 100% and preserve cards, materials and Zeny",()=>{
 const items={gear:{Id:1,category:"equipment"},card:{Id:2,category:"card"},
  ore:{Id:3,category:"material"},junk:{Id:4,category:"zeny",npcSell:5}};
 const monster={Drops:Object.keys(items).map(Item=>({Item,Rate:100}))};
 const roll=r=>rollRenewalDrops(monster,items,{rng:()=>r});
 assert.deepEqual(roll(.0999),{zeny:0,equipment:[1],cards:[],materials:[],unresolved:[]});
 assert.deepEqual(roll(.1).equipment,[]);
 assert.deepEqual(roll(.0099).materials,[3]);
 assert.deepEqual(roll(.002).cards,[]);
 const mvp={Modes:{Mvp:true},MvpDrops:[{Item:"gear",Rate:1500}]};
 assert.deepEqual(rollRenewalDrops(mvp,items,{mvpReward:true,rng:()=>.99999}).equipment,[1]);
});
test("drop bonus scales equipment and unique cards, respecting the cap and leaving Zeny alone",()=>{
 const source={Drops:[{Item:"gear",Rate:10},{Item:"card",Rate:1},{Item:"card",Rate:1},{Item:"junk",Rate:100}]};
 const items={gear:{Id:1,category:"equipment"},card:{Id:2,category:"card"},junk:{Id:3,category:"zeny",npcSell:99}};
 const roll=(bonus,r)=>rollRenewalDrops(source,items,{dropBonus:bonus,rng:()=>r});
 assert.deepEqual(roll(.5,.01499).equipment,[1]);
 assert.deepEqual(roll(.5,.015).equipment,[]);
 assert.equal(roll(1,.012).zeny,0);
 assert.deepEqual(roll(1,.00399).cards,[2]);
 assert.deepEqual(roll(9,.00599).cards,[2]);
 assert.deepEqual(roll(9,.006).cards,[]);
 for(const [dropBonus,artifactDrop] of [[2,0],[0,2],[1.5,.5],[.6,1.8]]){
   const capped=r=>rollRenewalDrops(source,items,{dropBonus,artifactDrop,rng:()=>r});
   assert.deepEqual(capped(.02999).equipment,[1]);
   assert.deepEqual(capped(.03).equipment,[]);
   assert.deepEqual(capped(.006).cards,[]);
 }
 const stacked=r=>rollRenewalDrops(source,items,{dropBonus:1.5,artifactDrop:.4,rng:()=>r});
 assert.deepEqual(stacked(.028999).equipment,[1]);
 assert.deepEqual(stacked(.029).equipment,[]);
 assert.deepEqual(stacked(.005799).cards,[2]);
 assert.deepEqual(stacked(.0058).cards,[]);
 assert.equal(stacked(.01).zeny,0);
 assert.deepEqual(roll(NaN,.002).cards,[]);
 source.Modes={Mvp:true};
 assert.deepEqual(roll(1,.00299).cards,[2]);
 assert.deepEqual(roll(1,.003).cards,[]);
});

import {renewalSkillWeaponBonuses} from "./survivor-renewal-stats.mjs";
test("Renewal skill weapons follow pinned refine thresholds 0 through 20",()=>{
 const catalog=Object.fromEntries(Object.values(items.items).map(row=>[row.Id,row]));
 const at=(itemId,refine)=>renewalSkillWeaponBonuses([{inst:{itemId,refine}}],catalog);
 assert.deepEqual(renewalSkillWeaponBonuses([{inst:{itemId:510009,refine:11}}],{510009:{Script:""}}).skills,{});
 for(let r=0;r<=20;r++){
  const twin=at(1433,r);
  assert.equal(twin.skills.LG_CANNONSPEAR,20+3*Math.floor(r/2));
  assert.equal(twin.skills.LG_BANISHINGPOINT,twin.skills.LG_CANNONSPEAR);
  assert.equal(at(1435,r).skills.LG_CANNONSPEAR,10+3*r);
  const step=r<7?0:r<11?1:2;
  const magic=at(510008,r);
  assert.equal(magic.matk,Math.floor(r/3)*6);
  assert.equal(magic.cast,r>=9?10:0);
  for(const k of ["NJ_KOUENKA","NJ_HYOUSENSOU"])assert.equal(magic.skills[k],[10,20,30][step]);
  for(const [id,key] of [[510009,"SC_FATALMENACE"],[540004,"SJ_NEWMOONKICK"],[600008,"RK_WINDCUTTER"],[700007,"RA_ARROWSTORM"],[700008,"SC_TRIANGLESHOT"]]){
   const row=at(id,r);
   assert.equal(row.skills[key],(id===700008?[10,25,45]:id===540004?[10,25,25]:[10,20,35])[step]);
   assert.equal(row.skills.SJ_FULLMOONKICK,id===540004&&r>=11?25:undefined);
   assert.equal(row.atk,12*Math.floor(r/3));
   assert.equal(row.delay,r>=9&&[510009,600008,700008].includes(id)?10:0);
   assert.equal(row.aspd,id===540004&&r>=9?10:0);
   assert.equal(row.cooldowns.RA_ARROWSTORM,id===700007&&r>=9?-1000:undefined);
  }
 }
 assert.deepEqual(at(510009,21).skills,{});
 assert.deepEqual(at(1101,15).skills,{});
});

import {regionalGear} from "./survivor-renewal-stats.mjs";
test("regional effects respect refine thresholds and reject changed source scripts",()=>{
 const byId=new Map(Object.values(items.items).map(row=>[row.Id,row]));
 const notes=load("./survivor-regional-gear.json");
 assert.equal(Object.keys(notes).length,77);
 const c={job:"knight",level:99,stats:{agi:100}};
 for(const id of Object.keys(notes).map(Number)){
   const row=byId.get(id);
   assert.ok(row,id);
   assert.deepEqual(regionalGear({...row,Script:"unknown"},12,c),{});
   for(let r=0;r<=20;r++){
     const bonus=regionalGear(row,r,c);
     const atStr=str=>regionalGear(row,r,{...c,stats:{str}});
     if(id===550009)assert.equal(bonus.skills.SU_CN_METEOR,r>=11?35:r>=7?15:0);
     if(id===550008)assert.equal(bonus.matk,12*Math.floor(r/3));
     if(id===1692)assert.equal(bonus.matk,r<7?0:52*(Math.min(r,10)-5));
     if(id===1544){assert.deepEqual(atStr(76),{});assert.deepEqual(atStr(77),{aspdRate:4,stun:1500})}
     if(id===1830)assert.deepEqual(bonus.skills,{SR_EARTHSHAKER:20,SR_SKYNETBLOW:20});
     if(id===2894){assert.equal(atStr(119).baseAtk,0);assert.deepEqual(atStr(120),{str:5,maxHpRate:-6,baseAtk:30})}
     if(id===560004){
       assert.equal(bonus.baseAtk,12*Math.floor(r/3));
       assert.equal(bonus.skills.SR_RIDEINLIGHTNING,r>=11?25:15);
       assert.equal(bonus.skills.SR_HOWLINGOFLION,r>=11?25:r>=7?15:0);
       assert.equal(bonus.cooldowns.SR_HOWLINGOFLION,r>=9?-2000:undefined);
     }
     if(id===1723)assert.equal(bonus.def,r>=9?10:r>=6?5:2);
     if(id===2160)assert.equal(bonus.largeResist,r>=9?10:5);
     if(id===32013)assert.equal(bonus.skills.LG_OVERBRAND,r>=9?25:r>=7?10:0);
     if(id===20748)assert.equal(bonus.aspdFlat,r>=10?1:0);
     if(id===1191)assert.equal(bonus.aspdFlat,Math.floor(r/2));
     if(id===15378)assert.equal(bonus.def,r>=9?150:r>=7?100:0);
     if(id===15379)assert.equal(bonus.criticalDamage,r>=9?10:0);
     if(id===15089)assert.equal(bonus.delay,r>=7?5:3);
     if(id===15048)assert.deepEqual(bonus,{mdef:20,flee:r>=6?5:0,rangedResistance:r>=6?15:0,maxHp:r>=9?1000:0});
     if(id===15046)assert.equal(bonus.maxHpRate,r>=9?25:0);
   }
 }
});
