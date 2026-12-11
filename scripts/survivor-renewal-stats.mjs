// Renewal base stat calculations, independently implemented from rAthena
// 1c3305835acb7387463b9e1395c2b58082bc8a1b src/map/status.cpp.
// Equipment, buffs, weapon variance and damage calculations are separate.
const i=Math.trunc;
const rangedTypes=new Set(["Bow","Musical","Whip","Revolver","Rifle","Gatling","Shotgun","Grenade"]);
export function renewalBaseStats(level,stats,weaponType=""){
  const {str=1,agi=1,vit=1,int=1,dex=1,luk=1}=stats;
  const [primary,secondary]=rangedTypes.has(weaponType)?[dex,str]:[str,dex];
  return {
    statusAtk:i((primary*10+i(secondary*10/5)+i(luk*10/3)+i(level*10/4))/10),
    statusMatk:int+i(int/2)+i(dex/5)+i(luk/3)+i(level/4),
    hit:175+level+dex+i(luk/3),
    flee:100+level+agi+i(luk/5),
    softDef:i((level+vit)/2+agi/5),
    softMdef:i(int+level/4+(dex+vit)/5),
    criticalTenths:10+luk*3+i(level/10),
    perfectFleeTenths:10+luk
  };
}
export function renewalMonsterStats(m){
  return {statusAtk:m.Str+m.Level,
    weaponAtkMin:i(m.Attack*80/100),weaponAtkMax:i(m.Attack*120/100),
    matkMin:m.Int+m.Level+i(m.Attack2*70/100),
    matkMax:m.Int+m.Level+i(m.Attack2*130/100),
    hit:150+m.Level+m.Dex,flee:100+m.Level+m.Agi,
    softDef:i((m.Level+m.Vit)/2),softMdef:i((m.Int+m.Level)/4),
    hardDef:m.Defense,hardMdef:m.MagicDefense,
    race:m.Race,element:m.Element,elementLevel:m.ElementLevel,size:m.Size};
}

// Calculate from immutable original monster data on demand. Expired effects
// cannot leak into a later battle or change the shared catalog.
export function renewalEffectiveMonsterStats(monster, time, quagmire=null){
  const active=quagmire&&Number.isFinite(time)&&quagmire.until>time;
  const rank=active?Math.max(0,Math.min(5,Math.trunc(quagmire.rank)||0)):0;
  const agi=Math.max(0,monster.Agi-10*rank);
  const dex=Math.max(0,monster.Dex-10*rank);
  const effective={...monster,Agi:agi,Dex:dex};
  return {...renewalMonsterStats(effective),agi,dex,quagmireRank:rank};
}

// No name guessing or fallback to unrelated native monster stats.
export function renewalMonsterRecord(enemy, catalog, mapping){
  const id=enemy?.def?.id;
  if(typeof id!=="string"||!Object.hasOwn(mapping,id))return null;
  return catalog[String(mapping[id])]??null;
}
export function renewalHitChance(attackerHit, defenderFlee, min=5, max=100){
  if(!Number.isFinite(attackerHit)||!Number.isFinite(defenderFlee))return null;
  return Math.max(min,Math.min(max,attackerHit-defenderFlee))/100;
}

export function renewalAttributeRate(table, attack, defense, level){
  if(!Number.isInteger(level)||level<1||level>4)return null;
  const row=table?.[String(level)];
  if(!row||!Object.hasOwn(row,attack)||!Object.hasOwn(row[attack],defense))return null;
  const rate=row[attack][defense];
  return Number.isFinite(rate)?rate:null;
}

// Blacksmith Renewal modifiers retain their original calculation stage.
// Source: fixed rAthena status.cpp and battle.cpp. No global haste/ATK substitution.
export function renewalBlacksmithModifiers(ranks={},weaponType=""){
  const rank=(key,max)=>Math.max(0,Math.min(max,Math.trunc(ranks[key])||0));
  const hilt=rank("hiltBinding",1),research=rank("weaponResearch",10),temper=rank("skinTemper",5);
  const adrenaline=rank("adrenaline",5),perfection=rank("weaponPerfection",5),overthrust=rank("overthrust",5),maximize=rank("maximize",5);
  const adrenalineAllowed=["1hAxe","2hAxe","Mace"].includes(weaponType);
  const durationFactor=1+hilt*.1;
  return {
    str:hilt,masteryAtk:hilt*4,cartRevolutionMasteryAtk:0,
    weaponAtk:research*2,hitRateBonusPercent:research*2,
    neutralResistance:temper,fireResistance:temper*5,
    adrenaline:adrenaline&&adrenalineAllowed?{aspdRatePermille:300,durationMs:Math.round(adrenaline*30000*durationFactor)}:null,
    weaponPerfection:perfection?{ignoreSizeFix:true,durationMs:Math.round(perfection*10000*durationFactor)}:null,
    overthrust:overthrust?{skillRatioPoints:overthrust*5,durationMs:Math.round(overthrust*20000*durationFactor)}:null,
    maximize:maximize?{useMaximumWeaponRoll:true,originalSpIntervalMs:maximize*1000}:null
  };
}

