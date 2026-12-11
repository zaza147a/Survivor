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
