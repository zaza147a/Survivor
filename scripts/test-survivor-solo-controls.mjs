import "./test-survivor-economy.mjs";
import "./test-survivor-loot-goals.mjs";
import "./test-survivor-hud-layout.mjs";
import "./test-survivor-combat-inspect.mjs";
import "./test-survivor-play-options.mjs";
import "./test-survivor-combat-report.mjs";
import "./test-survivor-combat-benchmark.mjs";
import "./test-survivor-loadout-tools.mjs";
import "./test-survivor-vault.mjs";
import {readFileSync} from "node:fs";
import {runInNewContext} from "node:vm";
import "./test-survivor-combat-perf.mjs";
import "./test-survivor-job-skills.mjs";
import "./test-survivor-background-novice.mjs";
import {test} from "node:test";
import {bindSoloControls,retryLootSnapshot,autoSellRunLoot} from "./survivor-solo-controls.mjs";
import assert from "node:assert/strict";
import {chooseSoloBuild, exportSoloSave, parseSoloSave, pickSoloBuild, pickSoloPriority, pickSoloAspect, pickSkillUpgrade, readSoloSettings, restoreSoloSave, soloAllowsSkill, soloChestAllowed, soloSetChestBans, soloChestBans, soloMovement, soloWarningClear, soloPriority, soloRules} from "./survivor-solo-controls.mjs";

test("smart landing waits for every overlapping warning to clear and respects the walking margin",()=>{
  const circle={x:40,y:0,r:24,enemy:{}};
  const rect={box:{x0:30,x1:60,y0:-16,y1:16},enemy:{}};
  const game={survivorBossWarnings:new Set([circle,rect])};
  assert.equal(soloWarningClear(game,40,0),false);
  assert.equal(soloWarningClear(game,79,0),false);
  assert.equal(soloWarningClear(game,80,0),true);
  circle.cancelled=true;
  assert.equal(soloWarningClear(game,40,0),false);
  assert.equal(soloWarningClear(game,75,0),false);
  assert.equal(soloWarningClear(game,76,0),true);
  rect.enemy.dead=true;
  assert.equal(soloWarningClear(game,40,0),true);
  rect.enemy={removed:true};
  assert.equal(soloWarningClear(game,40,0),true);
});

test("smart movement checks real ring, cone and angled line footprints",()=>{
  const zone={enemy:{},kind:"ring",x:0,y:0,r0:64,r:128};
  const game={survivorBossWarnings:new Set([zone])};
  const safe=(x,y)=>soloWarningClear(game,x,y);
  assert.ok(safe(0,0)&&!safe(49,0)&&!safe(120,0)&&safe(145,0));
  Object.assign(zone,{kind:"cone",ang:Math.PI-.05,half:.3});
  assert.ok(!safe(-85,-4)&&safe(80,0)&&!safe(19,0)&&safe(-180,0));
  Object.assign(zone,{kind:"line",ang:Math.PI/4,len:160,w:40});
  assert.ok(!safe(90,90)&&safe(80,-80)&&safe(-30,-30)&&safe(140,140));
});

function memoryStorage(entries = {}) {
  const values = new Map(Object.entries(entries));
  return {
    get length() { return values.size; },
    key(i) { return [...values.keys()][i] ?? null; },
    getItem(key) { return values.get(key) ?? null; },
    setItem(key, value) { values.set(key, value); },
    removeItem(key) { values.delete(key); },
  };
}

const characters = "survivor-solo.characters.v1";
test("ASPD toggles the panel without changing retry, speed or farming", t=>{
  const storage=memoryStorage(), nodes={};
  const getElementById=id=>nodes[id]??={options:[],replaceChildren(){},setAttribute(k,v){this[k]=v;}};
  const original=globalThis.document;
  t.after(()=>{if(original)globalThis.document=original;else delete globalThis.document;});
  globalThis.document={getElementById};
  const ui=bindSoloControls({storage});
  ui.update({speed:3,mode:"smart",retry:true});
  const before=ui.preferences, button=nodes["solo-pace"];
  assert.equal(button["aria-expanded"],"true");
  button.onclick();
  assert.equal(button["aria-expanded"],"false");
  assert.deepEqual(readSoloSettings(storage),{...before,panelCollapsed:true});
  button.onclick();
  assert.equal(button["aria-expanded"],"true");
  assert.deepEqual(readSoloSettings(storage),before);
});

test("card and chest settings follow the promotion after reload",t=>{
  const storage=memoryStorage(),original=globalThis.document,nodes={};
  globalThis.document={getElementById:id=>nodes[id]??={options:[],replaceChildren(){},setAttribute(){}}};
  t.after(()=>{if(original)globalThis.document=original;else delete globalThis.document});
  let ui=bindSoloControls({storage});
  ui.setJob("alchemist","alchemist");
  ui.update({autoCards:true,priorities:{alchemist:["a"]},chestPriorities:{alchemist:["b"]}});
  ui.setJob("genetic","alchemist");
  assert.deepEqual(ui.preferences.priorities.genetic,["a"]);
  assert.deepEqual(ui.preferences.chestPriorities.genetic,["b"]);
  ui.update({autoCards:false,chestPriorities:{alchemist:["b"],genetic:["c"]}});
  ui=bindSoloControls({storage});
  ui.setJob("alchemist","alchemist");
  assert.equal(ui.preferences.autoCards,true);
  ui.setJob("genetic","alchemist");
  assert.equal(ui.preferences.autoCards,false);
  assert.deepEqual(ui.preferences.chestPriorities.genetic,["c"]);
});

test("remember expeditions, converters and retry after reload and import",()=>{
  const key="survivor-solo.automation.v1";
  const maps={sewer:{sourceId:"prt_sewb4",finalId:"golden_thief_bug"}};
  const expeditions={hero:{worldCrow:{GC_DARKCROW:true,SHC_FATAL_SHADOW_CROW:false},stage:"sewer",maps,meal:10,converter:"fire",endow:"ro_pr_aspersio",arrow:"ghost",wind:"water",integration:"wind",fist:"lightning",fragment:"earth",spirit:"high_poison",mado:"on"},other:{stage:"payon",maps:{},converter:"",endow:"off"},third:{stage:"payon",maps:{},converter:"",endow:"enchant_poison"}};
  const storage=memoryStorage({[characters]:"[]",[key]:JSON.stringify({expeditions,retry:true})});
  const copy=memoryStorage();
  restoreSoloSave(copy,exportSoloSave(storage));
  const bad=memoryStorage({[key]:JSON.stringify({expeditions:{hero:{endow:"fire",wind:"poison",fragment:"ghost",fist:"bash",spirit:"firebolt",integration:"holy",mado:"yes"}}})});
  for(const field of ["endow","wind","fragment","fist","spirit","integration","mado"])assert.equal(readSoloSettings(bad).expeditions.hero[field],undefined);
  for(const store of [storage,copy]){
    assert.deepEqual(readSoloSettings(store).expeditions,expeditions);
    assert.equal(readSoloSettings(store).retry,true);
  }
});

test("chest spending does not lower 1:1 settlement or affect auto sales",()=>{
  const game={zeny:25000,survivorEarnedZeny:30000};
  const first=retryLootSnapshot(null,game,{kept:[],zeny:1200});
  assert.equal(first.zeny,31200);
  assert.equal(retryLootSnapshot(first,{zeny:0,survivorEarnedZeny:500}).zeny,31700);
  assert.equal(retryLootSnapshot(null,{zeny:123}).zeny,123);
});

test("live retry loot counts pickups once, separates grades and tracks sales",()=>{
  const gear=quality=>({id:1101,quality,affixes:[]});
  const game={runCards:[4001,4001],runEggs:[9001],runLoot:[gear(0),gear(2)],zeny:12};
  const sale=autoSellRunLoot(game.runLoot,0,()=>10);
  const first=retryLootSnapshot(null,game,sale);
  assert.equal(first.sales,10);
  const next={runCards:[4001],runLoot:[gear(0)],zeny:5};
  const preview=retryLootSnapshot(first,next);
  assert.deepEqual(retryLootSnapshot(first,next),preview);
  assert.equal(preview.zeny,27);
  assert.equal(preview.runs,2);
  assert.deepEqual([...preview.items.values()].map(x=>[x.kind,x.count]),
    [["卡片",3],["寵物蛋",1],["裝備",1],["裝備",1]]);
  assert.equal(retryLootSnapshot(null,next).zeny,5);
});
test("retry loot retains protected copies, never re-adds sold copies or credits previews",()=>{
  const kept={id:1101,quality:0,cards:[4001]},sold={id:1101,quality:0};
  const run={runLoot:[sold,kept],zeny:10};
  const plan=autoSellRunLoot(run.runLoot,0,()=>7);
  const preview=retryLootSnapshot(null,run,{kept:plan.kept});
  const first=retryLootSnapshot(null,run,plan);
  assert.equal(preview.zeny,10);
  assert.deepEqual([...first.items.values()],[{kind:"裝備",id:1101,quality:0,count:1}]);
  assert.deepEqual(preview.items,first.items);
  const allSold=retryLootSnapshot(null,{runLoot:[sold]},{kept:[],zeny:7});
  assert.equal(allSold.items.size,0);
  const second=retryLootSnapshot(first,{runLoot:[sold]},{kept:[],zeny:7});
  assert.deepEqual(second.items,first.items);
  assert.equal(second.zeny,24);
});
const account = "survivor-solo.account.v1";
const run = "survivor-solo.run.v1.example";
const character = {id: "example", name: "測試", job: "swordsman", look: {hair: 1}, equipped: {}, slot: 0};