// Renewal weapon component: variance, stat bonus, overrefine, weapon rate, then size.
// Inputs distinguish equipped item attack from already calculated status weapon attack.
export function renewalWeaponAttackComponent({itemAtk,statusWeaponAtk,weaponLevel,primaryStat,sizeRate=100,overrefine=0,weaponDamageRate=0,critical=false,maximize=false,ignoreSize=false},random=Math.random){
  if(![itemAtk,statusWeaponAtk,weaponLevel,primaryStat,sizeRate,overrefine,weaponDamageRate].every(Number.isFinite)||itemAtk<0||statusWeaponAtk<0||weaponLevel<1||primaryStat<0||sizeRate<0||overrefine<0)return null;
  const variance=5*itemAtk*weaponLevel/100,bonus=itemAtk*primaryStat/200;
  const min=Math.max(0,i(statusWeaponAtk-variance+bonus)),max=Math.min(65535,i(statusWeaponAtk+variance+bonus));
  if(min>max)return null;
  const roll=(lo,hi)=>lo+Math.min(hi-lo,Math.floor(Math.max(0,Math.min(1,random()))*(hi-lo+1)));
  const rolled=critical||maximize?max:roll(min,max);
  const refineBonus=overrefine>=1?roll(1,i(overrefine)):0;
  const beforeRate=rolled+refineBonus;
  const afterRate=beforeRate+i(beforeRate*weaponDamageRate/100);
  return {min,max,rolled,refineBonus,afterRate,damage:ignoreSize?afterRate:i(afterRate*sizeRate/100)};
}
export function renewalResearchHitChance(attackerHit,defenderFlee,researchRank=0,min=5,max=100){
  if(![attackerHit,defenderFlee,researchRank,min,max].every(Number.isFinite)||min>max)return null;
  const hit=attackerHit-defenderFlee;
  const rank=Math.max(0,Math.min(10,i(researchRank)));
  return Math.max(min,Math.min(max,hit+i(hit*rank*2/100)))/100;
}

// Fixed Renewal db/size_fix.yml + db/re/size_fix.yml override (small/medium/large).
const renewalSizeFix=Object.freeze({
  Fist:[100,100,100],Dagger:[100,75,50],"1hSword":[75,100,75],"2hSword":[75,75,100],
  "1hSpear":[75,75,100],"2hSpear":[75,75,100],"1hAxe":[50,75,100],"2hAxe":[50,75,100],
  Mace:[75,100,100],"2hMace":[100,100,100],Staff:[100,100,100],"2hStaff":[100,100,100],
  Bow:[100,100,75],Musical:[75,100,75],Whip:[75,100,75],Book:[100,100,50],
  Katar:[75,100,75],Knuckle:[100,100,75],Revolver:[100,100,100],Rifle:[100,100,100],
  Gatling:[100,100,100],Shotgun:[100,100,100],Grenade:[100,100,100],Huuma:[100,100,100]
});
export function renewalWeaponSizeRate(type,size){
  const index=typeof size==="string"?["Small","Medium","Large"].indexOf(size):-1;
  if(index<0||!Object.hasOwn(renewalSizeFix,type))return null;
  return renewalSizeFix[type][index];
}
// Only exact original IDs may supply weapon data. Starter exceptions preserve
// the original combat fields but permit Base Lv1, per Survivor rules.
const renewalStarterWeapons=[
  [1101,"Sword","1hSword",25,0,3,1,2],
  [1201,"Knife","Dagger",17,0,3,1,1],
  [1301,"Axe","1hAxe",38,0,3,1,3],
  [1501,"Club","Mace",23,0,3,1,2],
  [1601,"Rod","Staff",15,30,3,1,1],
  [1701,"Bow","Bow",15,0,3,5,4],
  [13101,"Six_Shooter_","Revolver",30,0,2,7,10]
];
export function renewalWeaponCatalog(items){
  const records=new Map();
  for(const item of Object.values(items??{})){
    if(item.Type!=="Weapon"||!Number.isInteger(item.Id)||!Number.isFinite(item.Attack)||!Number.isInteger(item.WeaponLevel)||!Object.hasOwn(renewalSizeFix,item.SubType))continue;
    if(records.has(item.Id))throw Error("Duplicate Renewal weapon ID: "+item.Id);
    records.set(item.Id,{...item});
  }
  for(const [Id,AegisName,SubType,Attack,MagicAttack,Slots,Range,EquipLevelMin] of renewalStarterWeapons){
    const original=records.get(Id)??{Id,AegisName,Type:"Weapon",SubType,Attack,MagicAttack,Slots,Range,WeaponLevel:1,EquipLevelMin};
    records.set(Id,{...original,originalEquipLevelMin:original.EquipLevelMin??EquipLevelMin,EquipLevelMin:1,starter:true});
  }
  return records;
}

