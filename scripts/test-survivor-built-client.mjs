import {auditArtifacts} from "./audit-survivor-artifacts.mjs";
import {gunzipSync} from "node:zlib";
import {upperRoutes as paceRoutes} from "./survivor-ro-job-progress.mjs";
import './native-host.mjs';
import {isDeepStrictEqual} from "node:util";
import assert from 'node:assert/strict';
import {bossWarningMargin,exportSoloSave,restoreSoloSave,autoSellRunLoot} from './survivor-solo-controls.mjs';
import {rebirth,learnJobSkill,firstJobs,secondParents,switchJob} from './survivor-ro-job-progress.mjs';
import {validateSkillAllocation} from './survivor-ro-skill-tree.mjs';
import {appendFileSync, existsSync, readFileSync, unlinkSync, writeFileSync} from 'node:fs';
import {dirname, resolve, sep} from 'node:path';
import {execFileSync} from 'node:child_process';
import {pathToFileURL} from 'node:url';

function paceCharacter(q,route,upperJob){
 const job=route==="ninja_f"?"ninja":route;
 const c=q.survivorPreviewCharacter(job);
 c.look={...c.look,gender:route==="ninja_f"||job==="dancer"?"f":"m"};
 const advanced=!!secondParents[job]&&!["star_gladiator","soul_linker"].includes(job);
 return {...c,job,advanced,emperor:job==="star_gladiator",rebirthJob:advanced?job:undefined,rebirths:advanced?1:0,upperJob};
}
const output = pathToFileURL(resolve(process.argv[2] ?? 'dist') + sep);
for(const file of ["index.html","legal.html","wiki.html","build/survivor-solo-card-controls.mjs","build/survivor-cloud.mjs"]){
  const path=new URL(file,output);
  if(file.endsWith("cloud.mjs")&&!existsSync(path))continue;
  assert.doesNotMatch(readFileSync(path,"utf8"),
    /solo-(?:export|import|save-file|save-status)|survivor-save-.*?\.json|匯[出入](?:角色)?存檔|下載備份|Export your save|Exporta tu partida/i,file);
}
const appManifest=JSON.parse(readFileSync(new URL("app-manifest.json",output),"utf8"));
for(const name of [appManifest.name,appManifest.short_name])assert.equal(name,"Survivor");
for(const file of ["index.html","credits.html","legal.html","talents.html"]){
  const page=readFileSync(new URL(file,output),"utf8");
  assert.match(page,/<title>[^<]*Survivor<\/title>/);
  assert.doesNotMatch(page,/coffee|咖啡/i);
  if(file==="index.html"){
    for(const meta of ["apple-mobile-web-app-title","og:title","og:site_name"])
      assert.ok(page.includes('"'+meta+'" content="Survivor"'),meta);
  }
}
const wikiPage=readFileSync(new URL("wiki.html",output),"utf8");
const wiki=JSON.parse(wikiPage.match(/<script type="application\/json" id="data">(.+?)<\/script>/s)[1]);
assert.match(readFileSync(new URL("index.html",output),"utf8"),/id="wiki-btn" href="\.\/wiki\.html"/);
assert.doesNotMatch(wikiPage,/全區巡迴|coffee/i);
for(const id of ['shiranui','shinkiro','hyper_novice'])assert.equal(wiki.classes[id].stage,'四轉',id);
assert.equal(wiki.table[wiki.mobs.lunatic.rank].Ghost[wiki.mobs.lunatic.element],50);
assert.match(wiki.skills.ro_ko_dohu_koukai.descriptions[0],/主手武器 ATK \+150%.*副手與技能不套用/);
assert.deepEqual(wiki.skills.magnum.requires.swordsman,[["bash",5]]);
assert.notDeepEqual(wiki.skills.safety_wall.requires.mage,wiki.skills.safety_wall.requires.priest);
const divinePride=JSON.parse(readFileSync(new URL("./survivor-divine-pride.json",import.meta.url)));
const machineRows=Object.values(wiki.gear).filter(r=>r.capsule);
assert.equal(machineRows.length,287);
for(const [id,sockets,from] of [[410235,0,undefined],[410339,1,410235]]){
 const t=wiki.gear[id];
 assert.ok(t.capsule&&t.name.startsWith("輕便望遠鏡"));
 assert.equal(t.sockets,sockets);
 assert.equal(t.from,from);
 assert.match(t.desc.join(" "),/暗之障壁/);
 assert.equal(t.image,"assets/capsule/"+id+"_art.png");
 for(const suffix of [".png","_art.png"])assert.ok(existsSync(new URL("assets/capsule/"+id+suffix,output)));
}
assert.match(wiki.gear[470291].desc.join(" "),/智慧星團/);
assert.doesNotMatch(wiki.gear[470291].desc.join(" "),/附魔未開放/);
assert.match(wiki.gear[480894].desc.join(" "),/局內常駐/);
for(const [base,upgrade,cost] of [[490103,490467,1],[490189,490468,1],[2541,480115,10]]){
 assert.equal(wiki.gear[base].capsule,true);
 assert.equal(wiki.gear[upgrade].capsule,false);
 assert.equal(wiki.gear[upgrade].from,base);
 assert.equal(wiki.gear[upgrade].fragments,cost);
}
assert.equal(wiki.gear[480968].capsule,true);
assert.equal(Object.keys(wiki.shadow).length,280);
assert.equal(Object.values(wiki.shadow).filter(r=>r.sources.includes("地圖掉落")).length,276);
for(const key of Object.keys(wiki.shadow))assert.ok(!wiki.gear[key],key);
for(const id of [8100013,8100014,8100015,8100016]){
  assert.equal(wiki.shadow[id].job,"終極初學者");
  assert.equal(wiki.shadow[id].options.length,2);
}
for(const [id,row] of Object.entries(wiki.gear))if(/^(光輝符文頭冠|天空符文冠冕)/.test(row.name)){
  const slots=wiki.recipes[wiki.enchants[id].recipe];
  assert.equal(slots.length,1);
  assert.equal(slots[0].length,10);
}
for(const id of [480341,480939,480737,480738])assert.ok(wiki.gear[id].capsule&&wiki.gear[id].image.includes(String(id)));
for(const id of [22071,470354])assert.ok(wiki.gear[id].capsule&&wiki.gear[id].name.startsWith("尼羅河貴族高跟鞋"));
assert.ok(machineRows.every(r=>r.image.startsWith("assets/capsule/")&&r.desc.length));
const previewPaths=JSON.parse(readFileSync(new URL("assets/manifest.json",output),"utf8")).mapPreviews;
const reachable=new Set();
for(const map of Object.values(wiki.maps)){
  if(map.code==="hem_fild")assert.deepEqual([...new Set(map.normal.map(id=>wiki.mobs[id].num))],[22452]);
  else assert.ok(new Set(map.normal).size>=2,"Single-species map "+map.code);
  if(map.code==="uknw_ruin2"){
    const cards=map.normal.flatMap(id=>wiki.mobs[id].drops.filter(d=>d.type==="cards"&&d.rate>0).map(d=>Number(d.key)));
    for(const card of [300647,300648])assert.ok(cards.includes(card),"Missing 2F drop "+card);
  }
  assert.equal(map.atlas,"assets/"+(previewPaths?.[map.code]??"atlas/"+map.code+".png"));
  for(const id of [...map.normal,...map.finals.map(row=>row.id)]){
    reachable.add(id);
    assert.ok(wiki.mobs[id],id);
    for(const d of wiki.mobs[id].drops)assert.ok(wiki[d.type][d.key],d.key);
  }
}
assert.equal(Object.keys(divinePride.crimson).length,17);
for(const [id,allowed] of Object.entries(divinePride.crimson)){
  const sources=[...reachable].map(key=>wiki.mobs[key]).filter(m=>m.drops.some(d=>d.type==="gear"&&d.key===Number(id)&&d.rate>0));
  assert.ok(sources.length,"Unreachable Crimson weapon "+id);
  for(const monster of sources)assert.ok(allowed.includes(monster.num),id+" on "+monster.num);
}
const main = new URL('build/main-B5fPZH1M.js', output);
const sharedEngine=readFileSync(new URL("build/soul_linker-JI7_ZzFw.js",output),"utf8");
assert.doesNotMatch(sharedEngine,/dmgScale|powerMelee\*=xr|const uU=15\.46/);
const probe = new URL(`build/survivor-test-${process.pid}.mjs`, output);
let source = readFileSync(main, 'utf8');
if(existsSync(new URL("build/survivor-cloud.mjs",output))){
  assert.ok(source.includes('a.addEventListener("controllerchange",()=>{pf=null;clearTimeout(Sy)})'));
  assert.ok(!source.includes('ah("webgl"),location.reload()'));
}
for(const marker of ["r.power(a)","t.damageMult*=1+lg","ME(v.affixes,ed(","original??kn(","hitElementMult(","wS(s.element","independentDamageScale","svCoreIncomingMultiplier(","svCoreTargetMultiplier(","this.stats.poisonIntX","this.stats.powerMelee","Jr(this.stats.def)","this.stats.flee","survivorOriginalCooldown","this.spreadPoison("])
  assert.ok(!source.includes(marker), "obsolete combat formula in built client "+marker);
assert.doesNotMatch(sharedEngine,/t\/\(t\+vU\)|r=this\.rush\*this\.rushStep/);
for(const file of ["index.html","wiki.html","build/main-B5fPZH1M.js","build/soul_linker-JI7_ZzFw.js"]){
  assert.doesNotMatch(readFileSync(new URL(file,output),"utf8"),/卡普拉點數|Kafra Points|Puntos Kafra|Pontos Kafra|カプラポイント|\{n\} [KP]{2}/);
}
assert.ok(!source.includes("towerkeeper") && !source.includes("tk-reset"));
assert.ok(!readFileSync(new URL("index.html",output),"utf8").includes('id="towerkeeper"'));
assert.ok(!/無限塔(?!奧群卡)|魔物終結塔/.test(wikiPage));
assert.match(wikiPage,/無盡之塔與首領技能間隔/);
for(const file of ['index.html','talents.html','build/main-B5fPZH1M.js']){
  assert.doesNotMatch(readFileSync(new URL(file,output),"utf8"),/survivor-preview-|survivorPreviewCharacter|survivorMountSkillPreview|skills=demo/);
}
const boot = source.lastIndexOf('LV().catch(');
const end = source.indexOf(';export{', boot);
assert.ok(boot >= 0 && end > boot, 'Could not locate browser bootstrap');
source = source.slice(0, boot) + 'Promise.resolve()' + source.slice(end) + "\n" + readFileSync(new URL("./test-fixtures/actors.js",import.meta.url),"utf8");
for (const [original, substitute] of [
  ['this.world3d=new UE(this.map,document.getElementById("stage"))', 'this.world3d=new NativeWorld(this.map)'],
  ['this.ambient=new _T(this.map),this.mapEffects=new yN(this.map)', 'this.ambient=new NativeWorld(this.map),this.mapEffects=new NativeWorld(this.map)'],
  ['this.player=new fc(t,s)', 'this.player=new NativeAvatar(t,s)'],
]) {
  assert.ok(source.includes(original), original);
  source = source.replace(original, substitute);
}
// Enable deterministic rolls only inside the audit copy of the native status method.
const statusStart = source.indexOf("applyStatus(e,t){");
const statusEnd = source.indexOf("}shareParty(", statusStart);
assert.ok(statusStart >= 0 && statusEnd > statusStart, "Could not locate native status method");
const statusMethod = source.slice(statusStart, statusEnd);
assert.ok(statusMethod.includes("ge()"), "Native status method has no expected random rolls");
source = source.slice(0, statusStart) +
  statusMethod.replaceAll("ge()", "(this.auditStatusRoll?.()??ge())") + source.slice(statusEnd);
// Record floating-number instructions in the built combat code without a drawing surface.
for (const [original, substitute] of [
  ["if(Math.random()<(23+4*rank)/100)enemy.survivorSignumDef=", "if((game.auditSignumRoll?.()??Math.random())<(23+4*rank)/100)enemy.survivorSignumDef="],
  ["let {damage:survivorSettled,elementRate:u}=survivorTargetDamage(this,e,attack);","$&this.auditCelestial?.(s,f,survivorSettled);"],
  ["survivorBasicAccuracy(this,e,t,s);", "survivorBasicAccuracy(this,e,t,s,this.auditBasicRoll);"],
  ["const first = drawPart(parts[0],0);",
    "const trace = game.auditFloatingNumber?.(amount, parts); trace?.push(parts[0]); const first = drawPart(parts[0],0);"],
  ["game.schedule(i * .09, () => drawPart(part,i));",
    "game.schedule(i * .09, () => {trace?.push(part); return drawPart(part,i);});"],
]) {
  assert.ok(source.includes(original), original);
  source = source.replace(original, substitute);
}
// Deterministic rolls in the audit copy only, for incoming-hit card triggers.
for (const name of ["survivorAncientMummyOnHurt","survivorAmonRaOnHurt"]) {
  const start=source.indexOf("function "+name+"(");
  const end=source.indexOf("\nfunction ",start+1);
  assert.ok(start>=0&&end>start,name);
  const body=source.slice(start,end);
  assert.ok(body.includes("ge()"),name);
  source=source.slice(0,start)+body.replaceAll("ge()","(game.auditCardRoll?.()??ge())")+source.slice(end);
}
{
  // Record requested cues separately from any headless renderer limitations.
  const cue="function survivorMobCue(game,key,target,element,source){";
  assert.ok(source.includes(cue));
  source=source.replace(cue,cue+"game.auditMobCues?.add(survivorMobImpactId(key,element));");
  const fieldCue="function survivorMobFieldFx(game,enemy,point,fx,seconds,active,scale=1){";
  assert.ok(source.includes(fieldCue));
  source=source.replace(fieldCue,fieldCue+"game.auditFields?.push([fx,seconds]);");
}
if(process.env.SURVIVOR_MVP_AUDIT){
  // Deterministic rolls only for the boss impact tests.
  for(const [start,end] of [["function survivorMvpExtra(","function survivorRecordMvpHit("],["const strike=(ratio,element,kind,","const warn=(x,y,radius,ms,"]]){
    const a=source.indexOf(start),b=source.indexOf(end,a);
    assert.ok(a>=0&&b>a);
    source=source.slice(0,a)+source.slice(a,b).replaceAll("ge()","0.001")+source.slice(b);
  }
}
const shadowCall="survivorShadowProc(g,e,h,damage);";
assert.ok(source.includes(shadowCall));
source=source.replace(shadowCall,"survivorShadowProc(g,e,h,damage,g.auditShadowRoll);");
const turnCall="survivorMobTurn(this,p,M,z)";
assert.ok(source.includes(turnCall));
source=source.replace(turnCall,"survivorMobTurn(this,p,M,z,this.auditMobRoll)");
const supportEntry="function survivorRenewalSupport(game, weapon, skill, aim) {";
assert.ok(source.includes(supportEntry));
source=source.replace(supportEntry,supportEntry+`
  const before=game.auditImpactRequest;
  game.auditImpactRequest=fx=>((game.auditSupports??={})[weapon.id]??=new Set()).add(fx);
  try{return observedSupport(game,weapon,skill,aim)}finally{game.auditImpactRequest=before}
}
function observedSupport(game,weapon,skill,aim){`);
const entryCue='if(!played.has(fx))svCorePlayImpact(game,game.player,fx);';
assert.ok(source.includes(entryCue));
source=source.replace(entryCue,'((game.auditSupports??={})[id]??=new Set()).add(fx);'+entryCue);
const impactEntry = "function svCorePlayImpact(game,target,fx){";
assert.ok(source.includes(impactEntry));
source = source.replace(impactEntry, impactEntry + "if(fx)game.auditImpactRequest?.(fx);");
source += '\n' + readFileSync(new URL('native-simulation-api.js', import.meta.url), 'utf8').replaceAll('coffeeUseJob','svCoreUseJob');
source += '\nexport const survivorAudit={survivorGearSpell,survivorCardOnHit,runeRoute,doramRootAllowed,survivorExportStones,survivorWornSections,survivorSocketPanel,shadowWearDetail,nativeWarning:ke,survivorRenewalTargets,survivorPersistentBuff,survivorEntrySupports,survivorConfiguredSupportRanks,survivorSupportPreferenceKey,upperShadowScar,survivorUpperApply,survivorUpperAim,survivorUpperCast,survivorDashLanding,upperDashKeys,survivorOutgoingRate,capsuleResistance,Vo,V5,survivorWeaponSprites,survivorSkillGearFits,survivorDropIcons,gearTooltip:gl,survivorDropInfo,survivorSlotLabel,capsuleFrontierActive,upperResistance,survivorBasicElementOverride,survivorManualEstimation,survivorSalePlan,survivorIncomingArmorAffinity,survivorMealByValue,cardImage:Ca,survivorRenewalPassive,frontierAfterCast,survivorElementMagicBonus,upperFollowUp,survivorFixedCastMs,upperFrontierProc,survivorIndependentCooldown,survivorWeaponRecords,renewalEquippedWeaponStats,survivorRaidFor,survivorRaidCardPool,survivorExchangeRaidCards,survivorRaidDamage,gauntletRaid,gauntletApply,gauntletPurchase,gauntletMedals,gauntletPerks,towerInit,capsuleLifeTick,towerItems,towerBuild,towerItemMax,towerDraw,towerReward,towerSpawn,towerPool,survivorGunBleeding,survivorRaids,survivorSettleMvpCards,survivorMvpNames,Ju,Cn,survivorCostumes,survivorCostumeBody,survivorDetailRows,survivorDetailPanel,survivorStormBlast,survivorCriticalChance,survivorTargetDamage,survivorTraitRefine,traitBonuses,survivorUpperDerived,ta,withSmart(fn){const prior=survivorUi;try{survivorUi={preferences:{mode:"smart"}};fn()}finally{survivorUi=prior}},soloMovement,survivorRecordMvpHit,survivorHunterFlyDrain,renewalEquipmentSkillDamageRate,survivorRejectSword,survivorRenewalAllowed,survivorRenewalDescription,upperStrike,o4,a4,survivorHitNumber,survivorShadowKeys,survivorShadowOptions,survivorShadowProc,survivorReproduceRank,survivorAilmentStats,survivorTickAilments,survivorRecordMvpHit,survivorMobRules,survivorMobTurn,survivorMobResolve,survivorMobLabels,survivorUsesSupportChannel,survivorFallingStar,survivorHighTree,survivorHighData,survivorFreeStats,survivorOccupiedHead,survivorHeadLabel,survivorDropPreview,kn,Rs,f7,survivorChooseChestCard,survivorChooseLevelCard,setChestUi:ui=>{survivorUi=ui},survivorTreeEffect,rollRenewalEquipmentQuality,survivorMonsterCatalog,survivorMonsterMapping,survivorMonsterRange,survivorMonsterInterval,La,_e,ao,survivorJobPool,survivorPreviewJobs,RenewalMvpScheduler,survivorMvpRows,survivorIncomingWeaponDefense,survivorElementGroups,renewalDefenseDamage,survivorSkillCanCrit,survivorWaveDef,survivorStageInfo,Ho,qw,Wn,pb,UU,survivorTradeQuote,survivorOriginalHitElement,survivorAttributeTable,survivorApplyMonsterSpawnStats,sourceMapFinalCandidates,survivorMapSheets,expMonster,expPercent,survivorMonsterExperience,Wi,Zr,xh,BI,XI,survivorCardLines,survivorTimingRows,survivorReadyClock,survivorStatBatch,Fk,survivorQueueSpread,survivorFlushSpread,survivorSpreadKind,survivorAreaScale,survivorMonsterMoveSpeed,survivorEffectiveMonsterStats,survivorOriginalMonster,survivorEquipmentExtendedStatus,ig,au,WU,js,vb,Xu,hI,ds,Cw,Ir,LE,Kd,survivorCleanEquipment,Iw,Ym,We,ua,survivorOriginalEquipment,survivorOriginalCards,survivorNativeStatusResistance,survivorMonsterStatus,survivorEnvenomPoison,survivorEnemyStatusImmune,survivorEnemyElementTarget,survivorEnemyElementOverride,survivorEsSupportTarget,survivorQuagmireCast,survivorFling,survivorAdvancedAdrenalineReady,survivorStoneCurse,survivorHindsightRoll,survivorSpiritActive,survivorRenewalSupport,survivorKickProc,survivorTumbleBlock,survivorJumpKickRatio,survivorPoisonReactCounter,survivorMug,survivorStealReward,survivorApplyField,survivorApplyWeaponEndow,survivorFieldAreaMultiplier,survivorEndowedWeaponElement,survivorFusionActive,survivorElementOptions,survivorRestoreWeaponEndow,survivorSelectAttackElement,survivorSpiritDamageMultiplier,survivorBeastBaneBonus,survivorBasicAccuracy,survivorGankProc,Is,yg,OI,Oc,we,re,be,Mn,pt,Xe,Ae,Ao,X5,survivorEquipReason,supportsTimedSoloExpedition,survivorSkillTree,survivorRenewal,survivorRegisterSourceSkills,survivorAttackCard,survivorAutomaticSupport,survivorRenewalImpactFx,survivorThrownFx,survivorCombatEffectAssets,survivorManualTrapRemoval,survivorPreviewCharacter,survivorEquipPreviewWeapons,rC,survivorRenewalLoadout,survivorEquipmentGrantedRanks,survivorRunPanelRows,survivorStatusRows,survivorUpperApply,survivorUpperData,survivorUpperDescription,upperOutgoing,survivorDropMonsterLoot,rollRenewalDrops,survivorDifficultyFactor,survivorMapZenyFloor,survivorTrackZeny,survivorOfflineRun,upperProfile,upperBreath,survivorModifyHp,survivorSkillCurrentHp,survivorApplyOriginalCard,survivorAncientMummyOnHurt,survivorAmonRaOnHurt,zA,K5,survivorSharedAttackInterval,survivorDelayRate,survivorRunAspdRate,survivorEffectiveRunAspd,survivorAllowsPaceCard,survivorExpeditionBase,survivorReadyMaps,survivorOpenMapCardId,Zt,survivorIncomingBaseDamage,survivorIncomingPhysicalSplit,survivorIncomingAffinity,survivorTaiwanBasicDamage,survivorTaiwanMagicDamage,survivorDamageAfterDefense,survivorMvpAttackInterval,survivorSrophoProc,survivorGreatestGeneralProc,survivorEquipmentAutocast};';
source += '\nObject.assign(survivorAudit,{survivorCapsuleCount,survivorCapsuleBadge,Rs,so,survivorChestText,CP,survivorTaiwanBasicDamage,survivorTaiwanMagicDamage,survivorVariableCastEligible,Am,gl,Ri,runZenyIncome,Rw,Pt,survivorMvpCard,survivorAttachRecovery,survivorSetRenewalBuff,survivorBuffBlocksRefresh});';
source += '\nObject.assign(survivorAudit,{mvpCardId,recyclerPools,recyclerDraw,survivorAlbumKind,ordinaryCardIds,survivorCapsuleDescription,survivorOriginalDropItems,capsuleGospel,capsuleWindActive,capsuleWindTick,baseGear,capsuleNotes,ua,sealedPool,survivorCardOnHurt,survivorVisibleDeadline,survivorGearJobNames,survivorEquipReason,survivorIncomingAffinity,survivorIncomingPhysicalSplit,survivorRenewalStats,survivorEquipmentGrantedRanks,survivorEquipmentAutocast,capsuleGearEffects,capsuleSlotAllowed,capsuleCardFits,capsuleCardSide,capsuleReturnWrongCards,capsuleOnHit,capsuleExpire,capsuleProcStats,survivorRenewal});';
source += '\nObject.assign(survivorAudit,{survivorBaseSkillTiming,survivorSkillSharedDelay,survivorSpellFistDouble,survivorContactHit,survivorSupportSelection,survivorSpreadKind,capsuleOnHit});';
// Only the isolated test module may control random rolls. The default is the client RNG.
assert.ok(source.includes(" as ge,"));
source=source.replace(" as ge,"," as clientRoll,");
source+='\nvar probeRoll;function ge(){return probeRoll??clientRoll()}\n';
source+='Object.assign(survivorAudit,{setRoll:n=>{probeRoll=n},survivorConfigureDummy,survivorMvpDummy,survivorDummyWorldTarget,survivorDummyMvpList,survivorDummyMatches,svCorePlaceTargets,survivorTrackSecond,capsuleMagicPoison,survivorWeaponMasteryBonus,survivorPotionPitcherHeal,WI});';
source+="\n"+readFileSync(new URL("./upper-battle-probe.js",import.meta.url),"utf8").replace("window.upperProbe=","survivorAudit.upperProbe=");
writeFileSync(probe, source, {flag: 'wx'});
let q;
try {
  ({survivorAudit: q} = await import(probe));
} finally {
  unlinkSync(probe);
}

// Exercise the shipped movement module. Gate on safe landings, not runner speed.
{
 const enemies=[[-50,0],[59,-8],[59,0],[59,8]].map(([x,y])=>({x,y,hp:100}));
 const arena={time:0,player:{x:0,y:0},pickups:[],bounds:{x0:-200,x1:200,y0:-200,y1:200},
   enemiesInRadius:()=>enemies};
 const v=q.soloMovement(arena,"smart");
 const clearance=Math.min(...enemies.map(e=>Math.hypot(e.x-24*v.x,e.y-24*v.y)));
 assert.ok(clearance>55,"smart pincer clearance "+clearance);
 for(let i=0;i<124;i++)enemies.push({x:90*Math.cos(i),y:90*Math.sin(i),hp:100});
 const start=performance.now();
 for(let tick=0;tick<1800;tick++){
   arena.time=tick/60;
   const dir=q.soloMovement(arena,"smart");
   assert.ok(Math.abs(Math.hypot(dir.x,dir.y)-1)<1e-6);
 }
 console.log("SMART_CROWD_OK",{clearance,enemies:enemies.length,ticks:1800,ms:performance.now()-start});
}

const {verifyCapsuleGear,verifyPrizeCombat,verifyPrizeTriggers}=await import("./check-survivor-capsule-built.mjs");
const verifyCapsuleGrants=verifyCapsuleGear(q);

// Secondary targets are selected from landed hits, once per skill and step.
{
  const test = (id, xs, area=0, local=0) => {
    const enemies=xs.map(x=>({x,y:0,hp:500}));
    const hits=[], tasks=[];
    const game={time:1,basicAttack:id.startsWith("atk_")?id:"atk_sword",stats:{areaMult:1+area},
      weapons:[{id,mod:()=>({area:local})}],skillMod(){},enemiesInRadius:()=>enemies,
      schedule:(delay,fn)=>tasks.push({delay,fn}),
      damageEnemy(e,amount,hit){
        hits.push([enemies.indexOf(e),amount,hit.part]);
        assert.equal(q.survivorSpreadKind(game,hit),undefined,"secondary recursion");
      }};
    const land=(idx=0,amount=100)=>q.survivorQueueSpread(game,enemies[idx],{src:id},amount,{raw:amount,hit:{final:true}});
    return {game,enemies,hits,tasks,land,flush:()=>q.survivorFlushSpread(game)};
  };
  for(const routeId of ["runeField","runeVault","gauntlet","worldB"]){
    for(const id of ["atk_sword","atk_dagger","atk_bow","atk_gun","atk_shuriken","atk_instrument","atk_rod","atk_infused","bash","double_strafe","firebolt"]){
      const t=test(id,[0,10]);
      if(routeId==="worldB")t.game.towerRun={world:true,worldB:true};
      else t.game.script={survivorRaid:{custom:true,routeId},survivorExpedition:{customRaid:true,runeZone:routeId==="gauntlet"?undefined:routeId}};
      t.land();t.flush();
      assert.deepEqual([t.tasks,t.hits],[[],[]],routeId+" "+id);
      delete t.game.script;
      t.game.towerRun={world:true,worldB:false};
      t.land();t.flush();
      assert.equal(t.tasks.length+t.hits.length,1,"world A "+id);
    }
  }
  console.log("CUSTOM_NO_SPREAD_OK",44);
  for(const [id,r] of [["atk_sword",96],["bash",64],["magnum",64],["brandish_spear",64]]){
    const t=test(id,[0,r,r+1]);t.land();t.flush();
    assert.deepEqual(t.hits,[[1,50,"濺射"]],id);
  }
  for(const [id,r] of [["atk_dagger",96],["bash",64]]){
    for(const [area,reach] of [[0,.24],[.12,0],[.5,.24]]){
      const edge=r*(1+area);
      const t=test(id,[0,edge,edge+.01]);
      const weapon=q.we[id].create();
      weapon.up.reach=reach;weapon.up.area=area;
      Object.assign(t.game.stats,{areaRun:0,areaBase:0,ext:{}});
      Object.assign(t.game,{weapons:[weapon],buffValue:()=>0,sharedUpgrades:w=>({up:w.up,rank:w.rank}),skillMod:()=>({reach:0,area:0,areaRun:0})});
      t.land();t.flush();
      assert.deepEqual(t.hits,[[1,50,"濺射"]],id+" area "+area+" reach "+reach);
    }
  }
  const splash=test("atk_sword",[0,32,48,97]);
  splash.game.stats.ext={renewalLoadout:{cardSpecial:{sealedSplash:true}}};
  splash.enemies[1].y=32;
  splash.land();splash.flush();
  assert.deepEqual(splash.hits,[[1,100,"濺射"],[2,50,"濺射"]]);
  const melee=test("bash",[0,80,81],0,.25);melee.land();melee.flush();
  assert.deepEqual(melee.hits,[[1,50,"濺射"]]);
  const area=test("magnum",[0,10,20,30]);area.land();area.land(1);area.enemies[3].hiddenUntil=5;area.flush();
  assert.deepEqual(area.hits,[[2,50,"濺射"]],"do not multiply overlapping splashes or hit direct targets");
  for(const [id,r] of [["atk_bow",67.2],["atk_gun",67.2],["double_strafe",44.8],["arrow_shower",44.8],["spear_boomerang",44.8]]){
    for(const bonus of [0,.249,.25,.5,1]){
      const radius=r*(1+bonus);
      const t=test(id,[0,10,20,30,radius-.01,radius+.01],bonus);t.land();t.flush();
      assert.deepEqual(t.hits,[1,2,3,4].map(i=>[i,40,"濺射"]),id);
    }
  }
  const shower=test("arrow_shower",[0,10,15,20,50,60]);shower.land();shower.land(1);shower.flush();
  assert.deepEqual(shower.hits,[[2,40,"濺射"],[3,40,"濺射"],[4,40,"濺射"]],"overlap hits once and cannot chain");
  const blocked=test("atk_bow",[0,129,10,50,20]);blocked.enemies[2].dead=true;blocked.enemies[3].removed=true;
  blocked.game.walk={lineClear:()=>false};blocked.land();blocked.flush();assert.deepEqual(blocked.hits,[]);
  const bolt=test("firebolt",[0,99,101,75],.25);bolt.land();bolt.flush();
  assert.equal(bolt.tasks.length,1);assert.equal(bolt.tasks[0].delay,.35);assert.equal(bolt.hits.length,0);
  bolt.enemies[0].x=300;bolt.enemies[3].x=200;bolt.tasks[0].fn();
  assert.deepEqual(bolt.hits,[[1,50,"魔力回響"]],"echo remains at impact and checks occupants at release");
  for(const id of ["ro_mg_fireball","storm_gust","thunderstorm","napalm","heal"]){
    const t=test(id,[0,20]);t.land();t.flush();assert.deepEqual([t.tasks,t.hits],[[],[]],id);
  }
  for(const id of ["bash","atk_bow","firebolt"]){
    const t=test(id,[0,10]);
    t.game.player={x:-5,y:0};
    t.game.walk={lineClear:()=>true,impactClear:(x,y,tx)=>x!==-5||tx<10};
    t.land();t.flush();t.tasks.forEach(task=>task.fn());
    assert.deepEqual(t.hits,[],id+" may not splash around a corner");
  }
  const miss=test("bash",[0,10]);miss.land(0,0);miss.flush();assert.deepEqual(miss.hits,[]);
  console.log("SPREAD_OK melee, ranged, magic, thresholds, overlap, walls and hidden targets");
}

// Cold boot must restore starter definitions even if no new character is created.
q.js();
for(const id of [1101,1201,1301,1501,1601,1701,13101]){
  assert.equal(q.ig(id,0),id===13101?2:3,"Returning player's starter slots "+id);
}

assert.deepEqual(q.kn({itemId:99999999,refine:15,quality:4,ilvl:99}),{atk:0,matk:0,def:0},
  "unknown items must never synthesize combat stats from level, rarity or refine");

// Verify the built engine's common status application, including an original MVP
// with no native boss flag and an ordinary target that must still take the effects.
for (const [def, immune] of [[{id: "lunatic"}, false], [{id: "drake"}, true], [{t3: true}, true], [{boss: true}, true]]) {
  const enemy = {def, freezeUntil: 0, stunUntil: 0, blindUntil: 0};
  q.Is.prototype.applyStatus.call({time: 10}, enemy, {freeze: 3, stun: 4, blind: 5});
  assert.deepEqual([enemy.freezeUntil, enemy.stunUntil, enemy.blindUntil], immune ? [0, 0, 0] : [13, 14, 15]);
}

// Mapped MVPs must be rejected even without a native boss flag; ordinary
// monsters remain eligible. Check actual control entry points and damage isolation.
for (const [def,immune] of [[{id:"lunatic"},false],[{id:"drake"},true],[{boss:true},true],[{t3:true},true]]) {
  const enemy={def,x:32,y:0,hp:100,maxHp:100};
  const game={time:10,player:{x:0,y:0},survivorCoins:5,charExp:{jobLevel:10},
    fxRoom:()=>false,
    damageEnemy(){this.damageCalls=(this.damageCalls??0)+1;}};
  assert.equal(q.survivorEnemyStatusImmune(enemy),immune);
  assert.equal(q.survivorEnemyElementTarget(game,enemy),!immune);
  assert.equal(q.survivorEsSupportTarget(game,enemy,"ro_sl_ske"),!immune);
  const original={Element:"Water",ElementLevel:1};
  enemy.survivorElementChange={element:"Fire",until:20};
  assert.equal(q.survivorEnemyElementOverride(game,enemy,original).Element,immune?"Water":"Fire");
  const weapon={id:"ro_gs_fling"};
  assert.equal(q.survivorFling(game,weapon,q.survivorRenewal.ro_gs_fling,enemy),true);
  assert.equal(game.damageCalls,1);
  assert.equal(!!enemy.survivorFling,!immune);
  if(immune) assert.equal(q.survivorQuagmireCast(game,{},q.survivorRenewal.ro_wz_quagmire,enemy,1),false);
}
// Verify the real mapped-monster resistance adapter and poison entry.
{
 const enemy={def:{id:"lunatic"},x:0,y:0,hp:100,maxHp:100};
 const game={time:10,charExp:{level:1},schedule(){},fxRoom:()=>false};
 const effect=q.survivorMonsterStatus(game,enemy,"poison",1,18);
 assert.ok(effect.chance>0&&effect.chance<1);
 assert.ok(effect.duration>0&&effect.duration<18);
 assert.equal(q.survivorEnvenomPoison(game,enemy,1,()=>effect.chance,{chance:1,duration:18}),false);
 assert.equal(q.survivorEnvenomPoison(game,enemy,1,()=>0,{chance:1,duration:18}),true);
 assert.equal(enemy.survivorPoisonEnd,game.time+effect.duration);
 assert.deepEqual(q.survivorMonsterStatus(game,{def:{id:"drake"}},"poison",1,18),{chance:0,duration:0});
 assert.deepEqual(q.survivorMonsterStatus(game,{def:{id:"unmapped_qa"}},"poison",.5,18),{chance:.5,duration:18});
}
// Curse changes only this monster and expires at the exact timer boundary.
{
 const enemy={def:{id:"lunatic",speed:80},x:0,y:0,hp:100};
 const game={time:5,charExp:{level:1},stats:{ext:{renewalLoadout:{statusRates:{attack:{curse:10000}}}}}};
 const record=q.survivorOriginalMonster(enemy),luck=record.Luk;
 assert.ok(luck>0);
 const effect=q.survivorMonsterStatus(game,enemy,"curse",1,10);
 assert.ok(effect.chance>0&&effect.duration<=10);
 let rolls=0;
 for(let i=0;i<2;i++)q.survivorEquipmentExtendedStatus(game,enemy,{survivorCritical:false},1,()=>{rolls++;return 0});
 assert.equal(rolls,1);
 assert.equal(enemy.survivorCurseUntil,5+effect.duration);
 for(const active of [true,false]){
   if(!active)game.time=enemy.survivorCurseUntil;
   assert.equal(q.survivorEffectiveMonsterStats(game,enemy,record).luk,active?0:luck);
   assert.equal(q.survivorMonsterStatus(game,enemy,"curse",1,10).chance,active?0:effect.chance);
   assert.equal(q.survivorMonsterMoveSpeed(enemy,game.time),active?20:80);
   assert.equal(q.survivorIncomingBaseDamage(game,enemy,100),active?75:100);
   assert.equal(record.Luk,luck);
 }
}
// Native status adapter uses the actual mapped record and leaves the shared
// descriptor intact. No source level means legacy behavior for isolated tests.
{
 const game={time:10,charExp:{level:1},auditStatusRoll:()=>0};
 for(const status of ["freeze","stun","blind"]){
   const enemy={def:{id:"lunatic"},freezeUntil:0,stunUntil:0,blindUntil:0};
   const hit={[status]:10,[status+"Chance"]:1};
   const expected=q.survivorMonsterStatus(game,enemy,status,1,10);
   const adjusted=q.survivorNativeStatusResistance(game,enemy,hit);
   assert.equal(adjusted[status],expected.duration);
   assert.equal(adjusted[status+"Chance"],expected.chance);
   assert.equal(hit[status],10);
   assert.equal(hit[status+"Chance"],1);
   q.Is.prototype.applyStatus.call(game,enemy,hit);
   assert.equal(enemy[status+"Until"],expected.chance>0?10+expected.duration:0);
 }
}
// Original 1232 is not in the released native registry. Exercise the
// generic stat path using a mapped weapon and the original HP command.
{
 const c=q.survivorPreviewCharacter("swordsman");
 c.level=99;
 const found=Object.entries(q.Ae).find(([id,item])=>item.slot==="weapon"&&q.Ao(c,item)&&q.survivorOriginalEquipment[id]?.Type==="Weapon");
 assert.ok(found,"mapped HP test weapon");
 const id=Number(found[0]),inst={uid:"audit-hp-weapon",itemId:id,cards:[],owner:c.id,refine:0};
 c.inventory=[inst];c.equipped={weapon:inst.uid};
 const row=q.survivorOriginalEquipment[id],script=row.Script;
 const original=q.survivorOriginalEquipment[1232];
 assert.ok(original.Script.includes("bonus bMaxHPrate,20;"));
 try{
  row.Script="";
  const plain=q.K5(c);
  row.Script="bonus bMaxHPrate,20;";
  const boosted=q.K5(c);
  assert.ok(plain.maxHp>0);
  assert.ok(boosted.maxHp>plain.maxHp,"equipped weapon increases actual max HP");
  assert.ok(Math.abs(boosted.maxHp/plain.maxHp-1.2)<.02,"20% HP bonus on unchanged weapon");
 }finally{row.Script=script;}
}
// Verify original card effects in the built client, not merely the catalog.
{
  const base=()=>({maxHp:1000,maxHpPct:0,def:10});
  const verit=base();
  q.survivorApplyOriginalCard(verit,4107,0);
  assert.equal(verit.maxHpPct,.08,"Verit grants 8% MaxHP");
  q.survivorApplyOriginalCard(verit,4107,0);
  assert.equal(verit.maxHpPct,.16,"Verit HP bonuses stack additively");
  for(const refine of [0,5,6,10]){
    const stats=base();
    q.survivorApplyOriginalCard(stats,4240,refine);
    assert.equal(stats.def,refine<6?12:10,"Arclouse refine boundary "+refine);
  }
}
// On-hit card triggers: actual built functions, fixed random thresholds.
{
  const undead={def:{id:"zombie"},x:16,y:0,hp:100};
  const neutral={def:{id:"poring"},x:16,y:0,hp:100};
  const boss={def:{id:"drake",boss:true},x:16,y:0,hp:100};
  const game={time:10,hp:100,player:{x:0,y:0},stats:{int:98,maxHp:1000,ext:{renewalLoadout:{cardSpecial:{ancientMummyCount:1,amonRaCount:1}}}},
    enemiesInRadius:()=>[undead,neutral,boss],addBuff(){},auditCardRoll:()=>0};
  const ancient=(...args)=>q.survivorAncientMummyOnHurt(game,undead,...args);
  assert.equal(ancient(10,false,true,false,"magic"),false);
  game.auditCardRoll=()=>.03;
  assert.equal(ancient(10,false,true,false,"weapon"),false);
  game.auditCardRoll=()=>0;
  assert.equal(ancient(10,false,true,false,"weapon"),true);
  assert.equal(undead.survivorSignumDef,30);
  assert.equal(neutral.survivorSignumDef,undefined);
  assert.equal(boss.survivorSignumDef,undefined);
  const amon=()=>q.survivorAmonRaOnHurt(game,undead,10,false,true,false,"weapon");
  game.auditCardRoll=()=>.03;
  assert.equal(amon(),false);
  game.stats.int=99;
  assert.equal(amon(),true);
  assert.deepEqual(game.survivorKyrie,{until:20,hp:300,hits:10});
  game.auditCardRoll=()=>.10;
  assert.equal(amon(),false);
}
{
  const {renewalCollectAffinityRates} = await import(new URL("build/survivor-renewal-stats.mjs", output));
  const koboldCard = q.survivorOriginalCards[4291];
  const game = {
    basicAttack: "atk_sword",
    weaponBasic: "atk_sword",
    stats: {ext: {
      renewalDerived: {complete: true},
      renewalLoadout: {affinityRates: renewalCollectAffinityRates([koboldCard])},
    }},
  };
  const damage = (id, hit) => q.survivorDamageAfterDefense(game, {def: {id}}, 100, hit);
  for (const id of ["kobold", "kobold_2", "kobold_3", "kobold_archer", "kobold_axe",
    "kobold_hammer", "kobold_mace", "kobold_leader", "kobold_runner"]) {
    if(q.survivorMonsterMapping[id]){
      // Mapped monsters now have their own DEF. Isolate the card multiplier.
      assert.ok(q.survivorMonsterCatalog[q.survivorMonsterMapping[id]].RaceGroups.Kobold,id);
      assert.equal(damage(id,{survivorAttackKind:"weapon",ignoreDefense:true}),130,id);
      assert.equal(damage(id,{survivorAttackKind:"magic",ignoreDefense:true}),100,id);
      continue;
    }
    assert.equal(damage(id, {src: "atk_sword"}), 130, id);
    assert.equal(damage(id, {survivorAttackKind: "weapon"}), 130, id);
    assert.equal(damage(id, {survivorAttackKind: "magic"}), 100, id);
    assert.equal(damage(id, {survivorAttackKind: "misc"}), 100, id);
    assert.equal(damage(id, {survivorAttackKind: "weapon", final: true}), 100, id);
  }
  assert.equal(damage("kobold_banner", {survivorAttackKind: "weapon"}), 100);
  assert.equal(damage("unmapped_monster", {src: "atk_sword"}), 100);
  game.stats.ext.renewalLoadout.affinityRates = renewalCollectAffinityRates([koboldCard, koboldCard]);
  assert.equal(damage("kobold_leader", {survivorAttackKind: "weapon",ignoreDefense:true}), 160);
}
const prefix=new URL('assets/',output);
const json=name=>JSON.parse(readFileSync(new URL(name,prefix)));
import {unpackTerrain} from "./survivor-mesh.mjs";
const manifest=json('manifest.json');
{
 const items=JSON.parse(readFileSync(new URL('./survivor-depth-gear.json',import.meta.url))).filter(t=>['radiance','sky'].includes(t.series));
 const catalog=json('capsule/catalog.json');
 const {createHash}=await import('node:crypto');
 assert.equal(items.length,79);
 const rings=JSON.parse(readFileSync(new URL('./survivor-depth-gear.json',import.meta.url))).filter(t=>t.series==='ring');
 assert.equal(rings.length,18);
 for(const t of [...items,...rings]){
  const entry=manifest.items[t.id],source=catalog[t.id];
  assert.ok(!entry.description.join('').includes('暫代圖示'),t.name);
  assert.equal(wiki.gear[t.id].image,'assets/'+entry.art);
  const fullIcon=t.series==='sky'?t.id!==550187:[550235,550228,520060].includes(t.id);
  for(const [path,kind,w,h] of [[entry.icon,'item',fullIcon?75:24,fullIcon?100:24],[entry.art,'collection',75,100]]){
   const png=readFileSync(new URL(path,prefix));
   assert.equal(png.readUInt32BE(16),w);assert.equal(png.readUInt32BE(20),h);
   assert.equal(createHash('sha256').update(png).digest('hex'),source[kind],t.name);
   if(t.slot==='頭上')assert.equal(source[kind],catalog[t.series==='sky'?401058:401339][kind]);
  }
 }
}
for(const [id,path] of Object.entries(manifest.maps)){
  const scene=json(path),folder=path.slice(0,path.lastIndexOf("/")+1);
  if(id==="prontera_plaza")assert.equal(path,"maps/prontera_plaza/map.json");
  const textures=scene.models?json(folder+scene.models).textures:[];
  const sounds=scene.ambient?json(folder+scene.ambient).files:[];
  for(const ref of [scene.atlas,scene.shadow,scene.light,scene.minimap,...textures,...sounds]){
    if(ref)assert.ok(existsSync(new URL(folder+ref,prefix)),id+" missing "+ref);
  }
}
// Exercise the packaged renderer with actual weapon registrations and animation frames.
{
 const types={};
 for(const [,id,meta] of sharedEngine.matchAll(/te\((\d+),"weapon",\d+,\{[^}]*\},(\{[^}]*\})\);/g)){
  if(meta.includes('"wtype"'))types[id]=JSON.parse(meta).wtype;
 }
 const part=(from,to)=>sharedEngine.slice(sharedEngine.indexOf(from),sharedEngine.indexOf(to,sharedEngine.indexOf(from)));
 const {TP,dV,pw}=Function("Ma","af","const A0=new Map;"+part("function TP(job,sex,id)","function aJ(")+part("const fw=[","async function nJ(")+"const "+part("iV=new Set(","const ZX=new Set(")+";return {TP,dV,pw}")({manifest},id=>types[id]);
 const checks={500120:["biolo","sword"],530074:["imperial_guard","spear"],540115:["sky_emperor","book"],630060:["dragon_knight","2hspear"],640067:["arch_mage","rod"],700121:["abyss_chaser","bow"],610089:["shadow_cross","katar"],560088:["inquisitor","1803"],700127:["windhawk","bow"],600071:["dragon_knight","2hsword"],510192:["abyss_chaser","dagger"],590107:["biolo","mace"]};
 for(const sex of ["m","f"]){
  for(const [id,[job,suffix]] of Object.entries(checks)){
   const file=TP(job,sex,+id);
   assert.ok(file?.endsWith("_"+sex+"_"+suffix+".json"),[job,id,types[id],file].join("/"));
   const weapon=json(file);
   weapon.frames=weapon.frames.map(([x,y,w,h])=>({w,h}));
   const action=pw({weapon,weaponType:types[id]});
   const body=json(manifest.characters.bodies[job][sex].json);
   assert.equal(body.actions[action].dirs.length,8);
   assert.equal(weapon.actions[action].dirs.length,8);
   for(const dir of weapon.actions[action].dirs)assert.ok(dir.some(([n])=>weapon.frames[n]?.w*weapon.frames[n]?.h>16),file);
  }
  const art=manifest.equipment;
  const supported=new Set(Object.values(art.weaponDefaults).flatMap(sets=>Object.keys(sets[sex])));
  assert.ok(Object.keys(types).length>=399);
  for(const [item,type] of Object.entries(types)){
   assert.ok(supported.has(type),item+" "+type);
   for(const job of Object.keys(manifest.characters.bodies)){
    const path=TP(job,sex,+item);
    assert.ok(path&&!((type!=="단검")&&path.endsWith("_dagger.json")),job+" "+item+" "+path);
   }
  }
  for(const id of [1250,1253,1261,1265])assert.ok(TP("shadow_cross",sex,id).endsWith("_katar.json"));
  assert.equal(TP("windhawk",sex,1710),art.weapons.sniper[sex][1710]);
  assert.ok(dV(art.weaponParents.shadow_cross,sex,510192,510192).endsWith("_dagger_dagger.json"));
  for(const [job,sets] of Object.entries(art.weaponDefaults))for(const [type,path] of Object.entries(sets[sex]??{})){
   const sheet=json(path);
   assert.ok(existsSync(new URL(path.replace(/[^/]+$/,sheet.image),prefix)),path);
   assert.ok(["attack2","attack3"].some(a=>sheet.actions[a].dirs.every(dir=>dir.some(([n])=>sheet.frames[n]?.[2]*sheet.frames[n]?.[3]>16))),job+type);
  }
 }
 console.log("WEAPON_ART",Object.keys(checks).length,"types and variants, both genders, eight directions");
}
for(const gender of ["m","f"]){
 const heads=manifest.characters.heads[gender];
 assert.ok(Object.keys(heads).length>=140);
 assert.ok(heads[1]&&heads[1001]);
 for(const head of Object.values(heads))assert.ok(head.palettes>0&&head.json.startsWith("parts/head_"));
 console.log("HAIR_CHOICES",gender,Object.keys(heads).length);
}
// Batch scope inventory: distinguish native registry, art availability, and original scripts.
{
 const groups={};
 for(const [kind,original,native,art] of [["equipment",q.survivorOriginalEquipment,q.Ae,manifest.items],["cards",q.survivorOriginalCards,q.Zt,manifest.cards]]){
  const rows=Object.entries(original).map(([id,row])=>({id:Number(id),native:!!native[id],art:!!art?.[id],commands:[...new Set(Array.from((row.Script??"").matchAll(/\bbonus[2-5]?\s+(b\w+)/g),m=>m[1]))].sort()}));
  groups[kind]={original:rows.length,native:rows.filter(row=>row.native).length,nativeWithArt:rows.filter(row=>row.native&&row.art).length,notNative:rows.filter(row=>!row.native).map(row=>row.id),nativeEffects:rows.filter(row=>row.native).map(({id,commands})=>({id,commands}))};
 }
 console.log("SURVIVOR_EQUIPMENT_SCOPE "+JSON.stringify(groups));
 assert.ok(groups.equipment.native>0&&groups.cards.native>0,"nonempty mapped equipment and card scope");
 assert.ok(groups.equipment.nativeEffects.some(row=>row.id===1131&&row.commands.includes("bAutoSpell")),"known weapon effect must appear in scope");
 assert.ok(groups.cards.nativeEffects.some(row=>row.id===4077&&row.commands.includes("bVariableCastrate")),"known card effect must appear in scope");
}

q.re.icons=new Map(Object.entries(manifest.icons));
q.survivorRegisterSourceSkills();
for(const [card,type,itemId,skill,lo,hi] of [
 [4490,"Dagger",1202,"increase_agi",1,5],[300196,"Dagger",1202,"ro_pa_pressure",2,3],
 [27213,"Musical",1908,"ro_ba_poembragi",5,7],[27219,"Whip",1957,"ro_dc_fortunekiss",5,7]
]){
 for(const refine of [14,15]){
  const c=q.survivorPreviewCharacter("knight");
  c.inventory=[{itemId,refine,cards:[card],uid:1}];c.equipped={weapon:1};
  assert.equal(q.survivorEquipmentGrantedRanks(c,type,false,()=>true)[skill],refine===15?hi:lo);
 }
}
verifyCapsuleGrants();
if(process.env.SURVIVOR_AUDIT_REGISTRY)writeFileSync(process.env.SURVIVOR_AUDIT_REGISTRY,JSON.stringify(q.survivorRenewal));
{
 const byKey=key=>q.survivorRenewal[q.survivorUpperData[key].id];
 const g={time:1,player:{x:0,y:0},bounds:{x0:-50,y0:-50,x1:400,y1:100},stats:{ext:{renewalLoadout:{weaponType:"Dagger",level:285}},atk:100,matk:100},loadout:{},weapons:[],basicAttack:"basic",survivorRenewalBuffs:new Map()};
 const e={x:160,y:0,hp:100000,def:{}},other={},h={src:"ro_shc_shadow_stab",survivorAttackKind:"weapon"};
 assert.equal(byKey("GC_CLOAKINGEXCEED").kind,"highUtility");
 for(const key of ["SHC_POTENT_VENOM","SHC_ENCHANTING_SHADOW","SHC_DANCING_KNIFE"])assert.equal(byKey(key).kind,"highSupport",key);
 for(const [key,types] of Object.entries({SHC_SHADOW_STAB:["Dagger"],SHC_DANCING_KNIFE:["Dagger"],SHC_IMPACT_CRATER:["Katar"],WM_REVERBERATION:["Musical","Whip"]}))assert.deepEqual(q.we[byKey(key).id].renewalTypes,types,key);
 const ext=g.stats.ext;
 q.survivorUpperApply(g.stats,byKey("SHC_POTENT_VENOM"),10);
 q.survivorUpperApply(g.stats,byKey("SHC_ENCHANTING_SHADOW"),5);
 assert.equal(q.capsuleResistance({},500,false,ext),500);
 ext.edpRank=5;
 assert.equal(q.capsuleResistance({},500,false,ext),400);
 assert.equal(q.capsuleResistance({enchantPierce:40},500,false,ext),250);
 assert.equal(q.capsuleResistance({},500,true,ext),500);
 q.upperShadowScar(g,e,h,1,()=>.05);
 q.upperShadowScar(g,e,h,0,()=>0);
 q.upperShadowScar(g,e,{...h,survivorAttackKind:"magic"},1,()=>0);
 assert.equal(e.shadowScar,undefined);
 for(let i=1;i<=11;i++){
  q.upperShadowScar(g,e,h,1,()=>.049);
  assert.equal(q.upperOutgoing(g,e,h,100),100+3*Math.min(i,10));
 }
 assert.equal(q.upperOutgoing(g,other,h,100),100);
 assert.equal(q.upperOutgoing(g,e,{...h,survivorAttackKind:"magic"},100),100);
 g.time=16;assert.equal(q.upperOutgoing(g,e,h,100),100);
 q.upperShadowScar(g,e,h,1,()=>0);assert.equal(e.shadowScar.layers,1);
 for(const [element,level] of [["Neutral",1],["Earth",1],["Fire",2],["Poison",1],["Undead",3]]){
  const target={Element:element,ElementLevel:level};
  const ratio=attack=>q.survivorOutgoingRate(g,attack,target,e);
  const normal=ratio("Poison"),fire=ratio("Fire");
  e.upperEffects={GC_VENOMIMPRESS:{r:5,until:g.time+1}};
  assert.equal(ratio("Poison"),normal+50);assert.equal(ratio("Fire"),fire);
  g.time++;assert.equal(ratio("Poison"),normal);
 }
 {
  let fx;
  const field={time:0,player:{x:0,y:0},towerRun:{mode:"hunt"},zoneDecal:()=>({dispose(){}}),addFx:f=>{fx=f}};
  q.nativeWarning(field,e,{kind:"line",x:96,y:0,ang:0,w:36,len:96},500,()=>assert.fail("player outside warning"));
  assert.equal(field.survivorBossWarnings.size,1);
  assert.equal(q.survivorDashLanding(field,e,224),null);
  fx.update(500);
  assert.equal(field.survivorBossWarnings.size,0);
  assert.equal(q.survivorDashLanding(field,e,224).x,128);
  console.log("AUTO_DASH_WARNING_OK",q.upperDashKeys.size);
 }
 for(const key of q.upperDashKeys){
  const s=byKey(key),w={id:s.id,rank:s.rank,reach:()=>224,mod:()=>({})};
  ext.renewalLoadout.weaponType=s.weaponTypes?.[0]??"Dagger";
  g.survivorRenewalBuffs.set("ro_ske_enchanting_sky",{until:Infinity});
  g.walk={lineClear:()=>true,walkable:()=>true};
  g.priorityEnemies=g.enemiesInRadius=()=>[e];
  g.player.x=0;
  if(key==="DK_SERVANT_W_PHANTOM"){
   const sign=byKey("DK_SERVANT_W_SIGN");
   assert.equal(sign.kind,"attack");assert.equal(q.survivorUsesSupportChannel(sign.id),false);
   assert.equal(sign.critical,true);assert.equal(sign.ratio[4],12300);
   assert.equal(q.survivorUpperAim(g,w,s),null,"no automatic dash without a mark");
   assert.equal(q.survivorUpperCast(g,w,s,{e}),false,"no damage if mark expired");
   e.upperEffects.DK_SERVANT_W_SIGN={r:5,until:g.time+10};
  }
  assert.equal(q.survivorUpperAim(g,w,s)?.e,e,key);
  g.walk.lineClear=()=>false;
  assert.equal(q.survivorUpperAim(g,w,s),null,key);
  assert.equal(q.survivorUpperCast(g,w,s,{e}),false,key);
  assert.equal(g.player.x,0);
  g.walk.lineClear=()=>true;
  assert.equal(q.survivorDashLanding(g,e,159),null);
  assert.equal(q.survivorDashLanding(g,e,224,key==="SS_SHIMIRU").x,key==="SS_SHIMIRU"?192:128);
  const x=key==="SS_SHIMIRU"?192:128;
  const safe={...e,x:0,y:64};
  if(key==="DK_SERVANT_W_PHANTOM")g.enemiesInRadius=()=>[e,safe];
  const warning={enemy:e,x,y:0,r:12};
  g.survivorBossWarnings=new Set([warning]);
  for(const mode of ["hunt","smart"]){
   g.towerRun={mode};
   g.priorityEnemies=()=>[e];
   assert.equal(q.survivorUpperAim(g,w,s),null,key+" unsafe target");
   assert.equal(q.survivorUpperCast(g,w,s,{e}),false,key+" late warning");
   assert.equal(g.player.x,0);
   g.priorityEnemies=()=>[e,safe];
   assert.equal(q.survivorUpperAim(g,w,s)?.e,safe,key+" alternate");
   assert.equal(q.survivorRenewalTargets(g,{id:"charge_attack",reach:()=>224},{}),key==="SS_SHIMIRU"?e:safe);
  }
  g.towerRun.mode="off";
  assert.equal(q.survivorUpperAim(g,w,s)?.e,e);
  delete g.towerRun;
  q.setChestUi({preferences:{mode:"hunt"}});
  warning.box={x0:x+15,x1:x+20,y0:-5,y1:5};
  assert.equal(q.survivorUpperAim(g,w,s)?.e,safe);
  warning.cancelled=true;
  assert.equal(q.survivorUpperAim(g,w,s)?.e,e);
  q.setChestUi(null);
  delete g.survivorBossWarnings;
  g.walk.walkable=()=>false;
  assert.equal(q.survivorUpperCast(g,w,s,{e}),false,key);
  if(key==="GC_CROSSIMPACT"||key==="GC_DARKILLUSION"||key==="SHC_SAVAGE_IMPACT"){
   // Shadow Crow only substitutes its own dash. A second skill still
   // needs a legal landing, even with the shadow core in the first slot.
   const crow={id:66,ids:new Set([byKey("SHC_FATAL_SHADOW_CROW").id]),p:"印響雙破影刃",mode:"customDummy"};
   const other={id:{GC_CROSSIMPACT:370,GC_DARKILLUSION:371,SHC_SAVAGE_IMPACT:61}[key],ids:new Set([s.id]),p:"殺取撲凍盲殊",mode:"customDummy"};
   for(const runes of [{...crow,second:other},{...other,second:crow}]){
    const view={...g,runes,trainingDamage:{custom:true}};
    assert.equal(q.survivorUpperCast(view,w,s,{e}),false,key+" still requires landing");
   }
  }
  if(key==="DK_SERVANT_W_PHANTOM")delete e.upperEffects.DK_SERVANT_W_SIGN;
 }
 ext.renewalLoadout.weaponType="Dagger";
 const queue=[],damage=[];
 Object.assign(g,{walk:{lineClear:()=>true,walkable:()=>true},schedule:(delay,fn)=>queue.push([delay,fn]),damageEnemy:(t,d,hit)=>damage.push(hit)});
 const cast=key=>{const s=byKey(key);return q.survivorUpperCast(g,{id:s.id,rank:s.rank,reach:()=>224,mod:()=>({})},s,{e})};
 const knife=byKey("SHC_DANCING_KNIFE").id;
 Object.assign(g,{survivorPermanentSkills:new Set([knife]),buffs:new Map(),
   addBuff(key,level,duration){this.buffs.set(key,duration)},recomputeStats(){}});
 assert.equal(cast("SHC_DANCING_KNIFE"),true);
 assert.equal(g.survivorRenewalBuffs.get(knife).until,Infinity);
 assert.equal(g.buffs.get("ro_"+knife),Infinity);
 assert.equal(cast("SHC_DANCING_KNIFE"),false);
 assert.equal(queue.length,1);
 assert.equal(queue[0][0],.3);
 queue.shift()[1]();assert.equal(damage.length,1);
 ext.renewalLoadout.weaponType="Katar";
 queue.shift()[1]();assert.equal(damage.length,1);assert.equal(queue.length,0);
 assert.equal(cast("SHC_DANCING_KNIFE"),false);
 assert.ok(!g.survivorRenewalBuffs.has(knife)&&!g.survivorPermanentSkills.has(knife)&&!g.buffs.has("ro_"+knife));
 ext.renewalLoadout.weaponType="Dagger";
 assert.equal(cast("SHC_DANCING_KNIFE"),true);
 g.player.dead=true;queue.shift()[1]();
 assert.equal(queue.length,0);assert.equal(damage.length,1);
 assert.ok(!g.survivorRenewalBuffs.has(knife)&&!g.buffs.has("ro_"+knife));
 g.player.dead=false;ext.renewalLoadout.weaponType="Katar";
 assert.equal(cast("SHC_SAVAGE_IMPACT"),true);
 assert.equal(g.player.x,128);
 while(queue.length)queue.shift()[1]();
 assert.equal(damage.length,4);
 assert.equal(cast("SHC_IMPACT_CRATER"),true);
 assert.equal(damage.length,5);
 assert.equal(g.upperStacks.weaponCounter.until,g.time+10);
 g.time+=11;
 assert.equal(cast("SHC_CROSS_SLASH"),true);
 assert.equal(g.upperStacks.weaponCounter.until,g.time+10);
 console.log("TW_SKILL_CHECK_OK",q.upperDashKeys.size);
}
// Validate the entire live registry against the pinned Renewal restrictions.
{
  const rules=JSON.parse(readFileSync(new URL("./survivor-skill-equipment.json",import.meta.url)));
  const weapons=[...q.survivorWeaponRecords.values()].filter(w=>q.Ae[w.Id]);
  const forms=Object.entries(paceRoutes).flatMap(([route,tiers])=>tiers.map(t=>({...paceCharacter(q,route,t),level:285})));
  let pairs=0, skills=0;
  for(const w of weapons){
    const def=q.Ae[w.Id];
    assert.equal(q.Vo(def),!!w.Locations.Both_Hand,"hand "+w.Id);
    assert.equal(def.wtype,q.survivorWeaponSprites[w.SubType],"type "+w.Id);
    if(q.Vo(def))for(const job of ["assassin","kagerou","shiranui"])assert.ok(!q.V5(job,def),"offhand "+w.Id);
    for(const c of forms){
      if(!q.Ao(c,def))continue;
      const equipped={...c,inventory:[{uid:"main",itemId:w.Id,cards:[]}],equipped:{}};
      q.X5(equipped,"main","weapon");
      assert.equal(equipped.equipped.weapon,"main",w.Id+" "+c.upperJob);
      if(w.Classes?.Fourth&&!w.Classes.All_Third&&!w.Classes.Upper)assert.ok(Object.values(paceRoutes).some(v=>v[1]===c.upperJob));
    }
  }
  for(const [id,skill] of Object.entries(q.survivorRenewal)){
    const rule=rules[skill.key],def=q.we[id];
    if(!rule||!def)continue;
    skills++;
    for(const w of [...weapons,null])for(const shield of [true,false]){
      const actual=q.survivorSkillGearFits(def,w&&q.Ae[w.Id].wtype,shield,w?.Id);
      assert.equal(actual,(!rule.shield||shield)&&(!rule.types||rule.types.includes(w?.SubType??"Fist")),skill.key+" "+w?.Id+" shield "+shield);
      pairs++;
    }
  }
  assert.ok(weapons.length>=564&&skills>=150);
  const c={...paceCharacter(q,"wizard","arch_mage"),level:285,inventory:[{uid:"rod",itemId:640067,cards:[]},{uid:"shield",itemId:460078,cards:[]}],equipped:{}};
  q.X5(c,"shield","shield");assert.equal(c.equipped.shield,"shield");
  q.X5(c,"rod","weapon");assert.deepEqual(c.equipped,{weapon:"rod"});
  q.X5(c,"shield","shield");assert.deepEqual(c.equipped,{shield:"shield"});
  c.equipped.weapon="rod";
  assert.equal(q.yg(c).shield,false);
  assert.ok(q.survivorCleanEquipment(c,new Set()));
  assert.deepEqual(c.equipped,{weapon:"rod"});assert.equal(c.inventory.length,2);
  assert.equal(q.Ao({...c,job:"sage"},q.Ae[640067]),false);
  assert.equal(q.Ao({...c,job:"thief",upperJob:undefined},q.Ae[1261]),false);
  assert.ok(q.Ao({...c,job:"priest",upperJob:"cardinal"},q.Ae[1801]));
  assert.ok(!q.Ao({...c,job:"taekwon",upperJob:undefined},q.Ae[1801]));
  const dual={...paceCharacter(q,"assassin","shadow_cross"),level:285,inventory:[
    {uid:"dagger",itemId:1201,cards:[]},{uid:"axe",itemId:1301,cards:[]},{uid:"katar",itemId:1261,cards:[]}],equipped:{}};
  q.X5(dual,"dagger","weapon");q.X5(dual,"axe","shield");
  assert.deepEqual(dual.equipped,{weapon:"dagger",shield:"axe"});
  assert.equal(q.yg(dual).shield,false);
  assert.equal(q.K5(dual).ext.renewalLoadout.dualWield,true);
  q.X5(dual,"katar","weapon");assert.deepEqual(dual.equipped,{weapon:"katar"});
  assert.equal(q.V5("ninja",q.Ae[1201]),false);
  assert.equal(q.V5("shiranui",q.Ae[1201]),true);
  console.log("Weapon restrictions checked",weapons.length,skills,pairs);
}


{
  for(const id of ["hiding","cloaking"]){
    assert.equal(q.we[id].kind,"utility");
    assert.equal(q.we[id].create,undefined);
    // Monster concealment always preloads smoke. Player utility adds nothing.
    assert.ok(q.survivorCombatEffectAssets(new Set()).has("fx_smoke"));
    assert.deepEqual(q.survivorCombatEffectAssets(new Set([id])),q.survivorCombatEffectAssets(new Set(["atk_bow"])));
  }
  const [basic,buff,heal,control]=["atk_bow","crazy_uproar","heal","provoke"].map(id=>({id,level:1,mod:()=>({})}));
  const scheduled=[];
  const game={time:1,hp:70,stats:{maxHp:100,ext:{renewalDerived:{equipmentAspd:160}}},
    basicAttack:basic.id,weapons:[basic,buff,heal,control],loadout:{},addBuff(){},recomputeStats(){},
    schedule(seconds,fn){scheduled.push(fn)}};
  q.survivorAttachRecovery(game);
  const healing=q.we.heal.create();
  game.stats.ext.renewalBerserk=true;
  assert.ok(game.survivorCanAttack(basic));
  for(const w of [buff,heal,control,{id:"bash",casting:true}])assert.equal(game.survivorCanAttack(w),false);
  assert.equal(healing.fire(game,{kind:"self"}),false);
  const pending=q.we.bash.create(),st={done:false};
  game.casts=[st];pending.casting={st,left:.1};
  pending.step(.2,game);
  assert.ok(st.done&&!pending.casting&&!game.casts.length);
  delete game.stats.ext.renewalBerserk;
  assert.equal(healing.aim(game),null);
  assert.equal(game.survivorCanAttack(heal),false);
  game.hp=69;
  assert.equal(healing.aim(game).kind,"self");
  buff.casting=true;
  assert.equal(game.survivorCanAttack(heal),false);
  assert.equal(game.survivorCanAttack(basic),true);
  buff.casting=false;
  control.casting=true;
  assert.equal(game.survivorCanAttack(basic),false);
  assert.equal(game.survivorCanAttack(buff),true);
  control.casting=false;
  buff.mod=()=>({cd:4}); // 1s shared delay reduced below the support floor.
  game.survivorCommitAttack(buff);
  assert.equal(game.survivorSupportReadyAt,1.3);
  assert.equal(game.survivorCanAttack(basic),true);
  game.survivorCommitAttack(basic);
  assert.equal(game.survivorCanAttack(control),false);
  assert.equal(game.survivorCanAttack(heal),false);
  game.time=1.3;
  assert.equal(game.survivorCanAttack(heal),true);
  const attackReady=game.survivorAttackReadyAt;
  game.survivorCommitAttack(heal);
  assert.equal(game.survivorAttackReadyAt,attackReady);
  game.time=2;
  q.survivorSetRenewalBuff(game,buff.id,10,()=>{});
  game.time=10.99;
  assert.equal(q.survivorBuffBlocksRefresh(game,buff.id),true);
  game.time=11;
  assert.equal(q.survivorBuffBlocksRefresh(game,buff.id),false);
  q.survivorSetRenewalBuff(game,buff.id,10,()=>{});
  scheduled[0]();
  assert.equal(q.survivorBuffBlocksRefresh(game,buff.id),true);
}

 // Exercise card grants using their actual equipment categories.
for (const [job,card,id,rank,field,category] of [
  ["swordsman",27120,"ro_pr_strecovery",1,"survivorSupportRanks","accessory"],
  ["swordsman",4569,"call_spirits",2,"survivorSupportRanks","garment"],
  ["swordsman",4568,"abracadabra",1,"survivorAttackRanks","garment"],
  ["swordsman",4424,"throw_stone",1,"survivorAttackRanks","accessory"],
  ["swordsman",4033,"ro_tf_detoxify",1,"survivorSupportRanks","accessory"],
  ["swordsman",4044,"hiding",1,"survivorSupportRanks","accessory"],
  ["swordsman",4525,"hiding",1,"survivorSupportRanks","garment"],
  ["swordsman",4103,"sight",1,"survivorSupportRanks","accessory"],
  ["swordsman",4093,"ro_al_cure",1,"survivorSupportRanks","accessory"],
  ["swordsman",4048,"envenom",3,"survivorAttackRanks","accessory"],
  ["swordsman",4525,"raid",1,"survivorAttackRanks","garment"],
  ["swordsman",4084,"magnum",3,"survivorAttackRanks","accessory"],
  ["thief",4117,"double_attack",1,"survivorPassiveRanks","weapon"],
]) {
  const c=q.survivorPreviewCharacter(job);
  q.rC(c);
  c.level=99;
  const gearCategory=category==="accessory"?"acc":category;
  const slot=q.ua.find(row=>row.gear===gearCategory)?.id;
  assert.ok(slot,"equipment slot "+category);
  let inst=c.inventory.find(item=>item.uid===c.equipped[slot]);
  if(category!=="weapon"){
    const candidates=category==="accessory"?[2607,2627,2626]:[2502,2504];
    const itemId=candidates.find(id=>q.Ae[id]?.slot===gearCategory&&q.Ae[id].cardSlots>0&&q.Ao(c,q.Ae[id]));
    assert.ok(itemId,"slotted equipment fixture "+category);
    inst={uid:"audit-grant-"+card,itemId,cards:[],owner:c.id,refine:0};
    c.inventory=[...c.inventory,inst];
    c.equipped={...c.equipped,[slot]:inst.uid};
  }
  assert.ok(inst&&q.Ae[inst.itemId]?.cardSlots>0,"grant fixture "+id);
  const original=inst.cards;
  const snapshot=JSON.stringify(c.roSkills??{});
  try {
    inst.cards=[];
    const before=q.yg(c)[field]?.[id];
    inst.cards=[card];
    assert.equal(q.yg(c)[field]?.[id],id==="hiding"?undefined:Math.max(rank,before??0),"equipped grant "+id);
    inst.cards=[];
    assert.equal(q.yg(c)[field]?.[id],before,"removed grant "+id);
    assert.equal(JSON.stringify(c.roSkills??{}),snapshot,"permanent ranks "+id);
  } finally {inst.cards=original;}
}

assert.deepEqual(q.survivorPreviewJobs.filter(j=>j.base==="archer").map(j=>j.id),["hunter","bard","dancer"]);
for(const gender of ["m","f"]){
  for(const [id,skill,excluded] of [["bard","ro_ba_musicallesson","ro_dc_dancinglesson"],["dancer","ro_dc_dancinglesson","ro_ba_musicallesson"]]){
    const source={...q.OI("archer",true),job:"archer",look:{gender},jobLevel:50};
    const fresh=switchJob(source,id);
    assert.equal(!!fresh,(id==="bard")===(gender==="m"));
    const c=fresh??switchJob({...source,jobProgress:{[id]:{level:12,skills:{}}}},id);
    if(!fresh)assert.equal(c.jobLevel,12);
    assert.equal(q._e(c.job).id,id);
    assert.deepEqual(q.ao(c.job),["archer",id]);
    assert.notEqual(q.La(q._e(id),gender),q.La(q._e("swordsman"),gender));
    assert.notEqual(q.La(q._e(id),gender),q.La(q._e(id==="bard"?"dancer":"bard"),gender));
    assert.ok(q.survivorJobPool(id,gender).includes(skill));
    assert.ok(!q.survivorJobPool(id,gender).includes(excluded));
  }
}
for (const job of firstJobs) {
  const character = q.OI(job, true);
  q.rC(character);
  const loadout = q.survivorRenewalLoadout(character);
  assert.equal(loadout.complete, true, job);
  assert.ok(loadout.equipmentIds.includes(2301), job);
  assert.equal(loadout.bonuses.def, job === "swordsman" ? 30 : 10, job);
}
for(const [id,type] of [["ro_gs_gatlingfever","개틀링건"],["ground_drift","그레네이드건"]]){
  const preview=q.survivorPreviewCharacter("gunslinger");
  assert.equal(q.survivorEquipPreviewWeapons(preview,[id]),true,id);
  assert.equal(q.yg(preview).weapon.wtype,type,id);
}
const preview=q.survivorPreviewCharacter("gunslinger");
assert.equal(q.survivorEquipPreviewWeapons(preview,["ro_gs_gatlingfever","ground_drift"]),false);
const shieldPreview=q.survivorPreviewCharacter("crusader");
assert.equal(q.survivorEquipPreviewWeapons(shieldPreview,["shield_boomerang"]),true);
assert.equal(q.yg(shieldPreview).shield,true);
{
  const shield=shieldPreview.inventory.find(item=>item.uid===shieldPreview.equipped.shield);
  assert.ok(shield,"Arclouse test requires an equipped shield");
  const originalCards=shield.cards, originalRefine=shield.refine;
  try {
    for(const refine of [0,5,6,10]){
      shield.refine=refine;
      shield.cards=[];
      const plain=q.survivorRenewalLoadout(shieldPreview).bonuses;
      shield.cards=[4240];
      const socketed=q.survivorRenewalLoadout(shieldPreview).bonuses;
      assert.equal(socketed.def-plain.def,refine<6?2:0,"Arclouse equipped DEF "+refine);
      assert.equal(socketed.mdef-plain.mdef,refine<6?3:0,"Arclouse equipped MDEF "+refine);
    }
  } finally {
    shield.cards=originalCards;
    shield.refine=originalRefine;
  }
}

// King Dramoh's base STR applies to every job; refine STR only to swordman family.
{
  for(const job of ["swordsman","knight","crusader","mage"]){
    const c=q.survivorPreviewCharacter(job);
    const shoe=Object.entries(q.Ae).find(([,item])=>item.slot==="shoes"&&q.Ao(c,item));
    assert.ok(shoe,"King Dramoh shoe fixture "+job);
    const inst={uid:"audit-dramoh",itemId:Number(shoe[0]),cards:[],owner:c.id,refine:0};
    c.inventory=[...c.inventory,inst];
    c.equipped={...c.equipped,shoes:inst.uid};
    for(const refine of [0,2,3,8,9,10]){
      inst.refine=refine;inst.cards=[];
      const plain=q.K5(c).str;
      inst.cards=[4524];
      assert.equal(q.K5(c).str-plain,2+(job==="mage"?0:Math.floor(refine/3)),job+" King Dramoh "+refine);
    }
  }
}
// Compare the same garment, stats and refinement with and without each card.
{
  const c=q.survivorPreviewCharacter("swordsman");
  c.level=99;
  const garment=Object.entries(q.Ae).find(([id,item])=>[2502,2504].includes(Number(id))&&q.Ao(c,item));
  assert.ok(garment,"conditional garment card fixture");
  const inst={uid:"audit-garment",itemId:Number(garment[0]),cards:[],owner:c.id,refine:0};
  c.inventory=[...c.inventory,inst];
  c.equipped={...c.equipped,garment:inst.uid};
  for(const refine of [0,8,9,10]){
    inst.refine=refine;inst.cards=[];
    const plain=q.survivorRenewalLoadout(c).bonuses;
    inst.cards=[4159];
    const socketed=q.survivorRenewalLoadout(c).bonuses;
    assert.equal(socketed.flee-plain.flee,refine>=9?20:0,"Nine Tail refine "+refine);
  }
  inst.refine=0;
  for(const values of [[79,79,79],[80,79,79],[79,80,79],[79,79,80],[80,80,80]]){
    const [str,vit,luk]=values;
    c.stats={str,vit,luk,agi:1,int:1,dex:1};
    inst.cards=[];
    const plain=q.K5(c);
    inst.cards=[4303];
    const socketed=q.K5(c);
    assert.equal(socketed.ext.renewalConditional.baseAtk-plain.ext.renewalConditional.baseAtk,str>=80?20:0,"Giant Whisper ATK "+values);
    const enemy={def:{id:"poring"},x:0,y:0};
    const accuracy={critical:false,profile:{multiplier:1}};
    const damage=stats=>{
      stats.ext.renewalMaximize=true;
      return q.survivorTaiwanBasicDamage({stats,time:0},enemy,{},accuracy);
    };
    const plainDamage=damage(plain),socketedDamage=damage(socketed);
    assert.ok(Number.isFinite(plainDamage)&&Number.isFinite(socketedDamage),"Giant Whisper Taiwan damage lane");
    assert.equal(socketedDamage-plainDamage,str>=80?20:0,"Giant Whisper actual basic damage "+values);

    assert.equal(socketed.ext.renewalDerived.criticalTenths-plain.ext.renewalDerived.criticalTenths,luk>=80?30:0,"Giant Whisper CRI "+values);
    assert.equal(socketed.ext.renewalDerived.flee-plain.ext.renewalDerived.flee,10,"Giant Whisper FLEE "+values);
    if(vit>=80)assert.ok(socketed.maxHp>plain.maxHp,"Giant Whisper HP "+values);
    else assert.equal(socketed.maxHp,plain.maxHp,"Giant Whisper HP "+values);
  }
  // Use an equipped card to verify the loadout passes script rates to damage.
  const card=q.survivorOriginalCards[4303],script=card.Script;
  const enemy={def:{id:"poring"},x:0,y:0};
  const skill={survivorAttackKind:"weapon"};
  try{
    card.Script="bonus2 bIgnoreDefRaceRate,RC_Plant,60; bonus2 bIgnoreDefClassRate,Class_Normal,50;";
    const game={stats:q.K5(c),time:0};
    assert.equal(q.survivorDamageAfterDefense(game,enemy,400,skill),399);
    inst.cards=[];
    game.stats=q.K5(c);
    assert.ok(q.survivorDamageAfterDefense(game,enemy,400,skill)<399);
  }finally{
    card.Script=script;
  }
}

// Expanded jobs: verify released hooks in the built client without a converter.
{
 const game={basicAttack:"weapon",weaponBasic:"weapon",stats:{ext:{upper:{earthCharm:1}}}};
 assert.equal(q.survivorBasicElementOverride(game,{src:"weapon",element:"neutral"}).element,"earth");
 const target={def:{id:"poring"},hp:100,maxHp:100};let info;
 const manual={time:0,state:"playing",stats:{ext:{}},loadout:{survivorEstimation:true},priorityEnemies:()=>[target],survivorShowMonsterInfo:v=>info=v};
 assert.ok(q.survivorManualEstimation(manual));assert.equal(info.hp,100);
 manual.loadout.survivorEstimation=false;assert.equal(q.survivorManualEstimation(manual),false);
 const hit={survivorCritical:false,survivorRightLanded:true};
 const ctx={complete:true,capsuleProcs:{electricEel:7},equipmentSkills:{autocasts:[{skill:"WM_VOICEOFSIREN",level:1,rate:20}]}};
 const queue=[],g={time:0,player:{x:0,y:0},stats:{ext:{renewalLoadout:ctx}},schedule:(d,f)=>queue.push(f)};
 q.survivorEquipmentAutocast(g,target,hit,10,()=>.05);assert.equal(queue.length,0);
 q.survivorEquipmentAutocast(g,target,hit,10,()=>.02);assert.equal(queue.length,1);
 q.survivorEquipmentAutocast(g,target,hit,10,()=>.019);assert.equal(queue.length,3);
 q.survivorEquipmentAutocast(g,target,{...hit,survivorEquipmentProc:true},10,()=>0);assert.equal(queue.length,3);
 const dealt=[];
 Object.assign(ctx,{level:200,weaponType:"Whip"});
 Object.assign(g,{survivorConverterElement:"wind",loadout:{},priorityEnemies:()=>[target],enemiesInRadius:()=>[target],
   damageEnemy:(e,n,h)=>dealt.push([n,h.src,h.survivorEquipmentProc])});
 Object.assign(g.stats,{atk:100,atkRanged:110});
 queue.shift()();
 assert.deepEqual(dealt,[[2640,"ro_cg_arrowvulcan",true]]);
 assert.equal(q.survivorRenewal.ro_ss_shimiru.range,11);
 assert.ok(!q.survivorRenewal.ro_ss_shimiru.ranged);
 assert.equal(q.survivorRenewal.ro_ss_shimiru.area,0);
 console.log("EXPANDED_MANUAL_AND_PROCS_OK");
}
// Equipment autocasts schedule only supported, eligible skills and never recurse.
{
  const ctx={complete:true,attackElement:"Neutral",equipmentSkills:{autocasts:[
    {skill:"MG_COLDBOLT",level:1,rate:1000},
    {skill:"MG_FIREBOLT",level:1,rate:1000},
    {skill:"SM_BASH",level:1,rate:1000},
    {skill:"MG_COLDBOLT",level:999,rate:1000},
    {skill:"unsupported",level:1,rate:1000},
    {skill:"MG_FIREBOLT",level:1,rate:0}
  ]}};
  const calls=[];
  const game={player:{dead:false},stats:{ext:{renewalLoadout:ctx}},schedule:(delay,fn)=>calls.push([delay,fn])};
  const enemy={hp:100};
  const hit={survivorCritical:false,survivorRightLanded:true};
  q.survivorEquipmentAutocast(game,enemy,hit,100);
  assert.equal(calls.length,3,"three supported autocasts");
  assert.ok(calls.every(([delay,fn])=>delay===.01&&typeof fn==="function"));
  for(const flags of [{final:true},{part:true},{survivorEquipmentProc:true},{survivorRightLanded:false},{survivorCritical:undefined}]){
    q.survivorEquipmentAutocast(game,enemy,{...hit,...flags},100);
  }
  q.survivorEquipmentAutocast(game,{hp:0},hit,100);
  q.survivorEquipmentAutocast(game,enemy,hit,0);
  ctx.complete=false;
  q.survivorEquipmentAutocast(game,enemy,hit,100);
  assert.equal(calls.length,3,"ineligible hits do not queue autocasts");
  // A target dying before the scheduled callback must cancel the cast.
  enemy.hp=0;
  for(const [,fn] of calls)fn();
}

// Positive and negative proc boundaries in the actual generated client.
{
  const autogame={time:1,player:{dead:false,x:0,y:0},stats:{ext:{renewalLoadout:{complete:true,equipmentSkills:{
    autocasts:["AS_SONICBLOW","PR_IMPOSITIO","PR_LEXAETERNA","RG_STRIPWEAPON"].map(skill=>({skill,level:1,rate:1000}))
  }}}},queue:[],schedule(delay,fn){this.queue.push(fn)}};
  const target={hp:100,x:32,y:0,def:{id:"poring"}};
  q.survivorEquipmentAutocast(autogame,target,{survivorCritical:false,survivorRightLanded:true},100);
  assert.equal(autogame.queue.length,2);
  assert.ok(target.survivorLexUntil>1);
  assert.equal(target.weak,undefined,"disabled strip cannot proc from equipment");
  const ctx={job:"swordsman",cardSpecial:{greatestGeneral:true,srophoCount:1}};
  const game={time:10,weaponBasic:"audit_basic",player:{dead:false},stats:{ext:{renewalLoadout:ctx}}};
  const hit={src:"audit_basic",survivorCritical:false,survivorRightLanded:true};
  for(const job of ["swordsman","acolyte","priest","monk"]){
    ctx.job=job;
    game.survivorCardSpiritSpheres=[];
    const chance=job==="swordsman"?.002:.020;
    assert.equal(q.survivorGreatestGeneralProc(game,hit,100,()=>chance),false,job);
    assert.equal(q.survivorGreatestGeneralProc(game,hit,100,()=>chance/2),true,job);
    assert.deepEqual(Array.from(game.survivorCardSpiritSpheres),[610],job);
  }
  for(let i=0;i<6;i++){
    game.time=11+i;
    assert.equal(q.survivorGreatestGeneralProc(game,hit,100,()=>0),true);
  }
  assert.deepEqual(Array.from(game.survivorCardSpiritSpheres),[612,613,614,615,616]);
  for(const flags of [{final:true},{part:true},{survivorEquipmentProc:true},{survivorRightLanded:false}]){
    assert.equal(q.survivorGreatestGeneralProc(game,{...hit,...flags},100,()=>0),false);
  }
  game.time=10;
  const enemy={def:{id:"lunatic"},hp:100};
  const short={survivorShortWeapon:true};
  assert.equal(q.survivorSrophoProc(game,enemy,short,100,()=>.05),false);
  assert.equal(q.survivorSrophoProc(game,enemy,short,100,()=>.049),true);
  assert.ok(enemy.survivorCrystalUntil>10&&enemy.survivorCrystalUntil<=13);
  assert.equal(q.survivorSrophoProc(game,enemy,short,100,()=>0),false,"no refresh while crystallized");
  assert.equal(q.survivorSrophoProc(game,{def:{id:"drake"},hp:100},short,100,()=>0),false);
  assert.equal(q.survivorSrophoProc(game,{def:{id:"lunatic"},hp:100},{},100,()=>0),false);
  ctx.cardSpecial.srophoCount=2;
  assert.equal(q.survivorSrophoProc(game,{def:{id:"lunatic"},hp:100},short,100,()=>.099),true);
}
 
// Run against the published damage functions, not a copy of the formulas.
{
 const traits=q.traitBonuses(null,{POW:35,SPL:29,CON:19,STA:7,WIS:8,CRT:32});
 assert.deepEqual({...traits},{atk:175,matk:145,accuracy:38,patk:14,smatk:12,res:17,mres:18,hplus:32,crate:10});
 for(const lv of [4,5])q.survivorTraitRefine(traits,{Type:"Weapon",WeaponLevel:lv},10);
 for(const lv of [1,2])q.survivorTraitRefine(traits,{Type:"Armor",ArmorLevel:lv},9);
 assert.deepEqual([traits.patk,traits.smatk,traits.res,traits.mres],[34,32,35,36]);
 const ctx={weaponType:"Dagger",traits,damageRates:{}},ext={renewalLoadout:ctx,upper:{},renewalDerived:{},renewalConditional:{baseAtk:0}};
 const g={stats:{critChance:.8,critMult:3.4,ext},time:1,buffValue:()=>0,skillLevel:()=>1,damageMultiplier:()=>1,petrifiedMult:()=>1};
 const e={def:{id:"poring"}},m={Race:"Brute",Luk:100};
 const rate=(key,mode="skill")=>{
   const src=Object.keys(q.survivorRenewal).find(id=>q.survivorRenewal[id].key===key);
   if(mode==="skill")assert.ok(src,key);
   return q.survivorCriticalChance(g,e,{src:src??"atk_dagger",survivorCritRank:5},m,mode);
 };

 const geneticAttacks=["GN_CRAZYWEED","GN_HELLS_PLANT","CR_ACIDDEMONSTRATION","GN_CART_TORNADO","GN_CARTCANNON","GN_SPORE_EXPLOSION","BO_EXPLOSIVE_POWDER","BO_DUST_EXPLOSION","BO_MYSTERY_POWDER","BO_MAYHEMIC_THORNS",...["FIRE","GROUND","WIND","WATER"].map(el=>"BO_ACIDIFIED_ZONE_"+el)];
 for(const key of geneticAttacks){
   const crit=key==="BO_MAYHEMIC_THORNS",id="ro_"+key.toLowerCase();
   assert.equal(rate(key),crit?.6:0,key);
   const row=wiki.skills[id];
   assert.equal(row.descriptions.length,row.max);
   for(const [index,desc] of row.descriptions.entries()){
    assert.equal(q.survivorTreeEffect(id,index+1),desc,key);
    assert.ok(desc.includes(crit?"可暴擊，額外暴傷加成減半":"不可暴擊"),key);
    assert.ok(!desc.includes("暴擊率減半"),key);
   }
 }
 console.log("GENETIC_CRIT_OK",geneticAttacks.length);
 assert.equal(rate("","basic"),.6);
 assert.equal(rate("","rune"),.6);
 for(const [str,level,result] of [[56,99,1881],[57,100,2000],[114,200,6000]]){
   const amounts=[];
   q.survivorStormBlast({...g,stats:{...g.stats,atk:100,str},charExp:{level},player:{x:0,y:0},
     enemiesInRadius:()=>[e],damageEnemy:(_,n)=>amounts.push(Math.round(n))});
   assert.deepEqual(amounts,[result]);
 }
 for(const key of ["GC_CROSSIMPACT","ASC_BREAKER","SHC_CROSS_SLASH","SHC_FATAL_SHADOW_CROW","SHC_ETERNAL_SLASH","SHC_SAVAGE_IMPACT"])assert.equal(rate(key),.2,key);
 assert.equal(rate("SN_SHARPSHOOTING"),1);
 g.stats.critChance=.1;
 assert.equal(rate("SN_SHARPSHOOTING"),.4);
 assert.equal(rate("GC_CROSSIMPACT"),0);
 assert.equal(rate("LG_PINPOINTATTACK"),1);
 assert.equal(rate("KN_AUTOCOUNTER"),1);
 g.stats.critChance=.8;
 assert.equal(rate("DK_SERVANTWEAPON"),.6);
 assert.equal(rate("IG_GRAND_JUDGEMENT"),.6);
 assert.equal(rate("LG_CANNONSPEAR"),.6);
 g.upperStacks={IG_GRAND_JUDGEMENT:{count:1,until:2}};
 assert.equal(rate("LG_CANNONSPEAR"),.2);
 g.upperStacks.IG_GRAND_JUDGEMENT.until=1;
 assert.equal(rate("LG_CANNONSPEAR"),.6);
 assert.equal(rate("NJ_KIRIKAGE"),.5);
 assert.equal(rate("ABC_ABYSS_DAGGER"),0);
 assert.equal(rate("SC_FATALMENACE"),0);
 assert.equal(rate("SHC_IMPACT_CRATER"),0);
 ctx.weaponType="Katar";assert.equal(rate("SHC_IMPACT_CRATER"),.6);
 ctx.weaponType="Dagger";
 e.survivorSleepUntil=2;assert.equal(rate("GC_CROSSIMPACT"),.4);
 e.survivorSleepUntil=0;e.survivorCurseUntil=2;assert.equal(rate("GC_CROSSIMPACT"),.4);
 e.survivorCurseUntil=0;
 assert.equal(rate("WH_GALESTORM"),0);
 ext.upper.gale=1;assert.equal(rate("WH_GALESTORM"),.6);
 delete ext.upper.gale;
 g.upperStacks={sunPhase:{count:2,until:2}};
 assert.equal(rate("SKE_NOON_BLAST"),.6);assert.equal(rate("SKE_SUNSET_BLAST"),0);
 g.upperStacks.sunPhase.count=3;
 assert.equal(rate("SKE_NOON_BLAST"),0);assert.equal(rate("SKE_SUNSET_BLAST"),.6);
 ext.upper.sky=1;assert.equal(rate("SKE_NOON_BLAST"),.6);
 ext.upper={sense:1};q.survivorUpperDerived(g.stats,ctx);
 assert.equal(rate("GC_CROSSIMPACT"),.27);
 const settle=(kind,critical,final=false)=>q.survivorTargetDamage(g,e,{hit:{src:"ro_gc_crossimpact",survivorAttackKind:kind,survivorIgnoreElement:true,coffeeExtra:true,final},raw:1000,critical}).damage;
 assert.equal(settle("weapon",false),1340);
 assert.equal(settle("magic",false),1320);
 assert.equal(settle("weapon",true),4020);
 assert.equal(settle("weapon",true,true),1000);
 g.stats.ext.runHitDamage=20;
 ctx.damageRates.hitDamage=27;
 assert.equal(settle("weapon",false),1969);
 assert.equal(settle("weapon",true),4020);
 assert.equal(settle("magic",false),1320);
 assert.equal(settle("weapon",false,true),1000);
 delete g.stats.ext.runHitDamage;
 ctx.damageRates.hitDamage=47;
 assert.equal(settle("weapon",false),1969);
 assert.equal(settle("weapon",true),4020);
 assert.equal(settle("magic",false),1320);
 assert.equal(settle("weapon",false,true),1000);
 for(const src of ["ro_rk_dragonbreath","ro_dk_dragonic_breath"]){
   const hit={src,survivorAttackKind:"weapon",survivorIgnoreElement:true,coffeeExtra:true};
   assert.equal(q.survivorTargetDamage(g,e,{hit,raw:1000,critical:false}).damage,1340,src);
 }
 delete ctx.damageRates.hitDamage;
 // Verify every rank rendered in the Wiki and character tree, including
 // weapon restrictions, proc-only effects and non-critical multi-hit attacks.
 let ranks=0;
 for(const [id,row] of Object.entries(wiki.skills)){
   for(const [index,text] of row.descriptions.entries()){
     assert.ok(text.includes("暴擊"),id+" missing critical description");
     assert.equal(text,q.survivorRenewalDescription(id,index+1),id+" Wiki mismatch");
     if(["ABC_ABYSS_DAGGER","SC_FATALMENACE","ABC_DEFT_STAB"].includes(row.key))assert.match(text,/不可暴擊/);
     if(["GC_CROSSIMPACT","ASC_BREAKER","SHC_CROSS_SLASH","SHC_ETERNAL_SLASH","SHC_IMPACT_CRATER","SHC_FATAL_SHADOW_CROW","SHC_SAVAGE_IMPACT"].includes(row.key))
       assert.match(text,/可暴擊，暴擊率減半，額外暴傷加成減半/);
     if(row.key==="IG_GRAND_JUDGEMENT"){
       assert.equal(row.max,10);
       assert.match(text,/可暴擊，額外暴傷加成減半/);
       assert.doesNotMatch(text,/不可暴擊|暴擊率減半/);
     }
     if(row.key==="WH_GALESTORM")assert.match(text,/憤怒暴風期間可暴擊/);
     if(row.key==="SHC_IMPACT_CRATER")assert.match(text,/拳刃時可暴擊/);
     if(row.key==="NJ_KIRIKAGE")assert.ok(text.includes("固定暴擊率 "+(25+5*(index+1))+"%"));
     ranks++;
   }
 }
 console.log("RENEWAL_CRIT_TRAITS_OK",Object.keys(wiki.skills).length,ranks);
}
// Full generated defense settlement for scoped ordinary weapons and fallback inputs.
{
  const character=q.survivorPreviewCharacter("swordsman");
  const stats=q.K5(character),ctx=stats.ext.renewalLoadout;
  const game={stats,time:0};
  const enemy={def:{id:"poring"}};
  const hit={src:"bash",survivorAttackKind:"weapon",survivorWeaponRange:"melee"};
  const damage=(flags={},target=enemy)=>q.survivorDamageAfterDefense(game,target,400,{...hit,...flags});
  ctx.damageRates={meleeDamage:25,rangedDamage:50};
  assert.equal(damage(),496);
  const dragon={src:"ro_dk_dragonic_breath",survivorWeaponRange:"ranged"};
  const defender=q.survivorEffectiveMonsterStats(game,enemy,q.survivorMonsterCatalog[q.survivorMonsterMapping.poring]);
  {
    const mob=q.survivorMonsterCatalog[q.survivorMonsterMapping.poring];
    const testTarget={def:{id:"poring"},x:0,y:0,addMark(){throw Error("legacy damage mark")}};
    const castGame={...game,player:{x:0,y:0},fxRoom:()=>false,enemies:[testTarget]};
    assert.ok(q.survivorRenewalSupport(castGame,{id:"provoke",rank:10},q.survivorRenewal.provoke,{e:testTarget}));
    const effect=testTarget.survivorProvoke;
    console.log("PROVOKE_CAST",effect);
    assert.equal(effect.defensePct,55);
    assert.equal(effect.attack,.32);
    const probe={...mob,Defense:101,Level:50,Vit:52};
    const read=()=>q.survivorEffectiveMonsterStats(game,enemy,probe);
    const before=read(),normal=damage(),magic=damage({survivorAttackKind:"magic"});
    const checkZero=(race="Formless",kind="weapon")=>{
      const g={...game,damageMultiplier:()=>1,petrifiedMult:()=>1,player:{x:0,y:0}};
      const zero={def:{id:"poring"},coffeeDummy:true,survivorProvoke:enemy.survivorProvoke,
        survivorDummyRecord:{...mob,Id:0,Level:1,Vit:0,Agi:0,Int:0,Luk:0,Defense:0,MagicDefense:0,
          Race:race,Size:"Medium",Res:0,Mres:0}};
      return q.survivorTargetDamage(g,zero,{raw:1000,critical:false,
        hit:{...hit,survivorAttackKind:kind,coffeeExtra:true,survivorIgnoreElement:true}}).damage;
    };
    const savedAffinity=ctx.affinityRates;
    for(const kind of ["weapon","magic"]){
      const group=kind==="weapon"?"damageRace":"magicDamageRace";
      for(const race of ["Formless","Undead","Brute","Plant","Insect","Fish","Demon","DemiHuman","Angel","Dragon"]){
        const other=race==="Dragon"?"Angel":"Dragon";
        const neutral=checkZero(race,kind),control=checkZero(other,kind);
        ctx.affinityRates={...savedAffinity,[group]:{[race.toLowerCase()]:20}};
        assert.ok(checkZero(race,kind)>neutral,kind+" "+race+" bonus did not apply");
        assert.equal(checkZero(other,kind),control,kind+" bonus leaked from "+race);
        ctx.affinityRates=savedAffinity;
      }
    }
    console.log("DUMMY_RACE_OK 10 physical + 10 magic");
    const base=checkZero();
    assert.ok(base>0);
    enemy.survivorProvoke=effect;
    assert.equal(checkZero(),base,"Provoke must not multiply zero-DEF dummy damage");
    const reduced=read();
    assert.equal(reduced.hardDef,46);
    assert.equal(reduced.softDef,23);
    assert.equal(reduced.hardMdef,before.hardMdef);
    assert.equal(reduced.softMdef,before.softMdef);
    assert.equal(damage({survivorAttackKind:"magic"}),magic);
    assert.ok(damage()>normal);
    assert.equal(damage({ignoreDefense:true}),500);
    game.time=effect.until;
    assert.equal(damage(),normal);
    assert.equal(read().hardDef,before.hardDef);
    game.time=0;
    delete enemy.survivorProvoke;
    const plant={...enemy,x:0,y:0};
    const bed={x:0,y:0,radius:128,r:5,until:10};
    game.doramFields={SU_NYANGGRASS:bed};
    const plantDef=()=>q.survivorEffectiveMonsterStats(game,plant,probe).hardDef;
    assert.equal(plantDef(),Math.floor(before.hardDef/2));
    plant.x=129;assert.equal(plantDef(),before.hardDef);
    plant.x=128;assert.equal(plantDef(),Math.floor(before.hardDef/2));
    game.time=10;assert.equal(plantDef(),before.hardDef);game.time=0;
    assert.equal(q.doramRootAllowed({def:{boss:true}}),false);
    delete game.doramFields;
    console.log("PROVOKE_DEF_OK",{base,normal,hard:reduced.hardDef,soft:reduced.softDef});
  }
  assert.equal(damage(dragon),600-defender.hardDef-defender.softDef);
  ctx.sealedThanatos=true;
  assert.equal(damage(dragon),600);
  delete ctx.sealedThanatos;
  assert.equal(damage({survivorWeaponRange:"ranged"}),596);
  const savedUpper=stats.ext.upper;
  const basic=src=>q.survivorTaiwanBasicDamage(game,enemy,{src},{critical:false,profile:{multiplier:1}});
  stats.ext.renewalMaximize=true;
  const normalBow=basic("atk_bow"),normalSword=basic("atk_sword");
  assert.ok(normalBow>0&&normalSword>0);
  for(const [i,rate] of [150,200,250,300,350].entries()){
    stats.ext.upper={};
    const skill=q.survivorUpperData.RA_UNLIMIT;
    q.survivorUpperApply(stats,skill,i+1);
    assert.ok(q.survivorUpperDescription(skill,i+1).includes("+"+rate+"%"));
    const shoot=()=>damage({survivorWeaponRange:"ranged",ignoreDefense:true});
    assert.equal(shoot(),600+4*rate);
    assert.equal(damage(),496);
    assert.equal(damage({survivorAttackKind:"magic",survivorWeaponRange:"ranged",ignoreDefense:true}),400);
    assert.equal(q.upperOutgoing(game,enemy,{...hit,survivorWeaponRange:"ranged"},shoot()),shoot());
    q.survivorUpperApply(stats,q.survivorUpperData.WH_CALAMITYGALE,1);
    assert.equal(shoot(),2000);
    assert.ok(basic("atk_bow")>normalBow*3);
    assert.equal(basic("atk_sword"),normalSword);
    delete stats.ext.upper.ranged;
    assert.equal(shoot(),2000);
  }
  for(const Race of ["Formless","Brute","Fish","Plant"]){
    const target={def:{id:"poring"},coffeeDummy:true,survivorDummyRecord:{...q.survivorMonsterCatalog[q.survivorMonsterMapping.poring],Race}};
    const bonus=src=>q.upperOutgoing(game,target,{...hit,src,survivorWeaponRange:"ranged"},1000);
    const values=["ro_wh_galestorm","ro_wh_crescive_bolt","ro_wh_fragment_bolt"].map(bonus);
    assert.deepEqual(values,["Brute","Fish"].includes(Race)?[1500,1800,1000]:[1000,1200,1000]);
    console.log("GALE_RACE_OK",Race,values);
  }
  stats.ext.upper=savedUpper;
  delete stats.ext.renewalMaximize;
  console.log("UNLIMIT_GALE_OK");
  ctx.defensePenetration={defClass:{normal:100}};
  assert.equal(damage(),499,"100% penetration retains soft DEF");
  assert.equal(damage({ignoreDefense:true}),500);
  for(const [src,kind] of [["asura_strike","weapon"],["ro_gs_piercingshot","weapon"],["grand_cross","magic"]]){
    const masked={src,survivorAttackKind:kind,ignoreDefense:true,survivorWeaponRange:undefined};
    assert.equal(damage(masked),400,src+" is settled without a second DEF deduction");
  }
  assert.equal(damage({final:true}),400);
  assert.equal(damage({}, {def:{id:"unknown-audit-monster"}}),400);
  ctx.affinityRates={damageElement:{fire:100}};
  assert.equal(damage(),499);
  enemy.survivorElementChange={element:"Fire",until:10};
  assert.equal(damage(),999,"target element bonus uses the current element");
  const split={survivorWeaponFrontShare:.25,survivorWeaponFrontRate:1,survivorWeaponRearRate:1};
  assert.equal(damage(split),874,"target affinity only applies to rear ATK");
  assert.equal(damage({...split,survivorWeaponRearRate:0}),124,"immune rear leaves neutral front");
  assert.equal(damage({...split,survivorWeaponFrontRate:0}),749,"immune front leaves weapon rear");
  assert.equal(damage({...split,survivorWeaponFrontRate:0,survivorWeaponRearRate:0}),0);
  assert.equal(damage({...split,survivorWeaponRearRate:0,final:true}),400,"fixed damage bypasses split");
  ctx.affinityRates={};
  const scaled={...split,survivorWeaponBaseAtk:200};
  ctx.mainWeapon={itemId:1101,quality:0,refine:0};
  stats.str=200;
  stats.ext.renewalIgnoreSize=true;
  stats.ext.renewalMaximize=true;
  assert.equal(damage(scaled),564,"max roll replaces the equipped 25 ATK with 51 before range and DEF");
  assert.equal(damage({...scaled,survivorWeaponRearRate:0}),124,"weapon roll cannot leak through immune rear");
  ctx.mainWeapon=null;
  ctx.weaponType="Knuckle";
  stats.ext.renewalIronHand=5;
  assert.equal(damage(scaled),536,"15 mastery ATK scales with the skill before range and DEF");
  assert.equal(damage({...scaled,survivorWeaponFrontRate:0,survivorWeaponRearRate:0}),36,"mastery has its own non-elemental contribution");
  assert.equal(damage(),514,"legacy fallback adds mastery only once after defense");
  delete stats.ext.renewalIronHand;
  ctx.damageRates={atkRate:11};
  ctx.affinityRates={damageRace:{plant:3},damageSize:{medium:30},damageClass:{normal:14}};
  const staged={...hit,survivorWeaponBaseAtk:938,survivorWeaponFrontShare:0,
    survivorWeaponFrontRate:1,survivorWeaponRearRate:1};
  assert.equal(q.survivorDamageAfterDefense(game,enemy,1876,staged),3065,"rear card stages round to 1430 and ATK% contributes 103 before skill scaling");
  assert.equal(q.survivorDamageAfterDefense(game,enemy,1876,{...staged,survivorWeaponRearRate:.75}),2299,"rear element reduction rounds up before skill scaling");
  // Rune 22540 adds 30 points to size and range, not a separate 1.3x multiplier.
  for(const [range,field] of [["melee","meleeDamage"],["ranged","rangedDamage"]]){
    const g={...game,damageMultiplier:()=>1,petrifiedMult:()=>1,player:{x:0,y:0}};
    const strike=()=>q.survivorTargetDamage(g,enemy,{raw:1876,critical:false,
      hit:{...staged,coffeeExtra:true,survivorIgnoreElement:true,survivorWeaponRange:range}}).damage;
    ctx.damageRates={[field]:209};
    ctx.affinityRates={damageSize:{all:45}};
    stats.ext.runePower=30;
    const runed=strike();
    delete stats.ext.runePower;
    ctx.damageRates={[field]:239};
    ctx.affinityRates={damageSize:{all:75}};
    assert.ok(runed>0);
    assert.equal(runed,strike(),range+" rune shares the equipment buckets");
    const saved=stats.ext.upper;
    stats.ext.upper={noboru:5};
    const moon=strike();
    stats.ext.upper=saved;
    ctx.damageRates={[field]:389,hitDamage:50};
    assert.equal(moon,strike(),range+" Noboru shares range with equipment");
    ctx.damageRates={};
    ctx.affinityRates={};
    const cast=(raw,src="bash")=>q.survivorTargetDamage(g,enemy,{raw,critical:false,
      hit:{...staged,src,coffeeExtra:true,survivorIgnoreElement:true,survivorWeaponRange:range}}).damage;
    for(const [upper,sight,ratio] of [[{heatBarrel:5},0,1.6],[{overMax:5},0,1],[{},10,.2]]){
      const expected=cast(938*(30+ratio));
      stats.ext.upper=upper;stats.ext.sight=sight;
      assert.equal(cast(938*30),expected,"buff adds to a 3000% attack");
      stats.ext.upper=saved;delete stats.ext.sight;
    }
    const src="ro_tr_rhythmshooting",skillWeapons=ctx.skillWeapons;
    ctx.skillWeapons={skills:{TR_RHYTHMSHOOTING:131}};
    stats.ext.upper={mystic:1};
    const song=cast(1876,src);
    const singer=q.K5(character);singer.ext.upper={mystic:1};
    const kit={weaponType:"Whip",affinityRates:{damageRace:{fish:25},magicDamageRace:{demihuman:10}}};
    q.survivorUpperDerived(singer,kit);
    assert.equal(singer.ext.renewalLoadout.affinityRates.damageRace.fish,75);
    assert.equal(singer.ext.renewalLoadout.affinityRates.magicDamageRace.demihuman,60);
    assert.equal(kit.affinityRates.damageRace.fish,25);
    stats.ext.upper=saved;
    ctx.skillWeapons={skills:{TR_RHYTHMSHOOTING:231}};
    assert.ok(Math.abs(song-cast(1876,src))<.001,"Mystic Symphony adds 100 to 131");
    ctx.skillWeapons=skillWeapons;
  }
  ctx.damageRates={};
  ctx.affinityRates={};
  // Dual wield skill: same right-hand and common bonuses, different left weapon ATK.
  ctx.dualWield=true;
  ctx.affinityRates={damageRace:{plant:50}};
  ctx.damageRates={atkRate:10};
  const dualSkill={...hit,survivorWeaponFrontRate:1,survivorWeaponRearRate:1,ignoreDefense:true};
  for(const left of [0,80,160]){
    const base=120+left;
    const flags={...dualSkill,survivorWeaponBaseAtk:base,survivorWeaponFrontShare:40/base,survivorSkillOffhandAtk:left};
    assert.equal(q.survivorDamageAfterDefense(game,enemy,base*2,flags),336,"left weapon ATK excluded; common race and ATK% retained");
    assert.equal(q.survivorDamageAfterDefense(game,enemy,base*2,{...flags,survivorWeaponRearRate:0}),80,"immune rear preserves front");
  }
  ctx.dualWield=false;
  ctx.affinityRates={};
  ctx.damageRates={};
  const beast={def:{id:"lunatic"}},undead={def:{id:"zombie"}};
  const baselineBeast=damage(scaled,beast),baselineUndead=damage(scaled,undead);
  stats.ext.renewalBeastBane=5;
  assert.equal(damage(scaled,beast)-baselineBeast,40,"Beast Bane scales as mastery");
  assert.equal(damage(scaled,enemy),399,"Beast Bane does not affect plants");
  stats.ext.renewalDemonBane=5;
  assert.equal(damage(scaled,undead)-baselineUndead,30,"Demon Bane scales as mastery against undead");
}

// TWRO dual-hand independent hit rolls and settlement in the generated engine.
{
  const c=q.survivorPreviewCharacter("thief");
  c.level=50;
  const stats=q.K5(c);
  const ctx=stats.ext.renewalLoadout;
  assert.ok(ctx.complete&&ctx.mainWeapon,"dual-hand fixture main weapon");
  Object.assign(ctx,{dualWield:true,offhandWeapon:{...ctx.mainWeapon,refine:0},mainWeapon:{...ctx.mainWeapon,refine:0},rightAffinityRates:ctx.affinityRates,leftAffinityRates:ctx.affinityRates,offhandElement:ctx.attackElement});
  Object.assign(stats.ext,{renewalMaximize:true,renewalRightMastery:5,renewalLeftMastery:5,renewalTripleAttack:0,renewalDoubleAttack:0,renewalWeaponResearch:0});
  stats.ext.renewalDerived.hit=1;
  stats.critChance=0;
  const game={stats,time:0,basicAttack:"atk_dagger",weaponBasic:"atk_dagger",player:{dead:false},buffValue:()=>0,skillLevel:()=>0,damageMultiplier:()=>1};
  // Use the registered basic melee source rather than assume a weapon alias.
  const source=Object.keys(q.we).find(id=>q.we[id]?.tags?.includes("melee"));
  assert.ok(source,"melee source");
  game.basicAttack=game.weaponBasic=source;
  const enemy={def:{id:"poring"},x:0,y:0,hp:1000};
  const hit={src:source};
  const accuracy=(right,left,crit=false)=>{
    stats.critChance=crit?1:0;
    const rolls=[.5,.5,.5,right?0:.999999,left?0:.999999];
    const result=q.survivorBasicAccuracy(game,enemy,100,hit,()=>rolls.shift()??.999999);
    assert.equal(result.rightLanded,right||crit);
    assert.equal(result.leftLanded,left);
    assert.equal(result.landed,right||left||crit);
    return result;
  };
  const damage=(r,l,crit=false)=>q.survivorTaiwanBasicDamage(game,enemy,hit,accuracy(r,l,crit));
  const right=damage(true,false),left=damage(false,true);
  assert.ok(right>0&&left>0);
  assert.equal(damage(true,true),right+left);
  ctx.defensePenetration={defRace:{plant:60},defClass:{normal:50}};
  assert.ok(damage(true,false)>right,"physical penetration applies to the right hand");
  assert.ok(damage(false,true)>left,"physical penetration applies to the left hand");
  const piercedRight=damage(true,false),piercedLeft=damage(false,true);
  ctx.leftDefenseIgnore={ignoreDefRace:{plant:1}};
  assert.equal(damage(true,false),piercedRight,"left full ignore stays on the left hand");
  assert.ok(damage(false,true)>piercedLeft,"full ignore removes soft DEF too");
  delete ctx.defensePenetration;
  delete ctx.leftDefenseIgnore;
  assert.equal(damage(false,false),0);
  assert.equal(damage(false,true,true)-damage(false,false,true),left);
  ctx.cardSpecial={...ctx.cardSpecial,srophoCount:1,greatestGeneral:true};
  const leftOnly={...hit,survivorCritical:false,survivorRightLanded:false,survivorShortWeapon:true};
  assert.equal(q.survivorSrophoProc(game,enemy,leftOnly,100,()=>0),false);
  assert.equal(q.survivorGreatestGeneralProc(game,leftOnly,100,()=>0),false);
  assert.equal(q.survivorEquipmentAutocast(game,enemy,leftOnly,100),undefined);
  // Undead 1 blocks dark but is weak to holy. A resisted right-hand
  // property cannot force the left hand onto the native fallback lane.
  const undead={def:{id:"zombie"},x:0,y:0};
  ctx.attackElement="Dark";
  ctx.offhandElement="Holy";
  ctx.equipAtk=150;
  const mixedHit={...hit,element:"dark"};
  const oneHand=(rightLanded,leftLanded)=>q.survivorTaiwanBasicDamage(game,undead,mixedHit,{
    critical:false,profile:{multiplier:1},rightLanded,leftLanded,
  });
  const absorbed=oneHand(true,false),holy=oneHand(false,true);
  assert.ok(Number.isFinite(absorbed)&&holy>absorbed,JSON.stringify({absorbed,holy}));
  assert.equal(oneHand(true,true),absorbed+holy);
  game.towerRun={autoElement:true};
  assert.ok(oneHand(true,false)>absorbed);
  assert.ok(oneHand(false,true)>=holy);
  assert.equal(ctx.attackElement,"Dark");assert.equal(ctx.offhandElement,"Holy");
  undead.mobElement={element:"Fire",level:1,until:game.time+1};
  const baseRates=ctx.affinityRates;
  const against=damageElement=>{
    ctx.rightAffinityRates=ctx.leftAffinityRates=ctx.affinityRates={...baseRates,damageElement};
    return [oneHand(true,false),oneHand(false,true)];
  };
  const ordinary=against({});
  assert.deepEqual(against({water:100}),ordinary,"best attack matchup cannot turn a fire target into water");
  const boosted=against({fire:100});
  assert.ok(boosted.every((n,i)=>n>ordinary[i]),"both hands keep bonuses against a fire target");
  ctx.rightAffinityRates=ctx.leftAffinityRates=ctx.affinityRates=baseRates;
  delete undead.mobElement;
  game.towerRun.autoElement=false;
  assert.equal(oneHand(true,false),absorbed);
}

// Actual generated normal incoming path: preserve the old total without resistance,
 // and keep front ATK when rear-only immunity is equipped.
{
  const c=q.survivorPreviewCharacter("swordman");
  c.level=50;
  const stats=q.K5(c);
  assert.ok(stats.ext.renewalDerived.complete);
  const ctx=stats.ext.renewalLoadout;
  ctx.affinityRates={};
  ctx.defenseElement="Neutral";
  ctx.defenseElementLevel=1;
  const game={stats,time:0,mobDmg:1,script:{survivorSourcePlan:true}};
  const early={...game,mobHp:1,scriptSecs:()=>0,script:{survivorExpeditionVersion:1,survivorSourcePlan:{final:{id:"poring",kind:"elite"}}}};
  const orc={def:q.Xe.orc_lord},normal={def:q.Xe.poring};
  q.survivorApplyMonsterSpawnStats(early,orc);
  q.survivorApplyMonsterSpawnStats(early,normal);
  assert.equal(normal.survivorGrowth,.5);
  assert.equal(orc.survivorGrowth,1);
  const strike=()=>q.survivorIncomingBaseDamage(early,orc,orc.def.damage,()=>.5);
  const unbuffed=strike();
  orc.survivorMvpPowerUntil=10;
  assert.equal(strike(),3*unbuffed);
  // Poring has Attack=1, yielding zero rear ATK at the midpoint roll.
  // Plankton has Attack=43, Level=40, STR=23: front=63, rear=42.
  const enemy={def:{id:"plankton",damage:100}};
  const hit=()=>{const split={element:"neutral",applied:false};const damage=q.survivorIncomingBaseDamage(game,enemy,100,()=>.5,split);assert.equal(split.applied,true);return damage;};
  const base=hit();
  assert.equal(base,q.survivorIncomingBaseDamage(game,enemy,100,()=>.5));
  ctx.affinityRates={resistSize:{all:100}};
  const front=hit();
  assert.equal(base,105,"fixed Plankton baseline");
  assert.equal(front,63,"rear-only resistance retains monster front ATK");
  ctx.affinityRates={resistSize:{all:100},resistRace:{all:50}};
  assert.equal(hit(),Math.ceil(front*.5));
  ctx.affinityRates={resistRace:{all:100}};
  assert.equal(hit(),0);
  const fallback={element:"neutral",applied:false};
  assert.equal(q.survivorIncomingBaseDamage(game,{def:{id:"unknown-audit-monster"}},123,()=>.5,fallback),0,"missing Renewal record cannot use native damage");
  assert.equal(fallback.applied,false);
  // Shared helper used by MVP ordinary weapon strikes, with already applied skill ratio.
  const monster={Race:"Dragon",Size:"Large",Class:"Boss"};
  ctx.affinityRates={resistSize:{large:100}};
  const skillSplit={element:"neutral",applied:false};
  assert.equal(q.survivorIncomingPhysicalSplit(game,monster,{statusAtk:63},105,315,skillSplit),189);
  assert.equal(skillSplit.applied,true);
  ctx.affinityRates={resistSize:{large:100},resistRace:{dragon:50}};
  assert.equal(q.survivorIncomingPhysicalSplit(game,monster,{statusAtk:63},105,315,{element:"neutral"}),95);
  ctx.affinityRates={resistSize:{small:100}};
  const fractional={element:"neutral",applied:false};
  assert.equal(q.survivorIncomingPhysicalSplit(game,monster,{statusAtk:63},105,315.25,fractional),315.25);
  assert.equal(fractional.applied,true);
  ctx.affinityRates={};
  assert.equal(q.survivorIncomingPhysicalSplit(game,monster,{statusAtk:63},105,315.75,{element:"neutral"}),315.75);

}

// Taiwan magic reconstructs the base hit. Keep run upgrades and field multipliers once.
// Run the training character through the actual TWRO magic path. The
// general skill matrix uses a high-level character and misses zero hits.
for (const [job,id,target,element,ratio] of [
  ["ninja","ro_nj_kaensin","poring","fire",0.5],
  ["ninja","ro_nj_hyousyouraku","poring","water",3.5],
  ["soul_linker","esma","poring","neutral",0.7],
  ["priest","magnus_exorcismus","zombie","holy",1.3],
]) {
  const c=q.survivorPreviewCharacter(job,[id]);
  assert.equal(c.level,30,id);
  assert.ok(q.survivorEquipPreviewWeapons(c,[id]));
  const d=q.survivorTaiwanMagicDamage({stats:q.K5(c),time:0,damageMultiplier:()=>1},
    {def:{id:target},x:0,y:0},{src:id,survivorAttackKind:"magic",survivorTaiwanRatio:ratio,element});
  assert.ok(d>0,id+" must damage "+target+" in preview, got "+d);
}
for (const id of ["flaming_petals", "ro_nj_hyousensou"]) {
  const skill=q.survivorRenewal[id];
  const enemy={def:{id:"poring"},x:0,y:0};
  const hit={src:id,survivorAttackKind:"magic",survivorTaiwanRatio:skill.ratio/100,
    element:skill.element.toLowerCase()};
  const damage=skills=>{
    const c=q.survivorPreviewCharacter("ninja",skills);
    assert.ok(q.survivorEquipPreviewWeapons(c,skills));
    return q.survivorTaiwanMagicDamage({stats:q.K5(c),time:0,damageMultiplier:()=>1},enemy,hit);
  };
  assert.equal(damage(["lightning_strike"]),0,"unrelated selection retains starter stats");
  assert.ok(damage([id])>0,id+" must damage the training Poring");
  assert.ok(damage(["lightning_strike",id])>0,id+" in a mixed selection");
}

{
  const c=q.survivorPreviewCharacter("mage");
  c.level=50;
  c.stats={str:1,agi:1,vit:1,int:60,dex:30,luk:1};
  const stats=q.K5(c);
  stats.ext.renewalLoadout={...stats.ext.renewalLoadout,mainWeapon:null};
  const game={stats,time:0,damageMultiplier:()=>1};
  const enemy={def:{id:"poring"},x:0,y:0};
  const fire={src:"firebolt",survivorAttackKind:"magic",survivorTaiwanRatio:1,element:"fire"};
  const damage=hit=>q.survivorTaiwanMagicDamage(game,enemy,hit);
  const base=damage(fire);
  assert.ok(base>0,"Taiwan magic baseline");
  {
    const ctx=stats.ext.renewalLoadout;
    const targets=new Map(Object.entries(q.survivorMonsterMapping).map(([id,num])=>[String(num),id]));
    const high=Object.entries(q.survivorMonsterCatalog).filter(([,m])=>m.Level>=200);
    assert.ok(high.some(([,m])=>m.Modes?.Mvp)&&high.some(([,m])=>!m.Modes?.Mvp));
    const originalMvp={21555:[500,500],21579:[500,500],21571:[500,500],21563:[500,500],21935:[670,524],21927:[724,568],21943:[900,712],21301:[205,368],20934:[278,367],20928:[271,470],20943:[273,539],20893:[430,400],20892:[445,288]};
    assert.equal(high.filter(([,m])=>m.ResistanceLinear).length,31);
    for(const [num,m] of high){
      if(m.Modes?.Mvp){
        const expected=originalMvp[num]??[900+(m.Level-260)*10,712+(m.Level-260)*8];
        assert.deepEqual([m.Res,m.Mres],expected,"MVP resistance "+num);
        assert.equal(!!m.ResistanceLinear,!originalMvp[num]);
      }else assert.ok(!m.ResistanceLinear&&m.ResistanceSource);
      const id=targets.get(num);
      assert.ok(id,"missing high level monster mapping "+num);
      const mon=q.survivorMonsterCatalog[num],target={def:{id},x:0,y:0};
      assert.ok(mon.Res>0&&mon.Mres>0);
      const weapon=()=>q.survivorDamageAfterDefense(game,target,100000,{src:"bash",survivorAttackKind:"weapon",ignoreDefense:true});
      const magic=()=>q.survivorTaiwanMagicDamage(game,target,{...fire,survivorIgnoreElement:true,ignoreDefense:true,survivorTaiwanRatio:100});
      const before=magic();
      assert.ok(before>0);
      const reduced=r=>Math.floor(100000*((2000+r)/(2000+5*r)));
      assert.equal(weapon(),reduced(mon.Res));
      ctx.shadowResPierce=80;
      assert.equal(weapon(),reduced(Math.floor(mon.Res/2)));
      assert.equal(magic(),before);
      ctx.shadowMresPierce=50;
      const capped=magic();
      assert.ok(capped>before);
      ctx.enchantPierce=20;
      assert.equal(magic(),capped);
      delete ctx.enchantPierce;delete ctx.shadowResPierce;delete ctx.shadowMresPierce;
    }
  }
  assert.equal(damage({...fire,survivorTaiwanHits:7}),7*base,"each hit settles MDEF before summation");
  const ctx=stats.ext.renewalLoadout;
  ctx.defensePenetration={defRace:{plant:60},defClass:{normal:50},mdefClass:{boss:100}};
  const weaponSkill={survivorAttackKind:"weapon"};
  assert.equal(q.survivorDamageAfterDefense(game,enemy,400,weaponSkill),399);
  assert.equal(damage(fire),base,"DEF penetration and boss-only MDEF penetration do not affect Poring magic damage");
  ctx.defensePenetration.mdefClass.normal=100;
  assert.ok(damage(fire)>base,"MDEF penetration reaches the Taiwan magic lane");
  const plankton={def:{id:"plankton"},x:0,y:0};
  assert.ok(q.survivorTaiwanMagicDamage(game,plankton,{...fire,ignoreDefense:true})>q.survivorTaiwanMagicDamage(game,plankton,fire),"100% MDEF penetration retains soft MDEF");
  assert.equal(q.survivorDamageAfterDefense(game,enemy,400,fire),400);
  assert.equal(q.survivorDamageAfterDefense(game,enemy,400,{...weaponSkill,final:true}),400);
  delete ctx.defensePenetration;
  // Exercise the actual generated magic lane, not only the pure reference.
  const originalAffinity=stats.ext.renewalLoadout.affinityRates;
  stats.ext.renewalLoadout.affinityRates={...originalAffinity,magicDamageSize:{medium:100}};
  assert.ok(damage(fire)>base,"Taiwan magic size bonus applies to medium Poring");
  stats.ext.renewalLoadout.affinityRates={...originalAffinity,magicDamageSize:{large:100}};
  assert.equal(damage(fire),base,"Taiwan magic size bonus does not apply to other sizes");
  stats.ext.renewalLoadout.affinityRates={...originalAffinity,magicDamageSize:{all:100}};
  assert.ok(damage(fire)>base,"Taiwan magic all-size bonus");
  stats.ext.renewalLoadout.affinityRates=originalAffinity;
  assert.equal(damage({...fire,survivorRunDamageRate:1.25}),base*1.25);
  for(const [id,element,points] of [["volcano","fire",20],["deluge","water",20],["ro_sa_violentgale","wind",20],["ro_ig_holy_shield","holy",15]]){
    const prev=stats.ext.upper;
    const spell={...fire,element,survivorTaiwanRatio:10};
    const aff=rate=>({...originalAffinity,magicAttackElement:{[element]:rate}});
    ctx.affinityRates=aff(100);
    const unbuffed=damage(spell);
    if(element==="holy")stats.ext.upper={holy:5};
    else stats.ext.renewalField={id,rank:5};
    const boosted=damage(spell);
    delete stats.ext.renewalField;
    stats.ext.upper=prev;
    ctx.affinityRates=aff(100+points);
    assert.ok(boosted>unbuffed,id);
    assert.equal(boosted,damage(spell),id+" adds to matching equipment element before skill scaling");
  }
  ctx.affinityRates=originalAffinity;
  stats.ext.renewalField={id:"volcano",rank:5};
  const fieldBase=damage(fire);
  game.damageMultiplier=()=>1.2;
  assert.ok(Math.abs(damage({...fire,survivorRunDamageRate:1.25})-fieldBase*1.5)<1e-9);
  const water={...fire,src:"coldbolt",element:"water"};
  const waterWithField=damage(water);
  delete stats.ext.renewalField;
  assert.equal(damage(water),waterWithField);
  const undead={def:{id:"osiris"},x:0,y:0};
  assert.equal(q.survivorTaiwanMagicDamage(game,undead,{...fire,element:"poison",survivorTaiwanRatio:10}),0);
  assert.ok(q.survivorTaiwanMagicDamage(game,undead,{...fire,element:"poison",survivorTaiwanRatio:10,survivorIgnoreElement:true})>0);
  assert.equal(q.survivorTaiwanMagicDamage(game,{def:{id:"ghostring"},x:0,y:0},{...fire,element:"neutral"}),0);
  assert.ok(q.survivorTaiwanMagicDamage(game,{def:{id:"lunatic"},x:0,y:0},{...fire,element:"ghost"})>0);
  {
    const target={def:{id:"ghostring"},x:0,y:0};
    const neutral={...fire,element:"neutral",survivorTaiwanRatio:10};
    const cast=hit=>q.survivorTaiwanMagicDamage(game,target,hit);
    const ghost=cast({...neutral,element:"ghost"}),fixed=cast({...neutral,survivorIgnoreElement:true});
    const originalDefense=ctx.defenseElement;
    ctx.defenseElement="Fire";
    const incoming=q.survivorIncomingArmorAffinity(game,"fire");
    game.towerRun={autoElement:false};
    assert.equal(cast(neutral),0);
    game.towerRun.autoElement=true;
    assert.ok(ghost>0);
    assert.equal(cast(neutral),ghost);
    assert.equal(q.survivorIncomingArmorAffinity(game,"fire"),incoming);
    assert.equal(cast({...neutral,survivorIgnoreElement:true}),fixed);
    ctx.affinityRates={...originalAffinity,magicAttackElement:{ghost:100}};
    assert.equal(cast(neutral),ghost);
    ctx.affinityRates={...originalAffinity,magicAttackElement:{neutral:100}};
    assert.ok(cast(neutral)>ghost);
    assert.equal(neutral.element,"neutral");
    assert.equal(q.survivorOriginalHitElement(game,target,{element:"neutral",survivorAttackKind:"weapon"}),200);
    target.mobElement={element:"Fire",level:1,until:game.time+1};
    assert.equal(q.survivorOriginalHitElement(game,target,neutral),q.survivorAttributeTable[1].Water.Fire);
    // Water wins the matchup, but the cast stays Neutral and the target stays Fire.
    const versusFire=(magicAttackElement,magicDamageElement)=>{
      ctx.affinityRates={...originalAffinity,magicAttackElement,magicDamageElement};
      return cast(neutral);
    };
    const plainFire=versusFire({},{});
    assert.ok(plainFire>0);
    assert.equal(versusFire({water:100},{water:100}),plainFire);
    const neutralEnhanced=versusFire({neutral:100},{});
    const fireEnhanced=versusFire({},{fire:100});
    assert.ok(neutralEnhanced>plainFire&&fireEnhanced>plainFire);
    assert.ok(versusFire({neutral:100},{fire:100})>Math.max(neutralEnhanced,fireEnhanced));
    assert.equal(neutral.element,"neutral");
    assert.equal(target.mobElement.element,"Fire");
    ctx.affinityRates=originalAffinity;
    target.mobElement.until=game.time;
    assert.equal(q.survivorOriginalHitElement(game,target,neutral),200);
    delete game.towerRun;
    assert.equal(cast(neutral),0);
    ctx.affinityRates=originalAffinity;ctx.defenseElement=originalDefense;
    console.log("TOWER_MATCHUP_OK");
  }
  for(const [level,rate] of [90,70,50,0].entries()){
    assert.equal(q.survivorAttributeTable[level+1].Ghost.Neutral,rate);
    assert.equal(q.survivorAttributeTable[level+1].Neutral.Ghost,rate);
  }
  const boss={def:{id:"eddga",boss:"mvp"},x:0,y:0};
  const raidDamage=(target)=>q.survivorTaiwanMagicDamage(game,target,water);
  for(const [target,ratio] of [[enemy,1.3],[boss,1.15]]){
    const plain=raidDamage(target);
    assert.ok(plain>0);
    target.survivorRaidUntil=10;
    assert.ok(Math.abs(raidDamage(target)-plain*ratio)<1e-9);
    game.time=10;
    assert.equal(raidDamage(target),plain);
    game.time=0;
  }

}

for(const path of Object.values(q.survivorRenewalImpactFx)){
 const file=manifest.str[path]??manifest.sprites[path];
 assert.ok(file&&existsSync(new URL(file,prefix)),path);
}
for(const [path] of Object.values(q.survivorThrownFx))assert.ok(existsSync(new URL(manifest.fxTextures[path],prefix)),path);
function readCollision(map,file){
  const path=new URL("maps/"+map+"/"+file,prefix);
  if(map==="prontera_plaza")return readFileSync(path);
  const decoded=gunzipSync(readFileSync(new URL(path.href+".pack")));
  assert.deepEqual(decoded,readFileSync(new URL("../client/assets/maps/"+map+"/"+file,import.meta.url)));
  return decoded;
}
const m=json(manifest.maps.endless);
const map={...m, walk:{w:m.collision.w,h:m.collision.h,mask:new Uint8Array(readCollision('endless',m.collision.file))},
 warps:m.warps??[],fires:m.fires??[],lights:m.lights??[],name:'endless',ambient:null};
const empty=q.Mn.EMPTY;
const dirs=Array.from({length:8},()=>Array(128).fill(empty));
const sheet={loaded:true,textures:[empty],frames:[],action:()=>({delay:100,dirs,sounds:{}})};
q.re.sheet=()=>sheet;q.re.sheetInfo=q.re.sheet;q.re.loadSheets=async()=>{};q.re.manifest=manifest;
{
 const item={itemId:400979,tier:1,quality:2,refine:20,cards:[4137],affixes:[],enchantments:[4704]};
 const normal=q.Am(item),left=q.survivorWornSections(item),middle=q.survivorSocketPanel(item);
 assert.match(normal,/bon-card/);
 assert.match(normal,/附魔 1/);
 const full={...item,affixes:[{stat:"str",value:5}],cards:[4137,null,4035,4137]};
 for(const html of [q.Am(full,"inventory"),q.gl(full)]){
  for(const part of ["effects","enchants","cards","affixes"])assert.equal(html.split('class="wear-'+part+'"').length,2,part);
  assert.equal(html.split('class="sv-socket"').length,4);
  assert.equal(html.split('class="sv-socket vacant"').length,2);
  assert.match(html,/card-effect-line/);
 }
 assert.match(q.Am(full,"inventory"),/cp-inv-sockets/);
 assert.doesNotMatch(q.gl(full),/cp-inv-sockets/);
 assert.doesNotMatch(left,/bon-card(?! bon-jewel)|cp-add-cards|cp-strip-cards/);
 assert.match(left,/wear-enchants/);
 assert.match(left,/STR/);
 assert.match(left,/wear-effects/);
 assert.equal((middle.match(/class="sv-socket"/g)??[]).length,1);
 assert.match(middle,/cp-add-cards/);
 assert.match(middle,/cp-strip-cards/);
 assert.doesNotMatch(q.survivorSocketPanel({cards:[null]}),/cp-strip-cards/);
 const glove={id:24882,r:10,lines:["ATK +15","POW +5"]};
 const description=q.shadowWearDetail(glove);
 assert.doesNotMatch(description,/POW \+5/);
 assert.match(description,/wear-effects/);
 assert.match(description,/<li><b>精煉/);
 const stones=q.survivorExportStones({head_top:"近戰石(頭上)",garment:"暴擊率石(披肩)",double:"改良石(雙重)"});
 assert.deepEqual(stones.map(x=>x.slot),["頭上","頭中","頭下","披肩","雙重"]);
 assert.deepEqual(stones.map(x=>x.name),["近戰石","","","暴擊率石","改良石"]);
 assert.ok(q.survivorExportStones().every(x=>!x.name));
 console.log("EQUIPMENT_PANELS_OK");
}

for(const {id,name,active} of q.sealedPool){
 if(!active)continue;
 const card=manifest.cards[id];
 assert.ok(card?.description?.join("").trim(),name);
 assert.doesNotMatch(card.description.join(""),/其他效果依目前已實裝/,name);
 assert.ok(existsSync(new URL(card.image,prefix)),card.image);
}
for(const id of [4480,4494,27210,300200]){
 const card=manifest.cards[id];
 assert.ok(card.image.startsWith("cards/"+id+".")||card.image.startsWith("cards/"+id+"-"),card.image);
 assert.ok(q.cardImage(id).endsWith(card.image),card.name);
 assert.ok(existsSync(new URL(card.image,prefix)),card.image);
 assert.doesNotMatch(card.description.join(""),/圖示暫代/);
}
for(const art of ["sealed-icon.png","sealed-back.png"])assert.ok(existsSync(new URL("cards/"+art,prefix)));
{
  const c={...q.survivorPreviewCharacter("knight"),level:285,inventory:[
    {uid:"main",itemId:1202,cards:[null],refine:0},{uid:"guard",itemId:2102,cards:[27119],refine:0}
  ],equipped:{}};
  q.X5(c,"main","weapon");q.X5(c,"guard","shield");
  const before=q.K5(c).ext;
  c.inventory[0].cards=[4305];
  const stats=q.K5(c),after=stats.ext,a=after.renewalLoadout.affinityRates;
  assert.equal(after.renewalDerived.hit-before.renewalDerived.hit,25);
  assert.equal(before.renewalLoadout.affinityRates.resistSize.all,25);
  assert.equal(a.resistSize.all,30);
  assert.equal(a.damageSize.all,20);
  assert.equal(a.magicDamageSize.all??0,0);
  for(const Size of ["Small","Medium","Large"]){
    const id=Object.keys(q.survivorMonsterMapping).find(key=>q.survivorMonsterCatalog[q.survivorMonsterMapping[key]]?.Size===Size);
    assert.ok(id,Size);
    for(const magic of [false,true])assert.ok(Math.abs(q.survivorIncomingAffinity({stats},{def:{id}},"neutral",!magic,magic)-.7)<1e-9,Size);
  }
  for(const id of [27119,4305])assert.match(manifest.cards[id].description.join(""),/HIT \+25、對全體型物理傷害 \+20%/);
  console.log("TURTLE_PAIR_OK");
}
{
  const c=q.survivorPreviewCharacter("knight");
  const stats=q.K5(c),ctx=stats.ext.renewalLoadout;
  ctx.affinityRates={damageRace:{all:10,demihuman:15,brute:-10},magicAttackElement:{fire:20},magicDamageElement:{fire:5},resistElement:{water:-15},damageSize:{large:8},resistClass:{boss:5}};
  ctx.skillWeapons.delay=15;ctx.castHeal.fixedMs=500;
  const pages=q.survivorDetailRows(stats);
  const [atk,def,etc]=pages.map(rows=>new Map(rows));
  const attackMeta=new Map(pages[0].map(([label,,,meta])=>[label,meta]));
  assert.equal(attackMeta.get("物理對種族 · 人形（合計）").school,"physical");
  assert.equal(attackMeta.get("物理對種族 · 人形（合計）").total,true);
  assert.equal(attackMeta.get("魔法對屬性 · 火").group,"目標屬性");
  assert.equal(attackMeta.get("屬性魔法傷害 · 火").group,"魔法自身屬性");
  assert.equal(attackMeta.get("屬性魔法傷害 · 火").school,"magic");
  ctx.skillWeapons.skills={NW_SPIRAL_SHOOTING:20,ABC_FROM_THE_ABYSS:95,AB_ADORAMUS:15,DK_SERVANTWEAPON:10,UNKNOWN_BONUS:5};
  const classified=q.survivorDetailRows(stats)[0].filter(row=>row[3].group==="技能傷害");
  for(const [value,school] of [[20,"physical"],[95,"magic"],[15,"magic"],[10,"physical"],[5,"other"]])
    assert.ok(classified.some(row=>row[1]===value&&row[3].school===school),value+"% "+school);
  assert.equal(atk.get("物理對種族 · 人形（合計）"),25);
  assert.equal(atk.get("物理對體型 · 大型"),8);
  assert.equal(atk.get("屬性魔法傷害 · 火"),20);
  assert.equal(atk.get("魔法對屬性 · 火"),5);
  assert.equal(def.get("攻擊屬性抗性 · 水"),-15);
  assert.equal(def.get("階級抗性 · 首領"),5);
  assert.equal(etc.get("固定詠唱減免（秒數）"),.5);
  assert.equal(atk.get("物理對種族 · 動物（合計）"),0);
  assert.ok(pages.flat().every(([,n,,meta])=>Number.isFinite(n)&&(n!==0||meta?.total)));
  const mage=q.survivorPreviewCharacter("warlock");mage.level=200;
  for(const [itemId,refine,cards] of [[400401,12,[null]],[470341,11,[null]],[2102,0,[300465]]]){
    const slot=q.Ae[itemId].slot,uid="offset-"+slot;
    mage.inventory.push({uid,itemId,refine,cards,owner:"",tier:1,quality:1,affixes:[],enchantments:[]});
    mage.equipped[slot]=uid;
  }
  const magic=new Map(q.survivorDetailRows(q.K5(mage))[0]);
  assert.equal(magic.get("魔法對屬性 · 全部"),25);
  for(const el of ["聖","闇","毒","念"])assert.equal(magic.get("魔法對屬性 · "+el+"（合計）"),0);
  for(const gender of ["m","f"]){
    c.look.gender=gender;
    const before=q.Cn(c),job=q.Ju(c),baseline=q.K5(c);
    const ids=q.survivorCostumes(gender).flatMap(([,rows])=>rows.map(([id])=>id));
    assert.equal(new Set(ids).size,gender==="f"?86:85);
    for(const id of ["druid","karnos","alitea"])assert.ok(ids.includes(id),id);
    const alt=["arch_bishop","rune_knight","royal_guard","ranger","guillotine_cross","shadow_chaser","genetic","sura","warlock",...(gender==="f"?["wanderer","oboro"]:["kagerou"])];
    assert.deepEqual(Array.from(ids).filter(id=>id.endsWith("_alt")).sort(),alt.map(id=>id+"_alt").sort());
    for(const id of ids){
      c.look.costume=id;
      assert.equal(q.Cn(JSON.parse(JSON.stringify(c))),id);
      assert.equal(q.Ju(c),job);
      const after=q.K5(c);
      for(const k of ["atk","matk","maxHp","def"])assert.equal(after[k],baseline[k]);
    }
    c.look.costume="invalid";
    assert.equal(q.Cn(c),before);
    delete c.look.costume;
    assert.equal(q.Cn(c),before);
  }
  console.log("COSTUME_AND_DETAIL_OK");
}
// The same affix values must reach combat, equipment rows and hover details.
for(const retired of ["bonus.text(ed(", "Refinado +{n}: ×{m}", "function ed(a){return 1+P_", ".04,.04,.04,.04,.06,.06,.06,.12,.12,.12", "wk-chance"])
  assert.ok(!source.includes(retired),"obsolete refine UI: "+retired);
{
  const affixes=[{stat:"int",value:5},{stat:"agi",value:4},{stat:"str",value:4}];
  const item={itemId:2303,quality:4,tier:1,cards:[],affixes};
  for(const refine of [0,1,5,10,14,15,20]){
    const gear={...item,refine},stats={int:0,agi:0,str:0};
    for(const bonus of q.Ri(gear))bonus.apply(stats,1);
    assert.deepEqual(stats,{int:5,agi:4,str:4});
    const row=q.Am(gear),tip=q.gl(gear);
    assert.ok(tip.includes(row));
    assert.deepEqual([...row.matchAll(/\+(\d+)/g)].map(m=>Number(m[1])),[5,4,4],"affix values at +"+refine);
    assert.ok(!tip.includes("×"));
    if(refine)assert.ok(tip.includes("+"+refine+" "));
    if(refine===14)assert.equal(q.kn(gear).def,49);
  }
}

q.Is.prototype.setStageMood=()=>{};
q.re.maps.set(q.pt.prontera.map,map);
const areas=JSON.parse(readFileSync(new URL("./survivor-areas.json",import.meta.url)));
for(const {code} of Object.values(wiki.maps)){
  const name="terrain/"+code;
  const scene=json(name+"/scene.json"),w=scene.width*2,h=scene.height*2;
  const packed=manifest.packedMeshes?.[code];
  const payload=gunzipSync(readFileSync(new URL(name+"/"+(packed??"mesh.bin"),prefix)));
  const data=packed?Buffer.from(unpackTerrain(payload.buffer.slice(payload.byteOffset,payload.byteOffset+payload.byteLength),scene.width,scene.height)):payload;
  const original=new URL("../client/assets/"+name+"/mesh.bin",import.meta.url);
  if(existsSync(original))assert.ok(data.equals(gunzipSync(readFileSync(original))),name);
  const mask=new Uint8Array(data.subarray(-w*h));
  q.re.maps.set(name,{...scene,name,ambient:null,warps:[],lights:[],fires:[],walk:{w,h,mask}});
}
const app={renderer:new Proxy({},{get:()=>()=>{}}),stage:new q.be,canvas:document.createElement('canvas'),ticker:{add(){},remove(){}},screen:{width:1280,height:720}};
const events=new Proxy({},{get:()=>()=>{}});

function verifyRepeatedBottles(){
  for(const rank of [1,2,3,4,5]){
    const c=q.survivorPreviewCharacter("alchemist",["demonstration"]);c.level=99;
    const load=q.yg(c);load.survivorAttackRanks={demonstration:rank};load.learned=["demonstration"];
    const game=new q.Is(app,q.Oc(c),{},{...load,survivorExpeditionVersion:1,survivorExpedition:{sourceId:"moc_pryd06",finalId:"amon_ra"}},events,"pyramid");
    try{
      const boss=game.spawnBoss("amon_ra",game.player.x+40,game.player.y);
      game.spawnHold=true;game.god=true;game.expNext=1e12;
      if(!game.weapons.some(w=>w.id==="demonstration"))game.addWeapon("demonstration",false);
      const hits=[],deal=game.damageEnemy.bind(game);
      game.damageEnemy=(e,n,h)=>{
        const before=e.hp;
        const result=deal(e,n,h);
        if(e===boss&&h.src==="demonstration")hits.push([game.time,before-e.hp]);
        return result;
      };
      for(let i=0;i<360;i++){
        boss.x=game.player.x+40;boss.y=game.player.y;boss.hp=boss.maxHp;game.tick(1/30);
      }
      const fields=game.survivorPoisonFireFields;
      assert.ok(fields?.size>=3,"repeated throws Lv."+rank+" fields "+fields?.size);
      assert.ok(hits.some(([,damage])=>damage>0));
      const expected=[...fields.values()].reduce((n,f)=>n+Math.floor(game.time-f.end+35+5*rank+1e-7)+1,0);
      assert.ok(Math.abs(hits.length-expected)<=1,"one pulse per active field per second");
      console.log("BOTTLES_OK",rank,fields.size,hits.length,Math.max(...hits.map(h=>h[1])));
    }finally{game.destroy()}
  }
}
function verifyExpeditionRewards(){
  const mvps=new Set(Object.values(wiki.maps).flatMap(m=>m.finals.filter(r=>r.kind==="mvp").map(r=>r.id)));
  assert.ok(mvps.size);
  for(const id of mvps){
    assert.equal(q.survivorCapsuleCount([[id,1]],[id]),1,id);
    assert.equal(wiki.mobs[id].capsule,true,id);
  }
  assert.equal(q.survivorCapsuleCount([["poring",3]],[]),0);
  const old={...q.ds},c={...q.survivorPreviewCharacter("mage"),id:"reward-test",level:10,dev:false,record:{runs:0,totalKills:0,bestTime:0,bestLevel:1,bestKills:0,wins:0}};
  const data=new Map([[q.Cw,JSON.stringify([c])],[q.Ir,JSON.stringify({inventory:c.inventory,cards:{}})]]);
  const storage={get length(){return data.size},key:i=>[...data.keys()][i],getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,v),removeItem:k=>data.delete(k)};
  try{
    Object.assign(q.ds,storage);
    for(const [id,count] of [["poring",0],["golden_thief_bug",1],["eddga",2]]){
      q.Rw(q.js()[0],{stage:"prontera",time:600,kills:1,level:1,win:true,mvps:count?[id]:[],killsBy:{[id]:1},cards:[],loot:[],zeny:0,baseExp:0,jobExp:0});
      assert.equal(q.Pt().mvpCapsules,count);
      const backup=exportSoloSave(storage);data.clear();restoreSoloSave(storage,backup);
      assert.equal(q.Pt().mvpCapsules,count);
    }
    assert.match(q.survivorCapsuleBadge(),/MVP 轉蛋 × 2/);
  }finally{Object.assign(q.ds,old);delete q.ds.length;delete q.ds.key}
  for(const [id,m] of Object.entries(wiki.mobs)){
    const ledger=new q.Iw({job:"mage",level:m.lv});
    q.survivorMonsterExperience({charExp:ledger,stats:{ext:{}}},{def:q.Xe[id]});
    assert.deepEqual([ledger.base,ledger.job],[5*(m.base+m.mvp),5*m.job],id);
  }
  console.log("REWARDS_OK",mvps.size,Object.keys(wiki.mobs).length);
}
verifyExpeditionRewards();
verifyRepeatedBottles();
{
 const holy="ro_pr_aspersio",poison="enchant_poison";
 const g={time:0,loadout:{weapon:{},survivorSupportRanks:{}},weapons:[{id:holy}],buffs:new Map(),
   addBuff(id){this.buffs.set(id,true)},recomputeStats(){this.stats={ext:{}};for(const b of this.survivorRenewalBuffs?.values()??[])b.apply(this.stats)}};
 const select=id=>q.survivorSelectAttackElement(g,"endow",id);
 assert.deepEqual(q.survivorElementOptions(g,"endow"),[]);
 assert.equal(select(holy),false);
 g.loadout.survivorSupportRanks={[holy]:1,[poison]:1};
 assert.equal(select(poison),false);
 assert.ok(select(holy));
 assert.equal(g.stats.ext.renewalAspersio,true);
 g.weapons.push({id:poison});
 assert.ok(select(poison));
 assert.equal(g.stats.ext.renewalAspersio,undefined);
 assert.equal(g.stats.ext.renewalEnchantPoison,1);
 assert.ok(select("off"));
 assert.equal(g.stats.ext.renewalEnchantPoison,undefined);
 assert.equal(g.buffs.size,0);
 assert.ok(select(holy));
 q.survivorRestoreWeaponEndow(g,"off");
 assert.equal(g.survivorWeaponEndow,"off");
 assert.equal(g.survivorRenewalBuffs.size,0);
 g.loadout.weapon=null;
 assert.equal(select(holy),false);
}
const artifactReport=auditArtifacts(q,app,events);
if(process.env.SURVIVOR_ARTIFACT_AUDIT)writeFileSync(process.env.SURVIVOR_ARTIFACT_AUDIT,JSON.stringify(artifactReport,null,2));
if(process.env.SURVIVOR_BUILT_SCOPE==="artifacts")process.exit(0);
function verifyStartingCombatAndMonsterStats() {
  const catalog = JSON.parse(readFileSync(new URL('survivor-renewal-monsters.json', import.meta.url), 'utf8')).monsters;
  for(const [roll,expected] of [[.00149,[4556,4557,27262]],[.0015,[]]]){
    const picked=[];
    q.survivorDropMonsterLoot({stats:{ext:{}},dropPickup:(...args)=>picked.push(args)},{x:0,y:0,def:{id:"raid_2564"}},q.survivorMonsterCatalog[2564],()=>roll);
    assert.deepEqual(picked.filter(d=>d[0]==="card").map(d=>d[4]),expected);
  }
  for(const [roll,bonus,expected] of [[.09999,0,[27322,27323]],[.1,0,[]],[.29999,2,[27322,27323]],[.3,2,[]]]){
    const picked=[];
    q.survivorDropMonsterLoot({stats:{ext:{runDrop:bonus}},dropPickup:(...args)=>picked.push(args)},{x:0,y:0,def:{id:"raid_3097"}},q.survivorMonsterCatalog[3097],()=>roll);
    assert.deepEqual(picked.filter(d=>d[0]==="card").map(d=>d[4]),expected);
  }
  for(const [roll,bonus,count] of [[.0499,0,18],[.05,0,0],[.14999,2,18],[.15,2,0]]){
    const picked=[];
    q.survivorDropMonsterLoot({stats:{ext:{runDrop:bonus}},dropPickup:(...args)=>picked.push(args)},{x:0,y:0,def:{id:"raid_22370"}},q.survivorMonsterCatalog[22370],()=>roll);
    assert.deepEqual(picked.filter(d=>d[0]==="card").map(d=>d[4]),Array.from({length:count},(_,i)=>300585+i));
  }
  for(const [num,count] of [[21531,28],[21981,6]]){
    const m=q.survivorMonsterCatalog[num],picked=[];
    q.survivorDropMonsterLoot({dropPickup:(...args)=>picked.push(args)},{x:0,y:0,def:{id:"raid_"+num}},m,()=>.000999);
    assert.equal(m.GlacierGear.length,count);
    assert.equal(picked.filter(d=>d[0]==="loot"&&m.GlacierGear.includes(d[4])&&d[5]===0).length,1);
    for(const id of m.GlacierGear){
      const item={id,refine:0};
      const actor={id:"hero",job:"dancer",upperJob:"trouvere",roSkills:{}};
      const quote=(limit,sellSpecial)=>q.survivorSalePlan(actor,{loot:[item,{...item,safe:true}]},{limit,sellSpecial,wallet:{}});
      for(const limit of [-1,0,1,2,3,4,5])assert.equal(quote(limit,false).count,0);
      assert.equal(quote(-1,true).count,1);assert.ok(quote(-1,true).zeny>0);
    }
    picked.length=0;
    q.survivorDropMonsterLoot({dropPickup:(...args)=>picked.push(args)},{x:0,y:0,def:{id:"raid_"+num}},m,()=>.001);
    assert.ok(!picked.some(d=>d[0]==="loot"&&m.GlacierGear.includes(d[4])));
  }
  const grades=[0,0,0,0,0];
  for(let i=0;i<1011;i++)grades[q.rollRenewalEquipmentQuality(()=>(i+.5)/1011)]++;
  assert.deepEqual(grades,[550,250,130,66,15]);
  for(const level of [1,99,200])for(const boss of [undefined,"mini","mvp"]){
    const draws=[0,0,.01,.9999],gear=[];
    q.survivorDropMonsterLoot({level,dropPickup:(kind,x,y,n,id,grade)=>{if(kind==="loot")gear.push(grade)}},
      {x:0,y:0,def:{id:"fixture",boss}},{Level:level,Modes:{Mvp:boss==="mvp"},
        Drops:Array(2).fill({Item:"Sword_",Rate:10000})},()=>draws.shift());
    assert.deepEqual(gear,[0,4]);
    assert.equal(draws.length,0);
  }
  console.log("INDEPENDENT_QUALITY_OK",grades);
  const pickups=[];
  q.survivorDropMonsterLoot({dropPickup:(...drop)=>pickups.push(drop)}, {
    x:0,y:0,def:{id:"poring"},
  }, catalog[1002],()=>0);
  assert.ok(pickups.some(drop=>drop[0]==="zeny"&&drop[3]>0));
  assert.ok(pickups.some(drop=>drop[0]==="card"&&drop[4]===4001));
  // Mimic's bonus is separate from normal drops and uses the original box NPC value.
  const mimicExtra = (count, roll) => {
    const result=[];
    q.survivorDropMonsterLoot({
      stats:{ext:{renewalLoadout:{cardSpecial:{mimicCount:count}}}},
      dropPickup:(...drop)=>result.push(drop),
    }, {x:0,y:0,def:{id:"poring"}}, {Drops:[],MvpDrops:[]},()=>roll);
    return result.filter(drop=>drop[0]==="zeny").reduce((sum,drop)=>sum+drop[3],0);
  };
  assert.equal(mimicExtra(0,0),0);
  assert.equal(mimicExtra(1,0.0009),5000);
  assert.equal(mimicExtra(1,0.001),0);
  assert.equal(mimicExtra(2,0.0019),5000);
  assert.equal(mimicExtra(2,0.002),0);
  const mapCardDrop=(card,Race,roll)=>{
    const result=[];
    q.survivorDropMonsterLoot({stats:{ext:{renewalLoadout:{cardSpecial:{[card]:1}}}},
      dropPickup:(...args)=>result.push(args)}, {x:0,y:0,def:{id:"poring"}},{Race,Drops:[],MvpDrops:[]},()=>roll);
    return result.find(row=>row[0]==="zeny")?.[3]??0;
  };
  for(const [card,race] of [[4224,"Brute"],[4262,"Plant"],[4265,"Angel"],[4177,"Plant"],[4188,"Brute"],[4195,"Fish"],[4271,"Insect"]]){
    assert.equal(mapCardDrop(card,race,.0099),500);
    assert.equal(mapCardDrop(card,race,.01),0);
    assert.equal(mapCardDrop(card,"Dragon",0),0);
  }
  assert.equal(mapCardDrop(4206,"Brute",.0029),500);
  assert.equal(mapCardDrop(4206,"Brute",.003),0);
  assert.equal(mapCardDrop(4232,"Plant",0),9+20+60);
  assert.ok(mapCardDrop(4282,"Plant",0)>0);
  const marinExtra=(count,rolls)=>{
    const result=[];
    let index=0;
    q.survivorDropMonsterLoot({
      stats:{ext:{renewalLoadout:{cardSpecial:{marinCount:count}}}},
      dropPickup:(...drop)=>result.push(drop),
    },{x:0,y:0,def:{id:"poring"}},{Drops:[],MvpDrops:[]},()=>rolls[index++]??1);
    return result.filter(drop=>drop[0]==="zeny").reduce((sum,drop)=>sum+drop[3],0);
  };
  assert.equal(marinExtra(0,[0,0]),0);
  assert.equal(marinExtra(1,[.1999,.0009]),423);
  assert.equal(marinExtra(1,[.2,.001]),0);
  assert.equal(marinExtra(1,[.1999,.001]),3);
  assert.equal(marinExtra(1,[.2,.0009]),420);
  assert.equal(marinExtra(2,[.3999,.0019]),423);
  assert.equal(marinExtra(2,[.4,.002]),0);

  const crampExtra=(cramp,rolls)=>{
    const result=[];
    let index=0;
    q.survivorDropMonsterLoot({
      stats:{ext:{renewalLoadout:{cardSpecial:{cramp}}}},
      dropPickup:(...drop)=>result.push(drop),
    },{x:0,y:0,def:{id:"poring"}},{Drops:[],MvpDrops:[]},()=>rolls[index++]??1);
    return [result[0]?.[3]??0,index];
  };
  assert.deepEqual(crampExtra(false,[0,0]),[0,0]);
  assert.deepEqual(crampExtra(true,[.03,0]),[0,1]);
  assert.deepEqual(crampExtra(true,[.0299,0]),[1,2]);
  assert.deepEqual(crampExtra(true,[.0299,.5]),[251,2]);
  assert.deepEqual(crampExtra(true,[.0299,.9999]),[500,2]);

  const manifest=json("manifest.json");
  const mapping=JSON.parse(readFileSync(new URL("./survivor-renewal-monster-map.json",import.meta.url),"utf8")).mapping;
  const items=JSON.parse(readFileSync(new URL("./survivor-renewal-drop-items.json",import.meta.url),"utf8")).items;
  assert.equal(q.survivorMonsterCatalog[1041].Int,1);
  const openEnemies=new Set();
  for(const [region,base] of Object.entries(q.pt)){
    if(!q.supportsTimedSoloExpedition(base))continue;
    const expedition=q.survivorExpeditionBase(base,region);
    for(const wave of expedition.waves)for(const id of wave.pool)openEnemies.add(id);
    for(const boss of expedition.bosses)openEnemies.add(boss.id);
    for(const map of q.survivorReadyMaps(region)){
      for(const row of map.monsters)openEnemies.add(row.id);
      const hasZeny=!map.id.startsWith("bio_adv_")&&map.monsters.some(({id})=>catalog[mapping[id]].Drops?.some(({Item,Rate})=>
        Rate>0&&items[Item]?.category==="zeny"&&items[Item].npcSell>0));
      const source={sourceId:map.id};
      let seconds=0;
      const game={zeny:0,script:{survivorExpeditionVersion:1,survivorExpedition:source},
        scriptSecs:()=>seconds,dropPickup(){}};
      const enemy={def:{id:map.monsters[0].id},x:0,y:0};
      const kill=()=>q.survivorDropMonsterLoot(game,enemy,catalog[mapping[enemy.def.id]],()=>.99999999);
      kill();
      assert.equal(game.zeny,hasZeny?0:2500,map.id);
      if(map.id.startsWith("bio_adv_")){
        const ids=[301000+Number(map.id.slice(-2)),301061,301062];
        for(const {id} of map.monsters)assert.deepEqual(q.survivorDropPreview(id,map.id).cards,ids);
      }
      if(map.id==="shadow_only"){
        const roll=(...seq)=>{
          const run={...game,raidDrops:[]};
          q.survivorDropMonsterLoot(run,enemy,catalog[mapping[enemy.def.id]],()=>seq.shift()??.999999);
          return run.raidDrops;
        };
        assert.deepEqual(roll(.001,.001),[]);
        assert.deepEqual(roll(.001,0),[1001253]);
        assert.deepEqual(roll(0,0,0),[24339,1001253]);
        for(const {id} of map.monsters){
          const mob=catalog[mapping[id]],pool=mob.FrontierWeapons??[];
          const pickups=[],run={...game,raidDrops:[],dropPickup(...args){pickups.push(args)}};
          q.survivorDropMonsterLoot(run,{...enemy,def:{id}},mob,()=>0);
          assert.deepEqual(run.raidDrops,[24339,1001253]);
          assert.ok(!pickups.some(([type])=>type==="loot"),id);
          for(const weapon of pool){
            assert.ok(!q.survivorDropPreview(id,map.id).equipment.includes(weapon));
            assert.ok(q.survivorDropPreview(id,"ch1zero1").equipment.includes(weapon));
          }
          const originalRandom=Math.random;
          let offline;
          try{
            Math.random=()=>0;
            offline=q.survivorOfflineRun({stage:region,source,time:600,rolls:[{counts:{[id]:1},zenyMult:1}]});
          }finally{Math.random=originalRandom}
          assert.deepEqual(offline.loot,[]);
          assert.deepEqual(offline.raidDrops,run.raidDrops);
          for(const limit of [4,5]){
            const result={stage:region,loot:offline.loot,raidDrops:offline.raidDrops,cards:[]};
            const actor={id:"test"};
            assert.equal(q.survivorSalePlan(actor,result,{limit,wallet:{}}).count,0);
            assert.deepEqual(q.survivorSettleMvpCards(actor,result,{}).raidMaterials,{24339:1,1001253:1});
          }
        }
      }
      if(!hasZeny){
        const bonusRun={...game,stats:{zenyMult:1.2}};
        const pay=()=>q.survivorDropMonsterLoot(bonusRun,enemy,catalog[mapping[enemy.def.id]],()=>.99999999);
        seconds=300;
        q.survivorTrackZeny(bonusRun);
        pay();
        assert.equal(q.runZenyIncome(bonusRun),750000,map.id);
        seconds=450;
        bonusRun.stats.zenyMult=1.4;
        q.survivorTrackZeny(bonusRun);
        seconds=500;
        q.survivorTrackZeny(bonusRun);
        bonusRun.zeny-=100000;
        seconds=600;
        pay();pay();
        assert.equal(q.runZenyIncome(bonusRun),1725000,map.id);
        assert.equal(bonusRun.zeny,1625000,map.id);
        const template={source,time:680,rolls:[],survivorZenyClock:bonusRun.survivorZenyClock};
        assert.equal(q.survivorOfflineRun(template).zeny,1725000,map.id);
      }
      seconds=300;
      kill();
      assert.equal(game.zeny,hasZeny?0:750000,map.id);
      if(!hasZeny)game.zeny-=100000;
      kill();
      assert.equal(game.zeny,hasZeny?0:650000,map.id);
      seconds=600;
      kill();
      seconds=680;
      kill();
      assert.equal(game.zeny,hasZeny?0:1400000,map.id);
      assert.equal(q.runZenyIncome(game),hasZeny?0:1500000,map.id);
      assert.equal(q.survivorOfflineRun({source,time:600,rolls:[]}).zeny,hasZeny?0:1500000,map.id);
      for(const id of [...map.bosses,...map.mvps])openEnemies.add(id);
    }
  }
  const openCards=new Set(), fallbackCards=new Set(), missing=[], withoutMapping=[];
  const equipmentSources = new Map();
  const availableEquipment = new Set();
  for(const nativeId of openEnemies){
    const reward=q.expMonster(nativeId,catalog,mapping);
    assert.ok(reward?.Level>0&&reward.BaseExp>=0&&reward.JobExp>=0,"Missing XP "+nativeId);
    const ledger=new q.Iw({job:"mage",level:reward.Level});
    q.survivorMonsterExperience({charExp:ledger,stats:{ext:{}}},{def:q.Xe[nativeId]});
    assert.equal(ledger.base,5*(reward.BaseExp+reward.MvpExp),nativeId);
    assert.equal(ledger.job,5*reward.JobExp,nativeId);
    const original=catalog[mapping[nativeId]];
    let cardIds, available;
    if(original){
      cardIds=(original.Drops??[]).map(drop=>items[drop.Item]).filter(item=>item?.category==="card").map(card=>card.Id);
      pickups.length=0;
      q.survivorDropMonsterLoot({dropPickup:(...drop)=>pickups.push(drop)},
        {x:0,y:0,def:{id:nativeId}},original,()=>0);
      available=new Set(pickups.filter(drop=>drop[0]==="card").map(drop=>drop[4]));
      const weaponPool=original.MineWeapons??original.FrontierWeapons??original.DepthWeapons;
      if(weaponPool){
        for(const [i,key] of weaponPool.entries()){
          let roll=0;
          const rng=()=>[0,(i+.5)/weaponPool.length][roll++]??.999999;
          const picked=[];
          q.survivorDropMonsterLoot({dropPickup:(...d)=>picked.push(d)},{x:0,y:0,def:{id:nativeId}},original,rng);
          assert.deepEqual(picked.filter(d=>d[0]==="loot").map(d=>d[4]),[key]);
          pickups.push(...picked);
          equipmentSources.set(key,new Set([nativeId]));
        }
      }
      // A shared equipment roll only emits one weapon, even with guaranteed drops.
      for(const drop of original.Drops)if(drop.EquipmentPool){
        for(const [i,key] of drop.EquipmentPool.entries()){
          let roll=0;
          const picked=[];
          const rng=()=>roll++===0?0:(i+.5)/drop.EquipmentPool.length;
          q.survivorDropMonsterLoot({dropPickup:(...d)=>picked.push(d)},{x:0,y:0,def:{id:nativeId}},{...original,Drops:[drop],MvpDrops:[]},rng);
          assert.deepEqual(picked.filter(d=>d[0]==="loot").map(d=>d[4]),[key]);
          pickups.push(...picked);
          if(!equipmentSources.has(key))equipmentSources.set(key,new Set());
          equipmentSources.get(key).add(nativeId);
        }
      }
      assert.deepEqual(new Set(q.survivorDropPreview(nativeId).equipment),new Set(pickups.filter(d=>d[0]==="loot").map(d=>d[4])),nativeId);
      for (const drop of [...original.Drops,...original.MvpDrops]) {
        const item = items[drop.Item];
        if (item?.category !== "equipment" || !(drop.Rate > 0)) continue;
        if (!equipmentSources.has(item.Id)) equipmentSources.set(item.Id, new Set());
        equipmentSources.get(item.Id).add(nativeId);
      }
      for (const pickup of pickups) {
        if (pickup[0] === "loot") availableEquipment.add(pickup[4]);
      }
    }else{
      const cardId=q.survivorOpenMapCardId(nativeId);
      cardIds=cardId?[cardId]:[];
      available=new Set(cardIds.filter(id=>q.Zt[id]));
      if(!cardIds.length)withoutMapping.push(nativeId);
      for(const id of cardIds)fallbackCards.add(id);
    }
    for(const id of cardIds){
      openCards.add(id);
      const entry = manifest.cards[id];
      assert.match(entry?.name ?? "", /\p{Script=Han}/u, `Missing TWRO name for open card ${id}`);
      assert.ok(entry?.description?.some(line => /\p{Script=Han}/u.test(line)) ||
        entry?.description?.length && entry.description.every(line => /^(?:MDEF|DEF|ATK|MATK|HP|SP) [+-]\d+%?。?$/.test(line)),
        `Missing TWRO description for open card ${id}`);
      const art=entry?.image;
      if(!available.has(id)||!art||!existsSync(new URL(art,prefix)))missing.push(nativeId+":"+id);
    }
  }
  console.log("Open expedition cards:",openCards.size,"from",openEnemies.size,"enemies; legacy drop table:",fallbackCards.size,
    "unmapped without a native card:",withoutMapping.join(",")||"none");
  const vagueCards=[...openCards].filter(id=>manifest.cards[id].description.some(
    line=>line.includes("其他效果依目前已實裝的戰鬥規則生效")));
  assert.deepEqual(vagueCards,[],"Open cards need specific descriptions");
  const cardText=id=>manifest.cards[id].description.join(" ");
  assert.match(cardText(4077),/變動詠唱時間 \+25%/);
  assert.match(cardText(4212),/2%.*狂擊 Lv\.1.*5 格.*殭屍.*\+100%/);
  assert.match(cardText(4221),/昆蟲.*\+20%.*昆蟲.*經驗值 \+10%/);
  assert.match(cardText(4524),/力量 \+2.*劍士系.*精煉 3 級.*力量 \+1/);
  assert.deepEqual(missing,[], "Missing card drops or images in open expeditions");
  const missingEquipment = [];
  for (const [id, enemies] of [...equipmentSources].sort(([a], [b]) => a - b)) {
    const art = manifest.items[id]?.icon;
    const drops = availableEquipment.has(id);
    const hasImage = !!art && existsSync(new URL(art, prefix));
    if (!drops || !hasImage) {
      missingEquipment.push({id, enemies: [...enemies].sort(), drops, hasImage});
    }
  }
  console.log("Open expedition equipment:", equipmentSources.size,
    "with both a drop and image:", equipmentSources.size - missingEquipment.length);
  assert.deepEqual(missingEquipment,[],"Missing equipment drops or artwork");
  {
    const starters=new Set([1101,1201,1301,1501,1601,1701,13101]);
    const forms=[...firstJobs,...Object.keys(secondParents)].map(form=>q.survivorPreviewCharacter(form));
    for(const job of Object.keys(paceRoutes).filter(j=>secondParents[j]&&j!=="star_gladiator"))
      forms.push({...q.survivorPreviewCharacter(job),advanced:true,rebirthJob:job,rebirths:1});
    for(const [job,tiers] of Object.entries(paceRoutes))for(const upperJob of tiers)
      forms.push(paceCharacter(q,job,upperJob));
    let checked=0;
    for(const id of new Set([...equipmentSources.keys(),...starters])){
      if(missingEquipment.some(row=>row.id===id))continue;
      const def=q.Ae[id], minimum=starters.has(id)?1:q.survivorOriginalEquipment[id].EquipLevelMin??1;
      const wearer=forms.find(c=>q.Ao({...c,level:999},def));
      const original=q.survivorOriginalEquipment[id]??{};
      const locked=original.WeaponLevel===5&&original.Jobs&&!Object.keys(original.Jobs).some(job=>["Druid","Knight","Crusader","Rogue","Assassin","Hunter","Alchemist","Monk","Wizard","StarGladiator","BardDancer","SuperNovice","KagerouOboro","Ninja","Priest","Sage","Blacksmith","Bard","Dancer","Gunslinger","Rebellion","Summoner","Spirit_Handler","SoulLinker","Soul_Reaper","Soul_Ascetic"].includes(job))||original.Classes?.All_Third&&!original.Classes.Normal&&original.Jobs&&!Object.keys(original.Jobs).some(job=>["All","Knight","Crusader","Rogue","Assassin","Hunter","Alchemist","Monk","Wizard","StarGladiator","BardDancer","SuperNovice","KagerouOboro","Ninja","Priest","Sage","Blacksmith","Bard","Dancer","Gunslinger","Rebellion","Summoner","Spirit_Handler","SoulLinker","Soul_Reaper","Soul_Ascetic"].includes(job));
      if(locked){
        assert.equal(wearer,undefined,"unavailable job bypass "+id);continue;
      }
      assert.ok(wearer,"No eligible class for "+id+" "+JSON.stringify([def.jobs,original.Jobs,forms.filter(x=>def.jobs?.includes(x.job)).map(x=>[x.job,x.upperJob,q.survivorEquipReason({...x,level:999},def)])]));
      assert.ok(q.Ao({...wearer,level:minimum},def),"Minimum level rejected for "+id);
      if(minimum>1){
        const low={...wearer,level:minimum-1};
        assert.ok(!q.Ao(low,def),"Level bypass for "+id);
        assert.equal(q.survivorEquipReason(low,def),"角色等級需達 "+minimum+" 級。");
      }
      checked++;
    }
    for(const [id,job] of [[1648,"wizard"],[2004,"wizard"],[2005,"monk"],[1544,"monk"],[1825,"monk"],[1285,"assassin"],[1387,"knight"],[1422,"knight"],[1484,"knight"],[2147,"rogue"],[13035,"assassin"],[15013,"knight"],[16000,"knight"]]){
      const c={...q.survivorPreviewCharacter(job),level:200,advanced:true,rebirthJob:job,rebirths:1};
      assert.equal(q.Ao({...c,advanced:false},q.Ae[id]),false,"ordinary job bypass "+id);
      assert.ok(q.Ao(c,q.Ae[id]),"advanced job blocked "+id);
      assert.ok(q.Ao({...c,upperJob:paceRoutes[job][1]},q.Ae[id]),"fourth job blocked "+id);
    }
    assert.equal(q.survivorHeadLabel(q.Ae[5367]),"頭上中下");
    console.log("Checked equipment level requirements including starter weapons:",checked);
  }
  {
    for(const def of Object.values(q.Ae)){
      const original=q.survivorOriginalEquipment[def.id];
      // 22847 is a retired story reward with no Renewal equipment record.
      const slots=original?original.Slots??0:def.id===22847?0:manifest.items[def.id].slots;
      if(manifest.items[def.id])assert.equal(manifest.items[def.id].slots,slots,"displayed slots "+def.id);
      assert.equal(def.cardSlots,slots,"R slots "+def.id);
      for(let quality=0;quality<=5;quality++)
        assert.equal(q.ig(def.id,quality),slots,"R slots "+def.id+" quality "+quality);
    }
    const legacyGear={inventory:[
      {itemId:2302,quality:4,cards:[4008,4008]},
      {itemId:2302,quality:4,cards:[null,4008]},
      {itemId:1256,quality:4,cards:[4005,null,4005,null]},
      {itemId:1102,quality:0,cards:[]}
    ],cards:{4008:2}};
    assert.equal(q.XI(legacyGear),true);
    assert.deepEqual(legacyGear.inventory.map(item=>item.cards),[[4008],[4008],[],[null,null,null,null]]);
    assert.deepEqual(legacyGear.cards,{4008:3,4005:2});
    assert.equal(q.XI(legacyGear),false);
    console.log("RENEWAL_SOCKETS_OK",Object.keys(q.Ae).length,"items x 6 qualities");
    const gear=(id,uid=String(id))=>({itemId:id,uid,quality:2,refine:0,cards:Array(q.ig(id,2)).fill(null)});
    const c=q.survivorPreviewCharacter("swordsman");
    c.level=65;c.equipped={};c.cards={};
    c.inventory=[5053,2262,5007,1102,1363].map(id=>gear(id));
    c.inventory.push(...[2297,5087,2264].map(id=>gear(id)));
    assert.equal(q.survivorHeadLabel(q.Ae[2297]),"頭中下");
    assert.match(manifest.items[2297].description[0],/^頭中下/);
    for(const id of ["2297","5087"]){
      q.X5(c,"2262");q.X5(c,id);
      assert.deepEqual(Object.values(c.equipped),[id]);
      assert.equal(q.survivorOccupiedHead(c,id==="2297"?"head_mid":"head_low"),"頭中下占用");
      assert.deepEqual(q.K5(c).ext.renewalLoadout.equipmentIds,[Number(id)]);
      q.X5(c,"2262");assert.deepEqual(c.equipped,{head_low:"2262"});
    }
    q.X5(c,"5087");q.X5(c,"2297");assert.deepEqual(Object.values(c.equipped),["2297"]);
    q.X5(c,"2264");assert.deepEqual(c.equipped,{head_top:"2264"});
    q.hI(c,"head_top");
    const plain=q.K5(c).str;
    q.X5(c,"2262");
    assert.equal(c.equipped.head_low,"2262");
    q.X5(c,"5053");
    assert.deepEqual(c.equipped,{head_top:"5053"});
    assert.equal(q.K5(c).str,plain+2);
    assert.deepEqual(q.K5(c).ext.renewalLoadout.equipmentIds,[5053]);
    q.X5(c,"2262");
    assert.deepEqual(c.equipped,{head_low:"2262"});
    q.X5(c,"5053");q.X5(c,"5007");
    assert.deepEqual(c.equipped,{head_top:"5007"});
    q.X5(c,"5053");q.hI(c,"head_top");
    assert.deepEqual(c.equipped,{});
    assert.equal(q.K5(c).str,plain);
    const handlerIds=new Set(["survivor-frontier","survivor-depth-gear"].flatMap(file=>JSON.parse(readFileSync(new URL("./"+file+".json",import.meta.url))).filter(row=>row.upper==="spirit_handler").map(row=>row.id)));
    const summonerGear=Object.values(q.survivorOriginalEquipment).filter(row=>row.Jobs?.Summoner||row.Jobs?.Spirit_Handler);
    assert.ok(summonerGear.some(row=>row.Id===28380));
    for(const {Id:id} of summonerGear){
      const def=q.Ae[id];
      assert.ok(def?.jobs,"missing job restriction "+id);
      if(handlerIds.has(id)||!q.survivorOriginalEquipment[id].Jobs.Summoner){
        assert.deepEqual(q.survivorGearJobNames(def),["魂靈師"],String(id));
        assert.ok(!q.Ao({...q.survivorPreviewCharacter("summoner"),level:285},def));
        assert.ok(q.Ao({...paceCharacter(q,"summoner","spirit_handler"),level:285},def));
        continue;
      }
      assert.deepEqual(q.survivorGearJobNames(def),[q.survivorOriginalEquipment[id].Jobs.Summoner?"召喚師系":"魂靈師"]);
      assert.equal(q.survivorEquipReason({job:"swordsman",level:250},def),q.survivorOriginalEquipment[id].Jobs.Summoner?"需召喚師系":"需魂靈師");
      assert.ok(manifest.items[id].description.some(s=>s.includes("限召喚師系")),String(id));
      if(wiki.gear[id])assert.ok(wiki.gear[id].desc.some(s=>s.includes("限召喚師系")),String(id));
    }
    for(const [job,info] of Object.entries(wiki.classes)){
      if(!info.gate)assert.deepEqual(q.survivorGearJobNames({jobs:[job]}),[info.name],job);
    }
    assert.deepEqual(q.survivorGearJobNames({jobs:["swordsman"]}),["劍士"]);
    assert.deepEqual(q.survivorGearJobNames({jobs:["unknown","unknown"]}),["未開放職業"]);
    assert.equal(wiki.gear[28380].sockets,1);
    assert.ok(wiki.gear[28380].desc.includes("不可精煉。"));
    assert.ok(wiki.gear[28380].desc.some(s=>/完全迴避\s*\+5/.test(s)));
    console.log("Summoner-only equipment checked",summonerGear.length);
    const openGear=[...equipmentSources.keys()].filter(id=>availableEquipment.has(id));
    for(const id of openGear){
      const def=q.Ae[id],row=q.survivorOriginalEquipment[id],entry=manifest.items[id];
      if(id===13169)assert.equal(entry.name,"THUNDER-P");else assert.match(entry.name,/\p{Script=Han}/u);
      assert.equal(entry.description.includes("不可精煉。"),!q.au(def),"Refinement description "+id);
      if(!row.Refineable){
        const item=gear(id);
        assert.equal(q.au(q.Ae[item.itemId]),null,"Refine blocked "+id);
        assert.equal(item.refine,0);
      }
    }
    for(const [id,pattern] of [
      [1131,/10%.*自動詠唱冰箭術.*5%.*敵人冰凍.*1%.*自己冰凍/],
      [1133,/10%.*自動詠唱火箭術/],[1256,/5%.*敵人冰凍/],[1258,/5%.*敵人沉默/],
      [1477,/近距離物理.*50 HP.*10%.*自己混亂/],[1558,/妖道.*150%/],
      [1648,/智力 \+2.*靈巧 \+1.*龍知識 Lv\.5.*智力 \+3/],[13046,/背刺傷害 \+15%.*10%.*出血/]
    ])assert.match(manifest.items[id].description.join(" "),pattern,"Missing effect "+id);
    // Compare otherwise identical characters. Ignore item/card identifiers, which
    // change even when the effect is disabled. Event-only scripts have separate tests.
    const forms=[...firstJobs,...Object.keys(secondParents)].map(form=>q.survivorPreviewCharacter(form));
    for(const job of Object.keys(paceRoutes).filter(j=>secondParents[j]&&j!=="star_gladiator"))
      forms.push({...q.survivorPreviewCharacter(job),advanced:true,rebirthJob:job,rebirths:1});
    for(const [job,tiers] of Object.entries(paceRoutes))for(const upperJob of tiers)
      forms.push(paceCharacter(q,job,upperJob));
    const snapshot=character=>{
      const stats=q.K5(character);
      const {equipmentIds,cardIds,resolvedCards,mainWeapon,offhandWeapon,...loadout}=stats.ext.renewalLoadout;
      return structuredClone({loadout,stats:["str","agi","vit","int","dex","luk","atk","def","flee","maxHp","critChance"].map(k=>stats[k])});
    };
    // Walk the public catalog, including items outside ordinary monster drops.
    if(process.env.SURVIVOR_GEAR_AUDIT){
      const report=[],failures=[];
      const candidates=forms.map(c=>({...c,level:285,jobLevel:60}));
      for(const [key,entry] of Object.entries(wiki.gear)){
        const id=Number(key),def=q.Ae[id],row=q.survivorOriginalEquipment[id];
        const rec={id,name:entry.name,steps:0,grades:[],changes:[]};
        report.push(rec);
        try{
          assert.ok(def,'no client equipment definition');
          const eligible=candidates.find(c=>q.Ao(c,def));
          assert.ok(eligible,'no eligible class in fixture');
          const c=structuredClone(eligible),item=gear(id);
          c.inventory=[item];c.equipped={};
          rec.job=c.upperJob||c.job;
          const read=()=>{
            const stats=q.K5(c);
            for(const k of ['str','agi','vit','int','dex','luk','atk','def','flee','maxHp','critChance'])
              assert.ok(Number.isFinite(stats[k]),k+' not finite');
            return stats.ext.renewalDerived;
          };
          const initial=snapshot(c);
          const slot=def.slot==='acc'?(row?.Locations?.Right_Accessory?'acc2':'acc1'):def.slot;
          q.X5(c,item.uid,slot);
          assert.ok(Object.values(c.equipped).includes(item.uid),'equip failed');
          let previous;
          for(let refine=0;refine<=(q.au(def)?20:0);refine++){
            item.refine=refine;
            const current=read();
            if(refine&&!isDeepStrictEqual(current,previous))rec.changes.push(refine);
            previous=current;rec.steps++;
          }
          if(entry.gradable)for(const grade of ['D','C','B','A']){
            item.equipmentGrade=grade;
            read();rec.grades.push(grade);
          }
          c.equipped={};
          assert.ok(isDeepStrictEqual(initial,snapshot(c)),'unequip residue');
        }catch(error){
          rec.failure=error.message.slice(0,150);failures.push(id);
        }
      }
      writeFileSync(process.env.SURVIVOR_GEAR_AUDIT,JSON.stringify(report));
      console.log('CATALOG_GEAR',report.length,report.reduce((n,x)=>n+x.steps,0));
      assert.deepEqual(failures,[], 'Equipment checks failed, see SURVIVOR_GEAR_AUDIT report');
    }
    for(const [job,tier,id,stones,skills] of [
      ["summoner",undefined,550090,[311261,313821],{SU_CN_METEOR:80,SH_HYUN_ROK_SPIRIT_POWER:35}],
      ["summoner","spirit_handler",550090,[311263,311331],{SU_PICKYPECK:100,SH_CHUL_HO_SONIC_CLAW:35}],
      ["soul_linker","soul_reaper",640034,[311248,311317],{SP_SWHOO:100,SOA_TALISMAN_OF_WHITE_TIGER:35}],
      ["soul_linker","soul_ascetic",550089,[311247,311316],{SP_SPA:100,SOA_TALISMAN_OF_BLUE_DRAGON:35}],
      ["summoner",undefined,550006,[],{SU_CN_METEOR:35,SU_PICKYPECK:35}],
      ["summoner","spirit_handler",550091,[],{SU_CN_METEOR:70,SU_PICKYPECK:70,SH_HYUN_ROKS_BREEZE:60,SH_HOGOGONG_STRIKE:60}]
    ]){
      const w={...gear(id),refine:12};
      if(id===550091)w.equipmentGrade="A";
      if(stones.length)w.enchantments=[...stones,null];
      const c={...paceCharacter(q,job,tier),level:285,equipped:{},inventory:[w]};
      assert.ok(q.Ao(c,q.Ae[id]),job+" "+id);
      q.X5(c,w.uid,"weapon");
      assert.equal(c.equipped.weapon,w.uid);
      const sw=q.K5(c).ext.renewalLoadout.skillWeapons;
      for(const [key,value] of Object.entries(skills))assert.equal(sw.skills[key],value,id+" "+key);
      if(stones[0]===311261)assert.equal(sw.cooldowns.SU_CN_METEOR,-1500);
    }
    console.log("SPIRIT_SNOW_AND_MINE_OK");
    const expandedMine=JSON.parse(readFileSync(new URL("./survivor-mine-weapons.json",import.meta.url)));
    for(const [job,ids] of Object.entries({
      hyper_novice:[500007,500044,550055],trouvere:[1984,26200,26215,580005,580028,580034,700009],
      shinkiro:[13313,13332,13346,28721,510050,510052,650019,650029],
      shiranui:[13313,13332,13346,28721,510050,510052,650019,650029]
    })){
      for(const id of ids){
        const c=structuredClone(forms.find(x=>x.upperJob===job));
        Object.assign(c,{level:275,jobLevel:60,equipped:{},inventory:[]});
        const w=gear(id);w.refine=12;c.inventory.push(w);
        assert.ok(q.Ao(c,q.Ae[id]),job+" denied "+id);
        q.X5(c,w.uid,"weapon");
        assert.equal(c.equipped.weapon,w.uid,job+" equip "+id);
        const fx=q.survivorRenewalLoadout(c).skillWeapons;
        for(const [min,grade,type,target] of expandedMine[id]?.effects??[]){
          if(min>12||grade||type!=="SkillAtk")continue;
          assert.ok(fx.skills[target]>0,job+" "+id+" "+target);
        }
      }
    }
    for(const upperJob of ["kagerou","oboro","shinkiro","shiranui"]){
      const c=structuredClone(forms.find(x=>x.upperJob===upperJob));
      Object.assign(c,{level:200,jobLevel:50,equipped:{},inventory:[gear(1201,"main"),gear(1201,"off")]});
      q.X5(c,"main","weapon");q.X5(c,"off","shield");
      assert.equal(c.equipped.shield,"off",upperJob);
      assert.equal(q.survivorRenewalLoadout(c).dualWield,true);
    }
    console.log("EXPANDED_EQUIP_OK");
    const advancedGear=JSON.parse(readFileSync(new URL("./survivor-depth-gear.json",import.meta.url))).filter(t=>t.series==="bio");
    assert.equal(advancedGear.length,20);
    for(const weapon of advancedGear){
      for(const job of weapon.upper==="shinkiro"?["shinkiro","shiranui"]:[weapon.upper]){
        const c={...structuredClone(forms.find(x=>x.upperJob===job)),level:265,jobLevel:60,equipped:{},inventory:[]};
        const def=q.Ae[weapon.id],label=job+" "+weapon.id;
        assert.ok(q.Ao(c,def),label);
        assert.ok(!q.Ao({...c,level:264},def),label);
        assert.ok(!q.Ao({...c,upperJob:null},def),label);
        assert.equal(wiki.gear[weapon.id].frontierFrom,weapon.fromId);
        const item=Object.assign(gear(weapon.id),{equipmentGrade:"A",refine:12});
        assert.equal(item.cards.length,weapon.sockets,label);
        c.inventory.push(item);q.X5(c,item.uid,"weapon");assert.equal(c.equipped.weapon,item.uid,label);
        const ctx=q.survivorRenewalLoadout(c);
        assert.equal(ctx.capsuleProcs.bio.id,weapon.id,label);
        if(weapon.id===540153){
          for(const key of ["MG_FIREBOLT","MG_COLDBOLT","MG_LIGHTNINGBOLT"]){
            const s=Object.values(q.survivorRenewal).find(v=>v.key===key);
            const cast=skillWeapons=>q.survivorFixedCastMs({stats:{ext:{renewalLoadout:{skillWeapons}}}},s,5);
            assert.equal(cast(ctx.skillWeapons)-cast({}),2500,key);
            assert.equal(ctx.skillWeapons.skills[key],150,key);
          }
          for(const key of ["EM_BURNING_FLAME","EM_FROZEN_HAIL","EM_STORM_RISE","EM_TERRA_BURST","EM_VENOM_BOMBARD"])
            assert.equal(ctx.skillWeapons.skills[key],78,key);
        }
        for(const [path] of weapon.effects.filter(([p,v,g,cond])=>p.startsWith("extra.skills.")&&(!cond||["min","refine"].includes(cond)))){
          const key=path.split(".").at(-1);
          assert.ok(ctx.skillWeapons.skills[key]>0,label+" "+key);
          assert.ok(Object.values(q.survivorRenewal).some(skill=>skill.key===key),label+" missing skill "+key);
        }
      }
    }
    console.log("BIO_EQUIPMENT_OK");
    const radiant=JSON.parse(readFileSync(new URL("./survivor-depth-gear.json",import.meta.url))).filter(t=>["radiance","sky"].includes(t.series));
    for(const weapon of radiant.filter(t=>t.subtype&&t.id!==510235)){
      for(const job of weapon.upper==="shinkiro"?["shinkiro","shiranui"]:[weapon.upper]){
        const c=structuredClone(forms.find(x=>x.upperJob===job));
        Object.assign(c,{level:240,jobLevel:60,equipped:{},inventory:[]});
        const wear=(id,slot)=>{
          const def=q.Ae[id],label=job+" "+id;
          assert.ok(q.Ao(c,def),label);
          assert.ok(!q.Ao({...c,level:239},def),label);
          assert.ok(!q.Ao({...c,upperJob:null},def),label);
          assert.ok(wiki.gear[id].capsule,label);
          const item=Object.assign(gear(id),{equipmentGrade:"A",refine:12});
          assert.equal(item.cards.length,radiant.find(t=>t.id===id).sockets,label);
          c.inventory.push(item);q.X5(c,item.uid,slot);assert.equal(c.equipped[slot],item.uid,label);
        };
        wear(weapon.crown,"head_top");wear(weapon.id,"weapon");
        if(weapon.id===510234)wear(510235,"shield");
        const ctx=q.survivorRenewalLoadout(c);
        for(const item of c.inventory)assert.ok(ctx.equipmentIds.includes(item.itemId),job+" "+item.itemId);
        for(const [path] of weapon.effects.filter(([path])=>path.startsWith("extra.skills."))){
          const key=path.split(".").at(-1);
          assert.ok(ctx.skillWeapons.skills[key]>=(weapon.series==="sky"?21:50),job+" "+key+" "+ctx.skillWeapons.skills[key]);
        }
        const type=weapon.matk?"magicDamageSize":"damageSize";
        assert.ok(ctx.affinityRates[type].all>=10,job);
        q.hI(c,"head_top");
        assert.ok(!q.survivorRenewalLoadout(c).equipmentIds.includes(weapon.crown),job);
      }
    }
    {
      const c={...structuredClone(forms.find(x=>x.upperJob==="hyper_novice")),level:240,jobLevel:60,equipped:{},inventory:[],roSkills:{ro_hn_selfstudy_tatics:10}};
      const item=Object.assign(gear(480968),{equipmentGrade:"A",refine:13});
      assert.ok(q.Ao(c,q.Ae[480968]));
      assert.equal(item.cards.length,1);
      c.inventory.push(item);q.X5(c,item.uid,"garment");
      const oil=()=>q.survivorEquipmentGrantedRanks(c,null,false,q.survivorAttackCard).ro_iq_oleum_sanctum;
      assert.equal(oil(),5);
      const ctx=q.survivorRenewalLoadout(c);
      assert.equal(ctx.strategySlide,true);
      assert.equal(ctx.skillWeapons.cooldowns.HN_SHIELD_CHAIN_RUSH,-100);
      q.hI(c,"garment");
      assert.equal(oil(),undefined);
    }
    console.log("RADIANCE_EQUIP_OK");
    // Equip through the client so grade checks, set bonuses and removal use real slots.
    for(const shoeCard of [300457,300458]){
      const c=structuredClone(forms.find(x=>x.upperJob==="abyss_chaser"));
      Object.assign(c,{level:275,equipped:{},inventory:[],cards:{300455:1,[shoeCard]:1}});
      const wear=(slot,tier,refine)=>{
        const id=Object.keys(q.survivorOriginalEquipment).map(Number).find(id=>
          q.Ae[id]?.slot===slot&&q.survivorOriginalEquipment[id][tier[0]]===tier[1]&&q.ig(id,2)&&q.Ao(c,q.Ae[id]));
        assert.ok(id,"canyon fixture "+slot);
        const item=gear(id);item.refine=refine;c.inventory.push(item);q.X5(c,item.uid,slot);
        assert.equal(c.equipped[slot],item.uid);
        return item;
      };
      const weapon=wear("weapon",["WeaponLevel",5],12),boots=wear("shoes",["ArmorLevel",2],10);
      assert.equal(q.vb(c,boots.uid,0,shoeCard),null);
      const before=snapshot(c).loadout.affinityRates;
      assert.equal(q.vb(c,weapon.uid,0,300455),null);
      const after=snapshot(c).loadout.affinityRates;
      for(const k of ["damageSize","magicDamageSize"]){
        assert.equal(after[k].small-(before[k]?.small??0),30);
        assert.equal(after[k].medium-(before[k]?.medium??0),28);
        assert.equal((after[k].large??0)-(before[k]?.large??0),(shoeCard===300457)===(k==="damageSize")?25:0);
      }
      q.Xu(c,weapon.uid,0);
      assert.deepEqual(snapshot(c).loadout.affinityRates,before);
    }
    console.log("COPO_EQUIP_OK");
    for(const [partner,card] of [[4047,27339],[27172,27175]]){
      const hero=q.survivorPreviewCharacter("swordsman");
      Object.assign(hero,{level:99,inventory:[],equipped:{},cards:{[partner]:1,[card]:2}});
      const equip=(slot,count)=>{
        const id=Object.keys(q.survivorOriginalEquipment).map(Number).find(i=>q.Ae[i]?.slot===slot&&q.ig(i,2)>=count&&q.Ao(hero,q.Ae[i]));
        const item=gear(id);hero.inventory.push(item);q.X5(hero,item.uid,slot);
        assert.equal(hero.equipped[slot],item.uid);
        return item;
      };
      const weapon=equip("weapon",3),other=partner===4047?equip("armor",1):weapon;
      const before=snapshot(hero).loadout;
      for(const index of [0,1])assert.equal(q.vb(hero,weapon.uid,index,card),null);
      const slot=other===weapon?2:0;
      const individual=snapshot(hero).loadout;
      assert.equal(q.vb(hero,other.uid,slot,partner),null);
      const pair=snapshot(hero).loadout;
      const size=(load,k)=>(load.affinityRates[k]?.small??0)-(before.affinityRates[k]?.small??0);
      assert.equal(size(pair,"damageSize"),partner===4047?50:30);
      assert.equal(size(pair,"magicDamageSize"),partner===4047?0:30);
      assert.equal((pair.damageRates.atkRate??0)-(individual.damageRates.atkRate??0),partner===4047?10:0);
      q.Xu(hero,other.uid,slot);
      assert.deepEqual(snapshot(hero).loadout.affinityRates,individual.affinityRates);
      assert.deepEqual(snapshot(hero).loadout.damageRates,individual.damageRates);
    }
    console.log("WEAPON_SIZE_SETS_OK");
    // Temple combos must change the live loadout exactly once and disappear on removal.
    for(const [garment,armor] of [[300515,300524],[300515,300525],[300517,300524],[300517,300525],[300521,300529],[300522,300529]]){
      const c=structuredClone(forms.find(x=>x.upperJob==="abyss_chaser"));
      Object.assign(c,{level:275,equipped:{},inventory:[],cards:{[garment]:1,[armor]:1}});
      const wear=slot=>{
        const id=Object.keys(q.survivorOriginalEquipment).map(Number).find(id=>q.Ae[id]?.slot===slot&&q.ig(id,2)&&q.Ao(c,q.Ae[id]));
        assert.ok(id,slot);
        const item=gear(id);item.refine=9;c.inventory.push(item);q.X5(c,item.uid,slot);
        assert.equal(c.equipped[slot],item.uid);return item;
      };
      const coat=wear("armor"),cape=wear("garment");
      assert.equal(q.vb(c,cape.uid,0,garment),null);
      const before=snapshot(c).loadout;
      assert.equal(q.vb(c,coat.uid,0,armor),null);
      const after=snapshot(c).loadout;
      const delta=(group,key)=>(after.affinityRates[group]?.[key]??0)-(before.affinityRates[group]?.[key]??0);
      if(armor===300529){
        assert.equal(delta("magicDamageElement","all"),15);
        for(const key of "fire neutral holy dark ghost wind water earth poison undead".split(" "))
          assert.equal(delta("magicAttackElement",key),("fire neutral holy dark ghost".split(" ").includes(key)===(garment===300521))?15:0);
      }else{
        assert.equal(delta("damageElement","all"),15);
        for(const key of ["meleeDamage","rangedDamage"])
          assert.equal((after.damageRates[key]??0)-(before.damageRates[key]??0),((key==="meleeDamage")===(garment===300515))?15:0);
      }
      q.Xu(c,coat.uid,0);
      assert.deepEqual(snapshot(c).loadout.affinityRates,before.affinityRates);
    }
    {
      const c=structuredClone(forms.find(x=>x.upperJob==="abyss_chaser"));
      Object.assign(c,{level:230,equipped:{},inventory:[],cards:{300565:1}});
      c.stats.str=70;
      const left=gear(490097),right=gear(491101);
      for(const item of [left,right]){
        const owner={inventory:[item],cards:{4647:1}};
        assert.equal(q.vb(owner,item.uid,0,4647),null);
        assert.equal(item.cards[0],4647);
        q.Xu(owner,item.uid,0);
        assert.equal(owner.cards[4647],1);
      }
      let checked=0;
      for(const [key,def] of Object.entries(q.survivorOriginalEquipment)){
        const loc=def.Locations;
        if(!loc?.Left_Accessory&&!loc?.Right_Accessory&&!loc?.Both_Accessory)continue;
        const id=Number(key),item={itemId:id,uid:"probe",cards:[null]};
        for(const [slot,allowed] of [["acc1",!!loc.Left_Accessory],["acc2",!!loc.Right_Accessory]]){
          assert.equal(q.capsuleSlotAllowed({id},slot),!!loc.Both_Accessory||allowed,key);
          assert.equal(q.capsuleCardFits(c,item,slot==="acc1"?300211:300467),allowed,key);
        }
        const label=loc.Left_Accessory?"飾品(左)":loc.Right_Accessory?"飾品(右)":"通用飾品";
        assert.equal(q.survivorSlotLabel(q.Ae[id]),label,key);
        assert.equal(wiki.gear[id].slot,label,key);
        assert.ok(q.gearTooltip({...gear(id),affixes:[]}).includes(label),key+" tooltip");
        assert.ok(q.survivorDropInfo(id,false).meta.startsWith(label),key+" preview");
        assert.ok(q.capsuleCardFits(c,item,4144));
        checked++;
      }
      assert.ok(checked>=108);
      console.log("ACCESSORY_LOCATIONS_OK",checked);
      const universal=gear(490704);
      c.inventory.push(left,right,universal);
      q.X5(c,left.uid,"acc2");q.X5(c,right.uid,"acc1");
      assert.deepEqual(c.equipped,{});
      c.cards[300467]=2;
      assert.match(q.vb(c,universal.uid,0,300467),/通用飾品/);
      assert.match(q.vb(c,left.uid,0,300467),/右飾品/);
      assert.equal(c.cards[300467],2);
      assert.equal(q.vb(c,right.uid,0,300467),null);
      left.cards[0]=300467;
      c.cards[300467]=0;
      assert.ok(q.capsuleReturnWrongCards(c,[c]));
      assert.equal(left.cards[0],null);
      assert.equal(right.cards[0],300467);
      assert.equal(c.cards[300467],1);
      assert.equal(q.capsuleReturnWrongCards(c,[c]),false);
      q.Xu(c,right.uid,0);
      assert.equal(c.cards[300467],2);
      assert.match(q.vb(c,left.uid,0,300565),/右飾品/);
      assert.equal(c.cards[300565],1);
      q.X5(c,right.uid,"acc2");
      assert.equal(c.equipped.acc2,right.uid);
      const before=snapshot(c);
      assert.equal(q.vb(c,right.uid,0,300565),null);
      const after=snapshot(c);
      assert.equal(after.stats[2],before.stats[2]-20);
      assert.ok(after.stats[9]<before.stats[9]);
      q.Xu(c,right.uid,0);
      assert.deepEqual(snapshot(c),before);
    }
    for(const [card,key] of [[300519,"damageSize"],[300520,"magicDamageSize"]]){
      for(const level of [4,5]){
        const c=structuredClone(forms.find(x=>x.upperJob==="abyss_chaser"));
        Object.assign(c,{level:275,equipped:{},inventory:[],cards:{[card]:1,[card-13]:1}});
        const id=Object.keys(q.survivorOriginalEquipment).map(Number).find(i=>q.Ae[i]?.slot==="weapon"&&q.ig(i,2)>=2&&q.Ao(c,q.Ae[i])&&q.survivorOriginalEquipment[i].WeaponLevel===level);
        assert.ok(id,"temple weapon "+level);
        const w=gear(id);c.inventory.push(w);q.X5(c,w.uid,"weapon");
        const before=snapshot(c).loadout.affinityRates[key];
        assert.equal(q.vb(c,w.uid,0,card),null);
        const after=snapshot(c).loadout.affinityRates[key];
        for(const size of ["small","medium","large"])assert.equal((after[size]??0)-(before?.[size]??0),size==="small"?0:level===5?20:10);
        assert.equal(q.vb(c,w.uid,1,card-13),null);
        const both=snapshot(c).loadout.affinityRates[key];
        assert.equal(both.small-(after.small??0),level===5?20:10);
        const special=level===5&&["Bow","2hSword","2hAxe","2hStaff","Katar","2hSpear","Revolver","Rifle","Gatling","Shotgun","Grenade","Huuma"].includes(q.survivorOriginalEquipment[id].SubType);
        assert.equal(both.all-(after.all??0),special?40:15);
      }
    }
    console.log("TEMPLE_EQUIP_OK",6,4);
    for(const card of [300465,300379])for(const r of [9,10,11,12])for(const id of [460114,460115]){
      const c=structuredClone(forms.find(x=>q.Ao({...x,level:275},q.Ae[id])));
      const item=gear(id);item.refine=r;
      Object.assign(c,{level:275,equipped:{},inventory:[item],cards:{[card]:1}});
      q.X5(c,item.uid,"shield");assert.equal(c.equipped.shield,item.uid);
      const before=snapshot(c).loadout;
      assert.equal(q.vb(c,item.uid,0,card),null);
      const after=snapshot(c).loadout;
      const delta=(group,key)=>(after.affinityRates[group]?.[key]??0)-(before.affinityRates[group]?.[key]??0);
      assert.equal(delta("resistSize","all"),card===300465?20:r>=12?25:-25);
      if(card===300465){
        assert.equal(delta("magicDamageElement","holy"),-25);
        assert.equal(delta("damageElement","water"),25);
        assert.equal(after.traits.res-before.traits.res,5*r);
        for(const k of ["meleeDamage","rangedDamage"])assert.equal((after.damageRates[k]??0)-(before.damageRates[k]??0),r>=10?10:0);
      }else{
        assert.equal(delta("resistRace","all"),15);
        for(const k of ["res","mres"])assert.equal(after.traits[k]-before.traits[k],q.survivorOriginalEquipment[id].ArmorLevel===2?50:0);
      }
      q.Xu(c,item.uid,0);assert.deepEqual(snapshot(c).loadout.affinityRates,before.affinityRates);
    }
    console.log("GUARDIAN_SHIELDS_OK");
    const regionalNotes=JSON.parse(readFileSync(new URL("./survivor-regional-gear.json",import.meta.url)));
    assert.equal(Object.keys(regionalNotes).length,77);
    for(const [id,note] of Object.entries(regionalNotes)){
      assert.ok(manifest.items[id].description.includes(note),id);
      assert.ok(wiki.gear[id].desc.includes(note),id);
    }
    {
      const c=paceCharacter(q,"priest","cardinal");
      c.level=285;c.equipped={};
      const book=gear(540081),hat=gear(400537);
      c.inventory=[book,hat];
      const rank=()=>q.survivorEquipmentGrantedRanks(c,null,false,q.survivorAttackCard).ro_abc_unlucky_rush;
      for(const item of c.inventory){
        item.equipmentGrade="A";
        q.X5(c,item.uid,q.Ae[item.itemId].slot);
      }
      assert.equal(rank(),3);
      hat.equipmentGrade="B";assert.equal(rank(),undefined);
      hat.equipmentGrade="A";assert.equal(rank(),3);
      delete c.equipped[q.Ae[540081].slot];assert.equal(rank(),undefined);
    }
    const unchanged=[];
    let scripts=0;
    function compareEffect(id,card){
      const def=q.Ae[id],row=card?q.survivorOriginalCards[card]:q.survivorOriginalEquipment[id];
      if(!row?.Script)return;
      const regional=!card&&Object.hasOwn(regionalNotes,id);
      const character=structuredClone(forms.find(c=>(![300242,300243].includes(card)||c.job==='super_novice')&&(![4560,4566,27106].includes(card)||c.job==='bard')&&q.Ao({...c,level:275},def)&&(!regional||![2421,2524].includes(id)||["wizard","hunter","priest","mage","archer","acolyte"].includes(c.job))));
      const item=gear(id);
      if([27106,300915,300916,300930,300931,300932,300450,300246,300244,300377,300442,300443,300531,300533,300472].includes(card))item.refine=12;
      if([27292,27295,27296,27335].includes(card))Object.assign(character.stats,{agi:120,vit:120,luk:120,dex:120});
      if(regional){
        item.refine=def.refineable===false?0:12;
        Object.assign(character.stats,{str:100,agi:100,dex:100});
      }
      if(id===1944){item.refine=9;character.roSkills={ro_ba_musicallesson:10}}
      if([1654,28116,28608,520002,540005,570005].includes(id))item.refine=11;
      if(id===26200){item.refine=9;character.roSkills={ro_wm_lesson:10}}
      character.level=275;character.equipped={};character.inventory=[item];
      function probe(){
        const snap=snapshot(character);
        if(regional){
          const current=q.K5(character);
          snap.derived=current.ext.renewalDerived;
          snap.conditional=current.ext.renewalConditional;
        }
        return snap;
      }
      q.X5(character,item.uid,q.capsuleCardSide(card)??(def.slot==="acc"?(q.survivorOriginalEquipment[id].Locations.Right_Accessory?"acc2":"acc1"):def.slot));
      assert.ok(Object.values(character.equipped).includes(item.uid),"Equip effect fixture "+id);
      let before;
      if(card){
        before=snapshot(character);
        character.cards={[card]:1};
        assert.equal(q.vb(character,item.uid,0,card),null);
      }else{
        const script=row.Script;
        try{row.Script="";before=probe()}finally{row.Script=script}
      }
      if([4636,27106,27182,300099,300100,4534,4610,300078,27020,31023].includes(card)){
        const current=()=>q.K5(character).ext.renewalLoadout;
        const ctx=current(),old=before.loadout;
        const delta=(k,n)=>assert.equal((ctx[k]??0)-(old[k]??0),n,String(card));
        if(card===4610)assert.equal(ctx.cardSpecial.damageCapPercent,40);
        if(card===4534){
          assert.equal(q.survivorEquipmentGrantedRanks(character,null,false,q.survivorAttackCard).ro_wz_waterball,5);
          assert.ok(q.K5(character).maxHp>before.stats[9]);
        }
        if(card===27106){
          delta("otherMatk",180);
          for(const job of ["bard","dancer","hunter"]){
            const stats={matk:0};
            q.survivorApplyOriginalCard(stats,card,8,{job},{refine:8});
            assert.equal(stats.matk,job==="hunter"?0:120);
          }
        }
        if(card===27182||card===300078){
          if(card===27182)delta("equipAtk",30);
          for(const refine of [9,10]){
            item.refine=refine;
            const rows=current().resolvedCards;
            for(const key of card===27182?["RL_AM_BLAST","RL_HAMMER_OF_GOD"]:["RL_FIREDANCE"])
              assert.equal(q.renewalEquipmentSkillDamageRate(rows,key),card===27182&&refine<10?1.3:1.6);
            assert.equal(q.renewalEquipmentSkillDamageRate(rows,"SM_BASH"),1);
          }
        }
        if(card===300099||card===300100){
          const k=card===300099?"normal":"boss";
          assert.equal(ctx.affinityRates.resistClass[k]-(old.affinityRates.resistClass[k]??0),card===300099?20:25);
          assert.equal(ctx.castHeal.receivedHeal-(old.castHeal.receivedHeal??0),card===300099?15:30);
        }
        if(card===4636)assert.equal(ctx.statusRates.resist.freeze,10000);
        if(card===4636||card===31023)assert.equal(ctx.damageRates.matkRate-old.damageRates.matkRate,10);
        if(card===4636||card===27020)assert.equal(ctx.affinityRates.damageClass.all-(old.affinityRates.damageClass.all??0),10);
      }
      if(card===4647)assert.equal(probe().loadout.cardSpecial.killHp,300);
      if(card===300006){
        const ctx=probe().loadout;
        assert.ok(ctx.capsuleProcs.jeweliant);
        let casts=0;
        const g={player:{},stats:{ext:{renewalLoadout:ctx}},schedule(){casts++}};
        for(const [range,roll,proc] of [["ranged",0],["melee",.10],["melee",0,true],["melee",.099]])
          q.survivorEquipmentAutocast(g,{hp:10},{src:"bash",survivorAttackKind:"weapon",survivorWeaponRange:range,survivorEquipmentProc:proc},10,()=>roll);
        assert.equal(casts,1);
        return;
      }
      if(regional){
        const key=({1396:"NC_POWERSWING",13146:"RL_FIREDANCE",28241:"RL_R_TRIP",28242:"RL_BANISHING_BUSTER",28243:"RL_D_TAIL",810000:"RL_HAMMER_OF_GOD",820000:"RL_SLUGSHOT",830001:"RL_FIRE_RAIN"})[id];
        if(key){
         assert.ok(probe().loadout.skillWeapons.skills[key]>0,"regional skill "+id);
         assert.equal(before.loadout.skillWeapons.skills[key],undefined);
        }
      }
      scripts++;
      const grant=({27081:["ro_pa_pressure",4],4357:["ro_lk_berserk",1],4560:["ro_ba_poembragi",10],4566:["ro_dc_fortunekiss",10]})[card];
      if(card!==27081&&isDeepStrictEqual(before,probe()))unchanged.push(card??id);
      if(grant){
        const [skill,level]=grant;
        const rank=()=>q.survivorEquipmentGrantedRanks(character,null,false,card===27081?q.survivorAttackCard:q.survivorAutomaticSupport)[skill];
        if([4560,4566].includes(card)){
          assert.equal(rank(),undefined,skill+" needs a performance weapon");
          const instrument=gear(1908);
          character.inventory.push(instrument);
          q.X5(character,instrument.uid,"weapon");
          assert.equal(character.equipped.weapon,instrument.uid);
        }
        assert.equal(rank(),level,skill);
        q.Xu(character,item.uid,0);
        assert.equal(rank(),undefined,skill);
      }
      if(card>=300000){
        const load=probe().loadout,a=load.affinityRates,d=load.damageRates;
        if(card===300455)for(const key of ["damageSize","magicDamageSize"])
          assert.equal(a[key].small-(before.loadout.affinityRates[key]?.small??0),15+5*Math.floor((item.refine??0)/4));
        if(card===300471){
          for(const k of ["demon","brute"])assert.equal(a.damageRace[k]-(before.loadout.affinityRates.damageRace?.[k]??0),25);
          for(const k of ["dark","water"])assert.equal(a.damageElement[k]-(before.loadout.affinityRates.damageElement?.[k]??0),25);
        }
        if(card===300531)assert.equal(a.magicAttackElement.ghost-(before.loadout.affinityRates.magicAttackElement?.ghost??0),36);
        if(card===300533)assert.equal(load.traits.patk-before.loadout.traits.patk,12);
        if(card===300472){
          assert.equal(load.traits.smatk-before.loadout.traits.smatk>=15,true);
          assert.equal(a.magicDamageClass.boss-(before.loadout.affinityRates.magicDamageClass?.boss??0),40);
        }
        if(card===300151){assert.equal(d.rangedDamage-before.loadout.damageRates.rangedDamage,25);assert.equal(load.capsulePerfectHit,5)}
        if(card===300014){assert.equal(load.cardSpecial.ingrid,1);assert.equal(d.atkRate,-15)}
        if(card===300013)assert.equal(d.atkRate,30);
        if(card===300377){assert.equal(load.traits.patk-before.loadout.traits.patk,8);assert.equal(load.traits.smatk-before.loadout.traits.smatk,8);assert.equal(load.castHeal.fixedMs,500)}
        if(card===300450)assert.equal(a.magicAttackElement.wind,36);
        if(card===300246)assert.equal(a.magicResistSize.small,3);
        if(card===300244)assert.equal(d.rangedDamage,3);
        if(card===300249)assert.equal(a.damageRace.formless,20);
        if(card===300442)assert.equal(a.magicAttackElement.all,12);
        if(card===300443)assert.equal(a.damageElement.earth,17);
      }
      if(card===4561){
        const stats=q.K5(character),queue=[];
        const g={time:1,hp:20,player:{},stats,addBuff(){},survivorRenewalBuffs:new Map(),schedule:(_,cb)=>queue.push(cb),recomputeStats(){}};
        q.survivorCardOnHurt(g,{},10,false,false,false,"magic",()=>.1);
        assert.equal(queue.length,0);
        q.survivorCardOnHurt(g,{},10,false,false,false,"singleMagic",()=>.0999);
        assert.equal(queue.length,1);
        queue.shift()();
        assert.equal(g.survivorActiveField,"ro_sa_landprotector");
        g.survivorRenewalBuffs.get(g.survivorActiveField).apply(stats);
        assert.equal(stats.ext.renewalField.rank,5);
      }
    }
    for(const id of openGear)if(forms.some(c=>q.Ao({...c,level:275},q.Ae[id])))compareEffect(id);
    const noSlot=[];
    const review=JSON.parse(readFileSync(new URL("./survivor-card-review.json",import.meta.url)));
    const catalogCards=Object.keys(manifest.cards).map(Number);
    const collection=new Set([4010,4100,4134,4165,4167,4180,4274,4584,27162,27350,27352,27104,27180,4359,4361,4641,4663,4667,4697]);
    assert.deepEqual(new Set(Object.keys(review).filter(id=>review[id].collection).map(Number)),collection);
    const cheapGear=[600008,700008,15048].map(id=>({id,quality:0}));
    for(const {id} of cheapGear){
      assert.equal(q.survivorOriginalEquipment[id].npcSell,1);
      assert.equal(q.Kd(gear(id)),1);
    }
    const withCard={id:700008,quality:0,cards:[4153]};
    assert.deepEqual(autoSellRunLoot([...cheapGear,withCard],0,item=>q.Kd(gear(item.id))),{kept:[withCard],zeny:3,count:3});
    assert.ok(!source.includes('addNpc("chronicle"'));
    assert.ok(!source.includes('setNpcAlert("chronicle"'));
    assert.equal(q.survivorOriginalEquipment[1455].npcSell,10000);
    const slots={Left_Accessory:"accessory",Right_Accessory:"accessory",Right_Hand:"weapon",Left_Hand:"shield",Both_Accessory:"accessory",Head_Low:"headgear",Head_Mid:"headgear",Head_Top:"headgear",Armor:"armor",Garment:"garment",Shoes:"shoes"};
    assert.ok(catalogCards.length>=116);
    const mvpOnly=new Set();
    for(const monster of Object.values(q.survivorMonsterCatalog)){
      if(monster.Modes?.Mvp!==true)continue;
      for(const drop of [...monster.Drops,...monster.MvpDrops]){
        const item=q.survivorOriginalDropItems[drop.Item];
        if(item?.category==="card"&&(!Object.hasOwn(monster,"RaidCard")||item.Id===monster.RaidCard||item.Id===27262))mvpOnly.add(item.Id);
      }
    }
    const recyclable=q.ordinaryCardIds(q.survivorMonsterCatalog,q.survivorOriginalDropItems);
    for(const id of catalogCards){
      const expected=q.sealedPool.some(p=>p.id===id)?"sealed":mvpOnly.has(id)?"boss":"normal";
      assert.equal(q.survivorAlbumKind(id),expected,String(id));
      // Archived cards with no current monster source stay outside the recycler.
      const sourced=Object.values(q.survivorMonsterCatalog).some(m=>[...m.Drops,...m.MvpDrops].some(d=>q.survivorOriginalDropItems[d.Item]?.Id===id));
      assert.equal(recyclable.has(id),expected==="normal"&&sourced,String(id));
    }
    for(const p of q.sealedPool)assert.equal(q.survivorAlbumKind(p.id),"sealed");
    assert.equal(q.survivorAlbumKind(4157),"normal");
    for(const {id} of q.baseGear){
      const special={itemId:id,refine:0,cards:[]};
      assert.match(q.survivorCapsuleDescription(id),/bon-capsule/);
      assert.ok(q.Am(special).includes(q.survivorCapsuleDescription(id)),String(id));
      assert.equal(wiki.gear[id].gearLevel,"特殊");
      for(const limit of [0,1,2,3,4,5]){
        const sample=[{id,quality:0},{itemId:id,quality:4,safe:false}];
        assert.deepEqual(autoSellRunLoot(sample,limit,()=>100).kept,sample);
      }
    }
    console.log("CARD_FAMILIES",catalogCards.length,mvpOnly.size);
    for(const card of catalogCards){
      const entry=manifest.cards[card],record=q.survivorOriginalCards[card];
      assert.ok(existsSync(new URL(entry.image,prefix)),"Missing art "+card);
      if(card>=301051&&card<=301062){
        // These bonuses are evaluated against socket host refinement in capsuleGearEffects.
        assert.ok(record.bioDescription);
        const slot=card%2?"acc1":"acc2";
        assert.equal(q.capsuleCardSide(card),slot);
        const bonus=q.capsuleGearEffects({},[{slot,inst:{itemId:0,refine:12,cards:[Number(card)]}}],{});
        if(card<=301054)assert.equal(bonus.rates.hitDamage,16);
        else if(card<=301058)assert.equal(bonus.affinity.magicAttackElement.fire,24);
        else if(card<=301060)assert.equal(bonus.rates.criticalDamage,28);
        else assert.equal(bonus.extra.delay,5);
      }else assert.ok(record?.Script,"Missing script "+card);
      assert.match(entry.name,/卡片$/);
      assert.ok(entry.description.length&&!entry.description.some(line=>/其他效果依|Compound on|Weight:/.test(line)),entry.name+" #"+card);
      assert.deepEqual(q.survivorCardLines(card).map(line=>line.text(1)),entry.description);
      for(const key of Object.keys(record.Locations))assert.equal(q.Zt[card].compound,slots[key],"Slot "+card);
      const wrong=gear(openGear.find(i=>q.ig(i,2)&&q.LE(q.Ae[i].slot)!==q.Zt[card].compound));
      wrong.cards[0]=card;
      const legacy={inventory:[wrong],cards:{[card]:2}};
      assert.equal(q.XI(legacy),true);
      assert.equal(q.XI(legacy),false);
      assert.equal(legacy.cards[card],3);
      assert.equal(wrong.cards[0],null);
      assert.ok(q.vb(legacy,wrong.uid,0,card));
      assert.equal(legacy.cards[card],3);
      const id=q.capsuleCardSide(card)==="acc2"?491101:q.capsuleCardSide(card)==="acc1"?490097:openGear.find(i=>forms.some(c=>q.Ao({...c,level:99},q.Ae[i]))&&q.ig(i,2)&&q.LE(q.Ae[i].slot)===q.Zt[card].compound);
      if(!id){noSlot.push(card);continue}
      if([300078,27020].includes(card))assert.match(entry.description[0],/單人模式未啟用.*SP/);
      else if(card===300933)assert.match(entry.description[0],/鞋子.*單人模式未啟用 SP 消耗量/);
      else if(card===27322)assert.match(entry.description[0],/^MSP 效果尚未開放/);
      else assert.doesNotMatch(entry.description.filter(line=>!(q.sealedPool.some(p=>p.id===card&&p.active)&&line.startsWith("未開放：SP"))).join(" "),/(?<!A)SP(?!D|L)|未全數實裝/i,String(card));
      const item=gear(id),wearer={inventory:[item],cards:{[card]:1}};
      if(collection.has(card)){
        assert.equal(entry.description[0],"目前無可用效果");
        assert.ok(q.vb(wearer,item.uid,0,card));
        assert.equal(wearer.cards[card],1);
        assert.equal(item.cards[0],null);
        item.cards[0]=card;
        assert.ok(q.XI(wearer));
        assert.equal(wearer.cards[card],2);
        assert.equal(item.cards[0],null);
        assert.equal(q.XI(wearer),false);
        continue;
      }
      compareEffect(id,card);
      assert.equal(q.vb(wearer,item.uid,0,card),null);
      assert.equal(item.cards[0],card);
      assert.ok(!wearer.cards[card]);
      q.Xu(wearer,item.uid,0);
      assert.equal(wearer.cards[card],1);
      assert.equal(item.cards[0],null);
    }
    console.log("CARD_AUDIT",catalogCards.length,"slot, description, art, socket and save migration");
    assert.deepEqual(manifest.cards[4008].description,["力量 +1","ATK +10"]);
    const picky={str:1,atk:0,maxHp:100};
    q.survivorApplyOriginalCard(picky,4008,0);
    assert.deepEqual(picky,{str:2,atk:10,maxHp:100});
    assert.deepEqual(noSlot,[],"Missing compatible socket");
    // STR thresholds, ASPD, destruction immunity, learned Katar Mastery
    // and skill-specific damage require separate checks beyond a static snapshot.
    // SP bonuses and gear destruction are excluded under Survivor rules.
    // Keep the original regression list unchanged. Non-static additions must
    // pass a skill-specific check or have an explicit unimplemented effect note.
    const conditional=new Set([300078,27322,1226,1822,4335,27352,4112,4148,4363]); // Marduk and Pharaoh require the Morroc set tested by verifyCapsuleGear.
    assert.equal(q.survivorOriginalCards[27352].Script.trim(),"bonus bMaxSPrate,5;");
    assert.match(q.survivorOriginalEquipment[1226].Script,/^bonus bUnbreakableWeapon;/);
    for(const [item,key,rate] of [[q.survivorOriginalEquipment[1822],"MO_CHAINCOMBO",1.15],[q.survivorOriginalEquipment[1822],"MO_COMBOFINISH",1.2],[q.survivorOriginalCards[4335],"WZ_EARTHSPIKE",1.05]]){
      assert.equal(q.renewalEquipmentSkillDamageRate([item],key),rate);
      assert.equal(q.renewalEquipmentSkillDamageRate([item],"SM_BASH"),1);
    }
    assert.equal(q.renewalEquipmentSkillDamageRate([q.survivorOriginalEquipment[13313]],"KO_HUUMARANKA"),1.2);
    conditional.add(13313);
    for(const [jobLevel,expected] of [[19,0],[20,1],[59,2],[60,3]]){
      const stats={atk:0,critChance:0};
      q.survivorApplyOriginalCard(stats,4487,0,{jobLevel},{itemId:1202,refine:0});
      assert.equal(stats.atk,expected);
      assert.equal(stats.critChance,expected/100);
    }
    for(const [itemId,refine,expected] of [[1202,15,0],[1102,14,50],[1102,15,75]]){
      const stats={atk:0};
      q.survivorApplyOriginalCard(stats,27220,refine,{},{itemId,refine});
      assert.equal(stats.atk,expected);
    }
    conditional.add(4487);
    conditional.add(27220);
    assert.ok(!unchanged.includes(1396));
    for(const id of [1734,13161,1369,13062,28510]){
      assert.match(regionalNotes[id],/^特殊效果未開放/);
      assert.ok(unchanged.includes(id));
      conditional.add(id);
    }
    const notes=JSON.parse(readFileSync(new URL("./survivor-map-card-notes.json",import.meta.url)));
    const deferredCards=unchanged.filter(id=>notes[id]?.startsWith("原版效果（未全數實裝）"));
    for(const id of deferredCards){
      assert.ok(q.survivorOriginalCards[id]?.Script,id);
      assert.equal(manifest.cards[id].description[0],review[id].text,id);
    }
    console.log("DEFERRED_CARDS",deferredCards.filter(id=>wiki.cards[id]));
    // Weapon refine and crown skill bonuses are checked by verifyCapsuleGear.
    for(let id=300585;id<=300602;id++){
      assert.ok(unchanged.includes(id),id);
      assert.equal(wiki.mobs.raid_22370.drops.find(drop=>drop.type==="cards"&&drop.key===id)?.rate,500,id);
      assert.equal(wiki.cards[id].slot,"武器",id);
      assert.equal(manifest.cards[id].description[0],review[id].text,id);
      conditional.add(id);
    }
    const excluded=new Set([...deferredCards,...conditional]);
    assert.deepEqual(unchanged.filter(id=>!excluded.has(id)).sort((a,b)=>a-b),[1124,1168,1189,1230,1234,1285,1371,1387,1484,1630,1683,1737,1918,2246,2250,2252,2607,4132,4338,5093,5125,13017,13046,13047,15042,16001,16010,27160,500008]);
    if(process.env.SURVIVOR_STATIC_AUDIT)writeFileSync(process.env.SURVIVOR_STATIC_AUDIT,JSON.stringify({unchanged,deferredCards,collection:[...collection]}));
    console.log("Script snapshots:",scripts,"with observable changes:",scripts-unchanged.length);
    const sword=c.inventory.find(i=>i.itemId===1102);
    c.cards={4002:1,4005:1};
    const card=[...openCards].find(id=>q.Zt[id].compound===q.LE("weapon"));
    c.cards[card]=1;
    assert.equal(q.vb(c,sword.uid,0,card),null);
    const price=q.Kd(gear(5053));
    assert.equal(price,10);
    const carded={id:1102,quality:0,cards:sword.cards};
    assert.deepEqual(autoSellRunLoot([{id:5053,quality:0},carded],0,()=>price),{kept:[carded],zeny:10,count:1});
    c.inventory.push({uid:"legacy",itemId:1102,quality:0});
    const old={...c,level:43,equipped:{weapon:"1363",head_top:"5053",armor:"sold"}};
    const data=new Map([[q.Cw,JSON.stringify([old])],[q.Ir,JSON.stringify({inventory:c.inventory,cards:c.cards})]]);
    const storage={get length(){return data.size},key:i=>[...data.keys()][i],getItem:k=>data.get(k)??null,
      setItem:(k,v)=>data.set(k,v),removeItem:k=>data.delete(k)};
    const backup=exportSoloSave(storage);
    data.clear();
    assert.equal(restoreSoloSave(storage,backup),1);
    const original={...q.ds};
    try{
      Object.assign(q.ds,storage);
      for(const [job,upper,passive,attack] of [
        ["bard","troubadour","ro_ba_musicallesson","ro_ba_musicalstrike"],
        ["dancer","trouvere","ro_dc_dancinglesson","ro_dc_throwarrow"]
      ]){
        const artist={...paceCharacter(q,job,upper),level:240,jobLevel:60,equipped:{},inventory:[],
          roSkills:{[passive]:10,[attack]:5,ro_wm_lesson:9,ro_wm_sircleofnature:5,ro_wm_frigg_song:4,
            ro_wm_reverberation:5,ro_tr_stage_manner:5,ro_tr_rhythmshooting:4,ro_tr_soundblend:3}};
        const loadStones=(head,cloak)=>{
          const stones=head?{head_top:head+"(頭上)",head_mid:head+"(頭中)",head_low:head+"(頭下)",garment:cloak+"(披肩)"}:{};
          const routes={["high:"+job+":"+job]:{stones}};
          data.set(q.Ir,JSON.stringify({inventory:[],capsuleState:{wardrobe:{[artist.id]:routes}}}));
          return q.survivorRenewalLoadout(artist);
        };
        const first="搞笑藝人／冷豔舞姬石",second="浪姬舞者／宮廷樂師石",last="天籟頌者／樂之舞靈石";
        const plain=loadStones(),physical=loadStones(first,second),magic=loadStones(first+"II",second+"II");
        const stage=loadStones(second,last),wave=loadStones(second+"II",last+"II");
        assert.equal(physical.equipAtk-plain.equipAtk,20);
        assert.equal(physical.castHeal.fixedMs,500);
        assert.equal(physical.skillWeapons.skills[q.survivorRenewal[attack].key],20);
        assert.equal(physical.skillWeapons.skills.WM_SEVERE_RAINSTORM,30);
        assert.equal(magic.affinityRates.magicAttackElement.neutral,5);
        assert.equal(magic.skillWeapons.skills.WM_REVERBERATION,25);
        assert.equal(stage.skillWeapons.cast-plain.skillWeapons.cast,9);
        assert.equal(stage.castHeal.fixedMs,400);
        assert.equal(stage.traits.patk-plain.traits.patk,3);
        assert.equal(stage.damageRates.rangedDamage,8);
        assert.equal(stage.affinityRates.damageElement.all,15);
        assert.equal(wave.affinityRates.magicAttackElement.all,6);
        assert.equal(wave.affinityRates.magicDamageElement.all,10);
        assert.equal(wave.affinityRates.magicDamageSize.all,6);
        assert.equal(wave.skillWeapons.skills.WM_METALICSOUND,20);
        assert.equal(wave.skillWeapons.skills.TR_RHYTHMICAL_WAVE,15);
        for(const [load,id,delta] of [[physical,"ro_wm_severe_rainstorm",1],
          [stage,"ro_wm_severe_rainstorm",.5],[stage,"ro_wm_metalicsound",.5],
          [loadStones(second+"II",second),"ro_wm_severe_rainstorm",1],
          [loadStones(second+"II",second+"II"),"ro_wm_metalicsound",.5]]){
          const cd=ctx=>q.survivorIndependentCooldown({stats:{ext:{renewalLoadout:ctx}}},{id,rank:5});
          assert.ok(cd(plain)>0,id);
          assert.equal(cd(load),Math.max(0,cd(plain)-delta),id);
        }
        console.log("PERFORMER_STONES_OK",upper);
      }
      {
        const novice={...structuredClone(forms.find(x=>x.upperJob==="hyper_novice")),id:"costume-test",level:240,jobLevel:60,
          equipped:{},inventory:[],roSkills:{ro_nv_breakthrough:5,ro_nv_transcendence:5,ro_nv_helpangel:1}};
        const stones={garment:"超級初學者石(披肩)",head_low:"超級初學者石(頭下)"};
        const equip=()=>data.set(q.Ir,JSON.stringify({inventory:[],capsuleState:{wardrobe:{[novice.id]:{super_novice:{stones}}}}}));
        const grants=()=>q.survivorEquipmentGrantedRanks(novice,"검",false,q.survivorAttackCard);
        equip();
        assert.equal(grants().ro_rk_windcutter,5);
        assert.equal(grants().ro_ab_judex,10);
        assert.equal(q.survivorRenewalLoadout(novice).angelMagic,15);
        novice.roSkills.ro_nv_breakthrough=4;
        assert.equal(grants().ro_rk_windcutter,undefined);
        delete stones.garment;equip();
        assert.equal(grants().ro_ab_judex,undefined);
      }
      for(const [balances,total] of [[{kafra:300,zeny:500},800],[{kafra:800},800],[{zeny:800},800]]){
        const oldWallet={inventory:c.inventory,cards:c.cards,...balances};
        data.set(q.Ir,JSON.stringify(oldWallet));
        const imported=exportSoloSave(storage);
        restoreSoloSave(storage,imported);
        assert.equal(q.Ho(),total);
        assert.equal(q.Ho(),total);
        assert.ok(!Object.hasOwn(JSON.parse(data.get(q.Ir)),"kafra"));
        q.qw(-q.Wn);
        assert.equal(q.Ho(),600);
        const saved=exportSoloSave(storage);
        data.clear();
        restoreSoloSave(storage,saved);
        assert.equal(q.Ho(),600);
      }
      {
        const saved=new Map(data),wallet=q.Pt();
        const old=structuredClone(forms.find(x=>x.upperJob==="abyss_chaser"));
        Object.assign(old,{level:265,starterGiven:true,equipped:{acc1:"left",acc2:"right"},inventory:undefined,cards:undefined});
        wallet.inventory=["left","right"].map(uid=>({...gear(490704,uid),cards:[300467]}));
        wallet.cards={300467:3};
        data.set(q.Ir,JSON.stringify(wallet));
        data.set(q.Cw,JSON.stringify([old]));
        let stable;
        for(let login=0;login<10;login++){
          const player=q.js()[0];
          assert.deepEqual(player.equipped,old.equipped);
          assert.equal(player.inventory.find(i=>i.uid==="left").cards[0],null);
          assert.equal(player.inventory.find(i=>i.uid==="right").cards[0],null);
          assert.equal(q.Pt().cards[300467],5);
          const persisted=[data.get(q.Ir),data.get(q.Cw)];
          if(login)assert.deepEqual(persisted,stable);
          stable=persisted;
        }
        data.clear();
        for(const [key,value] of saved)data.set(key,value);
        console.log("LEGACY_ACCESSORY_REFUND_OK");
      }
      const loaded=q.js()[0];
      assert.deepEqual(loaded.equipped,{});
      assert.deepEqual(loaded.inventory.find(i=>i.uid==="legacy").cards,[null,null,null,null]);
      assert.equal(loaded.inventory.find(i=>i.uid==="1102").cards[0],card);
      assert.ok(loaded.inventory.some(i=>i.uid==="1363"));
      assert.deepEqual(JSON.parse(data.get(q.Cw))[0].equipped,{});
      loaded.level=65;loaded.equipped={head_top:"5053",head_low:"2262",weapon:"1102"};
      data.set(q.Cw,JSON.stringify([{...loaded,inventory:undefined,cards:undefined}]));
      const quote=q.survivorTradeQuote(loaded.id);
      assert.equal(quote(50,"sell"),50);
      const recipes=[];
      for(const def of Object.values(q.Ae)){
        const row=q.survivorOriginalEquipment[def.id];
        if(!row||!q.au(def))continue;
        const expected=row.Type==="Armor"?985:row.WeaponLevel===1?1010:row.WeaponLevel===2?1011:984;
        assert.equal(q.pb(def),expected,"Wrong refining ore for "+def.id);
        recipes.push(expected);
      }
      assert.deepEqual(new Set(q.UU),new Set(recipes));
      assert.deepEqual(q.UU,[1010,1011,984,985]);
      const back=switchJob(switchJob(loaded,"mage"),"swordsman");
      assert.ok(q.survivorCleanEquipment(back));
      assert.deepEqual(back.equipped,{head_top:"5053",weapon:"1102"});
      assert.equal(q.survivorCleanEquipment(back),false);
      const bug="golden_thief_bug";
      assert.deepEqual(q.survivorMvpCard(bug),{id:1086,card:4128});
      const settle=(mvps,cards=[])=>{
        const player=q.js()[0];
        player.dev=false;
        player.record??={runs:0,totalKills:0,bestTime:0,bestLevel:1,bestKills:0,wins:0};
        q.Rw(player,{stage:"prontera",time:600,kills:1,level:1,win:true,mvps,
          killsBy:Object.fromEntries(mvps.map(id=>[id,1])),cards,loot:[],zeny:8,baseExp:0,jobExp:0});
        return q.Pt();
      };
      data.set(q.Ir,JSON.stringify({...q.Pt(),cards:{},mvpPity:{1086:498,1115:9}}));
      const startingZeny=q.Pt().zeny;
      assert.equal(settle([]).mvpPity[1086],498);
      assert.equal(q.Pt().zeny,startingZeny+8,"settlement credits 1:1");
      assert.equal(settle([bug]).mvpPity[1086],499);
      const beforePity=exportSoloSave(storage);
      data.clear();
      restoreSoloSave(storage,beforePity);
      const awarded=[];
      const wallet=settle([bug],awarded);
      assert.deepEqual(awarded,[4128]);
      assert.equal(wallet.mvpCapsules,2);
      assert.equal(wallet.cards[4128],1);
      assert.deepEqual(wallet.mvpPity,{1086:0,1115:9});
      assert.equal(settle([bug]).mvpPity[1086],1);
      assert.equal(settle([bug],[4128]).mvpPity[1086],0);
      assert.equal(q.Pt().cards[4128],2);
      const bosses=new Set(Object.values(wiki.maps).flatMap(m=>m.finals.filter(r=>r.kind==="mvp").map(r=>r.id)));
      const missing=[];
      for(const id of bosses){
        const info=q.survivorMvpCard(id),before=q.Pt();
        data.set(q.Ir,JSON.stringify({...before,mvpPity:info?{[info.id]:498}:{}}));
        const one=settle([id]);
        assert.equal(one.mvpCapsules,(before.mvpCapsules??0)+1,id);
        if(!info){missing.push(id);continue}
        assert.equal(one.mvpPity[info.id],499,id);
        const two=settle([id]);
        assert.equal(two.mvpPity[info.id],0,id);
        assert.equal(two.cards[info.card],(one.cards[info.card]??0)+1,id);
        assert.equal(settle([id]).mvpPity[info.id],1,id);
        assert.equal(settle([id],[info.card]).mvpPity[info.id],0,id);
      }
      assert.deepEqual(missing.sort(),["b_novice","b_supernovice","morocc_"]);
      console.log("PITY_OK",bosses.size,missing.length,JSON.stringify(missing));
    }finally{Object.assign(q.ds,original);delete q.ds.length;delete q.ds.key}
    console.log("Verified dual-slot gear, refine eligibility, save transfer and card sockets:",openGear.length,openCards.size);
  }
  { // Both bundled and freshly converted equipment must be usable.
    const expected=[1363,1523,1552,1916,1917,1967,2106,2146,2279,2313,2326,2347,5007,5011,5014,5053,15012,28705];
    for(const id of expected){
      assert.ok(equipmentSources.has(id)&&availableEquipment.has(id), "Missing original drop "+id);
      const entry=manifest.items[id], def=q.Ae[id], original=q.survivorOriginalEquipment[id];
      const form=({1363:"merchant",1523:"priest",1552:"priest",1916:"bard",1917:"bard",
        1967:"dancer",2326:"priest",28705:"thief"})[id]??"swordsman";
      const character=q.survivorPreviewCharacter(form);
      character.level=99;
      assert.ok(q.Ao(character,def),"Expected eligible wearer for "+id);
      const item={uid:"qa-gear",itemId:id,quality:0,cards:[],owner:character.id,refine:0};
      character.inventory=[item];
      character.equipped={};
      const minimum=original.EquipLevelMin??1;
      if(minimum>1){
        character.level=minimum-1;
        q.X5(character,item.uid,def.slot);
        assert.deepEqual(character.equipped,{},"Below required level for "+id);
      }
      character.level=minimum;
      q.X5(character,item.uid,def.slot);
      assert.equal(character.equipped[def.slot],item.uid,"Equip at required level "+id);
      character.level=99;
      const equipped=q.K5(character).ext.renewalLoadout;
      assert.ok(equipped.complete);
      assert.deepEqual(equipped.equipmentIds,[id]);
      const description=entry.description.join(" ");
      if(id===1363){
        assert.equal(equipped.cardSpecial.speedRate,25);
        assert.match(description,/移動速度 \+25%/);
      }
      if(id===15012){
        assert.deepEqual(equipped.castHeal,{fixedCastRate:.97,healRate:1.05});
        assert.match(description,/固定詠唱時間 -3%.*回復量 \+5%/);
      }
      if(id===28705){
        assert.equal(equipped.equipAtk,10);
        item.refine=9;
        const refined=q.K5(character).ext.renewalLoadout;
        assert.deepEqual([refined.equipAtk,refined.otherMatk],[91,40]);
        assert.match(description,/每提升 10 級.*ATK \+5.*精煉值的平方/);
      }
      if([1916,1917,1967].includes(id))assert.equal(equipped.attackElement,id===1917?"Wind":"Earth");
      if(id===2347)assert.equal(equipped.defenseElement,"Water");
      assert.equal(def.cardSlots,original.Slots??0);
      assert.equal(def.base.elv,original.EquipLevelMin??1);
      assert.equal(def.base.atk,original.Attack??0);
      assert.equal(def.base.def,original.Defense??0);
      if(id===13169)assert.equal(entry.name,"THUNDER-P");else assert.match(entry.name,/\p{Script=Han}/u);
      for(const [path,suffix,width,height] of [[entry.icon,"",24,24],[entry.art,"_art",75,100]]){
        assert.equal(path,"items/"+id+suffix+".png");
        const png=readFileSync(new URL(path,prefix));
        assert.equal(png.readUInt32BE(16),width);
        assert.equal(png.readUInt32BE(20),height);
      }
    }
    const allowed=(id,job,gender="m")=>q.Ao({job,level:99,look:{gender}},q.Ae[id]);
    for(const id of [1916,1917,1967]){
      assert.equal(allowed(id,"bard","m"),id!==1967);
      assert.equal(allowed(id,"bard","f"),id!==1967);
      for(const gender of ["m","f"])assert.equal(allowed(id,"dancer",gender),id===1967);
    }
    for(const job of ["priest","sage","star_gladiator"])assert.ok(allowed(1552,job));
    assert.ok(!allowed(1552,"mage")&&!allowed(2106,"thief"));
    assert.deepEqual(missingEquipment,[]);
  }
  assert.ok(equipmentSources.get(1102)?.has("lunatic"));
  assert.ok(!missingEquipment.some(row => row.id === 1102), "Missing Sword drop or icon");
  assert.equal(manifest.items[1102].icon, manifest.items[1101].icon);
  assert.equal(q.Ae[1102].slot, "weapon");
  assert.equal(q.Ae[1102].cardSlots, 4);
  assert.deepEqual(q.Ae[1102].base, {atk:25, matk:0, def:0, wlv:1, elv:2});
  assert.deepEqual([...q.Ae[1102].jobs].sort(), ["alchemist","assassin","blacksmith","crusader","knight","merchant","rogue","super_novice","swordsman","thief"]);
  assert.ok(!q.Ae[1102].starter);
  for (const [id, iconId, enemy, slots, level] of [
    [1211, 1210, "goblin_1", 3, 12],
    [1371, 1370, "orc_lord", 1, 80],
    [1520, 1519, "marine_sphere", 3, 14],
    [1605, 1604, "goblin_5", 3, 12],
    [1705, 1704, "goblin_archer", 4, 4],
    [2315, 2314, "skel_soldier", 1, 1],
    [2317, 2316, "merman", 1, 40],
    [2621, 2601, "orc_lord", 1, 90],
    [2624, 2604, "ancient_mummy", 1, 90],
  ]) {
    assert.ok(equipmentSources.get(id)?.has(enemy), `Missing ${enemy} drop source for ${id}`);
    assert.ok(!missingEquipment.some(row => row.id === id), `Missing drop or icon for ${id}`);
    assert.equal(manifest.items[id].icon, manifest.items[iconId].icon);
    assert.equal(q.Ae[id].cardSlots, slots);
    assert.equal(q.Ae[id].base.elv, level);
    assert.deepEqual(q.Ae[id].bonuses, []);
    assert.match(manifest.items[id].name, /\p{Script=Han}/u);
  }
  for (const [id, enemy] of [[2611, "ancient_mummy"], [2612, "vorit"]]) {
    assert.ok(equipmentSources.get(id)?.has(enemy), `Missing ${enemy} drop source for ${id}`);
    assert.ok(!missingEquipment.some(row => row.id === id), `Missing drop or icon for ${id}`);
    assert.equal(q.Ae[id].slot, "acc");
    assert.equal(q.Ae[id].cardSlots, 0);
    assert.deepEqual(q.Ae[id].bonuses, []);
    assert.match(manifest.items[id].name, /\p{Script=Han}/u);
    const png = readFileSync(new URL(manifest.items[id].icon, prefix));
    assert.equal(png.subarray(0, 8).toString("hex"), "89504e470d0a1a0a");
  }
  function verifyCardArt(path){
    const bytes=readFileSync(new URL(path,prefix));
    if(path.endsWith(".webp")){
      assert.equal(bytes.toString("ascii",0,4),"RIFF");
      assert.equal(bytes.readUInt32LE(4)+8,bytes.length);
      assert.equal(bytes.toString("ascii",8,16),"WEBPVP8L");
      assert.equal(bytes[20],0x2f);
    }else{
      assert.ok(path.endsWith(".png"));
      assert.equal(bytes.subarray(0,8).toString("hex"),"89504e470d0a1a0a");
    }
  }
  const bossCards=JSON.parse(readFileSync(new URL("./survivor-open-region-boss-cards.json",import.meta.url),"utf8")).rows;
  for(const {id,nativeId,cards} of bossCards){
    pickups.length=0;
    q.survivorDropMonsterLoot({dropPickup:(...drop)=>pickups.push(drop)}, {x:0,y:0,def:{id:nativeId}},catalog[id],()=>0);
    for(const card of cards){
      assert.ok(pickups.some(drop=>drop[0]==="card"&&drop[4]===card.id),nativeId+" card drop "+card.id);
      const art=manifest.cards[card.id];
      assert.ok(art?.image,nativeId+" card art "+card.id);
      verifyCardArt(art.image);
    }
  }
  for (const [id, nativeId, card] of [[1191,"mimic",4205],[1032,"vorit",4107],
    [1194,"arclouse",4240],[1297,"ancient_mummy",4248]]) {
    assert.equal(q.Xe[nativeId].hp, catalog[id].Hp);
    pickups.length = 0;
    q.survivorDropMonsterLoot({dropPickup:(...drop)=>pickups.push(drop)}, {x:0,y:0,def:{id:nativeId}},
      catalog[id],()=>0);
    assert.ok(pickups.some(drop=>drop[0]==="card"&&drop[4]===card), nativeId);
    verifyCardArt(manifest.cards[card].image);
  }
  assert.ok(q.survivorExpeditionBase(q.pt.geffen,"geffen").bosses.some(boss=>boss.id==="orc_lord"));
  assert.ok(!q.pt.geffen.bosses.some(boss=>boss.id==="orc_lord"));
  // One impact, five different victims. Use fixed MATK to isolate each rate.
  {
    const c=q.survivorPreviewCharacter("mage");c.level=60;c.stats.int=80;
    const game=new q.Is(app,q.Oc(c),{},q.yg(c),events,"prontera");
    const saved=[];
    try{
      const {x,y}=game.player;
      const targets=["poring","lunatic","eclipse","smokie","zombie","plankton"].map((id,i)=>{
        const enemy=game.spawnEnemy(id,1,false,{x:x+40+i,y});
        const record=q.survivorOriginalMonster(enemy);
        saved.push([record,{...record}]);
        Object.assign(record,{Element:"Neutral",ElementLevel:2,Level:4,Int:4,MagicDefense:0,Size:"Small"});
        enemy.hp=enemy.maxHp=100000;
        return enemy;
      });
      const [first,plain,weak,immune,large,armored]=targets;
      const record=q.survivorOriginalMonster;
      record(weak).Element="Earth";
      record(immune).Element="Fire";
      record(large).Size="Large";
      record(armored).MagicDefense=100;
      const ctx=game.stats.ext.renewalLoadout;
      ctx.mainWeapon=null;
      ctx.affinityRates={magicDamageSize:{large:50}};
      game.walk.lineClear=()=>true;
      game.enemiesInRadius=()=>targets;
      const tasks=[];
      game.schedule=(delay,run)=>tasks.push({delay,run});
      const hit={src:"firebolt",part:"技能",element:"fire",survivorAttackKind:"magic",survivorTaiwanRatio:1};
      const direct=targets.map(e=>q.survivorTaiwanMagicDamage(game,e,hit));
      assert.ok(direct[1]>0&&direct[2]>direct[1]&&direct[3]===0&&direct[4]>direct[1]&&direct[5]<direct[1]);
      assert.ok(q.survivorElementGroups("smokie").resist.includes("fire"));
      assert.ok(q.survivorElementGroups("eclipse").weak.includes("fire"));
      assert.deepEqual(q.survivorElementGroups("unmapped"),{weak:[],resist:[]});
      first.survivorLexUntil=game.time+2;
      game.damageEnemy(first,game.stats.matk,hit);
      assert.equal(100000-first.hp,2*direct[0]);
      q.survivorFlushSpread(game);
      assert.equal(tasks.filter(t=>t.delay===.35).length,1);
      tasks.find(t=>t.delay===.35).run();
      assert.equal(100000-first.hp,2*direct[0],"echo excludes the original victim");
      for(const [i,e] of targets.entries())if(i)
        assert.equal(100000-e.hp,Math.round(direct[i]*.5),e.def.id+" settles independently before echo reduction");
      assert.equal(game.survivorSpreads,null);
      game.applyStatus(plain,{src:"envenom",poison:999999,power:99,poisonX:99});
      assert.equal(plain.poisons.size,0,"legacy poison must not start a parallel timer");
      assert.equal(q.survivorIncomingWeaponDefense(game,plain,500),q.renewalDefenseDamage(500,game.stats.ext.renewalDerived,"weapon"));
      console.log("ECHO_TARGETS_OK",targets.map(e=>100000-e.hp));
      // A physical secondary hit must use its own DEF and affinity too.
      record(plain).Defense=0;
      record(weak).Defense=0;
      record(armored).Defense=500;
      game.enemiesInRadius=()=>[first,plain,weak,immune,armored];
      for(const src of ["bash","double_strafe"]){
        const ranged=src==="double_strafe";
        const descriptor={src,part:"技能",survivorAttackKind:"weapon",element:"fire",survivorWeaponRange:ranged?"ranged":"melee"};
        for(const e of targets)e.hp=100000;
        game.damageEnemy(first,500,descriptor);
        q.survivorFlushSpread(game);
        assert.ok(plain.hp<100000&&weak.hp<plain.hp,src+" weakness");
        assert.equal(immune.hp,100000,src+" immunity");
        if(!ranged)assert.ok(armored.hp>plain.hp&&armored.hp<100000,"splash respects DEF");
      }
    }finally{
      for(const [record,data] of saved)Object.assign(record,data);
      game.destroy();
    }
  }
  // Prontera: compare original element settlement with actual automatic selection.
  {
    const c=q.survivorPreviewCharacter("mage");c.stats.int=60;
    const game=new q.Is(app,q.Oc(c),{},q.yg(c),events,"prontera");
    try{
      const {x,y}=game.player, weapon=q.we.soul_strike.create();
      weapon.survivorCastRank=1;
      game.walk.lineClear=()=>true;
      const spawn=id=>game.spawnEnemy(id,1,false,{x:x+80,y});
      const immune=spawn("poring"),second=spawn("eclipse"),target=spawn("lunatic");
      const record=q.survivorOriginalMonster(immune),original={...record};
      const queue=[];
      Object.assign(record,{Element:"Neutral",ElementLevel:4});
      try {
        for(const enemy of [immune,second,target])enemy.hp=enemy.maxHp=100000;
        game.priorityEnemies=()=>[immune];
        assert.equal(weapon.aim(game),null,"Skip Neutral 4");
        for(const enemy of [target,second]){
          assert.equal(q.survivorOriginalHitElement(game,enemy,{element:"ghost",survivorAttackKind:"magic"}),50);
          game.priorityEnemies=()=>[immune,enemy];
          assert.equal(weapon.aim(game).e,enemy);
        }
        game.priorityEnemies=()=>[immune,target];
        game.schedule=(time,run)=>queue.push({time,run});
        for(const travel of [0,100]){
          const before=target.hp;
          target.x=x+80;
          assert.equal(weapon.fire(game,{kind:"enemy",e:immune,all:[immune]}),true);
          target.x+=travel;
          assert.equal(queue[0].time,.25);
          for(const task of queue.splice(0))task.run();
          assert.ok(target.hp<before,"Soul Strike follows Lunatic");
          assert.equal(immune.hp,100000);
        }
      } finally {Object.assign(record,original);}
      const mod=weapon.mod.bind(weapon);
      weapon.mod=g=>({...mod(g),cd:.3});
      const rows=new Map(q.survivorTimingRows(game,weapon));
      assert.equal(rows.get("獨立延遲"),"無");
      assert.equal(rows.get("共通延遲"),"1.4 秒 → 0.98 秒");
      game.time=10;
      game.survivorAttackReadyAt=11.4;game.survivorRecoverySpan=1.4;
      weapon.waiting=false;weapon.timer=0;weapon.cdTotal=0;
      assert.ok(q.survivorReadyClock(game,weapon).fraction>.99);
      game.time=10.7;
      assert.ok(Math.abs(q.survivorReadyClock(game,weapon).fraction-.5)<1e-8);
      weapon.timer=2;weapon.cdTotal=3;
      assert.equal(q.survivorReadyClock(game,weapon).left,2);
      game.time=11.4;weapon.timer=0;
      assert.equal(q.survivorReadyClock(game,weapon).fraction,0);
      game.stats.maxHp=1000;game.hp=100;
      for(const [amount,hp] of [[1000,150],[500,200],[7,207],[0,207]]){
        game.stealLife(amount);assert.equal(game.hp,hp);
      }
      game.hp=993;game.stealLife(200);assert.equal(game.hp,1000);
      for(const level of [1,10]){
        const ctx=game.stats.ext.renewalLoadout;
        ctx.complete=true;
        ctx.equipmentSkills={autocasts:[{skill:"AL_HEAL",level,rate:1000}]};
        game.hp=1;game.stats.maxHp=100000;
        const power=Math.floor(((game.charExp?.level??1)+game.stats.int)/5)*3*level+game.stats.matk;
        queue.length=0;
        q.survivorEquipmentAutocast(game,target,{survivorCritical:false},100);
        assert.equal(queue.length,1);
        queue[0].run();
        assert.equal(game.hp,1+power);
      }
      console.log("SOUL_TIMING_OK");
    }finally{game.destroy()}
  }
  {
    const c={level:99,stats:{str:1,agi:1,vit:1,int:1,dex:1,luk:1}};
    assert.deepEqual(q.survivorStatBatch(c,"str",10),{up:10,down:0,cost:q.Fk(11)});
    assert.equal(q.survivorStatBatch(c,"str",99).up,98);
    c.stats.str=99;
    assert.deepEqual(q.survivorStatBatch(c,"str",99),{up:0,down:98,cost:0});
    c.upperJob="genetic";c.level=200;
    assert.equal(q.survivorStatBatch(c,"str",130).up,31);
    assert.equal(q.survivorStatBatch(c,"str",2).cost,27);
    c.stats.str=130;
    assert.equal(q.survivorStatBatch(c,"str",1).up,0);
    c.stats.str=1;
    assert.equal(q.survivorFreeStats(c),4099);
    c.level=275;assert.equal(q.survivorFreeStats(c),4099);
    c.level=99;delete c.upperJob;
    Object.assign(c.stats,{str:99,agi:99,dex:99});
    assert.ok(q.survivorFreeStats(c)<0);
    assert.equal(q.survivorStatBatch(c,"luk",1).up,0);
    assert.equal(q.survivorStatBatch(c,"dex",10).down,10);
    c.stats.agi=c.stats.dex=1;
    c.level=1;c.stats.str=1;
    const batch=q.survivorStatBatch(c,"str",99);
    assert.ok(batch.up>0&&batch.up<98);
    assert.equal(batch.cost,q.Fk(1+batch.up));
    assert.equal(c.stats.str,1);
  }

  {
    const c=q.survivorPreviewCharacter("swordsman");
    const read=value=>{
      const load={...q.yg(c,q.survivorMealByValue(value)),survivorExpeditionVersion:1,survivorExpedition:{sourceId:"prt_fild08",finalId:"poring"},survivorMeal:value};
      const g=new q.Is(app,q.Oc(c),{},load,events,"prontera");
      try{
        g.recomputeStats();g.recomputeStats();
        const ctx=g.stats.ext.renewalLoadout;
        return [...["str","agi","vit","int","dex","luk"].map(key=>g.stats[key]),ctx.equipAtk,ctx.otherMatk,ctx.bonuses.critical];
      }finally{g.destroy()}
    };
    const base=read(0);
    for(const n of [10,15,30,35]){
      const extra=n===15||n===35?11:0;
      assert.deepEqual(read(n).map((v,i)=>v-base[i]),[n,n,n,n,n,n,extra,extra,extra]);
    }
    assert.deepEqual(read(0),base);
    console.log("MEAL_STATS_OK");
  }
  // Exercise the real level-up card, basic attacks and automatic kick chain.
  for(const [kick,stance] of Object.entries({tornado_kick:"ro_tk_readystorm",heel_drop:"ro_tk_readydown",roundhouse:"ro_tk_readyturn",counter_kick:"ro_tk_readycounter"})){
    const c=q.survivorPreviewCharacter("taekwon");
    c.roSkills={[kick]:7,[stance]:1};c.jobLevel=50;c.level=60;
    c.stats={str:60,agi:40,vit:10,int:1,dex:40,luk:1};
    const load={...q.yg(c),survivorExpeditionVersion:1,survivorExpedition:{sourceId:"prt_fild08",finalId:"poring"}};
    const game=new q.Is(app,q.Oc(c),{},load,events,"prontera");
    try{
      assert.ok(game.survivorKickStances.includes(stance));
      assert.equal(game.skillLevel(kick),1,kick);
      game.spawnHold=true;game.god=true;game.expNext=1e12;
      const target=game.spawnEnemy("poring",1,false,{x:game.player.x+24,y:game.player.y});
      target.hp=target.maxHp=1e8;
      const damage=game.damageEnemy.bind(game);
      let landed=false;
      game.damageEnemy=(enemy,amount,hit)=>{
        const hp=enemy.hp,result=damage(enemy,amount,hit);
        if(hit.src===kick&&hp>enemy.hp)landed=true;
        return result;
      };
      for(let i=0;i<3600&&!landed;i++){
        target.x=game.player.x+24;target.y=game.player.y;game.tick(1/30);
      }
      assert.ok(landed,kick+" did not trigger from basic attacks");
    }finally{game.destroy()}
  }

  // Actual scheduled equipment casts on a built combat instance, without learned skills.
  for(const [key,id,rank] of [["MG_COLDBOLT","coldbolt",3],["MG_FIREBOLT","firebolt",3],["SM_BASH","bash",3],["WZ_JUPITEL","jupitel_thunder",3]]){
    const c=q.survivorPreviewCharacter("swordsman");
    c.level=99;
    c.stats={str:80,agi:20,vit:20,int:80,dex:80,luk:1};
    const game=new q.Is(app,q.Oc(c),{},q.yg(c),events,"prontera");
    try{
      game.spawnHold=true;game.god=true;game.expNext=1e12;
      for(const w of game.weapons)w.timer=1e8;
      const enemy=game.spawnEnemy("poring",1,false,{x:game.player.x+24,y:game.player.y});
      enemy.hp=enemy.maxHp=1e7;
      game.stats.ext.renewalLoadout.equipmentSkills={autocasts:[{skill:key,level:rank,rate:1000}]};
      game.survivorRankedSkillLands=()=>true;
      const hits=[],fx=[];
      game.auditImpactRequest=name=>fx.push(name);
      const original=game.damageEnemy.bind(game);
      game.damageEnemy=(target,amount,info)=>{
        const before=target.hp;
        const result=original(target,amount,info);
        if(info?.src===id)hits.push({amount,loss:before-target.hp,info});
        return result;
      };
      q.survivorEquipmentAutocast(game,enemy,{survivorCritical:false,survivorRightLanded:true},100);
      for(let i=0;i<120;i++){
        enemy.x=game.player.x+24;enemy.y=game.player.y;
        game.tick(1/30);
      }
      assert.ok(hits.length>0,id+" proc produced damage events");
      assert.ok(hits.some(h=>h.loss>0),id+" proc reduced HP: "+JSON.stringify({matk:game.stats.matk,atk:game.stats.atk,hits:hits.map(h=>({amount:h.amount,loss:h.loss,element:h.info.element}))}));
      assert.ok(hits.every(h=>h.info.survivorEquipmentProc===true&&h.info.part==="裝備自動詠唱"),id+" proc flags");
      assert.ok(fx.length>0,id+" requests impact assets");
    }finally{game.destroy();}
  }
  for (const job of ['archer', 'gunslinger', 'swordsman']) {
    const character = q.survivorPreviewCharacter(job);
    character.stats = {str: 20, agi: 20, vit: 20, int: 20, dex: 40, luk: 30};
    const game = new q.Is(app, q.Oc(character), {}, {
      ...q.yg(character), survivorExpeditionVersion: 1, survivorExpedition: {stageCount: 1},
    }, events, 'prontera');
    try {
      const rows = new Map(q.survivorStatusRows(game.stats));
      assert.equal(rows.get("HIT"), game.stats.ext.renewalDerived.hit);
      assert.match(rows.get("ATK"),/^\d+ \+ \d+$/);
      assert.match(rows.get("MATK"),/^\d+ \+ \d+$/);
      assert.match(rows.get("MATK 浮動範圍"),/^\d+ ~ \d+$/);
      assert.equal(game.stats.doubleChance, 0);
      assert.ok(game.stats.ext.renewalLoadout.baseHp>=40);
      assert.ok(game.stats.maxHp>=game.stats.ext.renewalLoadout.baseHp);
      if(job==="swordsman"){
        const target={def:{id:"poring"},x:0,y:0};
        const accuracy={critical:false,profile:{multiplier:1}};
        const weapon=game.weapons.find(entry=>entry.id===game.basicAttack);
        const hit={src:weapon.id};
        const priorMod=weapon.mod;
        const priorMultiplier=game.damageMultiplier;
        game.stats.ext.renewalMaximize=true;
        try {
          weapon.mod=()=>({dmg:0});
          game.damageMultiplier=()=>1;
          const base=q.survivorTaiwanBasicDamage(game,target,hit,accuracy);
          assert.ok(base>0);
          const boss={...target,def:{...target.def,boss:"mvp"}};
          for(const [enemy,ratio] of [[target,1.3],[boss,1.15]]){
            const plain=q.survivorTaiwanBasicDamage(game,enemy,hit,accuracy);
            assert.ok(plain>0);
            enemy.survivorRaidUntil=game.time+10;
            assert.ok(Math.abs(q.survivorTaiwanBasicDamage(game,enemy,hit,accuracy)-plain*ratio)<1e-9);
            enemy.survivorRaidUntil=game.time;
            assert.equal(q.survivorTaiwanBasicDamage(game,enemy,hit,accuracy),plain);
          }
          weapon.mod=()=>({dmg:.25});
          assert.equal(q.survivorTaiwanBasicDamage(game,target,hit,accuracy),base*1.25);
          game.damageMultiplier=()=>1.2;
          assert.ok(Math.abs(q.survivorTaiwanBasicDamage(game,target,hit,accuracy)-base*1.5)<1e-9);
        } finally {
          weapon.mod=priorMod;
          game.damageMultiplier=priorMultiplier;
          delete game.stats.ext.renewalMaximize;
        }
      }
      const {x, y} = game.player;
      if(job==="swordsman"){
        const target=game.spawnBoss("osiris",x+110,y);
        const hp=target.hp;
        target.survivorLexUntil=game.time+10;
        const blocked={src:"firebolt",element:"poison",survivorAttackKind:"magic"};
        game.damageEnemy(target,1000,blocked);
        game.damageEnemy(target,1000,{...blocked,survivorTaiwanRatio:10});
        assert.equal(target.hp,hp,"zero affinity blocks damage in both generated magic lanes");
        assert.equal(target.survivorLexUntil,game.time+10,"zero damage does not consume Lex");
        const physical={src:"bash",element:"poison",survivorAttackKind:"weapon",survivorWeaponRange:"melee",survivorWeaponFrontShare:.5};
        game.damageEnemy(target,1000,physical);
        assert.ok(target.hp<hp,"weapon immunity still lets the neutral front component land");
        // These sources supply their own fixed or already-settled amount.
        const beforeFixed=target.hp;
        target.guard=.5;
        target.guardUntil=game.time+10;
        target.survivorLexUntil=game.time+10;
        for(const src of ["throw_stone","ro_gs_fling","ro_nj_zenynage","ro_nj_issen","ro_pr_turnundead"]){
          const before=target.hp;
          game.damageEnemy(target,50,{src,element:"poison",part:"技能",final:true});
          assert.equal(before-target.hp,50,src+" final amount ignores target element and guard");
        }
        assert.equal(beforeFixed-target.hp,250);
        assert.equal(target.survivorLexUntil,game.time+10,"fixed hits preserve Lex");
      }
      const primary = game.spawnEnemy("lunatic", game.mobHp, false, {x:x+44,y});
      const secondary = game.spawnEnemy("lunatic", game.mobHp, false, {x:x+60,y});
      assert.equal(primary.survivorWalkSpeed, 32000/catalog[1063].WalkSpeed);
      const mvp = game.spawnBoss("eddga", x+110,y);
      assert.equal(mvp.maxHp, Math.round(catalog[1115].Hp*game.mobHp));
      assert.equal(q.survivorMvpAttackInterval(game,mvp),catalog[1115].AttackDelay/1000);
      assert.equal(q.survivorMvpAttackInterval(game,primary),null);
      const weapon = game.weapons.find(entry=>entry.id===game.basicAttack);
      game.walk.lineClear=()=>true;
      const aim = {kind:"enemy",e:primary,all:[primary]};
      const preview = new Map(q.zA(q.K5(character)));
      assert.equal(preview.get("ASPD"), String(rows.get("ASPD")));
      assert.equal(q.survivorSharedAttackInterval(game), (200-rows.get("ASPD"))/50);
      assert.ok(rows.get("ASPD")<193, "starter fixture must not already reach ASPD cap");
      assert.equal(weapon.finalCooldown(game), q.survivorSharedAttackInterval(game), "displayed basic interval must match shared recovery");
      assert.ok(weapon.finalCooldown(game)>.14, "starter cooldown must not show the cap");
      const originalMod=weapon.mod.bind(weapon);
      const originalHaste=game.stats.haste;
      try {
        const base=rows.get("ASPD");
        game.stats.haste=originalHaste+.5;
        const display=(a,m)=>Number((200-(200-a)/m).toFixed(2));
        const chestAspd=display(base,1.1);
        assert.equal(q.survivorEffectiveRunAspd(game),chestAspd,"chest haste must become percentage ASPD");
        game.stats.haste=originalHaste;
        weapon.mod=g=>({...originalMod(g),cd:.2});
        const expected=display(base,1.04);
        assert.equal(q.survivorEffectiveRunAspd(game),expected);
        assert.equal(weapon.finalCooldown(game),(200-base)/50/1.04);
        assert.equal(new Map(q.survivorStatusRows(game.stats,game)).get("ASPD"),expected);
        const derived=game.stats.ext.renewalDerived;
        const saved=derived.equipmentAspd;
        try {
          for(const outside of [150,170,175,190,192,193]){
            derived.equipmentAspd=outside;
            for(const [card,chest,mult] of [[0,0,1],[.6,.4,1.2],[1,0,1.2],[0,1,1.2],[1.5,1,1.5],[10,0,1.5]]){
              const want=display(outside,mult);
              game.stats.haste=chest;
              weapon.mod=g=>({...originalMod(g),cd:card});
              assert.equal(q.survivorEffectiveRunAspd(game),want);
              assert.equal(weapon.finalCooldown(game),(200-outside)/50/mult);
              assert.equal(q.survivorAllowsPaceCard(game,weapon),mult<1.5);
              assert.equal(new Map(q.survivorTimingRows(game,weapon)).get("ASPD"),want);
              const test=Object.assign(Object.create(game),{
                script:{},towerRun:null,trainingDamage:{custom:true},
                runeAura:{mode:"customDummy",ids:"迅",mods:"",power:1}
              });
              const plain=weapon.finalCooldown(game);
              for(const power of [1,1.25,1.6]){
                test.runeAura.power=power;
                assert.ok(Math.abs(weapon.finalCooldown(test)-plain/(1+.15*power))<1e-9);
                assert.equal(q.survivorAllowsPaceCard(test,weapon),mult<1.5);
                assert.equal(new Map(q.survivorTimingRows(test,weapon)).get("ASPD"),display(outside,mult*(1+.15*power)));
              }
              test.trainingDamage.custom=false;
              assert.equal(weapon.finalCooldown(test),plain);
            }
          }
        } finally { derived.equipmentAspd=saved; }
      } finally {
        weapon.mod=originalMod;
        game.stats.haste=originalHaste;
      }
      assert.ok(!preview.has("Celeridad"));
      const faster = q.K5({...character,stats:{...character.stats,agi:90}});
      assert.ok(faster.ext.renewalDerived.equipmentAspd>rows.get("ASPD"));
      assert.equal(faster.haste, q.K5(character).haste, "AGI must not grant cooldown reduction");
      assert.ok(!weapon.upgradeAspects().includes("pierce"));
      assert.ok(weapon.upgradeAspects().includes("targets"));
      assert.ok(!weapon.effects.some(effect=>effect.key==="survivorSplash"));
      const candidates = new Set(weapon.upgradeAspects().filter(aspect=>aspect!=="targets"));
      const targetCard = weapon.rollPart(0, undefined, false, Infinity, false, candidates, game);
      assert.equal(targetCard?.aspect,"targets");
      assert.equal(targetCard?.amount,1);
      assert.ok(!q.we.rapid_shower.create().upgradeAspects().includes("pierce"));
      assert.ok(weapon.upgradeAspects().includes("area"));
      const onlyArea=new Set(weapon.upgradeAspects().filter(a=>a!=="area"));
      const areaCard=weapon.rollPart(0,undefined,false,Infinity,false,onlyArea,game);
      assert.equal(areaCard?.aspect,"area");
      assert.ok(areaCard.amount>0);
      const originalArea=weapon.up.area;
      weapon.up.area=.25;
      assert.ok(Math.abs(q.survivorAreaScale(game,weapon)-1.25)<1e-6,job+" area upgrade");
      weapon.up.area=originalArea;
      game.survivorSpreads=null;
      const hits=[];
      game.damageEnemy=(enemy,amount,hit)=>{
        hits.push({enemy,amount,hit});enemy.hp-=amount;
        q.survivorQueueSpread(game,enemy,hit,amount,{raw:amount,hit:{final:true}});
      };
      const extra = game.spawnEnemy("lunatic",game.mobHp,false,{x:x+42,y:y+84});
      game.nearestEnemies=count=>[primary,extra].slice(0,count);
      if (job !== 'swordsman') {
        game.stats.pierceChance=0;
        const rear = game.spawnEnemy("lunatic",game.mobHp,false,{x:x+90,y});
        game.rebuildGrid();
        assert.equal(weapon.fire(game,aim),true);
        assert.equal(game.projectiles[0].pierce,0);
        game.updateProjectiles(.16,16);
        assert.equal(hits.length,1);
        const shot=hits[0], info=shot.hit;
        assert.equal(info.src,game.weaponBasic);
        const aimRoll=q.survivorBasicAccuracy(game,shot.enemy,shot.amount,info,()=>.5);
        assert.ok(aimRoll?.landed,job+" projectile must use physical accuracy");
        assert.equal(q.survivorBasicAccuracy(game,shot.enemy,shot.amount,{...info,part:"濺射"},()=>.5),null);
        const ctx=game.stats.ext.renewalLoadout;
        assert.equal(game.stats.ext.renewalFrontAtk.ranged,2*Math.floor(ctx.level/4+game.stats.dex+game.stats.str/5+game.stats.luk/3));
        const rates=ctx.damageRates;
        const priorMax=game.stats.ext.renewalMaximize;
        try {
          game.stats.ext.renewalMaximize=true;
          const output=bonus=>{
            ctx.damageRates={...rates,rangedDamage:bonus};
            return q.survivorTaiwanBasicDamage(game,shot.enemy,info,aimRoll);
          };
          const plain=output(0);
          assert.ok(plain>0 && output(50)>plain,job+" ranged bonus must affect a real basic shot");
        } finally {ctx.damageRates=rates;game.stats.ext.renewalMaximize=priorMax;}
        q.survivorFlushSpread(game);
        const nearby=hits.filter(hit=>hit.hit.part==="濺射");
        assert.equal(nearby.length,3);
        for(const enemy of [secondary,rear,mvp]){
          assert.equal(nearby.find(hit=>hit.enemy===enemy)?.amount,Math.max(1,Math.round(shot.amount*.4)),job);
        }
        game.clearCombatFx();
        hits.length=0;
        weapon.applyUpgrade(targetCard);
        assert.equal(weapon.fire(game,aim),true);
        assert.equal(game.projectiles.length,2);
        game.updateProjectiles(.2,16);
        assert.ok(hits.some(hit=>hit.enemy===extra));
      } else {
        game.enemiesInRadius=(px,py,r)=>[primary,secondary,extra].filter(enemy=>Math.hypot(enemy.x-px,enemy.y-py)<=r);
        assert.equal(weapon.fire(game,aim),true);
        q.survivorFlushSpread(game);
        const splash=hits.find(hit=>hit.enemy===secondary&&hit.hit.part==="濺射");
        assert.equal(splash.amount,Math.round(hits.find(hit=>hit.enemy===primary).amount*.5));
        assert.ok(hits.some(hit=>hit.enemy===extra&&hit.hit.part==="濺射"));
        hits.length=0;
        weapon.applyUpgrade(targetCard);
        assert.equal(weapon.fire(game,aim),true);
        assert.ok(hits.some(hit=>hit.enemy===extra&&!hit.hit.part));
      }
    } finally {
      game.destroy();
    }
  }
}
// A flat enchant must affect the skill base as well as panel and basic attacks.
// Remove the stone only, leaving the garment and all other modifiers intact.
{
  const snapshot=stone=>{
    const c={...q.OI("swordsman",true),id:"flat-probe",job:"swordsman",level:99,jobLevel:50,
      stats:{str:80,agi:60,dex:60,luk:1,int:1,vit:20},roSkills:{bash:10},
      inventory:[{uid:"cape",itemId:480312,refine:0,cards:[],enchantments:[stone,null,null]}],
      equipped:{garment:"cape"}};
    const stats=q.K5(c),ctx=stats.ext.renewalLoadout,panel=new Map(q.survivorStatusRows(stats));
    assert.equal(panel.get("近戰 ATK"),Math.round(stats.atk));
    assert.equal(panel.get("遠程 ATK"),Math.round(stats.atkRanged));
    assert.equal(panel.get("基礎魔攻"),Math.round(stats.matk));
    return [stats.atk,stats.atkRanged,stats.matk,ctx.equipAtk,ctx.otherMatk];
  };
  const base=snapshot(null);
  assert.deepEqual(snapshot(312488).map((v,i)=>v-base[i]),[10,10,0,10,0]);
  assert.deepEqual(snapshot(312498).map((v,i)=>v-base[i]),[0,0,10,0,10]);
}
// Fixed equipment and rank. Measure at the hit boundary before size, DEF and variance.
for(const [job,id,rank,expected] of [["merchant","mammonite",10,2544],["merchant","cart_revolution",1,1060],["swordsman","bash",10,1696]]){
  const c={...q.OI(job,true),id:"damage-test",job,jobLevel:50,level:99,
    look:{gender:"m",hair:0,hairColor:0,cloth:0},roSkills:{[id]:rank},
    stats:{str:80,agi:60,dex:60,luk:1,int:1,vit:20}};
  c.inventory=[{uid:"axe",itemId:1363,cards:[],owner:c.id}];
  c.equipped={weapon:"axe"};
  const load=q.yg(c);
  if(job==="merchant")assert.equal(load.survivorSupportRanks.crazy_uproar,1);
  // Isolate the attack ratio from the automatically learned STR / ATK buff.
  const game=new q.Is(app,q.Oc(c),{},{...load,survivorSupportRanks:{},survivorExpeditionVersion:1,
    survivorExpedition:{sourceId:"prt_fild08",finalId:"lunatic"}},events,"prontera");
  assert.equal(game.skillLevel(id),1,id);
  assert.equal(game.stats.atk,424);
  assert.equal(q.survivorSkillCanCrit(id),false);
  const enemy=game.spawnEnemy("lunatic",1,false,{x:game.player.x+30,y:game.player.y});
  game.spawnHold=game.god=true;
  enemy.hp=enemy.maxHp=1e8;
  let raw;
  const damage=game.damageEnemy.bind(game);
  game.damageEnemy=(target,amount,hit)=>{
    if(hit.src===id&&!hit.survivorSecondary)raw??=amount;
    return damage(target,amount,hit);
  };
  for(let frame=0;frame<300&&raw===undefined;frame++){
    enemy.x=game.player.x+30;
    enemy.y=game.player.y;
    game.tick(1/30);
  }
  assert.equal(raw,expected,id+" must apply only its Renewal ratio");
  game.destroy();
}
if(process.env.SURVIVOR_BUILT_SCOPE==="maps"){
  const results=verifyExpeditionFinales().filter(row=>row.sourceId);
  if(process.argv[3])writeFileSync(process.argv[3],JSON.stringify(results,null,2));
  assert.equal(results.filter(r=>r.schedule).length,Object.keys(wiki.maps).length);
  assert.ok(results.every(r=>r.won&&!r.error));
  console.log("MAPS_OK",results.length);
  process.exit(0);
}
function verifyCelineCombat(){
 const c=q.survivorPreviewCharacter("mage");
 Object.assign(c,{level:250,inventory:[],equipped:{},cards:{}});
 const equip=(itemId,slot,card,refine=13)=>{
   const item={itemId,uid:"cel"+itemId,quality:0,refine,equipmentGrade:"A",cards:[null]};
   c.inventory.push(item);
   q.X5(c,item.uid,slot);
   assert.equal(c.equipped[slot],item.uid,"equip "+itemId);
   if(card){c.cards[card]=1;assert.equal(q.vb(c,item.uid,0,card),null)}
   return item;
 };
 const pin=equip(490866,"acc1");
 const charm=equip(490867,"acc2");
 equip(450272,"armor",27151);
 equip(18849,"head_top",27327);
 const granted=()=>q.survivorEquipmentGrantedRanks(c,null,false,()=>true);
 assert.equal(granted().ro_wl_recognizedspell,3);
 assert.equal(q.capsuleCardSide(27025),"acc2");
 assert.equal(q.capsuleCardFits(c,charm,27025),false);
 const stats=q.K5(c),ctx=stats.ext.renewalLoadout;
 assert.equal(ctx.cardSpecial.ankuChance,.014);
 assert.equal(ctx.otherMatk,619);
 assert.equal(ctx.affinityRates.magicDamageClass.boss,132);
 assert.equal(ctx.skillWeapons.delay,14);
 assert.ok(Math.abs(ctx.castHeal.fixedCastRate-.3)<1e-9);
 pin.equipmentGrade="";
 assert.equal(granted().ro_wl_recognizedspell,undefined);
 delete c.equipped.acc2;
 equip(2980,"acc2",null,0);
 assert.equal(granted().ro_pf_spiderweb,1);
 const game=new q.Is(app,q.Oc(c),{},{...q.yg(c),survivorExpeditionVersion:1,survivorExpedition:{sourceId:"moc_pryd06",finalId:"amon_ra"}},events,"pyramid");
 const boss=game.spawnBoss("amon_ra",game.player.x+32,game.player.y);
 game.time=10;game.hp=game.stats.maxHp;game.spawnHold=true;
 const queue=[],hits=[];
 game.schedule=(t,f)=>queue.push(f);
 game.enemiesInRadius=()=>[boss];game.priorityEnemies=()=>[boss];game.fxRoom=()=>false;
 game.damageEnemy=(e,d,h)=>{hits.push(h);return d};
 const drains=()=>{for(let i=0;queue.length&&i<120;i++)queue.shift()();queue.length=0};
 for(const [key,rank] of [["WL_SOULEXPANSION",5],["AG_SOUL_VC_STRIKE",4],["AG_MYSTERY_ILLUSION",4],["SS_ANTENPOU",8],["SO_VARETYR_SPEAR",10],["SO_EARTHGRAVE",5],["SO_PSYCHIC_WAVE",1],["WZ_FROSTNOVA",10]]){
   hits.length=0;
   q.survivorGearSpell(game,boss,key,rank);drains();
   assert.ok(hits.length&&hits.every(h=>h.survivorEquipmentProc),key+" missing proc damage or guard");
 }
 q.survivorGearSpell(game,boss,"AB_VITUPERATUM",1);drains();
 assert.ok(boss.survivorLexUntil>game.time,"Vituperatum");
 const ctx2=game.stats.ext.renewalLoadout;
 const s=ctx2.cardSpecial={4648:1,4650:1,27025:1,iceChance:.4};
 ctx2.capsuleProcs={};
 const e={def:{id:"test"},hp:100,x:game.player.x+32,y:game.player.y};
 const hurt=(kind,n)=>q.survivorCardOnHurt(game,e,10,false,false,false,kind,()=>n);
 let stun=0;game.applyStatus=(t,h)=>{stun+=h.stun??0};
 hurt("magic",0);assert.equal(stun,4.5);assert.ok(e.survivorSilenceUntil>10);
 assert.equal(e.upperFreezingUntil,undefined);
 hurt("weapon",.4);assert.equal(e.upperFreezingUntil,undefined);
 assert.equal(e.survivorProvoke.defensePct,55);
 hurt("weapon",.399);assert.equal(e.upperFreezingUntil,20);
 hits.length=0;
 s[27305]=1;
 const hit={src:"test",survivorAttackKind:"weapon",survivorWeaponRange:"ranged"};
 q.survivorCardOnHit(game,e,hit,10,()=>0);drains();assert.equal(hits.length,0);
 hit.survivorWeaponRange="melee";
 q.survivorCardOnHit(game,e,hit,10,()=>0);drains();
 assert.deepEqual(hits.map(h=>h.element),["fire","dark"]);
 const makeEnemy=x=>({def:{id:"test"},hp:100,x:game.player.x+x,y:game.player.y});
 game.walk={lineClear:()=>true};
 const targets=[64,96,256,288,352,384].map(makeEnemy);
 game.enemiesInRadius=()=>[...targets,boss];
 Object.assign(s,{4603:1,4592:1,ankuChance:.014});
 delete s[27305];
 q.survivorCardOnHit(game,e,hit,10,()=>0);for(const fn of queue.splice(0))fn();queue.length=0;
 assert.ok(targets[0].survivorStone&&targets[0].survivorSleepUntil>10&&targets[0].survivorCurseUntil>10);
 assert.ok(!targets[1].survivorStone&&!targets[1].survivorSleepUntil);
 game.recomputeStats=()=>{};
 hurt("magic",0);for(const fn of queue.splice(0))fn();queue.length=0;
 assert.equal(game.capsuleUntil.ankuPower,20);
 assert.ok(targets[4].survivorStone&&!targets[5].survivorStone);
 assert.ok(targets[2].survivorCurseUntil>10&&!targets[3].survivorCurseUntil);
 assert.ok(!boss.survivorStone&&!boss.survivorCurseUntil);
 ctx2.capsuleProcs={telescopeAid:true};
 game.hp=Math.floor(game.stats.maxHp/2);
 q.survivorRenewalSupport(game,{id:"ro_nv_firstaid",survivorCastRank:1},q.survivorRenewal.ro_nv_firstaid,null);
 assert.equal(game.capsuleUntil.ankuForm,15);
 queue.length=0;
 s[31026]=1;
 q.survivorCardOnHit(game,e,hit,10,()=>.029);
 q.survivorCardOnHit(game,e,{survivorAttackKind:"magic"},10,()=>.024);
 assert.equal(game.capsuleUntil.stefanFlee,20);
 assert.equal(game.capsuleUntil.stefanSpeed,20);
 for(const [kind,id] of [["weapon","ro_so_firewalk"],["singleMagic","ro_so_electricwalk"]]){
   hurt(kind,0);
   for(const fn of queue.splice(0))fn();
   assert.ok(game.survivorRenewalBuffs.get(id)?.until>game.time,id);
   if(kind==="singleMagic")assert.ok(!game.survivorRenewalBuffs.has("ro_so_firewalk"));
   queue.length=0;
 }
 game.destroy();
 console.log("CELINE_COMBAT_OK");
}
verifyCelineCombat();
verifyStartingCombatAndMonsterStats();
// Keep weapon variance out of the comparison. Run the native derived-stat,
 // basic, magic and incoming physical paths against the same target.
{
  const c={...q.survivorPreviewCharacter("star_gladiator"),level:275,emperor:true,upperJob:"sky_emperor",jobLevel:60,priorJobLevel:70};
  const target={def:{id:"poring"},x:0,y:0};
  function probe(traits){
    const stats=q.K5({...c,traits});
    stats.ext.renewalLoadout.mainWeapon=null;
    const game={stats,time:0,damageMultiplier:()=>1};
    const basic=critical=>q.survivorTaiwanBasicDamage(game,target,{}, {critical,profile:{multiplier:1}});
    const magic=q.survivorTaiwanMagicDamage(game,target,{src:"firebolt",element:"fire",survivorAttackKind:"magic",survivorTaiwanRatio:1});
    return {...stats.ext.renewalDerived,basic:basic(false),crit:basic(true),magic,
      taken:q.survivorIncomingWeaponDefense(game,target,10000)};
  }
  const base=probe({}),pow=probe({POW:30}),spl=probe({SPL:30}),con=probe({CON:25}),crt=probe({CRT:30}),sta=probe({STA:30});
  assert.equal(pow.statusAtk-base.statusAtk,150);
  assert.equal(spl.statusMatk-base.statusMatk,150);
  assert.equal(con.hit-base.hit,50);assert.equal(con.flee-base.flee,50);
  assert.ok(base.basic>0&&pow.basic>base.basic&&con.basic>base.basic);
  assert.ok(base.magic>0&&spl.magic>base.magic&&con.magic>base.magic);
  assert.equal(pow.magic,base.magic);assert.equal(spl.basic,base.basic);
  assert.equal(crt.basic,base.basic);assert.ok(crt.crit>base.crit);
  assert.ok(sta.taken<base.taken);
  console.log("TRAIT_COMBAT_OK",base.basic,pow.basic,base.magic,spl.magic,base.taken,sta.taken);
}
// Isolate target size and fusion on a live Sky Emperor combat instance.
{
 const id="ro_ske_rising_sun";
 const c={...q.survivorPreviewCharacter("star_gladiator"),level:265,emperor:true,upperJob:"sky_emperor",jobLevel:60,priorJobLevel:70,equipped:{},roSkills:{[id]:5}};
 const g=new q.Is(app,q.Oc(c),{},q.yg(c),events,"prontera");
 g.charExp=new q.Iw(c,{count:1});g.recomputeStats();
 const e=passiveTarget(g),ext=g.stats.ext,monster=q.survivorOriginalMonster(e);
 g.rebuildGrid();g.walk.lineClear=()=>true;
 g.auditBasicRoll=()=>.99;
 g.stats.critChance=0;
 ext.renewalLoadout.mainWeapon=null;
 const basic={src:g.basicAttack,element:"neutral"};
 const trace=[];
 g.auditCelestial=(h,crit,value)=>trace.push([h.src,crit,value]);
 const strike=h=>{
   e.hp=e.maxHp=1e8;
   const at=trace.length;
   g.damageEnemy(e,10000,{...h});
   assert.ok(trace.length>at&&e.hp<e.maxHp,JSON.stringify([h,trace.slice(-2)]));
   return trace[at];
 };
 const originalSize=monster.Size;
 try{
   // Fixed accuracy roll on the guaranteed-hit path, no equipment variance.
   g.survivorFusionCarried=true;
   g.survivorSpirit={id:"ro_sl_star",until:Infinity};
   const results=[];
   for(const [family,size] of [["sun","Small"],["moon","Medium"],["star","Large"]]){
     monster.Size=size;
     ext.renewalStarAnger={};
     const [,crit,base]=strike(basic);
     assert.equal(crit,true);
     for(const rank of [1,2,3]){
       q.survivorRenewalPassive(g.stats,rank,q.survivorRenewal["ro_sg_"+family+"_anger"]);
       const boosted=strike(basic)[2];
       const sum=265+g.stats.dex+g.stats.luk+(family==="star"?g.stats.str:0);
       const percent=Math.min(25*rank,Math.floor(sum/[0,9,6,3][rank]));
       if(rank===3)assert.equal(percent,75);
       assert.ok(Math.abs(boosted-base*(1+percent/100))<1e-6,JSON.stringify({family,rank,base,boosted,percent}));
     }
     results.push([family,base,strike(basic)[2]]);
     monster.Size=size==="Small"?"Large":"Small";
     assert.equal(strike(basic)[2],base);
   }
   ext.renewalStarAnger={};
   monster.Size=originalSize;
   assert.equal(q.survivorSkillCanCrit(id),false);
   const cast=()=>{
     const w=q.we[id].create();w.survivorBaseRank=w.survivorCastRank=5;
     const start=trace.length;
     e.hp=e.maxHp=1e8;
     w.fire(g,{kind:"enemy",e,all:[e]});
     const hits=trace.slice(start).filter(x=>x[0]===id);
     assert.ok(hits.length&&e.hp<e.maxHp,JSON.stringify(trace.slice(start)));
     return hits[0];
   };
   const on=cast();
   assert.equal(on[1],true);
   assert.equal(strike({...basic,final:true})[1],false);
   g.survivorSpirit=null;
   const off=cast();
   assert.equal(off[1],false);
   assert.ok(on[2]>off[2]);
   monster.Size="Small";
   g.auditBasicRoll=()=>.5;
   const [,normalCrit,normal]=strike(basic);
   assert.equal(normalCrit,false);
   q.survivorRenewalPassive(g.stats,3,q.survivorRenewal.ro_sg_sun_anger);
   assert.ok(Math.abs(strike(basic)[2]-normal*1.75)<1e-6);
   console.log("SKY_FUSION_ANGER_OK",JSON.stringify({results,on,off}));
 }finally{monster.Size=originalSize;g.destroy?.()}
}
// Render the HUD entry points with real skill factories, including passives and
// upper jobs, at both rank boundaries and with an over-cap in-run upgrade.
{
 const c=q.survivorPreviewCharacter("rogue"),load=q.yg(c);
 const g=new q.Is(app,q.Oc(c),{},load,events,"prontera");
 const errors=[];
 let rendered=0;
 for(const [id,s] of Object.entries(q.survivorRenewal)){
  for(const rank of new Set([1,s.rank]))try{
   const w=q.we[id].create?.();
   g.weapons=w?[w]:[];
   if(w){w.survivorBaseRank=rank;w.rank=59}
   g.loadout={...load,survivorAttackRanks:{[id]:rank},survivorSupportRanks:{[id]:rank},survivorPassiveRanks:{[id]:rank}};
   const tip=q.o4(g,id);
   assert.match(tip,/class="st-desc">[^<]+/);
   assert.ok(tip.includes(s.name)&&tip.includes("技能 Lv."+rank));
   assert.doesNotMatch(tip,/undefined|NaN|\[object Object\]/);
   if(s.key==="SC_FATALMENACE"&&rank===10)assert.match(tip,/1200% × 2/);
   g.buffs.clear();g.addBuff("ro_"+id,1,300,id);
   g.highReject=2;
   const buff=q.a4(g,id);
   assert.match(buff,/<li>[^<]+/);
   assert.doesNotMatch(buff,/undefined|NaN|\[object Object\]/);
   if(s.key==="ST_REJECTSWORD")assert.ok(buff.includes("反擊剩餘 2 次")&&buff.includes((15*rank)+"%"));
   rendered++;
  }catch(err){errors.push([id,rank,err.message.slice(0,85)])}
 }
 if(errors.length)console.log("HUD_ERRORS",errors.length,JSON.stringify(errors.slice(0,12)));
 assert.equal(errors.length,0);
 console.log("HUD_ALL_OK",Object.keys(q.survivorRenewal).length,rendered);
 g.destroy();
}

{
 const c=q.survivorPreviewCharacter("rogue");
 const g=new q.Is(app,q.Oc(c),{},q.yg(c),events,"prontera");
 const enemy=g.spawnEnemy("lunatic",g.mobHp,false,{x:g.player.x+26,y:g.player.y});
 enemy.hp=enemy.maxHp=1e8;g.rebuildGrid();
 const skill=q.survivorRenewal.ro_sc_fatalmenace,w=q.we[skill.id].create();
 const digits=[],queue=[];
 g.addNumber=(v,x,y,lift,color)=>{digits.push({v,lift,color});return {}};
 g.schedule=(dt,fn)=>queue.push([g.time+dt,fn]);
 g.stats.ext.renewalLoadout.weaponType="Dagger";
 g.stats.hit=9999;g.stats.atk=500;
 const before=enemy.hp;
 q.upperStrike(g,w,skill,10,[enemy],enemy,96,enemy);
 while(queue.length){queue.sort((a,b)=>a[0]-b[0]);const [t,run]=queue.shift();if(t>1)break;g.time=t;run()}
 console.log("FATAL_NUMBERS",digits,before-enemy.hp);
 assert.deepEqual(digits.map(n=>n.color),[0xffffff,0xffffff,0xffd329]);
 assert.equal(digits[0].v+digits[1].v,digits[2].v);
 assert.equal(digits[2].v,before-enemy.hp);
 assert.equal(new Set(digits.map(n=>n.lift)).size,3);
 g.destroy();
}
// Put the consumer first. The actual combat loop must still set the mark first.
{
 const c={...paceCharacter(q,"dancer","trouvere"),level:200,jobLevel:1};
 const whip={uid:"ai-whip",itemId:580005,quality:2,refine:0,cards:[]};
 c.inventory=[whip];c.equipped={};q.X5(c,whip.uid,"weapon");
 const shoot="ro_tr_rhythmshooting",blend="ro_tr_soundblend";
 const load=q.yg(c);
 load.survivorAttackRanks={[shoot]:5,[blend]:5};
 load.learned=[shoot,blend];
 const g=new q.Is(app,q.Oc(c),{},{...load,survivorExpeditionVersion:1,survivorExpedition:{sourceId:"prt_fild08",finalId:"poring"}},events,"prontera");
 g.spawnHold=true;g.god=true;g.expNext=1e12;g.walk.lineClear=g.walk.walkable=()=>true;
 const enemy=g.spawnEnemy("lunatic",g.mobHp,false,{x:g.player.x+25,y:g.player.y});
 enemy.hp=enemy.maxHp=1e12;
 const actions=[],commit=g.survivorCommitAttack;
 g.survivorCommitAttack=w=>{
  commit(w);
  if(w.id===shoot||w.id===blend)actions.push([w.id,enemy.upperSoundBlendUntil>g.time]);
 };
 g.weapons.sort((a,b)=>Number(b.id===shoot)-Number(a.id===shoot));
 for(const w of g.weapons)w.timer=0;
 for(let i=0;i<30*12;i++){enemy.x=g.player.x+25;enemy.y=g.player.y;g.tick(1/30)}
 console.log("BLEND_AI",g.weapons.map(w=>w.id).join(","),JSON.stringify(actions.slice(0,4)));
 assert.deepEqual(actions.slice(0,2),[[blend,true],[shoot,true]]);
 assert.ok(actions.filter(([id])=>id===blend).length>=2,"Sound Blend can be cast again while marked");
 g.destroy();
}
// Check every configured permanent skill in the live registry, including the
// stat-only entry buffs that have no weapon timer.
{
 const ids=Object.keys(q.survivorRenewal).filter(q.survivorPersistentBuff);
 const missing=ids.filter(id=>!q.survivorEntrySupports.has(id)&&!q.survivorAutomaticSupport(id));
 assert.deepEqual(missing,[]);
 for(const id of ids){
  assert.ok(q.survivorUsesSupportChannel(id),id);
  assert.ok(q.re.icons.has(q.we[id].icon),id+" missing icon");
 }
 const selected=["angelus","concentration","blessing","increase_agi"];
 const sample=(disabled,custom=false)=>{
  const c={...paceCharacter(q,"super_novice","hyper_novice"),id:"entry-buffs",level:250,jobLevel:70,
   roSkills:{divine_protection:5,heal:3,owls_eye:3,vultures_eye:1,...Object.fromEntries(selected.map(id=>[id,10]))}};
  const key=q.survivorSupportPreferenceKey(c,custom),other=q.survivorSupportPreferenceKey(c,!custom);
  assert.notEqual(key,other);
  const basic={priority:custom?3:1,interval:custom?2:.5};
  q.setChestUi({preferences:{supportDisabled:{[key]:disabled,[other]:selected.filter(id=>!disabled.includes(id))},
   castRules:{[key]:{basic}}}});
  let load;
  try{
   load=q.yg(c,undefined,custom);
   assert.equal(load.survivorCustomSkills,custom);
   assert.deepEqual(load.survivorCastRules.basic,basic);
   const options=q.survivorConfiguredSupportRanks(c,load.weapon?.wtype,load.shield);
   for(const id of selected)assert.equal(options[id],10,id);
  }finally{q.setChestUi(null)}
  const g=new q.Is(app,q.Oc(c),{},{...load,survivorExpeditionVersion:1,survivorExpedition:{sourceId:"prt_fild08",finalId:"poring"}},events,"prontera");
  try{
   for(const id of selected){
    const enabled=!disabled.includes(id);
    assert.equal(g.survivorPermanentSkills.has(id),enabled,id);
    assert.equal(g.activeBuffs().filter(b=>b.skill===id&&b.left===Infinity).length,Number(enabled),id);
    assert.equal(g.weapons.some(w=>w.id===id),false);
   }
   return [g.stats.agi,g.stats.dex,g.stats.def];
  }finally{g.destroy()}
 };
 const active=sample([]),off=sample(["concentration","angelus"]);
 assert.deepEqual(sample([],true),active);
 assert.deepEqual(sample(["concentration","angelus"],true),off);
 console.log("AREA_SKILLS_OK");
 assert.ok(active[0]>off[0]&&active[1]>off[1]&&active[2]>off[2],JSON.stringify({active,off}));
 console.log("ENTRY_SUPPORTS_OK",ids.length,active,off);
}
{
 const c={...paceCharacter(q,"gunslinger"),id:"gun-movement",level:99,jobLevel:70,roSkills:{madness_canceller:1}};
 const load=q.yg(c);
 load.survivorSupportRanks={madness_canceller:1};
 const g=new q.Is(app,q.Oc(c),{},{...load,survivorExpeditionVersion:1,survivorExpedition:{sourceId:"prt_fild08",finalId:"poring"}},events,"prontera");
 try{
  assert.ok(g.stats.ext.survivorMadnessCancel);
  g.spawnHold=true;
  g.deterministic=true;g.moveTicks=0;g.replayMoves=[100,0];
  g.walk.resolve=(_x,_y,x,y)=>[x,y];
  const start=g.player.x;
  g.tick(1/30);
  assert.ok(g.player.x>start,"Madness Canceller blocked movement");
  console.log("GUN_MOBILITY_OK");
 }finally{g.destroy()}
}
{
 const id="ro_hn_overcoming_crisis";
 assert.equal(q.survivorSkillCanCrit("ro_hn_mega_sonic_blow"),true);
 const sample=rank=>{
  const c={...paceCharacter(q,"super_novice","hyper_novice"),id:"novice-crisis",level:250,jobLevel:65,
   roSkills:{ro_hn_selfstudy_tatics:5,ro_hn_selfstudy_socery:5,[id]:rank}};
  const load=q.yg(c);
  assert.equal(load.survivorSupportRanks[id]??0,rank);
  const g=new q.Is(app,q.Oc(c),{},{...load,survivorExpeditionVersion:1,survivorExpedition:{sourceId:"prt_fild08",finalId:"poring"}},events,"prontera");
  try{
   const values=()=>[g.stats.maxHp,g.stats.ext.renewalLoadout.traits.patk,g.stats.ext.renewalLoadout.traits.smatk];
   const result=values();
   if(rank){
    assert.equal(g.hp,g.stats.maxHp);
    assert.equal(g.survivorRenewalBuffs.get(id)?.until,Infinity);
    g.hp-=500;
    g.time+=301;
    g.recomputeStats();
    assert.equal(g.hp,g.stats.maxHp-500);
    assert.deepEqual(values(),result);
   }
   return result;
  }finally{g.destroy()}
 };
 const baseline=sample(0);
 for(let r=1;r<=5;r++)assert.deepEqual(sample(r).map((n,i)=>n-baseline[i]),[15000*r,3*r,3*r]);
 console.log("NOVICE_CRISIS_OK");
}
// Use learned ranks through the native loadout on all three Novice stages.
for(const upperJob of [undefined,...paceRoutes.super_novice]){
 const sample=(blessing,increase_agi,disabled=false)=>{
  const c={...paceCharacter(q,"super_novice",upperJob),id:"novice-buff",level:upperJob?250:99,jobLevel:70,
   roSkills:{heal:3,divine_protection:5,blessing,increase_agi}};
  const key=q.survivorSupportPreferenceKey(c);
  if(disabled)q.setChestUi({preferences:{supportDisabled:{[key]:["blessing","increase_agi"]}}});
  let load;
  try{load=q.yg(c)}finally{if(disabled)q.setChestUi(null)}
  if(disabled)blessing=increase_agi=0;
  assert.equal(load.survivorSupportRanks.blessing??0,blessing);
  assert.equal(load.survivorSupportRanks.increase_agi??0,increase_agi);
  const game=new q.Is(app,q.Oc(c),{},{...load,survivorExpeditionVersion:1,survivorExpedition:{sourceId:"prt_fild08",finalId:"poring"}},events,"prontera");
  const values=()=>{
   const t=game.stats;
   return {str:t.str,int:t.int,dex:t.dex,agi:t.agi,speed:t.speedMult,hit:t.ext.renewalDerived.hit,
    aspd:t.ext.renewalDerived.equipmentAspd,interval:q.survivorSharedAttackInterval(game)};
  };
  const v=values();
  for(const [id,rank] of Object.entries({blessing,increase_agi})){
   const icons=game.activeBuffs().filter(b=>b.skill===id);
   assert.equal(icons.length,rank?1:0);
   if(rank)assert.equal(icons[0].left,Infinity);
  }
  assert.equal(game.passives.get("blessing")??0,blessing);
  assert.equal(game.passives.get("increase_agi")??0,increase_agi);
  assert.equal(game.weapons.some(w=>["blessing","increase_agi"].includes(w.id)),false);
  game.time+=300;
  game.recomputeStats();
  assert.deepEqual(values(),v);
  game.destroy?.();
  return v;
 };
 const base=sample(0,0),bless=sample(10,0),slow=sample(0,1),agi=sample(0,10);
 for(const key of ["str","int","dex"])assert.equal(bless[key]-base[key],10);
 assert.deepEqual(sample(10,10,true),base);
 assert.equal(bless.hit-base.hit,30);
 assert.equal(slow.agi-base.agi,3);
 assert.equal(agi.agi-base.agi,12);
 assert.ok(agi.speed>base.speed&&agi.aspd>slow.aspd&&slow.aspd>base.aspd);
 assert.ok(agi.interval<slow.interval&&slow.interval<base.interval);
 console.log("NOVICE_BUFF_OK",upperJob??"super_novice",JSON.stringify({base,bless,slow,agi}));
}
{
 const passive=(job,upperJob,roSkills,itemId)=>{
  const c={...paceCharacter(q,job,upperJob),level:285,jobLevel:70,roSkills,inventory:[],equipped:{}};
  if(itemId){c.inventory.push({uid:"passive",itemId,quality:2,refine:0,cards:[]});q.X5(c,"passive","weapon");assert.equal(c.equipped.weapon,"passive")}
  return q.K5(c).ext.renewalLoadout;
 };
 for(const [id,s] of Object.entries(q.survivorRenewal)){
  if(s.upper)assert.doesNotMatch(q.survivorRenewalDescription(id,1),/技能公式等級|技能公式精熟等級/,id);
 }
 for(const r of [1,5,10]){
  const gun=n=>passive("gunslinger","night_watch",{ro_nw_grenade_mastery:n});
  const a=gun(0),z=gun(r);
  assert.equal(z.traitValues.CON-a.traitValues.CON,r);
  assert.equal(z.traits.accuracy-a.traits.accuracy,2*r);
  assert.equal(z.allocatedTraits.CON,a.allocatedTraits.CON);
  assert.ok(q.survivorRenewalDescription("ro_nw_grenade_mastery",r).includes("CON +"+r));
  const novice=(x,y)=>passive("super_novice","hyper_novice",{ro_hn_selfstudy_tatics:x,ro_hn_selfstudy_socery:y}).traits;
  const base=novice(0,0);
  assert.equal(novice(r,0).patk-base.patk,r);
  assert.equal(novice(0,r).smatk-base.smatk,r);
  if(r>5)continue;
  for(const [job,upper,w] of [["dancer","trouvere",580005],["bard","troubadour",570005],["dancer","trouvere",undefined]]){
   const stage=n=>passive(job,upper,{ro_tr_stage_manner:n},w).traits;
   for(const key of ["patk","smatk"])assert.equal(stage(r)[key]-stage(0)[key],w?3*r:0,job+" "+key);
  }
  assert.ok(q.survivorRenewalDescription("ro_tr_stage_manner",r).includes("各 +"+3*r));
 }
 console.log("PASSIVE_EFFECTS_OK");
}
for(const tier of [undefined,"spirit_handler"]){
 const cat={...paceCharacter(q,"summoner",tier),level:205,jobLevel:60,roSkills:{ro_su_soulattack:1,ro_su_spiritofland:1}};
 const load=q.yg(cat);
 const g=new q.Is(app,q.Oc(cat),{},{...load,survivorExpeditionVersion:1,survivorExpedition:{sourceId:"prt_fild08",finalId:"poring"}},events,"prontera");
 assert.equal(g.stats.ext.renewalLoadout.upperRanks?.ro_su_spiritofland,1);
 assert.equal(g.weaponBasic,"atk_bow");
 assert.ok(g.weapons.find(w=>w.id===g.basicAttack).reach(g)>=15*32);
}
console.log("DORAM_SOUL_ATTACK_OK");
// Solo Blackmist follows Hidden Card, including past the original 300 s.
let blackmistBaseDex;
for(const [grade,on] of [["A",false],["B",true],["A",true]]){
 const c={...paceCharacter(q,"gunslinger","night_watch"),level:200,jobLevel:1};
 c.inventory=[{uid:"blackmist",itemId:480894,refine:13,equipmentGrade:grade,cards:[null]}];c.equipped={};
 q.X5(c,"blackmist","garment");assert.equal(c.equipped.garment,"blackmist");
 const load=q.yg(c);
 load.survivorSupportRanks=on?{ro_nw_hidden_card:10}:{};
 load.survivorAttackRanks={};
 const g=new q.Is(app,q.Oc(c),{},{...load,survivorExpeditionVersion:1,survivorExpedition:{sourceId:"prt_fild08",finalId:"poring"}},events,"prontera");
 g.spawnHold=true;g.god=true;
 for(let i=0;i<90;i++)g.tick(1/30);
 const active=grade==="A"&&on;
 const cds=()=>["only_one_bullet","spiral_shooting","magazine_for_one"].map(k=>q.survivorIndependentCooldown(g,{id:"ro_nw_"+k,rank:5}));
 if(!on)blackmistBaseDex=g.stats.dex;
 for(const seconds of [3,301,600]){
   g.time=seconds;g.tick(1/30);g.recomputeStats();
   assert.equal(g.stats.dex,blackmistBaseDex+(active?100:0),"Blackmist DEX "+grade+" "+on+" "+seconds);
   assert.deepEqual(cds(),active?[.25,.35,.35]:[.35,.5,.5]);
   if(on)assert.equal(g.survivorRenewalBuffs.get("ro_nw_hidden_card").until,Infinity);
 }
}
console.log("BLACKMIST_OK");
// Compare the character tree and Wiki with unmodified combat timers at every rank.
{
 let skills=0,ranks=0,positive=0;
 for(const [id,s] of Object.entries(q.survivorRenewal)){
  const row=wiki.skills[id];
  if(s.triggerOnly||s.equipment)assert.equal(row,undefined,id);
  else assert.equal(row?.max,s.rank,id+" Wiki ranks");
  for(let rank=1;rank<=s.rank;rank++){
   const label=id+" Lv."+rank;
   const timing=q.survivorBaseSkillTiming(id,rank);
   const weapon={id,survivorCastRank:rank,mod:()=>({})};
   const delay=Math.round(q.survivorSkillSharedDelay({stats:{}},weapon)*1000);
   if(timing===null){
    assert.ok(!row||!Object.hasOwn(row,"timings"),label+" unexpected Wiki timers");
    assert.ok(!q.survivorAttackCard(id),label+" missing attack timers");
    if(delay&&q.survivorRenewalAllowed(id)&&q.survivorAutomaticSupport(id))
     assert.ok(q.survivorPersistentBuff(id),label+" missing support delay");
    continue;
   }
   assert.ok(row&&Array.isArray(row.timings)&&row.timings.length===row.max,label+" Wiki timers");
   assert.deepEqual(row.timings[rank-1],timing,label+" Wiki mismatch");
   const cd=Math.round(q.survivorIndependentCooldown({},weapon)*1000);
   const value=v=>(Array.isArray(v)?v[Math.min(rank,v.length)-1]:v)??0;
   assert.deepEqual(timing,{cd,delay,cast:value(s.cast),fixed:value(s.fixed)},label+" base milliseconds");
   assert.ok(Object.values(timing).every(ms=>Number.isInteger(ms)&&ms>=0),label);
   if(rank===1)skills++;
   ranks++;
   if(delay)positive++;
  }
 }
 assert.equal(wiki.skills.ro_wh_fragment_bolt.alias,"碎片之箭");
 assert.deepEqual(wiki.skills.ro_wh_fragment_bolt.timings[0],{cd:700,delay:500,cast:1000,fixed:1000});
 assert.deepEqual(wiki.skills.ro_em_psychic_stream.timings.map(t=>t.delay),[1500,1250,1000,750,500]);
 assert.deepEqual(wiki.skills.ro_hn_ground_gravitation.timings[3],{cd:5000,delay:1800,cast:3200,fixed:1500});
 assert.deepEqual(wiki.skills.ro_iq_brokenheaven.timings[0],{cd:700,delay:0,cast:0,fixed:0});
 assert.deepEqual(wiki.skills.bash.timings[0],{cd:0,delay:0,cast:0,fixed:0});
 // Lower-job supports require full registration before the Wiki is generated.
 assert.deepEqual(wiki.skills.ro_pr_aspersio.timings[0],{cd:0,delay:2000,cast:0,fixed:0});
 assert.deepEqual(wiki.skills.stone_curse.timings[0],{cd:0,delay:0,cast:800,fixed:200});
 assert.deepEqual(wiki.skills.ro_al_pneuma.timings[0],{cd:0,delay:0,cast:0,fixed:0});
 // These permanent effects also have a repeatable heal or cleanse.
 for(const id of ["ro_su_bunchofshrimp","ro_su_grooming","ro_su_purring"])
  assert.equal(wiki.skills[id].timings[0].delay,1000,id);
 for(const id of ["cicada","ro_gc_createnewpoison","ro_wh_primed_trap","ro_sl_alchemist","ro_kr_ground_bloom"])
  assert.equal(q.survivorBaseSkillTiming(id,1),null,id);
 console.log("SKILL_TIMINGS_OK",{skills,ranks,positive});
}
// Check every registered rank, including skills absent from the starting loadout.
{
 const chain={script:{survivorRaid:{routeId:"gauntlet",custom:true},survivorExpedition:{customRaid:true}}};
 const worldB={towerRun:{world:true,worldB:true}};
 let ranks=0,positive=0;
 const fourth=new Set(),jobs=new Set();
 for(const [id,skill] of Object.entries(q.survivorRenewal)){
  for(let rank=1;rank<=skill.rank;rank++){
   const weapon={id,survivorCastRank:rank};
   const base=q.survivorIndependentCooldown({},weapon);
   assert.ok(Number.isFinite(base)&&base>=0,id);
   ranks++;
   if(base>0){
    positive++;
    const upper=q.survivorUpperData[skill.key];
    if(upper?.tier===4){fourth.add(id);jobs.add(upper.owner)}
   }
   for(const [mode,route] of [["gauntlet",chain],["worldB",worldB]]){
    const survivorCustomPerks={mode,level:95};
    const boosted=q.survivorIndependentCooldown({...route,survivorCustomPerks},weapon);
    assert.ok(Math.abs(boosted-base*.05)<1e-9,id+" Lv."+rank+" "+mode);
    const ordinary=route===chain?{script:{survivorRaid:{sourceId:"thor_v03",bossOnly:true}}}:{towerRun:{world:true}};
    assert.equal(q.survivorIndependentCooldown({...ordinary,survivorCustomPerks},weapon),base,id);
   }
  }
 }
 assert.ok(fourth.has("ro_abc_abyss_square")&&fourth.has("ro_abc_abyss_flame"));
 console.log("GAUNTLET_ALL_COOLDOWNS_OK",{ranks,positive,fourth:fourth.size,jobs:jobs.size});
}
// Exercise real casts, timers and basic attacks together, including inherited buffs.
for(const [id,skill] of Object.entries(q.survivorRenewal)){
 if(skill.kind==="highSupport")assert.equal(q.survivorUsesSupportChannel(id),!skill.control&&skill.key!=="ST_FULLSTRIP",id);
}
for(const [job,tiers] of Object.entries(paceRoutes)){
 for(const upperJob of (job==="star_gladiator"?tiers:[undefined,...tiers])){
 for(const mode of (["trouvere","troubadour"].includes(upperJob)?["off","songs","sonata"]:["off","on"])){
 const on=mode!=="off";
 const c={...paceCharacter(q,job,upperJob),level:upperJob?200:99,jobLevel:1};
 c.stats.agi=77;
 if(upperJob==="spirit_handler")c.roSkills={...c.roSkills,ro_sh_commune_with_ki_sul:1};
 if(["bard","dancer"].includes(job)&&upperJob){
  const w={uid:"pace-performance",itemId:job==="bard"?570005:580005,quality:2,refine:0,cards:[]};
  c.inventory=[w];c.equipped={};q.X5(c,w.uid,"weapon");assert.equal(c.equipped.weapon,w.uid);
 }
 const load=q.yg(c);
 load.survivorSupportRanks={};load.survivorAttackRanks={}; // Isolate the support channel from auto-equipped quest attacks.
 const ids=(q.survivorHighData.jobs[c.emperor?"star_emperor":job]??[]).filter(r=>q.survivorAutomaticSupport(r.id)&&q.survivorUsesSupportChannel(r.id));
 if(job==="wizard"){
  if(upperJob)ids.push(q.survivorRenewal.ro_wl_telekinesis_intense);
  if(upperJob==="arch_mage")ids.push(q.survivorRenewal.ro_ag_climax);
  const coat=Object.keys(q.survivorRenewal).find(id=>q.survivorRenewal[id].kind==="energyCoat");
  assert.ok(coat);
  ids.push({id:coat,max:1});
  load.survivorSupportRanks={};
 }
 if(job==="monk")ids.push({id:"fury",max:q.survivorRenewal.fury.rank});
 if(upperJob==="sura")ids.push(q.survivorRenewal.ro_sr_raisingdragon);
 if(upperJob==="inquisitor")ids.push(q.survivorRenewal.ro_iq_firm_faith);
 const bioBuffIds=["ro_bo_researchreport","ro_gn_cartboost","ro_bo_creeper","ro_bo_woodenwarrior","ro_bo_wooden_fairy","ro_bo_helltree"];
 if(upperJob==="biolo")for(const id of bioBuffIds){
   assert.ok(q.survivorAutomaticSupport(id),id);
   ids.push(q.survivorRenewal[id]);
 }
 const solo=job==="priest"?["hp_assumptio",...(upperJob?["ab_secrament","ab_expiatio","ab_highnessheal"]:[]),...(upperJob==="cardinal"?["cd_competentia","cd_argutus_vita","cd_argutus_telum","cd_benedictum","cd_religio"]:[])]:
  ["trouvere","troubadour"].includes(upperJob)?["tr_pron_march","tr_musical_interlude","tr_jawaii_serenade","tr_mystic_symphony",...(mode==="sonata"?["tr_kvasir_sonata"]:[])]:
  upperJob==="wanderer"?["wa_swing_dance","wa_symphony_of_lover","wa_moonlit_serenade","wm_dance_with_wug","wm_lerads_dew","wm_frigg_song","wm_sircleofnature","wm_unlimited_humming_voice"]:
  upperJob==="kagerou"||upperJob==="oboro"?["ko_izayoi","ko_meikyousisui","ko_kahu_enten","ko_hyouhu_hubuki","ko_dohu_koukai","ko_kazehu_seiran",...(upperJob==="oboro"?["ob_zangetsu"]:[])]:
  upperJob==="shinkiro"||upperJob==="shiranui"?["ko_hyouhu_hubuki","ss_four_charm"]:
  upperJob==="elemental_master"?["so_striking","so_firewalk","pf_fogwall","so_warmer","em_elemental_integration","em_spell_enchanting"]:
  upperJob==="meister"?["ws_cartboost","ws_overthrustmax","ws_meltdown","nc_acceleration","nc_hovering","nc_shapeshift","nc_neutralbarrier","mt_d_machine","mt_summon_abr_infinity","mt_summon_abr_battle_warior","mt_summon_abr_dual_cannon"]:
  job==="summoner"?["su_stoop","su_arclousedash","su_bunchofshrimp","su_chattering",...(upperJob==="spirit_handler"?["sh_temporary_communion","sh_blessing_of_mystical_creatures"]:[])]:
  upperJob==="soul_reaper"?["sp_soulcollect","sp_soulfairy"]:
  upperJob==="soul_ascetic"?["sp_soulcollect","soa_talisman_of_protection","soa_talisman_of_magician"]:
  upperJob==="night_watch"?["rl_e_chain","rl_heat_barrel","nw_hidden_card","nw_intensive_aim","nw_auto_firing_launcher","nw_grenade_fragment"]:
  upperJob==="hyper_novice"?["hn_rulebreak","hn_breakinglimit","nv_helpangel","hn_overcoming_crisis"]:[];
 for(const key of solo){
  const row=q.survivorRenewal["ro_"+key];
  assert.ok(q.survivorAutomaticSupport(row.id),key);ids.push(row);
 }
 if(on)load.survivorSupportRanks=Object.fromEntries(ids.map(r=>[r.id,r.max]));
 const game=new q.Is(app,q.Oc(c),{},{...load,survivorExpeditionVersion:1,survivorExpedition:{sourceId:"prt_fild08",finalId:"poring"}},events,"prontera");
 if(upperJob==="biolo")game.charExp=new q.Iw(c);
 game.spawnHold=true;game.god=true;game.expNext=1e12;
 game.walk.lineClear=game.walk.walkable=()=>true;
 const enemy=game.spawnEnemy("lunatic",game.mobHp,false,{x:game.player.x+25,y:game.player.y});enemy.hp=enemy.maxHp=1e9;
 if(job==="priest"&&upperJob&&on)game.hp=1;
 const actions=[],commit=game.survivorCommitAttack;const intervals=[];
 game.survivorCommitAttack=w=>{
   const before=game.survivorAttackReadyAt;
   commit(w);
   if(w.id===game.basicAttack)intervals.push(q.survivorSharedAttackInterval(game));
   else assert.equal(game.survivorAttackReadyAt,before,w.id+" took a basic action");
   actions.push([w.id,+game.time.toFixed(2)])};
 for(const w of game.weapons)w.timer=0;
 for(let i=0;i<30*15;i++){enemy.x=game.player.x+25;enemy.y=game.player.y;game.tick(1/30)}
 const times=actions.filter(a=>a[0]===game.basicAttack).map(a=>a[1]);
 const label=[job,upperJob,mode].join("/");
 assert.ok([game.player.x,game.player.y,game.hp,game.stats.maxHp].every(Number.isFinite),label+" non-finite combat state");
 if(["trouvere","troubadour"].includes(upperJob)&&on){
  const ext=game.stats.ext,traits=ext.renewalLoadout.traits;
  const paired=mode==="sonata",factor=paired?2:1;
  assert.equal(!!ext.upper.kvasir,paired);
  for(const [key,value] of [["patk",15],["smatk",15],["res",30]])
   assert.equal(traits[key]-(ext.upperBaseTraits[key]??0),factor*value,label+" "+key);
  for(const magic of [false,true]){
   const target={upperEffects:{[magic?"TR_GEF_NOCTURN":"TR_AIN_RHAPSODY"]:{until:game.time+30,r:5}}};
   assert.equal(q.upperResistance(game,target,300,magic),300-factor*25);
  }
  console.log("KVASIR_OK",mode,factor);
 }
 if(job==="knight"){
   assert.equal(!!game.stats.ext.renewalBerserk,on,label);
   if(on){
     assert.ok(actions.every(([id])=>id===game.basicAttack),label);
     assert.equal(game.survivorCanAttack({id:"bash"}),false);
     console.log("BERSERK_BASIC_ONLY",label,times.length);
   }
 }
 if(upperJob==="biolo"){
   assert.ok(!("upperAP" in game.snapshot().charExp));
   for(const id of bioBuffIds){
     assert.equal(game.survivorPermanentSkills.has(id),on,label+" "+id);
     assert.equal(actions.filter(([key])=>key===id).length,0,label+" "+id);
   }
 }
 if(solo.length||job==="monk"||job==="wizard")for(const row of ids){
   if(row.id==="ro_su_stoop"){
     assert.equal(game.survivorPermanentSkills.has(row.id),false);
     assert.equal(actions.some(([id])=>id===row.id),on,label);
     assert.ok(!game.stats.ext.upper?.stoop,label+" stoop still active after 15s");
     continue;
   }
   if(["ro_ab_highnessheal","ro_pf_fogwall","ro_so_warmer"].includes(row.id)){
   assert.equal(actions.some(([id])=>id===row.id),on,label);
   assert.equal(game.survivorPermanentSkills.has(row.id),false);
   continue;
  }
  const blocked=["ro_wa_symphony_of_lover","ro_wa_moonlit_serenade","ro_wm_lerads_dew","ro_wm_sircleofnature","ro_wm_unlimited_humming_voice","ro_ko_dohu_koukai","ro_ko_kazehu_seiran"].includes(row.id)||row.id==="ro_ko_hyouhu_hubuki"&&solo.includes("ko_kahu_enten");
   assert.equal(game.survivorPermanentSkills.has(row.id),on&&!blocked,row.id);
 }
 assert.ok(times[0]<.05,label);
 assert.ok(actions.length>times.length||game.survivorPermanentSkills.size||!on||!ids.length,label);
 for(const id of game.survivorPermanentSkills){assert.ok(!actions.some(a=>a[0]===id),id);if(q.survivorRenewal[id].kind==="energyCoat")assert.equal(game.survivorEnergyCoatUntil,Infinity,id);
 else assert.equal(game.survivorRenewalBuffs?.get(id)?.until,Infinity,id);}
 assert.ok(times.length>8,label);
 for(let i=1;i<times.length;i++)assert.ok(Math.abs(times[i]-times[i-1]-intervals[i-1])<.05,label+" "+times);
 assert.ok(game.time-times.at(-1)<intervals.at(-1)+.05,label);
 game.destroy();
 }}}
console.log("ADVANCED_SUPPORT_PACE_OK");
{
 const c={...paceCharacter(q,"alchemist","biolo"),level:200,jobLevel:1,roSkills:{call_homunculus:1}};
 assert.ok(q.survivorAutomaticSupport("call_homunculus"));
 const sample=(id,carry=true,boost=true)=>{
   const actor={...c,homunculusS:id,overedBoost:boost};
   const load=q.yg(actor);
   if(id)assert.equal(load.survivorConsumables.homunculusS,id);
   assert.equal(load.survivorSupportRanks.call_homunculus,1);
   load.survivorSupportRanks=carry?{call_homunculus:1}:{};
   load.survivorAttackRanks={};
   const game=new q.Is(app,q.Oc(actor),{},{...load,survivorExpeditionVersion:1,survivorExpedition:{sourceId:"prt_fild08",finalId:"poring"}},events,"prontera");
   game.recomputeStats();game.recomputeStats();
   const {ext}=game.stats,d=ext.renewalDerived,t=ext.renewalLoadout.traits;
   const result={key:ext.homunculusS,atk:game.stats.atk,baseAtk:ext.renewalConditional.baseAtk,
    patk:t.patk??0,res:t.res??0,mres:t.mres??0,def:d.hardDef,mdef:d.hardMdef,flee:d.flee,interval:q.survivorSharedAttackInterval(game)};
   if(id==="eira"&&carry){
    game.hp=0;game.runeResolveDeath();
    assert.equal(game.revivesUsed,1);assert.equal(game.hp,game.stats.maxHp);
   }
   game.destroy();
   return result;
 };
 const base=sample(""),fire=sample("dieter"),wall=sample("bayeri"),wind=sample("eira");
 assert.deepEqual(sample("eleanor"),base);
 assert.deepEqual(sample("dieter",false),base);
 assert.deepEqual(sample("sera"),{...base,key:"sera"});
 assert.deepEqual(sample("eira",true,false),{...base,key:"eira"});
 assert.equal(fire.key,"dieter");
 assert.equal(fire.baseAtk-base.baseAtk,475);assert.equal(fire.patk-base.patk,15);
 assert.equal(wall.def-base.def,500);assert.equal(wall.mdef-base.mdef,150);
 assert.equal(wall.res-base.res,30);assert.equal(wall.mres-base.mres,30);
 assert.equal(wind.flee,600);assert.equal(wind.interval,.2);assert.equal(wind.def,Math.floor(base.def/2));
 console.log("HOMUNCULUS_OWNER_BUFFS_OK");
}
{
 const id="ro_st_rejectsword",mob={},hits=[];
 const game={time:0,highReject:3,stats:{ext:{highRejectRate:.75}},survivorRenewalBuffs:new Map([[id,{until:300}]]),
   buffs:new Map([["ro_"+id,{}]]),recomputeStats(){this.refreshed=true},damageEnemy(e,n,h){assert.equal(e,mob);assert.equal(h.src,id);hits.push(n)}};
 assert.equal(q.survivorRejectSword(game,mob,101,false,()=>0),101);
 assert.equal(q.survivorRejectSword(game,mob,101,true,()=>.75),101);
 assert.equal(game.highReject,3);
 for(let i=0;i<3;i++)assert.equal(q.survivorRejectSword(game,mob,101,true,()=>.749),50);
 assert.equal(q.survivorRejectSword(game,mob,101,true,()=>0),101);
 assert.deepEqual(hits,[50,50,50]);
 assert.ok(game.refreshed&&!game.buffs.size&&!game.survivorRenewalBuffs.size);
 const only=[];
 for(const [id,s] of Object.entries(q.survivorRenewal)){
   for(let r=1;r<=s.rank;r++)assert.doesNotMatch(q.survivorRenewalDescription(id,r),/單人版|單人適配|單人調整|倖存者適配|undefined|NaN/,id);
   if(!q.survivorRenewalDescription(id,1).startsWith("僅作學習前置"))continue;
   assert.equal(q.survivorRenewalAllowed(id),false,id);
   assert.ok(!q.survivorAutomaticSupport(id)&&!q.survivorAttackCard(id)&&!q.we[id].create&&!q.we[id].passive,id);
   only.push(s.key);
 }
 for(const key of ["ST_FULLSTRIP","ST_PRESERVE","ST_CHASEWALK","RG_STRIPARMOR","RG_STRIPSHIELD","RG_STRIPHELM","RG_STRIPWEAPON","SC_STRIPACCESSARY","ABC_STRIP_SHADOW","GC_WEAPONCRUSH"])assert.ok(only.includes(key),key);
 console.log("PREREQUISITE_ONLY",only.length,"REJECT_SWORD_OK");
}
{
  const healed=[],g={hp:1,basicAttack:"atk_bow",stats:{maxHp:1000,ext:{renewalLoadout:{cardSpecial:{4115:1}}}},trickleHeal:n=>healed.push(n)};
  g.stealLife=q.Is.prototype.stealLife.bind(g);
  for(const kind of ["magic","misc"])q.survivorHunterFlyDrain(g,{survivorAttackKind:kind},100,()=>0);
  q.survivorHunterFlyDrain(g,{src:"atk_bow"},100,()=>.03);
  q.survivorHunterFlyDrain(g,{src:"atk_bow"},100,()=>.029);
  q.survivorHunterFlyDrain(g,{survivorAttackKind:"weapon"},10000,()=>0);
  assert.deepEqual(healed,[15,50]);
}
const highIds=[];let highCasts=0;
for(const [job,rows] of Object.entries(q.survivorHighData.jobs)){
  const emperor=job==="star_emperor";
  const c={...q.survivorPreviewCharacter(emperor?"star_gladiator":job),level:99,jobLevel:50};
  c.jobProgress={[secondParents[c.job]]:{level:50,skills:{}}};
  const first=rebirth(c,job);
  assert.equal(q.survivorFreeStats(first),q.survivorFreeStats(c)+(emperor?0:52));
  first.jobLevel=50;
  const high={...(emperor?first:switchJob(first,job,true)),jobLevel:70};
  for(const {id,key,max} of rows){
    const learned=learnJobSkill(q.survivorHighTree(high),high,key,max,true);
    assert.ok(learned,key);
    assert.equal(learned.roSkills[id],max);
    highIds.push(id);
    const skill=q.survivorRenewal[id];
    assert.ok(skill.advanced,key);
    assert.ok(q.survivorEquipPreviewWeapons(learned,[id]),key+" gear");
    const load=q.yg(learned);
    const ranks=skill.kind==="attack"?load.survivorAttackRanks:skill.kind==="highKatar"?load.survivorPassiveRanks:load.survivorSupportRanks;
    if(skill.kind==="highUtility")assert.ok(!ranks[id]&&!load.survivorAttackRanks?.[id]&&!load.survivorPassiveRanks?.[id],key);
    else assert.equal(ranks[id],max,key+" loadout");
    if(skill.kind==="highUtility"||skill.kind==="highKatar"){
      assert.equal(q.we[id].kind,skill.kind==="highUtility"?"utility":"passive");
      continue;
    }
    for(let r=skill.kind==="attack"?1:max;r<=max;r++){
    const game=new q.Is(app,q.Oc(learned),{},load,events,"prontera");
    game.charExp=new q.Iw(learned,{count:1});game.recomputeStats();
    const target=game.spawnEnemy("lunatic",game.mobHp,false,{x:game.player.x+26,y:game.player.y});
    target.hp=target.maxHp=1e6;
    game.rebuildGrid();game.walk.lineClear=()=>true;game.walk.walkable=()=>true;
    const fxCalls=new Set(game.auditSupports?.[id]);
    game.auditImpactRequest=fx=>fxCalls.add(fx);
    const w=q.we[id].create();w.survivorBaseRank=max;w.survivorCastRank=r;
    const trace=[],delayed=[];
    if(skill.kind==="attack"){
      const original=game.damageEnemy.bind(game);
      game.damageEnemy=(e,n,h)=>{const before=e.hp;original(e,n,h);if(h.src===id)trace.push([n,before-e.hp])};
      game.schedule=(_,go)=>delayed.push(go);
    }
    const fired=w.fire(game,{kind:"enemy",e:target,all:[target]});
    for(const go of delayed){assert.ok(delayed.length<100);go()}
    if(process.env.SURVIVOR_MOB_FX&&r===max)console.log("REBIRTH_FX",key,skill.kind,[...fxCalls,...game.auditSupports?.[id]??[]].join(","));
    if(skill.kind==="attack"){
      highCasts++;
      const count=key==="HW_GRAVITATION"?2*r:key==="HW_NAPALMVULCAN"?r:key==="CR_ACIDDEMONSTRATION"?1:key==="SJ_BOOKOFCREATINGSTAR"?skill.duration[r-1]/500:
        ["LK_SPIRALPIERCE","PA_SHIELDCHAIN"].includes(key)?5:1;
      const label=key+" Lv."+r;
      assert.equal(trace.length,count,label);
      const {atk,atkRanged,matk,str,int,maxHp,dex,agi,ext}=game.stats;
      const shield=ext?.renewalLoadout?.shieldGear;
      // Independently bound the weapon MATK roll on the real preview loadout.
      let crasherMin,crasherSpread=0;
      if(key==="HW_MAGICCRASHER"){
        const ctx=ext.renewalLoadout,main=ctx.mainWeapon;
        const gear=main&&q.renewalEquippedWeaponStats(q.survivorWeaponRecords.get(main.itemId),main);
        const base=gear?gear.itemMatk+gear.refineMatk:0,level=gear?.weaponLevel??0;
        const status=Math.floor(ctx.level/4)+Math.floor(int*1.5)+Math.floor(dex/5)+Math.floor(game.stats.luk/3);
        const flat=status+(ctx.traits?.matk??0)+(ctx.otherMatk??0)+(ext.upperMatk??0)+(ext.impositio??0);
        const bound=sign=>atk+Math.floor((flat+Math.floor(base*(10+sign*level)/10)+(sign>0&&level<5?gear?.overrefine??0:0))*(100+(ctx.damageRates?.matkRate??0))/100);
        crasherMin=bound(-1);crasherSpread=bound(1)-crasherMin;
        const panel=new Map(q.survivorStatusRows(game.stats,game));
        const max=bound(1)-atk;
        const min=Math.floor((flat+Math.floor(base*(10-level)/10)+(level<5&&gear?.overrefine?1:0))*(100+(ctx.damageRates?.matkRate??0))/100);
        assert.equal(panel.get("MATK 浮動範圍"),min+" ~ "+max);
        const magicFront=status+(ctx.traits?.matk??0);
        assert.equal(panel.get("MATK"),magicFront+" + "+(base+flat-magicFront));
        const rear=(gear?.itemAtk??0)+(gear?.refineAtk??0)+(ctx.equipAtk??0)+(ext.renewalConditional?.baseAtk??0);
        assert.equal(panel.get("ATK"),ext.renewalDerived.statusAtk+" + "+rear);
      }
      const raw={
        HW_MAGICCRASHER:crasherMin,
        CH_PALMSTRIKE:atk*(200+100*r+str)/100,CH_TIGERFIST:atk*(5+1.5*r),CH_CHAINCRUSH:atk*2*r,
        CR_ACIDDEMONSTRATION:atk*(200*r+2*int+10*q.survivorOriginalMonster(target).Vit)*99/10000,
        LK_SPIRALPIERCE:atk*(150+50*r)*.0099,LK_HEADCRUSH:atk*(1+.4*r),LK_JOINTBEAT:atk*(.5+.1*r),
        SN_SHARPSHOOTING:(atkRanged??atk)*(300+300*r)*.0099,
        SN_FALCONASSAULT:(100+(ext.renewalSteelCrowDamage??0)+2*Math.floor(agi/2)+2*Math.floor(dex/10))*5*(1.5+.7*r),
        HW_NAPALMVULCAN:matk*70*r*.0099,HW_GRAVITATION:matk*r,PA_PRESSURE:matk*(500+150*r)*.0099,
        PA_SHIELDCHAIN:atk*(300+200*r+Math.floor(shield?.weight??0)+4*(shield?.refine??0))*.0099,
        ASC_BREAKER:atk*(150*r+str+int)*.0099,ASC_METEORASSAULT:atk*(200+120*r)*.0099,
        SJ_PROMINENCEKICK:atk*(1.5+.5*r),SJ_SOLARBURST:atk*(1000+220*r)*.0099,
        SJ_NEWMOONKICK:atk*(6+r+Number(r>3)),SJ_FULLMOONKICK:atk*(1100+100*r)*.0099,
        SJ_FLASHKICK:atk,SJ_STAREMPEROR:atk*(8+2*r),SJ_NOVAEXPLOSING:atk*(2+r)+maxHp/(6-r),
        SJ_GRAVITYCONTROL:atk,SJ_BOOKOFCREATINGSTAR:atk
      }[key];
      for(const [i,[amount,hp]] of trace.entries()){
        const want=raw;
        const bonus=key==="PA_SHIELDCHAIN"&&shield;
        const min=bonus?100:0,limit=bonus?Math.max(100,Math.floor(.7*shield.weight)+(r+shield.refine)**2):crasherSpread;
        assert.ok(amount>=want+min-.500001&&amount<=want+limit+.500001,label+" raw "+amount+" expected "+want+" plus "+min+".."+limit);
        assert.ok(hp>0,label);
      }
    }
    if(key==="LK_BERSERK"){
      // The entry buff is already active. A second cast must be rejected.
      assert.equal(game.stats.ext.renewalBerserk,true);
      assert.equal(game.survivorRenewalBuffs.get(id).until,Infinity);
      assert.equal(fired,false,key);
    }else assert.notEqual(fired,false,key);
    if(skill.kind==="attack")assert.ok(target.hp<1e6,key+" damage");
    else assert.ok(game.survivorRenewalBuffs?.has(id)||game.highSacrifice||target.weak,key+" status");
    if(key==="SJ_FLASHKICK")assert.equal(target.sjStarUntil,game.time+skill.duration[r-1]/1000);
    if(key==="SJ_FALLINGSTAR"){
      assert.equal(game.stats.ext.sjFalling,10);
      const before=target.hp,hit={src:game.basicAttack};
      q.survivorFallingStar(game,target,hit,10,()=>0);
      assert.equal(target.hp,before,"no unmarked proc");
      target.sjStarUntil=game.time+10;
      q.survivorFallingStar(game,target,hit,10,()=>0);
      assert.ok(target.hp<before,"marked proc must damage the enemy");
    }
    if(key==="SJ_SOLARBURST"||key==="SJ_FULLMOONKICK")assert.equal(w.fire(game,{kind:"enemy",e:target}),true);
    if(key==="SJ_GRAVITYCONTROL")assert.ok(target.survivorAnkleUntil>game.time);
    if(key==="SJ_BOOKOFDIMENSION"){
      const nova=q.we.ro_sj_novaexplosing.create();
      assert.ok(nova.fire(game,{kind:"enemy",e:target}));
      assert.equal(game.sjDimensionUntil,0);
      assert.ok(!game.sjLockUntil);
    }
    if(key==="SJ_NOVAEXPLOSING")assert.equal(game.sjLockUntil,game.time+2);
    game.destroy();
    }
  }
}
assert.equal(highIds.length,63);
console.log("REBIRTH_OK",highIds.length,"ATTACK_RANKS",highCasts);
{
 const results=[],ranks=new Map();
 q.setChestUi({preferences:{mode:"off"}});
 try{
   for(const [route,tiers] of Object.entries(paceRoutes)){
     const run=lower=>q.upperProbe(route,...tiers,null,lower,q.setRoll);
     const all=run(false),lower=run(true);
     for(const row of [...all,...lower]){
       const [key,kind,,,,rank]=row;
       assert.notEqual(kind,"FAIL",route+" "+JSON.stringify(row));
       results.push([route,...row]);
       if(!ranks.has(key))ranks.set(key,new Set());
       if(kind==="attack")ranks.get(key).add(rank);
     }
     if(route==="wizard")console.log("ARCH_MAGE_BATTLE_OK",all.length+lower.length);
     if(route==="monk")console.log("INQUISITOR_BATTLE_OK",all.length,lower.length);
   }
 }finally{q.setChestUi(null)}
 let levels=0;
 const audit=Object.entries(q.survivorRenewal).map(([id,s])=>{
   const {key,rank,kind}=s;
   assert.ok(q.we[id]&&s.name&&key&&Number.isInteger(rank)&&rank>=1,id);
   for(let i=1;i<=rank;i++){
     const text=q.survivorTreeEffect(id,i);
     assert.ok(text&&!/NaN|undefined|Infinity/.test(text),key+" Lv."+i);
     levels++;
   }
   if(s.upper&&!s.triggerOnly)assert.ok(ranks.has(key),"untested "+key);
   if(s.upper&&kind==="attack")for(let i=1;i<=rank;i++)assert.ok(ranks.get(key).has(i),key+" Lv."+i);
   if(kind==="highUtility")assert.ok(!q.survivorRenewalAllowed(id),key);
   return {id,key,name:s.name,kind,rank,owner:s.owner,triggerOnly:s.triggerOnly,upperCasts:ranks.get(key)?.size||0};
 });
 if(process.env.SURVIVOR_RANK_AUDIT)writeFileSync(process.env.SURVIVOR_RANK_AUDIT,JSON.stringify({audit,results}));
 console.log("ALL_ROUTES_OK",Object.keys(paceRoutes).length,"SKILLS",audit.length,"RANK_TEXT",levels,"ROTATIONS",results.length);
}
function verifyCopiedMagic(){
 for(const upperJob of ["shadow_chaser","abyss_chaser"]){
  let c={...q.survivorPreviewCharacter("rogue"),level:200,jobLevel:60,upperJob,priorJobLevel:70,advanced:true,
    rebirthJob:"rogue",rebirths:1,highProgress:{thief:{level:50,skills:{}},rogue:{level:70,skills:{}}}};
  for(const key of ["SC_AUTOSHADOWSPELL","SC_REPRODUCE","RG_PLAGIARISM"]){
    c=learnJobSkill(q.survivorHighTree(c),c,key,10,true);
    assert.ok(c,key);
  }
  Object.assign(c,{plagiarismSkill:"firebolt",reproduceSkill:"coldbolt",shadowSpellSkill:"coldbolt"});
  const options=q.survivorShadowOptions(c);
  assert.deepEqual(options.map(o=>[o.id,o.memoryRank,o.rank]),[["firebolt",10,7],["coldbolt",10,7]]);
  assert.equal(q.K5(c).ext.renewalLoadout.plagiarismSpeed,10);
  assert.equal(q.survivorReproduceRank(c,"firebolt"),0);
  assert.equal(q.survivorReproduceRank(c,"ro_rk_sonicwave"),10);
  assert.equal(q.survivorReproduceRank(c,"ro_dk_servantweapon"),0);
  const load=q.yg(c);
  assert.equal(load.survivorShadowSpell.id,"coldbolt");
  const comet={...c,plagiarismSkill:null,reproduceSkill:"ro_wl_comet",shadowSpellSkill:"ro_wl_comet"};
  assert.equal(q.yg(comet).survivorAttackRanks.ro_wl_comet,5);
  assert.deepEqual(q.survivorShadowOptions(comet),[]);
  assert.equal(q.yg(comet).survivorShadowSpell,null);
  assert.equal(q.yg({...comet,plagiarismSkill:"firebolt"}).survivorShadowSpell.id,"firebolt");
  const split={...c,id:"area-attack"};
  q.setChestUi({preferences:{attackDisabled:{
    [q.survivorSupportPreferenceKey(split)]:["coldbolt"],
    [q.survivorSupportPreferenceKey(split,true)]:["firebolt"]
  }}});
  try{
    const ordinary=q.yg(split).survivorAttackRanks,custom=q.yg(split,undefined,true).survivorAttackRanks;
    assert.equal(ordinary.firebolt,10);
    assert.equal(ordinary.coldbolt,undefined);
    assert.equal(custom.firebolt,undefined);
    assert.equal(custom.coldbolt,10);
  }finally{q.setChestUi(null)}
  // An old save cannot suppress normal casts after the toggle is retired.
  load.survivorCastRules={coldbolt:{disabled:true}};
  assert.equal(load.survivorAttackRanks.firebolt,10);
  assert.equal(load.survivorAttackRanks.coldbolt,10);
  const game=new q.Is(app,q.Oc(c),{},load,events,"prontera");
  try{
    const enemy=game.spawnEnemy("lunatic",game.mobHp,false,{x:game.player.x+26,y:game.player.y});
    enemy.hp=enemy.maxHp=1e8;game.rebuildGrid();
    game.walk.lineClear=()=>true;game.fxRoom=()=>false;
    const hit={src:game.basicAttack,survivorCritical:false};
    assert.equal(game.survivorRenewalBuffs.get("ro_sc_autoshadowspell").until,Infinity);
    assert.ok(game.survivorPermanentSkills.has("ro_sc_autoshadowspell"));
    assert.equal(q.survivorShadowProc(game,enemy,hit,10,()=>.15),false);
    assert.equal(q.survivorShadowProc(game,enemy,{...hit,survivorSecondary:true},10,()=>0),false);
    const basic=game.weapons.find(w=>w.id===game.basicAttack),copied=game.weapons.find(w=>w.id==="coldbolt");
    assert.ok(game.survivorCanAttack(copied));
    const original=game.damageEnemy.bind(game),tasks=[],hits=[];
    game.schedule=(_,go)=>tasks.push(go);
    game.loadout.survivorShadowSpell={id:"ro_wl_comet",rank:5};
    assert.equal(q.survivorShadowProc(game,enemy,hit,10,()=>0),false);
    assert.equal(tasks.length,0);
    game.loadout.survivorShadowSpell=options[1];
    const amounts=[];
    game.damageEnemy=(target,n,h)=>{assert.equal(h.src,"coldbolt");amounts.push(n)};
    const procDamage=()=>{
      tasks.length=amounts.length=0;
      assert.ok(q.survivorShadowProc(game,enemy,hit,10,()=>0));
      for(const go of tasks)go();
      assert.equal(amounts.length,7);
      return amounts[0];
    };
    const before=procDamage(),basicUp={...basic.up},copiedUp={...copied.up};
    assert.ok(before>0);
    copied.up.dmg+=1;
    copied.timer=30;
    assert.equal(procDamage(),before);
    assert.equal(copied.timer,30);
    assert.equal(copied.survivorCastRank,undefined);
    tasks.length=amounts.length=0;
    copied.fire(game,{kind:"enemy",e:enemy});
    for(const go of tasks)go();
    assert.equal(amounts.length,10);
    assert.ok(amounts[0]>before);
    Object.assign(copied.up,copiedUp);
    basic.up.dmg+=1;
    assert.ok(procDamage()>before);
    tasks.length=amounts.length=0;
    copied.fire(game,{kind:"enemy",e:enemy});
    for(const go of tasks)go();
    assert.equal(amounts[0],before);
    Object.assign(basic.up,basicUp);Object.assign(copied.up,copiedUp);
    const nova=Object.keys(q.survivorRenewal).find(id=>q.survivorRenewal[id].key==="WZ_FROSTNOVA");
    const radius=area=>{
      const mod=basic.mod,find=game.enemiesInRadius;
      let reach=0;
      try{
        game.loadout.survivorShadowSpell={id:nova,rank:5};
        basic.mod=()=>({area,dmg:0,hit:{}});
        game.enemiesInRadius=(x,y,r)=>{reach=r;return []};
        tasks.length=0;
        assert.ok(q.survivorShadowProc(game,enemy,hit,10,()=>0));
        for(const go of tasks)go();
        assert.ok(reach>0);
        return reach;
      }finally{basic.mod=mod;game.enemiesInRadius=find}
    };
    assert.equal(radius(1),2*radius(0));
    tasks.length=0;
    game.damageEnemy=(e,n,h)=>{hits.push(h.src);original(e,n,h)};
    for(const option of options){
      game.loadout.survivorShadowSpell=option;
      const before=enemy.hp;
      assert.ok(q.survivorShadowProc(game,enemy,hit,10,()=>.149));
      for(const go of tasks){assert.ok(tasks.length<100);go()}
      assert.deepEqual(hits,Array(7).fill(option.id));
      assert.ok(enemy.hp<before);
      hits.length=tasks.length=0;
    }
    game.auditShadowRoll=()=>0;
    game.damageEnemy(enemy,500,{...hit,element:"neutral",survivorCritical:true});
    for(const go of tasks){assert.ok(tasks.length<100);go()}
    assert.equal(hits.filter(id=>id==="coldbolt").length,7,JSON.stringify(hits));
    game.schedule=(dt,go)=>{const at=game.time+dt;tasks.push(()=>{game.time=at;go()})};
    for(const key of q.survivorShadowKeys){
      enemy.freezeUntil=0;game.survivorSightUntil=10;game.hp=1;
      game.time=0;enemy.x=game.player.x+26;enemy.y=game.player.y;game.rebuildGrid();
      const id=Object.keys(q.survivorRenewal).find(id=>q.survivorRenewal[id].key===key);
      assert.ok(id,key);
      const option=q.survivorShadowOptions({...c,plagiarismSkill:id,reproduceSkill:null})[0];
      assert.ok(!q.survivorRenewal[id].upper,key);
      assert.ok(option,key);
      hits.length=tasks.length=0;
      game.loadout.survivorShadowSpell=option;
      assert.ok(q.survivorShadowProc(game,enemy,hit,10,()=>0),key);
      for(const go of tasks){assert.ok(tasks.length<500,key);go()}
      if(key==="AL_HEAL")assert.ok(game.hp>1,key);
      else if(key!=="WZ_METEOR")assert.ok(hits.includes(id),key); // meteor locations are random
    }
  }finally{game.destroy()}
 }
 console.log("COPY_MAGIC_OK both slots and both tiers");
}
verifyCopiedMagic();
// Abyss Square checks the caster's position on each of the ten pulses.
{
 const id="ro_abc_abyss_square";
 const actor={...paceCharacter(q,"rogue","abyss_chaser"),level:240,jobLevel:60,roSkills:{[id]:5}};
 const g=new q.Is(app,q.Oc(actor),{},q.yg(actor),events,"prontera");
 try{
   const enemy=g.spawnEnemy("poring",1,false,{x:g.player.x+24,y:g.player.y});
   g.walk.lineClear=()=>true;g.fxRoom=()=>false;g.rebuildGrid();
   enemy.hp=enemy.maxHp=1e9;
   const w=q.we[id].create();
   w.survivorBaseRank=w.survivorCastRank=5;
   function trial(inside){
     const tasks=[],times=[];
     const move=t=>{g.time=t;g.player.x=enemy.x-(t<inside?24:192)};
     move(0);
     g.schedule=(dt,go)=>tasks.push([g.time+dt,go]);
     let total=0;
     g.damageEnemy=(e,raw,hit)=>{
       assert.equal(e,enemy);assert.equal(hit.src,id);
       const n=q.survivorTargetDamage(g,e,{raw,hit,critical:false}).damage;
       assert.ok(n>0);times.push(Math.round(g.time*1000));total+=n;return n;
     };
     w.fire(g,{kind:"enemy",e:enemy});
     for(let i=0;tasks.length;i++){
       assert.ok(i<200);tasks.sort((a,b)=>a[0]-b[0]);
       const [at,go]=tasks.shift();move(at);go();
     }
     const pulses=[...new Set(times)];
     assert.equal(pulses.length,10);
     assert.deepEqual(pulses.map(t=>t-pulses[0]),Array.from({length:10},(_,i)=>i*300));
     return [times.length,total];
   }
   q.setRoll(.5);
   const outside=trial(0),inside=trial(4),half=trial(1.35);
   assert.equal(outside[0],10);
   assert.deepEqual(inside,[20,2*outside[1]]);
   assert.deepEqual(half,[15,1.5*outside[1]]);
   console.log("ABYSS_SQUARE_OK",outside,inside,half);
 }finally{q.setRoll(undefined);g.destroy()}
}
function verifySmartTerrain(game){
 const w=24,h=24,size=q.ta,at=i=>(i+.5)*size;
 const walk=Object.assign(Object.create(Object.getPrototypeOf(game.walk)),{
   w,h,mask:new Uint8Array(w*h).fill(1),queue:new Int32Array(w*h)
 });
 // The player starts in the bottom of a U with a shooter outside to the right.
 for(let y=4;y<=17;y++)walk.mask[y*w+6]=walk.mask[y*w+13]=0;
 for(let x=6;x<=13;x++)walk.mask[17*w+x]=0;
 const p={x:at(10),y:at(15)};
 const mob=(x,y)=>({x:at(x),y:at(y),hp:100,hiddenUntil:0,def:{radius:5,ranged:true}});
 const target=mob(15,15),other=mob(8,6);
 const sim=Object.assign(Object.create(Object.getPrototypeOf(game)),{
   player:p,walk,time:0,stageId:game.stageId,pickups:[],grid:new Map(),
   bounds:{x0:0,y0:0,x1:w*size-1,y1:h*size-1},enemies:[target,other]
 });
 sim.rebuildGrid();
 q.withSmart(()=>{
   assert.equal(sim.nearestEnemy(512),other);
   assert.deepEqual(sim.enemiesInRadius(p.x,p.y,512),[other]);
   assert.deepEqual(sim.enemiesOnSegment(p.x,p.y,target.x,target.y,5),[]);
   assert.equal(sim.survivorCanHit(target),false);
   for(const src of ["dagger","firebolt"])sim.damageEnemy(target,100,{src,final:true});
   assert.equal(target.hp,100);
   other.dead=true;
   // A boss must use the real pathfinder even when close enough to attack through a wall.
   for(const mode of ["smart","hunt"]){
     const player={...p},field={player,walk,time:0,bounds:sim.bounds,bosses:[target],pickups:[],enemiesInRadius:()=>[]};
     for(let frame=0;frame<300;frame++){
       const v=q.soloMovement(field,mode);
       const x=player.x+v.x*5,y=player.y+v.y*5;
       assert.ok(walk.impactClear(player.x,player.y,x,y));
       Object.assign(player,{x,y});field.time+=1/30;
     }
     assert.ok(Math.hypot(player.x-target.x,player.y-target.y)<=55,"boss detour "+mode+" "+JSON.stringify(player));
   }
   // A sealed cell must not monopolise the route search.
   for(const i of [11*w+3,13*w+3,12*w+2,12*w+4])walk.mask[i]=0;
   sim.enemies.unshift(mob(3,12));sim.rebuildGrid();
   let escaped=false;
   for(let i=0;i<240&&!sim.survivorCanHit(target);i++){
     const v=q.soloMovement(sim,"smart");
     const x=p.x+v.x*5,y=p.y+v.y*5;
     assert.ok(walk.impactClear(p.x,p.y,x,y),"smart cut through a corner");
     Object.assign(p,{x,y});sim.time+=1/30;
     if(y<4*size)escaped=true;
   }
   assert.ok(escaped&&sim.survivorCanHit(target),"failed U detour "+JSON.stringify({p,size}));
   assert.equal(sim.nearestEnemy(512),target);
   Object.assign(p,{x:at(10),y:at(15)});
   sim.damageEnemy(target,100,{src:"firebolt",final:true});
   assert.equal(target.hp,100);
   for(let x=7;x<13;x++)walk.mask[4*w+x]=0;
   assert.equal(sim.nearestEnemy(512),null);
   assert.equal(walk.pathTo(p.x,p.y,target.x,target.y),null);
   // Simulate a corner that repeatedly sends the player back to the same tile.
   Object.assign(p,{x:at(7),y:at(16)});
   sim.time+=4;
   const start={...p};
   for(let frame=0;frame<30;frame++){
     q.soloMovement(sim,"smart");
     p.x=start.x+(frame%2)*4;sim.time+=1/30;
   }
   for(let frame=0;frame<18;frame++){
     const v=q.soloMovement(sim,"smart");
     const x=p.x+5*v.x,y=p.y+5*v.y;
     assert.ok(walk.impactClear(p.x,p.y,x,y));
     Object.assign(p,{x,y});sim.time+=1/30;
   }
   assert.ok(Math.hypot(p.x-start.x,p.y-start.y)>75,"stuck at sealed corner");
   sim.survivorBossWarnings=new Set([{x:p.x+20,y:p.y,r:48,enemy:target}]);
   for(let frame=0;frame<30;frame++){
     const v=q.soloMovement(sim,"smart");
     p.x+=5*v.x;p.y+=5*v.y;sim.time+=1/30;
   }
   assert.ok(bossWarningMargin([...sim.survivorBossWarnings][0],p.x,p.y)>0);
 });
 console.log("SMART_TERRAIN_OK",size);
}
function verifyMvpTerrain(locations,mode){
 const c=q.survivorPreviewCharacter("swordsman");
 const tested=new Set();
 for(const [stage,def] of Object.entries(q.pt)){
   if(!q.supportsTimedSoloExpedition(def))continue;
   for(const {id} of q.survivorReadyMaps(stage)){
     if(tested.has(id)||!locations[id])continue;
     const options={sourceId:id,finalId:locations[id][0]};
     const game=new q.Is(app,q.Oc(c),{},{...q.yg(c),survivorExpeditionVersion:1,survivorExpedition:options},events,stage);
     try{
       const {walk,bounds}=game;
       const enemy={};
       const player={x:game.player.x,y:game.player.y};
       // Approach the nearest obstruction on a cardinal ray from the map spawn.
       wall: for(let d=6;d<1600;d+=6){
         for(const [dx,dy] of [[1,0],[0,1],[-1,0],[0,-1]]){
           if(walk.impactClear(player.x,player.y,player.x+d*dx,player.y+d*dy))continue;
           [player.x,player.y]=walk.resolve(player.x,player.y,player.x+dx*Math.max(0,d-24),player.y+dy*Math.max(0,d-24));
           break wall;
         }
       }
       const {x,y}=player;
       const zones=new Set([{enemy,x:x-48,y,r:112},{enemy,x:x+48,y,r:112},
         {enemy,box:{x0:x-80,y0:y-80,x1:x+80,y1:y+80}}]);
       const field={player,time:0,bounds,walk,survivorBossWarnings:zones,pickups:[{x,y}],enemiesInRadius:()=>[]};
       for(let frame=0;frame<90;frame++){
         const v=q.soloMovement(field,mode);
         const [tx,ty]=walk.resolve(player.x,player.y,player.x+6*v.x,player.y+6*v.y);
         assert.ok(walk.walkable(tx,ty),id+" crossed wall");
         player.x=tx;player.y=ty;field.time+=1/30;
       }
       assert.ok([...zones].every(z=>bossWarningMargin(z,player.x,player.y)>0),id+" failed wall dodge "+[x,y,player.x,player.y]);
       tested.add(id);
     }finally{game.destroy()}
   }
 }
 assert.equal(tested.size,Object.keys(locations).length);
 console.log("MVP_TERRAIN_OK",mode,tested.size);
}
import {verifyCombatTargets} from "./check-survivor-targets.mjs";
function verifyRunPaceAndEnemySwings(){
 const make=()=>{
   const c=q.survivorPreviewCharacter("swordsman");c.level=99;
   const game=new q.Is(app,q.Oc(c),{},{...q.yg(c),survivorExpeditionVersion:1,survivorExpedition:{sourceId:"prt_fild08",finalId:"poring"}},events,"prontera");
   game.spawnHold=true;game.god=true;game.expNext=1e12;
   game.walk.impactClear=game.walk.lineClear=game.walk.walkable=()=>true;
   return game;
 };
 const ids=new Set(Object.keys(q.pt).flatMap(stage=>q.supportsTimedSoloExpedition(q.pt[stage])?q.survivorReadyMaps(stage).flatMap(m=>[...m.monsters.map(r=>r.id),...m.mvps,...q.sourceMapFinalCandidates(m).map(r=>r.id)]):[]));
 verifyCombatTargets(q,make,app,events,paceCharacter(q,"alchemist","genetic"));
 const terrain=make();
 try{verifySmartTerrain(terrain)}finally{terrain.destroy()}
 const worldTest=make();
 try{
   const g=worldTest,pool=q.towerPool(),run=q.towerInit(g,pool,()=>{});
   run.world=true;
   q.towerSpawn(g,"orc_hero");
   const e=run.boss;
   g.capsuleBuffs={life:true};
   g.hp=1;g.time=4.99;q.capsuleLifeTick(g);assert.equal(g.hp,1);
   g.time=5;q.capsuleLifeTick(g);q.capsuleLifeTick(g);
   assert.equal(g.hp,1+Math.floor(g.stats.maxHp*.05));
   delete g.capsuleBuffs;
   g.stats.ext.renewalLoadout.upperRanks={ro_gc_darkcrow:5};
   g.stats.atk=g.stats.atkRanged=10000;
   g.schedule=(_delay,fn)=>fn();
   const melee={src:"bash",part:"技能",survivorWeaponRange:"melee",survivorAttackKind:"weapon"};
   const check=(range,kind="weapon")=>q.upperOutgoing(g,e,{...melee,survivorWeaponRange:range,survivorAttackKind:kind},100);
   for(const [key,seconds] of [["GC_DARKCROW",20],["SHC_FATAL_SHADOW_CROW",10]]){
     const skill=q.survivorUpperData[key];
     const cast=()=>q.upperStrike(g,{mod:()=>({})},skill,skill.max,[e],e,0,e);
     delete e.upperCrow;
     const canHit=g.survivorCanHit;
     g.survivorCanHit=()=>false;cast();assert.equal(e.upperCrow,undefined);
     g.survivorCanHit=canHit;
     assert.equal(check("melee"),100);
     cast();
     assert.equal(e.hp,e.maxHp);
     assert.equal(e.upperCrow?.rank,5,key);
     assert.equal(e.upperCrow.until,g.time+seconds);
     assert.equal(check("melee"),175);
     g.time+=1.1;
     const prior=run.peak;
     g.logDamage("bash","技能",check("melee")*100000);
     assert.equal(run.peak,Math.max(prior,17500000));
     assert.equal(run.recentDamage,17500000);
     assert.equal(check("ranged"),100);
     assert.equal(check("melee","magic"),100);
     g.time=e.upperCrow.until;
     assert.equal(check("melee"),100);
   }
   const magic=Object.entries(q.survivorRenewal).filter(([,s])=>s.magic);
   assert.deepEqual(magic.filter(([id])=>q.survivorSkillCanCrit(id)).map(([id])=>id),[]);
   console.log("WORLD_CROW_OK",magic.length,"magic rows without normal critical");
 }finally{worldTest.destroy()}
 const trial=make();
 try{
   const items={},pool=q.towerPool(),seen=new Set();
   const expected=new Set([...Object.values(JSON.parse(readFileSync(new URL("./survivor-mvp-locations.json",import.meta.url)))).flat(),...q.survivorRaids.flatMap(r=>r.bosses)]);
   assert.deepEqual(new Set(pool),expected);
   const wild=new Set(Object.values(JSON.parse(readFileSync(new URL("./survivor-mvp-locations.json",import.meta.url)))).flat().map(id=>q.survivorMonsterMapping[id]));
   const exchange=q.recyclerPools(q.survivorMonsterCatalog,q.survivorOriginalDropItems,wild,id=>!!q.Zt[id]);
   assert.ok(exchange.boss.length>0&&exchange.field.length>0&&exchange.inputs.size>exchange.field.length);
   assert.ok(exchange.boss.every(id=>!exchange.inputs.has(id)));
   assert.equal(exchange.boss.filter(id=>id===27262).length,1);
   assert.ok(!exchange.field.includes(27262)&&!exchange.inputs.has(27262));
   const dwighRoll=(exchange.boss.indexOf(27262)+.5)/exchange.boss.length;
   const dwigh=q.recyclerDraw({cards:{},capsuleState:{shards:50}},exchange,null,()=>dwighRoll);
   assert.equal(dwigh.wallet.cards[27262],1);
   assert.equal(dwigh.wallet.capsuleState.shards,0);
   assert.equal(q.mvpCardId(q.survivorMonsterCatalog[2564],q.survivorOriginalDropItems),4556);
   const prizeIds=new Set([...wild].map(mid=>q.mvpCardId(q.survivorMonsterCatalog[mid],q.survivorOriginalDropItems)).filter(id=>q.Zt[id]));
   assert.deepEqual(new Set(exchange.field),prizeIds);
   assert.deepEqual(q.towerPool(),pool);
   assert.equal(pool[4],"orc_hero");
   const depthIds=new Set(q.survivorRaids.filter(r=>r.bossOnly).flatMap(r=>r.bosses));
   assert.equal(depthIds.size,7);
   assert.equal(pool.length,189);
   const practice=q.survivorDummyMvpList();
   assert.deepEqual(practice.map(row=>row.id),pool);
   for(const {id,mob,name} of practice){
     assert.ok(name,id);
     assert.equal(q.survivorDummyMatches(practice,String(mob.Id))[0].id,id);
     assert.ok(q.survivorDummyMatches(practice,name).some(row=>row.id===id),id);
     const target=q.survivorDummyWorldTarget(id,false);
     assert.deepEqual(target,{worldBoss:id,customDummy:0,dummyReduction:99.99});
     const g={mobHp:1,towerRun:{world:true,pool:[id]},trainingDamage:{worldBoss:id}},e={coffeeDummy:true};
     q.survivorMvpDummy(g,e,id);
     assert.equal(g.bosses[0],e);
     assert.equal(e.def.boss,"mvp");
     assert.equal(e.def.id,id);
     assert.deepEqual(e.survivorDummyRecord,mob);
     e.hp=0;
     assert.equal(e.hp,mob.Hp);
     assert.equal(g.towerRun.boss,e);
     assert.equal(q.survivorRaidDamage(e,100000,g),10,id);
     g.towerRun.worldB=g.trainingDamage.custom=true;
     assert.equal(q.survivorRaidDamage(e,100000,g),10,id);
   }
   console.log("MVP_DUMMY_SEARCH_OK",practice.length);
   const weeklySql=readFileSync(new URL("./survivor-weekly.sql",import.meta.url),"utf8");
   const bosses=JSON.parse(weeklySql.split("jsonb_array_elements_text('")[1].split("'::jsonb")[0]);
   assert.deepEqual(bosses,pool);
   const albums=JSON.parse(weeklySql.split("pool jsonb:='")[1].split("';")[0].replaceAll("''","'"));
   assert.deepEqual(new Set(Object.keys(albums).map(Number)),new Set(pool.map(id=>q.towerReward(id,10,()=>0).card).filter(Boolean)));
   for(const n of [0,1,10000,10000000])assert.equal(q.survivorRaidDamage({},n,{towerRun:{world:true}}),n/10000);

   assert.equal(pool.filter(id=>!depthIds.has(id))[147],"ch2_antirrhinum2");
   for(const [start,n] of [[100,90],[200,40],[300,20],[400,10],[500,5],[600,3],[700,2],[1000,2]]){
     const floors=Array.from({length:100},(_,i)=>q.towerDraw({pool,cleared:start+i-1}));
     assert.deepEqual([...new Set(floors)],pool.slice(-n));
   }
   let capsules=0,cards=0;
   const run=q.towerInit(trial,pool,award=>capsules+=award.capsules);
   for(const slot of ["potion","elixir","dish","blessing","deity"]){
     const options=q.towerItems(slot);
     assert.ok(options.length,slot);
     items[slot]=options[0].id;
     for(const option of options){
       assert.ok(!option.dropPoints?.(200));
       assert.ok(q.towerItemMax(option).vals.length>0,option.id);
     }
   }
   const basic=trial.weapons.find(w=>w.id===trial.basicAttack);
   const history=basic.history.length;
   q.towerBuild(trial,items);
   assert.equal(basic.up.area,3);
   assert.equal(basic.up.reach,1.5);
   assert.equal(basic.mod(trial).cd,2.5);
   assert.equal(trial.spawnMinion("poring",0,0),null);
   assert.equal(trial.spawnEnemy("poring",1),null);
   assert.ok(Math.abs(basic.up.dmg-2.25)<1e-8);
   assert.equal(basic.history.slice(history).filter(row=>row.aspect==="dmg").length,15);
   for(let i=1;i<=pool.length;i++){
     const id=q.towerDraw(run);
     assert.equal(id,pool[i-1]);assert.ok(!seen.has(id));seen.add(id);
     q.towerSpawn(trial,id);
     const e=run.boss;
     assert.equal(trial.enemies.length,1);
     assert.equal(run.deadline,trial.time+120);
     assert.ok(trial.bossBrains.has(e),id);
     assert.equal(e.def.id,id);
     const raw=100000;
     const expectedDamage=Math.round(raw*(10-Math.floor((i-1)/10)%9)*10**(-2-Math.floor((i-1)/90)));
     const hp=e.hp=e.maxHp=1e7;
     trial.damageEnemy(e,raw,{src:"firebolt",element:"neutral",final:true});
     assert.equal(hp-e.hp,expectedDamage,id);
     if(q.towerReward(id,10,()=>0).card)cards++;
     trial.killEnemy(e);trial.killEnemy(e);
     assert.equal(run.cleared,i);
     assert.equal(capsules,Math.floor(i/10));
   }
   assert.equal(trial.runLoot.length,0);
   assert.equal(trial.runCards.length,0);
   assert.ok(cards>0);
   trial.time+=15;
   q.towerSpawn(trial,pool[0]);
   assert.equal(run.deadline,trial.time+120);
   const timeoutBoss=run.boss;
   const previousFloor=run.floor;
   for(const [floor,damage] of [[190,10000],[191,9000],[270,2000],[271,1000],[280,1000],[281,900],[371,90]]){
     run.floor=floor;
     for(const src of [trial.basicAttack,"firebolt"]){
       timeoutBoss.hp=timeoutBoss.maxHp=1e7;
       trial.damageEnemy(timeoutBoss,1e7,{src,element:"neutral",final:true});
       assert.equal(1e7-timeoutBoss.hp,damage,src+" floor "+floor);
     }
   }
   run.floor=previousFloor;
   let failed=0;
   trial.events={onGameOver(win){assert.equal(win,false);failed++}};
   trial.time=run.deadline-1/30;
   trial.tick(1/30);trial.tick(1/30);
   trial.killEnemy(timeoutBoss);
   assert.equal(failed,1);
   assert.equal(run.cleared,pool.length);
   assert.equal(capsules,Math.floor(pool.length/10));
   console.log("TOWER_CYCLE_OK",pool.length,cards,capsules);
 }finally{trial.destroy()}
 if(process.env.SURVIVOR_MVP_AUDIT){
 const locations=JSON.parse(readFileSync(new URL("./survivor-mvp-locations.json",import.meta.url)));
 const report=[],choose=q.RenewalMvpScheduler.prototype.choose;
 const blocked=JSON.parse(readFileSync(new URL("./survivor-mvp-extra.json",import.meta.url))).statusOnly;
 for(const rows of Object.values(q.survivorMvpRows))assert.ok(!rows.some(r=>blocked.includes(r.key)));
 for(const id of new Set([...Object.values(locations).flat(),...q.survivorRaids.flatMap(r=>r.bosses)])){
   const mid=q.survivorMonsterMapping[id],rows=q.survivorMvpRows[mid];
   for(const r of rows.filter(r=>!r.policy.startsWith("disabled"))){
     const cues=new Set();
     for(const stationary of [false,true,"wall"]){
     const game=make(),queue=[],hits=[];
     game.auditFields=[];
     if(stationary!=="wall")game.auditMobCues=cues;
     let selected=false,stateOK=false,rangeOK=false;
     try{
       q.survivorMvpRows[mid]=[r];
       const e=game.spawnEnemy(id,game.mobHp,false,{x:game.player.x+24,y:game.player.y});
       const brain=game.bossBrains.get(e);
       // Boss potion targets a living, wounded non-boss ally.
       const ally=r.target==="friend"?game.spawnEnemy("poring",game.mobHp,false,{x:e.x,y:e.y}):null;
       if(ally){ally.hp=1;game.enemiesInRadius=()=>[e,ally]}
       game.time=10;e.hp=.01*e.maxHp;e.busyUntil=e.castLockUntil=0;
       e.survivorMvpCastTargetedAt=10;e.survivorMvpEvents={skills:new Map([[Number(r.conditionValue),10]]),groundAt:10,rangedAt:10};
       if(r.condition==="attackpcge"||r.condition==="skillused"&&Number(r.conditionValue)===5){
         e.survivorMvpEvents=undefined;
         q.survivorRecordMvpHit(game,e,{src:"bash"});
       }
       game.schedule=(dt,go)=>queue.push({dt,go});
       game.hurtPlayer=(n,...args)=>{assert.ok(Number.isFinite(n)&&n>0,r.key+" damage "+n);hits.push(n);args[8]?.(n)};
       game.survivorApplyStatus=()=>assert.fail(r.key+" applied a status");
       q.RenewalMvpScheduler.prototype.choose=function(now,ctx){
         this.next=0;
         if(r.state===ctx.state){stateOK=true;if(ctx.inRange(r))rangeOK=true}
         const row=choose.call(this,now,ctx,()=>0);
         if(row)selected=true;
         return row;
       };
       const reach=q.survivorMonsterRange(e);
       for(const dx of [1,24,reach+1,289,350]){
         e.x=game.player.x+dx;e.y=game.player.y;
         brain.update(game);if(selected)break;
       }
       let status=!selected?(!stateOK?'state':!rangeOK?'range':'condition'):'cast';
       if(selected){
         if(r.key==="AL_HEAL"&&!ally){
           const hp=e.hp;game.time+=3;brain.update(game);
           status=e.hp>hp?'heal':'no-heal';
         }else{
           const quake=r.key==="NPC_EARTHQUAKE";
           const origin=[e.x,e.y];
           if(quake)assert.deepEqual(queue.map(t=>t.dt),[0,.3,.6]);
           for(const task of queue.splice(0)){
             task.go();
             if(quake)e.x+=40;
           }
           if(e.survivorPendingCasts?.size){
             const wait=3000;
             const warnings=game.survivorBossWarnings;
             assert.ok(warnings?.size,id+" "+r.key);
             if(quake){
               assert.equal(warnings.size,3);
               for(const z of warnings)assert.deepEqual([z.x,z.y],origin);
             }
             assert.ok([...warnings].every(z=>z.until===game.time+3));
             if(stationary){
               const z=[...warnings][0],warningsAtStart=[...warnings].filter(w=>bossWarningMargin(w,z.x,z.y)<=0).length;
               game.player.x=z.x;game.player.y=z.y;
               if(r.key==="NPC_EARTHQUAKE"||r.key==="WZ_STORMGUST"||r.key==="NPC_HELLJUDGEMENT"){
                 assert.ok(z.box,r.key+" square");
                 // Corner of the last cell, outside the previous circular footprint.
                 game.player.x=z.box.x1-1;
                 game.player.y=z.box.y1-1;
               }
               const start=[game.player.x,game.player.y];
               if(stationary==="wall")game.walk.impactClear=()=>false;
               game.hp=10000;
               game.updateFxList(wait-1);
               assert.equal(hits.length,0);
               game.updateFxList(1);
               assert.deepEqual([game.player.x,game.player.y],start,r.key+" displaced player");
               assert.equal(game.hp,10000,r.key+" changed HP outside normal damage");
               for(const field of ["mobWoundUntil","mobUndeadUntil","mobSlowUntil","mobLexUntil","mobRootUntil","mobSlowCastUntil","mobProvokeUntil"])
                 assert.ok(!(game[field]>game.time),r.key+" "+field);
               if(r.key==="AM_DEMONSTRATION")assert.deepEqual(game.auditFields,[["str_firewall1",5]]);
               if(r.key==="MG_FIREWALL")assert.deepEqual(game.auditFields,[["str_firewall1",3+(r.level+4)*.02]]);
               if(r.key==="WZ_FIREPILLAR"){
                 assert.deepEqual(game.auditFields,[["str_firehit",30]]);
                 assert.equal(hits.length,0);
                 for(const task of queue.splice(0))task.go();
                 assert.equal(warnings.size,1);
                 game.updateFxList(2999);
                 assert.equal(hits.length,0);
                 game.updateFxList(1);
               }
               if(stationary==="wall"){
                 assert.equal(hits.length,0,id+" "+r.key+" hit through cover");
                 continue;
               }
               assert.ok(hits.length,id+" "+r.key+" missing damage");
               if(quake)assert.equal(hits.length,3);
               if(r.extra&&hits.length)assert.equal(hits.length,(r.key==="KN_PIERCE"?2:Math.max(1,r.extra.hits))*warningsAtStart,r.key);
               continue;
             }
             // Exercise the real smart movement against the rendered footprints on open ground.
             const field={player:game.player,time:game.time,survivorBossWarnings:warnings,
               bounds:{x0:-1e6,y0:-1e6,x1:1e6,y1:1e6},pickups:[],enemiesInRadius:()=>[]};
             for(let frame=0;frame<90;frame++){
               const move=q.soloMovement(field,"smart");
               field.player.x+=move.x*7;field.player.y+=move.y*7;field.time+=1/30;
             }
             for(const z of warnings)assert.ok(bossWarningMargin(z,game.player.x,game.player.y)>0,id+" "+r.key+" movement");
             game.updateFxList(wait-1);
             assert.equal(hits.length,0);
             assert.ok(e.survivorPendingCasts.size);
             game.updateFxList(1);assert.equal(warnings.size,0);
             assert.equal(hits.length,0);
             status='dodge';
           }else if(e.mobSight>game.time||e.mobAdrenaline>game.time||e.mobHeals>0||r.key==="NPC_ATTRICHANGE"&&e.mobElement||e.mobsightWideUntil>game.time||(e.mobElement&&e.mobElement.element===r.extra?.element)||ally?.hp>1||ally?.survivorMvpAgiUntil>game.time)status='buff';else status=Object.keys(e).some(k=>/^survivorMvp(Agi|NpcAgi|Power|Maximize|Quicken)/.test(k)&&e[k])?'buff':'no-warning';
         }
       }
       if(!stationary)report.push({id,mid,maps:Object.keys(locations).filter(m=>locations[m].includes(id)),key:r.key,level:r.level,state:r.state,condition:r.condition,value:r.conditionValue,status,cues});
     }finally{q.survivorMvpRows[mid]=rows;q.RenewalMvpScheduler.prototype.choose=choose;game.destroy()}
     }
   }
 }
 writeFileSync(process.env.SURVIVOR_MVP_AUDIT,JSON.stringify(report.map(r=>({...r,cues:[...r.cues].filter(Boolean)}))));
 assert.ok(report.every(r=>['dodge','heal','buff'].includes(r.status)),JSON.stringify(report.filter(r=>!['dodge','heal','buff'].includes(r.status))));
 for(const mode of ["hunt","smart"])verifyMvpTerrain(locations,mode);
 console.log('MVP_ROWS',report.length,new Set(report.map(r=>r.id)).size,Object.fromEntries(Object.entries(Object.groupBy(report,r=>r.status)).map(([key,a])=>[key,a.length])));
 process.exit(0);
 }
 if(process.env.SURVIVOR_AUDIT_ROWS){
   const skills=Object.entries(q.survivorRenewal).map(([id,{key,name,rank,kind,hits=1,upper,advanced}])=>
     ({id,key,name,rank,kind,hits,tier:upper?"upper":advanced?"high":"base"}));
   const monsters=[...ids].map(id=>{
     const {Id,Ai,AttackRange,AttackDelay}=q.survivorMonsterCatalog[q.survivorMonsterMapping[id]];
     return {id,Id,Ai,AttackRange,AttackDelay};
   });
   writeFileSync(process.env.SURVIVOR_AUDIT_ROWS,JSON.stringify({skills,monsters}));
 }
 // Exercise both native warning shapes at the base duration and after overtime.
 for(const key of ["MC_MAMMONITE","SM_MAGNUM"]){
   const rows=q.survivorMvpRows[1086];
   let initial;
   for(const extra of [0,150,300,600]){
     const g=make();
     try{
       q.survivorMvpRows[1086]=rows.filter(r=>r.key===key).map(r=>({...r,rate:10000}));
       const e=g.spawnEnemy("golden_thief_bug",g.mobHp,false,{x:g.player.x+25,y:g.player.y});
       g.script={...g.script,survivorRaid:{routeId:"gauntlet",custom:true},survivorExpedition:{customRaid:true}};
       g.mvpUntil=600;g.time=600+extra;
       g.bossBrains.get(e).update(g);
       const [warning]=g.survivorBossWarnings;
       const factor=Math.min(extra/600,.5);
       assert.equal(warning.until-g.time,3*(1-factor));
       const width=warning.box?warning.box.x1-warning.box.x0:warning.r*2;
       initial??=width;
       assert.ok(Math.abs(width-initial*(1+factor))<1e-6,key);
       const edge=warning.x+width/2;
       assert.ok(bossWarningMargin(warning,edge-1,warning.y)<0);
       assert.ok(bossWarningMargin(warning,edge+1,warning.y)>0);
       // Move inside the expanded strip, outside the unmodified warning.
       g.player.x=edge-1;g.player.y=warning.y;g.walk=null;
       let hits=0;
       g.stats.ext.renewalDerived.complete=false;
       g.hurtPlayer=()=>hits++;
       g.updateFxList(3000*(1-factor)-1);
       assert.equal(hits,0);
       g.updateFxList(2);
       assert.ok(hits>0,key+" "+extra);
     }finally{q.survivorMvpRows[1086]=rows;g.destroy()}
   }
 }
 console.log("GAUNTLET_OVERTIME_ZONES_OK");
 // Force both Golden Thief Bug melee skills to pass the roll. Skill lockout
 // must leave a window for the normal attack and survive a brain rebuild.
 {
   const rows=q.survivorMvpRows[1086],g=make();
   try{
     q.survivorMvpRows[1086]=rows.filter(r=>["MC_MAMMONITE","SM_MAGNUM"].includes(r.key)).map(r=>({...r,rate:10000}));
     const e=g.spawnEnemy("golden_thief_bug",g.mobHp,false,{x:g.player.x+25,y:g.player.y});
     let swings=0;
     g.hurtPlayer=(_n,enemy,_self,_element,normal)=>{if(enemy===e&&normal)swings++};
     g.time=10;
     g.bossBrains.get(e).update(g);
     assert.equal(e.survivorTemplateTimers.next,16);
     assert.equal(e.survivorTemplateTimers.ready[0][1],15);
     g.time=13.5;
     g.updateFxList(3500);
     e.x=g.player.x+25;e.y=g.player.y;e.attackCd=0;e.los=true;e.losAt=Infinity;
     g.rebuildGrid();g.updateEnemies(0,0);g.updateFxList(501);
     assert.equal(swings,1,"basic attack during MVP skill recovery");
     const brain=g.bossBrain(e);
     e.x=g.player.x+25;e.y=g.player.y;
     g.time=15.999;brain.update(g);
     assert.equal(e.survivorTemplateTimers.next,16);
     g.time=16;brain.update(g);
     assert.equal(e.survivorTemplateTimers.next,22);
     console.log("MVP_RECOVERY_OK",swings);
   }finally{q.survivorMvpRows[1086]=rows;g.destroy()}
 }
 // Awakened Root at 3x. The ground field has ten ticks, including the
 // first at t=3. Even a rebuilt brain cannot recast before t=7.5+3.
 {
   const rows=q.survivorMvpRows[3151],g=make();
   try{
     const fire=rows.find(r=>r.key==="AM_DEMONSTRATION"&&r.condition==="always");
     assert.equal(fire.level,9);
     q.survivorMvpRows[3151]=[fire];
     const e=g.spawnEnemy("raid_3151",g.mobHp,false,{x:g.player.x+25,y:g.player.y});
     const queue=[];
     g.schedule=(dt,go)=>queue.push({dt,go});
     g.hurtPlayer=()=>{};
     g.time=10;
     g.bossBrains.get(e).update(g);
     assert.deepEqual(queue.map(a=>a.dt),Array.from({length:10},(_,i)=>i/2));
     assert.equal(e.survivorTemplateTimers.next,20.5);
     const brain=g.bossBrain(e);
     for(let frame=0;frame<210;frame++){
       g.time=10+frame*3/60;
       while(queue.length&&10+queue[0].dt<=g.time)queue.shift().go();
       brain.update(g);
       g.updateFxList(50);
       assert.equal(e.survivorTemplateTimers.next,20.5);
       if(frame>=150)assert.equal(e.survivorPendingCasts.size,0);
     }
     g.time=20.5;brain.update(g);
     assert.equal(e.survivorTemplateTimers.next,31);
     console.log("AWAKENED_ROOT_RECOVERY_OK",queue.length);
   }finally{q.survivorMvpRows[3151]=rows;g.destroy()}
 }
 // Force the real Drake chase row at its nine-cell limit. Later waves must
 // remain on the original spot, including after a successful first hit.
 const originalRows=q.survivorMvpRows[1112];
 const water=originalRows.find(r=>r.key==="WZ_WATERBALL"&&r.state==="chase");
 assert.equal(water.level,10);
 const duel=make();
 try{
   q.survivorMvpRows[1112]=[{...water,rate:10000}];
   const enemy=duel.spawnEnemy("drake",duel.mobHp,false,{x:duel.player.x+288,y:duel.player.y});
   const queue=[];let hits=0;
   duel.schedule=(dt,go)=>queue.push({dt,go});
   duel.hurtPlayer=(_n,_e,_self,element,normal)=>{assert.equal(element,"water");assert.equal(normal,false);hits++};
   duel.bossBrains.get(enemy).update(duel);
   assert.equal(queue.length,80);
   assert.equal(enemy.survivorTemplateTimers.next,duel.time+18);
   assert.equal(enemy.survivorPendingCasts.size,1);
   duel.updateFxList(2999);assert.equal(hits,0);
   duel.updateFxList(1);assert.equal(hits,1);
   duel.player.y+=33;
   for(const {go} of queue){
     go();assert.equal(enemy.survivorPendingCasts.size,1);
     duel.updateFxList(3000);
   }
   assert.equal(hits,1);
   console.log("DRAKE_WATERBALL_OK",hits,queue.length);
 }finally{q.survivorMvpRows[1112]=originalRows;duel.destroy()}
 const passive=[],failed=[],legacy=[],warned=[];
 for(const id of ids){
   const game=make(),m=q.survivorMonsterCatalog[q.survivorMonsterMapping[id]];
   const e=game.spawnEnemy(id,game.mobHp,false,{x:game.player.x+25,y:game.player.y});
   game.bossBrains.delete(e); // Isolate normal swings from random skill casts and cast locks.
   assert.equal(e.def.boss==="mvp",!!m.Modes?.Mvp,id);
   const distance=m?.AttackRange>3?110:25;
   for(const key of ["hatch","fuse","sprout","flee","ranged","regen"])if(e.def[key])legacy.push([id,key]);
   let count=0;
   game.hurtPlayer=(amount,enemy,_,element,normal)=>{if(enemy===e&&normal&&amount>0)count++};
   for(let i=0;i<450&&count<2&&!e.dead&&!e.removed;i++){
     e.x=game.player.x+distance;e.y=game.player.y;game.time+=1/30;
     game.rebuildGrid();game.updateEnemies(1/30,1000/30);game.updateFxList(1000/30);
   }
   game.updateFxList(501); // Drain any overlapping wind-up before testing individual swings.
   const swings=count;
   const reach=m.Ai===6||!m.AttackRange?0:e.def.radius+32*m.AttackRange;
   assert.equal(q.survivorMonsterRange(e),reach,id);
   e.mobCheck=Infinity;
   if(m.Modes?.Mvp){
     warned.push(id);
     assert.equal(e.def.boss,"mvp",id);
     if(id==="drake")console.log("DRAKE_RANGE",m.AttackRange,e.def.radius,reach);
     for(const escape of ["move","wall","range"]){
       const before=count;
       e.x=game.player.x+reach;e.y=game.player.y;e.attackCd=0;
       game.rebuildGrid();game.updateEnemies(0,0);
       assert.ok(e.survivorPendingCasts?.size,JSON.stringify([id,escape,e.x-game.player.x,e.attackCd,e.state,game.time,e.busyUntil,e.hiddenUntil,e.damage,e.dead,swings]));
       game.updateFxList(499);assert.equal(count,before,id);
       if(escape==="move")game.player.x+=40;
       if(escape==="wall")game.walk.impactClear=()=>false; // coarse lineClear still says clear
       if(escape==="range")game.player.x-=1;
       game.updateFxList(1);assert.equal(count,before,id+" "+escape);
       game.walk.impactClear=()=>true;
     }
   }
   for(const [delta,los] of [[1,true],[0,false],[0,true],[-1,true]]){
     e.x=game.player.x+Math.max(1,reach+delta);e.y=game.player.y;
     e.attackCd=0;e.los=true;e.losAt=Infinity;
     game.walk.impactClear=()=>los;
     const before=count;
     game.rebuildGrid();game.updateEnemies(0,0);
     if(m.Modes?.Mvp){
       game.updateFxList(499);assert.equal(count,before,id);
       game.updateFxList(1);
     }
     assert.equal(count-before,Number(reach>0&&delta<=0&&los),id+" boundary "+delta+" LOS "+los);
   }
   if(m?.Ai===6&&!count)passive.push(id);
   else if(swings<2)failed.push([id,swings,e.damage,e.attackCd,m?.Ai,e.state,e.dead]);
   game.destroy();
 }
 assert.deepEqual(new Set(warned),new Set(Object.values(JSON.parse(readFileSync(new URL("./survivor-mvp-locations.json",import.meta.url)))).flat()));
 console.log("MVP_WARNINGS",warned);
 console.log("MONSTER_SWINGS",ids.size,passive,failed,legacy);
 assert.deepEqual(legacy,[]);
 assert.deepEqual(failed,[]);
 assert.deepEqual(passive.sort(),["ep20_iceegg","marine_sphere","peco_egg","pupa","thief_bug_egg","whisper_"]);
 for(const aspd of [170,190,193])for(const bonus of [0,.5]){
   const game=make(),basic=game.weapons.find(w=>w.id===game.basicAttack);
   const enemy=game.spawnEnemy("lunatic",game.mobHp,false,{x:game.player.x+25,y:game.player.y});
   enemy.hp=enemy.maxHp=1e9;
   let count=0;
   const commit=game.survivorCommitAttack;
   game.survivorCommitAttack=w=>{if(w===basic)count++;commit(w)};
   basic.timer=0;
   for(let i=0;i<900;i++){
     enemy.x=game.player.x+25;enemy.y=game.player.y;
     game.stats.ext.renewalDerived.equipmentAspd=aspd;
     game.stats.haste=bonus*5;
     game.tick(1/30);
   }
   const expected=30*50/(200-aspd)*(1+bonus);
   console.log("BASIC_SWINGS",aspd,bonus,count,expected);
   assert.ok(Math.abs(count-expected)<=1,"30s basic attack count");
   game.destroy();
 }
}
if(process.env.SURVIVOR_BUILT_SCOPE==="clear"){
  const mode=process.env.SURVIVOR_AFK_MODE??"smart";
  assert.ok(["smart","hunt"].includes(mode));
  q.setChestUi({preferences:{mode,autoCards:false,skillRules:{},chestRules:{},skillPriority:{},chestPriority:{}}});
  const results=[];
  for(const map of Object.values(wiki.maps)){
    if(process.env.MAP_FILTER&&!new RegExp(process.env.MAP_FILTER).test(map.code))continue;
    const stage=Object.keys(q.pt).find(k=>wiki.maps[k+"-"+map.code]);
    const scene=q.pt[stage].map;
    q.re.maps.set(scene,loadExpeditionMap(scene));
    let c={...q.survivorPreviewCharacter("hunter"),level:275,advanced:true,rebirths:1,rebirthJob:"hunter",upperJob:"windhawk",jobLevel:60,priorJobLevel:70,
      stats:{dex:130,agi:120,vit:100,luk:100,str:10,int:20},traits:{POW:100,CON:100,CRT:92},highProgress:{hunter:{level:50,skills:{}},archer:{level:50,skills:{}}}};
    for(const [key,n] of [["WH_CRESCIVE_BOLT",10],["WH_GALESTORM",10]]){
      c=learnJobSkill(q.survivorHighTree(c),c,key,n,true);
      assert.ok(c,key);
    }
    c.inventory=[{itemId:18130,uid:"bow",quality:5,refine:20,cards:[4094,4126],owner:c.id}];
    c.equipped={weapon:"bow"};
    const result={mode,code:map.code,final:map.finals[0].id};
    const options={sourceId:map.code,finalId:result.final};
    let choose=null;
    const listener=Object.assign(Object.create(events),{
      onLevelUp(rows){choose=()=>game.choose(rows.find(x=>x.id===game.basicAttack)??rows[0]??null)},
      onChest(rows){choose=()=>game.chooseChest(rows[0])},
      onDrop(){choose=()=>{game.state="playing"}},
      onGameOver(win){result.won=win}
    });
    const game=new q.Is(app,q.Oc(c),{},{...q.yg(c),survivorExpeditionVersion:1,survivorExpedition:options},listener,stage);
    game.charExp=new q.Iw(c,{count:1});game.recomputeStats();
    try{
      for(const id of ["ro_wh_crescive_bolt","ro_wh_galestorm"]){
        assert.ok(game.loadout.survivorAttackRanks[id],id);
        if(!game.weapons.some(w=>w.id===id))game.addWeapon(id,false);
      }
      game.fxRoom=()=>false;
      if(process.env.CHECK_DAMAGE){game.god=true;result.invulnerable=true}
      if(!process.env.FULL_RUN){
        for(const card of game.freshChoices())game.banished.add(card.id);
        for(let i=0;i<70;i++){
          const card=game.rollChoices().find(c=>c.upgrade?.aspect==="dmg");
          if(card){game.pendingLevelUps=1;game.choose(card)}
        }
      }
      game.survivorArrowElement=wiki.mobs[result.final].element==="Holy"?"dark":"holy";
      if(!process.env.FULL_RUN){
        game.time=599.95;
        game.nextHordeAt=600;
        game.nextEliteAt=600;
      }
      const attack=game.survivorCommitAttack;result.count={};game.survivorCommitAttack=w=>{result.count[w.id]=(result.count[w.id]??0)+1;attack(w)};
      // Standing in range while chipping down a high-HP boss is active combat.
      let dealt=0,stationaryCombat=0;
      const deal=game.damageEnemy.bind(game);
      if(process.env.SURVIVOR_AFK_MODE)game.damageEnemy=(enemy,...args)=>{
        const hp=enemy.hp,result=deal(enemy,...args);
        if(enemy.hp<hp)dealt+=hp-Math.max(enemy.hp,0);
        return result;
      };
      let probe={x:game.player.x,y:game.player.y,kills:0,time:0,dealt:0},stalled=0,travel=0;
      for(let i=0;i<(game.god?48000:18000)&&result.won===undefined;i++){
        if(choose){const next=choose;choose=null;next();}
        else {
          if(game.closeAt>=0)game.finishLoot();
          game.tick(.05);
          if(process.env.SURVIVOR_AFK_MODE&&game.time-probe.time>=5){
            const {x,y}=game.player;
            assert.ok(game.walk.walkable(x,y),map.code+" outside terrain");
            const distance=Math.hypot(x-probe.x,y-probe.y);
            travel+=distance;
            const idle=distance<5&&game.kills===probe.kills&&game.enemies.some(e=>!e.dead&&e.hp>0);
            if(idle&&probe.dealt<dealt)stationaryCombat++;
            stalled=idle&&probe.dealt===dealt?stalled+1:0;
            if(stalled===6){
              const nearby=game.enemies.filter(e=>!e.dead&&e.hp>0).sort((a,b)=>Math.hypot(a.x-x,a.y-y)-Math.hypot(b.x-x,b.y-y)).slice(0,3);
              console.log("AFK_BLOCK",map.code,game.time,x,y,game.kills,JSON.stringify(nearby.map(e=>[e.def.id,e.hp,e.x,e.y,game.survivorCanHit(e)])));
              result.stuck=true;
            }
            probe={x,y,kills:game.kills,time:game.time,dealt};
          }
        }
      }
      if(process.env.SURVIVOR_AFK_MODE){
        console.log("AFK_RUN",mode,map.code,game.time,game.kills,Math.round(travel),stationaryCombat);
        assert.ok(game.time>=600&&game.kills>0&&travel>100,map.code);
      }
      Object.assign(result,{time:game.time,state:game.state,hp:game.hp,kills:game.kills,boss:game.bosses[0]?.hp});
      console.log("CLEAR",JSON.stringify(result));
      results.push(result);
    }finally{game.destroy()}
  }
  if(process.argv[3])writeFileSync(process.argv[3],JSON.stringify(results));
  assert.ok(results.length&&results.every(r=>r.state==="over"&&typeof r.won==="boolean"));
  if(process.env.SURVIVOR_AFK_MODE){
    assert.equal(new Set(results.map(r=>r.code)).size,25);
    assert.deepEqual(results.filter(r=>r.stuck).map(r=>r.code),[]);
  }
  if(process.env.CHECK_DAMAGE)assert.ok(results.every(r=>r.won));
  process.exit(0);
}

function verifyOrdinaryActions(){
  const c=q.survivorPreviewCharacter("swordsman");
  const game=new q.Is(app,q.Oc(c),{},{...q.yg(c),survivorExpeditionVersion:1,survivorExpedition:{sourceId:"prt_fild08",finalId:"poring"}},events,"prontera");
  const byId=new Map(Object.entries(q.survivorMonsterMapping).map(([key,id])=>[String(id),key]));
  const failures=[],keys=new Set();
  let checked=0;
  game.walk.lineClear=()=>true;
  game.fxRoom=()=>false;
  game.time=10;
  try{
    const released=JSON.parse(readFileSync(new URL("./survivor-region-release.json",import.meta.url))).monsters;
    for(const mid of released){
      const def=q.Xe[byId.get(mid+"")];
      assert.ok(def,"Missing monster "+mid);
      for(const status of ["stun","freeze","stone","sleep","silence","curse","slow","root","confusion"])
        assert.equal(game.survivorApplyStatus(status,10,10000,{def}),false,mid+" "+status);
    }
    console.log("MONSTER_CONTROL_GUARD",released.length);
    for(const [id,rows] of Object.entries(q.survivorMobRules)){
      const enemy=game.spawnEnemy(byId.get(id),game.mobHp,false,{x:game.player.x+20,y:game.player.y});
      const def={...enemy.def,boss:undefined};
      for(const row of rows){
        assert.notEqual(row.state,"loot");
        checked++;
        const {key,state,condition,kind}=row;
        keys.add(key);
        assert.ok(q.survivorMobLabels[key],key);
        const tasks=[],hits=[],statuses=[];
        const unit=()=>({def,x:game.player.x+20,y:game.player.y,hp:1,maxHp:100,survivorGrowth:1,
          attackCd:0,stopped:()=>false,setState(){},mobAttacked:true,mobGroundAt:10,mobRangedAt:10,survivorMvpCastTargetedAt:10});
        const e=unit(),friend=unit();
        // A group heal needs a living non-undead ally.
        if(key==="NPC_CHEAL")friend.def={...def,id:"poring"};
        const sim=Object.create(game);
        sim.auditMobCues=new Set();
        sim.auditFields=[];
        sim.enemies=[e,friend];
        sim.player=Object.create(game.player);
        const origin=[sim.player.x,sim.player.y];
        if(key==="NPC_POISON_BUSTER")sim.survivorPlayerStatuses={poison:30};
        if(kind==="trap"||key==="WZ_FIREPILLAR"){
          sim.walk=null;sim.bounds=null;
        }
        sim.schedule=(delay,go)=>tasks.push(go);
        sim.hurtPlayer=(amount,...args)=>{assert.ok(Number.isFinite(amount)&&amount>0,key);hits.push(amount);args[8]?.(amount)};
        sim.survivorApplyStatus=(...args)=>statuses.push(args);
        if(condition==="groundattacked"||condition==="attackpcge"){
          const cold=unit();
          cold.mobGroundAt=undefined;cold.mobAttacked=false;
          q.survivorMobRules[id]=[row];
          try{assert.equal(q.survivorMobTurn(sim,cold,20,state==="attack",()=>0),false,key)}
          finally{q.survivorMobRules[id]=rows}
        }
        if(["angry","follow"].includes(state)&&condition!=="myhpltmaxrate")e.hp=100;
        const hiding=condition==="mystatuson";
        q.survivorMobRules[id]=hiding?[rows.find(r=>r.key==="TF_HIDING"),row]:[row];
        try{
          const dist=state==="idle"&&!hiding&&["friend","self","around2"].includes(row.target)?320:20;
          const cast=q.survivorMobTurn(sim,e,dist,hiding?rows.find(r=>r.key==="TF_HIDING").state==="attack":["attack","angry"].includes(state),()=>((kind==="trap"||key==="WZ_FIREPILLAR")&&e.mobReady[key]>sim.time||key==="WZ_METEOR"&&tasks.length) ? .5 : 0);
          for(const go of tasks){assert.ok(tasks.length<50,key);go()}
          assert.deepEqual([sim.player.x,sim.player.y],origin,key);
          assert.ok(!sim.mobRootUntil&&!sim.mobSlowUntil,key);
          assert.ok(statuses.every(([name])=>["poison","bleeding","blind"].includes(name)),key);
          assert.notEqual(kind,"control");
          assert.notEqual(key,"HT_SKIDTRAP");
          if(key==="WZ_FIREPILLAR"||key==="HT_FREEZINGTRAP"){
            assert.equal(sim.auditFields.length,1,key);
            assert.equal(sim.auditFields[0][0],key==="WZ_FIREPILLAR"?"str_firehit":"str_dust");
            assert.ok(Math.abs(sim.auditFields[0][1]-row.duration/1000)<1e-6,key);
          }
          if(key==="MG_FIREWALL")assert.deepEqual(sim.auditFields,[["str_firewall1",(row.level+2)*.15]]);
          const fx=[...sim.auditMobCues].filter(Boolean);
          if(key==="AL_HEAL")assert.ok(fx.includes("str_holyhit"));
          if(key==="AL_INCAGI")assert.ok(fx.includes("fx_blessing"));
          if(process.env.SURVIVOR_MOB_FX)console.log("MOB_FX",id,key,fx.join(","));
          if(key==="NPC_POISON_BUSTER")assert.equal(sim.survivorPlayerStatuses.poison,0);
          if(key==="LK_SPIRALPIERCE")assert.equal(hits.length,5);
          if(key==="WZ_FIREPILLAR")assert.equal(hits.length,row.level+2);
          if(key.startsWith("NPC_CHANGE"))assert.equal(e.mobElement.element,row.element);
          if(kind==="trap")assert.equal(key,"HT_FREEZINGTRAP");
          if(!cast||(["magic","weapon","misc","trap"].includes(kind)&&!hits.length)||
              (["AL_HEAL","AM_POTIONPITCHER"].includes(key)&&(row.target==="friend"?friend:e).hp<=1))
            failures.push([id,key,state,condition,cast,hits.length]);
          assert.equal(q.survivorMobTurn(sim,e,20,true,()=>0),false);
        }finally{q.survivorMobRules[id]=rows}
      }
    }
    const expectedTemplates=[21531,21533,21537,21555,21563,21571,21579,21927,21935,21943,21950,21955,21980,21981,21982,21996,22363,22364,22370,22371,22394,22404,22438,22686,22697,22698,22705,22711];
    const model=q.survivorMvpRows[20891].filter(r=>!r.policy.startsWith("disabled"));
    assert.ok(model.length);
    assert.deepEqual(Object.keys(q.survivorMvpRows).filter(k=>q.survivorMvpRows[k].some(r=>r.templateMob)).map(Number),expectedTemplates);
    for(const id of expectedTemplates){
      const mob=q.survivorMonsterCatalog[id];
      assert.ok(mob.Modes.Mvp && mob.Level>=200);
      assert.deepEqual(q.survivorMvpRows[id],model.map(r=>({...r,templateMob:20891})));
      const scheduler=new q.RenewalMvpScheduler(q.survivorMvpRows[id],new Set(model.map(r=>r.key)));
      const ctx={hasTarget:true,state:"attack",hpRate:1,warningSeconds:3,inRange:()=>true};
      assert.ok(scheduler.choose(0,ctx,()=>0));
      assert.equal(scheduler.choose(7.999,ctx,()=>0),null);
      assert.ok(scheduler.choose(8,ctx,()=>0));
    }
    for(const [key,mob] of Object.entries(wiki.mobs)){
      if(expectedTemplates.includes(mob.num))assert.equal(mob.templateMob,20891);
      if(mob.capsule){
        const names=q.survivorMvpNames(mob.num);
        const active=q.survivorMvpRows[mob.num].filter(r=>!r.policy.startsWith("disabled"));
        for(const r of active)assert.ok(names[r.key]&&mob.actions.includes(names[r.key]+" Lv."+r.level),key+" "+r.key);
        if(!active.length)assert.match(mob.actions[0],/^僅普攻/);
        continue;
      }
      const active=q.survivorMobRules[q.survivorMonsterMapping[key]]??[];
      const labels=active.map(r=>q.survivorMobLabels[r.key]+" Lv."+r.level);
      assert.deepEqual(mob.actions,[...new Set(labels)],key);
    }
    console.log("ORDINARY_ACTIONS",checked,keys.size,failures.slice(0,10));
    assert.deepEqual(failures,[]);
    assert.equal(checked,1832);
    const rules=Object.values(q.survivorMobRules).flat();
    assert.equal([...rules,...Object.values(q.survivorMvpRows).flat()].some(r=>["PR_KYRIE","RG_STRIPWEAPON","SA_DISPELL","NPC_SUMMONSLAVE","CR_REFLECTSHIELD","SM_ENDURE","CR_AUTOGUARD","NPC_KEEPING","NPC_BARRIER","AL_PNEUMA","MG_SAFETYWALL","NPC_DEFENDER"].includes(r.key)),false);
    const probe=Object.create(game);
    probe.player={x:0,y:0};probe.walk=null;probe.enemies=[];
    const mob={x:0,y:0,hp:500,def:{id:byId.get("1180")}};
    const use=(key,e=mob,random=()=>0)=>q.survivorMobResolve(probe,e,rules.find(r=>r.key===key),e,probe.player,random);
    use("NPC_ATTRICHANGE",mob,()=>.99);
    const original=q.survivorMonsterCatalog[1180];
    assert.deepEqual(q.survivorEnemyElementOverride(probe,mob,original),{Element:"Undead",ElementLevel:4});
    probe.hiddenUntil=20;use("MG_SIGHT");assert.equal(probe.hiddenUntil,probe.time);
    use("SM_PROVOKE");assert.equal(probe.mobProvokeUntil,40);
    probe.time=2000;
    assert.equal(q.survivorEnemyElementOverride(probe,mob,original),original);
    const luk=game.stats.luk;
    game.survivorPlayerStatuses={curse:game.time+2};q.survivorTickAilments(game);
    assert.equal(game.stats.luk,0);
    delete game.survivorPlayerStatuses.curse;q.survivorTickAilments(game);
    assert.equal(game.stats.luk,luk);

    const stats={hit:203,flee:202,softDef:23};
    const status={time:1,player:{},hp:1000,stats:{maxHp:1000},survivorPlayerStatuses:{blind:12,poison:12,bleeding:12}};
    assert.deepEqual(q.survivorAilmentStats(status,stats),{hit:153,flee:152,softDef:17});
    const ticks=[];
    status.hurtPlayer=n=>ticks.push(n);
    for(;status.time<=11;status.time++)q.survivorTickAilments(status,()=>0);
    assert.equal(status.hp,830);
    assert.deepEqual(ticks,[200]);
    status.hp=250;
    q.survivorTickAilments(status);
    assert.equal(status.hp,250);
    assert.equal(q.survivorAilmentStats(status,stats),stats);
    const caster=game.spawnEnemy(byId.get("1057"),game.mobHp,false,{x:game.player.x+20,y:game.player.y});
    const pot=q.survivorMobRules[1057].find(r=>r.key==="AM_POTIONPITCHER");
    const fake=Object.create(game);
    const callbacks=[];
    fake.schedule=(delay,fn)=>callbacks.push(fn);
    caster.hp=1;caster.attackCd=0;
    assert.ok(q.survivorMobTurn(fake,caster,320,false,()=>0));
    q.survivorRecordMvpHit(fake,caster,{src:game.basicAttack});
    callbacks.shift()();
    assert.equal(caster.hp,1);
    assert.equal(caster.survivorPendingCasts.size,0);
    const protectedCast={cancelled:false,mobInterruptible:false};
    caster.survivorPendingCasts.add(protectedCast);
    q.survivorRecordMvpHit(fake,caster,{src:game.basicAttack});
    assert.equal(protectedCast.cancelled,false);
    caster.survivorPendingCasts.clear();
    q.survivorMobResolve(fake,caster,pot,caster,null,()=>0);
    assert.equal(caster.hp,Math.min(121,caster.maxHp));
    const trap=q.survivorMobRules[1143].find(r=>r.kind==="trap");
    fake.walk=null;
    fake.hurtPlayer=()=>assert.fail("inactive trap");
    for(const disarm of [true,false]){
      q.survivorMobResolve(fake,caster,trap,null,null,()=>.5);
      const entry=fake.survivorHunterTraps[0];
      if(disarm)entry.survivorDisarmed=true;
      else fake.time=entry.end;
      callbacks.shift()();
      assert.equal(fake.survivorHunterTraps.length,0);
    }

    // Exercise the actual update loop with a forced Poring skill roll and a
    // guaranteed hit, then verify that a basic attack gets the next turn.
    const poring=game.spawnEnemy("poring",game.mobHp,false,{x:game.player.x+20,y:game.player.y});
    game.enemies=[poring];
    game.rebuildGrid();
    const turns=[];
    game.hurtPlayer=(amount,source,_,element,normal)=>{if(source===poring)turns.push(normal?"basic":element)};
    poring.attackCd=0;
    game.auditMobRoll=()=>0;
    game.updateEnemies(.03,30);
    game.time+=.03;
    game.updateEnemies(.03,30);
    assert.deepEqual(turns,["water","basic"]);
    const heal=q.survivorMobRules[1096].find(r=>r.key==="AL_HEAL");
    const healer=game.spawnEnemy(byId.get("1096"),game.mobHp,false,{x:game.player.x+24,y:game.player.y});
    for(let i=0;i<4;i++){
      poring.hp=1;
      q.survivorMobResolve(game,healer,heal,poring,null,()=>0);
      assert.equal(poring.hp>1,i<3);
    }
    assert.equal(poring.mobHeals,3);
    poring.def={...poring.def,boss:"mvp"};
    poring.mobHeals=0;
    q.survivorMobResolve(game,healer,heal,poring,null,()=>0);
    assert.equal(poring.hp,1);

  }finally{game.destroy()}
}
verifyOrdinaryActions();
verifyRunPaceAndEnemySwings();
verifyRunHp();
verifyChestPool();
function verifyEntrySkills(){
 const c=q.survivorPreviewCharacter("mage");
 const ids=["firebolt","coldbolt","lightning","ro_mg_fireball","bash","magnum"];
 const load={...q.yg(c),survivorAttackRanks:Object.fromEntries(ids.map(id=>[id,5])),starts:[{skill:"envenom",level:3},{skill:"bash",level:5}]};
 const create=()=>new q.Is(app,q.Oc(c),{},load,events,"prontera");
 const first=create(),again=create();
 try{
   for(const game of [first,again]){
     for(const id of ids)assert.equal(game.skillLevel(id),1,id);
     assert.equal(game.skillLevel("envenom"),0);
     assert.ok(game.maxSkills>=game.slots.length&&game.slots.length>=ids.length);
     assert.deepEqual(game.freshChoices(),[]);
   }
   for(const id of ["firebolt","coldbolt","lightning"]){
     const bolt=first.weapons.find(w=>w.id===id);
     const onlyDamage=new Set(bolt.upgradeAspects().filter(k=>k!=="dmg"));
     for(const card of [bolt.rollUpgrade(first,onlyDamage),bolt.rollTower(2,first,onlyDamage)]){
       assert.ok(card&&(card.parts??[card]).every(part=>part.aspect==="dmg"&&part.amount>0),id+" damage card");
     }
   }
   const w=first.weapons.find(w=>w.id==="bash");
   w.applyUpgrade({aspect:"dmg",amount:.2,rarity:0});
   again.restore(JSON.parse(JSON.stringify(first.snapshot())));
   assert.equal(again.skillLevel("bash"),2);
   for(const id of ids){
     assert.equal(again.slots.filter(slot=>slot===id).length,1,id);
     assert.equal(again.weapons.filter(w=>w.id===id).length,1,id);
   }
   console.log("ENTRY_SKILLS_OK",ids.length);
 }finally{first.destroy();again.destroy();}
}
verifyEntrySkills();
{
 const g={time:5,hp:100,basicAttack:"atk_dagger",weaponBasic:"atk_dagger",weapons:[],
   loadout:{weapon:{wtype:"단검"},survivorAttackRanks:{}},
   stats:{ext:{upper:{spellFist:10},renewalDoubleAttack:1,renewalLoadout:{
     upperRanks:{firebolt:10},cardSpecial:{4115:1},capsuleProcs:{timeEnchant:4876}}}},
   recomputeStats(){},stealLife(amount){this.drain=amount}};
 const hit=q.survivorBasicElementOverride(g,{src:g.basicAttack});
 assert.deepEqual([hit.src,hit.survivorFistRatio,hit.survivorRunDamageRate,hit.element],["firebolt",14.5,1,"fire"]);
 assert.equal(q.survivorBasicAccuracy(g,{},100,hit,()=>1),null);
 assert.equal(q.survivorSpellFistDouble(g,()=>.069),true);
 assert.equal(q.survivorSpellFistDouble(g,()=>.071),false);
 const contact=q.survivorContactHit(g,hit);
 q.survivorHunterFlyDrain(g,contact,1000,()=>0);
 assert.equal(g.drain,150);
 q.capsuleOnHit(g,contact,1000,()=>0);
 assert.equal(g.capsuleUntil?.timeEnchant,undefined);
 assert.equal(q.survivorSpreadKind(g,hit),"echo");
 const spell={src:"firebolt",part:"技能",survivorAttackKind:"magic"};
 assert.equal(q.survivorContactHit(g,spell),spell);
 q.capsuleOnHit(g,spell,1000,()=>0);
 assert.equal(g.capsuleUntil.timeEnchant,15);
 const c={id:"lex",job:"priest"},key=q.survivorSupportPreferenceKey(c),ranks={ro_ab_ancilla:1};
 try{
   for(const enabled of [false,true,false]){
     q.setChestUi({preferences:enabled?{ancillaEnabled:{[key]:true}}:{}});
     assert.equal(!!q.survivorSupportSelection(c,ranks).ro_ab_ancilla,enabled);
   }
 }finally{q.setChestUi(null)}
 console.log("BOLT_SPELL_FIST_ANCILLA_OK");
}
if(process.env.SURVIVOR_BUILT_SCOPE==="entry")process.exit(0);

function verifyDirectExpeditionRewards() {
  const character=q.survivorPreviewCharacter("swordsman");
  const createRun=()=>new q.Is(app,q.Oc(character),{},q.yg(character),events,"prontera");
  const game=createRun();
  const restored=createRun();
  try {
    const {x,y}=game.player;
    const expAmount=game.expNext+game.expNext/2;
    game.dropGem(x+1000,y,expAmount);
    assert.ok(game.pendingLevelUps>=1);
    const previousZeny=game.zeny;
    game.dropPickup("zeny",x+1000,y,20);
    assert.ok(game.zeny>previousZeny);
    const earned=game.zeny;
    game.zeny-=10;
    assert.equal(q.runZenyIncome(game),earned);
    game.dropPickup("loot",x+1000,y,0,1101,0,"lunatic");
    game.dropPickup("card",x+1000,y,0,4001,0,"poring");
    game.dropPickup("egg",x+1000,y,0,9001,0);
    game.hp=1;
    game.dropMeat(x+1000,y);
    assert.ok(game.hp>1);
    assert.equal(game.runLoot.length,1);
    assert.deepEqual(game.runCards,[4001]);
    assert.deepEqual(game.runEggs,[9001]);
    assert.equal(game.pickups.length,0);
    assert.equal(game.state,"playing");
    const saved=game.snapshot();
    // Older runs may still carry a card on the ground.
    saved.pickups.push({kind:"card",ref:4002,quality:0,x,y});
    restored.restore(saved);
    assert.equal(restored.exp,game.exp);
    assert.equal(restored.zeny,game.zeny);
    assert.equal(q.runZenyIncome(restored),earned);
    restored.dropPickup("zeny",x,y,7);
    assert.equal(restored.zeny-game.zeny,14);
    assert.equal(q.runZenyIncome(restored),earned+14);
    assert.deepEqual(restored.runLoot,game.runLoot);
    assert.deepEqual(restored.runEggs,game.runEggs);
    assert.deepEqual(restored.runCards,[4001,4002]);
    assert.equal(restored.pickups.length,0);
    const savedAgain=restored.snapshot();
    game.restore(savedAgain);
    assert.deepEqual(game.runCards,[4001,4002]);
  } finally {
    game.destroy();
    restored.destroy();
  }
}
verifyDirectExpeditionRewards();

{
  const full={damage:1.75,hp:2.5,speed:1.75};
  assert.equal(q.survivorDifficultyFactor({events:2.5,count:3.5,pace:3}),1);
  for(const [axis,v] of Object.entries(full))assert.equal(q.survivorDifficultyFactor({[axis]:v}),1+1/3);
  assert.equal(q.survivorDifficultyFactor(full),2);
  const items={Card:{category:"card",Id:1},Gear:{category:"equipment",Id:2}};
  const drop=(Mvp,roll)=>q.rollRenewalDrops({Modes:{Mvp},GlacierGear:[3],
    Drops:[{Item:"Card",Rate:1},{Item:"Gear",Rate:10}]},items,{difficultyFactor:2,rng:()=>roll});
  assert.deepEqual(drop(false,.003).cards,[1]);
  assert.deepEqual(drop(true,.002).cards,[]);
  assert.deepEqual(drop(true,.00149).cards,[1]);
  assert.deepEqual(drop(true,.015).equipment,[2]);
  assert.deepEqual(drop(false,.20).equipment,[]);
  const source={sourceId:"bio_adv_51"};
  const character=q.survivorPreviewCharacter("swordsman");
  const make=()=>{
    const g=new q.Is(app,q.Oc(character),{},q.yg(character),events,"prontera");
    g.script={...g.script,survivorExpeditionVersion:1,survivorExpedition:source};
    return g;
  };
  const game=make(),restored=make();
  try{
    game.setDifficulty(full);
    const experience=difficulty=>{
      const charExp=new q.Iw({job:"swordsman",level:1,jobLevel:1});
      q.survivorMonsterExperience({script:game.script,stats:{ext:{}},difficulty,charExp},{def:q.Xe.poring});
      return [charExp.base,charExp.job];
    };
    assert.deepEqual(experience(full),experience({}).map(n=>2*n));
    game.time=300;
    game.runItems.choose({slot:"blessing",item:"b_plenty",quality:4,value:1/9,refine:0});
    game.recomputeStats();
    q.survivorMapZenyFloor(game,source.sourceId,300);
    assert.equal(game.zeny,1500000);
    game.time=400;
    restored.restore(JSON.parse(JSON.stringify(game.snapshot())));
    restored.time=600;
    q.survivorMapZenyFloor(restored,source.sourceId,600);
    assert.equal(q.runZenyIncome(restored),3300000);
    restored.script.fixedRewards=true;
    restored.setDifficulty({...full,count:2,events:1.5});
    assert.equal(restored.difficulty.count,2);
    assert.equal(restored.difficulty.events,1.5);
    for(const key of ["damage","hp","speed"])assert.equal(restored.difficulty[key],1);
    assert.equal(q.survivorDifficultyFactor(restored.difficulty),1);
  }finally{game.destroy();restored.destroy()}
}

// Renewal permanent progression must agree with the HUD and the save converter.
{
  assert.deepEqual([1,11,49,98].map(q.Zr),[548,5804,40565,1252761]);
  for(const [job,cost] of Object.entries({mage:2680,wizard:31500,soul_linker:31500,star_gladiator:50700,ninja:2400,gunslinger:2400})){
    const cap=["ninja","gunslinger"].includes(job)?70:50;
    assert.equal(q.Wi(job),cap);
    assert.equal(q.xh(11,job),cost);
    const run=new q.Iw({level:1,job,jobLevel:11});
    run.kill(1,547,cost-1);
    assert.deepEqual([run.level,run.jobLevel],[1,11]);
    run.kill(1,1,1);
    assert.deepEqual([run.level,run.jobLevel,run.exp,run.jobExp],[2,12,0,0]);
    run.kill(2,1e8,1e8);
    assert.deepEqual([run.level,run.jobLevel,run.exp,run.jobExp],[99,cap,0,0]);
  }
  for(const [diff,percent] of [[-80,100],[-31,100],[-6,100],[0,100],[2,100],[3,105],[10,140],[15,115],[16,100],[70,100]]){
    assert.equal(q.expPercent(90,90+diff),percent);
    assert.equal(wiki.levelExpRates[285+diff],percent);
    const run=new q.Iw({level:90,job:"wizard"});
    run.kill(90+diff,100,200,77);
    assert.deepEqual([run.base,run.job],[percent+77,percent*2]);
  }
  const run=new q.Iw({level:11,job:"mage",jobLevel:11});
  q.survivorMonsterExperience({charExp:run,stats:{ext:{}}},{def:q.Xe.poring});
  assert.deepEqual([run.base,run.job],[750,200]);
  q.survivorMonsterExperience({charExp:run,stats:{ext:{}}},{def:q.Xe.poring,elite:true});
  assert.deepEqual([run.base,run.job],[750+3750,200+1000]);
  const c={...q.survivorPreviewCharacter("mage"),levelRules:5,level:70,exp:8378220,jobLevel:11,jobExp:200,jobProgress:{wizard:{level:11,exp:200,skills:{}}}};
  const migrated=q.BI(c);
  assert.deepEqual([migrated.levelRules,migrated.exp,migrated.jobExp,migrated.jobProgress.wizard.exp],[6,51861,1337,15711]);
  assert.deepEqual(q.BI(migrated),migrated);
  console.log("RENEWAL_EXP_OK");
}

// Snapshots carry accumulated Job EXP. It must already be reflected in
// combat stats before the first kill after reconnecting.
function verifyExpeditionJobResume() {
  const character=q.survivorPreviewCharacter("swordsman");
  const create=()=>{
    const game=new q.Is(app,q.Oc(character),{},q.yg(character),events,"prontera");
    game.charExp=new q.Iw(character,{jobCap:1,jobExp:0});
    return game;
  };
  const original=create(),resumed=create();
  const progress=({charExp:e})=>[e.level,e.exp,e.base,e.jobLevel,e.jobExp,e.job];
  try {
    original.charExp.kill(1,50,5000);
    assert.ok(original.charExp.jobLevel>character.jobLevel);
    const saved=JSON.parse(JSON.stringify(original.snapshot()));
    resumed.restore(saved);
    assert.deepEqual(progress(resumed),progress(original),"Job progress before next kill");
    resumed.charExp.kill(1,10,3000);
    resumed.restore(saved);
    assert.deepEqual(progress(resumed),progress(original),"restoring twice must not add EXP");
    for(const run of [original,resumed]) run.charExp.kill(1,20,37);
    assert.deepEqual(progress(resumed),progress(original),"next kill adds EXP once");
  } finally {
    original.destroy();
    resumed.destroy();
  }
}
verifyExpeditionJobResume();

// Optional soak mode repeats the 600-second save / restore / win sequence.
// The standard full run still performs its own independent catalog and map checks.
if(process.env.SURVIVOR_SOAK_RUNS){
  const runs=Number(process.env.SURVIVOR_SOAK_RUNS);
  assert.ok(Number.isSafeInteger(runs)&&runs>0&&runs<=100);
  assert.equal(typeof global.gc,"function","Soak mode requires node --expose-gc");
  for(let i=1;i<=runs;i++){
    const result=verifySoloExpedition();
    global.gc();
    console.log("SOAK",i,result.wonAt,Math.round(process.memoryUsage().heapUsed/1024/1024*10)/10);
  }
}

verifyPrizeTriggers(q,app,events);
verifyPrizeCombat(q,app,events,loadExpeditionMap(q.pt.prontera.map));
// Focused built-client regression: keep real loadout, card, combat and reward
// assertions above; do not report unexecuted skill or expedition matrices as passed.
if (process.env.SURVIVOR_BUILT_SCOPE === "core") {
  const summary = ["建置後核心回歸通過：裝備、卡片、基礎戰鬥及直接獎勵"];
  const pending = ["全技能引擎矩陣與完整遠征未執行"];
  console.log([...summary, ...pending].join("\n"));
  if (process.argv[3]) writeFileSync(process.argv[3], JSON.stringify({
    scope: "core", automatedPassed: true, summary, pending, skills: []
  }, null, 2) + "\n");
  process.exit(0);
}


function loadExpeditionMap(mapName) {
  const stageMap = json(manifest.maps[mapName]);
  return {...stageMap, name: mapName, ambient: null,
    warps: stageMap.warps ?? [], lights: stageMap.lights ?? [], fires: stageMap.fires ?? [],
    walk: {w: stageMap.collision.w, h: stageMap.collision.h,
      mask: new Uint8Array(readCollision(mapName,stageMap.collision.file))},
  };
}

function verifyRunHp(){
  const c={...q.survivorPreviewCharacter("swordsman"),level:99};
  const game=new q.Is(app,q.Oc(c),{},q.yg(c),events,"prontera");
  try{
    const apply=game.runItems.apply.bind(game.runItems);
    const damage=()=>["ro_dk_dragonic_breath","ro_lg_rageburst","ro_abc_deft_stab"].map(id=>
      q.upperProfile(game,q.survivorRenewal[id],10).ratio).concat(q.upperBreath(game,10));
    for(const buff of [false,true]){
      game.level=1;
      game.runItems.apply=apply;
      if(buff)game.survivorRenewalBuffs=new Map([["ro_lk_berserk",{until:Infinity,
        apply:s=>q.survivorModifyHp(s,hp=>hp*3)}]]);
      game.recomputeStats();
      const base=game.stats.maxHp;
      game.hp=base;
      const full=damage();
      game.hp=Math.round(base/2);
      const half=damage();
      assert.ok(full[1]<half[1]&&full[3]>half[3],JSON.stringify({base,full,half}));
      for(const [level,items] of [[201,[]],[1,["p_hp"]],[1,["e_hp"]],[1,["g_life"]],[1,["g_bulwark"]],
          [201,["e_hp","p_hp","g_life","g_bulwark"]]]){
        game.level=level;
        game.runItems.apply=s=>{
          apply(s);
          for(const id of items)q.Rs[id].apply(s,id==="p_hp"?.5:100);
        };
        game.recomputeStats();
        assert.ok(game.stats.maxHp>base,items.join(","));
        if(!items.length)assert.ok(Math.abs(game.stats.maxHp-base*2)<=1);
        assert.equal(game.stats.ext.skillMaxHp,base);
        game.hp=game.stats.maxHp;
        assert.deepEqual(damage(),full);
        game.hp=game.stats.maxHp/2;
        assert.equal(q.survivorSkillCurrentHp(game),Math.round(base/2));
        assert.deepEqual(damage(),half);
        const target=passiveTarget(game);
        game.hp=game.stats.maxHp;
        game.highSacrifice={left:1,rank:5};
        game.damageEnemy(target,100,{src:game.basicAttack,final:true,element:"neutral"});
        assert.equal(game.stats.maxHp-game.hp,Math.floor(game.stats.maxHp*.09));
        assert.equal(target.maxHp-target.hp,100+Math.floor(Math.floor(base*.09)*1.4));
      }
    }
    console.log("RUN_HP_OK");
  }finally{game.destroy()}
}

function verifyChestPool(){
  assert.equal(q.f7,.01);
  const c=q.survivorPreviewCharacter("swordsman");
  const game=new q.Is(app,q.Oc(c),{},q.yg(c),events,"prontera");
  const all=Object.fromEntries(Object.keys(q.Rs).map(id=>[id,{banned:true,cap:null}]));
  const prefs={skillRules:{},priorities:{},chestRules:{[game.classDef.id]:all},chestPriorities:{}};
  const candidate=game.rollChest().find(card=>q.Rs[card.item]);
  try{
    q.setChestUi({preferences:prefs});
    const basic=game.weapons.find(w=>w.id===game.basicAttack);
    const cd={id:basic.id,rank:2,upgrade:{aspect:"cd"}};
    const dmg={...cd,upgrade:{aspect:"dmg"}};
    const oldHaste=game.stats.haste;
    const hasteIds=["p_cd","b_cd"];
    for(const id of hasteIds)all[id]={cap:null,star:true};
    game.stats.haste=2.5;
    assert.equal(q.survivorChooseLevelCard(game,[cd,dmg]),dmg);
    assert.deepEqual(game.rollChest(),[]);
    for(const item of hasteIds){
      assert.equal(q.survivorChooseChestCard(game,[{item,slot:q.Rs[item].slot}]),null);
      assert.equal(game.banishedItems.has(item),false);
    }
    const skill=game.configureWeapon(q.we.magnum.create());
    game.weapons.push(skill);
    assert.ok(q.survivorAllowsPaceCard(game,skill));
    assert.ok(game.rollChest().some(c=>hasteIds.includes(c.item)));
    assert.equal(q.survivorChooseLevelCard(game,[cd,dmg]),dmg);
    const independent=skill.finalCooldown(game);
    skill.up.cd=.5;
    assert.equal(q.survivorAllowsPaceCard(game,skill),false);
    assert.deepEqual(game.rollChest(),[]);
    assert.equal(skill.finalCooldown(game),independent);
    game.weapons.pop();
    game.stats.haste=oldHaste;
    assert.ok(game.rollChest().length);
    for(const id of hasteIds)all[id]={banned:true,cap:null};
    assert.deepEqual(game.rollChest(),[]);
    all[candidate.item]={cap:2,star:true};
    for(let rank=1;rank<=2;rank++){
      const cards=game.rollChest();
      assert.equal(cards.length,1);
      assert.equal(cards[0].item,candidate.item);
      assert.equal(q.survivorChooseChestCard(game,cards),cards[0]);
      game.runItems.choose(cards[0]);
      assert.equal(game.runItems.slots.get(candidate.slot).vals.length,rank);
    }
    assert.deepEqual(game.rollChest(),[]);
    assert.equal(game.rerollChestCard(candidate),null);
    assert.equal(q.survivorChooseChestCard(game,[candidate]),null);
    game.openingCost=0;
    game.chooseChest(candidate);
    assert.equal(game.runItems.slots.get(candidate.slot).vals.length,2);
    game.bankedChests=[50];game.chestsOpened=3;game.zeny=100;game.expNext=1e6;
    game.survivorEarnedZeny=150;
    game.nextBanked();
    assert.equal(q.runZenyIncome(game),150);
    assert.equal(game.zeny,150);
    assert.equal(game.chestsOpened,2);
    console.log("CHEST_LIMIT_OK",Object.keys(all).length);
  }finally{q.setChestUi(null);game.destroy()}
}

function verifySameSkillHand(){
  const c=q.survivorPreviewCharacter("swordsman");
  const game=new q.Is(app,q.Oc(c),{},{...q.yg(c),survivorAttackRanks:{magnum:10}},events,"prontera");
  const id="magnum",job=game.classDef.id;
  const rules={[id]:{cap:null,aspects:["area","dmg"]}};
  const prefs={skillRules:{[job]:rules},priorities:{[job]:[id]}};
  try{
    q.setChestUi({preferences:prefs});
    assert.equal(game.skillLevel(id),1);
    const weapon=game.weapons.find(w=>w.id===id);
    game.banished.add(game.basicAttack);
    for(const card of game.freshChoices())game.banished.add(card.id);
    const rank=weapon.rank;
    const check=hand=>{
      assert.equal(hand.length,3);
      assert.ok(hand.every(c=>c.id===id&&!c.isNew&&c.rank===rank+1));
      assert.equal(new Set(hand.map(c=>c.upgrade.aspect)).size,3);
    };
    for(let i=0;i<50;i++)check(game.rollChoices());
    const hand=game.rollChoices();
    check(game.rerollDeck(hand));
    const rerolled=game.rerollCard(hand[0],hand);
    assert.ok(rerolled);
    check([rerolled,...hand.slice(1)]);
    assert.equal(game.upBanned.size,0,"drawing must not ban future cards");
    assert.deepEqual(game.rollChoices(()=>false),[]);
    assert.equal(weapon.rank,rank);
    const parts=c=>c.upgrade.parts??[c.upgrade];
    const priority=hand[2].upgrade.aspect;
    rules[id].aspects=[priority];
    const chosen=q.survivorChooseLevelCard(game,hand);
    assert.ok(parts(chosen).some(p=>p.aspect===priority));
    game.pendingLevelUps=1;
    game.choose(chosen);
    assert.equal(weapon.rank,rank+1);
    const next=game.rollChoices();
    const single={...next[0],rarity:0};
    next[0]=single;
    const blocked=single.upgrade.aspect;
    const replacement=game.banishUpgrade(single,next);
    assert.ok(replacement);
    assert.ok(!parts(replacement).some(p=>p.aspect===blocked));
    for(const option of game.rollChoices())assert.ok(!parts(option).some(p=>p.aspect===blocked));
    next[0]=replacement;
    game.banished.delete(game.basicAttack);
    game.banishCard(next[0],next);
    assert.equal(next.length,3);
    assert.ok(next.every(card=>card.id!==id));
    assert.equal(game.rollChoices(card=>card.id===game.basicAttack).length,3);
    console.log("SAME_SKILL_HAND_OK",id,hand.map(c=>c.upgrade.aspect));
  }finally{q.setChestUi(null);game.destroy()}
}
verifySameSkillHand();

function verifyCastSettings(){
  const c=q.survivorPreviewCharacter("swordsman");c.level=99;
  const create=()=>new q.Is(app,q.Oc(c),{},{...q.yg(c),survivorAttackRanks:{bash:10,magnum:10},
    survivorCastRules:{basic:{priority:3,interval:1.2},bash:{priority:2,interval:4.5},magnum:{priority:1,interval:8}},
    survivorExpeditionVersion:1,survivorExpedition:{sourceId:"moc_pryd06",finalId:"amon_ra"}},events,"pyramid");
  const game=create();
  const boss=game.spawnBoss("amon_ra",game.player.x+40,game.player.y);
  game.spawnHold=true;game.god=true;game.expNext=1e12;
  for(const id of ["bash","magnum"])assert.equal(game.skillLevel(id),1);
  const casts=[],commit=game.survivorCommitAttack;
  game.survivorCommitAttack=w=>{casts.push([w.id,game.time]);commit(w)};
  game.weapons.forEach(w=>w.timer=0);
  for(let i=0;i<900;i++){
    boss.x=game.player.x+40;boss.y=game.player.y;boss.hp=boss.maxHp;
    game.tick(1/30);
  }
  assert.deepEqual(casts.slice(0,3).map(([id])=>id),["magnum","bash",game.basicAttack]);
  for(const [key,rule] of Object.entries(game.loadout.survivorCastRules)){
    const id=key==="basic"?game.basicAttack:key;
    const times=casts.filter(([key])=>key===id).map(([,t])=>t);
    assert.ok(times.length>=3,id);
    for(let i=1;i<times.length;i++)assert.ok(times[i]-times[i-1]>=rule.interval-1e-9,id);
    const weapon=game.weapons.find(w=>w.id===id);
    const rows=new Map(q.survivorTimingRows(game,weapon));
    assert.equal(rows.get("施放優先"),rule.priority);
    assert.ok(q.survivorReadyClock(game,weapon).left>=times.at(-1)+rule.interval-game.time);
  }
  const saved=JSON.parse(JSON.stringify(game.snapshot()));
  assert.deepEqual(saved.survivorLastCast,game.survivorLastCast);
  const resumed=create();
  resumed.restore({...saved,difficulty:{...saved.difficulty,bossUp:1,revenge:1,totem:1,caster:1}});
  assert.deepEqual(resumed.survivorLastCast,saved.survivorLastCast);
  assert.equal(resumed.survivorCanAttack({id:"bash"}),false);
  assert.equal(resumed.t3Loot,false);
  assert.equal(resumed.t3n,0);
  for(const flag of ["bossUp","revenge","totem","caster"])assert.equal(resumed.difficulty[flag],0);
  console.log("CAST_RULES_AND_LEGACY_FLAGS_OK");
  resumed.destroy();game.destroy();
}

function verifyBasicAttackRotation(){
  for(const [job,skills] of [["swordsman",["bash"]],["mage",["soul_strike"]],["archer",["double_strafe"]],["merchant",["mammonite"]],["dancer",[]],["bard",[]]]){
    const c=q.survivorPreviewCharacter(job,skills);c.level=99;
    const load=q.yg(c);load.survivorAttackRanks=Object.fromEntries(skills.map(id=>[id,10]));load.learned=skills;
    const game=new q.Is(app,q.Oc(c),{},{...load,survivorExpeditionVersion:1,survivorExpedition:{sourceId:"moc_pryd06",finalId:"amon_ra"}},events,"pyramid");
    const boss=game.spawnBoss("amon_ra",game.player.x+40,game.player.y);
    game.spawnHold=true;game.god=true;game.expNext=1e12;
    for(const id of skills)if(!game.weapons.some(w=>w.id===id))game.addWeapon(id,false);
    const counts={};const commit=game.survivorCommitAttack;
    game.survivorCommitAttack=w=>{counts[w.id]=(counts[w.id]??0)+1;commit(w)};
    for(let i=0;i<30*(job==="mage"?45:30);i++){boss.x=game.player.x+40;boss.y=game.player.y;boss.hp=boss.maxHp;game.tick(1/30)}
    assert.ok(counts[game.basicAttack]>=5,job+" basic attack starved");
    for(const skill of skills)assert.ok(counts[skill]>=5,job+" active skill starved");
    console.log("AUTO_ATTACK_OK",job,counts);
    game.destroy();
  }
}

// Compare actual HP loss with a maximized Amon Ra roll and fixed skill hits.
function verifyIncomingHp(){
  const c=q.survivorPreviewCharacter("mage");c.level=99;c.stats.int=80;
  const game=new q.Is(app,q.Oc(c),{},{...q.yg(c),survivorExpeditionVersion:1,survivorExpedition:{sourceId:"moc_pryd06",finalId:"amon_ra"}},events,"pyramid");
  const boss=game.spawnBoss("amon_ra",game.player.x+40,game.player.y);
  game.god=false;game.time=600;game.script.survivorSourcePlan={};game.mobDmg=1;
  game.stats.maxHp=1000000;game.stats.damageReduction=0;
  boss.survivorMvpMaximize=true;
  const ext=game.stats.ext;
  ext.renewalDerived={...ext.renewalDerived,complete:true,perfectFleeTenths:0,flee:0,hardDef:0,softDef:0,hardMdef:0,softMdef:0};
  ext.renewalLoadout={defenseElement:"Neutral",defenseElementLevel:1};
  const take=(kind="normal",ranged=false,element="neutral")=>{
    game.hp=1000000;
    game.hurtPlayer(1000,boss,false,element,kind==="normal",ranged,kind==="magic",kind);
    return 1000000-game.hp;
  };
  let melee=0,ranged=0,passive=0;
  // Exercise catalog-only records without changing the playable monster list.
  const mapped=new Set(Object.values(q.survivorMonsterMapping));
  const fixtures=Object.keys(q.survivorMonsterCatalog).filter(key=>!mapped.has(Number(key))).map(key=>"audit_"+key);
  for(const id of fixtures)q.survivorMonsterMapping[id]=Number(id.slice(6));
  try{
    for(const [id,key] of Object.entries(q.survivorMonsterMapping)){
      const m=q.survivorMonsterCatalog[key];
      if(m.Modes?.Mvp)continue;
      const enemy={def:{id,radius:12},survivorMvpMaximize:true};
      if([6,10].includes(m.Ai))assert.equal(q.survivorMonsterMoveSpeed(enemy,0),0,id);
      if(m.Ai===6||!m.AttackRange){
        assert.equal(q.survivorMonsterRange(enemy),0,id);
        passive++;
        continue;
      }
      const far=m.AttackRange>3;
      far?ranged++:melee++;
      assert.equal(q.survivorMonsterRange(enemy),12+32*m.AttackRange,id);
      assert.equal(q.survivorMonsterInterval(game,enemy),m.AttackDelay/1000,id);
      // D-site bounds include status ATK and preserve rounding unavailable in the scalar.
      const raw=m.DivineAttack?m.DivineAttack[1]-1:m.Str+m.Level+Math.max(Math.floor(m.Attack*80/100),Math.floor(m.Attack*120/100)-1);
      for(const [seconds,scale] of [[0,.5],[300,.85],[600,1.2]]){
        q.survivorApplyMonsterSpawnStats({time:seconds,scriptSecs:()=>seconds,mobHp:1,mobDmg:1,
          script:{survivorExpeditionVersion:1,survivorSourcePlan:{final:{id:"amon_ra"}}}},enemy);
        assert.equal(enemy.maxHp,Math.round(m.Hp*scale),id+" HP at "+seconds);
        const expected=Math.max(1,Math.round(raw*scale));
        for(const coat of [false,true]){
          game.survivorEnergyCoatUntil=coat?620:0;
          game.hp=1000000;
          game.hurtPlayer(enemy.damage,enemy,false,undefined,true,far);
          assert.equal(1000000-game.hp,Math.max(1,Math.trunc(expected*(coat?.82:1))),id+" at "+seconds+" coat "+coat);
        }
      }
    }
  }finally{
    for(const id of fixtures)delete q.survivorMonsterMapping[id];
  }
  assert.equal(melee+ranged+passive,732);
  assert.ok(melee>0&&ranged>0);
  console.log("ORDINARY_HP_OK",{melee,ranged,passive});
  game.survivorEnergyCoatUntil=0;
  assert.equal(take(),2662);
  {
    // The actual incoming damage path, including the damage callback used by drain skills.
    const hit=(n,kind="weapon",fixed=false)=>{
      const hp=game.hp;
      let reported;
      game.hurtPlayer(n,boss,fixed,"neutral",false,false,false,kind,false,v=>{reported=v});
      assert.equal(reported,hp-game.hp);
      return hp-game.hp;
    };
    game.hp=game.stats.maxHp=100000;
    assert.equal(hit(70000),70000);
    const armor={itemId:2302,uid:"sara-test",quality:2,refine:0,cards:[null]};
    c.inventory=[armor];c.equipped={};c.cards={4610:1};
    q.X5(c,armor.uid,q.Ae[2302].slot);
    assert.equal(q.vb(c,armor.uid,0,4610),null);
    ext.renewalLoadout.cardSpecial=q.K5(c).ext.renewalLoadout.cardSpecial;
    assert.equal(ext.renewalLoadout.cardSpecial.damageCapPercent,40);
    for(const kind of ["weapon","singleMagic","magic"]){
      for(const n of [39999,40000,40001,300000]){
        game.hp=100000;
        assert.equal(hit(n,kind),Math.min(n,40000),kind+" "+n);
      }
    }
    game.hp=100000;
    assert.equal(hit(300000,"misc",true),40000);
    assert.equal(hit(300000),40000);
    assert.equal(game.hp,20000);
    game.hp=100000;
    game.survivorEnergyCoatUntil=620;
    assert.equal(hit(45000,"singleMagic"),36900);
    game.survivorEnergyCoatUntil=0;
    game.hp=game.stats.maxHp=123457;
    assert.equal(hit(300000),49382);
    q.Xu(c,armor.uid,0);
    ext.renewalLoadout.cardSpecial=q.K5(c).ext.renewalLoadout.cardSpecial;
    assert.equal(hit(60000),60000);
    game.hp=game.stats.maxHp=1000000;
    console.log("SARA_HP_OK", "physical, magic, fixed, consecutive hits, reductions, rounding, removal");
  }
  const lunatic={def:{id:"lunatic"}};
  ext.renewalLoadout.affinityRates={magicResistSize:{small:3}};
  assert.equal(q.survivorIncomingAffinity(game,lunatic,"neutral",false,true),.97);
  assert.equal(q.survivorIncomingAffinity(game,lunatic,"neutral",true,false),1);
  assert.equal(q.survivorIncomingAffinity(game,lunatic,"neutral",false,false),1);
  for(const magic of [false,true]){
    const key=magic?"magicResistTargetElement":"physicalResistTargetElement";
    const rates=ext.renewalLoadout.affinityRates={[key]:{fire:10},resistTargetElement:{fire:5}};
    const fire={def:{id:"ch2_flameanima"}};
    assert.equal(q.survivorIncomingAffinity(game,fire,"neutral",!magic,magic),.85);
    assert.equal(q.survivorIncomingAffinity(game,fire,"neutral",magic,!magic),.95);
    assert.equal(q.survivorIncomingAffinity(game,lunatic,"fire",!magic,magic),1);
    assert.equal(rates.resistTargetElement.fire,5);
  }
  ext.renewalLoadout.affinityRates={physicalResistClass:{normal:10}};
  assert.equal(q.survivorIncomingAffinity(game,lunatic,"neutral",true,false),.9);
  assert.equal(q.survivorIncomingAffinity(game,lunatic,"neutral",false,true),1);
  ext.renewalLoadout.affinityRates={physicalResistElement:{all:30}};
  assert.equal(q.survivorIncomingAffinity(game,lunatic,"fire",true,false),.7);
  assert.equal(q.survivorIncomingAffinity(game,lunatic,"fire",false,true),1);
  // Morbang checks the attacker's innate element independently of the hit.
  ext.renewalLoadout.affinityRates={resistTargetElement:{fire:15},resistRace:{formless:15},resistSize:{medium:15,large:15}};
  for(const magic of [true,false]){
    const incoming=(id,element)=>q.survivorIncomingAffinity(game,{def:{id}},element,!magic,magic);
    assert.ok(Math.abs(incoming("ch2_flameanima","neutral")-.85**3)<1e-9);
    assert.ok(Math.abs(incoming("ch2_frost_morbang","fire")-.85**2)<1e-9);
    assert.equal(incoming("lunatic","fire"),1);
  }
  delete ext.renewalLoadout.affinityRates;
  game.survivorEnergyCoatUntil=620;
  assert.equal(take(),2182);
  assert.equal(take("normal",true),2182);
  assert.equal(take("singleMagic"),820);
  assert.equal(take("magic"),1000);
  game.survivorEnergyCoatUntil=0;
  game.survivorRenewalBuffs=new Map([["ro_mo_steelbody",{until:620}]]);
  assert.equal(take(),266);
  assert.equal(take("weapon"),100);
  game.survivorRenewalBuffs.clear();
  ext.renewalLoadout.damageRates={meleeResistance:20,rangedResistance:30};
  assert.equal(take(),2129);
  assert.equal(take("normal",true),1863);
  ext.renewalLoadout.damageRates={};
  Object.assign(ext.renewalDerived,{hardDef:400,softDef:50,hardMdef:100,softMdef:30});
  assert.equal(take("weapon"),500);
  assert.equal(take("singleMagic"),520);
  ext.renewalLoadout.defenseElement="Earth";
  assert.equal(take("magic",false,"fire"),795);
  ext.renewalLoadout.cardSpecial={magicImmunity:100};
  assert.equal(take("singleMagic"),0);
  game.destroy();
  console.log("INCOMING_HP_OK");
}

function verifyMvpRecovery(game,boss,create){
  if(boss.def.id==="amon_ra"){verifyIncomingHp();verifyBasicAttackRotation();verifyCastSettings();}
  const id=boss.def.id,delay=id==="amon_ra"?10:5;
  const choose=q.RenewalMvpScheduler.prototype.choose;
  let resumed;
  try{
    // Isolate Heal without bypassing the actual HP, cooldown or usage checks.
    q.RenewalMvpScheduler.prototype.choose=function(time,context){
      return choose.call(this,time,{...context,inRange:row=>row.key==="AL_HEAL"&&context.inRange(row)},()=>0);
    };
    // The preceding snapshot check reserved a skill. Start the healing
    // timeline at its recovery boundary without clearing the saved timer.
    const offset=Math.max(0,(boss.survivorTemplateTimers?.next??0)-600);
    const update=(g,e,time)=>{
      g.time=time+offset;
      e.x=g.player.x+320;e.y=g.player.y;
      g.bossBrains.get(e).update(g);
    };
    const start=boss.hp=Math.floor(boss.maxHp*.2);
    update(game,boss,600);
    assert.equal(boss.survivorHeal.casts,1,id);
    const checkpoint=JSON.parse(JSON.stringify(game.snapshot()));
    resumed=create();
    resumed.restore(checkpoint);
    const e=resumed.bosses[0];
    update(resumed,e,601);
    assert.equal(e.hp,start,id+" full warning");
    update(resumed,e,603);
    assert.equal(e.hp,start+9999,id+" restore mid-cast");
    update(resumed,e,604);
    assert.equal(e.survivorHeal.casts,1,id+" restored cooldown");
    for(let i=1;i<=8;i++){
      update(resumed,e,600+i*delay);
      update(resumed,e,603+i*delay);
    }
    assert.equal(e.survivorHeal.casts,3,id);
    assert.equal(e.hp,start+29997,id+" maximum direct healing");
    const spent=resumed.snapshot();
    resumed.destroy();resumed=create();resumed.restore(spent);
    const restored=resumed.bosses[0];
    update(resumed,restored,900);update(resumed,restored,901);
    assert.equal(restored.hp,start+29997,id+" restore cannot refill casts");
    assert.equal(restored.survivorHeal.casts,3);
    console.log("HEAL_CAP_OK",id,delay,restored.hp-start);
  }finally{
    q.RenewalMvpScheduler.prototype.choose=choose;
    resumed?.destroy();
  }
}

// Accelerate the spawn clock independently of combat. Retire sampled enemies
// to keep the population cap from suppressing the next scheduled event.
function verifySourceSchedule(game,map){
  const ids=new Set(map.monsters.map(m=>m.id));
  const seen=new Set(), waves={hordes:0,elites:0,ordinary:0};
  const check=enemy=>{
    const id=enemy.def.id,tag=map.id+"/"+id+" @"+game.time;
    assert.ok(ids.has(id)&&!enemy.def.boss,tag);
    assert.ok(Number.isFinite(enemy.x)&&Number.isFinite(enemy.y),tag);
    const mob=q.survivorOriginalMonster(enemy);
    const growth=(50+70*(game.time/600))/100;
    assert.equal(enemy.hp,Math.max(1,Math.round(mob.Hp*game.mobHp*growth*(enemy.elite?5:1))),tag);
    const atk=mob.DivineAttack?Math.floor((mob.DivineAttack[0]+mob.DivineAttack[1])/2)
      :mob.Level+mob.Str+Math.floor((Math.floor(mob.Attack*.8)+Math.floor(mob.Attack*1.2))/2);
    assert.equal(enemy.damage,Math.max(1,Math.round(atk*game.mobDmg*growth)),tag);
    assert.equal(q.survivorMonsterMoveSpeed(enemy,game.time),[6,10].includes(mob.Ai)?0:32000/mob.WalkSpeed,tag);
    if(areas[map.id]?.hard&&!seen.has(id)){
      const hp=enemy.hp;
      game.damageEnemy(enemy,10009,{src:game.basicAttack,element:"neutral",final:true});
      assert.equal(hp-enemy.hp,areas[map.id]?.bioCard?1:areas[map.id]?.reduction===99?100:1000,tag);
    }
    seen.add(id);
  };
  const retire=()=>{
    for(const enemy of game.enemies)game.entityLayer.removeChild(enemy.view);
    game.enemies.length=0;
  };
  let announcements=0;
  game.events=Object.assign(Object.create(events),{onAnnounce:()=>announcements++});
  const firstHorde=game.nextHordeAt,firstElite=game.nextEliteAt;
  assert.ok(firstHorde>0&&firstHorde<600&&firstElite>0&&firstElite<600,map.id);
  for(let t=0;t<600;t++){
    game.time=t;
    const due=game.nextHordeAt<=t;
    const before=game.nextEliteAt,previous=announcements;
    game.spawn(1);
    assert.equal(game.bosses.length,0,map.id);
    if(due){
      assert.ok(game.nextHordeAt>t,map.id);
      assert.ok(announcements>previous&&game.enemies.length>0,map.id+" missing horde at "+t);
      waves.hordes++;
    }
    if(game.nextEliteAt>before){
      assert.ok(game.enemies.some(e=>e.elite),map.id);
      waves.elites++;
    }
    for(const enemy of game.enemies)check(enemy);
    waves.ordinary+=game.enemies.length;
    retire();
  }
  assert.ok(waves.ordinary&&waves.elites&&waves.hordes, map.id+JSON.stringify(waves));
  waves.natural=seen.size;
  // A low-weight species need not roll in one run. Exercise its spawn path too.
  for(const id of ids)if(!seen.has(id)){
    const enemy=game.spawnEnemy(id,game.mobHp,false,{x:game.player.x,y:game.player.y});
    assert.ok(enemy,map.id+"/"+id);
    check(enemy);
  }
  retire();
  waves.species=seen.size;
  return waves;
}

function verifyExpeditionFinales() {
  function checkDamage(game,enemy,expected){
    const target=Object.assign(Object.create(Object.getPrototypeOf(enemy)),enemy,{hp:1e8,maxHp:1e8,hiddenUntil:0});
    for(const src of [game.basicAttack,"bash","firebolt","sword_dance"]){
      const hp=target.hp,ledger=game.mvpDealt;
      if(src==="sword_dance")game.procDamage(target,10009,src,"追擊",16777215);
      else game.damageEnemy(target,10009,{src,element:"neutral",final:true});
      assert.equal(hp-target.hp,expected,target.def.id+" "+src);
      if(target.def.boss==="mvp")assert.equal(game.mvpDealt-ledger,expected,target.def.id+" ledger "+src);
    }
    game.mvpDealt-=target.def.boss==="mvp"?4*expected:0;
  }
  for(const sourceId of ["prt_sewb4","jor_tmple1","jor_tmple2","mjo_wst01"]){
    const mob={def:{id:"poring"},hp:10000,maxHp:10000};
    let tick,logged;
    const battle={time:0,script:{survivorExpedition:{sourceId}},schedule:(_,fn)=>tick=fn,logDamage:(_,part,n)=>logged=n};
    assert.ok(q.survivorGunBleeding(battle,mob,10,10,()=>0));
    battle.time=10;
    tick();
    assert.equal(10000-mob.hp,sourceId==="prt_sewb4"?200:20,sourceId);
    assert.equal(logged,10000-mob.hp);
  }
  const testedMaps=new Set(),verifiedRaids=new Set();
  const outcomes = [];
  const character = q.OI("mage", true);
  assert.ok(!source.includes("new WebSocket(") && !source.includes("api/environment"));
  for(const id of ["jeweler","festival","postman","presets","tower"])
    assert.ok(!source.includes('ce.addNpc("'+id+'"'));
  assert.doesNotMatch(readFileSync(new URL("index.html",output),"utf8"),/id="(?:story|stg-story|stg-skip)"/);
  assert.ok(q.We.every(stage=>!stage.story&&!stage.storyOnly));
  assert.ok(!source.includes('qe(d("Continuará...")')&&source.includes("survivorSettle(r,i,e,a)"));
  const mvpMaps=JSON.parse(readFileSync(new URL("./survivor-mvp-locations.json",import.meta.url)));
  const seenMvps={};
  const audited=new Set();
  function checkBrain(game,boss){
    const original=q.survivorOriginalMonster(boss);
    assert.ok(original?.Modes?.Mvp,boss.def.id);
    assert.equal(game.bossBrains.get(boss).renewalId,original.Id,boss.def.id);
    const rows=q.survivorMvpRows[original.Id].filter(row=>!row.policy.startsWith("disabled"));
    assert.ok(rows.length>0,boss.def.id);
    assert.ok(rows.every(r=>!["NPC_ALLHEAL","PR_SANCTUARY","PR_KYRIE","CR_AUTOGUARD","CR_REFLECTSHIELD"].includes(r.key)));
    assert.equal(rows.some(r=>r.key==="AL_HEAL"),[1190,1511,1649,1779,1874,2165,2235,2238,3741,3758,20118,20273,20277,20520,20934,21395].includes(original.Id));
    audited.add(original.Id);
  }
  for(const id of ["goblin_camp","goblin_throne","prt_castle","sunken_story"]){
    assert.equal(q.pt[id],undefined);
    assert.ok(!q.We.some(row=>row.id===id));
  }
  for (const [stage, original] of Object.entries(q.pt)) {
    if (!q.supportsTimedSoloExpedition(original)) continue;
    const index=q.We.findIndex(entry=>entry.id===stage);
    assert.ok(index>=0,stage+" must have an entry in the map list");
    const gate=q.Ym(character,index,0);
    assert.ok(gate.unlocked && !gate.closed && gate.gsOk && gate.jobOk && gate.mvpOk && gate.storyOk,
      stage+" must be available to a fresh character with zero gear score");
    const mapName = original.map;
    const originalMap = q.re.maps.get(mapName);
    const sources=q.survivorReadyMaps(stage);
    const released=JSON.parse(readFileSync(new URL("./survivor-region-release.json",import.meta.url))).regions[stage];
    assert.ok(released?.length);
    assert.deepEqual(sources.map(s=>s.id),released);
    const overview=q.survivorStageInfo(stage);
    assert.deepEqual(overview.named.filter(row=>row.kind==="mvp").map(row=>row.id),sources.flatMap(map=>map.mvps));
    for(const map of sources){
      const row=wiki.maps[stage+"-"+map.id];
      const pool=new Set(map.monsters.filter(m=>m.weight>0&&!q.survivorWaveDef({script:{survivorSourcePlan:{sourceId:map.id}}},m.id).boss).map(m=>q.survivorMonsterMapping[m.id]));
      if(map.id==="hem_fild")assert.equal(pool.size,1,"Only the card-bearing frog is available");
      else assert.ok(pool.size>=2,map.id+" needs two distinct positive-weight spawns");
      if(["mu_fild02","mu_fild03","mu_dun01","mu_dun02","deadroot","rgs_dun1","moc_akhet","jor_tmple1","jor_tmple2","clock_01","jor_back3","jor_dun01","jor_dun02","jor_back4","jor_raise1","jor_back5","jor_back6","jor_root1","jor_root2","jor_maze","jor_ab01","jor_twice","jor_root3","mjo_wst01","tur_d03_i","tur_d04_i","abbey03","lhz_dun03","iz_d04_i"].includes(map.id)){
        const regular=new Set(map.monsters.filter(m=>m.weight>0&&!q.Xe[m.id].boss&&q.survivorMonsterCatalog[q.survivorMonsterMapping[m.id]].Class==="Normal").map(m=>q.survivorMonsterMapping[m.id]));
        assert.ok(regular.size>=2,map.id+" must have two distinct regular monsters");
      }
      for(const [mid,count] of Object.entries(divinePride.maps[map.id]??{})){
        const actual=map.monsters.find(m=>q.survivorMonsterMapping[m.id]===Number(mid));
        if(actual)assert.equal(actual.weight,count,map.id+"/"+mid);
        else assert.ok([...map.bosses,...map.mvps].some(id=>q.survivorMonsterMapping[id]===Number(mid)),map.id+"/"+mid);
        const mob=Object.values(wiki.mobs).find(m=>m.num===Number(mid));
        assert.equal(mob.drops.some(drop=>drop.type==="cards"&&drop.rate>0),![1078, 1079, 1080, 1081, 1082, 1083, 1084, 1085, 1185, 2481, 1289, 1738, 1789, 1917, 1918, 1919, 1920, 2281, 2282, 2283, 2284, 2285, 2286, 2287, 2314, 2404, 2405, 2415, 2416, 2417, 2421, 2422, 2423, 2441, 2442, 2477, 2478, 2479, 3026, 3153, 3154, 3155, 3156, 3795, 20600, 20630, 20637].includes(Number(mid))&&!map.id.startsWith("ch1zero"),mid);
      }
      assert.deepEqual(row.normal,map.monsters.map(m=>m.id));
      assert.deepEqual(row.finals,q.sourceMapFinalCandidates(map));
      for(const id of map.mvps){
        assert.equal(q.Xe[id].boss,"mvp");
        assert.ok(mvpMaps[map.id].includes(id));
        (seenMvps[map.id]??=[]).push(id);
      }
    }
    const cases = [...(areas[stage]?[]:[1,2,3,4]),...sources.flatMap(map=>q.sourceMapFinalCandidates(map).map(final=>({map,final})))];
    try {
      q.re.maps.set(mapName, loadExpeditionMap(mapName));
      for(const zone of ["runeField","runeVault"]){
        const route=q.runeRoute(zone);
        if(!sources.some(m=>m.id===route.sourceId))continue;
        const options={sourceId:route.sourceId,finalId:route.bosses.at(-1),raid:true,customRaid:true,runeZone:zone};
        const start=()=>new q.Is(app,q.Oc(character),{},{...q.yg(character),survivorExpeditionVersion:1,survivorExpedition:options},events,stage);
        let g=start();
        try{
          const bless=()=>{
            g.runItems.choose({slot:"blessing",item:"b_plenty",quality:4,value:1/9,refine:0});
            g.recomputeStats();
          };
          if(zone==="runeField"){
            const kill=()=>g.killEnemy(g.spawnEnemy("poring",1,false,{x:g.player.x+24,y:g.player.y}));
            g.time=300;kill();kill();
            assert.equal(q.runZenyIncome(g),750000);
            bless();
            g.time=600;kill();
            assert.equal(q.runZenyIncome(g),1650000);
            g.time=720;kill();
            assert.equal(q.runZenyIncome(g),1650000);
          }else{
            for(const [i,id] of route.bosses.entries()){
              g.spawn(0);g.spawn(0);
              const target=g.bosses[0];
              assert.equal(target.def.id,id);
              if(i===1)bless();
              g.killEnemy(target);g.killEnemy(target);
              assert.equal(q.runZenyIncome(g),[500000,1100000,1700000][i]);
              g.tick(1/30);
            }
          }
          assert.equal(g.runLoot.length+g.runCards.length,0);
          console.log("RUNE_ZENY_OK",zone,q.runZenyIncome(g));
        }finally{g.destroy()}
      }
      if(sources.some(m=>m.id==="thor_v03")){
        const route=q.gauntletRaid(),wins=[];
        assert.equal(route.bosses.length,15);
        assert.equal(new Set(route.bosses).size,15);
        assert.ok(!q.survivorRaids.some(r=>r.custom));
        const options={sourceId:route.sourceId,finalId:route.bosses.at(-1),raid:true,customRaid:true};
        // Same 285 character and +12 grade A dagger as the medal preview browser test.
        const chaser={...paceCharacter(q,"rogue","abyss_chaser"),level:285,jobLevel:65,priorJobLevel:70,
          highProgress:{thief:{level:50,skills:{}},rogue:{level:70,skills:{}}},
          inventory:[{itemId:510242,uid:"chaser-dagger",quality:2,refine:12,equipmentGrade:"A",cards:Array(q.ig(510242,2)).fill(null)}],
          equipped:{weapon:"chaser-dagger"},roSkills:{ro_abc_abyss_square:5,ro_abc_abyss_flame:5,ro_abc_from_the_abyss:5,ro_abc_abyss_slayer:10}};
        const trial=new q.Is(app,q.Oc(chaser),{},{...q.yg(chaser),survivorExpeditionVersion:1,survivorExpedition:options},events,stage);
        try{
          for(const [id,before,after] of [["ro_abc_abyss_square",2,.1],["ro_abc_abyss_flame",.5,.025]]){
            const weapon=trial.weapons.find(w=>w.id===id);
            assert.ok(weapon,id);
            trial.survivorCustomPerks={mode:"gauntlet",level:0};
            assert.equal(weapon.finalCooldown(trial),before,id);
            trial.survivorCustomPerks.level=95;
            assert.equal(weapon.finalCooldown(trial),after,id);
          }
          for(const id of ["ro_abc_from_the_abyss","ro_abc_abyss_slayer"])assert.ok(trial.survivorPermanentSkills.has(id),id);
          console.log("GAUNTLET_CHASER_COOLDOWNS_OK");
        }finally{trial.destroy()}
        const start=()=>new q.Is(app,q.Oc(character),{},{...q.yg(character),survivorExpeditionVersion:1,survivorExpedition:options},Object.assign(Object.create(events),{onGameOver:won=>wins.push(won)}),stage);
        let g=start();
        try{
          g.god=true;
          assert.ok(g.script.survivorRaid.custom&&g.script.survivorExpedition.customRaid);
          assert.equal(g.script.fixedRewards,true);
          const level=g.level;
          g.gainExp(999999);
          for(const [index,id] of route.bosses.entries()){
            g.spawn(0);g.spawn(0);
            assert.deepEqual(g.bosses.map(b=>b.def.id),[id]);
            assert.ok(Math.abs(g.mvpUntil-g.time-600)<1e-6,"10 minutes per MVP "+id);
            if(index===4){
              const until=g.mvpUntil;
              g.time=until+135;
              const snap=g.snapshot();
              assert.ok(snap.survivorExpedition.customRaid);
              g.destroy();g=start();g.restore(snap);g.god=true;
              assert.equal(g.mvpUntil,until);
              assert.equal(g.time-g.mvpUntil,135);
            }
            if(index===14){
              g.time=g.mvpUntil+301;
              g.tick(1/30);
              assert.ok(!g.meteorsOn&&g.state==="playing");
            }
            const target=g.bosses[0],hp=target.hp;
            assert.ok(g.bossBrains.get(target));
            assert.equal(q.survivorRaidDamage(target,0,g),0);
            assert.equal(q.survivorRaidDamage(target,1,g),1);
            g.damageEnemy(target,100000000,{src:g.basicAttack,element:"neutral",final:true});
            assert.equal(hp-target.hp,5000,id+" 99.995%");
            assert.equal(q.survivorRaidDamage(target,39999,g),1);
            assert.equal(q.survivorRaidDamage(target,40000,g),2);
            assert.ok(g.enemies.every(m=>m.dead||m.def.boss==="mvp"));
            g.killEnemy(target);g.tick(1/30);
            assert.deepEqual(g.mvpsKilled,route.bosses.slice(0,index+1));
            if(index<14)assert.ok(g.closeAt<0);
          }
          assert.equal(g.level,level);
          assert.equal(g.runLoot.length+g.runCards.length+(g.raidDrops?.length??0)+(g.survivorRolls?.length??0),0);
          assert.deepEqual(wins,[true]);
          console.log("PASS 極限連戰",route.bosses.join(" → "));
        }finally{g.destroy()}
      }
      for(const route of q.survivorRaids.filter(r=>sources.some(m=>m.id===r.sourceId))){
        const options={sourceId:route.sourceId,finalId:route.bosses.at(-1),raid:true};
        const wins=[];
        const start=()=>new q.Is(app,q.Oc(character),{},{...q.yg(character),survivorExpeditionVersion:1,survivorExpedition:options},Object.assign(Object.create(events),{onGameOver:won=>wins.push(won)}),stage);
        let g=start();
        try{
          assert.equal(g.script.survivorRaid.name,route.name);
          for(const id of route.bosses)assert.ok(manifest.sprites[id]&&wiki.mobs[id].capsule,id);
          g.god=true;
          if(route.bossOnly){
            assert.equal(route.bosses.length,7);
            const level=g.level,exp=g.exp;
            g.gainExp(999999);
            assert.equal(g.level,level);assert.equal(g.exp,exp);
          }else{
            g.time=599.99;g.spawn(0);
            assert.equal(g.bosses.length,0);
            g.time=600;
          }
          for(const [i,id] of route.bosses.entries()){
            g.spawn(0);g.spawn(0);
            assert.deepEqual(g.bosses.map(b=>b.def.id),[id],id);
            assert.ok(g.bossBrains.get(g.bosses[0]),id);
            if(i===1){
              const snap=g.snapshot();
              g.destroy();g=start();g.restore(snap);g.god=true;
              assert.deepEqual(g.mvpsKilled,route.bosses.slice(0,i));
              assert.equal(g.bosses[0].def.id,id);
            }
            // A headless run has no player to accept the level-up or chest dialog.
            if(["levelup","reveal"].includes(g.state))g.state="playing";
            const target=g.bosses[0];
            assert.match(wiki.mobs[id].raidReduction,route.bossOnly?/革新減傷 99[.]99%（黑炎王座）/:/革新減傷 90%.*台服未核實/);
            if(route.bossOnly){
              assert.equal(q.survivorRaidDamage(target,100000000,g),10000);
              const icons=q.survivorDropIcons([id],route.sourceId);
              const pool=[...Array.from({length:12},(_,j)=>980100+j),470484,470485,470486,470487,470488,491124,491125,491126,491127,491128];
              for(const item of pool)assert.ok(icons.includes("capsule/"+item+".png"),id+" drop icon "+item);
              assert.ok(g.enemies.every(m=>m.dead||m.def.boss==="mvp"));
              const probe={stats:{ext:{runDrop:500}},runLoot:[]},mob=q.survivorMonsterCatalog[q.survivorMonsterMapping[id]];
              assert.equal(pool.length,22);
              for(const key of pool)assert.equal(wiki.mobs[id].drops.find(d=>d.type==="gear"&&d.key===key)?.rate,100);
              q.survivorDropMonsterLoot(probe,target,mob,()=>.22);
              assert.equal(probe.runLoot.length,0);
              for(let j=0;j<pool.length;j++){
                const rolls=[.21999,(j+.5)/pool.length];
                q.survivorDropMonsterLoot(probe,target,mob,()=>rolls.shift());
                assert.deepEqual(probe.runLoot[j],{id:pool[j],src:id,refine:0});
              }
            }
            checkDamage(g,target,route.bossOnly?1:1000);
            assert.equal(q.survivorRaidDamage(target,0),0);
            assert.equal(q.survivorRaidDamage({def:{id:"golden_thief_bug"}},10009),10009);
            for(const [src,raw,expected] of [[g.basicAttack,10009,route.bossOnly?1:1000],["firebolt",99,route.bossOnly?1:9],["bash",1,1]]){
              const hp=target.hp,dealt=g.mvpDealt;
              g.damageEnemy(target,raw,{src,element:"neutral",final:true});
              assert.equal(hp-target.hp,expected,id+" "+src);
              assert.equal(g.mvpDealt-dealt,expected,id+" "+src+" ledger");
            }
            g.killEnemy(g.bosses[0]);
            assert.deepEqual(g.mvpsKilled,route.bosses.slice(0,i+1));
            g.tick(1/30);
            if(i+1<route.bosses.length)assert.ok(g.closeAt<0,id);
          }
          if(["levelup","reveal"].includes(g.state)){g.state="playing";g.tick(1/30)}
          assert.ok(g.closeAt>g.time,[g.state,g.nextBoss,g.enemies.filter(b=>b.def.boss&&!b.dead).map(b=>b.def.id)]);
          assert.ok(route.bosses.every(id=>g.survivorRolls?.some(r=>r.counts[id]===1)),route.name+" missing roll "+JSON.stringify(g.survivorRolls));
          const t={stage,time:g.time,source:options,rolls:g.survivorRolls,mvps:g.mvpsKilled,killsBy:Object.fromEntries(g.killsBy),classId:g.classDef.id};
          const run=q.survivorOfflineRun(t);
          const offline=q.survivorSettleMvpCards({id:"test"},run,{});
          assert.equal(offline.mvpCapsules,route.bossOnly?7:Math.floor(route.bosses.length/3));
          assert.equal(offline.raidMaterials[route.material],1+(run.raidDrops??[]).filter(id=>id===route.material).length);
          if(["levelup","reveal"].includes(g.state))g.state="playing";
          g.time=g.closeAt;g.tick(1/30);
          assert.deepEqual(wins,[true]);
          const rewards=(win,mvps)=>q.survivorSettleMvpCards({id:"test"},{stage,win,mvps,cards:[]},{});
          assert.equal(rewards(false,g.mvpsKilled).raidMaterials,undefined);
          assert.equal(rewards(true,g.mvpsKilled.slice(1)).raidMaterials,undefined);
          const paid=rewards(true,g.mvpsKilled);
          assert.equal(paid.mvpCapsules,route.bossOnly?7:Math.floor(route.bosses.length/3));
          assert.equal(paid.mvpPity,undefined);
          for(let count=0;count<=route.bosses.length;count++){
            const partial=rewards(false,route.bosses.slice(0,count));
            assert.equal(partial.mvpCapsules??0,route.bossOnly?count:Math.floor(count/3));
            assert.equal(partial.raidMaterials,undefined);
          }
          if(route.previousCount){
            const first=route.bosses.slice(0,route.previousCount);
            const legacy={...options,finalId:first.at(-1)};
            assert.deepEqual(q.survivorRaidFor(legacy).bosses,first);
            const old=q.survivorOfflineRun({...t,source:legacy,mvps:first,killsBy:{},rolls:[]});
            const settle=result=>q.survivorSettleMvpCards({id:"test"},result,{});
            assert.equal(settle(old).raidMaterials[route.material],1);
            assert.equal(settle(old).mvpCapsules,Math.floor(first.length/3));
            assert.equal(settle({...old,raidFinal:options.finalId}).raidMaterials,undefined);
            assert.equal(settle({...old,mvps:first.slice(1)}).raidMaterials,undefined);
          }
          const pool=q.survivorRaidCardPool(route);
          if(route.bossOnly){
            assert.deepEqual(pool,[]);
            assert.deepEqual(paid.raidMaterials,{[route.material]:1});
            assert.equal(q.survivorOfflineRun(t,{},()=>0).loot.length,7);
            verifiedRaids.add(route.name);continue;
          }
          const captainCards=Array.from({length:18},(_,i)=>300585+i);
          for(const id of [300532,300533])assert.equal(pool.includes(id),route.name==="海洋迷宮");
          for(const id of [4556,27321])assert.equal(pool.includes(id),route.bosses.includes("raid_2564"));
          assert.equal(pool.length,route.bosses.length-Number(route.bosses.includes("raid_20994")));
          for(const id of [...captainCards,4557,27262,27322,27323]){
            assert.ok(!pool.includes(id));
            const wallet={cards:{[id]:5,[pool[0]]:5}};
            const swap=(a,b)=>q.survivorExchangeRaidCards(wallet,route,new Map([[a,5]]),b);
            assert.throws(()=>swap(id,pool[0]),/王卡/);
            assert.throws(()=>swap(pool[0],id),/王卡/);
          }
          const [x,y,z]=pool,foreign=q.survivorRaidCardPool(q.survivorRaids.find(r=>r!==route))[0];
          const wallet={cards:{[x]:5,[y]:3,[foreign]:8},inventory:[{cards:[x]}]};
          const swap=(rows,target)=>q.survivorExchangeRaidCards(wallet,route,new Map(rows),target);
          for(const target of pool){
            const out=swap([[x,2],[y,3]],target);
            assert.equal(out.cards[target],(target===x?3:0)+1);
            assert.equal(out.cards[foreign],8);
            assert.deepEqual(out.inventory,wallet.inventory);
          }
          assert.equal(swap([[x,5]],z).cards[z],1);
          for(const rows of [[[foreign,5]],[[x,4]],[[x,6]],[[y,5]],[[x,2.5],[y,2.5]]])assert.throws(()=>swap(rows,z));
          assert.throws(()=>swap([[x,5]],foreign));
          assert.equal(wallet.cards[x],5);
          assert.deepEqual(paid.raidMaterials,{[route.material]:1});
          verifiedRaids.add(route.name);
        }finally{g.destroy()}
      }
      const legacy = original.bosses.findLast(boss => q.Xe[boss.id]?.boss === "mvp") ?? original.bosses.at(-1);
      for (const entry of cases) {
        const {map,final}=entry;
        const expected=map?{id:final.id}:legacy;
        const options=map?{sourceId:map.id,finalId:final.id}:{stageCount:entry};
        let game;
        const result = {stage,...options};
        try {
          game = new q.Is(app, q.Oc(character), {}, {
            ...q.yg(character), survivorExpeditionVersion: 1,
            survivorExpedition: options,
          }, events, stage);
          assert.equal(game.runLength(), 600);
          assert.ok(Math.abs(game.script.waves.at(-1).to - 600) < 1e-8);
          assert.ok(game.script.waves.every(wave => wave.pool.every(id => q.Xe[id] && q.Xe[id].boss !== "mvp")));
          assert.deepEqual(game.script.bosses.at(-1), {...expected, t: 600});
          assert.ok(game.script.bosses.slice(0, -1).every(boss => q.Xe[boss.id]?.boss !== "mvp"));
          if(map){
            assert.deepEqual(game.script.waves[0].pool,map.monsters.map(m=>m.id));
            assert.equal(game.script.map,"terrain/"+map.id);
            assert.deepEqual(game.snapshot().survivorExpedition,options);
            for(const name of q.survivorMapSheets(stage,options))assert.ok(manifest.sprites[name],name);
            assert.ok(map.monsters.every(row=>row.weight>0&&!q.survivorWaveDef(game,row.id).boss));
            if(map.id==="prt_fild08")assert.deepEqual(map.monsters.map(m=>[m.id,m.weight]),[["poring",87],["fabre",77],["pupa",20],["lunatic",67]]);
          }
          if(map){
            for(const wave of game.script.waves){
              assert.ok(wave.perSecond>0 && wave.maxAlive>0, map.id+" missing spawn parameters");
            }
            game.walk?.updateFlow(game.player.x,game.player.y);
            for(let step=0;step<360 && !game.enemies.length;step++)game.spawn(1/60);
            assert.ok(game.enemies.some(enemy=>map.monsters.some(row=>row.id===enemy.def.id)),map.id+" no natural spawn");
            if(areas[map.id]?.hard){
              const frontier=areas[map.id]?.reduction===99,bio=areas[map.id]?.bioCard;
              checkDamage(game,game.enemies.find(e=>map.monsters.some(row=>row.id===e.def.id)),bio?1:frontier?100:1000);
              for(const {id} of map.monsters){
                if(bio)assert.deepEqual(wiki.maps[map.id+"-"+map.id].bioCards,[bio,301061,301062]);
                else assert.match(wiki.mobs[id].raidReduction,frontier?/99%/:/90%/);
                for(const [raw,value] of [[0,0],[1,1],[99,bio||frontier?1:9],[10009,bio?1:frontier?100:1000]]){
                  assert.equal(q.survivorRaidDamage({def:{id}},raw,game),value);
                  assert.equal(q.survivorRaidDamage({def:{id}},raw,{script:{survivorExpedition:{sourceId:"prt_sewb4"}}}),raw);
                }
              }
            }
          }
          if(map&&!testedMaps.has(map.id)){
            testedMaps.add(map.id);
            result.schedule=verifySourceSchedule(game,map);
          }
          // The long Prontera case exercises all earlier waves. Here, start
          // at the final scheduler entry to verify each map's spawn boundary.
          game.nextBoss = game.script.bosses.length - 1;
          game.spawnHold = true;
          game.walk?.updateFlow(game.player.x,game.player.y);
          if(map&&final.kind==="mvp"){
            // Move well away from the starting point before the timer expires.
            const offset=game.walk?.nearestReachable(game.player.x+480,game.player.y+360,18);
            assert.ok(offset&&Math.hypot(offset[0]-game.player.x,offset[1]-game.player.y)>225,final.id+" test relocation");
            [game.player.x,game.player.y]=offset;
          }
          if(map&&final.kind==="mvp")game.script.bossHp={[final.id]:1};
          game.time = 599.99;
          game.spawn(0);
          assert.deepEqual(game.bosses, []);
          game.time = 600;
          game.spawn(0);
          assert.equal(game.bosses.length, 1);
          const [boss] = game.bosses;
          assert.equal(boss.def.id, expected.id);
          assert.equal(boss.bornAt, 600);
          if (map?.id==="moc_pryd06") {
            assert.deepEqual(game.script.survivorSourcePlan.monsters.map(({id, weight}) => [id, weight]),
              [["mimic", 35], ["vorit", 35], ["arclouse", 23], ["ancient_mummy", 23]]);
            assert.equal(game.script.mvpAt,undefined);
          }
          assert.ok(game.mvpUntil > game.time);
          game.spawn(0);
          assert.equal(game.bosses.length, 1);
          if(map){
            assert.ok(boss.def.boss && boss.hp>0 && Number.isFinite(boss.x) && Number.isFinite(boss.y));
            assert.equal(boss.def.boss==="mvp",final.kind==="mvp");
            if(final.kind==="mvp"){
              assert.ok(game.spawnable(boss.x,boss.y),final.id);
              const distance=Math.hypot(boss.x-game.player.x,boss.y-game.player.y);
              assert.ok(distance>=95&&distance<=225,final.id+" distance "+distance);
              assert.equal(boss.hp,Math.round(q.survivorOriginalMonster(boss).Hp*game.mobHp),final.id);
              const extra=areas[map.id]?.mvpExtraReduction===90;
              checkDamage(game,boss,extra?10:areas[map.id]?.hard?100:10009);
              if(areas[map.id]?.hard){
                assert.match(wiki.mobs[final.id].raidReduction,extra?/合計減傷 99[.]9%/:areas[map.id].reduction===99?/高難地圖內減傷 99%/:/合計減傷 99%/);
                for(const [raw,result] of [[0,0],[1,1],[99,1],[199,1],[200,extra?1:2],[10009,extra?10:100]])
                  assert.equal(q.survivorRaidDamage(boss,raw,game),result,final.id);
                console.log("REDUCTION",map.id,final.id,extra?"10009 -> 10":"10009 -> 100");
              }
              checkBrain(game,boss);
              console.log("MVP proximity",map.id,final.id,Math.round(distance));
            }
            if(final.kind==="elite"){
              assert.ok(boss.elite);
              assert.ok(!q.Xe[boss.def.id].boss);
            }
            assert.ok(game.spawnable(boss.x,boss.y),map.id+" unreachable final");
            if(q.survivorMonsterMoveSpeed(boss,game.time)===0)
              assert.ok(Math.hypot(boss.x-game.player.x,boss.y-game.player.y)<=225,map.id+" stationary final");
            if(areas[map?.id]?.hard){
              const hp=boss.hp;
              game.damageEnemy(boss,10009,{src:"firebolt",element:"neutral",final:true});
              assert.equal(hp-boss.hp,areas[map.id]?.bioCard?1:final.kind==="mvp"&&areas[map.id].mvpExtraReduction?10:final.kind==="mvp"||areas[map.id]?.reduction===99?100:1000,map.id);
              console.log("HARD_DAMAGE_OK",map.id,map.monsters.length,boss.def.id);
            }
            boss.hp=Math.max(1,Math.floor(boss.hp*.7));
            const firstSkill=q.survivorMvpRows[q.survivorMonsterMapping[final.id]]?.[0];
            if(firstSkill)boss.survivorTemplateTimers={next:game.time+(firstSkill.templateMob===20891?8:6),ready:[["NPC_POWERUP",game.time+50]]};
            const checkpoint=game.snapshot();
            const resumed=new q.Is(app,q.Oc(character),{},{...q.yg(character),survivorExpeditionVersion:1,survivorExpedition:options},events,stage);
            try{
              resumed.restore(checkpoint);
              assert.deepEqual(resumed.script.survivorExpedition,options);
              if(final.id==="ingrid")assert.equal(resumed.ingridNext,604);
              assert.equal(resumed.bosses.length,1);
              assert.equal(resumed.bosses[0].def.id,final.id);
              assert.ok(resumed.bosses[0].def.boss);
              const restored=resumed.bosses[0];
              assert.deepEqual(restored.survivorTemplateTimers,boss.survivorTemplateTimers);
              for(const key of ["hp","maxHp","damage","survivorWalkSpeed","survivorGrowth"])
                assert.equal(restored[key],boss[key],map.id+"/"+final.id+" restore "+key);
              const wins=[];
              resumed.events=Object.assign(Object.create(events),{onGameOver:won=>wins.push(won)});
              resumed.god=true;
              resumed.killEnemy(resumed.bosses[0]);
              assert.equal(resumed.bosses.length,0);
              assert.equal(resumed.mvpsKilled.includes(final.id),final.kind==="mvp");
              resumed.tick(1/30);
              assert.ok(resumed.closeAt>resumed.time,map.id+" missing loot phase");
              assert.deepEqual(wins,[]);
              resumed.time=resumed.closeAt;
              resumed.tick(1/30);
              assert.deepEqual(wins,[true],map.id);
              result.won=true;
            }finally{resumed.destroy()}
            if(["amon_ra","orc_lord"].includes(final.id))verifyMvpRecovery(game,boss,()=>new q.Is(app,q.Oc(character),{},{...q.yg(character),survivorExpeditionVersion:1,survivorExpedition:options},events,stage));
          }
          result.boss = boss.def.id;
          result.bornAt = boss.bornAt;
        } catch (error) {
          result.error = error.message;
          console.error(stage, options, error);
        } finally {
          game?.destroy();
        }
        outcomes.push(result);
      }
    } catch (error) {
      console.error(stage, error);
      for (const stageCount of cases) {
        outcomes.push({stage, stageCount, error: error.message});
      }
    } finally {
      if (originalMap) q.re.maps.set(mapName, originalMap);
      else q.re.maps.delete(mapName);
    }
  }
  assert.equal(verifiedRaids.size,6);
  console.log("RAID_CLEARS_OK",...verifiedRaids);
  assert.deepEqual(seenMvps,mvpMaps);
  assert.deepEqual(audited,new Set(Object.values(mvpMaps).flat().map(id=>q.survivorMonsterMapping[id])));
  console.log("Verified MVP sources",seenMvps);
  return outcomes;
}

function verifySoloExpedition() {
  const stage = "prontera";
  const mapName = q.pt[stage].map;
  const originalMap = q.re.maps.get(mapName);
  q.re.maps.set(mapName, loadExpeditionMap(mapName));
  const character = q.OI("mage", true);
  const loadout = q.yg(character);
  const legacy = new q.Is(app, q.Oc(character), {}, loadout, events, stage);
  try {
    assert.equal(legacy.runLength(), q.pt[stage].runLength);
    assert.equal(legacy.snapshot().survivorExpeditionVersion, undefined);
  } finally {
    legacy.destroy();
  }
  const mvpSpawns = [], settlements = [];
  let choose = null;
  const expeditionEvents = Object.assign(Object.create(events), {
      onBosses(enemies) {
        for (const enemy of enemies) {
          if (enemy.def.boss === "mvp" && !mvpSpawns.some(spawn => spawn.id === enemy.def.id)) {
            mvpSpawns.push({id: enemy.def.id, time: combat.time});
          }
        }
      },
      onLevelUp(cards) { choose = () => combat.choose(cards[0] ?? null); },
      onChest(cards) { choose = () => combat.chooseChest(cards[0]); },
      onDrop() { choose = () => { combat.state = "playing"; }; },
      onGameOver(won) { settlements.push(won); },
    });
  const options = {stageCount: 2, mvpId: "mastering"};
  const createRun = survivorExpedition => new q.Is(app, q.Oc(character), {},
    {...loadout, survivorExpeditionVersion: 1, survivorExpedition}, expeditionEvents, stage);
  let combat = createRun(options);
  // Keep survival constant so this checks timers and settlement before balance.
  combat.god = true;
  combat.gainExp = () => {};
  function step() {
    if (choose) {
      const next = choose;
      choose = null;
      next();
    } else {
      assert.equal(combat.state, "playing");
      combat.tick(1 / 30);
    }
  }
  try {
    assert.equal(combat.runLength(), 600);
    assert.equal(combat.snapshot().survivorExpeditionVersion, 1);
    for (let frame = 0; frame < 20000 && combat.time < 599; frame++) step();
    assert.ok(combat.time >= 599);
    assert.deepEqual(mvpSpawns, []);
    assert.deepEqual(settlements, []);
    const saved = JSON.parse(JSON.stringify(combat.snapshot()));
    const nextBoss = combat.nextBoss;
    combat.destroy();
    assert.deepEqual(saved.survivorExpedition, options);
    combat = createRun(saved.survivorExpedition);
    combat.restore(saved);
    combat.god = true;
    combat.gainExp = () => {};
    assert.equal(combat.nextBoss, nextBoss);
    assert.equal(combat.time, saved.time);
    assert.equal(combat.runLength(), 600);
    for (let frame = 0; frame < 300 && !mvpSpawns.length; frame++) step();
    assert.equal(mvpSpawns.length, 1);
    assert.ok(mvpSpawns[0].time >= 600 && mvpSpawns[0].time < 600.04);
    assert.ok(combat.mvpUntil > combat.time);
    for (const boss of [...combat.bosses]) combat.killEnemy(boss);
    for (let frame = 0; frame < 3600 && !settlements.length; frame++) step();
    assert.deepEqual(settlements, [true]);
    return {stage, options, resumedAt: saved.time, mvpSpawns, wonAt: combat.time};
  } finally {
    combat.destroy();
    q.re.maps.set(mapName, originalMap);
  }
}


// Create the conditions that normally come from a prior stance, buff or action.
function prepareAttack(game, skill, id, target) {
  if (skill.coins) game.survivorCoins = 10;

}

const trackedEnemyTimers = [
  "slowUntil", "freezeUntil", "stunUntil", "blindUntil", "weakUntil",
  "survivorPoisonEnd", "survivorGunBleedUntil", "survivorSleepUntil",
  "survivorAnkleUntil", "survivorSilenceUntil",
];

function observeAttackContinuation(game, weapon, skill, rank, enemies, tick, hits) {
  const value = field => Array.isArray(field) ? field[rank - 1] ?? 0 : field ?? 0;
  const effectWindow = Math.max(3, value(skill.duration) / 1000,
    value(skill.duration2) / 1000, value(skill.interval) * Math.abs(value(skill.hits)) / 1000);
  const startedAt = game.time;
  const initialCasts = weapon.casts;
  const initialHits = hits.length;
  const statuses = [];
  const lastTimers = enemies.map(() => ({}));
  const sample = () => {
    enemies.forEach((enemy, target) => {
      for (const status of trackedEnemyTimers) {
        const until = enemy[status] > game.time ? enemy[status] : 0;
        if (until !== (lastTimers[target][status] ?? 0)) {
          statuses.push({target, status, time: game.time, until});
        }
        lastTimers[target][status] = until;
      }
    });
  };
  sample();
  // Let delayed events from the isolated cast run on the normal combat clock.
  while (game.time < startedAt + effectWindow && game.state === "playing") {
    const time = game.time;
    tick();
    sample();
    if (game.time <= time) break;
  }
  return {
    startedAt, endedAt: game.time, effectWindow, initialCasts,
    additionalCasts: weapon.casts - initialCasts,
    completedWindow: game.time >= startedAt + effectWindow,
    hits: hits.slice(initialHits), statuses,
  };
}

// Expectations for unconditional hit-status payloads under the ordinary-target
// fixture. Conditional status and standalone status skills are tracked separately.
const attackStatusExpectations = {
  frost_diver: rank => ({freeze: [Math.min(35 + 3 * rank, 60 + rank), 3 * rank]}),
  frost_nova: rank => ({freeze: [33 + 5 * rank, 1.5 * rank]}),
  storm_gust: rank => ({freeze: [65 - 5 * rank, 27]}),
  meteor_storm: rank => ({stun: [3 * rank, 4.5]}),
  lord_of_vermilion: rank => ({blind: [10 + 5 * rank, 18]}),
  ro_nj_hyousyouraku: rank => ({freeze: [10 + 10 * rank, 5 * rank]}),
  holy_cross: rank => ({blind: [3 * rank, 18]}),
  sonic_blow: rank => ({stun: [10 + 2 * rank, 4.5]}),
  shield_charge: rank => ({stun: [15 + 5 * rank, 4.5]}),
  back_stab: rank => ({stun: [5 + 2 * rank, 4.5]}),
  heel_drop: () => ({stun: [100, 3]}),
  roundhouse: () => ({stun: [100, 4.5]}),
  raid: rank => ({stun: [10 + 3 * rank, 5], blind: [10 + 3 * rank, 20]}),
  sand_attack: () => ({blind: [20, 18]}),
  ro_ht_freezingtrap: rank => ({freeze: [100, 3 * rank]}),
  ro_ht_landmine: () => ({stun: [10, 4.5]}),
};

const floatingExpectations = {
  lord_of_vermilion: () => 20,
  meteor_storm: rank => 2 + Math.floor(rank / 2),
  fire_pillar: rank => rank + 2,
  earth_spike: rank => rank,
  heavens_drive: rank => rank,
  ro_nj_raigekisai: () => 3,
  ro_nj_kamaitachi: () => 5,
  ro_nj_kasumikiri: () => 2,
  brandish_spear: () => 3,
  blitz_beat: rank => rank,
  huuma:r=>3+Math.floor((r-1)/2),ro_nj_kirikage:()=>3,ro_nj_bakuenryu:()=>3,
  esma: rank => rank,
  magnus_exorcismus: rank => rank,
  holy_cross: () => 2,
  sonic_blow: () => 8,
  finger_offensive: () => 5,
  chain_combo: (_rank, game) => game.stats.ext?.renewalLoadout?.weaponType === "Knuckle" ? 6 : 4,
  ro_tk_jumpkick: () => 3,
  tornado_kick: () => 3,
  heel_drop: () => 3,
  roundhouse: () => 3,
  counter_kick: () => 3,
};

function verifyAttack(game, skill, id, rank, extended = false) {
  const active=game.weapons.find(w=>w.id===id);
  if(active)assert.ok(q.o4(game,id).includes("st-desc"),id+" tooltip");
  if(active){
    const baseline=active.mod(game).dmg;
    const saved=active.dmgScale;
    active.dmgScale=99;
    assert.equal(active.mod(game).dmg,baseline,id+" legacy cooldown scale must be inert");
    if(saved===undefined)delete active.dmgScale;
    else active.dmgScale=saved;
    assert.equal(active.power(game),1,id+" legacy power curve");
  }
  const continuationRank = extended ? rank : null;
  const observedImpactRequests = new Set();
  game.auditImpactRequest = fx => observedImpactRequests.add(fx);
  const expectedStatuses = attackStatusExpectations[id]?.(rank);
  let statusPayloads = 0;
  const expectedFloats = floatingExpectations[id]?.(rank, game);
  const floatingEvents = [];
  if (expectedFloats !== undefined) game.auditFloatingNumber = (amount, parts) => {
    const emitted = [];
    floatingEvents.push({amount, parts, emitted});
    return emitted;
  };
  // Tatami Lv.1 has a true 32-unit radius; keep one valid target inside it.
  const offsets = id === "ro_nj_tatamigaeshi" ? [[24, 0], [48, 16], [90, -15]] : [[35, 0], [64, 10], [90, -15]];
  const monster = id === "ro_pr_turnundead" ? "zombie"
    : id === "beast_strafing" || id === "ro_gs_bullseye" ? "smokie"
    : "lunatic";
  const enemies = offsets.map(([x, y]) => game.spawnEnemy(monster, 1, false,
    {x: game.player.x + x, y: game.player.y + y}));
  prepareAttack(game, skill, id, enemies[0]);
  const basic = game.weapons.find(weapon => weapon.id === game.basicAttack);
  if (basic) basic.timer = 1e8;
  game.spawnHold = true;
          game.walk?.updateFlow(game.player.x,game.player.y);
  game.god = true;
  game.expNext = 1e12;
  for (const enemy of enemies) enemy.hp = enemy.maxHp = 1e7;
  const hit = game.damageEnemy.bind(game);
  let damage = 0;
  const hits = [];
  game.damageEnemy = (enemy, amount, info) => {
    const before = enemy.hp;
    const beforeFloats = floatingEvents.length;
    const result = hit(enemy, amount, info);
    if (info?.src === id || (id === "abracadabra" && info?.src && info.src !== game.basicAttack)) {
      assert.ok(Number.isFinite(amount), id);
      const hpLoss = before - enemy.hp;
      assert.ok(Number.isFinite(hpLoss), "non-finite HP delta");
      if (info.survivorSecondary) {
        assert.equal(info.final,true);
        assert.equal(hpLoss,amount,id+" secondary hit must settle exactly once");
        assert.equal(floatingEvents.length,beforeFloats,id+" secondary damage must not repeat the primary split");
      } else if (expectedFloats > 1 && hpLoss > 0) {
        assert.equal(floatingEvents.length - beforeFloats, 1, id + " split number groups per damage event");
        const group = floatingEvents.at(-1);
        const total = Math.round(hpLoss);
        assert.equal(group.amount, total, id + " split number source");
        assert.equal(group.parts.length, Math.min(total, expectedFloats), id + " number of floating parts");
        assert.ok(group.parts.every(part => Number.isInteger(part) && part > 0), id + " invalid floating part");
        assert.equal(group.parts.reduce((sum, part) => sum + part, 0), total, id + " floating part sum");
      }
      damage += hpLoss;
      hits.push({target: enemies.indexOf(enemy), secondary:!!info.survivorSecondary, source: info.src, requestedDamage: amount, hpLoss, time: game.time});
    }
    return result;
  };
  if (expectedStatuses) {
    const applyStatus = game.applyStatus.bind(game);
    game.applyStatus = (enemy, effect) => {
      if (effect.src === id) {
        if (id === "roundhouse" && enemy === enemies[0]) {
          assert.equal(effect.stun, undefined, "Roundhouse must only stun nearby enemies");
        } else {
          for (const [status, [percent, seconds]] of Object.entries(expectedStatuses)) {
            assert.ok(Math.abs(effect[status + "Chance"] - percent / 100) < 1e-9, id + " " + status + " chance");
            assert.equal(effect[status], seconds, id + " " + status + " duration");
          }
          statusPayloads++;
        }
      }
      return applyStatus(enemy, effect);
    };
  }
  const affected = () => damage > 0 || (id === "venom_dust" && enemies.some(enemy => enemy.survivorPoisonEnd > game.time || enemy.poisons.size));
  const statusTransitions = [];
  const previousStatus = enemies.map(() => ({}));
  const sampleStatus = () => {
    enemies.forEach((enemy,target)=>{
      for(const status of trackedEnemyTimers){
        const until=enemy[status]>game.time?enemy[status]:0;
        if(until!==(previousStatus[target][status]??0)) statusTransitions.push({target,status,time:game.time,until});
        previousStatus[target][status]=until;
      }
    });
  };
  const observedWeapon = continuationRank === null ? null : game.weapons.find(weapon => weapon.id === id);
  if (continuationRank !== null) assert.ok(observedWeapon, "attack weapon absent from continuation fixture");
  const tick = () => {
    // Keep the first cast's delayed effects while preventing a second cast from entering the queue.
    if (observedWeapon?.casts > 0) observedWeapon.timer = 1e8;
    enemies.forEach((enemy, i) => {
      enemy.x = game.player.x + offsets[i][0];
      enemy.y = game.player.y + offsets[i][1];
    });
    game.tick(1 / 30);
    sampleStatus();
  };
  sampleStatus();
  // Reproducible hit rolls for the ten independent Desperado pulses.
  const originalRandom=Math.random;
  let seed=12345;
  try {
    if(id==="desperado")Math.random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
    for (let frame = 0; frame < 450 && !affected(); frame++) tick();
  } finally {
    Math.random=originalRandom;
  }
  assert.ok(affected(), "no damage or poison under the activation conditions");
  const observation = {fixture: monster, observation: "until-first-effective-tick", damage, hits: [...hits],
    targets: enemies.map(enemy => ({hpLoss: 1e7 - enemy.hp, poisonCount: enemy.poisons.size, renewalPoisonUntil: enemy.survivorPoisonEnd ?? 0})),
    formulaVerification: "pending",
    hitSummary: enemies.map((_,target)=>({target,hitCount:hits.filter(hit=>hit.target===target).length,requestedDamage:hits.filter(hit=>hit.target===target).reduce((sum,hit)=>sum+hit.requestedDamage,0),hpLoss:hits.filter(hit=>hit.target===target).reduce((sum,hit)=>sum+hit.hpLoss,0)}))};
  if (continuationRank !== null) {
    observation.continuation = observeAttackContinuation(game, observedWeapon, skill, continuationRank, enemies, tick, hits);
    assert.equal(observation.continuation.initialCasts, 1, "expected one cast before observing delayed effects");
    assert.equal(observation.continuation.additionalCasts, 0, "another cast mixed into delayed effects");
    if (id === "ro_wz_waterball") {
      const times = hits.filter(hit => hit.target === 0).map(hit => hit.time);
      assert.equal(times.length, skill.ballCount[continuationRank - 1]);
      assert.ok(times.every((time, index) => Math.abs(time - times[0] - index * .15) <= 1 / 30 + 1e-8),
        "Water Ball volley drifts from its scheduled intervals");
    }
    if (id === "demonstration") {
      const pulseTimes = hits.filter(hit => hit.target === 0).map(hit => hit.time);
      assert.equal(pulseTimes.length, skill.duration[continuationRank - 1] / 1000);
      assert.ok(pulseTimes.every((time, index) => Math.abs(time - pulseTimes[0] - index) <= 1 / 30 + 1e-8),
        "fire field pulses drift from their scheduled seconds");
    }
  }
  if (expectedStatuses) {
    assert.ok(statusPayloads > 0, "expected a status-bearing damage event");
    for (const [status, [percent, seconds]] of Object.entries(expectedStatuses)) {
      const chance = percent / 100;
      const timer = status + "Until";
      const target = {def: {id: "lunatic"}, [timer]: 0};
      const effect = {[status]: seconds, [status + "Chance"]: chance};
      const atBoundary = {time: 10, auditStatusRoll: () => chance};
      q.Is.prototype.applyStatus.call(atBoundary, target, effect);
      assert.equal(target[timer], 0, id + " " + status + " chance boundary");
      const belowBoundary = {time: 10, auditStatusRoll: () => chance - .0001};
      q.Is.prototype.applyStatus.call(belowBoundary, target, effect);
      assert.equal(target[timer], 10 + seconds, id + " " + status + " timer");
    }
    observation.statusPayloadVerification = {expected: expectedStatuses, events: statusPayloads, engineThreshold: "passed"};
  }
  if (expectedFloats !== undefined) {
    if (expectedFloats === 1) assert.equal(floatingEvents.length, 0, id + " single-part damage was split");
    else assert.ok(floatingEvents.length > 0, id + " missing floating number evidence");
    if (extended) {
      for (const {parts, emitted} of floatingEvents) assert.deepEqual(emitted, parts, id + " floating emission sequence");
    }
    observation.floatingNumberVerification = {expectedParts: expectedFloats, events: floatingEvents.length, emitted: extended};
  }
  observation.observedImpactRequests = [...observedImpactRequests].sort();
  observation.statusTransitions = statusTransitions;
  // Count primary settlements only. A split number, bounce or splash is
  // not a second weapon hit. Keep the original single-cast fixture stationary.
  const direct=hits.filter(h=>!h.secondary&&h.source===id);
  const count=Math.max(...enemies.map((_,i)=>direct.filter(h=>h.target===i).length));
  const fixed={
    back_stab:game.stats.ext?.renewalLoadout?.weaponType==="Dagger"?2:1,rapid_shower:5,double_strafe:2,beast_strafing:2,bowling_bash:2,ro_ba_musicalstrike:2,ro_dc_throwarrow:2,
    triple_action:3,kunai:3,grand_cross:3,pierce:1,
    soul_strike:Math.ceil(rank/2),firebolt:rank,coldbolt:rank,lightning:rank,thunderstorm:rank,
    flaming_petals:rank,lightning_strike:1+Math.floor(rank/2),ro_nj_hyousensou:rank+2,
    jupitel_thunder:rank+2,fire_wall:2+rank,ro_nj_kaensin:4+Math.ceil(rank/2),
    magnus_exorcismus:Math.ceil((3+rank)/3),ro_wz_waterball:[1,9,9,25,25][rank-1],
    demonstration:35+5*rank,venom_dust:0,abracadabra:0
  };
  const randomMax={storm_gust:10,desperado:10,meteor_storm:2+Math.floor(rank/2)}[id];
  if(randomMax)assert.ok(count>=1&&count<=randomMax,id+" pulse count "+count);
  else assert.equal(count,fixed[id]??1,id+" primary events Lv."+rank);
  observation.primaryEvents=count;
  observation.observedUntil = game.time;
  observation.fullObservedHitSummary = enemies.map((_,target)=>{
    const targetHits=hits.filter(hit=>hit.target===target);
    return {target,offset:offsets[target],damageEvents:targetHits.length,
      requestedDamage:targetHits.reduce((sum,hit)=>sum+hit.requestedDamage,0),
      hpLoss:targetHits.reduce((sum,hit)=>sum+hit.hpLoss,0),
      firstHitAt:targetHits[0]?.time??null,lastHitAt:targetHits.at(-1)?.time??null};
  });
  observation.untrackedTargetHits=hits.filter(hit=>hit.target<0);
  observation.observationScope=continuationRank===null?"first-effective-tick":"extended-window";
  // Validate accounting independently of the skill-specific damage formula.
  const recordedLoss=hits.reduce((sum,hit)=>sum+hit.hpLoss,0);
  assert.ok(Math.abs(recordedLoss-damage)<1e-6*Math.max(1,Math.abs(damage)), "damage trace accounting mismatch");
  assert.equal(observation.fullObservedHitSummary.reduce((sum,target)=>sum+target.damageEvents,0)+observation.untrackedTargetHits.length,hits.length,"target event accounting mismatch");
  assert.ok(hits.every((hit,i)=>Number.isFinite(hit.time)&&(!i||hit.time>=hits[i-1].time)),"damage events out of time order");
  assert.ok(statusTransitions.every(event=>Number.isFinite(event.time)&&Number.isFinite(event.until)&&event.time<=game.time),"invalid status timeline");
  observation.traceIntegrity="passed";
  return observation;
}

const songEffects = {
  ro_ba_whistle: (stats, rank) => stats.ext.songFlee === 18 + 2 * rank &&
    stats.ext.songPerfectFlee === 10 * Math.floor((rank + 1) / 2),
  ro_ba_assassincross: (stats, rank) => stats.ext.songAspd === (rank >= 10 ? 20 : 2 * rank - 1),
  ro_ba_poembragi: (stats, rank) => stats.ext.songCast === .02 * rank && stats.ext.songDelay === .03 * rank,
  ro_ba_appleidun: (stats, rank, base) => Math.abs(stats.maxHp - base.maxHp * (1 + (rank >= 10 ? 20 : 9 + rank) / 100)) < 1,
  ro_dc_humming: (stats, rank) => stats.ext.songHit === 4 * rank,
  ro_dc_fortunekiss: (stats, rank, base) => stats.ext.songCritDamage === .02 * rank &&
    Math.abs(stats.critChance - base.critChance - .01 * rank) < 1e-9,
  ro_bd_richmankim: (stats, rank) => stats.ext.songExp === (10 + 10 * rank) / 100,
  drum_battlefield: (stats, rank, base) => stats.atk - base.atk === 15 + 5 * rank && stats.ext.songDef === 15 * rank,
  siegfried: (stats, rank) => stats.ext.songElementResist === .03 * rank && stats.ext.songStatusResist === 5 * rank,
  ro_cr_providence: (stats, rank) => stats.ext.renewalProvidence === .05 * rank,
  ro_bd_ringnibelungen: (stats, _rank, base) => Math.abs(stats.atk - base.atk * 1.2) < 1,
  dissonance: (stats, rank) => stats.ext.songDissonance === 30 + 10 * rank,
  lullaby: stats => stats.ext.songLullaby === true,
  ro_bd_eternalchaos: stats => stats.ext.songChaos === true,
  lokis_veil: stats => stats.ext.songLoki === true,
  ro_dc_dontforgetme: (stats, rank) => stats.ext.songForget === .01 * (5 + 2 * rank),
};

function observeSongStats(game, id, rank, check) {
  const effect = songEffects[id];
  assert.ok(effect, "missing song effect assertion");
  const withSong = game.stats;
  const songs = game.survivorSelfSongs;
  try {
    const otherSongs = {...songs};
    delete otherSongs[id];
    game.survivorSelfSongs = otherSongs;
    game.recomputeStats();
    check(effect(withSong, rank, game.stats), "song-calculated-effect");
    check(!effect(game.stats, rank, game.stats), "song-effect-absent-without-carrying");
  } finally {
    game.survivorSelfSongs = songs;
    game.recomputeStats();
  }
}

// Drive the generated client's incoming-damage entry point after a support cast.
function observeSupportDefense(game, enemy, kind, check) {
  if (!["pneuma", "kyrie", "mirrorImage", "magicRod", "endure"].includes(kind)) return;
  game.god = false;
  game.stats.flee = 0;
  game.hp = game.stats.maxHp;
  const hp = game.hp;
  const rangedHit = damage => game.hurtPlayer(damage, enemy, false, "neutral", false, true);
  switch (kind) {
    case "pneuma": {
      rangedHit(100);
      check(game.hp === hp, "pneuma-blocks-ranged-hit-inside-field");
      game.player.x += game.survivorPneuma.half + 1;
      rangedHit(100);
      check(game.hp < hp, "pneuma-allows-ranged-hit-outside-field");
      break;
    }
    case "kyrie": {
      const shield = game.survivorKyrie;
      const {hp: capacity, hits} = shield;
      rangedHit(1);
      check(game.hp === hp && shield.hp === capacity - 1 && shield.hits === hits - 1,
        "kyrie-absorbs-weapon-damage-and-consumes-budget");
      break;
    }
    case "mirrorImage": {
      const state = game.survivorMirrorImage;
      const charges = state.charges;
      rangedHit(100);
      check(game.hp === hp && state.charges === charges - 1, "mirror-image-blocks-and-consumes-charge");
      break;
    }
    case "magicRod":
      game.hurtPlayer(100, enemy, false, "fire", false, false, false, "singleMagic");
      check(game.hp === hp, "magic-rod-blocks-single-target-magic");
      rangedHit(100);
      check(game.hp < hp, "magic-rod-allows-ranged-weapon-damage");
      break;
    case "endure":
      rangedHit(100);
      check(game.hp < hp && game.survivorEndure?.remaining === 6, "endure-consumes-one-charge-on-damage");
      break;
  }
}

function observeNativeSupport(game, enemy, weapon, id, check, damage) {
  switch (id) {
    case "sprint":
      check(game.buffValue("speed") > 0, "sprint-applies-movement-speed");
      return;
    case "spear_quicken":
      check(game.stats.ext.renewalSpearQuicken>0 && !game.buffValue("haste"), "renewal-spear-quicken");
      return;
    case "fury":
      check(game.stats.ext.renewalFury>0 && !game.buffValue("haste"), "renewal-fury-no-haste");
      return;
    case "auto_counter":
      check(damage() > 0, "auto-counter-damages-attacker");
      return;
    case "safety_wall":
    case "kaupe": {
      const key = id === "safety_wall" ? "safetywall" : "kaupe";
      const charges = game.buffValue(key);
      const hp = game.hp;
      game.god = false;
      game.hurtPlayer(20, enemy, true);
      check(charges === 3 && game.hp === hp && game.buffValue(key) === 2, "native-guard-negates-hit-and-spends-charge");
      return;
    }
    case "kaizel":
      game.god = false;
      game.hurtPlayer(game.stats.maxHp * 2, enemy, true);
      check(Math.abs(game.hp - game.stats.maxHp * .5) < 1 && game.buffValue("kaizel") === 0,
        "kaizel-revives-once-at-half-health");
      return;
    case "kaahi": {
      game.god = false;
      const hp = game.hp;
      game.hurtPlayer(20, enemy, true);
      check(Math.abs(game.hp - (hp - 20 + game.stats.maxHp * .02)) < 1,
        "kaahi-heals-two-percent-on-incoming-hit");
      return;
    }
    case "sanctuary": {
      weapon.timer = 1e8;
      const heal = game.healPlayer.bind(game);
      const pulses = [];
      game.healPlayer = amount => {
        pulses.push(amount);
        return heal(amount);
      };
      for (let frame = 0; frame < 24; frame++) game.tick(1 / 30);
      const expected = game.stats.maxHp * .0075;
      check(pulses.some(amount => Math.abs(amount - expected) < 1e-9), "sanctuary-heals-player-in-field");
      const count = pulses.length;
      game.player.x += 300;
      for (let frame = 0; frame < 24; frame++) game.tick(1 / 30);
      check(pulses.length === count, "sanctuary-healing-stops-outside-field");
      return;
    }
    case "call_spirits":
    case "summon_flora":
    case "call_homunculus": {
      const {x, y} = enemy;
      for (let frame = 0; frame < 120 && damage() <= 0; frame++) {
        Object.assign(enemy, {x, y});
        game.tick(1 / 30);
      }
      check(damage() > 0, "summoned-effect-deals-skill-damage");
      return;
    }
  }
}

const spiritEffects = {
  // Keep the actual carried state and clock. Fix level, VIT, passives and
  // healing roll to isolate the spirit on Lv.4 Aid Potion at Base Lv.100.
  ro_sl_alchemist: [game => q.survivorPotionPitcherHeal({
    time:game.time, survivorSpirit:game.survivorSpirit, charExp:{level:100},
    stats:{vit:0,ext:{}}, skillLevel:()=>0
  },4,()=>0), 455, 910],
  ro_sl_crusader: [game => q.survivorSpiritDamageMultiplier(game, "shield_boomerang"), 1, 2],
  ro_sl_assasin: [game => q.survivorSpiritDamageMultiplier(game, "sonic_blow"), 1, 2],
  ro_sl_priest: [game => q.survivorSpiritDamageMultiplier(game, "holy_light"), 1, 5],
  ro_sl_hunter: [game => q.survivorBeastBaneBonus({Race: "Brute"}, 1, game) - 4, 0, game => game.stats.str],
  ro_sl_star: [game => q.survivorFusionActive({...game,survivorFusionCarried:true}), false, true],
  ro_sl_blacksmith: [game => q.survivorAdvancedAdrenalineReady(game), false, true],
  ro_sl_sage: [game => q.survivorHindsightRoll(10, 10, () => .1, q.survivorSpiritActive(game, "ro_sl_sage"), true), 5, 10],
};

function observeCarriedSpirit(game, id, check) {
  const [effect, without, withSpirit] = spiritEffects[id];
  const spirit = game.survivorSpirit;
  const time = game.time;
  try {
    game.time = Math.max(time, 600);
    check(effect(game) === (typeof withSpirit === "function" ? withSpirit(game) : withSpirit),
      "carried-spirit-effect-at-end-of-run");
    game.survivorSpirit = null;
    check(effect(game) === without, "spirit-effect-absent-without-carrying");
  } finally {
    game.time = time;
    game.survivorSpirit = spirit;
  }
}

function observeElementField(game, id, rank, check) {
  const element = {volcano: "fire", deluge: "water", ro_sa_violentgale: "wind"}[id];
  check(game.survivorRenewalBuffs.get(id)?.until === Infinity, "field-lasts-until-switched");
  if (element) {
    check(q.survivorElementMagicBonus(game.stats, element) === [10, 14, 17, 19, 20][rank - 1] &&
      q.survivorElementMagicBonus(game.stats, "neutral") === 0, "field-matching-element-damage");
  } else {
    check(q.survivorFieldAreaMultiplier(game.stats, true) === 1 - .05 * rank &&
      q.survivorFieldAreaMultiplier(game.stats, false) === 1, "land-protector-area-damage-reduction");
  }
  const replacement = id === "volcano" ? "deluge" : "volcano";
  check(q.survivorApplyField(game, {id: replacement}, 1) &&
    game.stats.ext.renewalField.id === replacement && !game.survivorRenewalBuffs.has(id), "field-switch-replaces-old-effect");
}

function observeEndowReplacement(game, id, check) {
  check(game.survivorRenewalBuffs.get(id)?.until === Infinity, "endow-lasts-until-switched");
  const replacement = id === "ro_sa_flamelauncher" ? "ro_sa_frostweapon" : "ro_sa_flamelauncher";
  const element = replacement === "ro_sa_frostweapon" ? "water" : "fire";
  check(q.survivorApplyWeaponEndow(game, {id: replacement}, 1) &&
    q.survivorEndowedWeaponElement(game, "neutral") === element &&
    !game.survivorRenewalBuffs.has(id), "endow-switch-updates-element-and-clears-old-effect");
}

// Exercise automatic supports with an enemy present and a wounded player.
// Conditional and reactive effects may need separate fixtures before they can fire.
function observeSupport(game, weapon, id) {
  const kind = q.survivorRenewal[id].kind;
  if(kind==="signumCrucis")game.auditSignumRoll=()=>0;
  const distance = kind === "hammerFall" ? 24 : kind === "iceWall" ? 160
    : ["hunterTrap", "shadowLeap"].includes(kind) ? 96 : id === "call_spirits" ? 72 : 40;
  const monster = ["signum_crucis","ro_pr_strecovery"].includes(id) ? "zombie" : id === "ro_pr_lexdivina" ? "elder_willow" : "lunatic";
  const enemy = game.spawnEnemy(monster, 1, false, {x: game.player.x + distance, y: game.player.y});
  const status = {ro_al_cure: "blind", ro_tf_detoxify: "poison"}[id];
  if (status) game.survivorPlayerStatuses = {[status]: 20};
  let damage = 0;
  const originalDamage = game.damageEnemy.bind(game);
  game.damageEnemy = (target, amount, hit) => {
    const hp = target.hp;
    const result = originalDamage(target, amount, hit);
    if (hit?.src === id) damage += hp - target.hp;
    return result;
  };
  const effectAssertions = [];
  let pendingCast;
  if (id === "ro_nj_shadowjump") {
    game.survivorHideSkill = "hiding";
    game.hiddenUntil = 20;
  }
  if (id === "ro_nj_bunsinjyutsu") game.survivorRenewalBuffs = new Map([["ninja_soul", {until: 20, apply() {}}]]);
  if (id.startsWith("ro_gs_") || id === "madness_canceller") game.survivorCoins = kind === "coin" ? 0 : 10;
  if (id === "ro_kn_onehand") game.survivorSpirit = {id: "ro_sl_knight", until: 20};
  if (id === "ro_bs_adrenaline2") game.survivorSpirit = {id: "ro_sl_blacksmith", until: 20};
  if (id === "union") game.survivorSpirit = {id: "ro_sl_star", until: 20};
  if (id === "ro_sa_magicrod" || id === "ro_sa_spellbreaker") {
    const cast = {enemy, at: 1, cancelled: false};
    pendingCast = cast;
    enemy.survivorPendingCasts = new Set([cast]);
    game.survivorIncomingSingleMagic = new Set([cast]);
  }
  if (id === "detecting") {
    game.stats.ext.renewalFalconry = true;
  }
  if (["detecting", "sight", "ruwach"].includes(id)) {
    Object.assign(enemy, {hiddenUntil: 20, survivorConcealedUntil: 20, survivorConcealOwnsHidden: true});
  }
  if (id === "ro_sa_dispell") Object.assign(enemy,{guard:100,guardUntil:20});
  if (kind === "trapRemove") {
    game.stats.ext.renewalFalconry = true;
    game.survivorHunterTraps = [{x:game.player.x+24,y:game.player.y,end:20}];
    assert.equal(q.survivorManualTrapRemoval(game,id),true);
    assert.equal(game.survivorHunterTraps.length,0);
    return {activated:true,effectAssertions:["manual-trap-removed"]};
  }
  const basic = game.weapons.find(candidate => candidate.id === game.basicAttack);
  if (basic) basic.timer = 1e8;
  game.spawnHold = true;
          game.walk?.updateFlow(game.player.x,game.player.y);
  game.god = true;
  game.expNext = 1e12;
  enemy.hp = enemy.maxHp = 1e7;
  if (id === "auto_counter") {
    weapon.timer = 0;
    weapon.onPlayerHit(game, enemy);
  }
  const start = {x: game.player.x, y: game.player.y};
  const carried=game.survivorPermanentSkills.has(id);
  const entry=carried&&game.survivorRenewalBuffs?.get(id);
  if(carried){
    assert.equal(game.survivorCanAttack(weapon),false,id);
    assert.equal(weapon.aim(game),null,id);
    if(entry){
      assert.equal(entry.until,Infinity,id);
      game.survivorRenewalBuffs.delete(id);
      game.recomputeStats();
    }
  }
  const baseline = game.stats;
  if(entry){game.survivorRenewalBuffs.set(id,entry);game.recomputeStats();}
  const initialStats = JSON.stringify(baseline);
  let observedHealing = 0;
  let soulHpCost;
  if (kind === "ninjaSoul") {
    const fire = weapon.fire;
    weapon.fire = function (battle, aim) {
      const hp = battle.hp;
      const maxHp = battle.stats.maxHp;
      const cast = fire.call(this, battle, aim);
      if (cast) soulHpCost = {actual: hp - battle.hp, expected: Math.floor(maxHp * .05)};
      return cast;
    };
  }
  for (let frame = 0; frame < 450; frame++) {
    game.hp = Math.max(1, game.stats.maxHp * .4);
    const hpBeforeTick = game.hp;
    enemy.x = game.player.x + distance;
    enemy.y = game.player.y;
    game.tick(1 / 30);
    observedHealing = Math.max(observedHealing,game.hp-hpBeforeTick);
    // The native cast counter can increment when windup starts.
    if (kind === "coin" && game.survivorCoins === 0) continue;
    if (kind === "lexDivina" && !(enemy.survivorSilenceUntil > game.time)) continue;
    if (!weapon.casting && (weapon.casts > 0 || game.activeBuffs().some(buff => buff.skill === id))) {
      if(id==="ro_pr_strecovery"){assert.ok(enemy.blindUntil>game.time);effectAssertions.push("undead-blind")}
      if (status) {
        assert.equal(game.survivorPlayerStatuses[status], undefined, "status was not cleared");
        effectAssertions.push("player-status-cleared");
      }
      if (id === "ro_sa_dispell") {
        assert.ok(!(enemy.guard > 0 && enemy.guardUntil > game.time), "enemy shield remains active");
        effectAssertions.push("enemy-shield-removed");
      }
      if (id === "detecting") {
        assert.ok(!(enemy.survivorConcealedUntil > game.time), "enemy remains concealed");
        effectAssertions.push("enemy-concealment-removed");
      }
      if (id === "ro_sa_spellbreaker") {
        assert.equal(pendingCast.cancelled,true,"enemy cast not cancelled");
        effectAssertions.push("enemy-cast-cancelled");
      }
      if (["heal","potion_pitcher"].includes(id)) {
        assert.ok(observedHealing>0,"no HP recovery observed");
        effectAssertions.push("player-hp-increased");
      }
      // Verify concrete post-cast state, not merely the cast counter. Each
      // assertion describes its limited scope; it does not certify consumption,
      // expiry, probabilities or every downstream use of the state.
      const rank = weapon.survivorBaseRank;
      const check = (condition, label) => {
        assert.ok(condition, label);
        effectAssertions.push(label);
      };
      const future = value => carried?value===Infinity:Number.isFinite(value) && value > game.time;
      const stateChecks = {
        kickStance: () => {
          const kick = {
            ro_tk_readystorm: "tornado_kick", ro_tk_readydown: "heel_drop",
            ro_tk_readyturn: "roundhouse", ro_tk_readycounter: "counter_kick",
          }[id];
          game.addWeapon(kick, false);
          const hit = {src: game.basicAttack};
          check(!q.survivorKickProc(game, enemy, {...hit, part: "技能"}, 100, () => 0),
            "kick-stance-ignores-skill-damage");
          check(q.survivorKickProc(game, enemy, hit, 100, () => 0) &&
            game.survivorKickCombo?.id === kick && game.survivorKickCombo.target === enemy,
            "kick-stance-arms-matching-follow-up");
        },
        tumble: () => {
          check(!q.survivorTumbleBlock(game, false, () => 0) && !q.survivorTumbleBlock(game, true, () => .2),
            "tumble-rejects-non-ranged-hit-and-roll-at-threshold");
          check(q.survivorTumbleBlock(game, true, () => .199) &&
            q.survivorJumpKickRatio(game, 7) === 4 * game.charExp.level, "tumble-blocks-and-empowers-flying-kick");
        },
        steal: () => {
          const victim = passiveTarget(game);
          check(!!q.survivorStealReward(game, victim, rank, {rng: () => 0}) && victim.survivorItemStolen,
            "steal-grants-one-item-from-eligible-target");
          check(!q.survivorStealReward(game, victim, rank, {rng: () => 0}), "steal-cannot-repeat-on-same-target");
        },
        mug: () => {
          const victim = passiveTarget(game);
          const zeny = game.zeny;
          check(q.survivorMug(game, victim, rank, () => 0) && game.zeny > zeny, "mug-grants-zeny");
          check(!q.survivorMug(game, victim, rank, () => 0), "mug-cannot-repeat-on-same-target");
        },
        stoneCurse: () => {
          const victim = passiveTarget(game);
          check(q.survivorStoneCurse(game, victim, q.survivorRenewal[id], rank, () => 0),
            "stone-curse-schedules-petrification");
          weapon.timer = 1e8;
          for (let frame = 0; frame < 180 && !victim.petrified; frame++) game.tick(1 / 30);
          check(victim.petrified && victim.freezeUntil === victim.survivorStone?.until &&
            victim.freezeUntil > game.time, "stone-curse-petrifies-after-delay");
        },
        selfSong: () => observeSongStats(game, id, rank, check),
        decreaseAgi: () => check(future(enemy.slowUntil), "decrease-agi-applies-slow"),
        lexDivina: () => check(future(enemy.survivorSilenceUntil) && !enemy.survivorSilencePending,
          "lex-divina-applies-delayed-silence"),
        ninjaSoul: () => check(game.stats.str - baseline.str === rank && game.stats.int - baseline.int === rank &&
          soulHpCost?.actual === soulHpCost?.expected && soulHpCost?.actual > 0, "ninja-soul-stat-bonus-and-hp-cost"),
        shadowLeap: () => check(Math.hypot(game.player.x - start.x, game.player.y - start.y) > 0 &&
          game.hiddenUntil <= game.time && !game.survivorHideSkill, "shadow-leap-moves-and-ends-hiding"),
        coin: () => check(game.survivorCoins === 1, "glittering-generates-one-coin"),
        increasing: () => check(game.stats.dex - baseline.dex === 4 && game.stats.agi - baseline.agi === 4 &&
          game.stats.ext.survivorIncreasing && game.survivorCoins === 10, "increasing-entry-no-coins"),
        adjustment: () => check(game.stats.ext.survivorAdjustment === true &&
          game.survivorCoins === 10 - (carried?0:q.survivorRenewal[id].coins ?? 0), "adjustment-bonus-and-coin-cost"),
        madnessCancel: () => check(game.stats.ext.survivorMadnessCancel === true &&
          game.survivorCoins === 10 - (carried?0:q.survivorRenewal[id].coins ?? 0), "madness-canceller-bonus-and-coin-cost"),
        magicalBullet: () => check(game.stats.ext.survivorMagicalBullet === true &&
          game.survivorCoins === 10 - (carried?0:q.survivorRenewal[id].coins ?? 0), "magical-bullet-bonus-and-coin-cost"),
        gatlingFever: () => check(game.stats.ext.survivorGatlingFever === rank &&
          game.survivorCoins === 10 - (q.survivorRenewal[id].coins ?? 0), "gatling-fever-rank-and-coin-cost"),
        cracker: () => check(game.survivorCoins === 10 - (q.survivorRenewal[id].coins ?? 0), "cracker-consumes-coin"),
        steelBody: () => check(Math.abs(game.stats.speedMult - baseline.speedMult * .5) < 1e-9,
          "steel-body-movement-penalty"),
        suffragium: () => check(game.stats.ext.priestCast === .15 * rank, "suffragium-variable-cast-reduction"),
        hindsight: () => check(game.stats.ext.renewalHindsight === rank, "hindsight-effects-use-learned-rank"),
        starComfort: () => {
          const total = game.charExp.level + game.stats.dex + game.stats.luk;
          const [key, bonus] = {
            ro_sg_sun_comfort: ["renewalSunComfort", Math.floor(total / 2)],
            ro_sg_moon_comfort: ["renewalMoonComfort", Math.floor(total / 10)],
            ro_sg_star_comfort: ["renewalStarComfort", 3 * rank],
          }[id];
          check(game.stats.ext[key] === bonus, "star-comfort-calculated-bonus");
        },
        starFusion: () => {
          check(q.survivorFusionActive(game), "fusion-active-with-link");
          const spirit = game.survivorSpirit;
          game.survivorSpirit = null;
          check(!q.survivorFusionActive(game), "fusion-inactive-without-link");
          game.survivorSpirit = spirit;
        },
        mildWind: () => {
          check(game.survivorMildWind === "holy" && q.survivorSelectAttackElement(game, "wind", "fire"),
            "mild-wind-unlocks-switching");
          check(q.survivorEndowedWeaponElement(game, "neutral") === "fire", "mild-wind-switch-changes-attack-element");
        },
        elementField: () => observeElementField(game, id, rank, check),
        autoGuard: () => check(game.survivorAutoGuard?.rank === rank && future(game.survivorAutoGuard.end), "auto-guard-rank-and-window"),
        shrink: () => check(game.survivorShrink?.rank === rank && future(game.survivorShrink.end), "shrink-rank-and-window"),
        pneuma: () => check(future(game.survivorPneuma?.end) && game.survivorPneuma.half > 0, "pneuma-field-created"),
        kyrie: () => check(future(game.survivorKyrie?.until) && game.survivorKyrie.hp === Math.floor(game.stats.maxHp*(10+2*rank)/100) && game.survivorKyrie.hits === 5+Math.floor(rank/2), "kyrie-shield-hp-and-hit-budget"),
        bladeStop: () => check(game.survivorBladeStopWait?.rank === rank && future(game.survivorBladeStopWait.until), "blade-stop-ready-window"),
        poisonReact: () => check(future(game.survivorPoisonReact?.until) && game.survivorPoisonReact.charges === Math.floor(rank/2) && game.survivorPoisonReact.boost === false, "poison-react-charge-budget"),
        energyCoat: () => check(future(game.survivorEnergyCoatUntil), "energy-coat-window"),
        endure: () => check(future(game.survivorEndure?.until) && game.survivorEndure.rank === rank && game.survivorEndure.remaining === 7, "endure-seven-hit-budget"),
        magicRod: () => check(future(game.survivorMagicRodUntil), "magic-rod-window"),
        sight: () => {
          check(future(game.survivorSightUntil), "sight-reveal-window");
          check(enemy.hiddenUntil === 0 && enemy.survivorConcealedUntil === 0 && enemy.hp === enemy.maxHp,
            "sight-reveals-without-damage");
        },
        ruwach: () => {
          check(future(game.survivorRuwachUntil), "ruwach-reveal-window");
          check(enemy.hiddenUntil === 0 && enemy.survivorConcealedUntil === 0 && enemy.hp < enemy.maxHp,
            "ruwach-reveals-and-damages");
        },
        impositio: () => check(game.stats.atk - baseline.atk === 5 * rank &&
          game.stats.matk - baseline.matk === 5 * rank, "impositio-atk-matk-bonus"),
        gloria: () => check(game.stats.luk - baseline.luk === 30, "gloria-luk-bonus"),
        loud: () => check(game.stats.str - baseline.str === 4, "loud-str-bonus"),
        defender: () => check(game.stats.ext.survivorDefenderRank === rank, "defender-applied-rank"),
        twohandQuicken: () => check(game.stats.ext.renewalTwohandQuicken === rank &&
          Math.abs(game.stats.critChance - baseline.critChance - (2 + rank) / 100) < 1e-9,
          "twohand-quicken-critical-bonus"),
        onehandQuicken: () => check(game.stats.ext.renewalOnehandQuicken === 1, "onehand-quicken-applied"),
        weaponPerfection: () => check(game.stats.ext.renewalIgnoreSize === true, "weapon-perfection-applied"),
        maximizeWeapon: () => check(game.stats.ext.renewalMaximize === true, "maximize-weapon-applied"),
        overthrust: () => check(game.stats.ext.renewalOverthrust === 5 * rank, "overthrust-bonus"),
        adrenaline: () => check(game.stats.ext.renewalAdrenaline === rank, "adrenaline-bonus"),
        advancedAdrenaline: () => check(game.stats.ext.renewalAdvancedAdrenaline === true, "advanced-adrenaline-bonus"),
        lexAeterna: () => check(future(enemy.survivorLexUntil), "lex-target-mark"),
        signumCrucis: () => check(enemy.survivorSignumDef === 10+4*rank, "signum-defense-penalty"),
        provoke: () => check(future(enemy.survivorProvoke?.until) && enemy.survivorProvoke.defensePct===5+5*rank && !(enemy.markOf?.("provoke",game.time)>0) && Math.abs(enemy.survivorProvoke.attack-(.02+.03*rank))<1e-9, "provoke-attack-and-window"),
        esSupport: () => check(future(enemy.survivorEsEffects?.[id]), "es-target-effect-window"),
        mirrorImage: () => check(future(game.survivorMirrorImage?.end) && game.survivorMirrorImage.charges === Math.ceil(rank/2), "mirror-image-charge-budget"),
        suiton: () => check(game.survivorNinjaField?.kind === "suiton" && future(game.survivorNinjaField.end) && game.survivorNinjaField.half > 0, "suiton-field-created"),
        quagmire: () => check(game.survivorQuagmires?.some(field=>future(field.end)) && enemy.survivorQuagmire?.rank === rank && enemy.survivorQuagmire.agi === 10*rank && enemy.survivorQuagmire.dex === 10*rank, "quagmire-agi-dex-penalty"),
        iceWall: () => check(game.walk.survivorIceWalls?.size > 0 && [...game.walk.survivorIceWalls.keys()].every(index=>game.walk.mask[index]===0), "ice-wall-blocks-navigation"),
        hammerFall: () => check(!!game.survivorHammerFallPending, "hammer-fall-pending-delayed-control"),
        armorEndow: () => check(game.survivorArmorEndow === id && game.stats.ext.renewalArmorEndowElement === "Holy", "holy-armor-element"),
        elementalEndow: () => check(game.survivorWeaponEndow === id && game.stats.ext.renewalWeaponEndowElement === ({ro_sa_flamelauncher:"fire",ro_sa_frostweapon:"water",ro_sa_lightningloader:"wind",ro_sa_seismicweapon:"earth"})[id], "weapon-element-changed"),
        aspersio: () => check(game.survivorWeaponEndow === id && game.stats.ext.renewalAspersio === true, "holy-weapon-endow"),
        enchantPoison: () => check(game.survivorWeaponEndow === id && game.stats.ext.renewalEnchantPoison === rank, "poison-weapon-endow-rank"),
        hide: () => check(future(game.hiddenUntil) && game.survivorHideSkill === id, "player-hidden"),
        enemyElement: () => check(future(enemy.survivorElementChange?.until) && enemy.survivorElementChange.element === ({ro_sa_elementfire:"Fire",ro_sa_elementground:"Earth",ro_sa_elementwater:"Water",ro_sa_elementwind:"Wind"})[id], "enemy-element-changed"),
        sightBlaster: () => check(future(game.survivorSightBlasterUntil), "sight-blaster-armed"),
        hunterTrap: () => check(game.survivorHunterTraps?.some(trap=>future(trap.end)), "hunter-trap-placed"),
      };
      stateChecks[kind]?.();
      if (kind === "native") observeNativeSupport(game, enemy, weapon, id, check, () => damage);
      if (kind === "poisonReact") {
        const charges = game.survivorPoisonReact.charges;
        check(!q.survivorPoisonReactCounter(game, enemy, () => .5), "poison-react-rejects-roll-at-threshold");
        check(q.survivorPoisonReactCounter(game, enemy, () => .499) &&
          game.survivorPoisonReact.charges === charges - 1, "poison-react-spends-charge-on-counter");
      }
      if (Object.hasOwn(spiritEffects, id)) observeCarriedSpirit(game, id, check);
      if (id === "ro_sl_knight") {
        const context = game.stats.ext.renewalLoadout;
        const original = context.weaponType;
        const weapon = game.loadout.weapon;
        const skill = q.survivorRenewal.ro_kn_onehand;
        const swordSkill = {id: "ro_kn_onehand", rank: 1};
        try {
          context.weaponType = "2hSword";
          game.loadout.weapon = {...weapon, wtype: "양손검"};
          check(!q.survivorRenewalSupport(game, swordSkill, skill), "knight-link-rejects-two-handed-sword");
          context.weaponType = "1hSword";
          check(q.survivorRenewalSupport(game, swordSkill, skill) &&
            game.stats.ext.renewalOnehandQuicken === 1, "knight-link-enables-one-handed-quicken");
        } finally {
          context.weaponType = original;
          game.loadout.weapon = weapon;
        }
      }
      if (["elementalEndow", "aspersio", "enchantPoison"].includes(kind)) {
        observeEndowReplacement(game, id, check);
      }
      const activeBuff = game.activeBuffs().some(buff => buff.skill === id);
      const statsChanged = JSON.stringify(game.stats)!==initialStats;
      observeSupportDefense(game, enemy, kind, check);
      return {activated:true,effectAssertions,casts:weapon.casts,at:game.time,
        observedHealing,activeBuff,statsChanged};
    }
  }
  return false;
}

function checkConditionalFloat(game, enemy, expected, strike) {
  const groups = [];
  game.auditFloatingNumber = (amount, parts) => {
    const emitted = [];
    groups.push({amount, parts, emitted});
    return emitted;
  };
  const queued = [];
  const schedule = game.schedule;
  const hp = enemy.hp;
  try {
    game.schedule = (delay, run) => queued.push({delay, run});
    strike();
    const damage = Math.round(hp - enemy.hp);
    assert.ok(damage > 0, "conditional hit did not land");
    if (expected === 1) {
      assert.equal(groups.length, 0, "ordinary hit was unexpectedly split");
      return;
    }
    assert.equal(groups.length, 1);
    const [{amount, parts, emitted}] = groups;
    assert.equal(amount, damage);
    assert.equal(parts.length, Math.min(damage, expected));
    assert.equal(parts.reduce((sum, part) => sum + part, 0), damage);
    for (const entry of queued.sort((a,b) => a.delay - b.delay)) entry.run();
    assert.deepEqual(emitted, parts);
    assert.equal(Math.round(hp - enemy.hp), damage, "floating number callback dealt additional damage");
  } finally {
    game.schedule = schedule;
    delete game.auditFloatingNumber;
  }
}

function verifyConditionalFloats() {
  const fixtures = [
    {job:"thief", type:"단검", skill:"double_attack", parts:2, roll:rank=>.07*rank},
    {job:"assassin", type:"카타르", skill:"double_attack", parts:2, always:true},
    {job:"gunslinger", type:"권총", skill:"chain_action", parts:2, roll:rank=>.05*rank},
    {job:"gunslinger", type:"라이플", equipType:"권총", skill:"chain_action", parts:1, always:true},
    {job:"monk", type:"Fist", skill:"ro_mo_tripleattack", parts:3, roll:()=>.3},
  ];
  const coverage = [];
  for (const {job,type,equipType=type,skill,parts,roll,always} of fixtures) {
    const c = {...q.OI(job,true),id:"qa",job,jobLevel:50,level:99,roSkills:{[skill]:10}};
    if (type === "Fist") {
      c.equipped = {};
    } else {
      const equipped = {weapon:"audit-float-weapon"};
      const weaponCharacter = itemId => ({...c,equipped,inventory:[{uid:equipped.weapon,itemId:Number(itemId),cards:[],owner:c.id}]});
      const found = Object.entries(q.Ae).find(([itemId, item]) => item.slot === "weapon" && item.wtype === equipType &&
        q.Ao(c,item) && q.survivorRenewalLoadout(weaponCharacter(itemId)).complete);
      assert.ok(found, "no mapped audit weapon: " + type);
      Object.assign(c,weaponCharacter(found[0]));
    }
    const game = new q.Is(app,q.Oc(c),{},q.yg(c),events,"prontera");
    let cases = 0;
    try {
      if (equipType !== type) game.loadout.weapon = {...game.loadout.weapon,wtype:type};
      for (let rank=1; rank<=10; rank++) {
        game.passiveRank.set(skill,rank);
        if (skill === "double_attack") game.stats.ext.renewalDoubleAttack = rank;
        if (skill === "ro_mo_tripleattack") game.stats.ext.renewalTripleAttack = rank;
        const checks = always ? [[.01,parts]] : [[.01,parts],[roll(rank),1]];
        for (const [random, expected] of checks) {
          const enemy = passiveTarget(game);
          game.auditBasicRoll = () => random;
          const hit = {src:game.basicAttack,element:"neutral"};
          const profile = q.survivorBasicAccuracy(game,enemy,100,hit,game.auditBasicRoll);
          assert.ok(profile?.landed, JSON.stringify({job,type,rank,random,expected,profile,basic:game.basicAttack,weapon:game.weaponBasic}));
          assert.equal(profile.profile.hits, expected, JSON.stringify({job,type,rank,random,expected,profile}));
          checkConditionalFloat(game, enemy, expected, () => game.damageEnemy(enemy,100,hit));
          cases++;
        }
      }
    } finally {
      game.destroy();
    }
    coverage.push({skill, type, cases});
  }
  const id = "ro_nj_issen", c = {...q.OI("ninja",true),id:"qa",job:"ninja",jobLevel:50,level:99,roSkills:{[id]:10}};
  const game = new q.Is(app,q.Oc(c),{},q.yg(c),events,"prontera");
  try {
    for (let charges=0; charges<=5; charges++) {
      const enemy = passiveTarget(game);
      prepareAttack(game,q.survivorRenewal[id],id,enemy);
      game.survivorMirrorImage = {end:game.time+5,charges};
      game.hp = game.stats.maxHp;
      const weapon = game.configureWeapon(q.we[id].create());
      weapon.mod = () => ({dmg:0,hit:{},reach:0});
      weapon.survivorBaseRank = 10;
      checkConditionalFloat(game,enemy,charges ? charges+2 : 1,() =>
        assert.equal(weapon.fire(game,{kind:"enemy",e:enemy}),true));
    }
  } finally {
    game.destroy();
  }
  coverage.push({skill:id,cases:6});
  return coverage;
}

const results=new Map(), failures=[], attackFailures=[], supportFailures=[];
let supportCount=0, supportActivated=0;

let attackCount=0, attackRanks=0, restoredAttacks=0, passiveStats=0;
function passiveTarget(game, monster = "poring") {
  const enemy = game.spawnEnemy(monster, 1, false, {x: game.player.x + 30, y: game.player.y});
  enemy.hp = enemy.maxHp = 1e6;
  game.walk?.updateFlow(game.player.x, game.player.y);
  return enemy;
}

function passiveAttack(game, enemy, id, rank) {
  const weapon = game.configureWeapon(q.we[id].create());
  weapon.mod = () => ({dmg: 0, hit: {}, reach: 0});
  weapon.survivorBaseRank = rank;
  const hits = [];
  const originalDamage = game.damageEnemy;
  const originalSchedule = game.schedule;
  try {
    game.damageEnemy = (_enemy, damage, hit) => hits.push({damage, hit});
    game.schedule = (_delay, run) => run();
    assert.equal(weapon.fire(game, {kind: "enemy", e: enemy}), true, id);
  } finally {
    game.damageEnemy = originalDamage;
    game.schedule = originalSchedule;
  }
  assert.ok(hits.length, id);
  return hits[0];
}

function withoutPassive(game, id, operation) {
  const rank = game.passiveRank.get(id);
  game.passiveRank.delete(id);
  try {
    return operation();
  } finally {
    game.passiveRank.set(id, rank);
  }
}

function celestialPrerequisite(skill, key, requiredRank) {
  const job = "star_gladiator";
  const levels = {star_gladiator: 50};
  const validate = allocation => validateSkillAllocation(q.survivorSkillTree, job, allocation, levels, 99);
  assert.equal(validate({[skill]: 1, [key]: requiredRank}).valid, true);
  assert.ok(validate({[skill]: 1, [key]: requiredRank - 1}).errors.some(error =>
    error.key === skill && error.required === key && error.reason === "prerequisite"));
}

const conditionalPassives = {
  ro_sm_fatalblow(game) {
    const enemy = passiveTarget(game);
    for (let rank = 1; rank <= 10; rank++) {
      const before = withoutPassive(game, "ro_sm_fatalblow", () => passiveAttack(game, enemy, "bash", rank));
      const after = passiveAttack(game, enemy, "bash", rank);
      assert.equal(before.hit.stunChance ?? 0, 0);
      assert.equal(after.hit.stunChance ?? 0, Math.max(0, rank - 5) * game.charExp.level / 1000);
      assert.equal(after.hit.stun, rank >= 6 ? 4.5 : undefined);
      assert.equal(after.damage, before.damage);
    }
    return "bash-all-ranks-stun-with-and-without-fatal-blow";
  },
  dagger_throwing(game) {
    const enemy = passiveTarget(game);
    const before = withoutPassive(game, "dagger_throwing", () => passiveAttack(game, enemy, "shuriken", 1));
    const after = passiveAttack(game, enemy, "shuriken", 1);
    assert.equal(after.damage - before.damage, 3 * game.skillLevel("dagger_throwing"));
    return "shuriken-damage-per-trained-rank";
  },
  chain_action(game) {
    const enemy = passiveTarget(game);
    const hit = {src: game.basicAttack};
    assert.equal(game.loadout.weapon.wtype, "권총");
    const profile = roll => q.survivorBasicAccuracy(game, enemy, 100, hit, () => roll);
    const atThreshold = game.skillLevel("chain_action") * .05;
    const twoHits = profile(atThreshold - .001);
    assert.equal(twoHits.chain, true);
    assert.equal(twoHits.profile.multiplier, 2);
    assert.equal(profile(atThreshold).chain, false);
    assert.equal(withoutPassive(game, "chain_action", () => profile(0)).chain, false);
    const pistol = game.loadout.weapon;
    try {
      game.loadout.weapon = {...pistol, wtype: "라이플"};
      assert.equal(profile(0).chain, false);
    } finally {
      game.loadout.weapon = pistol;
    }
    return "pistol-basic-attack-double-hit-profile";
  },
  peco(game, character) {
    assert.equal(game.loadout.survivorMounted, true);
    assert.equal(q.yg({...character, roSkills: {}}).survivorMounted, false);
    return "learned-riding-enables-mount";
  },
  ro_rg_snatcher(game) {
    const enemy = passiveTarget(game);
    const hit = {src: game.basicAttack, survivorCritical: false};
    assert.equal(q.survivorGankProc(game, enemy, {...hit, part: "技能"}, 100, () => 0), false);
    assert.equal(q.survivorGankProc(game, enemy, hit, 100, () => 0), true);
    assert.equal(enemy.survivorItemStolen, true);
    assert.equal(q.survivorGankProc(game, enemy, hit, 100, () => 0), false);
    return "gank-normal-hit-rewards-once";
  },
  ro_sg_feel() {
    for (const [rank, family] of ["SUN", "MOON", "STAR"].entries()) {
      celestialPrerequisite("SG_" + family + "_COMFORT", "SG_FEEL", rank + 1);
    }
    return "celestial-comfort-family-prerequisites";
  },
  ro_sg_hate() {
    for (const [rank, family] of ["SUN", "MOON", "STAR"].entries()) {
      celestialPrerequisite("SG_" + family + "_ANGER", "SG_HATE", rank + 1);
    }
    return "celestial-anger-family-prerequisites";
  },
  ro_sg_knowledge() {
    celestialPrerequisite("SG_FUSION", "SG_KNOWLEDGE", 9);
    return "fusion-knowledge-rank-nine-prerequisite";
  },
};
let passiveConditionsPassed = 0;
for(const [job,entry] of Object.entries(q.survivorSkillTree.jobs)){
 for(const target of entry.skills){
  const id=target.id;
  for(let rank=0;rank<=target.max;rank++){
    const effect=q.survivorTreeEffect(id,rank);
    assert.match(effect,/[一-龥]/u,id);
    assert.doesNotMatch(effect,/undefined|NaN|暫停使用/u,id);
    assert.equal(effect.startsWith("Lv.1 預覽"),rank===0,id);
  }
  const previous=results.get(id);
  if(previous){previous.jobs.push(job);continue;}
  const skill=q.survivorRenewal[id],def=q.we[id];
  const route=def?.kind==="utility"?"utility":q.survivorAttackCard(id)?"attack":
    q.survivorAutomaticSupport(id)?"support":def?.kind==="passive"?"passive":"manual";
  const result={id,name:skill?.name??id,jobs:[job],route,configuration:"pending",
    previewEquipment:"pending",activation:"pending",restore:"pending",ranks:[],issues:[]};
  results.set(id,result);
  if(!skill||!def){failures.push([job,id,"Skill missing from built registry"]);continue;}
  if(route==="utility"){
    result.configuration="classified";
    result.previewEquipment="not-applicable";
    result.restore="not-applicable";
    continue;
  }
  const previewCharacter=q.survivorPreviewCharacter(job);
  if(!q.survivorEquipPreviewWeapons(previewCharacter,[id])){
    result.previewEquipment="failed";
    failures.push([job,id,"No compatible preview equipment"]);
    continue;
  }
  result.previewEquipment="passed";
  let c={...q.OI(job,true),id:'qa',job,jobLevel:50,level:99,look:{gender:'m',hair:0,hairColor:0,cloth:0},roSkills:{[id]:target.max}};
  if(id==="ro_kn_onehand")c.roSkills.ro_kn_twohandquicken=10;
  if(id==="ro_bs_adrenaline2")c.roSkills.ro_bs_adrenaline=5;
  if(id==="beast_strafing")c.jobProgress={archer:{level:50,skills:{double_strafe:10}}};
  if(id==="brandish_spear")c.roSkills.peco=1;
  if(id==="ro_rg_snatcher")c.roSkills.steal=10;
  if(id==="ro_cr_shrink")c.roSkills.auto_guard=10;
  if(id==="hindsight")c.roSkills.firebolt=10;
  if(id==="union")c.roSkills.ro_sl_star=1;
  if(["ro_bs_adrenaline","ro_bs_overthrust","ro_bs_adrenaline2"].includes(id)){
    c.inventory=[...c.inventory,{uid:"audit-axe",itemId:1302,cards:[],owner:c.id}];
    c.equipped={weapon:"audit-axe"};
  }
  if(def.weapons&&!def.weapons.includes(q.yg(c).weapon?.wtype)){
   const found=Object.entries(q.Ae).find(([,item])=>item.slot==="weapon"&&def.weapons.includes(item.wtype)&&q.Ao(c,item));
   if(!found){failures.push([job,id,'No usable weapon '+def.weapons]);continue;}
   c.inventory=[...c.inventory,{uid:'audit-weapon',itemId:Number(found[0]),cards:[],owner:c.id}];
   c.equipped={...c.equipped,weapon:'audit-weapon'};
  }
  if(def.needsShield&&!q.yg(c).shield){
   const found=Object.entries(q.Ae).find(([,item])=>item.slot==="shield"&&q.Ao(c,item));
   if(!found){failures.push([job,id,'No usable shield']);continue;}
   c.inventory=[...c.inventory,{uid:'audit-shield',itemId:Number(found[0]),cards:[],owner:c.id}];
   c.equipped={...c.equipped,shield:'audit-shield'};
  }
  let g;
  try{
   const loadout=q.yg(c);
   if(id!=="hindsight")loadout.survivorAttackRanks=q.survivorAttackCard(id)?{[id]:loadout.survivorAttackRanks[id]}:{};
   g=new q.Is(app,q.Oc(c),{},loadout,events,"prontera");
   const rank=Math.min(target.max,skill.rank);
   result.expectedRankCount=rank;
   if(q.survivorAttackCard(id)){
    assert.equal(loadout.survivorAttackRanks[id],rank);
    assert.equal(g.weapons.filter(w=>w.id===id).length,1,id);
    assert.ok(g.slots.includes(id)&&!g.freshChoices().some(card=>card.id===id),id);
    assert.equal(g.skillLevel(id),1);
    result.configuration="passed";
    attackCount++;
    try {
      const saved = JSON.parse(JSON.stringify(g.snapshot()));
      g.destroy();
      g = new q.Is(app,q.Oc(c),{},loadout,events,"prontera");
      g.restore(saved);
      assert.equal(g.skillLevel(id),1,"saved attack missing after restore");
      restoredAttacks++;
      result.restore="passed";
      try {
        const observation=verifyAttack(g,skill,id,rank,true);
        result.ranks.push({rank,status:"passed",observation});
        attackRanks++;
      } catch(error) {
        result.ranks.push({rank,status:"failed",message:error.message});
        attackFailures.push([job,id,`Lv.${rank}: ${error.message}`]);
      }
      for(let learnedRank=1;learnedRank<rank;learnedRank++){
        const adjusted={...loadout,survivorAttackRanks:{...loadout.survivorAttackRanks,[id]:learnedRank}};
        try {
          g.destroy();
          g=undefined;
          g=new q.Is(app,q.Oc(c),{},adjusted,events,"prontera");
          g.restore(saved);
          const observation=verifyAttack(g,skill,id,learnedRank,true);
          result.ranks.push({rank:learnedRank,status:"passed",observation});
          attackRanks++;
        } catch(error) {
          result.ranks.push({rank:learnedRank,status:"failed",message:error.message});
          attackFailures.push([job,id,`Lv.${learnedRank}: ${error.message}`]);
        }
      }
    } catch(error) {
      attackFailures.push([job,id,error.message]);
    }
   }else if(q.survivorAutomaticSupport(id)){
    assert.equal(loadout.survivorSupportRanks[id],rank);
    const weapon = g.weapons.find(w=>w.id===id);
    assert.equal(weapon?.survivorBaseRank,rank,'support absent');
    result.configuration="passed";
    supportCount++;
    try {
      if(id==="ro_gs_increasing"){
        const entry=g.survivorRenewalBuffs.get(id);
        assert.equal(entry.until,Infinity);
        const hit=g.stats.ext.renewalDerived.hit,apply=entry.apply;
        entry.apply=stats=>{apply(stats);stats.ext.survivorIncreasing=false};
        g.recomputeStats();
        assert.equal(hit-g.stats.ext.renewalDerived.hit,20);
        entry.apply=apply;g.recomputeStats();
      }
      const observation=observeSupport(g,weapon,id);
      result.supportFx=[...g.auditSupports?.[id]??[]];
      if (observation?.activated) {supportActivated++;result.activation="passed";result.supportObservation=observation;}
      else supportFailures.push([job,id,"no activation observed"]);
    } catch (error) {
      supportFailures.push([job,id,error.message]);
    }
   }else if(def.kind==="passive"){
    assert.equal(g.passiveRank.get(id),rank);
    result.configuration="passed";
    if (Object.hasOwn(conditionalPassives, id)) {
      result.passiveEffect = conditionalPassives[id](g, c);
      passiveConditionsPassed++;
      result.activation = "passed";
    } else {
      const withPassive=JSON.stringify(g.stats);
      g.passiveRank.delete(id);
      g.passives.delete(id);
      g.recomputeStats();
      assert.notEqual(JSON.stringify(g.stats),withPassive,"passive did not alter combat stats");
      passiveStats++;
      result.activation="passed";
    }
   }else if(id==="ro_wz_estimation"){
    assert.equal(loadout.survivorEstimation,true);
    result.configuration="passed";
   }else if(id==="ro_mo_bodyrelocation"){
    assert.equal(loadout.survivorRelocation,true);
    result.configuration="passed";
   }else throw Error('no battle route');
  }catch(error){failures.push([job,id,error.message]);}
  finally{g?.destroy();}
 }
}
const upperCatalog=JSON.parse(readFileSync(new URL("./survivor-upper.json",import.meta.url)));
const druidCatalog=JSON.parse(readFileSync(new URL("./survivor-druid.json",import.meta.url)));
for(const {key} of Object.values(druidCatalog)){
  assert.ok(!Object.hasOwn(upperCatalog,key),key);
  const icon=manifest.icons[key.toLowerCase()];
  assert.ok(icon&&existsSync(new URL(icon,prefix)),key);
}
Object.assign(upperCatalog,druidCatalog);
for(const row of Object.values(upperCatalog).filter(r=>r.kro)){
  const icon=manifest.icons[row.key.toLowerCase()];
  assert.ok(icon && existsSync(new URL(icon,prefix)), row.key);
}
for(let id=980100;id<=980111;id++){
  const gear=manifest.items[id];
  assert.doesNotMatch(gear.description.join(""),/使用星際徽章圖示|使用星雲防具圖示/);
  for(const [field,suffix] of [["icon",""],["art","_art"]]){
    assert.ok(gear[field].startsWith("capsule/"+id+suffix+".") && existsSync(new URL(gear[field],prefix)), gear[field]);
  }
}
const upperIds=Object.values(upperCatalog).map(r=>r.id);
if(process.env.SURVIVOR_EXPANDED_AUDIT){
 const skills=Object.values(upperCatalog).filter(r=>r.expanded).map(({label,name,id,key,max,owners})=>({
   label,name,id,key,max,owners,kind:q.survivorRenewal[id]?.kind
 }));
 writeFileSync(process.env.SURVIVOR_EXPANDED_AUDIT,JSON.stringify(skills,null,2));
}
const deferred=Object.values(JSON.parse(readFileSync(new URL("./survivor-deferred.json",import.meta.url))));
assert.equal(new Set([...upperIds,...deferred.map(r=>r.id)]).size,741+76);
for(const r of deferred)assert.equal(q.survivorRenewal[r.id],undefined);
for(const {id,key,max} of Object.values(upperCatalog)){
  assert.equal(q.survivorRenewal[id]?.key,key);
  assert.equal(q.survivorRenewal[id].rank,max);
  if(q.survivorRenewal[id].kind==="highUtility"){
    assert.equal(q.we[id].kind,"utility",id);
    assert.ok(!q.we[id].create&&!q.we[id].passive,id);
  }else assert.ok(q.we[id]?.create||q.we[id]?.passive,id);
}
// First Aid is equipment-only. Both sets are exercised by verifyCapsuleGrants.
const existingIds=["ro_nv_firstaid",...results.keys(),...highIds,...q.survivorHighData.wizardPrereqs.map(r=>r.id),...q.survivorHighData.prerequisites.map(r=>r.id)];
assert.deepEqual(upperIds.filter(id=>existingIds.includes(id)).sort(),["ro_ch_soulcollect","ro_hw_magiccrasher","ro_mg_srecovery","ro_mo_absorbspirits","ro_wz_estimation"]);
assert.deepEqual([...new Set([...existingIds,...upperIds])].sort(),Object.keys(q.survivorRenewal).sort());
for(const [stage,errors] of [["configuration",failures],["attack",attackFailures],["support",supportFailures]]){
  for(const [job,id,message] of errors){
    const skill=results.get(id);
    skill.issues.push({stage,job,message});
    if(stage==="configuration")skill.configuration="failed";
    else skill.activation="failed";
    console.error(job,id,message);
  }
}
const skills=[...results.values()];
for(const skill of skills){
  skill.ranks.sort((a,b)=>a.rank-b.rank);
  if(skill.route==="attack"&&skill.ranks.length&&skill.activation!=="failed"){
    skill.activation=skill.ranks.some(rank=>rank.status==="failed")?"failed":"passed";
  }
}
let expedition;
try {
  expedition = verifySoloExpedition();
} catch (error) {
  expedition = {error: error.message};
  console.error("Solo expedition acceptance failed", error);
}
const finaleCases = verifyExpeditionFinales();
const finaleFailures = finaleCases.filter(result => result.error).length;
const combatSkills=skills.filter(skill=>skill.route!=="utility");
const fxInventory=JSON.parse(readFileSync(new URL("survivor-character-fx-audit.json", import.meta.url))).skills;
const assets=combatSkills.map(({id,route,ranks,supportFx=[]})=>{
  const entry=fxInventory[id];
  const references=new Map();
  const record=(phase,key,source)=>{
    const index=phase+":"+key;
    if(!references.has(index)) references.set(index,{phase,key,sources:[]});
    references.get(index).sources.push(source);
  };
  for(const [phase,keys] of Object.entries(entry?.assets??{})){
    for(const key of [keys].flat()) record(phase,key,"inventory");
  }
  const impact=q.survivorRenewalImpactFx[id];
  const projectile=q.survivorThrownFx[id]?.[0];
  if(impact) record("impact",impact,"runtime");
  if(projectile) record("projectile",projectile,"runtime");
  const candidates=[...references.values()].map(reference=>{
    const key=reference.key;
    const path=manifest.str[key]??manifest.sprites[key]??manifest.fxTextures[key]??manifest.sounds[key];
    return {...reference,path:path??null,fileExists:!!path&&existsSync(new URL(path,prefix))};
  });
  const preloads = [...q.survivorCombatEffectAssets(new Set([id]))].sort();
  const impactRequests = [...new Set([...supportFx,...ranks.flatMap(rank=>rank.observation?.observedImpactRequests??[])])].sort();
  return {id,route,listed:!!entry,candidates,preloads,impactRequests,
    unmappedImpactRequests:impactRequests.filter(key=>!manifest.str[key]&&!manifest.advancedEffects?.[key]&&!manifest.sprites[key]&&!manifest.fxTextures[key])};
});
const missingFxRows=assets.filter(row=>!row.listed).map(row=>row.id);
const missingFxFiles=assets.flatMap(row=>row.candidates.filter(asset=>!asset.fileExists).map(asset=>({id:row.id,...asset})));
const missingFxPreloads=assets.flatMap(({id,preloads})=>preloads.filter(key=>{
  const path=manifest.str[key]??manifest.advancedEffects?.[key]??manifest.sprites[key];
  return !path||!existsSync(new URL(path,prefix));
}).map(key=>({id,key})));
const attackImpactRoutes=assets.filter(row=>row.route==="attack"&&row.impactRequests.length>0);
// These paths use native or persistent ground renderers rather than svCorePlayImpact.
// A source mapping is not evidence of actual browser playback.
const alternateEffectRoutes = {
  ro_ht_landmine:"native-trap-blast", ro_ht_blastmine:"native-trap-blast",
  claymore_trap:"native-trap-blast", blitz_beat:"native-blitz",
  venom_dust:"persistent-ground-str", ro_as_splasher:"delayed-ground-str",
};
for(const row of assets) if(alternateEffectRoutes[row.id]) row.alternateEffectRoute=alternateEffectRoutes[row.id];
for(const [id,key] of Object.entries({"concentration":"str_concentration","angelus":"str_angelus","blessing":"fx_blessing","decrease_agi":"str_dust","heal":"str_holyhit","increase_agi":"fx_blessing","potion_pitcher":"str_holyhit","ro_bs_hammerfall":"fx_stun","ro_gs_glittering":"fx_coin","ro_gs_increasing":"fx_blessing","crazy_uproar":"str_loud","energy_coat":"str_energycoat","stone_curse":"str_stonecurse","ro_mo_bodyrelocation":"fx_smoke","endure":"str_guardstance","provoke":"str_provoke","ro_wz_icewall":"fx_freeze","ro_wz_quagmire":"str_dust"})){
  assert.ok(q.survivorCombatEffectAssets(new Set([id])).has(key),id+" support FX preload missing");
}
const flingEffect=assets.find(row=>row.id==="ro_gs_fling");
assert.ok(flingEffect?.preloads.includes("fx_coin"),"Fling coin effect preload missing");
assert.ok(flingEffect?.impactRequests.includes("fx_coin"),"Fling coin impact not requested");
const attackEffectRouteGaps=assets.filter(row=>row.route==="attack"&&!row.impactRequests.length&&!row.alternateEffectRoute).map(row=>row.id);
const rankCoverage=skills.filter(skill=>skill.route==="attack").map(skill=>{
  const expected=Array.from({length:skill.expectedRankCount??0},(_,i)=>i+1);
  const actual=skill.ranks.filter(rank=>rank.status==="passed").map(rank=>rank.rank);
  return {id:skill.id,expected,actual,complete:expected.length>0&&JSON.stringify(expected)===JSON.stringify(actual)};
});
const incompleteRanks=rankCoverage.filter(row=>!row.complete);
const traceCoverage=skills.filter(skill=>skill.route==="attack").flatMap(skill=>skill.ranks.map(rank=>({id:skill.id,rank:rank.rank,passed:rank.status==="passed"&&rank.observation?.traceIntegrity==="passed"})));
const traceFailures=traceCoverage.filter(row=>!row.passed);
const statusPayloadCoverage = Object.keys(attackStatusExpectations).map(id => {
  const skill = skills.find(result => result.id === id);
  const expected = skill?.expectedRankCount ?? 0;
  const passed = skill?.ranks.filter(rank => rank.observation?.statusPayloadVerification).length ?? 0;
  return {id, expected, passed, complete: expected > 0 && passed === expected};
});
for(const row of incompleteRanks) console.error("Incomplete attack rank coverage",row.id,row.expected,row.actual);
const floatingNumberCoverage = Object.keys(floatingExpectations).map(id => {
  const skill = skills.find(result => result.id === id);
  const expected = skill?.expectedRankCount ?? 0;
  const passed = skill?.ranks.filter(rank => rank.observation?.floatingNumberVerification).length ?? 0;
  return {id, expected, passed, complete: expected > 0 && passed === expected};
});
const continuations=skills.flatMap(skill=>skill.ranks.flatMap(rank=>rank.observation?.continuation??[]));
const continued=continuations.filter(trace=>trace.completedWindow).length;
const supportEffectCoverage=skills.filter(skill=>skill.route==="support").map(skill=>({id:skill.id,activation:skill.activation,effectAssertions:skill.supportObservation?.effectAssertions??[],observedHealing:skill.supportObservation?.observedHealing??null,activeBuff:skill.supportObservation?.activeBuff??null,statsChanged:skill.supportObservation?.statsChanged??null}));
const unsupportedEffects = supportEffectCoverage.filter(row => !row.effectAssertions.length).map(row => row.id);
const configured=skills.filter(skill=>skill.configuration==="passed").length;
const classified=skills.filter(skill=>skill.configuration==="classified").length;
const failed=skills.filter(skill=>skill.issues.length).length;
const conditionalFloatingCoverage=verifyConditionalFloats();
const summary=[
  expedition.error ? "普隆德拉遠征驗收失敗" : `普隆德拉 600 秒終局、續戰及引擎結算通過（${expedition.mvpSpawns[0].id}）`,
  `全一般單人地圖終局邊界 ${finaleCases.length - finaleFailures}／${finaleCases.length}`,
  `配置通過 ${configured}／${skills.length-classified}，局外功能分類 ${classified} 項`,
  `攻擊技能 ${attackCount} 招，通過 ${attackRanks} 個施放等級案例，${restoredAttacks} 招完成續戰還原`,
  `攻擊技能完整等級覆蓋 ${rankCoverage.length-incompleteRanks.length}／${rankCoverage.length} 招`,
  `傷害與異常事件紀錄一致性 ${traceCoverage.length-traceFailures.length}／${traceCoverage.length} 項`,
  `異常參數正式建置比對 ${statusPayloadCoverage.filter(row=>row.complete).length}／${statusPayloadCoverage.length} 招，${statusPayloadCoverage.reduce((sum,row)=>sum+row.passed,0)} 個等級案例`,
  `多段浮字比對 ${floatingNumberCoverage.filter(row=>row.complete).length}／${floatingNumberCoverage.length} 招，${floatingNumberCoverage.reduce((sum,row)=>sum+row.passed,0)} 個等級案例`,
  `條件式浮字比對 ${conditionalFloatingCoverage.reduce((sum,row)=>sum+row.cases,0)} 個案例`,
  `全等級延遲傷害與異常觀測完成 ${continued}／${attackRanks} 項`,
  `特效清冊 ${assets.length-missingFxRows.length}／${assets.length} 招，${assets.filter(row=>row.candidates.length).length} 招有清冊或程式的素材對應`,
  `共用特效預載 ${assets.filter(row=>row.preloads.length).length} 招，命中特效呼叫觀測 ${attackImpactRoutes.length} 招，其他已知程式路徑 ${Object.keys(alternateEffectRoutes).length} 招，尚無路徑證據 ${attackEffectRouteGaps.length} 招`,
  `輔助技能觸發 ${supportActivated}／${supportCount} 招`,
  `輔助技能具獨立效果斷言 ${supportEffectCoverage.filter(row=>row.effectAssertions.length).length}／${supportCount} 招`,
  `被動能力變化 ${passiveStats} 項，條件式或前置技能 ${passiveConditionsPassed}／${Object.keys(conditionalPassives).length} 項通過正式建置驗收`,
  `本輪有 ${failed} 項技能發生自動驗收失敗`,
];
const pending=[
  "條件式被動已測觸發條件及前置，瀏覽器視聽表現仍需獨立驗收",
  "已記錄各級延遲傷害與異常，隨機事件的長期分布仍待比對",
  "正式瀏覽器的動畫、音效、木樁操作與完整遠征",
];
const automatedPassed=finaleCases.length>0&&finaleFailures===0&&!expedition.error&&failed===0&&incompleteRanks.length===0&&traceFailures.length===0&&statusPayloadCoverage.every(row=>row.complete)&&floatingNumberCoverage.every(row=>row.complete)&&continued===attackRanks&&!missingFxRows.length&&!missingFxFiles.length&&!missingFxPreloads.length&&!unsupportedEffects.length;
console.log(summary.join("\n"));
for (const id of unsupportedEffects) console.error("Missing support effect assertion", id);
for (const id of missingFxRows) console.error("Missing effect inventory entry",id);
for (const asset of missingFxFiles) console.error("Missing built effect asset",asset.id,asset.phase,asset.key);
for (const asset of missingFxPreloads) console.error("Missing preload effect asset",asset.id,asset.key);
if(process.argv[3]){
  const effectAssets={scope:"manifest, shared preload and observed impact call sites; browser playback pending",missingFxRows,missingFxFiles,missingFxPreloads,attackEffectRouteGaps,skills:assets};
  writeFileSync(process.argv[3],JSON.stringify({automatedPassed,summary,pending,skills,rankCoverage,traceCoverage,statusPayloadCoverage,floatingNumberCoverage,conditionalFloatingCoverage,supportEffectCoverage,effectAssets,expedition,finaleCases},null,2)+"\n");
}
if(process.env.GITHUB_STEP_SUMMARY){
  const issues=skills.flatMap(skill=>skill.issues.map(issue=>`- ${skill.name} (${skill.id}) · ${issue.stage} · ${issue.message}`));
  const report=["## 技能批次驗收",...summary.map(line=>"- "+line),
    "### 待驗",...pending.map(line=>"- "+line),...(issues.length?["### 失敗",...issues]:[])];
  appendFileSync(process.env.GITHUB_STEP_SUMMARY,report.join("\n")+"\n");
}
// Keep the live combat benchmark's clocks, storage, RNG and instrumentation
// isolated from the skill audit. The scoped smoke tests above exit separately.
// Reference gear and DPS campaigns are a separate, explicitly selected job.
if(automatedPassed&&!process.env.SURVIVOR_BUILT_SCOPE&&process.env.SURVIVOR_COMBAT_BENCHMARK==="1"){
  const dir=process.argv[3]?dirname(resolve(process.argv[3])):'artifacts';
  execFileSync(process.execPath,['scripts/test-survivor-runes-built.mjs',process.argv[2]??'dist',
    '--benchmark','--seconds=60','--out='+resolve(dir,'survivor-combat')],{stdio:'inherit'});
}
// The equipment report can leave stdout buffered when CI pipes the log.
await new Promise(resolve=>process.stdout.write("",resolve));
process.exit(automatedPassed?0:1);
