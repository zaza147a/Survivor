const survivorBossRaces={Formless:"無形",Undead:"不死",Brute:"動物",Plant:"植物",Insect:"昆蟲",Fish:"魚貝",Demon:"惡魔",DemiHuman:"人形",Angel:"天使",Dragon:"龍"};
const survivorBossSizes={Small:"小型",Medium:"中型",Large:"大型"};
// This source is appended to the generated Coffee client for the static solo build.
let survivorUi = null;
let survivorRetryTarget = null;
let survivorRetryTimer = 0;
const survivorRetryTotals = new WeakMap();
const survivorRunSales = new WeakMap();
const survivorPityAwards = new WeakMap();
const christmasWins=new WeakSet();

function survivorMvpCard(nativeId){
  if(nativeId?.startsWith?.("raid_"))return; // No raid pity, even on a natural drop.
  const monster=survivorMonsterCatalog[survivorMonsterMapping[nativeId]];
  const card=mvpCardId(monster,survivorOriginalDropItems);
  if(card&&Zt[card])return {id:monster.Id,card};
}

function survivorMaterialLabel(counts){
  return Object.entries(counts??{}).filter(([id,n])=>n>0&&survivorRaidMaterials[id]).map(([id,n])=>survivorRaidMaterials[id]+" × "+n).join(" · ");
}
function survivorCapsuleBadge(){
  const tokens=Pt().zenyTokens??0;
  return (tokens?`<span class="solo-capsules">一億 Zeny 代幣 × ${tokens.toLocaleString()}</span> `:"")+`<span class="solo-capsules" title="一般地圖與黑炎王座每隻 MVP 1 顆，其他副本每場每擊敗 3 隻首領 1 顆。所有角色共用，在城鎮 MVP 轉蛋機選擇頭獎。" style="display:inline-flex;align-items:center;padding:4px 10px;border-radius:12px;white-space:nowrap;font-weight:bold;background:#fff3cf;color:#744308">MVP 轉蛋 × ${(Pt().mvpCapsules??0).toLocaleString()}</span>`;
}
function survivorCapsuleCount(kills,mvps){
  const counts=new Map(kills);
  for(const id of mvps??[])if(!counts.has(id))counts.set(id,1);
  let n=0;
  for(const [id,count] of counts)if(Number.isSafeInteger(count)&&count>0&&!id.startsWith("raid_")&&survivorMonsterCatalog[survivorMonsterMapping[id]]?.Modes?.Mvp)n+=count;
  for(const route of survivorRaids){
    const cleared=route.bosses.filter(id=>counts.get(id)>0).length;
    n+=route.material===980099?cleared:Math.floor(cleared/3);
  }
  return n;
}
function survivorSettleMvpCards(character,result,wallet=Pt()){
  if(character.dev||character.id==="dev"||result.skipped||!supportsTimedSoloExpedition(pt[result.stage]))return;
  const defeated=new Set(result.mvps??[]);
  for(const [id,count] of Object.entries(result.killsBy??{}))if(count>0)defeated.add(id);
  const bosses=[...defeated].map(survivorMvpCard).filter(Boolean);
  const capsules=survivorCapsuleCount(Object.entries(result.killsBy??{}),result.mvps);
  const rewards=capsules?{mvpCapsules:(wallet.mvpCapsules??0)+capsules}:{};
  if(result.win&&!result.towerRun&&!result.worldBoss&&christmasActive(result.completedAt)){
    const state={...wallet.capsuleState},event={...state.christmas26};
    event.count=(event.count??0)+1;
    rewards.capsuleState={...state,christmas26:event};
    if(result.loot)christmasWins.add(result.loot);
  }
  const gain=id=>{
    rewards.raidMaterials??={...wallet.raidMaterials};
    rewards.raidMaterials[id]=(rewards.raidMaterials[id]??0)+1;
  };
  for(const id of result.raidDrops??[])if(survivorRaidMaterials[id])gain(id);
  for(const route of survivorRaids){
    const legacy=route.previousCount&&result.raidFinal===route.bosses[route.previousCount-1];
    const required=legacy?route.bosses.slice(0,route.previousCount):route.bosses;
    if(result.win&&required.every(id=>defeated.has(id)))gain(route.material);
  }
  if(!bosses.length)return rewards;
  const {next,guaranteed}=settleMvpCards(wallet.mvpPity,bosses,result.cards);
  if(guaranteed.length){
    result.cards.push(...guaranteed);
    survivorPityAwards.set(result.cards,guaranteed);
  }
  return {...rewards,mvpPity:next};
}

function survivorShowPity(box,nativeId,game){
  const boss=survivorMvpCard(nativeId);
  box.hidden=!boss;
  box.replaceChildren();
  if(!boss)return;
  const n=mvpCardMisses(Pt().mvpPity,boss.id);
  const label=document.createElement("label"),bar=document.createElement("progress");
  label.textContent=jt(boss.card)+" 保底 · "+n+" / "+mvpCardLimit;
  bar.max=mvpCardLimit;
  bar.value=n;
  bar.setAttribute("aria-label",label.textContent);
  const hint=document.createElement("strong");
  if(survivorPityAwards.get(game?.runCards)?.includes(boss.card))hint.textContent="本場保底獲得！進度已重置";
  else if(game?.survivorLoot?.settled&&game.runCards.includes(boss.card))hint.textContent="本場已出卡，進度已重置";
  else hint.textContent=n===mvpCardLimit-1?"下次擊敗必得卡片！":"再擊敗 "+(mvpCardLimit-n)+" 次必得，提前出卡即歸零";
  box.append(label,bar,hint);
}

function survivorBindLootPanel(){
  const panel=document.getElementById("solo-loot"), list=panel.querySelector("section");
  const summary=document.getElementById("solo-loot-summary");
  let timer, lastGame, lastKey;
  const seenBossCards=new Map();
  function render(){
    const game=W;
    if(!game?.survivorLoot){panel.hidePopover();return;}
    const {previous,settled}=game.survivorLoot;
    const key=[!!settled,!!survivorUi.preferences.sellSpecial,survivorUi.preferences.autoSellQuality,JSON.stringify(survivorUi.preferences.sellRule),survivorUi.preferences.sellKeep?.join(","),survivorUi.preferences.dropGoals?.join(","),game.runLoot.length,game.runCards.length,game.runEggs.length,game.raidDrops?.length??0].join(":");
    const changed=lastGame!==game||lastKey!==key;
    if(!settled&&changed){
      const plan=survivorSalePlan(st(game.survivorSettingsId),{loot:game.runLoot,zeny:runZenyIncome(game)});
      // Preview the kept gear without crediting sales before settlement.
      game.survivorLoot.preview={kept:plan.kept};
    }
    const totals=settled??retryLootSnapshot(previous,game,game.survivorLoot.preview,shadowBook);
    const capsules=totals.capsules??((previous?.capsules??0)+survivorCapsuleCount(game.killsBy,game.mvpsKilled));
    summary.textContent=(settled?"已結算 "+totals.runs+" 場":"第 "+totals.runs+" 場進行中")+
      (totals.snow?" · ❄ 聖誕雪花 × "+totals.snow:"")+
      (capsules?" · MVP 轉蛋 × "+capsules:"")+" · 累積局外收入 "+totals.zeny.toLocaleString()+" Zeny"+
      (settled?"":" · 本場取得 "+runZenyIncome(game).toLocaleString()+"（1:1，開箱不扣）");
    if(!changed)return;
    if(game.script?.survivorRaid){
      const raid=game.script.survivorRaid;
      const index=Math.min(raid.bosses.length,game.nextBoss);
      summary.textContent+=" · "+raid.name+" "+index+"/"+raid.bosses.length;
      if(settled&&raid.bosses.every(id=>game.mvpsKilled.includes(id)))summary.textContent+=" · 通關 "+survivorRaidMaterials[raid.material]+" × 1";
    }
    const options=game.script?.survivorExpedition;
    survivorShowPity(document.getElementById("solo-loot-pity"),options?.finalId??options?.mvpId,game);
    if(lastGame!==game)seenBossCards.clear();
    lastKey=key;
    lastGame=game;
    const rows=[];
    for(const {kind,id,quality,count} of totals.items.values()){
      const card=kind==="卡片";
      const row=document.createElement("article");
      const shadow=kind==="影子裝備",material=kind==="材料";
      if(shadow||material)row.innerHTML=shadow?shadowItemIcon(id):shadowMaterialIcon(id);
      else{
        const icon=document.createElement("img");
        icon.src=card?Ca(id):Ee(id);
        icon.alt="";
        row.append(icon);
      }
      const info=document.createElement("span"),detail=document.createElement("small");
      info.textContent=shadow?shadowBook[id].name:material?shadowMaterialName(id):card?jt(id):to(id,"");
      detail.textContent=[kind,Ue[quality]?.name].filter(Boolean).join(" · ");
      if(card&&survivorAlbumKind(Number(id))==="boss"){
        row.classList.add("sv-boss-card");
        if(count>(seenBossCards.get(id)??0))row.classList.add("sv-new-card");
        seenBossCards.set(id,count);
        detail.textContent="MVP 卡片";
      }
      info.append(detail);
      const qty=document.createElement("b");
      qty.textContent="× "+count;
      row.append(info,qty);
      rows.push(row);
    }
    if(typeof survivorLootGoals!=="undefined")survivorLootGoals.markLoot(rows,totals.items);
    list.replaceChildren(...(rows.length?rows:["尚無保留物品"]));
  }
  panel.addEventListener("toggle",()=>{
    clearInterval(timer);
    lastGame=null;
    if(panel.matches(":popover-open")){
      render();
      timer=setInterval(()=>{if(!document.hidden)render()},500);
    }
  });
}
let survivorCardKind = "skill",survivorCustomCards=false;

function survivorStarterJob(job) {
  return job === "taekwon" || job === "ninja" || job === "gunslinger";
}

function survivorNormalRun(game) {
  return survivorCardRun(game) && !game.coop;
}

function survivorCardRun(game) {
  return !!survivorUi && !!game && !game.story && !game.endless
    && !game.replayMoves && game.stageId !== coffeeTrainingId && !pt[game.stageId]?.arena;
}

function survivorOpenCardSettings(custom){
 const dialog=document.getElementById("solo-card-dialog");
 if(dialog.open)return;
 const {game}=survivorSkillOptionsContext();
 survivorCustomCards=custom??!!(game&&gauntletMode(game));
 survivorRenderSkillOptions();
 dialog.showModal();
}
function survivorMount() {
  const dialog=document.getElementById("solo-card-dialog");
  document.body.append(dialog);
  document.getElementById("solo-settings-close").onclick=()=>dialog.close();
  dialog.addEventListener("keydown",event=>{
    if(event.key==="Escape"){event.preventDefault();event.stopPropagation();dialog.close();}
  });
  survivorMountDropTips();
  document.addEventListener("sale-rule",()=>survivorEditSaleRule());
  document.querySelectorAll("[data-sale-rule]").forEach(b=>b.onclick=()=>survivorEditSaleRule());
  document.addEventListener("visibilitychange",survivorClockVisibility);
  survivorUi = bindSoloControls({
    skillKey:survivorSupportPreferenceKey,upperRoutes,
    historyOwner:()=>typeof survivorCloud!=="undefined"?survivorCloud?.client?.account?.id:null,
    onSaveError:()=>{if(typeof survivorOptionsError==="function")survivorOptionsError()},
    storage: localStorage,
    onSpeed(speed) {
      if (survivorNormalRun(W) && W.state !== "over") oW(speed);
    },
    onCards(enabled) {
      if (!survivorCardRun(W) || W.state === "over") return;
      W.autoPick = enabled;
      if (!enabled || W.state !== "levelup") return;
      if (W.hand?.level?.length) survivorAutoLevel(W, W.hand.level);
      if (W.hand?.chest?.length) survivorAutoChest(W, W.hand.chest);
    },
    onRetry: survivorScheduleRetry,
  });
  survivorBindLootPanel();
  if(typeof survivorLootGoals!=="undefined")survivorLootGoals.mountSettings();
  for(const button of dialog.querySelectorAll("[data-card-area]")){
    button.onclick=()=>{
      const custom=button.dataset.cardArea==="custom";
      if(custom===survivorCustomCards)return;
      survivorCustomCards=custom;
      document.getElementById("solo-skill-panel").scrollTop=0;
      document.getElementById("solo-options-pane").scrollTop=0;
      survivorRenderSkillOptions();
    };
  }
  for (const button of document.querySelectorAll("#solo-card-kind [data-solo-kind]")) {
    button.onclick = () => {
      if (survivorCardKind === button.dataset.soloKind) return;
      survivorCardKind = button.dataset.soloKind;
      document.getElementById("solo-skill-panel").scrollTop = 0;
      document.getElementById("solo-options-pane").scrollTop = 0;
      survivorRenderSkillOptions();
    };
  }
}

