import {twRate,twEffectiveHardDefense,twEffectiveHardPhysicalDefense} from "./survivor-taiwan-renewal.mjs";

// Renewal base stat calculations, independently implemented from rAthena
// 1c3305835acb7387463b9e1395c2b58082bc8a1b src/map/status.cpp.
// Equipment, buffs, weapon variance and damage calculations are separate.
const i=Math.trunc;
const rangedTypes=new Set(["Bow","Musical","Whip","Revolver","Rifle","Gatling","Shotgun","Grenade"]);
export function renewalBaseStats(level,stats,weaponType=""){
  const {str=1,agi=1,vit=1,int=1,dex=1,luk=1}=stats;
  const traits=stats.ext?.renewalLoadout?.traits;
  const [primary,secondary]=rangedTypes.has(weaponType)?[dex,str]:[str,dex];
  return {
    statusAtk:(traits?.atk??0)+i((primary*10+i(secondary*10/5)+i(luk*10/3)+i(level*10/4))/10),
    statusMatk:(traits?.matk??0)+int+i(int/2)+i(dex/5)+i(luk/3)+i(level/4),
    hit:(traits?.accuracy??0)+175+level+dex+i(luk/3),
    flee:(traits?.accuracy??0)+100+level+agi+i(luk/5),
    softDef:i((level+vit)/2+agi/5),
    softMdef:i(int+level/4+(dex+vit)/5),
    criticalTenths:10+luk*3+level/10,
    perfectFleeTenths:10+luk
  };
}
// Fixed Renewal job growth, before VIT, equipment and temporary run bonuses.
export function renewalJobBaseHp(level, job) {
  if (!Number.isInteger(level) || level<1 || !job) return null;
  const exact=job.hp?.[level-job.start];
  if(exact>0)return exact;
  // Base level is shared between routes. Use the final row of a capped job on a higher-level save.
  if(job.tableOnly&&!(level>=job.estimatedFrom)){
    return level>=job.start+job.hp.length?job.hp.at(-1):null;
  }
  let hp=35+Math.floor(level*job.increase/100);
  for(let current=2;current<=level;current++)hp+=Math.floor(job.factor*current/100+.5);
  return hp;
}
// Flat original card bonuses remain in Renewal units, never native dodge fractions.
export function renewalPlayerDerivedStats(level,stats,weaponType="",bonuses={}){
  const base=renewalBaseStats(level,stats,weaponType);
  const flat=key=>Number.isFinite(bonuses[key])?Math.trunc(bonuses[key]):0;
  return {...base,
    hit:Math.max(0,base.hit+flat("hit")),
    flee:Math.max(0,base.flee+flat("flee")),
    criticalTenths:Math.max(0,base.criticalTenths+10*flat("critical")),
    perfectFleeTenths:Math.max(0,base.perfectFleeTenths+10*flat("perfectFlee")),
    hardDef:Math.max(0,flat("def")),
    hardMdef:Math.max(0,flat("mdef"))
  };
}
export function renewalCollectCardFlatBonuses(cards){
  const result={hit:0,flee:0,critical:0,perfectFlee:0,def:0,mdef:0,aspdFlat:0,aspdRate:0};
  for(const card of cards){
    const parsed=renewalCardEffects(card);
    if(!parsed)continue;
    for(const key of Object.keys(result))result[key]+=parsed.effects[key]??0;
  }
  return result;
}
export function renewalMonsterStats(m){
  const bounds=m.DivineAttack;
  return {statusAtk:m.Str+m.Level,
    weaponAtkMin:i(m.Attack*80/100),weaponAtkMax:i(m.Attack*120/100),
    matkMin:m.Int+m.Level+i(m.Attack2*70/100),
    matkMax:m.Int+m.Level+i(m.Attack2*130/100),
    ...(bounds?{weaponAtkMin:bounds[0]-m.Str-m.Level,weaponAtkMax:bounds[1]-m.Str-m.Level,
      matkMin:bounds[2],matkMax:bounds[3]}:{}),
    hit:150+m.Level+m.Dex,flee:100+m.Level+m.Agi,
    softDef:i((m.Level+m.Vit)/2),softMdef:i((m.Int+m.Level)/4),
    hardDef:m.Defense,hardMdef:m.MagicDefense,
    race:m.Race,element:m.Element,elementLevel:m.ElementLevel,size:m.Size};
}

// Calculate from immutable original monster data on demand. Expired effects
// cannot leak into a later battle or change the shared catalog.
export function renewalEffectiveMonsterStats(monster, time, quagmire=null, agiPenalty=0, marsh=null){
  const active=quagmire&&Number.isFinite(time)&&quagmire.until>time;
  const rank=active?Math.max(0,Math.min(5,Math.trunc(quagmire.rank)||0)):0;
  // Renewal status_calc_agi/dex applies Marsh after Quagmire's flat penalty.
  const percent=marsh?.until>time?6*marsh.r:0;
  const reduced=n=>Math.max(0,n-Math.trunc(n*percent/100));
  const agi=reduced(monster.Agi-10*rank-agiPenalty);
  const dex=reduced(monster.Dex-10*rank);
  const effective={...monster,Agi:agi,Dex:dex};
  return {...renewalMonsterStats(effective),agi,dex,quagmireRank:rank};
}

// No name guessing or fallback to unrelated native monster stats.
// Fixed rAthena status.cpp and battle_calc_base_damage: non-PC weapon
// variance uses an exclusive upper bound; base ATK is added only to weapon.
export function renewalMonsterAttackRoll(stats,kind,roll){
  if(!Number.isFinite(roll)||roll<0||roll>=1||!["weapon","magic"].includes(kind))return null;
  const weapon=kind==="weapon",min=weapon?stats?.weaponAtkMin:stats?.matkMin,max=weapon?stats?.weaponAtkMax:stats?.matkMax;
  const base=weapon?stats?.statusAtk:0;
  if(![min,max,base].every(Number.isFinite)||min<0||max<min||base<0)return null;
  return Math.trunc(base)+Math.trunc(min)+Math.floor(roll*(Math.trunc(max)-Math.trunc(min)));
}
// Preserve the Survivor instance's existing difficulty, elite and spawn
// modifiers without applying them a second time to the original attack roll.
export function renewalScaledMonsterNormalAttack(stats,nativeBase,nativeCurrent,roll){
  if(!Number.isFinite(nativeBase)||nativeBase<=0||!Number.isFinite(nativeCurrent)||nativeCurrent<0)return null;
  const raw=renewalMonsterAttackRoll(stats,"weapon",roll);
  return raw===null?null:Math.max(nativeCurrent>0?1:0,Math.round(raw*nativeCurrent/nativeBase));
}
export function renewalMonsterRecord(enemy, catalog, mapping){
  if(enemy?.survivorDummyRecord)return enemy.survivorDummyRecord;
  const id=enemy?.def?.id;
  if(typeof id!=="string"||!Object.hasOwn(mapping,id))return null;
  return catalog[String(mapping[id])]??null;
}
export function renewalHitChance(attackerHit, defenderFlee, min=5, max=100){
  if(!Number.isFinite(attackerHit)||!Number.isFinite(defenderFlee))return null;
  return Math.max(min,Math.min(max,attackerHit-defenderFlee))/100;
}

export function renewalRankedSkillHitChance(attackerHit, defenderFlee, rank){
 const raw=attackerHit-defenderFlee;
 if(![attackerHit,defenderFlee,rank].every(Number.isFinite)||rank<1)return null;
 return renewalHitChance(raw+Math.trunc(raw*5*rank/100),0);
}

// Explicit hit classes only. Magic, fixed damage and unknown sources do not
// inherit a weapon accuracy roll. Critical is determined by the caller first.
export function renewalWeaponHitResult(attacker,defender,{critical=false,ignoreFlee=false,roll=0}={}){
  if(!Number.isFinite(roll)||roll<0||roll>=1)return null;
  if(critical||ignoreFlee)return true;
  const chance=renewalHitChance(attacker?.hit,defender?.flee);
  return chance===null?null:roll<chance;
}

