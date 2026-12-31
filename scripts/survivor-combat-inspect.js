// Read-only, live battle inspection. Keep a bounded transcript of scalar values,
// never cards, combatants, target objects, RNG state, or account data.
const survivorInspectHistory=new WeakMap();
const survivorInspectLimit=120;
const survivorInspectAspects={dmg:"傷害",count:"數量",targets:"目標數",area:"範圍",reach:"射程",cd:"延遲減免",cast:"詠唱",duration:"持續時間",speed:"速度",new:"新技能"};
function survivorInspectName(id){
 if(id==="homunculus")return "生命體 S";
 if(/^card\d+$/.test(id)&&typeof jt==="function")return jt(Number(id.slice(4)));
 return we[id]?.name||survivorRenewal[id]?.name||Rs[id]?.name||({sealedHaste:"封印卡片",gear_assumptio:"裝備觸發聖母之祈福",costume_angel_magic:"天使魔法",hiding:"隱匿",union:"太陽與月亮與星星的融合"})[id]||id;
}
function survivorInspectTrace(g,hand,kind,rules){
 // The selectors also run in isolated previews and simulations.
 if(typeof W==="undefined"||W!==g||g.offlineRandom)return null;
 return {kind,hand,rules,rejected:new Map()};
}
function survivorInspectAppend(g,kind,chosen,why,other=[]){
 let list=survivorInspectHistory.get(g);
 if(!list)survivorInspectHistory.set(g,list=[]);
 list.push({kind,level:g.level,time:g.time,chosen,why,other});
 if(list.length>survivorInspectLimit)list.shift();
}
function survivorInspectDecision(g,log,chosen){
 const chest=log.kind==="寶箱",job=g.survivorCardJob??g.classDef.id;
 const priority=soloPriority(survivorUi.preferences,job,chest?"chest":"skill");
 const key=c=>chest?c.item:survivorPriorityId(c.id,g);
 const aspects=c=>c.isNew?["new"]:c.upgrade?(c.upgrade.parts??[c.upgrade]).map(p=>p.aspect):[];
 const name=c=>{
  if(chest)return Rs[c.item]?.name||c.item;
  const suffix=aspects(c).map(k=>k==="cd"&&c.id===g.basicAttack?"攻速":survivorInspectAspects[k]||k).join("＋");
  return survivorInspectName(c.id)+(suffix?" · "+suffix:"");
 };
 const reason=[];
 if(log.redraw)reason.push("原選項皆不符，已重抽");
 if(chosen){
  const id=key(chosen),rule=log.rules[id],i=priority.indexOf(id);
  if(rule?.star)reason.push("星標優先");
  if(i>=0)reason.push("順位 "+(i+1));
  const rank=(rule?.aspects??log.order)?.findIndex(k=>aspects(chosen).includes(k))??-1;
  if(rank>=0&&!log.automatic)reason.push("強化順位 "+(rank+1));
  if(log.automatic||!reason.length)reason.push("系統自動選擇");
 }else reason.push("沒有可選項目");
 const alternatives=[];
 for(const c of log.redraw?[...log.hand,...log.redraw]:log.hand){
  if(c===chosen)continue;
  const why=log.rejected.get(c)||(log.automatic?"系統另選":chosen&&key(c)===key(chosen)?"同技能的其他強化":
    chosen&&log.rules[key(chosen)]?.star&&!log.rules[key(c)]?.star?"星標優先":"其他選項優先");
  alternatives.push(name(c)+" · "+why);
 }
 survivorInspectAppend(g,log.kind,chosen?name(chosen):null,reason.join("、"),alternatives);
}
function survivorInspectDeity(g,skill,skills){
 const prefs=survivorUi.preferences,job=g.survivorCardJob??g.classDef.id,id=survivorPriorityId(skill,g);
 const n=soloPriority(prefs,job).indexOf(id),star=soloRules(prefs,job)[id]?.star;
 survivorInspectAppend(g,"技能指定",survivorInspectName(skill),star?"星標優先":n>=0?"順位 "+(n+1):
  g.focused.has(skill)?"已專注的技能":"第一個可用技能",skills.filter(x=>x!==skill).map(survivorInspectName));
}

