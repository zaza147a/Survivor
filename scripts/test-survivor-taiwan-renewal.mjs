import {renewalEquippedWeaponStats,dummySkillResistance,renewalCollectDefensePenetration,renewalTargetDefensePenetration,renewalTargetIgnoresPhysicalDefense,renewalDefenseDamage} from "./survivor-renewal-stats.mjs";
import assert from "node:assert/strict";
import {twEdpModifiers,twRate,twSize,twStatusMatk,twWeaponAtk,twWeaponMatk,twPhysical,twMagic,pandasBasicHand,twBasicHand,twMonsterPhysicalResistance,twEffectiveHardDefense} from "./survivor-taiwan-renewal.mjs";
// Renewal RES applies to normal hits (including criticals) and non-exempt skills.
for(const formula of [twPhysical,twBasicHand]){
 const input={statusAtk:0,weaponAtk:1000};
 assert.equal(formula(input).damage,1000);
 assert.equal(formula({...input,hardDef:400}).damage,550);
}
assert.equal(dummySkillResistance(1000,400,"SM_BASH"),600);
assert.equal(dummySkillResistance(1000,400,"RK_DRAGONBREATH"),1000);
for(const key of [null,"RK_DRAGONBREATH"])assert.equal(dummySkillResistance(1000,400,key,true),600);
for(const key of ["RK_DRAGONBREATH_WATER","NC_ARMSCANNON","GN_CARTCANNON","MO_EXTREMITYFIST","MO_EXTREMITYFIST(over5)"])assert.equal(dummySkillResistance(1000,400,key),1000,key);
for(const key of ["MT_ENERGY_CANNONADE","DK_DRAGONIC_BREATH","KO_BAKURETSU","MT_SPARK_BLASTER"])assert.equal(dummySkillResistance(1000,400,key),600,key);
assert.equal(dummySkillResistance(551,400,"SM_BASH"),330);
const resist=value=>dummySkillResistance(value,400,"MG_FIREBOLT");
assert.equal(twMagic({statusMatk:1000,weaponMatk:0,resist}).damage,600);
assert.equal(twMagic({statusMatk:1002,weaponMatk:0,resist,hardMdef:100}).damage,330);
// User reference screenshot numerical examples.
assert.equal(twRate(999,1.25),1248);
assert.equal(twRate(999,.6),600);
assert.equal(twSize(999,.5),499);
assert.equal(twRate(999,1.4),1398);
const weapon=twWeaponAtk({base:200,primary:100,level:4});
assert.deepEqual([weapon.lo,weapon.hi],[260,340]);
assert.equal(twWeaponAtk({base:200,primary:100,level:4,maximize:true}).damage,340);
assert.equal(twStatusMatk(99,{int:99,dex:40,luk:30}),190);
const base={statusAtk:50,weaponAtk:200,equipAtk:50};
assert.equal(twPhysical(base).damage,350);
assert.equal(twPhysical({...base,race:20}).damage,400);
assert.equal(twPhysical({...base,hand:"left"}).damage,238);
assert.equal(twPhysical({...base,hand:"left",critical:true}).damage,238);
assert.equal(twPhysical({...base,critical:true}).damage,490);
assert.equal(twPhysical({...base,hardDef:400,softDef:20}).damage,172);
const magic=twMagic({statusMatk:100,weaponMatk:100,otherMatk:50,amplificationLevel:10,skillRatio:2,hits:3});
assert.equal(magic.effective,350);
assert.equal(magic.damage,2100);
assert.equal(twMagic({statusMatk:100,weaponMatk:101,split:3,hits:2}).damage,402);
const gradeWeapon={Type:"Weapon",SubType:"Dagger",Attack:150,MagicAttack:200,WeaponLevel:5};
for(const [equipmentGrade,rate] of [["",80],["D",88],["C",104],["B",120],["A",160]]){
 for(let refine=0;refine<=20;refine++){
  const gear=renewalEquippedWeaponStats(gradeWeapon,{refine,equipmentGrade});
  const bonus=Math.floor(rate*refine/10);
  assert.deepEqual([gear.refineMatk,gear.refineAtk,gear.overrefine],[bonus,bonus,0]);
  const magic=twWeaponMatk({...gear,base:200,level:5});
  assert.deepEqual([magic.lo,magic.hi,magic.overmax],[Math.floor((200+bonus)/2),Math.floor((200+bonus)*1.5),0]);
 }
}
assert.equal(twWeaponAtk({base:200,primary:100,level:5,overrefineAtk:100,maximize:true}).damage,350);
assert.equal(twWeaponMatk({base:200,level:4,refineMatk:49,overrefine:42}).overmax,42);

