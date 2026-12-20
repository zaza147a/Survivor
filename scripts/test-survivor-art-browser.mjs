// Only expose the native asset loader in the intercepted browser response.
// Run against the prepared (including startup packs) site, never a live save.
import {createRequire} from "node:module";
import {readFileSync,statSync} from "node:fs";
import {createServer} from "node:http";
import {sep,resolve,extname} from "node:path";
import assert from "node:assert/strict";
import {once} from "node:events";
const {chromium}=createRequire(import.meta.url)("playwright");
const root=resolve(process.argv[2]);
const types={".js":"text/javascript",".mjs":"text/javascript",".css":"text/css",".html":"text/html",".webp":"image/webp",".png":"image/png",".json":"application/json"};
const server=createServer((req,res)=>{
  const path=new URL(req.url,"http://localhost").pathname;
  const file=resolve(root,"."+(path==="/" ? "/index.html":path));
  if(!file.startsWith(root+sep)||!statSync(file,{throwIfNoEntry:false})?.isFile()){
    res.writeHead(404).end();return;
  }
  res.setHeader("Content-Type",types[extname(file)]??"application/octet-stream");
  if(path.endsWith("/main-B5fPZH1M.js")){
    res.end(readFileSync(file,"utf8")+"\nwindow.qaArt={Ta,re,xt,survivorPrepareArt,room:()=>survivorPreview};");
  }else res.end(readFileSync(file));
});
server.listen(0,"127.0.0.1");
await once(server,"listening");
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,
  args:["--enable-unsafe-swiftshader","--use-angle=swiftshader"]});
try {
  const p=await browser.newPage({reducedMotion:"reduce",serviceWorkers:"block",viewport:{width:900,height:650},locale:"zh-TW"});
  const errors=[];
  p.on("pageerror",e=>{errors.push(e.message);console.error(e.stack)});
  p.on("console",m=>{if(m.type()==="error"||m.text().startsWith("Art "))console.error(m.text().slice(0,250))});
  p.on("requestfailed",r=>console.warn("request",r.url().slice(0,140)));
  await p.goto("http://127.0.0.1:"+server.address().port+"/?skills=demo",{waitUntil:"domcontentloaded"});
  const el=id=>p.locator("#survivor-preview-"+id);
  console.log("entry");
  await el("toggle-art").waitFor({timeout:120000});
  console.log("loaded");await el("toggle-art").click();
  const choices=await p.evaluate(()=>{
    const item=id=>document.querySelector("#survivor-preview-"+id);
    let icons=0;
    for(const option of item("body").options){
      item("body").value=option.value;
      item("body").onchange();
      for(const skill of item("visual").options){
        item("visual").value=skill.value;
        item("visual").onchange();
        if(!item("art-icon").src.includes("undefined")&&item("part").options.length)icons++;
      }
    }
    return [item("body").options.length,icons];
  });
  assert.deepEqual(choices,[20,269]);
  await el("body").selectOption("sky_emperor");
  await el("sex").selectOption("f");
  await el("visual").selectOption("ske_rising_sun");
  console.log("launch");await el("play-art").click();
  await el("dock").waitFor({timeout:180000});
  await p.waitForFunction(()=>window.qaArt.room()?.nextArt>0);
  if(process.env.ART_SCREEN)await p.screenshot({path:process.env.ART_SCREEN});
  console.log("Stage",await el("active").textContent());
  await el("back").click();
  await el("body").selectOption("abyss_chaser");
  await el("sex").selectOption("m");
  await el("visual").selectOption("abc_hit_and_sliding");
  await el("play-art").click();
  await el("dock").waitFor({timeout:180000});
  await p.waitForFunction(()=>window.qaArt.room()?.nextArt>0&&window.qaArt.room().game.time>.4);
  console.log("Stage",await el("active").textContent());
  await el("back").click();
  const result=await p.evaluate(async()=>{
    const {re,Ta,xt}=window.qaArt, failed=[];
    let poses=0,bodies=0,count=0;
    for(const [id,sexes] of Object.entries(re.manifest.characters.bodies)){
      if(!sexes.m?.json.startsWith("advanced/"))continue;
      for(const gender of ["m","f"]){
        const {body,head}=await Ta(id,{gender,hair:1,hairColor:0,cloth:0},{});
        if(!head||!body.canvas.getContext("2d").getImageData(0,0,body.canvas.width,body.canvas.height).data.some(Boolean))failed.push(id);
        for(const a of Object.values(body.actions)){
          if(a.dirs.length!==8)failed.push(id);
          for(const dir of a.dirs)for(const [i,x,y] of dir){
            if(!body.textures[i]||!Number.isFinite(x+y))failed.push(id);
            poses++;
          }
        }
        bodies++;
        if(bodies%10===0)console.log("Art bodies",bodies);
      }
    }
    for(const job of Object.values(re.manifest.advancedJobs))for(const skill of Object.values(job.skills)){
      for(const {id} of skill.effects){
        await window.qaArt.survivorPrepareArt(id);
        const entry=re.strs.get(id);
        re.str(id);await entry.loading;
        if(!entry.data.ready){failed.push(id);continue}
        const effect=xt(id,50,50,1);
        if(!effect){failed.push(id);continue}
        let visible=false;
        for(let frame=0;frame<=effect.end+1&&frame<1000;frame++){
          effect.update(1000/entry.data.fps);
          if(effect.sprites.some(sprite=>sprite?.visible&&sprite.alpha>.01&&
             sprite.width>0&&sprite.height>0&&Number.isFinite(sprite.x+sprite.y+sprite.rotation))){
            visible=true;
            break;
          }
        }
        if(!visible)failed.push(id);
        effect.view.destroy({children:true});

        count++;
        if(count%50===0)console.log("Art effects",count);
      }
    }
    return {bodies,poses,count,failed};
  });
  console.log(result);
  assert.equal(result.bodies,40);
  assert.equal(result.count,558);
  assert.deepEqual(result.failed,[]);
  assert.deepEqual(errors,[]);
} finally {await browser.close();server.close()}
