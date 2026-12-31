import {test} from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {runInNewContext} from "node:vm";
import {soloMovement} from "./survivor-solo-controls.mjs";
import {frameReport} from "./survivor-frame-report.mjs";

test("frame time report counts complete seconds, stalls and tail latency",()=>{
  const report=frameReport([...Array(200).fill(20),1100]);
  assert.deepEqual(report.seconds,[50,50,50,50,0]);
  assert.equal(report.worstFps,0);
  assert.equal(report.over50Ms,1);
  assert.equal(report.p95Ms,20);
  assert.equal(report.p99Ms,20);
  assert.equal(frameReport([...Array(97).fill(50),60,70,80]).p99Ms,70);
  assert.throws(()=>frameReport([16,17]));
});

test("smart escapes a pincer in either orientation and respects blocked directions",()=>{
  for(const sign of [-1,1]){
    const foes=[[-50,0],[59,-8],[59,0],[59,8]].map(([x,y])=>({x:x*sign,y,hp:10}));
    const game={time:0,player:{x:0,y:0},bounds:{x0:-250,x1:250,y0:-250,y1:250},
      pickups:[],enemiesInRadius:()=>foes};
    const v=soloMovement(game,"smart");
    assert.ok(Math.min(...foes.map(e=>Math.hypot(e.x-v.x*24,e.y-v.y*24)))>55);
    game.walk={resolve:(a,b,x,y)=>y>0?[0,0]:[x,y]};
    assert.ok(soloMovement(game,"smart").y<0);
    game.walk=null;
    for(const e of foes.slice(1))e.dead=true;
    assert.equal(soloMovement(game,"smart").x,sign);
    assert.equal(soloMovement(game,"hunt").x,0);
  }
});

// Deterministic CPU workload. The fake renderer counts native pose requests,
// not presented frames. Hardware timing is reported separately, never gated.
test("32 simultaneous STR fields keep all visible frames without redundant poses",()=>{
  const src=readFileSync(new URL("./survivor-upper.js",import.meta.url),"utf8");
  const data={ready:true,fps:12,layers:[{tex:[1],keys:Array.from({length:12},(_,f)=>({t:0,f,c:[0,0,0,255]}))}]};
  const g={time:0,fxRoom:()=>true,fx:[],addFx(f){this.fx.push(f)}};
  let calls=0,alive=true;
  const ctx={re:{strs:new Map([["field",{data}]])},xt:()=>({data,end:12,built:false,
    update(){calls++;this.built=true;this.pose=Math.floor(this.t*.012);return false}})};
  runInNewContext(src.slice(src.indexOf("const survivorFieldFrames="),src.indexOf("function upperVisualSeconds")),ctx);
  for(let i=0;i<32;i++)ctx.survivorFieldLoop(g,{x:i,y:0},"field",10,()=>alive);
  assert.equal(g.fx.length,32);
  const start=performance.now();
  for(let tick=0;tick<600;tick++){
    g.time=tick/60;
    for(const fx of g.fx){
      assert.equal(fx.update(1000/60),false);
      assert.equal(fx.pose,Math.floor(g.time*12)%12);
    }
  }
  const elapsed=performance.now()-start;
  console.log("COMBAT_FX_PERF",JSON.stringify({fields:32,ticks:600,poseCalls:calls,elapsedMs:+elapsed.toFixed(2)}));
  assert.equal(calls,32*120);
  const fx=g.fx[0];
  fx.built=false;
  fx.update(0);
  assert.equal(calls,32*120+1);
  alive=false;
  assert.equal(fx.update(0),true);
  alive=true;g.time=10;
  assert.equal(fx.update(0),true);
});
