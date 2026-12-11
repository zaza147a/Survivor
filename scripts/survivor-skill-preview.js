// The source catalog is embedded by the solo build. Keep existing Survivor skill IDs.
const survivorPassiveSkills = {
  attackStat: (stats, rank) => { stats.damageMult += .03 * rank; },
  guardStat: (stats, rank) => { stats.damageReduction += .014 * rank; },
  speedStat: (stats, rank) => { stats.speedMult += .026 * rank; stats.flee += .008 * rank; },
  hasteStat: (stats, rank) => { stats.haste += .025 * rank; stats.castHaste += .02 * rank; },
  fortune: (stats, rank) => { stats.zenyMult += .06 * rank; stats.pickupRadius += 4 * rank; },
};
const survivorSkillFx = {
  water: "str_waterhit", earth: "str_stonecurse", fire: "str_firehit",
  wind: "str_windhit1", poison: "str_invenom", holy: "str_holyhit",
  dark: "str_devil", ghost: "str_bubble1", undead: "str_devil",
};
const survivorSkillModes = {
  attackStat: "被動提高傷害。", guardStat: "被動提高減傷。", speedStat: "被動提高移速與迴避。",
  hasteStat: "被動縮短冷卻與詠唱。", fortune: "單機適用的拾取範圍與 Zeny 加成。",
  guard: "短時間降低受到的傷害。", heal: "回復自身生命。", revive: "生命不足時回復並短暫獲得護盾。",
  cleanse: "解除自身緩速並回復少量生命。", renew: "縮短其他技能目前的剩餘冷卻。",
  move: "依目前朝向移動，保留場景碰撞。", haste: "短時間加快技能循環。", focus: "短時間提高輸出。",
  teal: "短暫用水屬性追加攻擊。", fire: "短暫用火屬性追加攻擊。",
  wind: "短暫用風屬性追加攻擊。", earth: "短暫用地屬性追加攻擊。",
  crit: "短時間提高暴擊率。", counter: "削弱身邊的敵人並取得短暫護盾。",
  strike: "命中前方的一個敵人。", multi: "對同一目標連續命中。", split: "依序打擊數個目標。",
  area: "命中目標一帶的敵人。", pulse: "在命中點留下短時間的連續範圍傷害。",
  slow: "使附近敵人減速。", freeze: "冰凍附近敵人。", stun: "使附近敵人暈眩。",
  sleep: "暫時限制附近敵人的行動。", weaken: "暫時降低敵人的輸出。",
  silence: "暫時限制一個敵人的行動。", expose: "標記目標，使它在一段時間內受到更多傷害。",
  mark: "攻擊並標記一個敵人。", push: "命中一帶的敵人並擊退。",
  summon: "召出支援攻勢，短時間內重複追擊附近敵人。",
  jumpHit: "朝目標位移再攻擊。", goldHit: "命中目標後獲得少量 Zeny。",
  lowHp: "對目標造成傷害，自身生命愈低時傷害愈高。",
};
const survivorStatusEffects = {
  slow: {slow: 3}, freeze: {freeze: 1.8, freezeChance: 1},
  stun: {stun: 1.1, stunChance: 1}, sleep: {stun: 2, stunChance: 1},
  silence: {stun: .8, stunChance: 1}, weaken: {weaken: .20, weakenTime: 4},
  expose: {mark: .22, markTime: 4}, mark: {mark: .16, markTime: 4}, push: {knock: 170},
  counter: {weaken: .16, weakenTime: 3},
};
const survivorUtilityModes = new Set([
  "guard", "heal", "revive", "cleanse", "renew", "move", "haste", "focus",
  "teal", "fire", "wind", "earth", "crit", "counter", "summon",
]);

function survivorJobForm(job, gender) {
  return job === "bard" && gender === "f" ? "dancer" : job;
}

function survivorJobPool(job, gender, learned = []) {
  const form = survivorJobForm(job, gender);
  const family = ao(job);
  const native = VE(job, learned).map(row => row.id);
  const talents = Object.values(It).filter(node => family.includes(node.job))
    .flatMap(node => [node.learn, node.start?.skill]);
  const source = family.flatMap(id => survivorSkillCatalog.byJob[id === job ? form : id] ?? []);
  return [...new Set([...native, ...talents, ...source])].filter(id => we[id]);
}

function survivorEligibleSkills(game) {
  const ids = survivorJobPool(game.classDef.id, game.look?.look?.gender, game.loadout.learned);
  return eligibleSkillIds(game, we, ids.map(id => ({id})));
}

function survivorMoveSkill(game, x, y, amount) {
  const player = game.player;
  const length = Math.hypot(x, y);
  if (length < 1 || !game.walk) return;
  const distance = Math.min(amount, length);
  const [px, py] = game.walk.resolve(player.x, player.y,
    player.x + x * distance / length, player.y + y * distance / length);
  player.x = px;
  player.y = py;
}

