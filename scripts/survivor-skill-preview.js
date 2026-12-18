// The source catalog is embedded by the solo build. Keep existing Survivor skill IDs.
const survivorSkillFx = {
  water: "str_waterhit", earth: "str_stonecurse", fire: "str_firehit",
  wind: "str_windhit1", poison: "str_invenom", holy: "str_holyhit",
  dark: "str_devil", ghost: "str_bubble1", undead: "str_devil",
};

function survivorJobFamily(job) {
  const row=survivorSkillTree.jobs[job];
  return row?[...row.inherits,job]:[];
}
function survivorSourceJobPool(job) {
  return [...new Set(survivorJobFamily(job).flatMap(id => survivorSkillCatalog.byJob[id] ?? []))];
}

function survivorJobPool(job, gender) {
  return survivorSourceJobPool(job, gender).filter(id => we[id] && survivorRenewalAllowed(id));
}

function survivorCatalogJobPool(job, gender) {
  const source = survivorSourceJobPool(job, gender);
  const family = survivorJobFamily(job);
  const native = VE(job, []).map(row => row.id);
  const talents = Object.values(It).filter(node => family.includes(node.job))
    .flatMap(node => [node.learn, node.start?.skill]);
  return [...new Set([...source, ...native, ...talents])].filter(id => we[id] && !survivorSkillCatalog.removed.includes(id));
}

function survivorEligibleSkills(game) {
  const ids = survivorJobPool(game.classDef.id, game.look?.look?.gender);
  const allowed = new Set(ids);
  const context = {...game, loadout: {...game.loadout,
    learned: game.loadout.learned.filter(id => allowed.has(id))}};
  return eligibleSkillIds(context, we, ids.map(id => ({id}))).filter(id => allowed.has(id));
}

function survivorMoveSkill(game, x, y, amount) {
  const player = game.player;
  const length = Math.hypot(x, y);
  if (length < 1 || !game.walk) return;
  const distance = Math.min(amount, length);
  const [px, py] = game.walk.resolveSwept(player.x, player.y,
    player.x + x * distance / length, player.y + y * distance / length);
  player.x = px;
  player.y = py;
}

function survivorRegisterSourceSkills() {
  for (const [id, skill] of Object.entries(survivorSkillCatalog.ported)) {
    const template = we.bash;
    const icon = id.slice(3);
    we[id] = {...template, id, name: skill.name, icon: re.icons.has(icon) ? icon : template.icon,
      coffeeKind: "normal", rank: skill.rank, maxLevel: skill.rank};
  }
  if(typeof survivorRegisterHigh==="function")survivorRegisterHigh();
  survivorApplyRenewalDefinitions(we);
}

let survivorPreview = null;
const survivorPreviewJobs = [...Wt, ...za.filter(job => job.rank === 2)];
const survivorPreviewLimit = 3;
const survivorPreviewTargets = {
  ro_pr_turnundead: "zombie",
  magnus_exorcismus: "zombie",
  signum_crucis: "zombie",
  beast_strafing: "smokie",
  ro_gs_bullseye: "smokie",
  estin: "lunatic",
};

function survivorPreviewCharacter(form, skills = []) {
  const id = form;
  const c = {...OI(id, true), id: "skill-preview", name: "技能試玩", job: id, slot: 0,
    look: {gender: form === "dancer" ? "f" : "m", hair: 1, hairColor: 0, cloth: 0}};
  // Level 1 lacks the HP for Ki Explosion. At 1 MATK the two ninja spells
  // also round down to zero against Poring after TWRO magic defense.
  if (skills.some(id => ["ro_mo_balkyoung", "flaming_petals", "ro_nj_hyousensou"].includes(id))) {
    c.level = Math.max(c.level, 30);
  }
  return c;
}