// Fixed rAthena db/re/refine.yml; raw bonuses in hundredths.
// Quality is Survivor-specific, not original enchantgrade.
const renewalRefineTable={"Armor":{"1":[[0,0],[100,0],[200,0],[300,0],[400,0],[600,0],[800,0],[1000,0],[1200,0],[1500,0],[1800,0],[2100,0],[2400,0],[2800,0],[3200,0],[3600,0],[4000,0],[4500,0],[5000,0],[5500,0],[6000,0]],"2":[[0,0],[120,0],[240,0],[360,0],[480,0],[720,0],[960,0],[1200,0],[1440,0],[1800,0],[2160,0],[2520,0],[2880,0],[3360,0],[3840,0],[4320,0],[4800,0],[5400,0],[6000,0],[6600,0],[7200,0]]},"Weapon":{"1":[[0,0],[200,0],[400,0],[600,0],[800,0],[1000,0],[1200,0],[1400,0],[1600,300],[1800,600],[2000,900],[2200,1200],[2400,1500],[2600,1800],[2800,2100],[3000,2400],[4800,2700],[5100,3000],[5400,3300],[5700,3600],[6000,3900]],"2":[[0,0],[300,0],[600,0],[900,0],[1200,0],[1500,0],[1800,0],[2100,500],[2400,1000],[2700,1500],[3000,2000],[3300,2500],[3600,3000],[3900,3500],[4200,4000],[4500,4500],[8000,5000],[8500,5500],[9000,6000],[9500,6500],[10000,7000]],"3":[[0,0],[500,0],[1000,0],[1500,0],[2000,0],[2500,0],[3000,800],[3500,1600],[4000,2400],[4500,3200],[5000,4000],[5500,4800],[6000,5600],[6500,6400],[7000,7200],[7500,8000],[11200,8800],[11900,9600],[12600,10400],[13300,11200],[14000,12000]],"4":[[0,0],[700,0],[1400,0],[2100,0],[2800,0],[3500,1400],[4200,2800],[4900,4200],[5600,5600],[6300,7000],[7000,8400],[7700,9800],[8400,11200],[9100,12600],[9800,14000],[10500,15400],[16000,16800],[17000,18200],[18000,19600],[19000,21000],[20000,22400]],"5":[[0,0],[800,0],[1600,0],[2400,0],[3200,0],[4000,0],[4800,0],[5600,0],[6400,0],[7200,0],[8000,0],[8800,0],[9600,0],[10400,0],[11200,0],[12000,0],[12800,0],[13600,0],[14400,0],[15200,0],[16000,0]]},"Shadow_Armor":{"1":[[0,0],[0,0],[0,0],[0,0],[0,0],[0,0],[0,0],[0,0],[0,0],[0,0],[0,0]]},"Shadow_Weapon":{"1":[[0,0],[0,0],[0,0],[0,0],[0,0],[0,0],[0,0],[0,0],[0,0],[0,0],[0,0]]}};
const renewalQualityPercent=[100,102,105,110,115];
export function renewalRefineBonus(group,level,refine){
  if(!Number.isInteger(level)||!Number.isInteger(refine)||refine<0)return null;
  const row=renewalRefineTable[group]?.[level]?.[refine];
  return row?{bonusHundredths:row[0],randomBonusHundredths:row[1],bonus:i(row[0]/100),randomBonus:i(row[1]/100)}:null;
}
export function renewalQualityBase(value,quality){
  if(!Number.isFinite(value)||value<0||!Number.isInteger(quality)||quality<0||quality>=renewalQualityPercent.length)return null;
  return i(value*renewalQualityPercent[quality]/100);
}
export function renewalEquippedWeaponStats(item,{quality=0,refine=0}={}){
  if(item?.Type!=="Weapon")return null;
  const atk=renewalQualityBase(item.Attack,quality),matk=renewalQualityBase(item.MagicAttack??0,quality);
  const row=renewalRefineBonus("Weapon",item.WeaponLevel,refine);
  if(atk===null||matk===null||!row)return null;
  return {itemAtk:atk,itemMatk:matk,refineAtk:row.bonus,refineMatk:item.SubType==="Bow"?0:row.bonus,overrefine:row.randomBonus,weaponLevel:item.WeaponLevel,patk:item.WeaponLevel===5?refine*2:0,smatk:item.WeaponLevel===5?refine*2:0};
}
// Armor refine DEF rounds once after summing all equipped armor pieces.
export function renewalArmorRefineDefense(pieces){
  let total=0;
  for(const piece of pieces){const row=renewalRefineBonus("Armor",piece.level,piece.refine);if(!row)return null;total+=row.bonusHundredths;}
  return i((total+50)/100);
}
