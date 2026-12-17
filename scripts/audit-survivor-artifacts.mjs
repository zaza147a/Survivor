// Isolate each chest artifact with identical rolls. The attack and spell use
// the built TWRO paths before the last integer rounding and HP cap.
import assert from "node:assert/strict";

export function auditArtifacts(q,app,events){
  const c=q.survivorPreviewCharacter("swordsman");
  c.level=99;
  Object.assign(c.stats,{str:90,dex:60,int:90});
  const game=new q.Is(app,q.Oc(c),{},q.yg(c),events,"prontera");
  try{
    const target=game.spawnEnemy("poring",1,false,{x:game.player.x+32,y:game.player.y});
    function sample(){
      const s=game.stats;
      return {
        multiplier:game.damageMultiplier(),
        ordinary:q.survivorTaiwanBasicDamage(game,target,{src:game.basicAttack},{critical:false,profile:{multiplier:1}}),
        critical:q.survivorTaiwanBasicDamage(game,target,{src:game.basicAttack},{critical:true,profile:{multiplier:1}}),
        magic:q.survivorTaiwanMagicDamage(game,target,{src:"firebolt",survivorAttackKind:"magic",survivorTaiwanRatio:1,element:"Fire"}),
        critChance:s.critChance,critMult:s.critMult,area:s.areaMult,hp:s.maxHp,
        flee:s.ext.renewalDerived.flee,def:s.ext.renewalDerived.hardDef,
        zeny:s.zenyMult,exp:s.expMult,drop:s.ext.runDrop??0,armor:s.ext.runArmor??0,cast:s.castHaste,poison:s.ext.runPoison??0
      };
    }
    game.stats.ext.renewalMaximize=true;
    const baseline=sample(),rows=[];
    const average=s=>s.ordinary*(1-s.critChance)+s.critical*s.critChance;
    const artifacts=Object.values(q.Rs).filter(item=>item.slot==="deity");
    assert.equal(artifacts.length,13);
    const offensive=new Set(["g_war","g_executioner","g_might","g_thought","g_memory","g_binding","g_torment","g_trickery"]);
    for(const count of [1,10,20,50]){
      for(const item of artifacts){
        const vals=Array(count).fill(15);
        game.runItems.grant({slot:item.slot,item:item.id,vals,quality:2});
        game.recomputeStats();
        game.stats.ext.renewalMaximize=true;
        const stats=sample();
        assert.ok(stats.magic>0&&stats.critical>0,item.id);
        const row={item:item.id,count,text:q.so.itemText(item,vals),stats};
        if(item.id==="g_trickery"){
          const activate=()=>game.addBuff("dodgeDmg",game.stats.ext.dodgeDmg,q.CP,item.id);
          game.time+=1;
          activate();
          row.active=sample();
          game.time+=2;
          activate();
          game.time+=q.CP-.1;
          assert.equal(sample().multiplier,row.active.multiplier);
          game.time+=.2;
          assert.equal(sample().multiplier,stats.multiplier);
        }
        const result=row.active??stats;
        row.basicGain=average(result)/average(baseline)-1;
        row.magicGain=result.magic/baseline.magic-1;
        if(offensive.has(item.id)){
          assert.ok(row.basicGain<=3.01&&row.magicGain<=3.01,item.id);
          if(count>=20){
            assert.ok(row.basicGain>=2-1e-9&&row.magicGain>=2-1e-9,item.id);
            assert.ok(item.capped(count*15),item.id);
          }
        }
        rows.push(row);
      }
    }
    const at=(id,count=10)=>rows.find(r=>r.item===id&&r.count===count);
    assert.ok(at("g_executioner").stats.critical>baseline.critical);
    assert.equal(at("g_wind").stats.flee,baseline.flee+30);
    assert.equal(at("g_trickery",50).active.multiplier,4);
    assert.equal(at("g_binding",50).stats.multiplier,3);
    assert.equal(at("g_war",50).stats.multiplier,3.3);

    assert.equal(at("g_torment",20).stats.poison,2.5);
    assert.equal(at("g_trickery",20).stats.multiplier,1);
    assert.equal(at("g_binding",10).stats.multiplier,2);
    assert.equal(at("g_bulwark",50).stats.armor,.4);
    const use=(id,vals)=>{
      const item=q.Rs[id];
      game.runItems.grant({slot:item.slot,item:id,vals,quality:2});
      game.recomputeStats();
    };
    const snapshot=()=>{
      const s=game.stats;
      return {...s,...s.ext,...s.ext.renewalDerived};
    };
    game.runItems.slots.clear();
    game.recomputeStats();
    const plain=snapshot(),items=[];
    for(const item of Object.values(q.Rs)){
      game.runItems.slots.clear();
      const vals=[item.range[1]];
      use(item.id,vals);
      const diff=Object.entries(snapshot()).filter(([k,v])=>Number.isFinite(v)&&plain[k]!==v).map(([k])=>k);
      const text=q.so.itemText(item,vals);
      assert.ok(text&&!/undefined|NaN/.test(text),item.id);
      items.push({id:item.id,text,diff});
    }
    assert.deepEqual(items.filter(r=>!r.diff.length),[]);
    game.runItems.slots.clear();
    game.recomputeStats();
    use("p_dmg",[.4]);
    game.stats.ext.renewalMaximize=true;
    const withPotion=sample();
    use("g_binding",Array(20).fill(15));
    game.stats.ext.renewalMaximize=true;
    const combined=sample();
    assert.ok(Math.abs(combined.magic/withPotion.magic-3)<1e-9);
    assert.ok(Math.abs(combined.ordinary/withPotion.ordinary-3)<1e-9);
    game.runItems.slots.clear();
    game.recomputeStats();
    const ids=["p_cast","e_cast","b_cast"];
    const rules=Object.fromEntries(Object.keys(q.Rs).map(id=>[id,ids.includes(id)?{cap:2}:{banned:true}]));
    q.setChestUi({preferences:{chestRules:{[game.classDef.id]:rules},chestPriorities:{},skillRules:{},priorities:{}}});
    assert.deepEqual(game.rollChest(),[]);
    game.loadout.survivorAttackRanks={firebolt:5};
    const first=game.rollChest();
    console.log("CAST_BEFORE_SKILL",first.map(card=>card.item));
    assert.deepEqual(first.map(card=>card.item).sort(),ids.slice().sort());
    const bolt=game.configureWeapon(q.we.firebolt.create());
    game.weapons.push(bolt);
    game.openingCost=0;
    for(const id of ids){
      const hand=game.rollChest();
      const card=hand.find(c=>c.item===id);
      assert.ok(card,id);
      assert.equal(q.survivorChooseChestCard(game,[card]),card);
      const before=bolt.finalCastTime(game);
      game.chooseChest(card);
      assert.ok(bolt.finalCastTime(game)<before,id);
      const next=game.rollChest().find(c=>c.slot===card.slot);
      assert.equal(next.item,id);
      assert.equal(next.refine,1);
      game.chooseChest(next);
      assert.ok(!game.rollChest().some(c=>c.slot===card.slot));
    }
    game.runItems.slots.clear();
    for(const id of ["p_hp","e_hp","b_dmg"])use(id,[.1]);
    assert.deepEqual(game.rollChest(),[],"occupied slots cannot switch items");
    q.setChestUi(null);
    game.runItems.slots.clear();
    game.recomputeStats();
    assert.ok(!q.Rs.b_double);
    target.hp=target.maxHp=1e6;
    game.stats.doubleChance=1;
    assert.ok(bolt.release(game,{kind:"enemy",e:target}));
    assert.ok(!bolt.echo);
    game.recomputeStats();
    function incoming(kind){
      game.hp=game.stats.maxHp;
      const before=game.hp;
      game.hurtPlayer(500,null,false,undefined,false,false,kind==="magic",kind);
      return before-game.hp;
    }
    const physical=incoming("weapon"),magic=incoming("magic");
    use("g_bulwark",Array(10).fill(15));
    use("p_armor",[5,5]);
    use("e_armor",[.05,.05,.05]);
    for(const [kind,base] of [["weapon",physical],["magic",magic]]){
      const taken=incoming(kind);
      console.log(kind,base,taken);
      assert.ok(base>0&&Math.abs(base*.6-taken)<=1,kind);
    }
    return {baseline,rows,items};
  }finally{q.setChestUi(null);game.destroy()}
}
