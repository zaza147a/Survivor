import {test} from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {runInNewContext} from "node:vm";
import {bossWarningMargin,soloSettings} from "./survivor-solo-controls.mjs";

const source=readFileSync(new URL("survivor-hud-layout.js",import.meta.url),"utf8");
const hud=runInNewContext(source+`\n;({hazards:survivorHudHazards,paint:survivorHudPaint,apply:survivorHudApply,game:survivorHudGame})`,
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
 const z=pulse(),g=field(z),row=()=>hud.hazards(g).rows[0];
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
 const {rows,areas}=hud.hazards(g);
 assert.deepEqual(Array.from(areas,x=>x.level),[1,2,3,2]);
 assert.equal(rows.length,3);
 assert.equal(rows[0].ms,500);
 assert.deepEqual(g,initial);
 b.cancelled=true;
 assert.equal(hud.hazards(g).rows.at(-1).level,1);
});
test("expired, cancelled and ordinary decals cannot linger after a kill or a new room",()=>{
 const g=field(pulse({enemy:{dead:true}}),pulse({enemy:{removed:true}}),pulse({until:22}),pulse({cancelled:true}),pulse({bossSkill:false}));
 assert.equal(hud.hazards(g).rows.length,0);
 g.survivorBossWarnings.add(pulse());
 g.player.dead=true;assert.equal(hud.hazards(g).areas.length,0);
 g.player.dead=false;g.state="over";assert.equal(hud.hazards(g).rows.length,0);
});
test("high contrast preserves projected range and does not duplicate the original zone",()=>{
 const g=field(pulse({kind:"line",box:{x0:-30,x1:10,y0:-20,y1:18}}));
 g.app={screen:{width:720,height:1320}};
 g.screenPos=(x,y)=>({x:2*x+120,y:3*y+70});
 const calls=[],widths=[];
 const context={setTransform(...args){calls.push(args)},clearRect(){},beginPath(){},
   moveTo(...args){calls.push(args)},lineTo(...args){calls.push(args)},closePath(){},stroke(){widths.push(this.lineWidth)}};
 const view={contrast:true,edges:{hidden:true,getContext(){return context}}};
 hud.paint(view,g,hud.hazards(g).areas);
 assert.deepEqual(calls,[[.5,0,0,.5,0,0],[60,10],[140,10],[140,124],[60,124]]);
 assert.deepEqual(widths,[6,3]);
 view.contrast=false;
 hud.paint(view,g,hud.hazards(g).areas);
 assert.deepEqual(widths,[6,3,3,1.5]);
 assert.deepEqual(calls.slice(5),calls.slice(0,5));
 hud.paint(view,g,[]);
 assert.equal(view.edges.hidden,true);
});
