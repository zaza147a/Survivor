import enchantDB from "./survivor-enchants.json" with {type:"json"};

// User-provided TW tables. Store only the selected key, never a client-provided value.
const smithAffixBook=(()=>{
 const elements={neutral:"無",water:"水",earth:"地",fire:"火",wind:"風",poison:"毒",holy:"聖",dark:"暗",ghost:"念",undead:"不死"};
 const races={formless:"無形",undead:"不死",brute:"動物",plant:"植物",insect:"昆蟲",fish:"魚貝",demon:"惡魔",demihuman:"人形",angel:"天使",dragon:"龍"};
 const sizes={small:"小型",medium:"中型",large:"大型"},classes={normal:"一般",boss:"首領"};
 const val=(key,n,label)=>({id:key,name:label,effects:[[key,n]],detail:label});
 const group=(magic,kind,dict,n)=>Object.entries(dict).map(([key,label])=>
  val("affinity."+(magic?"magicDamage":"damage")+kind+"."+key,n,"對"+label+({Race:"族",Element:"屬性",Class:"階級",Size:""}[kind])+(magic?"魔法":"物理")+"傷害 +"+n+"%"));
 const stats=n=>["STR","AGI","VIT","INT","DEX","LUK"].map(k=>val("stats."+k.toLowerCase(),n,k+" +"+n));
 const trait=(k,n)=>val("traits."+k,n,k+" +"+n);
 const special=(k,n)=>val("special."+k.toLowerCase().replace(".",""),n,k+" +"+n);
 const hp=n=>val("extra.hp",n,"MHP +"+n),hpPct=n=>val("extra.hpRate",n,"MHP +"+n+"%");
 const attack=(m,n=120,p=15)=>[val(m?"extra.matk":"extra.atk",n,(m?"MATK":"ATK")+" +"+n),val(m?"rates.matkRate":"rates.atkRate",p,(m?"MATK":"ATK")+" +"+p+"%")];
 const aspd=n=>val("flat.aspdFlat",n,"ASPD +"+n),speed=val("flat.aspdRate",15,"攻擊後延遲 −15%");
 const cri=n=>val("flat.critical",n,"CRI +"+n),crit=n=>val("rates.criticalDamage",n,"暴擊傷害 +"+n+"%");
 const heal=n=>val("extra.heal",n,"治癒量 +"+n+"%"),cast=n=>val("extra.cast",n,"變動詠唱 −"+n+"%"),delay=n=>val("extra.delay",n,"技能後延遲 −"+n+"%");
 const range=n=>val("rates.rangedDamage",n,"遠距離物理傷害 +"+n+"%"),near=n=>val("rates.meleeDamage",n,"近距離物理傷害 +"+n+"%");
 const magic=n=>val("affinity.magicAttackElement.all",n,"全屬性魔法傷害 +"+n+"%");
 const dragon=m=>[
  [hp(5000),...stats(15),...attack(m),...group(m,"Race",races,10)],
  [hp(5000),trait(m?"SPL":"POW",8),trait("CON",8),...(m?[heal(15),speed]:[val("flat.hit",15,"HIT +15"),cri(15)]),...attack(m),...group(m,"Element",elements,10)],
  [aspd(1),...group(m,"Class",classes,15),...(m?[magic(15),cast(15),delay(7)]:[range(15),near(15),crit(7)]),special(m?"S.MATK":"P.ATK",15),special("RES",20),special("MRES",20),special(m?"H.PLUS":"C.RATE",10),...group(m,"Size",sizes,15)]
 ];
 const time=[hpPct(20),...attack(false),...attack(true),aspd(2),speed,val("flat.flee",40,"FLEE +40"),cri(15),crit(20),range(20),heal(20),delay(8),near(20)];
 const cloak=[hp(2000),hpPct(10),...attack(false,100,8),...attack(true,100,8),speed,val("flat.hit",50,"HIT +50"),val("flat.flee",50,"FLEE +50"),cri(10),crit(10),range(10),near(10),val("rates.hitDamage",10,"命中物理傷害 +10%"),magic(10),heal(10)];
 const book={};
 function register(base,lt,slots){
  const recipe=enchantDB.recipes[enchantDB.targets[lt]];
  book[base]=book[lt]=slots.map((slot,i)=>slot.map(entry=>({...entry,material:recipe?.[i]?.[0]?.[0]??([470183,490404].includes(lt)?6607:6671),level:1,maxLevel:1,chance:100,limit:1,attempt:1})));
 }
 register(450356,450358,dragon(false));
 register(450355,450357,dragon(true));
 register(450175,450299,[time,time,[
  ...[false,true].flatMap(m=>group(m,"Class",classes,20)),
  ...["def","mdef"].flatMap(k=>Object.entries(classes).map(([c,label])=>val("extra.pen."+k+"Class."+c,25,"無視"+label+"階級 "+k.toUpperCase()+" 25%"))),
  ...Object.entries(elements).map(([k,label])=>val("armor."+k,1,"鎧甲賦予"+label+"屬性"))
 ]]);
 register(490088,490452,[stats(10),[...attack(false),...attack(true),speed,cast(15),delay(8),heal(30)],
  [range(18),near(18),magic(18),...[false,true].flatMap(m=>group(m,"Class",classes,18)),...[false,true].flatMap(m=>group(m,"Size",sizes,18))]]);
 register(480076,480312,[[...cloak,cast(10),delay(15)],[...cloak,...["POW","SPL","STA","WIS","CON","CRT"].map(k=>trait(k,10)),special("P.ATK",10),special("S.MATK",10),...[true,false].flatMap(m=>group(m,"Class",{boss:"首領"},10))]]);
 // TWRO Scroll2 tables. Collapse repeated ranges at the maximum, excluding SP.
 const flat=(k,n)=>val("flat."+k,n,k.toUpperCase()+" +"+n);
 const both=fn=>[false,true].flatMap(fn);
 const power=(m,n)=>[...group(m,"Class",classes,n),...group(m,"Size",sizes,n)];
 const vs=(m,n)=>group(m,"Element",elements,n);
 const third=n=>[range(n),near(n),magic(n),...both(m=>[...power(m,n),...group(m,"Race",races,n)])];
 // Time_Essen_TW, Time_Energe_Ball_TW
 register(490030,490404,[stats(15),[...attack(false),...attack(true),speed,cast(15),delay(8),heal(30)],third(15)]);
 register(22202,470183,[
  [...stats(5),...["POW","SPL","STA","WIS","CON","CRT"].map(k=>trait(k,5))],
  [...attack(false),...attack(true),flat("flee",50),flat("hit",50),flat("def",100),flat("mdef",30),speed,cast(15),delay(10),heal(30),...both(m=>vs(m,12))],
  third(12)
 ]);
 // AA_Melee_TW, AA_Magic_TW, AS_F_TW
 const resist=(m,kind,dict,n)=>Object.entries(dict).map(([k,label])=>
  val("affinity."+(m?"magic":"physical")+"Resist"+kind+"."+k,n,"來自"+label+(kind==="TargetElement"?"屬性":"")+"魔物的"+(m?"魔法":"物理")+"傷害 −"+n+"%"));
 const melee=n=>val("rates.meleeResistance",n,"受到近距離物理傷害 −"+n+"%");
 register(15367,450385,[
  [hp(20000),hpPct(25)],
  [hp(5000),hpPct(15),...attack(false,100),...attack(true,100),...both(m=>group(m,"Race",races,15)),delay(8)],
  [...both(m=>resist(m,"Size",sizes,15)),melee(10),val("rates.rangedResistance",10,"受到遠距離物理傷害 −10%"),...both(m=>vs(m,15))]
 ]);
 register(22167,470205,[
  [hp(8000),hpPct(15)],both(m=>resist(m,"TargetElement",elements,10)),
  [melee(15),...["water","earth","fire","wind"].map(k=>val("affinity.resistElement."+k,5,elements[k]+"屬性攻擊抗性 +5%")),
   ...both(m=>resist(m,"Size",sizes,5)),heal(30),cast(15),delay(5),...resist(false,"Class",classes,10)]
 ]);
 register(450537,450538,dragon(false)); // Kore_Metal_TW
 const base=[hp(5000),hpPct(10),aspd(1),flat("def",50),flat("mdef",10),flat("flee",50)];
 const pct=(m,n)=>attack(m,120,n)[1];
 const pen=m=>Object.entries(classes).map(([c,label])=>{
  const k=m?"mdef":"def";
  return val("extra.pen."+k+"Class."+c,10,"無視"+label+"階級 "+k.toUpperCase()+" 10%");
 });
 const spell=(k,n)=>val("affinity.magicAttackElement."+k,n,elements[k]+"屬性魔法傷害 +"+n+"%");
 // SunShine_Sand, Dead_Soul_Record_TW
 register(480153,480410,[[...base,...both(m=>power(m,10)),...both(pen),range(12),near(12),pct(true,12),delay(15),cast(12),heal(20),spell("neutral",12),spell("holy",12),...both(m=>vs(m,12))]]);
 register(20748,20748,[[...base,...both(m=>power(m,10)),pct(false,8),pct(true,8),crit(10),delay(15),cast(12),heal(20)]]);
 for(const [id,lt,types] of [
  [480088,480428,["neutral","holy"]], // God_Favor_TW
  [480154,480399,["fire","dark"]], // Hell_fire_D_Box
  [480242,480482,["wind","ghost"]], // Psy_Wind_Orb
  [480276,480526,["water","earth"]], // Nature_Life
  [480601,480602,["undead","poison"]], // B_H_P_Stone_TW
  [480175,480554,["water","earth","fire","wind","holy","all"]] // Change_Mana_Stone
 ])register(id,lt,[[...base,...power(true,10),...pen(true),pct(true,8),delay(8),cast(12),heal(20),...vs(true,10),...types.map(k=>k==="all"?magic(10):spell(k,10))]]);
 for(const [id,lt,extras] of [
  [480452,480453,[crit(10),range(10)]], // Kingdom_Of_Power
  [480480,480481,[crit(10),near(10)]], // A_C_Relic
  [480149,480454,[range(8),near(8)]], // Battle_Aura_TW
  [480737,480738,[near(10),range(10),val("rates.hitDamage",10,"命中物理傷害 +10%")]] // Mecha_Core_TW, MHP +10% by request
 ])register(id,lt,[[...base,...power(false,8),...pen(false),pct(false,8),delay(8),cast(12),...vs(false,10),...extras]]);
 return book;
})();
export function smithAffixSlots(item){return smithAffixBook[item?.itemId]??[]}
export function smithAffixOptions(item,j){
 const options=smithAffixSlots(item)[j]??[];
 if(![15367,450385].includes(Number(item.itemId))||![1,2].includes(j))return options;
 const kind=id=>/^affinity\.(magicDamage|damage)(Race|Element)\./.exec(id)?.[1];
 const other=kind(item.smithAffixes?.[3-j]);
 return other?options.filter(o=>!kind(o.id)||kind(o.id)===other):options;
}
export function smithAffixEntry(item,j){return (j===2?smithAffixOptions(item,j):smithAffixSlots(item)[j])?.find(o=>o.id===item.smithAffixes?.[j])}
export function smithAffixChange(wallet,uid,worn,j,id){
 const matches=wallet.inventory.filter(x=>x.uid===uid),item=matches[0];
 if(!uid||matches.length!==1||worn.has(uid)||!Number.isInteger(j)||!smithAffixSlots(item)[j])throw Error("請選擇已卸下的詞綴裝備");
 const slots=smithAffixSlots(item),next={...wallet};
 if(id===null){
  if(!smithAffixEntry(item,j))throw Error("此欄沒有詞綴");
 }else{
  const option=smithAffixOptions(item,j).find(x=>x.id===id);
  if(!option||smithAffixEntry(item,j)||slots.slice(0,j).some((_,i)=>!smithAffixEntry(item,i)))throw Error("請依序設定空白詞綴欄");
  const stock=wallet.raidMaterials?.[option.material];
  if(!Number.isSafeInteger(stock)||stock<1)throw Error("副本材料不足");
  next.raidMaterials={...wallet.raidMaterials,[option.material]:stock-1};
 }
 const updated={...item,smithAffixes:slots.map((_,i)=>i===j?id:item.smithAffixes?.[i]??null)};
 if(!updated.smithAffixes.some(Boolean))delete updated.smithAffixes;
 next.inventory=wallet.inventory.map(x=>x===item?updated:x);
 return next;
}

