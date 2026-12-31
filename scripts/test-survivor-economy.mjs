import {test} from "node:test";
import assert from "node:assert/strict";
import {runInNewContext} from "node:vm";
import {readFileSync} from "node:fs";
import {soloSettings} from "./survivor-solo-controls.mjs";
const file=name=>readFileSync(new URL("./survivor-"+name,import.meta.url),"utf8");
const economy=file("economy.js");
test("inactive viewport honors lower user limits and immediately restores focused FPS",()=>{
  const doc={hidden:false,hasFocus:()=>false};
  const x={document:doc,survivorUi:{preferences:soloSettings({})}};
  runInNewContext(economy,x);
  assert.equal(x.survivorFrameLimit(0,true),30);
  assert.equal(x.survivorFrameLimit(60,false),20);
  assert.equal(x.survivorFrameLimit(15,true),15);
  doc.hasFocus=()=>true;
  assert.equal(x.survivorFrameLimit(0,true),0);
  assert.equal(x.survivorFrameLimit(60,false),60);
  doc.hidden=true;
  assert.ok(x.survivorQuietVisual());
  x.survivorUi.preferences=soloSettings({backgroundEconomy:false});
  assert.equal(x.survivorFrameLimit(60,true),60);
  assert.ok(!x.survivorQuietVisual());
});
test("background pacing halves worker wakes without losing simulation steps at any speed",()=>{
  const source=file("solo-runtime.js"),clock=source.slice(source.indexOf("const survivorRetrySeconds="),source.indexOf("function survivorSettle("));
  for(const speed of [1,2,3])for(const on of [false,true]){
    let next,now=0,ticks=0,wakes=0;
    const game={state:"playing",advance(s){if(s){assert.equal(s,1/60);ticks++}}};
    const ctx={document:{hidden:true},survivorUi:{preferences:soloSettings({backgroundEconomy:on})},
      W:game,er:false,Is:{STEP:1/60},qc:speed,Be:{autoPause:false},performance:{now:()=>now},NV(){},
      survivorCardRun:()=>true,survivorNormalRun:()=>true,setTimeout(fn,ms){next={fn,ms};return 1},clearTimeout(){next=null}};
    runInNewContext(economy+"\n"+clock,ctx);ctx.survivorClockStart(game);
    while(next&&now+next.ms<=10000){
      now+=next.ms;next.fn();wakes++;
      assert.ok(wakes<300);
    }
    assert.equal(ticks,600*speed);
    assert.equal(wakes,on?101:201);
    game.state="paused";
    assert.equal(ctx.survivorWakeInterval(game),on?300:50);
    ctx.document.hidden=false;ctx.survivorClockVisibility();
    assert.equal(ticks,600*speed);
  }
});
