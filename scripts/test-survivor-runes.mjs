import {test} from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import fs from 'node:fs';

import {balanceConfigs} from "./rune-balance-check.mjs";
let wallet={};
const src=['custom-gauntlet','rune-data','rune-defense','rune-auras','runes','rune-zones'].map(name=>
 fs.readFileSync(new URL('./survivor-'+name+'.js',import.meta.url),'utf8')).join('\n');
const no=()=>false;
const q=vm.runInNewContext(src+'\n;({runeJobPlan,runeRemember,styleTiming,resonanceProfile,resonanceOwner,moveStyle,shadowStyle,liftBlocked,liftArrow,independentStyle,runeSnapshot,runeAuraAttach,runeActionSpeed,runePatternSides,runeCoreDamage,runeCoreRates,runeLink,runeLinkOptions,runeShockwaves,runeLoss,runeDefMods,runeSkill,runeFor,runeBy,runeNear,runeCollect,runeRepeat,runeProtection,runeBloodShadow,runeMissile,runeGemCounter,runeGemDefense,runeGemRules,runeGemHit,runeGemElement,runeCull,runeSummon,runeMods,runeRollMods,runeBonus,runePreview,runeIncoming,runePace,runeAuraConfig,runeAura,runeAuras,runeAuraMods,runeHpCap,runeAuraTick,runeAuraIncoming,runeDirect,runeSpellChance,runePlan,runeRollHoles,runeCraft,runePreferred,runePresets,runeCatalog,runePair,runeEquip,runeSupports,runeInitialRate,runeHit,runeDefenseValid,runeMitigate,runeAvoid,runeDefenseTick,runeVitalDamage,runeKill,runeRoute,runeExchange,gauntletSettle,runeGuard,runeEnemyAction,runeTargets,runeOverlap,runeHeal,runeTick,runeRoll,runeSpawn})',{
 survivorUpperArt:(s,g,rank)=>s.key+"@"+rank,
 survivorOptionalImpact:(g,t,art)=>g.visuals.push([t.x,t.y,art]),
 survivorSpreadRing:(g,t,radius)=>g.visuals.push([t.x,t.y,radius]),
 renewalCanonicalElement:x=>x,ge:()=>.2,upperBreath:()=>1000,upperActive:(g,k)=>!!g.active?.[k],upperStacks:(g,k)=>g.stacks?.[k]??0,survivorIndependentCooldown:()=>1,
 survivorOriginalMonster:e=>e.rates,survivorOutgoingRate:(g,k,t)=>t[k],survivorEnemyStatusImmune:no,survivorFusionActive:no,drMadness:()=>0,
 survivorPhysicalRanged:no,survivorRaidDamage:(_,v)=>v,Pt:()=>wallet,Yo:w=>wallet=w,
 zo:()=>[],Dc:()=>false,survivorAutoHealingIds:new Set(),
 survivorLearnedRanks:(c,w,s,accept)=>Object.fromEntries(Object.entries(c.learned??{}).filter(([k])=>accept(k))),
 we:{...Object.fromEntries(["c","d"].map(src=>[src,{create:()=>({aim:g=>g.priorityEnemies()[0],fire(g,t){
  g.damageEnemy(t,100,{src,survivorAttackKind:"weapon"});
 }})}])),arrow:{tags:["projectile"],create(){}},a:{create(){}},b:{create:()=>({aim:g=>g.priorityEnemies()[0],fire(g,t){
  assert.equal(this.survivorCastRank,4);
  g.schedule(.05,()=>g.damageEnemy(t,100,{src:"b",survivorAttackKind:"weapon"}));
 }})}},
 upperNames:{test:'風鷹狩獵者'},survivorKnownRanks:()=>({a:5,b:5}),
 survivorRenewal:{c:{key:'WH_GALESTORM'},d:{key:'WH_CRESCIVE_BOLT'},arrow:{key:'AC_DOUBLE'},a:{key:'WH_FRAGMENT_BOLT'},b:{key:'WH_HAWKBOOMERANG'}},
 survivorAttackCard:()=>true,survivorAutomaticSupport:no,ke:(g,e,area,delay,cb)=>cb()
});
const hero={newPayonEnabled:true,level:285,upperJob:'test'};
function setup(){
 const e={def:{id:'a'},hp:1000,maxHp:1000,x:1,y:0,stopped:no,damage:10};
 const target={...e,x:32},hits=[],queue=[];
 const g={player:{x:0,y:0},hp:1000,time:0,stats:{maxHp:1000,ext:{}},loadout:{survivorAttackRanks:{a:5,b:5}},
  basicAttack:'atk',weapons:[{id:'a',timer:1},{id:'b',timer:2}],
  script:{survivorRaid:q.runeRoute("runeField"),survivorExpedition:{customRaid:true,runeZone:"runeField"}},
  enemiesInRadius:()=>[e,target],priorityEnemies:()=>[e,target],survivorCanHit:()=>true,spawnable:()=>true,
  walk:{lineClear:()=>true},schedule:(delay,f)=>queue.push([g.time+delay,f]),
  damageEnemy:(t,d,h)=>hits.push({t,d,h}),healPlayer:n=>g.hp=Math.min(1000,g.hp+n),addNumber(){},
  runeResolveDeath(){g.player.dead=true},hurtPlayer(d){g.hp-=d}};
 function drain(){
  let steps=0;
  while(queue.length){
   if(++steps>1000)throw Error('recursive effect');
   queue.sort(([a],[b])=>a-b);
   const [at,f]=queue.shift();g.time=at;f();
  }
 }
 return {g,e,hits,drain};
}
test('合法雙、三輔助組合均可分派主擊，所有 A/B 建議合法',()=>{
 let count=0;
 assert.equal(q.runeCatalog.length,382);
 for(const row of q.runeCatalog){
  for(const [name,p] of q.runePresets(row).slice(2)){
   assert.equal(p.length,6,row.id+name);
   for(let i=1;i<=6;i++)assert.ok(q.runePair(row,p.slice(0,i)),row.id+name+p);
  }
  for(const p of row.suggest)assert.ok(q.runePair(row,p),row.id+':'+p);
  assert.equal(new Set(row.allow).size,row.allow.length);
  const {g,e}=setup();
  g.schedule=()=>{};
  const run=p=>{
   if(!q.runePair(row,p))return;
   count++;
   g.runes={mode:'runeField',id:row.id,ids:new Set(['a']),p,count:0,last:-Infinity,units:[]};
   const cast={primary:e,total:2,center:e,radius:96};
   for(let i=0;i<2;i++){
    const n=q.runeHit(g,e,{src:'a',runeCast:cast,runeIndex:i},100);
    assert.ok(Number.isFinite(n)&&n>=1,row.id+':'+p);
   }
  };
  const a=row.allow;
  for(let i=0;i<a.length;i++)for(let j=i+1;j<a.length;j++){
   run(a[i]+a[j]);
   for(let k=j+1;k<a.length;k++)run(a[i]+a[j]+a[k]);
  }
 }
 console.log(new Set(q.runeCatalog.map(row=>row.job)).size,'jobs,',count,'legal combinations');
});
test('同段相乘、新星遞減、回程與側彈不再扣，雙核心獨立',()=>{
 const {g,e,hits,drain}=setup();
 const v={holes:{one:3,two:3},one:{core:31,pair:'齊多返'},two:{core:32,pair:'短響盛'}};
 q.runeEquip(g,hero,v);
 assert.equal(g.runes.second.id,32);
 assert.equal(q.runeHit(g,e,{src:'a'},10000),5400);
 assert.equal(q.runeHit(g,e,{src:'b'},10000),25000);
 assert.equal(g.runes.count,1);assert.equal(g.runes.second.count,1);
 drain();
 assert.deepEqual(hits.filter(o=>o.t===e).map(o=>o.d).sort((a,b)=>a-b),[1620,3780,10800]);
 for(const {h,d,t} of hits)assert.equal(q.runeHit(g,t,h,d),d);
 assert.equal(q.runeHit(g,e,{src:'a',runeEcho:true},100),100);
 assert.ok(!q.runePair(q.runeCatalog[30],'短遠多'));
 assert.ok(!q.runePair(q.runeCatalog[30],'盛危多'));
 assert.ok(q.runeOverlap(q.runeCatalog[4],q.runeCatalog[7]));
 q.runeEquip(g,hero,{...v,two:v.one});assert.equal(g.runes.second,undefined);
 g.script={};q.runeEquip(g,hero,v);assert.equal(g.runes,undefined);
});
test('全職業防禦、血量門檻、回盾上限、分期不重複',()=>{
 for(const job of new Set(q.runeCatalog.map(x=>x.job))){
  const {g,e}=setup();
  const set=(core,pair)=>q.runeEquip(g,{...hero,upperJob:job},{holes:{defense:3},defense:{core,pair}});
  set('盾','靈固息');
  assert.equal(q.runeAvoid(g,'roll',()=>.301),false);
  assert.ok(q.runeAvoid(g,'roll',()=>.29));
  assert.equal(g.runeDefense.shield,60);
  for(let i=0;i<8;i++)q.runeAvoid(g,'block');
  assert.equal(q.runeMitigate(g,400,true,false),100);
  set('幻','靈迅息');assert.ok(q.runeAvoid(g,'roll',()=>.19));
  assert.equal(q.runeMitigate(g,100,true,false),50);
  assert.equal(q.runeMitigate(g,100,true,false),100);
  set('壁','緩消息');assert.equal(q.runeMitigate(g,600,true,false),400);
  g.time=8;q.runeDefenseTick(g);q.runeDefenseTick(g);assert.equal(g.hp,840);
  set('血','緩消守');g.hp=600;assert.equal(q.runeMitigate(g,500,true,false),340);
  g.time=15;q.runeDefenseTick(g);assert.equal(g.hp,504);
  g.hp=e.hp=300;
  assert.equal(q.runeVitalDamage(g,e,'危',100),160);
  assert.equal(q.runeVitalDamage(g,e,'決',100),140);
  g.hp=e.hp=301;assert.equal(q.runeVitalDamage(g,e,'危',100),100);
  g.hp=e.hp=1000;assert.equal(q.runeVitalDamage(g,e,'先',100),150);
 }
});
test('符文區擊殺收入和材料同次結算，失敗保留擊殺收入，跳過不發',()=>{
 wallet={zeny:123};
 const actor={id:'test'},raid=q.runeRoute('runeVault');
 const run={runeZone:'runeVault',mvps:raid.bosses,raidFinal:raid.bosses.at(-1),zeny:1700000,win:true};
 q.gauntletSettle({...run,skipped:true},actor);
 assert.equal(wallet.zeny,123);
 q.gauntletSettle(run,actor);q.gauntletSettle(run,actor);
 assert.equal(wallet.zeny,1700123);
 assert.equal(wallet.raidMaterials[980203],1);
 const loss={runeZone:'runeField',win:false,zeny:750000};
 q.gauntletSettle(loss,actor);q.gauntletSettle(loss,actor);
 assert.equal(wallet.zeny,2450123);
 assert.equal(wallet.raidMaterials[980201],undefined);
});
test('通關、拒絕重複結算、兌換與不足',()=>{
 wallet={};
 for(const zone of ['runeField','runeVault']){
  const raid=q.runeRoute(zone),win={runeZone:zone,kills:501,win:true,mvps:raid.bosses,raidFinal:raid.bosses.at(-1)};
  const before=wallet;
  for(const partial of [{skipped:true},{win:false},{mvps:[]},{raidFinal:'bad'}])q.gauntletSettle({...win,...partial});
  assert.equal(wallet,before);
  q.gauntletSettle(win);const after=wallet;q.gauntletSettle(win);assert.equal(wallet,after);
 }
 assert.deepEqual({...wallet.raidMaterials},{980200:1,980201:30,980202:1,980203:1});
 wallet=q.runeExchange(wallet);
 assert.deepEqual({...wallet.raidMaterials},{980200:4,980201:0,980202:0,980203:1});
 assert.throws(()=>q.runeExchange(wallet));
});
test('格擋、側移、突進與破盾',()=>{
 const {g,e}=setup();g.time=2;e.x=200;
 e.runeKind=0;q.runeEnemyAction(g,e);assert.equal(q.runeGuard(g,e,{},100),50);
 assert.equal(q.runeGuard(g,e,{runeReturn:true},100),100);
 e.runeKind=1;g.time=15;q.runeEnemyAction(g,e);assert.equal(Math.abs(e.y),64);
 e.runeKind=2;g.time=30;q.runeEnemyAction(g,e);assert.equal(g.hp,990);
});
test('秘能爆發只在首段前後兩點播放原技能與範圍圈，阻擋與特效上限各自生效',()=>{
 const {g,e}=setup();
 const cast={weapon:g.weapons[0],center:e,radius:96,total:2,rank:5,primary:e};
 g.runes={mode:'runeField',id:30,ids:new Set(['a']),p:'爆'};
 g.fxLayer={};g.fxRoom=()=>true;g.visuals=[];
 q.runeTargets(g,cast,[e],0);
 q.runeTargets(g,cast,[e],1);
 assert.deepEqual(g.visuals,[[-71,0,'WH_FRAGMENT_BOLT@5'],[-71,0,96],[73,0,'WH_FRAGMENT_BOLT@5'],[73,0,96]]);
 assert.equal(cast.zones.get(e),3);
 g.visuals=[];g.fxRoom=()=>false;
 q.runeTargets(g,cast,[e],0);
 assert.equal(cast.zones.get(e),3);
 assert.equal(g.visuals.length,0);
 g.fxRoom=()=>true;g.walk.lineClear=(x,y,x2)=>x2>=0;
 q.runeTargets(g,cast,[e],0);
 assert.equal(cast.zones.get(e),2);
 assert.deepEqual(g.visuals,[[73,0,'WH_FRAGMENT_BOLT@5'],[73,0,96]]);
});
test('秘能爆發三圈可交疊、集中效應獨立相乘，重疊不增加計數',()=>{
 const {g,e,hits,drain}=setup();
 const w=g.weapons[0],cast={weapon:w,center:e,radius:96,total:1,primary:e};
 g.runes={mode:'runeField',id:30,ids:new Set(['a']),p:'爆聚廣',count:0,last:-Infinity,units:[]};
 q.runeTargets(g,cast,[e],0);
 assert.equal(cast.zones.get(e),3);
 assert.equal(q.runeHit(g,e,{src:'a',runeCast:cast},10000),7975);
 drain();assert.deepEqual(hits.map(x=>x.d),[7975,7975]);
 assert.equal(g.runes.count,1);
});
test('獵殺清指定獨延、另一招與共用動作仍保留，保底只補抽一次',()=>{
 const {g,e,drain}=setup();
 q.runeEquip(g,hero,{holes:{one:2,two:2},one:{core:31,pair:'齊返'},two:{core:32,pair:'短獵'}});
 g.survivorAttackReadyAt=.3;
 q.runeHit(g,e,{src:'b'},100);e.dead=true;q.runeKill(g,e);drain();
 assert.equal(g.weapons[1].timer,0);assert.equal(g.weapons[0].timer,1);assert.equal(g.survivorAttackReadyAt,.3);
 g.runes.p='普穩';g.runes.id=52;let calls=0;
 for(let i=0;i<5;i++)q.runeRoll(g,52,.25,()=>{calls++;return .5});
 assert.equal(calls,6);
});
test('每欄一孔起、洗孔分布、降孔卸下多餘輔助、扣費與角色隔離',()=>{
 const hist=Array(6).fill(0);
 for(let i=0;i<100;i++)hist[q.runeRollHoles(()=>(i+.5)/100)-1]++;
 assert.deepEqual(hist,[30,25,20,15,8,2]);
 const initial=q.runePlan(null);
 assert.equal(initial.holes.one,1);assert.equal(initial.holes.two,1);assert.equal(initial.holes.defense,1);
 let w={raidMaterials:{980201:10,980203:1},customRunes:{other:initial}};
 w=q.runeCraft(w,'c',initial,'buy');
 assert.equal(w.raidMaterials[980201],0);assert.equal(w.raidMaterials[980203],2);
 w=q.runeCraft(w,'c',initial,'one',()=>.999);
 const v=w.customRunes.c;assert.equal(v.holes.one,6);
 v.one={core:31,pair:'多齊短返響盛'};
 assert.ok(q.runePair(q.runeCatalog[30],v.one.pair));
 assert.ok(!q.runePair(q.runeCatalog[30],v.one.pair+'穿'));
 const {g}=setup();q.runeEquip(g,hero,v);assert.equal(g.runes.p.length,6);
 w=q.runeCraft(w,'c',v,'one',()=>.1);
 assert.equal(w.customRunes.c.one.pair,'多');
 assert.equal(w.customRunes.other.holes.one,1);
 assert.throws(()=>q.runeCraft(w,'c',w.customRunes.c,'one'));
});
test('預設職業連段尊重手動順位，未指定順位或關閉連段時按目標數調度',async()=>{
 const {renewalPriorityWeaponUpdate}=await import('./survivor-renewal-stats.mjs');
 const {g,e}=setup();
 q.runeEquip(g,hero,{one:{core:31,pair:'短'},two:{core:32,pair:'響'},threshold:3});
 let count=2;g.priorityEnemies=()=>Array(count).fill(e);
 g.loadout.survivorCastRules={basic:{priority:1},a:{priority:2},b:{priority:3}};
 const order=[];g.weapons.push({id:'atk'});
 for(const w of g.weapons)w.update=()=>order.push(w.id);
 const manual=g.loadout.survivorCastRules;
 assert.equal(g.runes.styleOn,true);
 assert.equal(g.runes.resonanceEnabled,true);
 renewalPriorityWeaponUpdate(g,.03,()=>true);
 assert.equal(order[0],'atk');
 g.loadout.survivorCastRules={};
 for(const [target,first] of [[2,'b'],[3,'a'],[1,'b']]){
  count=target;order.length=0;g.time+=1;renewalPriorityWeaponUpdate(g,.03,()=>true);
  assert.equal(order[0],first);assert.equal(new Set(order).size,3);
 }
 g.loadout.survivorCastRules=manual;
 q.runeEquip(g,hero,{style:false,one:{core:31,pair:'短'},two:{core:32,pair:'響'},threshold:3});
 order.length=0;g.time+=1;renewalPriorityWeaponUpdate(g,.03,()=>true);assert.equal(order[0],'b');
 g.runes.threshold=0;order.length=0;renewalPriorityWeaponUpdate(g,.03,()=>true);assert.equal(order[0],'atk');
});
test('每種核心都能裝滿六個不同的輔助',()=>{
 for(const row of q.runeCatalog){
  let pick="";
  for(const k of row.allow)if(q.runePair(row,pick+k))pick+=k;
  assert.equal(pick.length,6,row.id+':'+pick);
 }
 for(const [core,pair] of [['壁','緩消息守堅危'],['血','緩消息守堅危'],['盾','靈固息守堅危'],['幻','靈迅息守堅危']]){
  assert.ok(q.runeDefenseValid({core,pair}));
 }
});

