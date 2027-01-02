import depthGear from "./survivor-depth-gear.json" with {type:"json"};
import frontierGear from "./survivor-frontier.json" with {type:"json"};
import {ltGear} from "./survivor-tw-gacha.mjs";
import assert from "node:assert/strict";
import {learnJobSkill} from "./survivor-ro-job-progress.mjs";
export function verifyCapsuleGear(q){
  // Independent checkpoints from TW item descriptions, not generated from the effects switch.
  // Character level 250, six base stats at 120, refine +12 only on refinable slots.
  const expected={
    450135:"otherMatk=60 damageRates.matkRate=10",
    28513:"bonuses.aspdFlat=1 damageRates.matkRate=5 skillWeapons.cast=10",
    490482:"traitValues.SPL=3 affinityRates.magicAttackElement.all=10",
    18849:"otherMatk=124 jobBonus.dex=3",
    2980:"capsuleHp=500",
    480830:"equipAtk=90 traitValues.POW=12 damageRates.criticalDamage=25",
    480894:"equipAtk=160 traitValues.CON=12 damageRates.rangedDamage=32 damageRates.criticalDamage=25",
    480944:"equipAtk=160 traitValues.POW=12 damageRates.meleeDamage=32",
    460112:"otherMatk=90 skillWeapons.cast=15",
    460118:"equipAtk=90 damageRates.atkRate=5",
    490810:"skillWeapons.delay=5 traitValues.POW=8",
    2936:"jobBonus.vit=1",
    410254:"equipAtk=180 otherMatk=180",420236:"traits.patk=5 traits.smatk=5 affinityRates.resistRace.angel=3",
    420199:"skillWeapons.cast=8 skillWeapons.delay=5 castHeal.fixedMs=100",19181:"skillWeapons.delay=5",
    410235:"bonuses.hit=20 affinityRates.damageRace.all=10 affinityRates.damageRace.dragon=6",
    420194:"bonuses.flee=20 affinityRates.damageElement.all=16 affinityRates.damageElement.wind=6",
    410215:"traitValues.POW=16 damageRates.meleeDamage=8",410213:"traitValues.CON=16 damageRates.rangedDamage=8",
    410216:"traitValues.SPL=16 affinityRates.magicDamageRace.all=8",
    450175:"equipAtk=80 otherMatk=80 damageRates.atkRate=8 defensePenetration.defRace.brute=30",
    480076:"damageRates.criticalDamage=15 bonuses.critical=18 damageRates.rangedDamage=6 skillWeapons.delay=9",
    22202:"equipAtk=50 otherMatk=60 bonuses.aspdFlat=1 castHeal.fixedMs=500 damageRates.criticalDamage=30",
    490030:"jobBonus.str=1",490097:"jobBonus.luk=2",420106:"skillWeapons.delay=3",
    450355:"otherMatk=250 traitValues.SPL=4 affinityRates.magicDamageSize.large=25",
    450356:"equipAtk=250 traitValues.POW=4 affinityRates.damageSize.medium=25",
    450537:"damageRates.hitDamage=12 capsulePerfectHit=5 equipAtk=120 bonuses.critical=5 damageRates.criticalDamage=25 traitValues.CRT=4",
    460132:"bonuses.aspdRate=5 skillWeapons.delay=5 damageRates.meleeDamage=8",
    460077:"bonuses.aspdFlat=2 affinityRates.physicalResistSize.all=6 damageRates.rangedDamage=7",
    460114:"equipAtk=60 damageRates.atkRate=12 affinityRates.physicalResistSize.all=8",
    460030:"jobBonus.str=16 jobBonus.int=21 hpRate=1.2 affinityRates.resistElement.neutral=15",
    480341:"equipAtk=60 traitValues.POW=15 affinityRates.damageSize.medium=20",
    480737:"equipAtk=60 damageRates.hitDamage=16 capsulePerfectHit=23",
    480269:"equipAtk=60 affinityRates.damageRace.dragon=24 damageRates.meleeDamage=10",
    480270:"otherMatk=60 affinityRates.magicDamageRace.demihuman=24 affinityRates.magicAttackElement.ghost=10",
    480601:"affinityRates.magicAttackElement.undead=9 affinityRates.magicAttackElement.poison=9",
    480175:"otherMatk=48 bonuses.aspdRate=10 affinityRates.magicAttackElement.all=8",
    480276:"affinityRates.magicAttackElement.earth=9 affinityRates.magicDamageSize.all=10",
    480306:"jobBonus.str=11 equipAtk=37 damageRates.atkRate=14 skillWeapons.cast=5",
    480242:"affinityRates.magicAttackElement.wind=9 affinityRates.magicDamageSize.all=10",
    480480:"damageRates.meleeDamage=12 damageRates.criticalDamage=12 bonuses.critical=18",
    480070:"jobBonus.vit=3 affinityRates.resistClass.normal=9",480149:"capsulePerfectHit=23 damageRates.meleeDamage=16 damageRates.rangedDamage=16",
    480452:"damageRates.rangedDamage=12 damageRates.criticalDamage=12 bonuses.critical=18",
    480154:"affinityRates.magicAttackElement.dark=9 skillWeapons.delay=12",
    480153:"capsulePerfectHit=3 bonuses.critical=8 bonuses.hit=12 bonuses.flee=12 damageRates.meleeDamage=6",
    480088:"affinityRates.magicAttackElement.holy=9 affinityRates.magicAttackElement.neutral=9",
    470291:"traitValues.POW=8 traitValues.SPL=8 traitValues.CON=8 castHeal.fixedMs=700",
    470290:"defensePenetration.mdefRace.all=25 affinityRates.damageSize.all=16 castHeal.fixedMs=500",
    470120:"jobBonus.str=12 hpRate=1.08 damageRates.atkRate=7 castHeal.fixedMs=500",
    470440:"damageRates.meleeDamage=10 damageRates.rangedDamage=10",
    22071:"skillWeapons.delay=8",
    470086:"otherMatk=30",
    470098:"jobBonus.dex=18 damageRates.rangedDamage=7 skillWeapons.skills.WM_SEVERE_RAINSTORM=40",
    470187:"equipAtk=60 affinityRates.damageRace.demon=16 damageRates.rangedDamage=10",
    470127:"damageRates.atkRate=11 damageRates.rangedResistance=5 affinityRates.resistElement.water=10",
    22167:"jobBonus.str=1 hpRate=1.07 bonuses.critical=7 bonuses.perfectFlee=1 castHeal.fixedMs=500",
    15367:"hpRate=1",470129:"capsuleHp=1500 damageRates.matkRate=8 traits.smatk=4",
    22222:"affinityRates.damageRace.demon=10 affinityRates.magicDamageRace.undead=10",
    470095:"otherMatk=30 affinityRates.magicDamageRace.angel=16 castHeal.fixedMs=500",
    32243:"skillWeapons.cast=20 bonuses.aspdFlat=1",420087:"castHeal.fixedMs=200",
    19393:"skillWeapons.cast=5 affinityRates.magicAttackElement.fire=20",
    490704:"damageRates.matkRate=10 affinityRates.magicAttackElement.all=10 skillWeapons.delay=5",
    490804:"damageRates.meleeDamage=15 affinityRates.magicAttackElement.all=15 skillWeapons.delay=8",
    490669:"damageRates.rangedDamage=15 skillWeapons.delay=5",491101:"damageRates.hitDamage=10 damageRates.meleeDamage=10 damageRates.criticalDamage=15",
    28502:"damageRates.criticalDamage=0",2202:"damageRates.criticalDamage=0",
    400710:"capsulePerfectHit=15 traitValues.POW=5 traitValues.CON=5 bonuses.hit=48 damageRates.rangedDamage=28",
    400401:"otherMatk=120 affinityRates.magicDamageElement.all=15 affinityRates.magicDamageRace.all=15"
  };
  const make=()=>{
    const c=q.survivorPreviewCharacter("knight");
    Object.assign(c,{level:250,stats:{str:120,agi:120,vit:120,int:120,dex:120,luk:120},equipped:{},inventory:[]});
    return c;
  };
  function wear(c,itemId,refine,cards=[]){
    const def=q.Ae[itemId],slot=q.ua.find(x=>x.gear===def.slot&&!c.equipped[x.id]&&q.capsuleSlotAllowed(def,x.id));
    assert.ok(slot,String(itemId));
    const uid="fixture-"+itemId;
    c.inventory.push({uid,itemId,owner:c.id,refine,cards,quality:0});
    c.equipped[slot.id]=uid;
  }
  {
    function inspect(id,base){
      const c=make();
      for(const k of Object.keys(c.stats))c.stats[k]=1;
      Object.assign(c.stats,base);
      if(id)wear(c,id,id===22202?20:0);
      const stats=q.K5(c),ctx=stats.ext.renewalLoadout;
      const rows=new Map(q.survivorStatusRows(stats)),preview=new Map(q.zA(stats));
      for(const [label,n] of [["近戰 ATK",stats.atk],["遠程 ATK",stats.atkRanged],["基礎魔攻",stats.matk]]){
        assert.equal(rows.get(label),Math.round(n),id+" "+label);
        assert.equal(preview.get(label),String(Math.round(n)));
      }
      const hit=q.survivorTaiwanBasicDamage({stats,time:0},{def:{id:"poring"}},{src:"atk_sword"},{critical:false,profile:{multiplier:1}});
      return {ctx,hit,stats};
    }
    const below=inspect(22202,{str:107}),at=inspect(22202,{str:108});
    assert.equal(below.ctx.equipAtk,0);
    assert.equal(at.ctx.equipAtk,50);
    assert.equal(at.hit-below.hit,52);
    for(const n of [107,108]){
      const {ctx}=inspect(22202,{agi:n,vit:n,int:n,dex:n,luk:n});
      assert.deepEqual([ctx.bonuses.aspdFlat,ctx.hpRate,ctx.otherMatk,ctx.castHeal.fixedMs??0,ctx.damageRates.rangedDamage,ctx.damageRates.criticalDamage],
        n===108?[1,1.08,60,500,5,30]:[0,1,0,0,0,0]);
    }
    for(const [key,a,m] of [["str",5,0],["agi",3,0],["vit",2,2],["int",0,5],["dex",2,2],["luk",0,3]]){
      for(const n of [7,8,108,112]){
        const base={[key]:n},{ctx,hit,stats}=inspect(410254,base),steps=Math.floor(n/8);
        const naked=inspect(0,base);
        assert.equal(stats.atk-naked.stats.atk,a*steps);
        assert.equal(stats.atkRanged-naked.stats.atkRanged,a*steps);
        assert.equal(stats.matk-naked.stats.matk,m*steps);
        assert.equal(ctx.equipAtk,a*steps);
        assert.equal(ctx.otherMatk,m*steps);
        assert.equal(hit-naked.hit,a*steps);
      }
    }
  }
  {
    const c=make();
    wear(c,490818,12,[4372]);
    c.inventory[0].equipmentGrade="A";
    const load=q.K5(c).ext.renewalLoadout;
    assert.equal(load.capsuleProcs.votum,true);
    assert.equal(load.capsuleProcs.argutus,true);
    assert.equal(load.castHeal.receivedHeal,30);
    assert.equal(load.capsuleAtk,100);
    assert.equal(load.affinityRates.damageElement.all,40);
    assert.equal(load.traits.res>=24,true);
    c.equipped={};
    assert.ok(!q.K5(c).ext.renewalLoadout.capsuleProcs?.votum);
  }
  {
    const c=q.survivorPreviewCharacter("rogue");
    Object.assign(c,{level:265,upperJob:"abyss_chaser",advanced:true,rebirthJob:"rogue",rebirths:1,jobLevel:60,priorJobLevel:70,equipped:{},inventory:[]});
    wear(c,510051,12,[null,null]);
    c.inventory[0].equipmentGrade="B";
    assert.ok(q.Ao(c,q.Ae[510051]));
    assert.ok(!q.Ao({...c,upperJob:"shadow_chaser"},q.Ae[510051]));
    const load=q.K5(c).ext.renewalLoadout;
    assert.equal(load.skillWeapons.skills.ABC_ABYSS_SQUARE,52);
    assert.equal(load.skillWeapons.skills.ABC_FROM_THE_ABYSS,40);
    assert.equal(load.affinityRates.magicAttackElement.all,9);
    assert.ok(load.bonuses.aspdRate>=21);
    console.log("CLOCK_DAGGER_OK");
  }
  for(const [itemId,cid,key] of [[400723,300585,"DK_HACKANDSLASHER"],[400724,300593,"AG_ALL_BLOOM"]]){
    const c=make();
    assert.ok(q.Ao(c,q.Ae[itemId]));
    wear(c,itemId,12,[null]);
    Object.assign(c.inventory[0],{equipmentGrade:"A",enchantments:[4704,313417,itemId===400723?313426:313427]});
    wear(c,1102,8,[cid]);
    const x=q.K5(c).ext.renewalLoadout;
    assert.ok(x.complete);
    assert.equal(x.skillWeapons.skills[key],32);
    assert.equal(x[itemId===400723?"shadowResPierce":"shadowMresPierce"],10);
    assert.ok(x.capsuleProcs[itemId===400723?"arbiter":"bailiff"]);
  }
  {
    const c=make();
    assert.ok(q.Ao(c,q.Ae[490452]));
    wear(c,490452,0,[27322]);wear(c,491101,0,[27323]);wear(c,420236,0);
    c.inventory[0].enchantments=[4700,310692,313058];
    const ctx=q.K5(c).ext.renewalLoadout;
    assert.ok(ctx.complete);
    for(const key of ["damage","magicDamage"]){
      assert.equal(ctx.affinityRates[key+"Race"].all,15);
      assert.equal(ctx.affinityRates[key+"Size"].all,15);
      assert.equal(ctx.affinityRates[key+"Class"].all,33);
    }
    assert.equal(ctx.capsuleAtk,100);
    assert.equal(ctx.capsuleMatk,100);
    c.inventory[0].enchantments[2]=313056;
    const heart=q.K5(c).ext.renewalLoadout;
    assert.equal(heart.traitValues.POW-ctx.traitValues.POW,10);
    assert.equal(heart.traitValues.CON-ctx.traitValues.CON,10);
    assert.equal(heart.affinityRates.resistElement.fire,-5);
    console.log("MOROCC_RING_OK");
  }
  {
    for(const id of [2541,480115,490103,490189,490467,490468]){
      const c=make();
      assert.ok(q.Ao(c,q.Ae[id]),String(id));
      wear(c,id,0);
      const load=q.K5(c).ext.renewalLoadout;
      assert.ok(load.complete,String(id));
      if(id===2541)assert.equal(load.affinityRates.physicalResistElement.all,30);
      if(id===480115)for(const k of ["resistElement","damageSize","magicDamageSize"])assert.equal(load.affinityRates[k].all,30);
      if(id===490103)assert.ok(c.equipped.acc2);
      if(id===490189||id===490468)assert.ok(c.equipped.acc1);
      if(id===490467)assert.ok(q.capsuleSlotAllowed(q.Ae[id],"acc1")&&q.capsuleSlotAllowed(q.Ae[id],"acc2"));
    }
    const novice=q.survivorPreviewCharacter("super_novice");
    Object.assign(novice,{level:150,upperJob:null,equipped:{},inventory:[]});
    wear(novice,490189,0);
    assert.equal(q.survivorEquipmentGrantedRanks(novice,null,false,()=>true).energy_coat,1);
    console.log("GARNET_ASPRIKA_OK");
  }
  assert.equal(q.baseGear.length,75);
  assert.equal(Object.keys(expected).length,75);
  assert.deepEqual(Object.keys(q.capsuleNotes).map(Number).sort(),[...Array.from(q.baseGear,x=>x.id),...ltGear.map(x=>x.id),...frontierGear.map(x=>x.id),...depthGear.map(x=>x.id),420323].sort());
  {
    const c=q.survivorPreviewCharacter("rogue");
    Object.assign(c,{level:265,jobLevel:60,upperJob:"abyss_chaser",priorJobLevel:70,advanced:true,rebirths:1,rebirthJob:"rogue",highProgress:{thief:{level:50,skills:{}},rogue:{level:70,skills:{}}},inventory:[],equipped:{}});
    for(const [id,n] of [[400980,1],[510192,2],[420323,0]]){
      assert.ok(!q.baseGear.some(r=>r.id===id));
      assert.equal(q.Ae[id].cardSlots,n);
      assert.ok(!q.Ao(make(),q.Ae[id]));
      assert.ok(q.Ao(c,q.Ae[id]),"chaser "+id);
      wear(c,id,n?12:0,Array(n).fill(null));
      if(n)c.inventory.at(-1).equipmentGrade="A";
    }
    const x=q.K5(c).ext.renewalLoadout;
    assert.ok(x.complete);
    assert.equal(x.weaponType,"Dagger");
    assert.equal(x.skillWeapons.skills.ABC_FROM_THE_ABYSS,75);
    assert.equal(x.skillWeapons.skills.ABC_ABYSS_FLAME,50);
    assert.equal(x.skillWeapons.skills.ABC_ABYSS_SQUARE,35);
    assert.equal(x.affinityRates.magicAttackElement.neutral,70);
  }
  assert.match(q.capsuleNotes[460114],/封印烏龜將軍.*不祥烏龜將軍卡片另給全種族抗性/);
  assert.match(q.capsuleNotes[480242],/風元素領域 Lv.3/);
  assert.match(q.capsuleNotes[450537],/命中物理傷害 \+12%/);
  assert.doesNotMatch(q.capsuleNotes[460030],/霸體/);
  assert.doesNotMatch(q.capsuleNotes[420194],/未開放/);
  let checked=0;
  for(const {id,sockets} of q.baseGear){
    const def=q.Ae[id];
    assert.equal(def.cardSlots,sockets,String(id));
    const c=make();
    const restricted={480830:"ninja",480944:"star_gladiator",460118:"super_novice"}[id];
    assert.equal(q.Ao(c,def),!restricted&&id!==22222,"knight restrictions "+id);
    if(restricted){c.job=restricted;assert.ok(q.Ao(c,def),id+" class access")}
    const canRefine=["shoes","head_top","garment","armor","shield"].includes(def.slot);
    wear(c,id,canRefine?12:0,Array(sockets).fill(null));
    const stats=q.K5(c),ctx=stats.ext.renewalLoadout;
    assert.ok(ctx.complete&&ctx.equipmentIds.includes(id),String(id));
    const panel=new Map(q.survivorStatusRows(stats));
    for(const [label,value] of [["近戰 ATK",stats.atk],["遠程 ATK",stats.atkRanged],["基礎魔攻",stats.matk]]){
      assert.equal(panel.get(label),Math.round(value),id+" "+label);
    }
    for(const item of expected[id].split(" ")){
      const [key,value]=item.split("=");
      const actual=key.split(".").reduce((o,k)=>o?.[k],ctx);
      assert.equal(actual,Number(value),id+" "+key+" got "+actual);
      checked++;
    }
    for(const rank of canRefine?[0,1,2,3,4,5,6,7,8,9,10,11,12,13,14,15,16,17,18,19,20]:[0]){
      c.inventory[0].refine=rank;
      const stats=q.K5(c);
      for(const k of ["str","agi","vit","dex","luk","int","maxHp"])assert.ok(Number.isFinite(stats[k]),id+" "+rank+" "+k);
    }
  }
  for(const [i,key] of ["str","vit","dex","atkRate","int","matkRate"].entries()){
    const c=make();
    wear(c,470291,13,[null]);c.inventory.at(-1).equipmentGrade="A";
    wear(c,450299,0,[null]);c.inventory.at(-1).enchantments=[null,null,310676+3*i];
    const g={time:1,recomputeStats(){this.stats=q.K5(c);q.capsuleProcStats(this,this.stats,q.traitBonuses)}};
    g.recomputeStats();
    const value=()=>key.endsWith("Rate")?g.stats.ext.renewalLoadout.damageRates[key]:g.stats[key];
    const prior=value();
    q.capsuleOnHit(g,{survivorAttackKind:i<4?"weapon":"magic"},100,()=>.029);
    assert.equal(value()-prior,[120,150,200,25,150,35][i],"Dawn "+key);
    g.time=11;q.capsuleExpire(g);
    assert.equal(value(),prior);
  }
  console.log("DAWN_CLUSTERS_OK");
  const scarf=make();
  wear(scarf,28502,0);wear(scarf,2202,0);
  assert.equal(q.K5(scarf).ext.renewalLoadout.damageRates.criticalDamage,30);
  {
    const caster=make();
    wear(caster,32243,0);wear(caster,480175,11);
    const stats=q.K5(caster);
    const enemy={def:{id:"poring"},x:30,y:0,hp:100000};
    const queue=[],hits=[];
    const game={time:1,stats,player:{x:0,y:0},basicAttack:"atk_sword",loadout:{},fxRoom:()=>false,
      skillLevel:()=>0,damageMultiplier:()=>1,enemies:[enemy],enemiesInRadius:()=>[enemy],
      damageEnemy:(e,n,h)=>{
        assert.ok(n>0);
        assert.equal(h.survivorEquipmentProc,true,h.src);
        hits.push(h.src);
        q.survivorEquipmentAutocast(game,e,h,n,()=>0);
      },schedule:(t,f)=>queue.push(f)};
    q.survivorEquipmentAutocast(game,enemy,{src:game.basicAttack,survivorCritical:false},10,()=>0);
    assert.equal(queue.length,5);
    for(let i=0;i<100&&queue.length;i++)queue.shift()();
    assert.equal(queue.length,0);
    // Heaven's Drive combines five visual hits in one damage event.
    for(const [id,count] of Object.entries({firebolt:3,coldbolt:3,lightning:3,thunderstorm:5,heavens_drive:1})){
      assert.equal(hits.filter(x=>x===id).length,count,id);
    }
  }
  console.log("Built capsule checks",q.baseGear.length,checked);
  const target={def:{id:"poring"},x:0,y:0};
  const cast=(c,klass)=>{
   const stats=q.K5(c),ctx=stats.ext.renewalLoadout;
   if(klass)ctx.affinityRates.magicDamageClass=klass;
   return q.survivorTaiwanMagicDamage({stats,time:0,damageMultiplier:()=>1},target,{src:"firebolt",element:"fire",survivorAttackKind:"magic",survivorTaiwanRatio:1});
  };
  const magic=make();wear(magic,420087,0);wear(magic,19393,0);
  assert.equal(cast(magic),420);assert.equal(cast(magic,{normal:6}),420);
  assert.equal(cast(magic,{boss:6}),396);assert.equal(cast(magic,{}),396);
  for(const [id,rate] of [[460077,6],[460114,8],[22167,15]]){
    const c=make();wear(c,id,12);
    const game={stats:q.K5(c),time:0};
    const rates=game.stats.ext.renewalLoadout.affinityRates;
    rates.resistSize={all:5};
    const mob={Size:"Medium"};
    const split={element:"fire"};
    assert.equal(q.survivorIncomingPhysicalSplit(game,mob,{statusAtk:100},200,200,split),195-rate);
    assert.equal(split.applied,true);
    // Poring is medium. A magical hit retains only the 5% general resistance.
    assert.equal(q.survivorIncomingAffinity(game,target,"fire",true),1-(5+rate)/100);
    assert.equal(q.survivorIncomingAffinity(game,target,"fire",false),.95);
    assert.deepEqual(rates.resistSize,{all:5});
  }
  for(const refine of [14,15]){
    const ctxFor=(id,card,shield=false)=>{
      const c=make();wear(c,id,refine,[card]);
      if(shield)wear(c,460114,0,[null]);
      return q.K5(c).ext.renewalLoadout;
    };
    const bossGuard=ctxFor(460114,300204),bare=ctxFor(460114,null);
    const incoming=(ctx,kind)=>q.survivorIncomingAffinity({stats:{ext:{renewalLoadout:ctx}},time:0},
      {def:{id:"amon_ra"}},"fire",kind==="weapon",kind==="magic");
    assert.equal(incoming(bossGuard,"magic"),incoming(bare,"magic"));
    assert.ok(Math.abs(incoming(bossGuard,"weapon")/incoming(bare,"weapon")-(refine===15?.65:.75))<1e-8);
    const kiel=ctxFor(400710,4480);
    assert.equal(kiel.skillWeapons.delay-ctxFor(400710,null).skillWeapons.delay,refine===15?20:15);
    const base=ctxFor(1202,null),turtle=ctxFor(1202,4494,true);
    assert.equal(turtle.damageRates.atkRate,base.damageRates.atkRate);
    assert.equal(turtle.affinityRates.damageClass.all,20+(refine===15?15:10));
    assert.equal(turtle.traitValues.POW-base.traitValues.POW,4);
    assert.ok(turtle.equipmentSkills.autocasts.some(r=>r.skill==="SM_MAGNUM"&&r.level===10&&r.rate===15));
    const sword=ctxFor(1202,27210);
    assert.equal(sword.sealedThanatos,true);
    for(const key of ["def","flee"])assert.equal(sword.bonuses[key]-base.bonuses[key],refine===15?-40:-60,key);
  }
  {
    const c=make();wear(c,700008,15,[4494]);
    const stats=q.K5(c);
    const enemy={def:{id:"poring"},x:24,y:0,hp:100000,hiddenUntil:0};
    const queue=[],hits=[];
    const game={time:1,stats,player:{x:0,y:0},basicAttack:"atk_sword",loadout:{},fxRoom:()=>false,
      skillLevel:()=>0,damageMultiplier:()=>1,enemies:[enemy],enemiesInRadius:()=>[enemy],
      damageEnemy:(e,n,h)=>{assert.ok(n>0);hits.push(h.src);q.survivorEquipmentAutocast(game,e,h,n,()=>0)},
      schedule:(t,f)=>queue.push(f)};
    const hit={src:game.basicAttack,survivorCritical:false};
    q.survivorEquipmentAutocast(game,enemy,hit,10,()=>.015);
    assert.equal(queue.length,0);
    q.survivorEquipmentAutocast(game,enemy,hit,10,()=>.01499);
    assert.equal(queue.length,1);
    for(let i=0;i<20&&queue.length;i++)queue.shift()();
    assert.deepEqual(hits,["magnum"]);
    assert.equal(game.survivorFireEnd,11);
  }
  for(const {id,name,active} of q.sealedPool){
    assert.equal(!!q.Zt[id],active,"sealed eligibility "+id);
    if(active)assert.ok(q.survivorOriginalCards[id].Script,name);
  }
  for(const refine of [0,14,15,20]){
    const c=make();wear(c,2347,refine,[300200]);
    const stats=q.K5(c),ctx=stats.ext.renewalLoadout;
    assert.equal(ctx.affinityRates.magicAttackElement.water,10+2*refine+(refine>=15?10:0));
    assert.deepEqual(ctx.cardSpecial.hurtSkills,[["ro_wz_waterball",3,10,300200]]);
    const queue=[];
    const g={stats,hp:1000,time:0,player:{x:0,y:0},schedule:(t,fn)=>queue.push(fn)};
    q.survivorCardOnHurt(g,{},100,false,false,false,"magic",()=>0);
    q.survivorCardOnHurt(g,{},100,false,true,false,"weapon",()=>.01);
    assert.equal(queue.length,0);
    q.survivorCardOnHurt(g,{},100,false,true,false,"weapon",()=>.00999);
    assert.equal(queue.length,1);
    let balls=0;
    g.fxRoom=()=>false;
    g.damageEnemy=(enemy,n,h)=>{assert.equal(h.src,"ro_wz_waterball");assert.ok(n>0);balls++};
    for(let i=0;i<20&&queue.length;i++)queue.shift()();
    assert.equal(balls,9);
  }
  for(const [ids,pow,rate] of [[[4305],7,30],[[4494],4,20],[[4305,4494],11,50],[[4305,4494,4305,4494],11,50]]){
    const c=make();wear(c,460114,0,[null]);wear(c,1102,0,[null,null,null,null]);
    const before=q.K5(c).ext.renewalLoadout;
    ids.forEach((id,i)=>c.inventory[1].cards[i]=id);
    const after=q.K5(c).ext.renewalLoadout;
    assert.equal(after.traitValues.POW-before.traitValues.POW,pow);
    assert.equal(after.affinityRates.damageClass.all,rate+10*ids.filter(id=>id===4494).length);
  }
  console.log("SEALED_EFFECTS_OK");
  for(const [id,size] of [[4207,"small"],[4254,"medium"],[4250,"large"]]){
    const c=make();wear(c,460077,0,[id]);
    const r=q.K5(c).ext.renewalLoadout.affinityRates;
    assert.equal(r.resistSize[size],25);
    for(const k of ["small","medium","large"]){
      assert.equal(r.damageSize[k]??0,k===size?0:20);
      assert.equal(r.magicDamageSize[k]??0,k===size?0:20);
    }
    assert.equal(q.survivorAlbumKind(id),"normal");
  }
  const stone=make();wear(stone,490704,0,[4577]);
  const elvira=q.K5(stone).ext.renewalLoadout;
  assert.equal(elvira.affinityRates.magicAttackElement.wind,20);
  assert.equal(elvira.affinityRates.magicAttackElement.ghost,20);
  assert.equal(elvira.affinityRates.magicDamageClass.all,15);
  assert.equal(q.survivorAlbumKind(4577),"normal");
  console.log("FOUR_CARD_SETS_OK");
  function combination(...items){
    const c=make();
    for(const [id,rank,card] of items)wear(c,id,rank,card?[card]:[]);
    return q.K5(c).ext.renewalLoadout;
  }
  {
    const stone=combination([490704,0]),fairy=combination([490704,0,27161]);
    assert.equal(fairy.traitValues.SPL-stone.traitValues.SPL,5);
    assert.equal(fairy.traits.matk-stone.traits.matk,25);
    assert.equal(fairy.affinityRates.magicDamageClass.all,15);
    for(const element of ["fire","earth"])
      assert.equal(fairy.affinityRates.magicAttackElement[element]- (stone.affinityRates.magicAttackElement[element]??0),20);
    console.log("FOREST_FAIRY_OK");
    const dwigh=combination([490704,0,27262]);
    assert.equal(dwigh.traitValues.SPL-stone.traitValues.SPL,5);
    assert.equal(dwigh.affinityRates.magicDamageClass.all,15);
    for(const element of ["neutral","dark"])
      assert.equal(dwigh.affinityRates.magicAttackElement[element]-(stone.affinityRates.magicAttackElement[element]??0),20);
    const load=(a,b,c)=>{
      const ch=make();
      wear(ch,490704,0,[a]);wear(ch,490669,0,[b]);wear(ch,480554,0,[c]);
      return [ch,q.K5(ch).ext.renewalLoadout];
    };
    const [,base]=load(null,null,null);
    for(const [a,b,c,spl,rate] of [[27161,4577,null,10,30],[27161,4577,27381,20,60],[4577,27161,27381,20,60],[4577,4577,27381,15,45]]){
      const [ch,ctx]=load(a,b,c);
      assert.equal(ctx.traitValues.SPL-base.traitValues.SPL,spl);
      assert.equal(ctx.traits.matk-base.traits.matk,5*spl);
      assert.equal(ctx.affinityRates.magicDamageClass.all,rate);
      assert.equal(ctx.defensePenetration.mdefClass?.all??0,c?30:0);
      assert.equal(ctx.affinityRates.magicDamageElement?.all??0,c?20:0);
      assert.equal(cast(ch),cast(ch,{all:rate}));
      assert.ok(cast(ch)>cast(ch,{}));
    }
    console.log("STONE_COMBOS_OK");
  }
  {
    const stone=combination([490704,0],[480554,0,27381]);
    assert.equal(stone.affinityRates.magicAttackElement.holy,100);
    assert.equal(stone.affinityRates.magicDamageClass.all,30);
    assert.equal(stone.affinityRates.resistElement.all??0,0);
    assert.equal(stone.affinityRates.magicDamageElement.all,20);
    const cape=combination([420236,0],[470086,0,27321]);
    assert.equal(cape.affinityRates.damageRace.all,40);
    assert.equal(cape.hpRate,1);
    const shoes=combination([470341,13],[450355,0,4456]);
    assert.equal(shoes.affinityRates.magicDamageClass.all,70);
    assert.equal(shoes.capsuleProcs.prayer,true);
    for(const [cid,n] of [[4601,5],[4602,10]]){
      const pair=combination([450355,0,cid],[470086,0,27383]);
      assert.equal(pair.affinityRates.damageRace.all,n);
      assert.equal(pair.cardSpecial.amdaraisPeriod,cid===4601?4:6);
    }
    const tan=combination([450355,13,300533]),blank=combination([450355,13]);
    assert.equal(tan.traits.patk-blank.traits.patk,13);
    assert.equal(tan.damageRates.atkRate-(blank.damageRates.atkRate??0),13);
    const captain=combination([510192,0,300532]),dagger=combination([510192,0]);
    assert.equal(captain.affinityRates.damageClass.boss-(dagger.affinityRates.damageClass?.boss??0),30);
    console.log("EP21_CARD_PAIRS_OK");
  }
  const ominous=combination([460114,0,27119]);
  assert.equal(ominous.affinityRates.resistRace.all,30);
  assert.equal(ominous.affinityRates.resistSize.all,25);
  const bee=combination([480452,0],[490704,0,4145]);
  assert.equal(bee.affinityRates.damageClass.boss,20);
  assert.equal(bee.affinityRates.resistElement.undead,50);
  assert.equal(bee.affinityRates.resistElement.ghost,-30);
  assert.equal(bee.affinityRates.damageClass.all??0,0);
  assert.equal(bee.affinityRates.resistRace?.undead??0,0);
  for(const [r,hp] of [[9,1],[10,1.25],[14,1.81],[20,1.81]])assert.equal(combination([15367,r,4363]).hpRate,hp);
  const jenny=combination([490704,0,300294],[480601,0]);
  assert.equal(jenny.affinityRates.magicDamageRace.all,15);
  assert.equal(jenny.affinityRates.magicDamageClass.all,15);
  assert.equal(jenny.affinityRates.magicAttackElement.poison,20);
  const witch=combination([490704,0],[480601,0,300145]);
  assert.equal(witch.affinityRates.magicDamageClass.all,30);
  assert.equal(witch.defensePenetration.mdefClass.all,30);
  for(const id of [300447,300449,300366,300368,300467,300468]){
    const ctx=q.capsuleCardSide(id)==="acc1"?combination([491101,0],[490097,0,id]):combination([491101,0,id]);
    assert.equal(ctx.affinityRates.damageClass.all,15,String(id));
    assert.equal(ctx.traitValues.POW,5);
    if(id===300366||id===300368)assert.equal(ctx.traits.crate,2);
  }
  {
    const wolves=combination([490097,0,300220],[491101,0,300223],[480554,0]);
    const plain=combination([490097,0],[491101,0],[480554,0]);
    for(const key of ["POW","CON","CRT"])assert.equal(wolves.traitValues[key]-plain.traitValues[key],10);
    assert.equal(wolves.affinityRates.damageClass.all-(plain.affinityRates.damageClass?.all??0),30);
    assert.equal(wolves.affinityRates.damageElement?.all??0,0);
    assert.equal(wolves.bonuses.critical??0,0);
    for(const card of [300473,300474]){
      const high=combination([490097,0,300220],[491101,0,300223],[480554,0,card]);
      assert.equal(high.affinityRates.damageElement.all,20);
      assert.equal(high.affinityRates.damageClass.all,60);
      assert.equal(high.bonuses.critical,30);
    }
  }
  for(const id of [300473,300474]){
    const ctx=combination([491101,0],[480601,12,id]);
    assert.equal(ctx.affinityRates.damageClass.all,30);
    assert.equal(ctx.damageRates[id===300473?"rangedDamage":"meleeDamage"],60);
    assert.equal(ctx.bonuses.critical,30);
    assert.equal(ctx.defensePenetration.defClass.all,30);
  }
  for(const [items,cri] of [
    [[],39.5],[[[480452,12]],57.5],[[[480076,12]],57.5],
    [[[480601,12,300473]],9.5],[[[491101,0],[480601,12,300473]],69.5],
    [[[491101,0,300366]],45.5]
  ]){
    const c=make();
    for(const [id,rank,card] of items)wear(c,id,rank,card?[card]:[]);
    const stats=q.K5(c);
    assert.equal(new Map(q.survivorStatusRows(stats)).get("CRI"),cri);
    const chance=q.survivorCriticalChance({stats,time:0,buffValue:()=>0},null,{src:"atk_sword"},null,"basic");
    assert.equal(chance,Math.round(cri*100)/10000);
  }
  console.log("FIELD_CARD_COMBINATIONS_OK");
  const isolated=make();
  wear(isolated,400710,12,[null]);
  function visibleStats(){
    const stats=q.K5(isolated);
    const {cardIds,resolvedCards,...effects}=stats.ext.renewalLoadout;
    return {effects,hp:stats.maxHp,atk:stats.atk,matk:stats.matk,def:stats.def};
  }
  const empty=visibleStats();
  isolated.inventory[0].cards=[4112];
  assert.deepEqual(visibleStats(),empty,"Marduk must not grant standalone immunity");
  wear(isolated,410254,0,[null]);
  for(const [top,mid,delay,rate] of [[4112,null,8,12],[4112,4112,8,12],[4112,4148,23,37],[4148,4112,23,37],[null,4112,8,12]]){
    isolated.inventory[0].cards=[top];
    isolated.inventory[1].cards=[mid];
    const active=visibleStats().effects;
    assert.equal(active.skillWeapons.delay-empty.effects.skillWeapons.delay,delay);
    assert.equal(active.affinityRates.damageElement.all,rate);
    assert.equal(active.affinityRates.magicDamageElement.all,rate);
    assert.equal(Boolean(active.cardSpecial.intravision),[top,mid].includes(4148));
  }
  delete isolated.equipped.head_mid;
  isolated.inventory.pop();
  isolated.inventory[0].cards=[4148];
  assert.deepEqual(visibleStats(),empty,"Pharaoh by itself must not change stats");
  wear(isolated,410254,0,[null]);
  assert.equal(visibleStats().effects.cardSpecial.intravision,true);
  assert.equal(visibleStats().effects.skillWeapons.delay,empty.effects.skillWeapons.delay+15);
  delete isolated.equipped.head_mid;
  assert.deepEqual(visibleStats(),empty,"taking off the set must remove all bonuses");
  const morroc=make();
  wear(morroc,410254,0,[4148]);
  const sight={stats:q.K5(morroc)},royal=sight.stats.ext.renewalLoadout;
  assert.equal(royal.skillWeapons.delay,15);
  assert.equal(royal.affinityRates.damageElement.all,25);
  assert.equal(royal.affinityRates.magicDamageElement.all,25);
  const hiding={def:{id:"smokie"},survivorConcealedUntil:50};
  assert.equal(q.survivorVisibleDeadline(sight,hiding),0);
  assert.equal(q.survivorVisibleDeadline(sight,{...hiding,def:{boss:true}}),50);
  morroc.inventory[0].cards=[null];
  assert.equal(q.survivorVisibleDeadline({stats:q.K5(morroc)},hiding),50);
  const servant=make();wear(servant,420236,0);
  const {affinityRates:servantRates}=q.K5(servant).ext.renewalLoadout;
  for(const race of ["demihuman","angel"]){
    assert.equal(servantRates.damageRace[race],5);
    assert.equal(servantRates.magicDamageRace[race],5);
    assert.equal(servantRates.resistRace[race],3);
  }
  const golden=make();wear(golden,460132,0,[4128]);
  assert.equal(q.survivorIncomingAffinity({stats:q.K5(golden),time:0},target,"fire"),.85);
  return ()=>{
    for(const [lens,whistle,delay] of [[410235,420194,10],[410339,420343,15],[410235,420343,0],[410339,420194,0]]){
      const c=make(),id="ro_nv_firstaid";
      wear(c,lens,0,lens===410339?[null]:[]);
      const grants=()=>q.survivorEquipmentGrantedRanks(c,null,false,q.survivorAutomaticSupport);
      assert.equal(grants()[id],undefined);
      wear(c,whistle,0);
      const stats=q.K5(c),ctx=stats.ext.renewalLoadout;
      assert.equal(ctx.skillWeapons.delay,delay);
      assert.equal(ctx.castHeal.fixedMs??0,delay?200:0);
      assert.equal(grants()[id],delay?1:undefined);
      const g={time:0,hp:1,player:{x:80,y:48},stats,loadout:{survivorSupportRanks:grants()},
        healPlayer(n){this.hp+=n},fxRoom:()=>false};
      const skill=q.survivorRenewal[id],w={id,survivorCastRank:1};
      assert.equal(q.survivorIndependentCooldown(g,w),delay?5:0);
      assert.equal(q.survivorRenewalSupport(g,w,skill,{kind:"self"}),!!delay);
      assert.equal(g.hp,delay?6:1);
      assert.equal(g.firstAidWall?.hits??0,delay?6:0);
      c.equipped={};assert.equal(grants()[id],undefined);
    }
    for(const [id,want] of [[460133,{ro_sa_magicrod:5}],[480471,{ro_pa_gospel:1}],[420425,{ro_sa_spellbreaker:2}],[460115,{decrease_agi:10,ro_wz_quagmire:3}],[480454,{call_spirits:5,fury:5}],[480070,{ro_pa_gospel:1}],[28502,{ro_sa_spellbreaker:2}],[460114,{decrease_agi:5,ro_wz_quagmire:1}],[480149,{call_spirits:5,fury:5}]]){
      const character=make();
      wear(character,id,0);
      const grants=()=>q.survivorEquipmentGrantedRanks(character,null,true,q.survivorAutomaticSupport);
      if(id===480149||id===480454){
        assert.deepEqual(grants(),{call_spirits:5});
        wear(character,490030,0,[4430]);
      }
      assert.deepEqual(grants(),want);
      if([480149,480454,460114,460115].includes(id)){
        const fury=id===480149||id===480454,skillId=fury?"fury":"decrease_agi";
        const g={time:0,player:{x:0,y:0},loadout:{survivorSupportRanks:grants()},
          addBuff(){},applyStatus(){},fxRoom:()=>false,schedule(){},
          recomputeStats(){this.stats=q.K5(character);q.survivorRenewalStats(this,this.stats)}};
        g.recomputeStats();
        const ctx=()=>g.stats.ext.renewalLoadout;
        const value=()=>fury?ctx().equipAtk:ctx().damageRates.rangedResistance;
        const before=value();
        assert.equal(q.survivorRenewalSupport(g,{id:skillId},q.survivorRenewal[skillId],{e:{x:10,y:0}}),true);
        assert.equal(value()-before,({480149:150,480454:200,460114:10,460115:15})[id]);
        g.time=fury?10:15;q.capsuleExpire(g);
        assert.equal(value(),before);
      }
      character.equipped={};
      assert.deepEqual(grants(),{});
    }
  };
  const ids=Object.fromEntries(Object.entries(q.survivorRenewal).map(([id,row])=>[row.key,id]));
  for(const skill of ["MG_FIREBOLT","MG_COLDBOLT","MG_LIGHTNINGBOLT","MG_THUNDERSTORM","WZ_HEAVENDRIVE"]){
    assert.ok(q.survivorRenewal[ids[skill]]?.rank>=5,skill);
  }
  for(const [id,card,key,kind] of [[470440,0,"dragonBase","weapon"],[470441,0,"dragonLT","weapon"],[470341,0,"prayer","magic"],[470098,0,"hawkeye","weapon"],[470187,0,"beast","weapon"],[470187,4123,"tiger","weapon"],[470129,0,"bishop","magic"],[470095,4168,"darkLord","magic"]]){
    const c=make();
    wear(c,id,13,card?[card]:[]);

    const game={time:2,recomputeStats(){
      this.stats=q.K5(c);q.capsuleProcStats(this,this.stats,q.traitBonuses);
    }};
    game.recomputeStats();
    const value=()=>({dragonBase:game.stats.ext.renewalLoadout.damageRates.meleeDamage,dragonLT:game.stats.ext.renewalLoadout.traitValues.CON,prayer:game.stats.int,hawkeye:game.stats.dex,beast:game.stats.ext.renewalLoadout.traits.atk,
      tiger:game.stats.str,bishop:game.stats.ext.renewalLoadout.traits.matk,darkLord:game.stats.int}[key]);
    const before=value();
    q.capsuleOnHit(game,{survivorAttackKind:kind},1,()=>0);
    assert.equal(value()-before,({dragonBase:15,dragonLT:10,prayer:150,hawkeye:200,beast:50,tiger:30,bishop:50,darkLord:30})[key],key);
    game.time=12;q.capsuleExpire(game);
    assert.equal(value(),before,key+" expired");
  }
}

