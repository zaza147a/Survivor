// Compare prepared production and candidate folders, without using real saves.
import assert from "node:assert/strict";
import {readFileSync,existsSync} from "node:fs";
import {resolve} from "node:path";
import {createRequire} from "node:module";
import {testPlanner} from "./test-survivor-planner.mjs";
const {chromium}=createRequire(import.meta.url)("playwright");
assert.equal(process.argv.length,4,"Provide the production and candidate build directories");
function load(path){
 const root=resolve(path),read=file=>readFileSync(resolve(root,file),"utf8");
 const wiki=JSON.parse(read("wiki.html").split('id="data">')[1].split('</script>')[0]);
 const manifest=JSON.parse(read("assets/manifest.json"));
 const html=read("index.html");
 const entry=html.match(/src="\.\/(build-[0-9a-f]{16}\/main-B5fPZH1M\.js)"/)[1];
 return {root,wiki,manifest,html,entry,js:read(entry)};
}
const live=load(process.argv[2]),rc=load(process.argv[3]);
assert.notEqual(live.entry,rc.entry);
for(const k of ["maps","mobs","cards","gear","table"])assert.deepEqual(rc.wiki[k],live.wiki[k],k);
for(const k of ["maps","items","cards"])assert.deepEqual(rc.manifest[k],live.manifest[k],k);
for(const k of ["updates","classes","skills"])for(const [id,item] of Object.entries(live.wiki[k])){
 assert.deepEqual(rc.wiki[k][id],item,k+" "+id);
}
assert.deepEqual(Object.keys(rc.manifest.sprites).filter(k=>!(k in live.manifest.sprites)),["npc_job_angel"]);
assert.doesNotMatch(rc.js,/survivorLab|1@lab|中央實驗室/);
assert.ok(rc.html.includes('id="wiki-btn" href="./wiki.html"'));
const latest=Object.values(rc.wiki.updates)[0];
assert.ok(rc.js.includes("const g3="+JSON.stringify("## "+latest.date+" — "+latest.name).slice(0,-1)));
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH});
try{
 const base="http://localhost/Survivor/";
 const local=async options=>{const p=await browser.newPage(options);await p.route("**/*",route=>{
   const url=route.request().url();
   if(!url.startsWith(base))return route.abort();
   const path=resolve(rc.root,decodeURIComponent(new URL(url).pathname.slice("/Survivor/".length)));
   if(!path.startsWith(rc.root+"/")||!existsSync(path))return route.fulfill({status:404,body:""});
   return route.fulfill({path});
 });
 return p};
 const page=await local({viewport:{width:390,height:844},locale:"zh-TW"});
 const errors=[];
 page.on("pageerror",error=>errors.push(error.message));
 page.on("response",r=>{if(r.status()>=400)errors.push(r.url())});
 for(const [id,job] of Object.entries(rc.wiki.classes)){
   await page.goto(base+"wiki.html#classes/"+id);
   await page.waitForFunction(title=>document.title.startsWith(title+" ·"),job.name);
   const text=await page.locator("article").innerText();
   assert.ok(!/undefined|NaN/.test(text),id);
   assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),id+" overflow");
   if(job.gate){
     const data=await page.evaluate(()=>{
       for(const key of ["baseLv","jobLv"]){
         const el=document.getElementById(key);
         el.selectedIndex=el.options.length-1;el.onchange();
       }
       return document.getElementById("cost").textContent;
     });
     assert.doesNotMatch(data,/undefined|NaN/,id);
   }
 }
 await page.goto(base+"wiki.html#updates");
 await page.locator("article").getByText(latest.name,{exact:true}).first().waitFor();
 assert.deepEqual(errors,[]);
 console.log("Release scope, announcements and mobile Wiki passed",Object.keys(rc.wiki.classes).length);
 await testPlanner({newPage:local},base);
}finally{await browser.close()}
