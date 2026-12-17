// Check the source selector and Wiki against one isolated, prepared site.
import {createRequire} from "node:module";
import {readFileSync,existsSync} from "node:fs";
import {resolve} from "node:path";
import assert from "node:assert/strict";
const {chromium}=createRequire(import.meta.url)("playwright");
const root=resolve(process.argv[2]),browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH});
try{
  const p=await browser.newPage({locale:"zh-TW",viewport:{width:390,height:844}});
  const errors=[];
  p.on("pageerror",e=>errors.push(e.message));
  await p.route("**/*",route=>{
    const url=new URL(route.request().url()),path=resolve(root,"."+url.pathname);
    if(url.hostname!=="localhost"||!path.startsWith(root+"/")||!existsSync(path))return route.abort();
    if(!path.endsWith("main-B5fPZH1M.js"))return route.fulfill({path});
    const src=readFileSync(path,"utf8"),start=src.lastIndexOf("LV().catch("),end=src.indexOf(";export{",start);
    assert(start>0&&end>start);
    return route.fulfill({contentType:"text/javascript",body:src.slice(0,start)+"Promise.resolve()"+src.slice(end)+
      '\nEo({lang:"zh-TW"});survivorMount();re.manifest=await (await fetch("assets/manifest.json")).json();window.atlasTest={re,setGame:g=>W=g,retryLootSnapshot,regions:Object.keys(pt),open:survivorAddExpeditionOptions};'});
  });
  await p.goto("http://localhost/index.html");
  await p.waitForFunction(()=>!!window.atlasTest);
  await p.evaluate(()=>{
    const a=window.atlasTest;
    const runLoot=[{id:1101,quality:0},{id:1101,quality:0},{id:1102,quality:1}];
    const game={runLoot,runCards:[],runEggs:[],zeny:10};
    game.survivorLoot={settled:a.retryLootSnapshot(null,game,{kept:[runLoot[0]],zeny:33})};
    a.setGame(game);
    document.querySelector("#solo-loot").showPopover();
  });
  await p.waitForSelector("#solo-loot article");
  assert.deepEqual(await p.locator("#solo-loot article b").allTextContents(),["× 1"]);
  assert.doesNotMatch(await p.locator("#solo-loot").innerText(),/已售|販售/);
  assert.match(await p.locator("#solo-loot-summary").innerText(),/43 Zeny/);
  await p.evaluate(()=>{
    document.querySelector("#solo-loot").hidePopover();
    window.atlasTest.setGame(null);
  });
  console.log("KEPT_LOOT_BROWSER_OK");
  const images=await p.evaluate(async()=>{
    const result={};
    for(const region of window.atlasTest.regions){
      document.querySelector("#npc-text").innerHTML='<div class="diff"></div>';
      window.atlasTest.open(region,"atlas-test");
      const select=document.querySelector("#solo-expedition-source");
      if(!select)continue;
      for(const option of select.options){
        select.value=option.value;
        select.dispatchEvent(new Event("change"));
        const image=document.querySelector(".solo-atlas img");
        await image.decode();
        if(!image.alt||!image.naturalWidth||!document.querySelector("#solo-expedition-final").value)throw Error(select.value);
        const name="terrain/"+select.value;
        const map=await window.atlasTest.re.loadMap(name);
        const [x,y]=map.start;
        if(map.name!==name||!map.walk.mask[y*map.walk.w+x]||map.cells.length!==map.width*map.height*8)
          throw Error("Invalid terrain "+name);
        window.atlasTest.re.releaseScene([]);
        result[select.value]=image.getAttribute("src");
      }
    }
    return result;
  });
  await p.goto("http://localhost/wiki.html");
  const maps=await p.evaluate(()=>Object.keys(db.maps));
  assert.equal(maps.length,Object.keys(images).length);
  assert.equal(new Set(Object.values(images)).size,maps.length);
  for(const key of maps){
    const [code,src]=await p.evaluate(async key=>{
      location.hash="maps/"+key;
      await new Promise(resolve=>addEventListener("hashchange",resolve,{once:true}));
      const image=document.querySelector("article img.scene");
      await image.decode();
      return [db.maps[key].code,image.getAttribute("src")];
    },key);
    assert.equal(src,images[code],code);
  }
  assert.deepEqual(errors,[]);
  console.log("ATLAS_BROWSER_OK",maps.length);
}finally{await browser.close()}