// The live channel combines ASPD and post-cast delay using max(). Remember
// the delay boundary only. The original readyAt values remain authoritative.
const survivorInspectDelays=new WeakMap();
function survivorInspectRecovery(g,id,delay){
 let clocks=survivorInspectDelays.get(g);
 if(!clocks)survivorInspectDelays.set(g,clocks={});
 clocks[survivorUsesSupportChannel(id)?"support":"attack"]=g.time+delay;
}
function survivorInspectSeconds(n){
 return (n<1?n.toFixed(2):n.toFixed(1))+" 秒";
}
function survivorInspectNearest(g){
 let nearest=Infinity;
 for(const e of g.enemies??[]){
  if(e.dead||e.removed||e.hp<=0||e.hiddenUntil>g.time)continue;
  nearest=Math.min(nearest,Math.hypot(e.x-g.player.x,e.y-g.player.y));
 }
 return nearest;
}
function survivorInspectCondition(g,id){
 const s=survivorRenewal[id],k=s?.key;
 if(g.survivorManualCrow?.[k]&&!(g.crowOrders?.[k]>g.time)||k==="NC_SELFDESTRUCTION"&&!(g.manualDestructUntil>g.time))return "等待手動指令";
 if(s?.coins&&(g.survivorCoins??0)<s.coins)return "硬幣不足";
 if(s?.weaponTypes&&!s.weaponTypes.includes(g.stats.ext?.renewalLoadout?.weaponType??"Fist"))return "目前武器不符";
 if(k==="RL_QD_SHOT"&&!(g.quickDraw?.until>g.time))return "等待快槍觸發";
 if(k==="WS_CARTTERMINATION"&&!g.stats.ext?.upper?.wsBoost)return "需要手推車加速";
 if(k==="EM_ELEMENTAL_BUSTER"&&!g.survivorElementalSpirit?.startsWith("high_"))return "需要高階精靈";
 if(k==="IG_GUARDIAN_SHIELD"&&!(g.survivorRenewalBuffs?.get("ro_ig_guard_stance")?.until>g.time))return "需要防禦架式";
 if(k==="GC_POISONINGWEAPON"&&!g.loadout?.survivorConsumables?.poison)return "未選擇新毒";
 if(k==="SHC_POTENT_VENOM"&&!g.stats.ext?.edpRank)return "需致命塗毒生效";
 if(k==="SO_SPELLFIST"&&!survivorSpellFistBolts.some(key=>survivorSpellFistRank(g,key)>0))return "需學習元素箭";
 if((k==="MT_RUSH_STRIKE"||k==="MT_POWERFUL_SWING")&&g.survivorMado==="on")return "需解除魔導機甲";
 if(s?.mado&&g.survivorMado!=="on"&&!["NC_ACCELERATION","NC_HOVERING","NC_SHAPESHIFT","NC_NEUTRALBARRIER"].includes(k))return "需啟用魔導機甲";
 if((survivorAutoHealingIds.has(id)||["NC_REPAIR","AB_HIGHNESSHEAL","AB_CHEAL","CD_REPARATIO","CD_DILECTIO_HEAL","SU_TUNABELLY","SH_KI_SUL_WATER_SPRAYING"].includes(k))&&
    !survivorNeedsHealing(g))return "等待 HP 低於 70%";
 if(k==="AB_PRAEFATIO"&&g.survivorKyrie?.hp>0&&g.survivorKyrie.until>g.time)return "護盾還在生效";
}
function survivorInspectSkill(g,w,nearest,casting){
 const id=w.id,basic=id===g.basicAttack,support=survivorUsesSupportChannel(id);
 const channel=support?"support":"attack",ruleKey=basic?"basic":id,rule=g.loadout?.survivorCastRules?.[ruleKey];
 const title=basic?"普攻":survivorInspectName(id),tag=support?"輔助":basic?"普攻":"攻擊";
 const row=(state,status,extra="")=>({title,tag,state,status,extra:[rule?.priority&&"順位 "+rule.priority,extra].filter(Boolean).join(" · ")});
 if(g.survivorPermanentSkills?.has(id)&&!w.casting&&!doramSupportNeeded(g,id)){
  return row("buff",survivorInspectCondition(g,id)||"入場增益","常駐效果請看增益頁");
 }
 if(w.casting?.left>0)return row("cast","詠唱中",survivorInspectSeconds(w.casting.left));
 const waits=[];
 const wait=(label,t)=>{if(t>1e-9)waits.push([label,t])};
 if(!w.waiting&&!w.casting)wait(basic?"普攻間隔":"獨立延遲",w.timer);
 if(rule?.interval)wait("最短間隔",(g.survivorLastCast?.[ruleKey]??-Infinity)+rule.interval-g.time);
 const ready=support?g.survivorSupportReadyAt:g.survivorAttackReadyAt;
 const shared=(ready??0)-g.time,end=survivorInspectDelays.get(g)?.[channel];
 if(shared>1e-9){
  const action=support?"輔助間隔":"攻擊間隔";
  if(end===undefined)wait("共用間隔",shared);
  else{
   wait("共通延遲",Math.min(shared,end-g.time));
   if(end+1e-9<ready&&!(basic&&!w.waiting&&Math.abs(w.timer-shared)<.001))wait(action,shared);
  }
 }
 if(casting&&casting!==w)wait("等待"+survivorInspectName(casting.id)+"詠唱",casting.casting?.left);
 waits.sort((a,b)=>b[1]-a[1]);
 const blocker=survivorBerserkBlocks(g,id)?"狂怒中":!survivorBladeStopAllows(g,id)?"白刃戰限制":
   !survivorSteelBodyAllows(g,id)?"金剛不壞限制":renewalPlayerStatusBlocks(g,basic?"basic":"skill")?
    g.survivorPlayerStatuses?.silence>g.time&&!basic?"沉默中":"行動受限":null;
 const text=waits.map(([label,sec])=>label+" "+survivorInspectSeconds(sec));
 if(blocker)return row("blocked",blocker,text.join("、"));
 if(text.length)return row("wait",text[0],text.slice(1).join("、"));
 const reason=survivorInspectCondition(g,id);
 if(reason)return row("blocked",reason);
 if(survivorBuffBlocksRefresh(g,id)&&!survivorAttackCard(id))return row("buff","效果生效中");
 // Never call aim, fire, enemy selection or readiness routines that can spend a proc.
 // A failed attempt leaves an idle timer, which is not a skill cooldown.
 if(!support&&(basic||survivorAttackCard(id))){
  if(nearest===Infinity)return row("idle","等待目標");
  if(w.waiting&&typeof w.reach==="function"&&(basic||survivorRenewal[id]?.target==="Attack")){
   const range=w.reach(g);
   if(range>0&&nearest>range)return row("blocked","目標超出射程","最近 "+(nearest/32).toFixed(1)+" 格 · 射程 "+(range/32).toFixed(1)+" 格");
  }
 }
 if(w.waiting)return row("idle","等待施放條件","上次未找到合適目標或條件未滿足");
 return row("ready","就緒","依施放順序判定目標與條件");
}
function survivorInspectSkills(g){
 const weapons=g.weapons??[],nearest=survivorInspectNearest(g),casting=weapons.filter(w=>w.casting);
 const a=casting.find(w=>!survivorUsesSupportChannel(w.id)),b=casting.find(w=>survivorUsesSupportChannel(w.id));
 return weapons.map(w=>survivorInspectSkill(g,w,nearest,survivorUsesSupportChannel(w.id)?b:a));
}

