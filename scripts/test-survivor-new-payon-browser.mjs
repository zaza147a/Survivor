// Exercise the real packed town and gate with a throwaway, local save.
import {createRequire} from "node:module";
import {readFileSync,statSync} from "node:fs";
import {createServer} from "node:http";
import {resolve,extname,sep} from "node:path";
import assert from "node:assert/strict";
import {once} from "node:events";
const {chromium}=createRequire(import.meta.url)("playwright");
const root=resolve(process.argv[2]);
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
 const c=survivorPreviewCharacter("swordsman");c.dev=false;c.id="port-test";
 const other=structuredClone(c);other.id="other-character";other.slot=1;
 sd([c,other]);ve("splash");await os(c.id);
};
window.qaSwitch=other=>os(other?"other-character":"port-test");
window.qaTalk=key=>ce.npcs.find(n=>n.id===key).onTalk();
window.qaTown=()=>ce?.npcs.map(n=>n.id);
window.qaPositions=()=>{
 const {walk,player,npcs}=ce;
 return {width:walk.w*32,height:walk.h*32,points:[player,...npcs].map((p,i)=>[i?p.id:"self",p.x,p.y])};
};
window.qaVillage=()=>ce?.customCity&&ce.npcs.map(n=>[n.id,ce.walk.impactClear(ce.player.x,ce.player.y,n.x,n.y)]);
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
      window.fetch=(url,opts)=>String(url).includes(".supabase.co/")?Promise.resolve(Response.json([])):original(url,opts);
    },{host:new URL(config.url).host,id:owner});
    await page.route(origin+"/gate/status",r=>r.fulfill({json:{user:owner,admin:true,expires:Date.now()+30*86400000}}));
  }
  let grant=false,requests=0;
  await page.route(origin+"/gate/custom",route=>{
    requests++;
    assert.equal(route.request().headers().authorization,"Bearer qa");
    return grant?route.fulfill({json:{user:owner}}):route.fulfill({status:403});
  });
  await page.routeWebSocket("**/*",ws=>ws.close());
  page.setDefaultTimeout(60000);
  const errors=[];
  page.on("pageerror",e=>{console.error(e.stack);errors.push(e.message)});
  let requestedVillageMap=false;
  page.on("request",req=>{
    if(req.url().includes("/maps/custom_payon/minimap"))requestedVillageMap=true;
  });
  await page.goto(origin,{waitUntil:"domcontentloaded"});
  await page.locator("#sp-play.ready").waitFor();
  await page.evaluate(()=>window.qaPort());
  const money=await page.evaluate(()=>window.qaMoney());
  const talk=key=>page.evaluate(k=>window.qaTalk(k),key);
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
    const folder=await page.evaluate(()=>window.qaVillage()?"custom_payon":"prontera_plaza");
    assert.ok((await minimap.locator("img").getAttribute("src")).includes("/"+folder+"/minimap"));
    const ids=await minimap.locator("[data-npc]").evaluateAll(nodes=>nodes.map(n=>n.dataset.npc));
    assert.deepEqual(ids.sort(),(await page.evaluate(()=>window.qaTown())).sort());
  }
  async function checkFullMap(){
    // Check the rendered marker centres against the walk grid, including Payon's side margins.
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
  async function setMode(enabled,returning=false){
    await options.click();
    await page.locator("#custom-setting").waitFor();
    assert.equal(await toggle.isChecked(),!enabled);
    await page.locator("#custom-setting b").click();
    assert.equal(await toggle.isChecked(),enabled);
    if(!returning)await closeOptions.click();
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
  async function enter(){
    await talk("customGate");
    await option("前往新斐楊").click();
  }
  await enter();
  await option("確定").click();
  assert.ok(!await page.evaluate(()=>window.qaVillage()));
  assert.equal(requestedVillageMap,false);
  grant=true;
  if(touch)await page.setViewportSize({width:390,height:844});
  await enter();
  await page.waitForFunction(()=>window.qaVillage());
  assert.equal(await page.locator("#lobby-place b").innerText(),"新斐楊");
  await checkRoster();
  assert.equal(requestedVillageMap,true);
  assert.equal(await pin("payonGuide").getAttribute("aria-label"),"關卡引導員");
  assert.deepEqual(await page.evaluate(()=>window.qaFarStreet()),[300,360,true,true]);
  assert.deepEqual(await page.evaluate(()=>window.qaVillage()),[["customReturn",true],["payonGuide",true]]);
  if(process.env.PAYON_SHOT){
    await page.waitForTimeout(1200);
    await page.screenshot({path:process.env.PAYON_SHOT});
  }
  await explore(process.env.PAYON_STREET,"customReturn");
  await panel.click();assert.deepEqual(await tabs(),originalTabs);await back.click();
  await talk("payonGuide");
  await option("離開").waitFor();
  assert.match(await page.locator("#npc-text").innerText(),/尚無開放的關卡/);
  assert.equal(await page.locator("#npc-options button").count(),1);
  await option("離開").click();
  await talk("customReturn");
  await option("返回天津").click();
  await page.waitForFunction(()=>window.qaTown()?.includes("customGate"));
  assert.equal(await page.locator("#lobby-place b").innerText(),"天津");
  await checkRoster();
  await enter();
  await page.waitForFunction(()=>window.qaVillage());
  await setMode(false,true);
  await page.waitForFunction(()=>window.qaTown()?.includes("captain"));
  assert.equal(await portalCount(),0);
  assert.deepEqual(await page.evaluate(()=>window.qaMoney()),money);
  await checkRoster();
  assert.equal(requests,3);
  assert.deepEqual(errors,[]);
  console.log("PASS 兩城小地圖座標、NPC 標記、移動、收合、入城授權、角色設定、往返天津、引導員、原版角色面板與關閉入口");
}finally{await browser?.close();server.closeAllConnections();server.close()}
