import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {learnJobSkill} from "./survivor-ro-job-progress.mjs";

function verifyMineMigration(q){
 const data=JSON.parse(readFileSync(new URL("./survivor-mine-weapons.json",import.meta.url),"utf8"));
 const recipes=Object.values(data).filter(row=>row.plan);
 const ids=new Set(recipes.flatMap(row=>[row.id,row.fromId]));
 assert.equal(ids.size,37);
 const kept=[...ids].map(itemId=>({itemId,uid:"legacy-"+itemId,tier:1,refine:12,grade:"A",cards:[4001],enchantments:[123],safe:true}));
 const items=structuredClone(kept);
 for(const item of items)Object.assign(item,{quality:5,unid:true,affixes:[{stat:"atk",value:8}]});
 assert.equal(q.WI(items,[]),true);
 assert.deepEqual(items,kept);
 assert.equal(q.WI(items,[]),false);
 console.log("MINE_MIGRATION_OK",items.length);
}

function verifyGenetic(q,app,events,base){
 const config={...base,level:200,jobLevel:70,priorJobLevel:50,highProgress:{merchant:{level:50,skills:{}},alchemist:{level:50,skills:{}}}};
 const id="ro_gn_training_sword";
 assert.equal(q.survivorRenewal[id].kind,"upperPassive");
 for(const [itemId,type] of [[1101,"1hSword"],[1201,"Dagger"],[1301,"1hAxe"],[1352,"2hAxe"],[1501,"Mace"],[null,"Fist"]]){
   let baseline;
   for(let rank=0;rank<=5;rank++){
     const blank=structuredClone(config),c=rank?learnJobSkill(q.survivorHighTree(blank),blank,"GN_TRAINING_SWORD",rank,true):blank;
     if(itemId){
       const uid="genetic-"+itemId;
       c.inventory.push({uid,itemId,refine:0,cards:[],tier:1,quality:1,affixes:[],enchantments:[]});
       c.equipped.weapon=uid;
     }else delete c.equipped.weapon;
     const load=q.yg(c),panel=q.K5(c),g=new q.Is(app,q.Oc(c),{},load,events,"prontera");
     try{
       const st=g.stats,ctx=st.ext.renewalLoadout,n=type==="1hSword"||type==="Dagger"?rank:0;
       assert.equal(load.survivorPassiveRanks?.[id]??0,rank);
       assert.ok(ctx.complete);assert.equal(ctx.weaponType,type);
       if(rank)assert.ok(q.survivorTreeEffect(id,rank).includes("熟練 ATK +"+10*rank+"，命中 +"+3*rank));
       const e=g.spawnEnemy("poring",1,false,{x:g.player.x,y:g.player.y+26});
       q.survivorConfigureDummy(e,{...dummyConfig,Class:"Normal"});
       st.ext.renewalMaximize=true;
       const damage=q.survivorTaiwanBasicDamage(g,e,{src:g.basicAttack,part:"普攻",element:"neutral"},{landed:true,critical:false,profile:{multiplier:1}});
       // Use a high-FLEE target away from both chance caps and sample every percentile.
       e.survivorDummyRecord.Agi=238;
       const hits=Array.from({length:100},(_,i)=>q.survivorBasicAccuracy(g,e,100,{src:g.basicAttack},()=>i/100)).filter(a=>a?.landed).length;
       if(rank===0)baseline={hit:st.ext.renewalDerived.hit,damage,hits};
       assert.equal(hits-baseline.hits,3*n,type+" Lv."+rank+" hit roll");
       assert.ok(damage>0);
       assert.equal(damage-baseline.damage,10*n,type+" Lv."+rank);
       for(const stats of [panel,st]){
         assert.equal(stats.ext.renewalDerived.hit-baseline.hit,3*n);
         assert.equal(q.survivorWeaponMasteryBonus(stats.ext),10*n);
         assert.equal(new Map(q.survivorDetailRows(stats)[0]).get("單手劍熟練 ATK")??0,10*n);
       }
     }finally{g.destroy()}
   }
 }
 console.log("GENETIC_SWORD_OK",36);

 const cart="ro_gn_remodeling_cart";
 assert.equal(q.survivorRenewal[cart].kind,"upperPassive");
 let cannon;
 for(let rank=1;rank<=5;rank++){
   const c=learnJobSkill(q.survivorHighTree(config),structuredClone(config),"GN_REMODELING_CART",rank,true);
   const load=q.yg(c),g=new q.Is(app,q.Oc(c),{},load,events,"prontera");
   try{
     assert.equal(load.survivorPassiveRanks[cart],rank);
     const desc=q.survivorTreeEffect(cart,rank);
     assert.ok(desc.includes("提高 "+50*rank+" 個百分點")&&desc.includes("滿載重量 "+(8000+500*rank)));
     assert.ok(desc.includes("手推車加農砲固定按改良 Lv.5")&&!desc.includes("僅作學習前置"));
     const ratio=(key,lv)=>q.upperProfile(g,q.survivorUpperData[key],lv).ratio;
     const shots=Array.from({length:5},(_,i)=>ratio("GN_CARTCANNON",i+1));
     cannon??=shots;
     assert.deepEqual(shots,cannon);
     for(const str of [1,119,120,150]){
       g.stats.str=str;
       const bonus=50*rank+Math.floor((8000+500*rank)/(150-Math.min(str,120)));
       for(let lv=1;lv<=10;lv++)assert.equal(ratio("GN_CART_TORNADO",lv),(200*lv+bonus)/100);
     }
   }finally{g.destroy()}
 }
 console.log("GENETIC_CART_OK",5);
}

