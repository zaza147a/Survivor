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

// releaseScene also discards every monster sheet and STR animation, even when
// its map is in the keep list. Retain one expedition through retries and town.
const retainedExpedition=new WeakMap();
// Training replaces the expedition sheets even when both use the endless map.
// Invalidate the retry cache so town entry releases the temporary scene.
export function prepareTrainingAssets(manager,hub,map="endless"){
  retainedExpedition.delete(manager);
  manager.releaseScene([map,hub]);
  manager.parkMap(hub);
}

export function prepareExpeditionAssets(manager,hub,map,sourceId){
  const last=retainedExpedition.get(manager);
  if(!map){
    if(!last)manager.releaseScene([hub]);
    return;
  }
  if(!last||last.map!==map||last.sourceId!==sourceId||!manager.maps.has(map)){
    manager.releaseScene([map,hub]);
    retainedExpedition.set(manager,{map,sourceId});
  }
  // The normal loadMap/loadSheets calls still fetch missing or failed assets.
  manager.parkMap(hub);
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
  const named=[];
  for(const [kind,ids] of [["mvp",source?.mvps],["boss",source?.bosses],["elite",source?.monsters?.map(row=>row.id)]]){
    const pool=[...new Set((ids??[]).filter(id=>typeof id==="string"&&id.length))];
    if(kind==="elite"&&named.length)break;
    for(const id of pool)if(!named.some(row=>row.id===id))named.push({id,kind});
  }
  return named;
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
// Newly spawned ordinary monsters start at half Renewal stats and gain seven
// percentage points per minute. Difficulty is a separate multiplier.
export function ordinaryMonsterGrowth(seconds){
  if(!Number.isFinite(seconds))throw new RangeError("invalid growth");
  return (50+70*Math.max(0,Math.min(1,seconds/EXPEDITION_SECONDS)))/100;
}

// Verified spawn counts from pinned rAthena npc/re/mobs/fields/payon.txt.
// Original IDs are retained even when their game sprite/behavior is pending.
export const renewalSourceMaps=Object.freeze([
 {id:"pay_fild01",region:"payon",name:"斐揚森林 01",monsters:[[1010,181],[1002,38],[1007,38]],bosses:[],mvps:[]},
 {id:"pay_fild02",region:"payon",name:"斐揚森林 02",monsters:[[1025,142],[1024,30],[1014,30]],bosses:[],mvps:[]},
 {id:"pay_fild03",region:"payon",name:"斐揚森林 03",monsters:[[1007,130],[1002,25],[1010,25],[1008,20]],bosses:[],mvps:[]},
 {id:"pay_fild04",region:"payon",name:"波利島",monsters:[[1031,141],[1242,32],[1113,21],[1002,16]],bosses:[1096,1120,1090,1582],mvps:[]},
 {id:"pay_fild06",region:"payon",name:"斐揚森林 06",monsters:[[1024,140],[1025,30],[1014,30]],bosses:[],mvps:[]},
 {id:"pay_fild08",region:"payon",name:"斐揚森林 08",monsters:[[1014,148],[1024,31],[1025,31]],bosses:[],mvps:[]},
]);
export function describeRenewalSourceMap(source,catalog,mapping,available=()=>true){
 const reverse=new Map(Object.entries(mapping).filter(([id])=>available(id)).map(([id,original])=>[Number(original),id]));
 const ids=source.monsters.map(([id])=>id),levels=ids.map(id=>catalog[id]?.Level);
 const range=levels.every(Number.isFinite)?[Math.min(...levels),Math.max(...levels)]:null;
 const required=[...ids,...source.bosses,...source.mvps];
 const missing=[...new Set(required.filter(id=>!catalog[id]||!reverse.has(id)))];
 return {...source,range,missing,verified:!missing.length,monsters:source.monsters.map(([id,weight])=>({id:reverse.get(id),originalId:id,weight})),bosses:source.bosses.map(id=>reverse.get(id)).filter(Boolean),mvps:source.mvps.map(id=>reverse.get(id)).filter(Boolean)};
}

// Keep candidate data separate from the release allowlist. Every selected row
// must have a native definition, complete card support, and a verified monster.
export function readySourceMaps(candidates,region,{monsterReady,cardReady}={}){
  if(typeof monsterReady!=="function"||typeof cardReady!=="function")return [];
  return candidates.filter(map=>map.region===region).flatMap(map=>{
    const rows=map.monsters.filter(row=>row.nativeId&&monsterReady(row)&&(row.noCard||row.cardIds.some(cardReady)));
    const ordinary=rows.filter(row=>!row.mvp&&row.class!=="Boss"&&row.spawnType!=="boss_monster");
    if(!ordinary.length)return [];
    const bosses=rows.filter(row=>!ordinary.includes(row));
    const levels=ordinary.map(row=>row.level);
    if(levels.some(level=>!Number.isFinite(level)))return [];
    return [{id:map.id,name:map.name,verified:true,range:[Math.min(...levels),Math.max(...levels)],monsters:ordinary.map(row=>({id:row.nativeId,weight:row.weight})),mvps:bosses.filter(row=>row.mvp).map(row=>row.nativeId),bosses:bosses.filter(row=>!row.mvp).map(row=>row.nativeId)}];
  });
}
export function pickSourceMonster(rows,random=Math.random){
  const total=rows.reduce((sum,row)=>sum+row.weight,0);
  if(!Number.isFinite(total)||total<=0)return null;
  let roll=Math.max(0,Math.min(1-Number.EPSILON,random()))*total;
  for(const row of rows){roll-=row.weight;if(roll<0)return row.id;}
  return rows.at(-1)?.id??null;
}

// Runtime adapter for the verified map plan. Legacy saves continue to use
// createTimedSoloExpedition; new source-map saves retain a fixed final ID.
export function adaptSourceMapExpedition(base,region,sources,options){
 if(!supportsTimedSoloExpedition(base))return base;
 const plan=createSourceMapExpedition({id:region,scene:base.map,sources},options.sourceId,{finalId:options.finalId??null});
 const wave=base.waves[0];
 return {...base,runLength:EXPEDITION_SECONDS,waves:[{...wave,from:0,to:EXPEDITION_SECONDS,pool:plan.monsters.map(row=>row.id)}],bosses:[{id:plan.final.id,t:EXPEDITION_SECONDS}],gate:undefined,rare:undefined,bossHp:undefined,mvpAt:undefined,survivorExpeditionVersion:1,survivorExpedition:{sourceId:plan.sourceId,finalId:plan.final.id},survivorSourcePlan:plan};
}
