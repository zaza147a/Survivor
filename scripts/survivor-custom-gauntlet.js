// Private routes share the original raid and world-boss engines.
// The wallet stores shared medals and one independent investment per character.
const gauntletMedal=980200;
const gauntletAutoCost=100;
const gauntletRates=[[70,1],[80,2],[90,3],[95,5]];
const gauntletLimit=gauntletRates.at(-1)[0];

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
function gauntletSettle(result){
  // Called behind the same single-settlement guard as ordinary raids.
  if(result.win&&!result.skipped){
    const {bosses}=gauntletRaid();
    if(result.raidFinal===bosses.at(-1)&&bosses.every(id=>result.mvps?.includes(id))){
      const w=Pt();
      Yo({...w,raidMaterials:{...w.raidMaterials,[gauntletMedal]:gauntletMedals(w)+1}});
    }
  }
  return null;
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
  return {autoElement:p?.autoElement===true,skill:typeof p?.skill==="string"?p.skill:"",
    level:Number.isInteger(p?.level)&&p.level>=0&&p.level<=gauntletLimit?p.level:0};
}
function gauntletSkills(loadout){
  const skills=new Set();
  for(const ranks of [loadout.survivorAttackRanks,loadout.survivorSupportRanks]){
    for(const [id,rank] of Object.entries(ranks??{})){
      const skill=survivorRenewal[id];
      if(rank>0&&skill&&survivorRenewalValue(skill.cd,rank)>0)skills.add(id);
    }
  }
  return [...skills];
}
// Test the live route on every use. The throne shares the source map, and
// both world boards share the weekly boss, so neither ID identifies a mode.
function gauntletMode(game){
  const run=game.towerRun,raid=game.script?.survivorRaid;
  if(run)return !raid&&run.world===true&&run.worldB===true?"worldB":null;
  return raid?.routeId==="gauntlet"&&raid.custom===true&&
    game.script.survivorExpedition?.customRaid===true?"gauntlet":null;
}
function gauntletActive(game){
  const p=game.survivorCustomPerks;
  return p?.mode&&p.mode===gauntletMode(game)?p:null;
}
function gauntletApply(game,id){
  const mode=gauntletMode(game);
  if(!mode){delete game.survivorCustomPerks;return}
  const p=gauntletPerks(Pt(),id);
  if(!gauntletSkills(game.loadout).includes(p.skill))p.skill="";
  game.survivorCustomPerks={...p,mode};
}
function gauntletSeconds(seconds,level){
  return seconds*(100-level)/100;
}
function gauntletPurchase(wallet,id,skills,change){
  const p=gauntletPerks(wallet,id);
  let cost;
  if(change.autoElement===true){
    if(p.autoElement)throw Error("此角色已開啟自動轉屬");
    p.autoElement=true;
    cost=gauntletAutoCost;
  }else{
    if(!skills.includes(change.skill))throw Error("請選擇角色已配置且有獨立延遲的技能");
    if(change.level<p.level)throw Error("強化等級不可下降");
    cost=gauntletCost(change.level)-gauntletCost(p.level);
    p.level=change.level;
    p.skill=change.skill;
  }
  const balance=gauntletMedals(wallet);
  if(balance<cost)throw Error("極限勳章不足");
  return {...wallet,customPerks:{...wallet.customPerks,[id]:p},
    raidMaterials:{...wallet.raidMaterials,[gauntletMedal]:balance-cost}};
}
function gauntletStatus(id){
  const w=Pt(),p=gauntletPerks(w,id);
  return '<div style="display:flex;align-items:center;gap:6px">'+shadowMaterialIcon(gauntletMedal)+
    '<b>極限勳章 × '+gauntletMedals(w)+'</b></div><div>自動轉屬'+(p.autoElement?"已開啟":"未開啟")+
    ' · '+(p.skill?jo(survivorRenewal[p.skill]?.name??"技能未配置")+" 獨立延遲 −"+p.level+"%":"尚未選招")+'</div>';
}
function gauntletLobby(id,valid){
  if(!valid()||coffeeTraining||document.querySelector("dialog.infinite-tower[open]"))return;
  const open=action=>async()=>{
    if(!valid())return;
    if(ce.inParty()||(typeof survivorParty!=="undefined"&&survivorParty?.active()))
      return qe("渡橋使者","請先離開隊伍。",[{label:"確定"}]);
    if(!await customAuthorize(id)||!valid())return customDenied();
    action(st(id));
  };
  qe("渡橋使者",'<p><b>極限連戰</b>　連續擊倒 15 隻 MVP，每波一隻，減傷 99.999%。全數擊倒可獲得 1 枚極限勳章。</p>'+
    '<p><b>世界首領 B</b>　挑戰 60 秒，以最高 DPS 競逐獨立週榜。</p>'+gauntletStatus(id),[
    {label:"離開"},{label:"勳章強化",run:open(()=>gauntletUpgrades(id,valid))},
    {label:"世界首領 B",run:open(c=>worldLobby(c,true))},
    {label:"極限連戰",primary:true,run:open(c=>survivorOpenRaidPicker(c,(hero,stage)=>{
      if(valid())Hg(hero,stage);
    },gauntletRaid()))}]);
}
function gauntletUpgrades(id,valid){
  const w=Pt(),p=gauntletPerks(w,id),balance=gauntletMedals(w),c=st(id);
  const loadout=yg(c),skills=gauntletSkills(loadout);
  const panel=document.createElement("dialog");
  panel.id="gauntlet-upgrades";panel.setAttribute("aria-labelledby","gm-title");
  const icon=key=>{
    const src=re.icons.get(we[key]?.icon);
    return src?'<img src="'+jo(src)+'" alt="">':shadowMaterialIcon(gauntletMedal);
  };
  const medal=shadowMaterialIcon(gauntletMedal);
  panel.innerHTML=`
    <header><b id="gm-title">勳章強化</b><button type="button" aria-label="關閉" class="gm-close">×</button></header>
    <div class="gm-body">
      <div class="gm-account"><strong>${jo(c.name)}</strong><span>${medal} 極限勳章 <b>${balance.toLocaleString()}</b></span></div>
      <div class="gm-scope">僅限此角色在極限連戰、世界首領 B 使用</div>
      <section class="gm-auto">
        <span class="gm-icon">${icon("mild_wind")}</span>
        <div><h3>自動轉屬</h3><small>結算傷害時自動套用剋屬倍率</small></div>
        <button type="button" class="gm-buy"></button>
      </section>
      <section class="gm-skill">
        <div class="gm-line"><h3>單招獨立延遲</h3><small>免費換招，保留強化等級</small></div>
        ${skills.length?`<div class="gm-pick"><span class="gm-icon"></span><select aria-label="指定技能"></select></div>
        <div class="gm-time">
          <div><small>目前</small><strong class="gm-before"></strong></div>
          <span aria-hidden="true">→</span>
          <div><small>套用後</small><strong class="gm-after"></strong></div>
        </div>
        <div class="gm-line gm-progress"><b>目標減幅</b><output></output><button type="button" class="gm-max">最大</button></div>
        <div class="gm-slider">
          <button type="button" aria-label="降低 1%">−</button>
          <input type="range" min="${p.level}" max="${gauntletLimit}" step="1" value="${p.level}" aria-label="目標減幅">
          <button type="button" aria-label="提高 1%">＋</button>
        </div>
        <div class="gm-rates"></div>
        <div class="gm-line gm-bill"><div><div class="gm-price"></div><small class="gm-left"></small></div><button type="button" class="gm-apply"></button></div>`:
        '<p>請先在進場配置中選用有獨立延遲的技能。</p>'}
      </section>
      <footer><span role="status"></span><button type="button" class="gm-back">返回</button></footer>
    </div>`;
  const el=selector=>panel.querySelector(selector);
  const message=el('[role="status"]'),auto=el(".gm-buy");
  el(".gm-close").onclick=()=>panel.close();
  el(".gm-back").onclick=()=>{panel.close();panel.remove();gauntletLobby(id,valid)};
  panel.onclose=()=>panel.remove();
  const save=async change=>{
    if(!valid()||!panel.open||panel.dataset.busy)return;
    panel.dataset.busy="1";message.textContent="儲存中…";
    try{
      if(!await customAuthorize(id)||!valid())throw Error("請確認登入狀態與自創模式");
      if(!panel.open)return;
      const current=Pt();
      if(JSON.stringify(gauntletPerks(current,id))!==JSON.stringify(p))throw Error("進度已變動，請重新開啟");
      const next=gauntletPurchase(current,id,gauntletSkills(yg(st(id))),change);
      Yo(next);
      const saved=Pt();
      if(gauntletMedals(saved)!==gauntletMedals(next)||JSON.stringify(gauntletPerks(saved,id))!==JSON.stringify(gauntletPerks(next,id)))
        throw Error("儲存失敗，請檢查儲存空間");
      panel.close();panel.remove();
      gauntletUpgrades(id,valid);
    }catch(e){message.textContent=e.message;delete panel.dataset.busy}
  };
  auto.textContent=p.autoElement?"已永久開啟":gauntletAutoCost+" 枚開啟";
  auto.disabled=p.autoElement||balance<gauntletAutoCost;
  auto.classList.toggle("gm-owned",p.autoElement);
  auto.onclick=()=>save({autoElement:true});
  if(skills.length){
    const select=el("select"),level=el("input"),max=el(".gm-max"),apply=el(".gm-apply");
    const less=el(".gm-slider button:first-child"),more=el(".gm-slider button:last-child");
    // Use the same equipped skill stats as battle. Temporary procs are not active in town.
    const preview={loadout,stats:{ext:{renewalLoadout:survivorRenewalLoadout(c)}}};
    for(const key of skills){
      const rank=loadout.survivorAttackRanks?.[key]??loadout.survivorSupportRanks[key];
      select.add(new Option(survivorRenewal[key].name+"　Lv."+rank,key));
    }
    if(skills.includes(p.skill))select.value=p.skill;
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
    const format=n=>Number(n.toFixed(4))+" 秒";
    function refresh(){
      const n=+level.value,price=cost(n),key=select.value;
      const seconds=survivorIndependentCooldown(preview,{id:key});
      el(".gm-pick .gm-icon").innerHTML=icon(key);
      el(".gm-before").textContent=format(gauntletSeconds(seconds,key===p.skill?p.level:0));
      el(".gm-after").textContent=format(gauntletSeconds(seconds,n));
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
      apply.disabled=short||(!price&&key===p.skill);
      apply.textContent=short?"勳章不足":price?"確認強化":key!==p.skill?"免費指定技能":p.level===gauntletLimit?"已達上限":"已指定";
      message.textContent=p.skill&&p.skill!==key?"目前指定「"+(survivorRenewal[p.skill]?.name??"未配置技能")+"」":"僅縮短獨立延遲，共通延遲不變。";
    }
    apply.onclick=()=>save({level:+level.value,skill:select.value});
    max.onclick=()=>adjust(affordable);
    less.onclick=()=>adjust(+level.value-1);more.onclick=()=>adjust(+level.value+1);
    select.onchange=level.oninput=refresh;
    refresh();
  }
  document.body.append(panel);panel.showModal();
}
