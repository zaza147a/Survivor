import {test} from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {runInNewContext} from "node:vm";
import {soloSettings,autoSellRunLoot,isSpecialDrop,isCapsuleEquipment,keepByAffix} from "./survivor-solo-controls.mjs";

const read=name=>readFileSync(new URL(name,import.meta.url),"utf8");
const goals=read("survivor-loot-goals.js"),offline=read("survivor-offline.js"),client=read("prepare-solo-site.py");
const part=(text,a,b)=>{
 const left=text.indexOf(a),right=text.indexOf(b,left);
 assert.ok(left>=0&&right>left,a);
 return text.slice(left,right);
};
const compile=ctx=>runInNewContext(goals+"\nsurvivorLootGoals",ctx);

test("loot settings preserve numerical IDs, reject invalid tags and bound recent and frequent maps",()=>{
 const raw={sellKeep:[123,123,0,-1,1.1,"2",null,980100],dropGoals:["e123","c4010","c4010","c0","hello",5],
  favoriteMaps:["map:abc-4","raid:abc-4","map:abc-4","../abc"],recentMaps:Array.from({length:14},(_,n)=>"map:test_"+n),
  mapVisits:{"map:abc":1,"map:bad":-1,"raid:a":2,constructor:4}};
 const clean=soloSettings(raw);
 assert.deepEqual(clean.sellKeep,[123,980100]);
 assert.deepEqual(clean.dropGoals,["e123","c4010"]);
 assert.deepEqual(clean.favoriteMaps,["map:abc-4","raid:abc-4"]);
 assert.deepEqual(clean.mapVisits,{"map:abc":1,"raid:a":2});
 assert.deepEqual(clean.recentMaps,raw.recentMaps.slice(0,12));
 assert.deepEqual(soloSettings(JSON.parse(JSON.stringify(clean))),clean);
 assert.deepEqual(soloSettings({sellKeep:[],favoriteMaps:[],mapVisits:{}}),soloSettings());
 assert.equal(Object.keys(soloSettings({mapVisits:Object.fromEntries(Array.from({length:700},(_,n)=>["map:test"+n,1]))}).mapVisits).length,512);
});
test("protected equipment bypasses sale pricing in all quality, affix and special modes",()=>{
 const protectedDrops=[{id:1101,quality:0,affixes:[{stat:"str",value:1}]},{id:980100},{itemId:550006}];
 const others=[{id:1102,quality:0,affixes:[{stat:"str",value:1}]},{id:980101}];
 for(const limit of [0,1,2,3,4,5]){
   const seen=[];
   const sale=autoSellRunLoot([...protectedDrops,...others],limit,item=>{seen.push(item.id);return 2},0,{need:1,stats:{str:4}},true,[1101,980100,550006]);
   assert.deepEqual(sale,{kept:protectedDrops,count:2,zeny:4});
   assert.deepEqual(seen,[1102,980101]);
 }
 assert.equal(autoSellRunLoot([...protectedDrops,...others],5,()=>2,0,null,true).count,5);
});
test("real sale quote and offline draft honor independent snapshots, vendor excludes protected special drops",()=>{
 const preferences={sellKeep:[1101,980100],sellSpecial:true,autoSellQuality:5};
 const wallet={inventory:[],offline:{start:1,token:"tok",template:{id:"char",job:"archer",sellKeep:[1102,980101],sellSpecial:true,limit:5}}};
 const ctx={survivorUi:{preferences},survivorSolo:true,Pt:()=>wallet,autoSellRunLoot,isSpecialDrop,isCapsuleEquipment,keepByAffix,
   merchantNpcPrice:(_,n)=>n,survivorNpcPrices:{1101:{sell:20},1102:{sell:30}},
   ds:{getItem:k=>JSON.stringify(k==="wallet"?wallet:[{id:"char",job:"archer"}])},localStorage:{length:0},
   xa:k=>k,Ir:"wallet",Cw:"characters",BI:c=>c};
 runInNewContext(part(client,"function survivorSalePlan(","function survivorAutoSellLoot(")+
    part(offline,"function survivorOfflineDraft(","function survivorOfflineUnchanged(")+
    part(offline,"function survivorKeepGear(","function survivorRuleLabel("),ctx);
 const drops=[{id:1101,quality:4},{id:1102,quality:0},{id:980100},{id:980101}];
 const online=ctx.survivorSalePlan({}, {loot:drops});
 const saved=ctx.survivorOfflineDraft("tok");
 const quote=ctx.survivorSalePlan({}, {loot:drops},saved);
 assert.deepEqual(online.kept.map(i=>i.id),[1101,980100]);
 assert.deepEqual(quote.kept.map(i=>i.id),[1102,980101]);
 assert.equal(online.zeny,31);assert.equal(quote.zeny,21);
 assert.equal(ctx.survivorKeepGear({itemId:980100}),true);
 assert.equal(ctx.survivorKeepGear({itemId:1101}),true);
 assert.equal(ctx.survivorKeepGear({itemId:980101}),false);
});
test("map activity distinguishes same-terrain raids and excludes private encounters",()=>{
 let calls=0;
 const ui={preferences:{},update(next){calls++;this.preferences=soloSettings({...this.preferences,...next})}};
 const q=compile({survivorUi:ui});
 q.visit({sourceId:"p"});q.visit({sourceId:"p",raid:true});q.visit({sourceId:"p"});
 q.visit({sourceId:"p",raid:true,customRaid:true});q.visit(null);
 assert.equal(calls,3);assert.deepEqual(ui.preferences.recentMaps,["map:p","raid:p"]);
 assert.deepEqual(ui.preferences.mapVisits,{"map:p":2,"raid:p":1});
});
test("sources honor boss-only raids, ordinary final targets and map-specific drop pools",()=>{
 const q=compile({});
 const map={id:"d",name:"原野",monsters:[{id:"a"}]};
 const raids=[{name:"王",sourceId:"d",bossOnly:true,bosses:["bb"]},{sourceId:"h",custom:true}];
 const routes=q.routes([map,{...map,id:"h"}],raids,{h:{hard:true,reduction:99}});
 assert.equal(routes.map(r=>r.group).join(","),"all,hard99,raid");
 const sources=q.sources(routes,(id,k)=>({equipment:[k==="h"?2:id==="bb"?3:1],cards:[id==="b"?19:18]}),()=>[{id:"b"}]);
 assert.equal(sources.get("e1").length,2);
 assert.equal(sources.get("e2")[0].route.id,"h");
 assert.equal(sources.get("e3")[0].route.key,"raid:d");
 assert.equal(sources.get("c19")[0].finalId,"b");
 assert.equal(sources.get("c18").filter(r=>r.route.raid).length,1);
});
test("tracked stock separates inventory, warehouse and already socketed cards",()=>{
 const counts=compile({}).stock({cards:{41:3},inventory:[{itemId:111,cards:[41,null]}],
  capsuleState:{warehouse:{inventory:[{itemId:111,cards:[41]}]}}});
 assert.deepEqual({...counts.get("c41")},{bag:3,warehouse:0,socket:2});
 assert.deepEqual({...counts.get("e111")},{bag:1,warehouse:1,socket:0});
});
