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
