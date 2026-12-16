import {validateSkillAllocation,effectiveSkillRanks,availableJobs,trySkillRank,planSkillRank} from "./survivor-ro-skill-tree.mjs";
// Independent permanent job progress. Base experience remains on the character.
export const firstJobs = Object.freeze(["swordsman","mage","archer","acolyte","thief","merchant","taekwon","ninja","gunslinger"]);
export const secondParents = Object.freeze({knight:"swordsman",crusader:"swordsman",wizard:"mage",sage:"mage",hunter:"archer",bard:"archer",dancer:"archer",priest:"acolyte",monk:"acolyte",assassin:"thief",rogue:"thief",blacksmith:"merchant",alchemist:"merchant",star_gladiator:"taekwon",soul_linker:"taekwon"});
export function canSwitchJob(job, progress={}) {
  if(firstJobs.includes(job)) return true;
  const parent=secondParents[job];
  return !!parent && (progress[parent]?.level??0)>=50;
}
export function initialJobProgress(job) {
  if(!firstJobs.includes(job)&&!Object.hasOwn(secondParents,job)) throw new Error("Unknown job");
  return {level:firstJobs.includes(job)?11:1,exp:0,skills:{},stats:null,equipment:null};
}
export function skillPoints(progress) {return Math.max(0,(progress?.level??1)-1);}
export function saveCurrentJob(character) {
  const old={...(character.advanced?character.highProgress:character.jobProgress)};
  const parent=secondParents[character.job], legacy=character.localSecondJob;
  // Preserve earned parent progress for saves promoted by the original client.
  if(!character.advanced&&parent&&!old[parent]&&legacy?.base===parent&&Number.isInteger(legacy.baseJobLevel)&&legacy.baseJobLevel>=50){
    old[parent]={...initialJobProgress(parent),level:legacy.baseJobLevel,exp:legacy.baseJobExp??0};
  }
  const previous=old[character.job]??initialJobProgress(character.job);
  const copy=character.job==="rogue"?{plagiarismSkill:character.plagiarismSkill}: {};
  return {...old,[character.job]:{...previous,...copy,level:character.jobLevel??previous.level,exp:character.jobExp??0,skills:structuredClone(character.roSkills??previous.skills),stats:structuredClone(character.stats??previous.stats),equipment:structuredClone(character.equipped??previous.equipment)}};
}
export const advancedNames=Object.freeze({
  swordsman:"進階劍士",thief:"進階盜賊",archer:"進階弓箭手",
  knight:"騎士領主",crusader:"聖殿十字軍",assassin:"十字刺客",rogue:"神行太保",hunter:"神射手"
});
export function rebirthRoutes(job){
  if(!Object.hasOwn(advancedNames,job))return [];
  return secondParents[job]?[job]:Object.keys(advancedNames).filter(id=>secondParents[id]===job);
}
export function advancedActive(c){
  return c?.rebirths===1 && c.advanced===true && Object.hasOwn(advancedNames,c.rebirthJob)
    && !!secondParents[c.rebirthJob] && [c.rebirthJob,secondParents[c.rebirthJob]].includes(c.job);
}
export function switchJob(character,target,advanced=false) {
  const saved={...character,[character.advanced?"highProgress":"jobProgress"]:saveCurrentJob(character)};
  const key=advanced?"highProgress":"jobProgress";
  const progress=saved[key]??{};
  if(advanced&&!advancedActive({...saved,advanced,job:target}))return null;
  if(!canSwitchJob(target,progress))return null;
  const next=progress[target]??{...initialJobProgress(target),...(advanced?{level:1}:{})};
  const protectedCopy=advanced&&next.skills?.ro_st_preserve>0;
  const plagiarismSkill=target==="rogue"?(protectedCopy||!advanced?next.plagiarismSkill:saved.jobProgress?.rogue?.plagiarismSkill):saved.plagiarismSkill;
  return {...saved,advanced,plagiarismSkill,job:target,jobLevel:next.level,jobExp:next.exp,roSkills:structuredClone(next.skills),
    stats:structuredClone(next.stats??{str:1,agi:1,vit:1,int:1,dex:1,luk:1}),equipped:structuredClone(next.equipment??{}),
    [key]:{...progress,[target]:next},promotion:undefined,spec:undefined};
}
export function rebirth(character,target){
  if(!canRebirth(character)||!rebirthRoutes(character.job).includes(target))return null;
  const parent=secondParents[target];
  const highProgress={[parent]:{...initialJobProgress(parent),level:1,stats:{...character.stats},equipment:{...character.equipped}}};
  return switchJob({...character,rebirths:1,rebirthJob:target,highProgress,talents:{}},parent,true);
}
export function inheritedSkills(character,tree) {
  const progress=saveCurrentJob(character);
  const parent=secondParents[character.job];
  const learned={...(parent?progress[parent]?.skills:{}),...progress[character.job]?.skills};
  if(!tree)return learned;
  const rows=availableJobs(tree,character.job).flatMap(id=>tree.jobs[id].skills);
  const ranks=effectiveSkillRanks(tree,character.job,Object.fromEntries(rows.map(r=>[r.key,learned[r.id]??0])));
  for(const row of rows)if(row.automatic){
    if(ranks[row.key])learned[row.id]=ranks[row.key];else delete learned[row.id];
  }
  return learned;
}