function survivorExpeditionSettings(id){
  return survivorUi?.preferences?.expeditions?.[id]??{};
}
function survivorRememberExpedition(id,patch){
  if(!survivorUi||!id||id==="dev")return;
  survivorUi.update({expeditions:{...survivorUi.preferences.expeditions,[id]:{...survivorExpeditionSettings(id),...patch}}});
}
function survivorSelectCardJob(character,game){
  // Bind the live route, not the town tab, character unlocks or shared map ID.
  return survivorUi.setJob(character,game.classDef.id,!!gauntletMode(game));
}
// Restoring a checkpoint can synchronously reopen a saved level-up or chest.
function survivorBindRunCards(game,character){
  if(!character||!survivorCardRun(game))return;
  game.survivorCardJob=survivorSelectCardJob(character,game);
  game.autoPick=survivorUi.preferences.autoCards;
}
function survivorBerserkNotice(game,host){
  if(!host)return;
  host.querySelector(".solo-berserk-notice")?.remove();
  if(!survivorBerserkBlocks(game))return;
  const notice=document.createElement("div");
  notice.className="solo-berserk-notice";
  notice.setAttribute("role","status");
  notice.textContent="狂怒之槍生效中，無法施放技能，只能普攻。";
  notice.style.cssText="position:fixed;z-index:560;top:28%;left:50%;transform:translateX(-50%);width:max-content;max-width:86vw;box-sizing:border-box;padding:10px 16px;border-radius:12px;background:#421b29ed;color:#ffedc7;border:1px solid #ffbc78;font:bold 16px/1.5 system-ui;text-align:center;pointer-events:none";
  host.append(notice);
  setTimeout(()=>notice.remove(),5000);
}
function survivorMealWarning(){
  const warning=document.createElement("div");
  warning.setAttribute("role","status");
  warning.textContent="Zeny 不足，本場不使用料理。下場仍會檢查原選擇。";
  warning.style.cssText="position:fixed;z-index:560;top:16%;left:50%;transform:translateX(-50%);width:max-content;max-width:86vw;padding:10px;border-radius:10px;background:#421b29ed;color:#ffedc7;pointer-events:none";
  document.body.append(warning);
  setTimeout(()=>warning.remove(),4500);
}
// TF_BACKSLIDING Lv.1 moves back five cells, following the same safety rules as slides.
function survivorBackslide(game){
  if(!game.stats?.ext?.renewalLoadout?.strategySlide)return false;
  const p=game.player,b=game.bounds,{x:dx,y:dy}=game.fourDirection??{x:0,y:1};
  for(let i=5;i>0;i--){
    const x=p.x-32*i*dx,y=p.y-32*i*dy;
    if(b&&(x<b.x0||x>b.x1||y<b.y0||y>b.y1))continue;
    if(game.walk?.lineClear&&!game.walk.lineClear(p.x,p.y,x,y)||game.walk?.walkable&&!game.walk.walkable(x,y)||!survivorSkillLandingSafe(game,x,y))continue;
    Object.assign(p,{x,y});return true;
  }
  return false;
}
function survivorCrowKeys(game){
  return ["GC_DARKCROW","SHC_FATAL_SHADOW_CROW"].filter(key=>game.weapons?.some(w=>w.id===survivorUpperData[key].id));
}
function survivorBindCrowControls(game,active=()=>W===game,remember=null,crowBar=document.getElementById("solo-crow-controls")){
  if(crowBar){
    crowBar.replaceChildren();
    for(const key of survivorCrowKeys(game)){
      const skill=survivorUpperData[key],w=game.weapons?.find(w=>w.id===skill.id);
      if(!w)continue;
      const row=document.createElement("div"),mode=document.createElement("button"),cast=document.createElement("button");
      row.style.cssText="display:flex;gap:4px;margin:3px 0";
      mode.className=cast.className="ro-btn small";cast.style.flex="1";
      const modes=game.survivorManualCrow??={};
      function draw(){
        mode.textContent=modes[key]?"手動":"自動";cast.textContent=skill.name;cast.disabled=!modes[key];
        mode.setAttribute("aria-label",skill.name+"切換自動或手動");mode.setAttribute("aria-pressed",String(!!modes[key]));
      }
      mode.onclick=()=>{modes[key]=!modes[key];delete game.crowOrders?.[key];remember?.(key,modes[key]);draw()};
      cast.onclick=()=>{
        if(!active()||game.state!=="playing"||game.player.dead||!modes[key])return;
        if(w.timer>0||w.casting){cast.textContent=skill.name+" · 冷卻中"}
        else{
          (game.crowOrders??={})[key]=game.time+3;
          cast.textContent=skill.name+" · 待施放";
        }
        setTimeout(draw,1000);
      };
      draw();row.append(mode,cast);crowBar.append(row);
    }
    crowBar.hidden=!crowBar.children.length;
  }
}
function survivorApplyBattleOptions(game,previous,characterId,savedElements,retrySeconds) {
  game.survivorNoticePending=survivorBerserkBlocks(game);
  const character=st(characterId)??Ht;
  const lootButton=document.querySelector('.solo-view[popovertarget="solo-loot"]');
  if(lootButton)lootButton.hidden=!!game.script?.survivorRaid?.custom;
  survivorBindRunCards(game,character);
  if(survivorNormalRun(game)){
    if(game.script?.survivorRaid?.custom)gauntletApply(game,characterId);
    else game.survivorLoot={previous};
    if(game.loadout?.mealSkipped)survivorMealWarning();
    game.survivorSettingsId=characterId;
    if(typeof survivorLootGoals!=="undefined"&&!previous&&!savedElements&&!game.time&&!character?.dev)survivorLootGoals.visit(game.script?.survivorExpedition);
    const saved=survivorExpeditionSettings(characterId);
    for(const kind of ["wind","arrow","converter","endow","mado","spirit","integration","fragment","fist","shape","crest","enemyCrest"]){
      if(kind==="endow"&&savedElements)continue; // Restored from the run snapshot, not next-run preferences.
      const element=savedElements?.[kind]??saved[kind];
      if(typeof element==="string"&&survivorSelectAttackElement(game,kind,element)&&element!==saved[kind])
        survivorRememberExpedition(characterId,{[kind]:element});
    }
  }
  survivorCloseMonsterInfo();
  const relocation=document.getElementById("solo-relocation");
  if(relocation){
    relocation.hidden=!survivorHasRelocation(game);
    relocation.onclick=()=>{if(W===game)survivorManualRelocation(game);};
  }
  const hide=document.getElementById("solo-pet-hide");
  if(hide){
    hide.hidden=!game.stats?.ext?.renewalLoadout?.petEffects?.hide;
    hide.onclick=()=>{if(W===game)petHide(game);};
  }
  const slide=document.getElementById("solo-backslide");
  if(slide){
    slide.hidden=!game.stats?.ext?.renewalLoadout?.strategySlide;
    slide.onclick=()=>{
      if(W===game&&game.state==="playing"&&!game.player.dead)survivorBackslide(game);
    };
  }
  for(const key of ["nc_f_sideslide","nc_b_sideslide","sa_castcancel"]){
    const button=document.getElementById("solo-"+key);
    if(!button)continue;
    button.hidden=!game.weapons?.some(w=>w.id==="ro_"+key);
    button.onclick=()=>{
      if(W!==game||game.state!=="playing"||game.player.dead)return;
      if(key==="sa_castcancel"){
        const casting=game.weapons.find(w=>w.casting);
        if(casting)casting.endCast(game,false);
      }else if(game.survivorMado==="on")game.fourSlide={key:key.toUpperCase(),until:game.time+3};
    };
  }
  survivorBindCrowControls(game);
  const destruct=document.getElementById("solo-destruct");
  if(destruct){
    destruct.hidden=!game.weapons?.some(w=>w.id==="ro_nc_selfdestruction");
    destruct.onclick=()=>{
      if(W!==game||game.state!=="playing"||game.player.dead||game.survivorMado!=="on")return;
      game.manualDestructUntil=game.time+3;
    };
  }
  const estimation=document.getElementById('solo-estimation');
  if(estimation){estimation.hidden=!game.loadout?.survivorEstimation;estimation.onclick=()=>{if(W===game&&!survivorManualEstimation(game))estimation.title='附近沒有可查詢的怪物';};}
  for(const id of ["ro_ht_removetrap","ro_ht_springtrap"]){const button=document.getElementById("solo-"+id);if(button){button.hidden=!game.weapons?.some(w=>w.id===id);button.onclick=()=>{if(W===game&&!survivorManualTrapRemoval(game,id))button.title="附近沒有可解除的陷阱";};}}
  survivorBindAttackElementSelectors(game);
  survivorBindFieldSelector(game);
  survivorBindHindsightSelector(game);
  const normal = survivorNormalRun(game);
  const panel = document.getElementById("solo-battle-options");
  panel.hidden = !survivorCardRun(game);
  panel.classList.toggle("party-cards", !!game.coop);
  if(survivorBerserkBlocks(game)){
    for(const id of ["solo-pet-hide","solo-backslide","solo-nc_f_sideslide","solo-nc_b_sideslide","solo-sa_castcancel","solo-destruct","solo-relocation","solo-estimation","solo-ro_ht_removetrap","solo-ro_ht_springtrap","solo-element-field","solo-hindsight"]){
      const button=document.getElementById(id);
      if(button)button.hidden=true;
    }
  }
  if (!normal) return;
  oW(survivorUi.preferences.speed);
  survivorClockStart(game,retrySeconds);
}

function survivorBindHindsightSelector(game){
  const selector=document.getElementById("solo-hindsight");
  if(!selector)return;
  const weapon=game.weapons.find(w=>w.id==="hindsight");
  const ids=weapon?survivorHindsightOptions(game,survivorBaseSkillRank(game,weapon)):[];
  selector.hidden=!ids.length;
  selector.replaceChildren();
  for(const id of ids){
    const option=document.createElement("option");
    option.value=id;option.textContent="自動念咒："+survivorRenewal[id].name;selector.append(option);
  }
  if(!ids.includes(game.survivorHindsightChoice))game.survivorHindsightChoice=ids[0];
  selector.value=game.survivorHindsightChoice??"";
  selector.onchange=()=>{if(W===game&&ids.includes(selector.value))game.survivorHindsightChoice=selector.value;};
}
function survivorBindAttackElementSelectors(game,prefix="solo-attack-element-",active=()=>W===game){
  const names={neutral:"無",fire:"火",water:"水",wind:"風",earth:"地",holy:"聖",dark:"暗",ghost:"念",poison:"毒","":"不使用"};
  for(const [kind,label,field] of [["spirit","召喚精靈","survivorElementalSpirit"],["fist","魔力拳","survivorFist"],["shape", "形態轉換", "survivorShape"],["crest", "自身紋章", "survivorCrest"],["enemyCrest", "對敵紋章", "survivorEnemyCrest"],["fragment","榴彈碎片","survivorFragment"],["integration","元素整合","survivorIntegration"],["mado","魔導機甲","survivorMado"],["wind","溫暖的風","survivorMildWind"],["endow","武器賦予","survivorWeaponEndow"],["converter","肯貝特","survivorConverterElement"],["arrow","箭矢","survivorArrowElement"]]){
    const selector=document.getElementById(prefix+kind);
    if(!selector)continue;
    const options=survivorElementOptions(game,kind);
    selector.hidden=!options.length;
    selector.replaceChildren();
    if(kind==="arrow"&&!game[field]){const placeholder=document.createElement("option");placeholder.value="";placeholder.textContent="箭矢：原始屬性";placeholder.disabled=true;selector.append(placeholder);}
    if(kind==="wind")selector.title="戰鬥中可隨時切換已學會的屬性，優先於肯貝特生效。";
    for(const [index,element] of options.entries()){
      const option=document.createElement("option");
      option.value=element;
      option.textContent=label+"："+({ro_pr_aspersio:"灑水祈福（聖）",enchant_poison:"塗毒（毒）",clear:"解除",firebolt:"火箭術",coldbolt:"冰箭術",lightning:"雷擊術",none:"不召喚",on:"啟動",off:"解除",high_fire:"阿爾多雷",high_water:"迪盧比奧",high_wind:"普羅賽拉",high_earth:"泰雷莫圖斯",high_poison:"塞爾彭斯"}[element]??names[element])+(kind==="wind"||kind==="integration"||kind==="fragment"?" Lv."+(index+1):"");
      if(kind==="spirit"&&element!=="none")option.textContent=label+"："+survivorSpiritLabel(element);
      if((kind==="crest"||kind==="enemyCrest")&&element!=="off")option.textContent=label+"："+names[element.slice(0,-1)]+" Lv."+element.slice(-1);
      selector.append(option);
    }
    selector.value=game[field]??(["spirit","mado","integration","fragment","fist","shape","crest","enemyCrest"].includes(kind)?options[0]:"");
    if(kind==="endow"){
      selector.title="肯貝特優先於武器賦予。依角色記住選擇，解除後下一場也不會自動施放。";
      const pending=document.createElement("option");
      pending.value="";pending.disabled=true;pending.textContent="武器賦予：待施放";
      selector.prepend(pending);
      game.survivorSyncEndow=()=>{selector.value=options.includes(game[field])?game[field]:""};
      game.survivorSyncEndow();
    }
    selector.onchange=()=>{
      if(active()&&game.state!=="over"&&survivorSelectAttackElement(game,kind,selector.value)&&game.survivorSettingsId)
        survivorRememberExpedition(game.survivorSettingsId,{[kind]:selector.value});
      selector.value=game[field]??"";
    };
  }
}
function survivorBindFieldSelector(game){
  const selector=document.getElementById("solo-element-field");
  if(!selector)return;
  const ids=game.weapons.map(w=>w.id).filter(id=>Object.hasOwn(survivorFieldElements,id));
  selector.hidden=!ids.length;
  selector.replaceChildren();
  const placeholder=document.createElement("option");
  placeholder.value="";placeholder.textContent="切換元素領域";placeholder.disabled=true;selector.append(placeholder);
  for(const id of ids){
    const option=document.createElement("option");
    option.value=id;option.textContent=survivorRenewal[id].name;selector.append(option);
  }
  selector.value=game.survivorActiveField??"";
  selector.onchange=()=>{
    if(W===game&&game.state!=="over")survivorSelectField(game,selector.value);
    selector.value=game.survivorActiveField??"";
  };
}

function survivorPriorityId(id, game) {
  return (id === game.basicAttack && game.weaponBasic) || we[id]?.coffeeBase || id;
}

function survivorDisabledAttacks(character,custom){
  const key=survivorSupportPreferenceKey(character,custom);
  return typeof survivorUi!=="undefined"?survivorUi?.preferences?.attackDisabled?.[key]??[]:[];
}
function survivorAttackSelection(character,ranks,custom=false){
  const disabled=new Set(survivorDisabledAttacks(character,custom));
  return Object.fromEntries(Object.entries(ranks).filter(([id])=>!disabled.has(id)));
}

function survivorSkillOptionsIds(context) {
  const basic = context.weaponBasic ?? bj(context.loadout.weapon?.wtype);
  const ids = [...coffeeEligible(context), ...context.loadout.starts.map(start => start.skill).filter(survivorRenewalAllowed), basic,
    ...(context.weapons?.map(weapon => weapon.id).filter(survivorRenewalAllowed) ?? []),
    ...([...(context.passiveRank?.keys() ?? [])].filter(survivorRenewalAllowed))];
  return new Set(ids.map(id => survivorPriorityId(id, context)).filter(id=>id===basic||id===context?.weaponBasic||id===context?.basicAttack||survivorAttackCard(id)));
}

function survivorPreferredSkill(game, offers, idOf) {
  const preferences = survivorUi.preferences;
  const job = game.survivorCardJob??game.classDef.id;
  return pickSoloBuild(offers, soloPriority(preferences, job), soloRules(preferences, job),
    offer => survivorPriorityId(idOf(offer), game));
}

function survivorBanned(game, id) {
  if (!survivorCardRun(game)) return false;
  const base = survivorPriorityId(id, game);
  return game.banished.has(id) || game.banished.has(base)
    || !soloAllowsSkill(soloRules(survivorUi.preferences, game.survivorCardJob??game.classDef.id), base);
}

function survivorFreeCardActions(game) {
  if (!survivorCardRun(game)) return game.perksLeft;
  return {...game.perksLeft, reroll: Infinity, reroll_card: Infinity, banish: Infinity, banish_up: Infinity};
}

function survivorChooseLevelCard(game, hand) {
  const rules = soloRules(survivorUi.preferences, game.survivorCardJob??game.classDef.id);
  // A saved hand may predate the cap. Keep mixed upgrades with other useful parts.
  const capped=card=>{
    const w=game.weapons?.find(row=>row.id===card.id);
    return w&&card.upgrade&&(card.upgrade.parts??[card.upgrade]).every(part=>survivorCappedAspect(game,w,part.aspect));
  };
  // Observe the original filters and tie-breaker once. Never re-roll to explain a choice.
  const log=typeof survivorInspectTrace==="function"&&survivorInspectTrace(game,hand,"技能",rules);
  const chosen=chooseSoloBuild(hand, {
    allows: card => {
      const why=capped(card)?"強化已達上限":!survivorWithinAspectCaps(game,card)?"強化次數已滿或已放逐":
        !survivorLevelCard(game,card.id)?"目前不可選":survivorBanned(game,card.id)?"已放逐":
        !soloAllowsSkill(rules,survivorPriorityId(card.id,game),card.rank)?"超過等級上限":"";
      if(log&&why)log.rejected.set(card,why);
      return !why;
    },
    pick: cards => {
      const preferred=survivorPreferredSkill(game,cards,card=>card.id);
      const order=survivorUi.preferences.aspectPriorities?.[game.survivorCardJob??game.classDef.id]??[];
      const choice=pickSkillUpgrade(cards,preferred,rules,order,card=>survivorPriorityId(card.id,game));
      if(log){log.automatic=choice==null;log.order=order}
      return choice??dE(game,cards);
    },
    redraw: allows => {
      const fresh=game.rollChoices(allows);
      if(log)log.redraw=fresh;
      return fresh;
    },
    constrained: true,
  });
  if(log)survivorInspectDecision(game,log,chosen);
  return chosen;
}

function survivorAutoLevel(game, hand) {
  queueMicrotask(() => {
    if (W !== game || game.state !== "levelup" || !game.autoPick || game.pendingLevelUps <= 0) return;
    if (game.hand?.level) {
      rf();
      ve("skill-tip");
    }
    game.choose(survivorChooseLevelCard(game, hand));
    if (game.state !== "levelup") Ts();
  });
}

function survivorSkillOptionsContext() {
  if (W && Ht && gi("hud")) return {character: Ht, game: W};
  if (ce && pc) return {character: st(pc)};
  if (gi("charselect")) {
    const slot = document.querySelector("#slots .slot.selected")?.dataset.i;
    if (slot !== undefined) return {character: js().find(c => c.slot === Number(slot))};
  }
  return {};
}

function survivorCastRules(character,custom=false){
  return survivorUi?.preferences.castRules?.[survivorSupportPreferenceKey(character,custom)]??{};
}
function survivorResetCastRules(character,support,custom){
  const key=survivorSupportPreferenceKey(character,custom);
  const kept=Object.entries(survivorCastRules(character,custom)).filter(([id])=>survivorAutomaticSupport(id)!==support);
  return {...survivorUi.preferences.castRules,[key]:Object.fromEntries(kept)};
}
function survivorCastEditor(character,id,name,reset,custom){
  const key=survivorSupportPreferenceKey(character,custom);
  const editor=document.createElement("div");
  editor.className="solo-cast-settings";
  for(const [field,title] of [["priority","施放優先"],["interval","最短間隔"]]){
    const label=document.createElement("label"),input=document.createElement("input");
    input.type="number";
    input.min="0";
    input.step=field==="priority"?"1":"0.1";
    input.inputMode=field==="priority"?"numeric":"decimal";
    input.placeholder="自動";
    input.value=survivorCastRules(character,custom)[id]?.[field]||"";
    input.setAttribute("aria-label",name+" "+title);
    input.onchange=()=>{
      const current=survivorCastRules(character,custom);
      const rules={...current,[id]:{...current[id],[field]:input.valueAsNumber}};
      survivorUi.update({castRules:{...survivorUi.preferences.castRules,[key]:rules}});
      input.value=survivorCastRules(character,custom)[id]?.[field]||"";
      reset.hidden=false;
    };
    label.append(title,input);
    if(field==="interval")label.append("秒");
    editor.append(label);
  }
  return editor;
}
const survivorCastHelp="施放優先 1 最高，留空自動。最短間隔從施放成功後起算，仍需等獨立與共通延遲結束。設定下次進場生效。技能說明列出未計入裝備與戰鬥效果的基礎時間。";

