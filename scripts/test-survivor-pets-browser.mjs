// Run against a local prepared solo site in a disposable browser profile.
import {createRequire} from "node:module";
import {readFileSync,statSync} from "node:fs";
import {createServer} from "node:http";
import {resolve,extname,sep} from "node:path";
import assert from "node:assert/strict";
import {once} from "node:events";
const {chromium}=createRequire(import.meta.url)("playwright");
const root=resolve(process.argv[2]);
const types={".js":"text/javascript",".mjs":"text/javascript",".css":"text/css",".html":"text/html",".png":"image/png",".json":"application/json",".webp":"image/webp"};
const fixture=`
window.qaRestorePet=()=>({book:Ln().pets,pet:st("pet-test").pet,essence:Pt().capsuleState.pet.essence});
window.qaPetSetup=()=>{
 const c=survivorPreviewCharacter("swordsman");c.dev=false;c.id="pet-test";
 sd([c]);ve("splash");
 const w=Pt();
 capsuleSave({...w,mvpCapsules:200,capsuleState:{misses:149,pet:{eggs:{tw_pet_23:1},essence:5}}});
 window.qaPetOpen=()=>A3(c.id);
 window.qaPetState=()=>({book:Ln().pets,pet:st(c.id).pet,wallet:Pt().capsuleState});
 window.qaPetAdvance=()=>z_("tw_pet_23",3300);
 window.qaPetStats=()=>{const stats=K5(st(c.id));return stats.ext.renewalLoadout.damageRates.atkRate};
 window.qaPetMachine=capsuleTown;
 window.qaPetSheets=async()=>{
   const ids=petIds;
   for(let i=0;i<ids.length;i+=10)await re.loadSheets(ids.slice(i,i+10).map(id=>Wo(id)));
   return ids.every(id=>re.sheetInfo(Wo(id)).loaded);
 };
 capsuleTown();
};
`;
const server=createServer((req,res)=>{
 const path=new URL(req.url,"http://localhost").pathname;
 const file=resolve(root,"."+(path==="/" ? "/index.html":path));
 if(!file.startsWith(root+sep)||!statSync(file,{throwIfNoEntry:false})?.isFile())return res.writeHead(404).end();
 res.setHeader("Content-Type",types[extname(file)]??"application/octet-stream");
 res.end(path.endsWith("/main-B5fPZH1M.js")?readFileSync(file,"utf8")+fixture:readFileSync(file));
});
server.listen(0,"127.0.0.1");
await once(server,"listening");
let browser;
try{
 browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:["--enable-unsafe-swiftshader"]});
 for(const size of [{width:1280,height:800},{width:390,height:844}]){
  const page=await browser.newPage({viewport:size,locale:"zh-TW",serviceWorkers:"block"});
  const errors=[];
  page.on("pageerror",err=>{console.error(err.message);errors.push(err.message)});
  page.setDefaultTimeout(10000);
  await page.goto("http://127.0.0.1:"+server.address().port+"/",{waitUntil:"domcontentloaded"});
  await page.locator("#sp-play.ready").waitFor({timeout:45000});
  await page.evaluate(()=>window.qaPetSetup());
  await page.click('#mvp-machine [data-tab="pets"]');
  assert.equal(await page.locator(".pt-pool").first().locator("span").count(),82);
  await page.locator(".pt-draw button").first().click();
  assert.equal((await page.evaluate(()=>qaPetState())).wallet.misses,149);
  await page.click("#mvp-machine [data-close]");
  assert.ok(await page.evaluate(()=>qaPetSheets()));
  await page.evaluate(()=>qaPetOpen());
  await page.click('#charpanel [data-tab="pets"],.tab-btn[data-tab="pets"]');
  const detail=page.locator("#cp-pet-detail");
  await page.locator(".pt-choice").filter({hasText:"小惡魔"}).first().click();
  await detail.getByText("孵化",{exact:true}).click();
  await detail.getByText("出戰",{exact:true}).click();
  assert.equal((await page.evaluate(()=>qaPetState())).pet,"tw_pet_23");
  const prior=await page.evaluate(()=>qaPetStats());
  await page.evaluate(()=>qaPetAdvance());
  assert.equal(await page.evaluate(()=>qaPetStats()),prior+1);
  assert.equal(await page.evaluate(()=>qaPetStats()),prior+1);
  await detail.locator("button").filter({hasText:"赤焰小惡魔II"}).click();
  const balance=(await page.evaluate(()=>qaPetState())).wallet.pet.essence;
  page.once("dialog",d=>d.accept());
  await detail.getByText("進化",{exact:true}).click();
  const after=await page.evaluate(()=>qaPetState());
  assert.equal(after.wallet.pet.essence,balance-5);
  assert.equal(after.book.tw_pet_102.intimacy,250);
  assert.equal(after.book.tw_pet_23.intimacy,910);
  await page.click('[data-view="all"]');
  assert.equal(await page.locator(".pt-choice").count(),132);
  await page.reload({waitUntil:"domcontentloaded"});
  await page.locator("#sp-play.ready").waitFor({timeout:45000});
  const restored=await page.evaluate(()=>qaRestorePet());
  assert.equal(restored.pet,"tw_pet_23");
  assert.equal(restored.essence,balance-5);
  assert.deepEqual(restored.book,after.book);
  assert.deepEqual(errors,[]);
  console.log("PET_BROWSER_OK",size.width);
  await page.close();
 }
}finally{await browser?.close();server.close()}