// Learned merchant trade skills are character-wide, not equipped combat skills.
// Read the saved merchant job (including unsaved current-job edits).
export function commonTradeSkills(character) {
  const saved=character?.jobProgress?.merchant?.skills??{};
  const merchant=character?.job==="merchant"?(character.roSkills??saved):saved;
  const rank=id=>Math.max(0,Math.min(10,Math.trunc(Number(merchant[id])||0)));
  return {discount:rank("discount"),overcharge:rank("overcharge")};
}
export function merchantTradePercent(rank) {
  const level=Math.max(0,Math.min(10,Math.trunc(Number(rank)||0)));
  return level===0?0:level===10?24:5+2*level;
}
export function merchantNpcPrice(character,price,direction,grants={}) {
  if(!Number.isSafeInteger(price)||price<0)throw new RangeError("Invalid NPC price");
  const skills=commonTradeSkills(character);
  if(direction!=="buy"&&direction!=="sell")throw new Error("Invalid trade direction");
  const rank=direction==="buy"?Math.max(skills.discount,Number(grants.MC_DISCOUNT)||0):Math.max(skills.overcharge,Number(grants.MC_OVERCHARGE)||0);
  const percent=merchantTradePercent(rank);
  return Math.floor(price*(100+(direction==="buy"?-percent:percent))/100);
}

/** Validate a permanent skill rank change using canonical tree keys, persist runtime IDs. */
export function learnJobSkill(tree,character,key,rank,auto=false) {
  const job=character.job, row=tree.jobs[job]?.skills.find(skill=>skill.key===key);
  if(!row||row.automatic||!Number.isInteger(rank)||rank<0||rank>row.max)return null;
  const progress=saveCurrentJob(character), allocation={}, levels={};
  for(const owner of availableJobs(tree,job)){
    levels[owner]=progress[owner]?.level??1;
    for(const skill of tree.jobs[owner].skills){
      const value=progress[owner]?.skills?.[skill.id]??0;
      if(value&&!skill.automatic)allocation[skill.key]=value;
    }
  }
  const next=(auto?planSkillRank:trySkillRank)(tree,job,allocation,levels,key,rank,character.level??1);
  if(!next)return null;
  // A high first-job refund must keep its saved second-job prerequisites valid.
  if(advancedActive(character)&&job!==character.rebirthJob&&rank<(allocation[key]??0)){
    const target=character.rebirthJob,child=progress[target];
    if(child){
      const combined={...next};
      for(const skill of tree.jobs[target].skills){
        if(child.skills?.[skill.id])combined[skill.key]=child.skills[skill.id];
      }
      if(!validateSkillAllocation(tree,target,combined,{...levels,[target]:child.level},character.level).valid)return null;
    }
  }
  for(const owner of availableJobs(tree,job)){
    const skills={...progress[owner]?.skills};
    let changed=false;
    for(const skill of tree.jobs[owner].skills){
      if(next[skill.key]===allocation[skill.key])continue;
      if(next[skill.key])skills[skill.id]=next[skill.key];else delete skills[skill.id];
      changed=true;
    }
    if(changed)progress[owner]={...progress[owner],skills};
  }
  return {...character,roSkills:{...progress[job].skills},[character.advanced?"highProgress":"jobProgress"]:progress};
}

