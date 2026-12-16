import assert from "node:assert/strict";
import {readySourceMaps,adaptSourceMapExpedition,pickSourceMonster,ordinaryMonsterGrowth} from "./survivor-expedition.mjs";
const candidates=[{region:"r",id:"a",name:"Map",monsters:[{id:1,nativeId:"a",level:2,weight:60,cardIds:[10],class:"Normal"},{id:2,nativeId:"b",level:5,weight:30,cardIds:[11],class:"Normal"},{id:3,nativeId:"c",level:9,weight:10,cardIds:[12],class:"Boss",mvp:true},{id:4,nativeId:"d",level:99,weight:100,cardIds:[13],class:"Normal"}]}];
assert.deepEqual(readySourceMaps(candidates,"r"),[]);
const sources=readySourceMaps(candidates,"r",{monsterReady:()=>true,cardReady:id=>id!==13});
assert.deepEqual(sources[0].range,[2,5]);
const base={map:"scene",runLength:300,waves:[{from:0,to:300,pool:["old"],maxAlive:100,perSecond:5}],bosses:[{id:"oldboss",t:300}]};
const script=adaptSourceMapExpedition(base,"r",sources,{sourceId:"a",finalId:"c"});
assert.equal(script.map,"scene");assert.deepEqual(script.waves[0].pool,["a","b"]);assert.deepEqual(script.bosses,[{id:"c",t:600}]);assert.equal(script.survivorSourcePlan.final.kind,"mvp");assert.equal(script.runLength,600);
assert.equal(pickSourceMonster(sources[0].monsters,()=>0),"a");assert.equal(pickSourceMonster(sources[0].monsters,()=>.7),"b");
for(const [seconds,scale] of [[-1,1],[0,1],[60,1.07],[300,1.35],[600,1.7],[900,1.7]])
  assert.equal(ordinaryMonsterGrowth(seconds),scale);
assert.throws(()=>ordinaryMonsterGrowth(NaN));
assert.throws(()=>adaptSourceMapExpedition(base,"r",sources,{sourceId:"bad"}));
console.log("source-map expedition tests passed");
