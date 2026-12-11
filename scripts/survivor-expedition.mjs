// Expedition plan independent of the eventual region/monster assignment.
export const EXPEDITION_SECONDS=600;
export function createExpedition(region,stageCount,difficulty=0,mvpId=null,random=Math.random){
  if(!Number.isInteger(stageCount)||stageCount<1||stageCount>4)throw new RangeError("stageCount must be 1–4");
  if(!Number.isFinite(difficulty)||difficulty<0||difficulty>500)throw new RangeError("difficulty must be 0–500");
  if(!Array.isArray(region?.stages)||region.stages.length<stageCount)throw new Error("Stage not implemented");
  const mvps=region.mvps??[];
  let final;
  if(mvps.length){
    const id=mvpId??mvps[0];
    if(!mvps.includes(id))throw new Error("MVP does not belong to this region");
    final={id,kind:"mvp",at:EXPEDITION_SECONDS};
  }else{
    if(mvpId!==null)throw new Error("Region has no MVP");
    const pool=[...new Set(region.stages.slice(0,stageCount).flatMap(s=>s.monsters??[]))];
    if(!pool.length)throw new Error("No eligible final elite");
    final={id:pool[Math.min(pool.length-1,Math.floor(Math.max(0,random())*pool.length))],kind:"elite",at:EXPEDITION_SECONDS};
  }
  const duration=EXPEDITION_SECONDS/stageCount;
  return {stageCount,difficulty,duration:EXPEDITION_SECONDS,stages:region.stages.slice(0,stageCount).map((s,i)=>({...s,from:i*duration,to:(i+1)*duration})),final};
}
export function stageAt(plan,seconds){
  if(seconds>=plan.duration)return null;
  return plan.stages.find(s=>seconds>=s.from&&seconds<s.to)??null;
}
// Difficulty 0% means original baseline; 500% adds five times baseline.
// Time-based growth is deliberately excluded for MVPs.
export function enemyMultiplier(kind,difficulty,timeMultiplier=1){
  if(!Number.isFinite(difficulty)||difficulty<0||difficulty>500)throw new RangeError("invalid difficulty");
  if(!Number.isFinite(timeMultiplier)||timeMultiplier<1)throw new RangeError("invalid time multiplier");
  return (1+difficulty/100)*(kind==="mvp"?1:timeMultiplier);
}