function survivorRenderSupportOptions(character,game,help,panel,list,reset,rerender=survivorRenderSkillOptions,custom=false){
  const key=survivorSupportPreferenceKey(character,custom);
  if(!key)return;
  const loadout=yg(character,undefined,custom);
  const ranks=survivorConfiguredSupportRanks(character,loadout.weapon?.wtype,loadout.shield);
  const prefs=survivorUi.preferences;
  const disabled=survivorDisabledSupports(prefs,key);
  const previous=prefs.supportPriorities?.[key]??[];
  const order=[...new Set([...previous,...Object.keys(ranks)])].filter(id=>Object.hasOwn(ranks,id));
  const {active,blocked}=survivorResolveSongs(Object.fromEntries(order.filter(id=>!disabled.has(id)).map(id=>[id,ranks[id]])));
  const conflicts=Object.entries(blocked);
  help.textContent=order.length?Ju(character)+"｜增益與治療不占攻擊次數，輔助間隔最短 0.3 秒。控制與減益仍與普攻共用。"+survivorCastHelp:"目前沒有已學習且可自動施放的輔助技能。";
  if(!order.length)return;
  if(order.includes("ro_rl_heat_barrel"))help.textContent+=" 加速子彈、白金祭壇與瘋狂凱斯樂互斥，擇一常駐，免扣硬幣。";
  if(order.includes("ro_so_firewalk"))help.textContent+=" 火焰步與電流步只能擇一。對敵紋章需先勾選，再於場內指定。";
  if(order.includes("ro_tr_kvasir_sonata"))help.textContent+=" 單人可獨自演奏，勾選克瓦希爾奏鳴曲才會加倍三首增益與兩首減抗的效果。";
  if(order.some(id=>survivorSelfSongs.includes(id)||/^ro_(wa|wm|tr)_/.test(id)&&survivorPersistentBuff(id)))
    help.textContent+=" 已選常駐演奏進場即生效，持續整場。互斥演奏只能擇一，改選會替換同組技能。";
  if(conflicts.length){
    const warning=document.createElement("strong");
    warning.style.cssText="display:block;color:#983808;background:#fff0d0;padding:8px;border-radius:6px";
    warning.textContent="互斥技能衝突，依順位保留。"+conflicts.map(([id,other])=>"「"+we[other].name+"」生效，「"+we[id].name+"」未啟用").join("。");
    help.append(warning);
  }
  panel.hidden=false;
  reset.hidden=false;
  reset.textContent="重設"+(custom?"自創":"普通")+"輔助設定";
  reset.onclick=()=>{
    const latest=survivorUi.preferences;
    const supportDisabled={...latest.supportDisabled},supportPriorities={...latest.supportPriorities};
    delete supportDisabled[key];delete supportPriorities[key];
    const climaxLevels={...latest.climaxLevels};delete climaxLevels[key];
    const ancillaEnabled={...latest.ancillaEnabled};delete ancillaEnabled[key];
    survivorUi.update({ancillaEnabled,climaxLevels,supportDisabled,supportPriorities,castRules:survivorResetCastRules(character,true,custom)});rerender();
  };
  for(const [index,id] of order.entries()){
    const row=document.createElement("li");row.className="solo-skill-grid";
    const rank=document.createElement("input");rank.type="number";rank.min="1";rank.max=String(order.length);rank.value=String(index+1);rank.setAttribute("aria-label",we[id].name+" 順位");
    rank.onchange=()=>{
      const pos=Math.max(1,Math.min(order.length,Math.trunc(Number(rank.value))||index+1))-1;
      order.splice(index,1);order.splice(pos,0,id);
      survivorUi.update({supportPriorities:{...survivorUi.preferences.supportPriorities,[key]:[...order,...previous.filter(x=>!order.includes(x))]}});
      rerender();
    };
    const name=document.createElement("span");name.className="solo-skill-name";
    const src=re.icons.get(we[id].icon);
    if(src){const icon=document.createElement("img");icon.src=src;icon.alt="";name.append(icon);}
    name.append(we[id].name);
    const description=document.createElement("small");description.className="solo-skill-description";description.textContent=(survivorUsesSupportChannel(id)?"【獨立輔助】":"")+survivorRenewalDescription(id,ranks[id]);name.append(description);
    const timing=survivorBaseSkillTiming(id,ranks[id]);
    if(timing)description.append(survivorSkillTimePanel(timing));
    const level=document.createElement("span");level.textContent="Lv."+ranks[id];
    if(id==="ro_ag_climax"){
      const choice=document.createElement("select");
      choice.setAttribute("aria-label","魔力巔峰生效等級");
      for(let n=1;n<=ranks[id];n++)choice.add(new Option("Lv."+n,n));
      choice.value=String(survivorClimaxLevel(prefs,key,ranks[id]));
      choice.onchange=()=>{
        survivorUi.update({climaxLevels:{...survivorUi.preferences.climaxLevels,[key]:Number(choice.value)}});
        rerender();
      };
      choice.disabled=!!game;
      description.textContent=survivorRenewalDescription(id,Number(choice.value));
      level.replaceChildren(choice);
    }
    const enabled=document.createElement("input");enabled.type="checkbox";enabled.checked=!!active[id];enabled.setAttribute("aria-label","攜帶 "+we[id].name);
    const peers=survivorSongPeers(id).filter(peer=>peer!==id&&ranks[peer]);
    if(peers.length){
      const note=document.createElement("small");
      note.style.cssText="display:block;font-weight:700;color:#983808";
      note.textContent=(peers[0]?.startsWith("ro_ko_")?"忍符只能選一種　":"不可同時演奏　")+peers.map(peer=>we[peer].name).join("、");
      name.append(note);
    }
    enabled.onchange=()=>{
      const values=new Set(survivorUi.preferences.supportDisabled?.[key]??[]);
      if(enabled.checked)values.delete(id);else values.add(id);
      for(const peer of peers)values.add(peer);
      const patch={supportDisabled:{...survivorUi.preferences.supportDisabled,[key]:[...values]}};
      if(id==="ro_ab_ancilla"){
        patch.ancillaEnabled={...survivorUi.preferences.ancillaEnabled};
        if(enabled.checked)patch.ancillaEnabled[key]=true;
        else delete patch.ancillaEnabled[key];
      }
      survivorUi.update(patch);
      if(peers.length)rerender();
    };
    name.insertBefore(survivorCarryLabel(enabled,true),description);
    row.classList.add("solo-support");
    row.append(list.id==="solo-skill-list"?survivorGridInput(rank,"順序"):rank,name,level);
    if(!survivorPersistentBuff(id))row.append(survivorCastEditor(character,id,we[id].name,reset,custom));
    list.append(row);
  }
}

function survivorGridInput(input,title){
  const label=document.createElement("label"),caption=document.createElement("span");
  label.className="solo-grid-input";
  caption.textContent=title;
  label.append(caption,input);
  return label;
}
function survivorCarryLabel(input,support){
  const label=document.createElement("label"),status=document.createElement("span");
  label.className="solo-carry";
  const update=()=>status.textContent=input.checked?(support?"已攜帶":"攜帶 Lv.1"):"未攜帶";
  input.addEventListener("change",update);
  update();label.append(input,status);
  return label;
}
function survivorAspectEditor(job,id,name,save){
  const weapon=we[id]?.create?.();
  const basic=id.startsWith("atk_"),ranged=survivorProjectileBasics.has(id);
  const labels={dmg:"傷害",count:"數量",targets:"目標數",area:basic?(ranged?"範圍（彈射）":"範圍（濺射）"):"範圍",
    reach:basic?"近戰攻擊範圍（距離）":"射程",cd:basic?"攻擊速度加成":"共通延遲減免",cast:"詠唱",duration:"持續時間",speed:"速度"};
  const available=[...new Set(weapon?.upgradeAspects?.()??[])].filter(a=>labels[a]);
  if(!available.length)return null;
  const panel=document.createElement("details");
  panel.className="solo-aspects";
  const render=()=>{
    const prefs=survivorUi.preferences,own=soloRules(prefs,job)[id]?.aspects;
    const inherited=prefs.aspectPriorities?.[job]??[];
    const order=[...new Set([...(own??inherited),...available])].filter(a=>available.includes(a));
    const title=document.createElement("summary");
    const caps=soloRules(prefs,job)[id]?.aspectCaps??{};
    title.textContent="強化順位與上限 · "+(own||Object.keys(caps).length?"自訂":inherited.length?"沿用舊設定":"自動");
    panel.replaceChildren(title);
    const tip=document.createElement("small");
    tip.textContent="順位 1 最優先。每項上限按本局取得次數計算，複合卡逐項計算。留空不限，0 放逐，達上限後不再出現。";panel.append(tip);
    for(const [i,aspect] of order.entries()){
      const label=document.createElement("label"),rank=document.createElement("select");
      rank.setAttribute("aria-label",name+" "+labels[aspect]+" 強化順位");
      order.forEach((_,n)=>rank.add(new Option(n+1,n,false,n===i)));
      rank.onchange=()=>{
        order.splice(i,1);order.splice(Number(rank.value),0,aspect);
        save({aspects:order});render();
      };
      const limit=document.createElement("input");
      limit.type="number";limit.min="0";limit.placeholder="不限";
      limit.value=caps[aspect]??"";
      limit.setAttribute("aria-label",name+" "+labels[aspect]+" 強化等級上限");
      limit.onchange=()=>{
        const next={...(soloRules(survivorUi.preferences,job)[id]?.aspectCaps??{})};
        const n=limit.valueAsNumber;
        if(limit.value==="")delete next[aspect];
        else if(Number.isSafeInteger(n)&&n>=0)next[aspect]=n;
        else {limit.value=next[aspect]??"";return;}
        save({aspectCaps:next});render();
      };
      const status=document.createElement("span");
      status.textContent=caps[aspect]===0?"放逐":"上限";
      label.append(rank,labels[aspect],status,limit);panel.append(label);
    }
    const button=document.createElement("button");button.type="button";button.className="ro-btn small";
    button.textContent=own?"恢復預設順位":"套用此順序";
    button.onclick=()=>{save({aspects:own?null:order});render()};
    panel.append(button);
    if(Object.keys(caps).length){
      const clear=document.createElement("button");clear.type="button";clear.className="ro-btn small";
      clear.textContent="清除此招上限";clear.onclick=()=>{save({aspectCaps:null});render()};panel.append(clear);
    }
  };
  render();return panel;
}

function survivorCardOverview(list,kind,character){
  const search=document.getElementById("solo-card-search"),filter=document.getElementById("solo-card-filter");
  const count=document.getElementById("solo-card-count");
  const scope=JSON.stringify([kind,character?.id,character?.job]);
  if(list.dataset.scope!==scope){
    list.dataset.scope=scope;
    delete list.dataset.expanded;
    search.value="";
    const choices=[["all","全部"]];
    if(kind!=="chest")choices.push(["on","已攜帶"],["off","未攜帶"]);
    if(kind!=="support")choices.push(["star","星標"],["allowed","可選"],["banned","已放逐"]);
    filter.replaceChildren(...choices.map(([value,title])=>new Option(title,value)));
  }
  function refresh(){
    const term=search.value.trim().toLowerCase();
    let shown=0;
    for(const row of list.children){
      const marked=row.querySelector('.solo-star[aria-pressed=true]'), banned=row.classList.contains("solo-banished");
      row.querySelector(".solo-expand").dataset.rank=row.querySelector("input[type=number]").value+(marked?" ★":"")+(banned?" 放逐":"");
      const sel=filter.value,carry=row.querySelector(".solo-carry input");
      const matches=sel==="all"||(sel==="on"&&carry?.checked)||(sel==="off"&&carry&&!carry.checked)
        ||(sel==="star"&&row.querySelector('.solo-star[aria-pressed=true]'))
        ||(sel==="allowed"&&!row.classList.contains("solo-banished"))||(sel==="banned"&&row.classList.contains("solo-banished"));
      row.hidden=!matches||!row.dataset.title.toLowerCase().includes(term);
      if(!row.hidden)shown++;
    }
    count.textContent=shown+" / "+list.children.length;
    document.getElementById("solo-card-empty").hidden=!!shown||!list.children.length;
  }
  for(const row of list.children){
    const name=row.querySelector(".solo-skill-name");
    const button=document.createElement("button");
    button.type="button";button.className="solo-expand";
    for(const node of [...name.childNodes])if(node.nodeType===3||node.tagName==="IMG")button.append(node);
    row.dataset.title=button.textContent;
    name.prepend(button);
    for(const note of name.querySelectorAll("small"))row.append(note);
    const toggle=open=>{
      row.classList.toggle("solo-open",open);
      button.setAttribute("aria-expanded",String(open));
    };
    toggle(list.dataset.expanded===row.dataset.title);
    button.onclick=()=>{
      const open=!row.classList.contains("solo-open");
      const prev=list.querySelector(".solo-open");
      prev?.classList.remove("solo-open");
      prev?.querySelector(".solo-expand").setAttribute("aria-expanded","false");
      list.dataset.expanded=open?row.dataset.title:"";
      toggle(open);
      if(open)row.scrollIntoView({block:"nearest"});
    };
  }
  search.oninput=filter.onchange=()=>{refresh();list.parentElement.scrollTop=0};
  list.onchange=refresh;
  list.onclick=e=>{if(e.target.closest(".solo-ban,.solo-star"))refresh()};
  refresh();
}