// Fixed rAthena battle.cpp Renewal ordinary weapon and magic defense stages.
// Skill exceptions (piercing, alternate DEF formula, infinite defense) must be
// resolved by the caller; this is not a complete damage pipeline.
// Normal weapon attacks check lucky dodge before critical and ordinary flee.
export function renewalNormalAttackAvoidance(attacker,defender,{luckyRoll,hitRoll,critical=false}={}){
  if(!Number.isFinite(defender?.perfectFleeTenths)||![luckyRoll,hitRoll].every(v=>Number.isFinite(v)&&v>=0&&v<1))return null;
  if(luckyRoll<Math.max(0,Math.min(1000,defender.perfectFleeTenths))/1000)return "lucky";
  const landed=renewalWeaponHitResult(attacker,defender,{critical,roll:hitRoll});
  return landed===null?null:landed?"hit":"miss";
}
export function renewalDefenseDamage(damage,defender,kind,{ignoreDefense=false,penetration=0,flatWeaponDef=false}={}){
  if(!Number.isFinite(damage)||damage<0||!["weapon","magic"].includes(kind))return null;
  if(ignoreDefense)return Math.trunc(damage);
  const hard=kind==="weapon"?defender?.hardDef:defender?.hardMdef;
  const soft=kind==="weapon"?defender?.softDef:defender?.softMdef;
  if(!Number.isFinite(hard)||!Number.isFinite(soft))return null;
  const effectiveHard=kind==="weapon"?twEffectiveHardPhysicalDefense:twEffectiveHardDefense;
  const defense=effectiveHard(Math.max(0,Math.trunc(hard)),penetration),scale=kind==="weapon"?4000:1000;
  if(defense===null)return null;
  if(kind==="weapon"&&flatWeaponDef)return Math.max(damage>0?1:0,Math.trunc(damage)-defense-Math.trunc(soft));
  return Math.max(damage>0?1:0,Math.trunc(Math.trunc(damage)*(scale+defense)/(scale+10*defense))-Math.trunc(soft));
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
    adrenaline:adrenaline&&adrenalineAllowed?{skillRate:40,durationMs:Math.round(adrenaline*30000*durationFactor)}:null,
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
// db/re/item_db_equip.yml @ 1c330583, starter restrictions without a drop catalog.
const starterJobs={
  "1101": "Alchemist Assassin Blacksmith Crusader Knight Merchant Novice Rogue SuperNovice Swordman Thief",
  "1201": "Alchemist Archer Assassin BardDancer Blacksmith Crusader Hunter KagerouOboro Knight Mage Merchant Ninja Novice Rogue Sage SoulLinker SuperNovice Swordman Thief Wizard",
  "1601": "Acolyte Mage Monk Novice Priest Sage SoulLinker SuperNovice Wizard",
  "1301": "Alchemist Assassin Blacksmith Crusader Knight Merchant Novice SuperNovice Swordman",
  "1501": "Acolyte Alchemist Blacksmith Crusader Knight Merchant Monk Novice Priest SuperNovice Swordman",
  "1701": "Archer BardDancer Hunter Rogue Thief",
  "13101": "Gunslinger Rebellion"
};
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
    const original=records.get(Id)??{Id,AegisName,Type:"Weapon",SubType,Attack,MagicAttack,Slots,Range,WeaponLevel:1,EquipLevelMin,
      Jobs:Object.fromEntries(starterJobs[Id].split(" ").map(key=>[key,true])),Locations:{[SubType==="Revolver"||SubType==="Bow"?"Both_Hand":"Right_Hand"]:true}};
    records.set(Id,{...original,originalEquipLevelMin:original.EquipLevelMin??EquipLevelMin,EquipLevelMin:1,starter:true});
  }
  // Solo Druid eligibility for shared weapons only. The locked db/re predates this job.
  for(const row of records.values()){
    const jobs=row.Jobs;
    if(!jobs||Object.hasOwn(jobs,"Druid"))continue;
    const shared=row.SubType==="Dagger"?jobs.Thief&&jobs.Swordman:
      ["1hAxe","2hAxe","Mace"].includes(row.SubType)&&jobs.Knight&&jobs.Blacksmith;
    if(shared)row.Jobs={...jobs,Druid:true};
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
export function renewalEquippedWeaponStats(item,{quality=0,refine=0,equipmentGrade=""}={}){
  if(item?.Type!=="Weapon")return null;
  const atk=renewalQualityBase(item.Attack,quality),matk=renewalQualityBase(item.MagicAttack??0,quality);
  const row=renewalRefineBonus("Weapon",item.WeaponLevel,refine);
  if(atk===null||matk===null||!row)return null;
  // Landgris ComputRefineATK, grade multipliers in tenths. Floor once per weapon.
  const grade=["","D","C","B","A"].indexOf(equipmentGrade);
  const fifth=item.WeaponLevel===5;
  const bonus=fifth&&grade>0?Math.floor(refine*[80,88,104,120,160][grade]/10):row.bonus;
  const noMagic=!fifth&&["Bow","Revolver","Shotgun","Gatling","Rifle"].includes(item.SubType);
  return {itemAtk:atk,itemMatk:matk,refineAtk:bonus,refineMatk:noMagic?0:bonus,overrefine:fifth||noMagic?0:row.randomBonus,weaponLevel:item.WeaponLevel,patk:item.WeaponLevel===5?refine*2:0,smatk:item.WeaponLevel===5?refine*2:0};
}
// Armor refine DEF rounds once after summing all equipped armor pieces.
// Single weapon component for a mapped equipped weapon. Keep status ATK
// separate so size never multiplies it. Other attack parts remain caller-owned.
export function renewalEquippedWeaponRoll(item,instance,stats,size,{critical=false,maximize=false,ignoreSize=false}={},random=Math.random){
  const gear=renewalEquippedWeaponStats(item,instance);
  const sizeRate=renewalWeaponSizeRate(item?.SubType,size);
  if(!gear||sizeRate===null)return null;
  const primaryStat=rangedTypes.has(item.SubType)?stats?.dex:stats?.str;
  return renewalWeaponAttackComponent({itemAtk:gear.itemAtk,statusWeaponAtk:gear.itemAtk+gear.refineAtk,weaponLevel:gear.weaponLevel,primaryStat,sizeRate,overrefine:gear.overrefine,critical,maximize,ignoreSize},random);
}
export function renewalArmorRefineDefense(pieces){
  let total=0;
  for(const piece of pieces){const row=renewalRefineBonus("Armor",piece.level,piece.refine);if(!row)return null;total+=row.bonusHundredths;}
  return i((total+50)/100);
}

// Original refine chance/cost data, target refine level indexed.
const renewalRefineCosts={"Armor":{"1":{"1":{"Normal":{"Rate":10000,"Price":2000,"Material":"Elunium"},"HD":{"Rate":10000,"Price":20000,"Material":"HD_Elunium"},"Enriched":{"Rate":10000,"Price":2000,"Material":"Enriched_Elunium"}},"2":{"Normal":{"Rate":10000,"Price":2000,"Material":"Elunium"},"HD":{"Rate":10000,"Price":20000,"Material":"HD_Elunium"},"Enriched":{"Rate":10000,"Price":2000,"Material":"Enriched_Elunium"}},"3":{"Normal":{"Rate":10000,"Price":2000,"Material":"Elunium"},"HD":{"Rate":10000,"Price":20000,"Material":"HD_Elunium"},"Enriched":{"Rate":10000,"Price":2000,"Material":"Enriched_Elunium"}},"4":{"Normal":{"Rate":10000,"Price":2000,"Material":"Elunium"},"HD":{"Rate":10000,"Price":20000,"Material":"HD_Elunium"},"Enriched":{"Rate":10000,"Price":2000,"Material":"Enriched_Elunium"}},"5":{"Normal":{"Rate":6000,"Price":2000,"Material":"Elunium","BreakingRate":10000},"HD":{"Rate":6000,"Price":20000,"Material":"HD_Elunium","DowngradeAmount":1},"Enriched":{"Rate":9000,"Price":2000,"Material":"Enriched_Elunium","BreakingRate":10000}},"6":{"Normal":{"Rate":4000,"Price":2000,"Material":"Elunium","BreakingRate":10000},"HD":{"Rate":4000,"Price":20000,"Material":"HD_Elunium","DowngradeAmount":1},"Enriched":{"Rate":7000,"Price":2000,"Material":"Enriched_Elunium","BreakingRate":10000}},"7":{"Normal":{"Rate":4000,"Price":2000,"Material":"Elunium","BreakingRate":10000},"HD":{"Rate":4000,"Price":20000,"Material":"HD_Elunium","DowngradeAmount":1},"Enriched":{"Rate":7000,"Price":2000,"Material":"Enriched_Elunium","BreakingRate":10000}},"8":{"Normal":{"Rate":2000,"Price":2000,"Material":"Elunium","BreakingRate":10000},"HD":{"Rate":2000,"Price":20000,"Material":"HD_Elunium","DowngradeAmount":1},"Enriched":{"Rate":4000,"Price":2000,"Material":"Enriched_Elunium","BreakingRate":10000}},"9":{"Normal":{"Rate":2000,"Price":2000,"Material":"Elunium","BreakingRate":10000},"HD":{"Rate":2000,"Price":20000,"Material":"HD_Elunium","DowngradeAmount":1},"Enriched":{"Rate":4000,"Price":2000,"Material":"Enriched_Elunium","BreakingRate":10000}},"10":{"Normal":{"Rate":900,"Price":2000,"Material":"Elunium","BreakingRate":10000},"HD":{"Rate":900,"Price":20000,"Material":"HD_Elunium","DowngradeAmount":1},"Enriched":{"Rate":2000,"Price":2000,"Material":"Enriched_Elunium","BreakingRate":10000}},"11":{"Normal":{"Rate":800,"Price":100000,"Material":"Carnium","BreakingRate":2000,"DowngradeAmount":3},"HD":{"Rate":800,"Price":100000,"Material":"HD_Carnium","DowngradeAmount":1}},"12":{"Normal":{"Rate":800,"Price":100000,"Material":"Carnium","BreakingRate":2000,"DowngradeAmount":3},"HD":{"Rate":800,"Price":100000,"Material":"HD_Carnium","DowngradeAmount":1}},"13":{"Normal":{"Rate":800,"Price":100000,"Material":"Carnium","BreakingRate":2000,"DowngradeAmount":3},"HD":{"Rate":800,"Price":100000,"Material":"HD_Carnium","DowngradeAmount":1}},"14":{"Normal":{"Rate":800,"Price":100000,"Material":"Carnium","BreakingRate":2000,"DowngradeAmount":3},"HD":{"Rate":800,"Price":100000,"Material":"HD_Carnium","DowngradeAmount":1}},"15":{"Normal":{"Rate":700,"Price":100000,"Material":"Carnium","BreakingRate":2000,"DowngradeAmount":3},"HD":{"Rate":700,"Price":100000,"Material":"HD_Carnium","DowngradeAmount":1}},"16":{"Normal":{"Rate":700,"Price":100000,"Material":"Carnium","BreakingRate":2000,"DowngradeAmount":3},"HD":{"Rate":700,"Price":100000,"Material":"HD_Carnium","DowngradeAmount":1}},"17":{"Normal":{"Rate":700,"Price":100000,"Material":"Carnium","BreakingRate":2000,"DowngradeAmount":3},"HD":{"Rate":700,"Price":100000,"Material":"HD_Carnium","DowngradeAmount":1}},"18":{"Normal":{"Rate":700,"Price":100000,"Material":"Carnium","BreakingRate":2000,"DowngradeAmount":3},"HD":{"Rate":700,"Price":100000,"Material":"HD_Carnium","DowngradeAmount":1}},"19":{"Normal":{"Rate":500,"Price":100000,"Material":"Carnium","BreakingRate":2000,"DowngradeAmount":3},"HD":{"Rate":500,"Price":100000,"Material":"HD_Carnium","DowngradeAmount":1}},"20":{"Normal":{"Rate":500,"Price":100000,"Material":"Carnium","BreakingRate":2000,"DowngradeAmount":3},"HD":{"Rate":500,"Price":100000,"Material":"HD_Carnium","DowngradeAmount":1}}},"2":{"1":{"Normal":{"Rate":10000,"Price":50000,"Material":"Ethernium"},"Enriched":{"Rate":10000,"Price":50000,"Material":"Enriched_Ethernium"}},"2":{"Normal":{"Rate":10000,"Price":50000,"Material":"Ethernium"},"Enriched":{"Rate":10000,"Price":50000,"Material":"Enriched_Ethernium"}},"3":{"Normal":{"Rate":10000,"Price":50000,"Material":"Ethernium"},"Enriched":{"Rate":10000,"Price":50000,"Material":"Enriched_Ethernium"}},"4":{"Normal":{"Rate":6000,"Price":50000,"Material":"Ethernium","DowngradeAmount":3},"Enriched":{"Rate":9000,"Price":50000,"Material":"Enriched_Ethernium","DowngradeAmount":1}},"5":{"Normal":{"Rate":6000,"Price":50000,"Material":"Ethernium","DowngradeAmount":3},"Enriched":{"Rate":7000,"Price":50000,"Material":"Enriched_Ethernium","DowngradeAmount":1}},"6":{"Normal":{"Rate":4000,"Price":50000,"Material":"Ethernium","DowngradeAmount":3},"Enriched":{"Rate":6000,"Price":50000,"Material":"Enriched_Ethernium","DowngradeAmount":1}},"7":{"Normal":{"Rate":4000,"Price":50000,"Material":"Ethernium","DowngradeAmount":3},"Enriched":{"Rate":6000,"Price":50000,"Material":"Enriched_Ethernium","DowngradeAmount":1}},"8":{"Normal":{"Rate":2000,"Price":50000,"Material":"Ethernium","DowngradeAmount":3},"Enriched":{"Rate":4000,"Price":50000,"Material":"Enriched_Ethernium","DowngradeAmount":1}},"9":{"Normal":{"Rate":2000,"Price":50000,"Material":"Ethernium","DowngradeAmount":3},"Enriched":{"Rate":4000,"Price":50000,"Material":"Enriched_Ethernium","DowngradeAmount":1}},"10":{"Normal":{"Rate":900,"Price":50000,"Material":"Ethernium","DowngradeAmount":3},"Enriched":{"Rate":2000,"Price":50000,"Material":"Enriched_Ethernium","DowngradeAmount":1}},"11":{"Normal":{"Rate":800,"Price":100000,"Material":"Etel_Carnium","BreakingRate":10000},"HD":{"Rate":1500,"Price":100000,"Material":"HD_Ethernium","BreakingRate":10000}},"12":{"Normal":{"Rate":800,"Price":100000,"Material":"Etel_Carnium","BreakingRate":10000},"HD":{"Rate":1500,"Price":100000,"Material":"HD_Ethernium","BreakingRate":10000}},"13":{"Normal":{"Rate":800,"Price":100000,"Material":"Etel_Carnium","BreakingRate":10000},"HD":{"Rate":1500,"Price":100000,"Material":"HD_Ethernium","BreakingRate":10000}},"14":{"Normal":{"Rate":800,"Price":100000,"Material":"Etel_Carnium","BreakingRate":10000},"HD":{"Rate":1500,"Price":100000,"Material":"HD_Ethernium","BreakingRate":10000}},"15":{"Normal":{"Rate":700,"Price":100000,"Material":"Etel_Carnium","BreakingRate":10000},"HD":{"Rate":1000,"Price":100000,"Material":"HD_Ethernium","BreakingRate":10000}},"16":{"Normal":{"Rate":700,"Price":100000,"Material":"Etel_Carnium","BreakingRate":10000},"HD":{"Rate":1000,"Price":100000,"Material":"HD_Etel_Carnium","BreakingRate":10000}},"17":{"Normal":{"Rate":700,"Price":100000,"Material":"Etel_Carnium","BreakingRate":10000},"HD":{"Rate":1000,"Price":100000,"Material":"HD_Etel_Carnium","BreakingRate":10000}},"18":{"Normal":{"Rate":700,"Price":100000,"Material":"Etel_Carnium","BreakingRate":10000},"HD":{"Rate":1000,"Price":100000,"Material":"HD_Etel_Carnium","BreakingRate":10000}},"19":{"Normal":{"Rate":500,"Price":100000,"Material":"Etel_Carnium","BreakingRate":10000},"HD":{"Rate":700,"Price":100000,"Material":"HD_Etel_Carnium","BreakingRate":10000}},"20":{"Normal":{"Rate":500,"Price":100000,"Material":"Etel_Carnium","BreakingRate":10000},"HD":{"Rate":700,"Price":100000,"Material":"HD_Etel_Carnium","BreakingRate":10000}}}},"Weapon":{"1":{"1":{"Normal":{"Rate":10000,"Price":50,"Material":"Phracon"},"HD":{"Rate":10000,"Price":20000,"Material":"HD_Oridecon"},"Enriched":{"Rate":10000,"Price":2000,"Material":"Enriched_Oridecon"}},"2":{"Normal":{"Rate":10000,"Price":50,"Material":"Phracon"},"HD":{"Rate":10000,"Price":20000,"Material":"HD_Oridecon"},"Enriched":{"Rate":10000,"Price":2000,"Material":"Enriched_Oridecon"}},"3":{"Normal":{"Rate":10000,"Price":50,"Material":"Phracon"},"HD":{"Rate":10000,"Price":20000,"Material":"HD_Oridecon"},"Enriched":{"Rate":10000,"Price":2000,"Material":"Enriched_Oridecon"}},"4":{"Normal":{"Rate":10000,"Price":50,"Material":"Phracon"},"HD":{"Rate":10000,"Price":20000,"Material":"HD_Oridecon"},"Enriched":{"Rate":10000,"Price":2000,"Material":"Enriched_Oridecon"}},"5":{"Normal":{"Rate":10000,"Price":50,"Material":"Phracon"},"HD":{"Rate":10000,"Price":20000,"Material":"HD_Oridecon"},"Enriched":{"Rate":10000,"Price":2000,"Material":"Enriched_Oridecon"}},"6":{"Normal":{"Rate":10000,"Price":50,"Material":"Phracon"},"HD":{"Rate":10000,"Price":20000,"Material":"HD_Oridecon"},"Enriched":{"Rate":10000,"Price":2000,"Material":"Enriched_Oridecon"}},"7":{"Normal":{"Rate":10000,"Price":50,"Material":"Phracon"},"HD":{"Rate":10000,"Price":20000,"Material":"HD_Oridecon"},"Enriched":{"Rate":10000,"Price":2000,"Material":"Enriched_Oridecon"}},"8":{"Normal":{"Rate":6000,"Price":50,"Material":"Phracon","BreakingRate":10000},"HD":{"Rate":6000,"Price":20000,"Material":"HD_Oridecon","DowngradeAmount":1},"Enriched":{"Rate":9000,"Price":2000,"Material":"Enriched_Oridecon","BreakingRate":10000}},"9":{"Normal":{"Rate":4000,"Price":50,"Material":"Phracon","BreakingRate":10000},"HD":{"Rate":4000,"Price":20000,"Material":"HD_Oridecon","DowngradeAmount":1},"Enriched":{"Rate":7000,"Price":2000,"Material":"Enriched_Oridecon","BreakingRate":10000}},"10":{"Normal":{"Rate":1900,"Price":50,"Material":"Phracon","BreakingRate":10000},"HD":{"Rate":1900,"Price":20000,"Material":"HD_Oridecon","DowngradeAmount":1},"Enriched":{"Rate":3000,"Price":2000,"Material":"Enriched_Oridecon","BreakingRate":10000}},"11":{"Normal":{"Rate":1800,"Price":100000,"Material":"Bradium","BreakingRate":2000,"DowngradeAmount":3},"HD":{"Rate":1800,"Price":100000,"Material":"HD_Bradium","DowngradeAmount":1}},"12":{"Normal":{"Rate":1800,"Price":100000,"Material":"Bradium","BreakingRate":2000,"DowngradeAmount":3},"HD":{"Rate":1800,"Price":100000,"Material":"HD_Bradium","DowngradeAmount":1}},"13":{"Normal":{"Rate":1800,"Price":100000,"Material":"Bradium","BreakingRate":2000,"DowngradeAmount":3},"HD":{"Rate":1800,"Price":100000,"Material":"HD_Bradium","DowngradeAmount":1}},"14":{"Normal":{"Rate":1800,"Price":100000,"Material":"Bradium","BreakingRate":2000,"DowngradeAmount":3},"HD":{"Rate":1800,"Price":100000,"Material":"HD_Bradium","DowngradeAmount":1}},"15":{"Normal":{"Rate":1800,"Price":100000,"Material":"Bradium","BreakingRate":2000,"DowngradeAmount":3},"HD":{"Rate":1800,"Price":100000,"Material":"HD_Bradium","DowngradeAmount":1}},"16":{"Normal":{"Rate":1700,"Price":100000,"Material":"Bradium","BreakingRate":2000,"DowngradeAmount":3},"HD":{"Rate":1700,"Price":100000,"Material":"HD_Bradium","DowngradeAmount":1}},"17":{"Normal":{"Rate":1700,"Price":100000,"Material":"Bradium","BreakingRate":2000,"DowngradeAmount":3},"HD":{"Rate":1700,"Price":100000,"Material":"HD_Bradium","DowngradeAmount":1}},"18":{"Normal":{"Rate":1700,"Price":100000,"Material":"Bradium","BreakingRate":2000,"DowngradeAmount":3},"HD":{"Rate":1700,"Price":100000,"Material":"HD_Bradium","DowngradeAmount":1}},"19":{"Normal":{"Rate":1500,"Price":100000,"Material":"Bradium","BreakingRate":2000,"DowngradeAmount":3},"HD":{"Rate":1500,"Price":100000,"Material":"HD_Bradium","DowngradeAmount":1}},"20":{"Normal":{"Rate":1500,"Price":100000,"Material":"Bradium","BreakingRate":2000,"DowngradeAmount":3},"HD":{"Rate":1500,"Price":100000,"Material":"HD_Bradium","DowngradeAmount":1}}},"2":{"1":{"Normal":{"Rate":10000,"Price":200,"Material":"Emveretarcon"},"HD":{"Rate":10000,"Price":20000,"Material":"HD_Oridecon"},"Enriched":{"Rate":10000,"Price":2000,"Material":"Enriched_Oridecon"}},"2":{"Normal":{"Rate":10000,"Price":200,"Material":"Emveretarcon"},"HD":{"Rate":10000,"Price":20000,"Material":"HD_Oridecon"},"Enriched":{"Rate":10000,"Price":2000,"Material":"Enriched_Oridecon"}},"3":{"Normal":{"Rate":10000,"Price":200,"Material":"Emveretarcon"},"HD":{"Rate":10000,"Price":20000,"Material":"HD_Oridecon"},"Enriched":{"Rate":10000,"Price":2000,"Material":"Enriched_Oridecon"}},"4":{"Normal":{"Rate":10000,"Price":200,"Material":"Emveretarcon"},"HD":{"Rate":10000,"Price":20000,"Material":"HD_Oridecon"},"Enriched":{"Rate":10000,"Price":2000,"Material":"Enriched_Oridecon"}},"5":{"Normal":{"Rate":10000,"Price":200,"Material":"Emveretarcon"},"HD":{"Rate":10000,"Price":20000,"Material":"HD_Oridecon"},"Enriched":{"Rate":10000,"Price":2000,"Material":"Enriched_Oridecon"}},"6":{"Normal":{"Rate":10000,"Price":200,"Material":"Emveretarcon"},"HD":{"Rate":10000,"Price":20000,"Material":"HD_Oridecon"},"Enriched":{"Rate":10000,"Price":2000,"Material":"Enriched_Oridecon"}},"7":{"Normal":{"Rate":6000,"Price":200,"Material":"Emveretarcon","BreakingRate":10000},"HD":{"Rate":6000,"Price":20000,"Material":"HD_Oridecon","DowngradeAmount":1},"Enriched":{"Rate":9000,"Price":2000,"Material":"Enriched_Oridecon","BreakingRate":10000}},"8":{"Normal":{"Rate":4000,"Price":200,"Material":"Emveretarcon","BreakingRate":10000},"HD":{"Rate":4000,"Price":20000,"Material":"HD_Oridecon","DowngradeAmount":1},"Enriched":{"Rate":7000,"Price":2000,"Material":"Enriched_Oridecon","BreakingRate":10000}},"9":{"Normal":{"Rate":2000,"Price":200,"Material":"Emveretarcon","BreakingRate":10000},"HD":{"Rate":2000,"Price":20000,"Material":"HD_Oridecon","DowngradeAmount":1},"Enriched":{"Rate":4000,"Price":2000,"Material":"Enriched_Oridecon","BreakingRate":10000}},"10":{"Normal":{"Rate":1900,"Price":200,"Material":"Emveretarcon","BreakingRate":10000},"HD":{"Rate":1900,"Price":20000,"Material":"HD_Oridecon","DowngradeAmount":1},"Enriched":{"Rate":3000,"Price":2000,"Material":"Enriched_Oridecon","BreakingRate":10000}},"11":{"Normal":{"Rate":1800,"Price":100000,"Material":"Bradium","BreakingRate":2000,"DowngradeAmount":3},"HD":{"Rate":1800,"Price":100000,"Material":"HD_Bradium","DowngradeAmount":1}},"12":{"Normal":{"Rate":1800,"Price":100000,"Material":"Bradium","BreakingRate":2000,"DowngradeAmount":3},"HD":{"Rate":1800,"Price":100000,"Material":"HD_Bradium","DowngradeAmount":1}},"13":{"Normal":{"Rate":1800,"Price":100000,"Material":"Bradium","BreakingRate":2000,"DowngradeAmount":3},"HD":{"Rate":1800,"Price":100000,"Material":"HD_Bradium","DowngradeAmount":1}},"14":{"Normal":{"Rate":1800,"Price":100000,"Material":"Bradium","BreakingRate":2000,"DowngradeAmount":3},"HD":{"Rate":1800,"Price":100000,"Material":"HD_Bradium","DowngradeAmount":1}},"15":{"Normal":{"Rate":1800,"Price":100000,"Material":"Bradium","BreakingRate":2000,"DowngradeAmount":3},"HD":{"Rate":1800,"Price":100000,"Material":"HD_Bradium","DowngradeAmount":1}},"16":{"Normal":{"Rate":1700,"Price":100000,"Material":"Bradium","BreakingRate":2000,"DowngradeAmount":3},"HD":{"Rate":1700,"Price":100000,"Material":"HD_Bradium","DowngradeAmount":1}},"17":{"Normal":{"Rate":1700,"Price":100000,"Material":"Bradium","BreakingRate":2000,"DowngradeAmount":3},"HD":{"Rate":1700,"Price":100000,"Material":"HD_Bradium","DowngradeAmount":1}},"18":{"Normal":{"Rate":1700,"Price":100000,"Material":"Bradium","BreakingRate":2000,"DowngradeAmount":3},"HD":{"Rate":1700,"Price":100000,"Material":"HD_Bradium","DowngradeAmount":1}},"19":{"Normal":{"Rate":1500,"Price":100000,"Material":"Bradium","BreakingRate":2000,"DowngradeAmount":3},"HD":{"Rate":1500,"Price":100000,"Material":"HD_Bradium","DowngradeAmount":1}},"20":{"Normal":{"Rate":1500,"Price":100000,"Material":"Bradium","BreakingRate":2000,"DowngradeAmount":3},"HD":{"Rate":1500,"Price":100000,"Material":"HD_Bradium","DowngradeAmount":1}}},"3":{"1":{"Normal":{"Rate":10000,"Price":5000,"Material":"Oridecon"},"HD":{"Rate":10000,"Price":20000,"Material":"HD_Oridecon"},"Enriched":{"Rate":10000,"Price":2000,"Material":"Enriched_Oridecon"}},"2":{"Normal":{"Rate":10000,"Price":5000,"Material":"Oridecon"},"HD":{"Rate":10000,"Price":20000,"Material":"HD_Oridecon"},"Enriched":{"Rate":10000,"Price":2000,"Material":"Enriched_Oridecon"}},"3":{"Normal":{"Rate":10000,"Price":5000,"Material":"Oridecon"},"HD":{"Rate":10000,"Price":20000,"Material":"HD_Oridecon"},"Enriched":{"Rate":10000,"Price":2000,"Material":"Enriched_Oridecon"}},"4":{"Normal":{"Rate":10000,"Price":5000,"Material":"Oridecon"},"HD":{"Rate":10000,"Price":20000,"Material":"HD_Oridecon"},"Enriched":{"Rate":10000,"Price":2000,"Material":"Enriched_Oridecon"}},"5":{"Normal":{"Rate":10000,"Price":5000,"Material":"Oridecon"},"HD":{"Rate":10000,"Price":20000,"Material":"HD_Oridecon"},"Enriched":{"Rate":10000,"Price":2000,"Material":"Enriched_Oridecon"}},"6":{"Normal":{"Rate":6000,"Price":5000,"Material":"Oridecon","BreakingRate":10000},"HD":{"Rate":6000,"Price":20000,"Material":"HD_Oridecon","DowngradeAmount":1},"Enriched":{"Rate":9000,"Price":2000,"Material":"Enriched_Oridecon","BreakingRate":10000}},"7":{"Normal":{"Rate":5000,"Price":5000,"Material":"Oridecon","BreakingRate":10000},"HD":{"Rate":5000,"Price":20000,"Material":"HD_Oridecon","DowngradeAmount":1},"Enriched":{"Rate":8000,"Price":2000,"Material":"Enriched_Oridecon","BreakingRate":10000}},"8":{"Normal":{"Rate":2000,"Price":5000,"Material":"Oridecon","BreakingRate":10000},"HD":{"Rate":2000,"Price":20000,"Material":"HD_Oridecon","DowngradeAmount":1},"Enriched":{"Rate":4000,"Price":2000,"Material":"Enriched_Oridecon","BreakingRate":10000}},"9":{"Normal":{"Rate":2000,"Price":5000,"Material":"Oridecon","BreakingRate":10000},"HD":{"Rate":2000,"Price":20000,"Material":"HD_Oridecon","DowngradeAmount":1},"Enriched":{"Rate":4000,"Price":2000,"Material":"Enriched_Oridecon","BreakingRate":10000}},"10":{"Normal":{"Rate":1900,"Price":5000,"Material":"Oridecon","BreakingRate":10000},"HD":{"Rate":1900,"Price":20000,"Material":"HD_Oridecon","DowngradeAmount":1},"Enriched":{"Rate":3000,"Price":2000,"Material":"Enriched_Oridecon","BreakingRate":10000}},"11":{"Normal":{"Rate":1800,"Price":100000,"Material":"Bradium","BreakingRate":2000,"DowngradeAmount":3},"HD":{"Rate":1800,"Price":100000,"Material":"HD_Bradium","DowngradeAmount":1}},"12":{"Normal":{"Rate":1800,"Price":100000,"Material":"Bradium","BreakingRate":2000,"DowngradeAmount":3},"HD":{"Rate":1800,"Price":100000,"Material":"HD_Bradium","DowngradeAmount":1}},"13":{"Normal":{"Rate":1800,"Price":100000,"Material":"Bradium","BreakingRate":2000,"DowngradeAmount":3},"HD":{"Rate":1800,"Price":100000,"Material":"HD_Bradium","DowngradeAmount":1}},"14":{"Normal":{"Rate":1800,"Price":100000,"Material":"Bradium","BreakingRate":2000,"DowngradeAmount":3},"HD":{"Rate":1800,"Price":100000,"Material":"HD_Bradium","DowngradeAmount":1}},"15":{"Normal":{"Rate":1800,"Price":100000,"Material":"Bradium","BreakingRate":2000,"DowngradeAmount":3},"HD":{"Rate":1800,"Price":100000,"Material":"HD_Bradium","DowngradeAmount":1}},"16":{"Normal":{"Rate":1700,"Price":100000,"Material":"Bradium","BreakingRate":2000,"DowngradeAmount":3},"HD":{"Rate":1700,"Price":100000,"Material":"HD_Bradium","DowngradeAmount":1}},"17":{"Normal":{"Rate":1700,"Price":100000,"Material":"Bradium","BreakingRate":2000,"DowngradeAmount":3},"HD":{"Rate":1700,"Price":100000,"Material":"HD_Bradium","DowngradeAmount":1}},"18":{"Normal":{"Rate":1700,"Price":100000,"Material":"Bradium","BreakingRate":2000,"DowngradeAmount":3},"HD":{"Rate":1700,"Price":100000,"Material":"HD_Bradium","DowngradeAmount":1}},"19":{"Normal":{"Rate":1500,"Price":100000,"Material":"Bradium","BreakingRate":2000,"DowngradeAmount":3},"HD":{"Rate":1500,"Price":100000,"Material":"HD_Bradium","DowngradeAmount":1}},"20":{"Normal":{"Rate":1500,"Price":100000,"Material":"Bradium","BreakingRate":2000,"DowngradeAmount":3},"HD":{"Rate":1500,"Price":100000,"Material":"HD_Bradium","DowngradeAmount":1}}},"4":{"1":{"Normal":{"Rate":10000,"Price":20000,"Material":"Oridecon"},"HD":{"Rate":10000,"Price":20000,"Material":"HD_Oridecon"},"Enriched":{"Rate":10000,"Price":2000,"Material":"Enriched_Oridecon"}},"2":{"Normal":{"Rate":10000,"Price":20000,"Material":"Oridecon"},"HD":{"Rate":10000,"Price":20000,"Material":"HD_Oridecon"},"Enriched":{"Rate":10000,"Price":2000,"Material":"Enriched_Oridecon"}},"3":{"Normal":{"Rate":10000,"Price":20000,"Material":"Oridecon"},"HD":{"Rate":10000,"Price":20000,"Material":"HD_Oridecon"},"Enriched":{"Rate":10000,"Price":2000,"Material":"Enriched_Oridecon"}},"4":{"Normal":{"Rate":10000,"Price":20000,"Material":"Oridecon"},"HD":{"Rate":10000,"Price":20000,"Material":"HD_Oridecon"},"Enriched":{"Rate":10000,"Price":2000,"Material":"Enriched_Oridecon"}},"5":{"Normal":{"Rate":6000,"Price":20000,"Material":"Oridecon","BreakingRate":10000},"HD":{"Rate":6000,"Price":20000,"Material":"HD_Oridecon","DowngradeAmount":1},"Enriched":{"Rate":9000,"Price":2000,"Material":"Enriched_Oridecon","BreakingRate":10000}},"6":{"Normal":{"Rate":4000,"Price":20000,"Material":"Oridecon","BreakingRate":10000},"HD":{"Rate":4000,"Price":20000,"Material":"HD_Oridecon","DowngradeAmount":1},"Enriched":{"Rate":7000,"Price":2000,"Material":"Enriched_Oridecon","BreakingRate":10000}},"7":{"Normal":{"Rate":4000,"Price":20000,"Material":"Oridecon","BreakingRate":10000},"HD":{"Rate":4000,"Price":20000,"Material":"HD_Oridecon","DowngradeAmount":1},"Enriched":{"Rate":7000,"Price":2000,"Material":"Enriched_Oridecon","BreakingRate":10000}},"8":{"Normal":{"Rate":2000,"Price":20000,"Material":"Oridecon","BreakingRate":10000},"HD":{"Rate":2000,"Price":20000,"Material":"HD_Oridecon","DowngradeAmount":1},"Enriched":{"Rate":4000,"Price":2000,"Material":"Enriched_Oridecon","BreakingRate":10000}},"9":{"Normal":{"Rate":2000,"Price":20000,"Material":"Oridecon","BreakingRate":10000},"HD":{"Rate":2000,"Price":20000,"Material":"HD_Oridecon","DowngradeAmount":1},"Enriched":{"Rate":4000,"Price":2000,"Material":"Enriched_Oridecon","BreakingRate":10000}},"10":{"Normal":{"Rate":900,"Price":20000,"Material":"Oridecon","BreakingRate":10000},"HD":{"Rate":900,"Price":20000,"Material":"HD_Oridecon","DowngradeAmount":1},"Enriched":{"Rate":2000,"Price":2000,"Material":"Enriched_Oridecon","BreakingRate":10000}},"11":{"Normal":{"Rate":800,"Price":100000,"Material":"Bradium","BreakingRate":2000,"DowngradeAmount":3},"HD":{"Rate":800,"Price":100000,"Material":"HD_Bradium","DowngradeAmount":1}},"12":{"Normal":{"Rate":800,"Price":100000,"Material":"Bradium","BreakingRate":2000,"DowngradeAmount":3},"HD":{"Rate":800,"Price":100000,"Material":"HD_Bradium","DowngradeAmount":1}},"13":{"Normal":{"Rate":800,"Price":100000,"Material":"Bradium","BreakingRate":2000,"DowngradeAmount":3},"HD":{"Rate":800,"Price":100000,"Material":"HD_Bradium","DowngradeAmount":1}},"14":{"Normal":{"Rate":800,"Price":100000,"Material":"Bradium","BreakingRate":2000,"DowngradeAmount":3},"HD":{"Rate":800,"Price":100000,"Material":"HD_Bradium","DowngradeAmount":1}},"15":{"Normal":{"Rate":700,"Price":100000,"Material":"Bradium","BreakingRate":2000,"DowngradeAmount":3},"HD":{"Rate":700,"Price":100000,"Material":"HD_Bradium","DowngradeAmount":1}},"16":{"Normal":{"Rate":700,"Price":100000,"Material":"Bradium","BreakingRate":2000,"DowngradeAmount":3},"HD":{"Rate":700,"Price":100000,"Material":"HD_Bradium","DowngradeAmount":1}},"17":{"Normal":{"Rate":700,"Price":100000,"Material":"Bradium","BreakingRate":2000,"DowngradeAmount":3},"HD":{"Rate":700,"Price":100000,"Material":"HD_Bradium","DowngradeAmount":1}},"18":{"Normal":{"Rate":700,"Price":100000,"Material":"Bradium","BreakingRate":2000,"DowngradeAmount":3},"HD":{"Rate":700,"Price":100000,"Material":"HD_Bradium","DowngradeAmount":1}},"19":{"Normal":{"Rate":500,"Price":100000,"Material":"Bradium","BreakingRate":2000,"DowngradeAmount":3},"HD":{"Rate":500,"Price":100000,"Material":"HD_Bradium","DowngradeAmount":1}},"20":{"Normal":{"Rate":500,"Price":100000,"Material":"Bradium","BreakingRate":2000,"DowngradeAmount":3},"HD":{"Rate":500,"Price":100000,"Material":"HD_Bradium","DowngradeAmount":1}}},"5":{"1":{"Normal":{"Rate":10000,"Price":50000,"Material":"Etherdeocon"},"Enriched":{"Rate":10000,"Price":50000,"Material":"Enriched_Etherdeocon"}},"2":{"Normal":{"Rate":10000,"Price":50000,"Material":"Etherdeocon"},"Enriched":{"Rate":10000,"Price":50000,"Material":"Enriched_Etherdeocon"}},"3":{"Normal":{"Rate":10000,"Price":50000,"Material":"Etherdeocon"},"Enriched":{"Rate":10000,"Price":50000,"Material":"Enriched_Etherdeocon"}},"4":{"Normal":{"Rate":6000,"Price":50000,"Material":"Etherdeocon","DowngradeAmount":3},"Enriched":{"Rate":9000,"Price":50000,"Material":"Enriched_Etherdeocon","DowngradeAmount":1}},"5":{"Normal":{"Rate":6000,"Price":50000,"Material":"Etherdeocon","DowngradeAmount":3},"Enriched":{"Rate":7000,"Price":50000,"Material":"Enriched_Etherdeocon","DowngradeAmount":1}},"6":{"Normal":{"Rate":4000,"Price":50000,"Material":"Etherdeocon","DowngradeAmount":3},"Enriched":{"Rate":6000,"Price":50000,"Material":"Enriched_Etherdeocon","DowngradeAmount":1}},"7":{"Normal":{"Rate":4000,"Price":50000,"Material":"Etherdeocon","DowngradeAmount":3},"Enriched":{"Rate":6000,"Price":50000,"Material":"Enriched_Etherdeocon","DowngradeAmount":1}},"8":{"Normal":{"Rate":2000,"Price":50000,"Material":"Etherdeocon","DowngradeAmount":3},"Enriched":{"Rate":4000,"Price":50000,"Material":"Enriched_Etherdeocon","DowngradeAmount":1}},"9":{"Normal":{"Rate":2000,"Price":50000,"Material":"Etherdeocon","DowngradeAmount":3},"Enriched":{"Rate":4000,"Price":50000,"Material":"Enriched_Etherdeocon","DowngradeAmount":1}},"10":{"Normal":{"Rate":900,"Price":50000,"Material":"Etherdeocon","DowngradeAmount":3},"Enriched":{"Rate":2000,"Price":50000,"Material":"Enriched_Etherdeocon","DowngradeAmount":1}},"11":{"Normal":{"Rate":800,"Price":100000,"Material":"Etel_Bradium","BreakingRate":10000},"HD":{"Rate":1500,"Price":100000,"Material":"HD_Etherdeocon","BreakingRate":10000}},"12":{"Normal":{"Rate":800,"Price":100000,"Material":"Etel_Bradium","BreakingRate":10000},"HD":{"Rate":1500,"Price":100000,"Material":"HD_Etherdeocon","BreakingRate":10000}},"13":{"Normal":{"Rate":800,"Price":100000,"Material":"Etel_Bradium","BreakingRate":10000},"HD":{"Rate":1500,"Price":100000,"Material":"HD_Etherdeocon","BreakingRate":10000}},"14":{"Normal":{"Rate":800,"Price":100000,"Material":"Etel_Bradium","BreakingRate":10000},"HD":{"Rate":1500,"Price":100000,"Material":"HD_Etherdeocon","BreakingRate":10000}},"15":{"Normal":{"Rate":700,"Price":100000,"Material":"Etel_Bradium","BreakingRate":10000},"HD":{"Rate":1000,"Price":100000,"Material":"HD_Etherdeocon","BreakingRate":10000}},"16":{"Normal":{"Rate":700,"Price":100000,"Material":"Etel_Bradium","BreakingRate":10000},"HD":{"Rate":1000,"Price":100000,"Material":"HD_Etel_Bradium","BreakingRate":10000}},"17":{"Normal":{"Rate":700,"Price":100000,"Material":"Etel_Bradium","BreakingRate":10000},"HD":{"Rate":1000,"Price":100000,"Material":"HD_Etel_Bradium","BreakingRate":10000}},"18":{"Normal":{"Rate":700,"Price":100000,"Material":"Etel_Bradium","BreakingRate":10000},"HD":{"Rate":1000,"Price":100000,"Material":"HD_Etel_Bradium","BreakingRate":10000}},"19":{"Normal":{"Rate":500,"Price":100000,"Material":"Etel_Bradium","BreakingRate":10000},"HD":{"Rate":700,"Price":100000,"Material":"HD_Etel_Bradium","BreakingRate":10000}},"20":{"Normal":{"Rate":500,"Price":100000,"Material":"Etel_Bradium","BreakingRate":10000},"HD":{"Rate":700,"Price":100000,"Material":"HD_Etel_Bradium","BreakingRate":10000}}}},"Shadow_Armor":{"1":{"1":{"Normal":{"Rate":10000,"Price":10000,"Material":"Elunium"},"HD":{"Rate":10000,"Price":10000,"Material":"HD_Elunium"},"Enriched":{"Rate":10000,"Price":10000,"Material":"Enriched_Elunium"}},"2":{"Normal":{"Rate":10000,"Price":10000,"Material":"Elunium"},"HD":{"Rate":10000,"Price":10000,"Material":"HD_Elunium"},"Enriched":{"Rate":10000,"Price":10000,"Material":"Enriched_Elunium"}},"3":{"Normal":{"Rate":10000,"Price":10000,"Material":"Elunium"},"HD":{"Rate":10000,"Price":10000,"Material":"HD_Elunium"},"Enriched":{"Rate":10000,"Price":10000,"Material":"Enriched_Elunium"}},"4":{"Normal":{"Rate":10000,"Price":10000,"Material":"Elunium"},"HD":{"Rate":10000,"Price":10000,"Material":"HD_Elunium"},"Enriched":{"Rate":10000,"Price":10000,"Material":"Enriched_Elunium"}},"5":{"Normal":{"Rate":6000,"Price":10000,"Material":"Elunium","BreakingRate":10000},"HD":{"Rate":6000,"Price":10000,"Material":"HD_Elunium","DowngradeAmount":1},"Enriched":{"Rate":9000,"Price":10000,"Material":"Enriched_Elunium","BreakingRate":10000}},"6":{"Normal":{"Rate":4000,"Price":10000,"Material":"Elunium","BreakingRate":10000},"HD":{"Rate":4000,"Price":10000,"Material":"HD_Elunium","DowngradeAmount":1},"Enriched":{"Rate":7000,"Price":10000,"Material":"Enriched_Elunium","BreakingRate":10000}},"7":{"Normal":{"Rate":4000,"Price":10000,"Material":"Elunium","BreakingRate":10000},"HD":{"Rate":4000,"Price":10000,"Material":"HD_Elunium","DowngradeAmount":1},"Enriched":{"Rate":7000,"Price":10000,"Material":"Enriched_Elunium","BreakingRate":10000}},"8":{"Normal":{"Rate":2000,"Price":10000,"Material":"Elunium","BreakingRate":10000},"HD":{"Rate":2000,"Price":10000,"Material":"HD_Elunium","DowngradeAmount":1},"Enriched":{"Rate":4000,"Price":10000,"Material":"Enriched_Elunium","BreakingRate":10000}},"9":{"Normal":{"Rate":2000,"Price":10000,"Material":"Elunium","BreakingRate":10000},"HD":{"Rate":2000,"Price":10000,"Material":"HD_Elunium","DowngradeAmount":1},"Enriched":{"Rate":4000,"Price":10000,"Material":"Enriched_Elunium","BreakingRate":10000}},"10":{"Normal":{"Rate":900,"Price":10000,"Material":"Elunium","BreakingRate":10000},"HD":{"Rate":900,"Price":10000,"Material":"HD_Elunium","DowngradeAmount":1},"Enriched":{"Rate":2000,"Price":10000,"Material":"Enriched_Elunium","BreakingRate":10000}}}},"Shadow_Weapon":{"1":{"1":{"Normal":{"Rate":10000,"Price":10000,"Material":"Oridecon"},"HD":{"Rate":10000,"Price":10000,"Material":"HD_Oridecon"},"Enriched":{"Rate":10000,"Price":10000,"Material":"Enriched_Oridecon"}},"2":{"Normal":{"Rate":10000,"Price":10000,"Material":"Oridecon"},"HD":{"Rate":10000,"Price":10000,"Material":"HD_Oridecon"},"Enriched":{"Rate":10000,"Price":10000,"Material":"Enriched_Oridecon"}},"3":{"Normal":{"Rate":10000,"Price":10000,"Material":"Oridecon"},"HD":{"Rate":10000,"Price":10000,"Material":"HD_Oridecon"},"Enriched":{"Rate":10000,"Price":10000,"Material":"Enriched_Oridecon"}},"4":{"Normal":{"Rate":10000,"Price":10000,"Material":"Oridecon"},"HD":{"Rate":10000,"Price":10000,"Material":"HD_Oridecon"},"Enriched":{"Rate":10000,"Price":10000,"Material":"Enriched_Oridecon"}},"5":{"Normal":{"Rate":6000,"Price":10000,"Material":"Oridecon","BreakingRate":10000},"HD":{"Rate":6000,"Price":10000,"Material":"HD_Oridecon","DowngradeAmount":1},"Enriched":{"Rate":9000,"Price":10000,"Material":"Enriched_Oridecon","BreakingRate":10000}},"6":{"Normal":{"Rate":4000,"Price":10000,"Material":"Oridecon","BreakingRate":10000},"HD":{"Rate":4000,"Price":10000,"Material":"HD_Oridecon","DowngradeAmount":1},"Enriched":{"Rate":7000,"Price":10000,"Material":"Enriched_Oridecon","BreakingRate":10000}},"7":{"Normal":{"Rate":4000,"Price":10000,"Material":"Oridecon","BreakingRate":10000},"HD":{"Rate":4000,"Price":10000,"Material":"HD_Oridecon","DowngradeAmount":1},"Enriched":{"Rate":7000,"Price":10000,"Material":"Enriched_Oridecon","BreakingRate":10000}},"8":{"Normal":{"Rate":2000,"Price":10000,"Material":"Oridecon","BreakingRate":10000},"HD":{"Rate":2000,"Price":10000,"Material":"HD_Oridecon","DowngradeAmount":1},"Enriched":{"Rate":4000,"Price":10000,"Material":"Enriched_Oridecon","BreakingRate":10000}},"9":{"Normal":{"Rate":2000,"Price":10000,"Material":"Oridecon","BreakingRate":10000},"HD":{"Rate":2000,"Price":10000,"Material":"HD_Oridecon","DowngradeAmount":1},"Enriched":{"Rate":4000,"Price":10000,"Material":"Enriched_Oridecon","BreakingRate":10000}},"10":{"Normal":{"Rate":900,"Price":10000,"Material":"Oridecon","BreakingRate":10000},"HD":{"Rate":900,"Price":10000,"Material":"HD_Oridecon","DowngradeAmount":1},"Enriched":{"Rate":2000,"Price":10000,"Material":"Enriched_Oridecon","BreakingRate":10000}}}}};
export function renewalRefineQuote(group,level,current,ore="Normal"){
  if(!Number.isInteger(level)||!Number.isInteger(current)||current<0)return null;
  const row=renewalRefineCosts[group]?.[level]?.[current+1]?.[ore];
  if(!row||!Number.isInteger(row.Rate)||!Number.isInteger(row.Price)||!row.Material)return null;
  return {target:current+1,rate:row.Rate/10000,zeny:row.Price,material:row.Material,quantity:1,originalBreakingRate:(row.BreakingRate??0)/10000,originalDowngrade:row.DowngradeAmount??0};
}
// The solo shop supplies four ores. Chance and failure rules use the R normal-ore row.
export function survivorSmithQuote(group,level,current,protect,boost=rate=>rate){
 const row=renewalRefineQuote(group,level,current);
 if(!row||row.target>20)return null;
 const percent=boost(Math.round(row.rate*10000)/100);
 const guarded=!!protect&&current>=4&&percent<100;
 return {target:row.target,percent,guarded,quantity:guarded?current-2:1,
   breaking:guarded||percent===100?0:row.originalBreakingRate,
   downgrade:guarded||percent===100?0:row.originalDowngrade};
}
export function runSmithBatch({current,target,limit,materials,quote,ore,unitPrice,zeny,rng=Math.random}){
 if(!Number.isInteger(current)||current<0||current>20||!Number.isInteger(target)||target>20||target<current||
    !Number.isInteger(limit)||limit<1||limit>100)return null;
 if(!Number.isSafeInteger(ore)||ore<=0)return null;
 const out={refine:current,tries:0,wins:0,spent:{},destroyed:false,reason:"limit"};
 while(out.refine<target&&out.tries<limit){
  const q=quote(out.refine);
  if(!q){out.reason="invalid";break}
  const stock=materials[ore]??0;
  if(!Number.isSafeInteger(stock)||stock<0){out.reason="invalid";break}
  const missing=Math.max(0,q.quantity-stock);
  if(missing){
   if(!Number.isSafeInteger(unitPrice)||unitPrice<=0){out.reason="stock";break}
   const cost=missing*unitPrice;
   if(!Number.isSafeInteger(cost)||!Number.isFinite(zeny)||zeny<cost){out.reason="zeny";break}
   zeny-=cost;
   out.cost=(out.cost??0)+cost;
   out.bought=(out.bought??0)+missing;
  }
  materials[ore]=stock+missing-q.quantity;
  if(!materials[ore])delete materials[ore];
  out.spent[ore]=(out.spent[ore]??0)+q.quantity;
  out.tries++;
  if(q.percent===100||rng()<q.percent/100){out.refine++;out.wins++;continue}
  if(q.breaking>0&&rng()<q.breaking){out.destroyed=true;out.reason="broken";break}
  out.refine=Math.max(0,out.refine-q.downgrade);
 }
 if(out.refine===target)out.reason="target";
 return out;
}
// Survivor quality affixes: six base stats only; unique keys per item.
// Initial magnitude policy is provisional, independent of refinement and base quality.
const renewalAffixKeys=["str","agi","vit","int","dex","luk"];
const renewalAffixCounts=[1,1,1,2,3];
const renewalAffixRanges=[[1,1],[1,2],[2,3],[3,4],[4,5]];
export function renewalRollAffixes(quality,random=Math.random){
  if(!Number.isInteger(quality)||quality<0||quality>=renewalAffixCounts.length)return null;
  const pool=[...renewalAffixKeys],result=[];
  const draw=n=>{const r=random();if(!Number.isFinite(r)||r<0||r>=1)throw Error("Invalid affix random value");return Math.floor(r*n);};
  const [min,max]=renewalAffixRanges[quality];
  for(let j=0;j<renewalAffixCounts[quality];j++){
    const stat=pool.splice(draw(pool.length),1)[0];
    result.push({stat,value:min+draw(max-min+1)});
  }
  return result;
}
export function renewalAffixStats(affixes,quality){
  if(!Number.isInteger(quality)||quality<0||quality>=renewalAffixCounts.length||!Array.isArray(affixes)||affixes.length!==renewalAffixCounts[quality])return null;
  const stats=Object.fromEntries(renewalAffixKeys.map(key=>[key,0]));
  const seen=new Set(),[min,max]=renewalAffixRanges[quality];
  for(const row of affixes){
    if(!row||!Object.hasOwn(stats,row.stat)||seen.has(row.stat)||!Number.isInteger(row.value)||row.value<min||row.value>max)return null;
    seen.add(row.stat);stats[row.stat]=row.value;
  }
  return stats;
}

// Parse only audited constant card commands; never execute original script text.
// Unknown commands are reported rather than approximated as another bonus.
const renewalCardSimpleKeys=Object.freeze({bStr:"str",bAgi:"agi",bVit:"vit",bInt:"int",bDex:"dex",bLuk:"luk",bMaxHP:"maxHp",bMaxSP:"maxSp",bBaseAtk:"baseAtk",bMatk:"matk",bDef:"def",bMdef:"mdef",bHit:"hit",bFlee:"flee",bFlee2:"perfectFlee",bCritical:"critical",bAspd:"aspdFlat"});
const renewalCardRates=Object.freeze({bHPrecovRate:"hpRecoveryRate",bSPrecovRate:"spRecoveryRate",bMaxHPrate:"maxHpRate",bMaxSPrate:"maxSpRate",bLongAtkDef:"rangedResistance",bLongAtkRate:"rangedDamage",bVariableCastrate:"variableCastRate",bNoMagicDamage:"magicImmunity",bUseSPrate:"spCostRate",bSpeedRate:"speedRate",bShortWeaponDamageReturn:"meleeReflect",bMagicDamageReturn:"magicReflect",bCritAtkRate:"criticalDamage",bAspdRate:"aspdRate"});
const renewalCardIndexed=Object.freeze({bAddEle:"damageElement",bAddRace:"damageRace",bSubRace:"resistRace",bSubEle:"resistElement",bAddEff:"attackStatus",bResEff:"resistStatus",bAddRace2:"damageRaceGroup",bCriticalAddRace:"criticalRace",bExpAddRace:"expRace",bSPGainRace:"spGainRace"});
const renewalCardFlags=Object.freeze({bUnbreakableArmor:"unbreakableArmor",bNoCastCancel:"noCastCancel",bNoWalkDelay:"noWalkDelay",bNoSizeFix:"noSizeFix"});
export function renewalCardEffects(card){
  if(card?.Type!=="Card"||typeof card.Script!=="string")return null;
  const effects={},indexed={},flags={},skills={},unsupported=[];
  const add=(target,key,value)=>target[key]=(target[key]??0)+value;
  // Arclouse is evaluated against the hosting item's refine in the loadout.
  // Do not parse a conditional block's second bonus as an unconditional bonus.
  const script=card.Id===4240?card.Script.replace(/if\s*\(getrefine\(\)\s*<\s*6\)\s*\{[^{}]*\}/g,""):card.Script;
  for(const command of script.split(";").map(s=>s.trim()).filter(Boolean)){
    let m;
    if((m=/^bonus\s+bAllStats\s*,\s*(-?\d+)$/.exec(command))){
      for(const key of ["str","agi","vit","int","dex","luk"])add(effects,key,Number(m[1]));
      continue;
    }
    if((m=/^bonus\s+(b\w+)\s*,\s*(-?\d+)\s*$/.exec(command))&&(Object.hasOwn(renewalCardSimpleKeys,m[1])||Object.hasOwn(renewalCardRates,m[1]))){
      add(effects,renewalCardSimpleKeys[m[1]]??renewalCardRates[m[1]],Number(m[2]));continue;
    }
    if((m=/^bonus2\s+(b\w+)\s*,\s*((?:Ele|RC2?|Eff)_\w+)\s*,\s*(-?\d+)$/.exec(command))&&Object.hasOwn(renewalCardIndexed,m[1])){
      const key=renewalCardIndexed[m[1]];
      const prefix={damageElement:"Ele_",resistElement:"Ele_",damageRace:"RC_",resistRace:"RC_",criticalRace:"RC_",expRace:"RC_",spGainRace:"RC_",damageRaceGroup:"RC2_",attackStatus:"Eff_",resistStatus:"Eff_"}[key];
      if(m[2].startsWith(prefix)){add(indexed[key]??={},m[2].slice(prefix.length),Number(m[3]));continue;}
    }
    if((m=/^bonus\s+(b\w+)$/.exec(command))&&Object.hasOwn(renewalCardFlags,m[1])){flags[renewalCardFlags[m[1]]]=true;continue;}
    if((m=/^bonus\s+bDefEle\s*,\s*Ele_(\w+)$/.exec(command))){flags.defenseElement=m[1];continue;}
    if((m=/^skill\s+"([A-Z0-9_]+)"\s*,\s*(\d+)$/.exec(command))){skills[m[1]]=Math.max(skills[m[1]]??0,Number(m[2]));continue;}
    unsupported.push(command);
  }
  return {effects,indexed,flags,skills,unsupported,complete:unsupported.length===0};
}

// Only variable cast time is affected by the original DEX/INT stat term.
export function renewalVariableCastFactor({dex=0,int=0}={}){
  return 1-Math.sqrt(Math.max(0,Math.min(530,2*dex+int))/530);
}

// Pinned status_calc_regen and the 6000 ms natural HP recovery interval.
export function renewalNaturalHpPerSecond({vit=0,maxHp=1,ext}={}){
  if(ext?.upper?.throttleRebound)return 0;
  const base=Math.trunc(vit/5)+Math.max(1,Math.trunc(maxHp/200)),rank=ext?.upper?.gtVital;
  // Renewal 1c330583, status.cpp SC_GT_REVITALIZE. Exclude spells and fixed heals.
  return (base+(rank?Math.max(1,Math.floor(base*(50+30*rank)/100)):0))/6;
}

// Renewal player attack delay: 20 milliseconds per point below 200 ASPD.
// Game speed is a simulation-clock multiplier, never a character stat.
export function renewalAspdInterval(aspd){
 if(!Number.isFinite(aspd))return null;
 return (200-Math.max(0,Math.min(193,aspd)))/50;
}
// Landgris ROCalculator, four-job server (official). Keep all intermediate
// precision through skill %, rune points, equipment % and final flat ASPD.
export function renewalBaseAspd(table,job,weapon,stats,{shield=false,offhand=null,skillRate=0,rune=0}={}){
 const row=table?.[job];
 if(!row||![row.Fist,row[weapon],stats?.agi,stats?.dex,skillRate,rune].every(Number.isFinite))return null;
 const main=row.Fist+(weapon==="Fist"?0:row[weapon]);
 const left=shield?row.Shield:offhand&&offhand!=="Fist"?(row.left??row)[offhand]:0;
 if(!Number.isFinite(left))return null;
 const stat=Math.sqrt(Math.max(0,stats.agi)*1120/111+Math.max(0,stats.dex)*11/60);
 const r=main+stat*(1-(main-144)/50)+left;
 return r+(200-r)*skillRate/100+rune;
}

export function survivorBladeStopEnemyLocked(enemy,time){
  const lock=enemy.survivorBladeStopLock;
  return !!lock&&lock.until>time&&!lock.player.dead&&!enemy.dead&&!enemy.removed;
}

// Shared action recovery is not a skill cooldown. Use simulation time only.
export function renewalAttackRecoveryReady(game){
 return Number.isFinite(game?.time)&&game.time+1e-9>=(game.survivorAttackReadyAt??0);
}
export function renewalCommitAttackRecovery(game,interval,skillDelay=0,basic=false,actionSpeed=1){
 if(!Number.isFinite(actionSpeed)||actionSpeed<=0)return false;
 if(!renewalAttackRecoveryReady(game)||!Number.isFinite(interval)||interval<=0||!Number.isFinite(skillDelay)||skillDelay<0)return false;
 // Only consecutive basic attacks carry sub-frame overshoot. Never bank idle time.
 const late=game.time-game.survivorAttackReadyAt;
 // The interval already includes action speed. Only the 193 ASPD / +50%
 // safety floor needs the same adjustment. Skill delay stays in real game seconds.
 const span=Math.max(.14/1.5/actionSpeed,interval,skillDelay);
 game.survivorBasicCarry=basic&&game.survivorPreviousBasic&&late>0&&late<game.survivorWeaponStep&&late<span?late:0;
 game.survivorPreviousBasic=basic;
 game.survivorAttackReadyAt=game.time+span-game.survivorBasicCarry;
 return true;
}

export function renewalRestoreAttackRecovery(game, readyAt, supportReadyAt){
 game.survivorAttackReadyAt=Number.isFinite(readyAt)&&readyAt>game.time?readyAt:0;
 game.survivorSupportReadyAt=Number.isFinite(supportReadyAt)&&supportReadyAt>game.time?supportReadyAt:0;
}

export function renewalSaveWeaponCooldown(weapon){
 const {timer,cdTotal}=weapon;
 if(weapon.waiting||weapon.casting||!Number.isFinite(timer)||!Number.isFinite(cdTotal)||timer<=0||timer>cdTotal)return {};
 return {survivorCooldownLeft:timer,survivorCooldownTotal:cdTotal};
}

export function renewalRestoreWeaponCooldown(weapon,state){
 const {survivorCooldownLeft:timer,survivorCooldownTotal:total}=state;
 if(!Number.isFinite(timer)||!Number.isFinite(total)||timer<=0||timer>total)return;
 weapon.timer=timer;
 weapon.cdTotal=total;
 weapon.waiting=false;
}

// Give a ready basic first chance after two shared-channel skill releases.
// A failed aim never consumes the turn. Existing casts retain ownership.
export function renewalPriorityWeaponUpdate(game,dt,isAttack){
 game.survivorWeaponStep=dt;
 const weapons=[...game.weapons], basic=[],attacks=[],other=[];
 for(const w of weapons){if(w.id===game.basicAttack)basic.push(w);else if(isAttack(w.id))attacks.push(w);else other.push(w);}
 const update=w=>{
  const before=game.survivorAttackReadyAt;
  w.update(dt,game);
  if(game.survivorAttackReadyAt===before)return;
  game.survivorSkillStreak=w.id===game.basicAttack?0:Math.min(2,(game.survivorSkillStreak??0)+1);
  const index=attacks.indexOf(w);
  if(w.id!==game.basicAttack)game.survivorLastSupport=index<0;
  if(index>=0)game.survivorAttackCursor=(index+1)%attacks.length;
 };
 const rules=game.loadout?.survivorCastRules;
 const preferred=game.runePreferred?.();
 const manualBasic=!!rules?.basic?.priority||!!preferred;
 const basicFirst=!preferred&&!manualBasic&&game.survivorSkillStreak>=2&&!weapons.some(w=>w.casting&&!game.survivorSupportChannel?.(w.id));
 if(basicFirst)basic.forEach(update);

 const offset=attacks.length?(game.survivorAttackCursor??0)%attacks.length:0;
 const ordered=attacks.slice(offset).concat(attacks.slice(0,offset));
 const casting=ordered.filter(w=>w.casting), fresh=ordered.filter(w=>!w.casting);
 // Alternate ready attacks and supports so a zero-cooldown aura cannot starve attacks.
 const queue=game.survivorLastSupport?[...casting,...fresh,...other]:[...other,...casting,...fresh];
 if(manualBasic)queue.push(...basic);
 if(rules||preferred){
  const priority=w=>{
   if(w.casting)return 0;
   if(preferred?.first.has(w.id))return .25;
   if(preferred?.fallback.has(w.id))return .5;
   return rules?.[w.id===game.basicAttack?"basic":w.id]?.priority||Infinity;
  };
  queue.sort((a,b)=>priority(a)-priority(b));
 }
 queue.forEach(update);
 if(!basicFirst&&!manualBasic){
  game.survivorActiveCastPending=attacks.some(w=>!!w.casting);
  try{basic.forEach(update);}finally{game.survivorActiveCastPending=false;}
 }
}

// Casts only block other actions on the same channel.
export function renewalCanUseAttackChannel(game,weapon,isAttack){
 const key=weapon.id===game.basicAttack?"basic":weapon.id;
 const interval=game.loadout?.survivorCastRules?.[key]?.interval;
 if(interval&&game.time+1e-9<(game.survivorLastCast?.[key]??-Infinity)+interval)return false;
 const support=game.survivorSupportChannel;
 if(support?.(weapon.id)){
  return game.time+1e-9>=(game.survivorSupportReadyAt??0)&&
    !game.weapons.some(w=>w!==weapon&&w.casting&&support(w.id));
 }
 if(weapon.id!==game.basicAttack&&!isAttack(weapon.id))return true;
 return renewalAttackRecoveryReady(game)&&!game.weapons.some(w=>w!==weapon&&w.casting&&!support?.(w.id)&&(w.id===game.basicAttack||isAttack(w.id)));
}

export function renewalEquipmentAspd(base,flat=0,rate=0){
 if(![base,flat,rate].every(Number.isFinite))return null;
 return Math.min(193,Math.max(0,Math.round((base+(195-base)*rate/100+flat)*100)/100));
}

// Fail closed for unsupported control flow. Only parse entire independent
// bonus/bonus2 statements or a whitelisted, braced numeric stat condition.
// No arbitrary script execution, and no fall-through from unknown branches.
export function renewalEquipmentAspdBonuses(items,stats=null){
 const result={aspdFlat:0,aspdRate:0};
 const statKeys={bStr:"str",bAgi:"agi",bVit:"vit",bInt:"int",bDex:"dex",bLuk:"luk"};
 const bonus=/^bonus\s+(bAspd|bAspdRate)\s*,\s*(-?\d+)\s*;$/;
 const independent=/^bonus2?\s+b\w+\s*,[^;{}]+;$/;
 const compare=(a,op,b)=>op===">="?a>=b:op==="<="?a<=b:op===">"?a>b:op==="<"?a<b:op==="=="?a===b:a!==b;
 for(const item of items){
  if(!["Weapon","Armor"].includes(item?.Type)||typeof item.Script!=="string")continue;
  // Parse the whole script before applying any effects. Unknown syntax
  // (including unbraced if/else, loops, comments) rejects this item.
  let rest=item.Script.trim(),pending=[],valid=true;
  while(rest){
   const conditional=/^if\s*\(\s*readparam\((b(?:Str|Agi|Vit|Int|Dex|Luk))\)\s*(>=|<=|==|!=|>|<)\s*(\d+)\s*\)\s*\{([^{}]*)\}/.exec(rest);
   if(conditional){
    const commands=conditional[4].trim().match(/[^;]+;/g)??[];
    if(commands.join("").trim()!==conditional[4].trim()||commands.some(c=>!independent.test(c.trim()))){valid=false;break;}
    const value=stats?.[statKeys[conditional[1]]];
    if(Number.isFinite(value)&&compare(value,conditional[2],Number(conditional[3])))pending.push(...commands.map(c=>c.trim()));
    rest=rest.slice(conditional[0].length).trim();continue;
   }
   const command=/^[^;{}]+;/.exec(rest);
   if(!command||!independent.test(command[0].trim())){valid=false;break;}
   pending.push(command[0].trim());rest=rest.slice(command[0].length).trim();
  }
  if(!valid)continue;
  for(const command of pending){
   const m=bonus.exec(command);
   if(m)result[m[1]==="bAspd"?"aspdFlat":"aspdRate"]+=Number(m[2]);
  }
 }
 return result;
}

// Strict integer expressions used by audited equipment bonuses. No eval,
// arbitrary variables, calls, or side effects. Division truncates toward zero.
export function renewalRefineExpression(expression,refine){
 if(typeof expression!=="string"||!Number.isSafeInteger(refine)||refine<0||refine>20)return null;
 const tokens=expression.match(/getrefine\(\)|\.@r|\d+|[()+*/-]/g)??[];
 if(tokens.join("")!==expression.replace(/\s/g,"")||tokens.length>100)return null;
 let i=0;
 function atom(){
  const t=tokens[i++];
  if(t==="("){const n=sum();if(tokens[i++]!==")")throw Error("parenthesis");return n;}
  if(t==="-")return -atom();
  if(t==="getrefine()"||t===".@r")return refine;
  if(/^\d+$/.test(t??""))return Number(t);
  throw Error("token");
 }
 function product(){let n=atom();while(tokens[i]==="*"||tokens[i]==="/"){const op=tokens[i++],b=atom();if(op==="/"&&b===0)throw Error("division");n=op==="*"?n*b:Math.trunc(n/b);if(!Number.isSafeInteger(n))throw Error("range");}return n;}
 function sum(){let n=product();while(tokens[i]==="+"||tokens[i]==="-"){const op=tokens[i++],b=product();n=op==="+"?n+b:n-b;if(!Number.isSafeInteger(n))throw Error("range");}return n;}
 try{const n=sum();return i===tokens.length&&Number.isSafeInteger(n)?n:null;}catch{return null;}
}
// Only scripts consisting of independent bonus statements and an optional
// canonical refine alias are eligible. Complex control flow stays unhandled.
const crimsonScripts=new Map([
 ...[1939, 1995, 13454, 16040, 18130, 28007].map(id=>[id,".@r=getrefine();bonusbBaseAtk,(((BaseLevel-70)/10)*5)+(.@r<=15?pow(.@r,2):225);"]),
 ...[21015, 28604, 28705].map(id=>[id,".@r=getrefine();bonusbBaseAtk,(((BaseLevel-70)/10)*5)+(.@r<=15?pow(.@r,2):225);bonusbMatk,(.@r<=15?(pow(.@r,2)/2):225);"]),
 ...[1839, 28106].map(id=>[id,".@r=getrefine();bonusbBaseAtk,(((BaseLevel-70)/10)*5)+(.@r<=15?pow(.@r,2):225);bonusbUnbreakableWeapon;"]),
 ...[1443].map(id=>[id,".@r=getrefine();bonusbBaseAtk,(.@r<=15?pow(.@r,2):225);bonusbBaseAtk,((max(0,BaseLevel-70)/10)*5);"]),
 ...[1498].map(id=>[id,".@r=getrefine();bonusbBaseAtk,(.@r<=15?pow(.@r,2):225);bonusbBaseAtk,(max(0,BaseLevel-70)/10)*5;"]),
 ...[13127].map(id=>[id,".@r=getrefine();bonusbBaseAtk,(.@r<=15?pow(.@r,2):225);if(BaseLevel>70)bonusbBaseAtk,(((BaseLevel-70)/10)*5);"]),
 ...[1680].map(id=>[id,".@r=getrefine();bonusbInt,4;bonusbMatk,(((BaseLevel-70)/10)*5)+(.@r<=15?pow(.@r,2):225);bonusbUnbreakableWeapon;"]),
 ...[2025].map(id=>[id,".@r=getrefine();bonusbInt,5;bonusbMatk,(((BaseLevel-70)/10)*5)+(.@r<=15?pow(.@r,2):225);"]),
 ...[13327].map(id=>[id,"bonusbUnbreakableWeapon;.@r=getrefine();bonusbBaseAtk,(.@r<=15?pow(.@r,2):225);bonusbMatk,(.@r<=15?(pow(.@r,2)/2):225);if(BaseLevel>70)bonusbBaseAtk,(((BaseLevel-70)/10)*5);"]),
]);

export function renewalEquipmentRefineBonuses(item,refine,baseLevel){
 const effects={},unsupported=[];
 if(!["Weapon","Armor"].includes(item?.Type)||typeof item.Script!=="string")return {effects,unsupported};
 // Exact pinned Crimson scripts; do not evaluate arbitrary script expressions.
 if(item.Type==="Weapon"&&crimsonScripts.get(item.Id)===item.Script.replace(/\s/g,"")&&
    Number.isSafeInteger(refine)&&refine>=0&&refine<=20&&Number.isSafeInteger(baseLevel)&&baseLevel>=1){
  const level=[1443,1498,13127,13327].includes(item.Id)?Math.max(70,baseLevel):baseLevel;
  const bonus=Math.trunc((level-70)/10)*5+Math.min(refine,15)**2;
  if([1680,2025].includes(item.Id))effects.matk=bonus;
  else effects.baseAtk=bonus;
  if([13327,21015,28604,28705].includes(item.Id))effects.matk=refine<=15?Math.trunc(refine**2/2):225;
  return {effects,unsupported};
 }
 let alias=false;
 const commands=item.Script.split(";").map(c=>c.trim()).filter(Boolean);
 for(const command of commands){
  if(command===".@r = getrefine()"&&!alias){alias=true;continue;}
  if(!/^bonus[2-5]?\s+b\w+(?:\s*,[^;{}]+)?$/.test(command))return {effects:{},unsupported:commands};
  if(!/getrefine\(\)|\.@r/.test(command))continue;
  const m=/^bonus\s+(bDef|bMatk|bMaxSP|bDex)\s*,\s*(.+)$/.exec(command);
  const value=m&&(!m[2].includes(".@r")||alias)?renewalRefineExpression(m[2],refine):null;
  if(value===null){unsupported.push(command);continue;}
  const key={bDef:"def",bMatk:"matk",bMaxSP:"maxSp",bDex:"dex"}[m[1]];
  effects[key]=(effects[key]??0)+value;
 }
 return {effects,unsupported};
}

// Audited constant equipment bonuses, separate from refine-dependent values.
// Reject scripts with control flow until their conditions can be evaluated
// in the correct stat calculation stage.
function renewalIsPinnedElectricEel(item){
 return item.Id===1972&&item.Type==="Weapon"&&item.Script.replace(/\s/g,"")==='bonusbAtkEle,Ele_Wind;bonusbInt,2;bonusbAgi,2;bonus3bAutoSpell,"WZ_JUPITEL",3,20;.@r=getrefine();if(.@r>0)bonus3bAutoSpell,"CG_ARROWVULCAN",.@r,50;';
}
// Exact source scripts, with learned ranks supplied by the character.
export function renewalEquipmentLearnedBonuses(item,learned={}){
 const script=item?.Script?.replace(/\s/g,"");
 if(item?.Type!=="Weapon")return {};
 if(item.Id===1648&&script==='bonusbInt,2;bonusbDex,1;if(getskilllv("SA_DRAGONOLOGY")==5){bonusbUseSPrate,-15;bonusbInt,3;}')return learned.ro_sa_dragonology===5?{int:3}:{};
 if(item.Id===1285&&script==='if(getskilllv("AS_KATAR")==10){bonusbHit,10;bonus2bSkillAtk,"ASC_METEORASSAULT",20;}')return learned.ro_as_katar===10?{hit:10}:{};
 return {};
}
export function renewalEquipmentFlatBonuses(item){
 const effects={},unsupported=[];
 if(!["Weapon","Armor"].includes(item?.Type)||typeof item.Script!=="string")return {effects,unsupported};
 if(item.Id===1181&&item.Script.startsWith("bonus bFlee2,10;"))return {effects:{perfectFlee:10},unsupported:[item.Script.slice(16)]};
 if(renewalIsPinnedElectricEel(item))return {effects:{int:2,agi:2},unsupported:[item.Script]};
 if(item.Id===1648&&item.Type==="Weapon"&&item.Script.replace(/\s/g,"")==='bonusbInt,2;bonusbDex,1;if(getskilllv("SA_DRAGONOLOGY")==5){bonusbUseSPrate,-15;bonusbInt,3;}')return {effects:{int:2,dex:1},unsupported:[item.Script]};
 if(/[{}]|\b(?:if|else|for|while|switch|goto|callsub|callfunc)\b/.test(item.Script))return {effects,unsupported:[item.Script]};
 const commands=item.Script.split(";").map(c=>c.trim()).filter(Boolean);
 const safe=/^(?:bonus[2-5]?\s+b\w+(?:\s*,[^;{}]+)?|skill\s+"[A-Z0-9_]+"\s*,\s*\d+|\.@r\s*=\s*getrefine\(\))$/;
 if(commands.some(c=>!safe.test(c)))return {effects,unsupported:commands};
 const keys={bStr:"str",bAgi:"agi",bVit:"vit",bInt:"int",bDex:"dex",bLuk:"luk",bMaxHP:"maxHp",bMaxHPrate:"maxHpRate",bMaxSP:"maxSp",bBaseAtk:"baseAtk",bMatk:"matk",bDef:"def",bMdef:"mdef",bHit:"hit",bFlee:"flee",bFlee2:"perfectFlee",bCritical:"critical"};
 for(const c of commands){
  const m=/^bonus\s+(b\w+)\s*,\s*(-?\d+)$/.exec(c);
  if(m&&Object.hasOwn(keys,m[1])){const key=keys[m[1]],n=Number(m[2]);if(Number.isSafeInteger(n))effects[key]=(effects[key]??0)+n;else unsupported.push(c);}
  else unsupported.push(c);
 }
 return {effects,unsupported};
}

// Collect constant percentage effects without executing script control flow.
export function renewalCollectDamageRates(items){
 const result={rangedDamage:0,rangedResistance:0,criticalDamage:0,hardDefRate:0,softDefRate:0,hardMdefRate:0,softMdefRate:0,meleeDamage:0,meleeResistance:0,atkRate:0,matkRate:0};
 const keys={bLongAtkRate:"rangedDamage",bLongAtkDef:"rangedResistance",bCritAtkRate:"criticalDamage",bDefRate:"hardDefRate",bDef2Rate:"softDefRate",bMdefRate:"hardMdefRate",bMdef2Rate:"softMdefRate",bShortAtkRate:"meleeDamage",bShortAtkDef:"meleeResistance",bAtkRate:"atkRate",bMatkRate:"matkRate"};
 for(const item of items){
  if(!["Weapon","Armor","Card"].includes(item?.Type)||typeof item.Script!=="string")continue;
  if(/[{}]|\b(?:if|else|for|while|switch|goto|callsub|callfunc)\b/.test(item.Script))continue;
  const commands=item.Script.split(";").map(c=>c.trim()).filter(Boolean);
  if(commands.some(c=>! /^(?:bonus[2-5]?\s+b\w+(?:\s*,[^;{}]+)?|skill\s+"[A-Z0-9_]+"\s*,\s*\d+|\.@r\s*=\s*getrefine\(\))$/.test(c)))continue;
  for(const c of commands){
   const m=/^bonus\s+(b\w+)\s*,\s*(-?\d+)$/.exec(c);
   if(m&&Object.hasOwn(keys,m[1])&&Number.isSafeInteger(Number(m[2])))result[keys[m[1]]]+=Number(m[2]);
  }
 }
 return result;
}
export function renewalApplyDefenseRates(stats,rates){
 const scale=(value,rate)=>Math.max(0,Math.trunc(value*Math.max(0,100+(rate??0))/100));
 return {...stats,hardDef:scale(stats.hardDef,rates.hardDefRate),softDef:scale(stats.softDef,rates.softDefRate),hardMdef:scale(stats.hardMdef,rates.hardMdefRate),...(stats.softMdef===undefined?{}:{softMdef:scale(stats.softMdef,rates.softMdefRate)})};
}

// Keep independent original race, size and element groups. Unknown script
// control flow is excluded; player-only race entries never match monsters.
export function renewalCollectAffinityRates(items){
 const result={damageRace:{},damageSize:{},damageElement:{},resistRace:{},resistSize:{},resistElement:{},magicDamageRace:{},magicDamageSize:{},magicDamageElement:{},damageClass:{},magicDamageClass:{},resistClass:{}};
 const keys={bMagicAtkEle:["magicAttackElement","Ele"],bAddRace:["damageRace","RC"],bAddSize:["damageSize","Size"],bAddEle:["damageElement","Ele"],bSubRace:["resistRace","RC"],bSubSize:["resistSize","Size"],bSubEle:["resistElement","Ele"],bMagicAddRace:["magicDamageRace","RC"],bMagicAddSize:["magicDamageSize","Size"],bMagicAddEle:["magicDamageElement","Ele"],bAddClass:["damageClass","Class"],bMagicAddClass:["magicDamageClass","Class"],bSubClass:["resistClass","Class"]};
 for(const item of items){
  if(!["Weapon","Armor","Card"].includes(item?.Type)||typeof item.Script!=="string")continue;
  if(/[{}]|\b(?:if|else|for|while|switch|goto|callsub|callfunc)\b/.test(item.Script))continue;
  const commands=item.Script.split(";").map(c=>c.trim()).filter(Boolean);
  if(commands.some(c=>! /^(?:bonus[2-5]?\s+b\w+(?:\s*,[^;{}]+)?|skill\s+"[A-Z0-9_]+"\s*,\s*\d+|\.@r\s*=\s*getrefine\(\))$/.test(c)))continue;
  for(const c of commands){
   const special=/^bonus2\s+(bAddRace2|bAddDamageClass)\s*,\s*(RC2_\w+|\d+)\s*,\s*(-?\d+)$/.exec(c);
   if(special){const group=special[1]==="bAddRace2"?"damageRaceGroup":"damageMonsterId";const key=special[2].replace(/^RC2_/,"").toLowerCase();const values=result[group]??={};values[key]=(values[key]??0)+Number(special[3]);continue;}
   const m=/^bonus2\s+(b\w+)\s*,\s*(RC|Size|Ele|Class)_(\w+)\s*,\s*(-?\d+)$/.exec(c);
   if(!m||!Object.hasOwn(keys,m[1])||keys[m[1]][1]!==m[2]||!Number.isSafeInteger(Number(m[4])))continue;
   const group=result[keys[m[1]][0]]??={},key=m[3].replace(/_/g,"").toLowerCase();
   group[key]=(group[key]??0)+Number(m[4]);
  }
 }
 return result;
}
// Fixed Renewal scripts store percentage penetration on the character and
// physical full-ignore flags on the weapon hand (pc.cpp, battle.cpp).
export function renewalCollectDefensePenetration(items,{fullIgnoreOnly=false}={}){
 const result={defRace:{},defClass:{},mdefRace:{},mdefClass:{},ignoreDefRace:{},ignoreDefClass:{}};
 for(const item of items){
  if(!["Weapon","Armor","Card"].includes(item?.Type)||typeof item.Script!=="string")continue;
  const script=item.Script;
  if(/[{}]|\b(?:if|else|for|while|switch|goto|callsub|callfunc)\b/.test(script))continue;
  for(const command of script.split(";")){
   const full=/^\s*bonus\s+bIgnoreDef(Race|Class)\s*,\s*(RC|Class)_(\w+)\s*$/.exec(command);
   if(full){
    const [,group,prefix,name]=full;
    if(prefix===(group==="Race"?"RC":"Class"))result["ignoreDef"+group][name.replace(/_/g,"").toLowerCase()]=1;
    continue;
   }
   if(fullIgnoreOnly)continue;
   const rate=/^\s*bonus2\s+bIgnore(Mdef|Def)(Race|Class)Rate\s*,\s*(RC|Class)_(\w+)\s*,\s*(-?\d+)\s*$/.exec(command);
   if(!rate)continue;
   const [,kind,group,prefix,name,amount]=rate;
   if(prefix!==(group==="Race"?"RC":"Class")||!Number.isSafeInteger(Number(amount)))continue;
   const rates=result[kind.toLowerCase()+group],key=name.replace(/_/g,"").toLowerCase();
   rates[key]=(rates[key]??0)+Number(amount);
  }
 }
 return result;
}
export function renewalTargetDefensePenetration(rates,monster,kind){
 const prefix=kind==="magic"?"mdef":"def";
 const match=(table,value)=>{
  const key=String(value??"").replace(/_/g,"").toLowerCase();
  return (table?.[key]??0)+(key==="all"?0:table?.all??0);
 };
 return match(rates?.[prefix+"Race"],monster.Race)+match(rates?.[prefix+"Class"],monster.Class);
}
export function renewalTargetIgnoresPhysicalDefense(rates,monster){
 const race=String(monster.Race??"").replace(/_/g,"").toLowerCase();
 const rank=String(monster.Class??"").toLowerCase();
 return !!(rates?.ignoreDefRace?.[race]||rates?.ignoreDefRace?.all||rates?.ignoreDefClass?.[rank]||rates?.ignoreDefClass?.all);
}
export function renewalAffinityMultiplier(rates,monster,{incoming=false,attackElement=null,kind="weapon",weaponAtk}={}){
 const prefix=incoming?"resist":kind==="magic"?"magicDamage":"damage";
 const group=(name,value)=>{
  if(typeof value!=="string"||!value)return 1;
  const values=rates?.[prefix+name]??{},key=value.replace(/_/g,"").toLowerCase();
  return Math.max(0,1+(incoming?-1:1)*((values[key]??0)+(key==="all"?0:values.all??0))/100);
 };
 const stages=[group("Race",monster?.Race),group("Size",monster?.Size),group("Element",incoming?attackElement:monster?.Element),group("Class",monster?.Class)];
 if(!incoming&&kind==="weapon"){
  stages.push(...renewalMonsterSpecificRates(rates,monster));
 }
 return weaponAtk===undefined?stages.reduce((value,rate)=>value*rate,1)
  :stages.reduce((value,rate)=>rate===1?value:twRate(value,rate),weaponAtk);
}

// Resolve constant element overrides only; ambiguous equipment conflicts
// remain unresolved rather than inventing a priority or a mixed element.
export function renewalEquipmentElement(items,kind){
 if(!["attack","defense"].includes(kind))return null;
 const command=kind==="attack"?"bAtkEle":"bDefEle",found=new Set();
 for(const item of items){
  if(!item||typeof item.Script!=="string")continue;
  if(!["Weapon","Armor","Card"].includes(item.Type))continue;
  if(!item.Script.includes(command))continue;
  if(kind==="attack"&&renewalIsPinnedElectricEel(item)){found.add("Wind");continue;}
  if(/[{}]|\b(?:if|else|for|while|switch|goto|callsub|callfunc)\b/.test(item.Script))return null;
  for(const c of item.Script.split(";").map(x=>x.trim()).filter(Boolean)){
   if(!c.includes(command))continue;
   const m=new RegExp("^bonus\\s+"+command+"\\s*,\\s*Ele_(Neutral|Water|Earth|Fire|Wind|Poison|Holy|Dark|Ghost|Undead)$").exec(c);
   if(!m)return null;
   found.add(m[1]);
  }
 }
 return found.size>1?null:found.values().next().value??"Neutral";
}
export function renewalCanonicalElement(value){
 if(typeof value!=="string")return null;
 if(value.toLowerCase()==="shadow")return "Dark";
 return ["Neutral","Water","Earth","Fire","Wind","Poison","Holy","Dark","Ghost","Undead"].find(x=>x.toLowerCase()===value.toLowerCase())??null;
}

// Original status rates are in units of 1/10000. Keep offensive and defensive
// effects separate; bAddEff2 (self), skill-specific and conditional scripts
// require their own event handlers.
export function renewalCollectStatusRates(items){
 const result={attack:{},resist:{}};
 for(const item of items){
  if(!["Weapon","Armor","Card"].includes(item?.Type)||typeof item.Script!=="string")continue;
  if(/[{}]|\b(?:if|else|for|while|switch|goto|callsub|callfunc)\b/.test(item.Script))continue;
  const commands=item.Script.split(";").map(c=>c.trim()).filter(Boolean);
  if(commands.some(c=>! /^(?:bonus[2-5]?\s+b\w+(?:\s*,[^;{}]+)?|skill\s+"[A-Z0-9_]+"\s*,\s*\d+|\.@r\s*=\s*getrefine\(\))$/.test(c)))continue;
  for(const c of commands){
   const m=/^bonus2\s+(bAddEff|bResEff)\s*,\s*Eff_(\w+)\s*,\s*(-?\d+)$/.exec(c);
   if(!m||!Number.isSafeInteger(Number(m[3])))continue;
   const group=result[m[1]==="bAddEff"?"attack":"resist"],key=m[2].toLowerCase();
   group[key]=(group[key]??0)+Number(m[3]);
  }
 }
 return result;
}
export function renewalStatusChance(base,resist=0){
 if(!Number.isFinite(base)||!Number.isFinite(resist))return null;
 return Math.max(0,Math.min(1,base/10000*Math.max(0,1-resist/10000)));
}

// Fixed Renewal natural status resistance, status.cpp:9620-9970.
// Inputs: rate in 1/10000 units, duration in milliseconds, hard MDEF,
// explicit original/effective target stats. Defaults match the pinned server.
const renewalNaturalStatusRules=Object.freeze({
 poison:["vit",2000],dpoison:["vit",2000],stun:["vit",500],
 silence:["int",2000],bleeding:["agi",12000],sleep:["agi",2000],
 stone:["mdef",3000],freeze:["mdef",3000],curse:["luk",2000],
 blind:["int",2000],confusion:["luk",2000],
});
export function renewalNaturalStatus({status,rate,durationMs,sourceLevel,targetLevel,targetStats,immune=false,
 itemResist=[],songResist=0,minRate=0,minDurationMs=1,noRateDefense=false,noDurationDefense=false}={}){
 const rule=Object.hasOwn(renewalNaturalStatusRules,status)?renewalNaturalStatusRules[status]:null;
 if(!rule||![rate,durationMs,sourceLevel,targetLevel,targetStats?.[rule[0]],songResist,minRate,minDurationMs].every(Number.isFinite)||
    !Array.isArray(itemResist)||!itemResist.every(Number.isFinite)||durationMs<0||sourceLevel<0||targetLevel<0)return null;
 const [stat,extension]=rule;
 const result=(rateUnits,durationMs,naturalResistance)=>({rateUnits,chance:Math.max(0,Math.min(1,rateUnits/10000)),durationMs,naturalResistance});
 if(immune||(status==="curse"&&targetStats.luk===0))return result(0,0,10000);
 const advantage=Math.floor((Math.trunc(Math.max(0,sourceLevel-targetLevel)**2)%65536)/5)*100;
 let resistance=Math.max(0,Math.min(10000,Math.trunc(targetStats[stat])*100-advantage));
 if(["blind","stone","freeze","stun","curse","sleep","silence"].includes(status))resistance+=Math.trunc(songResist);
 let adjusted=Math.trunc(rate);
 if(!noRateDefense){
   adjusted-=Math.trunc(adjusted*resistance/10000);
   for(const item of itemResist)adjusted-=Math.trunc(adjusted*item/10000);
   if(adjusted>0&&adjusted%10)adjusted+=10-adjusted%10;
 }
 adjusted=Math.max(adjusted,Math.trunc(minRate));
 let duration=Math.trunc(durationMs);
 if(!noDurationDefense){
   duration-=Math.trunc(duration*resistance/10000);
   for(const item of itemResist)duration-=Math.trunc(duration*item/10000);
   duration+=extension;
 }
 return result(adjusted,Math.max(duration,Math.trunc(minDurationMs)),resistance);
}

// Survivor provisional durations until the complete Renewal status duration
// and target resistance stages are implemented. One roll per supported effect.
// Doom Slayer's conditional stun is evaluated at hit time, without mutating base rates.
export function renewalEffectiveWeaponStatusRates(rates,items,stats){
 const result={...rates};
 if(!(stats?.str>=95))return result;
 for(const item of items??[]){
  if((item?.Id===1371||item?.Id===1370)&&item.Type==="Weapon"&&item.Script?.replace(/\s/g,"")==="bonusbAspdRate,-40;bonusbUseSPrate,100;if(readparam(bStr)>=95){bonusbBaseAtk,340;bonus2bAddEff,Eff_Stun,3000;bonusbBreakArmorRate,500;}")result.stun=(result.stun??0)+3000;
 }
 return result;
}
export function renewalWeaponStatusHit(rates,random=Math.random){
 const hit={};
 for(const [key,duration,chanceKey] of [["freeze",3,"freezeChance"],["stun",4.5,"stunChance"],["blind",5,"blindChance"]]){
  const chance=renewalStatusChance(rates?.[key]??0);
  if(chance>0&&random()<chance){hit[key]=duration;hit[chanceKey]=1;}
 }
 return hit;
}

// Player status timers use simulation seconds, never wall-clock time.
// Application is explicit; native generic slows are not guessed as Freeze.
export function renewalApplyPlayerStatus(game,status,duration,baseRate=10000,random=Math.random,sourceLevel=null){
 if(game?.survivorRunes?.has(12725)||game?.stats?.ext?.upper?.inspiration||game?.stats?.ext?.upper?.grace)return false;
 const coating=game.stats?.ext?.newPoison;
 if(coating===12718&&["blind","stun"].includes(status)||coating===12719&&["silence","curse"].includes(status))return false;
 if(!game||!Number.isFinite(game.time)||game.player?.dead||!Number.isFinite(duration)||duration<=0)return false;
 if(!["freeze","stun","silence","sleep","stone","blind","curse","poison","bleeding","confusion"].includes(status))return false;
 const resistance=(game.stats?.ext?.renewalLoadout?.statusRates?.resist?.[status]??0)+(["blind","stone","freeze","stun","curse","sleep","silence"].includes(status)?100*(game.stats?.ext?.songStatusResist??0):0);
 let chance=renewalStatusChance(baseRate,resistance);
 const targetLevel=game.charExp?.level??game.stats?.ext?.renewalLoadout?.level;
 // Without a known source, preserve the existing item-only path rather
 // than invent a monster level. Callers may explicitly supply a source.
 if(Number.isFinite(sourceLevel)&&Number.isFinite(targetLevel)){
   const stats=game.stats??{},ext=stats.ext??{};
   const outcome=renewalNaturalStatus({status,rate:baseRate,durationMs:Math.round(duration*1000),
     sourceLevel,targetLevel,targetStats:{vit:stats.vit,int:stats.int,agi:stats.agi,luk:stats.luk,mdef:ext.renewalDerived?.hardMdef},
     itemResist:[ext.renewalLoadout?.statusRates?.resist?.[status]??0],songResist:100*(ext.songStatusResist??0)});
   if(outcome){
     chance=outcome.chance;
     const fixed={bleeding:12000,poison:2000,stun:500,silence:2000,sleep:2000,stone:3000,freeze:3000,curse:2000,blind:2000,confusion:2000};
     duration=Math.max(.001,(outcome.durationMs-(fixed[status]??0))/1000);
   }
 }
 if(!(chance>0)||random()>=chance)return false;
 const timers=game.survivorPlayerStatuses??(game.survivorPlayerStatuses={});
 timers[status]=Math.max(timers[status]??0,game.time+duration);
 return true;
}
export function renewalPlayerStatusActive(game,status){
 return Number.isFinite(game?.time)&&(game.survivorPlayerStatuses?.[status]??0)>game.time;
}
export function renewalPlayerStatusBlocks(game,action){
 const active=status=>renewalPlayerStatusActive(game,status);
 const disabled=game?.stats?.ext?.upper?.grace||["freeze","stun","sleep","stone"].some(active);
 if(disabled||game?.flashComboUntil>game?.time)return ["move","basic","skill"].includes(action);
 return action==="skill"&&active("silence");
}

// Constant equipment-granted skills and ordinary on-hit autocasts.
// rAthena bAutoSpell rate is per thousand, unlike bAddEff (per ten thousand).
export function renewalCollectEquipmentSkills(items){
 const granted={},autocasts=[],onSkillAutocasts=[],unsupported=[];
 for(const item of items){
  if(!["Weapon","Armor","Card"].includes(item?.Type)||typeof item.Script!=="string")continue;
  // Exact pinned Electric Eel script; keep the supported unconditional proc.
  if(renewalIsPinnedElectricEel(item)){
   autocasts.push({skill:"WZ_JUPITEL",level:3,rate:20});unsupported.push(item.Id);continue;
  }
  if(/[{}]|\b(?:if|else|for|while|switch|goto|callsub|callfunc)\b/.test(item.Script)){if(/\bskill\s|bAutoSpell/.test(item.Script))unsupported.push(item.Id);continue;}
  for(const c of item.Script.split(";").map(x=>x.trim()).filter(Boolean)){
   const grant=/^skill\s+"([A-Z0-9_]+)"\s*,\s*(\d+)$/.exec(c);
   if(grant){granted[grant[1]]=Math.max(granted[grant[1]]??0,Number(grant[2]));continue;}
   const proc=/^bonus3\s+bAutoSpell\s*,\s*"([A-Z0-9_]+)"\s*,\s*(\d+)\s*,\s*(\d+)$/.exec(c);
   if(proc){autocasts.push({skill:proc[1],level:Number(proc[2]),rate:Number(proc[3])});continue;}
   const onSkill=/^bonus5\s+bAutoSpellOnSkill\s*,\s*"([A-Z0-9_]+)"\s*,\s*"([A-Z0-9_]+)"\s*,\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)$/.exec(c);
   if(onSkill){onSkillAutocasts.push({trigger:onSkill[1],skill:onSkill[2],level:Number(onSkill[3]),rate:Number(onSkill[4]),flag:Number(onSkill[5])});continue;}
   if(/\bskill\s|bAutoSpell/.test(c))unsupported.push(item.Id);
  }
 }
 return {granted,autocasts,onSkillAutocasts,unsupported:[...new Set(unsupported)]};
}
export function renewalRollEquipmentAutocasts(rows,implemented,random=Math.random){
 return (rows??[]).filter(row=>implemented.has(row.skill)&&row.level>0&&row.rate>0&&random()<Math.min(1,row.rate/1000));
}

