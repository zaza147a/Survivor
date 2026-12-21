import test from "node:test";
import assert from "node:assert/strict";
import vm from "node:vm";
import {readFileSync} from "node:fs";
const src=readFileSync(new URL("survivor-stage.inc",import.meta.url),"utf8");
function fixture(cancel=false){
  const delays=[],requests=[],window=new EventTarget(),buttons=new Set();
  const label={textContent:"進場",after:b=>buttons.add(b)};
  const overlay={querySelector:key=>key===".loading-text"?label:{}};
  const env=vm.createContext({window,console:{warn(){}},ve(){},os(){},
    re:{maps:new Map(),mapLoads:new Map()},
    document:{getElementById:()=>overlay,createElement:()=>({style:{},children:[],append(b){this.children.push(b)},remove(){buttons.delete(this)}})},
    clearTimeout(){},setTimeout(fn,ms){
      if(!buttons.size)return;
      delays.push(ms);
      queueMicrotask(()=>cancel?[...buttons][0].children[1].onclick():fn());
    }});
  vm.runInContext(src,env);
  const sheets={a:{loaded:true},b:{loaded:false},c:{loaded:false}};
  const manager={sheetInfo:id=>sheets[id],
    async loadMap(){if(!requests.length)throw Error("timeout")},
    async loadSheets(ids){
      requests.push([...ids]);
      if(requests.length===1)throw Error("timeout");
      sheets.b.loaded=true;
      if(requests.length===8)sheets.c.loaded=true;
    }};
  return {delays,requests,buttons,label,run:()=>env.survivorStageAssets("id","name","map",[()=>true,()=>manager.loadMap(),()=>env.survivorLoadBattleSheets(manager,["a","b","b","c"]),()=>true])};
}
test("battle entry retries rejected and silently incomplete sheets without restarting the run",async()=>{
  const f=fixture();
  assert.ok(await f.run());
  assert.deepEqual(f.delays,[1000,2000,4000,8000,16000,30000,30000]);
  assert.deepEqual(f.requests,[["b","c"],["b","c"],...Array(6).fill(["c"])]);
  assert.equal(f.buttons.size,0);
  assert.equal(f.label.textContent,"正在進入name…");
});
test("manual cancellation removes retry UI and prevents another request",async()=>{
  const f=fixture(true);
  assert.equal(await f.run(),null);
  assert.equal(f.buttons.size,0);
  assert.equal(f.requests.length,1);
});
test("map faces use the packed portrait without requesting the actor sheet",()=>{
  const env=vm.createContext({Xe:{boss:{sprite:"monster"}},re:{manifest:{mapFaces:{ids:{monster:33,poring:0},cols:32,rows:3,file:"faces.webp"}}},Tt:()=>""});
  vm.runInContext(src,env);
  assert.match(env.survivorMapFace("boss",40),/assets\/faces.webp.*-40px -40px/);
  assert.match(env.survivorMapFace("poring"),/assets\/faces.webp/);
  assert.equal(env.survivorMapFace("unknown"),"?");
});
test("map stays covered through the first world and HUD draw, without ticking combat",async()=>{
  let now=10;
  const calls=[];
  const game={world3d:{whenReady:async()=>{},renderer:{getContext:()=>gl}},renderWorld(){
    assert.ok(this.world3d.survivorOpening);calls.push("world");
  }};
  const gl={fenceSync:()=>1,flush(){},isContextLost:()=>false,TIMEOUT_EXPIRED:1,
    clientWaitSync(f,flags,timeout){assert.equal(timeout,0);return now<42?1:2},deleteSync(){calls.push("cleanup")}};
  const clock={game,seconds:2};
  const env=vm.createContext({W:game,document:{hidden:false},performance:{now:()=>now},survivorClock:clock,
    setTimeout(fn,ms){now+=ms;fn()},H:{},gt:()=>calls.push("show"),ve:()=>calls.push("hide"),
    yt:{update:()=>calls.push("hud")},Es:{render:()=>calls.push("overlay")}});
  vm.runInContext(src,env);
  await env.survivorOpenMap(game);
  assert.deepEqual(calls,["show","world","hud","overlay","cleanup","hide"]);
  assert.equal(clock.last,42);assert.equal(clock.skip,true);assert.equal(clock.seconds,2);
  assert.equal(game.world3d.survivorOpening,false);
  calls.length=0;
  const entering=env.survivorOpenMap(game);env.W=null;
  await entering;
  assert.deepEqual(calls,["show"]);
  assert.equal(game.world3d.survivorOpening,false);
  gl.clientWaitSync=()=>1;
  await env.survivorWaitForDraw(gl);
  assert.ok(now>=1542&&now<1560);
  assert.equal(calls.at(-1),"cleanup");
});
test("audio prioritizes current mobs and skips other maps even on quick changes",async()=>{
  const sheet=key=>({actions:{attack:{sounds:{0:key,1:key}}}});
  const sheets=new Map([["poring",sheet("pink")],["drops",sheet("orange")],["crab",sheet("sea")]]);
  const Ma={sheets,sheetInfo:id=>sheets.get(id),sounds:new Map(["sea","pink","orange","hit","bell"].map(k=>[k,k]))};
  const method=readFileSync(new URL("survivor-map-audio.inc",import.meta.url),"utf8");
  const player=vm.runInNewContext("new (class {"+method+"})()",{Ma});
  const calls=[],pending=[];
  Object.assign(player,{loading:new Map(),buffers:new Map(),loadBuffer(id){
    calls.push(id);
    const p=new Promise(resolve=>pending.push(resolve));this.loading.set(id,p);return p;
  }});
  player.warmScene(["crab"]);assert.equal(calls.length,0);
  player.ctx={};player.warmScene(["poring","poring"]);
  assert.deepEqual(calls,["pink","hit"]);
  player.warmScene(["crab"]);player.warmScene(["drops"]);
  pending.shift()();await new Promise(setImmediate);
  assert.deepEqual(calls,["pink","hit","orange"]);
  pending.shift()();await new Promise(setImmediate);
  assert.deepEqual(calls,["pink","hit","orange","bell"]);
  for(const done of pending)done();
});
test("scene transition holds only speculative audio and resumes the current queue",async()=>{
  const calls=[],timers=new Map();
  const Ma={sheets:new Map(),sounds:new Map(["a","b","c"].map(k=>[k,k]))};
  const src=readFileSync(new URL("survivor-map-audio.inc",import.meta.url),"utf8");
  const audio=vm.runInNewContext("new (class {"+src+"})()",{Ma,setTimeout(fn,ms){timers.set(fn,ms);return fn},clearTimeout(fn){timers.delete(fn)}});
  Object.assign(audio,{ctx:{},buffers:new Map(),loading:new Map(),async loadBuffer(key){calls.push(key)}});
  audio.warmScene();
  audio.holdSceneAudio();audio.holdSceneAudio();
  await new Promise(setImmediate);
  assert.deepEqual(calls,["a","b"]);
  assert.deepEqual([...timers.values()],[4500]);
  await audio.loadBuffer("player");
  timers.keys().next().value();
  assert.deepEqual(calls,["a","b","player","c"]);
});
test("map audio starts before sheet loading and cannot block entry",async()=>{
  const log=[];
  const env=vm.createContext({H:{warmScene(ids,preload){log.push([ids.join(),preload]);return new Promise(()=>{})}},
    setTimeout(fn,ms){log.push(ms);queueMicrotask(fn)},clearTimeout(){}});
  vm.runInContext(src,env);
  const manager={sheetInfo:id=>({loaded:true}),async loadSheets(){log.push("sheets")}};
  await env.survivorLoadBattleSheets(manager,["poring"],["poring","elsewhere"]);
  assert.deepEqual(log,[["poring",true],"sheets",350]);
});
