import './native-host.mjs';
import assert from 'node:assert/strict';
import {existsSync, readFileSync, unlinkSync, writeFileSync} from 'node:fs';
import {resolve, sep} from 'node:path';
import {pathToFileURL} from 'node:url';

const output = pathToFileURL(resolve(process.argv[2] ?? 'dist') + sep);
const main = new URL('build/main-B5fPZH1M.js', output);
const probe = new URL(`build/survivor-test-${process.pid}.mjs`, output);
let source = readFileSync(main, 'utf8');
const boot = source.lastIndexOf('LV().catch(');
const end = source.indexOf(';export{', boot);
assert.ok(boot >= 0 && end > boot, 'Could not locate browser bootstrap');
source = source.slice(0, boot) + 'Promise.resolve()' + source.slice(end);
for (const [original, substitute] of [
  ['this.world3d=new UE(this.map,document.getElementById("stage"))', 'this.world3d=new NativeWorld(this.map)'],
  ['this.ambient=new _T(this.map),this.mapEffects=new yN(this.map)', 'this.ambient=new NativeWorld(this.map),this.mapEffects=new NativeWorld(this.map)'],
  ['this.player=new fc(t,s)', 'this.player=new NativeAvatar(t,s)'],
]) {
  assert.ok(source.includes(original), original);
  source = source.replace(original, substitute);
}
source += '\n' + readFileSync(new URL('native-simulation-api.js', import.meta.url), 'utf8');
source += '\nexport const survivorAudit={Is,yg,OI,Oc,we,re,be,Mn,pt,Ae,Ao,survivorSkillTree,survivorRenewal,survivorRegisterSourceSkills,survivorAttackCard,survivorAutomaticSupport,survivorRenewalImpactFx,survivorThrownFx,survivorManualTrapRemoval,survivorPreviewCharacter,survivorEquipPreviewWeapons};';
writeFileSync(probe, source, {flag: 'wx'});
let q;
try {
  ({survivorAudit: q} = await import(probe));
} finally {
  unlinkSync(probe);
}

const prefix=new URL('assets/',output);
const json=name=>JSON.parse(readFileSync(new URL(name,prefix)));
const manifest=json('manifest.json');
q.re.icons=new Map(Object.entries(manifest.icons));
q.survivorRegisterSourceSkills();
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
for(const path of Object.values(q.survivorRenewalImpactFx)){
 const file=manifest.str[path]??manifest.sprites[path];
 assert.ok(file&&existsSync(new URL(file,prefix)),path);
}
for(const [path] of Object.values(q.survivorThrownFx))assert.ok(existsSync(new URL(manifest.fxTextures[path],prefix)),path);
const m=json('maps/endless/map.json');
const map={...m, walk:{w:m.collision.w,h:m.collision.h,mask:new Uint8Array(readFileSync(new URL('maps/endless/'+m.collision.file,prefix)))},
 warps:m.warps??[],fires:m.fires??[],lights:m.lights??[],name:'endless',ambient:null};
const empty=q.Mn.EMPTY;
const dirs=Array.from({length:8},()=>Array(128).fill(empty));
const sheet={loaded:true,textures:[empty],frames:[],action:()=>({delay:100,dirs,sounds:{}})};
q.re.sheet=()=>sheet;q.re.sheetInfo=q.re.sheet;q.re.loadSheets=async()=>{};q.re.manifest=manifest;
q.Is.prototype.setStageMood=()=>{};
q.re.maps.set(q.pt.prontera.map,map);
const app={renderer:new Proxy({},{get:()=>()=>{}}),stage:new q.be,canvas:document.createElement('canvas'),ticker:{add(){},remove(){}},screen:{width:1280,height:720}};
const events=new Proxy({},{get:()=>()=>{}});
// Create the conditions that normally come from a prior stance, buff or action.
function prepareAttack(game, skill, id, target) {
  if (["tornado_kick", "heel_drop", "roundhouse", "counter_kick"].includes(id)) {
    game.survivorKickCombo = {id, target, until: 20};
  }
  if (id === "ro_nj_issen") {
    game.survivorRenewalBuffs = new Map([["ninja_soul", {until: 20, apply() {}}]]);
  }
  if (skill.coins) game.survivorCoins = 10;
  if (id === "ro_wz_sightrasher") game.survivorSightUntil = 20;
  if (id === "beast_strafing") {
    game.survivorSpirit = {id: "ro_sl_hunter", until: 20};
    game.survivorBeastComboUntil = 20;
  }
  if (id === "chain_combo" || id === "combo_finish") game.survivorMonkCombo = {next: id, until: 20};
  if (id === "grimtooth" || id === "raid") {
    game.survivorHideSkill = "hiding";
    game.hiddenUntil = 20;
  }
  if (id === "esma") game.survivorEsmaUntil = 20;
}

