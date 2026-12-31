// Each group describes kills under the same bonuses. Never store the winning rolls.
function survivorRecordDrop(game,id){
  if(game.coop||game.replayMoves||game.serverDrops)return;
  const {runDrop=0,artifactDrop=0}=game.stats.ext??{};
  const zenyMult=game.stats.zenyMult??1;
  const groups=game.survivorRolls??=[];
  let group=groups.at(-1);
  if(!group||group.runDrop!==runDrop||group.artifactDrop!==artifactDrop||group.zenyMult!==zenyMult){
    group={runDrop,artifactDrop,zenyMult,counts:{}};
    groups.push(group);
  }
  group.counts[id]=(group.counts[id]??0)+1;
}

// Equal shares of the three solo axes. Clamp saved and legacy values too.
function survivorDifficultyFactor(d){
  if(!d)return 1;
  const part=(v,span)=>Number.isFinite(v)?Math.max(0,Math.min(1,(v-1)/span)):0;
  return 1+(part(d.damage,.75)+part(d.hp,1.5)+part(d.speed,.75))/3;
}
function survivorRewardFactor(game){
  return game.script?.survivorExpedition?.sourceId&&!game.script.fixedRewards
    ?survivorDifficultyFactor(game.difficulty):1;
}
// Only maps with no saleable ordinary drops. The built-client test audits this list.
const survivorZenyMaps=new Set(["nif_fild03","cmd_bhole","nif_dun01","mu_fild01","hem_fild","uknw_ruin2","hem_dun02","ch1_gfn01","ch1_gfn03",
  ...Array.from({length:10},(_,i)=>"bio_adv_"+(51+i)),"bl_depth2","shadow_only","jor_back3","jor_dun01","jor_dun02",
  "jor_back4","jor_raise1","jor_back5","jor_back6","jor_twice","jor_root1","jor_root2","jor_maze","jor_ab01","jor_root3","jor_tmple1","jor_tmple2","ch1zero1","ch1zero2","ch1zero3","ch1zero4","moc_akhet","mu_fild02","mu_fild03","mu_dun01","mu_dun02","deadroot","rgs_dun1"]);
// Keep one integral, not a kill history. A stat change closes the previous
// interval without paying it out. Never multiply income that was already paid.
function survivorZenyBonus(clock,seconds){
  if(!clock)return 0;
  const bonus=clock.accrued+Math.max(0,Math.min(600,seconds)-clock.since)*clock.perSecond;
  return Number.isFinite(bonus)&&bonus>=0?bonus:0;
}
function survivorFloorZone(game,sourceId){
  return game.script?.survivorRaid?.custom?runeZone(game)==="runeField":survivorZenyMaps.has(sourceId);
}
function survivorTrackZeny(game){
  if(!survivorFloorZone(game,game.script?.survivorExpedition?.sourceId)||
     game.script.survivorExpeditionVersion!==1||game.coop||game.replayMoves||game.serverDrops)return;
  const mult=game.stats.zenyMult;
  const perSecond=Number.isFinite(mult)?2500*Math.max(0,mult-1):0;
  const prev=game.survivorZenyClock;
  if(perSecond===(prev?.perSecond??0))return;
  const now=game.scriptSecs();
  if(!Number.isFinite(now))return;
  const since=Math.max(0,Math.min(600,now));
  game.survivorZenyClock={since,perSecond,accrued:survivorZenyBonus(prev,since)};
}
function survivorMapZenyFloor(game,sourceId,seconds){
  if(!survivorFloorZone(game,sourceId)||!Number.isFinite(seconds))return;
  // Gross income survives chest purchases and checkpoint restores.
  const elapsed=Math.min(600,Math.max(0,Math.floor(seconds)));
  const target=Math.round((Math.max(1,elapsed)*2500+survivorZenyBonus(game.survivorZenyClock,elapsed))*survivorRewardFactor(game));
  survivorCreditZeny(game,target-runZenyIncome(game));
}