function survivorRenderSkillOptions(focusId) {
  const help = document.getElementById("solo-skill-help");
  const panel = document.getElementById("solo-skill-panel");
  const list = document.getElementById("solo-skill-list");
  const reset = document.getElementById("solo-skill-reset");
  const scrollTop = panel.scrollTop;
  const bulk=document.getElementById("solo-chest-actions");
  bulk.hidden=true;
  const kind = survivorCardKind;
  const chest = kind === "chest";
  const support = kind === "support";
  const priorityKey = chest ? "chestPriorities" : "priorities";
  const rulesKey = chest ? "chestRules" : "skillRules";
  const label = support ? "輔助技能" : chest ? "寶箱物品" : "技能";
  const heading=panel.querySelector(".solo-skill-heading");
  if(heading){heading.children[0].textContent=support?"順序":"選卡";heading.classList.toggle("solo-support",support);heading.children[2].textContent=support?"技能等級":"等級上限";heading.children[3].textContent=support?"":"星標";heading.children[4].textContent=support?"":"選卡狀態";}
  panel.classList.toggle("solo-chest",chest);
  if(chest)heading.children[4].textContent="狀態";
  document.getElementById("solo-card-name").textContent = label;
  for (const button of document.querySelectorAll("#solo-card-kind [data-solo-kind]")) {
    button.setAttribute("aria-pressed", String(button.dataset.soloKind === kind));
  }
  list.replaceChildren();
  panel.hidden = reset.hidden = true;
  const {character, game} = survivorSkillOptionsContext();
  const castReset=document.getElementById("solo-cast-reset");
  castReset.hidden=true;
  const custom=survivorCustomCards,area=custom?"自創":"普通";
  if(typeof svLoadoutActions==="function")svLoadoutActions(character,custom,(target,fields)=>{
    survivorCustomCards=target;
    survivorRenderSkillOptions();
    document.getElementById("solo-options-pane").scrollTop=0;
    document.getElementById("solo-area-note").textContent="已複製 "+fields.length+" 項至"+(target?"自創":"普通")+"。技能設定下次進場生效。";
    if(game&&survivorCardRun(game)&&game.state!=="over"&&fields.includes("auto")&&target===!!gauntletMode(game)){
      game.autoPick=survivorUi.preferences.autoCards;
      if(game.autoPick&&game.state==="levelup"){
        if(game.hand?.level?.length)survivorAutoLevel(game,game.hand.level);
        if(game.hand?.chest?.length)survivorAutoChest(game,game.hand.chest);
      }
    }
  });
  for(const button of document.querySelectorAll("#solo-card-area [data-card-area]")){
    button.disabled=!character;
    button.setAttribute("aria-pressed",String((button.dataset.cardArea==="custom")===survivorCustomCards));
  }
  document.getElementById("solo-auto-cards").disabled=!character;
  document.getElementById("solo-area-note").textContent=!character?"請先選擇角色":
    game?"本局套用"+(gauntletMode(game)?"自創":"普通")+"，技能配置下次入場生效。":
    "技能攜帶、施放、輔助和選卡會依入場區域自動套用。";
  if (!character) {
    help.textContent = "先選擇角色，即可設定該職業的" + label + "規則。";
    return;
  }
  const job=survivorUi.editCards(character,(game?.classDef??Oc(character)).id,survivorCustomCards);
  if(support){survivorRenderSupportOptions(character,game,help,panel,list,reset,survivorRenderSkillOptions,custom);survivorCardOverview(list,kind,character);panel.scrollTop=scrollTop;return;}
  const items = chest ? new Map(Object.values(Rs).map(item => [
    item.id, {name: d(item.name), icon: Li(item.slot, item.id)},
  ])) : coffeeReadJob(character.job, () => {
    const context = game ?? {classDef: Oc(character), loadout: yg(character,undefined,custom), look: {look: character.look}};
    const ranks=survivorConfiguredAttackRanks(character,context.loadout.weapon?.wtype,context.loadout.shield);
    return new Map([...new Set([...survivorSkillOptionsIds(context),...Object.keys(ranks)])].filter(id => we[id]?.name).map(id => [
      id, {name: we[id].name, icon: re.icons.get(we[id].icon)},
    ]));
  });
  if (!items.size) {
    help.textContent = Ju(character) + "目前沒有可設定的" + label + "。";
    return;
  }
  const preferences = survivorUi.preferences;
  const previous = soloPriority(preferences, job, kind);
  const rules = soloRules(preferences, job, kind);
  const order = [...new Set([...previous, ...items.keys()])].filter(id => items.has(id));
  help.textContent = Ju(character) + "｜星標優先，其次看順位。"
    + (chest ? "先全部放逐，再點「已放逐」開啟想要的物品。等級上限 1 代表只拿一次（+0），留空不限。達標後不再抽到。" : "勾選「攜帶」後，符合裝備條件的主動技能進場即為局內 Lv.1，技能卡用於強化。已學會的同一招可同時抽到三張強化卡。普攻優先留空時，每連放兩招會先嘗試普攻。設定後按數字排序，同順位技能先放。準備技請至「輔助技能」勾選。"+survivorCastHelp);
  panel.hidden = false;
  const showCount=()=>{
    const current=soloRules(survivorUi.preferences,job,"chest");
    const count=order.filter(id=>!current[id]?.banned).length;
    bulk.querySelector("span").textContent=count?"已啟用 "+count+" / "+order.length:"尚未啟用物品";
  };
  if(chest){
    bulk.hidden=false;
    showCount();
    for(const button of bulk.querySelectorAll("button")){
      button.onclick=()=>{
        const latest=survivorUi.preferences;
        const updated=soloSetChestBans(soloRules(latest,job,"chest"),order,button.dataset.ban==="all");
        survivorUi.update({chestRules:{...latest.chestRules,[job]:updated}});
        survivorRenderSkillOptions();
      };
    }
  }
  const hasCastRules=()=>!chest&&Object.keys(survivorCastRules(character,custom)).some(id=>id==="basic"||survivorAttackCard(id));
  castReset.textContent="重設"+area+"攻擊施放";
  castReset.hidden=!hasCastRules();
  castReset.onclick=()=>{
    survivorUi.update({castRules:survivorResetCastRules(character,false,custom)});
    survivorRenderSkillOptions();
  };
  reset.hidden = !previous.length && !Object.keys(rules).length && (chest||!preferences.aspectPriorities?.[job]?.length);
  reset.textContent = "重設" + area + (chest?"寶箱":"選卡") + "規則";
  reset.onclick = () => {
    const priorities = {...survivorUi.preferences[priorityKey]};
    const rulesByJob = {...survivorUi.preferences[rulesKey]};
    delete priorities[job];
    delete rulesByJob[job];
    const aspectPriorities={...survivorUi.preferences.aspectPriorities};
    if(!chest)delete aspectPriorities[job];
    survivorUi.update({[priorityKey]: priorities, [rulesKey]: rulesByJob,aspectPriorities});
    survivorRenderSkillOptions();
  };

  for (const [index, id] of order.entries()) {
    const skill = items.get(id);
    const rule = rules[id] ?? {};
    const row = document.createElement("li");
    row.className = "solo-skill-grid";
    row.classList.toggle("solo-banished", rule.banned === true);
    const rank = document.createElement("input");
    rank.type = "number";
    rank.min = "1";
    rank.max = String(order.length);
    rank.value = String(index + 1);
    rank.setAttribute("aria-label", skill.name + " 順位");
    rank.onchange = () => {
      const position = Math.max(1, Math.min(order.length, Math.trunc(Number(rank.value)) || index + 1)) - 1;
      if (position === index) {
        rank.value = String(index + 1);
        return;
      }
      order.splice(index, 1);
      order.splice(position, 0, id);
      const hidden = previous.filter(key => !items.has(key));
      survivorUi.update({[priorityKey]: {...survivorUi.preferences[priorityKey], [job]: [...order, ...hidden]}});
      survivorRenderSkillOptions(id);
    };

    const label = document.createElement("span");
    label.className = "solo-skill-name";
    if (skill.icon) {
      const icon = document.createElement("img");
      icon.src = skill.icon;
      icon.alt = "";
      label.append(icon);
    }
    label.append(!chest&&!survivorAttackCard(id)?"普攻 · "+skill.name:skill.name);
    if(!chest){
      const loadout=game?.loadout??yg(character,undefined,custom), ranks=survivorConfiguredAttackRanks(character,loadout.weapon?.wtype,loadout.shield), key=survivorSupportPreferenceKey(character,custom);
      if(survivorRenewal[id]){
        const description=document.createElement("small"),rank=ranks[id]??1;
        description.className="solo-skill-description";
        description.textContent=survivorRenewalDescription(id,rank);
        const timing=survivorBaseSkillTiming(id,rank);
        if(timing)description.append(survivorSkillTimePanel(timing));
        label.append(description);
      }
      if(key&&Object.hasOwn(ranks,id)){
        const carry=document.createElement("input");carry.type="checkbox";
        carry.checked=!(survivorUi.preferences.attackDisabled?.[key]??[]).includes(id);
        carry.setAttribute("aria-label","攜帶 "+skill.name);carry.title="下次進場攜帶";
        carry.onchange=()=>{const values=new Set(survivorUi.preferences.attackDisabled?.[key]??[]);if(carry.checked)values.delete(id);else values.add(id);survivorUi.update({attackDisabled:{...survivorUi.preferences.attackDisabled,[key]:[...values]}})};
        label.insertBefore(survivorCarryLabel(carry,false),label.querySelector("small"));
      }
    }

    function changeRule(patch) {
      const current = soloRules(survivorUi.preferences, job, kind);
      const updated = {...current, [id]: {...current[id], ...patch}};
      survivorUi.update({[rulesKey]: {...survivorUi.preferences[rulesKey], [job]: updated}});
      reset.hidden = !soloPriority(survivorUi.preferences, job, kind).length
        && !Object.keys(soloRules(survivorUi.preferences, job, kind)).length && (chest||!survivorUi.preferences.aspectPriorities?.[job]?.length);
    }

    const cap = document.createElement("input");
    cap.type = "number";
    cap.min = "1";
    cap.placeholder = "不限";
    cap.value = rule.cap ?? "";
    cap.setAttribute("aria-label", skill.name + " 等級上限");
    cap.onchange = () => {
      const value = Number(cap.value);
      const limit = Number.isSafeInteger(value) && value > 0 ? value : null;
      cap.value = limit ?? "";
      changeRule({cap: limit});
    };
    row.append(survivorGridInput(rank,"順位"),label,survivorGridInput(cap,"上限"));
    for (const [key, labelText, off, on] of [
      ["star", "星標", "☆ 星標", "★ 星標"],
      ["banned", "放逐", "可選", "已放逐"],
    ]) {
      const button = document.createElement("button");
      button.type = "button";
      button.className = "ro-btn small" + (key === "star" ? " solo-star" : " solo-ban");
      button.setAttribute("aria-label", skill.name + " " + labelText);
      const show = enabled => {
        button.setAttribute("aria-pressed", String(enabled));
        button.textContent = enabled ? on : off;
        if (key === "banned") row.classList.toggle("solo-banished", enabled);
      };
      show(rule[key] === true);
      button.onclick = () => {
        const enabled = button.getAttribute("aria-pressed") !== "true";
        changeRule({[key]: enabled});
        show(enabled);
        if(chest&&key==="banned")showCount();
      };
      row.append(button);
    }
    if(!chest){
      row.append(survivorAttackCard(id)?survivorCastEditor(character,id,skill.name,castReset,custom):survivorCastEditor(character,"basic","普攻",castReset,custom));
      const editor=survivorAspectEditor(job,id,skill.name,changeRule);
      if(editor)row.append(editor);
    }
    list.append(row);
    if (id === focusId) rank.focus();
  }
  survivorCardOverview(list,kind,character);
  if (!focusId) panel.scrollTop = scrollTop;
}

function survivorAutoDeity(game, skills) {
  if (!survivorCardRun(game) || !survivorUi.preferences.autoCards || !skills.length) return false;
  const skill = survivorPreferredSkill(game, skills, id => id)
    ?? skills.find(key => game.focused.has(key)) ?? skills[0];
  queueMicrotask(() => {
    if (W !== game || game.state !== "levelup") return;
    if(typeof survivorInspectDeity==="function")survivorInspectDeity(game,skill,skills);
    game.chooseSkillDeity(skill);
    Ts();
  });
  return true;
}

function survivorChestBans(game) {
  if (!survivorCardRun(game)) return game.banishedItems;
  const rules = soloRules(survivorUi.preferences, game.survivorCardJob??game.classDef.id, "chest");
  const bans=soloChestBans(game.runItems.slots,rules,game.banishedItems);
  for(const {item,vals} of game.runItems.slots.values()){
    const def=Rs[item];
    if(def?.capped?.(so.total(def,vals)))bans.add(item);
  }
  const ext=game.stats?.ext;
  if(ext?.runArmor>=.4)for(const id of ["p_armor","e_armor"])bans.add(id);
  if(ext?.chestDamage>=100)for(const id of ["p_dmg","e_dmg","b_dmg"])bans.add(id);
  if(ext?.chestCritical>=200)bans.add("e_critdmg");
  if(ext?.dropPoints>=200){
    for(const id of ["p_discovery","e_surprise"])bans.add(id);
    const deity=game.runItems.slots.get("deity");
    if(deity?.item==="g_wisdom"&&so.total(Rs.g_wisdom,deity.vals)>=180)bans.add("g_wisdom");
  }

  const active=(game.weapons??[]).filter(w=>w.id===game.basicAttack||
    (survivorAttackCard(w.id)&&!game.survivorPermanentSkills?.has(w.id)));
  if(active.length){
    for(const [key,ids] of [["cd",["p_cd","b_cd"]],["area",["p_area","e_area","b_area"]],["reach",["p_reach","b_reach"]]]){
      if(active.every(w=>survivorCappedAspect(game,w,key)))for(const id of ids)bans.add(id);
    }
  }
  return bans;
}

function survivorChooseChestCard(game, hand) {
  const preferences = survivorUi.preferences;
  const job = game.survivorCardJob??game.classDef.id;
  const rules = soloRules(preferences, job, "chest");
  const priority = soloPriority(preferences, job, "chest");
  const opts = game.chestOpts();
  const allows = card => soloChestAllowed(game.runItems.slots, rules, opts.banished, card);
  const log=typeof survivorInspectTrace==="function"&&survivorInspectTrace(game,hand,"寶箱",rules);
  const chosen=chooseSoloBuild(hand, {
    allows:card=>{
      const ok=allows(card);
      if(!ok&&log){
        const held=game.runItems.slots.get(card.slot),rule=rules[card.item];
        log.rejected.set(card,held&&held.item!==card.item?"部位已使用":
          rule?.banned||game.banishedItems?.has(card.item)?"已放逐":
          rule?.cap!=null&&(held?.vals.length??0)>=rule.cap?"超過等級上限":"已達上限或目前不可選");
      }
      return ok;
    },
    pick: cards => {
      const choice=pickSoloBuild(cards,priority,rules,card=>card.item);
      if(log)log.automatic=choice==null;
      return choice??uE(game,cards);
    },
    redraw: () => {
      const banished = new Set(opts.banished);
      for (const item of Object.values(Rs)) {
        if (!allows({slot: item.slot, item: item.id})) banished.add(item.id);
      }
      const fresh=game.runItems.roll(game.deityLearned(), {...opts, banished});
      if(log)log.redraw=fresh;
      return fresh;
    },
    constrained: true,
  });
  if(log)survivorInspectDecision(game,log,chosen);
  return chosen;
}

function survivorAutoChest(game, hand) {
  if (!survivorCardRun(game) || !survivorUi.preferences.autoCards) return false;
  queueMicrotask(() => {
    if (W !== game || game.state !== "levelup" || !survivorUi.preferences.autoCards) return;
    if (game.hand?.chest) {
      rf();
      ve("skill-tip");
    }
    game.chooseChest(survivorChooseChestCard(game, hand));
    if (game.state !== "levelup") Ts();
  });
  return true;
}

// Only one clock owns a solo run. Hidden tabs may stop both RAF and timers.
// Accumulate wall time, then feed fixed steps to the real battle (advance caps
// long frames at 30 ticks). Yield between batches for card microtasks and input.
const survivorRetrySeconds=new WeakMap();
let survivorClock=null;
// Chrome can batch hidden window timers to one callback per second, far too
// slow for the bounded simulation loop. Keep battle state on the main thread.
// Request one wake-up at a time so a frozen page cannot queue stale ticks.
function survivorEndWake(clock){
  if(clock?.channel){
    clock.channel.port1.close();
    clock.channel.port2.close();
    clock.channel=null;
  }
  if(!clock?.worker)return;
  clock.worker.terminate();
  clock.worker=null;
}
function survivorShouldAutoPause(){
  return Be.autoPause&&!survivorUi?.preferences.retry;
}
// Yield between CPU slices without waiting for a throttled page timer.
function survivorContinue(clock){
  if(typeof MessageChannel!=="function")return survivorWake(clock,0);
  if(!clock.channel){
    const channel=clock.channel=new MessageChannel();
    channel.port1.onmessage=()=>{
      if(clock===survivorClock&&clock.channel===channel)survivorPump(clock);
    };
  }
  clock.channel.port2.postMessage(1);
}
// A hidden page timer can be batched for a minute, including the retry countdown.
function survivorWake(clock,delay,resume=survivorPump){
  const current=()=>resume===survivorPump?clock===survivorClock:clock===survivorRetryWake;
  // A retry countdown can cross into a throttled tab after settlement.
  if((document.hidden||resume!==survivorPump)&&!survivorShouldAutoPause()&&!clock.failed&&typeof Worker==="function"){
    try{
      if(!clock.worker){
        const url=URL.createObjectURL(new Blob([
          "onmessage=e=>setTimeout(()=>postMessage(1),e.data)"
        ],{type:"text/javascript"}));
        let worker;
        try{worker=new Worker(url)}finally{URL.revokeObjectURL(url)}
        clock.worker=worker;
        worker.onmessage=()=>{
          if(current()&&worker===clock.worker)resume(clock);
        };
        worker.onerror=()=>{
          if(!current()||worker!==clock.worker)return;
          survivorEndWake(clock);
          clock.failed=true;
          if(resume===survivorPump)resume(clock);
        };
      }
      clock.worker.postMessage(delay);
      // If the worker is suspended independently, fall back to the page timer.
      clock.timer=setTimeout(()=>{
        if(!current())return;
        survivorEndWake(clock);
        resume(clock);
      },resume===survivorPump?1500:delay);
      return;
    }catch{
      survivorEndWake(clock);
      clock.failed=true;
    }
  }
  clock.timer=setTimeout(()=>resume(clock),delay);
}
function survivorStopClock(){
  survivorEndWake(survivorClock);
  clearTimeout(survivorClock?.timer);
  survivorClock=null;
}
function survivorClockStart(game,seconds=0){
  survivorStopClock();
  const clock=survivorClock={game,seconds,last:performance.now(),timer:0,skip:false};
  if(document.hidden||seconds>0)survivorWake(clock,0);
}
function survivorClockVisibility(){
  const clock=survivorClock;
  if(!clock||clock.game!==W)return;
  survivorEndWake(clock);
  if(document.hidden){
    clock.last=performance.now();
    if(survivorShouldAutoPause()){
      if(W.state==="playing")_c();
      return;
    }
  }
  clock.skip=true;
  survivorPump(clock);
}
function survivorPump(clock){
  if(clock!==survivorClock)return;
  clearTimeout(clock.timer);
  const game=clock.game;
  if(game!==W||game.state==="over")return survivorStopClock();
  const now=performance.now(),elapsed=Math.max(0,(now-clock.last)/1000);
  clock.last=now;
  if(game.world3d?.loading||er||game.world3d?.survivorOpening){
    survivorWake(clock,100);
    return;
  }
  const active=()=>game.state==="playing";
  const automatic=()=>game.state==="levelup"&&survivorUi.preferences.autoCards;
  if(survivorShouldAutoPause()&&document.hidden&&active())_c();
  if(!survivorShouldAutoPause()&&(active()||automatic()))clock.seconds+=elapsed;
  if(!active()&&!automatic())clock.seconds=0;
  const step=Is.STEP/qc;
  if(!survivorShouldAutoPause()){
    // Allow a whole watchdog interval at the selected speed (270 steps at 3x).
    const limit=document.hidden?Math.max(120,Math.ceil(1.5/step)):120;
    const budget=document.hidden?20:10;
    for(let i=0;clock.seconds+1e-10>=step&&active()&&i<limit;i++){
      clock.seconds=Math.max(0,clock.seconds-step);
      survivorAdvance(game,Is.STEP);
      if(clock!==survivorClock||game!==W||game.state==="over")return;
      if(!active()&&!automatic())clock.seconds=0;
      if(performance.now()-now>=budget)break;
    }
    if(W===game)NV(game);
  }
  const behind=clock.seconds>=step&&active()&&!survivorShouldAutoPause();
  if(document.hidden&&behind){
    survivorContinue(clock);
  }else if(behind||document.hidden||automatic()&&clock.seconds>=step){
    survivorWake(clock,behind?0:typeof survivorWakeInterval==="function"?survivorWakeInterval(game):50);
  }else{
    clock.timer=0;
    clock.skip=true;
  }
}
function survivorForeground(game,elapsed){
  if(game.survivorNoticePending&&!document.hidden&&game.state==="playing"){
    game.survivorNoticePending=false;
    survivorBerserkNotice(game,document.body);
  }
  const clock=survivorClock;
  if(clock?.game===game){
    if(document.hidden||clock.timer)return;
    if(clock.skip){
      clock.skip=false;
      elapsed=clock.seconds*qc;
      clock.seconds=0;
    }
  }
  survivorAdvance(game,elapsed);
}

function survivorAdvance(game, elapsed) {
  if (survivorCardRun(game) && survivorUi.preferences.autoCards && game.banking &&
      game.state === "playing" && game.bankCount > 0) game.pressBank();
  game.advance(elapsed);
}