function verifyAttack(game, skill, id) {
  const offsets = [[35, 0], [64, 10], [90, -15]];
  const monster = id === "ro_pr_turnundead" ? "zombie"
    : id === "beast_strafing" || id === "ro_gs_bullseye" ? "smokie" : "lunatic";
  const enemies = offsets.map(([x, y]) => game.spawnEnemy(monster, 1, false,
    {x: game.player.x + x, y: game.player.y + y}));
  prepareAttack(game, skill, id, enemies[0]);
  const basic = game.weapons.find(weapon => weapon.id === game.basicAttack);
  if (basic) basic.timer = 1e8;
  game.spawnHold = true;
  game.god = true;
  game.expNext = 1e12;
  for (const enemy of enemies) enemy.hp = enemy.maxHp = 1e7;
  const hit = game.damageEnemy.bind(game);
  let damage = 0;
  game.damageEnemy = (enemy, amount, info) => {
    const before = enemy.hp;
    const result = hit(enemy, amount, info);
    if (info?.src === id || (id === "abracadabra" && info?.src && info.src !== game.basicAttack)) {
      assert.ok(Number.isFinite(amount), id);
      damage += before - enemy.hp;
    }
    return result;
  };
  const affected = () => damage > 0 || (id === "venom_dust" && enemies.some(enemy => enemy.poisons.size));
  for (let frame = 0; frame < 450 && !affected(); frame++) {
    enemies.forEach((enemy, i) => {
      enemy.x = game.player.x + offsets[i][0];
      enemy.y = game.player.y + offsets[i][1];
    });
    game.tick(1 / 30);
  }
  assert.ok(affected(), "no damage or poison under the activation conditions");
}

// Exercise automatic supports with an enemy present and a wounded player.
// Conditional and reactive effects may need separate fixtures before they can fire.
function observeSupport(game, weapon, id) {
  const kind = q.survivorRenewal[id].kind;
  const distance = kind === "hammerFall" ? 24 : kind === "iceWall" ? 160
    : ["hunterTrap", "shadowLeap"].includes(kind) ? 96 : 40;
  const monster = id === "signum_crucis" ? "zombie" : id === "ro_pr_lexdivina" ? "elder_willow" : "lunatic";
  const enemy = game.spawnEnemy(monster, 1, false, {x: game.player.x + distance, y: game.player.y});
  const status = {ro_al_cure: "blind", ro_tf_detoxify: "poison", ro_pr_strecovery: "curse"}[id];
  if (status) game.survivorPlayerStatuses = {[status]: 20};
  if (id === "ro_nj_shadowjump") {
    game.survivorHideSkill = "hiding";
    game.hiddenUntil = 20;
  }
  if (id === "ro_nj_bunsinjyutsu") game.survivorRenewalBuffs = new Map([["ninja_soul", {until: 20, apply() {}}]]);
  if (id.startsWith("ro_gs_") || id === "madness_canceller") game.survivorCoins = 10;
  if (id === "ro_kn_onehand") game.survivorSpirit = {id: "ro_sl_knight", until: 20};
  if (id === "ro_bs_adrenaline2") game.survivorSpirit = {id: "ro_sl_blacksmith", until: 20};
  if (id === "union") game.survivorSpirit = {id: "ro_sl_star", until: 20};
  if (id === "ro_sa_magicrod" || id === "ro_sa_spellbreaker") {
    const cast = {enemy, at: 1, cancelled: false};
    enemy.survivorPendingCasts = new Set([cast]);
    game.survivorIncomingSingleMagic = new Set([cast]);
  }
  if (id === "detecting") {
    game.stats.ext.renewalFalconry = true;
    Object.assign(enemy,{hiddenUntil:20,survivorConcealedUntil:20,survivorConcealOwnsHidden:true});
  }
  if (id === "ro_sa_dispell") Object.assign(enemy,{guard:100,guardUntil:20});
  if (kind === "trapRemove") {
    game.stats.ext.renewalFalconry = true;
    game.survivorHunterTraps = [{x:game.player.x+24,y:game.player.y,end:20}];
    assert.equal(q.survivorManualTrapRemoval(game,id),true);
    assert.equal(game.survivorHunterTraps.length,0);
    return true;
  }
  const basic = game.weapons.find(candidate => candidate.id === game.basicAttack);
  if (basic) basic.timer = 1e8;
  game.spawnHold = true;
  game.god = true;
  game.expNext = 1e12;
  enemy.hp = enemy.maxHp = 1e7;
  if (id === "auto_counter") {
    weapon.timer = 0;
    weapon.onPlayerHit(game, enemy);
  }
  for (let frame = 0; frame < 450; frame++) {
    game.hp = Math.max(1, game.stats.maxHp * .4);
    enemy.x = game.player.x + distance;
    enemy.y = game.player.y;
    game.tick(1 / 30);
    if (weapon.casts > 0 || game.activeBuffs().some(buff => buff.skill === id)) {
      if (status) assert.equal(game.survivorPlayerStatuses[status], undefined, "status was not cleared");
      return true;
    }
  }
  return false;
}

