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
  return {sourceId:base.sourceId,bossOnly:true,custom:true,name:"極限連戰",material:gauntletMedal,bosses};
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
function gauntletApply(game,id){
  if(!game.script?.survivorRaid?.custom&&!game.towerRun?.worldB)return;
  const p=gauntletPerks(Pt(),id);
  if(!gauntletSkills(game.loadout).includes(p.skill))p.skill="";
  game.survivorCustomPerks=p;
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
    {label:"極限連戰",primary:true,run:open(c=>{
      const raid=gauntletRaid(),region=survivorRegionCandidates.find(m=>m.id===raid.sourceId).region;
      const source=survivorReadyMaps(region).find(m=>m.id===raid.sourceId);
      const map={...source,name:raid.name,bosses:[],mvps:raid.bosses,raid};
      survivorDeparturePool={stage:region,maps:[map],finalId:raid.bosses.at(-1)};
      Hg(c,region);
    })}]);
}
function gauntletUpgrades(id,valid){
  const w=Pt(),p=gauntletPerks(w,id),balance=gauntletMedals(w),skills=gauntletSkills(yg(st(id)));
  const panel=towerPanel(),status=coffeeElement("div"),message=coffeeElement("p");
  panel.id="gauntlet-upgrades";
  status.innerHTML=gauntletStatus(id);
  message.setAttribute("role","status");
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
  const auto=coffeeButton(p.autoElement?"已永久開啟":"消耗 "+gauntletAutoCost+" 枚開啟",()=>save({autoElement:true}));
  auto.disabled=p.autoElement||balance<gauntletAutoCost;
  panel.append(coffeeElement("h3","勳章強化 · "+st(id).name),status,
    coffeeElement("p","勳章由帳號共用，強化只套用於此角色的極限連戰與世界首領 B。"),
    coffeeElement("h3","自動轉屬"),coffeeElement("div","結算傷害時取對目標最有利的屬性倍率，保留原攻擊屬性。"),auto,
    coffeeElement("h3","單招獨立延遲"),coffeeElement("div","戰鬥外可免費換招，強化等級保留。以裝備調整後的獨立延遲計算。"),
    coffeeElement("small","每 1% 費用依序為 1–70% 每級 1 枚、71–80% 2 枚、81–90% 3 枚、91–95% 5 枚。"));
  if(skills.length){
    const select=(label,items)=>{
      const wrap=coffeeElement("label",label),el=coffeeElement("select");
      el.setAttribute("aria-label",label);
      for(const [value,text] of items)el.add(new Option(text,value));
      wrap.append(el);panel.append(wrap);return el;
    };
    const skill=select("指定技能",skills.map(key=>[key,survivorRenewal[key].name]));
    if(skills.includes(p.skill))skill.value=p.skill;
    const levels=[];
    for(let n=p.level;n<=gauntletLimit;n++){
      const cost=gauntletCost(n)-gauntletCost(p.level);
      levels.push([n,(n?"−"+n+"%":"0%")+"　"+(cost?cost+" 枚":"不消耗")]);
    }
    const level=select("目標減幅",levels);
    for(const row of level.options)row.disabled=gauntletCost(+row.value)-gauntletCost(p.level)>balance;
    const apply=coffeeButton("",()=>save({level:+level.value,skill:skill.value}));
    const refresh=()=>{
      const cost=gauntletCost(+level.value)-gauntletCost(p.level);
      apply.disabled=cost>balance||(!cost&&skill.value===p.skill);
      apply.textContent=cost?"消耗 "+cost+" 枚強化":"免費指定技能";
    };
    skill.onchange=level.onchange=refresh;refresh();panel.append(apply);
  }else panel.append(coffeeElement("p","請先在進場配置中選用有獨立延遲的技能。"));
  panel.append(message,coffeeButton("返回",event=>{
    event.stopPropagation();
    panel.close();panel.remove();
    gauntletLobby(id,valid);
  }));
}
