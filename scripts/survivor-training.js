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
function survivorCanTrainCustom(c){
 return c?.newPayonEnabled===true&&c.level>=285;
}
function survivorDummyDialog(c,room,custom=false){
 if(document.getElementById("dummy-settings"))return;
 if(room){room.paused=true;room.game.releaseKeys()}
 const panel=document.createElement("dialog");
 panel.id="dummy-settings";panel.lang="zh-Hant";
 panel.style.cssText="box-sizing:border-box;width:min(390px,94vw);max-height:88dvh;overflow:auto;padding:18px;border:2px solid #89a8df;background:#f5f8ff;color:#19305b;border-radius:16px;box-shadow:0 12px 55px #071d4777;font:15px/1.5 system-ui";
 panel.innerHTML='<form style="display:grid;gap:12px"><strong style="font-size:19px;color:#214f9c">傷害測試區</strong><div>固定木樁 · 無限 HP · 不消耗道具</div><div class="dummy-grid" style="display:grid;grid-template-columns:1fr 1fr;gap:10px"></div><small>與世界王相同，逐次命中記錄最近 1 秒的最高總傷害。套用設定會重新開始測試，不計入關卡獎勵。</small><div style="display:flex;gap:8px;justify-content:flex-end"><button type="button" class="ro-btn">取消</button><button type="submit" class="ro-btn primary">開始測試</button></div></form>';
 const form=panel.querySelector("form"),grid=panel.querySelector(".dummy-grid");
 const cancel=form.querySelector("button");
 const prior={Size:"Medium",...room?.game?.enemies?.find(e=>e.coffeeDummy)?.survivorDummyRecord,...room?.target};
 const weekly=document.createElement("button"),status=document.createElement("small");
 weekly.type="button";weekly.className="ro-btn";weekly.id="dummy-weekly";
 weekly.textContent="世界首領 99.99%";
 status.setAttribute("role","status");
 status.textContent="載入本週 MVP 完整資料與入場設定。";
 grid.before(weekly,status);
 let toggle;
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
   toggle.onchange=()=>{
     group.hidden=rate.disabled=!toggle.checked;
     status.textContent=toggle.checked?"載入本週世界首領 B 與入場設定，套用角色的勳章強化。":"載入本週世界首領 A 與入場設定。";
   };
   toggle.onchange();
   weekly.before(label);
   grid.before(group);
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
 const close=()=>{
   panel.oncancel=form.onsubmit=cancel.onclick=null;
   panel.close();panel.remove();panel.replaceChildren();
   if(room)room.paused=false;
 };
 panel.oncancel=e=>{e.preventDefault();close()};
 cancel.onclick=close;
 const start=cfg=>{
   close();
   if(room){survivorDummyStart(room,cfg);if(cfg.worldBoss)survivorDummyWorldSetup(room);return}
   ve("stages");void coffeeEnterTraining(c,cfg);
 };
 weekly.onclick=async()=>{
   if(weekly.disabled)return;
   const client=towerClient(),worldB=!!toggle?.checked;
   if(!client){status.textContent="請先登入才能讀取本週首領。";return}
   weekly.disabled=true;
   if(toggle)toggle.disabled=true;
   status.textContent="讀取本週首領…";
   try{
     if(worldB&&!await customAuthorize(c.id)){
       status.textContent="請確認登入狀態與自創模式權限。";return;
     }
     if(!panel.open)return;
     const board=await client.towerBoard(worldB?"worldB":"world");
     if(!panel.open)return;
     if(!towerPool().includes(board.boss)||!survivorMonsterCatalog[survivorMonsterMapping[board.boss]]||!Xe[board.boss])throw Error();
     start({worldBoss:board.boss,customDummy:Number(worldB),dummyReduction:99.99});
   }catch{
     status.textContent="無法載入本週首領，請重試或使用手動設定。";
   }finally{
     weekly.disabled=false;
     if(toggle)toggle.disabled=false;
   }
 };
 form.onsubmit=e=>{
   e.preventDefault();
   if(weekly.disabled)return;
   start(Object.fromEntries([...new FormData(form)].map(([k,v])=>[k,["Element","Size","Race","Class"].includes(k)?v:Number(v)])));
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
function survivorWeeklyDummy(g,e,id){
 // Keep the wooden post and skip enemy AI, but resolve every hit against the
 // same monster record, identity and HP scale as an actual weekly spawn.
 const mob=survivorMonsterCatalog[survivorMonsterMapping[id]];
 e.survivorDummyRecord=structuredClone(mob);
 e.def={...Xe[id],id,boss:"mvp"};
 e.maxHp=Math.max(1,Math.round(mob.Hp*g.mobHp));
 Object.defineProperty(e,"hp",{configurable:true,get:()=>e.maxHp,set(){}});
 g.bosses=[e];g.towerRun.boss=e;
}
function survivorDummyEntry(room,entry,restored=false){
 const g=room.game;
 room.target.worldEntry=entry;
 room.speed=entry.worldSpeed;g.towerRun.mode=entry.worldMode;
 g.survivorManualCrow={...entry.worldCrow};
 if(!restored)survivorRestoreAttackElements(g,entry);
 // Check affordability and stock on a private copy. Never persist a practice debit.
 const {meal,used,usedLife}=towerSupplies(structuredClone(Pt()),entry.meal,entry.power,entry.life);
 if(meal){
   g.loadout.applyStats=yg(room.original,meal).applyStats;
   g.loadout.survivorMeal=meal.value;
 }else if(entry.meal)survivorMealWarning();
 if(used||usedLife)g.capsuleBuffs={power:used,life:usedLife};
 g.recomputeStats();g.hp=runeHpCap(g);
 if(room.crow)survivorBindCrowControls(g,()=>room.game===g&&!room.paused,
   (key,manual)=>{entry.worldCrow[key]=manual},room.crow);
 room.paused=false;
}
function survivorDummyWorldSetup(room){
 room.paused=true;
 worldSetup(room.game,room.original,(_items,_power,_auto,_life,entry)=>survivorDummyEntry(room,entry,true),room.exit,room);
}
function survivorDummyStart(room,target){
 room.game?.destroy();
 room.target=target;
 room.speed=1;
 if(room.crow){room.crow.replaceChildren();room.crow.hidden=true}
 const c=structuredClone(room.original),load=yg(c);
 load.survivorCompactArena=true;
 const g=room.game=new Is(Es,Oc(c),room.sheets,load,room.events,coffeeTrainingId);
 g.look={look:c.look,equip:Qs(c),promotion:c.promotion};
 g.perksLeft=g.perksMax={reroll:0,reroll_card:0,banish:0,banish_up:0,focus:0};
 g.charExp=new Iw(c);g.gainExp=()=>{};g.god=true;g.spawnHold=true;
 const custom=target.customDummy===1&&survivorCanTrainCustom(c);
 const pct=Number.isFinite(target.dummyReduction)?Math.max(0,Math.min(100,target.dummyReduction)):parseFloat(gauntletReductionLabel);
 const reduction=Math.round(pct*1e6);
 const worldBoss=target.worldBoss;
 g.trainingDamage={recentDamage:0,recentHits:[],peak:0,custom,worldBoss,reduction:worldBoss?99990000:custom?reduction:0};
 // Share world targeting, movement, elements and perks without tower timers,
 // scoring, rewards, or a live boss AI.
 if(worldBoss)g.towerRun={world:true,worldB:custom,pool:[worldBoss],mode:"hunt"};
 if(custom)gauntletApply(g,c.id);
 g.recomputeStats();g.hp=runeHpCap(g);
 coffeePlaceTargets(g,"poring",true);
 const e=g.enemies.find(x=>x.coffeeDummy);
 if(worldBoss)survivorWeeklyDummy(g,e,worldBoss);
 else{
   const {customDummy,dummyReduction,...defense}=target;
   survivorConfigureDummy(e,defense);
   if(custom)e.def.name="自創木樁";
 }
 survivorAttachPost(e);
 survivorTrackSecond(g,g.trainingDamage,()=>true);
 room.peak.textContent="最高 DPS 0";
 g.rebuildGrid();
 if(room.dps){
   room.dps.hover=null;
   room.dps.game=g;
   room.dps.list.replaceChildren();
   room.dps.apply();
 }
 const m=e.survivorDummyRecord,perk=g.survivorCustomPerks;
 const label=worldBoss?"世界首領 "+(custom?"B":"A")+" 木樁 ∞ · "+d(Xe[worldBoss].name)+" Lv."+m.Level:custom?"自創木樁 ∞":"木樁 ∞";
 room.info.textContent=label+((custom||worldBoss)?" · 減傷 "+(g.trainingDamage.reduction/1e6)+"%":"")+" · "+
   (worldBoss?"MVP":survivorDummyClasses[m.Class])+" · "+survivorDummyElements[m.Element]+" Lv."+m.ElementLevel+" · "+
   survivorDummySizes[m.Size]+" · "+(survivorBossRaces[m.Race]??m.Race)+"種族 · DEF "+m.Defense+" / MDEF "+m.MagicDefense+
   " · RES "+(m.Res??0)+" / MRES "+(m.Mres??0)+(perk?" · 自動轉屬"+(perk.autoElement?"開啟":"關閉")+" · 獨延減免 "+perk.level+"%":"");
 if(worldBoss&&target.worldEntry)survivorDummyEntry(room,target.worldEntry);

}
async function coffeeEnterTraining(c,target){
 if(coffeeTraining)return;
 const room=coffeeTraining={id:c.id,original:structuredClone(c),rewardSettings:{},speed:1,paused:true,events:{onBosses(){},onAnnounce(){},onLoot(){},onDrop(){},onGameOver(){},onLevelUp(){},onChest(){},onRoulette(){}}};
 const exit=room.exit=async()=>{
   if(coffeeTraining!==room)return;
   room.paused=true;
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
   room.hud=room.info=room.tick=room.escape=null;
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
     survivorPreloadCombatEffects(yg(room.original))]);
   const hud=room.hud=document.createElement("section");hud.id="dummy-hud";
   hud.style.cssText="position:fixed;z-index:500;top:max(8px,env(safe-area-inset-top));left:50%;transform:translateX(-50%);background:#f4f8fff2;color:#19305b;padding:10px 12px;border-radius:12px;border:1px solid #7699db;box-shadow:0 5px 22px #031b4844;width:min(440px,94vw);box-sizing:border-box;text-align:center;font:13px/1.55 system-ui;max-height:40dvh;overflow:auto;font-variant-numeric:tabular-nums";
   room.info=coffeeElement("div");
   const controls=coffeeElement("div");controls.style.cssText="display:flex;justify-content:center;gap:6px;margin-top:5px;flex-wrap:wrap";
   controls.append(coffeeButton("設定木樁",()=>survivorDummyDialog(c,room)),coffeeButton("重測",()=>survivorDummyStart(room,room.target)),coffeeButton("離開",exit));
   room.peak=coffeeElement("strong");
   room.peak.style.cssText="color:#144d9c;font-size:16px";
   room.crow=coffeeElement("div");
   hud.append(room.info,room.peak,controls,room.crow);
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
   room.escape=e=>{if(e.key==="Escape"&&!room.paused){e.preventDefault();e.stopImmediatePropagation();void exit()}};
   document.addEventListener("keydown",room.escape,true);
   room.tick=ticker=>{
     const g=room.game;if(coffeeTraining!==room||room.paused||!g)return;
     if(g.world3d.loading)return;
     survivorForeground(g,ticker.deltaMS*room.speed/1000);
     const score="最高 DPS "+Math.floor(g.trainingDamage.peak).toLocaleString("zh-TW");
     if(room.peak.textContent!==score)room.peak.textContent=score;
     room.dps.update();
     g.renderWorld();
   };
   Es.ticker.add(room.tick);
   if(target.worldBoss)survivorDummyWorldSetup(room);
 }catch(error){console.error('Practice failed',error);await exit();qe("無法進入傷害測試區",cW(error.message),[{label:"確定",primary:true}])}
}
