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
  if(!survivorSkillLandingSafe(game,px,py))return false;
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
  survivorRegisterWeaponRules(we);
}
