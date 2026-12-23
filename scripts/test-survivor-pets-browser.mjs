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

window.qaPetCombat=()=>{
 const ctx={complete:true},queue=[];
 const g={stats:{int:10,matk:30,maxHp:1000,ext:{renewalLoadout:ctx}},state:"playing",hp:50,player:{},time:2,
  charExp:{level:10,kill:(lv,base,job)=>{g.exp=[base,job]}},fxRoom:()=>false,addBuff(){},healPlayer(n){this.hp+=n},
  hidePlayer(n){this.hiddenUntil=this.time+n},schedule(n,f){queue.push(n)}};
 function equip(id,bond=910){
  const fx={affinity:{}};
  petApply(id,bond,fx,{resist:{}});
  ctx.petEffects=fx.pet;
 }
 const check=(v,label)=>{if(!v)throw Error(label)};
 equip("tw_pet_119");
 petHurt(g,10,false,()=>0);
 petHurt(g,10,true,()=>.05);
 check(!g.survivorKyrie,"Kyrie eligibility");
 petHurt(g,10,true,()=>.049);
 check(g.survivorKyrie.hp===140&&g.survivorKyrie.until===12,"Kyrie 2");
 ctx.petEffects.kyrie=8;
 petHurt(g,10,true,()=>0);
 check(g.survivorKyrie.hp===260,"Kyrie 8");
 equip("loli_ruri");
 petHurt(g,10,true,()=>.009);
 check(g.hp===104,"Heal 2");
 equip("whisper");
 petHide(g);
 check(g.hiddenUntil===32,"Hiding 1");
 petHide(g);
 check(g.hiddenUntil===2,"End hiding");
 const hit={src:"bash",survivorAttackKind:"weapon",survivorWeaponRange:"ranged"};
 equip("cat_o_nine_tail");
 petStrike(g,hit,100,()=>0);
 equip("tw_pet_102");
 const enemy={hp:100,def:{id:"pet_test_unknown",exp:100,jobExp:200,level:1}};
 survivorEquipmentAutocast(g,enemy,hit,1,()=>0);
 check(!queue.length,"ranged");
 hit.survivorWeaponRange="melee";
 survivorEquipmentAutocast(g,enemy,hit,1,()=>.049);
 check(queue.length===1&&queue[0]===.01,"Fire bolt queue");
 equip("cat_o_nine_tail");
 petStrike(g,hit,100,()=>0);
 check(queue.length===6,"melee recovery");
 equip("tw_pet_76");
 survivorMonsterExperience(g,enemy);
 check(g.exp[0]===105&&g.exp[1]===210,"kill exp");
};
window.qaRestorePet=()=>({book:Ln().pets,pet:st("pet-test").pet,essence:Pt().capsuleState.pet.essence});
window.qaPetSetup=()=>{
 const c=survivorPreviewCharacter("swordsman");c.dev=false;c.id="pet-test";
 c.pet="poring";
 sd([c]);ve("splash");
 const legacy=Object.fromEntries(Fo.map(({id},i)=>[id,{intimacy:750+i,acc:true}]));
 ww({pets:legacy});
 window.qaLegacy=()=>({legacy,available:petAvailable(Ln().pets,{}),active:Zn(st(c.id)),balance:Pt().mvpCapsules,
  oldOnly:Object.keys(legacy).filter(id=>!petBook[id]),sprites:Object.keys(legacy).map(id=>Wo(id))});
 const w=Pt();
 capsuleSave({...w,mvpCapsules:200,capsuleState:{misses:149,pet:{misses:99,target:"tw_pet_23",essence:5}}});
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
  await page.evaluate(()=>window.qaPetCombat());
  await page.evaluate(()=>window.qaPetSetup());
  await page.click('#mvp-machine [data-tab="pets"]');
  const old=await page.evaluate(()=>qaLegacy());
  assert.equal(Object.keys(old.legacy).length,28);
  assert.equal(old.active,"poring");
  assert.deepEqual(old.oldOnly,["dark_snake_lord","npc_princess"]);
  const pool=page.locator('#mvp-machine [data-page="pets"]');
  assert.equal(await pool.locator("[data-pet-prize]").count(),82);
  assert.equal(await pool.locator("[data-pet-prize=poring]").isDisabled(),true);
  assert.equal(await page.locator("#mvp-machine progress").getAttribute("max"),"100");
  assert.equal(await page.locator("#mvp-machine progress").getAttribute("value"),"99");
  if(size.width<720)await pool.locator("[data-back]").click();
  await pool.locator("input").fill("小惡魔");
  await pool.locator("[data-pet-prize=tw_pet_23]").click();
  assert.ok((await pool.locator("[data-detail]").textContent()).includes("小惡魔"));
  assert.equal(await pool.evaluate(n=>n.scrollWidth<=n.clientWidth+1),true);
  if(process.env.PET_PROOF)await page.screenshot({path:process.env.PET_PROOF+size.width+".png"});
  await pool.locator("[data-actions] button").last().click();
  assert.match(await pool.locator("[role=status]").textContent(),/實抽 1 次.*保底.*小惡魔/);
  assert.equal((await page.evaluate(()=>qaLegacy())).balance,199);
  const drawn=await page.evaluate(()=>qaPetState());
  assert.deepEqual(drawn.book,old.legacy);
  assert.equal(drawn.wallet.pet.misses,0);
  assert.equal(drawn.wallet.pet.eggs.tw_pet_23,1);
  await page.click('#mvp-machine [data-tab=draw]');
  assert.equal(await page.locator("#mvp-machine progress").getAttribute("max"),"150");
  assert.equal(await page.locator("#mvp-machine progress").getAttribute("value"),"149");
  assert.equal((await page.evaluate(()=>qaPetState())).wallet.misses,149);
  await page.click("#mvp-machine [data-close]");
  assert.ok(await page.evaluate(()=>qaPetSheets()));
  await page.evaluate(()=>qaPetOpen());
  await page.click('#charpanel [data-tab="pets"],.tab-btn[data-tab="pets"]');
  const detail=page.locator("#cp-pet-detail");
  await page.locator('[data-view="mine"]').click();
  for(const name of ["墨蛇君","Ms008"]){
   await page.locator(".pt-choice").filter({hasText:name}).click();
   await detail.getByText("出戰",{exact:true}).click();
   assert.ok(old.oldOnly.includes((await page.evaluate(()=>qaLegacy())).active));
   await detail.getByText("收回",{exact:true}).click();
  }
  await page.locator('[data-view="egg"]').click();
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
  for(const [id,record] of Object.entries(old.legacy))assert.deepEqual(restored.book[id],record);
  console.log("PET_LEGACY_SAVE_OK",Object.keys(old.legacy).length);
  assert.deepEqual(errors,[]);
  console.log("PET_BROWSER_OK",size.width);
  await page.close();
 }
}finally{await browser?.close();server.close()}