test('法術暴擊只能由本招輔助解鎖，暴傷只受符文影響',()=>{
 const {g,e}=setup(),row=q.runeCatalog[14];
 q.runeEquip(g,hero,{aura:{core:"狂準",pair:""}});
 const h={src:'spell',element:'Fire',survivorAttackKind:'magic'};
 const state=g.runes={mode:'runeField',id:15,ids:new Set(['spell']),p:''};
 const roll=(p,n,flags={})=>{
  state.p=p;
  return q.runeDirect(g,e,{...h,...flags},10000,false,()=>n);
 };
 assert.equal(roll('',0).value,10000);
 assert.equal(roll('咒',.66).critical,false);
 assert.equal(roll('咒',.64).value,14000);
 assert.equal(roll('咒暴',.74).value,19000);
 Object.assign(g.stats,{critMult:99,cri:999});
 g.stats.ext.renewalLoadout={traits:{crate:999},damageRates:{criticalDamage:999}};
 assert.equal(roll('咒',0,{critDmg:123}).value,14000);
 assert.equal(roll('咒暴',0,{critDmg:123}).value,19000);
 assert.equal(roll('咒暴',.76).critical,false);
 for(const flags of [{runePeriodic:true},{src:"other"},{survivorSecondary:true},{final:true},{runeEcho:true}]){
  assert.equal(roll('咒暴',0,flags).value,10000);
 }
 assert.equal(roll('毀',0).value,14500);
 assert.ok(!q.runePair(row,"暴"));assert.ok(q.runePair(row,"咒暴"));
 assert.ok(!q.runePair(row,"咒暴載"));assert.ok(!q.runePair(row,"咒毀"));
 assert.ok(!q.runePair(q.runeCatalog[21],"咒"));
 assert.equal(roll('咒載',0).value,14000);
 g.time=3;assert.equal(roll('咒載',.99).value,14000);
 g.time=4;assert.equal(roll('咒載',.99).value,10000);
 delete g.runeAura;
 assert.equal(roll('咒',.199).value,14000);assert.equal(roll('咒',.2).value,10000);
});
test('光環容量、生命保留、赤血判定、獨占與神聖祝福',()=>{
 const {g,e}=setup();
 assert.equal(Object.keys(q.runeAuras).length,24);
 assert.equal(Object.keys(q.runeAuraMods).length,6);
 for(const core of Object.keys(q.runeAuras))assert.ok(q.runeAuraConfig({core}).capacity>0);
 const config=(core,pair)=>q.runeAuraConfig({core,pair});
 assert.equal(config('狂準迅','啟').capacity,100);
 assert.equal(config('狂準','啟賦').capacity,72);
 assert.throws(()=>config('狂準迅',''));assert.throws(()=>config('孤旗','啟'));
 assert.throws(()=>config('狂迅','傲'));assert.throws(()=>config('赤','祝'));
 assert.throws(()=>config('狂準','至'));assert.throws(()=>config('狂','和'));
 assert.throws(()=>config('怒怒',''));assert.throws(()=>config('怒','啟啟'));
 q.runeEquip(g,hero,{aura:{core:'赤律',pair:''}});
 assert.equal(g.hp,500);assert.equal(q.runeHpCap(g),500);
 assert.equal(q.runeVitalDamage(g,e,'盛',100),100);assert.equal(q.runeVitalDamage(g,e,'危',100),160);
 assert.equal(q.runeAuraIncoming(g,300,true),50);
 g.time=1;q.runeAuraTick(g);assert.equal(g.runeAura.ward,0);
 g.time=2;q.runeAuraTick(g);assert.equal(g.runeAura.ward,63);
 q.runeEquip(g,hero,{aura:{core:'迅',pair:'祝'}});
 assert.equal(q.runeAura(g,'迅'),1);
 g.time=7;assert.equal(q.runeAura(g,'迅'),0);
 g.time=14;assert.equal(q.runeAura(g,'迅'),1);
 g.script={};assert.equal(q.runeAura(g,'迅'),0);
 q.runeEquip(g,hero,{aura:{core:'赤',pair:''}});assert.equal(g.runeAura,undefined);
});
test('光環洗孔、移除失效的依賴輔助、跨角色隔離',()=>{
 const plan={holes:{aura:2,one:2},one:{core:15,pair:'暴咒'},aura:{core:'孤',pair:'至啟',sand:true}};
 const w={raidMaterials:{980203:2}};
 const x=q.runeCraft(w,'c',plan,'one',()=>0);
 assert.equal(x.customRunes.c.one.pair,'');
 const y=q.runeCraft(x,'c',x.customRunes.c,'aura',()=>0);
 assert.equal(y.customRunes.c.aura.pair,'至');
 assert.equal(y.customRunes.c.aura.sand,true);
 assert.equal(y.raidMaterials[980203],0);
});

test('主動與衍生攻擊分流，預留、祝福與增傷互不重算',()=>{
 const {g,e}=setup();
 const equip=(core,pair="",sand=false)=>q.runeEquip(g,hero,{holes:{aura:6},aura:{core,pair,sand}});
 const damage=(extra={})=>q.runeDirect(g,e,{src:"skill",survivorAttackKind:"weapon",...extra},10000,false).value;
 equip("怒恨");assert.equal(damage(),15500);
 e.freezeUntil=3;assert.equal(damage(),16500);
 assert.equal(damage({runeEcho:true}),10000);
 assert.equal(damage({survivorAttackKind:"magic"}),16500);
 equip("怒","和");assert.equal(damage(),10000);
 equip("肉");assert.equal(damage(),11500);
 equip("肉","",true);assert.equal(damage(),10000);
 equip("孤");assert.equal(damage(),14500);assert.equal(damage({src:"atk"}),10000);
 equip("戰");assert.equal(damage(),10000);assert.equal(damage(),10300);
 equip("魂");g.runeAura.souls=10;e.def.boss="mvp";
 assert.equal(damage(),12000);assert.equal(g.runeAura.souls,0);
 g.time+=8;assert.equal(damage(),10000);
 equip("定淨");assert.equal(q.runeAuraIncoming(g,100,true,"Fire"),66);
 equip("準","傲");assert.equal(q.runeHpCap(g),750);
 equip("活");g.hp=200;g.time++;q.runeAuraTick(g);assert.equal(g.hp,220);
});

test('三種光環按法術命中與相剋結算一次，不套用追擊',()=>{
 const {g,e}=setup();
 const equip=core=>q.runeEquip(g,hero,{aura:{core,pair:""}});
 const hit=(kind,flags={})=>q.runeDirect(g,e,{src:"spell",survivorAttackKind:kind,...flags},10000,false,()=>0).value;
 for(const kind of ["magic","singleMagic","weapon"]){
  equip("怒恨");assert.equal(hit(kind),15500);
  e.rates={Fire:150,Water:0,Wind:200};
  assert.equal(hit(kind),14500);
  equip("雷");assert.equal(hit(kind),12800);
  for(const k of ["runeEcho","survivorSecondary","final","survivorEquipmentProc"])assert.equal(hit(kind,{[k]:true}),10000);
  delete e.rates;
 }
 equip("怒恨");
 g.runes={mode:'runeField',id:15,ids:new Set(['spell']),p:'咒暴'};
 assert.equal(hit("magic"),29450);
 equip("節");
 assert.deepEqual(Array.from({length:6},()=>hit("magic")),[10000,10000,10000,10000,18000,10000]);
});

