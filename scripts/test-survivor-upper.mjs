import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import {upperSkillTree,upperRoutes,secondParents,learnJobSkill,resetJobSkills,switchJob} from './survivor-ro-job-progress.mjs';
import {validateSkillAllocation} from './survivor-ro-skill-tree.mjs';
const json=file=>JSON.parse(readFileSync(new URL(file,import.meta.url)));
const base=json('survivor-ro-skill-tree.json'),high=json('survivor-rebirth-skills.json').jobs,rows=json('survivor-upper.json');
{
 const c={job:"crusader",jobLevel:50,roSkills:{auto_guard:2},jobProgress:{
  swordsman:{level:50,skills:{sword_mastery:5,two_hand:4,bash:5}},
  knight:{level:50,skills:{auto_counter:1}}
 }};
 const reset=resetJobSkills(base,c,"swordsman");
 assert.equal(reset.refunded,12);
 assert.equal(reset.retained,2);
 assert.deepEqual(reset.next.jobProgress.swordsman.skills,{sword_mastery:1,two_hand:1});
 assert.deepEqual(reset.next.jobProgress.knight,c.jobProgress.knight);
 assert.deepEqual(reset.next.roSkills,c.roSkills);
 assert.equal(c.jobProgress.swordsman.skills.bash,5);
 assert.equal(resetJobSkills(base,reset.next,"swordsman").refunded,0);
}
let count=0;const checked=new Set();
for(const [route,[third,fourth]] of Object.entries(upperRoutes)){
 const direct=!secondParents[route];
 const parent=direct?"mage":secondParents[route],emperor=route==="star_gladiator",job=emperor?third:route==="ninja_f"?"ninja":route;
 const tree=structuredClone(base);
 if(emperor)tree.jobs[job]={skills:high[job],inherits:[parent,route]};
 else if(high[job])tree.jobs[job].skills.push(...high[job]);
 if(route==="wizard"){
  const [recovery,estimate]=json('survivor-rebirth-skills.json').wizardPrereqs;
  tree.jobs.mage.skills.push(recovery);tree.jobs.wizard.skills.push(estimate);
 }
 if(route==="monk"){
  const [water,absorb]=json('survivor-rebirth-skills.json').prerequisites;
  tree.jobs.acolyte.skills.push(water);tree.jobs.monk.skills.push(absorb);
 }
 const progress={[parent]:{level:50,skills:{}},[route]:{level:emperor?50:60,skills:{}}};
 const c={level:275,job:route,jobLevel:60,priorJobLevel:70,emperor,advanced:!emperor,rebirthJob:emperor?undefined:route,rebirths:emperor?0:1,upperJob:fourth,[emperor?"jobProgress":"highProgress"]:progress};
 if(route==="soul_linker")Object.assign(c,{advanced:false,rebirthJob:undefined,priorJobLevel:50,jobProgress:progress});
 if(direct)Object.assign(c,{job,advanced:false,rebirthJob:undefined,jobProgress:{},priorJobLevel:job==="summoner"?60:job==="super_novice"?99:70,look:{gender:route==="ninja_f"?"f":"m"}});
 const full=upperSkillTree(tree,c,rows),all=full.jobs[job].skills;
 const unique=new Set(all.map(r=>r.key));
 assert.equal(unique.size,all.length);
 const early=upperSkillTree(tree,{...c,upperJob:emperor||route==="summoner"?undefined:third},rows);
 assert.ok(!early.jobs[job].skills.some(r=>r.tier===4));
 const set=all.filter(r=>r.tier);
 for(const row of set){
   if(rows[row.key])checked.add(row.key);count++;
   const next=learnJobSkill(full,c,row.key,row.max,true);
   if(!next){console.error('unreachable',job,row.key,row.requires);process.exitCode=1;continue}
   assert.equal(next.roSkills[row.id],row.max);
   if(!row.automatic){
     const reset=resetJobSkills(full,next,row.tier>2?row.owner:job);
     assert.ok(reset?.refunded>=row.max,row.key);
     assert.ok(!reset.next.roSkills[row.id],row.key);
     assert.equal(next.roSkills[row.id],row.max);
   }
   const restored=switchJob(switchJob(next,parent,c.advanced),job,c.advanced);
   assert.deepEqual(restored.roSkills,next.roSkills);
   for(const key of Object.keys(row.requires))if(unique.has(key))assert.equal(learnJobSkill(full,next,key,0,true),null);
   if(row.tier===4){
     assert.equal(learnJobSkill(early,c,row.key,1,true),null);
     assert.equal(learnJobSkill(full,{...c,jobLevel:1},row.key,1,true),null);
   }
 }
 const fourthSkills=set.filter(r=>r.tier===4);
 assert.ok(fourthSkills.every(r=>!("gain" in r)&&!("cost" in r)));
 const invalid=validateSkillAllocation(full,job,Object.fromEntries(fourthSkills.map(r=>[r.key,r.max])),{[fourth]:60},275);
 if(fourthSkills.reduce((n,r)=>n+r.max,0)>59)assert.ok(invalid.errors.some(e=>e.reason==="points"&&e.job===fourth));
}
assert.deepEqual(checked,new Set(Object.keys(rows)));
assert.equal(count,876);
assert.deepEqual(rows.HN_OVERCOMING_CRISIS.requires,{HN_SELFSTUDY_TATICS:5,HN_SELFSTUDY_SOCERY:5});
console.log('Checked',count,'route-specific skill paths');