const survivorInspectProcText={
 card4411:"CRI +100",card4412:"變動詠唱 −50% · FLEE +30",card4413:"完全迴避 +30",card4417:"DEF +10",card4425:"攻速 +100%",
 kronos:"MATK +12%",judgement:"ATK、MATK +25%",prayer:"INT +150 · SPL +15 · MATK +10%",emerald:"INT、DEX +200",
 ltStar:"S.MATK +10",darkLord:"INT +30 · MATK +20%",hawkeye:"DEX +200",beast:"POW +10 · ATK +15%",bishop:"SPL +10 · MATK +15%",
 tiger:"STR +30 · ATK +20%",revenge:"對首領物理傷害 +20%",recordBook:"一般階級減傷 +15%",ghostSize:"無視體型修正",
 mind:"對首領魔法傷害 +20% · 火、水、念屬性魔法傷害 +30%",ltRevenge:"無視 RES 20%",ltMind:"無視 MRES 20%",pickaxe:"CRI +20",
 arbiter:"物理傷害的種族、體型、屬性及階級各 +20%",bailiff:"魔法傷害的種族、體型、屬性及階級各 +20%"
};
function survivorInspectProc(ctx,id){
 const fx=ctx?.capsuleProcs?.[id];
 if(id==="ifrit")return "ATK +"+(fx===200?200:150);
 if(id==="dragonBoots")return "近距離、遠距離物理傷害 +15%"+(fx===2?" · POW、CON +10":"");
 if(id==="timeEnchant")return ({4875:"STR +200",4876:"INT +200",4877:"攻速 +100% · FLEE +100",4878:"DEF +1,000",4879:"DEX +200",4880:"LUK +200"})[fx];
 if(id==="dawnCluster"&&fx?.key)return fx.key.replace("Rate","").toUpperCase()+" +"+fx.value+(fx.key.endsWith("Rate")?"%":"");
 if(id==="slowShield")return "近距離、遠距離減傷 +"+(fx===15?15:10)+"%";
 const mine=ctx?.capsuleProcs?.mineProcs?.find(([n])=>"mine"+n===id);
 if(mine)return [mine[4]&&"全體型物理傷害 +"+mine[4]+"%",mine[5]&&"全體型魔法傷害 +"+mine[5]+"%"].filter(Boolean).join(" · ");
 return survivorInspectProcText[id];
}
function survivorInspectBuffText(g,b){
 const id=b.skill,s=survivorRenewal[id],ext=g.stats.ext??{},ctx=ext.renewalLoadout;
 // Blessing and Clementia (and the two AGI skills) grant a shared status.
 // Report its applied rank only once, including the corresponding job bonus.
 if(s?.key==="AB_CLEMENTIA"||id==="blessing"){
  if(id==="blessing"&&ext.upper?.clementia)return "與慈悲術共用效果，不重複加算";
  const hit=ext.renewalBlessingHit??0;
  return "STR、INT、DEX +"+(hit/2+(ext.upper?.clementia?Math.floor((ctx?.jobLevel??1)/10):0))+" · HIT +"+hit;
 }
 if(s?.key==="AB_CANTO"||id==="increase_agi"){
  if(id==="increase_agi"&&ext.upper?.canto)return "與純白百合花共用效果，不重複加算";
  const n=ext.renewalIncreaseAgi??0;
  return "AGI +"+((n?n+2:0)+(ext.upper?.canto?Math.floor((ctx?.jobLevel??1)/10):0))+(n?" · 攻速 +"+n+"% · 移動速度 +25%（取最高）":"");
 }
 if(s?.key==="IG_GUARDIAN_SHIELD")return "剩餘護盾 "+Math.floor(g.upperBarrier??0).toLocaleString("zh-TW");
 if(s?.key==="SU_TUNAPARTY")return "剩餘護盾 "+Math.floor(g.tunaShield?.hp??0).toLocaleString("zh-TW");
 if((s?.kind==="kyrie"||s?.key==="AB_PRAEFATIO")&&g.survivorKyrie)return "護盾 "+Math.floor(g.survivorKyrie.hp)+" · 剩餘 "+g.survivorKyrie.hits+" 次";
 if(s?.key==="ST_REJECTSWORD")return "反擊剩餘 "+(g.highReject??0)+" 次";
 if(s?.key==="PA_SACRIFICE")return "剩餘 "+(g.highSacrifice?.left??0)+" 次";
 if(s?.key==="SO_SPELLFIST"&&g.survivorFist)return "元素箭 · "+survivorInspectName(g.survivorFist);
 if(id==="sealedHaste")return "當前卡片攻速加成合計 +"+(ext.cardAspd??0)+"%";
 const desc=survivorInspectProcText[id]||survivorBuffDescription(g,b);
 return desc===id?"":desc.replace(/^進場後整場有效 · /,"");
}
function survivorInspectBuffs(g){
 const out=[],ext=g.stats?.ext??{},ctx=ext.renewalLoadout,active=new Set();
 const add=(tag,title,status,extra="")=>out.push({tag,title,status,extra,state:tag==="未生效"?"blocked":tag==="觸發中"?"cast":"buff"});
 const inactive=(name,note)=>add("未生效",name,note);
 const buffs=[...g.activeBuffs()];
 const seen=new Set(buffs.map(b=>b.skill));
 for(const [id,b] of g.survivorRenewalBuffs??[]){
  if(b.until>g.time&&!seen.has(id))buffs.push({skill:id,left:b.until-g.time});
 }
 for(const b of buffs){
  const id=b.skill,s=survivorRenewal[id];
  active.add(id);
  if(!(b.left>0))continue;
  const title=survivorInspectName(id);
  if(s?.key==="IG_GUARDIAN_SHIELD"&&!(g.upperBarrier>0)||s?.key==="SU_TUNAPARTY"&&!(g.tunaShield?.hp>0)||
     (s?.key==="AB_PRAEFATIO"||s?.kind==="kyrie")&&!(g.survivorKyrie?.hp>0)){
   inactive(title,"護盾已耗盡");continue;
  }
  const proc=/^(?:card\d+|gear_|costume_|sealedHaste)/.test(id);
  const tag=proc?"觸發中":b.charges||Number.isFinite(b.left)?"限時":"常駐";
  const left=b.charges?b.left+" 次":Number.isFinite(b.left)?survivorInspectSeconds(b.left):"整場";
  add(tag,title,left+(b.stacks>1?" · "+b.stacks+" 層":""),survivorInspectBuffText(g,b));
 }
 const load=g.loadout??{},meal=survivorMealByValue(load.survivorMeal),potion=ctx?.aspdPotion;
 if(meal)add("常駐",meal.name,"整場","六圍 +"+meal.value+(meal.sticks?" · ATK、MATK、CRI +11":""));
 else if(load.mealSkipped)inactive("入場料理","餘額不足");
 if(potion?.rate)add("常駐",potion.name,"整場","攻速 +"+potion.rate+"%");
 if(g.capsuleBuffs?.power&&ctx?.capsulePower)add("常駐","戰鬥藥","整場","全階級物理傷害、MATK +5% · MaxHP −3%");
 if(g.capsuleBuffs?.life){
  if(ext.renewalBerserk)inactive("小型生命水","狂怒中無法回血");
  else add("常駐","小型生命水","整場","每 5 秒回復 5% MaxHP");
 }
 for(const [key,end] of Object.entries(g.capsuleUntil??{})){
  if(!(end>g.time))continue;
  const gear=ctx?.capsuleProcs?.[key]?.id??(/^mine\d+$/.test(key)?Number(key.slice(4)):null);
  const name=gear?kt(gear):({timeEnchant:"時光附魔",dawnCluster:"曙光星團",ghostSize:"無視體型",ludeMagic:"屬性魔法",frontierSet:"裝備連動"})[key]||"裝備增益";
  add("觸發中",name,survivorInspectSeconds(end-g.time),survivorInspectProc(ctx,key)||"效果生效中");
 }
 for(const [id,rank] of Object.entries(load.survivorSupportRanks??{})){
  if(!rank||active.has(id))continue;
  const s=survivorRenewal[id];
  if(!survivorPersistentBuff(id)&&!(s?.kind==="highSupport"&&!s.control&&Object.keys(upperBuff[s.key]??{}).length))continue;
  const reason=survivorInspectCondition(g,id);
  if(!reason&&g.survivorPermanentSkills?.has(id)){
   add("常駐",survivorInspectName(id),"整場",survivorInspectBuffText(g,{skill:id}));continue;
  }
  inactive(survivorInspectName(id),reason||"尚未生效或效果已結束");
 }
 return out;
}

