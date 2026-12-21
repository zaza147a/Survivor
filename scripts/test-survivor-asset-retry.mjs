import test from "node:test";
import assert from "node:assert/strict";
import vm from "node:vm";
import {readFileSync} from "node:fs";
const src=readFileSync(new URL("survivor-solo-runtime.js",import.meta.url),"utf8");
function fixture(cancel=false){
  const delays=[],requests=[],window=new EventTarget(),buttons=new Set();
  const label={textContent:"進場",after:b=>buttons.add(b)};
  const env=vm.createContext({window,console:{warn(){}},
    document:{createElement:()=>({remove(){buttons.delete(this)}})},
    clearTimeout(){},setTimeout(fn,ms){
      delays.push(ms);
      queueMicrotask(()=>cancel?[...buttons][0].onclick():fn());
    }});
  vm.runInContext(src.slice(src.indexOf("async function survivorLoadBattleAssets"),src.indexOf("function survivorScheduleRetry")),env);
  const sheets={a:{loaded:true},b:{loaded:false},c:{loaded:false}};
  const manager={sheetInfo:id=>sheets[id],
    async loadMap(){if(!requests.length)throw Error("timeout")},
    async loadSheets(ids){
      requests.push([...ids]);
      if(requests.length===1)throw Error("timeout");
      sheets.b.loaded=true;
      if(requests.length===8)sheets.c.loaded=true;
    }};
  return {delays,requests,buttons,label,run:()=>env.survivorLoadBattleAssets(manager,"map",["a","b","b","c"],label)};
}
test("battle entry retries rejected and silently incomplete sheets without restarting the run",async()=>{
  const f=fixture();
  assert.equal(await f.run(),true);
  assert.deepEqual(f.delays,[1000,2000,4000,8000,16000,30000,30000]);
  assert.deepEqual(f.requests,[["b","c"],["b","c"],...Array(6).fill(["c"])]);
  assert.equal(f.buttons.size,0);
  assert.equal(f.label.textContent,"進場");
});
test("manual cancellation removes retry UI and prevents another request",async()=>{
  const f=fixture(true);
  assert.equal(await f.run(),false);
  assert.equal(f.buttons.size,0);
  assert.equal(f.requests.length,1);
});
