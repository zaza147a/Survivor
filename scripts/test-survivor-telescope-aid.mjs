// rAthena 1c330583, novice/firstaid.cpp, skill.cpp and db/re/skill_db.yml.
import assert from "node:assert/strict";
import test from "node:test";
import {readFileSync} from "node:fs";
import {runInNewContext} from "node:vm";
import {capsuleGearEffects} from "./survivor-capsule.mjs";
import * as renewal from "./survivor-renewal-stats.mjs";

const read=file=>readFileSync(new URL(file,import.meta.url),"utf8");
const site=read("prepare-solo-site.py"),runtime=read("survivor-solo-runtime.js");
const id="ro_nv_firstaid",base=[410235,420194],lt=[410339,420343];
const q={...renewal,survivorSkillCatalog:JSON.parse(read("survivor-job-skills.json")),survivorUpperData:{},
 we:{bash:{kind:"weapon",create:()=>({mod:()=>({}),upgradeAspects:()=>[]})}},re:{icons:new Set()},survivorUi:{preferences:{}},
 survivorOriginalEquipment:{},survivorOriginalCards:{},survivorSkillTree:{jobs:{knight:{}}},
 zo:c=>c.items,inheritedSkills:()=>({}),runeActionSpeed:()=>1};
runInNewContext([
 read("survivor-skill-hp.js"),read("survivor-weapon-rules.js"),
 read("survivor-renewal-skills.js"),read("survivor-upper.js"),
 site.slice(site.indexOf("const survivorRunAspdCap="),site.indexOf("function survivorMvpWeaponPower(")),
 runtime.match(/function survivorActionInterval\(game\)\{[\s\S]*?\n\}/)[0],
 "survivorRegisterUpper();survivorApplyRenewalDefinitions(we);"
].join("\n"),q);

function setup(ids,carry=true){
 const c={id:"hero",job:"knight",level:200,items:ids.map(itemId=>({inst:{itemId,cards:[]}}))};
 const {extra}=capsuleGearEffects(c,c.items,{});
 const ctx={level:c.level,capsuleProcs:extra.procs,skillWeapons:{cooldowns:extra.cooldowns,delay:extra.delay}};
 q.survivorUi.preferences.supportDisabled={"hero-knight":carry?[]:[id]};
 const ranks=q.survivorConfiguredSupportRanks(c);
 const loadout={survivorSupportRanks:q.survivorSupportSelection(c,ranks)};
 const basic={id:"atk_sword",mod:()=>({})};
 const g={ranks,loadout,time:1,basicAttack:basic.id,slots:[basic.id],weapons:[basic],
   hp:699,stats:{maxHp:1000,int:85,matk:900,ext:{renewalLoadout:ctx,renewalDerived:{equipmentAspd:190}}},
   player:{x:60,y:15},healPlayer(n){this.hp+=n},
   addWeapon(key){this.weapons.push(q.we[key].create());this.slots.push(key)}};
 q.survivorEquipLoadoutSupports(g);
 q.survivorAttachRecovery(g);
 return g;
}
test("Only matching telescope and whistle grant carryable First Aid, with independent cooldown",()=>{
 for(const ids of [[],[base[0]],[lt[0]],[base[1]],[lt[1]],[base[0],lt[1]],[lt[0],base[1]]]){
  const g=setup(ids),w=q.we[id].create();
  assert.equal(g.ranks[id],undefined);
  assert.equal(w.finalCooldown(g),0);
  assert.equal(w.aim(g),null);
  assert.equal(w.fire(g,{kind:"self"}),false);
  assert.equal(g.hp,699);assert.equal(g.firstAidWall,undefined);
 }
 for(const ids of [base,lt,[...base].reverse(),[...lt].reverse()]){
  const g=setup(ids),off=setup(ids,false),[basic,w]=g.weapons;
  assert.equal(off.ranks[id],1);assert.equal(off.weapons.length,1);
  assert.equal(g.loadout.survivorSupportRanks[id],1);
  assert.equal(w.id,id);assert.equal(g.slots.includes(id),false);
  assert.equal(q.survivorAttackCard(id),false);assert.equal(q.survivorPersistentBuff(id),false);
  assert.equal(w.finalCooldown(g),5);assert.equal(w.finalCastTime(g),0);
  assert.match(q.we[id].desc(1),/暗之障壁 Lv.5/);
  g.hp=700;assert.equal(w.aim(g),null);assert.equal(g.survivorCanAttack(w),false);
  g.hp=699;
  // The support action may fire during basic attack recovery and does not lengthen it.
  g.survivorCommitAttack(basic);off.survivorCommitAttack(off.weapons[0]);
  assert.ok(g.survivorCanAttack(w));
  assert.ok(w.fire(g,w.aim(g)));g.survivorCommitAttack(w);
  assert.equal(g.hp,704);assert.equal(g.survivorPneuma,undefined);
  assert.equal(g.survivorAttackReadyAt,off.survivorAttackReadyAt);
  assert.equal(g.survivorSupportReadyAt,1.3);
  g.time=1.2;assert.ok(g.survivorCanAttack(basic));
 }
});
test("Lv.5 Safety Wall stays on its cell and expires by time, six melee hits or durability",()=>{
 const g=setup(lt),w=g.weapons[1];
 assert.ok(w.fire(g));
 const wall=g.firstAidWall;
 assert.deepEqual({...wall},{x:60,y:15,until:26,hits:6,hp:1500+65*(200+85)});
 const hit=(n=10,ranged=false,magic=false)=>q.upperIncoming(g,null,n,magic,!magic,ranged,!magic);
 assert.equal(hit(10,true),10);assert.equal(hit(10,false,true),10);
 g.player.x+=16;assert.equal(hit(),10);g.player.x-=16;
 assert.equal(wall.hits,6);
 for(let i=0;i<5;i++)assert.equal(hit(),0);
 g.time+=5;g.hp=600;assert.ok(w.fire(g));
 assert.equal(g.firstAidWall,wall);assert.equal(wall.hits,1);
 assert.equal(hit(),0);assert.equal(hit(),10);
 g.time+=5;g.stats.maxSp=123;assert.ok(w.fire(g));
 assert.equal(g.firstAidWall.hp,1500+65*285+123);
 assert.equal(hit(g.firstAidWall.hp),0);assert.equal(hit(),10);
 g.time+=5;assert.ok(w.fire(g));g.time+=25;assert.equal(hit(),10);
 g.survivorPneuma={...g.player,end:g.time+10,half:48};
 const old=g.firstAidWall,hp=g.hp;
 assert.ok(w.fire(g));assert.equal(g.hp,hp+5);assert.equal(g.firstAidWall,old);
});
