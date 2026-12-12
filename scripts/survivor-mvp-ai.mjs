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

// Explicit status-only MVP effects, from pinned skill_db. The row's rate
// controls AI selection, not the status application roll.
export function mvpWideStatusEffect(row,definitions,cellSize){
 if(![663,664,668].includes(row?.skillId)||row.policy?.startsWith("disabled-")||!Number.isFinite(cellSize)||cellSize<=0)return null;
 const def=definitions?.[row.skillId],level=row.level;
 if(!def||!Number.isInteger(level)||level<1||level>def.MaxLevel||!Number.isFinite(def.Duration2))return null;
 const lines=def.SplashArea??[],index=lines.indexOf("- Level: "+level);
 const match=index>=0?/^\s*Area:\s*(\d+)$/.exec(lines[index+1]??""):null;
 if(!match)return null;
 return {status:def.Status.toLowerCase(),duration:def.Duration2/1000,radius:Number(match[1])*cellSize};
}
