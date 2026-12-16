// This source is appended to the generated Coffee client for the static solo build.
let survivorUi = null;
let survivorRetryTarget = null;
let survivorRetryTimer = 0;
let survivorCardKind = "skill";

function survivorStarterJob(job) {
  return job === "taekwon" || job === "ninja" || job === "gunslinger";
}

function survivorNormalRun(game) {
  return !!survivorUi && !!game && !game.story && !game.endless && !game.coop
    && !game.replayMoves && game.stageId !== coffeeTrainingId && !pt[game.stageId]?.arena;
}

function survivorMount() {
  survivorUi = bindSoloControls({
    storage: localStorage,
    onSpeed(speed) {
      if (survivorNormalRun(W) && W.state !== "over") oW(speed);
    },
    onCards(enabled) {
      if (!survivorNormalRun(W) || W.state === "over") return;
      W.autoPick = enabled;
      if (!enabled || W.state !== "levelup") return;
      if (W.hand?.level?.length) survivorAutoLevel(W, W.hand.level);
      if (W.hand?.chest?.length) survivorAutoChest(W, W.hand.chest);
    },
    onRetry: survivorScheduleRetry,
  });
  for (const button of document.querySelectorAll("#solo-card-kind [data-solo-kind]")) {
    button.onclick = () => {
      if (survivorCardKind === button.dataset.soloKind) return;
      survivorCardKind = button.dataset.soloKind;
      document.getElementById("solo-skill-panel").scrollTop = 0;
      survivorRenderSkillOptions();
    };
  }
}