function survivorStrike(game, weapon, skill, target, factor = 1, element = skill.el) {
  if (!target || target.dead) return;
  const stats = game.stats;
  const mod = weapon.mod(game);
  const rank = weapon.rank;
  const mode = skill.mode;
  const utility = ["slow", "freeze", "stun", "sleep", "silence", "weaken", "expose", "counter"].includes(mode);
  const lowHp = mode === "lowHp" ? 1 + 2 * (1 - game.hp / stats.maxHp) : 1;
  const power = (skill.magic ? stats.matk : stats.atk) ?? 0;
  const strength = (32 + power * .50) * (1 + .14 * (rank - 1));
  game.damageEnemy(target, utility ? 0 : strength * factor * lowHp * (1 + mod.dmg), {
    ...mod.hit, ...survivorStatusEffects[mode], element, src: weapon.id, part: "技能",
    fromX: game.player.x, fromY: game.player.y,
  });
  coffeePlayImpact(game, target, survivorSkillFx[element] ?? (utility ? "str_provoke" : "str_dkhit"));
}

function survivorCastUtility(game, weapon, skill) {
  const rank = weapon.rank;
  const mode = skill.mode;
  const duration = 3.5 * (1 + (weapon.mod(game).duration ?? 0));
  const buff = (key, value, seconds = duration) => {
    if (game.buffValue(key) <= value) game.addBuff(key, value, seconds, weapon.id);
  };
  const nearby = () => game.priorityEnemies(3, 210);
  switch (mode) {
    case "guard":
      buff("brace", .20 + .018 * rank);
      break;
    case "heal":
    case "revive":
    case "cleanse":
      if (mode === "cleanse") game.buffs.delete("slow");
      game.healPlayer(game.stats.maxHp * (.06 + .011 * rank));
      if (mode === "revive") buff("brace", .30, 2);
      break;
    case "renew":
      for (const other of game.weapons) if (other !== weapon) other.timer = Math.max(.15, other.timer - .35 - rank * .06);
      break;
    case "move": {
      const player = game.player;
      const target = game.priorityEnemies(1, 150)[0];
      const x = target ? player.x - target.x : 90;
      const y = target ? player.y - target.y : 0;
      survivorMoveSkill(game, x * 2, y * 2, 78 + rank * 5);
      buff("speed", .18, 2);
      break;
    }
    case "haste":
      buff("agiDex", .15 + .02 * rank);
      for (const other of game.weapons) if (other !== weapon) other.timer = Math.max(.15, other.timer - .30);
      break;
    case "focus":
      buff("blessing", .15 + .018 * rank);
      buff("crit", .025 + .005 * rank);
      break;
    case "crit":
      buff("crit", .12 + .016 * rank);
      break;
    case "counter":
      buff("brace", .22, 2);
      for (const target of nearby()) survivorStrike(game, weapon, skill, target);
      break;
    case "summon":
    case "teal":
    case "fire":
    case "wind":
    case "earth": {
      const element = {teal: skill.el ?? "water", fire: "fire", wind: "wind", earth: "earth"}[mode];
      for (let i = 0; i < 3; i++) game.schedule(i * .42, () => {
        const target = nearby()[0];
        survivorStrike(game, weapon, skill, target, .48, element);
      });
      break;
    }
  }
  coffeePlayImpact(game, game.player, survivorSkillFx[skill.el] ?? "str_concentration");
  return true;
}

function survivorCreateSkill(id, skill) {
  const utility = survivorUtilityModes.has(skill.mode);
  const weapon = (utility ? we.concentration : we.bash).create();
  weapon.id = id;
  weapon.coffeeMaxLevel = skill.rank;
  weapon.cdBase = utility ? 6 : 3.6;
  weapon.castTime = skill.cast ?? 0;
  weapon.castByLevel = null;
  weapon.castOffset = 0;
  weapon.element = skill.el ?? "neutral";
  weapon.reach = game => (skill.reach ?? 180) * (1 + (weapon.mod(game).reach ?? 0));
  weapon.aim = game => {
    if (utility) return {kind: "self", r: 0};
    const first = game.priorityEnemies(1, weapon.reach(game))[0];
    return first ? {kind: "enemy", e: first, all: [first]} : null;
  };
  weapon.fire = (game, aim) => {
    if (utility) return survivorCastUtility(game, weapon, skill);
    const target = aim?.e ?? weapon.aim(game)?.e;
    if (!target || target.dead) return false;
    const {mode, radius, hits = 1} = skill;
    if (mode === "jumpHit") survivorMoveSkill(game, target.x - game.player.x, target.y - game.player.y, 76);
    const area = radius ? radius * (1 + (weapon.mod(game).area ?? 0)) : 0;
    const position = {x: target.x, y: target.y};
    const targets = area ? () => game.enemiesInRadius(position.x, position.y, area) : () => [target];
    if (mode === "split") {
      for (const enemy of game.priorityEnemies(hits, weapon.reach(game))) survivorStrike(game, weapon, skill, enemy, .8);
    } else {
      const factor = hits > 1 ? .60 : area ? .78 : 1;
      for (let i = 0; i < hits; i++) {
        const hit = () => { for (const enemy of targets()) survivorStrike(game, weapon, skill, enemy, factor); };
        if (i === 0) hit();
        else game.schedule(i * (mode === "pulse" ? .38 : .12), hit);
      }
    }
    if (mode === "goldHit") game.zeny += Math.max(1, weapon.rank);
    return true;
  };
  return weapon;
}

