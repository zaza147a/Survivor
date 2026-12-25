import test from "node:test";
import assert from "node:assert/strict";
import {shadowPool,shadowDrop,shadowExchange,shadowChange,shadowGear,shadowStock,shadowApply,shadowOptions,shadowEnchant,shadowHammer} from "./survivor-shadow.mjs";
import {capsuleBalls,capsuleGearEffects,capsuleResistance} from "./survivor-capsule.mjs";
import book from "./survivor-shadow.json" with {type:"json"};
import res from "./survivor-resistance.json" with {type:"json"};
const c={id:"player",job:"rogue",advanced:true,rebirthJob:"rogue",upperJob:"abyss_chaser",level:250};
function effects(ids,r=10,character=c){
 const fx=capsuleGearEffects(character,[],{});
 shadowApply(character,ids.map(id=>({id,r})),fx);
 return fx;
}
test("shadow pool excludes all four exchange items",()=>{
 assert.equal(shadowPool.length,264);
 assert.equal(shadowDrop(()=>.001),null);
 shadowPool.forEach((id,i)=>{
   const rolls=[.00099,(i+.5)/shadowPool.length];
   assert.equal(shadowDrop(()=>rolls.shift()),id);
   assert.ok(!book[id].ball);
 });
 assert.equal(capsuleBalls.dawn[0],"純淨");
 const w={capsuleState:{bag:{master:1,dawn:1,clear:1}}};
 for(const id of [24792,24882,1270049])shadowExchange(w,id);
 assert.throws(()=>shadowExchange(w,24793));
 assert.deepEqual(w.raidMaterials,{24792:1,24882:1,1270049:1});
});
test("resistance and shared cap",()=>{
 assert.equal(Object.keys(res).length,185);
 assert.equal(Object.entries(res).filter(([id,row])=>Number(id)===row.ResistanceSource).length,35);
 for(const {Res,Mres} of Object.values(res))assert.ok(Res>0&&Mres>0);
 const {extra,special,traits}=effects([24882,1270049]);
 assert.equal(extra.fixed,600);assert.equal(extra.atk,75);
 assert.equal(special.patk,15);assert.equal(special.smatk,15);assert.equal(traits.POW,8);
 for(const magic of [false,true])assert.equal(capsuleResistance({...extra,enchantPierce:20},301,magic),150);
 assert.equal(capsuleResistance({enchantPierce:35,capsuleProcs:{argutus:true}},100,false),50);
});
test("3.0 six items required, 4.0 thresholds and masters",()=>{
 const five=[24812,24813,24814,24815,24792];
 assert.ok(!effects(five).extra.shadowResPierce);
 assert.equal(effects([...five,24793],9).extra.shadowResPierce,20);
 assert.equal(effects([...five,24793],9).extra.pen.defRace.all,100);
 assert.equal(effects([1270095,1270096,24792],9).extra.skills.ABC_DEFT_STAB,14);
 assert.equal(effects([1270095,1270096,24792],9).extra.shadowResPierce,10);
 assert.ok(!effects([1270095,1270096,24792],8).extra.shadowResPierce);
 assert.equal(effects([24993,24994,24793],9).extra.shadowMresPierce,10);
 assert.equal(effects([1270083,1270084,24792],9,{...c,upperJob:"inquisitor"}).extra.shadowResPierce,10);
});
test("two jobs, one item, no duplicate stock after save, enhancement",()=>{
 const other={...c,job:"knight",rebirthJob:"knight",upperJob:"dragon_knight"};
 let w={raidMaterials:{24792:1,1001253:6},capsuleState:{bag:{23926:2,23436:2}}};
 const stock=()=>shadowStock(w,c)[0];
 assert.throws(()=>shadowEnchant(w,c,stock(),0,"STR +5"),/精煉/);
 shadowHammer(w,c,stock(),true);assert.equal(stock().r,9);
 assert.throws(()=>shadowEnchant(w,c,stock(),0,"STR +5"),/精煉/);
 assert.equal(w.raidMaterials[1001253],6);
 shadowHammer(w,c,stock());
 shadowEnchant(w,c,stock(),0,"STR +5");shadowEnchant(w,c,stock(),1,"POW +3");
 assert.equal(w.raidMaterials[1001253],0);
 shadowChange(w,c,"weapon",stock());w=JSON.parse(JSON.stringify(w));
 assert.equal(shadowGear(w,other).weapon,undefined);
 shadowChange(w,other,"weapon",shadowStock(w,other)[0]);
 assert.equal(shadowGear(w,c).weapon.uid,shadowGear(w,other).weapon.uid);
 shadowChange(w,c,"weapon",null);
 assert.equal(shadowGear(w,other).weapon.r,10);
 assert.throws(()=>shadowHammer(w,c,stock(),true));
 assert.equal(shadowGear(w,other).weapon.r,10);
 assert.deepEqual(stock().lines,["STR +5","POW +3"]);
 assert.throws(()=>shadowHammer(w,c,stock()));
 assert.equal(w.capsuleState.bag[23436],1);assert.equal(w.capsuleState.bag[23926],1);
});
test("all pieces and available lines evaluate, no SP costs, clear without refunds",()=>{
 for(const [key,o] of Object.entries(book)){
   const id=Number(key),character={...c,upperJob:o.job??c.upperJob};
   for(const r of [0,7,9,10]){
     effects([id],r,character);
     for(const i of [0,1])for(const option of shadowOptions({id,r},i)){
       if(!option.paths.length)continue;
       const fx=capsuleGearEffects(character,[],{}),lines=[];
       lines[i]=option.label;
       shadowApply(character,[{id,r,lines}],fx);
       for(const path of option.paths)assert.ok(Number.isFinite(path.split(".").reduce((v,k)=>v?.[k],fx)),key+" "+path);
     }
   }
 }
 const w={raidMaterials:{1001253:15},capsuleState:{shadowStock:{"1270095-10":1}}},first=()=>shadowStock(w,c)[0];
 assert.throws(()=>shadowEnchant(w,c,first(),1,"POW +5"));
 shadowEnchant(w,c,first(),0,"CRI +5");shadowEnchant(w,c,first(),1,"POW +5");
 shadowEnchant(w,c,first(),0,null);assert.deepEqual(first().lines,[null,"POW +5"]);
 assert.equal(w.raidMaterials[1001253],0);
});
// Lock the 88.pdf pairings separately from the effect implementation.
test("3.0 all ten jobs: shield, glove, full set and independent +27 checks",()=>{
 for(const base of [24800,24804,24808,24812,24816,24820,24828,24832,24840,24860]){
   const actor={...c,upperJob:book[base].job};
   const pieces=[base,base+1,base+2,base+3];
   assert.match(book[base].description,/六件齊穿/);
   for(const [i,id] of pieces.entries()){
     const shield=i<2,master=shield?24793:24792;
     assert.match(book[id].description,shield?/大師神盾/ : /大師手套/);
     assert.equal(effects([id,master],0,actor).traits.POW,2);
     assert.equal(effects([id,master===24792?24793:24792],10,actor).traits,undefined);
   }
   for(const r of [0,8,9,10]){
     const all=effects([...pieces,24792,24793],r,actor);
     for(const v of Object.values(all.traits))assert.equal(v,8);
     for(const k of ["defRace","mdefRace"])assert.equal(all.extra.pen[k]?.all??0,r>=9?100:0);
     for(const k of ["shadowResPierce","shadowMresPierce"])assert.equal(all.extra[k],20);
     for(const missing of [...pieces,24792,24793])
       assert.equal(effects([...pieces,24792,24793].filter(id=>id!==missing),r,actor).extra.shadowResPierce,undefined);
   }
 }
});
test("4.0 skill targets, refinement steps and matching master thresholds",()=>{
 const sets=Object.entries(book).filter(([,o])=>o.group==="job4"||o.group==="universal");
 assert.equal(sets.length,168);
 for(const [key,o] of sets){
   const id=Number(key),actor={...c,upperJob:o.job??c.upperJob};
   for(let r=0;r<=10;r++){
     const fx=effects([id],r,actor);
     if(o.group==="job4"){
       const boost=Number(o.description.match(/傷害\s*\+(\d+)%/)[1]);
       const step=Number(o.description.match(/再(?:加)?\s*\+?\s*(\d+)%/)[1]);
       const stat=Number(o.description.match(/ATK\s*\+(\d+)(?![\d%])/)[1]);
       assert.equal(fx.extra[o.magic?"matk":"atk"],Math.floor(r/2)*stat,key);
       assert.equal(fx.flat.critical??0,/CRI\s*\+1/.test(o.description)?Math.floor(r/2):0,key);
       for(const k of o.skills)assert.equal(fx.extra.skills[k],boost+Math.floor(r/3)*step,key);
       assert.deepEqual(effects([id],r,{...actor,upperJob:"novice"}),effects([],0));
     }
   }
   if(!["armor","acc1"].includes(o.slot))continue;
   const partner=id===24999?1270000:id+1;
   const master=o.slot==="armor"?24793:24792;
   const pen=o.magic?"mdefRace":"defRace",res=o.magic?"shadowMresPierce":"shadowResPierce";
   const damage=(o.magic?"magicDamage":"damage")+(o.group==="job4"?"Size":"Element");
   for(const total of [14,15,17,18,19,20]){
     const fx=capsuleGearEffects(actor,[],{});
     shadowApply(actor,[{id,r:Math.floor(total/2)},{id:partner,r:Math.ceil(total/2)},{id:master,r:8}],fx);
     assert.equal(fx.affinity[damage]?.all??0,total<15?0:o.group==="job4"?7:5,key);
     assert.equal(fx.extra.pen[pen]?.all??0,total>=19&&[1270031,1270033].includes(id)?60:total>=18?50:0,key);
     assert.equal(fx.extra[res]??0,total>=19&&![1270031,1270033].includes(id)?10:0,key);
   }
   assert.equal(effects([id,partner,master===24792?24793:24792],10,actor).extra[res],undefined);
 }
});