// Fixed Pandas ordinary hand settlement, prior to separate mastery rates.
assert.equal(pandasBasicHand(base).damage,350);
assert.equal(pandasBasicHand({...base,hand:"left"}).damage,300);
assert.equal(pandasBasicHand({...base,hand:"left",critical:true}).damage,420);
assert.equal(pandasBasicHand({...base,critical:true}).damage,490);
assert.equal(pandasBasicHand({...base,hand:"left",hardDef:400,softDef:20}).damage,145);
assert.equal(pandasBasicHand({...base,hand:"left",critical:true,hardDef:400,softDef:20}).damage,203);
// 50 status + (200 + 50) × 0.5 rear + 25 ATK-rate contribution.
assert.equal(pandasBasicHand({...base,hand:"left",element:.5,atkRate:20}).damage,200);
assert.equal(pandasBasicHand({...base,hand:"left",hardDef:400,softDef:999}).damage,1);

// TWRO PDF pp. 17–24. Replay the published staged attacker values and
// then settle with the shared physical defense and post-defense formula.
// These fixtures deliberately leave the live skill dispatch out of scope.
const stagedRear=(atk,...multipliers)=>multipliers.reduce(twRate,atk);
const standardDefense={hardDef:120,softDef:75};
const cannonDefense={softDef:195}; // Hard 120 + soft 75 are flat subtraction in these examples.

// 1. Arm Cannon: ammo and mastery are added before the skill factor;
// equipment skill damage and ranged damage both occur after flat defense.
const armCannonRear=stagedRear(886,1.25,1.04)+Math.floor(886*.09);
const armCannon=twPhysical({weaponAtk:armCannonRear,statusAtk:222,masteryAtk:99,ammoAtk:250,
 skillRatio:29.89,...cannonDefense,skillEquipRate:50,skillBuffRate:45});
assert.equal(armCannon.beforeDefense,60467,"PDF case 1 before defense");
assert.equal(armCannon.damage,131091,"PDF case 1 measured damage");

// 2. Axe Boomerang: the published 1137% factor uses the staged 1515 ATK.
const boomerangRear=stagedRear(481,1.1,1.06)+Math.floor(481*.09);
const boomerang=twPhysical({weaponAtk:boomerangRear,statusAtk:243,masteryAtk:104,
 rangeRate:27,skillRatio:11.37,...standardDefense,skillEquipRate:130});
assert.equal(boomerang.total,1515,"PDF case 2 total ATK");
assert.equal(boomerang.damage,31215,"PDF case 2 measured damage");

// 3. Critical normal attack: the article puts an additional ×2 before
// defense and the innate critical factor after defense.
const criticalRear=stagedRear(938,1.03,1.3,1.14)+Math.floor(938*.11);
const critical=twPhysical({weaponAtk:criticalRear,statusAtk:230,masteryAtk:103,
 critical:true,criticalRate:74,skillRatio:2,...standardDefense});
assert.equal(critical.beforeDefense,7294,"PDF case 3 before defense");
assert.equal(critical.damage,7985,"PDF case 3 measured damage");

// TWRO 2020 case 4: screenshots give post-size weapon ATK 146/132/108.
// Ice Pick's +60 and zero DEF are already resolved inputs here.
const case4={statusAtk:225,equipAtk:259,size:15,enemyClass:3,atkRate:11,element:1.5,weaponExtraRate:.25,rearSkillRate:4,ignoreDefense:true};
assert.equal(twBasicHand({...case4,weaponAtk:146,critical:true,criticalRate:76}).damage,9003);
assert.equal(twBasicHand({...case4,weaponAtk:132,hand:"left",critical:true,criticalRate:76,handMastery:.8}).damage,2026);
assert.equal(twBasicHand({...case4,weaponAtk:108,hand:"left",handMastery:.8}).damage,1897);
assert.equal(twBasicHand({...case4,weaponAtk:146,critical:true,criticalRate:76,weaponExtraRate:.2}).damage,8877);

