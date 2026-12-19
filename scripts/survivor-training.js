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
const survivorDummyElements={Neutral:"無",Water:"水",Earth:"地",Fire:"火",Wind:"風",Poison:"毒",Holy:"聖",Dark:"暗",Ghost:"念",Undead:"不死"};
function survivorDummyDialog(c,room){
 if(document.getElementById("dummy-settings"))return;
 if(room){room.paused=true;room.game.releaseKeys()}
 const panel=document.createElement("dialog");
 panel.id="dummy-settings";panel.lang="zh-Hant";
 panel.style.cssText="width:min(360px,92vw);max-height:88dvh;overflow:auto;padding:18px;border:2px solid #89a8df;background:#f5f8ff;color:#19305b;border-radius:16px;box-shadow:0 12px 55px #071d4777;font:15px/1.5 system-ui";
 panel.innerHTML='<form style="display:grid;gap:12px"><strong style="font-size:19px;color:#214f9c">傷害測試區</strong><div>固定木樁 · 無限 HP · 不消耗道具</div><div class="dummy-grid" style="display:grid;grid-template-columns:1fr 1fr;gap:10px"></div><small>沿用角色裝備與技能。套用設定會重新開始測試，不計入關卡獎勵。</small><div style="display:flex;gap:8px;justify-content:flex-end"><button type="button" class="ro-btn">取消</button><button type="submit" class="ro-btn primary">開始測試</button></div></form>';
 const form=panel.querySelector("form"),grid=panel.querySelector(".dummy-grid");
 const prior=room?.target??{};
 for(const [key,name,options] of [["Element","防禦屬性",survivorDummyElements],["ElementLevel","屬性等級",{1:"Lv.1",2:"Lv.2",3:"Lv.3",4:"Lv.4"}],["Defense","物理防禦 DEF"],["MagicDefense","魔法防禦 MDEF"],["Res","物理抗性 RES"],["Mres","魔法抗性 MRES"]]){
   const label=document.createElement("label"),input=document.createElement(options?"select":"input");
   label.style.minWidth="0";input.name=key;
   input.style.cssText="display:block;width:100%;min-width:0;box-sizing:border-box;border:1px solid #99afe0;background:white;color:#19305b;border-radius:7px;padding:7px;font:16px system-ui";
   if(options)for(const [value,title] of Object.entries(options))input.add(new Option(title,value));
   else Object.assign(input,{type:"number",required:true,min:"0",max:"99999",step:"1",inputMode:"numeric"});
   input.value=String(prior[key]??(options?Object.keys(options)[0]:0));
   label.append(name,input);grid.append(label);
 }
 const close=()=>{
   panel.oncancel=form.onsubmit=form.querySelector("button").onclick=null;
   panel.close();panel.remove();panel.replaceChildren();
   if(room)room.paused=false;
 };
 panel.oncancel=e=>{e.preventDefault();close()};
 form.querySelector("button").onclick=close;
 form.onsubmit=e=>{
   e.preventDefault();
   const cfg=Object.fromEntries([...new FormData(form)].map(([k,v])=>[k,k==="Element"?v:Number(v)]));
   close();
   if(room){survivorDummyStart(room,cfg);return}
   ve("stages");void coffeeEnterTraining(c,cfg);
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
function survivorDummyStart(room,target){
 room.game?.destroy();
 room.target=target;
 const c=structuredClone(room.original),load=yg(c);
 load.survivorCompactArena=true;
 const g=room.game=new Is(Es,Oc(c),room.sheets,load,room.events,coffeeTrainingId);
 g.look={look:c.look,equip:Qs(c),promotion:c.promotion};
 g.perksLeft=g.perksMax={reroll:0,reroll_card:0,banish:0,banish_up:0,focus:0};
 g.charExp=new Iw(c);g.gainExp=()=>{};g.god=true;g.spawnHold=true;
 g.recomputeStats();g.hp=g.stats.maxHp;
 coffeePlaceTargets(g,"poring",true);
 const e=g.enemies.find(x=>x.coffeeDummy);
 const base=survivorOriginalMonster(e);
 if(!base)throw Error("無法讀取木樁資料");
 e.survivorDummyRecord={...base,...target,Id:0,Vit:0,Int:0,Agi:0,Luk:0,Level:1,BaseExp:0,JobExp:0,Drops:[],Race:"Formless",Size:"Medium"};
 e.def={...e.def,name:"無限木樁"};
 survivorAttachPost(e);
 // Retain the last successful hit independently of the immortal HP getter.
 e.survivorDummyHits=0;
 Object.defineProperty(e,"hp",{configurable:true,get:()=>e.maxHp,set:value=>{if(value<e.maxHp)e.survivorDummyHits++}});
 g.rebuildGrid();
 room.nextRead=0;
 room.info.textContent="木樁 ∞ · "+survivorDummyElements[target.Element]+" Lv."+target.ElementLevel+" · DEF "+target.Defense+" / MDEF "+target.MagicDefense+" · RES "+target.Res+" / MRES "+target.Mres;
 room.meter.textContent="總傷害 0　DPS 0";
 room.parts.textContent="";
}
async function coffeeEnterTraining(c,target){
 if(coffeeTraining)return;
 const room=coffeeTraining={id:c.id,original:structuredClone(c),rewardSettings:{},speed:1,paused:true,events:{onBosses(){},onAnnounce(){},onLoot(){},onDrop(){},onGameOver(){},onLevelUp(){},onChest(){},onRoulette(){}}};
 const exit=async()=>{
   if(coffeeTraining!==room)return;
   room.paused=true;
   if(room.tick)Es.ticker.remove(room.tick);
   if(room.escape)document.removeEventListener("keydown",room.escape,true);
   if(room.hud){
     for(const control of room.hud.querySelectorAll("button,input")){
       control.onclick=null;control.onchange=null;
     }
     room.hud.remove();
     room.hud.replaceChildren();
   }
   room.hud=room.info=room.meter=room.parts=room.tick=room.escape=null;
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
   room.info=coffeeElement("div");room.meter=coffeeElement("strong");room.meter.style.fontSize="17px";
   const controls=coffeeElement("div");controls.style.cssText="display:flex;justify-content:center;gap:6px;margin-top:5px;flex-wrap:wrap";
   const details=coffeeElement("details");room.parts=coffeeElement("div");details.append(coffeeElement("summary","技能傷害明細"),room.parts);
   controls.append(coffeeButton("設定木樁",()=>survivorDummyDialog(c,room)),coffeeButton("重測",()=>survivorDummyStart(room,room.target)),coffeeButton("離開",exit));
   const full=document.createElement("input"),label=document.createElement("label");
   full.type="checkbox";label.append(full," 完整數字");
   full.onchange=()=>{room.nextRead=0};
   hud.append(room.info,room.meter,controls,label,details);
   survivorDummyStart(room,target);
   await room.game.world3d.whenReady();
   document.body.append(hud);room.paused=false;ve("loading");
   survivorBerserkNotice(room.game,document.body);
   room.escape=e=>{if(e.key==="Escape"&&!room.paused){e.preventDefault();e.stopImmediatePropagation();void exit()}};
   document.addEventListener("keydown",room.escape,true);
   room.tick=ticker=>{
     const g=room.game;if(coffeeTraining!==room||room.paused||!g)return;
     if(g.world3d.loading)return;
     survivorForeground(g,ticker.deltaMS/1000);
     g.renderWorld();
     if(g.time<room.nextRead)return;
     room.nextRead=g.time+.1;
     let total=0;const rows=[];
     for(const [src,parts] of g.dmgLog){
       const n=[...parts.values()].reduce((a,b)=>a+b,0);total+=n;
       rows.push([src===g.basicAttack?"普通攻擊":survivorRenewal[src]?.name??we[src]?.name??src,n]);
     }
     const fmt=n=>!full.checked?survivorCompactDamage(n,true):Math.round(n).toLocaleString("zh-TW");
     room.meter.textContent=g.time.toFixed(1)+" 秒　總傷害 "+fmt(total)+"　DPS "+fmt(total/Math.max(.01,g.time));
     if(details.open){
       rows.sort((a,b)=>b[1]-a[1]);
       for(const [i,[name,n]] of rows.entries()){
         const text=name+"　"+fmt(n),row=room.parts.children[i];
         if(!row)room.parts.append(coffeeElement("div",text));
         else if(row.textContent!==text)row.textContent=text;
       }
       while(room.parts.childElementCount>rows.length)room.parts.lastElementChild.remove();
     }
   };
   Es.ticker.add(room.tick);
 }catch(error){console.error('Practice failed',error);await exit();qe("無法進入傷害測試區",cW(error.message),[{label:"確定",primary:true}])}
}
