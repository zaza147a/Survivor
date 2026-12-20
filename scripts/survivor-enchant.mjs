import enchantDB from "./survivor-enchants.json" with {type:"json"};

// Each slot contains independent [material, first ID, ...upgrades] paths in TW order.
export function enchantSlots(item){
  return enchantDB.recipes[enchantDB.targets[item?.itemId]]??[];
}
export function enchantEntry(item,index){
  const id=item?.enchantments?.[index];
  return Number.isSafeInteger(id)&&enchantSlots(item)[index]?.some(path=>path.indexOf(id)>0)
    ?enchantDB.items[id]:undefined;
}
export function enchantCompatible(item,itemId){
  return item.enchantments.every((id,j)=>id==null||enchantEntry({...item,itemId},j));
}
export function enchantOptions(item,index){
  const old=item.enchantments?.[index];
  return (enchantSlots(item)[index]??[]).flatMap(([material,...ids])=>{
    if(old!=null&&!ids.includes(old))return [];
    const id=ids[old==null?0:ids.indexOf(old)+1];
    return id?[{material,id,...enchantDB.items[id]}]:[];
  });
}
export function enchantChange(wallet,uid,worn,index,id){
  const matches=wallet.inventory.filter(x=>x.uid===uid);
  const item=uid&&matches.length===1&&matches[0];
  if(!item||worn.has(uid)||!Number.isInteger(index)||!enchantSlots(item)[index])throw Error("請選擇已卸下的可附魔裝備");
  const current=enchantEntry(item,index);
  const next={...wallet};
  if(id===null){
    if(!current)throw Error("此槽沒有附魔");
  }else{
    if(!current&&enchantSlots(item).slice(0,index).some((_,j)=>!enchantEntry(item,j)))throw Error("請依序附魔");
    const option=enchantOptions(item,index).find(x=>x.id===id);
    if(!option?.effects.length)throw Error("無法套用此附魔或跳級");
    const stock=wallet.raidMaterials?.[option.material];
    if(!Number.isSafeInteger(stock)||stock<1)throw Error("副本材料不足");
    next.raidMaterials={...wallet.raidMaterials,[option.material]:stock-1};
  }
  const updated={...item,enchantments:enchantSlots(item).map((_,j)=>j===index?id:item.enchantments?.[j]??null)};
  if(!updated.enchantments.some(Boolean))delete updated.enchantments;
  next.inventory=wallet.inventory.map(x=>x===item?updated:x);
  return next;
}

// Effects are generated from the TW descriptions. Thresholds use allocated traits only.
export function enchantApply(character,equipped,result){
  for(const {inst} of equipped){
    if(!inst.enchantments)continue;
    const grade=Math.max(0,["","D","C","B","A"].indexOf(inst.equipmentGrade));
    const refine=inst.refine??0;
    for(const [index] of enchantSlots(inst).entries()){
      for(const [key,value,minGrade=0,condition,step] of enchantEntry(inst,index)?.effects??[]){
        if(grade<minGrade)continue;
        const count=!condition?1:condition==="min"?Number(refine>=step):condition==="grade"?grade:
          Math.floor((condition==="refine"?refine:character.traits?.[condition]??0)/step);
        if(!count)continue;
        const path=key.split("."),last=path.pop();
        const obj=path.reduce((target,k)=>target[k]??={},result);
        obj[last]=(obj[last]??0)+value*count;
      }
    }
  }
  return result;
}
const enchantLabels={
  atk:"ATK",matk:"MATK",hp:"HP",hpRate:"HP%",atkRate:"ATK%",matkRate:"MATK%",aspdFlat:"ASPD",
  aspdRate:"攻速%",critical:"CRI",perfectFlee:"完全迴避",criticalDamage:"暴擊傷害%",hitDamage:"命中物理傷害%",
  meleeDamage:"近距離物傷%",rangedDamage:"遠距離物傷%",magicAttackElement:"全屬性魔傷%",
  heal:"治癒量%",fixed:"固定詠唱毫秒",cast:"變動詠唱%",delay:"技能後延遲%",perfectHit:"誘導攻擊%",
  damageSize:"全體型物傷%",magicDamageSize:"全體型魔傷%",damageRace:"種族物傷%",magicDamageRace:"種族魔傷%",
  damageClass:"階級物傷%",magicDamageClass:"階級魔傷%",enchantPierce:"RES／MRES 穿透%",
  dragon:"龍族",fish:"魚貝",demon:"惡魔",plant:"植物",formless:"無形",angel:"天使",demihuman:"人形",
  insect:"昆蟲",brute:"動物",undead:"不死",normal:"一般",boss:"首領"
};
export function enchantText(entry){
  const parts=[];
  for(const [path,value,g,condition,step] of entry.effects){
    const [,k,sub]=path.split(".");
    if(k==="procs")continue;
    if(k==="cooldowns"){parts.push("技能冷卻 "+value/1000+" 秒");continue}
    const label=k==="skills"?"技能傷害%":(enchantLabels[sub]??"")+(enchantLabels[k]??k.toUpperCase());
    const prefix=(g?"DCBA"[g-1]+"階以上 ":"")+(!condition?"":condition==="grade"?"每階 ":condition==="min"?"精煉 +"+step+" 以上 ":condition==="refine"?"精煉每 +"+step+" ":condition+" 每 "+step+" ");
    const line=prefix+label.replace("%","")+(["fixed","cast","delay"].includes(k)?" −":" +")+value+(label.endsWith("%")?"%":"");
    if(k!=="skills"||!parts.includes(line))parts.push(line);
  }
  if(entry.effects.some(([key])=>key==="extra.enchantPierce"))parts.push("僅對有 RES／MRES 的目標生效，目前可在自訂木樁測試");
  if(entry.note)parts.push(entry.note);
  return parts.join("、");
}
