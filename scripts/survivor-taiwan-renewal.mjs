// Taiwan Renewal reference: docs/TAIWAN_RENEWAL_DAMAGE.md.
// Pure reference lanes; no Coffee state. Inputs are explicit combat components.
// Unsupported special skills must not silently enter the ordinary lanes.
// Snap binary floating-point noise at integer boundaries only.
const snap=v=>Math.abs(v-Math.round(v))<1e-9?Math.round(v):v;
const floor=v=>Math.floor(snap(v));
export function twRate(value,rate){return rate<1?Math.ceil(snap(value*rate)):floor(value*rate);}
// TWRO pp. 32–34: race and class penetration add, capped at 100%.
export function twEffectiveHardDefense(hard,...rates){
 if(!Number.isFinite(hard)||hard<0||!rates.every(Number.isFinite))return null;
 return hard*(1-Math.max(0,Math.min(100,rates.reduce((sum,v)=>sum+v,0)))/100);
}
// TWRO p. 33 uses 83 hard DEF after 60% penetration of 206 DEF.
export function twEffectiveHardPhysicalDefense(hard,rate){
 const remaining=twEffectiveHardDefense(hard,rate);
 return remaining===null?null:Math.ceil(snap(remaining));
}
export function twSize(value,rate){return floor(value*rate);}
export function twStatusMatk(level,{int,dex,luk}){return floor(level/4)+floor(int*1.5)+floor(dex/5)+floor(luk/3);}
export function twWeaponAtk({base,primary,level,refineAtk=0,overrefineAtk=0,extra=0,size=1,arrowAtk=0,roll=0,maximize=false,critical=false,bow=false}){
 if(![base,primary,level,refineAtk,overrefineAtk,extra,size,arrowAtk,roll].every(Number.isFinite)||roll<0||roll>1||level<1)return null;
 const lo=floor(base*(1+primary/200-level*.05)),hi=floor(base*(1+primary/200+level*.05));
 const rolled=critical||maximize?hi:lo+Math.min(hi-lo,floor(roll*(hi-lo+1)));
 return {lo,hi,rolled,damage:twSize(rolled+refineAtk+(bow||level===5?0:overrefineAtk)+extra,size)+arrowAtk};
}
// Landgris ROCalculator 9af74e73, index.html 9785-9802, HITAtkDP.
// Only the non-critical physical branch uses it. HT_BLASTMIN is the
// calculator spelling and HT_BLASTMINE is the Renewal database spelling.
const noHitDamage = new Set([
 "HT_LANDMINE","HT_BLASTMIN","HT_BLASTMINE","HT_CLAYMORETRAP","HT_BLITZBEAT",
 "RK_DRAGONBREATH","SR_TIGERCANNON","SR_TIGERCANNON(ex)","IQ_THIRD_FLAME_BOMB",
 "DK_DRAGONIC_BREATH","DK_DRAGONIC_BREATH(ex)"
]);
export function twHitDamageRate(percent,physical,critical,key){
 return physical&&!critical&&!noHitDamage.has(key)?(percent??0):0;
}
function twHitBase(base,crit,hitDamage){
 return !crit&&hitDamage?twRate(base,1+hitDamage/100):base;
}
export function twPhysical({debuffRate=1,hitDamage=0,piercing=false,weaponExtraRate=0,patk=0,crate=0,statusAtk,weaponAtk,equipAtk=0,masteryAtk=0,strongAtk=0,hand="right",statusElement=1,element=1,race=0,size=0,targetElement=0,enemyClass=0,atkRate=0,rearSkillRate=1,resistSize=0,resistClass=0,resistAttackElement=0,resistTargetElement=0,resistRace=0,resistRange=0,resistCritical=0,ammoAtk=0,rangeRate=0,criticalRate=0,critical=false,skillRatio=1,hardDef=0,softDef=0,ignoreHardDefRate=0,skillEquipRate=0,skillBuffRate=0,handMastery=1,constant=0,ignoreDefense=false}){
 const values=[debuffRate,hitDamage,weaponExtraRate,patk,crate,statusAtk,weaponAtk,equipAtk,masteryAtk,strongAtk,statusElement,element,race,size,targetElement,enemyClass,atkRate,rearSkillRate,resistSize,resistClass,resistAttackElement,resistTargetElement,resistRace,resistRange,resistCritical,ammoAtk,rangeRate,criticalRate,skillRatio,hardDef,softDef,ignoreHardDefRate,skillEquipRate,skillBuffRate,handMastery,constant];
 if(!values.every(Number.isFinite)||!["right","left"].includes(hand)||element<0||statusElement<0||hardDef<0)return null;
 const crit=critical&&hand==="right";
 const front=twRate(statusAtk*(hand==="right"?2:1),statusElement)+masteryAtk+strongAtk;
 const base=twRate(weaponAtk,1+weaponExtraRate)+equipAtk;
 const cardRate=(1+race/100)*(1+size/100)*rearSkillRate*(1+targetElement/100)*(1+enemyClass/100);
 // TWRO PDF p.2–3: rear-only resistance precedes ammo and elemental affinity.
 const rearResist=debuffRate*(1-resistSize/100)*(1-resistClass/100)*(1-resistAttackElement/100)*(1-resistTargetElement/100);
 const rear=twRate(twRate(twRate(base,cardRate)+floor(base*atkRate/100),rearResist)+ammoAtk,element*(hand==="left"?.75:1));
 const total=twRate(twHitBase(front+rear,crit,hitDamage),(1+rangeRate/100)*(1+(crit?criticalRate:0)/100)*(1-resistRace/100)*(1-resistRange/100)*(1-(crit?resistCritical:0)/100));
 const beforeDefense=floor(floor(total*(100+patk)/100)*skillRatio);
 const effectiveHard=twEffectiveHardPhysicalDefense(hardDef,ignoreHardDefRate);
 const afterDefense=piercing?beforeDefense+floor(effectiveHard/2):ignoreDefense?beforeDefense:floor(beforeDefense*(4000+effectiveHard)/(4000+10*effectiveHard))-softDef;
 const afterSkill=twRate(twRate(afterDefense,1+skillEquipRate/100),1+skillBuffRate/100)+constant;
 return {front,rear,total,beforeDefense,afterDefense,damage:Math.max(0,floor(afterSkill*handMastery*(crit?1.4+crate/100:1)))};
}
// Pandas battle.cpp: damage_parts, weapon_attack, attack_left_right_hands.
 // Ordinary player weapon lane, no extra left-hand 75% coefficient.
 // With shipped left_cardfix_to_right: yes, ordinary affinity rates merge into the right hand.