export const plagiarismKeys=Object.freeze(["SM_BASH","SM_MAGNUM","MG_NAPALMBEAT","MG_SOULSTRIKE","MG_COLDBOLT","MG_FROSTDIVER","MG_FIREBALL","MG_FIREWALL","MG_FIREBOLT","MG_LIGHTNINGBOLT","MG_THUNDERSTORM","AL_RUWACH","AL_HEAL","MC_MAMMONITE","AC_DOUBLE","AC_SHOWER","TF_POISON","ALL_RESURRECTION","KN_BOWLINGBASH","PR_ASPERSIO","PR_BENEDICTIO","PR_SANCTUARY","PR_TURNUNDEAD","PR_MAGNUS","WZ_FIREPILLAR","WZ_SIGHTRASHER","WZ_METEOR","WZ_JUPITEL","WZ_VERMILION","WZ_WATERBALL","WZ_FROSTNOVA","WZ_STORMGUST","WZ_EARTHSPIKE","WZ_HEAVENDRIVE","HT_LANDMINE","HT_FREEZINGTRAP","HT_BLASTMINE","HT_CLAYMORETRAP","AS_SPLASHER","AC_CHARGEARROW","TF_THROWSTONE","AL_HOLYLIGHT","RG_BACKSTAP","AM_DEMONSTRATION","AM_ACIDTERROR","CR_SHIELDCHARGE","CR_SHIELDBOOMERANG","CR_HOLYCROSS","CR_GRANDCROSS","MO_TRIPLEATTACK","MO_INVESTIGATE","MO_FINGEROFFENSIVE","MO_EXTREMITYFIST","MO_CHAINCOMBO","ITM_TOMAHAWK","TK_JUMPKICK","NJ_ZENYNAGE","NJ_TATAMIGAESHI","NJ_KASUMIKIRI","NJ_SHADOWJUMP","NJ_KIRIKAGE","NJ_UTSUSEMI","NJ_KOUENKA","NJ_KAENSIN","NJ_BAKUENRYU","NJ_HYOUSENSOU","NJ_HYOUSYOURAKU","NJ_HUUJIN","NJ_RAIGEKISAI","NJ_KAMAITACHI","KN_CHARGEATK","AS_VENOMKNIFE","WZ_SIGHTBLASTER","HT_PHANTASMIC","MO_KITRANSLATION","KO_MUCHANAGE"]);
export function plagiarismRank(character,id,catalog){
 if(character?.job!=="rogue")return 0;
 const learned=inheritedSkills(character),rank=learned.ro_rg_plagiarism??0,skill=catalog[id];
 if(!Number.isInteger(rank)||rank<=0||!skill||skill.kind==="review"||!plagiarismKeys.includes(skill.key)||learned[id]>0)return 0;
 // A single copied skill cannot provide the Monk prerequisite that opens Chain Combo.
 if(skill.key==="MO_CHAINCOMBO")return 0;
 return Math.min(rank,skill.rank);
}
export function selectPlagiarism(character,id,catalog){
 if(id!==null&&!plagiarismRank(character,id,catalog))return null;
 return {...character,plagiarismSkill:id};
}

export function oreRefineRate(character,base){
 if(!Number.isFinite(base)||base<0)return 0;
 const bonus=character?.job==="blacksmith"&&(inheritedSkills(character).ore_discovery??0)>0;
 return Math.min(100,Math.round(base*(bonus?1.1:1)*1e8)/1e8);
}

// The limit belongs to the character, irrespective of the currently equipped job.
export function canRebirth(character) {
  return (character?.rebirths ?? 0) === 0
    && Number.isInteger(character?.level) && character.level >= 99
    && Number.isInteger(character.jobLevel) && character.jobLevel >= 50
    && rebirthRoutes(character.job).length>0;
}
