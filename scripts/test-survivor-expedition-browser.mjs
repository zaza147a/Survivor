import assert from "node:assert/strict";
import {mkdir, writeFile} from "node:fs/promises";
import {createRequire} from "node:module";
const {chromium}=createRequire(import.meta.url)("playwright");

const url = new URL(process.env.SURVIVOR_QA_URL ?? "http://127.0.0.1:8765/");
const evidence = process.env.SURVIVOR_QA_OUTPUT ?? "expedition-evidence";
const fixtures = new Map([
  ["prontera", {destination: "普隆德拉原野", sourceId: "prt_fild08", mvpId: "poring"}],
  ["sewer", {destination: "普隆德拉地下水道", sourceId: "prt_sewb4", mvpId: "golden_thief_bug"}],
  ["sunken", {destination: "沉船", sourceId: "treasure02", mvpId: "drake"}],
  ["byalan", {destination: "柏伊亞嵐島", sourceId: "iz_dun05", mvpId: "kraken"}],
  ["payon", {destination: "斐揚森林", sourceId: "pay_fild10", mvpId: "eddga"}],
  ["payon_cave", {destination: "斐揚洞穴", sourceId: "pay_dun04", mvpId: "moonlight"}],
  ["geffen", {destination: "吉芬原野", sourceId: "gef_fild10", mvpId: "orc_lord"}],
  ["pyramid", {destination: "金字塔 B2", sourceId: "moc_pryd06", mvpId: "amon_ra"}],
  ["goblin_camp", {destination: "吉芬原野", sourceId: "gef_fild11", mvpId: "goblin_leader"}],
]);
// All nine released map fixtures use the same entry and settlement checks.
const scenario = process.env.SURVIVOR_QA_EXPEDITION ?? "prontera";
const stage = ["mvp","background"].includes(scenario) ? "prontera" : scenario === "goblin_camp" ? "geffen" : scenario;
const fixture = fixtures.get(scenario === "goblin_camp" ? scenario : stage);
assert.ok(fixture, `Unknown expedition fixture: ${stage}`);
const {destination, sourceId, mvpId} = fixture;
// Pre-release browser acceptance retains actual map names and settlement assertions.
const errors = [];
const report = {scenario, stage, sourceId, mvpId, checkpoints: [], errors};
let read;
await mkdir(evidence, {recursive: true});
const saveReport = () => writeFile(`${evidence}/report.json`, JSON.stringify(report, null, 2));