test("hyper novice boots grant C.RATE starting at +9",()=>{
 const actor={...c,upperJob:"hyper_novice"};
 for(const r of [8,9,10])assert.equal(effects([8100014],r,actor).special.crate??0,r<9?0:2);
 for(const id of [8100013,8100014,8100015,8100016]){
   assert.ok(shadowPool.includes(id));
   assert.equal(shadowOptions({id,r:9},1).length,12);
 }
});
test("general and exchange items at every refine level",()=>{
 for(let r=0;r<=10;r++){
   const two=Math.floor(r/2),three=Math.floor(r/3);
   for(const pair of [[24661,24662],[24663,24664],[24665,24668],[24667,24666]]){
     const magic=pair[0]>=24665,fx=effects(pair,r);
     assert.equal(fx.extra.pen[magic?"mdefRace":"defRace"].all,10+two*2+(r>=9?100:0));
     assert.equal(fx.rates[magic?"matkRate":"atkRate"],2);
     assert.equal(fx.affinity[magic?"magicDamageRace":"damageRace"]?.all??0,r===10?6:0);
   }
   for(const pair of [[24675,24676],[24677,24678]]){
     const fx=effects(pair,r);
     assert.equal(fx.rates.matkRate,8);
     assert.equal(fx.affinity.magicAttackElement.all,2*two);
     assert.equal(fx.extra.cast??0,r===10?6:0);
     assert.equal(fx.affinity.magicDamageSize?.all??0,r===10?12:0);
   }
   for(const pair of [[24679,24680],[24681,24682]]){
     const fx=effects(pair,r);
     assert.equal(fx.rates.atkRate,8);
     for(const k of ["meleeDamage","rangedDamage"])assert.equal(fx.rates[k],2*two);
     assert.equal(fx.extra.hpRate??0,r===10?6:0);
     assert.equal(fx.affinity.damageElement?.all??0,r===10?12:0);
   }
   for(const pair of [[24763,24764],[24765,24766]]){
     const fx=effects(pair,r);
     assert.equal(fx.extra.hpRate,2*two-(r>=9?10:0)+(r===10?25:0));
     assert.equal(fx.traits.STA,2);
     for(const k of ["damageSize","magicDamageSize"])assert.equal(fx.affinity[k]?.all??0,r>=7?10:0);
   }
   const all=effects([24339,24340,24386,24733],r);
   assert.deepEqual(Object.values(all.stats),Array(6).fill(2*r));
   for(const k of ["damageSize","magicDamageSize","resistSize"])assert.equal(all.affinity[k].all,2*three);
   assert.equal(!!all.extra.noSizeFix,r===10);
   const master=effects([24792,24793],r);
   assert.equal(master.special.patk??0,r>=9?4:0);
   assert.equal(master.extra.hpRate??0,r>=7?6:0);
   assert.equal(master.affinity.magicAttackElement.all,2*two);
   const pair=effects([1270049,24882],r);
   assert.equal(pair.extra.fixed,200*three);
   assert.equal(pair.extra.hpRate,2*two);
   assert.equal(pair.extra.matk,15*two);
   assert.equal(pair.traits?.WIS??0,r>=7?8:0);
   for(const k of ["damage","magicDamage"]){
     assert.equal(pair.affinity[k+"Race"]?.all??0,r>=7?10:0);
     assert.equal(pair.affinity[k+"Class"]?.boss??0,r>=9?20:0);
   }
   for(const k of ["defRace","mdefRace"])assert.equal(pair.extra.pen[k]?.all??0,r===10?200:0);
 }
});
test("聖潔與光芒雙石三條必成、保留精煉、各槽扣款與實際套用",()=>{
 for(const id of [24882,1270049]){
  const w={raidMaterials:{1001253:30},capsuleState:{shadowStock:{[id+"-10"]:1}}},current=()=>shadowStock(w,c)[0];
  assert.throws(()=>shadowEnchant(w,c,current(),2,"POW +5"));
  for(const [i,label] of ["ATK +15","P.ATK +5","對首領魔物物理傷害% +10"].entries()){
   shadowEnchant(w,c,current(),i,label);
   assert.equal(w.raidMaterials[1001253],[25,15,0][i]);
  }
  const item=current(),fx=capsuleGearEffects(c,[],{}),plain=effects([id]);
  assert.equal(item.r,10);assert.equal(item.lines.length,3);
  shadowApply(c,[item],fx);
  assert.equal(fx.extra.atk-(plain.extra.atk??0),15);
  assert.equal(fx.special.patk-(plain.special.patk??0),5);
  assert.equal(fx.affinity.damageClass.boss-(plain.affinity.damageClass?.boss??0),10);
  assert.equal(shadowOptions(item,2).length,12);
  shadowEnchant(w,c,current(),1,null);assert.equal(current().lines[2],item.lines[2]);
  assert.throws(()=>shadowEnchant(w,c,current(),1,"POW +5"));
 }
});
test("職業咒語新滿值與舊存檔並存，非石頭不開第三槽",()=>{
 for(const [id,d] of Object.entries(book)){
  if(d.ball!=="clear"&&d.ball!=="dawn")assert.equal(shadowOptions({id,r:10},2).length,0);
  if(d.group!=="job4"&&d.ball!=="master")continue;
  assert.equal(shadowOptions({id,r:10},1).filter(x=>x.cost===10&&x.n===5).length,12);
  if(d.group==="job4"){
   const fx=capsuleGearEffects(c,[],{});shadowApply({...c,level:285,upperJob:d.job},[{id:+id,r:0,lines:[null,"RES +15"]}],fx);
   assert.equal(fx.special.res,15);
  }
 }
});
test("一般影子套裝、全能與無極逐件驗證兩欄滿值、扣費、精煉和效果",()=>{
 const ids=[24339,24340,24386,24733,24661,24662,24663,24664,24665,24666,24667,24668,24675,24676,24677,24678,24679,24680,24681,24682,24763,24764,24765,24766];
 for(const id of ids){
  const w={raidMaterials:{1001253:15},capsuleState:{shadowStock:{[id+"-10"]:1}}},item=()=>shadowStock(w,c)[0];
  const first=shadowOptions(item(),0),second=shadowOptions(item(),1);
  assert.equal(first.filter(x=>x.paths.length).length,20);
  assert.ok(first.every(x=>x.cost===5)&&second.every(x=>x.cost===10));
  assert.deepEqual(second.map(x=>x.label),["C.RATE +5","H.PLUS +10","POW +5","CON +5","WIS +5","SPL +5","CRT +5","STA +5","P.ATK +2","S.MATK +2","RES +15","MRES +15"]);
  assert.deepEqual(shadowOptions(item(),2),[]);
  assert.throws(()=>shadowEnchant(w,c,item(),1,"RES +15"));
  shadowEnchant(w,c,item(),0,"ATK +15");
  assert.equal(w.raidMaterials[1001253],10);
  assert.throws(()=>shadowEnchant(w,c,item(),1,"RES +5"));
  shadowEnchant(w,c,item(),1,"RES +15");
  assert.equal(w.raidMaterials[1001253],0);
  assert.equal(item().r,10);
  const fx=capsuleGearEffects(c,[],{}),plain=effects([id]);
  shadowApply(c,[item()],fx);
  assert.equal(fx.extra.atk-(plain.extra.atk??0),15);
  assert.equal(fx.special.res-(plain.special.res??0),15);
 }
});

