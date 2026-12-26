// Exercise the real packed town and gate with a throwaway, local save.
import {createRequire} from "node:module";
import {readFileSync,statSync} from "node:fs";
import {createServer} from "node:http";
import {resolve,extname,sep} from "node:path";
import assert from "node:assert/strict";
import {once} from "node:events";
const {chromium}=createRequire(import.meta.url)("playwright");
const root=resolve(process.argv[2]);
const catalog=JSON.parse(readFileSync(resolve(root,"assets/manifest.json"),"utf8"));
assert.ok(statSync(resolve(root,"assets",catalog.maps.custom_payon)).isFile(),"保留新斐楊地圖資料");
const cloud=!!statSync(resolve(root,"build/survivor-cloud.mjs"),{throwIfNoEntry:false});
const owner=cloud?"12345678-1234-4567-89ab-123456789abc":"owner";
const types={".js":"text/javascript",".mjs":"text/javascript",".css":"text/css",".html":"text/html",".jpg":"image/jpeg",".png":"image/png",".json":"application/json"};
const server=createServer((req,res)=>{
  const path=new URL(req.url,"http://localhost").pathname;
  const file=resolve(root,"."+(path==="/" ? "/index.html":path));
  if(!file.startsWith(root+sep)||!statSync(file,{throwIfNoEntry:false})?.isFile()){
    res.writeHead(404).end();return;
  }
  res.setHeader("Content-Type",types[extname(file)]??"application/octet-stream");
  if(!path.endsWith("/main-B5fPZH1M.js"))return res.end(readFileSync(file));
  const source=readFileSync(file,"utf8");
  res.end((cloud?source:source.replace('return typeof survivorCloud==="undefined"?null:survivorCloud;',
    'return window.qaCloud??null;'))+`
window.qaOwner=()=>{
 window.qaCloud={owner:()=>"owner",client:{token:async()=>"qa"}};
 window.dispatchEvent(new Event("survivor-owner-ready"));
};
window.qaPort=async()=>{
 const c=survivorPreviewCharacter("swordsman");c.dev=false;c.id="port-test";c.jobLevel=30;c.roSkills={provoke:5,endure:5};
 const other=structuredClone(c);other.id="other-character";other.slot=1;
 sd([c,other]);ve("splash");await os(c.id);
};
window.qaSwitch=other=>os(other?"other-character":"port-test");
window.qaMedals=()=>gauntletMedals(Pt());
window.qaCredit=()=>{
 const w=Pt();
 Yo({...w,raidMaterials:{...w.raidMaterials,980200:245}});
};
window.qaInRaid=()=>W?.script?.survivorRaid?.custom&&W.state==="playing";
window.qaTrace=()=>[W?.stageId,W?.state,W?.script?.survivorExpedition,document.body.innerText.slice(-380)];
window.qaFinishRaid=()=>{
 const g=W;
 g.god=true;
 const order=[];
 for(let i=0;i<15;i++){
   g.spawn(0);
   const target=g.bosses[0];
   order.push(target.def.id);
   g.killEnemy(target);g.tick(1/30);
 }
 if(g.state!=="over")throw Error("連戰未結束");
 return [order,g.survivorCustomPerks,Pt().mvpCapsules];
};
window.qaWorldB=()=>{
 const g=svCoreTraining.game,run=g.towerRun;
 const target={Element:"Fire",ElementLevel:2},neutral=survivorOutgoingRate({},"Fire",target);
 const rate=survivorOutgoingRate(g,"Fire",target);
 const info=[run.worldB,run.deadline-run.started,g.survivorCustomPerks.autoElement,g.survivorCustomPerks.skill,
  survivorIndependentCooldown(g,{id:"endure"}),rate>neutral&&rate===towerMaxRate("Fire",2)];
 g.god=true;g.logDamage("qa","qa",1000);g.tick(run.deadline-g.time);
 return info;
};
window.qaApproachGate=()=>{
 const gate=ce.npcs.find(n=>n.id==="customGate");
 ce.moveTo(gate.x+40,gate.y+122);
 for(let step=0;step<360&&ce.movePath;step++)ce.tick(1/60);
 return ce.near===gate;
};
window.qaOldDestination=async()=>{
 const original=ce;
 await os(pc,"custom_payon");
 return ce===original;
};
window.qaTown=()=>ce?.npcs.map(n=>n.id);
window.qaNear=()=>ce?.near&&[ce.near.id,ce.near.action];
window.qaPositions=()=>{
 const {walk,player,npcs}=ce;
 return {width:walk.w*32,height:walk.h*32,points:[player,...npcs].map((p,i)=>[i?p.id:"self",p.x,p.y])};
};
window.qaMoney=()=>[Pt().zeny,st("port-test").exp,!!Ah("port-test")];
window.qaFarStreet=()=>{
 const {walk,player,center}=ce;
 const [x,y]=ce.inPlaza(player.x,player.y+70*32);
 const target=walk.nearestWalkable(x,y);
 const path=walk.pathTo(player.x,player.y,...target);
 return [walk.w,walk.h,y-center.y>2000,!!path?.length&&path.at(-1).y-center.y>2000];
};
window.qaWalkStreet=dy=>{
 const [x,y]=ce.spot(0,dy);
 ce.moveTo(x,y);
 for(let step=0;step<1800&&ce.movePath;step++)ce.tick(1/60);
 return Math.hypot(ce.player.x-x,ce.player.y-y)<8;
};

`);
});
server.listen(0,"127.0.0.1");
await once(server,"listening");
const origin="http://127.0.0.1:"+server.address().port;
let browser;
try{
  browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:["--enable-unsafe-swiftshader"]});
  const touch=process.env.TOWN_TOUCH==="1";
  const page=await browser.newPage({locale:"zh-TW",serviceWorkers:"block",
    ...touch&&{hasTouch:true,isMobile:true,viewport:{width:844,height:390}}});
  await page.route("**/*",r=>r.request().url().startsWith(origin+"/")?r.continue():r.abort());
  if(cloud){
    const config=JSON.parse(readFileSync(resolve(root,"build/main-B5fPZH1M.js"),"utf8")
      .match(/const survivorCloudConfig=(\{[^;]+\});/)[1]);
    await page.addInitScript(({host,id})=>{
      localStorage.setItem("survivor-cloud.session."+host,JSON.stringify({id,login:"qa",email:"tester@players.survivor.invalid",access:"qa",refresh:"qa",expires:Date.now()+3600000}));
      const original=window.fetch;
      window.qaBoardCalls=[];
      window.fetch=async(url,opts)=>{
        if(!String(url).includes(".supabase.co/"))return original(url,opts);
        const method=String(url).split("/").at(-1);
        if(/survivor_(world_b|week)_/.test(method)){
          const body=JSON.parse(opts.body);
          window.qaBoardCalls.push([method,body]);
          if(method==="survivor_world_b_board")return Response.json({boss:"golden_thief_bug",week:"2026-12-21",best:0,leaders:[]});
          if(method==="survivor_world_b_score")return Response.json({best:body.points,mailed:false});
        }
        return Response.json([]);
      };
    },{host:new URL(config.url).host,id:owner});
    await page.route(origin+"/gate/status",r=>r.fulfill({json:{user:owner,admin:true,expires:Date.now()+30*86400000}}));
  }
  let requests=0,denied=false;
  await page.route(origin+"/gate/custom",route=>{
    requests++;
    if(denied)return route.fulfill({status:403,json:{}});
    return route.fulfill({json:{user:owner}});
  });
  await page.routeWebSocket("**/*",ws=>ws.close());
  page.setDefaultTimeout(60000);
  const errors=[];
  page.on("pageerror",e=>{console.error(e.stack);errors.push(e.message)});
  let requestedVillageMap=false;
  page.on("request",req=>{
    if(req.url().includes("/maps/custom_payon/"))requestedVillageMap=true;
  });
  await page.goto(origin,{waitUntil:"domcontentloaded"});
  await page.locator("#sp-play.ready").waitFor();
  await page.evaluate(()=>window.qaPort());
  const money=await page.evaluate(()=>window.qaMoney());
  const option=name=>page.locator("#npc-options").getByRole("button",{name,exact:true});
  const portalCount=()=>page.evaluate(()=>window.qaTown()?.filter(n=>n==="customGate").length);
  const minimap=page.locator("#town-minimap"),view=minimap.locator(".tm-view");
  const pin=id=>minimap.locator('[data-npc="'+id+'"]');
  async function checkRoster(){
    await page.waitForFunction(()=>{
      const img=document.querySelector("#town-minimap img");
      return img?.naturalWidth>0&&document.querySelectorAll("#town-minimap [data-npc]").length===window.qaTown()?.length;
    });
    assert.equal(await minimap.count(),1);
    assert.ok(await minimap.locator(".tm-self").isVisible());
    assert.ok((await minimap.locator("img").getAttribute("src")).includes("/prontera_plaza/minimap"));
    const ids=await minimap.locator("[data-npc]").evaluateAll(nodes=>nodes.map(n=>n.dataset.npc));
    assert.deepEqual(ids.sort(),(await page.evaluate(()=>window.qaTown())).sort());
  }
  async function checkFullMap(){
    // Check the rendered marker centres against the walk grid.
    const {width,height,points}=await page.evaluate(()=>window.qaPositions());
    const box=await view.boundingBox(),scale=box.width/Math.max(width,height);
    const hud=await minimap.boundingBox(),screen=page.viewportSize();
    assert.ok(hud.x>=0&&hud.y>=0&&hud.x+hud.width<=screen.width&&hud.y+hud.height<=screen.height);
    const rendered=await minimap.locator(".tm-self,[data-npc]").evaluateAll(nodes=>Object.fromEntries(nodes.map(n=>{
      const b=n.getBoundingClientRect();
      return [n.dataset.npc??"self",[b.x+b.width/2,b.y+b.height/2]];
    })));
    for(const [id,x,y] of points){
      const [px,py]=rendered[id];
      assert.ok(Math.abs(px-(box.x+box.width/2+(x-width/2)*scale))<1,id+" 水平座標");
      assert.ok(Math.abs(py-(box.y+box.height/2+(y-height/2)*scale))<1,id+" 垂直座標");
    }
    return rendered.self[1];
  }
  const options=page.locator("#lobby-options"),toggle=page.locator("#custom-enabled");
  const closeOptions=page.locator("#opt-close"),panel=page.locator("#lobby-char");
  const tab=page.locator('#charpanel [data-tab="custom"]');
  const back=page.locator("#cp-back");
  async function setMode(enabled){
    await options.click();
    await page.locator("#custom-setting").waitFor();
    assert.match(await page.locator("#custom-setting").innerText(),/新關卡.*渡橋使者/);
    assert.equal(await toggle.isChecked(),!enabled);
    await page.locator("#custom-setting b").click();
    assert.equal(await toggle.isChecked(),enabled);
    await closeOptions.click();
  }
  if(!cloud){
    assert.equal(await portalCount(),0);
    await options.click();
    assert.equal(await toggle.count(),0);
    await closeOptions.click();
    await page.evaluate(()=>window.qaOwner());
  }
  assert.equal(await portalCount(),0);
  await checkRoster();
  await panel.click();assert.equal(await tab.count(),0);await back.click();
  await setMode(true);assert.equal(await portalCount(),1);
  assert.deepEqual(await page.evaluate(()=>window.qaFarStreet()),[316,316,true,true]);
  const later=page.getByRole("button",{name:"稍後",exact:true});
  if(await later.isVisible())await later.click();
  async function explore(shot,gate){
    await checkRoster();
    const before=await page.evaluate(()=>window.qaPositions());
    assert.equal(await minimap.locator("[data-npc]:visible").count(),before.points.length-1);
    if(touch)await pin(gate).tap();
    else await pin(gate).click();
    assert.equal(await minimap.locator(".tm-name").innerText(),"渡橋使者");
    assert.deepEqual(await page.evaluate(()=>window.qaPositions()),before);
    await minimap.getByRole("button",{name:"收起小地圖"}).click();
    assert.ok(!await view.isVisible());
    await minimap.getByRole("button",{name:"展開小地圖"}).click();
    await minimap.locator('[data-view="all"]').click();
    const start=await checkFullMap();
    assert.ok(await page.evaluate(()=>window.qaWalkStreet(147+70*32)),"應能走出舊廣場");
    await page.waitForFunction(y=>{
      const b=document.querySelector("#town-minimap .tm-self").getBoundingClientRect();
      return b.top+b.height/2>y+10;
    },start);
    assert.ok(await checkFullMap()>start+10);
    if(shot){
      await page.waitForTimeout(800);
      await page.screenshot({path:shot});
    }
    await minimap.locator('[data-view="near"]').click();
    assert.equal(await minimap.locator("[data-npc]:visible").count(),0);
    assert.ok(await page.evaluate(()=>window.qaWalkStreet(147)),"應可回到出生位置");
    await pin(gate).waitFor();
  }
  if(process.env.AMATSU_SHOT){
    await page.waitForTimeout(1200);
    await page.screenshot({path:process.env.AMATSU_SHOT});
  }
  await explore(process.env.AMATSU_STREET,"customGate");
  await panel.click();assert.equal(await tab.count(),0);
  const tabs=()=>page.locator("#charpanel [data-tab]").evaluateAll(nodes=>nodes.map(n=>n.dataset.tab));
  const originalTabs=await tabs();
  assert.ok(originalTabs.includes("equip"));await back.click();
  await setMode(false);assert.equal(await portalCount(),0);
  await checkRoster();
  await setMode(true);assert.equal(await portalCount(),1);
  await page.evaluate(()=>window.qaSwitch(true));
  assert.equal(await portalCount(),0);
  await checkRoster();
  await page.evaluate(()=>window.qaSwitch(false));
  assert.equal(await portalCount(),1);
  if(!cloud){
    await page.evaluate(()=>{window.qaCloud=null;window.dispatchEvent(new Event("survivor-owner-ready"))});
    assert.equal(await portalCount(),0);
    await page.evaluate(()=>window.qaOwner());
    assert.equal(await portalCount(),1);
  }
  if(touch)await page.setViewportSize({width:390,height:844});
  await checkRoster();
  assert.ok(await page.evaluate(()=>window.qaApproachGate()));
  const prompt=page.locator("#lobby-prompt");
  assert.match(await prompt.innerText(),/新關卡入場/);
  const beforeGate=await page.evaluate(()=>window.qaPositions());
  if(process.env.GATE_SHOT)await page.screenshot({path:process.env.GATE_SHOT,animations:"disabled"});
  if(touch)await prompt.tap();
  else await prompt.click();
  await option("離開").waitFor();
  assert.match(await page.locator("#npc-text").innerText(),/15 隻 MVP.*99\.999%/);
  assert.equal(await page.locator("#npc-options button").count(),4);
  await page.waitForFunction(()=>document.querySelector("#npc-text img")?.naturalWidth>0);
  if(process.env.GATE_DIALOG)await page.screenshot({path:process.env.GATE_DIALOG,animations:"disabled"});
  await option("離開").click();
  assert.ok(await page.evaluate(()=>window.qaOldDestination()),"舊傳送指令不應切換或重建主城");
  assert.deepEqual(await page.evaluate(()=>window.qaPositions()),beforeGate);
  assert.equal(await page.locator("#lobby-place b").innerText(),"天津");
  await panel.click();assert.deepEqual(await tabs(),originalTabs);await back.click();
  await setMode(false);
  assert.equal(await portalCount(),0);
  // The postman is also in reach. The shared prompt should now belong to him.
  await page.waitForFunction(()=>window.qaNear()?.[0]==="postman",null,{timeout:5000});
  assert.ok((await prompt.innerText()).includes(await page.evaluate(()=>window.qaNear()[1])));
  assert.doesNotMatch(await prompt.innerText(),/新關卡入場/);
  assert.deepEqual(await page.evaluate(()=>window.qaMoney()),money);
  await checkRoster();
  assert.equal(requests,0);
  await setMode(true);
  const visit=async name=>{
    assert.ok(await page.evaluate(()=>window.qaApproachGate()));
    await prompt.click();await option(name).click();
  };
  denied=true;
  await visit("極限連戰");
  await option("確定").waitFor();
  assert.match(await page.locator("#npc-text").innerText(),/遊戲擁有者/);
  assert.equal(await page.locator("#solo-expedition-source").count(),0);
  await option("確定").click();
  denied=false;
  await visit("勳章強化");
  const upgrades=page.locator("#gauntlet-upgrades");
  await upgrades.waitFor();
  assert.ok(await upgrades.getByText("消耗 100 枚開啟").isDisabled());
  await upgrades.getByText("返回").click();
  await option("極限連戰").click({timeout:4000}).catch(async e=>{console.log("GATE",await page.evaluate(()=>window.qaTrace()));throw e});
  await page.locator("#solo-expedition-source[data-custom-raid]").waitFor({state:"attached",timeout:6000});
  assert.match(await page.locator("#npc-text").innerText(),/通關獲得極限勳章/);
  assert.doesNotMatch(await page.locator("#npc-text").innerText(),/MVP 轉蛋|怪物數量|事件數量|135–138/);
  assert.equal(await page.locator("#npc-text .diff-sliders,#npc-text [data-bank]").count(),0);
  assert.equal(await page.locator("#npc-options .primary").innerText(),"開始挑戰");
  console.log("RAID_SETUP");
  if(process.env.GATE_DIALOG)await page.screenshot({path:process.env.GATE_DIALOG.replace("gate-dialog","gauntlet"),animations:"disabled"});
  await page.locator("#npc-options .primary").click({timeout:5000});
  await page.waitForFunction(()=>window.qaInRaid(),null,{timeout:25000}).catch(async e=>{console.log(await page.evaluate(()=>window.qaTrace()));throw e});
  console.log("RAID_START");
  const [order,perks,capsules]=await page.evaluate(()=>window.qaFinishRaid());
  assert.equal(new Set(order).size,15);
  assert.equal(perks.autoElement,false);assert.equal(capsules,0);
  console.log("RAID_RESULT",order.join(" → "));
  await page.locator("#go-title").waitFor({timeout:5000});
  assert.match(await page.locator("#go-title").innerText(),/極限勳章 × 1/);
  assert.equal(await page.evaluate(()=>window.qaMedals()),1);
  await page.locator("#btn-restart").click({timeout:5000});
  console.log("RAID_RETURN");
  await pin("customGate").waitFor();
  await page.evaluate(()=>window.qaCredit());
  await visit("勳章強化");
  console.log("UPGRADE");
  await upgrades.getByText("消耗 100 枚開啟").click({timeout:4000});
  await upgrades.getByText("已永久開啟").waitFor();
  await upgrades.getByLabel("指定技能").selectOption("endure",{timeout:5000});
  await upgrades.getByLabel("目標減幅").selectOption("95");
  if(process.env.GATE_DIALOG)await page.screenshot({path:process.env.GATE_DIALOG.replace("gate-dialog","upgrades"),animations:"disabled"});
  await upgrades.getByText("消耗 145 枚強化").click();
  await upgrades.getByText(/獨立延遲 −95%/).first().waitFor();
  assert.equal(await page.evaluate(()=>window.qaMedals()),0);
  await upgrades.getByText("返回").click();
  if(cloud){
    await option("世界首領 B").click({timeout:5000});
    await page.getByRole("button",{name:"入場設定",exact:true}).waitFor({timeout:7000});
    if(process.env.GATE_DIALOG)await page.screenshot({path:process.env.GATE_DIALOG.replace("gate-dialog","world-b"),animations:"disabled"});
    await page.getByRole("button",{name:"入場設定",exact:true}).click();
    await page.getByRole("button",{name:"開始挑戰 · 01:00"}).click();
    await page.waitForFunction(()=>document.getElementById("kills")?.textContent.includes("最高 DPS"));
    assert.deepEqual(await page.evaluate(()=>window.qaWorldB()),[true,60,true,"endure",0.5,true]);
    await page.waitForFunction(()=>window.qaBoardCalls.length>=2);
    const calls=await page.evaluate(()=>window.qaBoardCalls);
    assert.deepEqual(calls.map(r=>r[0]),["survivor_world_b_board","survivor_world_b_score"]);
    assert.ok(calls[1][1].points>=1000);
    assert.equal(calls[1][1].hero_id,"port-test");
    assert.equal(calls[1][1].week_key,"2026-12-21");
    await page.locator(".infinite-tower button").filter({hasText:"返回主城"}).click();
    await pin("customGate").waitFor();
  }
  assert.ok(requests>=4);
  assert.equal(requestedVillageMap,false);
  assert.deepEqual(errors,[]);
  console.log("PASS 天津小地圖、角色開關、新斐楊停用、極限連戰 15 波、勳章結算與強化、世界 B 週榜分流");
}finally{await browser?.close();server.closeAllConnections();server.close()}