test("Ancilla changes element only for characters that explicitly opted in",()=>{
 const key="survivor-solo.automation.v1";
 const storage=memoryStorage({[key]:JSON.stringify({ancillaEnabled:{"hero-priest":true,other:false,old:1,"":true}})});
 assert.deepEqual(readSoloSettings(storage).ancillaEnabled,{"hero-priest":true});
 assert.equal(readSoloSettings(memoryStorage({})).ancillaEnabled,undefined);
});

test("supports 3× independently of farming, automatic cards and retries", () => {
  const storage = memoryStorage({
    "survivor-solo.automation.v1": JSON.stringify({speed: 3, mode: "smart", autoCards: false, retry: true}),
  });
  assert.deepEqual(readSoloSettings(storage), {speed: 3, mode: "smart", autoCards: false, retry: true, priorities: {}, aspectPriorities: {}, castRules: {}, skillRules: {}, chestPriorities: {}, chestRules: {}, autoSellQuality: -1, attackDisabled: {}, supportDisabled: {}, supportPriorities: {}});
});

test("auto card priority stays per job and only ranks skills in the current hand", () => {
  const settings = "survivor-solo.automation.v1";
  const original = memoryStorage({
    [settings]: JSON.stringify({priorities: {
      swordsman: ["bash", "provoke", "bash", null],
      mage: ["fire_bolt"],
    }}),
  });
  const restored = memoryStorage();
  restoreSoloSave(restored, exportSoloSave(original));
  const prefs = readSoloSettings(restored);
  const idOf = card => card.id;
  const provoke = {id: "provoke", rank: 2};
  const bash = {id: "bash", rank: 1};
  const swordPriority = soloPriority(prefs, "swordsman");
  assert.deepEqual(swordPriority, ["bash", "provoke"]);
  assert.equal(pickSoloPriority([provoke, bash], swordPriority, idOf), bash);
  assert.equal(pickSoloPriority([provoke, {id: "potion"}], swordPriority, idOf), provoke);
  assert.equal(pickSoloPriority([bash], soloPriority(prefs, "mage"), idOf), undefined);
  assert.deepEqual(soloPriority(prefs, "archer"), []);
});

test("keeps job bans, caps and stars in backups and redraws only eligible skills", () => {
  const settings = "survivor-solo.automation.v1";
  const original = memoryStorage({
    [settings]: JSON.stringify({skillRules: {
      swordsman: {
        bash: {cap: 5},
        magnum: {star: true},
        provoke: {banned: true},
        shield_bash: {cap: -1},
      },
    }}),
  });
  const restored = memoryStorage();
  restoreSoloSave(restored, exportSoloSave(original));
  const prefs = readSoloSettings(restored);
  const rules = soloRules(prefs, "swordsman");
  assert.equal(rules.shield_bash, undefined);
  assert.deepEqual(soloRules(prefs, "mage"), {});
  const bash = {id: "bash", rank: 5}, magnum = {id: "magnum", rank: 1};
  const bad = [{id: "bash", rank: 6}, {id: "provoke", rank: 1}, {id: "potion", rank: 0}];
  const allows = card => card.id !== "potion" && soloAllowsSkill(rules, card.id, card.rank);
  const pick = cards => pickSoloBuild(cards, ["bash", "magnum"], rules, card => card.id) ?? cards[0];
  let redrawCount = 0;
  const options = {allows, pick, constrained: true, redraw: predicate => {
    redrawCount++;
    return [...bad, bash, magnum].filter(predicate);
  }};
  assert.equal(chooseSoloBuild([bash, magnum], options), magnum);
  assert.equal(redrawCount, 0);
  assert.equal(chooseSoloBuild(bad, options), magnum);
  assert.equal(redrawCount, 1);
  assert.equal(chooseSoloBuild(bad, {...options, redraw: () => []}), null);
  assert.equal(chooseSoloBuild([bad[2]], {...options, constrained: false}), bad[2]);
});

test("chest builds keep their own rules and reject slot replacements, over-cap upgrades and bans", () => {
  const storage = memoryStorage({
    "survivor-solo.automation.v1": JSON.stringify({
      priorities: {mage: ["fire_bolt"]},
      chestPriorities: {mage: ["wand", "boots"]},
      chestRules: {mage: {wand: {cap: 2}, boots: {star: true}, helm: {banned: true}}},
    }),
  });
  const restored = memoryStorage();
  restoreSoloSave(restored, exportSoloSave(storage));
  const settings = readSoloSettings(restored);
  assert.deepEqual(soloPriority(settings, "mage"), ["fire_bolt"]);
  assert.deepEqual(soloPriority(settings, "mage", "chest"), ["wand", "boots"]);
  assert.deepEqual(soloRules(settings, "swordsman", "chest"), {});
  const rules = soloRules(settings, "mage", "chest");
  const slots = new Map([["hand", {item: "wand", vals: [1, 2]}]]);
  const wand = {slot: "hand", item: "wand"}, boots = {slot: "feet", item: "boots"};
  const allows = card => soloChestAllowed(slots, rules, new Set(["belt"]), card);
  assert.equal(allows(wand), false);
  assert.equal(allows({slot: "hand", item: "sword"}), false);
  assert.equal(allows({slot: "head", item: "helm"}), false);
  assert.equal(allows({slot: "waist", item: "belt"}), false);
  assert.equal(allows(boots), true);
  assert.equal(chooseSoloBuild([wand], {
    allows,
    pick: cards => pickSoloBuild(cards, soloPriority(settings, "mage", "chest"), rules, card => card.item),
    redraw: predicate => [wand, boots].filter(predicate),
    constrained: true,
  }), boots);
});

test("farming avoids nearby enemies, seeks loot and respects wall probes", () => {
  const game = {
    player: {x: 100, y: 100}, bounds: {x0: 0, y0: 0, x1: 200, y1: 200}, time: 0,
    pickups: [{x: 148, y: 100}], enemiesInRadius: () => [{x: 110, y: 100}],
  };
  assert.ok(soloMovement(game, "smart").x < 0);
  game.enemiesInRadius = () => [];
  assert.ok(soloMovement(game, "smart").x > 0);
  game.walk = {resolve: (x, y) => [x, y]};
  assert.deepEqual(soloMovement(game, "smart"), {x: 0, y: 0});
  assert.deepEqual(soloMovement(game, "still"), {x: 0, y: 0});
});

test("backs up all Survivor characters, shared equipment and active runs without touching other games", () => {
  const original = memoryStorage({
    [characters]: JSON.stringify([character]),
    [account]: JSON.stringify({inventory: [{uid: "sword", itemId: 1101}], cards: {"4001": 2}}),
    [run]: JSON.stringify({v: 1, time: 123}),
    "ro-survivors.stages-seen.v1.example": '["prontera"]',
    "ro-survivors.stages-seen.v1.unrelated": '["other"]',
  });
  const serialized = exportSoloSave(original);
  assert.equal(parseSoloSave(serialized).characterCount, 1);
  const target = memoryStorage({"other-game": "safe", "survivor-solo.pets.v1": "{}"});
  assert.equal(restoreSoloSave(target, serialized), 1);
  assert.equal(target.getItem(account), original.getItem(account));
  assert.equal(target.getItem(run), original.getItem(run));
  assert.equal(target.getItem("other-game"), "safe");
  assert.equal(target.getItem("ro-survivors.stages-seen.v1.unrelated"), null);
  assert.equal(target.getItem("survivor-solo.pets.v1"), null);
});

test("invalid backups and storage errors leave the previous save intact", () => {
  const storage = memoryStorage({[characters]: "[]"});
  assert.throws(() => restoreSoloSave(storage, '{"format":"other"}'));
  const set = storage.setItem;
  storage.setItem = (key, value) => {
    if (value === JSON.stringify([character])) throw Error("storage full");
    set(key, value);
  };
  const next = exportSoloSave(memoryStorage({[characters]: JSON.stringify([character])}));
  assert.throws(() => restoreSoloSave(storage, next), /storage full/);
  assert.equal(storage.getItem(characters), "[]");
});

