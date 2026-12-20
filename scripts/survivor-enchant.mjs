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
    const level=ids.indexOf(id)+1;
    if(!id)return [];
    const chance=enchantChance(level,ids.length),limit=Math.ceil(100/chance);
    const record=item.enchantFailures?.[index];
    const failed=record?.id===id&&Number.isSafeInteger(record.failed)?Math.max(0,Math.min(limit-1,record.failed)):0;
    return [{material,id,...enchantDB.items[id],level,maxLevel:ids.length,chance,limit,attempt:failed+1}];
  });
}
export function enchantChance(level,max){
  if(max===20)return level<=10?100:level<=13?70:level<=16?50:level<=18?30:20;
  if(max===10)return level<=5?100:level<=7?70:level===8?50:level===9?30:20;
  if(max===7)return [100,100,70,70,50,30,20][level-1];
  if(max===5)return [100,70,50,30,20][level-1];
  return Math.max(20,10*Math.floor(10/level));
}
export function enchantChange(wallet,uid,worn,index,id,rng=Math.random){
  const matches=wallet.inventory.filter(x=>x.uid===uid);
  const item=uid&&matches.length===1&&matches[0];
  if(!item||worn.has(uid)||!Number.isInteger(index)||!enchantSlots(item)[index])throw Error("請選擇已卸下的可附魔裝備");
  const current=enchantEntry(item,index);
  const next={...wallet},failures={...item.enchantFailures};
  delete failures[index];
  let applied=id;
  if(id===null){
    if(!current)throw Error("此槽沒有附魔");
  }else{
    if(!current&&enchantSlots(item).slice(0,index).some((_,j)=>!enchantEntry(item,j)))throw Error("請依序附魔");
    const option=enchantOptions(item,index).find(x=>x.id===id);
    if(!option?.effects.length)throw Error("無法套用此附魔或跳級");
    const stock=wallet.raidMaterials?.[option.material];
    if(!Number.isSafeInteger(stock)||stock<1)throw Error("副本材料不足");
    next.raidMaterials={...wallet.raidMaterials,[option.material]:stock-1};
    if(option.attempt<option.limit&&rng()>=option.chance/100){
      failures[index]={id,failed:option.attempt};
      applied=item.enchantments[index];
    }
  }
  const updated={...item,enchantments:enchantSlots(item).map((_,j)=>j===index?applied:item.enchantments?.[j]??null)};
  if(Object.keys(failures).length)updated.enchantFailures=failures;
  else delete updated.enchantFailures;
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
        const count=condition==="brooch"?Number(equipped.some(({inst:armor})=>armor.enchantments?.[2]===step&&enchantEntry(armor,2))):
          condition==="stone"?Number(enchantSlots(inst).some((_,j)=>inst.enchantments[j]===step&&enchantEntry(inst,j))):
          condition==="trio"?Number([312157,312188].every(id=>equipped.some(({inst:other})=>other.enchantments?.[2]===id&&enchantEntry(other,2)))):
          !condition?1:condition==="min"?Number(refine>=step):condition==="grade"?grade:
          Math.floor((condition==="refine"?refine:condition.split("+").reduce((sum,k)=>sum+(character.traits?.[k]??0),0))/step);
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
  if(entry.detail)return entry.detail;
  const parts=[];
  for(const [path,value,g,condition,step] of entry.effects){
    const [,k,sub]=path.split(".");
    if(k==="procs")continue;
    if(k==="cooldowns"){parts.push("技能冷卻 "+value/1000+" 秒");continue}
    const label=k==="magicAttackElement"&&sub!=="all"?({neutral:"無",fire:"火",water:"水",wind:"風",earth:"地",dark:"暗",holy:"聖",poison:"毒",ghost:"念",undead:"不死"}[sub]+"屬性魔傷%"):k==="skills"?"技能傷害%":(enchantLabels[sub]??"")+(enchantLabels[k]??k.toUpperCase());
    const prefix=(g?"DCBA"[g-1]+"階以上 ":"")+(!condition?"":condition==="brooch"?"搭配"+enchantDB.items[step].name+" ":condition==="grade"?"每階 ":condition==="min"?"精煉 +"+step+" 以上 ":condition==="refine"?"精煉每 +"+step+" ":condition+" 每 "+step+" ");
    const line=prefix+label.replace("%","")+(["fixed","cast","delay"].includes(k)?" −":" +")+value+(label.endsWith("%")?"%":"");
    if(k!=="skills"||!parts.includes(line))parts.push(line);
  }
  if(entry.effects.some(([key])=>key==="extra.enchantPierce"))parts.push("僅對有 RES／MRES 的目標生效，合計無視上限 50%");
  if(entry.note)parts.push(entry.note);
  return parts.join("、");
}
