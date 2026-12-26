import {validateSkillAllocation,effectiveSkillRanks,availableJobs,trySkillRank,planSkillRank} from "./survivor-ro-skill-tree.mjs";
// Independent permanent job progress. Base experience remains on the character.
export const firstJobs = Object.freeze(["swordsman","mage","archer","acolyte","thief","merchant","taekwon","ninja","gunslinger","super_novice","summoner","druid"]);
export const secondParents = Object.freeze({knight:"swordsman",crusader:"swordsman",wizard:"mage",sage:"mage",hunter:"archer",bard:"archer",dancer:"archer",priest:"acolyte",monk:"acolyte",assassin:"thief",rogue:"thief",blacksmith:"merchant",alchemist:"merchant",star_gladiator:"taekwon",soul_linker:"taekwon"});
export const upperRoutes={
  druid:["karnos","alitea"],
  soul_linker:["soul_reaper","soul_ascetic"],summoner:["summoner","spirit_handler"],
  bard:["minstrel","troubadour"],sage:["sorcerer","elemental_master"],
  blacksmith:["mechanic","meister"],gunslinger:["rebellion","night_watch"],
  dancer:["wanderer","trouvere"],super_novice:["super_novice_e","hyper_novice"],
  ninja:["kagerou","shinkiro"],ninja_f:["oboro","shiranui"],
  priest:["arch_bishop","cardinal"],
  monk:["sura","inquisitor"],
  wizard:["warlock","arch_mage"],
  alchemist:["genetic","biolo"],
  knight:["rune_knight","dragon_knight"], crusader:["royal_guard","imperial_guard"],
  hunter:["ranger","windhawk"], assassin:["guillotine_cross","shadow_cross"],
  rogue:["shadow_chaser","abyss_chaser"], star_gladiator:["star_emperor","sky_emperor"]
};
export const upperNames={
  druid:"德魯伊",karnos:"Karnos",alitea:"Alitea",
  minstrel:"宮廷樂師",troubadour:"天籟頌者",sorcerer:"妖術師",elemental_master:"元素支配者",
  mechanic:"機械工匠",meister:"機甲神匠",rebellion:"反叛者",night_watch:"夜行使",
  wanderer:"浪姬舞者",trouvere:"樂之舞靈",super_novice_e:"進階超級初學者",hyper_novice:"終極初學者",
  kagerou:"影狼",shinkiro:"流浪忍者",oboro:"朧",shiranui:"疾風忍者",
  arch_bishop:"大主教",cardinal:"樞機主教",
  sura:"修羅",inquisitor:"聖裁者",
  warlock:"咒術士",arch_mage:"禁咒魔導士",
  genetic:"基因學者",biolo:"生命締造者",
  rune_knight:"盧恩騎士",dragon_knight:"盧恩龍爵",royal_guard:"皇家禁衛隊",imperial_guard:"帝國聖衛軍",
  ranger:"遊俠",windhawk:"風鷹狩獵者",guillotine_cross:"十字斬首者",shadow_cross:"十字影武",
  soul_reaper:"獵靈士",soul_ascetic:"契靈士",summoner:"召喚師",spirit_handler:"魂靈師",shadow_chaser:"魅影追蹤者",abyss_chaser:"深淵追跡者",star_emperor:"拳皇",sky_emperor:"天帝"
};
function expansion(c){return !c.advanced&&(c.job==="super_novice"||c.job==="ninja"||c.job==="gunslinger"||c.job==="soul_linker"||c.job==="summoner"||c.job==="druid")}
function routeOf(c){return c.job==="ninja"&&c.look?.gender==="f"?"ninja_f":c.job}
export function upperPromotion(c){
  const route=upperRoutes[routeOf(c)];
  if(!route||!(expansion(c)||c.emperor&&c.job==="star_gladiator"||advancedActive(c)&&c.job===c.rebirthJob))return null;
  const current=c.upperJob??(c.emperor?"star_emperor":c.job==="summoner"?"summoner":null);
  if(current&&current!==route[0])return null;
  const [base,job,target]=current?[200,c.job==="summoner"?60:70,route[1]]:[99,c.job==="super_novice"?99:c.job==="soul_linker"?50:70,route[0]];
  return {base,job,target,ready:c.level>=base&&c.jobLevel>=job};
}
export function promoteUpper(c,target){
  const offer=upperPromotion(c);
  if(!offer?.ready||offer.target!==target)return null;
  const next={...c,upperJob:target,priorJobLevel:c.priorJobLevel??c.jobLevel,jobLevel:1,jobExp:0};
  next[next.advanced?"highProgress":"jobProgress"]=saveCurrentJob(next);
  return next;
}
export function canSwitchJob(job, progress={},advanced=false,gender) {
  if(job==="star_emperor")return !!progress.star_emperor;
  if(firstJobs.includes(job)) return !advanced||Object.hasOwn(advancedNames,job);
  const parent=secondParents[job];
  if(advanced&&job==="bard"&&gender==="f")return false;
  if(advanced&&job==="dancer"&&gender==="m")return false;
  if(!progress[job]&&(job==="bard"&&gender==="f"||job==="dancer"&&gender==="m"))return false;
  return !!parent && (progress[parent]?.level??0)>=(advanced?50:40);
}
export function initialJobProgress(job) {
  if(!firstJobs.includes(job)&&!Object.hasOwn(secondParents,job)) throw new Error("Unknown job");
  return {level:firstJobs.includes(job)?11:1,exp:0,skills:{},stats:null,equipment:null};
}
export function skillPoints(progress) {return Math.max(0,(progress?.priorJobLevel??progress?.level??1)-1);}
// Keep the native job for appearance and equipment, but never share skill budgets.
export function progressionJob(c){
  return c.emperor===true&&c.job==="star_gladiator"&&!c.advanced?"star_emperor":c.job;
}
export function saveCurrentJob(character) {
  const id=progressionJob(character);
  const old={...(character.advanced?character.highProgress:character.jobProgress)};
  const parent=secondParents[character.job], legacy=character.localSecondJob;
  // Preserve earned parent progress for saves promoted by the original client.
  if(!character.advanced&&parent&&!old[parent]&&legacy?.base===parent&&Number.isInteger(legacy.baseJobLevel)&&legacy.baseJobLevel>=40){
    old[parent]={...initialJobProgress(parent),level:legacy.baseJobLevel,exp:legacy.baseJobExp??0};
  }
  const previous=old[id]??initialJobProgress(character.job);
  const copy=character.job==="rogue"?{plagiarismSkill:character.plagiarismSkill,reproduceSkill:character.reproduceSkill,shadowSpellSkill:character.shadowSpellSkill}: {};
  return {...old,[id]:{...previous,...copy,...(character.upperJob?{upperJob:character.upperJob,traits:{...character.traits},priorJobLevel:character.priorJobLevel}:{}),level:character.jobLevel??previous.level,exp:character.jobExp??0,skills:structuredClone(character.roSkills??previous.skills),stats:structuredClone(character.stats??previous.stats),equipment:structuredClone(character.equipped??previous.equipment)}};
}
export const advancedNames=Object.freeze({
  bard:"搞笑藝人",sage:"智者",blacksmith:"神工匠",dancer:"冷豔舞姬",acolyte:"進階服事",priest:"神官",monk:"武術宗師",
  mage:"進階魔法師",wizard:"超魔導師",
  merchant:"進階商人",alchemist:"創造者",
  swordsman:"進階劍士",thief:"進階盜賊",archer:"進階弓箭手",
  knight:"騎士領主",crusader:"聖殿十字軍",assassin:"十字刺客",rogue:"神行太保",hunter:"神射手"
});
export function rebirthRoutes(job){
  if(!Object.hasOwn(advancedNames,job))return [];
  return secondParents[job]?[job]:Object.keys(advancedNames).filter(id=>secondParents[id]===job);
}
export function advancedActive(c){
  return c?.rebirths>=1 && c.advanced===true && Object.hasOwn(advancedNames,c.rebirthJob)
    && !!secondParents[c.rebirthJob] && [c.rebirthJob,secondParents[c.rebirthJob]].includes(c.job);
}
// Older saves only contain highProgress and rebirthJob. The selected route
// remains there; other routes are archived only when changing route.
export function routeRecords(c){
  const all={...c.otherRoutes};
  if(secondParents[c.rebirthJob]&&c.highProgress)
    all[c.rebirthJob]=c.advanced?saveCurrentJob(c):c.highProgress;
  return all;
}
export function switchJob(character,target,advanced=false,route=character.rebirthJob) {
  const saved={...character,[character.advanced?"highProgress":"jobProgress"]:saveCurrentJob(character)};
  if(advanced){
    const all=routeRecords(saved);
    if(!Object.hasOwn(all,route)||!advancedActive({...saved,advanced,rebirthJob:route,job:target}))return null;
    saved.highProgress=all[route];
    saved.rebirthJob=route;
    delete all[route];
    saved.otherRoutes=all;
  }
  const key=advanced?"highProgress":"jobProgress";
  const progress=saved[key]??{};
  if(!canSwitchJob(target,progress,advanced,character.look?.gender))return null;
  const next=progress[target]??{...initialJobProgress(target),...(advanced?{level:1}:{})};
  const emperor=target==="star_emperor";
  const protectedCopy=advanced&&next.skills?.ro_st_preserve>0;
  const plagiarismSkill=target==="rogue"?(protectedCopy||!advanced?next.plagiarismSkill:saved.jobProgress?.rogue?.plagiarismSkill):saved.plagiarismSkill;
  return {...saved,advanced,emperor,upperJob:next.upperJob,traits:{...next.traits},priorJobLevel:next.priorJobLevel,plagiarismSkill,shadowSpellSkill:target==="rogue"&&advanced?next.shadowSpellSkill:undefined,reproduceSkill:target==="rogue"&&advanced?next.reproduceSkill:undefined,job:emperor?"star_gladiator":target,jobLevel:next.level,jobExp:next.exp,roSkills:structuredClone(next.skills),
    stats:structuredClone(next.stats??{str:1,agi:1,vit:1,int:1,dex:1,luk:1}),equipped:structuredClone(next.equipment??{}),
    [key]:{...progress,[target]:next},promotion:undefined,spec:undefined};
}
export function rebirth(character,target){
  if(target==="bard"&&character.look?.gender==="f")return null;
  if(target==="dancer"&&character.look?.gender==="m")return null;
  if(!canRebirth(character)||!availableRebirths(character).includes(target))return null;
  if(target==="star_emperor"){
    const jobProgress=saveCurrentJob(character);
    jobProgress.star_emperor={...initialJobProgress("star_gladiator"),stats:{...character.stats},equipment:{...character.equipped}};
    return switchJob({...character,jobProgress,talents:{}},target);
  }
  const parent=secondParents[target],otherRoutes=routeRecords(character);
  const highProgress={[parent]:{...initialJobProgress(parent),level:1,stats:{...character.stats},equipment:{...character.equipped}}};
  return switchJob({...character,rebirths:Object.keys(otherRoutes).length+1,otherRoutes,rebirthJob:target,highProgress,talents:{}},parent,true);
}
export function inheritedSkills(character,tree) {
  const progress=saveCurrentJob(character);
  const parent=secondParents[character.job];
  const learned={...(parent?progress[parent]?.skills:{}),...progress[character.job]?.skills};
  const job=progressionJob(character);
  if(job==="star_emperor")Object.assign(learned,progress.star_emperor.skills);
  if(!tree)return learned;
  const rows=availableJobs(tree,job).flatMap(id=>tree.jobs[id].skills);
  const ranks=effectiveSkillRanks(tree,job,Object.fromEntries(rows.map(r=>[r.key,learned[r.id]??0])));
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

// Keep the save format unchanged. Prior jobs stay spendable in their own
// sections. The third and fourth job share a skill record, not a budget.
export function remainingJobPoints(tree,job,progress){
  const result={};
  for(const owner of availableJobs(tree,job)){
    const saved=progress[owner],levels={};
    result[owner]=skillPoints(saved);
    tierLevels(saved,levels);
    for(const [key,level] of Object.entries(levels))result[key]=Math.max(0,level-1);
    for(const row of tree.jobs[owner].skills){
      if(row.automatic)continue;
      const key=row.tier>2?row.owner:owner;
      result[key]=Math.max(0,(result[key]??0)-(saved?.skills?.[row.id]??0));
    }
  }
  return result;
}

// Reset one point pool. Other tiers share the same saved skill map, and
// parked jobs can still require ranks from a shared first job.
export function resetJobSkills(tree,character,pool){
  const job=progressionJob(character),progress=saveCurrentJob(character);
  const owners=availableJobs(tree,job);
  const source=owners.find(id=>tree.jobs[id].skills.some(row=>(row.tier>2?row.owner:id)===pool));
  if(!source||!progress[source])return null;
  const rows=tree.jobs[source].skills.filter(row=>!row.automatic&&(row.tier>2?row.owner:source)===pool);
  const selected=new Set(rows.map(row=>row.key)),required=new Map();
  for(const target of Object.keys(progress)){
    const route=availableJobs(tree,target);
    if(!route.includes(source))continue;
    const catalog=new Map();
    for(const owner of route)for(const row of tree.jobs[owner].skills)catalog.set(row.key,row);
    const visited=new Set();
    function keep(row){
      if(!row||visited.has(row.key))return;
      visited.add(row.key);
      for(const [key,rank] of Object.entries(row.requires)){
        if(selected.has(key))required.set(key,Math.max(required.get(key)??0,rank));
        keep(catalog.get(key));
      }
    }
    for(const owner of route)for(const row of tree.jobs[owner].skills){
      if(!row.automatic&&!(owner===source&&selected.has(row.key))&&progress[owner]?.skills?.[row.id]>0)keep(row);
    }
  }
  const skills={...progress[source].skills};
  let refunded=0,retained=0;
  for(const row of rows){
    const paid=skills[row.id]??0,minimum=Math.min(paid,required.get(row.key)??0);
    retained+=minimum;
    if(paid<=minimum)continue;
    refunded+=paid-minimum;
    if(minimum)skills[row.id]=minimum;else delete skills[row.id];
  }
  if(!refunded&&!retained)return null;
  progress[source]={...progress[source],skills};
  const next={...character,roSkills:{...progress[job].skills},[character.advanced?"highProgress":"jobProgress"]:progress};
  return {next,refunded,retained};
}

/** Validate a permanent skill rank change using canonical tree keys, persist runtime IDs. */
export function learnJobSkill(tree,character,key,rank,auto=false) {
  const job=progressionJob(character);
  const source=availableJobs(tree,job).find(id=>tree.jobs[id].skills.some(skill=>skill.key===key));
  const row=tree.jobs[source]?.skills.find(skill=>skill.key===key);
  if(!row||row.automatic||!Number.isInteger(rank)||rank<0||rank>row.max)return null;
  const progress=saveCurrentJob(character), allocation={}, levels={};
  for(const owner of availableJobs(tree,job)){
    tierLevels(progress[owner],levels);
    levels[owner]=progress[owner]?.priorJobLevel??progress[owner]?.level??1;
    for(const skill of tree.jobs[owner].skills){
      const value=progress[owner]?.skills?.[skill.id]??0;
      if(value&&!skill.automatic)allocation[skill.key]=value;
    }
  }
  const next=(auto?planSkillRank:trySkillRank)(tree,job,allocation,levels,key,rank,character.level??1);
  if(!next)return null;
  // A shared first-job refund must not invalidate a parked sibling route.
  if(!character.advanced&&rank<(allocation[key]??0)){
    for(const [target,parent] of Object.entries(secondParents)){
      if(parent!==source||!progress[target]||availableJobs(tree,job).includes(target)||!tree.jobs[target])continue;
      const paid={};
      for(const id of availableJobs(tree,target)){
        for(const skill of tree.jobs[id].skills){
          const n=id===source?next[skill.key]:progress[id]?.skills?.[skill.id];
          if(n&&!skill.automatic)paid[skill.key]=n;
        }
      }
      if(!validateSkillAllocation(tree,target,paid,{...levels,[target]:progress[target].level},character.level).valid)return null;
    }
  }
  // A high first-job refund must keep its saved second-job prerequisites valid.
  const descendant=advancedActive(character)?character.rebirthJob:progress.star_emperor&&["taekwon","star_gladiator"].includes(job)?"star_emperor":null;
  if(descendant&&job!==descendant&&rank<(allocation[key]??0)){
    const target=descendant,child=progress[target];
    if(child){
      tierLevels(child,levels);
      const combined={...next};
      if(target==="star_emperor"&&job==="taekwon"){
        levels.star_gladiator=progress.star_gladiator.level;
        for(const skill of tree.jobs.star_gladiator.skills)combined[skill.key]=progress.star_gladiator.skills[skill.id]??0;
      }
      for(const skill of tree.jobs[target].skills){
        if(child.skills?.[skill.id])combined[skill.key]=child.skills[skill.id];
      }
      if(!validateSkillAllocation(tree,target,combined,{...levels,[target]:child.priorJobLevel??child.level},character.level).valid)return null;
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
 if(skill.upper||skill.tier>=3)return 0;
 return Math.min(10,rank,skill.rank);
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

export function availableRebirths(c){
  if(!c||c.advanced||c.emperor||!secondParents[c.job])return [];
  if(c.job==="star_gladiator")return c.jobProgress?.star_emperor?[]:["star_emperor"];
  const records=routeRecords(c);
  return rebirthRoutes(c.job).filter(id=>!Object.hasOwn(records,id));
}
export function canRebirth(c){
  return Number.isInteger(c?.level)&&c.level>=99&&Number.isInteger(c.jobLevel)&&c.jobLevel>=50&&availableRebirths(c).length>0;
}

// rAthena 1c330583 db/re/statpoint.yml, Base 200..285 plus the job-change grant.
const traitBudgets=[7,10,13,16,19,26,29,32,35,38,45,48,51,54,57,64,67,70,73,76,83,86,89,92,95,102,105,108,111,114,121,124,127,130,133,140,143,146,149,152,159,162,165,168,171,178,181,184,187,190,197,200,203,206,209,216,219,222,225,228,235,238,241,244,247,254,257,260,263,266,273,276,279,282,285,292,295,298,301,304,311,314,317,320,323,330];
export const traitKeys=["POW","STA","WIS","SPL","CON","CRT"];
export function traitAllocation(c){
  const route=upperRoutes[routeOf(c)];
  const unlocked=route&&route[1]===c.upperJob&&(expansion(c)|| (c.job==="star_gladiator"?c.emperor:advancedActive(c)));
  const budget=unlocked?traitBudgets[c.level-200]??0:0;
  const values=Object.fromEntries(traitKeys.map(key=>[key,c.traits?.[key]??0]));
  const points=Object.values(values);
  const spent=points.reduce((sum,n)=>sum+(Number.isInteger(n)?n:0),0);
  if(spent>budget||points.some(n=>!Number.isInteger(n)||n<0||n>120))
    return {budget,free:budget,values:Object.fromEntries(traitKeys.map(key=>[key,0]))};
  return {budget,free:budget-spent,values};
}
export function adjustTrait(c,key,delta){
  const {budget,values,free}=traitAllocation(c);
  if(!budget||!traitKeys.includes(key)||!Number.isInteger(delta))return null;
  const value=Math.max(0,Math.min(120,values[key]+free,values[key]+delta));
  return value===values[key]?null:{...values,[key]:value};
}
const highStatJobs={bard:"clown",sage:"professor",blacksmith:"whitesmith",dancer:"gypsy",mage:"mage_high",wizard:"high_wizard",acolyte:"acolyte_high",priest:"high_priest",monk:"champion",merchant:"merchant_high",alchemist:"creator",swordsman:"swordman_high",archer:"archer_high",thief:"thief_high",
  knight:"lord_knight",hunter:"sniper",assassin:"assassin_cross",rogue:"stalker",crusader:"paladin"};
export function renewalJobGrowth(c,table){
  const high=advancedActive(c);
  const job=c.upperJob??(high?highStatJobs[c.job]:c.emperor?"star_emperor":c.promotion??c.job);
  const row=table[job],bonus={};
  for(const [level,changes] of Object.entries(row?.bonus??{})){
    if(+level>(c.jobLevel??1))continue;
    for(const [key,value] of Object.entries(changes))bonus[key]=(bonus[key]??0)+value;
  }
  const traits=traitAllocation(c).values;
  for(const key of traitKeys)traits[key]+=bonus[key.toLowerCase()]??0;
  return {job,row,bonus,traits,hpRate:high?1.25:1};
}
export function traitBonuses(c,values=traitAllocation(c).values){
  const {POW,STA,WIS,SPL,CON,CRT}=values;
  const focus=Math.floor(CON/5);
  return {atk:5*POW,matk:5*SPL,accuracy:2*CON,patk:Math.floor(POW/3)+focus,
    smatk:Math.floor(SPL/3)+focus,res:STA+5*Math.floor(STA/3),mres:WIS+5*Math.floor(WIS/3),
    hplus:CRT,crate:Math.floor(CRT/3)};
}

// Keep equipment/native IDs unchanged. Each tier spends its own earned points.
export function upperSkillTree(base,c,rows){
  const route=expansion(c)?routeOf(c):c.emperor?"star_gladiator":c.rebirthJob;
  const owner=expansion(c)?c.job:c.emperor?"star_emperor":route;
  if(!base.jobs[owner]||!(expansion(c)||c.emperor||advancedActive(c)))return base;
  const [third,fourth]=upperRoutes[route];
  const selected=c.upperJob??saveCurrentJob(c)[owner]?.upperJob;
  const allowed=new Set([route]);
  if(advancedActive(c)&&route==="dancer")allowed.add("gypsy");
  if(selected===third||selected===fourth)allowed.add(third);
  if(selected===fourth)allowed.add(fourth);
  const extra=Object.values(rows).filter(r=>!r.triggerOnly).filter(r=>r.key==="ALL_FULL_THROTTLE"?allowed.has(third)&&!c.emperor&&!expansion(c):allowed.has(r.owner)||r.owners?.some(id=>allowed.has(id)))
    .map(r=>r.key==="ALL_FULL_THROTTLE"?{...r,owner:third}:r.owners?{...r,owner:r.owners.find(id=>allowed.has(id)),requires:route==="bard"&&r.bardRequires||r.requires}:r);
  const inherited=allowed.has("super_novice_e")?base.jobs[owner].advancedSkills??[]:[];
  const skills=[...base.jobs[owner].skills,...inherited,...extra];
  return {...base,jobs:{...base.jobs,[owner]:{...base.jobs[owner],skills}}};
}
export function tierLevels(row,levels){
  if(!row?.upperJob)return;
  levels[row.upperJob]=row.level;
  const pair=Object.values(upperRoutes).find(pair=>pair[1]===row.upperJob);
  if(pair&&pair[0]!=="star_emperor"&&pair[0]!=="summoner")levels[pair[0]]=70;
}
