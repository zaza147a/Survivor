import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import * as controls from './survivor-solo-controls.mjs';
import {renewalPlayerStatusBlocks} from './survivor-renewal-stats.mjs';

const source=name=>readFileSync(new URL('./survivor-'+name+'.js',import.meta.url),'utf8');
const skills=source("renewal-skills");
const piece=(from,to)=>skills.slice(skills.indexOf(from),skills.indexOf(to,skills.indexOf(from)+1));
const runtime=source("solo-runtime"),inspector=source("combat-inspect");
function fixture(config={}){
 const g={time:10,level:7,stageId:'map',survivorCardJob:"custom_mage",classDef:{id:"mage"},
  player:{x:0,y:0},hp:100,stats:{maxHp:100,ext:{}},weapons:[],loadout:{},basicAttack:'basic',
  enemies:[{x:128,y:0,hp:90}],runItems:{slots:new Map()},banished:new Set(),banishedItems:new Set(),
  activeBuffs:()=>[],chestOpts(){return {banished:g.banishedItems}},deityLearned:()=>false};
 const scope={...controls,W:g,renewalPlayerStatusBlocks,pt:{},coffeeTrainingId:"training",upperBuff:{},
  we:{basic:{name:'普攻'},bolt:{name:'火箭術'},frost:{name:'冰箭術'},heal:{name:'治癒術'}},
  survivorRenewal:{bolt:{kind:'attack',target:'Attack'},frost:{kind:'attack',target:'Attack'},heal:{kind:'heal'}},
  Rs:{glove:{name:'手套',id:'glove',slot:1},helm:{name:'安全帽',id:'helm',slot:2},ring:{name:'戒指',id:'ring',slot:1}},
  survivorMealByValue:v=>v===35?{name:'棒棒條＋20 料理',value:v,sticks:true}:null,
  survivorPersistentBuff:()=>false,doramSupportNeeded:()=>false,survivorCappedAspect:()=>false,
  uE:(_g,cards)=>cards.at(-1),dE:(_g,cards)=>cards.at(-1),jt:id=>"卡片 "+id,
  preferences:controls.soloSettings(config)};
 const api=runInNewContext([
  piece("const survivorNativeAttackIds","// One map cell"),
  piece("function survivorBladeStopActive","function survivorTripleAttackProfile"),
  piece("function survivorBuffBlocksRefresh","function survivorSetRenewalBuff"),
  piece("function survivorAspectCaps","function survivorWrapPaceCards"),
  'function survivorLevelCard(game,id) {return id===game.basicAttack||survivorAttackCard(id)}',
  runtime,inspector,'survivorUi={preferences};',
  '({skills:survivorInspectSkills,clocks:survivorInspectRecovery,buffs:survivorInspectBuffs,levels:survivorChooseLevelCard,chest:survivorChooseChestCard,log:()=>survivorInspectHistory.get(W),append:survivorInspectAppend})'
 ].join('\n'),scope);
 return {api,g,scope};
}
test("技能倒數合併共延、個別延遲及自訂間隔，輔助計時互相獨立",()=>{
 const {g,api}=fixture();
 g.weapons=[{id:"bolt",timer:.2},{id:"frost"},{id:"heal"}];
 g.survivorLastCast={bolt:9.9};
 g.loadout.survivorCastRules={bolt:{interval:1}};
 api.clocks(g,"bolt",.35);g.survivorAttackReadyAt=10.35;
 api.clocks(g,"heal",0);g.survivorSupportReadyAt=10.3;
 let rows=api.skills(g);
 assert.match(rows[0].status,/最短間隔 0.90/);
 assert.match(rows[0].extra,/共通延遲 0.35 秒、獨立延遲 0.20/);
 assert.match(rows[1].status,/共通延遲 0.35/);
 assert.match(rows[2].status,/輔助間隔 0.30/);
 g.time=11;g.weapons[0].timer=0;g.weapons[0].casting={left:.6};
 rows=api.skills(g);
 assert.equal(rows[0].status,"詠唱中");
 assert.match(rows[1].status,/等待火箭術詠唱/);
 assert.match(rows[2].status,/70%/);
 g.hp=69;
 assert.equal(api.skills(g)[2].status,"就緒");
});
test("技能檢視不執行瞄準或發動，不把搜尋目標的重試視為獨延",()=>{
 const {g,api}=fixture();
 const no=()=>assert.fail("UI should not execute combat actions");
 g.weapons=[{id:"bolt",waiting:true,timer:.15,reach:()=>64,fire:no,aim:no}];
 g.priorityEnemies=g.runePreferred=g.survivorCanAttack=no;
 g.enemies.push({x:3,y:0,hp:5,hiddenUntil:11});
 const prior=JSON.stringify(g);
 assert.equal(api.skills(g)[0].status,"目標超出射程");
 assert.equal(JSON.stringify(g),prior);
 g.enemies[0].dead=true;
 assert.equal(api.skills(g)[0].status,"等待目標");
 g.survivorPlayerStatuses={silence:14};
 assert.equal(api.skills(g)[0].status,"沉默中");
});
test("增益由本局計時、實際狀態值、剩餘護盾與入場補給顯示，不重新執行增益",()=>{
 const {api,g,scope}=fixture();
 g.activeBuffs=()=>Object.freeze([{skill:"blessing",left:Infinity},{skill:"clementia",left:Infinity},{skill:"tuna",left:5.5}]);
 g.stats.ext={renewalBlessingHit:20,upper:{clementia:1},renewalLoadout:{jobLevel:65,capsulePower:true,capsuleProcs:{timeEnchant:4876}}};
 g.loadout.survivorMeal=35;g.capsuleBuffs={power:true,life:true};
 g.capsuleUntil={timeEnchant:13.4,kronos:9};
 g.loadout.survivorSupportRanks={poison:4};
 g.survivorRenewalBuffs=new Map([["card4417",{until:12,apply:()=>assert.fail("reapplied")}],["expired",{until:9}]]);
 g.tunaShield={hp:581,until:15.5};
 Object.assign(scope.survivorRenewal,{clementia:{key:"AB_CLEMENTIA"},poison:{key:"GC_POISONINGWEAPON"},tuna:{key:"SU_TUNAPARTY"}});
 scope.survivorPersistentBuff=id=>id==="poison";
 const list=api.buffs(g);
 assert.equal(list.length,9);
 assert.ok(list.some(x=>x.extra.includes("不重複")));
 assert.ok(list.some(x=>x.extra.includes("DEX +16 · HIT +20")));
 assert.ok(list.some(x=>x.tag==="觸發中"&&x.extra==="DEF +10"&&x.status==="2.0 秒"));
 assert.ok(list.some(x=>x.tag==="觸發中"&&x.extra==="INT +200"&&x.status==="3.4 秒"));
 assert.ok(list.some(x=>x.tag==="未生效"&&x.status==="未選擇新毒"));
 assert.ok(list.some(x=>x.status==="5.5 秒"&&x.extra.includes("581")));
 assert.ok(list.some(x=>x.title==="戰鬥藥"));
 assert.ok(list.some(x=>x.extra.includes("六圍 +35")));
});
test("技能選卡沿用自創星標與強化順位，列出放逐理由，不額外重抽",()=>{
 const {api,g}=fixture({
  priorities:{mage:["frost"],custom_mage:["frost","bolt"]},
  skillRules:{custom_mage:{bolt:{star:true,aspects:["dmg","count"]},basic:{banned:true}}}
 });
 g.rollChoices=()=>assert.fail("unnecessary reroll");
 const hand=[{id:"bolt",upgrade:{aspect:"dmg"}},{id:"bolt",upgrade:{aspect:"count"}},{id:"frost"},{id:"basic"}];
 assert.equal(api.levels(g,hand),hand[0]);
 const [entry]=api.log();
 assert.equal(entry.chosen,"火箭術 · 傷害");assert.match(entry.why,/星標優先、順位 2、強化順位 1/);
 assert.match(entry.other.join(","),/已放逐/);
});
test("無可選技能只重抽一次，保留略過理由與最近 120 筆，沒有改寫存檔",()=>{
 const {api,g}=fixture({skillRules:{custom_mage:{bolt:{cap:1},frost:{aspectCaps:{area:0}}}}});
 g.weapons=[{id:"frost",history:[]}];
 let draws=0;g.rollChoices=()=>{draws++;return []};
 const original=JSON.stringify(g);
 assert.equal(api.levels(g,[{id:"bolt",rank:2},{id:"frost",upgrade:{aspect:"area"}}]),null);
 assert.equal(draws,1);assert.equal(api.log()[0].chosen,null);
 assert.match(api.log()[0].other.join(","),/等級上限.*強化次數/);
 for(let i=0;i<200;i++)api.append(g,"技能","卡片 "+i,"星標");
 assert.equal(api.log().length,120);assert.equal(api.log()[0].chosen,"卡片 80");
 assert.equal(JSON.stringify(g),original);
});
test("寶箱顯示已佔部位、等級上限、重抽與自動選取的實際結果",()=>{
 const {api,g}=fixture({chestRules:{custom_mage:{glove:{cap:1}}}});
 g.runItems.slots.set(1,{item:"glove",vals:[1]});
 const hat={item:"helm",slot:2};
 let draws=0;g.runItems.roll=()=>{draws++;return [hat]};
 assert.equal(api.chest(g,[{item:"ring",slot:1},{item:"glove",slot:1}]),hat);
 assert.equal(draws,1);
 const row=api.log()[0];
 assert.equal(row.chosen,"安全帽");assert.match(row.other.join(","),/部位已使用.*等級上限/);
 assert.match(row.why,/已重抽、系統自動選擇/);
});
