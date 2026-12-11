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

function survivorAutoDeity(game, skills) {
  if (!survivorNormalRun(game) || !survivorUi.preferences.autoCards || !skills.length) return false;
  const skill = skills.find(key => game.focused.has(key)) ?? skills[0];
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
