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

const effectSource=readFileSync(new URL("survivor-skill-effects.js",import.meta.url),"utf8");
function cueFixture(){
  let paths=0;
  class Layer {
    children=[];
    position={set:(x,y)=>{this.x=x;this.y=y}};
    scale={set:k=>{this.size=k}};
    addChild(child){this.children.push(child);child.parent=this}
    destroy({children}){
      assert.equal(children,true);
      this.parent.children.splice(this.parent.children.indexOf(this),1);
    }
    poly(vertices){assert.ok(vertices.every(Number.isFinite));paths++;return this}
    fill(){return this}
    clone(){return new Layer()}
  }
  const motion={matches:false},ctx={
    survivorRenewal:{},runeCatalog:[],no:Layer,be:Layer,document:{hidden:false},matchMedia:()=>motion,
    Be:{fxQuality:"high",fxOpacity:1},tt:false,ge:()=>assert.fail("combat roll"),
    renewalCanonicalElement:v=>v[0].toUpperCase()+v.slice(1)
  };
  const api=runInNewContext("Math.random=()=>{throw Error('random')};\n"+effectSource+
    "\n;({hit:survivorSkillHitCue,render:survivorRenderSkillCues,cast:survivorSupportCue,lists:survivorCueLists})",ctx);
  const g={time:1,player:{x:-40,y:70},fx:Object.freeze([]),fxLayer:new Layer(),fxRoom:optional=>optional===true,
    screenPos:(x,y,lift)=>({x,y:y-lift}),pixelScale:()=>1,world3d:{project:(x,y)=>({x,y:-y})}};
  const e={x:10,y:20},skill=(src,key,tier=4)=>ctx.survivorRenewal[src]={key,tier};
  const hit=(h,r)=>api.hit(g,e,Object.freeze(h),r),draw=()=>api.render(g);
  return {g,e,ctx,motion,skill,draw,hit,cast:s=>api.cast(g,s),list:()=>api.lists.get(g.fxLayer)??[],paths:()=>paths};
}

test("fourth job hit accents snapshot direction, use real elements and share their shapes",()=>{
  const {g,e,skill,hit,draw,list,paths,cast}=cueFixture();
  skill("a","CD_LEX_EXPIATRIX");skill("b","AG_ALL_BLOOM");skill("c","WL_COMET",3);
  hit({src:"c"});assert.equal(list().length,0);
  for(let i=0;i<80;i++)hit({src:"a",element:"neutral"});
  hit({src:"b",element:"fire"});hit({src:"b",element:"fire",survivorBloomFinale:true});
  hit({src:"extra",element:"water",survivorElementalBoltKey:"EM_FROZEN_HAIL"});
  cast({key:"BO_WOODENWARRIOR"});
  assert.deepEqual(Array.from(list(),c=>c.style+"/"+c.element),
    ["sword/Neutral","bloom/Fire","burst/Fire","bolt/Water","grove/Leaf"]);
  assert.equal(list()[3].angle,Math.PI/4);
  assert.equal(paths(),0);
  g.player.x=92;e.x=37;g.time+=.15;draw();
  assert.equal(g.fxLayer.children.length,5);
  assert.equal(list()[0].view.x,10);assert.equal(list()[4].view.x,92);
  const count=paths();assert.ok(count>0);
  draw();assert.equal(paths(),count);
  g.time+=.6;draw();assert.equal(g.fxLayer.children.length,0);
  hit({src:"a",element:"holy"});draw();
  assert.equal(list()[0].element,"Holy");assert.equal(paths(),count);
  assert.equal(g.fx.length,0);
});

test("rune follow-ups never replay the base skill and respect the optional effect budget",()=>{
  for(const [quality,touch,cap] of [["high",false,9],["mid",false,5],["high",true,3]]){
    const {g,ctx,motion,skill,hit,draw,list}=cueFixture();
    ctx.Be.fxQuality=quality;ctx.tt=touch;
    skill("a","AG_ALL_BLOOM");
    hit({src:"a",runeEcho:true});hit({src:"a",runeEcho:true,runeReturn:true});
    assert.deepEqual(Array.from(list(),c=>c.style),["echo","return"]);
    for(let i=0;i<64;i++){
      skill(i,"WH_FRAGMENT_BOLT");hit({src:i,element:"wind"});
    }
    draw();assert.equal(g.fxLayer.children.length,cap);
    for(let i=0;i<25;i++)hit({src:"a",element:"fire",survivorBloomFinale:true});
    draw();assert.equal(g.fxLayer.children.length,cap);
    assert.equal(list().filter(c=>c.style==="burst").length,1);
    motion.matches=true;draw();assert.equal(g.fxLayer.children.length,0);
    const rune=()=>hit({src:"normal"},{id:1,tags:["法術"]});
    rune();motion.matches=false;ctx.Be.fxOpacity=0;rune();
    ctx.Be.fxOpacity=1;ctx.Be.fxQuality="low";rune();
    ctx.Be.fxQuality="high";ctx.document.hidden=true;rune();
    ctx.document.hidden=false;g.fxRoom=()=>false;rune();
    assert.equal(list().length,0);
    g.fxRoom=()=>true;rune();hit({src:"linked",runeLink:true},{id:0,tags:[]});
    assert.deepEqual(Array.from(list(),c=>c.style),["rune","link"]);
    g.time+=1;draw();assert.equal(list().length,0);
  }
});

test("the registry routes fourth job attacks and rune cores without changing combat state",()=>{
  const read=name=>readFileSync(new URL("survivor-"+name,import.meta.url),"utf8");
  const drRows=JSON.parse(read("druid.json"));
  const {g,ctx,hit,list,draw}=cueFixture();
  Object.assign(ctx,{drRows,survivorUpperData:{...JSON.parse(read("upper.json")),...drRows},
    we:{bash:{}},re:{icons:new Set()},survivorWeaponAttackKeys:new Set()});
  runInNewContext(read("upper.js")+"\n"+read("druid.js")+"\ndrSetup(drRows);survivorRegisterUpper()",ctx);
  ctx.runeCatalog=runInNewContext(read("rune-data.js")+"\nruneCatalog");
  const attacks=Object.values(ctx.survivorRenewal).filter(s=>s.tier===4&&s.kind==="attack");
  const cores=ctx.runeCatalog.filter(r=>r.tags.includes("傷害"));
  const once=(h,r)=>{
    hit(h,r);
    assert.equal(list().length,1,h.src);
    draw();g.time+=1;draw();
    assert.equal(g.fxLayer.children.length,0);
  };
  for(const s of attacks)once({src:s.id,element:"neutral"});
  for(const r of cores)once({src:"core"},r);
  assert.ok(attacks.length>=211&&cores.length>=378);
  console.log("SKILL_CUES_OK",attacks.length,cores.length);
});