test("Night Watch spiral and wild gun pairs and shared ninja variants",()=>{
 const actor={...c,upperJob:"night_watch"};
 const fx=effects([24926,24927,24928,24929,24792,24793],9,actor);
 for(const k of ["NW_SPIRAL_SHOOTING","NW_MAGAZINE_FOR_ONE","NW_ONLY_ONE_BULLET","NW_WILD_SHOT"])assert.equal(fx.extra.skills[k],14,k);
 assert.equal(fx.special.crate,2);assert.equal(fx.flat.critical,22);
 assert.equal(fx.extra.shadowResPierce,20);assert.equal(fx.affinity.damageSize.all,14);
 for(const upperJob of ["shinkiro","shiranui"]){
  const ninja={...c,upperJob};
  assert.equal(effects([24914,24915,24792],9,ninja).extra.shadowMresPierce,10);
  assert.equal(effects([1270123,1270124,24792],9,ninja).extra.shadowResPierce,10);
  assert.equal(effects([24856,24857,24793],9,ninja).extra.pen.defRace.all,50);
 }
 for(const id of [24856,24868])for(let i=id;i<id+4;i++){
  const options=shadowOptions({id:i,r:10},1);
  assert.equal(options.length,id===24856?16:15);
  for(const option of options.slice(5))assert.equal(option.n,7);
 }
});