test('入口 27 組詞綴、額外掉落只抽一次，不加倍保底勳章及工匠石',()=>{
 assert.equal(q.runeRollMods(()=>.999),"333");
 for(const bad of ["","300","3","3333",123,null])assert.equal(q.runeMods(bad),undefined);
 for(const a of "123")for(const b of "123")for(const c of "123"){
  const code=a+b+c,raid=q.runeRoute("runeVault",code),m=raid.mods;
  assert.equal(m.drop,5*(+a + +b + +c));
  for(const text of [m.interval+" 秒",m.chance+"%",m.speed+"%",m.drop+"%"])assert.ok(q.runePreview(raid).includes(text));
  const {g}=setup();g.script.survivorRaid=raid;g.script.survivorExpedition.runeZone="runeVault";g.mvpsKilled=raid.bosses;
  assert.equal(q.runeBonus(g,()=>0),1);
  assert.equal(q.runeBonus(g,()=>1),1);
  wallet={};
  const win={runeZone:"runeVault",runeMods:code,runeBonus:1,win:true,mvps:raid.bosses,raidFinal:raid.bosses.at(-1)};
  q.gauntletSettle(win);q.gauntletSettle(win);
  assert.deepEqual({...wallet.raidMaterials},{980200:1,980202:2,980203:1});
 }
});
test('稀有光環只影響其他怪物、同類不疊、範圍與陣亡立即移除、瞬移有冷卻',()=>{
 const {g,e}=setup();g.script.survivorRaid=q.runeRoute("runeField","333");
 const mob=(roll,kind)=>{
  const t={...e,def:{id:"test"}};
  const rolls=[roll,kind];
  q.runeSpawn(g,t,undefined,()=>rolls.shift());
  return t;
 };
 const a=mob(.01,0),b=mob(.1),c=mob(.3);
 assert.deepEqual([a.runeRank,b.runeRank,c.runeRank],[2,1,0]);
 const hit=(t,roll=1)=>q.runeIncoming(g,t,100,true,()=>roll);
 assert.equal(hit(a),100);assert.equal(hit(b),125);
 const d=mob(.02,0);assert.equal(hit(b),125);
 d.dead=true;a.x=b.x+193;assert.equal(hit(b),100);
 a.x=b.x+192;assert.equal(hit(b),125);
 q.runeEquip(g,hero,{aura:{core:'破錨',pair:''}});
 assert.equal(hit(b),110);
 a.dead=true;assert.equal(hit(b),100);
 assert.equal(hit(b,.19),150);assert.equal(hit(b,.20),100);
 mob(.01,.8);assert.equal(hit(b,.34),100);
 mob(.01,.4);assert.ok(Math.abs(q.runePace(g,b)-1.38)<1e-8);
 delete g.runeAura;assert.equal(hit(b,.34),150);assert.equal(q.runePace(g,b),1.5);
 c.x=176;g.time=8;c.runeNext=99;
 q.runeEquip(g,hero,{aura:{core:'錨',pair:''}});
 q.runeEnemyAction(g,c);assert.equal(c.x,176);
 delete g.runeAura;q.runeEnemyAction(g,c);assert.equal(c.x,48);assert.equal(c.runeBlink,16);
 c.x=200;g.time=12;q.runeEnemyAction(g,c);assert.equal(c.x,200);
});
test('分類限制、六孔、主副技能隔離與屬性逐擊判斷',()=>{
 const ok=(id,p)=>q.runePair(q.runeCatalog[id-1],p);
 for(const k of Object.keys(q.runeGemRules))assert.ok(q.runeCatalog.some(row=>row.allow.includes(k)),k);
 for(const [id,p] of [[15,"咒暴率球詠快"],[1,"焰寒廣爆聚輪"],[3,"勇骨武堡擊取"],[34,"網機焰廣爆聚"],[8,"祭疾群"]])assert.ok(ok(id,p),id+":"+p);
 for(const [id,p] of [[15,"率"],[15,"寒"],[15,"勇"],[1,"快"],[3,"網"],[53,"火"],[31,"快慢"],[7,"骨"],[13,"拳"],[29,"聚"]])assert.ok(!ok(id,p),id+":"+p);
 const {g,e}=setup();e.rates={Fire:50,Water:0,Dark:150,Wind:200};
 const r={p:'焰寒輪元'},calc=element=>q.runeGemElement(g,r,e,{element},()=>.5);
 assert.ok(Math.abs(calc("Fire")-1.6*1.35)<1e-8);
 assert.ok(Math.abs(calc("Water")-1.15*1.35)<1e-8);
 g.time=5;assert.equal(calc("Wind"),1.35);
 r.p="火冰電暗";assert.ok(Math.abs(calc("Fire")-1.8)<1e-8);
 q.runeEquip(g,hero,{one:{core:31,pair:"快"},two:{core:32,pair:"取"}});
 assert.equal(q.runeHit(g,e,{src:"a"},100),83);
 assert.equal(q.runeHit(g,e,{src:"b"},100),100);
});
test('主目標首擊、整輪共享計數、狀態、撲殺與召喚物',()=>{
 const {g,e,hits,drain}=setup();
 const r=g.runes={mode:'runeField',id:3,ids:new Set(['a']),p:'骨勇堡武取暈',units:[]};
 const hit=(cast={})=>Math.round(q.runeGemHit(g,r,e,{src:'a'},100,cast,()=>0));
 const cast={primary:e};g.hp=700;
 assert.deepEqual([hit(cast),hit(cast),hit(),hit()],[130,130,130,234]);
 assert.equal(e.stunUntil,.6);assert.equal(r.fortify,3);assert.equal(g.hp,710);
 drain();assert.equal(hits.length,3);
 r.p="撲";e.hp=110;assert.equal(q.runeCull(g,e,{src:"a"},10),110);
 e.def.boss="mvp";assert.equal(q.runeCull(g,e,{src:"a"},10),10);
 r.p="封術浪";g.time=3;
 assert.deepEqual([hit(),hit(),hit()],[100,112,161]);drain();assert.equal(hits.length,6);
 r.p="祭疾群";q.runeSummon(g,r,e,"a",100,1.5,1);drain();
 assert.deepEqual(hits.slice(6).map(x=>x.d),[162,162]);
});
test('暴擊時施放獨立指定技能，沿用相容輔助，延遲命中一次乘 70%，不占冷卻或連鎖',()=>{
 const {g,e,drain,hits}=setup();
 const c={upperJob:'test',level:285,newPayonEnabled:true,learned:{a:5,b:4}};
 const plan={holes:{one:4},one:{core:31,pair:'觸暴聚廣',triggerId:'b'}};
 assert.equal(q.runePlan(plan).one.triggerId,'b');
 assert.equal(q.runeCraft({raidMaterials:{980203:1}},'id',{...plan,one:{...plan.one,pair:'暴觸'}},'one',()=>0).customRunes.id.one.triggerId,undefined);
 q.runeEquip(g,c,plan);
 const r=g.runes;
 assert.ok(!r.second);assert.equal(r.link.p,'暴');
 const strike=(src,crit)=>q.runeDirect(g,e,{src,survivorAttackKind:"weapon"},500,crit);
 strike('b',true);strike('a',false);drain();assert.equal(hits.length,0);
 strike('a',true);strike('a',true);drain();assert.equal(hits.length,1);
 const h=hits[0].h;
 assert.equal(h.runeLink,r.link);
 assert.equal(q.runeDirect(g,e,h,100,false).value,70);
 assert.equal(q.runeDirect(g,e,h,100,true).value,105);
 assert.equal(q.runeDirect(g,e,{...h,runeEcho:true},70,true).value,70);
 assert.equal(q.runeHit(g,e,h,70),70);
 g.time=.299;strike('a',true);drain();assert.equal(hits.length,1);
 g.time=.3;strike('a',true);drain();assert.equal(hits.length,2);
 assert.deepEqual(g.weapons.map(x=>x.timer),[1,2]);
 assert.equal(q.runeLink(c,q.runeCatalog[30],{...plan.one,triggerId:'a'}),undefined);
 assert.equal(q.runeLink({...c,learned:{}},q.runeCatalog[30],plan.one),undefined);
 for(const id of [135,136,137])assert.ok(q.runePair(q.runeCatalog[id-1],'觸'));
});
test('串接技能分開蓄掠影，護體只減一次，非核心箭矢可使用投射輔助',()=>{
 const {g,e,hits,drain}=setup(),mode='runeField';
 const link={mode,id:0,ids:new Set(['b']),p:'步堡',tags:['近戰'],count:0,last:-Infinity};
 const r=g.runes={mode,id:3,ids:new Set(['a']),p:'觸步堡',link};
 g.enemiesInRadius=()=>[];q.runeTick(g);
 assert.ok(link.stepped&&r.stepped);
 const h={src:'b',runeLink:link,survivorAttackKind:'weapon'};
 const d=q.runeDirect(g,e,h,1000,false);
 assert.equal(q.runeHit(g,e,h,d.value),700);
 assert.ok(r.stepped&&!link.stepped);
 drain();assert.deepEqual(hits.map(x=>x.d),[280]);
 assert.equal(q.runeGemDefense(g,100),85);
 r.fortify=1;assert.equal(q.runeGemDefense(g,100),85);
 g.time=3;assert.equal(q.runeGemDefense(g,100),100);
 const v=q.runeLink({learned:{arrow:3}},q.runeCatalog[28],{pair:'觸返多率連',triggerId:'arrow'},mode);
 assert.equal(v.p,'返多');
});
test('串接殘響沿用已扣減的基準，延遲追擊不再套用 70% 或觸發另一欄',()=>{
 const {g,e,hits,drain}=setup(),mode='runeField';
 const link={mode,id:0,ids:new Set(['b']),p:'響殊',tags:['攻擊'],count:0,last:-Infinity};
 const second={mode,id:32,ids:new Set(['b']),p:'短暴',count:0,last:-Infinity};
 g.runes={mode,id:31,ids:new Set(['a']),p:'觸響殊',link,second};
 e.def.boss='mvp';
 const h={src:'b',runeLink:link,survivorAttackKind:'weapon'};
 for(let i=0;i<3;i++){
  const direct=q.runeDirect(g,e,h,1000,true);
  assert.equal(direct.value,700);
  assert.equal(q.runeHit(g,e,h,direct.value),875);
 }
 drain();
 assert.equal(second.count,0);assert.equal(hits.length,1);
 const echo=hits[0];
 assert.equal(echo.d,Math.round(875*.45));
 assert.equal(q.runeHit(g,e,echo.h,echo.d),echo.d);
 assert.equal(q.runeDirect(g,e,echo.h,echo.d,true).value,echo.d);
});
test('受傷觸發保留法術主擊，逾期、反覆觸發與減傷',()=>{
 const {g,e,drain,hits}=setup();
 const r=g.runes={mode:'runeField',id:71,ids:new Set(['a']),p:'',units:[]};
 const other=r.second={mode:r.mode,id:72,ids:new Set(['b']),p:'反',units:[]};
 q.runeGemHit(g,other,e,{src:"b",survivorAttackKind:"magic"},100,{});
 q.runeGemCounter(g,e,149);drain();assert.equal(hits.length,0);
 q.runeGemCounter(g,e,1);q.runeGemCounter(g,e,200);drain();
 assert.deepEqual(hits.map(x=>x.d),[60]);
 assert.ok(hits.every(x=>x.h.runeEcho&&x.h.src==="b"));
 g.time=6;q.runeGemCounter(g,e,500);drain();assert.equal(hits.length,1);
 r.fortify=9;other.p="衛";other.units=[{end:7}];
 assert.equal(q.runeGemDefense(g,1000),748);g.time=7;assert.equal(q.runeGemDefense(g,1000),850);
 assert.ok(!q.runePair(q.runeCatalog[14],"輪"));
});
test('逐項投射、陷阱、打擊、重擊、稀有怪與回血條件',()=>{
 const {g,e,hits,drain}=setup();
 const r=g.runes={mode:'runeField',id:31,ids:new Set(['a']),units:[]};
 const hit=p=>{r.p=p;return Math.round(q.runeGemHit(g,r,e,{src:"a"},100,{},()=>0))};
 assert.equal(hit("快密幻點"),110);drain();
 assert.deepEqual(hits.splice(0).map(x=>x.d),[28,28,28,28,28,28,28]);
 assert.equal(hit("機慢網"),182);drain();assert.equal(hits.length,4);
 assert.equal(hit("震拳"),180);assert.equal(hit("震拳"),100);drain();
 assert.equal(hits.length,6);
 e.runeRank=2;g.hp=800;e.freezeUntil=20;
 assert.equal(hit("近狂重懾殺殊"),180);assert.equal(e.x,33);
 assert.equal(hit("凍盲"),157);assert.ok(e.blindUntil>g.time);
 q.runeKill(g,e);q.runeKill(g,e);assert.equal(g.hp,810);
});

test('六孔輪換覆蓋每個可用輔助，執行排程直到衍生傷害結束',()=>{
 const covered=new Set();
 let count=0;
 for(const row of q.runeCatalog){
  for(let i=0;i<row.allow.length;i++){
   const key=row.allow[i],magic=row.tags.includes('魔法'),basic=row.tags.includes('普攻');
   let p=magic&&'暴率載球'.includes(key)?'咒'+key:key;
   for(const k of row.allow.slice(i+1)+row.allow.slice(0,i)){
    if(p.length===6)break;
    if(q.runePair(row,p+k))p+=k;
   }
   assert.ok(q.runePair(row,p),row.id+':'+p);
   assert.equal(p.length,6,row.id+':'+p);
   const {g,e,hits,drain}=setup();
   const r=g.runes={mode:'runeField',id:row.id,ids:new Set(['a']),p,count:0,last:-Infinity,units:[]};
   g.time=3;g.stats.ext.upper={vigor:true};g.stats.ext.renewalDoubleAttack=true;
   const src=basic?'atk':'a';
   if(row.tags.includes('治療')||row.tags.includes('防護')){
    g.hp=900;q.runeHeal(g,row.id,120);
   }else{
    const cast={primary:e,total:2,center:{x:1,y:0},radius:96,weapon:g.weapons[0]};
    for(let j=0;j<2;j++){
     const h={src,element:'Fire',survivorAttackKind:magic?'magic':'weapon',runeCast:cast,runeIndex:j,survivorFistRatio:1};
     const direct=q.runeDirect(g,e,h,1000,false,()=>0);
     const n=q.runeHit(g,e,h,direct.value,{profile:{hits:2}});
     assert.ok(Number.isFinite(n)&&n>=1,row.id+':'+p);
    }
    if(row.tags.includes('召喚'))q.runeSummon(g,r,e,src,100,2,2);
   }
   drain();
   for(const hit of hits){
    assert.ok(Number.isFinite(hit.d)&&hit.d>0,row.id+':'+p);
    assert.ok(hit.h.runeEcho);
    assert.equal(q.runeHit(g,hit.t,hit.h,hit.d),hit.d);
   }
   count++;covered.add(key);
  }
 }
 assert.equal(covered.size,Object.keys(q.runeSupports).length);
 console.log(count,'six-slot rotations,',covered.size,'supports');
});

test('雙充能與暴擊球分開儲存，先充能或先暴擊都不干擾',()=>{
 let count=0;
 for(const row of q.runeCatalog){
  const magic=row.tags.includes('法術'),p=magic?'咒球蓄':'球蓄';
  if(!q.runePair(row,p))continue;
  count++;
  for(const critFirst of [true,false]){
   const {g,e,drain}=setup();
   const r=g.runes={mode:'runeField',id:row.id,ids:new Set(['a']),p,count:0,last:-Infinity,units:[]};
   const h={src:'a',survivorAttackKind:magic?'magic':'weapon'};
   for(const crit of [critFirst,!critFirst]){
    const result=q.runeDirect(g,e,h,1000,crit,()=>crit?0:.99);
    assert.equal(result.critical,crit);
    q.runeHit(g,e,h,result.value);drain();
   }
   assert.equal(r.charges,1,row.skill);
   assert.ok(r.rechargeBySkill.has("a"));
  }
 }
 assert.ok(q.runePair(q.runeCatalog[116],'球蓄'));
 assert.equal(count,144);
});
test('清怪與打王回程只算一次，回程遵守牆壁及新星原落點',()=>{
 const {g,e,hits,drain}=setup();
 const r=g.runes={mode:'runeField',id:15,ids:new Set(['a']),p:'返'};
 const mob=(x,y)=>({...e,x,y});
 e.x=160;
 const other=mob(80,0),off=mob(80,64);
 g.enemiesInRadius=()=>[e,other,other,off];
 q.runeMissile(g,r,e,'a',1000,false);drain();
 assert.deepEqual(hits.map(o=>o.d),[350,350]);
 assert.ok(hits.every(o=>o.h.runeReturn&&o.t!==off));
 hits.length=0;g.enemiesInRadius=()=>[e];
 q.runeMissile(g,r,e,'a',1000,false);drain();
 assert.deepEqual(hits.map(o=>o.d),[350]);
 hits.length=0;g.walk.lineClear=()=>false;
 q.runeMissile(g,r,e,'a',1000,false);drain();assert.equal(hits.length,0);
 g.walk.lineClear=()=>true;e.x=128;
 const moving=mob(80,40);
 g.enemiesInRadius=()=>[e,moving];
 q.runeMissile(g,r,e,'a',1000,true);
 g.player.y=80;drain();
 assert.deepEqual(hits.map(o=>[o.t===moving,o.d,o.h.runeReturn]),[[true,1000,true]]);
});
test('血影依實際扣血召喚，集火、分隊、駐留與歸巢',()=>{
 const {g,e,hits,drain}=setup();
 const r=g.runes={mode:'runeField',id:5,ids:new Set(['a']),p:'令駐錨'};
 g.stats.ext.upper={vigor:10};
 for(let i=0;i<10;i++)q.runeBloodShadow(g,e,false);
 for(let i=0;i<4;i++)q.runeBloodShadow(g,e,true);
 assert.equal(r.bloodUntil,undefined);
 q.runeBloodShadow(g,e,true);assert.equal(r.bloodUntil,4.5);
 for(let i=0;i<3;i++)q.runeHit(g,e,{src:'atk'},1000);
 drain();assert.deepEqual(hits.map(o=>o.d),[400,400,600,200]);
 r.p='伍';for(let i=0;i<5;i++)q.runeBloodShadow(g,e,true);
 q.runeHit(g,e,{src:'atk'},1000);drain();
 assert.equal(hits.at(-1).d,600);assert.notEqual(hits.at(-1).t,e);
});
test('暴擊球跨慢速施法刷新，達三層只加機率，八秒後歸零',()=>{
 const {g,e}=setup();
 const r=g.runes={mode:'runeField',id:15,ids:new Set(['a']),p:'咒球'};
 const cast=()=>q.runeDirect(g,e,{src:'a',survivorAttackKind:'magic'},1000,false,()=>0);
 for(const time of [0,6,13,20]){g.time=time;assert.equal(cast().value,1400)}
 assert.equal(r.charges,3);
 assert.ok(Math.abs(q.runeSpellChance(g,r.p,r)-.35)<1e-8);
 g.time=28;
 assert.equal(q.runeSpellChance(g,r.p,r),.2);
 cast();assert.equal(r.charges,1);
});