const dummyConfig={Race:"Formless",Size:"Medium",Element:"Neutral",ElementLevel:1,Defense:0,MagicDefense:0,Res:0,Mres:0};
export function verifyCombatTargets(q,make,app,events,genetic){
 verifyMineMigration(q);
 verifyGenetic(q,app,events,genetic);
 function setup(mode){
  const g=make();g.addNumber=()=>{};let e;
  const dummy=mode.endsWith("Dummy");
  if(dummy){
    q.svCorePlaceTargets(g,"poring",true);
    e=g.enemies.find(x=>x.svCoreDummy);
    q.survivorConfigureDummy(e,{...dummyConfig,Class:mode==="bossDummy"?"Boss":"Normal"});
    assert.equal(!!e.def.boss,mode==="bossDummy");
    assert.equal(q.survivorOriginalMonster(e).Class,mode==="bossDummy"?"Boss":"Normal");
    g.trainingDamage={recentDamage:0,recentHits:[],peak:0};
    q.survivorTrackSecond(g,g.trainingDamage,()=>true);
  }else if(mode==="mob"){
    e=g.spawnEnemy("poring",1,false,{x:g.player.x,y:g.player.y+42});
  }else{
    const run=q.towerInit(g,q.towerPool(),()=>{});
    run.world=mode==="world";
    q.towerSpawn(g,"orc_hero");
    e=run.boss;
  }
  if(!dummy&&mode!=="world")e.hp=e.maxHp=1e12;
  g.charExp={level:250};
  Object.assign(g.stats.ext.renewalLoadout,{level:250,upperRanks:{ro_gc_darkcrow:5},otherMatk:50000});
  g.stats.atk=g.stats.atkRanged=g.stats.matk=10000;
  g.time=5;g.schedule=(_,fn)=>fn();g.survivorCanHit=()=>true;
  return {g,e};
 }
 const marks={
  GC_DARKCROW:"upperCrow",SHC_FATAL_SHADOW_CROW:"upperCrow",MT_RUSH_QUAKE:"rushQuakeUntil",
  IQ_OLEUM_SANCTUM:"upperOil",SS_FUUMASHOUAKU:"nightmareUntil",SS_KUNAIWAIKYOKU:"nightmareUntil",
  SS_ANTENPOU:"nightmareUntil",SS_KAGEGARI:"nightmareUntil",WL_COMET:"capsuleMagicPoisonUntil",
  WL_FROSTMISTY:"mistyFrostUntil",DK_SERVANT_W_SIGN:"upperEffects",RL_H_MINE:"upperEffects",
  SR_EARTHSHAKER:"earthShakerUntil",IQ_BROKENHEAVEN:"judgementBrandUntil"
 };
 const followUps={WL_FROSTMISTY:"WL_JACKFROST",SS_KAGEGARI:"SS_KAGEAKUMU",IQ_OLEUM_SANCTUM:"IQ_EXPOSION_BLASTER",WL_COMET:"WL_JACKFROST"};
 let checked=0;
 for(const mode of ["mob","boss","normalDummy","bossDummy","world"]){
  for(const [key,field] of Object.entries(marks)){
    const {g,e}=setup(mode);
    try{
      const desc=mode+" "+key;
      const state=()=>field==="upperEffects"?e.upperEffects?.[key]:e[field];
      const outgoing=range=>q.upperOutgoing(g,e,{src:"bash",part:"技能",survivorWeaponRange:range,survivorAttackKind:"weapon"},100);
      let damage=0;
      const log=g.logDamage;
      g.logDamage=function(...args){damage+=args[2];return log.apply(this,args)};
      function strike(id){
        damage=0;
        const s=q.survivorUpperData[id];
        q.upperStrike(g,{id:s.id,mod:()=>({})},s,s.max,[e],e,0,e);
        return damage;
      }
      g.survivorCanHit=()=>false;
      assert.equal(strike(key),0,desc);
      assert.ok(!state(),desc+" blocked");
      g.survivorCanHit=()=>true;
      const next=followUps[key],before=next&&strike(next);
      assert.ok(strike(key)>0&&state(),desc+" hit");
      if(mode==="world"||mode.endsWith("Dummy"))assert.ok((g.trainingDamage??g.towerRun).peak>0,desc);
      if(field==="upperCrow"){
        assert.equal(outgoing("melee"),mode==="normalDummy"||mode==="mob"?250:175,desc);
        assert.equal(outgoing("ranged"),100,desc);
      }
      if(key==="MT_RUSH_QUAKE")for(const range of ["melee","ranged"])assert.equal(outgoing(range),150,desc);
      if(key==="IQ_OLEUM_SANCTUM")assert.equal(outgoing("ranged"),115,desc);
      if(key==="WL_COMET")assert.equal(q.capsuleMagicPoison(g,e,{element:"fire"}),1.5,desc);
      if(next)assert.ok(before>0&&strike(next)>before,desc+" "+next);
      checked++;
    }finally{g.destroy()}
  }
 }
 console.log("HIT_EFFECTS_OK",checked);
 // Feed every attack ID through the real settlement and DPS code, independent of cast prerequisites.
 let settled=0;
 for(const mode of ["normalDummy","bossDummy","world"]){
  const {g,e}=setup(mode);
  try{
    let sum=0;
    const score=g.trainingDamage??g.towerRun;
    for(const [id,s] of Object.entries(q.survivorRenewal)){
      if(s.kind!=="attack")continue;
      const hit={src:id,part:"技能",final:true,survivorIgnoreElement:true,element:"neutral",
        survivorAttackKind:s.magic?"magic":"weapon",survivorWeaponRange:s.ranged?"ranged":"melee"};
      const hp=e.hp;
      const d=g.damageEnemy(e,10000,hit);
      assert.ok(d>0&&Number.isFinite(d),mode+" "+id+" "+d);
      assert.equal(e.hp,hp,mode+" "+id);
      sum+=d;
      assert.ok(Math.abs(score.peak-sum)<.00001,mode+" "+id+" "+score.peak+" vs "+sum);
      settled++;
    }
  }finally{g.destroy()}
 }
 console.log("ATTACK_SETTLEMENT_OK",settled);
}