function survivorValidClearTime(time,source,mvps){
  if(!Number.isFinite(time)||time<=0)return false;
  if(source?.customRaid){
    if(source.customRaid!==true||source.raid!==true||!Array.isArray(mvps))return false;
    const raid=gauntletRaid();
    return source.sourceId===raid.sourceId&&source.finalId===raid.bosses.at(-1)&&
      mvps.length===raid.bosses.length&&raid.bosses.every((id,i)=>id===mvps[i]);
  }
  if(!source?.raid)return time>=600;
  const raid=survivorRaidFor(source);
  return raid.bossOnly?raid.bosses.every(id=>mvps?.includes(id)):time>=600;
}
function survivorOfflineTemplate(g,id){
  const c=st(id),source=g.script?.survivorExpedition;
  const custom=!!g.script?.survivorRaid?.custom;
  if(custom!==!!source?.customRaid||custom&&(gauntletMode(g)!=="gauntlet"||!c?.newPayonEnabled))return;
  if(!c||c.dev||!source||(!custom&&!g.survivorRolls?.length)||!survivorValidClearTime(g.time,source,g.mvpsKilled)||g.serverDrops||g.coop||
    (typeof survivorParty!=="undefined"&&survivorParty?.active()))return;
  const map=survivorRegionCandidates.find(m=>m.id===source.sourceId);
  if(!map)return;
  const {equipmentIds,cardSpecial}=g.stats.ext?.renewalLoadout??{};
  return {id,job:c.job,name:c.name,stage:g.stageId,map:g.script.survivorRaid?.name??map.name,source,
    speed:survivorUi.preferences.speed,sellKeep:survivorUi.preferences.sellKeep,sellSpecial:!!survivorUi.preferences.sellSpecial,rule:survivorUi.preferences.sellRule,limit:survivorUi.preferences.autoSellQuality??-1,
    meal:g.loadout?.survivorMealChoice??g.loadout?.survivorMeal,
    aspdPotion:g.stats.ext?.renewalLoadout?.aspdPotion?.name,converter:g.survivorConverterElement,wind:g.survivorMildWind,arrow:g.survivorArrowElement,spirit:g.survivorElementalSpirit,integration:g.survivorIntegration,mado:g.survivorMado,
    time:g.time,level:g.level,kills:g.kills,bossKills:g.bossKills,
    killsBy:Object.fromEntries(g.killsBy),mvps:[...g.mvpsKilled],
    ...(custom?{baseExp:0,jobExp:0,rolls:[]}:{baseExp:g.charExp.base,jobExp:g.charExp.job,rolls:g.survivorRolls}),
    // Base/Job already include difficulty. Only rerolled loot and income need it.
    difficulty:g.script.fixedRewards?undefined:g.difficulty,survivorZenyClock:g.survivorZenyClock,
    equipmentIds,cardSpecial,t3Loot:g.t3Loot,classId:g.classDef.id};
}

function survivorOfferOffline(game,id,won){
  const button=va("solo-offline-start");
  const template=won?survivorOfflineTemplate(game,id):null;
  button.hidden=!template;
  button.onclick=template?()=>survivorStartOffline(template):null;
}
function survivorOfflineShortcut(c,custom=false){
  const button=va("stg-offline"),session=Pt().offline,t=session?.template;
  button.hidden=!t||t.id!==c.id||t.job!==c.job||!!t.source?.customRaid!==custom||(custom&&!c.newPayonEnabled);
  button.onclick=button.hidden?null:()=>survivorStartOffline(t);
  if(!button.hidden)button.textContent=session.remaining?"領取離線獎勵 · "+session.remaining+" 場":"離線掛機 · "+t.map+" ×"+t.speed;
}

