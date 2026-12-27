// Real training room in a disposable Chromium profile. Run after prepare-solo-site.py.
import {createRequire} from "node:module";
const {chromium}=createRequire(import.meta.url)("playwright");
import {resolve,sep} from "node:path";
import {gunzipSync} from "node:zlib";
import {readFileSync,existsSync,mkdirSync} from "node:fs";
import assert from "node:assert/strict";

const root=resolve(process.argv[2]);
const out=process.argv[3]?resolve(process.argv[3]):null;
if(out)mkdirSync(out,{recursive:true});
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:["--enable-unsafe-swiftshader","--use-angle=swiftshader"]});
// No QA globals are installed in the shipped client.
function fixture(){
  window.qa={
    open:Df,choose:Eo,game:()=>svCoreTraining.game,
    seed(){hm(svCoreTraining.game.runCtx);sw(947)},
    ready(id){return survivorStepTracks(id).every(t=>re.strs.get(t.id)?.data.ready)},
    render(){
      const room=svCoreTraining;
      room.game.renderWorld();
      room.peak.textContent='最高 DPS '+Math.floor(room.game.trainingDamage.peak).toLocaleString('zh-TW');
      room.dps.update();
      Es.render();
    },
    freeze(){svCoreTraining.paused=true},
    practice(){
      const c={...survivorPreviewCharacter('rogue'),level:100,id:'footprints',name:'足跡測試',
        stats:{str:90,agi:80,vit:30,int:60,dex:80,luk:30}};
      survivorEquipPreviewWeapons(c,['bash']);
      sd([{...c,dev:true,starterGiven:true}]);
      svCoreTrainingEntry(c);
      document.getElementById('survivor-training-entry').click();
    },
    checkFont(code){
      const g=svCoreTraining.game;
      const expected=re.sheet(code==="default"?"fx_numbers":"ui_damage_"+code).action("a0").dirs[0];
      const critical=g.addNumber(12345,g.player.x,g.player.y,50,0xffffff,1.6,true);
      const parts=critical.view.children;
      const result=[parts.length,parts[1].texture===expected[1]];
      const blue=re.sheet("ui_damage_digits").action("blue").dirs[0][0];
      if(parts[0].texture!==(Be.criticalBackdrop==="blue"?blue:re.iconTextures.get("crit_burst")))throw Error("critical backdrop");
      if(code!=="default"&&parts.at(-1).texture!==expected[10])throw Error("thousands suffix");
      critical.setValue(2345678,0xffd329,false);
      if(code!=="default"&&critical.view.children.at(-1).texture!==expected[11])throw Error("millions suffix");
      result.push(critical.view.children.length,critical.view.children[0].texture===expected[2]);
      return result;
    },
    message(kind){
      const qa=window.qa;
      const g=qa.game(),e=g.enemies.find(x=>x.survivorDummyRecord);
      const derived=g.stats.ext.renewalDerived;
      qa.seed();
      g.god=false;
      const total=g.trainingDamage.peak,hp=g.hp;
      const textures=re.sheet("ui_damage_"+Be.damageStyle).action("messages").dirs[0];
      const index={miss:0,guard:1,lucky:4}[kind];
      if(kind==="miss"){
        derived.hit=-500;
        g.damageEnemy(e,500,{src:g.basicAttack});
      }else if(kind==="lucky"){
        derived.perfectFleeTenths=1000;
        g.trainingHit({ordinary:true});
      }else{
        g.loadout.shield={};
        g.survivorAutoGuard={rank:10,end:g.time+1};
        if(survivorAutoGuardBlock(g,e,true,()=>.99))throw Error("false block");
        if(g.fx.some(f=>f.view.children[0]?.texture===textures[1]))throw Error("false Guard");
        if(!survivorAutoGuardBlock(g,e,true,()=>0))throw Error("missing block");
      }
      g.updateFxList(230);
      qa.render();
      const fx=g.fx.find(f=>f.view.children[0]?.texture===textures[index]);
      if(!fx)throw Error("missing "+kind+" hit="+derived.hit+" basic="+g.basicAttack+" fx="+g.fx.length+" hp="+g.hp+"/"+hp);
      if(kind==="lucky"&&fx.view.children[1]?.texture!==textures[5])throw Error("missing lucky text");
      qa.lastMessage=fx;
      return [hp===g.hp,total===g.trainingDamage.peak,fx.view.visible,fx.view.children[0].alpha>0];
    },
    demoNumbers(){
      const qa=window.qa;
      const g=qa.game(),e=g.enemies.find(x=>x.survivorDummyRecord);
      const add=(value,dx,crit)=>g.addNumber(value,e.x+dx,e.y,50,crit?16769126:0xffffff,1.6,crit);
      add(12345,-120,true);
      add(2345678,120,false);
      g.updateFxList(150);
      qa.render();
      return g.numbers.length;
    }
  };
}
const errors=[];
try {
  const p=await browser.newPage({locale:"zh-TW",viewport:{width:1200,height:800},serviceWorkers:"block"});
  p.on("pageerror",e=>{errors.push(e.message);console.error(e.stack?.slice(0,450))});
  p.on("requestfailed",r=>{
    if(r.url().includes("/cosmetics/"))errors.push("Missing texture "+r.url());
    else console.log("Blocked or cancelled request",new URL(r.url()).pathname.slice(0,110));
  });
  p.on("console",m=>{if(m.type()==="error"||/載入失敗/.test(m.text()))console.log(m.text().slice(0,250))});
  const blueRequests={nyar_blue:0,nyar_blue_bottom:0};
  const startupPngs=new Set(),requestedPngs=new Set();
  await p.route("**/*",async r=>{
    const url=new URL(r.request().url()),file=resolve(root,"."+url.pathname);
    if(url.pathname.startsWith("/assets/start-")&&url.pathname.endsWith(".pack")){
      for(const [key] of JSON.parse(gunzipSync(readFileSync(file)))){
        assert.ok(!key.includes("\\"),key);
        if(/^(sprites|cosmetics)\/.*\.png$/.test(key))startupPngs.add("/assets/"+key);
      }
    }else if(url.pathname.endsWith(".png"))requestedPngs.add(url.pathname);
    const layer=url.pathname.match(/^\/assets\/cosmetics\/(nyar_blue(?:_bottom)?)\.json$/)?.[1];
    if(layer&&++blueRequests[layer]===1&&layer==="nyar_blue")return r.fulfill({status:503,body:"test outage"});
    if(url.pathname==='/gate/status')return r.fulfill({contentType:"application/json",body:'{"ok":true}'});
    if(url.hostname!=="localhost"||!file.startsWith(root+sep)||!existsSync(file))return r.abort();
    if(!file.endsWith("main-B5fPZH1M.js"))return r.fulfill({path:file});
    const src=readFileSync(file,"utf8");
    return r.fulfill({contentType:"text/javascript",body:src+"\n"+readFileSync(new URL("./test-fixtures/actors.js",import.meta.url),"utf8")+"\n("+fixture.toString()+")();"});
  });
  await p.goto("http://localhost/index.html?skills=demo",{waitUntil:"domcontentloaded"});
  await p.waitForSelector("#sp-play.ready",{timeout:110000});
  assert.equal(await p.locator('[id^="survivor-preview-"]').count(),0);
  await p.evaluate(()=>qa.open());
  await p.locator('[data-opt-tab="game"]').click();
  const trail=p.locator('[data-cosmetic="footprint"]'),font=p.locator('[data-cosmetic="damageStyle"]');
  const backdrop=p.locator('[data-cosmetic="criticalBackdrop"]');
  assert.equal(await backdrop.inputValue(),"red");
  assert.equal(await trail.inputValue(),"off");
  assert.equal(await font.inputValue(),"default");
  const options=await trail.locator("option").evaluateAll(options=>options.map(x=>x.value).slice(1));
  assert.equal(options.length,18);
  await trail.selectOption("azure");await font.selectOption("digits");await backdrop.selectOption("blue");
  assert.deepEqual(await p.evaluate(()=>{
    const state=JSON.parse(localStorage.getItem("ro-survivors:settings"));
    return [state.footprint,state.damageStyle,state.criticalBackdrop];
  }),["azure","digits","blue"]);
  await p.locator('[data-check=straightNumbers]').evaluate(e=>e.click());
  if(out)await p.screenshot({path:resolve(out,"settings.png")});
  for(const width of [390,1200]){
    await p.setViewportSize({width,height:800});
    assert.equal(await p.locator('#opt-body').evaluate(x=>x.scrollWidth<=x.clientWidth+1),true);
    if(out&&width===390)await p.screenshot({path:resolve(out,"settings-mobile.png")});
  }
  await p.locator("#opt-close").click();
  await p.evaluate(()=>qa.practice());
  await p.locator("#dummy-settings [type=submit]").click({timeout:10000});
  await p.waitForSelector("#dummy-hud",{timeout:60000});
  await p.waitForFunction(()=>qa.game().trainingDamage.peak>0&&qa.game().numbers.length);
  await p.evaluate(()=>qa.freeze());
  assert.ok(startupPngs.size>0);
  assert.deepEqual([...requestedPngs].filter(url=>startupPngs.has(url)),[]);
  console.log("STARTUP_PNG_REUSE_OK",startupPngs.size);
  const shot=async name=>{if(out)await p.screenshot({path:resolve(out,name+".png")})};
  const firstHits=[];
  for(const code of ["default","classic","digits","han"]){
    await p.evaluate(()=>qa.open());
    await font.selectOption(code);
    await p.locator("#opt-close").click();
    await p.locator("#dummy-hud").getByText("重測",{exact:true}).click();
    const hit=await p.evaluate(async()=>{
      const g=qa.game();
      await g.world3d.whenReady();
      // Replay the same random sequence for all four first-hit comparisons.
      qa.seed();
      for(let i=0;i<90&&!g.numbers.length;i++)g.advance(1/30);
      g.advance(.15);qa.render();
      return [g.trainingDamage.peak,g.numbers.length];
    });
    assert.ok(hit[0]>0&&hit[1]>0);
    firstHits.push(hit[0]);
    await shot("font-"+code);
    assert.deepEqual(await p.evaluate(code=>qa.checkFont(code),code),[6,true,4,true]);
  }
  console.log("First hit DPS",firstHits);
  assert.equal(new Set(firstHits).size,1);
  const reset=async()=>{
    await p.locator("#dummy-hud").getByText("重測",{exact:true}).click();
    await p.evaluate(async()=>{
      const g=qa.game();
      await g.world3d.whenReady();
      // Make the player and target distinct for the incoming vs outgoing checks.
      g.player.x-=140;
      g.advance(.18);
      qa.render();
    });
  };
  for(const code of ["default","classic","digits","han"]){
    await p.evaluate(()=>qa.open());
    await font.selectOption(code);
    await p.locator("#opt-close").click();
    await reset();
    assert.equal(await p.evaluate(()=>qa.demoNumbers()),2);
    await shot("units-"+code);
    if(code==="digits"||code==="han"){
      for(const kind of ["miss","lucky","guard"]){
        await reset();
        assert.deepEqual(await p.evaluate(kind=>qa.message(kind),kind),[true,true,true,true]);
        await shot(kind+"-"+code);
        assert.equal(await p.evaluate(()=>{
          const g=qa.game();
          g.updateFxList(2300);
          return g.fx.includes(qa.lastMessage);
        }),false);
      }
    }
  }
  await p.evaluate(()=>qa.open());
  await backdrop.selectOption("red");
  await p.locator("#opt-close").click();
  await reset();
  assert.deepEqual(await p.evaluate(()=>qa.checkFont("han")),[6,true,4,true]);
  await p.locator("#dummy-hud").getByText("重測",{exact:true}).click();
  await p.evaluate(async()=>{
    await qa.game().world3d.whenReady();
    qa.seed();
    qa.game().advance(.6);
    qa.render();
  });
  // Exercise the same controls that users see. Step game time deterministically
  // between captures so the compositor can't advance past the chosen frame.
  for(const [i,style] of options.entries()){
    await p.evaluate(()=>qa.open());
    const code=["default","digits","han","classic"][i%4];
    await trail.selectOption(style);
    await font.selectOption(code);
    await p.locator("#opt-close").click();
    // The room is paused for deterministic screenshots. Render to drive bounded retries.
    await p.waitForFunction(id=>{qa.render();return qa.ready(id)},style,{timeout:12000});
    if(style==="blue")assert.deepEqual(blueRequests,{nyar_blue:2,nyar_blue_bottom:1});
    const report=await p.evaluate(({style,i})=>{
      const g=qa.game(),p=g.player;
      const key=i%2?"a":"d";
      g.keys.clear();g.keys.add(key);
      const start=[p.x,p.y];
      qa.render();
      for(let j=0;j<13;j++){
        g.advance(.1);
        g.renderWorld();
      }
      g.keys.clear();
      qa.render();
      const state=g.survivorSteps;
      const visible=new Set();
      for(const mark of state.marks)for(const {fx,ground} of mark.parts){
        if(fx.view.visible&&fx.sprites.some(x=>x?.visible&&x.alpha>.01))visible.add(ground?"ground":"air");
      }
      return {style,start,end:[p.x,p.y],count:state.marks.length,visible:[...visible],
        expected:Math.max(1,state.tracks.length)};
    },{style,i});
    console.log(JSON.stringify(report));
    await shot(style);
    assert.ok(report.count>0&&report.count<=6,style);
    assert.equal(report.visible.length,report.expected,style);
  }
  const quality=await p.evaluate(()=>{
    const g=qa.game();
    qa.choose({fxQuality:"low"});
    g.keys.add("d");
    for(let i=0;i<12;i++){g.advance(.1);g.renderWorld()}
    const count=g.survivorSteps.marks.length;
    g.keys.clear();
    qa.choose({fxOpacity:0});g.renderWorld();
    const hidden=!g.survivorSteps;
    qa.choose({fxOpacity:1,fxQuality:"high"});g.renderWorld();
    g.keys.add("a");
    for(let i=0;i<12;i++){g.advance(.1);g.renderWorld()}
    g.keys.clear();
    return [count,hidden,g.survivorSteps.marks.length];
  });
  assert.ok(quality[0]>0&&quality[0]<=2&&quality[1]&&quality[2]>0,JSON.stringify(quality));
  const expired=await p.evaluate(()=>{
    const g=qa.game();
    for(let i=0;i<3;i++){g.advance(.8);g.renderWorld()}
    const count=g.survivorSteps.marks.length;
    qa.choose({footprint:"off"});g.renderWorld();
    return [count,g.survivorSteps===null];
  });
  assert.deepEqual(expired,[0,true]);
  const numbersOff=await p.evaluate(()=>{
    qa.choose({damageNumbers:false});
    const g=qa.game(),count=g.numbers.length;
    g.addNumber(12345,g.player.x,g.player.y,50,0xffffff,1.6,true);
    return g.numbers.length===count;
  });
  assert.ok(numbersOff);
  await p.evaluate(()=>qa.open());
  await p.locator("#opt-defaults").click();
  assert.equal(await p.locator("[data-check=straightNumbers]").isChecked(),false);
  assert.equal(await trail.inputValue(),"off");
  assert.equal(await font.inputValue(),"default");
  assert.equal(await backdrop.inputValue(),"red");
  assert.deepEqual(errors,[]);
  console.log("COSMETICS_OK");
} finally {
  await browser.close();
}
