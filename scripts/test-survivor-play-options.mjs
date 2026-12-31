import {test} from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {runInNewContext} from "node:vm";
import {bindSoloControls,soloMovement,exportSoloSave} from "./survivor-solo-controls.mjs";
const src=readFileSync(new URL("survivor-play-options.js",import.meta.url),"utf8");
function options(){
 const v={Be:{fxQuality:"high"},document:{hidden:false},now:0,survivorUi:{preferences:{mode:"smart"}},survivorRenewal:{fire:{magic:true},shot:{},bash:{}}};
 v.performance={now:()=>v.now};
 runInNewContext(src,v);
 return v;
}
function storage(){
 const entries=new Map();
 return {setItem(k,v){entries.set(k,v)},removeItem(k){entries.delete(k)},getItem:k=>entries.get(k)??null,
  get length(){return entries.size},key:i=>[...entries.keys()][i]};
}
function setup(t){
 const nodes={},old=globalThis.document,prior=globalThis.sessionStorage;
 globalThis.sessionStorage=storage();
 globalThis.document={getElementById:id=>nodes[id]??={options:[],replaceChildren(){},setAttribute(){}}};
 t.after(()=>{if(!old)delete globalThis.document;else globalThis.document=old;
  if(prior)globalThis.sessionStorage=prior;else delete globalThis.sessionStorage});
 const db=storage(),errors=[];
 const bind=(owner="one")=>bindSoloControls({storage:db,onSaveError:()=>errors.push("error"),historyOwner:()=>owner,
  skillKey:(c,custom)=>(custom?"custom_":"")+c.id+"-"+c.job});
 return {db,errors,bind,nodes};
}
test("verified writes roll back failed edits and never arm an undo for an unsaved edit",t=>{
 const {db,errors,bind}=setup(t),ui=bind(),c={job:"mage",id:"one"};
 ui.setJob(c,c.job);
 const original=ui.preferences,raw=db.getItem("survivor-solo.automation.v1");
 db.setItem=()=>{};
 assert.equal(ui.update({priorities:{mage:["a"]}}),false);
 assert.equal(ui.preferences,original);assert.equal(ui.undoInfo(c,c.job),null);
 db.setItem=()=>{throw Error("quota")};
 assert.equal(ui.update({impactSounds:false}),false);
 assert.equal(ui.preferences,original);assert.equal(errors.length,2);
 assert.equal(db.getItem("survivor-solo.automation.v1"),raw);
});
test("bounded undo restores both areas atomically and survives tab refresh without sharing accounts",t=>{
 const {db,bind}=setup(t),a={id:"one",job:"mage"},b={id:"two",job:"mage"};
 let ui=bind();ui.setJob(a,"mage");
 const before=ui.cardProfiles(a,"mage"),copied=structuredClone(before);
 copied.custom.chestRules.hat={banned:true,star:false,cap:null};
 copied.custom.skills.supportDisabled=["heal"];copied.normal.skills.castRules={shot:{priority:2,interval:.5}};
 copied.normal.autoCards=true;
 ui.applyCardProfiles(a,"mage",copied);
 assert.equal(ui.undoInfo(b,"mage"),null);
 assert.equal(bind("other").undoInfo(a,"mage"),null);
 assert.ok(!exportSoloSave(db).includes("settings.undo"));
 ui=bind();ui.setJob(a,"mage");assert.equal(ui.undoInfo(a,"mage").shared,true);
 assert.equal(ui.undoInfo(a,"mage").skills,true);
 ui.update({mode:"hunt"});
 assert.equal(ui.undo(a,"mage"),true);
 assert.deepEqual(ui.cardProfiles(a,"mage"),before);
 assert.equal(ui.preferences.mode,"hunt");assert.equal(ui.preferences.autoCards,false);
 for(let i=0;i<10;i++)ui.update({priorities:{mage:["skill"+i]}});
 for(let i=0;i<8;i++)assert.equal(ui.undo(a,"mage"),true);
 assert.equal(ui.undo(a,"mage"),false);assert.deepEqual(ui.preferences.priorities.mage,["skill1"]);
});
test("adaptive FX ignores pauses and intentional FPS caps, steps down and recovers without writing quality",()=>{
 const v=options(),game={state:"playing"};
 function show(dt,n){for(let i=0;i<n;i++){v.now+=dt;v.survivorPresentationFrame(game)}}
 show(50,44);assert.equal(v.survivorVisualQuality(game),"mid");
 show(50,44);assert.equal(v.survivorVisualQuality(game),"low");
 assert.equal(v.Be.fxQuality,"high");v.document.hidden=true;show(17,900);
 assert.equal(v.survivorVisualQuality(game),"low");
 v.document.hidden=false;show(16,910);
 assert.equal(v.survivorVisualQuality(game),"high");
 v.Be.fpsCap=true;v.Be.fpsLimit=30;show(34,300);
 assert.equal(v.survivorVisualQuality(game),"high");
 v.survivorUi.preferences.adaptiveFx=false;show(100,100);
 assert.equal(v.survivorVisualQuality(game),"high");
 v.survivorEndPresentation(game);
});
test("extended sessions recycle expired damage labels and retain draw order",()=>{
 const v=options(),numbers=[];
 let removed=0;
 const view={destroy(){removed++}},update=function(t){this.dead=(this.left-=t)<=0};
 for(let i=0;i<108000;i++){
   numbers.push({id:i,left:60,update,view});
   v.survivorTickNumbers(numbers,1);
 }
 assert.equal(removed,108000-59);
 assert.equal(numbers.length,59);
 assert.ok(numbers.every((n,i)=>n.id===108000-59+i));
 v.survivorTickNumbers(numbers,60);
 assert.equal(numbers.length,0);assert.equal(removed,108000);
});
test("smart stances respect priority, magic reach, melee, warnings and rune pursuit",()=>{
 const v=options(),boss={x:210,y:0,hp:50,def:{boss:"mvp"}};
 const g={time:0,player:{x:0,y:0},bounds:{x0:-500,x1:500,y0:-500,y1:500},basicAttack:"attack",stats:{},
   weapons:[{id:"bash",reach:()=>70},{id:"fire",reach:()=>320},{id:"shot",reach:()=>400}],
   loadout:{survivorCastRules:{fire:{priority:1}},survivorAttackRanks:{bash:5,fire:8,shot:4}},
   enemiesInRadius:()=>[boss],bosses:[boss]};
 const move=(mode="smart")=>soloMovement(g,mode,undefined,false,v.survivorPreferredDistance(g));
 assert.equal(move().x,0);
 boss.x=70;assert.ok(move().x<0);assert.equal(move("hunt").x,0);
 g.loadout.survivorCastRules={shot:{priority:1}};g.time++;
 boss.x=300;assert.equal(move().x,0);g.runes={huntReach:55};assert.ok(move("hunt").x>0);
 g.loadout.survivorCastRules={bash:{priority:1}};g.time++;
 assert.ok(move().x>0);boss.x=40;assert.equal(move().x,0);
 g.survivorBossWarnings=new Set([{x:36,y:0,r:120,enemy:boss}]);assert.ok(move().x<0);
 v.survivorUi.preferences.adaptiveRange=false;assert.equal(v.survivorPreferredDistance(g),undefined);
});
test("feedback audio uses the unlocked SFX bus, limits overlap, reuses samples and observes mute",()=>{
 const v=options(),playing=[],bus={gain:{value:1}};let builds=0,closed=0;
 const ctx={state:"running",currentTime:0,sampleRate:24000,
  createBuffer(n,size){builds++;return {getChannelData:()=>new Float32Array(size)}},
  createBufferSource:()=>({connect(x){assert.equal(x,bus)},disconnect(){closed++},start(){playing.push(this)}})};
 v.H={ctx,channels:new Map([["sfx",bus]]),silent:()=>false};
 for(const id of ["critical","boss","drop","hit"])for(let i=0;i<50;i++)v.survivorSoundCue(id);
 assert.equal(playing.length,3);
 for(let i=0;i<20;i++){ctx.currentTime++;v.survivorSoundCue("hit")}
 assert.equal(playing.length,6);assert.equal(builds,4);
 for(const p of playing)p.onended();assert.equal(closed,6);
 v.H.silent=()=>true;ctx.currentTime++;v.survivorSoundCue("critical");assert.equal(playing.length,6);
 v.H.silent=()=>false;v.survivorUi.preferences.impactSounds=false;v.survivorSoundCue("hit");assert.equal(playing.length,6);
});
