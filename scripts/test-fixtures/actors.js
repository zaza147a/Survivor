// Appended to local QA modules only. Never bundle generated characters into the client.
const survivorPreviewJobs = [...Wt, ...za.filter(job => job.rank === 2)];
function survivorPreviewCharacter(form, skills = []) {
  const id = form;
  const c = {...OI(id, true), id: "skill-preview", name: "技能試玩", job: id, slot: 0,
    look: {gender: form === "dancer" ? "f" : "m", hair: 1, hairColor: 0, cloth: 0}};
  // Level 1 lacks HP for Ki Explosion and can deal zero damage after
  // TWRO magic defense. Raise just these trial characters, never saved jobs.
  if (skills.some(id => ["ro_mo_balkyoung", "flaming_petals", "ro_nj_hyousensou",
    "ro_nj_kaensin", "ro_nj_hyousyouraku", "esma", "magnus_exorcismus"].includes(id))) {
    c.level = Math.max(c.level, 30);
  }
  return c;
}

function survivorEquipPreviewWeapons(character, skills) {
  const restrictions = skills.map(id=>we[id]?.weapons).filter(Boolean);
  const needsShield = skills.some(id=>we[id]?.needsShield);
  if (!restrictions.length && !needsShield) return true;
  const accepts = item => !!item && survivorJobCanEquip(character,item) &&
    skills.every(id=>survivorSkillGearFits(we[id],item.wtype,needsShield,item.id)) && (!needsShield || !Vo(item));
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
