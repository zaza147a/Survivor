const fs=require('node:fs'),path=require('node:path'),http=require('node:http'),{chromium}=require('playwright'),assert=require('node:assert/strict');
const root=path.resolve(process.argv[2]??'dist');
const types={'.js':'text/javascript','.mjs':'text/javascript','.css':'text/css','.html':'text/html','.svg':'image/svg+xml','.png':'image/png','.webp':'image/webp','.json':'application/json','.woff2':'font/woff2','.ogg':'audio/ogg'};
const server=http.createServer((req,res)=>{
 let url=decodeURIComponent(new URL(req.url,'http://localhost').pathname);
 if(url==='/gate/status'){res.setHeader('Content-Type','application/json');return res.end('{"ok":true}')}
 const r=root;
 let file=path.resolve(r,'.'+(url==='/'?'/index.html':url));
 if(!file.startsWith(r+path.sep)||!fs.statSync(file,{throwIfNoEntry:false})?.isFile())return res.writeHead(404).end();
 res.setHeader('Content-Type',types[path.extname(file)]||'application/octet-stream');

 if(file.endsWith('soul_linker-JI7_ZzFw.js'))return res.end(fs.readFileSync(file,'utf8')+'\nwindow.drPd=Pd;');
 if(file.endsWith('main-B5fPZH1M.js'))return res.end(fs.readFileSync(file,'utf8')+'\n'+fs.readFileSync(path.join(__dirname,'test-fixtures/actors.js'),'utf8')+'\n;window.qa={ig,gauntletCooldownPreview,upperProfile,survivorUsesSupportChannel,survivorIndependentCooldown,survivorUpperCast,survivorRenewal,xt,drEffect,drProfile,capsulePierce,drIceSkillBonus,drStacks,observeMagic:fn=>{const orig=survivorTaiwanMagicDamage;survivorTaiwanMagicDamage=(g,e,hit,rate)=>{fn(hit,rate);return orig(g,e,hit,rate)};return ()=>{survivorTaiwanMagicDamage=orig}},survivorPreloadCombatEffects,survivorRenderSkillTree,Ao,Pd:window.drPd,drPanel,survivorWeaponRecords,re,Ta,Es:()=>Es,Cn,Oc,Is,yg,drRows,survivorPreviewCharacter,survivorConfiguredAttackRanks,Iw,svCorePlaceTargets,svCoreTrainingId,svCoreTrainingScript,activate:r=>{svCoreTraining=r},eW,Ae,survivorJobCanEquip};');
 fs.createReadStream(file).pipe(res);
});
const start=async()=>{
 await new Promise(r=>server.listen(0,'127.0.0.1',r));
 const url='http://127.0.0.1:'+server.address().port;
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--enable-unsafe-swiftshader','--use-angle=swiftshader','--disable-background-timer-throttling']});
 try{
 const p=await browser.newPage({locale:'zh-TW',viewport:{width:1440,height:900},serviceWorkers:'block',deviceScaleFactor:1});
 const errors=[];
 await p.route(/^https:\/\//,r=>r.abort());
 p.on('pageerror',e=>{errors.push(e.message);console.log('ERR',e.stack.slice(0,750))});
 p.on('console',m=>{if(m.type()==='error')console.log(m.text().slice(0,250))});
 p.on('response',r=>{if(r.status()===404)console.log('missing',r.url().slice(0,125))});
 await p.addInitScript(()=>{const orig=window.fetch;window.fetch=(u,o)=>String(u).includes('.supabase.co/')?Promise.resolve(Response.json([])):orig(u,o);localStorage.setItem('survivor-cloud.session.testproject.supabase.co',JSON.stringify({id:'qa',login:'qa',email:'tester@players.survivor.invalid',access:'qa',refresh:'qa',expires:Date.now()+3600000}));});
 await p.goto(url+'/',{waitUntil:'domcontentloaded'});
 await p.locator('#sp-play.ready').waitFor({timeout:150000});
 console.log('ready');
const timingAudit=JSON.parse(fs.readFileSync(path.join(__dirname,"survivor-druid-audit.json"),"utf8"));
const coverage=await p.evaluate(audit=>{
 const q=window.qa,failures=[];
 let damage=0,seconds=0;
 for(const def of Object.values(q.drRows)){
  const n=def.druid,s=q.survivorRenewal[def.id],record=audit[n];
  if(!def.base&&![6553,6559,6573].includes(n))continue;
  if(!s||s.rank!==def.max||q.survivorUsesSupportChannel(def.id)!==!def.base){
   failures.push([n,"rank or channel",s?.rank,def.max]);continue;
  }
  for(let rank=1;rank<=def.max;rank++){
   const game={time:1,charExp:{level:100},stats:{int:0,ext:{upper:{druid:{}},renewalLoadout:{traitValues:{}}}}};
   const cd=q.survivorIndependentCooldown(game,{id:def.id,survivorCastRank:rank});
   const expected=n===6573?60000:record.kroCd??record.rocalc.cd;
   if(!Number.isFinite(cd)||!Number.isFinite(expected)||Math.abs(cd*1000-expected)>1e-7)failures.push([n,rank,"cooldown",cd,expected]);
   const weapon={id:def.id,survivorCastRank:rank};
   for(const [mode,route] of [
    ['worldB',{towerRun:{world:true,worldB:true}}],
    ['gauntlet',{script:{survivorRaid:{routeId:'gauntlet',custom:true},survivorExpedition:{customRaid:true}}}]
   ]){
    const survivorCustomPerks={mode,level:95};
    const custom=q.survivorIndependentCooldown({...game,...route,survivorCustomPerks},weapon);
    const ordinary=q.survivorIndependentCooldown({...game,survivorCustomPerks},weapon);
    if(Math.abs(custom-cd*.05)>1e-7||!Number.isFinite(custom)||ordinary!==cd)failures.push([n,rank,mode,cd,custom,ordinary]);
   }
   seconds++;
   if(!def.base)continue;
   const profile=q.upperProfile(game,s,rank);
   const rate=record.kro[rank-1][0];
   if(Math.abs(profile.ratio*100-rate)>1e-7||!Number.isFinite(profile.ratio)||profile.hits!==(record.kroHits??record.rocalc.hits))failures.push([n,rank,rate,profile]);
   damage++;
  }
 }
 return {damage,seconds,failures};
},timingAudit);
console.log("Built-client Druid rates, cooldowns and channels",JSON.stringify(coverage));
assert.deepEqual(coverage,{damage:400,seconds:415,failures:[]});
const formPreviews=await p.evaluate(()=>{
 const q=window.qa;
 const checks={wolf:'AT_SAVAGE_LUNGE',raptor:'AT_QUILL_SPEAR',human:'AT_GLACIER_MONOLITH'};
 const preview={...q.survivorPreviewCharacter("druid"),upperJob:"alitea",priorJobLevel:70,level:285,jobLevel:65,
   roSkills:Object.fromEntries(['DR_WEREWOLF','DR_WERERAPTOR',...Object.values(checks)].map(k=>[q.drRows[k].id,q.drRows[k].max]))};
 return Object.entries(checks).map(([druidForm,k])=>{
   const [attacks]=q.gauntletCooldownPreview({...preview,druidForm});
   const selected=attacks.filter(r=>Object.values(checks).some(key=>r.id===q.drRows[key].id));
   if(selected.length!==1||selected[0].id!==q.drRows[k].id||selected[0].rank!==q.drRows[k].max)
    throw Error('medal preview for '+druidForm+' '+JSON.stringify(attacks));
   return [druidForm,selected[0].id];
 });
});
console.log('Druid medal previews',JSON.stringify(formPreviews));


const equippedChecks=await p.evaluate(async()=>{
 const q=window.qa,summary=[];
 for(const [num,item,crown,timer,seconds] of [[6592,590116,401175],[6581,520055,401195,"frontierSet",30],[6581,520072,0,"bio",60],[6590,510205,0,"dimension",30]]){
  const skill=Object.values(q.drRows).find(s=>s.druid===num);
  const ids=[num,num===6592?6595:skill.form==="wolf"?6524:6531];
  const gear=id=>({uid:String(id),itemId:id,cards:Array(q.ig(id,2)).fill(null),refine:12,equipmentGrade:"A",safe:true});
  const c={...q.survivorPreviewCharacter("druid"),upperJob:"alitea",priorJobLevel:70,level:285,jobLevel:65,druidForm:skill.form,
    roSkills:Object.fromEntries(Object.values(q.drRows).filter(s=>ids.includes(s.druid)).map(s=>[s.id,s.max])),
    inventory:[gear(item),...crown?[gear(crown)]:[]],equipped:{weapon:String(item),...crown?{head_top:String(crown)}:{}}};
  const check=(ok,msg)=>{if(!ok)throw Error(item+" "+msg)};
  for(const id of [510189,510191,620057,400999,620059,510193,401195,520055,401175,590116,401340,520060,510205,520072]){
   const def=q.Ae[id];
   check(def&&q.Ao(c,def)&&!q.Ao({...c,upperJob:"karnos"},def)&&!q.Ao({...c,job:"rogue",upperJob:"abyss_chaser"},def),"job "+id);
  }
  const room={speed:1,rewardSettings:{},game:null};q.activate(room);
  const loadout=q.yg(c);
  const [sheets]=await Promise.all([q.Ta(q.Cn(c),c.look,{}),q.re.loadMap('endless'),q.re.loadSheets([...q.eW(q.svCoreTrainingScript('poring')),'fx_angelwing','fx_angelfeather']),q.survivorPreloadCombatEffects(loadout)]);
  const events={onBosses(){},onAnnounce(){},onLoot(){},onDrop(){},onRoulette(){},onLevelUp(){},onGameOver(){}};
  const g=room.game=new q.Is(q.Es(),q.Oc(c),sheets,loadout,events,q.svCoreTrainingId);
  g.look={look:c.look,equip:{}};g.charExp=new q.Iw(c,{count:1});g.god=true;
  g.grantSkills(Object.keys(q.survivorConfiguredAttackRanks(c)));g.recomputeStats();g.hp=g.stats.maxHp;
  const spawn=g.spawnEnemy.bind(g);
  q.svCorePlaceTargets(g,"poring");
  const e=spawn("poring",1,false,{x:g.player.x+64,y:g.player.y});
  e.hp=e.maxHp=1e13;g.rebuildGrid();
  const w=g.weapons.find(w=>w.id===skill.id),hits=new Set(),remove=q.observeMagic(hit=>hits.add(hit.src));
  const ctx=()=>g.stats.ext.renewalLoadout;
  const boost=()=>ctx().skillWeapons?.skills?.[({520055:'AT_ALPHA_CLAW',520072:'AT_FRENZY_FANG',510205:'AT_PINION_SHOT'})[item]]??0;
  const bonuses=()=>[ctx().capsuleCri,ctx().traits.crate,ctx().damageRates.meleeDamage,ctx().damageRates.rangedDamage,ctx().damageRates.criticalDamage,q.capsulePierce(ctx(),false,g.stats.ext),boost()].map(x=>x??0);
  const startStats=bonuses(),before=boost();
  check(w&&q.survivorUpperCast(g,w,q.survivorRenewal[skill.id],{e,kind:"enemy"}),"cast");
  remove();
  if(timer){
   check(g.capsuleUntil?.[timer]===g.time+seconds,"timer "+JSON.stringify(g.capsuleUntil));
   check(boost()===before+(item===520055?15:30),"bonus "+[before,boost()]);
   const expected={520072:[10,7,25,0,30,0,30],510205:[24,5,0,12,0,15,30]}[item];
   if(expected){
    const delta=bonuses().map((x,i)=>x-startStats[i]);
    check(delta.every((x,i)=>x===expected[i]),"active bonuses "+item+" "+delta);
   }
   g.time+=seconds;g.recomputeStats();check(boost()===before,"expiration");
   if(expected)check(bonuses().every((x,i)=>x===startStats[i]),"expired bonuses "+item+" "+bonuses());
  }else{
   check(ctx().skillWeapons.cooldowns.AT_GLACIER_MONOLITH===-1000,"cooldown");
   check(hits.has("ro_at_glacier_stomp")&&hits.has("ro_at_glacier_nova"),"linked hits "+[...hits]);
  }
  summary.push([item,timer??[...hits]]);g.destroy();q.activate(null);
 }
 return summary;
});
console.log("Druid combat gear",JSON.stringify(equippedChecks));
const motion=await p.evaluate(async()=>{
 const q=window.qa,summary=[];
 for(const num of [6527,6534,6535,6557,6578,6581,6605,6561,6586,6590,6599,6602]){
  const skill=Object.values(q.drRows).find(s=>s.druid===num);
  const ids=[num,skill.form==="raptor"?6531:skill.form==="wolf"?6524:-1];
  const base=q.survivorPreviewCharacter("druid");
  const c={...base,level:285,jobLevel:65,upperJob:"alitea",priorJobLevel:70,roSkills:Object.fromEntries(Object.values(q.drRows).filter(s=>ids.includes(s.druid)).map(s=>[s.id,s.max])),druidForm:skill.form};
  const room={speed:1,rewardSettings:{},game:null};q.activate(room);
  const loadout=q.yg(c);
  const [sheets]=await Promise.all([q.Ta(q.Cn(c),c.look,{}),q.re.loadMap('endless'),q.re.loadSheets([...q.eW(q.svCoreTrainingScript('poring')),'fx_angelwing','fx_angelfeather']),q.survivorPreloadCombatEffects(loadout)]);
  const events={onBosses(){},onAnnounce(){},onLoot(){},onDrop(){},onRoulette(){},onLevelUp(){},onGameOver(){}};
  const g=room.game=new q.Is(q.Es(),q.Oc(c),sheets,loadout,events,q.svCoreTrainingId);
  g.look={look:c.look,equip:{}};g.charExp=new q.Iw(c,{count:1});g.god=true;
  g.grantSkills(Object.keys(q.survivorConfiguredAttackRanks(c)));g.recomputeStats();g.hp=g.stats.maxHp;
  const spawn=g.spawnEnemy.bind(g);
  q.svCorePlaceTargets(g,"poring");
  const weapon=g.weapons.find(w=>w.id===skill.id);
  const x=g.player.x,y=g.player.y-42;
  g.player.y=y;
  const distance=[6557,6602,6599].includes(num)?60:96;
  const e=spawn("poring",1,false,{x:x+distance,y});
  e.hp=e.maxHp=1e10;
  g.rebuildGrid();
  const cast=()=>q.survivorUpperCast(g,weapon,q.survivorRenewal[skill.id],{e,kind:"enemy"});
  const requireValue=(ok,msg)=>{if(!ok)throw Error(num+" "+msg)};
  const rates=()=>{
   const a=g.stats.ext.renewalLoadout;
   return [a.damageRates?.meleeDamage??0,a.damageRates?.rangedDamage??0,a.affinityRates?.magicAttackElement?.all??0];
  };
  const basis=rates();
  let near,far;
  if(num===6590){
   near=spawn("poring",1,false,{x:e.x+85,y:e.y+85});
   far=spawn("poring",1,false,{x:e.x+128,y:e.y});
   for(const m of [near,far])m.hp=m.maxHp=1e10;
   g.rebuildGrid();
  }
  if(num===6602){
   const real=g.walk;
   try{
    g.walk={walkable:(tx,ty)=>tx!==e.x+32||ty!==e.y};
    requireValue(!cast()&&e.hp===1e10,"adjacent wall");
   }finally{g.walk=real}
  }
  const iceHits=[];
  const unhook=num===6561?q.observeMagic((hit,rate)=>{if(hit.src===skill.id)iceHits.push([g.time,rate])}):null;
  const ok=cast();
  if(num===6561){
   requireValue(q.drIceSkillBonus(g,skill.key)===15,"inside mist");
   g.player.x=x-64;
   requireValue(q.drIceSkillBonus(g,skill.key)===0,"left mist");
   for(const w of g.weapons)w.timer=99;
   for(let i=0;i<215;i++){
    if(i===48)g.player.x=x;
    g.advance(1/30);
   }
   unhook();
   const inside=iceHits.find(([at])=>at===0),outside=iceHits.find(([at])=>at>.9&&at<1.5);
   requireValue(inside&&outside&&Math.abs(inside[1]-outside[1]-.15)<1e-7,"ice bonus "+JSON.stringify(iceHits));
   requireValue(iceHits.some(([at,rate])=>at>=6.99&&rate===inside[1])&&g.drPillars.size===0,"mist expiry "+JSON.stringify(iceHits));
  }
  if(num===6586){
   for(let i=2;i<=5;i++)requireValue(cast(),"stack "+i);
   requireValue(q.drStacks(g,"drGaleCharge")===5&&rates().every((v,i)=>v===basis[i]),"early gale");
   requireValue(cast()&&q.drStacks(g,"drGaleCharge")===0,"sixth shot");
   g.recomputeStats();
   requireValue(rates().every((v,i)=>v===basis[i]+15),"gale "+JSON.stringify([basis,rates()]));
   for(const w of g.weapons)w.timer=99;
   for(let i=0;i<153;i++)g.advance(1/30);
   requireValue(rates().every((v,i)=>v===basis[i]),"gale expiry "+JSON.stringify([basis,rates(),g.time]));
  }
  if(num===6590)requireValue(near.hp<1e10&&far.hp===1e10,"7x7 area "+[near.hp,far.hp]);
  if(num===6599){
   requireValue(q.drStacks(g,"drCharge")===6,"charge at rank 5");
   requireValue(cast()&&q.drStacks(g,"drCharge")===0,"overcharge");
  }
  const dx=g.player.x-x,ex=e.x-x,root=(e.survivorAnkleUntil??0)-g.time;
  summary.push([num,ok,e.hp<1e10,dx,ex,root]);
  g.destroy();q.activate(null);
 }
 return summary;
});
console.log("Motion with live enemies",JSON.stringify(motion));
for(const [num,ok,damage,dx,ex,root] of motion){
 assert.ok(ok&&damage,String(num));
 if(num===6605){assert.equal(ex,32);assert.equal(root,1)}
 else if(num===6557)assert.equal(ex,188);
 else if(num===6534)assert.equal(dx,-160);
 else if([6527,6535,6578,6581].includes(num))assert.equal(dx,64);
}

const artResult=await p.evaluate(async()=>{
 const q=window.qa;

 const c=q.survivorPreviewCharacter('druid');
 const pane=document.createElement('div');
 pane.id='proof';
 pane.style.cssText="position:fixed;top:0;left:0;z-index:99999999;background:#f4f7ff;color:#153567;padding:24px;border-radius:16px;width:1130px;font:18px sans-serif;text-align:left;box-sizing:content-box";
 document.body.append(pane);
 pane.innerHTML='<strong style="font-size:24px">德魯伊　／　局外型態與動作核對</strong><p style="font-size:16px">人形使用各職階染色。Alitea 暫用 Karnos 的外觀，狼、鷹沿用原色。</p>';
 const forms=document.createElement('div');pane.append(forms);
 const show=c=>{forms.replaceChildren();q.drPanel(forms,c,show)};
 show({...c,upperJob:'alitea',level:285,roSkills:Object.fromEntries(Object.values(q.drRows).map(s=>[s.id,s.max])),druidForm:'wolf'});
 const canvas=document.createElement('canvas');canvas.width=1128;canvas.height=634;pane.append(canvas);
 const ctx=canvas.getContext('2d');ctx.imageSmoothingEnabled=false;ctx.font='bold 17px sans-serif';ctx.textAlign='center';
 let i=0,checked=0;const variants=[];
 for(const [upperJob,gender,form,title] of [[null,'m','human','德魯伊　男'],[null,'f','human','德魯伊　女'],['karnos','m','human','Karnos　男'],['karnos','f','human','Karnos　女'],['alitea','m','wolf','狼形'],['alitea','f','raptor','鷹形']]){
  const x=i++*188+94;
  ctx.fillStyle='#183b71';ctx.fillText(title,x,34);
  const labels=[];
  for(const [j,[cloth,action,label]]of [[0,'idle','待機'],[115,'walk','行走'],[107,'attack','攻擊']].entries()){
   const v={...c,look:{...c.look,gender,cloth},upperJob,druidForm:form,roSkills:{ro_dr_werewolf:1,ro_dr_wereraptor:1}};
   const sheets=await q.Ta(q.Cn(v),v.look,{});
   const y=52+j*193;
   ctx.fillStyle=j===0?'#dbe9f8':j===1?'#eee5d6':'#c8dfd9';ctx.fillRect(x-91,y,182,189);
   const layers=q.Pd(sheets,action,0,action==='attack'?3:1,0).layers;
   if(form==='human'&&j===0)for(const act of ['idle','walk','attack','cast','dead','tree']){
     for(const dir of sheets.body.actions[act].dirs)for(const [idx]of dir){if(idx<0||!sheets.body.frames[idx])throw Error(title+act+idx);checked++}
   }
   const mx=[],my=[];
   for(const {x,y,sheet,frame}of layers){
     const f=sheet.frames[frame];
     mx.push(x-f.ox,x-f.ox+f.w);my.push(y-f.oy,y-f.oy+f.h);
   }
   const z=Math.min(1.52,169/(Math.max(...mx)-Math.min(...mx)),142/(Math.max(...my)-Math.min(...my)));
   const x0=x-z*(Math.max(...mx)+Math.min(...mx))/2,y0=y+80-z*(Math.max(...my)+Math.min(...my))/2;
   for(const l of layers){
    const f=l.sheet.frames[l.frame];if(!f)throw Error('missing '+title+action);

    ctx.drawImage(l.sheet.canvas,f.x,f.y,f.w,f.h,Math.round(x0+(l.x-f.ox)*z),Math.round(y0+(l.y-f.oy)*z),Math.round(f.w*z),Math.round(f.h*z));
    if(l.role==='body'){
      const a=l.sheet.canvas.getContext('2d').getImageData(f.x,f.y,f.w,f.h).data;
      if(!a.includes(255)||a[3]!==0)throw Error(title+' alpha '+a[3]);
      if(form==='human'){
       const b=sheets.body.frames[q.Pd(sheets,'idle',0,0,0).layers[0].frame];
       labels.push(sheets.body.canvas.getContext('2d').getImageData(b.x,b.y,b.w,b.h).data.reduce((s,a)=>(s*33+a)>>>0,0));
      }
    }
   }
   ctx.fillStyle='#24446a';ctx.fillText(label+(cloth&&form==='human'?' · 染色 '+(cloth-100):''),x,y+177);
  }
  variants.push([title,new Set(labels).size]);
 }
 const usable={...c,upperJob:'alitea',level:285};
 const allowed=[...q.survivorWeaponRecords.keys()].filter(k=>q.Ae[k]&&q.Ao(usable,q.Ae[k]));
 const low=allowed.filter(k=>!q.Ao({...usable,level:1},q.Ae[k]));
 return {variants,checked,allowed,low:low.length,genderBlocked:!q.survivorJobCanEquip({...usable,look:{gender:'m'}},{...q.Ae[1201],gender:'f'})};
});
console.log('sprites',artResult.variants,'frames',artResult.checked,'weapons',artResult.allowed.length,'level-gated',artResult.low);
assert.ok(artResult.genderBlocked && artResult.low>0);
for(const id of [1201,1301,1352,1501])assert.ok(artResult.allowed.includes(id));
for(const id of [1232,620016,1306,590048,1701,1601])assert.ok(!artResult.allowed.includes(id));
for(const [title,n]of artResult.variants.slice(0,4))assert.ok(n>=2,title);
if(process.argv[3])await p.locator('#proof').screenshot({path:process.argv[3]});
await p.locator('#proof').evaluate(el=>el.remove());
const ui=await p.evaluate(()=>{
 const q=window.qa;
 let c={...q.survivorPreviewCharacter('druid'),level:99,jobLevel:70,roSkills:{ro_dr_werewolf:1}};
 function show(next){c=next;q.survivorRenderSkillTree(c,show)}
 show(c);
 const root=document.getElementById('cp-trees');
 const buttons=()=>Array.from(root.querySelectorAll('.dr-forms button'));
 const locked=buttons().filter(b=>b.disabled).map(b=>b.textContent);
 buttons().find(b=>b.textContent==='狼形').click();
 const active=buttons().find(b=>b.getAttribute('aria-pressed')==='true').textContent;
 const wolfJob=q.Cn(c);
 show({...c,upperJob:'alitea',priorJobLevel:70,level:285,jobLevel:65});
 return {locked,active,wolfJob,formula:root.innerText.includes("251 級")||root.textContent.includes("251 級"),late:root.textContent.includes('羽翎長矛')};
});
console.log(ui);
assert.deepEqual(ui.locked,['冰之真理','風之真理','地之真理','鷹形']);
assert.ok(ui.active==='狼形' && ui.wolfJob==='druid_werewolf' && ui.formula && ui.late);
await p.waitForFunction(()=>!!window.qa);
const fxCheck=await p.evaluate(async()=>{
 const q=window.qa, keys=[...q.re.strs.keys()].filter(k=>k.startsWith("str_drfx_"));
 const imgs=await Promise.all(Object.values(q.drRows).map(async s=>{
   const icon=q.re.manifest.icons[s.key.toLowerCase()];
   const img=new Image();img.src="assets/"+icon;await img.decode();
   if(!icon.startsWith("druid/icons/"+s.key.toLowerCase()+".")||
      (icon.endsWith(".png")&&(img.naturalWidth!==24||img.naturalHeight!==24)))throw Error("icon "+icon);
   return icon;
 }));
 const unique=new Set(imgs);
 const loaded=[],failed=[];
 // Pixi adds RGB and alpha on a transparent canvas above the map. An opaque
 // black tile still hides the map even if the sprite uses additive blending.
 const app=q.Es(),renderer=app.renderer,gl=renderer.gl;
 const stage=new app.stage.constructor(),size=128,pixels=new Uint8Array(size*size*4);
 function checkComposite(anim,key,frame){
   anim.t=(frame+.001)*1000/anim.data.fps;
   anim.update(0);
   stage.addChild(anim.view);
   const b=anim.view.getLocalBounds(),scale=(size-8)/Math.max(1,b.width,b.height);
   stage.scale.set(scale/renderer.resolution);
   stage.position.set((size/2-(100+b.x+b.width/2)*scale)/renderer.resolution,
     renderer.screen.height-(size/2+(100+b.y+b.height/2)*scale)/renderer.resolution);
   renderer.render({container:stage,clear:true,clearColor:[0,0,0,0]});
   gl.readPixels(0,0,size,size,gl.RGBA,gl.UNSIGNED_BYTE,pixels);
   stage.removeChild(anim.view);
   // Wind strokes and cracks really are black. Look for a filled patch
   // rather than summing dark pixels scattered across the frame.
   let lit=0,run=0;
   const heights=new Uint8Array(size);
   for(let i=0;i<pixels.length;i+=4){
     const peak=Math.max(pixels[i],pixels[i+1],pixels[i+2]);
     if(peak>12)lit++;
     const x=(i/4)%size;
     heights[x]=pixels[i+3]>60&&peak<15?heights[x]+1:0;
     run=heights[x]>=8?(x?run+1:1):0;
     if(run>=8)throw Error(key+" black block at frame "+frame);
   }
   if(!lit)throw Error(key+" invisible at frame "+frame);
 }
 for(let n=0;n<keys.length;n+=6){
  await Promise.all(keys.slice(n,n+6).map(async key=>{
   const data=q.re.str(key);
   await q.re.strs.get(key).loading;
   if(!data.ready){failed.push(key);return}
   if(key==="str_drfx_typhoon_wing_7x7_bottom"){
    const {frame,source}=data.layers[1].tex[0],{x,y,width:w,height:h}=frame;
    const ctx=new OffscreenCanvas(w,h).getContext("2d");
    ctx.drawImage(source.resource,x,y,w,h,0,0,w,h);
    const rgba=ctx.getImageData(0,0,w,h).data;
    let shadow=0;
    for(let j=0;j<h;j++)for(let i=0;i<w;i++){
     const a=rgba[4*(j*w+i)+3];
     if((!i||!j||i===w-1||j===h-1)&&a)throw Error(key+" shadow border "+a);
     shadow=Math.max(shadow,a);
    }
    if(shadow<150)throw Error(key+" missing shadow");
   }
   const anim=q.xt(key,100,100,1);
   if(!anim){failed.push(key);return}
   let visible=false,bestFrame=0,bestArea=0;
   for(let frame=0;frame<=anim.end;frame++){
    anim.t=(frame+.001)*1000/data.fps;anim.update(0);
    let area=0;
    for(const sprite of anim.sprites){
     if(!sprite?.visible||!(sprite.alpha>0))continue;
     if(!Number.isFinite(sprite.width+sprite.height+sprite.rotation)||sprite.alpha>1)throw Error("pose "+key);
     if(sprite.width>0&&sprite.height>0)visible=true;
     area+=sprite.width*sprite.height*sprite.alpha;
    }
    if(area>bestArea){bestArea=area;bestFrame=frame}
   }
   checkComposite(anim,key,bestFrame);
   if(!visible)failed.push(key);else loaded.push(key);
   anim.view.destroy({children:true});
  }));
 }
 stage.destroy();
 return {unique:unique.size,loaded:loaded.length,failed,imgs};
});
for(const file of fxCheck.imgs){
 const src=path.join(__dirname,"../assets",file);
 assert.ok(fs.readFileSync(src).equals(fs.readFileSync(path.join(root,"assets",file))),file);
 if(file.endsWith(".svg"))assert.ok(!fs.existsSync(src.replace(/\.svg$/,".png")),file);
}
console.log("Original icons",fxCheck.imgs.filter(f=>!f.endsWith(".svg")).length);
delete fxCheck.imgs;
console.log("Icons and FX",fxCheck);
assert.deepEqual(fxCheck,{unique:76,loaded:71,failed:[]});

const results=await p.evaluate(async()=>{
 const q=window.qa;

 const samples=[
 ["wolf",null,99,"m",[6524,6529,6526,6525,6531,6533]],
 ["raptor","karnos",200,"f",[6531,6533,6536,6555,6524,6526]],
 ["ice","alitea",285,"f",[6538,6539,6548,6592,6594]],
 ["wolf","alitea",285,"f",[6524,6577,6576,6582]],
 ["raptor","alitea",285,"m",[6531,6583,6585,6588]],["human","alitea",285,"m",[6573]],["wolf",null,99,"m",[6524]],["wolf",null,99,"m",[6524,6529,6525]],["wind","alitea",285,"f",[6541,6563]],["earth","alitea",285,"m",[6544,6571,6602,6603,6604]],["human","alitea",285,"m",[]]];
 // Isolate each attack at max rank. Only supply the required form or field.
 const attacks=Object.values(q.drRows).filter(s=>s.base);
 for(const s of attacks){
   const setup=s.form==="wolf"?[6524]:s.form==="raptor"?[6531]:s.druid===6595?[6592]:[];
   samples.push([s.form,"alitea",285,"m",[s.druid,...setup],s.id]);
 }
 const out=[];
 for(const [form,upper,lv,sex,numbers,isolated]of samples){
 let c=q.survivorPreviewCharacter("druid");
 c={...c,look:{...c.look,gender:sex,cloth:101},level:lv,jobLevel:upper==="alitea"?65:70,upperJob:upper,priorJobLevel:upper?70:undefined,roSkills:Object.fromEntries(Object.values(q.drRows).filter(s=>numbers.includes(s.druid)).map(s=>[s.id,s.max])),druidForm:form};
 const room={speed:1,rewardSettings:{},game:null};q.activate(room);
 const [sheets]=await Promise.all([q.Ta(q.Cn(c),c.look,{}),q.re.loadMap('endless'),q.re.loadSheets([...q.eW(q.svCoreTrainingScript('poring')),'fx_angelwing','fx_angelfeather'])]);
 const loadout=q.yg(c),events={onBosses(){},onAnnounce(){},onLoot(){},onDrop(){},onRoulette(){},onLevelUp(){},onGameOver(){}};
 await q.survivorPreloadCombatEffects(loadout);
 const g=room.game=new q.Is(q.Es(),q.Oc(c),sheets,loadout,events,q.svCoreTrainingId);
 g.look={look:c.look,equip:{}};g.charExp=new q.Iw(c,{count:1});g.god=true;
 const available=Object.keys(q.survivorConfiguredAttackRanks(c));
 g.grantSkills(available);g.recomputeStats();g.hp=g.stats.maxHp;
 q.svCorePlaceTargets(g,'poring');
 const played=new Set();
 const track=fx=>{if(fx.data)for(const [k,v] of q.re.strs)if(v.data===fx.data)played.add(k)};
 g.fx.forEach(track);
 const original=g.addFx.bind(g);
 g.addFx=fx=>{track(fx);return original(fx)};
 const basic=g.weapons.find(w=>w.id===g.basicAttack), times=[],flags=new Set();
 if(numbers.includes(6573))g.hp=Math.floor(g.stats.maxHp*.4);
 for(let i=0;i<(isolated?(numbers.includes(6595)?345:224):numbers.includes(6571)?1200:450);i++){const before=basic.timer; g.advance(1/30);
 if(basic.timer>before)times.push(i);
 if(g.stats.ext.upper?.druid?.[6573])flags.add("treeBuff");
 if(g.player.sprite?.sheets?.drTree)flags.add("drTree");
 if(g.drCharge||g.drGrowth)flags.add(g.drCharge?.count??g.drGrowth.count);
 if(isolated?i===30:i%36===0)g.renderWorld()}
 out.push([form,lv,available,Object.keys(g.stats.ext.upper?.druid||{}),[...g.dmgLog].map(([k,v])=>[k,Math.round([...v.values()].reduce((a,b)=>a+b,0))]),g.hp,g.time,times.slice(0,10),[...flags],!!g.player.sprite?.sheets?.drTree,isolated,[...played],isolated&&q.drEffect(Object.values(q.drRows).find(s=>s.id===isolated))]);
 g.destroy();q.activate(null);
 }
 return out;
});
assert.equal(results.filter(row=>row[10]).length,46);
const missed=results.filter(row=>row[10]&&!row[11].includes(row[12])).map(row=>[row[10],row[11],row[12]]);
console.log("FX absent",JSON.stringify(missed));
console.log("entry/children",JSON.stringify(results.slice(0,11).map(r=>r[11])));
assert.deepEqual(missed,[]);
assert.ok(results[2][11].includes("str_drfx_glacier_nova"));
assert.ok(results[9][11].includes("str_drfx_ground_bloom"));
assert.ok(results.some(r=>r[11].includes("str_drfx_ice_pillar_loop")));
for(const [form,level,skills,buffs,hits,hp,time,times,flags,tree,isolated] of results){
 if(isolated)assert.ok(skills.includes(isolated),isolated);
 const damage=new Map(hits);
 if(!isolated)assert.ok(hp>0&&times.length>0&&hits.some(([k,v])=>k.startsWith('atk_')&&v>0),form+' '+level+' basic attack');
 for(const key of skills)assert.ok(damage.get(key)>0,key);
}
assert.deepEqual(results[0][2],['ro_dr_nomercy_claw']);
assert.ok(!results[1][2].includes('ro_dr_nomercy_claw'));
assert.ok(results[2][4].some(([k,v])=>k==='ro_at_glacier_nova'&&v>0));
assert.ok(results[5][8].includes('treeBuff')&&results[5][8].includes('drTree')&&!results[5][9]);
assert.deepEqual(results[6][7],results[7][7],'entry buffs changed basic attack timing');
assert.deepEqual(results[5][7],results[10][7],'Nature Protection changed basic attack timing');
assert.ok(results[8][8].includes(6));
assert.ok(results[9][4].some(([k,v])=>k==='ro_kr_ground_bloom'&&v>0));
console.log('Druid training cases passed',results.length);
 assert.deepEqual(errors,[]);
 }finally{await browser.close();server.close()}
};
start().catch(e=>{console.error(e.stack);process.exitCode=1;server.close()});
