import {test} from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import fs from 'node:fs';

let wallet={};
const src=['custom-gauntlet','rune-data','rune-defense','rune-auras','runes','rune-zones'].map(name=>
 fs.readFileSync(new URL('./survivor-'+name+'.js',import.meta.url),'utf8')).join('\n');
const no=()=>false;
const q=vm.runInNewContext(src+'\n;({runeBloodShadow,runeMissile,runeGemCounter,runeGemDefense,runeGemRules,runeGemHit,runeGemElement,runeCull,runeSummon,runeMods,runeRollMods,runeBonus,runePreview,runeIncoming,runePace,runeAuraConfig,runeAura,runeAuras,runeAuraMods,runeHpCap,runeAuraTick,runeAuraIncoming,runeDirect,runeSpellChance,runePlan,runeRollHoles,runeCraft,runePreferred,runeCatalog,runePair,runeEquip,runeSupports,runeInitialRate,runeHit,runeDefenseValid,runeMitigate,runeAvoid,runeDefenseTick,runeVitalDamage,runeKill,runeRoute,runeExchange,gauntletSettle,runeGuard,runeEnemyAction,runeTargets,runeOverlap,runeHeal,runeTick,runeRoll,runeSpawn})',{
 renewalCanonicalElement:x=>x,ge:()=>.2,upperActive:no,upperStacks:()=>0,survivorIndependentCooldown:()=>1,
 survivorOriginalMonster:e=>e.rates,survivorOutgoingRate:(g,k,t)=>t[k],survivorEnemyStatusImmune:no,survivorFusionActive:no,drMadness:()=>0,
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
test('跨欄暴擊與受傷觸發使用原法術主擊，冷卻、逾期、反覆觸發與減傷',()=>{
 const {g,e,drain,hits}=setup();
 const r=g.runes={mode:'runeField',id:71,ids:new Set(['a']),p:'觸',units:[]};
 const other=r.second={mode:r.mode,id:72,ids:new Set(['b']),p:'反',units:[]};
 const strike=()=>q.runeDirect(g,e,{src:"a",survivorAttackKind:"weapon"},500,true);
 strike();drain();assert.equal(hits.length,0);
 q.runeGemHit(g,other,e,{src:"b",survivorAttackKind:"magic"},100,{});
 strike();strike();q.runeGemCounter(g,e,149);drain();
 assert.deepEqual(hits.map(x=>x.d),[50]);
 q.runeGemCounter(g,e,1);q.runeGemCounter(g,e,200);drain();
 assert.deepEqual(hits.map(x=>x.d),[50,60]);
 assert.ok(hits.every(x=>x.h.runeEcho&&x.h.src==="b"));
 g.time=6;strike();q.runeGemCounter(g,e,500);drain();assert.equal(hits.length,2);
 r.fortify=9;other.p="衛";other.units=[{end:7}];
 assert.equal(q.runeGemDefense(g,1000),748);g.time=7;assert.equal(q.runeGemDefense(g,1000),850);
 assert.ok(!q.runePair(q.runeCatalog[30],"觸"));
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
 assert.equal(count,45);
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
