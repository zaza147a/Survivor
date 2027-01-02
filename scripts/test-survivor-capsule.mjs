import {enchantChange} from "./survivor-enchant.mjs";
import assert from "node:assert/strict";
import test from "node:test";
import {twMagic,twMonsterPhysicalResistance,twWeaponMatk,twBasicHand} from "./survivor-taiwan-renewal.mjs";
import {baseGear} from "./survivor-tw-gacha.mjs";
import {capsulePerfectHit,capsuleAutocasts,capsuleMaxMatk,capsuleProcStats,capsuleOnHit,capsuleExpire,capsulePrize,capsuleDraw,capsuleToggle,capsuleConsume,capsuleDropFactor,
  capsuleCardFits,capsuleSlotAllowed,capsuleCardSide,capsuleReturnWrongCards,capsuleApplyBuffs,capsuleLifeTick,capsuleGearEffects} from "./survivor-capsule.mjs";
import {rollRenewalDrops} from "./survivor-renewal-drops.mjs";

const create=({id,sockets})=>({itemId:id,cards:Array(sockets).fill(null)});
const wallet={mvpCapsules:300,inventory:[],mvpPity:{10:22}};
test("every per-mille bucket and exact boundaries",()=>{
  const counts={};
  for(let i=0;i<1000;i++){
    const key=capsulePrize(i/1000);
    counts[key]=(counts[key]??0)+1;
  }
  assert.deepEqual(counts,{"頭獎":5,1001256:5,23926:15,23436:50,gum:100,exp:150,drop:125,clear:1,dawn:1,master:10,power:269,life:269});
});
test("all targets are selectable, socketed and protected",()=>{
  for(const item of baseGear){
    const next=capsuleDraw(wallet,item.id,1,create,()=>0.00499).wallet;
    assert.deepEqual(next.inventory,[{...create(item),safe:true}]);
    assert.equal(next.capsuleState.misses,0);
  }
  assert.throws(()=>capsuleDraw(wallet,480650,1,create));
  assert.throws(()=>capsuleDraw({...wallet,mvpCapsules:0},2202,1,create));
  assert.equal(wallet.inventory.length,0);
});
test("pity survives target changes and reload, no pity for secondary prizes",()=>{
  let w=wallet;
  for(const n of [50,50,10,10,10,10,1,1,1,1,1,1,1,1,1])
    w=capsuleDraw(w,2202,n,create,()=>.006).wallet;
  assert.equal(w.capsuleState.bag[1001256],149);
  const next=capsuleDraw(JSON.parse(JSON.stringify(w)),400710,10,create,()=>.011);
  assert.equal(next.results[0],"保底");
  assert.equal(next.wallet.inventory[0].itemId,400710);
  assert.equal(next.wallet.capsuleState.misses,9);
  assert.equal(next.wallet.capsuleState.bag[23926],9);
  assert.equal(next.wallet.mvpCapsules,141);
  assert.deepEqual(next.wallet.mvpPity,wallet.mvpPity);
  const early=capsuleDraw(next.wallet,2202,1,create,()=>0);
  assert.equal(early.wallet.capsuleState.misses,0);
  assert.throws(()=>capsuleDraw(w,2202,1,()=>null));
  assert.equal(w.mvpCapsules,151);
});
test("one dose per run, mutually exclusive candy, no offline combat potion waste",()=>{
  let w={capsuleState:{bag:{exp:1,power:1,life:1,drop:5,gum:2}}};
  for(const key of ["exp","drop","life","power","gum"])w=capsuleToggle(w,key);
  const a=capsuleConsume(w,true);
  assert.deepEqual(a.used,{exp:true,gum:true});
  assert.equal(capsuleDropFactor(a.used),3);
  const b=capsuleConsume(a.wallet);
  assert.deepEqual(b.used,{power:true,life:true,gum:true});
  assert.deepEqual(capsuleConsume(b.wallet).used,{});
  assert.equal(b.wallet.capsuleState.bag.drop,5);
});
test("candy multiplies equipment and cards after run cap",()=>{
  const monster={Drops:[{Item:"a",Rate:2},{Item:"b"}]};
  const items={a:{category:"equipment",Id:1},b:{category:"card",Id:2}};
  const roll=n=>rollRenewalDrops(monster,items,{rng:()=>.015,dropBonus:2,artifactDrop:2,capsuleFactor:n});
  assert.equal(roll(2).cards.length,0);
  assert.deepEqual(roll(3).cards,[2]);
  assert.deepEqual(roll(3).equipment,[1]);
});
test("battle medicine penalty and five-second life water, suppressed by berserk",()=>{
  const stats={maxHp:1000,ext:{renewalLoadout:{damageRates:{},affinityRates:{damageClass:{}}}}};
  const g={capsuleBuffs:{power:true,life:true},hp:100,stats,time:5};
  capsuleApplyBuffs(g,stats);
  assert.equal(stats.maxHp,970);
  assert.equal(stats.ext.renewalLoadout.damageRates.matkRate,5);
  assert.equal(stats.ext.renewalLoadout.affinityRates.damageClass.all,5);
  capsuleLifeTick(g);capsuleLifeTick(g);assert.equal(g.hp,148);
  stats.ext.renewalBerserk=true;g.time=10;capsuleLifeTick(g);assert.equal(g.hp,148);
});
const fx=(...ids)=>capsuleGearEffects({stats:{str:120,luk:120},level:200},
  ids.map(id=>({inst:{itemId:id,refine:12}})),{});
test("slot, set, refinement and trait thresholds",()=>{
  for(const {id} of baseGear)assert.doesNotMatch(JSON.stringify(fx(id)),/null/);
  assert.equal(capsuleSlotAllowed({id:491101},"acc1"),false);
  assert.equal(fx(28502,2202).rates.criticalDamage,30);
  assert.equal(fx(28502,19181).rates.criticalDamage,undefined);
  assert.equal(fx(32243,420087,19393).extra.fixed,400);
  assert.equal(fx(400710).rates.meleeDamage,28);
  assert.equal(fx(450355).extra.matk,200);
  assert.equal(fx(450356).extra.atk,200);
});

test("number balls accumulate without pity or consumption",()=>{
  let w=wallet;
  for(const [key,roll] of [["clear",.45],["dawn",.451],["master",.452]]){
    w=capsuleDraw(w,400401,10,create,()=>roll).wallet;
    assert.equal(w.capsuleState.bag[key],10);
    assert.throws(()=>capsuleToggle(w,key));
  }
  assert.equal(w.capsuleState.misses,30);
  assert.deepEqual(capsuleConsume(w).wallet.capsuleState.bag,{clear:10,dawn:10,master:10});
});

test("refined procs refresh, expire and never reapply on secondary hits",()=>{
  const c=fx(470187,480149);
  assert.equal(c.affinity.damageClass.boss,12);
  assert.equal(c.extra.cooldowns.SR_HOWLINGOFLION,-8000);
  const {extra}=capsuleGearEffects({},[{inst:{itemId:470187,refine:13}}],{});
  let refresh=0;
  const g={time:4,stats:{ext:{renewalLoadout:{capsuleProcs:extra.procs}}},recomputeStats(){refresh++}};
  const hit={survivorAttackKind:"weapon"};
  capsuleOnHit(g,{...hit,survivorSecondary:true},10,()=>0);
  capsuleOnHit(g,hit,10,()=>.03);
  assert.equal(refresh,0);
  capsuleOnHit(g,hit,10,()=>.02);
  assert.equal(g.capsuleUntil.beast,14);
  g.time=8;capsuleOnHit(g,hit,10,()=>0);
  assert.equal(g.capsuleUntil.beast,18);
  g.time=18;capsuleExpire(g);
  assert.equal(refresh,3);
  assert.equal(g.capsuleUntil.beast,undefined);
});
test("shadow spell level and cloak refinement are separate conditions",()=>{
  const worn=[{inst:{itemId:480175,refine:13}}];
  const a=capsuleGearEffects({capsuleShadow:9},worn,{});
  const b=capsuleGearEffects({capsuleShadow:10},worn,{});
  assert.equal(a.extra.autoStorm,true);
  assert.equal(b.extra.matk-a.extra.matk,150);
  assert.equal(b.extra.pen.mdefClass.all,15);
});

test("Ghost Fire reads the final trait totals regardless of slot order",()=>{
  const run=ids=>{
    const traits={POW:17,CON:17};
    const fx=capsuleGearEffects({},ids.map(itemId=>({inst:{itemId,refine:3}})),traits);
    return {fx,traits};
  };
  const ids=[420199,19181,450356];
  const a=run(ids);
  assert.deepEqual(a,run([...ids].reverse()));
  assert.equal(a.fx.affinity.damageRace.all,7);
  assert.equal(a.fx.rates.atkRate,6);
  assert.equal(a.fx.rates.matkRate,4);
  assert.equal(a.fx.extra.delay,10);
  assert.equal(run([420199,450356]).fx.affinity.damageRace,undefined);
});
test("ear bonuses trigger at exactly 250 and scale every 15 and 30",()=>{
  for(const [itemId,key,stat,trait] of [[410213,"rangedDamage","dex","CON"],[410216,null,"int","SPL"],[410215,"meleeDamage","str","POW"]]){
    for(const n of [249,250,251]){
      const traits={};
      const stats={[stat]:n-125,[{dex:"luk",int:"agi",str:"vit"}[stat]]:125};
      const fx=capsuleGearEffects({stats},[{inst:{itemId}}],traits);
      assert.equal(traits[trait],16);
      assert.equal(key?fx.rates[key]:fx.affinity.magicDamageRace.all,n===250?23:8);
    }
  }
});
test("sand cloak cooldowns scale by four refines only on eligible job lines",()=>{
  for(const upperJob of ["royal_guard","imperial_guard","genetic","biolo","knight"]){
    for(const refine of [3,4,7,8,11,12,16,20]){
      const fx=capsuleGearEffects({upperJob},[{inst:{itemId:480153,refine}}],{});
      const n=Math.floor(refine/4),royal=upperJob.endsWith("_guard");
      assert.deepEqual(fx.extra.cooldowns,!n||upperJob==="knight"?undefined:royal?
        {LG_RAYOFGENESIS:-500*n,LG_SHIELDPRESS:-300*n}:{GN_CART_TORNADO:-500*n});
      assert.equal(fx.stats.str,refine>=12&&upperJob!=="knight"?10:undefined);
    }
  }
});

test("all prize refinements stay finite and do not change the source character",()=>{
  const character=Object.freeze({stats:Object.freeze({str:125,agi:125,vit:125,int:125,dex:125,luk:125}),level:250});
  for(const {id} of baseGear)for(let refine=0;refine<=20;refine++){
    const traits={POW:18,SPL:18,CON:18,CRT:18,STA:18,WIS:18};
    const result=capsuleGearEffects(character,[{inst:{itemId:id,refine}}],traits);
    assert.doesNotMatch(JSON.stringify({result,traits}),/null/,String(id));
  }
});
test("equipment procs respect attack type, exact odds, duration and stat deltas",()=>{
  for(const [itemId,card,key,kind,chance] of [
    [470440,0,"dragonBoots","weapon",.03],[470441,0,"dragonBoots","weapon",.03],
    [470187,0,"beast","weapon",.03],[470129,0,"bishop","magic",.03],
    [470187,4123,"tiger","weapon",.03],[480269,4457,"revenge","weapon",.02],[480270,4457,"mind","magic",.02]
  ]){
    const fx=capsuleGearEffects({},[{inst:{itemId,refine:card?0:13}},{inst:{itemId:1,cards:[card]}}],{});
    const ctx={capsuleProcs:fx.extra.procs,traitValues:{POW:0,SPL:0},traits:{},damageRates:{atkRate:0,matkRate:0},affinityRates:fx.affinity};
    const game={time:5,stats:{str:10,ext:{renewalLoadout:ctx}},recomputeStats(){}};
    const hit={survivorAttackKind:kind};
    capsuleOnHit(game,{survivorAttackKind:kind==="weapon"?"magic":"weapon"},1,()=>0);
    capsuleOnHit(game,hit,1,()=>chance);
    assert.equal(game.capsuleUntil,undefined);
    capsuleOnHit(game,hit,1,()=>chance-.00001);
    assert.deepEqual(game.capsuleUntil,{[key]:15});
    capsuleProcStats(game,game.stats,()=>({}));
    const after=game.stats.ext.renewalLoadout;
    if(key==="dragonBoots"){
      const bonus=itemId===470441?10:0;
      assert.deepEqual([after.traitValues.POW,after.traitValues.CON??0,after.damageRates.meleeDamage,after.damageRates.rangedDamage],[bonus,bonus,15,15]);
    }
    if(key==="beast")assert.deepEqual([after.traitValues.POW,after.damageRates.atkRate],[10,15]);
    if(key==="bishop")assert.deepEqual([after.traitValues.SPL,after.damageRates.matkRate],[10,15]);
    if(key==="tiger")assert.deepEqual([game.stats.str,after.damageRates.atkRate],[40,20]);
    if(key==="revenge")assert.equal(after.affinityRates.damageClass.boss,40);
    if(key==="mind"){
      assert.equal(after.affinityRates.magicDamageClass.boss,40);
      for(const element of ["water","fire","ghost"])assert.equal(after.affinityRates.magicAttackElement[element],30);
    }
    game.time=15;
    capsuleExpire(game);
    assert.deepEqual(game.capsuleUntil,{});
  }
});

const combo=(character,...pieces)=>capsuleGearEffects(character,pieces.map(([itemId,refine=0,...cards])=>({inst:{itemId,refine,cards}})),{});
test("aluminum shield scales with learned cart ranks, job and combined refines",()=>{
  const ranks={ro_gn_cartboost:4,ro_gn_remodeling_cart:5,ro_gn_cart_tornado:8};
  for(const upperJob of ["genetic","biolo"]){
    const c={upperJob,capsuleRanks:ranks};
    const shield=combo(c,[460030,11]);
    assert.deepEqual(shield.extra.skills,{CR_ACIDDEMONSTRATION:27,GN_HELLS_PLANT:27,GN_CARTCANNON:24});
    assert.equal(shield.affinity.damageSize,undefined);
    for(const [refine,size,range,hp] of [[11,15,15,24],[12,15,15,11],[13,18,20,11]]){
      const pair=combo(c,[460030,11],[470120,refine]);
      assert.equal(pair.affinity.damageSize.all,size);
      assert.equal(pair.rates.rangedDamage,range);
      assert.equal(pair.rates.meleeDamage,range);
      assert.equal(pair.extra.hpRate,hp);
    }
  }
  const other=combo({upperJob:"royal_guard",capsuleRanks:ranks},[460030,11],[470120,12]);
  assert.equal(other.extra.skills,undefined);
  assert.equal(other.extra.hpRate,26);
  assert.equal(other.affinity.damageSize,undefined);
});
test("armor and card thresholds, unengraved and engraved rune set branches",()=>{
  for(const [rank,hp] of [[9,undefined],[10,25],[14,81],[20,81]]){
    assert.equal(combo({},[15367,rank,4363]).extra.hpRate,hp);
    assert.equal(combo({},[15367,rank,4141]).extra.hpRate,3*Math.min(7,Math.floor(rank/2)));
  }
  assert.equal(combo({},[15367,14],[1,0,4364]).extra.hpRate,undefined);
  const suit=combo({},[15367],[22167],[20905]);
  assert.equal(suit.stats.str,4);
  assert.equal(suit.extra.hpRate,15);
  assert.equal(suit.affinity.physicalResistSize.medium,5);
  for(const id of [20717,20718])assert.equal(combo({},[22202],[id]).extra.hpRate,15);
  for(const id of [450274,450279,450280,450281,450282,450283,450284,450285]){
    const magic=[450280,450284].includes(id);
    const row=combo({},[490669],[id]);
    assert.deepEqual(row.extra.pen,{[magic?"mdefClass":"defClass"]:{all:50}});
    assert.equal(row.affinity[magic?"magicDamageClass":"damageClass"].all,30);
  }
  assert.deepEqual(combo({},[490669],[450275]).extra.pen,{});
});
test("Ifrit vulnerabilities, turtle variants, and shadow headgear cooldown penalty",()=>{
  const mantle=combo({},[480149],[1,0,4430]);
  assert.deepEqual(mantle.affinity.damageRace,{angel:40,demon:40,demihuman:30});
  assert.deepEqual(mantle.affinity.resistElement,{fire:50,water:-30});
  assert.equal(combo({},[460114],[1,0,4494]).affinity.damageClass.all,20);
  assert.equal(combo({},[460114],[1,0,4305]).affinity.damageClass.all,30);
  assert.equal(combo({},[460114],[1,0,27119]).affinity.resistRace.all,30);
  assert.equal(combo({},[480480],[18975,12]).extra.cooldowns,undefined);
  assert.deepEqual(combo({},[480480],[18975,13]).extra.cooldowns,{RK_IGNITIONBREAK:-500,GC_DARKCROW:30000});
});
test("revenge shares the refreshed boss modifier across both hands without mutating the base",()=>{
  const fx=combo({},[480269],[1,0,4457]);
  const base={dualWield:true,capsuleProcs:fx.extra.procs,affinityRates:fx.affinity,
    rightAffinityRates:fx.affinity,leftAffinityRates:fx.affinity};
  const g={stats:{ext:{renewalLoadout:base}},time:1,recomputeStats(){}};
  capsuleOnHit(g,{survivorAttackKind:"weapon",survivorEquipmentProc:true},100,()=>0);
  assert.equal(g.capsuleUntil,undefined);
  capsuleOnHit(g,{survivorAttackKind:"weapon"},100,()=>0);
  capsuleProcStats(g,g.stats,()=>({}));
  const damage=(ctx,hand)=>twBasicHand({hand,statusAtk:0,weaponAtk:100,
    enemyClass:ctx[hand+"AffinityRates"].damageClass.boss}).damage;
  for(const [hand,before,after] of [["right",120,140],["left",90,105]]){
    assert.equal(damage(base,hand),before);
    assert.equal(damage(g.stats.ext.renewalLoadout,hand),after);
  }
  for(const field of ["affinityRates","rightAffinityRates","leftAffinityRates"]){
    assert.equal(g.stats.ext.renewalLoadout[field].damageClass.boss,40);
    assert.equal(base[field].damageClass.boss,20);
  }
});

test("Hawkeye grants 200 DEX for ten seconds from the latest physical proc",()=>{
  const fx=combo({},[470098,11]);
  assert.equal(combo({},[470098,10]).extra.procs,undefined);
  const base={capsuleProcs:fx.extra.procs};
  const game={time:1,recomputeStats(){
    this.stats={dex:120,ext:{renewalLoadout:base}};
    capsuleProcStats(this,this.stats,()=>({}));
  }};
  game.recomputeStats();
  const hit={survivorAttackKind:"weapon"};
  capsuleOnHit(game,{survivorAttackKind:"magic"},100,()=>0);
  capsuleOnHit(game,hit,100,()=>.03);
  assert.equal(game.stats.dex,120);
  capsuleOnHit(game,hit,100,()=>.029);
  assert.equal(game.stats.dex,320);
  game.time=7;capsuleOnHit(game,hit,1,()=>0);
  assert.equal(game.stats.dex,320);
  game.time=16.99;capsuleExpire(game);assert.equal(game.stats.dex,320);
  game.time=17;capsuleExpire(game);assert.equal(game.stats.dex,120);
});
test("Dark Lord card gives the Hollow Shoes set bonus only when paired",()=>{
  const boots=combo({},[470095,12,4168]);
  assert.equal(boots.extra.matk,80);
  assert.equal(boots.affinity.magicDamageClass.boss,30);
  assert.equal(combo({},[470095,12]).extra.matk,30);
  assert.equal(combo({},[470095,12,27363]).affinity.magicDamageClass,undefined);
});

test("star bolts and cape spells use separate rolls with no recursive proc",()=>{
  const ctx={capsuleProcs:{star:true},capsuleAutoStorm:true};
  const hit={src:"basic",survivorAttackKind:"weapon"};
  const rolls=[.029,.03,0,.05,.049];
  const list=capsuleAutocasts(ctx,hit,"basic",()=>rolls.shift());
  assert.deepEqual(list,[{skill:"MG_FIREBOLT",level:3},{skill:"MG_LIGHTNINGBOLT",level:3},{skill:"WZ_HEAVENDRIVE",level:5}]);
  assert.equal(capsuleAutocasts(ctx,{...hit,src:"bash",part:"技能"},"basic",()=>0).length,3);
  for(const flags of [{survivorAttackKind:"magic"},{survivorSecondary:true},{survivorEquipmentProc:true},{final:true},{survivorRightLanded:false}]){
    assert.deepEqual(capsuleAutocasts(ctx,{...hit,...flags},"basic",()=>0),[]);
  }
});
test("Recognized Spell maximizes the weapon range for exactly 60 seconds",()=>{
  const game={time:2,stats:{ext:{renewalLoadout:{capsuleProcs:{star:true}}}}};
  const hit={survivorAttackKind:"magic"};
  capsuleOnHit(game,hit,1,()=>.01);
  assert.equal(capsuleMaxMatk(game),false);
  capsuleOnHit(game,hit,1,()=>.009);
  const result=twWeaponMatk({base:123,level:4,refineMatk:70,overrefine:84,maximize:capsuleMaxMatk(game),roll:0,overroll:0});
  assert.equal(result.damage,result.hi+result.over);
  game.time=62;
  assert.equal(capsuleMaxMatk(game),false);
});
test("OS staff owns the refine threshold and cooldown, not the cloak",()=>{
  assert.equal(combo({},[480154,13]).extra.cooldowns,undefined);
  const below=combo({},[480154,13],[26151,11]);
  assert.equal(below.extra.cooldowns,undefined);
  assert.equal(below.extra.skills.WL_HELLINFERNO,70);
  assert.equal(below.affinity.magicAttackElement.fire,19);
  const pair=combo({},[480154,0],[26151,12]);
  assert.equal(pair.extra.skills.WL_HELLINFERNO,60);
  assert.deepEqual(pair.extra.cooldowns,{WL_HELLINFERNO:-1000,WL_CRIMSONROCK:-1000});
});

test("perfect hit follows class, refine and card thresholds and never rolls unequipped",()=>{
  assert.equal(combo({},[480149,6]).extra.perfectHit,undefined);
  assert.equal(combo({},[480149,7]).extra.perfectHit,8);
  assert.equal(combo({},[480149,11]).extra.perfectHit,23);
  assert.equal(combo({upperJob:"genetic"},[480153,12]).extra.perfectHit,40);
  assert.equal(combo({upperJob:"biolo"},[480153,11]).extra.perfectHit,36);
  assert.equal(combo({},[400710,11,4330]).extra.perfectHit,55);
  assert.equal(combo({upperJob:"imperial_guard"},[480153,20],[400710,11,4330],[450537]).extra.perfectHit,100);
  assert.equal(capsulePerfectHit({stats:{}},()=>assert.fail()),false);
  const g={stats:{ext:{renewalLoadout:{capsulePerfectHit:40}}}};
  assert.equal(capsulePerfectHit(g,()=>.399),true);
  assert.equal(capsulePerfectHit(g,()=>.4),false);
});
test("battle medicine is applied once to maximum HP and both hands",()=>{
  const ctx={dualWield:true,damageRates:{},affinityRates:{damageClass:{all:10}}};
  const stats={maxHp:1000,ext:{renewalLoadout:ctx}};
  for(let i=0;i<2;i++)capsuleApplyBuffs({capsuleBuffs:{power:true}},stats);
  assert.equal(stats.maxHp,970);
  for(const key of ["rightAffinityRates","leftAffinityRates"])assert.equal(stats.ext.renewalLoadout[key].damageClass.all,15);
  assert.equal(ctx.affinityRates.damageClass.all,10);
});

