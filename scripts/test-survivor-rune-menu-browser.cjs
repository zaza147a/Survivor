// node scripts/test-survivor-rune-menu-browser.cjs dist
const {chromium}=require('playwright'),assert=require('node:assert/strict');
const {readFileSync}=require('node:fs'),{resolve}=require('node:path');
const read=file=>readFileSync(resolve(__dirname,'survivor-'+file),'utf8');
async function check(browser,width,loadoutOnly=false){
 const page=await browser.newPage({hasTouch:width<600,viewport:{width,height:760}});
 page.setDefaultTimeout(5000);
 const errors=[];
 page.on('pageerror',err=>errors.push(err.message));
 page.on('dialog',d=>d.accept());
 await page.addStyleTag({content:read('custom-gauntlet.css')});
 await page.addScriptTag({content:['custom-gauntlet','rune-data','rune-defense','rune-auras','runes','rune-zones','training','gear-export','vault'].map(n=>read(n+'.js')).join('\n')+`
 const coffeeButton=()=>document.createElement("button");
 const hero={id:"c",job:"wizard",level:285,newPayonEnabled:true,upperJob:"mage",name:"QA",equipped:{}};
 const shadowGear=()=>({}),costumeState=()=>({stones:{}}),costumeSlots={top:"頭上"},progressionJob=c=>c.job;
 let wallet={raidMaterials:{980203:4,980201:57,980202:1},customRunes:{c:{holes:{one:2,aura:2}}}};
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
 // An initially empty slot must accept supports immediately, including after unequipping.
 for(const [i,core,pair] of [[0,'15','咒暴'],[1,'16','聚'],[2,'盾','守']]){
  const slot=menu.locator('.rune-skills fieldset').nth(i);
  const select=slot.locator(':scope > select'),support=slot.getByLabel('輔助 1');
  assert.equal(await select.inputValue(),'');
  assert.ok(await support.isHidden());
  await select.selectOption(core);
  assert.ok(await support.isVisible(),core);
  await select.selectOption('');
  assert.ok(await support.isHidden());
  assert.ok(await slot.locator('.rune-auto').isVisible());
  await select.selectOption(core);
  for(const [n,key] of [...pair].entries())await slot.getByLabel('輔助 '+(n+1)).selectOption(key);
  assert.equal(await support.inputValue(),pair[0]);
 }
 assert.equal(await page.evaluate(()=>window.writes),0);
 await menu.locator('[aria-label="打王切換門檻"]').fill('8');
 await tabView('aura');
 const auras=menu.locator('.aura-list').first().locator('input');
 assert.equal(await auras.count(),24);
 if(width<600&&!loadoutOnly){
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
 const enlighten=menu.locator('.rune-aura input[value="啟"]');
 await enlighten.check();
 assert.match(await menu.locator('.rune-aura [role="status"]').innerText(),/容量 40\/100/);
 assert.equal(await page.evaluate(()=>window.writes),0);
 await tabView('skills');
 assert.equal(await menu.locator('[aria-label="打王切換門檻"]').inputValue(),'8');
 if(loadoutOnly){
  await menu.locator('.rune-actions button').click();
  await menu.getByText('已儲存符文與光環').waitFor();
  assert.equal(await page.evaluate(()=>window.writes),1);
  await page.evaluate(()=>{
   document.querySelector('dialog').close();
   svSaveSet(wallet,hero,'測試',0);
   svPreviewSet(wallet.capsuleState.gearSets.c[0]);
  });
  const preview=await page.locator('.sv-preview.runes').innerText();
  for(const text of ['豔紅魔矢','水晶波爆','AA 盾','憤怒','啟蒙','8 隻'])assert.ok(preview.includes(text),text);
  await page.locator('.sv-vault header button').click();
  const heights=[];
  for(const custom of [false,true]){
   const [download]=await Promise.all([
    page.waitForEvent('download'),
    page.evaluate(flag=>survivorExportEquipment({...hero,newPayonEnabled:flag},()=>null,document.createElement('button')),custom)
   ]);
   assert.equal(download.suggestedFilename(),'Survivor-裝備一覽.png');
   const png=readFileSync(await download.path());
   assert.equal(png.readUInt32BE(16),1480);
   heights.push(png.readUInt32BE(20));
  }
  assert.ok(heights[1]>heights[0]);
  assert.deepEqual(errors,[]);
  await page.close();
  console.log('RUNE_LOADOUT_PNG_OK',width,heights);
  return;
 }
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
 assert.deepEqual(wallet.customRunes.c.two,{core:16,pair:'聚'});
 assert.deepEqual(wallet.customRunes.c.defense,{core:'盾',pair:'守'});
 assert.deepEqual(wallet.customRunes.c.aura,{core:'怒',pair:'啟',sand:false});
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
module.exports=check;
if(require.main===module)(async()=>{
 const browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM});
 try{for(const width of [390,1280])await check(browser,width)}finally{await browser.close()}
})();