// Audited stat-threshold bonuses from the pinned equipment catalog.
// Keep these separate from constant bonuses and the ASPD evaluator.
export function renewalConditionalEquipmentBonuses(item,stats){
 const effects={};
 if(!["Weapon","Armor"].includes(item?.Type)||typeof item.Script!=="string")return effects;
 const keys={bStr:"str",bAgi:"agi",bVit:"vit",bInt:"int",bDex:"dex",bLuk:"luk"};
 const compare=(a,op,b)=>op===">="?a>=b:op==="<="?a<=b:op===">"?a>b:op==="<"?a<b:op==="=="?a===b:a!==b;
 let rest=item.Script.trim(),pending=[];
 while(rest){
  const m=/^if\s*\(\s*readparam\((b(?:Str|Agi|Vit|Int|Dex|Luk))\)\s*(>=|<=|==|!=|>|<)\s*(\d+)\s*\)\s*\{([^{}]*)\}/.exec(rest);
  if(m){
   const commands=m[4].split(";").map(x=>x.trim()).filter(Boolean);
   if(!m[4].trim().endsWith(";")||commands.some(c=>!/^bonus2?\s+b\w+\s*,[^;{}]+$/.test(c)))return {};
   const value=stats?.[keys[m[1]]];
   if(Number.isFinite(value)&&compare(value,m[2],Number(m[3])))pending.push(...commands);
   rest=rest.slice(m[0].length).trim();continue;
  }
  const c=/^bonus2?\s+b\w+\s*,[^;{}]+;/.exec(rest);
  if(!c)return {};
  rest=rest.slice(c[0].length).trim();
 }
 for(const c of pending){
  const m=/^bonus\s+(bBaseAtk|bHit|bFlee|bCritical)\s*,\s*(-?\d+)$/.exec(c);
  if(m){const key={bBaseAtk:"baseAtk",bHit:"hit",bFlee:"flee",bCritical:"critical"}[m[1]];effects[key]=(effects[key]??0)+Number(m[2]);}
 }
 return effects;
}

