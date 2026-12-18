// Track non-chest HP through the same buffs, including intermediate rounding.
function survivorModifyHp(stats,transform){
  if(stats.ext?.skillMaxHp!=null)stats.ext.skillMaxHp=transform(stats.ext.skillMaxHp);
  stats.maxHp=transform(stats.maxHp);
}

function survivorSkillMaxHp(stats){
  return stats.ext?.skillMaxHp??stats.maxHp;
}

// Keep the real health fraction for current-HP and missing-HP attacks.
function survivorSkillCurrentHp(game){
  const stats=game.stats,max=survivorSkillMaxHp(stats);
  if(max===stats.maxHp)return game.hp;
  return Math.max(0,Math.min(max,Math.round(game.hp*max/stats.maxHp)));
}
