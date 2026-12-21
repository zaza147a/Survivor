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
let requests=0,mode="offline";
const server=createServer((req,res)=>{
  const path=new URL(req.url,"http://localhost").pathname;
  const file=resolve(root,"."+(path==="/" ? "/index.html":path));
  if(!file.startsWith(root+sep)||!statSync(file,{throwIfNoEntry:false})?.isFile()){
    res.writeHead(404).end();return;
  }
  if(path.startsWith("/assets/plaza-")){
    requests++;
    res.setHeader("Cache-Control","no-store");
    if(mode==="offline")return res.writeHead(503).end();
    if(mode==="truncated"){mode="ok";return res.end("broken")}
  }
  if(path.endsWith("/main-B5fPZH1M.js")){
    res.setHeader("Content-Type","text/javascript");
    return res.end(readFileSync(file,"utf8").replace("registerPostman(town,e,survivorCloud,", "registerPostman(town,e,window.qaMail(survivorCloud),")+`
// This fixture uses a local mail account, never a live multiplayer room.
window.qaCalls=0;
window.qaMail=cloud=>{
 const {client,sync}=cloud;

 if(window.qaCalls)return cloud;
 const old=Object.getOwnPropertyDescriptor(client,"account");
 window.qaExit=()=>{sync.pause();Object.defineProperty(client,"account",old)};
 Object.defineProperty(client,"account",{configurable:true,value:{id:crypto.randomUUID(),username:"qa"}});
 let row={payload:sync.local().payload,revision:1,updated_at:new Date().toISOString()};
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
  wallet.cards[4001]=(wallet.cards[4001]||0)+1;
  next.data[key]=JSON.stringify(wallet);
  return client.write(next,rev);
 };
 window.qaWallet=()=>[Pt().zeny,Pt().mvpCapsules,st("town-test").cards[4001]??0];
 window.qaSynced=()=>sync.local().identity===sync.remote.identity;
 window.qaLinked=sync.compare();
 return cloud;
};
window.qaPost=()=>ce.npcs.find(n=>n.id==="postman").onTalk();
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
  const errors=[];
  page.on("pageerror",err=>errors.push(err.message));
  await page.goto("http://127.0.0.1:"+server.address().port+"/",{waitUntil:"domcontentloaded"});
  const ready=()=>page.locator("#sp-play.ready").waitFor({timeout:45000});
  page.on("console",m=>{if(m.type()==="error")console.log(m.text().slice(0,500))});
  await ready();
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
  for(const [,id] of sources.matchAll(/\.addNpc\("[^"]+","(npc_[^"]+)"/g)){
    const path=manifest.sprites[id];
    const file=JSON.parse(readFileSync(resolve(root,"assets",path),"utf8")).image;
    const pixels=readFileSync(resolve(root,"assets",path,"..",file)).toString("base64");
    assert.ok(!sprites.has(pixels),"repeated NPC "+id);
    sprites.add(pixels);
  }
  assert.equal(sprites.size,spots.length);
  assert.equal(new Set(spots.map(([,x,y])=>x+","+y)).size,spots.length);
  assert.equal(await page.locator("#lobby-place b").innerText(),"天津");
  if(process.env.TOWN_SHOT)await page.screenshot({path:process.env.TOWN_SHOT});
  console.log("TOWN_NPCS",JSON.stringify(spots));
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
    assert.equal(await page.locator("#mb-list button").count(),0);
    await page.locator("#mb-close").click();
    assert.deepEqual(await page.evaluate(()=>window.qaWallet()),[before[0]+100,before[1]+5,before[2]+1]);
    assert.ok(await page.evaluate(()=>window.qaSynced()));
    await page.evaluate(()=>window.qaExit());
    console.log("NPC_MAIL_OK");
  }
  await page.evaluate(()=>window.enterTestCity());
  assert.equal(requests,5);
  assert.equal(await page.evaluate(()=>localStorage.getItem("qa-sentinel")),"unchanged");
  assert.ok((await page.evaluate(()=>window.cityState())).ready);
  console.log("TOWN_REENTER_OK");
  await page.evaluate(()=>{window.stallNextCity();return window.enterTestCity()});
  await page.getByRole("button",{name:"返回選角"}).click();
  await page.locator("#charselect").waitFor({state:"visible"});
  await page.evaluate(()=>window.finishLate());
  await page.waitForTimeout(300);
  const late=await page.evaluate(()=>window.cityState());
  assert.ok(!late.active&&!late.loading);
  assert.deepEqual(errors,[]);
  console.log("TOWN_TIMEOUT_EXIT_OK");
}finally{
  await browser?.close();
  server.close();
}
