const survivorCompactArena="terrain/ecl_tdun03";
function survivorCompactScene(){
  const base=coffeeTrainingScript();
  return {...base,map:survivorCompactArena,start:re.maps.get(survivorCompactArena).start,
    waves:[{...base.waves[0],pool:[],maxAlive:0,perSecond:0}]};
}
function coffeeTrainingEntry(c){
 let b=document.getElementById("coffee-training-entry");
 if(!b){
   b=coffeeButton("傷害測試",null);
   b.id="coffee-training-entry";
   va("stg-close").before(b);
 }
 b.hidden=false;b.style.setProperty("display","inline-flex","important");
 b.onclick=()=>{
   if(ce?.inParty()||(typeof survivorParty!=='undefined'&&survivorParty?.active()))return qe("傷害測試","請先離開隊伍，再進入單人測試區。",[{label:"確定"}]);
   survivorDummyDialog(c);
 };
}
const survivorDummyClasses={Normal:"一般",Boss:"首領"};
const survivorDummySizes={Small:"小型",Medium:"中型",Large:"大型"};
const survivorDummyElements={Neutral:"無",Water:"水",Earth:"地",Fire:"火",Wind:"風",Poison:"毒",Holy:"聖",Dark:"暗",Ghost:"念",Undead:"不死"};
function survivorDummyRace(m){
 return m.Race==="Demihuman"?"DemiHuman":m.Race;
}
function survivorDummyTraits(m){
 return survivorDummyElements[m.Element]+" Lv."+m.ElementLevel+" · "+survivorDummySizes[m.Size]+" · "+
   (survivorBossRaces[survivorDummyRace(m)]??m.Race)+"種族";
}
function survivorDummyDefense(m){
 return "DEF "+m.Defense+" / MDEF "+m.MagicDefense+" · RES "+(m.Res??0)+" / MRES "+(m.Mres??0);
}
function survivorDummySearchKey(s){
 return String(s??"").normalize("NFKC").toLowerCase().replace(/[\s_.#·-]+/g,"");
}
function survivorDummyMvpList(){
 // Use the same playable field and instance bosses as the tower, without a leaderboard request.
 return towerPool().map(id=>{
   const mob=survivorMonsterCatalog[survivorMonsterMapping[id]],name=d(Xe[id].name);
   const keys=[name,mob.Id,mob.Name,mob.AegisName,id].map(survivorDummySearchKey).filter(Boolean);
   return {id,mob,name,keys};
 });
}
function survivorDummyMatches(rows,text){
 const key=survivorDummySearchKey(text);
 if(!key)return text.trim()?[]:rows;
 const exact=[],other=[];
 for(const row of rows){
   if(row.keys.includes(key))exact.push(row);
   else if(row.keys.some(value=>value.includes(key)))other.push(row);
 }
 return exact.concat(other);
}
function survivorDummyWorldTarget(id,custom){
 return {worldBoss:id,customDummy:Number(custom),dummyReduction:99.99};
}
function survivorDummyPicker(form,grid,prior,toggle,mode){
 const box=document.createElement("section");
 box.className="dummy-picker";
 box.innerHTML=`
  <style>
   #dummy-settings .dummy-picker{min-width:0;display:grid;gap:6px;padding:10px;border:1px solid #b7ccec;border-radius:10px;background:#fff}
   #dummy-settings .dummy-picker header{display:flex;align-items:center;gap:7px;font-weight:700;color:#204b8c}
   #dummy-settings .dummy-picker small{color:#4b6588;font-size:13px;font-weight:400}
   #dummy-mvp-search{width:100%;min-width:0;box-sizing:border-box;padding:8px 10px;border:1px solid #99afe0;border-radius:7px;color:#19305b;background:#f8fbff;font:16px system-ui}
   #dummy-mvp-search:focus{outline:2px solid #336dbb;outline-offset:1px}
   #dummy-mvp-clear{margin-left:auto;background:none;border:0;color:#185ba6;padding:3px 0;cursor:pointer;font:600 14px system-ui}
   #dummy-mvp-list{overflow:auto;overscroll-behavior:contain;position:relative;max-height:min(200px,30dvh);scrollbar-gutter:stable}
   #dummy-mvp-list [role=option]{cursor:pointer;padding:7px 8px;line-height:1.4;border-radius:6px;overflow-wrap:anywhere}
   #dummy-mvp-list [role=option]:hover,#dummy-mvp-list [aria-selected=true]{background:#e2edff;color:#134988}
   #dummy-mvp-list small{display:block}
   #dummy-settings .dummy-preview{color:#264775;font-size:14px;white-space:pre-line;overflow-wrap:anywhere;font-variant-numeric:tabular-nums}
  </style>
  <header><label for="dummy-mvp-search">自選世界首領</label><small role="status"></small>
   <button type="button" id="dummy-mvp-clear" hidden>改為手動</button></header>
  <input type="search" id="dummy-mvp-search" autocomplete="off" spellcheck="false" enterkeyhint="search"
    placeholder="搜尋中文名、英文名或魔物編號" role="combobox" aria-expanded="false" aria-autocomplete="list" aria-controls="dummy-mvp-list">
  <div id="dummy-mvp-list" role="listbox" aria-label="MVP 清單" hidden></div>
  <div class="dummy-preview" hidden></div>`;
 grid.before(box);
 const search=box.querySelector("input"),clear=box.querySelector("button"),list=box.querySelector("[role=listbox]");
 const info=box.querySelector("small"),preview=box.querySelector(".dummy-preview");
 const rows=survivorDummyMvpList();
 let selected=null,matches=[],cursor=-1;
 function hide(){
   list.hidden=true;
   search.setAttribute("aria-expanded","false");
   search.removeAttribute("aria-activedescendant");
 }
 function summary(){
   const m=selected?.mob;
   preview.hidden=!m;
   if(m)preview.textContent=["Lv."+m.Level+" · #"+m.Id+" · "+survivorDummyTraits(m),
     survivorDummyDefense(m),"世界首領 "+(toggle?.checked?"B":"A")+" · 減傷 99.99%"].join("\n");
 }
 function choose(row,editing=false){
   selected=row;
   for(const input of grid.querySelectorAll("[name]")){
     input.disabled=!!row;
     if(!row)continue;
     const k=input.name;
     input.value=String(k==="Race"?survivorDummyRace(row.mob):row.mob[k]??0);
   }
   if(!editing)search.value=row?.name??"";
   clear.hidden=!row;
   info.textContent=row?(row.id.startsWith("raid_")?"副本":"野外"):rows.length+" 隻";
   grid.style.display=row?"none":"grid";
   mode(!!row);
   hide();summary();
 }
 function highlight(i){
   list.children[cursor]?.setAttribute("aria-selected","false");
   cursor=i;
   const option=list.children[i];
   if(!option)return;
   option.setAttribute("aria-selected","true");
   search.setAttribute("aria-activedescendant",option.id);
   const top=option.offsetTop,bottom=top+option.offsetHeight;
   if(top<list.scrollTop)list.scrollTop=top;
   else if(bottom>list.scrollTop+list.clientHeight)list.scrollTop=bottom-list.clientHeight;
 }
 function show(){
   matches=survivorDummyMatches(rows,selected?"":search.value);
   clear.hidden=!selected&&!search.value;
   info.textContent=matches.length?matches.length+" 隻":"查無符合的 MVP";
   cursor=-1;
   list.replaceChildren();
   search.removeAttribute("aria-activedescendant");
   for(const [i,row] of matches.entries()){
     const item=document.createElement("div"),detail=document.createElement("small");
     item.setAttribute("role","option");item.setAttribute("aria-selected","false");
     item.id="dummy-mvp-"+i;item.dataset.id=row.id;
     detail.textContent="#"+row.mob.Id+" · "+survivorDummyTraits(row.mob);
     item.append(row.name+"　Lv."+row.mob.Level,detail);
     list.append(item);
   }
   list.hidden=false;list.scrollTop=0;
   search.setAttribute("aria-expanded","true");
   if(matches.length)highlight(selected?matches.indexOf(selected):0);
 }
 search.onfocus=()=>{if(selected)search.select();show()};
 search.onclick=()=>{if(list.hidden)show()};
 search.oninput=()=>{
   // Do not overwrite text while a Chinese input method is composing it.
   if(selected)choose(null,true);
   show();
 };
 search.onkeydown=e=>{
   if(e.isComposing||e.keyCode===229)return;
   if(e.key==="Tab"){hide();return}
   if(e.key==="Escape"&&!list.hidden){e.preventDefault();e.stopPropagation();hide();return}
   if(e.key==="ArrowDown"||e.key==="ArrowUp"){
     e.preventDefault();
     if(list.hidden)show();
     else if(matches.length)highlight((cursor+(e.key==="ArrowDown"?1:-1)+matches.length)%matches.length);
   }
   if(e.key==="Enter"&&!list.hidden){
     e.preventDefault();
     if(matches[cursor]){choose(matches[cursor]);search.blur()}
   }
 };
 list.onmousedown=e=>e.preventDefault();
 list.onclick=e=>{
   const item=e.target.closest('[role="option"]');
   if(item){choose(matches.find(row=>row.id===item.dataset.id));search.blur()}
 };
 clear.onclick=()=>{choose(null);grid.querySelector("select").focus()};
 // Collapsing on pointerdown would move the submit or weekly button before click.
 form.addEventListener("click",e=>{if(!box.contains(e.target))hide()});
 toggle?.addEventListener("change",summary);
 choose(rows.find(row=>row.id===prior.worldBoss));
 return ()=>{
   if(!selected&&search.value.trim()){
     const found=survivorDummyMatches(rows,search.value);
     const key=survivorDummySearchKey(search.value);
     if(found.length===1||found[0]?.keys.includes(key)&&!found[1]?.keys.includes(key))choose(found[0]);
     else{
       search.focus();show();
       if(found.length)info.textContent="請選擇一隻";
       return false;
     }
   }
   return selected?.id;
 };
}
function survivorCanTrainCustom(c){
 return c?.newPayonEnabled===true&&c.level>=285;
}
function survivorDummyDialog(c,room,custom=false){
 if(document.getElementById("dummy-settings"))return;
 if(room){room.paused=true;room.game.releaseKeys()}
 const panel=document.createElement("dialog");
 panel.id="dummy-settings";panel.lang="zh-Hant";
 panel.style.cssText="box-sizing:border-box;width:min(432px,94vw);max-height:88dvh;overflow:auto;padding:18px;border:2px solid #89a8df;background:#f5f8ff;color:#19305b;border-radius:16px;box-shadow:0 12px 55px #071d4777;font:15px/1.5 system-ui";
 panel.innerHTML='<form style="display:grid;grid-template-columns:minmax(0,1fr);gap:10px"><strong tabindex="-1" autofocus style="font-size:19px;color:#214f9c">傷害測試區</strong><div>固定木樁 · 無限 HP · 不消耗道具</div><div class="dummy-grid" style="display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px"></div><small>與世界王相同，逐次命中記錄最近 1 秒的最高總傷害。套用設定會重新開始測試，不計入關卡獎勵。</small><div style="display:flex;gap:8px;justify-content:flex-end"><button type="button" class="ro-btn">取消</button><button type="submit" class="ro-btn primary">開始測試</button></div></form>';
 const form=panel.querySelector("form"),grid=panel.querySelector(".dummy-grid");
 const cancel=form.querySelector("button");
 const prior={Size:"Medium",...room?.game?.enemies?.find(e=>e.coffeeDummy)?.survivorDummyRecord,...room?.target};
 prior.Race=survivorDummyRace(prior);
 const duration=document.createElement("select"),durationLabel=document.createElement("label");
 for(const seconds of [0,10,30,60])duration.add(new Option(seconds?seconds+" 秒":"不限時間",String(seconds)));
 duration.value=String(prior.testSeconds??0);
 duration.id="dummy-duration";duration.style.cssText="min-height:36px;border:1px solid #99afe0;border-radius:7px;padding:4px 10px;color:#19305b;background:white;font:16px system-ui";
 durationLabel.append("測試時間　",duration);grid.before(durationLabel);
 const weekly=document.createElement("button"),status=document.createElement("small");
 weekly.type="button";weekly.className="ro-btn";weekly.id="dummy-weekly";
 weekly.textContent="本週世界首領 99.99%";
 status.setAttribute("role","status");
 status.textContent="載入本週 MVP 完整資料與入場設定。";
 const supplies=survivorPracticeSupplies(c,prior.worldEntry??prior);
 const submit=form.querySelector('[type="submit"]');
 grid.after(supplies.box,weekly,status);
 let toggle,manualReduction,selectedMvp=false;
 const mode=selected=>{
   selectedMvp=selected;
   if(manualReduction)manualReduction.hidden=form.elements.dummyReduction.disabled=selected||!toggle.checked;
   submit.textContent=selected?"入場設定":"開始測試";
   status.textContent=selected?"自選 MVP 與本週首領皆使用世界首領入場設定。":"載入本週世界首領 "+(toggle?.checked?"B":"A")+" 與入場設定。";
 };
 if(survivorCanTrainCustom(c)){
   const label=document.createElement("label");
   toggle=document.createElement("input");
   toggle.type="checkbox";toggle.name="customDummy";toggle.value="1";
   toggle.checked=room?prior.customDummy===1:custom;
   label.append(toggle," 自創木樁（符文、光環與勳章強化生效，不套用隨機詞綴）");
   const group=document.createElement("div"),rate=document.createElement("input");
   rate.name="dummyReduction";rate.type="number";rate.required=true;rate.min="0";rate.max="100";
   rate.step="0.000001";rate.inputMode="decimal";rate.value=String(prior.dummyReduction??parseFloat(gauntletReductionLabel));
   rate.style.cssText="width:9em;max-width:100%;font-size:16px;padding:5px";
   const caption=document.createElement("label");
   caption.append("自創減傷（%） ",rate);
   const presets=document.createElement("div");
   presets.style.cssText="display:flex;gap:5px;flex-wrap:wrap;margin-top:6px";
   for(const [name,pct] of [["無減傷",0],["裂隙採掘場",parseFloat(gauntletReductionLabel)]]){
     const btn=document.createElement("button");
     btn.type="button";btn.className="ro-btn";btn.textContent=name+" "+pct+"%";
     btn.onclick=()=>{rate.value=String(pct)};
     presets.append(btn);
   }
   group.append(caption,presets);
   manualReduction=group;
   toggle.onchange=()=>mode(selectedMvp);
   grid.before(label);
   grid.after(group);
 }
 for(const [key,name,options] of [["Element","防禦屬性",survivorDummyElements],["ElementLevel","屬性等級",{1:"Lv.1",2:"Lv.2",3:"Lv.3",4:"Lv.4"}],["Size","體型",survivorDummySizes],["Race","種族",survivorBossRaces],["Class","階級",survivorDummyClasses],["Defense","物理防禦 DEF"],["MagicDefense","魔法防禦 MDEF"],["Res","物理抗性 RES"],["Mres","魔法抗性 MRES"]]){
   const label=document.createElement("label"),input=document.createElement(options?"select":"input");
   if(key==="Class")label.style.gridColumn="1/-1";
   label.style.minWidth="0";input.name=key;
   input.style.cssText="display:block;width:100%;min-width:0;box-sizing:border-box;border:1px solid #99afe0;background:white;color:#19305b;border-radius:7px;padding:7px;font:16px system-ui";
   if(options)for(const [value,title] of Object.entries(options))input.add(new Option(title,value));
   else Object.assign(input,{type:"number",required:true,min:"0",max:"99999",step:"1",inputMode:"numeric"});
   input.value=String(prior[key]??(options?Object.keys(options)[0]:0));
   label.append(name,input);grid.append(label);
 }
 const pickMvp=survivorDummyPicker(form,grid,prior,toggle,mode);
 const close=()=>{
   panel.oncancel=form.onsubmit=cancel.onclick=null;
   panel.close();panel.remove();panel.replaceChildren();
   if(room)room.paused=!!room.completed;
 };
 panel.oncancel=e=>{e.preventDefault();close()};
 cancel.onclick=close;
 const start=cfg=>{
   if(+duration.value)cfg.testSeconds=+duration.value;
   close();
   if(room){survivorDummyStart(room,cfg);if(cfg.worldBoss)survivorDummyWorldSetup(room);return}
   ve("stages");void coffeeEnterTraining(c,cfg);
 };
 // Both paths enter precisely the same practice world. Only the weekly
 // shortcut looks up an ID from the board. Never open a ranked session.
 const enterWorld=async id=>{
   if(weekly.disabled)return;
   const worldB=!!toggle?.checked,entry=supplies.read();
   weekly.disabled=submit.disabled=true;
   if(toggle)toggle.disabled=true;
   status.textContent=id?"準備入場設定…":"讀取本週首領…";
   try{
     if(worldB&&!await customAuthorize(c.id)){
       status.textContent="請確認登入狀態與自創模式權限。";return;
     }
     if(!panel.open)return;
     if(!id){
       const client=towerClient();
       if(!client){status.textContent="請先登入才能讀取本週首領。";return}
       id=(await client.towerBoard(worldB?"worldB":"world")).boss;
     }
     if(!panel.open)return;
     if(!towerPool().includes(id)||!survivorMonsterCatalog[survivorMonsterMapping[id]]||!Xe[id])throw Error();
     start({...survivorDummyWorldTarget(id,worldB),...entry});
   }catch{
     status.textContent="無法載入"+(id?"指定":"本週")+"首領，請重試或使用手動設定。";
   }finally{
     weekly.disabled=submit.disabled=false;
     if(toggle)toggle.disabled=false;
   }
 };
 weekly.onclick=()=>enterWorld();
 form.onsubmit=e=>{
   e.preventDefault();
   if(weekly.disabled)return;
   const id=pickMvp();
   if(id===false)return;
   if(id)return enterWorld(id);
   const fields=Object.fromEntries([...new FormData(form)].map(([k,v])=>[k,["Element","Size","Race","Class"].includes(k)?v:Number(v)]));
   start({...fields,...supplies.read()});
 };
 document.body.append(panel);panel.showModal();
}
let survivorPostTexture;
function survivorAttachPost(enemy){
 if(!survivorPostTexture){
   const canvas=document.createElement("canvas");canvas.width=54;canvas.height=62;
   const ctx=canvas.getContext("2d");
   const bar=(x,y,w,h,c)=>{ctx.fillStyle=c;ctx.fillRect(x,y,w,h)};
   bar(11,54,32,8,"#382334");bar(13,55,28,4,"#a7643c");
   bar(19,2,16,56,"#39212a");bar(21,4,12,52,"#95542c");
   bar(22,5,3,49,"#d89450");bar(30,5,2,50,"#643927");
   bar(1,19,52,13,"#382334");bar(3,21,48,9,"#b57842");bar(3,21,48,2,"#f3c482");
   for(const x of [6,45])bar(x,20,3,11,"#554354");
   for(const [r,c] of [[20,"#412632"],[18,"#c58952"],[16,"#fff3ca"],[13,"#b62e33"],[9,"#fff3ca"],[5,"#be3139"],[2,"#ffcf57"]]){
     ctx.beginPath();ctx.arc(27,24,r,0,Math.PI*2);ctx.fillStyle=c;ctx.fill();
   }
   survivorPostTexture=re.sheet("fx_numbers").action("a0").dirs[0][0].constructor.from(canvas);
 }
 enemy.sprite.visible=false;
 const post=new ja(survivorPostTexture);post.anchor.set(.5,1);
 enemy.view.addChild(post);
}
function survivorConfigureDummy(e,target){
 const base=survivorOriginalMonster(e);
 if(!base)throw Error("無法讀取木樁資料");
 const boss=target.Class==="Boss";
 // Class controls damage, def.boss controls immunity. A boss dummy is not an MVP.
 e.survivorDummyRecord={...base,...target,Class:boss?"Boss":"Normal",Id:0,Vit:0,Int:0,Agi:0,Luk:0,Level:1,BaseExp:0,JobExp:0,Drops:[],Race:Object.hasOwn(survivorBossRaces,target.Race)?target.Race:"Formless",Size:Object.hasOwn(survivorDummySizes,target.Size)?target.Size:"Medium"};
 e.def={...e.def,boss:boss?"mini":undefined,name:"無限木樁"};
 Object.defineProperty(e,"hp",{configurable:true,get:()=>e.maxHp,set(){}});
}
function survivorMvpDummy(g,e,id){
 // Keep the wooden post and skip enemy AI, but resolve every hit against the
 // same monster record, identity and HP scale as the selected MVP.
 const mob=survivorMonsterCatalog[survivorMonsterMapping[id]];
 e.survivorDummyRecord=structuredClone(mob);
 e.def={...Xe[id],id,boss:"mvp"};
 e.maxHp=Math.max(1,Math.round(mob.Hp*g.mobHp));
 Object.defineProperty(e,"hp",{configurable:true,get:()=>e.maxHp,set(){}});
 g.bosses=[e];
 g.towerRun.boss=e;
}
function survivorDummyApplySupplies(room,entry){
 // Apply the existing stat/tick effects without touching the shop or inventory.
 const g=room.game,meal=survivorMealByValue(entry.meal);
 if(meal){
   g.loadout.applyStats=yg(room.original,meal,g.loadout.survivorCustomSkills).applyStats;
   g.loadout.survivorMeal=meal.value;
 }
 const power=entry.power===true,life=entry.life===true;
 if(power||life)g.capsuleBuffs={power,life};
 g.recomputeStats();g.hp=runeHpCap(g);
 const active=[meal&&"料理 +"+meal.value,power&&"戰鬥藥",life&&"小型生命水"].filter(Boolean);
 if(active.length)room.info.textContent+=" · "+active.join(" · ");
}
function survivorDummyEntry(room,entry,restored=false){
 const g=room.game;
 room.target.worldEntry=entry;
 room.speed=entry.worldSpeed;g.towerRun.mode=entry.worldMode;
 g.survivorManualCrow={...entry.worldCrow};
 if(!restored)survivorRestoreAttackElements(g,entry);
 survivorDummyApplySupplies(room,entry);
 if(room.progress&&room.reportConfig&&typeof survivorReportConfig==="function")room.reportConfig=survivorReportConfig(room);
 if(room.crow)survivorBindCrowControls(g,()=>room.game===g&&!room.paused,
   (key,manual)=>{entry.worldCrow[key]=manual},room.crow);
 room.paused=false;
}
function survivorDummyWorldSetup(room){
 room.paused=true;
 worldSetup(room.game,room.original,(_items,_power,_auto,_life,entry)=>survivorDummyEntry(room,entry,true),room.exit,room);
}
function survivorDummyStart(room,target){
 if(room.progress&&typeof survivorReportRemember==="function")survivorReportRemember(room);
 room.game?.destroy();
 room.target=target;
 room.speed=1;
 if(room.crow){room.crow.replaceChildren();room.crow.hidden=true}
 const c=structuredClone(room.original),custom=target.customDummy===1&&survivorCanTrainCustom(c);
 const load=yg(c,undefined,custom);
 load.survivorCompactArena=true;
 const g=room.game=new Is(Es,Oc(c),room.sheets,load,room.events,coffeeTrainingId);
 g.look={look:c.look,equip:Qs(c),promotion:c.promotion};
 g.perksLeft=g.perksMax={reroll:0,reroll_card:0,banish:0,banish_up:0,focus:0};
 g.charExp=new Iw(c);g.gainExp=()=>{};g.god=true;g.spawnHold=true;
 const pct=Number.isFinite(target.dummyReduction)?Math.max(0,Math.min(100,target.dummyReduction)):parseFloat(gauntletReductionLabel);
 const reduction=Math.round(pct*1e6);
 const {worldBoss}=target;
 g.trainingDamage={recentDamage:0,recentHits:[],peak:0,custom,worldBoss,reduction:worldBoss?99990000:custom?reduction:0};
 // Share world targeting, movement, elements and perks without tower timers,
 // scoring, rewards, or a live boss AI.
 if(worldBoss)g.towerRun={world:true,worldB:custom,pool:[worldBoss],mode:"hunt"};
 if(custom)gauntletApply(g,c.id);
 g.recomputeStats();g.hp=runeHpCap(g);
 coffeePlaceTargets(g,"poring",true);
 const e=g.enemies.find(x=>x.coffeeDummy);
 if(worldBoss)survivorMvpDummy(g,e,worldBoss);
 else{
   const {customDummy,dummyReduction,meal,power,life,testSeconds,...defense}=target;
   survivorConfigureDummy(e,defense);
   if(custom)e.def.name="自創木樁";
 }
 survivorAttachPost(e);
 survivorTrackSecond(g,g.trainingDamage,()=>true);
 room.uiPeak=room.uiPeakNext=0;
 room.peak.textContent="最高 DPS 0";
 g.rebuildGrid();
 if(room.dps){
   room.dps.hover=null;
   room.dps.game=g;
   room.dps.list.replaceChildren();
   room.dps.apply();
 }
 const m=e.survivorDummyRecord,perk=g.survivorCustomPerks;
 const label=worldBoss?"世界首領 "+(custom?"B":"A")+" 木樁 ∞":custom?"自創木樁 ∞":"木樁 ∞";
 const name=worldBoss?d(e.def.name)+" Lv."+m.Level:"";
 const reductionText=custom||worldBoss?"減傷 "+(g.trainingDamage.reduction/1e6)+"%":"";
 room.info.textContent=[label,name,reductionText,worldBoss?"MVP":survivorDummyClasses[m.Class],
   survivorDummyTraits(m),survivorDummyDefense(m),
   perk?"自動轉屬"+(perk.autoElement?"開啟":"關閉")+" · 獨延減免 "+perk.level+"%":""].filter(Boolean).join(" · ");
 if(!worldBoss)survivorDummyApplySupplies(room,target);
 else if(target.worldEntry)survivorDummyEntry(room,target.worldEntry);
 if(room.progress&&typeof survivorReportTrainingStart==="function"){
  survivorReportTrainingStart(room);
  if(room.hud?.isConnected)room.paused=false;
 }else if(target.testSeconds&&typeof survivorReportTimer==="function")survivorReportTimer(g,target.testSeconds);
}
async function coffeeEnterTraining(c,target){
 if(coffeeTraining)return;
 const room=coffeeTraining={id:c.id,original:structuredClone(c),rewardSettings:{},speed:1,paused:true,events:{onBosses(){},onAnnounce(){},onLoot(){},onDrop(){},onGameOver(){},onLevelUp(){},onChest(){},onRoulette(){}}};
 const exit=room.exit=async()=>{
   if(coffeeTraining!==room)return;
   room.paused=true;
   if(room.progress&&typeof survivorReportRemember==="function")survivorReportRemember(room);
   if(room.tick)Es.ticker.remove(room.tick);
   if(room.escape)document.removeEventListener("keydown",room.escape,true);
   if(room.dps){room.dps.btn.onclick=null;room.dps.destroy();room.dps=null;}
   if(room.hud){
     for(const control of room.hud.querySelectorAll("button,input")){
       control.onclick=null;control.onchange=null;
     }
     room.hud.remove();
     room.hud.replaceChildren();
   }
   room.hud=room.info=room.tick=room.escape=room.progress=null;
   document.querySelector(".solo-berserk-notice")?.remove();
   room.game?.destroy();
   room.game=null;room.sheets=null;room.original=null;
   coffeeTraining=null;
   survivorPostTexture?.destroy(true);survivorPostTexture=null;
   ve("loading");survivorCloseMonsterInfo();
   await os(room.id);
 };
 try{
   document.querySelector("#loading .loading-text").textContent="進入傷害測試區…";gt("loading");
   Ws();Gt.hide();prepareTrainingAssets(re,Hf,survivorCompactArena);
   const pet=Zn(c);
   [room.sheets]=await Promise.all([Ta(Cn(c),c.look,Qs(c)),re.loadMap(survivorCompactArena),
     re.loadSheets([...new Set([...eW(coffeeTrainingScript()),"fx_angelwing","fx_angelfeather",...(pet?[Wo(oo(pet))]:[])])]),
     survivorPreloadCombatEffects(yg(room.original)),
     // The room can switch areas without another loading screen.
     survivorCanTrainCustom(room.original)&&survivorPreloadCombatEffects(yg(room.original,undefined,true))]);
   const hud=room.hud=document.createElement("section");hud.id="dummy-hud";
   hud.style.cssText="position:fixed;z-index:500;top:max(8px,env(safe-area-inset-top));left:50%;transform:translateX(-50%);background:#f4f8fff2;color:#19305b;padding:10px 12px;border-radius:12px;border:1px solid #7699db;box-shadow:0 5px 22px #031b4844;width:min(440px,94vw);box-sizing:border-box;text-align:center;font:13px/1.55 system-ui;max-height:40dvh;overflow:auto;font-variant-numeric:tabular-nums";
   room.info=coffeeElement("div");
   const controls=coffeeElement("div");controls.style.cssText="display:flex;justify-content:center;gap:6px;margin-top:5px;flex-wrap:wrap";
   controls.append(coffeeButton("設定木樁",()=>survivorDummyDialog(c,room)),coffeeButton("重測",()=>survivorDummyStart(room,room.target)),coffeeButton("離開",exit));
   room.peak=coffeeElement("strong");
   room.peak.style.cssText="color:#144d9c;font-size:16px";
   if(typeof survivorReportOpen==="function"){
     room.progress=coffeeElement("div");
     room.progress.style.cssText="font-size:14px;font-weight:600;color:#244a73";
     controls.prepend(coffeeButton("查看戰報",()=>survivorReportOpen(room.game,room)));
   }
   room.crow=coffeeElement("div");
   hud.append(room.info,room.peak,controls,room.crow);
   if(room.progress)room.peak.after(room.progress);
   survivorDummyStart(room,target);
   // Reuse the battle damage window without mounting the expedition save HUD.
   const dps=room.dps=new gR(room.game);
   dps.open=true;dps.apply();
   dps.btn.style.cssText="position:static;display:inline-block";
   dps.panel.dataset.training="true";
   const style=document.createElement("style");
   style.textContent=`
     #dps[data-training]{position:fixed;right:10px;top:10px;z-index:499;max-height:calc(100dvh - 20px);max-width:90vw}
     #dps[data-training]:not(.hidden){display:block}
     @media(max-width:960px){#dps[data-training]{top:auto;bottom:8px;max-height:34dvh}}
   `;
   controls.prepend(dps.btn);
   hud.append(style);
   document.body.append(dps.panel);
   await room.game.world3d.whenReady();
   document.body.append(hud);room.paused=false;ve("loading");
   survivorBerserkNotice(room.game,document.body);
   room.escape=e=>{if(e.key==="Escape"&&(!room.paused||room.completed&&!document.querySelector("dialog[open]"))){e.preventDefault();e.stopImmediatePropagation();void exit()}};
   document.addEventListener("keydown",room.escape,true);
   room.tick=ticker=>{
     const g=room.game;if(coffeeTraining!==room||room.paused||!g)return;
     if(g.world3d.loading)return;
     survivorForeground(g,ticker.deltaMS*room.speed/1000);
     survivorPeakFeedback(room.peak,g.trainingDamage.peak,room);
     room.dps.update();
     g.renderWorld();
     if(room.progress)survivorReportTrainingUpdate(room);
   };
   Es.ticker.add(room.tick);
   if(target.worldBoss)survivorDummyWorldSetup(room);
 }catch(error){console.error('Practice failed',error);await exit();qe("無法進入傷害測試區",cW(error.message),[{label:"確定",primary:true}])}
}