// These are built-client simulations. The stage is accelerated by stepping
// the normal clock, never by setting its time, HP loss or victory flag.
export function verifyPrizeCombat(q,app,events,map){
  const stage="prontera",mapKey=q.pt[stage].map,old=q.re.maps.get(mapKey);
  q.re.maps.set(mapKey,map);
  const long=process.env.SURVIVOR_PRIZE_RUNS==="all"||
    (process.env.GITHUB_EVENT_NAME==="workflow_dispatch"&&process.env.GITHUB_REF_NAME==="feature/tw-gacha-gear");
  let won=0;
  try{
    const frontier=frontierGear.filter(t=>t.upper);
    for(const {id,name,gradable,upper,jobs,hat} of [...q.baseGear,...ltGear,...frontier]){
      const job=upper?jobs[0]:({480830:"ninja",480944:"star_gladiator",460118:"super_novice",460119:"super_novice",22222:"monk"}[id]??"knight");
      const c=q.survivorPreviewCharacter(job);
      Object.assign(c,{level:250,stats:{str:120,agi:120,vit:120,int:120,dex:120,luk:120},inventory:[],equipped:{}});
      const wear=(itemId,cards=[])=>{
        const def=q.Ae[itemId],slot=q.ua.find(x=>x.gear===def.slot&&!c.equipped[x.id]&&q.capsuleSlotAllowed(def,x.id));
        const uid="equipped-"+itemId;
        c.inventory.push({uid,itemId,owner:c.id,refine:["accessory","head_mid","head_low"].includes(def.slot)?0:13,cards,quality:0});
        c.equipped[slot.id]=uid;
      };
      if(upper==="cardinal")c.roSkills={...c.roSkills,ro_ab_adoramus:10};
      if(upper||id===22222)Object.assign(c,{level:275,upperJob:upper??({ninja:"shinkiro",star_gladiator:"sky_emperor",super_novice:"hyper_novice"}[job]??"sura"),advanced:true,jobLevel:60,priorJobLevel:70,rebirths:1,rebirthJob:job});
      if(upper)assert.ok(!q.Ao({...c,upperJob:null},q.Ae[id]));
      assert.ok(q.Ao(c,q.Ae[id]),name);
      if(!hat&&!frontier.find(w=>w.id===id)?.dimension)wear(upper?frontier.find(w=>w.hat===id).id:id===22222?1501:1102);
      wear(id,id===470095?[4168]:id===480242?[4568]:id===15367?[4141]:Array(q.Ae[id].cardSlots).fill(null));
      if(gradable||upper)c.inventory.at(-1).equipmentGrade="A";
      if(hat){wear(hat,[null]);c.inventory.at(-1).equipmentGrade="A"}
      const pair={410235:420194,410339:420343,28502:2202,2202:28502,490030:22202,490097:22202,420087:19393,420199:19181,19181:420199,480149:470187}[id];
      if(pair)wear(pair);
      let choose,landed=0,bossHits=0;
      const results=[];
      const handlers=Object.assign(Object.create(events),{
        onLevelUp(cards){choose=()=>g.choose(cards[0]??null)},
        onChest(cards){choose=()=>g.chooseChest(cards[0])},
        onDrop(){choose=()=>{g.state="playing"}},
        onGameOver(win){results.push(win)}
      });
      const load=q.yg(c);
      const g=new q.Is(app,q.Oc(c),{},{...load,survivorExpeditionVersion:1,survivorExpedition:{stageCount:2,mvpId:"mastering"}},handlers,stage);
      try{
        g.god=true;g.expNext=1e12;g.autoPick=true;
        assert.ok(g.stats.ext.renewalLoadout.equipmentIds.includes(id),name);
        const deal=g.damageEnemy.bind(g);
        g.damageEnemy=(enemy,n,h)=>{
          const hp=enemy.hp;
          const result=deal(enemy,n,h);
          if(hp>enemy.hp){landed++;if(enemy.def.boss==="mvp")bossHits++}
          return result;
        };
        const e=g.spawnEnemy("lunatic",1,false,{x:g.player.x+22,y:g.player.y});
        e.hp=e.maxHp=10000;
        if(id===q.baseGear[0].id){
          const target={...e,x:g.player.x+20,y:g.player.y,hp:1e10,maxHp:1e10};
          for(const [depthWeapon,cast,...following] of [
            [530060,"IG_RADIANT_SPEAR","LG_CANNONSPEAR"],
            [600054,"DK_HACKANDSLASHER","RK_IGNITIONBREAK"],
            [610065,"GC_PHANTOMMENACE","GC_ROLLINGCUTTER","SHC_IMPACT_CRATER"],
            [640049,"AG_CRIMSON_ARROW","AG_STORM_CANNON"],
            [550130,"CD_ARBITRIUM","AB_ADORAMUS"],
            [640050,"AG_ROCK_DOWN","AG_FROZEN_SLASH"],
            [700093,"WH_CRESCIVE_BOLT","SN_SHARPSHOOTING"],
            [700094,"WH_HAWKRUSH","WH_HAWKBOOMERANG"],
            [510139,"ABC_DEFT_STAB","ABC_ABYSS_DAGGER"],
            [530054,"IG_OVERSLASH","LG_OVERBRAND"],
            [540082,"SKE_DAWN_BREAK","SKE_MIDNIGHT_KICK"],
            [540083,"SKE_SUNSET_BLAST","SKE_NOON_BLAST"],
            [560060,"IQ_FIRST_BRAND","IQ_SECOND_FLAME","IQ_THIRD_FLAME_BOMB"],
            [590080,"BO_EXPLOSIVE_POWDER","GN_CART_TORNADO"]
          ]){
            const hits=[],upperRanks={},ctx={...g.stats.ext.renewalLoadout,upperRanks,capsuleProcs:{depthWeapon}};
            const proxy=Object.assign(Object.create(g),{time:10,
              stats:{...g.stats,ext:{...g.stats.ext,renewalLoadout:ctx}},
              damageEnemy(t,n,h){assert.ok(n>0&&Number.isFinite(n),h.src);hits.push(h.src)},
              enemiesInRadius(){return [target]},schedule(delay,fn){fn()},fxRoom(){return false}});
            q.frontierAfterCast(proxy,cast,target);
            assert.deepEqual(hits,[]);
            const ids=following.map(k=>"ro_"+k.toLowerCase());
            for(const key of ids)upperRanks[key]=1;
            for(let i=0;i<(depthWeapon===700094?64:1)&&!hits.length;i++)q.frontierAfterCast(proxy,cast,target);
            assert.deepEqual([...new Set(hits)],ids,String(depthWeapon));
          }
          console.log("DEPTH_FOLLOWUP_OK",14);
          for(const [id,cast,follow,level,required=follow] of [
            [570111,"TR_FUGUE_DES_FLECHES","TR_ROSEBLOSSOM",5],
            [580110,"TR_FUGUE_DES_FLECHES","TR_ROSEBLOSSOM",5],
            [560105,"IQ_BROKENHEAVEN","IQ_THIRD_PUNISH",5],
            [700148,"WH_CRESCIVE_BOLT","WH_FRAGMENT_BOLT",5],
            [500166,"BO_DUST_EXPLOSION","BO_MYSTERY_POWDER",5],
            [610105,"SHC_SAVAGE_IMPACT","SHC_CROSS_SLASH",5],
            [510242,"ABC_ABYSS_FLAME","EM_BURNING_FLAME",5,"ABC_ABYSS_FLAME"],
            [540154,"SKE_SUNSET_BLAST","SKE_NOON_BLAST",5],
            [500165,"IG_IMPERIAL_PRESSURE","IG_JUDGEMENT_CROSS",7],
            [550245,"HN_JUPITEL_THUNDER_STORM","HN_NAPALM_VULCAN_STRIKE",10],
            [650069,"SS_KAGEGEKIRYU","SS_KAGEGISSEN",10],
            [600091,"DK_HACKANDSLASHER","DK_SERVANTWEAPON",5],
            [550243,"CD_LEX_EXPIATRIX","CD_ARBITRIUM",0]
          ]){
            const hits=[],upperRanks={},ctx={...g.stats.ext.renewalLoadout,upperRanks,capsuleProcs:{bio:{id,refine:12,shield:12}}};
            const proxy=Object.assign(Object.create(g),{time:10,capsuleUntil:{},
              stats:{...g.stats,ext:{...g.stats.ext,renewalLoadout:ctx}},
              damageEnemy(t,n,h){assert.ok(n>0&&Number.isFinite(n),h.src);hits.push(h.src)},
              recomputeStats(){},enemiesInRadius(){return [target]},schedule(delay,fn){fn()},fxRoom(){return false}});
            const key="ro_"+required.toLowerCase();
            upperRanks[key]=Math.max(0,level-1);
            q.frontierAfterCast(proxy,cast,target);
            assert.deepEqual(hits,[],String(id));
            if(id===550243)q.frontierAfterCast(proxy,"CD_PNEUMATICUS_PROCELLA",target);
            upperRanks[key]=level;
            for(let i=0;i<64&&!hits.length;i++)q.frontierAfterCast(proxy,cast,target);
            assert.ok(hits.includes("ro_"+follow.toLowerCase()),id+" "+hits.join(","));
          }
          console.log("BIO_FOLLOWUP_OK",13);
          for(const [element,first,second] of [["fire","em_burning_flame","em_frozen_hail"],["wind","em_storm_rise","em_terra_burst"],["poison","em_venom_bombard","so_psychic_wave"]]){
            const hits=new Set(),ctx={...g.stats.ext.renewalLoadout,upperRanks:{ro_so_psychic_wave:5},capsuleProcs:{bio:{id:540153,refine:12}}};
            const proxy=Object.assign(Object.create(g),{time:10,survivorIntegration:element,
              stats:{...g.stats,ext:{...g.stats.ext,upper:{integration:5},renewalLoadout:ctx}},
              damageEnemy(t,n,h){assert.ok(n>0&&Number.isFinite(n),h.src);if(h.src.startsWith("ro_em_")){
                const key=h.src.slice(3).toUpperCase();
                assert.equal(h.survivorElementalBoltKey,key);
                const measure=bonus=>{
                  ctx.skillWeapons={skills:{[key]:bonus}};
                  ctx.mainWeapon=null;
                  ctx.otherMatk=10000;
                  return q.survivorTargetDamage(proxy,t,{hit:{...h,survivorIgnoreElement:true},raw:n,accuracy:false,critical:false}).damage;
                };
                const base=measure(0),boost=measure(78);
                assert.ok(base>0&&boost>base,key+" "+base+" -> "+boost);
              }
              hits.add(h.src)},
              recomputeStats(){},enemiesInRadius(){return [target]},schedule(delay,fn){fn()},fxRoom(){return false}});
            for(let i=0;i<512&&!hits.has("ro_"+second);i++)q.upperFollowUp(proxy,target,{src:g.basicAttack},1);
            assert.ok(hits.has("ro_"+first)&&hits.has("ro_"+second),element+" "+[...hits]);
          }
          console.log("BIO_INTEGRATION_OK",3);
        }
        if(hat&&upper!=="abyss_chaser"){
          const procs=g.stats.ext.renewalLoadout.capsuleProcs;
          assert.equal(procs.frontierSet.job,upper);
          const target={...e,x:g.player.x+20,y:g.player.y,hp:1e10,maxHp:1e10};
          const hits=[],ranks={};
          const proxy=Object.assign(Object.create(g),{time:10,capsuleUntil:{},recomputeStats(){},
            stats:{...g.stats,ext:{...g.stats.ext,renewalLoadout:{...g.stats.ext.renewalLoadout,upperRanks:ranks}}},
            damageEnemy(t,amount,h){assert.ok(amount>0&&Number.isFinite(amount));hits.push(h.src)},
            enemiesInRadius(){return [target]},schedule(delay,fn){fn()},fxRoom(){return false}});
          proxy.survivorRenewalBuffs=new Map();
          const cast=key=>q.frontierAfterCast(proxy,key,target);
          const cases={
            meister:["MT_RUSH_STRIKE",["mt_powerful_swing",5]],
            night_watch:["NW_SPIRAL_SHOOTING",["nw_wild_shot",4]],
            dragon_knight:["DK_HACKANDSLASHER",["dk_servantweapon",4]],
            shadow_cross:["SHC_SAVAGE_IMPACT",["shc_cross_slash",4]],
            imperial_guard:["IG_IMPERIAL_CROSS",["ig_overslash",10]],
            sky_emperor:["SKE_NOON_BLAST",["ske_sky_sun",5],["ske_sunset_blast",5]],
            biolo:["BO_DUST_EXPLOSION",["bo_explosive_powder",5]]
          };
          const [key,...extra]=cases[upper]??[];
          if(key){
            cast(key);assert.equal(hits.length,0);
            for(const [id,level] of extra)ranks["ro_"+id]=level;
            if(upper==="biolo"||upper==="sky_emperor"){
              const id=upper==="biolo"?"ro_bo_researchreport":"ro_ske_enchanting_sky";
              proxy.survivorRenewalBuffs=new Map([[id,{until:Infinity}]]);
              proxy.time=610;
              cast(key);
              assert.deepEqual(new Set(hits),new Set(extra.map(([id])=>"ro_"+id)),name);
              hits.length=0;
              proxy.survivorRenewalBuffs.delete(id);
              cast(key);
              assert.equal(hits.length,0);
              proxy.survivorRenewalBuffs.set(id,{until:Infinity});
            }
            cast(key);
            assert.deepEqual(new Set(hits),new Set(extra.map(([id])=>"ro_"+id)),name);
          }else if(upper==="elemental_master"||upper==="troubadour"||upper==="trouvere"){
            const buff=upper==="elemental_master"?"ro_so_spellfist":"ro_tr_mystic_symphony";
            proxy.loadout={survivorAttackRanks:{napalm:10,firebolt:1}};
            const active=()=>q.capsuleFrontierActive(proxy,proxy.stats.ext.renewalLoadout);
            assert.ok(!active());
            proxy.survivorRenewalBuffs.set(buff,{until:Infinity});
            proxy.time=601;assert.ok(active());
            proxy.survivorRenewalBuffs.clear();assert.ok(!active());
          }else if(upper==="soul_ascetic"){
            const circle="SOA_CIRCLE_OF_DIRECTIONS_AND_ELEMENTALS";
            cast(circle);assert.equal(proxy.capsuleUntil.frontierSet,undefined);
            ranks.ro_soa_talisman_of_white_tiger=ranks.ro_soa_talisman_of_black_tortoise=5;
            cast(circle);assert.equal(proxy.capsuleUntil.frontierSet,70);
            cast("SOA_TALISMAN_OF_BLUE_DRAGON");cast("SOA_TALISMAN_OF_RED_PHOENIX");
            assert.deepEqual(new Set(hits),new Set(["ro_soa_talisman_of_white_tiger","ro_soa_talisman_of_black_tortoise"]));
          }else if(upper==="spirit_handler"){
            const active=()=>q.capsuleFrontierActive(proxy,proxy.stats.ext.renewalLoadout);
            proxy.survivorRenewalBuffs.set("ro_sh_temporary_communion",{until:Infinity});
            ranks.ro_sh_hyun_roks_breeze=6;assert.ok(!active());
            ranks.ro_sh_hyun_roks_breeze=7;assert.ok(active());
            proxy.survivorRenewalBuffs.clear();assert.ok(!active());
          }else if(upper==="shinkiro"){
            ranks.ro_ss_fuumakouchiku=10;
            cast("SS_HITOUAKUMU");assert.equal(proxy.capsuleUntil.frontierSet,100);
            cast("KO_HUUMARANKA");assert.ok(hits.includes("ro_ss_fuumakouchiku"));
          }else if(upper==="hyper_novice"){
            proxy.survivorRenewalBuffs=new Map([["ro_hn_rulebreak",{until:Infinity}]]);
            cast("HN_JUPITEL_THUNDER_STORM");cast("HN_JACK_FROST_NOVA");
            assert.ok(hits.includes("ro_ag_tornado_storm")&&hits.includes("ro_ag_rain_of_crystal"));
          }else if(upper==="cardinal"){
            ranks.ro_ab_adoramus=10;
            cast("CD_DIVINUS_FLOS");assert.equal(hits.length,0);
            cast("CD_REPARATIO");assert.equal(proxy.capsuleUntil.frontierSet,70);
            cast("CD_DIVINUS_FLOS");assert.deepEqual(hits,["ro_ab_adoramus"]);
            proxy.time=70;cast("CD_DIVINUS_FLOS");assert.equal(hits.length,1);
          }else if(upper==="arch_mage"){
            q.capsuleOnHit(proxy,{survivorAttackKind:"magic"},1,()=>.05);
            assert.equal(proxy.capsuleUntil.frontierSet,undefined);
            q.capsuleOnHit(proxy,{survivorAttackKind:"magic"},1,()=>.049);
            assert.equal(proxy.capsuleUntil.frontierSet,20);
          }else if(upper==="alitea"){
            cast("AT_ALPHA_CLAW");assert.equal(proxy.capsuleUntil.frontierSet,undefined);
            cast("AT_SAVAGE_LUNGE");assert.equal(proxy.capsuleUntil.frontierSet,40);
            proxy.time=40;assert.ok(!q.capsuleFrontierActive(proxy,proxy.stats.ext.renewalLoadout));
          }else{
            const bow=upper==="windhawk";
            cast(bow?"WH_WILD_WALK":"IQ_MASSIVE_F_BLASTER");
            assert.equal(proxy.capsuleUntil.frontierSet,bow?40:25);
          }
          console.log("FRONTIER_EFFECT_OK",upper,hits.length);
        }
        for(let i=0;i<(long?22500:450)&&!results.length;i++){
          if(choose){const fn=choose;choose=null;fn();continue}
          if(!e.dead&&g.time<5){e.x=g.player.x+22;e.y=g.player.y}
          for(const b of g.bosses){b.x=g.player.x+24;b.y=g.player.y}
          g.tick(1/30);
        }
        assert.ok(landed&&Number.isFinite(g.hp),name+" combat");
        if(long){
          console.log("PRIZE_BATTLE",id,name,g.time,g.state,landed,bossHits,results);
          assert.deepEqual(results,[true],name);
          assert.ok(g.time>=600&&bossHits>0,name+" finale");
        }
        won++;
      }finally{g.destroy()}
    }
  }finally{q.re.maps.set(mapKey,old)}
  assert.equal(won,q.baseGear.length+ltGear.length+frontierGear.filter(t=>t.upper).length);
  console.log("PRIZE_COMBAT_OK",won,long?"full":"short","frontier gear",frontierGear.filter(t=>t.upper).length);
}