function survivorSettle(game, characterId, abandoned, won) {
  document.querySelector(".solo-berserk-notice")?.remove();
  survivorCloseMonsterInfo();
  const relocation=document.getElementById("solo-relocation");
  if(relocation){relocation.hidden=true;relocation.onclick=null;}
  const destruct=document.getElementById("solo-destruct");
  if(destruct){destruct.hidden=true;destruct.onclick=null;}
  const estimation=document.getElementById('solo-estimation');if(estimation){estimation.hidden=true;estimation.onclick=null;}
  for(const id of ["ro_ht_removetrap","ro_ht_springtrap"]){const button=document.getElementById("solo-"+id);if(button){button.hidden=true;button.onclick=null;}}
  document.getElementById("solo-battle-options").hidden = true;
  const remaining=survivorClock?.game===game?survivorClock.seconds:0;
  survivorStopClock();
  const canRetry = !abandoned && survivorNormalRun(game) && characterId !== "dev";
  survivorOfferOffline(game,characterId,canRetry&&won);
  if(game.script?.survivorExpedition?.runeZone){
    const route=game.script.survivorRaid;
    const bonus=won&&!abandoned?runeBonus(game):0;
    va("go-title").textContent=route.name+(!won||abandoned?" · 未通關":route.bossOnly?" · 晶核、勳章、工匠石各 ×1":" · 符文砂 ×"+(5+Math.floor(Math.max(0,game.kills-game.mvpsKilled.length)/20)))+(bonus?" · 額外"+(route.bossOnly?"晶核":"砂")+" ×"+bonus:"");
  }else if(game.script?.survivorRaid?.custom){
    va("go-title").textContent=won&&!abandoned?"極限連戰通關 · 極限勳章 × 1":"極限連戰 · 擊倒 "+game.mvpsKilled.length+" / 15";
  }
  const log=game.survivorLoot;
  document.getElementById("solo-loot-result").hidden=!log||characterId==="dev";
  if(log&&!log.settled){
    log.settled=retryLootSnapshot(log.previous,game,survivorRunSales.get(game.runLoot),shadowBook);
    log.settled.snow=(log.previous?.snow??0)+Number(christmasWins.has(game.runLoot));
    log.settled.capsules=(log.previous?.capsules??0)+survivorCapsuleCount(game.killsBy,game.mvpsKilled);
    delete log.preview;
    log.previous=null;
  }
  document.getElementById("solo-retry-option").hidden = !canRetry;
  if (survivorRetryTarget?.game !== game || !canRetry) {
    survivorRetryTarget = canRetry ? {game, characterId,remaining} : null;
  }
  survivorScheduleRetry();
}

// A closed battle no longer owns a retry, background worker or loot refresh.
// The retry callback captures its own target before it closes the old run.
function survivorReleaseRun(){
  survivorCancelRetryTimer();
  survivorRetryTarget=null;
  survivorStopClock();
  document.getElementById("solo-loot")?.hidePopover?.();
}

let survivorRetryWake=null;
function survivorCancelRetryTimer(){
  survivorEndWake(survivorRetryWake);
  survivorRetryWake=null;
  clearTimeout(survivorRetryTimer);
  survivorRetryTimer=0;
}
function survivorScheduleRetry() {
  document.getElementById("solo-pace-list")?.hidePopover?.();
  survivorCancelRetryTimer();
  const message = document.getElementById("solo-retry-status");
  message.textContent = "";
  const target = survivorRetryTarget;
  if (!target || !survivorUi.preferences.retry || W !== target.game) return;
  const credit=target.remaining??0,delay=Math.max(0,3-credit),start=performance.now();
  message.textContent = "結算完成，"+Math.ceil(delay)+" 秒後自動再戰。";
  const wake=survivorRetryWake={};
  survivorWake(wake,delay*1000,async ()=>{
    if(wake!==survivorRetryWake)return;
    survivorCancelRetryTimer();
    if (W !== target.game || !survivorUi.preferences.retry || !gi("gameover")) return;
    survivorRetryTarget = null;
    const character = st(target.characterId);
    if (!character) {
      message.textContent = "角色存檔不存在，已停止再戰。";
      return;
    }
    const {difficulty, stageId} = target.game;
    cl();
    ve("gameover");
    try {
      const options={...difficulty,survivorExpedition:target.game.script.survivorExpedition};
      survivorRetrySeconds.set(options,Math.max(0,credit+(performance.now()-start)/1000-3));
      survivorRetryTotals.set(options,target.game.survivorLoot?.settled);
      await Zi(character,null,options,stageId);
    } catch (error) {
      console.error(error);
      ve("loading");
      await os(character.id);
    }
  });
  survivorRetryTimer=wake.timer;
}

// Captain, map picker and combat all use the same verified source-map pool.
// Median of ordinary spawn weights. One map belongs to one band, regardless of its boss.
function survivorMapLevel(map){
  if(survivorAreas[map.id]?.bioLevel)return survivorAreas[map.id].bioLevel;
  const rows=map.monsters.map(({id,weight})=>({level:survivorMonsterCatalog[survivorMonsterMapping[id]].Level,weight})).sort((a,b)=>a.level-b.level);
  let left=rows.reduce((n,r)=>n+r.weight,0)/2;
  return rows.find(row=>(left-=row.weight)<=0).level;
}
function survivorMapBand(level){
  const min=1+20*Math.floor((level-1)/20);
  return "Lv."+min+"–"+(min+19);
}
function survivorSearchKey(text){
  return text.normalize("NFKC").toLowerCase().replace(/\s+/g,"");
}
function survivorMapIndex(all){
  const monsters=new Map();
  function names(id,mapId){
    const key=survivorAreas[mapId]?.bioCard||mapId==="shadow_only"?mapId+":"+id:id;
    if(!monsters.has(key)){
      const pool=survivorDropPreview(id,mapId);
      const names=[d(Xe[id].name),...pool.equipment.map(k=>survivorDropInfo(k,false).name),
        ...pool.cards.map(k=>survivorDropInfo(k,true).name),...(pool.plans??[]).map(k=>survivorRaidMaterials[k])];
      monsters.set(key,names.map(name=>({name,key:survivorSearchKey(name)})));
    }
    return monsters.get(key);
  }
  return all.flatMap((maps,index)=>maps.map(map=>{
    const finals=sourceMapFinalCandidates(map);
    const ids=new Set([...map.monsters,...finals].map(row=>row.id));
    return {map,index,sources:[...ids].map(id=>({
      id,finalId:finals.find(row=>row.id===id)?.id,
      names:map.mvps.includes(id)?[...names(id,map.id),{name:"MVP 轉蛋",key:"mvp轉蛋"}]:names(id,map.id)
    }))};
  }));
}
let survivorDeparturePool;
function survivorRaidCardPool(route){
  if(route.bossOnly)return [];
  return [...new Set(route.bosses.map(id=>{
    const monster=survivorMonsterCatalog[survivorMonsterMapping[id]];
    return monster?.Modes?.Mvp===true?monster.RaidCard:null;
  }).filter(id=>id&&Zt[id]))];
}

// Only loose cards in the shared wallet are spendable. Check against the live
// balance again at confirmation, since a preview is not a reservation.
function survivorExchangeRaidCards(wallet,route,cost,target){
  if(!survivorRaids.includes(route))throw Error("副本資料已變更");
  const pool=survivorRaidCardPool(route);
  if(!pool.includes(target))throw Error("請選擇本副本的王卡");
  const cards={...wallet.cards};
  let n=0;
  for(const [id,count] of cost){
    if(!pool.includes(id)||!Number.isSafeInteger(count)||count<1||count>5)throw Error("請確認王卡與數量");
    if(!Number.isSafeInteger(cards[id])||cards[id]<count)throw Error("卡冊數量不足，請重新選擇");
    cards[id]-=count;
    if(!cards[id])delete cards[id];
    n+=count;
  }
  if(n!==5)throw Error("請選滿 5 張王卡");
  cards[target]=(cards[target]??0)+1;
  if(!Number.isSafeInteger(cards[target]))throw Error("卡片數量超出上限");
  return {...wallet,cards};
}

function survivorRaidExchangeDialog(route){
  if(document.getElementById("raid-exchange"))return;
  const dialog=document.createElement("dialog");
  dialog.id="raid-exchange";
  dialog.className="ro-window";
  dialog.style.cssText="box-sizing:border-box;width:min(460px,94vw);max-height:90dvh;overflow:auto;padding:16px;border:2px solid #94afe5;border-radius:15px;color:#233e79;background:#f5f8ff;font:15px/1.5 system-ui";
  dialog.innerHTML='<button type="button" class="ro-btn small" style="float:right">關閉</button><strong style="font-size:19px"></strong><p>限本副本 MVP 本體卡，額外掉落卡不能投入或兌換。選 5 張，可重複，只扣卡冊中的卡片。</p><section style="max-height:32dvh;overflow:auto"></section><p data-total></p><label>自選獎勵<select style="width:100%;padding:8px;font:inherit"></select></label><p data-effect></p><div role="status"></div><button type="button" class="ro-btn primary" style="margin-top:10px;width:100%" data-commit>預覽兌換</button>';
  const el=s=>dialog.querySelector(s),target=el("select"),status=el("[role=status]"),submit=el("[data-commit]");
  const pool=survivorRaidCardPool(route),cost=new Map(),wallet=Pt();
  const name=id=>re.manifest.cards[id].name;
  let review=false;
  function refresh(){
    review=false;
    status.textContent="";
    const n=[...cost.values()].reduce((a,b)=>a+b,0);
    el("[data-total]").textContent="已選 "+n+" / 5 張";
    submit.textContent="預覽兌換";
    submit.disabled=n!==5||!target.value;
    const id=Number(target.value);
    el("[data-effect]").textContent=id?(survivorCollectionOnly.has(id)?"僅供收藏，目前無可用效果":re.manifest.cards[id].description.join(" ")):"";
  }
  el("strong").textContent=route.name+" · 王卡兌換";
  el("button").onclick=()=>dialog.close();
  target.append(new Option("請選擇王卡",""));
  for(const id of pool){
    target.append(new Option(name(id)+(survivorCollectionOnly.has(id)?"（收藏）":""),id));
    const held=wallet.cards[id]??0;
    if(!held)continue;
    const row=document.createElement("label"),qty=document.createElement("select"),icon=document.createElement("img");
    row.style.cssText="display:flex;align-items:center;gap:6px;padding:6px 0;border-bottom:1px solid #dae3f7";
    icon.src=Ca(id);icon.width=28;icon.alt="";
    qty.style.cssText="margin-left:auto;font:inherit;padding:5px";
    for(let i=0;i<=Math.min(5,held);i++)qty.append(new Option(i+" 張",i));
    qty.onchange=()=>{if(+qty.value)cost.set(id,+qty.value);else cost.delete(id);refresh()};
    row.append(icon,name(id)+" × "+held,qty);
    el("section").append(row);
  }
  if(!el("section").childElementCount)el("section").textContent="卡冊中還沒有本副本的王卡。";
  target.onchange=refresh;
  submit.onclick=()=>{
    try{
      const id=Number(target.value);
      const next=survivorExchangeRaidCards(Pt(),route,cost,id);
      if(!review){
        status.textContent="消耗 "+[...cost].map(([key,n])=>name(key)+" × "+n).join("、")+"，換取 "+name(id)+" × 1。";
        review=true;
        submit.textContent="確認兌換";
        return;
      }
      Yo(next);
      const actual=Pt();
      if(pool.some(k=>actual.cards[k]!==next.cards[k]))throw Error("無法確認存檔，請重新檢查卡冊");
      el("section").replaceChildren();
      target.disabled=submit.disabled=true;
      el("[data-total]").textContent="";
      status.textContent="已取得 "+name(id)+" × 1";
      submit.textContent="兌換完成";
    }catch(error){refresh();status.textContent=error.message}
  };
  refresh();
  dialog.onclose=()=>dialog.remove();
  document.body.append(dialog);
  dialog.showModal();
}

