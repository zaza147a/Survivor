// Renewal 1c330583, db/re and status.cpp. Exercise the actual registry, entry
// processing, stat refresh and cast functions with a deterministic simulation clock.
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {runInNewContext} from "node:vm";
import {renewalNaturalHpPerSecond,renewalApplyPlayerStatus,renewalPlayerStatusBlocks} from "./survivor-renewal-stats.mjs";
const read=file=>readFileSync(new URL(file,import.meta.url),"utf8");
const rows=JSON.parse(read("survivor-upper.json")),skills={};
const q={survivorUpperData:rows,survivorSkillCatalog:{renewal:skills,ported:{}},we:{bash:{}},
 survivorWeaponAttackKeys:new Set(["KN_PIERCE","LK_SPIRALPIERCE"]),re:{icons:new Set(),strs:new Map()},
 survivorOriginalEquipment:{},survivorOriginalMonster:e=>e,survivorEnemyStatusImmune:()=>true,
 survivorSkillFx:{},coffeePlayImpact(){},ge:()=>0};
runInNewContext(["survivor-skill-hp.js","survivor-renewal-skills.js","survivor-upper.js"].map(read).join("\n")+
 "\nsurvivorRegisterUpper();survivorApplyRenewalDefinitions(we);",q);
const skill=k=>skills[rows[k].id];
const weapon=(k,rank=skill(k).rank)=>({id:skill(k).id,survivorCastRank:rank,mod:()=>({dmg:0,hit:{}})});
function game(supports={},weaponType="2hSpear"){
 const queue=[],ctx={level:200,upperRanks:{ro_cr_defender:4,ro_sr_dragoncombo:6,ro_sr_fallenempire:4,ro_sr_tigercannon:8},traits:{},traitValues:{},weaponType};
 const target={x:25,y:0,hp:1e9,Size:"Large",Level:100,def:{size:"large"}};
 const g={time:0,player:{x:0,y:0},hp:10000,drEntryPlayed:true,buffs:new Map(),survivorRenewalBuffs:new Map(),target,hits:[],
  weapons:Object.entries(supports).map(([k,r])=>weapon(k,r)),
  loadout:{survivorAttackRanks:{},survivorSupportRanks:Object.fromEntries(Object.entries(supports).map(([k,r])=>[rows[k].id,r]))},
  healPlayer(n){this.hp=Math.min(this.hp+n,this.stats.maxHp)},
  enemiesInRadius(){return [target]},priorityEnemies(){return [target]},
  damageEnemy(_target,n,hit){this.hits.push([hit.src,n]);return n},
  addBuff(id,n,t){this.buffs.set(id,{until:this.time+t})},
  schedule(t,fn){queue.push({at:this.time+t,fn})},
  advance(t){
   while(queue.length&&queue.sort((a,b)=>a.at-b.at)[0].at<=t){
    const {at,fn}=queue.shift();this.time=at;fn();
   }
   this.time=t;
  },
  cast(k,r){return q.survivorUpperCast(this,weapon(k,r),skill(k),{e:target})},
  recomputeStats(){
   const stats=this.stats={maxHp:10000,maxSp:1000,atk:100,agi:92,dex:100,str:101,int:80,luk:40,vit:100,
    regen:5,regenStill:3,speedMult:1,ext:{renewalConditional:{baseAtk:0},renewalLoadout:ctx,renewalDerived:{hardDef:200,softDef:80,hit:100}}};
   q.survivorRenewalStats(this,stats);q.survivorUpperDerived(stats,ctx);
  }
 };
 g.recomputeStats();q.survivorStartBuffs(g);
 return g;
}
const entry=["LG_FORCEOFVANGUARD","LG_PIETY","LG_PRESTIGE","LG_INSPIRATION","SR_GENTLETOUCH_CHANGE","SR_GENTLETOUCH_REVITALIZE","DK_CHARGINGPIERCE"];
for(const key of [...entry,"ALL_FULL_THROTTLE","LG_KINGS_GRACE","SR_FLASHCOMBO"]){
 const s=skill(key);
 assert.ok(q.survivorRenewalAllowed(s.id),key);
 assert.equal(q.survivorAttackCard(s.id),key==="SR_FLASHCOMBO",key);
 assert.equal(q.survivorUsesSupportChannel(s.id),key!=="SR_FLASHCOMBO",key);
 assert.equal(q.survivorAutomaticSupport(s.id),key!=="SR_FLASHCOMBO",key);
 assert.equal(q.survivorPersistentBuff(s.id),entry.includes(key),key);
 assert.doesNotMatch(q.survivorUpperDescription(s,s.rank),/undefined|NaN|僅作學習前置/);
}
for(let r=1;r<=5;r++){
 const g=game({LG_FORCEOFVANGUARD:r,LG_PRESTIGE:r,LG_PIETY:r});
 assert.equal(g.stats.maxHp,10000+300*r);
 assert.equal(g.stats.ext.renewalArmorEndowElement,"Holy");
 assert.equal(g.stats.ext.renewalArmorEndowLevel,1);
 assert.equal(g.stats.ext.renewalDerived.hardDef,Math.floor((200+2*(15*r+40))*(100+2*r)/100));
 assert.equal(g.stats.ext.upper.prestigeDodge,7*r);
 q.ge=()=>(7*r-.01)/100;assert.equal(q.upperIncoming(g,null,100,true),0);
 q.ge=()=>(7*r+.01)/100;assert.equal(q.upperIncoming(g,null,100,true),100);
 assert.equal(q.upperIncoming(g,null,100,false),100);
 g.advance(200);g.recomputeStats();assert.equal(g.stats.maxHp,10000+300*r);
 const t=game();t.hp=123;
 assert.ok(t.cast("ALL_FULL_THROTTLE",r));
 assert.equal(t.hp,10000);assert.equal(t.stats.str,121);assert.equal(t.stats.agi,110);
 assert.ok(t.stats.speedMult>1);
 const duration=5+5*r;
 t.advance(duration-.01);assert.equal(t.stats.dex,120);
 t.advance(duration);assert.equal(t.stats.dex,100);assert.ok(t.stats.speedMult<1);
 assert.equal(renewalNaturalHpPerSecond(t.stats),0);
 assert.equal(t.stats.regenStill,0);
 t.advance(duration+10);assert.equal(t.stats.speedMult,1);assert.equal(renewalNaturalHpPerSecond(t.stats),70/6);
 const v=game({SR_GENTLETOUCH_REVITALIZE:r});
 assert.equal(v.stats.maxHp,10000+200*r);
 assert.equal(v.stats.ext.renewalDerived.softDef,80+20*r);
 const hp=70+r;
 assert.equal(renewalNaturalHpPerSecond(v.stats),(hp+Math.floor(hp*(50+30*r)/100))/6);
}
{
 const g=game({LG_INSPIRATION:5}),plain=game();
 assert.equal(g.stats.maxHp,12000);assert.equal(g.stats.ext.renewalDerived.hit,160);
 g.advance(5);assert.equal(g.hp,9880);
 for(const k of ["freeze","stun","silence","sleep","stone","blind","curse","poison","bleeding","confusion"]){
  assert.equal(renewalApplyPlayerStatus(g,k,30,10000,()=>0),false);
  assert.equal(renewalApplyPlayerStatus(plain,k,30,10000,()=>0),true);
 }
 const k=game();
 assert.equal(k.cast("LG_KINGS_GRACE",5),false);
 k.hp=2000;assert.ok(k.cast("LG_KINGS_GRACE",5));
 assert.ok(plain.cast("LG_KINGS_GRACE",5));assert.deepEqual(Object.keys(plain.survivorPlayerStatuses),[]);
 assert.equal(renewalApplyPlayerStatus(k,"poison",20,10000,()=>0),false);
 for(const action of ["basic","move","skill"])assert.equal(renewalPlayerStatusBlocks(k,action),true);
 k.advance(5);assert.equal(k.hp,6000);assert.equal(renewalPlayerStatusBlocks(k,"skill"),false);
 assert.ok(renewalApplyPlayerStatus(k,"poison",20,10000,()=>0));
 k.advance(6);assert.equal(k.hp,6000);
}
{
 const plain=game(),v=game({SR_GENTLETOUCH_REVITALIZE:5}),c=game({SR_GENTLETOUCH_CHANGE:5});
 const {active}=q.survivorResolveSongs({ro_sr_gentletouch_revitalize:5,ro_sr_gentletouch_change:5});
 assert.deepEqual({...active},{ro_sr_gentletouch_revitalize:5});
 v.stats.maxHp=plain.stats.maxHp;
 for(const key of ["SR_TIGERCANNON","SR_GATEOFHELL","SR_KNUCKLEARROW","SR_RAMPAGEBLASTER"]){
  const ratio=g=>q.upperProfile(g,skill(key),5).ratio;
  const vital=["SR_TIGERCANNON","SR_GATEOFHELL"].includes(key);
  assert.equal(ratio(v),ratio(plain)*(vital?1.3:1));
  assert.equal(ratio(c),ratio(plain)*(vital?1:1.3));
 }
 assert.ok(plain.cast("SR_FLASHCOMBO",5));
 assert.equal(plain.stats.ext.renewalConditional.baseAtk,120);
 assert.equal(renewalPlayerStatusBlocks(plain,"basic"),true);
 plain.advance(.74);assert.equal(plain.hits.length,1);
 plain.advance(.75);assert.equal(plain.hits.length,2);
 plain.advance(1.25);assert.deepEqual(plain.hits.map(x=>x[0]),["ro_sr_dragoncombo","ro_sr_fallenempire","ro_sr_tigercannon"]);
 assert.equal(renewalPlayerStatusBlocks(plain,"skill"),false);
 plain.advance(3);assert.equal(plain.stats.ext.renewalConditional.baseAtk,0);
 // Extra target cards should not make overlapping Tiger Cannon splashes hit twice.
 const multi=game(),second={...multi.target,x:42};
 multi.priorityEnemies=multi.enemiesInRadius=()=>[multi.target,second];
 const w={...weapon("SR_FLASHCOMBO",2),reach:()=>64,up:{targets:1}};
 assert.ok(q.survivorUpperCast(multi,w,skill("SR_FLASHCOMBO"),{e:multi.target}));
 multi.advance(1.3);assert.equal(multi.hits.length,6);
 c.cast("SR_FLASHCOMBO",1);c.target.x=96;c.advance(3);assert.equal(c.hits.length,1);
}
{
 const g=game({DK_CHARGINGPIERCE:5});
 assert.equal(game({DK_CHARGINGPIERCE:5},"1hSword").stats.ext.upper?.chargingPierce,undefined);
 assert.equal(q.upperPierceCast(g,"KN_BOWLINGBASH"),null);
 const stacks=()=>q.upperStacks(g,"DK_CHARGINGPIERCE_COUNT");
 const cast=key=>{
  const start=g.hits.length;
  if(key==="KN_PIERCE"||key==="LK_SPIRALPIERCE"){
   const pierce=key==="KN_PIERCE",id=pierce?"pierce":"ro_lk_spiralpierce";
   skills[id]={key,behavior:pierce?"pierce":undefined,range:pierce?1:4,hits:pierce?1:5,ratio:200,rank:5};
   const w={id,rank:5,mod:()=>({dmg:0,hit:{}})};
   assert.ok(q.survivorRenewalAttack(g,w,skills[id],{e:g.target}));
  }else{
   const e=g.target; q.upperStrike(g,weapon(key,5),skill(key),5,[e,{...e}],e,128,e);
  }
  g.advance(g.time+.6);
  return g.hits.slice(start).map(h=>h[1]);
 };
 g.survivorRankedSkillLands=()=>false;cast("KN_PIERCE");assert.equal(stacks(),0);
 g.survivorRankedSkillLands=()=>true;
 for(const k of ["KN_PIERCE","LK_SPIRALPIERCE","RK_HUNDREDSPEAR","DK_MADNESS_CRUSHER"]){
  const base=cast(k);
  assert.ok(base.length>=2&&base.every(n=>n>0),k+" "+base);
  assert.equal(stacks(),1);
  for(let i=1;i<10;i++)cast("RK_HUNDREDSPEAR");
  assert.equal(stacks(),10);
  assert.deepEqual(cast(k),base.map(n=>2*n),k);
  assert.equal(stacks(),0);
 }
 cast("DK_MADNESS_CRUSHER");g.advance(g.time+5);assert.equal(stacks(),0);
}
console.log("Upper buffs: entry, damage, immunities, charges, combo timing and rebound passed");