// A fixture is a single active rune, with an actual cast object shared by
// its pulses. Inspect queued damage, not just the value of the direct hit.
function encounter(id,p=''){
 const ctx=setup(),{g,e,hits,drain}=ctx;
 const r=g.runes={mode:'runeField',id,ids:new Set(['a']),p,count:0,last:-Infinity,units:[]};
 const other=g.priorityEnemies()[1];
 g.enemiesInRadius=(x,y,d)=>[e,other].filter(t=>Math.hypot(x-t.x,y-t.y)<=d);
 function cast(total=1,target=e,raw=1000,extra={}){
  const c={primary:target,total,center:{x:target.x,y:target.y},radius:96,weapon:g.weapons[0]};
  for(let i=0;i<total;i++)q.runeHit(g,target,{src:'a',runeCast:c,runeIndex:i,...extra},raw);
  return c;
 }
 function values(){drain();return hits.splice(0).map(x=>x.d)}
 return {...ctx,cast,values,r,other};
}
test('原傷取樣、留晶、延遲刺與空跳保留',()=>{
 const ice=encounter(24);ice.cast();ice.cast(1,ice.other);assert.deepEqual(ice.values(),[]);
 ice.cast();assert.deepEqual(ice.values(),[450]);
 const mind=encounter(101);for(const n of [1000,2000,3000])mind.cast(1,mind.e,n);
 assert.deepEqual(mind.values(),[300,600]);
 const stab=encounter(68);stab.cast(3);assert.deepEqual(stab.values(),[]);stab.cast(3);assert.deepEqual(stab.values(),[1000]);
 const pool=encounter(25),c={weapon:pool.g.weapons[0],primary:pool.e,radius:64,total:9};
 c.weapon.reach=()=>300;
 assert.equal(q.runeTargets(pool.g,c,[],0).length,0);
 q.runeHit(pool.g,pool.e,{src:"a",runeCast:c,runeIndex:1},1000);
 pool.e.x=150;
 for(let i=2;i<9;i++)assert.equal(q.runeTargets(pool.g,c,[],i).length,i<7?1:0);
 const lava=encounter(23),f=lava.cast(4);f.total=6;
 q.runeTargets(lava.g,f,[],4);q.runeHit(lava.g,lava.e,{src:"a",runeCast:f,runeIndex:5},1000);
 assert.deepEqual(lava.values(),[2000]);
});
for(const [id,casts,ticks,parts] of [
 [16,1,2,[200,200,200,200]],[38,3,3,Array(8).fill(200)],[48,1,8,Array(4).fill(500)],
 [54,3,3,[500,500,500]],[96,4,1,[333,333,334]],[136,2,1,[150,150,150]]
])test(q.runeCatalog[id-1].name+' 逐段結算',()=>{
 const x=encounter(id);for(let i=0;i<casts;i++)x.cast(ticks);
 assert.deepEqual(x.values(),parts);
});

// ID, activations, hits per cast, damage per secondary hit, secondary hit count.
// Keep these expectations independent of the combat switch.
const effects=[
 [1,1,1,700],[2,3,1,600],[3,1,5,1000,2],[4,1,5,1000,2],[6,2,3,1000,3],
 [9,1,1,350],[10,1,8,1000,2],[11,2,3,1000],[12,3,1,1000],[14,2,1,500],[15,1,2,350],
 [17,3,1,700],[18,2,1,400],[19,2,7,1000,3],[20,1,13,300,13],[21,1,1,120,6],[22,1,7,1000],
 [27,2,1,500],[29,1,1,350,2],[30,2,1,400],[32,4,1,1000],[33,2,1,400,3],[34,1,1,250,3],
 [37,1,2,300],[39,3,1,250,4],[40,3,1,500],[41,1,4,1000,2],[42,2,8,1000,4],[43,1,2,200,2],
 [44,3,3,1000,3],[45,1,1,400],[46,2,1,250,3],[47,1,4,400],[49,2,2,1000],[50,1,4,500,4],
 [51,3,1,800],[55,3,1,1000],[56,2,1,250],[57,1,1,450],[58,1,1,80,9],[60,3,1,500],
 [61,1,3,1000],[62,5,1,1000,2],[63,7,1,1000],[64,1,5,1500],[65,1,1,500],[69,2,2,1000],
 [71,2,2,1000],[72,1,5,1000,4],[74,1,1,400],[75,4,1,200,8],[76,2,1,500],[77,2,3,500],
 [78,1,7,1000,3],[79,2,1,500],[80,1,1,500],[81,3,2,1000,2],[82,3,1,800],[83,3,7,800,7],
 [84,1,1,150,3],[85,5,1,1000,3],[86,3,5,1000,5],[87,2,1,400],[88,1,1,250,2],[89,1,6,150,6],
 [90,4,1,400],[92,3,4,1000,6],[93,1,1,200,2],[95,1,3,1000],[97,1,1,350],[98,1,1,300],
 [99,1,11,1000,2],[100,1,14,500,4],[103,3,1,700],[104,2,1,500],[105,3,1,800],[106,1,7,1000,3],
 [107,1,1,50,10],[109,2,1,500],[110,2,1,200,4],[111,3,1,250,4],[112,1,3,1000],[113,2,1,250,3],
 [117,2,1,300,3],[118,3,1,500],[119,2,4,1000],[120,1,1,400],[121,1,1,200,3],[122,1,8,1000],
 [124,3,1,200,6],[125,2,1,450],[126,2,1,250,4],[127,1,1,350],[128,1,1,400],[129,1,5,1000,3],
 [130,1,1,250,2],[132,3,2,500,4],[134,2,2,1000],[135,1,1,200,3],[138,2,1,250,3],[140,1,1,300],
 ...[31,59,70,91,102,115,116,137,139].map(id=>[id,1,id===31?2:id===115?4:id===139?3:1,1500])
];
for(const [id,times,ticks,d,count=1] of effects)test('驗收 '+id+' '+q.runeCatalog[id-1].name,()=>{
 const {g,e,other,r,cast,values}=encounter(id);
 other.x=1000;g.priorityEnemies=()=>[e];
 if(id===1)r.ids.add('b');
 if(id===57){g.weapons[0].cdTotal=3;r.last=-4}
 if(id===65)g.loadout.survivorConsumables={poison:e.newPoison=12717};
 if(id===80)e.stunUntil=2;
 g.stacks={bolt:3,SKE_SEVENTH_KICK:1};
 for(let i=0;i<times;i++)cast(ticks);
 assert.deepEqual(values(),Array(count).fill(d));
});

const upperText=fs.readFileSync(new URL('./survivor-upper.js',import.meta.url),'utf8');
function nativeBlock(from,to,context){
 const start=upperText.indexOf(from),stop=upperText.indexOf(to,start+1);
 assert.ok(start>=0&&stop>start,from);
 const state={...q,Math,...context};
 vm.runInNewContext(upperText.slice(start,stop),state);
 return state;
}
test('驗收 7 近身優先與六格限制',()=>{
 const {g,e,other}=encounter(7);other.x=400;
 for(const distance of [32,192,193]){
  e.x=distance;
  const args={g,e,s:{id:'a'},k:'RK_IGNITIONBREAK',radius:64,focus:g.player};
  const state=nativeBlock('if(k==="RK_IGNITIONBREAK"&&g.runes','const targets=aim.chain',args);
  assert.equal(state.focus,distance===192?e:g.player);
 }
});
test('驗收 8、26、28、67 普攻、整合與原生追擊',()=>{
 for(const [id,n,d] of [[8,9,[1000,1000,1000,1000]],[26,4,[350,350,350]],[28,3,[1000,1000,1000,1000]],[67,3,[1000]]]){
  const {g,e,r,values}=encounter(id);
  g.stats.ext.renewalDoubleAttack=true;
  for(let i=0;i<n;i++){
   r.integration=true;
   q.runeHit(g,e,{src:id===8?'a':id===28?'bolt':'atk',survivorSecondary:id===8,survivorElementalBoltKey:id===28,survivorFistRatio:1},1000,{profile:{hits:2}});
  }
  assert.deepEqual(values(),d,String(id));
 }
});
test('驗收 13 護盾反震暫存',()=>{
 const {g,r,e,cast,values}=encounter(13);
 r.shield=g.upperBarrier=1000;
 nativeBlock('if(weapon&&game.upperBarrier','return raw;', {game:g,weapon:true,raw:250,enemy:e,upperActive:()=>true});
 assert.equal(g.upperBarrier,750);cast();assert.deepEqual(values(),[300]);
});
test('驗收 35 連射及 52 物魔獨立擲骰',()=>{
 const {g,e,values}=encounter(35);
 g.stats.ext.renewalLoadout={weaponType:'Bow'};
 for(let i=0;i<3;i++)nativeBlock('if(x.breeze&&','if(!ranged&&x.servant',{g,e,x:{breeze:2},ge:()=>0,upperId:()=>1,beforeReduction:1000});
 assert.deepEqual(values().sort(),[1000,1000,1000,700,700,700]);
 for(const rolls of [[.29,.31],[.31,.29]]){
  const got=[],physical=rolls[0]<.3;
  nativeBlock('if(g.runes&&runeBy(g,52))','if(g.runes?runeRoll(g,52',{g:encounter(52).g,x:{duple:10},h:{},ge:()=>rolls.shift(),proc:(k,v,m)=>got.push([v,m])});
  assert.deepEqual(got,[[physical?180:480,!physical]]);
 }
});
test('驗收 36 火徑、57 首拳、90 暴擊與保底分開',()=>{
 const a=encounter(36);a.cast(2);assert.deepEqual(a.values(),[500]);
 const b=encounter(57);b.cast();assert.deepEqual(b.values(),[150]);
 const c=encounter(90);c.cast();c.cast();c.cast(1,c.e,2000,{survivorCritical:true});c.cast();c.cast();assert.deepEqual(c.values(),[800]);
});
test('驗收 53、131 治療保留，114 廟隨行',()=>{
 for(const id of [53,131]){
  const {g}=encounter(id);g.hp=100;
  for(let i=0;i<3;i++)q.runeHeal(g,id,100);
  g.hp=600;q.runeTick(g);assert.equal(g.hp,id===53?600:650);
  g.hp=300;q.runeTick(g);assert.equal(g.hp,id===53?350:300);
 }
 const {g}=encounter(114),t={next:0,until:5,x:500,y:0,r:1};let healed=0;
 for(const time of [0,2]){
  g.time=time;
  nativeBlock('if(t&&g.time>=t.next&&t.next<=t.until)','if(t&&g.time>=t.until)',{g,t,lv:100,mastery:0,crt:0,upperRuneHeal:()=>healed++});
  assert.equal(t.x,time?0:500);
 }
 assert.equal(healed,1);
});
test('驗收 66 轉傷、108 束縛',()=>{
 const {g,e,other,drain}=encounter(66);
 g.priorityEnemies=()=>[other];e.upperCrow={until:1};q.runeKill(g,e);drain();
 assert.equal(other.upperCrow.moved,true);
 const x=encounter(108);x.cast();assert.equal(x.e.survivorAnkleUntil,.3);
});
test('驗收 73 雙頁獨立觸發',()=>{
 const text=fs.readFileSync(new URL('./survivor-renewal-skills.js',import.meta.url),'utf8');
 const {g,e,r}=encounter(73),out=[];
 g.loadout.survivorShadowSpell={id:'a'};g.stats.ext.upper={shadowRank:10};
 r.copies=[{id:'a'},{id:'b'}];
 const proc=vm.runInNewContext(text.slice(text.indexOf('function survivorShadowProc('),text.indexOf('function survivorCastCopy('))+';survivorShadowProc',{...q,upperActive:()=>true,survivorCastCopy:(g,e,c,n,s)=>out.push([c.id,s])});
 for(const roll of [.074,.076])proc(g,e,{src:'atk'},100,()=>roll);
 assert.deepEqual(out,[['b',true],['a',false],['a',false]]);
});
test('驗收 94 主敵校正、123 接替、133 落空貓影',()=>{
 for(const id of [94,123,133]){
  const {g,e,other,r,cast,values}=encounter(id);
  const c={weapon:g.weapons[0],primary:e,radius:32,total:20};
  c.weapon.reach=()=>300;
  if(id===94)assert.equal(q.runeTargets(g,c,[other],4)[0],e);
  if(id===123){e.dead=true;g.priorityEnemies=()=>[other];assert.equal(q.runeTargets(g,c,[],5)[0],other)}
  if(id===133){q.runeTargets(g,c,[],0);assert.equal(r.cats,1);cast();assert.deepEqual(values(),[500])}
 }
});