test("magic class rates apply before defense and are independent of target size",()=>{
  const args={statusMatk:100,weaponMatk:100,otherMatk:0,sizeRate:10,skillRatio:2,softMdef:5};
  assert.equal(twMagic(args).damage,435);
  assert.equal(twMagic({...args,classRate:30}).damage,567);
  assert.equal(twMagic({...args,classRate:NaN}),null);
  const shield=combo({},[460132,0,4128]).affinity;
  assert.equal(shield.damageElement.all,20);
  assert.equal(shield.magicDamageElement.all,20);
  assert.equal(twMonsterPhysicalResistance({frontAtk:100,rearAtk:200,resistTargetElement:shield.resistTargetElement.all}).total,270);
});
test("six mirror cloak cards use distinct traits and rate categories",()=>{
  for(const [card,trait,kind,rate] of [
    [4588,"STA","affinity.damageElement.all",15],[4589,"WIS","extra.hpRate",20],
    [4594,"POW","rates.criticalDamage",20],[4593,"CRT","rates.rangedDamage",15],
    [4595,"CON","flat.aspdRate",15],[4596,"SPL","affinity.magicDamageElement.all",15]
  ]){
    const traits={};
    const fx=capsuleGearEffects({},[{inst:{itemId:480306,cards:[card]}}],traits);
    assert.deepEqual(traits,{[trait]:4});
    assert.equal(kind.split(".").reduce((o,k)=>o[k],fx),rate);
  }
});
test("temporal sets use the right two-piece and three-piece totals",()=>{
  for(const [armor,cloak,boots] of [[8,9,9],[9,9,9],[10,10,10],[11,11,11],[12,13,12],[13,13,13]]){
    const fx=combo({},[450175,armor],[480076,cloak],[22202,boots],[420106]);
    const pair=armor+cloak,total=pair+boots;
    assert.equal(fx.extra.atk,160+(pair>=18?80:0));
    assert.equal(fx.extra.delay,6+3*Math.floor(cloak/4)+(total>=27?5:0)+(total>=37?8:0));
    assert.equal(fx.extra.pen.defRace.all??0,total>=39?100:0);
    assert.equal(fx.extra.pen.mdefRace.brute??0,(armor>=9?30:0)+(armor+boots>=22?20:0));
    assert.equal(fx.rates.criticalDamage,Math.floor(cloak/2)+3*Math.floor(cloak/4)+(pair>=22?8:0));
  }
});

test("physical size reductions respect refinement, VIT, armor cards and suit thresholds",()=>{
  for(let r=0;r<=20;r++){
    for(const [id,n] of [[460077,Math.floor(r/2)],[460114,2*Math.floor(r/3)]]){
      const {affinity}=combo({},[id,r]);
      assert.equal(affinity.physicalResistSize?.all??0,n);
      assert.equal(affinity.resistSize,undefined);
    }
    for(const vit of [99,100,119,120]){
      const {affinity}=combo({stats:{vit}},[22167,r]);
      assert.equal(affinity.physicalResistSize?.medium??0,r<10||vit<100?0:vit<120?10:15);
    }
  }
  for(const [card,n] of [[4332,8],[4342,10]]){
    const {affinity}=combo({},[470120,12],[15367,12,card]);
    assert.deepEqual(affinity.physicalResistSize,{medium:n,large:n});
    assert.equal(affinity.resistSize,undefined);
  }
  const {affinity}=combo({stats:{vit:120}},[22167,10],[15367],[20905],[460114,12]);
  assert.deepEqual(affinity.physicalResistSize,{medium:20,all:8});
});

import {survivorMigrateSealed,ordinaryCardIds,drawSealed,recycleOrdinary,sealedCost,sealedPool,sealedPierce} from "./survivor-sealed.mjs";
import {twPhysical,twHitDamageRate} from "./survivor-taiwan-renewal.mjs";
test("only loose normal monster cards recycle, preserving the wallet and rejecting stale selections",()=>{
 const mobs=[{Class:"Normal",Drops:[{Item:"a"},{Item:"b"}]},{Class:"Boss",MvpExp:1,Drops:[{Item:"c"}]},{Class:"Boss",Modes:{Mvp:true},Drops:[{Item:"b"}]}];
 const allowed=ordinaryCardIds(mobs,{a:{Id:4001,category:"card"},b:{Id:4002,category:"card"},c:{Id:4003,category:"card"}});
 assert.deepEqual([...allowed],[4001,4003]);
 const w={cards:{4001:201,4002:8,4494:2},inventory:[{cards:[4001]}],mvpCapsules:6,capsuleState:{misses:149}};
 for(const entries of [[],[[4001,0,201]],[[4001,202,201]],[[4001,3,200]],[[4001,5,201],[4001,5,201]],[[4494,1,2]],[[4002,1,8]]])assert.throws(()=>recycleOrdinary(w,entries,allowed));
 const a=recycleOrdinary(w,[[4001,200,201]],allowed);
 assert.equal(w.cards[4001],201);assert.equal(a.cards[4001],1);assert.equal(a.inventory[0].cards[0],4001);
 assert.deepEqual(a.capsuleState,{misses:149,shards:200});
});
test("sealed pool draws cost 200, each equal interval permits duplicates and survives JSON",()=>{
 assert.equal(sealedCost,200);assert.equal(sealedPool.length,67);
 assert.equal(new Set(sealedPool.map(r=>r.id)).size,67);
 const active=JSON.parse(readMineFile(new URL("./survivor-sealed-active.json",import.meta.url),"utf8"));
 assert.equal(active.length,57);
 assert.deepEqual(sealedPool.filter(r=>r.active).map(r=>r.id),active.map(a=>a.record.Id));
 assert.ok(sealedPool.every(r=>r.active||r.reason));
 const wallet={cards:{300205:1},capsuleState:{sealedCollection:{300205:3,4496:2}}};
 assert.equal(survivorMigrateSealed(wallet),true);
 assert.equal(survivorMigrateSealed(wallet),false);
 assert.deepEqual(wallet.cards,{300205:4});
 assert.deepEqual(wallet.capsuleState.sealedCollection,{4496:2});
 assert.throws(()=>drawSealed({capsuleState:{shards:199}}));
 for(const [i,row] of sealedPool.entries()){
   let w={cards:{},capsuleState:{shards:400,misses:149}};
   for(const offset of [.01,.99]){
     const result=drawSealed(w,()=>(i+offset)/sealedPool.length);
     assert.equal(result.prize.id,row.id);w=JSON.parse(JSON.stringify(result.wallet));
   }
   assert.equal(w.capsuleState.shards,0);assert.equal(w.capsuleState.misses,149);
   assert.equal((row.active?w.cards:w.capsuleState.sealedCollection)[row.id],2);
   if(!row.active)assert.deepEqual(w.cards,{});
   assert.throws(()=>drawSealed(w));
 }
});
test("sealed Thanatos pierces defense once including critical hits, excluding magic and shield chain",()=>{
 for(const fn of [twPhysical,twBasicHand])for(const critical of [false,true]){
   const args={critical,statusAtk:50,weaponAtk:100,hardDef:201,softDef:30};
   const normal=fn({...args,ignoreDefense:true});
   assert.equal(fn({...args,piercing:true}).afterDefense,normal.afterDefense+100);
   assert.equal(fn({...args,piercing:true,ignoreHardDefRate:50}).afterDefense,normal.afterDefense+50);
 }
 const ctx={sealedThanatos:true};
 assert.equal(sealedPierce(ctx,"weapon","SM_BASH"),true);
 assert.equal(sealedPierce(ctx,"magic","MG_FIREBOLT"),false);
 assert.equal(sealedPierce(ctx,"weapon","PA_SHIELDCHAIN"),false);
});
test("only named pairs stack, once per distinct pair even with repeated cards",()=>{
  for(const [cards,pow,rate] of [[[],0,0],[[4305],7,30],[[4494],4,20],[[4494,4494],4,20],[[4305,4305],7,30],[[4305,4494],11,50],[[4494,4305,4494,4305],11,50],[[300205],0,0]]){
    const traits={};
    const effect=capsuleGearEffects({},[{inst:{itemId:460114}},{inst:{itemId:1102,cards}}],traits);
    assert.equal(traits.POW??0,pow);
    assert.equal(effect.affinity.damageClass?.all??0,rate);
  }
  const rings=combo({},[490030],[490030],[22202]);
  assert.equal(rings.extra.hpRate,15);
  assert.equal(rings.stats.str,2);
  assert.equal(combo({},[410254,0,4489]).extra.intravision,undefined);
  assert.equal(combo({},[470095,0,4488]).extra.procs?.darkLord,undefined);
  assert.equal(combo({},[2347,0,300200]).extra.waterBall,true);
  assert.equal(combo({},[450175,0,300200]).extra.waterBall,undefined);
  assert.equal(combo({},[2347],[450175,0,300200]).extra.waterBall,undefined);
});

// An independent TW checkpoint on each refinable prize at every legal rank.
// Test the pre-threshold side as well as the bonus (absent modifiers mean zero).
test("Dawn boots require a valid star cluster, with permanent shoe grades and a refreshable hit proc",()=>{
 const build=(stone,equipmentGrade,armor=450299)=>{
   const traits={};
   const fx=capsuleGearEffects({level:200,traits:{}},[{inst:{itemId:470291,equipmentGrade}},{inst:{itemId:armor,enchantments:[null,null,stone]}}],traits);
   return {...fx,traits};
 };
 for(const id of [310674,310677,310680,310683,310686,310689,315295,315300,null])
   assert.ok(!build(id,"A").extra.procs?.dawnCluster);
 assert.ok(!build(310676,"A",1101).extra.procs?.dawnCluster);
 const fields=[
  ["str",100,120,"traits.POW",7,10,19,28,"extra.perfectHit",8,15],
  ["vit",120,150,"extra.hpRate",8,10,23,30,"affinity.damageSize.all",25,30],
  ["dex",150,200,"traits.CON",10,12,30,39,"rates.rangedDamage",8,15],
  ["atkRate",20,25,"flat.critical",7,8,19,25,"special.crate",10,12],
  ["int",120,150,"traits.SPL",10,12,30,39,"extra.fixed",200,300],
  ["matkRate",30,35,"extra.cast",20,25,55,70,"affinity.magicDamageSize.all",25,30]
 ];
 for(const [i,row] of fields.entries())for(const l of [0,1]){
   const id=310675+i*3+l,key=row[0],magic=i>=4;
   for(const [n,grade] of ["","D","C","B","A"].entries()){
     const fx=build(id,grade),base=build(null,grade);
     const delta=path=>{
       const get=o=>path.split(".").reduce((p,k)=>p?.[k],o)??0;
       return get(fx)-get(base);
     };
     assert.equal(delta(row[3]),n<2?0:row[(n===4?6:4)+l],id+grade);
     assert.equal(delta(row[8]),n===4?row[9+l]:0,id+grade);
     if(i===1||i===5)assert.equal(delta(i===1?"special.patk":"special.smatk"),n<2?0:n===4?25:10);
   }
   const ctx={capsuleProcs:build(id,"").extra.procs,damageRates:{atkRate:0,matkRate:0}};
   const g={time:1,recomputeStats(){
     this.stats={str:0,vit:0,int:0,dex:0,ext:{renewalLoadout:ctx}};
     capsuleProcStats(this,this.stats,()=>({}));
   }};
   const read=()=>g.stats[key]??g.stats.ext.renewalLoadout.damageRates[key];
   const hit={survivorAttackKind:magic?"magic":"weapon"};
   g.recomputeStats();
   capsuleOnHit(g,{survivorAttackKind:magic?"weapon":"magic"},1,()=>0);
   capsuleOnHit(g,hit,0,()=>0);
   capsuleOnHit(g,hit,1,()=>.03);
   assert.equal(read(),0);
   capsuleOnHit(g,hit,1,()=>.0299);assert.equal(read(),row[1+l]);
   g.time=9;capsuleOnHit(g,hit,1,()=>0);assert.equal(read(),row[1+l]);
   g.time=18.99;capsuleExpire(g);assert.equal(read(),row[1+l]);
   g.time=19;capsuleExpire(g);assert.equal(read(),0);
 }
});
test("Blackmist Cape thresholds and cumulative grades",()=>{
  for(const [i,equipmentGrade] of ["","D","C","B","A"].entries()){
    const traits={};
    const fx=capsuleGearEffects({level:150},[{inst:{itemId:480894,refine:13,equipmentGrade}}],traits);
    assert.equal(traits.CON,12);
    assert.equal(fx.affinity.damageElement?.all??0,i>=1?12:0);
    assert.equal(fx.extra.shadowResPierce??0,i>=2?10:0);
    assert.equal(fx.affinity.damageSize?.all??0,i>=3?12:0);
    assert.equal(!!fx.extra.procs?.blackmist,i===4);
  }
});
test("all ordinary capsule refinements 0..20 match TW breakpoints",()=>{
  const refinable=baseGear.filter(g=>["頭上","披肩","靴子","鎧甲","盾牌"].includes(g.slot));
  const seen=new Set();
  for(let rank=0;rank<=20;rank++){
    const half=Math.floor(rank/2),third=Math.floor(rank/3),quarter=Math.floor(rank/4);
    const check=(id,path,expected,cards=[])=>{
      seen.add(id);
      const fx=capsuleGearEffects({level:250,stats:{str:120}},[{inst:{itemId:id,refine:rank,cards}}],{});
      const actual=path.split(".").reduce((row,k)=>row?.[k],fx)??0;
      assert.equal(actual,expected,id+" +"+rank+" "+path);
    };
    check(450135,"extra.matk",10*half);
    check(450135,"rates.matkRate",rank>=7?10:0);
    check(18849,"extra.matk",40+7*rank);
    check(480830,"extra.atk",15*half);
    check(480894,"extra.atk",15*half+(rank>=9?70:0));
    check(480894,"extra.delay",3*quarter);
    check(480894,"flat.critical",2*half);
    check(480894,"flat.aspdRate",rank>=7?15:0);
    check(480894,"rates.rangedDamage",8*third);
    check(480894,"rates.hitDamage",rank>=11?12:0);
    check(480894,"rates.criticalDamage",rank>=11?25:0);
    check(480894,"affinity.damageRace.all",rank>=13?12:0);
    for(const name of ["NW_ONLY_ONE_BULLET","NW_MAGAZINE_FOR_ONE","NW_SPIRAL_SHOOTING"])
      check(480894,"extra.skills."+name,rank>=9?20:0);
    check(480944,"extra.atk",15*half+(rank>=9?70:0));
    check(460118,"extra.atk",10*half+(rank>=9?30:0));
    check(460112,"extra.matk",10*half+(rank>=9?30:0));
    check(480341,"extra.atk",10*half);
    check(480341,"affinity.damageSize.medium",rank>=11?20:0);
    check(480737,"rates.hitDamage",4*third);
    check(480737,"extra.perfectHit",rank>=11?23:rank>=7?8:0);
    check(450175,"extra.atk",rank<7?30:80);
    check(480076,"rates.criticalDamage",half+quarter*3);
    check(22202,"stats.luk",rank>=10?2:0);
    for(const id of [450355,450356,450537])check(id,"extra.delay",rank>=13?15:0);
    check(460132,"affinity.magicAttackElement.all",third*2+(rank>=13?5:0));
    check(460077,"affinity.physicalResistSize.all",half);
    check(460114,"flat.def",rank>=7?100:0);
    check(460030,"stats.int",half+(rank>=11?15:rank>=9?5:0));
    check(480269,"rates.rangedDamage",rank>=13?25:rank>=11?10:0);
    check(480270,"affinity.magicAttackElement.ghost",rank>=13?25:rank>=11?10:0);
    for(const id of [480601,480276,480242,480154,480088]){
      check(id,"extra.pen.mdefClass.boss",rank>=13?10:0);
      check(id,"rates.matkRate",rank>=(id===480088?9:7)?10:0);
    }
    check(480175,"affinity.magicAttackElement.all",third*2);
    check(480306,"rates.matkRate",third+(rank>=11?10:rank>=9?3:0));
    for(const id of [480480,480452])check(id,"flat.critical",rank>=11?18:rank>=7?8:0);
    check(480070,"affinity.resistClass.normal",quarter*3);
    check(480149,"extra.perfectHit",rank>=11?23:rank>=7?8:0);
    check(480153,"flat.hit",third*3);
    check(470291,"extra.fixed",rank>=11?700:0);
    check(470290,"extra.pen.defRace.all",rank>=11?25:0);
    check(470120,"affinity.damageElement.all",rank>=11?7:0);
    check(470440,"extra.atk",10*half);
    check(470440,"extra.hpRate",4*third);
    check(470440,"extra.delay",2*third);
    check(470440,"extra.perfectHit",rank>=7?10:0);
    check(470440,"flat.critical",rank>=7?15:0);
    check(470440,"rates.meleeDamage",rank>=9?10:0);
    check(470440,"affinity.damageElement.all",rank>=11?10:0);
    check(22071,"extra.delay",Math.max(0,Math.min(3,rank-10))*4);
    check(470086,"extra.matk",30);
    check(470098,"stats.dex",3*half);
    check(470187,"rates.meleeDamage",rank>=11?10:0);
    check(470127,"extra.fixed",rank>=13?600:0);
    check(22167,"extra.hpRate",rank>=10?7:0);
    check(15367,"extra.hpRate",Math.min(21,3*half),[4141]);
    check(470129,"special.smatk",third);
    check(22222,"affinity.magicDamageRace.undead",10);
    check(470095,"affinity.magicAttackElement.dark",rank>=7?10:0);
    check(400710,"extra.perfectHit",rank>=11?15:0);
    check(400401,"affinity.magicDamageRace.all",rank>=11?15:0);
  }
  assert.deepEqual(seen,new Set(refinable.map(g=>g.id)));
});

test("whistle requires 600 base stats and never rounds up at 599",()=>{
  for(const luk of [99,100]){
    const stats={str:100,agi:100,vit:100,int:100,dex:100,luk};
    const fx=capsuleGearEffects({stats},[{inst:{itemId:420194}}],{});
    assert.equal(fx.flat.flee,luk===100?20:10);
    assert.equal(fx.affinity.damageElement.all,luk===100?15:5);
  }
});

test("HITAtkDP is additive across pieces and not a perfect hit or crit modifier",()=>{
  for(const [refine,card,expected] of [[8,null,10],[9,null,22],[9,4332,40],[9,4342,47]]){
    const worn=[{inst:{itemId:450537,refine,cards:[card]}},{inst:{itemId:491101}}];
    const fx=capsuleGearEffects({},worn,{});
    assert.equal(fx.rates.hitDamage,expected);
    assert.equal(fx.extra.perfectHit,5);
    assert.equal(fx.rates.meleeDamage,10);
  }
  for(const skill of ["HT_LANDMINE","HT_BLASTMIN","HT_BLASTMINE","HT_CLAYMORETRAP","HT_BLITZBEAT","RK_DRAGONBREATH","SR_TIGERCANNON","SR_TIGERCANNON(ex)","IQ_THIRD_FLAME_BOMB","DK_DRAGONIC_BREATH","DK_DRAGONIC_BREATH(ex)"]){
    assert.equal(twHitDamageRate(47,true,false,skill),0,skill);
  }
  assert.equal(twHitDamageRate(47,true,false,"SC_FATALMENACE"),47);
  assert.equal(twHitDamageRate(47,true,true,"GC_CROSSIMPACT"),0);
  assert.equal(twHitDamageRate(47,false,false,"MG_FIREBALL"),0);
});
test("non-critical physical hits round HITAtkDP before range, P.ATK and DEF",()=>{
  for(const lane of [twPhysical,twBasicHand]){
    const args={weaponAtk:101,statusAtk:0,hitDamage:47,rangeRate:10,patk:10,softDef:5};
    // 101 -> 148 -> 162 -> 178 -> 173
    assert.equal(lane(args).damage,173);
    assert.equal(lane({...args,critical:true}).damage,lane({...args,critical:true,hitDamage:0}).damage);
    assert.equal(lane({...args,hand:"left",weaponAtk:200}).damage,261);
  }
});

import {capsuleWindActive,capsuleWindBonus,capsuleMagicPoison} from "./survivor-capsule.mjs";
test("independent shadow spells require learned rank 10 and landed physical hits",()=>{
 const roll=(refine,capsuleShadow,value,change={})=>{
   const c=capsuleGearEffects({capsuleShadow},[{inst:{itemId:480175,refine}}],{});
   const hit={src:"bash",part:"技能",survivorAttackKind:"weapon",...change};
   return capsuleAutocasts({capsuleProcs:c.extra.procs},hit,"attack",()=>value).map(r=>r.skill);
 };
 assert.deepEqual(roll(8,10,0),[]);
 assert.deepEqual(roll(11,9,0),[]);
 assert.deepEqual(roll(11,10,.05),[]);
 assert.deepEqual(roll(9,10,.049),["WL_HELLINFERNO","SO_DIAMONDDUST"]);
 assert.deepEqual(roll(11,10,0),["WL_HELLINFERNO","SO_DIAMONDDUST","SO_EARTHGRAVE","WL_CHAINLIGHTNING"]);
 for(const flags of [{survivorSecondary:true},{survivorEquipmentProc:true},{survivorRightLanded:false},{final:true},{survivorAttackKind:"magic"}])assert.deepEqual(roll(11,10,0,flags),[]);
});
test("wind ground boundary and independently expiring comet debuff",()=>{
 const g={time:2,player:{x:111,y:-111},capsuleWind:{x:0,y:0,end:182}};
 assert.equal(capsuleWindBonus(g,"Wind"),17);
 assert.equal(capsuleWindBonus(g,"Water"),0);
 g.player.x=112;assert.equal(capsuleWindActive(g),false);
 g.player.x=0;g.time=182;assert.equal(capsuleWindActive(g),false);
 const e={capsuleMagicPoisonUntil:202};
 assert.equal(capsuleMagicPoison(g,e,{}),1.5);
 assert.equal(capsuleMagicPoison(g,e,{survivorIgnoreElement:true}),1);
 const input={statusMatk:100,weaponMatk:100,skillRatio:2,softMdef:5};
 assert.equal(twMagic({...input,debuffRate:1.5}).damage,595);
 g.time=202;assert.equal(capsuleMagicPoison(g,e,{}),1);
});
test("only the named hosts and required refines enable retaliation and gale",()=>{
 const run=(upperJob,n,id,card)=>capsuleGearEffects({upperJob},[{inst:{itemId:id,refine:n,cards:[card]}},{inst:{itemId:470120,refine:11}}],{}).extra.procs??{};
 assert.ok(run("genetic",12,460030).flask&&run("biolo",12,460030).flask);
 assert.ok(!run("genetic",11,460030).flask&&!run("rune_knight",12,460030).flask);
 assert.ok(run("",12,480242,4568).wind&&!run("",11,480242,4568).wind&&!run("",12,480242,4366).wind);
 assert.ok(run("",0,470095,4168).darkLord&&!run("",15,470095,4488).darkLord);
});