// rAthena 1c330583, battle.cpp:3900-3949, 5491-5570, 5643-5655.
// Baseline critical is separate from pre-defense equipment critical bonuses.
export function renewalCriticalMultiplier(crate=0){return 1.4+crate/100;}
// Single right-hand, ordinary Renewal weapon lane. Inputs are already rolled
// weapon ATK and cardfix permille (integer), not a legacy total damage.
// Special skills, left-hand and signed elemental absorption require other lanes.
export function renewalRightHandDamage({statusAtk,weaponAtk,equipAtk,masteryAtk=0,neutralRate=100,weaponElementRate=100,cardfix=1000,atkRate=0,critical=false,criticalRate=0,crate=0,skillId=0,rangeRate=0,skillRatio=100,constant=0,hardDef=0,softDef=0,ignoreDefense=false,skillBonus=0}){
 const fields=[statusAtk,weaponAtk,equipAtk,masteryAtk,neutralRate,weaponElementRate,cardfix,atkRate,criticalRate,crate,skillId,rangeRate,skillRatio,constant,hardDef,softDef,skillBonus];
 if(!fields.every(Number.isFinite)||neutralRate<0||weaponElementRate<0||hardDef<0)return null;
 const t=Math.trunc,rate=(value,pct)=>t(value*pct/100),add=(value,pct)=>value+rate(value,pct);
 const status=2*rate(statusAtk,neutralRate),weapon=rate(weaponAtk,weaponElementRate),equip=rate(equipAtk,weaponElementRate);
 // percentAtk is computed BEFORE attacker cardfix, not on the combined total.
 const percent=rate(weapon+equip,atkRate);
 const fix=value=>value-t(value*(1000-Math.max(0,cardfix))/1000);
 const fixedWeapon=fix(weapon),fixedEquip=fix(equip);
 let damage=status+fixedWeapon+fixedEquip+percent+masteryAtk;
 if(critical)damage+=Math.floor(damage*criticalRate/(skillId>0?200:100));
 damage=add(damage,rangeRate);
 damage=rate(damage,skillRatio)+constant;
 const beforeDefense=damage;
 if(!ignoreDefense)damage=t(damage*(4000+hardDef)/(4000+10*hardDef))-softDef;
 damage=add(damage,skillBonus);
 const afterDefense=damage;
 if(critical)damage=Math.floor(damage*renewalCriticalMultiplier(crate));
 return {status,weapon,equip,percent,fixedWeapon,fixedEquip,beforeDefense,afterDefense,damage:Math.max(0,damage)};
}