const checked=new Set(), failures=[], attackFailures=[], supportFailures=[];
let supportCount=0, supportActivated=0;

let attackCount=0, attackRanks=0, restoredAttacks=0, passiveStats=0;
const passiveSpecialCases=new Set([
  "ro_sm_fatalblow", "dagger_throwing", "chain_action", "peco",
  "ro_rg_snatcher", "ro_sg_feel", "ro_sg_hate", "ro_sg_knowledge",
]);
for(const [job,entry] of Object.entries(q.survivorSkillTree.jobs)){
 for(const target of entry.skills){
  const id=target.id;
  if(checked.has(id))continue;
  checked.add(id);
  const skill=q.survivorRenewal[id],def=q.we[id];
  if(def.kind==="utility")continue;
  const previewCharacter=q.survivorPreviewCharacter(job);
  if(!q.survivorEquipPreviewWeapons(previewCharacter,[id])){
    failures.push([job,id,"No compatible preview equipment"]);
    continue;
  }
  let c={...q.OI(job,true),id:'qa',job,jobLevel:50,level:99,look:{gender:'m',hair:0,hairColor:0,cloth:0},roSkills:{[id]:target.max}};
  if(id==="brandish_spear")c.roSkills.peco=1;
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
   g=new q.Is(app,q.Oc(c),{},loadout,events,"prontera");
   const rank=Math.min(target.max,skill.rank);
   if(q.survivorAttackCard(id)){
    assert.equal(loadout.survivorAttackRanks[id],rank);
    const card=g.freshChoices().find(card=>card.id===id);
    assert.ok(card,'missing card');
    g.pendingLevelUps=1;
    g.choose(card);
    assert.equal(g.skillLevel(id),1);
    attackCount++;
    try {
      const saved = JSON.parse(JSON.stringify(g.snapshot()));
      g.destroy();
      g = new q.Is(app,q.Oc(c),{},loadout,events,"prontera");
      g.restore(saved);
      assert.equal(g.skillLevel(id),1,"saved attack missing after restore");
      restoredAttacks++;
      verifyAttack(g,skill,id);
      attackRanks++;
      for(let learnedRank=1;learnedRank<rank;learnedRank++){
        const adjusted={...loadout,survivorAttackRanks:{...loadout.survivorAttackRanks,[id]:learnedRank}};
        g.destroy();
        g=new q.Is(app,q.Oc(c),{},adjusted,events,"prontera");
        g.restore(saved);
        try {
          verifyAttack(g,skill,id);
          attackRanks++;
        } catch(error) {
          throw Error(`Lv.${learnedRank}: ${error.message}`);
        }
      }
    } catch(error) {
      attackFailures.push([job,id,error.message]);
    }
   }else if(q.survivorAutomaticSupport(id)){
    assert.equal(loadout.survivorSupportRanks[id],rank);
    const weapon = g.weapons.find(w=>w.id===id);
    assert.equal(weapon?.survivorBaseRank,rank,'support absent');
    supportCount++;
    try {
      if (observeSupport(g,weapon,id)) supportActivated++;
      else supportFailures.push([job,id,"no activation observed"]);
    } catch (error) {
      supportFailures.push([job,id,error.message]);
    }
   }else if(def.kind==="passive"){
    assert.equal(g.passiveRank.get(id),rank);
    const withPassive=JSON.stringify(g.stats);
    g.passiveRank.delete(id);
    g.passives.delete(id);
    g.recomputeStats();
    if(!passiveSpecialCases.has(id)){
      assert.notEqual(JSON.stringify(g.stats),withPassive,"passive did not alter combat stats");
      passiveStats++;
    }
   }else if(id==="ro_wz_estimation"){
    assert.equal(loadout.survivorEstimation,true);
   }else if(id==="ro_mo_bodyrelocation"){
    assert.equal(loadout.survivorRelocation,true);
   }else throw Error('no battle route');
  }catch(error){failures.push([job,id,error.message]);}
  finally{g?.destroy();}
 }
}
assert.deepEqual([...checked].sort(),Object.keys(q.survivorRenewal).sort());
for(const [job,id,error] of [...failures,...attackFailures,...supportFailures])console.error(job,id,error);
console.log(`${checked.size-failures.length}/${checked.size} skills passed built-client configuration checks`);
console.log(`${attackCount-attackFailures.length}/${attackCount} attack skills produced a hit or poison in the built engine; ${attackRanks} learned ranks cast, ${restoredAttacks} skills restored before casting`);
console.log(`${supportCount-supportFailures.length}/${supportCount} supports completed the activation checks; ${supportActivated} produced an observed action or buff`);
console.log(`${passiveStats} passive cases modified combat stats; ${passiveSpecialCases.size} conditional or prerequisite cases checked for configuration`);
process.exit(failures.length || attackFailures.length || supportFailures.length ? 1 : 0);
