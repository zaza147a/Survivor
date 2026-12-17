// Exercise the unmodified entry point and actual texture decoding in an isolated profile.
import {createRequire} from "node:module";
import {readFileSync,statSync} from "node:fs";
import {createServer} from "node:http";
import {resolve,extname,sep} from "node:path";
import assert from "node:assert/strict";
import {once} from "node:events";
const {chromium}=createRequire(import.meta.url)("playwright");
const root=resolve(process.argv[2]);
const types={".js":"text/javascript",".mjs":"text/javascript",".css":"text/css",".html":"text/html",".png":"image/png",".json":"application/json"};
const attempts=new Map();
let broken,permanent=false;
const server=createServer((req,res)=>{
  const path=new URL(req.url,"http://localhost").pathname;
  const file=resolve(root,"."+(path==="/" ? "/index.html":path));
  if(!file.startsWith(root+sep)||!statSync(file,{throwIfNoEntry:false})?.isFile()){
    res.writeHead(404).end();return;
  }
  if(path.startsWith("/assets/start-")){
    const count=(attempts.get(path)??0)+1;
    attempts.set(path,count);
    broken??=path;
    // Keep the fault-injected pack uncached so the next load reaches the 404.
    res.setHeader("Cache-Control",path===broken?"no-store":"public, max-age=3600");
    if(path===broken&&(permanent||count===1)){
      res.writeHead(permanent?404:503).end();return;
    }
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
  await ready();
  assert.equal(attempts.get(broken),2);
  assert.ok(attempts.size>1&&attempts.size<30);
  for(const [url,n] of attempts)if(url!==broken)assert.equal(n,1);
  console.log("Recovered interrupted download",attempts.size,"packs");
  await page.evaluate(()=>localStorage.setItem("qa-sentinel","unchanged"));
  permanent=true;
  attempts.clear();
  await page.reload({waitUntil:"domcontentloaded"});
  await page.locator("#sp-play").filter({hasText:"素材版本已更新"}).waitFor();
  assert.equal(attempts.get(broken),3);
  assert.equal(attempts.size,1,"healthy startup packs should be reused");
  permanent=false;
  await page.locator("#sp-play").click();
  await ready();
  assert.equal(await page.evaluate(()=>localStorage.getItem("qa-sentinel")),"unchanged");
  await page.reload({waitUntil:"domcontentloaded"});
  await ready();
  assert.deepEqual(errors,[]);
  console.log("Version retry and page reload passed");
}finally{
  await browser?.close();
  server.close();
}