function survivorRegisterSourceSkills() {
  we.homunculus.desc = () => "習得生物倫理，讓生命體協助戰鬥。";
  for (const [id, skill] of Object.entries(survivorSkillCatalog.ported)) {
    const passive = survivorPassiveSkills[skill.mode];
    const template = passive ? we.sword_mastery : survivorUtilityModes.has(skill.mode) ? we.concentration : we.bash;
    const icon = id.slice(3);
    we[id] = {
      ...template, id, name: skill.name, icon: re.icons.has(icon) ? icon : template.icon,
      desc: () => survivorSkillModes[skill.mode], maxLevel: skill.rank, coffeeKind: "normal",
      ...(passive ? {passive: (stats, _power, rank) => passive(stats, rank ?? _power)}
        : {create: () => survivorCreateSkill(id, skill)}),
    };
  }
}

let survivorPreview = null;
const survivorPreviewJobs = [...Wt, ...za.filter(job => job.rank === 2)];
const survivorPreviewLimit = 3;

function survivorPreviewCharacter(form) {
  const id = form === "dancer" ? "bard" : form;
  const c = {...OI(id, true), id: "skill-preview", name: "技能試玩", job: id, slot: 0,
    look: {gender: form === "dancer" ? "f" : "m", hair: 1, hairColor: 0, cloth: 0}};
  return c;
}

function survivorPreviewElement(id) {
  return document.getElementById("survivor-preview-" + id);
}

function survivorMountSkillPreview() {
  survivorRegisterSourceSkills();
  const panel = survivorPreviewElement("panel");
  const job = survivorPreviewElement("job");
  const search = survivorPreviewElement("search");
  const grid = survivorPreviewElement("skills");
  const count = survivorPreviewElement("count");
  const start = survivorPreviewElement("start");
  const notice = survivorPreviewElement("notice");
  const selected = new Set();
  const base = document.createElement("optgroup");
  base.label = "一轉與擴充職業";
  const second = document.createElement("optgroup");
  second.label = "二轉";
  for (const entry of survivorPreviewJobs) {
    const group = entry.rank === 2 ? second : base;
    group.append(new Option(La(entry, "m"), entry.id));
    if (entry.id === "bard") group.append(new Option(La(entry, "f"), "dancer"));
  }
  job.append(base, second);
  function updateSelection() {
    count.textContent = "已選 " + selected.size + "／" + survivorPreviewLimit + " 招";
    start.disabled = selected.size === 0 || !!survivorPreview;
    for (const button of grid.querySelectorAll("button")) {
      const on = selected.has(button.dataset.skill);
      button.setAttribute("aria-pressed", String(on));
      button.disabled = selected.size >= survivorPreviewLimit && !on;
    }
  }
  function draw() {
    const c = survivorPreviewCharacter(job.value);
    const ids = survivorJobPool(c.job, c.look.gender);
    const filter = search.value.trim().toLowerCase();
    survivorPreviewElement("total").textContent = ids.length + " 招可試用";
    grid.replaceChildren();
    for (const id of ids) {
      const info = we[id];
      const name = d(info.name);
      if (filter && !name.toLowerCase().includes(filter) && !id.includes(filter)) continue;
      const button = coffeeElement("button", null, "survivor-preview-card");
      button.type = "button";
      button.dataset.skill = id;
      const icon = document.createElement("img");
      const source = re.icons.get(info.icon);
      if (source) icon.src = source;
      icon.alt = "";
      const text = coffeeElement("span");
      text.append(coffeeElement("strong", name), coffeeElement("small", info.desc(1)));
      const tag = info.kind === "passive" ? "被動" : "主動";
      const variant = survivorSkillCatalog.ported[id] ? " · 移植" : "";
      button.append(icon, text, coffeeElement("small", tag + variant, "survivor-preview-tag"));
      button.onclick = () => {
        if (selected.has(id)) selected.delete(id);
        else if (selected.size < survivorPreviewLimit) selected.add(id);
        updateSelection();
      };
      grid.append(button);
    }
    if (!grid.children.length) grid.textContent = "找不到符合的技能。";
    updateSelection();
  }
  function show() {
    panel.hidden = false;
    notice.textContent = "";
    draw();
  }
  job.onchange = () => { selected.clear(); draw(); };
  search.oninput = draw;
  survivorPreviewElement("close").onclick = () => { panel.hidden = true; };
  survivorPreviewElement("entry").onclick = show;
  start.onclick = async () => {
    start.disabled = true;
    notice.textContent = "正在載入場地和角色素材…";
    try {
      await survivorStartPreview(job.value, [...selected], show);
      panel.hidden = true;
    } catch (error) {
      console.error(error);
      notice.textContent = "無法載入試玩場地，請重試。";
      updateSelection();
    }
  };
  if (new URLSearchParams(location.search).get("skills") === "demo") show();
}

