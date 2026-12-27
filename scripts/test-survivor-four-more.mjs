import {test} from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {runInNewContext} from "node:vm";
import {renewalEffectiveMonsterStats,renewalSkillWeaponBonuses} from "./survivor-renewal-stats.mjs";
import {soloSettings} from "./survivor-solo-controls.mjs";
const read=p=>readFileSync(new URL(p,import.meta.url),"utf8");
const items=Object.fromEntries(Object.values(JSON.parse(read("survivor-renewal-drop-items.json")).items).map(v=>[v.Id,v]));
const gear=(itemId,refine)=>renewalSkillWeaponBonuses([{inst:{itemId,refine}}],items);
for(const [id,key,threshold,rate] of [[1396,"NC_POWERSWING",6,80],[1396,"NC_AXEBOOMERANG",6,80],[13146,"RL_FIREDANCE",9,25],[28241,"RL_R_TRIP",7,20],[28242,"RL_BANISHING_BUSTER",7,20],[28243,"RL_D_TAIL",9,15]]){
 test("Renewal "+id+" "+key,()=>{
  assert.equal(gear(id,threshold-1).skills[key],undefined);
  assert.equal(gear(id,threshold).skills[key],rate);
  assert.equal(gear(id,12).skills[key],id===28243?30:rate);
 });
}
const data=JSON.parse(read("survivor-upper.json"));
const source=read("survivor-renewal-skills.js");
const slice=(start,end)=>source.slice(source.indexOf(start),source.indexOf(end,source.indexOf(start)+1));
const ctx={
 renewalEffectiveMonsterStats,survivorSuitonAt:()=>null,survivorStoneActive:()=>false,
 survivorEsDefense:(_,e,s)=>s,survivorSignumDefense:(_,s)=>s,
 survivorBuffBlocksRefresh:()=>false,survivorBaseSkillRank:(_,w)=>w.rank,
 survivorStarComfortStats:()=>{},survivorSelfSongStats:()=>{},
 survivorUpperData:data,survivorRenewal:Object.fromEntries(Object.values(data).map(s=>[s.id,s])),
 survivorPhysicalRanged:id=>id==="gun",survivorOriginalMonster:e=>e,survivorEnemyStatusImmune:()=>false,ge:()=>0,
 survivorRenewalValue:(v,r)=>Array.isArray(v)?v[r-1]:v??0
};
const api=runInNewContext(read("survivor-upper.js")+"\n"+
 slice("function survivorAvoidWarnings(","function survivorDashLanding(")+
 slice("function survivorRenewalStats(","function survivorDualHandDamage")+
 slice("function survivorFixedCastMs","function survivorMultiTargetSkill")+
 slice("function survivorEffectiveMonsterStats","function survivorEffectiveMonster(")+
 slice("function survivorElementOptions","function survivorRestoreAttackElements")+"\n"+
 slice("const survivorSongGroups","function survivorSupportSelection")+
 "\n;({survivorPhysicalRatioBonus,survivorNoboruRangeBonus,survivorSymphonySkillBonus,survivorRenewalStats,survivorFixedCastMs,survivorEffectiveMonsterStats,survivorUpperReady,frontierAfterCast,fourSpecialCast,fourEnemyCrest,upperOutgoing,upperIncoming,upperDebuff,survivorSelectAttackElement,survivorResolveSongs,survivorUpperDescription})",ctx);
