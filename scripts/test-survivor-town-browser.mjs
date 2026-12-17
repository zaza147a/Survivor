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
    return res.end(readFileSync(file,"utf8")+`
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
