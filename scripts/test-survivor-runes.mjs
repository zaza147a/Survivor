import {test} from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import fs from 'node:fs';

let wallet={};
const src=['custom-gauntlet','rune-data','rune-defense','rune-auras','runes','rune-zones'].map(name=>
 fs.readFileSync(new URL('./survivor-'+name+'.js',import.meta.url),'utf8')).join('\n');
const no=()=>false;
const q=vm.runInNewContext(src+'\n;({runeAuraConfig,runeAura,runeAuras,runeAuraMods,runeHpCap,runeAuraTick,runeAuraIncoming,runeDirect,runeSpellChance,runePlan,runeRollHoles,runeCraft,runePreferred,runeCatalog,runePair,runeEquip,runeSupports,runeInitialRate,runeHit,runeDefenseValid,runeMitigate,runeAvoid,runeDefenseTick,runeVitalDamage,runeKill,runeRoute,runeExchange,gauntletSettle,runeGuard,runeEnemyAction,runeTargets,runeOverlap,runeHeal,runeTick,runeRoll,runeSpawn})',{
 renewalCanonicalElement:x=>x,ge:()=>.2,upperActive:no,upperStacks:()=>0,survivorIndependentCooldown:()=>1,
 survivorOriginalMonster:no,survivorEnemyStatusImmune:no,survivorFusionActive:no,drMadness:()=>0,
 survivorPhysicalRanged:no,survivorRaidDamage:(_,v)=>v,Pt:()=>wallet,Yo:w=>wallet=w,
 upperNames:{test:'風鷹狩獵者'},survivorKnownRanks:()=>({a:5,b:5}),
 survivorRenewal:{a:{key:'WH_FRAGMENT_BOLT'},b:{key:'WH_HAWKBOOMERANG'}},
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
 assert.equal(q.runeCatalog.length,140);
 for(const row of q.runeCatalog){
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
test('依附近目標數調度兩套，保留冷卻及原優先順序',async()=>{
 const {renewalPriorityWeaponUpdate}=await import('./survivor-renewal-stats.mjs');
 const {g,e}=setup();
 q.runeEquip(g,hero,{one:{core:31,pair:'短'},two:{core:32,pair:'響'},threshold:3});
 let count=2;g.priorityEnemies=()=>Array(count).fill(e);
 g.loadout.survivorCastRules={basic:{priority:1},a:{priority:2},b:{priority:3}};
 const order=[];g.weapons.push({id:'atk'});
 for(const w of g.weapons)w.update=()=>order.push(w.id);
 for(const [target,first] of [[2,'b'],[3,'a'],[1,'b']]){
  count=target;order.length=0;g.time+=1;renewalPriorityWeaponUpdate(g,.03,()=>true);
  assert.equal(order[0],first);assert.equal(new Set(order).size,3);
 }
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
 assert.equal(Object.keys(q.runeAuras).length,21);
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
 assert.equal(damage({survivorAttackKind:"magic"}),10000);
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
