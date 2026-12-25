// Exercise the unmodified entry point and actual texture decoding in an isolated profile.
import {createRequire} from "node:module";
import {readFileSync,statSync} from "node:fs";
import {createServer} from "node:http";
import {resolve,extname,sep} from "node:path";
import assert from "node:assert/strict";
import {once} from "node:events";
import {mkdtempSync,rmSync} from "node:fs";
import {tmpdir} from "node:os";
const {chromium}=createRequire(import.meta.url)("playwright");
const root=resolve(process.argv[2]);
const cloud=statSync(resolve(root,"build/survivor-cloud.mjs"),{throwIfNoEntry:false});
// The isolated CI build can use a different project from the deployed gate.
const config=cloud?JSON.parse(readFileSync(resolve(root,"build/main-B5fPZH1M.js"),"utf8")
  .match(/const survivorCloudConfig=(\{[^;]+\});/)[1]):JSON.parse(readFileSync(new URL("../wrangler.json",import.meta.url))).vars;

const sessionKey="survivor-cloud.session."+new URL(config.url??config.URL).host;
const types={".js":"text/javascript",".mjs":"text/javascript",".css":"text/css",".html":"text/html",".webp":"image/webp",".png":"image/png",".json":"application/json"};
const attempts=new Map(),downloads=new Map(),reused=new Set();
let broken,permanent=false,admin=false;
const server=createServer((req,res)=>{
  const path=new URL(req.url,"http://localhost").pathname;
  if(path==="/login"){
    res.setHeader("Content-Type","text/html; charset=utf-8");
    res.end(readFileSync(new URL("../gate/login.html",import.meta.url),"utf8")
      .replace("__PUBLIC_CONFIG__",JSON.stringify({url:config.url??config.URL,key:config.key??config.KEY})));
    return;
  }
  if(path.startsWith("/gate/")){
    res.setHeader("Content-Type","application/json");
    res.end(JSON.stringify({user:"qa",admin,expires:Date.now()+30*86400000}));
    return;
  }
  if(/^\/qa-original\/(sprites|cards|atlas)\/[a-zA-Z0-9_]+\.png$/.test(path)){
    const original=new URL("../client/assets/"+path.slice("/qa-original/".length),import.meta.url);
    res.setHeader("Content-Type","image/png");
    res.end(readFileSync(original));
    return;
  }
  const file=resolve(root,"."+(path==="/" ? "/index.html":path));
  if(!file.startsWith(root+sep)||!statSync(file,{throwIfNoEntry:false})?.isFile()){
    res.writeHead(404).end();return;
  }
  if((path.startsWith("/build-")||path.startsWith("/assets/start-"))&&path!==broken&&
     (!path.startsWith("/assets/start-")||broken)){
    const tag='W/"sv-'+path.slice(1)+'"';
    res.setHeader("Cache-Control","private, no-cache, must-revalidate");
    res.setHeader("ETag",tag);
    if(req.headers["if-none-match"]===tag){reused.add(path);res.writeHead(304).end();return}
    downloads.set(path,(downloads.get(path)??0)+1);
  }
  if(path.startsWith("/assets/start-")){
    const count=(attempts.get(path)??0)+1;
    attempts.set(path,count);
    broken??=path;
    // Keep the fault-injected pack uncached so the next load reaches the 404.
    if(path===broken)res.setHeader("Cache-Control","no-store");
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
  if(cloud)await page.addInitScript(key=>{
    const original=window.fetch;
    window.fetch=(url,opts)=>String(url).includes(".supabase.co/")&&!localStorage.getItem("cloud-test")?
      Promise.resolve(Response.json([])):original(url,opts);
    if(!localStorage.getItem(key))localStorage.setItem(key,JSON.stringify({id:"qa",login:"qa",email:"tester@players.survivor.invalid",access:"qa",refresh:"qa",expires:Date.now()+3600000}));
  },sessionKey);
  const errors=[];
  page.on("pageerror",err=>errors.push(err.message));
  await page.goto("http://127.0.0.1:"+server.address().port+"/",{waitUntil:"domcontentloaded"});
  const ready=()=>page.locator("#sp-play.ready").waitFor({timeout:45000});
  const startupErrors=[];
  page.on("console",msg=>{
    if(msg.type()==="error"&&startupErrors.length<6)startupErrors.push(msg.text().slice(0,300));
  });
  try{await ready()}catch(error){
    console.error("Startup failed",errors.slice(0,5),startupErrors,attempts.size,await page.locator("#sp-play").allTextContents());
    throw error;
  }
  // Compare actual browser decoding against the source PNG, including alpha.
  const checkedArt=await page.evaluate(async()=>{
    const json=async p=>(await fetch("assets/"+p)).json();
    const manifest=await json("manifest.json");
    const samples=Object.values(manifest.mapPreviews).slice(0,3).map(path=>[path]);
    for(const id of ["poring","morocc_","raid_20994","raid_3073","npc_tower"]){
      const file=manifest.sprites[id],atlas=await json(file);
      samples.push([file.slice(0,file.lastIndexOf("/")+1)+atlas.image,atlas.imageSize]);
    }
    for(const id of [4451,4008,4556])samples.push([manifest.cards[id].image]);
    for(const [path,size] of samples){
      const image=new Image();
      image.src="assets/"+path;
      await image.decode();
      if(path.endsWith(".webp")){
        const original=new Image();
        original.src="qa-original/"+path.replace(/-[a-f0-9]{16}\.webp$/,".png");
        await original.decode();
        if(original.width!==image.width||original.height!==image.height)throw Error("Size "+path);
        const canvas=document.createElement("canvas");
        canvas.width=image.width;canvas.height=128;
        const ctx=canvas.getContext("2d",{willReadFrequently:true});
        function pixels(img,y,background){
          // Compare the visible result on both black and white. Chromium
          // rounds premultiplied alpha differently between image codecs.
          ctx.fillStyle=background;
          ctx.fillRect(0,0,canvas.width,128);
          ctx.drawImage(img,0,-y);
          return ctx.getImageData(0,0,canvas.width,128).data;
        }
        for(let y=0;y<image.height;y+=128){
          for(const bg of ["#000","#fff"]){
            const a=pixels(original,y,bg),b=pixels(image,y,bg);
            for(let i=0;i<a.length;i++)if(Math.abs(a[i]-b[i])>1)
              throw Error("Rendered pixel mismatch "+path+" at row "+(y+Math.floor(i/4/image.width))+" "+a[i]+" vs "+b[i]);
          }
        }
      }
      if(!image.naturalWidth||size&&(size[0]!==image.naturalWidth||size[1]!==image.naturalHeight))throw Error(path);
    }
    return samples.map(([path])=>path);
  });
  for(const folder of ["cards/","sprites/","atlas/"])assert.ok(checkedArt.some(p=>p.startsWith(folder)&&p.endsWith(".webp")));
  console.log("BROWSER_ART_OK",checkedArt);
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
  const large=[...downloads.keys()].filter(path=>path.startsWith("/assets/start-")||path.endsWith("/startup-data.mjs")||/\/(main-|soul_linker-).*\.js$/.test(path));
  assert.ok(large.length>=3);
  for(const path of large){
    assert.equal(downloads.get(path),1,"duplicate body "+path);
    assert.ok(reused.has(path),"missing validation "+path);
  }
  console.log("CACHE_REUSE_OK",large.length,"unchanged files, zero duplicate downloads");
  permanent=false;
  await page.locator("#sp-play").click();
  await ready();
  assert.equal(await page.evaluate(()=>localStorage.getItem("qa-sentinel")),"unchanged");
  await page.reload({waitUntil:"domcontentloaded"});
  await ready();
  assert.deepEqual(errors,[]);
  console.log("Version retry and page reload passed");
  if(cloud){
    assert.equal(await page.locator("#cloud-guest").count(),0);
    // Exercise the shipped HUD and dialog CSS without needing a live town account.
    await page.evaluate(()=>{
      document.body.classList.add("in-lobby");
      for(const id of ["lobby-ui","lobby-prompt"])document.getElementById(id).classList.remove("hidden");
      document.getElementById("lobby-prompt").textContent="與轉職天使對話";
    });
    for(const [width,height] of [[1366,768],[768,1024],[375,812],[320,568],[844,390],[568,320]]){
      await page.setViewportSize({width,height});
      await page.waitForTimeout(150);
      const checked=await page.evaluate(()=>{
        const byId=id=>document.getElementById(id);
        const button=byId("sv-room-open"),dialog=byId("npc-dialog");
        button.textContent="主城 · 123 人";
        const b=button.getBoundingClientRect(),p=byId("lobby-prompt").getBoundingClientRect();
        const label=document.querySelector("#lobby-place b").getBoundingClientRect();
        const contains=(x,y)=>document.elementsFromPoint(x,y);
        const x=b.left+b.width/2,y=b.top+b.height/2;
        dialog.classList.remove("hidden");
        const stack=contains(x,y),above=stack.indexOf(dialog)>=0&&stack.indexOf(dialog)<stack.indexOf(button);
        dialog.classList.add("hidden");
        return {visible:b.width>0&&b.left>=0&&b.right<=innerWidth&&contains(x,y).includes(button),
          below:b.top>=label.bottom-1,clear:p.height>0&&b.bottom<p.top,above};
      });
      console.log("TOWN_LAYOUT",width,height,checked);
      assert.deepEqual(checked,{visible:true,below:true,clear:true,above:true});
    }
    await page.setViewportSize({width:1280,height:720});
    await page.reload({waitUntil:"domcontentloaded"});
    await ready();
    await page.evaluate(()=>localStorage.setItem("cloud-test","1"));
    const writes=[],reads=[];
    let row=null;
    await page.route("https://*.supabase.co/**",async route=>{
      const req=route.request(),url=new URL(req.url());
      const headers={"access-control-allow-origin":"*","access-control-allow-headers":"*","access-control-allow-methods":"GET, PATCH, POST, OPTIONS"};
      const reply=json=>route.fulfill({json,headers});
      if(req.method()==="OPTIONS")return route.fulfill({status:204,headers});
      if(url.pathname==="/auth/v1/token")return reply({user:{id:"qa",email:"tester@players.survivor.invalid"},access_token:"qa",refresh_token:"qa",expires_in:3600});
      if(url.pathname!=="/rest/v1/survivor_saves")return route.abort();
      if(req.method()==="GET"){
        const full=url.searchParams.get("select").includes("payload");
        reads.push(full);
        return reply(row?[full?row:{...row,payload:undefined}]:[]);
      }
      const body=req.postDataJSON();
      row={revision:body.revision??1,updated_at:new Date().toISOString(),payload:body.payload};
      writes.push(row);
      return reply([{...row,payload:undefined}]);
    });
    async function restoreInPlace(){
      const before=await page.evaluate(()=>performance.timeOrigin);
      await page.locator("#cloud-restore").click();
      await page.locator("#save-cloud").waitFor({state:"hidden",timeout:10000});
      assert.equal(await page.evaluate(()=>performance.timeOrigin),before);
    }
    const play=page.locator("#sp-play");
    await page.reload();await ready();
    await page.waitForFunction(()=>document.querySelector("#cloud-open").textContent.includes("已同步"));
    await play.click();
    const create=page.getByRole("button",{name:"建立",exact:true});
    await create.first().click({timeout:8000});
    await page.locator("#cc-name").fill("雲端驗收");
    await page.locator("#cc-ok").click();
    const chars="survivor-solo.characters.v1",bag="survivor-solo.account.v1";
    async function uploaded(check,timeout=15000){
      for(let i=0;i<timeout/100;i++){if(check())return;await page.waitForTimeout(100)}
      throw Error("Missing cloud upload "+await page.locator("#cloud-status").textContent());
    }
    await uploaded(()=>row?.payload.data[chars]?.includes("雲端驗收"));
    const edit=async key=>page.evaluate(async key=>{
      const main=document.querySelector('script[type="module"][src*="main-"]').src;
      const {bu:store}=await import(new URL("soul_linker-JI7_ZzFw.js",main));
      const value=JSON.parse(store.getItem(key)??'{"inventory":[],"cards":{}}');
      if(Array.isArray(value)){
        if(value[0].equipped.weapon==="qa-test")delete value[0].equipped.weapon;
        else value[0].equipped.weapon="qa-test";
      }
      else value.cards["4001"]=2;
      store.setItem(key,JSON.stringify(value));
    },key);
    await edit(chars);
    await uploaded(()=>row.payload.data[chars].includes("qa-test"));
    await edit(chars);
    await uploaded(()=>!row.payload.data[chars].includes("qa-test"));
    await edit(bag);
    await uploaded(()=>row.payload.data[bag]?.includes("4001"));
    // Write the rewards without a save event to exercise the independent settlement trigger.
    const runKey="survivor-solo.run.v1."+JSON.parse(row.payload.data[chars])[0].id;
    const baseline=writes.length;
    await page.evaluate(async key=>{
      const main=document.querySelector('script[type="module"][src*="main-"]').src;
      const {bu:store}=await import(new URL("soul_linker-JI7_ZzFw.js",main));
      for(let time=1;time<=16;time++){
        store.setItem(key,JSON.stringify({time}));
        await new Promise(resolve=>setTimeout(resolve,25));
      }
    },runKey);
    assert.equal(writes.length,baseline,"battle checkpoints triggered PATCH");
    assert.equal(await page.evaluate(k=>JSON.parse(localStorage.getItem(k)).time,runKey),16);
    await page.evaluate(()=>window.dispatchEvent(new Event("survivor-settled")));
    await page.waitForTimeout(250);
    assert.equal(writes.length,baseline,"checkpoint alone changed the cloud save");
    // A temporary gate outage during a local checkpoint must not navigate, log out,
    // or overwrite the active run. Probe the real online/pageshow listeners.
    const originTime=await page.evaluate(()=>performance.timeOrigin);
    await page.evaluate(()=>{
      navigator.serviceWorker?.dispatchEvent(new Event("controllerchange"));
      const canvas=document.createElement("canvas");
      canvas.id="test-gl-loss";
      document.body.append(canvas);
      const lost=new Event("webglcontextlost",{cancelable:true});
      canvas.dispatchEvent(lost);
      if(!lost.defaultPrevented)throw Error("WebGL restoration disabled");
    });
    let renewals=0;
    await page.route("**/gate/status",route=>{
      renewals++;
      return renewals===1?route.abort():renewals===2?route.fulfill({status:503}):
        route.fulfill({json:{user:"qa",admin:false,expires:Date.now()+30*86400000}});
    });
    await page.evaluate(()=>window.dispatchEvent(new PageTransitionEvent("pageshow",{persisted:true})));
    await page.waitForFunction(()=>document.querySelector("#cloud-open").textContent.includes("重新連線"),null,{timeout:5000});
    await page.waitForFunction(()=>document.querySelector("#cloud-open").textContent.includes("已同步"),null,{timeout:15000});
    assert.ok(renewals>=3);
    await page.evaluate(()=>{
      const canvas=document.getElementById("test-gl-loss");
      canvas.dispatchEvent(new Event("webglcontextrestored"));
      canvas.remove();
    });
    assert.equal(await page.evaluate(()=>performance.timeOrigin),originTime);
    assert.equal(await page.evaluate(k=>JSON.parse(localStorage.getItem(k)).time,runKey),16);
    await page.unroute("**/gate/status");
    console.log("CLOUD_RETRY_IN_PLACE_OK");
    const prior=writes.length;
    for(const reward of [12345,23456]){
      await page.evaluate(([key,zeny])=>{
        localStorage.setItem(key,JSON.stringify({...JSON.parse(localStorage.getItem(key)),zeny}));
        window.dispatchEvent(new Event("survivor-settled"));
      },[bag,reward]);
      await uploaded(()=>JSON.parse(row.payload.data[bag]).zeny===reward,5000);
    }
    await page.evaluate(()=>window.dispatchEvent(new Event("survivor-settled")));
    await page.waitForTimeout(350);
    const count=writes.length;
    assert.equal(count,prior+2);
    assert.ok(writes.every(w=>!Object.hasOwn(w.payload.data,runKey)));
    await page.evaluate(k=>localStorage.removeItem(k),runKey);
    await page.reload();await ready();
    await page.waitForFunction(()=>document.querySelector("#cloud-open").textContent.includes("已同步"));
    assert.equal(reads.at(-1),false);
    assert.equal(writes.length,count);
    row=structuredClone(row);
    row.revision++;row.updated_at=new Date().toISOString();
    row.payload.data[chars]=row.payload.data[chars].replace("雲端驗收","新版進度");
    await page.reload({waitUntil:"domcontentloaded"});
    await page.waitForFunction(k=>localStorage.getItem(k)?.includes("新版進度"),chars,{timeout:12000}).catch(async error=>{
      console.error("sync",reads,writes.length,errors,await page.locator("#cloud-status").textContent(),
        await page.evaluate(k=>[localStorage.getItem(k)?.slice(0,90),localStorage.getItem("survivor-cloud.anchor.v1")],chars));
      throw error;
    });
    await ready();
    assert.equal(writes.length,count);
    assert.deepEqual(errors,[]);
    // Restore a legacy wallet from the mock server. The right-only card on
    // a left-only accessory must be returned once, without changing the roster.
    await page.waitForFunction(()=>document.querySelector("#cloud-open").textContent.includes("已同步"));
    const legacy=JSON.parse(row.payload.data[bag]);
    legacy.inventory.push({uid:"qa-left-ring",itemId:490097,cards:[300223],safe:true,refine:10});
    legacy.cards[300223]=2;
    row=structuredClone(row);
    row.payload.data[bag]=JSON.stringify(legacy);
    row.revision++;row.updated_at=new Date().toISOString();
    const old=structuredClone(row);
    // Simulate first login with existing local progress; never auto-replace it.
    await page.evaluate(()=>localStorage.removeItem("survivor-cloud.anchor.v1"));
    await page.reload();await ready();
    await page.locator("#cloud-open").click();
    await page.locator("#cloud-restore:enabled").waitFor({timeout:10000});
    assert.equal(writes.length,count);
    page.once("dialog",d=>d.accept());
    await restoreInPlace();
    await ready();
    await uploaded(()=>writes.length>count);
    const expected=structuredClone(legacy);
    expected.inventory.at(-1).cards[0]=null;
    expected.cards[300223]++;
    assert.deepEqual(JSON.parse(row.payload.data[bag]),expected);
    assert.deepEqual(row.payload.data,{...old.payload.data,[bag]:JSON.stringify(expected)});
    assert.equal(row.revision,old.revision+1);
    await page.reload();await ready();
    await page.waitForFunction(()=>document.querySelector("#cloud-open").textContent.includes("已同步"));
    assert.equal(writes.length,count+1);
    {
      const legacy=JSON.parse(row.payload.data[bag]);
      legacy.zeny=1000000000;
      legacy.kafra=123;
      legacy.inventory.push({uid:"old-ring",itemId:490097,cards:[300223,300223],safe:true,refine:12,quality:2,affixes:[]});
      legacy.inventory.push({uid:"short-ring",itemId:490097,cards:[],safe:true});
      legacy.cards[300223]=2;
      row=structuredClone(row);
      const heroes=JSON.parse(row.payload.data[chars]);
      const original=structuredClone(heroes);
      heroes[0].equipped.acc2="old-ring";
      heroes[0].equipped.acc1="lost-uid";
      row.payload.data[chars]=JSON.stringify(heroes);
      row.payload.data[bag]=JSON.stringify(legacy);
      row.revision++;row.updated_at=new Date().toISOString();
      const old=structuredClone(row);
      // Simulate first login with existing local progress; never auto-replace it.
      await page.evaluate(()=>localStorage.removeItem("survivor-cloud.anchor.v1"));
      await page.reload();await ready();
      await page.locator("#cloud-open").click();
      await page.locator("#cloud-restore:enabled").waitFor({timeout:10000});
      assert.equal(writes.length,count+1);
      page.once("dialog",d=>d.accept());
      await restoreInPlace();
      await ready();
      await uploaded(()=>writes.length>count+1);
      const expected=structuredClone(legacy);
      expected.inventory.at(-1).cards=[null];
      expected.inventory.at(-2).cards=[null];
      delete expected.inventory.at(-2).quality;
      delete expected.inventory.at(-2).affixes;
      expected.cards[300223]+=2;
      expected.zeny=900000123;
      expected.zenyTokens=(expected.zenyTokens??0)+1;
      delete expected.kafra;
      assert.deepEqual(JSON.parse(row.payload.data[bag]),expected);
      assert.deepEqual(row.payload.data,{...old.payload.data,[chars]:JSON.stringify(original),[bag]:JSON.stringify(expected)});
      assert.equal(row.revision,old.revision+1);
      await page.reload();await ready();
      await page.waitForFunction(()=>document.querySelector("#cloud-open").textContent.includes("已同步"));
      assert.equal(writes.length,count+2);
      console.log("CLOUD_COMBINED_MIGRATION_OK");
    }
    console.log("CLOUD_REFUND_RELOAD_OK");
    console.log("Signed-in character, equipment, card, unchanged and newer save checks passed");
    await browser.close();
    const profile=mkdtempSync(resolve(tmpdir(),"survivor-auth-"));
    let context,logins=0,logouts=0;
    async function reopen(){
      await context?.close();
      context=await chromium.launchPersistentContext(profile,{executablePath:process.env.CHROMIUM_PATH,
        args:["--enable-unsafe-swiftshader"],locale:"zh-TW",serviceWorkers:"block"});
      const tab=context.pages()[0]??await context.newPage();
      tab.on("pageerror",e=>errors.push(e.message));
      let items=[];
      await context.route("https://*.supabase.co/**",async route=>{
        const req=route.request(),url=new URL(req.url());
        const headers={"access-control-allow-origin":"*","access-control-allow-headers":"*","access-control-allow-methods":"GET, POST, OPTIONS"};
        if(req.method()==="OPTIONS")return route.fulfill({status:204,headers});
        if(url.pathname==="/rest/v1/rpc/survivor_gate"){
          const {op}=req.postDataJSON();
          if(!admin)return route.fulfill({status:403,headers});
          if(op==="create")items=[{id:"ticket",suffix:"FFFF",expires_at:new Date(Date.now()+300000)}];
          if(op==="revoke")items[0].revoked_at=new Date();
          return route.fulfill({headers,json:{items,now:new Date(),code:op==="create"?"F".repeat(20):null}});
        }
        if(url.pathname==="/auth/v1/logout"){logouts++;return route.fulfill({status:204,headers})}
        if(url.pathname==="/auth/v1/token"){
          logins++;
          return route.fulfill({headers,json:{user:{id:"qa",email:"tester@players.survivor.invalid"},access_token:"qa",refresh_token:"qa",expires_in:3600}});
        }
        if(url.pathname==="/rest/v1/survivor_saves"&&req.method()==="GET")return route.fulfill({headers,json:[]});
        return route.abort();
      });
      await tab.goto("http://127.0.0.1:"+server.address().port+(logins?"/":"/login"),{waitUntil:"domcontentloaded"});
      return tab;
    }
    try{
      let tab=await reopen();
      await tab.getByRole("button",{name:"申請帳號"}).click();
      await tab.locator("input[name=code]").waitFor();
      await tab.getByRole("button",{name:"返回登入"}).click();
      await tab.locator("input[name=username]").fill("tester");
      await tab.locator("input[name=password]").fill("qa-password");
      await tab.getByRole("button",{name:"登入",exact:true}).click();
      const synced=page=>page.waitForFunction(()=>document.getElementById("cloud-open")?.textContent.includes("已同步"));
      await synced(tab);
      assert.ok(!await tab.evaluate(()=>JSON.stringify(localStorage).includes("qa-password")));
      await tab.locator("#cloud-open").click();
      assert.ok(await tab.locator("#cloud-admin").isHidden());
      admin=true;
      tab=await reopen();
      await synced(tab);
      await tab.locator("#cloud-open").click();
      await tab.locator("#cloud-admin summary").click();
      await tab.locator("#cloud-create").click();
      await tab.getByText("FFFF-FFFF-FFFF-FFFF-FFFF").waitFor();
      await tab.locator("#cloud-records button").click();
      await tab.getByText(/已作廢/).waitFor();
      await tab.locator("#cloud-close").click();
      assert.equal(logins,1);
      const other=await context.newPage();
      await other.goto(tab.url(),{waitUntil:"domcontentloaded"});
      await synced(other);
      await tab.locator("#cloud-open").click();
      await tab.locator("#cloud-logout").click();
      await other.waitForURL("**/login");
      await tab.waitForURL("**/login");
      assert.equal(logouts,1);
      tab=await reopen();
      await tab.waitForURL("**/login");
      await tab.locator("input[name=username]").waitFor();
      assert.equal(logins,1);
      assert.deepEqual(errors,[]);
      console.log("Browser restarts, shared logout and no password persistence passed");
    }finally{
      await context?.close();
      rmSync(profile,{recursive:true,force:true,maxRetries:5,retryDelay:200});
    }
  }
}finally{
  await browser?.close();
  server.close();
}
// Verify the playable town after startup, including the cloud-only mail NPC.
await import("./test-survivor-town-browser.mjs");