// rAthena 1c330583 battle.cpp:807-846, 5970-6020, 6090-6170, 6235.
// Ordinary single magic lane. Special and mixed skills use separate paths.
export function renewalMagicDamage({matkMin,matkMax,roll=0,split=1,constant=0,sizeRate=0,race2Rate=0,targetElementRate=0,debuffRate=0,attackElementRate=0,raceRate=0,classRate=0,staffRate=0,smatk=0,skillRatio=100,hardMdef=0,softMdef=0,ignoreMdefRate=0,ignoreDefense=false,skillBonus=0,elementRate=100}){
 const values=[matkMin,matkMax,roll,split,constant,sizeRate,race2Rate,targetElementRate,debuffRate,attackElementRate,raceRate,classRate,staffRate,smatk,skillRatio,hardMdef,softMdef,ignoreMdefRate,skillBonus,elementRate];
 if(!values.every(Number.isFinite)||matkMin<0||matkMax<matkMin||roll<0||roll>=1||!Number.isInteger(split)||split<1||elementRate<0)return null;
 const t=Math.trunc,add=(v,p)=>v+t(v*p/100),fix=(v,p)=>v-t(v*(100-Math.max(0,100+p))/100);
 const rolled=matkMin+t(roll*(matkMax-matkMin));
 let damage=t(rolled/split)+constant;
 for(const rate of [sizeRate,race2Rate,targetElementRate,debuffRate,attackElementRate,raceRate,classRate])damage=fix(damage,rate);
 const cardAdjusted=damage;
 damage=add(damage,staffRate);
 if(smatk>0)damage=add(damage,smatk);
 damage=t(damage*skillRatio/100);
 const beforeDefense=damage;
 const mdef=Math.max(0,t(hardMdef-hardMdef*Math.max(0,Math.min(100,ignoreMdefRate))/100));
 if(!ignoreDefense)damage=t(damage*(1000+mdef)/(1000+10*mdef))-softMdef;
 damage=add(damage,skillBonus);
 const afterDefense=damage;
 damage=t(damage*elementRate/100);
 return {rolled,cardAdjusted,beforeDefense,afterDefense,damage:Math.max(0,damage)};
}

