import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {switchJob,promoteUpper,upperPromotion,traitAllocation,renewalJobGrowth,canSwitchJob,upperSkillTree} from "./survivor-ro-job-progress.mjs";
import {baseCap,jobCap,jobCost} from "./survivor-renewal-experience.mjs";
import {capsuleGearEffects} from "./survivor-capsule.mjs";
import {enchantApply,enchantSlots} from "./survivor-enchant.mjs";
const data=name=>JSON.parse(readFileSync(new URL("survivor-"+name+".json",import.meta.url)));
const hp=data("renewal-hp").jobs,tree=data("ro-skill-tree"),upper=data("upper");
const start={job:"mage",level:1,jobLevel:11,jobProgress:{},stats:{},equipped:{}};
test("Direct super novice switch, no novice or 45/10 gate",()=>{
 assert.equal(canSwitchJob("novice"),false);
 assert.equal(canSwitchJob("super_novice"),true);
 const c=switchJob(start,"super_novice");
 assert.equal(c.level,1);
 assert.equal(jobCap(c),99);
 assert.equal(jobCost(98,c),1035400);
 assert.equal(renewalJobGrowth(c,hp).row.hp[0],40);
});
for(const [job,gender,third,fourth,limit] of [
 ["super_novice","f","super_novice_e","hyper_novice",99],
 ["ninja","m","kagerou","shinkiro",70],["ninja","f","oboro","shiranui",70]
])test(third+" and "+fourth+" promotion boundaries and save isolation",()=>{
 const c={...switchJob({...start,look:{gender}},job),level:99,jobLevel:limit,roSkills:job==="ninja"?{shuriken:1}:{bash:1},equipped:{weapon:"main"}};
 assert.equal(promoteUpper({...c,level:98},third),null);
 assert.equal(promoteUpper({...c,jobLevel:limit-1},third),null);
 assert.equal(promoteUpper(c,third==="kagerou"?"oboro":"kagerou"),null);
 const mid=promoteUpper(c,third);
 assert.equal(mid.priorJobLevel,limit);
 assert.equal(jobCap(mid),70);
 assert.equal(baseCap(mid),200);
 assert.equal(promoteUpper({...mid,level:199,jobLevel:70},fourth),null);
 assert.equal(promoteUpper({...mid,level:200,jobLevel:69},fourth),null);
 const end=promoteUpper({...mid,level:200,jobLevel:70},fourth);
 assert.equal(upperPromotion(end),null);
 assert.equal(jobCap(end),65);
 assert.equal(baseCap(end),285);
 assert.equal(traitAllocation(end).budget,7);
 const parked=switchJob(end,"mage");
 assert.deepEqual(parked.roSkills,{});
 const back=switchJob(JSON.parse(JSON.stringify(parked)),job);
 assert.deepEqual(back.roSkills,c.roSkills);
 assert.deepEqual(back.equipped,c.equipped);
 assert.equal(back.upperJob,fourth);
 const rows=upperSkillTree(tree,back,upper).jobs[job].skills;
 assert.ok(rows.some(s=>s.owner===fourth));
 assert.ok(rows.every(s=>!s.tier||s.tier===2||[third,fourth].includes(s.owner)));
});
test("TW job souls apply to either slot and scale every two refines",()=>{
 const db=data("enchants"),inst={itemId:480471};
 const ids=Object.keys(db.items).map(Number).filter(id=>id>=312238&&id<=312240||id===313387||id>=312266&&id<=312276||id>=312290&&id<=312299
  ||id>=312224&&id<=312227||id>=312251&&id<=312265||id>=312283&&id<=312289
  ||id>=313378&&id<=313380||id===313388||id===313389||id===313571||id===313572);
 assert.equal(ids.length,58);
 for(const id of ids)for(const slot of [1,2])for(const refine of [0,1,2,11,12,20]){
  assert.ok(enchantSlots(inst)[slot].some(path=>path.includes(id)),String(id));
  const enchantments=[];enchantments[slot]=id;
  const result={};
  enchantApply({},[{inst:{...inst,enchantments,refine}}],result);
  const keys=Object.keys(result.extra.skills);
  assert.equal(keys.length,id===312238?2:id===312261?3:1);
  for(const k of keys){
   assert.ok(upper[k]||k==="TR_ROSEBLOSSOM_ATK");
   assert.equal(result.extra.skills[k],2+Math.floor(refine/2));
  }
 }
});
test("Mine weapon skill and cooldown breakpoints, including A grade",()=>{
 globalThis.survivorMineWeapons=data("mine-weapons");
 for(const itemId of [13346,26215,500044,510050,510052,550055,580028,580034,650019,650029]){
  for(const refine of [0,6,7,8,9,10,11,12,14,20])for(const [grade,equipmentGrade] of ["","D","C","B","A"].entries()){
   const fx=capsuleGearEffects({},[{slot:"weapon",inst:{itemId,refine,equipmentGrade}}],{});
   const expected={skills:{},cooldowns:{}};
   for(const [min,g,type,key,value,step] of survivorMineWeapons[itemId].effects){
    if(!["SkillAtk","SkillCooldown"].includes(type)||refine<min||grade<g)continue;
    const n=value*(step?Math.floor(refine/step):1);
    const target=type==="SkillAtk"?expected.skills:expected.cooldowns;
    if(n)target[key]=(target[key]??0)+n;
   }
   for(const field of Object.keys(expected))assert.deepEqual(fx.extra[field]??{},expected[field],itemId+" "+refine+" "+equipmentGrade);
  }
 }
});
test("Expanded regional gear effects at refine and learned-rank thresholds",()=>{
 const fx=(itemId,refine,rank=10)=>capsuleGearEffects({capsuleRanks:{ro_wm_lesson:rank,dagger_throwing:rank}},[{slot:"weapon",inst:{itemId,refine}}],{});
 assert.deepEqual(fx(5119,0).stats,{str:1,agi:1,vit:1,int:1,dex:1,luk:1});
 assert.equal(fx(2521,0).extra.hpRecoveryRate,5);
 assert.equal(fx(1984,0).extra.skillVariableMs.WA_SWING_DANCE,2000);
 for(let r=0;r<=20;r++){
  const sword=fx(500007,r),bow=fx(700009,r).extra,whip=fx(580005,r).extra;
  assert.equal(sword.flat.aspdRate??0,r>=7?20:0);
  assert.equal(sword.flat.critical??0,2*Math.floor(r/3));
  assert.equal(sword.rates.meleeDamage??0,3*Math.floor(r/2));
  assert.equal(bow.skills.WM_SEVERE_RAINSTORM,r>=11?45:r>=7?25:10);
  assert.equal(bow.cooldowns?.WM_SEVERE_RAINSTORM??0,r>=9?-2500:0);
  assert.equal(bow.atk??0,12*Math.floor(r/3));
  assert.equal(whip.matk??0,8*Math.floor(r/3));
  assert.equal(whip.cast??0,r>=7?10:0);
  assert.equal(whip.cooldowns?.WM_METALICSOUND??0,r>=11?-2000:0);
  for(const id of ["WM_REVERBERATION","WM_METALICSOUND"])assert.equal(whip.skills[id],r>=9?25:10);
  const huuma=fx(650003,r).extra;
  assert.equal(huuma.skills.KO_HUUMARANKA,r>=11?35:15);
  assert.equal(huuma.skills.KO_JYUMONJIKIRI??0,r>=11?35:r>=7?15:0);
  assert.equal(huuma.cooldowns?.KO_HUUMARANKA??0,r>=9?-2000:0);
  assert.equal(huuma.cooldowns?.KO_JYUMONJIKIRI??0,r>=9?-1000:0);
  assert.equal(fx(13332,r).extra.skills.KO_HUUMARANKA,r>=9?40:20);
  for(const rank of [0,1,6,10]){
   assert.equal(fx(28721,r,rank).extra.skills?.KO_BAKURETSU??0,rank);
   const lesson=fx(26200,r,rank);
   assert.equal(lesson.flat.aspdFlat??0,r>=9?1:0);
   assert.equal(lesson.flat.aspdRate??0,rank);
   assert.equal(lesson.extra.atk??0,r>=7?5*rank:0);
  }
 }
});