test("support selections and ordering survive export and import",()=>{
 const key="survivor-solo.automation.v1";
 const original=memoryStorage({[key]:JSON.stringify({supportDisabled:{"example-mage":["sight","sight"]},supportPriorities:{"example-mage":["heal","sight"]}})});
 const restored=memoryStorage();restoreSoloSave(restored,exportSoloSave(original));
 const prefs=readSoloSettings(restored);
 assert.deepEqual(prefs.supportDisabled,{"example-mage":["sight"]});
 assert.deepEqual(prefs.supportPriorities,{"example-mage":["heal","sight"]});
});

test("attack carry preferences survive save export independently per character and job",()=>{
 const original=memoryStorage({"survivor-solo.automation.v1":JSON.stringify({attackDisabled:{"example-mage":["firebolt","firebolt",null],"example-merchant":["mammonite"],"other-mage":["coldbolt"]}})});
 const restored=memoryStorage();
 restoreSoloSave(restored,exportSoloSave(original));
 assert.deepEqual(readSoloSettings(restored).attackDisabled,{"example-mage":["firebolt"],"example-merchant":["mammonite"],"other-mage":["coldbolt"]});
});


test("auto sell is opt-in and preserves unidentified, modified, high quality and unknown-price drops",()=>{
 const plain={id:1,quality:0},blue={id:2,quality:2},hidden={id:1,quality:0,unid:true},refined={id:1,quality:0,refine:1},unknown={id:3,quality:0},carded={id:1,quality:0,cards:[4001]};
 const loot=[plain,blue,hidden,refined,unknown,carded],price=i=>i.id===1?124:null;
 assert.deepEqual(autoSellRunLoot(loot,-1,price),{kept:loot,zeny:0,count:0});
 assert.deepEqual(autoSellRunLoot(loot,0,price),{kept:loot.slice(1),zeny:124,count:1});
 assert.equal(autoSellRunLoot([plain],0,price,Number.MAX_SAFE_INTEGER).count,0);
});

 test("upgrade priority survives settings and ranks multi-part cards",()=>{
 const prefs=readSoloSettings(memoryStorage({"survivor-solo.automation.v1":JSON.stringify({aspectPriorities:{mage:["count","dmg","count"],archer:["targets"]}})}));
 assert.deepEqual(prefs.aspectPriorities.mage,["count","dmg"]);
 const damage={id:"fire_bolt",upgrade:{aspect:"dmg"}}, count={id:"fire_bolt",upgrade:{parts:[{aspect:"area"},{aspect:"count"}]}};
 assert.equal(pickSoloAspect([damage,count],prefs.aspectPriorities.mage),count);
 assert.equal(pickSoloAspect([count,damage],["dmg","count"]),damage);
 });

test("reject ambiguous equipment and malformed card data before replacing a save",()=>{
 const item={uid:"sword",itemId:1102};
 const storage=memoryStorage({[characters]:"[]",[account]:"{}"});
 for(const invalid of [{inventory:[item,item],cards:{}},{inventory:[{...item,cards:"4001"}],cards:{}},
   {inventory:[item],cards:{4001:-1}},{inventory:[{...item,cards:[{}]}],cards:{}}]){
   const serialized=exportSoloSave(memoryStorage({[characters]:"[]",[account]:JSON.stringify(invalid)}));
   assert.throws(()=>restoreSoloSave(storage,serialized),/背包或卡片/);
   assert.equal(storage.getItem(account),"{}");
 }
});

test("each skill and basic attack keeps its own upgrade order after reload",()=>{
 const stored={skillRules:{thief:{envenom:{aspects:["dmg","area","bad","dmg"]},atk_dagger:{aspects:["area","dmg"]}}}};
 const prefs=readSoloSettings(memoryStorage({"survivor-solo.automation.v1":JSON.stringify(stored)}));
 const rules=prefs.skillRules.thief;
 assert.deepEqual(rules.envenom.aspects,["dmg","area"]);
 const offers=["envenom","atk_dagger"].flatMap(id=>["area","dmg"].map(aspect=>({id,upgrade:{aspect}})));
 const pair=[offers[0],offers[2]];
 assert.equal(pickSkillUpgrade(pair,undefined,rules,[],c=>c.id),offers[2]);
 assert.equal(pickSkillUpgrade(pair,offers[0],rules,[],c=>c.id),offers[0]);
 assert.equal(pickSkillUpgrade(pair,undefined,{},[],c=>c.id),undefined);
 const pick=chosen=>pickSkillUpgrade(offers,chosen,rules,["area"],c=>c.id);
 assert.equal(pick(offers[0]),offers[1]);
 assert.equal(pick(offers[3]),offers[2]);
 assert.equal(pickSkillUpgrade(offers,offers[1],{},["area"],c=>c.id),offers[0]);
});

test("per-character cast intervals and priority are independent from card settings",()=>{
 const key="survivor-solo.automation.v1";
 const prefs=readSoloSettings(memoryStorage({[key]:JSON.stringify({castRules:{
   "hero-mage":{firebolt:{priority:1,interval:4.5},coldbolt:{priority:2},bad:{priority:1.1,interval:-3}},
   "other-mage":{firebolt:{interval:10}},
   rogue:{firebolt:{disabled:true},coldbolt:{disabled:true,priority:2,interval:4},basic:{disabled:true},bad:{disabled:"true"}}
 }})}));
 assert.deepEqual(prefs.castRules["hero-mage"],{firebolt:{priority:1,interval:4.5},coldbolt:{priority:2,interval:0}});
 assert.equal(prefs.castRules["other-mage"].firebolt.interval,10);
 // Discard retired cast switches, keeping the original priority and interval.
 assert.deepEqual(prefs.castRules.rogue,{coldbolt:{priority:2,interval:4}});
 assert.deepEqual(prefs.skillRules,{});
});

test("bulk chest bans preserve targets and stars and exclude completed upgrades",()=>{
 const initial={wand:{cap:2,star:true},boots:{cap:1}};
 const all=soloSetChestBans(initial,["boots","wand","belt"],true);
 const slots=new Map(),run=new Set(["shield"]);
 assert.deepEqual(soloChestBans(slots,all,run),new Set(["shield","boots","wand","belt"]));
 const selected=soloSetChestBans(all,["wand","boots"],false);
 assert.equal(selected.wand.star,true);
 assert.equal(selected.wand.cap,2);
 slots.set("feet",{item:"boots",vals:[1]});
 slots.set("hand",{item:"wand",vals:[1]});
 assert.deepEqual(soloChestBans(slots,selected,run),new Set(["shield","belt","boots"]));
 slots.get("hand").vals.push(1);
 assert.ok(soloChestBans(slots,selected,run).has("wand"));
 assert.equal(initial.wand.banned,undefined);
 assert.equal(all.wand.banned,true);
 assert.equal(run.size,1);
});

test("smart farming closes on visible shooters, holds in range, then clears the next", () => {
  const melee = {x:20,y:0}, first = {x:280,y:0,def:{ranged:true}};
  const next = {x:440,y:0,def:{ranged:true}};
  const blocked = {x:0,y:90,def:{ranged:true}};
  const game = {
    player:{x:0,y:0}, bounds:{x0:-600,y0:-600,x1:600,y1:600}, time:0,
    pickups:[{x:-90,y:0}], enemiesInRadius:()=>[melee,blocked,next,first],
    walk:{lineClear:(x,y,tx,ty)=>ty===0,resolve:(x,y,tx,ty)=>[tx,ty]}
  };
  for (const enemy of [first,next]) {
    for (let tick=0;tick<50;tick++) {
      const move=soloMovement(game,"smart");
      if (!move.x) break;
      assert.equal(move.x,1);
      game.player.x+=10;
      game.time+=0.05;
    }
    assert.ok(Math.abs(enemy.x-game.player.x)<=55);
    assert.deepEqual(soloMovement(game,"smart"),{x:0,y:0});
    enemy.dead=true;
  }
  assert.ok(soloMovement(game,"smart").x<0);
});

test("a ranged player can stop earlier, ignoring dead, hidden and removed targets",()=>{
  const target={x:180,y:0,range:6};
  const game={time:1,player:{x:0,y:0},bounds:{x0:-500,y0:-500,x1:500,y1:500},
    pickups:[{x:-90,y:0}],enemiesInRadius:()=>[target]};
  const run=()=>soloMovement(game,"smart",e=>e.range>3,true);
  assert.deepEqual(run(),{x:0,y:0});
  for(const prop of ["removed","hiddenUntil","dead"]){
    game.time++;
    target[prop]=10;
    assert.equal(run().x,-1);
    delete target[prop];
  }
});

import {canRebirth, rebirth, switchJob, firstJobs, secondParents} from "./survivor-ro-job-progress.mjs";

