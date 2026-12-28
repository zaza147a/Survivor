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

window.qaPetSkinFrames=async()=>{
 let checked=0,upgraded=0;
 for(const {sprite:id} of survivorSkinPool().all){
  const sheet=re.sheetInfo(id),first=sheet.action("idle").dirs[0][0];
  if(first.orig.width!==2*first.frame.width||first.orig.height!==2*first.frame.height)continue;
  const name="skin:"+id,source=survivorPetSource(id);
  if(source!==id)upgraded++;
  if(Wo(name)!==source)throw Error("wrong preload "+id);
  await re.loadSheets([source]);
  const pet=new M1(name,0,0);
  try{
   for(const x of [0,130]){
    pet.update(.1,x,0);
    const actor=pet.sprite,action=x?"walk":"idle",original=sheet.action(action);
    const art=re.sheet(source).action(action);
    if(id==="raid_3029"&&!actor.soft)throw Error("smoke depth "+action);
    if(actor.actionName!==action||actor.act.delay!==original.delay)throw Error("timing "+id);
    for(const [dir,row] of original.dirs.entries()){
     if(row.length!==art.dirs[dir].length)throw Error("frame count "+id);
     for(const [i,frame] of row.entries()){
      actor.dir=dir;actor.time=(i+.5)*original.delay;actor.refresh();
      // Existing full-resolution monster sheets can trim up to three transparent edge pixels.
      if(source!==id&&(actor.texture.frame.width<frame.orig.width-3||actor.texture.frame.height<frame.orig.height-3))
       throw Error("undersized follower source "+id+" "+action+" "+dir+" "+i);
      if(actor.texture!==art.dirs[dir][i]||Math.abs(actor.width-frame.orig.width)>.001||
         Math.abs(actor.height-frame.orig.height)>.001||actor.anchor.x!==frame.defaultAnchor.x||
         actor.anchor.y!==frame.defaultAnchor.y)throw Error("monster frame "+id+" "+action+" "+dir+" "+i);
      checked++;
     }
    }
   }
  }finally{pet.destroy()}
 }
 if(upgraded<62)throw Error("missing follower upgrades "+upgraded);
 return {checked,upgraded};
};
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
 res.end(path.endsWith("/main-B5fPZH1M.js")?readFileSync(file,"utf8")+"\n"+readFileSync(new URL("./test-fixtures/actors.js",import.meta.url),"utf8")+fixture:readFileSync(file));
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
  if(size.width>720)console.log("PET_MONSTER_FRAMES",await page.evaluate(()=>window.qaPetSkinFrames()));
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
  const detail=page.locator("dialog.pt-profile[open]");
  assert.equal(await page.locator("[data-view=evo]").count(),0);
  await page.locator('[data-view="mine"]').click();
  const cards=page.locator("#cp-pets .pt-choice");
  const cols=await cards.evaluateAll(items=>items.filter(item=>item.offsetTop===items[0].offsetTop).length);
  assert.ok(cols>=(size.width<720?3:4),"pet grid columns "+cols);
  const modal=page.locator("dialog.pt-dialog:not(.pt-profile)[open]");
  const choose=detail.getByRole("button",{name:"進化",exact:true});
  const confirm=modal.locator("footer .pt-primary");
  const previous=await page.evaluate(()=>qaPetState());
  await page.locator('[data-pet="drops"]').click();
  await choose.click();
  assert.equal(await modal.locator("[data-route]").count(),2);
  await modal.locator("[data-route=tw_pet_107]").click();
  assert.match(await modal.locator(".pt-preview").textContent(),/土波利 → 蜜糖土波利/);
  assert.ok(await confirm.isDisabled());
  await modal.getByText("取消",{exact:true}).click();
  assert.equal(await modal.count(),0);
  await detail.locator("header button").click();
  await page.locator('[data-view=all]').click();
  await page.locator('[data-pet=phreeoni]').click();
  await detail.getByText("兌換",{exact:true}).click();
  assert.equal(await modal.locator("[data-route=phreeoni]").count(),1);
  assert.ok(await confirm.isDisabled());
  assert.match(await modal.locator(".pt-preview").textContent(),/需求 20/);
  await page.keyboard.press("Escape");
  await modal.waitFor({state:"hidden"});
  await detail.locator("header button").click();
  await page.locator('[data-view=mine]').click();
  assert.deepEqual(await page.evaluate(()=>qaPetState()),previous);
  for(const name of ["墨蛇君","Ms008"]){
   await page.locator(".pt-choice").filter({hasText:name}).click();
   await detail.getByText("出戰",{exact:true}).click();
   assert.ok(old.oldOnly.includes((await page.evaluate(()=>qaLegacy())).active));
   await page.locator(".pt-choice").filter({hasText:name}).click();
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
  // Simulate returning to the roster after the battle settlement above.
  await page.locator('[data-view="mine"]').click();
  await page.locator("[data-pet=tw_pet_23]").click();
  assert.match(await detail.locator(".pt-bond").textContent(),/910/);
  await choose.click();
  assert.equal(await modal.locator("[data-route]").count(),1);
  assert.match(await modal.locator(".pt-preview").textContent(),/小惡魔 → 赤焰小惡魔II/);
  const balance=(await page.evaluate(()=>qaPetState())).wallet.pet.essence;
  await modal.locator('[aria-label="關閉"]').click();
  assert.equal((await page.evaluate(()=>qaPetState())).wallet.pet.essence,balance);
  await choose.click();
  await confirm.click();
  assert.equal(await modal.count(),0);
  assert.match(await detail.locator("header").textContent(),/赤焰小惡魔II/);
  await detail.locator("header button").click();
  const after=await page.evaluate(()=>qaPetState());
  assert.equal(after.wallet.pet.essence,balance-5);
  assert.equal(after.book.tw_pet_102.intimacy,250);
  assert.equal(after.book.tw_pet_23.intimacy,910);
  await page.click('[data-view="all"]');
  assert.equal(await page.locator(".pt-choice").count(),134);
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