// A single non-blocking window. All nodes, listeners and timers have the same
// lifetime. Refresh only visible live data, never the background simulation.
let survivorInspectOpen;
function survivorInspectClose(g){
 const view=survivorInspectOpen;
 if(view&&(!g||view.game===g)){
  survivorInspectOpen=null;
  clearInterval(view.timer);
  window.removeEventListener("keydown",view.key,true);
  view.root.remove();
 }
}
function survivorInspectBattle(g){
 const toggle=survivorInspectOpen?.game===g;
 survivorInspectClose();
 if(toggle||!g||g.state==="over")return;
 const root=document.createElement("aside");
 root.id="sv-inspect";root.setAttribute("aria-label","戰鬥資訊");
 root.innerHTML=`<style>
 #sv-inspect{position:fixed;left:max(10px,env(safe-area-inset-left));bottom:15%;box-sizing:border-box;width:min(386px,96vw);height:min(590px,65dvh);border-radius:14px;display:flex;flex-direction:column;overflow:hidden;z-index:1050;pointer-events:auto;background:#eef4ff;color:#16345d;border:1px solid #7797c8;box-shadow:0 8px 24px #00173966;font:14px/1.4 system-ui;text-align:left;font-variant-numeric:tabular-nums;touch-action:pan-y}
 #sv-inspect *{box-sizing:border-box}
 #sv-inspect :is(header,nav,footer){display:flex;gap:6px;align-items:center;flex:none;padding:7px 10px}
 #sv-inspect header{background:linear-gradient(#668bc5,#2c518c);font-weight:700;font-size:16px;color:white}
 #sv-inspect header span{margin-left:auto;font-size:13px}
 #sv-inspect :is(button,select){min-height:34px;padding:5px 10px;font:inherit;font-weight:600;background:white;color:#25477b;border:1px solid #b2c9e8;border-radius:8px;touch-action:manipulation;cursor:pointer}
 #sv-inspect header button{font-size:14px}
 #sv-inspect nav button{flex:1;white-space:nowrap;padding:6px 0}
 #sv-inspect button[aria-pressed=true]{color:#fff;background:#2a5799;border-color:#1e487e}
 #sv-inspect [data-rows]{min-height:0;overflow-y:auto;flex:1;padding:0 9px;overscroll-behavior:contain;scrollbar-width:thin}
 #sv-inspect article{display:flex;flex-wrap:wrap;align-items:center;background:white;gap:4px 6px;padding:9px;border:1px solid #d2e0f1;border-radius:10px;margin-bottom:6px;overflow-wrap:anywhere}
 #sv-inspect article b{flex:1;min-width:80px}
 #sv-inspect article span{color:#2a5893;font-size:12px;font-weight:600}
 #sv-inspect article strong{font-size:13px;color:#335482;background:#eef3fa;border-radius:6px;padding:3px 6px;max-width:100%}
 #sv-inspect article:is([data-state=ready],[data-state=buff]) strong{color:#086654;background:#e2f6f0}
 #sv-inspect article[data-state=cast] strong{color:#5d338f;background:#f0eaff}
 #sv-inspect article[data-state=wait] strong{color:#835000;background:#fff2d9}
 #sv-inspect article[data-state=blocked] strong{color:#963740;background:#fff0ee}
 #sv-inspect article :is(small,details){width:100%;color:#425e80;font-size:13px}
 #sv-inspect article summary{cursor:pointer;color:#305c9c;padding:4px 0;font-weight:600}
 #sv-inspect footer{font-size:12px;border-top:1px solid #cadaef;color:#395373}
 #sv-inspect footer select{font-size:16px;padding:3px 6px;margin-left:auto}
 #sv-inspect :is(button,select)[hidden]{display:none}
 @media(max-width:740px){#sv-inspect{bottom:max(8px,env(safe-area-inset-bottom));left:2vw;width:96vw;height:min(52dvh,485px)}}
 @media(max-height:530px){#sv-inspect{width:min(336px,96vw);bottom:2dvh;height:96dvh}#sv-inspect :is(nav,header,footer){padding:4px 8px}}
 </style>
 <header>戰鬥資訊<span></span><button type="button">關閉</button></header>
 <nav aria-label="資訊類別"><button type="button">技能狀態</button><button type="button">增益效果</button><button type="button">選卡紀錄</button></nav>
 <div data-rows tabindex="0"></div>
 <footer><span></span><select aria-label="篩選增益"><option>全部</option><option>常駐</option><option>限時</option><option>觸發中</option><option>未生效</option></select><button type="button" hidden>查看最新</button></footer>`;
 const $=selector=>root.querySelector(selector),list=$("[data-rows]"),note=$("footer span"),filter=$("select"),latest=$("footer button");
 const buttons=[...root.querySelectorAll("nav button")];
 let tab=0,last,cache=[];
 const view=survivorInspectOpen={game:g,root};
 const close=()=>survivorInspectClose(g);
 $("header button").onclick=close;
 for(const name of ["pointerdown","click","wheel","touchstart"])root.addEventListener(name,e=>e.stopPropagation());
 view.key=e=>{
   if(e.key!=="Escape"||document.querySelector("dialog[open]"))return;
   e.preventDefault();e.stopImmediatePropagation();close();
 };
 function set(node,text){if(node.textContent!==text)node.textContent=text}
 function el(parent,tag,text){
  const node=document.createElement(tag);parent.append(node);
  if(text)node.textContent=text;
  return node;
 }
 function entry(i,row){
  const node=cache[i]??=el(list,"article");
  if(!node.children.length)for(const tag of ["span","b","strong","small"])el(node,tag);
  if(node.dataset.state!==row.state)node.dataset.state=row.state;
  const [kind,title,status,extra]=node.children;
  set(kind,row.tag);set(title,row.title);set(status,row.status);set(extra,row.extra);
  extra.hidden=!row.extra;
  if(row.other?.length){
   const more=el(node,"details");
   el(more,"summary","其他選項（"+row.other.length+"）");
   for(const item of row.other)el(more,"div",item);
  }
 }
 function reset(){list.replaceChildren();list.scrollTop=0;last=null;cache=[];latest.hidden=true}
 function refresh(){
  if(!root.isConnected||g.state==="over"){close();return}
  if(document.hidden)return;
  const time=t=>Math.floor(t/60)+":"+String(Math.floor(t%60)).padStart(2,"0");
  set($("header span"),"Lv."+(g.level??1)+" · "+time(g.time));
  let rows;
  if(tab===2){
   const log=survivorInspectHistory.get(g)??[];
   if(last===log.at(-1))return;
   if(list.scrollTop>3||list.querySelector("details[open]")){latest.hidden=false;return}
   reset();last=log.at(-1);
   rows=[...log].reverse().map(r=>({title:r.chosen??"略過",state:r.chosen?"ready":"idle",status:r.kind,tag:time(r.time)+" · Lv."+r.level,extra:r.why,other:r.other}));
  }else if(tab===1){
   rows=survivorInspectBuffs(g).filter(r=>!filter.selectedIndex||r.tag===filter.value);
  }else rows=survivorInspectSkills(g);
  if(!rows.length)rows=[{tag:"",state:"idle",title:["尚無技能","目前沒有符合的增益","這場尚無自動選卡或寶箱紀錄"][tab],status:"—",extra:""}];
  rows.forEach((r,i)=>entry(i,r));
  while(cache.length>rows.length)cache.pop().remove();
 }
 function show(i){
  tab=i;reset();
  buttons.forEach((b,n)=>b.setAttribute("aria-pressed",String(i===n)));
  filter.hidden=i!==1;
  note.textContent=["依遊戲秒數倒數。多項限制同時計算，以最久者為準。","依目前生效的增益與已攜帶的狀態技能顯示。","僅本場，自動選卡與寶箱保留最近 "+survivorInspectLimit+" 筆。"][i];
  refresh();
 }
 filter.onchange=()=>show(1);
 latest.onclick=()=>show(2);
 buttons.forEach((b,i)=>b.onclick=()=>show(i));
 document.body.append(root);
 window.addEventListener("keydown",view.key,true);
 view.timer=setInterval(refresh,200);
 show(0);
}