function survivorOfflineCount(session,now=Date.now()){
  const elapsed=Math.max(0,Math.min(86400000,now-session.start));
  const {time,speed}=session.template;
  if(!survivorValidClearTime(time,session.template.source,session.template.mvps)||![1,2,3].includes(speed))throw Error("無效的離線模板");
  const runs=elapsed*speed/(time*1000);
  return session.remaining?{count:session.remaining,elapsed:86400000,progress:1}:{count:Math.floor(runs),elapsed,progress:runs%1};
}
function survivorOfflineCloud(){
  return typeof survivorCloud!=="undefined"&&survivorCloud?.client.account?survivorCloud:null;
}
function survivorOfflineSave(wallet){
  // Normal writes are best effort. Never acknowledge a reward before verifying storage.
  bankSurplusZeny(wallet);
  const key=xa(Ir),raw=JSON.stringify(wallet);
  ds.setItem(key,raw);
  if(ds.getItem(key)!==raw)throw Error("存檔寫入失敗");
  window.dispatchEvent(new Event("survivor-save-changed"));
}
function survivorOfflineLock(action){
  return navigator.locks?navigator.locks.request("survivor-offline-"+xa(Ir),action):Promise.resolve().then(action);
}
async function survivorStartOffline(template){
  survivorCancelRetryTimer();
  survivorRetryTarget=null;
  if(template.source?.customRaid){
    if(!survivorValidClearTime(template.time,template.source,template.mvps))return alert("請重新通關極限連戰後再設定離線掛機。");
    if(!await customAuthorize(template.id)||st(template.id)?.job!==template.job)
      return alert("請確認登入狀態，並以原角色開啟自創模式。");
  }
  try{
    await survivorOfflineLock(()=>{
      const wallet=Pt();
      if(!wallet.offline?.start){
        const old=wallet.offline;
        if(old?.remaining&&(old.template.source.sourceId!==template.source.sourceId||!!old.template.source.customRaid!==!!template.source.customRaid)){
          alert("請先至"+(old.template.source.customRaid?"極限連戰":"地圖選單")+"領取剩餘場次。");return;
        }
        if(old?.remaining&&(old.template.id!==template.id||old.template.job!==template.job)){
          alert("請先使用 "+old.template.name+" 領取剩餘離線獎勵。");return;
        }
        const active=old?.remaining?old.template:template;
        const battlePet=old?.remaining&&Object.hasOwn(active,"battlePet")?active.battlePet:st(active.id)?.pet??null;
        wallet.offline={template:{...active,battlePet,sellKeep:survivorUi.preferences.sellKeep,sellSpecial:!!survivorUi.preferences.sellSpecial,rule:survivorUi.preferences.sellRule,limit:survivorUi.preferences.autoSellQuality},start:Date.now(),token:hC(),remaining:old?.remaining??0,...(old?.remaining?{rollStart:old.rollStart??old.start??0,rollToken:old.rollToken??old.token,rollOffset:old.rollOffset??0}:{})};
        survivorOfflineSave(wallet);
      }
      survivorResumeOffline();
    });
  }catch(error){alert("無法啟動離線掛機，請確認存檔空間。");console.error(error)}
}

// Use the same drop, item grade, affix and collection functions as a live run.
function survivorOfflineRun(t,capsuleBuffs,offlineRandom=Math.random){
  if(t.source?.customRaid)throw Error("極限連戰不抽取一般掉落");
  const stats={ext:{renewalLoadout:{equipmentIds:t.equipmentIds,cardSpecial:t.cardSpecial}}};
  const g={offlineRandom,difficulty:t.difficulty,survivorZenyClock:t.survivorZenyClock,script:{survivorExpedition:t.source},capsuleBuffs,stageId:t.stage,stats,classDef:{id:t.classId},t3Loot:t.t3Loot,gemTextures:{},
    runLoot:[],runCards:[],zeny:0,dropPickup:Is.prototype.dropPickup,collect:Is.prototype.collect,
    itemLevel:Is.prototype.itemLevel,itemTier:Is.prototype.itemTier};
  for(const group of t.rolls){
    stats.zenyMult=group.zenyMult;
    stats.ext.runDrop=group.runDrop;
    stats.ext.artifactDrop=group.artifactDrop;
    for(const [id,n] of Object.entries(group.counts)){
      const monster=survivorMonsterCatalog[survivorMonsterMapping[id]];
      if(!monster||!Number.isSafeInteger(n)||n<0)throw Error("找不到模板魔物 "+id);
      const enemy={def:{id},x:0,y:0};
      for(let i=0;i<n;i++)survivorDropMonsterLoot(g,enemy,monster,offlineRandom);
    }
  }
  survivorMapZenyFloor(g,t.source?.sourceId,t.time);
  return {stage:t.stage,win:true,time:t.time,kills:t.kills,bossKills:t.bossKills,level:t.level,
    mvps:t.mvps,killsBy:t.killsBy,baseExp:t.baseExp,jobExp:t.jobExp,
    loot:g.runLoot,cards:g.runCards,raidDrops:g.raidDrops,raidFinal:t.source?.raid?t.source.finalId:undefined,zeny:runZenyIncome(g)};
}
function survivorRetainedLoot(result){
  const list=document.createElement("div");
  list.className="retained";
  const groups=new Map(["影子裝備","裝備","卡片","材料"].map(k=>[k,[]]));
  for(const [key,count] of Object.entries(result.raidMaterials??{})){
    const id=Number(key);
    if(count>0&&survivorRaidMaterials[id])groups.get(shadowBook[id]?"影子裝備":"材料").push({id,count});
  }
  for(const item of Object.values(result.items))groups.get(item.card?"卡片":"裝備").push(item);
  for(const [kind,items] of groups){
    if(!items.length)continue;
    const title=document.createElement("strong");
    title.textContent=kind+" × "+items.reduce((sum,item)=>sum+item.count,0).toLocaleString();
    list.append(title);
    for(const item of items.sort((a,b)=>(b.quality??0)-(a.quality??0)||a.id-b.id)){
      const row=document.createElement("div"),qty=document.createElement("b");
      if(kind==="影子裝備"||kind==="材料"){
        row.innerHTML=kind==="影子裝備"?shadowItemIcon(item.id):shadowMaterialIcon(item.id);
        row.append(survivorRaidMaterials[item.id]);
      }else{
        const icon=document.createElement("img");
        icon.src=item.card?Ca(item.id):Ee(item.id);
        icon.alt="";
        const label=item.card?"":(isCapsuleEquipment(item.id)?"特殊":Ue[item.quality].name)+" · ";
        row.append(icon,label+survivorDropInfo(item.id,item.card).name);
      }
      qty.textContent="× "+item.count.toLocaleString();
      row.append(qty);
      list.append(row);
    }
  }
  if(result.snow){
    const snow=document.createElement("strong");
    snow.textContent="❄ 聖誕雪花 × "+result.snow;
    list.prepend(snow);
  }
  if(!list.childElementCount)list.textContent="本次沒有保留物品";
  return list;
}

