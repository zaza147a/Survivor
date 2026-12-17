// The source has negative hit counts for split totals, positive counts for repeated hits.
function survivorMvpExtra(game,enemy,row,pos,friend,warn,strike,alive,warning){
  const {key:k,level:n,extra:p}=row;
  const info={...row,...p};
  if(k==="NPC_WIDESIGHT"||k==="AM_POTIONPITCHER"||k==="NPC_CHANGEWATER"||k==="NPC_CHANGEWIND"){
    game.schedule(warning/1000,()=>{
      if(!alive(game))return;
      if(k==="AM_POTIONPITCHER")survivorMobResolve(game,enemy,info,friend,pos,ge);
      else if(k==="NPC_WIDESIGHT")enemy.mobsightWideUntil=game.time+p.duration/1000;
      else enemy.mobElement={element:p.element,level:1,until:game.time+p.duration/1000};
    });
    return;
  }
  const cross=k==="CR_GRANDCROSS"||k==="NPC_GRANDDARKNESS";
  const {x,y}=p.self||cross||p.length?enemy:pos;
  const radius=Math.max(48,p.area*32);
  const hit=()=>{
    if(k==="NPC_DARKBREATH"&&ge()>=.5)return;
    const mob=survivorOriginalMonster(enemy);
    const rates={
      AC_CHARGEARROW:150,AS_GRIMTOOTH:100+20*n,KN_BRANDISHSPEAR:400+100*n+3*mob.Str,
      ASC_METEORASSAULT:200+120*n,ASC_BREAKER:150*n+mob.Str+mob.Int,
      NPC_FIREBREATH:100*n,NPC_DARKNESSBREATH:100*n,NPC_ACIDBREATH:100*n,NPC_ICEBREATH2:100*n,NPC_HELLJUDGEMENT2:100*n,
      NPC_VAMPIRE_GIFT:100+((n-1)%5+1)*100,NPC_DARKCROSS:100+35*n,CR_HOLYCROSS:100+35*n,
      WZ_FROSTNOVA:100+10*n,WZ_SIGHTRASHER:100+20*n,WZ_VERMILION:80+20*n,
      NPC_COMET:2500+(n+1-Math.max(1,Math.min(4,Math.floor((Math.max(Math.abs(game.player.x-x),Math.abs(game.player.y-y))+16)/64))))*500
    };
    const ratio=mvpLevelRatio(k,rates[k]??survivorMobRate(k,n,game.hp<game.stats.maxHp/2),mob.Level)/100;
    let damageForRoll;
    if(k==="NPC_DARKBREATH")damageForRoll=()=>game.hp*Math.floor(100/(2*(6-n)))/100;
    if(k==="NPC_EVILLAND")damageForRoll=()=>n>=7?666:100*n;
    if(cross)damageForRoll=matk=>{
      const atk=renewalMonsterAttackRoll(survivorEffectiveMonsterStats(game,enemy,mob),"weapon",ge());
      const d=survivorPlayerDefense(game);
      const damage=(atk+matk)*.5*(1+.4*n);
      return Math.max(1,(renewalDefenseDamage(damage,d,"weapon")??damage)-(d?.hardMdef??0)-(d?.softMdef??0));
    };
    strike(ratio,p.element==="Weapon"?"neutral":p.element.toLowerCase(),p.kind,{
      ignoreMdef:cross,hits:k==="KN_PIERCE"?2:Math.max(1,p.hits),area:p.area>0,alwaysHit:k==="NPC_CRITICALSLASH",
      drain:k==="NPC_VAMPIRE_GIFT"||k==="NPC_ENERGYDRAIN",damageForRoll
    });
  };
  const ground=k==="NPC_EVILLAND";
  const pulses=cross?3:k==="MG_FIREWALL"?n+4:ground?Math.ceil(p.duration/1000):1;
  const bands=mvpBands(k,p.area,pos.x-enemy.x,pos.y-enemy.y,p.length,
    (i,j)=>!game.walk||game.walk.lineClear(x,y,x+32*i,y+32*j));
  const pulse=()=>{
    if(!alive(game))return;
    if(bands)for(const band of bands)warn(x,y,radius,warning,null,hit,null,band);
    else warn(x,y,radius,warning,null,hit);
  };
  pulse();
  for(let i=1;i<pulses;i++)game.schedule(i*(cross?.3:ground?1:.02),pulse);
}
