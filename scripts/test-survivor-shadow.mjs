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
 assert.equal(shadowPool.length,152);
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
 assert.ok(Object.keys(res).length>=162);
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
 shadowEnchant(w,c,stock(),0,"STR +5");shadowEnchant(w,c,stock(),1,"POW +3");
 assert.equal(w.raidMaterials[1001253],0);
 shadowHammer(w,c,stock(),true);assert.equal(stock().r,9);
 shadowChange(w,c,"weapon",stock());w=JSON.parse(JSON.stringify(w));
 assert.equal(shadowGear(w,other).weapon,undefined);
 shadowChange(w,other,"weapon",shadowStock(w,other)[0]);
 assert.equal(shadowGear(w,c).weapon.uid,shadowGear(w,other).weapon.uid);
 shadowChange(w,c,"weapon",null);
 assert.equal(shadowGear(w,other).weapon.r,9);
 assert.throws(()=>shadowHammer(w,c,stock(),true));
 shadowHammer(w,c,stock());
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
 const w={raidMaterials:{1270095:1,1001253:15}},first=()=>shadowStock(w,c)[0];
 assert.throws(()=>shadowEnchant(w,c,first(),1,"POW +5"));
 shadowEnchant(w,c,first(),0,"CRI +5");shadowEnchant(w,c,first(),1,"POW +5");
 shadowEnchant(w,c,first(),0,null);assert.deepEqual(first().lines,[null,"POW +5"]);
 assert.equal(w.raidMaterials[1001253],0);
});