// Isolated browser regression harness, injected by test-survivor-browser.mjs.
let survivorPreview = null;
const survivorPreviewLimit = 3;
const survivorPreviewTargets = {
  ro_pr_turnundead: "zombie",
  magnus_exorcismus: "zombie",
  signum_crucis: "zombie",
  beast_strafing: "smokie",
  ro_gs_bullseye: "smokie",
  estin: "lunatic",
};

function survivorPreviewElement(id) {
  return document.getElementById("survivor-preview-" + id);
}

function survivorMountSkillPreview() {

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
      const button = svCoreElement("button", null, "survivor-preview-card");
      button.type = "button";
      button.dataset.skill = id;
      const icon = document.createElement("img");
      const source = re.icons.get(info.icon);
      if (source) icon.src = source;
      icon.alt = "";
      const text = svCoreElement("span");
      text.append(svCoreElement("strong", name), svCoreElement("small", survivorRenewalDescription(id)));
      const tag = info.kind === "passive" ? "被動" : "主動";
      const status = tag;
      button.append(icon, text, svCoreElement("small", status, "survivor-preview-tag"));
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
  show();
}

async function survivorStartPreview(form, skills, reopen) {
  if (survivorPreview || W || ce) throw Error("Session already active");
  if(!skills.length || skills.some(id=>!survivorRenewalAllowed(id))) throw new RangeError("請選擇可試玩的技能。");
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
  const gear = Qs(c);
  const room = {speed: 1, rewardSettings: {}, game: null};
  survivorPreview = svCoreTraining = room;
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
    survivorPreview = svCoreTraining = null;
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
    await Promise.all(skillAssets.map(survivorPrepareArt));
    const impactStrs = skillAssets.filter(fx => re.strs.has(fx));
    const [sheets] = await Promise.all([
      Ta(Cn(c), c.look, gear), re.loadMap("endless"),
      re.loadSheets([...new Set([...eW(svCoreTrainingScript(targetId)), "fx_angelwing", "fx_angelfeather",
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
      const game = room.game = new Is(Es, Oc(c), sheets, loadout, events, svCoreTrainingId);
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
    svCorePlaceTargets(game, targetId);
    if (skills.includes("sight") || skills.includes("ruwach")) {
      const {x, y} = game.player;
      const concealed = game.enemies.find(enemy => enemy.svCoreDummy &&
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
    for(const control of dock.querySelectorAll("button,select")){
      if(!control.id.endsWith("-back")&&control!==speed){
        if(["survivor-preview-hit","survivor-preview-level"].includes(control.id))control.hidden=false;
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
      game.advance(ticker.deltaMS * room.speed / 1000);
      game.renderWorld();
      if ((room.nextUpdate ?? -1) > game.time) return;
      const measured = skills.includes("abracadabra") ? new Set([...skills, ...Object.keys(survivorHindsightRequirements)]) : skills;
      const damageBySkill = Object.fromEntries(Array.from(measured, id => {
        const total = [...(game.dmgLog.get(id)?.values() ?? [])].reduce((sum, amount) => sum + amount, 0);
        return [id, total];
      }));
      const damage = Object.values(damageBySkill).reduce((sum, amount) => sum + amount, 0);
      telemetry.dataset.damageBySkill = JSON.stringify(damageBySkill);
      if (skills.includes("ro_ht_freezingtrap") || skills.includes("venom_dust")) {
        const targets = game.enemies.filter(enemy => enemy.svCoreDummy && !enemy.dead && !enemy.removed);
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