function survivorCreditOffline(draft,result,pity){
  const {wallet,total}=draft;
  const add=(id,card,quality)=>{
    const key=(card?"c":"e")+id+"-"+quality;
    const row=total.items[key]??={id,card,quality,count:0};
    row.count++;
  };
  const sale=survivorRunSales.get(result.loot);
  for(const item of sale.kept)add(item.id,false,item.quality);
  for(const id of result.cards)add(id,true,0);
  total.sold+=sale.count;
  total.gear+=sale.kept.length;
  total.cards+=result.cards.length;
  total.zeny+=result.zeny;
  if(pity?.capsuleState?.christmas26)total.snow=(total.snow??0)+1;
  total.capsules+=(pity?.mvpCapsules??wallet.mvpCapsules)-wallet.mvpCapsules;
  wallet.zeny+=result.zeny;
  if(!Number.isSafeInteger(wallet.zeny))throw Error("Zeny 超出存檔範圍");
  total.tokens+=bankSurplusZeny(wallet);
  for(const [id,n] of Object.entries(pity?.raidMaterials??{})){
    total.raidMaterials??={};
    total.raidMaterials[id]=(total.raidMaterials[id]??0)+n-(wallet.raidMaterials?.[id]??0);
  }
  Object.assign(wallet,pity);
}

