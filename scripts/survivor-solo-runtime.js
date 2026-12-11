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
        const game = W, cards = game.hand.level;
        rf();
        ve("skill-tip");
        game.choose(dE(game, cards));
        if (game.state !== "levelup") Ts();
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

function survivorPriorityId(id) {
  return we[id]?.coffeeBase || id;
}

function survivorPreferredSkill(game, offers, idOf) {
  const priority = soloPriority(survivorUi.preferences, game.classDef.id);
  if (!priority.length) return;
  return pickSoloPriority(offers, priority, offer => survivorPriorityId(idOf(offer)));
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

function survivorRenderSkillOptions(focusId, direction) {
  const help = document.getElementById("solo-skill-help");
  const list = document.getElementById("solo-skill-list");
  const reset = document.getElementById("solo-skill-reset");
  list.replaceChildren();
  list.hidden = reset.hidden = true;
  const {character, game} = survivorSkillOptionsContext();
  if (!character) {
    help.textContent = "先選擇角色，即可設定該職業可用技能的優先順序。";
    return;
  }
  const {job, name, skills} = coffeeReadJob(character.job, () => {
    const loadout = game ?? {classDef: Oc(character), loadout: yg(character)};
    const ids = new Set(coffeeEligible(loadout).map(survivorPriorityId));
    return {
      job: loadout.classDef.id,
      name: Ju(character),
      skills: new Map([...ids].filter(id => we[id]?.name).map(id => [id, we[id].name])),
    };
  });
  if (!skills.size) {
    help.textContent = name + "目前沒有可排序的技能。";
    return;
  }
  const previous = soloPriority(survivorUi.preferences, job);
  const order = [...new Set([...previous, ...skills.keys()])].filter(id => skills.has(id));
  help.textContent = name + (previous.length
    ? "｜依清單由上往下選擇本次出現的技能。"
    : "｜用 ↑ ↓ 調整順序。未設定時沿用遊戲預設。");
  list.hidden = false;
  reset.hidden = !previous.length;
  reset.onclick = () => {
    const priorities = {...survivorUi.preferences.priorities};
    delete priorities[job];
    survivorUi.update({priorities});
    survivorRenderSkillOptions();
    list.querySelector("button:not(:disabled)")?.focus();
  };

  for (const [index, id] of order.entries()) {
    const item = document.createElement("li");
    const row = document.createElement("div");
    row.className = "solo-skill-row";
    const label = document.createElement("span");
    label.textContent = skills.get(id);
    row.append(label);
    for (const [offset, arrow, action] of [[-1, "↑", "上移"], [1, "↓", "下移"]]) {
      const button = document.createElement("button");
      button.type = "button";
      button.className = "ro-btn small";
      button.textContent = arrow;
      button.setAttribute("aria-label", action + " " + label.textContent);
      const next = index + offset;
      button.disabled = next < 0 || next >= order.length;
      button.onclick = () => {
        [order[index], order[next]] = [order[next], order[index]];
        const hidden = previous.filter(key => !skills.has(key));
        survivorUi.update({priorities: {...survivorUi.preferences.priorities, [job]: [...order, ...hidden]}});
        survivorRenderSkillOptions(id, offset);
      };
      row.append(button);
    }
    item.append(row);
    list.append(item);
    if (id === focusId) {
      const [up, down] = row.querySelectorAll("button");
      const preferred = direction < 0 ? up : down;
      (preferred.disabled ? (direction < 0 ? down : up) : preferred).focus();
    }
  }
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