test("frontier weapons stay out of draws, grade and refine are independent",()=>{
 for(const id of [510192,420323])assert.throws(()=>capsuleDraw(wallet,id,1,create));
 for(let r=0;r<=20;r++)for(const [g,equipmentGrade] of ["","D","C","B","A"].entries()){
   const gear=[400980,510192,420323].map(itemId=>({inst:{itemId,refine:itemId===420323?0:r,equipmentGrade:itemId===420323?"":equipmentGrade}}));
   const calc=rank=>capsuleGearEffects({capsuleRanks:{ro_abc_from_the_abyss:rank,ro_abc_abyss_flame:rank}},gear,{});
   const {extra,special,affinity}=calc(5);
   assert.equal(extra.procs.charm,5);
   assert.equal(extra.procs.frontierDagger,r>=12);
   assert.equal(extra.procs.slayerBonus,g===4&&r>=12?3*r:0);
   assert.equal(extra.skills.ABC_FROM_THE_ABYSS,5+5*Math.floor(r/3)+5*Math.floor(r/4)+(r>=11?25:0)+(g>=2?10:0));
   assert.equal(special.smatk,5+(r>=9?14:0)+(g>=1?12:0)+(g===4?3*Math.floor(r/2):0));
   assert.equal(affinity.magicDamageSize?.all??0,g===4?15:0);
   assert.equal(calc(4).extra.procs.slayerBonus,0);
   assert.equal(calc(0).extra.procs.charm,2);
   gear[0].inst.equipmentGrade="B";
   assert.equal(calc(5).extra.procs.slayerBonus,0);
 }
});

import {ltGear} from "./survivor-tw-gacha.mjs";
import {capsuleUpgrade} from "./survivor-capsule.mjs";
import {isCapsuleEquipment,isSpecialDrop,autoSellRunLoot} from "./survivor-solo-controls.mjs";
test("fragment jackpot and secondary use distinct reset rules",()=>{
  const start={...wallet,capsuleState:{misses:148}};
  const one=capsuleDraw(start,1001256,1,null,()=>.005);
  assert.deepEqual(one.results,["1001256"]);assert.equal(one.wallet.capsuleState.misses,149);
  const two=capsuleDraw(one.wallet,1001256,1,null,()=>.99);
  assert.deepEqual(two.results,["保底"]);assert.equal(two.wallet.capsuleState.misses,0);
  const three=capsuleDraw(two.wallet,1001256,1,null,()=>.004);
  assert.equal(three.wallet.capsuleState.bag[1001256],3);assert.equal(three.wallet.inventory.length,0);
});
test("all LT conversions, cumulative grade costs, protection and rollback",()=>{
  const worn=new Set(),uid="LT-test";
  const start=(itemId,sockets=1)=>({...wallet,zeny:190000000,capsuleState:{bag:{1001256:1},misses:92},
    inventory:[{uid,itemId,owner:"tester",safe:true,refine:13,affixes:[{stat:"str",value:5}],cards:Array(sockets).fill(4001)}]});
  const grade=w=>{
    for(const [rank,cost] of [["D",1e7],["C",3e7],["B",5e7],["A",1e8]]){
      assert.throws(()=>capsuleUpgrade({...w,zeny:cost-1},uid,worn));
      const next=capsuleUpgrade(w,uid,worn);
      assert.equal(next.zeny,w.zeny-cost);assert.deepEqual(next.inventory[0],{...w.inventory[0],equipmentGrade:rank});
      w=next;
    }
    assert.equal(w.zeny,0);assert.throws(()=>capsuleUpgrade({...w,zeny:2e8},uid,worn));
  };
  assert.equal(ltGear.length,48);
  for(const row of ltGear){
    const base=baseGear.find(x=>x.id===row.from);
    const w=start(base.id,base.sockets),snapshot=structuredClone(w);
    const convert=refine=>capsuleUpgrade({...w,inventory:[{...w.inventory[0],refine}]},uid,worn);
    if(["頭中","頭下","飾品"].includes(base.slot))assert.equal(convert(0).inventory[0].itemId,row.id);
    else assert.throws(()=>convert(9),/須精煉至/);
    assert.equal(convert(10).inventory[0].itemId,row.id);
    assert.throws(()=>capsuleUpgrade(w,uid,new Set([uid])));
    assert.throws(()=>capsuleUpgrade({...w,capsuleState:{}},uid,worn));
    const next=capsuleUpgrade(w,uid,worn);
    assert.deepEqual(w,snapshot);assert.equal(next.capsuleState.bag[1001256],0);
    assert.equal(next.capsuleState.misses,92);assert.equal(next.zeny,w.zeny);
    assert.deepEqual(next.inventory[0],{...conversionFields(w.inventory[0]),itemId:row.id,cards:[...w.inventory[0].cards,...Array(row.sockets-base.sockets).fill(null)]});
    assert.ok(isCapsuleEquipment(row.id));
    if(row.gradable)grade(next);else assert.throws(()=>capsuleUpgrade(next,uid,worn));
    for(const equipmentGrade of row.gradable?["","D","C","B","A"]:[""])for(let refine=0;refine<=20;refine++){
      const fx=capsuleGearEffects({level:265},[{inst:{itemId:row.id,equipmentGrade,refine}}],{});
      assert.doesNotMatch(JSON.stringify(fx),/null/,row.name);
      assert.ok(Object.values(fx).some(o=>Object.keys(o).length&&o!==fx.extra)||Object.keys(fx.extra).some(k=>k!=="pen")||refine<4,row.name);
    }
  }
  for(const id of [470291,470290,480894,480944,480830,400980,510192])grade(start(id));
  for(const id of [490669,490804,490704,420323,1101])assert.throws(()=>capsuleUpgrade(start(id),uid,worn));
});
test("LT recovery, shield sets, traits and shadow cape boundaries",()=>{
  const effect=(itemId,refine,equipmentGrade,cards=[])=>capsuleGearEffects({level:265,upperJob:"abyss_chaser",stats:{str:108},traits:{STA:60}},[{inst:{itemId,refine,equipmentGrade,cards}}],{});
  assert.equal(effect(480522,0,"",[4588,4588]).affinity.damageElement.all,25);
  assert.equal(effect(480522,0,"",[4110]).affinity.damageElement?.all??0,0);
  const ring=effect(490818,12,"A",[4372]);
  assert.equal(ring.extra.heal,30);assert.equal(ring.extra.receivedHeal,30);assert.equal(ring.extra.atk,100);
  assert.equal(ring.affinity.damageElement.all,40);assert.equal(ring.affinity.magicDamageSize.all,15);
  assert.equal(effect(460115,12,"A",[4305,4494,4305]).affinity.damageClass.all,69);
  assert.equal(effect(470183,13,"A").special.patk,22);
  assert.equal(effect(470183,13,"A").extra.atk,130);
  assert.equal(capsuleSlotAllowed({id:490818},"acc2"),false);
  const casts=(r,n,weaponType)=>capsuleAutocasts({weaponType,capsuleProcs:effect(480554,r,"A").extra.procs},{src:"basic"},"basic",()=>n);
  assert.equal(casts(8,0).length,0);assert.equal(casts(9,0).length,2);
  assert.equal(casts(13,0).length,6);assert.equal(casts(13,.05).length,4);
  assert.equal(casts(13,.025,"Bow").length,4);assert.equal(casts(13,.1,"Bow").length,0);
});

import {capsuleResistance} from "./survivor-capsule.mjs";
test("Votum and Argutus require the correct ring, grade and card",()=>{
  const build=(equipmentGrade,cards)=>capsuleGearEffects({},[{inst:{itemId:490818,equipmentGrade,cards,refine:9}}],{}).extra;
  const ring=build("A",[4372]),ctx={level:250,capsuleProcs:ring.procs,castHeal:{healRate:1.3,receivedHeal:30}};
  const game={stats:{maxHp:10000,int:100,matk:100,ext:{renewalLoadout:ctx}},hp:1,time:1.99,healPlayer(n){this.hp+=n}};
  capsuleLifeTick(game);assert.equal(game.hp,1);
  game.time=2;capsuleLifeTick(game);capsuleLifeTick(game);assert.equal(game.hp,3671);
  for(const magic of [true,false])assert.equal(capsuleResistance(ctx,600,magic),450);
  ctx.traits={hplus:20};ctx.castHeal.healRate=1.3*1.2;
  game.time=4;capsuleLifeTick(game);assert.equal(game.hp,3671+4404);
  game.hp=3671;game.time=6;
  ctx.capsuleProcs=build("B",[]).procs;
  capsuleLifeTick(game);assert.equal(game.hp,3671);
  assert.equal(capsuleResistance(ctx,600,true),600);
  assert.equal(build("A",[]).procs.votum,true);
  assert.equal(build("B",[4372]).procs.argutus,true);
});

// TW iteminfo_new.lua 440c8d5. Independent +13 A checkpoints, stats 120,
// no trait points or set partners, non-refinable headgear/accessories at +0.
test("every LT has a numerical TW checkpoint, including non-gradable accessories",()=>{
  const checkpoints={
    450272:"extra.matk=288 rates.matkRate=34 special.smatk=6 affinity.magicDamageClass.boss=22",
    490866:"flat.aspdFlat=2 extra.hp=3000 extra.delay=7 rates.matkRate=10 affinity.magicDamageClass.boss=10",
    490867:"extra.delay=7 rates.matkRate=8 affinity.magicAttackElement.all=15 affinity.magicDamageSize.all=12",
    460113:"extra.matk=140 special.smatk=7",
    460119:"extra.atk=140 affinity.damageSize.all=8",
    470183:"extra.atk=130 special.patk=7 extra.hpRate=25 rates.criticalDamage=35",
    470182:"extra.skills.SR_RIDEINLIGHTNING=80 extra.fixed=500 special.smatk=2",
    470199:"extra.fixed=1000 extra.delay=10 rates.rangedResistance=10",
    470205:"extra.fixed=1000 extra.delay=7 flat.perfectFlee=5",
    480312:"rates.atkRate=28 extra.delay=15 special.smatk=7",
    410256:"affinity.magicAttackElement.wind=20 flat.aspdFlat=1",
    490404:"rates.atkRate=7 rates.matkRate=7",
    450299:"extra.atk=240 rates.atkRate=26 special.patk=6 affinity.damageRace.all=12",
    420301:"extra.fixed=200 flat.aspdFlat=1",
    480399:"affinity.magicAttackElement.dark=60 rates.matkRate=23",
    460066:"stats.str=14 extra.hpRate=23 rates.criticalDamage=30",
    480410:"special.patk=7 extra.perfectHit=5 extra.skills.GN_CART_TORNADO=100",
    450357:"extra.matk=420 rates.matkRate=12 affinity.magicDamageSize.large=30",
    450358:"extra.atk=510 rates.meleeDamage=20 affinity.damageSize.medium=30",
    470269:"stats.dex=18 rates.rangedDamage=10 special.res=30",
    480428:"affinity.magicAttackElement.holy=60 extra.delay=12",
    410339:"flat.hit=30 affinity.damageRace.all=10 affinity.damageRace.formless=12 special.res=10",
    420343:"affinity.damageElement.all=22 flat.flee=30",
    480453:"rates.rangedDamage=30 flat.critical=30 special.crate=7",
    480454:"rates.meleeDamage=42 extra.perfectHit=35",
    460078:"flat.def=100 flat.mdef=20 extra.pen.defRace.all=70",
    450385:"extra.hp=7800 stats.vit=48 affinity.physicalResistSize.all=13",
    470283:"extra.fixed=700 extra.delay=8 extra.skills.NC_ARMSCANNON=60",
    480481:"rates.meleeDamage=30 rates.criticalDamage=20",
    480482:"affinity.magicAttackElement.wind=60 extra.pen.mdefClass.boss=10",
    480471:"extra.atk=60 special.patk=5 affinity.damageClass.all=10",
    490619:"extra.cast=25 extra.fixed=100 flat.aspdFlat=2",
    420425:"rates.atkRate=8 rates.matkRate=8",
    480522:"stats.agi=11 extra.atk=160 rates.matkRate=16",
    480526:"affinity.magicAttackElement.water=60 affinity.magicDamageSize.all=15",
    480554:"extra.matk=90 affinity.magicAttackElement.all=58 extra.pen.mdefClass.all=30",
    480602:"affinity.magicAttackElement.poison=60 extra.skills.EM_VENOM_SWAMP=30",
    460115:"affinity.damageClass.all=9 flat.mdef=20 extra.delay=8",
    480939:"extra.atk=90 rates.hitDamage=16 rates.criticalDamage=30 affinity.damageSize.large=36",
    480738:"extra.atk=140 rates.hitDamage=32 extra.perfectHit=35 extra.delay=7",
    480650:"extra.atk=140 rates.rangedDamage=45 affinity.damageRace.dragon=24",
    480651:"extra.matk=140 affinity.magicAttackElement.all=45 affinity.magicDamageRace.dragon=24",
    490818:"special.smatk=12 extra.heal=30 extra.receivedHeal=30 stats.luk=12",
    460133:"flat.def=30 flat.mdef=30 rates.rangedDamage=15",
    470441:"extra.atk=60 extra.fixed=700 extra.delay=8 affinity.damageRace.all=15 affinity.damageSize.all=10 extra.skills.DK_DRAGONIC_PIERCE=40",
    470354:"extra.atk=150 extra.matk=150 extra.delay=12 extra.fixed=1000 flat.aspdRate=12 affinity.damageRace.all=12 affinity.magicDamageSize.all=12",
    470341:"extra.matk=60 extra.fixed=600 extra.delay=12 affinity.magicDamageRace.all=15",
    450538:"extra.atk=330 rates.hitDamage=25 rates.criticalDamage=35"
  };
  const stats={str:120,agi:120,vit:120,int:120,dex:120,luk:120};
  for(const {id,gradable,name} of ltGear){
    const ctx=capsuleGearEffects({level:250,stats},[{inst:{itemId:id,refine:gradable?13:0,equipmentGrade:gradable?"A":""}}],{});
    for(const token of checkpoints[id].split(" ")){
      const [path,n]=token.split("=");
      assert.equal(path.split(".").reduce((o,k)=>o?.[k],ctx),Number(n),name+" "+path);
    }
  }
});

test("named card partners in available Taiwan capsule equipment descriptions",()=>{
  const partners={
    22071:[4144],470354:[4144,4236,4148],
    15367:[4363, 4141],
    470187:[4123],
    480242:[4366, 4568],
    470120:[4342, 4332],
    480149:[4430],
    470095:[4168],
    470129:[4441, 4435],
    480306:[4596, 4589, 4594, 4595, 4588, 4593],
    410254:[4112, 4148],
    450356:[4386],
    450358:[4386],
    480452:[4145],
    480453:[4145],
    480454:[4430],
    460077:[4250, 4254, 4207],
    460078:[4250, 4254, 4207],
    450385:[4363, 4141],
    470283:[4342, 4332],
    480482:[4366, 4568],
    400710:[4262, 4232, 4258, 4330],
    480522:[27292, 27296, 27295, 27177, 4596, 4589, 4594, 4595, 4588, 4593, 27176],
    480526:[27362],
    490704:[27362, 27161, 27262, 300145, 4576, 4577, 27125, 300294],
    480601:[300294],
    480602:[300294],
    460114:[4494, 27119, 4305],
    460115:[4494, 27119, 4305],
    490818:[4372],
    460132:[4128],
    460133:[4128],
    450537:[4342, 4332],
    450538:[4342, 4332],
    491101:[300474, 300366, 300447, 300467, 300468, 300473, 300223, 300368, 300449, 300220],
  };
  function effects(itemId,cards){
    const traits={},owner={level:265,job:"alchemist",upperJob:"biolo",stats:{luk:100},capsuleGarment2:true};
    const fx=capsuleGearEffects(owner,[{slot:capsuleCardSide(cards[0]),inst:{itemId,refine:14,equipmentGrade:"A",cards}}],traits);
    return {traits,...fx};
  }
  for(const [id,cards] of Object.entries(partners)){
    for(const card of cards)assert.notDeepEqual(effects(+id,[card]),effects(+id,[null]),id+" + "+card);
  }
  assert.deepEqual(effects(490704,[27161,27161]),effects(490704,[27161]));
});

test("Episode 21 and Glast Heim card gates, distinct pairs and prayer boots",()=>{
  function load(c,rows){
    const traits={};
    const fx=capsuleGearEffects(c,rows.map(([itemId,refine,...cards])=>({inst:{itemId,refine,cards,equipmentGrade:"A"}})),traits);
    return {...fx,traits};
  }
  const base=load({},[[470086,0],[450355,0,4456]]);
  assert.equal(base.stats.int,15);assert.equal(base.affinity.magicDamageClass.boss,40);
  assert.equal(base.affinity.magicDamageClass.all,30);assert.equal(base.affinity.resistElement.all,-20);
  const lt=load({traits:{WIS:60,SPL:90}},[[470341,13],[1,0,4456]]);
  assert.equal(lt.traits.SPL,15);assert.equal(lt.special.smatk,15);
  assert.equal(lt.affinity.magicDamageClass.all,40);assert.equal(lt.extra.fixed,600);
  assert.equal(lt.extra.hpRate,8);assert.equal(lt.extra.procs.prayer,true);
  assert.equal(load({traits:{SPL:149}},[[470341,12]]).special.smatk,undefined);
  const game={time:2,stats:{ext:{renewalLoadout:{capsuleProcs:{prayer:true},damageRates:{},traitValues:{SPL:60},traits:{smatk:6}}},int:5},recomputeStats(){}};
  for(const roll of [.02,.01999])capsuleOnHit(game,{survivorAttackKind:"magic",src:"firebolt"},10,()=>roll);
  assert.equal(game.capsuleUntil.prayer,12);
  capsuleProcStats(game,game.stats,(_,v)=>({smatk:v.SPL/10}));
  assert.equal(game.stats.int,155);assert.equal(game.stats.ext.renewalLoadout.damageRates.matkRate,10);
  assert.equal(game.stats.ext.renewalLoadout.traitValues.SPL,75);
  for(const [n,id,extra] of [[5,4601,15],[10,4602,20]]){
    const combo=load({},[[1,1,id],[2,0,27383]]);
    assert.equal(combo.affinity.damageRace.all,n);assert.equal(combo.rates.matkRate,n+extra);
  }
  const stone=load({capsuleGarment2:true},[[490704,0],[490704,0],[1,0,27381]]);
  assert.equal(stone.affinity.resistElement.all,0);assert.equal(stone.traits.SPL,10);
  assert.equal(stone.affinity.magicAttackElement.holy,100);assert.equal(stone.affinity.magicDamageClass.all,30);
  assert.equal(stone.affinity.magicDamageElement.all,20);assert.equal(stone.extra.pen.mdefClass.all,30);
  const morocc=load({},[[420236,0],[1,0,27321]]);
  assert.equal(morocc.extra.hpRate,0);assert.equal(morocc.affinity.damageRace.all,40);
  assert.equal(morocc.affinity.damageRace.angel,35);assert.equal(morocc.rates.atkRate,10);
  for(const i of [0,1]){
    const fx=load({level:199+i,traits:{SPL:89+i}},[[1,11+i,300472]]);
    assert.equal(fx.special.smatk??0,i*15);assert.equal(fx.traits.SPL??0,i*15);
    assert.equal(fx.rates.matkRate??0,i*15);assert.equal(fx.affinity.magicDamageClass.boss,40);
  }
  const tan=load({},[[1,14,300533]]);
  assert.equal(tan.extra.hpRate,-15);assert.equal(tan.special.patk,14);assert.equal(tan.rates.atkRate,14);
  assert.equal(tan.affinity.damageClass.all,30);
  const pair=load({stats:{luk:120},traits:{CRT:100}},[[1,0,300530],[2,13,300531]]);
  assert.equal(pair.special.crate,10);assert.equal(pair.flat.critical,35);
  assert.equal(pair.rates.criticalDamage,50);assert.equal(pair.affinity.magicAttackElement.ghost,39);
});