function survivorRegisterHardGuide(town,current,depart){
  town.addNpc("hardGuide","npc_royalguard","高難地圖引導員","挑戰高難地圖",-560,496,5,()=>{
    const character=current();
    if(!character)return;
    EG(character,stage=>depart(character,stage));
    const select=va("stg-level");
    select.replaceChildren(new Option("90% 減傷","hard"),new Option("99% 減傷","hard99"),new Option("99.99% 次元進階","bio"));
    select.closest("label").style.display="none";
    document.querySelector("#stages .ro-title").textContent="高難地圖";
    const tabs=document.createElement("div");
    tabs.id="stg-hard-tabs";
    tabs.className="tabs";
    tabs.setAttribute("role","group");
    tabs.setAttribute("aria-label","地圖減傷");
    select.closest("label").after(tabs);
    const offline=survivorAreas[Pt().offline?.template?.source?.sourceId];
    for(const option of select.options){
      const tab=document.createElement("button");
      tab.type="button";
      tab.className="tab-btn";
      tab.textContent=option.text;
      tab.onclick=()=>{
        select.value=option.value;
        for(const btn of tabs.children){
          btn.classList.toggle("active",btn===tab);
          btn.setAttribute("aria-pressed",String(btn===tab));
        }
        va("stg-search").value="";
        survivorOfflineShortcut(character);
        if(!offline?.hard||(offline.bioCard?"bio":offline.reduction===99?"hard99":"hard")!==option.value)va("stg-offline").hidden=true;
        select.onchange();
      };
      tabs.append(tab);
    }
    tabs.firstChild.click();
  });
}
function survivorRegisterRaidGuide(town,current,depart){
  town.addNpc("raidGuide","npc_bishop","副本引導員","挑戰副本連戰",-652,408,7,()=>{
    const character=current();
    if(character)survivorOpenRaidPicker(character,depart);
  });
}
function survivorOpenRaidPicker(character,depart,privateRaid){
  EG(character,stage=>depart(character,stage),undefined,privateRaid);
  const select=va("stg-level");
  select.value="raid";
  select.closest("label").style.display="none";
  document.querySelector("#stages .ro-title").textContent="副本連戰";
  if(privateRaid?.reward||!Pt().offline?.template?.source?.raid)va("stg-offline").hidden=true;
  select.onchange();
}
function survivorMapPicker(character,onChange,privateRaid){
  const title=document.querySelector("#stages .ro-title");
  document.getElementById("stg-hard-tabs")?.remove();
  title.dataset.defaultTitle??=title.textContent;
  title.textContent=title.dataset.defaultTitle;
  va("stg-level").closest("label").style.display="";
  survivorOfflineShortcut(character,!!privateRaid?.custom);
  if(!privateRaid&&survivorAreas[Pt().offline?.template?.source?.sourceId]?.hard)va("stg-offline").hidden=true;
  survivorDeparturePool=null;
  const all=We.map(stage=>stage.season?[]:survivorReadyMaps(stage.id));
  const rows=all.flat().filter(m=>!survivorAreas[m.id]?.hard);
  const levels=new Map(all.flat().map(m=>[m,survivorMapLevel(m)]));
  const select=va("stg-level");
  select.replaceChildren();
  const groups=new Map();
  for(const mvp of [false,true]){
    const group=document.createElement("optgroup");
    group.label=mvp?"有 MVP 的地圖":"所有地圖";
    const pool=rows.filter(m=>!mvp||m.mvps.length);
    if(!pool.length)continue;
    const bands=new Set(pool.map(m=>levels.get(m)).sort((a,b)=>a-b).map(survivorMapBand));
    for(const band of ["",...bands]){
      const key=(mvp?"mvp":"all")+band;
      const matches=pool.filter(m=>!band||survivorMapBand(levels.get(m))===band);
      const selected=new Set(matches);
      groups.set(key,all.map(maps=>maps.filter(m=>selected.has(m))));
      group.append(new Option((mvp?"MVP · ":"")+(band||"全部等級")+"（"+matches.length+" 張）",key));
    }
    select.append(group);
  }
  select.append(new Option("副本連戰（"+survivorRaids.length+" 張）","raid"));
  groups.set("hard",all.map(maps=>maps.filter(m=>survivorAreas[m.id]?.hard&&!survivorAreas[m.id].bioCard&&survivorAreas[m.id].reduction!==99)));
  groups.set("bio",all.map(maps=>maps.filter(m=>survivorAreas[m.id]?.bioCard)));
  groups.set("hard99",all.map(maps=>maps.filter(m=>survivorAreas[m.id]?.reduction===99)));
  const picker={maps:groups.get("all")};
  select.value="all";
  const input=va("stg-search"),list=va("stg-list"),detail=va("stg-detail");
  input.value="";
  let index;
  const refresh=()=>{
    picker.finalId=null;
    picker.raid=null;
    const exchange=va("stg-exchange");
    exchange.hidden=true;
    exchange.onclick=null;
    input.placeholder=select.value==="raid"?"搜尋副本、首領或獎勵":"搜尋怪物或掉落物品";
    input.setAttribute("aria-label",input.placeholder);
    if(select.value==="raid"){
      list.replaceChildren();
      const needle=survivorSearchKey(input.value);
      let selected;
      for(const raid of privateRaid?[privateRaid]:survivorRaids){
        const stage=all.findIndex(rows=>rows.some(m=>m.id===raid.sourceId));
        if(stage<0)continue;
        const map={...all[stage].find(m=>m.id===raid.sourceId),raid,name:raid.name,bosses:[],mvps:raid.bosses};
        const material=survivorRaidMaterials[raid.material];
        const loot=raid.custom?"":survivorDropIcons(raid.bosses);
        if(needle&&![raid.name,material,loot,...raid.bosses.map(id=>d(Xe[id].name))].some(s=>survivorSearchKey(s).includes(needle)))continue;
        const button=document.createElement("button"),title=document.createElement("b"),line=document.createElement("small");
        button.type="button";
        button.className="stg-card stg-match";
        button.dataset.map=raid.sourceId;
        title.textContent=raid.name+" · "+raid.bosses.length+" 連戰";
        line.textContent=raid.reward??"通關 "+material+" × 1 · 持有 "+(Pt().raidMaterials?.[raid.material]??0);
        button.append(title,line);
        button.onclick=()=>{
          selected?.classList.remove("sel");
          selected=button;
          selected.classList.add("sel");
          picker.maps=all.map((_,i)=>i===stage?[map]:[]);
          picker.finalId=raid.bosses.at(-1);
          picker.raid=raid;
          exchange.hidden=!!(raid.bossOnly||raid.custom);
          exchange.textContent=raid.name+" · 王卡 5 換 1";
          exchange.onclick=()=>survivorRaidExchangeDialog(raid);
          onChange(picker.maps,true);
          detail.scrollTop=0;
        };
        list.append(button);
      }
      if(list.firstChild)list.firstChild.onclick();
      else{
        va("stg-go").disabled=true;
        detail.textContent="找不到符合的副本。";
      }
      return;
    }
    picker.maps=groups.get(select.value);
    const query=survivorSearchKey(input.value);
    const hard=select.value==="hard"||select.value==="hard99"||select.value==="bio";
    if(query||hard){
      index??=survivorMapIndex(all);
      const allowed=new Set(picker.maps.flat());
      list.replaceChildren();
      let selected;
      const results=[];
      for(const {map,index:stage,sources} of index){
        if(!allowed.has(map))continue;
        let found=query&&survivorSearchKey(map.name+" "+map.id).includes(query)
          ?{source:sources[0],entry:sources[0].names[0],exact:true}:null;
        for(const source of sources){
          for(const entry of source.names){
            if(!entry.key.includes(query))continue;
            const exact=entry.key===query;
            if(!found||exact)found={source,entry,exact};
            if(exact)break;
          }
          if(found?.exact)break;
        }
        if(!found)continue;
        const {source,entry,exact}=found;
        const button=document.createElement("button");
        button.type="button";
        button.className="stg-card stg-match";
        button.dataset.map=map.id;
        const title=document.createElement("b"),line=document.createElement("small");
        title.textContent=map.name+" · Lv."+levels.get(map);
        const area=survivorAreas[map.id];
        const cards=hard&&!query&&area?.previewRegularDrops&&!map.mvps.length
          ?[...new Set(map.monsters.flatMap(({id})=>survivorDropPreview(id,map.id).cards))].map(key=>survivorDropInfo(key,true).name):[];
        const rewards=cards.length?cards.slice(0,2).join("、")+(cards.length>2?" 等 "+cards.length+" 張卡片":""):"區域掉落";
        line.textContent=hard&&!query?survivorAreas[map.id]?.bioCard?"全怪物減傷 99.99% · 區域卡、龜裂、特定各自判定":survivorAreas[map.id]?.reduction===99?(survivorAreas[map.id].mvpExtraReduction&&map.mvps.length?"小怪減傷 99% · MVP 99.9% · ":"全怪物減傷 99% · ")+(map.mvps.length?map.mvps.map(id=>d(Xe[id].name)).join("、"):map.id==="shadow_only"?"影子裝備、影子附魔能源石":area.previewRegularDrops?rewards:"侵蝕武器"):map.mvps.length?"小怪減傷 90% · MVP 99% · "+map.mvps.map(id=>d(Xe[id].name)).join("、"):"全怪物減傷 90% · "+rewards:We[stage].name+" · "+source.names[0].name+(entry===source.names[0]?"":" 掉落 "+entry.name);
        button.append(title,line);
        button.onclick=()=>{
          selected?.classList.remove("sel");
          selected=button;
          selected.classList.add("sel");
          picker.maps=all.map((_,i)=>i===stage?[map]:[]);
          picker.finalId=source.finalId;
          onChange(picker.maps,true);
          detail.scrollTop=0;
        };
        results.push({button,exact});
      }
      results.sort((a,b)=>Number(b.exact)-Number(a.exact));
      list.append(...results.map(r=>r.button));
      list.scrollTop=0;
      if(results.length)results[0].button.onclick();
      else{
        va("stg-go").disabled=true;
        detail.textContent="找不到符合的地圖，請換個關鍵字或調整主力等級。";
      }
      return;
    }
    onChange(picker.maps);
    va("stg-list").scrollTo(0,0);
    va("stg-list").querySelector(".sel")?.scrollIntoView({block:"nearest",inline:"nearest"});
  };
  select.onchange=refresh;
  input.oninput=refresh;
  if(typeof survivorLootGoals!=="undefined")survivorLootGoals.mountPicker(input,select,privateRaid,(route,finalId)=>{
    input.value=route.raid?route.name:route.id;
    refresh();
    const row=[...list.querySelectorAll("[data-map]")].find(b=>b.dataset.map===route.id);
    if(!row)return false;
    row.click();
    if(finalId&&!route.raid)picker.finalId=finalId;
    row.scrollIntoView({block:"nearest",inline:"nearest"});
    return true;
  });
  return picker;
}
function survivorStageInfo(stage,maps=survivorReadyMaps(stage)){
  const finals=maps.flatMap(map=>sourceMapFinalCandidates(map).map(row=>({...row,map:map.name})));
  const mvps=finals.filter(row=>row.kind==="mvp");
  const named=[...mvps,...finals.filter(row=>row.kind==="boss")];
  const ranks=maps.flatMap(map=>map.range).concat(named.map(row=>survivorMonsterCatalog[survivorMonsterMapping[row.id]].Level));
  const levels=Math.min(...ranks)+"–"+Math.max(...ranks);
  const monsters=[...new Set(maps.flatMap(map=>map.monsters.map(row=>row.id)))];
  const mvpNames=[...new Set(mvps.map(row=>d(Xe[row.id].name)))];
  const label=mvpNames.length>1?"MVP 共 "+mvpNames.length+" 種":mvpNames.length?"MVP "+mvpNames[0]:
    maps.length+" 張地圖 · "+(named.length?"首領與菁英":"菁英");
  return {face:(mvps[0]??named[0]??finals[0])?.id,label,fullLabel:mvpNames.join("、")||label,named,monsters,levels};
}
function survivorDropInfo(id,card){
  const item=(card?Zt:Ae)[id],info=(card?re.manifest.cards:re.manifest.items)[id];
  const slots={weapon:"武器",shield:"盾牌",armor:"護甲",headgear:"頭飾",head_mid:"頭飾中段",head_top:"頭飾上段",head_low:"頭飾下段",garment:"披肩",shoes:"鞋子",accessory:"飾品",acc:"飾品"};
  const slot=(!card&&survivorSlotLabel(item))||info?.headLabel||slots[item.compound??item.slot];
  const name=info?.name||(card?jt(id):to(id,""));
  const meta=card?["卡片",slot&&"插入"+slot]:[slot,survivorGearLabel(survivorGearCode(item)),(item.cardSlots??info?.slots??0)+" 孔"];
  const lines=(info?.description??[]).map(line=>line.replace(/\^[a-f\d]{6}/gi,"").trim()).filter(Boolean);
  return {name,meta:meta.filter(Boolean).join(" · "),lines};
}
function survivorDropIcons(ids,mapId){
  const icons=new Map();
  for(const id of ids){
    const pool=survivorDropPreview(id,mapId);
    if(pool.plans)icons.set("plans",'<details><summary>增幅設計圖 · 合計 0.5%</summary>'+pool.plans.map(k=>jo(survivorRaidMaterials[k])).join("、")+'</details>');
    for(const card of [false,true])for(const key of card?pool.cards:pool.equipment){
      const tag=(card?"c":"e")+key;
      if(icons.has(tag))continue;
      const {name}=survivorDropInfo(key,card);
      icons.set(tag,`<button type="button" class="stg-loot${card?" card":""}" data-map-drop="${tag}" aria-label="${jo(name)}" style="padding:0;cursor:help"><img src="${card?Ca(key):Ee(key)}" alt=""></button>`);
    }
  }
  return [...icons.values()].join("");
}
function survivorMountDropTips(){
  if(document.getElementById("map-drop-tip"))return;
  const box=document.createElement("aside");
  box.id="map-drop-tip";box.setAttribute("role","tooltip");box.hidden=true;
  box.style.cssText="position:fixed;z-index:2147483647;pointer-events:none;width:min(320px,calc(100vw - 24px));box-sizing:border-box;background:#f8faff;color:#24365e;border:1px solid #7692d1;border-radius:12px;box-shadow:0 6px 24px #14254944;overflow:hidden;font-size:14px;line-height:1.55;overflow-wrap:anywhere";
  document.body.append(box);
  let active;
  const close=()=>{active?.removeAttribute("aria-describedby");active=null;box.hidden=true};
  const show=event=>{
    const b=event.target.closest?.("[data-map-drop]");
    if(!b){close();return}
    close();active=b;b.setAttribute("aria-describedby",box.id);
    const value=b.dataset.mapDrop;
    const {name,meta,lines}=survivorDropInfo(Number(value.slice(1)),value[0]==="c");
    const head=document.createElement("div"),body=document.createElement("div");
    head.style.cssText="background:linear-gradient(#91afe7,#365799);color:white;padding:9px 14px;font-weight:bold;font-size:16px";
    head.textContent=name;
    body.style.cssText="padding:10px 14px;white-space:pre-line";
    body.textContent=[meta,...lines].join("\n");
    box.replaceChildren(head,body);box.hidden=false;
    const v=Xi(),rect=b.getBoundingClientRect();
    box.style.maxWidth=(innerWidth-20)/v+"px";
    box.style.maxHeight=(innerHeight-20)/v+"px";
    const {width,height}=box.getBoundingClientRect();
    box.style.left=Math.max(8,Math.min(innerWidth-width-8,rect.left+(rect.width-width)/2))/v+"px";
    box.style.top=Math.max(8,Math.min(innerHeight-height-8,rect.top>=height+10?rect.top-height-10:rect.bottom+10))/v+"px";
  };
  for(const type of ["pointerover","focusin","click"])document.addEventListener(type,show,true);
  for(const type of ["pointerout","focusout"])document.addEventListener(type,e=>{
    if(active?.contains(e.target)&&!active.contains(e.relatedTarget))close();
  },true);
  document.addEventListener("keydown",e=>{if(e.key==="Escape")close()},true);
  document.addEventListener("scroll",close,true);
  window.addEventListener("resize",close);
}
function survivorStageDetail(stage,state,maps=survivorReadyMaps(stage.id)){
  const raid=maps[0].raid;
  const info=survivorStageInfo(stage.id,maps);
  const art=new URL("assets/"+(re.manifest.mapPreviews?.[maps[0].id]??"atlas/"+maps[0].id+".png"),document.baseURI).href;
  const icon=(id,size=1)=>{const img=Tt(id,size);return img?`<img src="${img}" alt="">`:""};
  const frontier=maps[0].id!=="shadow_only"&&survivorAreas[maps[0]?.id]?.reduction===99&&!survivorAreas[maps[0].id].previewRegularDrops;
  const showRegular=maps.length===1&&survivorAreas[maps[0].id]?.previewRegularDrops;
  const namedIds=info.named.map(row=>row.id);
  const loot=raid?.reward?raid.reward:raid?.custom?shadowMaterialIcon(raid.material)+" "+jo(survivorRaidMaterials[raid.material])+" × 1":survivorDropIcons(frontier||showRegular?[...info.monsters,...namedIds]:namedIds,maps[0].id);
  const bosses=info.named.map(({id,kind,map},i)=>`<div class="stg-boss ${kind}" data-mob="${id}"${raid?.custom?' data-loot-map="gauntlet"':""}>
    <span class="stg-boss-face">${survivorMapFace(id)}</span><b>${jo(raid?.titles?.[i]??d(Xe[id].name))}</b>
    <small>${raid?.custom?"第 "+(i+1)+" 波":kind==="mvp"?"MVP":"BOSS"} · ${jo(raid?.custom?"減傷 "+gauntletReductionLabel:raid?survivorRaidReductionLabel(survivorMonsterCatalog[survivorMonsterMapping[id]]):map)}</small></div>`).join("");
  const mobs=info.monsters.map(id=>`<span class="stg-mob" data-loot-map="${maps[0].id}" data-mob="${id}">${survivorMapFace(id,40)}</span>`).join("");
  return `<div class="stg-banner" style="--art:url('${art}')">
    <span class="stg-banner-state ${state.cls}">${state.text}</span>
    <span class="stg-banner-mvp">${icon(info.face,2)}</span>
    <div class="stg-banner-text"><b>${jo(raid?.name??stage.name)}</b><small>${jo(stage.place)} · ${maps.length} 張地圖${survivorAreas[maps[0]?.id]?.mvpExtraReduction&&maps[0].mvps.length?" · 全圖減傷 99% · MVP 合計 99.9%":survivorAreas[maps[0]?.id]?.reduction===99?" · 全怪物減傷 99%":survivorAreas[maps[0]?.id]?.bioCard?" · 全怪物減傷 99.99%":survivorAreas[maps[0]?.id]?.hard?" · 全怪物減傷 90% · MVP 合計 99%":""}</small></div></div>
    ${maps[0]?.id==="shadow_only"?"<div class='stg-sec'>每隻魔物 0.1% 掉落一件影子裝備，"+shadowPool.length+" 件等機率。影子裝備不分品質，不受詞條篩選或自動販售影響。另有 0.1% 掉落影子附魔能源石。請在裝備背面穿戴。</div>":""}
    <div class="stg-sec"><div class="box-title">${raid?.bossOnly?"深層首領 · 入場直接連戰":"終局首領 · 10 分鐘"}</div>
    <div class="stg-bosses">${bosses}</div>
    <small>${raid?.reward?"正面格擋、側閃與突進。僅通關結算，無一般卡裝掉落。":raid?.custom?"每隻 MVP 各計時 10 分鐘，逾時技能預告逐漸縮短、範圍逐漸擴大。擊倒後重新計時。無小怪、無局內強化，擊倒 15 隻即通關。":raid?.bossOnly?"無小怪、無局內強化。每隻 MVP 有 22% 機率掉落一件裝備（共 22 件，每件 1%），無品質、精煉 +0，不受掉寶加成影響。每層擊敗 MVP 獲得 1 顆 MVP 轉蛋，通關獲得黑炎龍 × 1。":raid?"每場每 3 隻王獲得 1 顆轉蛋，王卡無保底。通關獲得 "+survivorRaidMaterials[raid.material]+" × 1":"按「出發」選擇對應地圖。沒有首領的地圖可選擇菁英魔物。"}</small></div>
    ${raid?.bossOnly?"":`<div class="stg-sec"><div class="box-title">區域魔物</div><div class="stg-mobs">${mobs}</div></div>`}
    ${loot.length?`<div class="stg-sec"><div class="box-title">${raid?.custom?"通關獎勵":maps[0]?.id==="bl_depth2"?"次元武器 · 每隻 0.5% 隨機一把":frontier?"侵蝕武器 · 每隻對應魔物固定 0.1% 隨機一把，不受掉寶加成影響":showRegular?"魔物掉落":"首領掉落"}</div><div class="stg-loots">${loot}</div></div>`:""}`;
}
// Preview and actual entry use the same monster set, including the chosen final.
function survivorFixedRewards(mapId,monsters,raid,finalId){
  if(raid?.custom)return true;
  const ids=raid?.bossOnly?[]:monsters.map(row=>row.id);
  ids.push(...(raid?.bosses??[finalId]));
  // Zeny-only maps still scale. Hide controls only when a fixed reward
  // exists and no ordinary card or gear in the selected encounter can scale.
  let fixed=mapId==="shadow_only";
  const scalable=ids.some(id=>{
    const m=survivorMapLootMonster(survivorMonsterCatalog[survivorMonsterMapping[id]],mapId);
    if(!m)return false;
    if(m.BlackFlame){fixed=true;return false}
    if(m.GlacierGear?.length)fixed=true;
    if((m.MineWeapons??m.FrontierWeapons??m.DepthWeapons)?.length)return true;
    return [...(m.Drops??[]),...(m.Modes?.Mvp?m.MvpDrops??[]:[])].some(drop=>{
      const item=survivorOriginalDropItems[drop.Item];
      if(difficultyDrop(m,drop,item))return true;
      if(item?.category==="card"||item?.category==="equipment")fixed=true;
      return false;
    });
  });
  return fixed&&!scalable;
}
function survivorDifficultyPanel(dialog){
  const sliders=dialog.querySelector(".diff-sliders");
  if(!sliders)return ()=>{};
  const note=document.createElement("small");
  note.className="diff-note";
  note.setAttribute("aria-live","polite");
  sliders.after(note);
  let fixedPool=false;
  function refresh(){
    if(fixedPool){note.textContent="怪物數量與事件頻率可調整，固定掉率不變。";return;}
    const d=Object.fromEntries([...sliders.querySelectorAll("input[data-key]")].map(el=>[el.dataset.key,Number(el.value)]));
    const bonus=Number(((survivorDifficultyFactor(d)-1)*100).toFixed(2));
    note.textContent="難度收益 +"+bonus+"% · Base／Job 經驗、Zeny（含保底）、一般卡裝。敵人傷害、血量、速度各占 ⅓，上限 +100%。MVP 卡及固定掉率不變。";
  }
  sliders.addEventListener("input",refresh);
  return fixed=>{
    fixedPool=fixed;
    for(const input of sliders.querySelectorAll("input[data-key]")){
      const hide=fixed&&["damage","hp","speed"].includes(input.dataset.key);
      input.closest(".diff-row").style.display=hide?"none":"";
      input.disabled=hide;
    }
    refresh();
  };
}
function survivorAddExpeditionOptions(stageId,characterId) {
  const script = pt[stageId];
  const dialog = document.querySelector("#npc-text .diff");
  if (!dialog || !supportsTimedSoloExpedition(script)) return;
  const searchFinal=survivorDeparturePool?.stage===stageId?survivorDeparturePool.finalId:null;
  const sources = survivorDeparturePool?.stage===stageId?survivorDeparturePool.maps:survivorReadyMaps(stageId);
  survivorDeparturePool=null;
  if(!sources.length)return;
  const fields=document.createElement("div"),maps=document.createElement("select"),boss=document.createElement("select");
  const preview=document.createElement("small");
  const atlas=document.createElement("div"),mapImage=document.createElement("img");
  atlas.className="solo-atlas";
  const dropRow=document.createElement("div");
  const custom=!!sources[0].raid?.custom;
  dropRow.className=custom?"gauntlet-info":"stg-loots";
  dropRow.style.maxWidth="100%";
  if(custom){
    // This fixed boss sequence has no normal mobs, events or run upgrades.
    dialog.querySelector(".diff-sliders")?.remove();
    dialog.querySelector("[data-bank]")?.closest(".diff-bank")?.remove();
    dialog.querySelector('[data-out="bank"]')?.remove();
    document.getElementById("npc-name").textContent=sources[0].raid.name+" · 入場設定";
    document.querySelector("#npc-options .primary").textContent="開始挑戰";
    maps.disabled=true;
  }
  const difficultyPanel=survivorDifficultyPanel(dialog);
  const refreshDrops=()=>{
    const source=sources.find(row=>row.id===maps.value);
    difficultyPanel(survivorFixedRewards(source.id,source.monsters,source.raid,boss.value));
    if(source.raid?.reward){
      dropRow.style.whiteSpace="pre-line";
      dropRow.textContent=runePreview(source.raid);
      return;
    }
    if(source.raid?.custom){
      dropRow.innerHTML=`<strong><span>全程減傷 ${gauntletReductionLabel}</span>
        <span>${shadowMaterialIcon(gauntletMedal)}通關獲得極限勳章 × 1</span></strong>
        <p>每隻 MVP 各計時 10 分鐘。<br>逾時技能預告逐漸縮短、範圍逐漸擴大。</p>`;
      return;
    }
    if(source.raid){
      dropRow.innerHTML="<strong>"+(source.raid.material===980099?"每層擊敗 MVP 獲得 1 顆 MVP 轉蛋":"每 3 隻王獲得 1 顆轉蛋，王卡無保底")+" · 通關 "+survivorRaidMaterials[source.raid.material]+" × 1</strong>"+survivorDropIcons(source.raid.bossOnly?source.mvps:[...source.monsters.map(r=>r.id),...source.mvps]);
      return;
    }
    dropRow.innerHTML=(source.mvps.includes(boss.value)?"<strong>MVP 轉蛋 × 1（必掉）</strong>":"")+survivorDropIcons([...source.monsters.map(row=>row.id),boss.value].filter(Boolean),source.id);
  };
  atlas.append(mapImage,preview);
  const pity=document.createElement("div");
  pity.className="solo-mvp-pity";
  const refreshPity=()=>sources[0].raid?.custom?pity.hidden=true:survivorShowPity(pity,boss.value);
  const saved=survivorExpeditionSettings(characterId).maps?.[stageId];
  const remember=()=>!sources[0].raid&&survivorRememberExpedition(characterId,{stage:stageId,
    maps:{...survivorExpeditionSettings(characterId).maps,[stageId]:{sourceId:maps.value,finalId:boss.value}}});
  boss.addEventListener("change",()=>{refreshPity();refreshDrops();remember();});
  preview.setAttribute("aria-live","polite");
  fields.className="solo-map-fields";
  maps.id="solo-expedition-source";
  boss.id="solo-expedition-final";
  function field(label,select){
    const wrapper=document.createElement("label");
    wrapper.append(label,select);
    return wrapper;
  }
  const level=id=>survivorMonsterCatalog[survivorMonsterMapping[id]]?.Level??Xe[id].level;
  for(const source of sources){
    const range=[...new Set(source.range)].join("–");
    const mvps=source.mvps.map(id=>d(Xe[id].name)).join("、");
    maps.append(new Option(custom?source.raid.name:source.name+"（Lv."+range+"）"+(mvps?" · MVP "+mvps:""),source.id));
  }
  if(sources.some(row=>row.id===saved?.sourceId))maps.value=saved.sourceId;
  const update=()=>{
    const source=sources.find(row=>row.id===maps.value);
    boss.replaceChildren();
    const finals=sourceMapFinalCandidates(source);
    for(const row of finals){
      const label={mvp:"MVP",boss:"BOSS",elite:"菁英"}[row.kind];
      boss.append(new Option(d(Xe[row.id].name)+" Lv."+level(row.id)+"（"+label+"）",row.id));
    }
    const selected=survivorExpeditionSettings(characterId).maps?.[stageId];
    if(searchFinal&&finals.some(row=>row.id===searchFinal))boss.value=searchFinal;
    else if(source.id===selected?.sourceId&&finals.some(row=>row.id===selected.finalId))boss.value=selected.finalId;
    if(source.raid){
      maps.dataset.raid="1";
      if(source.raid.custom)maps.dataset.customRaid="1";
      if(source.raid.reward){
        maps.dataset.runeZone=source.raid.routeId;
        maps.dataset.runeMods=source.raid.mods?.code??"";
      }
      boss.value=source.mvps.at(-1);
      boss.disabled=true;
    }
    mapImage.src="assets/"+(re.manifest.mapPreviews?.[source.id]??"atlas/"+source.id+".png");
    mapImage.alt=source.name+"地圖";
    mapImage.className=source.id.startsWith("moc_prydn")?"nightmare":"";
    preview.textContent=(survivorAreas[source.id]?.mvpExtraReduction&&source.mvps.length?"高難地圖 · 全圖減傷 99% · MVP 合計 99.9% · ":survivorAreas[source.id]?.reduction===99?"高難地圖 · 全怪物減傷 99% · ":survivorAreas[source.id]?.bioCard?"次元進階 · 全怪物減傷 99.99% · ":survivorAreas[source.id]?.hard?"高難地圖 · 全怪物減傷 90% · MVP 合計 99% · ":"")+"主力 Lv."+survivorMapLevel(source)+" · "+source.id+" · "+source.monsters.map(({id})=>d(Xe[id].name)+" Lv."+level(id)).join("、");
    if(source.raid)preview.textContent=(source.raid.bossOnly?"入場直接連戰 · ":"10 分鐘後連戰 · ")+(source.raid.titles??source.mvps.map(id=>d(Xe[id].name))).join(" → ");
    refreshPity();
    refreshDrops();
    remember();
  };
  maps.addEventListener("change",update);
  update();
  fields.append(field(custom?"挑戰內容":"來源地圖",maps),atlas,field("終局首領",boss),pity,dropRow);
  const configure=document.createElement("button");
  configure.type="button";configure.className="ro-btn small";configure.id="solo-loadout";
  configure.textContent="進場配置";
  configure.onclick=event=>{
    event.stopPropagation();
    survivorCardKind="skill";
    survivorOpenCardSettings(maps.dataset.customRaid==="1");
  };
  const hero=st(characterId);
  if(hero){
    fields.append(field("攻速藥水 · 整場生效",survivorPotionSelector(hero)));
    fields.append(field("料理 · 六種一起攜帶，整場生效",survivorMealSelector(hero)));
  }
  fields.append(configure);
  if(!custom&&typeof survivorLootGoals!=="undefined")survivorLootGoals.mountFavorite(maps,fields);
  dialog.prepend(fields);
}

