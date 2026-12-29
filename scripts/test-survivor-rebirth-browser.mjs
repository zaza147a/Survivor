// Run against a prepared solo site. Isolate the roster in a fresh Chromium context.
import {upperRoutes} from "./survivor-ro-job-progress.mjs";
import {createRequire} from "node:module";
import {readFileSync,existsSync} from "node:fs";
import {sep,resolve} from "node:path";
import assert from "node:assert/strict";
const {chromium}=createRequire(import.meta.url)("playwright");
const root=resolve(process.argv[2]);
const data=name=>JSON.parse(readFileSync(new URL("./survivor-"+name+".json",import.meta.url),"utf8"));
const upperCatalog={...data("upper"),...data("druid")};
const selectableUpper=Object.values(upperCatalog).filter(row=>!row.triggerOnly);
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH});
async function arenaProfile(page,label){
 const data=await page.evaluate(async()=>{
   const g=towerGame(),boss=g.towerRun?.boss;
   if(boss){g.god=true;boss.hp=boss.maxHp=1e10;}
   const rows=[],advance=g.advance,render=g.renderWorld;
   let count=0,logic=0,world=0;
   g.advance=function(dt){const t=performance.now();advance.call(this,dt);logic+=performance.now()-t};
   g.renderWorld=function(){const t=performance.now();render.call(this);world+=performance.now()-t;count++};
   try{
     for(let i=0;i<4;i++)await new Promise(r=>requestAnimationFrame(r));
     count=logic=world=0;
     const start=g.time;
     for(let i=0;i<30;i++)rows.push(await new Promise(r=>requestAnimationFrame(r)));
     const ms=(rows.at(-1)-rows[0])/(rows.length-1);
     return {ms:Math.round(ms),count,logic:+(logic/count).toFixed(2),world:+(world/count).toFixed(2),sim:+(g.time-start).toFixed(3),fx:g.fx.length};
   }finally{g.advance=advance;g.renderWorld=render}
 });
 console.log("TOWER_PROFILE",label,JSON.stringify(data));
 assert.ok(data.count>0&&data.sim>0);
}
async function checkMachine(p){
 const viewport=p.viewportSize(), panel=p.locator("#mvp-machine");
 const prize=id=>panel.locator('[data-prize="'+id+'"]'), search=panel.locator("input");
 const tab=k=>panel.locator("[data-tab="+k+"]").click();
 const close=async()=>{await panel.locator("[data-close]").click();await panel.waitFor({state:"detached"})};
 await p.setViewportSize({width:960,height:700});
 await p.evaluate(()=>window.testMachine(true));
 const {baseGear}=await import("./survivor-tw-gacha.mjs");
 const crowns=data("frontier").filter(item=>item.slot==="頭上");
 const series=new Set(["gap","ring","rune","yorscalp","morocc","garnet","asprika","radiance","sky","curse","strategy"]);
 const awards=data("depth-gear").filter(item=>series.has(item.series)&&!item.from&&![510166,510172].includes(item.id));
 const expected=[...baseGear,...crowns,...awards].map(item=>item.id).concat(1001256);
 const shown=await panel.locator("[data-prize]").evaluateAll(rows=>rows.map(b=>Number(b.dataset.prize)));
 assert.equal(new Set(shown).size,shown.length);
 assert.deepEqual(shown.sort((a,b)=>a-b),expected.sort((a,b)=>a-b));
 for(const id of [2541,490103,490189,470127,480894,400990,400992,401060,401220,401447,401554]){
   const entry=prize(id);
   assert.equal(await entry.count(),1);
   await entry.locator("img").first().evaluate(img=>img.decode());
 }
 for(const id of [480115,490467,490468,470199])assert.equal(await prize(id).count(),0);
 if(process.argv.includes("--dummy")){await close();return}
 assert.equal(await prize(480968).count(),1);
 assert.equal(await prize(491142).count(),1);
 assert.equal(await prize(490452).count(),0);
 for(const id of [400723,400724,490088])assert.equal(await prize(id).count(),1);
 assert.ok(await prize(510165).isVisible());
 assert.equal(await prize(510166).count(),0);
 const draw=panel.locator("[data-actions] button").first();
 assert.ok(await draw.isDisabled());
 await search.fill("尼羅河貴族高跟鞋");
 assert.ok(await prize(22071).isVisible());
 assert.equal(await prize(470354).count(),0);
 await prize(22071).click();
 await panel.locator("[data-detail] img").evaluate(img=>img.decode());
 assert.match(await panel.locator("[data-effects]").innerText(),/俄塞里斯/);
 await search.fill("神龍戰靴");
 assert.ok(await prize(470440).isVisible());
 assert.equal(await prize(470441).count(),0);
 await prize(470440).click();
 await panel.locator("[data-detail] img").evaluate(img=>img.decode());
 assert.match(await panel.locator("[data-effects]").innerText(),/深淵湖水龍寶寶.*尚未開放/);
 await search.fill("邊界符文冠冕");
 const filtered=await panel.locator("[data-prize]:visible").evaluateAll(rows=>rows.map(b=>Number(b.dataset.prize)));
 assert.deepEqual(filtered.sort((a,b)=>a-b),crowns.map(item=>item.id).sort((a,b)=>a-b));
 await search.fill("");
 await panel.locator("[data-filters]").getByText("披肩",{exact:true}).click();
 await search.fill("時光超越者斗篷");
 assert.equal(await panel.locator("[data-prize]:visible").count(),1);
 await prize(480076).click();
 await panel.locator("[data-detail] img").evaluate(img=>img.decode());
 await p.setViewportSize({width:390,height:760});
 assert.ok(await panel.locator("[data-back]").isVisible());
 const before=await draw.boundingBox();
 assert.ok(before.y+before.height<=760);
 assert.ok(await panel.locator("[data-effects]").evaluate(el=>{el.scrollTop=500;return el.scrollTop>0}));
 assert.deepEqual(await draw.boundingBox(),before);
 await panel.locator("[data-back]").click();
 assert.equal(await search.inputValue(),"時光超越者斗篷");
 await search.fill("不存在的測試頭獎");
 await panel.getByText("清除篩選",{exact:true}).click();
 await prize(1001256).click();
 assert.match(await panel.locator("[data-picked]").innerText(),/碎片/);
 await panel.locator("[data-back]").click();
 await prize(410254).click();
 await tab("other");
 assert.ok(await panel.locator("[data-balls]").isVisible());
 await tab("bag");
 const supplies=panel.locator("[data-bag] button");
 await supplies.nth(1).click();await supplies.nth(2).click();
 assert.equal(await supplies.nth(1).getAttribute("aria-pressed"),"false");
 assert.equal(await supplies.nth(2).getAttribute("aria-pressed"),"true");
 await tab("draw");
 assert.match(await panel.locator("[data-picked]").innerText(),/古代夢羅克貴族首飾/);
 assert.equal(await panel.locator("progress").evaluate(el=>el.value),149);
 await draw.click();
 const w=await p.evaluate(()=>window.machineWallet());
 assert.deepEqual([w.mvpCapsules,w.capsuleState.misses,w.capsuleState.target,w.inventory.at(-1).itemId],[0,0,410254,410254]);
 assert.ok(await draw.isDisabled());
 await close();
 await p.setViewportSize(viewport);
 await p.evaluate(()=>window.testMachine(false));
 assert.equal(await prize(410254).getAttribute("aria-pressed"),"true");
 await close();
 await p.setViewportSize({width:960,height:700});
 await p.evaluate(()=>{window.restoreMachine();window.testMachine(true)});
 await prize(510165).click();
 assert.ok(await draw.isEnabled());
 assert.equal(await panel.locator("[data-gap]").count(),0);
 await draw.click();
 const pair=await p.evaluate(()=>window.reloadMachineGear());
 assert.deepEqual(pair.map(i=>[i.itemId,!!i.quality,i.safe,!!i.tier,i.affixes??[]]),
   [[510165,false,true,false,[]],[510166,false,true,false,[]]]);
 await close();
 await p.evaluate(()=>{window.restoreMachine();window.testMachine(true)});
 for(const id of [470291,490669,491101,1001256]){
   await prize(id).click();
   const info=await panel.locator("[data-detail] img").evaluate(async img=>{
     await img.decode();
     return [img.getAttribute("src"),img.naturalWidth,img.naturalHeight];
   });
   assert.deepEqual(info,["assets/capsule/"+id+"_art.png",75,100]);
 }
 await close();
 await p.evaluate(()=>window.restoreMachine());
 await p.setViewportSize(viewport);
 console.log("CAPSULE_UI_OK");
}
async function checkChristmas(p){
 await p.clock.setFixedTime(new Date("2026-12-30T09:00:00+08:00"));
 await p.setViewportSize({width:390,height:844});
 await p.evaluate(()=>window.testMachine("snow"));
 const panel=p.locator("#mvp-machine");
 await panel.locator("[data-tab=christmas]").click();
 const page=panel.locator("[data-page=christmas]"),options=page.locator(".snow-options button");
 const quantity=page.locator("input[type=number]"),buy=page.locator(".snow-order > button");
 const balances=()=>p.evaluate(()=>{
   const {christmas26,bag,misses}=machineWallet().capsuleState;
   return [christmas26.count,bag.drop,bag.gum,misses];
 });
 assert.equal(await quantity.count(),0);
 await options.nth(3).click();
 assert.equal(await quantity.getAttribute("max"),"10");
 assert.ok(await page.evaluate(el=>el.scrollWidth<=el.clientWidth+1));
 for(const v of ["","0","-1","1.5","11"]){
    await quantity.fill(v);
    assert.ok(await buy.isDisabled(),v);
 }
 await quantity.fill("4");
 assert.match(await page.locator(".snow-order").innerText(),/使用 40 片雪花，剩餘 65 片/);
 p.once("dialog",d=>d.dismiss());
 await buy.click();
 assert.deepEqual(await balances(),[105,1,2,149]);
 const notices=[];
 p.on("dialog",d=>{notices.push(d.message());return d.accept()});
 await buy.evaluate(b=>{b.click();b.click()});
 assert.equal(notices.length,1);
 assert.match(notices[0],/40 片.*× 4/);
 assert.deepEqual(await balances(),[65,5,2,149]);
 await p.setViewportSize({width:1280,height:800});
 await options.nth(4).click();
 await page.getByRole("button",{name:"最大",exact:true}).click();
 assert.equal(await quantity.inputValue(),"3");
 await buy.click();
 assert.deepEqual(await balances(),[5,5,5,149]);
 assert.ok(await buy.isDisabled());
 assert.match(await page.locator(".snow-order").innerText(),/尚缺 15 片/);
 await options.first().click();
 assert.equal(await quantity.count(),0);
 assert.ok(await page.locator("input[type=search]").isVisible());
 console.log("CHRISTMAS_BULK_OK");
}
async function capeProbe(){
 const p=await browser.newPage({locale:"zh-TW",serviceWorkers:"block"});
 p.on("pageerror",e=>console.log("CAPE_ERROR",e.message));
 p.on("console",msg=>{if(msg.type()==="error")console.log("PREVIEW_ERROR",msg.text().slice(0,500))});
 await p.route("**/*",async route=>{
  const path=resolve(root,"."+new URL(route.request().url()).pathname);
  if(!path.startsWith(root+sep)||!existsSync(path))return route.abort();
  if(!path.endsWith("main-B5fPZH1M.js"))return route.fulfill({path});
  const src=readFileSync(path,"utf8")
   // The isolated client has no cloud account. Supply a local weekly board only
   // in this browser fixture so the tower can exercise real assets and movement.
   .replace("function towerClient(){",`function towerClient(){
     if(typeof survivorCloud==="undefined"||!survivorCloud?.client?.account)
       return {account:{id:"test-tower"},towerBoard:async()=>({leaders:[],best:0,week:"test"}),
         towerSubmit:async(hero,points)=>({best:points,position:1})};`)
   .replace("const {id,sheet}=entry;","$& window.relay.decoded+=+sheet.loaded;window.relay.cold+=+(sheet.pixels>0);")

   .replace("if(anim)game.addFx(anim);return;", "if(anim){anim.capeKey=fx;game.addFx(anim)}return;")
   .replace("if(follow)effect.anchor=point;","effect.capeKey=fx;$&")
   .replace('const effect = xt("str_thunderstorm", x, y, .7*survivorAreaScale(game,weapon), 0);','$&if(effect)effect.capeKey="str_thunderstorm";');
  await route.fulfill({contentType:"text/javascript",body:src+"\n"+readFileSync(new URL("./test-fixtures/actors.js",import.meta.url),"utf8")+"\nwindow.testMachine=seed=>{if(seed){window.beforeMachine=structuredClone(Pt());Yo({...window.beforeMachine,mvpCapsules:1,capsuleState:{misses:149,bag:{drop:1,gum:2},...(seed==='snow'?{christmas26:{count:105}}:{})}})}capsuleTown()};window.machineWallet=()=>Pt();window.reloadMachineGear=()=>{const gear=JSON.parse(JSON.stringify(Pt().inventory.slice(-2)));WI(gear,[]);return gear};window.restoreMachine=()=>Yo(window.beforeMachine);window.capeTest="+fight.toString()+";window.checkDigits=()=>{const n=new SurvivorDamageNumber(12345,0,0,0,0xffffff,3.2,true);n.setValue(2345678,0xffd329,false);const count=n.view.children.length;n.view.destroy({children:true});return [count,...[999,1000,12345,999999,2345678,1e9].map(v=>survivorCompactDamage(v)),...[1e9,1e12,1e15,1e18].map(Ha)]};window.towerProbe=()=>{const c={...survivorPreviewCharacter('rogue'),level:100,id:'dummy-test',name:'Tower'};survivorEquipPreviewWeapons(c,['bash']);let npc;survivorRegisterInfiniteTower({addNpc(...a){npc=a}},()=>c);npc.at(-1)();return [towerPool().length,Pt().mvpCapsules??0]};window.towerAssets=()=>{const sheets=[...new Set(towerPool().map(towerSheet))];return [sheets.length,sheets.filter(s=>s.loaded||s.url?.startsWith('blob:')).length,sheets.filter(s=>s.url?.startsWith('blob:')).length,sheets.filter(s=>s.lazySource).length]};window.bossUrls=()=>towerPool().map(id=>towerSheet(id).url).filter(Boolean).map(url=>new URL(url,location.href).href);window.towerGame=()=>svCoreTraining?.game;window.testTowerTick=t=>svCoreTraining.tick(t);window.towerWallet=()=>Pt().mvpCapsules??0;window.seedTowerSupplies=()=>Yo({...Pt(),zeny:8000000,capsuleState:{bag:{power:2,drop:3},ready:{power:true,drop:true}}});window.readTowerSupplies=()=>[Pt().zeny,Pt().capsuleState.bag.power,Pt().capsuleState.bag.drop,towerGame().loadout.survivorMeal,towerGame().stats.ext.renewalLoadout.capsulePower];window.practice=()=>{const c={...survivorPreviewCharacter('rogue'),level:100,id:'dummy-test',stats:{str:90,agi:80,vit:30,int:60,dex:80,luk:30}};survivorEquipPreviewWeapons(c,['bash']);sd([{...c,dev:true,starterGiven:true}]);window.beforeTraining=Es.ticker.count;window.townWarmups=0;re.warmMap=async()=>window.townWarmups++;prepareExpeditionAssets(re,Hf,'endless','test-expedition');svCoreTrainingEntry(c);document.getElementById('survivor-training-entry').click()};window.trainingExitState=()=>[svCoreTraining===null,Es.ticker.count-window.beforeTraining,re.maps.has('endless'),document.querySelectorAll('canvas.world3d').length,!!ce,!!survivorPostTexture];window.probePopup=()=>{const g=svCoreTraining.game,e=g.enemies[0],d=g.addNumber(12500,e.x,e.y,50,0xffffff,1.6,false);return [d.scale,d.view.children.length,e.sprite.visible,e.view.children.some(x=>x.texture===survivorPostTexture)]};window.probeTarget=()=>{const g=svCoreTraining.game,e=g.enemies[0];return [g.enemies.length,e.hp,e.maxHp,survivorOriginalMonster(e),g.dmgLog.size]};"});
 });
 await p.goto("http://localhost/index.html",{waitUntil:"domcontentloaded"});
 await p.waitForSelector("#sp-play.ready",{timeout:90000}).catch(async error=>{
   console.log("STARTUP_TIMEOUT",(await p.locator("body").innerText()).slice(0,350));
   throw error;
 });
 if(process.argv.includes("--christmas"))return checkChristmas(p);
 if(!process.argv.includes("--portrait")){
 if(!process.argv.includes("--dummy")){
 const terrain=await p.evaluate(()=>window.capeTest("terrain"));
 assert.deepEqual(terrain,[true,false]);
 console.log("TERRAIN_LOAD_OK",terrain);
 const decoded=await p.evaluate(()=>window.capeTest("audio"));
 assert.ok(decoded>0);
 console.log("AUDIO_DECODE_OK",decoded);
 const fields=await p.evaluate(()=>window.capeTest("fields"));
 console.log("ARCH_STR_LIFETIME",JSON.stringify(fields));
 assert.equal(fields.length,20);
 for(const [key,ms,last,expired] of fields){
  assert.ok(last>=ms-900,key+" disappeared early at "+last+"/"+ms);
  assert.ok(expired,key+" survived expiry");
 }
 for(const tier of [3,4,5,6,7,8]){
  const result=await p.evaluate(t=>window.capeTest(t),tier);
  console.log("CAPE_RESULT",JSON.stringify(result));
  if(tier===8){
    assert.ok(result.counts["ro_abc_abyss_flame/fire"]?.[1]>0);
    assert.ok(result.visible.str_abc_abyss_flame_0>0);
    continue;
  }
  if(tier===7){
    assert.ok(result.counts["ro_abc_from_the_abyss/neutral"]?.[1]>0);
    assert.ok(result.visible.str_abc_from_the_abyss_0>0);
    assert.equal(result.rate,1.5);
    continue;
  }
  assert.equal(result.proc,13);
  if(tier===6){assert.ok(result.remaining<=0);continue}
  const pairs=tier===3?[
   ["thunderstorm/wind","str_thunderstorm"],["heavens_drive/earth","fx_grounddrift"],
   ["ro_so_earthgrave/earth","str_new_earthgrave"],["ro_so_diamonddust/water","str_new_diamonddust"],
   ["ro_wl_hellinferno/fire","str_wl_hellinferno_0"],["ro_wl_hellinferno/dark","str_wl_hellinferno_1"],
   ["ro_wl_chainlightning/wind","str_wl_chainlightning_1"]]:
   tier===4?[["ro_abc_abyss_square/neutral","str_abc_abyss_square_0"],["ro_abc_from_the_abyss/neutral","str_abc_from_the_abyss_0"]]:
   [["ro_wl_comet/neutral","str_wl_comet_0"],["ro_wl_comet/neutral","str_wl_comet_1"]];
  for(const [skill,fx] of pairs){
   assert.ok(result.counts[skill]?.[1]>0,skill);
   assert.ok(result.visible[fx]>0,fx);
  }
 }
 }
 p.on('console',m=>{if(m.type()==='error')console.log('PRACTICE_ERROR',m.text().slice(0,300))});
 assert.deepEqual(await p.evaluate(()=>window.checkDigits()),[4,'999','1K','12.3K','1M','2.3M','1000M','1B','1T','1Qa','1Qi']);
 const session=await p.context().newCDPSession(p);
 await session.send("Performance.enable");
 let initialListeners;
 async function profile(round){
   await session.send("HeapProfiler.collectGarbage");
   const metrics=Object.fromEntries((await session.send("Performance.getMetrics")).metrics.map(x=>[x.name,x.value]));
   initialListeners??=metrics.JSEventListeners;
   assert.ok(metrics.JSEventListeners<=initialListeners+1,"training listeners accumulated "+metrics.JSEventListeners+" vs "+initialListeners);
   const frames=await p.evaluate(async()=>{
     const ts=[];
     for(let i=0;i<16;i++)ts.push(await new Promise(resolve=>requestAnimationFrame(resolve)));
     return Math.round((ts.at(-1)-ts[0])/15);
   });
   console.log("TOWN_PERF",round,JSON.stringify([metrics.Nodes,metrics.JSEventListeners,Math.round(metrics.JSHeapUsedSize/1048576),frames,metrics.Documents]));
 }
 for(let round=0;round<4;round++){
 await p.evaluate(()=>window.practice());
 const panel=p.locator("#dummy-settings");
 await p.setViewportSize(round%2?{width:390,height:780}:{width:1280,height:800});
 assert.ok(await panel.evaluate(el=>el.scrollWidth<=el.clientWidth+1));
 assert.equal(await panel.locator("[name=Size]").evaluate(el=>el.offsetTop),await panel.locator("[name=Race]").evaluate(el=>el.offsetTop));
 assert.equal(await panel.locator("[name=Size]").inputValue(),"Medium");
 const race=["Dragon","DemiHuman","Undead","Brute"][round];
 assert.equal(await panel.locator("[name=Race]").inputValue(),"Formless");
 assert.equal(await panel.locator("[name=Race] option").count(),10);
 await panel.locator("[name=Race]").selectOption(race);
 const size=["Small","Large","Medium","Small"][round];
 await panel.locator("[name=Size]").selectOption(size);
 await panel.locator("[name=Element]").selectOption("Fire");
 await panel.locator("[name=ElementLevel]").selectOption("3");
 for(const [k,n] of [["Defense",100],["MagicDefense",50],["Res",300],["Mres",200]])await panel.locator("[name="+k+"]").fill(String(n));
 await panel.locator("[type=submit]").click();
 await p.waitForSelector("#dummy-hud",{timeout:30000});
 await p.waitForFunction(()=>window.probeTarget()[4]>0,null,{timeout:12000});
 assert.equal(await p.evaluate(()=>window.towerGame().script.map),"terrain/ecl_tdun03");
 if(round===0)await arenaProfile(p,"dummy");
 assert.deepEqual(await p.evaluate(()=>window.probePopup()),[3.2,5,false,true]);
 const dps=p.locator("#dps[data-training]");
 await dps.locator(".dps-total").waitFor({state:"visible"});
 assert.equal(await dps.locator(".dps-list [data-key]").count()>0,true);
 await p.locator("#dummy-hud #dps-toggle").click();
 assert.equal(await dps.isVisible(),false);
 await p.keyboard.press("k");
 await dps.waitFor({state:"visible"});
 const [n,hp,max,m]=await p.evaluate(()=>window.probeTarget());
 assert.equal(m.Size,size);assert.equal(m.Race,race);
 assert.ok(await p.evaluate(()=>towerGame().trainingDamage.peak>0));
 assert.match(await dps.locator(".dps-total").innerText(),/最高/);
 await p.evaluate(()=>{window.previousMeter=towerGame().trainingDamage});
 assert.deepEqual([n,hp,m.Element,m.ElementLevel,m.Defense,m.MagicDefense,m.Res,m.Mres],[1,max,"Fire",3,100,50,300,200]);
 await p.locator("#dummy-hud").getByText("設定木樁").click();
 assert.equal(await panel.locator("[name=Size]").inputValue(),size);
 assert.equal(await panel.locator("[name=Race]").inputValue(),race);
 await panel.locator("[name=Race]").selectOption("Angel");
 await panel.locator("[name=Size]").selectOption("Large");
 await panel.locator("[name=Element]").selectOption("Ghost");
 await panel.locator("[name=Res]").fill("0");
 await panel.locator("[type=submit]").click();
 assert.equal(await p.evaluate(()=>window.probeTarget()[3].Res),0);
 assert.ok(await p.evaluate(()=>towerGame().trainingDamage!==window.previousMeter));
 assert.deepEqual(await p.evaluate(()=>[probeTarget()[3].Size,probeTarget()[3].Element]),["Large","Ghost"]);
 const reset=await p.evaluate(()=>{
   const meter=towerGame().trainingDamage;
   [...document.querySelectorAll("#dummy-hud button")].find(el=>el.textContent==="重測").click();
   return [meter!==towerGame().trainingDamage,towerGame().trainingDamage.peak];
 });
 assert.deepEqual(reset,[true,0]);
 assert.equal(await p.evaluate(()=>probeTarget()[3].Race),"Angel");
 assert.match(await p.locator("#dummy-hud").innerText(),/天使種族/);
 await p.waitForFunction(()=>window.probeTarget()[4]>0,null,{timeout:12000});
 assert.equal(await p.locator("#dps").count(),1);
 await dps.locator(".dps-total").waitFor({state:"visible"});
 await p.evaluate(()=>{window.exitControls=[...document.querySelectorAll("#dummy-hud button,#dummy-hud input")]});
 await p.locator("#dummy-hud").getByText("離開").click();
 await p.waitForSelector("#dummy-hud",{state:"detached"});
 assert.equal(await p.locator("#dps,#dps-toggle").count(),0);
 await p.waitForFunction(()=>document.body.classList.contains("in-lobby"),null,{timeout:60000});
 await p.waitForFunction(()=>window.trainingExitState()[0]);
 assert.ok(await p.evaluate(()=>{
   const nodes=window.exitControls;
   delete window.exitControls;
   return nodes.length===4&&nodes.every(n=>!n.isConnected&&!n.onclick&&!n.onchange);
 }));
 const state=await p.evaluate(()=>window.trainingExitState());
 console.log("DUMMY_EXIT",state);
 assert.deepEqual(state,[true,0,false,1,true,false]);
 console.log("DUMMY_OK",n,hp,max);
 if(round===0)await p.waitForTimeout(4500);
 assert.equal(await p.evaluate(()=>window.townWarmups),0);
 await profile(round);
 }
 await checkMachine(p);
 if(process.argv.includes("--dummy")){console.log("DUMMY_PRIZES_OK");return}
 }
 await p.evaluate(()=>seedTowerSupplies());
 const [size,initial]=await p.evaluate(()=>window.towerProbe());
 console.log("TOWER_POOL",size);
 assert.ok(size>=174);
 p.on("console",m=>{if(m.type()==="error")console.log("TOWER_ERROR",m.text().slice(0,300))});
 await p.evaluate(()=>window.relay={decoded:0,cold:0,frames:[],kill:[]});
 const urls=new Set(await p.evaluate(()=>bossUrls())),requests=[];
 p.on("request",r=>{if(urls.has(r.url()))requests.push(r.url())});
 const dialog=p.locator("dialog.infinite-tower");
 await dialog.getByRole("button",{name:"選擇寶箱"}).click({timeout:5000});
 await dialog.getByText("開始挑戰").waitFor({timeout:90000});
 const assets=await p.evaluate(()=>towerAssets());
 console.log("TOWER_RESIDENT",assets);
 assert.ok(assets[0]>0&&assets[0]===assets[1]);
 const preloadCount=requests.length;
 assert.ok(preloadCount>0);
 assert.equal(await dialog.locator("select").count(),6);
 assert.ok(await dialog.locator("#tower-power").isChecked());
 const auto=dialog.locator("#tower-auto-element");
 assert.equal(await auto.isChecked(),false);
 assert.match(await dialog.locator("#tower-auto-help").innerText(),/無屬性魔法增傷/);
 await auto.check();
 await dialog.locator("#solo-meal").selectOption("35");
 assert.doesNotMatch(await dialog.locator("select").allTextContents().then(a=>a.join("")),/掉寶|貪婪|智慧神器|豐收/);
 await dialog.getByText("開始挑戰").click();
 const ids=[];
 for(let i=1;i<=50;i++){
   await p.waitForFunction(n=>window.towerGame()?.towerRun?.boss&&towerGame().towerRun.floor===n,i,{timeout:15000});
   if(i===1){
     assert.equal(await p.locator('[id^="survivor-preview-"]').count(),0);
     await p.locator(".hud-portrait").click({timeout:4000});
     const status=p.locator("#run-stats");
     await status.waitFor({state:"visible",timeout:3000});
     const text=await status.innerText();
     for(const label of ["STR","ATK","MATK","ASPD","局內暴擊傷害"])assert.ok(text.includes(label),label);
     await status.locator(".rs-close").click();
     await status.waitFor({state:"hidden"});
     console.log("PORTRAIT_STATS_OK");
     if(process.argv.includes("--portrait"))return;
   }
   if(i===1||i===50)assert.deepEqual(await p.evaluate(()=>readTowerSupplies()),[0,1,3,35,true]);
   if(i===1){
     await p.evaluate(()=>{
       const g=towerGame(),render=g.renderWorld;
       let last=1;
       g.renderWorld=function(){
         const t=performance.now();
         render.call(this);
         if(last!==this.towerRun.floor){
           last=this.towerRun.floor;
           window.relay.frames.push(performance.now()-t);
         }
       };
     });
     await arenaProfile(p,"1x");
     await p.locator("#solo-speed").selectOption("3");
     await arenaProfile(p,"3x");
     await p.locator("#solo-speed").selectOption("1");
   }
   await p.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>done()))));
   const hit=await p.evaluate(()=>{
     const g=towerGame(),r=g.towerRun,e=r.boss;
     if(e.def.id!==r.pool[r.floor-1])throw Error("wrong fixed boss on floor "+r.floor);
     if(r.autoElement!==true)throw Error("tower automatic matchup lost");
     if(g.script.map!=="terrain/ecl_tdun03"||g.enemies.length!==1||g.bossBrains.size!==1)throw Error("tower arena isolation");
     g.god=true;
     if(g.world3d.allBatches.some(b=>[...b.keys()].some(s=>g.world3d.towerRetired.has(s))))throw Error("stale tower texture at "+r.floor+" "+e.def.id+" "+g.world3d.allBatches.flatMap(b=>[...b.keys()].filter(s=>g.world3d.towerRetired.has(s)).map(s=>[s.width,s.height,s.src?.slice(-80)])));
     if(r.deadline-g.time<100||r.deadline-g.time>120)throw Error("tower timer");
     e.hp=e.maxHp=10000000;
     g.damageEnemy(e,100000,{src:g.basicAttack,final:true,element:"neutral"});
     const dealt=10000000-e.hp;
     if(r.floor===2){
       if(!window.breakNumber||g.numbers.includes(window.breakNumber))throw Error("frozen damage number");
       const gl=g.world3d.renderer.getContext(),check=gl.clientWaitSync.bind(gl);
       gl.clientWaitSync=()=>gl.TIMEOUT_EXPIRED;
       window.unblockTower=()=>{gl.clientWaitSync=check};
     }
     const t=performance.now();
     g.killEnemy(e);g.killEnemy(e);
     window.relay.kill.push(performance.now()-t);
     return [e.def.id,dealt,r.cleared,g.runItems.slots.size,g.runLoot.length,g.runCards.length];
   });
   await p.waitForFunction(()=>towerGame().towerRun.intermission>0);
   if(i===1){
     assert.match(await p.locator("#kills").textContent(),/準備第 2 層/);
     await p.locator("#solo-speed").selectOption("3");
   }
   await p.evaluate(async n=>{
     const g=towerGame(),r=g.towerRun,clock=g.time;
     if(r.boss||g.enemies.length||g.bossBrains.size)throw Error("old MVP retained");
     if(n===1){
       const before=r.intermission;
       window.testTowerTick({deltaMS:100});
       if(Math.abs(before-r.intermission-.3)>1e-6)throw Error("break speed");
     }
     if(n>1)window.testTowerTick({deltaMS:1700});
     if(!(g.time>clock))throw Error("simulation frozen during break");
     if(n===1)window.breakNumber=g.addNumber(987654,g.player.x,g.player.y,50,0xffffff);
     if(n===2)window.loadingTime=g.time;
   },i);
   if(i===2){
     await p.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
     assert.equal(await p.locator("#timer").textContent(),"載入中");
     assert.ok(await p.evaluate(()=>!towerGame().towerRun.boss));
     await p.waitForFunction(()=>towerGame().time>window.loadingTime);
     await p.evaluate(()=>window.unblockTower());
   }
   ids.push(hit[0]);
   assert.deepEqual(hit.slice(1),[10000-1000*Math.floor((i-1)/10),i,5,0,0]);
 }
 assert.equal(new Set(ids).size,50);

 await p.waitForFunction(()=>towerGame()?.towerRun?.boss&&towerGame().towerRun.floor===51);
 await p.waitForFunction(()=>document.getElementById("timer").textContent.startsWith("02:")||document.getElementById("timer").textContent.startsWith("01:"));
 const relayStats=await p.evaluate(()=>{
   function stats(items){
     const nums=items.slice().sort((a,b)=>a-b);
     return [nums.length,...[.5,.95,1].map(q=>+nums[Math.floor((nums.length-1)*q)].toFixed(2))];
   }
   return {decoded:relay.decoded,cold:relay.cold,render:stats(relay.frames),kill:stats(relay.kill)};
 });
 console.log("TOWER_RELAY",JSON.stringify(relayStats));
 assert.equal(relayStats.decoded,51);
 assert.equal(relayStats.cold,0);
 const playing=await p.evaluate(()=>towerAssets());
 console.log("TOWER_REQUESTS",preloadCount,requests.length-preloadCount,playing);
 assert.equal(requests.length,preloadCount);
 assert.equal(playing[2],assets[2]);
 assert.ok(playing[3]<=assets[3]+4);
 assert.equal(await p.locator("#tower-hud").count(),0);
 assert.equal(await p.locator("#kills").textContent(),"第 51 層");
 assert.match(await p.locator("#timer").textContent(),/^(02:00|01:[0-5][0-9])$/);
 // Small screens suppress the DPS panel. Exercise both layouts explicitly.
 await p.setViewportSize({width:390,height:780});
 assert.equal(await p.locator("#dps-toggle").count(),1);
 assert.equal(await p.locator("#dps-toggle").isVisible(),false);
 await p.setViewportSize({width:1280,height:800});
 for(const id of ["hud","hp-fill","dps-toggle","solo-speed","solo-movement","finish-btn"])
    assert.ok(await p.locator("#"+id).isVisible(),id);
 await p.locator("#solo-movement").selectOption("smart");
 assert.equal(await p.evaluate(()=>towerGame().towerRun.mode),"smart");
 await p.locator("#solo-speed").selectOption("3");
 const elapsed=await p.evaluate(()=>{
   const g=towerGame(),t=g.time;
   window.testTowerTick({deltaMS:100});
   g.towerRun.deadline=g.time+.01;
   return g.time-t;
 });
 assert.ok(Math.abs(elapsed-.3)<.04,elapsed);
 await dialog.getByText("第 51 層超時失敗 · 通過 50 層").waitFor({timeout:5000});
 await dialog.getByText("返回主城").click();
 await p.waitForFunction(()=>window.trainingExitState()[0]);
 assert.equal(await p.evaluate(()=>towerWallet()),initial+5);
 assert.equal(await p.locator("#dps,#dps-toggle,.tower-controls").count(),0);
 assert.equal(await p.locator("#hud").isVisible(),false);
 await p.waitForFunction(()=>trainingExitState()[4]);
 const released=await p.evaluate(()=>towerAssets());
 console.log("TOWER_RELEASE",released);
 assert.equal(released[2],0);
 await p.evaluate(()=>window.towerProbe());
 await dialog.getByRole("button",{name:"選擇寶箱"}).click();
 await dialog.getByText("開始挑戰").waitFor({timeout:90000});
 assert.equal(await auto.isChecked(),false);
 assert.deepEqual((await p.evaluate(()=>towerAssets())).slice(0,3),assets.slice(0,3));
 await dialog.getByText("返回主城").click();
 await p.waitForFunction(()=>trainingExitState()[0]&&trainingExitState()[4]);
 assert.deepEqual(await p.evaluate(()=>towerAssets()),released);
 console.log("TOWER_BROWSER_OK",size);
 await p.close()
}
async function fight(tier){
 if(tier==="audio"){
   // Decode through the game loader without playing sound or changing volume.
   const probe={ctx:new OfflineAudioContext(2,1,44100),loading:new Map(),buffers:new Map()};
   const keys=Object.keys(re.manifest.sounds).filter(id=>re.manifest.sounds[id].endsWith(".wav.pack"));
   for(const id of ["poring_attack","poring_die","ef_coin"]){
     const decoded=await H.loadBuffer.call(probe,id);
     if(!decoded?.length)throw Error("Audio decode failed: "+id);
   }
   return keys.length;
 }
 if(tier==="terrain"){
   const results=[];
   for(const code of ["prt_fild01","mu_dun01"]){
     const key="terrain/"+code;
     await re.loadMap(key);
     const map=re.maps.get(key),n=map.width*map.height;
     if(map.cells.length!==8*n||map.heights.length!==4*n||map.altitude.heights.length!==16*n||
        map.walk.mask.length!==4*n)throw Error("Incomplete terrain "+code);
     results.push(!!re.manifest.packedMeshes[code]);
   }
   return results;
 }
 if(tier==="fields"){
  const keys=[...Object.keys(archFields),"ABC_ABYSS_SQUARE","IG_CROSS_RAIN",...windhawkFields,"GC_POISONSMOKE","GN_HELLS_PLANT","SHC_DANCING_KNIFE","GN_CRAZYWEED","SR_RIDEINLIGHTNING","WL_FROSTMISTY"],result=[];
  await survivorPreloadCombatEffects({survivorAttackRanks:Object.fromEntries(keys.map(k=>[upperId(k),survivorUpperData[k].max]))});
  for(const key of keys){
   const row=survivorUpperData[key],effects=[];
   const game={time:0,player:{x:0,y:0},loadout:{},stats:{ext:{}},fxRoom:()=>true,addFx:fx=>effects.push(fx)};
   archFieldEffect(game,{x:10,y:20},row,row.max,survivorUpperArt(row));
   const effect=effects[0];
   if(!effect)throw Error("missing field "+key);
   if(key==="SHC_DANCING_KNIFE"||key==="GN_HELLS_PLANT"){
    if(effect.anchor!==game.player)throw Error("missing player anchor "+key);
   }else if(effect.anchor===game.player)throw Error("field moved "+key);
   let last=0;
   const ms=Math.round(upperVisualSeconds(game,row,row.max)*1000);
   if(key==="ABC_ABYSS_SQUARE"&&ms!==3000)throw Error("square duration");
   for(let t=25;t<ms;t+=25){
    game.time=t/1000;
    if(effect.update(25))throw Error("early expiry "+key+" "+t);
    if(!effect.sprites.some(s=>s?.visible&&s.alpha>0))throw Error("blank field "+key+" "+t);
    last=t;
   }
   game.time=ms/1000;
   result.push([key,ms,last,effect.update(25)]);
   effect.view.destroy({children:true});
  }
  const trap={x:30,y:10,end:300},markers=[];
  const sample={time:0,fxRoom:()=>true,addFx:a=>markers.push(a),survivorHunterTraps:[trap]};
  survivorTrapMarker(sample,trap);
  sample.time=150;
  if(markers.length!==1||markers[0].update(16))throw Error("missing trap marker");
  trap.survivorDisarmed=true;
  if(!markers[0].update(16))throw Error("stale trap marker");
  markers[0].view.destroy({children:true});
  return result;
 }
 let c={...survivorPreviewCharacter("rogue"),level:200,stats:{str:60,agi:100,vit:80,int:120,dex:120,luk:1},equipped:{},inventory:[],upperJob:tier===3||tier===6?"shadow_chaser":"abyss_chaser",priorJobLevel:70,jobLevel:tier===3||tier===6?70:60,advanced:true,rebirths:1,rebirthJob:"rogue",highProgress:{thief:{level:50,skills:{}},rogue:{level:70,skills:{}}}};
 for(const key of ["SC_AUTOSHADOWSPELL",...(tier===4?["ABC_FROM_THE_ABYSS","ABC_ABYSS_SQUARE"]:[])]){
  c=learnJobSkill(survivorHighTree(c),c,key,key==="SC_AUTOSHADOWSPELL"?10:5,true);
  if(!c)throw Error(key);
 }
 if(tier>=7)c={...c,id:"shadow-qa",level:265};
 if(tier===8)for(const [key,r] of [["ABC_ABYSS_FLAME",5],["ABC_ABYSS_SLAYER",10]])c=learnJobSkill(survivorHighTree(c),c,key,r,true);
 for(const [itemId,refine] of (tier===8?[[400980,20],[510192,20]]:tier===7?[[400980,0],[510192,0],[420323,0]]:[[1102,0],[480175,13]])){
  const slot=ua.find(x=>x.gear===Ae[itemId].slot&&!c.equipped[x.id]),uid="wear"+itemId;
  c.inventory.push({uid,itemId,owner:c.id,refine,cards:Array(Ae[itemId].cardSlots).fill(null),quality:0,...(tier>=7&&itemId!==420323?{equipmentGrade:"A"}:{})});c.equipped[slot.id]=uid;
 }
 if(tier===5){c.reproduceSkill=c.shadowSpellSkill="ro_wl_comet";if(survivorReproduceRank(c,c.reproduceSkill)!==5)throw Error("copy")}
 const load=yg(c),boss="phreeoni";
 if(tier===8){load.survivorAttackRanks={};load.survivorSupportRanks={ro_abc_abyss_slayer:10}}
 const sheets=await Ta(Cn(c),c.look,Qs(c));
 await re.loadMap("endless");
 await re.loadSheets([...new Set([boss,...eW(svCoreTrainingScript("poring")),"fx_angelwing","fx_angelfeather"])]);
 await survivorPreloadCombatEffects(load);
 svCoreTraining={speed:1,rewardSettings:{},game:null};
 const g=svCoreTraining.game=new Is(Es,Oc(c),sheets,load,new Proxy({},{get:()=>()=>{}}),svCoreTrainingId);
 try{
  g.look={look:c.look,equip:Qs(c)};g.charExp=new Iw(c);g.spawnHold=true;g.god=true;g.expNext=1e12;
  g.perksLeft=g.perksMax={reroll:0,reroll_card:0,banish:0,banish_up:0,focus:0};
  const e=g.spawnBoss(boss,g.player.x+28,g.player.y);
  const hp=e.hp;if(tier!==6)e.hp=e.maxHp=1e10;g.rebuildGrid();
  const counts={},fx={},trace=[],deal=g.damageEnemy.bind(g),add=g.addFx.bind(g);
  if(tier===8){
    if(!upperActive(g,"ABC_ABYSS_SLAYER")||g.stats.ext.renewalLoadout.capsuleProcs?.slayerBonus!==60)throw Error("missing entry slayer");
    g.time=301;
    if(!upperActive(g,"ABC_ABYSS_SLAYER"))throw Error("expired slayer");
  }
  let rate=0;
  if(tier===7){
   const ctx=g.stats.ext.renewalLoadout;
   if(ctx.capsuleProcs.charm!==2||ctx.skillWeapons.skills.ABC_FROM_THE_ABYSS!==15||ctx.capsuleProcs.slayerBonus)throw Error("grade A +0");
   const basic=g.weapons.find(w=>w.id===g.basicAttack),original=basic.mod.bind(basic);
   basic.mod=x=>({...original(x),area:1,dmg:.5});
   if(survivorAreaScale(g,{mod:shadowBasicMod})!==2*g.stats.areaMult)throw Error("proc radius");
   capsuleOnHit(g,{src:g.basicAttack},10,()=>.0999);
   if(g.stats.ext.upper.abyss!==2)throw Error("free sphere proc");
  }
  let attacks=0;
  g.damageEnemy=(t,n,h)=>{
   if(h.src==="ro_abc_from_the_abyss")rate=h.survivorRunDamageRate;
   const before=t.hp,ok=deal(t,n,h);
   if(t===e){
    if(h.src===g.basicAttack&&!h.part&&t.hp<before)attacks++;
    const key=h.src+"/"+h.element,row=counts[key]??=[0,0,0,0];
    row[0]++;row[1]+=before-t.hp;row[2] ||= n;row[3] ||= before-t.hp;
   }
   return ok;
  };
  g.addFx=a=>{
   const obj=add(a);
   const key=a.capeKey??"other";fx[key]=(fx[key]??0)+1;
   if(trace.length<6)trace.push([key,!!a.view,!!a.view?.parent]);
   return obj
  };
  const weapons=g.weapons.map(w=>w.id);
  const visible={};
  for(const w of g.weapons)if(w.id!==g.basicAttack)w.timer=1e8;
  if(tier===5){
    if(load.survivorShadowSpell||load.survivorAttackRanks.ro_wl_comet!==5)throw Error("Comet must be active only");
    const comet=g.weapons.find(w=>w.id==="ro_wl_comet");
    comet.timer=0;
  }
  const initial=g.addFx;
  g.addFx=a=>{
   const key=a.capeKey;
   if(key&&a.update){
    const update=a.update;
    a.update=function(...args){
     const res=update.apply(this,args),v=a.view;
     if(v?.parent&&v.visible&&v.alpha>0&&v.width>0&&v.height>0)visible[key]=(visible[key]??0)+1;
     return res
    }
   }
   return initial(a)
  };
  for(let i=0;i<(tier===3?8000:2700);i++){
   e.x=g.player.x+28;e.y=g.player.y;e.nextAttack=1e9;
   g.tick(1/30);
   if(i%300===0)await new Promise(r=>requestAnimationFrame(r));
   if(attacks>=300||e.dead||e.hp<=0)break;
  }
  return {tier,rate,remaining:e.hp,visible,choice:load.survivorShadowSpell,cape:load.survivorCapeFx,hp,attacks,time:g.time,state:g.state,matk:g.stats.matk,proc:g.stats.ext.renewalLoadout.capsuleProcs?.shadow,weapons,counts,fx,trace};
 }finally{g.destroy();svCoreTraining=null}
}