test("rebirth tests current Job and Base independently for every playable job",()=>{
  for (const job of [...firstJobs,...Object.keys(secondParents)]) {
    const c={job,level:99,jobLevel:50};
    const supported=["priest","wizard","monk","knight","crusader","rogue","assassin","hunter","alchemist","star_gladiator","dancer","bard","sage","blacksmith"].includes(job);
    assert.equal(canRebirth(c),supported);
    assert.equal(canRebirth({...c,jobLevel:60}),supported);
    assert.equal(canRebirth({...c,level:98}),false);
    assert.equal(canRebirth({...c,jobLevel:49,jobProgress:{mage:{level:50}}}),false);
    assert.equal(canRebirth({...c,rebirths:1}),supported);
  }
});

import {CharacterExperience,jobCap,jobCost} from "./survivor-renewal-experience.mjs";
test("rebirth retains regular jobs and never shares their ranks, points or equipment changes",()=>{
  for (const target of ["priest","wizard","monk","knight","crusader","rogue","assassin","hunter","alchemist"]){
    const base=secondParents[target],original={level:99,job:target,jobLevel:50,jobExp:0,stats:{str:51},roSkills:{old:8},equipped:{weapon:"a"},jobProgress:{[base]:{level:50,skills:{oldBase:1}},[base==="mage"?"merchant":"mage"]:{level:25,skills:{fire:3}}}};
    const high=rebirth(original,target);
    assert.ok(high?.advanced);
    assert.equal(high.level,99);
    assert.equal(high.job,base);
    assert.equal(high.jobLevel,1);
    assert.equal(jobCap(high),50);
    assert.equal(jobCost(1,high),100);
    assert.deepEqual(high.roSkills,{});
    assert.equal(switchJob(high,target,true),null);
    assert.equal(switchJob(high,base==="mage"?"merchant":"mage",true),null);
    high.stats.str=65;
    high.jobLevel=50;
    const promoted=switchJob(high,target,true);
    assert.equal(jobCap(promoted),70);
    assert.equal(jobCost(1,promoted),1354);
    const xp=new CharacterExperience(promoted);
    xp.kill(99,0,1354);
    assert.equal(xp.jobLevel,2);
    promoted.jobLevel=70;
    const ordinary=switchJob(JSON.parse(JSON.stringify(promoted)),target);
    assert.equal(ordinary.stats.str,51);
    assert.equal(ordinary.jobLevel,50);
    assert.deepEqual(ordinary.roSkills,{old:8});
    assert.equal(switchJob(ordinary,base==="mage"?"merchant":"mage").jobLevel,25);
    assert.equal(rebirth(ordinary,target),null);
    assert.equal(switchJob(ordinary,base,true).stats.str,65);
    assert.equal(switchJob(ordinary,target,true).jobLevel,70);
  }
});

{
  const highRogue={job:"rogue",advanced:true,rebirthJob:"rogue",rebirths:1,jobLevel:50,
    jobProgress:{thief:{level:50},rogue:{level:50,skills:{},plagiarismSkill:"bash"}},
    highProgress:{thief:{level:50}},roSkills:{ro_st_preserve:1},plagiarismSkill:"soul_strike"};
  const normal=switchJob(highRogue,"rogue");
  assert.equal(normal.plagiarismSkill,"bash");
  assert.equal(switchJob(normal,"rogue",true).plagiarismSkill,"soul_strike");
}

import {availableRebirths,routeRecords,progressionJob} from "./survivor-ro-job-progress.mjs";
test("all independent high routes and Star Emperor coexist, in either order",()=>{
 const routes=Object.keys(upperRoutes).filter(id=>secondParents[id]&&id!=="star_gladiator"&&id!=="soul_linker");
 for(const order of [[...routes,"star_emperor"],["star_emperor",...routes.reverse()]]){
   const jobs=[...routes.map(id=>secondParents[id]),"taekwon","star_gladiator",...routes];
   const jobProgress=Object.fromEntries(jobs.map(job=>[job,{level:50,skills:{},stats:{str:10},equipment:{}}]));
   let c={job:"swordsman",level:99,jobLevel:50,stats:{str:10},jobProgress};
   let count=0;
   for(const target of order){
     const emperor=target==="star_emperor",base=emperor?"star_gladiator":secondParents[target];
     c=switchJob(c,emperor?base:target);
     assert.deepEqual(availableRebirths(c),[target]);
     c=rebirth(c,target);
     assert.equal(c.jobLevel,1);
     assert.equal(canRebirth(c),false);
     if(!emperor){
       count++;
       c.stats.str=10+count;
       c.jobLevel=50;
       c=switchJob(c,target,true);
     }else{
       assert.equal(jobCost(1,c),12800);
       assert.equal(c.stats.str,10);
     }
     assert.equal(c.rebirths??0,count);
     assert.equal(jobCap(c),70);
     c.jobLevel=65;c.jobExp=321;c.roSkills={[target]:2};
     c.equipped={weapon:target};
     c=JSON.parse(JSON.stringify(c));
     assert.equal(rebirth(switchJob(c,emperor?base:target),target),null);
   }
   assert.equal(Object.keys(routeRecords(c)).length,routes.length);
   for(const [i,target] of order.filter(x=>x!=="star_emperor").entries()){
     c=switchJob(c,secondParents[target],true,target);
     assert.equal(c.stats.str,11+i);
     assert.deepEqual(availableRebirths(switchJob(c,secondParents[target])),[]);
     c=switchJob(c,target,true,target);
     assert.equal(c.jobLevel,65);
     assert.equal(c.jobExp,321);
     assert.deepEqual(c.roSkills,{[target]:2});
     assert.equal(c.equipped.weapon,target);
     c=switchJob(c,"star_emperor");
     assert.equal(progressionJob(c),"star_emperor");
     assert.deepEqual(c.roSkills,{star_emperor:2});
     assert.equal(c.rebirths,routes.length);
   }
 }
});

import {upperRoutes,upperPromotion,promoteUpper} from "./survivor-ro-job-progress.mjs";
import {baseCost,baseCap,expPercent} from "./survivor-renewal-experience.mjs";
test("Soul Linker and Summoner progress independently without rebirth",()=>{
 for(const [job,base,level,target] of [["soul_linker",99,50,"soul_reaper"],["summoner",200,60,"spirit_handler"]]){
  const c={job,level:base,jobLevel:level,jobProgress:{taekwon:{level:50,skills:{}}},roSkills:{},stats:{},equipped:{}};
  assert.equal(promoteUpper({...c,level:base-1},target),null);
  assert.equal(promoteUpper({...c,jobLevel:level-1},target),null);
  let next=promoteUpper(c,target);
  assert.equal(next.upperJob,target);
  if(job==="soul_linker"){
    assert.equal(promoteUpper({...next,level:200,jobLevel:69},"soul_ascetic"),null);
    next=promoteUpper({...next,level:200,jobLevel:70},"soul_ascetic");
  }
  assert.equal(next.jobLevel,1);
  assert.equal(switchJob(switchJob(next,"mage"),job).upperJob,next.upperJob);
  assert.ok(traitAllocation(next).budget>0);
 }
});
test("all six upper routes reject early changes and preserve prior ranks across switches",()=>{
  for(const [job,[third,fourth]] of Object.entries(upperRoutes)){
    if(!secondParents[job]||job==="soul_linker")continue; // Direct promotions tested separately.
    const parent=secondParents[job],star=job==="star_gladiator";
    const ordinary={job,level:99,jobLevel:50,jobProgress:{[parent]:{level:40,skills:{}}},roSkills:{},stats:{},equipped:{}};
    assert.equal(upperPromotion(ordinary),null);
    let c=rebirth(ordinary,star?third:job);
    if(!star){
      c=switchJob({...c,jobLevel:50},job,true);
      for(const jobLevel of [49,50,69]) assert.equal(promoteUpper({...c,jobLevel},third),null);
      assert.equal(promoteUpper({...c,jobLevel:70,level:98},third),null);
      assert.equal(promoteUpper({...c,jobLevel:70},fourth),null);
      c=promoteUpper({...c,jobLevel:70,roSkills:{legacy:4}},third);
      assert.equal(c.priorJobLevel,70);
    }
    assert.equal(baseCap(c),200);
    assert.equal(jobCap(c),70);
    assert.equal(jobCost(69,c),924220092);
    assert.equal(promoteUpper({...c,level:199,jobLevel:70},fourth),null);
    assert.equal(promoteUpper({...c,level:200,jobLevel:69},fourth),null);
    c=promoteUpper({...c,level:200,jobLevel:70,jobExp:300},fourth);
    assert.equal(c.jobLevel,1);
    assert.equal(c.jobExp,0);
    assert.equal(c.priorJobLevel,70);
    assert.equal(upperPromotion(c),null);
    assert.equal(baseCap(c),285);
    assert.equal(jobCap(c),65);
    assert.equal(jobCost(59,c),13194183036);
    const parked=switchJob({...c,level:274,exp:430803653340,jobLevel:59,jobExp:13194183035},parent);
    const low=new CharacterExperience(parked);
    low.kill(274,1000,0);
    assert.equal(low.exp,430803653340);
    const restored=switchJob(JSON.parse(JSON.stringify(parked)),star?third:job,!star);
    assert.equal(restored.upperJob,fourth);
    if(!star)assert.equal(restored.roSkills.legacy,4);
    const xp=new CharacterExperience(restored);
    xp.kill(274,1,1);
    xp.restoreProgress();
    assert.deepEqual([xp.level,xp.exp,xp.jobLevel,xp.jobExp],[275,0,60,0]);
  }
});
test("Base and Job keep only the level bonus, including at both level extremes",()=>{
  for(let player=1;player<=275;player++)for(let mob=1;mob<=275;mob++){
    const d=mob-player;
    const expected=d>=3&&d<=15?140-5*Math.abs(d-10):100;
    assert.equal(expPercent(player,mob),expected);
  }
  for(const [level,mob,percent] of [[200,50,100],[1,275,100],[90,100,140]]){
    const run=new CharacterExperience({level,job:"wizard",jobLevel:1});
    run.kill(mob,100,200,77,5);
    assert.deepEqual([run.base,run.job],[(percent+77)*5,percent*10]);
  }
});
test("Taiwan experience boundaries",()=>{
  for(const [level,cost] of [[99,1272747],[199,651094164],[200,653047446],[230,2927566794],[243,16046447024],[265,353494822479],[274,430803653341]]){
    assert.equal(baseCost(level,"sky_emperor"),cost);
  }
});

