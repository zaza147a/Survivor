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
        magic:q.survivorTaiwanMagicDamage(game,target,{src:"fire_bolt",survivorAttackKind:"magic",survivorTaiwanRatio:1,element:"Fire"}),
        critChance:s.critChance,critMult:s.critMult,area:s.areaMult,hp:s.maxHp,
        flee:s.ext.renewalDerived.flee,def:s.ext.renewalDerived.hardDef,
        double:s.doubleChance,zeny:s.zenyMult,exp:s.expMult,discovery:s.discovery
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
    return {baseline,rows};
  }finally{game.destroy()}
}
