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

export function supportsTimedSoloExpedition(base) {
  return !!base && !base.story && !base.arena && !base.season && !base.throne &&
    Number.isFinite(base.runLength) && base.runLength > 0 && !!base.waves?.length && !!base.bosses?.length;
}

export function timedSoloMvpIds(base, isMvp) {
  return [...new Set(base.bosses.map(boss => boss.id).filter(isMvp))];
}

// Adapt the map's existing waves. The first N of four equal source intervals
// are expanded to 600 seconds, retaining each wave's original monster pool.
export function createTimedSoloExpedition(base, isMvp, options) {
  if (!supportsTimedSoloExpedition(base)) return base;

  const stageCount = [1, 2, 3, 4].includes(options?.stageCount) ? options.stageCount : 4;
  const mvpIds = timedSoloMvpIds(base, isMvp);
  const mvpId = mvpIds.includes(options?.mvpId) ? options.mvpId : mvpIds.at(-1);
  const final = base.bosses.findLast(boss => boss.id === mvpId) ?? base.bosses.at(-1);
  const sourceEnd = base.runLength * stageCount / 4;
  const scale = EXPEDITION_SECONDS / sourceEnd;
  const bosses = base.bosses
    .filter(boss => boss.id !== final.id && !isMvp(boss.id) && boss.t < sourceEnd)
    .map(boss => ({...boss, t: boss.t * scale}))
    .concat({...final, t: EXPEDITION_SECONDS});
  const waves = base.waves.filter(wave => wave.from < sourceEnd)
    .map(wave => ({...wave, from: wave.from * scale, to: Math.min(wave.to, sourceEnd) * scale}));
  const survivorExpedition = options ? {stageCount, mvpId: mvpId ?? null} : undefined;
  return {...base, runLength: EXPEDITION_SECONDS, waves, bosses, survivorExpeditionVersion: 1, survivorExpedition};
}

// Original map pools are independent of the rendered region. Only verified,
// available monsters may enter a source map configuration.
export function sourceMapFinalCandidates(source){
  for(const [kind,ids] of [["mvp",source?.mvps],["boss",source?.bosses],["elite",source?.monsters?.map(row=>row.id)]]){
    const pool=[...new Set((ids??[]).filter(id=>typeof id==="string"&&id.length))];
    if(pool.length)return pool.map(id=>({id,kind}));
  }
  return [];
}
export function createSourceMapExpedition(region,sourceId,{difficulty=0,finalId=null}={},random=Math.random){
  if(!Number.isFinite(difficulty)||difficulty<0||difficulty>500)throw new RangeError("invalid difficulty");
  const source=region?.sources?.find(row=>row.id===sourceId);
  if(!source||source.verified!==true)throw new Error("Source map not verified");
  const monsters=source.monsters??[];
  if(!monsters.length||monsters.some(row=>typeof row.id!=="string"||!Number.isFinite(row.weight)||row.weight<=0))throw new Error("Invalid source monster pool");
  const candidates=sourceMapFinalCandidates(source);
  if(!candidates.length)throw new Error("No final enemy");
  const final=finalId===null?candidates[Math.min(candidates.length-1,Math.floor(Math.max(0,random())*candidates.length))]:candidates.find(row=>row.id===finalId);
  if(!final)throw new Error("Final enemy not eligible for source map");
  return {regionId:region.id,scene:region.scene,sourceId,difficulty,duration:EXPEDITION_SECONDS,monsters:monsters.map(row=>({...row})),final:{...final,at:EXPEDITION_SECONDS}};
}
// Proposed ordinary-enemy curve: original baseline at the end, independently
// of difficulty. Final bosses are excluded from time scaling.
export function ordinaryMonsterGrowth(seconds,start=.3){
  if(!Number.isFinite(seconds)||!Number.isFinite(start)||start<=0||start>1)throw new RangeError("invalid growth");
  return start+(1-start)*Math.max(0,Math.min(1,seconds/EXPEDITION_SECONDS));
}
