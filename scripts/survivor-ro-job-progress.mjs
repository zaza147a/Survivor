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
  const old=character.jobProgress??{};
  const previous=old[character.job]??initialJobProgress(character.job);
  return {...old,[character.job]:{...previous,level:character.jobLevel??previous.level,exp:character.jobExp??0,skills:structuredClone(character.roSkills??previous.skills),stats:structuredClone(character.stats??previous.stats),equipment:structuredClone(character.equipped??previous.equipment)}};
}
export function switchJob(character,target) {
  const progress=saveCurrentJob(character);
  if(!canSwitchJob(target,progress)) return null;
  const next=progress[target]??initialJobProgress(target);
  return {...character,job:target,jobLevel:next.level,jobExp:next.exp,roSkills:structuredClone(next.skills),stats:structuredClone(next.stats??{str:1,agi:1,vit:1,int:1,dex:1,luk:1}),equipped:structuredClone(next.equipment??{}),jobProgress:{...progress,[target]:next},promotion:undefined,spec:undefined};
}
export function inheritedSkills(character) {
  const progress=saveCurrentJob(character);
  const parent=secondParents[character.job];
  return {...(parent?progress[parent]?.skills:{}),...progress[character.job]?.skills};
}
