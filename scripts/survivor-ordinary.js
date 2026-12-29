// rAthena db/re eligibility and Pandas 292be125 battle.cpp / skill.cpp.
// Only the selected source-map pool uses this AI. MVPs have a separate scheduler.
const survivorMobLabels={
  AM_ACIDTERROR:"強酸攻擊（僅傷害）",LK_SPIRALPIERCE:"螺旋刺擊",NPC_PULSESTRIKE:"脈震衝擊（僅傷害）",AS_GRIMTOOTH:"無影之牙",
  MG_FIREBALL:"火球術",WZ_FROSTNOVA:"冰凍霜之術（僅傷害）",NPC_POISON_BUSTER:"劇毒猛擊（限中毒目標）",WZ_FIREPILLAR:"火柱攻擊",
  NPC_CHANGEWIND:"風屬性轉換",NPC_CHANGEFIRE:"火屬性轉換",NPC_CHANGEWATER:"水屬性轉換",NPC_CHANGEGROUND:"地屬性轉換",
  NPC_CHEAL:"團體治癒術",NPC_POWERUP:"爆氣",NPC_WIDESIGHT:"廣域火狩",NPC_SPLASHATTACK:"範圍攻擊",NPC_BLEEDING2:"出血攻擊（僅傷害）",
  NPC_ARMORBRAKE:"破甲攻擊（僅傷害）",NPC_HELMBRAKE:"破盔攻擊（僅傷害）",NPC_SHIELDBRAKE:"破盾攻擊（僅傷害）",
  NPC_CRITICALWOUND:"致命傷口（僅傷害）",CR_HOLYCROSS:"聖十字攻擊",NPC_DARKCROSS:"暗十字攻擊",SN_SHARPSHOOTING:"銳利射擊",
  SM_MAGNUM:"怒爆",NPC_HELLJUDGEMENT:"地獄審判",KN_BRANDISHSPEAR:"騎乘攻擊",MG_COLDBOLT:"冰箭術",MG_THUNDERSTORM:"雷爆術",
  WZ_STORMGUST:"暴風雪",NPC_STORMGUST2:"暴風雪",WZ_VERMILION:"怒雷強擊",NPC_CLOUD_KILL:"劇毒雲",NPC_EVILLAND:"邪惡領域",
  SM_PROVOKE:"挑釁",NPC_PROVOCATION:"解除鎖定",MG_SIGHT:"火狩",NPC_ATTRICHANGE:"屬性變更",
  WZ_JUPITEL:"雷鳴術（僅傷害）",KN_TWOHANDQUICKEN:"雙手劍攻擊速度增加",
  AM_POTIONPITCHER:"投擲藥水",HT_FREEZINGTRAP:"霜凍陷阱（僅傷害）",
  AC_DOUBLE:"二連矢",AS_SONICBLOW:"音速投擲（僅傷害）",CR_SHIELDCHARGE:"盾擊（僅傷害）",KN_PIERCE:"連刺攻擊",KN_SPEARSTAB:"長矛刺擊",
  MC_MAMMONITE:"金錢攻擊",NPC_BLEEDING:"出血攻擊",NPC_BLINDATTACK:"黑暗攻擊",NPC_BLOODDRAIN:"吸血攻擊",
  NPC_COMBOATTACK:"連續攻擊",NPC_CRITICALSLASH:"暴擊斬",NPC_CURSEATTACK:"詛咒攻擊（僅傷害）",NPC_DARKNESSATTACK:"暗屬性攻擊",
  NPC_FIREATTACK:"火屬性攻擊",NPC_GROUNDATTACK:"地屬性攻擊",NPC_GUIDEDATTACK:"導引攻擊",NPC_HOLYATTACK:"聖屬性攻擊",
  NPC_PETRIFYATTACK:"石化攻擊（僅傷害）",NPC_PIERCINGATT:"穿刺攻擊",NPC_POISON:"毒攻擊",NPC_POISONATTACK:"毒屬性攻擊",
  NPC_RANDOMATTACK:"隨機屬性攻擊",NPC_RANGEATTACK:"遠距離攻擊",NPC_SILENCEATTACK:"沉默攻擊（僅傷害）",NPC_SLEEPATTACK:"睡眠攻擊（僅傷害）",
  NPC_STUNATTACK:"暈眩攻擊（僅傷害）",NPC_TELEKINESISATTACK:"念屬性攻擊",NPC_UNDEADATTACK:"不死屬性攻擊",
  NPC_WATERATTACK:"水屬性攻擊",NPC_WINDATTACK:"風屬性攻擊",SM_BASH:"狂擊",TF_POISON:"施毒",TF_SPRINKLESAND:"噴砂",
  RG_INTIMIDATE:"脅持攻擊",MG_FIREBOLT:"火箭術",MG_FROSTDIVER:"冰凍術（僅傷害）",MG_LIGHTNINGBOLT:"雷擊術",MG_SOULSTRIKE:"聖靈召喚",
  NPC_DARKBREATH:"黑暗吐息",NPC_DARKSTRIKE:"暗靈召喚",NPC_DARKTHUNDER:"黑暗雷擊",NPC_ENERGYDRAIN:"能量吸收",
  NPC_MAGICALATTACK:"魔法攻擊",WZ_EARTHSPIKE:"地震術",WZ_HEAVENDRIVE:"崩裂術",WZ_METEOR:"隕石術",WZ_WATERBALL:"水球術",
  MG_FIREWALL:"火焰之壁",TF_THROWSTONE:"投擲石頭",NPC_SELFDESTRUCTION:"自爆",NPC_SMOKING:"噴煙",
  AL_HEAL:"治癒術",AL_INCAGI:"加速術",BS_MAXIMIZE:"武器值最大化",BS_ADRENALINE:"速度激發",
  NPC_AGIUP:"敏捷提升",AS_CLOAKING:"偽裝",TF_HIDING:"隱匿",NPC_INVISIBLE:"隱形"
};
const survivorMobElementHits=new Set(["NPC_DARKNESSATTACK","NPC_FIREATTACK","NPC_GROUNDATTACK","NPC_HOLYATTACK",
  "NPC_POISONATTACK","NPC_RANDOMATTACK","NPC_TELEKINESISATTACK","NPC_UNDEADATTACK","NPC_WATERATTACK","NPC_WINDATTACK","NPC_BLOODDRAIN"]);
