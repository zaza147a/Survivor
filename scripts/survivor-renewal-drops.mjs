// Resolve a monster's original drop rolls without creating junk inventory entries.
// Rates are in units of 1/10000; custom card rates are applied once per monster.
export function rollRenewalDrops(monster,items,{rng=Math.random,mvpReward=false}={}){
  const out={zeny:0,equipment:[],cards:[],materials:[],unresolved:[]};
  const mvp=monster.Modes?.Mvp===true;
  const seenCards=new Set();
  for(const drop of [...(monster.Drops??[]),...(mvpReward&&mvp?(monster.MvpDrops??[]):[])]){
    const item=items[drop.Item];
    if(!item){out.unresolved.push(drop.Item);continue;}
    let rate=drop.Rate??0;
    if(item.category==="card"){
      if(seenCards.has(item.Id))continue;
      seenCards.add(item.Id);
      rate=mvp?5:20;
    }
    if(rng()*10000>=rate)continue;
    if(item.category==="zeny"){
      if(item.npcSell===null||item.npcSell===undefined)out.unresolved.push(item.AegisName);
      else out.zeny+=item.npcSell;
    }else if(item.category==="equipment")out.equipment.push(item.Id);
    else if(item.category==="card")out.cards.push(item.Id);
    else if(item.category==="material")out.materials.push(item.Id);
    else out.unresolved.push(item.AegisName);
  }
  return out;
}
