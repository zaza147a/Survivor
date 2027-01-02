// Nine ten-floor bands per decimal place. Keep the retained fraction directly
// to avoid loss of precision when the displayed reduction approaches 100%.
function towerRate(floor){
  const band=Math.floor((floor-1)/10);
  return {units:10-band%9,places:2+Math.floor(band/9)};
}
function towerDamage(floor,amount){
  if(!(amount>0))return amount;
  const {units,places}=towerRate(floor);
  return Math.max(1,Math.floor(amount*units/10**places));
}
function towerReduction(floor){
  const {units,places}=towerRate(floor);
  if(places===2)return (100-units)+"%";
  const decimal=("9".repeat(places-3)+(10-units)).replace(/0$/,"");
  return "99"+(decimal?"."+decimal:"")+"%";
}
function towerPool(){return survivorRankedMvpIds()}
function survivorRankedMvpIds(){
  const ids=new Set(survivorRaids.flatMap(route=>route.bosses));
  for(const region of new Set(survivorRegionCandidates.map(row=>row.region)))
    for(const map of survivorReadyMaps(region))
      for(const row of sourceMapFinalCandidates(map))if(row.kind==="mvp")ids.add(row.id);
  // Ranking only. No map reduction, character bonuses or combat stats are changed.
  const resistance=r=>(2000+5*r)/(2000+r);
  const ranked=[...ids].map(id=>{
    const m=survivorMonsterCatalog[survivorMonsterMapping[id]];
    const d=m.Defense,md=m.MagicDefense;
    const physical=(4000+10*d)/(4000+d)*resistance(m.Res??0);
    const magic=(1000+10*md)/(1000+md)*resistance(m.Mres??0);
    const score=m.Hp*(physical+magic)/2*Math.sqrt(1+m.Attack);
    if(!Number.isFinite(score)||score<=0)throw Error("缺少首領資料 "+id);
    return {id,score};
  });
  return ranked.sort((a,b)=>a.score-b.score||(a.id<b.id?-1:a.id>b.id?1:0)).map(entry=>entry.id);
}
function towerDraw(run,floor=run.cleared+1){
  const pool=run.pool;
  if(floor<100)return pool[(floor-1)%pool.length];
  // Keep the strongest remaining ranks. Every player uses the same floor index.
  const band=Math.floor(floor/100);
  const count=Math.min(pool.length,[0,Math.max(1,pool.length-99),40,20,10,5,3][band]??2);
  return pool[pool.length-count+floor%100%count];
}
function towerReward(id,cleared,rng=ge){
  const card=mvpCardId(survivorMonsterCatalog[survivorMonsterMapping[id]],survivorOriginalDropItems);
  return {capsules:cleared%10===0?1:0,card:card&&Zt[card]&&rng()<.001?card:null};
}
function towerCredit(wallet,{capsules,card}){
  const next={...wallet};
  if(capsules)next.mvpCapsules=(wallet.mvpCapsules??0)+capsules;
  if(card)next.cards={...wallet.cards,[card]:(wallet.cards[card]??0)+1};
  return next;
}
const towerSlots={potion:"藥水",elixir:"靈藥",blessing:"祝福",dish:"料理",deity:"神器"};
const towerLabels={dmg:"傷害",cd:"共通延遲減免",area:"範圍",reach:"距離",count:"數量",targets:"目標數",speed:"速度",duration:"持續時間"};
function towerItems(slot){
  return Object.values(Rs).filter(x=>x.slot===slot&&x.capped&&!x.dropPoints?.(200)&&x.id!=="b_wisdom");
}
function towerItemMax(item){
  const vals=[];
  while(!item.capped(so.total(item,vals))){
    if(vals.length>=512)throw Error("無法確認上限："+d(item.name));
    vals.push(item.range[1]);
  }
  return {item:item.id,vals,quality:4};
}
function towerChoices(game){
  const rows=new Map();
  for(const w of game.weapons){
    if(w.id!==game.basicAttack&&!survivorAttackCard(w.id))continue;
    const keys=w.upgradeAspects().filter(k=>towerLabels[k]&&(k!=="cd"||survivorAllowsPaceCard(game,w)));
    if(keys.length)rows.set(w,keys);
  }
  return rows;
}
function towerBuild(game,items){
  for(const slot of Object.keys(towerSlots)){
    const item=towerItems(slot).find(x=>x.id===items[slot]);
    if(!item)throw Error("請確認"+towerSlots[slot]);
    game.runItems.slots.set(slot,towerItemMax(item));
  }
  game.recomputeStats();
  for(const [w,keys] of towerChoices(game))for(const key of keys){
    const banned=new Set([...w.upgradeAspects().filter(k=>k!==key),...w.effects.map(x=>"effect:"+x.key)]);
    const rolls=key==="dmg"?15:1;
    for(let i=0;i<rolls;i++){
      const part=w.rollPart(4,undefined,false,Infinity,false,banned,game);
      if(!part||part.aspect!==key)break;
      const limit={area:3,reach:1.5,count:Math.min(10,w.countLeft()*w.countStep),targets:Math.min(4,w.targetCardCap()??4),speed:2,duration:4,cd:w.id===game.basicAttack?2.5:1}[key];
      if(limit!=null)part.amount=Math.max(0,limit-w.up[key]);
      if(part.amount>0)w.applyUpgrade(w.withDmgSpeed(part));
      if(key==="cd"){
        // Ordinary haste cards have diminishing returns, tower grants the effective cap.
        const mod=w.mod;
        w.mod=function(g){const m=mod.call(this,g);return {...m,cd:Math.max(m.cd??0,limit)}};
      }
    }
  }
  game.recomputeStats();
  game.hp=game.stats.maxHp;
}
const towerSeconds=120;
const towerBreakSeconds=5;
function towerBreakClock(left){return "00:"+String(left).padStart(2,"0")}
function towerBreakTick(run,deltaMS,speed){
  const left=run.intermission-deltaMS*speed/1000;
  run.intermission=left>1e-8?left:0;
  return Math.ceil(run.intermission);
}
function towerClock(game){
  const left=Math.max(0,Math.ceil(game.towerRun.deadline-game.time-1e-8));
  return Math.floor(left/60)+":"+String(left%60).padStart(2,"0");
}
// World boss and practice both use (t-1, t] in game seconds. Merge simultaneous hits.
function survivorTrackSecond(game,run,active){
  const log=game.logDamage;
  game.logDamage=function(...args){
    const result=log.apply(this,args),damage=args[2],now=this.time;
    if(active(now)&&Number.isFinite(damage)&&damage>0){
      const hits=run.recentHits;
      while(hits.length&&hits[0].time<=now-1+1e-8)run.recentDamage-=hits.shift().damage;
      if(hits.at(-1)?.time===now)hits.at(-1).damage+=damage;
      else hits.push({time:now,damage});
      run.recentDamage+=damage;
      run.peak=Math.max(run.peak,run.recentDamage);
    }
    return result;
  };
}
function towerInit(game,pool,credit){
  const run=game.towerRun={mode:"hunt",floor:1,cleared:0,pool,capsules:0,cards:[],credit};
  game.script={...game.script,survivorExpeditionVersion:1,survivorSourcePlan:{monsters:[],final:{}}};
  game.spawnHold=true;
  game.spawn=()=>{};
  game.spawnMinion=()=>null;
  // Only towerSpawn may create an enemy, even for scripts that spawn directly.
  run.createBoss=game.spawnEnemy.bind(game);
  game.spawnEnemy=()=>null;
  const tick=game.tick;
  survivorTrackSecond(game,run,now=>run.world&&run.boss&&!run.timedOut&&now>=run.started&&now<run.deadline);
  // Stop before resolving attacks at the deadline, including catch-up ticks.
  game.tick=function(dt){
    if(run.timedOut||(!run.boss&&run.intermission==null&&!this.player.dead))return;
    if(run.boss&&!this.player.dead&&this.time+dt>=run.deadline-1e-8){
      run.timedOut=true;
      if(run.world){this.time=run.deadline;va("timer").textContent="00:00"}
      this.state="over";
      this.events.onGameOver(false);
      return;
    }
    tick.call(this,dt);
  };
  game.gainExp=()=>{};
  // The isolated arena has no normal kill economy, end-of-map rewards or checkpoint.
  game.killEnemy=function(enemy){
    if(run.world||enemy.killed||run.timedOut)return;
    enemy.killed=true;
    enemy.netPaid=true;
    for(const hook of ns.kill)hook(this,enemy);
    this.replicaDeath(enemy);
    this.bosses=this.bosses.filter(b=>b!==enemy);
    if(enemy!==run.boss)return;
    run.retired=enemy;
    run.boss=null;
    run.cleared=run.floor;
    const reward=towerReward(enemy.def.id,run.cleared);
    if(reward.capsules||reward.card){
      run.pending=reward;
      towerCollect(run);
    }
  };
  return run;
}
function towerCollect(run){
  if(!run.pending)return;
  const reward=run.pending;
  run.credit(reward);
  run.pending=null;
  run.capsules+=reward.capsules;
  if(reward.card)run.cards.push(reward.card);
}
function towerRetire(game){
  const run=game.towerRun;
  if(run.retired){
    const old=run.retired;
    run.retired=null;
    game.bossBrains.delete(old);
    const i=game.enemies.indexOf(old);
    if(i!==-1){
      game.enemies.splice(i,1);
      old.removed=true;
      if(!old.view.destroyed)old.view.destroy({children:true});
    }
  }
}
// Only the outgoing matchup changes. Equipment and skill bonuses still
// see the original attack element. Cache by effective defense, not boss id.
const towerMatchups=new Map();
function towerMaxRate(defense,level){
  if(!Number.isInteger(level)||level<1||level>4)return null;
  const key=level+":"+defense;
  if(towerMatchups.has(key))return towerMatchups.get(key);
  let best=null;
  for(const attack of Object.keys(survivorAttributeTable[level])){
    const rate=renewalAttributeRate(survivorAttributeTable,attack,defense,level);
    if(rate!=null&&(best===null||rate>best))best=rate;
  }
  if(best!=null)towerMatchups.set(key,best);
  return best;
}
function towerSpawn(game,id){
  const run=game.towerRun;
  if(run.intermission||run.boss||run.pending||run.timedOut||game.player.dead)return;
  towerRetire(game);
  run.floor=run.cleared+1;
  game.script.survivorSourcePlan.final={id,kind:"mvp"};
  const enemy=run.createBoss(id,game.mobHp,false,survivorFinalSpot(game,id),false,true);
  if(!enemy)throw Error("無法召喚首領");
  game.bosses.push(enemy);
  run.boss=enemy;
  run.started=game.time;
  run.deadline=game.time+(run.world?60:towerSeconds);
  if(run.world){
    run.peak=0;run.recentHits=[];run.recentDamage=0;
    // Keep finite values for HP ratios, damage accounting and the boss HUD.
    Object.defineProperty(enemy,"hp",{configurable:true,get:()=>enemy.maxHp,set(){}});
  }
  game.rebuildGrid();
}
function towerClient(){
  return typeof survivorCloud!=="undefined"&&survivorCloud?.client?.account?survivorCloud.client:null;
}
const weeklyPrizes="每週一 00:00（台灣時間）結算。兩榜各自計獎，同分先達成者優先。每週首次完成挑戰可向主城郵差領 MVP 轉蛋 ×10。前三名另得黃金卡冊 3、2、1 本，每本隨機 1 張王卡。第 4～10 名另得 MVP 轉蛋 50、45、40、35、30、25、20 顆。";
const worldNumber=n=>Math.trunc(Number(n)).toLocaleString("zh-TW");
// A zero-point first completion can earn participation without appearing in the board.
const weeklyParticipation=new Set();
async function towerReport(client,account,hero,cleared,job,heroId,session){
  if(!client||client.account?.id!==account)return "未登入原帳號，本次不列入排行榜。";
  if(!session||!heroId)throw Error("缺少挑戰資料");
  const world=session.arena==="world"||session.arena==="worldB";
  const points=world?Math.trunc(cleared):cleared;
  const best=Math.trunc(Number(session.best??0));
  const key=JSON.stringify([account,session.arena,session.week]);
  if(points<=best&&(best>0||weeklyParticipation.has(key))){
    return "本週最佳 "+(world?worldNumber(best)+" DPS":best+" 層")+" · 未刷新紀錄";
  }
  const result=await client.towerSubmit(hero,points,job,heroId,session.arena,session.week);
  session.best=result.best;
  weeklyParticipation.add(key);
  return "本週最佳 "+(world?worldNumber(result.best)+" DPS":result.best+" 層")+
    (result.mailed?" · 參加獎已寄至主城郵箱":"");
}
// Update immediately, but avoid restarting a highlight on every hit.
function survivorPeakFeedback(node,value,room){
  const score=Math.floor(value);
  const label="最高 DPS "+worldNumber(score);
  if(node.textContent!==label)node.textContent=label;
  if(!score||score<= (room.uiPeak??0))return;
  room.uiPeak=score;
  const now=performance.now();
  if(now<(room.uiPeakNext??0)||!node.animate)return;
  room.uiPeakNext=now+1200;
  if(window.matchMedia("(prefers-reduced-motion: reduce)").matches)return;
  node.animate([{textShadow:"0 0 2px #ffc94d, 0 0 9px #ffcf65"},{textShadow:"0 0 0 transparent"}],
    {duration:460,easing:"ease-out"});
}
function towerPanel(){
  const panel=document.createElement("dialog");
  panel.className="infinite-tower";
  panel.style.cssText="position:fixed;inset:0;margin:auto;padding:18px;width:min(460px,94vw);max-height:88dvh;overflow:auto;border:2px solid #7493cc;border-radius:16px;color:#263e72;background:#f6f9ff;box-sizing:border-box;line-height:1.6";
  const style=document.createElement("style");
  style.textContent=".infinite-tower::backdrop{background:#10204388}.infinite-tower h3{margin:4px 0 10px;color:#204891}.infinite-tower label,.infinite-tower li{display:flex;justify-content:space-between;align-items:center;gap:8px;padding:6px;border-bottom:1px solid #dce6ff}.infinite-tower select{max-width:60%;min-height:34px;color:#193a78}.infinite-tower button{background:#315ca7;color:white;border:0;border-radius:8px;padding:8px 14px;margin:4px;cursor:pointer}.infinite-tower ol{padding:0}.infinite-tower button:disabled{opacity:.55}";
  style.textContent+=".infinite-tower .world-podium{padding:0;margin:0 0 14px;background:#fff;border:1px solid #dce6ff;border-radius:10px}.world-podium li:last-child{border-bottom:0}.world-podium .place{display:grid;place-items:center;flex:none;width:24px;height:24px;border-radius:50%;font-weight:700;background:#f9df92;color:#704b0c}.world-podium li:nth-child(2) .place{background:#e2e9f4;color:#44587b}.world-podium li:nth-child(3) .place{background:#f5d9c1;color:#804528}.world-podium .hero{flex:1;min-width:0;overflow-wrap:anywhere}.world-podium .score{max-width:53%;text-align:right;overflow-wrap:anywhere;font-variant-numeric:tabular-nums;color:#214e9a}";
  panel.append(style);
  panel.onclose=()=>panel.remove();
  document.body.append(panel);
  panel.showModal();
  return panel;
}

