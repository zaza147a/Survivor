// rAthena db/re eligibility and Pandas 292be125 battle.cpp / skill.cpp.
// Only the selected source-map pool uses this AI. MVPs have a separate scheduler.
const survivorMobLabels={
  SM_PROVOKE:"挑釁",NPC_PROVOCATION:"解除鎖定",MG_SIGHT:"火狩",NPC_ATTRICHANGE:"屬性變更",
  AM_POTIONPITCHER:"投擲藥水",HT_SKIDTRAP:"滑動陷阱",HT_FREEZINGTRAP:"霜凍陷阱",
  AC_DOUBLE:"二連矢",AS_SONICBLOW:"音速投擲",CR_SHIELDCHARGE:"盾擊",KN_PIERCE:"連刺攻擊",KN_SPEARSTAB:"長矛刺擊",
  MC_MAMMONITE:"金錢攻擊",NPC_BLEEDING:"出血攻擊",NPC_BLINDATTACK:"黑暗攻擊",NPC_BLOODDRAIN:"吸血攻擊",
  NPC_COMBOATTACK:"連續攻擊",NPC_CRITICALSLASH:"暴擊斬",NPC_CURSEATTACK:"詛咒攻擊",NPC_DARKNESSATTACK:"暗屬性攻擊",
  NPC_FIREATTACK:"火屬性攻擊",NPC_GROUNDATTACK:"地屬性攻擊",NPC_GUIDEDATTACK:"導引攻擊",NPC_HOLYATTACK:"聖屬性攻擊",
  NPC_PETRIFYATTACK:"石化攻擊",NPC_PIERCINGATT:"穿刺攻擊",NPC_POISON:"毒攻擊",NPC_POISONATTACK:"毒屬性攻擊",
  NPC_RANDOMATTACK:"隨機屬性攻擊",NPC_RANGEATTACK:"遠距離攻擊",NPC_SILENCEATTACK:"沉默攻擊",NPC_SLEEPATTACK:"睡眠攻擊",
  NPC_STUNATTACK:"暈眩攻擊",NPC_TELEKINESISATTACK:"念屬性攻擊",NPC_UNDEADATTACK:"不死屬性攻擊",
  NPC_WATERATTACK:"水屬性攻擊",NPC_WINDATTACK:"風屬性攻擊",SM_BASH:"狂擊",TF_POISON:"施毒",TF_SPRINKLESAND:"噴砂",
  RG_INTIMIDATE:"脅持攻擊",MG_FIREBOLT:"火箭術",MG_FROSTDIVER:"冰凍術",MG_LIGHTNINGBOLT:"雷擊術",MG_SOULSTRIKE:"聖靈召喚",
  NPC_DARKBREATH:"黑暗吐息",NPC_DARKSTRIKE:"暗靈召喚",NPC_DARKTHUNDER:"黑暗雷擊",NPC_ENERGYDRAIN:"能量吸收",
  NPC_MAGICALATTACK:"魔法攻擊",WZ_EARTHSPIKE:"地震術",WZ_HEAVENDRIVE:"崩裂術",WZ_METEOR:"隕石術",WZ_WATERBALL:"水球術",
  MG_FIREWALL:"火焰之壁",TF_THROWSTONE:"投擲石頭",NPC_SELFDESTRUCTION:"自爆",NPC_SMOKING:"噴煙",
  BS_HAMMERFALL:"大地之擊",PR_LEXDIVINA:"沉默之術",NPC_LICK:"舔舐",PF_SPIDERWEB:"易燃之網",NPC_STOP:"定身",
  AL_DECAGI:"緩速術",AL_HEAL:"治癒術",AL_INCAGI:"加速術",BS_MAXIMIZE:"武器值最大化",BS_ADRENALINE:"速度激發",
  NPC_AGIUP:"敏捷提升",AS_CLOAKING:"偽裝",TF_HIDING:"隱匿",NPC_INVISIBLE:"隱形"
};
const survivorMobElementHits=new Set(["NPC_DARKNESSATTACK","NPC_FIREATTACK","NPC_GROUNDATTACK","NPC_HOLYATTACK",
  "NPC_POISONATTACK","NPC_RANDOMATTACK","NPC_TELEKINESISATTACK","NPC_UNDEADATTACK","NPC_WATERATTACK","NPC_WINDATTACK","NPC_BLOODDRAIN"]);