// TWRO case 4: staged rear attack and independent percentage-ATK branch.
// weaponAtk already includes size/refine; weaponExtraRate is the effective
// additional weapon property (e.g. EDP 25% or Magnum Break 20%).
export function twBasicHand({skillRatio=1,debuffRate=1,hitDamage=0,piercing=false,patk=0,crate=0,statusAtk,weaponAtk,equipAtk=0,masteryAtk=0,strongAtk=0,hand="right",statusElement=1,element=1,race=0,size=0,targetElement=0,enemyClass=0,atkRate=0,rangeRate=0,criticalRate=0,critical=false,hardDef=0,softDef=0,ignoreHardDefRate=0,ignoreDefense=false,weaponExtraRate=0,rearSkillRate=1,handMastery=1}){
 const values=[skillRatio,debuffRate,hitDamage,patk,crate,statusAtk,weaponAtk,equipAtk,masteryAtk,strongAtk,statusElement,element,race,size,targetElement,enemyClass,atkRate,rangeRate,criticalRate,hardDef,softDef,ignoreHardDefRate,weaponExtraRate,rearSkillRate,handMastery];
 if(!values.every(Number.isFinite)||!["right","left"].includes(hand)||element<0||statusElement<0||hardDef<0)return null;
 const crit=critical&&hand==="right",left=hand==="left"?.75:1;
 const base=twRate(weaponAtk,1+weaponExtraRate)+equipAtk;
 let rear=base;
 for(const rate of [1+race/100,1+size/100,rearSkillRate,1+targetElement/100,1+enemyClass/100,debuffRate,element])rear=twRate(rear,rate);
 // Case 4 truncates the left rear correction even though ordinary reductions use twRate.
 rear=floor(rear*left);
 const percent=floor(base*atkRate/100*element*left);
 const front=twRate(statusAtk*(hand==="right"?2:1),statusElement)+masteryAtk+strongAtk+percent;
 const total=floor(floor(twRate(twHitBase(front+rear,crit,hitDamage),1+rangeRate/100)*(100+patk)/100)*skillRatio);
 const effectiveHard=twEffectiveHardPhysicalDefense(hardDef,ignoreHardDefRate);
 const afterDefense=piercing?total+floor(effectiveHard/2):ignoreDefense?total:floor(total*(4000+effectiveHard)/(4000+10*effectiveHard))-softDef;
 const afterCritical=crit?twRate(twRate(afterDefense,1+criticalRate/100),1.4+crate/100):afterDefense;
 return {base,front,rear,total,afterDefense,damage:Math.max(0,floor(afterCritical*handMastery))};
}
export function pandasBasicHand({statusAtk,weaponAtk,equipAtk=0,masteryAtk=0,hand="right",statusElement=1,element=1,race=0,size=0,targetElement=0,enemyClass=0,atkRate=0,rangeRate=0,criticalRate=0,critical=false,hardDef=0,softDef=0,ignoreDefense=false}){
 const values=[statusAtk,weaponAtk,equipAtk,masteryAtk,statusElement,element,race,size,targetElement,enemyClass,atkRate,rangeRate,criticalRate,hardDef,softDef];
 if(!values.every(Number.isFinite)||!["right","left"].includes(hand)||element<0||statusElement<0||hardDef<0)return null;
 const front=twRate(statusAtk,statusElement)*(hand==="right"?2:1);
 const w=twRate(weaponAtk,element),e=twRate(equipAtk,element);
 const percent=Math.trunc((w+e)*atkRate/100);
 // battle_calc_cardfix: merged melee branch uses element, race, size, class.
 const cardfix=[targetElement,race,size,enemyClass].reduce((fix,rate)=>Math.trunc(fix*(100+rate)/100),1000);
 const applyCardfix=damage=>damage-Math.trunc(damage*(1000-Math.max(0,cardfix))/1000);
 const rear=applyCardfix(w)+applyCardfix(e);
 let total=front+rear+percent+masteryAtk;
 if(critical)total+=Math.trunc(total*criticalRate/100);
 total+=Math.trunc(total*rangeRate/100);
 const afterDefense=ignoreDefense?total:Math.trunc(total*(4000+hardDef)/(4000+10*hardDef))-softDef;
 const damage=total>0?Math.max(1,afterDefense):0;
 return {front,rear,total,afterDefense,damage:critical?floor(damage*1.4):damage};
}
export function twMagic({resist,constant=0,debuffRate=1,smatk=0,statusMatk,weaponMatk,otherMatk=0,amplificationLevel=0,matkRate=0,raceRate=0,sizeRate=0,classRate=0,targetElementRate=0,attackElementRate=0,resistElement=0,resistRace=0,resistClass=0,resistSize=0,skillRatio=1,hardMdef=0,softMdef=0,ignoreHardMdefRate=0,element=1,skillBonus=0,split=1,hits=1}){
 const values=[constant,debuffRate,smatk,statusMatk,weaponMatk,otherMatk,amplificationLevel,matkRate,raceRate,sizeRate,classRate,targetElementRate,attackElementRate,resistElement,resistRace,resistClass,resistSize,skillRatio,hardMdef,softMdef,ignoreHardMdefRate,element,skillBonus,split,hits];
 if(!values.every(Number.isFinite)||hardMdef<0||element<0||!Number.isInteger(split)||split<1||!Number.isInteger(hits)||hits<1)return null;
 const base=floor((statusMatk+weaponMatk)*(1+.05*amplificationLevel))+otherMatk;
 // TWRO PDF pp. 11–12, 25–26: case 10 rounds each resistance stage upward.
 let effective=base;
 for(const rate of [1+matkRate/100,1+sizeRate/100,1+targetElementRate/100,1+attackElementRate/100,1+raceRate/100,1+classRate/100,1-resistSize/100,1-resistElement/100,1-resistRace/100,1-resistClass/100])effective=twRate(effective,rate);
 const effectiveHard=twEffectiveHardDefense(hardMdef,ignoreHardMdefRate);
 if(smatk)effective+=floor(effective*smatk/100);
 // Landgris ELEDDI (Comet) is applied after S.MATK, before the skill ratio.
 effective=twRate(effective,debuffRate);
 const scaled=floor(effective*skillRatio);
 const defended=floor(scaled*(1000+effectiveHard)/(1000+10*effectiveHard)-softMdef);
 const afterDefense=resist?resist(defended):defended;
 const single=Math.max(0,floor((floor(afterDefense*(1+skillBonus/100))+constant)*element/split)*split);
 return {base,effective,afterDefense,single,damage:single*hits};
}