function survivorMobRate(key,n,wounded){
  if(survivorMobElementHits.has(key))return 100*n;
  switch(key){
    case "CR_HOLYCROSS":case "NPC_DARKCROSS":return 100+35*n;
    case "AM_ACIDTERROR":return 200*n;
    case "AS_GRIMTOOTH":return 100+20*n;
    case "NPC_PULSESTRIKE":return 100*n;
    case "WZ_FROSTNOVA":return 100+10*n;
    case "NPC_POISON_BUSTER":return 1500*n;
    case "SM_MAGNUM":return 100+20*n;
    case "SN_SHARPSHOOTING":return 200+50*n;
    case "NPC_HELLJUDGEMENT":return 100*n;
    case "WZ_STORMGUST":return 70+50*n;
    case "NPC_STORMGUST2":return 100+200*n;
    case "WZ_VERMILION":return 80+20*n;
    case "NPC_CLOUD_KILL":return 50*n;
    case "NPC_PIERCINGATT":return 75;
    case "NPC_COMBOATTACK":return 100+25*n;
    case "SM_BASH":case "RG_INTIMIDATE":return 100+30*n;
    case "MC_MAMMONITE":return 100+50*n;
    case "AS_SONICBLOW":return (200+100*n)*(wounded?1.5:1);
    case "AC_DOUBLE":return 100+10*(n-1);
    case "KN_PIERCE":case "MG_FROSTDIVER":return 100+10*n;
    case "CR_SHIELDCHARGE":case "KN_SPEARSTAB":return 100+20*n;
    case "TF_SPRINKLESAND":return 130;
    case "NPC_CRITICALSLASH":return 140;
    case "WZ_EARTHSPIKE":return 200;
    case "WZ_HEAVENDRIVE":case "WZ_METEOR":return 125;
    case "WZ_WATERBALL":return 100+30*n;
    case "NPC_ENERGYDRAIN":return 100+100*n;
    case "MG_FIREWALL":return 50;
    default:return 100;
  }
}
// Only non-controlling ailments may accompany monster damage.
const survivorMobAilment={
  NPC_BLEEDING:"bleeding",NPC_BLINDATTACK:"blind",NPC_POISON:"poison",TF_POISON:"poison"
};
function survivorMobStatus(game,enemy,row){
  const {key,level:n,duration2}=row,status=survivorMobAilment[key];
  if(!status)return;
  const chance=key==="TF_POISON"?10+4*n:20*n;
  game.survivorApplyStatus(status,duration2/1000,chance*100,enemy);
}
function survivorMobStrike(game,enemy,row,random,area=false,edge=false){
  const {key,level:n}=row;
  const kind=key==="HT_FREEZINGTRAP"?"weapon":row.kind;
  const mob=survivorOriginalMonster(enemy),stats=survivorEffectiveMonsterStats(game,enemy,mob);
  const weapon=kind==="weapon",defender=survivorAilmentStats(game,game.stats.ext?.renewalDerived);
  const bonus=survivorMobElementHits.has(key)?20:key==="SM_BASH"?5*n:key==="KN_PIERCE"?5*n:mvpHitBonus(key,n);
  if(weapon&&key!=="HT_FREEZINGTRAP"&&defender?.complete&&!["NPC_GUIDEDATTACK","NPC_CRITICALSLASH","NPC_BLOODDRAIN"].includes(key)&&
    !renewalWeaponHitResult({...stats,hit:stats.hit+Math.trunc((stats.hit-defender.flee)*bonus/100)},defender,{roll:random()}))return;
  const element=row.element==="Random"?["neutral","water","earth","fire","wind","poison","holy","dark","ghost","undead"][Math.floor(random()*10)]:
    row.element==="Weapon"?"neutral":row.element.toLowerCase();
  const raw=kind==="misc"?null:renewalMonsterAttackRoll(stats,kind,weapon&&enemy.survivorMvpMaximize?1-Number.EPSILON:random());
  let damage;
  if(key==="NPC_EVILLAND")damage=n>=7?666:100*n;
  else if(key==="TF_THROWSTONE")damage=30;
  else if(key==="NPC_SMOKING")damage=3;
  else if(key==="NPC_SELFDESTRUCTION")damage=enemy.hp;
  else if(key==="NPC_DARKBREATH")damage=Math.trunc(game.hp*Math.trunc(100/(2*(6-n)))/100);
  else{
    if(raw===null)return;
    const ratio=key==="MG_FIREBALL"?mvpAttackRatio(key,n,{outer:edge}):
      key==="LK_SPIRALPIERCE"?mvpLevelRatio(key,fixedMvpAttack(key,n).rate,mob.Level):
      key==="KN_BRANDISHSPEAR"?400+100*n+3*mob.Str:survivorMobRate(key,n,game.hp<game.stats.maxHp/2);
    const base=key==="WZ_FIREPILLAR"?mvpFirePillarDamage(raw,n):Math.trunc(raw*ratio/100)+(key==="TF_POISON"?15*n:0);
    damage=Math.max(1,Math.round(base*(enemy.tarotWorld>game.time?.8:1)*(enemy[weapon?"tarotWeapon":"tarotMagic"]>game.time?.5:1)*game.mobDmg*enemy.survivorGrowth*(weapon&&enemy.survivorMvpPowerUntil>game.time?3:1)));
  }
  const hits=key==="KN_PIERCE"?2:row.hits>0?row.hits:1;
  const ranged=key==="LK_SPIRALPIERCE"||weapon&&Math.hypot(game.player.x-enemy.x,game.player.y-enemy.y)>96;
  let applied=false;
  const onDamage=amount=>{
    if(!(amount>0))return;
    if(!applied){
      survivorMobStatus(game,enemy,row);
      survivorMobCue(game,key,game.player,element,enemy);
    }
    applied=true;
    if(key==="NPC_BLOODDRAIN"||key==="NPC_ENERGYDRAIN")enemy.hp=Math.min(enemy.maxHp,enemy.hp+amount);
  };
  const split={element,applied:false};
  const incoming=weapon&&key!=="LK_SPIRALPIERCE"&&defender?.complete?survivorIncomingPhysicalSplit(game,mob,stats,raw,damage,split):damage;
  for(let i=0;i<hits&&!game.player.dead;i++)
    game.hurtPlayer(incoming,enemy,false,element,false,ranged,area,key==="LK_SPIRALPIERCE"?"misc":kind==="magic"?(area?"magic":"singleMagic"):kind,key==="WZ_FIREPILLAR",onDamage,split.applied);
}
// Owner coordinates are fixed when a trap is laid. Use the hunter trap
// registry so Remove Trap and Spring Trap can disarm it before a pulse.
function survivorMobFieldFx(game,enemy,point,fx,seconds,active,scale=1){
  if(!game.world3d?.scene||!game.addFx||!game.fxRoom?.())return;
  survivorFieldLoop(game,point,fx,seconds,()=>!enemy.dead&&!enemy.removed&&!game.player.dead&&
    game.state!=="over"&&(!active||active()),false,scale);
}
function survivorMobTrap(game,enemy,row,random){
  const ox=enemy.x,oy=enemy.y;
  const x=ox+32*(Math.floor(random()*5)-2),y=oy+32*(Math.floor(random()*5)-2);
  if(game.walk&&(!game.walk.walkable(x,y)||!game.walk.lineClear(ox,oy,x,y)))return;
  const traps=row.key==="WZ_FIREPILLAR"?(game.mobFirePillars??=[]):(game.survivorHunterTraps??=[]);
  if(traps.some(t=>t.end>game.time&&Math.hypot(t.x-x,t.y-y)<16))return;
  const trap={x,y,end:game.time+row.duration/1000,hostile:true};
  traps.push(trap);
  const pillar=row.key==="WZ_FIREPILLAR";
  survivorMobFieldFx(game,enemy,trap,pillar?"str_firehit":"str_dust",trap.end-game.time,
    ()=>!game.bossArena&&!trap.survivorDisarmed&&(pillar?game.mobFirePillars:game.survivorHunterTraps)?.includes(trap),.45);
  const pulse=()=>{
    const list=row.key==="WZ_FIREPILLAR"?game.mobFirePillars:game.survivorHunterTraps,index=list?.indexOf(trap)??-1;
    if(index<0)return;
    const p=game.player;
    const active=!trap.survivorDisarmed&&!p.dead&&!enemy.dead&&!enemy.removed&&
      !game.bossArena&&game.state!=="over"&&game.time<trap.end;
    if(active&&(Math.max(Math.abs(x-p.x),Math.abs(y-p.y))>48||
       game.walk&&!game.walk.lineClear(x,y,p.x,p.y))){
      game.schedule(.1,pulse);
      return;
    }
    list.splice(index,1);
    if(!active)return;
    survivorMobStrike(game,enemy,row,random,true);
  };
  game.schedule(.1,pulse);
}
function survivorMobInterrupt(enemy){
  for(const cast of enemy.survivorPendingCasts??[]){
    if(cast.mobInterruptible)cast.cancelled=true;
  }
}
const survivorMobImpactFx=Object.freeze({
  NPC_ARROWSTORM:"str_ra_arrowstorm_0",NPC_COMET:"str_wl_comet_0",
  NPC_DRAGONBREATH:"str_rk_dragonbreath_0",NPC_FATALMENACE:"str_sc_fatalmenace_0",
  NPC_IGNITIONBREAK:"str_rk_ignitionbreak_0",NPC_JACKFROST:"str_wl_jackfrost_0",
  NPC_MAGMA_ERUPTION:"str_nc_magma_eruption_0",NPC_PSYCHIC_WAVE:"str_so_psychic_wave_0",
  NPC_RAYOFGENESIS:"str_lg_rayofgenesis_0",WL_TETRAVORTEX:"str_wl_tetravortex_0",
  WZ_METEOR:"str_wz_meteor_0",WZ_VERMILION:"str_wz_vermilion_0",WZ_FIREPILLAR:"fx_firepillar",
  MG_SIGHT:"fx_sight",NPC_WIDESIGHT:"fx_sight",NPC_AGIUP:"fx_blessing",
  BS_ADRENALINE:"str_concentration",BS_MAXIMIZE:"str_concentration",KN_TWOHANDQUICKEN:"str_concentration",
  NPC_POWERUP:"str_concentration",NPC_PROVOCATION:"str_provoke",NPC_ATTRICHANGE:"str_concentration",
  NPC_CHANGEHOLY:"str_holyhit",NPC_CHANGETELEKINESIS:"str_bubble1",
  NPC_CHANGEWIND:"str_windhit1",NPC_CHANGEGROUND:"str_stonecurse",NPC_CHANGEFIRE:"str_firehit",NPC_CHANGEWATER:"str_waterhit",
  AM_POTIONPITCHER:"str_holyhit",TF_HIDING:"fx_smoke",AS_CLOAKING:"fx_smoke",NPC_INVISIBLE:"fx_smoke",
  AL_HEAL:"str_holyhit",AL_INCAGI:"fx_blessing",AL_DECAGI:"str_dust",
  MC_MAMMONITE:"str_maemor",MC_CARTREVOLUTION:"str_cartrevolution",TF_POISON:"str_invenom",TF_SPRINKLESAND:"str_dust",
  WZ_EARTHSPIKE:"fx_grounddrift",WZ_HEAVENDRIVE:"fx_grounddrift",
  WZ_FROSTNOVA:"str_freeze",WZ_STORMGUST:"str_freeze",NPC_STORMGUST2:"str_freeze",
  MG_FROSTDIVER:"str_freeze",HT_FREEZINGTRAP:"str_freeze",MG_STONECURSE:"str_stonecurse",
  MG_LIGHTNINGBOLT:"str_lightning",WZ_JUPITEL:"str_lightning",MG_THUNDERSTORM:"str_thunderstorm",
  HT_CLAYMORETRAP:"fx_blast",CR_HOLYCROSS:"str_cross",CR_GRANDCROSS:"str_cross",
  MG_FIREBALL:"fx_fireball",MG_FIREWALL:"str_firewall1",SM_PROVOKE:"str_provoke",AL_ANGELUS:"str_angelus"
});
function survivorMobImpactId(key,element){
  return survivorMobImpactFx[key]??(element?(survivorSkillFx[element]??"str_dkhit"):null);
}
function survivorMobCue(game,key,target,element,source){
  if(!target||!game.fxRoom?.()||typeof coffeePlayImpact!=="function")return;
  // A wall has one ground animation, even when several damage pulses connect.
  const fx=key==="NPC_RAYOFGENESIS"&&element?"str_lg_rayofgenesis_1":
    key==="MG_FIREWALL"&&element?"str_firehit":survivorMobImpactId(key,element);
  if(fx&&game.fxLayer)survivorUpperImpact(game,target,fx);
  else if(fx)coffeePlayImpact(game,target,fx);
  if(key==="NPC_DRAGONBREATH"&&source&&game.fxLayer&&game.fxRoom(true)){
    const direction=survivorClockArt(game,"RK_DRAGONBREATH",source,target);
    if(direction)survivorUpperImpact(game,source,direction);
  }
}
// One crystal wave per ground pulse, independent of target movement or hits.
function survivorMobFrostPulse(game,enemy,key,x,y){
  if(key!=="WZ_FROSTNOVA"&&key!=="WZ_STORMGUST"&&key!=="NPC_STORMGUST2")return;
  if(!game.world3d?.scene||!game.addFx||!game.fxRoom?.())return;
  game.addFx(survivorNativeFrostFx(game,x,y,enemy));
}
// Use the player's projectile visuals, with the caster and target reversed.
// Launch only once per cast. Strike resolution keeps its own timing and impact.
function survivorMobProjectile(game,enemy,key,point){
  if(!point||!game.world3d||!game.addFx||!game.fxRoom?.())return;
  if(key==="MG_SOULSTRIKE"&&re.sheets?.has("fx_particle1"))return Qj(game,enemy,point,0,1,false);
  if(key==="MG_FIREBALL"&&re.sheets?.has("fx_fireball"))return survivorFireballFlight(game,enemy,point);
  if(key==="AC_SHOWER"&&re.sheets?.has("fx_arrow"))return tA(game,[point]);
  if((key==="AC_DOUBLE"||key==="AC_CHARGEARROW"||key==="DC_THROWARROW")&&re.sheets?.has("fx_arrow")){
    survivorArrowFlight(game,enemy,point);
    if(key==="AC_DOUBLE")survivorArrowFlight(game,enemy,point,100);
    return;
  }
  if(key==="KN_SPEARBOOMERANG")return survivorThrowFx(game,point,survivorThrownFx.spear_boomerang,enemy);
  if(key==="TF_THROWSTONE")return survivorThrowFx(game,point,survivorThrownFx.throw_stone,enemy);
  if(key==="MG_FROSTDIVER")return game.addFx(survivorNativeFrostFx(game,point.x,point.y,enemy));
  if(key==="MG_FIREBOLT"||key==="MG_COLDBOLT"){
    const bolt=survivorNativeBoltFx(key==="MG_FIREBOLT"?"fire":"water",point.x,point.y,false);
    if(bolt)game.addFx(bolt);
  }
}
function survivorMobResolve(game,enemy,row,target,point,random){
  survivorMobProjectile(game,enemy,row.key,point);
  const {key,level,duration}=row,now=game.time;
  const alive=()=>!enemy.dead&&!enemy.removed&&!game.player.dead&&game.state!=="over";
  const inside=(x,y,r)=>Math.hypot(game.player.x-x,game.player.y-y)<=r;
  if(["NPC_CHANGEWIND","NPC_CHANGEGROUND","NPC_CHANGEFIRE","NPC_CHANGEWATER","NPC_POWERUP",
      "NPC_WIDESIGHT","NPC_ATTRICHANGE","NPC_PROVOCATION","MG_SIGHT","NPC_AGIUP","BS_MAXIMIZE",
      "KN_TWOHANDQUICKEN","BS_ADRENALINE"].includes(key))survivorMobCue(game,key,enemy);
  switch(key){
    case "NPC_CHANGEWIND":case "NPC_CHANGEGROUND":case "NPC_CHANGEFIRE":case "NPC_CHANGEWATER":
      enemy.mobElement={element:row.element,level:1,until:now+duration/1000};return;
    case "WZ_FIREPILLAR":return survivorMobTrap(game,enemy,row,random);
    case "NPC_POWERUP":enemy.survivorMvpPowerUntil=now+duration/1000;return;
    case "NPC_WIDESIGHT":enemy.mobSight=enemy.mobsightWideUntil=now+duration/1000;survivorMobReveal(game,enemy);return;
    case "NPC_CHEAL":{
      for(const ally of game.enemies){
        if(ally.dead||ally.removed||ally.hp>=ally.maxHp||Math.max(Math.abs(enemy.x-ally.x),Math.abs(enemy.y-ally.y))>row.area*32)continue;
        const mob=survivorOriginalMonster(ally);
        if(mob?.Race!=="Undead"&&mob?.Element!=="Undead")survivorMobResolve(game,enemy,{key:"AL_HEAL",level:10},ally,point,random);
      }
      return;
    }
    case "NPC_ATTRICHANGE":{
      const elements=["Neutral","Water","Earth","Fire","Wind","Poison","Holy","Dark","Ghost","Undead"];
      enemy.mobElement={element:elements[Math.floor(random()*10)],level:1+Math.floor(random()*4),until:now+duration/1000};
      return;
    }
    case "SM_PROVOKE":{
      const chance=70+3*level+survivorOriginalMonster(enemy).Level-game.charExp.level;
      if(random()*100<chance){game.mobProvokeUntil=now+duration/1000;survivorMobCue(game,key,game.player);}
      return;
    }
    case "NPC_PROVOCATION":
      // The NPC variant releases the monster's target. Solo AI reacquires on the next update.
      enemy.losAt=0;enemy.los=false;enemy.setState("move");return;
    case "MG_SIGHT":enemy.mobSight=now+duration/1000;survivorMobReveal(game,enemy);return;
    case "HT_FREEZINGTRAP":return survivorMobTrap(game,enemy,row,random);
    case "AM_POTIONPITCHER":case "AL_HEAL":{
      if(!target||target.dead||target.removed||(target.def.boss&&target!==enemy)||target.hp<=0||target.mobHeals>=3)return;
      let heal;
      if(key==="AM_POTIONPITCHER"){
        const vit=survivorOriginalMonster(target)?.Vit;
        if(!Number.isFinite(vit))return;
        const base=[0,45,105,175,325][level]+Math.floor(random()*(20*level+1));
        heal=Math.trunc(Math.trunc(base*(150+10*level)/100)*(100+2*vit)/100);
      }else{
        const mob=survivorOriginalMonster(enemy),matk=renewalMonsterAttackRoll(survivorEffectiveMonsterStats(game,enemy,mob),"magic",random());
        heal=Math.floor((mob.Level+mob.Int)/5)*3*level+matk;
      }
      if(target.upperEffects?.OB_AKAITSUKI?.until>game.time)game.damageEnemy(target,heal,{src:"ro_ob_akaitsuki",final:true});
      else target.hp=Math.min(target.maxHp,target.hp+(target.newPoison===12720?Math.floor(heal*.8):heal));
      survivorMobCue(game,key,target);
      target.mobHeals=(target.mobHeals??0)+1;
      return;
    }
    case "AL_INCAGI":survivorMobCue(game,key,enemy);enemy.survivorMvpAgiUntil=now+duration/1000;enemy.survivorMvpAgiBonus=2+level;return;
    case "NPC_AGIUP":enemy.survivorMvpNpcAgiUntil=now+duration/1000;return;
    case "BS_MAXIMIZE":enemy.survivorMvpMaximize=true;return;
    case "KN_TWOHANDQUICKEN":enemy.survivorMvpQuickenUntil=now+(duration/1000||300);return;
    case "BS_ADRENALINE":enemy.mobAdrenaline=now+duration/1000;return;
    case "TF_HIDING":case "AS_CLOAKING":case "NPC_INVISIBLE":
      survivorMobCue(game,key,enemy);
      enemy.hiddenUntil=enemy.survivorConcealedUntil=now+Math.min(5,duration/1000);
      enemy.survivorConcealOwnsHidden=true;return;
    case "WZ_METEOR":{
      const profile=mvpWeatherSpell(key,level);
      for(let i=0;i<profile.pulses;i++){
        const offset=()=>32*(Math.floor(random()*(profile.spread*2+1))-profile.spread);
        const x=point.x+offset(),y=point.y+offset();
        game.schedule(i*profile.interval,()=>{
          if(!alive())return;
          if(game.fxRoom())Oy(game,"str_meteor1",x,y,96);
          if(inside(x,y,96))survivorMobStrike(game,enemy,row,random,true);
        });
      }
      return;
    }
    case "MG_FIREWALL":case "WZ_WATERBALL":{
      const wall=key==="MG_FIREWALL";
      const count=wall?level+2:Math.min(5,1+2*Math.floor((level+1)/2))**2;
      if(wall)survivorMobFieldFx(game,enemy,point,survivorMobImpactFx[key],count*.15);
      for(let i=0;i<count;i++)game.schedule(.15*i,()=>{
        if(alive()&&(!wall||inside(point.x,point.y,48)))survivorMobStrike(game,enemy,row,random,wall);
      });
      return;
    }
    case "WZ_HEAVENDRIVE":if(inside(point.x,point.y,64))survivorMobStrike(game,enemy,row,random,true);return;
    case "NPC_SELFDESTRUCTION":
      if(inside(enemy.x,enemy.y,5*32))survivorMobStrike(game,enemy,row,random,true);
      enemy.setState("dead");return;
    default:{
      if(!row.area)return survivorMobStrike(game,enemy,row,random);
      const {x,y}=row.target==="self"||row.length?enemy:point;
      const bands=mvpBands(key,row.area,point.x-enemy.x,point.y-enemy.y,row.length);
      const pulse=()=>{
        if(!alive())return;
        survivorMobFrostPulse(game,enemy,key,x,y);
        const dx=(game.player.x-x)/32,dy=(game.player.y-y)/32;
        if(bands.some(([cy,w,h,cx=0])=>Math.abs(dx-cx)<=w/2&&Math.abs(dy-cy)<=h/2)&&
           (!game.walk||game.walk.lineClear(x,y,game.player.x,game.player.y))){
          if(key==="NPC_POISON_BUSTER"){
            if(!(game.survivorPlayerStatuses?.poison>game.time))return;
            game.survivorPlayerStatuses.poison=0;
          }
          survivorMobStrike(game,enemy,row,random,true,Math.max(Math.abs(dx),Math.abs(dy))>=row.area-.5);
        }
      };
      const interval=key==="NPC_CLOUD_KILL"?.5:key==="NPC_EVILLAND"?1:["WZ_STORMGUST","NPC_STORMGUST2"].includes(key)?.45:0;
      pulse();
      if(interval)for(let i=1;i*interval*1000<duration;i++)game.schedule(i*interval,pulse);
    }
  }
}