function survivorApplyBattleOptions(game) {
  survivorCloseMonsterInfo();
  const relocation=document.getElementById("solo-relocation");
  if(relocation){
    relocation.hidden=!game.loadout?.survivorRelocation;
    relocation.onclick=()=>{if(W===game)survivorManualRelocation(game);};
  }
  const estimation=document.getElementById('solo-estimation');
  if(estimation){estimation.hidden=!game.loadout?.survivorEstimation;estimation.onclick=()=>{if(W===game&&!survivorManualEstimation(game))estimation.title='附近沒有可查詢的怪物';};}
  for(const id of ["ro_ht_removetrap","ro_ht_springtrap"]){const button=document.getElementById("solo-"+id);if(button){button.hidden=!game.weapons?.some(w=>w.id===id);button.onclick=()=>{if(W===game&&!survivorManualTrapRemoval(game,id))button.title="附近沒有可解除的陷阱";};}}
  survivorBindAttackElementSelectors(game);
  survivorBindFieldSelector(game);
  survivorBindHindsightSelector(game);
  const normal = survivorNormalRun(game);
  document.getElementById("solo-battle-options").hidden = !normal;
  if (!normal) return;
  const {speed, autoCards} = survivorUi.preferences;
  oW(speed);
  game.autoPick = autoCards;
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
  for(const [kind,label,field] of [["wind","溫暖的風","survivorMildWind"],["converter","肯貝特","survivorConverterElement"],["arrow","箭矢","survivorArrowElement"]]){
    const selector=document.getElementById(prefix+kind);
    if(!selector)continue;
    const options=survivorElementOptions(game,kind);
    selector.hidden=!options.length;
    selector.replaceChildren();
    if(kind==="arrow"&&!game[field]){const placeholder=document.createElement("option");placeholder.value="";placeholder.textContent="箭矢：原始屬性";placeholder.disabled=true;selector.append(placeholder);}
    for(const element of options){const option=document.createElement("option");option.value=element;option.textContent=label+"："+names[element];selector.append(option);}
    selector.value=game[field]??"";
    selector.onchange=()=>{if(active()&&game.state!=="over")survivorSelectAttackElement(game,kind,selector.value);selector.value=game[field]??"";};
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

function survivorAttackSelection(character,ranks){
  const key=survivorSupportPreferenceKey(character);
  const disabled=new Set(typeof survivorUi!=="undefined"?survivorUi?.preferences?.attackDisabled?.[key]??[]:[]);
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
  const job = game.classDef.id;
  return pickSoloBuild(offers, soloPriority(preferences, job), soloRules(preferences, job),
    offer => survivorPriorityId(idOf(offer), game));
}

function survivorBanned(game, id) {
  if (!survivorNormalRun(game)) return false;
  const base = survivorPriorityId(id, game);
  return game.banished.has(id) || game.banished.has(base)
    || !soloAllowsSkill(soloRules(survivorUi.preferences, game.classDef.id), base);
}

function survivorFreeCardActions(game) {
  if (!survivorNormalRun(game)) return game.perksLeft;
  return {...game.perksLeft, reroll: Infinity, reroll_card: Infinity, banish: Infinity, banish_up: Infinity};
}

function survivorChooseLevelCard(game, hand) {
  const rules = soloRules(survivorUi.preferences, game.classDef.id);
  const constrained = Object.values(rules).some(rule => rule.banned || rule.cap !== null);
  return chooseSoloBuild(hand, {
    allows: card => survivorLevelCard(game,card.id) && !survivorBanned(game, card.id)
      && soloAllowsSkill(rules, survivorPriorityId(card.id, game), card.rank),
    pick: cards => {
      const preferred=survivorPreferredSkill(game,cards,card=>card.id);
      const order=survivorUi.preferences.aspectPriorities?.[game.classDef.id]??[];
      if(!order.length)return preferred??dE(game,cards);
      const candidates=preferred?cards.filter(card=>survivorPriorityId(card.id,game)===survivorPriorityId(preferred.id,game)):cards;
      return pickSoloAspect(candidates,order)??preferred??dE(game,cards);
    },
    redraw: allows => game.rollChoices(allows),
    constrained: constrained || hand.some(card => !survivorLevelCard(game,card.id)),
  });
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

function survivorRenderSupportOptions(character,game,help,panel,list,reset,rerender=survivorRenderSkillOptions){
  const key=survivorSupportPreferenceKey(character);
  if(!key)return;
  const loadout=yg(character);
  const ranks=survivorConfiguredSupportRanks(character,loadout.weapon?.wtype,loadout.shield);
  const prefs=survivorUi.preferences;
  const disabled=new Set(prefs.supportDisabled?.[key]??[]);
  const previous=prefs.supportPriorities?.[key]??[];
  const order=[...new Set([...previous,...Object.keys(ranks)])].filter(id=>Object.hasOwn(ranks,id));
  help.textContent=order.length?Ju(character)+"｜勾選攜帶技能及排列優先順序，下次進場生效。":"目前沒有已學習且可自動施放的輔助技能。";
  if(!order.length)return;
  panel.hidden=false;
  reset.hidden=false;
  reset.textContent="重設本角色職業輔助設定";
  reset.onclick=()=>{
    const supportDisabled={...prefs.supportDisabled},supportPriorities={...prefs.supportPriorities};
    delete supportDisabled[key];delete supportPriorities[key];
    survivorUi.update({supportDisabled,supportPriorities});rerender();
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
    const description=document.createElement("small");description.className="solo-skill-description";description.textContent=survivorRenewalDescription(id,ranks[id]);name.append(description);
    const level=document.createElement("span");level.textContent="Lv."+ranks[id];
    const enabled=document.createElement("input");enabled.type="checkbox";enabled.checked=!disabled.has(id);enabled.setAttribute("aria-label","攜帶 "+we[id].name);
    enabled.onchange=()=>{
      const values=new Set(survivorUi.preferences.supportDisabled?.[key]??[]);
      if(enabled.checked)values.delete(id);else values.add(id);
      survivorUi.update({supportDisabled:{...survivorUi.preferences.supportDisabled,[key]:[...values]}});
    };
    row.append(rank,name,level,enabled,document.createElement("span"));list.append(row);
  }
}

function survivorRenderAspectPriority(job,visible){
  const pane=document.getElementById("solo-aspect-priority");
  if(!pane)return;
  pane.hidden=!visible;pane.replaceChildren();
  if(!visible)return;
  const labels={dmg:"傷害",count:"數量",targets:"目標數",area:"範圍",reach:"射程",cd:"間隔／冷卻",cast:"詠唱",duration:"持續時間",speed:"速度",new:"新技能"};
  const saved=survivorUi.preferences.aspectPriorities?.[job]??[];
  const order=[...new Set([...saved,...soloUpgradeAspects])].filter(id=>soloUpgradeAspects.includes(id));
  const title=document.createElement("p");title.textContent="強化項目優先順序（同技能優先比較；未指定技能時比較全部）";pane.append(title);
  const tip=document.createElement("p");
  tip.textContent="近戰命中會濺射，普攻 3 公尺、技能 2 公尺。遠程普攻額外彈射 3 隻、技能 2 隻，每跳最遠 4 公尺。單體法術命中 0.35 秒後在原地回響，對 2.5 公尺內其他敵人造成 50% 傷害。範圍加成放大技能、濺射與回響，每滿 25% 多彈 1 隻。";
  pane.append(tip);
  for(const [index,id] of order.entries()){
    const label=document.createElement("label");label.style.display="inline-flex";label.style.gap="4px";label.style.margin="4px";label.textContent=labels[id];
    const rank=document.createElement("input");rank.type="number";rank.min="1";rank.max=String(order.length);rank.value=String(index+1);rank.style.width="3.5em";rank.setAttribute("aria-label",labels[id]+" 強化順位");
    rank.onchange=()=>{const position=Math.max(1,Math.min(order.length,Math.trunc(Number(rank.value))||index+1))-1;order.splice(index,1);order.splice(position,0,id);survivorUi.update({aspectPriorities:{...survivorUi.preferences.aspectPriorities,[job]:order}});survivorRenderAspectPriority(job,true);};
    label.append(rank);pane.append(label);
  }
  const reset=document.createElement("button");reset.type="button";reset.className="ro-btn small";reset.textContent=saved.length?"取消強化順位":"啟用強化順位";reset.onclick=()=>{const next={...survivorUi.preferences.aspectPriorities};if(saved.length)delete next[job];else next[job]=order;survivorUi.update({aspectPriorities:next});survivorRenderAspectPriority(job,true);};pane.append(reset);
}
function survivorRenderSkillOptions(focusId) {
  const help = document.getElementById("solo-skill-help");
  const panel = document.getElementById("solo-skill-panel");
  const list = document.getElementById("solo-skill-list");
  const reset = document.getElementById("solo-skill-reset");
  const scrollTop = panel.scrollTop;
  const kind = survivorCardKind;
  const chest = kind === "chest";
  const support = kind === "support";
  const priorityKey = chest ? "chestPriorities" : "priorities";
  const rulesKey = chest ? "chestRules" : "skillRules";
  const label = support ? "輔助技能" : chest ? "寶箱物品" : "技能";
  const heading=panel.querySelector(".solo-skill-heading");
  if(heading){heading.children[2].textContent=support?"技能等級":"等級上限";heading.children[3].textContent=support?"攜帶":"星標";heading.children[4].textContent=support?"":"放逐";}
  document.getElementById("solo-card-name").textContent = label;
  for (const button of document.querySelectorAll("#solo-card-kind [data-solo-kind]")) {
    button.setAttribute("aria-pressed", String(button.dataset.soloKind === kind));
  }
  list.replaceChildren();
  panel.hidden = reset.hidden = true;
  survivorRenderAspectPriority(null,false);
  const {character, game} = survivorSkillOptionsContext();
  if (!character) {
    help.textContent = "先選擇角色，即可設定該職業的" + label + "規則。";
    return;
  }
  if(support){survivorRenderSupportOptions(character,game,help,panel,list,reset);return;}
  const job = (game?.classDef ?? Oc(character)).id;
  survivorRenderAspectPriority(job,!chest);
  const items = chest ? new Map(Object.values(Rs).map(item => [
    item.id, {name: d(item.name), icon: Li(item.slot, item.id)},
  ])) : coffeeReadJob(character.job, () => {
    const context = game ?? {classDef: Oc(character), loadout: yg(character), look: {look: character.look}};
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
    + (chest ? "Lv 1 為新物品（+0），上限留空即不限。" : "等級上限留空即不限。");
  panel.hidden = false;
  reset.hidden = !previous.length && !Object.keys(rules).length;
  reset.textContent = "重設本職業" + label + "設定";
  reset.onclick = () => {
    const priorities = {...survivorUi.preferences[priorityKey]};
    const rulesByJob = {...survivorUi.preferences[rulesKey]};
    delete priorities[job];
    delete rulesByJob[job];
    survivorUi.update({[priorityKey]: priorities, [rulesKey]: rulesByJob});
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
    label.append(skill.name);
    if(!chest&&survivorRenewal[id]){const description=document.createElement("small");description.className="solo-skill-description";const loadout=game?.loadout??yg(character);const ranks=survivorConfiguredAttackRanks(character,loadout.weapon?.wtype,loadout.shield);description.textContent=survivorRenewalDescription(id,ranks[id]??1);label.append(description);}
    if(!chest){
      const loadout=game?.loadout??yg(character), ranks=survivorConfiguredAttackRanks(character,loadout.weapon?.wtype,loadout.shield), key=survivorSupportPreferenceKey(character);
      if(key&&Object.hasOwn(ranks,id)){
        const carry=document.createElement("input");carry.type="checkbox";
        carry.checked=!(survivorUi.preferences.attackDisabled?.[key]??[]).includes(id);
        carry.setAttribute("aria-label","攜帶 "+skill.name);carry.title="下次進場攜帶";
        carry.onchange=()=>{const values=new Set(survivorUi.preferences.attackDisabled?.[key]??[]);if(carry.checked)values.delete(id);else values.add(id);survivorUi.update({attackDisabled:{...survivorUi.preferences.attackDisabled,[key]:[...values]}})};
        label.append(carry);
      }
    }

    function changeRule(patch) {
      const current = soloRules(survivorUi.preferences, job, kind);
      const updated = {...current, [id]: {...current[id], ...patch}};
      survivorUi.update({[rulesKey]: {...survivorUi.preferences[rulesKey], [job]: updated}});
      reset.hidden = !soloPriority(survivorUi.preferences, job, kind).length
        && !Object.keys(soloRules(survivorUi.preferences, job, kind)).length;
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
    row.append(rank, label, cap);
    for (const [key, labelText, off, on] of [
      ["star", "星標", "☆", "★"],
      ["banned", "放逐", "○", "×"],
    ]) {
      const button = document.createElement("button");
      button.type = "button";
      button.className = "ro-btn small" + (key === "star" ? " solo-star" : "");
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
      };
      row.append(button);
    }
    list.append(row);
    if (id === focusId) rank.focus();
  }
  if (!focusId) panel.scrollTop = scrollTop;
}

function survivorAutoDeity(game, skills) {
  if (!survivorNormalRun(game) || !survivorUi.preferences.autoCards || !skills.length) return false;
  const skill = survivorPreferredSkill(game, skills, id => id)
    ?? skills.find(key => game.focused.has(key)) ?? skills[0];
  queueMicrotask(() => {
    if (W !== game || game.state !== "levelup") return;
    game.chooseSkillDeity(skill);
    Ts();
  });
  return true;
}

function survivorChestBans(game) {
  if (!survivorNormalRun(game)) return game.banishedItems;
  const rules = soloRules(survivorUi.preferences, game.classDef.id, "chest");
  return new Set([...game.banishedItems, ...Object.keys(rules).filter(id => rules[id].banned)]);
}

function survivorChooseChestCard(game, hand) {
  const preferences = survivorUi.preferences;
  const job = game.classDef.id;
  const rules = soloRules(preferences, job, "chest");
  const priority = soloPriority(preferences, job, "chest");
  const opts = game.chestOpts();
  const allows = card => soloChestAllowed(game.runItems.slots, rules, opts.banished, card);
  return chooseSoloBuild(hand, {
    allows,
    pick: cards => pickSoloBuild(cards, priority, rules, card => card.item) ?? uE(game, cards),
    redraw: () => {
      const banished = new Set(opts.banished);
      for (const item of Object.values(Rs)) {
        if (!allows({slot: item.slot, item: item.id})) banished.add(item.id);
      }
      return game.runItems.roll(game.deityLearned(), {...opts, banished});
    },
    constrained: true,
  });
}

function survivorAutoChest(game, hand) {
  if (!survivorNormalRun(game) || !survivorUi.preferences.autoCards) return false;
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

function survivorAdvance(game, elapsed) {
  if (survivorNormalRun(game) && survivorUi.preferences.autoCards && game.banking &&
      game.state === "playing" && game.bankCount > 0) game.pressBank();
  game.advance(elapsed);
}

function survivorSettle(game, characterId, abandoned) {
  survivorCloseMonsterInfo();
  const relocation=document.getElementById("solo-relocation");
  if(relocation){relocation.hidden=true;relocation.onclick=null;}
  const estimation=document.getElementById('solo-estimation');if(estimation){estimation.hidden=true;estimation.onclick=null;}
  for(const id of ["ro_ht_removetrap","ro_ht_springtrap"]){const button=document.getElementById("solo-"+id);if(button){button.hidden=true;button.onclick=null;}}
  document.getElementById("solo-battle-options").hidden = true;
  const canRetry = !abandoned && survivorNormalRun(game) && characterId !== "dev";
  document.getElementById("solo-retry-option").hidden = !canRetry;
  if (survivorRetryTarget?.game !== game || !canRetry) {
    survivorRetryTarget = canRetry ? {game, characterId} : null;
  }
  survivorScheduleRetry();
}

function survivorScheduleRetry() {
  document.getElementById("solo-pace-list")?.hidePopover?.();
  clearTimeout(survivorRetryTimer);
  survivorRetryTimer = 0;
  const message = document.getElementById("solo-retry-status");
  message.textContent = "";
  const target = survivorRetryTarget;
  if (!target || !survivorUi.preferences.retry || W !== target.game) return;
  message.textContent = "結算完成，3 秒後自動再戰。";
  survivorRetryTimer = setTimeout(async () => {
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
      await Zi(character, null, {...difficulty, survivorExpedition: target.game.script.survivorExpedition}, stageId);
    } catch (error) {
      console.error(error);
      ve("loading");
      await os(character.id);
    }
  }, 3000);
}

function survivorAddExpeditionOptions(stageId) {
  const script = pt[stageId];
  const dialog = document.querySelector("#npc-text .diff");
  if (!dialog || !supportsTimedSoloExpedition(script)) return;
  const sources = survivorReadyMaps(stageId);
  if (sources.length) {
    const fields = document.createElement("div");
    fields.className = "diff-bank";
    const maps = document.createElement("select");
    maps.id = "solo-expedition-source";
    const boss = document.createElement("select");
    boss.id = "solo-expedition-final";
    for (const source of sources) maps.append(new Option(source.name + "（Lv." + source.range.join("–") + "）", source.id));
    const update = () => {
      const source = sources.find(row => row.id === maps.value);
      boss.replaceChildren();
      for (const row of sourceMapFinalCandidates(source)) {
        const label = {mvp:"MVP",boss:"BOSS",elite:"菁英"}[row.kind];
        boss.append(new Option(d(Xe[row.id].name) + "（" + label + "）", row.id));
      }
    };
    maps.addEventListener("change", update);
    update();
    const mapLabel = document.createElement("label");
    mapLabel.append("怪物來源地圖 ", maps);
    const bossLabel = document.createElement("label");
    bossLabel.append("終局首領 ", boss);
    fields.append(mapLabel,bossLabel);
    dialog.prepend(fields);
    return;
  }
  const fields = document.createElement("div");
  fields.className = "diff-bank";
  const stages = document.createElement("select");
  stages.id = "solo-expedition-stages";
  for (const count of [1, 2, 3, 4]) stages.append(new Option(String(count), String(count)));
  stages.value = "4";
  const stageLabel = document.createElement("label");
  stageLabel.append("階段數 ", stages);
  fields.append(stageLabel);
  const ids = timedSoloMvpIds(survivorExpeditionBase(script, stageId), id => Xe[id]?.boss === "mvp");
  if (ids.length > 1) {
    const boss = document.createElement("select");
    boss.id = "solo-expedition-mvp";
    for (const id of ids) boss.append(new Option(d(Xe[id].name), id));
    boss.value = ids.at(-1);
    const bossLabel = document.createElement("label");
    bossLabel.append("終局 MVP ", boss);
    fields.append(bossLabel);
  }
  dialog.prepend(fields);
}

function survivorReadExpeditionOptions() {
  const source = document.getElementById("solo-expedition-source");
  if (source) return {sourceId:source.value,finalId:document.getElementById("solo-expedition-final")?.value??null};
  const stageCount = document.getElementById("solo-expedition-stages");
  if (!stageCount) return undefined;
  return {stageCount: Number(stageCount.value),
    mvpId: document.getElementById("solo-expedition-mvp")?.value ?? null};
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
  const races={Formless:"無形",Undead:"不死",Brute:"動物",Plant:"植物",Insect:"昆蟲",Fish:"魚貝",Demon:"惡魔",DemiHuman:"人形",Angel:"天使",Dragon:"龍"};
  const sizes={Small:"小型",Medium:"中型",Large:"大型"};
  const fields=[["怪物 ID",info.id],["HP",Math.ceil(info.hp??0)+" / "+Math.ceil(info.maxHp??0)],["種族",races[info.race]??info.race],["體型",sizes[info.size]??info.size],["屬性",(survivorRenewalElements[info.element]??info.element)+" Lv."+info.elementLevel],["基礎 DEF",info.baseDef],["基礎 MDEF",info.baseMdef]];
  const addRow=(label,value)=>{
    const row=document.createElement("div");row.style.display="flex";row.style.justifyContent="space-between";row.style.padding="4px 0";
    const key=document.createElement("span");key.textContent=label;
    const val=document.createElement("span");val.textContent=String(value);
    row.append(key,val);panel.append(row);return val;
  };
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
  return survivorSharedAttackInterval(game)/(survivorSteelBodyActive(game)?.75:1);
}
function survivorReadyClock(game,weapon){
  const own = weapon.waiting ? 0 : Math.max(0,weapon.timer||0);
  const shared = Math.max(0,(game.survivorAttackReadyAt??0)-game.time);
  const cast=weapon.casting;
  const left=Math.max(own,shared,cast?.left??0);
  const total=Math.max(own>0?weapon.cdTotal||own:0,shared>0?game.survivorRecoverySpan||shared:0,cast?.total??0);
  return {left,fraction: left>1e-9?Math.max(.001,Math.min(1,left/total)):cast?1:0};
}
function survivorTimingRows(game,weapon){
  const format=seconds=>Number(seconds.toFixed(3))+" 秒";
  const interval=survivorActionInterval(game);
  if(weapon.id===game.basicAttack)return [["ASPD",survivorEffectiveRunAspd(game)??"—"],["普攻間隔",format(interval)]];
  const skill=survivorRenewal[weapon.id];
  if(!skill)return [["獨立延遲",format(weapon.finalCooldown(game))]];
  const rank=survivorBaseSkillRank(game,weapon);
  const cast=weapon.finalCastTime?.(game)??0;
  const baseDelay=survivorRenewalValue(skill.delay,rank)/1000;
  const delay=survivorSkillSharedDelay(game,weapon);
  const independent=weapon.finalCooldown(game);
  const rows=[["技能等級","Lv "+rank]];
  if(cast>0||skill.cast||skill.fixed){
    const fixed=survivorRenewalValue(skill.fixed,rank)*(game.stats.ext?.renewalLoadout?.castHeal?.fixedCastRate??1)/1000;
    rows.push(["詠唱（變動＋固定）",format(Math.max(0,cast-fixed))+" ＋ "+format(fixed)]);
  }
  rows.push(["獨立延遲",independent>0?format(independent):"無"],
    ["共通延遲",Math.abs(baseDelay-delay)>.0005?format(baseDelay)+" → "+format(delay):format(delay)],
    ["施放後最快再用",format(Math.max(interval,delay,independent))]);
  return rows;
}
function survivorRefreshTiming(game){
  if(game!==W||!survivorNormalRun(game)||game.time<(game.survivorNextTiming??0))return;
  game.survivorNextTiming=game.time+.2;
  const button=document.getElementById("solo-pace");
  if(!button)return;
  const text="ASPD "+(survivorEffectiveRunAspd(game)??"—")+" ▾";
  if(button.textContent!==text)button.textContent=text;
  const panel=document.getElementById("solo-pace-list");
  if(!panel?.matches(":popover-open"))return;
  const lines=["普攻間隔 "+Number(survivorActionInterval(game).toFixed(3))+" 秒"];
  for(const weapon of game.weapons){
    const skill=survivorRenewal[weapon.id];
    if(!skill||weapon.id===game.basicAttack)continue;
    lines.push("",skill.name+"  Lv "+survivorBaseSkillRank(game,weapon));
    for(const [label,value] of survivorTimingRows(game,weapon).slice(1))lines.push(label+"  "+value);
  }
  const box=panel.querySelector("section"),body=lines.join("\n");
  if(box.textContent!==body)box.textContent=body;
}