try{
 if(["--portrait","--dummy","--christmas"].some(flag=>process.argv.includes(flag))){await capeProbe()}else{
 if(process.argv.includes("--offline")&&!process.argv.includes("--offline-only")){
   const {execFileSync:runTowerTests}=await import("node:child_process");
   runTowerTests(process.execPath,["scripts/test-survivor-infinite-tower.mjs"],{stdio:"inherit"});
   await capeProbe();
   const {execFileSync}=await import("node:child_process");
   execFileSync(process.execPath,[process.argv[1],root,"--upper",...process.argv.filter(a=>a==="--all-ranks")],{stdio:"inherit"});
 }
 const upper=process.argv.includes("--upper");
 const p=await (await browser.newContext({locale:"zh-TW"})).newPage();
 const errors=[];
 p.on("pageerror",e=>{errors.push(e.message);console.error(e.stack)});
 const serve=async route=>{
   const u=new URL(route.request().url()),path=resolve(root,"."+u.pathname);
   if(u.hostname!=="localhost"||!path.startsWith(root+sep)||!existsSync(path))return route.abort();
   if(path.endsWith("soul_linker-JI7_ZzFw.js")&&(process.argv.includes("--shadow")||process.argv.includes("--wardrobe")||process.argv.includes("--skill-ui"))){
     return route.fulfill({contentType:"text/javascript",body:readFileSync(path,"utf8")+"\nwindow.testActor=pV;"});
   }
   // These local fixtures supply their own users and never sign into a real account.
   if(path.endsWith("survivor-cloud.mjs")&&(process.argv.includes("--town-ui")||process.argv.includes("--loot"))){
     return route.fulfill({contentType:"text/javascript",body:"export function registerPostman(){} export function mountCloud(){return {client:{},sync:{},ready:()=>false}}"});
   }
   if(path.endsWith("survivor-room.mjs")&&process.argv.includes("--town-ui")){
     const mock=readFileSync(path,"utf8").replace(/function connectRoom\(/,"function unusedRoom(");
     return route.fulfill({contentType:"text/javascript",body:mock+`
       export function connectRoom(config,token,id,receive,status,inbox){
         const channel=new BroadcastChannel(id);
         const direct=inbox&&new BroadcastChannel("inbox:"+inbox.user);
         if(direct)direct.onmessage=e=>inbox.receive(e.data);
         channel.onmessage=e=>receive(e.data);
         queueMicrotask(()=>status(true));
         return {send:m=>channel.postMessage(m),close(){channel.close();direct?.close()}};
       }`});
   }
   if(!path.endsWith("main-B5fPZH1M.js"))return route.fulfill({path});
   const src=readFileSync(path,"utf8"),start=src.lastIndexOf("LV().catch("),end=src.indexOf(";export{",start);
   assert.ok(start>0&&end>start);
   const adapters=readFileSync(new URL("native-simulation-api.js",import.meta.url),"utf8").replaceAll("coffeeUseJob","svCoreUseJob");
   const client=(src.slice(0,start)+"Promise.resolve()"+src.slice(end))
     .replace('!renewalWeaponHitResult(accuracy,defender,{roll:ge()}))return;',process.argv.includes("--dodge")?'!renewalWeaponHitResult(accuracy,defender,{roll:0}))return;':'!renewalWeaponHitResult(accuracy,defender,{roll:ge()}))return;')
     // Only the upper-skill harness forces successful rolls for probabilistic effects.
     .replace("upperTarot(g,e,r);",upper?"upperTarot(g,e,r,()=>.15);":"upperTarot(g,e,r);")
     .replace("duration=upperPerformance(g,e,key,r,duration);",upper?"duration=upperPerformance(g,e,key,r,duration,()=>0);":"duration=upperPerformance(g,e,key,r,duration);")
     .replace("upperCoinCast(g,w,live,r);",upper?"upperCoinCast(g,w,live,r,()=>0);":"upperCoinCast(g,w,live,r);")
     .replace(/const places=makibishi[^;]+;/,line=>upper?line.replaceAll("Math.floor(ge()*3)-1","0"):line)
     .replace('new UE(this.map,document.getElementById("stage"))','new NativeWorld(this.map)')
     .replace('new _T(this.map),this.mapEffects=new yN(this.map)','new NativeWorld(this.map),this.mapEffects=new NativeWorld(this.map)')
     .replace('this.player=new fc(t,s)','this.player=new NativeAvatar(t,s)');
   await route.fulfill({contentType:"text/javascript",body:client+"\n"+readFileSync(new URL("./test-fixtures/actors.js",import.meta.url),"utf8")+adapters+"\n;await ("+setup.toString()+")();"+(upper?readFileSync(new URL("upper-battle-probe.js",import.meta.url),"utf8"):"")});
 };
 await p.route("**/*",serve);
 async function setup(){
   xq(); // Run the same static text localization hook as LV before setting the language.
   Eo({lang:"zh-TW"});
   // Prepare the fake map before mounting. A cloud restore may reload the
   // document immediately and abort outstanding fixture fetches.
   const json=async path=>(await fetch("assets/"+path)).json();
   re.manifest=await json("manifest.json");re.icons=new Map(Object.entries(re.manifest.icons).map(([key,file])=>[key,"assets/"+file]));survivorRegisterSourceSkills();
   const m=await json(re.manifest.maps.endless);
   const mask=new Uint8Array(await (await re.readMapFile("assets/maps/endless/"+m.collision.file)).arrayBuffer());
   re.maps.set(pt.prontera.map,{...m,walk:{...m.collision,mask},warps:[],fires:[],lights:[],name:"endless",ambient:null});
   const dirs=Array.from({length:8},()=>Array(128).fill(Mn.EMPTY));
   const sheet={loaded:true,textures:[Mn.EMPTY],frames:[],action:()=>({delay:100,dirs,sounds:{}})};
   re.sheet=re.sheetInfo=()=>sheet;re.loadSheets=async()=>{};Is.prototype.setStageMood=()=>{};
   survivorMount();
   const id="test-high",read=()=>st(id);
   window.qa={
     berserkNotice(active){survivorBerserkNotice({stats:{ext:{renewalBerserk:active}}},document.body)},
     windProbe(){
       const game={basicAttack:"basic",weaponBasic:"basic",stats:{ext:{}},state:"playing",survivorSettingsId:id,survivorMildWindRank:7,survivorMildWind:"holy"};
       survivorBindAttackElementSelectors(game,"solo-attack-element-",()=>true);
       const picker=va("solo-attack-element-wind");
       if(picker.hidden||picker.options.length!==7)throw Error("wind menu");
       for(const element of ["earth","wind","water","fire","dark","holy","ghost"]){
         picker.value=element;picker.dispatchEvent(new Event("change"));
         if(survivorBasicElementOverride(game,{src:"basic"}).element!==element||
            survivorEndowedWeaponElement(game,"neutral")!==element)throw Error("wind switch "+element);
       }
       const restore=(who,rank)=>{
         const next={survivorMildWindRank:rank,survivorMildWind:rank?survivorMildWindElement(rank):null};
         survivorRestoreAttackElements(next,survivorExpeditionSettings(who));
         return next.survivorMildWind;
       };
       return [game.survivorMildWind,restore(id,7),restore(id,3),restore(id,0),restore("test-other",7)];
     },
     arrowProbe(weaponType){
       const game={survivorSettingsId:id,stats:{ext:{renewalLoadout:{weaponType}}}};
       survivorBindAttackElementSelectors(game,"solo-attack-element-",()=>true);
       const arrow=va("solo-attack-element-arrow");
       arrow.value="holy";arrow.onchange();
       const next={stats:game.stats};
       survivorRestoreAttackElements(next,survivorExpeditionSettings(id));
       return [arrow.hidden,arrow.options.length,game.survivorArrowElement,next.survivorArrowElement];
     },
     converterProbe(){
       const picker=va("solo-attack-element-converter");
       const inspect=(job,itemId,slot="weapon")=>{
         const c={...survivorPreviewCharacter(job),inventory:[],equipped:{}};
         if(itemId){
           c.inventory.push({uid:"test",itemId,refine:0,cards:[],quality:0});
           c.equipped[slot]="test";
         }
         const game={loadout:yg(c)};
         survivorBindAttackElementSelectors(game);
         return [picker.hidden,picker.options.length];
       };
       return [inspect("swordsman"),inspect("assassin",1201,"shield"),inspect("swordsman",1101),inspect("hunter",1701),inspect("wizard",1601)];
     },
     shadowLoot(){
       const stage=We.find(s=>survivorReadyMaps(s.id).some(m=>m.id==="shadow_only")).id;
       const game={runLoot:[],runEggs:[],runCards:[],zeny:0,killsBy:new Map(),mvpsKilled:[],raidDrops:[24661,1001253],survivorLoot:{}};
       const previous=retryLootSnapshot(null,game,null,shadowBook);
       game.survivorLoot.previous=previous;
       W=game;
       va("solo-loot").showPopover();
       const wallet={raidMaterials:{24661:10,1001253:1},zeny:0,mvpCapsules:0};
       const total={items:{},tokens:0,sold:0,gear:0,cards:0,zeny:0,capsules:0};
       for(let i=0;i<2;i++){
         const result={stage,loot:[],cards:[],zeny:0,raidDrops:game.raidDrops};
         const rewards=survivorSettleMvpCards({id},result,wallet);
         survivorRunSales.set(result.loot,{kept:[],count:1});
         survivorCreditOffline({wallet,total},result,rewards);
       }
       const list=survivorRetainedLoot(total);
       document.body.append(list);
       return [wallet.raidMaterials[24661],wallet.raidMaterials[1001253],total.sold,list.innerText];
     },
     addShadow(){W.raidDrops.push(24661)},
     async offline(n,speed,limit,startOnly=false){
       const c={...survivorPreviewCharacter("swordsman"),id,name:"離線測試",level:10,jobLevel:5,starterGiven:true,record:{runs:0,wins:0,totalKills:0}};
       const r={...c,job:"rogue",level:265};
       const picker=survivorPotionSelector(r);
       picker.value="657";picker.onchange();
       if(survivorPotionSelector(r).value!=="657"||survivorSpeedPotion(r)?.rate!==20||survivorSpeedPotion(c))throw Error("potion preferences");
       if(survivorPotionSelector({...r,level:84}).value!=="0")throw Error("potion bypass");
       const food=survivorMealSelector(c).querySelector("select");
       food.value="35";food.onchange();
       if(survivorMealSelector(c).querySelector("select").value!=="35")throw Error("meal preferences");
       Yo({inventory:[],cards:{},materials:{},zeny:8000000});
       const enter=save=>{
         const load=yg(c);
         return survivorStartWithMeal(c,load,save,()=>load);
       };
       const paid=enter();
       if(paid.survivorMeal!==35||Pt().zeny!==0||enter(paid).survivorMeal!==35||!enter().mealSkipped)throw Error("meal entry, restore or retry");
       food.value="0";food.onchange();
       const cash=limit===4?1000000000:limit===5?100000000:0;
       sd([c]);Yo({inventory:[],cards:{},materials:{},zeny:limit===5?0:cash,zenyTokens:limit===5?1:0});
       if(limit===4){
         survivorUi.update({speed,autoSellQuality:-1});
         const select=va("solo-battle-sell");
         select.value="4";select.dispatchEvent(new Event("change"));
         const form=document.querySelector("#sale-rule-dialog form");
         form.elements.need.value=2;
         for(const k of ["str","agi","luk"])form.elements[k].value=5;
         form.onchange();form.requestSubmit();
         if(survivorUi.preferences.autoSellQuality!==4)throw Error("rule did not persist");
         if(document.getElementById("solo-sell-glacier"))throw Error("duplicate loot filter");
         const singer={...c,job:"dancer",upperJob:"trouvere",level:200};
         const potion=survivorPotionSelector(singer);
         potion.value="656";potion.onchange();
         if(potion.selectedOptions[0].disabled||survivorSpeedPotion(singer)?.rate!==15)throw Error("trouvere potion");
       }else if(limit===5){
         survivorUi.update({speed,autoSellQuality:-1});
         const settings=va("solo-auto-sell");
         settings.value="5";settings.dispatchEvent(new Event("change"));
         document.querySelector("[data-sale-rule]").click();
         if(document.querySelector("#sale-rule-dialog [name=sellAll]"))throw Error("duplicate sell all button");
         document.querySelector("#sale-rule-dialog [name=back]").click();
         if(survivorUi.preferences.autoSellQuality!==5)throw Error("cancel changed sell all");
         if(va("solo-auto-sell").value!=="5"||va("solo-battle-sell").value!=="5")throw Error("sell all controls");
         const picker=va("solo-battle-sell");
         for(const value of ["-1","5"]){picker.value=value;picker.dispatchEvent(new Event("change"))}
         if(survivorUi.preferences.autoSellQuality!==5)throw Error("battle sell all");
       }else survivorUi.update({speed,autoSellQuality:limit});
       const finalId="golden_thief_bug";
       const row=We.flatMap(stage=>survivorReadyMaps(stage.id).map(map=>({stage,map}))).find(r=>r.map.mvps.includes(finalId));
       const {stage,map}=row;
       const ids=map.monsters.map(m=>m.id);
       const game={time:600,level:31,classDef:{id:"swordsman"},stageId:stage.id,
         script:{survivorExpedition:{sourceId:map.id,finalId}},stats:{ext:{runDrop:0},zenyMult:1},
         charExp:{base:15000,job:7500},survivorConverterElement:"fire",killsBy:new Map(),kills:n+1,bossKills:1,mvpsKilled:[finalId]};
       for(let i=0;i<=n;i++){
         const key=i===n?finalId:ids[i%ids.length];
         if(i===Math.floor(n/2))game.stats.ext.runDrop=2;
         game.killsBy.set(key,(game.killsBy.get(key)??0)+1);
         survivorRecordDrop(game,key);
       }
       if(limit===5)game.loadout={survivorMealChoice:35};
       survivorOfferOffline(game,id,false);
       if(!va("solo-offline-start").hidden)throw Error("loss eligible");
       survivorOfferOffline(game,id,true);
       va("solo-offline-start").click();
       await new Promise(resolve=>setTimeout(resolve,100));
       const session=Pt().offline;
       if(!session||!document.querySelector("#solo-offline")?.innerText.includes("肯貝特 火"))throw Error("start");
       if(survivorOfflineCount(session,session.start+600000/speed-1).count!==0)throw Error("partial");
       if(startOnly)return {token:session.token,start:session.start};
       const start=performance.now();
       const result=await survivorClaimOffline(session.token,()=>{},session.start+90000000);
       if(limit===5&&(!(result.mealRuns>=12&&result.mealRuns<result.count)||result.mealCost!==8000000*result.mealRuns))throw Error("offline meal funds");
       result.wallMs=performance.now()-start;
       result.size=ds.getItem(xa(Ir)).length;
       result.map=map.id;
       if(Pt().mvpCapsules!==result.count||read().record.runs!==result.count||Pt().zeny+(Pt().zenyTokens??0)*1e8!==cash+result.zeny-result.mealCost||read().level<=10)throw Error("reward mismatch "+JSON.stringify(result));
       let blocked=false;
       try{await survivorClaimOffline(session.token,()=>{})}catch{blocked=true}
       if(!blocked||survivorResumeOffline())throw Error("duplicate");
       if(limit===4){
         const wallet=Pt();
         if(!result.sold||!result.gear||wallet.inventory.some(item=>!survivorKeepGear(item)))throw Error("affix mismatch");
         KU(null,id,true);
         if(document.querySelector("#shop-items [data-uid]"))throw Error("shop retained gear");
         if(!result.tokens||result.tokens!==wallet.zenyTokens||wallet.zeny>1e9)throw Error("token mismatch");
         va("shop-token").click();
         if(Pt().zeny!==wallet.zeny+1e8||(Pt().zenyTokens??0)!==wallet.zenyTokens-1)throw Error("redeem mismatch");
         const saved=Pt();
         const ring={...Lh(980106,1),cards:[4001]},locked={...Lh(980107,1),safe:true},armor=Lh(980100,1);
         const robe={...Lh(15048,1),quality:0,affixes:[{stat:"int",value:1}]};
         Yo({...saved,inventory:[...saved.inventory,ring,locked,armor,robe]});
         KU(null,id,true);
         const special=()=>[...document.querySelectorAll("#shop-quality [data-q]")].find(btn=>btn.textContent.includes("特殊"));
         const pickedCount=()=>document.querySelectorAll("#shop-items .picked").length;
         if(!special()||document.querySelectorAll("#shop-items [data-uid]").length!==4||Kd(robe)!==1)throw Error("mixed sale list");
         const white=()=>document.querySelector('#shop-quality [data-q="0"]');
         white().click();
         if(pickedCount()!==1||document.querySelector("#shop-items .picked").dataset.uid!==String(robe.uid))throw Error("robe selection");
         white().click();
         special().click();
         if(pickedCount()!==2)throw Error("special selection");
         special().click();
         if(pickedCount())throw Error("special deselection");
         special().click();
         white().click();
         va("shop-sell-btn").click();
         if(!va("npc-name").textContent.includes("確認販售"))throw Error("sale confirmation");
         const before=Pt(),price=survivorTradeQuote(id);
         const expected=price(Kd(ring),"sell")+price(Kd(armor),"sell")+price(Kd(robe),"sell");
         document.querySelector("#npc-options .primary").click();
         const after=Pt();
         if(after.inventory.length!==saved.inventory.length+1||!after.inventory.some(i=>i.uid===locked.uid))throw Error("protected special sale");
         if(zenyAvailable(after)-zenyAvailable(before)!==expected||expected<=0)throw Error("special sale proceeds "+[zenyAvailable(after)-zenyAvailable(before),expected]);
         if(after.cards[4001]!==((saved.cards[4001]??0)+1))throw Error("special card return");
         saved.offline.start=Date.now()-800000;
         saved.offline.token=hC();
         Yo(saved);
       }
       if(limit===5&&(!result.sold||result.gear||!result.cards||Pt().inventory.length||!document.querySelector("#solo-offline").innerText.includes("裝備全賣")))throw Error("sell all retained loot");
       if(limit===5){
         const {id:boss,card}=survivorMvpCard(finalId);
         const wallet=Pt(),prior=wallet.cards[card]??0;
         wallet.mvpPity={[boss]:498,1115:47};
         // Suppress random drops only for this boundary test. The template still
         // records the MVP kill and uses the production offline settlement.
         const template={...session.template,rolls:[]};
         wallet.offline={template,start:Date.now()-400000,token:hC()};
         Yo(wallet);
         const claim=await survivorClaimOffline(wallet.offline.token,()=>{});
         const after=Pt();
         if(claim.count!==2||claim.cards!==1||after.cards[card]!==prior+1||after.mvpPity[boss]!==0||after.mvpPity[1115]!==47)throw Error("offline guarantee");
         Rw(read(),survivorOfflineRun(template));
         if(Pt().mvpPity[boss]!==1)throw Error("online counter did not resume");
         const natural=survivorOfflineRun(template);
         natural.cards.push(card);
         Rw(read(),natural);
         if(Pt().mvpPity[boss]!==0||Pt().cards[card]!==prior+2)throw Error("natural drop reset");
         result.pityVerified=true;
         // Use each map's actual boss id and a one-run receipt. Empty rolls
         // deliberately isolate guaranteed cards from natural drops.
         const visited=new Set();
         let guarantees=0;
         for(const area of We)for(const location of survivorReadyMaps(area.id)){
           for(const key of location.mvps){
             if(visited.has(key))continue;
             visited.add(key);
             const info=survivorMvpCard(key),w=Pt(),token=hC(),start=Date.now();
             const capsules=w.mvpCapsules,prior=info?(w.cards[info.card]??0):0;
             if(info)w.mvpPity[info.id]=499;
             w.offline={start,token,template:{...template,stage:area.id,map:location.name,
               source:{sourceId:location.id,finalId:key},kills:1,mvps:[key],killsBy:{[key]:1}}};
             Yo(w);
             const receipt=await survivorClaimOffline(token,()=>{},start+200000);
             const saved=Pt();
             if(receipt.count!==1||receipt.capsules!==1||saved.mvpCapsules!==capsules+1)
               throw Error("offline capsule "+key);
             if(info){
               if(receipt.cards!==1||saved.cards[info.card]!==prior+1||saved.mvpPity[info.id]!==0)
                 throw Error("offline pity "+key);
               guarantees++;
             }else if(receipt.cards)throw Error("unlisted card "+key);
           }
         }
         for(const route of survivorRaids){
           const w=Pt(),token=hC(),start=Date.now(),prior=w.raidMaterials?.[route.material]??0;
           const area=We.find(a=>survivorReadyMaps(a.id).some(m=>m.id===route.sourceId));
           const killsBy=Object.fromEntries(route.bosses.map(k=>[k,1]));
           const before=w.mvpCapsules;
           for(const id of route.bosses){
             w.mvpPity[survivorMonsterMapping[id]]=499;
           }
           w.offline={start,token,template:{...template,time:720,speed:3,stage:area.id,map:route.name,
             source:{sourceId:route.sourceId,finalId:route.bosses.at(-1),raid:true},kills:route.bosses.length,mvps:route.bosses,killsBy}};
           Yo(w);
           const receipt=await survivorClaimOffline(token,()=>{},start+719999);
           const saved=Pt();
           if(receipt.count!==2||saved.mvpCapsules!==before+2*(route.material===980099?route.bosses.length:Math.floor(route.bosses.length/3))||
             receipt.raidMaterials[route.material]!==2||saved.raidMaterials[route.material]!==prior+2||
             receipt.cards!==0||route.bosses.some(id=>saved.mvpPity[survivorMonsterMapping[id]]!==499))throw Error("raid receipt "+route.name);
         }
         result.raidsVerified=true;
         result.bossCount=visited.size;
         result.guarantees=guarantees;
       }
       if(result.remaining){
         const wallet=Pt();
         // Attempt another claim while full. No reward or time may be lost.
         await survivorStartOffline(session.template);
         const deferred=await survivorClaimOffline(Pt().offline.token,()=>{});
         if(!deferred.deferred||Pt().offline.start||Pt().offline.remaining!==result.remaining||Pt().mvpCapsules!==result.count)throw Error("full storage retry");
         const cleaned=Pt();cleaned.inventory=[];Yo(cleaned);
         survivorUi.update({autoSellQuality:3});
         await survivorStartOffline(session.template);
         const second=await survivorClaimOffline(Pt().offline.token,()=>{});
         if(second.count!==result.remaining||Pt().mvpCapsules!==432||read().record.runs!==432)throw Error("partial claim");
         result.secondMs=second.rollMs+second.saveMs;
       }
       const items=Object.values(result.items);
       if(items.reduce((sum,row)=>sum+row.count,0)!==result.cards+result.gear)throw Error("sold item leaked");
       delete result.items;
       return result;
     },
     async offlineReplay(){
       const session=Pt().offline;
       const readSave=()=>[ds.getItem(xa(Ir)),ds.getItem(xa(Cw))];
       const before=readSave(),token=session.token;
       const a=survivorOfflineDraft(token),b=survivorOfflineDraft(token);
       const snapshot=d=>JSON.stringify([d.total,d.wallet.inventory.map(({uid,...x})=>x),d.wallet.cards,d.wallet.raidMaterials,d.wallet.mvpPity,d.wallet.zeny]);
       await survivorAdvanceOffline(a,1,()=>{});
       const first=snapshot(a);
       await survivorAdvanceOffline(a,1,()=>{});
       if(first!==snapshot(a))throw Error("preview rerolled");
       await survivorAdvanceOffline(a,3,()=>{});
       await survivorAdvanceOffline(b,3,()=>{});
       if(snapshot(a)!==snapshot(b))throw Error("reopen changed loot");
       if(JSON.stringify(before)!==JSON.stringify(readSave()))throw Error("preview wrote save");
       if(survivorOfflineRandom(session,0)()===survivorOfflineRandom(session,1)())throw Error("reused roll stream");
       return a.total.count;
     },
     resumeOffline(){return survivorResumeOffline()},
     synced(){return survivorCloud.ready()&&survivorCloud.sync.local().identity===survivorCloud.sync.remote?.identity},
     offlineInfo(){return {start:Pt().offline?.start,token:Pt().offline?.token,runs:Tn()[0]?.record?.runs,capsules:Pt().mvpCapsules}},
     async claimDay(){
       const session=Pt().offline;
       return (await survivorClaimOffline(session.token,()=>{},session.start+86400000)).count;
     },
     raidBalance(){return [Pt().cards[4451]??0,Pt().cards[4648]??0]},
     raidGuide(hard=false){
       const wallet=Pt();
       wallet.cards[4451]=5;wallet.cards[4648]=0;
       Yo(wallet);
       const c=survivorPreviewCharacter("swordsman");
       c.id=id;c.level=99;
       let guide;
       (hard?survivorRegisterHardGuide:survivorRegisterRaidGuide)({addNpc(...args){guide=args}},()=>c,(character,stage)=>{
         document.querySelector("#npc-text").innerHTML='<div class="diff"></div>';
         survivorAddExpeditionOptions(stage,character.id);
       });
       if(!re.manifest.sprites[guide[1]])throw Error("Missing raid guide");
       guide.at(-1)();
       return guide[2];
     },
     captain(){
       const c=survivorPreviewCharacter("swordsman");
       c.id=id;c.level=99;
       EG(c,stage=>{
         document.querySelector("#npc-text").innerHTML='<div class="diff"></div>';
         survivorAddExpeditionOptions(stage,id);
       });
     },
     mapDrops(){
       const ids=Object.keys(survivorMonsterMapping).filter(id=>Xe[id]);
       const root=document.createElement("div");
       root.id="qa-map-drops";root.style.cssText="position:fixed;right:0;bottom:0;z-index:100000;display:flex;background:#fff";
       const pool=document.createElement("div");pool.innerHTML=survivorDropIcons(ids);
       const all=[...pool.querySelectorAll("button[data-map-drop]")];
       for(const b of all){
         const tag=b.dataset.mapDrop,info=survivorDropInfo(+tag.slice(1),tag[0]==="c");
         if(!info.name||!info.lines.length||info.lines.some(t=>t.includes("其他效果依")))throw Error("no effect text "+tag);
       }
       for(const [id,name] of [[300455,"可波"],[300456,"冰風鷹蛋"],[300457,"暗灰冰風鷹"],[300458,"冰風鷹"],[300461,"可疑的白鷹士兵"],[300470,"熊蟲"],[300360,"閃亮海帶"]]){
         const info=survivorDropInfo(id,true);
         if(!pool.querySelector('[data-map-drop="c'+id+'"]')||!info.name.includes(name)||!info.lines.length)throw Error("missing canyon drop "+id+" "+info.name);
       }
       root.append(pool.querySelector(".stg-loot:not(.card)"),pool.querySelector('[data-map-drop="c300455"]'));
       document.body.append(root);
       return all.length;
     },
     allTips(){
       const c=survivorPreviewCharacter("rogue"),load=yg(c);
       const game=new Is({stage:new be,canvas:document.createElement("canvas"),ticker:{add(){},remove(){}},screen:{width:1280,height:720}},Oc(c),{},load,new Proxy({},{get:()=>()=>{}}),"prontera");
       const tip=Te("skill-tip"),bar=Te("skillbar"),buffs=Te("buffs");
       let ranks=0;
       t4(game);
       const hover=(node,name)=>{
         tip.innerHTML="";
         node.dispatchEvent(new MouseEvent("mouseover",{bubbles:true}));
         if(!tip.textContent.includes(name)||tip.classList.contains("hidden")||/undefined|NaN|\[object Object\]/.test(tip.textContent))
           throw Error(name+" invalid hover "+tip.textContent);
       };
       for(const [id,s] of Object.entries(survivorRenewal)){
         const w=we[id].create?.();
         game.weapons=w?[w]:[];
         if(w)w.rank=59;
         bar.innerHTML=_x(game,id);
         buffs.innerHTML='<div data-buff="'+id+'"></div>';
         game.buffs.clear();game.addBuff("ro_"+id,1,300,id);
         for(let rank=1;rank<=s.rank;rank++){
           game.loadout={...load,survivorAttackRanks:{[id]:rank},survivorSupportRanks:{[id]:rank},survivorPassiveRanks:{[id]:rank}};
           hover(bar.firstChild,s.name);
           if(!tip.querySelector(".st-desc")?.textContent.trim()||!tip.textContent.includes("技能 Lv."+rank+" ·"))throw Error(id+" rank "+rank);
           hover(buffs.firstChild,s.name);
           if(!tip.querySelector("li")?.textContent.trim())throw Error(id+" empty effect");
           ranks++;
         }
       }
       game.destroy();
       return [Object.keys(survivorRenewal).length,ranks];
     },
     hud(){
       const c=survivorPreviewCharacter("rogue"),load=yg(c);
       load.survivorAttackRanks={ro_sc_fatalmenace:10};
       load.survivorSupportRanks={ro_st_rejectsword:5};
       const game=new Is({stage:new be,canvas:document.createElement("canvas"),ticker:{add(){},remove(){}},screen:{width:1280,height:720}},Oc(c),{},load,new Proxy({},{get:()=>()=>{}}),"prontera");
       game.stats.ext.renewalLoadout.weaponType="Dagger";
       const w=game.weapons.find(w=>w.id==="ro_sc_fatalmenace");if(w?.rank!==1||!game.slots.includes(w.id))throw Error("Missing entry skill");w.rank=59;
       game.weapons=[w];
       game.highReject=2;
       game.addBuff("ro_ro_st_rejectsword",1,300,"ro_st_rejectsword");
       Te("hud").classList.remove("hidden");
       Te("skillbar").innerHTML=_x(game,w.id);
       Te("buffs").innerHTML='<div data-buff="ro_st_rejectsword">反擊本能</div>';
       t4(game);
     },
     castChest(id){
       const c=survivorPreviewCharacter("mage"),load=yg(c);
       load.survivorAttackRanks={firebolt:5};
       const game=new Is({stage:new be,canvas:document.createElement("canvas"),ticker:{add(){},remove(){}},screen:{width:1280,height:720}},Oc(c),{},load,new Proxy({},{get:()=>()=>{}}),"prontera");
       game.banishedItems=new Set(Object.keys(Rs).filter(key=>key!==id));
       const cards=game.rollChest();
       if(cards.length!==1||cards[0].item!==id)throw Error("Missing "+id);
       game.openingCost=0;
       _b(game,cards,0,card=>{
         game.chooseChest(card);
         window.chestPicked=game.runItems.slots.get(card.slot)?.item;
         game.destroy();
       },false,()=>{});
     },
     boundary(id,mid,key,dx,dy){
       const c=survivorPreviewCharacter("swordsman");
       const app={renderer:new Proxy({},{get:()=>()=>{}}),stage:new be,canvas:document.createElement("canvas"),ticker:{add(){},remove(){}},screen:{width:1280,height:720}};
       const game=new Is(app,Oc(c),{},yg(c),new Proxy({},{get:()=>()=>{}}),"prontera");
       const choose=RenewalMvpScheduler.prototype.choose;
       try{
         const {x,y}=game.player;
         const boss=game.spawnEnemy(id,game.mobHp,false,{x:x-64,y});
         boss.x=x-64;boss.y=y;
         game.time=10;game.hp=game.stats.maxHp=1e8;game.god=false;
         game.walk.lineClear=()=>true;
         const row=survivorMvpRows[mid].find(r=>r.key===key&&!r.policy.startsWith("disabled"));
         RenewalMvpScheduler.prototype.choose=()=>row;
         const hurt=game.hurtPlayer.bind(game);
         let hits=0;
         game.hurtPlayer=(n,mob,...args)=>{if(mob===boss)hits++;return hurt(n,mob,...args)};
         game.survivorApplyStatus=()=>{throw Error("Unexpected status "+key)};
         game.bossBrains.get(boss).update(game);
         game.player.x=x+dx;game.player.y=y+dy;
         game.updateFxList(2999);
         if(hits)throw Error("Early impact "+key);
         game.updateFxList(1);
         return {hits,loss:1e8-game.hp,moved:Math.hypot(game.player.x-x-dx,game.player.y-y-dy)};
       }finally{RenewalMvpScheduler.prototype.choose=choose;game.destroy()}
     },
     dodge(mode){
       const c=survivorPreviewCharacter("swordsman");
       const app={renderer:new Proxy({},{get:()=>()=>{}}),stage:new be,canvas:document.createElement("canvas"),ticker:{add(){},remove(){}},screen:{width:1280,height:720}};
       const rows=survivorMvpRows[1112];
       const water=rows.find(r=>r.key==="WZ_WATERBALL"&&r.state==="chase");
       survivorMvpRows[1112]=[{...water,rate:10000}];
       survivorUi.update({mode});
       const game=new Is(app,Oc(c),{},yg(c),new Proxy({},{get:()=>()=>{}}),"prontera");
       try{
         game.spawnHold=game.god=true;game.expNext=1e12;
         game.weapons=[];
         const {x,y}=game.player;
         const enemy=game.spawnEnemy("drake",game.mobHp,false,{x:x+280,y});
         const hits=[];
         game.hurtPlayer=(_n,_mob,_self,element,normal)=>{if(!normal&&element==="water")hits.push(game.time)};
         game.bossBrains.get(enemy).update(game);
         const count=game.survivorBossWarnings?.size;
         for(let i=0;i<105;i++)game.tick(1/30);
         return {count,hits,moved:Math.hypot(x-game.player.x,y-game.player.y)};
       }finally{survivorMvpRows[1112]=rows;game.destroy()}
     },
     pace(enabled){
       const c={...survivorPreviewCharacter("hunter"),level:200,jobLevel:1,advanced:true,rebirths:1,rebirthJob:"hunter",upperJob:"windhawk"};
       c.stats.agi=125;
       const app={renderer:new Proxy({},{get:()=>()=>{}}),stage:new be,canvas:document.createElement("canvas"),ticker:{add(){},remove(){}},screen:{width:1280,height:720}};
       const load=yg(c);
       // Compare basic attacks alone with the same setup plus two persistent buffs.
       // Quest attacks otherwise enter at rank one and use the attack channel.
       load.survivorAttackRanks={};
       load.survivorSupportRanks=enabled?{ro_sn_sight:10,ro_sn_windwalk:10}:{};
       const game=new Is(app,Oc(c),{},load,new Proxy({},{get:()=>()=>{}}),"prontera");
       game.spawnHold=game.god=true;game.expNext=1e12;
       game.walk.walkable=game.walk.lineClear=()=>true;
       const enemy=game.spawnEnemy("lunatic",game.mobHp,false,{x:game.player.x+25,y:game.player.y});
       enemy.hp=enemy.maxHp=1e9;
       const times=[],buffs=[],commit=game.survivorCommitAttack;
       game.survivorCommitAttack=w=>{
         commit(w);
         if(w.id===game.basicAttack)times.push(game.time);
         else buffs.push(w.id);
       };
       game.weapons.forEach(w=>w.timer=0);
       for(let frame=0;frame<900;frame++){
         enemy.x=game.player.x+25;enemy.y=game.player.y;
         game.tick(1/30);
       }
       const interval=survivorSharedAttackInterval(game);
       const result={interval,first:times[0],count:times.length,buffs,active:[...game.survivorPermanentSkills].filter(id=>game.survivorRenewalBuffs.get(id)?.until===Infinity),maxGap:Math.max(...times.slice(1).map((t,i)=>t-times[i]))};
       game.destroy();
       return result;
     },
     upgrades(){
       const job="thief",id="atk_dagger",rules={};
       let count=0,options=0;
       const entries=Object.keys(we).filter(key=>key.startsWith("atk_")||survivorAttackCard(key));
       for(const key of entries){
         const w=we[key].create();
         const aspects=w.upgradeAspects();
         const editor=survivorAspectEditor(job,key,key,()=>{});
         const fields=editor.querySelectorAll('input[type="number"]');
         if(fields.length!==aspects.length||editor.querySelectorAll("select").length!==aspects.length)
           throw Error("Missing upgrade settings: "+key);
         count++;options+=fields.length;
         rules[key]={aspectCaps:Object.fromEntries(aspects.map(a=>[a,0]))};
       }
       survivorUi.update({skillRules:{[job]:rules}});
       const game={stageId:"prontera",classDef:{id:job},basicAttack:id,weaponBasic:id,
         buffValue:()=>0,skillMod:()=>({cd:0,area:0,areaRun:0}),sharedUpgrades:w=>({up:w.up,rank:w.rank}),stats:{ext:{}},weapons:[]};
       for(const key of entries){
         const w=we[key].create();game.weapons=[w];
         survivorWrapPaceCards(w);
         if(w.rollPart(0,undefined,false,Infinity,false,new Set(),game))throw Error("All banned: "+key);
       }
       const w=we[id].create();survivorWrapPaceCards(w);game.weapons=[w];
       const save=patch=>survivorUi.update({skillRules:{[job]:{[id]:{...soloRules(survivorUi.preferences,job)[id],...patch}}}});
       const editor=survivorAspectEditor(job,id,"短劍",save);
       const field=editor.querySelector('input[aria-label*="濺射"]');
       field.value="2";field.onchange();
       const roll=first=>w.rollPart(0,first,false,Infinity,false,new Set(),game);
       if(roll()?.aspect!=="area")throw Error("Dagger pool");
       w.applyUpgrade(roll());
       const last=roll();
       if(!last||roll(last)||survivorWithinAspectCaps(game,{id,upgrade:{parts:[last,last]}}))throw Error("Duplicate area");
       w.applyUpgrade(last);
       const copy=we[id].create();copy.loadState(w.saveState());game.weapons=[copy];survivorWrapPaceCards(copy);
       if(roll()||copy.rollPart(0,undefined,false,Infinity,false,new Set(),game)||
          survivorWithinAspectCaps(game,{id,upgrade:last}))throw Error("Cap lost on restore");
       survivorUi.update({skillRules:{}});
       const dagger=we[id].create(),skill=we.magnum.create();
       game.weapons=[dagger,skill];game.skillDef=key=>we[key];
       game.stats.haste=.5;
       const preview=(weapon,amount)=>c4(game,{id:weapon.id,upgrade:{aspect:"cd",amount}});
       const basic=preview(dagger,.1),delay=preview(skill,.1);
       if(basic!=="+10% → +12% 攻擊速度加成"||!delay.includes("共通延遲減免"))throw Error(basic+" / "+delay);
       game.stats.haste=2.45;
       if(preview(dagger,.1)!=="+49% → +50% 攻擊速度加成")throw Error("Incorrect cap");
       dagger.applyUpgrade({aspect:"cd",amount:.1,rarity:0});
       if(!dagger.upgradeSummary({}).some(x=>x.text==="+2% 攻擊速度加成"))throw Error("Missing summary");
       const summary=()=>survivorUpgradeSummary(game,dagger,{}).map(x=>x.text);
       if(!summary().includes("+50% 攻擊速度加成"))throw Error(summary());
       game.stats.areaRun=2.95;game.stats.reachMult=2.45;
       for(const [aspect,text] of [["area","+300% 範圍"],["reach","+150% 攻擊距離"]]){
         dagger.applyUpgrade({aspect,amount:.1,rarity:0});
         if(!summary().includes(text)||!survivorCappedAspect(game,dagger,aspect)||survivorCappedAspect(game,skill,aspect))throw Error(summary());
       }
       for(const key of ["p_cd","b_cd"]){
         const item=Rs[key];
         if(!d(item.name).startsWith("攻速")||item.text(.1)!=="+2% 攻擊速度加成")throw Error(d(item.name)+item.text(.1));
       }
       return {count,options,basic,delay};
     },

     start(job){
       const c={...survivorPreviewCharacter(job),id,level:99,jobLevel:50,starterGiven:true,record:{runs:0,totalKills:0,bestTime:0,bestLevel:0,bestKills:0}};
       if(secondParents[job])c.jobProgress={[secondParents[job]]:{level:50,skills:{}}};
       sd([c]);Yo({inventory:c.inventory,cards:{},materials:{},zeny:123});
       survivorJobAngel(id);
       return survivorFreeStats(read());
     },
     fourthKeys(){
       return Object.values(survivorUpperData).filter(s=>s.tier===4&&s.owner===read().upperJob).map(s=>s.key);
     },
     savedSkill(key){
       const c=read(),tree=survivorHighTree(c);
       const row=tree.jobs[c.emperor?"star_emperor":c.rebirthJob].skills.find(s=>s.key===key);
       return c.roSkills[row.id]??0;
     },
     wizardOptions(){
       let c={...survivorPreviewCharacter("wizard"),id:"wizclimax",level:265,jobLevel:60,advanced:true,rebirths:1,rebirthJob:"wizard",upperJob:"arch_mage",priorJobLevel:70,highProgress:{mage:{level:50,skills:{}},wizard:{level:70,skills:{}}}};
       c=learnJobSkill(survivorHighTree(c),c,"AG_CLIMAX",4,true);
       if(!c||!survivorEquipPreviewWeapons(c,["ro_ag_climax"]))throw Error("wizard fixture");
       const el=tag=>document.createElement(tag),list=el("ul"),reset=el("button");
       const draw=()=>{list.replaceChildren();survivorRenderSupportOptions(c,null,el("p"),el("div"),list,reset,draw)};
       draw();
       const select=()=>list.querySelector('[aria-label="魔力巔峰生效等級"]');
       const read=()=>yg(c).survivorSupportRanks.ro_ag_climax;
       const result=[select().options.length,read()];
       select().value="2";select().dispatchEvent(new Event("change"));
       result.push(read(),Number(select().value));reset.click();result.push(read());
       return result;
     },
     shadowInit(){
       const c={...survivorPreviewCharacter("rogue"),id,level:265,jobLevel:60,advanced:true,rebirths:1,rebirthJob:"rogue",upperJob:"abyss_chaser",priorJobLevel:70,starterGiven:true,record:{runs:0,wins:0,totalKills:0},equipped:{},inventory:[]};
       sd([c]);Yo({inventory:[],cards:{},materials:{},raidMaterials:{1001253:15},zeny:123,capsuleState:{shadowStock:{"1270095-10":1},bag:{clear:1,dawn:1,master:1,23436:10,23926:1}}});
       capsuleTown();
     },
     skillInit(){
       const c={...survivorPreviewCharacter("knight"),id,job:"knight",level:99,jobLevel:50,advanced:false,rebirths:0,upperJob:undefined,jobProgress:{swordsman:{level:50,exp:0,skills:{}}},roSkills:{},starterGiven:true,record:{runs:0,wins:0,totalKills:0},inventory:[],equipped:{}};
       sd([c]);Yo({inventory:[],cards:{},materials:{},zeny:123});LG(id,{onBack(){}});
     },
     shadowOpen(){LG(id,{})},
     bossBars(){
       const make=hp=>({hp,maxHp:10000,def:{boss:"mvp",name:"MVP"}});
       const a=make(10000),b=make(4200),stop=Symbol();
       const hud=Object.assign(Object.create(J6.prototype),{game:{bosses:[a]},bossList:[],bossFills:[],
         minimap:{update(){throw stop}}});
       const check=()=>{
         try{hud.update()}catch(e){if(e!==stop)throw e}
         return [...document.querySelectorAll("#boss-bar .bar > div")].map((el,i)=>{
           const value=parseFloat(el.style.width);
           if(Math.abs(value-100*survivorBossFraction(hud.game.bosses[i]))>.0001||getComputedStyle(el).transitionDuration!=="0s")throw Error("boss bar "+value);
           return value;
         });
       };
       const out=[check()];
       a.hp=9999;out.push(check());a.hp=1200;out.push(check());
       hud.game.bosses=[b,a];out.push(check());
       hud.game.bosses=[b];out.push(check());b.hp=0;out.push(check());
       hud.game.bosses=[];out.push(check());
       const raid=survivorRaids.find(r=>r.bossOnly);
       if(raid.bosses.length!==7)throw Error("missing black flame bosses");
       hud.game.script={survivorRaid:raid};
       for(const id of raid.bosses){
         const enemy={def:Xe[id],maxHp:Xe[id].hp,hp:Xe[id].hp};
         hud.game.bosses=[enemy];
         if(check()[0]!==100)throw Error("stale raid boss "+id);
         enemy.hp-=survivorRaidDamage(enemy,100000000,hud.game);
         if(!(check()[0]<100))throw Error("missing raid damage "+id);
         enemy.hp=0;
         if(check()[0]!==0)throw Error("raid clear "+id);
       }
       const pool=towerPool(),raids=survivorRaids.flatMap(r=>r.bosses);
       const picks=new Map(),stats={tower:pool.length,raid:raids.length};
       for(const region of new Set(survivorRegionCandidates.map(r=>r.region)))
         for(const map of survivorReadyMaps(region))
           for(const f of sourceMapFinalCandidates(map))picks.set(f.kind+":"+f.id,f);
       for(const id of raids)picks.set("mvp:"+id,{kind:"mvp",id});
       for(const id of pool)if(!picks.has("mvp:"+id))throw Error("missing tower boss "+id);
       for(const {id,kind} of picks.values()){
         const def=survivorFinalDef({script:{survivorSourcePlan:{final:{kind,id}}}},id);
         if(!def?.boss||!(def.hp>0))throw Error("invalid boss "+id);
         const enemy={def,hp:def.hp,maxHp:def.hp};
         hud.game.bosses=[enemy];
         if(check()[0]!==100||hud.bossList[0]!==enemy)throw Error("spawn "+id);
         for(const ratio of [.9999,.375,.72,0]){
           enemy.hp=def.hp*ratio;
           if(Math.abs(check()[0]-ratio*100)>.001)throw Error("HP "+id);
         }
         stats[kind]=(stats[kind]??0)+1;
       }
       for(const speed of [1,3]){
         hud.game.towerRun={floor:1};
         for(const id of pool){
           const def=Xe[id],enemy={def,hp:def.hp,maxHp:def.hp};
           hud.game.bosses=[enemy];
           if(check()[0]!==100)throw Error("tower spawn "+id);
           for(let tick=0;tick<speed;tick++)enemy.hp-=def.hp/5;
           if(Math.abs(check()[0]-(100-speed*20))>.001)throw Error("tower HUD "+id);
           hud.game.bosses=[];if(check().length)throw Error("tower intermission "+id);
         }
       }
       window.bossSummary=stats;
       hud.game.bosses=[];check();
       return out;
     },
     towerOptions(){
       towerSetup(read(),()=>{},()=>{});
       return [...document.querySelectorAll(".infinite-tower[open] select")].slice(0,5).map(el=>el.value);
     },
     savedSpeed(){return survivorExpeditionSettings(id).towerSpeed},
     towerSpeed(){
       const room={id,speed:survivorExpeditionSettings(id).towerSpeed??survivorUi.preferences.speed};
       const close=towerControls(room,{mode:"smart"},()=>{});
       const input=va("solo-speed");
       for(const speed of [3,1,3,2,1,3]){
         if(input.value!==String(speed)){
           input.value=String(speed);
           input.dispatchEvent(new Event("change"));
         }
         if(room.speed!==speed||input.value!==String(speed)||survivorExpeditionSettings(id).towerSpeed!==speed)throw Error("tower speed "+speed);
       }
       close();
       return survivorExpeditionSettings(id).towerSpeed;
     },
     cardPanel(){
       const c=st(id),w=Pt();
       for(let n=1;n<=4;n++){
         const box=document.createElement("div");
         box.innerHTML=survivorSocketPanel({cards:Array(n).fill(4137)});
         if(box.querySelectorAll(".sv-socket small").length!==n)throw Error("socket count "+n);
       }
       w.inventory.push({uid:"four",itemId:1202,quality:2,refine:0,cards:[4137,4007,4035,4137],affixes:[]});
       Yo(w);c.equipped.weapon="four";sd([c]);LG(id,{});
     },
     peer(user){
       const city={others:new Map(),spot:()=>[0,0],clearOthers(){this.others.clear()},
        addOther({id,look}){
          const actor=new KA({id,name:"peer",look,x:0,y:0,f:0},{addChild(){window.remoteLook=[survivorPeerBody(actor.look),actor.look.equip.wardrobe]},removeChild(){}},{destroy(){},remove(){}});
          this.others.set(id,actor);
        }};
       const hero=read();
       const client={account:{id:user},direct(to,message){
         const c=new BroadcastChannel("inbox:"+to);c.postMessage({message,sender:user});c.close();
       }};
       const sid=Object.keys(shadowBook)[0];
       window.qaShadowName=shadowBook[sid].name;
       const w={inventory:[],materials:{985:10},raidMaterials:{[sid]:1,980099:4}};
       const payload={data:{"survivor-solo.account.v1":JSON.stringify(w),"survivor-solo.characters.v1":"[]"}};
       const sync={linked:true,remote:{identity:"same",revision:2},upload:async()=>{},local:()=>({identity:"same",payload})};
       const api=mountParty({}, {client,sync,ready:()=>true},{look:Yf,transfer:survivorCloud.transfer});
       window.qaTrade=()=>api.select([...city.others.keys()][0]);
       api.town(city,hero);
       window.changeBody=(job,costume)=>{hero.upperJob=job;hero.look.costume=costume;api.refreshLook(hero)};
     },
     outfit(){return costumeState(Pt(),st(id))},
     costumeAudit(){
       const c=st(id),w={raidMaterials:{1001253:4}},route=shadowRoute(c);
       for(const slot of costumeHeads)costumeChange(w,c,route,slot,"攻擊石("+costumeSlots[slot]+")",true);
       const data=costumeState(JSON.parse(JSON.stringify(w)),c),fx={};
       costumeApply(data.stones,fx);
       if(fx.rates.atkRate!==5||costumeState(w,{...c,id:"other"}).stones||costumeState(w,{...c,job:"merchant"}).stones)throw Error("costume persistence");
       costumeChange(w,c,route,"head_top",null,true);
       if(w.raidMaterials[1001253]!==1)throw Error("stone refunded");
       const test={};
       costumeApply({garment:"盧恩騎士石(披肩)",head_top:"騎士領主石(頭上)"},test);
       if(test.extra.skills.RK_DRAGONBREATH!==20)throw Error("stone combo");
       for(const [key,row] of costumeStones){
         for(const [path,n,needs=[],rank,step=1] of row.effects){
           const stones={[row.slot]:key},out={};
           for(const req of needs)stones[costumeStones.get(req).slot]=req;
           costumeApply(stones,out,{[rank]:step});
           const value=path.split(".").reduce((a,k)=>a?.[k],out);
           if(!Number.isFinite(value))throw Error("stone "+key+" "+path);
         }
       }
       const combo={};
       costumeApply({garment:"廣域威力攻擊石(披肩)",double:"集中攻擊石(雙重)"},combo);
       if(combo.special.patk!==8||combo.traits.CON!==8)throw Error("costume P.ATK/CON");
       const original=Pt();
       function timing(key,stones,rank=0){
         const bag=structuredClone(original);
         bag.capsuleState.wardrobe={[c.id]:{[route]:{stones}}};
         Yo(bag);
         const ctx=survivorRenewalLoadout({...c,roSkills:{...c.roSkills,ro_sc_shadowform:rank}});
         const game={stats:{dex:0,int:0,ext:{renewalLoadout:ctx}},time:0,loadout:{}};
         const [sid,skill]=Object.entries(survivorRenewal).find(([,s])=>s.key===key)??[];
         if(!skill)throw Error("missing skill "+key);
         const weapon={id:sid,rank:1,mod:()=>({})};
         survivorSetSkillCastTime(weapon,skill);
         return {fixedReduction:ctx.skillWeapons.skillFixedRate?.[key]??0,fixed:survivorFixedCastMs(game,skill,1),cast:weapon.finalCastTime(game),cd:survivorIndependentCooldown(game,weapon),delay:survivorDelayRate(game,weapon)};
       }
       try{
         for(const [key,slot,stone,cape,field,delta] of [
           ["SN_SHARPSHOOTING","head_mid","神射手石",null,"fixed",500],
           ["RA_AIMEDBOLT","head_mid","神射手石II","遊俠石II","cast",1],
           ["CH_SOULCOLLECT","head_mid","武術宗師石","修羅石","fixed",400],
           ["SG_FEEL","head_mid","拳聖石",null,"fixedReduction",-50],
           ["SG_HATE","head_mid","拳聖石",null,"fixedReduction",-50],
           ["RA_UNLIMIT","head_low","神射手石II","遊俠石II","cd",45],
           ["RA_UNLIMIT","head_top","遊俠石","遊俠石","cd",45],
           ["LG_CANNONSPEAR","head_mid","聖殿十字軍石","皇家禁衛隊石","cd",.5],
           ["GN_MANDRAGORA","head_mid","創造者石","基因學者石","cd",3],
           ["GN_CART_TORNADO","head_top","創造者石II","基因學者石II","cd",.7]
         ]){
           const stones={[slot]:stone+"("+costumeSlots[slot]+")"},base=timing(key,{})[field];
           if(cape){
             if(timing(key,stones)[field]!==base)throw Error("missing partner "+key);
             stones.garment=cape+"(披肩)";
           }
           const actual=timing(key,stones)[field];
           if(!(Math.abs(base-actual-delta)<1e-8))throw Error(key+" "+base+" to "+actual);
         }
         for(const head_mid of ["魅影追蹤者石(頭中)","魅影追蹤者石II(頭中)"]){
           for(const rank of [0,3,5])if(timing("SC_TRIANGLESHOT",{head_mid},rank).delay!==rank/100)throw Error(head_mid+" delay "+rank);
         }
       }finally{Yo(original)}
       return costumeStones.size;
     },
     async spiritArt(){
       const signature=sheet=>{
         const canvas=sheet.canvas,data=canvas.getContext("2d").getImageData(0,0,canvas.width,canvas.height).data;
         let hash=0,visible=0;
         for(let i=0;i<data.length;i+=4)if(data[i+3]){
           visible++;hash=Math.imul(hash,31)^(data[i]<<16|data[i+1]<<8|data[i+2]);
         }
         if(!visible)throw Error("empty job sprite");
         return hash;
       };
       const result={};
       for(const body of ["soul_reaper","soul_ascetic","summoner","spirit_handler"])for(const gender of ["m","f"]){
         const look={gender,hair:1,hairColor:0,cloth:0};
         const palette=g9(body,look).filter(n=>n>=101&&n<=107);
         const colors=new Set(),heads=new Set();
         for(const cloth of [0,...palette]){
           const model=await Ta(body,{...look,cloth},{});
           // GRF palette 1 may match the default body, compare all seven dye slots to one another.
           const sig=signature(model.body);
           if(cloth)colors.add(sig);
           if(!cloth){
             const actor=new window.testActor(model);
             for(let dir=0;dir<8;dir++){
               actor.dir=dir;
               for(const action of ["idle","walk","attack","hurt","dead"]){actor.play(action,true,true);actor.update(100)}
             }
             actor.destroy({children:true});
           }
         }
         if(["summoner","spirit_handler"].includes(body))
          for(let hair=1;hair<=10;hair++)heads.add(signature((await Ta(body,{...look,hair},{})).head));
         result[body+"_"+gender]=[palette.length,colors.size,heads.size];
       }
       return result;
     },
     async fashionArt(){
       const c=st(id),a=Qs(c);
       const model=await Ta(Cn(c),c.look,a);
       const actor=new window.testActor(model);
       for(let dir=0;dir<8;dir++){
         actor.dir=dir;
         for(const name of ["idle","walk","attack","hurt","dead"]){
           actor.play(name,true,true);
           actor.update(100);
         }
       }
       const large=await Ta(Cn(c),c.look,{...a,wardrobe:{head_top:"hat_kro_2308"}});
       if(!large.headgear.some(h=>h.frames.every(f=>f.canvas?.height<=2048)))throw Error("large costume");
       actor.setSheets(large);actor.update(100);
       actor.destroy({children:true});
       return [a.wardrobe,model.headgear.length,model.robe?.frames.length];
     },
     shadowMaterialsTest(){
       const w=Pt();
       w.raidMaterials[24339]=7;
       for(const k of Object.keys(survivorRaidMaterials))if(!shadowBook[k])w.raidMaterials[k]=5;
       Object.assign(w.capsuleState.bag,{23436:62,23926:12,1001256:4,master:8,dawn:1,clear:2});
       Yo(w);
     },
     shadowNpc(){WU(id,()=>{})},
     shadowResult(){
       const w=Pt(),c=st(id),ctx=survivorRenewalLoadout(c);
       return [w.capsuleState.bag,w.raidMaterials,shadowGear(w,c),ctx.shadowResPierce,ctx.shadowMresPierce,shadowStock(w,c)];
     },
     enchantAudit(){
       const done=new Set();
       let comparisons=0;
       for(const id of Object.keys(enchantDB.targets)){
         const itemId=Number(id),uid="probe"+id;
         const c={...survivorPreviewCharacter("hunter"),id:"audit",level:275,jobLevel:60,advanced:true,rebirths:1,rebirthJob:"hunter",upperJob:"windhawk",priorJobLevel:70};
         const inst={itemId,uid,owner:c.id,refine:15,equipmentGrade:"A",quality:0,cards:Array(Ae[id].cardSlots).fill(null)};
         const slot=ua.find(x=>x.gear===Ae[id].slot);
         c.equipped={[slot.id]:uid};c.inventory=[inst];
         const base=survivorRenewalLoadout(c);
         for(const [index,paths] of enchantSlots(inst).entries())for(const [, ...ids] of paths)for(const en of ids){
           const def=enchantDB.items[en];
           if(!def.effects.length||done.has(en))continue;
           done.add(en);
           inst.enchantments=[];inst.enchantments[index]=en;
           const actual=survivorRenewalLoadout(c);
           const fx=enchantApply({traits:traitAllocation(c).values},[{inst}],{});
           const compare=(key,x,y)=>{
             if(!Number.isFinite(x)||Math.abs(x-y)>1e-6)throw Error("enchant "+en+" on "+id+" "+key+" got "+x+" expected "+y);
             comparisons++;
           };
           for(const [group,target] of [["stats","jobBonus"],["flat","bonuses"],["traits","traitValues"],["rates","damageRates"],["special","traits"]]){
             for(const [k,v] of Object.entries(fx[group]??{})){
               const traitDelta=group==="special"?traitBonuses(c,actual.traitValues)[k]-traitBonuses(c,base.traitValues)[k]:0;
               compare(group+"."+k,actual[target][k]-(base[target][k]??0),v+(traitDelta||0));
             }
           }
           for(const [k,values] of Object.entries(fx.affinity??{}))for(const [t,n] of Object.entries(values)){
             compare(k+"."+t,actual.affinityRates[k][t]-(base.affinityRates[k]?.[t]??0),n);
           }
           for(const [k,n] of Object.entries(fx.extra??{})){
             const field={atk:"equipAtk",matk:"otherMatk",hp:"capsuleHp",perfectHit:"capsulePerfectHit",enchantPierce:"enchantPierce"}[k];
             if(field)compare(k,actual[field]-base[field],n);
             else if(k==="delay"||k==="cast")compare(k,actual.skillWeapons[k]-base.skillWeapons[k],n);
             else if(k==="hpRate"){
               const bare=capsuleGearEffects(c,[{inst:{...inst,enchantments:[]},slot:slot.id}],{}).extra.hpRate??0;
               compare(k,actual.hpRate/base.hpRate,(100+bare+n)/(100+bare));
             }else if(k==="heal")compare(k,actual.castHeal.healRate/(1+actual.traits.hplus/100)-base.castHeal.healRate/(1+base.traits.hplus/100),n/100);
             else if(k==="fixed")compare(k,actual.castHeal.fixedMs-(base.castHeal.fixedMs??0),n);
             else if(k==="procs")for(const [proc,value] of Object.entries(n))compare(proc,actual.capsuleProcs[proc],value);
             else if(k==="skills"||k==="cooldowns")for(const [key,v] of Object.entries(n))compare(key,actual.skillWeapons[k][key]-(base.skillWeapons[k][key]??0),v);
             else if(k==="morocc"){
               const type=Object.keys(n)[0],id={anku:27327,sorcerer:27326,heart:27322,soul:27323,ambition:27321}[type];
               const ally={slot:type==="ambition"?"shoes":"head_low",inst:{itemId:type==="loyalty"?420236:1,refine:10,cards:id?[id]:[]}};
               const set=capsuleGearEffects(c,[{inst,slot:slot.id},ally],{});
               const value={anku:set.affinity.damageRace?.angel,sorcerer:set.extra.heal,heart:set.traits?.POW,soul:set.traits?.SPL,ambition:set.special.patk,loyalty:set.affinity.damageClass.all}[type];
               compare(type,value,{anku:18,sorcerer:30,heart:10,soul:10,ambition:10,loyalty:33}[type]);
             }
             else throw Error("Unchecked enchant "+k);
           }
         }
       }
       return [done.size,comparisons];
     },
     enchantTiming(){
       const fx=capsuleGearEffects({},[{inst:{itemId:21063,cards:[],equipmentGrade:"A",enchantments:[null,311044]}}],{});
       const g={time:0,stats:{ext:{renewalLoadout:{skillWeapons:{cooldowns:fx.extra.cooldowns}}}},loadout:{survivorAttackRanks:{ro_ra_arrowstorm:10}}};
       const w={id:"ro_ra_arrowstorm",rank:10};
       const reduced=survivorIndependentCooldown(g,w);
       g.stats.ext.renewalLoadout.skillWeapons.cooldowns={};
       return [survivorIndependentCooldown(g,w),reduced,fx.extra.skills.RA_ARROWSTORM,fx.affinity.damageSize.all];
     },
     ringPreview(){
       const item={...Lh(490088,1),owner:id,cards:[27322],safe:true};
       const c={...survivorPreviewCharacter("rogue"),id,level:275,starterGiven:true,record:{runs:0,wins:0,totalKills:0},equipped:{},inventory:[item]};
       sd([c]);Yo({inventory:[item],cards:{},materials:{},raidMaterials:{},zeny:123,capsuleState:{bag:{1001256:2}}});
       WU(id,()=>{});
       return item.uid;
     },
     ringResult(){const w=Pt(),x=w.inventory[0];return [x.itemId,x.cards[0],x.safe,w.capsuleState.bag[1001256],w.zeny]},
     oreResult(){const w=Pt();return [w.inventory[0].refine,w.zeny,w.materials[Ut.elunium]??0,w.zenyTokens??0]},
     affixDetails(){
       const item={...Lh(450299,1),smithAffixes:["extra.hpRate","extra.atk","armor.fire"]};
       return [Am(item,"inventory"),survivorWornSections(item),Am({...item,smithAffixes:undefined})];
     },
     affixSnapshot(){return Pt().inventory.find(x=>x.itemId===450358)?.smithAffixes},
     armorPreview(ore=false){
       const items=[450299,450357,450358,450385,450538].map(k=>({...Lh(k,1),owner:id,refine:ore?0:12}));
       const c={...survivorPreviewCharacter("rogue"),id,level:265,starterGiven:true,record:{runs:0,wins:0,totalKills:0},equipped:{},inventory:items};
       sd([c]);Yo({inventory:items,cards:{},materials:{},raidMaterials:{6671:1},zeny:123});
       WU(id,()=>{});
       if(ore){
         Yo({...Pt(),zeny:0,zenyTokens:1});
         return [items[0].uid,survivorTradePrice(id,survivorNpcBasePrice(Ut.elunium,"buy",hb[Ut.elunium]),"buy")];
       }
       return items.map(item=>[item.itemId,item.uid]);
     },
     enchantPreview(){
       const item={...Lh(470441,1),owner:id,refine:12,cards:[4005],safe:true,equipmentGrade:"A"};
       const c={...survivorPreviewCharacter("rogue"),id,level:265,jobLevel:60,advanced:true,rebirths:1,rebirthJob:"rogue",upperJob:"abyss_chaser",priorJobLevel:70,starterGiven:true,record:{runs:0,wins:0,totalKills:0},equipped:{},inventory:[item]};
       sd([c]);Yo({inventory:[item],cards:{},materials:{},raidMaterials:{1000397:4,6671:1},zeny:123});
       WU(id,()=>{});
       return item.uid;
     },
     enchantResult(){
       const w=Pt(),item=w.inventory.find(i=>i.itemId===470441);
       return [item?.enchantments??[],item?.refine,item?.safe,item?.cards?.[0],item?.equipmentGrade,w.zeny,w.raidMaterials[1000397]];
     },
     dimensionPreview(){
       const item={...Lh(700117,3),owner:id,refine:12,cards:[4005,null,null],safe:true,equipmentGrade:"A"};
       const c={...survivorPreviewCharacter("rogue"),id,level:265,jobLevel:60,advanced:true,rebirths:1,rebirthJob:"rogue",upperJob:"abyss_chaser",priorJobLevel:70,starterGiven:true,record:{runs:0,wins:0,totalKills:0},equipped:{},inventory:[item]};
       sd([c]);Yo({inventory:[item],cards:{},materials:{},zeny:123});
       WU(id,()=>{});
       return item.uid;
     },
     dimensionResult(){
       const w=Pt(),item=w.inventory.find(i=>i.itemId===700121);
       return [item?.refine,item?.safe,item?.cards?.[0],item?.equipmentGrade,w.zeny];
     },
     capeGradePreview(itemId){
       const job=itemId===480944?"star_gladiator":"ninja";
       const item={...Lh(itemId,1),owner:id,refine:20,cards:[4593],safe:true};
       const inventory=[item,{...Lh(itemId,1),owner:id,refine:9,cards:[null]}];
       const c={...survivorPreviewCharacter(job),id,level:265,jobLevel:60,starterGiven:true,
         record:{runs:0,wins:0,totalKills:0},equipped:{},inventory};
       sd([c]);Yo({inventory,cards:{},materials:{},zeny:190000000});
       WU(id,()=>{});
       return item.uid;
     },
     capeGradeResult(uid){
       const w=Pt(),item=w.inventory.find(x=>x.uid===uid);
       return [item.itemId,item.refine,item.safe,item.cards,item.equipmentGrade,w.zeny];
     },
     gradeCandidates(ids){
       return ids.filter(itemId=>capsulePlan({itemId,refine:20},null,true)?.grade==="D");
     },
     minePreview(refine=14){
       const item={...Lh(28771,2),owner:id,refine,cards:[4005,null],safe:true};
       const c={...survivorPreviewCharacter("assassin"),id,level:265,jobLevel:60,advanced:true,rebirths:1,rebirthJob:"assassin",upperJob:"shadow_cross",priorJobLevel:70,starterGiven:true,record:{runs:0,wins:0,totalKills:0},equipped:{},inventory:[item]};
       sd([c]);Yo({inventory:[item],cards:{},materials:{},raidMaterials:{102126:1},zeny:123});
       WU(id,()=>{});
       return item.uid;
     },
     mineResult(){
       const w=Pt(),item=w.inventory.find(i=>i.itemId===510106);
       return [item?.refine,item?.safe,item?.cards?.length,w.cards?.[4005],w.raidMaterials?.[102126]??0,w.zeny];
     },
     socketPreview(){
       const itemId=480312,slot=Ae[itemId].slot;
       const inventory=[{uid:"longcloak",itemId,owner:id,refine:20,cards:[null],affixes:[],quality:0,equipmentGrade:"A"}];
       const c={...survivorPreviewCharacter("rogue"),id,level:265,jobLevel:60,advanced:true,rebirths:1,rebirthJob:"rogue",upperJob:"abyss_chaser",priorJobLevel:70,starterGiven:true,record:{runs:0,wins:0,totalKills:0},equipped:{[slot]:"longcloak"},inventory};
       const cards=Object.fromEntries(Object.keys(Zt).filter(k=>Zt[k]?.compound===Zt[4174].compound).map(k=>[k,1]));
       sd([c]);Yo({inventory,cards,materials:{},zeny:123});
       LG(id,{});
       document.querySelector('#charpanel .equip-slot[data-slot="'+slot+'"]').click();
       document.getElementById("cp-add-cards").click();
     },
     gradePreview(){
       const inventory=["A","B","C","D",null].map((equipmentGrade,i)=>({uid:"gear"+i,itemId:i===0?400980:i===4?490704:510192,owner:id,refine:20,cards:[null],affixes:[],quality:0,equipmentGrade}));
       const c={...survivorPreviewCharacter("rogue"),id,level:265,jobLevel:60,advanced:true,rebirths:1,rebirthJob:"rogue",upperJob:"abyss_chaser",priorJobLevel:70,starterGiven:true,record:{runs:0,wins:0,totalKills:0},equipped:{head_top:"gear0",weapon:"gear1",acc1:"gear4"},inventory};
       sd([c]);Yo({inventory,cards:{},materials:{},zeny:123});
       LG(id,{});
       document.querySelector('#charpanel .equip-slot[data-slot="weapon"]').click();
     },
     cleanupRun(){
       let stopped=0;
       survivorClock={worker:{terminate(){stopped++}},timer:setTimeout(()=>{throw Error("late clock")},500)};
       survivorRetryTarget={game:{}};
       survivorRetryTimer=setTimeout(()=>{throw Error("late retry")},500);
       cl();
       return [survivorRetryTarget,survivorRetryTimer,survivorClock,stopped];
     },
     traitPreview(withCard){
       const c={...survivorPreviewCharacter("rogue"),id,level:265,traits:{SPL:100},upperJob:"abyss_chaser",priorJobLevel:70,jobLevel:60,advanced:true,rebirths:1,rebirthJob:"rogue",highProgress:{thief:{level:50,skills:{}},rogue:{level:70,skills:{}}},equipped:{acc1:"stone"},inventory:[{uid:"stone",owner:id,itemId:490704,refine:0,quality:0,cards:[withCard?27161:null]}]};
       if(Array.isArray(withCard)){
         c.inventory[0].cards=[withCard[0]];
         for(const [uid,itemId,slot,card] of [["other",490669,"acc2",withCard[1]],["cloak",480554,"garment",withCard[2]]]){
           c.inventory.push({uid,itemId,owner:id,refine:0,quality:0,cards:[card]});
           c.equipped[slot]=uid;
         }
       }
       const ctx=K5(c).ext.renewalLoadout;
       survivorTraitPanel(c,()=>{},ctx);
       const rows=document.querySelectorAll("#cp-traits [data-trait]");
       const row=document.querySelector("#cp-traits [data-trait=SPL]");
       return [rows.length,row.querySelector(".trait-value").textContent,ctx.traitValues.SPL,traitAllocation(c).free,row.textContent,ctx.affinityRates.magicDamageClass?.all??0];
     },
     panel(){LG(id,{})},
     traits(){
       const c=read(),load=survivorRenewalLoadout(c);
       return [traitAllocation(c).free,load.traits,load.castHeal.healRate,load.traitValues];
     },
     npc(){survivorJobAngel(id)},
     equipped(){const c=read();return Object.values(c.equipped).filter(Boolean).every(uid=>c.inventory.some(item=>item.uid===uid))},
     info(){const c=read();return [progressionJob(c),c.advanced,c.level,c.jobLevel,Wi(c),survivorFreeStats(c),c.rebirths??0]},
     copies(upper){
       const c={...survivorPreviewCharacter("rogue"),id,level:99,jobLevel:50,starterGiven:true,roSkills:{ro_rg_plagiarism:10,intimidate:5},record:{runs:0,wins:0,totalKills:0}};
       if(upper){
         Object.assign(c,{advanced:true,rebirths:1,rebirthJob:"rogue",upperJob:"shadow_chaser",priorJobLevel:70});
         Object.assign(c.roSkills,{ro_sc_reproduce:10,ro_sc_autoshadowspell:10});
       }
       sd([c]);Yo({inventory:c.inventory,cards:{},materials:{},zeny:123});
       window.qa.tree();
     },
     copyData(){const c=read();return [c.plagiarismSkill,c.reproduceSkill,c.shadowSpellSkill]},
     tree(){const active=read();survivorRenderSkillTree(active,next=>io(Object.assign(active,next)))},
     upper(){const c=read();return [Ju(c),c.level,c.jobLevel,Wi(c),survivorBody(c)]},
     grow(to){
       const c=read(),xp=new Iw(c);
       let base=0,job=0;
       for(let i=c.level;i<to;i++)base+=Zr(i,c);
       for(let i=c.jobLevel;i<Wi(c);i++)job+=xh(i,c);
       xp.kill(c.level,base,job);
       Rw(c,{jobExp:xp.job,baseExp:xp.base,level:1,time:1,kills:1,stage:"prontera",loot:[],cards:[],skipped:true});
       return [xp.level,read().level,xp.jobLevel,read().jobLevel];
     },
     level(to){
       const c=read(),xp=new Iw(c);
       let amount=0;for(let i=c.jobLevel;i<to;i++)amount+=xh(i,c);
       xp.kill(99,0,amount);
       Rw(c,{jobExp:xp.job,baseExp:0,level:1,time:1,kills:1,stage:"prontera",loot:[],cards:[],skipped:true});
       return [xp.jobLevel,read().jobLevel];
     },
     battle(){
       const c=read(),tree=survivorHighTree(c),result=[];
       for(const {id,key,max} of survivorHighData.jobs[progressionJob(c)]){
         const learned=learnJobSkill(tree,structuredClone(c),key,max,true);
         if(!learned||!survivorEquipPreviewWeapons(learned,[id]))throw Error(key+" setup");
         const load=yg(learned),kind=survivorRenewal[id].kind;
         if(kind==="highUtility"){result.push([key,learned.roSkills[id]===max]);continue}
         const app={renderer:new Proxy({},{get:()=>()=>{}}),stage:new be,canvas:document.createElement("canvas"),ticker:{add(){},remove(){}},screen:{width:1280,height:720}};
         const game=new Is(app,Oc(learned),{},load,new Proxy({},{get:()=>()=>{}}),"prontera");
         game.spawnHold=true;game.god=true;game.expNext=1e12;
         game.walk.walkable=game.walk.lineClear=()=>true;
         const e=game.spawnEnemy("lunatic",game.mobHp,false,{x:game.player.x+26,y:game.player.y});
         e.hp=e.maxHp=1e8;
         if(kind==="attack"&&!game.weapons.some(w=>w.id===id))game.addWeapon(id,false);
         const opener={SJ_SOLARBURST:"ro_sj_prominencekick",SJ_FULLMOONKICK:"ro_sj_newmoonkick",SJ_FALLINGSTAR:"ro_sj_flashkick"}[key];
         if(opener&&!game.weapons.some(w=>w.id===opener))game.addWeapon(opener,false);
         const damage=game.damageEnemy.bind(game);
         let hit=false,ok=false;
         game.damageEnemy=(target,value,meta)=>{const hp=target.hp;damage(target,value,meta);if(meta?.src===id&&hp>target.hp){
           if(key==="HW_MAGICCRASHER"&&(meta.survivorAttackKind!=="weapon"||meta.survivorWeaponRange!=="ranged"||!(survivorCrasherMatk(game)>0)))throw Error("Crasher hit "+JSON.stringify(meta));
           hit=true;
         }};
         // Include the longer rotation when prerequisite spells compete for attack time.
         for(let i=0;i<(key==="HW_GRAVITATION"?1800:600);i++){
           e.x=game.player.x+26;e.y=game.player.y;game.tick(1/30);
           if(hit||game.survivorRenewalBuffs?.has(id)||key==="PA_SACRIFICE"&&game.highSacrifice||key==="ST_FULLSTRIP"&&e.weak||key==="ASC_KATAR"&&game.stats.ext.highKatar>1)ok=true;
         }
         result.push([key,ok,ok?null:[game.basicAttack,game.weapons.map(w=>w.id).join(","),load.weapon?.wtype,game.state,game.time,game.survivorAttackReadyAt,e.dead]]);game.destroy();
       }
       return result;
     }
   };
 }
 const open=async()=>{await p.goto("http://localhost/index.html");await p.waitForFunction(()=>!!window.qa)};
 async function verifyLootPanel(){
   await open();
   assert.deepEqual(await p.evaluate(()=>qa.windProbe()),["ghost","ghost","water",null,"holy"]);
   for(const type of ["Bow","Musical","Whip"]){
     assert.deepEqual(await p.evaluate(t=>qa.arrowProbe(t),type),[false,10,"holy","holy"],type);
   }
   console.log("ARROW_SELECT_RESTORE_OK");
   const converter=await p.evaluate(()=>qa.converterProbe());
   console.log("CONVERTER_PROBE",JSON.stringify(converter));
   assert.deepEqual(converter,[[true,0],[true,0],[false,5],[false,5],[false,5]]);
   const [gear,stone,sold,kept]=await p.evaluate(()=>qa.shadowLoot());
   assert.deepEqual([gear,stone,sold],[12,3,2]);
   assert.match(kept,/影子天衣無縫貫穿耳環\s*× 2/);
   assert.match(kept,/影子附魔能源石\s*× 2/);
   await p.waitForSelector("#solo-loot article");
   const shadowRows=p.locator("#solo-loot article");
   assert.deepEqual(await shadowRows.locator("b").allTextContents(),["× 2","× 2"]);
   assert.match(await shadowRows.first().innerText(),/影子天衣無縫貫穿耳環/);
   await p.evaluate(()=>qa.addShadow());
   await p.waitForFunction(()=>document.querySelector("#solo-loot article b")?.textContent==="× 3",null,{timeout:3000});
   assert.ok(await shadowRows.locator("img").evaluateAll(rows=>rows.length===2&&rows.every(i=>i.naturalWidth>0)));
   console.log("SHADOW_LOOT_OK");
 }
 const click=async label=>p.locator("#npc-options").getByText(label,{exact:true}).last().evaluate(el=>el.click());
 const select=async value=>{
   await p.evaluate(()=>qa.tree());
   await p.locator(".job-launch").evaluate(el=>el.click());
   for(const mode of ["ready","lower","locked"]){
     await p.locator('.job-filters [data-mode="'+mode+'"]').evaluate(el=>el.click());
     if(await p.locator('.job-grid [data-job="'+value+'"]').count())break;
   }
   const option=p.locator('.job-grid [data-job="'+value+'"]');
   if(!await option.count()){await p.locator(".job-bar button").evaluate(el=>el.click());return false}
   await option.evaluate(el=>el.click());
   return p.locator(".ro-jobs .job-apply").evaluate(el=>{const enabled=!el.disabled;el.click();return enabled});
 };
 const finish=async (third,fourth,body)=>{
   const promote=async name=>{
     await p.evaluate(()=>qa.npc());await click("轉為"+name);await click("確認轉職");await open();
   };
   if(third){
     await promote(third);
     assert.deepEqual((await p.evaluate(()=>qa.upper())).slice(0,4),[third,99,1,70]);
   }
   assert.deepEqual(await p.evaluate(()=>qa.grow(200)),[200,200,70,70]);
   await promote(fourth);
   assert.deepEqual(await p.evaluate(()=>qa.upper()),[fourth,200,1,65,body]);
   assert.deepEqual(await p.evaluate(()=>qa.grow(285)),[285,285,65,65]);
   await open();
   assert.deepEqual(await p.evaluate(()=>qa.upper()),[fourth,285,65,65,body]);
   await p.evaluate(()=>qa.tree());
   if(body==="windhawk"){
     const row=p.locator('#cp-trees [data-skill-key="WH_FRAGMENT_BOLT"]');
     assert.deepEqual((await row.locator("[data-time]").allTextContents()).map(t=>t.replace(/\s/g,"")),
       ["獨立延遲0.7秒","共通延遲0.5秒","變動詠唱1秒","固定詠唱1秒"]);
     assert.equal(await p.locator('#cp-trees [data-skill-key="WH_PRIMED_TRAP"] [data-time]').count(),0);
     assert.ok(await row.evaluate(el=>[el,...el.querySelectorAll("[data-time]")].every(n=>n.scrollWidth<=n.clientWidth+2)));
   }
   if(body==="biolo"){
     const groups=p.locator("#cp-trees details[data-skill-group]");
     assert.deepEqual(await groups.evaluateAll(nodes=>nodes.map(n=>n.dataset.skillGroup)),["merchant","alchemist","genetic","biolo"]);
     for(let i=0;i<3;i++)await groups.nth(i).locator("summary").evaluate(el=>el.click());
     await p.waitForFunction(()=>document.getElementById("cp-trees").survivorCollapsed.size===3);
     await p.evaluate(()=>qa.tree());
     assert.deepEqual(await groups.evaluateAll(nodes=>nodes.map(n=>n.open)),[false,false,false,true]);
     for(let i=0;i<3;i++)await groups.nth(i).locator("summary").evaluate(el=>el.click());
     await p.waitForFunction(()=>!document.getElementById("cp-trees").survivorCollapsed.size);
   }
   const keys=await p.evaluate(()=>qa.fourthKeys());
   const chosen=await p.evaluate(keys=>{
     for(const key of keys){
       const button=Array.from(document.querySelectorAll('#cp-trees [data-skill-key="'+key+'"] button')).at(-1);
       if(button&&!button.disabled){button.click();return key}
     }
   },keys);
   assert.ok(chosen,"no learnable skill for "+fourth);
   await open();
   assert.equal(await p.evaluate(key=>qa.savedSkill(key),chosen),1);
   console.log(fourth,"285/65",chosen);
 };
 const verifyBow=async()=>{
   const bowUid=await p.evaluate(()=>qa.dimensionPreview());
   await p.locator('#smith-tabs [data-mode="lt"]').click({timeout:3000});
   await p.locator('#smith-list [data-uid="'+bowUid+'"]').click({timeout:3000});
   const bowChoices=p.locator('#smith-detail select[aria-label="改造目標"]');
   assert.deepEqual(await bowChoices.locator("option").evaluateAll(opts=>opts.map(o=>o.value).sort()),["700119","700121","700127","700148"]);
   const preview=p.locator("#smith-detail .bow-preview");
   assert.ok(await preview.isVisible());
   assert.match(await preview.innerText(),/毀滅風暴傷害 \+75%/);
   assert.match(await preview.innerText(),/精煉合計 ≥ 24/);
   await bowChoices.selectOption("700127",{timeout:3000});
   assert.match(await preview.innerText(),/漸進狙擊傷害 \+65%/);
   assert.match(await preview.innerText(),/CRI \+24/);
   await bowChoices.selectOption("700121",{timeout:3000});
   const text=await preview.innerText();
   assert.match(text,/深淵追跡者/);
   assert.match(text,/追襲射擊傷害 \+89%/);
   assert.match(text,/狂暴射擊傷害 \+36%/);
   assert.doesNotMatch(text,/undefined|NaN|漸進狙擊/);
   assert.ok(await preview.evaluate(el=>el.scrollWidth<=el.clientWidth+1));
   if(process.argv.includes("--bow-preview"))await preview.screenshot({path:resolve(root,"..","bow-"+p.viewportSize().width+".png")});
   await p.locator("#smith-go").click({timeout:3000});
   await p.locator("#npc-options").getByText("確認改造",{exact:true}).click({timeout:3000});
   assert.deepEqual(await p.evaluate(()=>qa.dimensionResult()),[12,true,4005,"A",123]);
   console.log("DIMENSION_SMITH_OK");
 };
 async function checkCapeGrading(){
   for(const [itemId,name,width] of [[480944,"天機掌握披掛",1280],[480830,"邪魂雙刃",390]]){
     await p.setViewportSize({width,height:844});
     await open();
     await p.addStyleTag({content:"#splash{display:none!important}"});
     const uid=await p.evaluate(itemId=>qa.capeGradePreview(itemId),itemId);
     await p.locator('#smith-tabs [data-mode="grade"]').click();
     const eligible=p.locator("#smith-list .cand");
     for(const [grade,zeny] of [["D",180000000],["C",150000000],["B",100000000],["A",0]]){
       assert.equal(await eligible.count(),1,name+" +20 → "+grade);
       assert.equal(await eligible.getAttribute("data-uid"),uid);
       assert.ok((await eligible.innerText()).includes(name));
       await eligible.click();
       const go=p.locator("#smith-go");
       assert.equal(await go.innerText(),"升至 "+grade+" 階");
       await go.click();
       await p.locator("#npc-options").getByText("確認評級",{exact:true}).click();
       assert.deepEqual(await p.evaluate(uid=>qa.capeGradeResult(uid),uid),[itemId,20,true,[4593],grade,zeny]);
     }
     assert.equal(await eligible.count(),0);
     console.log("CAPE_GRADE_OK",name,width);
   }
   const db=JSON.parse(readFileSync(resolve(root,"wiki.html"),"utf8").split('id="data">')[1].split("</script>")[0]);
   const ids=Object.keys(db.gear).map(Number);
   const expected=ids.filter(id=>db.gear[id].gradable);
   assert.deepEqual(await p.evaluate(ids=>qa.gradeCandidates(ids),ids),expected);
   console.log("GRADING_CATALOG_OK",ids.length,expected.length);
 }
 async function checkMineConversion(){
   await open();
   await p.addStyleTag({content:"#splash{display:none!important}"});
   const mineUid=await p.evaluate(()=>qa.minePreview());
   await p.locator('#smith-tabs [data-mode="lt"]').click({timeout:3000});
   await p.locator('#smith-list [data-uid="'+mineUid+'"]').click({timeout:3000});
   const confirmMine=p.locator("#smith-go");
   assert.ok(await confirmMine.isDisabled());
   await p.locator('#smith-detail select[aria-label="改造目標"]').selectOption("102126",{timeout:3000});
   assert.ok(await confirmMine.isEnabled());
   await confirmMine.click({timeout:3000});
   await p.locator("#npc-options button").first().click({timeout:3000});
   assert.deepEqual(await p.evaluate(()=>qa.mineResult()),[undefined,undefined,undefined,undefined,1,123]);
   await confirmMine.click({timeout:3000});
   await p.locator("#npc-options").getByText("確認礦山改造",{exact:true}).click({timeout:3000});
   assert.deepEqual(await p.evaluate(()=>qa.mineResult()),[14,true,0,1,0,123]);
   console.log("MINE_SMITH_OK");
 }
 async function checkWardrobe(width,click){
     await click("#cp-slots-left button:has-text('頭上')");
     const modal=p.locator("#costume-dialog");
     await modal.locator(".costume-grid button").last().waitFor({timeout:5000});
     await p.waitForFunction(()=>document.querySelectorAll("#costume-list img").length===24,null,{timeout:12000});
     await p.screenshot({path:resolve(root,"..","modal-"+width+".png")});
     assert.ok(await modal.isVisible());
     const choosePart=async key=>{
       await click('#costume-dialog [data-part="'+key+'"]');
       assert.equal(await modal.locator('[aria-pressed=true][data-part]').getAttribute("data-part"),key);
       await modal.locator(".costume-grid button").first().waitFor({timeout:5000});
     };
     for(const key of ["head_mid","head_low","head_top"])await choosePart(key);
     await modal.locator("input").fill("hat_hans_18574");
     await click("[data-costume=hat_hans_18574]");
     await click("#costume-choice button:has-text('穿戴')");
     await click("#costume-current button:has-text('附魔石')");
     for(const name of ["搞笑藝人石II","冷豔舞姬石II","浪姬舞者石II","宮廷樂師石II"]){
       await modal.locator("input").fill(name);
       assert.equal(await modal.locator(".costume-grid button").count(),1,name);
     }
     await click('[data-costume="浪姬舞者／宮廷樂師石II(頭上)"]');
     assert.match(await modal.locator("#costume-choice").textContent(),/舞台禮儀每級/);
     assert.ok(await modal.evaluate(d=>d.scrollWidth<=d.clientWidth+1));
     await p.screenshot({path:resolve(root,"..","performer-stone-"+width+".png")});
     await click("#costume-choice button:has-text('插入')");
     assert.equal((await p.evaluate(()=>qa.outfit())).stones.head_top,"浪姬舞者／宮廷樂師石II(頭上)");
     await choosePart("garment");
     await click(".costume-grid button:first-child");
     await click("#costume-choice button:has-text('穿戴')");
     const avatar=await modal.locator("#cp-avatar").boundingBox(),grid=await modal.locator(".costume-grid").boundingBox();
     assert.ok(grid.height>200&&avatar.width>80&&(avatar.x+avatar.width<=grid.x||avatar.y+avatar.height<=grid.y));
     assert.ok(await modal.evaluate(d=>d.scrollWidth<=d.clientWidth+1));
     await p.screenshot({path:resolve(root,"..","wardrobe-"+width+".png")});
     const [look,hats,robe]=await p.evaluate(()=>qa.fashionArt());
     assert.ok(look.head_top&&look.garment&&hats&&robe);
     await click("#costume-current button:has-text('附魔石')");
     for(const name of ["天籟頌者石II","樂之舞靈石II"]){
       await modal.locator("input").fill(name);
       assert.equal(await modal.locator(".costume-grid button").count(),1,name);
     }
     await click('[data-costume="天籟頌者／樂之舞靈石II(披肩)"]');
     assert.match(await modal.locator("#costume-choice").textContent(),/混聲烙印每級/);
     await click("#costume-current button:has-text('雙重石')");
     await click('.costume-grid button:first-child');
     await click("#costume-choice button:has-text('插入')");
     await p.screenshot({path:resolve(root,"..","outfit-"+width+".png")});
     await choosePart("head_top");
     await click("#costume-current button:has-text('卸下外觀')");
     const worn=await p.evaluate(()=>qa.outfit());
     assert.ok(worn.stones.double&&worn.stones.head_top&&!worn.outfit.head_top);
     assert.equal((await p.evaluate(()=>qa.shadowResult()))[1][1001253],3);
     await click("#costume-dialog [data-close]");
     await p.locator(".equip-center #cp-avatar").waitFor({timeout:3000});
 }
 if(process.argv.includes("--skill-ui")){
   p.setDefaultTimeout(6000);
   await p.setViewportSize({width:1280,height:810});
   await p.goto("http://localhost/wiki.html#cards/4593");
   const query=p.locator("#query"),results=p.locator("#results");
   await p.waitForSelector("#results a");
   await query.fill("屬性");
   const card=results.locator('a[href="#cards/300202"]');
   await card.evaluate(el=>el.scrollIntoView({block:"center"}));
   const position=()=>results.evaluate(el=>[el.scrollTop,window.scrollY]);
   const before=await position();
   assert.ok(before[0]>0);
   await card.click();
   await p.waitForSelector('#results .active[href="#cards/300202"]');
   assert.deepEqual(await position(),before);
   await card.click();
   await p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r()))));
   assert.deepEqual(await position(),before);
   assert.equal(await query.inputValue(),"屬性");
   await query.fill("波利");
   assert.equal((await position())[0],0);
   console.log("WIKI_SCROLL_OK",before);
   for(const width of [1280,390]){
     await p.setViewportSize({width,height:810});
     await open();
     await p.addStyleTag({content:"#splash{display:none!important}"});
     await p.evaluate(()=>qa.skillInit());
     if(width===1280){
       const art=await p.evaluate(()=>qa.spiritArt());
       console.log("SPIRIT_ART",JSON.stringify(art));
       for(const [body,[palettes,colors,heads]] of Object.entries(art)){
         assert.equal(palettes,7,body);
         assert.equal(colors,7,body);
         if(!body.startsWith("soul_"))assert.equal(heads,10,body);
       }
     }
     await p.locator('#charpanel [data-tab="talents"]').click();
     const action=key=>p.locator('[data-skill-action="'+key+'"]');
     const plus=action("knight:KN_BOWLINGBASH:1");
     await plus.evaluate(el=>el.scrollIntoView({block:"center",behavior:"instant"}));
     await p.evaluate(()=>Promise.all(document.getAnimations().filter(a=>Number.isFinite(a.effect.getTiming().iterations)).map(a=>a.finished.catch(()=>{}))));
     for(const button of [plus,plus,action("knight:KN_BOWLINGBASH:-1")]){
       const top=()=>button.evaluate(el=>el.getBoundingClientRect().top),y=await top();
       await button.click();
       await p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r()))));
       const after=await top();
       assert.ok(Math.abs(after-y)<=1,JSON.stringify({width,y,after}));
     }
     await action("reset:knight").click();
     assert.ok(await action("reset:knight").isDisabled());
     assert.ok(await action("reset:swordsman").isEnabled());
     await action("reset:swordsman").click();
     assert.ok(await action("reset:swordsman").isDisabled());
     console.log("SKILL_SCROLL_RESET_OK",width);
     const picker=p.locator(".job-picker");
     await picker.locator(".job-launch").click();
     assert.equal(await picker.locator('[data-job="swordsman"]').count(),0);
     await picker.getByRole("button",{name:"其他職階"}).click();
     assert.equal(await picker.locator('[data-job="swordsman"]').count(),1);
     await picker.getByRole("button",{name:"快速切換"}).click();
     await picker.getByRole("searchbox").fill("召喚師");
     const cat=picker.locator('[data-job="summoner"]');
     await cat.waitFor({timeout:5000});
     await picker.scrollIntoViewIfNeeded();
     await p.screenshot({path:"../souls-picker-"+width+".png"});
     assert.ok(await picker.evaluate(el=>el.scrollWidth<=el.clientWidth+1));
     await cat.click();
     await p.locator(".ro-jobs .job-apply").click();
     await p.evaluate(()=>qa.tree());
     await p.waitForFunction(()=>document.querySelector(".job-current")?.textContent.includes("召喚師"),null,{timeout:5000});
     console.log("SUMMONER_DIRECT_OK",width);
   }
   assert.deepEqual(errors,[]);
 }else if(process.argv.includes("--town-ui")){
   const init=async page=>{
     await page.goto("http://localhost/index.html");
     await page.waitForFunction(()=>!!window.qa);
     await page.addStyleTag({content:"#splash{display:none!important}"});
     await page.evaluate(()=>qa.shadowInit());
     await page.locator("#mvp-machine [data-close]").click({timeout:4000});
   };
   await init(p);
   assert.deepEqual(await p.evaluate(()=>qa.bossBars()),[[100],[99.99],[12],[42,12],[42],[0],[]]);
   console.log("BOSS_HUD_SYNC_OK",await p.evaluate(()=>window.bossSummary));
   await p.evaluate(()=>qa.towerOptions());
   const chosen=await p.evaluate(()=>{
     const select=[...document.querySelectorAll(".infinite-tower[open] select")].slice(0,5);
     for(const el of select){el.selectedIndex=el.options.length-1;el.onchange()}
     document.querySelector(".infinite-tower[open]").close();
     return select.map(el=>el.value);
   });
   assert.equal(chosen.length,5);
   assert.equal(await p.evaluate(()=>qa.towerSpeed()),3);
   await init(p);
   assert.equal(await p.evaluate(()=>qa.savedSpeed()),3);
   assert.deepEqual(await p.evaluate(()=>qa.towerOptions()),chosen);
   assert.equal(await p.locator(".infinite-tower[open]").count(),1);
   await p.evaluate(()=>document.querySelector(".infinite-tower[open]").close());
   console.log("TOWER_RELOAD_OK",chosen);
   const peer=await p.context().newPage();await peer.route("**/*",serve);await init(peer);
   await p.evaluate(()=>qa.peer("p1"));await peer.evaluate(()=>qa.peer("p2"));
   for(const [job,style] of [["abyss_chaser",null],["shadow_chaser",null],["shadow_chaser","dragon_knight"]]){
     await p.evaluate(([j,s])=>window.changeBody(j,s),[job,style]);
     await peer.waitForFunction(key=>window.remoteLook?.[0]===key,style||job,{timeout:4000});
   }
   console.log("TOWN_LOOK_OK");
   peer.once("dialog",d=>d.accept());
   await p.evaluate(()=>qaTrade());
   await p.locator("#sr-request").click({timeout:4000});
   for(const [from,to,kind,name] of [[p,peer,"shadow",await p.evaluate(()=>qaShadowName)],[peer,p,"material","黑炎龍"]]){
     await from.locator("#sr-gear").click({timeout:4000});
     await from.locator(".sv-transfer select").selectOption(kind);
     await from.locator(".sv-transfer input[type=search]").fill(name);
     await from.locator(".sv-transfer .results button").first().click({timeout:3000});
     if(kind==="material")await from.locator(".sv-transfer input[type=number]").fill("3");
     await from.locator(".sv-transfer footer .primary").click();
     await to.waitForFunction(s=>document.querySelector("#sr-peer-offer").textContent.includes(s),kind==="material"?name+" × 3":name,{timeout:3000});
   }
   console.log("TOWN_TRADE_OK");await peer.close();
   await init(p);await p.evaluate(()=>{qa.shadowMaterialsTest();qa.cardPanel()});
   const click=sel=>p.locator(sel).first().click({timeout:4000});
   await click('#charpanel .equip-slot[data-slot="weapon"]');
   for(const width of [1280,390]){
     await p.setViewportSize({width,height:844});
     const panel=p.locator("#cp-eq-cmp");
     assert.ok(await panel.evaluate(e=>e.scrollHeight<=e.clientHeight+1),"four short effects should fit");
     assert.equal(await panel.locator(".sv-socket").count(),4);
     assert.match(await panel.innerText(),/海盜之王卡片/);
     assert.match(await panel.innerText(),/無視武器體型修正/);
     assert.ok(await panel.evaluate(e=>e.scrollWidth<=e.clientWidth+1));
     await panel.screenshot({path:resolve(root,"..","cards-"+width+".png"),timeout:4000});
   }
   await click('#charpanel [data-tab="inv"]');await click('#cp-inv-filters [data-f="mats"]');
   assert.equal(await p.locator('#cp-inventory [data-ore]').first().getAttribute('data-ore'),'980099');
   await click('[data-ore="980099"]');
   assert.match(await p.locator('#cp-inv-detail').innerText(),/黑炎龍/);
   assert.deepEqual(errors,[]);console.log("CARD_PANEL_MATERIAL_OK");
 }else if(process.argv.includes("--wardrobe")){
   for(const width of [1280,390]){
     await p.setViewportSize({width,height:844});
     await open();
     await p.addStyleTag({content:"#splash{display:none!important}"});
     const click=sel=>p.locator(sel).first().click({timeout:5000});
     await p.evaluate(()=>qa.shadowInit());
     await click("#mvp-machine [data-close]");
     await p.evaluate(()=>{qa.shadowMaterialsTest();qa.shadowOpen()});
     await click('#charpanel [data-tab="equip"]');
     await click("#shadow-flip");
     await checkWardrobe(width,click);
     console.log("WARDROBE_OK",width);
   }
   assert.deepEqual(errors,[]);
 }else if(process.argv.includes("--payments")){
   await checkMineConversion();
   await open();
   await p.addStyleTag({content:"#splash{display:none!important}"});
   const lowUid=await p.evaluate(()=>qa.minePreview(9));
   await p.locator('#smith-tabs [data-mode="lt"]').click();
   await p.locator('#smith-list [data-uid="'+lowUid+'"]').click();
   await p.locator('#smith-detail select[aria-label="改造目標"]').selectOption("102126");
   assert.match(await p.locator("#smith-detail").innerText(),/需精煉至 \+10/);
   assert.ok(await p.locator("#smith-go").isDisabled());
   await open();
   const result=await p.evaluate(()=>qa.offline(3999,3,5));
   assert.ok(result.mealRuns>=12);
   console.log("MINE_GATE_AND_OFFLINE_TOKENS_OK",result.mealRuns);
   assert.deepEqual(errors,[]);
 }else if(process.argv.includes("--shadow")){
   p.on("dialog",d=>d.accept());
   for(const width of [1280,390]){
     await p.setViewportSize({width,height:844});
     await open();
     await p.addStyleTag({content:"#splash{display:none!important}"});
     const click=sel=>p.locator(sel).first().click({timeout:3000});
     await p.evaluate(()=>qa.shadowInit());
     console.log("COSTUME_STONES",await p.evaluate(()=>qa.costumeAudit()));
     await click('#mvp-machine [data-tab="other"]');
     for(const name of ["純淨聖潔手套","清澈光芒神盾","大師神盾"])await click('#mvp-machine button:has-text("'+name+'")');
     await click("#mvp-machine [data-close]");
     await p.evaluate(()=>qa.shadowNpc());
     for(const mode of ["refine","grade","lt","enchant","shadow","shadowEnchant"]){
       await click('#smith-tabs [data-mode="'+mode+'"]');
       await p.locator("#smith-query").fill("查無此物");
       assert.equal(await p.locator("#smith-list .cand").count(),0);
       await p.locator("#smith-query").fill("");
     }
     await p.locator("#smith-query").fill("不存在");
     assert.equal(await p.locator("#smith-list .cand").count(),0);
     await p.locator("#smith-query").fill("靈巧");
     await click('#smith-list .cand:has-text("靈巧")');
     await click("#smith-detail .enchant-slot button");
     await p.locator("#smith-detail .enchant-slot button").nth(1).click({timeout:3000});
     await click('#smith-tabs [data-mode="shadow"]');
     await click('#smith-list .cand:has-text("純淨")');
     await click("#smith-go");
     await click('#smith-detail button:has-text("高級鎚")');
     await click("#smith-close");
     await p.evaluate(()=>qa.shadowOpen());
     const tabs=p.locator("#cp-tab-equip .gear-switch");
     assert.deepEqual(await tabs.locator("button").allTextContents(),["一般裝備","影子與時裝","匯出圖片"]);
     assert.equal(await tabs.locator("svg").count(),0);
     const checkEquipmentTabs=async id=>{
       assert.equal(await tabs.locator('[aria-pressed="true"]').getAttribute("id"),id);
       assert.ok(await tabs.evaluate(group=>{
         const [a,b,exportRect]=Array.from(group.children,el=>el.getBoundingClientRect());
         const box=group.getBoundingClientRect(),panel=group.parentElement.getBoundingClientRect();
         return Math.abs(box.left+box.right-panel.left-panel.right)<3 &&
           Math.abs(a.width-b.width)<1 && a.top===b.top && a.height===b.height &&
           exportRect.top===a.top && exportRect.right<=box.right+1 &&
           getComputedStyle(group.querySelector('[aria-pressed="true"]')).color==="rgb(255, 255, 255)";
       }));
     };
     await checkEquipmentTabs("gear-front");
     assert.equal(await p.locator('#charpanel [data-tab="cos"]').count(),0);
     await click("#shadow-flip");
     await checkEquipmentTabs("shadow-flip");
     await click('#cp-eq-list button:has-text("純淨")');
     assert.equal(await p.locator("#cp-eq-cmp .shadow-enchants").count(),2);
     await click("#cp-eq-list .shadow-candidate button");
     await click('#cp-slots-right button:has-text("神盾")');
     await click('#cp-eq-list button:has-text("清澈")');
     assert.equal(await p.locator("#cp-eq-cmp .shadow-enchants").count(),2);
     await click("#cp-eq-list .shadow-candidate button");
     await p.screenshot({path:resolve(root,"..","shadow-"+width+".png")});
     const [picture]=await Promise.all([p.waitForEvent("download"),click("#gear-export")]);
     assert.match(picture.suggestedFilename(),/裝備一覽\.png$/);
     assert.equal(await picture.failure(),null);
     const [bag,stock,gear,res,mres,items]=await p.evaluate(()=>qa.shadowResult());
     assert.deepEqual([bag.clear,bag.dawn,bag.master,bag[23436],bag[23926],stock[1001253],gear.weapon.r,res,mres],[0,0,0,9,0,0,9,50,50]);
     assert.equal(items.find(x=>x.id===1270095).lines.filter(Boolean).length,2);
     await click("#gear-front");
     assert.equal(await p.locator("#gear-front").getAttribute("aria-pressed"),"true");
     assert.equal(await p.locator('#charpanel .equip-slot[data-slot="weapon"]').count(),1);
     assert.deepEqual(await p.locator("#charpanel .tab-btn[data-tab]:visible").allTextContents(),["裝備","背包","卡片","寵物","套組","狀態","職業"]);
     await p.evaluate(()=>qa.shadowMaterialsTest());
     await click('#charpanel [data-tab="inv"]');
     assert.doesNotMatch(await p.locator("#cp-inv-filters").innerText(),/海神之憤怒|增幅設計圖|參宿四靈魂/);
     await click('#cp-inv-filters [data-f="shadow"]');
     const shadowStack=p.locator('#cp-inventory button[aria-label$=" × 7"]').first();
     assert.equal(await shadowStack.innerText(),"7");
     await shadowStack.click();
     assert.match(await p.locator("#cp-inv-detail").innerText(),/持有 7 件/);
     assert.equal(await p.locator("#cp-inventory [data-ore]").count(),0);
     await click('#cp-inv-filters [data-f="mats"]');
     await p.locator("#cp-inventory img").evaluateAll(imgs=>Promise.all(imgs.map(img=>img.decode())));
     for(const [id,name] of [[23436,"忽克連影子精煉鎚"],[23926,"忽克連高級影子精煉鎚"],[1001256,"伊美樂心臟能量碎片"],[102018,"增幅設計圖"],[6423,"海神之憤怒"],[1001253,"影子附魔能源石"],[-2,"純淨號碼球"]]){
       await click('#cp-inventory [data-ore="'+id+'"]');
       assert.ok((await p.locator("#cp-inv-detail").innerText()).includes(name));
       await p.locator(".tip-item:visible").filter({hasText:name}).first().waitFor({timeout:2000});
     }
     assert.equal(await p.locator('#cp-inventory [data-ore="1270095"]').count(),0);
     await p.screenshot({path:resolve(root,"..","materials-"+width+".png")});
     await click('#charpanel [data-tab="equip"]');
     await click("#shadow-flip");
     assert.equal(await p.locator("#shadow-flip").getAttribute("aria-pressed"),"true");
     await checkWardrobe(width,click);
     console.log("SHADOW_OK",width);
   }
 }else if(process.argv.includes("--enchant")){
   for(const width of [1280,390]){
     await p.setViewportSize({width,height:844});
     await open();
     await p.addStyleTag({content:"#splash{display:none!important}"});
     const panes=await p.evaluate(()=>qa.affixDetails().map(html=>{
       const div=document.createElement("div");div.innerHTML=html;
       return [div.querySelectorAll(".wear-smith-affixes li").length,div.querySelectorAll(".wear-enchants:not(.wear-smith-affixes) li").length,div.textContent];
     }));
     for(const [i,[count,ordinary,text]] of panes.entries()){
       assert.equal(ordinary,3);
       assert.equal(count,i===2?0:3);
       if(i<2)assert.match(text,/鎧甲賦予火屬性/);
       assert.doesNotMatch(text,/鎧甲賦予水屬性/);
     }
     await p.goto("http://localhost/wiki.html#gear/450299");
     const summary=p.locator("article .affix-summary");
     await summary.waitFor({timeout:5000});
     assert.equal(await summary.locator("section").count(),2);
     assert.equal(await summary.locator("li").count(),32);
     assert.match(await summary.innerText(),/第 1、2 欄/);
     assert.doesNotMatch(await p.locator("article .effects").first().innerText(),/詞綴 1 ·/);
     assert.ok(await summary.evaluate(el=>el.scrollWidth<=el.clientWidth+1));
     await summary.screenshot({path:resolve(root,"..","affix-summary-"+width+".png")});
     await open();
     await p.addStyleTag({content:"#splash{display:none!important}"});
     const audit=await p.evaluate(()=>qa.enchantAudit());
     assert.equal(audit[0],1511);console.log("ENCHANT_LOADOUT",audit);
     assert.deepEqual(await p.evaluate(()=>qa.enchantTiming()),[3.2,2,30,10]);
     const uid=await p.evaluate(()=>qa.enchantPreview());
     await p.locator('#smith-tabs [data-mode="enchant"]').click({timeout:3000});
     await p.locator('#smith-list [data-uid="'+uid+'"]').click({timeout:3000});
     const rows=p.locator("#smith-detail .enchant-slot");
     assert.equal(await rows.count(),2);
     assert.ok(await rows.nth(1).locator("button").isDisabled());
     assert.match(await rows.first().innerText(),/參宿四靈魂 × 1/);
     await p.screenshot({path:resolve(root,"..","enchant-cost-"+width+".png")});
     await p.evaluate(()=>{window.originalRoll=Math.random;Math.random=()=>.99});
     for(const [label,expected,left] of [["附魔",[312438,null],3],["升級",[312439,null],2],["升級",[312439,null],1],["升級",[312440,null],0],["清除附魔",[],0]]){
       await rows.first().getByText(label==="清除附魔"?"免費清除這一槽":label,{exact:true}).click({timeout:3000});
       await p.locator("#npc-options").getByText("確認"+label,{exact:true}).click({timeout:3000});
       assert.deepEqual(await p.evaluate(()=>qa.enchantResult()),[expected,12,true,4005,"A",123,left]);
       if(left===1)assert.match(await rows.first().innerText(),/本次必成/);
       if(!left)assert.match(await rows.first().innerText(),/尚缺 1/);
     }
     await p.evaluate(()=>{Math.random=window.originalRoll});
     await open();
     await p.addStyleTag({content:"#splash{display:none!important}"});
     const armors=await p.evaluate(()=>qa.armorPreview());
     await p.locator('#smith-tabs [data-mode="enchant"]').click({timeout:3000});
     for(const [id,uid] of armors){
       await p.locator('#smith-list [data-uid="'+uid+'"]').click({timeout:3000});
       assert.deepEqual(await rows.evaluateAll(nodes=>nodes.map(n=>n.querySelectorAll("select option").length)),[12,6,6],String(id));
       if(id===450358){
         const tabs=p.locator("#smith-detail .tabs");
         await tabs.getByText("詞綴",{exact:true}).click({timeout:3000});
         assert.deepEqual(await rows.evaluateAll(ns=>ns.map(x=>x.querySelectorAll("option").length)),[19,17,13]);
         await rows.first().getByText("設定詞綴",{exact:true}).click({timeout:3000});
         await p.locator("#npc-options").getByText("確認設定詞綴",{exact:true}).click({timeout:3000});
         assert.deepEqual(await p.evaluate(()=>qa.affixSnapshot()),["extra.hp",null,null]);
         await tabs.getByText("附魔",{exact:true}).click({timeout:3000});
         assert.equal(await rows.first().locator("option").count(),12);
       }
     }
     await open();
     await p.addStyleTag({content:"#splash{display:none!important}"});
     const [oreUid,price]=await p.evaluate(()=>qa.armorPreview(true));
     await p.locator('#smith-list [data-uid="'+oreUid+'"]').click({timeout:3000});
     assert.ok(await p.locator("#smith-go").isDisabled());
     await p.locator("#smith-limit").fill("1");
     await p.locator("#smith-auto").click({timeout:3000});
     await p.locator("#npc-options").getByText("確認精煉",{exact:true}).click({timeout:3000});
     assert.deepEqual(await p.evaluate(()=>qa.oreResult()),[1,100000000-price,0,0]);
     assert.match(await p.locator("#smith-detail").innerText(),/自動補購 1 個/);
     await open();
     await p.addStyleTag({content:"#splash{display:none!important}"});
     const ringUid=await p.evaluate(()=>qa.ringPreview());
     await p.locator('#smith-tabs [data-mode="lt"]').click({timeout:3000});
     await p.locator('#smith-list [data-uid="'+ringUid+'"]').click({timeout:3000});
     await p.locator("#smith-go").click({timeout:3000});
     await p.locator("#npc-options").getByText("確認改造",{exact:true}).click({timeout:3000});
     assert.deepEqual(await p.evaluate(()=>qa.ringResult()),[490452,27322,true,1,123]);
     console.log("ENCHANT_OK",width,armors.length,"AUTO_ORE",price,"MOROCC_LT_OK");
   }
 }else if(process.argv.includes("--bow-preview")){
   for(const width of [1280,390]){
     await p.setViewportSize({width,height:844});
     await open();
     await p.addStyleTag({content:"#splash{display:none!important}"});
     await verifyBow();
   }
 }else if(process.argv.includes("--loot")){
   await verifyLootPanel();
   assert.deepEqual(errors,[]);
 }else if(process.argv.includes("--cloud-offline")){
   // Two isolated storage areas share only a revision-checked mock of the save endpoint.
   const second=await browser.newPage({locale:"zh-TW"});
   second.on("pageerror",e=>errors.push(e.message));
   await second.route("**/*",serve);
   let row,claims=0;
   const api=async route=>{
     const req=route.request(),url=new URL(req.url());
     const headers={"access-control-allow-origin":"*","access-control-allow-headers":"*","access-control-allow-methods":"GET, PATCH, POST, OPTIONS"};
     const reply=json=>route.fulfill({headers,json});
     if(req.method()==="OPTIONS")return route.fulfill({status:204,headers});
     if(url.pathname==="/auth/v1/token")return reply({user:{id:"qa",email:"tester@players.survivor.invalid"},access_token:"qa",refresh_token:"qa",expires_in:3600});
     if(url.pathname!=="/rest/v1/survivor_saves")return route.abort();
     if(req.method()==="GET")return reply(row?[url.searchParams.get("select").includes("payload")?row:{...row,payload:undefined}]:[]);
     if(row&&url.searchParams.get("revision")!=="eq."+row.revision)return reply([]);
     const body=req.postDataJSON();
     row={revision:body.revision??1,payload:body.payload,updated_at:new Date().toISOString()};
     if(JSON.parse(body.payload.data["survivor-solo.account.v1"]).offline?.pending)claims++;
     return reply([{...row,payload:undefined}]);
   };
   async function login(page){
     await page.route("https://*.supabase.co/**",api);
     await page.route("http://localhost/gate/status",route=>route.fulfill({json:{user:"qa",admin:false,expires:Date.now()+30*86400000}}));
     const config=JSON.parse(readFileSync(resolve(root,"build/main-B5fPZH1M.js"),"utf8")
       .match(/const survivorCloudConfig=(\{[^;]+\});/)[1]);
     await page.addInitScript(key=>{
       if(!localStorage.getItem(key))localStorage.setItem(key,JSON.stringify({id:"qa",login:"qa",email:"tester@players.survivor.invalid",access:"qa",refresh:"qa",expires:Date.now()+3600000}));
     },"survivor-cloud.session."+new URL(config.url).host);
     await page.goto("http://localhost/index.html");
     await page.waitForFunction(()=>!!window.qa);
   }
   await login(p);
   await p.waitForFunction(()=>document.getElementById("cloud-open").textContent.includes("已同步"));
   const a=await p.evaluate(()=>qa.offline(40,3,5,true));
   await p.waitForFunction(()=>document.querySelector("#solo-offline")?.innerText.includes("雲端已同步"));
   const start=JSON.parse(row.payload.data["survivor-solo.account.v1"]).offline;
   assert.equal(start.start,a.start);assert.equal(start.token,a.token);
   await login(second);
   await second.waitForFunction(()=>window.qa?.synced()&&qa.offlineInfo().start);
   const b=await second.evaluate(()=>qa.offlineInfo());
   assert.equal(b.start,a.start);assert.equal(b.token,a.token);
   assert.ok(await second.evaluate(()=>qa.resumeOffline()));
   const revision=row.revision;
   await second.clock.setFixedTime(new Date(start.start+86400000));
   await second.waitForFunction(()=>document.querySelector("#solo-offline h4")?.textContent.includes("432 場"));
   const preview=await second.locator("#solo-offline .retained").innerText();
   assert.equal(row.revision,revision);
   assert.equal(claims,0);
   assert.equal((await second.evaluate(()=>qa.offlineInfo())).runs,0);
   await second.locator("#solo-offline button").click();
   await second.waitForFunction(()=>document.querySelector("#solo-offline h3")?.textContent.includes("已領取 432"));
   assert.match(await second.locator("#solo-offline").innerText(),/領取結果已寫入雲端/);
   assert.equal(await second.locator("#solo-offline .retained").innerText(),preview);
   assert.equal(row.revision,revision+1);
   assert.equal(claims,1);
   const claimed=await second.evaluate(()=>qa.offlineInfo());
   assert.equal(claimed.runs,432);assert.equal(claimed.capsules,432);
   await assert.rejects(p.evaluate(()=>qa.claimDay()),/無法確認雲端/);
   assert.equal((await p.evaluate(()=>qa.offlineInfo())).runs,0);
   // Automatic restore must apply in place after a single navigation.
   await p.addInitScript(()=>sessionStorage.setItem("reloadProbe",String(Number(sessionStorage.getItem("reloadProbe"))+1)));
   await p.reload();
   await p.waitForFunction(()=>sessionStorage.getItem("reloadProbe")==="1"&&window.qa?.synced()&&qa.offlineInfo().runs===432);
   assert.deepEqual(await p.evaluate(()=>qa.offlineInfo()),claimed);
   assert.equal(await p.evaluate(()=>qa.resumeOffline()),false);
   assert.equal(claims,1);
   assert.deepEqual(errors,[]);
   console.log("Cross-device start, 432 runs in one upload, stale claim rejected, original device restored");
 }else if(process.argv.includes("--grade")){
   await checkCapeGrading();
 }else if(process.argv.includes("--offline")){
   await open();
   await p.evaluate(()=>qa.berserkNotice(true));
   const notice=p.locator(".solo-berserk-notice");
   assert.ok(await notice.isVisible());
   assert.match(await notice.textContent(),/狂怒之槍生效中，無法施放技能，只能普攻/);
   await p.evaluate(()=>qa.berserkNotice(false));
   assert.equal(await notice.count(),0);
   console.log("BERSERK_NOTICE_OK");
   for(const width of [1280,390]){
     await p.setViewportSize({width,height:844});
     await p.addStyleTag({content:"#splash{display:none!important}"});
     assert.equal(await p.evaluate(()=>qa.raidGuide()),"副本引導員");
     const select=p.locator("#stg-level"),search=p.locator("#stg-search"),results=p.locator("#stg-list .stg-match");
     assert.equal(await select.inputValue(),"raid");
     assert.ok(await select.isHidden());
     await p.locator("#stg-exchange").click({timeout:3000});
     const dialog=p.locator("#raid-exchange");
     await dialog.locator("section select").first().selectOption("5");
     await dialog.locator("label>select").last().selectOption("4648");
     await dialog.locator("[data-commit]").click();
     assert.deepEqual(await p.evaluate(()=>qa.raidBalance()),[5,0]);
     await dialog.locator("[data-commit]").click();
     assert.deepEqual(await p.evaluate(()=>qa.raidBalance()),[0,1]);
     await dialog.locator("button").first().click();
     assert.equal(await results.count(),6);
     for(const [i,n] of [10,11,11,13,15,7].entries()){
       await results.nth(i).click({timeout:3000});
       assert.equal(await p.locator("#stg-detail .stg-boss.mvp").count(),n);
     }
     await search.fill("參宿四靈魂");
     assert.equal(await results.count(),1);
     assert.equal(await p.locator("#stg-detail .stg-boss.mvp").count(),10);
     await p.locator("#stg-go").click({timeout:3000});
     assert.equal(await p.locator("#solo-expedition-source").getAttribute("data-raid",{timeout:3000}),"1");
     assert.equal(await p.locator("#solo-expedition-final").inputValue(),"raid_20994");
     assert.ok(await p.locator("#solo-expedition-final").isDisabled());
     await p.evaluate(()=>qa.captain());
     assert.equal(await select.inputValue(),"all");
     assert.ok(await select.isVisible());
     console.log("RAID_MENU_OK",width);
     await open();
     await p.addStyleTag({content:"#splash{display:none!important}"});
     assert.equal(await p.evaluate(()=>qa.raidGuide(true)),"高難地圖引導員");
     assert.equal(await select.inputValue(),"hard");
     const hardMaps=()=>results.evaluateAll(rows=>rows.map(r=>r.dataset.map).sort());
     assert.deepEqual(await hardMaps(),["bl_depth2","jor_tmple1","jor_tmple2","mjo_wst01"]);
     await p.locator('#stg-list [data-map="bl_depth2"]').click();
     assert.match(await p.locator("#stg-detail").innerText(),/次元武器/);
     assert.equal(await p.locator('#stg-detail .stg-mob[data-loot-map="bl_depth2"]').count(),10);
     await p.locator("#stg-hard-tabs").getByRole("button",{name:"99.99% 次元進階",exact:true}).click();
     assert.deepEqual(await hardMaps(),Array.from({length:10},(_,i)=>"bio_adv_"+(51+i)));
     await p.locator("#stg-hard-tabs").getByRole("button",{name:"99% 減傷",exact:true}).click();
     assert.deepEqual(await hardMaps(),["ch1_gfn01","ch1_gfn03","ch1zero1","ch1zero2","ch1zero3","ch1zero4","cmd_bhole","deadroot","hem_dun02","hem_fild","moc_akhet","mu_dun01","mu_dun02","mu_fild01","mu_fild02","mu_fild03","nif_dun01","nif_fild03","rgs_dun1","shadow_only","uknw_ruin2"]);
     await p.locator('#stg-list [data-map="shadow_only"]').click();
     assert.match(await p.locator("#stg-detail").innerText(),/能源石/);
     assert.doesNotMatch(await p.locator("#stg-detail").innerText(),/侵蝕武器/);
     assert.match(await p.locator("#stg-detail").innerText(),/不分品質/);
     const shadowMobs=p.locator('#stg-detail .stg-mob[data-loot-map="shadow_only"]');
     assert.equal(await shadowMobs.count(),8);
     for(const mob of await shadowMobs.all()){
       await mob.dispatchEvent("mouseover");
       assert.doesNotMatch(await p.locator("#skill-tip").innerText(),/侵蝕/);
       await mob.dispatchEvent("mouseout");
     }
     assert.equal(await p.locator('#stg-detail [data-map-drop^="e"]').count(),0);
     assert.match(await p.locator("#stg-detail").innerText(),/全怪物減傷 99%/);
     await p.locator('#stg-list [data-map="moc_akhet"]').click();
     const detail=await p.locator("#stg-detail").innerText();
     assert.match(detail,/全怪物減傷 99%/);
     assert.match(detail,/靈魂引渡者/);
     assert.doesNotMatch(detail,/侵蝕武器/);
     for(let id=300561;id<=300565;id++)assert.equal(await p.locator('#stg-detail [data-map-drop="c'+id+'"]').count(),1);
     await p.locator('#stg-list [data-map="rgs_dun1"]').click();
     const ch2Detail=await p.locator("#stg-detail").innerText();
     assert.match(ch2Detail,/99[.]9%/);
     assert.match(ch2Detail,/金魚草幻象/);
     assert.match(ch2Detail,/菲奧斯/);
     await p.locator("#stg-go").click({timeout:3000});
     const ch2Boss=p.locator("#solo-expedition-final");
     for(const id of ["ch2_antirrhinum2","ch2_feeos"]){
       // qa.raidGuide mounts the selectors without opening the NPC dialogue.
       assert.ok(await ch2Boss.isEnabled());
       await ch2Boss.selectOption(id,{force:true,timeout:3000});
       const card=id==="ch2_feeos"?300782:300783;
       assert.equal(await p.locator('#npc-text [data-map-drop="c'+card+'"]').count(),1);
       assert.equal(await ch2Boss.inputValue(),id);
     }
     await p.evaluate(()=>qa.captain());
     await open();
     await p.addStyleTag({content:"#splash{display:none!important}"});
     await p.evaluate(()=>qa.raidGuide(true));
     await p.locator("#stg-hard-tabs").getByRole("button",{name:"99% 減傷",exact:true}).click();
     await search.fill("靈魂引渡者卡片");
     assert.deepEqual(await hardMaps(),["moc_akhet"]);
     await search.fill("被侵蝕的弓");
     assert.deepEqual(await hardMaps(),["ch1zero1","ch1zero3"]);
     await p.locator("#stg-hard-tabs button").first().click();
     assert.deepEqual(await hardMaps(),["bl_depth2","jor_tmple1","jor_tmple2","mjo_wst01"]);
     for(const text of await results.locator("b").allTextContents())assert.match(text,/ · Lv\.\d+$/);
     await search.fill("耶爾圖斯執行官");
     assert.equal(await results.count(),1);
     assert.match(await p.locator("#stg-detail").innerText(),/全怪物減傷 90%/);
     await p.locator("#stg-go").click({timeout:3000});
     assert.equal(await p.locator("#solo-expedition-source").inputValue({timeout:3000}),"jor_tmple2");
     await p.evaluate(()=>qa.captain());
     await search.fill("耶爾圖斯執行官");
     assert.equal(await results.count(),0);
     console.log("HARD_MENU_OK",width);
     await open();
   }
   assert.deepEqual(await p.evaluate(()=>qa.cleanupRun()),[null,0,null,1]);
   await p.addStyleTag({content:"#splash{display:none!important}"});
   assert.deepEqual(await p.evaluate(()=>qa.wizardOptions()),[4,4,2,2,4]);
   console.log("CLIMAX_MENU_OK");
   await checkCapeGrading();
   await open();
   await p.addStyleTag({content:"#splash{display:none!important}"});
   await verifyBow();
   await checkMineConversion();
   await open();
   await p.evaluate(()=>qa.start("swordsman"));
   await click("轉為騎士");await click("確認轉職");
   const pointsFor=async key=>p.locator('[data-skill-group="'+key+'"] summary').first().textContent({timeout:3500});
   const bash=p.locator('[data-skill-key="SM_BASH"] button').last();
   const spear=p.locator('[data-skill-key="KN_SPEARMASTERY"] button').last();
   await open();await p.evaluate(()=>qa.tree());
   assert.match(await pointsFor("swordsman"),/剩餘 49 點/);
   assert.match(await pointsFor("knight"),/剩餘 0 點/);
   assert.ok(await bash.isEnabled()&&await spear.isDisabled());
   await bash.evaluate(el=>el.click());
   await open();await p.evaluate(()=>qa.tree());
   assert.match(await pointsFor("swordsman"),/剩餘 48 點/);
   assert.ok(await spear.isDisabled());
   assert.equal(await select("swordsman"),true);
   assert.equal(await select("knight"),true);
   await open();await p.evaluate(()=>qa.tree());
   assert.match(await pointsFor("swordsman"),/剩餘 48 點/);
   assert.match(await pointsFor("knight"),/剩餘 0 點/);
   console.log("PROMOTION_POINTS_UI_OK");
   await open();
   // setup() replaces the native boot sequence, so dismiss its splash here.
   await p.addStyleTag({content:"#splash{display:none!important}"});
   await p.evaluate(()=>qa.socketPreview());
   for(const [width,height] of [[1161,912],[390,730],[844,390]]){
     await p.setViewportSize({width,height});
     const body=p.locator("#cp-sock-body"),done=p.locator("#cp-sock-done");
     await body.waitFor({timeout:3500});
     await body.evaluate((el,wide)=>{
       if(wide)el.closest("#cp-sock").style.setProperty("--ui","1.22");
       else el.closest("#cp-sock").style.removeProperty("--ui");
       el.scrollTop=0;
     },width===1161);
     await body.hover({timeout:4000});
     const box=await body.boundingBox();
     console.log("SOCKET_BOUNDS",width,box,await body.evaluate(el=>[el.clientHeight,el.scrollHeight,el.querySelectorAll(".sock-card").length]));
     await p.mouse.move(box.x+box.width*.5,box.y+box.height*.5);
     if(width===390){
       const touch=await p.context().newCDPSession(p);
       const swipe=(type,y)=>touch.send("Input.dispatchTouchEvent",{type,touchPoints:y?[{x:box.x+box.width*.5,y:box.y+y*box.height}]:[]});
       await swipe("touchStart",.8);
       for(const y of [.7,.55,.4,.25])await swipe("touchMove",y);
       await swipe("touchEnd");
       await touch.detach();
     }else await p.mouse.wheel(0,10000);
     await p.waitForFunction(()=>document.querySelector("#cp-sock-body").scrollTop>0,null,{timeout:2500});
     const check=await body.evaluate(el=>{
       el.scrollTop=el.scrollHeight;
       const rect=n=>n.getBoundingClientRect(),last=rect(el.querySelector(".sock-card:last-child")),frame=rect(el.parentNode);
       return [frame.top>=-1,frame.bottom<=innerHeight+1,last.bottom<=rect(el).bottom+1,el.scrollWidth<=el.clientWidth+1,el.querySelectorAll(".sock-card").length>1];
     });
     console.log("SOCKET_SCROLL",width,check);
     assert.ok(check.every(Boolean));
     assert.ok(await done.isVisible());
   }
   await p.locator("#cp-sock-done").click({timeout:3500});
   assert.ok(await p.locator("#cp-sock").isHidden());
   for(const width of [1161,390]){
     await p.setViewportSize({width,height:730});
     await p.goto("http://localhost/wiki.html#gear/480312");
     await p.waitForSelector("article .effects",{timeout:4000});
     const article=p.locator("article");
     assert.deepEqual(await article.locator(".grade").allTextContents(),["D 階","C 階","B 階","A 階"]);
     assert.match(await article.innerText(),/套裝效果/);
     assert.match(await article.innerText(),/精煉加成/);
     assert.ok(await article.evaluate(e=>e.scrollWidth<=e.clientWidth+1));
     const checks=await p.evaluate(()=>{
       const r=Object.values(db.gear).find(g=>g.name==="豔陽沙礫斗篷-LT");
       const html=itemEffects(r.desc);
       return [html.includes("皇家禁衛隊系列限定"),html.includes("基因學者系列限定"),document.querySelectorAll(".rule b").length>=10];
     });
     assert.ok(checks.every(Boolean));
     await p.goto("http://localhost/wiki.html#shadow/8100014");
     await p.waitForSelector("article .effects",{timeout:4000});
     assert.match(await article.innerText(),/C.RATE \+2/);
     const ids=await p.locator("#results a").evaluateAll(rows=>rows.map(a=>a.hash.split("/").pop()));
     assert.deepEqual(ids.sort(),Object.keys(data("shadow")).sort());
     await p.locator("#query").fill("螺旋連盾");
     assert.equal(await p.locator("#results a").count(),2);
     assert.ok(await article.evaluate(e=>e.scrollWidth<=e.clientWidth+1));
     console.log("WIKI_GEAR_OK",width);
   }
   await p.setViewportSize({width:1280,height:720});
   await open();
   await p.evaluate(()=>qa.gradePreview());
   for(const width of [1280,390]){
     await p.setViewportSize({width,height:844});
     const labels=await p.evaluate(()=>[...document.querySelectorAll("#charpanel .equip-slot .gear-grade")].map(el=>[el.textContent,el.offsetWidth>0&&el.getBoundingClientRect().right<=el.closest(".equip-slot").getBoundingClientRect().right]));
     assert.equal(await p.locator("#cp-gs,#stg-gs,#charpanel .gs,#charpanel .slot-gs,#charpanel [data-s=gs]").count(),0);
     assert.doesNotMatch(await p.locator("#charpanel").innerText(),/裝備分數|Gearscore|\bGS\b/i);
     console.log("GRADE_UI",width,labels);
     assert.deepEqual(labels,[["A 階",true],["B 階",true]]);
     assert.equal(await p.locator("#cp-eq-current .gear-grade").textContent(),"B 階");
     assert.deepEqual((await p.locator("#cp-eq-list .gear-grade").allTextContents()).sort(),["C 階","D 階"]);
   }
   await p.setViewportSize({width:1280,height:720});
   await open();
   const [plain,boosted,removed]=await p.evaluate(()=>[false,true,false].map(v=>qa.traitPreview(v)));
   console.log("TRAIT_PANEL",plain,boosted);
   assert.deepEqual(removed,plain);
   assert.equal(boosted[0],6);
   assert.equal(boosted[2],plain[2]+5);
   assert.equal(boosted[3],plain[3]);
   assert.equal(boosted[1],"100 +"+(boosted[2]-100));
   assert.ok(boosted[4].includes("合計 "+boosted[2]));
   const [empty,pair,triple,duplicate]=await p.evaluate(()=>[[null,null,null],[27161,4577,null],[27161,4577,27381],[27161,27161,27381]].map(v=>qa.traitPreview(v)));
   for(const [row,spl,rate] of [[pair,10,30],[triple,20,60],[duplicate,15,45]]){
     assert.equal(row[2]-empty[2],spl);
     assert.equal(row[1],"100 +"+(row[2]-100));
     assert.equal(row[5]-empty[5],rate);
   }
   console.log("STONE_PANEL_OK",pair[1],triple[1]);
   await verifyLootPanel();
   for(const args of [[3999,1,4],[3999,2,4],[3999,3,4],[3999,3,3],[3999,3,5],[3999,3,-1]]){
     await open();
     const result=await p.evaluate(args=>qa.offline(...args),args);
     console.log("OFFLINE",...args,JSON.stringify(result));
     assert.equal(result.count+result.remaining,144*args[1]);
     if(args[2]===5){
       const wiki=JSON.parse(readFileSync(resolve(root,"wiki.html"),"utf8").split('id="data">')[1].split("</script>")[0]);
       const mvps=new Set(Object.values(wiki.maps).flatMap(m=>m.finals.filter(t=>t.kind==="mvp").map(t=>t.id)));
       assert.equal(result.bossCount,mvps.size);
       assert.equal(result.guarantees,[...mvps].filter(k=>wiki.mobs[k].drops.some(d=>d.type==="cards")).length);
     }
     if(args[2]===4){
       await open();
       await p.setViewportSize({width:390,height:730});
       assert.equal(await p.evaluate(()=>qa.offlineReplay()),3);
       assert.ok(await p.evaluate(()=>qa.resumeOffline()));
       await p.waitForSelector("#solo-offline .retained div",{timeout:5000});
       const preview=await p.locator("#solo-offline .retained").innerText();
       await p.locator("#solo-offline button").click({timeout:3000});
       await p.waitForFunction(()=>document.querySelector("#solo-offline h3").innerText.includes("已領取"),null,{timeout:5000});
       assert.match(await p.locator("#solo-offline output").innerText(),/Base EXP.*Job EXP[\s\S]*Zeny[\s\S]*代幣/);
       assert.ok(await p.locator("#solo-offline .retained div").count());
       assert.equal(await p.locator("#solo-offline .retained").innerText(),preview);
     }
   }
   assert.deepEqual(errors,[]);
 }else if(process.argv.includes("--map-levels")){
   for(const size of [{width:1200,height:780},{width:390,height:730}]){
     await p.setViewportSize(size);
     await open();
     await p.addStyleTag({content:"#splash{display:none!important}"});
     await p.evaluate(()=>qa.captain());
     const select=p.locator("#stg-level");
     const options=await select.evaluate(e=>[...e.options].map(o=>[o.value,Number(o.text.match(/(\d+) 張/)[1])]));
     assert.equal(options.filter(([k])=>k.startsWith("allLv")).reduce((sum,[,n])=>sum+n,0),options[0][1]);
     for(const [key] of options){
       await select.selectOption(key,{timeout:2500});
       assert.equal(await p.locator("#stg-list .sel").count(),1);
       if(key.startsWith("mvp"))assert.ok(await p.locator("#stg-detail .mvp").count());
     }
     await select.selectOption("all");
     const search=p.locator("#stg-search"),results=p.locator("#stg-list .stg-match");
     assert.ok(await p.locator("#solo-movement option[value=hunt]").count());
     await select.selectOption("raid");
     assert.equal(await results.count(),6);
     for(const [i,n] of [10,11,11,13,15,7].entries()){
       await results.nth(i).click({timeout:3000});
       assert.equal(await p.locator("#stg-detail .stg-boss.mvp").count(),n);
     }
     await search.fill("參宿四靈魂");
     assert.equal(await results.count(),1);
     assert.equal(await p.locator("#stg-detail .stg-boss.mvp").count(),10);
     await p.locator("#stg-go").click({timeout:3000});
     assert.equal(await p.locator("#solo-expedition-source").getAttribute("data-raid",{timeout:3000}),"1");
     assert.equal(await p.locator("#solo-expedition-final").inputValue(),"raid_20994");
     assert.ok(await p.locator("#solo-expedition-final").isDisabled());
     await p.evaluate(()=>qa.captain());
     await select.selectOption("all");
     for(const [name,id,maps] of [
       ["耶夢加得聖地守護者卡片",300465,["jor_maze","jor_root1","jor_root2"]],
       ["腳貝貝卡片",300506,["jor_raise1"]],["貝雷波利卡片",300507,["jor_raise1"]],
       ["被改造的高級蠕蟲卡片",300379,["jor_ab01"]]
     ]){
       await search.fill(name);
       assert.deepEqual((await results.evaluateAll(rows=>rows.map(row=>row.dataset.map))).sort(),maps);
       for(const map of maps){
         await p.locator('#stg-list [data-map="'+map+'"]').click({timeout:3000});
         const icon=p.locator('#stg-detail [data-map-drop="c'+id+'"]');
         assert.equal(await icon.getAttribute("aria-label",{timeout:2500}),name);
       }
     }
     await search.fill("可波卡片");
     assert.deepEqual((await results.evaluateAll(rows=>rows.map(row=>row.dataset.map))).sort(),["jor_back5","jor_back6"]);
     for(const [map,shoe] of [["jor_back5",300457],["jor_back6",300458]]){
       await p.locator('#stg-list [data-map="'+map+'"]').click({timeout:3000});
       for(const id of [300455,shoe])assert.equal(await p.locator('#stg-detail [data-map-drop="c'+id+'"]').count(),1);
     }
     await search.fill("不存在的魔物ZZ");
     assert.equal(await results.count(),0);
     assert.ok(await p.locator("#stg-go").isDisabled());
     await search.fill("  黃金蟲  ");
     assert.ok(await results.count());
     await search.fill("黃金蟲卡片");
     assert.match(await results.first().innerText(),/掉落 黃金蟲卡片/);
     const gear=await p.locator("#stg-detail [data-map-drop^=e]").first().getAttribute("aria-label",{timeout:2000});
     const origin=await results.first().getAttribute("data-map");
     await search.fill(gear);
     assert.ok((await results.evaluateAll(rows=>rows.map(row=>row.dataset.map))).includes(origin));
     await search.fill("mvp轉蛋");
     assert.equal(await results.count(),options.find(([k])=>k==="mvp")[1]);
     const regularMvpMaps=await results.evaluateAll(rows=>rows.map(r=>r.dataset.map));
     const last=results.last();
     const mapId=await last.getAttribute("data-map");
     await last.click({timeout:3000});
     assert.equal(await p.locator("#stg-list .sel").getAttribute("data-map"),mapId);
     const box=await search.boundingBox();
     assert.ok(box&&box.x>=0&&box.x+box.width<=size.width+1,JSON.stringify(box));
     await p.locator("#stg-go").click({timeout:3000});
     assert.equal(await p.locator("#solo-expedition-source").inputValue({timeout:2000}),mapId);
     assert.match(await p.locator("#solo-expedition-final option:checked").innerText(),/MVP/);
     await p.evaluate(()=>qa.captain());
     assert.equal(await search.inputValue(),"");
     await search.fill("波利");
     assert.ok(await results.count());
     await search.fill("");
     assert.equal(await results.count(),0);
     const rect=await select.boundingBox();
     assert.ok(rect&&rect.x>=0&&rect.x+rect.width<=size.width+1,JSON.stringify(rect));
     await select.selectOption("allLv.1–20");
     await p.locator("#stg-go").click({timeout:3000});
     const level=await p.locator(".solo-atlas small").textContent({timeout:1500});
     assert.ok(Number(level.match(/Lv[.](\d+)/)[1])<=20);
     await p.goto("http://localhost/wiki.html#maps");
     await p.locator("#filter").selectOption({label:"Lv.1–20"},{timeout:3000});
     assert.equal(await p.locator("#results a").count(),options.find(([key])=>key==="allLv.1–20")[1]);
     await p.locator("#filter").selectOption({label:"有 MVP"});
     // Wiki includes raid routes and hard maps, which have separate town guides.
     const wikiMvp=await p.locator("#results a").evaluateAll(rows=>rows.map(a=>a.hash.split("/").pop()));
     const routes=JSON.parse(readFileSync(new URL("./survivor-raids.json",import.meta.url))).routes;
     const locations=JSON.parse(readFileSync(new URL("./survivor-mvp-locations.json",import.meta.url)));
     const hard=Object.entries(JSON.parse(readFileSync(new URL("./survivor-areas.json",import.meta.url))))
       .filter(([id,a])=>a.hard&&locations[id]?.length).map(([id])=>id);
     for(const route of routes)assert.ok(wikiMvp.includes("raid-"+route.sourceId));
     const maps=wikiMvp.filter(k=>!k.startsWith("raid-")).map(k=>k.slice(k.indexOf("-")+1));
     assert.deepEqual(maps.sort(),[...regularMvpMaps,...hard].sort());
     await p.goto("http://localhost/wiki.html#mobs/golden_thief_bug");
     await p.waitForFunction(()=>document.querySelector("#earned")?.textContent.includes("已含遠征倍率"),null,{timeout:3000});
     assert.match(await p.locator("article").innerText(),/MVP 轉蛋/);
     await p.goto("http://localhost/wiki.html#guide/tower");
     await p.locator("article details summary").first().waitFor({timeout:3000});
     const floors=await p.locator("article details p a").evaluateAll(as=>as.map(a=>a.hash.split("/").pop()));
     assert.equal(floors.length,701);
     assert.equal(floors[4],"orc_hero");
     assert.equal(floors[147],"ch2_antirrhinum2");
     assert.equal(floors[700],"guide_of_dead");
     await p.goto("http://localhost/wiki.html#mobs/guide_of_dead");
     await p.locator("article").getByText(/線性估算/).first().waitFor({timeout:3000});
     assert.match(await p.locator("article").innerText(),/1050 \/ 832/);
     console.log("MAP_LEVEL_OK",size.width,options);
   }
   assert.deepEqual(errors,[]);
 }else if(process.argv.includes("--map-drops")){
   await open();
   await p.addStyleTag({content:"#splash{display:none!important}"});
   console.log("MAP_DROP_DETAILS",await p.evaluate(()=>qa.mapDrops()));
   for(const size of [{width:1200,height:780},{width:390,height:730}]){
     await p.setViewportSize(size);
     for(const b of await p.locator("#qa-map-drops button").all()){
       await b.hover({timeout:4000});
       const tip=p.locator("#map-drop-tip");await tip.waitFor({state:"visible",timeout:1500});
       assert.ok((await tip.innerText()).includes(await b.getAttribute("aria-label")));
       const rect=await tip.boundingBox();
       assert.ok(rect.x>=0&&rect.y>=0&&rect.x+rect.width<=size.width&&rect.y+rect.height<=size.height,JSON.stringify(rect));
       await p.keyboard.press("Escape");assert.ok(await tip.isHidden());
     }
   }
   assert.deepEqual(errors,[]);
   console.log("MAP_DROP_HOVER_OK");
 }else if(process.argv.includes("--dodge")){
   await open();
   const edgeCases=[
     ["phreeoni",1159,"WZ_HEAVENDRIVE",[[79,79,5],[80,79,0],[-80,-80,5],[-81,-80,0]]],
     ["fallingbishop",1871,"CR_GRANDCROSS",[[0,0,1],[0,64,0],[79,0,1],[80,0,0],[-64,-144,1],[-64,144,0]]],
     ["incantation_samurai",1492,"KN_BRANDISHSPEAR",[[79,79,1],[80,0,0],[-81,0,0],[0,-81,0]]],
     ["detale",1719,"NPC_FIREBREATH",[[367,111,1],[368,0,0],[-81,0,0],[0,-113,0]]]
   ];
   for(const [id,mid,key,points] of edgeCases)for(const [x,y,count] of points){
     const out=await p.evaluate(args=>qa.boundary(...args),[id,mid,key,x,y]);
     console.log("MVP_BOUNDARY",key,x,y,out);
     assert.equal(out.hits,count);
     assert.equal(out.loss>0,count>0);
     assert.equal(out.moved,0);
   }

   for(const mode of ["still","smart"]){
     const result=await p.evaluate(mode=>qa.dodge(mode),mode);
     console.log("DRAKE_DODGE",mode,result);
     assert.equal(result.count,1);
     if(mode==="smart")assert.ok(result.moved>32&&!result.hits.length);
     else assert.ok(result.moved<1&&Math.abs(result.hits[0]-3)<.04);
   }
   assert.deepEqual(errors,[]);
 }else if(process.argv.includes("--hud")){
   await open();
   console.log("UPGRADE_SETTINGS_OK",await p.evaluate(()=>qa.upgrades()));
   console.log("ALL_HOVER",await p.evaluate(()=>qa.allTips()));
   await p.evaluate(()=>qa.hud());
   for(const [selector,expected] of [["#skillbar [data-skill]",/1200% × 2/],["#buffs [data-buff]",/反擊剩餘 2 次/]]){
     await p.addStyleTag({content:"#splash{display:none!important}"});await p.locator(selector).hover({timeout:3000});
     const tip=p.locator("#skill-tip");
     assert.equal(await tip.isVisible(),true);
     const text=await tip.innerText();
     console.log("BATTLE_HOVER",text);
     assert.match(text,expected);
   }
   assert.deepEqual(errors,[]);
 }else if(process.argv.includes("--copy")){
   await open();
   for(const advanced of [false,true]){
     await p.evaluate(a=>qa.copies(a),advanced);
     console.log("COPY_PANEL",await p.locator(".ro-copy-skills select").evaluateAll(nodes=>nodes.map(n=>[n.ariaLabel,n.options.length])));
     const select=async (key,value)=>{
       const selector=p.locator('[data-skill-key="'+key+'"] select');
       await selector.selectOption(value,{timeout:2000,force:true});
       await p.evaluate(()=>qa.tree());
       assert.equal(await selector.inputValue(),value);
     };
     await select("RG_PLAGIARISM","firebolt");
     if(advanced){
       await select("SC_REPRODUCE","coldbolt");
       await select("SC_AUTOSHADOWSPELL","firebolt");
       assert.deepEqual(await p.evaluate(()=>qa.copyData()),["firebolt","coldbolt","firebolt"]);
       assert.equal(await p.locator('[data-skill-key="SC_REPRODUCE"] option[value="firebolt"]').count(),0);
     }
   }
   assert.deepEqual(errors,[]);
   console.log("COPY_OK");
 }else if(upper){
   for(const [id,name] of [["p_cast","詠唱藥水"],["e_cast","詠唱靈藥"],["b_cast","詠唱祝福"]]){
     await open();
     await p.evaluate(id=>qa.castChest(id),id);
     await p.addStyleTag({content:"#splash{display:none!important}#picker *{animation:none!important;transition:none!important}"});
     await p.waitForTimeout(600); // Single-card picker ignores clicks during the first 500 ms.
     await p.locator("#picker").getByRole("button",{name:new RegExp(name)}).first().click({timeout:4000});
     await p.waitForFunction(id=>window.chestPicked===id,id,{timeout:3000});
     console.log("CAST_PICK_OK",name);
   }
   await open();await p.waitForFunction(()=>!!window.upperProbe);
   for(const enabled of [false,true]){
     const result=await p.evaluate(on=>qa.pace(on),enabled);
     console.log("WINDHAWK_PACE",enabled,JSON.stringify(result));
     assert.ok(result.first<.05&&result.maxGap<=result.interval+.034);
     assert.ok(Math.abs(result.count-30/result.interval)<=1);
     assert.deepEqual(result.buffs,[]);assert.deepEqual(result.active.sort(),enabled?["ro_sn_sight","ro_sn_windwalk"]:[]);
   }
   const results=[],byRoute=new Map();
   for(const [route,jobs] of Object.entries(upperRoutes)){
     const batch=await p.evaluate(args=>window.upperProbe(...args),[route,...jobs]);
     byRoute.set(route,batch);
     const failures=batch.filter(row=>row[1]==="FAIL");
     console.log(route,batch.length,"failed",failures.length,JSON.stringify(failures));results.push(...batch);
   }
   const expectedUpper=selectableUpper.map(row=>row.key);
   assert.deepEqual([...new Set(results.filter(row=>row[1]!=="inherited").map(row=>row[0]))].sort(),expectedUpper.sort());
   assert.deepEqual(results.filter(row=>row[1]==="FAIL"),[]);
   assert.deepEqual(errors,[]);
   console.log("UPPER_BATTLE_OK",results.length);
   if(process.argv.includes("--all-ranks")){
     const rows=selectableUpper;
     const ranks=[];
     for(const [route,jobs] of Object.entries(upperRoutes)){
       const batch=await p.evaluate(args=>window.upperProbe(...args),[route,...jobs,null,true]);
       console.log("LOWER_RANKS",route,batch.length,JSON.stringify(batch.filter(row=>row[1]==="FAIL")));
       const maxRanks=byRoute.get(route);
       assert.deepEqual(maxRanks.filter(row=>row[1]==="FAIL"),[]);
       for(const [key] of maxRanks.filter(row=>row[1]==="attack")){
         const count=rows.find(row=>row.key===key).max;
         assert.deepEqual(batch.filter(row=>row[0]===key).map(row=>row[5]).sort((a,b)=>a-b),Array.from({length:count-1},(_,i)=>i+1),route+" "+key);
       }
       ranks.push(...batch,...maxRanks.filter(row=>row[1]==="attack"));
     }
     assert.deepEqual(ranks.filter(row=>row[1]==="FAIL"),[]);
     console.log("ALL_UPPER_ATTACK_RANKS_OK",ranks.length);
   }
   await p.goto("http://localhost/wiki.html#classes/sky_emperor");
   assert.match(await p.locator("article").innerText(),/天羅萬象/);
   await p.locator('article a[href="#skills/ro_ske_all_in_the_sky"]').first().click();
   await p.waitForSelector("#effect");
   assert.doesNotMatch(await p.locator("#effect").innerText(),/\bAP\b/);
   const rows=selectableUpper;
   const failed=await p.evaluate(rows=>rows.filter(row=>{
     const skill=db.skills[row.id];
     return !skill||skill.descriptions.length!==row.max||!skill.image||
       skill.descriptions.some(text=>!text||/undefined|NaN/.test(text)||
         (/\bAP\b/.test(text)&&!(row.key==="SH_KI_SUL_RAMPAGE"&&text.includes("僅作學習前置")&&text.includes("單人模式無有效目標"))))||
       !skill.jobs.every(job=>skill.requires[job].length===Object.keys(row.requires).length);
   }).map(row=>row.key),rows);
   assert.deepEqual(failed,[]);
   assert.deepEqual(errors,[]);
   console.log("UPPER_WIKI_OK",rows.length);
   if(process.argv.includes("--bosses")){
     await open();await p.waitForFunction(()=>!!window.upperProbe);
     const attacks=results.filter(row=>row[1]==="attack").length;
     assert.equal(attacks,Object.values(rows).filter(row=>results.some(r=>r[0]===row.key&&r[1]==="attack")).length);
     const catalog=JSON.parse(readFileSync(new URL("survivor-renewal-monsters.json",import.meta.url))).monsters;
     const {table}=JSON.parse(readFileSync(new URL("survivor-renewal-attributes.json",import.meta.url)));
     const fireTargets={golden_thief_bug:1086,moonlight:1150};
     for(const boss of ["orc_hero","eddga","golden_thief_bug","orc_lord","kraken","moonlight","drake","amon_ra"]){
       const runs=[];
       for(const [route,jobs] of Object.entries(upperRoutes)){
         runs.push(...await p.evaluate(args=>window.upperProbe(...args),[route,...jobs,boss]));
       }
       const failed=runs.filter(row=>row[1]==="FAIL");
       console.log(boss,runs.length,"fail",JSON.stringify(failed),"zero",runs.filter(row=>row[4]===0).map(row=>row[0]));
       assert.equal(runs.length,attacks);
       if(failed.length)process.exitCode=1;
       const monster=catalog[fireTargets[boss]];
       if(monster)assert.equal(table[monster.ElementLevel].Fire[monster.Element],0);
       assert.deepEqual(runs.filter(row=>row[4]===0).map(row=>row[0]).sort(),
         monster?["ABC_ABYSS_FLAME","ABC_ABYSS_STRIKE"]:[],boss);
     }
     assert.deepEqual(errors,[]);
   }
 }else{
 const all=[];
 // Exercise the real character panel before running the promotion matrix.
 await open();
 console.log("UPGRADE_SETTINGS_OK",await p.evaluate(()=>qa.upgrades()));
 await p.evaluate(()=>qa.start("star_gladiator"));
 await click("進階拳皇");await click("拳皇");await click("確認進階");
 await p.evaluate(()=>{qa.grow(200);qa.npc()});
 await click("轉為天帝");await click("確認轉職");await open();
 await p.evaluate(()=>qa.panel());
 const traitClick=label=>p.locator('#cp-traits button[aria-label="'+label+'"]').evaluate(el=>el.click());
 await traitClick("POW 最大");
 assert.equal((await p.evaluate(()=>qa.traits()))[0],0);
 await traitClick("POW -1");
 await traitClick("CON +1");
 await open();
 const [free,bonuses]=await p.evaluate(()=>qa.traits());
 assert.equal(free,0);assert.equal(bonuses.atk,30);assert.equal(bonuses.patk,2);assert.equal(bonuses.accuracy,2);
 await p.evaluate(()=>{qa.grow(275);qa.panel()});
 for(const key of ["SPL","STA","WIS","CRT"])await traitClick(key+" +10");
 const [left,stats,heal,totals]=await p.evaluate(()=>qa.traits());
 // Sky Emperor also gains CRT at Job 62 and WIS at Job 65.
 assert.deepEqual(totals,{POW:18,STA:24,WIS:14,SPL:10,CON:9,CRT:18});
 assert.equal(left,245);assert.equal(stats.matk,50);assert.equal(stats.smatk,4);
 assert.equal(stats.res,64);assert.equal(stats.mres,34);assert.equal(stats.crate,6);assert.equal(heal,1.18);
 console.log("TRAIT_PANEL_OK");

 await open();
 await p.evaluate(()=>qa.start("swordsman"));
 assert.equal(await p.locator("#npc-name").textContent(),"轉職天使");
 await click("轉為騎士");await click("返回");
 await click("轉為騎士");await click("確認轉職");
 assert.deepEqual((await p.evaluate(()=>qa.info())).slice(0,5),["knight",false,99,1,50]);
 assert.equal(await select("swordsman"),true);
 assert.equal(await select("knight"),true);
 for(const [job,base,title] of [["wizard","mage","超魔導師"],["monk","acolyte","武術宗師"],["alchemist","merchant","創造者"],["knight","swordsman","騎士領主"],["crusader","swordsman","聖殿十字軍"],["hunter","archer","神射手"],["rogue","thief","神行太保"],["assassin","thief","十字刺客"]]){
   await open();
   const points=await p.evaluate(b=>qa.start(b),job);
   await click("轉生");await click(title);await click("確認轉生");
   const info=()=>p.evaluate(()=>qa.info());
   assert.deepEqual(await info(),[base,true,99,1,50,points+52,1]);
   assert.deepEqual(await p.evaluate(()=>qa.level(49)),[49,49]);
   assert.equal(await select("high:"+job),false);
   await p.evaluate(()=>qa.npc());
   assert.equal(await p.locator("#npc-options button").count(),1);
   assert.match(await p.locator("#npc-text").innerText(),/還差 1 級/);
   await click("離開");
   assert.deepEqual(await p.evaluate(()=>qa.level(50)),[50,50]);
   assert.equal(await select("high:"+job),false);
   await p.evaluate(()=>qa.npc());
   await click("轉為"+title);await click("確認轉職");
   assert.ok(await p.evaluate(()=>qa.equipped()),"Missing starter equipment for "+job);
   assert.deepEqual(await info(),[job,true,99,1,70,points+52,1]);
   assert.deepEqual(await p.evaluate(()=>qa.level(70)),[70,70]);
   await open();await p.evaluate(()=>qa.tree());
   assert.ok((await p.locator("#cp-trees").innerText()).includes(title));
   const batch=await p.evaluate(()=>qa.battle());all.push(...batch);console.log(job,batch);
   const key=batch[0][0];
   const button=p.locator('[data-skill-key="'+key+'"] button').last();
   assert.ok(await button.isEnabled());
   await button.evaluate(el=>el.click());
   await open();
   assert.equal(await p.evaluate(key=>qa.savedSkill(key),key),1);
   if(job==="knight"){
     assert.equal(await select("high:swordsman"),true);
     await p.evaluate(()=>qa.tree());
     assert.ok(await p.locator('[data-skill-key="SM_MAGNUM"] button').first().isDisabled());
   }
   assert.equal(await select(base),true);
   assert.deepEqual(await info(),[base,false,99,50,50,points,1]);
   assert.equal(await select("high:"+job),true);
   assert.deepEqual(await info(),[job,true,99,70,70,points+52,1]);
   assert.equal(await p.evaluate(key=>qa.savedSkill(key),key),1);
   if(job==="knight"){
     assert.equal(await select(base),true);
     await p.evaluate(()=>qa.npc());
     await click("轉為十字軍");await click("確認轉職");
     await p.evaluate(()=>{qa.level(50);qa.npc()});
     await click("轉生");await click("聖殿十字軍");await click("確認轉生");
     assert.deepEqual(await info(),[base,true,99,1,50,points+52,2]);
     await open();assert.equal(await select("high:knight:knight"),true);
     assert.deepEqual(await info(),[job,true,99,70,70,points+52,2]);
     assert.equal(await p.evaluate(key=>qa.savedSkill(key),key),1);
   }
   await finish(...{
     wizard:["咒術士","禁咒魔導士","arch_mage"],monk:["修羅","聖裁者","inquisitor"],alchemist:["基因學者","生命締造者","biolo"],knight:["盧恩騎士","盧恩龍爵","dragon_knight"],crusader:["皇家禁衛隊","帝國聖衛軍","imperial_guard"],
     hunter:["遊俠","風鷹狩獵者","windhawk"],rogue:["魅影追蹤者","深淵追跡者","abyss_chaser"],
     assassin:["十字斬首者","十字影武","shadow_cross"]
   }[job]);
 }
 await open();
 const points=await p.evaluate(()=>qa.start("star_gladiator"));
 await click("進階拳皇");await click("拳皇");await click("確認進階");
 assert.deepEqual(await p.evaluate(()=>qa.info()),["star_emperor",false,99,1,70,points,0]);
 assert.deepEqual(await p.evaluate(()=>qa.level(70)),[70,70]);
 await open();await p.evaluate(()=>qa.tree());
 const batch=await p.evaluate(()=>qa.battle());all.push(...batch);console.log("star_emperor",batch);
 await p.locator('[data-skill-key="SJ_LIGHTOFMOON"] button').last().evaluate(el=>el.click());
 await open();assert.equal(await p.evaluate(()=>qa.savedSkill("SJ_LIGHTOFMOON")),1);
 assert.equal(await select("star_gladiator"),true);
 assert.deepEqual(await p.evaluate(()=>qa.info()),["star_gladiator",false,99,50,50,points,0]);
 assert.equal(await select("star_emperor"),true);
 assert.deepEqual(await p.evaluate(()=>qa.info()),["star_emperor",false,99,70,70,points,0]);
 await finish(null,"天帝","sky_emperor");
 assert.deepEqual(errors,[]);assert.equal(all.length,63);assert.deepEqual(all.filter(([,ok])=>!ok),[]);
 }
 }
}finally{await browser.close()}
