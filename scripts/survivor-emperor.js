// Star Emperor keeps the Star Gladiator weapon rules. The five
// versus-only skills are explicitly adapted to solo monsters.
// Source: rAthena 1c3305835acb7387463b9e1395c2b58082bc8a1b,
// src/map/{skills/taekwon,status.cpp,battle.cpp}, db/re/{skill_tree,skill_db,job_exp}.yml.
const survivorEmperorSchools={
  sun:["SJ_LIGHTOFSUN","SJ_PROMINENCEKICK","SJ_SOLARBURST"],
  lunar:["SJ_LIGHTOFMOON","SJ_NEWMOONKICK","SJ_FULLMOONKICK"],
  star:["SJ_LIGHTOFSTAR","SJ_FLASHKICK","SJ_FALLINGSTAR"],
  universe:["SJ_NOVAEXPLOSING","SJ_STAREMPEROR","SJ_BOOKOFDIMENSION","SJ_GRAVITYCONTROL","SJ_BOOKOFCREATINGSTAR"]
};
Object.assign(survivorHighRatios,{
  SJ_PROMINENCEKICK:r=>150+50*r,SJ_SOLARBURST:r=>1000+220*r,
  SJ_NEWMOONKICK:r=>600+100*r+(r>3?100:0),SJ_FULLMOONKICK:r=>1100+100*r,
  SJ_FLASHKICK:()=>100,SJ_STAREMPEROR:r=>800+200*r,SJ_NOVAEXPLOSING:r=>200+100*r,
  SJ_GRAVITYCONTROL:()=>100,SJ_BOOKOFCREATINGSTAR:()=>100
});
Object.assign(survivorHighText,{
  SJ_DOCUMENT:()=>"解鎖日月星姿態。單人模式不綁定地圖與仇敵，免手動重置。",
  SJ_PURIFY:()=>"淨化惡魔的視野懲罰。單人模式原已取消視野限制，保留攻速效果。",
  SJ_SUNSTANCE:r=>"物理傷害 +"+(2+r)+"%。可使用太陽系技能。",
  SJ_LUNARSTANCE:r=>"最大 HP +"+(2+r)+"%。可使用月亮系技能。",
  SJ_STARSTANCE:r=>"技能攻速 +"+(4+2*r)+"。可使用星星系技能。",
  SJ_UNIVERSESTANCE:r=>"全素質 +"+(2+r)+"，日月星技能全開。優先使用宇宙姿態，其他姿態同時只啟用一種。",
  SJ_LIGHTOFSUN:r=>"太陽爆炸傷害 +"+5*r+"%。",
  SJ_LIGHTOFMOON:r=>"滿月腳傷害 +"+5*r+"%。",
  SJ_LIGHTOFSTAR:r=>"星星殞落傷害 +"+5*r+"%。",
  SJ_PROMINENCEKICK:()=>"近身範圍攻擊，追加火屬性一擊。3 秒內可接太陽爆炸。",
  SJ_SOLARBURST:()=>"紅焰腳後發動，以自身為中心向周圍爆發。",
  SJ_NEWMOONKICK:()=>"範圍攻擊後進入朔月狀態，15 秒內可接滿月腳。",
  SJ_FULLMOONKICK:r=>"消耗朔月狀態，範圍攻擊並有 "+(15+5*r)+"% 機率致盲。",
  SJ_FLASHKICK:r=>"踢擊命中後標記目標 "+(3+r)+" 秒，供星星殞落追擊。",
  SJ_FALLINGSTAR:r=>"普攻命中有 "+survivorStarChance(r)+"% 機率對閃光腳標記的敵人降下流星，總傷分 6 段顯示。",
  SJ_NOVAEXPLOSING:r=>"單人調整。對單一魔物追加自身最大 HP 的 1/"+(6-r)+" 傷害，次元之書可免除施放後的 2 秒封鎖。",
  SJ_STAREMPEROR:()=>"單人調整。攻擊周圍魔物，消耗次元之書可抵擋兩次一般攻擊。",
  SJ_GRAVITYCONTROL:()=>"單人調整。攻擊並定身一般魔物 5 秒，首領免疫定身。",
  SJ_BOOKOFDIMENSION:()=>"單人調整。60 秒內強化下一次拳皇降臨或新星爆炸。",
  SJ_BOOKOFCREATINGSTAR:r=>"單人調整。指定區域每 0.5 秒造成傷害，持續 "+(5+r)+" 秒。"
});
function survivorStarChance(r){return 9+r+(r>=7?1:0)}
function survivorEmperorReady(game,key){
  if(key.endsWith("STANCE")){
    if(game.sjStance)return false;
    return key==="SJ_UNIVERSESTANCE"||!game.loadout.survivorSupportRanks?.ro_sj_universestance;
  }
  const school=Object.keys(survivorEmperorSchools).find(k=>survivorEmperorSchools[k].includes(key));
  if(school&&game.sjStance!=="universe"&&game.sjStance!==school)return false;
  if(key==="SJ_SOLARBURST")return game.sjSunUntil>game.time;
  if(key==="SJ_FULLMOONKICK")return game.sjMoonUntil>game.time;
  return true;
}
function survivorEmperorSupport(game,weapon,skill,rank){
  const key=skill.key,stance=key.endsWith("STANCE");
  if(!survivorEmperorReady(game,key))return false;
  if(stance)game.sjStance=key.slice(3,-6).toLowerCase();
  const seconds=stance?Infinity:survivorRenewalValue(skill.duration,rank)/1000;
  if(key==="SJ_BOOKOFDIMENSION")game.sjDimensionUntil=game.time+seconds;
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
  if(key==="SJ_FLASHKICK"||key==="SJ_GRAVITYCONTROL")hit.afterHit=(g,e,d)=>{
    if(!(d>0))return;
    if(key==="SJ_FLASHKICK")e.sjStarUntil=g.time+survivorRenewalValue(survivorRenewal.ro_sj_flashkick.duration,rank)/1000;
    else if(!survivorEnemyStatusImmune(e))e.survivorAnkleUntil=Math.max(e.survivorAnkleUntil??0,g.time+5);
  };
  return 1;
}
function survivorEmperorFinish(game,key){
  if(key==="SJ_PROMINENCEKICK")game.sjSunUntil=game.time+3;
  if(key==="SJ_SOLARBURST")game.sjSunUntil=0;
  if(key==="SJ_NEWMOONKICK")game.sjMoonUntil=game.time+15;
  if(key==="SJ_FULLMOONKICK")game.sjMoonUntil=0;
  if(key!=="SJ_NOVAEXPLOSING"&&key!=="SJ_STAREMPEROR")return;
  if(game.sjDimensionUntil>game.time){
    game.sjDimensionUntil=0;
    game.survivorRenewalBuffs.delete("ro_sj_bookofdimension");
    game.buffs.delete("ro_ro_sj_bookofdimension");
    if(key==="SJ_STAREMPEROR")game.sjBlocks=2;
  }else if(key==="SJ_NOVAEXPLOSING")game.sjLockUntil=game.time+2;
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