import {traitKeys,traitAllocation,adjustTrait,traitBonuses} from "./survivor-ro-job-progress.mjs";
import {traitResistanceDamage} from "./survivor-renewal-stats.mjs";
test("traits respect the active route, Base budget, saved point caps and refunds",()=>{
  for(const [job,[third,fourth]] of Object.entries(upperRoutes)){
    if(!secondParents[job]||job==="soul_linker")continue; // Direct promotions tested separately.
    const parent=secondParents[job],star=job==="star_gladiator";
    const old={job,level:99,jobLevel:50,jobProgress:{[parent]:{level:50,skills:{}}}};
    let c=rebirth(old,star?third:job);
    if(!star)c=promoteUpper({...switchJob({...c,jobLevel:50},job,true),jobLevel:70},third);
    c={...c,level:200,jobLevel:70};
    assert.equal(adjustTrait(c,"POW",1),null);
    c=promoteUpper(c,fourth);
    assert.equal(traitAllocation(c).free,7);
    c.traits=adjustTrait(c,"POW",10);
    assert.equal(c.traits.POW,7);
    assert.equal(adjustTrait(c,"STA",1),null);
    c.traits=adjustTrait(c,"POW",-1);
    c.traits=adjustTrait(c,"CRT",1);
    assert.equal(traitBonuses(c).patk,2);
    assert.equal(traitBonuses(c).hplus,1);
    const lower=switchJob(c,parent);
    assert.equal(traitAllocation(lower).budget,0);
    assert.equal(traitBonuses(lower).atk,0);
    const back=switchJob(JSON.parse(JSON.stringify(lower)),star?third:job,!star);
    assert.deepEqual(back.traits,c.traits);
    c.level=275;
    for(const key of traitKeys.slice(0,3))c.traits=adjustTrait(c,key,110);
    assert.deepEqual([c.traits.POW,c.traits.STA,c.traits.WIS],[116,110,65]);
    assert.equal(traitAllocation(c).free,0);
    for(const POW of [-1,1.5,121,"100",Infinity]){
      assert.equal(traitBonuses({...c,traits:{POW}}).atk,0);
    }
    assert.equal(traitBonuses({...c,level:200,traits:{POW:8}}).atk,0);
    assert.equal(adjustTrait(c,"STR",1),null);
    c.level=285; c.traits={};
    for(const key of traitKeys.slice(0,3))c.traits=adjustTrait(c,key,120);
    assert.deepEqual([c.traits.POW,c.traits.STA,c.traits.WIS],[120,120,90]);
    assert.equal(adjustTrait(c,"POW",1),null);
    const stored=JSON.parse(JSON.stringify(switchJob(c,parent)));
    assert.deepEqual(traitAllocation(switchJob(stored,star?third:job,!star)).values,c.traits);
  }
  assert.equal(traitResistanceDamage(1000,0),1000);
  assert.equal(traitResistanceDamage(1000,100),840);
});

test("upgrade caps survive reload and count both parts of compound cards",async()=>{
 const {soloBlockedAspects}=await import("./survivor-solo-controls.mjs");
 const key="survivor-solo.automation.v1";
 const prefs=readSoloSettings(memoryStorage({[key]:JSON.stringify({skillRules:{thief:{
   atk_dagger:{aspectCaps:{area:2,reach:0,cd:1,dmg:-1,count:1.5,bad:3,new:0}},
   envenom:{aspectCaps:{area:4}}
 }}})}));
 const caps=prefs.skillRules.thief.atk_dagger.aspectCaps;
 assert.deepEqual(caps,{area:2,reach:0,cd:1});
 const history=[{aspect:"area"},{aspect:"cd"}];
 assert.deepEqual(soloBlockedAspects(caps,history),new Set(["reach","cd"]));
 assert.deepEqual(soloBlockedAspects(caps,history,[{aspect:"area"}]),new Set(["area","reach","cd"]));
 assert.equal(soloBlockedAspects(prefs.skillRules.thief.envenom.aspectCaps,history).size,0);
});

test("hidden battles consume real steps once, respect pause, level choices and settlement",async()=>{
 const {readFileSync}=await import("node:fs");
 const {runInNewContext}=await import("node:vm");
 const source=readFileSync(new URL("./survivor-solo-runtime.js",import.meta.url),"utf8");
 const clock=source.slice(source.indexOf("const survivorRetrySeconds="),source.indexOf("function survivorSettle("));
 let now=0,next=0,ticks=0,stopAt=Infinity;
 const tasks=new Map();
 const game={state:"playing",advance(dt){
   if(!dt)return;
   assert.equal(dt,1/60);
   if(++ticks===stopAt)this.state="levelup";
 }};
 const env={W:game,document:{hidden:false},Be:{autoPause:false},er:false,qc:2,Is:{STEP:1/60},
   performance:{now:()=>now},survivorNormalRun:()=>true,survivorCardRun:()=>true,survivorUi:{preferences:{autoCards:false}},
   _c:()=>game.state="paused",NV(){},setTimeout(fn){tasks.set(++next,fn);return next},clearTimeout(id){tasks.delete(id)}};
 runInNewContext(clock,env);
 const show=hidden=>{env.document.hidden=hidden;env.survivorClockVisibility()};
 const drain=()=>{for(let n=0;tasks.size&&n<100;n++)tasks.values().next().value();assert.equal(tasks.size,0)};
 env.survivorClockStart(game);
 show(true);now+=5000;env.survivorForeground(game,1);assert.equal(ticks,0);
 show(false);drain();assert.equal(ticks,600);
 env.survivorForeground(game,1);assert.equal(ticks,600);
 stopAt=620;show(true);now+=3000;show(false);drain();assert.equal(ticks,620);
 game.state="playing";env.Be.autoPause=true;
 show(true);now+=5000;show(false);drain();assert.equal(game.state,"paused");assert.equal(ticks,620);
 game.state="playing";env.survivorUi.preferences.retry=true;env.survivorUi.preferences.autoCards=true;
 stopAt=625;show(true);now+=2000;show(false);assert.equal(ticks,625);
 game.state="playing";drain();assert.equal(ticks,860);
 // Worker messages must advance battle before visibility changes. A late
 // message from an old tab cycle cannot charge the same interval twice.
 let worker;
 env.Blob=Blob;env.URL=URL;
 env.Worker=class{
   constructor(){worker=this}
   postMessage(delay){this.delay=delay}
   terminate(){this.closed=true}
 };
 show(true);assert.equal(worker.delay,50);
 now+=500;worker.onmessage();assert.equal(ticks,920);
 const old=worker;
 show(false);assert.ok(old.closed);old.onmessage();assert.equal(ticks,920);
 show(true);worker.onerror();assert.ok(worker.closed);
 now+=500;tasks.values().next().value();assert.equal(ticks,980);
 show(false);drain();
 show(true);game.state="over";now+=10000;show(false);drain();assert.equal(ticks,980);
});