// A successful cast reserves its wind-up. A failed roll leaves the swing ready.
// Never let repeated skill checks suppress the next available basic attack.
function survivorMobTurn(game,enemy,distance,inReach,random=ge){
  if(enemy.newPoison===12719)return false;
  if(!game.script?.survivorSourcePlan){
    return survivorTryElderWillowBolt(game,enemy,distance,random)||survivorTrySmokieHide(game,enemy,distance,random);
  }
  const now=game.time;
  if(enemy.def.boss||enemy.dead||enemy.removed||enemy.mobCheck>now||enemy.hiddenUntil>now||
     survivorEnemySilenced(game,enemy)||enemy.attackCd>0||distance>12*32)return false;
  const rows=survivorMobRules[survivorMonsterMapping[enemy.def.id]];
  if(!rows)return false;
  enemy.mobCheck=now+1;
  // Injured enemies can still meet angry low-HP triggers.
  const reached=enemy.hp<enemy.maxHp;
  const state=inReach?"attack":distance<=9*32?"chase":"idle";
  const alt=!reached?(inReach?"angry":"follow"):null;
  const ready=enemy.mobReady??(enemy.mobReady={});
  const attempted=new Set();
  for(const row of rows){
    const {key,condition,threshold}=row;
    const reacting=condition==="longrangeattacked"||condition==="casttargeted";
    const idleTarget=row.state==="idle"&&!inReach&&["target","randomtarget"].includes(row.target);
    const walking=row.state==="walk"&&!inReach&&row.target==="friend";
    const lowHP=row.state==="angry"&&inReach&&condition==="myhpltmaxrate";
    if(row.state!==state&&row.state!==alt&&!lowHP&&!walking&&!idleTarget&&
       !(row.state==="idle"&&(reacting||key==="NPC_SELFDESTRUCTION")))continue;
    const rollKey=key==="WZ_JUPITEL"||key==="MG_FIREBALL"?key+row.level:key;
    if(ready[key]>now||attempted.has(rollKey))continue;
    if(key!=="NPC_PROVOCATION"&&row.kind!=="trap"&&key!=="WZ_FIREPILLAR"&&row.target!=="self"&&row.target!=="friend"&&(distance>enemy.def.radius+32*row.range||game.walk&&!game.walk.lineClear(enemy.x,enemy.y,game.player.x,game.player.y)))continue;
    if(key==="NPC_POISON_BUSTER"&&!(game.survivorPlayerStatuses?.poison>now))continue;
    if(condition==="myhpltmaxrate"&&enemy.hp*100>=enemy.maxHp*Number(threshold))continue;
    if(condition==="groundattacked"&&!(enemy.mobGroundAt>=now-1))continue;
    if(condition==="attackpcge"&&!enemy.mobAttacked)continue;
    if(condition==="longrangeattacked"&&!(enemy.mobRangedAt>=now-1))continue;
    if(condition==="casttargeted"&&!(enemy.survivorMvpCastTargetedAt>=now-1))continue;
    if(condition==="mystatuson")continue; // Concealed Smokie handles this on entering hiding.
    let target=enemy;
    if(row.target==="friend"||condition==="friendhpltmaxrate"){
      const friendLimit=condition==="friendhpltmaxrate"?Number(threshold):100;
      target=game.enemies.find(other=>other!==enemy&&!other.def.boss&&!other.dead&&!other.removed&&!(other.mobHeals>=3)&&
        other.hp*100<other.maxHp*friendLimit&&Math.hypot(enemy.x-other.x,enemy.y-other.y)<=row.range*32);
      if(!target)continue;
    }
    if((key==="AL_HEAL"||key==="AM_POTIONPITCHER")&&(target.mobHeals>=3||target.hp>=target.maxHp))continue;
    attempted.add(rollKey);
    if(random()*10000>=row.rate)continue;
    if(enemy.upperEffects?.KG_KYOMU?.until>now&&random()<.25){ready[key]=now+row.delay/1000;return;}
    const delay=row.cast/1000;
    ready[key]=now+delay+row.delay/1000;
    enemy.mobCheck=now+delay+1;
    enemy.busyUntil=now+delay;
    enemy.attackCd=delay;
    const point={x:game.player.x,y:game.player.y};
    const cast={at:now+delay,enemy,cancelled:false,mobInterruptible:row.cancel};
    const magic=row.kind==="magic"&&!["MG_FIREWALL","WZ_HEAVENDRIVE","WZ_METEOR"].includes(key);
    if(delay>0){
      if(row.cancel)(enemy.survivorPendingCasts??=new Set()).add(cast);
      if(magic)(game.survivorIncomingSingleMagic??=new Set()).add(cast);
    }
    if(game.fxRoom())qf(game,enemy,survivorMobLabels[key]);
    const finish=()=>{
      enemy.survivorPendingCasts?.delete(cast);
      game.survivorIncomingSingleMagic?.delete(cast);
      if(cast.cancelled||enemy.dead||enemy.removed||game.player.dead||game.state==="over"||game.bossArena||
         survivorEnemySilenced(game,enemy)||enemy.stopped(game.time))return;
      enemy.setState("attack");
      survivorMobResolve(game,enemy,row,target,point,random);
      if(key==="TF_HIDING"){
        const heal=rows.find(r=>["AL_HEAL","AM_POTIONPITCHER"].includes(r.key)&&r.condition==="mystatuson"&&r.threshold==="hiding");
        const patient=heal?.target==="friend"?game.enemies.find(m=>m!==enemy&&!m.def.boss&&!m.dead&&!m.removed&&m.hp>0&&m.hp<m.maxHp&&!(m.mobHeals>=3)&&Math.hypot(m.x-enemy.x,m.y-enemy.y)<=heal.range*32):enemy;
        if(heal&&patient&&!(ready[heal.key]>game.time)&&patient.hp<patient.maxHp&&!(patient.mobHeals>=3)&&random()*10000<heal.rate){
          ready[heal.key]=game.time+heal.delay/1000;
          survivorMobResolve(game,enemy,heal,patient,point,random);
        }
      }
    };
    if(delay)game.schedule(delay,finish);
    else finish();
    return true;
  }
  return false;
}