for(const [id,cast,target,key,rate] of [[810000,"RL_C_MARKER","RL_HAMMER_OF_GOD","RL_HAMMER_OF_GOD",25],[820000,"RL_SLUGSHOT","RL_S_STORM","RL_SLUGSHOT",25],[830001,"RL_FIRE_RAIN","RL_R_TRIP","RL_FIRE_RAIN",15]]){
 test("Renewal gun refinement and triggered bonus "+id,()=>{
  assert.equal(gear(id,6).skills[key],10);
  assert.equal(gear(id,7).skills[key],25);
  assert.equal(gear(id,8).cooldowns[key],undefined);
  assert.equal(gear(id,9).cooldowns[key],id===810000?-3000:-2000);
  assert.equal(gear(id,10).gunTrigger,undefined);
  const bonus=gear(id,11);
  assert.equal(bonus.cooldowns[key],id===810000?-7000:-2000);
  assert.equal(bonus.skills[key],id===810000?25:50);
  const g={time:7,stats:{ext:{renewalLoadout:{skillWeapons:bonus}}}};
  api.frontierAfterCast(g,"OTHER");
  assert.equal(g.gunTrigger,undefined);
  api.frontierAfterCast(g,cast);
  assert.deepEqual({...g.gunTrigger},{cast,target,rate,until:17});
 });
}
test("independent learned crest ranks, ground coverage, expiry and saved options",()=>{
 const id="ro_so_fire_insignia",g={time:3,player:{x:0,y:0},stats:{ext:{renewalLoadout:{upperRanks:{[id]:3,ro_nc_shapeshift:2}}}},loadout:{survivorSupportRanks:{[id]:2}},schedule(){}};
 const select=(k,v)=>api.survivorSelectAttackElement(g,k,v);
 assert.ok(select("crest","fire3")&&select("enemyCrest","fire2")&&select("shape","earth"));
 assert.ok(!select("shape","water")&&!select("enemyCrest","fire3"));
 const e={x:180,y:20},cast=()=>api.fourSpecialCast(g,{},data.SO_FIRE_INSIGNIA,3,{e});
 assert.ok(cast());assert.equal(cast(),false);
 assert.equal(api.fourEnemyCrest(g,e),"fire2");
 e.x+=48;assert.equal(api.fourEnemyCrest(g,e),null);
 e.x-=48;g.time=63;assert.equal(api.fourEnemyCrest(g,e),null);
 assert.equal(g.survivorCrest,"fire3");
 const prefs=soloSettings({expeditions:{sage:{shape:"earth",crest:"water2",enemyCrest:"wind1"},bad:{crest:"wind5"}}}).expeditions;
 assert.equal(prefs.sage.crest,"water2");assert.equal(prefs.sage.enemyCrest,"wind1");
 assert.equal(prefs.sage.shape,"earth");assert.equal(prefs.bad.crest,undefined);
});
test("TWRO ratio points, range and equipment skill bonuses are separate",()=>{
 const g={time:1,basicAttack:"gun",stats:{ext:{upper:{},renewalLoadout:{weaponType:"2hStaff"}}}};
 for(const [ext,points] of [[{sight:10},20],[{upper:{heatBarrel:5}},160],[{upper:{overMax:5}},100]]){
   assert.equal(api.survivorPhysicalRatioBonus(ext),points);
   assert.equal(api.survivorPhysicalRatioBonus({}),0);
 }
 const ext=g.stats.ext;
 ext.upper={mystic:1,noboru:5,staffMastery:10,holy:5,gale:1};
 assert.equal(api.survivorNoboruRangeBonus(ext),150);
 for(const key of ["TR_RHYTHMSHOOTING","TR_ROSEBLOSSOM","TR_SOUNDBLEND"]){
   assert.equal(api.survivorSymphonySkillBonus(ext,key),100);
 }
 assert.equal(api.survivorSymphonySkillBonus(ext,"TR_FUGUE_DES_FLECHES"),0);
 assert.equal(api.upperOutgoing(g,{}, {src:"spell",element:"holy",survivorAttackKind:"magic"},100),100);
 assert.equal(api.upperOutgoing(g,{}, {src:"ro_wh_crescive_bolt",survivorAttackKind:"weapon"},100),120);
});
test("entry exclusions, physical buff channels, web ignition",()=>{
 const ranks={ro_rl_p_alter:5,madness_canceller:1,ro_rl_heat_barrel:5,ro_so_firewalk:1,ro_so_electricwalk:2};
 assert.deepEqual(Object.keys(api.survivorResolveSongs(ranks).active),["ro_rl_p_alter","ro_so_firewalk"]);
 const g={time:1,basicAttack:"gun",stats:{ext:{upper:{heatBarrel:5},renewalLoadout:{}}}},e={};
 api.upperDebuff(g,e,"PF_SPIDERWEB",1,16);
 const hit={src:"skill",element:"fire",survivorAttackKind:"magic"};
 assert.equal(api.upperOutgoing(g,e,hit,100),200);
 assert.equal(api.upperOutgoing(g,e,hit,100),100);
 assert.equal(api.upperOutgoing(g,e,{...hit,survivorAttackKind:"weapon"},100),100);
 assert.equal(api.upperOutgoing(g,e,{src:"gun"},100),260);
 g.stats.ext.upper={neutralBarrier:3};
 for(const on of [true,false]){
  g.stats.ext.madoActive=on;
  assert.equal(api.upperIncoming(g,e,100,false,true,true,true,"fire"),on?0:100);
 }
});