import {soloGridClear,soloChestPoint} from "./survivor-solo-controls.mjs";
test("wall corners block impacts, chests stay on this side and smart movement abandons stuck drops",()=>{
  const walk={w:5,h:5,mask:new Uint8Array(25).fill(1),
    walkable(x,y){return x>=0&&y>=0&&x<100&&y<100&&this.mask[Math.floor(y/20)*5+Math.floor(x/20)]===1},
    impactClear(...args){return soloGridClear(this,20,...args)},
    resolve:(x,y,a,b)=>[a,b]};
  walk.mask[1]=0;
  assert.equal(walk.impactClear(10,10,30,30),false);
  assert.equal(walk.impactClear(30,30,10,10),false);
  assert.equal(walk.impactClear(10,10,30,31),true);
  assert.equal(walk.impactClear(10,10,30,29),false);
  const game={player:{x:10,y:10},walk,time:0,enemiesInRadius:()=>[],bounds:{x0:0,y0:0,x1:100,y1:100},pickups:[{x:50,y:10},{x:10,y:80}]};
  const [x,y]=soloChestPoint(game,50,10);
  assert.ok(x<20&&walk.walkable(x,y));
  assert.deepEqual(soloChestPoint(game,10,80),[10,80]);
  assert.equal(soloMovement(game,"smart").y,1);
  game.pickups.push({x:90,y:95});
  game.time=1.6;
  assert.notEqual(soloMovement(game,"smart").y,1);
  game.time=7;
  assert.equal(soloMovement(game,"smart").y,1);
});

test("party cards use personal exclusions and unlimited actions without solo speed or retry",async()=>{
  const {readFileSync}=await import("node:fs");
  const {runInNewContext}=await import("node:vm");
  const source=readFileSync(new URL("./survivor-solo-runtime.js",import.meta.url),"utf8");
  const section=(a,b)=>source.slice(source.indexOf("function "+a+"("),source.indexOf("function "+b+"("));
  const preferences={skillRules:{mage:{fire:{banned:true}}},chestRules:{mage:{p_cd:{banned:true}}}};
  const env={survivorUi:{preferences},soloRules,soloAllowsSkill,soloChestBans,survivorPriorityId:id=>id,
    coffeeTrainingId:"training",pt:{arena:{arena:true}}};
  runInNewContext(section("survivorNormalRun","survivorMount")+section("survivorBanned","survivorChooseLevelCard")+
    section("survivorChestBans","survivorChooseChestCard"),env);
  const game={stageId:"prontera",coop:{},classDef:{id:"mage"},banished:new Set(),banishedItems:new Set(),
    runItems:{slots:new Map()},perksLeft:{reroll:0}};
  assert.equal(env.survivorNormalRun(game),false);
  assert.equal(env.survivorBanned(game,"fire"),true);
  assert.equal(env.survivorChestBans(game).has("p_cd"),true);
  for(const key of ["reroll","reroll_card","banish","banish_up"])assert.equal(env.survivorFreeCardActions(game)[key],Infinity);
  for(const stageId of ["training","arena"])assert.equal(env.survivorFreeCardActions({...game,stageId}).reroll,0);
});

test("hunt closes on melee enemies while survival retreats, with independent target locks",()=>{
  const melee={x:80,y:0},blocked={x:0,y:65};
  const game={player:{x:0,y:0},time:0,pickups:[{x:-80,y:0}],
    bounds:{x0:-500,y0:-500,x1:500,y1:500},enemiesInRadius:()=>[blocked,melee],
    walk:{lineClear:(x,y,tx,ty)=>ty===0,resolve:(x,y,tx,ty)=>[tx,ty]}};
  assert.ok(soloMovement(game,"smart").x<0);
  assert.equal(soloMovement(game,"hunt").x,1);
  game.player.x=30;
  assert.deepEqual(soloMovement(game,"hunt"),{x:0,y:0});
  assert.ok(soloMovement(game,"smart").x<0);
  melee.dead=true;
  assert.ok(soloMovement(game,"hunt").x<0);
});

for(const mode of ["smart","hunt"])test(mode+" movement exits overlapping boss circles around walls before pursuing loot or shooters",()=>{
  const player={x:0,y:0},enemy={x:10,y:0,def:{ranged:true}};
  const walls=(x,y)=>Math.abs(x)>36&&y<74;
  const game={player,time:0,bounds:{x0:-340,x1:340,y0:-70,y1:340},
    enemiesInRadius:()=>[enemy],pickups:[{x:0,y:-16}],
    walk:{resolve:(x,y,tx,ty)=>walls(tx,ty)?[x,y]:[tx,ty]},
    survivorBossWarnings:new Set([{enemy,x:-48,y:0,r:112},{enemy,x:60,y:0,r:128}])};
  assert.deepEqual(soloMovement(game,"still"),{x:0,y:0});
  assert.deepEqual(soloMovement(game,"off"),{x:0,y:0});
  for(let i=0;i<90;i++){
    const v=soloMovement(game,mode);
    player.x+=v.x*6;player.y+=v.y*6;game.time+=1/30;
    assert.ok(!walls(player.x,player.y));
    if(i>45)for(const z of game.survivorBossWarnings)assert.ok(Math.hypot(player.x-z.x,player.y-z.y)>z.r);
  }
  game.survivorBossWarnings.clear();
  assert.ok(soloMovement(game,mode).y<0);
});

test("affix sale matches distinct requested stats at or above the thresholds across qualities",()=>{
  const gear=(...stats)=>({quality:4,affixes:stats.map(([stat,value])=>({stat,value}))});
  const rule={stats:{str:5,agi:5,luk:5}};
  const items=[gear(["str",6]),gear(["str",5],["agi",5]),gear(["str",5],["agi",5],["luk",5])];
  const safe={...gear(["dex",2]),safe:true};
  for(const need of [1,2,3]){
    const result=autoSellRunLoot([...items,safe,gear(["str",4])],4,()=>1,0,{...rule,need});
    assert.deepEqual(result.kept,[...items.slice(need-1),safe]);
    assert.equal(result.count,need);
  }
  assert.equal(autoSellRunLoot(items,4,()=>1,0,{stats:{},need:1}).count,0);
});

import {bankSurplusZeny,redeemZenyToken} from "./survivor-solo-controls.mjs";
test("token conservation, strict threshold, redemption survives inventory writes",()=>{
  const wallet={zeny:1000000000};
  assert.equal(bankSurplusZeny(wallet),0);
  wallet.zeny++;
  assert.equal(bankSurplusZeny(wallet),1);
  assert.equal(wallet.zeny,900000001);
  assert.ok(redeemZenyToken(wallet));
  assert.equal(bankSurplusZeny(wallet),0);
  assert.equal(wallet.zeny,1000000001);
  assert.equal(redeemZenyToken(wallet),false);
  wallet.zeny+=530000000;
  assert.equal(bankSurplusZeny(wallet),6);
  assert.equal(wallet.zeny,930000001);
  assert.equal(wallet.zenyTokens,6);
});

test("sell all ignores saved affix thresholds, still protects ineligible equipment",()=>{
  const fresh=[0,1,2,3,4].map(quality=>({quality,affixes:[{stat:"str",value:5}]}));
  const protectedItems=[{safe:true},{refine:1},{unid:true},{cards:[4001]},{jewels:[1]},{noPrice:true}].map(x=>({quality:4,...x}));
  const plan=autoSellRunLoot([...fresh,...protectedItems],5,item=>item.noPrice?null:20,0,{need:1,stats:{str:5}});
  assert.deepEqual(plan,{kept:protectedItems,zeny:100,count:5});
  assert.equal(readSoloSettings(memoryStorage({"survivor-solo.automation.v1":JSON.stringify({autoSellQuality:5})})).autoSellQuality,5);
});

for(const mode of ["smart","hunt"])test(mode+" reacquires distant MVP after dodge, ignoring loot and a previous shooter lock",()=>{
  const player={x:0,y:0},shooter={x:-220,y:0,def:{ranged:true}};
  const boss={x:1300,y:0,hp:100,def:{boss:"mvp"}};
  const game={player,time:0,bounds:{x0:-3000,x1:3000,y0:-3000,y1:3000},
    enemiesInRadius:()=>[shooter],pickups:[{x:-60,y:0}],bosses:[]};
  const move=()=>soloMovement(game,mode);
  assert.ok(move().x<0);
  game.bosses.push({x:-100,y:0,def:{boss:"mini"}},boss);
  assert.equal(move().x,1);
  game.survivorBossWarnings=new Set([{x:36,y:0,r:120,enemy:boss}]);
  for(let i=0;i<360;i++){
    const v=move();
    player.x+=v.x*5;player.y+=v.y*5;game.time+=1/30;
    if(i===0)assert.ok(player.x<0);
    if(i===40)game.survivorBossWarnings.clear();
  }
  assert.ok(Math.hypot(boss.x-player.x,player.y)<=55);
  assert.deepEqual(move(),{x:0,y:0});
  boss.dead=true;
  assert.ok(move().x<0);
  game.bosses=[];
  shooter.x=player.x+240;
  assert.ok(move().x>0);
});

