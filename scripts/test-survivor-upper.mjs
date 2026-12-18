import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import {upperSkillTree,upperRoutes,secondParents,learnJobSkill,switchJob} from './survivor-ro-job-progress.mjs';
import {validateSkillAllocation} from './survivor-ro-skill-tree.mjs';
const json=file=>JSON.parse(readFileSync(new URL(file,import.meta.url)));
const base=json('survivor-ro-skill-tree.json'),high=json('survivor-rebirth-skills.json').jobs,rows=json('survivor-upper.json');
let count=0;const checked=new Set();
for(const [route,[third,fourth]] of Object.entries(upperRoutes)){
 const parent=secondParents[route],emperor=route==="star_gladiator",job=emperor?third:route;
 const tree=structuredClone(base);
 if(emperor)tree.jobs[job]={skills:high[job],inherits:[parent,route]};
 else tree.jobs[job].skills.push(...high[job]);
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
 const full=upperSkillTree(tree,c,rows),all=full.jobs[job].skills;
 const unique=new Set(all.map(r=>r.key));
 assert.equal(unique.size,all.length);
 const early=upperSkillTree(tree,{...c,upperJob:emperor?undefined:third},rows);
 assert.ok(!early.jobs[job].skills.some(r=>r.tier===4));
 const set=all.filter(r=>r.tier);
 for(const row of set){
   checked.add(row.key);count++;
   const next=learnJobSkill(full,c,row.key,row.max,true);
   if(!next){console.error('unreachable',job,row.key,row.requires);process.exitCode=1;continue}
   assert.equal(next.roSkills[row.id],row.max);
   const restored=switchJob(switchJob(next,parent,!emperor),job,!emperor);
   assert.deepEqual(restored.roSkills,next.roSkills);
   for(const key of Object.keys(row.requires))if(unique.has(key))assert.equal(learnJobSkill(full,next,key,0,true),null);
   if(row.tier===4){
     assert.equal(learnJobSkill(early,c,row.key,1,true),null);
     assert.equal(learnJobSkill(full,{...c,jobLevel:1},row.key,1,true),null);
   }
 }
 const fourthSkills=set.filter(r=>r.tier===4);
 assert.ok(fourthSkills.some(r=>r.gain)&&fourthSkills.some(r=>r.cost));
 const invalid=validateSkillAllocation(full,job,Object.fromEntries(fourthSkills.map(r=>[r.key,r.max])),{[fourth]:60},275);
 if(fourthSkills.reduce((n,r)=>n+r.max,0)>59)assert.ok(invalid.errors.some(e=>e.reason==="points"&&e.job===fourth));
}
assert.deepEqual(checked,new Set(Object.keys(rows)));
assert.equal(count,306);
console.log('Checked',count,'route-specific skill paths');
