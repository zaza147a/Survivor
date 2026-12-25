import {test} from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {runInNewContext} from "node:vm";
const src=f=>readFileSync(new URL("./survivor-"+f,import.meta.url),"utf8");

test("hidden 3x throttled to one wake per second settles and retries before foreground",async()=>{
 const runtime=src("solo-runtime.js");
 let now=0,next=0,ticks=0,retries=0,settled=0;
 const tasks=new Map();
 const element={hidePopover(){}};
 const game={state:"playing",stageId:"prontera",script:{},advance(dt){
   assert.equal(dt,1/60);
   if(++ticks===10800){
     this.state="over";settled++;
     env.survivorSettle(this,"hero",false,true);
   }
 }};
 const env={W:game,document:{hidden:true,getElementById:()=>element,querySelector:()=>null},
   Be:{autoPause:true},er:false,qc:3,Is:{STEP:1/60},performance:{now:()=>now},
   survivorNormalRun:()=>true,survivorCardRun:()=>true,survivorUi:{preferences:{retry:true,autoCards:true}},
   NV(){},survivorCloseMonsterInfo(){},survivorOfferOffline(){},st:id=>({id}),gi:()=>true,cl(){},ve(){},
   setTimeout(fn,delay){tasks.set(++next,{fn,due:now+delay});return next},clearTimeout(id){tasks.delete(id)},
   Zi(c,_,options,stage){
     assert.equal(c.id,"hero");assert.equal(stage,"prontera");
     retries++;env.W={...game,state:"playing"};
     env.startAgain(env.W,options);
   }};
 runInNewContext("let survivorRetryTarget=null,survivorRetryTimer=0;const survivorRetryTotals=new WeakMap();"+
    runtime.slice(runtime.indexOf("const survivorRetrySeconds="),runtime.indexOf("// Captain, map picker"))+
    "function startAgain(g,o){survivorClockStart(g,survivorRetrySeconds.get(o))}",env);
 env.survivorClockStart(game);
 for(let i=1;i<=65;i++){
   now=i*1000;
   for(const [id,t] of [...tasks])if(t.due<=now){tasks.delete(id);await t.fn()}
   if(i<=60)assert.equal(ticks,180*i);
 }
 assert.equal(settled,1);assert.equal(retries,1);assert.equal(ticks,11160);
 env.document.hidden=false;env.survivorClockVisibility();
 assert.equal(ticks,11160);assert.equal(tasks.size,0);
});

test("novice potion eligibility and costume stone sets",()=>{
 const potions=src("consumables.js"),wardrobe=src("wardrobe.mjs");
 const env={costumeJobs:JSON.parse(src("costume-stones.json"))};
 runInNewContext(potions.slice(potions.indexOf("function survivorSpeedPotions"),potions.indexOf("function survivorSpeedPotion("))+
  wardrobe.slice(0,wardrobe.indexOf("function materialCost")),env);
 for(const upperJob of [undefined,"super_novice_e","hyper_novice"]){
  const check=level=>env.survivorSpeedPotions({job:"super_novice",upperJob,level}).map(x=>x.allowed);
  assert.deepEqual([...check(39)],[true,false,false]);
  assert.deepEqual([...check(85)],[true,true,false]);
 }
 const ranks={ro_nv_breakthrough:5,ro_nv_transcendence:5,ro_nv_helpangel:1,ro_hn_breakinglimit:1,
   ro_hn_selfstudy_tatics:9,ro_hn_selfstudy_socery:10,ro_hn_jack_frost_nova:9,jupitel_thunder:10,ro_cr_trust:10};
 function apply(head,cloak){
   const stones={garment:cloak+"(披肩)",head_top:head+"(頭上)",head_mid:head+"(頭中)",head_low:head+"(頭下)"};
   const fx={};env.costumeApply(stones,fx,ranks);return fx;
 }
 const a="超級初學者石",b="終極初學者石";
 let fx=apply(a,a);
 assert.equal(fx.extra.skills.AB_JUDEX,15);assert.equal(fx.extra.skills.RK_WINDCUTTER,15);
 assert.equal(fx.extra.cast,15);assert.equal(fx.extra.hpRate,15);assert.equal(fx.extra.angelMagic,15);
 fx=apply(a,b);
 assert.equal(fx.affinity.magicDamageElement.all,12);assert.equal(fx.special.smatk,5);
 assert.equal(fx.extra.skills.HN_JACK_FROST_NOVA,10);assert.equal(fx.extra.skills.AB_JUDEX,undefined);
 fx=apply(a+"II",a);
 assert.equal(fx.flat.def,120);assert.equal(fx.flat.mdef,15);
 assert.equal(fx.extra.skills.RK_WINDCUTTER,40);assert.equal(fx.extra.skills.AB_JUDEX,40);
 fx=apply(a+"II",b+"II");
 assert.equal(fx.special.crate,5);assert.equal(fx.affinity.damageElement.all,12);
 assert.equal(fx.rates.meleeDamage,30);assert.equal(fx.rates.rangedDamage,15);
 assert.equal(fx.extra.skills.HN_DOUBLEBOWLINGBASH,15);assert.equal(fx.extra.skills.HN_MEGA_SONIC_BLOW,10);
 assert.equal(Object.keys(fx.affinity.magicAttackElement).length,7);
});