// The account and character roster have separate keys. Commit rewards and the
// pending progress together, then apply the absolute progress once after a crash.
function survivorOfflineRoster(session){
  const pending=session?.pending;
  if(!pending)return;
  const roster=Tn(),row=roster.find(c=>c.id===session.template.id);
  if(!row||row.offlineReceipt===session.token)return;
  if(row.job!==session.template.job)throw Error("請先切回模板職業");
  Object.assign(row,pending,{offlineReceipt:session.token});
  return roster;
}
function survivorOfflineProgress(session){
  const roster=survivorOfflineRoster(session);
  if(!roster)return;
  sd(roster);
  if(Tn().find(c=>c.id===session.template.id)?.offlineReceipt!==session.token)throw Error("角色存檔空間不足");
}
// One stable drop stream per completed run, including quality and affixes.
// The session token is already saved at start. Never persist preview rolls.
function survivorOfflineRandom(session,index){
  const key=(session.rollToken??session.token)+":"+((session.rollOffset??0)+index);
  let seed=2166136261;
  for(let i=0;i<key.length;i++)seed=Math.imul(seed^key.charCodeAt(i),16777619);
  return ()=>{
    seed=(seed+0x6D2B79F5)|0;
    let t=Math.imul(seed^(seed>>>15),1|seed);
    t^=t+Math.imul(t^(t>>>7),61|t);
    return ((t^(t>>>14))>>>0)/4294967296;
  };
}
function survivorOfflineDraft(token){
  const originalWallet=ds.getItem(xa(Ir)),originalRoster=ds.getItem(xa(Cw));
  const wallet=JSON.parse(originalWallet),session=wallet?.offline;
  if(!session?.start||session.token!==token)throw Error("此場次已結算，請重新整理");
  const t=session.template,row=JSON.parse(originalRoster)?.find(c=>c.id===t.id);
  if(!row||row.job!==t.job)throw Error("找不到原角色或模板職業");
  const c=BI(row);
  wallet.inventory??=[];wallet.cards??={};wallet.mvpCapsules??=0;wallet.zeny??=0;
  c.inventory=wallet.inventory;c.cards=wallet.cards;
  const total={items:{},tokens:0,mealRuns:0,mealCost:0,count:0,gear:0,sold:0,cards:0,zeny:0,capsules:0,base:0,job:0};
  let free=4500000;
  for(let i=0;i<localStorage.length;i++){
    const key=localStorage.key(i);
    free-=key.length+(localStorage.getItem(key)?.length??0);
  }
  return {originalWallet,originalRoster,wallet,c,session,total,free,limit:t.limit,rule:t.rule,sellKeep:t.sellKeep,sellSpecial:t.sellSpecial===true};
}
function survivorOfflineUnchanged(draft){
  return ds.getItem(xa(Ir))===draft.originalWallet&&ds.getItem(xa(Cw))===draft.originalRoster;
}
async function survivorAdvanceOffline(draft,count,report){
  const {session,wallet,c,total}=draft,t=session.template;
  if(t.source?.customRaid&&draft.free>0)gauntletOfflineCredit(draft,count);
  let last=performance.now();
  while(total.count<count&&draft.free>0){
    const meal=survivorTakeMeal(wallet,t.meal);
    if(meal){total.mealRuns++;total.mealCost+=meal.cost}
    const begin=c.inventory.length;
    const {used,wallet:next}=capsuleConsume(wallet,true);
    if(wallet.capsuleState)wallet.capsuleState=next.capsuleState;
    const run=used.exp?{...t,baseExp:t.baseExp*2,jobExp:t.jobExp*2}:t;
    const result=survivorOfflineRun(run,used,survivorOfflineRandom(session,total.count));
    result.completedAt=(session.rollStart??session.start)+((session.rollOffset??0)+total.count+1)*t.time*1000/t.speed;
    Rw(c,result,draft);
    draft.free-=JSON.stringify(c.inventory.slice(begin)).length;
    total.base+=Math.round(run.baseExp);
    total.job+=c.promotion?0:Math.round(run.jobExp);
    total.count++;
    if(performance.now()-last>=24){
      report(total.count,count);
      await new Promise(resolve=>setTimeout(resolve,0));
      last=performance.now();
    }
  }
  if(!survivorOfflineUnchanged(draft))throw Error("結算期間存檔已變更，請重新整理後再領取。");
  return total;
}
async function survivorClaimOffline(token,report,now=Date.now(),preview=null){
  return survivorOfflineLock(async()=>{
    const cloud=survivorOfflineCloud();
    if(cloud)await cloud.flushOffline();
    const before=performance.now();
    let draft=preview?.session.token===token&&survivorOfflineUnchanged(preview)?preview:survivorOfflineDraft(token);
    const {count}=survivorOfflineCount(draft.session,now);
    if(draft.total.count>count)draft=survivorOfflineDraft(token);
    const {wallet,c,session}=draft,t=session.template;
    if(draft.free<=0&&count&&!draft.total.count)return survivorDeferOffline(session,count);
    const total=await survivorAdvanceOffline(draft,count,report);
    const rolled=performance.now();
    const {level,exp,jobLevel,jobExp,record}=c;
    total.remaining=count-total.count;
    const petId=Object.hasOwn(t,"battlePet")?t.battlePet:c.pet;
    if(petId)total.bond=petOfflineCredit(wallet,petId,Ln().pets,t.time,total.count,O_,fb);
    wallet.offline={template:t,token,remaining:total.remaining,...(total.remaining?{rollStart:session.rollStart??session.start,rollToken:session.rollToken??token,rollOffset:(session.rollOffset??0)+total.count}:{}),pending:{level,exp,jobLevel,jobExp,record}};
    if(cloud){
      bankSurplusZeny(wallet);
      const roster=survivorOfflineRoster(wallet.offline);
      if(!roster||cloud!==survivorOfflineCloud())throw Error("掛機進度已變更，請重新登入。");
      try{
        await cloud.sync.settleOffline(token,wallet,roster);
      }catch{
        throw Error("無法確認雲端領取結果，可能已由其他裝置領取。請重新整理以讀取最新進度。");
      }finally{cloud.render()}
      return {...total,rollMs:rolled-before,saveMs:performance.now()-rolled};
    }
    try{survivorOfflineSave(wallet)}
    catch(error){
      if(error.name!=="QuotaExceededError")throw error;
      return survivorDeferOffline(session,count);
    }
    survivorOfflineProgress(wallet.offline);
    return {...total,rollMs:rolled-before,saveMs:performance.now()-rolled};
  });
}