import {runInNewContext} from "node:vm";
test("Support editor shows the old conflict and lets a player replace or remove a song",()=>{
 const src=name=>readFileSync(new URL("./survivor-"+name+".js",import.meta.url),"utf8");
 const ui=src("solo-runtime"),skills=src("renewal-skills");
 const a="ro_wa_swing_dance",b="ro_wa_symphony_of_lover",song="ro_tr_jawaii_serenade";
 const ranks={[a]:5,[b]:5,[song]:5};
 const we=Object.fromEntries(Object.values(upper).map(v=>[v.id,v]));
 const preferences={};
 const character={id:"1",job:"dancer"};
 const nodes=[];
 function make(tag){
  const n={tag,children:[],style:{},classList:{add(){}},append(...v){this.children.push(...v)},insertBefore(v){this.children.push(v)},setAttribute(k,v){this[k]=v},addEventListener(){}};
  nodes.push(n);return n;
 }
 const scope={document:{createElement:make},we,re:{icons:new Map()},yg:()=>({}),survivorConfiguredSupportRanks:()=>ranks,
  survivorSelfSongs:[],survivorUi:{preferences,update:patch=>Object.assign(preferences,patch)},Ju:()=>"舞孃",survivorCastHelp:"",
  survivorPersistentBuff:()=>true,survivorUsesSupportChannel:()=>true,survivorRenewalDescription:()=>"",survivorCastEditor:()=>make("button")};
 const render=runInNewContext(skills.slice(skills.indexOf("function survivorSupportPreferenceKey"),skills.indexOf("function survivorPersistentBuff"))+
  ui.slice(ui.indexOf("function survivorRenderSupportOptions"),ui.indexOf("function survivorAspectEditor"))+";survivorRenderSupportOptions",scope);
 function refresh(){
  nodes.length=0;render(character,null,make("help"),make("panel"),make("ol"),make("reset"),refresh);
 }
 function toggle(key,checked){
  const n=nodes.find(n=>n.type==="checkbox"&&n["aria-label"]==="攜帶 "+we[key].name);
  if(checked!==undefined){n.checked=checked;n.onchange()}
  return n.checked;
 }
 refresh();
 assert.ok(nodes.some(n=>n.tag==="strong"&&n.textContent.includes(we[a].name)&&n.textContent.includes(we[b].name)));
 assert.equal(toggle(a),true);assert.equal(toggle(b),false);
 toggle(b,true);assert.equal(toggle(a),false);assert.equal(toggle(b),true);
 assert.ok(!nodes.some(n=>n.tag==="strong"));
 toggle(b,false);assert.equal(toggle(a),false);assert.equal(toggle(b),false);assert.equal(toggle(song),true);
});