function survivorReadExpeditionOptions(){
  const source=document.getElementById("solo-expedition-source");
  if(!source)return undefined;
  const finalId=document.getElementById("solo-expedition-final").value;
  return {sourceId:source.value,finalId,...(source.dataset.raid?{raid:true}:{}),...(source.dataset.customRaid?{customRaid:true}:{}),...(source.dataset.runeZone?{runeZone:source.dataset.runeZone,runeMods:source.dataset.runeMods}:{})};
}

function survivorShowMonsterInfo(game,info){
  if(typeof document==="undefined")return false;
  let panel=document.getElementById("survivor-monster-info");
  if(!panel){
    panel=document.createElement("section");
    panel.id="survivor-monster-info";
    panel.setAttribute("aria-label","怪物情報");
    Object.assign(panel.style,{position:"fixed",top:"15%",right:"12px",width:"min(280px,85vw)",maxHeight:"70vh",overflow:"auto",background:"#202936",color:"#f0f3f7",border:"1px solid #8995a6",borderRadius:"8px",padding:"12px",zIndex:"1000",fontSize:"13px",boxShadow:"0 4px 18px #0006"});
    document.body.append(panel);
  }
  panel.replaceChildren();
  const header=document.createElement("div");header.style.display="flex";header.style.justifyContent="space-between";
  const heading=document.createElement("strong");heading.textContent="怪物情報";
  const close=document.createElement("button");close.type="button";close.textContent="關閉";close.className="ro-btn small";close.onclick=()=>panel.remove();
  header.append(heading,close);panel.append(header);
  const name=document.createElement("h3");name.textContent=info.name+"　Lv."+info.level;panel.append(name);
  if(info.crest){
   const tag=document.createElement("p");
   tag.textContent=({fire:"火",earth:"地",wind:"風",water:"水"})[info.crest.slice(0,-1)]+"之紋章 Lv."+info.crest.slice(-1);
   panel.append(tag);
  }
  const fields=[["怪物 ID",info.id],["HP",Math.ceil(info.hp??0)+" / "+Math.ceil(info.maxHp??0)],["種族",survivorBossRaces[info.race]??info.race],["體型",survivorBossSizes[info.size]??info.size],["屬性",(survivorRenewalElements[info.element]??info.element)+" Lv."+info.elementLevel],["基礎 DEF",info.baseDef],["基礎 MDEF",info.baseMdef]];
  const addRow=(label,value)=>{
    const row=document.createElement("div");row.style.display="flex";row.style.justifyContent="space-between";row.style.padding="4px 0";
    const key=document.createElement("span");key.textContent=label;
    const val=document.createElement("span");val.textContent=String(value);
    row.append(key,val);panel.append(row);return val;
  };
  const monster=survivorMonsterCatalog[info.id];
  if(game?.script?.survivorRaid?.custom)fields.push(["極限連戰減傷",gauntletReductionLabel]);
  else if(survivorAreas[game?.script?.survivorExpedition?.sourceId]?.hard){
    fields.push(["高難地圖減傷",(survivorAreas[game.script.survivorExpedition.sourceId].reduction??90)+"%"]);
    const area=survivorAreas[game.script.survivorExpedition.sourceId];
    if(monster?.Modes?.Mvp&&(area.mvpExtraReduction??(area.reduction!==99)))
      fields.push(["MVP 額外減傷","90%"],["合計減傷",area.reduction===99?"99.9%":"99%"]);
  }
  else if(monster?.RaidDamageTaken!=null)fields.push(["革新減傷",(100-monster.RaidDamageTaken)+"%（"+monster.RaidDamageSource+"）"]);
  if(monster?.ProvisionalStats)fields.push(["資料待核實",monster.Modes?.Mvp?"部分數值暫定":"部分數值暫定，僅普攻"]);
  if(monster && survivorMvpRows[monster.Id]?.[0]?.templateMob===20891)fields.push(["技能組","沿用不明生物，起手至少間隔 8 秒"]);
  for(const [label,value] of fields)addRow(label,value);
  const divider=document.createElement("hr");panel.append(divider);
  for(const [element,rate] of Object.entries(info.attributeRates)){
    const val=addRow(survivorRenewalElements[element]??element,rate+"%");
    val.style.color=rate>100?"#8de5ab":rate<100?"#ffca8a":"#f0f3f7";
  }
  return true;
}
function survivorCloseMonsterInfo(){
  if(typeof document!=="undefined")document.getElementById("survivor-monster-info")?.remove();
}