function survivorEquipPreviewWeapons(character, skills) {
  const restrictions = skills.map(id=>we[id]?.weapons).filter(Boolean);
  const needsShield = skills.some(id=>we[id]?.needsShield);
  if (!restrictions.length && !needsShield) return true;
  const accepts = item => !!item && survivorJobCanEquip(character,item) &&
    restrictions.every(types=>types.includes(item.wtype)) && (!needsShield || !Vo(item));
  const current = character.inventory.find(item=>item.uid===character.equipped.weapon);
  if (!accepts(current && Ae[current.itemId])) {
    const weapon = Object.values(Ae).find(item=>item.slot==="weapon"&&accepts(item));
    if (!weapon) return false;
    const instance = Lh(weapon.id,weapon.cardSlots);
    character.inventory.push(instance);
    character.equipped.weapon=instance.uid;
    if (Vo(weapon)) delete character.equipped.shield;
  }
  if (needsShield && !Dc(character)) {
    const shield = Object.values(Ae).find(item=>item.slot==="shield"&&survivorJobCanEquip(character,item));
    if (!shield) return false;
    const instance = Lh(shield.id,shield.cardSlots);
    character.inventory.push(instance);
    character.equipped.shield=instance.uid;
  }
  return true;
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
  }
  job.append(base, second);
  survivorMountArtPreview();
  function updateSelection() {
    count.textContent = "已選 " + selected.size + "／" + survivorPreviewLimit + " 招";
    start.disabled = selected.size === 0 || !!survivorPreview;
    for (const button of grid.querySelectorAll("button")) {
      const on = selected.has(button.dataset.skill);
      button.setAttribute("aria-pressed", String(on));
      button.disabled = !survivorRenewalAllowed(button.dataset.skill) || (selected.size >= survivorPreviewLimit && !on);
    }
  }
  function draw() {
    const c = survivorPreviewCharacter(job.value);
    const ids = survivorCatalogJobPool(c.job, c.look.gender).filter(survivorRenewalAllowed);
    const filter = search.value.trim().toLowerCase();
    survivorPreviewElement("total").textContent = ids.length + " 招可試用";
    grid.replaceChildren();
    for (const id of ids) {
      const info = we[id];
      const name = survivorRenewal[id]?.name ?? survivorLegacySkillNames[id] ?? d(info.name);
      if (filter && !name.toLowerCase().includes(filter) && !id.includes(filter)) continue;
      const button = coffeeElement("button", null, "survivor-preview-card");
      button.type = "button";
      button.dataset.skill = id;
      const icon = document.createElement("img");
      const source = re.icons.get(info.icon);
      if (source) icon.src = source;
      icon.alt = "";
      const text = coffeeElement("span");
      text.append(coffeeElement("strong", name), coffeeElement("small", survivorRenewalDescription(id)));
      const tag = info.kind === "passive" ? "被動" : "主動";
      const status = tag;
      button.append(icon, text, coffeeElement("small", status, "survivor-preview-tag"));
      button.onclick = () => {
        if(!survivorRenewalAllowed(id))return;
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
      notice.textContent = error instanceof RangeError ? error.message : "無法載入試玩場地，請重試。";
      updateSelection();
    }
  };
  if (new URLSearchParams(location.search).get("skills") === "demo") show();
}

