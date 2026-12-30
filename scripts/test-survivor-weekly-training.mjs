import {test} from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import vm from "node:vm";
import {renewalAttributeRate,renewalMonsterRecord,renewalMonsterStats} from "./survivor-renewal-stats.mjs";

const read=file=>readFileSync(new URL("./survivor-"+file,import.meta.url),"utf8");
const catalog=JSON.parse(read("renewal-monsters.json")).monsters;
const mapping=JSON.parse(read("renewal-monster-map.json")).mapping;
const table=JSON.parse(read("renewal-attributes.json")).table;
const upper=JSON.parse(read("upper.json")),claw=upper.SHC_FATAL_SHADOW_CROW;
const sources=["skill-hp","renewal-skills","custom-gauntlet","rune-data","rune-auras","rune-defense",
 "runes","consumables","infinite-tower","training"].map(name=>read(name+".js")).join("\n");
const script=new vm.Script(sources);
const manual={Class:"Boss",Race:"Formless",Size:"Large",Element:"Dark",ElementLevel:3,
 Defense:479,MagicDefense:262,Res:0,Mres:0};
const weekly=(custom,worldBoss="kades",entry={})=>({worldBoss,customDummy:Number(custom),
 worldEntry:{worldMode:"hunt",worldSpeed:1,worldCrow:{},converter:"holy",meal:0,power:false,life:false,...entry}});

// Only replace the rendering, persistence and game loop. Run the actual training
// entry point, character perk lookup, rune dispatch, reductions and DPS meter.
function fixture({autoElement=true}={}){
 const hero={id:"hero",level:285,newPayonEnabled:true,upperJob:"shadow_cross"};
 const wallet={zeny:10000000,capsuleState:{bag:{power:2,life:2}},
  customPerks:{hero:{autoElement,level:95}},
  customRunes:{hero:{one:{core:66,pair:"獵"},aura:{core:"迅",pair:"傲"},defense:{core:"盾",pair:""}}}};
 const initial=structuredClone(wallet),ranks={[claw.id]:claw.max};
 const room={id:hero.id,original:hero,peak:{},info:{},speed:1};
 class Arena{
  constructor(_app,_class,_sheets,loadout){
   this.loadout=loadout;this.stats={maxHp:1000,ext:{renewalLoadout:{weaponType:"Katar"}}};
   this.mobHp=1.25;this.player={x:0,y:0};this.enemies=[];this.bosses=[];this.script={};this.time=0;
   this.weapons=[{id:claw.id,timer:0}];this.queue=[];
  }
  schedule(delay,callback){this.queue.push(callback)}
  recomputeStats(){this.loadout.applyStats(this.stats)}
  destroy(){}
  rebuildGrid(){}
  logDamage(){}
 }
 const never=()=>assert.fail("練習不可進入正式挑戰、提交成績或寫回存檔");
 const q=vm.createContext({
  structuredClone,renewalAttributeRate,renewalMonsterRecord,
  survivorMonsterCatalog:catalog,survivorMonsterMapping:mapping,survivorAttributeTable:table,
  survivorBossRaces:{Formless:"無形",DemiHuman:"人形"},survivorUpperData:upper,
  survivorSkillCatalog:{renewal:{[claw.id]:{...claw,kind:"attack",rank:claw.max}}},
  upperNames:{shadow_cross:"十字影武"},Pt:()=>wallet,st:id=>id===hero.id?hero:null,
  yg:(_c,meal)=>({weapon:{},survivorAttackRanks:ranks,applyStats:s=>{s.meal=meal?.value}}),
  Es:{},Oc:()=>({}),Qs:()=>[],Iw:class{},Is:Arena,coffeeTrainingId:"coffee_damage_test",
  d:x=>x,Xe:{kades:{name:"Kades",boss:"mvp"},orc_lord:{name:"Orc Lord",boss:"mvp"}},
  survivorUi:{preferences:{speed:1}},survivorExpeditionSettings:()=>({}),survivorRememberExpedition:never,
  spendZeny(w,cost){if(w.zeny<cost)return false;w.zeny-=cost;return true},
  Yo:never,capsuleSave:never,ge:()=>.5,
  coffeePlaceTargets(g,id,single){
   assert.equal(single,true);
   g.enemies.push({def:{id},x:42,y:0,hp:55,maxHp:55,coffeeDummy:true});
  }
 });
 script.runInContext(q);
 Object.assign(q,{survivorAttachPost:()=>{},survivorKnownRanks:()=>ranks,
  towerPool:()=>["kades","orc_lord"],towerEnter:never,towerReport:never});
 function start(target){
  q.survivorDummyStart(room,target);
  assert.deepEqual(wallet,initial);
  const g=room.game,e=g.enemies[0];
  assert.equal(g.enemies.length,1);
  assert.equal(e.coffeeDummy,true);
  return {g,e,m:q.survivorOriginalMonster(e),w:g.weapons[0]};
 }
 return {q,start,room};
}

