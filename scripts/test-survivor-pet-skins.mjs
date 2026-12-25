
import test from "node:test";
import assert from "node:assert/strict";
import {petSkinDraw,petSkinCatalog} from "./survivor-pets.mjs";
import {capsuleTable} from "./survivor-capsule.mjs";
const mobs={a:{name:"A"},b:{name:"B"},c:{name:"C"},again:{sprite:"a"},bad:{name:"Missing"}};
const pool=petSkinCatalog(mobs,{1:{},2:{Modes:{Mvp:true}},3:{Class:"Boss"}},{a:1,b:2,c:3,again:1,bad:1},key=>key!=="bad");
test("skin roster deduplicates art, skips bosses and missing sprites and registers both pope looks",()=>{
 assert.deepEqual(pool.normal.map(x=>x.sprite),["a"]);
 assert.deepEqual(pool.mvp.map(x=>x.sprite),["b","mer_pope_normal","mer_pope_casual"]);
});
test("skin machine uses 5% then 10%, repeats, no pity or pet changes",()=>{
 const wallet={mvpCapsules:100,capsuleState:{pet:{misses:99,born:{p:100},essence:5},misses:149,petLook:"a",petSkins:{a:true}}};
 const orig=structuredClone(wallet);
 const draw=(...values)=>petSkinDraw(wallet,1,pool,capsuleTable,()=>values.shift());
 const normal=draw(.04999,.10,0);
 assert.equal(normal.results[0].duplicate,true);
 assert.equal(normal.next.mvpCapsules,99);assert.equal(normal.next.capsuleState.petLook,"a");
 assert.equal(draw(.05,0).results[0].side,"1001256");
 assert.equal(draw(0,.0999,.999).results[0].skin.sprite,"mer_pope_casual");
 const {results,next}=petSkinDraw(wallet,100,pool,capsuleTable,()=>0);
 assert.equal(results.length,100);assert.equal(next.mvpCapsules,0);
 assert.equal(results.filter(r=>r.duplicate).length,99);
 assert.equal(next.capsuleState.misses,149);assert.deepEqual(next.capsuleState.pet,wallet.capsuleState.pet);
 assert.deepEqual(wallet,orig);
 assert.throws(()=>petSkinDraw(next,1,pool,capsuleTable));
});
test("every side reward keeps its original relative weight",()=>{
 const sides=capsuleTable.filter(([k])=>k!=="頭獎"),total=sides.reduce((v,[,n])=>v+n,0);
 const counts={};
 for(let i=0;i<total;i++){
  const rolls=[.8,(i+.5)/total];
  const {next,results}=petSkinDraw({mvpCapsules:1},1,pool,capsuleTable,()=>rolls.shift());
  const k=results[0].side;counts[k]=(counts[k]??0)+1;assert.equal(next.capsuleState.bag[k],1);
 }
 assert.deepEqual(counts,Object.fromEntries(sides));
});

test("both uploaded pope looks have eight usable directions and no small icon frames",async()=>{
 const {readFileSync}=await import("node:fs");
 for(const name of ["mer_pope_normal","mer_pope_casual"]){
  const dir=new URL("../client/assets/sprites/",import.meta.url);
  const sheet=JSON.parse(readFileSync(new URL(name+".json",dir),"utf8"));
  const png=readFileSync(new URL(sheet.image,dir));
  for(const [x,y,w,h] of sheet.frames){
   assert.ok(w>24 && h>24 && x+w<=png.readUInt32BE(16) && y+h<=png.readUInt32BE(20));
  }
  for(const action of ["idle","walk"]){
   const {dirs,sounds}=sheet.actions[action];assert.deepEqual(sounds,{});
   assert.equal(dirs.length,8);
   for(const seq of dirs)assert.ok(seq.length>=(action==="walk"?8:1)&&seq.every(i=>sheet.frames[i]));
  }
 }
});