import {remainingJobPoints,saveCurrentJob,progressionJob,promoteUpper} from './survivor-ro-job-progress.mjs';
const balances=(tree,c)=>remainingJobPoints(tree,progressionJob(c),saveCurrentJob(c));
{
 const first={job:"swordsman",level:99,jobLevel:40,roSkills:{bash:3}};
 const k=switchJob(first,"knight");
 assert.deepEqual(balances(base,k),{swordsman:36,knight:0});
 assert.equal(learnJobSkill(base,k,"KN_SPEARMASTERY",1,true),null);
 const more=learnJobSkill(base,k,"SM_BASH",4,true);
 assert.deepEqual(balances(base,more),{swordsman:35,knight:0});
 assert.deepEqual(more.roSkills,{});
 const back=switchJob(switchJob(JSON.parse(JSON.stringify(more)),"swordsman"),"knight");
 assert.deepEqual(balances(base,back),balances(base,more));
 const auto=learnJobSkill(base,{...back,jobLevel:2},"KN_TWOHANDQUICKEN",1,true);
 assert.equal(balances(base,auto).knight,0);
 assert.ok(balances(base,auto).swordsman<35);
 assert.equal(learnJobSkill(base,auto,"SM_TWOHAND",0),null);
 const other=switchJob(auto,"crusader");
 assert.equal(learnJobSkill(base,other,"SM_TWOHAND",0),null);
 const legacy={...k,jobProgress:{},localSecondJob:{base:"swordsman",baseJobLevel:40}};
 assert.deepEqual(balances(base,legacy),{swordsman:39,knight:0});
}
{
 const c={job:"wizard",level:265,jobLevel:70,advanced:true,rebirthJob:"wizard",rebirths:1,roSkills:{},highProgress:{mage:{level:50,skills:{}}}};
 const wl=promoteUpper(c,"warlock"),am=promoteUpper({...wl,jobLevel:70},"arch_mage");
 const full=upperSkillTree(base,am,rows);
 assert.deepEqual(balances(full,am),{mage:49,wizard:69,warlock:69,arch_mage:0});
 assert.equal(learnJobSkill(full,am,"AG_TWOHANDSTAFF",1,true),null);
 const mage=learnJobSkill(full,am,"MG_SIGHT",1);
 const wizard=learnJobSkill(full,mage,"WZ_SIGHTRASHER",1,true);
 const warlock=learnJobSkill(full,wizard,"WL_RADIUS",1,true);
 assert.deepEqual(balances(full,warlock),{mage:47,wizard:68,warlock:68,arch_mage:0});
 const returned=switchJob(switchJob(warlock,"mage",true),"wizard",true);
 assert.deepEqual(balances(full,returned),balances(full,warlock));
 const refunded=learnJobSkill(full,returned,"WL_RADIUS",0);
 assert.deepEqual(balances(full,refunded),{mage:47,wizard:68,warlock:69,arch_mage:0});
}
console.log("RETAINED_SKILL_POINTS_OK");
