// Actual Chromium smoke test for Renewal skill cards and preview sessions.
import {frameReport} from "./survivor-frame-report.mjs";
import {testPlanner} from './test-survivor-planner.mjs';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {writeFileSync,mkdirSync,readFileSync} from 'node:fs';
import {createRequire} from 'node:module';
import {resolve,sep} from 'node:path';
const {chromium}=createRequire(import.meta.url)('playwright');
const localRoot=process.argv[2]?resolve(process.argv[2]):null;
const url=localRoot?'http://localhost/':process.env.SURVIVOR_QA_URL??'http://127.0.0.1:8765/';
const out=process.env.SURVIVOR_QA_OUTPUT??'browser-evidence';
const expectedTargets={
 ro_pr_turnundead:'zombie',magnus_exorcismus:'zombie',signum_crucis:'zombie',
 beast_strafing:'smokie',ro_gs_bullseye:'smokie',
 estin:'lunatic',
};
const comboPrerequisites={
 beast_strafing:['double_strafe','ro_sl_hunter'],
 chain_combo:['ro_mo_tripleattack'],
 combo_finish:['ro_mo_tripleattack','chain_combo'],
 ro_nj_issen:['ninja_soul'],esma:['estun'],
 counter_kick:['ro_tk_readycounter'],heel_drop:['ro_tk_readydown'],
 tornado_kick:['ro_tk_readystorm'],roundhouse:['ro_tk_readyturn'],
 brandish_spear:['peco'],ro_wz_sightrasher:['sight'],
};
const damageCases=new Set(['ro_pr_turnundead','magnus_exorcismus','ro_gs_bullseye','asura_strike','meteor_storm',
 'grimtooth','raid','bash','magnum','arrow_repel','arrow_shower','holy_light','acid_terror','sonic_blow',
 'venom_knife','ro_ba_musicalstrike','holy_cross','shield_boomerang','shield_charge',
 'ro_dc_throwarrow','desperado','ro_gs_dust','ro_gs_fullbuster','rapid_shower','spread_attack',
 'tracking','blitz_beat','phantasmic_arrow','bowling_bash','charge_attack','pierce','spear_boomerang',
 'ro_kn_spearstab','cart_revolution','mammonite','ro_mg_fireball','fire_wall','frost_diver',
 'lightning','napalm','soul_strike','thunderstorm','ro_mo_balkyoung','ro_mo_investigate',
 'ro_nj_bakuenryu','lightning_strike','huuma','ro_nj_hyousensou','ro_nj_hyousyouraku',
 'ro_nj_kaensin','ro_nj_kamaitachi','ro_nj_kasumikiri','flaming_petals','kunai',
 'ro_nj_raigekisai','shuriken','ro_nj_tatamigaeshi','ro_nj_zenynage','envenom',
 'sand_attack','throw_stone','earth_spike','heavens_drive','jupitel_thunder',
 'lord_of_vermilion','ro_wz_waterball','estin','estun','ro_gs_fling','triple_action',
 'ground_drift','ro_as_splasher','ro_am_spheremine','back_stab','intimidate',
 'grand_cross','fire_pillar','frost_nova','storm_gust','demonstration',
 'ro_tk_jumpkick','ro_nj_kirikage','ro_gs_piercingshot','finger_offensive',
 'warmth_sun','ro_sg_moon_warm','ro_sg_star_warm','ro_ht_freezingtrap',
 'ruwach','firebolt','coldbolt','double_strafe','claymore_trap','ro_ht_landmine','ro_ht_blastmine']);