// HUD and tooltip use the same clocks as the attack channel, in game seconds.
function survivorActionInterval(game){
  return survivorSharedAttackInterval(game);
}
function survivorReadyClock(game,weapon){
  const own = weapon.waiting ? 0 : Math.max(0,weapon.timer||0);
  const support=survivorUsesSupportChannel(weapon.id);
  const readyAt=support?game.survivorSupportReadyAt:game.survivorAttackReadyAt;
  const span=support?game.survivorSupportSpan:game.survivorRecoverySpan;
  const shared=Math.max(0,(readyAt??0)-game.time);
  const cast=weapon.casting;
  const key=weapon.id===game.basicAttack?"basic":weapon.id;
  const interval=game.loadout?.survivorCastRules?.[key]?.interval??0;
  const planned=Math.max(0,(game.survivorLastCast?.[key]??-Infinity)+interval-game.time);
  const left=Math.max(own,shared,cast?.left??0,planned);
  const total=Math.max(planned>0?interval:0,own>0?weapon.cdTotal||own:0,shared>0?span||shared:0,cast?.total??0);
  return {left,fraction: left>1e-9?Math.max(.001,Math.min(1,left/total)):cast?1:0};
}
function survivorBuffDescription(game,buff){
 const id=buff.skill,s=survivorRenewal[id],text=buff.text?.trim();
 if(id==="homunculus"&&game.stats.ext?.homunculusS){
  const [name,detail]=survivorHomunculi[game.stats.ext.homunculusS];
  return name+"　"+detail+(game.stats.ext.overedBoost?survivorOveredText:"");
 }
 if(id==="ro_rk_runemastery"&&game.survivorRunes)return survivorRunes.filter(([key])=>game.survivorRunes.has(key)).map(([, ,name,body])=>name+"　"+body).join(" · ");
 if(id==="ro_gc_poisoningweapon"&&game.loadout.survivorConsumables?.poison){
  const row=survivorPoisons.find(([key])=>key===game.loadout.survivorConsumables.poison);
  if(row)return row[2]+"　"+row[3]+" · "+survivorRenewalDescription(id,game.loadout.survivorSupportRanks[id]);
 }
 if(text)return text;
 if(!s)return we[id]?.name??Rs[id]?.name??id;
 const w=game.weapons.find(v=>v.id===id);
 const rank=w?survivorBaseSkillRank(game,w):Math.min(s.rank,game.loadout?.survivorSupportRanks?.[id]??game.loadout?.survivorPassiveRanks?.[id]??game.loadout?.survivorAttackRanks?.[id]??1);
 const left=s.key==="ST_REJECTSWORD"?" · 反擊剩餘 "+(game.highReject??0)+" 次":"";
 return survivorRenewalDescription(id,rank)+left;
}
function survivorAspectPreview(g,w,upgrade){
  const parts=new Map();
  for(const p of upgrade.parts??[upgrade]){
    const key=p.effect??p.aspect;
    parts.set(key,{...p,amount:p.amount+(parts.get(key)?.amount??0)});
  }
  return [...parts.values()].map(p=>{
    const key=p.aspect;
    const pct=x=>"+"+Number((x*100).toFixed(2))+"%";
    if(key==="cd"&&w.id!==g.basicAttack){
      const rate=survivorDelayRate(g,w),seconds=x=>Number(survivorSkillSharedDelay(g,w,x).toFixed(3))+" 秒";
      return pct(rate)+" → "+pct(Math.min(1,rate+p.amount))+" 共通延遲減免（"+seconds(0)+" → "+seconds(p.amount)+"）";
    }
    if(key==="reach"||key==="area"){
      const cap=key==="reach"?1.5:3,base=Math.min(cap,survivorRunAspect(g,w,key));
      return pct(base)+" → "+pct(Math.min(cap,base+p.amount))+(key==="reach"?" 攻擊距離":" 範圍");
    }
    return WL(p,k=>[w.up[k],0],w.countUnit(),w.speedKey(),w.durNote,w.id===g.basicAttack?survivorRunAspdRate(g):null);
  }).join(" · ");
}
function survivorUpgradeSummary(game,w,mods){
  return (w?.upgradeSummary?.(mods)??[]).map(row=>{
    const key=row.aspect,pct=x=>"+"+Number((100*x).toFixed(2))+"%";
    if(key==="cd")return {...row,text:w.id===game.basicAttack?
      pct(survivorRunAspdRate(game)/100)+" 攻擊速度加成":pct(survivorDelayRate(game,w))+" 共通延遲減免"};
    if(key==="area"||key==="reach")return {...row,text:pct(Math.min(key==="area"?3:1.5,survivorRunAspect(game,w,key)))+(key==="area"?" 範圍":" 攻擊距離")};
    return row;
  });
}
function survivorChestText(game,item,vals,value){
  const id=item.id,stats=game.stats;
  const pct=x=>"+"+Number((100*x).toFixed(2))+"%";
  const n=value??0;
  const result=so.itemText(item,vals,value).split(" · ");
  const shared={
    p_dmg:["傷害",stats.ext?.chestDamage,100],e_dmg:["傷害",stats.ext?.chestDamage,100],b_dmg:["傷害",stats.ext?.chestDamage,100],
    e_critdmg:["暴擊傷害",stats.ext?.chestCritical,200]
  }[id];
  if(["p_discovery","e_surprise","b_plenty","g_avarice","g_wisdom"].includes(id)){
    const artifact=item.slot==="deity";
    const before=so.total(item,vals);
    const gain=item.dropPoints(before+n)-item.dropPoints(before);
    const total=Math.min(200,(stats.ext?.dropPoints??0)+gain);
    result[artifact?1:0]="掉寶率 "+pct(total/100)+"（共用上限 200%）";
  }
  if(shared){
    const [label,current,cap]=shared;
    const rate=Math.min(cap,(current??0)+n*100)/100;
    result[0]=label+" "+pct(rate)+"（共用上限 "+cap+"%）";
  }
  if(["p_cd","b_cd"].includes(id)){
    const rows=[];
    for(const w of game.weapons??[]){
      if(w.id===game.basicAttack)rows.push("普攻速度 "+pct(Math.min(.5,survivorRunAspdRate(game)/100+n/5)));
      else if(survivorAttackCard(w.id)&&survivorRenewalValue(survivorRenewal[w.id]?.delay,survivorBaseSkillRank(game,w))>0)
        rows.push(survivorRenewal[w.id].name+" 共通延遲 "+Number(survivorSkillSharedDelay(game,w,2*n/5).toFixed(3))+" 秒");
    }
    if(rows.length)return rows;
  }
  if(/^[peb]_(area|reach)$/.test(id)){
    const area=id.endsWith("area"),key=area?"area":"reach";
    const rows=(game.weapons??[]).filter(w=>w.id===game.basicAttack||survivorAttackCard(w.id))
      .map(w=>(w.id===game.basicAttack?"普攻":survivorRenewal[w.id]?.name??w.id)+(area?" 範圍 ":" 攻擊距離 ")+pct(Math.min(area?3:1.5,survivorRunAspect(game,w,key)+n)));
    if(rows.length)return rows;
    return [(area?"範圍 ":"攻擊距離 ")+pct(Math.min(area?3:1.5,(area?stats.areaRun??0:(stats.reachMult??1)-1-(stats.reachBase??0))+n))];
  }
  return result;
}
function survivorBattleSkillTip(game,id){
  const s=survivorRenewal[id],w=game.weapons.find(v=>v.id===id);
  const rank=w?survivorBaseSkillRank(game,w):Math.min(s.rank,Math.max(1,game.loadout?.survivorPassiveRanks?.[id]??game.passiveRank?.get(id)??1));
  const desc=survivorRenewalDescription(id,rank);
  const icon=nl(game,id);
  const rows=w?survivorTimingRows(game,w):[];
  const type=game.stats.ext?.renewalLoadout?.weaponType;
  if(s.key==="SC_FATALMENACE"){
    const empowered=upperStacks(game,"ABC_ABYSS_DAGGER")>0||upperActive(game,"ABC_ABYSS_DAGGER");
    rows.unshift(["目前武器的基礎倍率",rank*(empowered?150:120)+"% × "+(type==="Dagger"?2:1)]);
  }
  if(w){
    const mod=w.mod(game),boost=(1+mod.dmg)*game.damageMultiplier()*(coffeeEffects(game,id)?.damage??1);
    const aspects=w.survivorCardAspects?w.upgradeAspects():w.aspects();
    if(aspects.includes("area")){
      const area=(1+mod.area)*game.stats.areaMult-1;
      if(Math.abs(area)>.005)rows.push(["範圍",go(area)]);
    }
    if(aspects.includes("targets")&&survivorExtraTargetCount(w,game)>0)rows.push(["目標數",1+survivorExtraTargetCount(w,game)]);
    if(boost!==1)rows.push(["傷害加成",go(boost-1)]);
    if(survivorSkillCanCrit(id))rows.push(["暴擊率（未扣目標 LUK）",survivorCriticalEnabled(game,s.key)?go(survivorCriticalChance(game,null,{...mod.hit,src:id,survivorCritRank:rank})):"條件未滿足"]);
  }
  const upgrades=survivorUpgradeSummary(game,w,game.skillMod(id,false));
  return '<div class="st-head">'+(icon?'<img src="'+icon+'">':'')+'<div><b>'+s.name+'</b><small>技能 Lv.'+rank+' · 局內 Lv.'+game.skillLevel(id)+'</small></div></div>'+
   '<div class="st-desc">'+desc+'</div><div class="st-rows">'+rows.map(([k,v])=>'<span>'+k+'</span><b>'+v+'</b>').join("")+'</div>'+
   (w&&survivorSpreadKind(game,{src:id})==="echo"?'<div class="st-note">魔力回響 · 0.35 秒後對周圍其他敵人造成 50% 傷害</div>':'')+
   (upgrades.length?'<div class="st-sub">強化</div><ul class="st-hist">'+upgrades.map(v=>'<li class="'+(v.rarity>=0?zr[v.rarity].cls:"from-talent")+'">'+v.text+'</li>').join("")+'</ul>':'');
}
function survivorTimingRows(game,weapon){
  const format=seconds=>Number(seconds.toFixed(3))+" 秒";
  const interval=survivorUsesSupportChannel(weapon.id)?survivorSupportInterval:survivorActionInterval(game);
  if(weapon.id===game.basicAttack){
    const rule=game.loadout?.survivorCastRules?.basic;
    const rows=[["ASPD",survivorEffectiveRunAspd(game)??"—"],["普攻間隔",format(interval)]];
    rows.push(["每秒攻擊次數",Number((1/interval).toFixed(2))]);
    rows.push(["局內攻速加成",Number(survivorRunAspdRate(game).toFixed(2))+"%（上限 "+survivorRunAspdCap+"%）"]);
    const speed=runeActionSpeed(game);
    if(speed>1)rows.push(["迅捷行動速度","+"+Number(((speed-1)*100).toFixed(2))+"%（獨立加成）"]);
    if(rule?.priority)rows.push(["施放優先",rule.priority]);
    if(rule?.interval)rows.push(["最短間隔",format(rule.interval)]);
    return rows;
  }
  const skill=survivorRenewal[weapon.id];
  if(!skill)return [["獨立延遲",format(weapon.finalCooldown(game))]];
  const rank=survivorBaseSkillRank(game,weapon);
  const cast=weapon.finalCastTime?.(game)??0;
  const baseDelay=survivorRenewalValue(skill.delay,rank)/1000;
  const delay=survivorSkillSharedDelay(game,weapon);
  const independent=weapon.finalCooldown(game);
  const rows=[["技能等級","Lv "+rank],["施放類型",survivorUsesSupportChannel(weapon.id)?"獨立輔助（最短 0.3 秒）":"與普攻共用"]];
  if(baseDelay>0)rows.push(["共通延遲減免",Number((100*survivorDelayRate(game,weapon)).toFixed(2))+"%"]);
  if(cast>0||skill.cast||skill.fixed){
    const fixed=survivorFixedCastMs(game,skill,rank)/1000;
    rows.push(["詠唱（變動＋固定）",format(Math.max(0,cast-fixed))+" ＋ "+format(fixed)]);
  }
  const rule=game.loadout?.survivorCastRules?.[weapon.id];
  if(rule?.priority)rows.push(["施放優先",rule.priority]);
  if(rule?.interval)rows.push(["最短間隔",format(rule.interval)]);
  rows.push(["獨立延遲",independent>0?format(independent):"無"],
    ["共通延遲",Math.abs(baseDelay-delay)>.0005?format(baseDelay)+" → "+format(delay):format(delay)],
    ["施放後最快再用",format(Math.max(interval,delay,independent,rule?.interval??0))]);
  return rows;
}
function survivorRefreshTiming(game){
  if(game!==W||!survivorNormalRun(game)||game.time<(game.survivorNextTiming??0))return;
  game.survivorNextTiming=game.time+.2;
  const button=document.getElementById("solo-pace");
  if(!button)return;
  const text="ASPD "+(survivorEffectiveRunAspd(game)??"—");
  if(button.textContent!==text)button.textContent=text;
  const panel=document.getElementById("solo-pace-list");
  if(!panel?.matches(":popover-open"))return;
  const lines=["普攻間隔 "+Number(survivorActionInterval(game).toFixed(3))+" 秒"];
  for(const weapon of game.weapons){
    const skill=survivorRenewal[weapon.id];
    if(weapon.id===game.basicAttack){
      for(const [label,value] of survivorTimingRows(game,weapon).slice(2))lines.push(label+"  "+value);
      continue;
    }
    if(!skill)continue;
    lines.push("",skill.name+"  Lv "+survivorBaseSkillRank(game,weapon));
    for(const [label,value] of survivorTimingRows(game,weapon).slice(1))lines.push(label+"  "+value);
  }
  const box=panel.querySelector("section"),body=lines.join("\n");
  if(box.textContent!==body)box.textContent=body;
}

function survivorMapLootMonster(monster,mapId){
  const card=typeof survivorAreas!=="undefined"&&survivorAreas[mapId]?.bioCard;
  if(monster&&card)return {Id:monster.Id,Modes:{},Drops:[card,301061,301062].map(id=>({Item:"Dimension_Advanced_"+id,Rate:20}))};
  // Shadow hunts share Lux monster records. Never mutate the original drop pool.
  if(mapId!=="shadow_only"||!monster?.FrontierWeapons)return monster;
  const {FrontierWeapons,...rest}=monster;
  return rest;
}
function survivorDropPreview(id,mapId){
  const monster=survivorMapLootMonster(survivorMonsterCatalog[survivorMonsterMapping[id]],mapId);
  if(!monster)return {equipment:[],cards:[]};
  if(monster.BlackFlame)return {equipment:[...throneDrops],cards:[]};
  const drops=rollRenewalDrops(monster,survivorOriginalDropItems,{rng:()=>0,mvpReward:true});
  return {equipment:[...new Set([...drops.equipment,...(monster.GlacierGear??[]),...(monster.Drops??[]).flatMap(d=>d.EquipmentPool??[]),...(monster.MineWeapons??monster.FrontierWeapons??monster.DepthWeapons??[])].filter(i=>Ae[i]))],cards:drops.cards.filter(i=>Zt[i]),plans:monster.MinePlans};
}

function survivorCardEffectRows(id){
 return survivorCardLines(id).map(l=>l.text()).filter(t=>!t.startsWith("插槽："))
  .flatMap(t=>t.split(/(?<=。)|\n/)).filter(t=>t.trim())
  .map(t=>'<span class="card-effect-line">'+t+'</span>').join("");
}
function survivorCardSlots(slots,interactive=false){
 return Array.from(slots,(id,i)=>{
  if(!id||!Zt[id])return '<span class="sv-socket vacant"><em>'+(i+1)+'</em>空槽'+(interactive?' · 點選插卡':'')+'</span>';
  return '<span class="sv-socket"><img alt="" src="'+Ca(id)+'"><span><b>'+(i+1)+' · '+Tc(jt(id))+'</b><small>'+survivorCardEffectRows(id)+'</small></span></span>';
 }).join("");
}
function survivorGearSection(kind,title,body){
 return body?'<section class="wear-'+kind+'"><h4>'+title+'</h4>'+body+'</section>':'';
}
function Am(item,view="detail"){
 const base=[survivorCapsuleDescription(item.itemId)];
 if(["A","B","C","D"].includes(item.equipmentGrade)){
  base.push(frontierById[item.itemId]?.grades?.length?frontierGradeText(item):"<li>評級 "+item.equipmentGrade+"</li>");
 }
 const lines=Array.from(enchantSlots(item).keys(),i=>{
  const en=enchantEntry(item,i);
  return '<li aria-label="附魔 '+(i+1)+'"><span>'+(i+1)+'</span><div>'+(en?'<b>'+Tc(en.name)+'</b><small>'+Tc(enchantText(en))+'</small>':'未附魔')+'</div></li>';
 });
 const chosenAffixes=[];
 for(const [j] of smithAffixSlots(item).entries()){
  const option=smithAffixEntry(item,j);
  if(option)chosenAffixes.push('<li><span>'+(j+1)+'</span><div><b>'+Tc(option.name)+'</b></div></li>');
 }
 const affixes=Ri(item).map(bonus=>'<li class="bon-affix">'+Tc(bonus.text(1))+'</li>');
 const jewels=[];
 for(let i=0;i<ub(item.tier,item.quality);i++){
  const n=item.jewels?.[i]?na(item.jewels[i]):null;
  jewels.push(n?'<li class="bon-jewel"><img alt="" src="'+(re.icons.get(_s[n.color].icon)??"")+'">'+Tc(Yn(n))+' · '+Tc(yi(n,Eh(item.itemId)))+'</li>':'<li>空寶石槽</li>');
 }
 const list=rows=>rows.join("")?'<ul class="bon-list">'+rows.join("")+'</ul>':"";
 const slots=item.cards??[],click=view==="inventory";
 const cards=slots.length&&view!=="worn"?survivorGearSection("cards","卡片　"+slots.filter(Boolean).length+" / "+slots.length,
  (click?'<button type="button" id="cp-inv-sockets" aria-label="管理卡片" class="bon-card">':'<div class="bon-card">')+
  survivorCardSlots(slots,click)+(click?'</button>':'</div>')):"";
 const html=survivorGearSection("effects","裝備效果",list(base))+
  survivorGearSection("enchants","附魔",lines.length?'<ol>'+lines.join("")+'</ol>':"")+
  survivorGearSection("enchants wear-smith-affixes","詞綴",chosenAffixes.length?'<ol>'+chosenAffixes.join("")+'</ol>':"")+
  cards+survivorGearSection("affixes","詞條",list(affixes))+survivorGearSection("jewels","寶石",list(jewels));
 return html?'<div class="gear-details">'+html+'</div>':"";
}
function survivorWornSections(item){return Am(item,"worn")}
function survivorTipScroll(root,tip,getTarget){
 if(root.survivorWheel)root.removeEventListener("wheel",root.survivorWheel);
 root.survivorWheel=event=>{
  if(event.ctrlKey||tip.classList.contains("hidden")||!getTarget()?.contains(event.target))return;
  const before=tip.scrollTop;
  tip.scrollTop+=event.deltaY*(event.deltaMode===1?18:event.deltaMode===2?tip.clientHeight:1);
  if(before!==tip.scrollTop)event.preventDefault();
 };
 root.addEventListener("wheel",root.survivorWheel,{passive:false});
}
function survivorSocketPanel(item){
  const slots=item?.cards??[],used=slots.filter(Boolean).length;
  const title='<div class="socket-summary">已插卡片<small>'+used+' / '+slots.length+'</small></div>';
  if(!slots.length)return title+'<div class="empty-note">'+(item?'這件裝備沒有卡槽。':'這個部位尚未穿戴裝備。')+'</div>';
  const rows=survivorCardSlots(slots,true);
  const actions='<div class="btn-row"><button class="ro-btn small" id="cp-add-cards">插卡</button>'+(used?'<button class="ro-btn small" id="cp-strip-cards">卸下卡片</button>':'')+'</div>';
  return title+actions+'<button type="button" id="cp-cur-sockets" title="管理卡片">'+rows+'</button>';
}

function survivorPeerBody(look){
  const key=look.body;
  if(typeof key==="string"&&Object.hasOwn(re.manifest.characters.bodies,key)&&re.manifest.characters.bodies[key]?.[look.gender])return key;
  const base=look.promotion??look.job;
  return look.peco?base+"_peco":base;
}

function survivorBossFraction(enemy){
  return enemy.dead||!(enemy.maxHp>0)?0:Math.min(1,Math.max(0,enemy.hp/enemy.maxHp));
}

function survivorBindSocketSearch(root,keep){
  const field=root.querySelector("#cp-sock-search"),empty=root.querySelector("#cp-sock-empty");
  const normalize=s=>s.normalize("NFKC").toLowerCase().replace(/\s+/g,"");
  const cards=Array.from(root.querySelectorAll(".sock-card[data-id]"),node=>[node,normalize(node.dataset.id+" "+node.textContent)]);
  field.value=keep?root.dataset.cardQuery||"":"";
  field.oninput=()=>{
    root.dataset.cardQuery=field.value;
    const query=normalize(field.value);
    let count=0;
    for(const [node,text] of cards){
      const match=text.includes(query);
      node.style.display=match?"":"none";
      if(match)count++;
    }
    empty.hidden=!cards.length||count>0;
  };
  field.oninput();
}
