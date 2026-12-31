// Chromium interaction checks with a disposable wallet. No login or server calls.
const {chromium}=require("playwright"),assert=require("node:assert/strict"),fs=require("node:fs");
const read=name=>fs.readFileSync(__dirname+"/survivor-"+name,"utf8");
function section(src,a,b){
 const i=src.indexOf(a),j=src.indexOf(b,i);
 assert.ok(i>=0&&j>i,a);return src.slice(i,j);
}
const cap=read("capsule.mjs"),tower=read("infinite-tower.js");
const code=`
let wallet={inventory:[],mvpCapsules:2,capsuleState:{misses:149}};
const Pt=()=>wallet,capsuleSave=w=>wallet=w,shadowBook={},christmasShopOpen=()=>false;
const capsuleIcon=()=>document.createElement("img"),Lh=(itemId,n)=>({itemId,cards:Array(n).fill(null)});
const capsuleNotes={410339:"HIT +20。"},capsuleTargets=[{id:410339,name:"輕便望遠鏡-LT",slot:"頭中",sockets:1}];
${section(cap,'export const capsuleSupplies','export function capsuleToggle').replaceAll('export ','')}
${section(cap,'function capsuleTown(','function capsuleIcon(')}
${section(tower,'const worldNumber=', 'function towerPanel(')}
${read('vault.js')}
${read('detail-panel.js')}
const W=null,st=()=>({id:"test"});
survivorDetailRows=()=>[[],[],[]];
svSaveSet=(w,c,name)=>{w.capsuleState.gearSets={test:[{name,job:"測試"}]}};
window.qaWallet=Pt;
capsuleTown();`;
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH});
 try{
  for(const width of [320,390,1280]){
   const reduced=width===320;
   const p=await browser.newPage({viewport:{width,height:width===320?568:800},hasTouch:width<700,reducedMotion:reduced?"reduce":"no-preference"});
   const errors=[];p.on("pageerror",e=>errors.push(e.message));
   p.setDefaultTimeout(4000);
   await p.setContent('<main><div id="anchor"></div></main><strong id="kills"></strong>');
   await p.addStyleTag({content:read("ui-motion.css")});
   await p.addScriptTag({content:code});
   const input=p.getByLabel("搜尋頭獎"),panel=p.locator("#mvp-machine");
   await input.fill("４１０３３９");
   assert.equal(await panel.locator(".mc-found").textContent(),"1 項");
   await input.press("Enter");
   assert.equal(await p.evaluate(()=>qaWallet().mvpCapsules),2);
   const draw=panel.getByRole("button",{name:"1 抽",exact:true});
   await draw.click();
   assert.match(await panel.locator(".mc-win").innerText(),/保底獲得.*輕便望遠鏡/);
   assert.equal(await p.evaluate(()=>qaWallet().mvpCapsules),1);
   assert.equal(await panel.locator(".mc-win").evaluate(n=>getComputedStyle(n).animationName==="none"),reduced);
   assert.ok(await panel.evaluate(n=>n.scrollWidth<=n.clientWidth+1));
   if(width<720)await panel.locator("[data-back]").click();
   await input.press("Escape");assert.equal(await input.inputValue(),"");
   await input.press("ArrowDown");await p.keyboard.press("End");
   assert.equal(await p.evaluate(()=>document.activeElement.dataset.prize),"1001256");
   await panel.locator("[data-close]").click();
   await p.evaluate(()=>svSetPanel("test",()=>{}));
   const name=p.getByLabel("新套組名稱");
   await name.fill("測試套組");await name.press("Enter");
   assert.equal(await p.locator(".sv-vault article b").textContent(),"測試套組");
   assert.ok(await p.locator(".sv-vault main").evaluate(n=>n.scrollWidth<=n.clientWidth+1));
   await p.locator(".sv-vault header button").click();
   await p.evaluate(()=>{svSetNotice("甲");svSetNotice("乙");survivorDetailPanel(document.getElementById("anchor"),{})});
   assert.match(await p.locator(".sv-set-notice").innerText(),/乙/);
   await p.locator('[data-view="detail"]').click();
   await p.locator('[data-view="0"]').press("ArrowRight");
   assert.equal(await p.locator('[data-view="1"]').getAttribute("aria-pressed"),"true");
   const result=await p.evaluate(()=>{
    const n=document.getElementById("kills"),room={};let calls=0;
    n.animate=()=>calls++;
    for(const v of [0,10,10,11])survivorPeakFeedback(n,v,room);
    return [n.textContent,calls];
   });
   assert.deepEqual(result,["最高 DPS 11",reduced?0:1]);
   assert.deepEqual(errors,[]);
   console.log("UI_MOTION_OK",width);
   await p.close();
  }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