// Card reflection: short weapon damage returns a percentage; magic return
// is a chance to return the full received magic damage, not a damage fraction.
export function renewalCardReflection(damage,kind,special={},roll=Math.random){
 if(!Number.isFinite(damage)||damage<=0)return 0;
 if(kind==="shortWeapon")return Math.max(0,Math.floor(damage*Math.max(0,special.meleeReflect??0)/100));
 if(kind==="magic"&&(special.magicReflect??0)>0&&roll()<Math.min(1,special.magicReflect/100))return Math.floor(damage);
 return 0;
}

// Pinned Amon Ra script uses effective INT and per-thousand autocast rates.
export function renewalAmonRaKyrieRate(int,count=1){
 if(!Number.isFinite(int)||!Number.isInteger(count)||count<=0)return 0;
 return Math.min(1,count*(int>=99?.10:.03));
}

// Spectral Spear recovers HP on a lethal short-range physical attack.
export function renewalWeaponKillHeal(game,enemy,hit,damage,range=hit?.survivorWeaponRange){
 if(!game||!enemy||enemy.dead||enemy.removed||enemy.survivorWeaponKillHealed||!(enemy.hp>0)||!(damage>=enemy.hp)||!(game.hp>0)||game.player?.dead)return 0;
 const ribbon=hit?.survivorAttackKind==="magic"&&game.stats?.ext?.renewalLoadout?.capsuleProcs?.ribbon;
 if(!ribbon&&(range!=="melee"||hit?.final||!(hit?.survivorAttackKind==="weapon"||hit?.survivorAttackKind==null&&hit?.survivorCritical!==undefined)))return 0;
 const ctx=game.stats?.ext?.renewalLoadout;
 const gain=ribbon?200:(ctx?.equipmentIds?.includes(1477)?50:0)+(ctx?.cardSpecial?.killHp??0);
 if(!gain||!Number.isFinite(game.stats.maxHp))return 0;
 enemy.survivorWeaponKillHealed=true;
 const amount=Math.max(0,Math.min(gain,game.stats.maxHp-game.hp));
 game.hp+=amount;return amount;
}

// Pinned weapon self-status effects, only on a successful physical attack.
export function renewalWeaponSelfStatus(game,hit,damage,rng=Math.random){
 if(!(damage>0)||hit?.final||hit?.part||hit?.survivorEquipmentProc||hit?.survivorRightLanded===false||hit?.survivorCritical===undefined||hit?.survivorAttackKind==="magic"||hit?.survivorAttackKind==="misc"||game?.player?.dead||!(game?.hp>0))return [];
 const ids=game.stats?.ext?.renewalLoadout?.equipmentIds??[],applied=[];
 for(const [id,status,duration,rate] of [[1131,"freeze",3,100],[1477,"confusion",5,1000]]){
  if(ids.includes(id)&&renewalApplyPlayerStatus(game,status,duration,rate,rng))applied.push(status);
 }
 return applied;
}

