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

// Solo damage only. rAthena 1c330583 db/re/job_stats.yml, pc.cpp calc_basesp,
// status.cpp: extrapolate to 285, INT 120 (40 gear), +12 execution crown (+300 SP).
// Keep current and max SP separate for explicit calculator inputs. No SP resource.
function survivorEstimateDamageSp(factor,increase){
  let base=10+Math.floor(285*increase/100);
  for(let level=2;level<=285;level++)base+=Math.floor((factor*level+50)/100);
  const equipped=Math.floor(base*2.2*1.25+40+300);
  return Math.floor(equipped*1.2);
}
const survivorDamageSp=Object.freeze({
  dragon:survivorEstimateDamageSp(7,14),
  inquisitor:survivorEstimateDamageSp(7,33),
  meister:survivorEstimateDamageSp(3,552)
});