// Each slot contains independent [material, first ID, ...upgrades] paths in TW order.
export function enchantSlots(item){
  const physical=enchantDB.recipes[enchantDB.targets[item?.itemId]]??[];
  if(!hasPerformerEnchantChoice(item))return physical;
  const magic=enchantDB.recipes[38900];
  // A cleared first slot must still respect any surviving second or third slot.
  for(const [index,slot] of physical.entries()){
    const id=item.enchantments?.[index];
    if(id==null)continue;
    if(slot.some(path=>path.indexOf(id)>0))return physical;
    if(magic[index].some(path=>path.indexOf(id)>0))return magic;
  }
  return physical.map((slot,i)=>slot.concat(magic[i]));
}
function hasPerformerEnchantChoice(item){
  return [570087,580087,570090,580090].includes(Number(item?.itemId));
}
export function enchantFamilyHint(item){
  return hasPerformerEnchantChoice(item)
    ?"首槽可選單手遠距物理或單手魔法，三槽須同系。清空全部附魔後可換系。":"";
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
    if(inst.smithAffixes)for(const [j] of smithAffixSlots(inst).entries()){
      const choice=smithAffixEntry(inst,j);
      if(!choice)continue;
      for(const [key,value] of choice.effects){
        if(key.startsWith("armor.")){(result.extra??={}).armorChoice=key.slice(6);continue}
        const parts=key.split("."),last=parts.pop();
        const obj=parts.reduce((o,k)=>o[k]??={},result);
        obj[last]=(obj[last]??0)+value;
      }
    }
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
