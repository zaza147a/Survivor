// Relative weights of the five equipment grades, in tenths. Roll after
// the drop succeeds, once per item regardless of enemy, map or item level.
const equipmentWeights=[550,250,130,66,15];
const totalWeight=equipmentWeights.reduce((sum,n)=>sum+n,0);
export function rollRenewalEquipmentQuality(rng=Math.random){
  let roll=rng()*totalWeight;
  for(const [grade,weight] of equipmentWeights.entries()){
    if(roll<weight)return grade;
    roll-=weight;
  }
  return equipmentWeights.length-1;
}

// Resolve a monster's original drop rolls without creating junk inventory entries.
// Rates are in units of 1/10000; custom card rates are applied once per monster.
export const cardDropRate = (monster,drop) => (monster.Id===22370&&drop?.Yorscalp)||(monster.Id===3097&&drop?.Apostle) ? drop.Rate : monster.Modes?.Mvp === true ? 15 : 20;
export const mvpCardLimit=500;
export function mvpCardId(monster,items){
  if(monster?.Modes?.Mvp!==true)return;
  if(Object.hasOwn(monster,"RaidCard"))return monster.RaidCard??undefined;
  for(const drop of [...(monster.Drops??[]),...(monster.MvpDrops??[])]){
    const item=items[drop.Item];
    if(item?.category==="card")return item.Id;
  }
}
export function mvpCardMisses(progress,id){
  const n=progress?.[id];
  return Number.isSafeInteger(n)&&n>=0&&n<mvpCardLimit?n:0;
}

// Settle once per distinct MVP in the run. Natural drops already belong to cards.
export function settleMvpCards(progress,bosses,cards){
  const next={...progress},seen=new Set(),guaranteed=[];
  for(const {id,card} of bosses){
    if(!card||seen.has(id))continue;
    seen.add(id);
    const misses=mvpCardMisses(next,id)+1;
    if(cards.includes(card))next[id]=0;
    else if(misses===mvpCardLimit){
      guaranteed.push(card);
      next[id]=0;
    }else next[id]=misses;
  }
  return {next,guaranteed};
}
export const equipmentDropRate=rate=>Math.min(10000,Math.max(0,rate??0)*10);
// Only ordinary equipment and non-MVP cards use the challenge multiplier.
export function difficultyDrop(monster,drop,item){
  if(monster.BlackFlame||drop.Yorscalp||drop.Apostle)return false;
  if(item?.category==="card")return !monster.Modes?.Mvp;
  return item?.category==="equipment"&&drop.Rate>0&&equipmentDropRate(drop.Rate)<10000;
}
export function rollRenewalDrops(monster,items,{rng=Math.random,mvpReward=false,dropBonus=0,artifactDrop=0,capsuleFactor=1,difficultyFactor=1}={}){
  const out={zeny:0,equipment:[],cards:[],materials:[],unresolved:[]};
  const mvp=monster.Modes?.Mvp===true;
  // One pool roll per defeat. Its rate is already the in-game rate.
  const ice=monster.GlacierGear;
  if(ice?.length&&rng()<.001)out.equipment.push(ice[Math.floor(rng()*ice.length)]);
  const frontier=monster.FrontierWeapons;
  if(frontier?.length&&rng()<.001)out.equipment.push(frontier[Math.floor(rng()*frontier.length)]);
  const weapons=monster.MineWeapons??monster.DepthWeapons;
  const pool=weapons??monster.MinePlans;
  if(pool?.length){
    const bonus=Math.min(2,Math.max(0,dropBonus)+Math.max(0,artifactDrop));
    if(rng()<.005*capsuleFactor*(1+bonus)*(weapons?difficultyFactor:1)){
      const key=pool[Math.floor(rng()*pool.length)];
      (weapons?out.equipment:out.materials).push(key);
    }
  }
  const seenCards=new Set();
  for(const drop of [...(monster.Drops??[]),...(mvpReward&&mvp?(monster.MvpDrops??[]):[])]){
    const item=items[drop.Item];
    if(!item){out.unresolved.push(drop.Item);continue;}
    let rate=item.category==="equipment"?equipmentDropRate(drop.Rate):drop.Rate??0;
    if(item.category==="card"){
      if(seenCards.has(item.Id))continue;
      seenCards.add(item.Id);
      rate=cardDropRate(monster,drop);
    }
    if(item.category==="equipment"||item.category==="card"){
      const bonus=Number.isFinite(dropBonus)?Math.max(0,dropBonus):0;
      const artifact=Number.isFinite(artifactDrop)?Math.max(0,artifactDrop):0;
      if(difficultyDrop(monster,drop,item))rate*=difficultyFactor;
      rate=Math.min(10000,rate*capsuleFactor*(1+Math.min(2,Math.round((bonus+artifact)*10000)/10000)));
    }
    if(rng()>=rate/10000)continue;
    if(item.category==="zeny"){
      if(item.npcSell===null||item.npcSell===undefined)out.unresolved.push(item.AegisName);
      else out.zeny+=item.npcSell;
    }else if(item.category==="equipment"){
      const pool=drop.EquipmentPool;
      out.equipment.push(pool?.length?pool[Math.floor(rng()*pool.length)]:item.Id);
    }
    else if(item.category==="card")out.cards.push(item.Id);
    else if(item.category==="material")out.materials.push(item.Id);
    else out.unresolved.push(item.AegisName);
  }
  return out;
}

