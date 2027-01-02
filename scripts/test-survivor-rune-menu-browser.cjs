// node scripts/test-survivor-rune-menu-browser.cjs dist
const {chromium}=require('playwright'),assert=require('node:assert/strict');
const {readFileSync}=require('node:fs'),{resolve}=require('node:path');
const read=file=>readFileSync(resolve(__dirname,'survivor-'+file),'utf8');
async function checkWeeklyTraining(page){
 // Use the live training button and world setup panel. Replace the network and
 // the renderer here. test-survivor-weekly-training.mjs exercises the arena.
 const bind=read('solo-runtime.js').match(/function survivorBindAttackElementSelectors\([\s\S]*?\n}/)[0];
 await page.addScriptTag({content:`(()=>{
  const survivorSkillCatalog={renewal:{}},survivorBossSizes={Large:'大型'};
  ${['skill-hp','renewal-skills','infinite-tower','consumables'].map(n=>read(n+'.js')).join('\n')}
  ${bind}
  const qa=window.qaWeekly={calls:[],starts:[],reply:'ok'};
  window.towerClient=()=>({async towerBoard(mode){
   qa.calls.push(mode);
   if(qa.reply==='fail')throw Error('offline');
   if(qa.reply==='pending')await new Promise(done=>qa.finish=done);
   return {boss:'kades'};
  }});
  window.towerPool=()=>['kades'];
  window.survivorMonsterMapping={kades:2255};
  window.survivorMonsterCatalog={2255:{Id:2255,Name:"Dark Guardian Kades",Level:143,Element:'Dark',ElementLevel:3,Size:'Large',Race:'Formless',Class:'Boss',Defense:479,MagicDefense:262}};
  window.d=String;window.survivorPracticeSupplies=survivorPracticeSupplies;
  window.Xe={kades:{name:'Kades'}};
  window.ve=()=>{};
  const coffeeElement=(tag,text)=>Object.assign(document.createElement(tag),{textContent:text??''});
  const coffeeButton=(text,onclick)=>Object.assign(coffeeElement('button',text),{onclick});
  const va=id=>{
   const el=document.createElement('select');
   for(const value of id==='solo-speed'?['1','2']:['smart','hunt'])el.add(new Option(value,value));
   return el;
  };
  const saved={worldMode:'smart',worldSpeed:2,converter:'holy',meal:10,worldCrow:{GC_DARKCROW:true},potions:{wizard:645,knight:657}};
  const survivorExpeditionSettings=()=>saved;
  const survivorRememberExpedition=(id,patch)=>{
   if(!qa.ranked||id!==hero.id)throw Error('unexpected change to expedition settings');
   Object.assign(saved,patch);
  };
  qa.openBoss=(worldB,job='wizard',level=285)=>{
   qa.ranked=true;
   const game={towerRun:{world:true,worldB,pool:['kades']},stats:{ext:{}},loadout:{weapon:{}}};
   worldSetup(game,{...hero,job,level},()=>{},()=>{},{speed:1});
  };
  qa.normalPotion=()=>survivorPotionSelector(hero).value;
  const survivorUpperData={GC_DARKCROW:{name:'致命爪痕'}},survivorCrowKeys=()=>['GC_DARKCROW'];
  const survivorMapFace=()=>'',d=String,zenyAvailable=()=>0;
  const Pt=()=>({capsuleState:{bag:{}}});
  window.coffeeEnterTraining=(c,target)=>{
   qa.starts.push(target);
   if(!target.worldBoss)return;
   const game={trainingDamage:target,towerRun:{world:true,worldB:!!target.customDummy,pool:[target.worldBoss]},
    stats:{ext:{}},loadout:{weapon:{}}};
   if(target.customDummy)game.survivorCustomPerks={autoElement:true,level:95};
   worldSetup(game,c,(_items,_power,_auto,_life,entry)=>qa.entry=entry,()=>qa.cancelled=true,{speed:1,target});
  };
 })()`});
 await page.evaluate(()=>{document.querySelector('dialog[open]')?.close();survivorDummyDialog(hero,null,true)});
 const settings=page.locator('#dummy-settings'),button=settings.locator('#dummy-weekly');
 const reduction=settings.locator('[name=dummyReduction]'),toggle=settings.locator('[name=customDummy]');
 assert.ok(await toggle.isChecked());
 assert.equal(await reduction.inputValue(),'99.995');
 for(const value of ['-1','100.1','99.9999999','','0','62.5','99.999999','100']){
  await reduction.fill(value);
  assert.equal(await reduction.evaluate(input=>input.checkValidity()),['0','62.5','99.999999','100'].includes(value));
 }
 await toggle.uncheck();
 assert.ok(await reduction.isDisabled());
 await toggle.check();
 await reduction.fill('62.5');
 assert.equal(await settings.locator('#dummy-meal').inputValue(),'10');
 await settings.locator('#dummy-meal').selectOption('30');
 await settings.locator('#dummy-power').check();
 await settings.locator('#dummy-life').check();
 await page.evaluate(()=>qaWeekly.reply='fail');
 await button.click();
 await settings.getByText(/無法載入本週首領/).waitFor();
 assert.equal(await reduction.inputValue(),'62.5');
 await settings.getByText('開始測試',{exact:true}).click();
 assert.deepEqual(await page.evaluate(()=>{
   const {dummyReduction,meal,power,life}=qaWeekly.starts[0];
   return [dummyReduction,meal,power,life];
 }),[62.5,30,true,true]);
 await page.evaluate(()=>{qaWeekly.reply='pending';survivorDummyDialog(hero,null,true)});
 await button.click();
 await page.waitForFunction(()=>!!qaWeekly.finish);
 assert.ok(await button.isDisabled());
 await settings.getByText('取消',{exact:true}).click();
 await page.evaluate(()=>qaWeekly.finish());
 assert.equal(await page.evaluate(()=>qaWeekly.starts.length),1);

 const setup=page.locator('dialog.infinite-tower[open]');
 await page.evaluate(()=>{qaWeekly.reply='ok';survivorDummyDialog(hero,null,true)});
 await button.click();
 await setup.getByText(/木樁練習.*世界首領 B/).waitFor();
 await setup.getByText(/自動轉屬開啟.*95%/).waitFor();
 await setup.getByText(/Kades.*143/).waitFor();
 assert.equal(await setup.getByLabel('倍速').inputValue(),'2');
 assert.equal(await setup.getByLabel('掛機').inputValue(),'smart');
 assert.equal(await setup.getByLabel('致命爪痕施放方式').inputValue(),'manual');
 assert.equal(await setup.locator('#world-attack-converter').inputValue(),'holy');
 assert.equal(await setup.locator('#solo-meal').inputValue(),'10');
 await setup.locator('#solo-meal').selectOption('35');
 await setup.locator('#world-attack-converter').selectOption('fire');
 await setup.getByLabel(/戰鬥藥/).check();
 await setup.locator('#world-life').check();
 await setup.getByText('開始木樁測試',{exact:true}).click();
 assert.deepEqual(await page.evaluate(()=>qaWeekly.entry),{worldMode:'smart',worldSpeed:2,worldCrow:{GC_DARKCROW:true},
  meal:35,power:true,life:true,converter:'fire'});
 await page.evaluate(()=>survivorDummyDialog({...hero,level:284}));
 assert.equal(await toggle.count(),0);
 await button.click();
 await setup.getByText(/木樁練習.*世界首領 · 入場設定/).waitFor();
 assert.equal(await setup.getByText(/自動轉屬開啟/).count(),0);
 assert.deepEqual(await page.evaluate(()=>qaWeekly.calls),['worldB','worldB','worldB','world']);
 assert.deepEqual(await page.evaluate(()=>qaWeekly.starts.slice(1).map(t=>[t.worldBoss,t.customDummy])),[['kades',1],['kades',0]]);
 await setup.getByText('返回主城').click();
 await page.waitForFunction(()=>qaWeekly.cancelled);
 // Only the ID comes from the picker. The rest is the weekly practice setup.
 await page.evaluate(()=>survivorDummyDialog(hero,null,true));
 const query=settings.locator('#dummy-mvp-search');
 await query.fill('查無此首領');
 await query.press('Enter');
 assert.equal(await settings.locator('[role=option]').count(),0);
 await query.fill('dark guardian');
 await settings.locator('[data-id="kades"]').click();
 await settings.locator('.dummy-preview').getByText(/DEF 479.*MDEF 262/).waitFor();
 assert.ok(await settings.locator('.dummy-grid').isHidden());
 await settings.locator('#dummy-mvp-clear').click();
 assert.equal(await settings.locator('[name=Defense]').inputValue(),'479');
 await reduction.fill('62.5');
 await query.fill('＃２２５５');
 await query.press('Enter');
 assert.ok(await reduction.isDisabled()&&await reduction.isHidden());
 await settings.locator('#dummy-meal').selectOption('35');
 await settings.locator('#dummy-power').check();
 await settings.locator('#dummy-life').check();
 await settings.getByText('入場設定',{exact:true}).click();
 await setup.getByText(/木樁練習.*世界首領 B/).waitFor();
 assert.deepEqual(await page.evaluate(()=>qaWeekly.starts.at(-1)),{worldBoss:"kades",customDummy:1,dummyReduction:99.99,meal:35,power:true,life:true});
 assert.equal(await setup.locator('#solo-meal').inputValue(),'35');
 assert.ok(await setup.locator('#world-power').isChecked()&&await setup.locator('#world-life').isChecked());
 await setup.locator('#solo-meal').selectOption('0');
 await setup.locator('#world-life').uncheck();
 await setup.getByText('開始木樁測試',{exact:true}).click();
 assert.deepEqual(await page.evaluate(()=>[qaWeekly.entry.meal,qaWeekly.entry.power,qaWeekly.entry.life]),[0,true,false]);
 await page.evaluate(()=>survivorDummyDialog({...hero,level:284}));
 await query.fill('2255');
 await settings.locator('[type=submit]').click();
 await setup.getByText(/木樁練習.*世界首領 · 入場設定/).waitFor();
 assert.deepEqual(await page.evaluate(()=>qaWeekly.starts.at(-1)),{worldBoss:"kades",customDummy:0,dummyReduction:99.99,meal:10,power:false,life:false});
 assert.equal(await page.evaluate(()=>qaWeekly.calls.length),4);
 assert.equal(await setup.locator('#world-aspd-potion').count(),0);
 await setup.getByText('返回主城').click();

 const potion=setup.getByLabel('攻速藥水 · 整場生效');
 for(const [worldB,initial,next] of [[false,'645','657'],[true,'657','0']]){
  await page.evaluate(b=>qaWeekly.openBoss(b),worldB);
  assert.equal(await potion.inputValue(),initial);
  assert.equal(await potion.evaluate(p=>p.parentElement.nextElementSibling.textContent),'料理');
  assert.equal(await setup.locator('#solo-meal').inputValue(),'10');
  await potion.selectOption(next);
  await setup.getByText('開始挑戰 · 01:00',{exact:true}).click();
  assert.equal(await page.evaluate(()=>qaWeekly.normalPotion()),next);
 }
 await page.evaluate(()=>qaWeekly.openBoss(true,'knight',84));
 assert.equal(await potion.inputValue(),'0');
 assert.ok(await potion.locator('[value="657"]').evaluate(option=>option.disabled));
 await setup.getByText('返回主城').click();
 await page.evaluate(()=>qaWeekly.openBoss(false,'priest'));
 assert.ok(await potion.locator('[value="656"]').evaluate(option=>option.disabled));
 assert.ok(await potion.locator('[value="657"]').evaluate(option=>option.disabled));
 await setup.getByText('返回主城').click();
 await page.evaluate(()=>qaWeekly.openBoss(false,'knight'));
 assert.equal(await potion.inputValue(),'657');
 await setup.getByText('返回主城').click();
}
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
 const resonance=menu.getByRole("checkbox",{name:/^啟用核心共鳴/}),combo=menu.getByRole("checkbox",{name:/^職業連段/});
 assert.ok(await resonance.isChecked());
 assert.ok(await combo.isChecked());
 await combo.uncheck();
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
  await checkWeeklyTraining(page);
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
 assert.equal(wallet.customRunes.c.resonance,true);
 assert.equal(wallet.customRunes.c.style,false);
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

 await checkWeeklyTraining(page);
 assert.deepEqual(errors,[]);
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
 for(const [name,n] of [['攻擊輔助',112],['防禦核心',4],['光環',24],['光環輔助',6],['玩法與洗孔',4]]){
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