function survivorDeferOffline(session,count){
  const account=Pt();
  if(account.offline?.token!==session.token||!account.offline.start)throw Error("此場次已結算");
  account.offline={template:session.template,remaining:count,rollStart:session.rollStart??session.start,rollToken:session.rollToken??session.token,rollOffset:session.rollOffset??0};
  survivorOfflineSave(account);
  return {deferred:true,remaining:count};
}

function survivorResumeOffline(){
  const session=Pt().offline;
  if(!session?.start){
    if(session?.pending)survivorOfflineProgress(session);
    return false;
  }
  if(document.getElementById("solo-offline"))return true;
  const t=session.template;
  const modal=document.createElement("dialog");
  modal.id="solo-offline";
  modal.innerHTML='<h3>離線掛機中</h3><section><b></b><small></small><output></output><progress max="1"></progress><small></small><button type="button" class="ro-btn primary">停止並領取</button></section>';
  const [config,note]=modal.querySelectorAll("small");
  const output=modal.querySelector("output"),bar=modal.querySelector("progress"),btn=modal.querySelector("button");
  modal.querySelector("b").textContent=t.name+" · "+t.map+" · "+d(Xe[t.source.finalId].name);
  const elements={fire:"火",water:"水",wind:"風",earth:"地",holy:"聖",dark:"暗",ghost:"念",poison:"毒",neutral:"無"};
  const options=[["肯貝特",t.converter],["溫暖的風",t.wind],["箭矢",t.arrow]].filter(([,e])=>e).map(([name,e])=>name+" "+(elements[e]??e));
  const petId=Object.hasOwn(t,"battlePet")?t.battlePet:st(t.id)?.pet;
  if(petId&&mg(petId))options.push(Aa(petId)+" 親密度每場 +"+Math.floor(t.time/O_)+"（上限 "+fb+"）");
  if(t.aspdPotion)options.push(t.aspdPotion);
  if(t.sellKeep?.length&&!t.source?.customRaid)options.push("白名單保留 "+t.sellKeep.length+" 種裝備");
  const meal=survivorMealByValue(t.meal);
  if(meal)options.push("料理六圍 +"+meal.value+"（"+meal.cost.toLocaleString()+" Zeny／場）");
  config.textContent=[t.speed+" 倍速","每場 "+Math.ceil(t.time/t.speed)+" 秒",...options,t.sellSpecial?"特殊裝備自動販售":"特殊裝備保留",t.limit===5?"一般裝備全賣":t.limit===4?survivorRuleLabel(t.rule):t.limit<0?"保留一般裝備":"自動販售 "+Ue[t.limit].name+"以下"].join(" · ");
  note.textContent=session.remaining?"上次未領取的完整場次。若空間不足，請先整理背包。":"可直接關閉遊戲，最多累積 24 小時。只結算完整場次，每場獨立抽取，預覽不入庫，停止領取時才存檔。";
  if(t.source?.customRaid){
    config.textContent=[t.speed+" 倍速","每場 "+Math.ceil(t.time/t.speed)+" 秒",...options].join(" · ");
    note.textContent=(session.remaining?"上次未領取的完整場次。":"可直接關閉遊戲，最多累積 24 小時。")+"每完成 15 波獲得 1 枚極限勳章，停止並領取後入庫。";
  }
  if(meal?.cost)note.textContent+=" 以通關擊殺紀錄計算，逐場先扣料理費再領獎，餘額不足的場次不吃。";
  const cloud=survivorOfflineCloud();
  const backup=document.createElement("small");
  if(cloud){
    note.textContent=note.textContent.replace("可直接關閉遊戲，","");
    note.after(backup);
    backup.textContent="正在確認掛機開始時間，請先不要關閉遊戲。";
    let checking=false,retryTimer;
    const verifyBackup=async()=>{
      clearTimeout(retryTimer);
      if(checking||btn.disabled||!modal.isConnected)return;
      checking=true;
      try{
        await cloud.flushOffline();
        if(!btn.disabled)backup.textContent="雲端已同步 · 開始於 "+new Date(session.start).toLocaleString("zh-TW")+"。可關閉遊戲，在其他裝置登入領取。";
      }catch{
        if(!btn.disabled&&modal.isConnected){
          backup.textContent="掛機繼續中，尚未確認雲端備份，請勿切換裝置。";
          const retry=document.createElement("button");
          retry.className="ro-btn small";
          retry.textContent="重試同步";
          retry.onclick=verifyBackup;
          backup.append(retry);
          if(cloud.sync.linked)retryTimer=setTimeout(verifyBackup,30000);
        }
      }finally{checking=false}
    };
    queueMicrotask(verifyBackup);
    modal.addEventListener("close",()=>clearTimeout(retryTimer),{once:true});
  }
  const title=document.createElement("h4");
  const previewBox=document.createElement("div");
  title.textContent="保留戰利品";
  previewBox.textContent="完成第一場後自動顯示";
  btn.before(title,previewBox);
  let preview=null,loading=null,shown=0;
  function updatePreview(count){
    if(!count||loading||shown===count||btn.disabled||!modal.isConnected)return;
    loading=(async()=>{
      try{
        if(!preview||preview.total.count>count)preview=survivorOfflineDraft(session.token);
        const total=await survivorAdvanceOffline(preview,count,(n,max)=>{
          title.textContent="整理戰利品 "+n+" ／ "+max+" 場";
        });
        shown=count;
        title.textContent="保留戰利品 · "+total.count+" 場（尚未領取）";
        const old=previewBox.querySelector(".retained")?.scrollTop??0;
        const list=survivorRetainedLoot(total);
        previewBox.replaceChildren(list);
        list.scrollTop=old;
        if(total.count<count)previewBox.append("背包空間不足，另有 "+(count-total.count)+" 場待領。");
      }catch(error){
        preview=null;shown=count;
        title.textContent="保留戰利品";
        previewBox.textContent="預覽暫時無法更新。"+error.message;
      }
    })().finally(()=>{loading=null});
  }
  const tick=()=>{
    const {count,elapsed,progress}=survivorOfflineCount(session);
    const clock=[3600,60,1].map((unit,i)=>String(Math.floor(elapsed/1000/unit)%(i?60:25)).padStart(2,"0")).join(":");
    output.textContent=clock+" ／ 24:00:00　已完成 "+count+" 場";
    bar.value=elapsed>=86400000?1:progress;
    updatePreview(count);
    btn.textContent=session.remaining?"領取剩餘場次":count?"停止並領取 "+count+" 場":"停止掛機（未滿一場）";
  };
  const timer=setInterval(tick,1000);
  modal.oncancel=e=>e.preventDefault();
  btn.onclick=async()=>{
    btn.disabled=true;
    clearInterval(timer);
    try{
      const stopped=Date.now();
      await loading;
      const result=await survivorClaimOffline(session.token,(done,n)=>{
        output.textContent="正在抽取掉落 "+done+" ／ "+n;
        bar.value=done/n;
      },stopped,preview);
      preview=null;title.remove();previewBox.remove();
      if(cloud)backup.textContent=result.deferred?"待同步保留場次。":"領取結果已寫入雲端。";
      const returnToTown=()=>{
        btn.textContent="返回主城";
        btn.onclick=()=>{modal.close();modal.remove();ve("gameover");ve("stages");cl();os(t.id)};
        window.dispatchEvent(new Event("survivor-settled"));
      };
      if(result.deferred){
        modal.querySelector("h3").textContent="離線場次已保留";
        output.textContent="尚未領取 "+result.remaining+" 場";
        note.textContent="存檔空間不足。請整理背包後，從地圖選單領取保留的場次。";
        return returnToTown();
      }
      modal.querySelector("h3").textContent="已領取 "+result.count+" 場";
      output.textContent="Base EXP +"+result.base.toLocaleString()+"　Job EXP +"+result.job.toLocaleString()+"\nZeny +"+result.zeny.toLocaleString()+"　MVP 轉蛋 ×"+result.capsules;
      note.textContent="保留一般裝備 "+result.gear+" 件 · 售出 "+result.sold+" 件 · 卡片 "+result.cards+" 張"+(result.remaining?"\n空間有限，剩餘 "+result.remaining+" 場已保存。整理背包後請至地圖選單領取。":"");
      if(t.source?.customRaid){
        output.textContent="極限勳章 × "+(result.raidMaterials?.[gauntletMedal]??0).toLocaleString();
        note.textContent="每完成 15 波獲得 1 枚極限勳章。";
      }
      if(result.bond){
        const {id,gain,after}=result.bond;
        output.textContent+="\n"+Aa(id)+" 親密度 +"+gain+"（"+after+" / "+fb+"）";
      }
      if(meal)output.textContent+="\n料理 "+result.mealRuns+" 場，未使用 "+(result.count-result.mealRuns)+" 場，花費 "+result.mealCost.toLocaleString()+" Zeny";
      if(!t.source?.customRaid)output.textContent+="\n其中轉成一億代幣 × "+result.tokens.toLocaleString()+" · 錢包 "+Pt().zeny.toLocaleString()+" Zeny";
      const heading=document.createElement("h4");
      heading.textContent="保留戰利品";
      btn.before(heading,survivorRetainedLoot(result));
      bar.value=1;
      returnToTown();
    }catch(error){
      preview=null;
      console.error(error);
      if(cloud)backup.textContent="請先確認雲端進度。";
      note.textContent=error.name==="QuotaExceededError"?"儲存空間不足，尚未領取。請先釋放空間再重試。":error.message;
      btn.textContent="重試";
    }finally{btn.disabled=false}
  };
  document.body.append(modal);
  modal.showModal();
  tick();
  return true;
}