// Single attempt per defeated monster: survivor adaptation, not a repeatable cast.
export function rollRenewalSteal(monster,items,{rank=0,dex=0,rng=Math.random}={}){
  const level=Math.max(0,Math.min(10,Math.floor(rank)||0));
  if(!level||!monster||monster.Modes?.Mvp||monster.Modes?.StatusImmune)return null;
  const chance=Math.max(0,Math.min(100,Math.trunc((dex-(monster.Dex??0))/2)+6*level+4));
  if(rng()*100>=chance)return null;
  for(const drop of monster.Drops??[]){
    const item=items[drop.Item];
    if(drop.StealProtected||!item||item.category==="card"||!["zeny","equipment","material"].includes(item.category))continue;
    if(item.category==="zeny"&&!Number.isFinite(item.npcSell))continue;
    if(rng()*10000<(drop.Rate??0))return {category:item.category,id:item.Id,zeny:item.category==="zeny"?item.npcSell:0};
  }
  return null;
}

// Gank triggers only on non-bow normal attacks. Both routes share the same victim state.
export function renewalGankChance(rank,stealRank,weaponType){
 const lv=Math.max(0,Math.min(10,Math.trunc(rank)||0));
 const steal=Math.max(0,Math.min(10,Math.trunc(stealRank)||0));
 if(!lv||!steal||["bow","활"].includes(weaponType))return 0;
 return (15*lv+55+10*steal)/1000;
}
export function attemptRenewalSteal(victim,monster,items,{rank=0,gankRank=0,weaponType,normalHit=false,dex=0,rng=Math.random,grant}={}){
 if(!victim||victim.survivorItemStolen||victim.def?.boss||typeof grant!=="function")return null;
 if(normalHit){const chance=renewalGankChance(gankRank,rank,weaponType);if(!chance||rng()>=chance)return null;}
 else if(victim.survivorStealAttempted)return null;
 if(!normalHit)victim.survivorStealAttempted=true;
 const reward=rollRenewalSteal(monster,items,{rank,dex,rng});
 if(!reward||grant(reward)!==true)return null;
 victim.survivorItemStolen=true;
 return reward;
}

// The native run owns Zeny and gear. Do not claim a material reward until
// its persistent settlement channel exists. An unsupported reward stays unclaimed.
export function grantRenewalStealReward(game,reward,{gearExists=()=>false,gearAffixes=()=>[],materialGrant}={}){
 if(!game||!reward)return false;
 if(reward.category==="zeny"){
  if(!Number.isFinite(reward.zeny)||reward.zeny<0||!Number.isFinite(game.zeny))return false;
  game.zeny+=reward.zeny;return true;
 }
 if(reward.category==="equipment"){
  if(!Number.isInteger(reward.id)||!gearExists(reward.id)||!Array.isArray(game.runLoot)||typeof game.itemLevel!=="function"||typeof game.itemTier!=="function")return false;
  const tier=game.itemTier(),ilvl=game.itemLevel(),quality=0,affixes=game.serverLoot?[]:gearAffixes(reward.id,tier,quality);
  if(!Array.isArray(affixes))return false;
  game.runLoot.push({id:reward.id,quality,affixes,ilvl,tier,...game.serverLoot?{unid:true}:{}});return true;
 }
 if(reward.category==="material")return typeof materialGrant==="function"&&materialGrant(reward.id)===true;
 return false;
}

// Pinned Hunting Spear: extra Meat against Brute, independently of native drops.
export function renewalHuntingSpearDrop(monster,items,equipmentIds,rng=Math.random){
 const meat=items?.Meat;
 if(monster?.Race!=="Brute"||!equipmentIds?.includes(1422)||meat?.Id!==517||meat.category!=="zeny"||!Number.isFinite(meat.npcSell))return 0;
 return rng()<.1?meat.npcSell:0;
}
