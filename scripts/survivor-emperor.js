// Star Emperor keeps Star Gladiator weapons. Siege and PvP skills are prerequisites only.
// Source: rAthena 1c3305835acb7387463b9e1395c2b58082bc8a1b,
// src/map/{skills/taekwon,status.cpp,battle.cpp}, db/re/{skill_tree,skill_db,job_exp}.yml.
Object.assign(survivorHighRatios,{
  SJ_PROMINENCEKICK:r=>150+50*r,SJ_SOLARBURST:r=>1000+220*r,
  SJ_NEWMOONKICK:r=>600+100*r+(r>3?100:0),SJ_FULLMOONKICK:r=>1100+100*r,
  SJ_FLASHKICK:()=>100,
});
Object.assign(survivorHighText,{
  SJ_SUNSTANCE:r=>"物理傷害 +"+(2+r)+"%。",
  SJ_LUNARSTANCE:r=>"最大 HP +"+(2+r)+"%。",
  SJ_STARSTANCE:r=>"技能攻速 +"+(4+2*r)+"。",
  SJ_UNIVERSESTANCE:r=>"全素質 +"+(2+r)+"。優先使用宇宙姿態，其他姿態同時只啟用一種。",
  SJ_LIGHTOFSUN:r=>"太陽爆炸傷害 +"+5*r+"%。",
  SJ_LIGHTOFMOON:r=>"滿月腳傷害 +"+5*r+"%。",
  SJ_LIGHTOFSTAR:r=>"星星殞落傷害 +"+5*r+"%。",
  SJ_PROMINENCEKICK:()=>"近身範圍攻擊，追加火屬性一擊。",
  SJ_SOLARBURST:()=>"可直接施放，以自身為中心向周圍爆發。",
  SJ_NEWMOONKICK:()=>"近身範圍攻擊。",
  SJ_FULLMOONKICK:r=>"可直接施放，範圍攻擊並有 "+(15+5*r)+"% 機率致盲。",
  SJ_FLASHKICK:r=>"踢擊命中後標記目標 "+(3+r)+" 秒，供星星殞落追擊。",
  SJ_FALLINGSTAR:r=>"普攻命中有 "+survivorStarChance(r)+"% 機率對閃光腳標記的敵人降下流星，總傷分 6 段顯示。",
});
function survivorStarChance(r){return 9+r+(r>=7?1:0)}
function survivorEmperorReady(game,key){
  if(key.endsWith("STANCE")){
    if(game.sjStance)return false;
    return key==="SJ_UNIVERSESTANCE"||!game.loadout.survivorSupportRanks?.ro_sj_universestance;
  }
  return true;
}
function survivorEmperorSupport(game,weapon,skill,rank){
  const key=skill.key,stance=key.endsWith("STANCE");
  if(!survivorEmperorReady(game,key))return false;
  if(stance)game.sjStance=key.slice(3,-6).toLowerCase();
  const seconds=stance?Infinity:survivorRenewalValue(skill.duration,rank)/1000;
  survivorSetRenewalBuff(game,weapon.id,seconds,s=>{
    if(key==="SJ_SUNSTANCE")s.ext.highPhysical=(s.ext.highPhysical??1)*(1+(2+rank)/100);
    if(key==="SJ_LUNARSTANCE")s.maxHp=Math.floor(s.maxHp*(1+(2+rank)/100));
    if(key==="SJ_STARSTANCE")s.ext.sjSpeed=4+2*rank;
    if(key==="SJ_UNIVERSESTANCE")for(const k of ["str","agi","vit","int","dex","luk"])s[k]+=2+rank;
    if(key==="SJ_FALLINGSTAR")s.ext.sjFalling=rank;
    if(key.startsWith("SJ_LIGHTOF"))s.ext[key]=1+.05*rank;
  });
  return true;
}
function survivorEmperorStrike(game,key,rank,hit,index){
  const ext=game.stats.ext,level=(game.charExp?.level??99)/100;
  if(key==="SJ_PROMINENCEKICK"&&index===1)hit.element="fire";
  if(key==="SJ_SOLARBURST")return level*(ext.SJ_LIGHTOFSUN??1);
  if(key==="SJ_FULLMOONKICK"){
    hit.blindChance=.15+.05*rank;hit.blind=18;
    return level*(ext.SJ_LIGHTOFMOON??1);
  }
  if(key==="SJ_FLASHKICK")hit.afterHit=(g,e,d)=>{
    if(!(d>0))return;
    if(key==="SJ_FLASHKICK")e.sjStarUntil=g.time+survivorRenewalValue(survivorRenewal.ro_sj_flashkick.duration,rank)/1000;
  };
  return 1;
}
function survivorFallingStar(game,enemy,hit,damage,random){
  const rank=game.stats.ext?.sjFalling;
  if(!rank||hit.src!==game.basicAttack||hit.survivorSecondary||hit.part||!(damage>0)||random()*100>=survivorStarChance(rank))return;
  const base=Math.max(1,game.stats.atk),amount=base*(1+rank)*(game.charExp?.level??99)/100*(game.stats.ext.SJ_LIGHTOFSTAR??1);
  const seen=new Set();
  for(const mark of game.enemies){
    if(mark.dead||mark.removed||!(mark.sjStarUntil>game.time))continue;
    if(re.strs.get("str_sj_fallingstar_0")?.data.ready)coffeePlayImpact(game,mark,"str_sj_fallingstar_0");
    for(const e of game.enemiesInRadius(mark.x,mark.y,80*survivorAreaScale(game,"ro_sj_fallingstar"))){
      if(e.dead||e.removed||seen.has(e))continue;
      seen.add(e);
      survivorDisplaySplitHit(game,6,()=>game.damageEnemy(e,Math.round(amount),{src:"ro_sj_fallingstar",part:"星星殞落",element:"neutral",survivorAttackKind:"weapon",survivorWeaponRange:"melee",...survivorWeaponSkillComponents(game,base)}));
      coffeePlayImpact(game,e,"str_dkhit");
    }
  }
}