import {readFileSync as readMineFile} from "node:fs";
test("Clock and mine weapon progression, 19 dedicated blueprints and one pool roll per enemy",()=>{
  const data=name=>JSON.parse(readMineFile(new URL("./survivor-"+name+".json",import.meta.url)));
  const weapons=data("mine-weapons"),enemies=Object.values(data("renewal-monsters").monsters);
  assert.equal(Object.keys(weapons).length,63);
  const plans=Object.values(weapons).filter(t=>t.plan);
  assert.equal(plans.length,19);
  const bases=new Set(plans.map(t=>t.fromId));
  assert.equal(bases.size,18);
  for(const id of bases){
    const drop={id,refine:0};
    assert.ok(isSpecialDrop(id)&&isCapsuleEquipment(id));
    assert.equal(autoSellRunLoot([drop],5,()=>1).count,0);
    assert.equal(autoSellRunLoot([drop],5,()=>1,0,null,true).count,1);
    assert.equal(autoSellRunLoot([{...drop,safe:true}],5,()=>1,0,null,true).count,0);
  }
  for(const {id} of plans)assert.ok(isCapsuleEquipment(id)&&!isSpecialDrop(id));
  for(const id of Object.keys(weapons).map(Number)){
    if(!bases.has(id)&&!weapons[id].plan)assert.ok(!isCapsuleEquipment(id),"Clock tower "+id);
  }
  assert.equal(new Set(plans.map(t=>t.plan)).size,19);
  const pools=enemies.filter(t=>t.MineWeapons||t.MinePlans);
  assert.equal(pools.length,16);
  assert.deepEqual(new Set(pools.flatMap(t=>t.MineWeapons??[])),bases);
  for(const m of pools){
    const pool=m.MineWeapons??m.MinePlans,key=m.MineWeapons?"equipment":"materials";
    if(m.MinePlans)assert.deepEqual(new Set(pool),new Set(plans.map(t=>t.plan)));
    const draw=(r,i,dropBonus=0)=>{
      let x=0;
      return rollRenewalDrops({...m,Drops:[],MvpDrops:[]},{},{dropBonus,rng:()=>[r,(i+.5)/pool.length][x++]})[key];
    };
    assert.deepEqual(draw(.005,0),[]);
    assert.deepEqual(draw(.009,0,1),[pool[0]]);
    for(const [i,v] of pool.entries())assert.deepEqual(draw(.004999,i),[v]);
  }
  globalThis.survivorMineWeapons=weapons;
  try{
    for(const p of plans){
      const item={uid:"a",itemId:p.fromId,refine:15,cards:[4001,null],quality:4,safe:true,affixes:["STR"]};
      const w={inventory:[item],zeny:0,raidMaterials:{[p.plan]:1}};
      const worn=new Set(),run=(state,design)=>capsuleUpgrade(state,"a",worn,design);
      assert.throws(()=>run(w,1001256));
      assert.throws(()=>run({...w,raidMaterials:{}},p.plan));
      assert.throws(()=>capsuleUpgrade(w,"a",new Set(["a"]),p.plan));
      assert.throws(()=>run({...w,inventory:[{...item,refine:9}]},p.plan),/須精煉至/);
      assert.equal(run({...w,inventory:[{...item,refine:10}]},p.plan).inventory[0].itemId,p.id);
      const next=run(w,p.plan);
      assert.deepEqual(next.inventory[0],{...conversionFields(item),itemId:p.id,cards:p.id===510106?[]:item.cards});
      if(p.id===510106)assert.deepEqual(next.cards,{4001:1});
      assert.equal(next.raidMaterials[p.plan],0);
      assert.equal(w.raidMaterials[p.plan],1);
      assert.equal(next.zeny,0);
    }
    const apply=(itemId,refine,equipmentGrade)=>capsuleGearEffects({},[{inst:{itemId,refine,equipmentGrade}}],{});
    for(const id of Object.keys(weapons).map(Number))for(const rank of ["","D","C","B","A"])for(let r=0;r<=20;r++)
      assert.doesNotMatch(JSON.stringify(apply(id,r,rank)),/null/,"finite modifiers "+id);
    assert.equal(apply(32352,9).rates.rangedDamage,5);
    for(const [key,v] of Object.entries(weapons)){
      if(!v.proc)continue;
      const id=Number(key),[kind,chance,seconds,physical,magic]=v.proc;
      assert.equal(seconds,id===28140?5:10);
      assert.equal(apply(id,8).extra.procs?.mineProcs,undefined);
      for(const type of ["weapon","magic"]){
        const capsuleProcs=apply(id,9).extra.procs;
        const game={time:3,stats:{ext:{renewalLoadout:{capsuleProcs}}},recomputeStats(){}};
        const hit={survivorAttackKind:type};
        capsuleOnHit(game,hit,1,()=>chance);
        assert.equal(game.capsuleUntil,undefined);
        capsuleOnHit(game,hit,1,()=>0);
        if(id!==550006&&kind!==type){assert.equal(game.capsuleUntil,undefined);continue}
        assert.equal(game.capsuleUntil["mine"+id],3+seconds);
        capsuleProcStats(game,game.stats,()=>({}));
        const rates=game.stats.ext.renewalLoadout.affinityRates;
        assert.deepEqual([rates.damageSize?.all??0,rates.magicDamageSize?.all??0],[physical,magic]);
        game.time+=seconds;
        capsuleExpire(game);
        assert.deepEqual(game.capsuleUntil,{});
      }
    }
    for(const sum of [13,14,17,18,21,22]){
      const pair=capsuleGearEffects({},[{inst:{itemId:510105,refine:7}},{inst:{itemId:510106,refine:sum-7}}],{});
      assert.equal(pair.rates.atkRate,10);
      assert.equal(pair.flat.aspdRate??0,sum>=14?10:0);
      assert.equal(pair.affinity.damageSize?.all??0,sum>=18?15:0);
      assert.equal(pair.extra.delay??0,sum>=22?15:0);
      assert.equal(pair.extra.skills.GC_CROSSIMPACT,sum>=22?45:sum>=18?35:20);
      assert.equal(pair.extra.skills.SHC_SHADOW_STAB,sum>=22?40:sum>=18?30:20);
    }
    // 庇佑與波洛西狐尾杖（TW 440c8d5），+11 與 C、A 階各再增加 10%。
    for(let r=0;r<=20;r++)for(const grade of ["","D","C","B","A"]){
      const base=apply(550006,r,"").extra,up=apply(550091,r,grade).extra;
      const extra=(r>=11?10:0)+({A:20,B:10,C:10}[grade]??0);
      for(const key of ["SU_CN_METEOR","SU_PICKYPECK"]){
        assert.equal(base.skills[key],r>=9?35:15);
        assert.equal(up.skills[key],(r>=9?40:20)+extra);
      }
      for(const key of ["SH_HYUN_ROKS_BREEZE","SH_HOGOGONG_STRIKE"]){
        assert.equal(base.skills[key],undefined);
        assert.equal(up.skills[key],(r>=9?30:20)+extra);
      }
    }
    const a=apply(510051,12,"B");
    assert.equal(a.extra.skills.ABC_ABYSS_SQUARE,52);
    assert.equal(a.extra.skills.ABC_FROM_THE_ABYSS,40);
    assert.equal(a.flat.aspdRate,21);
    assert.equal(a.special.smatk,2);
    assert.equal(a.affinity.magicAttackElement.all,9);
  }finally{delete globalThis.survivorMineWeapons}
});

test("element stone stacks distinct partners, once per equipment/card pair",()=>{
  const combo=(a,b,c,garment=true)=>{
    const traits={};
    const fx=capsuleGearEffects({capsuleGarment2:garment},[
      {inst:{itemId:490704,cards:[a]}},{inst:{itemId:490704,cards:[b]}},
      {inst:{itemId:480554,cards:[c]}}
    ],traits);
    return [traits.SPL,fx.affinity.magicDamageClass.all,fx.extra.pen.mdefClass?.all??0,fx.affinity.magicDamageElement?.all??0];
  };
  assert.deepEqual(combo(27161,4577,null),[10,30,0,0]);
  assert.deepEqual(combo(4577,"27161",27381),[20,60,30,20]);
  assert.deepEqual(combo(27161,"27161",27381),[15,45,30,20]);
  assert.deepEqual(combo(27161,4577,27381,false),[20,60,30,0]);
  assert.deepEqual(combo(27125,300294,4576),[20,60,30,20]);
});

import frontierItems from "./survivor-frontier.json" with {type:"json"};
import frontierMobs from "./survivor-renewal-monsters.json" with {type:"json"};
test("Zero Cell rolls the shared mine weapon chance once, before buffs",()=>{
  const rows=Object.values(frontierMobs.monsters).filter(m=>m.FrontierWeapons);
  assert.equal(rows.length,28);
  for(const [a,b,pool] of [[22510,22528,[700117,810048,650048]],[22520,22546,[570086]],[22523,22549,[580086]],[22517,22543,[620038]]]){
    for(const id of [a,b])assert.deepEqual(frontierMobs.monsters[id].FrontierWeapons,pool);
  }
  assert.deepEqual(new Set(rows.flatMap(m=>m.FrontierWeapons)),new Set([...frontierItems,...depthItems].filter(w=>w.fromId).map(w=>w.fromId)));
  for(const m of rows){
    for(const [rate,dropBonus,ok] of [[.000999,0,true],[.001,0,false],[.000999,2,true],[.001,3,false]]){
      for(const [j,weapon] of m.FrontierWeapons.entries()){
        let draw=0;
        const got=rollRenewalDrops(m,{},{rng:()=>draw++?(j+.5)/m.FrontierWeapons.length:rate,dropBonus,capsuleFactor:3,difficultyFactor:2,artifactDrop:1});
        assert.deepEqual(got.equipment,ok?[weapon]:[]);
      }
    }
  }
});
test("Selectable crowns, +10 free conversions, grade and dual-A threshold",()=>{
  const weapons=frontierItems.filter(w=>w.hat);
  assert.equal(weapons.length,20);
  for(const {fromId,hat,id,sockets,upper} of weapons){
    const result=capsuleDraw({...wallet,capsuleState:{misses:149}},hat,1,create,()=>.99);
    assert.equal(result.wallet.inventory[0].itemId,hat);
    assert.throws(()=>capsuleDraw(wallet,id,1,create));
    const item={itemId:fromId,uid:"source",refine:10,quality:4,safe:true,cards:Array(sockets).fill(4001),affixes:[{stat:"int",value:5}],equipmentGrade:"B"};
    const w={inventory:[item],zeny:0};
    const convert=source=>capsuleUpgrade({inventory:[source],zeny:0},"source",new Set(),id);
    assert.throws(()=>convert({...item,refine:9}),/精煉/);
    assert.throws(()=>capsuleUpgrade(w,"source",new Set(["source"])),/卸下/);
    assert.deepEqual(convert(item),{...w,inventory:[{...conversionFields(item),itemId:id}]});
    const effect=(r,g)=>capsuleGearEffects({capsuleRanks:{ro_abc_abyss_flame:5,ro_ab_adoramus:10}},[
      {inst:{itemId:hat,refine:r,equipmentGrade:g}},
      {slot:"weapon",inst:{itemId:id,refine:12,equipmentGrade:"A"}}],{}).extra.procs;
    const active=(r,g)=>upper==="abyss_chaser"?effect(r,g)?.slayerBonus:effect(r,g)?.frontierSet?.job;
    assert.equal(active(12,"A"),upper==="abyss_chaser"?36:upper);
    assert.ok(!active(11,"A"));assert.ok(!active(12,"B"));
  }
});

test("Dragon boots distinguish matching armor, card, unreleased headgear and LT grades",()=>{
 for(const id of [470440,470441]){
  const lt=id===470441;
  const load=(...pieces)=>{
   const traits={};
   const fx=capsuleGearEffects({},[{inst:{itemId:id,refine:12,equipmentGrade:"A"}},...pieces.map(([itemId,...cards])=>({inst:{itemId,cards}}))],traits);
   return {...fx,traits};
  };
  const single=load();
  assert.equal(single.extra.procs?.dragonBoots??0,0);
  const pair=load([410211],[1,4386]);
  assert.deepEqual(pair.traits,{POW:lt?25:15,CON:lt?25:15});
  assert.equal(pair.affinity.damageClass.all,40);
  assert.equal(pair.affinity.damageSize.all,lt?20:10);
  assert.equal(single.extra.fixed??0,lt?700:0);
  for(const armor of [450356,450358]){
   const f=load([armor]),match=armor===(lt?450358:450356);
   for(const k of ["meleeDamage","rangedDamage"])assert.equal(f.rates[k],10+(match?(lt?25:20):0));
   for(const k of ["DK_DRAGONIC_PIERCE","IG_RADIANT_SPEAR"])assert.equal(f.extra.cooldowns?.[k]??0,lt&&match?-150:0);
  }
 }
});
test("CH2 card pairs, refinement and natural stat thresholds",()=>{
  const fx=(cards,slot="acc2",refine=12,level=230,stats={},traits={})=>
    capsuleGearEffects({level,stats,traits},[{slot,inst:{itemId:1,cards,refine}}],{});
  const original=globalThis.survivorOriginalEquipment;
  try{
    for(const [WeaponLevel,SubType,total] of [[4,"Bow",25],[5,"Dagger",35],[5,"Bow",60]]){
      globalThis.survivorOriginalEquipment={1:{WeaponLevel,SubType}};
      for(const [id,key,stat] of [[300768,"damage","patk"],[300769,"magicDamage","smatk"]]){
        const f=fx([id,id+2,300772],"weapon");
        assert.equal(f.affinity[key+"Element"].fire,total);
        assert.equal(f.affinity[key+"Race"].formless,total);
        assert.deepEqual(f.affinity[key+"Size"],{medium:total,large:total});
        assert.equal(f.extra.hpRate,2);
        assert.equal(f.special[stat]??0,total===60?7:0);
      }
    }
  }finally{globalThis.survivorOriginalEquipment=original}
  assert.equal(fx([300764,4583],"head_top",10).affinity.damageElement.poison,35);
  assert.equal(fx([300761,4583],"head_top",9).affinity.magicDamageElement.poison,25);
  assert.equal(fx([300777]).affinity.damageElement.undead,20);
  assert.equal(fx([300781]).affinity.magicDamageElement.undead,15);
  assert.equal(fx([300762,300780,300773]).rates.hitDamage,56);
  assert.equal(fx([300773]).rates.meleeDamage,28);
  assert.equal(fx([300763],"garment",0,230,{dex:120},{CON:100}).rates.hitDamage,55);
  assert.equal(fx([300782]).rates.criticalDamage,-25);
  assert.equal(fx([300783],"armor",12,230,{},{POW:90}).rates.atkRate,15);
  assert.equal(fx([300775],"acc2",0,230,{dex:70}).extra.noSizeFix,true);
  assert.equal(fx([300775],"acc1").rates.rangedDamage,undefined);
  for(const left of [300765,300766,300778]){
    const right=left===300765?300776:left+1;
    const f=capsuleGearEffects({},[{slot:"acc1",inst:{itemId:1,cards:[left]}},{slot:"acc2",inst:{itemId:2,cards:[right]}}],{});
    if(left===300765){assert.equal(f.extra.cast,10);assert.equal(f.extra.delay,8)}
    else assert.equal(f.rates.hitDamage,10);
  }
  const ctx={capsuleProcs:fx([300774]).extra.procs};
  assert.equal(capsuleAutocasts(ctx,{src:"basic"},"basic",()=>.119)[0].skill,"AG_CRIMSON_ARROW");
  assert.equal(capsuleAutocasts(ctx,{src:"basic",survivorWeaponRange:"ranged"},"basic",()=>0).length,0);
});
test("Akhet headgear and shoe cards apply the proper target and refine thresholds",()=>{
  const fx=(card,refine)=>capsuleGearEffects({},[{slot:card===300561?"shoes":"head_top",inst:{itemId:1,cards:[card],refine}}],{});
  for(const r of [6,7,8,9,10,11]){
    const shoes=fx(300561,r);
    assert.equal(shoes.rates.atkRate,8);
    assert.equal(shoes.affinity.damageRace?.angel??0,r>=9?20:r>=7?12:0);
    for(const [id,element] of [[300562,"earth"],[300564,"water"]]){
      const hat=fx(id,r);
      assert.equal(hat.special.patk,7);
      assert.deepEqual(hat.affinity.damageElement,{[element]:r>=10?20:12});
    }
    const magic=fx(300563,r);
    assert.equal(magic.special.smatk,5);
    assert.deepEqual(magic.affinity.magicDamageElement,{wind:r>=10?15:7});
  }
});
test("Guide of Dead cannot be inserted in a left accessory",()=>{
  const both={uid:"both",itemId:490669};
  assert.equal(capsuleSlotAllowed({id:28510},"acc1"),false);
  assert.equal(capsuleSlotAllowed({id:28510},"acc2"),true);
  assert.equal(capsuleCardFits({equipped:{}},{...both,cards:[300765]},300776),false);
  assert.equal(capsuleCardFits({equipped:{}},{...both,cards:[300776]},300765),false);
  assert.equal(capsuleCardFits({equipped:{}},{...both,cards:[300765]},300766),false);
  assert.equal(capsuleCardFits({equipped:{}},{uid:"left",itemId:490097},300565),false);
  assert.equal(capsuleCardFits({equipped:{acc1:"both"}},both,300565),false);
  assert.equal(capsuleCardFits({equipped:{acc1:"both"}},both,4144),true);
  assert.equal(capsuleCardFits({equipped:{acc2:"both"}},both,300565),false);
});
test("Guide of Dead depends on the right accessory, base STR and level independently",()=>{
  for(const slot of ["acc1","acc2"])for(const level of [229,230])for(const str of [69,70]){
    const fx=capsuleGearEffects({level,stats:{str}},[{slot,inst:{itemId:1,cards:[300565]}}],{});
    const right=slot==="acc2";
    assert.equal(fx.rates.meleeDamage??0,right?(level>=230?70:25):0);
    assert.equal(fx.rates.rangedDamage??0,0);
    assert.equal(fx.extra.hpRate??0,right?-20:0);
    assert.equal(!!fx.extra.noSizeFix,right&&str>=70);
    assert.equal(fx.stats.vit??0,right&&level>=230?-20:0);
  }
});
test("Temple size cards in the offhand depend on the right-hand weapon level",()=>{
 const saved=globalThis.survivorOriginalEquipment;
 try{
  globalThis.survivorOriginalEquipment={1:{WeaponLevel:4},2:{WeaponLevel:5}};
  for(const [main,off,amount] of [[2,1,20],[1,2,10]]){
   for(const [id,key] of [[300519,"damageSize"],[300520,"magicDamageSize"]]){
    const fx=capsuleGearEffects({},[{slot:"shield",inst:{itemId:off,cards:[id]}},{slot:"weapon",inst:{itemId:main}}],{});
    assert.deepEqual(fx.affinity[key],{medium:amount,large:amount});
    for(const SubType of ["Bow","Dagger","2hSword","Grenade"]){
     globalThis.survivorOriginalEquipment[main].SubType=SubType;
     const bonus=amount===20&&SubType!=="Dagger";
     const pair=capsuleGearEffects({},[{slot:"weapon",inst:{itemId:main,cards:[id-13,id-13,id]}}],{});
     assert.deepEqual(pair.affinity[key],{small:2*amount,medium:amount,large:amount,all:bonus?40:15});
     assert.equal(pair.special[id===300519?"patk":"smatk"]??0,bonus?5:0);
    }
   }
  }
 }finally{
  if(saved===undefined)delete globalThis.survivorOriginalEquipment;
  else globalThis.survivorOriginalEquipment=saved;
 }
});
test("Temple cards: individual refine, stat and damage category thresholds",()=>{
 const effect=(id,r,stats={},traits={})=>capsuleGearEffects({stats,traits},[{inst:{itemId:1,refine:r,cards:[id]}}],{});
 for(let r=0;r<=20;r++){
  for(const [id,race,mag] of [[300505,"brute",false],[300509,"insect",false],[300511,"undead",false],[300514,"dragon",false],[300516,"formless",false],[300518,"dragon",true]]){
   const f=effect(id,r);
   assert.equal(f.rates[mag?"matkRate":"atkRate"],mag?5:8);
   assert.equal(f.affinity[mag?"magicDamageRace":"damageRace"]?.[race]??0,r>=9?(mag?17:20):r>=7?(mag?10:12):0);
  }
  for(const id of [300515,300517,300521,300522]){
   const f=effect(id,r),value=10+7*Math.floor(r/3);
   assert.equal(f.flat.flee,30);
   if(id<300520){
    assert.equal(f.flat.critical,-15);
    assert.equal(f.rates[id===300515?"meleeDamage":"rangedDamage"],value);
   }else{
    assert.equal(f.extra.cast,-15);
    const elements=id===300521?"fire neutral holy dark ghost":"wind water earth poison undead";
    assert.deepEqual(f.affinity.magicAttackElement,Object.fromEntries(elements.split(" ").map(k=>[k,value])));
   }
  }
  const f=effect(300523,r);
  assert.equal(f.flat.critical,r>=11?16:r>=9?10:5);
  assert.equal(f.rates.criticalDamage,12);
  assert.equal(effect(300528,r).extra.hpRate,r>=14?12:r>=10?10:7);
  assert.equal(effect(300531,r).affinity.magicAttackElement?.ghost??0,r*3);
 }
 for(const n of [9,10,99,100,119,120,130]){
  for(const [id,key] of [[300524,"str"],[300525,"dex"],[300529,"int"]]){
   const magic=key==="int",f=effect(id,0,{[key]:n,luk:n});
   assert.equal(f.flat.flee,30);assert.equal(f.extra.hpRate,-7);
   assert.equal(f.special[magic?"smatk":"patk"],10);
   assert.equal(f.rates[magic?"matkRate":"atkRate"]??0,2*Math.floor(n/10));
   assert.equal(f.flat.critical??0,magic||n<10?0:-3*Math.floor(n/10));
  }
  for(const CRT of [99,100]){
   const f=effect(300530,0,{luk:n},{CRT});
   assert.equal(f.flat.critical,n>=120?35:25);
   assert.equal(f.special.crate,CRT>=100?10:5);
   assert.equal(f.rates.criticalDamage??0,CRT>=100?50:0);
  }
 }
});
test("Dimension conversions preserve gear and reject other weapon categories",()=>{
 const choices=frontierItems.filter(w=>w.dimension);
 assert.equal(choices.length,20);
 for(const w of choices){
  const item={uid:"w",itemId:w.fromId,refine:10,equipmentGrade:"A",cards:[4001],affixes:[{stat:"agi",value:5}]};
  const convert=id=>capsuleUpgrade({inventory:[item],zeny:0},"w",new Set(),id);
  assert.equal(frontierItems.find(x=>x.id===item.itemId).subtype,w.id===840039?"Rifle":w.subtype);
  assert.deepEqual(convert(w.id),{inventory:[{...conversionFields(item),itemId:w.id,cards:[4001,...Array(w.sockets-1).fill(null)]}],zeny:0});
  assert.throws(()=>convert(choices.find(x=>x.subtype!==w.subtype).id));
 }
});
test("Dimension book requires +12 A, both ranks and permanent sky",()=>{
 for(const [refine,equipmentGrade,rank,ok] of [[11,"A",5,false],[12,"B",5,false],[12,"A",4,false],[12,"A",5,true]]){
  const character={capsuleRanks:{ro_ske_dawn_break:rank,ro_ske_midnight_kick:5}};
  const effect=capsuleGearEffects(character,[{inst:{itemId:540115,refine,equipmentGrade}}],{});
  const capsuleProcs=effect.extra.procs;
  assert.equal(!!capsuleProcs?.dimension,ok);
  for(const until of [150,Infinity]){
   const stats={ext:{renewalLoadout:{capsuleProcs}}};
   capsuleProcStats({time:500,survivorRenewalBuffs:new Map([["ro_ske_enchanting_sky",{until}]])},stats,()=>({}));
   const ctx=stats.ext.renewalLoadout,active=ok&&until>500;
   assert.equal(ctx.damageRates?.hitDamage??0,active?15:0);
   for(const k of ["SKE_DAWN_BREAK","SKE_MIDNIGHT_KICK"])assert.equal(ctx.skillWeapons?.skills[k]??0,active?48:0);
  }
 }
});
test("TW skill keys, refinement gates and boss-only card combos",()=>{
 for(let r=0;r<=20;r++){
   const lion=combo({},[470187],[480149,r]).extra;
   assert.equal(lion.skills?.SR_HOWLINGOFLION??0,20*Math.floor(r/2));
   assert.equal(lion.cooldowns.SR_HOWLINGOFLION,r>=12?-8000:-3000);
   const boots=combo({},[470129,r,4441]).extra;
   assert.equal(boots.cooldowns.WL_TELEKINESIS_INTENSE,-120000);
   assert.equal(boots.skills.AG_SOUL_VC_STRIKE??0,r>=12?20:0);
   assert.equal(boots.skills.CD_FRAMEN,r>=12?35:15);
   assert.equal(boots.skills.WL_SOULEXPANSION,undefined);
   const faith=combo({upperJob:"arch_mage"},[400401,r,4556]).extra;
   assert.equal(faith.cooldowns.WL_COMET,-20000);
   assert.equal(faith.skills?.WL_COMET??0,7*Math.floor(r/2));
   assert.equal(combo({},[400401,r,4556]).extra.cooldowns,undefined);
 }
 const cape=combo({},[480452,0],[490704,0,4145]);
 assert.deepEqual(cape.affinity.damageClass,{boss:20});
 assert.equal(cape.affinity.resistElement.undead,50);
 assert.equal(cape.affinity.resistRace?.undead,undefined);
 assert.equal(combo({},[480601,9],[490704,0,300382]).affinity.magicDamageRace.all,30);
});
test("Frontier pair: +12 and A bonus checkpoints for every class",()=>{
 const cases=[
  [400975,600071,"DK_SERVANTWEAPON",80,"DK_HACKANDSLASHER",60],
  [400976,530072,"IG_IMPERIAL_CROSS",91,"IG_OVERSLASH",71],
  [400978,590107,"BO_DUST_EXPLOSION",91,"BO_EXPLOSIVE_POWDER",71],
  [400979,610085,"SHC_SAVAGE_IMPACT",90,"SHC_CROSS_SLASH",50],
  [400980,510192,"ABC_FROM_THE_ABYSS",75,"ABC_ABYSS_FLAME",50],
  [400981,640064,"AG_CRIMSON_ARROW",90,"AG_ALL_BLOOM",60],
  [400984,560081,"IQ_BLAZING_FLAME_BLAST",85,"IQ_EXPOSION_BLASTER",65],
  [400985,700119,"WH_GALESTORM",90,"WH_CRESCIVE_BOLT",65],
  [400989,540111,"SKE_SKY_SUN",85,"SKE_SUNSET_BLAST",65]
 ];
 for(const [hat,weapon,main,a,second,b] of cases){
   const pieces=[hat,weapon].map(itemId=>({inst:{itemId,refine:12,equipmentGrade:"A"}}));
   const f=capsuleGearEffects({},pieces,{});
   assert.equal(f.extra.skills[main],a,main);
   assert.equal(f.extra.skills[second],b,second);
   assert.equal(f.extra.hpRate,5);
   if(hat===400979)assert.equal(f.extra.skills.SHC_ETERNAL_SLASH,45);
   assert.deepEqual(f,capsuleGearEffects({},pieces.reverse(),{}));
 }
});
test("Persistent Frontier bonuses use live status and learned ranks without an extra timer",()=>{
 for(const [job,id,skills] of [
  ["biolo","ro_bo_researchreport",["ro_bo_explosive_powder"]],
  ["sky_emperor","ro_ske_enchanting_sky",["ro_ske_sky_sun","ro_ske_sunset_blast"]]
 ]){
  const upperRanks=Object.fromEntries(skills.map(key=>[key,5]));
  const ctx={capsuleProcs:{frontierSet:{job,refine:12}},upperRanks};
  const g={time:3600,survivorRenewalBuffs:new Map([[id,{until:Infinity}]])};
  const bonus=()=>{
   const stats={ext:{renewalLoadout:ctx}};
   capsuleProcStats(g,stats,()=>({}));
   const fx=stats.ext.renewalLoadout;
   return job==="biolo"?fx.damageRates?.meleeDamage:fx.traits?.crate;
  };
  assert.equal(bonus(),job==="biolo"?96:10);
  for(const key of skills){
   upperRanks[key]=4;assert.equal(bonus(),undefined);
   upperRanks[key]=5;
  }
  g.survivorRenewalBuffs.delete(id);
  assert.equal(bonus(),undefined);
 }
});
test("Temporary set buffs expire without changing the permanent loadout",()=>{
 for(const job of ["biolo","windhawk","inquisitor","sky_emperor","arch_mage"]){
  const ctx={capsuleProcs:{frontierSet:{job,refine:12}},traits:{crate:2},capsuleCri:4};
  const run=time=>{
    const stats={ext:{renewalLoadout:ctx}};
    const id={biolo:"ro_bo_researchreport",sky_emperor:"ro_ske_enchanting_sky"}[job];
    ctx.upperRanks={ro_bo_explosive_powder:5,ro_ske_sky_sun:5,ro_ske_sunset_blast:5};
    capsuleProcStats({time,capsuleUntil:{frontierSet:id?Infinity:15},survivorRenewalBuffs:new Map([[id,{until:15}]])},stats,()=>({}));
    return stats.ext.renewalLoadout;
  };
  const x=run(14);
  if(job==="biolo")assert.deepEqual(x.damageRates,{hitDamage:24,meleeDamage:96});
  if(job==="windhawk")assert.deepEqual([x.capsuleCri,x.traits.crate,x.damageRates.criticalDamage],[40,14,48]);
  if(job==="inquisitor")assert.deepEqual([x.capsuleCri,x.traits.crate,x.damageRates.rangedDamage],[28,14,60]);
  if(job==="sky_emperor")assert.deepEqual([x.capsuleCri,x.traits.crate],[19,12]);
  if(job==="arch_mage"){
   assert.equal(x.frontierMagic,true);
   assert.deepEqual(x.affinityRates.magicDamageElement,{wind:15,water:15});
   assert.deepEqual(x.affinityRates.magicAttackElement,{earth:15,fire:15});
  }
  const end=run(15);
  assert.equal(end.capsuleCri,4);assert.equal(end.traits.crate,2);
  assert.deepEqual(end.damageRates,{});
  assert.deepEqual(end.affinityRates,{});
 }
});

