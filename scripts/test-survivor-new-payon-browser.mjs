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
  const source=readFileSync(file,"utf8")+"\n"+readFileSync(new URL("./test-fixtures/actors.js",import.meta.url),"utf8");
  res.end((cloud?source:source.replace('return typeof survivorCloud==="undefined"?null:survivorCloud;',
    'return window.qaCloud??null;'))+`
window.qaPlayer=()=>{
 window.qaCloud={verifiedPlayer:()=>"owner",client:{token:async()=>"qa"}};
 window.dispatchEvent(new Event("survivor-session-ready"));
};
window.qaPort=async()=>{
 const c=survivorPreviewCharacter("swordsman");c.dev=false;c.id="port-test";c.jobLevel=30;c.roSkills={provoke:5,endure:5};
 const other=structuredClone(c);other.id="other-character";other.slot=1;
 sd([c,other]);ve("splash");await os(c.id);
};
window.qaSwitch=other=>os(other?"other-character":"port-test");
window.qaChaser=()=>{
 const weapon={itemId:510242,uid:"chaser-dagger",quality:2,refine:12,equipmentGrade:"A",cards:Array(ig(510242,2)).fill(null)};
 const c={...survivorPreviewCharacter("rogue"),name:"深淵追跡者",id:"qa-chaser",slot:2,dev:false,starterGiven:true,
  level:285,jobLevel:65,upperJob:"abyss_chaser",priorJobLevel:70,advanced:true,rebirthJob:"rogue",rebirths:1,
  highProgress:{thief:{level:50,skills:{}},rogue:{level:70,skills:{}}},equipped:{weapon:weapon.uid},
  roSkills:{ro_abc_abyss_square:5,ro_abc_abyss_flame:5,ro_abc_from_the_abyss:5,ro_abc_abyss_slayer:10,ro_abc_unlucky_rush:5,ro_abc_frenzy_shot:5}};
 const w=Pt();
 Yo({...w,inventory:[...w.inventory,weapon]});
 sd([...Tn(),c]);
 survivorUi.update({attackDisabled:{...survivorUi.preferences.attackDisabled,[survivorSupportPreferenceKey(c,true)]:["ro_abc_unlucky_rush"]}});
 gauntletUpgrades(c.id,()=>false);
};
window.qaMedals=()=>gauntletMedals(Pt());
window.qaCredit=()=>{
 const w=Pt();
 Yo({...w,raidMaterials:{...w.raidMaterials,980200:245}});
};
window.qaInRaid=()=>W?.script?.survivorRaid?.custom&&W.state==="playing";
window.qaTrace=()=>[W?.stageId,W?.state,W?.script?.survivorExpedition,document.body.innerText.slice(-380)];
// Exercise the normal local receipt path, without contacting a real save slot.
const qaOfflineCloud=survivorOfflineCloud,qaNow=Date.now;
window.qaOfflineClock=runs=>{
 if(runs==null){survivorOfflineCloud=qaOfflineCloud;Date.now=qaNow;return}
 survivorOfflineCloud=()=>null;
 const session=Pt().offline;
 const now=runs?session.start+1000*runs*session.template.time/session.template.speed:qaNow();
 Date.now=()=>now;
};
window.qaOfflineReceipt=async()=>{
 const {token,template}=Pt().offline;
 let duplicate=false;
 try{await survivorClaimOffline(token,()=>{})}catch{duplicate=true}
 return [template.source.customRaid,template.mvps.length,duplicate,gauntletMedals(Pt()),Pt().mvpCapsules];
};
window.qaFinishRaid=()=>{
 const g=W;
 g.god=true;g.time=120;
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
window.qaTalkNpc=id=>ce.npcs.find(n=>n.id===id).onTalk();
window.qaThrone=()=>W?.script?.survivorRaid?.sourceId==="thor_v03"&&W.state==="playing";
window.qaCheckPerks=world=>{
 const g=world?svCoreTraining.game:W;
 const target={Element:"Fire",ElementLevel:2},normal=survivorOutgoingRate({},"Fire",target);
 const rate=survivorOutgoingRate(g,"Fire",target);
 const value=[gauntletMode(g),survivorIndependentCooldown(g,{id:"endure"}),rate===normal,rate===towerMaxRate("Fire",2)];
 const before=g.survivorCustomPerks;
 g.survivorCustomPerks={mode:world?"worldB":"gauntlet",level:95,skill:"endure",autoElement:true};
 value.push(survivorIndependentCooldown(g,{id:"endure"}),survivorOutgoingRate(g,"Fire",target)===normal);
 if(before)g.survivorCustomPerks=before;else delete g.survivorCustomPerks;
 return value;
};
window.qaReturn=world=>{
 if(!world){Pc(false,true);return}
 const g=svCoreTraining.game;g.god=true;g.logDamage("qa","qa",1000);g.tick(g.towerRun.deadline-g.time);
};
window.qaWorldB=()=>{
 const g=svCoreTraining.game,run=g.towerRun;
 const target={Element:"Fire",ElementLevel:2},neutral=survivorOutgoingRate({},"Fire",target);
 const rate=survivorOutgoingRate(g,"Fire",target);
 const info=[run.worldB,run.deadline-run.started,g.survivorCustomPerks.autoElement,g.survivorCustomPerks.level,
  survivorIndependentCooldown(g,{id:"endure"}),rate>neutral&&rate===towerMaxRate("Fire",2)];
 g.god=true;g.logDamage("qa","qa",1000);g.tick(run.deadline-g.time);
 return info;
};
window.qaApproachGate=(key="customGate")=>{
 const gate=ce.npcs.find(n=>n.id===key);
 // Stay outside the 60-unit auto-talk radius so we can test the prompt itself.
 ce.moveTo(gate.x+20,gate.y+76);
 for(let step=0;step<360&&ce.movePath;step++)ce.tick(1/60);
 if(ce.near!==gate)throw Error(JSON.stringify({key,near:ce.near?.id,player:[ce.player.x,ce.player.y],npcs:ce.npcs.filter(n=>n.id.startsWith("custom")).map(n=>[n.id,n.x,n.y])}));
 return true;
};
window.qaOldDestination=async()=>{
 const original=ce;
 await os(pc,"custom_payon");
 return ce===original;
};
window.qaTown=()=>ce?.npcs.map(n=>n.id);
window.qaNpcArt=()=>["npc_guard","npc_jeweler"].map(sprite=>{
 const sheet=re.sheet(sprite);
 return ce.npcs.filter(n=>sheet&&n.view.children.some(child=>child.sheet===sheet)).map(n=>n.id);
});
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
  await createRequire(import.meta.url)("./test-survivor-rune-menu-browser.cjs")(browser,touch?390:1280,true);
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
          if(method==="survivor_world_b_board"||method==="survivor_week_board")return Response.json({boss:"golden_thief_bug",week:"2026-12-21",best:0,leaders:[]});
          if(method==="survivor_world_b_score"||method==="survivor_week_score")return Response.json({best:body.points,mailed:false});
        }
        return Response.json([]);
      };
    },{host:new URL(config.url).host,id:owner});
    await page.route(origin+"/gate/status",r=>r.fulfill({json:{user:owner,admin:false,expires:Date.now()+30*86400000}}));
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
  const portalCount=async()=>{
    const found=await page.evaluate(()=>window.qaTown()?.filter(n=>["customGate","customWorld","customMedals"].includes(n)));
    if(found.length)assert.deepEqual(found.sort(),["customGate","customMedals","customWorld"]);
    return found.length?1:0;
  };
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
    assert.match(await page.locator("#custom-setting").innerText(),/渡橋使者.*世界首領 B.*勳章強化/);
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
    await page.evaluate(()=>window.qaPlayer());
  }
  assert.equal(await portalCount(),0);
  await checkRoster();
  await panel.click();assert.equal(await tab.count(),0);await back.click();
  await setMode(true);assert.equal(await portalCount(),1);
  assert.deepEqual(await page.evaluate(()=>window.qaFarStreet()),[316,316,true,true]);
  // This optional notice also removes itself after 12 s. An isVisible()
  // followed by a Playwright click can wait forever for a second notice.
  await page.evaluate(()=>{
    const notice=document.getElementById("christmas-notice");
    if(!notice)return;
    const later=[...notice.querySelectorAll("button")].find(b=>b.textContent==="稍後");
    if(!later)throw Error("找不到活動公告的稍後按鈕");
    later.click();
  });
  await page.locator("#christmas-notice").waitFor({state:"detached",timeout:3000});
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
    await page.evaluate(()=>{window.qaCloud=null;window.dispatchEvent(new Event("survivor-session-ready"))});
    assert.equal(await portalCount(),0);
    await page.evaluate(()=>window.qaPlayer());
    assert.equal(await portalCount(),1);
  }
  if(touch)await page.setViewportSize({width:390,height:844});
  await checkRoster();
  assert.ok(await page.evaluate(()=>window.qaApproachGate()));
  const prompt=page.locator("#lobby-prompt");
  assert.match(await prompt.innerText(),/極限連戰/);
  const beforeGate=await page.evaluate(()=>window.qaPositions());
  const points=Object.fromEntries(beforeGate.points.map(([id,x,y])=>[id,{x,y}]));
  assert.ok(points.customGate.y<points.customWorld.y);
  assert.equal(points.customWorld.y,points.customMedals.y);
  assert.ok(points.customWorld.x<points.customMedals.x);
  assert.deepEqual(await page.evaluate(()=>window.qaNpcArt()),[["customWorld"],["customMedals"]]);
  if(process.env.GATE_SHOT)await page.screenshot({path:process.env.GATE_SHOT,animations:"disabled"});
  if(touch)await prompt.tap();
  else await prompt.click();
  // The guide opens the route menu even below Base 285.
  const gauntlet=option("極限連戰");
  if(touch)await gauntlet.tap();
  else await gauntlet.click();
  await page.locator("#stages").waitFor();
  assert.equal(await page.locator("#stages .stg-bosses .stg-boss").count(),15);
  assert.match(await page.locator("#stg-detail").innerText(),/每隻 MVP 各計時 10 分鐘/);
  if(process.env.GATE_DIALOG)await page.screenshot({path:process.env.GATE_DIALOG,animations:"disabled"});
  await page.locator("#stg-close").click();
  assert.ok(await page.evaluate(()=>window.qaOldDestination()),"舊傳送指令不應切換或重建主城");
  assert.deepEqual(await page.evaluate(()=>window.qaPositions()),beforeGate);
  assert.equal(await page.locator("#lobby-place b").innerText(),"天津");
  await panel.click();assert.deepEqual(await tabs(),originalTabs);await back.click();
  await setMode(false);
  assert.equal(await portalCount(),0);
  await page.waitForFunction(()=>!window.qaNear()?.[0]?.startsWith("custom"),null,{timeout:5000});
  assert.ok(!await prompt.isVisible()||!(/極限連戰|世界首領 B|勳章強化/.test(await prompt.innerText())));
  assert.deepEqual(await page.evaluate(()=>window.qaMoney()),money);
  await checkRoster();
  assert.equal(requests,1);
  await setMode(true);
  const visit=async name=>{
    const id={"極限連戰":"customGate","世界首領 B":"customWorld","勳章強化":"customMedals"}[name];
    assert.ok(await page.evaluate(id=>window.qaApproachGate(id),id),name);
    await prompt.click();
    if(id==="customGate"&&!denied)await gauntlet.click();
  };
  denied=true;
  await visit("極限連戰");
  await option("確定").waitFor();
  assert.match(await page.locator("#npc-text").innerText(),/帳號登入/);
  assert.equal(await page.locator("#solo-expedition-source").count(),0);
  await option("確定").click();
  denied=false;
  await visit("勳章強化");
  const upgrades=page.locator("#gauntlet-upgrades");
  await upgrades.waitFor();
  assert.ok(await upgrades.locator(".gm-buy").isDisabled());
  assert.ok(await upgrades.getByText("最大").isDisabled());
  await upgrades.getByLabel("選擇 95%").click();
  assert.equal(await upgrades.locator(".gm-left").innerText(),"還差 145 枚");
  assert.ok(await upgrades.locator(".gm-apply").isDisabled());
  await upgrades.getByText("返回").click();
  await page.evaluate(()=>window.qaChaser());
  const skillRow=id=>upgrades.locator('.gm-preview tr[data-skill="'+id+'"]');
  const cells=id=>skillRow(id).locator("td").allTextContents();
  assert.ok(await skillRow("ro_abc_abyss_square").isVisible());
  assert.deepEqual(await cells("ro_abc_abyss_square"),["深淵墳場 Lv.5","2 秒","2 秒"]);
  await upgrades.getByLabel("選擇 95%").click();
  assert.deepEqual(await cells("ro_abc_abyss_square"),["深淵墳場 Lv.5","2 秒","0.1 秒"]);
  assert.deepEqual(await cells("ro_abc_abyss_flame"),["深淵之焰 Lv.5","0.5 秒","0.025 秒"]);
  assert.deepEqual(await cells("ro_abc_unlucky_rush"),["不幸衝擊 Lv.5未攜帶","0.25 秒","0.0125 秒"]);
  assert.deepEqual(await cells("ro_abc_frenzy_shot"),["狂暴射擊 Lv.5","裝備不符"]);
  assert.deepEqual(await cells("sand_attack"),["噴砂 Lv.1","無獨立延遲"]);
  assert.deepEqual(await cells("ro_abc_from_the_abyss"),["萬丈深淵 Lv.5","進場常駐"]);
  assert.deepEqual(await cells("ro_abc_abyss_slayer"),["深淵殺手 Lv.10","進場常駐"]);
  assert.ok(await upgrades.locator(".gm-table").evaluate(el=>el.scrollWidth<=el.clientWidth));
  if(process.env.GATE_DIALOG)await page.screenshot({path:process.env.GATE_DIALOG.replace("gate-dialog","chaser"),animations:"disabled"});
  await upgrades.getByText("返回").click();
  await visit("極限連戰");
  const stage=page.locator("#stages"),bossCards=stage.locator(".stg-bosses .stg-boss");
  await stage.waitFor({timeout:7000});
  assert.equal(await stage.locator(".stg-card").count(),1);
  assert.equal(await bossCards.count(),15);
  assert.equal(await stage.locator(".stg-loots img").count(),1);
  assert.equal(await bossCards.filter({hasText:"減傷 99.995%"}).count(),15);
  assert.doesNotMatch(await stage.locator("#stg-detail").innerText(),/轉蛋|黑炎龍|22%/);
  assert.ok(!await page.locator("#stg-offline").isVisible());
  if(process.env.GATE_DIALOG){
    await page.mouse.move(10,10);
    await page.screenshot({path:process.env.GATE_DIALOG.replace("gate-dialog","chain-stage"),animations:"disabled"});
  }
  await page.locator("#stg-go").click();
  await page.locator("#solo-expedition-source[data-custom-raid]").waitFor({state:"attached",timeout:6000});
  const info=page.locator("#npc-text .gauntlet-info");
  assert.match(await info.innerText(),/全程減傷 99\.995%\s*通關獲得極限勳章 × 1/);
  assert.match(await info.locator("p").innerText(),/每隻 MVP 各計時 10 分鐘。\s*逾時技能預告逐漸縮短、範圍逐漸擴大。/);
  // A <br> in the horizontal loot strip used to squeeze this note beside the reward.
  const checkLayout=async()=>{
    const layout=await info.evaluate(box=>{
      const header=box.querySelector("strong").getBoundingClientRect();
      const note=box.querySelector("p"),rect=note.getBoundingClientRect();
      return {below:rect.top>=header.bottom,wide:rect.width>=header.width-1,
        lines:Math.round(rect.height/parseFloat(getComputedStyle(note).lineHeight)),
        fits:box.scrollWidth<=box.clientWidth&&box.closest(".solo-map-fields").scrollWidth<=box.closest(".solo-map-fields").clientWidth};
    });
    assert.ok(layout.below&&layout.wide&&layout.fits&&layout.lines<=3,JSON.stringify(layout));
  };
  await checkLayout();
  if(touch){
    const viewport=page.viewportSize();
    await page.setViewportSize({width:320,height:640});
    await checkLayout();
    await page.setViewportSize(viewport);
  }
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
  await page.evaluate(()=>window.qaOfflineClock(0));
  // The runner can spend over 5 s completing the click after the 15-boss raid.
  // Use the raid entry budget and verify the dialog and receipt separately.
  await page.locator("#solo-offline-start").click({timeout:25000});
  const offline=page.locator("#solo-offline");
  await offline.waitFor({timeout:6000});
  await page.evaluate(()=>window.qaOfflineClock(2.5));
  await offline.getByText("停止並領取 2 場",{exact:true}).waitFor({timeout:7000});
  await offline.locator(".retained").getByText("極限勳章").waitFor({timeout:5000});
  assert.equal(await page.evaluate(()=>window.qaMedals()),1,"預覽不可入庫");
  if(process.env.GATE_DIALOG)await page.screenshot({path:process.env.GATE_DIALOG.replace("gate-dialog","offline"),animations:"disabled"});
  await offline.getByText("停止並領取 2 場",{exact:true}).click();
  await offline.getByText("已領取 2 場",{exact:true}).waitFor({timeout:6000});
  assert.match(await offline.locator("output").innerText(),/極限勳章 × 2/);
  assert.deepEqual(await page.evaluate(()=>window.qaOfflineReceipt()),[true,15,true,3,0]);
  await page.evaluate(()=>window.qaOfflineClock(null));
  await offline.getByText("返回主城",{exact:true}).click();
  console.log("RAID_RETURN");
  await pin("customGate").waitFor();
  await visit("極限連戰");
  await page.locator("#stg-offline").waitFor({timeout:6000});
  assert.match(await page.locator("#stg-offline").innerText(),/離線掛機 · 極限連戰/);
  await page.locator("#stg-close").click();
  console.log("GAUNTLET_OFFLINE_OK");
  await page.evaluate(()=>window.qaCredit());
  await visit("勳章強化");
  console.log("UPGRADE");
  await upgrades.locator(".gm-buy").click({timeout:4000});
  await upgrades.getByText("已永久開啟").waitFor();
  assert.equal(await upgrades.locator("select").count(),0);
  assert.ok(await upgrades.getByText("全技能獨立延遲",{exact:true}).isVisible());
  await upgrades.getByLabel("選擇 80%").click();
  assert.equal(await upgrades.locator(".gm-price b").innerText(),"90");
  await upgrades.getByLabel("提高 1%").click();
  assert.equal(await upgrades.locator(".gm-price b").innerText(),"93");
  await upgrades.getByLabel("降低 1%").click();
  await upgrades.getByText("最大").click();
  assert.equal(await upgrades.locator(".gm-price b").innerText(),"145");
  const row=upgrades.locator(".gm-preview tbody tr").filter({hasText:"霸體"});
  assert.deepEqual(await row.locator("td").allTextContents(),["霸體 Lv.5","10 秒","0.5 秒"]);
  assert.ok(await upgrades.evaluate(el=>el.scrollWidth<=el.clientWidth));
  assert.equal(await upgrades.locator(".gm-icon img").count(),1);
  if(process.env.GATE_DIALOG)await page.screenshot({path:process.env.GATE_DIALOG.replace("gate-dialog","upgrades"),animations:"disabled"});
  await upgrades.getByText("確認強化").click();
  await upgrades.getByText("已達上限").waitFor({timeout:6000});
  assert.equal(await page.evaluate(()=>window.qaMedals()),0);
  await upgrades.getByText("返回").click();
  if(cloud){
    await visit("世界首領 B");
    await page.getByRole("button",{name:"入場設定",exact:true}).waitFor({timeout:7000});
    if(process.env.GATE_DIALOG)await page.screenshot({path:process.env.GATE_DIALOG.replace("gate-dialog","world-b"),animations:"disabled"});
    await page.getByRole("button",{name:"入場設定",exact:true}).click();
    await page.getByRole("button",{name:"開始挑戰 · 01:00"}).click();
    await page.waitForFunction(()=>document.getElementById("kills")?.textContent.includes("最高 DPS"));
    assert.deepEqual(await page.evaluate(()=>window.qaCheckPerks(true)),["worldB",0.5,false,true,0.5,false]);
    assert.deepEqual(await page.evaluate(()=>window.qaWorldB()),[true,60,true,95,0.5,true]);
    await page.waitForFunction(()=>window.qaBoardCalls.length>=2);
    const calls=await page.evaluate(()=>window.qaBoardCalls);
    assert.deepEqual(calls.map(r=>r[0]),["survivor_world_b_board","survivor_world_b_score"]);
    assert.ok(calls[1][1].points>=1000);
    assert.equal(calls[1][1].hero_id,"port-test");
    assert.equal(calls[1][1].week_key,"2026-12-21");
    await page.locator(".infinite-tower button").filter({hasText:"返回主城"}).click();
    await pin("customGate").waitFor();

    // Same hero, both purchases active, same weekly MVP and same source map.
    await page.evaluate(()=>window.qaTalkNpc("worldGuide"));
    await page.getByRole("button",{name:"入場設定",exact:true}).click();
    await page.getByRole("button",{name:"開始挑戰 · 01:00"}).click();
    await page.waitForFunction(()=>document.getElementById("kills")?.textContent.includes("最高 DPS"));
    assert.deepEqual(await page.evaluate(()=>window.qaCheckPerks(true)),[null,10,true,false,10,true]);
    await page.evaluate(()=>window.qaReturn(true));
    await page.waitForFunction(()=>window.qaBoardCalls.length>=4);
    assert.deepEqual(await page.evaluate(()=>window.qaBoardCalls.slice(2).map(x=>x[0])),["survivor_week_board","survivor_week_score"]);
    await page.locator(".infinite-tower button").filter({hasText:"返回主城"}).click();
    await pin("customGate").waitFor();
    console.log("WORLD_AND_B_ISOLATED");
  }
  await visit("極限連戰");
  await page.locator("#stg-go").click();
  await page.locator("#npc-options .primary").click();
  await page.waitForFunction(()=>window.qaInRaid());
  assert.deepEqual(await page.evaluate(()=>window.qaCheckPerks(false)),["gauntlet",0.5,false,true,0.5,false]);
  await page.evaluate(()=>window.qaReturn(false));
  await page.locator("#btn-restart").click();
  await pin("customGate").waitFor();
  await page.evaluate(()=>window.qaTalkNpc("raidGuide"));
  await stage.locator(".stg-card").filter({hasText:"黑炎王座"}).click();
  assert.ok(!await page.locator("#stg-offline").isVisible());
  assert.equal(await stage.locator(".stg-card").filter({hasText:"極限連戰"}).count(),0);
  assert.equal(await bossCards.count(),7);
  assert.match(await stage.locator("#stg-detail").innerText(),/黑炎龍/);
  if(process.env.GATE_DIALOG)await page.screenshot({path:process.env.GATE_DIALOG.replace("gate-dialog","throne-stage"),animations:"disabled"});
  await page.locator("#stg-go").click();
  await page.locator("#npc-options .primary").click();
  await page.waitForFunction(()=>window.qaThrone());
  assert.deepEqual(await page.evaluate(()=>window.qaCheckPerks(false)),[null,10,true,false,10,true]);
  console.log("THRONE_AND_CHAIN_ISOLATED");
  assert.ok(requests>=4);
  assert.equal(requestedVillageMap,false);
  assert.deepEqual(errors,[]);
  console.log("PASS 天津小地圖、角色開關、新斐楊停用、極限連戰 15 波、勳章結算與強化、世界 B 週榜分流");
}finally{await browser?.close();server.closeAllConnections();server.close()}