for(const [key,expected,n=1] of [
 ['近',140],['狂',103],['殊',125],['武',130],['快',110],['慢',135],['機',135],['凍',140],
 ['火',120],['冰',120],['電',105],['暗',120],['元',135],['焰',160],['寒',160],['雷',160],
 ['輪',115,2],['拳',180],['骨',180,3],['浪',130,3],['術',136,4],['點',136,4]
])test('輔助倍率 '+q.runeSupports[key][0],()=>{
 const {g,e,r}=encounter(31,key);
 e.runeRank=2;e.freezeUntil=5;
 const el=({焰:'Fire',寒:'Water',雷:'Wind'})[key];
 if(el)e.rates={[el]:50};
 let d;
 for(let i=0;i<n;i++)d=q.runeGemHit(g,r,e,{src:'a',element:el??(i?'Water':'Fire')},100,{},()=>0);
 assert.equal(Math.round(d),expected);
});
for(const [key,d,n] of [['幻',250,4],['勇',650,1],['震',650,2],['密',250,3],['封',300,3],['網',450,2]])
 test('輔助追擊 '+q.runeSupports[key][0],()=>{
  const {g,e,r,other,values}=encounter(31,key);
  if(key==='封')g.time=2.5;
  const c={primary:e};
  for(const target of [e,other,e])q.runeGemHit(g,r,target,{src:'a'},1000,c);
  assert.deepEqual(values(),Array(n).fill(d));
 });
for(const [key,d,n] of [['返',350,1],['裂',200,1],['彈',200,4],['環',300,1],['穿',400,1],['多',300,2],['星',2000,1]])
 test('輔助彈道 '+q.runeSupports[key][0],()=>{
  const {g,e,r,other,values}=encounter(15,key);
  if(key==='星')other.x=1000;
  q.runeMissile(g,r,e,'a',1000,key==='星');
  assert.deepEqual(values(),Array(n).fill(d));
 });
for(const [key,n,d] of [
 ['響',3,[450]],['雙',1,[600]],['破',3,[450]],['影',3,[550]],['殘',2,[400]],['弦',1,[400]],
 ['步',1,[400]],['刃',2,[120,120,120]],['斬',1,[400]],['齊',1,[630]],['霧',1,[1000,1000]],
 ['域',1,[400,400]],['界',3,[1000]],['溢',2,[250]],['擴',1,[425]],['擊',1,[490,630]],['詠',1,[750]]
])test('輔助施放 '+q.runeSupports[key][0],()=>{
 const {g,e,other,cast,values}=encounter(13,key);
 if(key==='步'){e.x=other.x=200;q.runeTick(g);e.x=1}
 if(key==='斬')e.hp=300;
 if(key==='溢')e.hp=500;
 for(let i=0;i<n;i++){g.time=i;cast()}
 assert.deepEqual(values(),d);
});
for(const [key,n,d] of [['普',1,700],['猛',4,600],['七',7,800],['繼',7,1000]])
 test('輔助普攻 '+q.runeSupports[key][0],()=>{
  const {g,e,values,r}=encounter(35,key);r.follow=1000;
  for(let i=0;i<n;i++)q.runeHit(g,e,{src:'atk'},1000);
  assert.deepEqual(values(),[d]);
 });
for(const [key,d] of [['駐',[100,100,100]],['祭',[135,135]],['疾',[100,100]],['群',[120,120]],['衛',[85,85]],['獻',[100,100,80,80]],['錨',[100,100,50]],['伍',[100,50,100]],['令',[100,100,100,50]]])
 test('輔助召喚 '+q.runeSupports[key][0],()=>{
  const {g,e,r,values}=encounter(8,key);
  q.runeSummon(g,r,e,'a',100,key==='令'?3:2,2);
  if(key==='衛')assert.equal(q.runeGemDefense(g,100),88);
  assert.deepEqual(values().sort(),d.sort());
  if(key==='疾')assert.ok(g.time<1.5);
 });
test('輔助狀態、擊退、擊殺、偷取、撲殺與護體',()=>{
 for(const [key,field,v] of [['盲','blindUntil',2],['暈','stunUntil',.6],['懾','runeIntimidate',3],['重','x',33],['殺','runeLife',1],['取'],['堡'],['撲']]){
  const {g,e,r}=encounter(31,key);g.hp=500;
  q.runeGemHit(g,r,e,{src:'a'},100,{},()=>0);
  if(field)assert.equal(e[field],v);
  if(key==='殺')q.runeKill(g,e);
  if('殺取'.includes(key))assert.equal(g.hp,510);
  if(key==='堡')assert.equal(q.runeGemDefense(g,100),85);
  if(key==='撲')assert.equal(q.runeCull(g,e,{src:'a'},900),1000);
 }
});
test('輔助保護與治療各自生效',()=>{
 for(const key of '泉備淨護援守'){
  const {g,e,r,cast,values}=encounter(53,key);
  g.hp=200;g.survivorPlayerStatuses={slow:3};
  for(let i=0;i<3;i++)q.runeProtection(g,r,100);
  q.runeTick(g);
  if(key==='泉')assert.equal(g.hp,220);
  if(key==='備')assert.equal(g.hp,275);
  if(key==='淨')assert.equal(g.survivorPlayerStatuses.slow,0);
  if(key==='護'){cast();assert.deepEqual(values(),[300])}
  if(key==='援'){Object.assign(e,{x:170,runeKind:2,runeNext:0});q.runeEnemyAction(g,e);assert.equal(g.hp,194)}
  if(key==='守'){
   const line=upperText.split('\n').find(x=>x.includes('enemy?.runeKind===0&&game.runes'));
   assert.equal(vm.runInNewContext(line+';damage',{...q,runeStates:()=>[r],enemy:{runeKind:0},game:g,damage:100}),75);
   assert.equal(r.guard,false);
  }
 }
});

test('輔助重置、添薪與換波預熱',()=>{
 for(const key of ['印','連']){
  const {g,cast,values}=encounter(13,key);
  if(key==='印'){cast(5);values();assert.equal(g.weapons[0].timer,1)}
  cast(2);values();assert.equal(g.weapons[0].timer,0);
 }
 const add=encounter(6,'推');add.cast(5);assert.equal(add.values().length,3);
 const warm=encounter(6,'速');warm.cast(3);assert.equal(warm.values().length,3);
 warm.cast(3);assert.deepEqual(warm.values(),[]);
 warm.g.nextBoss=1;warm.cast(3);assert.equal(warm.values().length,3);
});
test('輔助選敵、接力與重力',()=>{
 for(const k of '引移接'){
  const {g,e,other}=encounter(31,k);
  e.dead=true;g.priorityEnemies=()=>[other];
  const c={weapon:{id:'a',reach:()=>320},primary:e,radius:48,total:4};
  assert.equal(q.runeTargets(g,c,[],1)[0],other);
  assert.equal(c.primary,other);
  if(k==='移')assert.equal(c.anchor,other);
  if(k==='引')assert.equal(q.runeTargets(g,c,[],2).length,0);
 }
 const x=encounter(13,'吸');x.cast();assert.equal(x.other.x,x.e.x);
});
test('輔助索敵、施法、範圍、場地間隔與狙擊',()=>{
 const renewal=fs.readFileSync(new URL('./survivor-renewal-skills.js',import.meta.url),'utf8');
 const block=(from,to)=>{
  const i=renewal.indexOf(from),j=renewal.indexOf(to,i+1);
  assert.ok(i>=0&&j>i);return renewal.slice(i,j);
 };
 const {g,r,e}=encounter(15),weapon={id:'a',mod:()=>({}),reach:()=>100};
 const ctx={...q,g,weapon,id:'a',game:g,stats:g.stats,skill:{},rank:1,survivorRenewalValue:()=>1351,survivorFixedCastMs:()=>200,renewalVariableCastFactor:()=>1};
 vm.runInNewContext(block('const nativeReach=weapon.reach;','weapon.aim = game =>'),ctx);
 const area=vm.runInNewContext(block('function survivorAreaScale','function survivorSpreadMeters')+';survivorAreaScale',ctx);
 for(const [p,reach] of [['短',50],['快',130],['慢',80]]){
  r.p=p;assert.equal(weapon.reach(g),reach);
 }
 r.p='短';assert.equal(q.runeHit(g,e,{src:'a'},100),200);
 r.p='遠';e.x=640;assert.equal(q.runeHit(g,e,{src:'a'},100),200);
 r.p='廣';assert.equal(area(g,weapon),1.4);
 r.p='聚';assert.equal(area(g,weapon),.7);
 r.p='法';
 const cast=block('const variable = Math.max(0,survivorRenewalValue(skill.cast','weapon.castOffset=0;');
 assert.equal(vm.runInNewContext('(()=>{'+cast.slice(0,cast.lastIndexOf('};'))+'})()',ctx),1.2);
 r.p='刻';
 const speed=upperText.split('\n').find(line=>line.includes('const runeSpeed=(runeCast'));
 assert.equal(vm.runInNewContext(speed+';runeSpeed',{...ctx,runeCast:{},s:weapon,periodic:true}),.5);
});

test('元素場取兩種、過期不生效、損血視窗與衛星消耗',()=>{
 for(const id of [22,27]){
  const {g,cast,values}=encounter(id);
  const field=raw=>({x:1,y:0,radius:64,raw,until:1});
  g.runeFields={fire:field(111),wind:field(222),water:field(333)};
  cast();if(id===27)cast();
  assert.deepEqual(values().sort(),id===22?[200,200]:[111,222,500]);
  g.time=2;cast();assert.deepEqual(values(),[]);
 }
 const {g}=encounter(60);
 assert.equal(q.runeLoss(g,700),700);g.time=1;
 assert.equal(q.runeLoss(g,150),700);g.time=2;
 assert.equal(q.runeLoss(g,0),150);g.time=3;
 assert.equal(q.runeLoss(g,0),0);
 const x=encounter(107);x.g.stacks={SKE_SEVENTH_KICK:7};x.cast();
 x.g.stacks.SKE_SEVENTH_KICK=0;x.cast();assert.deepEqual(x.values(),[]);
});
test('防禦輔助物魔分流、回復、分期、低血與光環輔助強度',()=>{
 assert.equal(Object.keys(q.runeDefMods).length,9);
 for(const [pair,physical,magic] of [['堅',92,100],['守',100,90],['危',88,88],['息',100,100]]){
  const {g}=setup();g.hp=250;q.runeEquip(g,hero,{defense:{core:'盾',pair}});
  assert.equal(q.runeMitigate(g,100,true,false),physical);
  assert.equal(q.runeMitigate(g,100,false,true),magic);
  g.time=1;q.runeDefenseTick(g);assert.equal(g.hp,pair==='息'?260:250);
 }
 for(const pair of ['緩','消']){
  const {g}=setup();q.runeEquip(g,hero,{defense:{core:'壁',pair}});
  assert.equal(q.runeMitigate(g,600,true,false),400);
  assert.equal(g.runeDefense.debt.size,pair==='緩'?10:6);
  assert.equal([...g.runeDefense.debt.values()].reduce((a,b)=>a+b),pair==='緩'?200:160);
 }
 for(const [pair,capacity,factor] of [['啟',40,1],['賦',60,1.25],['和',50,1.4],['至',50,1.6],['祝',0,1],['傲',0,1]]){
  const {g}=setup();q.runeEquip(g,hero,{aura:{core:'怒',pair}});
  assert.equal(q.runeAuraConfig({core:'怒',pair}).capacity,capacity);
  assert.equal(q.runeAura(g,'怒',pair==='和'),factor);
  assert.equal(q.runeHpCap(g),pair==='傲'?500:1000);
 }
});

test('魔力拳轉為箭術後保留普攻符文，主動火箭術不累計',()=>{
 const {g,e,r,values}=encounter(26,'撲');
 const bolt={src:'firebolt',survivorAttackKind:'magic'};
 const fist={...bolt,survivorFistRatio:3};
 for(let i=0;i<3;i++){
  q.runeHit(g,e,fist,1000);
  q.runeHit(g,e,bolt,1000);
 }
 assert.equal(r.basics,3);
 assert.deepEqual(values(),[]);
 q.runeHit(g,e,fist,1000);
 assert.deepEqual(values(),[350,350,350]);
 assert.equal(q.runeCull(g,e,bolt,900),900);
 assert.equal(q.runeCull(g,e,fist,900),1000);
});
test('一次跨多個盾量門檻，先受擊或先攻擊都逐段反震',()=>{
 for(const first of [true,false]){
  const {g,r,e,cast,values}=encounter(13);
  r.shield=g.upperBarrier=1001;
  if(first)cast();
  const block=raw=>nativeBlock('if(weapon&&game.upperBarrier','return raw;', {game:g,weapon:true,raw,enemy:e,upperActive:()=>true});
  block(250);assert.deepEqual(values(),[]);
  block(751);assert.equal(g.upperBarrier,0);
  if(!first){assert.deepEqual(values(),[]);cast()}
  assert.deepEqual(values(),[300,300,300,300]);
  cast();assert.deepEqual(values(),[]);
 }
});