// Supported, unconditional skill damage modifiers from original equipment scripts.
// Explicit Renewal weapon effects from item_db_equip. No script evaluation.
const pinnedSkillWeapons={
  "590006": ".@r=getrefine();bonusbUnbreakableWeapon;bonus2bSkillAtk,\"AB_DUPLELIGHT_MELEE\",15;bonus2bSkillAtk,\"AB_DUPLELIGHT_MAGIC\",15;bonusbMatk,12*(.@r/3);if(.@r>=7){bonus2bSkillAtk,\"AB_DUPLELIGHT_MELEE\",20;bonus2bSkillAtk,\"AB_DUPLELIGHT_MAGIC\",20;}if(.@r>=9){bonusbAspdRate,10;}if(.@r>=11){bonus2bSkillFixedCast,\"AB_DUPLELIGHT\",-500;bonus2bSkillAtk,\"AB_DUPLELIGHT_MELEE\",35;bonus2bSkillAtk,\"AB_DUPLELIGHT_MAGIC\",35;}",
  "1433": ".@r=getrefine();bonus2bSkillAtk,\"LG_CANNONSPEAR\",20+(.@r/2*3);bonus2bSkillAtk,\"LG_BANISHINGPOINT\",20+(.@r/2*3);",
  "1435": "bonusbMaxSP,-100;bonus2bSkillAtk,\"LG_CANNONSPEAR\",10+(getrefine()*3);",
  "700007": ".@r=getrefine();bonus2bSkillAtk,\"RA_ARROWSTORM\",10;bonusbBaseAtk,12*(.@r/3);if(.@r>=7){bonus2bSkillAtk,\"RA_ARROWSTORM\",10;}if(.@r>=9){bonus2bSkillCooldown,\"RA_ARROWSTORM\",-1000;}if(.@r>=11){bonus2bSkillAtk,\"RA_ARROWSTORM\",15;}",
  "700008": ".@r=getrefine();bonus2bSkillAtk,\"SC_TRIANGLESHOT\",10;bonusbBaseAtk,12*(.@r/3);if(.@r>=7){bonus2bSkillAtk,\"SC_TRIANGLESHOT\",15;}if(.@r>=9){bonusbDelayrate,-10;}if(.@r>=11){bonus2bSkillAtk,\"SC_TRIANGLESHOT\",20;}",
  "510009": ".@r=getrefine();bonus2bSkillAtk,\"SC_FATALMENACE\",10;bonusbBaseAtk,12*(.@r/3);if(.@r>=7){bonus2bSkillAtk,\"SC_FATALMENACE\",10;}if(.@r>=9){bonusbDelayrate,-10;}if(.@r>=11){bonus2bSkillAtk,\"SC_FATALMENACE\",15;}",
  "600008": ".@r=getrefine();bonusbUnbreakableWeapon;bonus2bSkillAtk,\"RK_WINDCUTTER\",10;bonusbBaseAtk,12*(.@r/3);if(.@r>=7){bonus2bSkillAtk,\"RK_WINDCUTTER\",10;}if(.@r>=9){bonusbDelayrate,-10;}if(.@r>=11){bonus2bSkillAtk,\"RK_WINDCUTTER\",15;}",
  "540004": ".@r=getrefine();bonusbUnbreakableWeapon;bonus2bSkillAtk,\"SJ_NEWMOONKICK\",10;bonusbBaseAtk,12*(.@r/3);if(.@r>=7){bonus2bSkillAtk,\"SJ_NEWMOONKICK\",15;}if(.@r>=9){bonusbAspdRate,10;}if(.@r>=11){bonus2bSkillAtk,\"SJ_FULLMOONKICK\",25;}",
  "510008": ".@r=getrefine();bonus2bSkillAtk,\"NJ_KOUENKA\",10;bonus2bSkillAtk,\"NJ_HYOUSENSOU\",10;bonusbMatk,6*(.@r/3);if(.@r>=7){bonus2bSkillAtk,\"NJ_KOUENKA\",10;bonus2bSkillAtk,\"NJ_HYOUSENSOU\",10;}if(.@r>=9){bonusbVariableCastrate,-10;}if(.@r>=11){bonus2bSkillAtk,\"NJ_KOUENKA\",10;bonus2bSkillAtk,\"NJ_HYOUSENSOU\",10;}"
};
export function renewalSkillWeaponBonuses(equipped,catalog){
 const out={skills:{},cooldowns:{},delay:0,cast:0,atk:0,matk:0,aspd:0};
 const bonus=(key,n)=>{out.skills[key]=(out.skills[key]??0)+n};
 for(const {inst} of equipped){
  const id=Number(inst.itemId),r=inst.refine??0;
  if(!Number.isInteger(r)||r<0||r>20)continue;
  if([1396,13146,28241,28242,28243,810000,820000,830001].includes(id)&&catalog[id]?.Script?.replace(/\s/g,"")===regionalScripts[id]){
   if(id===1396&&r>=6){bonus("NC_AXEBOOMERANG",80);bonus("NC_POWERSWING",80)}
   if(id===13146&&r>=9)bonus("RL_FIREDANCE",25);
   if(id===28241&&r>=7)bonus("RL_R_TRIP",20);
   if(id===28242&&r>=7)bonus("RL_BANISHING_BUSTER",20);
   if(id===28243&&r>=9)bonus("RL_D_TAIL",r>=12?30:15);
   if(id>=810000){
    const rifle=id===810000,shotgun=id===820000;
    const key=rifle?"RL_HAMMER_OF_GOD":shotgun?"RL_SLUGSHOT":"RL_FIRE_RAIN";
    bonus(key,10+(r>=7?15:0)+(r>=11&&!rifle?25:0));
    if(r>=7&&!rifle)bonus(shotgun?"RL_S_STORM":"RL_R_TRIP",10);
    if(r>=9){
     out.cooldowns[key]=rifle?(r>=11?-7000:-3000):-2000;
     if(shotgun)out.cooldowns.RL_S_STORM=-1000;
    }
    if(r>=11)out.gunTrigger={cast:rifle?"RL_C_MARKER":key,target:rifle?key:shotgun?"RL_S_STORM":"RL_R_TRIP",rate:id===830001?15:25};
   }
   continue;
  }
  if(!pinnedSkillWeapons[id]||catalog[id]?.Script?.replace(/\s/g,"")!==pinnedSkillWeapons[id])continue;
  if(id===590006){
   // Both forms of Duple Light use the same parent skill in combat.
   bonus("AB_DUPLELIGHT",15+(r>=7?20:0)+(r>=11?35:0));
   out.matk+=12*Math.floor(r/3);
   if(r>=9)out.aspd+=10;
   if(r>=11)out.skillFixedRate={AB_DUPLELIGHT:50}; // TW itemInfo
  }else if(id===1433){
   for(const k of ["LG_CANNONSPEAR","LG_BANISHINGPOINT"])bonus(k,20+Math.floor(r/2)*3);
  }else if(id===1435)bonus("LG_CANNONSPEAR",10+3*r);
  else if(id===510008){
   out.matk+=6*Math.floor(r/3);
   for(const k of ["NJ_KOUENKA","NJ_HYOUSENSOU"])bonus(k,10+(r>=7?10:0)+(r>=11?10:0));
   if(r>=9)out.cast+=10;
  }else{
   const key=({510009:"SC_FATALMENACE",540004:"SJ_NEWMOONKICK",600008:"RK_WINDCUTTER",700007:"RA_ARROWSTORM",700008:"SC_TRIANGLESHOT"})[id];
   if(!key)continue;
   out.atk+=12*Math.floor(r/3);
   bonus(key,10);
   if(r>=7)bonus(key,id===540004||id===700008?15:10);
   if(r>=9){
    if(id===540004)out.aspd+=10;
    else if(id===700007)out.cooldowns[key]=-1000;
    else out.delay+=10;
   }
   if(r>=11){
    if(id===540004)bonus("SJ_FULLMOONKICK",25);
    else bonus(key,id===700008?20:15);
   }
  }
 }
 return out;
}
export function renewalEquipmentSkillDamageRate(items,key,katarMastery=0){
 let rate=0;
 if(typeof key!=="string"||!key)return 1;
 if(key==="ASC_METEORASSAULT"&&katarMastery===10&&items?.some(item=>renewalEquipmentLearnedBonuses(item,{ro_as_katar:katarMastery}).hit===10))rate+=20;
 for(const item of items??[]){
  if(!["Weapon","Armor","Card"].includes(item?.Type)||typeof item.Script!=="string"||/[{}]|\b(?:if|else|for|while|switch|goto|callsub|callfunc)\b/.test(item.Script))continue;
  for(const command of item.Script.split(";").map(x=>x.trim())){
   const m=/^bonus2\s+bSkillAtk\s*,\s*"([A-Z0-9_]+)"\s*,\s*(-?\d+)$/.exec(command);
   if(m&&m[1]===key&&Number.isSafeInteger(Number(m[2])))rate+=Number(m[2]);
  }
 }
 return Math.max(0,1+rate/100);
}

// Original equipment healing power adds; fixed cast uses the strongest reduction.
export function renewalEquipmentCastHeal(items){
 let heal=0,fixed=0;
 for(const item of items??[]){
  if(!["Weapon","Armor","Card"].includes(item?.Type)||typeof item.Script!=="string"||/[{}]|\b(?:if|else|for|while|switch|goto|callsub|callfunc)\b/.test(item.Script))continue;
  for(const command of item.Script.split(";").map(x=>x.trim())){
   const m=/^bonus\s+(bHealPower|bFixedCastrate)\s*,\s*(-?\d+)$/.exec(command);
   if(!m||!Number.isSafeInteger(Number(m[2])))continue;
   if(m[1]==="bHealPower")heal+=Number(m[2]);else fixed=Math.min(fixed,Number(m[2]));
  }
 }
 return {healRate:Math.max(0,1+heal/100),fixedCastRate:Math.max(0,1+fixed/100)};
}

// Race bonuses apply only to the matching original monster race.
export function renewalEquipmentRaceUtility(items){
 const result={critical:{},exp:{},variableCastRate:1};
 let cast=0;
 for(const item of items??[]){
  if(!["Weapon","Armor","Card"].includes(item?.Type)||typeof item.Script!=="string"||/[{}]|\b(?:if|else|for|while|switch|goto|callsub|callfunc)\b/.test(item.Script))continue;
  for(const command of item.Script.split(";").map(x=>x.trim())){
   const m=/^bonus2\s+(bCriticalAddRace|bExpAddRace)\s*,\s*RC_(\w+)\s*,\s*(-?\d+)$/.exec(command);
   if(m){const group=result[m[1]==="bCriticalAddRace"?"critical":"exp"];group[m[2]]=(group[m[2]]??0)+Number(m[3]);}
   const v=/^bonus\s+bVariableCastrate\s*,\s*(-?\d+)$/.exec(command);
   if(v)cast+=Number(v[1]);
  }
 }
 result.variableCastRate=Math.max(0,1+cast/100);
 return result;
}

export function renewalMonsterSpecificRates(rates,monster){
 const raceGroup=Object.entries(monster?.RaceGroups??{}).reduce((sum,[name,active])=>sum+(active===true?(rates?.damageRaceGroup?.[name.toLowerCase()]??0):0),0);
 return [Math.max(0,1+raceGroup/100),Math.max(0,1+(rates?.damageMonsterId?.[monster?.Id]??0)/100)];
}

// Constant movement bonuses on original gear; card bonuses are collected separately.
export function renewalGearMovementRate(items){
 let rate=0;
 for(const item of items??[]){
  if(!["Weapon","Armor"].includes(item?.Type)||typeof item.Script!=="string"||/[{}]|\b(?:if|else|for|while|switch|goto|callsub|callfunc)\b/.test(item.Script))continue;
  for(const command of item.Script.split(";")){
   const m=/^\s*bonus\s+bSpeedRate\s*,\s*(-?\d+)\s*$/.exec(command);
   if(m)rate+=Number(m[1]);
  }
 }
 return rate;
}

 // rAthena battle.cpp, resistance precedes hard DEF/MDEF.
// Landgris compute-atk/compute-matk traces: skills only, after hard
// and soft defense. Floor the remainder, not the amount removed.
const survivorResExempt=new Set(["RK_DRAGONBREATH","RK_DRAGONBREATH_WATER","NC_ARMSCANNON","MO_EXTREMITYFIST","MO_EXTREMITYFIST(over5)","GN_CARTCANNON"]);
export function dummySkillResistance(damage,res,key,basic=false){
  if(!(res>0)||(!basic&&survivorResExempt.has(key)))return damage;
  return Math.floor(damage*((2000+res)/(2000+5*res)));
}
export function traitResistanceDamage(damage,resistance){
  return resistance>0?damage-Math.trunc(damage*.8*resistance/(resistance+400)):damage;
}