test("hunt closes to the preferred rune radius only against a boss with a projectile basic",()=>{
  const boss={x:140,y:0,hp:100,def:{boss:"mvp"}};
  const game={player:{x:0,y:0},time:0,bounds:{x0:-500,x1:500,y0:-500,y1:500},
    enemiesInRadius:()=>[boss],pickups:[],bosses:[boss]};
  const move=(mode="hunt",projectile=true)=>soloMovement(game,mode,undefined,projectile).x;
  assert.equal(move(),0);
  game.runes={huntReach:85};
  assert.equal(move(),1);
  assert.equal(move("smart"),0);
  boss.x=80;
  assert.equal(move(),0);
  assert.equal(move("hunt",false),1);
  boss.x=140;
  delete game.runes.huntReach;
  assert.equal(move(),0);
});

function areaFixture(t,initial={},skillKey){
  const original=globalThis.document,nodes={},key="survivor-solo.automation.v1",live=[];
  const storage=memoryStorage({[characters]:"[]",[key]:JSON.stringify(initial)});
  globalThis.document={getElementById:id=>nodes[id]??={options:[],replaceChildren(){},setAttribute(k,v){this[k]=v}}};
  t.after(()=>{if(original)globalThis.document=original;else delete globalThis.document});
  const ui=bindSoloControls({storage,skillKey,upperRoutes,onCards:value=>live.push(value)});
  return {ui,nodes,key,storage,live};
}
test("ordinary and custom auto cards use the live area, including resumed and shared maps",t=>{
  const {ui,nodes,live,storage}=areaFixture(t,{autoCards:true,priorities:{mage:["ice"]},chestPriorities:{mage:["ring"]},
    skillRules:{mage:{ice:{cap:8,star:true,aspects:["dmg"],aspectCaps:{count:1}}}},chestRules:{mage:{ring:{star:true}}}});
  const c={job:"mage",upperJob:"arch_mage"};
  const source=(file,names)=>{
    const text=readFileSync(new URL("survivor-"+file+".js",import.meta.url),"utf8");
    return names.map(name=>{
      const pos=text.indexOf("function "+name+"(");
      assert.ok(pos>=0,name);
      return text.slice(pos,text.indexOf("\n}",pos)+2);
    }).join("\n");
  };
  const api=runInNewContext([
    source("custom-gauntlet",["gauntletMode"]),source("rune-zones",["runeZone"]),
    source("solo-runtime",["survivorSelectCardJob","survivorCardRun","survivorPriorityId","survivorPreferredSkill","survivorChestBans","survivorChooseChestCard"]),
    "({survivorSelectCardJob,survivorPreferredSkill,survivorChestBans,survivorChooseChestCard})"
  ].join("\n"),{survivorUi:ui,we:{},pt:{},coffeeTrainingId:"training",soloPriority,soloRules,soloChestAllowed,
    soloChestBans,pickSoloBuild,chooseSoloBuild});
  const g={classDef:{id:"mage"},stageId:"shared",banishedItems:new Set(),runItems:{slots:new Map()},
    chestOpts:()=>({banished:api.survivorChestBans(g)})};
  const bind=()=>g.survivorCardJob=api.survivorSelectCardJob(c,g);
  assert.equal(bind(),"arch_mage");
  const normal=ui.cardProfiles(c,"mage").normal;
  assert.deepEqual(normal,ui.cardProfiles(c,"mage").custom);
  const key=ui.editCards(c,"mage",true);
  const toggle=nodes["solo-auto-cards"];
  toggle.checked=false;toggle.onchange();
  assert.deepEqual(live,[]);
  assert.equal(ui.preferences.autoCards,true);
  assert.equal(nodes["solo-card-toggle"]["aria-checked"],"true");
  ui.update({priorities:{...ui.preferences.priorities,[key]:["fire"]},chestPriorities:{...ui.preferences.chestPriorities,[key]:["hat"]},
    chestRules:{...ui.preferences.chestRules,[key]:{ring:{banned:true}}},skillRules:{...ui.preferences.skillRules,[key]:{fire:{star:true}}}});
  assert.deepEqual(ui.cardProfiles(c,"mage").normal,normal);
  assert.equal(toggle.checked,false);
  const check=custom=>{
    assert.equal(bind(),custom?key:"arch_mage");
    assert.equal(ui.preferences.autoCards,!custom);
    assert.equal(api.survivorPreferredSkill(g,["ice","fire"],id=>id),custom?"fire":"ice");
    assert.equal(api.survivorChooseChestCard(g,[{item:"ring",slot:1},{item:"hat",slot:2}]).item,custom?"hat":"ring");
  };
  check(false);
  for(const routeId of ["gauntlet","runeField","runeVault"]){
    g.script={survivorRaid:{routeId,custom:true},survivorExpedition:{customRaid:true,runeZone:routeId==="gauntlet"?null:routeId}};
    check(true);ui.restore();check(true);
    g.script.survivorRaid.custom=false;check(false);
  }
  g.script={};g.towerRun={world:true,worldB:true};check(true);
  g.towerRun.worldB=false;check(false);g.towerRun={};check(false);
  delete g.towerRun;g.trainingDamage={custom:true};check(true);
  ui.editCards(c,"mage",false);
  nodes["solo-card-toggle"].onclick();assert.deepEqual(live,[true]);
  assert.equal(ui.cardProfiles(c,"mage").custom.autoCards,true);
  g.trainingDamage.custom=false;check(false);
  const copy=memoryStorage();
  restoreSoloSave(copy,exportSoloSave(storage));
  assert.deepEqual(readSoloSettings(copy),ui.preferences);
});

test("set snapshots restore both areas without overwriting other promotions or leaving stale caps",t=>{
  const {ui,storage,key}=areaFixture(t);
  const hero={advanced:true,rebirthJob:"wizard",job:"mage"},alt={emperor:true};
  const normal=ui.setJob(hero,"mage");
  assert.equal(normal,"high_wizard_mage");
  ui.update({autoCards:true,skillRules:{[normal]:{bolt:{star:true,aspectCaps:{cd:3}}}},aspectPriorities:{[normal]:["cd"]}});
  const first=ui.cardProfiles(hero,"mage"),custom=ui.setJob(hero,"mage",true);
  ui.update({chestRules:{[custom]:{ring:{banned:true}}},skillRules:{[custom]:{ice:{star:true,cap:1}}}});
  const second=ui.cardProfiles(hero,"mage");
  const other=ui.setJob(alt,"taekwon");
  assert.equal(other,"star_emperor");
  ui.update({chestPriorities:{[other]:["belt"]}});
  const before=ui.cardProfiles(alt,"taekwon");
  ui.applyCardProfiles(hero,"mage",first);
  assert.deepEqual(ui.cardProfiles(hero,"mage"),first);
  assert.deepEqual(ui.cardProfiles(alt,"taekwon"),before);
  ui.applyCardProfiles(hero,"mage",second);ui.restore();
  assert.deepEqual(ui.cardProfiles(hero,"mage"),second);
  assert.deepEqual(ui.cardProfiles(alt,"taekwon"),before);
  const raw=storage.getItem(key);
  storage.setItem=()=>{};
  assert.throws(()=>ui.applyCardProfiles(hero,"mage",first),/儲存失敗/);
  assert.equal(storage.getItem(key),raw);
  assert.deepEqual(ui.cardProfiles(hero,"mage"),second);
});

function areaSkillKey(){
  const source=readFileSync(new URL("survivor-renewal-skills.js",import.meta.url),"utf8");
  return runInNewContext("("+source.match(/function survivorSupportPreferenceKey[\s\S]*?\n\}/)[0]+")");
}

