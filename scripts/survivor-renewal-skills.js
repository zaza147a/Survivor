// Renewal data and audited effects shared by the game and the skill preview.
// Pandas battle.cpp Green Aura: apply once per positive hit, after other
// multipliers, before damage accounting. Never convert a miss into 1 damage.
function survivorRaidDamage(enemy,amount,game){
  if(game?.towerRun?.world)return amount>0?amount/10000:0;
  if(game?.trainingDamage?.custom===true){
    // Millionths of one percent keep the preset ratios exact near 100%.
    const remaining=100000000-game.trainingDamage.reduction;
    if(amount<=0||remaining===100000000)return amount;
    if(!remaining)return 0;
    return Math.max(1,Math.floor(amount*remaining/100000000));
  }
  if(game?.script?.survivorRaid?.custom)return amount>0?Math.max(1,Math.floor(amount/gauntletDamageDivisor)):amount;
  if(game?.towerRun)return towerDamage(game.towerRun.floor,amount);
  const sourceId=game?.script?.survivorExpedition?.sourceId;
  const area=sourceId&&survivorAreas[sourceId];
  if(amount>0&&area?.hard){
    // Keep the two reductions multiplicative and round once per positive hit.
    const mapRate=10000-Math.round(100*(area.reduction??90));
    const extra=area.mvpExtraReduction??(area.reduction===99?0:90);
    const bossRate=enemy?.def?.boss==="mvp"?100-extra:100;
    return Math.max(1,Math.floor(amount*mapRate*bossRate/1000000));
  }
  const id=enemy?.def?.id;
  if(!(amount>0)||!id?.startsWith?.("raid_"))return amount;
  const rate=survivorMonsterCatalog[survivorMonsterMapping[id]]?.RaidDamageTaken;
  if(rate==null)throw Error("Missing raid damage rate: "+id);
  return Math.max(1,Math.floor(amount*rate/100));
}
const survivorRenewal = survivorSkillCatalog.renewal;
const survivorRenewalWeapons = {
  swordMastery: ["검", "단검"], twohandMastery: ["양손검"], spearMastery: ["창", "양손창"],
  axeMastery: ["도끼", "양손도끼", "검"], maceMastery: ["클럽"], katarMastery: ["카타르"],
};
const survivorRenewalElements = {
  Neutral: "無", Water: "水", Earth: "地", Fire: "火", Wind: "風",
  Poison: "毒", Holy: "聖", Dark: "暗", Ghost: "念", Undead: "不死", Weapon: "武器",
};
const survivorRenewalClients = {
  sonic_blow: {weapons:["카타르"]},
  grimtooth: {weapons:["카타르"]},
  "ro_bs_hammerfall": {weapons: ["단검","검","도끼","양손도끼","클럽"]},
  "shield_boomerang": {needsShield: true},
  auto_guard: {needsShield: true},
  ro_cr_shrink: {needsShield: true},
  shield_charge: {needsShield: true},
  ro_cr_defender: {needsShield: true},
  brandish_spear: {weapons: ["창", "양손창"]},
  ro_kn_twohandquicken: {weapons: ["양손검"]},
  ro_kn_onehand: {weapons: ["검"]},
  "ro_kn_spearstab": {weapons: ["창", "양손창"]},
  "pierce": {weapons: ["창", "양손창"]},
  "spear_boomerang": {weapons: ["창", "양손창"]},
  "double_strafe": {weapons: ["활"]},
  "beast_strafing": {weapons: ["활"]},
  "arrow_shower": {weapons: ["활"]},
  "arrow_repel": {weapons: ["활"]},
  "rapid_shower": {weapons: ["권총"]},
  desperado: {weapons: ["권총"]},
  ground_drift: {weapons: ["그레네이드건"]},
  ro_gs_gatlingfever: {weapons: ["개틀링건"]},
  ro_gs_piercingshot: {weapons: ["권총", "라이플"]},
  "spread_attack": {weapons: ["샷건"]},
  "ro_gs_dust": {weapons: ["샷건"]},
  "ro_gs_fullbuster": {weapons: ["샷건"]},
  "huuma": {weapons: ["수리검"]},
};
const survivorNativeDescriptions = {
  auto_guard: "暫時取得物理攻擊格擋機率。",
  spear_quicken: "長矛加速術依敏捷增加攻速，每級增加 3 暴擊與 2 迴避。",
  auto_counter: "擺出反擊姿勢，受到近身攻擊時反擊。",
  fire_pillar: "設置會對靠近敵人發動的火柱。",
  meteor_storm: "在指定區域落下多顆火屬性隕石。",
  storm_gust: "在指定區域持續造成水屬性魔法傷害，並使敵人冰凍。",
  frost_nova: "在周圍施放冰凍波，造成水屬性傷害並有機率冰凍。",
  sanctuary: "HP 低於 70% 時自動生成光耀之堂，回復友方並傷害不死魔物。",
  magnus_exorcismus: "以聖屬性魔法持續攻擊指定地面上的適用目標。",
  blitz_beat: "命令獵鷹攻擊目標及其周圍的敵人。",
  homunculus: "取得使用生命體相關技能的資格。",
  call_homunculus: "召喚生命體協助戰鬥。基因學者、生命締造者可在技能樹選一種生命體 S，攜帶本技能時套用其主人增益。",
  summon_flora: "召喚植物型魔物。",
  demonstration: "向目標位置投擲火煙瓶，每秒造成火屬性傷害。延遲結束即可再次投擲，每瓶獨立計時。",
  potion_pitcher: "投擲藥水回復生命。",
  call_spirits: "聚集氣彈。",
  fury: "爆氣提升暴擊 7.5＋2.5 × 技能等級，持續 180 秒。",
  asura_strike: "對單一目標造成無屬性重擊，無視防禦與迴避。傷害依 ATK 與技能等級計算，估算 SP "+survivorDamageSp.inquisitor+"，SP 消耗為 0。",
  combo_finish: "猛龍誇強可直接施放。",
  chain_combo: "連環全身掌可直接施放。",
  finger_offensive: "消耗氣彈遠距離攻擊。",
  kaizel: "讓自己在倒下後復活一次。",
  kaahi: "受到一般攻擊時，以技能資源換取生命回復。",
  kaupe: "抵銷一次來自敵人的攻擊。",
  cicada: "在受攻擊時迴避並退開。",
  sprint: "短暫提高移動速度。徒手時每級增加踢技 10 點傷害，Lv.7 起在跑步開始後 1 秒內急停可獲得 STR +10，持續 150 秒。",
  mild_wind: "改變攻擊屬性。",
  enchant_poison: "賦予武器毒屬性。",
  venom_dust: "在地面撒毒，使範圍內的敵人中毒。",
};
const survivorRenewalDescriptions = {
  heal: "HP 低於 70% 時自動治療自己，回復量依基礎等級、INT、技能等級和 MATK 計算。",
  decreaseAgi: "降低目標的敏捷與移動速度。",
  angelus: "每級增加 HP 上限 50，並提高體質提供的素質防禦 5%。",
  concentrate: "進場常駐提升 AGI 與 DEX。",
  increasing: "免扣硬幣。HIT +20、AGI +4、DEX +4。",
  owl: "被動增加 DEX，每級加 1。",
  vulture: "使用弓時，每級增加射程 1 格、普攻命中率 1 個百分點。",
  snakeeye: "使用槍械時，每級增加射程 1 格、命中 +1。",
  singleaction: "裝備槍械時，提升命中和攻擊速度。",
  hpRecovery: "站立時提高生命的自然恢復。",
  movingRecovery: "移動時仍可自然恢復生命。",
  swordMastery: "使用單手劍或短劍時，每級增加 4 點攻擊力。",
  twohandMastery: "使用雙手劍時，每級增加 4 點攻擊力。",
  spearMastery: "使用長矛時提高攻擊力。",
  maceMastery: "使用鈍器時，每級增加 3 點攻擊力及 1 點 CRI。",
  axeMastery: "使用斧頭或單手劍時，每級增加 3 點攻擊力。",
  katarMastery: "使用拳刃時，每級增加 3 點攻擊力。",
  dodge: "每級提高 3 點迴避。",
  fatalBlow: "習得後，6 級以上的狂擊獲得暈眩機率。",
  coin: "擲硬幣，成功時獲得硬幣，最多持有 10 枚，不消耗 Zeny。",
  hide: "僅作為技能樹前置，不會在戰鬥中自動施放。",
  teleport: "在目前地圖隨機傳送。返城選項適用於原版的地圖系統。",
  relocate: "移動到前方可通行的位置。",
};
const survivorRenewalSpecialAttack = {
  bash: "對單一敵人造成物理傷害。習得攻擊弱點時，狂擊達 6 級才可觸發暈眩。",
  magnum: "以自身為中心造成火屬性傷害。近圈倍率較高，施放後短暫附加火屬性傷害。",
  pierce: "小型敵人命中 1 次，中型 2 次，大型 3 次。",
  souls: "以念屬性追蹤目標，對不死目標有額外傷害。對無屬性 Lv.1～3 的傷害依序為 90%、70%、50%，自動略過免疫的無屬性 Lv.4 目標。",
  fireball: "在目標周圍爆炸，外圈受到的傷害為內圈的四分之三。",
  freezeDiver: "以水屬性魔法攻擊，有機率冰凍目標。",
  mammonite: "對單一目標造成物理傷害，不消耗 Zeny。",
  spearStab: "以長矛刺穿施法者與目標之間的敵人，並將命中的敵人擊退。",
  firewall: "在指定地面排列火焰，敵人接觸後受傷。火與不死屬性不會被火壁擊退。",
};

const survivorPrerequisiteOnly={
 ro_sl_rogue:"未開放卸除保護與潛行加速",ro_sl_monk:"尚無組隊及連技 SP 消耗機制",
 ro_sl_wizard:"目前不需消耗魔力礦石",ro_sl_barddancer:"尚未開放跨職演奏",
 ro_sl_soullinker:"未開放對隊友施放凱系技能",
 ro_sg_friend:"需要同隊武道家觸發",peaceful_break:"需要坐下並有其他跆拳系角色在場"
};
function survivorRenewalAllowed(id) {
  if(survivorPrerequisiteOnly[id])return false;
  return !!survivorRenewal[id] && !["review","highUtility","tradeBonus","refineBonus","copySelection","hide"].includes(survivorRenewal[id].kind);
}

function survivorRenewalValue(value, rank, fallback = 0) {
  return (Array.isArray(value) ? value[Math.max(0, Math.min(rank - 1, value.length - 1))] : value) ?? fallback;
}

// Unmodified milliseconds for the selected rank. Entry effects and manual
// actions do not use the recurring cast timers, even if the source lists them.
function survivorBaseSkillTiming(id,rank=1){
  const s=survivorRenewal[id];
  if(!s||s.triggerOnly||s.equipment||!survivorRenewalAllowed(id))return null;
  if(!survivorAttackCard(id)&&!survivorAutomaticSupport(id))return null;
  if(["selfSong","trapRemove","classSpirit","mildWind","kickStance","tumble","starComfort","starFusion"].includes(s.kind))return null;
  // These three permanent buffs can also recast a heal or a cleanse.
  if(survivorPersistentBuff(id)&&!["SU_BUNCHOFSHRIMP","SU_GROOMING","SU_PURRING"].includes(s.key))return null;
  return {
    cd:survivorRenewalValue(s.cd,rank),delay:survivorRenewalValue(s.delay,rank),
    cast:survivorRenewalValue(s.cast,rank),fixed:survivorRenewalValue(s.fixed,rank)
  };
}

// Only explicitly audited damaging native skills enter the combat card pool.
const survivorRenewalNativeOverrides = new Set(["storm_gust","meteor_storm","fire_pillar","frost_nova","chain_combo","combo_finish","finger_offensive","asura_strike","magnus_exorcismus","demonstration","venom_dust"]);
const survivorNativeAttackIds = new Set(["demonstration","venom_dust","chain_combo","combo_finish","asura_strike","finger_offensive","magnus_exorcismus","fire_pillar","frost_nova","meteor_storm","storm_gust"]);
const survivorNativeSupportIds = new Set([
  "call_homunculus", "summon_flora", "spear_quicken", "auto_counter",
  "safety_wall", "call_spirits", "fury", "sanctuary", "kaahi", "kaizel", "kaupe", "sprint",
]);
const survivorSupportInterval=.3;
// Hostile actions (including control and debuffs) retain attack recovery.
const survivorIndependentKinds=new Set([
  "heal","firstAid","potionPitcher","detoxify","cure","statusRecovery","suffragium","selfSong",
  "steelBody","starFusion","starComfort","coin","increasing","sight","ruwach","sightBlaster",
  "ninjaSoul","mirrorImage","pneuma","autoGuard","shrink","defender","twohandQuicken",
  "onehandQuicken","advancedAdrenaline","adjustment","madnessCancel","magicalBullet",
  "gatlingFever","weaponPerfection","maximizeWeapon","adrenaline","overthrust",
  "enchantPoison","aspersio","elementalEndow","armorEndow","elementField","magicRod",
  "endure","energyCoat","hindsight","poisonReact","loud","gloria","impositio","kyrie"
]);
const survivorIndependentNative=new Set(["spear_quicken","safety_wall","call_spirits","fury","sanctuary","kaahi","kaizel","kaupe","sprint"]);
// Learned entry buffs use the passive stat pass, with carry choices from the support list.
const survivorEntrySupports=new Set(["blessing","increase_agi","angelus","concentration"]);
function survivorUsesSupportChannel(id){
  if(survivorEntrySupports.has(id))return true;
  const skill=survivorRenewal[id];
  if(skill?.kind==="statusRecovery")return false;
  if(skill?.kind==="highSupport")return !skill.control;
  return survivorIndependentNative.has(id)||survivorIndependentKinds.has(skill?.kind);
}
const survivorAutoHealingIds=new Set(["heal","ro_nv_firstaid","potion_pitcher","sanctuary"]);
function survivorNeedsHealing(game){return game.hp<game.stats.maxHp*.7;}
function survivorFirstAidReady(game){
  return !!game.stats.ext?.renewalLoadout?.capsuleProcs?.telescopeAid&&game.hp>0&&!game.player.dead&&survivorNeedsHealing(game);
}
function survivorAttackCard(id) {
  const skill = survivorRenewal[id];
  return !!skill && (skill.kind === "attack" || (skill.kind === "native" && survivorNativeAttackIds.has(id)));
}
// One map cell = one metre. Apply the combined area limit before converting to metres.
function survivorAreaScale(game, source) {
  const global = game.stats?.areaMult ?? 1;
  const weapon = source?.mod ? source : game.weapons?.find(w =>
    typeof source === "string" ? w.id === source : source && survivorRenewal[w.id] === source);
  const local = game.skillMod && weapon?.mod ? weapon.mod(game).area ?? 0 : 0;
  const p=game.runes&&runeSkill(game,weapon?.id)?.p;
  return Math.max(0, global * (1 + local))*(game.runeAura?.sand?1+.25*runeAura(game,"肉"):1)*(p&&p.includes("聚")?.7:1)*(p&&p.includes("廣")?1.4:1);
}
function survivorSpreadMeters(kind, basic, scale) {
  if (kind === "echo") return 2.5 * scale;
  return (basic ? 3 : 2) * (kind === "ranged" ? .7 : 1) * scale;
}
const survivorProjectileBasics = new Set(["atk_bow","atk_gun","atk_shuriken","atk_instrument","atk_rod","atk_infused"]);
const survivorRangedSkills = new Set(["finger_offensive","shield_boomerang","spear_boomerang","blitz_beat","beast_strafing","desperado","ground_drift"]);
const survivorContactSkills = new Set(["ro_nj_issen","charge_attack","ro_tk_jumpkick","ro_kn_spearstab","ro_nj_kirikage"]);
function survivorSpreadKind(game, hit) {
  const id = hit.src;
  if (!id || hit.survivorSecondary || hit.coffeeExtra || hit.coffeeUtility || hit.survivorFireExtra) return;
  if ((game.script?.survivorRaid?.custom||game.towerRun?.worldB||game.trainingDamage?.custom)&&gauntletMode(game))return;
  if (id === game.basicAttack && id.startsWith("atk_") && !hit.part && !hit.final)
    return survivorProjectileBasics.has(id) ? "ranged" : "splash";
  if (!survivorAttackCard(id) || (hit.part && !["技能","自動念咒","裝備自動詠唱"].includes(hit.part))) return;
  const skill = survivorRenewal[id];
  if (skill.magic || hit.survivorAttackKind === "magic" || id === "magnus_exorcismus") {
    if (!hit.final && skill.target === "Attack" && !skill.area && !skill.field && !skill.trap) return "echo";
    return;
  }
  if (skill.trap || ["demonstration","venom_dust","ro_am_spheremine"].includes(id)) return;
  if (survivorContactSkills.has(id)) return "splash";
  if (survivorRangedSkills.has(id) || skill.key?.startsWith("GS_")) return "ranged";
  if (hit.survivorWeaponRange) return hit.survivorWeaponRange === "ranged" ? "ranged" : "splash";
  return Math.abs(survivorRenewalValue(skill.range,1)) >= 4 ? "ranged" : "splash";
}

// Collect landed hits until the end of this simulation step. This lets an AoE
// finish its direct hits before its outer splash can touch another target.
function survivorImpactClear(game,x,y,tx,ty){
  const check=game.walk?.impactClear??game.walk?.lineClear;
  return !check||check.call(game.walk,x,y,tx,ty);
}
function survivorQueueSpread(game, enemy, hit, damage, attack) {
  const kind = survivorSpreadKind(game, hit);
  if (!kind || !(damage > 0)) return;
  const groups = game.survivorSpreads ??= new Map();
  let group = groups.get(hit.src);
  if (!group) {
    group = {kind, scale:survivorAreaScale(game,hit.src), basic:hit.src===game.basicAttack, origins:new Map()};
    groups.set(hit.src,group);
  }
  const previous = group.origins.get(enemy);
  if (previous) previous.attacks.push(attack);
  else group.origins.set(enemy,{x:enemy.x,y:enemy.y,playerX:game.player?.x,playerY:game.player?.y,attacks:[attack]});
}
function survivorFlushSpread(game) {
  const groups = game.survivorSpreads;
  if (!groups) return;
  game.survivorSpreads = null;
  for (const [src,group] of groups) {
    if (group.kind === "echo") game.schedule(.35,()=>survivorResolveSpread(game,src,group));
    else survivorResolveSpread(game,src,group);
  }
}
function survivorResolveSpread(game,src,{kind,scale,basic,origins}) {
  const echo = kind === "echo", ranged = kind === "ranged";
  const radius = 32 * survivorSpreadMeters(kind,basic,scale);
  // Nine cells around the target. The existing splash must never hit a second time.
  const sealed=basic&&!echo&&game.stats?.ext?.renewalLoadout?.cardSpecial?.sealedSplash;
  const inCard=(e,p)=>sealed&&Math.max(Math.abs(e.x-p.x),Math.abs(e.y-p.y))<48;
  const used = new Set(origins.keys());
  let effects = 0;
  const canDraw = () => effects < 6 && game.fxRoom?.() && game.screenPos && game.groundSprite;
  const part = echo ? "魔力回響" : "濺射";
  function eligible(e, p) {
    return !used.has(e) && !e.dead && !e.removed && !(e.hp <= 0) && !(e.hiddenUntil > game.time) &&
      (inCard(e,p)||(e.x-p.x)**2+(e.y-p.y)**2 <= radius**2) &&
      survivorImpactClear(game,p.x,p.y,e.x,e.y) &&
      (p.playerX===undefined||survivorImpactClear(game,p.playerX,p.playerY,e.x,e.y));
  }
  for (const origin of origins.values()) {
    if (canDraw()) {
      effects++;
      survivorSpreadRing(game,origin,radius,echo?0xc896ff:ranged?0x92eaff:0xffc45a,echo?380:240);
    }
    for (const e of game.enemiesInRadius(origin.x,origin.y,sealed?Math.max(radius,48*Math.SQRT2):radius)) {
      if (!eligible(e,origin)) continue;
      used.add(e);
      // Resolve each hit against this target before scaling the combined damage.
      const total=origin.attacks.reduce((sum,attack)=>sum+survivorTargetDamage(game,e,attack).damage,0);
      if (!(total>0)) continue;
      const amount=Math.max(1,Math.round(total*(inCard(e,origin)?1:ranged ? .4 : .5)));
      game.damageEnemy(e,amount,{src,part,final:true,survivorSecondary:true,fromX:origin.x,fromY:origin.y});
    }
  }
}
function survivorLevelCard(game,id) { return !!id && (id === game.basicAttack || survivorAttackCard(id)); }
// A skill keeps its original draw weight regardless of how many aspects it has.
// Exclude primaries only for this hand. Permanent bans still apply to every roll.
function survivorRollVariant(game,weapon,hand,rarity){
  const roll=blocked=>rarity===undefined?weapon.rollUpgrade(game,blocked):weapon.rollTower(rarity,game,blocked);
  const used=hand.filter(card=>card.id===weapon.id&&card.upgrade).map(card=>V8(card.upgrade));
  if(!used.length)return roll();
  const blocked=new Set([...(game.upBanned.get(weapon.id)??[]),...used]);
  return roll(blocked)??roll();
}

function survivorLevelChoices(game,accept=()=>true,keep=[]){
  const hand=[...keep];
  const allowed=card=>survivorLevelCard(game,card.id)&&accept(card);
  const fresh=game.freshChoices().filter(card=>allowed(card)&&!hand.some(other=>other.id===card.id));
  // Preserve the first unlock slot. An unlearned skill may only appear once.
  if(!hand.length&&fresh.length){
    const start=fresh.findIndex(card=>card.id===game.classDef.start);
    hand.push(start>=0&&!game.slots.length?fresh.splice(start,1)[0]:game.takeChoice(fresh));
  }
  while(hand.length<3){
    const pool=[...fresh,...game.upgradeChoices(hand).filter(allowed)];
    if(!pool.length)break;
    const distinct=pool.filter(card=>!hand.some(other=>other.id===card.id&&
      (!card.upgrade||!other.upgrade||V8(card.upgrade)===V8(other.upgrade))));
    const chosen=game.takeChoice(distinct.length?distinct:pool);
    hand.push(chosen);
    if(chosen.isNew)fresh.splice(fresh.indexOf(chosen),1);
  }
  return hand.sort((a,b)=>Number(b.isNew)-Number(a.isNew));
}

function survivorRefreshBannedCards(game,hand){
  const keep=hand.filter(card=>!game.banished.has(card.id)&&
    (!card.upgrade||!(card.upgrade.parts??[card.upgrade]).some(part=>game.upBanned.get(card.id)?.has(V8(part)))));
  if(keep.length!==hand.length)hand.splice(0,hand.length,...survivorLevelChoices(game,undefined,keep));
}
function survivorAllowedUpgrade(upgrade,weapon){
  const allowed=weapon?.survivorCardAspects;
  return (upgrade.parts??[upgrade]).every(part=>part.aspect!=="pierce"&&part.effect!=="survivorSplash"&&
    (!allowed||allowed.has(part.aspect)));
}
function survivorRestoredLevelChoices(game, hand) {
  const cards = Array.isArray(hand?.level) ? hand.level : [];
  if (!cards.length) return game.rollChoices();

  const fresh = new Set(game.freshChoices().map(card => card.id));
  const valid = cards.filter(card => {
    if (!card || !survivorLevelCard(game,card.id) || game.banished.has(card.id) || survivorBanned(game, card.id)) return false;
    if (card.isNew) return card.rank === 1 && fresh.has(card.id);
    const weapon = game.weapons.find(weapon => weapon.id === card.id);
    return !!weapon && !!card.upgrade && survivorWithinAspectCaps(game,card) && survivorAllowedUpgrade(card.upgrade,weapon) && card.rank === weapon.rank + 1 && !coffeeBlocksUpgrade(game, card.id);
  });
  return valid.length ? valid : game.rollChoices();
}

function survivorRenewalIsPassive(kind) {
  return ["gank","blessing", "increaseAgi", "angelus", "concentrate", "owl", "vulture", "snakeeye", "singleaction",
    "musicLesson", "danceLesson", "starDevil", "starFriend", "starKnowledge", "starHate", "starAnger", "starBless", "starFeel", "peacefulBreak", "spiritRecovery", "tunnelDrive", "potionResearch", "kihop", "hpRecovery", "movingRecovery", "dodge", "fatalBlow", "autoBerserk", "riding", "cavalierMastery", "divineProtection", "demonBane", "beastBane", "steelCrow", "falconry", "monkDodge", "ironHand", "tripleAttack", "advancedBook", "dragonology", "freeCast", "faith", "shurikenTraining", "chainAction", "doubleAttack", "rightMastery", "leftMastery", "sonicAcceleration", "hiltBinding", "weaponResearch", "skinTemper"].includes(kind) || Object.hasOwn(survivorRenewalWeapons, kind);
}

function survivorTunnelMovement(game){
  if(game.survivorHideSkill!=="hiding"||!(game.hiddenUntil>game.time))return 1;
  const rank=Math.min(5,Math.max(0,Math.floor(game.stats.ext?.renewalTunnelDrive??0)||0));
  return rank>0?100/(220-6*rank):0;
}
function survivorCastMovementMultiplier(game) {
  if (!game.weapons.some(weapon => weapon.casting)) return 1;
  const rank = Math.max(0, Math.min(10, Math.floor(game.stats.ext?.renewalFreeCast ?? 0) || 0));
  return rank > 0 ? 100 / (175 - 5 * rank) : .5;
}

const survivorHalfCritical=new Set(["ASC_BREAKER","GC_CROSSIMPACT","SHC_SAVAGE_IMPACT",
  "SHC_ETERNAL_SLASH","SHC_CROSS_SLASH","SHC_IMPACT_CRATER","SHC_FATAL_SHADOW_CROW"]);
function survivorSkillCanCrit(id){
  return (survivorRenewal[id]?.upper&&survivorRenewal[id].critical===true)||["SN_SHARPSHOOTING","ASC_BREAKER","GS_CHAINACTION","TF_DOUBLE","KN_AUTOCOUNTER","NJ_KIRIKAGE"].includes(survivorRenewal[id]?.key);
}
function survivorCriticalText(id,rank){
 const s=survivorRenewal[id],key=s?.key;
 if(!s)return "";
 if(s.druid===6554||s.druid===6560)return "是否暴擊由該次攻擊判定";
 if(survivorPrerequisiteOnly[id]||s.kind==="highUtility")return "不判定暴擊";
 if(key==="RK_RUNEMASTERY")return "風暴衝擊倍率為（10 + STR ÷ 5.7 向下取整）× Base 等級%，可暴擊，額外暴傷加成減半";
 if(key==="RA_FEARBREEZE")return "連射沿用普攻傷害，普攻可暴擊，追加箭不另判定";
 if(key==="LG_EXEEDBREAK"||key==="TF_DOUBLE"||key==="GS_CHAINACTION")return "依普攻判定，可暴擊，額外暴傷加成全額生效";
 if(key==="MO_TRIPLEATTACK")return "六合拳不可暴擊";
 if(key==="DK_SERVANTWEAPON")return "追加攻擊可暴擊，額外暴傷加成減半";
 if(key==="ABC_FROM_THE_ABYSS")return "追加攻擊不可暴擊";
 if(key==="LG_PINPOINTATTACK"||key==="KN_AUTOCOUNTER")return "命中時必定暴擊，額外暴傷加成減半";
 if(key==="WZ_SIGHTBLASTER"||key==="AL_RUWACH"||s.kind==="poisonReact")return "不可暴擊";
 if(s.kind==="hindsight"||key==="SC_AUTOSHADOWSPELL")return "依觸發的技能判定暴擊";
 if(/^(SKE|SJ|SG|TK)_/.test(key)&&survivorAttackCard(id)&&!survivorSkillCanCrit(id))return "一般不可暴擊，融合期間必定暴擊";
 if(!survivorSkillCanCrit(id))return survivorAttackCard(id)||s.ratio?"不可暴擊":"不單獨判定暴擊";
 const condition=s.druid?(s.form==="wolf"?"僅狂亂達 3 層時":"僅蒼穹霸主生效時"):{SH_CHUL_HO_SONIC_CLAW:"僅鐵虎交流時",SHC_IMPACT_CRATER:"僅裝備拳刃時",WH_GALESTORM:"僅憤怒暴風期間",MT_OVERDRIVE_PROTOCAL:"僅 ABR 無限戰火期間",
   SKE_NOON_BLAST:"僅正午或天氣地神期間",SKE_SUNSET_BLAST:"僅日落或天氣地神期間"}[key];
 const terms=[(condition??"")+"可暴擊"];
 if(key==="LG_CANNONSPEAR")terms.push("末日審判期間暴擊率減半");
 if(survivorHalfCritical.has(key))terms.push("暴擊率減半");
 if(key==="SN_SHARPSHOOTING")terms.push("暴擊率 +50 個百分點");
 if(key==="NJ_KIRIKAGE")terms.push("固定暴擊率 "+(25+5*rank)+"%");
 terms.push("額外暴傷加成減半");
 return terms.join("，");
}
function survivorRenewalDescription(id,rank=1){
 const details=survivorSkillDetails(id,rank);
 const crit=survivorCriticalText(id,rank);
 const text=crit?(survivorRenewal[id]?.druid&&details.endsWith("。")?details+crit+"。":details+(details.endsWith("。")?"":" · ")+crit):details;
 return survivorPersistentBuff(id)?"進場後整場有效 · "+text.replace(/^入場常駐。/,"").replace(/(?: · |，)?(?:持續|獨立冷卻|冷卻|共通延遲|固定詠唱) *[0-9.]+ *秒(?:（倖存者適配）)?/g,"").replace(/10 *秒內|短時間內|暫時/g,"").replace(/^，/,""):text;
}
function survivorSkillDetails(id, rank = 1) {
  if(id==="ro_wz_estimation")return "學習後可在戰鬥中手動查詢附近魔物的情報。";
  if(survivorPrerequisiteOnly[id])return "僅作學習前置。"+survivorPrerequisiteOnly[id]+"。";
  const skill = survivorRenewal[id];
  if(skill?.upper)return survivorUpperDescription(skill,rank);
  if(id.startsWith("sn_")&&skill?.kind==="highUtility")return "僅作學習前置，目前未開放此功能";
  if(skill?.advanced){
    if(skill.key==="ASC_EDP")return survivorHighText.ASC_EDP(rank);
    if(skill.kind==="highUtility")return "僅作學習前置。"+survivorHighPrerequisites[skill.key]+"。";
    const text=survivorHighText[skill.key](rank);
    if(!skill.ratio)return text;
    const rate=survivorRenewalValue(skill.ratio,rank),n=survivorRenewalValue(skill.hits,rank,1);
    const scaling=["HW_NAPALMVULCAN","LK_SPIRALPIERCE","SN_SHARPSHOOTING","PA_PRESSURE","ASC_BREAKER","ASC_METEORASSAULT","PA_SHIELDCHAIN","SJ_SOLARBURST","SJ_FULLMOONKICK"].includes(skill.key)?"，另乘 Base 等級 ÷ 100":"";
    const summary=n>1?n+" 段 × "+rate+"% ＝ "+(n*rate)+"%":n<0?"總計 "+rate+"%（分 "+(-n)+" 段顯示）":rate+"%";
    return text+"　基礎倍率 "+summary+scaling;
  }
  if (!skill) return "本階段額外技能，暫停使用。";
  if(skill.kind==="blessing")return "勾選攜帶時 STR、INT、DEX 各 +"+rank+"，另加 HIT "+2*rank+"。與慈悲術共用基礎加成，不占用技能欄。";
  if(skill.kind==="increaseAgi")return "勾選攜帶時 AGI +"+(rank+2)+"，攻擊速度 +"+rank+"%，移動速度 +25%。同類移速增益取最高，不占用技能欄。";
  if(skill.kind==="firstAid")return "輕便望遠鏡與求生哨須同為普通版或同為 LT 版。HP 低於 70% 時自動恢復 5 HP，並在腳下施放暗之障壁 Lv.5。站在該格可阻擋最多 6 次近距離物理攻擊，持續 25 秒或至耐久耗盡，與其他障壁不重疊。獨立冷卻 +5 秒。";
  if(skill.kind==="hide"||skill.kind==="heal")return survivorRenewalDescriptions[skill.kind];
  if(skill.kind==="tradeBonus"){const lv=Math.max(1,Math.min(10,Math.floor(rank)||1)),pct=lv===10?24:5+2*lv;return (id==="discount"?"NPC購買價格降低":"NPC販售收益增加")+pct+"％，習得後全職業共通，不占戰鬥欄位。";}
  if(skill.kind==="refineBonus")return "鍛造師精煉成功率乘以1.1，最高100％。";
  if(skill.kind==="copySelection")return "攻擊速度 +"+rank+"%。可選一項允許抄襲的技能，不含轉生、三轉及以上技能和魔物專用技能。記憶等級取抄襲與原技能等級上限的較低者，最高 Lv.10。";
  if (id === "energy_coat") return "固定詠唱5秒，10秒內減少已分類的武器普攻與單體魔法傷害18％。";
  if (id === "ro_am_spheremine") return "召喚氣泡蟲，3.5秒後自動引爆，對11×11格內敵人造成火屬性傷害並擊退3格；最多同時3隻，不傷害玩家。";
  if (id === "steal") return "自動對普通怪物偷竊，每隻一次嘗試；依DEX及原版掉落率取得額外道具，不含卡片。";
  if (id === "ro_rg_snatcher") return "非弓普攻有機率觸發偷竊，與主動偷竊共用成功紀錄。";
  if (id === "steal_coin") return "對普通怪物偷錢，成功率受DEX、LUK、等級差及技能等級影響。每隻怪物最多判定一次，不造成傷害。";
  if (id === "cart_revolution") return "固定以滿載手推車計算，造成250％武器傷害並擊退敵人，不需要重量或手推車裝載。";
  if (id === "ro_ht_falcon") return "習得後可使用獵鷹技能。";
  if (skill.kind === "trapRemove") return id === "ro_ht_springtrap" ? "命令獵鷹解除"+survivorRenewalValue(skill.range,rank)+"格內尚未觸發的陷阱。手動操作，不造成傷害。" : "手動解除兩格內自己的陷阱，不造成傷害。";
  if (skill.classSpirit) return ({
    ro_sl_alchemist:"攜帶後整場有效，藥水投擲的治療量增加 Base 等級 × 1%。",
    ro_sl_star:"攜帶後可啟用日月星的融合。",
    ro_sl_hunter:"攜帶後整場有效，動物殺手額外增加STR傷害。",
    ro_sl_crusader:"攜帶後整場有效，迴旋盾擊傷害加倍、攻擊後延遲減半。",
    ro_sl_assasin:"攜帶後整場有效，音速投擲傷害加倍、攻擊後延遲減半。",
    ro_sl_priest:"攜帶後整場有效，神聖之光傷害為原本五倍。",
    ro_sl_knight:"攜帶後整場有效，解鎖單手劍攻擊速度增加。",
    ro_sl_sage:"攜帶後整場有效，自動念咒三種元素箭最高Lv10，取消隨機降級。",
    ro_sl_blacksmith:"攜帶後整場有效，解鎖所有速度激發。",
  })[id]??"職業專屬靈魂，攜帶後整場有效；原版增益待接入。";
  if (id === "ro_sl_swoo") return "普通怪物移速降至25％，持續1～7秒，不重複施放。";
  if (id === "ro_sl_ske") return "普通怪物物防減半、攻擊傷害四倍，持續10～30秒。";
  if (id === "ro_sl_ska") return "普通怪物軟物防增加80、軟魔防設為90，持續10～30秒。";
  if (id === "estin") return "小型怪物受到110～170％MATK傷害，其他體型1％，擊退兩格。";
  if (id === "estun") return "105～135％MATK傷害，中型普通怪物有40～100％機率暈眩1.5秒。";
  if (id === "esma") return "可直接施放，每段倍率為40＋Base等級％，最多10段。";
  if (id === "beast_strafing") return "裝備弓時可直接對動物、昆蟲及喵族施放，連射兩次，每段倍率為（50＋8×STR）％。";
  if (id === "detecting") return "命令獵鷹揭露指定區域7×7格內的普通隱匿怪物，不造成傷害。";
  if (id === "blitz_beat") return "命令獵鷹攻擊目標及周圍敵人，造成 " + rank + " 段傷害。每段受 AGI、DEX 與鋼製喙加成。";
  if (id === "ro_ht_steelcrow") return "每次獵鷹突擊命中增加 " + (6 * survivorTenRank(rank)) + " 點基礎傷害。";
  if (id === "ro_wz_icewall") return "在敵人前方築起最多五格冰牆，每格耐久 " + (200 + 200 * rank) + "，每秒衰減50點。自動施放時同時維持一面冰牆。";
  if (id === "ro_wz_waterball") return "向目標連續發射 " + survivorRenewalValue(skill.ballCount, rank) + " 顆水球，每顆造成 " + survivorRenewalValue(skill.ratio, rank) + "％ MATK 水屬性魔法傷害。可在任何地形施放。";
  if (id === "stone_curse") return "對兩格內的一般怪物施放，石化機率 " + (20 + 4 * rank) + "％。5秒後石化，受擊解除。";
  if (id === "endure") return "提高硬魔防 " + rank + " 點。持續 " + (5 + .5 * rank) + " 秒，承受7次怪物傷害後結束。";
  if (id === "ro_sa_magicrod") return "在單體魔法即將命中時自動展開吸收，持續 " + survivorRenewalValue(skill.duration, rank) / 1000 + " 秒。";
  if (id === "abracadabra") return "從已實裝的九種攻擊魔法中隨機施放一招，等級以隨機技能等級及抽中技能的上限為準。";
  if (id === "ro_sa_freecast") return "減輕詠唱移動懲罰（未學習時為50％），移速為平常的 " + (10000 / (175 - 5 * rank)).toFixed(2) + "％，不改技能冷卻及共用攻擊後延遲。";
  if(id==="ro_as_poisonreact")return "受物理普通攻擊時50％機率反擊Lv5施毒，最多 "+Math.floor(rank/2)+" 次。格擋毒屬性普通攻擊後，下一次普攻倍率增加 "+30*rank+" 個百分點。增益採5.5～10秒適配。";
  if(id==="enchant_poison")return "賦予武器毒屬性，整場有效，局內可切換或解除。普攻有 "+(2.5+.5*rank)+"％基礎機率使敵人中毒；敵方中毒持續 "+10*rank+" 秒。";
  if(id==="ro_as_sonicaccel")return "被動提高音速投擲傷害90％，不改變詠唱、冷卻或攻擊後延遲。";
  if(id==="ro_as_right")return "雙持武器時，右手傷害恢復至 "+(50+10*rank)+"％，不增加攻擊次數。";
  if(id==="ro_as_left")return "雙持武器時，左手傷害恢復至 "+(30+10*rank)+"％，不增加攻擊次數。";
  if(id==="double_attack")return "短劍普攻有 "+7*rank+"％機率造成二刀連擊，命中判定增加 "+rank+" 個百分點，可暴擊。拳刃副手傷害為主手的 "+(1+2*rank)+"％。";
  if(id==="throw_stone")return "投擲石頭，基礎固定傷害50，3％暈眩4.5秒；未暈眩時再以3％機率造成黑暗20秒。暫不消耗石頭。";
  if (id === "venom_knife") return "投擲毒刃，造成500％無屬性物理傷害，基礎中毒機率100％，持續18秒。目前不消耗飛刀。";
  if (id === "ro_al_cure") return "自身可施法時，自動解除黑暗與混亂，不回復HP，也不解除中毒。";
  if (id === "ro_nj_tatamigaeshi") return "以自身為中心，半徑 " + (rank >= 4 ? 3 : rank >= 2 ? 2 : 1) + " 格範圍攻擊，造成 " + (100 + 10 * rank) + "％武器傷害並擊退5格，3秒內擋下已辨識的遠距物理普通攻擊。";
  if (id === "ro_tf_detoxify") return "自身中毒時自動解除中毒，不消耗SP。";
  if(id==="fire_wall")return "每格最多攻擊 "+(2+rank)+" 次，每擊 MATK 50%，持續 "+(4+rank)+" 秒。";
  if(id==="bowling_bash")return "每擊 "+(100+40*rank)+"%，通常 2 擊。雙手劍依範圍內敵人數增加至最多 4 擊。";
  if(id==="rapid_shower")return "每擊 "+(500+50*rank)+"% × 5，逐擊計傷。";
  if (id === "back_stab") return "移動到敵人另一側並攻擊，造成 " + (300 + 40 * rank) + "％武器傷害，短劍以此倍率攻擊 2 次，弓減半，基礎暈眩率 " + (5 + 2 * rank) + "％，持續4.5秒。";
  if (id === "ro_am_learningpotion") return "藥水投擲回復倍率增加"+5*rank+"個百分點；強酸攻擊增加100個百分點傷害倍率。";
  if (id === "potion_pitcher") return "HP 低於 70% 時自動投擲藥水治療自己。受 VIT、知識藥水及鍊金術師靈魂影響，不消耗 SP 或道具。";
  if (id === "acid_terror") return "造成 "+(200*rank)+"％無屬性物理傷害，習得知識藥水額外增加100個百分點，出血機率"+3*rank+"％，持續"+survivorRenewalValue(skill.duration2,rank)/1000+"秒。";
  if (id === "intimidate") return "對目標周圍造成 "+(100+30*rank)+"％武器屬性範圍傷害，不需隱匿、不傳送。";
  if (id === "raid") return "不需隱匿，攻擊周圍5×5格，造成 " + (50 + 150 * rank) + "％武器傷害，附帶暈眩與黑暗。10秒內目標承傷增加30％，Boss 增加15％。";
  if (id === "holy_cross") return "造成 " + (100 + 35 * rank) + "％聖屬性物理傷害，雙手矛為 " + (200 + 70 * rank) + "％，顯示2段。基礎黑暗率 " + 3 * rank + "％，持續18秒。";
  if (skill.kind === "attack" && ["ninjaFire", "ninjaIce", "ninjaWind"].includes(skill.behavior)) {
    const hits = survivorRenewalValue(skill.hits, rank);
    return "對單一敵人造成 " + hits + " 段" + survivorRenewalElements[skill.element] + "屬性魔法傷害，每段 " + skill.ratio + "％。";
  }
  if (id === "ro_nj_zenynage") {
    const min = survivorRenewalValue(skill.damageBase, rank);
    return "造成 " + min + "～" + 2 * min + " 點基礎傷害，對 Boss 為三分之一，不消耗 Zeny。";
  }
  if (id === "ro_nj_kasumikiri") return "造成 " + (100 + 20 * rank) + "％武器傷害，顯示2段，命中後進入隱匿，最長 "+30*rank+" 秒。";
  if (id === "chain_action") return "手槍普攻有 " + 5 * rank + "％機率發射兩段，可暴擊。";
  if (id === "ro_gs_cracker") return "消耗1枚硬幣，依距離以30～60％基礎機率暈眩敵人4.5秒。";
  if (id === "ro_gs_adjustment") return "常駐免扣硬幣，命中−30、迴避＋30，普通遠距物理傷害降低20％。與瘋狂凱斯樂互斥。";
  if (id === "ro_gs_piercingshot") return "無視物理防禦，手槍倍率 " + (200 + 20 * rank) + "％，來福槍倍率 " + (250 + 30 * rank) + "％，基礎出血率 " + 3 * rank + "％。";
  if (id === "ro_gs_bullseye") return "消耗1枚硬幣。對非Boss的動物與人形怪物造成500％傷害，並有0.1％基礎機率將其HP降至1。其他目標倍率100％。";
  if (id === "madness_canceller") return "免扣硬幣，物理 ATK +100 並提高攻速，可自由移動。與終極閃躲、加速子彈、白金祭壇互斥。";
  if (id === "ro_gs_magicalbullet") return "進場常駐，免扣硬幣。槍械物理攻擊加入扣除目標MDEF後的魔法攻擊成分。";
  if (id === "ro_gs_gatlingfever") return "格林槍限定，10秒內提高攻速、物理ATK增加 " + (20 + 10 * rank) + "、迴避降低 " + 5 * rank + "，移動速度減半。";
  if (id === "desperado") return "手槍攻擊周圍7×7格，1秒內每0.1秒依敵人距離判定一次命中。近距離命中機率較高。";
  if (id === "ground_drift") return "榴彈槍設置感應榴彈，觸發後攻擊周圍3×3格，依榴彈屬性附加不同效果。";
  if (id === "divine_protection") return "增加對惡魔種族、不死種族及不死屬性怪物普通近戰攻擊的軟防禦。效果隨技能與Base等級提升。";
  if (id === "demon_bane") return "對惡魔種族、不死種族及不死屬性怪物的武器攻擊追加傷害。效果隨技能與Base等級提升。";
  if (id === "peco") return "解鎖大嘴鳥騎乘。騎乘時有攻速懲罰，可由騎兵修練抵銷。";
  if (id === "ro_kn_cavaliermastery") return "抵銷部分騎乘攻速懲罰；5級時完全抵銷。";
  if (id === "brandish_spear") return "騎乘且使用長矛時，向前方掃擊。基礎倍率 " + (400 + 100 * rank) + "％，每點STR再加3個百分點，顯示3段並擊退2格。";
  if (id === "ro_kn_twohandquicken") return "雙手劍限定。10秒內提高攻速、命中 +" + 2 * rank + "、暴擊率 +" + (2 + rank) + " 個百分點。";
  if (id === "auto_berserk") return "HP降至25％或以下時，武器傷害增加32％，軟物理防禦降低55％。";
  if (id === "auto_guard") return "盾牌限定。10秒內以 " + Math.round(100 * survivorAutoGuardChance(rank)) + "％機率格擋普通物理攻擊。";
  if (id === "ro_cr_shrink") return "盾牌限定。自動防禦成功時，有50％機率使攻擊者暈眩5秒。";
  if (id === "shield_charge") return "盾牌限定。造成 " + (100 + 20 * rank) + "％武器傷害，擊退 " + (4 + rank) + " 格，基礎暈眩率 " + (15 + 5 * rank) + "％。";
  if (id === "ro_cr_defender") return "盾牌限定。10秒內移動減慢、降低攻速，並減少 " + (5 + 15 * rank) + "％普通箭矢傷害。";
  if (id === "grand_cross") return "消耗目前HP的20％，在自身周圍形成聖十字並定身。每次傷害基於ATK與MATK平均值，對不死與惡魔附加黑暗。";
  if (id === "ro_cr_trust") return "最大HP增加 " + 200 * rank + "，聖屬性抗性增加 " + 5 * rank + "％。";
  if (id === "ruwach") return "10秒內揭露周圍5×5格內的隱匿敵人，揭露時造成145％聖屬性魔法傷害。";
  if (id === "ro_al_pneuma") return "在自身腳下形成3×3格光之障壁，持續10秒。站在區域內可格擋普通遠距物理箭矢。";
  if (id === "ro_ht_beastbane") return "對動物種族與昆蟲種族的武器傷害額外增加 " + (4 * rank) + " 點。";
  if (id === "ro_mo_dodge") return "普通物理迴避增加 " + Math.floor(3 * rank / 2) + " 點。";
  if (id === "ro_mo_ironhand") return "空手或裝備拳套時，武器攻擊追加 " + 3 * rank + " 點傷害。";
  if (id === "ro_sa_advancedbook") return "裝備書籍時，武器攻擊追加 " + 3 * rank + " 點傷害，並增加攻速（效果依AGI）。";
  if (id === "ro_sa_dragonology") return "INT增加 " + Math.ceil(rank / 2) + "。對龍族的武器傷害增加 " + 4 * rank + "％、魔法傷害增加 " + 2 * rank + "％，受到已辨識的龍族普通攻擊傷害降低 " + 4 * rank + "％。";
  if (id === "impositio") return "自身武器攻擊與魔法攻擊各提高 " + 5 * rank + " 點，持續120秒。";
  if (id === "ro_pr_kyrie") return "護盾可吸收最大HP的 " + (10 + 2 * rank) + "％傷害，最多承受 " + (5 + Math.floor(rank / 2)) + " 擊，持續10秒。非武器傷害會消耗護盾但不被吸收。";
  if (skill.kind==="elementField"){
    const r=survivorFieldRank(rank), bonus=[10,14,17,19,20][r-1];
    const text=id==="volcano"?"火屬性魔法傷害增加"+bonus+"％、ATK/MATK增加"+(5+5*r)+"點":id==="deluge"?"水屬性魔法傷害增加"+bonus+"％、最大HP增加"+[5,9,12,14,15][r-1]+"％":id==="ro_sa_violentgale"?"風屬性魔法傷害增加"+bonus+"％、迴避增加"+3*r+"點":"範圍技能承傷降低"+5*r+"％";
    return text+"。自身切換增益，整場有效，四領域互斥。";
  }
  if (skill.kind==="dispell") return "以"+(50+10*rank)+"％機率解除一般怪物的可辨識護盾增益，不影響首領。";
  if (skill.kind==="spellbreaker") return "中斷一般怪物正在進行的範圍預警施法。Lv5額外扣除2％最大HP（不可致死），回復一半扣除量；首領免疫。";
  if (skill.kind==="enemyElement") return "使一般敵人的防禦屬性變為"+survivorRenewalElements[skill.element]+"屬性Lv1，持續10秒；不影響Boss或MVP，不重複覆蓋有效的元素更換。";
  if (id === "hindsight") return "10秒內已分類普攻命中時，有"+(rank*2)+"％機率自動施放選定且已學習的魔法，最高施放等級為自身技能等級與自動念咒等級一半（向下取整）的較小值，再依原版隨機降級。不會連鎖觸發。";
  if (id === "benedictio") return "自身防禦屬性轉為聖屬性Lv1，整場有效，不影響武器附魔。";
  if(skill.behavior==="celestialWarmth")return "自身周圍3×3範圍100％ATK，普通怪物擊退兩格，持續"+survivorRenewalValue(skill.duration,rank)/1000+"秒；共用攻擊後延遲，三種溫暖互斥。";
  if(skill.kind==="musicLesson")return "樂器武器傷害每級＋3，技能攻速加成每級＋1。";
  if(skill.kind==="danceLesson")return "鞭類武器傷害每級＋3，暴擊率每級＋1％。";
  if(id==="ro_mo_bladestop")return "等待"+(.3+.2*rank).toFixed(1)+"秒，捕捉2格內普通近戰攻擊者10秒；限制雙方行動，依等級允許連攜技能，首領免疫。";
  if(id==="ro_mo_balkyoung")return "消耗200HP，對主目標造成800％ATK，周圍1格其他普通怪物擊退5格並有70％機率暈眩4.5秒。";
  if(id==="ro_mo_steelbody")return "受到傷害降低90％，移動速度減半，普攻速度降低25％，禁止其他主動技能，持續"+30*rank+"秒；氣球消耗尚待整合。";
  if(id==="ro_mo_tripleattack")return "普通武器攻擊30％機率替換為三段合計"+(100+20*rank)+"％ATK的六合拳，不增加攻擊次數。";
  if(id==="ro_mo_investigate")return "必中，"+100*rank+"％ATK，最終無屬性，射程2格；氣球消耗及真劍百破道連攜尚待整合。";
  if(id==="ro_pr_lexdivina")return "1秒後沉默一般怪物"+survivorRenewalValue(skill.duration2,rank)/1000+"秒，禁止其已接入的技能施放，不影響普攻；首領免疫。";
  if(id==="signum_crucis")return "自身周圍15格內不死屬性或惡魔種族的普通怪物，以"+(23+4*rank)+"％基礎機率使物理DEF降低"+(10+4*rank)+"％，持續至死亡；首領免疫。";
  if(id==="ro_pr_turnundead")return "對不死種族或不死屬性目標施放，依Base、INT、LUK及目標剩餘HP機率即死（最高70％），首領免疫即死；失敗造成"+rank+"倍MATK聖屬性傷害，無視魔防。";
  if(skill.kind==="suffragium")return "自身可變詠唱縮短"+(15*rank)+"％，持續10秒，不影響固定詠唱。";
  if(skill.kind==="statusRecovery")return "對不死種族或不死屬性的普通魔物施加黑暗，基礎時間 18 秒。隊友狀態解除未開放。";
  if(skill.kind==="selfSong")return "自身常駐BUFF："+survivorSongDescription(id,rank);
  if(skill.kind==="starDevil")return "拳聖 Job 50 或進階拳皇後增加 1＋技能等級點技能攻速。";
  if(skill.kind==="starKnowledge")return "融合前置技能；目前無負重系統，不提供額外戰鬥數值。";
  if(skill.kind==="starFusion")return "攜帶拳聖靈魂時整場生效，普攻與攻擊技能必定暴擊（含原本不可暴擊的技能），武器攻擊必中、無視物防，移速提高；每次成功武器攻擊行動消耗2％最大HP，最低保留1HP。";
  if(skill.kind==="starHate")return "解鎖小型、中型、大型怪物的憤怒與祝福；不需指定單一怪物種類。";
  if(skill.kind==="starAnger")return "對應體型的普攻與物理技能傷害依Base、DEX、LUK（星星另加STR）提高，每級上限25％。";
  if(skill.kind==="starBless")return "對應體型擊殺經驗每級增加"+(id==="ro_sg_star_bless"?20:10)+"％，不影響掉落。";
  if(skill.kind==="starFeel")return "解鎖太陽、月亮、星星技能；倖存者不限制指定地圖與日期。";
  if(skill.kind==="starComfort")return "攜帶後整場有效："+({ro_sg_sun_comfort:"軟物防增加（Base等級＋DEX＋LUK）／2。",ro_sg_moon_comfort:"迴避增加（Base等級＋DEX＋LUK）／10。",ro_sg_star_comfort:"攻速技能加成每級3點。"}[id]);
  if(skill.kind==="tumble")return "整場有效，20％機率閃避已分類遠距攻擊，成功後短時間強化飛腳踢。";
  if(skill.kind==="tunnelDrive")return "隱匿中可移動，移動速度為正常的"+(10000/(220-6*Math.min(5,rank))).toFixed(1)+"％。";
  if(skill.kind==="spiritRecovery")return "靜止時每10秒額外回復"+(4*rank)+"＋最大HP的"+(rank*.2).toFixed(1)+"％，不回復SP。";
  if(skill.kind==="kihop")return "武器攻擊傷害增加"+20*rank+"％。";
  if(id==="ro_tk_jumpkick")return "接近敵人並造成40～100％ATK傷害，落法連攜時改為4×Base等級％，三段顯示。";
  if (skill.kind === "kickStance") return "攜帶後整場有效，普通攻擊有"+(id==="ro_tk_readycounter"?20:15)+"％機率標記優先踢擊目標，未觸發也可直接施放。";
  if (["tornado_kick","heel_drop","roundhouse","counter_kick"].includes(id)) return "可直接施放，三段顯示，總倍率"+survivorRenewalValue(skill.ratio,rank)+"％ATK。";
  if (skill.kind === "mildWind") return "攜帶後整場有效，依配置等級切換普通攻擊及隨附魔屬性的技能："+(survivorRenewalElements[survivorRenewalValue(skill.element,rank)]??survivorRenewalValue(skill.element,rank))+"。";
  if (skill.kind === "elementalEndow") return "已裝備的武器變為" + survivorRenewalElements[skill.element] + "屬性，整場有效。不改固定屬性的技能。";
  if (id === "ro_pr_aspersio") return "已裝備的武器變為聖屬性，整場有效，局內可切換或解除。不改固定屬性的技能。";
  if (id === "ro_pr_lexaeterna") return "標記9格內未冰凍的敵人，10秒內下一次有效武器或魔法傷害加倍，使標記消失。";
  if (id === "ro_pr_gloria") return "自身LUK增加30，持續 " + survivorRenewalValue(skill.duration, rank) / 1000 + " 秒。";
  if (id === "ro_ht_landmine") return "地雷被踩中時，以DEX、INT、Base和技能等級計算單體地屬性傷害，並以10％基礎機率暈眩。";
  if (id === "ro_ht_blastmine") return "定時爆炸陷阱被踩中時，將風屬性傷害分攤給周圍3×3格內的敵人。";
  if (id === "claymore_trap") return "爆散陷阱被踩中時，將火屬性傷害分攤給周圍5×5格內的敵人，傷害取決於DEX、INT、Base和技能等級。";
  if (id === "ro_ht_skidtrap") return "擊退踩中陷阱的普通敵人 " + survivorRenewalValue(skill.knock, rank) + " 格並限制移動3秒，不造成傷害。";
  if (id === "ro_ht_freezingtrap") return "霜凍陷阱以觸發敵人為中心，對3×3格內敵人造成水屬性傷害和冰凍。";
  if (id === "ro_ht_anklesnare") return "單體定身陷阱，持續時間受敵人AGI影響。";
  if (id === "ro_ht_flasher") return "讓踩中陷阱的敵人陷入黑暗18秒。";
  if (id === "sandman") return "以踩中陷阱的敵人為中心，對5×5格敵人擲睡眠，受傷時解除。";
  if (id === "ro_gs_fling") return "消耗最多5枚硬幣，造成等同 Job 等級的傷害。每枚讓目標的軟硬防禦降低5％，持續30秒。";
  if (id === "dagger_throwing") return "被動增加投擲飛鏢傷害 " + 3 * rank + " 點。";
  if (id === "ninja_soul") return "消耗5％最大HP，短時間增加 " + rank + " 點STR與INT。";
  if (id === "ro_nj_bunsinjyutsu") return "可直接施放，有念時消耗念，短時間內最多格擋 " + Math.ceil(rank / 2) + " 次普通物理攻擊。";
  if (id === "ro_nj_issen") return "可直接施放，消耗目前HP及已有的念，依施放時的HP、ATK及幻影分身剩餘次數造成傷害，施放後保留1％最大HP。計傷時按剩餘血量比例換算，排除本局升級與寶箱增加的 HP。";
  if (id === "ro_nj_shadowjump") return "隱匿時向附近敵人的方向跳躍，最遠 " + (5 + rank) + " 格，落地後解除隱匿。";
  if (id === "ro_nj_suiton") return "在指定地面形成水鈍，降低範圍內敵人的移速與AGI。站在水鈍內時，冰閃槍每段倍率增加每級2個百分點。水鈍與火炎陣可同時存在。";
  if (id === "ro_nj_kaensin") return "在周圍24格架設火炎陣，範圍增加時火焰同步放大，中央空格不擴大。每次獨立持續20秒，延遲結束可再施放。每格最多命中 " + (4 + Math.ceil(rank / 2)) + " 次，每次造成50％火屬性魔法傷害。";
  if (id === "ro_sm_fatalblow") return "狂擊達6級後，命中可造成暈眩，基礎機率隨狂擊等級與 Base 等級提高。";
  if (id === "crazy_uproar") return "STR +4、ATK +30，持續10秒，冷卻30秒。";
  if (skill.kind === "review") return "原版最高 " + skill.rank + " 級。效果尚未完成比對，目前不可選。" + (skill.fullRun ? "啟用後轉屬性整場有效。" : "");
  if (id === "ro_bs_hiltbinding") return "STR +1、熟練度傷害 +4，手推車攻擊不套用熟練度加成。";
  if (id === "ro_bs_weaponresearch") return "原版武器攻擊 +" + (2*rank) + "，命中率相對提高 " + (2*rank) + "％（目前原版物理普攻）。";
  if (id === "ro_bs_skintemper") return "無屬性抗性 +" + rank + "％，火屬性抗性 +" + (5*rank) + "％。";
  if (id === "ro_kn_onehand") return "需要騎士靈魂與單手劍，10秒內提高攻速，不增加雙手劍專屬命中或暴擊。";
  if (id === "ro_bs_adrenaline2") return "需要鐵匠靈魂，10 秒內依敏捷增加適用近戰武器與法杖的攻速，不與速度激發疊加。";
  if (id === "ro_bs_adrenaline") return "使用斧頭或鈍器時依敏捷增加攻速，命中增加 5＋3 × 技能等級。";
  if (id === "ro_bs_overthrust") return "增加普攻與 ATK 型物理技能倍率 " + (5*rank) + " 個百分點，凶砍最大值生效時取代此效果。";
  if (id === "weapon_perfection") return "短時間內無視武器體型懲罰（適用已接入原版武器結算的普攻及物理技能）。";
  if (id === "ro_bs_maximize") return "短時間內武器ATK浮動取最大值（適用已接入原版武器結算的普攻及物理技能，不消耗SP）。";
  if (id === "ro_bs_hammerfall") return "指定地面5×5格，1秒後以 "+survivorRenewalValue(skill.stunChance,rank)+"％基礎機率暈眩敵人4.5秒，不造成傷害。";
  if (id === "ro_wz_quagmire") return "指定地面形成泥沼，持續 "+survivorRenewalValue(skill.duration,rank)/1000+" 秒，最多3區；怪物移速降低，原版AGI/DEX降低 "+10*rank+" 點。";
  if (id === "sight") return "維持10秒火狩狀態，偵測周圍隱匿敵人，供火之獵殺消耗。";
  if (id === "ro_wz_sightrasher") return "可直接施放，有火狩時消耗火狩，造成 "+survivorRenewalValue(skill.ratio,rank)+"％火屬性魔法傷害並擊退5格。";
  if (id === "lord_of_vermilion") return "指定地面造成總倍率 "+survivorRenewalValue(skill.ratio,rank)+"％風屬性魔法傷害，顯示20段，基礎黑暗機率 "+survivorRenewalValue(skill.blindChance,rank)+"％，持續18秒。";
  if (id === "frost_nova") return "以自身為中心造成 "+survivorRenewalValue(skill.ratio,rank)+"％水屬性魔法傷害，基礎冰凍機率 "+(rank*5+33)+"％，冰凍 "+survivorRenewalValue(skill.duration2,rank)/1000+" 秒。";
  if (id === "fire_pillar") return "設置火柱，敵人接近時引爆。MATK 加 "+(100+50*rank)+" 後乘 "+survivorRenewalValue(skill.ratio,rank)+"％，顯示 "+survivorRenewalValue(skill.hits,rank)+" 段。每次設置獨立觸發。";
  if (id === "meteor_storm") return "指定地面隨機落下 "+Math.floor(survivorRenewalValue(skill.duration,rank)/skill.interval)+" 顆隕石，每顆 "+survivorRenewalValue(skill.hits,rank)+" 段，每段125％火屬性魔法傷害。";
  if (id === "storm_gust") return "指定地面持續4.5秒，每450毫秒造成 " + survivorRenewalValue(skill.ratio,rank) + "％ 水屬性魔法傷害，擊退2格，基礎冰凍機率 " + survivorRenewalValue(skill.freezeChance,rank) + "％。";
  if(skill.kind==="provoke")return "目標物理硬防與軟防各降低 "+(5+5*rank)+"%，目標攻擊力提高 "+(2+3*rank)+"%。不影響魔法防禦，零防禦目標不會因此受到額外傷害。";
  if (skill.kind !== "attack") return survivorRenewalDescriptions[skill.kind] ?? survivorNativeDescriptions[id] ?? "依原版技能的專屬規則執行。";
  const target = {Self: "以自身為中心", Ground: "指定地面", Attack: "指定敵人"}[skill.target];
  const kind = skill.magic ? "魔法" : "物理";
  const element = survivorRenewalElements[survivorRenewalValue(skill.element, rank, "Weapon")] ?? "武器";
  const ratio = survivorRenewalValue(skill.ratio, rank, 100);
  const hits = survivorRenewalValue(skill.hits, rank, 1);
  const detail = id==="pierce"?"小、中、大型分別攻擊 1、2、3 次，每次 "+ratio+"％":
    hits>1?hits+" 段 × "+ratio+"％ ＝ "+(ratio*hits)+"％":
    hits<0?"總計 "+ratio+"％（分 "+(-hits)+" 段顯示）":ratio+"％";
  return [
    survivorRenewalSpecialAttack[skill.behavior],
    target + "，" + element + "屬性" + kind + "倍率 " + detail + "。",
  ].filter(Boolean).join(" ");
}

// Timed stat buffs can refresh near expiry. Permanent effects and charge-based
// protections keep their own replacement rules.
function survivorBuffBlocksRefresh(game,id){
  const entry=game.survivorRenewalBuffs?.get(id);
  return !!entry && (entry.refreshAt??entry.until)>game.time;
}
function survivorSetRenewalBuff(game, id, seconds, apply) {
  if(game.survivorPermanentSkills?.has(id))seconds=Infinity;
  game.survivorRenewalBuffs ??= new Map();
  const entry = {until: game.time + seconds, refreshAt:game.time+seconds*.9, apply};
  game.survivorRenewalBuffs.set(id, entry);
  if(id==="ro_hn_breakinglimit"&&typeof document!=="undefined"){
    const button=document.getElementById("solo-relocation");
    if(button&&survivorHasRelocation(game))button.hidden=false;
  }
  game.addBuff("ro_" + id, 1, seconds, id);
  game.recomputeStats();
  if (seconds === Infinity) return;
  game.schedule(seconds, () => {
    if (game.survivorRenewalBuffs.get(id) !== entry) return;
    game.survivorRenewalBuffs.delete(id);
    if(id==="ro_hn_breakinglimit"&&typeof document!=="undefined"){
      const button=document.getElementById("solo-relocation");
      if(button)button.hidden=!survivorHasRelocation(game);
    }
    game.recomputeStats();
  });
}

function survivorCelestialFamily(size){
  return ({small:"sun",medium:"moon",large:"star","0":"sun","1":"moon","2":"star"})[String(size??"").toLowerCase()]??null;
}
function survivorCelestialAngerRate(stats,level,family){
  if(!family)return 0;
  const rank=Math.min(3,Math.max(0,Math.floor(stats.ext?.renewalStarAnger?.[family]??0)));
  if(!rank)return 0;
  const sum=level+(stats.dex??0)+(stats.luk??0)+(family==="star"?(stats.str??0):0);
  return Math.max(0,Math.min(25*rank,Math.floor(sum/(12-3*rank))));
}
function survivorCelestialBlessRate(stats,family){
  if(!family)return 0;
  const rank=Math.min(5,Math.max(0,Math.floor(stats.ext?.renewalStarBless?.[family]??0)));
  return rank*(family==="star"?20:10);
}
function survivorCelestialFamilyOf(enemy){return survivorCelestialFamily(survivorOriginalMonster(enemy)?.Size??enemy.def?.size);}
function survivorCelestialDamage(game,enemy,hit,basic=false){
  if(hit.final||hit.survivorFireExtra||!(basic||hit.survivorAttackKind==="weapon"||hit.survivorCritical!==undefined))return 1;
  return 1+survivorCelestialAngerRate(game.stats,game.charExp?.level??game.stats.ext?.renewalLoadout?.level??1,survivorCelestialFamilyOf(enemy))/100;
}
function survivorCelestialExp(game,enemy){return 1+survivorCelestialBlessRate(game.stats,survivorCelestialFamilyOf(enemy))/100+(game.stats.ext?.songExp??0);}
function survivorFusionActive(game){return !!game.survivorFusionCarried&&survivorSpiritActive(game,"ro_sl_star");}
function survivorFusionWeaponHit(game,hit){return survivorFusionActive(game)&&!hit.final&&!hit.survivorFireExtra&&!hit.survivorEquipmentProc&&(hit.survivorAttackKind==="weapon"||hit.survivorCritical!==undefined||(!hit.part&&hit.src===game.basicAttack&&hit.src===game.weaponBasic));}
// Solo rule: force crits before normal skill eligibility and phase checks.
// Never roll a second critical on settled damage or equipment bonus damage.
function survivorFusionCritical(game,hit){
  if(!survivorFusionActive(game)||hit.final||hit.survivorFireExtra||hit.survivorEquipmentProc)return false;
  return hit.part==="技能"||survivorFusionWeaponHit(game,hit);
}
function survivorFusionCost(game,weapon){
  if(!survivorFusionActive(game)||!game.survivorFusionPending)return false;
  const pending=game.survivorFusionPending;game.survivorFusionPending=null;
  if(pending!==weapon.id||game.player?.dead)return false;
  const sun=game.runes;
  if(sun?.solarLight18>game.time&&moveStyle(game)==="103,263"&&game.enemies.filter(runeLive).length>=2){
   if(sun.solarPaid18>game.time)return true;
   sun.solarPaid18=game.time+3;
  }
  game.hp=Math.max(1,game.hp-Math.max(1,Math.floor(game.stats.maxHp*.02)));return true;
}
function survivorStarDevilRate(rank,jobLevel,job){return (jobLevel>=50||job==="star_emperor"||job==="sky_emperor")&&rank>0?1+Math.min(10,rank):0;}
const survivorSelfSongs=Object.freeze(["ro_ba_whistle","ro_ba_assassincross","ro_ba_poembragi","ro_ba_appleidun","ro_dc_humming","ro_dc_fortunekiss","ro_bd_richmankim","drum_battlefield","siegfried","ro_bd_ringnibelungen","dissonance","lullaby","ro_bd_eternalchaos","lokis_veil","ro_dc_dontforgetme","ro_cr_providence"]);
function survivorSongDescription(id,rank){
  const r=Math.max(1,Math.floor(rank)||1);
  return ({
    ro_ba_whistle:"迴避+"+(18+2*r)+"，完全迴避+"+Math.floor((r+1)/2)+"％。",
    ro_ba_assassincross:"技能攻速加成+"+(r>=10?20:2*r-1)+"。",
    ro_ba_poembragi:"可變詠唱-"+2*r+"％，技能後延遲-"+3*r+"％。",
    ro_ba_appleidun:"最大HP+"+(r>=10?20:9+r)+"％。",
    ro_dc_humming:"命中+"+4*r+"。",
    ro_dc_fortunekiss:"暴擊率+"+r+"％，暴擊傷害+"+2*r+"％。",
    ro_bd_richmankim:"擊殺經驗+"+(10+10*r)+"％。",
    drum_battlefield:"ATK+"+(15+5*r)+"，硬物防+"+15*r+"。",
    siegfried:"火水風地抗性+"+3*r+"％，指定異常抗性+"+5*r+"％。",
    ro_bd_ringnibelungen:"ATK增加20％（原版隨機增益暫固定為攻擊）。",
    dissonance:"命中時附加"+(30+10*r)+"固定傷害（適配）。",
    lullaby:"命中普通怪物10％機率暈眩2秒（睡眠暫以暈眩適配）。",
    ro_bd_eternalchaos:"對普通怪物的武器傷害無視物防（適配）。",
    lokis_veil:"自身沉默免疫（原封鎖技能適配）。",
    ro_dc_dontforgetme:"命中普通怪物"+(5+2*r)+"％機率暈眩1秒（原減速暫以控制適配）。",
    ro_cr_providence:"聖屬性及惡魔種族抗性各+"+5*r+"％。"
  })[id]??"";
}
function survivorSelfSongStats(game,stats){
  const r=game.survivorSelfSongs;
  if(!r||!Object.keys(r).length)return;
  const ext=stats.ext??={};
  if(r.ro_ba_whistle){ext.songFlee=18+2*r.ro_ba_whistle;ext.songPerfectFlee=10*Math.floor((r.ro_ba_whistle+1)/2);}
  if(r.ro_ba_assassincross)ext.songAspd=r.ro_ba_assassincross>=10?20:2*r.ro_ba_assassincross-1;
  if(r.ro_ba_poembragi){ext.songCast=.02*r.ro_ba_poembragi;ext.songDelay=.03*r.ro_ba_poembragi;}
  if(r.ro_ba_appleidun){
    const bonus=1+(r.ro_ba_appleidun>=10?20:9+r.ro_ba_appleidun)/100;
    if(ext.renewalLoadout?.baseHp)ext.songMaxHpMultiplier=bonus;
    else survivorModifyHp(stats,hp=>hp*bonus);
  }
  if(r.ro_dc_humming)ext.songHit=4*r.ro_dc_humming;
  if(r.ro_dc_fortunekiss){stats.critChance=(stats.critChance??0)+.01*r.ro_dc_fortunekiss;ext.songCritDamage=.02*r.ro_dc_fortunekiss;ext.songCritTenths=10*r.ro_dc_fortunekiss;}
  if(r.ro_bd_richmankim)ext.songExp=(10+10*r.ro_bd_richmankim)/100;
  if(r.drum_battlefield){stats.atk=(stats.atk??0)+15+5*r.drum_battlefield;ext.songDef=15*r.drum_battlefield;ext.drumAtk=15+5*r.drum_battlefield;}
  if(r.siegfried){ext.songElementResist=.03*r.siegfried;ext.songStatusResist=5*r.siegfried;}
  if(r.ro_cr_providence)ext.renewalProvidence=.05*r.ro_cr_providence;
  if(r.ro_bd_ringnibelungen){stats.atk=(stats.atk??0)*1.2;stats.ext.songAtkMultiplier=1.2;}
  if(r.dissonance)ext.songDissonance=30+10*r.dissonance;
  if(r.lullaby)ext.songLullaby=true;
  if(r.ro_bd_eternalchaos)ext.songChaos=true;
  if(r.lokis_veil)ext.songLoki=true;
  if(r.ro_dc_dontforgetme)ext.songForget=.01*(5+2*r.ro_dc_dontforgetme);
}
function survivorSongHit(game,enemy,hit,damage,random=Math.random){
  if(damage<=0||hit.final||hit.survivorFireExtra||hit.survivorEquipmentProc||enemy.dead||enemy.removed||enemy.hp<=0||survivorEnemyStatusImmune(enemy))return;
  const ext=game.stats.ext??{};
  if(ext.songLullaby&&random()<.1)game.applyStatus?.(enemy,{src:"lullaby",stun:2,stunChance:1});
  if(ext.songForget&&random()<ext.songForget)game.applyStatus?.(enemy,{src:"ro_dc_dontforgetme",stun:1,stunChance:1});
}
function survivorProvidenceResistance(stats,element,monster){
  const rate=stats.ext?.renewalProvidence??0;
  return (String(element??"").toLowerCase()==="holy"?1-rate:1)*(monster?.Race==="Demon"?1-rate:1);
}
function survivorSongResistance(stats,element){return ["fire","water","wind","earth"].includes(String(element??"").toLowerCase())?1-(stats.ext?.songElementResist??0):1;}
function survivorStarComfortStats(game,stats){
  if(stats.ext?.renewalStarDevil)stats.ext.renewalStarDevilRate=survivorStarDevilRate(stats.ext.renewalStarDevil,game.charExp?.jobLevel??0,stats.ext.renewalLoadout?.upperJob);
  if(survivorFusionActive(game))stats.speedMult=(stats.speedMult??1)*4/3;
  const ranks=game.survivorStarComfort??{};
  const total=Math.max(0,(game.charExp?.level??stats.ext?.renewalLoadout?.level??1)+(stats.dex??0)+(stats.luk??0));
  if(ranks.ro_sg_sun_comfort)stats.ext.renewalSunComfort=Math.floor(total/2);
  if(ranks.ro_sg_moon_comfort)stats.ext.renewalMoonComfort=Math.floor(total/10);
  if(ranks.ro_sg_star_comfort)stats.ext.renewalStarComfort=3*ranks.ro_sg_star_comfort;
}
function survivorRenewalStats(game, stats) {
  if(game.survivorMado==="on")(stats.ext??={}).madoActive=true;
  if(game.survivorElementalSpirit&&game.survivorElementalSpirit!=="none"){
    // Revalidate old saves against this job's learned ranks, including the assist unlock.
    const ranks=stats.ext?.renewalLoadout?.upperRanks??game.stats?.ext?.renewalLoadout?.upperRanks;
    if(!survivorElementalOptions(ranks).includes(game.survivorElementalSpirit)){
      game.survivorElementalSpirit="none";game.survivorWaterScreenAt=null;
    }else{
      const spirit=survivorElementalChoice(game.survivorElementalSpirit);
      ((stats.ext??={}).upper??={}).elemental=spirit;
      if(!spirit.guard&&!spirit.high&&spirit.element==="wind")stats.ext.spiritAspd=5;
    }
  }
  if(game.survivorCrest&&game.survivorCrest!=="off"){
    ((stats.ext??={}).upper??={}).crest=game.survivorCrest;
    if(game.survivorCrest.endsWith("2"))stats.ext.crestWeapon=game.survivorCrest.slice(0,-1);
  }
  survivorStarComfortStats(game,stats);
  survivorSelfSongStats(game,stats);
  for (const row of game.survivorRenewalBuffs?.values() ?? []) {
    if (row.until > game.time) row.apply(stats);
  }
  if(game.throttleReboundEnd>game.time&&!stats.ext?.upper?.fullThrottle){
    ((stats.ext??={}).upper??={}).throttleRebound=true;
    stats.regen=stats.regenStill=stats.regenMoving=0;
  }
  if(stats.ext?.madoActive&&stats.ext.upper?.shapeMado&&game.survivorShape&&game.survivorShape!=="off")stats.ext.renewalArmorEndowElement=game.survivorShape[0].toUpperCase()+game.survivorShape.slice(1);
  if(game.survivorPlayerStatuses?.curse>game.time)stats.luk=0;
}

function survivorDualHandDamage(right,left,rightRank,leftRank,ninja=false){
  const rank=n=>Math.max(0,Math.min(5,Math.floor(n||0)));
  const settle=(damage,rate)=>damage>0?Math.max(1,Math.trunc(damage*rate/100)):0;
  return {right:settle(right,(ninja?70:50)+10*rank(rightRank)),left:settle(left,(ninja?50:30)+10*rank(leftRank))};
}
function survivorBladeStopActive(game){
  const lock=game.survivorBladeStop;
  return !!lock&&lock.until>game.time&&!lock.enemy.dead&&!lock.enemy.removed&&!game.player.dead;
}
function survivorBladeStopRelease(game){
  const lock=game.survivorBladeStop;
  if(lock&&lock.enemy.survivorBladeStopLock===lock)delete lock.enemy.survivorBladeStopLock;
  delete game.survivorBladeStop;
}
function survivorBladeStopAllows(game,id){
  if(!survivorBladeStopActive(game))return true;
  const rank=game.survivorBladeStop.rank;
  return (rank>=2&&id==="ro_mo_investigate")||(rank>=3&&id==="finger_offensive")||(rank>=4&&id==="chain_combo")||(rank>=5&&id==="asura_strike");
}
function survivorBladeStopBlock(game,enemy,normal){
  if(!normal||!game.survivorBladeStopWait||game.survivorBladeStopWait.until<=game.time||survivorBladeStopActive(game)||!survivorSageOrdinaryTarget(game,enemy)||Math.hypot(enemy.x-game.player.x,enemy.y-game.player.y)>64)return false;
  const original=survivorOriginalMonster(enemy);
  if(original?.Modes?.StatusImmune||original?.Modes?.Mvp)return false;
  const rank=game.survivorBladeStopWait.rank;
  delete game.survivorBladeStopWait;
  survivorBladeStopRelease(game);
  const lock={enemy,player:game.player,rank,until:game.time+10};
  game.survivorBladeStop=lock;enemy.survivorBladeStopLock=lock;
  return true;
}
function survivorSteelBodyActive(game){return game.survivorRenewalBuffs?.get("ro_mo_steelbody")?.until>game.time;}
function survivorSteelBodyDamage(game,damage){return survivorSteelBodyActive(game)&&damage>0?Math.max(1,damage/10):damage;}
function survivorBerserkBlocks(game,id){
  return !!game?.stats?.ext?.renewalBerserk && (!id||id!==game.basicAttack);
}
function survivorSteelBodyAllows(game,id){return !survivorSteelBodyActive(game)||id===game.basicAttack;}
function survivorTripleAttackProfile(rank,roll){
  const lv=survivorTenRank(rank);
  return lv>0&&roll<.3?{multiplier:1+.2*lv,hits:3,hitBonus:0}:null;
}
function survivorDoubleAttackProfile(rank,weaponType,roll){
  const lv=Math.max(0,Math.min(10,Math.floor(rank||0)));
  if(weaponType==="카타르")return {multiplier:1+(1+2*lv)/100,hits:2,hitBonus:0};
  if(weaponType==="단검"&&lv>0&&roll<.07*lv)return {multiplier:2,hits:2,hitBonus:lv};
  return {multiplier:1,hits:1,hitBonus:0};
}
// The party and single-target skills grant the same status. Add only the
// difference when a higher rank appears, regardless of entry buff order.
function survivorAcolyteBuff(stats,kind,rank){
  if(!(rank>0))return;
  const ext=stats.ext??={};
  if(kind==="blessing"){
    const current=(ext.renewalBlessingHit??0)/2;
    if(rank<=current)return;
    for(const key of ["str","int","dex"])stats[key]+=rank-current;
    ext.renewalBlessingHit=2*rank;
  }else{
    const current=ext.renewalIncreaseAgi??0;
    if(rank<=current)return;
    stats.agi+=rank-current+(current?0:2);
    if(!current)stats.speedMult*=1.25;
    ext.renewalIncreaseAgi=rank;
  }
}
function survivorRenewalPassive(stats, rank, skill) {
  const kind = skill.kind;
  if(kind==="potionResearch")stats.ext.renewalPotionResearch=Math.min(10,Math.max(0,Math.floor(rank)||0));
  if(kind==="tunnelDrive")stats.ext.renewalTunnelDrive=Math.min(5,Math.max(0,Math.floor(rank)||0));
  if(kind==="freeCast")stats.ext.renewalFreeCast=Math.max(0,Math.min(10,Math.floor(rank)||0));
  if(kind==="doubleAttack")stats.ext.renewalDoubleAttack=Math.max(0,Math.min(10,rank));
  if(kind==="rightMastery")stats.ext.renewalRightMastery=Math.max(0,Math.min(5,rank));
  if(kind==="leftMastery")stats.ext.renewalLeftMastery=Math.max(0,Math.min(5,rank));
  if(kind==="sonicAcceleration")stats.ext.renewalSonicAcceleration=rank>0;
  if (kind === "hiltBinding") { stats.str += 1; stats.ext.renewalHiltBinding = 1; }
  if (kind === "autoBerserk") stats.ext.renewalAutoBerserk = rank > 0;
  if (kind === "cavalierMastery") stats.ext.renewalCavalierMastery = rank;
  if (kind === "divineProtection") stats.ext.renewalDivineProtection = rank;
  if (kind === "demonBane") stats.ext.renewalDemonBane = rank;
  if (kind === "falconry") stats.ext.renewalFalconry = rank > 0;
  if (kind === "steelCrow") stats.ext.renewalSteelCrowDamage = 6 * survivorTenRank(rank);
  if (kind === "beastBane") stats.ext.renewalBeastBane = Math.min(10, Math.max(0, Math.floor(Number(rank) || 0)));
  if (kind === "monkDodge") stats.ext.renewalMonkFlee = Math.floor(3 * survivorTenRank(rank) / 2);
  if (kind === "ironHand") stats.ext.renewalIronHand = survivorTenRank(rank);
  if (kind === "tripleAttack") stats.ext.renewalTripleAttack = survivorTenRank(rank);
  if (kind === "advancedBook") stats.ext.renewalAdvancedBook = survivorTenRank(rank);
  if (kind === "dragonology") {
    const level = Math.min(5, survivorTenRank(rank));
    stats.int += Math.ceil(level / 2);
    stats.ext.renewalDragonology = level;
  }
  if (kind === "faith") {
    survivorModifyHp(stats,hp=>hp+200*rank);
    stats.ext.renewalFaith = rank;
  }
  if (kind === "skinTemper") stats.ext.renewalSkinTemper = Math.max(0,Math.min(5,rank));
  if (kind === "weaponResearch") stats.ext.renewalWeaponResearch = Math.max(0,Math.min(10,rank));
  if (kind==="blessing"||kind==="increaseAgi") survivorAcolyteBuff(stats,kind,rank);
  if (kind === "angelus") {
    // Renewal status.cpp SC_ANGELUS boosts only the VIT term of soft DEF.
    stats.def += Math.floor(Math.floor(stats.vit / 2) * rank / 20);
    if(stats.ext) stats.ext.renewalAngelus = rank;
    if(Number.isFinite(stats.maxHp))survivorModifyHp(stats,hp=>hp+50*rank);
  }
  if (kind === "concentrate") { const factor = 1 + (2 + rank) / 100; stats.agi *= factor; stats.dex *= factor; }
  if (kind === "owl") stats.dex += rank;
  if (kind === "vulture" || kind === "snakeeye") stats.atkRange += 32 * rank;
  if (kind === "vulture") stats.ext.renewalVultureRank = rank;
  if (kind === "snakeeye" && stats.ext) stats.ext.renewalSnakeEye = rank;
  if (kind === "singleaction") stats.ext.renewalSingleAction = rank;
  if(kind==="spiritRecovery"){const lv=Math.min(5,survivorTenRank(rank));stats.regenStill+=(4*lv+Math.floor(stats.maxHp*lv/500))/10;}
  if(kind==="starAnger"||kind==="starBless"){const family=skill.key.split("_")[1].toLowerCase();const field=kind==="starAnger"?"renewalStarAnger":"renewalStarBless";stats.ext[field]={...stats.ext[field],[family]:rank};}
  if(kind==="musicLesson")stats.ext.renewalMusicLesson=survivorTenRank(rank);
  if(kind==="danceLesson")stats.ext.renewalDanceLesson=survivorTenRank(rank);
  if(kind==="maceMastery")stats.ext.renewalMaceCrit=survivorTenRank(rank);
  if(kind==="starDevil")stats.ext.renewalStarDevil=rank;
  if(kind==="kihop")stats.ext.renewalKihop=rank;
  if (kind === "hpRecovery") stats.regenStill += (5 * rank + stats.maxHp * .002 * rank) / 10;
  if (kind === "movingRecovery") stats.regenMoving += .5;
  if (kind === "dodge") { stats.flee += .006 * rank; if(stats.ext) stats.ext.renewalDodge = 3 * rank; }
  if (Object.hasOwn(survivorRenewalWeapons, kind)) {
    const points = {swordMastery: 4, twohandMastery: 4, spearMastery: 4, maceMastery: 3, axeMastery: 3, katarMastery: 3}[kind];
    // The native ATK already feeds skill ratios. Only the rebuilt basic lane
    // needs the separately recorded contribution from gear-eligible passives.
    stats.atk += points * rank;
    if(stats.ext) stats.ext.renewalBasicMastery = (stats.ext.renewalBasicMastery ?? 0) + points * rank;
  }
}

function survivorEsSupportTarget(game,enemy,id){
  return !!enemy&&!enemy.dead&&!enemy.removed&&!survivorEnemyStatusImmune(enemy)&&!(enemy.hiddenUntil>game.time)&&!(enemy.survivorEsEffects?.[id]>game.time);
}
function survivorEsEffectActive(game,enemy,id){return (enemy?.survivorEsEffects?.[id]??0)>game.time;}
function survivorEsSupport(game,weapon,skill,target,rank){
  if(!survivorEsSupportTarget(game,target,weapon.id))return false;
  target.survivorEsEffects??={};
  target.survivorEsEffects[weapon.id]=game.time+survivorRenewalValue(skill.duration,rank)/1000;
  return true;
}
function survivorEsDefense(game,enemy,stats){
  if(survivorEsEffectActive(game,enemy,"ro_sl_ske")){stats.hardDef=Math.trunc(stats.hardDef/2);stats.softDef=Math.trunc(stats.softDef/2);}
  if(survivorEsEffectActive(game,enemy,"ro_sl_ska")){stats.softDef+=80;stats.softMdef=90;}
  return stats;
}
function survivorPotionPitcherHeal(game,rank,random=Math.random){
  const lv=Math.min(5,Math.max(1,Math.floor(rank)||1));
  const research=Math.min(10,Math.max(0,game.stats.ext?.renewalPotionResearch??game.skillLevel?.("ro_am_learningpotion")??0));
  const base=[45,105,175,325,325][lv-1]+Math.floor(random()*(lv*20+1));
  const spirit=survivorSpiritActive(game,"ro_sl_alchemist")?1+(game.charExp?.level??1)/100:1;
  return Math.floor(base*(100+10*lv+5*research)/100*spirit*(100+2*(game.stats.vit??0))/100*(100+10*(game.skillLevel?.("hp_recovery")??0))/100);
}
function survivorStealTarget(game,enemy){
  if(!enemy||enemy.dead||enemy.removed||enemy.def?.boss||enemy.survivorItemStolen||enemy.survivorStealAttempted||enemy.hiddenUntil>game.time)return false;
  const monster=renewalMonsterRecord(enemy,survivorMonsterCatalog,survivorMonsterMapping);
  return !!monster&&!monster.Modes?.Mvp&&!monster.Modes?.StatusImmune;
}
function survivorStealReward(game,enemy,rank,options={}){
  const monster=renewalMonsterRecord(enemy,survivorMonsterCatalog,survivorMonsterMapping);
  return attemptRenewalSteal(enemy,monster,survivorOriginalDropItems,{rank,dex:game.stats.dex??0,...options,grant:reward=>grantRenewalStealReward(game,reward,{
    gearExists:id=>!!Ae[id],gearAffixes:(id,tier,quality)=>Sh(quality,tier,id,game.classDef.id)
  })});
}
function survivorStealCast(game,enemy,rank){
  if(!survivorStealTarget(game,enemy))return false;
  survivorStealReward(game,enemy,rank);return true;
}
function survivorGankProc(game,enemy,hit,damage,rng=Math.random){
  const gankRank=game.skillLevel?.("ro_rg_snatcher")??0;
  if(!gankRank||damage<=0||enemy.dead||enemy.removed||game.player.dead||hit.src!==game.basicAttack||hit.final||hit.part||hit.survivorCritical===undefined)return false;
  const rank=game.loadout?.survivorSupportRanks?.steal??game.skillLevel?.("steal")??0;
  return !!survivorStealReward(game,enemy,rank,{normalHit:true,gankRank,weaponType:game.loadout?.weapon?.wtype,rng});
}
function survivorMugTarget(game,enemy){
  if(!enemy||enemy.dead||enemy.removed||enemy.def?.boss||enemy.survivorMugAttempted||enemy.hiddenUntil>game.time)return false;
  const monster=renewalMonsterRecord(enemy,survivorMonsterCatalog,survivorMonsterMapping);
  return !!monster&&monster.Level>0&&!monster.Modes?.Mvp&&!monster.Modes?.StatusImmune;
}
function survivorEarnZeny(game,amount){
  if(game.script?.survivorRaid?.custom)return;
  survivorCreditZeny(game,amount);
}
function survivorCreditZeny(game,amount){
  if(!Number.isFinite(amount)||amount<=0)return;
  const balance=game.zeny??0;
  game.survivorEarnedZeny=(game.survivorEarnedZeny??balance)+amount;
  game.zeny=balance+amount;
}
function survivorMug(game,enemy,rank,rng=Math.random){
  if(!survivorMugTarget(game,enemy))return false;
  const monster=renewalMonsterRecord(enemy,survivorMonsterCatalog,survivorMonsterMapping);
  const level=monster.Level,lv=Math.max(1,Math.min(10,Math.trunc(rank)||1));
  const base=game.charExp?.level??game.stats.ext?.renewalLoadout?.level??1;
  const rate=10*lv+Math.trunc((game.stats.dex??0)/2)+Math.trunc((game.stats.luk??0)/2)+2*(base-level);
  enemy.survivorMugAttempted=true;
  if(rng()*1000<rate){
    survivorEarnZeny(game,8*level+Math.floor(rng()*(2*level+1))+Math.floor(lv*level/10));
    coffeePlayImpact(game,enemy,"str_dkhit");
  }
  return true;
}
function survivorRenewalSupport(game, weapon, skill, aim) {
  const count=game.fx?.length;
  const ok=survivorResolveSupport(game,weapon,skill,aim);
  if(ok===true&&count!==undefined&&game.fx?.length===count&&game.fxRoom?.()&&typeof coffeePlayImpact==="function"){
    const fx=survivorSupportPreloadFx[weapon.id]??survivorSupportCastFx[skill.kind]??
      (skill.target==="Self"?"str_concentration":"str_dkhit");
    coffeePlayImpact(game,skill.target==="Self"?game.player:aim?.e??game.player,fx);
  }
  return ok;
}
function survivorResolveSupport(game, weapon, skill, aim) {
  const rank = survivorBaseSkillRank(game, weapon);
  const mode = skill.kind;
  const seconds = game.survivorPermanentSkills?.has(weapon.id)?Infinity:survivorRenewalValue(skill.duration, rank, 8000) / 1000 || 8;
  const target = aim?.e;
  const buff = apply => survivorSetRenewalBuff(game, weapon.id, seconds, apply);
  if(weapon.id==="spear_quicken"||weapon.id==="fury"){
    if(survivorBuffBlocksRefresh(game,weapon.id))return false;
    if(weapon.id==="spear_quicken"){
      if(!["1hSpear","2hSpear"].includes(game.stats.ext?.renewalLoadout?.weaponType))return false;
      buff(stats=>{stats.ext.renewalSpearQuicken=rank;stats.critChance+=.03*rank;});
    }else buff(stats=>{stats.ext.renewalFury=rank;stats.critChance+=(75+25*rank)/1000;});
    return true;
  }
  if(mode==="highSupport")return survivorHighSupport(game,weapon,skill,rank,aim);
  switch (mode) {
    case "steal": return survivorStealCast(game,target,rank);
    case "mug": return survivorMug(game,target,rank);
    case "hunterTrap": return survivorPlaceHunterTrap(game, weapon, skill, target, rank);
    case "falconDetect": return survivorFalconDetect(game, weapon, skill, target);
    case "trapRemove": return survivorRemoveHunterTrap(game, weapon, skill, target);
    case "esSupport": return survivorEsSupport(game,weapon,skill,target,rank);
    case "mildWind": return false; // Applied at loadout initialization.
    case "classSpirit": return false; // Applied at loadout initialization, never an attack action.
    case "autoGuard":
    case "shrink": {
      if (!game.loadout?.shield) return false;
      const field = mode === "autoGuard" ? "survivorAutoGuard" : "survivorShrink";
      if (game[field]?.end > game.time) return false;
      if (mode === "shrink" && !(game.survivorAutoGuard?.end > game.time)) return false;
      game[field] = {rank, end: game.time + seconds};
      game.addBuff?.("ro_" + weapon.id, 1, seconds, weapon.id);
      return true;
    }
    case "onehandQuicken":
      if (!survivorSpiritActive(game,"ro_sl_knight") || (game.stats.ext?.renewalLoadout?.weaponType !== "1hSword" && game.loadout?.weapon?.wtype !== "검")) return false;
      if (survivorBuffBlocksRefresh(game,weapon.id)) return false;
      buff(stats=>{stats.ext.renewalOnehandQuicken=1;});
      return true;
    case "advancedAdrenaline":
      if (!survivorAdvancedAdrenalineReady(game)) return false;
      buff(stats=>{stats.ext.renewalAdvancedAdrenaline=true;});
      return true;
    case "twohandQuicken":
      if (game.stats.ext?.renewalLoadout?.weaponType !== "2hSword" && game.loadout?.weapon?.wtype !== "양손검") return false;
      if (survivorBuffBlocksRefresh(game,weapon.id)) return false;
      buff(stats => {
        stats.ext.renewalTwohandQuicken = rank;
        stats.critChance += (2 + rank) / 100;
      });
      return true;
    case "defender":
      if (!game.loadout?.shield || survivorBuffBlocksRefresh(game,weapon.id)) return false;
      buff(stats => { stats.ext.survivorDefenderRank = rank; });
      return true;
    case "pneuma": {
      if (game.survivorPneuma?.end > game.time) return false;
      game.survivorPneuma = {
        x: game.player.x, y: game.player.y, end: game.time + seconds, half: (skill.area + .5) * 32 * survivorAreaScale(game, weapon),
      };
      const wall=game.survivorPneuma;
      if(game.fxRoom?.()&&re.strs?.has("str_holyhit"))survivorFieldLoop(game,wall,"str_holyhit",seconds,()=>game.survivorPneuma===wall,false,survivorAreaScale(game,weapon));
      game.addBuff?.("ro_pneuma", 1, seconds, weapon.id);
      return true;
    }
    case "adjustment":
    case "madnessCancel":
    case "magicalBullet":
    case "gatlingFever": {
      const active = id => (game.survivorRenewalBuffs?.get(id)?.until ?? 0) > game.time;
      const coins = game.survivorPermanentSkills?.has(weapon.id)?0:skill.coins ?? 0;
      if ((game.survivorCoins ?? 0) < coins || survivorBuffBlocksRefresh(game,weapon.id)) return false;
      const weaponType = game.stats?.ext?.renewalLoadout?.weaponType;
      if (mode === "gatlingFever" && weaponType !== "Gatling" && game.loadout?.weapon?.wtype !== "개틀링건") return false;
      const opposite = mode === "adjustment" ? "madness_canceller" : mode === "madnessCancel" ? "ro_gs_adjustment" : null;
      if (opposite && active(opposite)) {
        game.survivorRenewalBuffs.delete(opposite);
        game.buffs?.delete("ro_" + opposite);
      }
      game.survivorCoins = (game.survivorCoins ?? 0) - coins;
      buff(stats => {
        if (mode === "adjustment") stats.ext.survivorAdjustment = true;
        if (mode === "madnessCancel") stats.ext.survivorMadnessCancel = true;
        if (mode === "magicalBullet") stats.ext.survivorMagicalBullet = true;
        if (mode === "gatlingFever") stats.ext.survivorGatlingFever = rank;
      });
      return true;
    }
    case "cracker": {
      if (!target || target.dead || target.removed || survivorEnemyStatusImmune(target) || target.hiddenUntil > game.time ||
          (game.survivorCoins ?? 0) < skill.coins) return false;
      const distance = survivorGunTargetDistance(game, target);
      if (distance > Math.abs(skill.range)) return false;
      game.survivorCoins -= skill.coins;
      game.applyStatus(target, {src: weapon.id, stun: skill.duration2 / 1000, stunChance: Math.max(30, 65 - 5 * distance) / 100});
      return true;
    }
    case "ninjaSoul": {
      const cost = Math.floor(game.stats.maxHp * .05);
      if (game.hp <= cost || survivorNinjaSoulActive(game)) return false;
      game.hp -= cost;
      survivorSetRenewalBuff(game, weapon.id, seconds, stats => {
        stats.str += rank;
        stats.int += rank;
      });
      return true;
    }
    case "mirrorImage": {
      if (survivorMirrorImageActive(game)) return false;
      const duration = seconds;
      game.survivorMirrorImage = {charges: Math.ceil(rank / 2), end: game.time + duration};
      survivorClearNinjaSoul(game);
      game.addBuff("ro_mirror_image", 1, duration, weapon.id);
      return true;
    }
    case "shadowLeap": {
      const landing = survivorShadowLeapLanding(game, target, weapon.reach(game));
      if (!landing) return false;
      Object.assign(game.player, landing);
      survivorEndHiding(game);
      return true;
    }
    case "adrenaline":
    case "overthrust": {
      const context=game.stats.ext?.renewalLoadout;
      if(!context?.mainWeapon||!context.complete||context.dualWield)return false;
      if(mode==="adrenaline"&&(!["1hAxe","2hAxe","Mace"].includes(context.weaponType)||game.survivorRenewalBuffs?.get("ro_bs_adrenaline2")?.until>game.time))return false;
      const key=mode==="adrenaline"?"renewalAdrenaline":"renewalOverthrust";
      survivorSetRenewalBuff(game,weapon.id,seconds,stats=>{stats.ext[key]=mode==="adrenaline"?rank:rank*5;});
      return true;
    }
    case "weaponPerfection":
    case "maximizeWeapon": {
      if (!game.stats.ext?.renewalLoadout?.mainWeapon || game.stats.ext.renewalLoadout.dualWield) return false;
      const key=mode==="weaponPerfection"?"renewalIgnoreSize":"renewalMaximize";
      survivorSetRenewalBuff(game,weapon.id,seconds,stats=>{stats.ext[key]=true;});
      return true;
    }
    case "lexAeterna":
      if (!survivorLexTarget(game, target, weapon.reach(game))) return false;
      target.survivorLexUntil = game.time + seconds;
      return true;
    case "impositio":
      if (survivorBuffBlocksRefresh(game,weapon.id)) return false;
      buff(stats => { stats.atk += 5 * rank; stats.matk += 5 * rank; (stats.ext??={}).impositio=5*rank; });
      return true;
    case "kyrie": {
      return survivorApplyKyrieShield(game,weapon.id,rank,seconds);
    }
    case "gloria":
      if (survivorBuffBlocksRefresh(game,weapon.id)) return false;
      buff(stats => { stats.luk += 30; });
      return true;
    case "loud":
      buff(stats => { stats.str += 4; stats.atk += 30; if(stats.ext) stats.ext.renewalLoudAtk=30; });
      coffeePlayImpact(game, game.player, "str_loud");
      return true;
    case "bladeStop": {
      if(survivorBladeStopActive(game)||game.survivorBladeStopWait?.until>game.time)return false;
      game.survivorBladeStopWait={rank,until:game.time+survivorRenewalValue(skill.duration,rank)/1000};
      return true;
    }
    case "steelBody": {
      if(survivorSteelBodyActive(game))return false;
      buff(stats=>{stats.speedMult*=.5;stats.ext.renewalSteelBody=true;});
      return true;
    }
    case "lexDivina": return survivorLexDivina(game,target,rank);
    case "signumCrucis": {
      const targets=survivorSignumTargets(game);
      for(const enemy of targets)if(Math.random()<(23+4*rank)/100)enemy.survivorSignumDef=10+4*rank;
      return targets.length>0;
    }
    case "suffragium": {
      if(survivorBuffBlocksRefresh(game,weapon.id))return false;
      buff(stats=>{(stats.ext??={}).priestCast=.15*rank;});return true;
    }
    case "statusRecovery": {
      if(!survivorRecoveryTarget(game,target))return false;
      game.applyStatus(target,{src:weapon.id,blind:18,blindChance:1});
      return true;
    }
    case "cure": {
      if (!survivorCureReady(game)) return false;
      for (const status of ["blind", "confusion"]) delete game.survivorPlayerStatuses[status];
      return true;
    }
    case "detoxify": {
      const statuses = game.survivorPlayerStatuses;
      if (!(statuses?.poison > game.time)) return false;
      delete statuses.poison;
      return true;
    }
    case "poisonReact": {
      if(game.survivorPoisonReact?.until>game.time)return false;
      const duration=seconds;
      game.survivorPoisonReact={rank,charges:Math.floor(rank/2),until:game.time+duration,boost:false};
      game.addBuff("ro_poisonreact",1,duration,weapon.id);
      return true;
    }
    case "dispell": return survivorDispell(game,target,rank);
    case "spellbreaker": return survivorSpellbreaker(game,target,rank);
    case "enemyElement": return survivorApplyEnemyElement(game,target,weapon.id);
    case "hindsight":
      if(!survivorHindsightOptions(game,rank).length)return false;
      buff(stats=>{stats.ext.renewalHindsight=rank;});
      return true;
    case "elementField": return survivorApplyField(game, weapon, rank);
    case "stoneCurse": return survivorStoneCurse(game, target, skill, rank, ge);
    case "energyCoat":
      if (game.survivorEnergyCoatUntil > game.time) return false;
      game.survivorEnergyCoatUntil = game.time + seconds;
      game.addBuff("ro_energycoat", 1, seconds, weapon.id);
      coffeePlayImpact(game,game.player,"str_energycoat");
      return true;
    case "endure": {
      if (game.survivorEndure?.until > game.time) return false;
      const duration = seconds;
      game.survivorEndure = {rank, until: game.time + duration, remaining: 7};
      game.addBuff("ro_endure", 1, duration, weapon.id);
      coffeePlayImpact(game,game.player,"str_guardstance");
      return true;
    }
    case "magicRod":
      if (!survivorMagicRodReady(game, seconds)) return false;
      game.survivorMagicRodUntil = game.time + seconds;
      if(game.stats?.ext?.renewalLoadout?.capsuleProcs?.platinum){
        game.platinumUntil=game.time+30;
        game.addBuff("ro_platinum",1,30,weapon.id);
      }
      game.addBuff("ro_magicrod", 1, seconds, weapon.id);
      return true;
    case "armorEndow": return survivorApplyArmorEndow(game);
    case "elementalEndow":
    case "aspersio":
    case "enchantPoison":
      if(game.survivorWeaponEndow==="off"&&survivorSelectableEndows.includes(weapon.id))return false;
      return survivorApplyWeaponEndow(game, weapon, rank);
    case "sight": return survivorSightCast(game, skill);
    case "ruwach": return survivorSightCast(game, skill, weapon);
    case "sightBlaster": return survivorSightBlasterCast(game,weapon,skill,rank);
    case "suiton": return survivorSuitonCast(game, weapon, skill, target, rank);
    case "quagmire": return survivorQuagmireCast(game,weapon,skill,target,rank);
    case "hammerFall": return survivorHammerFallCast(game,weapon,skill,target,rank);
    case "iceWall": return survivorIceWallCast(game,weapon,skill,target,rank);
    case "estimation": return survivorEstimationCast(game,weapon,skill,target);
    case "firstAid":
      if(!survivorFirstAidReady(game))return false;
      // rAthena 1c330583 novice/firstaid.cpp restores a flat 5 HP, independent of MATK.
      game.healPlayer(5);
      firstAidSafetyWall(game);
      return true;
    case "potionPitcher": {
      if(game.hp>=game.stats.maxHp)return false;
      game.healPlayer(survivorPotionPitcherHeal(game,rank));
      coffeePlayImpact(game,game.player,"str_holyhit");return true;
    }
    case "heal": {
      const power = Math.floor(((game.charExp?.level ?? 1) + game.stats.int) / 5) * 3 * rank + game.stats.matk;
      if (target?.def.undead) game.damageEnemy(target, power / 2, {src: weapon.id, element: "holy"});
      else if (game.hp < game.stats.maxHp) game.healPlayer(Math.floor(power*(1+(game.stats.ext?.renewalLoadout?.castHeal?.receivedHeal??0)/100)*Math.round((game.stats.ext?.renewalLoadout?.castHeal?.healOnly??0)+100*(game.stats.ext?.renewalLoadout?.castHeal?.healRate??1)+(game.angelicUntil>game.time?20:0))/100));
      else return false;
      break;
    }
    case "provoke":
      if (!target || survivorEnemyStatusImmune(target)) return false;
      target.survivorProvoke = {until: game.time + seconds, defensePct: 5 + 5 * rank, attack: (2 + 3 * rank) / 100};
      break;
    case "decreaseAgi":
      if (!target) return false;
      game.applyStatus(target, {slow: seconds, src: weapon.id});
      break;
    case "blessing":
      buff(stats => survivorRenewalPassive(stats,rank,skill));
      break;
    case "increaseAgi":
      if (game.hp <= 15) return false;
      game.hp -= 15;
      buff(stats => survivorRenewalPassive(stats,rank,skill));
      break;
    case "angelus":
      buff(stats => survivorRenewalPassive(stats,rank,skill));
      break;
    case "concentrate":
      buff(stats => { const factor = 1 + (2 + rank) / 100; stats.agi *= factor; stats.dex *= factor; });
      break;
    case "increasing":
      // Renewal status.cpp SC_INCREASING. Solo entry buffs cost no coins.
      buff(stats => { stats.dex += 4; stats.agi += 4; stats.ext.survivorIncreasing = true; });
      break;
    case "coin":
      if (ge() < .20 + .10 * rank) game.survivorCoins = Math.min(10, (game.survivorCoins ?? 0) + 1);
      break;
    case "relocate":
      survivorMoveSkill(game, (target?.x ?? game.player.x + 120) - game.player.x,
        (target?.y ?? game.player.y) - game.player.y, 180);
      break;
    default:
      return false;
  }
  const castFx=survivorSupportCastFx[mode];
  if(castFx)coffeePlayImpact(game, ["provoke","decreaseAgi"].includes(mode)||(mode==="heal"&&target?.def.undead)?target:game.player,castFx);

  return true;
}

function survivorSoulTarget(game,enemy){
  if(!enemy||enemy.dead||enemy.removed||enemy.hiddenUntil>game.time)return false;
  const rate=typeof survivorOriginalHitElement==="function"
    ?survivorOriginalHitElement(game,enemy,{element:"ghost",survivorAttackKind:"magic"}):null;
  return rate===null||rate>0;
}
function survivorRenewalTargets(game, weapon, skill) {
  const mode = skill.kind;
  const reach = weapon.reach(game);
  if(survivorAvoidWarnings(game)&&(weapon.id==="charge_attack"||skill.key==="NJ_KIRIKAGE"||weapon.id==="ro_tk_jumpkick")){
    return game.priorityEnemies(32,reach).find(e=>survivorDashLanding(game,e,reach,false,24))??null;
  }
  if(weapon.id==="soul_strike")return game.priorityEnemies(Infinity,reach).find(e=>survivorSoulTarget(game,e));
  if (weapon.id === "beast_strafing") return survivorBeastStrafingReady(game) ? game.priorityEnemies(10,reach).find(e=>survivorBeastStrafingTarget(game,weapon,e)) : null;
  if(Object.hasOwn(survivorKickStances,weapon.id))return survivorKickTarget(game,weapon);
  if (weapon.id==="ro_pr_turnundead")return game.priorityEnemies(10,reach).find(e=>survivorTurnUndeadTarget(game,e));
  if (mode === "esSupport") return game.priorityEnemies(10,reach).find(enemy=>survivorEsSupportTarget(game,enemy,weapon.id));
  if (mode === "stoneCurse") return game.priorityEnemies(10, reach).find(enemy => survivorStoneCurseTarget(game, enemy));
  if (mode === "dispell") return game.priorityEnemies(10,reach).find(enemy=>survivorDispellTarget(game,enemy));
  if (mode === "lexDivina") return game.priorityEnemies(10,reach).find(enemy=>survivorLexDivinaTarget(game,enemy));
  if (mode === "spellbreaker") return game.priorityEnemies(10,reach).find(enemy=>survivorSpellbreakerTarget(game,enemy));
  if (mode === "enemyElement") return game.priorityEnemies(10,reach).find(enemy=>survivorEnemyElementTarget(game,enemy));
  if (mode === "lexAeterna") return game.priorityEnemies(10, reach).find(enemy => survivorLexTarget(game, enemy, reach));
  if (mode === "falconDetect") return survivorFalconDetectTarget(game, weapon, skill);
  if (skill.trap) return survivorHunterTrapAim(game, weapon, skill);
  if (weapon.id==="ro_am_spheremine"&&game.survivorSphereMines?.size>=3)return null;
  if (mode === "steal") return game.priorityEnemies(10,reach).find(e=>survivorStealTarget(game,e));
  if (mode === "mug") return game.priorityEnemies(10,reach).find(e=>survivorMugTarget(game,e));
  if (mode === "cracker") {
    return game.priorityEnemies(10, reach).find(enemy => !survivorEnemyStatusImmune(enemy) && !enemy.dead && !enemy.removed &&
      !(enemy.stunUntil > game.time) && !(enemy.hiddenUntil > game.time) && survivorGunTargetDistance(game, enemy) <= Math.abs(skill.range));
  }
  if (mode === "shadowLeap") {
    if (game.survivorHideSkill !== "hiding" || !(game.hiddenUntil > game.time)) return null;
    return game.priorityEnemies(10, reach).find(enemy =>
      !enemy.dead && !enemy.removed && !(enemy.hiddenUntil > game.time) &&
      survivorShadowLeapLanding(game, enemy, reach));
  }
  if(mode==="hammerFall"){
    if(game.survivorHammerFallPending)return null;
    return game.priorityEnemies(10,reach).find(e=>!e.dead&&!e.removed&&!(e.hiddenUntil>game.time)&&Math.hypot(e.x-game.player.x,e.y-game.player.y)<=reach);
  }
  if(mode==="iceWall"){
    if (!game.walk?.cellOf || game.walk.survivorIceWalls?.size ||
        (game.world3d && !re.sheet("fx_freeze").loaded)) return null;
    const rank=survivorBaseSkillRank(game,weapon);
    const step=dt/2;
    for(const enemy of game.priorityEnemies(10,reach)){
      if(enemy.dead||enemy.removed||enemy.hiddenUntil>game.time)continue;
      const dx=enemy.x-game.player.x,dy=enemy.y-game.player.y,len=Math.hypot(dx,dy);
      if(len<step*3)continue;
      const distance=Math.min(len-step,reach-step);
      if(distance<step*2)continue;
      const point={x:game.player.x+dx/len*distance,y:game.player.y+dy/len*distance};
      if(survivorIceWallCells(game,point,rank).length>=3)return {...point,survivorAutoIceWall:true};
    }
    return null;
  }
  if (mode === "suiton") {
    if (game.survivorNinjaField?.kind === "suiton" && game.survivorNinjaField.end > game.time) return null;
    return game.priorityEnemies(10, reach).find(enemy =>
      !enemy.dead && !enemy.removed && !(enemy.hiddenUntil > game.time) && survivorSuitonCanPlace(game, enemy, reach));
  }
  if(mode==="quagmire"){
    const fields=(game.survivorQuagmires??[]).filter(f=>f.end>game.time);
    if(fields.length>=skill.activeInstance)return null;
    const half=(skill.unitLayout+.5) * 32 * survivorAreaScale(game, skill);
    return game.priorityEnemies(10,reach).find(e=>!e.dead&&!e.removed&&!survivorEnemyStatusImmune(e)&&!fields.some(f=>Math.abs(e.x-f.x)<=half&&Math.abs(e.y-f.y)<=half)&&(!game.walk?.lineClear||game.walk.lineClear(game.player.x,game.player.y,e.x,e.y)));
  }
  if (weapon.id === "blitz_beat") {
    return game.priorityEnemies(10, reach).find(enemy =>
      !enemy.dead && !enemy.removed && !(enemy.hiddenUntil > game.time) &&
      survivorSuitonCanPlace(game, enemy, reach));
  }
  if (["provoke", "decreaseAgi", "relocate"].includes(mode) || (mode === "attack" || survivorRenewalNativeOverrides.has(weapon.id)) && skill.target !== "Self") {
    const enemies = game.priorityEnemies(10, reach).filter(e=>!e.dead&&!e.removed&&!(e.hiddenUntil>game.time));
    if (weapon.id === "back_stab") return enemies.find(enemy => survivorBackStabLanding(game, enemy));
    if(weapon.id==="ro_as_splasher")return enemies.find(e=>!survivorEnemyStatusImmune(e)&&!e.survivorSplasher);
    return mode === "provoke"
      ? enemies.find(enemy => !survivorEnemyStatusImmune(enemy) && !(enemy.survivorProvoke?.until > game.time))
      : enemies[0];
  }
}

function survivorFireCellEffects(game, cells, end, active, scale = 1) {
  for (const [index, cell] of cells.entries()) {
    if (!game.fxRoom?.()) break;
    survivorFieldLoop(game,cell,index % 2 ? "str_firewall2" : "str_firewall1",end-game.time,
      ()=>active() && cell.charges>0,false,.7*scale);
  }
}

function survivorSuitonCanPlace(game, point, reach) {
  const {player, walk, bounds} = game;
  if (!point || !Number.isFinite(point.x) || !Number.isFinite(point.y) ||
      Math.hypot(point.x - player.x, point.y - player.y) > reach) return false;
  if (bounds && (point.x < bounds.x0 || point.x > bounds.x1 || point.y < bounds.y0 || point.y > bounds.y1)) return false;
  return !walk || (walk.walkable(point.x, point.y) && walk.lineClear(player.x, player.y, point.x, point.y));
}

function survivorSuitonCast(game, weapon, skill, point, rank) {
  if (!survivorSuitonCanPlace(game, point, weapon.reach(game))) return false;
  game.survivorNinjaField = {
    kind: "suiton", x: point.x, y: point.y, half: (survivorRenewalValue(skill.area, rank) + .5) * 32 * survivorAreaScale(game, weapon),
    agiPenalty: Math.max(0, 3 * Math.floor((rank + 1) / 3) - (rank > 4 ? 1 : 0)),
    end: game.time + survivorRenewalValue(skill.duration, rank) / 1000,
  };
  const field=game.survivorNinjaField;
  if(game.fxRoom?.()&&re.strs?.has("str_waterhit"))survivorFieldLoop(game,field,"str_waterhit",field.end-game.time,()=>game.survivorNinjaField===field,false,survivorAreaScale(game,weapon));
  return true;
}

function survivorSuitonAt(game, point) {
  const field = game.survivorNinjaField;
  if (field?.kind !== "suiton" || field.end <= game.time || game.player.dead ||
      Math.abs(point.x - field.x) > field.half || Math.abs(point.y - field.y) > field.half) return null;
  if (game.walk?.lineClear && !game.walk.lineClear(field.x, field.y, point.x, point.y)) return null;
  return field;
}

function survivorSignumTarget(game,enemy){
  if(!enemy||enemy.dead||enemy.removed||enemy.def?.boss||enemy.def?.t3||enemy.hiddenUntil>game.time||enemy.survivorSignumDef>0)return false;
  const original=survivorOriginalMonster(enemy);
  if(!original||original.Modes?.StatusImmune||original.Modes?.Mvp)return false;
  const effective=survivorEnemyElementOverride(game,enemy,original)??original;
  return original.Race==="Demon"||effective.Element==="Undead";
}
function survivorSignumTargets(game){
  const {x,y}=game.player,range=survivorRenewal.signum_crucis.area*32*survivorAreaScale(game,"signum_crucis");
  return game.enemiesInRadius(x,y,Math.SQRT2*range).filter(e=>Math.abs(e.x-x)<=range&&Math.abs(e.y-y)<=range&&survivorSignumTarget(game,e));
}
function survivorSignumDefense(enemy,stats){
  if(!enemy.def?.boss&&!enemy.def?.t3&&enemy.survivorSignumDef>0)stats.hardDef-=Math.trunc(stats.hardDef*Math.min(50,enemy.survivorSignumDef)/100);
  return stats;
}
function doramFieldRank(game,enemy,key){
 const f=game?.doramFields?.[key];
 if(!f||game.time>=f.until||Math.max(Math.abs(enemy.x-f.x),Math.abs(enemy.y-f.y))>f.radius)return 0;
 return key==="SU_CN_POWDERING"&&survivorEnemyStatusImmune(enemy)?0:f.r;
}
function survivorEffectiveMonsterStats(game, enemy, original) {
  const agiPenalty = (survivorSuitonAt(game, enemy)?.agiPenalty ?? 0) + (enemy.adoramusUntil>game.time?enemy.adoramusAgi:0);
  const agiBonus = enemy.survivorMvpAgiUntil > game.time ? (enemy.survivorMvpAgiBonus ?? 0) : 0;
  const effects=enemy.upperEffects;
  const rank=k=>effects?.[k]?.until>game.time?effects[k].r:0;
  const harmony=rank("MI_HARMONIZE");
  if(harmony||rank("fourArmor")){
   original={...original};
   if(harmony)for(const key of ["Str","Vit","Int","Agi","Dex","Luk"])original[key]=Math.max(1,original[key]-5-5*harmony);
   if(rank("fourArmor"))original.Vit-=Math.floor(original.Vit*.4);
  }
  const stats = renewalEffectiveMonsterStats(original, game.time, enemy.survivorQuagmire, agiPenalty - agiBonus, enemy.upperEffects?.WL_MARSHOFABYSS);
  if(game.doramFields){
   if(doramFieldRank(game,enemy,"SU_NYANGGRASS"))for(const k of ["hardDef","hardMdef"])stats[k]=Math.floor(stats[k]/2);
   if(doramFieldRank(game,enemy,"SU_CN_POWDERING"))for(const k of ["weaponAtkMin","weaponAtkMax","matkMin","matkMax"])stats[k]=Math.floor(stats[k]/2);
  }
  if(rank("NC_ANALYZE"))for(const key of ["hardDef","softDef","hardMdef","softMdef"])stats[key]-=Math.floor(stats[key]*.14*rank("NC_ANALYZE"));
  if(rank("PF_MINDBREAKER")){
   stats.softMdef-=Math.floor(stats.softMdef*.12*rank("PF_MINDBREAKER"));
   for(const key of ["matkMin","matkMax"])stats[key]=Math.floor(stats[key]*(1+.2*rank("PF_MINDBREAKER")));
  }
  if(rank("fourWeapon"))for(const key of ["weaponAtkMin","weaponAtkMax"])stats[key]-=Math.floor(stats[key]/4);
  if(rank("PF_SPIDERWEB"))stats.flee=Math.floor(stats.flee/2);
  if(rank("NC_INFRAREDSCAN"))stats.flee-=Math.floor(stats.flee*.3);
  if(game.enemyInsignia){
   const crest=fourEnemyCrest(game,enemy);
   if(crest==="earth2")stats.hardDef+=50;
   if(crest==="earth3")stats.hardMdef+=50;
   if(crest==="fire3")for(const key of ["matkMin","matkMax"])stats[key]+=50;
   if(crest?.endsWith("2"))for(const key of ["weaponAtkMin","weaponAtkMax"])stats[key]=Math.floor((stats[key]+(crest==="fire2"?50:0))*1.1);
  }
  if(enemy.upperFreezingUntil>game.time)stats.hardDef-=Math.trunc(stats.hardDef/10);
  if(enemy.upperBurnUntil>game.time){
    stats.hardMdef-=Math.trunc(stats.hardMdef/4);
    stats.softMdef-=Math.trunc(stats.softMdef/4);
  }
  if(enemy.tarotWorld>game.time){for(const key of ["hit","flee","hardDef"])stats[key]=Math.floor(.8*stats[key]);}
  if(enemy.upperEffects?.RL_C_MARKER?.until>game.time)stats.flee-=10;
  const gloomy=enemy.upperEffects?.WM_GLOOMYDAY;
  if(gloomy?.until>game.time)stats.flee-=Math.floor(stats.flee*(20+5*gloomy.r)/100);
  if(enemy.newPoison===12717)stats.flee-=Math.floor(stats.flee*.1);
  stats.luk = enemy.survivorCurseUntil > game.time ? 0 : original.Luk;
  if (enemy.survivorMvpPowerUntil > game.time) stats.hit *= 2;
  // rAthena 1c3305835acb7387463b9e1395c2b58082bc8a1b status.cpp:7314,7397.
  // SM_PROVOKE subtracts each physical DEF component with integer division.
  const provoke=enemy.survivorProvoke;
  if(provoke?.until>game.time){
    stats.hardDef-=Math.trunc(stats.hardDef*provoke.defensePct/100);
    stats.softDef-=Math.trunc(stats.softDef*provoke.defensePct/100);
  }
  const fling = enemy.survivorFling;
  if (fling?.until > game.time) {
    stats.hardDef -= Math.trunc(stats.hardDef * fling.coins / 20);
    stats.softDef -= Math.trunc(stats.softDef * fling.coins / 20);
  }
  if (survivorStoneActive(game, enemy)) {
    stats.hardDef = Math.trunc(stats.hardDef / 2);
    stats.hardMdef = Math.trunc(stats.hardMdef * 1.25);
  }
  return survivorEsDefense(game,enemy,survivorSignumDefense(enemy,stats));
}

function survivorCrimsonFireFormation(game, weapon, skill, rank) {
  const {x, y} = game.player, bounds = game.bounds, walk = game.walk;
  const cells = [];
  const charges = 4 + Math.ceil(rank / 2), scale = survivorAreaScale(game, weapon);
  if (!(scale > 0)) return false;
  // Keep the empty center at most one tile wide. Share the rest of the
  // original 5x5 footprint between the two outer lanes on each side.
  const edge = 80 * scale, inner = 16 * Math.min(1, scale), lane = (edge - inner) / 2;
  const cuts = [-edge, -inner - lane, -inner, inner, inner + lane, edge];
  const xs = cuts.map(offset => x + offset), ys = cuts.map(offset => y + offset);
  for (let row = 0; row < 5; row++) {
    for (let column = 0; column < 5; column++) {
      if (row === 2 && column === 2) continue;
      const x0 = xs[column], x1 = xs[column + 1], y0 = ys[row], y1 = ys[row + 1];
      const cellX = (x0 + x1) / 2, cellY = (y0 + y1) / 2;
      if (bounds && (cellX < bounds.x0 || cellX > bounds.x1 || cellY < bounds.y0 || cellY > bounds.y1)) continue;
      if (walk && (!walk.walkable(cellX, cellY) || !walk.lineClear(x, y, cellX, cellY))) continue;
      cells.push({x: cellX, y: cellY, x0, x1, y0, y1, radius: Math.hypot(x1-x0,y1-y0)/2, charges});
    }
  }
  if (!cells.length) return false;
  const field = {kind: "fire", end: game.time + skill.duration / 1000, cells};
  // Cast-local cells own both damage and visual lifetimes. Suiton keeps its own slot.
  const active = () => game.time < field.end && !game.player.dead;
  survivorFireCellEffects(game, cells, field.end, active, lane / 32);
  function pulse() {
    if (!active()) return;
    const {dmg, hit} = weapon.mod(game);
    const damage = Math.round(Math.max(1, game.stats.matk) * skill.ratio / 100 * (1 + dmg));
    for (const cell of cells) {
      if (!cell.charges) continue;
      const targets = new Set(game.enemiesInRadius(cell.x, cell.y, cell.radius + 1e-6));
      for (const enemy of targets) {
        if (!cell.charges) break;
        if (enemy.dead || enemy.removed || enemy.hiddenUntil > game.time ||
            enemy.x < cell.x0 || enemy.x >= cell.x1 || enemy.y < cell.y0 || enemy.y >= cell.y1) continue;
        cell.charges--;
        game.damageEnemy(enemy, damage, {...hit, src: weapon.id, element: "fire", part: "技能",
          ...survivorMagicComponents(skill.ratio/100,dmg), fromX: cell.x, fromY: cell.y});
        coffeePlayImpact(game, enemy, "str_firehit");
      }
    }
    if (cells.some(cell => cell.charges)) game.schedule(skill.interval / 1000, pulse);
  }
  pulse();
  return true;
}

function survivorRenewalFirewall(game, weapon, skill, target) {
  const dx = target.x - game.player.x, dy = target.y - game.player.y;
  const length = Math.hypot(dx, dy) || 1;
  const rank = survivorBaseSkillRank(game, weapon);
  const end = game.time + survivorRenewalValue(skill.duration, rank, 5000) / 1000;
  game.survivorFirewalls ??= [];
  game.survivorFirewalls = game.survivorFirewalls.filter(wall => wall.end > game.time);
  const wall = {end};
  game.survivorFirewalls.push(wall);
  const scale = survivorAreaScale(game, weapon);
  const cells = [-1, 0, 1].map(offset => ({
    x: target.x - 32 * scale * offset * dy / length,
    y: target.y + 32 * scale * offset * dx / length,
    charges: rank + 2,
  }));
  const recentlyHit = new Map();
  survivorFireCellEffects(game, cells, end, () => game.time < end, scale);
  function pulse() {
    if (game.time >= end || !cells.some(cell => cell.charges > 0)) return;
    for (const cell of cells) {
      if (!cell.charges) continue;
      for (const enemy of game.enemiesInRadius(cell.x, cell.y, 19 * scale)) {
        if (enemy.dead || (recentlyHit.get(enemy) ?? -1) > game.time || !cell.charges) continue;
        recentlyHit.set(enemy, game.time + .10);
        const fire = enemy.def.element === "fire" || enemy.def.element === "Fire";
        const {dmg} = weapon.mod(game);
        const hit = {...survivorMagicComponents(.5,dmg),src: weapon.id, element: "fire", part: "火焰之壁", fromX: cell.x, fromY: cell.y};
        if (!fire && !enemy.def.undead) hit.knock = 64;
        game.damageEnemy(enemy, Math.round(Math.max(1, game.stats.matk) * .5 * (1 + dmg)), hit);
        coffeePlayImpact(game, enemy, "str_firehit");
        cell.charges--;
      }
    }
    game.schedule(.10, pulse);
  }
  pulse();
  return true;
}

function survivorSpearTargets(game, target) {
  const {x, y} = game.player;
  const dx = target.x - x, dy = target.y - y;
  const distance = Math.hypot(dx, dy) || 1;
  const nx = dx / distance, ny = dy / distance;
  const width = 20 * survivorAreaScale(game,"ro_kn_spearstab");
  return [...new Set([target, ...game.enemiesInRadius(x, y, distance + width).filter(enemy => {
    const ex = enemy.x - x, ey = enemy.y - y;
    const ahead = ex * nx + ey * ny;
    return ahead >= 0 && ahead <= distance && Math.abs(ex * ny - ey * nx) <= width;
  })])];
}

// Candidate skill-specific STR assets already present in the Survivor manifest.
// Generic element impacts remain only as fallback for unmapped attacks.
const survivorRenewalImpactFx = Object.freeze({
  ro_ht_landmine: "fx_blast", ro_ht_blastmine: "fx_blast", claymore_trap: "fx_blast", ro_ht_freezingtrap: "str_freeze",
  ro_ht_flasher: "str_holyhit", sandman: "str_stonecurse", auto_guard: "str_guardstance", sight: "fx_sight", ruwach: "fx_sight", desperado: "fx_desperado", ground_drift: "fx_grounddrift",
  holy_cross: "str_cross", grand_cross: "str_cross", crazy_uproar: "str_loud", ro_nj_zenynage: "str_maemor",
  flaming_petals: "str_firehit1", ro_nj_hyousensou: "str_waterhit", lightning_strike: "str_windhit1",
  ro_nj_hyousyouraku: "str_waterhit", ro_nj_raigekisai: "str_thunderstorm", ro_nj_kamaitachi: "str_windhit3",
  ro_gs_fling: "fx_coin", ro_as_splasher: "str_venomsplasher", envenom: "str_invenom", holy_light: "str_holyhit", ro_gs_dust: "str_dust", sand_attack: "str_dust", rapid_shower: "fx_rapidshower",
  spread_attack: "fx_spread", tracking: "str_tracking", triple_action: "fx_tripleaction",
  cart_revolution: "str_cartrevolution", mammonite: "str_maemor",
  ro_mg_fireball: "str_firehit", frost_diver: "str_freeze", lightning: "str_lightning", jupitel_thunder: "str_lightning",
});
const survivorSupportCastFx=Object.freeze({"blessing":"fx_blessing","angelus":"str_angelus","concentrate":"str_concentration","heal":"str_holyhit","increaseAgi":"fx_blessing","decreaseAgi":"str_dust","provoke":"str_provoke","hide":"fx_smoke","coin":"fx_coin","increasing":"fx_blessing","relocate":"fx_smoke"});
const survivorSupportPreloadFx=Object.freeze({"concentration":"str_concentration","angelus":"str_angelus","blessing":"fx_blessing","decrease_agi":"str_dust","heal":"str_holyhit","increase_agi":"fx_blessing","potion_pitcher":"str_holyhit","ro_nv_firstaid":"str_angelus","ro_bs_hammerfall":"fx_stun","ro_gs_glittering":"fx_coin","ro_gs_increasing":"fx_blessing","crazy_uproar":"str_loud","energy_coat":"str_energycoat","stone_curse":"str_stonecurse","ro_mo_bodyrelocation":"fx_smoke","endure":"str_guardstance","provoke":"str_provoke","ro_wz_icewall":"fx_freeze","ro_wz_quagmire":"str_wz_quagmire_0"});
function survivorCombatEffectAssets(ids) {
  const assets = new Set([...ids].flatMap(id=>[survivorRenewalImpactFx[id],survivorSupportPreloadFx[id]]).filter(Boolean));
  if(typeof survivorMobImpactFx!=="undefined"){
    for(const fx of Object.values(survivorMobImpactFx))assets.add(fx);
    assets.add("str_lg_rayofgenesis_1");
  }
  if(typeof survivorSkillFx!=="undefined")for(const fx of Object.values(survivorSkillFx))assets.add(fx);
  for(const id of ids){
    const key=id.startsWith("ro_sj_")?id.slice(3):"";
    const upper=survivorRenewal[id];
    if(upper?.upper){
      const art=survivorUpperArt(upper);if(art)assets.add(art);
      if(upper.druid)for(const extra of drExtraFx(upper)){
        assets.add(extra);
        const bottom=survivorBottomArt(extra);if(bottom)assets.add(bottom);
      }
      const impact=survivorUpperHitArt(upper);if(impact)assets.add(impact);
      for(const variant of Object.values(survivorVariantArt(upper.key)??{})){
        assets.add(variant);
        const bottom=survivorBottomArt(variant);
        if(bottom)assets.add(bottom);
      }
      const cast=survivorCastArt(upper);if(cast)assets.add(cast);
      if(upper.kind!=="highUtility")for(const id of [art,impact,cast]){
        const layer=survivorBottomArt(id);
        if(layer)assets.add(layer);
      }
      if(["NW_GRENADE_FRAGMENT","SH_COLORS_OF_HYUN_ROK","SO_SPELLFIST","SS_FOUR_CHARM"].includes(upper.key)){
        for(const fx of re.manifest?.advancedJobs?.[upper.owner]?.skills[upper.key.toLowerCase()]?.effects??[])assets.add(fx.id);
      }
    }
    const fx=key&&re.manifest?.advancedJobs?.star_emperor?.skills[key]?.effects[0]?.id;
    if(fx)assets.add(fx);
  }
  // Shared physical and elemental impacts cover runtime weapon/element changes.
  if(ids.size)for(const fx of ["str_concentration","str_dkhit","str_firehit","str_waterhit","str_windhit1","str_holyhit","str_invenom","str_dust"])assets.add(fx);
  if(ids.has("ro_as_poisonreact"))assets.add(survivorRenewalImpactFx.envenom);
  if(ids.has("ruwach"))assets.add("str_holyhit");
  if(ids.has("fire_wall")||ids.has("ro_nj_kaensin")||ids.has("demonstration"))
    for(const fx of ["str_firewall1","str_firewall2","str_firehit"])assets.add(fx);
  if(ids.has("venom_dust"))assets.add("str_venomsplasher");
  if(ids.has("thunderstorm"))assets.add("str_thunderstorm");
  if(ids.has("lord_of_vermilion"))assets.add("str_wz_vermilion_0");
  if(ids.has("ro_wz_icewall"))assets.add("fx_freeze");
  if(typeof survivorMobProjectile==="function"||ids.has("soul_strike"))assets.add("fx_particle1");
  if(ids.has("ro_mg_fireball"))assets.add("fx_fireball");
  if(typeof survivorMobProjectile==="function"||ids.has("arrow_shower")||[...ids].some(id=>survivorArrowIds.has(id)))assets.add("fx_arrow");
  if(ids.has("fire_pillar"))for(const fx of ["fx_firepillar","str_firehit"])assets.add(fx);
  if(ids.has("meteor_storm"))for(const fx of ["str_meteor1","str_meteor2","str_meteor3","str_meteor4","str_firehit"])assets.add(fx);
  if(["chain_combo","combo_finish","finger_offensive","asura_strike","magnus_exorcismus"].some(id=>ids.has(id)))assets.add("str_dkhit");
  if(typeof survivorMobImpactFx!=="undefined"&&survivorMobImpactFx.NPC_DRAGONBREATH)
    for(const variant of Object.values(survivorVariantArt("RK_DRAGONBREATH")??{}))assets.add(variant);
  if(typeof survivorMobImpactFx!=="undefined")for(const id of Object.values(survivorMobImpactFx)){
    const layer=survivorBottomArt(id);
    if(layer)assets.add(layer);
  }
  return assets;
}

// Load STR metadata once per requested effect. The engine owns texture loading,
// caching and projection, just as for the original jobs.
const survivorArtLoading=new Map();
function survivorPrepareArt(id){
  const file=re.manifest?.advancedEffects?.[id];
  if(!file||re.strs.has(id))return Promise.resolve();
  if(!survivorArtLoading.has(id)){
    const load=async()=>{
      const url="assets/"+file, dir=url.slice(0,url.lastIndexOf("/")+1);
      const response=await fetch(url);
      if(!response.ok)throw Error("特效載入失敗 "+id);
      const {fps,maxKey,layers}=await response.json();
      re.strs.set(id,{
        data:{fps,maxKey,ready:false,layers:layers.map(l=>({keys:l.keys,frames:l.tex.length,tex:[]}))},
        urls:layers.map(l=>l.tex.map(name=>dir+name)),loading:null
      });
    };
    survivorArtLoading.set(id,load().finally(()=>survivorArtLoading.delete(id)));
  }
  return survivorArtLoading.get(id);
}

async function survivorPreloadCombatEffects(loadout){
  const assets = survivorCombatEffectAssets(new Set([
    ...(loadout.survivorShadowSpell?[loadout.survivorShadowSpell.id]:[]),
    ...Object.keys(loadout.survivorAttackRanks ?? {}),
    ...Object.keys(loadout.survivorSupportRanks ?? {}),
    ...Object.keys(loadout.survivorPassiveRanks??{}).filter(id=>drEntryVisual(survivorRenewal[id])),
  ]));
  if(loadout.survivorShadowArt)for(const id of ["str_abc_from_the_abyss_0","str_abc_from_the_abyss_4","str_abc_abyss_flame_0"])assets.add(id);
  if(loadout.survivorCapeFx)for(const id of ["str_thunderstorm","fx_grounddrift","str_wl_hellinferno_0","str_wl_hellinferno_1","str_wl_chainlightning_1","str_new_earthgrave","str_new_diamonddust"])assets.add(id);
  if(loadout.survivorSupportRanks?.ro_abc_from_the_abyss)assets.add("str_abc_abyss_square_0");
  if(assets.has("str_abc_abyss_square_0")){
    assets.add("str_abc_abyss_square_1");
    const layer=survivorBottomArt("str_abc_abyss_square_0");
    if(layer)assets.add(layer);
  }
  // Include secondary layers for indirect casts and equipment triggers too.
  if(assets.has("str_wl_comet_0"))assets.add("str_wl_comet_1");
  for(const id of ["str_wl_comet_1","str_wl_hellinferno_1"]){
    const layer=assets.has(id)&&survivorBottomArt(id);
    if(layer)assets.add(layer);
  }
  await Promise.allSettled([...assets].map(survivorPrepareArt));
  const sheets = [...assets].filter(fx=>re.sheets.has(fx));
  const strLoads = [...assets].filter(fx=>re.strs.has(fx)).map(async fx=>{
    re.str(fx);
    await re.strs.get(fx)?.loading;
  });
  return Promise.allSettled([re.loadSheets(sheets),...strLoads]);
}

// Use the engine's existing projected arrow renderer, with a flight interval
// matching the native renderer's 2600 world units/second. Damage scheduling
// remains independent of the optional visual quality setting.
const survivorArrowIds = new Set(["double_strafe", "arrow_repel", "phantasmic_arrow", "ro_dc_throwarrow"]);
// Existing original texture assets; this is visual-only, not a second damage projectile.
// Solo maps extend beyond the fixed arena rectangle used by fv.
// Keep the original arrow sheet and speed, and let the scene clip the flight.
const survivorArrowSpeed=2.6; // map units per millisecond
function survivorArrowFlight(game,origin,target,delay=0){
  if(typeof survivorQuietVisual==="function"&&survivorQuietVisual())return;
  const dx=target.x-origin.x,dy=target.y-origin.y,distance=Math.hypot(dx,dy);
  if(!distance||!game.fxRoom(true))return;
  const start=game.world3d.project(origin.x,origin.y),end=game.world3d.project(target.x,target.y);
  const sprite=new cs(re.sheet("fx_arrow"),"a2"),view=new be();
  sprite.scale.set(1.1);
  sprite.rotation=Math.atan2(end.y-start.y,end.x-start.x)+Math.PI;
  sprite.visible=delay<=0;
  view.addChild(sprite);
  const x=origin.x,y=origin.y,anchor={x,y};
  let elapsed=-delay;
  game.addFx({view,anchor,upright:true,lift:40,update(ms){
    elapsed+=ms;
    if(elapsed<0)return false;
    sprite.visible=true;
    const t=Math.min(1,elapsed*survivorArrowSpeed/distance);
    anchor.x=x+t*dx;anchor.y=y+t*dy;
    return t>=1;
  }});
}
function survivorFireballFlight(game,caster,target){
  const sprite = new cs(re.sheet("fx_fireball"), "a0");
  const view = new be(); view.addChild(sprite);
  const origin = {x:caster.x,y:caster.y};
  const anchor = {x:origin.x,y:origin.y};
  const duration = Math.max(1, Math.hypot(target.x-origin.x,target.y-origin.y)/800*1000);
  const destination = {x:target.x,y:target.y};
  let elapsed = 0;
  game.addFx({view,anchor,upright:true,lift:40,update(ms){
    elapsed += ms;
    const t = Math.min(1,elapsed/duration);
    anchor.x = origin.x+(destination.x-origin.x)*t;
    anchor.y = origin.y+(destination.y-origin.y)*t;
    sprite.update(ms);
    return elapsed>=duration;
  }});
}
const survivorThrownFx = {
  throw_stone: ["tex_stone",540,10,1],
  shuriken: ["tex_shuriken",540,18,1],
  kunai: ["tex_kunai",760,0,1],
  venom_knife: ["tex_kunai",760,0,1],
  huuma: ["tex_huuma",380,14,2.4],
  spear_boomerang: ["tex_goblin_spear",900,0,1],
};
function survivorThrowFx(game,target,profile,origin=game.player) {
  const [key,speed,spin,scale] = profile;
  const texture = re.fxTextures.get(key);
  if (!texture || !game.fxRoom?.()) return;
  const x=origin.x,y=origin.y,dx=target.x-x,dy=target.y-y;
  const duration=Math.hypot(dx,dy)/speed*1000;
  if (!(duration>0)) return;
  const sprite=new ja(texture);
  sprite.anchor.set(.5);sprite.scale.set(scale);
  const start=game.world3d.project(x,y),end=game.world3d.project(target.x,target.y);
  const angle=Math.atan2(end.y-start.y,end.x-start.x);
  const view=new be();view.addChild(sprite);
  const anchor={x,y};let elapsed=0;
  game.addFx({view,anchor,upright:true,lift:40,update(ms){
    elapsed+=ms;const t=Math.min(1,elapsed/duration);
    anchor.x=x+dx*t;anchor.y=y+dy*t;
    sprite.rotation=angle+spin*elapsed/1000;
    return elapsed>=duration;
  }});
}
// Each cast owns its own WeakMap. Only the renderer sees the total, after
// defense and rounding. Never mix targets, echoes, or simultaneous casts.
function survivorHitNumber(game,enemy,hit,amount,lift,color,size,crit){
  if(typeof document!=="undefined"&&document.hidden&&typeof W!=="undefined"&&game===W)return;
  const group=hit.survivorNumbers;
  if(!group||(hit.survivorSecondary&&!hit.survivorFollowNumbers)||!game.schedule)
    return game.addNumber(amount,enemy.x,enemy.y,lift,color,size,crit);
  let state=group.get(enemy);
  if(!state)group.set(enemy,state={sum:0,n:0});
  const index=state.n++;
  state.sum+=amount;
  const x=enemy.x,y=enemy.y;
  const draw=()=>{
    const digit=game.addNumber(amount,x,y,lift+34*(index%3),0xffffff,1.45,crit);
    if(digit){digit.straight=true;digit.vx=0;digit.duration=530}
    return digit;
  };
  const digit=index&&hit.survivorSimultaneous?game.schedule(.09,draw):draw();
  if(index>0)game.schedule(hit.survivorNumberWait??.15,()=>{
    if(state.n===index+1)survivorGoldNumber(game,state.sum,x,y,lift);
  });
  return digit;
}
function survivorGoldNumber(game,total,x,y,lift){
  const gold=game.addNumber(total,x,y,lift+114,0xffd329,1.95,false);
  if(gold){gold.straight=true;gold.vx=0;gold.duration=850}
}
// Split only the primary floating number, after actual damage modifiers.
// Never split HP subtraction, status rolls, lifesteal or on-hit triggers.
function survivorDisplaySplitHit(game, count, apply) {
  if (typeof game.addNumber !== "function" || count <= 1 || typeof survivorQuietVisual==="function"&&survivorQuietVisual()) return apply();
  const original = game.addNumber;
  const own = Object.hasOwn(game, "addNumber");
  game.addNumber = function(amount, ...args) {
    // Restore immediately so nested damage keeps its own ordinary number.
    if (own) game.addNumber = original;
    else delete game.addNumber;
    if (!Number.isFinite(amount) || amount <= 0) return original.call(this, amount, ...args);
    const total = Math.round(amount);
    const quotient = Math.floor(total / count), remainder = total % count;
    const parts = Array.from({length: count}, (_, i) => quotient + (i < remainder ? 1 : 0)).filter(n => n > 0);
    const positioned=args.length>=3&&parts.length>1;
    const drawPart=(n,i)=>{
      if(!positioned)return original.call(game,n,...args);
      const digit=original.call(game,n,args[0],args[1],args[2]+34*(i%3),0xffffff,1.45,i===0&&args[5]);
      if(digit){digit.straight=true;digit.vx=0;digit.duration=490}
      return digit;
    };
    const first = drawPart(parts[0],0);
    for (let i = 1; i < parts.length; i++) {
      const part = parts[i];
      if (typeof game.schedule === "function") game.schedule(i * .09, () => drawPart(part,i));
      else original.call(game, part, ...args);
    }
    if(positioned&&game.schedule)game.schedule((parts.length-1)*.09+.15,()=>survivorGoldNumber(game,total,...args));
    return first;
  };
  try { return apply(); }
  finally {
    if (own) game.addNumber = original;
    else delete game.addNumber;
  }
}

// Vermilion is one aggregate damage event per enemy, not twenty full attacks.
// The square ground footprint adapts the RO unit layout to 32-unit Survivor cells.
function survivorVermilionAttack(game, weapon, skill, target, rank) {
  if (!target) return false;
  const {x, y} = target;
  const half = (skill.unitLayout + skill.unitRange + .5) * 32 * survivorAreaScale(game, weapon);
  const mod = weapon.mod(game);
  const base = Math.max(1, game.stats.matk);
  const ratio = survivorRenewalValue(skill.ratio, rank) / 100;
  if (game.fxRoom?.()) {
    const effect = xt("str_wz_vermilion_0", x, y, survivorAreaScale(game,weapon), 0);
    if (effect) game.addFx(effect);
  }
  const seen = new Set();
  for (const enemy of game.enemiesInRadius(x, y, Math.SQRT2 * half)) {
    if (seen.has(enemy) || enemy.dead || enemy.removed ||
        Math.abs(enemy.x - x) > half || Math.abs(enemy.y - y) > half) continue;
    seen.add(enemy);
    survivorDisplaySplitHit(game, Math.abs(skill.hits), () => game.damageEnemy(enemy, Math.round(base * ratio * (1 + mod.dmg)), {
      ...mod.hit,...survivorMagicComponents(ratio,mod.dmg), src: weapon.id, element: "wind", part: "技能",
      fromX: x, fromY: y, blind: skill.duration2 / 1000,
      blindChance: survivorRenewalValue(skill.blindChance, rank) / 100,
    }));
    coffeePlayImpact(game, enemy, "str_lightning");
  }
  return true;
}

// Renewal Storm Gust uses a fixed ground area and 450 ms damage pulses.
function survivorStormGustAttack(game, weapon, skill, target, rank) {
  if (!target) return false;
  const {x,y} = target;
  const half = (skill.unitLayout + skill.unitRange + .5) * 32 * survivorAreaScale(game, weapon);
  const mod = weapon.mod(game);
  const damage = Math.round(Math.max(1,game.stats.matk) * survivorRenewalValue(skill.ratio,rank)/100 * (1+mod.dmg));
  const pulse = () => {
    if (game.fxRoom?.()) {
      const effect = survivorNativeFrostFx(game,x,y);
      if (effect) game.addFx(effect);
    }
    const seen = new Set();
    for (const enemy of game.enemiesInRadius(x,y,Math.SQRT2*half)) {
      if (seen.has(enemy) || enemy.dead || enemy.removed || Math.abs(enemy.x-x)>half || Math.abs(enemy.y-y)>half) continue;
      seen.add(enemy);
      if (enemy.freezeUntil > game.time) continue;
      game.damageEnemy(enemy,damage,{...mod.hit,...survivorMagicComponents(survivorRenewalValue(skill.ratio,rank)/100,mod.dmg),src:weapon.id,element:"water",part:"技能",fromX:x,fromY:y,
        knock:skill.knock*32,freeze:skill.duration2/1000,freezeChance:survivorRenewalValue(skill.freezeChance,rank)/100});
      coffeePlayImpact(game,enemy,"str_freeze");
    }
  };
  for(let ms=skill.interval;ms<=skill.duration;ms+=skill.interval) game.schedule(ms/1000,pulse);
  return true;
}

// Meteor count and damage hits per meteor are independent Renewal parameters.
function survivorMeteorStormAttack(game, weapon, skill, target, rank, rng = Math.random) {
  if (!target) return false;
  const {x,y} = target;
  const mod = weapon.mod(game);
  const count = Math.floor(survivorRenewalValue(skill.duration,rank)/skill.interval);
  const hits = survivorRenewalValue(skill.hits,rank);
  const area = skill.area, spacing = 32 * survivorAreaScale(game, weapon);
  const half = (skill.unitRange+.5) * 32 * survivorAreaScale(game, weapon);
  const damage = Math.round(Math.max(1,game.stats.matk)*skill.ratio/100*(1+mod.dmg));
  for(let i=1;i<=count;i++){
    const mx=x+(Math.floor(rng()*(2*area+1))-area)*spacing;
    const my=y+(Math.floor(rng()*(2*area+1))-area)*spacing;
    game.schedule(i*skill.interval/1000,()=>{
      if(game.fxRoom?.()){
        const effect=xt("str_meteor"+(1+(i-1)%4),mx,my,survivorAreaScale(game,weapon),0);
        if(effect)game.addFx(effect);
      }
      const seen=new Set();
      for(const enemy of game.enemiesInRadius(mx,my,Math.SQRT2*half)){
        if(seen.has(enemy)||enemy.dead||enemy.removed||Math.abs(enemy.x-mx)>half||Math.abs(enemy.y-my)>half)continue;
        seen.add(enemy);
        survivorDisplaySplitHit(game,hits,()=>game.damageEnemy(enemy,damage*hits,{
          ...mod.hit,...survivorMagicComponents(skill.ratio/100,mod.dmg,hits),src:weapon.id,element:"fire",part:"技能",fromX:mx,fromY:my,
          stun:skill.duration2/1000,stunChance:survivorRenewalValue(skill.stunChance,rank)/100
        }));
        coffeePlayImpact(game,enemy,"str_firehit");
      }
    });
  }
  return true;
}

// Fire Pillar waits on a ground cell, then consumes itself on the first trigger.
function survivorFirePillarAttack(game, weapon, skill, target, rank) {
  if (!target) return false;
  const {x,y}=target;
  const now=game.time;
  game.survivorFirePillars ??= [];
  game.survivorFirePillars=game.survivorFirePillars.filter(p=>!p.spent&&p.end>now);
  const pillar={x,y,end:now+skill.duration/1000,spent:false};
  game.survivorFirePillars.push(pillar);
  if(game.fxRoom?.()&&re.strs?.has("str_firehit"))survivorFieldLoop(game,pillar,"str_firehit",pillar.end-now,()=>!pillar.spent,false,.45*survivorAreaScale(game,weapon));
  const mod=weapon.mod(game);
  const flat=100+50*rank;
  const damage=Math.round((Math.max(1,game.stats.matk)+flat)*survivorRenewalValue(skill.ratio,rank)/100*(1+mod.dmg));
  const hits=survivorRenewalValue(skill.hits,rank);
  const triggerHalf=(skill.unitRange+.5) * 32 * survivorAreaScale(game, weapon);
  const hitHalf=(survivorRenewalValue(skill.area,rank)+.5) * 32 * survivorAreaScale(game, weapon);
  function nearby(half){
    return [...new Set(game.enemiesInRadius(x,y,Math.SQRT2*half))].filter(e=>!e.dead&&!e.removed&&Math.abs(e.x-x)<=half&&Math.abs(e.y-y)<=half);
  }
  function pulse(){
    if(pillar.spent)return;
    if(game.time>=pillar.end){pillar.spent=true;return;}
    if(!nearby(triggerHalf).length){game.schedule(.1,pulse);return;}
    pillar.spent=true;
    if(game.fxRoom?.()) coffeePlayImpact(game,pillar,"fx_firepillar");
    for(const enemy of nearby(hitHalf)){
      survivorDisplaySplitHit(game,hits,()=>game.damageEnemy(enemy,damage,{
        ...mod.hit,...survivorMagicComponents(survivorRenewalValue(skill.ratio,rank)/100,mod.dmg),src:weapon.id,element:"fire",part:"技能",fromX:x,fromY:y,
        survivorSkillMatk:flat,ignoreDefense:skill.ignoreDefense,
      }));
      coffeePlayImpact(game,enemy,"str_firehit");
    }
  }
  game.schedule(.1,pulse);
  return true;
}

// Ground earth spell uses a square footprint rather than a circular approximation.
function survivorEarthAttack(game, weapon, skill, target, rank) {
  if (!target) return false;
  const {x,y}=target;
  const mod=weapon.mod(game);
  const hits=survivorRenewalValue(skill.hits,rank);
  const ratio=skill.ratio/100*survivorElementalBoltFactor(game,weapon.id);
  const damage=Math.round(Math.max(1,game.stats.matk)*ratio*hits*(1+mod.dmg));
  const half=((skill.unitLayout??0)+.5) * 32 * survivorAreaScale(game, weapon);
  const enemies=weapon.id==="earth_spike"?[target]:game.enemiesInRadius(x,y,Math.SQRT2*half);
  for(const enemy of new Set(enemies)){
    if(enemy.dead||enemy.removed||Math.abs(enemy.x-x)>half||Math.abs(enemy.y-y)>half)continue;
    survivorDisplaySplitHit(game,hits,()=>game.damageEnemy(enemy,damage,{
      ...mod.hit,...survivorMagicComponents(ratio,mod.dmg,hits),src:weapon.id,element:"earth",part:weapon.survivorElementalProc?"精靈自詠":"技能",fromX:x,fromY:y
    }));
    coffeePlayImpact(game,enemy,"fx_grounddrift");
  }
  return true;
}

// Frost Nova uses the player's own position and original level, not the run upgrade rank.
function survivorFrostNovaAttack(game, weapon, skill, rank) {
  const {x,y}=game.player;
  const half=(skill.area+.5) * 32 * survivorAreaScale(game, weapon);
  const mod=weapon.mod(game);
  const damage=Math.round(Math.max(1,game.stats.matk)*survivorRenewalValue(skill.ratio,rank)/100*(1+mod.dmg));
  const freezeChance=(rank*5+33)/100;
  if(game.fxRoom?.()){
    const effect=survivorNativeFrostFx(game,x,y);
    if(effect)game.addFx(effect);
  }
  for(const enemy of new Set(game.enemiesInRadius(x,y,Math.SQRT2*half))){
    if(enemy.dead||enemy.removed||Math.abs(enemy.x-x)>half||Math.abs(enemy.y-y)>half)continue;
    game.damageEnemy(enemy,damage,{...mod.hit,...survivorMagicComponents(survivorRenewalValue(skill.ratio,rank)/100,mod.dmg),src:weapon.id,element:"water",part:"技能",fromX:x,fromY:y,
      freeze:survivorRenewalValue(skill.duration2,rank)/1000,freezeChance});
    coffeePlayImpact(game,enemy,"str_freeze");
  }
  return true;
}

// Sight is a timed, non-damaging state; Sightrasher consumes it once.
function survivorSightActive(game) {
  return (game.survivorSightUntil ?? 0) > game.time;
}
// Reuse the original animated sprite, following the player until the state ends.
function survivorSightAura(game,id,field,end){
  game.addBuff?.("ro_"+id,1,end-game.time,id);
  if(!game.fxRoom?.()||!re.sheets?.has("fx_sight"))return;
  const sprite=new cs(re.sheet("fx_sight"),"a0");
  sprite.loop=true;
  const view=new be();view.addChild(sprite);
  const anchor={x:game.player.x,y:game.player.y};
  const offset=id==="sight"?0:Math.PI;
  game.addFx({view,anchor,upright:true,lift:35,update(ms){
    if(game[field]!==end||game.time>=end||game.player.dead)return true;
    const angle=game.time*4.8+offset;
    anchor.x=game.player.x+Math.cos(angle)*70;
    anchor.y=game.player.y+Math.sin(angle)*70;
    sprite.update(ms);
    return false;
  }});
}
function survivorSightCast(game, skill, revealWeapon = null) {
  const id = revealWeapon?.id ?? "sight";
  const field = revealWeapon ? "survivorRuwachUntil" : "survivorSightUntil";
  if (game[field] > game.time) return false;
  const end = game.time + skill.duration / 1000;
  game[field] = end;
  survivorSightAura(game, id, field, end);
  if (game.fxRoom?.()) H.play(revealWeapon ? "ef_ruwach" : "ef_sight", .35, 2);
  // Only explicit concealment may be revealed; hiddenUntil can also protect boss phases.
  const reveal = () => {
    if (game[field] !== end || game.time >= end || game.player.dead) return;
    const {x,y} = game.player, half = (skill.area + .5) * 32 * survivorAreaScale(game, skill);
    for (const enemy of game.enemies ?? []) {
      if (enemy.dead || enemy.removed || Math.abs(enemy.x-x) > half || Math.abs(enemy.y-y) > half ||
          !(enemy.survivorConcealedUntil > game.time)) continue;
      const concealmentEnd = enemy.survivorConcealedUntil;
      enemy.survivorConcealedUntil = 0;
      if (enemy.survivorConcealOwnsHidden === true) {
        if (enemy.hiddenUntil === concealmentEnd) enemy.hiddenUntil = 0;
        enemy.survivorConcealOwnsHidden = false;
      }
      if (revealWeapon && !(enemy.hiddenUntil > game.time)) {
        const mod = revealWeapon.mod(game);
        game.damageEnemy(enemy, Math.round(game.stats.matk * skill.ratio / 100 * (1 + mod.dmg)), {
          ...mod.hit,...survivorMagicComponents(skill.ratio/100,mod.dmg), src: id, part: "技能", element: "holy", fromX: x, fromY: y,
        });
        coffeePlayImpact(game, enemy, "str_holyhit");
      }
    }
    game.schedule?.(.25, reveal);
  };
  reveal();
  return true;
}

function survivorTenRank(rank) {
  return Math.min(10, Math.max(0, Math.floor(Number(rank) || 0)));
}

function survivorWeaponMasteryBonus(ext) {
  const context = ext?.renewalLoadout;
  // twRO Cart Boost is mastery ATK, independent of weapon and card multipliers.
  // https://forum.gamer.com.tw/G2.php?bsn=4212&sn=16105
  const cart = 10 * (ext?.upper?.geneticCart ?? 0);
  if (context?.dualWield) return 0;
  switch (context?.weaponType) {
    case "1hSword":
    case "Dagger": return cart + (ext.renewalDerived?.geneticSwordAtk ?? 0);
    case "Fist":
    case "Knuckle": return cart + 3 * survivorTenRank(ext.renewalIronHand);
    case "Book": return cart + 3 * survivorTenRank(ext.renewalAdvancedBook);
    case "Musical": return cart + 3 * survivorTenRank(ext.renewalMusicLesson);
    case "Whip": return cart + 3 * survivorTenRank(ext.renewalDanceLesson);
    default: return cart;
  }
}

const survivorWeaponEndowElements = Object.freeze({"ro_sa_flamelauncher":"fire","ro_sa_frostweapon":"water","ro_sa_lightningloader":"wind","ro_sa_seismicweapon":"earth","ro_pr_aspersio":"holy","enchant_poison":"poison"});

function survivorEndowActive(game, id) {
  return (game.survivorRenewalBuffs?.get(id)?.until ?? 0) > game.time;
}

function survivorApplyWeaponEndow(game, weapon, rank) {
  const id = weapon.id;
  if (!game.loadout?.weapon || survivorEndowActive(game, id)) return false;
  if (!Object.hasOwn(survivorWeaponEndowElements, id)) return false;
  for (const replaced of Object.keys(survivorWeaponEndowElements)) {
    if (replaced === id) continue;
    game.survivorRenewalBuffs?.delete(replaced);
    game.buffs?.delete("ro_" + replaced);
  }
  game.survivorWeaponEndow = id;
  game.survivorSyncEndow?.();
  survivorSetRenewalBuff(game, id, Infinity, stats => {
    stats.ext.renewalWeaponEndowElement = survivorWeaponEndowElements[id];
    if (id === "ro_pr_aspersio") stats.ext.renewalAspersio = true;
    if (id === "enchant_poison") stats.ext.renewalEnchantPoison = rank;
  });
  return true;
}

const survivorFieldElements = Object.freeze({volcano:"fire",deluge:"water",ro_sa_violentgale:"wind",ro_sa_landprotector:null});
function survivorFieldRank(rank){return Math.min(5,Math.max(1,Math.floor(rank)||1));}
function survivorElementMagicBonus(stats, element, fixed=false){
  const field=stats.ext?.renewalField;
  if(fixed)return 0;
  const key=String(element??"").toLowerCase(),holy=stats.ext?.upper?.holy;
  if(holy&&key==="holy")return 5+2*holy;
  return field&&key===survivorFieldElements[field.id]?[10,14,17,19,20][field.rank-1]:0;
}
function survivorFieldAreaMultiplier(stats, area){
  const field=stats.ext?.renewalField;
  return area&&field?.id==="ro_sa_landprotector" ? 1-.05*field.rank : 1;
}
function survivorApplyField(game, weapon, rank){
  const id=weapon.id;
  if(!Object.hasOwn(survivorFieldElements,id)||survivorEndowActive(game,id))return false;
  rank=survivorFieldRank(rank);
  for(const key of Object.keys(survivorFieldElements)){
    game.survivorRenewalBuffs?.delete(key);
    game.buffs?.delete("ro_"+key);
  }
  game.survivorActiveField=id;
  survivorSetRenewalBuff(game,id,Infinity,stats=>{
    stats.ext.renewalField={id,rank};
    if(id==="volcano"){stats.ext.volcanoAtk=5+5*rank;stats.atk+=stats.ext.volcanoAtk;stats.matk+=stats.ext.volcanoAtk;}
    if(id==="deluge")survivorModifyHp(stats,hp=>hp*(1+[.05,.09,.12,.14,.15][rank-1]));
  });
  if(Number.isFinite(game.hp))game.hp=Math.min(game.hp,game.stats.maxHp);
  return true;
}
function survivorSelectField(game,id){
  if(!Object.hasOwn(survivorFieldElements,id))return false;
  const weapon=game.weapons.find(w=>w.id===id);
  return !!weapon&&survivorApplyField(game,weapon,survivorBaseSkillRank(game,weapon));
}
function survivorRestoreField(game,id){survivorSelectField(game,id);}

const survivorHindsightRequirements=Object.freeze({firebolt:0,coldbolt:0,lightning:0,soul_strike:3,ro_mg_fireball:3,earth_spike:6,frost_diver:6,thunderstorm:9,heavens_drive:9});
const survivorEnemyElementIds=Object.freeze({"ro_sa_elementfire":"Fire","ro_sa_elementground":"Earth","ro_sa_elementwater":"Water","ro_sa_elementwind":"Wind"});
function survivorSageOrdinaryTarget(game,enemy){
  return !!enemy&&!enemy.dead&&!enemy.removed&&!enemy.def?.boss&&!enemy.def?.t3&&!(enemy.hiddenUntil>game.time);
}
function survivorDispellTarget(game,enemy){
  return survivorSageOrdinaryTarget(game,enemy)&&enemy.guardUntil>game.time&&enemy.guard>0;
}
function survivorDispell(game,enemy,rank,random=Math.random){
  if(!survivorDispellTarget(game,enemy))return false;
  if(random()<(50+10*Math.min(5,Math.max(1,rank)))/100){
    enemy.guardUntil=0;enemy.guard=0;enemy.onGuardHit=null;
  }
  return true;
}
function survivorStoneCurseTarget(game, enemy, wide=false) {
  if (!survivorSageOrdinaryTarget(game, enemy) || survivorEnemyStatusImmune(enemy) || enemy.survivorStone || enemy.freezeUntil > game.time) return false;
  const original = survivorOriginalMonster(enemy);
  return !enemy.def.undead && original?.Race !== "Undead" &&
    survivorEnemyElementOverride(game, enemy, original)?.Element !== "Undead" &&
    (wide || Math.hypot(enemy.x - game.player.x, enemy.y - game.player.y) <= 64) &&
    (!game.walk?.lineClear || game.walk.lineClear(game.player.x, game.player.y, enemy.x, enemy.y));
}

function survivorStoneActive(game, enemy) {
  return enemy.survivorStone?.until > game.time;
}

function survivorClearStone(game, enemy) {
  if (!enemy.survivorStone?.until) return;
  if (enemy.petrified && enemy.freezeUntil === enemy.survivorStone.until) {
    enemy.freezeUntil = game.time;
    enemy.petrified = false;
  }
  enemy.survivorStone = null;
}

function survivorStoneCurse(game, enemy, skill, rank, random, chance=(20+4*rank)/100) {
  if (!survivorStoneCurseTarget(game, enemy, skill.key==="NPC_WIDESTONE")) return false;
  const baseDelay = skill.duration / 1000;
  const outcome=survivorMonsterStatus(game,enemy,"stone",chance,baseDelay);
  if(random()>=outcome.chance)return true;
  const stone = enemy.survivorStone = {until: 0};
  const delay = outcome.duration;
  const length = skill.duration2 / 1000 - baseDelay;
  game.schedule(delay, () => {
    if (enemy.survivorStone !== stone) return;
    if (!survivorSageOrdinaryTarget(game, enemy) || survivorEnemyStatusImmune(enemy) || enemy.freezeUntil > game.time) {
      enemy.survivorStone = null;
      return;
    }
    stone.until = game.time + length;
    enemy.freezeUntil = stone.until;
    enemy.petrified = true;
    coffeePlayImpact(game, enemy, "str_stonecurse");
    for (let second = 5; second < length; second += 5) {
      game.schedule(second, () => {
        if (enemy.survivorStone !== stone || enemy.dead || enemy.removed || !survivorStoneActive(game, enemy)) return;
        const tick = survivorRaidDamage(enemy,Math.floor(enemy.maxHp * .01),game);
        if (!(game.runes?.styleOn&&independentStyle(game))&&tick > 0 && enemy.hp > enemy.maxHp / 4) {
          game.logDamage?.("stone_curse", "石化", tick, enemy.hp);
          enemy.hp -= tick;
          if (game.fxRoom?.()) game.addNumber?.(tick, enemy.x, enemy.y, 40, 14264063, 1.2);
        }
      });
    }
    game.schedule(length, () => {
      if (enemy.survivorStone === stone) survivorClearStone(game, enemy);
    });
  });
  return true;
}

function survivorEnergyCoatMultiplier(game, fixed, weaponAttack, attackKind) {
  return !fixed && game.survivorEnergyCoatUntil > game.time &&
    (weaponAttack || attackKind === "singleMagic") ? .82 : 1;
}

function survivorEndureHit(game, source) {
  const buff = game.survivorEndure;
  if (!source || !(buff?.until > game.time)) return;
  if (--buff.remaining > 0) return;
  game.survivorEndure = null;
  game.buffs?.delete("ro_endure");
}

function survivorMagicRodReady(game, seconds) {
  if (game.survivorMagicRodUntil > game.time) return false;
  return [...(game.survivorIncomingSingleMagic ?? [])].some(cast =>
    !cast.cancelled && survivorSageOrdinaryTarget(game, cast.enemy) &&
    cast.at >= game.time && cast.at < game.time + seconds);
}

function survivorMagicRodBlocks(game, attackKind) {
  if(game.platinumUntil>game.time&&game.stats?.ext?.renewalLoadout?.capsuleProcs?.platinum&&["magic","singleMagic"].includes(attackKind))return true;
  return attackKind === "singleMagic" && game.survivorMagicRodUntil > game.time;
}

// Pinned Renewal mob_skill_db: Elder Willow, Fire Bolt Lv3, 5%,
// 1500 ms cast and 5000 ms delay. Roll once per second of eligible AI time.
function survivorTryElderWillowBolt(game, enemy, distance, random) {
  if (enemy.def.id !== "elder_willow" || !survivorSageOrdinaryTarget(game, enemy) || survivorEnemySilenced(game,enemy) ||
      enemy.survivorNextBolt > game.time || distance > 288 ||
      (game.walk && !game.walk.lineClear(enemy.x, enemy.y, game.player.x, game.player.y))) return false;
  enemy.survivorNextBolt = game.time + 1;
  if (random() >= .05) return false;
  const cast = {enemy, at: game.time + 1.5, cancelled: false};
  const incoming = game.survivorIncomingSingleMagic ??= new Set();
  const pending = enemy.survivorPendingCasts ??= new Set();
  incoming.add(cast);
  pending.add(cast);
  enemy.survivorNextBolt = game.time + 5;
  enemy.attackCd = 1.5;
  enemy.setState("attack");
  game.schedule(1.5, () => {
    incoming.delete(cast);
    pending.delete(cast);
    if (cast.cancelled || !survivorSageOrdinaryTarget(game, enemy) || game.player.dead) return;
    coffeePlayImpact(game, game.player, "str_firehit");
    const original=survivorOriginalMonster(enemy);
    if(!original)return;
    const stats=survivorEffectiveMonsterStats(game,enemy,original);
    const matk=renewalMonsterAttackRoll(stats,"magic",random());
    if(matk===null)return;
    const damage=Math.max(1,Math.round(matk*(game.mobDmg??1)*(enemy.survivorGrowth??1)));
    for(let i=0;i<3&&!game.player.dead;i++)
      game.hurtPlayer(damage, enemy, false, "fire", false, false, false, "singleMagic");
  });
  return true;
}

function survivorEnemySilenced(game,enemy){
  return !enemy.def?.boss&&!enemy.def?.t3&&enemy.survivorSilenceUntil>game.time;
}
function survivorLexDivinaTarget(game,enemy){
  if(!survivorSageOrdinaryTarget(game,enemy)||enemy.survivorSilencePending||survivorEnemySilenced(game,enemy))return false;
  const original=survivorOriginalMonster(enemy);
  if(original?.Modes?.StatusImmune||original?.Modes?.Mvp)return false;
  if(game.script?.survivorSourcePlan)return !!survivorMobRules[original?.Id]?.length;
  return ["elder_willow","smokie"].includes(enemy.def?.id);
}
function survivorLexDivina(game,enemy,rank){
  if(!survivorLexDivinaTarget(game,enemy))return false;
  const token={};enemy.survivorSilencePending=token;
  game.schedule(1,()=>{
    if(enemy.survivorSilencePending!==token)return;
    delete enemy.survivorSilencePending;
    if(!survivorSageOrdinaryTarget(game,enemy)||game.player.dead)return;
    const outcome=survivorMonsterStatus(game,enemy,"silence",1,survivorRenewalValue(survivorRenewal.ro_pr_lexdivina.duration2,rank)/1000);
    if((game.auditStatusRoll?.()??Math.random())<outcome.chance)enemy.survivorSilenceUntil=game.time+outcome.duration;
  });
  return true;
}
function survivorSpellbreakerTarget(game,enemy){
  return survivorSageOrdinaryTarget(game,enemy)&&[...(enemy.survivorPendingCasts??[])].some(c=>!c.cancelled);
}
function survivorSpellbreaker(game,enemy,rank){
  if(!survivorSpellbreakerTarget(game,enemy))return false;
  for(const cast of enemy.survivorPendingCasts)cast.cancelled=true;
  if(rank>=5&&Number.isFinite(enemy.maxHp)){
    const hp=survivorRaidDamage(enemy,Math.floor(enemy.maxHp*.02),game);
    if(!(game.runes?.styleOn&&independentStyle(game))&&hp>0&&enemy.hp>hp){enemy.hp-=hp;game.healPlayer?.(Math.floor(hp/2));}
  }
  return true;
}
function survivorEnemyElementTarget(game,enemy){
  return !!enemy&&!enemy.dead&&!enemy.removed&&!survivorEnemyStatusImmune(enemy)&&!(enemy.hiddenUntil>game.time)&&!(enemy.survivorElementChange?.until>game.time);
}
function survivorApplyEnemyElement(game,enemy,id){
  if(!Object.hasOwn(survivorEnemyElementIds,id)||!survivorEnemyElementTarget(game,enemy))return false;
  enemy.survivorElementChange={element:survivorEnemyElementIds[id],until:game.time+survivorRenewal[id].duration/1000};
  return true;
}
function survivorOutgoingRate(game,attack,target,enemy){
  const rate=renewalAttributeRate(survivorAttributeTable,attack,target.Element,target.ElementLevel);
  if(rate==null)return null;
  const weakness=enemy?.upperEffects?.GC_VENOMIMPRESS;
  const auto=game.towerRun?.autoElement||(game.survivorCustomPerks&&gauntletActive(game)?.autoElement);
  const base=auto?towerMaxRate(target.Element,target.ElementLevel):rate;
  return attack==="Poison"&&weakness?.until>game.time?base+10*weakness.r:base;
}
function survivorEnemyElementOverride(game,enemy,original){
  if (enemy && survivorStoneActive(game, enemy)) return {Element: "Earth", ElementLevel: 1};
  const change=enemy?.survivorElementChange;
  if(enemy?.mobElement?.until>game.time&&!(change?.until>game.time))return {Element:enemy.mobElement.element,ElementLevel:enemy.mobElement.level};
  return change?.until>game.time&&!survivorEnemyStatusImmune(enemy)?{Element:change.element,ElementLevel:1}:original;
}
function survivorAbracadabraOptions(game, rank) {
  return Object.keys(survivorHindsightRequirements).flatMap(id => {
    const skill = survivorRenewal[id];
    if (skill?.kind !== "attack" || skill.magic !== true) return [];
    const spell = survivorRenewalWeapon(id, skill);
    spell.survivorCastRank = Math.min(rank, skill.rank);
    spell.mod = () => ({dmg: 0, hit: {}});
    const aim = spell.aim(game);
    return aim ? [{spell, aim}] : [];
  });
}

function survivorHindsightOptions(game,rank){
  const learned=game.loadout?.survivorAttackRanks??{};
  return Object.keys(survivorHindsightRequirements).filter(id=>rank>survivorHindsightRequirements[id]&&Number(learned[id])>0&&survivorAttackCard(id));
}
function survivorHindsightRoll(rank,learned,random=Math.random,linked=false,bolt=false){
  rank=Math.min(10,Math.max(0,Math.floor(rank)||0));
  const max=Math.min(linked&&bolt?10:Math.floor(rank/2),Math.floor(learned)||0);
  if(max<1||random()>=rank*.02)return 0;
  if(linked)return max;
  const roll=random();
  return max===1?1:Math.max(1,roll>=.5?Math.floor(max/2):roll>=.15?max-1:max);
}
function survivorHindsightProc(game,enemy,hit,damage,random=Math.random){
  const rank=game.stats.ext?.renewalHindsight??0;
  if(!rank||damage<=0||enemy.dead||enemy.removed||enemy.hp<=0||game.player.dead||hit.src!==game.basicAttack||hit.survivorEquipmentProc||hit.final||hit.part||hit.survivorFireExtra||hit.survivorCritical===undefined)return false;
  const options=survivorHindsightOptions(game,rank);
  const id=options.includes(game.survivorHindsightChoice)?game.survivorHindsightChoice:options[0];
  if(!id)return false;
  const level=survivorHindsightRoll(rank,game.loadout.survivorAttackRanks[id],random,survivorSpiritActive(game,"ro_sl_sage"),["firebolt","coldbolt","lightning"].includes(id));
  if(!level)return false;
  const weapon={id,survivorEquipmentProcRank:level,survivorHindsightProc:true,element:"neutral",mod:()=>({dmg:0,hit:{}})};
  game.schedule(.01,()=>{if(!game.player.dead&&!enemy.dead&&!enemy.removed&&enemy.hp>0&&game.state!=="over")survivorRenewalAttack(game,weapon,survivorRenewal[id],{e:enemy});});
  return true;
}
function survivorApplyArmorEndow(game) {
  if (survivorEndowActive(game, "benedictio")) return false;
  survivorSetRenewalBuff(game, "benedictio", Infinity, stats => {
    stats.ext.renewalArmorEndowElement = "Holy";
  });
  game.survivorArmorEndow = "benedictio";
  return true;
}
function survivorRestoreArmorEndow(game, id) {
  if (id === "benedictio" && game.weapons.some(weapon => weapon.id === id))
    survivorApplyArmorEndow(game);
}

const survivorSelectableEndows=["ro_pr_aspersio","enchant_poison"];
function survivorRestoreWeaponEndow(game, id) {
  // Legacy runs only persisted the configured weapons, without a support rank map.
  if(id==="off"||(game.loadout?.survivorSupportRanks&&survivorSelectableEndows.includes(id))){
    survivorSelectAttackElement(game,"endow",id);
    return;
  }
  if (!Object.hasOwn(survivorWeaponEndowElements, id)) return;
  const weapon = game.weapons.find(weapon => weapon.id === id);
  if (weapon) survivorApplyWeaponEndow(game, weapon, survivorBaseSkillRank(game, weapon));
}

const survivorArrowElements=Object.freeze(["neutral","fire","water","wind","earth","holy","dark","ghost","poison"]);
const survivorConverterElements=Object.freeze(["fire","water","wind","earth"]);
const survivorSpellFistBolts=Object.freeze(["firebolt","coldbolt","lightning"]);
function survivorSpellFistRank(game,id){
  // Inherited ranks include learned bolts even when their automatic casts are off.
  // A carried bolt may have a higher rank from equipment or the tower rules.
  return Math.max(game.stats?.ext?.renewalLoadout?.upperRanks?.[id]??0,game.loadout?.survivorAttackRanks?.[id]??0);
}
function survivorElementalBoltFactor(game,id){
  const spirit=game.stats?.ext?.upper?.elemental;
  if(!spirit?.high||spirit.guard)return 1;
  return ({fire:"firebolt",water:"coldbolt",wind:"lightning",earth:"earth_spike"})[spirit.element]===id?(id==="earth_spike"?9:5):1;
}
// db/re/elemental_db.yml, status.cpp 1c330583. One selection carries size
// and owner mode together. Legacy plain keys denote the first summon rank.
function survivorElementalOptions(ranks={}){
  const skills={fire:"agni",water:"aqua",wind:"ventus",earth:"tera",high_fire:"ardor",high_water:"diluvio",high_wind:"procella",high_earth:"terremotus",high_poison:"serpens"};
  const choices=[];
  for(const [key,name] of Object.entries(skills)){
    const high=key.startsWith("high_"),rank=ranks[(high?"ro_em_summon_elemental_":"ro_so_summon_")+name];
    if(!Number.isInteger(rank)||rank<1)continue;
    for(let n=1;n<=Math.min(rank,high?1:3);n++){
      const id=n===1?key:key+n;
      choices.push(id);
      // Owner buffs only. No independent fire retaliation, companion HP or timed ground fields.
      if(ranks.ro_so_el_control>=2&&(high||n===2||n===1&&key!=="fire"))choices.push(id+"_guard");
    }
  }
  return choices.length?["none",...choices]:[];
}
function survivorElementalChoice(key){
  const guard=key.endsWith("_guard"),base=key.replace(/_guard$/,""),high=base.startsWith("high_");
  const size=high?0:Number(base.slice(-1))||1;
  const element=high?base.slice(5):base.replace(/[23]$/,"");
  return {element,high,size,guard};
}
function survivorSpiritLabel(key){
  const {element,high,size,guard}=survivorElementalChoice(key);
  const name=high?{fire:"阿爾多雷",water:"迪盧比奧",wind:"普羅賽拉",earth:"泰雷莫圖斯",poison:"塞爾彭斯"}[element]:
    ["","小型","中型","大型"][size]+{fire:"火",water:"水",wind:"風",earth:"地"}[element]+"精靈";
  if(!guard)return name+"（被動）";
  const effect=size===1?{water:"每 10 秒回復 1000 HP",wind:"移動延遲 −50%、FLEE +50%",earth:"DEF +33%、HP +2000"}[element]:
    "同屬抗性 +100%、"+{fire:"水",water:"風",wind:"地",earth:"火",poison:"聖"}[element]+"抗性 −"+(high?30:100)+"%";
  return name+"（防禦・"+effect+"）";
}
function survivorLittleSpiritDamage(stats,id){
  const spirit=stats.ext.upper.elemental;
  if(spirit.guard||spirit.size!==1)return 0;
  const spells={fire:["firebolt","fire_wall"],water:["coldbolt","frost_diver"],wind:["lightning","thunderstorm"],earth:["earth_spike","heavens_drive"]};
  return spells[spirit.element]?.includes(id)?6+Math.floor(stats.int/4)+Math.floor(Math.max(0,stats.dex-10)/30):0;
}
function survivorElementOptions(game,kind){
  if(kind==="endow"){
    if(!game.loadout?.weapon)return [];
    const equipped=survivorSelectableEndows.filter(id=>{
      const learned=game.loadout.survivorSupportRanks?game.loadout.survivorSupportRanks[id]>0:
        game.loadout.starts?.some(row=>row.skill===id&&row.level>0);
      return learned&&game.weapons?.some(w=>w.id===id);
    });
    return equipped.length?["off",...equipped]:[];
  }
  const ranks=game.stats?.ext?.renewalLoadout?.upperRanks??{};
  if(kind==="shape")return ["off","fire","earth","wind","water"].slice(0,ranks.ro_nc_shapeshift?1+ranks.ro_nc_shapeshift:0);
  if(kind==="crest"||kind==="enemyCrest"){
    const list=["fire","water","wind","earth"].flatMap(el=>{
      const id="ro_so_"+el+"_insignia";
      const n=kind==="crest"?ranks[id]:game.loadout?.survivorSupportRanks?.[id];
      return Array.from({length:n??0},(_,i)=>el+(i+1));
    });
    return list.length?["off",...list]:[];
  }
  if(kind==="mado")return ranks.ro_nc_madolicence>0?["off","on"]:[];
  if(kind==="fist")return game.stats?.ext?.upper?.spellFist?survivorSpellFistBolts.filter(id=>survivorSpellFistRank(game,id)>0):[];
  if(kind==="fragment")return ["water","wind","earth","fire","dark","holy","clear"].slice(0,game.stats?.ext?.upper?.fragment??0);
  if(kind==="integration")return ["fire","water","wind","earth","poison"].slice(0,game.stats?.ext?.upper?.integration??0);
  if(kind==="spirit")return survivorElementalOptions(ranks);
  if(kind==="wind")return Array.from({length:game.survivorMildWindRank??0},(_,i)=>survivorMildWindElement(i+1));
  const type=game.stats?.ext?.renewalLoadout?.weaponType;
  const wtype=game.loadout?.weapon?.wtype;
  if(kind==="arrow")return ["Bow","Musical","Whip"].includes(type)||["활","악기","채찍"].includes(wtype)?survivorArrowElements:[];
  if(kind==="converter")return game.towerRun?.world||game.loadout?.weapon?["",...survivorConverterElements,...(game.towerRun?.world?["holy","dark"]:[])]:[];
  return [];
}
function survivorSelectAttackElement(game,kind,element){
  if(!survivorElementOptions(game,kind).includes(element))return false;
  if(kind==="endow"){
    if(element==="off"){
      for(const id of survivorSelectableEndows){
        game.survivorRenewalBuffs?.delete(id);
        game.buffs?.delete("ro_"+id);
      }
      game.survivorWeaponEndow="off";
      game.recomputeStats();
      game.survivorSyncEndow?.();
      return true;
    }
    const weapon=game.weapons.find(w=>w.id===element);
    return survivorEndowActive(game,element)||survivorApplyWeaponEndow(game,weapon,survivorBaseSkillRank(game,weapon));
  }
  if(kind==="shape"){game.survivorShape=element;game.recomputeStats?.()}
  if(kind==="crest"){game.survivorCrest=element;game.recomputeStats?.();fourStartCrest(game)}
  if(kind==="enemyCrest")game.survivorEnemyCrest=element;
  if(kind==="mado"){game.survivorMado=element;game.recomputeStats?.()}
  if(kind==="fist")game.survivorFist=element;
  if(kind==="fragment")game.survivorFragment=element;
  if((kind==="fragment"||kind==="fist")&&game.fxRoom?.()){
    const skill=survivorRenewal[kind==="fragment"?"ro_nw_grenade_fragment":"ro_so_spellfist"];
    const fx=skill&&survivorUpperArt(skill,game);
    if(fx&&re.strs.get(fx)?.data.ready)coffeePlayImpact(game,game.player,fx);
  }
  if(kind==="integration")game.survivorIntegration=element;
  if(kind==="spirit"){
    if(game.survivorElementalSpirit!==element)game.survivorWaterScreenAt=element==="water_guard"?game.time+10:null;
    game.survivorElementalSpirit=element;game.recomputeStats?.();
  }
  if(kind==="wind")game.survivorMildWind=element;
  if(kind==="arrow")game.survivorArrowElement=element;
  if(kind==="converter")game.survivorConverterElement=element||null;
  return true;
}
function survivorRestoreAttackElements(game,saved){
  for(const [kind,element] of [["spirit",saved?.spirit],["integration",saved?.integration],["fist",saved?.fist],["shape",saved?.shape],["crest",saved?.crest],["enemyCrest",saved?.enemyCrest],["fragment",saved?.fragment],["mado",saved?.mado],["wind",saved?.wind],["arrow",saved?.arrow],["converter",saved?.converter]])if(typeof element==="string")survivorSelectAttackElement(game,kind,element);
}
function survivorBasicElementOverride(game,hit){
  if(!hit.src||hit.src!==game.basicAttack||hit.final||hit.survivorFireExtra||hit.part)return hit;
  const isWeapon=hit.src===game.weaponBasic;
  if(isWeapon&&game.stats?.ext?.upper?.spellFist&&!hit.survivorSecondary){
    const options=survivorElementOptions(game,"fist");
    const id=options.includes(game.survivorFist)?game.survivorFist:options[0];
    if(id){
      // The elemental boost changes only the bolt's base 100%, before Spell Fist.
      const ratio=survivorSpellFistRank(game,id)+(game.stats.ext.upper.spellFist-1)*.5+survivorElementalBoltFactor(game,id)-1;
      const bolt=game.weapons?.find(w=>w.id===id);
      const damage=bolt&&game.sharedUpgrades?.(bolt)?.up?.dmg;
      const bonus=damage>0?survivorUpgradeRate("dmg",damage):0;
      return {...hit,...survivorMagicComponents(ratio,bonus),src:id,element:({firebolt:"fire",coldbolt:"water",lightning:"wind"})[id],survivorFistRatio:ratio};
    }
  }
  const switched=game.survivorMildWind||(isWeapon&&(game.stats?.ext?.crestWeapon||(typeof upperCharm==="function"&&upperCharm(game.stats?.ext?.upper))||game.survivorConverterElement||(survivorElementOptions(game,"arrow").length&&game.survivorArrowElement)));
  if(!switched)return hit;
  return {...hit,element:isWeapon?survivorEndowedWeaponElement(game,hit.element):game.survivorMildWind,survivorSwitchedElement:true};
}
function survivorMildWindElement(rank){
  return ["earth","wind","water","fire","ghost","dark","holy"][Math.max(0,Math.min(6,Math.floor(rank)-1))];
}
function survivorEndowedWeaponElement(game, fallback) {
  const ext = game.stats.ext;
  return (typeof upperCharm==='function'?upperCharm(ext?.upper):null) ?? ext?.crestWeapon ?? game.survivorMildWind ?? game.survivorConverterElement ?? ext?.renewalWeaponEndowElement ?? (ext?.renewalAspersio ? "holy" : ext?.renewalEnchantPoison ? "poison" : (survivorElementOptions(game,"arrow").length?game.survivorArrowElement:null) ?? fallback);
}

function survivorKyrieActive(game) {
  const shield = game.survivorKyrie;
  return !!shield && shield.until > game.time && shield.hp > 0 && shield.hits > 0;
}

function survivorKyrieAbsorb(game, damage, eligible, weapon) {
  if (!eligible || !(damage > 0) || !survivorKyrieActive(game)) return 0;
  const shield = game.survivorKyrie;
  const absorbed = weapon ? Math.min(shield.hp, damage) : 0;
  shield.hp -= damage;
  if (--shield.hits <= 0 || shield.hp <= 0) {
    game.survivorKyrie = null;
    game.buffs?.delete("ro_ro_pr_kyrie");
  }
  return absorbed;
}

function survivorBookAspdRate(context, rank) {
  return context?.weaponType === "Book" && !context.dualWield ? survivorTenRank(rank) / 2 : 0;
}

function survivorDragonAffinity(rates, monster, rank, {incoming = false, attackElement = null, kind, weaponAtk} = {}) {
  const level = Math.min(5, survivorTenRank(rank));
  if (level > 0 && monster?.Race === "Dragon" && (incoming || kind === "weapon" || kind === "magic")) {
    const field = incoming ? "resistRace" : kind==="magic"?"magicDamageRace":"damageRace";
    const race = rates?.[field];
    const amount = level * (!incoming && kind === "magic" ? 2 : 4);
    rates = {...rates, [field]: {...race, dragon: (race?.dragon ?? 0) + amount}};
  }
  return renewalAffinityMultiplier(rates, monster, {incoming, attackElement, kind, weaponAtk});
}

function survivorBeastBaneBonus(monster, rank, game) {
  if (!["Brute", "Insect","Player_Doram"].includes(monster?.Race)) return 0;
  const level=Math.min(10, Math.max(0, Math.floor(Number(rank) || 0)));
  return 4*level+(level&&game&&survivorSpiritActive(game,"ro_sl_hunter")?Math.max(0,game.stats.str??0):0);
}
function survivorSpiritDamageMultiplier(game,id){
  return id==="shield_boomerang"&&survivorSpiritActive(game,"ro_sl_crusader")?2:
    id==="sonic_blow"&&survivorSpiritActive(game,"ro_sl_assasin")?2:
    id==="holy_light"&&survivorSpiritActive(game,"ro_sl_priest")?5:game.stats?.ext?.upper?.elemental?survivorElementalBoltFactor(game,id):1;
}
function survivorSpiritDelayMultiplier(game,id){
  return (id==="shield_boomerang"&&survivorSpiritActive(game,"ro_sl_crusader")||
    id==="sonic_blow"&&survivorSpiritActive(game,"ro_sl_assasin"))?.5:1;
}

function survivorAcolyteMonsterBonus(monster, rank, level, defense = false) {
  if (!monster || !(rank > 0) || !(level > 0) ||
      (monster.Race !== "Demon" && monster.Race !== "Undead" && monster.Element !== "Undead")) return 0;
  return defense ? Math.round((level / 25 + 3) * rank) : Math.trunc((level / 20 + 3) * rank);
}

function survivorFaithResistance(stats, element) {
  return String(element ?? "").toLowerCase() === "holy" ? 1 - .05 * (stats.ext?.renewalFaith ?? 0) : 1;
}

function survivorSightRasherAttack(game, weapon, skill, rank) {
  const {x,y}=game.player;
  const half=(skill.area+.5) * 32 * survivorAreaScale(game, weapon);
  const enemies=[...new Set(game.enemiesInRadius(x,y,Math.SQRT2*half))].filter(e=>!e.dead&&!e.removed&&!(e.hiddenUntil>game.time)&&Math.abs(e.x-x)<=half&&Math.abs(e.y-y)<=half);
  if(!enemies.length)return false;
  game.survivorSightUntil=0;
  game.clearBuff?.("ro_sight");
  const mod=weapon.mod(game);
  const damage=Math.round(Math.max(1,game.stats.matk)*survivorRenewalValue(skill.ratio,rank)/100*(1+mod.dmg));
  for(const enemy of enemies){
    game.damageEnemy(enemy,damage,{...mod.hit,...survivorMagicComponents(survivorRenewalValue(skill.ratio,rank)/100,mod.dmg),src:weapon.id,element:"fire",part:"技能",fromX:x,fromY:y,knock:skill.knock*32});
    coffeePlayImpact(game,enemy,"str_firehit");
  }
  return true;
}

// Sight Blaster is a one-shot reactive aura, not a repeating damage field.
// Staged until support loadout and original aura visuals are integrated.
function survivorSightBlasterCast(game, weapon, skill, rank) {
  if (game.survivorSightBlasterUntil > game.time) return false;
  const end = game.time + skill.duration / 1000;
  game.survivorSightBlasterUntil = end;
  const half = (skill.area + .5) * 32 * survivorAreaScale(game, skill);
  function pulse() {
    if (game.survivorSightBlasterUntil !== end) return;
    if (game.time >= end) { game.survivorSightBlasterUntil = 0; return; }
    const {x,y} = game.player;
    const targets = [...new Set(game.enemiesInRadius(x,y,Math.SQRT2*half))].filter(e=>!e.dead&&!e.removed&&!(e.hiddenUntil>game.time)&&Math.abs(e.x-x)<=half&&Math.abs(e.y-y)<=half);
    if (!targets.length) { game.schedule(.1,pulse); return; }
    game.survivorSightBlasterUntil = 0;
    game.clearBuff?.("ro_ro_wz_sightblaster");
    const mod = weapon.mod(game);
    const damage = Math.round(Math.max(1,game.stats.matk)*survivorRenewalValue(skill.ratio,rank)/100*(1+mod.dmg));
    for (const enemy of targets) {
      game.damageEnemy(enemy,damage,{...mod.hit,...survivorMagicComponents(survivorRenewalValue(skill.ratio,rank)/100,mod.dmg),src:weapon.id,element:"fire",part:"技能",fromX:x,fromY:y,knock:skill.knock*32});
      coffeePlayImpact(game,enemy,"str_firehit");
    }
  }
  survivorSightAura(game,"ro_wz_sightblaster","survivorSightBlasterUntil",end);
  game.schedule(.1,pulse);
  return true;
}

// Quagmire: staged ground field. Only movement slow uses the existing status API;
// AGI/DEX and buff cancellation require integration with the enemy stat pipeline.
// Both estimation and combat use the same verified original record.
// Unmapped monsters must not inherit a guessed record.
function survivorOriginalMonster(enemy){
  if(typeof renewalMonsterRecord!=="function"||typeof survivorMonsterCatalog==="undefined"||typeof survivorMonsterMapping==="undefined")return null;
  return renewalMonsterRecord(enemy,survivorMonsterCatalog,survivorMonsterMapping);
}
function survivorEnemyStatusImmune(enemy) {
  if (enemy.def?.boss || enemy.def?.t3) return true;
  const {Modes: modes}=survivorOriginalMonster(enemy) ?? {};
  return !!(modes?.Mvp || modes?.StatusImmune);
}
// A missing source level or original monster record retains native behavior.
// Custom durations are already effective baseline seconds, so remove the
// original fixed extension before applying the natural resistance formula.
function survivorMonsterStatus(game,enemy,status,chance,duration){
  if(survivorEnemyStatusImmune(enemy))return {chance:0,duration:0};
  const original=survivorOriginalMonster(enemy),level=game.charExp?.level;
  if(!original||!Number.isFinite(level))return {chance,duration};
  const stats=survivorEffectiveMonsterStats(game,enemy,original);
  const extensions={poison:2000,silence:2000,stun:500,freeze:3000,blind:2000,sleep:2000,stone:3000,curse:2000,confusion:2000};
  // Survivor uses short custom durations; scale those directly with natural
  // resistance instead of importing the original fixed time extension twice.
  const natural=renewalNaturalStatus({status,rate:Math.round(chance*10000),
    durationMs:Math.round(duration*1000),sourceLevel:level,targetLevel:original.Level,
    targetStats:{vit:original.Vit,int:original.Int,agi:stats.agi,mdef:stats.hardMdef,luk:stats.luk}});
  if(!natural)return {chance,duration};
  return {chance:natural.chance,duration:Math.max(.001,(natural.durationMs-(extensions[status]??0))/1000)};
}
// Normalize native status inputs without mutating the shared attack descriptor.
// The native method still performs its own single random roll per effect.
function survivorNativeStatusResistance(game,enemy,hit){
  if(!hit||!Number.isFinite(game.charExp?.level)||!survivorOriginalMonster(enemy))return hit;
  let result=hit;
  for(const status of ["freeze","stun","blind"]){
    const key=status+"Chance",duration=hit[status];
    if(!Number.isFinite(duration)||duration<=0)continue;
    const outcome=survivorMonsterStatus(game,enemy,status,hit[key]??1,duration);
    if(result===hit)result={...hit};
    result[status]=outcome.chance>0?outcome.duration:0;
    result[key]=outcome.chance;
  }
  return result;
}
function survivorEffectiveMonster(game,enemy){
  const original=survivorOriginalMonster(enemy);
  return original ? survivorEffectiveMonsterStats(game, enemy, original) : null;
}
function survivorQuagmireCast(game, weapon, skill, target, rank) {
  if (!target || survivorEnemyStatusImmune(target) || target.dead || target.removed) return false;
  const {x,y}=target;
  if (game.player && !survivorSuitonCanPlace(game, target, weapon.reach(game))) return false;
  const now=game.time;
  game.survivorQuagmires=(game.survivorQuagmires??[]).filter(f=>f.end>now);
  if(game.survivorQuagmires.length>=skill.activeInstance)return false;
  const field={x,y,end:now+survivorRenewalValue(skill.duration,rank)/1000};
  const half=(skill.unitLayout+.5) * 32 * survivorAreaScale(game, weapon);
  game.survivorQuagmires.push(field);
  survivorFieldLoop(game,field,"str_wz_quagmire_0",field.end-now,
    ()=>game.survivorQuagmires?.includes(field),false,1.4*survivorAreaScale(game,weapon));
  function pulse(){
    const remaining=field.end-game.time;
    if(remaining<=0){
      game.survivorQuagmires=game.survivorQuagmires.filter(f=>f!==field);
      return;
    }
    for(const enemy of new Set(game.enemiesInRadius(x,y,Math.SQRT2*half))){
      if(enemy.dead||enemy.removed||survivorEnemyStatusImmune(enemy)||Math.abs(enemy.x-x)>half||Math.abs(enemy.y-y)>half)continue;
      game.applyStatus(enemy,{slow:Math.min(.25,remaining),src:weapon.id});
      // The Renewal monster stat pipeline reads the strongest active field.
      const old=enemy.survivorQuagmire;
      if(!old||old.until<=game.time||old.rank<=rank)enemy.survivorQuagmire={rank,agi:10*rank,dex:10*rank,until:game.time+Math.min(.25,remaining)};
    }
    game.schedule(Math.min(.2,remaining),pulse);
  }
  pulse();
  return true;
}

// Hammer Fall is a no-damage control skill, not an attack-card multiplier.
// Source: rAthena merchant/hammerfall.cpp, fixed Renewal revision.
function survivorHammerFallCast(game,weapon,skill,target,rank){
  if(!target||!Number.isFinite(target.x)||!Number.isFinite(target.y)||typeof game.applyStatus!=="function"||game.survivorHammerFallPending)return false;
  if(game.player&&Math.hypot(target.x-game.player.x,target.y-game.player.y)>skill.range*32)return false;
  const half=(skill.area+.5) * 32 * survivorAreaScale(game, skill);
  const targets=[...new Set(game.enemiesInRadius(target.x,target.y,Math.SQRT2*half))].filter(e=>!e.dead&&!e.removed&&!(e.hiddenUntil>game.time)&&Math.abs(e.x-target.x)<=half&&Math.abs(e.y-target.y)<=half);
  if(!targets.length)return false;
  const chance=Math.min(20+10*rank,50+5*rank)/100;
  const token={};game.survivorHammerFallPending=token;
  game.schedule(1,()=>{
    if(game.survivorHammerFallPending!==token)return;
    game.survivorHammerFallPending=null;
    if(game.state&&game.state!=="playing")return;
    for(const enemy of targets){
      if(enemy.dead||enemy.removed)continue;
      game.applyStatus(enemy,{src:weapon.id,stun:skill.duration2/1000,stunChance:chance});
    }
  });
  return true;
}
function survivorIceWallCells(game,target,rank) {
  const walk=game.walk;
  if(!target||!walk?.mask||!walk.cellOf||!walk.lineClear)return [];
  const player=game.player;
  if(!walk.lineClear(player.x,player.y,target.x,target.y))return [];
  // Native navigation cells use half of the world tile (dt/2).
  const step=dt/2;
  const angle=Math.atan2(target.y-player.y,target.x-player.x);
  const direction=Math.round(angle/(Math.PI/4))*Math.PI/4;
  const dx=Math.round(-Math.sin(direction)),dy=Math.round(Math.cos(direction));
  const occupied=new Set([walk.cellOf(player.x,player.y)]);
  for(const enemy of game.enemiesInRadius(target.x,target.y,step*4)){
    if(!enemy.dead&&!enemy.removed)occupied.add(walk.cellOf(enemy.x,enemy.y));
  }
  const cells=[];
  for(let i=-2;i<=2;i++){
    const x=target.x+i*dx*step,y=target.y+i*dy*step;
    const index=walk.cellOf(x,y);
    if(!Number.isInteger(index)||index<0||index>=walk.mask.length||walk.mask[index]!==1||occupied.has(index)||walk.warpCells?.[index]||cells.some(c=>c.index===index))continue;
    cells.push({index, hp: 200 + 200 * rank,
      x: (Math.floor(x / step) + .5) * step,
      y: (Math.floor(y / step) + .5) * step});
  }
  return cells;
}
// Keep the existing ice-crystal sprite visible for the life of its wall cell.
function survivorAttachIceWallVisual(game, walk, cell) {
  if (typeof game.addFx !== "function") return;
  let effect = game.survivorCreateIceWallFx?.(cell.x, cell.y);
  if (!effect && game.world3d) {
    const sprite = new cs(re.sheet("fx_freeze"), "a0");
    sprite.scale.set(.5);
    const view = new be();
    view.addChild(sprite);
    effect = {view, anchor: {x: cell.x, y: cell.y}, upright: true, lift: 36, update: () => false};
  }
  if (!effect) return;
  const update = effect.update.bind(effect);
  effect.update = ms => game.walk !== walk || walk.survivorIceWalls?.get(cell.index) !== cell || update(ms);
  game.addFx(effect);
}

function survivorIceWallCast(game, weapon, skill, target, rank) {
  const walk=game.walk;
  const cells=survivorIceWallCells(game,target,rank);
  if (!cells.length || (target.survivorAutoIceWall && (cells.length < 3 || walk.survivorIceWalls?.size)) ||
      (game.world3d && !game.survivorCreateIceWallFx && !re.sheet("fx_freeze").loaded)) return false;
  if(!walk.survivorIceWallPrivateMask){
    walk.mask=walk.mask.slice();
    walk.survivorIceWallPrivateMask=true;
  }
  walk.survivorIceWalls??=new Map();
  for(const cell of cells){walk.mask[cell.index]=0;walk.survivorIceWalls.set(cell.index,cell);}
  walk.flowCell=-1;walk.clearance=null;
  for(const cell of cells)survivorAttachIceWallVisual(game,walk,cell);
  function decay(){
    if(game.walk!==walk)return;
    for(const cell of cells){
      if(walk.survivorIceWalls.get(cell.index)!==cell)continue;
      survivorDamageIceWall(game,cell.index,50);
    }
    if(cells.some(c=>walk.survivorIceWalls.get(c.index)===c))game.schedule(1,decay);
  }
  game.schedule(1,decay);
  return true;
}

// Renewal battle_check_target BL_SKILL / WZ_ICEWALL, non-PvP expedition.
// Only an explicit resolved skill-unit hit is accepted; proximity is not damage.
// targetTrap comes from the original skill definition, not a caller's guessed element.
function survivorIceWallTargetAllowed({skillKey, targetMode, targetTrap=false}={}){
  if(typeof skillKey!=="string"||!["enemy","all"].includes(targetMode))return false;
  if(["RK_DRAGONBREATH","RK_DRAGONBREATH_WATER","NC_SELFDESTRUCTION","NC_AXETORNADO","SR_SKYNETBLOW","HT_CLAYMORETRAP"].includes(skillKey))return false;
  if(targetMode==="all"&&!targetTrap)return false;
  return true;
}
function survivorHitIceWall(game,cell,amount,hit){
  if(!cell||game.walk?.survivorIceWalls?.get(cell.index)!==cell)return false;
  if(!survivorIceWallTargetAllowed(hit))return false;
  return survivorDamageIceWall(game,cell.index,amount);
}

// Same sampling step as native lineClear; an earlier solid tile occludes the wall.
function survivorIceWallMeleeTarget(game, enemy, reach) {
  const walk = game.walk;
  if (!walk?.survivorIceWalls?.size || enemy.def?.boss || enemy.def?.t3) return null;
  const dx = game.player.x - enemy.x, dy = game.player.y - enemy.y;
  const distance = Math.hypot(dx, dy);
  if (!(distance > 0)) return null;
  const length = Math.min(distance, reach);
  const steps = Math.ceil(length / (dt / 6));
  for (let i = 1; i <= steps; i++) {
    const ratio = length * i / (steps * distance);
    const index = walk.cellOf(enemy.x + dx * ratio, enemy.y + dy * ratio);
    if (!walk.mask[index]) return walk.survivorIceWalls.get(index) ?? null;
  }
  return null;
}

function survivorTryIceWallMelee(game, enemy) {
  if (!(enemy.def.damage > 0) || enemy.attackCd > 0 || enemy.hiddenUntil > game.time) return false;
  const cell = survivorIceWallMeleeTarget(game, enemy, enemy.def.radius + 16);
  if (!cell || !survivorHitIceWall(game, cell, enemy.damage, {skillKey: "", targetMode: "enemy"})) return false;
  enemy.setState("attack");
  enemy.face(cell.x - enemy.x, cell.y - enemy.y);
  enemy.attackCd = 1.4;
  return true;
}

// One damage entry point for natural decay and resolved unit attacks.
// Ownership checks prevent an old wall timer from freeing a newer wall.
function survivorDamageIceWall(game,index,amount){
  const walk=game.walk,cell=walk?.survivorIceWalls?.get(index);
  if(!cell||!Number.isFinite(amount)||amount<1)return false;
  cell.hp=Math.max(0,cell.hp-Math.floor(amount));
  if(cell.hp===0){
    walk.survivorIceWalls.delete(index);
    walk.mask[index]=1;walk.flowCell=-1;walk.clearance=null;
  }
  return true;
}

function survivorWaterBallCast(game, weapon, skill, target, rank, extraTargets=[]) {
  if (!target || target.dead || target.removed || game.survivorWaterBallActive) return false;
  const targets=[target,...extraTargets];
  const ballCount = survivorRenewalValue(skill.ballCount, rank);
  const numbers=new WeakMap(),token={};game.survivorWaterBallActive=token;
  const mod=weapon.mod(game);
  const damage=Math.round(Math.max(1,game.stats.matk)*survivorRenewalValue(skill.ratio,rank)/100*(1+mod.dmg));
  const castAt=game.time, interval=.15;
  let index=0;
  function strike(){
    if(game.survivorWaterBallActive!==token)return;
    const active=targets.filter(enemy=>!enemy.dead&&!enemy.removed&&!(enemy.hiddenUntil>game.time));
    if(!active.length||game.hp===0){game.survivorWaterBallActive=null;return;}
    for(const enemy of active){
      if(game.walk?.lineClear&&!game.walk.lineClear(game.player.x,game.player.y,enemy.x,enemy.y))continue;
      game.damageEnemy(enemy,damage,{...mod.hit,survivorNumbers:numbers,survivorNumberWait:.23,...survivorMagicComponents(survivorRenewalValue(skill.ratio,rank)/100,mod.dmg),src:weapon.id,element:"water",part:"技能",fromX:game.player.x,fromY:game.player.y});
      coffeePlayImpact(game,enemy,"str_waterhit");
    }
    if(++index>=ballCount||active.every(enemy=>enemy.dead||enemy.removed)){game.survivorWaterBallActive=null;return;}
    game.schedule(Math.max(0,castAt+(index+1)*interval-game.time),strike);
  }
  game.schedule(interval,strike);
  return true;
}

// Estimation reveals information only. Require a verified RO monster mapping,
// rather than silently treating a native string ID as an original monster ID.
function survivorEstimationCast(game, weapon, skill, target) {
  if(!target||target.dead||target.removed)return false;
  const source=typeof game.survivorMonsterInfo==="function"?game.survivorMonsterInfo(target):survivorOriginalMonster(target);
  if(!source||!Number.isInteger(source.Id))return false;
  const fields=["Level","Size","Defense","MagicDefense","Race","Element","ElementLevel"];
  if(fields.some(k=>source[k]==null))return false;
  const info={id:source.Id,name:source.Name??source.AegisName??String(source.Id),
    level:source.Level,size:source.Size,race:source.Race,element:source.Element,
    elementLevel:source.ElementLevel,hp:Number.isFinite(target.hp)?Math.max(0,target.hp):null,
    maxHp:Number.isFinite(target.maxHp)?target.maxHp:null,
    baseDef:source.Defense,baseMdef:source.MagicDefense,attributeRates:{}};
  if(game.enemyInsignia)info.crest=fourEnemyCrest(game,target);
  // Original estimation displays these nine elemental multipliers (not Neutral).
  for(const element of ["Water","Earth","Fire","Wind","Poison","Holy","Dark","Ghost","Undead"]){
    const rate=typeof game.survivorAttributeRate==="function"?game.survivorAttributeRate(element,source.Element,source.ElementLevel):renewalAttributeRate(survivorAttributeTable,element,source.Element,source.ElementLevel);
    if(Number.isFinite(rate))info.attributeRates[element]=Math.max(0,rate);
  }
  if(typeof game.survivorShowMonsterInfo==="function"){game.survivorShowMonsterInfo(info);return true;}
  return typeof survivorShowMonsterInfo==="function"&&survivorShowMonsterInfo(game,info);
}

// Renewal also blocks ordinary attacks from monsters with Poison defense property.
function survivorPoisonReactBlock(game,enemy,element){
  const state=game.survivorPoisonReact;
  if(!state||state.until<=game.time||state.boost||!enemy)return false;
  if(String(element??"").toLowerCase()!=="poison"&&String(survivorOriginalMonster(enemy)?.Element??"").toLowerCase()!=="poison")return false;
  state.boost=true;
  return true;
}
function survivorPoisonReactCounter(game,enemy,random=Math.random){
  const state=game.survivorPoisonReact;
  if(!state||state.until<=game.time||state.boost||state.charges<=0||!enemy||enemy.dead||enemy.removed||random()>=.5)return false;
  state.charges--;
  const weapon={id:"envenom",survivorEquipmentProcRank:5,element:"poison",mod:()=>({dmg:0,reach:0,hit:{}})};
  game.schedule(.01,()=>{if(!game.player.dead&&!enemy.dead&&!enemy.removed)survivorRenewalAttack(game,weapon,survivorRenewal.envenom,{e:enemy});});
  if(!state.charges)state.until=game.time;
  return true;
}
function survivorPoisonReactBoost(game,enemy,random=Math.random){
  const state=game.survivorPoisonReact;
  if(!state||state.until<=game.time||!state.boost)return 1;
  state.until=game.time;
  const skill=survivorRenewal.ro_as_poisonreact;
  const duration=survivorRenewalValue(skill.duration2,state.rank)/1000;
  survivorEnvenomPoison(game,enemy,state.rank,random,{chance:.5,duration,source:"ro_as_poisonreact"});
  return 1+.3*state.rank;
}
// Renewal monster poison: one tick per second, independent of native stacking DOT.
function survivorEnvenomPoison(game,enemy,rank,random=Math.random,options={}){
  if(enemy.dead||enemy.removed||survivorEnemyStatusImmune(enemy)||!Number.isFinite(enemy.maxHp)||enemy.maxHp<=0)return false;
  if((options.field?options.field.get(enemy):enemy.survivorPoisonEnd)>game.time)return false;
  const outcome=survivorMonsterStatus(game,enemy,"poison",options.chance??(4*rank+10)/100,options.duration??18);
  if(random()>=outcome.chance)return false;
  const startedAt=game.time, duration=outcome.duration;
  const end=startedAt+duration;
  let tickNumber=1;
  options.field?.set(enemy,end);
  enemy.survivorPoisonEnd=Math.max(enemy.survivorPoisonEnd??0,end);
  game.dotSeen=true;
  const tick=()=>{
    if(enemy.dead||enemy.removed||(options.field?options.field.get(enemy):enemy.survivorPoisonEnd)!==end)return;
    const damage=survivorRaidDamage(enemy,Math.floor((2+Math.floor(enemy.maxHp/200))*(1+(game.stats?.ext?.runPoison??0))),game);
    if(!(game.runes?.styleOn&&independentStyle(game))&&enemy.hp>Math.max(enemy.maxHp/4,damage)){
      game.logDamage?.(options.source??"envenom","中毒",damage,enemy.hp);
      enemy.hp-=damage;
      if(game.fxRoom?.())game.addNumber?.(damage,enemy.x,enemy.y,40,14264063,1.2);
    }
    if(++tickNumber<=duration+1e-9) {
      game.schedule(Math.max(0,startedAt+tickNumber-game.time),tick);
    }
  };
  if(tickNumber<=duration+1e-9)game.schedule(1,tick);
  return true;
}
function survivorGrimtooth(game,weapon,skill,target,rank){
  if(!target||target.dead||target.removed)return false;
  const x=target.x,y=target.y,half=48*survivorAreaScale(game,weapon),mod=weapon.mod(game);
  const damage=Math.round(Math.max(1,game.stats.atk)*survivorRenewalValue(skill.ratio,rank)/100*(1+mod.dmg));
  for(const enemy of new Set([target,...game.enemiesInRadius(x,y,Math.SQRT2*half)])){
    if(enemy.dead||enemy.removed||Math.abs(enemy.x-x)>half||Math.abs(enemy.y-y)>half)continue;
    game.damageEnemy(enemy,damage,{...mod.hit,src:weapon.id,part:"技能",element:weapon.element,survivorAttackKind:"weapon",survivorWeaponRange:rank>=3?"ranged":"melee",...survivorWeaponSkillComponents(game,Math.max(1,game.stats.atk)),fromX:x,fromY:y,...(!survivorEnemyStatusImmune(enemy)?{slow:1}:{})});
    coffeePlayImpact(game,enemy,"str_dkhit");
  }
  return true;
}
function survivorVenomSplasher(game,weapon,skill,target,rank){
  if(!target||target.dead||target.removed||survivorEnemyStatusImmune(target)||target.survivorSplasher)return false;
  const token={};
  target.survivorSplasher=token;
  const delay=survivorRenewalValue(skill.duration,rank)/1000;
  game.schedule(delay,()=>{
    if(target.survivorSplasher!==token)return;
    delete target.survivorSplasher;
    if(target.dead||target.removed||game.player.dead)return;
    const x=target.x,y=target.y,half=48*survivorAreaScale(game,weapon);
    const mod=weapon.mod(game);
    const ratio=(survivorRenewalValue(skill.ratio,rank)+20*(game.skillLevel?.("ro_as_poisonreact")??0))/100;
    const damage=Math.round(Math.max(1,game.stats.atk)*ratio*(1+mod.dmg));
    const enemies=new Set([target,...game.enemiesInRadius(x,y,Math.SQRT2*half)]);
    for(const enemy of enemies){
      if(enemy.dead||enemy.removed||Math.abs(enemy.x-x)>half||Math.abs(enemy.y-y)>half)continue;
      game.damageEnemy(enemy,damage,{...mod.hit,src:weapon.id,part:"技能",element:weapon.element,survivorAttackKind:"weapon",survivorWeaponRange:"melee",...survivorWeaponSkillComponents(game,Math.max(1,game.stats.atk)),fromX:x,fromY:y});
      survivorEnvenomPoison(game,enemy,rank,()=>0,{source:weapon.id});
    }
    if(game.fxRoom?.()){
      const fx=xt("str_venomsplasher",x,y,survivorAreaScale(game,weapon),0);
      if(fx)game.addFx(fx);
    }
  });
  return true;
}
function survivorBackStabLanding(game, target) {
  const {player, bounds, walk} = game;
  const dx = target.x - player.x, dy = target.y - player.y;
  if ((!dx && !dy) || Math.max(Math.abs(dx), Math.abs(dy)) > 48) return null;
  const angle = Math.round(Math.atan2(dy, dx) / (Math.PI / 4)) * (Math.PI / 4);
  const x = target.x + Math.round(Math.cos(angle)) * 32;
  const y = target.y + Math.round(Math.sin(angle)) * 32;
  if (bounds && (x < bounds.x0 || x > bounds.x1 || y < bounds.y0 || y > bounds.y1)) return null;
  if (walk && (!walk.walkable(x, y) || !walk.lineClear(player.x, player.y, x, y))) return null;
  return survivorSkillLandingSafe(game,x,y)?{x,y}:null;
}

function survivorFinalStrike(game, weapon, target, rank, extraTargets=[]) {
  if(game.hp<=Math.max(1,Math.floor(game.stats.maxHp/100)))return false;
  if (!target || target.dead || target.removed ||
      target.hiddenUntil > game.time || Math.hypot(target.x - game.player.x, target.y - game.player.y) > Math.abs(survivorRenewal.ro_nj_issen.range)*32) return false;
  const {player, walk, bounds} = game;
  const dx = target.x - player.x, dy = target.y - player.y;
  if (dx || dy) {
    const direction = Math.round(Math.atan2(dy, dx) / (Math.PI / 4)) * (Math.PI / 4);
    const x = target.x + Math.round(Math.cos(direction)) * 64;
    const y = target.y + Math.round(Math.sin(direction)) * 64;
    if ((!bounds || (x >= bounds.x0 && x <= bounds.x1 && y >= bounds.y0 && y <= bounds.y1)) &&
        (!walk || (walk.walkable(x, y) && walk.lineClear(player.x, player.y, x, y)))) {
      if(!survivorSkillLandingSafe(game,x,y))return false;
      Object.assign(player, {x, y});
    }
  }
  const charges = survivorMirrorImageActive(game) ? game.survivorMirrorImage.charges : 0;
  const hp=(game.runes?.styleOn&&independentStyle(game))?weaponFocus(game):survivorSkillCurrentHp(game);
  const base = hp + Math.trunc(game.stats.atk * hp * rank / ((game.runes?.styleOn&&independentStyle(game))?hp:survivorSkillMaxHp(game.stats)));
  const bonus = charges ? Math.trunc(base * (charges + 1) / 5) : 0;
  const mod = weapon.mod(game);
  for(const enemy of [target,...extraTargets]){
    if(enemy.dead||enemy.removed||enemy.hiddenUntil>game.time)continue;
    const defense=survivorEffectiveMonster(game,enemy);
    const damage=Math.max(1,Math.round((base+bonus-(defense?.hardDef??0)-(defense?.softDef??0))*(1+mod.dmg)));
    survivorDisplaySplitHit(game,charges?charges+2:1,()=>game.damageEnemy(enemy,damage,{
      ...mod.hit,src:weapon.id,element:"neutral",part:"技能",final:true,
      survivorIgnoreElement:true,fromX:player.x,fromY:player.y,
    }));
    coffeePlayImpact(game,enemy,"str_dkhit");
  }
  game.hp = Math.min(game.hp, Math.max(1, Math.floor(game.stats.maxHp / 100)));
  survivorClearNinjaSoul(game);
  survivorEndHiding(game);
  return true;
}

function survivorClearNinjaSoul(game) {
  if(!survivorNinjaSoulActive(game))return;
  game.survivorRenewalBuffs.delete("ninja_soul");
  game.buffs?.delete("ro_ninja_soul");
  game.recomputeStats();
}

function survivorNinjaSoulActive(game) {
  return (game.survivorRenewalBuffs?.get("ninja_soul")?.until ?? 0) > game.time;
}

function survivorMirrorImageActive(game) {
  const image = game.survivorMirrorImage;
  return !!image && image.end > game.time && image.charges > 0;
}

function survivorMirrorImageBlock(game, physical) {
  if (!physical || !survivorMirrorImageActive(game)) return false;
  game.survivorMirrorImage.charges--;
  if (!game.survivorMirrorImage.charges) game.buffs?.delete("ro_mirror_image");
  return true;
}

function survivorShadowLeapLanding(game, target, reach) {
  if (!target || target.dead || target.removed || target.hiddenUntil > game.time ||
      game.survivorHideSkill !== "hiding" || !(game.hiddenUntil > game.time)) return null;
  const {player, walk, bounds} = game;
  const dx = target.x - player.x, dy = target.y - player.y;
  const distance = Math.hypot(dx, dy);
  if (distance <= 32 || distance > reach) return null;
  const x = target.x - 32 * dx / distance, y = target.y - 32 * dy / distance;
  if (bounds && (x < bounds.x0 || x > bounds.x1 || y < bounds.y0 || y > bounds.y1)) return null;
  if (walk && (!walk.walkable(x, y) || !walk.lineClear(player.x, player.y, x, y))) return null;
  return survivorSkillLandingSafe(game,x,y)?{x,y}:null;
}

function survivorEndHiding(game) {
  if (game.survivorHideSkill !== "hiding") return;
  game.hiddenUntil = game.time;
  game.survivorHideSkill = null;
}

function survivorRaidTargets(game, skill) {
  const {x, y} = game.player, half = (skill.area + .5) * 32 * survivorAreaScale(game, skill);
  return [...new Set(game.enemiesInRadius(x, y, Math.SQRT2 * half))].filter(enemy =>
    !enemy.dead && !enemy.removed && !(enemy.hiddenUntil > game.time) &&
    Math.abs(enemy.x - x) <= half && Math.abs(enemy.y - y) <= half);
}

function survivorLexTarget(game, enemy, reach) {
  if (!enemy || enemy.dead || enemy.removed || enemy.hiddenUntil > game.time ||
      enemy.freezeUntil > game.time || enemy.survivorLexUntil > game.time) return false;
  const {x,y} = game.player;
  return Math.hypot(enemy.x - x, enemy.y - y) <= reach &&
    (!game.walk?.lineClear || game.walk.lineClear(x, y, enemy.x, enemy.y));
}

function survivorLexDamage(game, enemy, damage, hit) {
  if (!(enemy.survivorLexUntil > game.time) || !(damage > 0) || hit.final || hit.survivorFireExtra) return damage;
  const kind = hit.survivorAttackKind ?? (hit.survivorCritical !== undefined ? "weapon" : null);
  if (kind !== "weapon" && kind !== "magic") return damage;
  delete enemy.survivorLexUntil;
  return 2 * damage;
}

function survivorRaidMultiplier(game, enemy) {
  return enemy.survivorRaidUntil > game.time ? (enemy.def?.boss ? 1.15 : 1.30) : 1;
}

function survivorNinjaSpellTargets(game, skill, rank, target) {
  const behavior = skill.behavior;
  if (behavior === "ninjaWindLine") {
    const {x, y} = game.player;
    const dx = target.x - x, dy = target.y - y;
    const distance = Math.hypot(dx, dy);
    if (!distance) return [target];
    const length = survivorRenewalValue(skill.range, rank) * 32;
    const half = (skill.area + .5) * 32 * survivorAreaScale(game, skill);
    const nx = dx / distance, ny = dy / distance;
    return [...new Set([target, ...game.enemiesInRadius(x, y, Math.hypot(length, half))])]
      .filter(enemy => {
        const ex = enemy.x - x, ey = enemy.y - y;
        const ahead = ex * nx + ey * ny;
        return ahead >= 0 && ahead <= length && Math.abs(ex * ny - ey * nx) <= half;
      });
  }
  const center = behavior === "ninjaIceMeteor" ? game.player : target;
  const half = (survivorRenewalValue(skill.area, rank) + .5) * 32 * survivorAreaScale(game, skill);
  return [...new Set(game.enemiesInRadius(center.x, center.y, Math.SQRT2 * half))].filter(enemy =>
    Math.abs(enemy.x - center.x) <= half && Math.abs(enemy.y - center.y) <= half);
}

function survivorNinjaAreaTargets(game, skill, target, rank) {
  const {x, y} = skill.behavior === "ninjaLightning" ? target : game.player;
  return survivorNinjaSpellTargets(game, skill, rank, target).filter(enemy =>
    !enemy.dead && !enemy.removed && !(enemy.hiddenUntil > game.time) &&
    (!game.walk?.lineClear || game.walk.lineClear(x, y, enemy.x, enemy.y)));
}

function survivorNinjaAreaAttack(game, weapon, skill, target, rank) {
  const targets = survivorNinjaAreaTargets(game, skill, target, rank);
  const {x, y} = skill.behavior === "ninjaLightning" ? target : game.player;
  if (!targets.length) return false;
  const mod = weapon.mod(game);
  const damage = Math.round(Math.max(1, game.stats.matk) * survivorRenewalValue(skill.ratio, rank) / 100 * (1 + mod.dmg));
  const hit = {...mod.hit,...survivorMagicComponents(survivorRenewalValue(skill.ratio,rank)/100,mod.dmg), src: weapon.id, part: "技能", element: skill.element.toLowerCase(),
    fromX: x, fromY: y};
  if (skill.behavior === "ninjaIceMeteor") {
    hit.freezeChance = (10 + 10 * rank) / 100;
    hit.freeze = survivorRenewalValue(skill.duration2, rank) / 1000;
  }
  const count = Math.abs(skill.hits);
  for (const enemy of targets) {
    survivorDisplaySplitHit(game, count, () => game.damageEnemy(enemy, damage, hit));
    if (skill.behavior !== "ninjaLightning") coffeePlayImpact(game, enemy, survivorRenewalImpactFx[weapon.id]);
  }
  if (skill.behavior === "ninjaLightning") coffeePlayImpact(game, {x, y}, survivorRenewalImpactFx[weapon.id]);
  return true;
}

function survivorRecoveryTarget(game,e){
  if(!e||e.dead||e.removed||e.blindUntil>game.time||e.hiddenUntil>game.time||survivorEnemyStatusImmune(e))return false;
  const mob=survivorOriginalMonster(e);
  return mob?.Race==="Undead"||mob?.Element==="Undead"||!!e.def?.undead;
}
function survivorCureReady(game) {
  const statuses = game.survivorPlayerStatuses;
  const active = key => statuses?.[key] > game.time;
  return !game.player.dead && !["freeze", "stun", "sleep", "stone", "silence"].some(active) &&
    ["blind", "confusion"].some(active);
}

function survivorTatamiTargets(game, rank) {
  const {x, y} = game.player;
  const radius = (rank >= 4 ? 3 : rank >= 2 ? 2 : 1) * 32 * survivorAreaScale(game,"ro_nj_tatamigaeshi");
  const walk = game.walk;
  return [...new Set(game.enemiesInRadius(x, y, radius))].filter(enemy => {
    if (enemy.dead || enemy.removed || enemy.hiddenUntil > game.time) return false;
    if (Math.hypot(enemy.x - x, enemy.y - y) > radius) return false;
    const b = game.bounds;
    if (b && (enemy.x < b.x0 || enemy.x > b.x1 || enemy.y < b.y0 || enemy.y > b.y1)) return false;
    return (!walk?.walkable || walk.walkable(enemy.x, enemy.y)) &&
      (!walk?.lineClear || walk.lineClear(x, y, enemy.x, enemy.y));
  });
}

function survivorPneumaGuard(game, fixed, ranged) {
  const field = game.survivorPneuma;
  return !fixed && ranged && !!field && field.end > game.time &&
    Math.abs(game.player.x - field.x) <= field.half && Math.abs(game.player.y - field.y) <= field.half;
}

function survivorTatamiGuard(game, fixed, ranged) {
  return !fixed && ranged && game.survivorTatamiUntil > game.time;
}

function survivorTatamiAttack(game, weapon, skill, rank) {
  if (game.player.dead) return false;
  const targets = survivorTatamiTargets(game, rank);
  if (!targets.length) return false;
  const {x, y} = game.player;
  const {dmg, hit} = weapon.mod(game);
  const damage = Math.round(Math.max(1, game.stats.atk) * survivorRenewalValue(skill.ratio, rank) / 100 * (1 + dmg));
  const element = survivorEndowedWeaponElement(game, weapon.element);
  game.survivorTatamiUntil = game.time + skill.duration2 / 1000;
  coffeePlayImpact(game, game.player, "str_guardstance");
  for (const enemy of targets) {
    game.damageEnemy(enemy, damage, {...hit, src: weapon.id, part: "技能", element,
      survivorAttackKind: "weapon", survivorWeaponRange:"melee", ...survivorWeaponSkillComponents(game,Math.max(1,game.stats.atk)), fromX: x, fromY: y, knock: skill.knock * 32});
    coffeePlayImpact(game, enemy, survivorSkillFx[element] ?? "str_dkhit");
  }
  return true;
}

function survivorSphereMine(game,weapon,skill,target,rank){
  if(!target||target.dead||target.removed||target.hiddenUntil>game.time)return false;
  game.survivorSphereMines??=new Set();
  if(game.survivorSphereMines.size>=3)return false;
  const mine={x:target.x,y:target.y},half=(skill.area+.5) * 32 * survivorAreaScale(game, weapon);
  const damage=Math.round((1831+200*rank)*(1+(weapon.mod(game).dmg??0)));
  game.survivorSphereMines.add(mine);
  if(game.fxRoom?.()&&re.strs?.has("str_dust"))survivorFieldLoop(game,mine,"str_dust",3.5,()=>game.survivorSphereMines.has(mine),false,.45*survivorAreaScale(game,weapon));
  game.schedule(3.5,()=>{
    if(!game.survivorSphereMines.delete(mine)||game.player.dead||(game.state&&game.state!=="playing"))return;
    coffeePlayImpact(game,mine,"fx_blast");
    for(const enemy of new Set(game.enemiesInRadius(mine.x,mine.y,Math.SQRT2*half))){
      if(enemy.dead||enemy.removed||enemy.hiddenUntil>game.time||Math.abs(enemy.x-mine.x)>half||Math.abs(enemy.y-mine.y)>half)continue;
      game.damageEnemy(enemy,damage,{src:weapon.id,part:"技能",element:"fire",survivorTrapElement:true,knock:96,fromX:mine.x,fromY:mine.y});
    }
  });
  return true;
}
function survivorThrowZeny(game, weapon, skill, target, rank, roll = Math.random) {
  const minimum = survivorRenewalValue(skill.damageBase, rank);
  if (!target || target.dead || target.removed || target.hiddenUntil > game.time ||
      !(minimum > 0)) return false;
  const rolled = minimum + Math.floor(roll() * (minimum + 1));
  const damage = target.def?.boss ? Math.floor(rolled / 3) : rolled;
  game.damageEnemy(target, damage, {src: weapon.id, part: "技能", final: true, survivorIgnoreElement: true,
    fromX: game.player.x, fromY: game.player.y});
  coffeePlayImpact(game, target, survivorRenewalImpactFx[weapon.id]);
  return true;
}

function survivorVanishingSlash(game, weapon, skill, target, rank) {
  if (!target || target.dead || target.removed || target.hiddenUntil > game.time) return false;
  const {dmg, hit} = weapon.mod(game);
  const multiplier = survivorRenewalValue(skill.ratio, rank) / 100;
  const damage = Math.round(Math.max(1, game.stats.atk) * multiplier * (1 + dmg));
  const element = survivorEndowedWeaponElement(game, weapon.element);
  survivorDisplaySplitHit(game, 2, () => game.damageEnemy(target, damage, {
    ...hit, afterHit:(g,e,dealt)=>{
      const seconds=survivorRenewalValue(skill.duration,rank)/1000;
      if(dealt>0&&!(g.hiddenUntil>=g.time+seconds)){
        g.hidePlayer(seconds);
        g.survivorHideSkill="hiding";
      }
    },src: weapon.id, part: "技能", element, survivorAttackKind: "weapon", survivorWeaponRange:"melee", ...survivorWeaponSkillComponents(game,Math.max(1,game.stats.atk)),
    fromX: game.player.x, fromY: game.player.y,
  }));
  coffeePlayImpact(game, target, survivorSkillFx[element] ?? "str_dkhit");
  return true;
}

function survivorGunTargetDistance(game, enemy) {
  return Math.max(1, Math.ceil(Math.max(Math.abs(enemy.x - game.player.x), Math.abs(enemy.y - game.player.y)) / 32));
}

function survivorChainActionProc(rank, weaponType, roll) {
  return weaponType === "권총" && rank > 0 && roll < .05 * Math.min(10, rank);
}

function survivorGunBleeding(game, enemy, rank, duration, random = Math.random, source = "ro_gs_piercingshot", chance = .03 * rank) {
  if (enemy.dead || enemy.removed || survivorEnemyStatusImmune(enemy) || !(enemy.hp > 1) ||
      enemy.survivorGunBleedUntil > game.time || random() >= chance) return false;
  const startedAt = game.time, interval = 10;
  const end = startedAt + duration;
  let nextTickAt = startedAt + interval;
  enemy.survivorGunBleedUntil = end;
  const tick = () => {
    if (enemy.dead || enemy.removed || game.time > end || enemy.survivorGunBleedUntil !== end) return;
    const damage = Math.min(enemy.hp - 1, survivorRaidDamage(enemy,200 + Math.floor(random() * 600),game));
    if (damage > 0) {
      game.logDamage?.(source, "出血", damage, enemy.hp);
      enemy.hp -= damage;
      if (game.fxRoom?.()) game.addNumber?.(damage, enemy.x, enemy.y, 40, 14264063, 1.2);
    }
    nextTickAt += interval;
    if (nextTickAt <= end && enemy.hp > 1) game.schedule(Math.max(0, nextTickAt - game.time), tick);
  };
  if (nextTickAt <= end) game.schedule(interval, tick);
  return true;
}

function survivorGunslingerAttackBonus(game, enemy) {
  const stats = game.stats, ext = stats.ext;
  const gatling = ext?.survivorGatlingFever ?? 0;
  const physical = (ext?.survivorMadnessCancel ? 100 : 0) + (gatling ? 20 + 10 * gatling : 0);
  const defender = ext?.survivorMagicalBullet ? survivorEffectiveMonster(game, enemy) : null;
  const magic = defender
    ? Math.max(0, (stats.matk ?? 0) - defender.hardMdef - defender.softMdef) : 0;
  return physical + magic;
}

function survivorBullseyeMultiplier(race, immune) {
  return !immune && ["Brute", "DemiHuman", "Player_Human", "Player_Doram"].includes(race) ? 5 : 1;
}

function survivorBullseye(game, weapon, skill, enemy, random = Math.random) {
  if ((game.survivorCoins ?? 0) < skill.coins || enemy.dead || enemy.removed ||
      enemy.hiddenUntil > game.time || survivorGunTargetDistance(game, enemy) > Math.abs(skill.range)) return false;
  game.survivorCoins -= skill.coins;
  const monster = survivorOriginalMonster(enemy);
  const multiplier = survivorBullseyeMultiplier(monster?.Race, !!enemy.def?.boss || monster?.Modes?.StatusImmune === true);
  const mod = weapon.mod(game);
  const attack=Math.max(1,game.stats.atkRanged??game.stats.atk),bonus=survivorGunslingerAttackBonus(game,enemy);
  const damage=(attack+bonus)*multiplier;
  game.damageEnemy(enemy, Math.round(damage * (1 + mod.dmg)), {
    ...mod.hit, src: weapon.id, part: "技能", element: weapon.element, survivorAttackKind: "weapon", survivorWeaponRange:"ranged", survivorRatioBase:attack+bonus,...(!bonus?survivorWeaponSkillComponents(game,attack,true):{}),
    afterHit: (_battle, target, dealt) => {
      if (!(game.runes?.styleOn&&independentStyle(game))&&dealt > 0 && multiplier === 5 && target.hp > 1 && random() < .001) target.hp -= survivorRaidDamage(target,target.hp-1,game);
    },
  });
  coffeePlayImpact(game, enemy, "str_dkhit");
  return true;
}

function survivorFling(game, weapon, skill, enemy) {
  const coins = Math.min(5, game.survivorCoins ?? 0);
  if (coins < 1 || enemy.dead || enemy.removed || enemy.hiddenUntil > game.time ||
      survivorGunTargetDistance(game, enemy) > Math.abs(skill.range)) return false;
  game.survivorCoins -= coins;
  game.damageEnemy(enemy, Math.max(1, game.charExp?.jobLevel ?? 1), {
    src: weapon.id, part: "技能", final: true, survivorIgnoreElement: true,
  });
  coffeePlayImpact(game, enemy, survivorRenewalImpactFx[weapon.id]);
  if (!enemy.dead && !enemy.removed && !survivorEnemyStatusImmune(enemy)) {
    enemy.survivorFling = {coins, until: game.time + skill.duration / 1000};
  }
  return true;
}

function survivorDesperadoChance(dx, dy) {
  const x = Math.abs(dx), y = Math.abs(dy);
  if (Math.max(x, y) > 3) return 0;
  return Math.max(1, Math.min(x, y) < 2 ? 36 - 12 * Math.max(0, x - 1, y - 1) : 28 - 4 * x - 4 * y) / 100;
}

function survivorDesperado(game, weapon, skill, rank, random = Math.random) {
  const {x, y} = game.player;
  const interval = skill.interval / 1000, pulses = skill.duration / skill.interval;
  const mod = weapon.mod(game);
  const attack = Math.max(1, game.stats.atkRanged ?? game.stats.atk);
  const rate = survivorRenewalValue(skill.ratio, rank) / 100;
  const hit = {...mod.hit,survivorNumbers:new WeakMap(),survivorNumberWait:skill.duration/1000+.08,src: weapon.id, part: "技能", element: weapon.element,
    survivorAttackKind: "weapon", survivorWeaponRange:"ranged", fromX: x, fromY: y};
  const pulse = () => {
    if (game.player.dead) return;
    const cell=32*survivorAreaScale(game,weapon);
    for (const enemy of new Set(game.enemiesInRadius(x, y, Math.SQRT2 * 3.5 * cell))) {
      if (enemy.dead || enemy.removed || enemy.hiddenUntil > game.time) continue;
      const chance = survivorDesperadoChance(Math.floor((enemy.x-x)/cell+.5), Math.floor((enemy.y-y)/cell+.5));
      if (chance <= 0 || random() >= chance) continue;
      const bonus = survivorGunslingerAttackBonus(game, enemy);
      game.damageEnemy(enemy, Math.round((attack + bonus) * rate * (1 + mod.dmg)), {...hit,survivorRatioBase:attack+bonus,...(!bonus?survivorWeaponSkillComponents(game,attack,true):{})});
    }
  };
  const fx=survivorRenewalImpactFx[weapon.id];
  if(game.fxRoom?.()&&re.sheets?.has(fx)){
    const sprite=new cs(re.sheet(fx),"a0"),view=new be(),end=game.time+skill.duration/1000;
    sprite.loop=true;
    sprite.scale?.set?.(survivorAreaScale(game,weapon));
    view.addChild(sprite);
    game.addFx({view,anchor:{x,y},upright:true,update(ms){
      if(game.time>=end||game.player.dead)return true;
      sprite.update(ms);
      return false;
    }});
  }else coffeePlayImpact(game,game.player,fx);
  pulse();
  for (let index = 1; index < pulses; index++) game.schedule(index * interval, pulse);
  return true;
}

function survivorGroundDrift(game, weapon, skill, target, rank) {
  const {x, y} = target;
  if (game.walk && (!game.walk.walkable(x, y) || !game.walk.lineClear(game.player.x, game.player.y, x, y))) return false;
  const armedElement = String(game.stats.ext?.renewalLoadout?.attackElement ?? weapon.element ?? "").toLowerCase();
  const element = ["wind", "dark", "poison", "water", "fire"].includes(armedElement) ? armedElement : "wind";
  const half = (skill.area + .5) * 32 * survivorAreaScale(game, weapon);
  const end = game.time + survivorRenewalValue(skill.duration, rank) / 1000;
  const interval = skill.interval / 1000;
  const mod = weapon.mod(game), attack = Math.max(1, game.stats.atkRanged ?? game.stats.atk);
  const rate = survivorRenewalValue(skill.ratio, rank) / 100;
  const statusSeconds = index => survivorRenewalValue(skill.duration2, index) / 1000;
  const status = {
    wind: {stunChance: .5, stun: statusSeconds(1)}, dark: {blindChance: .5, blind: statusSeconds(2)},
    water: {freezeChance: .5, freeze: statusSeconds(4)}, fire: {knock: 96},
  }[element];
  const hit = {...mod.hit, ...status, src: weapon.id, part: "技能", element,
    survivorAttackKind: "weapon", survivorWeaponRange:"ranged", fromX: x, fromY: y};
  let armed=true;
  if(game.fxRoom?.()&&re.strs?.has("str_dust"))survivorFieldLoop(game,{x,y},"str_dust",end-game.time,()=>armed&&!game.player.dead,false,.45*survivorAreaScale(game,weapon));
  coffeePlayImpact(game, {x, y}, survivorRenewalImpactFx[weapon.id]);
  const pulse = () => {
    if (game.player.dead || game.time > end) return;
    const targets = [...new Set(game.enemiesInRadius(x, y, Math.SQRT2 * half))].filter(enemy =>
      !enemy.dead && !enemy.removed && !(enemy.hiddenUntil > game.time) &&
      Math.abs(enemy.x - x) <= half && Math.abs(enemy.y - y) <= half);
    if (!targets.length) {
      if (game.time + interval <= end) game.schedule(interval, pulse);
      return;
    }
    armed=false;
    for (const enemy of targets) {
      const bonus = survivorGunslingerAttackBonus(game, enemy);
      game.damageEnemy(enemy, Math.round((attack + bonus) * rate * (1 + mod.dmg)), {...hit,survivorRatioBase:attack+bonus,...(!bonus?survivorWeaponSkillComponents(game,attack,true):{})});
      if (element === "poison") survivorEnvenomPoison(game, enemy, rank, Math.random, {chance: .5, duration: statusSeconds(3), source: weapon.id});
    }
    coffeePlayImpact(game, {x,y}, survivorRenewalImpactFx[weapon.id]);
  };
  game.schedule(interval, pulse);
  return true;
}

function survivorAutoBerserkActive(game) {
  return game.stats.ext?.renewalAutoBerserk === true && game.hp > 0 &&
    game.hp <= Math.floor(game.stats.maxHp / 4);
}

function survivorAutoGuardChance(rank) {
  let chance = 0;
  for (let level = 0; level < Math.min(rank, 10); level++) chance += 5 - Math.floor(level / 2);
  return chance / 100;
}

function survivorAutoGuardBlock(game, attacker, physical, random = Math.random) {
  const guard = game.survivorAutoGuard;
  if (!physical || !game.loadout?.shield || !attacker || !(guard?.end > game.time) ||
      random() >= survivorAutoGuardChance(guard.rank)) return false;
  if (game.survivorShrink?.end > game.time && !attacker.def?.boss && !attacker.dead && !attacker.removed) {
    game.applyStatus(attacker, {src: "ro_cr_shrink", stun: survivorRenewal.ro_cr_shrink.duration2 / 1000, stunChance: .5});
  }
  coffeePlayImpact(game, game.player, "str_guardstance");
  if(game.runeDefense)runeAvoid(game,"block");
  game.survivorShowGuard?.();
  return true;
}

function survivorDefenderReduction(stats, ranged) {
  const rank = stats.ext?.survivorDefenderRank ?? 0;
  return ranged && rank ? 1 - (5 + 15 * rank) / 100 : 1;
}

function survivorGrandCrossTargets(game, x, y) {
  const width = [4, 2, 1, 0, 0], cell = 32 * survivorAreaScale(game,"grand_cross");
  return [...new Set(game.enemiesInRadius(x, y, 5 * cell))].filter(enemy => {
    if (enemy.dead || enemy.removed || enemy.hiddenUntil > game.time) return false;
    const dx = Math.floor((enemy.x - x) / cell + .5), dy = Math.floor((enemy.y - y) / cell + .5);
    const half = width[Math.abs(dy)];
    return half !== undefined && Math.abs(dx) <= half &&
      (!game.walk?.lineClear || game.walk.lineClear(x, y, enemy.x, enemy.y));
  });
}

function survivorGrandCross(game, weapon, skill, rank) {
  const numbers=new WeakMap();
  const {x, y} = game.player;
  if (game.player.dead || !survivorGrandCrossTargets(game, x, y).length) return false;
  if(game.stats.ext?.renewalLoadout?.capsuleProcs?.odinShield){
    (game.capsuleUntil??={}).odinShield=game.time+30;
    game.recomputeStats();
  }
  game.hp -= Math.floor(game.hp * .2);
  game.survivorGrandCrossUntil = game.time + skill.duration / 1000;
  const mod = weapon.mod(game);
  const attack = (game.stats.atk + game.stats.matk) / 2;
  const rate = survivorRenewalValue(skill.ratio, rank) / 100;
  const pulse = () => {
    if (game.player.dead) return;
    for (const enemy of survivorGrandCrossTargets(game, x, y)) {
      const monster = survivorOriginalMonster(enemy);
      const defense = survivorEffectiveMonster(game, enemy);
      const reduction = (defense?.hardDef ?? 0) + (defense?.softDef ?? 0) +
        (defense?.hardMdef ?? 0) + (defense?.softMdef ?? 0);
      const blind = survivorAcolyteMonsterBonus(monster, 1, 1) > 0;
      game.damageEnemy(enemy, Math.max(1, Math.round(attack * rate * (1 + mod.dmg) - reduction)), {
        ...mod.hit, survivorNumbers:numbers,survivorNumberWait:skill.interval/1000+.08,src: weapon.id, part: "技能", element: "holy", ignoreDefense: true,
        survivorAttackKind: "magic", fromX: x, fromY: y,
        ...(blind ? {blindChance: 1, blind: skill.duration2 / 1000} : {}),
      });
    }
    coffeePlayImpact(game, {x, y}, survivorRenewalImpactFx[weapon.id]);
  };
  for (let index = 1; index <= Math.floor(skill.duration / skill.interval); index++) {
    game.schedule(index * skill.interval / 1000, pulse);
  }
  return true;
}

function survivorMountedAspdRate(mounted, mastery) {
  return mounted ? 10 * Math.max(0, Math.min(5, mastery ?? 0)) - 50 : 0;
}

function survivorBrandishTargets(game, target, skill) {
  const {x,y} = game.player;
  const angle = Math.round(Math.atan2(target.y-y,target.x-x) / (Math.PI/4)) * Math.PI/4;
  const dx = Math.round(Math.cos(angle)), dy = Math.round(Math.sin(angle));
  const depth = skill.length - 1, width = skill.area, cell = 32 * survivorAreaScale(game,skill);
  return [...new Set(game.enemiesInRadius(x,y,Math.SQRT2*(depth+width+.5)*cell))].filter(enemy => {
    if (enemy.dead || enemy.removed || enemy.hiddenUntil > game.time) return false;
    const ex = Math.floor((enemy.x-x)/cell+.5), ey = Math.floor((enemy.y-y)/cell+.5);
    if (!ex && !ey) return false;
    const ahead = ex*dx+ey*dy, side = Math.abs(ex*dy-ey*dx);
    const scale = Math.abs(dx)+Math.abs(dy);
    return ahead >= 0 && ahead <= depth*scale && side <= width*scale &&
      (!game.walk?.lineClear || game.walk.lineClear(x,y,enemy.x,enemy.y));
  });
}

function survivorBrandishAttack(game, weapon, skill, target, rank) {
  if (!game.loadout?.survivorMounted || !target || target.dead || target.removed ||
      target.hiddenUntil > game.time ||
      Math.hypot(target.x-game.player.x,target.y-game.player.y) > (weapon.reach?.(game) ?? Math.abs(skill.range)*32)) return false;
  const targets = survivorBrandishTargets(game,target,skill);
  if (!targets.length) return false;
  const mod = weapon.mod(game), {x,y} = game.player;
  const ratio = (400 + 100*rank + 3*(game.stats.str ?? 0))/100;
  const damage = Math.round(game.stats.atk*ratio*(1+mod.dmg));
  for (const enemy of targets) {
    survivorDisplaySplitHit(game,Math.abs(skill.hits),()=>game.damageEnemy(enemy,damage,{
      ...mod.hit, src: weapon.id, part: "技能", element: weapon.element, survivorAttackKind: "weapon", survivorWeaponRange:"melee", ...survivorWeaponSkillComponents(game,game.stats.atk),
      knock: skill.knock*32, fromX: x, fromY: y,
    }));
    coffeePlayImpact(game,enemy,"str_dkhit");
  }
  return true;
}

function survivorHunterTrapTargets(game,x,y,area,scale=1) {
  const half = (area + .5) * 32 * scale;
  return [...new Set(game.enemiesInRadius(x,y,Math.SQRT2*half))].filter(enemy =>
    !enemy.dead && !enemy.removed && !(enemy.hiddenUntil > game.time) &&
    Math.abs(enemy.x-x) < half && Math.abs(enemy.y-y) < half);
}

function survivorHunterTrapCanPlace(game, point, range) {
  if (!point) return false;
  const {x,y} = point, player = game.player, bounds = game.bounds;
  if (!Number.isFinite(x) || !Number.isFinite(y) || Math.hypot(x-player.x,y-player.y) > range ||
      Math.max(Math.abs(x-player.x),Math.abs(y-player.y)) < 16) return false;
  if (bounds && (x < bounds.x0 || x > bounds.x1 || y < bounds.y0 || y > bounds.y1)) return false;
  if (game.walk && (!game.walk.walkable(x,y) || !game.walk.lineClear(player.x,player.y,x,y))) return false;
  if (game.survivorHunterTraps?.some(trap => trap.end > game.time &&
      Math.abs(trap.x-x) < 16 && Math.abs(trap.y-y) < 16)) return false;
  return !survivorHunterTrapTargets(game,x,y,0).length;
}

function survivorHunterTrapTriggers(skill, enemy) {
  return !["ankle", "skid", "sandman", "flasher"].includes(skill.trap) || !survivorEnemyStatusImmune(enemy);
}

function survivorHunterTrapAim(game, weapon, skill) {
  const {x,y} = game.player;
  for (const enemy of game.priorityEnemies(10, weapon.reach(game) + 32)) {
    if (enemy.dead || enemy.removed || enemy.hiddenUntil > game.time || !survivorHunterTrapTriggers(skill, enemy)) continue;
    const dx = enemy.x-x, dy = enemy.y-y, distance = Math.hypot(dx,dy);
    if (distance < 48) continue;
    const reach = Math.min(distance-32, skill.range*32);
    const point = {x: x+dx/distance*reach, y: y+dy/distance*reach};
    if (survivorHunterTrapCanPlace(game,point,skill.range*32)) return point;
  }
  return null;
}

function survivorHunterMineDamage(stats, level, rank, roll) {
  const base = Math.trunc(rank*stats.dex*(3+level/100)*(1+stats.int/35));
  return base + Math.trunc(base*(Math.floor(roll*20)-10)/100);
}

function survivorHunterTrapImpact(game, weapon, skill, trap, trigger, rank) {
  const id = weapon.id, mode = skill.trap;
  const center = mode === "sandman" || mode === "freezing" ? trigger : trap;
  const targets = skill.area ? survivorHunterTrapTargets(game,center.x,center.y,skill.area,survivorAreaScale(game,weapon)) : [trigger];
  const seconds = survivorRenewalValue(skill.duration2,rank)/1000;
  const level = game.charExp?.level ?? game.stats.ext?.renewalLoadout?.level ?? 1;
  for (const enemy of targets) {
    if (!survivorHunterTrapTriggers(skill, enemy)) continue;
    if (mode === "sandman") {
      const outcome=survivorMonsterStatus(game,enemy,"sleep",(10*rank+40)/100,seconds);
      if ((game.auditStatusRoll?.()??Math.random()) < outcome.chance) enemy.survivorSleepUntil = game.time+outcome.duration;
      continue;
    }
    if (mode === "skid") {
      game.applyStatus(enemy, {src:id, knock:survivorRenewalValue(skill.knock,rank)*32,
        fromX:trap.ownerX, fromY:trap.ownerY});
      enemy.survivorAnkleUntil = Math.max(enemy.survivorAnkleUntil ?? 0, game.time + seconds);
      continue;
    }
    if (mode === "ankle") {
      const agi = survivorEffectiveMonster(game,enemy)?.agi ?? 0;
      enemy.survivorAnkleUntil = game.time + Math.max(seconds*(1-agi/200),.03*(level+100));
      continue;
    }
    if (mode === "flasher") {
      game.applyStatus(enemy,{src:id,blind:seconds,blindChance:1});
      continue;
    }
    const mod = weapon.mod(game);
    const hit = {...mod.hit, src:id, part:"技能",element:skill.element.toLowerCase(),
      fromX:trap.x,fromY:trap.y,survivorTrapElement:true};
    const freezing = mode === "freezing";
    const amount = freezing ? (game.stats.atkRanged ?? game.stats.atk)
      : survivorHunterMineDamage(game.stats,level,rank,Math.random()) / (["blastmine", "claymore"].includes(mode) ? targets.length : 1);
    if (freezing) Object.assign(hit,{survivorAttackKind:"weapon",freezeChance:1,freeze:seconds});
    if (mode === "landmine") Object.assign(hit,{stunChance:.1,stun:seconds});
    game.damageEnemy(enemy,Math.max(1,Math.round(amount*(1+mod.dmg))),hit);
  }
  // Ground trap centers are coordinates, not enemy avatars. The generic
  // impact path may follow a target and read its def.scale during updates.
  if (["landmine","blastmine","claymore"].includes(mode)) {
    if(game.fxRoom?.())game.addFx(survivorNativeTrapBlastFx(center.x,center.y,skill.area??0,survivorAreaScale(game,weapon)));
  } else coffeePlayImpact(game,trigger,survivorRenewalImpactFx[id]);
}

function survivorTrapMarker(game,trap,weapon){
 if(!game.fxRoom?.()||!re.strs?.has("str_dust"))return;
 survivorFieldLoop(game,trap,"str_dust",trap.end-game.time,
  ()=>!trap.survivorDisarmed&&game.survivorHunterTraps.includes(trap),false,.45*survivorAreaScale(game,weapon));
}
function survivorPlaceHunterTrap(game, weapon, skill, point, rank) {
  if (!survivorHunterTrapCanPlace(game,point,skill.range*32)) return false;
  const trap = {x:point.x,y:point.y,ownerX:game.player.x,ownerY:game.player.y,
    end:game.time+survivorRenewalValue(skill.duration,rank)/1000};
  game.survivorHunterTraps = (game.survivorHunterTraps ?? []).filter(entry => entry.end > game.time);
  game.survivorHunterTraps.push(trap);
  survivorTrapMarker(game,trap,weapon);
  const interval = skill.interval/1000;
  const pulse = () => {
    if (!game.survivorHunterTraps?.includes(trap) || trap.survivorDisarmed) return;
    const trigger = game.time < trap.end && !game.player.dead &&
      survivorHunterTrapTargets(game,trap.x,trap.y,1,survivorAreaScale(game,weapon)).find(enemy => survivorHunterTrapTriggers(skill, enemy));
    if (!trigger && game.time < trap.end && !game.player.dead) {
      game.schedule(Math.min(interval,trap.end-game.time),pulse);
      return;
    }
    game.survivorHunterTraps = game.survivorHunterTraps.filter(entry => entry !== trap);
    if (trigger) survivorHunterTrapImpact(game,weapon,skill,trap,trigger,rank);
  };
  game.schedule(interval,pulse);
  return true;
}

function survivorTrapRemovalTarget(game, weapon, skill) {
  if (weapon.id === "ro_ht_springtrap" && !survivorFalconAvailable(game)) return null;
  const {x,y}=game.player, reach=survivorRenewalValue(skill.range,survivorBaseSkillRank(game,weapon))*32;
  return (game.survivorHunterTraps??[]).filter(t=>t.end>game.time&&!t.survivorDisarmed&&
    Math.hypot(t.x-x,t.y-y)<=reach&&(!game.walk?.lineClear||game.walk.lineClear(x,y,t.x,t.y)))
    .sort((a,b)=>Math.hypot(a.x-x,a.y-y)-Math.hypot(b.x-x,b.y-y))[0]??null;
}
function survivorRemoveHunterTrap(game, weapon, skill, trap) {
  if (!trap || survivorTrapRemovalTarget(game,weapon,skill)!==trap) return false;
  trap.survivorDisarmed=true;
  game.survivorHunterTraps=game.survivorHunterTraps.filter(t=>t!==trap);
  return true;
}
function survivorManualTrapRemoval(game,id) {
  if(survivorBerserkBlocks(game))return false;
  if (!game || game.state!=="playing" || game.player.dead) return false;
  const skill=survivorRenewal[id];
  const weapon=game.weapons?.find(w=>w.id===id);
  if (!weapon || skill?.kind!=="trapRemove") return false;
  const target=survivorTrapRemovalTarget(game,weapon,skill);
  return !!target && weapon.fire(game,{kind:"ground",e:target});
}
// Smokie TF_HIDING: 5% when below half HP in melee, 0.5s cast, 5s reuse.
function survivorTrySmokieHide(game, enemy, distance, random) {
  if (enemy.def?.id !== "smokie" || !survivorSageOrdinaryTarget(game, enemy) || survivorEnemySilenced(game,enemy) ||
      enemy.survivorNextHide > game.time || enemy.survivorHidePending ||
      !(enemy.hp < enemy.maxHp * .5) || distance > (enemy.def.radius ?? 15) + 16) return false;
  enemy.survivorNextHide = game.time + 1;
  if (random() >= .05) return false;
  enemy.survivorNextHide = game.time + 5;
  enemy.survivorHidePending = true;
  enemy.attackCd = Math.max(enemy.attackCd ?? 0, .5);
  game.schedule(.5, () => {
    enemy.survivorHidePending = false;
    if (!survivorSageOrdinaryTarget(game, enemy) || game.player.dead) return;
    // Short finite concealment for a solo survival run; not a boss phase.
    enemy.survivorConcealedUntil = game.time + 5;
    enemy.survivorConcealOwnsHidden = true;
    enemy.hiddenUntil = enemy.survivorConcealedUntil;
  });
  return true;
}
function survivorFalconDetectTarget(game, weapon, skill) {
  if (!survivorFalconAvailable(game)) return null;
  const {x,y} = game.player, reach = weapon.reach(game);
  const target = (game.enemies ?? []).find(e => !e.dead && !e.removed && !e.def?.boss && !e.def?.t3 &&
    e.survivorConcealOwnsHidden === true && e.survivorConcealedUntil > game.time &&
    Math.hypot(e.x-x,e.y-y) <= reach && (!game.walk?.lineClear || game.walk.lineClear(x,y,e.x,e.y)));
  return target ? {x:target.x,y:target.y} : null;
}
function survivorFalconDetect(game, weapon, skill, point) {
  if (!survivorFalconAvailable(game) || !point || !Number.isFinite(point.x) || !Number.isFinite(point.y) ||
      Math.hypot(point.x-game.player.x,point.y-game.player.y)>weapon.reach(game) ||
      (game.walk?.lineClear && !game.walk.lineClear(game.player.x,game.player.y,point.x,point.y))) return false;
  const half = (skill.area+.5) * 32 * survivorAreaScale(game, skill);
  let revealed = false;
  for (const enemy of game.enemies ?? []) {
    if (enemy.dead || enemy.removed || enemy.def?.boss || enemy.def?.t3 ||
        enemy.survivorConcealOwnsHidden !== true || !(enemy.survivorConcealedUntil > game.time) ||
        Math.abs(enemy.x-point.x)>half || Math.abs(enemy.y-point.y)>half) continue;
    if (enemy.hiddenUntil === enemy.survivorConcealedUntil) enemy.hiddenUntil = 0;
    enemy.survivorConcealedUntil = 0;
    enemy.survivorConcealOwnsHidden = false;
    revealed = true;
  }
  return revealed;
}
function survivorFalconAvailable(game) {
  const loadout = game.loadout;
  // Existing builds that learned Blitz Beat already satisfy its Falconry prerequisite.
  return game.stats.ext?.renewalFalconry || (loadout?.survivorAttackRanks?.blitz_beat ?? 0) > 0 ||
    loadout?.learned?.includes("blitz_beat");
}

// rAthena 1c330583, skill.cpp 1344-1378 and 1467-1495, battle.cpp 7116 and 7746.
// Solo companions use their learned strikes, without taking a separate player action.
function survivorCompanionStrike(game,enemy,id,rank){
  const skill=survivorRenewal[id];
  if(!skill||!(rank>0))return false;
  const weapon={id,survivorEquipmentProcRank:rank,survivorElementalProc:true,element:"neutral",mod:()=>({dmg:0,hit:{}})};
  game.schedule(0,()=>{
    if(game.state==="over"||game.player.dead||enemy.dead||enemy.removed||enemy.hp<=0||enemy.hiddenUntil>game.time)return;
    if(!skill.upper){survivorRenewalAttack(game,weapon,skill,{e:enemy});return}
    const radius=survivorRenewalValue(skill.area,rank)*32*survivorAreaScale(game,weapon);
    const targets=radius?game.enemiesInRadius(enemy.x,enemy.y,radius):[enemy];
    upperStrike(game,weapon,skill,rank,targets,enemy,radius,enemy);
  });
  return true;
}
function survivorBlitzBeatProc(game, enemy, hit, damage, random) {
  if (damage <= 0 || enemy.hp <= 0 || enemy.dead || enemy.removed || game.player.dead ||
      hit.src !== game.basicAttack || hit.src !== game.weaponBasic || hit.part ||
      hit.final || hit.survivorSecondary || hit.survivorEquipmentProc || hit.survivorFireExtra) return false;
  const ctx=game.stats.ext?.renewalLoadout,ranks=ctx?.upperRanks;
  const elemental=game.stats.ext?.upper?.elemental;
  if(elemental&&!elemental.guard&&(elemental.size===3||elemental.high)&&random()<(elemental.high?.07:.25)){
    const id=({fire:"firebolt",water:"coldbolt",wind:"lightning",earth:"earth_spike",poison:"ro_so_poison_buster"})[elemental.element];
    const rank=elemental.high?Math.max(1,ranks?.[id]??game.loadout?.survivorAttackRanks?.[id]??0):5;
    return survivorCompanionStrike(game,enemy,id,rank);
  }
  const bow = ctx?.weaponType === "Bow" || game.loadout?.weapon?.wtype === "활";
  const learned = game.loadout?.survivorAttackRanks?.blitz_beat ??
    (game.loadout?.learned?.includes("blitz_beat") ? 1 : 0);
  // Honor the per-job attack switches just like Blitz Beat. A legacy loadout
  // with no selection map may still have the learned ranks in its raw tree.
  const enabled=game.loadout?.survivorAttackRanks??ranks;
  const wolf=enabled?.ro_ra_wugstrike,hawk=enabled?.ro_wh_hawkrush;
  if(!wolf&&!hawk&&(!bow||!learned))return false;
  const threshold = Math.floor(Math.max(0, game.stats.luk ?? 0) * 10 / 3) + 1;
  let triggered=false;
  if(bow&&learned>0&&survivorFalconAvailable(game)&&Math.floor(random()*1000)<=threshold){
    const ranger=["ranger","windhawk"].includes(ctx?.upperJob);
    const rank=Math.min(5,learned,ranger?5:Math.max(1,Math.ceil((game.charExp?.jobLevel??1)/10)));
    const weapon={id:"blitz_beat",mod:()=>({dmg:0,hit:{}})};
    game.schedule(0,()=>{
      if(!game.player.dead&&game.state!=="over")survivorBlitzBeat(game,weapon,survivorRenewal.blitz_beat,enemy,rank,true);
    });
    triggered=true;
  }
  const both=hawk||learned>0&&survivorFalconAvailable(game);
  if(wolf&&Math.floor(random()*1000)<=Math.floor(threshold/(both?3:1)))
    triggered=survivorCompanionStrike(game,enemy,"ro_ra_wugstrike",wolf)||triggered;
  if(hawk&&bow){
    const base=Math.floor(Math.max(0,ctx.traitValues?.CON??0)*10/3)+1;
    const nature=ranks?.ro_wh_naturefriendly??game.stats.ext?.upper?.hawkNature??0;
    if(Math.floor(random()*1000)<=base+Math.floor(base*nature/5))
      triggered=survivorCompanionStrike(game,enemy,"ro_wh_hawkrush",hawk)||triggered;
  }
  return triggered;
}

function survivorBlitzBeat(game, weapon, skill, target, rank, automatic = false) {
  if (!survivorFalconAvailable(game) || !target || target.dead || target.removed ||
      target.hiddenUntil > game.time || !survivorSuitonCanPlace(game, target, automatic ? Infinity : weapon.reach(game))) return false;
  const {x, y} = target;
  const half = (skill.area + .5) * 32 * survivorAreaScale(game, skill);
  const count = survivorRenewalValue(skill.hits, rank);
  const {agi, dex, ext} = game.stats;
  const base = rank * 20 + (ext?.renewalSteelCrowDamage ?? 0) +
    2 * Math.floor((agi ?? 0) / 2) + 2 * Math.floor((dex ?? 0) / 10);
  const mod = weapon.mod(game);
  const damage = Math.round(base * count * (1 + mod.dmg));
  const targets = new Set([target, ...game.enemiesInRadius(x, y, Math.SQRT2 * half)]);
  for (const enemy of targets) {
    if (enemy.dead || enemy.removed || enemy.hiddenUntil > game.time ||
        Math.abs(enemy.x - x) > half || Math.abs(enemy.y - y) > half) continue;
    survivorDisplaySplitHit(game, count, () => game.damageEnemy(enemy, damage,
      {...mod.hit, src: weapon.id, part: automatic ? "自動獵鷹突擊" : "獵鷹突擊", element: "neutral", fromX: x, fromY: y}));
  }
  if (game.fxRoom?.()) survivorNativeBlitzFx(game, target);
  return true;
}

// Explicit externally granted spirit state; learning a skill never grants a link.
function survivorAdvancedAdrenalineReady(game){
  const c=game.stats.ext?.renewalLoadout;
  return survivorSpiritActive(game,"ro_sl_blacksmith")&&!!c?.mainWeapon&&c.complete&&!c.dualWield&&
    ["Fist","Dagger","1hSword","2hSword","1hSpear","2hSpear","1hAxe","2hAxe","Mace","2hMace","Staff","2hStaff","Knuckle","Musical","Whip","Book","Katar"].includes(c.weaponType)&&
    !survivorBuffBlocksRefresh(game,"ro_bs_adrenaline2")&&
    !(game.survivorRenewalBuffs?.get("ro_bs_adrenaline")?.until>game.time);
}
function survivorSpiritActive(game, id) {
  return game.survivorSpirit?.id === id && game.survivorSpirit.until > game.time;
}
function survivorGrantSpirit(game, id, duration) {
  if (survivorRenewal[id]?.key?.startsWith("SL_") !== true ||
      !id.startsWith("ro_sl_") || !Number.isFinite(duration) || duration <= 0) return false;
  game.survivorSpirit = {id, until:game.time+duration};
  return true;
}
function survivorBeastStrafingReady(game) {
  return game.stats.ext?.renewalLoadout?.weaponType === "Bow" || game.loadout?.weapon?.wtype === "활";
}
function survivorBeastStrafingTarget(game, weapon, target) {
  return survivorBeastStrafingReady(game) && !!target && !target.dead && !target.removed &&
    !(target.hiddenUntil > game.time) &&
    ["Brute","Insect","Player_Doram"].includes(survivorOriginalMonster(target)?.Race) &&
    survivorSuitonCanPlace(game,target,weapon.reach(game));
}
function survivorBeastStrafing(game, weapon, target) {
  if (!weapon.survivorExtraTarget) {
    if (!survivorBeastStrafingTarget(game,weapon,target)) return false;
  }
  const mod=weapon.mod(game);
  const numbers=new WeakMap();
  const ratio=(50+8*Math.max(0,game.stats.str??0))/100;
  const damage=Math.round(Math.max(1,game.stats.atkRanged??game.stats.atk)*ratio*(1+mod.dmg));
  for(let i=0;i<2&&!target.dead&&!target.removed;i++)game.damageEnemy(target,damage,{...mod.hit,survivorNumbers:numbers,survivorSimultaneous:true,survivorNumberWait:.24,src:"beast_strafing",
    part:"技能",element:survivorEndowedWeaponElement(game,weapon.element),survivorAttackKind:"weapon",
    survivorWeaponRange:"ranged",...survivorWeaponSkillComponents(game,Math.max(1,game.stats.atkRanged??game.stats.atk),true),
    fromX:game.player.x,fromY:game.player.y});
  coffeePlayImpact(game,target,"str_dkhit");
  return true;
}
function survivorEsRatio(id,rank,level,size){
  if(id==="estin")return size==="small"||size===0?1+.1*rank:.01;
  if(id==="estun")return 1+.05*rank;
  return (.4+Math.max(1,level)/100);
}
function survivorEsAttack(game,weapon,skill,target,rank){
  if(!target||target.dead||target.removed||target.hiddenUntil>game.time)return false;
  const size=String(survivorOriginalMonster(target)?.Size??target.def?.size??"").toLowerCase();
  const normalized=["0","1","2"].includes(size)?["small","medium","large"][Number(size)]:size;
  const level=game.charExp?.level??game.stats.ext?.renewalLoadout?.level??1;
  const ratio=survivorEsRatio(weapon.id,rank,level,normalized);
  const mod=weapon.mod(game);
  const element=game.survivorMildWind??"neutral";
  const hit={...mod.hit,src:weapon.id,part:"技能",element,survivorAttackKind:"magic",fromX:game.player.x,fromY:game.player.y};
  if(weapon.id==="estin")hit.knock=64;
  if(weapon.id==="estun"&&normalized==="medium"&&!survivorEnemyStatusImmune(target)){hit.stun=1.5;hit.stunChance=(30+10*rank)/100;}
  const hits=weapon.id==="esma"?rank:1;
  Object.assign(hit,survivorMagicComponents(ratio,mod.dmg,hits));
  survivorDisplaySplitHit(game,hits,()=>game.damageEnemy(target,Math.round(Math.max(1,game.stats.matk)*ratio*hits*(1+(mod.dmg??0))),hit));
  coffeePlayImpact(game,target,survivorSkillFx[element]??"str_dkhit");
  return true;
}
const survivorKickStances=Object.freeze({tornado_kick:["ro_tk_readystorm",.15],heel_drop:["ro_tk_readydown",.15],roundhouse:["ro_tk_readyturn",.15],counter_kick:["ro_tk_readycounter",.20]});
function survivorTumbleBlock(game,eligible,random=Math.random){
  if(!eligible||!game.survivorTumble||random()>=.2)return false;
  game.survivorTumbleUntil=game.time+Math.max(.1,(2000-4*(game.stats.agi??0)-2*(game.stats.dex??0))/1000);
  return true;
}
function survivorJumpKickRatio(game,rank){
  return game.survivorTumbleUntil>game.time?4*(game.charExp?.level??game.stats.ext?.renewalLoadout?.level??1):30+10*rank;
}
// Renewal SC_RUN -> SC_SPURT. A stationary auto-cast alone is not a stop.
function survivorSprintStop(game,moving){
  const speed=game.buffs?.get("speed");
  if(speed?.skill!=="sprint"||speed.until<=game.time||game.time>speed.until-speed.total+1)return false;
  const level=game.loadout?.survivorSupportRanks?.sprint??game.skillLevel?.("sprint")??0;
  const bare=stats=>stats.ext?.renewalLoadout?.weaponType==="Fist"&&!stats.ext.renewalLoadout.dualWield;
  if(level<7||!bare(game.stats))return false;
  if(moving){
    speed.sprintStart??={x:game.player.x,y:game.player.y};
    return false;
  }
  const start=speed.sprintStart;
  if(!start||start.x===game.player.x&&start.y===game.player.y)return false;
  game.buffs.delete("speed");
  const seconds=survivorRenewalValue(survivorRenewal.sprint.duration2,level)/1000;
  survivorSetRenewalBuff(game,"sprint",seconds,stats=>{if(bare(stats))stats.str+=10;});
  return true;
}
function survivorKihopMultiplier(game,hit){
  return !hit.final&&!hit.survivorFireExtra&&(hit.survivorAttackKind==="weapon"||hit.survivorCritical!==undefined)?1+.2*(game.stats.ext?.renewalKihop??0):1;
}
function survivorJumpKick(game,weapon,target,rank){
  if(!target||target.dead||target.removed||target.hiddenUntil>game.time)return false;
  const {player,walk,bounds}=game;
  const dx=target.x-player.x,dy=target.y-player.y,len=Math.hypot(dx,dy);
  if(!weapon.survivorExtraTarget&&len>weapon.reach(game))return false;
  const distance=weapon.survivorExtraTarget?0:Math.max(0,len-24);
  const x=player.x+(len?dx/len*distance:0),y=player.y+(len?dy/len*distance:0);
  if(!weapon.survivorExtraTarget&&bounds&&(x<bounds.x0||x>bounds.x1||y<bounds.y0||y>bounds.y1))return false;
  if(!weapon.survivorExtraTarget&&walk&&(!walk.walkable(x,y)||!walk.lineClear(player.x,player.y,x,y)))return false;
  if(!weapon.survivorExtraTarget&&!survivorSkillLandingSafe(game,x,y))return false;
  // Check the final gap before moving or consuming Tumbling, even at melee range.
  if(walk?.lineClear&&!walk.lineClear(x,y,target.x,target.y))return false;
  const ratio=weapon.survivorJumpKickRatioOverride??survivorJumpKickRatio(game,rank),mod=weapon.mod(game);
  if(!weapon.survivorExtraTarget){game.survivorTumbleUntil=0;Object.assign(player,{x,y});}
  survivorDisplaySplitHit(game,3,()=>game.damageEnemy(target,Math.round(game.stats.atk*ratio/100*(1+(mod.dmg??0))),{...mod.hit,src:weapon.id,element:survivorEndowedWeaponElement(game,weapon.element),part:"技能",survivorAttackKind:"weapon",survivorWeaponRange:"melee",...survivorWeaponSkillComponents(game,game.stats.atk),fromX:x,fromY:y}));
  coffeePlayImpact(game,target,"str_dkhit");return true;
}
function survivorKickReady(game,id){return game.survivorKickCombo?.id===id&&game.survivorKickCombo.until>game.time;}
function survivorKickProc(game,enemy,hit,damage,random=Math.random){
  if(damage<=0||!hit.src||hit.src!==game.basicAttack||hit.src!==game.weaponBasic||hit.part||hit.final||hit.survivorFireExtra||hit.survivorEquipmentProc||game.player?.dead)return false;
  if(game.survivorKickCombo?.until>game.time)return false;
  for(const [id,[stance,chance]] of Object.entries(survivorKickStances)){
    if(!game.survivorKickStances?.includes(stance)||!game.weapons?.some(w=>w.id===id)||random()>=chance)continue;
    const seconds=Math.max(.1,(2000-4*(game.stats.agi??0)-2*(game.stats.dex??0))/1000);
    game.survivorKickCombo={id,until:game.time+seconds,target:enemy};return true;
  }
  return false;
}
function survivorKickTarget(game,weapon){
  const target=survivorKickReady(game,weapon.id)?game.survivorKickCombo.target:null;
  const valid=e=>e&&!e.dead&&!e.removed&&!(e.hiddenUntil>game.time)&&Math.hypot(e.x-game.player.x,e.y-game.player.y)<=weapon.reach(game);
  return valid(target)?target:game.priorityEnemies(10,weapon.reach(game)).find(valid);
}
function survivorKickAttack(game,weapon,skill,target,rank){
  if(!target||target.dead||target.removed)return false;
  if(game.survivorKickCombo?.id===weapon.id)game.survivorKickCombo=null;
  const mod=weapon.mod(game),element=survivorEndowedWeaponElement(game,weapon.element);
  const hit={...mod.hit,src:weapon.id,part:"技能",element,survivorAttackKind:"weapon",fromX:game.player.x,fromY:game.player.y};
  const fist=!game.loadout?.weapon||game.stats.ext?.renewalLoadout?.weaponType==="Fist";
  const base=Math.max(1,game.stats.atk),extra=fist?10*(game.skillLevel?.("sprint")??0):0;
  Object.assign(hit,{survivorWeaponRange:"melee",...(!extra?survivorWeaponSkillComponents(game,base):{})});
  const damage=Math.round((base*survivorRenewalValue(skill.ratio,rank)/100+extra)*(1+(mod.dmg??0)));
  const {x,y}=game.player;
  const half=(survivorRenewalValue(skill.area,rank)+.5) * 32 * survivorAreaScale(game, skill);
  const enemies=weapon.id==="tornado_kick"
    ? game.enemiesInRadius(x,y,Math.SQRT2*half).filter(enemy=>
      !enemy.dead&&!enemy.removed&&!(enemy.hiddenUntil>game.time)&&
      Math.abs(enemy.x-x)<=half&&Math.abs(enemy.y-y)<=half&&
      (!game.walk?.lineClear||game.walk.lineClear(x,y,enemy.x,enemy.y)))
    : [target];
  for(const enemy of enemies){
    const flags=weapon.id==="heel_drop"&&!survivorEnemyStatusImmune(enemy)?{stun:skill.duration2/1000,stunChance:1}:{};
    survivorDisplaySplitHit(game,3,()=>game.damageEnemy(enemy,damage,{...hit,...flags}));
    coffeePlayImpact(game,enemy,"str_dkhit");
  }
  if(weapon.id==="roundhouse"){
    const half=(skill.area+.5) * 32 * survivorAreaScale(game, skill);
    for(const enemy of game.enemiesInRadius(target.x,target.y,Math.SQRT2*half)){
      if(enemy===target||enemy.dead||enemy.removed||survivorEnemyStatusImmune(enemy)||enemy.hiddenUntil>game.time||
        Math.abs(enemy.x-target.x)>half||Math.abs(enemy.y-target.y)>half)continue;
      game.applyStatus?.(enemy,{src:weapon.id,knock:skill.knock*32,fromX:game.player.x,fromY:game.player.y,
        stun:skill.duration/1000,stunChance:1});
      enemy.survivorNoActionUntil=Math.max(enemy.survivorNoActionUntil??0,game.time+skill.duration2/1000);
    }
  }
  return true;
}
function survivorWarmthTargets(game,id){
  const {x,y}=game.player,half=48*survivorAreaScale(game,id);
  return game.enemiesInRadius(x,y,Math.SQRT2*half).filter(e=>!e.dead&&!e.removed&&!(e.hiddenUntil>game.time)&&Math.abs(e.x-x)<=half&&Math.abs(e.y-y)<=half);
}
function survivorWarmthReady(game,id){
  return !(game.survivorWarmth?.until>game.time)||game.survivorWarmth.id===id;
}
function survivorWarmthAttack(game,weapon,skill,rank){
  if(!survivorWarmthReady(game,weapon.id))return false;
  const enemies=survivorWarmthTargets(game,weapon.id);
  if(!enemies.length)return false;
  if(!(game.survivorWarmth?.until>game.time)){
    const duration=survivorRenewalValue(skill.duration,rank)/1000;
    game.survivorWarmth={id:weapon.id,until:game.time+duration};
    const aura=game.survivorWarmth;
    if(game.fxRoom?.()&&re.strs?.has("str_firehit"))survivorFieldLoop(game,game.player,"str_firehit",duration,()=>game.survivorWarmth===aura,true,.65*survivorAreaScale(game,weapon));
    game.addBuff?.("ro_"+weapon.id,1,duration,weapon.id);
  }
  const mod=weapon.mod(game),element=survivorEndowedWeaponElement(game,weapon.element);
  const damage=Math.round(Math.max(1,game.stats.atk)*(1+(mod.dmg??0)));
  for(const enemy of enemies){
    const boss=enemy.def?.boss||enemy.def?.t3;
    game.damageEnemy(enemy,damage,{...mod.hit,src:weapon.id,part:"技能",element,survivorAttackKind:"weapon",survivorWeaponRange:"melee",...survivorWeaponSkillComponents(game,Math.max(1,game.stats.atk)),fromX:game.player.x,fromY:game.player.y,...(boss?{}:{knock:64})});
    coffeePlayImpact(game,enemy,"str_dkhit");
  }
  return true;
}
function survivorTurnUndeadTarget(game,enemy){
  if(!enemy||enemy.dead||enemy.removed||enemy.hiddenUntil>game.time||!(enemy.hp>0))return false;
  const original=survivorOriginalMonster(enemy);
  if(!original)return !!enemy.def?.undead;
  const effective=survivorEnemyElementOverride(game,enemy,original)??original;
  return original.Race==="Undead"||effective.Element==="Undead";
}
function survivorTurnUndeadChance(rank,level,int,luk,hp,maxHp){
  if(!(maxHp>0))return 0;
  return Math.max(0,Math.min(700,10*rank+luk+int+level+300-Math.floor(300*Math.max(0,Math.min(hp,maxHp))/maxHp)))/1000;
}
function survivorTurnUndead(game,weapon,enemy,rank,random=Math.random){
  if(!survivorTurnUndeadTarget(game,enemy))return false;
  const stats=game.stats,original=survivorOriginalMonster(enemy);
  const immune=enemy.def?.boss||enemy.def?.t3||original?.Modes?.StatusImmune||original?.Modes?.Mvp;
  const chance=survivorTurnUndeadChance(rank,game.charExp?.level??1,stats.int??0,stats.luk??0,enemy.hp,enemy.maxHp);
  if(!immune&&random()<chance)game.damageEnemy(enemy,enemy.hp,{src:weapon.id,element:"holy",final:true});
  else game.damageEnemy(enemy,Math.max(0,stats.matk??0)*rank,{src:weapon.id,element:"holy",ignoreDefense:true,...survivorMagicComponents(rank)});
  if(game.fxRoom?.())coffeePlayImpact(game,enemy,"str_holyhit");
  return true;
}
// Validate both the path and the final cell before charging or dealing damage.
// Smart movement and instant skill relocation share the same warning margin.
function survivorAvoidWarnings(game){
  if(!game.survivorBossWarnings?.size||game.deterministic)return false;
  const mode=game.towerRun?.mode??survivorUi?.preferences?.mode;
  return mode==="hunt"||mode==="smart";
}
function survivorSkillLandingSafe(game,x,y){
  return !survivorAvoidWarnings(game)||soloWarningClear(game,x,y);
}
function survivorDashLanding(game,target,reach,across=false,gap=32){
  const p=game.player,w=game.walk,b=game.bounds;
  if(!target||target.dead||target.removed||target.hiddenUntil>game.time)return null;
  const dx=target.x-p.x,dy=target.y-p.y,len=Math.hypot(dx,dy);
  if(!Number.isFinite(len)||len>reach||across&&!len)return null;
  const distance=across?len+32:Math.max(0,len-gap);
  const x=p.x+(len?dx*distance/len:0),y=p.y+(len?dy*distance/len:0);
  if(b&&(x<b.x0||x>b.x1||y<b.y0||y>b.y1))return null;
  if(w?.lineClear&&(!w.lineClear(p.x,p.y,target.x,target.y)||!w.lineClear(p.x,p.y,x,y)))return null;
  if(w?.walkable&&!w.walkable(x,y))return null;
  return survivorSkillLandingSafe(game,x,y)?{x,y}:null;
}
function survivorInvestigate(game,weapon,target,rank){
  if(!target||target.dead||target.removed||target.hiddenUntil>game.time||Math.hypot(target.x-game.player.x,target.y-game.player.y)>64)return false;
  const mod=weapon.mod(game),original=survivorOriginalMonster(target);
  const effective=original?(survivorEnemyElementOverride(game,target,original)??original):null;
  const element=survivorEndowedWeaponElement(game,weapon.element);
  const rate=effective?survivorOutgoingRate(game,renewalCanonicalElement(element),effective,target):100;
  const locked=survivorBladeStopActive(game)&&game.survivorBladeStop.enemy===target;
  const defender=survivorEffectiveMonster(game,target);
  const neutralRate=effective?survivorOutgoingRate(game,"Neutral",effective):100;
  const weaponDamage=Math.max(0,game.stats.atk)*rank*Math.max(0,rate??100)/100;
  const piercingDamage=Math.trunc((defender?.hardDef??0)*rank/2);
  const damage=Math.round(Math.max(0,weaponDamage+piercingDamage)*Math.max(0,neutralRate??100)/100*(1+(mod.dmg??0))*(locked?1.5:1));
  if(locked)survivorBladeStopRelease(game);
  if(damage>0)game.damageEnemy(target,damage,{...mod.hit,src:weapon.id,part:"技能",element:"neutral",survivorSwitchedElement:true,survivorIgnoreElement:true,survivorAttackKind:"weapon",ignoreDefense:true,survivorWeaponRange:"melee"});
  if(game.fxRoom?.())coffeePlayImpact(game,target,"str_dkhit");
  return true;
}
function survivorKiExplosion(game,weapon,target,random=Math.random){
  if(!target||target.dead||target.removed||target.hiddenUntil>game.time||!(game.hp>200))return false;
  const mod=weapon.mod(game);
  game.hp-=200;
  const dealt=game.damageEnemy(target,Math.round(game.stats.atk*8*(1+(mod.dmg??0))),{...mod.hit,src:weapon.id,part:"技能",element:survivorEndowedWeaponElement(game,weapon.element),survivorAttackKind:"weapon",survivorWeaponRange:"melee",...survivorWeaponSkillComponents(game,game.stats.atk)});
  if(dealt>0){
    const half=32*survivorAreaScale(game,weapon);
    for(const e of game.enemiesInRadius(target.x,target.y,Math.SQRT2*half)){
      if(e===target||e.dead||e.removed||survivorEnemyStatusImmune(e)||Math.abs(e.x-target.x)>half||Math.abs(e.y-target.y)>half)continue;
      game.applyStatus(e,{src:weapon.id,knock:160,fromX:game.player.x,fromY:game.player.y,...(random()<.7?{stun:4.5,stunChance:1}:{})});
    }
  }
  if(game.fxRoom?.())coffeePlayImpact(game,target,"str_dkhit");
  return true;
}
// User-approved ROCalculator ZERO ratios; Asura SP term and cap from 1c330583 asurastrike.cpp. Source timing remains pinned Renewal.
function survivorMonkPriestAttack(game,weapon,skill,target,rank){
  const id=weapon.id, mod=weapon.mod(game), player=game.player;
  if(!target||target.dead||target.removed||target.hiddenUntil>game.time)return false;
  const atk=Math.max(1,game.stats.atk??1), matk=Math.max(1,game.stats.matk??1);
  const boost=1+(mod.dmg??0), spirit=survivorSpiritDamageMultiplier(game,id);
  const fist=game.stats.ext?.renewalLoadout?.weaponType==="Knuckle";
  const element=survivorEndowedWeaponElement(game,weapon.element);
  const hit={...mod.hit,...(["chain_combo","combo_finish","finger_offensive"].includes(id)?survivorWeaponSkillComponents(game,atk):{}),src:id,part:"技能",element,survivorAttackKind:"weapon",fromX:player.x,fromY:player.y};
  const deal=(enemy,amount,count=1,flags={})=>{
    if(enemy.dead||enemy.removed||enemy.hiddenUntil>game.time)return;
    survivorDisplaySplitHit(game,count,()=>game.damageEnemy(enemy,Math.round(amount*boost),{...hit,...flags}));
    coffeePlayImpact(game,enemy,survivorRenewalImpactFx[id]??"str_dkhit");
  };
  if(id==="chain_combo")deal(target,atk*(250+50*rank)/100*(fist?2:1)*spirit,fist?6:4);
  else if(id==="combo_finish")deal(target,atk*(450+230*rank+5*(game.stats.str??0))/100*spirit);
  else if(id==="finger_offensive")deal(target,atk*(900+300*rank)/100,5);
  else if(id==="asura_strike")deal(target,atk*Math.min(500000,800+10*(game.sp??survivorDamageSp.inquisitor))/100+250+150*rank,1,{element:"neutral",ignoreDefense:true,ignoreFlee:true});
  else {
    const {x,y}=target, duration=survivorRenewalValue(skill.duration,rank)/1000;
    if(game.fxRoom?.()&&re.strs?.has("str_holyhit"))survivorFieldLoop(game,{x,y},"str_holyhit",duration,undefined,false,survivorAreaScale(game,weapon));
    // Three-second pulses; learned rank controls hits per pulse.
    const pulse=()=>{
      for(const enemy of new Set(game.enemiesInRadius(x,y,112*survivorAreaScale(game,weapon)))){
        const original=survivorOriginalMonster(enemy),race=String(original?.Race??enemy.def?.race??"").toLowerCase();
        const property=String(original?.Element??enemy.def?.element??"").toLowerCase();
        const bonus=enemy.def?.undead||race==="demon"||property==="dark"||property==="undead";
        deal(enemy,matk*rank*(bonus?1.3:1),rank,{element:"holy",...survivorMagicComponents(bonus?1.3:1,mod.dmg,rank)});
      }
    };
    pulse();
    for(let t=3;t<duration;t+=3)game.schedule(t,pulse);
  }
  return true;
}

// Pinned learned duration/ratio; field radius and pulse cadence are solo adaptations.
function survivorPoisonFireField(game,weapon,skill,target,rank){
  if(!target||!Number.isFinite(target.x)||!Number.isFinite(target.y))return false;
  const id=weapon.id, poison=id==="venom_dust", {x,y}=target;
  if(!survivorImpactClear(game,game.player.x,game.player.y,x,y))return false;
  const end=game.time+survivorRenewalValue(skill.duration,rank)/1000;
  const radius=(poison?48:80)*survivorAreaScale(game,weapon), interval=1;
  const fields=game.survivorPoisonFireFields??=new Map();
  const key=Symbol(id);
  const poisoned=poison?new WeakMap():null;
  const field={x,y,end};fields.set(key,field);
  survivorFieldLoop(game,field,poison?"str_venomsplasher":"str_firewall1",end-game.time,
    ()=>game.survivorPoisonFireFields?.get(key)===field,false,survivorAreaScale(game,weapon));
  let nextPulseAt=game.time;
  const pulse=()=>{
    if(fields.get(key)!==field)return;
    if(game.time>=end-1e-8){fields.delete(key);return;}
    const mod=weapon.mod(game);
    for(const enemy of new Set(game.enemiesInRadius(x,y,radius))){
      if(enemy.dead||enemy.removed||enemy.hiddenUntil>game.time||Math.hypot(enemy.x-x,enemy.y-y)>radius||!survivorImpactClear(game,x,y,enemy.x,enemy.y))continue;
      if(poison){
        if(enemy.def?.t3)continue;
        survivorEnvenomPoison(game,enemy,rank,()=>0,{field:poisoned,chance:1,duration:survivorRenewalValue(skill.duration2,rank)/1000,source:id});
      }else{
        const damage=Math.round(Math.max(1,game.stats.atk)*survivorRenewalValue(skill.ratio,rank)/100*survivorSpiritDamageMultiplier(game,id)*(1+(mod.dmg??0)));
        game.damageEnemy(enemy,damage,{...mod.hit,src:id,element:"fire",part:"技能",survivorAttackKind:"weapon",fromX:x,fromY:y});
        coffeePlayImpact(game,enemy,"str_firehit");
      }
    }
    // Keep pulses on the original timeline so frame rounding cannot shorten the field.
    nextPulseAt+=interval;
    game.schedule(Math.max(0,Math.min(nextPulseAt,end)-game.time),pulse);
  };
  pulse();
  return true;
}

// Pass actual hits separately from visual splits so MDEF applies per hit.
function survivorMagicComponents(ratio,damageBonus=0,hits=1){
  return {survivorAttackKind:"magic",survivorTaiwanRatio:ratio,survivorRunDamageRate:1+damageBonus,survivorTaiwanHits:hits};
}
function survivorWeaponSkillComponents(game,base,ranged=false){
  const ext=game.stats.ext,front=ext?.renewalFrontAtk?.[ranged?"ranged":"melee"];
  const ctx=ext?.renewalLoadout;
  if(!Number.isFinite(base)||base<=0||!Number.isFinite(front)||front<0||front>base||!ctx?.complete)return {};
  const offhand=ctx.dualWield?ctx.offhandSkillAtk:0;
  if(!Number.isFinite(offhand)||offhand<0||offhand>base-front)return {};
  return {survivorWeaponFrontShare:front/base,survivorWeaponBaseAtk:base,...(ctx.dualWield?{survivorSkillOffhandAtk:offhand}:{})};
}
// Renewal battle.cpp HW_MAGICCRASHER adds a MATK roll before weapon
// modifiers. Never send this component through the target magic pipeline.
function survivorCrasherMatk(game){
  const stats=game.stats,ctx=stats.ext?.renewalLoadout;
  if(!ctx?.complete)return Math.max(0,stats.matk??0);
  const equipped=ctx.mainWeapon;
  const gear=equipped&&renewalEquippedWeaponStats(survivorWeaponRecords.get(equipped.itemId),equipped);
  const roll=gear&&twWeaponMatk({base:gear.itemMatk,level:gear.weaponLevel,refineMatk:gear.refineMatk,overrefine:gear.overrefine,maximize:capsuleMaxMatk(game),roll:ge(),overroll:ge()});
  const base=twStatusMatk(ctx.level,stats)+(ctx.traits?.matk??0)+(roll?.damage??0);
  const flat=Math.floor(base*(1+.05*(stats.ext.magicPower??0)))+(ctx.otherMatk??0)+(stats.ext.upperMatk??0)+(stats.ext.impositio??0)+(stats.ext.volcanoAtk??0);
  return Math.max(0,Math.floor(flat*(100+(ctx.damageRates?.matkRate??0))/100));
}
function survivorRenewalAttack(game, weapon, skill, aim, pierceCast) {
  const rank = weapon.survivorEquipmentProcRank ?? survivorBaseSkillRank(game, weapon);
  const target = aim?.e;
  if (weapon.id==="demonstration"||weapon.id==="venom_dust") return survivorPoisonFireField(game,weapon,skill,target,rank);
  if (["chain_combo","combo_finish","finger_offensive","asura_strike","magnus_exorcismus"].includes(weapon.id)) return survivorMonkPriestAttack(game,weapon,skill,target,rank);
  if (weapon.id === "abracadabra") {
    const options = survivorAbracadabraOptions(game, rank);
    if (!options.length) return false;
    const {spell, aim: spellAim} = options[Math.floor(ge() * options.length)];
    return spell.fire(game, spellAim);
  }
  if(weapon.id==="ro_mo_balkyoung")return survivorKiExplosion(game,weapon,target);
  if(weapon.id==="ro_mo_investigate")return survivorInvestigate(game,weapon,target,rank);
  if(weapon.id==="ro_pr_turnundead")return survivorTurnUndead(game,weapon,target,rank);
  if(skill.key==="SN_FALCONASSAULT"){
    if(!target||!survivorFalconAvailable(game))return false;
    const base=100+(game.stats.ext.renewalSteelCrowDamage??0)+2*Math.floor(game.stats.agi/2)+2*Math.floor(game.stats.dex/10);
    game.damageEnemy(target,Math.round(base*5*(1.5+.7*rank)*(1+weapon.mod(game).dmg)),{src:weapon.id,part:"獵鷹突擊",element:"neutral",fromX:game.player.x,fromY:game.player.y});
    if(game.fxRoom?.())survivorNativeBlitzFx(game,target);
    return true;
  }
  if (weapon.id === "blitz_beat") return survivorBlitzBeat(game, weapon, skill, target, rank);
  if (weapon.id === "beast_strafing") return survivorBeastStrafing(game,weapon,target);
  if (["estin","estun","esma"].includes(weapon.id)) return survivorEsAttack(game,weapon,skill,target,rank);
  if(skill.behavior==="celestialWarmth")return survivorWarmthAttack(game,weapon,skill,rank);
  if(weapon.id==="ro_tk_jumpkick")return survivorJumpKick(game,weapon,target,rank);
  if(Object.hasOwn(survivorKickStances,weapon.id))return survivorKickAttack(game,weapon,skill,target,rank);
  const centered = skill.target === "Self";
  if(skill.key?.startsWith("SJ_")&&!survivorEmperorReady(game,skill.key))return false;
  if (!target && !centered) return false;
  if (["ninjaIceMeteor", "ninjaLightning", "ninjaWindLine"].includes(skill.behavior)) {
    return survivorNinjaAreaAttack(game, weapon, skill, target, rank);
  }
  if (weapon.id === "ro_nj_tatamigaeshi") return survivorTatamiAttack(game, weapon, skill, rank);
  if (weapon.id === "ro_am_spheremine") return survivorSphereMine(game,weapon,skill,target,rank);
  if (weapon.id === "ro_nj_zenynage") return survivorThrowZeny(game, weapon, skill, target, rank);
  if (weapon.id === "ro_nj_kasumikiri") return survivorVanishingSlash(game, weapon, skill, target, rank);
  if (skill.trap) return survivorPlaceHunterTrap(game, weapon, skill, target, rank);
  if (weapon.id === "brandish_spear") return survivorBrandishAttack(game, weapon, skill, target, rank);
  if (weapon.id === "grand_cross") return survivorGrandCross(game, weapon, skill, rank);
  if (weapon.id === "shield_charge" && (!game.loadout?.shield ||
      Math.hypot(target.x - game.player.x, target.y - game.player.y) > skill.range * 32)) return false;
  if (weapon.id === "desperado") return survivorDesperado(game, weapon, skill, rank);
  if (weapon.id === "ground_drift") return survivorGroundDrift(game, weapon, skill, target, rank);
  if (weapon.id === "ro_gs_bullseye") return survivorBullseye(game, weapon, skill, target);
  if (weapon.id === "ro_gs_fling") return survivorFling(game, weapon, skill, target);
  if (weapon.id === "ro_nj_issen") return survivorFinalStrike(game, weapon, target, rank);
  if (weapon.id === "ro_nj_kaensin") return survivorCrimsonFireFormation(game, weapon, skill, rank);
  if (weapon.id === "grimtooth") return survivorGrimtooth(game,weapon,skill,target,rank);
  if (weapon.id === "ro_as_splasher") return survivorVenomSplasher(game,weapon,skill,target,rank);
  if (weapon.id === "ro_wz_waterball") return survivorWaterBallCast(game,weapon,skill,target,rank);
  if (weapon.id === "ro_wz_sightrasher") return survivorSightRasherAttack(game,weapon,skill,rank);
  if (weapon.id === "frost_nova") return survivorFrostNovaAttack(game, weapon, skill, rank);
  if (weapon.id === "earth_spike" || weapon.id === "heavens_drive") return survivorEarthAttack(game, weapon, skill, target, rank);
  if (weapon.id === "fire_pillar") return survivorFirePillarAttack(game, weapon, skill, target, rank);
  if (weapon.id === "meteor_storm") return survivorMeteorStormAttack(game, weapon, skill, target, rank);
  if (weapon.id === "storm_gust") return survivorStormGustAttack(game, weapon, skill, target, rank);
  if (weapon.id === "lord_of_vermilion") return survivorVermilionAttack(game, weapon, skill, target, rank);
  if (skill.behavior === "firewall") return survivorRenewalFirewall(game, weapon, skill, target);
  if ((weapon.id==="charge_attack"||skill.key==="NJ_KIRIKAGE")&&!weapon.survivorExtraTarget) {
    const reach=weapon.reach?.(game)??Math.abs(survivorRenewalValue(skill.range,rank))*32;
    const landing=survivorDashLanding(game,target,reach,false,24);
    if(!landing)return false;
    if(game.walk?.resolveSwept){
      const dx=landing.x-game.player.x,dy=landing.y-game.player.y;
      if((dx||dy)&&survivorMoveSkill(game,dx,dy,Math.hypot(dx,dy))===false)return false;
    }else Object.assign(game.player,landing);
    if(skill.key==="NJ_KIRIKAGE")survivorEndHiding(game);
  }
  if (weapon.id === "back_stab" && !weapon.survivorExtraTarget) {
    if (target.dead || target.removed || target.hiddenUntil > game.time) return false;
    const landing = survivorBackStabLanding(game, target);
    if (!landing) return false;
    Object.assign(game.player, landing);
    survivorEndHiding(game);
  }
  const raidTargets = weapon.id === "raid" ? survivorRaidTargets(game, skill) : null;
  if (raidTargets) {
    if (!raidTargets.length) return false;
    survivorEndHiding(game);
    survivorKrakenRaidProc(game);
  }
  const {x, y} = centered ? game.player : target;
  const area = survivorRenewalValue(skill.area, rank);
  const field = skill.field || skill.target === "Ground";
  const radius = (area ? (area + .5) * 32 : field ? 48 : 0) * survivorAreaScale(game, weapon);
  const mod = weapon.mod(game);
  const suitonBonus = skill.behavior === "ninjaIce" && survivorSuitonAt(game, game.player) ? .02 * rank : 0;
  const ratio = (survivorRenewalValue(skill.ratio, rank, 100) / 100 + suitonBonus)*survivorSpiritDamageMultiplier(game,weapon.id);
  const element = survivorRenewalValue(skill.element, rank, "Weapon");
  const attackElement = element === "Weapon" ? survivorEndowedWeaponElement(game, weapon.element) : String(element).toLowerCase();
  const equippedType=game.stats.ext?.renewalLoadout?.weaponType;
  const signedHits = skill.key==="GS_RAPIDSHOWER"?5:survivorRenewalValue(skill.hits, rank, 1);
  const hits = Math.max(1, Math.abs(signedHits));
  const piercingShot = weapon.id === "ro_gs_piercingshot";
  const weaponAttack = !skill.magic && survivorWeaponAttackKeys.has(skill.key);
  // Preserve the thrown spear's existing ranged treatment, and the pinned
  // melee exception for Shadow Slash whose cast range follows Shadow Jump.
  const range = Math.abs(survivorRenewalValue(skill.range,rank,0));
  const rangedWeapon = skill.key==="KN_SPEARBOOMERANG" || skill.key!=="NJ_KIRIKAGE" && range>=4;
  // Weapon type determines status ATK independently of the skill's reach.
  const dexWeapon = piercingShot || ["Bow","Musical","Whip","Revolver","Rifle","Gatling","Shotgun","Grenade"].includes(game.stats.ext?.renewalLoadout?.weaponType);
  const base = Math.max(1, skill.magic ? game.stats.matk : dexWeapon ? (game.stats.atkRanged ?? game.stats.atk) : game.stats.atk)
    +(skill.key==="HW_MAGICCRASHER"?survivorCrasherMatk(game):0);
  const targets = () => raidTargets ?? (skill.behavior === "spearStab" ? survivorSpearTargets(game, target)
    : radius > 0 ? game.enemiesInRadius(x, y, radius) : target ? [target] : []);
  if (!targets().length && !field) return false;
  let maxRepeats = signedHits<0?1:hits;
  if(skill.key==="RG_BACKSTAP"&&equippedType==="Dagger")maxRepeats=2;
  if(skill.key==="KN_BOWLINGBASH"&&equippedType==="2hSword"){
    const count=targets().filter(e=>!e.dead&&!e.removed&&!(e.hiddenUntil>game.time)).length;
    maxRepeats=count>=4?4:count>=2?3:2;
  }
  if (skill.behavior === "pierce") {
    const size = survivorOriginalMonster(target)?.Size ?? target.def.size;
    const normalized = String(size).toLowerCase();
    maxRepeats = normalized === "large" || normalized === "2" ? 3 : normalized === "medium" || normalized === "1" ? 2 : 1;
  }
  if (weapon.id === "holy_cross") {
    const twoHandSpear = game.stats.ext?.renewalLoadout?.weaponType === "2hSpear";
    const damage = base * (twoHandSpear ? 2 * ratio : ratio) * (1 + mod.dmg);
    survivorDisplaySplitHit(game, hits, () => game.damageEnemy(target, Math.round(damage), {
      ...mod.hit, src: weapon.id, part: "技能", element: "holy", survivorAttackKind: "weapon",
      survivorWeaponRange:"melee", ...survivorWeaponSkillComponents(game,base),
      blindChance: .03 * rank, blind: skill.duration2 / 1000, fromX: game.player.x, fromY: game.player.y,
    }));
    coffeePlayImpact(game, target, survivorRenewalImpactFx[weapon.id]);
    return true;
  }
  if(skill.behavior==="sonicBlow"){
    if(target.dead||target.removed)return false;
    const multiplier=ratio*(!(game.runes?.styleOn&&independentStyle(game))&&target.hp<Math.floor(target.maxHp/2)?1.5:1)*(game.stats.ext?.renewalSonicAcceleration?1.9:1);
    survivorDisplaySplitHit(game,hits,()=>game.damageEnemy(target,Math.round(base*multiplier*(1+mod.dmg)),{...mod.hit,src:weapon.id,element:attackElement,part:"技能",survivorAttackKind:"weapon",survivorWeaponRange:"melee",...survivorWeaponSkillComponents(game,base),stunChance:(2*rank+10)/100,stun:skill.duration2/1000,sounds:["sonicblow"],fromX:game.player.x,fromY:game.player.y}));
    coffeePlayImpact(game,target,"str_dkhit");
    return true;
  }
  const numbers=maxRepeats>1?new WeakMap():null;
  const checkRankedAccuracy = skill.behavior === "bash" || skill.behavior === "pierce";
  const charge=pierceCast??(game.stats.ext?.upper?.chargingPierce&&upperPierceCast(game,skill.key));
  let castLanded;
  const strike = index => {
    if (checkRankedAccuracy) {
      if (target.dead || target.removed || target.hiddenUntil > game.time) return;
      castLanded ??= game.survivorRankedSkillLands?.(target, rank) ?? true;
      if (!castLanded) return;
    }
    // One ground lightning effect per cast, independent of damage pulses.
    if (weapon.id === "thunderstorm" && index === 0 && game.fxRoom?.()) {
      H.play("ef_thunderstorm", .3, 3);
      const effect = xt("str_thunderstorm", x, y, .7*survivorAreaScale(game,weapon), 0);
      if (effect) game.addFx(effect);
    }
    const enemies = targets().filter(enemy => !enemy.dead && !enemy.removed);
    for (const enemy of enemies) {
      const distance = Math.hypot(enemy.x - x, enemy.y - y);
      let multiplier = ratio*(charge?.boost?2:1);
      const hit = {survivorNumbers:numbers,survivorNumberWait:Math.max(.15,interval+.05),src: weapon.id, element: attackElement, survivorShortWeapon:weaponAttack&&!rangedWeapon, part: weapon.survivorShadowProc ? "自動魅影唸咒" : weapon.survivorHindsightProc ? "自動念咒" : weapon.survivorElementalProc ? "精靈自詠" : weapon.survivorEquipmentProcRank ? "裝備自動詠唱" : "技能", fromX: x, fromY: y, ...(weapon.survivorEquipmentProcRank?{survivorEquipmentProc:true}:{})};
      if (skill.magic) hit.survivorAttackKind="magic";
      if (weaponAttack) {
        hit.survivorAttackKind="weapon";
        hit.survivorWeaponRange=rangedWeapon?"ranged":"melee";
      }
      if(skill.key?.startsWith("SJ_")){
        multiplier*=survivorEmperorStrike(game,skill.key,rank,hit);
      }
      const shield=skill.key==="PA_SHIELDCHAIN"&&game.stats.ext?.renewalLoadout?.shieldGear;
      if(shield)multiplier+=(Math.floor(shield.weight)+4*shield.refine)/100;
      if(skill.key==="CH_PALMSTRIKE")multiplier+=game.stats.str/100;
      if(["CH_PALMSTRIKE","CH_TIGERFIST","CH_CHAINCRUSH"].includes(skill.key)&&upperLevel(game)>99)
        multiplier=Math.floor(multiplier*upperLevel(game)+1e-9)/100;
      if(skill.key==="CR_ACIDDEMONSTRATION"){
        const vit=survivorOriginalMonster(enemy)?.Vit;
        if(!Number.isFinite(vit))continue;
        multiplier=(multiplier+(2*game.stats.int+10*vit)/100)*upperLevel(game)/100;
      }
      if(skill.key==="NJ_KIRIKAGE")hit.survivorCritRank=rank;
      if(skill.key==="ASC_BREAKER")multiplier+=(game.stats.str+game.stats.int)/100;
      if(["HW_NAPALMVULCAN","LK_SPIRALPIERCE","SN_SHARPSHOOTING","PA_PRESSURE","ASC_BREAKER","ASC_METEORASSAULT","PA_SHIELDCHAIN"].includes(skill.key))multiplier*=(game.charExp?.level??99)/100;
      if(skill.key==="LK_HEADCRUSH")survivorGunBleeding(game,enemy,rank,10,ge,weapon.id,.5);
      if(skill.key==="LK_JOINTBEAT"&&!survivorEnemyStatusImmune(enemy)&&ge()<.05*rank)enemy.slowUntil=Math.max(enemy.slowUntil??0,game.time+5);
      if(skill.key==="ASC_METEORASSAULT"){hit.stunChance=.05+.05*rank;hit.stun=3}
      if (weapon.id === "double_strafe") hit.sound = "hit_arrow";
      if (weapon.id === "acid_terror") {
        if(game.skillLevel?.("ro_am_learningpotion")>0)multiplier+=1;
        Object.assign(hit,{survivorAttackKind:"weapon",ignoreFlee:true,afterHit:(battle,target,dealt)=>{if(dealt>0)survivorGunBleeding(battle,target,rank,survivorRenewalValue(skill.duration2,rank)/1000,Math.random,"acid_terror");}});
      }
      if (piercingShot) {
        const rifle = game.stats.ext?.renewalLoadout?.weaponType === "Rifle" || game.loadout?.weapon?.wtype === "라이플";
        if (rifle) multiplier = (250 + 30 * rank) / 100;
        Object.assign(hit, {ignoreDefense: true, survivorAttackKind: "weapon",
          afterHit: (battle, target, dealt) => {
            if (dealt > 0) survivorGunBleeding(battle, target, rank, skill.duration2 / 1000);
          }});
      }
      if (skill.behavior === "magnum" && distance > 48 * survivorAreaScale(game,weapon)) multiplier = 1 + .1 * rank;
      if (weapon.id === "shield_charge") {
        Object.assign(hit, {stunChance: (15 + 5 * rank) / 100, stun: skill.duration2 / 1000,
          survivorAttackKind: "weapon"});
      }
      if (weapon.id === "back_stab") {
        if(equippedType==="Bow")multiplier*=.5;
        Object.assign(hit, {stunChance: (5 + 2 * rank) / 100, stun: skill.duration / 1000,
          survivorAttackKind: "weapon", fromX: game.player.x, fromY: game.player.y});
        if(game.stats.ext?.renewalLoadout?.equipmentIds?.includes(13046))hit.afterHit=(battle,victim,dealt)=>{if(dealt>0)survivorGunBleeding(battle,victim,rank,120,Math.random,"back_stab",.1);};
      }
      if (raidTargets) {
        const chance = (10 + 3 * rank) / 100;
        Object.assign(hit, {stunChance: chance, stun: skill.duration / 1000,
          blindChance: chance, blind: skill.duration2 / 1000, survivorAttackKind: "weapon"});
      }
      if(skill.behavior==="sandAttack"){hit.blindChance=.2;hit.blind=skill.duration2/1000;}
      if (skill.behavior === "fireball" && distance > 48 * survivorAreaScale(game,weapon)) multiplier *= .75;
      if (skill.behavior === "souls") {
        hit.survivorSoulRatio=multiplier;
        hit.survivorSoulBonus=.05*rank;
        if(enemy.def.undead)multiplier+=hit.survivorSoulBonus;
      }
      if (skill.behavior === "freezeDiver") {
        hit.freezeChance = Math.min(rank * 3 + 35, rank + 60) / 100;
        hit.freeze = survivorRenewalValue(skill.duration2, rank, 3000) / 1000;
      }
      if (skill.behavior === "bash" && rank >= 6 && game.skillLevel("ro_sm_fatalblow")) {
        hit.stunChance = (rank - 5) * (game.charExp?.level ?? 1) / 1000;
        hit.stun = survivorRenewalValue(skill.duration2, rank, 4500) / 1000;
      }
      const bongunCount=skill.behavior==="bash"?(game.stats.ext?.renewalLoadout?.cardSpecial?.bongunCount??0):0;
      const knock = survivorRenewalValue(skill.knock, rank) + 5*bongunCount;
      if(index===0&&skill.key==="DC_THROWARROW"&&game.stats.ext?.renewalLoadout?.capsuleProcs?.whipBlow)Object.assign(hit,{knock:(knock+2)*32,fromX:game.player.x,fromY:game.player.y});
      if (knock && index === 0 && !hit.knock) {
        hit.knock = knock * 32;
        hit.fromX = game.player.x;
        hit.fromY = game.player.y;
      }
      if(skill.behavior==="stoneFling"){
        // Mutually exclusive base rolls; native status resistance remains a separate audit.
        if(Math.random()<.03){hit.stun=4.5;hit.stunChance=1;}
        else if(Math.random()<.03){hit.blind=20;hit.blindChance=1;}
        game.damageEnemy(enemy,50,{...hit,element:"neutral",final:true});
        coffeePlayImpact(game,enemy,"str_dkhit");
        continue;
      }
      const extra = shield ? 100+Math.floor(ge()*Math.max(0,Math.floor(.7*shield.weight)+(rank+shield.refine)**2-99))
        : skill.behavior === "envenom" ? 15 * rank
        : weapon.id === "shuriken" ? 3 * (game.skillLevel?.("dagger_throwing") ?? 0) : 0;
      if(skill.behavior==="envenom")hit.survivorAttackKind="weapon";
      const gunBonus = skill.key?.startsWith("GS_") && !skill.magic
        ? survivorGunslingerAttackBonus(game, enemy) : 0;
      // Carry the base ATK split that produced this hit. Extra-damage and
      // dual-wield cases keep their existing settlement until source-audited.
      if(weaponAttack){
        hit.survivorRatioBase=base+gunBonus;
        if((!extra||shield)&&!gunBonus)Object.assign(hit,survivorWeaponSkillComponents(game,base,dexWeapon));
      }
      if(skill.magic===true&&!extra&&!gunBonus)Object.assign(hit,survivorMagicComponents(multiplier,mod.dmg));
      const settle=()=>game.damageEnemy(enemy, Math.round(((base + gunBonus) * multiplier+extra) * (1 + mod.dmg)), {...mod.hit, ...hit});
      const damage=signedHits<0?survivorDisplaySplitHit(game,hits,settle):settle();
      if(charge&&damage>0)charge.landed();
      if (raidTargets && !enemy.dead && !enemy.removed) enemy.survivorRaidUntil = game.time + 10;
      if(skill.behavior==="envenom")survivorEnvenomPoison(game,enemy,rank);
      if (skill.behavior === "venomKnife") {
        survivorEnvenomPoison(game, enemy, rank, Math.random, {
          chance: 1, duration: skill.duration2 / 1000, source: weapon.id,
        });
      }
      coffeePlayImpact(game, enemy, survivorRenewalImpactFx[weapon.id] ?? survivorSkillFx[attackElement] ?? "str_dkhit");
    }
  };
  const interval = Math.max(.06, (Math.abs(skill.interval ?? 0) || (field ? 360 : 100)) / 1000);
  // Gravity Field uses the scheduled hit train, not its 100 ms source duration.
  if(skill.key==="HW_GRAVITATION"&&game.fxRoom?.()&&re.strs?.has("str_dust"))
    survivorFieldLoop(game,{x,y},"str_dust",maxRepeats*interval,undefined,false,survivorAreaScale(game,weapon));
  const arrow = target && survivorArrowIds.has(weapon.id);
  const dx = x - game.player.x, dy = y - game.player.y;
  const distance = Math.hypot(dx, dy);
  const flight = arrow ? distance / 2600 : 0;
  if (arrow && distance > 0 && game.fxRoom?.() && re.sheets?.has("fx_arrow")) {
    for (let i = 0; i < maxRepeats; i++)
      survivorArrowFlight(game,game.player,target,i*interval*1000);
  }
  if (weapon.id === "arrow_shower" && game.fxRoom?.() && re.sheets?.has("fx_arrow")) {
    const cells = targets().filter(enemy => !enemy.dead && !enemy.removed).slice(0, 12);
    tA(game, cells.map(enemy => ({x: enemy.x, y: enemy.y})));
  }
  const bolt = weapon.id === "firebolt" || skill.behavior === "ninjaFire" ? "fire"
    : weapon.id === "coldbolt" || skill.behavior === "ninjaIce" ? "water" : null;
  const soul = weapon.id === "soul_strike";
  const frost = weapon.id === "frost_diver";
  const fireball = weapon.id === "ro_mg_fireball";
  const thrown = target && survivorThrownFx[weapon.id];
  const delay = weapon.id === "jupitel_thunder" ? .15 : fireball ? distance/800 : thrown ? distance/thrown[1] : frost ? .55 : bolt ? .45 : soul ? .25 : weapon.id === "arrow_shower" ? .15 : flight;
  const launch = i => {
    if (!target || target.dead || target.removed || !game.fxRoom?.()) return;
    if (i === 0 && fireball) H.play("ef_fireball", .35, 2);
    if (i === 0 && frost) H.play("ef_frostdiver2", .4, 2);
    if (fireball && re.sheets?.has("fx_fireball")) {
      survivorFireballFlight(game,game.player,target);
    } else if (frost) {
      const effect = survivorNativeFrostFx(game,target.x,target.y);
      if (effect) game.addFx(effect);
    } else if (thrown) survivorThrowFx(game,target,thrown);
    else if (bolt) {
      const effect = survivorNativeBoltFx(bolt, target.x, target.y, weapon.id === "firebolt" || weapon.id === "coldbolt");
      if (effect) game.addFx(effect);
    } else if (soul && re.sheets.has("fx_particle1")) {
      Qj(game, game.player, target, i);
    }
  };
  for (let i = 0; i < maxRepeats; i++) {
    const start = i * interval;
    if (bolt || soul || thrown || frost || fireball) {
      if (start <= 0) launch(i);
      else game.schedule(start, () => launch(i));
    }
    const at = delay + start;
    if (at <= 0) strike(i);
    else game.schedule(at, () => strike(i));
  }
  if(skill.key?.startsWith("SJ_")){
    const fx=re.manifest?.advancedJobs?.star_emperor?.skills[skill.key.toLowerCase()]?.effects[0]?.id;
    if(fx&&re.strs.get(fx)?.data.ready)coffeePlayImpact(game,skill.target==="Self"?game.player:target??game.player,fx);
  }
  if (skill.behavior === "magnum") {
    game.survivorFireEnd = game.time + survivorRenewalValue(skill.duration2, rank, 10000) / 1000;
  }
  return true;
}

function survivorSetSkillCastTime(weapon, skill){
  weapon.castByLevel = level => {
    const rank = weapon.survivorBaseRank ?? level;
    return (survivorRenewalValue(skill.cast,rank)+survivorRenewalValue(skill.fixed,rank))/1000;
  };
  weapon.finalCastTime = game => {
    const rank = survivorBaseSkillRank(game,weapon);
    const stats = game.stats;
    const variable = Math.max(0,survivorRenewalValue(skill.cast,rank)-(stats.ext?.renewalLoadout?.skillWeapons?.skillVariableMs?.[skill.key]??0));
    const fixed=survivorFixedCastMs(game,skill,rank);
    if(variable<=0)return Math.max(0,fixed)/1000;
    // Renewal skill.cpp and skill.conf use a 530 stat scale for variable cast only.
    const statFactor=renewalVariableCastFactor(stats);
    const haste=Math.max(0,(game.runes&&runeFor(game,weapon.id,"法")?.35:0)+(stats.castHaste??0)+(weapon.mod(game).cast??0)+(game.buffValue?.("castHaste")??0));
    const song=skill.magic?1-Math.max(0,1-(stats.ext?.songCast??0))*Math.max(0,1-(stats.ext?.priestCast??0)):0;
    const reduced=variable*(game.survivorCrest==="water3"&&skill.magic&&skill.element==="Water"?.7:1)*(game.fourMemory>0?.5:1)*(stats.ext?.upper?.izayoi?.5:1)*(skill.key==="WZ_STORMGUST"?1-(stats.ext?.renewalLoadout?.capsuleProcs?.stormCast??0)/100:1)*(skill.magic&&skill.element==="Ghost"?1-.1*(stats.ext?.upper?.telekinesis??0):1)*statFactor*(1-song)/(1+haste)/(game.runeAura?runeActionSpeed(game):1)*Math.max(0,(stats.ext?.renewalLoadout?.raceUtility?.variableCastRate??1)-(stats.ext?.renewalLoadout?.cardSpecial?.cast?.[skill.key]??0)-(stats.ext?.cardCast??0)-[0,.05,.05,.07,.07,.1][stats.ext?.upper?.fairySoul??0]);
    return (Math.max(0,Math.trunc(reduced))+Math.max(0,fixed))/1000;
  };
  weapon.castOffset=0;
}

// Renewal: subtract flat cast time first, then use the strongest fixed reduction.
function survivorFixedCastMs(game,skill,rank){
  if(game.stats.ext?.upper?.izayoi)return 0;
  const stats=game.stats,ctx=stats.ext?.renewalLoadout,sw=ctx?.skillWeapons,cast=ctx?.castHeal;
  const base=Math.max(0,survivorRenewalValue(skill.fixed,rank)-(cast?.fixedMs??0)-(sw?.skillFixedMs?.[skill.key]??0)-(stats.ext?.spiritAspd?1000:0));
  const radius=skill.warlockCast?stats.ext?.upper?.radiusMastery??0:0;
  const radiusFactor=radius?1-(Math.floor(((stats.int??0)+upperLevel(game))/15)+5*radius)/100:1;
  return base*Math.max(0,Math.min(stats.ext?.upper?.wargDance?1-(20+10*stats.ext.upper.wargDance)/100:1,game.stats.ext?.upper?.heatBarrel?.5:1,cast?.fixedCastRate??1,1-(sw?.skillFixedRate?.[skill.key]??0)/100,radiusFactor));
}

function survivorMultiTargetSkill(id,skill){return skill.target==="Attack"&&!skill.area&&!skill.field&&!skill.trap&&!Object.hasOwn(survivorKickStances,id)&&!["ro_am_spheremine","ro_as_splasher"].includes(id);}
function survivorExtraTargetCount(weapon,game){
  const mod=weapon.mod(game);
  return Math.max(0,Math.floor((weapon.up?.targets??0)+(mod.targets??0)+(weapon.countUnit?.()==="objetivo"?(mod.count??0):0)));
}
// Renewal owns hit counts, timings, projectile speed and status effects.
// The reused client classes still advertise cards for their original fire methods.
function survivorConfigureAttackCards(weapon,skill,multi){
  const id=weapon.id;
  const allowed=new Set(weapon.upgradeAspects().filter(key=>key==="dmg"||key==="reach"));
  // Action recovery is separate from removable after-cast delay.
  if([].concat(skill.delay??0).some(ms=>ms>0))allowed.add("cd");
  if(["ro_gs_bullseye","ro_gs_cracker","ro_nj_issen","ro_bs_hammerfall","ro_pr_lexaeterna","stone_curse"].includes(id))
    allowed.delete("reach");
  if(multi)allowed.add("targets");
  allowed.add("area");
  // Some skills use an already configured Bash instance as their base.
  if(!weapon.survivorCardAspects){
    const load=weapon.loadState;
    weapon.loadState=function(state){
      load.call(this,state);
      survivorCleanRestoredUpgrades(this);
    };
    const summary=weapon.upgradeSummary;
    weapon.upgradeSummary=function(mod,...args){
      const visible=Object.fromEntries(Object.entries(mod).filter(([key])=>this.survivorCardAspects.has(key)));
      return summary.call(this,visible,...args);
    };
  }
  weapon.survivorCardAspects=allowed;
  weapon.upgradeAspects=()=>[...allowed];
  weapon.areaFixed=()=>false;
  weapon.effects=[];
  weapon.dmgRider=null;
  weapon.dmgSpeed=false;
}

function survivorCleanRestoredUpgrades(weapon){
  const allowed=weapon.survivorCardAspects;
  if(!allowed)return;
  // Only change the restored instance. Keep its rank, cooldown and valid card parts.
  for(const key of Object.keys(weapon.up))if(!allowed.has(key))weapon.up[key]=0;
  weapon.effUp={};
  weapon.history=weapon.history.filter(part=>allowed.has(part.aspect));
}

// A chest may arrive before the first skill card. Use the enabled loadout
// as well as skills already acquired, without changing slot ownership.
function survivorConfiguredVariableCast(game){
  for(const ranks of [game.loadout?.survivorAttackRanks,game.loadout?.survivorSupportRanks]){
    for(const [id,rank] of Object.entries(ranks??{})){
      const skill=survivorRenewal[id];
      if(rank>0&&skill&&survivorRenewalValue(skill.cast,rank)>0)return true;
    }
  }
  return false;
}
function survivorVariableCastEligible(game,weapon){
  const skill=survivorRenewal[weapon.id];
  return !!skill&&survivorRenewalValue(skill.cast,survivorBaseSkillRank(game,weapon))>0;
}
function survivorRenewalWeapon(id, skill, create) {
  const attack = skill.kind === "attack" || survivorRenewalNativeOverrides.has(id);
  // Concentration is now a passive and has no factory. Use the audited active shell.
  const weapon = create?.() ?? we.bash.create();
  weapon.id = id;
  if (id === "ruwach" && create) {
    // The original orb updater bypasses release/fire. Keep it for sentinels
    // and use the standard cast lifecycle for learned Ruwach.
    const updateOrbs = weapon.update;
    weapon.update = function (dt, game) {
      if (this.sentinelOnly) return updateOrbs.call(this, dt, game);
      return this.step(dt, game);
    };
  }
  if (id === "abracadabra" || id === "ro_tk_jumpkick" || id === "charge_attack") weapon.noRepeat = true;
  const multi=attack&&survivorMultiTargetSkill(id,skill);
  if(attack)survivorConfigureAttackCards(weapon,skill,multi);
  weapon.coffeeMaxLevel = skill.rank;
  survivorSetSkillCastTime(weapon,skill);
  // Native instant release(game) does not pass an aim. Resolve it here;
  // completed casts and echoes must retain their explicitly selected target.
  const oneCast = (game, aim) => {
    if(!weapon.survivorShadowProc&&survivorBerserkBlocks(game,id))return false;
    let resolved = aim ?? weapon.aim(game);
    if(resolved?.kind==="enemy"&&(resolved.e?.dead||resolved.e?.removed||resolved.e?.hiddenUntil>game.time))resolved=weapon.aim(game);
    if(id==="soul_strike"&&resolved&&!survivorSoulTarget(game,resolved.e))resolved=weapon.aim(game);
    if (!resolved) return false;
    weapon.shot = resolved;
    if(game.fourMemory>0&&survivorRenewalValue(skill.cast,survivorBaseSkillRank(game,weapon))>0&&!weapon.survivorShadowProc)game.fourMemory--;
    if(skill.upper)return survivorUpperCast(game,weapon,skill,resolved);
    if(!attack)return survivorRenewalSupport(game,weapon,skill,resolved);
    const count=multi?survivorExtraTargetCount(weapon,game):0;
    const primary=resolved.e;
    const extra=count&&primary&&game.priorityEnemies? [...new Set(game.priorityEnemies(id==="beast_strafing"||id==="soul_strike"?Infinity:count+1,weapon.reach(game)))].filter(e=>e!==primary&&(id!=="soul_strike"||survivorSoulTarget(game,e))&&!e.dead&&!e.removed&&!(e.hiddenUntil>game.time)&&Math.hypot(e.x-game.player.x,e.y-game.player.y)<=weapon.reach(game)&&(!game.walk?.lineClear||game.walk.lineClear(game.player.x,game.player.y,e.x,e.y))&&(id!=="beast_strafing"||survivorBeastStrafingTarget(game,weapon,e))).slice(0,count):[];
    if(id==="ro_wz_waterball")return survivorWaterBallCast(game,weapon,skill,primary,survivorBaseSkillRank(game,weapon),extra);
    if(id==="ro_nj_issen")return survivorFinalStrike(game,weapon,primary,survivorBaseSkillRank(game,weapon),extra);
    const kickRatio=id==="ro_tk_jumpkick"?survivorJumpKickRatio(game,survivorBaseSkillRank(game,weapon)):undefined;
    // Extra-target cards share one charge and the same empowered multiplier.
    const pierceCast=game.stats.ext?.upper?.chargingPierce&&upperPierceCast(game,skill.key);
    const fired=survivorRenewalAttack(game,weapon,skill,resolved,pierceCast);
    const doubleBolt=game.stats.ext?.upper?.doubleBolt;
    if(fired&&primary&&doubleBolt&&["firebolt","coldbolt","lightning"].includes(id)&&ge()<.3+.1*doubleBolt){
      const copy=Object.create(weapon);
      copy.survivorEquipmentProcRank=survivorBaseSkillRank(game,weapon);
      game.schedule(survivorSharedAttackInterval(game),()=>{
        if(!game.player.dead&&!primary.dead&&!primary.removed&&game.state!=="over")survivorRenewalAttack(game,copy,skill,{e:primary});
      });
    }
    if(fired&&id==="napalm"&&primary&&game.stats.ext?.renewalLoadout?.capsuleProcs?.frontierSet?.job==="elemental_master"&&capsuleFrontierActive(game,game.stats.ext.renewalLoadout)&&ge()<.6){
      const copy={id:"soul_strike",survivorEquipmentProcRank:5,element:"ghost",mod:()=>({dmg:0,hit:{}})};
      survivorRenewalAttack(game,copy,survivorRenewal.soul_strike,{e:primary});
    }
    if(fired)for(const e of extra){
      const copy=Object.create(weapon);
      copy.survivorExtraTarget=true;copy.survivorJumpKickRatioOverride=kickRatio;
      survivorRenewalAttack(game,copy,skill,{kind:"enemy",e,all:[e]},pierceCast);
    }
    return fired;
  };
  weapon.finalCooldown = function (game) {
    return survivorIndependentCooldown(game,this);
  };
  weapon.reach = game => {
    const range = survivorRenewalValue(skill.range, survivorBaseSkillRank(game, weapon))+(skill.radiusRange?game.stats.ext?.upper?.radiusMastery??0:0);
    if (id === "ground_drift" || id === "ro_gs_piercingshot") {
      const snakeEye = game.skillLevel?.("snake_eye") ?? 0;
      return (Math.abs(range) + snakeEye) * 32 * (game.stats.reachMult??1) * (1 + (weapon.mod(game).reach ?? 0));
    }
    if (id === "ro_gs_bullseye" || id === "ro_gs_cracker") {
      return Math.abs(range) * 32;
    }
    if (id === "ro_nj_issen") return Math.abs(range)*32;
    if (id === "brandish_spear" || Object.hasOwn(survivorKickStances,id)) {
      return Math.abs(range)*32*(game.stats.reachMult??1)*(1+(weapon.mod(game).reach??0));
    }
    if (id === "blitz_beat") return (range + (game.stats.ext?.renewalVultureRank ?? 0)) * 32;
    if (id === "beast_strafing") return (Math.abs(range)+(game.stats.ext?.renewalVultureRank??0))*32;
    if(id==="ro_bs_hammerfall" || id==="ro_pr_lexaeterna" || id==="stone_curse")return range*32;
    return Math.max(70, range > 0 ? range * 32 : Math.max(Math.abs(range)*32,game.stats.atkRange || 70)) * (game.stats.reachMult??1) * (1 + (weapon.mod(game).reach ?? 0));
  };
  const nativeReach=weapon.reach;
  weapon.reach=g=>{
    const p=g.runes?runeSkill(g,id)?.p:"";
    if(!p)return nativeReach(g);
    return nativeReach(g)*(p.includes("短")?.5:1)*(p.includes("慢")?.8:p.includes("快")?1.3:1);
  };
  weapon.aim = game => {
    if(survivorBerserkBlocks(game,id)||game.survivorPermanentSkills?.has(id)&&!doramSupportNeeded(game,id))return null;
    if(skill.key==="SO_SPELLFIST"&&!survivorSpellFistBolts.some(bolt=>survivorSpellFistRank(game,bolt)>0))return null;
    if(skill.upper)return survivorUpperAim(game,weapon,skill);
    if(skill.key?.startsWith("SJ_")&&!survivorEmperorReady(game,skill.key))return null;
    if(skill.key==="PA_SACRIFICE"&&game.highSacrifice?.left>0)return null;

    if(skill.kind==="highSupport")return game.survivorRenewalBuffs?.get(id)?.until>game.time?null:{kind:"self",r:0};
    if(skill.kind==="firstAid")return survivorFirstAidReady(game)?{kind:"self",r:0}:null;
    if(skill.kind==="heal"||skill.kind==="potionPitcher")
      return survivorNeedsHealing(game)?{kind:"self",r:0}:null;
    if (id==="chain_combo"||id==="combo_finish"){
      const e=game.priorityEnemies(10,weapon.reach(game)).find(e=>!e.dead&&!e.removed&&!(e.hiddenUntil>game.time));
      return e?{kind:"enemy",e}:null;
    }
    if (["selfSong","trapRemove","classSpirit","mildWind","kickStance","tumble","starComfort","starFusion"].includes(skill.kind)) return null;
    if (skill.kind === "falconDetect") { const point = survivorFalconDetectTarget(game, weapon, skill); return point ? {kind:"ground", e:point} : null; }
    if(skill.behavior==="celestialWarmth")return survivorWarmthReady(game,id)&&survivorWarmthTargets(game,id).length?{kind:"self",e:game.player}:null;
    if (id === "blitz_beat" && !survivorFalconAvailable(game)) return null;
    if (id === "ro_wz_waterball" && game.survivorWaterBallActive) return null;
    if (id === "abracadabra") return survivorAbracadabraOptions(game, survivorBaseSkillRank(game, weapon)).length
      ? {kind: "self", e: game.player} : null;
    if (skill.kind==="hindsight"&&!survivorHindsightOptions(game,survivorBaseSkillRank(game,weapon)).length)return null;
    if (skill.kind==="elementField") return game.survivorActiveField ? null : {kind:"self",e:game.player};
    if (Object.hasOwn(survivorWeaponEndowElements, id)) {
      if(game.survivorWeaponEndow==="off"&&survivorSelectableEndows.includes(id))return null;
      if (!game.loadout?.weapon || Object.keys(survivorWeaponEndowElements).some(key => survivorEndowActive(game, key))) return null;
      return {kind: "self", e: game.player};
    }
    if (skill.kind === "energyCoat") return game.survivorEnergyCoatUntil > game.time
      ? null : {kind: "self", e: game.player};
    if (skill.kind === "endure") return game.survivorEndure?.until > game.time ? null : {kind: "self", e: game.player};
    if (skill.kind === "magicRod") {
      const seconds = survivorRenewalValue(skill.duration, survivorBaseSkillRank(game, weapon)) / 1000;
      return survivorMagicRodReady(game, seconds) ? {kind: "self", e: game.player} : null;
    }
    if (id === "benedictio") return survivorEndowActive(game, id) ? null : {kind: "self", e: game.player};
    if (id === "ro_pr_kyrie") return survivorKyrieActive(game) ? null : {kind: "self", e: game.player};
    if (id === "ro_pr_gloria" || id === "impositio") {
      return survivorBuffBlocksRefresh(game,id) ? null : {kind: "self", e: game.player};
    }
    if (id === "ro_al_pneuma" && game.survivorPneuma?.end > game.time) return null;
    if (id === "auto_guard" && (!game.loadout?.shield || game.survivorAutoGuard?.end > game.time)) return null;
    if (id === "ro_cr_shrink" && (!game.loadout?.shield || !(game.survivorAutoGuard?.end > game.time) ||
        game.survivorShrink?.end > game.time)) return null;
    if ((id === "ro_cr_defender" || id === "shield_charge") && !game.loadout?.shield) return null;
    if (id === "brandish_spear" && !game.loadout?.survivorMounted) return null;
    if (id === "ro_kn_onehand" && (!survivorSpiritActive(game,"ro_sl_knight")||(game.stats.ext?.renewalLoadout?.weaponType!=="1hSword"&&game.loadout?.weapon?.wtype!=="검"))) return null;
    if (id === "ro_bs_adrenaline2" && !survivorAdvancedAdrenalineReady(game)) return null;
    if (id === "ro_bs_adrenaline" && game.survivorRenewalBuffs?.get("ro_bs_adrenaline2")?.until>game.time) return null;
    if (id === "ro_kn_twohandquicken" && game.stats.ext?.renewalLoadout?.weaponType !== "2hSword" &&
        game.loadout?.weapon?.wtype !== "양손검") return null;
    if (id === "grand_cross") {
      if(game.runes?.styleOn&&["11,237","9","10,236"].includes(moveStyle(game)))return null;
      const {x, y} = game.player;
      return survivorGrandCrossTargets(game, x, y).length ? {kind: "self", r: 0} : null;
    }
    if (id === "desperado") {
      const {x,y} = game.player;
      const half = 112 * survivorAreaScale(game,weapon);
      return game.enemiesInRadius(x, y, Math.SQRT2 * half).some(enemy =>
        !enemy.dead && !enemy.removed && !(enemy.hiddenUntil > game.time) &&
        Math.abs(enemy.x - x) < half && Math.abs(enemy.y - y) < half) ? {kind: "self", r: 0} : null;
    }
    if (skill.coins && (game.survivorCoins ?? 0) < skill.coins) return null;
    const competing = id === "madness_canceller" ? "ro_gs_adjustment" : id === "ro_gs_adjustment" ? "madness_canceller" : null;
    if (competing && game.survivorRenewalBuffs?.get(competing)?.until > game.time) return null;
    if (id === "ro_gs_gatlingfever" && game.stats.ext?.renewalLoadout?.weaponType !== "Gatling" &&
        game.loadout?.weapon?.wtype !== "개틀링건") return null;
    if(id==="ro_nj_issen"&&game.hp<=Math.max(1,Math.floor(game.stats.maxHp/100)))return null;
    if (id === "ninja_soul") {
      return game.hp > Math.floor(game.stats.maxHp * .05) && !survivorNinjaSoulActive(game)
        ? {kind: "self", e: game.player} : null;
    }
    if (id === "ro_nj_bunsinjyutsu") {
      return !survivorMirrorImageActive(game) ? {kind: "self", e: game.player} : null;
    }
    if (id === "ro_wz_estimation") return null;
    if (id === "signum_crucis") return survivorSignumTargets(game).length?{kind:"self",e:game.player}:null;
    if (id === "ro_mo_bladestop") return !survivorBladeStopActive(game)&&!(game.survivorBladeStopWait?.until>game.time)&&game.priorityEnemies(8,64).some(e=>survivorSageOrdinaryTarget(game,e))?{kind:"self",e:game.player}:null;
    if (id === "ro_mo_balkyoung" && !(game.hp>200)) return null;
    if (id === "ro_pr_strecovery"){
      const e=game.priorityEnemies(32,9*32).find(o=>survivorRecoveryTarget(game,o));
      return e?{kind:"enemy",e}:null;
    }
    if (id === "ro_al_cure") return survivorCureReady(game) ? {kind: "self", e: game.player} : null;
    if (id === "ro_nj_tatamigaeshi") return survivorTatamiTargets(game, survivorBaseSkillRank(game, weapon)).length
      ? {kind: "self", r: 0} : null;
    if (id === "ro_nj_kaensin") {
      return game.enemiesInRadius(game.player.x, game.player.y, Math.SQRT2 * 80 * survivorAreaScale(game,weapon))
        .some(enemy => !enemy.dead && !enemy.removed && !(enemy.hiddenUntil > game.time))
        ? {kind: "self", r: 0} : null;
    }
    if (id === "ro_nj_hyousyouraku") {
      return survivorNinjaAreaTargets(game, skill, null, survivorBaseSkillRank(game, weapon)).length
        ? {kind: "self", r: 0} : null;
    }
    if (id === "raid" && !survivorRaidTargets(game, skill).length) return null;
    if (id === "ro_tf_detoxify") return game.survivorPlayerStatuses?.poison > game.time ? {kind: "self", e: game.player} : null;
    if(id==="ro_as_poisonreact"&&game.survivorPoisonReact?.until>game.time)return null;

    if (id === "sight" && survivorSightActive(game)) return null;
    if (id === "ruwach" && game.survivorRuwachUntil > game.time) return null;
    if (id === "ro_wz_sightblaster" && game.survivorSightBlasterUntil > game.time) return null;
    if (id === "ro_wz_sightrasher") {
      const half=(skill.area+.5)*32*survivorAreaScale(game,weapon), {x,y}=game.player;
      if (!game.enemiesInRadius(x,y,Math.SQRT2*half).some(e=>
          !e.dead&&!e.removed&&!(e.hiddenUntil>game.time)&&Math.abs(e.x-x)<=half&&Math.abs(e.y-y)<=half)) return null;
    }
    const target = survivorRenewalTargets(game, weapon, skill);
    if(["mug","steal"].includes(skill.kind)&&!target)return null;
    if (target && skill.trap) return {kind:"ground",e:target,x:target.x,y:target.y,r:16};
    if (target) return {kind: "enemy", e: target, all: [target]};
    if (attack && skill.target !== "Self" || ["provoke", "decreaseAgi", "quagmire", "iceWall", "hammerFall", "suiton", "shadowLeap", "cracker", "hunterTrap", "lexAeterna", "enemyElement", "dispell", "spellbreaker", "stoneCurse", "esSupport", "lexDivina"].includes(skill.kind)) return null;
    if (survivorBuffBlocksRefresh(game,id)) return null;
    return {kind: "self", r: 0};
  };
  weapon.fire = oneCast;
  return weapon;
}

function survivorDeadlyPoison(g,e,h,damage,random=ge){
 const rank=g.stats.ext?.edpRank;
 if(!rank||h.src!==g.basicAttack||h.part||h.final||h.survivorSecondary||!(damage>0)||e.dead||survivorEnemyStatusImmune(e)||e.edpUntil>g.time||random()*100>=2+Math.ceil(rank/2))return;
 const until=e.edpUntil=g.time+10*(rank+1);
 const drain=amount=>{e.hp-=Math.max(0,Math.min(survivorRaidDamage(e,Math.floor(amount),g),e.hp-Math.ceil(e.maxHp/4)))};
 drain(e.maxHp*.15);
 function tick(){
  if(e.dead||e.removed||g.time>until||until!==e.edpUntil)return;
  drain(2+e.maxHp/100);
  if(g.time<until)g.schedule(1,tick);
 }
 g.schedule(1,tick);
}

function survivorApplyRenewalDefinitions(registry) {
  for (const [id, skill] of Object.entries(survivorRenewal)) {
    if(id.startsWith("sn_")&&skill.kind==="highUtility"){
      registry[id]={id,name:skill.name,icon:skill.key.toLowerCase(),kind:"utility",maxLevel:skill.rank,
        desc:()=>"僅作學習前置，目前未開放此功能"};
      continue;
    }
    const def = registry[id];
    if (!def) continue;
    if(id==="spear_quicken"||id==="fury"){
      registry[id]={...def,name:skill.name,desc:level=>survivorRenewalDescription(id,level),
        ...(id==="spear_quicken"?{weapons:["창","양손창"]}:{}),
        create:()=>survivorRenewalWeapon(id,skill)};
      continue;
    }
    if (skill.kind === "native" && !survivorRenewalNativeOverrides.has(id)) {
      registry[id] = {...def, name: skill.name, desc: level => survivorRenewalDescription(id, level)};
      continue;
    }
    const fields = {
      name: skill.name, desc: level => survivorRenewalDescription(id, level), maxLevel: skill.rank,
      ...survivorRenewalClients[id],
    };
    if(skill.kind==="upperPassive"){
      registry[id]={...def,...fields,kind:"passive",create:undefined,passive:(stats,power,rank)=>survivorUpperApply(stats,skill,rank??power)};
      continue;
    }
    if(skill.kind==="highKatar"){
      registry[id]={...def,...fields,kind:"passive",create:undefined,passive:(stats,power,rank)=>{stats.ext.highKatar=1.1+.02*(rank??power)}};
      continue;
    }
    if (survivorPrerequisiteOnly[id]||["highUtility","tradeBonus","refineBonus","copySelection","hide"].includes(skill.kind)) {
      registry[id] = {...def, ...fields, kind:"utility", create:undefined, passive:undefined};
      continue;
    }
    if (skill.kind === "review") {
      registry[id] = {...def, ...fields};
      continue;
    }
    if (survivorRenewalIsPassive(skill.kind)) {
      registry[id] = {...def, ...fields, kind: "passive", create: undefined,
        weapons: survivorRenewalWeapons[skill.kind] ?? fields.weapons,
        passive: (stats, _power, rank) => survivorRenewalPassive(stats, rank ?? _power, skill)};
      continue;
    }
    const oldCreate = skill.upper || skill.advanced || skill.equipment || survivorSkillCatalog.ported[id] || id === "sight" || id === "counter_kick" || def.kind !== "weapon" ? undefined : def.create;
    registry[id] = {...def, ...fields, kind: "weapon", passive: undefined,
      create: () => survivorRenewalWeapon(id, skill, oldCreate)};
  }
}

// rAthena db/re IsAutoShadowSpell, restricted to registered copied spells.
// Pandas 292be125 skill_select_menu and battle_weapon_attack exclude Holy Light and Magnus.
const survivorShadowKeys=new Set("AL_HEAL MG_COLDBOLT MG_FIREBALL MG_FIREBOLT MG_FIREWALL MG_FROSTDIVER MG_LIGHTNINGBOLT MG_NAPALMBEAT MG_SOULSTRIKE MG_THUNDERSTORM WZ_EARTHSPIKE WZ_FIREPILLAR WZ_FROSTNOVA WZ_HEAVENDRIVE WZ_JUPITEL WZ_METEOR WZ_SIGHTRASHER WZ_STORMGUST WZ_VERMILION WZ_WATERBALL".split(" "));
function survivorShadowOptions(c){
 const level=c.roSkills?.ro_sc_autoshadowspell;
 if(c.job!=="rogue"||!Number.isInteger(level)||level<1||level>10||!advancedActive(c)||!upperRoutes.rogue.includes(c.upperJob))return [];
 const options=[];
 for(const [slot,id,rank] of [["抄襲",c.plagiarismSkill,survivorCombatCopyRank(c,c.plagiarismSkill)],["繁殖",c.reproduceSkill,survivorReproduceRank(c,c.reproduceSkill)]]){
   const skill=survivorRenewal[id];
   if(rank&&survivorShadowKeys.has(skill.key)&&!options.some(o=>o.id===id))
     options.push({slot,id,memoryRank:rank,rank:Math.min(rank,Math.floor((level+5)/2))});
 }
 return options;
}
function survivorShadowChoice(c){
 const choices=survivorShadowOptions(c);
 return choices.find(row=>row.id===c.shadowSpellSkill)??choices[0]??null;
}
function survivorShadowProc(game,enemy,hit,damage,random=ge){
 const choice=game.loadout?.survivorShadowSpell;
 const rank=game.stats.ext?.upper?.shadowRank;
 if(!choice||!rank||!upperActive(game,"SC_AUTOSHADOWSPELL")||hit.src!==game.basicAttack||
    hit.survivorSecondary||hit.survivorEquipmentProc||hit.survivorFireExtra||hit.part||hit.final||
    hit.survivorRightLanded===false||!(damage>0)||enemy.dead||enemy.removed||enemy.hp<=0||game.player.dead)return false;
 const rate=(rank===10?15:30-2*rank)/100;
 const rune=game.runes&&runeBy(game,73);
 const primary=rune?.id===73?runeRoll(game,73,rate,random):random()<rate;
 if(rune?.id===73)for(const copy of rune.copies){
  if(copy.id!==choice.id&&random()<rate/2)survivorCastCopy(game,enemy,copy,rank,true);
 }
 return primary&&survivorCastCopy(game,enemy,choice,rank,false);
}
function survivorCastCopy(game,enemy,choice,rank,secondary){
 const {id}=choice;
 const skill=survivorRenewal[id];
 if(!skill||!survivorShadowKeys.has(skill.key))return false;
 const level=Math.min(choice.rank,skill.rank,Math.floor((rank+5)/2));
 game.schedule(.01,()=>{
   if(game.player.dead||enemy.dead||enemy.removed||enemy.hp<=0||game.state==="over")return;
   const w=we[id].create();
   w.survivorCastRank=level;
   w.survivorShadowProc=true;
   w.mod=()=>{
    const mod=shadowBasicMod(game);
    return secondary?{...mod,dmg:((mod.dmg??0)+1)*.5-1}:mod;
   };
   const target=skill.target==="Self"?game.player:enemy;
   w.fire(game,{kind:skill.target==="Self"?"self":"enemy",e:target});
 });
 return true;
}
function survivorReproduceRank(c,id){
 const skill=survivorRenewal[id],rank=c.roSkills?.ro_sc_reproduce;
 if(!skill||c.job!=="rogue"||!Number.isInteger(rank)||rank<1||rank>10||!advancedActive(c)||!upperRoutes.rogue.includes(c.upperJob))return 0;
 if(id===c.plagiarismSkill&&survivorCombatCopyRank(c,id))return 0;
 if(skill.upper)return skill.reproduce&&skill.kind==="attack"?Math.min(skill.rank,rank):0;
 // The supported first/second job catalog has identical db/re copy flags for both slots.
 return survivorCombatCopyRank({...c,roSkills:{...c.roSkills,ro_rg_plagiarism:rank}},id);
}
function survivorCombatCopyRank(character, id) {
  const def = we[id];
  if (!def || !survivorRenewalAllowed(id)) return 0;
  if (def.kind !== "passive" && (!def.create || !(survivorAttackCard(id) || survivorAutomaticSupport(id)))) return 0;
  return plagiarismRank(character, id, survivorRenewal);
}

// Learned Renewal ranks, including inherited first-job skills, are independent of run upgrades.
function survivorLearnedRanks(character,weaponType,shield,accept){
  return survivorKnownRanks(character,id=>accept(id)&&survivorSkillGearFits(we[id],weaponType,shield,survivorMainHandId(character)));
}
// The medal preview also lists learned skills that the current weapon cannot use.
function survivorKnownRanks(character,accept){
  const ranks={};
  if(!survivorSkillTree.jobs[character.job])return ranks;
  const activeTree=character.advanced||character.emperor||character.upperJob||character.job==="druid"?survivorHighTree(character):survivorSkillTree;
  const learned=inheritedSkills(character,activeTree);
  const copied=character.plagiarismSkill,rank=survivorCombatCopyRank(character,copied);
  if(rank)learned[copied]=rank;
  const second=character.reproduceSkill,secondRank=survivorReproduceRank(character,second);
  if(secondRank)learned[second]=secondRank;
  for(const [id,points] of Object.entries(learned)){
    if(survivorRenewal[id]?.druid&&!drFits(character,survivorRenewal[id]))continue;
    if(survivorRenewal[id]?.upper&&!(id===second&&secondRank)&&!activeTree.jobs[progressionJob(character)]?.skills.some(row=>row.id===id))continue;
    // Shared skills such as Magic Crasher also belong to a non-rebirth expanded tree.
    if(survivorRenewal[id]?.advanced&&!activeTree.jobs[progressionJob(character)]?.skills.some(row=>row.id===id))continue;
    if(!Number.isInteger(points)||points<=0||!survivorRenewalAllowed(id)||!we[id]||!accept(id))continue;
    ranks[id]=Math.min(survivorRenewal[id].rank,points);
  }
  return ranks;
}
function survivorConfiguredPassives(character, weaponType, shield, custom=false) {
  const selected=survivorSupportSelection(character,Object.fromEntries([...survivorEntrySupports].map(id=>[id,1])),custom);
  const accept=id=>survivorRenewalAllowed(id)&&we[id]?.kind==="passive"&&(!survivorEntrySupports.has(id)||selected[id]);
  const ranks=survivorEquipmentGrantedRanks(character,weaponType,shield,accept);
  for(const [id,rank] of Object.entries(survivorLearnedRanks(character,weaponType,shield,accept))) ranks[id]=Math.max(ranks[id]??0,rank);
  return ranks;
}
function survivorEquipPassive(game, id, level) {
  const def = we[id];
  if (!survivorRenewalAllowed(id) || def?.kind !== "passive") return;
  if (!survivorSkillGearFits(def,game.loadout.weapon?.wtype,game.loadout.shield,game.loadout.weapon?.itemId)) return;
  const rank = Math.min(survivorRenewal[id].rank, Math.max(1, Math.floor(Number(level) || 1)));
  game.passiveRank.set(id, rank);
  game.passives.set(id, rank);
}
function survivorEquipLoadoutPassives(game) {
  const ranks = {...game.loadout.survivorPassiveRanks};
  for (const row of game.loadout.starts ?? []) {
    if (we[row.skill]?.kind === "passive"&&!survivorEntrySupports.has(row.skill)) ranks[row.skill] = Math.max(ranks[row.skill] ?? 0, row.level ?? 1);
  }
  // A resumed run can still contain passives from a previous support selection.
  const selected=game.loadout.survivorSupportRanks;
  if(selected){
    for(const id of survivorEntrySupports){
      if(selected[id]>0)ranks[id]=selected[id];
      else{
        delete ranks[id];
        game.passives.delete(id);
        game.passiveRank.delete(id);
      }
    }
    if(game.slots?.some(id=>survivorEntrySupports.has(id)))game.slots=game.slots.filter(id=>!survivorEntrySupports.has(id));
  }
  for(const [id,rank] of Object.entries(ranks))survivorEquipPassive(game,id,rank);
}

// Original RO skill level belongs to the character; run rank is a separate upgrade counter.
function survivorEquipmentGrantedRanks(character,weaponType,shield,accept){
  const equipped=zo(character);
  const rows=equipped.flatMap(({inst})=>[survivorOriginalEquipment[inst.itemId],...(inst.cards??[]).map(id=>survivorOriginalCards[id])]);
  const grants=renewalCollectEquipmentSkills(rows).granted;
  if([[410235,420194],[410339,420343]].some(pair=>pair.every(id=>equipped.some(({inst})=>inst.itemId===id))))grants.NV_FIRSTAID=1;
  if(character.job==="super_novice"&&equipped.some(({inst})=>inst.itemId===490189))grants.MG_ENERGYCOAT=1;
  if(character.job==="super_novice"&&character.upperJob&&costumeState(Pt(),character).stones?.garment==="超級初學者石(披肩)"){
    const learned=inheritedSkills(character,survivorHighTree(character));
    if(learned.ro_nv_breakthrough>=5)grants.RK_WINDCUTTER=Math.max(5,grants.RK_WINDCUTTER??0);
    if(learned.ro_nv_transcendence>=5)grants.AB_JUDEX=Math.max(10,grants.AB_JUDEX??0);
  }
  for(const {inst} of equipped)for(const id of inst.cards??[]){
    const high=inst.refine>=15;
    if(id===4490)grants.AL_INCAGI=Math.max(grants.AL_INCAGI??0,high?5:1);
    if(id===300196)grants.PA_PRESSURE=Math.max(grants.PA_PRESSURE??0,high?3:2);
    if(["Musical","Whip"].includes(weaponType)){
      if(id===27213)grants.BA_POEMBRAGI=Math.max(grants.BA_POEMBRAGI??0,high?7:5);
      if(id===27219)grants.DC_FORTUNEKISS=Math.max(grants.DC_FORTUNEKISS??0,high?7:5);
    }
  }
  if(equipped.some(({inst})=>[460118,460119].includes(inst.itemId)&&inst.refine>=12))grants.SR_TIGERCANNON=10;
  if(equipped.some(({inst})=>inst.itemId===480968&&inst.equipmentGrade==="A")&&
     inheritedSkills(character,survivorHighTree(character)).ro_hn_selfstudy_tatics>=10)
    grants.IQ_OLEUM_SANCTUM=Math.max(5,grants.IQ_OLEUM_SANCTUM??0);
  if(character.upperJob==="hyper_novice"&&[500094,400545].every(id=>equipped.some(({inst})=>inst.itemId===id&&inst.equipmentGrade==="A")))grants.GC_CROSSIMPACT=5;
  if(character.upperJob==="cardinal"&&[540081,400537].every(id=>equipped.some(({inst})=>inst.itemId===id&&inst.equipmentGrade==="A")))grants.ABC_UNLUCKY_RUSH=3;
  if(rows.some(r=>[480070,480471].includes(r?.Id)))grants.PA_GOSPEL=1;
  if(rows.some(r=>[480149,480454].includes(r?.Id))&&rows.some(r=>r?.Id===4430))grants.MO_EXPLOSIONSPIRITS=Math.max(5,grants.MO_EXPLOSIONSPIRITS??0);
  if(character.job==="super_novice"&&equipped.some(({inst})=>inst.itemId===500007&&inst.refine>=11)){
    grants.KN_BOWLINGBASH=Math.max(grants.KN_BOWLINGBASH??0,character.roSkills?.sword_mastery??0);
  }
  const ranks={};
  for(const [id,skill] of Object.entries(survivorRenewal)){
    const rank=grants[skill.key];
    if(!(rank>0)||!accept(id)||!we[id])continue;
    if(!survivorSkillGearFits(we[id],weaponType,shield,survivorMainHandId(character)))continue;
    ranks[id]=Math.min(skill.rank,rank);
  }
  return ranks;
}
function survivorConfiguredAttackRanks(character, weaponType, shield) {
  const ranks=survivorEquipmentGrantedRanks(character,weaponType,shield,survivorAttackCard);
  for(const [id,rank] of Object.entries(survivorLearnedRanks(character,weaponType,shield,survivorAttackCard)))
    ranks[id]=Math.max(ranks[id]??0,rank);
  return ranks;
}
// Only audited, automatic active support skills are independent of attack slots.
// Manual movement and concealment are intentionally excluded until controls exist.
function survivorAutomaticSupport(id) {
  const skill=survivorRenewal[id];
  if (!skill || !survivorRenewalAllowed(id) || we[id]?.kind !== "weapon" || typeof we[id].create !== "function") return false;
  if(skill.key==="GC_CREATENEWPOISON")return false;
  if (skill.kind==="highSupport"||skill.kind==="firstAid"||survivorNativeSupportIds.has(id)) return true;
  return ["steal","mug","potionPitcher","bladeStop","steelBody","lexDivina","signumCrucis","suffragium","statusRecovery","selfSong","starFusion","starComfort","tumble","kickStance","mildWind","esSupport","heal","provoke","decreaseAgi","coin","increasing","sight","ruwach","falconDetect","trapRemove","classSpirit","sightBlaster","quagmire","iceWall","suiton","shadowLeap","ninjaSoul","mirrorImage","cracker","pneuma","hunterTrap","autoGuard","shrink","defender","twohandQuicken","onehandQuicken","advancedAdrenaline","adjustment","madnessCancel","magicalBullet","gatlingFever","hammerFall","weaponPerfection","maximizeWeapon","adrenaline","overthrust","enchantPoison","aspersio","elementalEndow","armorEndow","elementField","magicRod","endure","energyCoat","hindsight","enemyElement","stoneCurse","dispell","spellbreaker","poisonReact","detoxify","cure","loud","gloria","impositio","kyrie","lexAeterna"].includes(skill.kind);
}
function survivorConfiguredSupportRanks(character, weaponType, shield) {
  const accept=id=>survivorEntrySupports.has(id)||survivorAutomaticSupport(id);
  const ranks=survivorEquipmentGrantedRanks(character,weaponType,shield,accept);
  for(const [id,rank] of Object.entries(survivorLearnedRanks(character,weaponType,shield,accept)))
    ranks[id]=Math.max(ranks[id]??0,rank);
  return ranks;
}
function survivorSupportPreferenceKey(character,custom=false){
  const key=character?.id&&character?.job?character.id+"-"+(character.advanced?"high-"+character.rebirthJob+"-":"")+(character.emperor?"star_emperor":character.job):null;
  return key&&custom?"custom_"+key:key;
}
function survivorClimaxLevel(preferences,key,max){
  const selected=preferences?.climaxLevels?.[key];
  return Number.isInteger(selected)&&selected>=1?Math.min(max,selected):max;
}
// Renewal db/re/status.yml EndOnStart, pinned 1c330583. Only statuses on the
// performer compete. Enemy debuffs do not cancel the player's songs.
const survivorSongGroups=[
 ["ro_sr_gentletouch_change","ro_sr_gentletouch_revitalize"],
 ["ro_sp_soulgolem","ro_sp_soulshadow","ro_sp_soulfalcon","ro_sp_soulfairy"],
 ["ro_ba_whistle","ro_ba_assassincross","ro_ba_poembragi","ro_ba_appleidun"],
 ["ro_so_firewalk","ro_so_electricwalk"],
 ["ro_rl_heat_barrel","ro_rl_p_alter","madness_canceller"],
 ["ro_gs_adjustment","madness_canceller"],
 ["ro_dc_humming","ro_dc_fortunekiss"],
 ["ro_cg_moonlit","ro_bd_richmankim","ro_bd_eternalchaos","drum_battlefield","ro_bd_ringnibelungen","lokis_veil","siegfried"],
 ["ro_mi_rush_windmill","ro_mi_echosong"],
 ["ro_wa_swing_dance","ro_wa_symphony_of_lover","ro_wa_moonlit_serenade"],
 ["ro_wm_dance_with_wug","ro_wm_lerads_dew","ro_wm_sircleofnature","ro_wm_unlimited_humming_voice"],
 ["ro_ko_kahu_enten","ro_ko_hyouhu_hubuki","ro_ko_kazehu_seiran","ro_ko_dohu_koukai"]
];
function survivorSongPeers(id){
 return [...new Set(survivorSongGroups.filter(group=>group.includes(id)).flat())];
}
function survivorResolveSongs(ranks){
 const active={},blocked={};
 for(const [id,n] of Object.entries(ranks)){
  const other=survivorSongPeers(id).find(peer=>active[peer]>0);
  if(other&&n>0)blocked[id]=other;
  else active[id]=n;
 }
 return {active,blocked};
}
// Ancilla changes Lex's element, so an existing Holy build must opt in.
function survivorDisabledSupports(preferences,key){
  const disabled=new Set(preferences?.supportDisabled?.[key]??[]);
  if(preferences?.ancillaEnabled?.[key]!==true)disabled.add("ro_ab_ancilla");
  return disabled;
}
function survivorSupportSelection(character,ranks,custom=false){
  const key=survivorSupportPreferenceKey(character,custom);
  const preferences=typeof survivorUi!=="undefined"?survivorUi?.preferences:null;
  const disabled=survivorDisabledSupports(preferences,key);
  const priority=preferences?.supportPriorities?.[key]??[];
  const selected=Object.fromEntries([...new Set([...priority,...Object.keys(ranks)])].filter(id=>Object.hasOwn(ranks,id)&&!disabled.has(id)).map(id=>[id,id==="ro_ag_climax"?survivorClimaxLevel(preferences,key,ranks[id]):ranks[id]]));
  return survivorResolveSongs(selected).active;
}
function survivorPersistentBuff(id){
 if(survivorRenewal[id]?.druid&&drLimited.includes(survivorRenewal[id].druid))return false;
 if(survivorEntrySupports.has(id))return true;
 const s=survivorRenewal[id];
 if(!s)return false;
 if(["SA_CASTCANCEL","PF_MEMORIZE","PF_FOGWALL","SO_WARMER","SO_ELEMENTAL_SHIELD","NC_REPAIR","NC_F_SIDESLIDE","NC_B_SIDESLIDE"].includes(s.key))return false;
 if(["SU_STOOP","SU_TUNAPARTY","SOA_TOTEM_OF_TUTELARY","SU_TUNABELLY","SOA_SOUL_GATHERING","SH_KI_SUL_WATER_SPRAYING","AB_CHEAL","AB_HIGHNESSHEAL","AB_EPICLESIS","AB_PRAEFATIO","CD_REPARATIO","CD_DILECTIO_HEAL"].includes(s.key))return false;
 if(s.key==="NW_TACTICAL_REPOSITIONING"||s.key==="RL_RICHS_COIN")return false;
 if(s.key==="SS_SHINKIROU_GUNSHU"||s.key==="SS_NOBORU")return false;
 if(s.kind==="highSupport")return s.key!=="PA_GOSPEL"&&(!s.key.endsWith("STANCE")||s.key==="IG_ATTACK_STANCE"||s.key==="IG_GUARD_STANCE")&&!s.control&&!["KO_ZANZOU","KO_YAMIKUMO","KG_KAGEMUSYA","SR_CRESCENTELBOW","SR_LIGHTNINGWALK","SR_GENTLETOUCH_CURE","ST_REJECTSWORD","PA_SACRIFICE","LG_EXEEDBREAK","GC_CREATENEWPOISON","GC_ANTIDOTE","LG_KINGS_GRACE","ALL_FULL_THROTTLE"].includes(s.key);
 return ["spear_quicken","fury","madness_canceller","ro_gs_adjustment","ro_gs_increasing"].includes(id)||["defender","twohandQuicken","onehandQuicken","advancedAdrenaline","magicalBullet","weaponPerfection","maximizeWeapon","adrenaline","overthrust","energyCoat","hindsight","loud","gloria","impositio","autoGuard","shrink","suffragium"].includes(s.kind);
}
function survivorStartBuffs(game){
 if(!game.drEntryPlayed){
  for(const [id,rank] of Object.entries(game.loadout.survivorPassiveRanks??{})){
   const s=survivorRenewal[id];
   if(rank&&drEntryVisual(s)&&game.stats.ext?.upper?.druid?.[s.druid]){
    drImpact(game,game.player,drEffect(s));game.drEntryPlayed=true;
   }
  }
 }
 const active=game.survivorPermanentSkills=new Set();
 for(const id of survivorEntrySupports){
  if(game.passives?.get(id)>0){active.add(id);game.addBuff("ro_"+id,1,Infinity,id);}
  else game.buffs?.delete("ro_"+id);
 }
 if(game.loadout.survivorConsumables)survivorStartRunes(game);
 // Apply entry buffs before Berserk, independent of the saved skill order.
 const priority=id=>id==="ro_lk_berserk"?2:id==="ro_ig_guardian_shield"?1:0;
 const entry=[...game.weapons].sort((a,b)=>priority(a.id)-priority(b.id));
 for(const w of entry){
  if(w.id==="ro_gc_poisoningweapon"&&!game.loadout.survivorConsumables?.poison)continue;
  if(!survivorPersistentBuff(w.id)||!(game.loadout.survivorSupportRanks?.[w.id]>0))continue;
  const s=survivorRenewal[w.id],aim={kind:"self",e:game.player};
  if(s.key==="SO_SPELLFIST"&&!survivorSpellFistBolts.some(id=>survivorSpellFistRank(game,id)>0)){
   game.survivorRenewalBuffs?.delete(w.id);
   game.buffs?.delete("ro_"+w.id);
   continue;
  }
  active.add(w.id);
  if(game.survivorRenewalBuffs?.get(w.id)?.until===Infinity)continue;
  if(!(s.upper?survivorUpperCast(game,w,s,aim):survivorRenewalSupport(game,w,s,aim)))active.delete(w.id);
  else if(!game.buffs?.has("ro_"+w.id)&&w.id!=="ro_shc_potent_venom")game.addBuff?.("ro_"+w.id,1,Infinity,w.id);
 }
 // Entry-only skills have no cast event. Share one animation for matching cues.
 if(game.fx&&game.fxRoom?.()&&typeof coffeePlayImpact==="function"){
   const played=new Set();
   for(const [id,rank] of Object.entries(game.loadout.survivorSupportRanks??{})){
     if(!rank||!game.buffs?.has("ro_"+id))continue;
     const kind=survivorRenewal[id]?.kind;
     if(!survivorEntrySupports.has(id)&&!["selfSong","classSpirit","mildWind","starComfort","starFusion","kickStance","tumble"].includes(kind))continue;
     const fx=survivorSupportPreloadFx[id]??"str_concentration";
     if(!played.has(fx))coffeePlayImpact(game,game.player,fx);
     played.add(fx);
   }
 }
 // Potent Venom may be listed before EDP. Only display it when its requirement is active.
 if(!game.stats?.ext?.edpRank)game.buffs?.delete("ro_ro_shc_potent_venom");
}
// The learned rank drives the formula. A new weapon starts at run rank 1.
// Restoring a run must keep existing rolls and must not duplicate weapons.
function survivorEquipEntryAttacks(game,restored=false){
  // Preserve existing upgrade rolls, but never resurrect a disabled attack.
  if(restored&&game.loadout.survivorAttackDisabled?.length){
    const disabled=new Set(game.loadout.survivorAttackDisabled.filter(id=>id!==game.basicAttack&&survivorAttackCard(id)));
    game.weapons=game.weapons.filter(w=>!disabled.has(w.id));
    game.slots=game.slots.filter(id=>!disabled.has(id));
  }
  for(const [id,level] of Object.entries(game.loadout.survivorAttackRanks??{})){
    if(!(level>0)||!survivorAttackCard(id)||!survivorRenewalAllowed(id)||!we[id]?.create||id===game.basicAttack)continue;
    if(!game.weapons.some(w=>w.id===id))game.addWeapon(id,false);
    if(!game.slots.includes(id))game.slots.push(id);
  }
}
function survivorEquipLoadoutSupports(game,restored=false){
  let ranks={...game.loadout.survivorSupportRanks};
  if(!game.loadout.survivorSupportRanks)for(const row of game.loadout.starts??[]){
    if(survivorAutomaticSupport(row.skill))ranks[row.skill]=Math.max(ranks[row.skill]??0,row.level??1);
  }
  const resolved=survivorResolveSongs(ranks);
  ranks=resolved.active;
  if(Object.keys(resolved.blocked).length)game.loadout.survivorSupportRanks=ranks;
  game.survivorSelfSongs={};
  for(const id of survivorSelfSongs){const rank=Math.min(survivorRenewal[id].rank,Math.max(0,Math.floor(Number(ranks[id])||0)));if(rank){game.survivorSelfSongs[id]=rank;game.addBuff?.("ro_"+id,1,Infinity,id);}else game.buffs?.delete("ro_"+id);}
  game.survivorFusionCarried=Number(ranks.union)>0;
  game.survivorFusionPending=null;
  if(game.survivorFusionCarried&&Number(ranks.ro_sl_star)>0)game.addBuff?.("ro_union",1,Infinity,"union");else game.buffs?.delete("ro_union");
  game.survivorStarComfort={};
  for(const id of ["ro_sg_sun_comfort","ro_sg_moon_comfort","ro_sg_star_comfort"]){const rank=Math.min(4,Math.max(0,Math.floor(Number(ranks[id])||0)));if(rank){game.survivorStarComfort[id]=rank;game.addBuff?.("ro_"+id,1,Infinity,id);}else game.buffs?.delete("ro_"+id);}
  game.survivorTumble=Number(ranks.ro_tk_dodge)>0;
  game.survivorTumbleUntil=0;
  if(game.survivorTumble)game.addBuff?.("ro_ro_tk_dodge",1,Infinity,"ro_tk_dodge");else game.buffs?.delete("ro_ro_tk_dodge");
  game.survivorKickStances=Object.values(survivorKickStances).map(row=>row[0]).filter(id=>Number(ranks[id])>0);
  game.survivorKickCombo=null;
  for(const [id] of Object.values(survivorKickStances)){if(game.survivorKickStances.includes(id))game.addBuff?.("ro_"+id,1,Infinity,id);else game.buffs?.delete("ro_"+id);}
  game.survivorMildWindRank=Math.max(0,Math.min(7,Math.floor(Number(ranks.mild_wind)||0)));
  game.survivorMildWind=game.survivorMildWindRank?survivorMildWindElement(game.survivorMildWindRank):null;
  if(game.survivorMildWind)game.addBuff?.("ro_mild_wind",1,Infinity,"mild_wind");
  else game.buffs?.delete("ro_mild_wind");
  if(game.survivorSpirit?.carried)game.survivorSpirit=null;
  for(const [id,rank] of Object.entries(ranks))if(rank>0&&survivorRenewal[id]?.kind==="classSpirit"){
    game.survivorSpirit={id,until:Infinity,carried:true};
    game.addBuff?.("ro_"+id,1,Infinity,id);
  }
  const disabled=new Set(game.weapons.filter(w=>survivorRenewal[w.id]?.kind==="hide"||(survivorAutomaticSupport(w.id)&&!Object.hasOwn(ranks,w.id))).map(w=>w.id));
  if(disabled.size){game.weapons=game.weapons.filter(w=>!disabled.has(w.id));game.slots=game.slots.filter(id=>!disabled.has(id));}
  const restoredOrder=restored?new Map():null;
  for(const [id,level] of Object.entries(ranks)){
    if(!survivorAutomaticSupport(id))continue;
    if(!survivorSkillGearFits(we[id],game.loadout.weapon?.wtype,game.loadout.shield,game.loadout.weapon?.itemId))continue;
    const rank=Math.min(survivorRenewal[id].rank,Math.max(1,Math.floor(Number(level)||1)));
    let weapon=game.weapons.find(w=>w.id===id);
    if(!weapon){game.addWeapon(id,false);weapon=game.weapons.find(w=>w.id===id);}
    if(weapon){
      restoredOrder?.set(id,weapon);
      weapon.survivorBaseRank=rank;
      if(survivorNativeSupportIds.has(id)){
        weapon.level=rank;
        survivorApplyNativeCastTime(weapon);
      }
      game.slots=game.slots.filter(slot=>slot!==id);
    }
  }
  if(restoredOrder?.size>1){
    // Reorder support entries in place, keeping their individual timers.
    const ordered=restoredOrder.values();
    game.weapons=game.weapons.map(w=>restoredOrder.get(w.id)===w?ordered.next().value:w);
  }
}

function survivorBaseSkillRank(game, weapon) {
  const max = survivorRenewal[weapon.id]?.rank ?? 1;
  return Math.max(1, Math.min(max, weapon.survivorCastRank ?? game.loadout?.survivorAttackRanks?.[weapon.id] ?? game.loadout?.survivorSupportRanks?.[weapon.id] ?? weapon.survivorBaseRank ?? (game.loadout?.survivorAttackRanks ? 1 : weapon.rank) ?? 1));
}

function survivorApplyNativeCastTime(weapon){
  const skill=survivorRenewal[weapon.id];
  if(skill?.cast!==undefined||skill?.fixed!==undefined)survivorSetSkillCastTime(weapon,skill);
}

function survivorIndependentCooldown(game,weapon){
  const skill=survivorRenewal[weapon.id];
  const frontier=game.capsuleUntil?.frontierSet>game.time&&game.stats?.ext?.renewalLoadout?.capsuleProcs?.frontierSet;
  const reduction=frontier?.job==="windhawk"&&skill?.key==="WH_GALESTORM"?150:
    frontier?.job==="inquisitor"?({IQ_EXPOSION_BLASTER:200,IQ_BLAZING_FLAME_BLAST:300}[skill?.key]??0):0;
  const seconds=Math.max(0,survivorRenewalValue(skill?.cd,survivorBaseSkillRank(game,weapon))-reduction+(game.stats?.ext?.renewalLoadout?.skillWeapons?.cooldowns?.[skill?.key]??0))/1000;
  const perk=game.survivorCustomPerks&&gauntletActive(game);
  return perk?.level?gauntletSeconds(seconds,perk.level):seconds;
}
function survivorDelayRate(game,weapon,delta=0){
  const ext=game.stats?.ext;
  return Math.max(0,Math.min(1,(weapon.mod(game).cd??0)+((game.stats.haste??0)+(ext?.chestHaste??0))/5+delta+
    (ext?.songDelay??0)+(ext?.renewalLoadout?.skillWeapons?.delay??0)/100+(ext?.newPoison===12723?.1:0)));
}
function survivorSkillSharedDelay(game,weapon,delta=0){
  const skill=survivorRenewal[weapon.id];
  if(!skill)return 0;
  const base=Math.max(0,survivorRenewalValue(skill.delay,survivorBaseSkillRank(game,weapon)))/1000*(game.survivorCrest==="wind3"&&skill.magic&&skill.element==="Wind"?.5:1);
  return base*survivorSpiritDelayMultiplier(game,weapon.id)*(1-survivorDelayRate(game,weapon,delta));
}
function survivorAllowsPaceCard(game,weapon){
  if(!game)return true;
  if(weapon.id===game.basicAttack){
    const base=game.stats.ext?.renewalDerived?.equipmentAspd;
    return Number.isFinite(base)&&survivorRunAspdRate(game)<survivorRunAspdCap;
  }
  return !!survivorRenewal[weapon.id]&&survivorSkillSharedDelay(game,weapon)>1e-9;
}
function survivorRunAspect(game,w,key){
  const stats=game.stats,up=game.sharedUpgrades?.(w)?.up??w.up??{};
  if(key==="area")return (stats.areaRun??0)+(game.skillMod?.(w.id)?.areaRun??0)+(up.area??0);
  return (stats.reachMult??1)-1-(stats.reachBase??0)+(up.reach??0);
}
function survivorCappedAspect(game,w,key){
  if(key==="cd")return !survivorAllowsPaceCard(game,w);
  if(key==="area"||key==="reach")return survivorRunAspect(game,w,key)>=(key==="area"?3:1.5)-1e-9;
  return false;
}
function survivorAspectCaps(game,id){
  if(!survivorCardRun(game))return;
  return soloRules(survivorUi.preferences,game.survivorCardJob??game.classDef.id)[survivorPriorityId(id,game)]?.aspectCaps;
}
function survivorWithinAspectCaps(game,card){
  if(!card.upgrade)return true;
  const caps=survivorAspectCaps(game,card.id);
  if(!caps)return true;
  const weapon=game.weapons.find(w=>w.id===card.id);
  if(!weapon)return false;
  const history=weapon.history,pending=[];
  for(const part of card.upgrade.parts??[card.upgrade]){
    if(soloBlockedAspects(caps,history,pending).has(part.aspect))return false;
    pending.push(part);
  }
  return true;
}
function survivorWrapPaceCards(weapon){
  if(weapon.survivorPaceWrapped)return;
  weapon.survivorPaceWrapped=true;
  const original=weapon.rollPart;
  if(typeof original!=="function")return;
  weapon.rollPart=function(...args){
    const game=args[6],caps=game&&survivorAspectCaps(game,this.id);
    if(caps){
      const history=this.history;
      const blocked=soloBlockedAspects(caps,history,args[1]?[args[1]]:[]);
      args[5]=new Set([...(args[5]??[]),...blocked]);
    }
    if(game)for(const key of ["cd","area","reach"]){
      if(survivorCappedAspect(game,this,key))args[5]=new Set([...(args[5]??[]),key]);
    }
    return original.apply(this,args);
  };
}
function survivorApplyNativeSkillRank(game, weapon){
  if(survivorNativeAttackIds.has(weapon.id)&&!survivorRenewalNativeOverrides.has(weapon.id)){
    weapon.level=survivorBaseSkillRank(game,weapon);
    survivorApplyNativeCastTime(weapon);
    const skill = survivorRenewal[weapon.id];
    weapon.finalCooldown=game=>survivorIndependentCooldown(game,weapon);
  }
}

function survivorRidingLearned(character){
  return (inheritedSkills(character).peco??0)>0;
}

function survivorRelocationLearned(character){
  return !!survivorSkillTree.jobs[character?.job]&&(inheritedSkills(character).ro_mo_bodyrelocation??0)>0;
}

function survivorHasRelocation(game){
  return !!(game.loadout?.survivorRelocation||
    (game.stats?.ext?.renewalLoadout?.capsuleProcs?.angelRelocation&&
     game.survivorRenewalBuffs?.get("ro_hn_breakinglimit")?.until>game.time));
}
function survivorManualRelocation(game){
  if(survivorBerserkBlocks(game))return false;
  if(game?.state!=="playing"||!survivorHasRelocation(game)||!game.walk||
     game.player.dead||game.weapons.some(weapon=>weapon.casting)||
     survivorBladeStopActive(game)||survivorSteelBodyActive(game)||renewalPlayerStatusBlocks(game,"move"))return false;
  const {x,y,facingX,facingY}=game.player;
  if(!Number.isFinite(facingX)||!Number.isFinite(facingY))return false;
  survivorMoveSkill(game,facingX*180,facingY*180,180);
  if(game.player.x===x&&game.player.y===y)return false;
  coffeePlayImpact(game,game.player,"str_angelus");
  return true;
}

function survivorEstimationLearned(character){
  return !!survivorRenewal.ro_wz_estimation&&!!survivorSkillTree.jobs[character?.job]&&(inheritedSkills(character).ro_wz_estimation??0)>0;
}
function survivorManualEstimation(game){
  if(survivorBerserkBlocks(game))return false;
  if(!survivorRenewal.ro_wz_estimation||!game||game.state!=="playing"||!game.loadout?.survivorEstimation)return false;
  const target=game.priorityEnemies(20,288).find(e=>!e.dead&&!e.removed&&!(e.hiddenUntil>game.time)&&survivorOriginalMonster(e)&&(!game.walk?.lineClear||game.walk.lineClear(game.player.x,game.player.y,e.x,e.y)));
  return !!target&&survivorEstimationCast(game,null,survivorRenewal.ro_wz_estimation,target);
}

 // Card 4525: one roll per successful Raid cast, independent of hit count.
 // Pinned rAthena widebleeding.cpp: 100% base status chance after proc.
 function survivorKrakenRaidProc(game,random=ge){
   const rows=game.stats.ext?.renewalLoadout?.equipmentSkills?.onSkillAutocasts??[];
   const rate=rows.filter(row=>row.trigger==="RG_RAID"&&row.skill==="NPC_WIDEBLEEDING"&&row.level===1&&row.flag===1).reduce((sum,row)=>sum+row.rate,0);
   if(rate<=0||random()>=Math.min(1,rate/1000))return false;
   const {x,y}=game.player,half=2.5*32;
   for(const enemy of new Set(game.enemiesInRadius(x,y,Math.SQRT2*half))){
     if(Math.abs(enemy.x-x)>half||Math.abs(enemy.y-y)>half||enemy.hiddenUntil>game.time)continue;
     survivorGunBleeding(game,enemy,1,108,random,"card_kraken",1);
   }
   return true;
 }

function survivorApplyKyrieShield(game,id,rank,seconds,refresh=false){
  if (!refresh && survivorKyrieActive(game)) return false;
  const hp=Math.floor(game.stats.maxHp*(10+2*rank)/100);
  if(!(hp>0))return false;
  game.survivorKyrie={until:game.time+seconds,hp,hits:5+Math.floor(rank/2)};
  game.addBuff("ro_"+id,1,seconds,id);
  return true;
}

// Equipment status effects that require explicit enemy timers or poison ticks.
function survivorEquipmentExtendedStatus(game,enemy,hit,damage,random=Math.random){
 if(!(damage>0)||enemy.dead||enemy.removed||!(enemy.hp>0)||survivorEnemyStatusImmune(enemy)||hit.final||hit.part||hit.survivorEquipmentProc||hit.survivorRightLanded===false||hit.survivorCritical===undefined)return;
 const rates=game.stats.ext?.renewalLoadout?.statusRates?.attack??{};
 for(const [status,duration,field] of [["sleep",10,"survivorSleepUntil"],["silence",10,"survivorSilenceUntil"],["curse",10,"survivorCurseUntil"]]){
  if(!(rates[status]>0)||enemy[field]>game.time)continue;
  const outcome=survivorMonsterStatus(game,enemy,status,Math.min(1,rates[status]/10000),duration);
  if(outcome.chance>0&&random()<outcome.chance)enemy[field]=game.time+outcome.duration;
 }
 if(rates.poison>0)survivorEnvenomPoison(game,enemy,1,random,{chance:Math.min(1,rates.poison/10000),duration:18,source:"equipment_poison"});
}
