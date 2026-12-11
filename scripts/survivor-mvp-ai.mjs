// AI eligibility only. Combat effects must be explicitly implemented before activation.
export function eligibleMvpSkills(rows,ctx){
  return rows.filter(row=>{
    if(row.policy.startsWith("disabled-")||!ctx.implemented?.has(row.skillId))return false;
    if(row.state!==ctx.state&&row.state!=="any")return false;
    if(ctx.nowMs<(ctx.readyAt?.[row.skillId]??0))return false;
    if(row.condition==="always")return true;
    if(row.condition==="myhpltmaxrate")return ctx.hpPercent<Number(row.conditionValue);
    if(row.condition==="skillused")return ctx.triggerSkillId===Number(row.conditionValue);
    return false;
  });
}
export function selectMvpSkill(rows,ctx,rng=Math.random){
  return eligibleMvpSkills(rows,ctx).find(row=>rng()*10000<row.rate)??null;
}
export function recordMvpCast(row,nowMs,readyAt={}){
  return {...readyAt,[row.skillId]:nowMs+row.castMs+row.delayMs};
}