// Screenshot TF1/TF2 table. User confirmed Lv5 has no overrefine; +16
// promotion ambiguity rather than substituting a different server's rules.
// Use the same resolved weapon as the sheet and normal attacks, including +16..20.
export function twWeaponMatk({base,level,maximize=false,refineMatk=0,overrefine=0,roll=0,overroll=0}){
 if(![base,level,refineMatk,overrefine,roll,overroll].every(Number.isFinite)||base<0||!Number.isInteger(level)||level<1||level>5||refineMatk<0||overrefine<0||roll<0||roll>=1||overroll<0||overroll>=1)return null;
 const amount=base+refineMatk;
 const lo=floor(amount*(10-level)/10),hi=floor(amount*(10+level)/10);
 const overmax=level===5?0:overrefine;
 // Screenshot gives a single 1..TF2*overcount random interval.
 const over=overmax?1+floor(overroll*overmax):0;
 return {lo,hi,overmax,over,damage:(maximize?hi:lo+floor(roll*(hi-lo+1)))+over};
}

// TWRO PDF pp. 2–4, 17. Monster front ATK is level + STR, not player status ATK ×2.
// Inputs are the already rolled/scaled components; no assumption about critical's
// base multiplier or power-up is made here. Normal split follows the detailed
// physical formula; the monster-critical exceptions are explicit on p.3.
export function twMonsterPhysicalResistance({frontAtk,rearAtk,resistRace=0,resistSize=0,resistClass=0,resistAttackElement=0,resistTargetElement=0,resistRange=0,resistCritical=0,ranged=false,critical=false,frontElement=1,rearElement=1}){
 const values=[frontAtk,rearAtk,resistRace,resistSize,resistClass,resistAttackElement,resistTargetElement,resistRange,resistCritical,frontElement,rearElement];
 if(!values.every(Number.isFinite)||frontAtk<0||rearAtk<0||frontElement<0||rearElement<0)return null;
 const reduction=p=>Math.max(0,1-p/100);
 let front=twRate(frontAtk,frontElement),rear=rearAtk;
 if(critical)front=twRate(front,reduction(resistRace));
 else rear=twRate(rear,reduction(resistSize)*reduction(resistClass)*reduction(resistAttackElement)*reduction(resistTargetElement));
 rear=twRate(rear,rearElement);
 const total=twRate(front+rear,(critical?reduction(resistCritical):reduction(resistRace))*(ranged?reduction(resistRange):1));
 return {front,rear,total};
}

// TW case 4. Each hand rolls independently. Only the rear card branch
// receives EDP's multiplier, never status ATK or the parallel ATK% term.
export function twEdpModifiers(rank,source,fire,poisonRate,fireRate){
 const active=rank>0&&!["ro_tf_sprinklesand","sand_attack","ro_as_splasher","ro_asc_meteorassault","grimtooth","venom_knife"].includes(source);
 return {multiplier:active?(250+30*rank)/100:1,
   weaponExtraRate:fire?.2*fireRate:active?.25*poisonRate:0};
}
