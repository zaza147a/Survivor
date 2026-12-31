// Private routes share the original raid and world-boss engines.
// The wallet stores shared medals and one independent investment per character.
const gauntletMedal=980200;
const gauntletAutoCost=100;
const gauntletRates=[[70,1],[80,2],[90,3],[95,5]];
const gauntletLimit=gauntletRates.at(-1)[0];
const gauntletDamageDivisor=20000;
const gauntletReductionLabel=(100-100/gauntletDamageDivisor).toFixed(3)+"%";
const gauntletWaveSeconds=600;
const gauntletOvertime={perMinute:.1,limit:.5};

// Sample once at the start of a cast so delayed pulses keep their telegraph.
function gauntletPressure(game){
  if(gauntletMode(game)!=="gauntlet"||!(game.mvpUntil>=0)||game.time<=game.mvpUntil)return 0;
  return Math.min(gauntletOvertime.limit,(game.time-game.mvpUntil)/60*gauntletOvertime.perMinute);
}

function gauntletRaid(){
  const base=survivorRaids.find(r=>r.bossOnly&&r.sourceId==="thor_v03");
  const bosses=survivorRankedMvpIds().filter(id=>Xe[id]?.boss==="mvp"&&
    survivorMonsterCatalog[survivorMonsterMapping[id]]?.Modes?.Mvp).slice(-15);
  if(!base||new Set(bosses).size!==15)throw Error("極限連戰的 MVP 資料不完整");
  return {sourceId:base.sourceId,bossOnly:true,custom:true,routeId:"gauntlet",name:"極限連戰",material:gauntletMedal,bosses};
}
function gauntletMedals(wallet){
  const n=wallet.raidMaterials?.[gauntletMedal];
  return Number.isSafeInteger(n)&&n>0?n:0;
}
function gauntletAward(wallet,count){
  const next=gauntletMedals(wallet)+count;
  if(!Number.isSafeInteger(count)||count<0||!Number.isSafeInteger(next))throw Error("極限勳章數量超出範圍");
  return {...wallet.raidMaterials,[gauntletMedal]:next};
}
const runeSettlements=new WeakSet();
function gauntletSettle(result,character){
  // Called behind the same single-settlement guard as ordinary raids.
  if(result.runeZone){
    if(runeSettlements.has(result))return null;
    if(result.skipped||!["runeField","runeVault"].includes(result.runeZone))return null;
    const w=Pt(),amount=result.zeny,balance=w.zeny??0;
    let next=runeReward(result,w);
    // Kills pay even on defeat. Commit currency and victory materials together.
    if(character?.id&&character.id!=="dev"&&!character.dev&&Number.isSafeInteger(amount)&&amount>0&&
       Number.isSafeInteger(balance)&&balance>=0&&Number.isSafeInteger(balance+amount)){
      next={...(next??w),zeny:balance+amount};
    }
    if(next){Yo(next);runeSettlements.add(result)}
    return null;
  }
  if(result.win&&!result.skipped){
    const {bosses}=gauntletRaid();
    if(result.raidFinal===bosses.at(-1)&&bosses.every(id=>result.mvps?.includes(id))){
      const w=Pt();
      Yo({...w,raidMaterials:gauntletAward(w,1)});
    }
  }
  return null;
}
// A preview may be advanced repeatedly. Credit only new clears in its private
// draft. The existing offline claim commits the draft and receipt together.
function gauntletOfflineCredit({session,wallet,total},count){
  const t=session.template,delta=count-total.count;
  if(!delta)return;
  const materials=gauntletAward(wallet,delta);
  const meal=survivorMealByValue(t.meal);
  if(meal){
    if(!meal.cost)total.mealRuns+=delta;
    else for(let i=0;i<delta&&survivorTakeMeal(wallet,t.meal);i++){
      total.mealRuns++;total.mealCost+=meal.cost;
    }
  }
  wallet.raidMaterials=materials;
  total.raidMaterials={[gauntletMedal]:count};
  total.count=count;
}
function gauntletCost(level){
  if(!Number.isInteger(level)||level<0||level>gauntletLimit)throw Error("無效的強化等級");
  let previous=0,cost=0;
  for(const [end,price] of gauntletRates){
    cost+=(Math.min(end,level)-previous)*price;
    if(level<=end)break;
    previous=end;
  }
  return cost;
}
function gauntletPerks(w,id){
  const p=w.customPerks?.[id];
  // A legacy single-skill purchase already paid for this level. Ignore its target.
  return {autoElement:p?.autoElement===true,
    level:Number.isInteger(p?.level)&&p.level>=0&&p.level<=gauntletLimit?p.level:0};
}
// Test the live route on every use. The throne shares the source map, and
// both world boards share the weekly boss, so neither ID identifies a mode.
function gauntletMode(game){
  const run=game.towerRun,raid=game.script?.survivorRaid;
  if(!run&&!raid&&game.trainingDamage?.custom===true)return "customDummy";
  if(run)return !raid&&run.world===true&&run.worldB===true?"worldB":null;
  if(raid?.custom&&game.script?.survivorExpedition?.runeZone)return runeZone(game)??null;
  return raid?.routeId==="gauntlet"&&raid.custom===true&&
    game.script.survivorExpedition?.customRaid===true?"gauntlet":null;
}
function gauntletActive(game){
  const p=game.survivorCustomPerks;
  return p?.mode&&p.mode===gauntletMode(game)?p:null;
}
function gauntletApply(game,id){
  if(typeof runeAttach==="function")runeAttach(game,id);
  const mode=gauntletMode(game);
  if(!mode){delete game.survivorCustomPerks;return}
  game.survivorCustomPerks={...gauntletPerks(Pt(),id),mode};
}
function gauntletSeconds(seconds,level){
  return seconds*(100-level)/100;
}
function gauntletPurchase(wallet,id,change){
  const p=gauntletPerks(wallet,id);
  let cost;
  if(change.autoElement===true){
    if(p.autoElement)throw Error("此角色已開啟自動轉屬");
    p.autoElement=true;
    cost=gauntletAutoCost;
  }else{
    if(change.level<=p.level)throw Error("請提高目標減幅");
    cost=gauntletCost(change.level)-gauntletCost(p.level);
    p.level=change.level;
  }
  const balance=gauntletMedals(wallet);
  if(balance<cost)throw Error("極限勳章不足");
  return {...wallet,customPerks:{...wallet.customPerks,[id]:p},
    raidMaterials:{...wallet.raidMaterials,[gauntletMedal]:balance-cost}};
}
// Carry preferences decide what is cast, not which learned skills can be inspected.
function gauntletCooldownPreview(c){
  return coffeeReadJob(c.job,()=>{
    const loadout=yg(c,undefined,true),type=loadout.weapon?.wtype,shield=loadout.shield;
    const preview={loadout,stats:{ext:{renewalLoadout:survivorRenewalLoadout(c)}}};
    const known=survivorKnownRanks(c,id=>survivorAttackCard(id)||survivorAutomaticSupport(id)||survivorEntrySupports.has(id));
    const available={...survivorConfiguredAttackRanks(c,type,shield),...survivorConfiguredSupportRanks(c,type,shield)};
    const carried={...loadout.survivorAttackRanks,...loadout.survivorSupportRanks};
    const attacks=[],supports=[];
    for(const [id,rank] of Object.entries({...known,...available,...carried})){
      const skill=survivorRenewal[id];
      if(!skill||!(rank>0))continue;
      const seconds=survivorIndependentCooldown(preview,{id,survivorCastRank:rank});
      const status=!available[id]?"裝備不符":survivorPersistentBuff(id)?"進場常駐":
        seconds>0?"":survivorRenewalValue(skill.cd,rank)>0?"已降至 0 秒":"無獨立延遲";
      const rows=survivorAttackCard(id)?attacks:supports;
      rows.push({id,rank,name:skill.name,seconds,status,carried:!!carried[id],available:!!available[id]});
    }
    const order=r=>(r.carried?0:r.available?2:4)+Number(!!r.status);
    return [attacks,supports].map(rows=>rows.sort((a,b)=>order(a)-order(b)));
  });
}
function gauntletUpgrades(id,valid){
  const w=Pt(),p=gauntletPerks(w,id),balance=gauntletMedals(w),c=st(id);
  const panel=document.createElement("dialog");
  panel.id="gauntlet-upgrades";panel.setAttribute("aria-labelledby","gm-title");
  const icon=key=>{
    const src=re.icons.get(we[key]?.icon);
    return src?'<img src="'+jo(src)+'" alt="">':shadowMaterialIcon(gauntletMedal);
  };
  const medal=shadowMaterialIcon(gauntletMedal);
  panel.innerHTML=`
    <header><b id="gm-title">勳章強化師</b><button type="button" aria-label="關閉" class="gm-close">×</button></header>
    <div class="gm-tabs" role="group" aria-label="強化分類">
      <button type="button" data-view="medals">勳章強化</button>
      <button type="button" data-view="skills">技能符文</button>
      <button type="button" data-view="aura">光環</button>
    </div>
    <div class="gm-body">
      <div class="gm-account"><strong>${jo(c.name)}</strong><span>${medal} 極限勳章 <b>${balance.toLocaleString()}</b></span></div>
      <div class="gm-scope">僅限此角色在極限連戰、世界首領 B 與符文區使用</div>
      <div class="gm-medals"><section class="gm-auto">
        <span class="gm-icon">${icon("mild_wind")}</span>
        <div><h3>自動轉屬</h3><small>結算傷害時自動套用剋屬倍率</small></div>
        <button type="button" class="gm-buy"></button>
      </section>
      <section class="gm-skill">
        <h3>全技能獨立延遲</h3>
        <small>所有攻擊與輔助技能共用減幅，換招後自動套用。</small>
        <div class="gm-line gm-progress"><b>目標減幅</b><output></output><button type="button" class="gm-max">最大</button></div>
        <div class="gm-slider">
          <button type="button" aria-label="降低 1%">−</button>
          <input type="range" min="${p.level}" max="${gauntletLimit}" step="1" value="${p.level}" aria-label="目標減幅">
          <button type="button" aria-label="提高 1%">＋</button>
        </div>
        <div class="gm-rates"></div>
        <details class="gm-preview" open>
          <summary>技能獨立延遲預覽</summary>
          <div class="gm-table"><table><thead><tr><th>技能</th><th>目前</th><th>強化後</th></tr></thead></table></div>
        </details>
        <div class="gm-line gm-bill"><div><div class="gm-price"></div><small class="gm-left"></small></div><button type="button" class="gm-apply"></button></div>
      </section>
      <footer><span role="status"></span><button type="button" class="gm-back">返回</button></footer></div>
    </div>`;
  const el=selector=>panel.querySelector(selector);
  const message=el('[role="status"]'),auto=el(".gm-buy");
  el(".gm-close").onclick=()=>panel.close();
  el(".gm-back").onclick=()=>panel.close();
  panel.onclose=()=>panel.remove();
  runeMenu(panel,id,valid,refreshBalance);
  const save=async change=>{
    if(!valid()||!panel.open||panel.dataset.busy)return;
    panel.dataset.busy="1";message.textContent="儲存中…";
    try{
      if(!await customAuthorize(id)||!valid())throw Error("請確認登入狀態與自創模式");
      if(!panel.open)return;
      const current=Pt();
      if(JSON.stringify(gauntletPerks(current,id))!==JSON.stringify(p))throw Error("進度已變動，請重新開啟");
      const next=change.exchange?runeExchange(current):gauntletPurchase(current,id,change);
      Yo(next);
      const saved=Pt();
      if(gauntletMedals(saved)!==gauntletMedals(next)||JSON.stringify(gauntletPerks(saved,id))!==JSON.stringify(gauntletPerks(next,id)))
        throw Error("儲存失敗，請檢查儲存空間");
      panel.close();panel.remove();
      gauntletUpgrades(id,valid);
    }catch(e){message.textContent=e.message;delete panel.dataset.busy}
  };
  const exchange=document.createElement("button");
  exchange.type="button";
  function refreshBalance(){
    const m=Pt().raidMaterials??{};
    exchange.textContent="符文砂 "+(m[980201]??0)+"/30 ＋ 封印晶核 "+(m[980202]??0)+"/1 → 極限勳章 ×3";
    exchange.disabled=!(c.level>=285&&m[980201]>=30&&m[980202]>=1);
  }
  refreshBalance();
  exchange.onclick=()=>{if(confirm("消耗符文砂 30、封印晶核 1，兌換 3 枚極限勳章？"))save({exchange:true})};
  el(".gm-medals").prepend(exchange);
  const tabs=panel.querySelectorAll(".gm-tabs button");
  function show(view){
    if(panel.dataset.busy)return;
    panel.dataset.view=view;
    for(const tab of tabs)tab.setAttribute("aria-pressed",String(tab.dataset.view===view));
    panel.scrollTop=0;
  }
  for(const tab of tabs)tab.onclick=()=>show(tab.dataset.view);
  show("medals");
  auto.textContent=p.autoElement?"已永久開啟":gauntletAutoCost+" 枚開啟";
  auto.disabled=p.autoElement||balance<gauntletAutoCost;
  auto.classList.toggle("gm-owned",p.autoElement);
  auto.onclick=()=>save({autoElement:true});
  {
    const level=el(".gm-slider input"),max=el(".gm-max"),apply=el(".gm-apply");
    const less=el(".gm-slider button:first-child"),more=el(".gm-slider button:last-child");
    // Preview only. A skill need not be equipped or learned at purchase time.
    const format=n=>Number(n.toFixed(4))+" 秒";
    const rows=[],table=el(".gm-preview table");
    const [attacks,supports]=gauntletCooldownPreview(c);
    el(".gm-preview").hidden=!attacks.length&&!supports.length;
    for(const [title,skills] of [["攻擊技能",attacks],["輔助技能",supports]]){
      if(!skills.length)continue;
      const body=table.createTBody(),heading=document.createElement("th");
      heading.colSpan=3;heading.scope="rowgroup";heading.textContent=title+" · "+skills.length;
      body.insertRow().append(heading);
      for(const {id,name,rank,seconds,status,carried,available} of skills){
        const row=body.insertRow(),label=row.insertCell();
        row.dataset.skill=id;
        label.textContent=name+" Lv."+rank;
        if(!carried&&available){
          const tag=document.createElement("small");
          tag.textContent="未攜帶";label.append(tag);
        }
        if(status){
          const reason=row.insertCell();
          reason.colSpan=2;reason.textContent=status;
        }else{
          row.insertCell().textContent=format(gauntletSeconds(seconds,p.level));
          rows.push({seconds,after:row.insertCell()});
        }
      }
    }
    const cost=n=>gauntletCost(n)-gauntletCost(p.level);
    let affordable=p.level;
    while(affordable<gauntletLimit&&cost(affordable+1)<=balance)affordable++;
    const adjust=n=>{level.value=String(Math.max(p.level,Math.min(n,gauntletLimit)));refresh()};
    const rates=gauntletRates.map(([end,price],i)=>{
      const start=(gauntletRates[i-1]?.[0]??0)+1;
      const btn=coffeeButton("",()=>adjust(end));
      btn.innerHTML="<b>"+start+"–"+end+"%</b><small>"+price+" 枚 / 1%</small>";
      btn.setAttribute("aria-label","選擇 "+end+"%");btn.disabled=end<p.level;
      el(".gm-rates").append(btn);
      return {start,end,btn};
    });
    function refresh(){
      const n=+level.value,price=cost(n);
      for(const {seconds,after} of rows)after.textContent=format(gauntletSeconds(seconds,n));
      el("output").textContent=p.level+"% → "+n+"%";
      level.setAttribute("aria-valuetext","降低 "+n+"%");
      level.style.setProperty("--fill",(gauntletLimit===p.level?100:100*(n-p.level)/(gauntletLimit-p.level))+"%");
      level.disabled=p.level===gauntletLimit;
      less.disabled=n<=p.level;more.disabled=n>=gauntletLimit;
      max.disabled=n===affordable;
      for(const {start,end,btn} of rates)btn.classList.toggle("gm-active",n>=start&&n<=end);
      el(".gm-price").innerHTML=medal+" 消耗 <b>"+price+"</b> 枚";
      const short=price>balance;
      el(".gm-left").textContent=short?"還差 "+(price-balance)+" 枚":"強化後剩餘 "+(balance-price).toLocaleString()+" 枚";
      el(".gm-left").classList.toggle("gm-short",short);
      apply.disabled=short||!price;
      apply.textContent=short?"勳章不足":p.level===gauntletLimit?"已達上限":"確認強化";
      message.textContent="共通延遲、詠唱和普攻間隔不變。";
    }
    apply.onclick=()=>save({level:+level.value});
    max.onclick=()=>adjust(affordable);
    less.onclick=()=>adjust(+level.value-1);more.onclick=()=>adjust(+level.value+1);
    level.oninput=refresh;
    refresh();
  }
  document.body.append(panel);panel.showModal();
}
