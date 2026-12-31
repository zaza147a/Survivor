// Inject a roster in a fresh profile, retaining real town, WebGL and texture loaders.
import {createRequire} from "node:module";
import {readFileSync,statSync} from "node:fs";
import {createServer} from "node:http";
import {resolve,extname,sep} from "node:path";
import assert from "node:assert/strict";
import {once} from "node:events";
const {chromium}=createRequire(import.meta.url)("playwright");
const root=resolve(process.argv[2]);
const types={".js":"text/javascript",".mjs":"text/javascript",".css":"text/css",".html":"text/html",".png":"image/png",".json":"application/json"};
let requests=0,mode="offline",mobRequests=0;
const server=createServer((req,res)=>{
  res.setHeader("X-Frame-Options","DENY");
  const path=new URL(req.url,"http://localhost").pathname;
  const file=resolve(root,"."+(path==="/" ? "/index.html":path));
  if(!file.startsWith(root+sep)||!statSync(file,{throwIfNoEntry:false})?.isFile()){
    res.writeHead(404).end();return;
  }
  if(/\/ill_poporing(?:-[a-f0-9]+)?\.(png|webp)$/.test(path)&&++mobRequests===1)return res.writeHead(503).end();
  if(path.startsWith("/assets/plaza-")){
    requests++;
    res.setHeader("Cache-Control","no-store");
    if(mode==="offline")return res.writeHead(503).end();
    if(mode==="truncated"){mode="ok";return res.end("broken")}
  }
  if(path.endsWith("/main-B5fPZH1M.js")){
    res.setHeader("Content-Type","text/javascript");
    return res.end((readFileSync(file,"utf8")+"\n"+readFileSync(new URL("./test-fixtures/actors.js",import.meta.url),"utf8")).replace("registerPostman(town,e,survivorCloud,", "registerPostman(town,e,window.qaMail(survivorCloud),")+`
// This fixture uses a local mail account, never a live multiplayer room.
window.qaCalls=0;
window.qaMail=cloud=>{
 const {client,sync}=cloud;

 if(window.qaCalls)return cloud;
 const old=Object.getOwnPropertyDescriptor(client,"account");
 window.qaExit=()=>{sync.pause();Object.defineProperty(client,"account",old)};
 Object.defineProperty(client,"account",{configurable:true,value:{id:crypto.randomUUID(),username:"qa"}});
 let row={payload:sync.local().payload,revision:1,updated_at:new Date().toISOString()};
 client.towerBoard=async arena=>({arena,boss:"golden_thief_bug",week:"2026-12-21",best:0,leaders:[]});
 client.towerSubmit=async(...args)=>{window.qaScore=args;return {best:args[1],mailed:true}};
 window.qaWorld=()=>ce.npcs.find(n=>n.id==="worldGuide").onTalk();
 window.qaFight=()=>{
  const g=svCoreTraining.game,run=g.towerRun;
  g.god=true;
  const state=[g.survivorConverterElement,run.deadline-run.started,g.runItems.slots.size,run.boss.def.id];
  g.logDamage("qa","qa",1000);
  g.tick(run.deadline-g.time);
  return state;
 };
 client.read=async()=>row;
 client.write=async(payload,rev)=>row={payload,revision:rev+1,updated_at:new Date().toISOString()};
 client.mail=async id=>id!=="town-test"||window.qaCalls?[]:[
  {id:"one",character_name:"測試",subject:"測試獎勵",summary:"Zeny × 100、MVP 轉蛋券 × 5、波利卡片 × 1"}];
 client.claim=async(id,rev)=>{
  if(id!=="one"||rev!==row.revision)throw Error("stale");
  window.qaCalls++;
  const next=structuredClone(row.payload),key="survivor-solo.account.v1";
  const wallet=JSON.parse(next.data[key]);
  wallet.mvpCapsules=(wallet.mvpCapsules||0)+5;
  wallet.zeny+=100;
  wallet.raidMaterials={...wallet.raidMaterials,980099:4};
  wallet.cards[4001]=(wallet.cards[4001]||0)+1;
  next.data[key]=JSON.stringify(wallet);
  return client.write(next,rev);
 };
 client.sendParcel=async(parcel,rev)=>{
  if(rev!==row.revision)throw Error("stale");
  window.qaParcel=parcel;
  const next=structuredClone(row.payload),key="survivor-solo.account.v1";
  const wallet=JSON.parse(next.data[key]);
  wallet.zeny-=parcel.coins;
  wallet.raidMaterials[980099]-=parcel.asset.count;
  next.data[key]=JSON.stringify(wallet);
  return client.write(next,rev);
 };
 window.qaWallet=()=>[Pt().zeny,Pt().mvpCapsules,st("town-test").cards[4001]??0];
 window.qaSynced=()=>sync.local().identity===sync.remote.identity;
 window.qaLinked=sync.compare();
 return cloud;
};
window.qaMobLoad=async()=>{
 const manager={loadSheets:ids=>re.loadSheets(ids),sheetInfo:id=>re.sheetInfo(id)};
 gt("loading");
 await survivorStageAssets("test","測試","test",[
  ()=>true,()=>true,()=>survivorLoadBattleSheets(manager,["ill_poporing","ill_poporing"]),()=>true
 ]);
 ve("loading");
 return manager.sheetInfo("ill_poporing").loaded;
};
window.qaMenu=key=>ce.npcs.find(n=>n.id===key).onTalk();
window.qaMapRate=sourceId=>survivorRaidDamage({},1000000,{script:{survivorExpedition:{sourceId}}});
window.qaStages=()=>[...document.querySelectorAll("#stg-list [data-i]")].map(b=>We[+b.dataset.i].id);
window.qaLabels=()=>Object.fromEntries(ce.npcs.map(n=>{
 const r=n.label.getBoundingClientRect();
 return [n.id,{x:r.x+r.width/2,y:r.y+r.height/2,top:r.top,interaction:typeof n.onTalk}];
}));
window.qaRunStats=()=>{
 const c=st("town-test"),stats=K5(c);
 stats.str+=7;
 const game={stats,weapons:[],time:0,state:"playing",loadout:yg(c),startStats:()=>K5(c),buffValue:()=>0};
 const panel=new TR(game);
 try{
   panel.toggle();
   return Object.fromEntries([...panel.body.querySelectorAll(".rs-k")].map(row=>[
     row.textContent,[row.nextElementSibling.textContent,row.nextElementSibling.nextElementSibling.textContent,
       row.nextElementSibling.nextElementSibling.nextElementSibling.textContent]]));
 }finally{panel.destroy()}
};
window.qaConfigure=()=>Hg(st("town-test"),Object.keys(pt).find(id=>supportsTimedSoloExpedition(pt[id])&&survivorReadyMaps(id).length));
window.qaPost=()=>ce.npcs.find(n=>n.id==="postman").onTalk();
window.qaDepartures=()=>ce.npcs.filter(n=>n.y<ce.player.y&&ce.player.y-n.y<=90&&Math.abs(n.x-ce.player.x)<=260).map(n=>n.id).sort();
window.qaSpots=()=>ce.npcs.map(n=>[n.id,n.x-ce.center.x,n.y-ce.center.y]);
window.stallNextCity=()=>{
 const load=re.loadMap.bind(re);
 re.loadMap=(key)=>{re.loadMap=load;return new Promise(resolve=>{window.finishLate=()=>resolve(load(key))})};
 const timer=window.setTimeout;
 window.setTimeout=(fn,ms,...args)=>timer(fn,ms===55000?250:ms,...args);
};
window.enterTestCity=()=>{
 const c=survivorPreviewCharacter("swordsman");c.dev=false;c.id="town-test";
 sd([c]);
 ve("splash");
 return os(c.id);
};
window.cityState=()=>({active:!!ce,ready:!!ce&&!ce.world3d.loading,loading:!Te("loading").classList.contains("hidden"),npc:ce?.npcs.length});
`);
  }
  res.setHeader("Content-Type",types[extname(file)]??"application/octet-stream");
  res.end(readFileSync(file));
});
server.listen(0,"127.0.0.1");
await once(server,"listening");
let browser;
try{
  browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:["--enable-unsafe-swiftshader"]});
  const page=await browser.newPage({locale:"zh-TW",serviceWorkers:"block"});
  if(statSync(resolve(root,"build/survivor-cloud.mjs"),{throwIfNoEntry:false})){
    const config=JSON.parse(readFileSync(resolve(root,"build/main-B5fPZH1M.js"),"utf8")
      .match(/const survivorCloudConfig=(\{[^;]+\});/)[1]);
    await page.routeWebSocket("wss://*.supabase.co/**",()=>{});
    await page.addInitScript(host=>{
      const id="12345678-1234-4567-89ab-123456789abc";
      const original=window.fetch;
      window.fetch=(url,opts)=>String(url).includes(".supabase.co/")?Promise.resolve(Response.json([])):
        String(url)==="/gate/status"?Promise.resolve(Response.json({user:id,admin:false,expires:Date.now()+30*86400000})):original(url,opts);
      localStorage.setItem("survivor-cloud.session."+host,JSON.stringify({id,login:"qa",email:"tester@players.survivor.invalid",access:"qa",refresh:"qa",expires:Date.now()+3600000}));
    },new URL(config.url).host);
  }
  const errors=[];
  page.on("pageerror",err=>errors.push(err.message));
  await page.goto("http://127.0.0.1:"+server.address().port+"/",{waitUntil:"domcontentloaded"});
  const ready=()=>page.locator("#sp-play.ready").waitFor({timeout:45000});
  page.on("console",m=>{if(m.type()==="error")console.log(m.text().slice(0,500))});
  await ready().catch(e=>{console.log(page.url(),errors);throw e});
  const mob=page.evaluate(()=>window.qaMobLoad());
  await page.getByText(/怪物載入失敗/).waitFor({timeout:7000});
  await page.evaluate(()=>window.dispatchEvent(new Event("online")));
  assert.ok(await mob);
  assert.equal(mobRequests,2);
  console.log("MOB_RETRY_OK");
  await page.evaluate(()=>{localStorage.setItem("qa-sentinel","unchanged");window.enterTestCity()});
  await page.locator(".town-recovery").waitFor({timeout:15000});
  assert.equal(requests,3);
  assert.equal((await page.evaluate(()=>window.cityState())).active,false);
  mode="truncated";
  await page.getByRole("button",{name:"重新進入"}).click({timeout:4000});
  await page.waitForFunction(()=>window.cityState().ready&&!window.cityState().loading,null,{timeout:30000});
  const state=await page.evaluate(()=>window.cityState());
  assert.ok(state.npc>0);
  assert.equal(requests,5);
  console.log("TOWN_RETRY_OK",state);
  const spots=await page.evaluate(()=>window.qaSpots());
  const manifest=JSON.parse(readFileSync(resolve(root,"assets/manifest.json"),"utf8"));
  const sprites=new Set();
  const hasCloud=await page.locator("#save-cloud").count();
  const sources=readFileSync(resolve(root,"build/main-B5fPZH1M.js"),"utf8")+
    (hasCloud?readFileSync(resolve(root,"build/survivor-cloud.mjs"),"utf8"):"");
  for(const [,npc,id] of sources.matchAll(/\.addNpc\("([^"]+)","(npc_[^"]+)"/g)){
    if(["customGate","customReturn","payonGuide"].includes(npc))continue;
    const path=manifest.sprites[id];
    const file=JSON.parse(readFileSync(resolve(root,"assets",path),"utf8")).image;
    const pixels=readFileSync(resolve(root,"assets",path,"..",file)).toString("base64");
    assert.ok(!sprites.has(pixels),"repeated NPC "+id);
    sprites.add(pixels);
  }
  assert.equal(sprites.size,spots.length);
  // Let the entry camera settle before measuring perspective and taking a screenshot.
  await page.waitForTimeout(1200);
  if(process.env.TOWN_SHOT)await page.screenshot({path:process.env.TOWN_SHOT});
  console.log("TOWN_NPCS",JSON.stringify(spots));
  assert.ok(!spots.some(([id])=>id==="petkeeper"));
  const groups=[
    ["tablet","sealed","kafra","smith","vendor"],
    ["worldGuide","infiniteGuide","captain","hardGuide","raidGuide"],
    [...(hasCloud?["postman"]:[]),"stylist","rebirth","capsule"]
  ];
  assert.equal(await page.locator("#town-wiki:visible").getAttribute("href"),"./wiki.html");
  assert.ok(statSync(resolve(root,"wiki.html")).size>0);
  const originalUrl=page.url();
  for(const kind of ["wiki","updates"]){
    const link=page.locator("#town-"+kind);
    const [reader]=await Promise.all([page.waitForEvent("popup"),link.click()]);
    await reader.locator("#query").waitFor({state:"attached"});
    assert.equal(new URL(reader.url()).pathname,"/wiki.html");
    assert.equal(new URL(reader.url()).hash.startsWith("#updates"),kind==="updates");
    if(kind==="wiki")await reader.locator("#query").fill("海盜");
    assert.equal(await page.locator("iframe[src*=wiki]").count(),0);
    await reader.close();
    assert.equal(page.url(),originalUrl);
    assert.equal(page.context().pages().length,1);
  }
  console.log("TOWN_READERS_OK");
  const rows=await page.evaluate(()=>window.qaRunStats());
  for(const key of ["STR","AGI","VIT","INT","DEX","LUK","POW","STA","WIS","SPL","CON","CRT","ATK","MATK","DEF","MDEF"]){
    assert.match(rows[key][0],/^\d+ [+−] [\d.]+$/,key);
    assert.match(rows[key][2],/^\d+ [+−] [\d.]+$/,key);
  }
  assert.equal(rows.STR[1],"+7");
  console.log("RUN_PANEL_OK",rows.STR,rows.ATK,rows.MATK);
  await page.evaluate(()=>window.qaConfigure());
  const source=page.locator("#solo-expedition-source");
  const selected=await source.inputValue({timeout:5000});
  await page.locator("#solo-loadout").click({timeout:5000});
  await page.locator("#solo-card-dialog[open]").waitFor({timeout:5000});
  const ordinary=page.locator('[data-card-area="normal"]'),custom=page.locator('[data-card-area="custom"]');
  const autoCards=page.locator("#solo-auto-cards");
  const initialOrdinary=await autoCards.isChecked();
  assert.equal(await ordinary.getAttribute("aria-pressed"),"true");
  await custom.click({timeout:5000});
  const initialCustom=await autoCards.isChecked();
  await page.locator("#solo-card-area label").click();
  await page.locator('#solo-card-kind [data-solo-kind="chest"]').click();
  assert.equal(await autoCards.isChecked(),!initialCustom);
  await ordinary.click();
  assert.equal(await autoCards.isChecked(),initialOrdinary);
  await custom.click();
  assert.equal(await autoCards.isChecked(),!initialCustom);
  await page.locator("#solo-card-area label").click();
  console.log("CARD_AREAS_OK");
  await page.locator("#sv-loot-settings").click({timeout:5000});
  const goals=page.locator("dialog.sv-goals[open]");
  await goals.getByRole("searchbox").fill("980100",{timeout:8000});
  const tracked=goals.locator("article").first();
  assert.match(await tracked.innerText(),/#980100/);
  await tracked.getByRole("button",{name:"追蹤",exact:true}).click();
  assert.equal(await tracked.getByRole("button",{name:"已追蹤"}).getAttribute("aria-pressed"),"true");
  await tracked.getByRole("button",{name:"已追蹤"}).click();
  await goals.getByRole("button",{name:"關閉"}).click();
  assert.equal(await page.locator("#sv-hud-dock button").count(),2);
  assert.equal(await page.locator("#hud > #sv-hud-alerts").count(),1);
  assert.equal(await page.locator("#sv-hud-edges").count(),0,"ground warnings belong to the native renderer");
  console.log("NATIVE_WARNING_HUD_OK");
  console.log("LOOT_TRACKER_AND_HUD_OK");
  const tools=page.locator("dialog.sv-tools[open]"),actions=page.locator("#sv-loadout-actions");
  await actions.getByRole("button",{name:"跨區複製"}).click({timeout:5000});
  assert.equal(await tools.locator("main input[type=checkbox]").count(),5);
  assert.ok(await tools.getByRole("button",{name:"覆蓋普通設定"}).isDisabled());
  await tools.locator('input[value="chest"]').check();
  await tools.getByRole("button",{name:"反向"}).click();
  assert.ok(await tools.getByRole("button",{name:"覆蓋自創設定"}).isEnabled());
  await tools.getByRole("button",{name:"關閉"}).click();
  assert.equal(await autoCards.isChecked(),initialCustom);
  await actions.getByRole("button",{name:"檢查配置"}).click();
  assert.match(await tools.locator("footer").textContent(),/項提醒/);
  await tools.getByRole("button",{name:"關閉"}).click();
  const play=page.locator("#solo-play-options");
  await play.locator("summary").click();
  assert.equal(await play.locator("[data-play]").count(),4);
  const economy=play.locator('[data-play="backgroundEconomy"]');
  assert.equal(await economy.isChecked(),true);
  await economy.uncheck();assert.equal(await economy.isChecked(),false);
  await economy.check();
  const undo=play.getByRole("button",{name:"復原上一步"});
  assert.ok(await undo.isEnabled());
  page.once("dialog",d=>d.accept());
  await undo.click();
  assert.equal(await autoCards.isChecked(),!initialCustom);
  await page.locator("#solo-card-area label").click();
  assert.equal(await autoCards.isChecked(),initialCustom);
  await play.locator("summary").click();
  console.log("LOADOUT_TOOLS_AND_UNDO_OK");
  await page.locator('#solo-card-kind [data-solo-kind="support"]').click();
  await page.locator("#solo-settings-close").click();
  assert.equal(await source.inputValue(),selected);
  await page.locator("#solo-loadout").click();
  await page.locator("#solo-card-dialog[open]").waitFor();
  await page.keyboard.press("Escape");
  await page.locator("#solo-card-dialog").waitFor({state:"hidden"});
  await page.keyboard.press("Escape");
  console.log("TOWN_LOADOUT_OK");
  const lanes=[...new Set(spots.map(([,x,y])=>y))].sort((a,b)=>a-b);
  assert.equal(lanes.length,groups.length);
  for(const [i,y] of lanes.entries()){
    const lane=spots.filter(spot=>spot[2]===y).sort((a,b)=>a[1]-b[1]);
    assert.deepEqual(lane.map(([id])=>id),groups[i]);
    for(const [index,[id,x]] of lane.entries()){
      assert.ok(Math.abs(x)>=100,id+" blocks the center");
      if(index)assert.ok(x-lane[index-1][1]>=120,id+" too close to neighbor");
    }
  }
  const reachable=await page.evaluate(()=>window.qaDepartures());
  assert.deepEqual(reachable,["captain","hardGuide","infiniteGuide","raidGuide"]);
  console.log("TOWN_DEPARTURES_OK",reachable);
  const additions="nif_fild03 cmd_bhole nif_dun01 mu_fild01 hem_fild uknw_ruin2 hem_dun02 ch1_gfn01 ch1_gfn03".split(" ");
  await page.evaluate(()=>window.qaMenu("hardGuide"));
  const hardIds=new Set();
  for(const [slot,n,damage] of [[0,4,100000],[1,21,10000],[2,10,100]]){
    await page.locator("#stg-hard-tabs button").nth(slot).click();
    const entries=page.locator("#stg-list [data-map]");
    assert.equal(await entries.count(),n);
    for(const button of await entries.all()){
      const code=await button.getAttribute("data-map");
      assert.ok(!hardIds.has(code),code);
      hardIds.add(code);
      assert.equal(await page.evaluate(k=>window.qaMapRate(k),code),damage,code);
      if(!additions.includes(code))continue;
      assert.equal(slot,1);
      assert.doesNotMatch(await button.innerText(),/侵蝕武器/);
      await button.click();
      assert.match(await page.locator("#stg-detail").innerText(),/全怪物減傷 99%/);
    }
  }
  for(const code of additions)assert.ok(hardIds.has(code),code);
  await page.locator("#stg-close").click();
  await page.evaluate(()=>window.qaMenu("captain"));
  await page.waitForSelector("#stg-list [data-i]");
  assert.deepEqual((await page.evaluate(()=>window.qaStages())).filter(k=>hardIds.has(k)),[]);
  await page.locator("#stg-close").click();
  console.log("HARD_ONLY_OK",hardIds.size,additions.length);
  const labels=await page.evaluate(()=>window.qaLabels());
  const wiki=await page.locator("#town-wiki").boundingBox();
  assert.ok(labels.vendor.top> wiki.y+wiki.height,"Wiki overlaps merchant");
  const grid=groups.map(row=>row.map(id=>labels[id]));
  for(const [i,row] of grid.entries()){
    for(const [j,label] of row.entries()){
      assert.equal(label.interaction,"function");
      if(i===1&&j===0){
        assert.ok(label.x>55&&row[1].x-label.x>130,"world boss NPC spacing");
        continue;
      }
      const col=i<=1?j-1:i===2&&!hasCloud?j+1:j;
      assert.ok(Math.abs(label.x-grid[1][col+1].x)<6,"column alignment");
      assert.ok(Math.abs(label.y-grid[0][0].y-157*i)<7,"row alignment");
    }
  }
  console.log("TOWN_GRID_OK",grid.map(row=>row.map(p=>[p.x,p.y])));
  assert.equal(new Set(spots.map(([,x,y])=>x+","+y)).size,spots.length);
  assert.equal(await page.locator("#lobby-place b").innerText(),"天津");
  if(await page.locator("#save-cloud").count()){
    await page.evaluate(()=>window.qaLinked);
    const before=await page.evaluate(()=>window.qaWallet());
    await page.evaluate(()=>window.qaPost());
    await page.locator("#mb-claim").waitFor({state:"visible",timeout:3000});
    assert.match(await page.locator("#mb-read").innerText(),/波利卡片/);
    assert.equal(await page.evaluate(()=>window.qaCalls),0);
    if(process.env.MAIL_SHOT){await page.waitForTimeout(450);await page.screenshot({path:process.env.MAIL_SHOT})}
    const size=page.viewportSize();
    await page.setViewportSize({width:390,height:844});
    await page.waitForTimeout(250);
    const bounds=await page.locator("#mb-claim").boundingBox();
    assert.ok(bounds&&bounds.x>=0&&bounds.x+bounds.width<=390&&bounds.y+bounds.height<=844);
    await page.locator("#mb-claim").click();
    await page.setViewportSize(size);
    await page.waitForFunction(()=>document.getElementById("mb-note").textContent.includes("雲端已同步"),null,{timeout:4000});
    assert.equal(await page.evaluate(()=>window.qaCalls),1);
    assert.equal(await page.locator("#mb-list button").count(),1);
    await page.locator("#mb-list button").click();
    await page.locator("#mb-read button").first().click({timeout:3500});
    await page.locator(".sv-transfer input[type=search]").fill("不存在");
    assert.match(await page.locator(".sv-transfer .results").innerText(),/沒有符合/);
    await page.locator(".sv-transfer select").selectOption("material");
    await page.locator(".sv-transfer input[type=search]").fill("黑炎龍");
    await page.locator(".sv-transfer .results button").click({timeout:3000});
    await page.locator(".sv-transfer input[type=number]").fill("2");
    await page.locator(".sv-transfer footer .primary").click();
    await page.locator("#mb-read input").first().fill("旅人");
    await page.locator("#mb-read input[type=number]").fill("10");
    page.once("dialog",d=>d.accept());
    await page.locator("#mb-read .primary").click();
    await page.waitForFunction(()=>document.getElementById("mb-note").textContent.includes("已寄給"),null,{timeout:3500});
    assert.deepEqual(await page.evaluate(()=>window.qaParcel),{sender:"town-test",destination:"旅人",coins:10,asset:{tradeKind:"material",source:"raidMaterials",key:"980099",count:2}});
    await page.locator("#mb-close").click();
    assert.deepEqual(await page.evaluate(()=>window.qaWallet()),[before[0]+90,before[1]+5,before[2]+1]);
    assert.ok(await page.evaluate(()=>window.qaSynced()));
    await page.evaluate(()=>window.qaWorld());
    const profile=page.locator(".world-boss-profile");
    await profile.waitFor({timeout:5000});
    const details=await profile.textContent();
    assert.match(details,/屬性 Lv.[1-4]/);
    assert.match(details,/體型　大型/);
    assert.match(details,/種族　昆蟲/);
    assert.equal(await profile.locator('span[aria-hidden="true"],img').count(),1);
    await page.getByRole("button",{name:"入場設定"}).click({timeout:5000});
    const converter=page.locator("#world-attack-converter");
    await converter.waitFor({state:"attached",timeout:30000});
    console.log("WORLD_SETUP",await converter.evaluate(el=>el.outerHTML),await page.evaluate(()=>document.querySelector(".infinite-tower").textContent.slice(-90)));
    assert.equal(await profile.textContent(),details);
    assert.ok(await converter.locator('option[value="holy"]').count());
    await converter.selectOption("dark",{timeout:3000});
    await page.getByRole("button",{name:"開始挑戰 · 01:00"}).click();
    await page.waitForFunction(()=>document.getElementById("kills")?.textContent.includes("最高 DPS"));
    assert.ok(!await page.locator("#town-minimap").isVisible());
    assert.deepEqual(await page.evaluate(()=>window.qaFight()),["dark",60,0,"golden_thief_bug"]);
    await page.waitForFunction(()=>!!window.qaScore);
    const score=await page.evaluate(()=>window.qaScore);
    assert.equal(score[4],"world");assert.ok(score[1]>0);
    assert.equal(await page.locator("#timer").textContent(),"00:00");
    await page.locator(".infinite-tower button").filter({hasText:"返回主城"}).click();
    await page.waitForFunction(()=>window.cityState().ready);
    console.log("WORLD_BOSS_OK");
    await page.evaluate(()=>window.qaExit());
    console.log("NPC_MAIL_OK");
  }
  await page.evaluate(()=>window.enterTestCity());
  assert.equal(requests,5);
  assert.equal(await page.evaluate(()=>localStorage.getItem("qa-sentinel")),"unchanged");
  assert.ok((await page.evaluate(()=>window.cityState())).ready);
  console.log("TOWN_REENTER_OK");
  assert.equal(await page.locator("#town-minimap").count(),1);
  await page.evaluate(()=>{window.stallNextCity();return window.enterTestCity()});
  await page.getByRole("button",{name:"返回選角"}).click();
  await page.locator("#charselect").waitFor({state:"visible"});
  await page.evaluate(()=>window.finishLate());
  await page.waitForTimeout(300);
  const late=await page.evaluate(()=>window.cityState());
  assert.ok(!late.active&&!late.loading);
  assert.equal(await page.locator("#town-minimap").count(),0);
  assert.deepEqual(errors,[]);
  console.log("TOWN_TIMEOUT_EXIT_OK");
}finally{
  await browser?.close();
  server.close();
}