test("shared skills migrate once and sets restore each area for the target character and job",t=>{
  const skillKey=areaSkillKey();
  const hero={id:"one",advanced:true,rebirthJob:"wizard",job:"wizard",upperJob:"arch_mage"};
  const other={...hero,id:"two"},normal=skillKey(hero),custom=skillKey(hero,true);
  assert.equal(normal,"one-high-wizard-wizard");
  assert.notEqual(normal,custom);
  const {ui,key,storage}=areaFixture(t,{
    attackDisabled:{[normal]:["coldbolt"],[skillKey(other)]:["bash"]},
    supportDisabled:{[normal]:["heal"]},supportPriorities:{[normal]:["blessing","heal"]},
    castRules:{[normal]:{basic:{priority:3,interval:.45},heal:{priority:1,interval:2}}},
    climaxLevels:{[normal]:3},ancillaEnabled:{[normal]:true}
  },skillKey);
  const saved=()=>ui.cardProfiles(hero,"wizard");
  const original=saved(),unrelated=ui.cardProfiles(other,"wizard");
  assert.deepEqual(original.custom.skills,original.normal.skills);
  assert.deepEqual(original.normal.skills.attackDisabled,["coldbolt"]);
  assert.equal(original.custom.skills.climaxLevel,3);
  assert.equal(original.custom.skills.ancillaEnabled,true);
  ui.update({attackDisabled:{...ui.preferences.attackDisabled,[normal]:["firebolt"]},
    supportDisabled:{...ui.preferences.supportDisabled,[custom]:["blessing"]},
    supportPriorities:{...ui.preferences.supportPriorities,[custom]:["heal","blessing"]},
    castRules:{...ui.preferences.castRules,[custom]:{basic:{priority:1,interval:1.25}}},
    climaxLevels:{[normal]:3,[custom]:4},ancillaEnabled:{[normal]:true}});
  const split=JSON.parse(JSON.stringify(saved()));
  assert.deepEqual(split.normal.skills,{...original.normal.skills,attackDisabled:["firebolt"]});
  assert.deepEqual(split.custom.skills,{attackDisabled:["coldbolt"],supportDisabled:["blessing"],
    supportPriorities:["heal","blessing"],castRules:{basic:{priority:1,interval:1.25}},climaxLevel:4,ancillaEnabled:false});
  const apply=profiles=>ui.applyCardProfiles(hero,"wizard",profiles);
  const reset=structuredClone(split);
  reset.custom.skills={attackDisabled:[],supportDisabled:[],supportPriorities:[],castRules:{},climaxLevel:null,ancillaEnabled:false};
  apply(reset);ui.restore();
  assert.deepEqual(saved(),reset);
  const old=structuredClone(original);
  delete old.custom.skills;delete old.normal.skills;
  apply(old);
  assert.deepEqual(saved(),reset);
  apply(split);ui.restore();
  assert.deepEqual(saved(),split);
  assert.deepEqual(ui.cardProfiles(other,"wizard"),unrelated);
  split.custom.skills.attackDisabled.push("firebolt");
  assert.deepEqual(saved().custom.skills.attackDisabled,["coldbolt"]);
  const before=saved(),raw=storage.getItem(key);
  storage.setItem=()=>{};
  assert.throws(()=>apply(original),/儲存失敗/);
  assert.deepEqual(saved(),before);
  assert.equal(storage.getItem(key),raw);
});

test("switching jobs preserves both areas and routes, sharing only cards and chests across same-job characters",t=>{
  const skillKey=areaSkillKey();
  const {ui,nodes}=areaFixture(t,{
    autoByJob:{default:false,arch_mage:true,custom_arch_mage:false},
    priorities:{arch_mage:["firebolt"],custom_arch_mage:["coldbolt"]},
    chestRules:{arch_mage:{ring:{star:true}},custom_arch_mage:{hat:{banned:true}}}
  },skillKey);
  const row={level:50,skills:{}};
  const a={id:"hero-a",job:"wizard",advanced:true,rebirthJob:"wizard",rebirths:2,
    upperJob:"arch_mage",jobLevel:60,roSkills:{},jobProgress:{mage:row,wizard:row},
    highProgress:{mage:row},otherRoutes:{sage:{mage:row,sage:{...row,upperJob:"elemental_master"}}}};
  const b={...a,id:"hero-b"};
  const profiles=c=>ui.cardProfiles(c,c.job);
  const legacy=profiles(a);
  assert.equal(legacy.normal.autoCards,true);
  assert.equal(legacy.custom.autoCards,false);
  assert.equal(legacy.custom.chestRules.hat.banned,true);
  function configure(c,n){
    for(const custom of [false,true]){
      const job=ui.editCards(c,c.job,custom),id=skillKey(c,custom);
      const i=n+(custom?1:0),tag="choice_"+i;
      const input=nodes["solo-auto-cards"];
      input.checked=i%2===0;input.onchange();
      const prefs=ui.preferences;
      ui.update({
        priorities:{...prefs.priorities,[job]:[tag]},skillRules:{...prefs.skillRules,[job]:{firebolt:{cap:i}}},
        aspectPriorities:{...prefs.aspectPriorities,[job]:[custom?"cd":"dmg"]},
        chestPriorities:{...prefs.chestPriorities,[job]:[tag]},
        chestRules:{...prefs.chestRules,[job]:{[tag]:{banned:custom,star:!custom}}},
        attackDisabled:{...prefs.attackDisabled,[id]:[tag]},
        castRules:{...prefs.castRules,[id]:{basic:{priority:i,interval:i/10},heal:{priority:i+1,interval:i}}},
        supportPriorities:{...prefs.supportPriorities,[id]:[tag,"heal"]},
        supportDisabled:{...prefs.supportDisabled,[id]:[tag]}
      });
    }
    const result=profiles(c);
    assert.equal(result.normal.skills.castRules.basic.priority,n);
    assert.equal(result.custom.skills.castRules.heal.interval,n+1);
    assert.deepEqual(result.normal.priorities,["choice_"+n]);
    assert.deepEqual(result.custom.chestPriorities,["choice_"+(n+1)]);
    return result;
  }
  function verify(c,expected){
    assert.ok(c);
    for(const custom of [true,false]){
      const key=ui.setJob(c,c.job,custom),area=custom?expected.custom:expected.normal;
      assert.equal(ui.preferences.autoCards,area.autoCards);
      assert.deepEqual(soloPriority(ui.preferences,key),area.priorities);
      assert.deepEqual(soloRules(ui.preferences,key,"chest"),area.chestRules);
    }
    assert.deepEqual(profiles(c),expected);
  }
  const arch=configure(a,1);
  const withSkills=(cards,hero)=>Object.fromEntries(["normal","custom"].map(area=>[
    area,{...cards[area],skills:hero[area].skills}
  ]));
  assert.deepEqual(profiles(b),withSkills(arch,legacy));
  const mage=switchJob(a,"mage",true,"wizard"),wizParent=configure(mage,7);
  const otherMage=switchJob(mage,"mage",true,"sage"),sageParent=configure(otherMage,10);
  const sage=switchJob(otherMage,"sage",true,"sage"),elements=configure(sage,13);
  const base=switchJob(sage,"wizard"),ordinary=configure(base,16);
  ui.restore();
  const restored=switchJob(JSON.parse(JSON.stringify(base)),"wizard",true,"wizard");
  verify(restored,arch);
  verify(switchJob(restored,"mage",true,"wizard"),wizParent);
  verify(switchJob(restored,"mage",true,"sage"),sageParent);
  verify(switchJob(restored,"sage",true,"sage"),elements);
  verify(switchJob(restored,"wizard"),ordinary);
  const second=configure(b,4);
  ui.restore();
  verify(b,second);
  verify(restored,withSkills(second,arch));
  ui.applyCardProfiles(restored,restored.job,arch);
  ui.restore();
  verify(b,withSkills(arch,second));
  verify(restored,arch);
  verify(switchJob(restored,"sage",true,"sage"),elements);
});

test("first promotion to fourth job inherits the previous tier and preserves explicit empty profiles",t=>{
  const {ui}=areaFixture(t,{autoByJob:{default:false,wizard:false,custom_wizard:true},
    priorities:{wizard:["old"],custom_wizard:["old_custom"]}},areaSkillKey());
  const third={id:"hero",advanced:true,job:"wizard",rebirthJob:"wizard",rebirths:1,upperJob:"warlock",
    jobLevel:70,level:200,highProgress:{mage:{level:50,skills:{}}}};
  const fourth=promoteUpper(third,"arch_mage");
  for(const custom of [false,true]){
    const key=ui.setJob(third,"wizard",custom);
    ui.update({autoCards:!custom,priorities:{...ui.preferences.priorities,[key]:[custom?"ice":"fire"]},
      chestPriorities:{...ui.preferences.chestPriorities,[key]:[custom?"ring":"hat"]}});
  }
  const expected=ui.cardProfiles(third,"wizard");
  // Saving a set before entering a map must resolve exactly the same defaults.
  assert.deepEqual(ui.cardProfiles(fourth,"wizard"),expected);
  const current=ui.setJob(fourth,"wizard");
  assert.equal(ui.preferences.autoCards,true);
  ui.update({autoCards:false,priorities:{...ui.preferences.priorities,[current]:[]},
    chestPriorities:{...ui.preferences.chestPriorities,[current]:[]}});
  ui.restore();
  const after=ui.cardProfiles(fourth,"wizard");
  assert.equal(after.normal.autoCards,false);
  assert.deepEqual(after.normal.priorities,[]);
  assert.deepEqual(after.normal.chestPriorities,[]);
  assert.deepEqual(after.custom,expected.custom);
  assert.deepEqual(ui.cardProfiles(third,"wizard"),expected);
});