async function survivorStartPreview(form, skills, reopen) {
  if (survivorPreview || W || ce) throw Error("Session already active");
  const c = survivorPreviewCharacter(form);
  const gear = Qs(c);
  const room = {speed: 1, rewardSettings: {}, game: null};
  survivorPreview = coffeeTraining = room;
  const dock = survivorPreviewElement("dock");
  const telemetry = survivorPreviewElement("meter");
  const speed = survivorPreviewElement("speed");
  speed.value = "1";
  const exit = () => {
    if (room.tick) Es.ticker.remove(room.tick);
    document.removeEventListener("keydown", room.escape, true);
    if (room.game?.hand) rf();
    room.game?.destroy();
    survivorPreview = coffeeTraining = null;
    dock.hidden = true;
    document.getElementById("splash").hidden = false;
    reopen();
  };
  try {
    const events = {
      onBosses() {}, onAnnounce() {}, onLoot() {}, onDrop() {}, onRoulette() {},
      onGameOver: exit,
      onLevelUp: cards => {
        const game = room.game;
        if (survivorUi.preferences.autoCards) {
          queueMicrotask(() => { if (survivorPreview === room) game.choose(survivorChooseLevelCard(game, cards)); });
        } else {
          Gw(game, cards, card => game.choose(card), undefined, () => {
            rf();
            game.choose(survivorChooseLevelCard(game, game.hand?.level ?? cards));
          });
        }
      },
    };
    const [sheets] = await Promise.all([
      Ta(Cn(c), c.look, gear), re.loadMap("endless"),
      re.loadSheets([...eW(coffeeTrainingScript()), "fx_angelwing", "fx_angelfeather"]),
    ]);
    const loadout = yg(c);
    // A preview may test shield skills on a two-handed preset. Normal runs still check equipment.
    if (skills.some(id => we[id].needsShield)) loadout.shield = true;
    const game = room.game = new Is(Es, Oc(c), sheets, loadout, events, coffeeTrainingId);
    game.look = {look: c.look, equip: gear};
    game.charExp = new Iw(c, {count: 1});
    game.perksLeft = {reroll: 0, reroll_card: 0, banish: 0, banish_up: 0, focus: 0};
    game.perksMax = {...game.perksLeft};
    game.grantSkills(skills);
    for (const id of skills) if (we[id].kind === "passive") coffeePassiveLearn(game, id);
    // Disable the equipment's normal attack so the meter reflects the picked skills.
    for (const weapon of game.weapons) if (weapon.id === game.basicAttack) weapon.timer = 1e8;
    coffeePlaceTargets(game);
    game.gainExp = () => {};
    await game.world3d.whenReady();
    document.getElementById("splash").hidden = true;
    dock.hidden = false;
    survivorPreviewElement("active").textContent = La(_e(c.job), c.look.gender) + " · " + skills.map(id => d(we[id].name)).join("、");
    speed.onchange = () => { room.speed = Number(speed.value); };
    survivorPreviewElement("back").onclick = exit;
    survivorPreviewElement("hit").onclick = () => game.trainingHit();
    survivorPreviewElement("level").onclick = () => {
      if (game.state !== "playing") return;
      game.level++;
      game.pendingLevelUps++;
      game.openLevelUp();
    };
    room.escape = event => {
      if (event.key !== "Escape" || game.state === "levelup") return;
      event.stopImmediatePropagation();
      exit();
    };
    document.addEventListener("keydown", room.escape, true);
    room.tick = ticker => {
      game.advance(ticker.deltaMS * room.speed / 1000);
      game.renderWorld();
      if ((room.nextUpdate ?? -1) > game.time) return;
      let damage = 0;
      for (const id of skills) for (const amount of game.dmgLog.get(id)?.values() ?? []) damage += amount;
      telemetry.textContent = "Lv " + game.level + "　傷害 " + Math.round(damage).toLocaleString() + "　HP " + Math.round(game.hp);
      room.nextUpdate = game.time + .15;
    };
    Es.ticker.add(room.tick);
  } catch (error) {
    exit();
    throw error;
  }
}