test("世界首領木樁按週載入完整 MVP 資料，凍結 HP 並沿用世界王逐擊減傷與一秒峰值",()=>{
 const {q,start}=fixture();
 for(const id of ["kades","orc_lord"])for(const custom of [false,true]){
  const {g,e,m}=start(weekly(custom,id)),source=catalog[mapping[id]];
  assert.equal(e.def.id,id);
  assert.equal(e.def.boss,"mvp");
  assert.equal(m.Modes.Mvp,true);
  assert.deepEqual(renewalMonsterStats(m),renewalMonsterStats(source));
  for(const k of ["Id","Level","Hp","Vit","Int","Agi","Luk","Class"])assert.equal(m[k],source[k],k);
  for(const k of ["Res","Mres"])assert.equal(m[k]??0,source[k]??0,k);
  assert.equal(e.maxHp,Math.round(source.Hp*g.mobHp));
  e.hp-=123;
  assert.equal(e.hp,e.maxHp);
  assert.equal(g.trainingDamage.worldBoss,id);
  assert.equal(g.trainingDamage.custom,custom);
  assert.equal(g.towerRun.world,true);
  assert.equal(!!g.towerRun.worldB,custom);
  assert.equal(g.towerRun.boss,e);
  assert.equal(g.bosses[0],e);
  assert.equal(g.trainingDamage.peak,0);
  const live={towerRun:{world:true,worldB:custom}};
  for(const n of [0,1,10000,987654321]){
   assert.equal(q.survivorRaidDamage(e,n,g),q.survivorRaidDamage(e,n,live));
  }
  for(const [time,damage] of [[0,10001],[.9,20001],[1,30001]]){
   g.time=time;g.logDamage(claw.id,"技能",q.survivorRaidDamage(e,damage,g));
  }
  assert.ok(Math.abs(g.trainingDamage.peak-5.0002)<1e-8);
 }
});

test("MVP 搜尋支援中英文、全形編號與相似名稱，完整名稱優先",()=>{
 const {q}=fixture();
 const ids=["ng_baphomet","ill_baphomet","baphomet","orc_lord"];
 q.towerPool=()=>ids;
 for(const [n,id] of ids.entries())q.Xe[id]={name:["惡夢之巴風特","混沌巴風特","巴風特","獸人酋長"][n],boss:"mvp"};
 const rows=q.survivorDummyMvpList();
 const find=text=>Array.from(q.survivorDummyMatches(rows,text),r=>r.id);
 assert.deepEqual(find(""),ids);
 assert.deepEqual(find("巴風特"),["baphomet","ng_baphomet","ill_baphomet"]);
 for(const term of ["獸人","orc LORD","orc_lord","＃１１９０"])assert.deepEqual(find(term),["orc_lord"]);
 assert.deepEqual(find("幽靈波利"),[]);
 assert.equal(q.survivorDummyMatches(rows,"＃").some(row=>row.keys.includes("")),false);
});

test("指定 MVP 以完整魔物資料與無限 HP 受擊，可重測且沒有世界王減傷或入場效果",()=>{
 const {q,start,room}=fixture();
 start(weekly(true,"kades",{worldSpeed:2,meal:35,power:true,life:true}));
 const {g,e,m}=start({mvpId:"orc_lord"}),source=catalog[mapping.orc_lord];
 assert.equal(room.speed,1);
 assert.ok(!g.towerRun&&!g.trainingDamage.worldBoss&&!g.survivorConverterElement);
 assert.ok(!g.stats.meal&&!g.capsuleBuffs?.power&&!g.capsuleBuffs?.life);
 assert.equal(g.trainingDamage.mvpId,"orc_lord");
 assert.equal(g.trainingDamage.custom,false);
 assert.equal(q.gauntletMode(g),null);
 assert.equal(e.def.id,"orc_lord");
 assert.equal(e.def.boss,"mvp");
 assert.match(room.info.textContent,/人形種族/);
 assert.equal(g.bosses[0],e);
 assert.notEqual(m,source);
 assert.deepEqual(m,source);
 assert.equal(e.maxHp,Math.round(source.Hp*g.mobHp));
 e.hp=0;
 assert.equal(e.hp,e.maxHp);
 assert.equal(q.survivorRaidDamage(e,12345,g),12345);
 g.logDamage(claw.id,"技能",12345);
 assert.equal(g.trainingDamage.peak,12345);
 const retry=start(room.target);
 assert.equal(retry.g.trainingDamage.mvpId,"orc_lord");
 assert.equal(retry.g.trainingDamage.peak,0);
 assert.deepEqual(retry.m,source);
 assert.ok(!retry.g.towerRun);
 const next=start(manual);
 assert.ok(!next.g.trainingDamage.mvpId&&!next.g.trainingDamage.worldBoss);
 assert.equal(next.e.def.boss,"mini");
 assert.equal(next.m.Id,0);
 assert.equal(next.m.Level,1);
});