const regionalScripts={
  "1690": ".@r=getrefine();bonusbMaxSP,10*(.@r/3)+50;bonusbMatk,10*(.@r/3);bonusbUnbreakableWeapon;",
  "1691": "bonusbMaxSP,100;.@r=getrefine();bonusbMatkRate,2*(.@r/3);bonusbMaxSPrate,.@r/3;if(.@r>=7){.@r=min(.@r,10)-7;bonusbBaseAtk,(20*.@r)+40;bonusbMatk,(48*.@r)+96;}bonusbUnbreakableWeapon;",
  "1692": "bonusbMaxSP,100;.@r=getrefine();bonusbMatkRate,2*(.@r/2);bonusbMaxSPrate,.@r/2;if(.@r>=7){.@r=min(.@r,10)-7;bonusbBaseAtk,(24*.@r)+48;bonusbMatk,(52*.@r)+104;}bonusbUnbreakableWeapon;",
  "1695": "bonusbLongAtkRate,8;bonusbMaxHP,200;.@r=getrefine();bonusbDex,(.@r/3)*3;bonusbMaxSP,(.@r/3)*15;if(.@r>=7){.@r=min(.@r,10)-7;bonusbBaseAtk,(39*.@r)+78;}",
  "1696": "bonusbLongAtkRate,8;bonusbMaxHPrate,5;.@r=getrefine();bonusbDex,(.@r/2)*3;bonusbMaxSP,(.@r/2)*15;if(.@r>=7){.@r=min(.@r,10)-7;bonusbBaseAtk,(48*.@r)+96;}",
  "15126": "bonusbMaxHP,500;bonusbMaxSP,100;.@r=getrefine()/3;bonusbDex,.@r;bonusbInt,.@r;",
  "15129": "bonusbMaxHPrate,10;bonusbMaxSPrate,10;.@r=getrefine()/2;bonusbDex,.@r;bonusbInt,.@r;",
  "15156": "bonusbMaxHPrate,15;bonusbMaxSPrate,15;.@r=getrefine();bonusbDex,.@r;bonusbInt,.@r;if(.@r>9)bonusbUseSPrate,-5;",
  "20789": "bonusbFlee,7;bonus2bSubEle,Ele_Neutral,3;.@r=getrefine()/3;bonusbFlee2,.@r;bonusbLuk,.@r;",
  "20790": "bonusbFlee,10;bonus2bSubEle,Ele_Neutral,5;.@r=getrefine()/2;bonusbFlee2,.@r;bonusbInt,.@r;bonusbDex,.@r;bonusbLuk,.@r;",
  "22076": "bonus2bHPRegenRate,2,10000;",
  "22083": "bonusbMaxHP,100;bonusbMaxSP,50;.@r=getrefine()/3;bonusbHPrecovRate,.@r*10;bonusbSPrecovRate,.@r*10;",
  "22084": "bonusbMaxHP,300;bonusbMaxSP,100;.@r=getrefine()/3;bonusbHPrecovRate,20*.@r;bonusbSPrecovRate,20*.@r;",
  "22085": "bonusbMaxHPrate,10;bonusbMaxSPrate,5;.@r=getrefine()/2;bonusbMaxHP,100*.@r;bonusbMaxSP,20*.@r;if(.@r>=4)bonus2bSkillUseSP,\"SU_LOPE\",5;",
  "550008": ".@r=getrefine();bonusbUnbreakableWeapon;bonus2bSkillAtk,\"SP_SPA\",10;bonusbMatk,12*(.@r/3);if(.@r>=7){bonus2bSkillAtk,\"SP_SPA\",15;}if(.@r>=9){bonusbVariableCastrate,-10;}if(.@r>=11){bonus2bSkillAtk,\"SP_SWHOO\",25;}",
  "550009": ".@r=getrefine();bonusbUnbreakableWeapon;autobonus\"{bonus2bSubClass,Class_Normal,15;bonus2bSPRegenRate,300,1000;}\",1,5000,BF_MAGIC;bonusbVariableCastrate,-3*(.@r/3);bonusbMatk,6*(.@r/3);if(.@r>=7){bonus2bSkillAtk,\"SU_SV_STEMSPEAR\",15;bonus2bSkillAtk,\"SU_CN_METEOR\",15;}if(.@r>=9){bonus2bSkillCooldown,\"SU_CN_METEOR\",-1500;}if(.@r>=11){bonus2bSkillAtk,\"SU_SV_STEMSPEAR\",20;bonus2bSkillAtk,\"SU_CN_METEOR\",20;}",
 20947:".@r=getrefine();bonusbMaxSPrate,5;bonusbMdef,10;bonusbVariableCastrate,-10;bonus2bMagicAddRace,RC_Angel,(.@r/2);bonus2bMagicAddRace,RC_Demon,(.@r/2);bonus2bSubRace,RC_Angel,(.@r/3);bonus2bSubRace,RC_Demon,(.@r/3);if(.@r>=7){bonusbVariableCastrate,-10;}",
 22209:".@r=getrefine();bonusbMaxHPrate,5;bonusbDef,30;bonusbAspdRate,10;bonus2bAddRace,RC_Angel,(.@r/2);bonus2bAddRace,RC_Demon,(.@r/2);bonus2bSubRace,RC_Angel,(.@r/3);bonus2bSubRace,RC_Demon,(.@r/3);if(.@r>=7){bonusbAspdRate,10;}",

 1544:"if(readparam(bStr)>=77){bonusbAspdRate,4;bonus2bAddEff,Eff_Stun,1500;bonus3bAddMonsterDropItem,12065,RC_Plant,500;bonus3bAddMonsterDropItem,12043,RC_Brute,500;bonus3bAddMonsterDropItem,12069,RC_Fish,500;}",
 1830:"bonus2bSkillAtk,\"SR_EARTHSHAKER\",20;bonus2bSkillAtk,\"SR_SKYNETBLOW\",20;bonusbUseSPrate,5;.@r=getrefine();if(.@r>5){bonusbUseSPrate,-1*(.@r-5);}",
 2894:"bonusbStr,5;bonusbMaxSPrate,6;bonusbMaxHPrate,-6;if(readparam(bStr)>=120){bonusbBaseAtk,30;}",
 560004:".@r=getrefine();bonus2bSkillAtk,\"SR_RIDEINLIGHTNING\",15;bonusbBaseAtk,12*(.@r/3);if(.@r>=7){bonus2bSkillAtk,\"SR_HOWLINGOFLION\",15;}if(.@r>=9){bonus2bSkillCooldown,\"SR_HOWLINGOFLION\",-2000;}if(.@r>=11){bonus2bSkillAtk,\"SR_HOWLINGOFLION\",10;bonus2bSkillAtk,\"SR_RIDEINLIGHTNING\",10;}",
 1369:"bonus2bComaRace,RC_DemiHuman,30;bonus2bComaRace,RC_Player_Human,30;bonus2bSPDrainValueRace,RC_DemiHuman,2;bonus2bSPDrainValueRace,RC_Player_Human,2;bonus2bSPGainRace,RC_DemiHuman,20;bonus2bSPGainRace,RC_Player_Human,20;",
 13062:"bonusbMaxSP,100;bonusbSPrecovRate,5;bonus2bAddEff2,Eff_Curse,20;bonus3bAddEff,Eff_Curse,20,ATF_SELF;",
 28510:"bonus2bSPDrainRate,10,1;",
 1723:".@r=getrefine();bonusbDef,2+3*(.@r>5)+5*(.@r>8);",
 2160:"bonus2bSubSize,Size_Large,5;if(getrefine()>=9){bonus2bSubSize,Size_Large,5;}",
 32013:".@r=getrefine();bonus2bSkillAtk,\"LG_CANNONSPEAR\",10;if(.@r>6){bonus2bSkillAtk,\"LG_OVERBRAND\",10+(.@r>8?15:0);}if(.@r>11){bonusbDelayrate,-15;}",
 20748:".@r=getrefine();bonusbAgi,5;bonusbFlee,10;if(readparam(bStr)>=90)bonusbBaseAtk,10+(.@r*2);if(readparam(bInt)>=90)bonusbMatk,20+(.@r*3);if(readparam(bVit)>=90)bonus2bSubEle,Ele_Neutral,3+((.@r>=8)?3:0)+((.@r>=10)?4:0);if(readparam(bAgi)>=90){bonusbAspdRate,3+(.@r/2);bonusbAspd,((.@r>=10)?1:0);}if(readparam(bDex)>=90)bonusbLongAtkRate,3+(.@r/2);if(readparam(bLuk)>=90)bonusbCritAtkRate,5+.@r;",

 "1175": "bonusbCritical,10;if(readparam(bStr)>=80)bonusbBreakArmorRate,500;",
 "1191": "bonusbAspd,(getrefine()/2);",
 "1370": "bonusbAspdRate,-40;bonusbUseSPrate,100;if(readparam(bStr)>=95){bonusbBaseAtk,340;bonus2bAddEff,Eff_Stun,3000;bonusbBreakArmorRate,500;}",
 "1396": "bonusbUnbreakableWeapon;bonus2bAddRace,RC_Player_Human,40;bonus2bAddRace,RC_Player_Doram,40;bonus2bIgnoreDefRaceRate,RC_Player_Human,30;bonus2bIgnoreDefRaceRate,RC_Player_Doram,30;.@r=getrefine();if(.@r>=6){bonus2bSkillAtk,\"NC_AXEBOOMERANG\",80;bonus2bSkillAtk,\"NC_POWERSWING\",80;}if(.@r>=9){bonus2bAddRace,RC_Player_Human,60;bonus2bAddRace,RC_Player_Doram,60;}",
 "1436": "bonus2bAddRace,RC_Player_Human,60;bonus2bAddRace,RC_Player_Doram,60;.@r=getrefine();if(.@r>=6){bonus2bSkillAtk,\"RK_HUNDREDSPEAR\",80;bonus2bSkillAtk,\"LG_PINPOINTATTACK\",80;}if(.@r>=9){bonus2bAddRace,RC_Player_Human,30;bonus2bAddRace,RC_Player_Doram,30;}",
 "1586": "bonusbHealPower,5+BaseLevel/10;if(getrefine()>=6){bonus2bSkillCooldown,\"AB_LAUDAAGNUS\",-3000;bonus2bSkillCooldown,\"AB_LAUDARAMUS\",-3000;bonus2bSkillCooldown,\"AB_CLEARANCE\",-10000;bonus2bSkillUseSP,\"AB_LAUDAAGNUS\",-60;bonus2bSkillUseSP,\"AB_LAUDARAMUS\",-60;bonus2bSkillUseSP,\"AB_CLEARANCE\",-60;}",
 "1587": ".@r=getrefine();bonus2bAddRace,RC_Player_Human,80+.@r;bonus2bAddRace,RC_Player_Doram,80+.@r;bonus2bIgnoreDefRaceRate,RC_Player_Human,30;bonus2bIgnoreDefRaceRate,RC_Player_Doram,30;if(.@r>8){autobonus\"{bonusbBaseAtk,200;}\",30,3000,BF_WEAPON,\"{specialeffect2EF_BASH3D;}\";}",
 "1734": "bonus2bAddMonsterDropItem,1753,200;",
 "1814": "bonusbAspdRate,12;",
 "2049": ".@r=getrefine();bonusbInt,7;bonusbMatkRate,.@r/2;bonusbUnbreakableWeapon;if(.@r>=9).@val=15;elseif(.@r>=7).@val=5;if(.@r>=11)bonus2bSubSize,Size_All,20;if(.@r>=13)bonusbDelayrate,-15;bonus2bMagicAtkEle,Ele_Fire,.@val;bonus2bMagicAtkEle,Ele_Earth,.@val;bonus2bMagicAtkEle,Ele_Water,.@val;bonus2bMagicAtkEle,Ele_Holy,.@val;",
 "2134": ".@r=getrefine();bonusbMdef,3;if(.@r<11){autobonus2\"{bonusbShortWeaponDamageReturn,(\"+.@r+\"*3);}\",10,5000,BF_WEAPON,\"{specialeffect2EF_GUARD;}\";}else{autobonus2\"{bonusbShortWeaponDamageReturn,30;}\",10,1000*(5+(.@r-10)/2),BF_WEAPON,\"{specialeffect2EF_GUARD;}\";}",
 "2357": "bonusbAllStats,1;bonusbUnbreakableArmor;if(BaseClass==Job_Mage||BaseClass==Job_Archer||BaseClass==Job_Acolyte)bonus2bResEff,Eff_Silence,5000;elseif(BaseClass==Job_Swordman||BaseClass==Job_Merchant||BaseClass==Job_Thief)bonus2bResEff,Eff_Stun,5000;",
 "2386": "bonusbMaxHP,(BaseLevel*7);bonusbMaxSP,(BaseLevel/2);autobonus2\"{bonusbNoMagicDamage,100;}\",10,2000,BF_MAGIC,\"{specialeffect2EF_ENERGYCOAT;}\";if(BaseClass==Job_Mage||BaseClass==Job_Archer||BaseClass==Job_Acolyte)bonusbMdef,5;elseif(BaseClass==Job_Swordman||BaseClass==Job_Merchant||BaseClass==Job_Thief)bonusbDef,3;",
 "2389": "bonusbMdef,2;autobonus\"{bonusbBaseAtk,20;}\",5,10000,BF_WEAPON,\"{specialeffect2EF_ENHANCE;}\";",
 "2421": "bonusbUnbreakableShoes;if(BaseClass==Job_Mage||BaseClass==Job_Archer||BaseClass==Job_Acolyte)bonusbMaxHP,(BaseLevel*5);elseif(BaseClass==Job_Swordman||BaseClass==Job_Merchant||BaseClass==Job_Thief)bonusbMaxSP,(JobLevel*2);",
 "2425": "bonusbAgi,(getrefine()>=9?3:1);",
 "2433": "bonusbMaxHP,(BaseLevel*10);",
 "2524": "bonusbUnbreakableGarment;.@r=getrefine();if(BaseClass==Job_Mage||BaseClass==Job_Archer||BaseClass==Job_Acolyte)bonusbFlee2,5+(min(.@r,10)*2);elseif(BaseClass==Job_Swordman||BaseClass==Job_Merchant||BaseClass==Job_Thief)bonusbShortWeaponDamageReturn,5+(min(.@r,10)*2);",
 "2620": "if(readparam(bStr)>=90){bonusbHit,10;bonusbFlee,10;}if(readparam(bAgi)>=90){bonusbBaseAtk,10;bonusbCritical,10;}",
 "2703": "bonusbDelayrate,-5;bonusbUseSPrate,5;",
 "2743": "bonusbInt,2;bonusbDex,1;bonusbMdef,2;autobonus3\"{bonusbHealPower,20;}\",100,3000,\"AL_HEAL\",\"{specialeffect2EF_HEAL3;}\";autobonus3\"{bonusbHealPower,20;}\",100,3000,\"AM_POTIONPITCHER\",\"{specialeffect2EF_HEAL3;}\";autobonus3\"{bonusbHealPower,20;}\",100,3000,\"PR_SANCTUARY\",\"{specialeffect2EF_HEAL3;}\";",
 "5808": ".@r=getrefine();bonus2bResEff,Eff_Stone,2000+(.@r*200);bonus2bResEff,Eff_Freeze,2000+(.@r*200);bonus2bResEff,Eff_Stun,2000+(.@r*200);",
 "13061": ".@r=getrefine();bonus2bSkillAtk,\"SC_FATALMENACE\",30;if(.@r>=6){bonus2bSkillAtk,\"SC_FATALMENACE\",(.@r-5)*2;bonusbMatk,((.@r-5)*3);}",
 "13107": "bonusbHit,readparam(bAgi)/10;bonusbAspdRate,readparam(bAgi)/14;",
 "13146": ".@r=getrefine();bonusbAspdRate,10;bonusbLongAtkRate,(.@r/2)*5+(.@r>11?5:0);if(.@r>6){bonusbAspdRate,5;}if(.@r>8){bonus2bSkillAtk,\"RL_FIREDANCE\",25;}",
 "13161": "bonusbBreakArmorRate,200;",
 "13313": "bonus2bSkillAtk,\"KO_HUUMARANKA\",20;",
 "13332": ".@r=getrefine();.@bonus=20;if(.@r>=7){bonusbLongAtkRate,10;}if(.@r>=9){.@bonus+=20;}bonus2bSkillAtk,\"KO_HUUMARANKA\",.@bonus;",
 "13421": "autobonus\"{bonus2bSkillAtk,\\\"KN_BOWLINGBASH\\\",20;bonus2bSkillAtk,\\\"SM_BASH\\\",20;}\",5,15000,BF_WEAPON,\"{specialeffect2EF_ENHANCE;}\";",
 "15048": "bonusbMdef,20;bonus2bSubRace,RC_Player_Doram,2;bonus2bSubRace,RC_Player_Human,2;.@r=getrefine();if(.@r>5){bonusbFlee,5;bonusbLongAtkDef,15;}if(.@r>8){bonusbMaxHP,1000;bonusbMaxSP,100;}",
 "15046": "bonusbMdef,5;bonus2bSubRace,RC_Player_Doram,2;bonus2bSubRace,RC_Player_Human,2;.@r=getrefine();if(.@r>5){bonusbHealPower2,12;bonusbAddItemHealRate,12;}if(.@r>8){bonusbMaxHPrate,25;}",
 "15089": ".@r=getrefine();bonusbAspdRate,3+((.@r>=7)?2:0);bonusbDelayrate,-3-((.@r>=7)?2:0);bonusbVariableCastrate,-3-((.@r>=7)?2:0);",
 "15378": ".@r=getrefine();bonusbBaseAtk,100;if(.@r>=7)bonusbDef,100;if(.@r>=9)bonusbDef,50;",
 "15379": ".@r=getrefine();bonusbBaseAtk,100;if(.@r>=7)bonusbBaseAtk,50;if(.@r>=9)bonusbCritAtkRate,10;",
 "15380": ".@r=getrefine();bonusbMatk,100;if(.@r>=7)bonusbMatk,50;if(.@r>=9)bonusbMatk,25;",
 "18145": ".@r=getrefine();.@bonus=5*(readparam(bDex)/20);if(.@r>=7){.@bonus+=10;}if(.@r>=9){bonus2bSkillAtk,\"AC_DOUBLE\",50;}bonus2bWeaponDamageRate,W_BOW,.@bonus;",
 "18752": ".@r=getrefine();bonus2bHPLossRate,.@r,5000;bonus2bHPDrainRate,40,4+(.@r/2);bonus2bSPDrainRate,10,1+(.@r/3);",
 "20935": "bonusbHit,10;.@r=getrefine();if(.@r>=7)bonusbHit,5;if(.@r>=9)bonusbHit,5;if(.@r>=11)bonusbDelayrate,-3;",
 "20936": "bonusbCritical,5;.@r=getrefine();if(.@r>=7)bonusbCritical,5;if(.@r>=9)bonusbCritAtkRate,5;if(.@r>=11)bonusbAtkRate,3;",
 "22199": ".@r=getrefine();bonusbAtkRate,2;if(.@r>=7)bonusbBaseAtk,25;if(.@r>=9)bonusbBaseAtk,15;",
 "28240": ".@r=getrefine();bonusbAspdRate,10+(.@r>6?5:0);bonusbLongAtkRate,(.@r/2)*5+(.@r>11?5:0);if(.@r>8){bonusbCritAtkRate,15;}",
 "28241": ".@r=getrefine();bonusbDex,2;bonusbAtkRate,2;bonusbLongAtkRate,(.@r/2)*5+(.@r>11?5:0);if(.@r>6){bonus2bSkillAtk,\"RL_R_TRIP\",20;}if(.@r>8){bonus2bSkillUseSPrate,\"RL_R_TRIP\",5;}",
 "28242": ".@r=getrefine();bonusbSplashRange,1;bonusbMaxSPrate,2;bonusbLongAtkRate,(.@r/2)*5+(.@r>8?5:0);if(.@r>6){bonus2bSkillAtk,\"RL_BANISHING_BUSTER\",20;}if(.@r>11){bonus2bSkillUseSPrate,\"RL_BANISHING_BUSTER\",15;}",
 "28243": ".@r=getrefine();bonusbDex,2;bonusbAtkRate,2;bonusbLongAtkRate,(.@r/2)*5;if(.@r>6){bonusbAspdRate,5;}if(.@r>8){bonus2bSkillAtk,\"RL_D_TAIL\",15+(.@r>11?15:0);}",
 "28721": ".@r=getrefine();bonus2bSkillAtk,\"KO_BAKURETSU\",getskilllv(\"NJ_TOBIDOUGU\");if(.@r>=9){bonusbLongAtkRate,5;}elseif(.@r>=7){bonusbLongAtkRate,2;}",
 "810000": ".@r=getrefine();bonus2bSkillAtk,\"RL_HAMMER_OF_GOD\",10;bonusbAspdRate,3*(.@r/3);bonusbBaseAtk,6*(.@r/3);if(.@r>=7){bonus2bSkillAtk,\"RL_HAMMER_OF_GOD\",15;}if(.@r>=9){bonus2bSkillCooldown,\"RL_HAMMER_OF_GOD\",-3000;}if(.@r>=11){autobonus3\"{bonus2bSkillAtk,\\\"RL_HAMMER_OF_GOD\\\",25;}\",1000,10000,\"RL_C_MARKER\";bonus2bSkillCooldown,\"RL_HAMMER_OF_GOD\",-4000;}",
 "820000": ".@r=getrefine();bonusbSplashRange,1;bonus2bSkillAtk,\"RL_SLUGSHOT\",10;bonusbAspdRate,3*(.@r/3);bonusbBaseAtk,6*(.@r/3);if(.@r>=7){bonus2bSkillAtk,\"RL_S_STORM\",10;bonus2bSkillAtk,\"RL_SLUGSHOT\",15;}if(.@r>=9){bonus2bSkillCooldown,\"RL_S_STORM\",-1000;bonus2bSkillCooldown,\"RL_SLUGSHOT\",-2000;}if(.@r>=11){autobonus3\"{bonus2bSkillAtk,\\\"RL_S_STORM\\\",25;}\",1000,10000,\"RL_SLUGSHOT\";bonus2bSkillAtk,\"RL_SLUGSHOT\",25;}",
 "830001": ".@r=getrefine();bonus2bSkillAtk,\"RL_FIRE_RAIN\",10;bonusbAspdRate,3*(.@r/3);bonusbBaseAtk,6*(.@r/3);if(.@r>=7){bonus2bSkillAtk,\"RL_R_TRIP\",10;bonus2bSkillAtk,\"RL_FIRE_RAIN\",15;}if(.@r>=9){bonus2bSkillCooldown,\"RL_FIRE_RAIN\",-2000;}if(.@r>=11){autobonus3\"{bonus2bSkillAtk,\\\"RL_R_TRIP\\\",15;}\",1000,10000,\"RL_FIRE_RAIN\";bonus2bSkillAtk,\"RL_FIRE_RAIN\",25;}"
};
// Regional equipment uses the exact db/re scripts pinned at build time.
// Do not treat conditional or temporary bonuses as permanent item stats.
export function regionalGear(row,r,c){
 if(!Number.isInteger(r)||r<0||r>20||!row?.Script||regionalScripts[row.Id]!==row.Script.replace(/\s/g,""))return {};
 const id=row.Id,level=c.level??1,agi=c.stats?.agi??0;
 const job=c.job,magic=["mage","wizard","sage","acolyte","monk","priest","archer","hunter","bard","dancer"].includes(job);
 const physical=["thief","rogue","assassin","swordsman","knight","crusader","merchant","blacksmith","alchemist"].includes(job);
 const seven=r>=7,nine=r>=9,eleven=r>=11;
 switch(id){
 case 1690:return {matk:10*Math.floor(r/3)};
 case 1691:case 1692:{
   const high=id===1692,n=seven?Math.min(10,r)-5:0;
   return {matkRate:2*Math.floor(r/(high?2:3)),baseAtk:n*(high?24:20),matk:n*(high?52:48)};
 }
 case 1695:case 1696:{
   const high=id===1696,n=seven?Math.min(10,r)-5:0;
   return {rangedDamage:8,dex:3*Math.floor(r/(high?2:3)),baseAtk:n*(high?48:39),...(high?{maxHpRate:5}:{maxHp:200})};
 }
 case 15126:case 15129:case 15156:{
   const n=Math.floor(r/(id===15126?3:id===15129?2:1));
   return {dex:n,int:n,...(id===15126?{maxHp:500}:{maxHpRate:id===15129?10:15})};
 }
 case 20789:case 20790:{
   const high=id===20790,n=Math.floor(r/(high?2:3));
   return {flee:high?10:7,neutralResist:high?5:3,perfectFlee:n,luk:n,...(high?{int:n,dex:n}:{})};
 }
 case 22076:return {proc:id};
 case 22083:return {maxHp:100};
 case 22084:return {maxHp:300};
 case 22085:return {maxHpRate:10,maxHp:100*Math.floor(r/2)};
 case 550008:return {matk:12*Math.floor(r/3),cast:nine?10:0,skills:{SP_SPA:seven?25:10,SP_SWHOO:eleven?25:0}};
 case 550009:{
   const step=Math.floor(r/3),boost=eleven?35:seven?15:0;
   return {proc:id,matk:6*step,cast:3*step,skills:{SU_SV_STEMSPEAR:boost,SU_CN_METEOR:boost},cooldowns:nine?{SU_CN_METEOR:-1500}:{}};
 }
 case 1544:return c.stats?.str>=77?{aspdRate:4,stun:1500}:{};
 case 1830:return {skills:{SR_EARTHSHAKER:20,SR_SKYNETBLOW:20}};
 case 2894:return {str:5,maxHpRate:-6,baseAtk:c.stats?.str>=120?30:0};
 case 560004:return {baseAtk:12*Math.floor(r/3),skills:{SR_RIDEINLIGHTNING:eleven?25:15,SR_HOWLINGOFLION:eleven?25:seven?15:0},
   cooldowns:nine?{SR_HOWLINGOFLION:-2000}:{}};
 case 20947:return {mdef:10,cast:seven?20:10,archbishop:"cloak"};
 case 22209:return {maxHpRate:5,def:30,aspdRate:seven?20:10,archbishop:"shoes"};
 case 1723:return {def:2+(r>=6?3:0)+(nine?5:0)};
 case 2160:return {largeResist:nine?10:5};
 case 32013:return {skills:{LG_CANNONSPEAR:10,LG_OVERBRAND:nine?25:seven?10:0},delay:r>=12?15:0};
 case 20748:{
   const {str,int,dex,vit,luk}=c.stats??{};
   return {agi:5,flee:10,baseAtk:str>=90?10+2*r:0,matk:int>=90?20+3*r:0,
     neutralResist:vit>=90?3+(r>=8?3:0)+(r>=10?4:0):0,aspdRate:agi>=90?3+Math.floor(r/2):0,
     aspdFlat:agi>=90&&r>=10?1:0,rangedDamage:dex>=90?3+Math.floor(r/2):0,criticalDamage:luk>=90?5+r:0};
 }
 case 1175:return {critical:10};
 case 1191:return {aspdFlat:Math.floor(r/2)};
 case 1436:return r>=6?{skills:{RK_HUNDREDSPEAR:80,LG_PINPOINTATTACK:80}}:{};
 case 1586:return {heal:5+Math.floor(level/10)};
 case 1587:return nine?{proc:id}:{};
 case 2049:return {int:7,matkRate:Math.floor(r/2),elements:nine?15:seven?5:0,size:eleven?20:0,delay:r>=13?15:0};
 case 2134:return {mdef:3};
 case 2357:return {str:1,agi:1,vit:1,int:1,dex:1,luk:1,resist:magic?{silence:5000}:physical?{stun:5000}:{}};
 case 2386:return {maxHp:level*7,mdef:magic?5:0,def:physical?3:0,proc:id};
 case 2389:return {mdef:2,proc:id};
 case 2421:return magic?{maxHp:level*5}:{};
 case 2425:return {agi:nine?3:1};
 case 2433:return {maxHp:level*10};
 case 2524:return magic?{perfectFlee:5+Math.min(10,r)*2}:{};
 case 2703:return {delay:5};
 case 2743:return {int:2,dex:1,mdef:2,proc:id};
 case 5808:{
   const amount=2000+r*200;
   return {resist:{stone:amount,freeze:amount,stun:amount}};
 }
 case 13061:return {matk:Math.max(0,r-5)*3,skills:{SC_FATALMENACE:30+Math.max(0,r-5)*2}};
 case 13107:return {hit:Math.floor(agi/10),aspdRate:Math.floor(agi/14)};
 case 13332:return {rangedDamage:seven?10:0};
 case 13421:return {proc:id};
 case 15048:return {mdef:20,flee:r>=6?5:0,rangedResistance:r>=6?15:0,maxHp:nine?1000:0};
 case 15046:return {mdef:5,maxHpRate:nine?25:0};
 case 15089:return {aspdRate:seven?5:3,delay:seven?5:3,cast:seven?5:3};
 case 15378:return {baseAtk:100,def:nine?150:seven?100:0};
 case 15379:return {baseAtk:seven?150:100,criticalDamage:nine?10:0};
 case 15380:return {matk:nine?175:seven?150:100};
 case 18145:return nine?{skills:{AC_DOUBLE:50}}:{};
 case 18752:return {book:r};
 case 20935:return {hit:nine?20:seven?15:10,delay:eleven?3:0};
 case 20936:return {critical:seven?10:5,criticalDamage:nine?5:0,atkRate:eleven?3:0};
 case 22199:return {atkRate:2,baseAtk:nine?40:seven?25:0};
 case 13146:case 28240:case 28241:case 28242:case 28243:{
   const dex=id===28241||id===28243;
   const high=id===13146||id===28240;
   return {dex:dex?2:0,atkRate:dex?2:0,aspdRate:high?(seven?15:10):id===28243&&seven?5:0,
     criticalDamage:id===28240&&nine?15:0,rangedDamage:5*Math.floor(r/2)+(id===28243?0:r>=(id===28242?9:12)?5:0)};
 }
 case 28721:return {rangedDamage:nine?5:seven?2:0};
 case 810000:case 820000:case 830001:return {aspdRate:3*Math.floor(r/3),baseAtk:6*Math.floor(r/3)};
 default:return {};
 }
}
