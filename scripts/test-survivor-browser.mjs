// Actual Chromium smoke test for all visible Renewal skill cards, and representative preview sessions.
import assert from 'node:assert/strict';
import {writeFileSync,mkdirSync} from 'node:fs';
import {chromium} from 'playwright';
const url=process.env.SURVIVOR_QA_URL??'http://127.0.0.1:8765/';
const out=process.env.SURVIVOR_QA_OUTPUT??'browser-evidence';
mkdirSync(out,{recursive:true});
const browser=await chromium.launch({headless:true,args:['--no-sandbox','--enable-unsafe-swiftshader','--use-angle=swiftshader']});
const page=await browser.newPage({viewport:{width:1280,height:900},locale:'zh-TW'});
const evidence={jobs:[],sessions:[],errors:[],failedAssets:[]};
page.on('pageerror',e=>evidence.errors.push(e.message));
page.on('response',r=>{if(r.status()>=400&&r.url().startsWith(url)&&/\/assets\//.test(r.url()))evidence.failedAssets.push({url:r.url(),status:r.status()});});
try{
 await page.goto(url+'?skills=demo',{waitUntil:'domcontentloaded',timeout:90000});
 const panel=page.locator('#survivor-preview-panel'),job=page.locator('#survivor-preview-job');
 await panel.waitFor({state:'visible',timeout:120000});
 await page.waitForFunction(()=>document.querySelectorAll('#survivor-preview-job option').length>1,{},{timeout:120000});
 const jobs=await job.locator('option').evaluateAll(xs=>xs.map(x=>({id:x.value,name:x.textContent})).filter(x=>x.id));
 const all=new Map();
 for(const entry of jobs){
   await job.selectOption(entry.id);
   const cards=await page.locator('#survivor-preview-skills button[data-skill]').evaluateAll(xs=>xs.map(x=>({id:x.dataset.skill,name:x.querySelector('strong')?.textContent,enabled:!x.disabled,icon:x.querySelector('img')?.getAttribute('src')})));
   assert.ok(cards.length,'No cards: '+entry.id);
   for(const card of cards){assert.ok(card.name?.trim(),card.id);if(card.enabled&&!all.has(card.id))all.set(card.id,entry.id);}
   evidence.jobs.push({...entry,cards});
 }
 assert.ok(all.size>=250,'Too few usable skills: '+all.size);
 await page.screenshot({path:out+'/skill-catalog.png'});
 // Run a diverse sample first; report actual browser observations separately from the full engine matrix.
 for(const id of ['bash','double_strafe','firebolt','demonstration','venom_dust','finger_offensive','asura_strike','magnus_exorcismus']){
   const entry=all.get(id);assert.ok(entry,'Missing '+id);
   await job.selectOption(entry);
   await page.locator('[data-skill="'+id+'"]').click();
   await page.locator('#survivor-preview-start').click();
   const dock=page.locator('#survivor-preview-dock');
   await dock.waitFor({state:'visible',timeout:120000});
   await page.locator('#survivor-preview-speed').selectOption('3');
   await page.waitForFunction(()=>document.querySelector('#survivor-preview-meter')?.textContent.includes('HP'),{},{timeout:30000});
   await page.waitForTimeout(5000);
   evidence.sessions.push({id,job:entry,meter:await page.locator('#survivor-preview-meter').textContent()});
   await page.screenshot({path:out+'/'+id+'.png'});
   await page.locator('#survivor-preview-back').click();
   await panel.waitFor({state:'visible'});
   // Reopening can retain selection; reset by changing job.
   const other=jobs.find(j=>j.id!==entry);if(other)await job.selectOption(other.id);
 }
 assert.deepEqual(evidence.errors,[]);
 assert.deepEqual(evidence.failedAssets,[]);
}finally{
 writeFileSync(out+'/report.json',JSON.stringify(evidence,null,2));
 await browser.close();
}