async function survivorStartPreview(form, skills, reopen, visual=null) {
  if (survivorPreview || W || ce) throw Error("Session already active");
  if((!visual&&!skills.length) || skills.some(id=>!survivorRenewalAllowed(id))) throw new RangeError("請選擇可試玩的技能。");
  const c = survivorPreviewCharacter(form, skills);
  const targetId = skills.map(id => survivorPreviewTargets[id]).find(Boolean) ?? "poring";
  if (!survivorEquipPreviewWeapons(c,skills)) throw new RangeError("所選技能需要不同裝備，請分開試用。");
  if (skills.includes("ro_mo_tripleattack")) {
    // A legacy starter item with no Renewal stats prevents the combo's basic-attack proc.
    for (const [slot, uid] of Object.entries(c.equipped)) {
      const item = c.inventory.find(candidate => candidate.uid === uid);
      if (item && !survivorOriginalGearStats(item, item.refine ?? 0)) delete c.equipped[slot];
    }
  }
  if (skills.some(id => id === "brandish_spear" || id === "peco" || id === "ro_kn_cavaliermastery")) {
    c.roSkills = {...c.roSkills, peco: 1};
  }
  if(visual)c.look.gender=visual.sex;
  const gear = visual?{}:Qs(c);
  const room = {speed: 1, rewardSettings: {}, game: null};
  survivorPreview = coffeeTraining = room;
  const dock = survivorPreviewElement("dock");
  const telemetry = survivorPreviewElement("meter");
  telemetry.textContent = "";
  delete telemetry.dataset.damageBySkill;
  delete telemetry.dataset.targetStatuses;
  const speed = survivorPreviewElement("speed");
  speed.value = "1";
  const exit = () => {
    if (room.tick) Es.ticker.remove(room.tick);
    document.removeEventListener("keydown", room.escape, true);
    if (room.game?.hand) rf();
    survivorCloseMonsterInfo();
    for (const control of dock.querySelectorAll("button, select")) {
      control.onclick = null;
      control.onchange = null;
    }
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
    // str() starts loading but returns data synchronously; await its actual texture promise.
    const poisonReact = skills.includes("ro_as_poisonreact");
    const skillAssets = [...survivorCombatEffectAssets(new Set(skills))];
    if(visual?.fx)skillAssets.push(visual.fx);
    await Promise.all(skillAssets.map(survivorPrepareArt));
    const impactStrs = skillAssets.filter(fx => re.strs.has(fx));
    const [sheets] = await Promise.all([
      Ta(visual?.body??Cn(c), c.look, gear), re.loadMap("endless"),
      re.loadSheets([...new Set([...eW(coffeeTrainingScript(targetId)), "fx_angelwing", "fx_angelfeather",
        ...skillAssets.filter(fx => re.sheets.has(fx))])]),
      Promise.all(impactStrs.map(async fx => {
        re.str(fx);
        const entry = re.strs.get(fx);
        await entry?.loading;
        if (!entry?.data?.ready) throw Error("技能 STR 素材載入失敗：" + fx);
      })),
    ]);
    const loadout = yg(c);
    // Preview selection is independent of permanent character talents.
    // Explicitly populate base ranks before the game constructor builds weapons.
    loadout.survivorAttackRanks=Object.fromEntries(skills.filter(survivorAttackCard).map(id=>[id,survivorRenewal[id].rank]));
    loadout.survivorSupportRanks=Object.fromEntries(skills.filter(survivorAutomaticSupport).map(id=>[id,survivorRenewal[id].rank]));
    loadout.survivorPassiveRanks=Object.fromEntries(skills.filter(id=>we[id]?.kind==="passive").map(id=>[id,survivorRenewal[id].rank]));
    loadout.learned=[...new Set([...(loadout.learned??[]),...skills])];
    loadout.survivorEstimation=skills.includes("ro_wz_estimation");
    loadout.survivorRelocation=skills.includes("ro_mo_bodyrelocation");
      const game = room.game = new Is(Es, Oc(c), sheets, loadout, events, coffeeTrainingId);
    game.look = {look: c.look, equip: gear};
    game.charExp = new Iw(c, {count: 1});
    game.perksLeft = {reroll: 0, reroll_card: 0, banish: 0, banish_up: 0, focus: 0};
    game.perksMax = {...game.perksLeft};
    game.grantSkills(skills.filter(id=>id!=="ro_wz_estimation"&&id!=="ro_mo_bodyrelocation"));
    // Constructor already applies configured passive/support ranks.
    for (const weapon of game.weapons) if(skills.includes(weapon.id)) {
      weapon.survivorBaseRank=survivorRenewal[weapon.id].rank;
      weapon.timer=0;
    }
    const missing=skills.filter(id=>survivorAttackCard(id)&&!game.weapons.some(w=>w.id===id));
    if(missing.length)throw Error("試玩技能未建立："+missing.join(", "));
    game.recomputeStats();
    game.hp=game.stats.maxHp;
    if (skills.some(id => survivorRenewal[id]?.coins)) game.survivorCoins = 10;
    // Preserve basic attacks when a selected passive needs that damage route.
    const basicWeapon = game.weapons.find(weapon => weapon.id === game.basicAttack);
    if (basicWeapon && !skills.some(id => ["mild_wind","tornado_kick","heel_drop","roundhouse","counter_kick","hindsight","chain_action","ro_mo_ironhand","ro_mo_tripleattack","ro_sa_advancedbook","ro_pr_lexaeterna","ro_pr_aspersio","ro_sa_flamelauncher","ro_sa_frostweapon","ro_sa_lightningloader","ro_sa_seismicweapon"].includes(id))) basicWeapon.timer = 1e8;
    coffeePlaceTargets(game, targetId);
    if (skills.includes("sight") || skills.includes("ruwach")) {
      const {x, y} = game.player;
      const concealed = game.enemies.find(enemy => enemy.coffeeDummy &&
        Math.abs(enemy.x - x) <= 32 && Math.abs(enemy.y - y) <= 48);
      if (!concealed) throw Error("偵測技能試玩缺少近距離目標");
      concealed.survivorConcealedUntil = game.time + 20;
      concealed.hiddenUntil = concealed.survivorConcealedUntil;
      concealed.survivorConcealOwnsHidden = true;
    }
    // The default training layout is not designed for point-blank skills.
    // Use a reachable nearby enemy without modifying the actual combat radius.
    if (skills.includes("ro_nj_tatamigaeshi")) {
      const {x, y} = game.player;
      const point = [[24,0],[-24,0],[0,24],[0,-24],[48,0],[-48,0],[0,48],[0,-48]]
        .map(([dx,dy])=>({x:x+dx,y:y+dy})).find(p=>
          (!game.bounds || (p.x>=game.bounds.x0 && p.x<=game.bounds.x1 && p.y>=game.bounds.y0 && p.y<=game.bounds.y1)) &&
          (!game.walk?.walkable || game.walk.walkable(p.x,p.y)) &&
          (!game.walk?.lineClear || game.walk.lineClear(x,y,p.x,p.y)));
      if (!point) throw Error("榻榻米試玩缺少可通行的近距離目標");
      game.spawnEnemy(targetId, 1, false, point);
    }
    game.gainExp = () => {};
    await game.world3d.whenReady();
    document.getElementById("splash").hidden = true;
    dock.dataset.target = targetId;
    dock.hidden = false;
    survivorBindAttackElementSelectors(game,"survivor-preview-attack-element-",()=>survivorPreview===room);
    for(const kind of ["wind","converter","arrow"]){const selector=survivorPreviewElement("attack-element-"+kind);const change=selector.onchange;selector.onchange=()=>{change?.();if(survivorPreview===room&&basicWeapon)basicWeapon.timer=0;};}
    survivorPreviewElement("active").textContent = La(_e(c.job), c.look.gender) + " · " + skills.map(id => d(we[id].name)).join("、") +
      " · 目標：" + d(Xe[targetId].name);
    if(visual)survivorPreviewElement("active").textContent=visual.label;
    for(const control of dock.querySelectorAll("button,select")){
      if(!control.id.endsWith("-back")&&control!==speed){
        if(visual)control.hidden=true;
        else if(["survivor-preview-hit","survivor-preview-level"].includes(control.id))control.hidden=false;
      }
    }
    speed.onchange = () => { room.speed = Number(speed.value); };
    const relocation=survivorPreviewElement("relocation");
    relocation.hidden=!loadout.survivorRelocation;
    relocation.onclick=()=>survivorManualRelocation(game);
    survivorPreviewElement("back").onclick = exit;
    survivorPreviewElement("hit").onclick = () => game.trainingHit({ordinary: poisonReact || skills.includes("ro_mo_dodge") || skills.includes("ro_pr_kyrie")});
    const poisonHit = survivorPreviewElement("poison-hit");
    poisonHit.hidden = !poisonReact;
    poisonHit.onclick = () => {
      if (game.state !== "playing") return;
      game.trainingHit({element: "poison", ordinary: true});
      if (game.survivorPoisonReact?.boost && basicWeapon) basicWeapon.timer = 0;
    };
    for(const id of ["ro_ht_removetrap","ro_ht_springtrap"]){const button=survivorPreviewElement(id);button.hidden=!skills.includes(id);button.onclick=()=>{if(survivorPreview===room&&!survivorManualTrapRemoval(game,id))telemetry.textContent="附近沒有可解除的陷阱";};}
    const estimation=survivorPreviewElement("estimation");
    estimation.hidden=!loadout.survivorEstimation;
    estimation.onclick=()=>{if(survivorPreview===room&&!survivorManualEstimation(game))telemetry.textContent="附近沒有可查詢的怪物";};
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
      if (poisonReact && basicWeapon) {
        const react = game.survivorPoisonReact;
        if (!react?.boost || react.until <= game.time) basicWeapon.timer = 1e8;
      }
      // Pixi caps deltaMS even on slow visible frames. Keep the fixed-step
      // simulation running at the selected speed without banking hidden time.
      if(document.hidden)return;
      const seconds=Math.min(500,ticker.elapsedMS??ticker.deltaMS)/1000;
      for(let i=0;i<room.speed;i++)game.advance(seconds);
      if(visual&&game.time>=(room.nextArt??0)){
        survivorShowArt(game,visual);
        room.nextArt=game.time+2.5;
      }
      game.renderWorld();
      if(visual){
        telemetry.textContent=visual.fx?"特效展示 · 每 2.5 秒重播":"被動技能 · 外觀展示";
        return;
      }
      if ((room.nextUpdate ?? -1) > game.time) return;
      const measured = skills.includes("abracadabra") ? new Set([...skills, ...Object.keys(survivorHindsightRequirements)]) : skills;
      const damageBySkill = Object.fromEntries(Array.from(measured, id => {
        const total = [...(game.dmgLog.get(id)?.values() ?? [])].reduce((sum, amount) => sum + amount, 0);
        return [id, total];
      }));
      const damage = Object.values(damageBySkill).reduce((sum, amount) => sum + amount, 0);
      telemetry.dataset.elapsed = String(game.time);
      telemetry.dataset.damageBySkill = JSON.stringify(damageBySkill);
      if (skills.includes("ro_ht_freezingtrap") || skills.includes("venom_dust")) {
        const targets = game.enemies.filter(enemy => enemy.coffeeDummy && !enemy.dead && !enemy.removed);
        telemetry.dataset.targetStatuses = JSON.stringify({
          total: targets.length,
          frozen: targets.filter(enemy => enemy.freezeUntil > game.time).length,
          poisoned: targets.filter(enemy => enemy.survivorPoisonEnd > game.time).length,
        });
      }
      telemetry.textContent = "本局等級 " + game.level + "　傷害 " + Math.round(damage).toLocaleString() + "　HP " + Math.round(game.hp);
      room.nextUpdate = game.time + .15;
    };
    Es.ticker.add(room.tick);
  } catch (error) {
    exit();
    throw error;
  }
}
