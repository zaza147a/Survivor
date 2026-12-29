import {createRequire} from 'node:module';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import assert from 'node:assert/strict';
const {chromium}=createRequire(import.meta.url)('playwright');
const url=pathToFileURL(resolve(process.argv[2],'wiki.html')).href;
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH});
try{
 for(const width of [1280,390]){
  const p=await browser.newPage({viewport:{width,height:820}});
  p.setDefaultTimeout(5000);
  const errors=[];
  p.on('pageerror',e=>{errors.push(e.message);console.log(e.message)});
  for(const [key,date,section] of [["druid-jobs","2026-12-27","職業與型態"],["performers-and-jobs","2026-12-26","箭矢屬性"],["gear-skins-cards","2026-12-25","黑硝煙披風"]]){
    await p.goto(url+'#updates/'+key);
    await p.locator('.release-meta').filter({hasText:date}).waitFor();
    assert.ok((await p.locator('article h3').allTextContents()).includes(section));
  }
  for(const [key,small,large]of [["raptorial",5,10],["wolf",10,5]]){
    await p.goto(url+'#skills/ro_kr_'+key+'_instinct');
    const level=p.locator('#skillLv'),effect=p.locator('#effect');
    await level.selectOption("10");
    assert.ok((await effect.innerText()).includes("小型敵人的物理傷害 +"+small+"%，中型 +8%，大型 +"+large+"%"));
    await level.selectOption("1");
    assert.ok((await effect.innerText()).includes("小型敵人的物理傷害 +1%，中型 +1%，大型 +1%"));
    assert.ok(await effect.evaluate(node=>node.scrollWidth<=node.clientWidth+2));
  }
  {
   const openSkill=async(term,key)=>{
    await p.locator('#query').fill(term);
    const link='#results a[href="#skills/'+key+'"]';
    await p.locator(link).click();
    await p.locator(link+'.active').waitFor();
    await p.locator('#skillTiming').waitFor();
    assert.deepEqual(await p.evaluate(()=>[document.documentElement,...document.querySelectorAll('article,#skillTiming,#skillTiming [data-time]')]
      .filter(n=>n.scrollWidth>n.clientWidth+2).map(n=>n.dataset.time||n.id||n.tagName)),[],term+' '+width);
   };
   const checkTime=async(field,expected)=>{
    const cell=p.locator('#skillTiming [data-time="'+field+'"]');
    await cell.waitFor();
    assert.equal((await cell.textContent()).replace(/\s/g,''),expected);
   };
   await openSkill('碎片之箭','ro_wh_fragment_bolt');
   await checkTime('delay','共通延遲0.5秒');
   await checkTime('cd','獨立延遲0.7秒');
   await checkTime('cast','變動詠唱1秒');
   await checkTime('fixed','固定詠唱1秒');
   await p.locator('#skillLv').selectOption('5');
   assert.match(await p.locator('#effect').innerText(),/7000%/);
   await checkTime('delay','共通延遲0.5秒');
   await openSkill('十字斬','ro_gc_crossimpact');
   for(const [rank,delay] of [[1,2.5],[3,1.5],[5,0.5],[1,2.5]]){
    await p.locator('#skillLv').selectOption(String(rank));
    await checkTime('delay','共通延遲'+delay+'秒');
    await checkTime('cd','獨立延遲0.35秒');
   }
   await openSkill('獵鷹奇襲','ro_wh_hawkrush');
   await checkTime('delay','共通延遲無');
   await checkTime('cd','獨立延遲0.15秒');
  }
  await p.goto(url+'#cards');
  const rows=p.locator('#results a');
  const facet=name=>p.locator('#facets').getByRole('button',{name,exact:true}).click();
  const check=async()=>{
   assert.deepEqual(await p.evaluate(()=>[document.documentElement,...document.querySelectorAll('article,aside,.recipe, #results')].filter(n=>n.scrollWidth>n.clientWidth+2).map(n=>n.tagName+n.className)),[]);
  };
  for(const [rank,n] of [['MVP',177],['BOSS',28],['封印王卡',57],['一般',596]]){
   await facet(rank);assert.equal(await rows.count(),n);
   assert.equal(await rows.locator('i[data-rank="'+rank+'"]').count(),n);
   assert.match(await p.locator('.hero .tag').innerText(),new RegExp(rank));await check();
  }
  await facet("一般");
  await rows.filter({hasText:"肉粽角卡片"}).click();
  await p.getByText(/天津卡片回收員.*200,000,000 Zeny/).waitFor();
  assert.match(await p.locator("article").innerText(),/鞋子.*全屬性.*14%/s);
  const vt=rows.filter({hasText:"VT朝聖祭"});
  assert.equal(await vt.count(),5);
  await vt.first().click();
  await p.locator("article").getByText(/VT朝聖祭/).first().waitFor();
  await p.getByText(/天津卡片回收員.*200,000,000 Zeny/).waitFor();
  assert.match(await p.locator("article").innerText(),/≥ 99.*≥ \+12/s);
  await check();
  await facet('BOSS');
  assert.equal(await rows.filter({hasText:'狄瓦伊'}).count(),1);
  await facet('MVP');
  const name=await rows.first().locator('b').innerText();
  await p.locator('#filter').selectOption(await p.evaluate(()=>db.cards[id].slot));
  await p.locator('#query').fill(name);
  assert.ok((await rows.locator("b").allTextContents()).includes(name));
  assert.equal(await rows.locator('i[data-rank="MVP"]').count(),await rows.count());
  for(const tab of ['classes','skills']){
   await p.locator('nav a[href="#'+tab+'"]').click();
   for(const [stage,n] of [['一轉',12],['二轉',20],['進階二轉',13],['三轉',15],['四轉',21]]){
    await facet(stage);
    if(tab==='classes'){
      assert.equal(await rows.count(),n);
      for(const job of ['shiranui','shinkiro','hyper_novice','troubadour','meister','elemental_master','night_watch','soul_ascetic','spirit_handler','alitea']){
       assert.equal(await p.locator('#results a[href="#classes/'+job+'"]').count(),Number(stage==='四轉'));
      }
      assert.deepEqual(await p.locator('#curve option').allTextContents(),['本職','進階一轉','進階二轉','三轉','四轉']);
    }
    else{
     const count=await p.evaluate(stage=>Object.values(db.skills).filter(r=>r.jobs.some(j=>db.classes[j].stage===stage)).length,stage);
     assert.equal(await rows.count(),count);
    }
    await check();
   }
   if(tab==='classes'){
    for(const job of ['shiranui','shinkiro','hyper_novice','troubadour','meister','elemental_master','night_watch']){
     await p.locator('#results a[href="#classes/'+job+'"]').click();
     await p.waitForSelector('.path a.active[href="#classes/'+job+'"]');
     assert.equal(await p.locator('#curve').inputValue(),'sky_emperor');
     assert.equal(await p.locator('#baseLv').inputValue(),'200');
     assert.equal(await p.locator('#baseLv option').last().getAttribute('value'),'284');
     const cost=await p.locator('#cost').innerText();
     await p.locator('#curve').selectOption('star_emperor');
     assert.equal(await p.locator('#baseLv').inputValue(),'99');
     await p.locator('#curve').selectOption('');
     assert.equal(await p.locator('#cost').innerText(),cost);
    }
   }
   if(tab==='skills'){
    await p.locator('#filter').selectOption({label:'天帝'});
    assert.equal(await rows.count(),await p.evaluate(()=>db.classes.sky_emperor.skills.length));
    await rows.last().click();
    await p.waitForSelector('#effect');
   }
  }
  await p.goto(url+'#gear/980100');
  await p.waitForSelector('.slot-summary');
  assert.deepEqual(await p.locator('.slot-summary section').evaluateAll(nodes=>nodes.map(n=>n.querySelectorAll('li').length)),[12,6,5]);
  assert.equal(await p.locator('.drop-list .tile').count(),7);
  assert.match(await p.locator('.drop-meta').innerText(),/每隻掉率 1%/);
  assert.equal(await p.locator('.drop-list svg.thumb > svg[overflow="hidden"]').count(),7);
  assert.doesNotMatch(await p.locator('article').innerText(),/0\.08333333|STR\+1。/);
  await check();
  await p.goto(url+'#gear/400529');
  await p.locator('a[href="#enchants/400529"]').first().click();
  await p.waitForSelector('#stone-search');
  assert.equal(await rows.count(),352);
  for(const id of [28789,400541,400545,400987,400991,500055,500094,510076,550133,550152,550177,580033,580075,650028,650046,650047,650058,
    400537,400983,540081,550130,550156,550176,401060,401220,401447,401554,510189,510191,620057,400999,510193,620059,401175,401340,401195,520055,520072,510205])
   assert.equal(await p.locator('#results a[href="#enchants/'+id+'"]').count(),1);
  await p.locator('[data-slot="2"]').click();
  assert.equal(await p.locator('.recipe').count(),10);
  assert.equal(await p.locator('.recipe[open] section').count(),10);
  assert.match(await p.locator('.recipe[open]').innerText(),/20% · 第 5 次必成/);
  await check();
  await p.locator('#query').fill('紅焰爆炸');
  assert.equal(await rows.count(),28);
  await rows.first().click();
  await p.waitForSelector('.recipe');
  assert.match(await p.locator('.recipe').first().innerText(),/紅焰爆炸/);
  await p.locator('#stone-search').fill('');
  assert.equal(await p.locator('.recipe').count(),198);
  for(const skill of ['貓薄荷隕石','艾斯核','青龍符','玄鹿葉風','羽翎長矛','冰河新星']){
   await p.locator('#stone-search').fill(skill);
   assert.equal(await p.locator('.recipe').count(),1);
   assert.ok((await p.locator('.recipe').innerText()).includes(skill));
  }
  await p.locator('#stone-search').fill('');
  await check();
  assert.deepEqual(await p.evaluate(()=>Object.entries(db.enchants).filter(([key,item])=>!db.gear[key]||db.recipes[item.recipe].some(s=>s.some(([m,...levels])=>!db.materials[m]||levels.some(([k,c,n])=>!db.stones[k]?.text||n!==Math.ceil(100/c)))))),[]);
  for(const id of [570087,580087,570090,580090]){
    await p.goto(url+'#enchants/'+id);
    await p.getByText(/三槽須同系/).first().waitFor();
    for(let i=0;i<3;i++){
      await p.locator('[data-slot="'+i+'"]').click();
      const text=await p.locator('#paths').innerText();
      assert.match(text,/遠距離物理傷害/);
      assert.match(text,/無屬性魔法傷害/);
    }
    await check();
  }
  await p.goto(url+'#enchants/400723');
  await p.waitForSelector('#stone-search');
  await p.locator('#stone-search').fill('聰慧');
  assert.equal(await p.locator('.recipe[open] section').count(),4);
  await check();
  await p.locator('#query').fill('耶');
  await p.locator('a[href="#enchants/400724"]').first().click();
  await p.waitForSelector('#stone-search');
  assert.equal(await p.locator('#stone-search').inputValue(),'');
  assert.deepEqual(await p.locator('[data-slot]').allTextContents(),['第 1 槽 · 4','第 2 槽 · 5','第 3 槽 · 2']);
  await p.locator('[data-slot="2"]').click();
  assert.match(await p.locator('#paths').innerText(),/執行官的權能/);
  await p.locator('#query').fill('');
  const cluster=await p.evaluate(()=>Object.keys(db.enchants).find(id=>db.recipes[db.enchants[id].recipe].some(paths=>paths.some(path=>path[1][0]===310674))));
  await p.goto(url+'#enchants/'+cluster);
  await p.locator('#stone-search').fill('威力星團');
  await p.waitForSelector('.recipe[open] .effect-list');
  const level=p.locator('.recipe[open] section').first();
  assert.equal(await level.locator('dt').count(),5);
  assert.equal((await level.innerText()).match(/POW 每 15/g)?.length,1);
  await check();
  await p.locator('nav a[href="#pets"]').click();
  await p.locator('article .pet-tiers').waitFor();
  assert.equal(await rows.count(),134);
  assert.equal(await rows.locator("svg.thumb").count(),134);
  for(const [label,n] of [['一階蛋',82],['進化型',41],['MVP',11],['暫時絕版',12],['無額外能力',15],['全部',134]]){
   await facet(label);
   assert.equal(await rows.count(),n);
   await check();
  }
  await p.locator('#query').fill('霸邪之陣');
  assert.equal(await rows.locator('b').getByText('藍月魔女').count(),1);
  await p.locator('#query').fill('土波利');
  await p.locator('#results a[href="#pets/drops"]').click();
  await p.locator('article a[href="#pets/tw_pet_107"]').waitFor();
  assert.equal(await p.locator('article .tile').count(),2);
  assert.match(await p.locator('article').innerText(),/第 100 抽/);
  await check();
  if(process.env.WIKI_PROOF){
   await p.evaluate(()=>window.scrollTo(0,0));
   await p.screenshot({path:process.env.WIKI_PROOF+width+'.png',fullPage:true});
  }
  await p.locator('article a[href="#pets/tw_pet_107"]').click();
  await p.locator('article .path a[href="#pets/drops"]').waitFor();
  assert.equal(await p.locator('.pet-tiers .rule').count(),4);
  assert.match(await p.locator("article").innerText(),/強烈靈魂精髓 5 個/);
  await p.goto(url+'#pets/moonlight');
  await p.locator('article .path a[href="#pets/cat_o_nine_tail"]').waitFor();
  assert.match(await p.locator("article").innerText(),/本次消耗強烈靈魂精髓 20 個.*共需 25 個/);
  await p.goto(url+'#pets/phreeoni');
  await p.getByRole('heading',{name:'皮里恩',exact:true}).waitFor();
  assert.match(await p.locator("article").innerText(),/直接兌換/);
  assert.match(await p.locator("article").innerText(),/HIT\+18(?!%)/);
  await check();
  for(const [tab,total] of [['tablets',20],['runItems',53]]){
   await p.locator('nav a[href="#'+tab+'"]').click();
   await p.waitForFunction(tab=>document.querySelector('#results a')?.getAttribute('href')?.startsWith('#'+tab+'/'),tab);
   assert.equal(await rows.count(),total);await check();
   await p.locator('#query').fill(tab==='tablets'?'侵蝕':'攻擊');
   assert.ok(await rows.count()>0&&await rows.count()<total);
   await rows.first().click();await check();
  }
  await p.goto(url+'#maps');
  await p.waitForSelector('a[href^="#maps/"]');
  for(const [band,n] of [[90,4],[99,21],[99.99,10]]){
   await p.locator('#filter').selectOption({label:'高難地圖 · '+band+'% 減傷'});
   await p.waitForFunction(n=>document.querySelectorAll("#results a").length===n,n);
   assert.equal(await rows.count(),n);
   const mapKey=(await rows.first().getAttribute("href")).split("/")[1];
   await rows.first().click();
   await p.waitForFunction(k=>location.hash==="#maps/"+k&&document.title===db.maps[k].name+" · Survivor Wiki",mapKey);
   await check();
  }
  await p.goto(url+'#guide');
  assert.equal(await rows.filter({hasText:'初學者時裝附魔'}).count(),0);
  assert.deepEqual(errors,[]);
  console.log('WIKI_OK',width);await p.close();
 }
}finally{await browser.close()}