import yorDrops from "./survivor-renewal-drop-items.json" with {type:"json"};
import {mvpCardId as captainMainCard} from "./survivor-renewal-drops.mjs";
test("幽靈船的船長獨立卡池與原卡保底",()=>{
 const m=depthRaids.monsters[22370],items={...yorDrops.items,...depthRaids.items};
 assert.equal(captainMainCard(m,items),300532);
 const ids=Array.from({length:18},(_,i)=>300585+i);
 const roll=(n,bonus=0)=>rollRenewalDrops(m,items,{rng:()=>n,dropBonus:bonus}).cards;
 assert.deepEqual(roll(.04999),ids);assert.deepEqual(roll(.05),[]);
 assert.deepEqual(roll(.14999,2),ids);assert.deepEqual(roll(.15,2),[]);
 let k=0;
 assert.deepEqual(rollRenewalDrops(m,items,{rng:()=>k++%2?.04:.9}).cards,ids.filter((_,i)=>!(i%2)));
});
test("兩頂耶斯卡夫冠冕、武器精煉與 A 階超過 +10 套卡、權能觸發",()=>{
 for(const magic of [false,true]){
  const itemId=magic?400724:400723,card=magic?300593:300585,key=magic?"AG_ALL_BLOOM":"DK_HACKANDSLASHER";
  const calc=(refine,equipmentGrade="A",cid=card,enchantments=[])=>capsuleGearEffects({level:250},[
    {slot:"head_top",inst:{itemId,refine,equipmentGrade,enchantments}},
    {slot:"weapon",inst:{itemId:1102,refine:8,cards:[cid]}}],{});
  assert.equal(calc(9).extra.skills[key],8);
  assert.equal(calc(10,"B").extra.skills[key],8);
  assert.equal(calc(10).extra.skills[key],8);
  assert.equal(calc(12).extra.skills[key],32);
  assert.equal(calc(12,"A",magic?300585:300593).extra.skills[magic?"DK_HACKANDSLASHER":"AG_ALL_BLOOM"],8);
  const fx=calc(12,"A",card,[4704,313417,magic?313427:313426]);
  assert.equal(fx.extra.hp,1800);assert.equal(fx.extra.fixed,500);
  assert.equal(fx.extra[magic?"shadowMresPierce":"shadowResPierce"],10);
  assert.equal(fx.special[magic?"smatk":"patk"],15);
  assert.equal(fx.extra.atk,90);assert.equal(fx.extra.matk,90);
  assert.equal(fx.extra.delay,12);assert.equal(fx.extra.cast,magic?22:12);
  const g={stats:{ext:{renewalLoadout:{capsuleProcs:fx.extra.procs}}},time:1,recomputeStats(){}};
  const hit={survivorAttackKind:magic?"magic":"weapon"};
  capsuleOnHit(g,hit,1,()=>.05);assert.equal(g.capsuleUntil,undefined);
  capsuleOnHit(g,hit,1,()=>.049);assert.equal(g.capsuleUntil[magic?"bailiff":"arbiter"],11);
  capsuleProcStats(g,g.stats,()=>({}));
  for(const suffix of ["Race","Size","Class","Element"])assert.equal(g.stats.ext.renewalLoadout.affinityRates[(magic?"magicDamage":"damage")+suffix].all,20);
 }
});
import depthItems from "./survivor-depth-gear.json" with {type:"json"};
import depthRaids from "./survivor-raids.json" with {type:"json"};
import depthMobs from "./survivor-renewal-monsters.json" with {type:"json"};
test("深層深淵單抽與黯淡冰晶固定千分之一單抽",()=>{
 for(let i=22252;i<=22261;i++){
  const m=depthMobs.monsters[i];
  assert.deepEqual([...m.DepthWeapons].sort(),depthItems.filter(t=>t.series==="depth").map(t=>t.id).sort());
  assert.equal(m.DepthWeapons.length,40);
  assert.deepEqual(rollRenewalDrops(m,{},{rng:()=>.005}).equipment,[]);
  for(const [j,id] of m.DepthWeapons.entries()){
   let n=0;
   assert.deepEqual(rollRenewalDrops(m,{},{rng:()=>n++?(j+.5)/m.DepthWeapons.length:.004999}).equipment,[id]);
  }
 }
 for(const id of [21531,21981]){
  const m=depthRaids.monsters[id],pool=m.GlacierGear;
  assert.deepEqual(pool,depthItems.filter(x=>x.series==="glacier"&&!!x.subtype===(id===21531)).map(t=>t.id));
  assert.equal(pool.length,id===21531?28:6);
  for(const bonus of [0,2]){
   const opts={dropBonus:bonus,artifactDrop:bonus,capsuleFactor:3};
   assert.deepEqual(rollRenewalDrops(m,{},{...opts,rng:()=>.001}).equipment,[]);
   for(const [index,item] of pool.entries()){
    let n=0;
    assert.deepEqual(rollRenewalDrops(m,{},{...opts,rng:()=>n++?(index+.5)/pool.length:.000999}).equipment,[item]);
   }
  }
 }
});
test("特殊裝備分類獨立於轉蛋資格，時隙雙刃不附詞條",()=>{
 for(const t of depthItems){
  assert.ok(isCapsuleEquipment(t.id),t.name);
  const draw=()=>capsuleDraw({...wallet,capsuleState:{misses:149}},t.id,1,create,()=>.99).wallet;
  if(t.from||!["gap","ring","rune","yorscalp","morocc","garnet","asprika","radiance","sky","curse","strategy"].includes(t.series)||[510166,510172].includes(t.id)){assert.throws(draw);continue}
  const next=draw();
  if(t.series==="gap")for(const part of next.inventory){
    assert.ok(!part.quality);assert.equal(part.safe,true);
    assert.deepEqual(part.affixes??[],[]);
  }
  assert.deepEqual(next.inventory.map(w=>w.itemId),t.id===510165?[510165,510166]:t.id===28789?[28789,510172]:[t.id]);
  assert.equal(next.mvpCapsules,299);assert.equal(next.capsuleState.misses,0);
 }
});
test("次元套裝雙 A 門檻、黯淡冰晶精煉與雙手加成",()=>{
 const fx=(...items)=>capsuleGearEffects({},items.map(([slot,itemId,equipmentGrade="A"])=>({slot,inst:{itemId,refine:12,equipmentGrade,cards:[]}})),{});
 const dk=grade=>fx(["weapon",600054],["head_top",400529,grade]);
 assert.equal(dk("B").extra.skills.RK_IGNITIONBREAK,undefined);
 assert.equal(dk("A").extra.skills.RK_IGNITIONBREAK,72);
 assert.equal(dk("A").extra.cooldowns.DK_HACKANDSLASHER,-200);
 const ice=fx(["armor",450270],["garment",480283],["shoes",470197],["weapon",600030]);
 assert.equal(ice.extra.atk,252);assert.equal(ice.affinity.damageElement.all,20);
});

const depthEffect=(...rows)=>capsuleGearEffects({},rows.map(([slot,itemId,refine=12,equipmentGrade="A",enchantments])=>({slot,inst:{itemId,refine,equipmentGrade,enchantments,cards:[]}})),{});
test("時間裂縫與次元逐把確認冠冕配對、錯配、雙 A 與精煉總和",()=>{
 const sets=[
 [530060,400530,"LG_CANNONSPEAR",45,2],[560072,400538,"IQ_EXPOSION_BLASTER",25,1],
 [640054,400535,"AG_MYSTERY_ILLUSION",45,1],[630049,400529,"DK_HACKANDSLASHER",20,1],
 [700108,400539,"WH_CRESCIVE_BOLT",15,0],[540094,400543,"SKE_SKY_MOON",30,1],
 [28785,400534,"ABC_ABYSS_SQUARE",25,0],[500107,400532,"BO_EXPLOSIVE_POWDER",25,1],
 [600054,400529,"RK_IGNITIONBREAK",0,3],[610064,400533,"GC_CROSSIMPACT",85,0],
 [610065,400533,"SHC_ETERNAL_SLASH",0,1],[630041,400529,"DK_DRAGONIC_BREATH",0,1],
 [640049,400535,"AG_SOUL_VC_STRIKE",45,1],[640050,400535,"AG_SOUL_VC_STRIKE",45,1],
 [700092,400534,"ABC_CHAIN_REACTION_SHOT",45,1],[700093,400539,"SN_SHARPSHOOTING",0,2],
 [700094,400539,"WH_HAWKBOOMERANG",45,1],[500092,400530,"LG_RAYOFGENESIS",45,1],
 [500093,400532,"BO_MAYHEMIC_THORNS",0,1],[510139,400534,"ABC_ABYSS_DAGGER",45,1],
 [550130,400537,"AB_ADORAMUS",45,2],[540081,400537,"CD_EFFLIGO",45,1],
 [530054,400530,"LG_OVERBRAND",45,2],[540082,400543,"SKE_MIDNIGHT_KICK",45,1],
 [540083,400543,"SKE_NOON_BLAST",45,1],[560060,400538,"IQ_SECOND_FLAME",0,1],
 [560061,400538,"IQ_MASSIVE_F_BLASTER",45,1],[590080,400532,"GN_CART_TORNADO",45,2]];
 for(const [id,crown,key,base,m] of sets){
  for(const [wg,hg] of [["A","B"],["B","A"],["A","A"]]){
   const w=["weapon",id,11,wg],h=["head_top",crown,9,hg];
   const value=(...args)=>depthEffect(...args).extra.skills?.[key]??0;
   assert.equal(value(w,h)-value(w)-value(h),base+(wg===hg?20*m:0),String(id));
   const wrong=["head_top",crown===400530?400529:400530];
   assert.equal(value(w,wrong)-value(w)-value(wrong),0,String(id));
   assert.equal(depthEffect(w,h).extra.procs?.depthWeapon,wg===hg?id:undefined);
  }
 }
 const a=["weapon",510165,11],h=["head_top",400533,9];
 const bonus=(grade)=>depthEffect(a,h,["shield",510166,10,grade]).extra.skills.SHC_ETERNAL_SLASH;
 assert.equal(bonus("A")-bonus("B"),30);
 assert.equal(depthEffect(["weapon",500092],["head_top",400530]).extra.cooldowns.LG_RAYOFGENESIS,-1500);
});
test("九枚時間次元戒指的冠冕技能加成",()=>{
 for(const [id,hat,key] of [[490905,400535,"AG_SOUL_VC_STRIKE"],[490958,400529,"RK_DRAGONBREATH"],[490959,400530,"LG_RAYOFGENESIS"],[490960,400534,"ABC_ABYSS_DAGGER"],[490964,400538,"SR_TIGERCANNON"],[490965,400533,"GC_CROSSIMPACT"],[490974,400532,"GN_CART_TORNADO"],[491015,400539,"SN_SHARPSHOOTING"],[491055,400543,"SKE_DAWN_BREAK"]]){
  const r=["acc1",id],h=["head_top",hat];
  const value=(...args)=>depthEffect(...args).extra.skills?.[key]??0;
  assert.equal(value(r,h)-value(r)-value(h),[490905,490960,491055].includes(id)?15:70,String(id));
 }
});
test("黯淡冰晶 13 把武器與物魔兩套防具逐階檢查",()=>{
 for(const m of [0,1])for(const {id} of depthItems.filter(a=>a.series==="glacier"&&a.subtype)){
  const armor=[["armor",450270+m],["garment",480283+m],["shoes",470197+m]];
  const base=depthEffect(...armor),key=m?"smatk":"patk",stat=m?"matk":"atk";
  for(const [grade,n] of [["D",0],["C",6],["B",11],["A",15]]){
   const result=depthEffect(...armor,["weapon",id,11,grade]);
   assert.equal(result.special[key]-base.special[key],n);
   assert.equal(result.extra[stat]-base.extra[stat],30);
   assert.equal(result.affinity[m?"magicDamageElement":"damageElement"]?.all??0,grade==="A"&&[600030,610041,630019,640034,700059].includes(id)?20:0);
  }
 }
});
test("雪花魔力的技能增傷門檻與近戰普攻隕石術",()=>{
 const fx=(id,r)=>depthEffect(["weapon",540056,r,"A",[id]]).extra;
 for(const [id,k] of [[311244,"SJ_SOLARBURST"],[311245,"SJ_NEWMOONKICK"],[311246,"SJ_FALLINGSTAR"],[311256,"NJ_KAMAITACHI"],[311257,"NJ_HUUJIN"],[311226,"SO_DIAMONDDUST"],[311231,"AB_JUDEX"]]){
  assert.deepEqual([0,3,8,9,11,12].map(r=>fx(id,r).skills[k]),[20,30,40,70,90,100]);
 }
 assert.equal(fx(311228,12).skills.SO_EARTHGRAVE,80);
 assert.equal(fx(311297,12).skills.EM_LIGHTNING_LAND,35);
 assert.equal(fx(311340,12).skills.HN_HELLS_DRIVE,35);
 const {skills,procs}=fx(311221,11);
 assert.equal(skills.WZ_METEOR,75);
 const casts=(n,hit={})=>capsuleAutocasts({capsuleProcs:procs},{src:"basic",...hit},"basic",()=>n);
 assert.deepEqual(casts(.06999),[{skill:"WZ_METEOR",level:7}]);
 assert.deepEqual(casts(.07),[]);
 for(const hit of [{survivorWeaponRange:"ranged"},{survivorEquipmentProc:true},{src:"skill"}])assert.deepEqual(casts(0,hit),[]);
});

test("Accessory sides and legacy shared card refunds are idempotent",()=>{
  const ids={acc1:[300211,300220,27170,300218,300367,300368,300447,27180,300019,300006,300448,300369,300371],acc2:[300223,27171,27363,300365,300366,300449,300468,300467,300469,300020,300470,300464]};
  for(const [side,list] of Object.entries(ids))for(const id of list){
    assert.equal(capsuleCardSide(id),side);
    const wallet={cards:{[id]:4},inventory:["left","right","free"].map(uid=>({uid,itemId:490704,refine:12,cards:[id]}))};
    const roster=[{equipped:{acc1:"left"}},{equipped:{acc2:"right"}}];
    for(let i=0;i<2;i++)assert.equal(capsuleCardFits(roster[i],wallet.inventory[i],id),false);
    assert.ok(capsuleReturnWrongCards(wallet,roster));
    assert.deepEqual(wallet.inventory.map(item=>item.cards[0]),[null,null,null]);
    assert.ok(wallet.inventory.every(item=>item.refine===12));
    assert.equal(capsuleReturnWrongCards(wallet,roster),false);
    assert.equal(wallet.cards[id],7);
    for(const [itemId,expected] of [[490097,"acc1"],[490818,"acc1"],[491101,"acc2"],[28510,"acc2"],[980106,"acc2"]])
      assert.equal(capsuleCardFits({equipped:{}},{uid:"test",itemId},id),side===expected);
  }
});

test("絕望之神夢羅克兩張獨立使徒卡，不取代本體保底",()=>{
 const m=depthRaids.monsters[3097],items={...yorDrops.items,...depthRaids.items};
 assert.equal(captainMainCard(m,items),27321);
 for(const [a,b,expected] of [[.099,.1,[27322]],[.1,.099,[27323]],[.099,.099,[27322,27323]],[.1,.1,[]]]){
   const rolls=[.9,a,b];
   assert.deepEqual(rollRenewalDrops(m,items,{rng:()=>rolls.shift()??.9}).cards,expected);
 }
});
test("深紅套裝的精煉、階級、基本素質、職業與同名飾品條件",()=>{
 const wear=(ids,c={},refine=12,equipmentGrade="A")=>capsuleGearEffects(c,ids.map(itemId=>({inst:{itemId,cards:[],refine,equipmentGrade}})),{});
 const original=wear([470127,490103,490189],{job:"super_novice",stats:{str:32,luk:16,int:48,dex:24}});
 assert.equal(original.rates.atkRate,18);assert.equal(original.rates.matkRate,19);
 assert.equal(original.rates.meleeDamage,2);assert.equal(original.rates.rangedDamage,2);
 assert.equal(original.affinity.magicAttackElement.all,6);
 assert.equal(original.affinity.resistElement.neutral,22);
 assert.equal(original.affinity.resistElement.all,10);
 assert.equal(original.affinity.resistElement.fire,10);
 const mixed=wear([470199,490103,490189]);
 assert.equal(mixed.affinity.resistElement.neutral,27);
 assert.equal(mixed.affinity.resistElement.fire,19);
 assert.equal(mixed.affinity.resistElement.all,15);
 for(const id of [490103,490467])for(const upperJob of ["warlock","arch_mage","sorcerer"]){
   const capsuleProcs=wear([id],{upperJob}).extra.procs;
   assert.equal(capsuleMaxMatk({stats:{ext:{renewalLoadout:{capsuleProcs}}}}),upperJob==="sorcerer");
 }
 const lt=wear([470199,490467,490468],{traits:{POW:58,SPL:51}},13);
 assert.equal(lt.rates.rangedResistance,10);
 assert.equal(lt.affinity.resistRace.demihuman,3);
 assert.equal(lt.affinity.resistElement.all,32);
 assert.equal(lt.affinity.resistElement.fire,19);
 assert.equal(lt.affinity.resistElement.neutral,10);
 assert.equal(lt.extra.delay,20);assert.equal(lt.extra.fixed,1000);
 assert.equal(wear([490467,490468]).rates.rangedResistance,15);
 assert.equal(wear([490103,490468]).rates.rangedResistance,10);
 assert.equal(wear([490467,490467]).rates.atkRate,24);
});
test("深紅右墜改成通用 LT 時僅退限定卡，不更動原錢包或重複退卡",()=>{
 const item={uid:"g",itemId:490103,cards:[300223],safe:true};
 const source={inventory:[item],cards:{300223:2},capsuleState:{bag:{1001256:1}}};
 const next=capsuleUpgrade(source,"g",new Set());
 assert.equal(source.cards[300223],2);assert.deepEqual(item.cards,[300223]);
 assert.deepEqual(next.inventory[0].cards,[null]);
 assert.equal(next.cards[300223],3);
 assert.equal(capsuleReturnWrongCards(next,[]),false);
});
test("阿斯富力咖改造 10 片，新飾品 1 片，未精煉鞋子仍禁止改造",()=>{
 for(const [itemId,to,cost] of [[2541,480115,10],[490103,490467,1],[490189,490468,1],[470127,470199,1]]){
  const item={uid:"g",itemId,cards:itemId===2541?[]:[27322],safe:true};
  const upgrade=n=>capsuleUpgrade({inventory:[item],capsuleState:{bag:{1001256:n}}},"g",new Set());
  if(itemId===470127){assert.throws(()=>upgrade(10),/精煉/);item.refine=10}
  assert.throws(()=>upgrade(cost-1),/碎片不足/);
  const next=upgrade(cost);
  assert.equal(next.capsuleState.bag[1001256],0);
  assert.deepEqual(next.inventory,[{...item,itemId:to,cards:itemId===2541?[null]:item.cards}]);
 }
});
test("普通連通之環只用一顆碎片改造，保留使徒卡，LT 不可重複改造",()=>{
 const item={uid:"ring",itemId:490088,cards:[27322],safe:true};
 const w={inventory:[item],capsuleState:{bag:{1001256:2}}};
 const fx=capsuleGearEffects({},[{slot:"acc1",inst:item}],{});
 assert.deepEqual([fx.rates.matkRate,fx.affinity.damageClass.all,fx.extra.hpRate],[5,5,15]);
 assert.throws(()=>capsuleUpgrade({inventory:[item]},"ring",new Set()),/碎片不足/);
 const out=capsuleUpgrade(w,"ring",new Set());
 assert.equal(out.capsuleState.bag[1001256],1);
 assert.deepEqual(out.inventory,[{...item,itemId:490452}]);
 assert.throws(()=>capsuleUpgrade(out,"ring",new Set()),/無法再提升/);
});
test("絕望的連通之環-LT、忠誠僕人、使徒卡及第三槽條件",()=>{
 const fx=(stone,cards=[],servant=false)=>capsuleGearEffects({},[
  {slot:"acc1",inst:{itemId:490452,enchantments:[4700,310692,stone],cards:[cards[0]]}},
  {slot:"acc2",inst:{itemId:490097,cards:[cards[1]]}},
  {slot:"shoes",inst:{itemId:1,refine:12,cards:[cards[2]]}},
  ...(servant?[{slot:"head_low",inst:{itemId:420236,cards:[]}}]:[])
 ],{});
 const x=fx(313058,[27322,27323],true);
 for(const key of ["damage","magicDamage"]){
   assert.equal(x.affinity[key+"Race"].all,15);
   assert.equal(x.affinity[key+"Size"].all,15);
   assert.equal(x.affinity[key+"Class"].all,33);
 }
 assert.equal(x.extra.hpRate,35);
 assert.equal(x.extra.atk,100);assert.equal(x.extra.matk,100);
 assert.equal(fx(313058).affinity.damageClass.all,8);
 assert.equal(fx(313053,[null,null,27321]).special.patk,12);
 assert.equal(fx(313052,[27326]).extra.heal,30);
 for(const [id,cid,k] of [[313056,27322,"POW"],[313057,27323,"SPL"]]){
   const a=fx(id,[cid]);assert.equal(a.traits[k],10);assert.equal(a.traits.CON,10);
   assert.equal(a.affinity.resistElement.fire,-5);
   assert.equal(fx(id).traits?.[k],undefined);
 }
 const death=fx(313051,[27327]);
 assert.equal(death.affinity.magicDamageRace.angel,18);
 assert.equal(death.affinity.damageElement.neutral,18);
 const g={time:3,hp:20000,stats:{ext:{renewalLoadout:{capsuleProcs:death.extra.procs}}}};
 for(const [time,hp] of [[3,20000],[4,13334],[4,13334],[8,6668]]){
   g.time=time;capsuleLifeTick(g);assert.equal(g.hp,hp);
 }
});