const requiredTargetStatuses={ro_ht_freezingtrap:"frozen",venom_dust:"poisoned"};
const requiredSounds={
 sight:'ef_sight',ruwach:'ef_ruwach',firebolt:['ef_firearrow','ef_firearrow2','ef_firearrow3'],coldbolt:['ef_icearrow1','ef_icearrow2','ef_icearrow3'],double_strafe:'hit_arrow',
 ro_mg_fireball:'ef_fireball',frost_diver:'ef_frostdiver2',thunderstorm:'ef_thunderstorm',
 claymore_trap:'ef_firehit',ro_ht_landmine:'ef_firehit',ro_ht_blastmine:'ef_firehit',
};
mkdirSync(out,{recursive:true});
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,headless:true,args:['--no-sandbox','--enable-unsafe-swiftshader','--use-angle=swiftshader']});
const mobilePerf=process.env.SURVIVOR_MOBILE_PERF==="1";
const page=await browser.newPage({...(mobilePerf?{viewport:{width:390,height:844},isMobile:true,hasTouch:true}:{viewport:{width:1280,height:900}}),locale:'zh-TW'});
page.on('console',m=>{if(m.type()==='error')console.error(m.text().slice(0,320))});
const cdp=mobilePerf?await page.context().newCDPSession(page):null;
const heaps=[];
// Software WebGL can delay even DOM reads while a large effect is rendering.
page.setDefaultTimeout(90000);
// Observe requests and Web Audio playback in Chromium without changing the preview.
await page.addInitScript(() => {
 const sources = new WeakMap();
 const decoded = new WeakMap();
 const played = [];
 const sounds = /\/assets\/sounds\//;
 // Preserve the URL through the loader's gzip stream and synthetic Response.
 const streamURLs=new WeakMap();
 const body=Object.getOwnPropertyDescriptor(Response.prototype,"body");
 Object.defineProperty(Response.prototype,"body",{...body,get(){
   const stream=body.get.call(this);
   if(stream&&sounds.test(this.url))streamURLs.set(stream,this.url);
   return stream;
 }});
 const pipe=ReadableStream.prototype.pipeThrough;
 ReadableStream.prototype.pipeThrough=function(...args){
   const output=Reflect.apply(pipe,this,args);
   if(streamURLs.has(this))streamURLs.set(output,streamURLs.get(this));
   return output;
 };
 const arrayBuffer = Response.prototype.arrayBuffer;
 Response.prototype.arrayBuffer = function (...args) {
   const result = Reflect.apply(arrayBuffer,this,args);
   const url = this.url||streamURLs.get(this.body);
   if(sounds.test(url)) result.then(buffer=>sources.set(buffer,url),()=>{});
   return result;
 };
 const decode = BaseAudioContext.prototype.decodeAudioData;
 BaseAudioContext.prototype.decodeAudioData = function (bytes,...args) {
   const url=sources.get(bytes);
   const result=Reflect.apply(decode,this,[bytes,...args]);
   if(url) result.then(buffer=>decoded.set(buffer,url),()=>{});
   return result;
 };
 const start = AudioBufferSourceNode.prototype.start;
 AudioBufferSourceNode.prototype.start = function (...args) {
   const result=Reflect.apply(start,this,args);
   const url=decoded.get(this.buffer);
   if(url) played.push(new URL(url).pathname);
   return result;
 };
 window.survivorQAPlayedSounds=played;
});
const evidence={performance:[],jobs:[],sessions:[],errors:[],failedAssets:[],failures:[],screenshots:[],captureFailures:[],animationSamples:[]};
const catalog=JSON.parse(readFileSync(new URL('survivor-job-skills.json',import.meta.url))).renewal;
const shard=Number(process.env.SURVIVOR_QA_SHARD??0), shards=Number(process.env.SURVIVOR_QA_SHARDS??1);
assert.ok(Number.isInteger(shard)&&shard>=0&&shard<shards);
evidence.shard=shard;evidence.shards=shards;
let activeSkill=null,phase="bootstrap",loadedAssets=new Set();
async function playedSounds() {
 return page.evaluate(()=>window.survivorQAPlayedSounds);
}
// Short multi-frame samples supplement, not replace, visual inspection.
// Focused runs only: no additional full-catalog browser workload.
async function captureAnimation(id){
 const frames=[];
 const canvas=page.locator('canvas:visible').first();
 if(!(await canvas.count()))throw new Error('No visible combat canvas: '+id);
 const start=Date.now();
 for(let index=0;index<4;index++){
   const name=id+'-frame-'+index+'.png';
   const bytes=await canvas.screenshot({path:out+'/'+name,timeout:90000});
   frames.push({name,elapsedMs:Date.now()-start,sha256:createHash('sha256').update(bytes).digest('hex')});
   if(index<3)await page.waitForTimeout(180);
 }
 const uniqueFrames=new Set(frames.map(frame=>frame.sha256)).size;
 evidence.animationSamples.push({id,frames,uniqueFrames,assessment:'canvas changes only; skill-specific visual accuracy not reviewed'});
}
async function capture(name) {
 const started = Date.now();
 try {
   await page.screenshot({path:out+'/'+name+'.png',timeout:90000});
   evidence.screenshots.push({name,elapsedMs:Date.now()-started});
 } catch(error) {
   const failure={name,id:activeSkill,elapsedMs:Date.now()-started,message:String(error)};
   evidence.captureFailures.push(failure);
   console.error('SCREENSHOT_FAILURE',JSON.stringify(failure));
 }
}
page.on('pageerror',e=>{
 const error={id:activeSkill,phase,message:e.message,stack:e.stack};
 evidence.errors.push(error);console.error("BROWSER_ERROR",JSON.stringify(error));
});
page.on('response',response=>{
 const asset=response.url();
 if(new URL(asset).origin===new URL(url).origin&&new URL(asset).pathname.includes("/splash/")){
   if(!asset.startsWith(url+"splash/")||response.status()>=400)
     evidence.failedAssets.push({id:activeSkill,phase,url:asset,status:response.status()});
   return;
 }
 if(!asset.startsWith(url)||!/\/assets\//.test(asset)) return;
 const status=response.status();
 if(status>=400) evidence.failedAssets.push({id:activeSkill,phase,url:asset,status});
 else if(activeSkill&&(phase==='entry'||phase==='combat')) loadedAssets.add(new URL(asset).pathname);
});
try{
 const serve=route=>{
   const u=new URL(route.request().url()),file=resolve(localRoot,"."+(u.pathname==="/"?"/index.html":u.pathname));
   if(u.origin!==new URL(url).origin||!file.startsWith(localRoot+sep))return route.abort();
   if(u.pathname==="/gate/status")return route.fulfill({json:{ok:true}});
   return route.fulfill({path:file});
 };
 if(localRoot)await page.context().route("**/*",serve);
 if(shard===0)await testPlanner(browser,url,localRoot?serve:null);
 // The regression arena exists only in Playwright's intercepted response.
 const fixture=name=>readFileSync(new URL("./test-fixtures/"+name,import.meta.url),"utf8");
 const room=fixture("actors.js")+fixture("skill-room.js");
 await page.route(/\/build(?:-[0-9a-f]+)?\/main-B5fPZH1M\.js$/,async route=>{
   const res=localRoot?null:await route.fetch();
   const source=localRoot?readFileSync(resolve(localRoot,"."+new URL(route.request().url()).pathname),"utf8"):await res.text();
   const init="survivorRegisterSourceSkills();const r=z1.create(Es);";
   assert.ok(source.includes(init));
   const hook="survivorRegisterSourceSkills();document.body.insertAdjacentHTML('beforeend',"+JSON.stringify(fixture("skill-room.html"))+");survivorMountSkillPreview();const r=z1.create(Es);";
   await route.fulfill({response:res??undefined,contentType:'text/javascript',body:source.replace(init,()=>hook)+"\n"+room});
 });
 await page.goto(url,{waitUntil:'domcontentloaded',timeout:90000});
 const panel=page.locator('#survivor-preview-panel'),job=page.locator('#survivor-preview-job');
 await panel.waitFor({state:'visible',timeout:120000}).catch(async error=>{
   console.error('ARENA_STARTUP',(await page.locator('body').innerText()).slice(0,220),evidence.errors.slice(0,2));
   throw error;
 });
 await page.waitForFunction(()=>document.querySelectorAll('#survivor-preview-job option').length>1,{},{timeout:120000});
 const jobs=await job.locator('option').evaluateAll(xs=>xs.map(x=>({id:x.value,name:x.textContent})).filter(x=>x.id));
 const all=new Map();
 for(const entry of jobs){
   await job.selectOption(entry.id);
   const cards=await page.locator('#survivor-preview-skills button[data-skill]').evaluateAll(xs=>xs.map(x=>({id:x.dataset.skill,name:x.querySelector('strong')?.textContent,enabled:!x.disabled,icon:x.querySelector('img')?.getAttribute('src')})));
   assert.ok(cards.length,'No cards: '+entry.id);
   for(const card of cards){assert.ok(card.name?.trim(),card.id);assert.ok(card.enabled && catalog[card.id] && !['review','tradeBonus','refineBonus','copySelection','hide'].includes(catalog[card.id].kind),'Unavailable skill visible: '+card.id);if(card.enabled&&!all.has(card.id))all.set(card.id,entry.id);}
   evidence.jobs.push({...entry,cards});
 }
 const prerequisiteOnly=new Set(["sn_al_teleport","sn_al_warp","sn_al_holywater","sn_mc_inccarry","peaceful_break","ro_sg_friend","ro_sl_alchemist","ro_sl_barddancer","ro_sl_monk","ro_sl_rogue","ro_sl_soullinker","ro_sl_wizard"]);
 for(const id of prerequisiteOnly){
   assert.ok(catalog[id],"Missing prerequisite "+id);
   assert.ok(!all.has(id),"Prerequisite should not be castable "+id);
 }
 const expected=Object.entries(catalog).filter(([id,skill])=>!prerequisiteOnly.has(id)&&!["review","tradeBonus","refineBonus","copySelection","hide"].includes(skill.kind)).map(([id])=>id).sort();
 const missing=expected.filter(id=>!all.has(id));assert.deepEqual(missing,[],"Missing usable catalog skills");
 for(const id of [...damageCases,...Object.keys(requiredTargetStatuses),...Object.keys(requiredSounds),...Object.keys(comboPrerequisites)]) assert.ok(expected.includes(id),'Stale damage fixture: '+id);
 evidence.damageRequired=expected.filter(id=>damageCases.has(id)||comboPrerequisites[id]?.length);
 evidence.damageNotRequired=expected.filter(id=>!evidence.damageRequired.includes(id));
 evidence.expectedCount=expected.length;
 const focusedIds=[...new Set((process.env.SURVIVOR_QA_SKILL??'').split(',').map(id=>id.trim()).filter(Boolean))];
 const unknownIds=focusedIds.filter(id=>!all.has(id)||!expected.includes(id));
 assert.deepEqual(unknownIds,[],'Unknown combat skills');
 const assigned=focusedIds.length?focusedIds:expected.filter((id,i)=>i%shards===shard);
 evidence.assigned=assigned;
 // Preserve the assigned skills even if Chromium times out before the first result.
 writeFileSync(out+'/report.json',JSON.stringify(evidence,null,2));
 if(shard===0){
   const original=page.viewportSize();
   evidence.catalogLayout=[];
   try{
     for(const [width,height] of [[1280,900],[390,844],[844,390],[320,568]]){
       await page.setViewportSize({width,height});
       const result=await job.evaluate(select=>{
         const panel=document.querySelector('.survivor-preview-window');
         const ids=new Set(),overflow=new Set();
         for(const option of select.options){
           if(!option.value)continue;
           select.value=option.value;
           select.dispatchEvent(new Event("change"));
           for(const card of document.querySelectorAll('.survivor-preview-card')){
             const id=card.dataset.skill;
             ids.add(id);
             if(card.scrollHeight>card.clientHeight+1||card.scrollWidth>card.clientWidth+1||
                card.querySelector('span').getBoundingClientRect().bottom>card.getBoundingClientRect().bottom+1)overflow.add(id);
           }
         }
         return {count:ids.size,overflow:[...overflow],horizontal:panel.scrollWidth-panel.clientWidth};
       });
       evidence.catalogLayout.push({width,height,...result});
       assert.equal(result.count,expected.length);
       assert.deepEqual(result.overflow,[],"Skill text overflow at "+width+"x"+height);
       assert.ok(result.horizontal<=1,"Panel overflow at "+width+"x"+height);
     }
     console.log("SKILL_LAYOUT",JSON.stringify(evidence.catalogLayout));
   }finally{
     await page.setViewportSize(original);
   }
 }
 await capture('skill-catalog');
 for(const id of assigned){
   activeSkill=id;phase='selection';loadedAssets=new Set();
   try{
   const prerequisites=comboPrerequisites[id]??[];
   const entry=prerequisites.length?evidence.jobs.find(candidate=>
     [id,...prerequisites].every(skill=>candidate.cards.some(card=>card.id===skill&&card.enabled)))?.id:all.get(id);
   assert.ok(entry,'Missing trial configuration for '+id);
   await job.selectOption(entry);
   for(const skill of [id,...prerequisites]) await page.locator('[data-skill="'+skill+'"]').click();
   if(id==='asura_strike') {
     const description=await page.locator('[data-skill="asura_strike"]').textContent();
     assert.match(description,/SP 消耗為 0/u);
   }
   const initialSounds=(await playedSounds()).length;
   phase='entry';
   await page.locator('#survivor-preview-start').click();
   const dock=page.locator('#survivor-preview-dock');
   await page.waitForFunction(()=>{
     const notice=document.getElementById("survivor-preview-notice")?.textContent;
     return !document.getElementById("survivor-preview-dock")?.hidden||(notice&&!notice.startsWith("正在載入"));
   },null,{timeout:120000});
   assert.ok(await dock.isVisible(),await page.locator("#survivor-preview-notice").innerText());
   phase='combat';
   await page.locator('#survivor-preview-speed').selectOption('3');
   phase='meter-ready';
   const meterStarted=Date.now();
   await page.waitForFunction(()=>document.querySelector('#survivor-preview-meter')?.textContent.includes('HP'),{},{timeout:90000});
   const meterReadyMs=Date.now()-meterStarted;
   if(mobilePerf||process.env.SURVIVOR_DESKTOP_PERF==="1"){
     const intervals=await page.evaluate(()=>new Promise(resolve=>{
       const ms=[];
       requestAnimationFrame(start=>{
         let previous=start;
         function draw(t){
           ms.push(t-previous);previous=t;
           if(t-start<5000)return requestAnimationFrame(draw);
           resolve(ms);
         }
         requestAnimationFrame(draw);
       });
     }));
     const sample=frameReport(intervals);
     evidence.performance.push({id,meterReadyMs,viewport:page.viewportSize(),...sample});
     console.log(mobilePerf?"MOBILE_RENDER":"DESKTOP_RENDER",id,meterReadyMs,JSON.stringify(sample));
     assert.ok(sample.frames>1&&!page.isClosed());
     const target=Number(process.env.SURVIVOR_MIN_FPS??0);
     assert.ok(Number.isFinite(target)&&target>=0&&sample.worstFps>=target,id+" worst second "+sample.worstFps+" FPS, target "+target);
   }
   assert.match(await page.locator('#survivor-preview-meter').textContent(), /^本局等級 \d+\s+傷害 [\d,]+\s+HP \d+$/u);
   phase='combat';
   if(focusedIds.length && ['attack','native','blessing','energyCoat','heal'].includes(catalog[id].kind)) {
     phase='animation-sampling';
     await captureAnimation(id);
     phase='combat';
   }
   await page.waitForTimeout(1200);
   const target=await dock.getAttribute('data-target');
   assert.equal(target,expectedTargets[id]??'poring','Training target for '+id);
   const requiredSound=focusedIds.length ? requiredSounds[id] : undefined;
   const requiresDamage=damageCases.has(id)||prerequisites.length>0;
   if(requiresDamage) {
     await page.waitForFunction(skill=>{
       const damage=document.querySelector('#survivor-preview-meter')?.dataset.damageBySkill??'{}';
       return JSON.parse(damage)[skill]>0;
     },id,{timeout:90000});
   }
   const targetStatus=requiredTargetStatuses[id];
   let targetStatuses=null;
   if(targetStatus) {
     const observed=await page.waitForFunction(status=>{
       const counts=JSON.parse(document.querySelector('#survivor-preview-meter')?.dataset.targetStatuses??'{}');
       return counts[status]>0 && counts[status]<counts.total ? counts : false;
     },targetStatus,{timeout:90000});
     targetStatuses=await observed.jsonValue();
     await observed.dispose();
   }
   if(requiredSound) {
     const soundFiles=[requiredSound].flat().flatMap(sound=>[sound+'.wav',sound+'.wav.pack']);
     await page.waitForFunction(({initialSounds,soundFiles})=>
       window.survivorQAPlayedSounds.slice(initialSounds).some(url=>
         soundFiles.includes(new URL(url,location.href).pathname.split('/').pop())),
       {initialSounds,soundFiles},{timeout:90000});
   }
   const {meter,damageBySkill}=await page.locator('#survivor-preview-meter').evaluate(element=>({
     meter:element.textContent,
     damageBySkill:JSON.parse(element.dataset.damageBySkill??'{}'),
   }));
   const sounds=[...new Set((await playedSounds()).slice(initialSounds))];
   const assets=[...loadedAssets].sort();
   // Capture each assigned skill, including passive/support sessions.
   // A still frame proves capture coverage, not the presence or accuracy of animation.
   phase='screenshot';
   await capture(id);
   phase='exit';
   // Under software WebGL, input dispatch can be delayed by rendering.
   // Keep the real input path and verify the completed transition.
   await page.locator('#survivor-preview-back').click({timeout:90000});
   await panel.waitFor({state:'visible',timeout:90000});
   await dock.waitFor({state:'hidden',timeout:90000});
   if(mobilePerf){
     await cdp.send("HeapProfiler.collectGarbage");
     const {usedSize}=await cdp.send("Runtime.getHeapUsage");
     heaps.push(usedSize);
     console.log("MOBILE_HEAP_AFTER_EXIT",id,Math.round(usedSize/1048576));
     assert.ok(usedSize<heaps[0]+64*1048576,"retained JS heap grew by 64 MiB");
   }
   const activeHandlers=await dock.evaluate(element=>
     [...element.querySelectorAll('button, select')]
       .filter(control=>control.onclick||control.onchange)
       .map(control=>control.id)
   );
   assert.deepEqual(activeHandlers,[],'Preview controls retained session handlers after '+id);
   // Reopening can retain selection; reset by changing job.
   const other=jobs.find(j=>j.id!==entry);if(other)await job.selectOption(other.id);
   if(id==="sight") assert.equal(damageBySkill[id] ?? 0, 0, "Sight must not damage its revealed target");
   if(requiresDamage) assert.ok(Number.isFinite(damageBySkill[id])&&damageBySkill[id]>0,'Missing positive finite skill damage: '+id);
   evidence.sessions.push({id,job:entry,target,prerequisites,meter,meterReadyMs,damageBySkill,targetStatuses,assets,sounds,
     skillKind:catalog[id].kind,combatScreenshot:evidence.screenshots.some(shot=>shot.name===id)?id+'.png':null,
     visualQuality:'not-reviewed',damageAssertion:requiresDamage?'passed':'not-required',soundAssertion:requiredSound?'passed':'not-required'});
   }catch(error){
     evidence.failures.push({id,phase,message:String(error)});console.error('SKILL_FAILURE',id,phase,String(error));
     phase='failure-screenshot';
     await capture('failed-'+id);
     await page.goto(url,{waitUntil:'domcontentloaded'});
     await panel.waitFor({state:'visible',timeout:120000});
   }
   writeFileSync(out+'/report.json',JSON.stringify(evidence,null,2));
   console.log('SKILL_PROGRESS',shard,evidence.sessions.length,evidence.failures.length,id);
 }
 activeSkill=null;phase='complete';
 console.log('SKILL_ANIMATION_SAMPLES',JSON.stringify(evidence.animationSamples.map(({id,frames,uniqueFrames})=>({id,frames:frames.length,uniqueFrames}))));
 evidence.damageAssertionCount=evidence.sessions.filter(session=>session.damageAssertion==='passed').length;
 evidence.soundAssertionCount=evidence.sessions.filter(session=>session.soundAssertion==='passed').length;
 evidence.screenshotCoverage=evidence.sessions.filter(session=>session.combatScreenshot!==null).length;
 assert.equal(evidence.screenshotCoverage,evidence.sessions.length,'Missing per-skill combat screenshot');
 console.log('SKILL_SCREENSHOT_COVERAGE',JSON.stringify({captured:evidence.screenshotCoverage,assigned:assigned.length,visualQuality:'not-reviewed'}));
 console.log('SKILL_ASSERTION_COVERAGE',JSON.stringify({damage:evidence.damageAssertionCount,sound:evidence.soundAssertionCount,sessions:evidence.sessions.length}));
 assert.deepEqual([...evidence.sessions.map(session=>session.id),...evidence.failures.map(failure=>failure.id)].sort(),
   [...assigned].sort(),'Missing or duplicate browser skill results');
 assert.deepEqual(evidence.failures,[]);
 assert.deepEqual(evidence.errors,[]);
 assert.deepEqual(evidence.failedAssets,[]);
 assert.deepEqual(evidence.captureFailures,[],'Screenshot evidence failed');
}finally{
 console.log('SKILL_BATCH_RESULT',JSON.stringify({
   shard, shards, expectedCount:evidence.expectedCount,
   assigned:evidence.assigned??[],
   passed:evidence.sessions.map(session=>session.id),
   failed:evidence.failures,
   pageErrors:evidence.errors.map(({id,phase,message})=>({id,phase,message})),
   assetFailures:evidence.failedAssets,
   screenshotFailures:evidence.captureFailures,
   combatScreenshots:evidence.sessions.filter(session=>session.combatScreenshot).map(session=>session.id),
   visualQuality:'not-reviewed',
 }));
 writeFileSync(out+'/report.json',JSON.stringify(evidence,null,2));
 await browser.close();
}
