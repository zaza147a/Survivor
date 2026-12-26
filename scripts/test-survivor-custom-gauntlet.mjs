import {test} from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import vm from "node:vm";

const source=file=>readFileSync(new URL(file,import.meta.url),"utf8");
function fixture(){
  let wallet={raidMaterials:{980099:5,980200:245},zeny:1234};
  const env=vm.createContext({Pt:()=>wallet,Yo:w=>wallet=w,
    survivorRenewal:{a:{key:"A",cd:6000},b:{key:"B",cd:[0,3000]},c:{key:"C",cd:0}},
    survivorBaseSkillRank:(_game,w)=>w.id==="b"?2:1,survivorAttributeTable:{},renewalAttributeRate:()=>25,towerMaxRate:()=>200});
  vm.runInContext(source("survivor-custom-gauntlet.js"),env);
  const script=source("survivor-renewal-skills.js");
  for(const key of ["survivorRenewalValue","survivorIndependentCooldown","survivorOutgoingRate"]){
    const start=script.indexOf("function "+key+"(");
    vm.runInContext(script.slice(start,script.indexOf("\n}",start)+2),env);
  }
  return env;
}
test("每波逾時壓力連續上升，最高 50%，不影響世界 B 或原版",()=>{
  const q=fixture(),g={script:{survivorRaid:{routeId:"gauntlet",custom:true},survivorExpedition:{customRaid:true}},mvpUntil:720};
  for(const [time,value] of [[120,0],[719,0],[720,0],[750,.05],[780,.1],[870,.25],[1020,.5],[3000,.5]]){
    assert.equal(q.gauntletPressure({...g,time}),value);
  }
  for(const mode of [{towerRun:{world:true,worldB:true}},{script:{survivorRaid:{sourceId:"thor_v03",bossOnly:true}}},{}])
    assert.equal(q.gauntletPressure({...mode,time:5000,mvpUntil:600}),0);
});
test("每一級獨立延遲的價格及跨段總價",()=>{
  const {gauntletCost:cost}=fixture();
  for(let i=1;i<=95;i++)assert.equal(cost(i)-cost(i-1),i<=70?1:i<=80?2:i<=90?3:5);
  assert.deepEqual([0,70,80,90,95].map(cost),[0,70,90,120,145]);
  for(const n of [-1,0.1,96,NaN,Infinity,"95"])assert.throws(()=>cost(n));
});
test("不需配置技能，按角色強化，帳號只扣一份材料且拒絕重扣及超限",()=>{
  const q=fixture(),buy=change=>q.Yo(q.gauntletPurchase(q.Pt(),"hero",change));
  const initial=q.Pt();
  buy({autoElement:true});
  assert.equal(q.gauntletMedals(initial),245);
  assert.equal(q.gauntletMedals(q.Pt()),145);
  assert.throws(()=>buy({autoElement:true}));
  assert.throws(()=>buy({level:96}));
  assert.throws(()=>buy({level:0}));
  buy({level:69});buy({level:95});
  assert.equal(q.gauntletMedals(q.Pt()),0);
  assert.deepEqual({...q.gauntletPerks(q.Pt(),"hero")},{level:95,autoElement:true});
  assert.deepEqual({...q.gauntletPerks(q.Pt(),"other")},{level:0,autoElement:false});
  assert.throws(()=>buy({level:95}));
  assert.throws(()=>buy({level:90}));
  assert.throws(()=>q.gauntletPurchase(q.Pt(),"other",{level:1}));
  assert.equal(q.Pt().zeny,1234);assert.equal(q.Pt().raidMaterials[980099],5);
});
test("沿用舊單招存檔，未裝備舊招時仍全技能生效，升級僅收差額",()=>{
  const q=fixture(),old={skill:"removed",level:80,autoElement:true};
  q.Yo({...q.Pt(),customPerks:{hero:old,other:{level:7,skill:"b"}}});
  const g={towerRun:{world:true,worldB:true}};
  q.gauntletApply(g,"hero");
  assert.deepEqual({...g.survivorCustomPerks},{mode:"worldB",level:80,autoElement:true});
  assert.equal(q.survivorIndependentCooldown(g,{id:"a"}),1.2);
  assert.equal(q.survivorIndependentCooldown(g,{id:"b"}),.6);
  assert.equal(q.gauntletMedals(q.Pt()),245);
  q.Yo(q.gauntletPurchase(q.Pt(),"hero",{level:81}));
  assert.equal(q.gauntletMedals(q.Pt()),242);
  assert.deepEqual({...q.Pt().customPerks.hero},{level:81,autoElement:true});
  assert.deepEqual(q.Pt().customPerks.other,{level:7,skill:"b"});
  assert.equal(old.level,80);
});
test("僅兩種自創模式同時縮短攻擊與輔助裝備後剩餘延遲及套用剋屬",()=>{
  const q=fixture();
  const loadout={survivorAttackRanks:{a:1,c:1,e:0},survivorSupportRanks:{b:2}};
  q.Yo(q.gauntletPurchase(q.Pt(),"hero",{autoElement:true}));
  q.Yo(q.gauntletPurchase(q.Pt(),"hero",{level:95}));
  const chain={script:{survivorRaid:{routeId:"gauntlet",custom:true},survivorExpedition:{customRaid:true}}};
  const worldB={towerRun:{world:true,worldB:true}};
  const ordinary=[{},{script:{survivorRaid:{sourceId:"thor_v03",bossOnly:true}}},{towerRun:{}},{towerRun:{world:true}},
    {towerRun:{worldB:true}},{script:{survivorRaid:{custom:true},survivorExpedition:{customRaid:true}}},
    {script:{survivorRaid:{custom:true,routeId:"gauntlet"}}}];
  for(const mode of [...ordinary,chain,worldB]){
    const custom=mode===chain||mode===worldB;
    const game={...mode,loadout,survivorConverterElement:"dark",
      stats:{ext:{renewalLoadout:{skillWeapons:{cooldowns:{A:-2000}}}}}};
    q.gauntletApply(game,"hero");
    assert.equal(q.survivorIndependentCooldown(game,{id:"a"}),custom?0.2:4);
    assert.equal(q.survivorIndependentCooldown(game,{id:"b"}),custom?.15:3);
    assert.equal(q.survivorIndependentCooldown(game,{id:"c"}),0);
    // Equipment can add cooldown to an otherwise zero-CD skill.
    game.stats.ext.renewalLoadout.skillWeapons.cooldowns.C=2000;
    assert.equal(q.survivorIndependentCooldown(game,{id:"c"}),custom?.1:2);
    assert.equal(q.survivorOutgoingRate(game,"Dark",{Element:"Dark",ElementLevel:4}),custom?200:25);
    assert.equal(game.survivorConverterElement,"dark");
    if(custom){
      const stale=game.survivorCustomPerks;
      for(const next of ordinary){
        const leftover={...next,stats:game.stats,survivorCustomPerks:stale};
        assert.equal(q.survivorIndependentCooldown(leftover,{id:"a"}),4);
        assert.equal(q.survivorOutgoingRate(leftover,"Dark",{Element:"Dark",ElementLevel:4}),25);
        q.gauntletApply(leftover,"hero");
        assert.equal(leftover.survivorCustomPerks,undefined);
      }
    }
    q.gauntletApply(game,"other");
    assert.equal(q.survivorIndependentCooldown(game,{id:"a"}),4);
  }
});
test("無盡塔自身的自動轉屬獨立於勳章強化",()=>{
  const q=fixture(),game={towerRun:{autoElement:true},survivorCustomPerks:{mode:"worldB",skill:"a",level:95,autoElement:true}};
  const rate=()=>q.survivorOutgoingRate(game,"Fire",{Element:"Fire",ElementLevel:2});
  assert.equal(rate(),200);
  assert.equal(q.survivorIndependentCooldown(game,{id:"a"}),6);
  game.towerRun.autoElement=false;
  assert.equal(rate(),25);
});
test("第 15 波才發一枚，離場、跳關、缺波與失敗皆不發",()=>{
  const q=fixture(),bosses=Array.from({length:15},(_,i)=>String(i+1));
  q.gauntletRaid=()=>({bosses});
  const win={win:true,raidFinal:"15",mvps:bosses};
  for(const partial of [{win:false},{skipped:true},{raidFinal:"7"},{mvps:bosses.slice(1)},{mvps:bosses.slice(0,-1)}])
    q.gauntletSettle({...win,...partial});
  assert.equal(q.gauntletMedals(q.Pt()),245);
  q.gauntletSettle(win);
  assert.equal(q.gauntletMedals(q.Pt()),246);
});
