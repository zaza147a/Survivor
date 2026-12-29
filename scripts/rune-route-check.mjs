import assert from 'node:assert/strict';

// Probe state transitions using the character and learned ranks from the live
// job fixture. Keep this separate from its actual normal-map event comparison.
export function checkRuneRoutes(q,game,c,one,ids){
 const plan={holes:{one:6},one,defense:{core:"盾",pair:""},aura:{core:"活",pair:""}};
 const raid=routeId=>({script:{survivorRaid:{custom:true,routeId},
  survivorExpedition:{customRaid:true,runeZone:routeId==='gauntlet'?undefined:routeId}}});
 const custom={runeField:raid('runeField'),runeVault:raid('runeVault'),gauntlet:raid('gauntlet'),
  worldB:{towerRun:{world:true,worldB:true}},customDummy:{trainingDamage:{custom:true}}};
 const normal=[{script:{}},{script:{survivorRaid:{routeId:'gauntlet'},survivorExpedition:{}}},
  {towerRun:{world:true}},{towerRun:{world:false}},{trainingDamage:{custom:false}}];
 const raw=1000000;
 for(const [mode,route] of Object.entries(custom)){
  const g={stats:game.stats,loadout:game.loadout,weapons:game.weapons,survivorPermanentSkills:game.survivorPermanentSkills,
   time:0,player:{},...route};
  q.runeEquip(g,c,plan);
  assert.equal(g.runes?.id,one.core,one.core+' '+mode);
  assert.equal(g.runes.mode,mode);
  const owner=g.runes;
  for(const src of ids){
   assert.ok(owner.ids.has(src),one.core+' '+src);
   const rate=q.runeCoreRates[one.core]?.[one.pair.includes("咒")?1:0]??1;
   assert.equal(q.runeCoreDamage(g,{src},raw),Math.max(1,Math.round(raw*rate)));
  }
  const src=ids[0],e={hp:1};
  for(const dest of normal){
   const next={...g,script:{},towerRun:null,trainingDamage:null,...dest};
   for(const h of [{src},{src,runeEcho:true,runeOwner:owner},{src:'atk'}])
    assert.equal(q.runeCoreDamage(next,h,raw),raw);
   const callbacks=[];
   const moving={...g,schedule:(_,fn)=>callbacks.push(fn),survivorCanHit:()=>true,damageEnemy:()=>assert.fail('stale echo')};
   q.runeRepeat(moving,owner,e,src,raw);
   assert.equal(callbacks.length,1);
   Object.assign(moving,next);
   callbacks[0]();
   q.runeEquip(next,c,plan);
   assert.ok(!next.runes&&!next.runeAura&&!next.runeDefense&&!next.runePreferred);
  }
 }
}
