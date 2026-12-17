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
        critical:q.survivorTaiwanBasicDamage(game,target,{src:game.basicAttack},{critical:true,profile:{multiplier:1}}),
        magic:q.survivorTaiwanMagicDamage(game,target,{src:"firebolt",survivorAttackKind:"magic",survivorTaiwanRatio:1,element:"Fire"}),
        critChance:s.critChance,critMult:s.critMult,area:s.areaMult,hp:s.maxHp,
        flee:s.ext.renewalDerived.flee,def:s.ext.renewalDerived.hardDef,
        double:s.doubleChance,zeny:s.zenyMult,exp:s.expMult,drop:s.ext.runDrop??0,armor:s.ext.runArmor??0,cast:s.castHaste,poison:s.ext.runPoison??0
      };
    }
    const baseline=sample(),rows=[];
    const artifacts=Object.values(q.Rs).filter(item=>item.slot==="deity");
    assert.equal(artifacts.length,13);
    for(const count of [1,10,20,50]){
      for(const item of artifacts){
        const vals=Array(count).fill(15);
        game.runItems.grant({slot:item.slot,item:item.id,vals,quality:2});
        game.recomputeStats();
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
        rows.push(row);
      }
    }
    const at=(id,count=10)=>rows.find(r=>r.item===id&&r.count===count);
    assert.ok(at("g_executioner").stats.critical>baseline.critical);
    assert.equal(at("g_wind").stats.flee,baseline.flee+30);
    assert.equal(at("g_trickery",50).active.multiplier,1.6);
    assert.equal(at("g_binding",50).stats.multiplier,1.3);
    assert.equal(at("g_war",50).stats.multiplier,1.6);
    assert.equal(at("g_might").stats.double,.2);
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
    const bolt=game.configureWeapon(q.we.firebolt.create());
    game.weapons.push(bolt);
    const cast=bolt.finalCastTime(game);
    assert.ok(cast>0&&bolt.survivorRepeat&&!bolt.noRepeat);
    for(const id of ["p_cast","e_cast","b_cast"]){
      assert.ok(!game.uselessItems().has(id),id);
      game.runItems.slots.clear();
      use(id,[.1]);
      assert.ok(bolt.finalCastTime(game)<cast,id);
    }
    game.runItems.slots.clear();
    use("b_double",[.05]);
    assert.equal(game.stats.doubleChance,.05);
    use("g_might",Array(20).fill(20));
    use("b_double",Array(10).fill(.05));
    assert.equal(game.stats.doubleChance,.5);
    // Guarantee the roll only for this release so the test is deterministic.
    game.stats.doubleChance=1;
    let casts=0;
    target.hp=target.maxHp=1e6;
    const original=bolt.fire.bind(bolt);
    bolt.fire=(...args)=>{const result=original(...args);if(result)casts++;return result};
    assert.ok(bolt.release(game,{kind:"enemy",e:target}));
    assert.ok(bolt.echo,"No skill repeat scheduled");
    bolt.fireEcho(game);
    assert.equal(casts,2);
    assert.equal(bolt.echo,null);
    assert.ok(!game.weapons.find(w=>w.id===game.basicAttack)?.survivorRepeat);
    game.runItems.slots.clear();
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
  }finally{game.destroy()}
}