// Read through a copy so curing the status restores the exact original stats.
function survivorAilmentStats(game,base){
  if(base&&game.runeAura)base={...base,hit:base.hit+50*runeAura(game,"準"),flee:game.stats?.ext?.overedBoost?600:base.flee+50*runeAura(game,"雅")};
  const timers=game.survivorPlayerStatuses;
  if(!base||!timers)return base;
  const blind=timers.blind>game.time,poison=timers.poison>game.time;
  if(!blind&&!poison)return base;
  const effective={...base};
  if(blind){
    effective.hit-=Math.trunc(base.hit/4);
    if(!game.stats?.ext?.overedBoost)effective.flee-=Math.trunc(base.flee/4);
  }
  if(poison)effective.softDef=Math.trunc(base.softDef*.75);
  return effective;
}
function survivorTickAilments(game,random=ge){
  const timers=game.survivorPlayerStatuses;
  const cursed=timers?.curse>game.time;
  if(cursed!==!!game.mobCurseActive){
    game.mobCurseActive=cursed;
    game.recomputeStats();
  }
  if(!timers||game.player.dead||game.state==="over")return;
  for(const status of ["poison","bleeding"]){
    const end=timers[status],interval=status==="poison"?1:10;
    const prop=status==="poison"?"mobPoisonTick":"mobBleedTick";
    if(!end||end<game.time){game[prop]=0;continue}
    if(!game[prop])game[prop]=game.time+interval;
    if(game.time<game[prop])continue;
    game[prop]+=interval;
    if(status==="poison"&&game.stats.ext?.upper?.slowPoison)continue;
    if(status==="poison"){
      const damage=2+Math.trunc(game.stats.maxHp*3/200);
      if(game.hp>Math.max(Math.trunc(game.stats.maxHp/4),damage)&&!game.god)game.hp-=damage;
    }else game.hurtPlayer(200+Math.floor(random()*600),undefined,true);
  }
}

function survivorMobReveal(game,enemy){
  if(game.hiddenUntil>game.time&&Math.hypot(game.player.x-enemy.x,game.player.y-enemy.y)<=(enemy.mobsightWideUntil>game.time?160:96)){
    game.hiddenUntil=game.time;
    game.survivorHideSkill=null;
  }
}