test("mado toggles armor and manual slide permission without losing the chosen level",()=>{
 const g={time:0,player:{x:0,y:0},stats:{ext:{renewalLoadout:{upperRanks:{ro_nc_shapeshift:4,ro_nc_madolicence:5}}}},survivorRenewalBuffs:new Map([[1,{until:Infinity,apply:s=>s.ext.upper={shapeMado:4}}]])};
 assert.ok(api.survivorSelectAttackElement(g,"shape","water"));
 for(const on of [true,false,true]){
  assert.ok(api.survivorSelectAttackElement(g,"mado",on?"on":"off"));
  const stats={ext:{}};
  api.survivorRenewalStats(g,stats);
  assert.equal(stats.ext.renewalArmorEndowElement,on?"Water":undefined);
  const s=data.NC_B_SIDESLIDE;
  assert.equal(api.survivorUpperReady(g,s,1),false);
  g.fourSlide={key:s.key,until:3};
  assert.equal(api.survivorUpperReady(g,s,1),on);
  if(on){
   g.fourDirection={x:1,y:0};g.walk={walkable:x=>x>=-160};
   g.player.x=0;
   assert.ok(api.fourSpecialCast(g,{},s,1));
   assert.equal(g.player.x,-160);
  }
  g.fourSlide=null;
 }
});
test("Heat Barrel competes with other fixed reductions and keeps the best one",()=>{
 const g={stats:{ext:{upper:{heatBarrel:1},renewalLoadout:{castHeal:{fixedCastRate:.75}}}}};
 assert.equal(api.survivorFixedCastMs(g,{fixed:1000},1),500);
 g.stats.ext.renewalLoadout.castHeal.fixedCastRate=.4;
 assert.equal(api.survivorFixedCastMs(g,{fixed:1000},1),400);
});
test("monster stat modifiers expire and never mutate source stats",()=>{
 const m={Level:200,Vit:100,Int:120,Str:100,Agi:90,Dex:100,Luk:110,Attack:1000,Attack2:1200,Defense:500,MagicDefense:200};
 const e={},g={time:0};
 const before=api.survivorEffectiveMonsterStats(g,e,m);
 api.upperDebuff(g,e,"NC_ANALYZE",3,20);
 api.upperDebuff(g,e,"NC_INFRAREDSCAN",1,3);
 const changed=api.survivorEffectiveMonsterStats(g,e,m);
 assert.equal(changed.hardDef,290);
 assert.equal(changed.hardMdef,116);
 assert.equal(changed.flee,before.flee-Math.floor(before.flee*.3));
 g.time=3;
 assert.equal(api.survivorEffectiveMonsterStats(g,e,m).flee,before.flee);
 g.time=20;
 assert.deepEqual(api.survivorEffectiveMonsterStats(g,e,m),before);
});
test("elemental shield removes selected spirit, limited hits and correct SP-free HP",()=>{
 const g={time:1,player:{x:0,y:0},stats:{int:120,ext:{upper:{},renewalLoadout:{level:275,upperRanks:{ro_so_summon_agni:3}}}},survivorElementalSpirit:"fire"};
 api.fourSpecialCast(g,{},data.SO_ELEMENTAL_SHIELD,5);
 assert.equal(g.survivorElementalSpirit,"none");
 assert.equal(g.fourWall.hp,3000+65*395);
 for(let i=0;i<12;i++)assert.equal(api.upperIncoming(g,{},50,false,true,false,true,"neutral"),i<11?0:50);
});