// 5. Power Swing (揮斧重擊): mastery and equipment skill damage apply at different stages.
const powerSwingRear=stagedRear(1030,1.03,1.3,1.11)+Math.floor(1030*.09);
const powerSwing=twPhysical({weaponAtk:powerSwingRear,statusAtk:259,masteryAtk:103,
 skillRatio:18.67,...standardDefense,skillEquipRate:290});
assert.equal(powerSwing.total,2242,"PDF case 5 total ATK");
assert.equal(powerSwing.damage,129047,"PDF case 5 measured damage");

// 6. Cart Cannon weapon rolls: screenshots only show an observed subset
// of the author’s calculated interval.
const cannonRoll=atk=>twPhysical({weaponAtk:stagedRear(atk,1.43,1.55)+Math.floor(atk*.3),
 statusAtk:404,masteryAtk:80,ammoAtk:250,skillRatio:12.1875,...cannonDefense,
 skillEquipRate:130,skillBuffRate:76}).damage;
const cannonMin=cannonRoll(1473),cannonMax=cannonRoll(1795);
assert.deepEqual([cannonMin,cannonMax],[238138,278097],"PDF case 6 calculated interval");
assert.ok(cannonMin<=246271&&261460<=cannonMax,"PDF case 6 observed interval");

// 7–8. Sharp Shooting: original bow/arrow ATK and ranged rate in case 7,
// versus fully blocked rear ATK and 50% hard DEF penetration in case 8.
const sharpRatio=13.11;
const sharp=twPhysical({weaponAtk:twRate(160,1.74)+35,ammoAtk:45,statusAtk:175,
 rangeRate:50,skillRatio:sharpRatio,critical:true,...standardDefense});
assert.equal(sharp.beforeDefense,13922,"PDF case 7 before defense");
assert.equal(sharp.damage,15337,"PDF case 7 measured damage");
const resistedSharp=twPhysical({statusAtk:0,masteryAtk:stagedRear(181*2,1.93,.9),weaponAtk:300,resistSize:100,
 critical:true,skillRatio:sharpRatio,hardDef:440,softDef:154,
 ignoreHardDefRate:50});
assert.equal(resistedSharp.rear,0,"PDF case 8 rear ATK blocked");
assert.equal(resistedSharp.damage,7641,"PDF case 8 measured damage");

// TWRO PDF pp. 25–26, cases 9/10: retain measured amplification placement
// pending reconciliation with the conflicting general formula on p. 11.
const case9={statusMatk:277,weaponMatk:224,otherMatk:307,amplificationLevel:10,matkRate:32,targetElementRate:20,hardMdef:120,softMdef:37,skillBonus:45};
assert.equal(twMagic(case9).damage,1181);
assert.equal(twMagic({...case9,resistSize:65,resistElement:80,resistRace:10,hardMdef:7,softMdef:42}).damage,84);
assert.equal(twMagic({statusMatk:100,weaponMatk:100,sizeRate:20}).damage,240);
assert.equal(twMagic({statusMatk:100,weaponMatk:100,sizeRate:20,resistSize:100}).damage,0);

// TWRO PDF pp. 2–3: rear and whole-attack resistance groups must not
// reduce the same front/status ATK twice; cannon ammo is added after rear resistance.
const physicalGroups={statusAtk:50,weaponAtk:200,equipAtk:50};
assert.equal(twPhysical({...physicalGroups,resistSize:40}).damage,250);
assert.equal(twPhysical({...physicalGroups,resistClass:40}).damage,250);
assert.equal(twPhysical({...physicalGroups,resistAttackElement:40}).damage,250);
assert.equal(twPhysical({...physicalGroups,resistTargetElement:40}).damage,250);
assert.equal(twPhysical({...physicalGroups,resistRace:40}).damage,210);
assert.equal(twPhysical({...physicalGroups,resistRange:40}).damage,210);
assert.equal(twPhysical({...physicalGroups,resistSize:40,resistRace:40}).damage,150);
assert.equal(twPhysical({...physicalGroups,resistSize:40,ammoAtk:100}).damage,350);
assert.equal(twPhysical({...physicalGroups,resistSize:40,atkRate:20,race:20}).damage,310);
assert.equal(twPhysical({...physicalGroups,resistCritical:40}).damage,350);
assert.equal(twPhysical({...physicalGroups,critical:true,resistCritical:40}).damage,294);
assert.equal(twPhysical({...physicalGroups,rearSkillRate:4}).damage,1100);

