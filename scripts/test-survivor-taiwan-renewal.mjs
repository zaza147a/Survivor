import {renewalCollectDefensePenetration,renewalTargetDefensePenetration,renewalTargetIgnoresPhysicalDefense,renewalDefenseDamage} from "./survivor-renewal-stats.mjs";
import assert from "node:assert/strict";
import {twRate,twSize,twStatusMatk,twWeaponAtk,twWeaponMatk,twPhysical,twMagic,pandasBasicHand,twBasicHand,twMonsterPhysicalResistance,twEffectiveHardDefense} from "./survivor-taiwan-renewal.mjs";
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
assert.equal(twWeaponMatk({base:200,level:5,refine:10}).overmax,0);
assert.equal(twWeaponMatk({base:200,level:5,refine:10}).lo,150);
assert.equal(twWeaponAtk({base:200,primary:100,level:5,overrefineAtk:100,maximize:true}).damage,350);
assert.equal(twWeaponMatk({base:200,level:4,refine:7}).overmax,42);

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

// TWRO 2020 case 4: screenshots give post-size weapon ATK 146/132/108.
// Ice Pick's +60 and zero DEF are already resolved inputs here.
const case4={statusAtk:225,equipAtk:259,size:15,enemyClass:3,atkRate:11,element:1.5,weaponExtraRate:.25,rearSkillRate:4,ignoreDefense:true};
assert.equal(twBasicHand({...case4,weaponAtk:146,critical:true,criticalRate:76}).damage,9003);
assert.equal(twBasicHand({...case4,weaponAtk:132,hand:"left",critical:true,criticalRate:76,handMastery:.8}).damage,2026);
assert.equal(twBasicHand({...case4,weaponAtk:108,hand:"left",handMastery:.8}).damage,1897);
assert.equal(twBasicHand({...case4,weaponAtk:146,critical:true,criticalRate:76,weaponExtraRate:.2}).damage,8877);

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
