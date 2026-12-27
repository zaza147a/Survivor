import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";

const source=readFileSync(new URL("survivor-cosmetics.js",import.meta.url),"utf8");
function display(){
  const calls=[],strs=new Map();
  let clock=0;
  const state={fxOpacity:1,footprint:"blue",fxQuality:"high"};
  const game={player:{x:0,y:0},time:1,fxLayer:{addChildAt(){}}};
  const render=runInNewContext(source+"\nsurvivorRenderSteps",{
    performance:{now:()=>clock},document:{hidden:false},Be:state,be:class {destroy(){}},
    re:{strs,str(id){
      calls.push(id);
      const e=strs.get(id);
      if(id.endsWith("_bottom"))e.data.ready=true;
    }}
  });
  return {state,strs,calls,frame(ms){clock=ms;render(game)}};
}
test("footprint retries use real time, stop after three retries, and skip the healthy layer",()=>{
  const {calls,frame}=display();
  for(const [ms,attempts] of [[0,1],[499,1],[500,2],[501,2],[1500,2],[1501,3],[1502,3],[3502,4],[5000,4],[60000,4]]){
    frame(ms);
    assert.equal(calls.filter(id=>id==="step_nyar_blue").length,attempts);
    assert.equal(calls.filter(id=>id==="step_nyar_blue_bottom").length,1);
  }
});
test("footprints respect pending loads and discard retries after switch, disable or recovery",()=>{
  for(const mode of ["switch","disable","ready"]){
    const {calls,frame,strs,state}=display();
    frame(0);
    const e=strs.get("step_nyar_blue");
    e.loading=Promise.resolve();
    frame(550);
    e.loading=null;
    if(mode==="switch")state.footprint="bare";
    if(mode==="disable")state.fxOpacity=0;
    if(mode==="ready")e.data.ready=true;
    frame(600);frame(10000);
    assert.equal(calls.length,2);
  }
});