function worldBossProfile(id){
  const mob=survivorMonsterCatalog[survivorMonsterMapping[id]];
  const row=coffeeElement("div"),portrait=coffeeElement("div"),details=coffeeElement("div");
  row.className="world-boss-profile";
  row.style.cssText="display:flex;align-items:center;gap:14px;padding:12px;margin:8px 0;border:1px solid #cad7ed;border-radius:12px;background:#e9f0fc";
  portrait.innerHTML=survivorMapFace(id,88);
  portrait.style.cssText="width:88px;flex:none;text-align:center";
  const element=survivorRenewalElements[mob.Element]??mob.Element;
  details.append(coffeeElement("h3",d(Xe[id].name)+"　Lv."+mob.Level),
    coffeeElement("div","屬性　"+element+"屬性 Lv."+mob.ElementLevel),
    coffeeElement("div","體型　"+(survivorBossSizes[mob.Size]??mob.Size)),
    coffeeElement("div","種族　"+(survivorBossRaces[mob.Race==="Demihuman"?"DemiHuman":mob.Race]??mob.Race)));
  row.append(portrait,details);
  return row;
}
function worldPodium(previousLeaders){
  const list=document.createElement("ol");
  list.className="world-podium";
  list.setAttribute("aria-label","上週前三名");
  for(let pos=1;pos<=3;pos++){
    const entry=previousLeaders?.find(row=>row.position===pos);
    const line=document.createElement("li"),place=coffeeElement("span",String(pos));
    place.className="place";
    line.append(place);
    if(entry){
      const hero=coffeeElement("span",entry.hero+" · "+entry.job);
      const score=coffeeElement("strong",worldNumber(entry.cleared)+" DPS");
      hero.className="hero";score.className="score";
      line.append(hero,score);
    }
    list.append(line);
  }
  return list;
}
function worldLobby(c,worldB=false){
  if(coffeeTraining||document.querySelector(".infinite-tower"))return;
  const panel=towerPanel(),client=towerClient(),content=coffeeElement("div","讀取本週首領…");
  panel.append(coffeeElement("h3",worldB?"世界首領 B · 單人挑戰":"世界首領 · 單人挑戰"),coffeeElement("p","全服每週隨機一隻 MVP。無限 HP、減傷 99.99%，沒有寶箱。倒數 60 秒，每次命中統計最近 1 秒的總傷害，取全場最高值。提前離開或死亡不計成績。"),coffeeElement("p",worldB?"獨立週榜 · 勳章強化生效，暫無排行獎勵。":weeklyPrizes),content,coffeeButton("返回",()=>panel.close()));
  if(!client){content.textContent="請先登入。";return}
  client.towerBoard(worldB?"worldB":"world").then(board=>{
    if(worldB)board.arena="worldB";
    if(!towerPool().includes(board.boss))throw Error();
    const list=document.createElement("ol");
    content.replaceChildren(worldBossProfile(board.boss),
      coffeeElement("div","本週最高 "+worldNumber(board.best)+" DPS"+(board.position?" · 第 "+board.position+" 名":"")),
      coffeeButton("入場設定",()=>{panel.close();void towerEnter(c,board)}),
      coffeeElement("h3","上週前三名"),worldPodium(board.previousLeaders),
      coffeeElement("h3","本週 DPS · 前 100 名"),list);
    for(const row of board.leaders)list.append(coffeeElement("li",row.position+"　"+row.hero+" · "+row.job+"　"+worldNumber(row.cleared)+" DPS"));
  }).catch(()=>content.textContent="暫時無法讀取本週首領，請稍後重試。");
}
function worldSetup(game,c,begin,cancel,room){
  const panel=towerPanel();
  const practice=!!game.trainingDamage?.worldBoss;
  let started=false;
  panel.onclose=()=>{panel.remove();if(!started)void cancel()};
  panel.append(coffeeElement("h3",(practice?"木樁練習 · ":"")+(game.towerRun.worldB?"世界首領 B · 入場設定":"世界首領 · 入場設定")),worldBossProfile(game.towerRun.pool[0]),
    coffeeElement("p",practice?"固定木樁，無限時間。練習不扣款、不消耗道具、不上榜。溫暖的風優先於肯貝特。":"首領出現才開始倒數。溫暖的風優先於肯貝特。"));
  if(practice&&game.survivorCustomPerks){
    const p=game.survivorCustomPerks;
    panel.append(coffeeElement("strong","自動轉屬"+(p.autoElement?"開啟":"關閉")+" · 獨立冷卻減免 "+p.level+"%"));
  }
  const settings=survivorExpeditionSettings(c.id);
  function choice(label,source,value){
    const wrap=coffeeElement("label",label),select=va(source).cloneNode(true);
    select.id="world-"+source;select.value=String(value);
    select.setAttribute("aria-label",label);wrap.append(select);panel.append(wrap);
    return select;
  }
  const speed=choice("倍速","solo-speed",settings.worldSpeed??(practice?settings.towerSpeed??survivorUi.preferences.speed:room.speed));
  const mode=choice("掛機","solo-movement",settings.worldMode??game.towerRun.mode);
  const crowChoices=new Map();
  for(const key of survivorCrowKeys(game)){
    const name=survivorUpperData[key].name;
    const wrap=coffeeElement("label",name),select=document.createElement("select");
    select.id="world-"+key;
    select.setAttribute("aria-label",name+"施放方式");
    select.add(new Option("自動施放","auto"));
    select.add(new Option("手動施放","manual"));
    select.value=settings.worldCrow?.[key]?"manual":"auto";
    wrap.append(select);panel.append(wrap);crowChoices.set(key,select);
  }
  survivorRestoreAttackElements(game,settings);
  const elements=new Map();
  for(const kind of ["wind","converter","arrow","spirit","integration","shape","mado","fist","fragment","crest","enemyCrest"]){
    const select=document.createElement("select");
    select.id="world-attack-"+kind;
    elements.set(kind,select);
    panel.append(select);
  }
  survivorBindAttackElementSelectors(game,"world-attack-",()=>!started);
  const supplies=practice?survivorPracticeSupplies(c,room.target,"world"):null;
  let power,life;
  if(practice){
    ({power,life}=supplies);
    panel.append(supplies.box);
  }else{
    power=document.createElement("input");life=document.createElement("input");
    const bag=Pt().capsuleState?.bag,stock=bag?.life??0;
    const label=coffeeElement("label","戰鬥藥 ×1（持有 "+(bag?.power??0)+"）");
    power.type="checkbox";power.disabled=!bag?.power;label.append(power);
    const lifeLabel=coffeeElement("label","小型生命水 ×1（持有 "+stock+"）");
    life.type="checkbox";life.id="world-life";life.disabled=!Number.isSafeInteger(stock)||stock<1;
    lifeLabel.append(life);
    const potion=survivorPotionSelector(c);
    potion.id="world-aspd-potion";
    const potionLabel=coffeeElement("label","攻速藥水 · 整場生效");
    potionLabel.htmlFor=potion.id;
    potionLabel.append(potion);
    panel.append(potionLabel,coffeeElement("div","料理"),survivorMealSelector(c),label,lifeLabel);
  }
  panel.append(
    coffeeElement("small","小型生命水每 5 秒回復最大 HP 的 5%，狂怒時無效。"),
    coffeeButton(practice?"開始木樁測試":"開始挑戰 · 01:00",()=>{
      if(started)return;
      room.speed=Number(speed.value);game.towerRun.mode=mode.value;
      const worldCrow={...settings.worldCrow};
      for(const [key,select] of crowChoices)worldCrow[key]=select.value==="manual";
      game.survivorManualCrow={...worldCrow};
      const entry={worldSpeed:room.speed,worldMode:mode.value,worldCrow};
      if(practice){
        for(const [kind,select] of elements)if(!select.hidden)entry[kind]=select.value;
        Object.assign(entry,supplies.read());
      }else survivorRememberExpedition(c.id,entry);
      started=true;panel.close();begin(null,power.checked,false,life.checked,entry);
    }),
    coffeeButton("返回主城",()=>panel.close()));
}
function towerLobby(c){
  if(coffeeTraining||document.querySelector(".infinite-tower"))return;
  if(ce?.inParty()||(typeof survivorParty!=="undefined"&&survivorParty?.active()))return qe("無盡之塔","請先離開隊伍。",[{label:"確定"}]);
  const panel=towerPanel(),rank=coffeeElement("div"),client=towerClient();
  panel.append(coffeeElement("h3","無盡之塔 · 單人挑戰"),
    coffeeElement("div","每次從 1 層開始。每層限時 2 分鐘，超時即失敗。擊殺後等待 5 秒遊戲時間，受倍速影響。若王圖仍在載入，會等到準備完成再出場。下一層首領出現後重新計時。每層 MVP 固定。第 100 層起淘汰前 99 隻，第 200 層起保留 40 隻，之後每百層依序縮至 20、10、5、3、2 隻。可到 Wiki 的遊戲指南查詢各層首領。不疊加其他地圖或首領減傷。"),
    coffeeElement("p","可在選擇寶箱時勾選自動剋屬，套用至本次挑戰結束。"),
    coffeeElement("p","每 10 層提高減傷，超過 181 層仍持續增加。每多一位 9，增幅縮為原本的 1/10。"),
    coffeeElement("div",[1,11,91,181,191,271,281].map(n=>"第 "+n+" 層 "+towerReduction(n)).join("、")+"，依此類推。"),
    coffeeElement("p","每通過 10 層獲得 1 顆 MVP 轉蛋。有王卡的首領固定 0.1% 掉卡，無保底。沒有經驗、Zeny、其他掉落或離線獎勵。死亡或退出保留已得獎勵。"),
    coffeeElement("strong","掉寶加成全部無效。無法攜帶超黏掉寶糖、掉寶糖和掉寶相關寶箱。"),
    coffeeElement("p","入塔前選擇寶箱，所有技能強化自動升滿。結束時若刷新帳號紀錄，排行榜會顯示角色名稱與通關層數。"),
    coffeeElement("p",weeklyPrizes),
    coffeeButton("選擇寶箱",()=>{panel.close();void towerEnter(c)}),coffeeButton("返回",()=>panel.close()),
    coffeeElement("h3","本週最高通關紀錄 · 前 100 名"),rank);
  rank.textContent=client?"讀取中…":"登入後可查看排行榜及上傳紀錄。";
  if(client)client.towerBoard().then(board=>{
    const list=document.createElement("ol");
    rank.textContent=board.best?"個人最高 "+board.best+" 層 · 第 "+board.position+" 名 · "+(board.job||"職業未記錄"):"尚無個人紀錄";
    for(const row of board.leaders){
      const li=document.createElement("li");
      li.append(coffeeElement("span",row.position+"　"+row.hero+" · "+(row.job||"職業未記錄")),coffeeElement("b",row.cleared+" 層"));
      list.append(li);
    }
    rank.append(list);
  }).catch(()=>rank.textContent="暫時無法讀取排行榜。");
}
function survivorRegisterInfiniteTower(town,current){
  town.addNpc("worldGuide","npc_king","世界首領使者","挑戰世界首領",211,910,0,()=>{
    const c=current();
    if(c)worldLobby(c);
  });
  town.addNpc("infiniteGuide","npc_tower","無盡之塔引導員","挑戰無盡之塔",211,910,0,()=>{
    const c=current();
    if(c)towerLobby(c);
  });
}
function towerSupplies(wallet,value,power,life=false){
  const meal=survivorTakeMeal(wallet,value);
  const bag=wallet.capsuleState?.bag;
  const take=(key,selected)=>{
    if(!selected||!Number.isSafeInteger(bag?.[key])||bag[key]<1)return false;
    if(!--bag[key]&&wallet.capsuleState.ready)wallet.capsuleState.ready[key]=false;
    return true;
  };
  return {meal,used:take("power",power),usedLife:take("life",life)};
}
function towerSetup(c,begin,cancel){
  const panel=towerPanel(),items={};
  const saved=survivorExpeditionSettings(c.id).towerItems;
  let started=false;
  panel.onclose=()=>{panel.remove();if(!started)void cancel()};
  const select=(label,values,target,key)=>{
    const row=coffeeElement("label",label),input=document.createElement("select");
    for(const [id,name] of values)input.add(new Option(name,id));
    if(values.some(([id])=>id===saved?.[key]))input.value=saved[key];
    target[key]=input.value;
    input.onchange=()=>{
      target[key]=input.value;
      survivorRememberExpedition(c.id,{towerItems:{...items}});
    };
    row.append(input);panel.append(row);
  };
  panel.append(coffeeElement("h3","寶箱 · 選擇後直接升滿"),coffeeElement("div","掉寶道具停用。相同效果仍共用上限。"));
  for(const [slot,title] of Object.entries(towerSlots))
    select(title,towerItems(slot).map(it=>[it.id,d(it.name)]),items,slot);
  const state=Pt().capsuleState,power=document.createElement("input");
  power.type="checkbox";power.id="tower-power";
  power.disabled=!(state?.bag?.power>0);
  power.checked=!power.disabled&&!!state.ready?.power;
  const label=coffeeElement("label","戰鬥藥 ×1（持有 "+(state?.bag?.power??0)+"）");
  label.append(power);
  panel.append(coffeeElement("h3","入塔補給 · 每次挑戰只消耗一次"),survivorMealSelector(c),label,
    coffeeElement("div","料理與一般關卡共用選擇。戰鬥藥提升全階級物傷及 MATK 各 5%，最大 HP −3%。兩者持續到挑戰結束。"));
  const auto=document.createElement("input"),autoLabel=coffeeElement("label","自動剋屬 · 本次挑戰全程生效");
  auto.type="checkbox";auto.id="tower-auto-element";
  auto.setAttribute("aria-describedby","tower-auto-help");
  autoLabel.append(auto);
  const help=coffeeElement("small","普攻與技能依首領當前防禦屬性與等級，套用最高相剋倍率。例如無屬性魔法打念屬性首領，仍吃無屬性魔法增傷，倍率按念打念計算。不改變武器或技能屬性，也不影響無視屬性的傷害和玩家受到的傷害。");
  help.id="tower-auto-help";
  panel.append(autoLabel,help);
  panel.append(coffeeElement("h3","技能 · 全方向自動升滿"),coffeeElement("div","普攻與攜帶技能的所有適用強化都會升滿。傷害與其他無固定次數上限的項目套用 15 次最高品質強化，魔力巔峰保留自選等級。塔內不再升級。"));
  panel.append(coffeeButton("開始挑戰",()=>{started=true;panel.close();begin(items,power.checked,auto.checked)}),coffeeButton("返回主城",()=>panel.close()));
}
function towerEquip(c){
  const load=yg(c);
  for(const ranks of [load.survivorAttackRanks,load.survivorSupportRanks])for(const id of Object.keys(ranks??{})){
    if(id==="ro_ag_climax")continue; // Player selects a variant, not a potency tier.
    const max=survivorRenewal[id]?.rank;
    if(max>0)ranks[id]=max;
  }
  return load;
}
function towerControls(room,run,finish){
  const panel=va("solo-battle-options"),speed=va("solo-speed"),mode=va("solo-movement");
  const controls=[speed,mode].map(input=>({input,value:input.value,change:input.onchange}));
  panel.classList.remove("party-cards");
  panel.classList.add("tower-controls");
  const game=room.game;
  if(game)survivorBindCrowControls(game,()=>coffeeTraining===room&&!room.paused&&run.intermission==null,
    run.world?(key,manual)=>survivorRememberExpedition(room.id,{worldCrow:{...survivorExpeditionSettings(room.id).worldCrow,[key]:manual}}):null);
  panel.hidden=false;
  speed.value=String(room.speed);
  mode.value=run.mode;
  speed.onchange=()=>{
    room.speed=Number(speed.value);
    survivorRememberExpedition(room.id,run.world?{worldSpeed:room.speed}:{towerSpeed:room.speed});
  };
  mode.onchange=()=>{run.mode=mode.value;if(run.world)survivorRememberExpedition(room.id,{worldMode:mode.value})};
  const exit=va("finish-btn");
  exit.textContent="結束挑戰";
  exit.onclick=finish;
  gt("finish-btn");
  return ()=>{
    panel.hidden=true;
    panel.classList.remove("tower-controls");
    const crow=va("solo-crow-controls");
    crow.replaceChildren();crow.hidden=true;
    for(const {input,value,change} of controls){
      input.value=value;
      input.onchange=change;
    }
  };
}
// Keep original compressed images in this room. Uploading every decoded atlas
// at once can exhaust GPU memory. Decode only a short queue ahead.
function towerSheet(id){return re.sheets.get(Xe[id].sprite??id)}
async function towerPreload(pool,cache,progress,retry){
  const sheets=[...new Set(pool.map(towerSheet))];
  if(sheets.includes(undefined))throw Error("找不到 MVP 圖像資料");
  const files=new Map();
  for(const sheet of sheets){
    if(sheet.loaded)continue; // shared character/pet assets
    if(!files.has(sheet.url))files.set(sheet.url,[]);
    files.get(sheet.url).push(sheet);
  }
  const entries=[...files];
  progress(0,entries.length);
  for(let i=0;i<entries.length;i+=6){
    let pending=entries.slice(i,i+6),attempt=0;
    while(pending.length){
      const results=await Promise.allSettled(pending.map(async([url,group])=>{
        const response=await fetch(url,{signal:AbortSignal.timeout(30000)});
        if(!response.ok)throw Error(String(response.status));
        const file=await response.blob();
        if(!file.size)throw Error("empty");
        // The loader unloads by URL. Share bytes, but isolate each sheet's cache key.
        for(const sheet of group){
          const local=URL.createObjectURL(file);
          cache.push({url,sheet,local});
          sheet.url=local+"#tower.png";
        }
      }));
      pending=pending.filter((_,j)=>results[j].status==="rejected");
      if(!pending.length)break;
      if(!retry)throw results.find(r=>r.status==="rejected").reason;
      if(!await retry(attempt++))return false;
    }
    progress(Math.min(i+6,entries.length),entries.length);
  }
}
function towerRelease(cache){
  for(const {url,sheet,local} of cache){
    sheet.unload();
    sheet.url=url;
    URL.revokeObjectURL(local);
  }
  cache.length=0;
}
async function towerEnter(character,world=null){
  if(coffeeTraining||ce?.inParty()||(typeof survivorParty!=="undefined"&&survivorParty?.active()))return;
  if(world?.arena==="worldB"&&!await customAuthorize(character.id))return customDenied();
  const c=structuredClone(character),recordJob=Ju(c),client=towerClient(),account=client?.account?.id;
  const room=coffeeTraining={id:c.id,rewardSettings:{},paused:true,speed:survivorExpeditionSettings(c.id).towerSpeed??survivorUi.preferences.speed};
  const cache=[];
  let session,game,hud,tick,ending=false;
  const upcoming=[];
  const exit=async()=>{
    if(coffeeTraining!==room)return;
    coffeeTraining=null;
    if(tick)Es.ticker.remove(tick);
    room.restoreControls?.();
    hud?.destroy();
    document.querySelector(".solo-berserk-notice")?.remove();
    survivorCloseMonsterInfo();
    game?.destroy();
    await Promise.all(upcoming.map(x=>x.ready));
    towerRelease(cache);
    ve("loading");
    await os(c.id);
  };
  const finish=()=>{
    if(ending||coffeeTraining!==room)return;
    ending=true;room.paused=true;
    const run=game.towerRun;
    const panel=towerPanel(),message=coffeeElement("div","確認個人紀錄中…");
    const outcome=run.timedOut?"第 "+run.floor+" 層超時失敗":game.player.dead?"挑戰失敗":"結束挑戰";
    if(world)panel.append(coffeeElement("h3",run.timedOut?"挑戰完成 · 00:00":"未完成 60 秒挑戰"),
      coffeeElement("div","最高 DPS　"+worldNumber(run.peak)),message,coffeeButton("返回主城",()=>panel.close()));
    else panel.append(coffeeElement("h3",outcome+" · 通過 "+run.cleared+" 層"),
      coffeeElement("div","MVP 轉蛋 × "+run.capsules),
      coffeeElement("div","王卡 · "+(run.cards.map(id=>jt(id)).join("、")||"無")),message,
      coffeeButton("返回主城",()=>panel.close()));
    if(typeof survivorReportPanel==="function")survivorReportPanel(game,panel,true);
    panel.onclose=()=>{panel.remove();void exit()};
    if(!client||world&&!run.timedOut){message.textContent="";return}
    const report=()=>towerReport(client,account,c.name,world?run.peak:run.cleared,recordJob,c.id,session)
      .then(text=>message.textContent=text).catch(()=>message.replaceChildren("紀錄未同步。",coffeeButton("重試",report)));
    void report();
  };
  const fail=err=>{
    room.paused=true;
    console.error(err);
    const panel=towerPanel();
    panel.append(coffeeElement("h3","挑戰暫停"),coffeeElement("div",err.message),coffeeButton("返回主城",()=>panel.close()));
    panel.onclose=()=>{panel.remove();void exit()};
  };
  try{
    const loading=world?"準備世界首領…":"準備無盡之塔…";
    document.querySelector("#loading .loading-text").textContent=loading;gt("loading");
    session=world||await client.towerBoard();
    session.arena=world?(world.arena==="worldB"?"worldB":"world"):"tower";
    Ws();Gt.hide();prepareTrainingAssets(re,Hf,survivorCompactArena);
    const load=world?yg(c,undefined,session.arena==="worldB"):towerEquip(c),pet=Zn(c);
    const [sheets]=await Promise.all([Ta(Cn(c),c.look,Qs(c)),re.loadMap(survivorCompactArena),
      re.loadSheets([...new Set(["fx_angelwing","fx_angelfeather",...(pet?[Wo(oo(pet))]:[])])]),
      survivorPreloadCombatEffects(load)]);
    const pool=world?[world.boss]:towerPool(),label=document.querySelector("#loading .loading-text");
    const loaded=await towerPreload(pool,cache,(n,total)=>{label.textContent="載入 MVP 素材 "+n+" / "+total},
      attempt=>survivorWaitForAssets(label,"MVP 素材載入失敗",attempt));
    if(loaded===false)return exit();
    label.textContent=loading;
    const noop=()=>{};
    const events={onBosses:noop,onAnnounce:noop,onLoot:noop,onDrop:noop,onGameOver:finish,onLevelUp:noop,onChest:noop,onRoulette:noop,onSkillDeity:noop};
    load.survivorCompactArena=true;
    game=room.game=new Is(Es,Oc(c),sheets,load,events,coffeeTrainingId);
    game.look={look:c.look,equip:Qs(c),promotion:c.promotion};
    game.charExp=new Iw(c);
    const run=towerInit(game,pool,reward=>{
      const next=towerCredit(Pt(),reward);
      Yo(next);
      const actual=Pt();
      if((reward.capsules&&actual.mvpCapsules!==next.mvpCapsules)||(reward.card&&actual.cards[reward.card]!==next.cards[reward.card]))
        throw Error("獎勵儲存失敗，請檢查瀏覽器儲存空間。");
    });
    run.world=!!world;
    if(session.arena==="worldB"){run.worldB=true;gauntletApply(game,c.id)}
    await game.world3d.whenReady();
    let nextFloor=1;
    const prepare=()=>{
      const id=towerDraw(run,nextFloor++),sheet=towerSheet(id);
      return {id,sheet,ready:sheet.load().then(()=>sheet.loaded,()=>false)};
    };
    // Upload the incoming sheet during the break, not on the first attack.
    // Decoding a small rolling set avoids holding dozens of expanded atlases.
    upcoming.push(prepare());
    if(!world)upcoming.push(prepare(),prepare());
    game.world3d.towerRetired=new WeakSet();
    let current;
    const active=()=>!ending&&room===coffeeTraining;
    const warm=async({sheet,ready})=>{
      if(!await ready)throw Error("無法解碼 MVP 素材："+sheet.id);
      if(!active())return;
      const world=game.world3d;
      if(world.loading)await world.whenReady();
      if(!active())return;
      if(sheet.lazySource)world.warmTowerSheet(sheet.lazySource);
      // A decoded bitmap is not necessarily resident on the GPU yet. Poll
      // the WebGL2 fence without blocking input or the intermission timer.
      const gl=world.renderer.getContext();
      const fence=gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE,0);
      if(!fence)throw Error("無法確認王圖載入，請返回主城再試。");
      try{
        gl.flush();
        while(active()){
          const state=gl.clientWaitSync(fence,0,0);
          if(state===gl.WAIT_FAILED||gl.isContextLost())throw Error("王圖載入中斷，請返回主城再試。");
          if(state!==gl.TIMEOUT_EXPIRED)return;
          await new Promise(resolve=>requestAnimationFrame(resolve));
        }
      }finally{gl.deleteSync(fence)}
    };
    const startWarm=entry=>{
      entry.gpu=warm(entry).then(()=>{entry.complete=true},err=>{entry.error=err});
      return entry.gpu;
    };
    await startWarm(upcoming[0]);
    if(upcoming[0].error)throw upcoming[0].error;
    ve("loading");
    const next=()=>{
      try{
        const entry=upcoming[0];
        if(!active())return;
        if(entry.error)throw entry.error;
        const {id,sheet}=entry;
        run.intermission=null;
        towerSpawn(game,id);
        upcoming.shift();
        if(!world)upcoming.push(prepare());
        current=sheet;
        hud.last.sec=NaN;
        va("timer").textContent=world?"01:00":"02:00";
        hud.bosses(game.bosses);
        hud.last.kills=game.kills;
        va("kills").textContent=world?"最高 DPS 0":"第 "+run.floor+" 層";
        room.paused=false;

      }catch(err){if(!ending&&room===coffeeTraining)fail(err)}
    };
    const beginBreak=()=>{
      run.intermission=towerBreakSeconds;
      towerRetire(game);
      game.rebuildGrid();
      hud.bosses([]);
      va("kills").textContent="準備第 "+(run.cleared+1)+" 層";
      va("timer").textContent=towerBreakClock(towerBreakSeconds);
      va("timer").classList.remove("loot","mvp");
      va("timer").title="換層倒數（遊戲時間）";
      if(current?.url?.endsWith("#tower.png")&&!upcoming.some(x=>x.sheet===current)){
        if(current.lazySource){
          game.world3d.towerRetired.add(current.lazySource);
          game.world3d.nextPrune=0;
        }
        current.unload();
      }
      current=null;
      game.renderWorld();
      void startWarm(upcoming[0]);
    };
    tick=room.tick=ticker=>{
      if(room!==coffeeTraining||room.paused)return;
      try{
        // Keep the same simulation, camera, effects and HUD running between
        // floors, including extra frames spent waiting on the GPU fence.
        survivorForeground(game,ticker.deltaMS*room.speed/1000);
        if(ending)return;
        if(run.intermission==null&&!run.boss&&!game.player.dead){beginBreak();return}
        game.renderWorld();
        hud.update();
        if(world){
          va("timer").textContent=towerClock(game).padStart(5,"0");
          survivorPeakFeedback(va("kills"),run.peak,room);
        }
        if(run.intermission!=null&&!game.player.dead){
          const previous=Math.ceil(run.intermission);
          const left=towerBreakTick(run,ticker.deltaMS,room.speed);
          if(!left&&(upcoming[0].complete||upcoming[0].error))next();
          else if(left!==previous)va("timer").textContent=left?towerBreakClock(left):"載入中";
        }
      }catch(err){fail(err)}
    };
    const begin=(items,power,autoElement,life=false)=>{
      try{
        const wallet=Pt(),choice=survivorExpeditionSettings(c.id).meal;
        const {meal,used,usedLife}=towerSupplies(wallet,choice,power,world&&life);
        if(meal){
          game.loadout.applyStats=yg(c,meal,game.loadout.survivorCustomSkills).applyStats;
          game.loadout.survivorMeal=meal.value;
        }
        if(used||usedLife)game.capsuleBuffs={power:used,life:usedLife};
        run.autoElement=autoElement;
        if(world){game.recomputeStats();game.hp=game.stats.maxHp}else towerBuild(game,items);
        if(used||usedLife||meal?.cost)capsuleSave(wallet);
        if(choice&&!meal)survivorMealWarning();
        // Mount the same HUD as expeditions, without enabling normal save/retry logic.
        hud=new J6(game,c.name,sheets);
        room.restoreControls=towerControls(room,run,finish);
        survivorBerserkNotice(game,document.body);
        Es.ticker.add(tick);
        void next();
      }catch(err){fail(err)}
    };
    if(world)worldSetup(game,c,begin,exit,room);else towerSetup(c,begin,exit);
  }catch(err){fail(err)}
}
