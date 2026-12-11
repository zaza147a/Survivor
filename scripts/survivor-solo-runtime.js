// This source is appended to the generated Coffee client for the static solo build.
let survivorUi = null;
let survivorRetryTarget = null;
let survivorRetryTimer = 0;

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
      if (enabled && W.state === "levelup" && W.hand?.level?.length) {
        survivorAutoLevel(W, W.hand.level);
      }
    },
    onRetry: survivorScheduleRetry,
  });
}

function survivorApplyBattleOptions(game) {
  const normal = survivorNormalRun(game);
  document.getElementById("solo-battle-options").hidden = !normal;
  if (!normal) return;
  const {speed, autoCards} = survivorUi.preferences;
  oW(speed);
  game.autoPick = autoCards;
}

function survivorPriorityId(id, game) {
  return (id === game.basicAttack && game.weaponBasic) || we[id]?.coffeeBase || id;
}

function survivorSkillOptionsIds(context) {
  const basic = context.weaponBasic ?? bj(context.loadout.weapon?.wtype);
  const ids = [...coffeeEligible(context), ...context.loadout.starts.map(start => start.skill), basic,
    ...(context.weapons?.map(weapon => weapon.id) ?? []), ...(context.passiveRank?.keys() ?? [])];
  return new Set(ids.map(id => survivorPriorityId(id, context)));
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

function survivorFreeSkillActions(game) {
  if (!survivorNormalRun(game)) return game.perksLeft;
  return {...game.perksLeft, reroll: Infinity, reroll_card: Infinity, banish: Infinity, banish_up: Infinity};
}

function survivorChooseLevelCard(game, hand) {
  const rules = soloRules(survivorUi.preferences, game.classDef.id);
  const constrained = Object.values(rules).some(rule => rule.banned || rule.cap !== null);
  return chooseSoloBuild(hand, {
    allows: card => card.id !== "potion" && !survivorBanned(game, card.id)
      && soloAllowsSkill(rules, survivorPriorityId(card.id, game), card.rank),
    pick: cards => survivorPreferredSkill(game, cards, card => card.id) ?? dE(game, cards),
    redraw: allows => game.rollChoices(allows),
    constrained,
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

function survivorRenderSkillOptions(focusId) {
  const help = document.getElementById("solo-skill-help");
  const panel = document.getElementById("solo-skill-panel");
  const list = document.getElementById("solo-skill-list");
  const reset = document.getElementById("solo-skill-reset");
  const scrollTop = panel.scrollTop;
  list.replaceChildren();
  panel.hidden = reset.hidden = true;
  const {character, game} = survivorSkillOptionsContext();
  if (!character) {
    help.textContent = "先選擇角色，即可設定該職業可用的技能。";
    return;
  }
  const {job, name, skills} = coffeeReadJob(character.job, () => {
    const context = game ?? {classDef: Oc(character), loadout: yg(character)};
    const ids = survivorSkillOptionsIds(context);
    return {
      job: context.classDef.id,
      name: Ju(character),
      skills: new Map([...ids].filter(id => we[id]?.name).map(id => [
        id, {name: we[id].name, icon: re.icons.get(we[id].icon)},
      ])),
    };
  });
  if (!skills.size) {
    help.textContent = name + "目前沒有可設定的技能。";
    return;
  }
  const preferences = survivorUi.preferences;
  const previous = soloPriority(preferences, job);
  const rules = soloRules(preferences, job);
  const order = [...new Set([...previous, ...skills.keys()])].filter(id => skills.has(id));
  help.textContent = name + "｜星標優先，其次看順位。等級上限留空即不限。";
  panel.hidden = false;
  reset.hidden = !previous.length && !Object.keys(rules).length;
  reset.onclick = () => {
    const priorities = {...survivorUi.preferences.priorities};
    const skillRules = {...survivorUi.preferences.skillRules};
    delete priorities[job];
    delete skillRules[job];
    survivorUi.update({priorities, skillRules});
    survivorRenderSkillOptions();
  };

  for (const [index, id] of order.entries()) {
    const skill = skills.get(id);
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
      const hidden = previous.filter(key => !skills.has(key));
      survivorUi.update({priorities: {...survivorUi.preferences.priorities, [job]: [...order, ...hidden]}});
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

    function changeRule(patch) {
      const current = soloRules(survivorUi.preferences, job);
      const updated = {...current, [id]: {...current[id], ...patch}};
      survivorUi.update({skillRules: {...survivorUi.preferences.skillRules, [job]: updated}});
      reset.hidden = !soloPriority(survivorUi.preferences, job).length
        && !Object.keys(soloRules(survivorUi.preferences, job)).length;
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

function survivorAutoChest(game, compatible) {
  if (!survivorNormalRun(game) || !survivorUi.preferences.autoCards) return false;
  queueMicrotask(() => {
    if (W !== game || game.state !== "levelup") return;
    game.chooseChest(compatible.length ? uE(game, compatible) : null);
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
  document.getElementById("solo-battle-options").hidden = true;
  const canRetry = !abandoned && survivorNormalRun(game) && characterId !== "dev";
  document.getElementById("solo-retry-option").hidden = !canRetry;
  if (survivorRetryTarget?.game !== game || !canRetry) {
    survivorRetryTarget = canRetry ? {game, characterId} : null;
  }
  survivorScheduleRetry();
}

function survivorScheduleRetry() {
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
      await Zi(character, null, {...difficulty}, stageId);
    } catch (error) {
      console.error(error);
      ve("loading");
      await os(character.id);
    }
  }, 3000);
}