// Exercise each registered support in a compatible slot. Derived damage,
// misses and hits from the other weapon may not create a second proc.
for(const key of Object.keys(q.runeSupports))test('特殊條件隔離 '+key+' '+q.runeSupports[key][0],()=>{
 const row=q.runeCatalog.find(x=>x.allow.includes(key)&&
   (q.runePair(x,key)||q.runePair(x,'咒'+key)));
 assert.ok(row,key);
 const p=q.runePair(row,key)?key:'咒'+key;
 const {g,e,values,r}=encounter(row.id,p);
 for(const h of [{runeEcho:true},{survivorFireExtra:true},{survivorEquipmentProc:true}]){
  const hit={...h,src:'a',survivorAttackKind:'magic'};
  assert.equal(q.runeHit(g,e,hit,100),100);
  assert.equal(q.runeDirect(g,e,hit,100,false,()=>0).value,100);
  assert.equal(q.runeCull(g,e,hit,900),900);
 }
 assert.equal(q.runeHit(g,e,{src:'a'},0),0);
 assert.equal(q.runeHit(g,e,{src:'b'},100),100);
 assert.equal(q.runeDirect(g,e,{src:'b',survivorAttackKind:'magic'},100,false,()=>0).value,100);
 assert.equal(r.count,0);assert.deepEqual(values(),[]);
 g.script={};
 assert.equal(q.runeHit(g,e,{src:'a'},100),100);
 assert.deepEqual(values(),[]);
});
test('特殊條件 穿透依原生同段去重，不受目標處理順序影響',()=>{
 for(const reverse of [true,false]){
  const {g,e,other,values}=encounter(15,'穿');
  const c={primary:e,total:2};
  const targets=[e,other];if(reverse)targets.reverse();
  for(const t of targets)q.runeHit(g,t,{src:'a',runeCast:c,runeIndex:0},1000);
  assert.deepEqual(values(),[]);
 }
 const x=encounter(15,'穿');x.other.x=-32;x.cast(1);assert.deepEqual(x.values(),[350]);
});
test('特殊條件 狙擊鎖起手，收刀只釋放一次，五印不把落空算進上限',()=>{
 const {g,e}=encounter(13,'遠'),c={primary:e,total:2};
 e.x=160;
 assert.equal(q.runeHit(g,e,{src:'a',runeCast:c},100),150);
 e.x=1;
 assert.equal(q.runeHit(g,e,{src:'a',runeCast:c,runeIndex:1},100),150);
 const x=encounter(13,'刃');x.cast(4);x.g.time=.749;x.cast(4);
 assert.deepEqual(x.values(),[120,120]);
 const y=encounter(13,'印'),cast={primary:y.e,total:7};
 for(let i=3;i<7;i++)q.runeHit(y.g,y.e,{src:'a',runeCast:cast,runeIndex:i},100);
 assert.equal(y.r.marks,3);
});
test('特殊條件 獵殺排除間接擊殺與過期標記，首領同敵需連三輪',()=>{
 for(const [direct,at,timer] of [[false,1,1],[true,6,1],[true,5.99,0]]){
  const {g,e,cast,values}=encounter(13,'獵');cast();g.time=at;
  q.runeKill(g,e,direct);values();assert.equal(g.weapons[0].timer,timer);
 }
 const x=encounter(13,'獵');x.e.def.boss='mvp';
 x.cast(6);x.cast(6);x.values();assert.equal(x.g.weapons[0].timer,1);
 x.cast(6);x.values();assert.equal(x.g.weapons[0].timer,0);
});
test('特殊條件 隨敵領域的吸引、內圈、散場採用移動後座標',()=>{
 const {g,e,other,values}=encounter(13,'移吸界霧');
 const c={primary:e,total:3,radius:64,center:{x:300,y:0},anchor:e};
 for(let i=0;i<3;i++)q.runeHit(g,e,{src:'a',runeCast:c,runeIndex:i},1000);
 assert.equal(other.x,e.x);assert.deepEqual(values(),[1000,1000,1000]);
});
test('特殊條件 機率門檻、抗性免疫、三體到期、易傷和暈眩',()=>{
 for(const [p,el] of [['焰','Fire'],['寒','Water'],['雷','Wind']]){
  const {g,e,r}=encounter(15,p);
  for(const [a,v] of [[0,1],[50,1.6],[90,1/.9],[100,1],[150,1]]){
   e.rates={[el]:a};
   assert.ok(Math.abs(q.runeGemElement(g,r,e,{element:el})-v)<1e-8);
  }
 }
 const {g,e,r}=encounter(31,'輪');
 const elem=element=>q.runeGemElement(g,r,e,{element});
 assert.equal(elem('Fire'),1);assert.equal(elem('Fire'),1);
 assert.equal(elem('Water'),1.15);assert.equal(elem('Earth'),1.3);assert.equal(elem('Wind'),1.45);
 g.time=4;assert.equal(elem('Water'),1);
 for(const [k,chance,field] of [['盲',.2,'blindUntil'],['暈',.15,'stunUntil']]){
  r.p=k;q.runeGemHit(g,r,e,{},100,{},()=>chance);
  assert.equal(e[field],undefined);
  q.runeGemHit(g,r,e,{},100,{},()=>chance-.001);
  assert.ok(e[field]>g.time);
 }
});
test('特殊條件 冷卻前後、滿層、斷招及換敵',()=>{
 for(const [k,cd,d] of [['震',1,[650,650]],['幻',2,Array(4).fill(250)],['拳',1.5,[]],['取',.5,[]]]){
  const {g,e,r,values}=encounter(31,k);g.hp=500;
  const hit=t=>{g.time=t;return q.runeGemHit(g,r,e,{src:'a'},1000,{})};
  assert.equal(hit(0),k==='拳'?1800:1000);assert.equal(hit(cd-.001),1000);
  assert.equal(hit(cd),k==='拳'?1800:1000);assert.deepEqual(values(),[...d,...d]);
  if(k==='取')assert.equal(g.hp,520);
 }
 for(const k of ['點','術','狂']){
  const {g,e,r,other}=encounter(31,k);
  const hit=t=>Math.round(q.runeGemHit(g,r,t,{src:'a'},100,{}));
  for(let i=0;i<12;i++){g.time+=.31;hit(e)}
  assert.equal(hit(e),k==='狂'?130:136);
  g.time+=3;assert.equal(hit(other),k==='狂'?103:100);
 }
});

test('A 串 B C D 每 0.3 秒最多一招，跨輪保留順序且不連鎖',()=>{
 const {g,e,drain,hits}=setup();
 const c={...hero,learned:{a:5,b:4,c:3,d:2}};
 const plan={holes:{one:3},one:{core:31,pair:'觸暴聚',triggerIds:['b','c','d','c']}};
 const saved=q.runeCraft({},'id',plan,'save').customRunes.id;
 assert.deepEqual([...saved.one.triggerIds],['b','c','d']);
 q.runeEquip(g,c,saved);
 assert.deepEqual([...g.runes.links].map(x=>x.p),['暴','暴聚','暴']);
 const strike=()=>q.runeDirect(g,e,{src:'a',survivorAttackKind:'weapon'},500,true);
 for(const time of [0,.299,.3,.6,1,1.31,1.62]){
  g.time=time;strike();strike();drain();
  const h=hits.at(-1).h;
  assert.equal(h.runeLink.skill,h.src);
  assert.equal(q.runeDirect(g,e,h,100,false).value,70);
  q.runeDirect(g,e,h,100,true);drain();
 }
 assert.deepEqual(hits.map(x=>x.h.src),['b','c','d','b','c','d']);
 assert.deepEqual(g.weapons.map(x=>x.timer),[1,2]);
});

test('九個普攻核心可裝擴散，直接命中只擴一次，排除牆後、重複、超距與第七名',()=>{
 for(const id of [5,8,26,28,35,52,63,67,73]){
  const {g,e,drain,hits}=setup();
  assert.ok(q.runePair(q.runeCatalog[id-1],'擴'));
  g.runes={mode:'runeField',id,ids:new Set(['a']),p:'擴',count:0,units:[]};
  g.stats.ext={upper:{vigor:true},renewalDoubleAttack:true};
  const group=[65,7,64,12,13,14,15,16,17].map(dx=>({...e,x:e.x+dx}));
  g.walk.lineClear=(_x,_y,x)=>x!==group[1].x;
  g.enemiesInRadius=()=>[e,group[2],...group];
  const hit=id===26?{src:'bolt',survivorFistRatio:1}:{src:g.basicAttack};
  assert.equal(q.runeHit(g,e,hit,1000),850);
  drain();
  assert.deepEqual(hits.map(x=>x.t.x),group.slice(2,8).map(t=>t.x));
  assert.ok(hits.every(x=>x.d===425&&x.h.runeEcho));
  for(const h of [{...hit,survivorSecondary:true},{...hit,part:'追擊'},hits[0].h])
   assert.equal(q.runeHit(g,e,h,1000),1000);
  drain();assert.equal(hits.length,6);
 }
});

test('批量工匠石只扣整份符文砂，不改動角色符文，拒絕不足和溢位',()=>{
 const w={raidMaterials:{980201:37,980203:4},customRunes:{c:{threshold:4}}};
 for(const n of [1,2,3]){
  const x=q.runeCraft(w,'c',null,'buy',Math.random,n);
  assert.equal(x.raidMaterials[980201],37-n*10);
  assert.equal(x.raidMaterials[980203],4+n);
  assert.equal(x.customRunes,w.customRunes);
 }
 for(const n of [-1,0,1.5,4,NaN,Infinity,'2'])assert.throws(()=>q.runeCraft(w,'c',null,'buy',Math.random,n));
 assert.throws(()=>q.runeCraft({raidMaterials:{980201:10,980203:Number.MAX_SAFE_INTEGER}},'c',null,'buy'));
 assert.equal(w.raidMaterials[980201],37);
});

test('四欄自動洗孔達標即停，僅最後一次結果調整輔助',()=>{
 for(const slot of ['one','two','defense','aura']){
  const wallet={raidMaterials:{980203:4,980201:9}};
  const plan={holes:{one:3,two:3,defense:3,aura:3},one:{core:15,pair:'咒暴'}};
  const batch=(target,rolls)=>q.runeCraft(wallet,'c',plan,slot,()=>{assert.ok(rolls.length);return rolls.shift()},1,target);
  assert.equal(batch(3,[]),wallet);
  assert.equal(batch(2,[]),wallet);
  for(const target of [0,1,2.5,7,NaN])assert.throws(()=>batch(target,[]),/目標孔數/);
  for(const [target,draws,end,left] of [[5,[0,.6,.99],6,1],[5,[.91],5,3],[6,[.95,.8,.7,0],1,0],[6,[0,0,0,.99],6,0]]){
   const result=batch(target,draws),v=result.customRunes.c;
   assert.equal(draws.length,0);
   assert.equal(v.holes[slot],end);
   assert.equal(result.raidMaterials[980203],left);
   assert.equal(result.raidMaterials[980201],9);
   assert.equal(v.one.pair,slot==='one'&&end===1?'咒':'咒暴');
   for(const other of Object.keys(plan.holes))if(other!==slot)assert.equal(v.holes[other],3);
  }
  assert.equal(wallet.raidMaterials[980203],4);
  assert.throws(()=>q.runeCraft({},'c',plan,slot,()=>0,1,6),/工匠石不足/);
 }
});

// Direct damage is fixed at 100. Only damage delivered through the scheduled
// settlement path counts. Exercise both an isolated target and a crowd.
for(const row of q.runeCatalog.filter(row=>row.pattern)){
 test('核心 '+row.id+' '+row.skill+' / '+row.pattern,()=>{
  const {g,e,hits,drain}=setup();
  const r=g.runes={mode:'runeField',id:row.id,ids:new Set(['a']),p:'',count:0,last:-Infinity,units:[]};
  const others=Array.from({length:5},(_,i)=>({...e,x:10+i*6}));
  let enemies=[e];
  g.enemiesInRadius=(x,y,d)=>enemies.filter(t=>Math.hypot(t.x-x,t.y-y)<=d);
  const cast=(expected,total=1,repeat=false)=>{
   hits.length=0;
   const c={primary:e,total,center:e,radius:96};
   const orb=row.pattern==='淵球';
   for(let i=0;i<total;i++){
    const h={src:'a',runeCast:c,runeIndex:i,runeOrb:orb,survivorSecondary:orb};
    q.runeHit(g,e,h,100);
    if(repeat)q.runeHit(g,e,h,100);
   }
   drain();
   assert.deepEqual(hits.map(x=>x.d).sort((a,b)=>a-b),expected.slice().sort((a,b)=>a-b));
   for(const {h,t,d} of hits){
    assert.ok(h.runeEcho&&h.final&&enemies.includes(t));
    assert.equal(q.runeHit(g,t,h,d),d);
   }
   drain();assert.equal(hits.length,expected.length);
  };
  switch(row.pattern){
   case '墓陣':cast([80,80,80],10,true);cast([],2);break;
   case '淵球':cast([],4);cast([70,70],5,true);break;
   default:{
    const [lead,shape,impact]=row.pattern;
    const singles={
     裂:[[35,35]],移:[[40,30]],咬:[[35],[35,35]],返:[[65]],凍:[[35],[75],[35]],
     震:[[50]],跳:[[20,20,20]],拍:[[35],[35],[80]],蓄:[[25],[25],[25,25,25,25]],
     魂:[[35],[35,30]],獵:[[45,45]],唱:[[35],[35,15]],擺:[[40,30]],鎖:[[30],[75]],
     射:[[25,25,25]],影:[[35,35]],爆:[[60]],星:[[25],[25,25],[25,25,25]],
     夜:[[35],[35,40]],護:[[70]],印:[[],[95],[]],連:[[30]],火:[[45]],聯:[[30]],耗:[[35],[35,35]]
    };
    if(lead==='波')cast([40,40,40,40],10,true);
    else for(const expected of singles[lead])cast(expected,3,true);
    e.x=64;
    for(let x=-32;x<=160;x+=16)for(let y=-96;y<=96;y+=32)
     if(x!==64||y)enemies.push({...e,x,y,runeNext:1,runeBlink:1,runeGuard:{until:10,left:3}});
    hits.length=0;
    const c={primary:e,total:1,center:e,radius:96};
    q.runeHit(g,e,{src:'a',runeCast:c,runeIndex:0},100);drain();
    const side=hits.filter(x=>x.t!==e);
    assert.ok(side.length>0,shape);
    assert.ok(side.every(x=>x.h.runeEcho&&x.h.final));
    assert.ok(new Set(side.map(x=>x.t)).size<=6);
    if(impact==='折'||impact==='奏')assert.equal(side.length,2*new Set(side.map(x=>x.t)).size);
   }
  }
 });
}

test('四個防禦核心不裝輔助時的基準值、機率邊界、分期與到期',()=>{
 const make=core=>{
  const {g}=setup();q.runeEquip(g,hero,{defense:{core,pair:''}});
  assert.equal(g.runeDefense.core,core);return g;
 };
 const a=make('盾');
 assert.equal(q.runeAvoid(a,'roll',()=>.25),false);
 assert.ok(q.runeAvoid(a,'roll',()=>.24999));
 assert.equal(a.runeDefense.shield,40);
 for(let i=0;i<8;i++)q.runeAvoid(a,'block');
 assert.equal(q.runeMitigate(a,300,true,false),100);
 assert.equal(q.runeMitigate(a,300,true,false),300);
 const b=make('幻');
 assert.equal(q.runeAvoid(b,'roll',()=>.15),false);
 assert.ok(q.runeAvoid(b,'roll',()=>.14999));
 b.time=2.99;assert.equal(q.runeMitigate(b,100,true,false),60);
 assert.equal(q.runeMitigate(b,100,true,false),100);
 q.runeAvoid(b,'dodge');b.time=6;
 assert.equal(q.runeMitigate(b,100,true,false),100);
 for(const [core,edge,amount,paid,seconds,debt] of [['血',500,700,620,4,60],['壁',200,600,400,3,200]]){
  const g=make(core);
  assert.equal(q.runeMitigate(g,edge,true,false),edge);
  assert.equal(g.runeDefense.debt.size,0);
  g.hp-=q.runeMitigate(g,amount,true,false);
  assert.equal(g.hp,1000-paid);
  assert.equal(g.runeDefense.debt.size,seconds*2);
  for(g.time=.5;g.time<=seconds;g.time+=.5)q.runeDefenseTick(g);
  q.runeDefenseTick(g);assert.equal(g.hp,1000-paid-debt);
  assert.equal(g.runeDefense.debt.size,0);
 }
});

