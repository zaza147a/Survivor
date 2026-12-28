// node scripts/test-survivor-rune-menu-browser.cjs dist
const {chromium}=require('playwright'),assert=require('node:assert/strict');
const {readFileSync}=require('node:fs'),{resolve}=require('node:path');
const read=file=>readFileSync(resolve(__dirname,'survivor-'+file),'utf8');
async function check(browser,width){
 const page=await browser.newPage({hasTouch:width<600,viewport:{width,height:760}});
 page.setDefaultTimeout(5000);
 const errors=[];
 page.on('pageerror',err=>errors.push(err.message));
 page.on('dialog',d=>d.accept());
 await page.addStyleTag({content:read('custom-gauntlet.css')});
 await page.addScriptTag({content:['custom-gauntlet','rune-data','rune-defense','rune-auras','runes','rune-zones','training'].map(n=>read(n+'.js')).join('\n')+`
 const coffeeButton=()=>document.createElement("button");
 const hero={level:285,newPayonEnabled:true,upperJob:"mage",name:"QA"};
 let wallet={raidMaterials:{980203:4,980201:57,980202:1},customRunes:{c:{holes:{one:2,aura:2},one:{core:15,pair:'咒暴'}}}};
 const st=()=>hero,Pt=()=>wallet,Yo=v=>{window.writes++;wallet=v},jo=String,shadowMaterialIcon=()=>"",re={icons:new Map()},we={};
 const survivorKnownRanks=()=>({}),upperNames={mage:'禁咒魔導士'},customAuthorize=async()=>true,survivorBossRaces={Formless:"無形"};
 const draws=[.999,0,.6,.81,.92,0,.99,.9,0];
 gauntletCooldownPreview=()=>[[],[]];
 runeRollHoles=(orig=>()=>orig(()=>draws.shift()))(runeRollHoles);
 gauntletUpgrades("c",()=>true);
 window.writes=0;window.qaWallet=()=>wallet;
 `});
 assert.deepEqual(errors,[]);
 const menu=page.locator('.rune-menu');
 const tabView=key=>page.locator('.gm-tabs [data-view='+key+']').click();
 assert.ok(await menu.isHidden());
 await tabView('skills');
 assert.ok(await menu.locator('.rune-aura').isHidden());
 await menu.locator('[aria-label="打王切換門檻"]').fill('8');
 await tabView('aura');
 const auras=menu.locator('.aura-list').first().locator('input');
 assert.equal(await auras.count(),24);
 if(width<600){
  const client=await page.context().newCDPSession(page);
  for(const [type,y] of [['touchStart',590],['touchMove',520],['touchMove',410],['touchMove',310],['touchEnd',0]]){
   await client.send('Input.dispatchTouchEvent',{type,touchPoints:y?[{x:175,y}]:[]});
  }
  await page.waitForFunction(()=>document.querySelector('dialog').scrollTop>50);
  await client.detach();
 }
 await auras.last().check();
 assert.ok(await auras.last().isChecked());
 await auras.last().uncheck();
 await auras.first().check();
 await tabView('skills');
 assert.equal(await menu.locator('[aria-label="打王切換門檻"]').inputValue(),'8');
 const shop=menu.locator('.rune-shop'),qty=shop.locator('input'),buy=shop.locator('button').last();
 for(const value of ['','0','1.5','6','-1']){
  await qty.fill(value);assert.ok(await buy.isDisabled());
 }
 await shop.getByText('最大').click();
 assert.equal(await qty.inputValue(),'5');
 await buy.evaluate(b=>{b.click();b.click()});
 await shop.getByText(/已兌換 5 顆/).waitFor();
 assert.equal(await page.evaluate(()=>window.writes),1);
 assert.equal(await page.evaluate(()=>qaWallet().raidMaterials[980201]),7);
 assert.equal(await page.evaluate(()=>qaWallet().raidMaterials[980203]),9);
 assert.ok(await buy.isDisabled());
 await tabView('aura');
 assert.ok(await auras.first().isChecked());
 await tabView('skills');
 for(const [i,n] of [[0,6],[0,1],[1,3],[2,4],[3,5]]){
  if(i===3)await tabView('aura');
  const button=menu.locator('fieldset > button').nth(i);
  await button.evaluate(b=>b.scrollIntoView({block:'center'}));
  const before=await button.boundingBox();
  await button.click();
  await page.waitForFunction(()=>!document.querySelector('dialog[data-busy]'));
  const after=await button.boundingBox();
  assert.ok(Math.abs(before.y-after.y)<2,[i,before.y,after.y].join(' '));
  assert.match(await menu.locator('legend').nth(i).innerText(),new RegExp(n+' 孔'));
  assert.ok(await auras.first().isChecked());
 }
 await menu.getByText('儲存符文與光環').click();
 await menu.getByText('已儲存符文與光環').waitFor();
 assert.ok(await auras.first().isChecked());
 assert.ok(await page.evaluate(()=>{const d=document.querySelector('dialog');return d.scrollWidth<=d.clientWidth}));
 const wallet=await page.evaluate(()=>qaWallet());
 assert.equal(wallet.customRunes.c.one.pair,'咒');
 assert.equal(wallet.raidMaterials[980203],4);
 assert.equal(await menu.locator('fieldset > button:disabled').count(),0);
 assert.equal(await page.locator('.gm-medals > button').isDisabled(),true);
 const auto=menu.locator('.rune-auto');
 assert.equal(await auto.count(),4);
 await auto.last().locator('select').selectOption('5');
 assert.ok(await auto.last().locator('button').isDisabled());
 await auto.last().locator('select').selectOption('6');
 const writes=await page.evaluate(()=>window.writes);
 await auto.last().locator('button').evaluate(b=>{b.click();b.click()});
 await menu.getByText(/已達標 · 5 孔 → 6 孔 · 消耗 2 顆 · 剩 2 顆/).waitFor();
 assert.equal(await page.evaluate(()=>window.writes),writes+1);
 assert.ok(await auto.last().locator('button').isDisabled());
 assert.ok(await auras.first().isChecked());
 await tabView('skills');
 await auto.first().locator('select').selectOption('6');
 await auto.first().locator('button').click();
 await menu.getByText(/工匠石已用完 · 1 孔 → 1 孔 · 消耗 2 顆 · 剩 0 顆/).waitFor();
 assert.equal(await page.evaluate(()=>qaWallet().raidMaterials[980203]),0);
 assert.equal(await menu.locator('.rune-auto button:disabled').count(),4);
 assert.equal(await menu.locator('fieldset > button:disabled').count(),4);
 assert.equal(await auto.first().locator('select').inputValue(),'6');
 assert.equal(await page.evaluate(()=>qaWallet().customRunes.c.holes.aura),6);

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
 const cards=page.locator('.r-grid a');
 const tab=name=>page.locator('.r-tabs').getByText(name,{exact:true}).click();
 const checkWidth=async()=>assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
 assert.ok(await page.locator('aside').isHidden());
 assert.equal(await cards.count(),382);
 await checkWidth();
 if(width<=600)await page.selectOption('.r-job-select','風鷹狩獵者');
 else await page.locator('.r-jobs').getByText('風鷹狩獵者').click();
 await page.locator('.r-jobs [aria-current]').filter({hasText:'風鷹狩獵者'}).waitFor({state:'attached'});
 assert.equal(await cards.count(),24);
 assert.deepEqual(await cards.first().locator('.r-skill').allTextContents(),['主技能漸進狙擊','核心符文機關弩']);
 await page.fill('.r-search input','微風恐懼');
 assert.equal(await cards.count(),1);
 await cards.first().click();
 await page.locator('article h3').filter({hasText:'可搭配的輔助'}).waitFor();
 await checkWidth();
 await page.locator('article').getByText('擴散',{exact:true}).click();
 await page.locator('article h3').filter({hasText:'可搭配的核心'}).waitFor();
 for(const [name,n] of [['攻擊輔助',109],['防禦核心',4],['光環',24],['光環輔助',6],['玩法與洗孔',4]]){
  await tab(name);
  await page.locator('.r-tabs [aria-current]').filter({hasText:new RegExp('^'+name+'$')}).waitFor();
  await page.waitForFunction(n=>document.querySelectorAll('.r-grid a').length===n,n);
  await checkWidth();
  if(name==='防禦核心'){
   await cards.first().click();
   await page.getByText('可搭配的防禦輔助').waitFor();
  }
 }
 await cards.first().click();
 await page.locator('.rune-odds').waitFor();
 assert.equal(await page.locator('.rune-odds b').count(),6);
 await tab('玩法與洗孔');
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