test("尼羅河貴族高跟鞋普通版限定轉蛋，LT 精煉、評級和三套卡片分開結算",()=>{
  assert.equal(capsuleDraw(wallet,22071,1,create,()=>0).wallet.inventory[0].cards.length,1);
  assert.throws(()=>capsuleDraw(wallet,470354,1,create,()=>0));
  function run(itemId,refine,equipmentGrade,...cards){
    const traits={};
    const gear=[{inst:{itemId,refine,equipmentGrade}},...cards.map(card=>({inst:{itemId:1,cards:[card]}}))];
    return {...capsuleGearEffects({},gear,traits),traits};
  }
  for(let r=0;r<=20;r++){
    const base=run(22071,r,"",4144);
    assert.equal(base.extra.delay,5+4*Math.min(3,Math.max(0,r-10)));
    assert.equal(base.rates.matkRate??0,r);
    const lt=run(470354,r,"");
    assert.equal(lt.extra.atk,r>=7?150:50);
    assert.equal(lt.extra.matk,lt.extra.atk);
    assert.equal(lt.extra.delay??0,2*Math.floor(r/2));
    assert.equal(lt.flat.aspdRate??0,3*Math.floor(r/3));
    assert.equal(lt.extra.fixed??0,r>=9?500:0);
    for(const prefix of ["damage","magicDamage"]){
      assert.equal(lt.affinity[prefix+"Size"]?.all??0,r>=11?12:0);
      assert.equal(lt.affinity[prefix+"Race"]?.all??0,r>=13?12:0);
    }
  }
  for(const [i,g] of ["","D","C","B","A"].entries()){
    const a=run(470354,13,g,4144,4236,4148);
    assert.equal(a.extra.delay,22);
    assert.equal(a.extra.fixed,i>=2?1000:500);
    assert.deepEqual(Object.values(a.stats),Array(6).fill(18));
    assert.equal(a.rates.atkRate,13);assert.equal(a.rates.matkRate,13);
    for(const k of ["POW","SPL","CON"])assert.equal(a.traits[k],i?15:12);
    for(const k of ["CRT","WIS","STA"])assert.equal(a.traits[k],12);
    assert.equal(a.special.patk,12);assert.equal(a.special.smatk,12);
    assert.equal(a.rates.meleeDamage,25);assert.equal(a.rates.rangedDamage,25);
    assert.equal(a.affinity.magicAttackElement.all,25);
    for(const prefix of ["damage","magicDamage"]){
      assert.equal(a.affinity[prefix+"Element"]?.all??0,i>=3?12:0);
      assert.equal(a.affinity[prefix+"Class"].all??0,i>=4?12:0);
      assert.equal(a.affinity[prefix+"Class"].boss,25);
    }
  }
});

test("Miracle stones count distinct wolves, with CRI and garment bonuses gated by major cards",()=>{
  function pair(luk,garment,high,stone=491101,left=300220,right=300223){
    const traits={};
    const fx=capsuleGearEffects({stats:{luk},capsuleGarment2:garment},[
      {slot:"acc1",inst:{itemId:490097,cards:[left]}},
      {slot:"acc2",inst:{itemId:stone,cards:[right]}},
      {slot:"garment",inst:{itemId:garment?480554:480601,cards:[high]}}
    ],traits);
    return [traits,fx.affinity,fx.flat.critical??0];
  }
  const [t,r,c]=pair(120,true,null);
  assert.deepEqual(t,{POW:10,CON:10,CRT:10});
  assert.equal(r.damageClass.all,30);
  assert.equal(r.damageElement?.all??0,0);
  assert.equal(c,0);
  for(const high of [300473,300474])for(const garment of [true,false])for(const luk of [19,20,39,40,120]){
    const [traits,rates,cri]=pair(luk,garment,high);
    assert.equal(traits.POW,18);
    assert.equal(rates.damageClass.all,60);
    assert.equal(cri,10*Math.floor(luk/20));
    assert.equal(rates.damageElement?.all??0,garment?20:0);
  }
  assert.equal(pair(120,true,null,490704,4577,27161)[1].magicDamageElement?.all??0,0);
  assert.equal(pair(120,true,27381,490704,4577,27161)[1].magicDamageElement.all,20);
  assert.equal(pair(120,false,27381,490704,4577,27161)[1].magicDamageElement?.all??0,0);
});

test("ultimate tactical cloak thresholds and conditional A-grade bonus",()=>{
 const gear=(refine,equipmentGrade,rank)=>{
   const traits={};
   const fx=capsuleGearEffects({job:"super_novice",capsuleRanks:{ro_hn_selfstudy_tatics:rank}},
     [{slot:"garment",inst:{itemId:480968,refine,equipmentGrade,cards:[]}}],traits);
   return {...fx,traits};
 };
 const a=gear(13,"A",10);
 assert.equal(a.extra.atk,160);
 assert.equal(a.traits.POW,12);
 assert.equal(a.flat.aspdRate,15);
 assert.equal(a.rates.rangedDamage,32);
 assert.equal(a.rates.hitDamage,12);
 assert.equal(a.extra.fixed,200);
 assert.equal(a.extra.shadowResPierce,10);
 for(const k of ["damageRace","damageElement","damageSize"])assert.equal(a.affinity[k].all,12);
 for(const k of ["HN_SHIELD_CHAIN_RUSH","HN_SPIRAL_PIERCE_MAX"]){
  assert.equal(a.extra.skills[k],20);
  assert.equal(a.extra.cooldowns[k],-100);
 }
 assert.equal(a.extra.strategySlide,true);
 for(const x of [gear(13,"B",10),gear(13,"A",9)])assert.equal(x.extra.strategySlide,undefined);
 assert.equal(gear(8,"",0).extra.atk,60);
 assert.equal(gear(6,"",0).extra.fixed,undefined);
});
import pendingRadiance from "./survivor-radiance-pending.json" with {type:"json"};
test("光輝裝備全目錄與職業開放範圍",()=>{
 const open=depthItems.filter(t=>t.series==="radiance"),all=[...open,...pendingRadiance];
 assert.equal(open.length,40);
 assert.equal(new Set(all.map(t=>t.id)).size,40);
 assert.equal(all.filter(t=>t.slot==="頭上").length,19);
 for(const t of pendingRadiance)assert.throws(()=>capsuleDraw(wallet,t.id,1,create));
 for(const t of open){
  const draw=capsuleDraw({...wallet,capsuleState:{misses:149}},t.id,1,create,()=>.99).wallet;
  assert.ok(draw.inventory[0].safe);
  assert.equal(draw.inventory[0].cards.length,t.sockets);
 }
});
test("光輝套裝檢查雙 A、精煉總和、技能與副手",()=>{
 const fx=(ids,capsuleRanks={},r=12,grade="A")=>capsuleGearEffects({capsuleRanks},
  ids.map((itemId,i)=>({slot:["head","weapon","shield"][i],inst:{itemId,refine:i?12:r,equipmentGrade:i?"A":grade,cards:[]}})),{});
 const ig=[401339,530087],ranks={ro_ig_grand_judgement:10};
 assert.equal(fx(ig,ranks).extra.cooldowns.IG_SHIELD_SHOOTING,-200);
 for(const fail of [fx(ig),fx(ig,ranks,11),fx(ig,ranks,12,"B")])assert.equal(fail.extra.cooldowns?.IG_SHIELD_SHOOTING,undefined);
 assert.equal(fx([401523,510234]).extra.skills.SHC_IMPACT_CRATER,25);
 assert.equal(fx([401523,510234,510235],{ro_shc_venomignition:5},10).extra.cooldowns.SHC_IMPACT_CRATER,-500);
 assert.equal(fx([401391,550215],{ro_ag_destructive_hurricane:5}).affinity.magicDamageRace.all,30);
 assert.equal(fx([401393,500159],{ro_hn_shield_chain_rush:10}).extra.radiance,500159);
});

import {recyclerPools,recyclerDraw} from "./survivor-sealed.mjs";
test("BOSS 碎片排除 MVP，副本與野外王卡可混搭，獎品限野外",()=>{
 const mob=(Id,mvp,...ids)=>({Id,Class:"Boss",Modes:{Mvp:mvp},Drops:ids.map(Item=>({Item}))});
 const ms=[mob(1,false,41,42,4480),mob(2,true,42),mob(3,true,43),mob(4,true,44),mob(5,true,42),mob(6,true)];
 const items=Object.fromEntries([41,42,43,44,4480].map(Id=>[Id,{Id,category:"card"}]));
 const pools=recyclerPools(ms,items,new Set([2,4,5,6]),()=>true);
 assert.deepEqual(pools.boss,[41]);assert.deepEqual(pools.field,[42,44]);
 const w={capsuleState:{shards:50,misses:149},cards:{41:5,42:2,43:5,4480:5}};
 const b=recyclerDraw(w,pools);
 assert.deepEqual(b.wallet.capsuleState,{shards:0,misses:149});assert.equal(b.wallet.cards[41],6);
 assert.throws(()=>recyclerDraw(b.wallet,pools));
 const a=recyclerDraw(w,pools,[[42,2,2],[43,3,5]],()=>.999,42);
 assert.deepEqual(a.wallet.cards,{41:5,43:2,44:1,4480:5});assert.equal(a.wallet.capsuleState.shards,50);
 assert.equal(recyclerDraw(w,pools,[[43,5,5]],()=>0,42).prize.id,42);
 for(const entries of [[],[[43,4,5]],[[43,5,6]],[[41,5,5]],[[4480,5,5]],[[43,2,5],[43,3,5]],[[43,5,5],[42,1,2]]])
   assert.throws(()=>recyclerDraw(w,pools,entries,()=>0,42));
 assert.throws(()=>recyclerDraw(w,{...pools,field:[]},[[43,5,5]]));
 assert.deepEqual(w.cards,{41:5,42:2,43:5,4480:5});
});

test("野外 MVP 大獎每抽 20%，換卡保留，獨立第五次必中",()=>{
 const pools={field:[1,2,3],inputs:new Set([9])};
 const start={cards:{9:25},capsuleState:{misses:74,shards:99,target:777}};
 const draw=(w,target,r)=>recyclerDraw(w,pools,[[9,5,w.cards[9]]],()=>r,target);
 assert.throws(()=>draw(start,null,0));assert.throws(()=>draw(start,9,0));
 let w=start;
 for(let i=0;i<4;i++){
  const t=i%2+1,result=draw(w,t,.2);
  assert.notEqual(result.prize.id,t);w=result.wallet;
  assert.equal(w.capsuleState.mvpExchangeMisses,i+1);
 }
 const fifth=draw(w,3,.999999);
 assert.equal(fifth.prize.pity,true);assert.equal(fifth.prize.id,3);
 assert.deepEqual(fifth.wallet.capsuleState,{...start.capsuleState,mvpExchangeTarget:3,mvpExchangeMisses:0});
 assert.equal(draw(w,1,.3).prize.id,1);
 const counts=[0,0,0,0];
 for(let i=0;i<1000;i++)counts[draw(start,2,(i+.5)/1000).prize.id]++;
 assert.deepEqual(counts,[0,400,200,400]);
 assert.equal(draw(start,1,.199999).wallet.capsuleState.mvpExchangeMisses,0);
});

test("TWRO wolf and swordfish combos need both partners and only apply once",()=>{
  const effects=(...cards)=>capsuleGearEffects({},cards.map(id=>({
    slot:capsuleCardSide(id)??(id===4089?"armor":"head_top"),
    inst:{itemId:1,cards:[id]}
  })),{}).rates;
  for(const id of [300220,300223,300147,4089])assert.deepEqual(effects(id),{});
  assert.deepEqual(effects(300220,300223),{meleeDamage:8});
  assert.deepEqual(effects(300223,300220,300220),{meleeDamage:8});
  assert.deepEqual(effects(300147,4089),{matkRate:3});
  assert.deepEqual(effects(4089,300147,300147),{matkRate:3});
});

test("700127 kRO D grade adds 10 critical damage independently of +7",()=>{
  const bow=(refine,equipmentGrade)=>capsuleGearEffects({},[
    {slot:"weapon",inst:{itemId:700127,refine,equipmentGrade}}
  ],{});
  assert.equal(bow(6,"D").rates.criticalDamage,10);
  assert.equal(bow(7,"").rates.criticalDamage,20);
  for(const grade of ["D","C","B","A"])assert.equal(bow(20,grade).rates.criticalDamage,30);
  assert.equal(bow(20,"A").special.patk,10);
});
test("耶斯卡夫同款卡片逐張計武器精煉，頭冠套裝只生效一次",()=>{
 const crowns=depthItems.filter(t=>t.cardSkills);
 for(const crown of crowns){
  const calc=(cards,r=12,grade="A",weapon=8)=>capsuleGearEffects({},[
    {slot:"head_top",inst:{itemId:crown.id,refine:r,equipmentGrade:grade}},
    {slot:"weapon",inst:{itemId:1102,refine:weapon,cards}}
  ],{}).extra.skills??{};
  const active=Object.keys(crown.cardSkills).map(Number).filter(k=>crown.cardSkills[k].length);
  for(const id of active){
   for(const key of crown.cardSkills[id]){
    assert.equal(calc([id,id],9)[key],16);
    assert.equal(calc([id,id],10,"B")[key],16);
    assert.equal(calc([id,id],10)[key],16);
    assert.equal(calc([id],11)[key],20);
    assert.equal(calc([id],12,"B")[key],8);
    assert.equal(calc([id],20,"A",0)[key],120);
    assert.equal(calc([id],20,"A",20)[key],140);
    assert.equal(calc([id])[key],32);
    assert.equal(calc([id,id])[key],40);
    assert.equal(calc([id,id,id])[key],48);
    assert.equal(calc([id,id,id],20,"A",20)[key],180);
    const other=active.find(x=>x!==id);
    assert.equal(calc([other,id,id])[key],40);
    for(const otherKey of crown.cardSkills[other])assert.equal(calc([other,id,id])[otherKey],32);
   }
  }
 }
});

import {purchaseVtCard,vtCardIds} from "./survivor-sealed.mjs";
test("VT shop charges exactly 200M once per card, rejects invalid requests",()=>{
 assert.deepEqual(vtCardIds,[300916,300931,300932,300930,300915,300933,300671]);
 let w={zeny:1.4e9,cards:{300915:2},capsuleState:{shards:81}};
 assert.throws(()=>purchaseVtCard(w,4001));
 for(const id of vtCardIds){
   const next=purchaseVtCard(w,id);
   assert.equal(next.zeny,w.zeny-2e8);
   assert.equal(next.cards[id],(w.cards[id]??0)+1);
   w=next;
 }
 assert.equal(w.cards[300915],3);assert.equal(w.zeny,0);assert.equal(w.capsuleState.shards,81);
 assert.throws(()=>purchaseVtCard({...w,zeny:199999999},300916),/不足/);
});
test("VT headgear thresholds are independent and use the hosting item",()=>{
 for(const [id,stat,read] of [
   [300916,"luk",f=>[f.flat.critical??0,f.rates.criticalDamage??0]],
   [300931,"vit",f=>[f.extra.delay??0]],
   [300932,"dex",f=>[f.rates.hitDamage??0]],
   [300930,"str",f=>[f.affinity.damageElement?.all??0]],
   [300915,"int",f=>[f.affinity.magicDamageElement?.all??0]]
 ]){
  for(const value of [98,99])for(const refine of [11,12]){
   const fx=capsuleGearEffects({stats:{[stat]:value}},[{inst:{itemId:1,refine,cards:[id]}},{inst:{itemId:2,refine:20}}],{});
   const n=Number(value===99)+Number(refine===12);
   assert.deepEqual(read(fx),id===300916?[3*n,5*n]:id===300931?[3*(value===99)+4*(refine===12)]:[5*n]);
  }
 }
});
import prizeDescriptions from "./survivor-capsule-info.json" with {type:"json"};
test("MVP base prizes with their own D–A effects can be graded without conversion",()=>{
  const worn=new Set(),uid="cape";
  const start=(itemId,refine)=>({zeny:190000000,capsuleState:{bag:{1001256:10}},
    inventory:[{itemId,uid,refine,safe:true,cards:[4005],owner:"test",enchantments:[null,7]}]});
  const grade=w=>capsuleUpgrade(w,uid,worn,"grade");
  for(const {id,name,gradable,armorLevel} of baseGear){
    const described=/D\s*階/.test(prizeDescriptions[id][0]);
    assert.equal(!!gradable,described,name);
    const w=start(id,20),snapshot=structuredClone(w);
    if(!described){
      assert.throws(()=>grade(w),/無法再提升/,name);
      assert.deepEqual(w,snapshot);
      continue;
    }
    assert.equal(armorLevel,2);
    assert.throws(()=>grade(start(id,9)),/無法再提升/);
    assert.equal(grade(start(id,10)).inventory[0].equipmentGrade,"D");
    assert.throws(()=>capsuleUpgrade(w,uid,new Set([uid]),"grade"),/卸下/);
    let current=w;
    for(const [rank,cost] of [["D",1e7],["C",3e7],["B",5e7],["A",1e8]]){
      assert.throws(()=>grade({...current,zeny:cost-1}),/不足/);
      const next=grade(current);
      assert.equal(next.zeny,current.zeny-cost);
      assert.deepEqual(next.capsuleState,snapshot.capsuleState);
      assert.deepEqual(next.inventory[0],{...snapshot.inventory[0],equipmentGrade:rank});
      current=next;
      if(![480944,480830].includes(id))continue;
      const {affinity,extra}=capsuleGearEffects({level:285,capsuleRanks:{
        ro_ske_sky_mastery:10,ro_ss_kagegari:10,ro_ss_kagenomai:10
      }},[{slot:"garment",inst:current.inventory[0]}],{});
      assert.equal(affinity.damageElement.all,12);
      assert.equal(affinity.damageSize?.all,["A","B"].includes(rank)?12:undefined);
      if(id===480944){
        assert.equal(extra.shadowResPierce,rank==="D"?undefined:10);
        assert.equal(extra.cooldowns?.SKE_STAR_LIGHT_KICK,rank==="A"?-300:undefined);
      }else{
        assert.equal(extra.cooldowns?.SS_KAGEGISSEN,rank==="D"?undefined:-200);
        assert.equal(!!extra.noSizeFix,rank==="A");
      }
    }
    assert.equal(current.zeny,0);
    assert.throws(()=>grade({...current,zeny:2e8}),/無法再提升/);
    assert.deepEqual(w,snapshot);
  }
});

test("grade requires +10 even for direct upgrade requests",()=>{
 for(const refine of [0,9,10,11]){
   const wallet={inventory:[{uid:"cap",itemId:490818,refine}],zeny:1e7};
   const upgrade=()=>capsuleUpgrade(wallet,"cap",new Set(),"grade");
   if(refine<10){assert.throws(upgrade);assert.equal(wallet.zeny,1e7)}
   else assert.equal(upgrade().inventory[0].equipmentGrade,"D");
 }
});

import {zenyAvailable,spendZeny} from "./survivor-solo-controls.mjs";
test("token payments use cash first and never partially debit",()=>{
 const wallet={zeny:120,zenyTokens:3};
 assert.equal(zenyAvailable(wallet),300000120);
 for(const cost of [300000121,-1,NaN,1.5]){
   assert.equal(spendZeny(wallet,cost),false);
   assert.deepEqual(wallet,{zeny:120,zenyTokens:3});
 }
 assert.equal(spendZeny(wallet,120),true);
 assert.deepEqual(wallet,{zeny:0,zenyTokens:3});
 assert.equal(spendZeny(wallet,100000001),true);
 assert.deepEqual(wallet,{zeny:99999999,zenyTokens:1});
 assert.throws(()=>purchaseVtCard(wallet,300916),/不足/);
 wallet.zeny++;
 const next=purchaseVtCard(wallet,300916);
 assert.equal(next.zenyTokens,0);assert.equal(next.zeny,0);
 assert.equal(wallet.zenyTokens,1);
 const inventory=[{uid:"cap",itemId:490818,refine:10}];
 const grade=w=>capsuleUpgrade({...w,inventory},"cap",new Set(),"grade");
 const paid=grade({zeny:123,zenyTokens:2});
 assert.equal(paid.zenyTokens,1);
 assert.equal(paid.zeny,grade({zeny:100000123}).zeny);
});