// [core, casts, pulses per cast, damage per echo, echo count]. Check the
// settled hits, including summons and delayed volleys, without supports.
for(const [id,casts,total,amount,count=1] of [
 [29,1,1,35,2],[34,1,1,25,3],[36,1,2,50],[43,1,1,20,2],[45,1,1,40],[48,1,1,50,4],
 [63,7,1,100],[65,1,1,50],[74,1,1,40],[80,1,1,50],[82,3,1,80],[83,3,1,80],
 [107,1,1,5,10],[118,3,1,50],[122,1,4,100],[133,1,1,150],
 ...[31,59,70,91,102,115,116,137,139].map(id=>[id,1,id===139?3:id===31?2:1,150]),
 [2,3,1,60],[3,5,1,100,2],[4,1,5,100,2],[6,6,1,100,3],[9,1,1,35],
 [10,1,4,100],[11,2,1,100],[12,3,1,100],[14,2,1,50],[15,1,1,35],
 [16,1,2,20,4],[17,3,1,70],[18,2,1,40],[19,14,1,100,3],[20,1,1,30],
 [21,1,1,12,6],[22,1,7,100],[23,1,5,200],[24,2,1,45],[27,2,1,50],
 [30,2,1,40],[32,4,1,100],[33,2,1,40,3],[37,1,1,30],[38,3,1,20,8],
 [39,3,1,25,4],[40,3,1,50],[41,1,4,100,2],[42,16,1,100,4],[44,3,1,100,3],
 [46,2,1,25,3],[47,1,4,40],[49,2,1,100],[50,1,2,50,2],[51,3,1,80],
 [54,3,1,50,3],[55,3,1,100],[56,2,1,25],[57,1,1,15],[58,1,1,8,9],
 [60,3,1,50],[61,1,1,100],[62,5,1,100,2],[64,1,5,150],[68,2,3,100],
 [69,2,1,100],[71,2,3,50],[72,1,5,100,4],[75,4,1,20,8],[76,2,1,50],
 [77,2,1,50],[78,1,1,100,3],[79,2,1,50],[81,6,1,100,2],[84,1,1,15,3],
 [85,5,1,100,3],[86,3,1,100],[87,2,1,40],[88,1,1,25,2],[89,1,1,15],
 [90,4,1,40],[92,3,1,100,6],[93,1,1,20,2],[95,1,1,100],[97,1,1,35],
 [98,1,1,30],[99,1,6,100],[100,1,6,50,2],[101,3,1,30,2],[103,3,1,70],
 [104,2,1,50],[105,3,1,80],[106,7,1,100,3],[109,2,1,50],[110,2,1,20,4],
 [111,3,1,25,4],[112,1,1,100],[113,2,1,25,3],[117,2,1,30,3],[119,2,1,100],
 [120,1,1,40],[121,1,1,20,3],[124,3,1,20,6],[125,2,1,45],[126,2,1,25,4],
 [127,1,1,35],[128,1,1,40],[129,5,1,100,3],[130,1,1,25,2],[132,1,4,50,4],
 [134,2,1,100],[135,1,1,20,3],[136,2,1,15,3],[138,2,1,25,3],[140,1,1,30]
]){
 test('原有核心 '+id+' '+q.runeCatalog[id-1].name,()=>{
  const {g,e,hits,drain}=setup();
  g.enemiesInRadius=()=>[e];g.priorityEnemies=()=>[e];
  g.runes={mode:'runeField',id,ids:new Set(['a']),p:'',count:0,last:-Infinity,units:[]};
  if(id===29)g.stacks={bolt:3};
  if(id===65){e.newPoison='toxin';g.loadout.survivorConsumables={poison:'toxin'}}
  if(id===80)e.stunUntil=1;
  if(id===107)g.stacks={SKE_SEVENTH_KICK:1};
  if(id===133)g.runes.cats=3;
  for(let i=0;i<casts;i++){
   const c={primary:e,total,center:e,radius:96};
   for(let j=0;j<total;j++){
    const direct=q.runeHit(g,e,{src:'a',runeCast:c,runeIndex:j},100);
    // The aimed ray settles as the direct hit. Only the other seven are echoes.
    if([31,59,70,91,102,115,116,137,139].includes(id))assert.equal(direct,j===total-1?75:100);
   }
   drain();
   if(i+1<casts)assert.equal(hits.length,0);
  }
  assert.deepEqual(hits.map(x=>x.d),Array(count).fill(amount));
  assert.ok(hits.every(x=>x.t===e&&x.h.runeEcho));
 });
}

for(const id of [1,5,8,25,26,28,53,67,94,96,108,123,131]){
 test('條件核心 '+id+' '+q.runeCatalog[id-1].name,()=>{
  const {g,e,hits,drain}=setup();
  const r=g.runes={mode:'runeField',id,ids:new Set(['a','b']),p:'',count:0,last:-Infinity,units:[]};
  const fire=(h={},acc)=>q.runeHit(g,e,{src:'a',...h},100,acc);
  const times=(n,fn)=>{for(let i=0;i<n;i++)fn()};
  const check=(...values)=>{drain();assert.deepEqual(hits.map(x=>x.d),values)};
  switch(id){
   case 1:fire();check(700);assert.equal(hits[0].h.src,'b');break;
   case 5:
    g.stats.ext.upper={vigor:1};
    times(4,()=>q.runeBloodShadow(g,e,true));q.runeBloodShadow(g,e,false);
    fire({src:'atk'});check();q.runeBloodShadow(g,e,true);fire({src:'atk'});check(40);break;
   case 8:times(9,()=>fire({survivorSecondary:true}));check(100,100,100,100);break;
   case 26:times(4,()=>fire({survivorFistRatio:1}));check(35,35,35);break;
   case 28:
    times(3,()=>{r.integration=true;fire({survivorElementalBoltKey:'fire'})});
    check(100,100,100,100);break;
   case 67:
    g.stats.ext.renewalDoubleAttack=true;
    times(3,()=>fire({src:'atk'},{profile:{hits:2},chain:false}));check(100);break;
   case 25:case 94:case 123:{
    const c={weapon:{id:'a'},hosts:[e],radius:96};
    times(5,()=>assert.ok(q.runeTargets(g,c,[],1).includes(e)));
    if(id===25)assert.equal(q.runeTargets(g,c,[],1).length,0);
    break;
   }
   case 53:case 131:
    g.hp=100;times(3,()=>q.runeHeal(g,id,100));
    g.hp=id===53?500:700;q.runeTick(g);assert.equal(r.heal,50);
    g.hp--;const before=g.hp;q.runeTick(g);q.runeTick(g);assert.equal(g.hp,before+50);break;
   case 96:times(3,()=>fire());check();fire();check(33,33,34);break;
   case 108:fire();assert.equal(e.survivorAnkleUntil,.3);break;
  }
 });
}

test('雙六孔同技：自動施放的裂甲楔只讀觸發串，正常施放只讀自己那串',()=>{
 for(const linkedBreak of [true,false])for(const swap of [true,false]){
  const {g,e,drain,hits}=setup();
  const a={core:31,pair:'觸暴率殊取'+(linkedBreak?'破':'盲'),triggerId:'b'};
  const b={core:32,pair:'暴率殊取盲'+(linkedBreak?'暈':'破')};
  q.runeEquip(g,{...hero,learned:{a:5,b:4}},{holes:{one:6,two:6},one:swap?b:a,two:swap?a:b});
  assert.ok(g.runes.second);
  q.runeDirect(g,e,{src:'a',survivorAttackKind:'weapon'},100,true);
  drain();
  const linked=hits[0].h;
  assert.equal(linked.runeLink.p.includes('破'),linkedBreak);
  for(const [h,breaks] of [[linked,linkedBreak],[{src:'b'},!linkedBreak]]){
   e.runeGuard={until:g.time+1,left:3,dx:-1,dy:0};
   assert.equal(q.runeGuard(g,e,h,100),breaks?80:50);
   assert.equal(e.runeGuard.left,breaks?0:2);
  }
 }
});

test('雙六孔聖痕與釋放分別記錄敵人與封印時間，雙欄交錯命中不漏追擊',()=>{
 const seals=q.runeCatalog.filter(x=>x.pattern?.startsWith('印'));assert.equal(seals.length,5);
 for(const row of seals){
  const {g,e,hits,drain}=setup();
  const state=(id,key)=>({id,ids:new Set([key]),mode:'runeField',p:'封殺取撲凍盲',count:0,last:-Infinity,units:[]});
  const a=g.runes=state(row.id,'a'),b=a.second=state(row.id===202?203:202,'b');
  for(const r of [a,b])assert.ok(q.runePair(q.runeCatalog[r.id-1],r.p));
  for(const [at,src] of [[0,'a'],[.2,'b'],[1,'a'],[2.5,'b']]){
   g.time=at;q.runeHit(g,e,{src,survivorAttackKind:'magic'},100);drain();
  }
  const amounts=src=>hits.filter(x=>x.h.src===src&&x.t===e).map(x=>x.d).sort((a,b)=>a-b);
  assert.deepEqual(amounts('a'),[30,95],row.skill);
  assert.deepEqual(amounts('b'),[30,30,30,95],row.skill);
 }
});

// Compare slot order at the settlement boundary, with deterministic attacks.
// The full client suite separately checks real loadouts, cast gates and timers.
test('同職業雙六孔：逐組比對單欄、待機、交錯換位及迅捷開關',()=>{
 const supports=(row,i)=>{
  const p=q.runePresets(row)[2+i]?.[1];
  if(p)return p;
  let pair=row.suggest[i];
  for(const k of row.allow)if(k!=='觸'&&q.runePair(row,pair+k))pair+=k;
  return pair;
 };
 const run=(a,b,swap,both,haste=false)=>{
  const {g,e,hits,drain}=setup();
  if(haste)q.runeAuraAttach(g,{core:'迅',pair:'賦'},'runeField');
  assert.equal(q.runeActionSpeed(g),haste?1.1875:1);
  const make=(row,id,i)=>{
   const p=supports(row,i);
   assert.ok(p.length===6&&q.runePair(row,p),row.id+' '+p);
   return {id:row.id,ids:new Set([id]),p,count:0,last:-Infinity,units:[],mode:'runeField'};
  };
  const left=make(a,'a',0),right=b&&make(b,'b',1);
  g.runes=swap?right:left;
  if(right)g.runes.second=swap?left:right;
  const amounts=[];
  const strike=(row,src)=>{
   if([13,53,114,131].includes(row.id)){
    g.hp=400;q.runeHeal(g,row.id,100);amounts.push(g.hp);return;
   }
   const basic=row.tags.includes('普攻');
   const h={src:basic?'atk':src,survivorAttackKind:row.tags.includes('法術')?'magic':'weapon',
    runeCast:{primary:e,total:1,center:e,radius:96}};
   g.stats.ext.upper={vigor:1};g.stats.ext.renewalDoubleAttack=true;
   if(row.id===26)h.survivorFistRatio=1;
   const direct=q.runeDirect(g,e,h,1000,false,()=>.1);
   amounts.push(q.runeHit(g,e,h,direct.value,{profile:{hits:2}}));
  };
  for(let i=0;i<3;i++){
   strike(a,'a');if(both)strike(b,'b');g.time+=.1;
  }
  drain();
  return [amounts,hits.map(x=>[x.h.src,x.d,x.t===e]),left.count,right?.count??0];
 };
 const groups=new Map(),coverage=new Set();
 for(const a of q.runeCatalog){
  const solo=run(a,null,false,false);
  for(const b of q.runeCatalog){
   if(a.job!==b.job||q.runeOverlap(a,b))continue;
   const key=a.id+' / '+b.id;
   assert.deepEqual(run(a,b,false,false),solo,'待機 '+key);
   const dual=run(a,b,false,true);
   assert.deepEqual(run(a,b,true,true),dual,'交換 '+key);
   // Hold the cast timeline fixed. Haste may change scheduling, never per-hit damage.
   assert.deepEqual(run(a,b,false,true,true),dual,'迅捷 '+key);
   coverage.add(a.id);groups.set(a.job,(groups.get(a.job)??0)+1);
  }
 }
 assert.equal(coverage.size,q.runeCatalog.length);
 assert.equal(groups.size,21);
 console.log('DUAL_PRESETS',JSON.stringify(Object.fromEntries(groups)));
});

test('自創核心只對自己本體與追擊結算一次，普攻及其他串不借用倍率',()=>{
 const {g,e,hits,drain}=setup();
 const hit={src:'a'},raw=10000;
 assert.equal(q.runeCoreDamage(g,hit,raw),raw);
 assert.equal(Object.keys(q.runeCoreRates).length,369);
 for(const row of q.runeCatalog){
  const rates=q.runeCoreRates[row.id];
  if(!row.tags.includes('傷害')||row.tags.includes('普攻')){
   assert.equal(rates,undefined);continue;
  }
  assert.equal(rates.length,row.allow.includes('咒')?2:1);
  assert.ok(rates.every(v=>Number.isFinite(v)&&v>0));
  const r=g.runes={mode:'runeField',id:row.id,p:'',ids:new Set(['a'])};
  assert.equal(q.runeCoreDamage(g,hit,raw),Math.round(raw*rates[0]));
  if(rates.length===2){
   r.p='咒暴';
   assert.equal(q.runeCoreDamage(g,hit,raw),Math.round(raw*rates[1]));
  }
 }
 const first=g.runes={mode:'runeField',id:31,p:'',ids:new Set(['a'])};
 const second=first.second={mode:first.mode,id:32,p:'',ids:new Set(['b'])};
 const link=first.link={id:0,ids:new Set(['b']),p:''};
 for(const h of [{src:'atk'},{src:'b',runeLink:link},{...hit,survivorEquipmentProc:true},{...hit,survivorFireExtra:true}])
  assert.equal(q.runeCoreDamage(g,h,raw),raw);
 q.runeRepeat(g,second,e,'b',raw);
 q.runeRepeat(g,link,e,'b',raw);
 drain();
 assert.equal(hits.length,2);
 assert.equal(q.runeCoreDamage(g,hits[0].h,hits[0].d),Math.round(raw*q.runeCoreRates[32][0]));
 assert.equal(q.runeCoreDamage(g,hits[1].h,hits[1].d),raw);
 first.mode='worldB';
 assert.equal(q.runeCoreDamage(g,hit,raw),raw);
});