function survivorKeepGear(item){
  const p=survivorUi?.preferences;
  if(p?.sellKeep?.includes(Number(item.itemId)))return true;
  if(isCapsuleEquipment(item.itemId))return false;
  return p?.autoSellQuality===4&&keepByAffix(item,p.sellRule);
}
function survivorRuleLabel(rule){
  return "至少 "+rule.need+" 條 · "+Object.entries(rule.stats).map(([k,v])=>k[0].toUpperCase()+"+"+v).join(" ");
}
function survivorEditSaleRule(refresh){
  if(document.getElementById("sale-rule-dialog"))return;
  const prefs=survivorUi.preferences,rule=prefs.sellRule??{need:1,stats:{}};
  const dialog=document.createElement("dialog");
  dialog.id="sale-rule-dialog";
  dialog.innerHTML='<form><b>依詞條保留裝備</b><label>至少符合<select name="need"><option value="1">1 條</option><option value="2">2 條</option><option value="3">3 條</option></select></label><div class="rule-stats"></div><output></output><small>只計算裝備隨機詞條，數值達標或更高即符合。啟用後取代品質篩選，戰鬥與離線自動賣出其餘所有品質，商店批次販售會隱藏保留裝備。</small><button class="ro-btn primary">啟用並套用</button><button class="ro-btn" type="button" name="off">關閉詞條與自動販售</button><button class="ro-btn" type="button" name="back">取消</button></form>';
  const form=dialog.querySelector("form"),fields=form.elements;
  fields.need.value=rule.need;
  for(const key of saleStats){
    const label=document.createElement("label"),input=document.createElement("select");
    input.name=key;
    input.append(new Option("不限","0"));
    for(let n=1;n<=5;n++)input.append(new Option("≥ +"+n,n));
    input.value=rule.stats[key]??0;
    label.append(key.toUpperCase(),input);
    form.querySelector(".rule-stats").append(label);
  }
  const read=()=>({need:Number(fields.need.value),stats:Object.fromEntries(saleStats.filter(k=>+fields[k].value).map(k=>[k,+fields[k].value]))});
  form.onchange=()=>{
    const value=read(),ok=Object.keys(value.stats).length>=value.need;
    form.querySelector("button").disabled=!ok;
    form.querySelector("output").textContent=ok?survivorRuleLabel(value):"請至少指定 "+value.need+" 種能力";
  };
  form.onchange();
  const save=patch=>{survivorUi.update(patch);dialog.close();refresh?.()};
  form.onsubmit=e=>{e.preventDefault();save({sellRule:read(),autoSellQuality:4})};
  fields.back.onclick=()=>dialog.close();
  fields.off.onclick=()=>save({autoSellQuality:-1});
  dialog.onclose=()=>dialog.remove();
  document.body.append(dialog);
  dialog.showModal();
}