function survivorMobRate(key,n,wounded){
  if(survivorMobElementHits.has(key))return 100*n;
  switch(key){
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
const survivorMobAilment={
  NPC_BLEEDING:"bleeding",HT_FREEZINGTRAP:"freeze",NPC_BLINDATTACK:"blind",NPC_CURSEATTACK:"curse",NPC_PETRIFYATTACK:"stone",NPC_POISON:"poison",NPC_SLEEPATTACK:"sleep",
  NPC_SILENCEATTACK:"silence",NPC_STUNATTACK:"stun",NPC_LICK:"stun",TF_POISON:"poison",PR_LEXDIVINA:"silence",
  CR_SHIELDCHARGE:"stun",BS_HAMMERFALL:"stun",AS_SONICBLOW:"stun",MG_FROSTDIVER:"freeze"
};
function survivorMobStatus(game,enemy,row){
  const {key,level:n,duration2}=row,status=survivorMobAilment[key];
  if(!status)return;
  const chance=({HT_FREEZINGTRAP:100,AS_SONICBLOW:10+2*n,TF_POISON:10+4*n,CR_SHIELDCHARGE:15+5*n,MG_FROSTDIVER:Math.min(35+3*n,60+n),
    BS_HAMMERFALL:Math.min(20+10*n,50+5*n),PR_LEXDIVINA:100})[key]??20*n;
  game.survivorApplyStatus(status,duration2/1000,chance*100,enemy);
}
function survivorMobStrike(game,enemy,row,random,area=false){
  const {key,level:n}=row;
  const kind=key==="HT_FREEZINGTRAP"?"weapon":row.kind;
  const mob=survivorOriginalMonster(enemy),stats=survivorEffectiveMonsterStats(game,enemy,mob);
  const weapon=kind==="weapon",defender=survivorAilmentStats(game,game.stats.ext?.renewalDerived);
  const bonus=survivorMobElementHits.has(key)?20:key==="SM_BASH"?5*n:key==="KN_PIERCE"?5*n:0;
  if(weapon&&key!=="HT_FREEZINGTRAP"&&defender?.complete&&!["NPC_GUIDEDATTACK","NPC_CRITICALSLASH","NPC_BLOODDRAIN"].includes(key)&&
    !renewalWeaponHitResult({...stats,hit:stats.hit+Math.trunc((stats.hit-defender.flee)*bonus/100)},defender,{roll:random()}))return;
  const element=row.element==="Random"?["neutral","water","earth","fire","wind","poison","holy","dark","ghost","undead"][Math.floor(random()*10)]:
    row.element==="Weapon"?"neutral":row.element.toLowerCase();
  const raw=kind==="misc"?null:renewalMonsterAttackRoll(stats,kind,weapon&&enemy.survivorMvpMaximize?1-Number.EPSILON:random());
  let damage;
  if(key==="TF_THROWSTONE")damage=30;
  else if(key==="NPC_SMOKING")damage=3;
  else if(key==="NPC_SELFDESTRUCTION")damage=enemy.hp;
  else if(key==="NPC_DARKBREATH")damage=Math.trunc(game.hp*Math.trunc(100/(2*(6-n)))/100);
  else{
    if(raw===null)return;
    const base=Math.trunc(raw*survivorMobRate(key,n,game.hp<game.stats.maxHp/2)/100)+(key==="TF_POISON"?15*n:0);
    damage=Math.max(1,Math.round(base*game.mobDmg*enemy.survivorGrowth));
  }
  const hits=key==="KN_PIERCE"?2:row.hits>0?row.hits:1;
  const ranged=weapon&&Math.hypot(game.player.x-enemy.x,game.player.y-enemy.y)>96;
  let applied=false;
  const onDamage=amount=>{
    if(!(amount>0))return;
    if(!applied)survivorMobStatus(game,enemy,row);
    applied=true;
    if(key==="NPC_BLOODDRAIN"||key==="NPC_ENERGYDRAIN")enemy.hp=Math.min(enemy.maxHp,enemy.hp+amount);
  };
  const split={element,applied:false};
  const incoming=weapon&&defender?.complete?survivorIncomingPhysicalSplit(game,mob,stats,raw,damage,split):damage;
  for(let i=0;i<hits&&!game.player.dead;i++)
    game.hurtPlayer(incoming,enemy,false,element,false,ranged,area,kind==="magic"?(area?"magic":"singleMagic"):kind,false,onDamage,split.applied);
}
// Owner coordinates are fixed when a trap is laid. Use the hunter trap
// registry so Remove Trap and Spring Trap can disarm it before a pulse.
function survivorMobTrap(game,enemy,row,random){
  const ox=enemy.x,oy=enemy.y;
  const x=ox+32*(Math.floor(random()*5)-2),y=oy+32*(Math.floor(random()*5)-2);
  if(game.walk&&(!game.walk.walkable(x,y)||!game.walk.lineClear(ox,oy,x,y)))return;
  const traps=game.survivorHunterTraps??=[];
  if(traps.some(t=>t.end>game.time&&Math.hypot(t.x-x,t.y-y)<16))return;
  const trap={x,y,end:game.time+row.duration/1000,hostile:true};
  traps.push(trap);
  const pulse=()=>{
    const list=game.survivorHunterTraps,index=list?.indexOf(trap)??-1;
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
    if(row.key==="HT_FREEZINGTRAP"){
      survivorMobStrike(game,enemy,row,random,true);
    }else{
      const angle=Math.atan2(p.y-oy,p.x-ox);
      for(let i=0;i<row.knockback;i++){
        const nx=p.x+32*Math.cos(angle),ny=p.y+32*Math.sin(angle),b=game.bounds;
        if(b&&(nx<b.x0||nx>b.x1||ny<b.y0||ny>b.y1))break;
        if(game.walk&&(!game.walk.walkable(nx,ny)||!game.walk.lineClear(p.x,p.y,nx,ny)))break;
        p.x=nx;p.y=ny;
      }
    }
  };
  game.schedule(.1,pulse);
}
function survivorMobInterrupt(enemy){
  for(const cast of enemy.survivorPendingCasts??[]){
    if(cast.mobInterruptible)cast.cancelled=true;
  }
}
function survivorMobResolve(game,enemy,row,target,point,random){
  const {key,level,duration}=row,now=game.time;
  const alive=()=>!enemy.dead&&!enemy.removed&&!game.player.dead&&game.state!=="over";
  const inside=(x,y,r)=>Math.hypot(game.player.x-x,game.player.y-y)<=r;
  switch(key){
    case "NPC_ATTRICHANGE":{
      const elements=["Neutral","Water","Earth","Fire","Wind","Poison","Holy","Dark","Ghost","Undead"];
      enemy.mobElement={element:elements[Math.floor(random()*10)],level:1+Math.floor(random()*4),until:now+duration/1000};
      return;
    }
    case "SM_PROVOKE":{
      const chance=70+3*level+survivorOriginalMonster(enemy).Level-game.charExp.level;
      if(random()*100<chance)game.mobProvokeUntil=now+duration/1000;
      return;
    }
    case "NPC_PROVOCATION":
      // The NPC variant releases the monster's target. Solo AI reacquires on the next update.
      enemy.losAt=0;enemy.los=false;enemy.setState("move");return;
    case "MG_SIGHT":enemy.mobSight=now+duration/1000;survivorMobReveal(game,enemy);return;
    case "HT_SKIDTRAP":case "HT_FREEZINGTRAP":return survivorMobTrap(game,enemy,row,random);
    case "AM_POTIONPITCHER":case "AL_HEAL":{
      if(!target||target.dead||target.removed||target.def.boss||target.hp<=0||target.mobHeals>=3)return;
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
      target.hp=Math.min(target.maxHp,target.hp+(target.newPoison===12720?Math.floor(heal*.8):heal));
      target.mobHeals=(target.mobHeals??0)+1;
      return;
    }
    case "AL_INCAGI":enemy.survivorMvpAgiUntil=now+duration/1000;enemy.survivorMvpAgiBonus=2+level;return;
    case "NPC_AGIUP":enemy.survivorMvpNpcAgiUntil=now+duration/1000;return;
    case "BS_MAXIMIZE":enemy.survivorMvpMaximize=true;return;
    case "BS_ADRENALINE":enemy.mobAdrenaline=now+duration/1000;return;
    case "TF_HIDING":case "AS_CLOAKING":case "NPC_INVISIBLE":
      enemy.hiddenUntil=enemy.survivorConcealedUntil=now+Math.min(5,duration/1000);
      enemy.survivorConcealOwnsHidden=true;return;
    case "AL_DECAGI":game.mobSlowUntil=now+duration/1000;return;
    case "NPC_STOP":case "PF_SPIDERWEB":
      game.mobRootUntil=now+(key==="NPC_STOP"?duration:row.duration2)/1000;
      if(key==="NPC_STOP")enemy.survivorAnkleUntil=game.mobRootUntil;
      return;
    case "BS_HAMMERFALL":if(inside(point.x,point.y,64))survivorMobStatus(game,enemy,row);return;
    case "NPC_LICK":case "PR_LEXDIVINA":survivorMobStatus(game,enemy,row);return;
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
      for(let i=0;i<count;i++)game.schedule(.15*i,()=>{
        if(alive()&&(!wall||inside(point.x,point.y,48)))survivorMobStrike(game,enemy,row,random,wall);
      });
      return;
    }
    case "WZ_HEAVENDRIVE":if(inside(point.x,point.y,64))survivorMobStrike(game,enemy,row,random,true);return;
    case "NPC_SELFDESTRUCTION":
      if(inside(enemy.x,enemy.y,5*32))survivorMobStrike(game,enemy,row,random,true);
      enemy.setState("dead");return;
    default:survivorMobStrike(game,enemy,row,random);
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
       !(row.state==="idle"&&(reacting||key==="NPC_SELFDESTRUCTION"||key==="PF_SPIDERWEB")))continue;
    if(ready[key]>now||attempted.has(key))continue;
    if(key!=="NPC_PROVOCATION"&&row.kind!=="trap"&&row.target!=="self"&&row.target!=="friend"&&(distance>enemy.def.radius+32*row.range||game.walk&&!game.walk.lineClear(enemy.x,enemy.y,game.player.x,game.player.y)))continue;
    if(condition==="myhpltmaxrate"&&enemy.hp*100>=enemy.maxHp*Number(threshold))continue;
    if(condition==="longrangeattacked"&&!(enemy.mobRangedAt>=now-1))continue;
    if(condition==="casttargeted"&&!(enemy.survivorMvpCastTargetedAt>=now-1))continue;
    if(condition==="mystatuson")continue; // Concealed Smokie handles this on entering hiding.
    let target=enemy;
    if(row.target==="friend"){
      const friendLimit=condition==="friendhpltmaxrate"?Number(threshold):100;
      target=game.enemies.find(other=>other!==enemy&&!other.def.boss&&!other.dead&&!other.removed&&!(other.mobHeals>=3)&&
        other.hp*100<other.maxHp*friendLimit&&Math.hypot(enemy.x-other.x,enemy.y-other.y)<=row.range*32);
      if(!target)continue;
    }
    if((key==="AL_HEAL"||key==="AM_POTIONPITCHER")&&(target.mobHeals>=3||target.hp>=target.maxHp))continue;
    attempted.add(key);
    if(random()*10000>=row.rate)continue;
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
        if(heal&&!(ready[heal.key]>game.time)&&enemy.hp<enemy.maxHp&&!(enemy.mobHeals>=3)&&random()*10000<heal.rate){
          ready[heal.key]=game.time+heal.delay/1000;
          survivorMobResolve(game,enemy,heal,enemy,point,random);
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
  const timers=game.survivorPlayerStatuses;
  if(!base||!timers)return base;
  const blind=timers.blind>game.time,poison=timers.poison>game.time;
  if(!blind&&!poison)return base;
  const effective={...base};
  if(blind){
    effective.hit-=Math.trunc(base.hit/4);
    effective.flee-=Math.trunc(base.flee/4);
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
    if(status==="poison"){
      const damage=2+Math.trunc(game.stats.maxHp*3/200);
      if(game.hp>Math.max(Math.trunc(game.stats.maxHp/4),damage)&&!game.god)game.hp-=damage;
    }else game.hurtPlayer(200+Math.floor(random()*600),undefined,true);
  }
}

function survivorMobReveal(game,enemy){
  if(game.hiddenUntil>game.time&&Math.hypot(game.player.x-enemy.x,game.player.y-enemy.y)<=96){
    game.hiddenUntil=game.time;
    game.survivorHideSkill=null;
  }
}
