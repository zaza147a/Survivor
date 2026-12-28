// node scripts/test-survivor-rune-menu-browser.cjs dist
const {chromium}=require('playwright'),assert=require('node:assert/strict');
const {readFileSync}=require('node:fs'),{resolve}=require('node:path');
const read=file=>readFileSync(resolve(__dirname,'survivor-'+file),'utf8');
async function check(browser,width){
 const page=await browser.newPage({viewport:{width,height:760}});
 page.setDefaultTimeout(5000);
 const errors=[];
 page.on('pageerror',err=>errors.push(err.message));
 page.on('dialog',d=>d.accept());
 await page.addStyleTag({content:read('custom-gauntlet.css')});
 await page.addScriptTag({content:['custom-gauntlet','rune-data','rune-defense','rune-auras','runes','rune-zones','training'].map(n=>read(n+'.js')).join('\n')+`
 const coffeeButton=()=>document.createElement("button");
 const hero={level:285,newPayonEnabled:true,upperJob:"mage",name:"QA"};
 let wallet={raidMaterials:{980203:4,980201:30,980202:1},customRunes:{c:{holes:{one:2,aura:2},one:{core:15,pair:'咒暴'}}}};
 const st=()=>hero,Pt=()=>wallet,Yo=v=>wallet=v,jo=String,shadowMaterialIcon=()=>"",re={icons:new Map()},we={};
 const survivorKnownRanks=()=>({}),upperNames={mage:'禁咒魔導士'},customAuthorize=async()=>true,survivorBossRaces={Formless:"無形"};
 const draws=[.999,0,.6,.81,.92];
 gauntletCooldownPreview=()=>[[],[]];
 runeRollHoles=(orig=>()=>orig(()=>draws.shift()))(runeRollHoles);
 gauntletUpgrades("c",()=>true);
 window.qaWallet=()=>wallet;
 `});
 assert.deepEqual(errors,[]);
 const menu=page.locator('.rune-menu');
 await menu.locator(':scope > summary').click();
 await menu.locator('.rune-aura details').last().locator('summary').click();
 for(const [i,n] of [[0,6],[0,1],[1,3],[2,4],[-1,0],[3,5]]){
  const button=i===-1?menu.locator(':scope > button').first():menu.locator('fieldset > button').nth(i);
  await button.evaluate(b=>b.scrollIntoView({block:'center'}));
  const before=await button.boundingBox();
  await button.click();
  await page.waitForFunction(()=>document.querySelector('dialog[open] .rune-menu[open]')&&!document.querySelector('dialog[data-busy]'));
  const after=await button.boundingBox();
  assert.ok(Math.abs(before.y-after.y)<2,[i,before.y,after.y].join(' '));
  if(n)assert.match(await menu.locator('legend').nth(i).innerText(),new RegExp(n+' 孔'));
  assert.equal(await menu.locator('details[open]').count(),1);
 }
 const wallet=await page.evaluate(()=>qaWallet());
 assert.equal(wallet.customRunes.c.one.pair,'咒');
 assert.equal(wallet.raidMaterials[980203],0);
 assert.equal(await menu.locator('fieldset > button:disabled').count(),4);
 assert.equal(await page.locator('.rune-menu + button').isDisabled(),true);
 await page.evaluate(()=>{document.querySelector('dialog').close();survivorDummyDialog(hero,null,true)});
 assert.ok(await page.locator('[name=customDummy]').isChecked());
 const reduction=page.locator('[name=dummyReduction]');
 assert.equal(await reduction.inputValue(),'99.995');
 await page.getByText('世界首領 99.99%',{exact:true}).click();
 assert.equal(await reduction.inputValue(),'99.99');
 for(const value of ['-1','100.1','99.9999999','','0','62.5','99.999999','100']){
  await reduction.fill(value);
  assert.equal(await reduction.evaluate(input=>input.checkValidity()),['0','62.5','99.999999','100'].includes(value));
 }
 await page.locator('[name=customDummy]').uncheck();
 assert.ok(await reduction.isDisabled());
 await page.getByText('取消',{exact:true}).click();
 await page.evaluate(()=>survivorDummyDialog({...hero,level:284}));
 assert.equal(await page.locator('[name=customDummy]').count(),0);
 await page.route('https://wiki.test/',route=>route.fulfill({contentType:'text/html',path:resolve(process.argv[2],'wiki.html')}));
 await page.goto('https://wiki.test/#runes');
 assert.equal(await page.locator('.rune-odds b').count(),6);
 await page.selectOption('#filter','風鷹狩獵者');
 await page.fill('#query','微風恐懼');
 await page.locator('article').getByText('擴散',{exact:true}).click();
 await page.locator('article h3').filter({hasText:'可搭配的核心'}).waitFor();
 await page.locator('article').getByText('自創木樁與最高 DPS').click();
 await page.locator('article').getByText(/99.995%/).waitFor();
 assert.deepEqual(errors,[]);
 await page.close();
 console.log('RUNE_MENU_OK',width);
}
(async()=>{
 const browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM});
 try{for(const width of [390,1280])await check(browser,width)}finally{await browser.close()}
})();