export function verifyPrizeTriggers(q,app,events){
  for(const id of [460030,480175,480554,470095,480242,480070]){
    let c=q.survivorPreviewCharacter(id===460030?"alchemist":[480175,480554].includes(id)?"rogue":"knight");
    Object.assign(c,{level:200,stats:{str:100,agi:80,vit:80,int:120,dex:120,luk:1},equipped:{},inventory:[]});
    if([460030,480175,480554].includes(id)){
      const shadow=id!==460030;
      Object.assign(c,{upperJob:shadow?"shadow_chaser":"genetic",priorJobLevel:70,jobLevel:70,advanced:true,rebirths:1,
        rebirthJob:c.job,highProgress:{[shadow?"thief":"merchant"]:{level:50,skills:{}},[c.job]:{level:70,skills:{}}}});
      for(const key of shadow?["SC_AUTOSHADOWSPELL"]:["GN_SPORE_EXPLOSION","CR_ACIDDEMONSTRATION"]){
        c=learnJobSkill(q.survivorHighTree(c),c,key,10,true);
        assert.ok(c,key);
      }
    }
    const wear=(itemId,refine,cards=[])=>{
      const def=q.Ae[itemId],slot=q.ua.find(x=>x.gear===def.slot&&!c.equipped[x.id]);
      const uid="effect-"+itemId;
      c.inventory.push({uid,itemId,owner:c.id,refine,cards,quality:0});
      c.equipped[slot.id]=uid;
    };
    wear(1102,0);
    wear(id,id===480554?13:12,id===470095?[4168]:id===480242?[4568]:[]);
    if(id===460030)wear(470120,11);
    const g=new q.Is(app,q.Oc(c),{},q.yg(c),events,"prontera");
    try{
      g.spawnHold=g.god=true;g.expNext=1e12;
      g.charExp=new q.Iw(c);
      g.walk.walkable=g.walk.lineClear=()=>true;
      for(const w of g.weapons)w.timer=1e8;
      const ctx=g.stats.ext.renewalLoadout;
      const e=g.spawnEnemy("lunatic",1,false,{x:g.player.x+24,y:g.player.y});
      e.hp=e.maxHp=1e9;g.rebuildGrid();
      const saw=new Set(),deal=g.damageEnemy.bind(g);
      g.survivorRankedSkillLands=()=>true;
      g.damageEnemy=(t,n,h)=>{
        const hp=t.hp,result=deal(t,n,h);
        if(t.hp<hp&&h.survivorEquipmentProc)saw.add(h.src);
        return result;
      };
      const weapon={src:"bash",part:"技能",survivorAttackKind:"weapon"};
      if(id===480554){
        assert.equal(ctx.capsuleProcs.ltCape,6);
        q.survivorEquipmentAutocast(g,e,{src:g.basicAttack,survivorAttackKind:"weapon"},10,()=>0);
      }else if(id===480175){
        assert.equal(ctx.capsuleProcs.shadow,12);
        q.survivorEquipmentAutocast(g,e,weapon,10,()=>0);
      }else if(id===480242){
        const x=g.player.x;
        const magic={survivorAttackKind:"magic"};
        q.capsuleOnHit(g,magic,100,()=>.01);assert.ok(!g.capsuleWind);
        q.capsuleOnHit(g,magic,100,()=>.009);
        assert.ok(q.capsuleWindActive(g));
        assert.equal(g.stats.ext.cardFlee,9);
        g.player.x=x+128;q.capsuleWindTick(g);
        assert.equal(g.stats.ext.cardFlee??0,0);
        g.player.x=x;q.capsuleWindTick(g);
        assert.equal(g.stats.ext.cardFlee,9);
        g.capsuleWind.end=g.time;q.capsuleWindTick(g);
        assert.equal(g.stats.ext.cardFlee??0,0);
      }else if(id===480070){
        assert.equal(g.loadout.survivorSupportRanks.ro_pa_gospel,1);
        const hp=e.hp;
        q.capsuleGospel(g,"ro_pa_gospel",1,()=>.11);
        assert.equal(hp-e.hp,1940);
      }else{
        if(id===460030){
          assert.equal(ctx.capsuleProcs.flask,true);
          assert.equal(ctx.upperRanks.ro_gn_spore_explosion,10);
          assert.equal(ctx.upperRanks.ro_cr_aciddemonstration,10);
        }
        q.survivorCardOnHurt(g,e,10,false,true,false,"weapon",()=>0);
      }
      for(let i=0;i<110;i++){e.x=g.player.x+24;e.y=g.player.y;g.tick(1/30)}
      if(id===470095)assert.ok(e.capsuleMagicPoisonUntil>g.time);
      const wanted={480554:["ro_ab_judex","ro_lg_rayofgenesis","ro_ag_crimson_arrow","ro_hn_hells_drive","ro_hn_jack_frost_nova","ro_em_lightning_land"],460030:["ro_cr_aciddemonstration","ro_gn_spore_explosion"],480175:["ro_wl_hellinferno","ro_so_diamonddust","ro_so_earthgrave","ro_wl_chainlightning"],470095:["ro_wl_comet"],480070:["ro_pa_gospel"]};
      for(const src of wanted[id]??[])assert.ok(saw.has(src),id+" missed "+src+" "+[...saw]);
      console.log("PRIZE_TRIGGER_OK",id,[...saw]);
    }finally{g.destroy()}
  }
}