test("cancel and slide buttons require manual input and only affect the active run",()=>{
 const ui=read("survivor-solo-runtime.js");
 const start=ui.indexOf('for(const key of ["nc_f_sideslide"');
 assert.ok(start>0);
 const buttons={},document={getElementById:id=>id==="solo-crow-controls"?null:buttons[id]??={}};
 let cancels=0;
 const game={time:5,state:"playing",player:{},survivorMado:"on",weapons:[
  {id:"ro_sa_castcancel"},{id:"ro_nc_f_sideslide"},
  {id:"firebolt",casting:{left:.4},endCast:(g,success)=>{assert.equal(g,game);assert.equal(success,false);cancels++}}
 ]};
 const context={W:game,game,document,survivorBindCrowControls(){}};
 runInNewContext(ui.slice(start,ui.indexOf("const destruct=",start)),context);
 assert.equal(cancels,0);
 assert.equal(buttons["solo-nc_b_sideslide"].hidden,true);
 buttons["solo-sa_castcancel"].onclick();
 assert.equal(cancels,1);
 buttons["solo-nc_f_sideslide"].onclick();
 assert.equal(game.fourSlide.key,"NC_F_SIDESLIDE");
 context.W=null;
 buttons["solo-sa_castcancel"].onclick();
 assert.equal(cancels,1);
});
test("Flicker spends each trap only once including immune damage scaling",()=>{
 const g={stats:{dex:150},player:{x:0,y:0},time:1};
 const targets=[false,true].map(immune=>({immune,hp:100000,upperEffects:{RL_B_TRAP:{r:5,until:7}}}));
 g.enemiesInRadius=()=>targets;
 g.damageEnemy=(e,n)=>{e.hp-=n;return n};
 const previous=ctx.survivorEnemyStatusImmune;
 ctx.survivorEnemyStatusImmune=e=>e.immune;
 try{
  assert.ok(api.fourSpecialCast(g,{},data.RL_FLICKER,1));
  assert.equal(api.fourSpecialCast(g,{},data.RL_FLICKER,1),false);
  assert.deepEqual(targets.map(t=>t.hp),[83500,98350]);
 }finally{ctx.survivorEnemyStatusImmune=previous}
});
test("Cart Termination requires Cart Boost and Quick Draw only accepts an active chain",()=>{
 const g={time:2,stats:{ext:{renewalLoadout:{weaponType:"Revolver"},upper:{}}}};
 assert.equal(api.survivorUpperReady(g,data.WS_CARTTERMINATION,10),false);
 g.stats.ext.upper.wsBoost=1;
 assert.equal(api.survivorUpperReady(g,data.WS_CARTTERMINATION,10),true);
 assert.equal(api.survivorUpperReady(g,data.RL_QD_SHOT,1),false);
 g.quickDraw={until:3.5};
 assert.equal(api.survivorUpperReady(g,data.RL_QD_SHOT,1),true);
 g.time=3.5;
 assert.equal(api.survivorUpperReady(g,data.RL_QD_SHOT,1),false);
});

test("two independent crow controls queue only manual ready skills",()=>{
 const source=read("survivor-solo-runtime.js"),start=source.indexOf("function survivorCrowKeys(");
 const survivorUpperData=JSON.parse(read("survivor-upper.json"));
 const keys=["GC_DARKCROW","SHC_FATAL_SHADOW_CROW"];
 const game={time:10,state:"playing",player:{},weapons:keys.map(k=>({id:survivorUpperData[k].id,timer:0}))};
 const element=()=>({style:{},children:[],append(...nodes){this.children.push(...nodes)},replaceChildren(){this.children=[]},setAttribute(){}});
 const bar=element(),document={getElementById:()=>bar,createElement:element};
 runInNewContext(source.slice(start,source.indexOf("function survivorApplyBattleOptions",start))+";survivorBindCrowControls(game)",{W:game,game,document,survivorUpperData,setTimeout:f=>f()});
 assert.equal(bar.children.length,2);
 for(const [i,key] of keys.entries()){
  const [mode,cast]=bar.children[i].children;
  assert.ok(cast.disabled);mode.onclick();assert.equal(cast.disabled,false);
  game.weapons[i].timer=2;cast.onclick();assert.equal(game.crowOrders?.[key],undefined);
  game.weapons[i].timer=0;cast.onclick();assert.equal(game.crowOrders[key],13);
  mode.onclick();assert.equal(game.crowOrders[key],undefined);
 }
});