// Monster-only resistance: the critical exception is not the player crit lane.
const monsterParts={frontAtk:100,rearAtk:200};
assert.equal(twMonsterPhysicalResistance(monsterParts).total,300);
assert.equal(twMonsterPhysicalResistance({...monsterParts,resistSize:50,resistClass:20}).total,180);
assert.equal(twMonsterPhysicalResistance({...monsterParts,resistRace:50}).total,150);
assert.equal(twMonsterPhysicalResistance({...monsterParts,critical:true,resistRace:105,resistSize:50,resistClass:50,resistAttackElement:50}).total,200);
assert.equal(twMonsterPhysicalResistance({...monsterParts,critical:true,resistRace:105,resistCritical:20,ranged:true,resistRange:50}).total,80);
assert.equal(twMonsterPhysicalResistance({...monsterParts,critical:true,resistRace:105,resistCritical:20,resistRange:50}).total,160);
assert.equal(twMonsterPhysicalResistance({...monsterParts,critical:true,resistRace:105,frontElement:.7,rearElement:.7}).total,140);
assert.equal(twMonsterPhysicalResistance({frontAtk:0,rearAtk:8777,critical:true,rearElement:.7}).total,6144);

// PDF pp. 32–34: additive penetration, capped; soft defense remains.
assert.ok(Math.abs(twEffectiveHardDefense(206,30,30)-82.4)<1e-9);
assert.equal(twEffectiveHardDefense(206,30,30,50),0);
assert.equal(twEffectiveHardDefense(237,50),118.5);
assert.equal(twEffectiveHardDefense(206,-10),206);
assert.equal(twPhysical({statusAtk:50,weaponAtk:200,equipAtk:50,hardDef:400,softDef:20,ignoreHardDefRate:100}).damage,330);
assert.equal(twPhysical({statusAtk:50,weaponAtk:200,equipAtk:50,hardDef:400,softDef:20,ignoreDefense:true}).damage,350);
assert.equal(twBasicHand({statusAtk:50,weaponAtk:200,equipAtk:50,hardDef:400,softDef:20,ignoreHardDefRate:100}).damage,330);
assert.equal(twMagic({statusMatk:100,weaponMatk:100,hardMdef:100,softMdef:20,ignoreHardMdefRate:100}).damage,180);
assert.equal(twMagic({statusMatk:100,weaponMatk:100,hardMdef:100,softMdef:20,ignoreHardMdefRate:50}).damage,120);

// Defense script syntax and scope are tested together with the fallback lane.
{
 const hunter={Type:"Weapon",Script:"bonus bIgnoreDefRace,RC_Brute; bonus bIgnoreDefRace,RC_Player_Doram;"};
 const card={Type:"Card",Script:"bonus2 bIgnoreDefRaceRate,RC_Brute,60; bonus2 bIgnoreDefClassRate,Class_Normal,50; bonus2 bIgnoreMdefClassRate,Class_Normal,100; bonus2 bIgnoreMdefRaceRate,RC_All,10;"};
 const conditional={Type:"Armor",Script:"if (getrefine() > 5) { bonus2 bIgnoreDefRaceRate,RC_All,100; }"};
 const rates=renewalCollectDefensePenetration([hunter,card,conditional]);
 const brute={Race:"Brute",Class:"Normal"}, boss={Race:"Plant",Class:"Boss"};
 assert.equal(renewalTargetDefensePenetration(rates,brute,"weapon"),110);
 assert.equal(renewalTargetDefensePenetration(rates,boss,"weapon"),0);
 assert.equal(renewalTargetDefensePenetration(rates,brute,"magic"),110);
 assert.equal(renewalTargetDefensePenetration(rates,boss,"magic"),10);
 assert.equal(renewalTargetIgnoresPhysicalDefense(rates,brute),true);
 assert.equal(renewalTargetIgnoresPhysicalDefense(rates,boss),false);
 assert.equal(renewalTargetIgnoresPhysicalDefense(rates,{Race:"Doram",Class:"Normal"}),false);
 const defender={hardDef:206,softDef:76,hardMdef:50,softMdef:20};
 assert.equal(renewalDefenseDamage(1672,defender,"weapon",{penetration:60}),1337);
 assert.equal(renewalDefenseDamage(1894,defender,"weapon",{penetration:110}),1818);
 assert.equal(renewalDefenseDamage(500,defender,"magic",{penetration:110}),480);
 assert.equal(renewalDefenseDamage(500,defender,"magic",{ignoreDefense:true}),500);
}

