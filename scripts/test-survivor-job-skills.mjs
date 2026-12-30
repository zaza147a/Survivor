import {petResists} from "./survivor-pets.mjs";
import {upperRoutes as aspdRoutes} from "./survivor-ro-job-progress.mjs";
import {renewalRankedSkillHitChance,renewalVariableCastFactor,renewalTargetDefensePenetration,renewalTargetIgnoresPhysicalDefense} from "./survivor-renewal-stats.mjs";
import {renewalEffectiveMonsterStats,renewalCanonicalElement,renewalAffinityMultiplier,renewalApplyDefenseRates,renewalPlayerDerivedStats,renewalCollectCardFlatBonuses,renewalCollectEquipmentSkills,renewalPlayerStatusBlocks,survivorBladeStopEnemyLocked,renewalBaseStats as baseForCardTest} from './survivor-renewal-stats.mjs';
import './native-host.mjs';
import {availableJobs} from './survivor-ro-skill-tree.mjs';
import {inheritedSkills, learnJobSkill, plagiarismRank, selectPlagiarism} from './survivor-ro-job-progress.mjs';
import {renewalMonsterRecord,renewalAttributeRate,renewalBlacksmithModifiers,renewalWeaponAttackComponent,renewalResearchHitChance,renewalWeaponSizeRate,renewalWeaponCatalog,renewalRefineBonus,renewalQualityBase,renewalEquippedWeaponStats,renewalArmorRefineDefense,renewalRefineQuote,survivorSmithQuote,runSmithBatch,renewalRollAffixes,renewalAffixStats,renewalCardEffects} from './survivor-renewal-stats.mjs';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {test} from 'node:test';
import {runInNewContext} from 'node:vm';
import {
  J as Wt, c as za, d as It, g as we, bF as ao, f2 as VE, dz as survivorUpgradeRate,
} from '../client/build/soul_linker-JI7_ZzFw.js';

const read = name => JSON.parse(readFileSync(new URL(name, import.meta.url)));
const survivorSkillCatalog = read('./survivor-job-skills.json');
const survivorSkillTree = read('./survivor-ro-skill-tree.json');
const survivorWeaponAttackKeys = new Set(read("./survivor-renewal-skill-db.json").weaponAttackKeys);
const manifest = read('../client/assets/manifest.json');
const registry = {...we};
const playedSounds = [];
const scope = {
  survivorSkillEquipment:read("./survivor-skill-equipment.json"),
  Wt, za, It, we: registry, ao, VE, survivorSkillCatalog, survivorWeaponAttackKeys,
  survivorSkillTree, inheritedSkills, plagiarismRank, renewalCollectEquipmentSkills, zo: () => [],
  renewalEffectiveMonsterStats,renewalCanonicalElement,renewalMonsterRecord,renewalAttributeRate,renewalAffinityMultiplier,renewalPlayerStatusBlocks,survivorBladeStopEnemyLocked,renewalVariableCastFactor,
  renewalMonsterAttackRoll,
  survivorMonsterCatalog:read('./survivor-renewal-monsters.json').monsters,
  survivorMonsterMapping:read('./survivor-renewal-monster-map.json').mapping,
  survivorAttributeTable:read('./survivor-renewal-attributes.json').table,
  re: {icons: new Map(Object.entries(manifest.icons))},
  coffeePlayImpact() {},
  H: {play: sound => playedSounds.push(sound)},
  survivorCardRun: () => false,
  survivorBanned: (game, id) => game.blocked?.has(id) ?? false,
  coffeeBlocksUpgrade: (game, id) => game.upgradeBlocked?.has(id) ?? false,
  dt:64,
  ge: () => 0,
  xt: (key, x, y) => ({key, x, y}),
  survivorNativeFrostFx: (_game,x,y) => ({key:"frost",x,y}),
  eligibleSkillIds: (game, _registry, pool) => [...pool.map(skill => skill.id), ...game.loadout.learned],
};
const fieldSource=readFileSync(new URL("./survivor-upper.js",import.meta.url),"utf8");
runInNewContext(fieldSource.slice(fieldSource.indexOf("const survivorBottomCache="),fieldSource.indexOf("function upperVisualSeconds(")),scope);
const abilities = runInNewContext(
  ['survivor-weapon-rules.js', 'survivor-skill-hp.js', 'survivor-renewal-skills.js', 'survivor-skill-catalog.js'].map(file =>
    readFileSync(new URL(file, import.meta.url), 'utf8')).join('\n')
    + '\n({survivorUsesSupportChannel, survivorRegisterSourceSkills, survivorJobPool, survivorCatalogJobPool, survivorEligibleSkills, survivorRenewalAllowed, survivorRenewalDescription, survivorPreloadCombatEffects, survivorRenewalAttack, survivorSphereMine, survivorDoubleAttackProfile, survivorTripleAttackProfile,  survivorBladeStopActive, survivorBladeStopRelease, survivorBladeStopAllows, survivorBladeStopBlock, survivorBladeStopEnemyLocked, survivorSteelBodyActive, survivorSteelBodyDamage, survivorSteelBodyAllows, survivorKiExplosion, survivorDualHandDamage, survivorGrimtooth, survivorVenomSplasher, survivorEnvenomPoison, survivorPoisonReactBlock, survivorPoisonReactCounter, survivorPoisonReactBoost, survivorRaidMultiplier, survivorSuitonAt, survivorMirrorImageBlock, survivorChainActionProc, survivorGunBleeding, survivorBullseyeMultiplier, survivorGunslingerAttackBonus, survivorDesperadoChance, survivorDesperado, survivorSightCast, survivorSightActive, survivorSightBlasterCast, survivorQuagmireCast, survivorIceWallCast, survivorWaterBallCast, survivorEstimationCast, survivorMeteorStormAttack, survivorDisplaySplitHit, survivorAttackCard, survivorEquipPassive, survivorEquipLoadoutPassives, survivorConfiguredPassives, survivorConfiguredAttackRanks, survivorConfiguredSupportRanks, survivorCombatCopyRank, survivorRestoredLevelChoices, survivorExtraTargetCount, survivorMultiTargetSkill, survivorLevelCard, survivorAutomaticSupport, survivorEquipLoadoutSupports, survivorBaseSkillRank, survivorApplyNativeSkillRank, survivorSupportSelection, survivorRenewalTargets, survivorManualEstimation, survivorEstimationLearned, survivorRidingLearned, survivorManualRelocation, survivorRelocationLearned, survivorDamageIceWall, survivorTryIceWallMelee, survivorIceWallTargetAllowed, survivorHitIceWall, survivorHammerFallCast, survivorRenewalSupport, survivorMug, survivorRenewalStats, survivorRenewalPassive, survivorPotionPitcherHeal, survivorTunnelMovement, survivorCastMovementMultiplier, survivorTatamiGuard, survivorPneumaGuard, survivorAcolyteMonsterBonus, survivorBeastBaneBonus, survivorWeaponMasteryBonus, survivorBookAspdRate, survivorDragonAffinity, survivorKyrieAbsorb, survivorKyrieActive, survivorLexDamage, survivorEndowedWeaponElement, survivorRestoreWeaponEndow, survivorRestoreArmorEndow, survivorElementMagicBonus, survivorFieldAreaMultiplier, survivorSelectField, survivorRestoreField, survivorHindsightOptions, survivorHindsightRoll, survivorHindsightProc, survivorBlitzBeatProc, survivorEnemyElementTarget, survivorApplyEnemyElement, survivorEnemyElementOverride, survivorDispell, survivorSpellbreaker, survivorStoneCurse, survivorClearStone, survivorEnergyCoatMultiplier, survivorEndureHit, survivorMagicRodBlocks, survivorTryElderWillowBolt, survivorFaithResistance, survivorDefenderReduction, survivorMountedAspdRate, survivorAutoBerserkActive, survivorAutoGuardChance, survivorAutoGuardBlock, survivorHunterMineDamage, survivorTrySmokieHide, survivorManualTrapRemoval, survivorGrantSpirit, survivorSpiritActive, survivorBeastStrafing, survivorSpiritDamageMultiplier, survivorSpiritDelayMultiplier, survivorAdvancedAdrenalineReady, survivorEsRatio,  survivorEsSupport, survivorEsEffectActive, survivorEsDefense, survivorMildWindElement, survivorElementOptions, survivorSelectAttackElement, survivorRestoreAttackElements, survivorBasicElementOverride, survivorKickProc, survivorKickReady, survivorKickAttack, survivorTumbleBlock, survivorJumpKickRatio, survivorKihopMultiplier, survivorStarComfortStats, survivorWarmthAttack, survivorWarmthReady, survivorCelestialFamily, survivorCelestialAngerRate, survivorCelestialBlessRate, survivorFusionActive, survivorFusionWeaponHit, survivorFusionCost, survivorStarDevilRate, survivorSelfSongStats, survivorProvidenceResistance, survivorSongResistance, survivorSongHit, survivorTurnUndead, survivorTurnUndeadChance, survivorSignumDefense, survivorLexDivina, survivorEnemySilenced});',
  scope,
);
abilities.survivorRegisterSourceSkills();
const renewal = survivorSkillCatalog.renewal;

test('all Taiwan skill names exist and unavailable skills stay out of every normal roll', () => {
  assert.equal(Object.keys(survivorSkillCatalog.byJob).length, 25);
  assert.equal(Object.keys(renewal).length, 313);
  for (const [form, ids] of Object.entries(survivorSkillCatalog.byJob)) {
    const job = form;
    const gender = form === 'dancer' ? 'f' : 'm';
    const catalog = abilities.survivorCatalogJobPool(job, gender);
    const pool = abilities.survivorEligibleSkills({
      classDef: {id: job}, look: {look: {gender}},
      loadout: {learned: ['sword_dance', 'retreat', 'ro_sm_fatalblow']},
    });
    for (const id of ids) {
      assert.match(renewal[id]?.name ?? '', /[\u4e00-\u9fff]/u, id);
      assert.ok(catalog.includes(id), form + ' missing ' + id);
      assert.equal(pool.includes(id), abilities.survivorRenewalAllowed(id));
      assert.match(abilities.survivorRenewalDescription(id), /[\u4e00-\u9fff]/u);
    }
    for (const id of pool) assert.ok(abilities.survivorRenewalAllowed(id), id);
  }
  assert.ok(abilities.survivorCatalogJobPool('swordsman', 'm').includes('sword_dance'));
  assert.ok(!abilities.survivorJobPool('swordsman', 'm').includes('sword_dance'));
  assert.ok(!abilities.survivorJobPool('crusader', 'm').includes('ro_cr_reflectshield'));
  assert.equal(registry.bash.name, '狂擊');
});

test("every Renewal skill is reachable from a job tree and has its configured runtime route",()=>{
 const covered=new Set();
 const customRoutes={estimation:"ro_wz_estimation",relocate:"ro_mo_bodyrelocation"};
 for(const [job,entry] of Object.entries(survivorSkillTree.jobs)){
  const jobs=availableJobs(survivorSkillTree,job);
  const rows=new Map();
  for(const owner of jobs){
   for(const row of survivorSkillTree.jobs[owner].skills){
    if(!rows.has(row.key))rows.set(row.key,{...row,owner});
   }
  }
  for(const target of entry.skills){
   let character={job,jobLevel:50,level:99,jobProgress:Object.fromEntries(jobs.map(id=>[id,{level:50,skills:{}}]))};
   function learn(key,rank,path=new Set()){
    const row=rows.get(key);
    assert.ok(row&&!path.has(key),job+" "+key);
    const skills=character.jobProgress[row.owner].skills;
    if((skills[row.id]??0)>=rank)return;
    for(const [required,level] of Object.entries(row.requires))learn(required,level,new Set([...path,key]));
    if(row.automatic)return;
    character=learnJobSkill(survivorSkillTree,{...character,job:row.owner,
     roSkills:character.jobProgress[row.owner].skills},key,rank);
    assert.ok(character,job+" "+key+" Lv"+rank);
   }
   learn(target.key,target.max);
   const id=target.id,skill=renewal[id],def=registry[id];
   covered.add(id);
   assert.ok(def&&skill,job+" "+id);
   const saved=JSON.parse(JSON.stringify({...character,job,roSkills:character.jobProgress[job].skills}));
   const weapon=def.weapons?.[0]??"검",shield=!!def.needsShield;
   const rank=Math.min(target.max,skill.rank);
   assert.equal(inheritedSkills(saved,survivorSkillTree)[id],target.max,job+" "+id);
   if(abilities.survivorAttackCard(id)){
    assert.equal(abilities.survivorConfiguredAttackRanks(saved,weapon,shield)[id],rank,id);
    assert.equal(def.create().id,id);
   } else if(abilities.survivorAutomaticSupport(id)){
    assert.equal(abilities.survivorConfiguredSupportRanks(saved,weapon,shield)[id],rank,id);
    assert.equal(def.create().id,id);
   } else if(def.kind==="passive"){
    assert.equal(abilities.survivorConfiguredPassives(saved,weapon,shield)[id],rank,id);
    if(id!=="homunculus")assert.equal(typeof def.passive,"function",id);
    if(id==="peco")assert.equal(abilities.survivorRidingLearned(saved),true,job);
   } else if(def.kind==="utility"){
    assert.equal(def.create,undefined,id);
   } else {
    assert.equal(customRoutes[skill.kind],id,"unclassified combat route: "+id);
    if(skill.kind==="estimation")assert.equal(abilities.survivorEstimationLearned(saved),true,id);
    if(skill.kind==="relocate")assert.equal(abilities.survivorRelocationLearned(saved),true,id);
   }
  }
 }
 assert.deepEqual([...covered].sort(),Object.keys(renewal).sort());
});

test("formal combat preloads the equipped skill sheets and STR effects",async()=>{
 const calls=[];
 const re=scope.re;
 const prior={sheets:re.sheets,strs:re.strs,str:re.str,loadSheets:re.loadSheets};
 try{
  re.sheets=new Map([["fx_arrow",{}],["fx_freeze",{}],["fx_sight",{}]]);
  re.strs=new Map([["str_holyhit",{}],["str_invenom",{}],["str_firehit",{}],["str_thunderstorm",{}]]);
  re.str=id=>{calls.push(id);return null};
  re.loadSheets=ids=>{calls.push(...ids);return Promise.resolve()};
  await abilities.survivorPreloadCombatEffects({
   survivorAttackRanks:{double_strafe:5,thunderstorm:2},
   survivorSupportRanks:{sight:1,ro_wz_icewall:2,ro_as_poisonreact:4},
  });
  assert.deepEqual(calls.sort(),["fx_arrow","fx_freeze","fx_sight","str_firehit","str_holyhit","str_invenom","str_thunderstorm"]);
 }finally{Object.assign(re,prior)}
});

function cast(id, rank, {enemies, areaMult=1, target = enemies[0], atk = 100, matk = 100, learned = false, delays = [], effects = null, ext = {}, rankedSkillLands, player = {x: 0, y: 0}, walk} = {}) {
  const output = [];
  const game = {
    survivorRankedSkillLands: rankedSkillLands,
    fxRoom: () => effects !== null, addFx: fx => effects?.push(fx),
    time: 0, zeny: 1000, player, walk, stats: {atk, matk, ext, areaMult},
    hidePlayer(seconds) { this.hiddenUntil = this.time + seconds; },
    charExp: {level: 50}, skillLevel: () => learned ? 1 : 0,
    enemiesInRadius: (x, y, radius) => enemies.filter(enemy => Math.hypot(enemy.x - x, enemy.y - y) <= radius),
    schedule: (delay, callback) => { delays.push(delay); callback(); },
    damageEnemy: (enemy, damage, effect) => output.push({enemy, damage, effect}),
  };
  const weapon = {id, rank, element: 'neutral', mod: () => ({dmg: 0})};
  assert.equal(abilities.survivorRenewalAttack(game, weapon, renewal[id], {e: target}), true);
  return output;
}

test("Renewal support range and Snake Eye apply to the correct skills",()=>{
 const game={stats:{atkRange:640},skillLevel:id=>id==="snake_eye"?4:0};
 for(const id of ["heal","decrease_agi","provoke","ro_gs_bullseye","ro_gs_cracker"]){
  const weapon=registry[id].create();
  weapon.mod=()=>({reach:0});
  assert.equal(weapon.reach(game),288,id);
 }
 for(const id of ["ground_drift","ro_gs_piercingshot"]){
  const weapon=registry[id].create();
  weapon.mod=()=>({reach:0});
  assert.equal(weapon.reach({...game,skillLevel:()=>0}),288,id);
  assert.equal(weapon.reach(game),416,id);
 }
});

test("Bash and Pierce scale hit chance and roll once for the whole cast",()=>{
 assert.equal(renewalRankedSkillHitChance(180,140,1),.42);
 assert.equal(renewalRankedSkillHitChance(180,140,10),.60);
 assert.equal(renewalRankedSkillHitChance(110,140,10),.05);
 assert.equal(renewalRankedSkillHitChance(220,140,10),1);
 const enemy={x:40,y:0,def:{size:2}};
 for(const [id,segments] of [["bash",1],["pierce",3]]){
  for(const lands of [false,true]){
   let rolls=0;
   const hits=cast(id,10,{enemies:[enemy],rankedSkillLands:(target,rank)=>{
    assert.equal(target,enemy);
    assert.equal(rank,10);
    rolls++;
    return lands;
   }});
   assert.equal(rolls,1);
   assert.equal(hits.length,lands?segments:0);
  }
 }
});

test("Pinned Bash, Double Strafe and Pierce formulas apply across all learned levels",()=>{
 const enemy={x:40,y:0,def:{size:0}};
 for(let rank=1;rank<=10;rank++){
  assert.deepEqual(cast("bash",rank,{enemies:[enemy]}).map(hit=>hit.damage),[100+30*rank]);
  assert.deepEqual(cast("double_strafe",rank,{enemies:[enemy]}).map(hit=>hit.damage),Array(2).fill(90+10*rank));
  for(const [id,count] of [["lunatic",1],["poring",2],["bigfoot",3]]){
   const mapped={...enemy,def:{id,size:count===1?2:0}};
   assert.deepEqual(cast("pierce",rank,{enemies:[mapped]}).map(hit=>hit.damage),Array(count).fill(100+10*rank),id);
  }
 }
});

test('Renewal damage, hits, range and status remain distinct', () => {
  const mob = {x: 50, y: 0, def: {size: 0}};
  assert.equal(cast('bash', 1, {enemies: [mob]})[0].damage, 130);
  assert.equal(cast('bash', 10, {enemies: [mob]})[0].damage, 400);
  assert.equal(cast('bash', 6, {enemies: [mob]})[0].effect.stunChance, undefined);
  assert.equal(cast('bash', 6, {enemies: [mob], learned: true})[0].effect.stunChance, .05);
  assert.equal(cast('coldbolt', 4, {enemies: [mob]}).length, 4);
  assert.equal(cast('frost_diver', 4, {enemies: [mob]})[0].effect.freezeChance, .47);
  for (const size of [0,1,2]) {
    const enemy = {...mob, def: {size}};
    assert.equal(cast('pierce', 1, {enemies: [enemy]}).length, size + 1);
  }
  const ahead = {x: 90, y: 0, def: {}}, inLine = {x: 45, y: 8, def: {}}, aside = {x: 45, y: 32, def: {}};
  assert.deepEqual(cast('ro_kn_spearstab', 1, {enemies: [ahead, inLine, aside]}).map(h => h.enemy), [ahead, inLine]);
  const far = {x: 70, y: 0, def: {}};
  const near = {x: 32, y: 0, def: {}};
  assert.deepEqual(cast('magnum', 1, {enemies: [near, far]}).map(h => h.damage), [120, 110]);
});

test('headless projectile attacks retain damage when visual effects are unavailable', () => {
  const mob = {x: 260, y: 0, def: {size: 0}};
  for (const [id, rank, count, firstDelay] of [
    ['double_strafe', 1, 2, .1],
    ['coldbolt', 4, 4, .45],
    ['firebolt', 3, 3, .45],
    ['soul_strike', 3, 2, .25],
    ['frost_diver', 4, 1, .55],
    ['ro_mg_fireball', 1, 1, .325],
  ]) {
    const delays = [];
    const hits = cast(id, rank, {enemies: [mob], delays});
    assert.equal(hits.length, count, id);
    assert.ok(delays.some(delay => Math.abs(delay-firstDelay)<1e-9), id);
    assert.ok(hits.every(hit => hit.damage > 0), id);
  }
});

 test('permanent buffs are passive and never attack cards', () => {
  for (const id of ['concentration','blessing','increase_agi','angelus']) {
    assert.equal(registry[id].kind, 'passive');
    assert.equal(registry[id].create, undefined);
    assert.equal(abilities.survivorAttackCard(id), false);
    const fresh = () => ({str:100,int:100,dex:100,agi:100,vit:100,def:100,speedMult:1});
    const a=fresh(), b=fresh();
    registry[id].passive(a, 10, 10);
    registry[id].passive(b, 10, 10);
    assert.notDeepEqual(a, fresh());
    assert.deepEqual(a,b);
  }
  assert.equal(abilities.survivorAttackCard('double_strafe'),true);
  assert.equal(abilities.survivorAttackCard('meteor_storm'),true);
  assert.equal(abilities.survivorAttackCard('heal'),false);
  assert.equal(abilities.survivorAttackCard('potion'),false);
});

test('configured permanent skills apply once at fixed rank without attack slots', () => {
  const game = {loadout:{survivorPassiveRanks:{concentration:10,blessing:5},starts:[]},passiveRank:new Map(),passives:new Map(),slots:[]};
  abilities.survivorEquipLoadoutPassives(game);
  abilities.survivorEquipLoadoutPassives(game);
  assert.equal(game.passiveRank.get('concentration'),10);
  assert.equal(game.passives.get('blessing'),5);
  assert.equal(game.slots.length,0);
  const stats={agi:100,dex:100,str:100,int:100};
  registry.concentration.passive(stats,10,10);
  assert.ok(Math.abs(stats.agi-112)<1e-9);
  assert.ok(Math.abs(stats.dex-112)<1e-9);
  registry.blessing.passive(stats,5,5);
  assert.equal(stats.str,105);
  assert.equal(stats.int,105);
});


test("resuming a run drops stale acolyte buffs and uses the selected support rank",()=>{
  const old=[["blessing",10],["increase_agi",10],["double_attack",3]];
  for(const selected of [{},{blessing:6},{increase_agi:4},{ro_ab_canto:3,ro_ab_clementia:3}]){
    const game={loadout:{survivorPassiveRanks:{blessing:10},survivorSupportRanks:selected,starts:[{skill:"increase_agi",level:10}]},
      passives:new Map(old),passiveRank:new Map(old),slots:["blessing","bash","increase_agi"]};
    abilities.survivorEquipLoadoutPassives(game);
    for(const map of [game.passives,game.passiveRank]){
      assert.equal(map.get("blessing"),selected.blessing);
      assert.equal(map.get("increase_agi"),selected.increase_agi);
      assert.equal(map.get("double_attack"),3);
    }
    assert.deepEqual([...game.slots],["bash"]);
  }
});

test("Area scales existing spell footprint and its inner damage zone",()=>{
  const enemies=[100,159,200,201].map(x=>({x,y:0,def:{size:0}}));
  const normal=cast("ro_mg_fireball",10,{enemies});
  const enlarged=cast("ro_mg_fireball",10,{enemies,areaMult:1.25});
  assert.deepEqual(normal.map(h=>h.enemy.x),[100,159]);
  assert.deepEqual(enlarged.map(h=>h.enemy.x),[100,159,200]);
  assert.equal(enlarged[1].damage,normal[0].damage);
  assert.equal(enlarged[2].damage,normal[1].damage);
});

test('fireball keeps its inner and outer damage ratio without rendering', () => {
  const target = {x: 100, y: 0, def: {size: 0}};
  const edge = {x: 150, y: 0, def: {size: 0}};
  const delays = [];
  const hits = cast('ro_mg_fireball', 10, {enemies: [target, edge], target, delays, matk: 400});
  assert.equal(hits.length, 2);
  assert.equal(hits[1].damage, Math.round(hits[0].damage * .75));
  assert.ok(delays.some(delay => Math.abs(delay - .125) < 1e-9));
});


test('thunderstorm plays one ground effect per cast, independent of enemy count', () => {
  const target = {x: 100, y: 0, def: {}};
  const nearby = {x: 120, y: 0, def: {}};
  const effects = [], delays = [];
  const soundStart = playedSounds.length;
  const hits = cast('thunderstorm', 3, {enemies: [target, nearby], target, effects, delays});
  assert.deepEqual(playedSounds.slice(soundStart), ['ef_thunderstorm']);
  assert.equal(hits.length, 6);
  assert.equal(effects.length, 1);
  assert.ok(effects.every(fx => fx.key === 'str_thunderstorm' && fx.x === 100 && fx.y === 0));
  assert.deepEqual(delays, [1, 2]);
  assert.equal(cast('thunderstorm', 3, {enemies: [target, nearby]}).length, 6);
});


test('Jupitel Thunder preserves rank-dependent hits and initial knockback', () => {
  const mob = {x: 100, y: 0, def: {size: 0}};
  for (const [rank, count, knock] of [[1, 3, 64], [10, 12, 224]]) {
    const delays = [];
    const hits = cast('jupitel_thunder', rank, {enemies: [mob], delays});
    assert.equal(hits.length, count);
    assert.equal(hits[0].effect.knock, knock);
    assert.ok(hits.slice(1).every(hit => hit.effect.knock === undefined));
    assert.ok(hits.every(hit => hit.effect.element === 'wind' && hit.damage === 100));
    assert.equal(delays[0], .15);
  }
});


test('Vermilion retains pinned player formula and enters the audited attack pool', () => {
  const skill = renewal.lord_of_vermilion;
  assert.equal(skill.ratio[0], 500);
  assert.equal(skill.ratio[9], 1400);
  assert.equal(skill.hits, -20);
  assert.equal(skill.unitLayout, 6);
  assert.equal(skill.unitRange, 1);
  assert.equal(skill.interval, 1250);
  assert.equal(skill.duration, 1000);
  assert.equal(skill.duration2, 18000);
  assert.equal(skill.blindChance[0], 15);
  assert.equal(skill.blindChance[9], 60);
  assert.equal(abilities.survivorRenewalAllowed('lord_of_vermilion'), true);
  assert.equal(abilities.survivorAttackCard('lord_of_vermilion'), true);
});


test('Vermilion aggregates damage once per enemy and covers square ground footprint', () => {
  const target = {x: 100, y: 0, def: {}};
  const corner = {x: 330, y: 230, def: {}};
  const outside = {x: 341, y: 0, def: {}};
  const effects = [], delays = [];
  const hits = cast('lord_of_vermilion', 10, {enemies: [target, target, corner, outside], target, effects, delays});
  assert.equal(hits.length, 2);
  assert.ok(hits.every(h => h.damage === 1400 && h.effect.blind === 18 && h.effect.blindChance === .6 && h.effect.element === 'wind'));
  assert.deepEqual(effects.map(fx=>fx.key), ['str_wz_vermilion_0']);
  assert.equal(delays.length, 0);
  assert.equal(cast('lord_of_vermilion', 1, {enemies: [target]})[0].damage, 500);
});


test('Vermilion floating numbers preserve actual damage and restore the renderer', () => {
  const numbers = [], jobs = [];
  const proto = {addNumber(amount) { numbers.push(amount); return {amount}; }};
  const game = Object.assign(Object.create(proto), {schedule(delay, cb) { jobs.push({delay, cb}); }});
  let calls = 0;
  const first = abilities.survivorDisplaySplitHit(game, 20, () => {
    calls++;
    const result = game.addNumber(1403);
    game.addNumber(7); // unrelated nested damage remains unsplit
    return result;
  });
  assert.equal(calls, 1);
  assert.equal(first.amount, 71);
  assert.equal(numbers[1], 7);
  assert.equal(Object.hasOwn(game, 'addNumber'), false);
  assert.equal(jobs.length, 19);
  for (const job of jobs) job.cb();
  assert.equal(numbers.length, 21);
  assert.equal(numbers.reduce((a,b)=>a+b,0)-7, 1403);
  assert.throws(() => abilities.survivorDisplaySplitHit(game,20,()=>{throw Error('failure');}));
  assert.equal(game.addNumber, proto.addNumber);
  const small = [];
  const own = {addNumber(amount){small.push(amount);}};
  const renderer = own.addNumber;
  abilities.survivorDisplaySplitHit(own,20,()=>own.addNumber(3));
  assert.deepEqual(small,[1,1,1]);
  assert.equal(own.addNumber, renderer);
});


test('Storm Gust uses ten fixed ground pulses and rank-specific freeze and damage', () => {
  const target = {x:100,y:0,def:{}};
  const frozen = {x:110,y:0,def:{},freezeUntil:30};
  const corner = {x:270,y:170,def:{}};
  const outside = {x:277,y:0,def:{}};
  for (const [rank, damage, chance] of [[1,120,.6],[10,570,.15]]) {
    const delays = [];
    const hits = cast('storm_gust',rank,{enemies:[target,target,frozen,corner,outside],target,delays});
    assert.equal(hits.length,20);
    assert.equal(delays.length,10);
    assert.equal(delays[0],.45);
    assert.equal(delays[9],4.5);
    assert.ok(hits.every(h=>h.damage===damage && h.effect.freezeChance===chance && h.effect.freeze===27 && h.effect.knock===64 && h.effect.element==='water'));
    assert.ok(hits.every(h=>h.enemy===target || h.enemy===corner));
  }
});


test('registered Storm Gust creates Renewal weapon with fixed character-rank cast and cooldown', () => {
  const weapon = registry.storm_gust.create();
  weapon.survivorBaseRank=10;
  weapon.mod=()=>({dmg:0,cd:0});
  assert.equal(weapon.castByLevel(1),7.8);
  assert.equal(weapon.finalCooldown({stats:{haste:0}}),6);
  const target={x:100,y:0,def:{}};
  const effects=[],hits=[],delays=[];
  const game={time:0,stats:{matk:100},player:{x:0,y:0},fxRoom:()=>true,addFx:fx=>effects.push(fx),enemiesInRadius:()=>[target],schedule:(delay,cb)=>{delays.push(delay);cb();},damageEnemy:(_enemy,amount)=>hits.push(amount)};
  assert.equal(weapon.fire(game,{e:target}),true);
  assert.deepEqual(hits,Array(10).fill(570));
  assert.equal(effects.length,10);
  assert.ok(effects.every(fx=>fx.key==='frost'&&fx.x===100&&fx.y===0));
  assert.equal(delays.at(-1),4.5);
});


test('Meteor Storm uses separate meteor count and per-meteor hits',()=>{
  const target={x:100,y:0,def:{}};
  const outside={x:213,y:0,def:{}};
  for(const [rank,count,hits] of [[1,2,2],[10,7,7]]){
    const output=[],effects=[],delays=[];
    const game={stats:{matk:100},fxRoom:()=>true,addFx:fx=>effects.push(fx),enemiesInRadius:()=>[target,target,outside],schedule:(delay,cb)=>{delays.push(delay);cb();},damageEnemy:(enemy,damage,hit)=>output.push({enemy,damage,hit})};
    const weapon={id:'meteor_storm',mod:()=>({dmg:0})};
    assert.equal(abilities.survivorMeteorStormAttack(game,weapon,renewal.meteor_storm,target,rank,()=>.5),true);
    assert.equal(output.length,count);
    assert.equal(effects.length,count);
    assert.ok(output.every(h=>h.hit.survivorTaiwanRatio===1.25&&h.hit.survivorTaiwanHits===hits));
    assert.ok(output.every(h=>h.enemy===target&&h.damage===125*hits&&h.hit.stun===4.5&&Math.abs(h.hit.stunChance-rank*.03)<1e-9));
    assert.ok(effects.every(fx=>fx.x===100&&fx.y===0));
    assert.deepEqual(delays,Array.from({length:count},(_,i)=>i+1));
  }
});

test('registered Meteor Storm weapon uses Renewal cooldown and dispatch',()=>{
  const weapon=registry.meteor_storm.create();
  weapon.survivorBaseRank=10;
  weapon.mod=()=>({dmg:0,cd:0});
  assert.equal(weapon.castByLevel(1),7.8);
  assert.equal(weapon.finalCooldown({stats:{haste:0}}),7);
  const target={x:100,y:0,def:{}};
  const effects=[],delays=[];
  const game={stats:{matk:100},fxRoom:()=>true,addFx:fx=>effects.push(fx),enemiesInRadius:()=>[],schedule:(delay,cb)=>{delays.push(delay);cb();},damageEnemy:()=>assert.fail('no enemies')};
  assert.equal(weapon.fire(game,{e:target}),true);
  assert.equal(effects.length,7);
  assert.ok(effects.every(fx=>Math.abs(fx.x-100)<=96&&Math.abs(fx.y)<=96));
  assert.equal(delays.at(-1),7);
});


test('Fire Pillar waits for an enemy, consumes once and supports overlapping casts',()=>{
  const weapon=registry.fire_pillar.create();
  weapon.survivorBaseRank=10;
  weapon.mod=()=>({dmg:0,cd:0});
  const jobs=[],hits=[];
  const game={time:0,stats:{matk:100},fxRoom:()=>false,enemiesInRadius:()=>[],schedule:(delay,cb)=>jobs.push({delay,cb}),damageEnemy:(enemy,amount,hit)=>hits.push({enemy,amount,hit})};
  for(let i=0;i<5;i++)assert.equal(weapon.fire(game,{e:{x:i*100,y:0}}),true);
  assert.equal(weapon.fire(game,{e:{x:0,y:0}}),true);
  assert.equal(hits.length,0);
  const target={x:0,y:0,def:{}}, splash={x:70,y:0,def:{}},outside={x:81,y:0,def:{}};
  game.enemiesInRadius=()=>[target,target,splash,outside];
  game.time=.1;
  jobs[0].cb();jobs[0].cb();
  assert.equal(hits.length,2);
  assert.ok(hits.every(h=>h.amount===1680&&h.hit.survivorSkillMatk===600&&h.hit.ignoreDefense&&h.hit.element==='fire'));
  assert.equal(weapon.fire(game,{e:{x:600,y:0}}),true);
  game.time=31;
  jobs[1].cb();
  assert.equal(hits.length,2);
});


test('Earth Spike and Heavens Drive preserve Renewal ratios and target geometry',()=>{
  const target={x:100,y:0,def:{}};
  const corner={x:179,y:79,def:{}},outside={x:181,y:0,def:{}};
  for(const rank of [1,5]){
    const spike=cast('earth_spike',rank,{enemies:[target,corner,outside]});
    assert.equal(spike.length,1);
    assert.equal(spike[0].damage,200*rank);
    assert.equal(spike[0].effect.element,'earth');
    const drive=cast('heavens_drive',rank,{enemies:[target,target,corner,outside]});
    assert.equal(drive.length,2);
    assert.ok(drive.every(h=>h.damage===125*rank&&h.effect.element==='earth'));
    assert.ok(drive.every(h=>h.enemy!==outside));
  }
  for(const id of ['earth_spike','heavens_drive']){
    assert.equal(abilities.survivorAttackCard(id),true);
    const weapon=registry[id].create();
    weapon.survivorBaseRank=5;
    weapon.mod=()=>({dmg:0,cd:0});
    assert.ok(Math.abs(weapon.castByLevel(1)-(id==='earth_spike'?4.4:2.7))<1e-9);
  }
  assert.equal(abilities.survivorRenewalAllowed('ro_wz_waterball'),true);
  assert.deepEqual(renewal.ro_wz_waterball.ballCount,[1,9,9,25,25]);
});


test('Frost Nova uses caster-centered Renewal damage and player freeze chance',()=>{
  const weapon=registry.frost_nova.create();
  weapon.mod=()=>({dmg:0,cd:0});
  const inside={x:111,y:111,def:{}},outside={x:113,y:0,def:{}},dead={x:0,y:0,dead:true,def:{}};
  for(const [rank,damage,chance,duration] of [[1,110,.38,1.5],[10,200,.83,15]]){
    weapon.survivorBaseRank=rank;
    const hits=[],effects=[];
    const game={player:{x:0,y:0},stats:{matk:100},fxRoom:()=>true,addFx:fx=>effects.push(fx),enemiesInRadius:()=>[inside,inside,outside,dead],damageEnemy:(enemy,amount,hit)=>hits.push({enemy,amount,hit})};
    assert.equal(weapon.fire(game,{kind:'self'}),true);
    assert.equal(hits.length,1);
    assert.equal(hits[0].enemy,inside);
    assert.equal(hits[0].amount,damage);
    assert.equal(hits[0].hit.freezeChance,chance);
    assert.equal(hits[0].hit.freeze,duration);
    assert.equal(hits[0].hit.element,'water');
    assert.equal(effects.length,1);
    assert.equal(effects[0].x,0);
    assert.equal(effects[0].y,0);
  }
});


test('Renewal overrides of native ground spells acquire automatic enemy targets',()=>{
  const target={x:100,y:0,def:{}};
  for(const id of ['storm_gust','meteor_storm','fire_pillar','lord_of_vermilion']){
    const weapon=registry[id].create();
    weapon.survivorBaseRank=10;
    weapon.mod=()=>({dmg:0,reach:0});
    const game={stats:{atkRange:70},time:0,priorityEnemies:(count,reach)=>{assert.equal(count,10);assert.equal(reach,288);return [target];}};
    const aim=weapon.aim(game);
    assert.equal(aim.kind,'enemy');
    assert.equal(aim.e,target);
    game.priorityEnemies=()=>[];
    assert.equal(weapon.aim(game),null);
  }
  const weapon=registry.frost_nova.create();
  weapon.survivorBaseRank=10;
  weapon.mod=()=>({dmg:0,reach:0});
  assert.equal(weapon.aim({stats:{atkRange:70},time:0,priorityEnemies:()=>assert.fail('self target')}).kind,'self');
});

test("Ice Wall is an automatic support and stays out of the attack pool", () => {
  assert.equal(abilities.survivorRenewalAllowed("ro_wz_icewall"), true);
  assert.equal(abilities.survivorAutomaticSupport("ro_wz_icewall"), true);
  assert.equal(abilities.survivorAttackCard("ro_wz_icewall"), false);
  assert.equal(renewal.ro_wz_sightrasher.requiresSight,true);
  assert.equal(renewal.ro_wz_sightrasher.ratio[9],300);
  assert.equal(renewal.ro_wz_sightblaster.ratio,600);
  assert.equal(renewal.ro_wz_quagmire.activeInstance,3);
  assert.equal(renewal.ro_wz_quagmire.duration[4],25000);
});


test('Sight state expires and Sightrasher consumes it only for a valid cast',()=>{
  const target={x:100,y:0,def:{}},outside={x:241,y:0,def:{}};
  const output=[];
  const game={time:1,player:{x:0,y:0},stats:{matk:100},enemiesInRadius:()=>[target,target,outside],damageEnemy:(enemy,amount,hit)=>output.push({enemy,amount,hit})};
  const weapon={id:'ro_wz_sightrasher',rank:10,mod:()=>({dmg:0})};
  const castRasher=()=>abilities.survivorRenewalAttack(game,weapon,renewal.ro_wz_sightrasher,{kind:'self'});
  assert.equal(castRasher(),true);output.length=0;
  assert.equal(abilities.survivorSightCast(game,renewal.sight),true);
  assert.equal(game.survivorSightUntil,11);
  assert.equal(abilities.survivorSightCast(game,renewal.sight),false);
  assert.equal(castRasher(),true);
  assert.equal(output.length,1);
  assert.equal(output[0].amount,300);
  assert.equal(output[0].hit.knock,160);
  assert.equal(output[0].hit.element,'fire');
  assert.equal(castRasher(),true);
  assert.equal(abilities.survivorSightCast(game,renewal.sight),true);
  game.time=11;
  assert.equal(abilities.survivorSightActive(game),false);
  assert.equal(castRasher(),true);
  assert.equal(abilities.survivorSightCast(game,renewal.sight),true);
  game.enemiesInRadius=()=>[];
  assert.equal(castRasher(),false);
  assert.equal(abilities.survivorSightActive(game),true);
});

test('Sight Blaster waits for proximity, triggers once and expires without damage',()=>{
  const target={x:20,y:0,def:{}}, outside={x:49,y:0,def:{}};
  const output=[],queue=[];
  let enemies=[outside];
  const game={time:1,player:{x:0,y:0},stats:{matk:100},enemiesInRadius:()=>enemies,damageEnemy:(enemy,amount,hit)=>output.push({enemy,amount,hit}),schedule:(delay,fn)=>queue.push(fn)};
  const weapon={id:'ro_wz_sightblaster',rank:1,mod:()=>({dmg:0})};
  const cast=()=>abilities.survivorSightBlasterCast(game,weapon,renewal.ro_wz_sightblaster,1);
  assert.equal(cast(),true);
  assert.equal(cast(),false);
  assert.equal(game.survivorSightBlasterUntil,901);
  queue.shift()();
  assert.equal(output.length,0);
  enemies=[target,target,outside];
  queue.shift()();
  assert.equal(output.length,1);
  assert.equal(output[0].amount,600);
  assert.equal(output[0].hit.knock,96);
  assert.equal(game.survivorSightBlasterUntil,0);
  assert.equal(queue.length,0);
  assert.equal(cast(),true);
  game.time=901;
  queue.shift()();
  assert.equal(output.length,1);
  assert.equal(game.survivorSightBlasterUntil,0);
});

test('Quagmire limits active fields, affects only living enemies within square, and expires',()=>{
  const target={x:0,y:0},inside={x:80,y:80,def:{}},outside={x:81,y:0,def:{}},dead={x:0,y:0,dead:true};
  const queue=[],status=[];
  const game={time:10,enemiesInRadius:()=>[inside,inside,outside,dead,{x:0,y:0,def:{boss:true}}],applyStatus:(enemy,hit)=>status.push({enemy,hit}),schedule:(delay,fn)=>queue.push({delay,fn})};
  const weapon={id:'ro_wz_quagmire'};
  const cast=(rank=1)=>abilities.survivorQuagmireCast(game,weapon,renewal.ro_wz_quagmire,target,rank);
  assert.equal(abilities.survivorQuagmireCast(game,weapon,renewal.ro_wz_quagmire,null,1),false);
  assert.equal(cast(),true);
  assert.equal(status.length,1);
  assert.equal(status[0].enemy,inside);
  assert.equal(status[0].hit.slow,.25);
  assert.equal(game.survivorQuagmires[0].end,15);
  assert.equal(cast(5),true);
  assert.equal(game.survivorQuagmires[1].end,35);
  assert.equal(cast(),true);
  assert.equal(cast(),false);
  game.time=15;
  queue.shift().fn();
  assert.equal(game.survivorQuagmires.length,2);
  assert.equal(cast(),true);
  assert.equal(game.survivorQuagmires.length,2);
});

test('Ice Wall uses private directional navigation cells and restores them after HP decay',()=>{
 const original=new Uint8Array(100).fill(1),queue=[];
 const walk={mask:original,flowCell:4,clearance:{},cellOf:(x,y)=>x<0||y<0||x>=320||y>=320?-1:Math.floor(y/32)*10+Math.floor(x/32),lineClear:()=>true};
 const game={walk,player:{x:16,y:144},enemiesInRadius:()=>[],schedule:(delay,fn)=>queue.push(fn)};
 const skill=renewal.ro_wz_icewall,weapon={id:'ro_wz_icewall'};
 assert.equal(abilities.survivorIceWallCast(game,weapon,skill,{x:144,y:144},1),true);
 const cells=[24,34,44,54,64];
 assert.ok(cells.every(i=>walk.mask[i]===0&&original[i]===1));
 assert.equal(walk.flowCell,-1);
 assert.equal(walk.clearance,null);
 assert.equal(abilities.survivorIceWallCast(game,weapon,skill,{x:144,y:144},1),false);
 for(let i=0;i<7;i++)queue.shift()();
 assert.ok(cells.every(i=>walk.mask[i]===0));
 queue.shift()();
 assert.ok(cells.every(i=>walk.mask[i]===1));
 assert.equal(queue.length,0);
 walk.lineClear=()=>false;
 assert.equal(abilities.survivorIceWallCast(game,weapon,skill,{x:144,y:144},1),false);
});

test("Water Ball fires the full rank-scaled volley on dry terrain", () => {
  const queue = [], hits = [];
  const target = {x: 160, y: 0, def: {}};
  const weapon = registry.ro_wz_waterball.create();
  weapon.mod = () => ({dmg: 0, hit: {}});
  const game = {
    time: 0, player: {x: 0, y: 0}, stats: {matk: 100}, hp: 100,
    priorityEnemies: () => [target], walk: {lineClear: () => true},
    schedule: (delay, callback) => queue.push(() => { game.time += delay; callback(); }),
    damageEnemy: (enemy, amount, hit) => hits.push({enemy, amount, hit}),
  };
  for (const [rank, count, damage] of [[1, 1, 130], [2, 9, 160], [3, 9, 190], [4, 25, 220], [5, 25, 250]]) {
    weapon.survivorBaseRank = rank;
    assert.equal(weapon.aim(game).e, target);
    assert.equal(weapon.fire(game), true);
    assert.equal(weapon.aim(game), null);
    assert.equal(weapon.fire(game, {kind: "enemy", e: target}), false);
    while (queue.length) queue.shift()();
    assert.equal(hits.length, count);
    assert.ok(hits.every(hit => hit.enemy === target && hit.amount === damage && hit.hit.element === "water"));
    assert.equal(game.survivorWaterBallActive, null);
    hits.length = 0;
  }
  assert.equal(weapon.fire(game), true);
  target.dead = true;
  queue.shift()();
  assert.equal(hits.length, 0);
  assert.equal(game.survivorWaterBallActive, null);
});

test('Estimation exposes verified original monster information without changing combat',()=>{
 const target={hp:42,maxHp:55,def:{id:'poring'}}, output=[];
 const game={survivorShowMonsterInfo:info=>output.push(info)};
 const weapon={id:'ro_wz_estimation'},skill=renewal.ro_wz_estimation;
 const cast=()=>abilities.survivorEstimationCast(game,weapon,skill,target);
 assert.equal(cast(),true);
 assert.equal(output.pop().attributeRates.Wind,150);
 game.survivorMonsterInfo=()=>({Id:1002,Name:'Poring',Level:1,Size:'Medium',Defense:2,MagicDefense:5,Race:'Plant',Element:'Water',ElementLevel:1});
 game.survivorAttributeRate=element=>element==='Wind'?175:element==='Water'?-25:undefined;
 assert.equal(cast(),true);
 assert.equal(output.length,1);
 assert.equal(output[0].id,1002);
 assert.equal(output[0].hp,42);
 assert.equal(output[0].maxHp,55);
 assert.equal(output[0].baseDef,2);
 assert.equal(output[0].baseMdef,5);
 assert.equal(output[0].attributeRates.Wind,175);
 assert.equal(output[0].attributeRates.Water,0);
 assert.equal(Object.keys(output[0].attributeRates).length,2);
 assert.equal(target.hp,42);
 target.dead=true;
 assert.equal(cast(),false);
 assert.equal(output.length,1);
});

test('Vermilion registry auto-targets and fires original rank damage once per enemy',()=>{
 const weapon=registry.lord_of_vermilion.create();
 weapon.survivorBaseRank=10;
 weapon.mod=()=>({dmg:0,reach:0,cd:0});
 const target={x:100,y:0,def:{}},corner={x:330,y:230,def:{}},outside={x:341,y:0,def:{}},hits=[];
 const game={time:0,player:{x:0,y:0},stats:{matk:100,atkRange:70},priorityEnemies:()=>[target],enemiesInRadius:()=>[target,target,corner,outside],damageEnemy:(enemy,damage,effect)=>hits.push({enemy,damage,effect})};
 assert.equal(weapon.aim(game).e,target);
 assert.equal(weapon.fire(game,weapon.aim(game)),true);
 assert.equal(hits.length,2);
 assert.ok(hits.every(h=>h.damage===1400&&h.effect.blindChance===.6));
 assert.equal(weapon.castByLevel(1),6);
 assert.equal(weapon.finalCooldown(game),5);
 assert.ok(abilities.survivorRenewalDescription('lord_of_vermilion',10).includes('1400'));
 game.priorityEnemies=()=>[];
 assert.equal(weapon.aim(game),null);
});

test('Automatic support equips original ranks independently of attack slots and never duplicates on restore',()=>{
 const game={loadout:{survivorSupportRanks:{heal:7,provoke:3,ro_wz_quagmire:1},starts:[{skill:'heal',level:5}]},weapons:[],slots:['bash'],addWeapon(id,slot){assert.equal(slot,false);this.weapons.push({id,rank:1});}};
 assert.equal(abilities.survivorAutomaticSupport('heal'),true);
 assert.equal(abilities.survivorAutomaticSupport('ro_wz_quagmire'),true);
 assert.equal(abilities.survivorAttackCard('ro_wz_quagmire'),false);
 assert.equal(abilities.survivorAttackCard('heal'),false);
 abilities.survivorEquipLoadoutSupports(game);
 abilities.survivorEquipLoadoutSupports(game);
 assert.equal(game.weapons.length,3);
 assert.equal(game.weapons.find(w=>w.id==='heal').survivorBaseRank,7);
 assert.equal(abilities.survivorBaseSkillRank(game,game.weapons.find(w=>w.id==='heal')),7);
 assert.equal(game.slots.length,1);
 assert.equal(game.slots[0],'bash');
});

test("native automatic supports keep learned ranks and weapon restrictions through restore",()=>{
 const game={loadout:{weapon:{wtype:"창"},survivorSupportRanks:{spear_quicken:8,sanctuary:6,auto_counter:4}},
  slots:[],weapons:[],addWeapon(id){this.weapons.push(registry[id].create())}};
 abilities.survivorEquipLoadoutSupports(game);
 assert.deepEqual(game.weapons.map(w=>[w.id,w.level,w.rank]),[
  ["spear_quicken",8,1],["sanctuary",6,1],["auto_counter",4,1],
 ]);
 abilities.survivorEquipLoadoutSupports(game);
 assert.equal(game.weapons.length,3);
 assert.deepEqual(game.slots,[]);
 assert.equal(abilities.survivorConfiguredSupportRanks({job:"crusader",roSkills:{spear_quicken:4}},"검",false).spear_quicken,undefined);
});

test('Explicit empty support selection does not re-enable legacy starts or restored weapons',()=>{
 const game={loadout:{survivorSupportRanks:{},starts:[{skill:'heal',level:5}]},weapons:[{id:'heal'},{id:'bash'}],slots:['bash','heal'],addWeapon(){assert.fail('disabled support must not be equipped');}};
 abilities.survivorEquipLoadoutSupports(game);
 assert.equal(game.weapons.length,1);
 assert.equal(game.weapons[0].id,'bash');
 assert.equal(game.slots.length,1);
});
test('Support preferences are applied by character and job, with unknown skills ignored',()=>{
 scope.survivorUi={preferences:{supportDisabled:{'hero-acolyte':['heal']},supportPriorities:{'hero-acolyte':['provoke','unknown','decrease_agi']}}};
 try{
   scope.survivorUi.preferences.climaxLevels={"hero-high-wizard-wizard":3};
   const selected=max=>abilities.survivorSupportSelection({id:"hero",job:"wizard",rebirthJob:"wizard",advanced:true},{ro_ag_climax:max}).ro_ag_climax;
   assert.equal(selected(5),3);
   assert.equal(selected(1),1);
   const ranks={heal:5,decrease_agi:2,provoke:3};
   assert.deepEqual(Object.entries(abilities.survivorSupportSelection({id:'hero',job:'acolyte'},ranks)),[['provoke',3],['decrease_agi',2]]);
   assert.deepEqual(Object.entries(abilities.survivorSupportSelection({id:'other',job:'acolyte'},ranks)),Object.entries(ranks));
 }finally{delete scope.survivorUi;}
});

test('Sight reveals explicit concealment but preserves scripted boss hidden state',()=>{
 const enemy={x:20,y:0,survivorConcealedUntil:20,survivorConcealOwnsHidden:true,hiddenUntil:20};
 const boss={x:30,y:0,hiddenUntil:20,def:{boss:true}};
 const outside={x:113,y:0,survivorConcealedUntil:20,hiddenUntil:20,survivorConcealOwnsHidden:true};
 const jobs=[];
 const game={time:1,player:{x:0,y:0},enemies:[enemy,boss,outside],schedule:(delay,fn)=>jobs.push(fn)};
 assert.equal(abilities.survivorSightCast(game,renewal.sight),true);
 assert.equal(enemy.hiddenUntil,0);
 assert.equal(boss.hiddenUntil,20);
 assert.equal(outside.hiddenUntil,20);
 enemy.survivorConcealedUntil=20;enemy.hiddenUntil=20;enemy.survivorConcealOwnsHidden=true;
 game.survivorSightUntil=0;
 jobs.shift()();
 assert.equal(enemy.hiddenUntil,20);
});

test('Sight family registry links support states and attack without consuming against hidden targets',()=>{
 const target={x:100,y:0,def:{},hiddenUntil:20},hits=[],buffs=new Map();
 const game={time:1,player:{x:0,y:0},stats:{matk:100,atkRange:70},enemiesInRadius:()=>[target],addBuff:(key,value,seconds,id)=>buffs.set(key,{seconds,id}),clearBuff:key=>buffs.delete(key),damageEnemy:(enemy,damage,hit)=>hits.push({enemy,damage,hit})};
 const sight=registry.sight.create(),rasher=registry.ro_wz_sightrasher.create();
 sight.mod=rasher.mod=()=>({dmg:0,reach:0,cd:0});
 rasher.survivorBaseRank=10;
 assert.equal(abilities.survivorAutomaticSupport('sight'),true);
 assert.equal(abilities.survivorAutomaticSupport('ro_wz_sightblaster'),true);
 assert.equal(abilities.survivorAttackCard('sight'),false);
 assert.equal(abilities.survivorAttackCard('ro_wz_sightrasher'),true);
 assert.equal(rasher.aim(game),null);
 assert.equal(sight.fire(game,sight.aim(game)),true);
 assert.equal(buffs.get('ro_sight').seconds,10);
 assert.equal(rasher.aim(game),null);
 target.hiddenUntil=0;
 assert.equal(rasher.fire(game,rasher.aim(game)),true);
 assert.equal(hits.length,1);
 assert.equal(hits[0].damage,300);
 assert.equal(buffs.has('ro_sight'),false);
 assert.ok(rasher.aim(game));
});

test('Quagmire automatic targeting avoids occupied areas, blocked paths and field cap',()=>{
 const inside={x:0,y:0},blocked={x:100,y:0},valid={x:200,y:0};
 const game={time:1,player:{x:0,y:0},survivorQuagmires:[{x:0,y:0,end:10}],priorityEnemies:()=>[inside,blocked,valid],walk:{lineClear:(x,y,tx)=>tx!==100}};
 const weapon={reach:()=>288};
 const skill={...renewal.ro_wz_quagmire,kind:'quagmire'};
 assert.equal(abilities.survivorRenewalTargets(game,weapon,skill),valid);
 game.survivorQuagmires.push({x:500,y:0,end:10},{x:600,y:0,end:10});
 assert.equal(abilities.survivorRenewalTargets(game,weapon,skill),null);
 game.time=11;
 assert.equal(abilities.survivorRenewalTargets(game,weapon,skill),inside);
});

 test('every automatic support has a callable active factory even after passive registration',()=>{
 for(const id of Object.keys(renewal).filter(abilities.survivorAutomaticSupport)){
  const weapon=registry[id].create();
  assert.equal(weapon.id,id);
  assert.equal(typeof weapon.aim,'function');
  assert.equal(typeof weapon.fire,'function');
 }
});

test("大天使 LT 弓身彈影需持有 A 階盾且突破極限生效",()=>{
 const ctx={capsuleProcs:{angelRelocation:true}},player={x:10,y:20,facingX:0,facingY:1};
 const game={state:"playing",time:1,player,weapons:[],loadout:{},stats:{ext:{renewalLoadout:ctx}},survivorRenewalBuffs:new Map(),
  walk:{resolveSwept:(_x,_y,x,y)=>[x,y]}};
 assert.equal(abilities.survivorManualRelocation(game),false);
 game.survivorRenewalBuffs.set("ro_hn_breakinglimit",{until:Infinity});
 assert.equal(abilities.survivorManualRelocation(game),true);
 ctx.capsuleProcs.angelRelocation=false;
 assert.equal(abilities.survivorManualRelocation(game),false);
});

test("manual relocation follows facing and respects walkability and active casting",()=>{
 const player={x:10,y:20,facingX:0,facingY:1};
 const game={state:"playing",time:0,player,weapons:[],loadout:{survivorRelocation:true},
  walk:{resolveSwept:(_x,_y,destinationX,destinationY)=>[destinationX,Math.min(destinationY,100)]}};
 assert.equal(abilities.survivorManualRelocation(game),true);
 assert.equal(player.x,10);
 assert.equal(player.y,100);
 assert.equal(abilities.survivorManualRelocation(game),false);
 player.facingY=-1;
 game.weapons=[{casting:{}}];
 assert.equal(abilities.survivorManualRelocation(game),false);
 assert.equal(player.y,100);
});

test('怪物情報已停用，舊存檔亦不可手動施放',()=>{
 const id="ro_wz_estimation";
 assert.equal(abilities.survivorRenewalAllowed(id),false);
 assert.equal(abilities.survivorAttackCard(id),false);
 assert.equal(abilities.survivorAutomaticSupport(id),false);
 assert.ok(survivorSkillCatalog.removed.includes(id));
 for(const job of ["wizard","sage"]){
  assert.ok(!survivorSkillTree.jobs[job].skills.some(row=>row.id===id));
  assert.ok(!abilities.survivorCatalogJobPool(job).includes(id));
  assert.ok(!abilities.survivorJobPool(job).includes(id));
  assert.equal(abilities.survivorEstimationLearned({job,roSkills:{[id]:1}}),false);
 }
 assert.equal(abilities.survivorManualEstimation({state:"playing",loadout:{survivorEstimation:true}}),false);
});

test('Ice Wall damage restores only destroyed cells and old timers cannot damage replacement walls',()=>{
 const queue=[],original=new Uint8Array(100).fill(1);
 const walk={mask:original,flowCell:0,clearance:{},cellOf:(x,y)=>Math.floor(y/32)*10+Math.floor(x/32),lineClear:()=>true};
 const game={walk,player:{x:16,y:144},enemiesInRadius:()=>[],schedule:(_delay,fn)=>queue.push(fn)};
 const cast=()=>abilities.survivorIceWallCast(game,{id:'ro_wz_icewall'},renewal.ro_wz_icewall,{x:144,y:144},1);
 const damage=(i,hp)=>abilities.survivorDamageIceWall(game,i,hp);
 assert.equal(cast(),true);
 assert.equal(damage(44,200),true);
 assert.equal(walk.survivorIceWalls.get(44).hp,200);
 assert.equal(walk.mask[44],0);
 assert.equal(damage(44,200),true);
 assert.equal(walk.mask[44],1);
 assert.equal(walk.mask[34],0);
 assert.equal(original[34],1);
 assert.equal(damage(44,200),false);
 assert.equal(damage(34,-50),false);
 assert.equal(damage(34,Infinity),false);
 assert.equal(cast(),true);
 const replacement=walk.survivorIceWalls.get(44);
 assert.equal(replacement.hp,400);
 queue.shift()();
 assert.equal(replacement.hp,400);
 assert.equal(walk.survivorIceWalls.get(34).hp,350);
 queue.shift()();
 assert.equal(replacement.hp,350);
});

 test('Ice Wall decay cannot touch replacement navigation map',()=>{
 const queue=[];
 const makeWalk=()=>({mask:new Uint8Array(100).fill(1),cellOf:(x,y)=>Math.floor(y/32)*10+Math.floor(x/32),lineClear:()=>true});
 const game={walk:makeWalk(),player:{x:16,y:144},enemiesInRadius:()=>[],schedule:(_delay,fn)=>queue.push(fn)};
 const cast=()=>abilities.survivorIceWallCast(game,{id:'ro_wz_icewall'},renewal.ro_wz_icewall,{x:144,y:144},1);
 assert.equal(cast(),true);
 const old=game.walk;
 game.walk=makeWalk();
 assert.equal(cast(),true);
 assert.equal(abilities.survivorDamageIceWall(game,44,.5),false);
 queue.shift()();
 assert.equal(game.walk.survivorIceWalls.get(44).hp,400);
 assert.equal(old.survivorIceWalls.get(44).hp,400);
 queue.shift()();
 assert.equal(game.walk.survivorIceWalls.get(44).hp,350);
});

 test('Automatic Ice Wall rejects fragmented placement at cast time without mutating navigation',()=>{
 const mask=new Uint8Array(100).fill(1),queue=[];
 const walk={mask,cellOf:(x,y)=>Math.floor(y/32)*10+Math.floor(x/32),lineClear:()=>true};
 const game={walk,player:{x:16,y:144},enemiesInRadius:()=>[],schedule:(_delay,fn)=>queue.push(fn)};
 const point={x:144,y:144,survivorAutoIceWall:true};
 for(const i of [24,34,54])mask[i]=0;
 assert.equal(abilities.survivorIceWallCast(game,{id:'ro_wz_icewall'},renewal.ro_wz_icewall,point,1),false);
 assert.equal(walk.mask,mask);
 assert.equal(walk.survivorIceWalls,undefined);
 assert.equal(queue.length,0);
 mask[34]=1;
 assert.equal(abilities.survivorIceWallCast(game,{id:'ro_wz_icewall'},renewal.ro_wz_icewall,point,1),true);
 assert.equal(walk.survivorIceWalls.size,3);
});

 test('Ice Wall accepts only eligible explicit current skill-unit hits in PvE',()=>{
 const queue=[],walk={mask:new Uint8Array(100).fill(1),cellOf:(x,y)=>Math.floor(y/32)*10+Math.floor(x/32),lineClear:()=>true};
 const game={walk,player:{x:16,y:144},enemiesInRadius:()=>[],schedule:(_d,fn)=>queue.push(fn)};
 const cast=()=>abilities.survivorIceWallCast(game,{id:'ro_wz_icewall'},renewal.ro_wz_icewall,{x:144,y:144},1);
 assert.equal(cast(),true);
 const cell=walk.survivorIceWalls.get(44);
 const basic={skillKey:'',targetMode:'enemy'};
 for(const skillKey of ['RK_DRAGONBREATH','RK_DRAGONBREATH_WATER','NC_SELFDESTRUCTION','NC_AXETORNADO','SR_SKYNETBLOW','HT_CLAYMORETRAP'])assert.equal(abilities.survivorHitIceWall(game,cell,50,{skillKey,targetMode:'enemy',targetTrap:true}),false);
 assert.equal(abilities.survivorHitIceWall(game,cell,50,{skillKey:'MG_FIREBALL',targetMode:'all'}),false);
 assert.equal(abilities.survivorHitIceWall(game,cell,50,{}),false);
 assert.equal(cell.hp,400);
 assert.equal(abilities.survivorHitIceWall(game,cell,100,basic),true);
 assert.equal(cell.hp,300);
 assert.equal(abilities.survivorHitIceWall(game,cell,300,basic),true);
 assert.equal(cast(),true);
 assert.equal(abilities.survivorHitIceWall(game,cell,100,basic),false);
 assert.equal(walk.survivorIceWalls.get(44).hp,400);
 assert.equal(abilities.survivorIceWallTargetAllowed({skillKey:'TEST',targetMode:'all',targetTrap:true}),true);
});

 test('Ice Wall visuals follow live cell identity and map lifetime',()=>{
 const queue=[],effects=[],walk={mask:new Uint8Array(100).fill(1),cellOf:(x,y)=>Math.floor(y/32)*10+Math.floor(x/32),lineClear:()=>true};
 const game={walk,player:{x:16,y:144},enemiesInRadius:()=>[],schedule:(_d,fn)=>queue.push(fn),survivorCreateIceWallFx:(x,y)=>({x,y,update:()=>false}),addFx:fx=>effects.push(fx)};
 const cast=()=>abilities.survivorIceWallCast(game,{id:'ro_wz_icewall'},renewal.ro_wz_icewall,{x:144,y:144},1);
 assert.equal(cast(),true);
 assert.equal(effects.length,5);
 const middle=effects.find(fx=>fx.y===144);
 const neighbor=effects.find(fx=>fx.y===112);
 assert.equal(middle.update(16),false);
 assert.equal(abilities.survivorDamageIceWall(game,44,400),true);
 assert.equal(middle.update(16),true);
 assert.equal(neighbor.update(16),false);
 assert.equal(cast(),true);
 assert.equal(middle.update(16),true);
 assert.equal(effects.at(-1).update(16),false);
 game.walk={};
 assert.equal(neighbor.update(16),true);
 assert.equal(effects.at(-1).update(16),true);
});

 test('Hammer Fall applies delayed non-damaging stun to unique original area targets',()=>{
 const target={x:0,y:0},corner={x:80,y:80},outside={x:81,y:0},dead={x:0,y:0,dead:true},dying={x:0,y:5};
 const queue=[],status=[];
 const game={time:0,enemiesInRadius:()=>[target,target,corner,outside,dead,dying],schedule:(delay,fn)=>queue.push({delay,fn}),applyStatus:(enemy,hit)=>status.push({enemy,hit}),damageEnemy:()=>{throw Error('Hammer Fall must not damage');}};
 for(const rank of [1,2,3,4,5]){
   dying.dead=false;
   assert.equal(abilities.survivorHammerFallCast(game,{id:'ro_bs_hammerfall'},renewal.ro_bs_hammerfall,target,rank),true);
   assert.equal(queue.length,1);
   assert.equal(queue[0].delay,1);
   assert.equal(status.length,0);
   dying.dead=true;queue.shift().fn();
   assert.equal(status.length,2);
   assert.equal(status[0].enemy,target);assert.equal(status[1].enemy,corner);
   assert.equal(status[0].hit.stun,4.5);
   assert.equal(status[0].hit.stunChance,(20+10*rank)/100);
   status.length=0;
 }
 assert.equal(abilities.survivorRenewalAllowed('ro_bs_hammerfall'),true);
 assert.equal(abilities.survivorAutomaticSupport('ro_bs_hammerfall'),true);
 assert.equal(abilities.survivorAttackCard('ro_bs_hammerfall'),false);
});

 test('Hammer Fall formal support factory respects weapon types, range and pending cast',()=>{
 const id='ro_bs_hammerfall',w=registry[id].create(),queue=[],status=[];
 const near={x:30,y:0},far={x:33,y:0};
 const game={state:'playing',time:0,player:{x:0,y:0},stats:{},priorityEnemies:()=>[far,near],enemiesInRadius:()=>[near],schedule:(delay,fn)=>queue.push(fn),applyStatus:(e,h)=>status.push(h)};
 w.survivorBaseRank=5;
 assert.equal(registry[id].weapons.includes('도끼'),true);
 assert.equal(registry[id].weapons.includes('활'),false);
 assert.equal(w.reach(game),32);
 assert.equal(w.aim(game).e,near);
 assert.equal(w.fire(game,w.aim(game)),true);
 assert.equal(w.aim(game),null);
 assert.equal(w.fire(game,{e:near}),false);
 queue.shift()();
 assert.equal(status.length,1);
 assert.equal(status[0].stunChance,.7);
 assert.equal(w.aim(game).e,near);
});

 test('Blacksmith Renewal modifiers retain separate weapon, mastery, ratio and resistance stages',()=>{
 const ranks={hiltBinding:1,weaponResearch:10,skinTemper:5,adrenaline:5,weaponPerfection:5,overthrust:5,maximize:5};
 const m=renewalBlacksmithModifiers(ranks,'1hAxe');
 assert.equal(m.str,1);assert.equal(m.masteryAtk,4);assert.equal(m.cartRevolutionMasteryAtk,0);
 assert.equal(m.weaponAtk,20);assert.equal(m.hitRateBonusPercent,20);
 assert.equal(m.neutralResistance,5);assert.equal(m.fireResistance,25);
 assert.deepEqual(m.adrenaline,{skillRate:40,durationMs:165000});
 assert.deepEqual(m.weaponPerfection,{ignoreSizeFix:true,durationMs:55000});
 assert.deepEqual(m.overthrust,{skillRatioPoints:25,durationMs:110000});
 assert.deepEqual(m.maximize,{useMaximumWeaponRoll:true,originalSpIntervalMs:5000});
 assert.equal(renewalBlacksmithModifiers(ranks,'Bow').adrenaline,null);
 assert.equal(renewalBlacksmithModifiers().maximize,null);
 assert.equal(renewalBlacksmithModifiers({weaponResearch:99,skinTemper:-1}).weaponAtk,20);
 assert.equal(renewalBlacksmithModifiers({weaponResearch:99,skinTemper:-1}).fireResistance,0);
});

 test('Renewal weapon component preserves original variance, maximum and size stage',()=>{
 const w={itemAtk:100,statusWeaponAtk:100,weaponLevel:4,primaryStat:100,sizeRate:75};
 const low=renewalWeaponAttackComponent(w,()=>0),high=renewalWeaponAttackComponent(w,()=>.999999);
 assert.equal(low.min,130);assert.equal(low.max,170);assert.equal(low.damage,97);assert.equal(high.damage,127);
 assert.equal(renewalWeaponAttackComponent({...w,maximize:true},()=>0).damage,127);
 assert.equal(renewalWeaponAttackComponent({...w,critical:true,ignoreSize:true},()=>0).damage,170);
 assert.equal(renewalWeaponAttackComponent({...w,maximize:true,overrefine:10,weaponDamageRate:20},()=>0).damage,153);
 assert.equal(renewalResearchHitChance(200,150,10),.6);
 assert.equal(renewalResearchHitChance(200,150,0),.5);
 assert.equal(renewalResearchHitChance(300,150,10),1);
 assert.equal(renewalWeaponAttackComponent({...w,itemAtk:-1}),null);
});

 test('Renewal original weapon catalog and size overrides use exact IDs',()=>{
 const items=read('./survivor-renewal-drop-items.json').items;
 const weapons=renewalWeaponCatalog(items);
 const starters=renewalWeaponCatalog({});
 assert.deepEqual([...starters.values()].filter(row=>row.Locations.Both_Hand).map(row=>row.Id),[1701,13101]);
 for(const [id,row] of starters){
   assert.deepEqual(row.Jobs,weapons.get(id).Jobs);
   assert.deepEqual(row.Locations,weapons.get(id).Locations);
 }
 assert.equal(weapons.size,431);
 assert.equal(weapons.get(13158).SubType,"Gatling");
 assert.equal(weapons.get(13160).SubType,"Grenade");
 for(const id of [1101,1201,1301,1501,1601,1701,13101]){
   assert.equal(weapons.get(id).EquipLevelMin,1);
   assert.equal(weapons.get(id).WeaponLevel,1);
 }
 assert.equal(weapons.get(13101).originalEquipLevelMin,10);
 assert.equal(weapons.get(1601).MagicAttack,30);
 assert.equal(weapons.get(1102).EquipLevelMin,2);
 assert.equal(renewalWeaponSizeRate('Knuckle','Large'),75);
 assert.equal(renewalWeaponSizeRate('Whip','Large'),75);
 assert.equal(renewalWeaponSizeRate('1hAxe','Small'),50);
 assert.equal(renewalWeaponSizeRate('Dagger','Large'),50);
 assert.equal(renewalWeaponSizeRate('unknown','Large'),null);
 assert.equal(renewalWeaponSizeRate('Dagger','unknown'),null);
 assert.equal(renewalWeaponCatalog(items).get(1501).originalEquipLevelMin,2);
});

 test('Renewal refine bonuses and Survivor quality remain independent',()=>{
 const item={Type:'Weapon',SubType:'1hSword',Attack:100,MagicAttack:20,WeaponLevel:4};
 const white=renewalEquippedWeaponStats(item,{quality:0,refine:10});
 const red=renewalEquippedWeaponStats(item,{quality:4,refine:10});
 assert.equal(white.itemAtk,100);assert.equal(red.itemAtk,115);
 assert.equal(red.itemMatk,23);assert.equal(red.refineAtk,70);assert.equal(red.refineMatk,70);
 assert.equal(red.overrefine,84);assert.equal(white.overrefine,red.overrefine);
 assert.equal(renewalEquippedWeaponStats({...item,SubType:'Bow'},{refine:10}).refineMatk,0);
 assert.equal(renewalEquippedWeaponStats({...item,WeaponLevel:5},{refine:10}).patk,20);
 assert.equal(renewalRefineBonus('Weapon',4,16).bonus,160);
 assert.equal(renewalRefineBonus('Weapon',4,0).bonus,0);
 assert.equal(renewalRefineBonus('Weapon',4,21),null);
 assert.equal(renewalQualityBase(100,5),null);
 assert.equal(renewalArmorRefineDefense([{level:2,refine:2},{level:2,refine:2}]),5);
});

test("R smith rates, protected costs, failure and hard batch caps",()=>{
 for(const [group,count] of [["Weapon",5],["Armor",2]])for(let level=1;level<=count;level++){
  for(let current=0;current<20;current++){
   const base=renewalRefineQuote(group,level,current);
   const normal=survivorSmithQuote(group,level,current,false),safe=survivorSmithQuote(group,level,current,true);
   assert.equal(normal.percent,Math.round(base.rate*10000)/100);
   assert.equal(safe.percent,normal.percent);
   assert.equal(safe.quantity,current>=4&&safe.percent<100?current-2:1);
   assert.equal(normal.quantity,1);
   assert.ok(renewalRefineBonus(group,level,current+1));
  }
  assert.equal(survivorSmithQuote(group,level,20,true),null);
 }
 assert.equal(survivorSmithQuote("Weapon",4,19,true).percent,5);
 assert.equal(survivorSmithQuote("Weapon",1,19,true).percent,15);
 assert.equal(survivorSmithQuote("Armor",1,4,true).percent,60);
 const batch=(opts={})=>runSmithBatch({current:4,target:20,limit:100,materials:{1011:1000,984:2000},
  quote:r=>survivorSmithQuote("Weapon",4,r,true),ore:984,rng:()=>.99,...opts});
 assert.deepEqual(batch(),{refine:4,tries:100,wins:0,spent:{984:200},destroyed:false,reason:"limit"});
 assert.equal(batch({limit:101}),null);assert.equal(batch({limit:0}),null);
 assert.equal(batch({target:21}),null);assert.equal(batch({limit:1.1}),null);
 const partial={984:1};
 const buy=batch({materials:partial,unitPrice:350,zeny:1049});
 assert.deepEqual([buy.tries,buy.cost,buy.bought,buy.reason,partial],[1,350,1,"zeny",{}]);
 const short={984:1};
 assert.equal(batch({materials:short,unitPrice:350,zeny:349}).tries,0);
 assert.equal(short[984],1);
 const exact=batch({materials:{984:2},unitPrice:350,zeny:1050,rng:()=>0,target:6});
 assert.deepEqual([exact.refine,exact.cost,exact.bought,exact.reason],[6,1050,3,"target"]);
 assert.equal(batch({materials:{},unitPrice:350,zeny:700,limit:1}).cost,700);
 const scarce={984:3,1011:999};
 assert.equal(batch({materials:scarce}).tries,1);assert.deepEqual(scarce,{984:1,1011:999});
 assert.deepEqual(batch({rng:()=>0}),{refine:20,tries:16,wins:16,spent:{984:152},destroyed:false,reason:"target"});
 assert.equal(batch({target:9,rng:()=>0}).tries,5);
 const unguarded=r=>survivorSmithQuote("Weapon",4,r,false);
 assert.equal(batch({quote:unguarded}).destroyed,true);
 assert.equal(batch({current:10,limit:1,quote:unguarded}).refine,7);
 assert.equal(batch({current:19,materials:{984:16}}).tries,0);
 assert.equal(batch({current:20}).tries,0);
});

test("free class, quest and spirit skills use no points and recheck prerequisites",()=>{
 const tree=survivorSkillTree;
 const old={job:"swordsman",jobLevel:2,roSkills:{auto_berserk:1}};
 assert.equal(inheritedSkills(old,tree).ro_sm_fatalblow,1);
 assert.ok(learnJobSkill(tree,old,"SM_BASH",1));
 assert.equal(learnJobSkill(tree,old,"SM_AUTOBERSERK",0),null);
 const k={job:"knight",jobLevel:1,roSkills:{ro_sl_knight:2}};
 assert.equal(inheritedSkills(k,tree).ro_sl_knight,5);
 assert.equal(inheritedSkills(k,tree).ro_kn_onehand,undefined);
 assert.equal(inheritedSkills({...k,roSkills:{ro_kn_twohandquicken:10}},tree).ro_kn_onehand,1);
 assert.equal(inheritedSkills({...k,job:"mage",roSkills:{}},tree).ro_sl_knight,undefined);
 assert.equal(inheritedSkills({job:"hunter",jobProgress:{archer:{skills:{double_strafe:10}}}},tree).beast_strafing,1);
 assert.equal(inheritedSkills({job:"blacksmith",roSkills:{ro_bs_adrenaline:5}},tree).ro_bs_adrenaline2,1);
});
test('Survivor affixes use unique six-stat keys and quality-specific counts',()=>{
 const counts=[1,1,1,2,3],min=[1,1,2,3,4],max=[1,2,3,4,5];
 for(let q=0;q<5;q++){
  const low=renewalRollAffixes(q,()=>0),high=renewalRollAffixes(q,()=>.999999);
  assert.equal(low.length,counts[q]);assert.equal(new Set(low.map(x=>x.stat)).size,counts[q]);
  assert.ok(low.every(x=>x.value===min[q]));assert.ok(high.every(x=>x.value===max[q]));
  assert.equal(Object.values(renewalAffixStats(high,q)).reduce((a,b)=>a+b,0),counts[q]*max[q]);
 }
 assert.equal(renewalAffixStats([{stat:'atk',value:1}],0),null);
 assert.equal(renewalAffixStats([{stat:'str',value:4},{stat:'str',value:4}],3),null);
 assert.equal(renewalAffixStats([{stat:'str',value:99}],0),null);
 assert.equal(renewalRollAffixes(5),null);
});

test('Original card parser preserves distinct effect types and unsupported conditions',()=>{
 const records=Object.values(read('./survivor-renewal-drop-items.json').items).filter(x=>x.Type==='Card');
 const card=id=>renewalCardEffects(records.find(x=>x.Id===id));
 assert.equal(new Set(records.map(row=>row.Id)).size,records.length);
 for(const id of [4008,4015,4023,4029,4075,4114,4178,4179,4183,4291,4292,4314,4328,300297])
  assert.ok(card(id),`Missing original effect data for open card ${id}`);
 assert.equal(card(4008).effects.baseAtk,10);
 assert.equal(card(4075).indexed.resistStatus.Stone,2000);
 assert.equal(card(4114).flags.defenseElement,'Poison');
 assert.equal(card(4314).indexed.resistRace.Formless,30);
 assert.deepEqual(card(4091).effects,{str:1,critical:4});
 assert.equal(card(4001).effects.luk,2);
 assert.equal(card(4001).effects.perfectFlee,1);
 assert.equal(card(4035).indexed.damageRace.DemiHuman,20);
 assert.equal(card(4035).indexed.damageRace.Player_Human,20);
 assert.equal(card(4105).indexed.resistStatus.Freeze,10000);
 assert.equal(card(4105).indexed.resistElement.Water,5);
 assert.equal(card(4102).indexed.resistElement.Ghost,-50);
 assert.equal(card(4047).flags.defenseElement,'Ghost');
 assert.equal(card(4137).flags.noSizeFix,true);
 assert.equal(card(4040).skills.AL_TELEPORT,1);
 assert.equal(card(4159).complete,false);
 assert.equal(card(4159).effects.flee,undefined);
 assert.equal(card(4159).effects.agi,2);
 assert.equal(card(4212).complete,false);
 assert.equal(card(4128).effects.magicImmunity,100);
 for(const row of records)assert.ok(renewalCardEffects(row),row.Name);
});

test('original card flat derived stats stack in Renewal units',()=>{
 const cards=[{Type:'Card',Script:'bonus bHit,20; bonus bFlee,10; bonus bCritical,5; bonus bFlee2,3; bonus bDef,2; bonus bMdef,4;'}, {Type:'Card',Script:'bonus bHit,-5; bonus bFlee,5;'}];
 const bonus=renewalCollectCardFlatBonuses(cards);
 assert.deepEqual(bonus,{hit:15,flee:15,critical:5,perfectFlee:3,def:2,mdef:4,aspdFlat:0,aspdRate:0});
 const stats={str:30,agi:40,vit:20,int:10,dex:50,luk:20};
 const base=baseForCardTest(50,stats,'Bow'),actual=renewalPlayerDerivedStats(50,stats,'Bow',bonus);
 assert.equal(actual.hit,base.hit+15);assert.equal(actual.flee,base.flee+15);
 assert.equal(actual.criticalTenths,base.criticalTenths+50);
 assert.equal(actual.perfectFleeTenths,base.perfectFleeTenths+30);
 assert.equal(actual.hardDef,2);assert.equal(actual.hardMdef,4);
 assert.equal(actual.softDef,base.softDef);assert.equal(actual.softMdef,base.softMdef);
 assert.equal(renewalPlayerDerivedStats(50,stats,'Bow',{hit:-9999}).hit,0);
});

import {renewalWeaponHitResult} from './survivor-renewal-stats.mjs';
test('Renewal weapon accuracy rolls only once and critical bypasses flee',()=>{
 const attacker={hit:180},defender={flee:130};
 assert.equal(renewalWeaponHitResult(attacker,defender,{roll:.49}),true);
 assert.equal(renewalWeaponHitResult(attacker,defender,{roll:.5}),false);
 assert.equal(renewalWeaponHitResult(attacker,defender,{roll:.99,critical:true}),true);
 assert.equal(renewalWeaponHitResult(attacker,defender,{roll:.99,ignoreFlee:true}),true);
 assert.equal(renewalWeaponHitResult({},defender,{roll:.1}),null);
 assert.equal(renewalWeaponHitResult({hit:0},defender,{roll:.049}),true);
 assert.equal(renewalWeaponHitResult({hit:0},defender,{roll:.05}),false);
});

import {renewalDefenseDamage} from './survivor-renewal-stats.mjs';
test('Renewal ordinary defense applies hard ratio before soft subtraction',()=>{
 const target={hardDef:100,softDef:20,hardMdef:100,softMdef:10};
 assert.equal(renewalDefenseDamage(1000,target,'weapon'),800);
 assert.equal(renewalDefenseDamage(1000,target,'weapon',{flatWeaponDef:true}),880);
 assert.equal(renewalDefenseDamage(1000,target,'weapon',{flatWeaponDef:true,penetration:50}),930);
 assert.equal(renewalDefenseDamage(1000,target,'weapon',{flatWeaponDef:true,ignoreDefense:true}),1000);
 assert.equal(renewalDefenseDamage(1000,target,'magic',{flatWeaponDef:true}),540);
 assert.equal(renewalDefenseDamage(1000,target,'magic'),540);
 assert.equal(renewalDefenseDamage(1000,target,'magic',{ignoreDefense:true}),1000);
 assert.equal(renewalDefenseDamage(1,target,'weapon'),1);
 assert.equal(renewalDefenseDamage(0,target,'weapon'),0);
 assert.equal(renewalDefenseDamage(1000,{},'magic'),null);
 assert.equal(renewalDefenseDamage(1000,target,'fixed'),null);
});

import {renewalNormalAttackAvoidance} from './survivor-renewal-stats.mjs';
test('normal attacks check perfect dodge even against critical before ordinary flee',()=>{
 const attacker={hit:200},defender={flee:150,perfectFleeTenths:30};
 assert.equal(renewalNormalAttackAvoidance(attacker,defender,{luckyRoll:.029,hitRoll:0,critical:true}),'lucky');
 assert.equal(renewalNormalAttackAvoidance(attacker,defender,{luckyRoll:.03,hitRoll:.49}),'hit');
 assert.equal(renewalNormalAttackAvoidance(attacker,defender,{luckyRoll:.03,hitRoll:.5}),'miss');
 assert.equal(renewalNormalAttackAvoidance(attacker,defender,{luckyRoll:.03,hitRoll:.99,critical:true}),'hit');
 assert.equal(renewalNormalAttackAvoidance(attacker,{}, {luckyRoll:0,hitRoll:0}),null);
});

import {renewalMonsterAttackRoll} from './survivor-renewal-stats.mjs';
test('original monster attack rolls preserve physical base ATK and separate MATK',()=>{
 const stats={statusAtk:30,weaponAtkMin:80,weaponAtkMax:120,matkMin:50,matkMax:90};
 assert.equal(renewalMonsterAttackRoll(stats,'weapon',0),110);
 assert.equal(renewalMonsterAttackRoll(stats,'weapon',.999999),149);
 assert.equal(renewalMonsterAttackRoll(stats,'magic',0),50);
 assert.equal(renewalMonsterAttackRoll(stats,'magic',.999999),89);
 assert.equal(renewalMonsterAttackRoll({...stats,weaponAtkMax:80},'weapon',.5),110);
 assert.equal(renewalMonsterAttackRoll(stats,'weapon',1),null);
 assert.equal(renewalMonsterAttackRoll({},'magic',0),null);
});

import {renewalScaledMonsterNormalAttack} from './survivor-renewal-stats.mjs';
test('original monster normal attack retains existing instance scaling exactly once',()=>{
 const stats={statusAtk:30,weaponAtkMin:80,weaponAtkMax:120};
 assert.equal(renewalScaledMonsterNormalAttack(stats,100,100,0),110);
 assert.equal(renewalScaledMonsterNormalAttack(stats,100,150,0),165);
 assert.equal(renewalScaledMonsterNormalAttack(stats,100,300,.999999),447);
 assert.equal(renewalScaledMonsterNormalAttack(stats,100,0,0),0);
 assert.equal(renewalScaledMonsterNormalAttack(stats,0,100,0),null);
 assert.equal(renewalScaledMonsterNormalAttack(stats,100,100,1),null);
});

import {renewalEquippedWeaponRoll} from './survivor-renewal-stats.mjs';
test('equipped weapon roll selects primary stat and applies size only to weapon component',()=>{
 const item={Type:'Weapon',SubType:'Dagger',Attack:100,WeaponLevel:1};
 const stats={str:40,dex:100};
 const small=renewalEquippedWeaponRoll(item,{quality:0,refine:0},stats,'Small',{critical:true},()=>0);
 const large=renewalEquippedWeaponRoll(item,{quality:0,refine:0},stats,'Large',{critical:true},()=>0);
 assert.equal(small.damage,125);assert.equal(large.damage,62);
 assert.equal(renewalEquippedWeaponRoll(item,{quality:0,refine:0},stats,'Large',{critical:true,ignoreSize:true},()=>0).damage,125);
 assert.equal(renewalEquippedWeaponRoll({...item,SubType:'Bow'},{quality:0,refine:0},stats,'Small',{critical:true},()=>0).damage,155);
 assert.equal(renewalEquippedWeaponRoll(item,{quality:0,refine:0},stats,'unknown',{},()=>0),null);
});

test('blacksmith weapon buffs are support-only and expire without persisting weapon flags',()=>{
 for(const [id,key] of [['weapon_perfection','renewalIgnoreSize'],['ro_bs_maximize','renewalMaximize']]){
  assert.equal(abilities.survivorAutomaticSupport(id),true);
  assert.equal(abilities.survivorAttackCard(id),false);
  const timers=[];
  const game={time:0,stats:{ext:{renewalLoadout:{mainWeapon:{itemId:1101}}}},loadout:{survivorSupportRanks:{[id]:5}},addBuff(){},recomputeStats(){},schedule(seconds,fn){timers.push([seconds,fn])}};
  const weapon={id,rank:5,survivorBaseRank:5};
  assert.equal(abilities.survivorRenewalSupport(game,weapon,renewal[id],{}),true);
  const active={ext:{}};abilities.survivorRenewalStats(game,active);assert.equal(active.ext[key],true);
  game.time=10;timers[0][1]();const expired={ext:{}};abilities.survivorRenewalStats(game,expired);assert.equal(expired.ext[key],undefined);
 }
});

test('blacksmith hilt and research retain distinct passive fields',()=>{
 const stats={str:30,atk:100,ext:{}};
 abilities.survivorRenewalPassive(stats,1,renewal.ro_bs_hiltbinding);
 abilities.survivorRenewalPassive(stats,10,renewal.ro_bs_weaponresearch);
 assert.equal(stats.str,31);assert.equal(stats.atk,100);
 assert.equal(stats.ext.renewalHiltBinding,1);assert.equal(stats.ext.renewalWeaponResearch,10);
 for(const id of ['ro_bs_hiltbinding','ro_bs_weaponresearch']){
  assert.equal(registry[id].kind,'passive');assert.equal(abilities.survivorAttackCard(id),false);
 }
 assert.equal(renewalResearchHitChance(200,150,10),.6);
});

test('blacksmith remaining combat skills retain weapon restrictions and independent buff values',()=>{
 const timers=[];
 const game={time:0,stats:{ext:{renewalLoadout:{mainWeapon:{itemId:1301},complete:true,weaponType:'1hAxe'}}},loadout:{survivorSupportRanks:{ro_bs_adrenaline:5,ro_bs_overthrust:5}},addBuff(){},recomputeStats(){},schedule(seconds,fn){timers.push([seconds,fn])}};
 for(const id of ['ro_bs_adrenaline','ro_bs_overthrust']){
  assert.equal(abilities.survivorAutomaticSupport(id),true);
  assert.equal(abilities.survivorAttackCard(id),false);
  assert.equal(abilities.survivorRenewalSupport(game,{id,rank:5,survivorBaseRank:5},renewal[id],{}),true);
 }
 const stats={ext:{}};abilities.survivorRenewalStats(game,stats);
 assert.equal(stats.ext.renewalAdrenaline,5);assert.equal(stats.ext.renewalOverthrust,25);
 game.stats.ext.renewalLoadout.weaponType='Bow';
 assert.equal(abilities.survivorRenewalSupport(game,{id:'ro_bs_adrenaline',rank:5,survivorBaseRank:5},renewal.ro_bs_adrenaline,{}),false);
 abilities.survivorRenewalPassive(stats,5,renewal.ro_bs_skintemper);assert.equal(stats.ext.renewalSkinTemper,5);
 game.time=10;for(const [,fn] of timers)fn();const expired={ext:{}};abilities.survivorRenewalStats(game,expired);assert.equal(expired.ext.renewalAdrenaline,undefined);assert.equal(expired.ext.renewalOverthrust,undefined);
});

import {renewalAspdInterval} from './survivor-renewal-stats.mjs';
test('ASPD 193 caps basic attack interval independently of simulation speed',()=>{
 assert.equal(renewalAspdInterval(193),.14);
 assert.equal(renewalAspdInterval(200),.14);
 assert.equal(renewalAspdInterval(190),.2);
 assert.ok(Math.abs(3/renewalAspdInterval(193)-21.428571428571427)<1e-9);
});

import {renewalBaseAspd} from './survivor-renewal-stats.mjs';
test('pinned job ASPD covers all supported jobs and original stat and equipment penalties',()=>{
 const table=read('./survivor-renewal-aspd.json').jobs;
 assert.deepEqual(Object.keys(table).sort(),[...Object.keys(survivorSkillCatalog.byJob),...Object.values(aspdRoutes).flat(),"druid","gypsy","high_priest","clown","professor","whitesmith"].sort());
 for(const [base,[third,fourth]] of Object.entries(aspdRoutes)){
   assert.deepEqual(table[third],table[fourth]);
   assert.ok(Number.isFinite(table[base==="ninja_f"?"ninja":base].Fist));
 }
 const stats={agi:100,dex:100};
 const speed=(j,w,opt)=>renewalEquipmentAspd(renewalBaseAspd(table,j,w,stats,opt));
 assert.equal(speed("swordsman","1hSword"),177.13);
 assert.equal(speed("swordsman","1hSword",{shield:true}),172.13);
 assert.equal(speed("assassin","Dagger",{offhand:"Dagger"}),168.92);
 assert.equal(speed("archer","Bow"),176.05);
 assert.equal(speed("archer","Bow",{skillRate:10}),178.45);
 assert.equal(speed("abyss_chaser","Dagger"),178.56);
 assert.equal(speed("abyss_chaser","Dagger",{skillRate:10}),180.71);
 assert.equal(speed("abyss_chaser","Dagger",{shield:true}),174.56);
 assert.equal(speed("shadow_cross","Dagger",{offhand:"Dagger"}),175.33);
 assert.equal(renewalBaseAspd(table,'mage','Bow',stats),null);
 assert.equal(renewalBaseAspd(table,'unknown','Fist',stats),null);
});

import {renewalAttackRecoveryReady,renewalCommitAttackRecovery,renewalRestoreAttackRecovery,renewalSaveWeaponCooldown,renewalRestoreWeaponCooldown} from './survivor-renewal-stats.mjs';

test("battle save preserves required attack recovery and independent cooldowns",()=>{
 const original={time:10};
 assert.equal(renewalCommitAttackRecovery(original,.14,.5),true);
 const bash={timer:1.2,cdTotal:2,waiting:false};
 const saved=JSON.parse(JSON.stringify({
  time:10.25, readyAt:original.survivorAttackReadyAt, supportReadyAt:10.8, ...renewalSaveWeaponCooldown(bash),
 }));
 const resumed={time:saved.time};
 renewalRestoreAttackRecovery(resumed,saved.readyAt,saved.supportReadyAt);
 assert.equal(resumed.survivorSupportReadyAt,10.8);
 const weapon={timer:0,cdTotal:0,waiting:true};
 renewalRestoreWeaponCooldown(weapon,saved);
 assert.deepEqual(weapon,bash);
 assert.equal(renewalAttackRecoveryReady(resumed),false);
 resumed.time=10.5;
 assert.equal(renewalAttackRecoveryReady(resumed),true);
 assert.equal(weapon.timer,1.2);
 assert.deepEqual(renewalSaveWeaponCooldown({...bash,waiting:true}),{});
 assert.deepEqual(renewalSaveWeaponCooldown({...bash,casting:{}}),{});
 renewalRestoreAttackRecovery(resumed,undefined);
 assert.equal(resumed.survivorSupportReadyAt,0);
 assert.equal(renewalAttackRecoveryReady(resumed),true);
 renewalRestoreWeaponCooldown(weapon,{survivorCooldownLeft:3,survivorCooldownTotal:2});
 assert.deepEqual(weapon,bash);
});
test('independent action speed scales the recovery floor once and never scales skill delay',()=>{
 for(const speed of [1,1.15,1.1875,1.24]){
  const interval=renewalAspdInterval(193)/1.5/speed;
  // Fractional frames must not compound or erase haste on consecutive basics.
  const stream={time:0,survivorWeaponStep:1/60};
  let hits=0;
  for(let tick=0;tick<3600;tick++){
   stream.time=tick/60;
   if(renewalCommitAttackRecovery(stream,interval,0,true,speed))hits++;
  }
  assert.equal(hits,1+Math.floor(stream.time/interval));
  for(const basic of [false,true]){
   const g={time:0};
   assert.ok(renewalCommitAttackRecovery(g,interval,0,basic,speed));
   assert.equal(g.survivorAttackReadyAt,interval);
   g.time=interval;
   assert.ok(renewalCommitAttackRecovery(g,interval,.5,basic,speed));
   assert.equal(g.survivorAttackReadyAt,interval+.5);
   const slow={time:0};
   assert.ok(renewalCommitAttackRecovery(slow,.3/speed,0,basic,speed));
   assert.equal(slow.survivorAttackReadyAt,.3/speed);
  }
 }
});
test('shared attack recovery rejects simultaneous attacks and respects simulation clock',()=>{
 const game={time:0};
 assert.equal(renewalCommitAttackRecovery(game,.2),true);
 assert.equal(renewalCommitAttackRecovery(game,.2),false);
 game.time=.19;assert.equal(renewalAttackRecoveryReady(game),false);
 game.time=.2;assert.equal(renewalCommitAttackRecovery(game,.01),true);
 game.time=.293;assert.equal(renewalAttackRecoveryReady(game),false);
 game.time=.294;assert.equal(renewalAttackRecoveryReady(game),true);
 game.time=.34;assert.equal(renewalCommitAttackRecovery(game,.14,.5),true);
 game.time=.839;assert.equal(renewalAttackRecoveryReady(game),false);
 game.time=.84;assert.equal(renewalAttackRecoveryReady(game),true);
});

import {renewalPriorityWeaponUpdate} from './survivor-renewal-stats.mjs';
test('attack skill priority rotates equal skills and allows basic fallback',()=>{
 const game={time:0,basicAttack:'atk_basic',weapons:[]};
 const fired=[],updates=[];
 const make=(id,ready=true)=>({id,ready,update(dt,g){updates.push(id);if(this.ready&&!(id===g.basicAttack&&g.survivorActiveCastPending)&&renewalCommitAttackRecovery(g,.14))fired.push(id)}});
 const basic=make('atk_basic'),first=make('first'),second=make('second');game.weapons=[basic,first,second];
 const isAttack=id=>id==='first'||id==='second';
 renewalPriorityWeaponUpdate(game,.02,isAttack);assert.deepEqual(fired,['first']);assert.deepEqual(updates,['first','second','atk_basic']);
 game.time=.14;renewalPriorityWeaponUpdate(game,.02,isAttack);assert.deepEqual(fired,['first','second']);
 game.time=.28;renewalPriorityWeaponUpdate(game,.02,isAttack);assert.equal(fired.at(-1),'atk_basic');
 first.ready=second.ready=false;first.casting={};game.time=.42;renewalPriorityWeaponUpdate(game,.02,isAttack);assert.equal(fired.length,3);
 assert.equal(game.survivorActiveCastPending,false);
 first.casting=null;game.time=.56;renewalPriorityWeaponUpdate(game,.02,isAttack);assert.equal(fired.length,4);
 // A target out of basic range must not stall ranged skills or lose the next basic turn.
 game.survivorSkillStreak=2;basic.ready=false;first.ready=true;
 game.time=.7;renewalPriorityWeaponUpdate(game,.02,isAttack);assert.equal(fired.at(-1),'first');
 basic.ready=true;game.time=.84;renewalPriorityWeaponUpdate(game,.02,isAttack);assert.equal(fired.at(-1),'atk_basic');
 assert.equal(updates.length,7*game.weapons.length);
});

import {renewalCanUseAttackChannel} from './survivor-renewal-stats.mjs';
test('a single active attack cast owns the channel; support remains independent',()=>{
 const basic={id:'atk_basic'},first={id:'first',casting:{}},second={id:'second'},support={id:'support'};
 const game={time:0,basicAttack:basic.id,weapons:[basic,first,second,support]};
 const isAttack=id=>id==='first'||id==='second';
 assert.equal(renewalCanUseAttackChannel(game,first,isAttack),true);
 assert.equal(renewalCanUseAttackChannel(game,basic,isAttack),false);
 assert.equal(renewalCanUseAttackChannel(game,second,isAttack),false);
 assert.equal(renewalCanUseAttackChannel(game,support,isAttack),true);
 first.casting=null;
 assert.equal(renewalCanUseAttackChannel(game,second,isAttack),true);
 assert.equal(renewalCommitAttackRecovery(game,.2),true);
 assert.equal(renewalCanUseAttackChannel(game,second,isAttack),false);
 game.time=.2;assert.equal(renewalCanUseAttackChannel(game,second,isAttack),true);
});

test('mixed active skills and basics respect ASPD 193 across simulation speeds',()=>{
 for(const speed of [1,2,3]){
  const game={time:0,basicAttack:'atk_basic',weapons:[]};
  const events=[];const isAttack=id=>id==='spell'||id==='strike';
  const make=(id,cd)=>({id,next:0,update(dt,g){if(g.time+1e-9<this.next||!renewalCanUseAttackChannel(g,this,isAttack))return;if(renewalCommitAttackRecovery(g,.14)){events.push({id,time:g.time});this.next=g.time+cd;}}});
  game.weapons=[make('atk_basic',0),make('spell',1),make('strike',.7)];
  for(let frame=0;frame<600;frame++){game.time=frame*speed/60;renewalPriorityWeaponUpdate(game,speed/60,isAttack);}
  for(let i=1;i<events.length;i++)assert.ok(events[i].time-events[i-1].time>=.14-1e-9);
  assert.ok(events.length<=Math.floor((599*speed/60)/.14)+1);
  assert.equal(events[0].id,'spell');
  for(const id of ['atk_basic','spell','strike'])assert.ok(events.some(e=>e.id===id));
 }
});

import {renewalEquipmentAspd} from './survivor-renewal-stats.mjs';
test('original ASPD card modifiers stack before the final 193 cap',()=>{
 const cards=[{Type:'Card',Script:'bonus bAspd,1; bonus bAspdRate,10;'},{Type:'Card',Script:'bonus bAspdRate,5;'}];
 const bonuses=renewalCollectCardFlatBonuses(cards);
 assert.equal(bonuses.aspdFlat,1);assert.equal(bonuses.aspdRate,15);
 assert.equal(renewalEquipmentAspd(175,bonuses.aspdFlat,bonuses.aspdRate),179);
 assert.equal(renewalEquipmentAspd(192,2,20),193);
 assert.equal(renewalEquipmentAspd(175,0,-10),173);
 assert.equal(renewalEquipmentAspd(null),null);
});

import {renewalEquipmentAspdBonuses} from './survivor-renewal-stats.mjs';
test('original equipped gear retains ASPD penalties without executing conditional bonuses',()=>{
 const items=Object.values(read('./survivor-renewal-drop-items.json').items);
 const get=id=>items.find(row=>row.Id===id);
 assert.deepEqual(renewalEquipmentAspdBonuses([get(1371)]),{aspdFlat:0,aspdRate:-40});
 assert.deepEqual(renewalEquipmentAspdBonuses([get(1484)]),{aspdFlat:0,aspdRate:-10});
 assert.deepEqual(renewalEquipmentAspdBonuses([get(1387)]),{aspdFlat:0,aspdRate:0});
 assert.equal(renewalEquipmentAspd(175,0,-40),167);
});

test("Sonic Blow uses one aggregate damage event with HP threshold and one stun roll",()=>{
 const mob={x:40,y:0,hp:500,maxHp:1000,def:{}};
 const full=cast("sonic_blow",10,{enemies:[mob]});
 assert.equal(full.length,1);
 assert.equal(full[0].damage,1200);
 assert.equal(full[0].effect.stunChance,.3);
 assert.equal(full[0].effect.stun,4.5);
 mob.hp=499;
 assert.equal(cast("sonic_blow",10,{enemies:[mob]})[0].damage,1800);
 assert.equal(cast("sonic_blow",1,{enemies:[mob]})[0].damage,450);
 assert.equal(renewal.sonic_blow.hits,-8);
 assert.equal(renewal.sonic_blow.cd,1000);
 assert.ok(registry.sonic_blow.weapons.includes("카타르"));
});
test("Charge Attack moves toward the target through the map collision resolver", () => {
 const target = {x: 120, y: 160, def: {}};
 for (const [landing, expected] of [[null, {x: 105.6, y: 140.8}], [[30, 40], {x: 30, y: 40}]]) {
  const player = {x: 0, y: 0};
  let calls = 0;
  const walk = {resolveSwept(x, y, destX, destY) {
   calls++;
   assert.deepEqual([x, y], [0, 0]);
   assert.ok(Math.abs(Math.hypot(target.x - destX, target.y - destY) - 24) < 1e-8);
   return landing ?? [destX, destY];
  }};
  const hits = cast("charge_attack", 1, {enemies: [target], player, walk});
  assert.equal(calls, 1);
  assert.ok(Math.hypot(player.x - expected.x, player.y - expected.y) < 1e-8);
  assert.equal(hits.length, 1);
  assert.equal(hits[0].enemy, target);
 }
});

test("Sand Attack has Earth element and original blind chance and duration",()=>{
 const mob={x:40,y:0,def:{}};
 const impacts = [];
 const previous = scope.coffeePlayImpact;
 let hits;
 try {
  scope.coffeePlayImpact = (_game, target, asset) => impacts.push([target, asset]);
  hits = cast("sand_attack", 1, {enemies: [mob]});
 } finally {
  scope.coffeePlayImpact = previous;
 }
 assert.deepEqual(impacts, [[mob, "str_dust"]]);
 assert.equal(hits.length,1);
 assert.equal(hits[0].damage,130);
 assert.equal(hits[0].effect.element,"earth");
 assert.equal(hits[0].effect.blindChance,.2);
 assert.equal(hits[0].effect.blind,18);
});

test("learned Bash and Double Strafe qualify for combat and hit without an explicit aim",()=>{
 for(const [job,key,id,weaponType,count,amount] of [
  ["swordsman","SM_BASH","bash","검",1,130],
  ["archer","AC_DOUBLE","double_strafe","활",2,100],
 ]){
  const character=learnJobSkill(survivorSkillTree,{job,jobLevel:11},key,1);
  assert.ok(character,id);
  const saved=JSON.parse(JSON.stringify(character));
  const ranks=abilities.survivorConfiguredAttackRanks(saved,weaponType,false);
  assert.equal(ranks[id],1,id);
  if(job==="archer")assert.equal(abilities.survivorConfiguredAttackRanks(saved,"단검",false)[id],undefined);

  const weapon=registry[id].create(),target={x:40,y:0,def:{}},hits=[];
  weapon.mod=()=>({dmg:0,reach:0,hit:{}});
  const game={time:0,zeny:1000,loadout:{survivorAttackRanks:ranks},player:{x:0,y:0},stats:{atk:100,matk:100},priorityEnemies:()=>[target],fxRoom:()=>false,schedule:(_delay,fn)=>fn(),damageEnemy:(enemy,damage)=>hits.push({enemy,damage})};
  assert.equal(weapon.fire(game),true,id);
  assert.equal(weapon.shot.e,target,id);
  assert.equal(hits.length,count,id);
  assert.ok(hits.every(h=>h.enemy===target&&h.damage===amount),id);
  game.priorityEnemies=()=>[];
  assert.equal(weapon.fire(game),false,id);
  assert.equal(weapon.fire(game,{e:target}),true,id+" explicit cast target");
 }
});

test("Rogue can cast one copied cross-job attack at its saved rank",()=>{
 const rogue={job:"rogue",jobLevel:50,roSkills:{ro_rg_plagiarism:4}};
 const copied=selectPlagiarism(rogue,"bash",renewal);
 const saved=JSON.parse(JSON.stringify(copied));
 const ranks=abilities.survivorConfiguredAttackRanks(saved,"단검",false);
 const inherited={sand_attack:1,throw_stone:1};
 assert.deepEqual({...ranks},{...inherited,bash:4});
 assert.ok(!abilities.survivorJobPool("rogue","m").includes("bash"));
 const weapon=registry.bash.create(),target={x:40,y:0,def:{}},hits=[];
 weapon.rank=1;
 weapon.mod=()=>({dmg:0,reach:0,hit:{}});
 const game={time:0,player:{x:0,y:0},stats:{atk:100},loadout:{survivorAttackRanks:ranks},
  priorityEnemies:()=>[target],fxRoom:()=>false,damageEnemy:(enemy,damage)=>hits.push([enemy,damage])};
 assert.equal(weapon.fire(game),true);
 assert.deepEqual(hits,[[target,220]]);
 const archerCopy=selectPlagiarism(saved,"double_strafe",renewal);
 assert.deepEqual({...abilities.survivorConfiguredAttackRanks(archerCopy,"활",false)},{...inherited,double_strafe:4});
 assert.deepEqual({...abilities.survivorConfiguredAttackRanks(archerCopy,"단검",false)},inherited);
 assert.equal(abilities.survivorCombatCopyRank(rogue,"ore_discovery"),0);
 assert.equal(selectPlagiarism(rogue,"chain_combo",renewal).plagiarismSkill,"chain_combo");
 assert.deepEqual({...abilities.survivorConfiguredAttackRanks({...saved,plagiarismSkill:"chain_combo"},"단검",false)},{...inherited,chain_combo:4});
});

test("Renewal cards exclude inherited volley, speed, duration and status rolls",()=>{
  const checked=[];
  for(const [id,skill] of Object.entries(renewal)){
    if(!abilities.survivorAttackCard(id)||!registry[id]?.create)continue;
    const weapon=registry[id].create(), aspects=weapon.upgradeAspects();
    checked.push(id);
    assert.ok(aspects.length>0,id);
    assert.ok(aspects.every(key=>["dmg","area","targets","reach","cd"].includes(key)),id);
    assert.equal(aspects.includes("targets"),abilities.survivorMultiTargetSkill(id,skill),id);
    assert.equal(weapon.rollPart(0,undefined,false,Infinity,false,new Set(aspects)),null,id);
    assert.equal(weapon.effects.length,0,id);
    assert.ok(!weapon.dmgSpeed&&!weapon.dmgRider,id);
  }
  assert.ok(checked.length>=100);
  assert.deepEqual([...registry.arrow_shower.create().upgradeAspects()].sort(),["area","cd","dmg"]);
  assert.ok(registry.blitz_beat.create().upgradeAspects().includes("cd"));
});

test("Bolt damage cards preserve elemental hits, priorities and saved upgrades",async()=>{
  const {pickSkillUpgrade,soloBlockedAspects}=await import("./survivor-solo-controls.mjs");
  for(const [id,element] of [["firebolt","fire"],["coldbolt","water"],["lightning","wind"]]){
    const weapon=registry[id].create(),target={x:40,y:0,hp:10000,def:{}},hits=[];
    assert.deepEqual([...weapon.upgradeAspects()].sort(),["area","cd","dmg","targets"],id);
    const offers=["area","dmg"].map(aspect=>({id,upgrade:{aspect,rarity:2,amount:.12}}));
    const pick=pickSkillUpgrade(offers,offers[0],{[id]:{aspects:["dmg","area"]}},[],card=>card.id);
    assert.equal(pick,offers[1]);
    weapon.applyUpgrade(pick.upgrade);
    const restored=registry[id].create();
    restored.loadState(weapon.saveState());
    assert.equal(restored.up.dmg,.12);
    assert.ok(soloBlockedAspects({dmg:1},restored.history).has("dmg"));
    // The unbuilt native fixture still has the pre-Renewal power multiplier.
    restored.dmgScale=1;
    const game={time:0,player:{x:0,y:0},stats:{matk:100,powerMagic:1,skillMagic:1,areaMult:1,ext:{}},
      loadout:{survivorAttackRanks:{[id]:3}},sharedUpgrades:w=>w,buffValue:()=>0,
      skillMod:()=>({dmg:0,targets:0,count:0,area:0,areaRun:0,reach:0,hit:{}}),
      fxRoom:()=>false,schedule:(_,f)=>f(),damageEnemy:(_,n,h)=>hits.push([n,h.survivorRunDamageRate,h.element])};
    assert.equal(restored.fire(game,{e:target}),true,id);
    assert.deepEqual(hits,Array(3).fill([112,1.12,element]),id);
  }
});

test("Arrow Shower restores useful upgrades without obsolete volleys or stale picks",()=>{
  const w=registry.arrow_shower.create();
  const dmg={aspect:"dmg",amount:.2,rarity:0}, count={aspect:"count",amount:3,rarity:0};
  w.applyUpgrade({rarity:0,parts:[count,dmg]});
  const saved=w.saveState(), restored=registry.arrow_shower.create();
  restored.loadState(saved);
  assert.equal(saved.up.count,3);
  assert.equal(restored.rank,saved.rank);
  assert.equal(restored.up.dmg,.2);
  assert.equal(restored.up.count,0);
  assert.deepEqual(Array.from(restored.history,p=>p.aspect),["dmg"]);
  assert.equal(restored.upgradeSummary({count:3}).length,1);
  const game={weapons:[restored],banished:new Set(),freshChoices:()=>[],rollChoices:()=>["reroll"]};
  const offer=upgrade=>({id:w.id,rank:restored.rank+1,upgrade});
  const resume=level=>Array.from(abilities.survivorRestoredLevelChoices(game,{level}));
  assert.deepEqual(resume([offer(count),offer({parts:[count,dmg]})]),["reroll"]);
  assert.deepEqual(resume([offer(count),offer(dmg)]),[offer(dmg)]);
});

test("resumed level-up offers respect current skill eligibility and saved upgrade ranks",()=>{
 const bash={id:"bash",rank:3,isNew:false,upgrade:{dmg:.1}};
 const double={id:"double_strafe",rank:1,isNew:true};
 const game={
  weapons:[{id:"bash",rank:2}],
  banished:new Set(),
  freshChoices:()=>[double],
  rollChoices:()=>[],
 };
 const resume=cards=>Array.from(abilities.survivorRestoredLevelChoices(game,{level:cards}));
 assert.deepEqual(resume([bash,double]),[bash,double]);
 assert.deepEqual(resume([null,{...bash,rank:2},{id:"heal",rank:1,isNew:true}]),[]);
 game.freshChoices=()=>[];
 assert.deepEqual(resume([bash,double]),[bash]);
 game.upgradeBlocked=new Set(["bash"]);
 assert.deepEqual(resume([bash,double]),[]);
 game.rollChoices=()=>[double];
 assert.deepEqual(resume([bash]),[double]);
 assert.deepEqual(resume([]),[double]);
});

test("preview configures chosen skills before constructing combat and rejects missing attacks",()=>{
 const preview=readFileSync(new URL("./test-fixtures/skill-room.js",import.meta.url),"utf8");
 const start=preview.indexOf("const loadout = yg(c)");
 const construct=preview.indexOf("new Is(",start);
 for(const field of ["survivorAttackRanks","survivorSupportRanks","survivorPassiveRanks"]){
  const index=preview.indexOf("loadout."+field+"=",start);
  assert.ok(index>start&&index<construct,field);
 }
 assert.match(preview,/weapon\.survivorBaseRank=survivorRenewal\[weapon\.id\]\.rank/);
 assert.match(preview,/if\(missing\.length\)throw Error/);
});

test("negative original skill ranges preserve minimum listed reach",()=>{
 for(const [id,minimum] of [["double_strafe",288],["arrow_shower",288],["ro_kn_spearstab",128],["bash",70]]){
  const w=registry[id].create();
  w.mod=()=>({reach:0});
  assert.equal(w.reach({stats:{atkRange:40}}),minimum,id);
  assert.equal(w.reach({stats:{atkRange:400}}),400,id);
 }
});

test("completed casts retarget unavailable enemies instead of consuming cooldown",()=>{
 const w=registry.coldbolt.create(),target={x:40,y:0,def:{}},dead={...target,dead:true},removed={...target,removed:true},hidden={...target,hiddenUntil:10},hits=[];
 w.survivorBaseRank=3;
 w.mod=()=>({dmg:0,reach:0,hit:{}});
 const game={time:0,zeny:1000,player:{x:0,y:0},stats:{atk:100,matk:100},priorityEnemies:()=>[dead,removed,hidden,target],fxRoom:()=>false,schedule:(_delay,fn)=>fn(),damageEnemy:(enemy,damage)=>hits.push({enemy,damage})};
 for(const invalid of [dead,removed,hidden]){
  assert.equal(w.fire(game,{kind:"enemy",e:invalid}),true);
  assert.equal(w.shot.e,target);
 }
 assert.equal(hits.length,9);
 assert.ok(hits.every(h=>h.enemy===target));
 game.priorityEnemies=()=>[dead,removed,hidden];
 assert.equal(w.fire(game,{kind:"enemy",e:dead}),false);
});

test("real registered Bash and Double Strafe alternate through shared recovery at each speed",()=>{
 for(const speed of [1,2,3]){
  const hits=[],releases=[],target={x:40,y:0,def:{}};
  const game={time:0,zeny:1000,player:{x:0,y:0},stats:{atk:100,matk:100,atkRange:288},basicAttack:"atk_basic",priorityEnemies:()=>[target],fxRoom:()=>false,schedule:(_delay,fn)=>fn(),damageEnemy:(enemy,damage,hit)=>hits.push(hit.src)};
  const weapons=["bash","double_strafe"].map(id=>{
   const w=registry[id].create();
   w.survivorBaseRank=1;
   w.mod=()=>({dmg:0,reach:0,hit:{},cd:0});
   w.next=0;
   w.update=function(dt,g){
    if(g.time+1e-9<this.next||!renewalCanUseAttackChannel(g,this,abilities.survivorAttackCard))return;
    if(this.fire(g)){
     assert.ok(renewalCommitAttackRecovery(g,.14));
     releases.push({id:this.id,time:g.time});
     this.next=g.time+this.finalCooldown(g);
    }
   };
   return w;
  });
  game.weapons=weapons;
  for(let f=0;f<600;f++){game.time=f*speed/60;renewalPriorityWeaponUpdate(game,speed/60,abilities.survivorAttackCard);}
  for(const id of ["bash","double_strafe"]){assert.ok(releases.filter(r=>r.id===id).length>5,id);assert.ok(hits.includes(id));}
  for(let i=1;i<releases.length;i++)assert.ok(releases[i].time-releases[i-1].time>=.14-1e-9);
 }
});

test("Envenom adds original fixed attack bonus at each rank",()=>{
 const target={x:40,y:0,def:{}};
 for(const [rank,damage] of [[1,115],[5,175],[10,250]]){
  const hits=cast("envenom",rank,{enemies:[target]});
  assert.equal(hits.length,1);
  assert.equal(hits[0].damage,damage);
  assert.equal(hits[0].effect.element,"poison");
 }
});
test("Envenom poison ticks independently and stops below quarter HP",()=>{
 const queue=[],enemy={hp:1000,maxHp:1000,def:{}};
 const game={time:0,schedule:(delay,fn)=>queue.push({delay,fn})};
 assert.equal(abilities.survivorEnvenomPoison(game,enemy,10,()=>.5),false);
 assert.equal(abilities.survivorEnvenomPoison(game,enemy,10,()=>.49),true);
 assert.equal(abilities.survivorEnvenomPoison(game,enemy,10,()=>0),false);
 assert.equal(queue.length,1);
 game.time=1;queue.shift().fn();assert.equal(enemy.hp,993);
 enemy.hp=250;game.time=2;queue.shift().fn();assert.equal(enemy.hp,250);
 assert.equal(abilities.survivorEnvenomPoison(game,{hp:1000,maxHp:1000,def:{boss:true}},10,()=>0),false);
});

test("Renewal poison keeps every one-second tick on a quantized combat clock",()=>{
 const queued=[], times=[], enemy={hp:1000,maxHp:1000,def:{}};
 const game={time:0,schedule:(delay,fn)=>queued.push({at:game.time+delay,fn}),
   logDamage:()=>times.push(game.time)};
 assert.equal(abilities.survivorEnvenomPoison(game,enemy,10,()=>0),true);
 while(queued.length){
   const {at,fn}=queued.shift();
   game.time=at+1/30;
   fn();
 }
 assert.equal(times.length,18);
 assert.ok(times.every((time,index)=>Math.abs(time-index-1)<=1/30+1e-8));
 assert.equal(enemy.hp,1000-18*7);
 assert.equal(enemy.survivorPoisonEnd,18);
});

test("Stone Fling uses fixed base damage and projectile travel independent of ATK",()=>{
 const enemy={x:108,y:0,def:{}},delays=[];
 for(const atk of [10,1000]){
  const hits=cast("throw_stone",1,{enemies:[enemy],atk,delays});
  assert.equal(hits.length,1);
  assert.equal(hits[0].damage,50);
  assert.equal(hits[0].effect.element,"neutral");
  assert.equal(hits[0].effect.final,true);
  assert.ok(!(hits[0].effect.stun&&hits[0].effect.blind));
 }
 assert.ok(delays.every(d=>Math.abs(d-.2)<1e-9));
 assert.ok(abilities.survivorAttackCard("throw_stone"));
});

test("Venom Splasher delays one explosion and uses original 3x3 target search",()=>{
 const target={x:100,y:0,def:{}},corner={x:148,y:48,def:{}},outside={x:149,y:0,def:{}},hits=[],queue=[],effects=[];
 const game={time:0,player:{dead:false},stats:{atk:100},skillLevel:()=>2,fxRoom:()=>true,addFx:fx=>effects.push(fx),schedule:(delay,fn)=>queue.push({delay,fn}),enemiesInRadius:()=>[target,corner,corner,outside],damageEnemy:(enemy,damage)=>hits.push({enemy,damage})};
 const weapon={id:"ro_as_splasher",element:"neutral",mod:()=>({dmg:0})};
 assert.equal(abilities.survivorVenomSplasher(game,weapon,renewal.ro_as_splasher,target,10),true);
 assert.equal(abilities.survivorVenomSplasher(game,weapon,renewal.ro_as_splasher,target,10),false);
 assert.equal(hits.length,0);
 assert.equal(queue[0].delay,2);
 game.time=2;queue.shift().fn();
 assert.deepEqual(hits.map(h=>h.enemy),[target,corner]);
 assert.ok(hits.every(h=>h.damage===1440));
 assert.equal(effects.length,1);
 assert.equal(effects[0].key,"str_venomsplasher");
 assert.equal(target.survivorSplasher,undefined);
 assert.equal(abilities.survivorVenomSplasher(game,weapon,renewal.ro_as_splasher,{def:{boss:true}},10),false);
});

test("Grimtooth without Hiding applies one hit per valid splash target",()=>{
 const target={x:100,y:0,def:{}},corner={x:148,y:48,def:{}},outside={x:149,y:0,def:{}},boss={x:100,y:20,def:{boss:true}},hits=[];
 const game={time:1,hiddenUntil:5,survivorHideSkill:"cloaking",stats:{atk:100},enemiesInRadius:()=>[target,corner,corner,outside,boss],damageEnemy:(enemy,damage,hit)=>hits.push({enemy,damage,hit})};
 const weapon={id:"grimtooth",element:"neutral",mod:()=>({dmg:0})};
 assert.equal(abilities.survivorGrimtooth(game,weapon,renewal.grimtooth,target,5),true);
 hits.length=0;game.survivorHideSkill="hiding";
 assert.equal(abilities.survivorGrimtooth(game,weapon,renewal.grimtooth,target,5),true);
 assert.equal(hits.length,3);
 assert.ok(hits.every(h=>h.damage===200));
 assert.equal(hits[0].hit.slow,1);
 assert.equal(hits[2].hit.slow,undefined);
 game.time=5;
 assert.equal(abilities.survivorGrimtooth(game,weapon,renewal.grimtooth,target,5),true);
});

test("Stealth prerequisites are unavailable as automatic skills",()=>{
 for(const id of ["hiding","cloaking"])assert.equal(abilities.survivorAutomaticSupport(id),false);
 const game={loadout:{survivorSupportRanks:{hiding:2,cloaking:2}},
  slots:["hiding","raid","cloaking"],weapons:[{id:"hiding"},{id:"raid"},{id:"cloaking"}]};
 abilities.survivorEquipLoadoutSupports(game);
 assert.deepEqual(game.slots,["raid"]);
 assert.deepEqual(game.weapons,[{id:"raid"}]);
});

test("Renewal Double Attack dagger proc and katar offhand are passive hit profiles",()=>{
 const profile=abilities.survivorDoubleAttackProfile;
 for(let rank=1;rank<=10;rank++){
  assert.equal(profile(rank,"단검",.07*rank-1e-8).multiplier,2);
  assert.equal(profile(rank,"단검",.07*rank).multiplier,1);
  assert.equal(profile(rank,"단검",0).hitBonus,rank);
  assert.equal(profile(rank,"카타르",.99).multiplier,1+(1+2*rank)/100);
  assert.equal(profile(rank,"검",0).multiplier,1);
 }
 assert.equal(profile(0,"단검",0).multiplier,1);
 assert.equal(profile(0,"카타르",0).multiplier,1.01);
 assert.equal(registry.double_attack.kind,"passive");
 assert.equal(abilities.survivorAttackCard("double_attack"),false);
});

test("left and right hand mastery coefficients remain independent",()=>{
 for(let rank=0;rank<=5;rank++){
  const right=abilities.survivorDualHandDamage(1000,1000,rank,0);
  assert.equal(right.right,500+100*rank);
  assert.equal(right.left,300);
  const left=abilities.survivorDualHandDamage(1000,1000,0,rank);
  assert.equal(left.right,500);
  assert.equal(left.left,300+100*rank);
 }
 const both=abilities.survivorDualHandDamage(1000,1000,5,5);
 assert.equal(both.right+both.left,1800);
 const odd=abilities.survivorDualHandDamage(101,101,0,0);
 assert.equal(odd.right,50);
 assert.equal(odd.left,30);
 const minimum=abilities.survivorDualHandDamage(1,1,0,0);
 assert.equal(minimum.right,1);
 assert.equal(minimum.left,1);
 const miss=abilities.survivorDualHandDamage(0,0,5,5);
 assert.equal(miss.right,0);
 assert.equal(miss.left,0);
 for(const id of ["ro_as_right","ro_as_left"]){
  assert.equal(registry[id].kind,"passive");
  assert.equal(abilities.survivorAttackCard(id),false);
 }
 const generator=readFileSync(new URL("./prepare-solo-site.py",import.meta.url),"utf8");
 assert.match(generator,/survivorDualHandDamage\(result\.damage,left\.damage/);
 assert.match(generator,/twBasicHand\(\{\.\.\.inputs,hand:"left",critical:false/);
 assert.doesNotMatch(generator,/survivorWeaponDamageRatio/);
});

test("Sonic Acceleration affects Sonic Blow damage only",()=>{
 const target={x:40,y:0,hp:500,maxHp:1000,def:{}};
 const ext={renewalSonicAcceleration:true};
 assert.equal(cast("sonic_blow",10,{enemies:[target],ext})[0].damage,2280);
 target.hp=499;
 assert.equal(cast("sonic_blow",10,{enemies:[target],ext})[0].damage,3420);
 assert.equal(cast("bash",1,{enemies:[target],ext})[0].damage,130);
 assert.equal(registry.ro_as_sonicaccel.kind,"passive");
 assert.equal(abilities.survivorAttackCard("ro_as_sonicaccel"),false);
});

test("Enchant Poison is automatic support and overrides weapon skill element only",()=>{
 const target={x:40,y:0,def:{}},ext={renewalEnchantPoison:10};
 assert.equal(abilities.survivorAutomaticSupport("enchant_poison"),true);
 assert.equal(abilities.survivorAttackCard("enchant_poison"),false);
 assert.equal(cast("bash",1,{enemies:[target],ext})[0].effect.element,"poison");
 assert.equal(cast("firebolt",1,{enemies:[target],ext})[0].effect.element,"fire");
 const game={time:0,schedule:()=>{}},enemy={hp:1000,maxHp:1000,def:{}};
 const options={chance:.075,duration:100,source:"enchant_poison"};
 assert.equal(abilities.survivorEnvenomPoison(game,enemy,10,()=>.075,options),false);
 assert.equal(abilities.survivorEnvenomPoison(game,enemy,10,()=>.074,options),true);
 assert.equal(enemy.survivorPoisonEnd,100);
});

test("Poison React is automatic support and counters with Lv5 Envenom up to its charge limit", () => {
  const id = "ro_as_poisonreact";
  const pending = [], damage = [];
  const enemy = {x: 40, y: 0, hp: 1000, maxHp: 1000, def: {boss: true}};
  const game = {
    time: 0, player: {x: 0, y: 0}, stats: {atk: 100, ext: {}},
    addBuff() {}, schedule: (_delay, action) => pending.push(action),
    damageEnemy: (_enemy, amount) => damage.push(amount),
  };
  assert.equal(abilities.survivorAutomaticSupport(id), true);
  assert.equal(abilities.survivorAttackCard(id), false);
  assert.equal(abilities.survivorRenewalSupport(game, {id, rank: 4}, renewal[id]), true);
  assert.equal(abilities.survivorRenewalSupport(game, {id, rank: 4}, renewal[id]), false);
  assert.equal(game.survivorPoisonReact.until, 7);
  assert.equal(abilities.survivorPoisonReactCounter(game, enemy, () => .5), false);
  assert.equal(abilities.survivorPoisonReactCounter(game, enemy, () => .49), true);
  assert.equal(abilities.survivorPoisonReactCounter(game, enemy, () => .49), true);
  assert.equal(abilities.survivorPoisonReactCounter(game, enemy, () => .49), false);
  for (const action of pending) action();
  assert.deepEqual(damage, [175, 175]);
});

test("Poison React blocks once and consumes its boosted attack once or expires", () => {
  const id = "ro_as_poisonreact";
  const enemy = {hp: 1000, maxHp: 1000, def: {}};
  const game = {time: 0, addBuff() {}, schedule() {}};
  abilities.survivorRenewalSupport(game, {id, rank: 10}, renewal[id]);
  assert.equal(abilities.survivorPoisonReactBlock(game, enemy, "neutral"), false);
  assert.equal(abilities.survivorPoisonReactBoost(game, enemy), 1);
  assert.equal(abilities.survivorPoisonReactBlock(game, enemy, "poison"), true);
  assert.equal(abilities.survivorPoisonReactBlock(game, enemy, "poison"), false);
  assert.equal(abilities.survivorPoisonReactBoost(game, enemy, () => .49), 4);
  assert.equal(enemy.survivorPoisonEnd, 60);
  assert.equal(abilities.survivorPoisonReactBoost(game, enemy), 1);

  abilities.survivorRenewalSupport(game, {id, rank: 1}, renewal[id]);
  game.time = 5.5;
  assert.equal(abilities.survivorPoisonReactBlock(game, enemy, "poison"), false);
});

test("Throw Venom Knife lands once after travel and inflicts its own poison", () => {
  const id = "venom_knife";
  const enemy = {x: 152, y: 0, hp: 1000, maxHp: 1000, def: {}};
  const delayed = [], hits = [];
  const game = {
    time: 10, player: {x: 0, y: 0}, stats: {atk: 100, ext: {renewalEnchantPoison: 10}},
    schedule: (delay, action) => delayed.push({delay, action}),
    damageEnemy: (_target, damage, hit) => hits.push({damage, hit}),
  };
  const weapon = {id, rank: 1, element: "fire", mod: () => ({dmg: 0})};

  assert.equal(abilities.survivorRenewalAttack(game, weapon, renewal[id], {e: enemy}), true);
  assert.equal(hits.length, 0);
  assert.equal(delayed[0].delay, .2);
  game.time += .2;
  delayed.shift().action();
  assert.equal(hits.length, 1);
  assert.equal(hits[0].damage, 500);
  assert.equal(hits[0].hit.element, "neutral");
  assert.equal(enemy.survivorPoisonEnd, game.time + 18);
});

test("Attack status dispatch covers poison, bleed, conditional slow and splash stun across ranks", () => {
  const previousMath = scope.Math;
  let roll = 0;
  const makeTarget = def => ({x: 32, y: 0, hp: 100000, maxHp: 100000, def});
  const scenario = (id, rank, options = {}) => {
    const target = makeTarget(options.def ?? {});
    const near = {...makeTarget({}), y: 16};
    const mvp = {...makeTarget({id: "drake"}), y: -16};
    const hits = [], queue = [], ticks = [], statuses = [];
    const game = {time: 10, hp: 500, player: {x: 0, y: 0}, stats: {atk: 100, atkRanged: 100, matk: 100},
      survivorHideSkill: "hiding", hiddenUntil: 20,
      enemiesInRadius: () => [target, near, mvp],
      schedule: (delay, run) => queue.push({at: game.time + delay, run}),
      logDamage: (source, label) => ticks.push({source, label}),
      damageEnemy(enemy, amount, hit) {
        hits.push({enemy, hit});
        enemy.hp -= amount;
        hit.afterHit?.(this, enemy, options.noDamage ? 0 : amount);
        return options.noDamage ? 0 : amount;
      },
      applyStatus: (enemy, hit) => statuses.push({enemy, hit}),
    };
    const advance = () => {
      queue.sort((a,b) => a.at-b.at);
      const next = queue.shift();
      game.time = next.at;
      next.run();
    };
    const weapon = {id, rank, element: options.element ?? "neutral", mod: () => ({dmg: 0})};
    const fired = abilities.survivorRenewalAttack(game, weapon, renewal[id], {e:target});
    if (fired && !hits.length && queue.length && !target.survivorPoisonEnd) advance();
    return {fired, target, near, mvp, hits, ticks, statuses, game, advance};
  };
  try {
    scope.Math = Object.create(Math, {random: {value: () => roll}});
    for (const id of ["envenom","venom_knife","ro_as_splasher","venom_dust"]) {
      for (let rank = 1; rank <= renewal[id].rank; rank++) {
        const chance = id === "envenom" ? (4 * rank + 10) / 100 : 1;
        if (id === "envenom") {
          roll = chance;
          assert.equal(scenario(id, rank).target.survivorPoisonEnd, undefined);
        }
        roll = chance - .0001;
        const {target, mvp, game, ticks, advance} = scenario(id, rank);
        assert.equal(target.survivorPoisonEnd, game.time + 18, id);
        assert.equal(mvp.survivorPoisonEnd, undefined, id);
        advance();
        assert.deepEqual(ticks[0], {source:id,label:"中毒"}, id);
      }
    }
    assert.equal(scenario("ro_as_splasher", 10, {def:{id:"drake"}}).fired, false);
    for (let rank = 1; rank <= 5; rank++) {
      const id = "ro_gs_piercingshot", chance = .03 * rank;
      roll = chance;
      assert.equal(scenario(id, rank).target.survivorGunBleedUntil, undefined);
      roll = chance - .0001;
      assert.equal(scenario(id, rank, {noDamage:true}).target.survivorGunBleedUntil, undefined);
      const {target, game, advance, ticks} = scenario(id, rank);
      assert.equal(target.survivorGunBleedUntil, game.time + 108);
      advance();
      assert.deepEqual(ticks, [{source:id,label:"出血"}]);
      const {hits, mvp} = scenario("grimtooth", rank);
      assert.equal(hits[0].hit.slow, 1);
      assert.equal(hits.find(entry => entry.enemy === mvp).hit.slow, undefined);
    }
    for (let rank = 1; rank <= 10; rank++) {
      for (const [element, status, seconds] of [["wind","stun",5],["dark","blind",20],["water","freeze",30]]) {
        const {hits} = scenario("ground_drift", rank, {element});
        assert.equal(hits[0].hit[status], seconds);
        assert.equal(hits[0].hit[status + "Chance"], .5);
      }
      roll = .5;
      assert.equal(scenario("ground_drift", rank, {element:"poison"}).target.survivorPoisonEnd, undefined);
      roll = .4999;
      const {target, game, ticks, advance} = scenario("ground_drift", rank, {element:"poison"});
      assert.equal(target.survivorPoisonEnd, game.time + 20);
      advance();
      assert.deepEqual(ticks[0], {source:"ground_drift",label:"中毒"});
    }
    roll = .7;
    assert.equal(scenario("ro_mo_balkyoung", 1).statuses[0].hit.stun, undefined);
    roll = .6999;
    const {near, statuses} = scenario("ro_mo_balkyoung", 1);
    assert.deepEqual(statuses.map(({enemy, hit}) => [enemy, hit.stun]), [[near, 4.5]]);
  } finally {
    if (previousMath === undefined) delete scope.Math;
    else scope.Math = previousMath;
  }
});

test("Detoxify is automatic support and only clears active player poison", () => {
  const id = "ro_tf_detoxify";
  const game = {time: 4, player: {}, survivorPlayerStatuses: {poison: 12, blind: 16}};
  const weapon = {id, rank: 1};
  assert.equal(abilities.survivorAutomaticSupport(id), true);
  assert.equal(abilities.survivorAttackCard(id), false);
  assert.equal(abilities.survivorRenewalSupport(game, weapon, renewal[id]), true);
  assert.deepEqual(game.survivorPlayerStatuses, {blind: 16});
  assert.equal(abilities.survivorRenewalSupport(game, weapon, renewal[id]), false);
});

test("Back Stab requires a valid landing and only then ends Hiding and hits", () => {
  const id = "back_stab", enemy = {x: 32, y: 0, def: {}}, hits = [];
  const game = {
    time: 2, player: {x: 0, y: 0}, survivorHideSkill: "hiding", hiddenUntil: 8,
    walk: {walkable: () => false, lineClear: () => true}, stats: {atk: 100},
    damageEnemy: (_enemy, damage, hit) => hits.push({damage, hit}),
  };
  const weapon = {id, rank: 10, element: "neutral", mod: () => ({dmg: 0})};
  assert.equal(abilities.survivorRenewalAttack(game, weapon, renewal[id], {e: enemy}), false);
  assert.equal(game.player.x, 0);
  assert.equal(game.hiddenUntil, 8);
  game.walk.walkable = (x, y) => x === 64 && y === 0;
  assert.equal(abilities.survivorRenewalAttack(game, weapon, renewal[id], {e: enemy}), true);
  assert.equal(game.player.x, 64);
  assert.equal(game.hiddenUntil, game.time);
  assert.equal(game.survivorHideSkill, null);
  assert.equal(hits[0].damage, 700);
  assert.equal(hits[0].hit.stunChance, .25);
  assert.equal(hits[0].hit.stun, 4.5);
});

test("Sightless Mind needs no Hiding, hits each enemy in the square once and expires its mark", () => {
  const id = "raid";
  const enemy = {x: 80, y: 80, def: {}};
  const boss = {x: 40, y: 0, def: {boss: true}};
  const outside = {x: 81, y: 0, def: {}}, hits = [];
  const game = {
    time: 2, player: {x: 0, y: 0}, survivorHideSkill: "cloaking", hiddenUntil: 8,
    stats: {atk: 100}, enemiesInRadius: () => [enemy, outside, boss, enemy],
    damageEnemy: (target, damage, hit) => hits.push({target, damage, hit}),
  };
  const weapon = {id, rank: 5, element: "neutral", mod: () => ({dmg: 0})};
  assert.equal(abilities.survivorRenewalAttack(game, weapon, renewal[id], {}), true);
  hits.length=0;game.survivorHideSkill = "hiding";
  assert.equal(abilities.survivorRenewalAttack(game, weapon, renewal[id], {}), true);
  assert.deepEqual(hits.map(hit => hit.target), [enemy, boss]);
  assert.equal(hits[0].damage, 800);
  assert.equal(hits[0].hit.stunChance, .25);
  assert.equal(hits[0].hit.blind, 20);
  assert.equal(game.hiddenUntil, game.time);
  assert.equal(abilities.survivorRaidMultiplier(game, enemy), 1.30);
  assert.equal(abilities.survivorRaidMultiplier(game, boss), 1.15);
  assert.equal(abilities.survivorRaidMultiplier(game, outside), 1);
  game.time = 12;
  assert.equal(abilities.survivorRaidMultiplier(game, enemy), 1);
});

test("Holy Cross aggregates both hits and doubles only the spear skill bonus", () => {
  const enemy = {x: 40, y: 0, def: {}};
  const base = cast("holy_cross", 10, {enemies: [enemy]});
  const spear = cast("holy_cross", 10, {
    enemies: [enemy], ext: {renewalLoadout: {weaponType: "2hSpear"}},
  });
  assert.equal(base.length, 1);
  assert.equal(base[0].damage, 450);
  assert.equal(spear[0].damage, 900);
  assert.equal(base[0].effect.element, "holy");
  assert.equal(base[0].effect.blindChance, .3);
  assert.equal(base[0].effect.blind, 18);
});

test("Fatal Blow is a passive and Crazy Uproar expires its stat bonuses", () => {
  assert.equal(registry.ro_sm_fatalblow.kind, "passive");
  assert.equal(abilities.survivorAttackCard("ro_sm_fatalblow"), false);
  const id = "crazy_uproar";
  const game = {time: 0, player: {}, addBuff() {}, recomputeStats() {}, schedule() {}};
  assert.equal(abilities.survivorAutomaticSupport(id), true);
  assert.equal(abilities.survivorRenewalSupport(game, {id, rank: 1}, renewal[id]), true);
  const stats = {str: 10, atk: 100};
  abilities.survivorRenewalStats(game, stats);
  assert.deepEqual(stats, {str: 14, atk: 130});
  game.time = 10;
  const expired = {str: 10, atk: 100};
  abilities.survivorRenewalStats(game, expired);
  assert.deepEqual(expired, {str: 10, atk: 100});
});

test("Ninja single-target spells use original segment counts and damage per segment", () => {
  const enemy = {x: 56, y: 0, def: {}};
  for (const [id, rank, count, damage, element] of [
    ["flaming_petals", 1, 1, 90, "fire"], ["flaming_petals", 10, 10, 90, "fire"],
    ["ro_nj_hyousensou", 1, 3, 70, "water"], ["ro_nj_hyousensou", 10, 12, 70, "water"],
    ["lightning_strike", 3, 2, 150, "wind"], ["lightning_strike", 10, 6, 150, "wind"],
  ]) {
    const hits = cast(id, rank, {enemies: [enemy]});
    assert.equal(hits.length, count, id);
    assert.ok(hits.every(hit => hit.damage === damage && hit.effect.element === element), id);
  }
});

test("Ninja ground, self and line spells apply one damage event per eligible target", () => {
  const center = {x: 64, y: 0, def: {}};
  const corner = {x: 176, y: 112, def: {}};
  const outside = {x: 177, y: 112, def: {}};
  const lightning = cast("ro_nj_raigekisai", 5, {enemies: [center, center, corner, outside]});
  assert.deepEqual(lightning.map(hit => hit.enemy), [center, corner]);
  assert.ok(lightning.every(hit => hit.damage === 600));
  const ice = cast("ro_nj_hyousyouraku", 5, {enemies: [center, corner, outside]});
  assert.equal(ice.length, 1);
  assert.equal(ice[0].damage, 900);
  assert.equal(ice[0].effect.freezeChance, .6);
  assert.equal(ice[0].effect.freeze, 25);
  const ahead = {x: 250, y: 40, def: {}};
  const side = {x: 200, y: 49, def: {}};
  const behind = {x: -20, y: 0, def: {}};
  const line = cast("ro_nj_kamaitachi", 5, {enemies: [center, ahead, side, behind]});
  assert.deepEqual(line.map(hit => hit.enemy), [center, ahead]);
  assert.ok(line.every(hit => hit.damage === 600));
});

test("Crimson Fire Formation excludes the center and spends charges independently per cell", () => {
  const id = "ro_nj_kaensin", hits = [], schedules = [];
  const center = {x: 0, y: 0, def: {}}, left = {x: -32, y: 0, def: {}}, right = {x: 32, y: 0, def: {}};
  const game = {
    time: 0, player: {x: 0, y: 0}, stats: {matk: 100}, enemiesInRadius: () => [center, left, right, right],
    damageEnemy: (enemy, damage) => hits.push({enemy, damage}),
    schedule: (delay, run) => schedules.push({delay, run}),
  };
  const weapon = {id, rank: 10, mod: () => ({dmg: 0})};
  assert.equal(abilities.survivorRenewalAttack(game, weapon, renewal[id], {}), true);
  assert.equal(schedules.length,1);
  for (let step = 1; step <= 10; step++) {
    const {delay, run} = schedules.shift();
    game.time += delay;
    run();
  }
  assert.equal(hits.filter(entry => entry.enemy === left).length, 9);
  assert.equal(hits.filter(entry => entry.enemy === right).length, 9);
  assert.equal(hits.filter(entry => entry.enemy === center).length, 0);
  assert.ok(hits.every(entry => entry.damage === 50));
  game.time = 20;
  schedules.shift().run();
  assert.equal(schedules.length, 0);
});

test('Throw Zeny works with zero funds and never charges currency', () => {
  const id='ro_nj_zenynage',enemy={x:90,y:0,def:{}},weapon=registry[id].create(),hits=[];
  weapon.survivorBaseRank=10;weapon.mod=()=>({dmg:0});
  const game={time:1,zeny:0,player:{x:0,y:0},stats:{},priorityEnemies:()=>[enemy],damageEnemy:(_enemy,damage,hit)=>hits.push({damage,hit})};
  assert.ok(weapon.aim(game));assert.equal(weapon.fire(game),true);
  assert.equal(game.zeny,0);assert.ok(hits[0].damage>=5000&&hits[0].damage<=10000);
  assert.equal(hits[0].hit.final,true);assert.equal(hits[0].hit.survivorIgnoreElement,true);
  enemy.def.boss='mvp';game.zeny=123;assert.equal(weapon.fire(game),true);
  assert.ok(hits[1].damage>=1666&&hits[1].damage<=3333);assert.equal(game.zeny,123);
  assert.equal(renewal[id].delay,5000);assert.ok(abilities.survivorAttackCard(id));
});

test('Vanishing Slash lands one weapon hit, displays two numbers and enters Hiding', () => {
  const id = 'ro_nj_kasumikiri';
  const enemy = {x: 30, y: 0, def: {}};
  const weapon = registry[id].create();
  weapon.survivorBaseRank = 10;
  weapon.element = 'fire';
  weapon.mod = () => ({dmg: 0});
  const shown = [], landed = [];
  const game = {time: 1, player: {x: 0, y: 0}, stats: {atk: 101}, priorityEnemies: () => [enemy],
    damageEnemy(_enemy, damage, hit) { landed.push([damage, hit]); this.addNumber(damage); hit.afterHit(this,_enemy,damage); },
    addNumber: n => shown.push(n), schedule: (_delay, effect) => effect(),
    hidePlayer(seconds) { this.hiddenUntil = this.time + seconds; }};
  assert.equal(weapon.fire(game), true);
  assert.equal(landed.length, 1);
  assert.equal(landed[0][0], 303);
  assert.equal(landed[0][1].element, 'fire');
  assert.deepEqual(shown, [152, 151]);
  assert.equal(game.survivorHideSkill, 'hiding');
  assert.equal(game.hiddenUntil, 301);
  assert.equal(weapon.finalCooldown(game), .5);
  game.hiddenUntil = 325;
  assert.equal(weapon.fire(game), true);
  assert.equal(game.hiddenUntil, 325);
  enemy.dead = true;
  assert.equal(weapon.fire(game), false);
  assert.equal(landed.length, 2);
});

test('Improvised Defense hits all clear enemies within its circular area and guards only ranged attacks', () => {
  const id = 'ro_nj_tatamigaeshi';
  const weapon = registry[id].create();
  weapon.survivorBaseRank = 5;
  weapon.element = 'neutral';
  weapon.mod = () => ({dmg: 0});
  const east = {x: 96, y: 0}, north = {x: 0, y: -32}, blocked = {x: -32, y: 0};
  const center = {x: 0, y: 0}, diagonal = {x: 32, y: 32};
  const game = {time: 4, player: {x: 0, y: 0}, stats: {atk: 100},
    walk: {walkable: () => true, lineClear: (_x, _y, x) => x >= 0},
    enemiesInRadius: () => [east, east, north, blocked, center, diagonal,
      {x: 80, y: 80}, {x: 128, y: 0}, {x: 0, y: 32, dead: true}, {x: 32, y: 0, hiddenUntil: 9}],
    hits: [], damageEnemy(enemy, damage, hit) { this.hits.push({enemy, damage, hit}); }};
  assert.equal(weapon.fire(game), true);
  assert.deepEqual(game.hits.map(h => h.enemy), [east, north, center, diagonal]);
  for (const {damage, hit} of game.hits) {
    assert.equal(damage, 150);
    assert.equal(hit.knock, 160);
    assert.equal(hit.fromX, 0);
  }
  assert.equal(game.survivorTatamiUntil, 7);
  assert.equal(abilities.survivorTatamiGuard(game, false, true), true);
  assert.equal(abilities.survivorTatamiGuard(game, false, false), false);
  assert.equal(abilities.survivorTatamiGuard(game, true, true), false);
  game.time = 7;
  assert.equal(abilities.survivorTatamiGuard(game, false, true), false);
  game.enemiesInRadius = () => [east];
  weapon.survivorBaseRank = 1;
  assert.equal(weapon.fire(game), false);
});

test('Cure is optional automatic support and preserves poison and HP', () => {
  const id = 'ro_al_cure';
  const weapon = registry[id].create();
  const game = {time: 3, hp: 12, player: {}, stats: {},
    survivorPlayerStatuses: {blind: 12, confusion: 20, poison: 40, silence: 5}};
  assert.equal(abilities.survivorAutomaticSupport(id), true);
  assert.equal(abilities.survivorAttackCard(id), false);
  assert.equal(weapon.fire(game), false);
  game.time = 5;
  assert.equal(weapon.fire(game), true);
  assert.deepEqual(game.survivorPlayerStatuses, {poison: 40, silence: 5});
  assert.equal(game.hp, 12);
  assert.equal(weapon.fire(game), false);
});

test("Hidden Water checks placement, expires, and coexists with Fire Formation", () => {
  const id = "ro_nj_suiton", point = {x: 64, y: 0};
  const game = {
    time: 5, player: {x: 0, y: 0}, stats: {matk: 100}, schedule() {},
    walk: {walkable: () => true, lineClear: () => true}, enemiesInRadius: () => [],
  };
  const weapon = {id, rank: 10, reach: () => 288};
  const fire = {id: "ro_nj_kaensin", rank: 10, mod: () => ({dmg: 0})};
  assert.equal(abilities.survivorAutomaticSupport(id), true);
  assert.equal(abilities.survivorAttackCard(id), false);
  assert.equal(abilities.survivorRenewalSupport(game, weapon, renewal[id], {e: {x: 289, y: 0}}), false);
  assert.equal(abilities.survivorRenewalAttack(game, fire, renewal[fire.id], {}), true);
  assert.equal(abilities.survivorRenewalSupport(game, weapon, renewal[id], {e: point}), true);
  assert.equal(game.survivorNinjaField.kind, "suiton");
  assert.equal(abilities.survivorSuitonAt(game, {x: 208, y: 144}).agiPenalty, 8);
  assert.equal(abilities.survivorSuitonAt(game, {x: 209, y: 0}), null);
  assert.equal(abilities.survivorRenewalAttack(game, fire, renewal[fire.id], {}), true);
  assert.ok(abilities.survivorSuitonAt(game, point));
  assert.equal(abilities.survivorRenewalSupport(game, weapon, renewal[id], {e: point}), true);
  game.time = 65;
  assert.equal(abilities.survivorSuitonAt(game, point), null);
});

test("Spear of Ice snapshots the Hidden Water bonus at release", () => {
  const id = "ro_nj_hyousensou", hits = [], pending = [];
  const target = {x: 40, y: 0, def: {}};
  const game = {
    time: 0, player: {x: 0, y: 0}, stats: {matk: 100}, damageEnemy: (_target, amount) => hits.push(amount),
    survivorNinjaField: {kind: "suiton", x: 0, y: 0, half: 48, end: 1},
    schedule: (_delay, action) => pending.push(action),
  };
  const weapon = {id, rank: 10, mod: () => ({dmg: 0})};
  assert.equal(abilities.survivorRenewalAttack(game, weapon, renewal[id], {e: target}), true);
  game.time = 2;
  pending.forEach(action => action());
  assert.deepEqual(hits, Array(12).fill(90));
});

test("Ninja Soul pays HP, applies stats, and Mirror Image consumes only eligible physical hits", () => {
  const game = {
    time: 0, hp: 1000, player: {}, stats: {maxHp: 1000}, buffs: new Map(),
    addBuff(id) { this.buffs.set(id, true); }, schedule() {}, recomputeStats() {},
  };
  const soul = "ninja_soul", image = "ro_nj_bunsinjyutsu";
  assert.equal(abilities.survivorRenewalSupport(game, {id: soul, rank: 5}, renewal[soul]), true);
  assert.equal(game.hp, 950);
  const stats = {str: 10, int: 10};
  abilities.survivorRenewalStats(game, stats);
  assert.deepEqual(stats, {str: 15, int: 15});
  assert.equal(abilities.survivorRenewalSupport(game, {id: image, rank: 3}, renewal[image]), true);
  assert.equal(game.buffs.has("ro_ninja_soul"), false);
  assert.equal(abilities.survivorMirrorImageBlock(game, false), false);
  assert.equal(abilities.survivorMirrorImageBlock(game, true), true);
  assert.equal(abilities.survivorMirrorImageBlock(game, true), true);
  assert.equal(abilities.survivorMirrorImageBlock(game, true), false);
  assert.equal(game.buffs.has("ro_mirror_image"), false);
});

test("Shadow Leap requires Hiding and a clear landing, and Shuriken Training only adds to Shuriken", () => {
  const id = "ro_nj_shadowjump", target = {x: 96, y: 0, def: {}};
  const game = {time: 0, player: {x: 0, y: 0}, survivorHideSkill: "hiding", hiddenUntil: 5,
    walk: {walkable: () => true, lineClear: () => false}};
  const weapon = {id, rank: 1, reach: () => 192};
  assert.equal(abilities.survivorRenewalSupport(game, weapon, renewal[id], {e: target}), false);
  game.walk.lineClear = () => true;
  assert.equal(abilities.survivorRenewalSupport(game, weapon, renewal[id], {e: target}), true);
  assert.equal(game.player.x, 64);
  assert.equal(game.hiddenUntil, 0);
  assert.equal(registry.dagger_throwing.kind, "passive");
  const hits = [];
  Object.assign(game, {stats: {atk: 100}, skillLevel: name => name === "dagger_throwing" ? 10 : 0,
    schedule: (_delay, callback) => callback(), damageEnemy: (_target, amount) => hits.push(amount)});
  const shuriken = {id: "shuriken", rank: 1, mod: () => ({dmg: 0})};
  abilities.survivorRenewalAttack(game, shuriken, renewal.shuriken, {e: target});
  assert.deepEqual(hits, [135]);
});

test("Final Strike uses pre-cost HP and Mirror Image charges, then spends Soul and sets HP to 1%", () => {
  const id = "ro_nj_issen", target = {x: 96, y: 0, def: {}}, extra = {x: 72, y: 40, def: {}};
  const hits = [], game = {
    hp: 500, time: 1, player: {x: 0, y: 0}, stats: {atk: 100, maxHp: 1000},
    survivorRenewalBuffs: new Map([["ninja_soul", {until: 5}]]),
    survivorMirrorImage: {end: 8, charges: 2}, recomputeStats() {},
    priorityEnemies:()=>[target,extra],
    damageEnemy: (enemy, amount, hit) => hits.push({enemy, amount, hit}),
  };
  const weapon=registry[id].create();
  weapon.rank=10;
  weapon.mod=()=>({dmg:0,hit:{}});
  weapon.applyUpgrade({aspect:"targets",amount:1,rarity:0});
  assert.equal(weapon.fire(game,{kind:"enemy",e:target}),true);
  assert.deepEqual(hits.map(hit=>hit.enemy),[target,extra]);
  assert.deepEqual(hits.map(hit=>hit.amount),[1600,1600]);
  assert.ok(hits.every(hit=>hit.hit.survivorIgnoreElement));
  assert.equal(game.hp, 10);
  assert.equal(game.player.x, 160);
  assert.equal(game.survivorMirrorImage.charges, 2);
  assert.equal(abilities.survivorRenewalAttack(game, weapon, renewal[id], {e: target}), false);
});

test("Chain Action is pistol-only and Cracker spends one coin with distance-based stun", () => {
  assert.equal(registry.chain_action.kind, "passive");
  assert.equal(abilities.survivorChainActionProc(10, "권총", .499), true);
  assert.equal(abilities.survivorChainActionProc(10, "권총", .5), false);
  assert.equal(abilities.survivorChainActionProc(10, "라이플", 0), false);
  const applied = [], id = "ro_gs_cracker";
  const game = {time: 0, player: {x: 0, y: 0}, survivorCoins: 9,
    applyStatus: (_target, hit) => applied.push(hit)};
  const weapon = {id, rank: 1};
  assert.equal(abilities.survivorRenewalSupport(game, weapon, renewal[id], {e: {x: 289,y: 0}}), false);
  for (let cells = 1; cells <= 9; cells++) {
    assert.equal(abilities.survivorRenewalSupport(game, weapon, renewal[id], {e: {x: 32 * cells, y: 0}}), true);
    assert.equal(applied.at(-1).stun, 4.5);
    assert.equal(applied.at(-1).stunChance, Math.max(30, 65 - 5 * cells) / 100);
  }
  assert.equal(game.survivorCoins, 0);
});

test("Piercing Shot bypasses physical defense and has distinct rifle and pistol ratios", () => {
  const enemy = {x: 32, y: 0, def: {}};
  const pistol = cast("ro_gs_piercingshot", 5, {enemies: [enemy], atk: 100});
  const rifle = cast("ro_gs_piercingshot", 5, {enemies: [enemy], atk: 100,
    ext: {renewalLoadout: {weaponType: "Rifle"}}});
  assert.equal(pistol[0].damage, 300);
  assert.equal(rifle[0].damage, 400);
  assert.equal(rifle[0].effect.ignoreDefense, true);
  const victim = {hp: 201}, ticks = [];
  const game = {time: 0, schedule: (delay, run) => ticks.push({delay, run})};
  assert.equal(abilities.survivorGunBleeding(game, victim, 5, 108, () => .15), false);
  assert.equal(abilities.survivorGunBleeding(game, victim, 5, 108, () => .149), true);
  assert.equal(abilities.survivorGunBleeding(game, victim, 5, 108, () => 0), false);
  assert.equal(ticks[0].delay, 10);
  game.time = 10;
  ticks.shift().run();
  assert.equal(victim.hp, 1);
  assert.equal(ticks.length, 0);
});

test("Bleed from both skills keeps its ten-second cadence through the full status", () => {
  for (const id of ["ro_gs_piercingshot", "acid_terror"]) {
    const duration = renewal[id].duration2 / 1000;
    const boundaryGame = {time: 0, schedule() {}};
    for (let rank = 1; rank <= 5; rank++) {
      const chance = .03 * rank;
      assert.equal(abilities.survivorGunBleeding(boundaryGame, {hp: 10000}, rank, duration, () => chance, id), false);
      assert.equal(abilities.survivorGunBleeding(boundaryGame, {hp: 10000}, rank, duration, () => chance - .0001, id), true);
    }
    const enemy = {hp: 10000, def: {}}, queued = [], events = [];
    const game = {time: 0, schedule: (delay, run) => queued.push({at: game.time + delay, run}),
      logDamage: (source, kind) => events.push({source, kind, time: game.time})};
    const attack = cast(id, 5, {enemies: [{x: 32, y: 0, def: {}}]})[0];
    assert.equal(typeof attack.effect.afterHit, "function");
    assert.equal(abilities.survivorGunBleeding(game, enemy, 5, duration, () => .149, id), true);
    while (queued.length) {
      const {at, run} = queued.shift();
      game.time = at + 1 / 30;
      run();
    }
    assert.equal(events.length, 10);
    assert.ok(events.every((event, index) => event.source === id && event.kind === "出血" &&
      Math.abs(event.time - 10 * (index + 1)) <= 1 / 30 + 1e-8));
    assert.equal(enemy.survivorGunBleedUntil, 108);
  }
});

test("Fling spends up to five coins and Adjustment cannot spend again while active", () => {
  const game = {
    time: 0, player: {x: 0, y: 0}, survivorCoins: 7, charExp: {jobLevel: 32},
    damageEnemy: (_enemy, damage, hit) => {
      assert.equal(damage, 32);
      assert.equal(hit.survivorIgnoreElement, true);
    },
    addBuff() {}, recomputeStats() {}, schedule() {},
  };
  const enemy = {x: 32, y: 0, def: {}};
  const fling = "ro_gs_fling", adjustment = "ro_gs_adjustment";
  assert.equal(abilities.survivorRenewalAttack(game, {id: fling, rank: 1}, renewal[fling], {e: enemy}), true);
  assert.equal(game.survivorCoins, 2);
  assert.equal(enemy.survivorFling.coins, 5);
  assert.equal(enemy.survivorFling.until, 30);
  assert.equal(abilities.survivorRenewalSupport(game, {id: adjustment, rank: 1}, renewal[adjustment]), true);
  assert.equal(game.survivorCoins, 0);
  game.survivorCoins = 4;
  assert.equal(abilities.survivorRenewalSupport(game, {id: adjustment, rank: 1}, renewal[adjustment]), false);
  const stats = {ext: {}};
  abilities.survivorRenewalStats(game, stats);
  assert.equal(stats.ext.survivorAdjustment, true);
});

test("Gunslinger buffs honor coin costs, mutually exclusive stance and Gatling requirements", () => {
  const game = {
    time: 0, player: {}, stats: {ext: {renewalLoadout: {weaponType: "Revolver"}}},
    survivorCoins: 5, buffs: new Map(), addBuff(id) { this.buffs.set(id, true); },
    recomputeStats() {}, schedule() {},
  };
  const activate = (id, rank = 1) => abilities.survivorRenewalSupport(game, {id, rank}, renewal[id]);
  assert.equal(activate("ro_gs_adjustment"), true);
  assert.equal(game.survivorCoins, 3);
  assert.equal(activate("madness_canceller"), true);
  assert.equal(game.survivorCoins, 2);
  assert.equal(game.buffs.has("ro_ro_gs_adjustment"), false);
  assert.equal(activate("ro_gs_magicalbullet"), true);
  assert.equal(game.survivorCoins, 1);
  assert.equal(activate("ro_gs_gatlingfever", 10), false);
  game.stats.ext.renewalLoadout.weaponType = "Gatling";
  assert.equal(activate("ro_gs_gatlingfever", 10), true);
  abilities.survivorRenewalStats(game, game.stats);
  assert.equal(game.stats.ext.survivorAdjustment, undefined);
  assert.equal(game.stats.ext.survivorGatlingFever, 10);
  assert.equal(game.stats.ext.survivorMagicalBullet, true);
  assert.equal(abilities.survivorGunslingerAttackBonus(game, {def: {id: "unknown"}}), 220);
});

test("Bulls Eye racial bonus excludes immune targets and spends one coin per cast", () => {
  assert.equal(abilities.survivorBullseyeMultiplier("Brute", false), 5);
  assert.equal(abilities.survivorBullseyeMultiplier("DemiHuman", false), 5);
  assert.equal(abilities.survivorBullseyeMultiplier("Brute", true), 1);
  assert.equal(abilities.survivorBullseyeMultiplier("Undead", false), 1);
  const id = "ro_gs_bullseye", hit = [];
  const game = {time: 0, player: {x: 0,y: 0}, stats: {atk: 100, atkRanged: 120,ext:{renewalFrontAtk:{melee:40,ranged:60},renewalLoadout:{complete:true}}},
    survivorCoins: 1, damageEnemy: (_target, damage, effect) => hit.push({damage,effect})};
  const target = {x: 32,y: 0,def: {id: "unknown"}};
  const weapon = {id, rank: 1, element: "neutral", mod: () => ({dmg: 0})};
  assert.equal(abilities.survivorRenewalAttack(game, weapon, renewal[id], {e: target}), true);
  assert.deepEqual(hit.map(h=>h.damage), [120]);
  assert.equal(hit[0].effect.survivorWeaponRange,"ranged");assert.equal(hit[0].effect.survivorWeaponFrontShare,.5);assert.equal(hit[0].effect.survivorWeaponBaseAtk,120);
  assert.equal(game.survivorCoins, 0);
  game.survivorCoins=1;game.stats.ext.survivorMadnessCancel=true;
  assert.equal(abilities.survivorRenewalAttack(game,weapon,renewal[id],{e:target}),true);
  assert.equal(hit[1].damage,220);assert.equal(hit[1].effect.survivorWeaponFrontShare,undefined);
  assert.equal(abilities.survivorRenewalAttack(game, weapon, renewal[id], {e: target}), false);
});

test("Equipment removal skills stay out of job pools and no surviving prerequisite points to them", () => {
  const expected = {
    ro_gs_disarm: "GS_DISARM", divest_weapon: "RG_STRIPWEAPON", ro_rg_striparmor: "RG_STRIPARMOR",
    ro_rg_striphelm: "RG_STRIPHELM", ro_rg_stripshield: "RG_STRIPSHIELD",
  };
  const tree = read("./survivor-ro-skill-tree.json");
  for (const [id, key] of Object.entries(expected)) {
    assert.equal(abilities.survivorRenewalAllowed(id), false);
    assert.equal(abilities.survivorAttackCard(id), false);
    assert.equal(abilities.survivorCatalogJobPool("gunslinger").includes(id), false);
    assert.equal(abilities.survivorCatalogJobPool("rogue").includes(id), false);
    assert.ok(Object.values(tree.jobs).every(job =>
      job.skills.every(row => row.id !== id && !Object.hasOwn(row.requires, key))));
  }
});

test("Desperado rolls each 100 ms and uses the original cell chance table", () => {
  assert.deepEqual([0, 1, 2, 3, 4].map(x => abilities.survivorDesperadoChance(x, 0)), [.36, .36, .24, .12, 0]);
  assert.equal(abilities.survivorDesperadoChance(3, 3), .04);
  const target = {x: 0, y: 0, def: {}}, hits = [], queue = [];
  const game = {time: 0, player: {x: 0, y: 0}, stats: {atkRanged: 100}, enemiesInRadius: () => [target, target],
    schedule: (delay, action) => queue.push({delay, action}), damageEnemy: (_enemy, amount) => hits.push(amount)};
  const weapon = {id: "desperado", rank: 10, element: "neutral", mod: () => ({dmg: 0})};
  assert.equal(abilities.survivorDesperado(game, weapon, renewal.desperado, 10, () => .35), true);
  assert.equal(hits.length, 1);
  assert.equal(queue.length, 9);
  assert.equal(queue[8].delay, .9);
  queue.forEach(({action}) => action());
  assert.deepEqual(hits, Array(10).fill(550));
});

test("Tornado Kick uses its fixed area and respects line of sight",()=>{
 const [target,edge,blocked,outside]=[40,80,64,81].map(x=>({x,y:0,def:{}}));
 const hits=[];
 const game={time:0,player:{x:0,y:0},stats:{atk:100},
  survivorKickCombo:{id:"tornado_kick",until:1,target},
  walk:{lineClear:(_x,_y,toX)=>toX!==64},
  enemiesInRadius:()=>[target,edge,blocked,outside],damageEnemy:enemy=>hits.push(enemy)};
 const weapon={id:"tornado_kick",element:"neutral",mod:()=>({dmg:0})};
 assert.equal(abilities.survivorKickAttack(game,weapon,renewal.tornado_kick,target,1),true);
 assert.deepEqual(hits,[target,edge]);
});

test("Taekwon kick status timing comes from the pinned data and excludes MVPs",()=>{
 const [target,near,boss,mappedMvp]=[{def:{}},{def:{}},{def:{boss:"mvp"}},{def:{id:"drake"}}].map(e=>({...e,x:32,y:0}));
 const hits=[],statuses=[];
 const game={time:10,player:{x:0,y:0},stats:{atk:100},
  enemiesInRadius:()=>[target,near,boss,mappedMvp],damageEnemy:(enemy,damage,hit)=>hits.push({enemy,damage,hit}),
  applyStatus:(enemy,hit)=>statuses.push({enemy,hit})};
 for(const id of ["heel_drop","roundhouse"]){
  game.survivorKickCombo={id,until:12,target};
  const weapon={id,element:"neutral",mod:()=>({dmg:0})};
  assert.equal(abilities.survivorKickAttack(game,weapon,renewal[id],target,1),true);
 }
 assert.equal(hits[0].damage,180);
 assert.equal(hits[0].hit.stun,3);
 assert.equal(hits[0].hit.stunChance,1);
 assert.equal(hits[1].damage,220);
 assert.equal(statuses.length,1);
 assert.equal(statuses[0].enemy,near);
 assert.equal(statuses[0].hit.stun,4.5);
 assert.equal(statuses[0].hit.knock,64);
 assert.equal(near.survivorNoActionUntil,12);
 assert.equal(boss.survivorNoActionUntil,undefined);
 assert.equal(mappedMvp.survivorNoActionUntil,undefined);
});

test("Ground Drift uses element-specific duration indices rather than its learned rank",()=>{
 const target={x:32,y:0,def:{}};
 for(const [element,field,seconds] of [["wind","stun",5],["dark","blind",20],["water","freeze",30]]){
  const hits=[];
  const game={time:0,player:{x:0,y:0},stats:{atk:100},enemiesInRadius:()=>[target],
   schedule:(_delay,action)=>action(),damageEnemy:(_target,_damage,hit)=>hits.push(hit)};
  const weapon={id:"ground_drift",rank:10,element,mod:()=>({dmg:0})};
  assert.equal(abilities.survivorRenewalAttack(game,weapon,renewal.ground_drift,{e:target}),true);
  assert.equal(hits[0][field],seconds);
  assert.equal(hits[0][field+"Chance"],.5);
 }
});

test("Ground Drift snapshots element and triggers once when enemies enter its area", () => {
  const target = {x: 32, y: 0, def: {}}, outside = {x: 81, y: 0, def: {}};
  const hits = [], queue = [], monsters = [outside];
  const game = {time: 0, player: {x: 0, y: 0}, stats: {atkRanged: 100, ext: {renewalLoadout: {attackElement: "Fire"}}},
    enemiesInRadius: () => monsters, schedule: (delay, action) => queue.push({delay, action}),
    damageEnemy: (enemy, amount, hit) => hits.push({enemy, amount, hit})};
  const weapon = {id: "ground_drift", rank: 10, mod: () => ({dmg: 0})};
  assert.equal(abilities.survivorRenewalAttack(game, weapon, renewal.ground_drift, {e: target}), true);
  assert.equal(queue[0].delay, 1);
  game.time = 1;
  queue.shift().action();
  assert.equal(hits.length, 0);
  game.stats.ext.renewalLoadout.attackElement = "Water";
  monsters.push(target, target);
  game.time = 2;
  queue.shift().action();
  assert.equal(hits.length, 1);
  assert.equal(hits[0].amount, 400);
  assert.equal(hits[0].hit.element, "fire");
  assert.equal(hits[0].hit.knock, 96);
  assert.equal(queue.length, 0);
});

test("Map travel and cosmetic skills are excluded while combat mobility and Pneuma remain", () => {
  const ids = [
    "ro_al_teleport", "ro_al_warp", "ro_ht_talkiebox", "graffiti",
    "ro_rg_flaggraffiti", "ro_rg_cleaner", "ro_mc_changecart", "ro_mc_cartdecorate",
  ];
  const tree = read("./survivor-ro-skill-tree.json");
  for (const id of ids) {
    assert.ok(survivorSkillCatalog.removed.includes(id));
    assert.equal(abilities.survivorRenewalAllowed(id), false);
    assert.ok(Object.values(survivorSkillCatalog.byJob).every(job => !job.includes(id)));
    assert.ok(Object.values(tree.jobs).every(job => job.skills.every(row => row.id !== id)));
  }
  assert.deepEqual(tree.jobs.acolyte.skills.find(row => row.key === "AL_PNEUMA").requires, {AL_RUWACH: 1});
  assert.equal(abilities.survivorAutomaticSupport("ro_nj_shadowjump"), true);
  assert.equal(abilities.survivorAutomaticSupport("ro_al_pneuma"), true);
});

test("Pneuma blocks ordinary ranged attacks only while standing inside its unexpired field", () => {
  const id = "ro_al_pneuma", game = {time: 3, player: {x: 0, y: 0}};
  assert.equal(abilities.survivorRenewalSupport(game, {id, rank: 1}, renewal[id]), true);
  assert.equal(abilities.survivorPneumaGuard(game, false, true), true);
  assert.equal(abilities.survivorPneumaGuard(game, true, true), false);
  assert.equal(abilities.survivorPneumaGuard(game, false, false), false);
  game.player.x = 49;
  assert.equal(abilities.survivorPneumaGuard(game, false, true), false);
  game.player.x = 48;
  assert.equal(abilities.survivorPneumaGuard(game, false, true), true);
  game.time = 13;
  assert.equal(abilities.survivorPneumaGuard(game, false, true), false);
});

test("Acolyte anti-undead passives are race/property-specific and Faith grants HP and Holy resistance", () => {
  const demon = {Race: "Demon", Element: "Fire"};
  const undeadProperty = {Race: "Brute", Element: "Undead"};
  assert.equal(abilities.survivorAcolyteMonsterBonus(demon, 10, 99, true), 70);
  assert.equal(abilities.survivorAcolyteMonsterBonus(undeadProperty, 10, 99), 79);
  assert.equal(abilities.survivorAcolyteMonsterBonus({Race: "Brute", Element: "Dark"}, 10, 99), 0);
  const stats = {maxHp: 1000, ext: {}};
  abilities.survivorRenewalPassive(stats, 10, renewal.ro_cr_trust);
  assert.equal(stats.maxHp, 3000);
  assert.equal(abilities.survivorFaithResistance(stats, "Holy"), .5);
  assert.equal(abilities.survivorFaithResistance(stats, "dark"), 1);
  for (const id of ["ro_cr_trust", "demon_bane", "divine_protection"]) {
    assert.equal(registry[id].kind, "passive");
    assert.equal(abilities.survivorAttackCard(id), false);
  }
});

test("Ruwach damages only newly revealed enemies and preserves unrelated boss phase hiding", () => {
  const hidden = {x: 32,y: 0,hiddenUntil: 50,survivorConcealOwnsHidden: true,survivorConcealedUntil: 50};
  const boss = {x: 32,y: 0,hiddenUntil: 50,def: {boss: true}};
  const hits = [], queue = [];
  const game = {time: 0, player: {x: 0,y: 0}, stats: {matk: 100}, enemies: [hidden, boss],
    damageEnemy: (enemy, damage, hit) => hits.push({enemy,damage,hit}), schedule: (_delay, action) => queue.push(action)};
  const id = "ruwach", weapon = {id, rank: 1, mod: () => ({dmg: 0})};
  assert.equal(abilities.survivorRenewalSupport(game, weapon, renewal[id]), true);
  assert.equal(abilities.survivorAutomaticSupport(id), true);
  assert.equal(hits.length, 1);
  assert.equal(hits[0].enemy, hidden);
  assert.equal(hits[0].damage, 145);
  assert.equal(hits[0].hit.element, "holy");
  assert.equal(boss.hiddenUntil, 50);
  queue.shift()();
  assert.equal(hits.length, 1);
});

test("Smite requires an equipped shield, knocks back nine cells at max rank and rolls stun", () => {
  const id = "shield_charge", enemy = {x: 96, y: 0, def: {}}, hits = [];
  const game = {time: 0, player: {x: 0,y: 0}, stats: {atk: 100}, loadout: {shield: false},
    damageEnemy: (_enemy, damage, hit) => hits.push({damage,hit})};
  const weapon = {id, rank: 5, element: "neutral", mod: () => ({dmg: 0})};
  assert.equal(abilities.survivorRenewalAttack(game, weapon, renewal[id], {e: enemy}), false);
  game.loadout.shield = true;
  assert.equal(abilities.survivorRenewalAttack(game, weapon, renewal[id], {e: enemy}), true);
  assert.equal(hits[0].damage, 200);
  assert.equal(hits[0].hit.knock, 288);
  assert.equal(hits[0].hit.stunChance, .4);
});

test("Defending Aura requires a shield and only reduces classified ranged damage", () => {
  const id = "ro_cr_defender", game = {time: 0, loadout: {shield: false}, addBuff() {}, recomputeStats() {}, schedule() {}};
  assert.equal(abilities.survivorRenewalSupport(game, {id,rank: 5}, renewal[id]), false);
  game.loadout.shield = true;
  assert.equal(abilities.survivorRenewalSupport(game, {id,rank: 5}, renewal[id]), true);
  const stats = {ext: {}};
  abilities.survivorRenewalStats(game, stats);
  assert.equal(stats.ext.survivorDefenderRank, 5);
  assert.ok(Math.abs(abilities.survivorDefenderReduction(stats, true) - .2) < 1e-9);
  assert.equal(abilities.survivorDefenderReduction(stats, false), 1);
  assert.equal(abilities.survivorAutomaticSupport(id), true);
});

test("Grand Cross charges current HP once and hits the cross cells three times", () => {
  const id = "grand_cross", target = {x: 128, y: 0, def: {}}, outside = {x: 32,y: 96,def: {}};
  const delayed = [], hits = [];
  const game = {time: 0, hp: 503, player: {x: 0,y: 0}, stats: {atk: 100,matk: 200},
    enemiesInRadius: () => [target,outside,target], schedule: (delay, run) => delayed.push({delay,run}),
    damageEnemy: (enemy, damage, hit) => hits.push({enemy,damage,hit})};
  const weapon = {id, rank: 10, mod: () => ({dmg: 0})};
  assert.equal(abilities.survivorRenewalAttack(game, weapon, renewal[id], {}), true);
  assert.equal(game.hp, 403);
  assert.equal(game.survivorGrandCrossUntil, .95);
  assert.deepEqual(delayed.map(row => row.delay), [.3,.6,.9]);
  delayed.forEach(row => row.run());
  assert.equal(hits.length, 3);
  assert.ok(hits.every(row => row.enemy === target && row.damage === 750 && row.hit.ignoreDefense && row.hit.element === "holy"));
});

test("Riding penalties diminish by Cavalier Mastery rank and Quicken requires a two-handed sword", () => {
  assert.equal(registry.peco.kind, "passive");
  assert.equal(registry.ro_kn_cavaliermastery.kind, "passive");
  assert.equal(abilities.survivorMountedAspdRate(true, 0), -50);
  assert.equal(abilities.survivorMountedAspdRate(true, 3), -20);
  assert.equal(abilities.survivorMountedAspdRate(true, 5), 0);
  assert.equal(abilities.survivorMountedAspdRate(false, 0), 0);
  const id = "ro_kn_twohandquicken";
  const game = {time: 0, stats: {ext: {renewalLoadout: {weaponType: "1hSword"}}}, addBuff() {}, recomputeStats() {}, schedule() {}};
  assert.equal(abilities.survivorRenewalSupport(game, {id,rank: 10}, renewal[id]), false);
  game.stats.ext.renewalLoadout.weaponType = "2hSword";
  assert.equal(abilities.survivorRenewalSupport(game, {id,rank: 10}, renewal[id]), true);
  const stats = {critChance: .1, ext: {}};
  abilities.survivorRenewalStats(game, stats);
  assert.equal(stats.ext.renewalTwohandQuicken, 10);
  assert.equal(stats.critChance, .22);
});

test("Short-range melee targeting stays independent of a longer basic range",()=>{
 const game={stats:{atkRange:400}};
 for(const [id,range] of [["brandish_spear",64],["ro_nj_issen",160],["counter_kick",64],
  ["heel_drop",64],["tornado_kick",64],["roundhouse",64]]){
  const weapon=registry[id].create();
  weapon.mod=()=>({reach:0});
  assert.equal(weapon.reach(game),range,id);
 }
});

test("Brandish Spear requires riding and hits the forward path once per target", () => {
  const id = "brandish_spear";
  const target = {x: 32,y: 0,def: {}}, edge = {x: 128,y: 64,def: {}};
  const outside = {x: 128,y: 96,def: {}}, blocked = {x: 96,y: 0,def: {}};
  const hits = [], game = {time: 0, player: {x: 0,y: 0}, loadout: {survivorMounted: false},
    stats: {atk: 100,str: 100}, walk: {lineClear: (_x,_y,toX) => toX !== 96},
    enemiesInRadius: () => [target,edge,target,outside,blocked],
    damageEnemy: (enemy,damage,hit) => hits.push({enemy,damage,hit})};
  const weapon = {id,rank: 10,element: "neutral",mod: () => ({dmg: 0})};
  assert.equal(abilities.survivorRenewalAttack(game, weapon, renewal[id], {e: target}), false);
  game.loadout.survivorMounted = true;
  assert.equal(abilities.survivorRenewalAttack(game, weapon, renewal[id], {e: edge}), false);
  assert.equal(abilities.survivorRenewalAttack(game, weapon, renewal[id], {e: target}), true);
  assert.deepEqual(hits.map(hit => hit.enemy), [target,edge]);
  assert.ok(hits.every(hit => hit.damage === 1700 && hit.hit.knock === 64));
});

test("Auto Berserk follows current HP at the 25 percent boundary", () => {
  const game = {hp: 251, stats: {maxHp: 1000, ext: {}}};
  abilities.survivorRenewalPassive(game.stats, 1, renewal.auto_berserk);
  assert.equal(registry.auto_berserk.kind, "passive");
  assert.equal(abilities.survivorAutoBerserkActive(game), false);
  game.hp = 250;
  assert.equal(abilities.survivorAutoBerserkActive(game), true);
  game.hp = 400;
  assert.equal(abilities.survivorAutoBerserkActive(game), false);
  game.hp = 0;
  assert.equal(abilities.survivorAutoBerserkActive(game), false);
});

test("Auto Guard and Shrink require a shield and only a successful block can stun", () => {
  const guard = "auto_guard", shrink = "ro_cr_shrink", events = [];
  const game = {time: 0, player: {}, loadout: {shield: false},
    applyStatus: (target, hit) => events.push({target, hit})};
  const target = {def: {}};
  assert.equal(abilities.survivorAutoGuardChance(1), .05);
  assert.equal(abilities.survivorAutoGuardChance(10), .30);
  assert.equal(abilities.survivorRenewalSupport(game, {id: guard,rank: 10}, renewal[guard]), false);
  game.loadout.shield = true;
  assert.equal(abilities.survivorRenewalSupport(game, {id: shrink,rank: 1}, renewal[shrink]), false);
  assert.equal(abilities.survivorRenewalSupport(game, {id: guard,rank: 10}, renewal[guard]), true);
  assert.equal(abilities.survivorRenewalSupport(game, {id: shrink,rank: 1}, renewal[shrink]), true);
  assert.equal(abilities.survivorAutoGuardBlock(game, target, false, () => 0), false);
  assert.equal(abilities.survivorAutoGuardBlock(game, target, true, () => .3), false);
  assert.equal(abilities.survivorAutoGuardBlock(game, target, true, () => .29), true);
  assert.equal(events.length, 1);
  assert.equal(events[0].hit.stunChance, .5);
  assert.equal(events[0].hit.stun, 5);
  game.time = 10;
  assert.equal(abilities.survivorAutoGuardBlock(game, target, true, () => 0), false);
});

test("Hunter mines arm on empty ground, trigger once and split blast damage", () => {
  const id = "ro_ht_blastmine", point = {x: 64,y: 0}, queue = [], hits = [], monsters = [];
  const game = {time: 0, player: {x: 0,y: 0}, stats: {dex: 100,int: 35}, charExp: {level: 100},
    enemiesInRadius: () => monsters, schedule: (delay, run) => queue.push({delay,run}),
    damageEnemy: (enemy, damage, hit) => hits.push({enemy,damage,hit})};
  const weapon = {id,rank: 5,mod: () => ({dmg: 0})};
  assert.equal(abilities.survivorHunterMineDamage(game.stats,100,5,0), 3600);
  assert.equal(abilities.survivorHunterMineDamage(game.stats,100,5,.5), 4000);
  assert.equal(abilities.survivorHunterMineDamage(game.stats,100,5,.999), 4360);
  assert.equal(abilities.survivorRenewalAttack(game, weapon, renewal[id], {e: game.player}), false);
  assert.equal(abilities.survivorRenewalAttack(game, weapon, renewal[id], {e: point}), true);
  assert.equal(abilities.survivorRenewalAttack(game, weapon, renewal[id], {e: point}), false);
  assert.equal(queue[0].delay, 1);
  game.time = 1;
  monsters.push({x: 64,y: 0,def: {}}, {x: 96,y: 0,def: {}}, {x: 116,y: 0,def: {}});
  queue.shift().run();
  assert.equal(hits.length, 2);
  assert.ok(hits.every(hit => hit.damage >= 1800 && hit.damage <= 2180 && hit.hit.element === "wind"));
  assert.equal(queue.length, 0);
  assert.equal(game.survivorHunterTraps.length, 0);
});

test("Ankle Snare is support, skips bosses, and roots its first eligible target", () => {
  const id = "ro_ht_anklesnare", point = {x: 64,y: 0}, queue = [], monsters = [];
  const game = {time: 0, player: {x: 0,y: 0}, stats: {}, enemiesInRadius: () => monsters,
    schedule: (delay, run) => queue.push({delay,run})};
  const weapon = {id,rank: 5};
  assert.equal(abilities.survivorAttackCard(id), false);
  assert.equal(abilities.survivorAutomaticSupport(id), true);
  assert.equal(abilities.survivorRenewalSupport(game, weapon, renewal[id], {e: point}), true);
  const boss = {x: 64,y: 0,def: {boss:true}}, regular = {x: 64,y: 0,def: {}};
  monsters.push(boss, regular);
  game.time = 1;
  queue.shift().run();
  assert.equal(boss.survivorAnkleUntil, undefined);
  assert.equal(regular.survivorAnkleUntil, 21);
  assert.equal(queue.length, 0);
});

test("Control-trap matrix protects immune targets and preserves ordinary effects at every rank", () => {
  const rules = {
    ro_ht_anklesnare: (rank, time) => ({root: time + 4 * rank}),
    ro_ht_skidtrap: (rank, time) => ({root: time + 3, knock: (rank + 5) * 32}),
    sandman: (_rank, time) => ({sleep: time + 18}),
    ro_ht_flasher: () => ({blind: 18, blindChance: 1}),
  };
  const previousMath = scope.Math;
  try {
    scope.Math = Object.create(Math, {random: {value: () => 0}});
    for (const [id, expected] of Object.entries(rules)) {
      for (let rank = 1; rank <= 5; rank++) {
        const weapon = registry[id].create();
        weapon.survivorBaseRank = rank;
        const queue = [], monsters = [], effects = new Map();
        const game = {time: 0, player: {x: 0, y: 0}, stats: {}, enemiesInRadius: () => monsters,
          schedule: (delay, run) => queue.push({delay, run}), applyStatus: (enemy, effect) => effects.set(enemy, effect)};
        assert.equal(weapon.fire(game, {kind: "enemy", e: {x: 64, y: 0}}), true, id);
        const immune = [{id: "drake"}, {boss: true}, {t3: true}].map(def => ({x: 64, y: 0, def}));
        monsters.push(...immune);
        const pulse = () => { const next = queue.shift(); game.time += next.delay; next.run(); };
        pulse();
        assert.equal(game.survivorHunterTraps.length, 1, id + " consumed by immune target");
        const ordinary = {x: 64, y: 0, def: {}};
        monsters.push(ordinary);
        pulse();
        assert.equal(game.survivorHunterTraps.length, 0, id + " did not trigger");
        const read = enemy => {
          const {knock, blind, blindChance} = effects.get(enemy) ?? {};
          return Object.fromEntries(Object.entries({root: enemy.survivorAnkleUntil, sleep: enemy.survivorSleepUntil,
            knock, blind, blindChance}).filter(([, value]) => value !== undefined));
        };
        assert.deepEqual(read(ordinary), expected(rank, game.time), id + " Lv." + rank);
        for (const enemy of immune) assert.deepEqual(read(enemy), {}, id + " applied to immune target");
      }
    }
  } finally {
    if (previousMath === undefined) delete scope.Math;
    else scope.Math = previousMath;
  }
});

test("Claymore uses the Renewal factory, splits fire damage over the full 5-by-5 splash, and consumes one trap", () => {
  const id = "claymore_trap", queue = [], hits = [], monsters = [];
  const weapon = registry[id].create();
  weapon.survivorBaseRank = 5;
  weapon.mod = () => ({dmg:0});
  const aim = {kind:"enemy",e:{x:64,y:0}};
  const game = {time:0, player:{x:0,y:0}, stats:{dex:100,int:35}, charExp:{level:100},
    enemiesInRadius:() => monsters, schedule:(delay,run) => queue.push({delay,run}),
    damageEnemy:(enemy,damage,hit) => hits.push({enemy,damage,hit})};
  assert.equal(weapon.castByLevel(5), .8);
  assert.equal(weapon.fire(game,aim),true);
  assert.equal(game.survivorHunterTraps[0].end,100);
  const trigger = {x:64,y:0}, splash = {x:128,y:64}, outside = {x:144,y:0};
  monsters.push(trigger,splash,splash,outside);
  game.time = 1;
  assert.equal(queue[0].delay,1);
  queue.shift().run();
  assert.deepEqual(hits.map(row => row.enemy),[trigger,splash]);
  assert.ok(hits.every(({damage,hit}) => damage >= 1800 && damage <= 2180 && hit.element === "fire" && hit.survivorTrapElement));
  assert.equal(queue.length,0);
  assert.equal(game.survivorHunterTraps.length,0);
});

test("Skid Trap ignores bosses and pushes away from the placement origin without damage", () => {
  const id = "ro_ht_skidtrap", queue = [], statuses = [], monsters = [];
  const weapon = registry[id].create();
  weapon.survivorBaseRank = 5;
  weapon.mod = () => ({dmg:0});
  const game = {time:0, player:{x:0,y:0}, stats:{}, enemiesInRadius:() => monsters,
    schedule:(delay,run) => queue.push({delay,run}), applyStatus:(enemy,hit) => statuses.push({enemy,hit}),
    damageEnemy:() => assert.fail("Skid Trap must not damage")};
  assert.equal(abilities.survivorAutomaticSupport(id),true);
  assert.equal(abilities.survivorAttackCard(id),false);
  assert.equal(weapon.fire(game,{kind:"enemy",e:{x:64,y:0}}),true);
  assert.equal(game.survivorHunterTraps[0].end,60);
  const boss = {x:64,y:0,def:{boss:true}}, target = {x:70,y:0,def:{}};
  monsters.push(boss);
  game.time = 1;
  queue.shift().run();
  assert.equal(statuses.length,0);
  monsters.push(target);
  game.player.x = 160;
  game.time = 2;
  queue.shift().run();
  assert.equal(statuses.length,1);
  assert.equal(statuses[0].enemy,target);
  assert.equal(statuses[0].hit.fromX,0);
  assert.equal(statuses[0].hit.knock,320);
  assert.equal(target.survivorAnkleUntil,5);
  assert.equal(queue.length,0);
});

test("Beast Bane is an original passive and grants four mastery damage per rank to Brute and Insect", () => {
  const id = "ro_ht_beastbane";
  const stats = {ext:{}};
  registry[id].passive(stats, 0, 7);
  assert.equal(registry[id].kind,"passive");
  assert.equal(abilities.survivorAttackCard(id),false);
  assert.equal(abilities.survivorAutomaticSupport(id),false);
  assert.equal(stats.ext.renewalBeastBane,7);
  assert.equal(abilities.survivorBeastBaneBonus({Race:"Brute"},stats.ext.renewalBeastBane),28);
  assert.equal(abilities.survivorBeastBaneBonus({Race:"Insect"},10),40);
  assert.equal(abilities.survivorBeastBaneBonus({Race:"Fish"},10),0);
  assert.equal(abilities.survivorBeastBaneBonus(null,10),0);
});

test("雙持物理技能保留原始倍率並獨立標記左手武器 ATK",()=>{
 const enemy={x:30,y:0,hp:10000,def:{}};
 for(const [id,rank] of [["bash",10],["sonic_blow",10],["ro_nj_kasumikiri",10]]){
  const run=ctx=>cast(id,rank,{enemies:[enemy],atk:200,ext:{renewalFrontAtk:{melee:40,ranged:60},renewalLoadout:{complete:true,...ctx}}});
  const single=run({}),dual=run({dualWield:true,offhandSkillAtk:80});
  assert.ok(single.length>0,id);
  assert.deepEqual(dual.map(h=>h.damage),single.map(h=>h.damage),id+" 原始技能倍率不重複扣除");
  for(const {effect} of dual){
   assert.equal(effect.survivorWeaponBaseAtk,200,id);
   assert.equal(effect.survivorWeaponFrontShare,.2,id);
   assert.equal(effect.survivorSkillOffhandAtk,80,id);
  }
  for(const ctx of [{dualWield:true},{dualWield:true,offhandSkillAtk:161}]){
   for(const {effect} of run(ctx))assert.equal(effect.survivorWeaponFrontShare,undefined,id+" 不完整裝備保留備援");
  }
 }
});

test("ordinary weapon routing covers the shared attack handler at every learned rank", () => {
  // These source Weapon skills already have dedicated handlers or traps.
  const separate = new Set([
    "grimtooth","ro_as_splasher","ro_gs_bullseye","desperado","ground_drift",
    "ro_ht_freezingtrap","beast_strafing","brandish_spear","ro_mo_balkyoung",
    "ro_mo_investigate","ro_nj_kasumikiri","ro_nj_tatamigaeshi","ro_sg_moon_warm",
    "ro_sg_star_warm","warmth_sun","counter_kick","heel_drop","ro_tk_jumpkick",
    "tornado_kick","roundhouse",
  ]);
  const sourceWeapons = Object.entries(renewal).filter(([,skill])=>survivorWeaponAttackKeys.has(skill.key));
  assert.equal(sourceWeapons.length,57);
  const expectedRanges = {
    bash:"melee",pierce:"melee",magnum:"melee",mammonite:"melee",cart_revolution:"melee",
    double_strafe:"ranged",arrow_shower:"ranged",spear_boomerang:"ranged",ro_nj_kirikage:"melee",
    sonic_blow:"melee",holy_cross:"melee",
  };
  for(const [id,skill] of sourceWeapons){
    if(separate.has(id))continue;
    const weaponType=["double_strafe","arrow_shower"].includes(id)?"Bow":skill.key.startsWith("GS_")?"Rifle":"Spear";
    const dexWeapon=weaponType!=="Spear";
    for(let rank=1;rank<=skill.rank;rank++){
      const enemy={x:30,y:0,hp:100,maxHp:100,def:{size:"medium"}};
      const hits=[];
      const game={time:0,player:{x:0,y:0},stats:{atk:100,atkRanged:120,ext:{renewalFrontAtk:{melee:40,ranged:60},renewalLoadout:{complete:true,weaponType}}},loadout:{shield:true},
        skillLevel:()=>0,fxRoom:()=>false,priorityEnemies:()=>[enemy],enemiesInRadius:()=>[enemy],
        schedule:(_delay,callback)=>callback(),damageEnemy:(_enemy,_damage,hit)=>hits.push(hit)};
      const weapon={id,rank,element:"neutral",survivorExtraTarget:true,mod:()=>({dmg:0,hit:{}})};
      assert.equal(abilities.survivorRenewalAttack(game,weapon,skill,{e:enemy}),true,`${id} Lv.${rank}`);
      assert.ok(hits.length>0,`${id} Lv.${rank}`);
      for(const hit of hits){
        assert.equal(hit.survivorAttackKind,"weapon",id);
        assert.ok(["melee","ranged"].includes(hit.survivorWeaponRange),id);
        // Dedicated multi-hit handlers retain their existing proc eligibility.
        if(id!=="sonic_blow"&&id!=="holy_cross")assert.equal(hit.survivorShortWeapon,hit.survivorWeaponRange==="melee",id);
        if(expectedRanges[id])assert.equal(hit.survivorWeaponRange,expectedRanges[id],id);
        if(id==="envenom")assert.equal(hit.survivorWeaponFrontShare,undefined,"flat poison addition stays on its dedicated fallback");
        else {
          assert.equal(hit.survivorWeaponFrontShare,dexWeapon?.5:.4,id);
          assert.equal(hit.survivorWeaponBaseAtk,dexWeapon?120:100,id);
        }
        if(id==="ro_gs_piercingshot")assert.equal(hit.ignoreDefense,true);
      }
    }
  }
  const enemy={x:30,y:0,def:{}};
  const [stone]=cast("throw_stone",1,{enemies:[enemy]});
  assert.equal(stone.effect.final,true);
  assert.equal(stone.effect.survivorWeaponRange,undefined);
  const [magic]=cast("firebolt",1,{enemies:[enemy]});
  assert.equal(magic.effect.survivorAttackKind,"magic");
  assert.equal(magic.effect.survivorWeaponRange,undefined);
});

import {capsuleMagicPoison} from "./survivor-capsule.mjs";
test("solo damage pipeline applies race bonuses and mastery only in classified lanes", () => {
  const generator = readFileSync(new URL("./prepare-solo-site.py", import.meta.url),"utf8");
  const pipeline = generator.match(/function survivorSkillRates[\s\S]+?function survivorDamageAfterDefense\(game,enemy,damage,hit\)\{[\s\S]+?\n\}/u)?.[0];
  assert.ok(pipeline);
  const spheres = generator.match(/function survivorCardSpiritSpheres\(game\)\{[\s\S]+?\n\}/u)?.[0];
  assert.ok(spheres);
  const ordinary = readFileSync(new URL("./survivor-ordinary.js", import.meta.url),"utf8");
  const damage = runInNewContext(ordinary + "\n" + spheres + "\n" + pipeline + "\nsurvivorDamageAfterDefense", {
    survivorRenewal:renewal, capsuleMagicPoison, renewalMonsterRecord:enemy=>enemy.record, survivorMonsterCatalog:{}, survivorMonsterMapping:{},
    survivorEffectiveMonsterStats:()=>({}), survivorDragonAffinity:abilities.survivorDragonAffinity,
    survivorEnemyElementOverride:abilities.survivorEnemyElementOverride,
    survivorFusionWeaponHit:abilities.survivorFusionWeaponHit,
    survivorAcolyteMonsterBonus:()=>0, survivorAutoBerserkActive:()=>false,
    survivorBeastBaneBonus:abilities.survivorBeastBaneBonus,
    survivorWeaponMasteryBonus:abilities.survivorWeaponMasteryBonus,
    renewalTargetDefensePenetration,renewalTargetIgnoresPhysicalDefense,
    renewalDefenseDamage:amount=>amount/2,
  });
  const game = {stats:{ext:{renewalDerived:{complete:true},renewalBeastBane:10}}};
  assert.equal(damage(game,{record:{Race:"Brute"}},100,{survivorCritical:false}),90);
  assert.equal(damage(game,{record:{Race:"Insect"}},100,{survivorAttackKind:"weapon"}),90);
  assert.equal(damage(game,{record:{Race:"Fish"}},100,{survivorAttackKind:"weapon"}),50);
  game.time=10;
  const poisoned={record:{Race:"Fish"},capsuleMagicPoisonUntil:30};
  for(const kind of ["magic","weapon"]){
    assert.equal(damage(game,poisoned,100,{survivorAttackKind:kind}),75);
    assert.equal(damage(game,poisoned,100,{survivorAttackKind:kind,survivorIgnoreElement:true}),50);
    assert.equal(damage(game,poisoned,100,{survivorAttackKind:kind,final:true}),100);
  }
  game.survivorCardSpiritSpheres=[10,11,12];
  assert.equal(damage(game,{record:{Race:"Fish"}},100,{survivorAttackKind:"weapon"}),56);
  assert.equal(damage(game,{record:{Race:"Fish"}},100,{survivorAttackKind:"magic"}),50);
  delete game.survivorCardSpiritSpheres;
  assert.equal(damage(game,{record:{Race:"Brute"}},100,{survivorAttackKind:"magic"}),50);
  assert.equal(damage(game,{record:{Race:"Brute"}},100,{survivorAttackKind:"weapon",final:true}),100);
  assert.equal(damage(game,{},100,{survivorCritical:false}),100);
  Object.assign(game.stats.ext,{renewalIronHand:3,renewalAdvancedBook:10,renewalLoadout:{weaponType:"Knuckle"}});
  assert.equal(damage(game,{record:{Race:"Brute"}},100,{survivorCritical:false}),99);
  assert.equal(damage(game,{record:{Race:"Fish"}},100,{survivorAttackKind:"weapon"}),59);
  assert.equal(damage(game,{record:{Race:"Fish"}},100,{survivorAttackKind:"fixed"}),50);
  game.stats.ext.renewalLoadout.weaponType="Book";
  assert.equal(damage(game,{record:{Race:"Fish"}},100,{survivorAttackKind:"weapon"}),80);
  assert.equal(damage(game,{record:{Race:"Fish"}},100,{survivorAttackKind:"magic"}),50);
  Object.assign(game.stats.ext,{renewalDragonology:5,renewalLoadout:{weaponType:"Staff",affinityRates:{damageRace:{dragon:10}}}});
  const dragon={record:{Race:"Dragon"}};
  assert.equal(damage(game,dragon,100,{survivorCritical:false}),65);
  assert.equal(damage(game,dragon,100,{survivorAttackKind:"weapon"}),65);
  assert.ok(Math.abs(damage(game,dragon,100,{survivorAttackKind:"magic"})-55)<1e-9);
  assert.equal(damage(game,dragon,100,{survivorAttackKind:"fixed",final:true}),100);
  game.stats.ext.renewalDerived.complete=false;
  assert.equal(damage(game,{record:{Race:"Fish"}},100,{survivorAttackKind:"weapon"}),100);
});


test("Monk and Sage masteries register as passives and never enter attack or support pools", () => {
  const ids = ["ro_mo_dodge","ro_mo_ironhand","ro_sa_advancedbook"];
  for (const id of ids) {
    assert.equal(registry[id].kind,"passive");
    assert.equal(abilities.survivorAttackCard(id),false);
    assert.equal(abilities.survivorAutomaticSupport(id),false);
  }
  const stats = {ext:{renewalLoadout:{weaponType:"Fist"}}};
  registry.ro_mo_dodge.passive(stats, 0, 5);
  registry.ro_mo_ironhand.passive(stats, 0, 7);
  registry.ro_sa_advancedbook.passive(stats, 0, 9);
  assert.equal(stats.ext.renewalMonkFlee,7);
  assert.equal(abilities.survivorWeaponMasteryBonus(stats.ext),21);
  stats.ext.renewalLoadout.weaponType="Knuckle";
  assert.equal(abilities.survivorWeaponMasteryBonus(stats.ext),21);
  stats.ext.renewalLoadout.weaponType="Book";
  assert.equal(abilities.survivorWeaponMasteryBonus(stats.ext),27);
  assert.equal(abilities.survivorBookAspdRate(stats.ext.renewalLoadout,9),4.5);
  assert.equal(abilities.survivorBookAspdRate(stats.ext.renewalLoadout,2),1);
  for (const weaponType of ["Mace","",undefined]) {
    stats.ext.renewalLoadout.weaponType=weaponType;
    assert.equal(abilities.survivorWeaponMasteryBonus(stats.ext),0);
    assert.equal(abilities.survivorBookAspdRate(stats.ext.renewalLoadout,10),0);
  }
});

test("Renewal stat refresh adds Monk's flat Flee and only accelerates equipped books", () => {
  const generator = readFileSync(new URL("./prepare-solo-site.py", import.meta.url),"utf8");
  const pipeline = generator.match(/function survivorRefreshRenewalStats\(stats\)\{[\s\S]+?\n\}/u)?.[0];
  assert.ok(pipeline);
  const refresh = runInNewContext(pipeline + "\nsurvivorRefreshRenewalStats", {
    renewalPlayerDerivedStats,renewalApplyDefenseRates,renewalBaseAspd,renewalEquipmentAspd,renewalAspdInterval,
    survivorMountedAspdRate:abilities.survivorMountedAspdRate, survivorBookAspdRate:abilities.survivorBookAspdRate,
    renewalEquipmentAspdBonuses:()=>({aspdFlat:0,aspdRate:0}), survivorAspdTable:read("./survivor-renewal-aspd.json").jobs,
  });
  const stats = {agi:100,dex:40,vit:1,int:1,luk:1,str:1,ext:{renewalLoadout:{complete:true,level:50,job:"sage",weaponType:"Book",bonuses:{aspdFlat:0,aspdRate:0}}}};
  refresh(stats);
  const before = stats.ext.renewalDerived;
  registry.ro_mo_dodge.passive(stats,0,10);
  registry.ro_sa_advancedbook.passive(stats,0,10);
  refresh(stats);
  const after = stats.ext.renewalDerived;
  assert.equal(after.flee,before.flee+15);
  assert.equal(after.perfectFleeTenths,before.perfectFleeTenths);
  const attacker={hit:before.flee+70};
  assert.equal(renewalNormalAttackAvoidance(attacker,before,{luckyRoll:.99,hitRoll:.6}),"hit");
  assert.equal(renewalNormalAttackAvoidance(attacker,after,{luckyRoll:.99,hitRoll:.6}),"miss");
  assert.ok(after.baseAttackInterval<before.baseAttackInterval);
  stats.ext.renewalLoadout.weaponType="Staff";
  refresh(stats);
  assert.equal(stats.ext.renewalDerived.baseAspd,renewalBaseAspd(read("./survivor-renewal-aspd.json").jobs,"sage","Staff",stats));
  const table=read("./survivor-renewal-aspd.json").jobs;
  for(const [buff,rate] of [[{renewalBerserk:true},15],[{renewalAdrenaline:5},40],[{renewalAdvancedAdrenaline:true},6],[{renewalSpearQuicken:10},30],[{renewalTwohandQuicken:5,renewalBerserk:true},40]]){
    const state={...stats,ext:{...buff,renewalLoadout:{level:200,job:"knight",upperJob:"dragon_knight",weaponType:"2hSpear",bonuses:{aspdFlat:0,aspdRate:0}}}};
    refresh(state);
    assert.equal(state.ext.renewalDerived.equipmentAspd,renewalEquipmentAspd(renewalBaseAspd(table,"dragon_knight","2hSpear",state,{skillRate:rate})));
  }
});


test("Dragonology adds flat INT and merges Dragon race rates without mutating equipment", () => {
  const id = "ro_sa_dragonology";
  const stats = {int:11,ext:{}};
  assert.equal(registry[id].kind,"passive");
  assert.equal(abilities.survivorAttackCard(id),false);
  registry[id].passive(stats,0,5);
  assert.equal(stats.int,14);
  assert.equal(stats.ext.renewalDragonology,5);
  const dragon = {Race:"Dragon",Size:"Large"};
  const rates = {damageRace:{dragon:10},resistRace:{dragon:10},resistSize:{large:20}};
  assert.equal(abilities.survivorDragonAffinity(rates,dragon,5,{kind:"weapon"}),1.3);
  assert.equal(abilities.survivorDragonAffinity(undefined,dragon,5,{kind:"magic"}),1.1);
  assert.equal(abilities.survivorDragonAffinity(undefined,{Race:"Demon"},5,{kind:"magic"}),1);
  assert.equal(abilities.survivorDragonAffinity(undefined,null,5,{incoming:true}),1);
  assert.ok(Math.abs(abilities.survivorDragonAffinity(rates,dragon,5,{incoming:true})-.56)<1e-9);
  assert.equal(rates.damageRace.dragon,10);
  assert.equal(rates.resistRace.dragon,10);
  const generator = readFileSync(new URL("./prepare-solo-site.py", import.meta.url),"utf8");
  const line = generator.match(/function survivorIncomingAffinity\(game,enemy,element,physical=false,magic=false\)\{[\s\S]+?\n\}/u)?.[0];
  const armor = generator.match(/function survivorIncomingArmorAffinity\(game,element\)\{[\s\S]+?\n\}/u)?.[0];
  const sizes = generator.match(/function survivorSizeResistance\(rates,bonus\)\{[\s\S]+?\n\}/u)?.[0];
  assert.ok(line&&armor&&sizes);
  const incoming = runInNewContext(sizes+"\n"+armor+"\n"+line+"\nsurvivorIncomingAffinity",{petResists,
    renewalMonsterRecord:enemy=>enemy.record,survivorMonsterCatalog:{},survivorMonsterMapping:{},
    survivorDragonAffinity:abilities.survivorDragonAffinity,renewalCanonicalElement,renewalAttributeRate,
    survivorAttributeTable:scope.survivorAttributeTable,
  });
  assert.equal(incoming({stats},{record:dragon},undefined),.8);
  assert.equal(incoming({stats},{record:{Race:"Brute"}},undefined),1);
});

test("Gloria automatically applies +30 LUK to self without stacking and uses source durations outside the persistent loadout", () => {
  const id="ro_pr_gloria";
  assert.equal(abilities.survivorAutomaticSupport(id),true);
  assert.equal(abilities.survivorAttackCard(id),false);
  for (const [rank,duration] of [[1,10],[5,30]]) {
    const queue=[],weapon=registry[id].create();
    weapon.survivorBaseRank=rank;
    const game={time:2,stats:{luk:8,haste:0,ext:{}},player:{x:0,y:0},enemiesInRadius:()=>[],
      addBuff(){},recomputeStats(){this.stats.luk=8;abilities.survivorRenewalStats(this,this.stats);},
      schedule(seconds,callback){queue.push({seconds,callback});}};
    const aim=weapon.aim(game);
    assert.equal(aim.e,game.player);
    assert.equal(weapon.fire(game),true);
    assert.equal(game.stats.luk,38);
    assert.equal(weapon.aim(game),null);
    assert.equal(weapon.fire(game,aim),false);
    assert.equal(queue.length,1);
    assert.equal(queue[0].seconds,duration);
    game.time+=duration;
    queue[0].callback();
    assert.equal(game.stats.luk,8);
    assert.equal(weapon.aim(game).e,game.player);
  }
});


test("Impositio is an automatic nonstacking +5 per level to physical ATK and MATK", () => {
  const id="impositio", queue=[], weapon=registry[id].create();
  assert.equal(abilities.survivorAutomaticSupport(id),true);
  assert.equal(abilities.survivorAttackCard(id),false);
  weapon.survivorBaseRank=5;
  const game={time:1,player:{},stats:{atk:15,matk:30},
    recomputeStats(){Object.assign(this.stats,{atk:15,matk:30});abilities.survivorRenewalStats(this,this.stats);},
    addBuff(){},schedule(seconds,callback){queue.push({seconds,callback});}};
  assert.equal(weapon.castByLevel(5),1.5);
  assert.equal(renewal[id].cd,30000);
  assert.equal(weapon.fire(game),true);
  assert.equal(game.stats.atk,40);
  assert.equal(game.stats.matk,55);
  assert.equal(weapon.aim(game),null);
  assert.equal(queue[0].seconds,120);
  game.time=121;
  queue[0].callback();
  assert.equal(game.stats.atk,15);
  assert.equal(game.stats.matk,30);
});

test("Kyrie spends its HP and hit budgets once, and only absorbs classified weapon damage", () => {
  const id="ro_pr_kyrie", weapon=registry[id].create();
  assert.equal(abilities.survivorAutomaticSupport(id),true);
  assert.equal(abilities.survivorAttackCard(id),false);
  const game={time:2,player:{},stats:{maxHp:1000},buffs:new Map(),
    addBuff(key){this.buffs.set(key,true);}};
  weapon.survivorBaseRank=10;
  assert.equal(weapon.castByLevel(10),2);
  assert.equal(weapon.fire(game),true);
  assert.equal(game.survivorKyrie.hp,300);
  assert.equal(game.survivorKyrie.hits,10);
  assert.equal(abilities.survivorKyrieAbsorb(game,999,false,true),0);
  assert.equal(game.survivorKyrie.hp,300);
  assert.equal(abilities.survivorKyrieAbsorb(game,50,true,false),0);
  assert.equal(game.survivorKyrie.hp,250);
  assert.equal(abilities.survivorKyrieAbsorb(game,100,true,true),100);
  assert.equal(abilities.survivorKyrieAbsorb(game,200,true,true),150);
  assert.equal(game.survivorKyrie,null);
  assert.equal(game.buffs.size,0);
  assert.equal(weapon.fire(game),true);
  for(let i=0;i<10;i++)assert.equal(abilities.survivorKyrieAbsorb(game,1,true,true),1);
  assert.equal(abilities.survivorKyrieActive(game),false);
  weapon.survivorBaseRank=1;
  assert.equal(weapon.fire(game),true);
  assert.equal(game.survivorKyrie.hp,120);
  assert.equal(game.survivorKyrie.hits,5);
  game.time=12;
  assert.equal(abilities.survivorKyrieAbsorb(game,1,true,true),0);
  assert.equal(weapon.aim(game).e,game.player);
});


test("Lex Aeterna marks one eligible enemy as automatic support, without damaging or refreshing it", () => {
  const id="ro_pr_lexaeterna", weapon=registry[id].create();
  assert.equal(abilities.survivorAutomaticSupport(id),true);
  assert.equal(abilities.survivorAttackCard(id),false);
  assert.equal(renewal[id].delay,3000);
  const frozen={x:64,y:0,freezeUntil:25}, hidden={x:96,y:0,hiddenUntil:25}, blocked={x:128,y:0};
  const far={x:289,y:0}, boss={x:288,y:0,def:{boss:true}};
  const game={time:4,player:{x:0,y:0},walk:{lineClear:(_x,_y,x)=>x!==128},
    priorityEnemies:()=>[frozen,hidden,blocked,far,boss]};
  assert.equal(weapon.aim(game).e,boss);
  assert.equal(weapon.fire(game),true);
  assert.equal(boss.survivorLexUntil,14);
  assert.equal(weapon.aim(game),null);
  assert.equal(weapon.fire(game,{kind:"enemy",e:frozen}),false);
  assert.equal(frozen.survivorLexUntil,undefined);
});

test("Lex Aeterna doubles one landed classified hit per enemy, not fixed, zero or secondary damage", () => {
  const mark={survivorLexUntil:12}, other={survivorLexUntil:12}, game={time:2};
  const damage=abilities.survivorLexDamage;
  assert.equal(damage(game,mark,0,{survivorAttackKind:"weapon"}),0);
  assert.equal(damage(game,mark,50,{survivorAttackKind:"fixed",final:true}),50);
  assert.equal(damage(game,mark,50,{survivorFireExtra:true,survivorCritical:false}),50);
  assert.equal(damage(game,mark,50,{}),50);
  assert.equal(mark.survivorLexUntil,12);
  assert.equal(damage(game,mark,50,{survivorCritical:false}),100);
  assert.equal(damage(game,mark,50,{survivorAttackKind:"magic"}),50);
  assert.equal(damage(game,other,30,{survivorAttackKind:"magic"}),60);
  game.time=12;
  assert.equal(damage(game,{survivorLexUntil:12},50,{survivorAttackKind:"magic"}),50);
  const generator=readFileSync(new URL("./prepare-solo-site.py",import.meta.url),"utf8");
  assert.match(generator,/if\(!h&&!\(survivorSettled>0\)\)return/);
  assert.match(generator,/survivorLexDamage\(this,e,survivorSettled,s\)/);
});


test("Aspersio gives equipped weapons Holy while keeping explicit skill elements", () => {
  const id="ro_pr_aspersio";
  assert.equal(abilities.survivorAutomaticSupport(id),true);
  assert.equal(abilities.survivorAttackCard(id),false);
  const ext={renewalAspersio:true}, target={x:40,y:0,def:{}};
  assert.equal(cast("bash",1,{enemies:[target],ext})[0].effect.element,"holy");
  assert.equal(cast("firebolt",1,{enemies:[target],ext})[0].effect.element,"fire");
  assert.equal(abilities.survivorEndowedWeaponElement({stats:{ext}},"wind"),"holy");
  assert.equal(abilities.survivorEndowedWeaponElement({stats:{ext:{}}},"wind"),"wind");
  assert.match(readFileSync(new URL("./prepare-solo-site.py",import.meta.url),"utf8"),/if\(survivorAccuracy\)\{s=\{[^}]*element:survivorEndowedWeaponElement\(this,s.element\)/);
});

test("Holy and poison endows last the full run, without automatic replacement", () => {
  const holy=registry.ro_pr_aspersio.create(), poison=registry.enchant_poison.create();
  holy.survivorBaseRank=1;
  poison.survivorBaseRank=10;
  const game={time:0,player:{},loadout:{},stats:{ext:{}},buffs:new Map(),weapons:[holy,poison],
    addBuff(key,_value,seconds){this.buffs.set(key,seconds);},
    recomputeStats(){this.stats.ext={};abilities.survivorRenewalStats(this,this.stats);},
    schedule(){assert.fail("Whole-run endows must not schedule expiration");}};
  assert.equal(holy.aim(game),null);
  assert.equal(holy.fire(game,{kind:"self"}),false);
  game.loadout.weapon={wtype:"메이스"};
  assert.equal(poison.fire(game),true);
  assert.equal(game.stats.ext.renewalEnchantPoison,10);
  game.time=599;
  game.recomputeStats();
  assert.equal(holy.aim(game),null);
  assert.equal(game.stats.ext.renewalEnchantPoison,10);
  assert.equal(holy.fire(game,{kind:"self"}),true);
  assert.equal(game.stats.ext.renewalEnchantPoison,undefined);
  assert.equal(game.stats.ext.renewalAspersio,true);
  assert.equal(game.buffs.has("ro_enchant_poison"),false);
  assert.equal(game.buffs.get("ro_ro_pr_aspersio"),Infinity);
  assert.equal(poison.aim(game),null);
  assert.equal(game.survivorWeaponEndow,"ro_pr_aspersio");
  assert.equal(poison.fire(game,{kind:"self"}),true);
  assert.equal(game.stats.ext.renewalAspersio,undefined);
  assert.equal(game.survivorWeaponEndow,"enchant_poison");
});

test("Saved whole-run endows are reapplied only from configured skills", () => {
  const holy=registry.ro_pr_aspersio.create();
  const game={time:560,loadout:{weapon:{}},stats:{ext:{}},weapons:[holy],addBuff(){},
    recomputeStats(){this.stats.ext={};abilities.survivorRenewalStats(this,this.stats);}};
  abilities.survivorRestoreWeaponEndow(game,"enchant_poison");
  abilities.survivorRestoreWeaponEndow(game,"ro_sa_frostweapon");
  assert.equal(game.stats.ext.renewalEnchantPoison,undefined);
  assert.equal(game.survivorWeaponEndow,undefined);
  game.loadout.survivorSupportRanks={};
  abilities.survivorRestoreWeaponEndow(game,"ro_pr_aspersio");
  assert.equal(game.stats.ext.renewalAspersio,undefined);
  delete game.loadout.survivorSupportRanks;
  abilities.survivorRestoreWeaponEndow(game,"ro_pr_aspersio");
  assert.equal(game.stats.ext.renewalAspersio,true);
  assert.equal(game.survivorWeaponEndow,"ro_pr_aspersio");
  for (const id of ["ro_pr_aspersio","enchant_poison","benedictio","ro_sa_flamelauncher","ro_sa_frostweapon","ro_sa_lightningloader","ro_sa_seismicweapon"]) {
    assert.match(abilities.survivorRenewalDescription(id),/整場有效/);
  }
  assert.match(abilities.survivorRenewalDescription("enchant_poison",10),/敵方中毒持續 100 秒/);
  assert.equal(abilities.survivorRenewalAllowed("ro_sa_frostweapon"),true);
});

 test("Sage elemental endows are exclusive whole-run weapon buffs", () => {
  const ids = ["ro_sa_flamelauncher","ro_sa_frostweapon","ro_sa_lightningloader","ro_sa_seismicweapon"];
  const elements = ["fire","water","wind","earth"];
  const weapons = ids.map(id => registry[id].create());
  const game = {time:0,player:{},loadout:{weapon:{}},stats:{ext:{}},buffs:new Map(),weapons,
    addBuff(id,_value,seconds){this.buffs.set(id,seconds);},
    recomputeStats(){this.stats.ext={};abilities.survivorRenewalStats(this,this.stats);}};
  for (const [i,weapon] of weapons.entries()) {
    assert.equal(abilities.survivorAutomaticSupport(ids[i]),true);
    assert.equal(abilities.survivorAttackCard(ids[i]),false);
    assert.equal(weapon.fire(game,{kind:"self"}),true);
    assert.equal(abilities.survivorEndowedWeaponElement(game,"neutral"),elements[i]);
    assert.equal(game.buffs.get("ro_"+ids[i]),Infinity);
    assert.equal(weapons[(i+1)%4].aim(game),null);
    const target={x:40,y:0,def:{}};
    assert.equal(cast("bash",1,{enemies:[target],ext:game.stats.ext})[0].effect.element,elements[i]);
    assert.equal(cast("firebolt",1,{enemies:[target],ext:game.stats.ext})[0].effect.element,"fire");
  }
  game.time=599;game.recomputeStats();
  assert.equal(abilities.survivorEndowedWeaponElement(game,"neutral"),"earth");
  assert.equal(game.survivorRenewalBuffs.size,1);
  const restored={...game,stats:{ext:{}},buffs:new Map(),survivorRenewalBuffs:new Map()};
  abilities.survivorRestoreWeaponEndow(restored,ids[1]);
  assert.equal(abilities.survivorEndowedWeaponElement(restored,"neutral"),"water");
});

 test("Benedictio is a separate whole-run armor endow", () => {
  const armor=registry.benedictio.create(), holy=registry.ro_pr_aspersio.create();
  const game={time:0,player:{},loadout:{weapon:{}},stats:{ext:{}},buffs:new Map(),weapons:[armor,holy],
    addBuff(key,_value,seconds){this.buffs.set(key,seconds);},
    recomputeStats(){this.stats.ext={};abilities.survivorRenewalStats(this,this.stats);}};
  assert.equal(abilities.survivorAutomaticSupport("benedictio"),true);
  assert.equal(abilities.survivorAttackCard("benedictio"),false);
  assert.equal(armor.fire(game,{kind:"self"}),true);
  assert.equal(holy.fire(game,{kind:"self"}),true);
  game.time=599;game.recomputeStats();
  assert.equal(game.stats.ext.renewalArmorEndowElement,"Holy");
  assert.equal(abilities.survivorEndowedWeaponElement(game,"neutral"),"holy");
  assert.equal(armor.aim(game),null);
  assert.equal(game.buffs.get("ro_benedictio"),Infinity);
  const restored={...game,stats:{ext:{}},buffs:new Map(),survivorRenewalBuffs:new Map()};
  abilities.survivorRestoreArmorEndow(restored,"benedictio");
  assert.equal(restored.stats.ext.renewalArmorEndowElement,"Holy");
  assert.equal(restored.stats.ext.renewalWeaponEndowElement,undefined);
  const source=readFileSync(new URL("./prepare-solo-site.py",import.meta.url),"utf8");
  assert.ok(source.includes("renewalArmorEndowElement??game.stats.ext?.renewalLoadout?.defenseElement"));
});

 test("Free Cast allows rank-scaled movement only while casting", () => {
  const id="ro_sa_freecast";
  assert.equal(registry[id].kind,"passive");
  assert.equal(abilities.survivorAttackCard(id),false);
  assert.equal(abilities.survivorAutomaticSupport(id),false);
  const weapon={casting:null};
  const game={weapons:[weapon],stats:{ext:{}}};
  assert.equal(abilities.survivorCastMovementMultiplier(game),1);
  weapon.casting={left:1};
  assert.equal(abilities.survivorCastMovementMultiplier(game),.5);
  for(const rank of [1,5,10]){
    registry[id].passive(game.stats,0,rank);
    assert.equal(abilities.survivorCastMovementMultiplier(game),100/(175-5*rank));
  }
  weapon.casting=null;
  assert.equal(abilities.survivorCastMovementMultiplier(game),1);
  const source=readFileSync(new URL("./prepare-solo-site.py",import.meta.url),"utf8");
  assert.ok(source.includes("survivorCastMovementMultiplier(this)*this.classDef.speed"));
});

 test("Casting continues while moving and retargets without premature cancellation", () => {
  const game={weapons:[{casting:{left:1}}],stats:{ext:{}}};
  for(const rank of [0,1,5,10]){
    game.stats.ext.renewalFreeCast=rank;
    const rate=abilities.survivorCastMovementMultiplier(game);
    assert.ok(rate>=.5&&rate<=.8);
    assert.equal(game.weapons[0].casting.left,1);
  }
  const source=readFileSync(new URL("./prepare-solo-site.py",import.meta.url),"utf8");
  assert.ok(source.includes("if(n)o.st.aim=n;else if(o.left<=0)return this.endCast(a,!1)"));
});

 test("Element fields switch exclusively and Land Protector mitigates only area hits",()=>{
  const ids=["volcano","deluge","ro_sa_violentgale","ro_sa_landprotector"];
  const weapons=ids.map(id=>registry[id].create());
  const game={time:0,player:{},weapons,loadout:{},stats:{ext:{}},hp:100,buffs:new Map(),addBuff(id,_value,seconds){this.buffs.set(id,seconds);},
  recomputeStats(){this.stats={atk:100,matk:100,maxHp:100,ext:{}};abilities.survivorRenewalStats(this,this.stats);}};
  for(const w of weapons)w.survivorBaseRank=5;
  for(const id of ids){assert.equal(abilities.survivorAutomaticSupport(id),true);assert.equal(abilities.survivorAttackCard(id),false);}
  assert.equal(abilities.survivorSelectField(game,ids[0]),true);
  assert.equal(game.stats.atk,130);
  assert.equal(game.stats.matk,130);
  assert.equal(abilities.survivorElementMagicBonus(game.stats,"fire"),20);
  assert.equal(abilities.survivorElementMagicBonus(game.stats,"fire",true),0);
  assert.equal(abilities.survivorSelectField(game,ids[1]),true);
  assert.ok(Math.abs(game.stats.maxHp-115)<1e-8);
  assert.equal(game.stats.atk,100);
  assert.equal(abilities.survivorElementMagicBonus(game.stats,"Water"),20);
  game.stats.ext.upper={holy:5};
  assert.equal(abilities.survivorElementMagicBonus(game.stats,"Holy"),15);
  assert.equal(abilities.survivorElementMagicBonus(game.stats,"Fire"),0);
  assert.equal(abilities.survivorSelectField(game,ids[2]),true);
  assert.equal(abilities.survivorElementMagicBonus(game.stats,"wind"),20);
  assert.equal(abilities.survivorSelectField(game,ids[3]),true);
  assert.equal(abilities.survivorFieldAreaMultiplier(game.stats,true),.75);
  assert.equal(abilities.survivorFieldAreaMultiplier(game.stats,false),1);
  game.time=599;game.recomputeStats();
  assert.equal(game.survivorRenewalBuffs.size,1);
  assert.equal(game.buffs.get("ro_"+ids[3]),Infinity);
  assert.equal(weapons[0].aim(game),null);
  const restored={...game,stats:{ext:{}},buffs:new Map(),survivorRenewalBuffs:new Map()};
  abilities.survivorRestoreField(restored,ids[1]);
  assert.equal(restored.stats.ext.renewalField.id,ids[1]);
});

 test("Hindsight restricts learned magic and rolls Renewal ranks without recursion",()=>{
  assert.equal(abilities.survivorAutomaticSupport("hindsight"),true);
  assert.equal(abilities.survivorAttackCard("hindsight"),false);
  const game={time:0,basicAttack:"basic",player:{},stats:{ext:{renewalHindsight:10}},loadout:{survivorAttackRanks:{firebolt:10,coldbolt:2,earth_spike:5,heavens_drive:5,napalm:10}},schedule(_delay,fn){this.pending=fn;}};
  assert.equal(Array.from(abilities.survivorHindsightOptions(game,3)).join(","),"firebolt,coldbolt");
  assert.ok(abilities.survivorHindsightOptions(game,10).includes("heavens_drive"));
  assert.ok(!abilities.survivorHindsightOptions(game,10).includes("napalm"));
  const roll=(...values)=>()=>values.shift();
  assert.equal(abilities.survivorHindsightRoll(10,10,roll(.19,.14)),5);
  assert.equal(abilities.survivorHindsightRoll(10,10,roll(.19,.15)),4);
  assert.equal(abilities.survivorHindsightRoll(10,10,roll(.19,.5)),2);
  assert.equal(abilities.survivorHindsightRoll(10,2,roll(.19,.9)),1);
  assert.equal(abilities.survivorHindsightRoll(10,10,roll(.2)),0);
  assert.equal(abilities.survivorHindsightRoll(1,10,roll(0,0)),0);
  const enemy={hp:100};
  const hit={src:"basic",survivorCritical:false};
  assert.equal(abilities.survivorHindsightProc(game,enemy,hit,10,roll(0,0)),true);
  assert.equal(typeof game.pending,"function");
  assert.equal(abilities.survivorHindsightProc(game,enemy,{...hit,survivorEquipmentProc:true},10,roll(0,0)),false);
  assert.equal(abilities.survivorHindsightProc(game,enemy,{...hit,part:"技能"},10,roll(0,0)),false);
});

 test("Enemy elemental changes affect only ordinary enemies and expire independently",()=>{
  const game={time:0};
  const target={def:{}}, boss={def:{boss:true}}, mvp={def:{t3:true}};
  for(const id of ["ro_sa_elementfire","ro_sa_elementground","ro_sa_elementwater","ro_sa_elementwind"]){
    assert.equal(abilities.survivorAutomaticSupport(id),true);
    assert.equal(abilities.survivorAttackCard(id),false);
    assert.equal(abilities.survivorApplyEnemyElement(game,boss,id),false);
    assert.equal(abilities.survivorApplyEnemyElement(game,mvp,id),false);
    assert.equal(abilities.survivorApplyEnemyElement(game,target,id),true);
    assert.equal(abilities.survivorEnemyElementOverride(game,target,null).Element,renewal[id].element);
    assert.equal(abilities.survivorApplyEnemyElement(game,target,id),false);
    game.time+=10;
    assert.equal(abilities.survivorEnemyElementOverride(game,target,null),null);
  }
  const tree=read("./survivor-ro-skill-tree.json");
  for(const id of ["ro_sa_castcancel","ro_sa_createcon"]){
    assert.ok(survivorSkillCatalog.removed.includes(id));
    assert.equal(abilities.survivorRenewalAllowed(id),false);
    assert.ok(Object.values(tree.jobs).every(job=>job.skills.every(row=>row.id!==id)));
  }
  assert.equal(tree.jobs.sage.skills.find(x=>x.key==="SA_FREECAST").requires.SA_ADVANCEDBOOK,2);
});

 test("Sage enemy utility preserves boss mechanics",()=>{
  const game={time:0,healPlayer(amount){this.healed=amount;}};
  const normal={def:{},guard:.5,guardUntil:5,hp:1000,maxHp:1000,survivorPendingCasts:new Set([{cancelled:false}])};
  const boss={...normal,def:{boss:true}};
  assert.equal(abilities.survivorDispell(game,boss,5,()=>0),false);
  assert.equal(abilities.survivorSpellbreaker(game,boss,5),false);
  assert.equal(abilities.survivorDispell(game,normal,1,()=>.6),true);
  assert.equal(normal.guard,.5);
  assert.equal(abilities.survivorDispell(game,normal,5,()=>.99),true);
  assert.equal(normal.guard,0);
  assert.equal(abilities.survivorSpellbreaker(game,normal,5),true);
  assert.equal(normal.hp,980);assert.equal(game.healed,10);
  assert.ok([...normal.survivorPendingCasts].every(c=>c.cancelled));
  assert.equal(abilities.survivorSpellbreaker(game,normal,5),false);
  for(const id of ["ro_sa_dispell","ro_sa_spellbreaker"]){
    assert.equal(abilities.survivorAutomaticSupport(id),true);
    assert.equal(abilities.survivorAttackCard(id),false);
  }
});

test("Abracadabra casts one eligible spell through the attack category", () => {
  const id = "abracadabra";
  const weapon = registry[id].create();
  const enemy = {x: 40, y: 0, def: {}};
  const hits = [];
  const game = {
    time: 0, player: {x: 0, y: 0}, stats: {atk: 100, matk: 100},
    loadout: {survivorAttackRanks: {[id]: 3, firebolt: 10}},
    skillMod: () => ({dmg: 0, reach: 0, hit: {}}),
    priorityEnemies: () => [enemy], fxRoom: () => false,
    schedule: (_delay, callback) => callback(),
    damageEnemy: (target, damage, hit) => hits.push({target, damage, hit}),
  };
  assert.equal(abilities.survivorAttackCard(id), true);
  assert.equal(abilities.survivorAutomaticSupport(id), false);
  assert.equal(weapon.noRepeat, true);
  assert.equal(weapon.castByLevel(3), 2);
  assert.equal(weapon.fire(game), true);
  assert.equal(hits.length, 3);
  assert.ok(hits.every(hit => hit.target === enemy && hit.hit.src === "firebolt"));
  enemy.dead = true;
  assert.equal(weapon.fire(game), false);
  assert.equal(hits.length, 3);
});

test("Magic Rod reacts to a classified Elder Willow Fire Bolt and leaves other hit types alone", () => {
  const id = "ro_sa_magicrod";
  const rod = registry[id].create();
  const enemy = {x: 50, y: 0, def: {id: "elder_willow"}, damage: 20, setState() {}};
  const events = [];
  const hits = [];
  const game = {
    time: 0, player: {x: 0, y: 0}, stats: {},
    loadout: {survivorSupportRanks: {[id]: 1}},
    schedule: (seconds, callback) => events.push({seconds, callback}),
    hurtPlayer: (amount, source, fixed, element, normal, ranged, area, kind) => {
      if (!abilities.survivorMagicRodBlocks(game, kind)) hits.push({amount, source, fixed, element, normal, ranged, area});
    },
    addBuff() {},
  };
  assert.equal(abilities.survivorAutomaticSupport(id), true);
  assert.equal(abilities.survivorAttackCard(id), false);
  assert.equal(abilities.survivorTryElderWillowBolt(game, {...enemy, def: {...enemy.def, boss: true}}, 50, () => 0), false);
  assert.equal(abilities.survivorTryElderWillowBolt(game, enemy, 50, () => .049), true);
  assert.equal(events[0].seconds, 1.5);
  assert.equal(rod.aim(game), null);
  game.time = 1.2;
  assert.equal(rod.fire(game), true);
  assert.equal(rod.fire(game), false);
  assert.equal(abilities.survivorMagicRodBlocks(game, "singleMagic"), true);
  for (const type of ["areaMagic", "normal", undefined]) {
    assert.equal(abilities.survivorMagicRodBlocks(game, type), false);
  }
  game.time = 1.5;
  events[0].callback();
  assert.equal(hits.length, 0);
  assert.equal(game.survivorIncomingSingleMagic.size, 0);
  assert.equal(enemy.survivorPendingCasts.size, 0);

  game.time = 5;
  assert.equal(abilities.survivorTryElderWillowBolt(game, enemy, 50, () => 0), true);
  game.time = 6.5;
  events[1].callback();
  assert.deepEqual(hits, Array(3).fill({amount: 43, source: enemy, fixed: false, element: "fire", normal: false, ranged: false, area: false}));
});

test("Removed crafting and reflection leave valid prerequisites for combat skills", () => {
  const tree = read("./survivor-ro-skill-tree.json");
  const replacements = {
    priest: ["ro_pr_aspersio", {PR_IMPOSITIO: 3}],
    blacksmith: ["ore_discovery", {BS_HILTBINDING: 1}],
    alchemist: ["acid_terror", {AM_LEARNINGPOTION: 5}],
  };
  for (const [job, [id, requires]] of Object.entries(replacements)) {
    assert.deepEqual(tree.jobs[job].skills.find(skill => skill.id === id).requires, requires);
  }
  for (const [job, id] of [["archer", "making_arrow"], ["acolyte", "aqua_benedicta"],
    ["crusader", "ro_cr_reflectshield"], ["crusader", "ro_cr_devotion"], ["blacksmith", "ro_bs_dagger"], ["alchemist", "ro_am_pharmacy"]]) {
    assert.ok(survivorSkillCatalog.removed.includes(id));
    assert.equal(abilities.survivorCatalogJobPool(job).includes(id), false);
    assert.equal(abilities.survivorRenewalAllowed(id), false);
    assert.ok(Object.values(tree.jobs).every(row => row.skills.every(skill => skill.id !== id)));
  }
});

test("Removed SP regeneration does not lock Ninja spells or other surviving skill paths", () => {
  const tree = read("./survivor-ro-skill-tree.json");
  const expected = {
    ninja: ["ro_nj_bakuenryu", {NJ_KAENSIN: 7}],
    priest: ["ro_pr_gloria", {PR_KYRIE: 4}],
    taekwon: ["mild_wind", {TK_HPTIME: 5, TK_POWER: 5}],
  };
  for (const [job, [id, requires]] of Object.entries(expected)) {
    assert.deepEqual(tree.jobs[job].skills.find(skill => skill.id === id).requires, requires);
  }
  for (const id of ["ro_nj_ninpou", "sp_recovery", "magnificat", "ro_tk_sptime"]) {
    assert.ok(survivorSkillCatalog.removed.includes(id));
    assert.equal(abilities.survivorRenewalAllowed(id), false);
  }
});

test("Endure protects for seven landed monster hits and has no reflection", () => {
  const endure = registry.endure.create();
  const game = {time: 0, player: {}, loadout: {survivorSupportRanks: {endure: 10}}, buffs: new Map(),
    addBuff(key, _value, seconds) { this.buffs.set(key, seconds); }};
  assert.equal(abilities.survivorAutomaticSupport("endure"), true);
  assert.equal(abilities.survivorAttackCard("endure"), false);
  assert.equal(endure.fire(game), true);
  assert.equal(game.survivorEndure.rank, 10);
  assert.equal(game.buffs.get("ro_endure"), 10);
  assert.equal(endure.aim(game), null);
  abilities.survivorEndureHit(game, undefined);
  assert.equal(game.survivorEndure.remaining, 7);
  for (let index = 0; index < 6; index++) abilities.survivorEndureHit(game, {});
  assert.equal(game.survivorEndure.remaining, 1);
  abilities.survivorEndureHit(game, {});
  assert.equal(game.survivorEndure, null);
  assert.equal(game.buffs.has("ro_endure"), false);
  assert.equal(endure.aim(game).kind, "self");
});

test("Original MVP identity blocks custom poison, bleed and petrification without native flags", () => {
  const enemy = {x: 24, y: 0, hp: 10000, maxHp: 10000, def: {id: "drake"}};
  const game = {time: 0, player: {x: 0, y: 0}, schedule: () => assert.fail("immune target queued a status")};
  assert.equal(abilities.survivorEnvenomPoison(game, enemy, 10, () => 0), false);
  assert.equal(abilities.survivorGunBleeding(game, enemy, 5, 108, () => 0), false);
  assert.equal(abilities.survivorStoneCurse(game, enemy, renewal.stone_curse, 10, () => 0), false);
});

test("Stone Curse uses delayed petrification, Earth defense, and breaks on a later hit", () => {
  const id = "stone_curse";
  const skill = renewal[id];
  const enemy = {x: 64, y: 0, hp: 1000, maxHp: 1000, def: {}};
  const queue = [];
  const game = {time: 0, player: {x: 0, y: 0}, schedule: (seconds, run) => queue.push({at: game.time + seconds, run})};
  assert.equal(abilities.survivorAutomaticSupport(id), true);
  assert.equal(abilities.survivorAttackCard(id), false);
  assert.equal(abilities.survivorStoneCurse(game, {...enemy, x: 65}, skill, 10, () => 0), false);
  assert.equal(abilities.survivorStoneCurse(game, {...enemy, def: {boss: true}}, skill, 10, () => 0), false);
  assert.equal(abilities.survivorStoneCurse(game, {...enemy, def: {undead: true}}, skill, 10, () => 0), false);
  assert.equal(abilities.survivorStoneCurse(game, enemy, skill, 10, () => .60), true);
  assert.equal(queue.length, 0);
  assert.equal(abilities.survivorStoneCurse(game, enemy, skill, 10, () => .59), true);
  assert.equal(queue[0].at, 5);
  assert.equal(enemy.freezeUntil, undefined);
  game.time = 5;
  queue.shift().run();
  assert.equal(enemy.freezeUntil, 17);
  assert.equal(abilities.survivorEnemyElementOverride(game, enemy, null).Element, "Earth");
  assert.deepEqual(queue.map(event => event.at), [10, 15, 17]);
  game.time = 10;
  queue.shift().run();
  assert.equal(enemy.hp, 990);
  game.time = 11;
  abilities.survivorClearStone(game, enemy);
  assert.equal(enemy.petrified, false);
  assert.equal(enemy.freezeUntil, 11);
  game.time = 15;
  queue.shift().run();
  assert.equal(enemy.hp, 990);
});

test("Stone Curse chance and natural expiration are consistent at every rank", () => {
  for (let rank = 1; rank <= 10; rank++) {
    const enemy = {x: 32, y: 0, hp: 1000, maxHp: 1000, def: {}};
    const queue = [];
    const game = {time: 0, player: {x: 0, y: 0}, schedule: (delay, run) => queue.push({at: game.time + delay, run})};
    const chance = (20 + 4 * rank) / 100;
    const castStone = roll => abilities.survivorStoneCurse(game, enemy, renewal.stone_curse, rank, () => roll);
    assert.equal(castStone(chance), true);
    assert.equal(queue.length, 0);
    assert.equal(castStone(chance - .0001), true);
    assert.equal(queue[0].at, 5);
    game.time = 5;
    queue.shift().run();
    assert.equal(enemy.freezeUntil, 17);
    assert.equal(enemy.petrified, true);
    while (queue.length) {
      const {at, run} = queue.shift();
      game.time = at;
      run();
    }
    assert.equal(game.time, 17);
    assert.equal(enemy.hp, 980);
    assert.equal(enemy.survivorStone, null);
    assert.equal(enemy.petrified, false);
    assert.equal(abilities.survivorEnemyElementOverride(game, enemy, {Element: "Fire"}).Element, "Fire");
  }
});

test("Energy Coat applies only to classified non-fixed weapon or magic damage while active", () => {
  const id = "energy_coat";
  const coat = registry[id].create();
  const game = {time: 0, player: {}, addBuff() {}};
  assert.equal(abilities.survivorAutomaticSupport(id), true);
  assert.equal(abilities.survivorAttackCard(id), false);
  assert.equal(coat.castByLevel(1), 5);
  assert.equal(coat.fire(game), true);
  assert.equal(coat.aim(game), null);
  assert.equal(abilities.survivorEnergyCoatMultiplier(game, false, true), .82);
  assert.equal(abilities.survivorEnergyCoatMultiplier(game, false, false, "singleMagic"), .82);
  assert.equal(abilities.survivorEnergyCoatMultiplier(game, true, true), 1);
  assert.equal(abilities.survivorEnergyCoatMultiplier(game, false, false), 1);
  game.time = 10;
  assert.equal(abilities.survivorEnergyCoatMultiplier(game, false, true), 1);
  assert.equal(coat.aim(game).kind, "self");
});

test("ordinary melee attacks the first reachable Ice Wall cell rather than hitting through it", () => {
  const cell = {index: 2, x: 80, y: 16, hp: 30};
  const walk = {mask: Uint8Array.of(1, 1, 0, 1, 1), cellOf: x => Math.floor(x / 32), survivorIceWalls: new Map([[2, cell]])};
  const game = {time: 0, player: {x: 144, y: 16}, walk};
  const enemy = {x: 48, y: 16, attackCd: 0, damage: 20, def: {damage: 20, radius: 16}, setState() {}, face() {}};
  walk.mask[1] = 0;
  const behindTerrain = {...enemy, x: 20, def: {...enemy.def, radius: 60}};
  assert.equal(abilities.survivorTryIceWallMelee(game, behindTerrain), false);
  walk.mask[1] = 1;
  assert.equal(abilities.survivorTryIceWallMelee(game, {...enemy, def: {...enemy.def, boss: true}}), false);
  assert.equal(abilities.survivorTryIceWallMelee(game, enemy), true);
  assert.equal(cell.hp, 10);
  assert.equal(enemy.attackCd, 1.4);
  assert.equal(abilities.survivorTryIceWallMelee(game, enemy), false);
  enemy.attackCd = 0;
  assert.equal(abilities.survivorTryIceWallMelee(game, enemy), true);
  assert.equal(walk.survivorIceWalls.size, 0);
  assert.equal(walk.mask[2], 1);
});

test("Steel Crow grants flat Blitz Beat damage and occupies no attack slot", () => {
  const id = "ro_ht_steelcrow";
  assert.equal(registry[id].kind, "passive");
  assert.equal(abilities.survivorAttackCard(id), false);
  assert.equal(abilities.survivorAutomaticSupport(id), false);
  for (const [rank, bonus] of [[1, 6], [5, 30], [10, 60]]) {
    const stats = {ext: {}};
    registry[id].passive(stats, 1, rank);
    assert.equal(stats.ext.renewalSteelCrowDamage, bonus);
  }
});

test("Falconry enables Renewal Blitz Beat with rank-scaled splash and Steel Crow", () => {
  const weapon = registry.blitz_beat.create();
  weapon.mod = () => ({dmg: 0, hit: {}});
  weapon.survivorBaseRank = 5;
  const target = {x: 144, y: 0, def: {}};
  const edge = {x: 192, y: 48, def: {}};
  const outside = {x: 193, y: 48, def: {}};
  const blocked = {x: 50, y: 0, def: {}};
  const hits = [];
  const game = {
    time: 1, player: {x: 0, y: 0}, stats: {agi: 31, dex: 29, ext: {renewalSteelCrowDamage: 60}},
    walk: {walkable: () => true, lineClear: (_x, _y, x) => x !== 50},
    priorityEnemies: () => [blocked, target], enemiesInRadius: () => [target, edge, outside, target],
    damageEnemy: (enemy, amount) => hits.push({enemy, amount}),
  };
  assert.equal(abilities.survivorAttackCard("blitz_beat"), true);
  assert.equal(registry.ro_ht_falcon.kind, "passive");
  assert.equal(weapon.aim(game), null);
  registry.ro_ht_falcon.passive(game.stats, 1, 1);
  assert.equal(weapon.aim(game).e, target);
  assert.equal(weapon.castByLevel(5), 1);
  assert.equal(weapon.fire(game), true);
  assert.deepEqual(hits, [{enemy: target, amount: 970}, {enemy: edge, amount: 970}]);
  assert.equal(weapon.reach(game), 160);
  game.stats.ext.renewalVultureRank = 2;
  assert.equal(weapon.reach(game), 224);
  game.stats.ext.renewalFalconry = false;
  game.loadout = {survivorAttackRanks: {blitz_beat: 5}};
  assert.equal(weapon.aim(game).e, target);
});

test("Bow auto-Blitz uses the original LUK roll and Job cap without a new attack action", () => {
  const queue = [], hits = [];
  const enemy = {x: 200, y: 0, hp: 200, def: {}};
  const game = {
    time: 1, basicAttack: "bow_hit", weaponBasic: "bow_hit",
    player: {x: 0, y: 0}, charExp: {jobLevel: 21},
    loadout: {survivorAttackRanks: {blitz_beat: 5}, weapon: {wtype: "활"}},
    stats: {luk: 30, agi: 30, dex: 20},
    enemiesInRadius: () => [enemy], schedule: (_, callback) => queue.push(callback),
    damageEnemy: (_, damage, hit) => hits.push({damage, hit}),
  };
  const proc = (hit, roll) => abilities.survivorBlitzBeatProc(game, enemy, hit, 10, () => roll);
  assert.equal(proc({src: "blitz_beat", part: "自動獵鷹突擊"}, 0), false);
  assert.equal(proc({src: "bow_hit", part: "額外傷害"}, 0), false);
  assert.equal(proc({src: "bow_hit"}, .102), false);
  assert.equal(proc({src: "bow_hit"}, .101), true);
  assert.equal(queue.length, 1);
  queue.shift()();
  assert.equal(hits.length, 1);
  assert.equal(hits[0].damage, 282);
  assert.equal(hits[0].hit.part, "自動獵鷹突擊");
});


test("Shockwave Trap is retired without blocking Claymore Trap",()=>{
 const id="ro_ht_shockwave",tree=read("./survivor-ro-skill-tree.json");
 assert.ok(survivorSkillCatalog.removed.includes(id));
 assert.equal(abilities.survivorRenewalAllowed(id),false);
 assert.ok(Object.values(survivorSkillCatalog.byJob).every(job=>!job.includes(id)));
 assert.ok(Object.values(tree.jobs).every(job=>job.skills.every(row=>row.id!==id&&!Object.hasOwn(row.requires??{},"HT_SHOCKWAVE"))));
 assert.deepEqual(tree.jobs.hunter.skills.find(row=>row.key==="HT_CLAYMORETRAP").requires,{HT_BLASTMINE:1,HT_ANKLESNARE:1});
});


test("Falcon Detect reveals real Smokie concealment and preserves boss phases",()=>{
 const queue=[],smokie={x:64,y:0,hp:40,maxHp:100,def:{id:"smokie",radius:15}},boss={x:64,y:0,def:{boss:true},hiddenUntil:20,survivorConcealedUntil:20,survivorConcealOwnsHidden:true};
 const game={time:1,player:{x:64,y:0},stats:{ext:{renewalFalconry:true}},enemies:[smokie,boss],schedule:(delay,run)=>queue.push({delay,run})};
 assert.equal(abilities.survivorTrySmokieHide(game,smokie,20,()=>0),true);
 game.time=1.5;queue.shift().run();assert.equal(smokie.hiddenUntil,6.5);
 const w=registry.detecting.create();w.mod=()=>({reach:0});
 assert.equal(abilities.survivorAutomaticSupport("detecting"),true);
 assert.equal(w.fire(game,w.aim(game)),true);assert.equal(smokie.hiddenUntil,0);assert.equal(boss.hiddenUntil,20);
 assert.equal(w.aim(game),null);
});


test("Manual trap removal cancels pending trap damage and requires Falcon for Spring Trap",()=>{
 const queue=[],monsters=[],hits=[];
 const mine=registry.ro_ht_landmine.create(),remove=registry.ro_ht_removetrap.create(),spring=registry.ro_ht_springtrap.create();
 for(const w of [mine,remove,spring])w.mod=()=>({dmg:0,reach:0,hit:{}});
 const game={state:"playing",time:0,player:{x:0,y:0},stats:{dex:50,int:30,ext:{}},weapons:[mine,remove,spring],enemiesInRadius:()=>monsters,schedule:(delay,run)=>queue.push(run),damageEnemy:(...a)=>hits.push(a),fxRoom:()=>false};
 assert.equal(mine.fire(game,{kind:"ground",e:{x:64,y:0}}),true);
 assert.equal(remove.aim(game),null);assert.equal(spring.aim(game),null);
 assert.equal(abilities.survivorManualTrapRemoval(game,"ro_ht_springtrap"),false);
 assert.equal(abilities.survivorManualTrapRemoval(game,"ro_ht_removetrap"),true);
 monsters.push({x:64,y:0,def:{}});game.time=1;queue.shift()();assert.equal(hits.length,0);assert.equal(queue.length,0);
 monsters.length=0;assert.equal(mine.fire(game,{kind:"ground",e:{x:96,y:0}}),true);
 assert.equal(abilities.survivorManualTrapRemoval(game,"ro_ht_removetrap"),false);
 game.stats.ext.renewalFalconry=true;assert.equal(abilities.survivorManualTrapRemoval(game,"ro_ht_springtrap"),true);
 assert.equal(game.survivorHunterTraps.length,0);
});


test("Beast Strafing fires directly with a bow against eligible races",()=>{
 const hits=[],queue=[];
 const bow=registry.double_strafe.create();bow.mod=()=>({dmg:0,reach:0,hit:{}});
 const target={x:64,y:0,def:{id:"smokie"}},invalid={x:64,y:0,def:{id:"poring"}};
 const game={time:1,zeny:0,player:{x:0,y:0},stats:{atk:100,atkRanged:120,str:20,ext:{renewalFrontAtk:{melee:40,ranged:60},renewalLoadout:{complete:true,weaponType:"Bow"}}},loadout:{weapon:{wtype:"활"}},schedule:(delay,run)=>queue.push(run),damageEnemy:(enemy,damage,hit)=>hits.push({enemy,damage,hit}),fxRoom:()=>false};
 const w={id:"beast_strafing",element:"neutral",reach:()=>288,mod:()=>({dmg:0,hit:{}})};
 assert.equal(abilities.survivorBeastStrafing(game,w,invalid),false);
 assert.equal(abilities.survivorBeastStrafing(game,w,target),true);
 assert.deepEqual(hits.map(h=>h.damage),[252,252]);
 assert.equal(hits[0].hit.survivorWeaponRange,"ranged");
 assert.equal(hits[0].hit.survivorWeaponFrontShare,.5);
 assert.equal(hits[0].hit.survivorWeaponBaseAtk,120);
 assert.equal(abilities.survivorBeastStrafing(game,w,target),true);
 game.time=11;assert.equal(abilities.survivorSpiritActive(game,"ro_sl_hunter"),false);
});


test("Hunter Spirit is carried for the entire run and Beast Strafing is an attack",()=>{
 const game={time:0,loadout:{survivorSupportRanks:{ro_sl_hunter:1},weapon:{wtype:"활"}},weapons:[],slots:[],addWeapon(id){this.weapons.push(registry[id].create());}};
 abilities.survivorEquipLoadoutSupports(game);
 game.time=601;assert.equal(abilities.survivorSpiritActive(game,"ro_sl_hunter"),true);
 assert.equal(abilities.survivorAttackCard("beast_strafing"),true);
 assert.equal(abilities.survivorAutomaticSupport("ro_sl_hunter"),true);
 game.loadout.survivorSupportRanks={};abilities.survivorEquipLoadoutSupports(game);
 assert.equal(abilities.survivorSpiritActive(game,"ro_sl_hunter"),false);
});


test("Carried class spirits apply only their original skill multipliers",()=>{
 const game={time:600,stats:{str:30},survivorSpirit:{id:"ro_sl_crusader",until:Infinity}};
 assert.equal(abilities.survivorSpiritDamageMultiplier(game,"shield_boomerang"),2);
 assert.equal(abilities.survivorSpiritDelayMultiplier(game,"shield_boomerang"),.5);
 assert.equal(abilities.survivorSpiritDamageMultiplier(game,"sonic_blow"),1);
 game.survivorSpirit.id="ro_sl_assasin";assert.equal(abilities.survivorSpiritDamageMultiplier(game,"sonic_blow"),2);assert.equal(abilities.survivorSpiritDelayMultiplier(game,"sonic_blow"),.5);
 game.survivorSpirit.id="ro_sl_priest";assert.equal(abilities.survivorSpiritDamageMultiplier(game,"holy_light"),5);
 game.survivorSpirit.id="ro_sl_hunter";assert.equal(abilities.survivorBeastBaneBonus({Race:"Brute"},5,game),50);assert.equal(abilities.survivorBeastBaneBonus({Race:"Brute"},0,game),0);
});


test("Sage Spirit removes random downgrade and raises elemental bolt cap",()=>{
 assert.equal(abilities.survivorHindsightRoll(10,10,()=>.1,true,true),10);
 assert.equal(abilities.survivorHindsightRoll(10,7,()=>.1,true,true),7);
 assert.equal(abilities.survivorHindsightRoll(10,10,()=>.1,true,false),5);
 assert.equal(abilities.survivorHindsightRoll(10,10,()=>.9,true,true),0);
});
test("Advanced Adrenaline requires Smith Spirit, an eligible weapon and no overlapping rush",()=>{
 const game={time:1,stats:{ext:{renewalLoadout:{mainWeapon:{},complete:true,weaponType:"1hSword"}}},survivorRenewalBuffs:new Map()};
 assert.equal(abilities.survivorAdvancedAdrenalineReady(game),false);
 game.survivorSpirit={id:"ro_sl_blacksmith",until:Infinity};assert.equal(abilities.survivorAdvancedAdrenalineReady(game),true);
 game.stats.ext.renewalLoadout.weaponType="Bow";assert.equal(abilities.survivorAdvancedAdrenalineReady(game),false);
 game.stats.ext.renewalLoadout.weaponType="1hSword";game.survivorRenewalBuffs.set("ro_bs_adrenaline",{until:5});assert.equal(abilities.survivorAdvancedAdrenalineReady(game),false);
});


test("Alchemist Spirit increases only carried Aid Potion healing, for the entire run",()=>{
 const id="ro_sl_alchemist",game={time:0,charExp:{level:100},stats:{ext:{},vit:0},skillLevel:()=>0,
  loadout:{survivorSupportRanks:{[id]:1}},weapons:[],slots:[],addWeapon(key){this.weapons.push(registry[key].create())}};
 assert.equal(abilities.survivorRenewalAllowed(id),true);
 assert.equal(abilities.survivorAutomaticSupport(id),true);
 const heal=()=>abilities.survivorPotionPitcherHeal(game,4,()=>0);
 assert.equal(heal(),455);
 abilities.survivorEquipLoadoutSupports(game);game.time=601;
 assert.equal(heal(),910);
 assert.equal(abilities.survivorSpiritDamageMultiplier(game,"demonstration"),1);
 game.loadout.survivorSupportRanks={};abilities.survivorEquipLoadoutSupports(game);
 assert.equal(heal(),455);
});

test("unsupported party effects cannot be selected or grant substitute damage",()=>{
 for(const id of ["ro_sl_monk","ro_sl_wizard","ro_sl_rogue","ro_sl_soullinker","ro_sl_barddancer","peaceful_break","ro_sg_friend"]){
  assert.equal(abilities.survivorRenewalAllowed(id),false,id);
  assert.equal(abilities.survivorAutomaticSupport(id),false,id);
  const game={time:601,survivorSpirit:{id,until:Infinity}};
  for(const key of ["back_stab","raid","chain_combo","esma","demonstration","ro_dc_throwarrow","ro_ba_musicalstrike"])
   assert.equal(abilities.survivorSpiritDamageMultiplier(game,key),1);
 }
});

test("Es spells retain Renewal size ratios and direct casting",()=>{
 assert.ok(Math.abs(abilities.survivorEsRatio("estin",7,99,"small")-1.7)<1e-9);
 assert.equal(abilities.survivorEsRatio("estin",7,99,"large"),.01);
 assert.equal(abilities.survivorEsRatio("estun",7,99,"medium"),1.35);
 assert.equal(abilities.survivorEsRatio("esma",10,100,"large"),1.4);
});

test("Estun adds its rank-scaled stun only to ordinary medium targets",()=>{
 const id = "estun";
 for (let rank = 1; rank <= 7; rank++) {
  for (const [def, applies] of [[{size:"small"},false],[{size:"medium"},true],
      [{size:"large"},false],[{size:"medium",boss:true},false],[{size:"medium",t3:true},false]]) {
   const [attack] = cast(id, rank, {enemies:[{x:32,y:0,def}]});
   assert.equal(attack.effect.stun, applies ? 1.5 : undefined);
   assert.equal(attack.effect.stunChance, applies ? (30 + 10 * rank) / 100 : undefined);
  }
 }
});

test("Es support effects expire, exclude bosses and enable Esma",()=>{
 const game={time:1},enemy={def:{}};
 assert.equal(abilities.survivorEsSupport(game,{id:"ro_sl_ske"},{duration:10000},enemy,1),true);
 assert.equal(abilities.survivorEsSupport(game,{id:"ro_sl_ske"},{duration:10000},enemy,1),false);
 const stats={hardDef:100,softDef:50,softMdef:20};abilities.survivorEsDefense(game,enemy,stats);assert.equal(stats.hardDef,50);assert.equal(stats.softDef,25);
 assert.equal(abilities.survivorEsSupport(game,{id:"ro_sl_ska"},{duration:10000},{def:{boss:true}},1),false);
 game.time=11;assert.equal(abilities.survivorEsEffectActive(game,enemy,"ro_sl_ske"),false);
});

test("Soul Linker excludes SP-only Kaina and reflection Kaite",()=>{
 const tree=read("./survivor-ro-skill-tree.json");
 for(const id of ["ro_sl_kaina","ro_sl_kaite"]){
  assert.ok(survivorSkillCatalog.removed.includes(id));
  assert.equal(survivorSkillCatalog.renewal[id],undefined);
  assert.ok(!survivorSkillCatalog.byJob.soul_linker.includes(id));
  assert.ok(!tree.jobs.soul_linker.skills.some(x=>x.id===id));
 }
});

test("Mild Wind uses original seven elements and applies without a weapon",()=>{
 const elements=["earth","wind","water","fire","ghost","dark","holy"];
 for(let rank=1;rank<=7;rank++)assert.equal(abilities.survivorMildWindElement(rank),elements[rank-1]);
 const game={survivorMildWind:"ghost",stats:{ext:{}}};
 assert.equal(abilities.survivorEndowedWeaponElement(game,"neutral"),"ghost");
 game.survivorMildWind=null;assert.equal(abilities.survivorEndowedWeaponElement(game,"neutral"),"neutral");
});

test("鞭子與樂器沿用弓的箭矢屬性，切換武器、還原及屬性優先序",()=>{
 for(const [type,name] of [["Musical","악기"],["Whip","채찍"],["Bow","활"]]){
  for(const byType of [true,false]){
   const game={basicAttack:"basic",weaponBasic:"basic",loadout:{weapon:{wtype:byType?undefined:name}},stats:{ext:{renewalLoadout:{weaponType:byType?type:undefined}}}};
   const basic={src:"basic",element:"neutral"};
   for(const element of ["neutral","fire","water","wind","earth","holy","dark","ghost","poison"]){
    assert.equal(abilities.survivorSelectAttackElement(game,"arrow",element),true);
    assert.equal(abilities.survivorBasicElementOverride(game,basic).element,element);
    assert.equal(abilities.survivorEndowedWeaponElement(game,"neutral"),element);
   }
   assert.equal(abilities.survivorSelectAttackElement(game,"arrow","invalid"),false);
   abilities.survivorRestoreAttackElements(game,{arrow:"ghost"});
   assert.equal(abilities.survivorEndowedWeaponElement(game,"neutral"),"ghost");
   assert.equal(abilities.survivorBasicElementOverride(game,{src:"spell",element:"fire"}).element,"fire");
   game.survivorConverterElement="water";
   assert.equal(abilities.survivorEndowedWeaponElement(game,"neutral"),"water");
   game.survivorConverterElement=null;
   game.stats.ext.renewalLoadout.weaponType="Dagger";
   game.loadout.weapon.wtype="단검";
   assert.equal(abilities.survivorSelectAttackElement(game,"arrow","fire"),false);
   assert.equal(abilities.survivorEndowedWeaponElement(game,"neutral"),"neutral");
  }
 }
});

test("Battle elemental selectors validate learned wind and bow eligibility, restore choices",()=>{
 const game={survivorMildWindRank:3,loadout:{weapon:{wtype:"활"}},stats:{ext:{}}};
 assert.equal(abilities.survivorSelectAttackElement(game,"wind","holy"),false);
 assert.equal(abilities.survivorSelectAttackElement(game,"wind","water"),true);
 assert.equal(abilities.survivorSelectAttackElement(game,"arrow","ghost"),true);
 assert.equal(abilities.survivorSelectAttackElement(game,"converter","holy"),false);
 abilities.survivorRestoreAttackElements(game,{wind:"earth",arrow:"fire",converter:"wind"});
 assert.equal(abilities.survivorEndowedWeaponElement(game,"neutral"),"earth");
 game.survivorMildWind=null;assert.equal(abilities.survivorEndowedWeaponElement(game,"neutral"),"wind");
 abilities.survivorSelectAttackElement(game,"converter","");assert.equal(abilities.survivorEndowedWeaponElement(game,"neutral"),"fire");
 game.loadout.weapon.wtype="검";assert.equal(abilities.survivorSelectAttackElement(game,"arrow","water"),false);
 assert.equal(abilities.survivorEndowedWeaponElement(game,"neutral"),"neutral");
});

test("Element switching affects ordinary hits without requiring mapped accuracy and leaves fixed effects unchanged",()=>{
 const game={basicAttack:"bow",weaponBasic:"bow",loadout:{weapon:{wtype:"활"}},stats:{ext:{}},survivorArrowElement:"water"};
 const hit={src:"bow",element:"neutral"};
 assert.equal(abilities.survivorBasicElementOverride(game,hit).element,"water");
 assert.equal(abilities.survivorBasicElementOverride(game,hit).survivorSwitchedElement,true);
 game.survivorConverterElement="fire";assert.equal(abilities.survivorBasicElementOverride(game,hit).element,"fire");
 for(const other of [{...hit,final:true},{...hit,part:"技能"},{...hit,survivorFireExtra:true},{src:"firebolt",element:"fire"}])assert.equal(abilities.survivorBasicElementOverride(game,other),other);
 game.basicAttack="magic";assert.equal(abilities.survivorBasicElementOverride(game,{src:"magic",element:"neutral"}).element,"neutral");
 game.survivorMildWind="holy";assert.equal(abilities.survivorBasicElementOverride(game,{src:"magic",element:"neutral"}).element,"holy");
});

test("魔力拳可用已學但未攜帶的三箭，僅套用選中箭術的傷害卡，無箭時不掛常駐",()=>{
 const row=read("./survivor-upper.json").SO_SPELLFIST,id=row.id;
 const q={...scope,survivorUpgradeRate,survivorUpperData:{SO_SPELLFIST:row},survivorSkillCatalog:{renewal:{}},
   we:{bash:we.bash},re:{icons:new Set(),strs:new Map()}};
 runInNewContext(["survivor-skill-hp.js","survivor-renewal-skills.js","survivor-upper.js"].map(f=>readFileSync(new URL(f,import.meta.url),"utf8")).join("\n")+
   "\nsurvivorRegisterUpper();survivorApplyRenewalDefinitions(we);",q);
 const enter=(upperRanks,carried={})=>{
   const fist=q.we[id].create();
   const g={time:0,drEntryPlayed:true,basicAttack:"weapon",weaponBasic:"weapon",player:{},weapons:[fist],slots:[],
     loadout:{survivorSupportRanks:{[id]:10},survivorAttackRanks:carried},stats:{ext:{renewalLoadout:{upperRanks}}},
     buffs:new Map(),addBuff(k,_,seconds){this.buffs.set(k,seconds)},
     recomputeStats(){this.stats.ext.upper={};for(const b of this.survivorRenewalBuffs.values())b.apply(this.stats)},
     sharedUpgrades:w=>w,fxRoom:()=>false};
   q.survivorStartBuffs(g);
   return g;
 };
 const punch=g=>q.survivorBasicElementOverride(g,{src:g.basicAttack,element:"neutral"});
 const g=enter({firebolt:10,coldbolt:8,lightning:3});
 assert.equal(g.buffs.get("ro_"+id),Infinity);
 assert.deepEqual(Array.from(q.survivorElementOptions(g,"fist")),["firebolt","coldbolt","lightning"]);
 g.time=500;g.recomputeStats();g.survivorConverterElement="earth";
 for(const [bolt,element,ratio] of [["firebolt","fire",14.5],["coldbolt","water",12.5],["lightning","wind",7.5]]){
   q.survivorRestoreAttackElements(g,{fist:bolt});
   const hit=punch(g);
   assert.deepEqual([hit.src,hit.element,hit.survivorFistRatio,hit.survivorRunDamageRate],[bolt,element,ratio,1]);
 }
 assert.deepEqual(g.loadout.survivorAttackRanks,{});
 assert.deepEqual(g.weapons.map(w=>w.id),[id]);
 const carried=enter({firebolt:7,coldbolt:8},{firebolt:10});
 carried.weapons[0].up={dmg:1};
 carried.weapons.push({id:"firebolt",up:{dmg:2.25}});
 assert.equal(punch(carried).survivorFistRatio,14.5);
 assert.equal(punch(carried).survivorRunDamageRate,1+survivorUpgradeRate("dmg",2.25));
 assert.equal(q.survivorSelectAttackElement(carried,"fist","lightning"),false);
 assert.equal(q.survivorSelectAttackElement(carried,"fist","coldbolt"),true);
 assert.equal(punch(carried).survivorRunDamageRate,1);
 const none=enter({});
 assert.equal(none.survivorPermanentSkills.has(id),false);
 assert.equal(none.buffs.has("ro_"+id),false);
 assert.equal(none.weapons[0].aim(none),null);
 assert.equal(punch(none).src,"weapon");
});

test("Taekwon kicks require carried stance and an unexpired normal attack combo",()=>{
 const game={time:1,basicAttack:"fist",weaponBasic:"fist",player:{},stats:{agi:50,dex:20},weapons:[{id:"heel_drop"}],survivorKickStances:["ro_tk_readydown"]};
 const hit={src:"fist"},enemy={};
 assert.equal(abilities.survivorKickProc(game,enemy,hit,1,()=>.15),false);
 assert.equal(abilities.survivorKickProc(game,enemy,hit,1,()=>.149),true);
 assert.equal(abilities.survivorKickReady(game,"heel_drop"),true);
 assert.equal(abilities.survivorKickReady(game,"counter_kick"),false);
 assert.equal(abilities.survivorKickProc(game,enemy,hit,1,()=>0),false);
 game.time=3;assert.equal(abilities.survivorKickReady(game,"heel_drop"),false);
 assert.equal(abilities.survivorKickProc(game,enemy,{...hit,part:"技能"},1,()=>0),false);
});

test("Taekwon Tumbling, Flying Kick and Kihop use isolated combat conditions",()=>{
 const game={time:1,survivorTumble:true,stats:{agi:0,dex:0,ext:{renewalKihop:5}},charExp:{level:99}};
 assert.equal(abilities.survivorTumbleBlock(game,false,()=>0),false);
 assert.equal(abilities.survivorTumbleBlock(game,true,()=>.2),false);
 assert.equal(abilities.survivorTumbleBlock(game,true,()=>.19),true);
 assert.equal(abilities.survivorJumpKickRatio(game,7),396);
 game.time=3;assert.equal(abilities.survivorJumpKickRatio(game,7),100);
 assert.equal(abilities.survivorKihopMultiplier(game,{survivorAttackKind:"weapon"}),2);
 assert.equal(abilities.survivorKihopMultiplier(game,{survivorAttackKind:"magic"}),1);
 assert.equal(abilities.survivorKihopMultiplier(game,{survivorAttackKind:"weapon",final:true}),1);
});

test("Star Gladiator carried comforts follow Renewal formulas independently",()=>{
 const game={charExp:{level:100},survivorStarComfort:{ro_sg_sun_comfort:4,ro_sg_moon_comfort:4,ro_sg_star_comfort:4}};
 const stats={dex:40,luk:20,ext:{}};abilities.survivorStarComfortStats(game,stats);
 assert.equal(stats.ext.renewalSunComfort,80);assert.equal(stats.ext.renewalMoonComfort,16);assert.equal(stats.ext.renewalStarComfort,12);
 game.survivorStarComfort={};const empty={dex:40,luk:20,ext:{}};abilities.survivorStarComfortStats(game,empty);assert.equal(empty.ext.renewalSunComfort,undefined);
});

test("Celestial warmth uses one scheduled attack and excludes overlapping warmth and boss knockback",()=>{
 const ordinary={x:20,y:0,def:{}},boss={x:0,y:20,def:{boss:true}},outside={x:49,y:0,def:{}};const hits=[];
 const game={time:1,player:{x:0,y:0},stats:{atk:100,ext:{}},enemiesInRadius:()=>[ordinary,boss,outside],damageEnemy:(e,n,h)=>hits.push({e,n,h})};
 const w={id:"warmth_sun",element:"neutral",mod:()=>({dmg:0,hit:{}})};const skill={duration:[10000,20000,60000]};
 assert.equal(abilities.survivorWarmthAttack(game,w,skill,3),true);assert.equal(hits.length,2);assert.equal(hits[0].n,100);assert.equal(hits[0].h.knock,64);assert.equal(hits[1].h.knock,undefined);
 assert.equal(abilities.survivorWarmthReady(game,"ro_sg_star_warm"),false);game.time=61;assert.equal(abilities.survivorWarmthReady(game,"ro_sg_star_warm"),true);
});

test("Celestial hatred maps size and caps anger and experience by family",()=>{
 const stats={str:80,dex:60,luk:30,ext:{renewalStarAnger:{sun:3,moon:1,star:3},renewalStarBless:{sun:5,moon:2,star:5}}};
 assert.equal(abilities.survivorCelestialFamily("Small"),"sun");assert.equal(abilities.survivorCelestialFamily(1),"moon");assert.equal(abilities.survivorCelestialFamily("Large"),"star");assert.equal(abilities.survivorCelestialFamily(undefined),null);
 assert.equal(abilities.survivorCelestialAngerRate(stats,99,"sun"),63);assert.equal(abilities.survivorCelestialAngerRate(stats,99,"moon"),21);assert.equal(abilities.survivorCelestialAngerRate(stats,99,"star"),75);assert.equal(abilities.survivorCelestialAngerRate(stats,999,"moon"),25);
 assert.equal(abilities.survivorCelestialBlessRate(stats,"sun"),50);assert.equal(abilities.survivorCelestialBlessRate(stats,"moon"),20);assert.equal(abilities.survivorCelestialBlessRate(stats,"star"),100);assert.equal(abilities.survivorCelestialBlessRate(stats,null),0);
});

test("Star fusion requires carried spirit and charges once per weapon action",()=>{
 const game={time:1,survivorFusionCarried:true,survivorSpirit:{id:"ro_sl_star",until:Infinity},stats:{maxHp:1000},hp:100,player:{},basicAttack:"fist",weaponBasic:"fist"};
 assert.equal(abilities.survivorFusionWeaponHit(game,{src:"fist"}),true);assert.equal(abilities.survivorFusionWeaponHit(game,{src:"firebolt",survivorAttackKind:"magic"}),false);
 game.survivorFusionPending="fist";assert.equal(abilities.survivorFusionCost(game,{id:"fist"}),true);assert.equal(game.hp,80);assert.equal(abilities.survivorFusionCost(game,{id:"fist"}),false);
 game.hp=5;game.survivorFusionPending="fist";abilities.survivorFusionCost(game,{id:"fist"});assert.equal(game.hp,1);
 game.survivorSpirit=null;assert.equal(abilities.survivorFusionActive(game),false);
 assert.equal(abilities.survivorStarDevilRate(10,49),0);assert.equal(abilities.survivorStarDevilRate(10,50),11);
});

test("Carried songs apply only their own permanent stat bonuses",()=>{
 const game={survivorSelfSongs:{ro_ba_whistle:10,ro_ba_assassincross:10,ro_ba_poembragi:10,ro_ba_appleidun:10,ro_dc_humming:10,ro_dc_fortunekiss:10,ro_bd_richmankim:5,drum_battlefield:5,siegfried:5,ro_bd_ringnibelungen:5}};
 const stats={ext:{},maxHp:1000,atk:100,critChance:0};abilities.survivorSelfSongStats(game,stats);
 assert.equal(stats.maxHp,1200);assert.equal(stats.atk,168);assert.equal(stats.ext.songFlee,38);assert.equal(stats.ext.songPerfectFlee,50);assert.equal(stats.ext.songAspd,20);assert.equal(stats.ext.songHit,40);assert.equal(stats.ext.songDef,75);assert.equal(stats.ext.songExp,.6);assert.equal(stats.critChance,.1);assert.equal(abilities.survivorSongResistance(stats,"fire"),.85);assert.equal(abilities.survivorSongResistance(stats,"holy"),1);
 const empty={atk:10};abilities.survivorSelfSongStats({},empty);assert.deepEqual(empty,{atk:10});
});

test("Additional carried song effects do not control bosses or require performance",()=>{
 const stats={ext:{}};abilities.survivorSelfSongStats({survivorSelfSongs:{dissonance:5,lullaby:1,ro_bd_eternalchaos:1,lokis_veil:1,ro_dc_dontforgetme:10}},stats);
 assert.equal(stats.ext.songDissonance,80);assert.equal(stats.ext.songChaos,true);assert.equal(stats.ext.songLoki,true);
 const events=[];const game={stats,applyStatus:(e,h)=>events.push(h)};abilities.survivorSongHit(game,{hp:100,def:{boss:true}},{},10,()=>0);assert.equal(events.length,0);abilities.survivorSongHit(game,{hp:100,def:{}},{},10,()=>0);assert.equal(events.length,2);
});

test("Removed bard and dancer control skills cannot return through old loadouts or trees",()=>{
 const tree=read('./survivor-ro-skill-tree.json');
 for(const id of ["ro_ba_frostjoker","ro_dc_scream","ro_ba_pangvoice","ro_dc_winkcharm"]){
  assert.ok(survivorSkillCatalog.removed.includes(id));
  assert.equal(renewal[id],undefined);
  assert.equal(survivorSkillCatalog.ported[id],undefined);
  assert.ok(!abilities.survivorRenewalAllowed(id));
  assert.ok(Object.values(survivorSkillCatalog.byJob).every(pool=>!pool.includes(id)));
  assert.ok(Object.values(tree.jobs).every(job=>job.skills.every(s=>s.id!==id)));
 }
});

test("Multiplayer resurrection, trade, identification and stone collection are excluded",()=>{
 const tree=read('./survivor-ro-skill-tree.json');
 for(const id of ["ro_all_resurrection","ro_pr_redemptio","ro_mc_identify","vending","ro_all_buying_store","ro_tf_pickstone"]){
  assert.ok(survivorSkillCatalog.removed.includes(id));assert.equal(renewal[id],undefined);assert.equal(survivorSkillCatalog.ported[id],undefined);assert.ok(!abilities.survivorRenewalAllowed(id));assert.ok(Object.values(survivorSkillCatalog.byJob).every(pool=>!pool.includes(id)));assert.ok(Object.values(tree.jobs).every(job=>job.skills.every(s=>s.id!==id)));
 }
 const turn=tree.jobs.priest.skills.find(s=>s.key==="PR_TURNUNDEAD");assert.deepEqual(turn.requires,{PR_LEXDIVINA:3,PR_STRECOVERY:1});
});

test("Pinned skill timing reaches the shared attack delay and the support cast and cooldown",()=>{
 for(const id of ["ro_nj_issen","ro_gs_bullseye","ro_gs_piercingshot","desperado","ground_drift","abracadabra"])
   assert.equal(renewal[id].cd,0,id);
 for(const [id,delay] of Object.entries({
  grand_cross:500,ro_gs_bullseye:1000,desperado:1000,ground_drift:1000,
  ro_gs_piercingshot:500,brandish_spear:500,ro_nj_issen:3000,ro_pr_strecovery:2000,
 }))assert.equal(renewal[id].delay,delay,id);
 const game={stats:{dex:265,int:0,ext:{}},loadout:{survivorSupportRanks:{ro_pr_suffragium:3}}};
 const suffragium=registry.ro_pr_suffragium.create();
 suffragium.mod=()=>({cd:0,cast:0});
 assert.equal(suffragium.castByLevel(3),1.5);
 assert.equal(suffragium.finalCastTime(game),.5);
 assert.equal(suffragium.finalCooldown(game),30);
 assert.equal(registry.crazy_uproar.create().castByLevel(1),1.3);
});

test("Priest recovery and suffragium are support-only and recovery respects disabled actions",()=>{
 for(const id of ["ro_pr_suffragium","ro_pr_strecovery"]){assert.ok(abilities.survivorRenewalAllowed(id));assert.ok(abilities.survivorAutomaticSupport(id));assert.ok(!abilities.survivorAttackCard(id));}
 const game={time:1,player:{},survivorPlayerStatuses:{blind:10,curse:10,poison:10}};
 assert.equal(abilities.survivorRenewalSupport(game,{id:"ro_pr_strecovery",rank:1},renewal.ro_pr_strecovery),false);
 assert.deepEqual(game.survivorPlayerStatuses,{blind:10,curse:10,poison:10});
 game.survivorPlayerStatuses={curse:10,stun:10};assert.equal(abilities.survivorRenewalSupport(game,{id:"ro_pr_strecovery",rank:1},renewal.ro_pr_strecovery),false);
});

test("Turn Undead uses Renewal chance, holy fallback and boss immunity",()=>{
 assert.equal(abilities.survivorTurnUndeadChance(10,100,100,100,100,100),.4);
 assert.equal(abilities.survivorTurnUndeadChance(10,999,999,999,1,100),.7);
 const hits=[],game={time:0,stats:{matk:100,int:100,luk:100},charExp:{level:100},damageEnemy:(e,d,h)=>hits.push({d,h})},w={id:"ro_pr_turnundead"};
 const mob={hp:1000,maxHp:2000,def:{undead:true}};
 assert.equal(abilities.survivorTurnUndead(game,w,mob,10,()=>0),true);assert.equal(hits[0].d,1000);assert.equal(hits[0].h.final,true);
 assert.equal(abilities.survivorTurnUndead(game,w,{...mob,def:{undead:true,boss:true}},3,()=>0),true);assert.equal(hits[1].d,300);assert.equal(hits[1].h.ignoreDefense,true);
 assert.equal(abilities.survivorTurnUndead(game,w,{...mob,def:{}},10,()=>0),false);
});

test("Signum Crucis reduces hard DEF only and excludes bosses",()=>{
 assert.ok(abilities.survivorAutomaticSupport("signum_crucis"));assert.ok(!abilities.survivorAttackCard("signum_crucis"));
 const stats={hardDef:101,softDef:50,hardMdef:30};assert.deepEqual(abilities.survivorSignumDefense({def:{},survivorSignumDef:50},{...stats}),{hardDef:51,softDef:50,hardMdef:30});
 assert.deepEqual(abilities.survivorSignumDefense({def:{boss:true},survivorSignumDef:50},{...stats}),stats);
});

test("Lex Divina delays silence, blocks audited monster skills and excludes bosses",()=>{
 const scheduled=[],game={time:0,player:{},schedule:(d,fn)=>scheduled.push({d,fn})};
 const enemy={def:{id:"elder_willow"},hp:100};
 assert.ok(abilities.survivorAutomaticSupport("ro_pr_lexdivina"));assert.ok(!abilities.survivorAttackCard("ro_pr_lexdivina"));
 assert.equal(abilities.survivorLexDivina(game,enemy,6),true);assert.equal(scheduled[0].d,1);assert.equal(abilities.survivorLexDivina(game,enemy,6),false);
 game.time=1;scheduled[0].fn();assert.equal(enemy.survivorSilenceUntil,61);assert.equal(abilities.survivorEnemySilenced(game,enemy),true);
 assert.equal(abilities.survivorTryElderWillowBolt(game,enemy,10,()=>0),false);
 assert.equal(abilities.survivorLexDivina(game,{def:{id:"elder_willow",boss:true}},6),false);
 game.time=61;assert.equal(!!abilities.survivorEnemySilenced(game,enemy),false);
});

test("Lex Divina expires at the configured rank duration after its application delay", () => {
  const durations = [30, 35, 40, 45, 50, 60, 60, 60, 60, 60];
  for (const [index, duration] of durations.entries()) {
    const enemy = {def: {id: "elder_willow"}, hp: 100};
    const queue = [];
    const game = {time: 0, player: {}, schedule: (delay, run) => queue.push({delay, run})};
    assert.equal(abilities.survivorLexDivina(game, enemy, index + 1), true);
    assert.equal(queue[0].delay, 1);
    assert.equal(!!abilities.survivorEnemySilenced(game, enemy), false);
    game.time = 1;
    queue.shift().run();
    assert.equal(enemy.survivorSilenceUntil, 1 + duration);
    game.time = duration + .999;
    assert.equal(abilities.survivorEnemySilenced(game, enemy), true);
    game.time = duration + 1;
    assert.equal(abilities.survivorEnemySilenced(game, enemy), false);
  }
});

test("Occult Impaction uses rank-scaled weapon damage and two-cell range",()=>{
 const hits=[],game={time:0,player:{x:0,y:0},stats:{atk:100,ext:{}},damageEnemy:(e,d,h)=>hits.push({d,h})},w={id:"ro_mo_investigate",rank:5,element:"neutral",mod:()=>({dmg:0})};
 const e={x:64,y:0,hp:1000,def:{}};
 assert.equal(abilities.survivorRenewalAttack(game,w,renewal.ro_mo_investigate,{e}),true);assert.equal(hits[0].d,500);assert.equal(hits[0].h.element,"neutral");assert.equal(hits[0].h.survivorAttackKind,"weapon");assert.equal(hits[0].h.ignoreDefense,true);assert.equal(hits[0].h.survivorIgnoreElement,true);
 assert.equal(abilities.survivorRenewalAttack(game,w,renewal.ro_mo_investigate,{e:{...e,x:65}}),false);assert.equal(hits.length,1);
});

test("浸透勁：波利後 DEF 轉換與武器屬性乘區",()=>{
 const hits=[],game={time:0,player:{x:0,y:0},stats:{atk:100,ext:{}},damageEnemy:(e,d,h)=>hits.push({d,h})};
 const e={x:32,y:0,hp:1000,def:{id:"poring"}};
 for(const [element,expected] of [["neutral",505],["wind",755],["fire",455]]){
  const w={id:"ro_mo_investigate",rank:5,element,mod:()=>({dmg:0})};
  assert.equal(abilities.survivorRenewalAttack(game,w,renewal.ro_mo_investigate,{e}),true);
  assert.equal(hits.at(-1).d,expected,element);
  assert.equal(hits.at(-1).h.ignoreDefense,true);
 }
});

test("Raging Trifecta replaces one normal weapon action at fixed thirty percent",()=>{
 const profile=abilities.survivorTripleAttackProfile;
 assert.equal(profile(0,0),null);assert.equal(profile(10,.3),null);
 assert.equal(profile(1,.299).multiplier,1.2);assert.equal(profile(10,0).multiplier,3);assert.equal(profile(10,0).hits,3);
 const stats={ext:{}};abilities.survivorRenewalPassive(stats,10,renewal.ro_mo_tripleattack);assert.equal(stats.ext.renewalTripleAttack,10);assert.ok(!abilities.survivorAttackCard("ro_mo_tripleattack"));
});

test("Renewal fixed cast stays intact under stats and variable cast modifiers",()=>{
 const weapon=registry.firebolt.create();
 weapon.mod=()=>({cast:0});
 const game={stats:{dex:0,int:0,castHaste:0,ext:{}},loadout:{survivorAttackRanks:{firebolt:1}}};
 const skill=renewal.firebolt;
 const variable=Array.isArray(skill.cast)?skill.cast[0]:skill.cast;
 const fixed=Array.isArray(skill.fixed)?skill.fixed[0]:skill.fixed;
 assert.equal(weapon.finalCastTime(game),(variable+fixed)/1000);
 game.stats.dex=50;
 game.stats.int=32.5;
 assert.equal(weapon.finalCastTime(game),(Math.trunc(variable*.5)+fixed)/1000);
 game.stats.dex=265;
 game.stats.castHaste=5;
 game.stats.ext.songCast=.5;
 assert.equal(weapon.finalCastTime(game),fixed/1000);
});

test("independent attack cooldown stays fixed when shared-delay cards are selected",()=>{
 const game={stats:{haste:4},loadout:{survivorAttackRanks:{lord_of_vermilion:1,finger_offensive:5}}};
 const spell=registry.lord_of_vermilion.create();
 spell.mod=()=>({cd:0});
 assert.equal(spell.finalCooldown(game),5);
 spell.mod=()=>({cd:.25});
 assert.equal(spell.finalCooldown(game),5);
 const native=registry.finger_offensive.create();
 native.mod=()=>({cd:0});
 abilities.survivorApplyNativeSkillRank(game,native);
 assert.equal(native.finalCooldown(game),1);
});

test("ported attack effects read learned level separately from run upgrade rank",()=>{
 const weapon=registry.finger_offensive.create();
 weapon.mod=()=>({cast:0});
 weapon.rank=3;
 const game={stats:{dex:265,int:0},loadout:{survivorAttackRanks:{finger_offensive:5}}};
 abilities.survivorApplyNativeSkillRank(game,weapon);
 assert.equal(weapon.rank,3);
 assert.equal(weapon.level,1);
 assert.equal(abilities.survivorBaseSkillRank(game,weapon),5);
 assert.equal(weapon.finalCastTime(game),.5);
 const bolt=registry.firebolt.create();
 abilities.survivorApplyNativeSkillRank(game,bolt);
 assert.equal(bolt.level,1);
});

test("Steel Body reduces damage and allows only basic attacks while active",()=>{
 const game={time:1,basicAttack:"basic",survivorRenewalBuffs:new Map([["ro_mo_steelbody",{until:31}]])};
 assert.equal(abilities.survivorSteelBodyDamage(game,100),10);assert.equal(abilities.survivorSteelBodyDamage(game,5),1);assert.equal(abilities.survivorSteelBodyDamage(game,0),0);
 assert.equal(abilities.survivorSteelBodyAllows(game,"basic"),true);assert.equal(abilities.survivorSteelBodyAllows(game,"chain_combo"),false);
 game.time=31;assert.equal(abilities.survivorSteelBodyDamage(game,100),100);assert.equal(abilities.survivorSteelBodyAllows(game,"chain_combo"),true);
});

test("Ki Explosion damages only primary target, controls nearby ordinary monsters and costs HP",()=>{
 const target={x:10,y:0,hp:1000,def:{}},near={x:20,y:0,def:{}},boss={x:20,y:0,def:{boss:true}},hits=[],statuses=[];
 const game={time:0,hp:500,player:{x:0,y:0},stats:{atk:100,ext:{renewalFrontAtk:{melee:40},renewalLoadout:{complete:true}}},enemiesInRadius:()=>[target,near,boss],damageEnemy:(e,d,h)=>{hits.push({d,h});e.hp-=d;return d;},applyStatus:(e,h)=>statuses.push({e,h})};
 const w={id:"ro_mo_balkyoung",element:"neutral",mod:()=>({dmg:0})};
 assert.equal(abilities.survivorKiExplosion(game,w,target,()=>0),true);assert.equal(game.hp,300);assert.equal(hits[0].d,800);assert.equal(hits[0].h.survivorWeaponRange,"melee");assert.equal(hits[0].h.survivorWeaponFrontShare,.4);assert.equal(hits[0].h.survivorWeaponBaseAtk,100);assert.equal(statuses.length,1);assert.equal(statuses[0].e,near);assert.equal(statuses[0].h.stun,4.5);
 game.hp=200;assert.equal(abilities.survivorKiExplosion(game,w,target,()=>0),false);
});

test("Spiritual Cadence adds stationary HP regeneration only",()=>{
 for(let rank=1;rank<=5;rank++){
  const stats={maxHp:10000,regenStill:1,regenMoving:2,ext:{}};
  abilities.survivorRenewalPassive(stats,rank,renewal.ro_mo_spiritsrecovery);
  assert.equal(stats.regenStill,1+24*rank/10);assert.equal(stats.regenMoving,2);
 }
 assert.ok(abilities.survivorRenewalAllowed("ro_mo_spiritsrecovery"));assert.ok(!abilities.survivorAttackCard("ro_mo_spiritsrecovery"));
});

test("Blade Stop catches ordinary close attacks and releases both actors",()=>{
 const e={x:32,y:0,def:{},hp:100},game={time:0,player:{x:0,y:0},survivorBladeStopWait:{rank:5,until:1.3}};
 assert.equal(abilities.survivorBladeStopBlock(game,{...e,def:{boss:true}},true),false);
 assert.equal(abilities.survivorBladeStopBlock(game,e,false),false);
 assert.equal(abilities.survivorBladeStopBlock(game,e,true),true);
 assert.equal(abilities.survivorBladeStopActive(game),true);assert.equal(abilities.survivorBladeStopEnemyLocked(e,0),true);
 assert.equal(abilities.survivorBladeStopAllows(game,"basic"),false);assert.equal(abilities.survivorBladeStopAllows(game,"ro_mo_investigate"),true);
 abilities.survivorBladeStopRelease(game);assert.equal(abilities.survivorBladeStopEnemyLocked(e,0),false);assert.equal(abilities.survivorBladeStopAllows(game,"basic"),true);
});

test("Monk SP recovery and party sphere transfer are excluded from solo play",()=>{
 const tree=read('./survivor-ro-skill-tree.json');
 for(const id of ["ro_mo_absorbspirits","ro_mo_kitranslation"]){assert.ok(survivorSkillCatalog.removed.includes(id));assert.equal(renewal[id],undefined);assert.equal(survivorSkillCatalog.ported[id],undefined);assert.ok(!abilities.survivorRenewalAllowed(id));assert.ok(Object.values(survivorSkillCatalog.byJob).every(pool=>!pool.includes(id)));assert.ok(Object.values(tree.jobs).every(job=>job.skills.every(s=>s.id!==id)));}
 assert.deepEqual(tree.jobs.monk.skills.find(s=>s.id==="fury").requires,{MO_CALLSPIRITS:5});
});

test("Gangster Paradise and Compulsion are excluded",()=>{
 const tree=read('./survivor-ro-skill-tree.json'),id="ro_rg_gangster";
 assert.ok(survivorSkillCatalog.removed.includes(id));assert.equal(renewal[id],undefined);assert.equal(survivorSkillCatalog.ported[id],undefined);assert.ok(!abilities.survivorRenewalAllowed(id));assert.ok(Object.values(survivorSkillCatalog.byJob).every(pool=>!pool.includes(id)));assert.ok(Object.values(tree.jobs).every(job=>job.skills.every(s=>s.id!==id)));
  assert.ok(!tree.jobs.rogue.skills.some(skill => skill.id === "ro_rg_compulsion"));
});

test("Tunnel Drive permits ranked Hiding movement without changing normal movement",()=>{
 const game={time:0,hiddenUntil:10,survivorHideSkill:"hiding",stats:{ext:{}}};
 assert.equal(abilities.survivorTunnelMovement(game),0);
 for(let rank=1;rank<=5;rank++){abilities.survivorRenewalPassive(game.stats,rank,renewal.ro_rg_tunneldrive);assert.equal(abilities.survivorTunnelMovement(game),100/(220-6*rank));}
 game.survivorHideSkill="cloaking";assert.equal(abilities.survivorTunnelMovement(game),1);
 game.survivorHideSkill="hiding";game.time=10;assert.equal(abilities.survivorTunnelMovement(game),1);
 assert.ok(abilities.survivorRenewalAllowed("ro_rg_tunneldrive"));assert.ok(!abilities.survivorAttackCard("ro_rg_tunneldrive"));
});

test("Close Confine is removed and Snatch is an ordinary weapon AOE",()=>{
 const tree=read('./survivor-ro-skill-tree.json'),id="ro_rg_closeconfine";
 assert.ok(survivorSkillCatalog.removed.includes(id));assert.equal(renewal[id],undefined);assert.equal(survivorSkillCatalog.ported[id],undefined);assert.ok(!abilities.survivorRenewalAllowed(id));assert.ok(Object.values(survivorSkillCatalog.byJob).every(pool=>!pool.includes(id)));assert.ok(Object.values(tree.jobs).every(job=>job.skills.every(s=>s.id!==id)));
 const skill=renewal.intimidate;assert.equal(skill.kind,"attack");assert.equal(skill.target,"Attack");assert.deepEqual(skill.ratio,[130,160,190,220,250]);assert.equal(skill.area,2);assert.equal(skill.element,"Weapon");assert.ok(abilities.survivorAttackCard("intimidate"));
});

test("Equipment protection and repair skills are excluded without dangling prerequisites",()=>{
 const tree=read('./survivor-ro-skill-tree.json');
 for(const id of ["ro_am_cp_weapon","ro_am_cp_shield","chemical_protection","ro_am_cp_helm","ro_bs_repairweapon"]){assert.ok(survivorSkillCatalog.removed.includes(id));assert.equal(renewal[id],undefined);assert.equal(survivorSkillCatalog.ported[id],undefined);assert.ok(!abilities.survivorRenewalAllowed(id));assert.ok(Object.values(survivorSkillCatalog.byJob).every(pool=>!pool.includes(id)));assert.ok(Object.values(tree.jobs).every(job=>job.skills.every(s=>s.id!==id)));}
 for(const job of Object.values(tree.jobs))for(const skill of job.skills)for(const key of ["AM_CP_WEAPON","AM_CP_SHIELD","AM_CP_ARMOR","AM_CP_HELM","BS_REPAIRWEAPON"])assert.ok(!Object.hasOwn(skill.requires,key));
});

test("Acid Terror uses Renewal ratios and Potion Research bonus",()=>{
 const mob={x:50,y:0,def:{},hp:10000};
 for(let rank=1;rank<=5;rank++){
 const hit=cast("acid_terror",rank,{enemies:[mob]})[0];assert.equal(hit.damage,200*rank);assert.equal(hit.effect.element,"neutral");assert.equal(hit.effect.ignoreFlee,true);
 assert.equal(cast("acid_terror",rank,{enemies:[mob],learned:true})[0].damage,200*rank+100);
 }
 assert.equal(abilities.survivorGunBleeding({time:0},{hp:100,def:{t3:true}},5,108,()=>0),false);
});

test("Potion Research increases self Aid Potion additively",()=>{
 const game={stats:{ext:{},vit:0},skillLevel:()=>0};
 assert.equal(abilities.survivorPotionPitcherHeal(game,4,()=>0),455);
 abilities.survivorRenewalPassive(game.stats,10,renewal.ro_am_learningpotion);
 assert.equal(abilities.survivorPotionPitcherHeal(game,4,()=>0),617);
 assert.ok(abilities.survivorRenewalAllowed("ro_am_learningpotion"));assert.ok(!abilities.survivorAttackCard("ro_am_learningpotion"));
});

test("Providence grants carried holy and demon resistance without attack cards",()=>{
 for(let rank=1;rank<=5;rank++){
  const stats={ext:{}};
  abilities.survivorSelfSongStats({survivorSelfSongs:{ro_cr_providence:rank}},stats);
  const expected=1-.05*rank;
  assert.equal(abilities.survivorProvidenceResistance(stats,"holy",{Race:"Brute"}),expected);
  assert.equal(abilities.survivorProvidenceResistance(stats,"neutral",{Race:"Demon"}),expected);
  assert.equal(abilities.survivorProvidenceResistance(stats,"holy",{Race:"Demon"}),expected*expected);
  assert.equal(abilities.survivorProvidenceResistance(stats,"fire",null),1);
 }
 assert.ok(abilities.survivorRenewalAllowed("ro_cr_providence"));
 assert.ok(!abilities.survivorAttackCard("ro_cr_providence"));
});

test("Combat currency costs and Unfair Trick are removed",()=>{
 const tree=read('./survivor-ro-skill-tree.json'),id="ro_bs_unfairlytrick";
 assert.ok(survivorSkillCatalog.removed.includes(id));assert.equal(renewal[id],undefined);
 assert.ok(Object.values(tree.jobs).every(job=>job.skills.every(s=>s.id!==id)));
 assert.ok(Object.values(renewal).every(skill=>skill.zeny===undefined));
 const enemy={x:20,y:0,def:{},hp:10000},hits=[];
 const weapon=registry.mammonite.create();weapon.survivorBaseRank=10;weapon.mod=()=>({dmg:0,hit:{}});
 const game={time:0,zeny:0,player:{x:0,y:0},stats:{atk:100,matk:100,ext:{}},priorityEnemies:()=>[enemy],enemiesInRadius:()=>[enemy],damageEnemy:(_e,d)=>hits.push(d),schedule:(_d,fn)=>fn(),fxRoom:()=>false};
 assert.equal(weapon.fire(game),true);assert.equal(game.zeny,0);assert.equal(hits[0],600);
});

test("Berserk Pitcher is excluded because carried attack-speed potions last the run",()=>{
 const id="ro_am_berserkpitcher",tree=read("./survivor-ro-skill-tree.json");
 assert.ok(survivorSkillCatalog.removed.includes(id));
 assert.equal(abilities.survivorRenewalAllowed(id),false);
 assert.equal(abilities.survivorCatalogJobPool("alchemist").includes(id),false);
 assert.ok(Object.values(tree.jobs).every(job=>job.skills.every(s=>s.id!==id)));
});

test("Slow Poison is excluded from the solo skill tree",()=>{
 const id="ro_pr_slowpoison",tree=read("./survivor-ro-skill-tree.json");
 assert.ok(survivorSkillCatalog.removed.includes(id));
 assert.equal(abilities.survivorRenewalAllowed(id),false);
 assert.equal(abilities.survivorCatalogJobPool("priest").includes(id),false);
 assert.ok(Object.values(tree.jobs).every(job=>job.skills.every(s=>s.id!==id)));
 assert.equal(abilities.survivorRenewalAllowed("ro_tf_detoxify"),true);
});

test("Solo inventory removes weight and cart prerequisites without removing trade or cart attacks",()=>{
 const tree=read("./survivor-ro-skill-tree.json");
 for(const id of ["enlarge_weight","pushcart"]){
  assert.ok(survivorSkillCatalog.removed.includes(id));
  assert.equal(abilities.survivorRenewalAllowed(id),false);
  assert.equal(abilities.survivorCatalogJobPool("merchant").includes(id),false);
  assert.ok(Object.values(tree.jobs).every(job=>job.skills.every(s=>s.id!==id)));
 }
 assert.deepEqual(tree.jobs.merchant.skills.find(s=>s.id==="discount").requires,{});
 assert.ok(tree.jobs.merchant.skills.some(s=>s.id==="overcharge"));
 assert.equal(abilities.survivorRenewalAllowed("cart_revolution"),true);
});

test("Cart Revolution always uses full-cart damage without inventory weight",()=>{
 assert.equal(renewal.cart_revolution.ratio,250);
 assert.equal(abilities.survivorRenewalAllowed("cart_revolution"),true);
 assert.ok(survivorSkillCatalog.removed.includes("pushcart"));
 assert.ok(survivorSkillCatalog.removed.includes("enlarge_weight"));
});

test("Greed is excluded from the direct reward solo skill tree",()=>{
 const id="greed",tree=read("./survivor-ro-skill-tree.json");
 assert.ok(survivorSkillCatalog.removed.includes(id));
 assert.equal(abilities.survivorRenewalAllowed(id),false);
 assert.equal(abilities.survivorCatalogJobPool("blacksmith").includes(id),false);
 assert.ok(Object.values(tree.jobs).every(job=>job.skills.every(s=>s.id!==id)));
});

test("Rogue Compulsion is redundant with shared merchant trade skills",()=>{
 const id="ro_rg_compulsion",tree=read("./survivor-ro-skill-tree.json");
 assert.ok(survivorSkillCatalog.removed.includes(id));
 assert.equal(abilities.survivorRenewalAllowed(id),false);
 assert.equal(abilities.survivorCatalogJobPool("rogue").includes(id),false);
 assert.ok(Object.values(tree.jobs).every(job=>job.skills.every(s=>s.id!==id)));
 assert.ok(tree.jobs.merchant.skills.some(s=>s.id==="discount"));
 assert.ok(tree.jobs.merchant.skills.some(s=>s.id==="overcharge"));
});

test("Back Sliding is excluded from automatic solo progression",()=>{
 const id="shadowstep",tree=read("./survivor-ro-skill-tree.json");
 assert.ok(survivorSkillCatalog.removed.includes(id));
 assert.equal(abilities.survivorRenewalAllowed(id),false);
 assert.equal(abilities.survivorCatalogJobPool("thief").includes(id),false);
 assert.ok(Object.values(tree.jobs).every(job=>job.skills.every(s=>s.id!==id)));
});

test("Solo homunculus progression omits Rest and Resurrection and retains Bioethics",()=>{
 const tree=read("./survivor-ro-skill-tree.json");
 for(const id of ["ro_am_rest","ro_am_resurrecthomun"]){
  assert.ok(survivorSkillCatalog.removed.includes(id));
  assert.equal(abilities.survivorRenewalAllowed(id),false);
  assert.equal(abilities.survivorCatalogJobPool("alchemist").includes(id),false);
  assert.ok(Object.values(tree.jobs).every(job=>job.skills.every(s=>s.id!==id)));
 }
 assert.deepEqual(tree.jobs.alchemist.skills.find(s=>s.id==="call_homunculus").requires,{AM_BIOETHICS:1});
 assert.equal(abilities.survivorRenewalAllowed("call_homunculus"),true);
 assert.equal(abilities.survivorRenewalAllowed("homunculus"),true);
});

test("Marine Sphere detonates once, caps pending summons and excludes distant enemies",()=>{
 const id="ro_am_spheremine",target={x:32,y:0,def:{}},edge={x:208,y:176,def:{}},outside={x:209,y:0,def:{}},dead={x:32,y:0,dead:true},hits=[],queue=[];
 const game={time:0,player:{x:0,y:0},state:"playing",enemiesInRadius:()=>[target,target,edge,outside,dead],schedule:(delay,fn)=>queue.push({delay,fn}),damageEnemy:(enemy,damage,hit)=>hits.push({enemy,damage,hit})};
 const weapon={id,mod:()=>({dmg:0})};
 for(let i=0;i<3;i++)assert.equal(abilities.survivorSphereMine(game,weapon,renewal[id],target,5),true);
 assert.equal(abilities.survivorSphereMine(game,weapon,renewal[id],target,5),false);
 assert.equal(hits.length,0);assert.equal(queue[0].delay,3.5);queue[0].fn();queue[0].fn();
 assert.equal(hits.length,2);assert.equal(hits[0].damage,2831);assert.equal(hits[0].hit.element,"fire");assert.equal(hits[0].hit.knock,96);assert.equal(game.survivorSphereMines.size,2);
 assert.ok(abilities.survivorAttackCard(id));
});

test("Mug is non-damaging and excluded from the attack card pool",()=>{
 assert.equal(renewal.steal_coin.kind,"mug");assert.ok(abilities.survivorRenewalAllowed("steal_coin"));assert.ok(!abilities.survivorAttackCard("steal_coin"));
 const game={time:0,zeny:0,stats:{dex:100,luk:100},charExp:{level:99}};
 assert.equal(abilities.survivorMug(game,{def:{boss:true}},10,()=>0),false);assert.equal(game.zeny,0);
});

test("Mug is automatically carried and rewards a mapped monster only once",()=>{
 const enemy={x:20,y:0,def:{id:"poring"}},failed={x:20,y:0,def:{id:"poring"}};
 const monster=scope.survivorMonsterCatalog[1002];
 assert.ok(monster.Level>0);
 const game={time:0,zeny:0,stats:{dex:100,luk:100,ext:{}},charExp:{level:99},player:{x:0,y:0},priorityEnemies:()=>[enemy]};
 assert.equal(abilities.survivorAutomaticSupport("steal_coin"),true);
 const weapon=registry.steal_coin.create();weapon.survivorBaseRank=10;weapon.mod=()=>({reach:0});
 assert.ok(weapon.aim(game));assert.equal(abilities.survivorMug(game,enemy,10,()=>0),true);
 assert.equal(game.zeny,9*monster.Level);assert.equal(weapon.aim(game),null);
 assert.equal(abilities.survivorMug(game,enemy,10,()=>0),false);assert.equal(game.zeny,9*monster.Level);
 assert.equal(abilities.survivorMug(game,failed,10,()=>.999999),true);
 assert.equal(abilities.survivorMug(game,failed,10,()=>0),false);assert.equal(game.zeny,9*monster.Level);
});

test("Steal and Gank use support and passive registration rather than attack cards",()=>{
 assert.equal(abilities.survivorAutomaticSupport("steal"),true);
 assert.equal(registry.ro_rg_snatcher.kind,"passive");
 for(const id of ["steal","ro_rg_snatcher"]){assert.ok(abilities.survivorRenewalAllowed(id));assert.ok(!abilities.survivorAttackCard(id));}
});

test("玩家可見技能名稱不得退回英文原始索引",()=>{
 for(const [source,rows] of [["renewal",renewal],["ported",survivorSkillCatalog.ported]]){
  for(const [id,row] of Object.entries(rows)){
   assert.ok(typeof row.name==="string"&&/[\u3400-\u9fff]/u.test(row.name),source+" "+id);
   assert.ok(!/[A-Za-z]{3,}/.test(row.name),source+" "+id+" "+row.name);
  }
 }
});

test("all 313 Renewal entries classified; utility skills never create combat weapons",()=>{
 assert.equal(Object.keys(renewal).length,313);
 assert.equal(Object.values(renewal).filter(skill=>skill.kind==="review").length,0);
 for(const id of ["discount","overcharge","ore_discovery","ro_rg_plagiarism"]){
  assert.equal(abilities.survivorRenewalAllowed(id),false,id);
  assert.equal(abilities.survivorAttackCard(id),false,id);
  assert.equal(abilities.survivorAutomaticSupport(id),false,id);
  assert.equal(registry[id].kind,"utility",id);
  assert.equal(registry[id].create,undefined,id);
  assert.equal(registry[id].passive,undefined,id);
 }
 const preview=readFileSync(new URL("test-fixtures/skill-room.js",import.meta.url),"utf8");
  assert.match(preview, /survivorCatalogJobPool\(c\.job, c\.look\.gender\)\.filter\(survivorRenewalAllowed\)/);
  assert.doesNotMatch(preview, /局外功能 · 不需戰鬥試玩/);
});

 // Independent expected values extend the previously reviewed spell formulas
 // to every learned rank. The mock drains scheduled callbacks synchronously.
 for(const [id,max,count,amount] of [
   ["firebolt",10,l=>l,l=>100],
   ["coldbolt",10,l=>l,l=>100],
   ["lightning",10,l=>l,l=>100],
   ["thunderstorm",10,l=>l,l=>100],
   ["jupitel_thunder",10,l=>l+2,l=>100],
   ["lord_of_vermilion",10,l=>1,l=>400+100*l],
   ["storm_gust",10,l=>10,l=>70+50*l],
   ["earth_spike",5,l=>1,l=>200*l],
   ["heavens_drive",5,l=>1,l=>125*l],
   ["ro_mg_fireball",10,l=>1,l=>140+20*l],
 ]){
   for(let rank=1;rank<=max;rank++){
     test(`Spell formula matrix: ${id} Lv.${rank}`,()=>{
       const target={x:100,y:0,def:{size:0}};
       const hits=cast(id,rank,{enemies:[target]});
       assert.equal(hits.length,count(rank),"damage event count");
       assert.deepEqual(hits.map(hit=>hit.damage),Array(count(rank)).fill(amount(rank)));
     });
   }
 }

 // Full-rank regression matrix for previously established physical and ninja
 // formulas. Keep expected values separate from the live catalog.
 for (const [id,max,count,amount,element] of [
   ["flaming_petals",10,l=>l,l=>90,"fire"],
   ["ro_nj_hyousensou",10,l=>l+2,l=>70,"water"],
   ["lightning_strike",10,l=>1+Math.floor(l/2),l=>150,"wind"],
   ["ro_nj_raigekisai",5,l=>1,l=>100+100*l,"wind"],
   ["ro_nj_hyousyouraku",5,l=>1,l=>150+150*l,"water"],
   ["ro_nj_kamaitachi",5,l=>1,l=>100+100*l,"wind"],
   ["ro_mo_investigate",5,l=>1,l=>100*l,"neutral"],
   ["mammonite",10,l=>1,l=>100+50*l,"neutral"],
   ["ro_kn_spearstab",10,l=>1,l=>100+20*l,"neutral"],
   ["arrow_shower",10,l=>1,l=>150+10*l,"neutral"],
   ["spear_boomerang",5,l=>1,l=>100+50*l,"neutral"],
 ]){
   for(let rank=1;rank<=max;rank++){
     test(`Physical and ninja matrix: ${id} Lv.${rank}`,()=>{
       const target={x:40,y:0,hp:10000,maxHp:10000,def:{size:0}};
       const hits=cast(id,rank,{enemies:[target]});
       assert.equal(hits.length,count(rank),"damage event count");
       assert.deepEqual(hits.map(hit=>hit.damage),Array(count(rank)).fill(amount(rank)));
       assert.ok(hits.every(hit=>hit.effect.element===element),"element");
     });
   }
 }
 for(let rank=1;rank<=10;rank++){
   test(`Sonic Blow HP threshold matrix Lv.${rank}`,()=>{
     const mob={x:40,y:0,hp:500,maxHp:1000,def:{}};
     const normal=cast("sonic_blow",rank,{enemies:[mob]});
     assert.equal(normal.length,1);
     assert.equal(normal[0].damage,200+100*rank);
     assert.equal(normal[0].effect.stunChance,(10+2*rank)/100);
     mob.hp=499;
     const low=cast("sonic_blow",rank,{enemies:[mob]});
     assert.equal(low.length,1);
     assert.equal(low[0].damage,300+150*rank);
   });
 }
 for(let rank=1;rank<=5;rank++){
   test(`Piercing Shot weapon matrix Lv.${rank}`,()=>{
     const target={x:32,y:0,def:{}};
     for(const [ext,damage] of [[{},200+20*rank],[{renewalLoadout:{weaponType:"Rifle"}},250+30*rank]]){
       const hits=cast("ro_gs_piercingshot",rank,{enemies:[target],ext});
       assert.equal(hits.length,1);
       assert.equal(hits[0].damage,damage);
       assert.equal(hits[0].effect.ignoreDefense,true);
     }
   });
 }

 // Batch coverage of remaining ordinary attacks and weapon-specific Holy Cross.
 for(const [id,max,count,amount] of [
   ["ro_gs_dust",10,l=>1,l=>100+50*l],
   ["ro_gs_fullbuster",10,l=>1,l=>300+100*l],
   ["rapid_shower",10,l=>5,l=>500+50*l],
   ["spread_attack",10,l=>1,l=>200+30*l],
   ["tracking",10,l=>1,l=>200+100*l],
   ["bowling_bash",10,l=>2,l=>100+40*l],
   ["shield_boomerang",5,l=>1,l=>80*l],
   ["intimidate",5,l=>1,l=>100+30*l],
   ["ro_nj_bakuenryu",5,l=>1,l=>150+150*l],
   ["huuma",5,l=>1,l=>250*l-50],
   ["kunai",5,l=>3,l=>100*l],
   ["shuriken",10,l=>1,l=>100+5*l],
   ["frost_nova",10,l=>1,l=>100+10*l],
 ]){
   for(let rank=1;rank<=max;rank++){
     test(`Additional attack matrix: ${id} Lv.${rank}`,()=>{
       const target={x:40,y:0,hp:10000,maxHp:10000,def:{size:0}};
       const hits=cast(id,rank,{enemies:[target]});
       assert.equal(hits.length,count(rank),"damage event count");
       assert.deepEqual(hits.map(hit=>hit.damage),Array(count(rank)).fill(amount(rank)));
     });
   }
 }
 for(let rank=1;rank<=10;rank++){
   test(`Holy Cross weapon matrix Lv.${rank}`,()=>{
     const target={x:40,y:0,def:{}};
     for(const [ext,damage] of [[{},100+35*rank],[{renewalLoadout:{weaponType:"2hSpear"}},200+70*rank]]){
       const hits=cast("holy_cross",rank,{enemies:[target],ext});
       assert.equal(hits.length,1);
       assert.equal(hits[0].damage,damage);
       assert.equal(hits[0].effect.element,"holy");
       assert.ok(Math.abs(hits[0].effect.blindChance-.03*rank)<1e-9);
       assert.equal(hits[0].effect.blind,18);
     }
   });
 }

 // Complete scheduled-cast and conditional-stat matrices.
 for(let rank=1;rank<=10;rank++){
   test(`Meteor Storm full volley Lv.${rank}`,()=>{
     const target={x:100,y:0,def:{}},hits=[],queue=[];
     const game={stats:{matk:100},enemiesInRadius:()=>[target,target],
       schedule:(delay,cb)=>queue.push({delay,cb}),
       damageEnemy:(enemy,damage,hit)=>hits.push({enemy,damage,hit})};
     const weapon={id:"meteor_storm",mod:()=>({dmg:0})};
     const count=2+Math.floor(rank/2);
     assert.equal(abilities.survivorMeteorStormAttack(game,weapon,renewal.meteor_storm,target,rank,()=>.5),true);
     assert.equal(queue.length,count);
     assert.deepEqual(queue.map(row=>row.delay),Array.from({length:count},(_,i)=>i+1));
     queue.forEach(row=>row.cb());
     assert.equal(hits.length,count);
     assert.ok(hits.every(row=>row.enemy===target&&row.damage===125*count&&row.hit.stun===4.5));
     assert.ok(hits.every(row=>Math.abs(row.hit.stunChance-.03*rank)<1e-9));
   });
   test(`Grand Cross complete cast Lv.${rank}`,()=>{
     const target={x:128,y:0,def:{}},hits=[],queue=[];
     const game={time:0,hp:503,player:{x:0,y:0},stats:{atk:100,matk:200},
       enemiesInRadius:()=>[target,target],schedule:(delay,cb)=>queue.push({delay,cb}),
       damageEnemy:(enemy,damage,hit)=>hits.push({enemy,damage,hit})};
     const weapon={id:"grand_cross",rank,mod:()=>({dmg:0})};
     assert.equal(abilities.survivorRenewalAttack(game,weapon,renewal.grand_cross,{}),true);
     assert.equal(game.hp,403);
     assert.deepEqual(queue.map(row=>row.delay),[.3,.6,.9]);
     queue.forEach(row=>row.cb());
     assert.equal(hits.length,3);
     assert.ok(hits.every(row=>row.enemy===target&&row.damage===150+60*rank&&row.hit.element==="holy"&&row.hit.ignoreDefense));
   });
   test(`Brandish Spear STR matrix Lv.${rank}`,()=>{
     for(const str of [0,50,100]){
       const target={x:32,y:0,def:{}},hits=[];
       const game={time:0,player:{x:0,y:0},loadout:{survivorMounted:true},
         stats:{atk:100,str,ext:{renewalFrontAtk:{melee:40},renewalLoadout:{complete:true}}},enemiesInRadius:()=>[target,target],
         damageEnemy:(enemy,damage,hit)=>hits.push({enemy,damage,hit})};
       const weapon={id:"brandish_spear",rank,element:"neutral",mod:()=>({dmg:0})};
       assert.equal(abilities.survivorRenewalAttack(game,weapon,renewal.brandish_spear,{e:target}),true);
       assert.equal(hits.length,1);
       assert.equal(hits[0].damage,400+100*rank+3*str);assert.equal(hits[0].hit.survivorWeaponRange,"melee");assert.equal(hits[0].hit.survivorWeaponFrontShare,.4);assert.equal(hits[0].hit.survivorWeaponBaseAtk,100);
     }
   });
   test(`Desperado complete ten-pulse matrix Lv.${rank}`,()=>{
     const target={x:0,y:0,def:{}},hits=[],queue=[];
     const game={time:0,player:{x:0,y:0},stats:{atkRanged:100,ext:{renewalFrontAtk:{melee:40,ranged:60},renewalLoadout:{complete:true}}},enemiesInRadius:()=>[target,target],
       schedule:(delay,cb)=>queue.push({delay,cb}),damageEnemy:(_enemy,amount,hit)=>hits.push({amount,hit})};
     const weapon={id:"desperado",rank,element:"neutral",mod:()=>({dmg:0})};
     assert.equal(abilities.survivorDesperado(game,weapon,renewal.desperado,rank,()=>.35),true);
     assert.equal(queue.length,9);
     queue.forEach(row=>row.cb());
     assert.deepEqual(hits.map(h=>h.amount),Array(10).fill(50+50*rank));
     for(const {hit} of hits){assert.equal(hit.survivorWeaponRange,"ranged");assert.equal(hit.survivorWeaponFrontShare,.6);assert.equal(hit.survivorWeaponBaseAtk,100);}
   });
   test(`Venom Splasher delayed damage Lv.${rank}`,()=>{
     const target={x:100,y:0,def:{}},hits=[],queue=[];
     const game={time:0,player:{dead:false},stats:{atk:100,ext:{renewalFrontAtk:{melee:40},renewalLoadout:{complete:true}}},skillLevel:()=>2,
       schedule:(delay,cb)=>queue.push({delay,cb}),enemiesInRadius:()=>[target,target],
       damageEnemy:(enemy,damage,hit)=>hits.push({enemy,damage,hit})};
     const weapon={id:"ro_as_splasher",element:"neutral",mod:()=>({dmg:0})};
     assert.equal(abilities.survivorVenomSplasher(game,weapon,renewal.ro_as_splasher,target,rank),true);
     assert.equal(hits.length,0);
     const explosion=queue.shift();
     game.time=explosion.delay;
     explosion.cb();
     assert.equal(hits.length,1);
     assert.equal(hits[0].damage,440+100*rank);assert.equal(hits[0].hit.survivorWeaponRange,"melee");assert.equal(hits[0].hit.survivorWeaponFrontShare,.4);assert.equal(hits[0].hit.survivorWeaponBaseAtk,100);
     assert.equal(target.survivorSplasher,undefined);
   });
 }
 for(let rank=1;rank<=5;rank++){
   test(`Hunter mine variance matrix Lv.${rank}`,()=>{
     for(const [dex,int,level,base] of [[100,35,100,800],[50,0,50,175],[200,70,200,3000]]){
       const stats={dex,int};
       assert.equal(abilities.survivorHunterMineDamage(stats,level,rank,.5),base*rank);
       assert.equal(abilities.survivorHunterMineDamage(stats,level,rank,0),base*rank-Math.trunc(base*rank*.1));
       assert.equal(abilities.survivorHunterMineDamage(stats,level,rank,.999),base*rank+Math.trunc(base*rank*.09));
     }
   });
 }

 // Remaining ordinary attacks: explicit expected amounts, not catalog ratios.
 for(const [id,max,count,amount] of [
   ["ro_ba_musicalstrike",5,l=>2,l=>110+40*l],
   ["ro_dc_throwarrow",5,l=>2,l=>110+40*l],
   ["napalm",10,l=>1,l=>70+10*l],
   ["holy_light",1,l=>1,l=>125],
   ["ro_nj_kirikage",5,l=>1,l=>50+150*l],
   ["ro_nj_kasumikiri",10,l=>1,l=>100+20*l],
   ["triple_action",1,l=>3,l=>150],
   ["arrow_repel",1,l=>1,l=>150],
   ["phantasmic_arrow",1,l=>1,l=>500],
   ["charge_attack",1,l=>1,l=>700],
   ["cart_revolution",1,l=>1,l=>250],
   ["sand_attack",1,l=>1,l=>130],
   ["throw_stone",1,l=>1,l=>50],
 ]){
   for(let rank=1;rank<=max;rank++){
     test(`Remaining ordinary attack matrix: ${id} Lv.${rank}`,()=>{
       const target={x:40,y:0,def:{size:0}};
       const hits=cast(id,rank,{enemies:[target]});
       assert.equal(hits.length,count(rank));
       assert.deepEqual(hits.map(hit=>hit.damage),Array(count(rank)).fill(amount(rank)));
     });
   }
 }
 for(let rank=1;rank<=10;rank++){
   test(`Soul Strike target property matrix Lv.${rank}`,()=>{
     for(const undead of [false,true]){
       const target={x:40,y:0,def:{size:0,undead}};
       const hits=cast("soul_strike",rank,{enemies:[target]});
       assert.equal(hits.length,Math.ceil(rank/2));
       assert.ok(hits.every(hit=>hit.damage===(undead?100+5*rank:100)&&hit.effect.element==="ghost"));
     }
   });
   test(`Frost Diver status matrix Lv.${rank}`,()=>{
     const target={x:40,y:0,def:{}};
     const hits=cast("frost_diver",rank,{enemies:[target]});
     assert.equal(hits.length,1);
     assert.equal(hits[0].damage,100+10*rank);
     assert.equal(hits[0].effect.freeze,3*rank);
     assert.equal(hits[0].effect.freezeChance,(35+3*rank)/100);
   });
   test(`Magnum Break distance matrix Lv.${rank}`,()=>{
     const near={x:32,y:0,def:{}},far={x:70,y:0,def:{}};
     const hits=cast("magnum",rank,{enemies:[near,far]});
     assert.deepEqual(hits.map(hit=>hit.damage),[100+20*rank,100+10*rank]);
   });
   test(`Sight Rasher with and without Sight Lv.${rank}`,()=>{
     const target={x:40,y:0,def:{}},hits=[];
     const game={time:0,player:{x:0,y:0},stats:{matk:100},enemiesInRadius:()=>[target,target],
       damageEnemy:(enemy,damage,hit)=>hits.push({enemy,damage,hit})};
     const weapon={id:"ro_wz_sightrasher",rank,mod:()=>({dmg:0})};
     assert.equal(abilities.survivorRenewalAttack(game,weapon,renewal.ro_wz_sightrasher,{}),true);hits.length=0;
     game.survivorSightUntil=10;
     assert.equal(abilities.survivorRenewalAttack(game,weapon,renewal.ro_wz_sightrasher,{}),true);
     assert.equal(hits.length,1);
     assert.equal(hits[0].damage,100+20*rank);
     assert.equal(game.survivorSightUntil,0);
   });
 }
 for(let rank=1;rank<=5;rank++){
   test(`Grimtooth hiding matrix Lv.${rank}`,()=>{
     const target={x:40,y:0,def:{}},hits=[];
     const game={time:1,hiddenUntil:5,survivorHideSkill:"hiding",stats:{atk:100,ext:{renewalFrontAtk:{melee:40,ranged:60},renewalLoadout:{complete:true}}},enemiesInRadius:()=>[target,target],
       damageEnemy:(enemy,damage,hit)=>hits.push({enemy,damage,hit})};
     const weapon={id:"grimtooth",element:"neutral",mod:()=>({dmg:0})};
     assert.equal(abilities.survivorGrimtooth(game,weapon,renewal.grimtooth,target,rank),true);
     assert.equal(hits.length,1);
     assert.equal(hits[0].damage,100+20*rank);
     assert.equal(hits[0].hit.survivorWeaponRange,rank>=3?"ranged":"melee");assert.equal(hits[0].hit.survivorWeaponFrontShare,.4);assert.equal(hits[0].hit.survivorWeaponBaseAtk,100);
   });
 }


 // Verify the actual concealment transition, not just Vanishing Slash damage.
 for(let rank=1;rank<=10;rank++){
   test(`Vanishing Slash concealment Lv.${rank}`,()=>{
     const target={x:32,y:0,def:{}},hits=[];
     const game={time:2,player:{x:0,y:0},stats:{atk:100,ext:{renewalFrontAtk:{melee:40},renewalLoadout:{complete:true}}},
       hidePlayer(seconds){this.hiddenUntil=this.time+seconds;},
       damageEnemy:(_enemy,amount,hit)=>hits.push({amount,hit})};
     const weapon={id:"ro_nj_kasumikiri",rank,element:"neutral",mod:()=>({dmg:0})};
     assert.equal(abilities.survivorRenewalAttack(game,weapon,renewal.ro_nj_kasumikiri,{e:target}),true);
     assert.deepEqual(hits.map(h=>h.amount),[100+20*rank]);assert.equal(hits[0].hit.survivorWeaponRange,"melee");assert.equal(hits[0].hit.survivorWeaponFrontShare,.4);assert.equal(hits[0].hit.survivorWeaponBaseAtk,100);
     hits[0].hit.afterHit(game,target,0);
     assert.equal(game.hiddenUntil,undefined);
     hits[0].hit.afterHit(game,target,hits[0].amount);
     assert.equal(game.survivorHideSkill,"hiding");
     assert.equal(game.hiddenUntil,2+30*rank);
   });
 }
 for(const [id,base,step] of [["tornado_kick",160,20],["heel_drop",160,20],["roundhouse",190,30],["counter_kick",190,30]]){
   for(let rank=1;rank<=7;rank++){
     test(`Taekwon stance damage matrix: ${id} Lv.${rank}`,()=>{
       for(const sprint of [0,5,10]){
         const target={x:32,y:0,def:{}},hits=[];
         const game={time:1,player:{x:0,y:0},stats:{atk:100,ext:{renewalFrontAtk:{melee:40},renewalLoadout:{complete:true}}},
           skillLevel:key=>key==="sprint"?sprint:0,
           enemiesInRadius:()=>[target],damageEnemy:(_enemy,amount,hit)=>hits.push({amount,hit})};
         const weapon={id,element:"neutral",mod:()=>({dmg:0})};
         assert.equal(abilities.survivorKickAttack(game,weapon,renewal[id],target,rank),true);
         assert.deepEqual(hits.map(h=>h.amount),[base+step*rank+10*sprint]);
         assert.equal(hits[0].hit.survivorWeaponRange,"melee");
         assert.equal(hits[0].hit.survivorWeaponFrontShare,sprint?undefined:.4);
         assert.equal(hits[0].hit.survivorWeaponBaseAtk,sprint?undefined:100);
         assert.equal(game.survivorKickCombo,undefined);
         assert.equal(abilities.survivorKickAttack(game,weapon,renewal[id],target,rank),true);
       }
     });
   }
 }
 for(const [id,max] of [["estin",7],["estun",7],["esma",10]]){
   for(let rank=1;rank<=max;rank++){
     test(`Es spell damage matrix: ${id} Lv.${rank}`,()=>{
       for(const size of [0,1,2]){
         const target={x:32,y:0,def:{size}},hits=[];
         const game={time:1,player:{x:0,y:0},stats:{matk:100},
           charExp:{level:100},survivorMildWind:"fire",
           damageEnemy:(_enemy,amount,hit)=>hits.push({amount,hit})};
         const weapon={id,rank,mod:()=>({dmg:0})};
         assert.equal(abilities.survivorRenewalAttack(game,weapon,renewal[id],{e:target}),true);
         const expected=id==="estin"?(size===0?100+10*rank:1):id==="estun"?100+5*rank:140*rank;
         assert.equal(hits.length,1);
         assert.equal(hits[0].amount,expected);
         assert.equal(hits[0].hit.element,"fire");
       }
     });
   }
 }
 for(let rank=1;rank<=7;rank++){
   test(`Flying Kick normal and tumble matrix Lv.${rank}`,()=>{
     for(const tumble of [false,true]){
       const target={x:64,y:0,def:{}},hits=[];
       const game={time:1,player:{x:0,y:0},stats:{atk:100,ext:{renewalFrontAtk:{melee:40},renewalLoadout:{complete:true}}},charExp:{level:100},
         survivorTumbleUntil:tumble?2:0,damageEnemy:(_enemy,amount,hit)=>hits.push({amount,hit})};
       const weapon={id:"ro_tk_jumpkick",element:"neutral",reach:()=>160,mod:()=>({dmg:0})};
       assert.equal(abilities.survivorRenewalAttack(game,{...weapon,rank},renewal.ro_tk_jumpkick,{e:target}),true);
       assert.deepEqual(hits.map(h=>h.amount),[tumble?400:30+10*rank]);
       assert.equal(hits[0].hit.survivorWeaponRange,"melee");
       assert.equal(hits[0].hit.survivorWeaponFrontShare,.4);
       assert.equal(hits[0].hit.survivorWeaponBaseAtk,100);
       assert.equal(game.player.x,40);
       assert.equal(game.survivorTumbleUntil,0);
     }
   });
 }

 for(let rank=1;rank<=10;rank++){
   test(`Turn Undead probability and immunity Lv.${rank}`,()=>{
     const target={hp:1000,maxHp:2000,def:{undead:true}},hits=[];
     const game={time:0,stats:{matk:100,int:100,luk:100},charExp:{level:100},
       damageEnemy:(_enemy,damage,hit)=>hits.push({damage,hit})};
     const weapon={id:"ro_pr_turnundead"};
     const chance=(450+10*rank)/1000;
     assert.equal(abilities.survivorTurnUndeadChance(rank,100,100,100,1000,2000),chance);
     for(const [enemy,roll,damage] of [[target,chance-1e-6,1000],[target,chance,100*rank],[{...target,def:{undead:true,boss:true}},0,100*rank]]){
       assert.equal(abilities.survivorTurnUndead(game,weapon,enemy,rank,()=>roll),true);
       assert.equal(hits.at(-1).damage,damage);
       assert.equal(hits.at(-1).hit.element,"holy");
     }
   });
   test(`Ground Drift complete trigger Lv.${rank}`,()=>{
     for(const element of ["Fire","Water","Wind","Dark"]){
       const target={x:32,y:0,def:{}},hits=[],queue=[];
       const game={time:0,player:{x:0,y:0},stats:{atkRanged:100,ext:{renewalFrontAtk:{ranged:60},renewalLoadout:{complete:true,attackElement:element}}},
         enemiesInRadius:()=>[target,target],schedule:(delay,cb)=>queue.push({delay,cb}),
         damageEnemy:(_enemy,damage,hit)=>hits.push({damage,hit})};
       const weapon={id:"ground_drift",rank,mod:()=>({dmg:0})};
       assert.equal(abilities.survivorRenewalAttack(game,weapon,renewal.ground_drift,{e:target}),true);
       assert.equal(queue.length,1);
       game.time=queue[0].delay;queue.shift().cb();
       assert.equal(hits.length,1);
       assert.equal(hits[0].damage,200+20*rank);
       assert.equal(hits[0].hit.element,element.toLowerCase());
       assert.equal(hits[0].hit.survivorWeaponRange,"ranged");assert.equal(hits[0].hit.survivorWeaponFrontShare,.6);assert.equal(hits[0].hit.survivorWeaponBaseAtk,100);
       assert.equal(queue.length,0);
     }
   });
   test(`Fire Pillar aggregate damage Lv.${rank}`,()=>{
     const target={x:64,y:0,def:{}},hits=[],queue=[];
     const game={time:0,player:{x:0,y:0},stats:{matk:100},
       enemiesInRadius:()=>[target,target],schedule:(delay,cb)=>queue.push({delay,cb}),
       damageEnemy:(_enemy,damage,hit)=>hits.push({damage,hit})};
     const weapon={id:"fire_pillar",rank,mod:()=>({dmg:0})};
     assert.equal(abilities.survivorRenewalAttack(game,weapon,renewal.fire_pillar,{e:target}),true);
     assert.equal(hits.length,0);
     game.time=.1;const pulse=queue.shift();pulse.cb();pulse.cb();
     assert.equal(hits.length,1);
     assert.equal(hits[0].damage,(200+50*rank)*(40+20*rank)/100);
     assert.equal(hits[0].hit.survivorSkillMatk,100+50*rank);
     assert.equal(hits[0].hit.ignoreDefense,true);
   });
 }
 for(let rank=1;rank<=5;rank++){
   test(`Shield Charge matrix Lv.${rank}`,()=>{
     const target={x:64,y:0,def:{}},hits=[];
     const game={time:0,player:{x:0,y:0},stats:{atk:100},loadout:{shield:true},
       damageEnemy:(_enemy,damage,hit)=>hits.push({damage,hit})};
     const weapon={id:"shield_charge",rank,element:"neutral",mod:()=>({dmg:0})};
     assert.equal(abilities.survivorRenewalAttack(game,weapon,renewal.shield_charge,{e:target}),true);
     assert.equal(hits.length,1);
     assert.equal(hits[0].damage,100+20*rank);
     assert.equal(hits[0].hit.knock,(4+rank)*32);
     assert.equal(hits[0].hit.stunChance,(15+5*rank)/100);
   });
   test(`Marine Sphere complete detonation Lv.${rank}`,()=>{
     const target={x:32,y:0,def:{}},hits=[],queue=[];
     const game={time:0,player:{x:0,y:0},state:"playing",enemiesInRadius:()=>[target,target],
       schedule:(delay,cb)=>queue.push({delay,cb}),damageEnemy:(_enemy,damage,hit)=>hits.push({damage,hit})};
     const weapon={id:"ro_am_spheremine",mod:()=>({dmg:0})};
     assert.equal(abilities.survivorSphereMine(game,weapon,renewal.ro_am_spheremine,target,rank),true);
     assert.equal(queue[0].delay,3.5);
     assert.equal(hits.length,0);
     queue[0].cb();queue[0].cb();
     assert.equal(hits.length,1);
     assert.equal(hits[0].damage,1831+200*rank);
     assert.equal(game.survivorSphereMines.size,0);
   });
   test(`Blitz Beat stat matrix Lv.${rank}`,()=>{
     for(const [agi,dex,crow,flat] of [[0,0,0,0],[31,29,60,94],[100,100,0,120]]){
       const target={x:32,y:0,def:{}},hits=[];
       const game={time:0,player:{x:0,y:0},stats:{agi,dex,ext:{renewalFalconry:true,renewalSteelCrowDamage:crow}},
         enemiesInRadius:()=>[target,target],damageEnemy:(_enemy,damage)=>hits.push(damage)};
       const weapon={id:"blitz_beat",rank,reach:()=>160,mod:()=>({dmg:0})};
       assert.equal(abilities.survivorRenewalAttack(game,weapon,renewal.blitz_beat,{e:target}),true);
       assert.deepEqual(hits,[(20*rank+flat)*rank]);
     }
   });
   test(`Tatami attack matrix Lv.${rank}`,()=>{
     const target={x:32,y:0,def:{}},hits=[];
     const game={time:1,player:{x:0,y:0},stats:{atk:100,ext:{renewalFrontAtk:{melee:40},renewalLoadout:{complete:true}}},enemiesInRadius:()=>[target,target],
       damageEnemy:(_enemy,damage,hit)=>hits.push({damage,hit})};
     const weapon={id:"ro_nj_tatamigaeshi",rank,element:"neutral",mod:()=>({dmg:0})};
     assert.equal(abilities.survivorRenewalAttack(game,weapon,renewal.ro_nj_tatamigaeshi,{}),true);
     assert.equal(hits.length,1);
     assert.equal(hits[0].damage,100+10*rank);assert.equal(hits[0].hit.survivorWeaponRange,"melee");assert.equal(hits[0].hit.survivorWeaponFrontShare,.4);assert.equal(hits[0].hit.survivorWeaponBaseAtk,100);
     assert.equal(game.survivorTatamiUntil,4);
   });
 }
 for(const id of ["warmth_sun","ro_sg_moon_warm","ro_sg_star_warm"]){
   for(let rank=1;rank<=3;rank++){
     test(`Celestial warmth matrix: ${id} Lv.${rank}`,()=>{
       const ordinary={x:20,y:0,def:{}},boss={x:0,y:20,def:{boss:true}},hits=[];
       const game={time:1,player:{x:0,y:0},stats:{atk:100,ext:{renewalFrontAtk:{melee:40},renewalLoadout:{complete:true}}},enemiesInRadius:()=>[ordinary,boss],
         damageEnemy:(_enemy,damage,hit)=>hits.push({damage,hit})};
       const weapon={id,rank,element:"neutral",mod:()=>({dmg:0})};
       assert.equal(abilities.survivorWarmthAttack(game,weapon,renewal[id],rank),true);
       assert.deepEqual(hits.map(row=>row.damage),[100,100]);
       for(const {hit} of hits){assert.equal(hit.survivorWeaponRange,"melee");assert.equal(hit.survivorWeaponFrontShare,.4);assert.equal(hit.survivorWeaponBaseAtk,100);}
       assert.equal(hits[0].hit.knock,64);
       assert.equal(hits[1].hit.knock,undefined);
       assert.equal(game.survivorWarmth.until,1+[10,20,60][rank-1]);
     });
   }
 }

 for(let rank=1;rank<=10;rank++){
   test(`Back Stab landing and damage Lv.${rank}`,()=>{
     const target={x:32,y:0,def:{}},hits=[];
     const game={time:2,player:{x:0,y:0},survivorHideSkill:"hiding",hiddenUntil:8,stats:{atk:100},
       walk:{walkable:()=>true,lineClear:()=>true},damageEnemy:(_enemy,damage,hit)=>hits.push({damage,hit})};
     const weapon={id:"back_stab",rank,element:"neutral",mod:()=>({dmg:0})};
     assert.equal(abilities.survivorRenewalAttack(game,weapon,renewal.back_stab,{e:target}),true);
     assert.equal(hits.length,1);
     assert.equal(hits[0].damage,300+40*rank);
     assert.equal(game.player.x,64);
     assert.equal(game.hiddenUntil,2);
     assert.equal(hits[0].hit.stunChance,(5+2*rank)/100);
   });
   test(`Final Strike HP and mirror matrix Lv.${rank}`,()=>{
     for(const charges of [0,2])for(const factor of [1,3]){
       const target={x:96,y:0,def:{}},hits=[];
       const game={hp:500*factor,time:1,player:{x:0,y:0},stats:{atk:100,maxHp:1000*factor,ext:{skillMaxHp:1000}},
         survivorRenewalBuffs:new Map([["ninja_soul",{until:5}]]),
         survivorMirrorImage:{end:8,charges},recomputeStats(){},
         damageEnemy:(_target,amount,hit)=>hits.push({amount,hit})};
       const weapon={id:"ro_nj_issen",rank,mod:()=>({dmg:0})};
       assert.equal(abilities.survivorRenewalAttack(game,weapon,renewal.ro_nj_issen,{e:target}),true);
       const base=500+50*rank;
       assert.equal(hits.length,1);
       assert.equal(hits[0].amount,charges?base+Math.trunc(base*3/5):base);
       assert.equal(hits[0].hit.survivorIgnoreElement,true);
       assert.equal(game.hp,10*factor);
       assert.equal(abilities.survivorRenewalAttack(game,weapon,renewal.ro_nj_issen,{e:target}),false);
     }
   });
   test(`Throw Zeny bounds Lv.${rank}`,()=>{
     const id="ro_nj_zenynage",target={x:90,y:0,def:{}},hits=[];
     const weapon=registry[id].create();weapon.survivorBaseRank=rank;weapon.mod=()=>({dmg:0});
     const game={time:1,zeny:0,player:{x:0,y:0},stats:{},priorityEnemies:()=>[target],
       damageEnemy:(_enemy,damage,hit)=>hits.push({damage,hit})};
     for(const boss of [false,true]){
       target.def.boss=boss;
       assert.equal(weapon.fire(game),true);
       const row=hits.at(-1),divisor=boss?3:1;
       assert.ok(row.damage>=Math.floor(500*rank/divisor)&&row.damage<=Math.floor(1000*rank/divisor));
       assert.equal(row.hit.final,true);assert.equal(game.zeny,0);
     }
   });
   test(`Crimson Fire Formation charges Lv.${rank}`,()=>{
     const target={x:32,y:0,def:{}},center={x:0,y:0,def:{}},hits=[],queue=[];
     const game={time:0,player:{x:0,y:0},stats:{matk:100},
       enemiesInRadius:()=>[target,target,center],damageEnemy:(enemy,damage)=>hits.push({enemy,damage}),
       schedule:(delay,run)=>queue.push({delay,run})};
     const weapon={id:"ro_nj_kaensin",rank,mod:()=>({dmg:0})};
     assert.equal(abilities.survivorRenewalAttack(game,weapon,renewal.ro_nj_kaensin,{}),true);
     for(let i=0;i<11;i++){const next=queue.shift();game.time+=next.delay;next.run();}
     assert.equal(hits.length,4+Math.ceil(rank/2));
     assert.ok(hits.every(row=>row.enemy===target&&row.damage===50));
   });
 }
 for(let rank=1;rank<=5;rank++){
   test(`Raid damage and mark Lv.${rank}`,()=>{
     const target={x:32,y:0,def:{}},hits=[];
     const game={time:2,player:{x:0,y:0},survivorHideSkill:"hiding",hiddenUntil:8,stats:{atk:100},
       enemiesInRadius:()=>[target,target],damageEnemy:(enemy,damage,hit)=>hits.push({enemy,damage,hit})};
     const weapon={id:"raid",rank,element:"neutral",mod:()=>({dmg:0})};
     assert.equal(abilities.survivorRenewalAttack(game,weapon,renewal.raid,{}),true);
     assert.equal(hits.length,1);assert.equal(hits[0].damage,50+150*rank);
     assert.equal(hits[0].hit.stunChance,(10+3*rank)/100);
     assert.equal(abilities.survivorRaidMultiplier(game,target),1.30);
   });
 }

 // Individual trap dispatch, not merely the common damage helper.
 for(const [id,element,split] of [["ro_ht_blastmine","wind",true],["claymore_trap","fire",true],["ro_ht_landmine","earth",false],["ro_ht_freezingtrap","water",true]]){
   for(let rank=1;rank<=5;rank++){
     test(`Hunter trap individual matrix: ${id} Lv.${rank}`,()=>{
       const point={x:64,y:0},monsters=[],hits=[],queue=[];
       const game={time:0,player:{x:0,y:0},stats:{dex:100,int:35,atkRanged:150,ext:{renewalFrontAtk:{ranged:60},renewalLoadout:{complete:true}}},charExp:{level:100},
         enemiesInRadius:()=>monsters,schedule:(delay,cb)=>queue.push({delay,cb}),
         damageEnemy:(enemy,damage,hit)=>hits.push({enemy,damage,hit})};
       const weapon={id,rank,mod:()=>({dmg:0})};
       assert.equal(abilities.survivorRenewalAttack(game,weapon,renewal[id],{e:point}),true);
       assert.equal(hits.length,0);
       monsters.push({x:64,y:0,def:{}},{x:96,y:0,def:{}});
       const pulse=queue.shift();game.time=pulse.delay;pulse.cb();pulse.cb();
       assert.equal(hits.length,split?2:1);
       for(const row of hits){
         assert.equal(row.hit.element,element);
         if(id==="ro_ht_freezingtrap"){
           assert.equal(row.damage,150);assert.equal(row.hit.freeze,3*rank);assert.equal(row.hit.freezeChance,1);
           assert.equal(row.hit.survivorAttackKind,"weapon");assert.equal(row.hit.survivorTrapElement,true);assert.equal(row.hit.survivorWeaponFrontShare,undefined);
         }else{
           const divisor=split?2:1;
           assert.ok(row.damage>=Math.round(720*rank/divisor)&&row.damage<=Math.round(872*rank/divisor));
           if(id==="ro_ht_landmine"){assert.equal(row.hit.stun,4.5);assert.equal(row.hit.stunChance,.1);}
         }
       }
       assert.equal(game.survivorHunterTraps.length,0);
       assert.equal(queue.length,0);
     });
   }
 }
 for(let rank=1;rank<=10;rank++){
   test(`Firewall cell charge matrix Lv.${rank}`,()=>{
     const target={x:64,y:0,def:{}},hits=[],queue=[];
     const game={time:0,player:{x:0,y:0},stats:{matk:100},
       enemiesInRadius:(x,y,radius)=>Math.hypot(x-target.x,y-target.y)<=radius?[target]:[],
       schedule:(delay,cb)=>queue.push({delay,cb}),damageEnemy:(_enemy,damage,hit)=>hits.push({damage,hit})};
     const weapon={id:"fire_wall",rank,mod:()=>({dmg:0})};
     assert.equal(abilities.survivorRenewalAttack(game,weapon,renewal.fire_wall,{e:target}),true);
     for(let i=0;i<rank+5;i++){
       const pulse=queue.shift();game.time+=pulse.delay;pulse.cb();
     }
     assert.equal(hits.length,rank+2);
     assert.ok(hits.every(row=>row.damage===50&&row.hit.knock===64&&row.hit.element==="fire"));
     assert.equal(game.survivorFirewalls[0].end,4+rank);
   });
   test(`Abracadabra delegated spell rank Lv.${rank}`,()=>{
     const id="abracadabra",weapon=registry[id].create(),enemy={x:40,y:0,def:{}},hits=[];
     weapon.survivorBaseRank=rank;
     const game={time:0,player:{x:0,y:0},stats:{atk:100,matk:100},
       loadout:{survivorAttackRanks:{[id]:rank,firebolt:10}},
       skillMod:()=>({dmg:0,reach:0,hit:{}}),priorityEnemies:()=>[enemy],fxRoom:()=>false,
       schedule:(_delay,cb)=>cb(),damageEnemy:(target,damage,hit)=>hits.push({target,damage,hit})};
     assert.equal(weapon.fire(game),true);
     assert.equal(hits.length,rank);
     assert.ok(hits.every(row=>row.target===enemy&&row.damage===100&&row.hit.src==="firebolt"));
     enemy.dead=true;assert.equal(weapon.fire(game),false);
   });
 }

 // Approved ROCalculator profiles, independent numeric expectations at each learned rank.
 for(let rank=1;rank<=5;rank++){
   for(const id of ["chain_combo","combo_finish","finger_offensive","asura_strike"]){
     test(`Monk approved formula: ${id} Lv.${rank}`,()=>{
       for(const fist of [false,true]){
         const enemy={x:32,y:0,def:{}},hits=[];
         const game={time:1,player:{x:0,y:0},stats:{atk:100,atkRanged:100,str:40,ext:{renewalLoadout:{weaponType:fist?"Knuckle":"Mace"}}},
           damageEnemy:(_enemy,damage,hit)=>hits.push({damage,hit})};
         const weapon={id,rank,element:"neutral",mod:()=>({dmg:0})};
         assert.equal(abilities.survivorRenewalAttack(game,weapon,renewal[id],{e:enemy}),true);
         const expected=id==="chain_combo"?(250+50*rank)*(fist?2:1):id==="combo_finish"?650+230*rank:id==="finger_offensive"?900+300*rank:102730+150*rank;
         assert.equal(hits.length,1);assert.equal(hits[0].damage,expected);
         if(id==="asura_strike"){
           assert.equal(hits[0].hit.ignoreDefense,true);
           game.stats.atk=10000;
           for(const [sp,ratio] of [[undefined,1024.8],[0,8],[60000,5000]]){
             game.sp=sp;
             assert.equal(abilities.survivorRenewalAttack(game,weapon,renewal[id],{e:enemy}),true);
             assert.equal(hits.at(-1).damage,Math.round(10000*ratio)+250+150*rank);
             assert.equal(game.sp,sp);
           }
         }
         if(id==="chain_combo"||id==="combo_finish"){
           game.time+=3;
           assert.equal(abilities.survivorRenewalAttack(game,weapon,renewal[id],{e:enemy}),true);
         }
       }
     });
   }
 }
 for(let rank=1;rank<=10;rank++){
   test(`Magnus approved pulse formula Lv.${rank}`,()=>{
     const normal={x:32,y:0,def:{}},undead={x:64,y:0,def:{undead:true}},hits=[],queue=[];
     const game={time:0,player:{x:0,y:0},stats:{matk:100},enemiesInRadius:()=>[normal,undead],
       schedule:(delay,cb)=>queue.push({delay,cb}),damageEnemy:(enemy,damage,hit)=>hits.push({enemy,damage,hit})};
     const weapon={id:"magnus_exorcismus",rank,mod:()=>({dmg:0})};
     assert.equal(abilities.survivorRenewalAttack(game,weapon,renewal.magnus_exorcismus,{e:normal}),true);
     const duration=3+rank;
     assert.deepEqual(queue.map(x=>x.delay),Array.from({length:Math.ceil(duration/3)-1},(_,i)=>3*(i+1)));
     for(const pulse of queue){game.time=pulse.delay;pulse.cb();}
     assert.equal(hits.length,2*Math.ceil(duration/3));
     assert.ok(hits.every(row=>row.damage===(row.enemy===normal?100:130)*rank&&row.hit.element==="holy"));
   });
 }

 for(const [id,max] of [["demonstration",5],["venom_dust",10]]){
   for(let rank=1;rank<=max;rank++){
     test(`Persistent field lifecycle: ${id} Lv.${rank}`,()=>{
       const target={x:32,y:0,hp:1000,maxHp:1000,def:{}},boss={x:32,y:10,hp:1000,maxHp:1000,def:{boss:true}},outside={x:200,y:0,hp:1000,maxHp:1000,def:{}},hits=[],queue=[];
       const game={time:0,player:{x:0,y:0},stats:{atk:100},enemiesInRadius:()=>[target,target,boss,outside],
         schedule:(delay,cb)=>queue.push({at:game.time+delay,cb}),damageEnemy:(enemy,damage,hit)=>hits.push({enemy,damage,hit})};
       const weapon={id,rank,element:"neutral",mod:()=>({dmg:0})};
       const duration=id==="demonstration"?35+5*rank:5*rank;
       assert.equal(abilities.survivorRenewalAttack(game,weapon,renewal[id],{e:target}),true);
       assert.equal([...game.survivorPoisonFireFields.values()][0].end,duration);
       game.time=1.5;
       const fire=id==="demonstration";
       assert.equal(abilities.survivorRenewalAttack(game,weapon,renewal[id],{e:fire?outside:target}),true);
       assert.equal(game.survivorPoisonFireFields.size,2);
       if(id==="venom_dust"){assert.equal(target.survivorPoisonEnd,19.5);assert.equal(boss.survivorPoisonEnd,undefined);}
       let iterations=0;
       while(queue.length){
         assert.ok(++iterations<1000);
         queue.sort((a,b)=>a.at-b.at);const next=queue.shift();game.time=next.at;next.cb();
       }
       assert.equal(game.survivorPoisonFireFields.size,0);
       assert.equal(outside.hp,1000);
       if(id==="demonstration"){
         assert.equal(hits.length,3*duration);
         for(const enemy of [target,boss,outside])assert.equal(hits.filter(h=>h.enemy===enemy).length,duration);
         assert.ok(hits.every(row=>row.damage===100+20*rank&&row.hit.element==="fire"));
       }else{
         assert.equal(hits.length,0);
         assert.equal(target.hp,1000-2*7*18*Math.ceil(duration/18));
         assert.equal(boss.hp,1000);
       }
     });
   }
 }

test("Star Feel and Hate unlock the correct family by learned rank; Knowledge is Fusion prerequisite",()=>{
 const initial={job:"star_gladiator",jobLevel:50,level:99,roSkills:{},jobProgress:{taekwon:{level:50,skills:{}}}};
 for(const [index,family] of ["SUN","MOON","STAR"].entries()){
   const rank=index+1;
   const warm="SG_"+family+"_WARM",anger="SG_"+family+"_ANGER",bless="SG_"+family+"_BLESS";
   const feel=learnJobSkill(survivorSkillTree,initial,"SG_FEEL",rank);
   const hate=learnJobSkill(survivorSkillTree,initial,"SG_HATE",rank);
   assert.ok(feel&&hate);
   assert.equal(learnJobSkill(survivorSkillTree,initial,warm,1),null);
   assert.equal(learnJobSkill(survivorSkillTree,initial,anger,1),null);
   assert.ok(learnJobSkill(survivorSkillTree,feel,warm,1));
   assert.ok(learnJobSkill(survivorSkillTree,hate,anger,1));
   assert.equal(learnJobSkill(survivorSkillTree,feel,bless,1),null);
   assert.ok(learnJobSkill(survivorSkillTree,learnJobSkill(survivorSkillTree,feel,"SG_HATE",rank),bless,1));
 }
 for(let rank=0;rank<=10;rank++){
   const c=learnJobSkill(survivorSkillTree,initial,"SG_KNOWLEDGE",rank);
   assert.ok(c);
   assert.equal(!!learnJobSkill(survivorSkillTree,c,"SG_FUSION",1),rank>=9);
 }
});
test("Fatal Blow starts at Bash six and uses Base level without changing damage",()=>{
 for(let rank=1;rank<=10;rank++){
   const enemy={x:32,y:0,def:{}};
   const plain=cast("bash",rank,{enemies:[enemy],learned:false});
   const learned=cast("bash",rank,{enemies:[enemy],learned:true});
   assert.equal(plain[0].damage,learned[0].damage);
   assert.equal(learned[0].effect.stunChance,rank>=6?(rank-5)*50/1000:undefined);
 }
});
test("Shuriken Training adds exactly three damage per learned level",()=>{
 for(let rank=0;rank<=10;rank++){
   const enemy={x:32,y:0,def:{}},hits=[];
   const game={time:0,player:{x:0,y:0},stats:{atk:100},skillLevel:id=>id==="dagger_throwing"?rank:0,
     schedule:(_delay,cb)=>cb(),damageEnemy:(_enemy,amount)=>hits.push(amount)};
   const weapon={id:"shuriken",rank:1,element:"neutral",mod:()=>({dmg:0})};
   assert.equal(abilities.survivorRenewalAttack(game,weapon,renewal.shuriken,{e:enemy}),true);
   assert.deepEqual(hits,[105+3*rank]);
 }
});
test("Chain Action all learned ranks and non-pistol exclusion",()=>{
 for(let rank=0;rank<=10;rank++){
   const chance=.05*rank;
   assert.equal(abilities.survivorChainActionProc(rank,"권총",Math.max(0,chance-1e-8)),rank>0);
   assert.equal(abilities.survivorChainActionProc(rank,"권총",chance),false);
   assert.equal(abilities.survivorChainActionProc(rank,"라이플",0),false);
 }
});

test("Flying Kick cannot hit through a wall or spend Tumbling on a blocked kick",()=>{
  const weapon=registry.ro_tk_jumpkick.create();
  weapon.reach=()=>160;
  weapon.mod=()=>({dmg:0});
  for(const [targetX,wallX] of [[64,20],[64,52],[20,10]]){
    const hits=[];
    const game={time:1,player:{x:0,y:0},stats:{atk:100},charExp:{level:100},
      survivorTumbleUntil:2,damageEnemy:(e,d)=>hits.push(d),
      walk:{walkable:()=>true,lineClear:(x,_y,endX)=>!(x<wallX&&wallX<endX)}};
    const aim={kind:"enemy",e:{x:targetX,y:0,def:{}}};
    assert.equal(weapon.fire(game,aim),false,`wall at ${wallX}`);
    assert.deepEqual(hits,[]);
    assert.deepEqual(game.player,{x:0,y:0});
    assert.equal(game.survivorTumbleUntil,2);
    game.walk.lineClear=()=>true;
    assert.equal(weapon.fire(game,aim),true);
    assert.deepEqual(hits,[400]);
    assert.equal(game.player.x,Math.max(0,targetX-24));
    assert.equal(game.survivorTumbleUntil,0);
  }
});

test("Flying Kick rechecks extra targets from the landing point without moving twice",()=>{
  const weapon=registry.ro_tk_jumpkick.create();
  weapon.applyUpgrade({aspect:"targets",amount:1,rarity:0});
  weapon.reach=()=>160;
  weapon.mod=()=>({dmg:0});
  const first={x:64,y:0,def:{}},second={x:40,y:60,def:{}};
  for(const blocked of [true,false]){
    const hits=[];
    const game={time:1,player:{x:0,y:0},stats:{atk:100},charExp:{level:100},
      survivorTumbleUntil:2,priorityEnemies:()=>[first,second],
      damageEnemy:(e,d)=>hits.push([e,d]),
      walk:{walkable:()=>true,lineClear:(x,_y,_endX,endY)=>!(blocked&&x===40&&endY===60)}};
    assert.equal(weapon.fire(game,{kind:"enemy",e:first}),true);
    assert.deepEqual(hits,blocked?[[first,400]]:[[first,400],[second,400]]);
    assert.deepEqual(game.player,{x:40,y:0});
    assert.equal(game.survivorTumbleUntil,0);
  }
});

 test("Target cards use stored up.targets and preserve distinct targets and original hits",()=>{
  for(const id of ["bash","double_strafe","firebolt","sonic_blow","ro_tk_jumpkick","charge_attack","ro_wz_waterball","estin","estun","esma"]){
   const skill=renewal[id];if(!skill)continue;
   assert.equal(abilities.survivorMultiTargetSkill(id,skill),true,id);
   const w=registry[id].create();assert.ok(w.upgradeAspects().includes("targets"),id);
   w.applyUpgrade({aspect:"targets",amount:1,rarity:0});
   w.mod=()=>({dmg:0,targets:0,count:0,hit:{}});w.reach=()=>300;
   assert.equal(abilities.survivorExtraTargetCount(w,{}),1,id);
   const first={x:64,y:0,def:{}},second={x:96,y:0,def:{}},third={x:100,y:30,def:{}},hits=[];
   const g={time:1,player:{x:0,y:0},stats:{atk:100,matk:100},priorityEnemies:()=>[first,second,third],enemiesInRadius:()=>[first,second,third],fxRoom:()=>false,schedule:(_d,fn)=>fn(),damageEnemy:(e,d)=>hits.push({e,d})};
   assert.equal(w.fire(g,{kind:"enemy",e:first}),true,id);
   assert.deepEqual([...new Set(hits.map(h=>h.e))],[first,second],id);
   assert.equal(hits.filter(h=>h.e===first).length,hits.filter(h=>h.e===second).length,id);
  }
  assert.equal(abilities.survivorLevelCard({basicAttack:"atk_basic"},"atk_basic"),true);
  assert.equal(abilities.survivorLevelCard({basicAttack:"atk_basic"},"heal"),false);
 });

test("custom priority includes automatic support and falls through until it is ready",()=>{
 const game={time:1,basicAttack:"atk_rod",loadout:{survivorCastRules:{heal:{priority:1,interval:3.5},firebolt:{priority:2}}}};
 const active=()=>true,events=[];
 game.weapons=["firebolt","heal","atk_rod"].map(id=>({id,update(dt,g){
   if(!renewalCanUseAttackChannel(g,this,active))return;
   if(renewalCommitAttackRecovery(g,.14)){
     events.push(id);
     (g.survivorLastCast??={})[id]=g.time;
   }
 }}));
 for(const time of [1,1.1,1.2,1.4,4.5]){
   game.time=time;
   renewalPriorityWeaponUpdate(game,.02,active);
 }
 assert.deepEqual(events,["heal","firebolt","atk_rod","heal"]);
});

test("configured basics share ASPD 193 priority and interval across weapon changes",()=>{
 for(const speed of [1,2,3])for(const priority of [1,2,3]){
  const casts=[],isAttack=id=>id==="bash";
  const game={basicAttack:"atk_sword",time:0,survivorSkillStreak:2,survivorLastCast:{},
   loadout:{survivorCastRules:{basic:{priority,interval:.7},bash:{priority:2,interval:.5}}}};
  game.weapons=["atk_sword","bash"].map(id=>({id,update(dt,g){
   if(!renewalCanUseAttackChannel(g,this,isAttack)||!renewalCommitAttackRecovery(g,.14))return;
   const key=this.id===g.basicAttack?"basic":this.id;
   casts.push([key,g.time]);g.survivorLastCast[key]=g.time;
  }}));
  for(let frame=0;frame<600;frame++){
   if(frame===10)game.weapons[0].id=game.basicAttack="atk_bow";
   game.time=frame*speed/60;renewalPriorityWeaponUpdate(game,speed/60,isAttack);
  }
  assert.equal(casts[0][0],priority===1?"basic":"bash");
  for(const key of ["basic","bash"]){
   const times=casts.filter(([id])=>id===key).map(([,t])=>t);
   assert.ok(times.length>8);
   for(let i=1;i<times.length;i++)assert.ok(times[i]-times[i-1]>=game.loadout.survivorCastRules[key].interval-1e-9);
  }
 }
});

test("buff channel depends on effect, never on job tier",()=>{
 for(const upper of [false,true])for(const control of [false,true]){
   renewal.probe={kind:"highSupport",upper,control};
   try{assert.equal(abilities.survivorUsesSupportChannel("probe"),!control)}
   finally{delete renewal.probe}
 }
 for(const job of ["star_emperor","sky_emperor"])
   assert.equal(abilities.survivorStarDevilRate(10,1,job),11);
});

import {renewalJobGrowth as growthAt} from "./survivor-ro-job-progress.mjs";
import {renewalJobBaseHp as baseJobHp} from "./survivor-renewal-stats.mjs";
test("job growth uses current tier, keeps trait points separate, and honors signed bonuses",()=>{
 const table=read("./survivor-renewal-hp.json").jobs;
 const hp={wizard:[15625,20476],monk:[18360,23400],alchemist:[16875,20982],knight:[22875,25358],crusader:[21755,24464],hunter:[17685,20970],assassin:[20725,23694],rogue:[18695,23904],star_gladiator:[23636,26606]};
 for(const [job,tiers] of Object.entries(aspdRoutes)){
  if(!hp[job])continue; // Expanded route growth has its own fixtures.
  const emperor=job==="star_gladiator";
  const c={job,emperor,level:200,advanced:!emperor,rebirthJob:job,rebirths:1,jobLevel:1};
  for(const [i,upperJob] of tiers.entries()){
   const growth=growthAt({...c,upperJob},table);
   assert.equal(baseJobHp(200,growth.row),hp[job][i]);
   assert.equal(growth.hpRate,emperor?1:1.25);
  }
  if(!emperor)assert.notEqual(growthAt(c,table).job,job);
 }
 const sky={job:"star_gladiator",emperor:true,level:200,upperJob:"sky_emperor",traits:{POW:7}};
 assert.equal(growthAt({...sky,jobLevel:1},table).bonus.dex,1);
 const at3=growthAt({...sky,jobLevel:3},table);
 assert.equal(at3.bonus.dex,0);
 assert.equal(at3.traits.POW,8);
 assert.equal(sky.traits.POW,7);
});

test("Back Stab and Bowling Bash apply the twRO weapon and target conditions",()=>{
 const walk={walkable:()=>true,lineClear:()=>true};
 for(let rank=1;rank<=10;rank++){
  for(const weaponType of ["Dagger","Bow","1hSword"]){
   const hits=cast("back_stab",rank,{enemies:[{x:32,y:0,def:{}}],walk,ext:{renewalLoadout:{weaponType}}});
   assert.deepEqual(hits.map(v=>v.damage),Array(weaponType==="Dagger"?2:1).fill((300+40*rank)/(weaponType==="Bow"?2:1)));
  }
  for(const count of [1,2,3,4,5]){
   const enemies=Array.from({length:count},()=>({x:32,y:0,def:{}}));
   const hits=cast("bowling_bash",rank,{enemies,walk,ext:{renewalLoadout:{weaponType:"2hSword"}}});
   assert.equal(hits.length,count*(count>=4?4:count>=2?3:2));
  }
 }
});

for(let rank=0;rank<=5;rank++){
 const hands=abilities.survivorDualHandDamage(1000,1000,rank,rank,true);
 assert.equal(hands.right,700+rank*100);
 assert.equal(hands.left,500+rank*100);
}

test("Solo performance exclusions respect the existing support order and independent fourth-job songs",()=>{
 const hero={id:"concert",job:"dancer"};
 const ranks={ro_wa_swing_dance:5,ro_wa_symphony_of_lover:3,ro_wa_moonlit_serenade:4,
  ro_wm_dance_with_wug:5,ro_wm_lerads_dew:2,ro_wm_frigg_song:5,ro_tr_jawaii_serenade:5,
  ro_tr_pron_march:5,ro_tr_musical_interlude:5,ro_tr_kvasir_sonata:1,ro_dc_humming:1,ro_dc_fortunekiss:5,drum_battlefield:5,siegfried:2};
 const before=scope.survivorUi;
 try{
  scope.survivorUi={preferences:{supportPriorities:{"concert-dancer":["siegfried","ro_wa_moonlit_serenade","ro_dc_fortunekiss"]}}};
  const active=abilities.survivorSupportSelection(hero,ranks);
  for(const id of ["ro_wa_swing_dance","ro_wa_symphony_of_lover","ro_wm_lerads_dew","drum_battlefield","ro_dc_humming"])assert.equal(active[id],undefined,id);
  for(const id of ["ro_wa_moonlit_serenade","ro_wm_frigg_song","ro_wm_dance_with_wug","ro_tr_pron_march","ro_tr_jawaii_serenade","ro_tr_musical_interlude","ro_tr_kvasir_sonata","ro_dc_fortunekiss","siegfried"])assert.equal(active[id],ranks[id],id);
  scope.survivorUi.preferences.supportDisabled={"concert-dancer":["ro_wa_moonlit_serenade","ro_wm_dance_with_wug","ro_tr_kvasir_sonata"]};
  const changed=abilities.survivorSupportSelection(hero,ranks);
  assert.equal(changed.ro_tr_kvasir_sonata,undefined);assert.equal(changed.ro_tr_pron_march,5);
  assert.equal(changed.ro_wa_swing_dance,5);assert.equal(changed.ro_wm_lerads_dew,2);
 }finally{scope.survivorUi=before}
});

test("Player fire formations overlap after delay and expire separately",()=>{
 const id="ro_nj_kaensin",w=registry[id].create(),target={x:32,y:0,def:{}},queue=[],hits=[];
 w.survivorBaseRank=10;
 w.mod=()=>({dmg:0,cd:0});
 const game={time:0,player:{x:0,y:0},stats:{matk:100},enemiesInRadius:()=>game.time<1?[]:[target],
   schedule:(dt,run)=>queue.push([game.time+dt,run]),damageEnemy:()=>hits.push(game.time)};
 const advance=t=>{
   while(queue.length){queue.sort((a,b)=>a[0]-b[0]);if(queue[0][0]>t)break;
    const [time,run]=queue.shift();game.time=time;run()}
   game.time=t;
 };
 assert.equal(w.fire(game,{kind:"self"}),true);
 advance(renewal[id].delay/1000);
 assert.ok(w.aim(game));
 assert.equal(w.fire(game,w.aim(game)),true);
 advance(2.1);
 assert.equal(hits.length,18);
 advance(20.2);
 assert.equal(queue.length,1);
 advance(21.2);
 assert.equal(queue.length,0);
});

test("Overlapping upper fields preserve both hit timelines",()=>{
 const source=readFileSync(new URL("./survivor-upper.js",import.meta.url),"utf8");
 const api=runInNewContext(source+"\n({upperStrike,geneticField,survivorUpperReady})",{
  survivorRenewalValue:(v,r)=>Array.isArray(v)?v[r-1]:v??0,
  survivorDisplaySplitHit:abilities.survivorDisplaySplitHit,survivorMagicComponents:()=>({}),survivorWeaponSkillComponents:()=>({}),coffeePlayImpact(){},
  survivorOriginalEquipment:{},survivorOriginalMonster:()=>({Race:"Brute"}),survivorEnemyStatusImmune:()=>true,
  survivorEndowedWeaponElement:()=>"neutral",ge:()=>.9,
 });
 const rows=read("./survivor-upper.json");
 for(const key of ["AG_RAIN_OF_CRYSTAL","ABC_ABYSS_SQUARE","GN_HELLS_PLANT","TR_SOUNDBLEND"]){
  const skill=rows[key],w={id:skill.id,mod:()=>({dmg:0,hit:{}})};
  const count=times=>{
   const queue=[],enemy={x:32,y:0,hp:1e10,def:{}},hits=[];
   const g={player:{x:0,y:0},time:0,charExp:{level:250},stats:{int:100,atk:100,matk:100,ext:{upper:{},renewalLoadout:{traitValues:{},upperRanks:{}}}},
    loadout:{},enemiesInRadius:()=>[enemy],schedule:(dt,run)=>queue.push([g.time+dt,run]),
    damageEnemy:(_,n)=>{assert.ok(n>0,key);hits.push(g.time)}};
   for(const time of times)queue.push([time,()=>{
    assert.ok(api.survivorUpperReady(g,skill,5),key);
    if(key==="GN_HELLS_PLANT")api.geneticField(g,w,skill,5,enemy,96);
    else api.upperStrike(g,w,skill,5,[enemy],enemy,96,enemy);
   }]);
   while(queue.length){queue.sort((a,b)=>a[0]-b[0]);const [time,run]=queue.shift();g.time=time;run()}
   return hits;
  };
  const single=count([0]),both=count([0,1]);
  assert.ok(single.length>0,key);
  assert.equal(both.length,2*single.length,key);
  assert.ok(Math.abs(both.at(-1)-single.at(-1)-1)<.001,key);
 }
});

test("Crimson Fire Formation scales its flames without enlarging the safe tile or leaving seams",()=>{
 const id="ro_nj_kaensin", weapon={id,rank:10,mod:()=>({dmg:0,area:.5})};
 const {xt,re}=scope,old=re.strs;
 try{
  re.strs=new Map(["str_firewall1","str_firewall2"].map(k=>[k,{data:{ready:true}}]));
  scope.xt=(key,x,y,scale)=>({x,y,scale,update:()=>false});
  for(const [global,local] of [[1,false],[2,false],[1.5,true]]){
   const scale=global*(local?1.5:1), edge=80*scale, lane=(edge-16)/2;
   const effects=[],hits=[],points=[0,15.9,16,24,32,16+lane,edge-0.01,edge];
   const targets=points.map(x=>({x,y:0,def:{}}));
   targets.push({x:-16-lane,y:-16-lane,def:{}});
   const game={time:0,player:{x:0,y:0},stats:{matk:100,areaMult:global},skillMod:local,fxRoom:()=>true,
    addFx:fx=>effects.push(fx),schedule(){},damageEnemy:e=>hits.push(e),
    enemiesInRadius:(x,y,r)=>targets.filter(t=>Math.hypot(t.x-x,t.y-y)<=r)};
   assert.ok(abilities.survivorRenewalAttack(game,weapon,renewal[id],{}));
   assert.equal(effects.length,24);
   assert.ok(effects.every(fx=>Math.abs(fx.scale-.7*lane/32)<1e-8));
   assert.deepEqual(targets.map(t=>hits.filter(e=>e===t).length),[0,0,1,1,1,1,1,0,1]);
  }
 }finally{scope.xt=xt;re.strs=old}
});

test("Fire cells retire independently when charges run out",()=>{
 const {xt,re}=scope,old=re.strs,effects=[];
 try{
  re.strs=new Map(["str_firewall1","str_firewall2"].map(k=>[k,{data:{ready:true}}]));
  scope.xt=()=>({update:()=>false});
  const game={time:1,fxRoom:()=>true,addFx:fx=>effects.push(fx)};
  const cells=[{x:0,y:0,charges:1},{x:32,y:0,charges:2}];
  let active=true;
  scope.survivorFireCellEffects(game,cells,10,()=>active);
  assert.deepEqual(effects.map(fx=>fx.update(16)),[false,false]);
  cells[0].charges--;
  assert.deepEqual(effects.map(fx=>fx.update(16)),[true,false]);
  active=false;
  assert.equal(effects[1].update(16),true);
 }finally{scope.xt=xt;re.strs=old}
});

test("Firewall and Suiton scale effects with global and weapon area",()=>{
 const {xt,re,survivorFieldLoop}=scope,old=re.strs,fx=[],hits=[];
 try{
  scope.xt=(key,x,y,scale)=>({x,y,scale,update:()=>false});
  re.strs=new Map([["str_waterhit",{}]]);
  scope.survivorFieldLoop=(...args)=>fx.push({scale:args[6]});
  const target={x:64,y:0,def:{}},between={x:64,y:32,def:{}};
  const game={time:0,player:{x:0,y:0},stats:{matk:100,areaMult:1.25},skillMod:()=>({}),
    enemiesInRadius:(x,y,r)=>Math.hypot(x-between.x,y-between.y)<=r?[between]:[],
    damageEnemy:e=>hits.push(e),fxRoom:()=>true,addFx:v=>fx.push(v),schedule(){}};
  const weapon={id:"fire_wall",rank:10,mod:()=>({dmg:0,area:.6}),reach:()=>400};
  assert.ok(abilities.survivorRenewalAttack(game,weapon,renewal.fire_wall,{e:target}));
  assert.deepEqual(fx.map(v=>v.scale),[1.4,1.4,1.4]);
  assert.deepEqual(hits,[between]);
  weapon.id="ro_nj_suiton";
  assert.ok(abilities.survivorRenewalSupport(game,weapon,renewal[weapon.id],{e:target}));
  assert.equal(fx.at(-1).scale,2);
  assert.equal(game.survivorNinjaField.half,288);
 }finally{scope.xt=xt;scope.survivorFieldLoop=survivorFieldLoop;re.strs=old}
});