const browser = await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args: ["--enable-unsafe-swiftshader", "--use-angle=swiftshader"]});
try {
  const page = await browser.newPage({viewport: {width: 960, height: 700}, serviceWorkers:"block", locale: "zh-TW"});
  page.setDefaultTimeout(180000);
  page.on("pageerror", error => {errors.push(error.message);console.error(error.stack?.slice(0,500))});
  // Instrument only the browser fixture. Use the same combat code, clock,
  // entry screens, card handling and settlement as the built client.
  let bundle;
  await page.route(/\/build(-[0-9a-f]{16})?\/main-B5fPZH1M\.js$/, async route => {
    bundle = route.request().url();
    const response = await route.fetch();
    let body = await response.text();
    if (scenario === "mvp") {
      const placement='const px=enemy.x+(Math.floor(ge()*5)-2)*32,py=enemy.y+(Math.floor(ge()*5)-2)*32;';
      assert.ok(body.includes(placement), "Fire Pillar placement fixture");
      body=body.replace(placement,'const px=game.player.x,py=game.player.y;');
      const spread='const offset=()=> (Math.floor(ge()*(2*spell.spread+1))-spell.spread)*32;';
      assert.ok(body.includes(spread), "Meteor landing fixture");
      body=body.replace(spread,'const offset=()=>0;');
      const raw='const raw=renewalMonsterAttackRoll(stats,weaponBasis?"weapon":kind,weapon&&enemy.survivorMvpMaximize?1-Number.EPSILON:ge());';
      const accuracy='!renewalWeaponHitResult(accuracy,defender,{roll:ge()}))return;';
      assert.ok(body.includes(raw)&&body.includes(accuracy),"MVP weapon roll fixture");
      body=body.replace(raw,'const raw=renewalMonsterAttackRoll(stats,weaponBasis?"weapon":kind,.5);')
        .replace(accuracy,'!renewalWeaponHitResult(accuracy,defender,{roll:0}))return;');
    }
    await route.fulfill({response, body: body + `
const expeditionOutcomes = [];
const expeditionSettlementErrors = [];
let beforeMachine;
export const expeditionQA = {
  sheetSubscriptions(){
    let pending=0,active=0;
    for(const sheet of re.sheets.values()){
      if(!sheet.url||!sheet.frames.length)continue;
      const source=sheet.frames[0].source;
      if(!sheet.loaded){
        if(source.listenerCount("resize")!==0)throw Error("Pending sheet subscribed: "+sheet.id);
        pending+=sheet.frames.length;
      }else{
        if(source.listenerCount("resize")<sheet.frames.length)throw Error("Missing frame updates: "+sheet.id);
        active++;
      }
    }
    return {pending,active};
  },
  stylist(){b9(js()[0].id,()=>{})},
  async visual(){
    const c=js()[0],s=K5(c);
    await Ta(Cn(c),c.look,Qs(c));
    return {id:c.id,job:Ju(c),atk:s.atk,matk:s.matk,body:Cn(c),hair:c.look.hair};
  },
  openRecycler(seed=false){
    if(!ce.npcs.some(n=>n.id==="sealed"))throw Error("Missing sealed NPC");
    if(seed)Yo({...beforeMachine,cards:{4001:201,4148:3,4494:2},capsuleState:{misses:149}});
    sealedTown();
  },
  prepareShop(){
    Yo({...beforeMachine,zeny:0,zenyTokens:2,cards:{300916:1},capsuleState:{shadowStock:{"24792-9":1,"24792-10":1}},
      inventory:[9,10].map(refine=>({...Lh(490818,1),uid:"grade"+refine,refine}))});
  },
  recycleState(){return Pt()},
  seedAlbum(){Yo({...beforeMachine,cards:{4001:2,4148:1,4157:2,4494:1},capsuleState:{sealedCollection:{4489:3}}})},
  openMachine(seed=false) {
    if(!ce.npcs.some(n=>n.id==="capsule"))throw Error("Missing capsule NPC");
    if(seed){
      beforeMachine=structuredClone(Pt());
      Yo({...beforeMachine,mvpCapsules:1,capsuleState:{misses:149,bag:{drop:1,gum:2}}});
    }
    capsuleTown();
  },
  smith(){WU(js()[0].id,()=>{})},
  workshop(){
    const ring={...Lh(2936,1),refine:10};
    Yo({...beforeMachine,zeny:190000000,inventory:[...beforeMachine.inventory,{...ring,safe:true}],mvpCapsules:1,capsuleState:{misses:149}});
    capsuleTown();return ring.uid;
  },
  machineTips(){
    const prize=Pt().inventory.find(item=>item.itemId===410254);
    return [Am(prize),gl(prize),survivorKeepGear({...prize,safe:false})];
  },
  machineState(){
    const w=Pt();
    return {left:w.mvpCapsules,misses:w.capsuleState?.misses,target:w.capsuleState?.target,
      ready:w.capsuleState?.ready,items:w.inventory.slice(beforeMachine.inventory.length)};
  },
  resetMachine(){Yo(beforeMachine)},
  visibility(hidden,autoPause=false,gap=0,retry=false) {
    W.god=true;
    Be.autoPause=autoPause;
    survivorUi.update({mode:"smart",speed:1,autoCards:true,retry});
    Object.defineProperty(document,"hidden",{configurable:true,value:hidden});
    survivorClock.last-=gap*1000;
    document.dispatchEvent(new Event("visibilitychange"));
    return W.time;
  },
  walkToAngel() {
    const npc=ce.npcs.find(n=>n.id==="rebirth");
    ce.moveTo(npc.x,npc.y);
  },
  walkToCaptain() {
    if(!ce.npcs.find(n=>n.id==="rebirth")||re.manifest.sprites.npc_job_angel!=="sprites/npc_job_angel.json")
      throw Error("Missing Valkyrie");
    const captain = ce?.npcs.find(npc => npc.id === "captain");
    if (!captain) throw new Error("Expedition captain was not loaded");
    ce.moveTo(captain.x, captain.y);
  },
  read() {
    if (!W || !Ht) return null;
    return {
      speed: survivorUi.preferences.speed, autoCards: survivorUi.preferences.autoCards,
      stage: W.stageId, map: W.map.name, sourcePool: W.script.survivorSourcePlan?.monsters, duration: W.runLength(), time: W.time, state: W.state,
      options: W.script.survivorExpedition,
      saved: Ah(Ht.id)?.survivorExpedition ?? null,
      scene:pt[W.stageId].map,finalKind:W.script.survivorSourcePlan?.final.kind,activeFinals: W.bosses.filter(enemy => !enemy.dead)
        .map(enemy => ({id: enemy.def.id, bornAt: enemy.bornAt, x: enemy.x, y: enemy.y, distance: Math.hypot(enemy.x-W.player.x,enemy.y-W.player.y)})),
      defeated: [...W.mvpsKilled], outcomes: [...expeditionOutcomes],
      settlementErrors: [...expeditionSettlementErrors],
      goblinMasks: Ht.inventory.filter(item => item.itemId === 5090)
        .map(item => ({quality: item.quality, affixCount: item.affixes?.length})),
    };
  },
  holdSurvival() {
    W.god = true;
    // Hold the final enemy for the explicit defeatBosses action below. A low
    // level elite may otherwise die before Playwright has seen its spawn.
    const hit=W.damageEnemy.bind(W);
    W.damageEnemy=(enemy,...args)=>{
      if(!W.bosses.includes(enemy))return hit(enemy,...args);
    };
    const onGameOver = W.events.onGameOver.bind(W.events);
    W.events.onGameOver = won => {
      expeditionOutcomes.push(won);
      try {
        return onGameOver(won);
      } catch (error) {
        expeditionSettlementErrors.push(String(error.stack ?? error));
        throw error;
      }
    };
    survivorUi.update({autoCards: true});
    W.autoPick = true;
  },
  async previewMvp(key,id,mid){
    await re.loadSheets([id]);
    survivorUi.update({mode:"still",autoCards:true});
    W.autoPick=W.spawnHold=true;
    W.weapons=[];
    const {x,y}=W.player;
    const row=survivorMvpRows[mid].find(r=>r.key===key&&!r.policy.startsWith("disabled"));
    const boss=W.spawnBoss(id,x-64,y);
    boss.x=x-64;boss.y=y;
    const choose=RenewalMvpScheduler.prototype.choose,tick=W.tick,update=W.updateFxList;
    const boxes=[],original=W.zoneDecal;
    W.zoneDecal=function(shape,...args){
      const view=original.call(this,shape,...args);
      boxes.push({shape,view});return view;
    };
    try{
      RenewalMvpScheduler.prototype.choose=()=>row;
      survivorOriginalMvpBrain(boss).update(W);
      W.updateFxList(1550);
    }finally{
      W.zoneDecal=original;RenewalMvpScheduler.prototype.choose=choose;
    }
    W.tick=()=>{};
    const zones=[...W.survivorBossWarnings].filter(z=>z.enemy===boss);
    const geometry=zones.map((z,i)=>{
      const {shape,view:v}=boxes[i],b=z.box;
      return {shape,actual:[v.x,v.y,v.w,v.h],expected:[z.x,z.y,b.x1-b.x0,b.y1-b.y0],alpha:v.alpha};
    });
    window.finishZoneQA=()=>{
      const hurt=W.hurtPlayer,apply=W.survivorApplyStatus;
      const effects=[],hits=[];
      const saved=[W.hp,W.god,W.stats.maxHp];
      W.god=false;W.stats.maxHp=W.hp=1e8;
      W.hurtPlayer=function(n,src,...a){if(src===boss)hits.push(n);return hurt.call(this,n,src,...a)};
      W.survivorApplyStatus=(...a)=>{effects.push(a[0]);return apply(...a)};
      try{
        update.call(W,1449);
        const early=hits.length;
        update.call(W,1);
        return {early,hits,effects,displacement:Math.hypot(W.player.x-x,W.player.y-y),loss:1e8-W.hp};
      }finally{
        W.tick=tick;W.hurtPlayer=hurt;W.survivorApplyStatus=apply;
        [W.hp,W.god,W.stats.maxHp]=saved;
        boss.hp=0;boss.removed=true;
        for(const c of boss.survivorPendingCasts??[])c.cancelled=true;
        update.call(W,400);
      }
    };
    return geometry;
  },
  async startMvpEffects() {
    await re.loadSheets(["orc_lord", "amon_ra"]);
    W.god = true;
    survivorUi.update({mode:"still",autoCards:true});
    W.autoPick=true;
    W.weapons = [];
    W.spawnHold = true;
    const calls = [], selectedCasts = [], drains = [], directHits = [];
    const original = W.hurtPlayer.bind(W);
    W.hurtPlayer = (raw, mob, ...args) => {
      if (args[5] === "magic" && (mob?.def.id === "orc_lord" || mob?.def.id === "amon_ra")) {
        calls.push({id: mob.def.id, time: W.time, element: args[1], kind: args[5], raw: raw/W.mobDmg, ignoreMdef: args[6]});
      }
      if(mob?.def.id==="orc_lord"&&args[5]==="weapon"&&["earth","neutral"].includes(args[1])){
        const stats=survivorEffectiveMonsterStats(W,mob,survivorMonsterCatalog[1190]);
        directHits.push({element:args[1],time:W.time,raw:raw/W.mobDmg/survivorMvpWeaponPower(W,mob),
          basis:renewalMonsterAttackRoll(stats,"weapon",.5)});
      }
      if(mob?.def.id==="amon_ra"&&args[5]==="weapon"&&args[1]==="dark"&&args[7]){
        const saved={hp:W.hp,god:W.god,shield:W.survivorKyrie,mobHp:mob.hp,flee:W.stats.flee};
        try {
          W.god=false;
          W.stats.flee=1;
          for(const mode of ["unshielded","shielded","capped"]){
            W.hp=100000;
            mob.hp=mode==="capped"?mob.maxHp-1:Math.floor(mob.maxHp/2);
            W.survivorKyrie=mode==="shielded"?{until:W.time+1,hp:100000,hits:5}:null;
            const startHp=mob.hp;
            original(raw,mob,...args);
            drains.push({mode,taken:100000-W.hp,healed:mob.hp-startHp,ranged:args[3]});
          }
        } finally {
          W.hp=saved.hp;
          W.god=saved.god;
          W.survivorKyrie=saved.shield;
          W.stats.flee=saved.flee;
          mob.hp=saved.mobHp;
        }
        return;
      }
      return original(raw, mob, ...args);
    };
    // Select fixed casts to test warnings, pulse timing and native rendering.
    // This existing scenario intentionally exercises Orc Lord and Amon Ra only;
    // other source MVPs require separate coverage before visual acceptance.
    const choose = RenewalMvpScheduler.prototype.choose;
    RenewalMvpScheduler.prototype.choose = function(now, context) {
      const orc = this.rows.some(row => row.key === "NPC_EARTHQUAKE");
      const storm = this.rows.find(row => row.key === "WZ_STORMGUST");
      if (!orc && !storm) return choose.call(this, now, context);
      if (this.auditUsedAt === undefined) {
        this.auditUsedAt=now;
        return orc ? this.rows.find(row => row.key === "NPC_EARTHQUAKE") : storm;
      }
      if (orc) {
        const phase=now-this.auditUsedAt;
        for (const [key,at] of [["AL_INCAGI",5],["AL_HEAL",10],["NPC_POWERUP",14]]) {
          if(phase<at||this[key])continue;
          this[key]=true;
          selectedCasts.push({key,time:now});
          return this.rows.find(row=>row.key===key);
        }
        for (const [label,key,at] of [["earth","NPC_GROUNDATTACK",23],["shield-dodge","CR_SHIELDCHARGE",27],["shield-hit","CR_SHIELDCHARGE",31]]) {
          if(phase<at||this[label])continue;
          this[label]=true;
          selectedCasts.push({key,label,time:now});
          if(label==="shield-dodge"){
            const x=W.player.x;
            W.schedule(.25,()=>{W.player.x=x+96;});
            W.schedule(3.1,()=>{W.player.x=x;});
          }
          return this.rows.find(row=>row.key===key);
        }
        return null;
      }
      if (!this.auditPillar && now-this.auditUsedAt>=6) {
        this.auditPillar=true;
        selectedCasts.push({key:"WZ_FIREPILLAR",time:now});
        return this.rows.find(row => row.key === "WZ_FIREPILLAR");
      }
      if (!this.auditMeteor && now-this.auditUsedAt>=10) {
        this.auditMeteor=true;
        selectedCasts.push({key:"WZ_METEOR",time:now});
        return this.rows.find(row => row.key === "WZ_METEOR");
      }
      if (!this.auditDrain && now-this.auditUsedAt>=19) {
        this.auditDrain=true;
        selectedCasts.push({key:"NPC_BLOODDRAIN",time:now});
        return this.rows.find(row => row.key === "NPC_BLOODDRAIN");
      }
      return null;
    };
    const orc=W.spawnBoss("orc_lord",W.player.x+55,W.player.y);
    const amon=W.spawnBoss("amon_ra",W.player.x-150,W.player.y);
    if (!orc || !amon) throw new Error("MVP spawn failed");
    orc.hp=orc.maxHp-15000;
    // Headless software rendering can run far slower than simulation time.
    window.advanceMvpQA = seconds=>{
      const end=W.time+seconds;
      for(let i=0;i<Math.ceil(seconds*30)+3&&W.time<end;i++)W.tick(1/30);
      if(W.time<end-.01)throw Error("MVP clock stopped: "+W.state+" "+W.time);
    };
    const since=W.time;
    window.readMvpEffects = () => ({calls, selectedCasts, drains, directHits, since, elapsed:W.time-since,
      map:W.stageId, orc:{x:orc.x,y:orc.y,dead:orc.dead}, amon:{x:amon.x,y:amon.y,dead:amon.dead},
      attackDelay:{orc:survivorMvpAttackInterval(W,orc),amon:survivorMvpAttackInterval(W,amon)},
      speed:{orc:survivorMonsterMoveSpeed(orc,W.time),amon:survivorMonsterMoveSpeed(amon,W.time)},
      agi:{bonus:orc.survivorMvpAgiBonus,remaining:orc.survivorMvpAgiUntil-W.time},
      orcHp:orc.hp, powerRemaining:orc.survivorMvpPowerUntil-W.time,
      orcNormalDamage:survivorIncomingBaseDamage(W,orc,orc.def.damage,()=>.5),
      orcHit:survivorEffectiveMonsterStats(W,orc,survivorMonsterCatalog[1190]).hit});
  },
  async auditRemainingMvpBrains() {
    const cases=[["golden_thief_bug",1086,"MC_MAMMONITE"],["orc_hero",1087,"LK_SPIRALPIERCE"],["drake",1112,"WZ_WATERBALL"],["eddga",1115,"AM_DEMONSTRATION"],["moonlight",1150,"MG_COLDBOLT"],["kraken",2202,"NPC_HELLJUDGEMENT"]];
    await re.loadSheets(cases.map(c=>c[0]));
    const output=[];
    const choose=RenewalMvpScheduler.prototype.choose;
    const hurt=W.hurtPlayer;
    try {
      for(const [id,source,key] of cases){
        const row=survivorMvpRows[source].find(r=>r.key===key&&!r.policy.startsWith("disabled"));
        if(!row)throw new Error("Missing active MVP row "+id+":"+key);
        let selected=0;
        RenewalMvpScheduler.prototype.choose=function(now,context){
          if(this.rows.includes(row)&&!selected){selected++;return row;}
          return null;
        };
        const boss=W.spawnBoss(id,W.player.x+24,W.player.y);
        if(!boss)throw new Error("MVP spawn failed "+id);
        let hits=0,firstHit=null;
        const started=W.time;
        W.hurtPlayer=function(raw,mob,...args){
          if(mob===boss&&args[5]){hits++;firstHit??=W.time-started;}
          return hurt.call(W,raw,mob,...args);
        };
        try{
          const brain=survivorOriginalMvpBrain(boss);
          if(!brain)throw new Error("Missing MVP brain "+id);
          brain.update(W);
          window.advanceMvpQA(8);
          output.push({id,key,selected,hits,firstHit});
        }finally{
          boss.hp=0;
          boss.removed=true;
          W.hurtPlayer=hurt;
        }
      }
    }finally{
      RenewalMvpScheduler.prototype.choose=choose;
      W.hurtPlayer=hurt;
    }
    return output;
  },
  collectLegacyGoblinMask() {
    W.collect({kind: "loot", ref: 5090, quality: 5, src: "goblin_leader"});
    return W.runLoot.at(-1)?.quality;
  },
  defeatBosses() {
    for (const boss of [...W.bosses]) W.killEnemy(boss);
  },
};
`});
  });
  await page.goto(url.href);
  assert.ok(bundle?.startsWith(url.href), "Expected versioned client under the site URL");
  await page.locator("#sp-play").click();
  if(await page.locator("#cloud-guest").isVisible())await page.locator("#cloud-guest").click();
  await page.getByRole("button", {name: "建立", exact: true}).waitFor();
  const preview=await page.evaluate(()=>{
    const body=document.querySelector("#survivor-preview-body");
    const skills=document.querySelector("#survivor-preview-visual");
    const initial=body.value, rows={};
    for(const option of body.options){
      body.value=option.value;
      body.dispatchEvent(new Event("change"));
      rows[option.value]=[option.text,...Array.from(skills.options,o=>o.value)];
    }
    body.value=initial;
    body.dispatchEvent(new Event("change"));
    return rows;
  });
  for(const [id,entries] of Object.entries(preview)){
    assert.ok(entries[0]&&entries.length>1,id);
  }
  for(const [id,key] of Object.entries({professor:"pf_doublecasting",whitesmith:"ws_carttermination",
    clown:"cg_arrowvulcan",troubadour:"tr_fugue_des_fleches",elemental_master:"em_diamond_storm",
    meister:"mt_overdrive_protocal",night_watch:"nw_only_one_bullet"})){
    assert.ok(preview[id]?.includes(key),id+" "+key);
  }
  assert.ok(!preview.clown.includes("dc_uglydance"));
  console.log("PREVIEW_JOBS_OK",Object.keys(preview).length);
  await page.getByRole("button", {name: "建立", exact: true}).click();
  await page.locator("#cc-name").fill("遠征驗收");
  await page.locator("#cc-ok").click();
  const start = page.getByRole("button", {name: "開始遊戲", exact: true});
  if (await start.isVisible()) await start.click();
  await page.getByText("遠征隊長", {exact: true}).waitFor();
  if(scenario==="background"){
    await page.evaluate(async url=>(await import(url)).expeditionQA.walkToAngel(),bundle);
    const talk=page.getByRole("button",{name:/與轉職天使交談/});
    const dialog=page.locator("#npc-name").filter({hasText:"轉職天使"});
    await talk.or(dialog).filter({visible:true}).first().waitFor();
    await page.screenshot({path:evidence+"/town.png",timeout:90000});
    if(!await dialog.isVisible())await talk.click();
    await dialog.waitFor();
    await page.locator("#npc-options").getByText("離開",{exact:true}).click();
  }
  await page.evaluate(async bundle => {
    window.expeditionQA = (await import(bundle)).expeditionQA;
  }, bundle);
  if(scenario==="prontera"){
    const visual=()=>page.evaluate(()=>window.expeditionQA.visual());
    const initial=await visual();
    await page.evaluate(()=>window.expeditionQA.stylist());
    const style=page.locator("#st-costume"),hair=page.locator("#st-hair select");
    assert.equal(await style.locator("option").count(),79);
    assert.ok(await hair.locator("option").count()>=140);
    await style.selectOption("sky_emperor");await hair.selectOption("1001");
    await page.locator("#st-reset").click();
    assert.equal(await style.inputValue(),"");
    assert.deepEqual(await visual(),initial);
    await style.selectOption("sky_emperor");await hair.selectOption("1001");
    await page.locator("#st-ok").click();
    assert.deepEqual(await visual(),{...initial,body:"sky_emperor",hair:1001});
    await page.locator("#st-close").click();
    await page.evaluate(()=>window.expeditionQA.stylist());
    assert.equal(await style.inputValue(),"sky_emperor");
    assert.equal(await hair.inputValue(),"1001");
    await style.selectOption({value:""});await hair.selectOption(String(initial.hair));
    await page.locator("#st-ok").click();
    await page.locator("#st-close").click();
    assert.deepEqual(await visual(),initial);
    console.log("STYLIST_ROUNDTRIP_OK");
    // Only the disposable browser profile receives this near-pity fixture.
    await page.evaluate(()=>window.expeditionQA.openMachine(true));
    const panel=page.locator("#mvp-machine");
    const prize=id=>panel.locator('[data-prize="'+id+'"]');
    assert.equal(await panel.locator("[data-prize]").count(),155);
    await prize(420199).click();
    assert.match(await panel.locator("[data-effects]").innerText(),/特殊[\s\S]*POW/);
    await prize(410254).click();
    await panel.locator("[data-detail] img").evaluate(img=>img.decode());
    assert.equal(await panel.locator("progress").evaluate(el=>el.value),149);
    await panel.locator("[data-actions] button").first().click();
    const after=await page.evaluate(()=>window.expeditionQA.machineState());
    assert.equal(after.left,0,JSON.stringify(after));
    assert.equal(after.misses,0);
    assert.equal(after.items.length,1);
    assert.equal(after.items[0].itemId,410254);
    assert.equal(after.items[0].cards.length,1);
    assert.equal(after.items[0].safe,true);
    assert.equal(after.items[0].quality,undefined);
    const [detail,tip,kept]=await page.evaluate(()=>window.expeditionQA.machineTips());
    assert.match(detail,/馬爾杜克/);
    assert.match(tip,/特殊[\s\S]*法老王/);
    assert.equal(kept,true);
    assert.ok(await panel.locator("[data-actions] button").first().isDisabled());
    await panel.locator("[data-tab=bag]").click();
    await panel.locator("[data-bag] button").nth(1).click();
    await panel.locator("[data-bag] button").nth(2).click();
    await panel.locator("[data-close]").click();
    await panel.waitFor({state:"detached"});
    await page.evaluate(()=>window.expeditionQA.openMachine());
    assert.equal(await prize(410254).getAttribute("aria-pressed"),"true");
    const ready=await page.evaluate(()=>window.expeditionQA.machineState().ready);
    assert.equal(ready.drop,false);assert.equal(ready.gum,true);
    await panel.locator("[data-close]").click();
    await panel.waitFor({state:"detached"});
    const ringUid=await page.evaluate(()=>window.expeditionQA.workshop());
    await prize(1001256).click();
    await panel.locator("[data-actions] button").first().click();
    assert.equal(await panel.locator("[data-workshop]").count(),0);
    await panel.locator("[data-close]").click();
    await panel.waitFor({state:"detached"});
    await page.evaluate(()=>window.expeditionQA.smith());
    const tabs=page.locator("#smith-tabs"),go=page.locator("#smith-go");
    const item=page.locator('#smith-list [data-uid="'+ringUid+'"]');
    const tab=mode=>tabs.locator('[data-mode="'+mode+'"]');
    assert.deepEqual(await tabs.locator("button").allTextContents(),["精煉","評級","改造","附魔","影子精煉","影子附魔"]);
    assert.equal(await tab("refine").getAttribute("aria-pressed"),"true");
    await tab("grade").click();assert.equal(await item.count(),0);
    await tab("lt").click();await item.click();
    assert.match(await page.locator("#smith-detail").innerText(),/恢復之戒-LT/);
    await go.click();await page.locator("#npc-options button").first().click();
    assert.equal((await page.evaluate(()=>window.expeditionQA.recycleState())).capsuleState.bag[1001256],1);
    for(let step=0;step<5;step++){
      if(step===1){
        assert.equal(await item.count(),0);
        await tab("grade").click();await item.click();
        for(const width of [390,960]){
          await page.setViewportSize({width,height:700});
          const visible=await page.locator("#smith-detail .smith-cost b").evaluate(el=>el.clientWidth>=100&&el.scrollWidth<=el.clientWidth&&el.textContent.includes("10,000,000"));
          assert.ok(visible,"grade price clipping at "+width);
        }
      }
      await go.click();
      await page.locator("#npc-options button.primary").click();
      assert.match(await page.locator("#smith-detail [role=status]").innerText(),/成功/);
    }
    assert.equal(await item.count(),0);
    await tab("refine").click();await item.click();
    assert.equal(await page.locator("#smith-target").count(),1);
    await page.locator("#smith-close").click();
    await page.evaluate(()=>window.expeditionQA.smith());
    assert.equal(await tab("refine").getAttribute("aria-pressed"),"true");
    assert.equal(await tabs.count(),1);
    await page.locator("#smith-close").click();
    console.log("SMITH_TABS_OK");
    const upgraded=await page.evaluate(()=>window.expeditionQA.recycleState());
    const ring=upgraded.inventory.find(x=>x.uid===ringUid);
    assert.ok(ring.safe&&ring.itemId===490818&&ring.equipmentGrade==="A");
    assert.equal(upgraded.zeny,0);assert.equal(upgraded.capsuleState.bag[1001256],0);
    await page.evaluate(()=>window.expeditionQA.openRecycler(true));
    const recycler=page.locator("#sealed-shop");
    const field=recycler.locator("input");
    assert.equal(await field.count(),1);
    assert.equal(await field.inputValue(),"200");
    await recycler.locator("[data-recycle]").click();
    await recycler.locator("[data-confirm]").click();
    const afterRecycle=await page.evaluate(()=>window.expeditionQA.recycleState());
    assert.deepEqual(afterRecycle.cards,{4001:1,4148:3,4494:2});
    assert.equal(afterRecycle.capsuleState.shards,200);
    await recycler.locator("[data-close]").click();
    await recycler.waitFor({state:"detached"});
    await page.evaluate(()=>window.expeditionQA.openRecycler());
    await recycler.locator("[data-draw]").click();
    assert.match(await recycler.locator("[role=status]").innerText(),/取得 封印/);
    const afterDraw=await page.evaluate(()=>window.expeditionQA.recycleState());
    assert.equal(afterDraw.capsuleState.shards,0);
    assert.equal(afterDraw.capsuleState.misses,149);
    assert.ok(await recycler.locator("[data-draw]").isDisabled());
    await recycler.locator("[data-close]").click();
    await recycler.waitFor({state:"detached"});
    console.log("SEALED_SHOP_OK");
    await page.evaluate(()=>{expeditionQA.prepareShop();expeditionQA.openRecycler()});
    await recycler.getByRole("button",{name:"販賣卡片"}).click();
    await page.setViewportSize({width:390,height:760});
    assert.equal(await recycler.locator("[data-buy]").count(),5);
    for(const stat of ["LUK","VIT","DEX","STR","INT"]){
      assert.equal(await recycler.locator("[data-vt] small").filter({hasText:stat+" ≥ 99"}).count(),1);
    }
    await recycler.locator("[data-vt] img").evaluateAll(images=>Promise.all(images.map(i=>i.decode())));
    assert.ok(await recycler.evaluate(e=>e.scrollWidth<=e.clientWidth+1));
    await recycler.locator("[data-buy='300916']").click();
    await recycler.getByRole("button",{name:"取消",exact:true}).click();
    assert.equal(await page.evaluate(()=>expeditionQA.recycleState().zenyTokens),2);
    await recycler.locator("[data-buy='300916']").click();
    await recycler.locator("[data-purchase='300916']").click();
    assert.equal(await recycler.locator("[data-buy]:disabled").count(),5);
    const bought=await page.evaluate(()=>expeditionQA.recycleState());
    assert.equal(bought.cards[300916],2);assert.equal(bought.zeny,0);assert.equal(bought.zenyTokens??0,0);
    await recycler.locator("[data-close]").click();
    await page.setViewportSize({width:960,height:700});
    await page.evaluate(()=>expeditionQA.smith());
    await tab("grade").click();
    assert.equal(await page.locator("#smith-list [data-uid=grade9]").count(),0);
    assert.equal(await page.locator("#smith-list [data-uid=grade10]").count(),1);
    await tab("shadowEnchant").click();
    assert.equal(await page.locator("#smith-list .cand").count(),1);
    assert.match(await page.locator("#smith-list").innerText(),/\+10/);
    await tab("shadow").click();
    assert.equal(await page.locator("#smith-list .cand").count(),2);
    await page.locator("#smith-close").click();
    console.log("VT_STORE_AND_GATES_OK");
    await page.evaluate(()=>window.expeditionQA.seedAlbum());
    await page.locator("#lobby-char").click();
    await page.locator('button[data-tab="stats"]:visible').click();
    const details=page.locator("#cp-tab-stats .sv-detail");
    await details.locator('[data-view="detail"]').click();
    for(const k of ["1","2","0"]){
      await details.locator('[data-view="'+k+'"]').click();
      assert.equal(await details.locator('[aria-pressed="true"]').count(),2);
      assert.ok(await details.locator(".sv-values").isVisible());
      assert.ok(await details.evaluate(e=>e.scrollWidth<=e.clientWidth+1));
    }
    await details.locator('[data-view="simple"]').click();
    assert.equal(await details.locator(".sv-values").count(),0);
    console.log("DETAIL_PANELS_OK");
    await page.locator('button[data-tab="cards"]').click();
    const album=page.locator("#cp-cards");
    for(const [kind,ids] of [["all",[4001,4148,4157,4489,4494]],["boss",[4148]],["normal",[4001,4157]],["sealed",[4489,4494]]]){
      await page.locator('#cp-card-kinds [data-kind="'+kind+'"]').click();
      assert.deepEqual(await album.locator("[data-card]").evaluateAll(a=>a.map(n=>+n.dataset.card).sort((a,b)=>a-b)),ids);
    }
    await album.locator('[data-card="4489"]').click();
    assert.match(await page.locator("#cp-card-detail").innerText(),/持有 3 張[\s\S]*效果尚未開放/);
    await album.locator('[data-card="4494"]').click();
    assert.match(await page.locator("#cp-card-detail").innerText(),/怒爆/);
    await page.locator("#cp-back").click();
    console.log("CARD_FAMILIES_OK");
    await page.evaluate(()=>window.expeditionQA.resetMachine());
    report.capsule={prizes:58,guaranteed:410254,exclusive:true};
    console.log("CAPSULE_MACHINE_OK");
  }
  await page.evaluate(()=>window.expeditionQA.walkToCaptain());
  const destinationButton = page.getByRole("button", {name: new RegExp(destination)});
  const talkButton = page.getByRole("button", {name: "與隊長交談 空格", exact: true});
  // Movement can open the destination dialog automatically on arrival.
  await destinationButton.or(talkButton).filter({visible: true}).first().waitFor();
  if (!(await destinationButton.isVisible()) && await talkButton.isVisible()) {
    // The prompt follows a moving NPC. Wait for the live button and activate it
    // without requiring a stable screen position across consecutive frames.
    await talkButton.evaluate(button=>button.click()).catch(async error => {
      if (!(await destinationButton.isVisible())) throw error;
    });
  }
  await destinationButton.click();
  assert.equal(await page.locator("#stg-story,#stg-skip,#story").count(),0);
  if(["eddga","kraken","amon_ra"].includes(mvpId))
    assert.equal(await page.locator('#stg-detail .mvp[data-mob="'+mvpId+'"]').count(),1);
  await page.getByRole("button", {name: "出發", exact: true}).click();
  await page.locator("#solo-expedition-source").waitFor({state:"visible"});
  assert.equal(await page.locator("#npc-text .diff-t3,#npc-text [data-t3],#npc-text .diff-reward").count(),0);
  assert.equal(await page.locator("#solo-expedition-stages").count(),0);
  await page.locator("#solo-expedition-source").selectOption(sourceId);
  await page.locator("#solo-expedition-final").selectOption(mvpId);
  assert.match(await page.locator("#solo-expedition-final option:checked").innerText(),/Lv[.]\d+/);
  assert.ok((await page.locator(".solo-map-fields small[aria-live=polite]").textContent()).includes(sourceId));
  await page.getByRole("button", {name: "前往野外", exact: true}).click();
  await page.waitForFunction(stage => window.expeditionQA.read()?.stage === stage, stage);
  report.sheetSubscriptions=await page.evaluate(()=>window.expeditionQA.sheetSubscriptions());
  assert.ok(report.sheetSubscriptions.pending>0&&report.sheetSubscriptions.active>0);
  read = () => page.evaluate(() => window.expeditionQA.read());
  if(scenario==="background"){
    await page.waitForFunction(()=>expeditionQA.read()?.time>.2);
    const start=await page.evaluate(()=>expeditionQA.visibility(true,true,0,true));
    await page.waitForTimeout(2200);
    const hidden=await read();
    assert.ok(hidden.time>start+1,"timer without RAF");
    await page.evaluate(()=>expeditionQA.visibility(false,true,5,true));
    await page.waitForFunction(t=>expeditionQA.read().time>=t+5,hidden.time);
    const resumed=await read();
    const paused=await page.evaluate(()=>expeditionQA.visibility(true,true));
    await page.waitForTimeout(500);
    const end=await read();
    report.background={start,hidden:hidden.time,resumed:resumed.time,paused,state:end.state};
    assert.equal(end.state,"paused");
    assert.equal(end.time,paused);
    assert.deepEqual(errors,[]);
  }else if (scenario==="mvp"&&process.env.SURVIVOR_QA_ZONES){
    report.zones=[];
    for(const entry of [["WZ_HEAVENDRIVE","phreeoni",1159],["NPC_FIREBREATH","detale",1719],["CR_GRANDCROSS","fallingbishop",1871]]){
      const geometry=await page.evaluate(a=>window.expeditionQA.previewMvp(...a),entry);
      await page.screenshot({path:evidence+"/"+entry[0]+".png",timeout:90000});
      const outcome=await page.evaluate(()=>window.finishZoneQA());
      report.zones.push({entry,geometry,outcome});
      console.log(entry[0],JSON.stringify({geometry,outcome}));
      assert.ok(geometry.length);
      for(const g of geometry){
        assert.equal(g.shape,"rect");assert.deepEqual(g.actual,g.expected);assert.ok(g.alpha>0);
      }
      assert.equal(outcome.early,0);assert.ok(outcome.hits.length>0);
      assert.deepEqual(outcome.effects,[]);assert.equal(outcome.displacement,0);
      assert.deepEqual(errors,[]);
    }
  }else if (scenario === "mvp") {
    await page.evaluate(() => window.expeditionQA.startMvpEffects());
    const initial = await page.evaluate(() => window.readMvpEffects());
    await page.evaluate(()=>window.advanceMvpQA(35));
    const result=await page.evaluate(() => window.readMvpEffects());
    report.mvpEffects=result;
    assert.equal(result.calls.filter(hit=>hit.id==="orc_lord").length,3);
    const storm=result.calls.filter(hit=>hit.id==="amon_ra"&&hit.element==="water");
    const pillar=result.calls.filter(hit=>hit.id==="amon_ra"&&hit.element==="fire"&&hit.ignoreMdef);
    const meteor=result.calls.filter(hit=>hit.id==="amon_ra"&&hit.element==="fire"&&!hit.ignoreMdef);
    const impacts=Map.groupBy(meteor,hit=>hit.time);
    assert.equal(impacts.size,7);
    for(const hits of impacts.values()){
      assert.equal(hits.length,15);
      assert.ok(hits.every(hit=>hit.raw===hits[0].raw&&Math.abs(hit.raw-Math.round(hit.raw))<1e-9&&hit.raw>0));
    }
    const times=[...impacts.keys()];
    assert.ok(times.slice(1).every((time,i)=>Math.abs(time-times[i]-1)<.1));
    assert.equal(storm.length,10);
    assert.equal(pillar.length,12,JSON.stringify({casts:result.selectedCasts,amon:result.amon}));
    assert.ok(pillar.every(hit=>hit.ignoreMdef&&hit.raw===pillar[0].raw&&hit.raw>0));
    assert.ok(pillar[0].time>storm.at(-1).time);
    assert.ok(times[0]>pillar.at(-1).time);
    assert.equal(result.drains.length,3,JSON.stringify(result.selectedCasts));
    const [unshielded,shielded,capped]=result.drains;
    assert.ok(unshielded.ranged&&unshielded.taken>1);
    assert.equal(unshielded.healed,unshielded.taken);
    assert.deepEqual(shielded,{mode:"shielded",taken:0,healed:0,ranged:true});
    assert.ok(capped.taken>1);
    assert.equal(capped.healed,1);
    const [earth,shield]=result.directHits;
    assert.equal(result.directHits.length,2,JSON.stringify(result.selectedCasts));
    assert.equal(earth.element,"earth");
    assert.equal(shield.element,"neutral");
    assert.ok(Math.abs(earth.raw-earth.basis*5)<1e-9);
    assert.ok(Math.abs(shield.raw-shield.basis*2)<1e-9);
    for(const [label,hit] of [["earth",earth],["shield-hit",shield]]){
      const cast=result.selectedCasts.find(row=>row.label===label);
      const elapsed=hit.time-cast.time;
      assert.ok(Math.abs(elapsed-3)<=.05, label+" warning duration: "+elapsed);
    }
    assert.ok(result.selectedCasts.some(row=>row.label==="shield-dodge"));
    assert.ok(result.calls.every(hit=>hit.time-initial.since>=2.95));
    assert.deepEqual(result.amon, initial.amon);
    assert.deepEqual(result.attackDelay,{orc:1.248,amon:.854});
    assert.deepEqual(result.attackDelay,initial.attackDelay);
    assert.equal(result.agi.bonus,12);
    assert.ok(result.agi.remaining>210&&result.agi.remaining<=240);
    assert.equal(result.speed.orc,initial.speed.orc/.75);
    assert.equal(result.speed.amon,0);
    assert.equal(result.orcHp-initial.orcHp,9999);
    assert.ok(result.powerRemaining>0&&result.powerRemaining<=25);
    assert.equal(result.orcNormalDamage,initial.orcNormalDamage*3);
    assert.equal(result.orcHit,initial.orcHit*2);
    assert.deepEqual(errors, []);
    await page.screenshot({path: `${evidence}/mvp.png`});
    report.remainingMvpBrains=await page.evaluate(()=>window.expeditionQA.auditRemainingMvpBrains());
    assert.equal(report.remainingMvpBrains.length,6);
    for(const entry of report.remainingMvpBrains){
      assert.equal(entry.selected,1,entry.id);
      assert.ok(entry.hits>0,JSON.stringify(entry));
      assert.ok(entry.firstHit>=2.95,JSON.stringify(entry));
    }
    assert.deepEqual(errors, []);
    for(const [id,spacing] of [["orc_lord",.3],["amon_ra",.45]]){
      const hits=id==="amon_ra"?storm:result.calls.filter(hit=>hit.id===id);
      assert.ok(hits.slice(1).every((hit,index)=>Math.abs(hit.time-hits[index].time-spacing)<.1),id);
    }
  } else {
    report.entry = await read();
    assert.equal(report.entry.duration, 600);
    assert.deepEqual(report.entry.options, {sourceId, finalId: mvpId});
    assert.equal(report.entry.map,"terrain/"+sourceId);
    assert.ok(report.entry.sourcePool.length);
    if(sourceId==="prt_fild08")assert.deepEqual(report.entry.sourcePool.map(m=>m.id),["poring","fabre","pupa","lunatic"]);
    if (sourceId==="moc_pryd06") {
      assert.deepEqual(report.entry.sourcePool.map(({id, weight}) => [id, weight]),
        [["mimic", 35], ["vorit", 35], ["arclouse", 23], ["ancient_mummy", 23]]);
    }
    await page.evaluate(() => window.expeditionQA.holdSurvival());
    await page.locator("#solo-speed").selectOption("3");

    for (const second of [120, 300, 480, 600]) {
      await page.waitForFunction(second => {
        const run = window.expeditionQA.read();
        return run && run.time >= second && (second < 600 || run.activeFinals.length > 0);
      }, second, {timeout: 360000});
      const observation = await read();
      assert.equal(observation.speed,3);
      assert.equal(observation.autoCards,true);
      report.checkpoints.push(observation);
      assert.deepEqual(observation.saved, report.entry.options);
      if (second < 600) assert.deepEqual(observation.activeFinals, []);
      await saveReport();
      console.log("EXPEDITION_CHECKPOINT", second, observation.time);
    }
    const finale = report.checkpoints.at(-1).activeFinals;
    assert.equal(finale.length, 1);
    assert.equal(finale[0].id, mvpId);
    assert.ok(finale[0].bornAt >= 600 && finale[0].bornAt < 600.1);
    if(report.entry.finalKind==="mvp")assert.ok(finale[0].distance<320,JSON.stringify(finale));
    await page.evaluate(() => window.expeditionQA.defeatBosses());
    if (scenario === "goblin_camp") {
      // Exercise the old Relic grade even when the optional mini-boss drop does not roll.
      assert.equal(await page.evaluate(() => window.expeditionQA.collectLegacyGoblinMask()), 4);
      await page.locator("#drop-reveal .dr-get").waitFor({state: "visible"});
    }
    await page.waitForFunction(() => document.querySelector("#gameover:not(.hidden)")
      || window.expeditionQA.read()?.settlementErrors.length, undefined, {timeout: 120000});
    report.settlement = await read();
    assert.deepEqual(report.settlement.settlementErrors, []);
    await page.locator("#gameover").waitFor({state: "visible"});
    assert.ok(await page.locator("#npc-dialog").isHidden(),"no campaign dialogue over settlement");
    const settlementText = await page.locator("#go-stats").innerText();
    assert.match(settlementText, /職業\s*劍士/u);
    assert.match(settlementText, /基本等級\s*\d+/u);
    assert.match(settlementText, /職業等級\s*\d+/u);
    assert.doesNotMatch(settlementText, /\b(?:Base Lv|Job Lv|Job)\b/u);
    assert.equal(report.settlement.state, "over");
    assert.equal(report.settlement.saved, null);
    assert.deepEqual(report.settlement.defeated, report.entry.finalKind==="mvp"?[mvpId]:[]);
    assert.deepEqual(report.settlement.outcomes, [true]);
    if (scenario === "goblin_camp") {
      assert.ok(report.settlement.goblinMasks.some(item => item.quality === 4 && item.affixCount === 3));
    }
    assert.deepEqual(errors, []);
    await page.screenshot({path: `${evidence}/settlement.png`, timeout: 90000});
  }
} catch (error) {
  report.error = String(error);
  if (read) report.failureState = await read().catch(() => null);
  throw error;
} finally {
  await saveReport();
  await browser.close();
}