console.log("Taiwan Renewal formula reference fixtures passed");
for(let rank=1;rank<=5;rank++){
 const {multiplier,weaponExtraRate}=twEdpModifiers(rank,"dagger",false,1,1);
 assert.equal(multiplier,(250+30*rank)/100);
 assert.equal(weaponExtraRate,.25);
 const input={statusAtk:100,masteryAtk:50,weaponAtk:80,equipAtk:100,rearSkillRate:multiplier,weaponExtraRate};
 for(const calc of [twBasicHand,twPhysical]){
  const got=calc(input);
  assert.equal(got.front,250);
  assert.equal(got.rear,200*multiplier);
 }
 for(const id of ["sand_attack","ro_as_splasher","ro_asc_meteorassault","grimtooth","venom_knife"])
  assert.deepEqual(twEdpModifiers(rank,id,false,1,1),{multiplier:1,weaponExtraRate:0});
}
assert.equal(twEdpModifiers(5,"dagger",false,0,1).weaponExtraRate,0);
assert.equal(twEdpModifiers(5,"dagger",true,1,1).weaponExtraRate,.2);

// Landgris compute-atk / compute-matk. Lv265, medium neutral, zero defenses,
// +20 A dagger, +20 A crown, +13 cloak and charm. No target debuffs.
const abcReference=[
  ["ABC_FROM_THE_ABYSS", 9155.75, 78, 95, 5, 10135610, 15283310],
  ["ABC_ABYSS_SQUARE", 15383.25, 78, 95, 10, 34061410, 51360600],
  ["ABC_ABYSS_FLAME", 8758.25, 78, 120, 5, 10939170, 16494980],
  ["WL_COMET", 15900, 78, 0, -10, 1805440, 2722390],
  ["WL_HELLINFERNO", 3180, 78, 0, 1, 361089, 544479],
  ["WL_HELLINFERNO", 4770, 8, 0, -3, 328509, 495459],
  ["SO_EARTHGRAVE", 5644.5, 8, 0, -3, 388701, 586242],
  ["SO_DIAMONDDUST", 5644.5, 8, 0, -5, 388700, 586240],
  ["WL_CHAINLIGHTNING", 2920, 8, 0, 1, 201100, 303300],
  ["WL_CHAINLIGHTNING", 2820, 8, 0, 1, 194213, 292913],
  ["WL_CHAINLIGHTNING", 2720, 8, 0, 1, 187326, 282526],
  ["WL_CHAINLIGHTNING", 2620, 8, 0, 1, 180439, 272139],
  ["MG_THUNDERSTORM", 100, 8, 0, 5, 34435, 51935],
  ["WZ_HEAVENDRIVE", 125, 8, 0, 5, 43040, 64915]
];
for(const [key,percent,attackElementRate,skillBonus,count,min,max] of abcReference){
 const result=[285,855].map(weaponMatk=>twMagic({
   statusMatk:337,weaponMatk,otherMatk:502,matkRate:47,smatk:135,raceRate:15,sizeRate:30,
   targetElementRate:10,attackElementRate,skillRatio:Math.floor(percent)/100,skillBonus,
   hits:Math.max(1,count),split:Math.max(1,-count)
 }).damage);
 assert.deepEqual(result,[min,max],key);
}
for(const [weaponAtk,critical,expected] of [[362,false,1395],[418,false,1501],[418,true,2131]]){
 assert.equal(twPhysical({statusAtk:206,weaponAtk,size:8,patk:74,crate:2,critical}).damage,expected);
}

// Landgris MagicAddicted (+50% ELEDDI), 400 RES/MRES and MDEF 100 with 15% penetration.
for(const [weaponMatk,expected,defended] of [[285,3040594,1069959],[855,4584992,1613420]]){
 const inputs={statusMatk:337,weaponMatk,otherMatk:502,matkRate:47,smatk:135,raceRate:15,sizeRate:30,targetElementRate:10,attackElementRate:78,skillRatio:91.55,skillBonus:95,debuffRate:1.5};
 assert.equal(twMagic(inputs).damage,expected);
 assert.equal(twMagic({...inputs,hardMdef:100,ignoreHardMdefRate:15,resist}).damage,defended);
}
for(const [weaponAtk,expected] of [[362,1734],[418,1893]]){
 assert.equal(twPhysical({statusAtk:206,weaponAtk,size:8,patk:74,debuffRate:1.5}).damage,expected);
}