test("TW machine garments convert at +10 with one fragment and keep all three enchants",()=>{
  for(const [itemId,target] of [[480341,480939],[480737,480738]]){
    const item={uid:"cape",itemId,refine:9,cards:[4457],enchantments:[4881,311978,310922]};
    const wallet={inventory:[item],capsuleState:{bag:{1001256:1}}};
    assert.throws(()=>capsuleUpgrade(wallet,"cape",new Set()),/精煉至/);
    item.refine=10;
    const out=capsuleUpgrade(wallet,"cape",new Set());
    assert.deepEqual(out.inventory[0],{...item,itemId:target});
    assert.equal(out.capsuleState.bag[1001256],0);
  }
});
test("Kiel cards, size penalty and propulsion wing job, boots and EL-A17T conditions",()=>{
  const gear=(itemId,cards=[],boots=0,upperJob="knight",refine=14,equipmentGrade="A")=>{
    const traits={};
    const result=capsuleGearEffects({upperJob},[{inst:{itemId,refine,equipmentGrade}},
      ...cards.map(id=>({inst:{itemId:1,cards:[id]}})),...(boots?[{inst:{itemId:boots}}]:[])],traits);
    return {...result,traits};
  };
  for(const id of [480341,480939]){
    const lt=id===480939;
    for(const [cards,boss,delay] of [[[4403],20,-15],[[4480],12,-8],[[4403,4480],32,7]]){
      const data=gear(id,cards);
      assert.equal(data.affinity.damageClass.boss,boss);
      assert.equal(data.extra.delay??0,lt?(cards.length===2?30:0):delay);
      assert.equal(data.special.patk??0,cards.length===2?15:0);
      assert.equal(data.traits.POW,lt?14:15);
      assert.equal(data.traits.CON,data.traits.POW);
      assert.equal(!!data.extra.noSizeFix,lt);
    }
  }
  assert.ok(!gear(480939,[],0,"knight",13).extra.noSizeFix);
  assert.ok(!gear(480939,[],0,"knight",14,"B").extra.noSizeFix);
  for(const [id,boots,wrong,base] of [[480737,470120,470283,16],[480738,470283,470120,32]]){
    assert.equal(gear(id,[],wrong).rates.hitDamage,base);
    for(const job of ["mechanic","meister"]){
      const data=gear(id,[27305],boots,job);
      assert.equal(data.rates.hitDamage,base+42);
      assert.equal(data.rates.meleeDamage,15);
      assert.equal(data.rates.rangedDamage,15);
      assert.equal(data.extra.perfectHit,id===480737?53:65);
      assert.equal(data.affinity.damageClass.boss,15);
      for(const skill of ["MT_ENERGY_CANNONADE","MT_SPARK_BLASTER","MT_MIGHTY_SMASH","MT_POWERFUL_SWING"])
        assert.equal(data.extra.skills?.[skill]??0,id===480738?20:0);
    }
  }
});

import {readFileSync as bioRead} from "node:fs";
import bioDB from "./survivor-renewal-drop-items.json" with {type:"json"};
import bioAreas from "./survivor-areas.json" with {type:"json"};
import bioBook from "./survivor-enchants.json" with {type:"json"};
test("進階武器改造、A +12 與共用附魔",()=>{
 const weapons=depthItems.filter(g=>g.series==="bio");
 assert.equal(weapons.length,20);
 for(const g of weapons){
  const source=frontierItems.find(x=>x.id===g.fromId);
  const convert=refine=>capsuleUpgrade({inventory:[{...create(source),uid:"a",refine}]},"a",new Set(),g.id);
  assert.throws(()=>convert(9),/10/);
  assert.equal(convert(10).inventory[0].itemId,g.id);
  assert.ok(bioBook.targets[g.id]);
  const check=r=>capsuleGearEffects({},[{slot:"weapon",inst:{...create(g),equipmentGrade:"A",refine:r}}],{}).extra;
  assert.equal(check(11).bio,undefined);
  assert.equal(check(12).procs.bio.id,g.id);
 }
 for(const g of depthItems.filter(x=>x.boots||x.id>=470484&&x.id<=470488))assert.ok(bioBook.targets[g.id]);
 assert.equal(bioBook.targets[491142],undefined);
});
test("次元進階三張卡獨立判定，原圖不變，甲蟲各 2.5%",()=>{
 const runtime=bioRead(new URL("./survivor-solo-runtime.js",import.meta.url),"utf8");
 const loot=Function("survivorAreas",runtime.slice(runtime.indexOf("function survivorMapLootMonster("),runtime.indexOf("function survivorDropPreview("))+";return survivorMapLootMonster")(bioAreas);
 const areas=Object.entries(bioAreas).filter(([,a])=>a.bioCard);
 assert.equal(areas.length,10);
 for(const [key,a] of areas){
  const base=depthMobs.monsters[2086],m=loot(base,key);
  assert.equal(loot(base,a.terrain),base);
  assert.equal(a.reduction,99.99);
  for(let i=0;i<3;i++){
   let n=0;
   assert.deepEqual(rollRenewalDrops(m,bioDB.items,{rng:()=>n++===i?.001999:.002}).cards,[[a.bioCard,301061,301062][i]]);
  }
 }
 for(const id of [2086,2164])for(const val of [.024999,.025])
  assert.equal(rollRenewalDrops(depthMobs.monsters[id],bioDB.items,{rng:()=>val}).equipment.includes(2153),val<.025);
});
test("進階飾品卡左右、精煉及雙卡加成",()=>{
 const apply=(...ids)=>capsuleGearEffects({},ids.map(id=>({slot:capsuleCardSide(id),inst:{itemId:id%2?491124:491142,cards:[id],refine:12}})),{});
 for(let id=301051;id<=301062;id++)assert.equal(capsuleCardSide(id),id%2?"acc1":"acc2");
 assert.equal(apply(301051,301052).rates.hitDamage,32);
 assert.equal(apply(301059).flat.critical,11);
 assert.equal(apply(301061,301062).extra.delay,12);
 assert.equal(apply(301061,301062).extra.cast,27);
});

test("咒怨結晶體耳環精煉、四階與 13 張單卡搭配",()=>{
 const calc=(cid,refine=14)=>capsuleGearEffects({},[{slot:"acc2",inst:{itemId:491142,equipmentGrade:"A",refine}},{slot:"garment",inst:{itemId:0,cards:cid?[cid]:[]}}],{});
 const a=calc();
 assert.equal(a.extra.atk,140);assert.equal(a.extra.matk,140);
 assert.equal(a.extra.fixed,200);assert.equal(a.extra.delay,8);
 assert.equal(a.special.res,30);assert.equal(a.special.mres,30);
 assert.equal(a.affinity.damageRace.all,10);assert.equal(a.affinity.magicDamageRace.all,10);
 assert.ok(!calc(0,13).affinity.damageRace);
 for(const id of [4678,4671,4675]){
  const f=calc(id);
  assert.equal(f.rates.matkRate,60);assert.equal(f.affinity.magicDamageClass.boss,18);
  if(id===4675)assert.equal(f.extra.shadowMresPierce,20);
  else assert.equal(f.extra.cast,35);
 }
 for(const id of [4679,4680,4672,4674,4676,4677,4681,4683,4673,4682]){
  const f=calc(id);assert.equal(f.affinity.damageClass.boss,18);
  if([4679,4680,4672].includes(id)){
   assert.equal(f.rates.meleeDamage,60);assert.equal(f.rates.rangedDamage,60);
   if(id===4672)assert.equal(f.extra.shadowResPierce,20);
   else assert.equal(f.flat.aspdRate,35);
  }else if([4674,4676].includes(id))assert.equal(f.rates.criticalDamage,120);
  else if([4677,4681].includes(id))assert.equal(f.rates.hitDamage,60);
  else {assert.equal(f.rates.hitDamage,50);assert.equal(f.rates.matkRate,50);assert.equal(f.extra.delay,23)}
 }
});
test("帝國黃金盾套裝分段，黑炎鞋耳環同階與專屬附魔",()=>{
 const calc=(...ids)=>capsuleGearEffects({},ids.map(([itemId,refine=12,equipmentGrade="A"])=>({inst:{itemId,equipmentGrade,refine}})),{});
 assert.equal(calc([500165],[2153,8]).extra.skills.IG_JUDGEMENT_CROSS,undefined);
 assert.equal(calc([500165],[2153,9]).extra.skills.IG_JUDGEMENT_CROSS,20);
 const pair=calc([500165],[2153]);assert.equal(pair.extra.skills.IG_JUDGEMENT_CROSS,50);assert.equal(pair.extra.skills.LG_SHIELDPRESS,34);
 for(let i=0;i<5;i++){
  const shoe=470484+i,ear=491124+i;
  for(const id of [shoe,ear]){
   const slots=bioBook.recipes[bioBook.targets[id]];
   assert.equal(slots.length,3);
   for(const slot of slots)for(const [mat,...path] of slot){
    assert.equal(mat,980099);
    for(const stone of path)assert.ok(bioBook.items[stone].effects.length);
   }
  }
  const key=depthItems.find(g=>g.id===ear).magic?"magicDamageClass":"damageClass";
  assert.equal(calc([shoe],[ear]).affinity[key].normal,10);
  assert.ok(!calc([shoe,12,"B"],[ear]).affinity[key]?.normal);
 }
});

test("進階武器限時增益結束與死侍狀態，重算不重複疊加",()=>{
 const boosts=(id,active)=>{
  const base={capsuleProcs:{bio:{id,refine:12}},skillWeapons:{skills:{}},damageRates:{},traits:{}};
  const stats={ext:{renewalLoadout:base}};
  const g={time:10,capsuleUntil:{bio:active?11:10},survivorRenewalBuffs:new Map([["ro_dk_servantweapon",{until:active?11:10}]])};
  capsuleProcStats(g,stats,()=>({}));
  assert.deepEqual(base.skillWeapons.skills,{});
  return stats.ext.renewalLoadout;
 };
 for(const on of [false,true]){
  assert.equal(boosts(640080,on).frontierMagic,on);
  for(const id of [590142,800055,600091])assert.equal(boosts(id,on).dimensionPierce,on);
  assert.equal(boosts(590142,on).damageRates.rangedDamage??0,on?24:0);
  assert.equal(boosts(800055,on).skillWeapons.skills.NW_MAGAZINE_FOR_ONE??0,on?25:0);
  assert.equal(boosts(600091,on).skillWeapons.skills.DK_SERVANTWEAPON??0,on?48:0);
  assert.equal(boosts(540154,on).skillWeapons.skills.SKE_NOON_BLAST??0,on?68:0);
  assert.equal(boosts(550243,on).skillWeapons.skills.CD_ARBITRIUM??0,on?48:0);
 }
});

test("進階武器 A 階冷卻與 +12 冷卻分開套用，B 階不觸發",()=>{
  for(const [itemId,gradeOnly,plus12] of [
    [570111,{}, {TR_FUGUE_DES_FLECHES:-300}],
    [580110,{}, {TR_FUGUE_DES_FLECHES:-300}],
    [800055,{}, {NW_WILD_SHOT:-250}],
    [560105,{}, {IQ_BROKENHEAVEN:-200}],
    [590142,{}, {MT_A_MACHINE:-300}],
    [700148,{}, {WH_FRAGMENT_BOLT:-200}],
    [640080,{AG_RAIN_OF_CRYSTAL:-2000,AG_TORNADO_STORM:-2000},{AG_ALL_BLOOM:-2500,AG_VIOLENT_QUAKE:-2500}],
    [610105,{}, {SHC_SAVAGE_IMPACT:-200}],
    [600091,{DK_HACKANDSLASHER:-200},{}],
    [510242,{ABC_ABYSS_FLAME:-200},{ABC_ABYSS_SQUARE:-1000}],
    [540154,{SKE_ALL_IN_THE_SKY:-300},{}],
    [500165,{}, {IG_CROSS_RAIN:-1000}],
    [550245,{HN_JUPITEL_THUNDER_STORM:-600},{}],
    [650069,{}, {SS_KAGEGEKIRYU:-200}],
    [550243,{}, {CD_PNEUMATICUS_PROCELLA:-2000}],
    [500166,{},{}],[540153,{},{}]
  ]){
    const effects=(refine,equipmentGrade)=>capsuleGearEffects({},[{slot:"weapon",inst:{itemId,refine,equipmentGrade}}],{}).extra;
    assert.deepEqual(effects(12,"B").cooldowns??{}, {},String(itemId));
    assert.ok(!effects(12,"B").procs?.bio);
    assert.deepEqual(effects(11,"A").cooldowns??{},gradeOnly,String(itemId));
    assert.deepEqual(effects(12,"A").cooldowns??{},{...gradeOnly,...plus12},String(itemId));
  }
});

test("天空套裝獨立判定精煉、品級及前置技能",()=>{
 const fx=(id,r=12,grade="A",ranks={})=>{
  const w=depthItems.find(x=>x.id===id);
  return capsuleGearEffects({capsuleRanks:ranks},[{slot:"head_top",inst:{itemId:w.crown,refine:r,equipmentGrade:grade,cards:[]}},{slot:"weapon",inst:{itemId:id,refine:12,equipmentGrade:"A",cards:[]}}],{}).extra;
 };
 assert.equal(fx(530076,7).cooldowns.IG_CROSS_RAIN,-1000);
 assert.equal(fx(530076,12,"B").cooldowns?.IG_CROSS_RAIN,undefined);
 for(const [id,key,n] of [[510199,"ABC_DEFT_STAB",10],[28145,"MT_POWERFUL_SWING",5],[700125,"WH_HAWKRUSH",5],[550190,"CD_FRAMEN",5],[560086,"SR_TIGERCANNON",10],[540122,"SKE_SKY_MOON",5],[540125,"EM_TERRA_DRIVE",5],[650062,"SS_REIKETSUHOU",10],[830047,"NW_MIDNIGHT_FALLEN",5]]){
  const ranks={["ro_"+key.toLowerCase()]:n};
  assert.equal(fx(id,12,"A",ranks).procs.sky,id);
  for(const v of [fx(id),fx(id,11,"A",ranks),fx(id,12,"B",ranks)])assert.equal(v.procs?.sky,undefined);
 }
 assert.equal(fx(500134).skills.WL_CHAINLIGHTNING,48);
 for(const [id,k,n,target,ms] of [[610093,"SHC_SAVAGE_IMPACT",10],[550194,"AG_ASTRAL_STRIKE",10,"AG_SOUL_VC_STRIKE"],[500136,"BO_MAYHEMIC_THORNS",5],[570093,"TR_ROSEBLOSSOM",5,null,-150],[580093,"TR_ROSEBLOSSOM",5,null,-150],[630066,"DK_DRAGONIC_AURA",10,"DK_DRAGONIC_BREATH",-150]]){
  const ranks={["ro_"+k.toLowerCase()]:n};
  assert.equal(fx(id,12,"A",ranks).cooldowns[target||k],ms??-200);
  assert.equal(fx(id,11,"A",ranks).cooldowns?.[target||k],undefined);
 }
});

function conversionFields({quality,affixes,unid,...preserved}){return preserved}

test("new cloaks and shields gate skill bonuses by the equipped item, learned ranks, refine and grade",()=>{
 const fx=(itemId,capsuleRanks={},refine=14,equipmentGrade="A")=>capsuleGearEffects(
  {level:285,capsuleRanks},[{slot:itemId<480000?"shield":"garment",inst:{itemId,refine,equipmentGrade,cards:[]}}],{}).extra;
 for(const rank of [9,10]){
  const moon=fx(480944,{ro_ske_sky_mastery:rank});
  assert.equal(moon.cooldowns?.SKE_STAR_LIGHT_KICK,rank===10?-300:undefined);
  assert.equal(moon.skills.SKE_RISING_MOON,20);
  assert.equal(moon.skills.SKE_MIDNIGHT_KICK,20);
  for(const pair of [[rank,10],[10,rank]]){
   const blade=fx(480830,{ro_ss_kagegari:pair[0],ro_ss_kagenomai:pair[1]});
   assert.equal(blade.cooldowns?.SS_SHINKIROU,rank===10?-2000:undefined);
   assert.equal(blade.cooldowns?.SS_KAGEGISSEN,rank===10?-200:undefined);
   assert.equal(blade.noSizeFix,true);
  }
 }
 assert.ok(!fx(480830,{},13).noSizeFix&&!fx(480830,{},14,"B").noSizeFix);
 assert.equal(fx(480944,{ro_ske_sky_mastery:10},14,"B").cooldowns?.SKE_STAR_LIGHT_KICK,undefined);
 for(const [id,delta] of [[460112,-300],[460113,-600]]){
  const shield=fx(id,{holy_cross:10,grand_cross:10,ro_cr_providence:5});
  assert.equal(shield.skills.IG_CROSS_RAIN,25);
  assert.equal(shield.skills.LG_RAYOFGENESIS,25);
  assert.equal(shield.cooldowns.IG_CROSS_RAIN,delta);
 }
 for(const [id,delta] of [[460118,-1000],[460119,-1500]]){
  assert.equal(fx(id,{ro_bs_weaponresearch:10}).hp,5000);
  assert.equal(fx(id).cooldowns.SR_TIGERCANNON,delta);
 }
});
test("490810 matches the deployed pet, including when a cosmetic is equipped",()=>{
 for(const [activePet,key,rate] of [["dark_lord","SKE_MIDNIGHT_KICK",25],["bacsojin","SS_KAGEGISSEN",25],["mistress","NW_SPIRAL_SHOOTING",25],["eddga","SH_CHUL_HO_SONIC_CLAW",20],["angeling","HN_SHIELD_CHAIN_RUSH",30],["poring","HN_SHIELD_CHAIN_RUSH",undefined]]){
  const fx=capsuleGearEffects({activePet,petSkin:"angeling"},[{slot:"accessory_right",inst:{itemId:490810,cards:[]}}],{});
  assert.equal(fx.extra.skills?.[key],rate,activePet);
  assert.equal(fx.affinity.damageRace?.all,rate?10:undefined);
  assert.equal(fx.affinity.magicDamageRace?.all,rate&&activePet!=="mistress"?10:undefined);
 }
});

test("all 39 sky items and both dancer weapons apply every declared threshold and grade exactly once",()=>{
 const items=depthItems.filter(t=>t.series==="sky"||[580061,580062].includes(t.id));
 assert.equal(items.length,41);
 for(const t of items)for(const [grade,equipmentGrade] of ["","D","C","B","A"].entries())for(let refine=0;refine<=20;refine++){
  const traits={},fx=capsuleGearEffects({level:285},[{slot:t.crown?"weapon":"head_top",inst:{itemId:t.id,refine,equipmentGrade,cards:[]}}],traits);
  fx.traits=traits;
  const expect=new Map();
  for(const [path,num,min,kind,n] of t.effects){
   assert.ok([undefined,"min","refine"].includes(kind),path);
   let value=0;
   if(grade>=min){
    if(!kind)value=num;
    else if(kind==="min")value=refine>=n?num:0;
    else for(let threshold=n;threshold<=refine;threshold+=n)value+=num;
   }
   expect.set(path,(expect.get(path)||0)+value);
  }
  for(const [path,n] of expect){
   const actual=path.split(".").reduce((o,k)=>o?.[k],fx)??0;
   assert.equal(actual,n,t.name+" "+equipmentGrade+" +"+refine+" "+path);
  }
 }
});
test("each sky and dancer weapon requires its own crown and removes the paired bonus on unequip",()=>{
 const pairs=[
  [530076,"IG_CROSS_RAIN",35,55],[510199,"ABC_DEFT_STAB",45],[28145,"MT_POWERFUL_SWING",35],
  [700125,"WH_HAWKRUSH",40],[500134,"HN_NAPALM_VULCAN_STRIKE",35],[550190,"CD_FRAMEN",35],
  [560086,"SR_TIGERCANNON",40],[540122,"SKE_SKY_MOON",45],[610093,"SHC_SAVAGE_IMPACT",20],
  [550194,"AG_MYSTERY_ILLUSION",40],[500136,"BO_MAYHEMIC_THORNS",20],[570093,"TR_ROSEBLOSSOM",20],
  [580093,"TR_ROSEBLOSSOM",20],[630066,"DK_DRAGONIC_BREATH",20],[540125,"EM_TERRA_DRIVE",45],
  [650062,"SS_RAIDENPOU",45],[830047,"NW_MIDNIGHT_FALLEN",45],
  [580061,"WM_REVERBERATION",45,93],[580062,"TR_RHYTHMSHOOTING",45,69]
 ];
 for(const [id,key,normal,full=normal] of pairs){
  const head=depthItems.find(t=>t.id===id).crown;
  for(const crown of [head,head===401058?401059:401058])for(const h of ["A","B"])for(const w of ["A","B"]){
   const hat={slot:"head_top",inst:{itemId:crown,refine:13,equipmentGrade:h,cards:[]}};
   const weapon={slot:"weapon",inst:{itemId:id,refine:11,equipmentGrade:w,cards:[]}};
   const value=(...gear)=>capsuleGearEffects({level:285},gear,{}).extra.skills?.[key]??0;
   const bonus=crown!==head?0:h==="A"&&w==="A"?full:normal;
   const solo=value(weapon);
   for(const pair of [[weapon,hat],[hat,weapon]])assert.equal(value(...pair)-solo-value(hat),bonus,id+" "+crown+" "+h+w);
   assert.equal(value(weapon),solo);
  }
 }
});

test("300671 scales only with the equipped shoes, physical and magic target elements",()=>{
 for(const [refine,bonus] of [[0,2],[8,2],[9,3],[10,4],[12,6],[20,14]]){
  const {affinity:a}=capsuleGearEffects({level:285,job:"summoner"},[
   {slot:"shoes",inst:{itemId:2401,cards:[300671],refine}},
   {slot:"armor",inst:{itemId:2301,cards:[],refine:20}}],{});
  assert.equal(a.damageElement.all,bonus);
  assert.equal(a.magicDamageElement.all,bonus);
  assert.equal(a.damageRace?.all??0,0);
 }
});
test("element head cards use only their host refine and correct damage channel, including all 16 elemental cards",()=>{
 const from=(card,refine,job="super_novice")=>capsuleGearEffects({level:285,job},[
   {slot:card===300933?"shoes":"head_top",inst:{itemId:card===300933?2401:2220,cards:[card],refine}},
   {slot:"armor",inst:{itemId:2301,cards:[],refine:20}}],{});
 const elements=["dark","wind","fire","ghost","holy","neutral","earth","water"];
 for(const [magic,ids] of [[false,[300612,300636,300642,300648,300656,300664,300562,300564]],[true,[300647,300563,300611,300558,300658,300663,300639,300657]]])
  for(const [i,id] of ids.entries())for(const r of [0,9,10,20]){
    const t=from(id,r);
    assert.equal(t.special[magic?"smatk":"patk"],magic?5:7);
    assert.deepEqual(t.affinity[magic?"magicDamageElement":"damageElement"],{[elements[i]]:(magic?7:12)+(r>=10?8:0)});
    assert.equal(t.affinity[magic?"damageElement":"magicDamageElement"]?.[elements[i]]??0,0);
  }
 for(const [r,n] of [[0,3],[8,3],[9,6],[13,6],[14,10],[20,10]]){
  const {affinity}=from(300933,r);
  assert.equal(affinity.damageRace.all,n);
  assert.equal(affinity.magicDamageRace.all,n);
 }
 assert.equal(from(300242,0).extra.hp,1500);
 assert.equal(from(300242,0).rates.atkRate,10);
 assert.equal(from(300242,20,"swordsman").extra.hp??0,0);
 assert.equal(from(300242,20,"swordsman").rates.atkRate??0,0);
});

