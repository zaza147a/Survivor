// The source has negative hit counts for split totals, positive counts for repeated hits.
function survivorMvpExtra(game,enemy,row,pos,friend,warn,strike,alive,warning,schedulePulse){
  const {key:k,level:n,extra:p}=row;
  const info={...row,...p};
  if(["NPC_ATTRICHANGE","MG_SIGHT","BS_ADRENALINE","NPC_CHEAL"].includes(k)){
    game.schedule(warning/1000,()=>{
      if(!alive(game))return;
      if(k!=="NPC_CHEAL")return survivorMobResolve(game,enemy,info,enemy,pos,ge);
      const targets=new Set([enemy,...game.enemiesInRadius(enemy.x,enemy.y,p.area*32,true)]);
      for(const target of targets){
        const m=survivorOriginalMonster(target);
        if(!m||m.Race==="Undead"||m.Element==="Undead"||target.hp>=target.maxHp)continue;
        survivorMobResolve(game,enemy,{key:"AL_HEAL",level:10},target,pos,ge);
      }
    });
    return;
  }
  if(k==="NPC_WIDESIGHT"||k==="AM_POTIONPITCHER"||["NPC_CHANGEWATER","NPC_CHANGEWIND","NPC_CHANGEFIRE","NPC_CHANGEGROUND","NPC_CHANGEHOLY","NPC_CHANGETELEKINESIS"].includes(k)){
    game.schedule(warning/1000,()=>{
      if(!alive(game))return;
      if(k==="AM_POTIONPITCHER")survivorMobResolve(game,enemy,info,row.target==="self"?enemy:friend,pos,ge);
      else {
        survivorMobCue(game,k,enemy);
        if(k==="NPC_WIDESIGHT")enemy.mobsightWideUntil=game.time+p.duration/1000;
        else enemy.mobElement={element:p.element,level:1,until:game.time+p.duration/1000};
      }
    });
    return;
  }
  const cross=k==="CR_GRANDCROSS"||k==="NPC_GRANDDARKNESS";
  const {x,y}=p.self||cross||p.length||k==="WL_EARTHSTRAIN"?enemy:pos;
  const radius=Math.max(48,p.area*32);
  const element=p.element==="Random"?["neutral","water","earth","fire","wind","poison","holy","dark","ghost","undead"][Math.floor(ge()*10)]:p.element==="Weapon"?"neutral":p.element.toLowerCase();
  const hit=i=>{
    if(k==="NPC_MAGMA_ERUPTION"&&i>0)return strike(1,"fire","magic",{area:true,damageForRoll:()=>1000*n,ignoreMdef:true});
    if(k==="NPC_DARKBREATH"&&ge()>=.5)return;
    const mob=survivorOriginalMonster(enemy);
    const cells=Math.floor((Math.max(Math.abs(game.player.x-x),Math.abs(game.player.y-y))+16)/32);
    const rates={
      MO_BALKYOUNG:800,NPC_IGNITIONBREAK:500*n+(cells<2?500:cells<4?250:0),
      NPC_BLEEDING2:100,AC_DOUBLE:100+10*(n-1),AC_SHOWER:150+10*n,AM_ACIDTERROR:200*n,BA_MUSICALSTRIKE:110+40*n,DC_THROWARROW:110+40*n,
      CG_ARROWVULCAN:500+100*n,CR_ACIDDEMONSTRATION:Math.floor((200*n+mob.Int+(game.stats.ext?.renewalDerived?.vit??game.stats.vit??0))/2),
      CR_SHIELDBOOMERANG:80*n,HW_NAPALMVULCAN:70*n,KN_SPEARBOOMERANG:100+50*n,MG_SOULSTRIKE:100,
      MO_EXTREMITYFIST:Math.min(500000,800+10*mob.Sp),NPC_ARROWSTORM:n>4?2000:1000,NPC_DARKPIERCING:100,
      NPC_DRAGONBREATH:600+500*((n-1)%5+1),NPC_FATALMENACE:100,NPC_JACKFROST:500+100*n,NPC_MAGMA_ERUPTION:100,
      NPC_PHANTOMTHRUST:100,NPC_CLOUD_KILL:50*n,NPC_UNDEADATTACK:100*n,NPC_PSYCHIC_WAVE:500*n,NPC_RANDOMATTACK:100*n,NPC_RAYOFGENESIS:200*n,NPC_SPLASHATTACK:100,NPC_STORMGUST2:100+200*n,
      NPC_VENOMFOG:700+100*n,PA_PRESSURE:500+150*n,RG_BACKSTAP:300+40*n,RG_RAID:50+150*n,SN_SHARPSHOOTING:200+50*n,
      TF_POISON:100,WL_EARTHSTRAIN:1000+600*n,WL_TETRAVORTEX:800+400*n,WZ_EARTHSPIKE:200,HT_CLAYMORETRAP:100,
      AC_CHARGEARROW:150,AS_GRIMTOOTH:100+20*n,KN_BRANDISHSPEAR:400+100*n+3*mob.Str,
      ASC_METEORASSAULT:200+120*n,ASC_BREAKER:150*n+mob.Str+mob.Int,
      NPC_FIREBREATH:100*n,NPC_DARKNESSBREATH:100*n,NPC_ACIDBREATH:100*n,NPC_ICEBREATH2:100*n,NPC_HELLJUDGEMENT2:100*n,
      NPC_VAMPIRE_GIFT:100+((n-1)%5+1)*100,NPC_DARKCROSS:100+35*n,CR_HOLYCROSS:100+35*n,
      WZ_FROSTNOVA:100+10*n,WZ_SIGHTRASHER:100+20*n,WZ_VERMILION:80+20*n,
      NPC_COMET:2500+(n+1-Math.max(1,Math.min(4,Math.floor((Math.max(Math.abs(game.player.x-x),Math.abs(game.player.y-y))+16)/64))))*500
    };
    const ratio=mvpLevelRatio(k,rates[k]??survivorMobRate(k,n,game.hp<game.stats.maxHp/2),mob.Level)/100;
    let damageForRoll;
    if(k==="TF_POISON")damageForRoll=raw=>raw+15*n;
    if(k==="MO_EXTREMITYFIST")damageForRoll=raw=>raw*ratio+250+150*n;
    if(k==="HT_CLAYMORETRAP")damageForRoll=()=>Math.trunc(n*mob.Dex*(3+mob.Level/100)*(1+mob.Int/35)*(.9+ge()*.2));
    if(k==="NPC_DARKBREATH")damageForRoll=()=>game.hp*Math.floor(100/(2*(6-n)))/100;
    if(k==="NPC_EVILLAND")damageForRoll=()=>n>=7?666:100*n;
    if(cross)damageForRoll=matk=>{
      const atk=renewalMonsterAttackRoll(survivorEffectiveMonsterStats(game,enemy,mob),"weapon",ge());
      const d=survivorPlayerDefense(game);
      const damage=(atk+matk)*.5*(1+.4*n);
      return Math.max(1,(renewalDefenseDamage(damage,d,"weapon")??damage)-(d?.hardMdef??0)-(d?.softMdef??0));
    };
    strike(ratio,k==="WL_TETRAVORTEX"?["fire","wind","water","earth"][i]:element,p.kind,{
      weaponBasis:p.kind==="misc",
      ignoreMdef:cross,hits:k==="KN_PIERCE"?2:Math.max(1,p.hits),area:p.area>0,alwaysHit:k==="NPC_CRITICALSLASH",
      drain:k==="NPC_VAMPIRE_GIFT"||k==="NPC_ENERGYDRAIN",damageForRoll
    });
  };
  const ground=k==="NPC_EVILLAND";
  const [pulses,interval]={
    NPC_CLOUD_KILL:[mvpFieldPulses(p.duration,500),.5],NPC_MAGMA_ERUPTION:[6,.5],NPC_STORMGUST2:[10,.45],NPC_PSYCHIC_WAVE:[mvpFieldPulses(p.duration,500),.5],
    NPC_VENOMFOG:[3,1],WL_TETRAVORTEX:[4,.2]
  }[k]??(cross?[3,.3]:ground?[mvpFieldPulses(p.duration,1000),1]:k==="MG_FIREWALL"?[n+4,.02]:[1,0]);
  if(k==="MG_FIREWALL")survivorMobFieldFx(game,enemy,{x,y},survivorMobImpactFx[k],warning/1000+pulses*interval);
  // Earth Strain advances one 15-cell strip every 140 ms. Lock direction at cast.
  if(k==="WL_EARTHSTRAIN"){
    const dx=pos.x-x,dy=pos.y-y,horizontal=Math.abs(dx)>3*Math.abs(dy);
    for(let w=1;w<=n+4;w++){
      const band=horizontal?[0,1,15,w*Math.sign(dx)]:[w*(Math.sign(dy)||1),15,1];
      schedulePulse(.14*w,()=>{if(alive(game))warn(x,y,radius,warning,null,()=>hit(w),null,band)});
    }
    return;
  }
  const bands=mvpBands(k,p.area,pos.x-enemy.x,pos.y-enemy.y,p.length,
    (i,j)=>!game.walk||game.walk.lineClear(x,y,x+32*i,y+32*j));
  const pulse=i=>{
    if(!alive(game))return;
    const groundFx=k==="NPC_RAYOFGENESIS"?()=>survivorMobCue(game,k,{x,y}):
      k==="WZ_FROSTNOVA"||k==="NPC_STORMGUST2"?()=>survivorMobFrostPulse(game,enemy,k,x,y):null;
    if(bands)bands.forEach((band,index)=>warn(x,y,radius,warning,null,()=>hit(i),index===0?groundFx:null,band));
    else warn(x,y,radius,warning,null,()=>hit(i),groundFx);
  };
  pulse(0);
  for(let i=1;i<pulses;i++)schedulePulse(i*interval,()=>pulse(i));
}
