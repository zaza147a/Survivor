// Pure skill tree rules for the pinned Renewal data. Runtime and UI share these checks.
export function availableJobs(tree, job) {
  const row=tree.jobs[job];
  return row ? [...new Set([...row.inherits,job])] : [];
}
// Derived ranks do not consume points or persist across a lost prerequisite.
export function effectiveSkillRanks(tree,job,paid){
  const result={...paid}, extras=[];
  for(const owner of availableJobs(tree,job))for(const row of tree.jobs[owner].skills){
    if(row.automatic){delete result[row.key];extras.push(row)}
  }
  for(let pass=0;pass<extras.length;pass++){
    let changed=false;
    for(const row of extras){
      if(!result[row.key]&&Object.entries(row.requires).every(([id,n])=>(result[id]??0)>=n)){
        result[row.key]=row.max;changed=true;
      }
    }
    if(!changed)break;
  }
  return result;
}
export function validateSkillAllocation(tree, job, allocation, levels, baseLevel=1) {
  allocation=effectiveSkillRanks(tree,job,allocation);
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
    if(row.automatic)continue;
    const pool=row.tier>2?row.owner:row.job;
    spent[pool]=(spent[pool]??0)+value;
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
  if(availableJobs(tree,job).some(id=>tree.jobs[id].skills.some(r=>r.key===key&&r.automatic)))return null;
  const next={...allocation,[key]:rank};
  if(rank===0) delete next[key];
  return validateSkillAllocation(tree,job,next,levels,baseLevel).valid ? next : null;
}

// Build a single transaction. Multiple paths can require the same skill at
// different ranks. Refunds stay strict and never silently undo other skills.
export function planSkillRank(tree,job,allocation,levels,key,rank,baseLevel=1) {
  if(rank<=(allocation[key]??0))return trySkillRank(tree,job,allocation,levels,key,rank,baseLevel);
  const rows=new Map(),next={...allocation},visiting=new Set();
  for(const owner of availableJobs(tree,job)){
    for(const row of tree.jobs[owner].skills)if(!rows.has(row.key))rows.set(row.key,row);
  }
  if(rows.get(key)?.automatic)return null;
  function ensure(id,needed){
    const row=rows.get(id);
    if(!row||visiting.has(id)||!Number.isInteger(needed)||needed>row.max||needed<1)return false;
    if((next[id]??0)>=needed)return true;
    visiting.add(id);
    for(const [dependency,minimum] of Object.entries(row.requires)){
      if(!ensure(dependency,minimum))return false;
    }
    visiting.delete(id);
    if(!row.automatic)next[id]=needed;
    return true;
  }
  return ensure(key,rank)&&validateSkillAllocation(tree,job,next,levels,baseLevel).valid?next:null;
}
