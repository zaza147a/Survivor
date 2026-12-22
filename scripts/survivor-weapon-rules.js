// Weapon and State: Shield requirements from the pinned Renewal db/re/skill_db.yml.
// Main-hand SubType is authoritative. Staff and 2hStaff share a sprite key.
const survivorWeaponSprites = {
  Fist:"", Dagger:"단검", "1hSword":"검", "2hSword":"양손검", "1hSpear":"창", "2hSpear":"양손창",
  "1hAxe":"도끼", "2hAxe":"양손도끼", Mace:"클럽", Staff:"롯드", "2hStaff":"롯드",
  Knuckle:"너클", Musical:"악기", Whip:"채찍", Book:"책", Katar:"카타르", Revolver:"권총",
  Rifle:"라이플", Gatling:"개틀링건", Shotgun:"샷건", Grenade:"그레네이드건", Huuma:"수리검", Bow:"활"
};
function survivorRegisterWeaponRules(registry){
  for(const [id,skill] of Object.entries(survivorRenewal)){
    const def=registry[id], rule=survivorSkillEquipment[skill.key];
    if(!def||!rule)continue;
    if(rule.types){
      def.renewalTypes=rule.types;
      def.weapons=[...new Set(rule.types.map(type=>survivorWeaponSprites[type]).filter(v=>v!==undefined))];
    }
    if(rule.shield)def.needsShield=true;
  }
}
function survivorSkillGearFits(def,weaponType,shield,itemId){
  if(!def||def.needsShield&&!shield)return false;
  if(def.renewalTypes&&itemId!=null){
    const weapon=survivorWeaponRecords.get(Number(itemId));
    return !!weapon&&def.renewalTypes.includes(weapon.SubType);
  }
  return !def.weapons||def.weapons.includes(weaponType??"");
}
function survivorMainHandId(character){
  const uid=character.equipped?.weapon;
  return uid?character.inventory?.find(i=>i.uid===uid)?.itemId:undefined;
}