test("自創 MVP 木樁使用自訂減傷、轉屬與符文，切回世界王才套用當週規則",()=>{
 const {q,start,room}=fixture();
 const target={mvpId:"kades",customDummy:1,dummyReduction:62.5};
 for(const {g,e,m,w} of [start(target),start(room.target)]){
  assert.ok(!g.towerRun&&!g.trainingDamage.worldBoss);
  assert.equal(g.trainingDamage.mvpId,"kades");
  assert.equal(g.trainingDamage.reduction,62500000);
  assert.equal(q.gauntletMode(g),"customDummy");
  assert.equal(q.survivorRaidDamage(e,10000,g),3750);
  assert.equal(q.survivorOutgoingRate(g,"Poison",m,e),175);
  assert.equal(q.survivorIndependentCooldown(g,w),3);
  assert.equal(q.runeAura(g,"迅"),1);
  assert.equal(g.runeDefense?.core,"盾");
 }
 const {g,e}=start(weekly(false,"orc_lord"));
 assert.ok(!g.trainingDamage.mvpId);
 assert.equal(g.trainingDamage.worldBoss,"orc_lord");
 assert.equal(g.towerRun.world,true);
 assert.equal(g.towerRun.boss,e);
 assert.equal(q.survivorRaidDamage(e,10000,g),1);
 assert.equal(q.runeStates(g).length,0);
});

test("一般世界王沿用武器轉屬，自創世界王套用角色自動轉屬、獨延、符文與光環",()=>{
 const {start,q}=fixture();
 for(const custom of [false,true]){
  const {g,m,e,w}=start(weekly(custom));
  assert.equal(q.survivorEndowedWeaponElement(g,"neutral"),"holy");
  assert.equal(q.survivorOutgoingRate(g,"Poison",m,e),custom?175:50);
  assert.equal(q.survivorIndependentCooldown(g,w),custom?3:60);
  assert.equal(q.runeStates(g).length,custom?1:0);
  assert.equal(q.runeAura(g,"迅"),custom?1:0);
  assert.equal(g.hp,custom?500:1000);
  assert.equal(g.runeDefense?.core,custom?"盾":undefined);
 }
 const off=fixture({autoElement:false});
 const {g,m,e}=off.start(weekly(true));
 assert.equal(off.q.survivorOutgoingRate(g,"Poison",m,e),50);
});

test("世界王入場選項可重測，料理與藥品生效且不扣款，切回手調不殘留設定",()=>{
 const {start,room,q}=fixture();
 const {worldEntry,...target}=weekly(true,"kades",{worldCrow:{[claw.key]:true},worldSpeed:2,worldMode:"smart",
  meal:35,power:true,life:true});
 const first=start(target);
 // Simulate the settings dialog confirming its choices on the existing arena.
 q.survivorRestoreAttackElements(first.g,worldEntry);
 q.survivorDummyEntry(room,worldEntry,true);
 for(const {g} of [first,start(room.target)]){
  assert.equal(q.survivorEndowedWeaponElement(g,"neutral"),"holy");
  assert.equal(room.speed,2);
  assert.equal(g.towerRun.mode,"smart");
  assert.equal(g.survivorManualCrow[claw.key],true);
  assert.equal(g.stats.meal,35);
  assert.equal(g.capsuleBuffs.power,true);
  assert.equal(g.capsuleBuffs.life,true);
 }
 const {g}=start(manual);
 assert.equal(room.speed,1);
 assert.ok(!g.towerRun&&!g.survivorManualCrow?.[claw.key]&&!g.survivorConverterElement);
 assert.ok(!g.stats.meal&&!g.capsuleBuffs?.power&&!g.capsuleBuffs?.life);
});

test("十字影武獵殺只在 MVP 木樁第三輪清獨延，切回手調首領仍為小王",()=>{
 const {q,start}=fixture();
 for(const target of [weekly(true),{mvpId:"kades",customDummy:1,dummyReduction:62.5},{...manual,customDummy:1,dummyReduction:99.99}]){
  const {g,e,w}=start(target);
  const mvp=!!(target.worldBoss||target.mvpId);
  for(let round=0;round<3;round++){
   g.time=round*3;
   const cast={primary:e,total:1,weapon:w,center:e,radius:0};
   q.runeHit(g,e,{src:w.id,runeCast:cast,runeIndex:0},10000);
   w.timer=q.survivorIndependentCooldown(g,w);
   g.survivorAttackReadyAt=g.time+.14;
   for(const fire of g.queue.splice(0))fire();
   assert.equal(w.timer,mvp&&round===2?0:3);
   assert.equal(g.survivorAttackReadyAt,g.time+.14);
  }
  if(!mvp){
   assert.equal(e.def.boss,"mini");
   assert.equal(q.gauntletMode(g),"customDummy");
   assert.equal(q.survivorRaidDamage(e,12345,g),1);
  }
 }
 const {g,e,m}=start(manual);
 assert.equal(e.def.boss,"mini");
 assert.equal(m.Level,1);
 assert.equal(m.Luk,0);
 assert.equal(m.Defense,479);
 assert.equal(q.gauntletMode(g),null);
 assert.equal(q.survivorRaidDamage(e,12345,g),12345);
 assert.equal(q.survivorElementOptions(g,"converter").includes("holy"),false);
});