test('九種普攻核心可用一孔暴擊時施放，三次未暴擊保底、輪替、間隔及排除追擊',()=>{
 for(const id of [5,8,26,28,35,52,63,67,73]){
  const {g,e,hits,drain}=setup();
  const row=q.runeCatalog[id-1];
  assert.ok(q.runePair(row,'觸'));
  const links=['c','d'].map(skill=>({mode:'runeField',id:0,skill,rank:1,p:'',ids:new Set([skill])}));
  g.stats.ext.upper={vigor:1};g.stats.ext.renewalDoubleAttack=1;
  g.runes={mode:'runeField',id,ids:new Set(['a']),p:'觸',links,link:links[0],count:0,units:[]};
  const strike=(crit=false,extra={})=>q.runeHit(g,e,{src:'atk',survivorFistRatio:id===26?1:0,survivorCritical:crit,...extra},100);
  const linked=()=>hits.filter(x=>x.h.runeLink).map(x=>x.h.src);
  strike();strike();strike(true,{runeEcho:true});strike(true,{survivorSecondary:true});drain();
  assert.deepEqual(linked(),[]);
  strike();drain();assert.deepEqual(linked(),['c']);
  strike(true);drain();assert.deepEqual(linked(),['c']);
  g.time=1;strike();strike(true);drain();assert.deepEqual(linked(),['c','d']);
  g.time=2;strike();strike();drain();assert.deepEqual(linked(),['c','d']);
  strike();drain();assert.deepEqual(linked(),['c','d','c']);
 }
});

test('逐格覆蓋每個核心與相容輔助，包含法暴前置和指定技能孔',()=>{
 const configs=balanceConfigs(q,null);
 const keys=new Set();
 for(const row of q.runeCatalog){
  const pairs=configs(row);
  assert.ok(pairs.every(p=>q.runePair(row,p)));
  const six=pairs.filter(p=>p.length===6);
  for(const key of row.allow){
   assert.ok(six.some(p=>p.includes(key)),row.id+" "+key);
   keys.add(key);
  }
 }
 assert.equal(keys.size,112);
 for(const k of '伏撕鏡')assert.ok(keys.has(k));
});
test('重製 240 核心各有完整且不同的追擊、選敵、旁敵效果組合',()=>{
 const rows=q.runeCatalog.filter(r=>r.id>140&&![252,255].includes(r.id));
 assert.equal(rows.length,240);
 assert.equal(new Set(q.runeCatalog.map(r=>r.name)).size,382);
 assert.equal(new Set(rows.map(r=>r.pattern)).size,240);
 assert.equal(new Set(rows.map(r=>r.description)).size,240);
 for(const r of rows){
  assert.equal(r.pattern.length,3);
  assert.ok(!r.description.includes('undefined'));
 }
});

test('十三種旁敵效果的數值、格擋、位移、轉移與觸發間隔',()=>{
 for(const impact of '聚逐裂釘凝折牽推絆引汲震奏'){
  const {g,e,hits,drain}=setup();
  const r=g.runes={mode:'runeField',id:141,ids:new Set(['a']),p:'',count:1,last:0,units:[]};
  e.x=32;
  const t={...e,x:80,runeNext:1,runeBlink:2,runeGuard:{left:3,until:8}};
  const spare={...e,x:104};
  let enemies=[e,t];
  g.priorityEnemies=()=>[spare];
  g.enemiesInRadius=(x,y,d)=>enemies.filter(t=>Math.hypot(t.x-x,t.y-y)<=d);
  if(impact==='引')enemies.push(spare);
  const run=()=>q.runePatternSides(g,r,e,'a',200,'圈',impact,g.player,'裂');
  run();
  if(impact==='震')enemies.push(spare);
  if(impact==='逐')t.dead=true;
  if(impact==='奏')g.schedule(.08,()=>{t.dead=true});
  drain();
  if(impact==='汲'){
   assert.equal(r.soulFragment,true);
   enemies=[e,spare];run();drain();assert.equal(r.soulFragment,false);
  }
  const ordinary=hits.filter(x=>x.t===t),other=hits.filter(x=>x.t===spare);
  assert.deepEqual(ordinary.map(x=>x.d),({逐:[],奏:[40],折:[35,35]})[impact]??[70],impact);
  assert.deepEqual(other.map(x=>x.d),({引:[40],逐:[70],汲:[60],震:[80],奏:[30]})[impact]??[],impact);
  if(impact==='折')assert.ok(ordinary[1].h.runeReturn);
  if(impact==='裂')assert.equal(t.runeGuard.left,2);
  if(impact==='凝')assert.equal(t.upperFreezingUntil,.6);
  if(impact==='絆'||impact==='釘'){
   run();drain();
   assert.equal(t.runeNext,impact==='絆'?1.35:1);
   assert.equal(t.runeBlink,impact==='釘'?2.25:2);
  }
  assert.equal(t.x,({聚:64,牽:48,推:96})[impact]??80,impact);
 }
});

test('連攜只吃另一欄的近期出手，轉敵及走位依各自條件結算',()=>{
 for(const lead of '唱聯連移鎖星凍印射'){
  const {g,e,hits,drain}=setup();
  const row=q.runeCatalog.find(x=>x.pattern?.[0]===lead);
  const r=g.runes={mode:'runeField',id:row.id,ids:new Set(['a']),p:'',count:0,last:-Infinity,units:[]};
  r.second={mode:r.mode,id:1,ids:new Set(['b']),p:'',last:-Infinity};
  g.enemiesInRadius=()=>[];
  const cast=t=>{
   hits.length=0;
   q.runeHit(g,t,{src:'a',runeCast:{primary:t,total:1},runeIndex:0},100);
   drain();
   return hits.map(x=>x.d);
  };
  cast(e);g.time=1;r.second.last=.5;g.player.x=96;
  assert.deepEqual(cast(e),{唱:[35,30],聯:[30,30,30],連:[90],移:[40,45],鎖:[75],星:[25,25],凍:[75],印:[95],射:[75]}[lead],lead);
  assert.deepEqual(cast({...e}),{唱:[35,15],聯:[30],連:[30],移:[40,30],鎖:[30],星:[25],凍:[35],印:[],射:[75]}[lead],lead);
 }
});

test("preferred self-area rune changes hunt distance with skill, radius and zone",()=>{
 const knife={target:"Self",area:2};
 const prefer=vm.runInNewContext(src+"\n;runePreferred",{
  archClimaxArea:vm.runInNewContext("("+upperText.match(/function archClimaxArea[\s\S]*?\n\}/)[0]+")"),
  survivorRenewal:{knife,throw:{target:"Attack",area:3}},
  survivorRenewalValue:v=>v,survivorBaseSkillRank:()=>10,survivorAreaScale:g=>g.scale,
  survivorAttackCard:()=>true
 });
 for(const mode of ["runeField","runeVault","customDummy"]){
  const r={mode,id:182,threshold:2,ids:new Set(["throw"]),second:{id:187,ids:new Set(["knife"])}};
  const g={runes:r,time:0,scale:1.4,weapons:[{id:"throw"},{id:"knife"}],
   priorityEnemies:()=>[{hp:1}]};
  if(mode==="customDummy")g.trainingDamage={custom:true};
  else g.script={survivorRaid:{custom:true,routeId:mode},survivorExpedition:{customRaid:true,runeZone:mode}};
  assert.ok(prefer(g).first.has("knife"));
  if(mode==="customDummy"){assert.equal(r.huntReach,undefined);continue}
  assert.equal(r.huntReach,81.6);
  g.scale=.7;g.time+=.2;
  prefer(g);
  assert.equal(r.huntReach,36.8);
  for(const [key,cells] of [["AG_DESTRUCTIVE_HURRICANE",9],["AG_CRYSTAL_IMPACT",7]]){
   knife.key=key;g.stats={ext:{upper:{climax:5}}};g.time+=.2;
   prefer(g);
   assert.equal(r.huntReach,Math.min(200,cells*32*g.scale-8));
  }
  delete knife.key;
  g.time+=.2;g.priorityEnemies=()=>[{hp:1},{hp:1}];
  assert.ok(prefer(g).first.has("throw"));
  assert.equal(r.huntReach,undefined);
 }
});

test('核心共鳴及職業連段預設開啟，保留各職業分別關閉的選擇',()=>{
 const a={upperJob:'shadow_cross'},b={upperJob:'arch_mage'};
 const flags=(raw,c=a)=>{const plan=q.runeJobPlan(raw,c);return [plan.resonance,plan.style]};
 for(const raw of [undefined,{}, {holes:{one:3},threshold:0}])assert.deepEqual(flags(raw),[true,true]);
 assert.deepEqual(flags({resonance:false}),[false,true]);
 assert.deepEqual(flags({style:false}),[true,false]);
 const saved=q.runeRemember(null,a,q.runePlan({style:false,resonance:false}));
 assert.deepEqual(flags(saved,b),[true,true]);
 const changed=q.runeRemember(saved,b,q.runeJobPlan(saved,b),a);
 assert.deepEqual(flags(JSON.parse(JSON.stringify(changed))),[false,false]);
});

test('職業連段與共鳴須同時啟用，模式錯置不生效，裝備追擊限制獨立生效',()=>{
 const {g}=setup();
 for(const style of [true,false])for(const resonance of [true,false]){
  const plan=q.runeSnapshot(q.runePlan({style,resonance}));
  assert.equal(plan.style,style);assert.equal(plan.resonance,resonance);
  g.runes={mode:'runeField',id:29,styleOn:style,resonanceEnabled:resonance};
  assert.equal(q.liftArrow(g),style&&resonance?.175:.35);
  assert.equal(q.liftBlocked(g,{runeLink:{}}),true);
  assert.equal(q.liftBlocked(g,{}),false);
  g.runes.mode='worldB';
  assert.equal(q.liftArrow(g),.35);
  assert.equal(q.liftBlocked(g,{runeLink:{}}),false);
 }
});

test('職業連段開啟時，各種血量輔助仍按原條件判定',()=>{
 const {g,e,r}=encounter(113);
 Object.assign(r,{styleOn:true,resonanceEnabled:true,second:{id:155,p:'',mode:r.mode,ids:new Set(['b'])}});
 for(const [key,hp,target,expected] of [['盛',1000,900,125],['盛',999,900,100],['危',300,900,160],['危',301,900,100],['先',500,1000,150],['先',500,999,100],['決',500,300,140],['決',500,301,100],['',300,1000,100]]){
  r.p=key;g.hp=hp;e.hp=target;
  assert.equal(q.moveStyle(g),'113,155');
  assert.equal(q.runeVitalDamage(g,e,key,100),expected);
 }
 assert.equal(q.runePair(q.runeCatalog[112],'危先'),false);
 g.towerRun={world:true,worldB:true};delete g.script;
 r.mode=r.second.mode='worldB';e.hp=200;
 assert.equal(q.moveStyle(g),'113,155');
 assert.equal(q.runeVitalDamage(g,e,'決',100),100);
});
test('背水及生命保留可以搭配鏡影合刃，維持原有血量上限與低血條件',()=>{
 for(const [core,pair] of [['赤',''],['怒','傲']])for(const reversed of [true,false]){
  const {g,e,r}=encounter(197,'危');
  Object.assign(r,{second:{id:200,p:'鏡',mode:r.mode,ids:new Set(['b'])}});
  if(reversed){const b=r.second;delete r.second;b.second=r;g.runes=b}
  Object.assign(g.runes,{styleOn:true,resonanceEnabled:true});
  assert.equal(q.moveStyle(g),'197,200');
  q.runeAuraAttach(g,{core,pair},r.mode);
  assert.ok(q.runeHpCap(g)<1000&&q.runeHpCap(g)>0);
  assert.equal(g.hp,q.runeHpCap(g));
  assert.ok(q.shadowStyle(g));
  assert.equal(q.moveStyle(g),'197,200');
  assert.equal(q.runeVitalDamage(g,e,'危',100),core==='赤'||g.hp<=300?160:100);
  assert.equal(q.runeVitalDamage(g,e,'盛',100),100);
  g.runes.styleOn=false;
  assert.equal(q.moveStyle(g),undefined);
  assert.equal(q.runeVitalDamage(g,e,'危',100),core==='赤'||g.hp<=300?160:100);
 }
});

test('自創連段尊重選招、引燃與手動順位，直接命中才蓄積共鳴',()=>{
 const {g,e}=setup();
 g.trainingDamage={custom:true};
 delete g.script;
 g.enemies=[];g.priorityEnemies=()=>[e];
 g.survivorCanHit=()=>true;
 g.weapons=[{id:"ro_soa_talisman_of_white_tiger"},{id:"ro_em_lightning_land"},{id:"ro_em_terra_drive"}];
 const state=id=>({id,mode:"customDummy",p:id===200?"鏡":"",ids:new Set(["core"+id])});
 for(const key of Object.keys(q.styleTiming)){
  const [raw,gear,fire]=key.split("/"),ids=raw.split(",").map(Number);
  g.stats.ext.renewalLoadout={dualWield:gear==="dual",weaponType:gear};
  g.loadout.survivorSupportRanks={ro_shc_venomignition:+fire||0};
  const r=g.runes=state(ids[0]);
  if(ids[1])r.second=state(ids[1]);
  r.styleOn=r.resonanceEnabled=true;
  assert.equal(q.moveStyle(g),key);
  if(["111,112","27,164","117,119","64,66","66,250"].includes(raw))assert.ok(q.resonanceProfile(g),key);
  for(const id of ids){
   const src="core"+id;
   assert.equal(q.resonanceOwner(g,{src})?.id,raw==="117,119"&&id===119?undefined:id);
   for(const flag of ["final","runeEcho","runeLink","survivorEquipmentProc","survivorFireExtra","survivorSecondary","fourClone"])
    assert.equal(q.resonanceOwner(g,{src,[flag]:true}),undefined);
  }
  g.loadout.survivorSupportRanks.ro_shc_venomignition=fire==="1"?0:1;
  assert.equal(q.moveStyle(g),gear==="Katar"&&raw==="61,250"?key.slice(0,-1)+(fire==="1"?0:1):key);
  if(!r.second)continue;
  g.loadout.survivorCastRules={};
  r.threshold=0;
  assert.equal(q.runePreferred(g),undefined);
  if(raw==="197,200")assert.equal(r.shadowFocus,e);
  for(const n of [1,2]){
   g.time+=1;r.threshold=n;
   assert.ok(q.runePreferred(g));assert.equal(r.prefer.id,ids[n-1],key);
  }
  g.loadout.survivorCastRules={basic:{priority:1}};
  assert.equal(q.runePreferred(g),undefined);
 }
});
