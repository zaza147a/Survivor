import {test} from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {runInNewContext} from "node:vm";
const src=f=>readFileSync(new URL("./survivor-"+f,import.meta.url),"utf8");

test("hidden raid retries without a page timer, stale worker replies cannot restart a run",async()=>{
 const runtime=src("solo-runtime.js");
 let worker,now=0,started=0;
 const game={stageId:"thor_v03",script:{survivorExpedition:{sourceId:"thor_v03"}}};
 const env={W:game,document:{hidden:true,getElementById:()=>({})},Blob,URL,Be:{autoPause:false},
   survivorUi:{preferences:{retry:true}},performance:{now:()=>now},st:id=>({id}),gi:()=>true,cl(){},ve(){},
   setTimeout:()=>1,clearTimeout(){},Worker:class{
    constructor(){worker=this}
    postMessage(delay){this.delay=delay}
    terminate(){this.closed=true}
   },Zi(c,_,options){started++;assert.equal(options.survivorExpedition.sourceId,"thor_v03")}};
 runInNewContext("let survivorRetryTarget={game:W,characterId:'hero'},survivorRetryTimer=0;const survivorRetryTotals=new WeakMap();"+
    runtime.slice(runtime.indexOf("const survivorRetrySeconds="),runtime.indexOf("// Captain, map picker")),env);
 env.survivorScheduleRetry();
 const old=worker;
 env.survivorScheduleRetry();
 assert.ok(old.closed);
 old.onmessage();
 assert.equal(started,0);
 assert.equal(worker.delay,3000);
 now=3000;
 worker.onmessage();
 worker.onmessage();
 assert.equal(started,1);
 assert.ok(worker.closed);
});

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
test("class stones respect slots, learned rank steps and cloak identity",()=>{
 const env={costumeJobs:JSON.parse(src("costume-stones.json"))};
 const wardrobe=src("wardrobe.mjs");
 runInNewContext(wardrobe.slice(0,wardrobe.indexOf("function materialCost")),env);
 const run=(head,cloak,ranks)=>{
  const fx={};
  env.costumeApply({head_top:head+"(頭上)",head_mid:head+"(頭中)",head_low:head+"(頭下)",garment:cloak+"(披肩)"},fx,ranks);
  return fx;
 };
 for(const rank of [0,1,2,5,9,10]){
  const fx=run("叛亂者石II","夜行使石II",{ro_nw_p_f_i:rank,ro_rl_p_alter:5,ro_rl_heat_barrel:5,ro_rl_s_storm:5});
  assert.equal(fx.extra.fixed??0,100*Math.floor(rank/2));
  assert.equal(fx.affinity?.damageSize?.all??0,3*Math.floor(rank/2));
  assert.equal(fx.special.crate,3);assert.equal(fx.extra.skills.RL_HAMMER_OF_GOD,35);
  assert.equal(fx.extra.skills.NW_MIDNIGHT_FALLEN,15);
  assert.equal(fx.extra.skills.NW_WILD_SHOT,10);
  assert.equal(fx.extra.skills.NW_MAGAZINE_FOR_ONE,10);
  const m=run("機械工匠石II","機甲神匠石II",{ro_mt_twoaxedef:rank,ro_nc_trainingaxe:rank,ro_nc_researchfe:rank,ro_nc_axetornado:5});
  assert.equal(m.extra.delay??0,Math.floor(rank/2));
  assert.equal(m.affinity?.damageSize?.all??0,3*Math.floor(rank/2));
  assert.equal(m.extra.skills.NC_POWERSWING,50);assert.equal(m.extra.skills.MT_POWERFUL_SWING,15);
  assert.equal(m.rates?.meleeDamage??0,2*rank);
 }
 const gun=run("叛亂者石II","叛亂者石",{ro_rl_p_alter:5,ro_rl_s_storm:5});
 assert.equal(gun.extra.skills.RL_HAMMER_OF_GOD,80);
 assert.equal(gun.extra.skills.RL_R_TRIP,40);
 assert.equal(gun.extra.skills.RL_BANISHING_BUSTER,45);
 assert.equal(gun.extra.skills.NW_WILD_SHOT,undefined);
 const cat=run("召喚師石II","魂靈師石II",{ro_sh_mystical_creature_mastery:9,ro_sh_colors_of_hyun_rok:5,ro_su_freshshrimp:5});
 assert.equal(cat.affinity.magicDamageRace.all,12);assert.equal(cat.extra.skills.SH_HYUN_ROK_SPIRIT_POWER,10);
 assert.equal(cat.special.smatk,3);assert.equal(cat.extra.fixed,500);
 const soul=run("獵靈士石II","契靈士石II",{ro_sp_spa:5,ro_soa_talisman_of_soul_stealing:5});
 assert.equal(soul.extra.skills.SP_SPA,15);assert.equal(soul.extra.fixed,500);
 assert.equal(soul.extra.skills.SOA_TALISMAN_OF_SOUL_STEALING,20);
 assert.equal(run("獵靈士石","契靈士石",{ro_soa_circle_of_directions_and_elementals:5,ro_sp_swhoo:5}).affinity.magicDamageSize.all,15);
 assert.equal(run("大主教石II","樞機主教石II",{}).extra.skills.CD_DIVINUS_FLOS,15);
 assert.equal(run("月影忍者石","疾風忍者石",{ro_ss_tokedasu:5}).extra.cast,15);
 assert.equal(run("妖術師石","元素支配者石",{ro_em_spell_enchanting:5}).affinity.magicDamageElement.all,15);
});