test("職業卡每張套用精煉，A 冠只算一次，含節奏射擊與玫瑰箭矢",()=>{
 const tested=new Set();
 for(const {id,cardSkills} of depthItems.filter(x=>x.cardSkills)){
  for(const [card,keys] of Object.entries(cardSkills)){
   if(!keys.length)continue;
   const result=capsuleGearEffects({level:285},[
    {slot:"head_top",inst:{itemId:id,refine:20,equipmentGrade:"A"}},
    {slot:"weapon",inst:{itemId:1102,refine:13,cards:[+card,+card]}}],{});
   for(const key of keys)assert.equal(result.extra.skills[key],146,key);
   tested.add(+card);
  }
 }
 for(const id of [300588,300589,300594,300596,300598,300599,300601])assert.ok(tested.has(id));
});
test("幽靈魔方與伽利略南瓜魂各自判定千分之一，僅七秒",()=>{
 for(const kind of ["magic","weapon"]){
  const fx=capsuleGearEffects({level:285,job:"super_novice"},[
   {slot:"weapon",inst:{itemId:1102,cards:[300242,300243],refine:0}}],{});
  const g={stats:{ext:{renewalLoadout:{capsuleProcs:fx.extra.procs}}},time:1,recomputeStats(){}};
  const hit={survivorAttackKind:kind};
  capsuleOnHit(g,hit,1,()=>.001);assert.equal(g.capsuleUntil,undefined);
  capsuleOnHit(g,hit,1,()=>.00099);
  assert.equal(g.capsuleUntil[kind==="magic"?"ludeMagic":"ghostSize"],8);
  capsuleProcStats(g,g.stats,()=>({}));
  if(kind==="magic")assert.deepEqual(g.stats.ext.renewalLoadout.affinityRates.magicAttackElement,{water:40,fire:40});
  else assert.equal(g.stats.ext.renewalIgnoreSize,true);
 }
});

import {christmasActive,christmasShopOpen,christmasRedeem} from "./survivor-capsule.mjs";

test("聖誕活動 · 掉寶糖批量兌換一次扣款，拒絕無效數量、超額與限領項目",()=>{
  const when=Date.parse("2026-12-30T10:00:00+08:00");
  const base={capsuleState:{christmas26:{count:105,skin:true},bag:{gum:1,drop:2},misses:49}};
  const redeem=(w,kind,quantity,at=when)=>christmasRedeem(w,kind,kind,{quantity},at);
  const first=redeem(base,"gum",3);
  assert.deepEqual(first.capsuleState,{christmas26:{count:45,skin:true},bag:{gum:4,drop:2},misses:49});
  assert.throws(()=>redeem(first,"gum",3),/不足/);
  const last=redeem(first,"drop",4);
  assert.deepEqual(last.capsuleState,{christmas26:{count:5,skin:true},bag:{gum:4,drop:6},misses:49});
  assert.throws(()=>redeem(last,"drop",1),/不足/);
  for(const n of [0,-1,1.5,null,"3",NaN,Infinity,Number.MAX_SAFE_INTEGER])assert.throws(()=>redeem(base,"drop",n),/異常|不足/);
  for(const k of ["skin","prize","card"])assert.throws(()=>redeem(base,k,2),/數量異常/);
  assert.throws(()=>redeem(base,"gum",2,Date.parse("2027-01-02T00:00:00+08:00")),/未開放/);
  assert.throws(()=>redeem({capsuleState:{...base.capsuleState,bag:{drop:Number.MAX_SAFE_INTEGER}}},"drop",2),/材料數量異常/);
  assert.deepEqual(base.capsuleState,{christmas26:{count:105,skin:true},bag:{gum:1,drop:2},misses:49});
});

test("聖誕活動 · 台灣時間截止、三種帳號限領、兩種糖與原保底互不影響",()=>{
  const end=Date.parse("2026-12-29T00:00:00+08:00"),pool={skins:new Map([["pope",true]]),cards:new Set([4128]),create};
  assert.equal(christmasActive(end-1),true);
  assert.equal(christmasActive(end),false);
  const initial={inventory:[],cards:{4128:1},mvpCapsules:5,capsuleState:{christmas26:{count:1500},misses:149}};
  let wallet=initial;
  const get=(kind,id)=>christmasRedeem(wallet,kind,id,pool,end-1);
  const close=Date.parse("2027-01-02T00:00:00+08:00");
  assert.equal(christmasShopOpen(end),true);
  assert.equal(christmasRedeem(wallet,"drop",null,pool,close-1).capsuleState.bag.drop,1);
  assert.throws(()=>christmasRedeem(wallet,"drop",null,pool,close));
  for(const [kind,id] of [["skin","missing"],["card",0],["prize",-1]])assert.throws(()=>get(kind,id));
  for(const [kind,id] of [["skin","pope"],["card",4128],["prize",baseGear[0].id]]){
    wallet=get(kind,id);
    assert.throws(()=>get(kind,id));
  }
  assert.equal(wallet.capsuleState.petSkins.pope,true);
  assert.equal(wallet.cards[4128],2);
  assert.equal(wallet.inventory[0].safe,true);
  assert.equal(wallet.capsuleState.christmas26.count,900);
  for(let i=0;i<30;i++){wallet=get("gum");wallet=get("drop")}
  assert.equal(wallet.capsuleState.christmas26.count,0);
  assert.deepEqual(wallet.capsuleState.bag,{gum:30,drop:30});
  assert.equal(wallet.capsuleState.misses,149);
  assert.equal(wallet.mvpCapsules,5);
  assert.throws(()=>get("drop"));
  assert.equal(initial.capsuleState.christmas26.count,1500);
  assert.equal(initial.inventory.length,0);
  assert.equal(christmasRedeem(initial,"prize",1001256,pool,end-1).capsuleState.bag[1001256],1);
});

test("Spirit crown pairs gate bonuses by both grades, combined refinement and learned ranks",()=>{
 const pair=(id,crown,grade="A",r=12,ranks={})=>capsuleGearEffects({capsuleRanks:ranks},
  [id,crown].map((itemId,i)=>({slot:i?"head_top":"weapon",inst:{itemId,refine:i?r:12,equipmentGrade:i?grade:"A"}})),{}).extra;
 for(const [id,crown,key] of [[550131,400544,"SOA_TALISMAN_OF_BLUE_DRAGON"],[550132,400544,"SOA_TALISMAN_OF_WHITE_TIGER"],[550134,400546,"SH_CHUL_HO_SONIC_CLAW"],[550135,400546,"SH_HYUN_ROK_CANNON"],[550159,400546,"SH_CHUL_HO_BATTERING"]]){
  assert.equal(pair(id,crown).skills[key]-pair(id,crown,"B").skills[key],24,String(id));
  assert.equal(pair(id,crown,"B").depthWeapon,undefined);
 }
 for(const [id,crown,rank,n,cd,ms] of [
  [550187,401060,"ro_sh_hogogong_strike",7,"SH_CHUL_HO_BATTERING",-250],
  [550197,401220,"ro_soa_talisman_of_four_bearing_god",5,"SOA_TALISMAN_OF_FOUR_BEARING_GOD",-250],
  [550228,401447,"ro_sh_hyun_rok_spirit_power",7,"SH_HYUN_ROK_SPIRIT_POWER",-300],
  [550235,401554,"ro_soa_talisman_of_black_tortoise",5,null,550235]
 ])for(const [grade,r,learned] of [["A",12,n],["B",12,n],["A",11,n],["A",12,n-1]]){
  const fx=pair(id,crown,grade,r,{[rank]:learned});
  assert.equal(cd?fx.cooldowns?.[cd]:fx.radiance,grade==="A"&&r===12&&learned===n?ms:undefined,String(id));
 }
 assert.equal(pair(550155,400544).cooldowns.SOA_EXORCISM_OF_MALICIOUS_SOUL,-300);
 assert.equal(pair(550159,400546).cooldowns.SH_CHUL_HO_SONIC_CLAW,150);
});

// TW itemInfo 440c8d5, snow magic 311247–249, 311260–264, 311316–320, 311331–334, 313820–821.
test("黯淡冰晶的獵靈士與杜蘭族附魔按職階分槽，精煉門檻套用到技能",()=>{
 const first={311247:"SP_SPA",311248:"SP_SWHOO",311249:"SP_CURSEEXPLOSION",
  311260:"SU_SV_STEMSPEAR",311261:"SU_CN_METEOR",311262:"SU_LUNATICCARROTBEAT",311263:"SU_PICKYPECK",311264:"SU_SVG_SPIRIT"};
 const both={311316:"SOA_TALISMAN_OF_BLUE_DRAGON",311317:"SOA_TALISMAN_OF_WHITE_TIGER",311318:"SOA_TALISMAN_OF_RED_PHOENIX",
  311319:"SOA_TALISMAN_OF_BLACK_TORTOISE",311320:"SOA_EXORCISM_OF_MALICIOUS_SOUL",311331:"SH_CHUL_HO_SONIC_CLAW",
  311332:"SH_HOGOGONG_STRIKE",311333:"SH_HYUN_ROKS_BREEZE",311334:"SH_HYUN_ROK_CANNON",313820:"SH_CHUL_HO_BATTERING",313821:"SH_HYUN_ROK_SPIRIT_POWER"};
 for(const [raw,key] of Object.entries({...first,...both})){
  const id=Number(raw),itemId=/^(SP|SOA)_/.test(key)?550089:550090;
  const w={inventory:[{uid:"ice",itemId,refine:12,cards:[]}],raidMaterials:{6752:2}};
  const apply=(wallet,index)=>enchantChange(wallet,"ice",new Set(),index,id,()=>0);
  const one=apply(w,0);
  assert.equal(one.raidMaterials[6752],1);
  if(first[id])assert.throws(()=>apply(one,1),/無法套用/);
  else {
   const two=apply(one,1);
   assert.equal(two.raidMaterials[6752],0);
   assert.equal(depthEffect(["weapon",itemId,12,"A",two.inventory[0].enchantments]).extra.skills[key],70);
  }
  for(let r=0;r<=20;r++){
   const fx=depthEffect(["weapon",itemId,r,"A",one.inventory[0].enchantments]).extra;
   const damage=first[id]?20+10*Math.floor(r/3)+(r>=9&&id!==311261?20:0)+(r>=11?20:0):10+5*Math.floor(r/4)+(r>=9?10:0);
   assert.equal(fx.skills[key],damage,key+" +"+r);
   assert.equal(fx.cooldowns?.[key]??0,id===311261&&r>=9?-1500:0,key+" +"+r);
  }
 }
});

// TW itemInfo 440c8d5. Verify the equipped result, including multi-skill stones.
test("雪花魔力各職業技能逐級檢查雙槽、冷卻及精煉門檻",()=>{
 const cases=[
  [311204,["NC_BOOSTKNUCKLE"],0],
  [311205,["NC_ARMSCANNON"],0],
  [311206,["NC_AXETORNADO"],-1000],
  [311207,["NC_POWERSWING"],0],
  [311208,["NC_VULCANARM"],0],
  [311209,["NC_AXEBOOMERANG"],0],
  [311225,["SO_PSYCHIC_WAVE"],-1500],
  [311227,["SO_VARETYR_SPEAR"],-2000],
  [311229,["SO_POISON_BUSTER"],-1000],
  [311230,["AB_ADORAMUS"],0],
  [311232,["AB_DUPLELIGHT"],0],
  [311241,["WM_SEVERE_RAINSTORM"],-2000],
  [311242,["WM_METALICSOUND"],-2000],
  [311243,["WM_REVERBERATION"],0],
  [311250,["RL_FIREDANCE"],0],
  [311251,["RL_HAMMER_OF_GOD"],-8000],
  [311252,["RL_D_TAIL"],-2000],
  [311253,["RL_S_STORM","RL_BANISHING_BUSTER"],-1000],
  [311254,["RL_R_TRIP"],0],
  [311255,["KO_JYUMONJIKIRI"],-2000],
  [311258,["KO_HAPPOKUNAI","KO_BAKURETSU"],0],
  [311259,["KO_HUUMARANKA"],-2000],
  [311279,["MT_AXE_STOMP"],0],
  [311295,["EM_DIAMOND_STORM"],0],
  [311296,["EM_CONFLAGRATION"],0],
  [311298,["EM_TERRA_DRIVE"],0],
  [311299,["EM_VENOM_SWAMP"],0],
  [311300,["CD_FRAMEN"],0],
  [311301,["CD_ARBITRIUM"],0],
  [311302,["CD_PETITIO"],0],
  [311310,["TR_METALIC_FURY"],0],
  [311311,["TR_RHYTHMSHOOTING"],0],
  [311312,["TR_ROSEBLOSSOM"],0],
  [311321,["SS_KAGENOMAI","SS_KAGEGISSEN"],0],
  [311322,["SS_FUUMASHOUAKU","SS_FUUMAKOUCHIKU"],0],
  [311323,["SS_KUNAIWAIKYOKU","SS_KUNAIKUSSETSU"],0],
  [311324,["SS_SEKIENHOU","SS_REIKETSUHOU","SS_RAIDENPOU","SS_KINRYUUHOU","SS_ANTENPOU"],0],
  [311325,["NW_THE_VIGILANTE_AT_NIGHT"],0],
  [311326,["NW_ONLY_ONE_BULLET"],0],
  [311327,["NW_SPIRAL_SHOOTING"],0],
  [311328,["NW_MAGAZINE_FOR_ONE"],0],
  [311329,["NW_WILD_FIRE"],0],
  [311330,["NW_BASIC_GRENADE","NW_HASTY_FIRE_IN_THE_HOLE","NW_GRENADES_DROPPING"],0],
  [311335,["HN_DOUBLEBOWLINGBASH"],0],
  [311336,["HN_MEGA_SONIC_BLOW"],0],
  [311337,["HN_SHIELD_CHAIN_RUSH"],0],
  [311338,["HN_SPIRAL_PIERCE_MAX"],0],
  [311339,["HN_METEOR_STORM_BUSTER","HN_JUPITEL_THUNDER_STORM"],0],
  [311341,["HN_NAPALM_VULCAN_STRIKE","HN_GROUND_GRAVITATION"],0],
  [311444,["MT_SPARK_BLASTER"],0],
  [311445,["MT_TRIPLE_LASER"],0],
  [311446,["MT_MIGHTY_SMASH"],0],
  [313802,["MT_RUSH_STRIKE"],0],
  [313803,["MT_POWERFUL_SWING"],0],
  [313804,["MT_ENERGY_CANNONADE"],0],
  [313812,["CD_DIVINUS_FLOS"],0],
  [313814,["TR_RHYTHMICAL_WAVE"],0],
  [313815,["NW_WILD_SHOT"],0],
  [313816,["NW_MIDNIGHT_FALLEN"],0]
 ];
 assert.equal(cases.length,59);
 for(const [id,keys,cd] of cases){
  const both=id>=311279;
  const apply=(w,slot)=>enchantChange(w,"ice",new Set(),slot,id,()=>0);
  const one=apply({inventory:[{uid:"ice",itemId:550089,refine:12,cards:[]}],raidMaterials:{6752:2}},0);
  if(!both)assert.throws(()=>apply(one,1),/無法套用/);
  const gear=both?apply(one,1):one;
  for(let r=0;r<=20;r++){
   const fx=depthEffect(["weapon",550089,r,"A",gear.inventory[0].enchantments]).extra;
   for(const key of keys){
    const cooldown=key==="RL_BANISHING_BUSTER"?0:cd;
    const damage=both?2*(10+5*Math.floor(r/4)+(r>=9?10:0)):20+10*Math.floor(r/3)+(r>=9&&!cooldown?20:0)+(r>=11?(id===311205?10:20):0);
    assert.equal(fx.skills[key],damage,key+" +"+r);
    assert.equal(fx.cooldowns?.[key]??0,r>=9?cooldown:0,key+" +"+r);
   }
  }
 }
});

test("忍者雙刃、副手與終極初學者冠冕的雙 A 加成",()=>{
 const hat=["head_top",400541],blade=["weapon",28789];
 const pair=depthEffect(blade,hat,["shield",510172]).extra;
 assert.equal(pair.skills.SS_KUNAIKAITEN,95);
 assert.equal(pair.cooldowns.SS_KUNAIKUSSETSU,-700);
 for(const slot of ["accessory","shield"]){
   const fx=depthEffect(blade,hat,[slot,510172,12,"B"]).extra;
   assert.equal(fx.cooldowns?.SS_KUNAIKUSSETSU,undefined);
 }
 assert.equal(depthEffect(["weapon",650046],hat).extra.cooldowns.KO_JYUMONJIKIRI,-1500);
 assert.equal(depthEffect(["weapon",500094],["head_top",400545]).extra.skills.HN_DOUBLEBOWLINGBASH,69);
});

import {renewalAffinityMultiplier} from "./survivor-renewal-stats.mjs";
test("輕便望遠鏡只抽普通版，保底、卸下改造、空卡槽及碎片扣除",()=>{
 const seed={...wallet,capsuleState:{bag:{1001256:1},misses:149}};
 const prize=capsuleDraw(seed,410235,1,item=>({...create(item),uid:"glass",refine:0}),()=>.999);
 assert.deepEqual(prize.results,["保底"]);
 const base=prize.wallet;
 assert.deepEqual(base.inventory[0].cards,[]);
 assert.throws(()=>capsuleDraw(seed,410339,1,create,()=>0));
 assert.throws(()=>capsuleUpgrade(base,"glass",new Set(["glass"])));
 const next=capsuleUpgrade(base,"glass",new Set());
 assert.equal(next.capsuleState.bag[1001256],0);
 assert.equal(next.inventory[0].itemId,410339);
 assert.deepEqual(next.inventory[0].cards,[null]);
 assert.equal(next.inventory[0].uid,"glass");
 assert.equal(base.inventory[0].itemId,410235);
 assert.throws(()=>capsuleUpgrade(next,"glass",new Set()));
});
test("望遠鏡每 20 點只增加對應兩種族的物理傷害，600 和 160 分開計算",()=>{
 const groups={str:["Formless","Undead"],agi:["Brute","Plant"],vit:["Insect","Fish"],
  int:["Demon","DemiHuman"],dex:["Angel","Dragon"],luk:["Player_Human","Player_Doram"]};
 for(const id of [410235,410339]){
  const lt=id===410339,hit=lt?20:10,unit=lt?2:1;
  const effect=(stats,traits={})=>{
   const grant={};
   return {...capsuleGearEffects({stats,traits},[{slot:"head_mid",inst:{itemId:id}}],grant),grant};
  };
  for(const [stat,races] of Object.entries(groups))for(const n of [19,20,39,40,120]){
   const ctx=effect({[stat]:n});
   assert.equal(ctx.flat.hit,hit);
   for(const Race of Object.values(groups).flat()){
    const f=kind=>renewalAffinityMultiplier(ctx.affinity,{Race},{kind});
    assert.equal(f("weapon"),1+(races.includes(Race)?unit*Math.floor(n/20):0)/100,stat+" "+n+" "+Race);
    assert.equal(f("magic"),1);
   }
  }
  for(const luk of [99,100])for(const CRT of [9,10]){
   const ctx=effect({str:100,agi:100,vit:100,int:100,dex:100,luk},{POW:50,STA:30,WIS:20,SPL:25,CON:25,CRT});
   const full=luk===100,high=lt&&CRT===10;
   assert.equal(ctx.flat.hit,hit+(full?10:0));
   assert.equal(ctx.special.res??0,lt&&full?10:0);
   assert.equal(ctx.affinity.damageRace.all??0,full?10:0);
   assert.equal(renewalAffinityMultiplier(ctx.affinity,{Race:"Dragon"}),1+(5*unit+(full?10:0))/100);
   assert.equal(ctx.special.patk??0,high?5:0);
   assert.equal(ctx.grant.POW??0,high?5:0);
  }
 }
});
test("望遠鏡及求生哨只開放同版本套裝，卸下與混搭均無套裝效果",()=>{
 for(const glass of [410235,410339,null])for(const whistle of [420194,420343,null]){
  const eq=[glass,whistle].filter(Boolean).map(itemId=>({inst:{itemId}}));
  const {extra}=capsuleGearEffects({},eq,{});
  const value=glass===410235&&whistle===420194?10:glass===410339&&whistle===420343?15:0;
  assert.equal(extra.delay??0,value);
  assert.equal(extra.fixed??0,value?200:0);
  assert.equal(extra.cooldowns?.NV_FIRSTAID??0,value?5000:0);
  assert.equal(!!extra.procs?.telescopeAid,!!value);
 }
});

test("Celine LT thresholds, each named pair once, no automatic spell recursion",()=>{
 const build=(...ids)=>capsuleGearEffects({},ids.map(itemId=>({inst:{itemId,refine:13,equipmentGrade:"A",cards:itemId===450272?[31023]:[]}})),{});
 const set=build(450272,490866,490867,18849);
 assert.equal(set.extra.matk,288+200+40+91);
 assert.equal(set.special.smatk,12);
 assert.equal(set.extra.delay,14);
 assert.equal(set.extra.fixedRate,70);
 assert.equal(set.affinity.magicDamageClass.boss,22+10+10+10+80);
 assert.equal(set.affinity.magicDamageRace.all,25);
 assert.equal(set.affinity.magicAttackElement.dark,20);
 assert.equal(set.affinity.magicDamageElement.all,55);
 assert.equal(build(450272,28513).extra.matk,288+104);
 assert.equal(build(490482,28513).affinity.magicDamageElement.all,25);
 assert.equal(build(450272,490866,490866).extra.matk,488);
 const basic={src:"atk_sword",survivorAttackKind:"weapon"};
 const cast=(fx,hit=basic,n=0)=>capsuleAutocasts({capsuleProcs:fx.extra.procs},hit,"atk_sword",()=>n).map(r=>[r.skill,r.level]);
 assert.deepEqual(cast(set),[["WL_SOULEXPANSION",5],["AG_SOUL_VC_STRIKE",4],["AG_MYSTERY_ILLUSION",4],["SS_ANTENPOU",8]]);
 assert.deepEqual(cast(set,basic,.05),[]);
 assert.deepEqual(cast(set,{...basic,survivorEquipmentProc:true}),[]);
 assert.deepEqual(cast(set,{survivorAttackKind:"magic"}),[["AB_VITUPERATUM",1]]);
 assert.deepEqual(cast(build(490866,2980),basic,.02),[["SO_VARETYR_SPEAR",10],["SO_EARTHGRAVE",5]]);
 const g={time:2,stats:{ext:{renewalLoadout:{capsuleProcs:set.extra.procs}}},recomputeStats(){}};
 capsuleOnHit(g,{survivorAttackKind:"magic"},10,()=>0);
 assert.equal(g.capsuleUntil.celine,12);
 assert.equal(g.capsuleUntil.celinePair,62);
 for(const time of [2,11.99,12,13]){
   const stats={ext:{renewalLoadout:{capsuleProcs:set.extra.procs,skillWeapons:{delay:14},damageRates:{matkRate:10}}}};
   capsuleProcStats({...g,time},stats,()=>({}));
   const {skillWeapons,damageRates}=stats.ext.renewalLoadout;
   assert.equal(skillWeapons.delay,time<12?64:14);
   assert.equal(damageRates.matkRate,time<12?35:10);
 }
});
