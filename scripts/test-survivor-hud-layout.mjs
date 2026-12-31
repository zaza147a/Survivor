import {test} from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {runInNewContext} from "node:vm";
import {bossWarningMargin,soloSettings} from "./survivor-solo-controls.mjs";

const source=readFileSync(new URL("survivor-hud-layout.js",import.meta.url),"utf8");
const hud=runInNewContext(source+`\n;({hazards:survivorHudHazards,game:survivorHudGame})`,
 {bossWarningMargin,innerWidth:360,innerHeight:660,coffeeTraining:{game:"tower"},W:"town"});
const enemy={dead:false};
const pulse=(options={})=>({enemy,kind:"circle",bossSkill:true,bossName:"火球術",r:40,x:0,y:0,until:24,...options});
function field(...zones){
 return {player:{x:0,y:0},time:22,survivorBossWarnings:new Set(zones)};
}

test("HUD settings keep only bounded per-panel values and do not alter legacy saves",()=>{
 const before=soloSettings();
 assert.equal(Object.hasOwn(before,"hudLayout"),false);
 assert.deepEqual(soloSettings({hudLayout:{"finish-btn":{hidden:true},"boss-bar":{opacity:100},"buffs":{size:"90%",x:5}}}),before);
 const layout={contrast:true,"basic-info":{hidden:true,opacity:-1,size:500,x:115,y:-5},"skillbar":{size:69,opacity:99.6},
   "runitems":{x:45.1,y:72.7,opacity:61},buffs:{hidden:"",x:Infinity,y:0}};
 const loaded=soloSettings({hudLayout:layout});
 assert.deepEqual(loaded.hudLayout,{contrast:true,"basic-info":{hidden:true,size:135,opacity:35,x:100,y:0},
   skillbar:{size:70},runitems:{x:45,y:73,opacity:61}});
 assert.deepEqual(soloSettings(JSON.parse(JSON.stringify(loaded))),loaded);
 assert.deepEqual(soloSettings({...loaded,hudLayout:{}}),before);
 assert.equal(hud.game(),"tower");
});
test("hazards use native progress and distinguish outside, edge, danger and urgent",()=>{
 const z=pulse(),g=field(z),row=()=>hud.hazards(g)[0];
 assert.equal(row().ms,2000);
 assert.equal(row().level,2);
 z.leftMs=732;
 assert.equal(row().level,3);
 assert.equal(row().ms,732);
 g.player.x=40;assert.equal(row().level,3);
 g.player.x=41;assert.equal(row().level,1);
 g.player.x=56;assert.equal(row().level,0);
 z.leftMs=0;assert.equal(row(),undefined);
});
test("adjacent strips are grouped per cast, use half-open bounds and preserve subsequent pulses",()=>{
 const strip=(x0,until=24)=>pulse({kind:"line",box:{x0,x1:x0+32,y0:0,y1:32},until});
 const a=strip(-32),b=strip(0),g=field(a,b,strip(0,22.5),pulse({enemy:{},bossName:"地震連繫"}));
 const initial=structuredClone(g);
 const rows=hud.hazards(g);
 assert.deepEqual(Array.from(g.survivorBossWarnings,z=>hud.hazards(field(z))[0].level),[1,2,3,2]);
 assert.equal(rows.length,3);
 assert.equal(rows[0].ms,500);
 assert.deepEqual(g,initial);
 b.cancelled=true;
 assert.equal(hud.hazards(g).at(-1).level,1);
});
test("expired, cancelled and ordinary decals cannot linger after a kill or a new room",()=>{
 const g=field(pulse({enemy:{dead:true}}),pulse({enemy:{removed:true}}),pulse({until:22}),pulse({cancelled:true}),pulse({bossSkill:false}));
 assert.equal(hud.hazards(g).length,0);
 g.survivorBossWarnings.add(pulse());
 g.player.dead=true;assert.equal(hud.hazards(g).length,0);
 g.player.dead=false;g.state="over";assert.equal(hud.hazards(g).length,0);
});
test("normal and high contrast countdowns leave the native ground telegraphs alone",()=>{
 const circle=pulse({leftMs:740}),rect=pulse({kind:"line",bossName:"地震連繫",box:{x0:65,x1:100,y0:0,y1:32}});
 const g=field(circle,rect),before=structuredClone(g.survivorBossWarnings);
 g.app={screen:{width:720,height:1320}};
 g.screenPos=()=>assert.fail("HUD must never reproject the ground warning");
 const host={append(el){this.alerts=el}},panel={prepend(){}};
 const document={
  head:{append(){}},getElementById:id=>({"hud":host,"solo-battle-options":panel})[id],
  createElement(tag){
   assert.notEqual(tag,"canvas");
   return {firstElementChild:{},lastElementChild:{},dataset:{},children:[],
    set innerHTML(value){this.children=[{},{},{}]},
    append(el){this.children.push(el)},replaceChildren(){this.children=[]},
    toggleAttribute(key,value){this[key]=value}};
  }
 };
 const preferences={};
 const api=runInNewContext(source+'\nsurvivorHudMount();({frame:survivorHudFrame,release:survivorHudRelease})',
  {document,W:g,innerWidth:390,innerHeight:850,bossWarningMargin,survivorUi:{preferences}});
 for(const contrast of [false,true,false]){
  preferences.hudLayout={contrast};
  api.frame(g);
  assert.equal(host.alerts["data-contrast"],contrast);
  assert.deepEqual(host.alerts.children[0].children.map(x=>x.textContent),["速離","火球術 +1","0.8 秒"]);
  assert.deepEqual(g.survivorBossWarnings,before);
 }
 circle.cancelled=true;
 api.frame(g);
 assert.deepEqual(host.alerts.children[0].children.map(x=>x.textContent),["預警","地震連繫","2.0 秒"]);
 api.release(g);
 assert.equal(host.alerts.children.length,0);
});
