// Pure skill tree rules for the pinned Renewal data. Runtime and UI share these checks.
export function availableJobs(tree, job) {
  const row=tree.jobs[job];
  return row ? [...new Set([...row.inherits,job])] : [];
}
export function validateSkillAllocation(tree, job, allocation, levels, baseLevel=1) {
  const errors=[], spent={};
  const jobs=availableJobs(tree,job);
  const owned={};
  for(const j of jobs) {
    const list=tree.jobs[j].skills;
    for(const row of list) owned[row.key]??={...row,job:j};
  }
  for(const [key,value] of Object.entries(allocation)) {
    if(value===0) continue;
    const row=owned[key];
    if(!row || !Number.isInteger(value) || value<1 || value>row.max) {errors.push({key,reason:"rank"});continue;}
    spent[row.job]=(spent[row.job]??0)+value;
    if(baseLevel<(row.baseLevel??0) || (levels[row.job]??1)<(row.jobLevel??0)) errors.push({key,reason:"level"});
    for(const [required,rank] of Object.entries(row.requires)) {
      if((allocation[required]??0)<rank) errors.push({key,required,rank,reason:"prerequisite"});
    }
  }
  for(const [j,n] of Object.entries(spent)) {
    if(n>Math.max(0,(levels[j]??1)-1)) errors.push({job:j,reason:"points"});
  }
  return {valid:errors.length===0,errors,spent};
}
export function trySkillRank(tree,job,allocation,levels,key,rank,baseLevel=1) {
  const next={...allocation,[key]:rank};
  if(rank===0) delete next[key];
  return validateSkillAllocation(tree,job,next,levels,baseLevel).valid ? next : null;
}
