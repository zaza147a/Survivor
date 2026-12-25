import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {runInNewContext} from "node:vm";
import {shadowMove,shadowStock,shadowGear,shadowChange} from "./survivor-shadow.mjs";
import shadowBook from "./survivor-shadow.json" with {type:"json"};
import {switchJob,progressionJob} from "./survivor-ro-job-progress.mjs";
const src=readFileSync(new URL("./survivor-vault.js",import.meta.url),"utf8");
const {svSaveSet,svApplySet,svMoveStorage,svRefs}=runInNewContext(src+";({svSaveSet,svApplySet,svMoveStorage,svRefs})",{
 structuredClone,shadowMove,shadowGear,shadowStock,shadowBook,progressionJob,switchJob,
 shadowBallView:{"-3":"master"},shadowMaterialName:x=>x===-3||x===1001253,
 Ae:{1201:{}},Lo:(c,i)=>!i.owner||i.owner===c.id,upperNames:{},La:()=>"劍士",_e:x=>x,
 costumeState:(w,c)=>w.capsuleState.wardrobe[c.id].swordsman,shadowAllowed:()=>true,
 shadowRoute:c=>c.job,kt:String,jt:String,enchantCompatible:()=>true,survivorCleanEquipment:()=>false,
 Xu(c,uid,j){const i=c.inventory.find(x=>x.uid===uid),id=i.cards[j];if(id)c.cards[id]=(c.cards[id]??0)+1;i.cards[j]=null},
 vb(c,uid,j,id){c.cards[id]--;c.inventory.find(x=>x.uid===uid).cards[j]=id}
});
function fixture(){
 const c={id:"hero",job:"swordsman",level:200,look:{gender:"m"},equipped:{weapon:"a"}};
 const w={inventory:[{uid:"a",itemId:1201,safe:true,cards:[4001,null],refine:11,enchantments:[123]}],cards:{},materials:{984:5},raidMaterials:{1001253:7,24882:3},
 capsuleState:{bag:{master:2},wardrobe:{hero:{swordsman:{stones:{head_top:"x"}}}},shadowWorn:{hero:{swordsman:{[shadowBook[24882].slot]:"s"}}},shadowItems:{s:{id:24882,uid:"s",owner:"hero",r:10,lines:["A"]}}}};
 return {w,c}
}
test("sets preserve independent snapshots and exchange real cards atomically",()=>{
 const {w,c}=fixture();svSaveSet(w,c,"one",0);
 const i=w.inventory[0];i.cards[0]=4002;i.enchantments[0]=124;i.refine++;
 w.capsuleState.shadowItems.s.lines[0]="B";w.capsuleState.wardrobe.hero.swordsman.stones={};
 svSaveSet(w,c,"two",1);
 const orig=structuredClone(w);
 const partial=svApplySet(w,c,0);
 assert.equal(partial.missing[0],"4001");assert.equal(partial.w.cards[4002],1);assert.equal(partial.next.equipped.weapon,"a");assert.equal(partial.w.inventory[0].cards[0],null);
 const empty=structuredClone(w);empty.inventory=[];empty.capsuleState.shadowItems={};
 const skipped=svApplySet(empty,c,0);assert.equal(skipped.missing.length,2);assert.equal(skipped.next.equipped.weapon,undefined);assert.equal(skipped.w.capsuleState.gearSets.hero[0].gear.weapon.uid,"a");
 assert.deepEqual(structuredClone(w),orig);
 w.cards[4001]=1;
 const a=svApplySet(w,c,0).w;
 assert.equal(a.inventory[0].refine,12);assert.equal(a.inventory[0].cards[0],4001);assert.equal(a.cards[4002],1);
 assert.equal(a.inventory[0].enchantments[0],123);assert.equal(a.capsuleState.shadowItems.s.lines[0],"A");
 assert.equal(a.capsuleState.wardrobe.hero.swordsman.stones.head_top,"x");
 assert.equal(a.raidMaterials[1001253],7);assert.equal(svApplySet(a,c,1).w.inventory[0].cards[0],4002);
 for(let n=2;n<10;n++)svSaveSet(w,c,"set"+n,n);
 assert.throws(()=>svSaveSet(w,c,"11",10),/10/);
});
test("shared storage moves counts and equipment only once, protects only referenced sets",()=>{
 let {w,c}=fixture();const d={...c,id:"alt",equipped:{}};
 const move=(take,key,n=1,yes=true)=>svMoveStorage(w,take?d:c,[c,d],take,key,n,()=>yes);
 svSaveSet(w,c,"one",0);
 assert.throws(()=>move(false,"ga"));c.equipped={};
 svSaveSet(w,c,"two",1);
 assert.equal(move(false,"ga",1,false),null);
 w=move(false,"ga");assert.equal(w.inventory.length,0);assert.equal(w.capsuleState.gearSets.hero[0].name,"two");
 w=move(true,"ga");assert.deepEqual(w.inventory[0],fixture().w.inventory[0]);assert.throws(()=>move(true,"ga"));
 assert.throws(()=>move(false,"is"));w.capsuleState.shadowWorn={};
 w=move(false,"is");w=move(true,"is");assert.equal(w.capsuleState.shadowItems.s.owner,d.id);assert.equal(w.capsuleState.shadowItems.s.lines[0],"A");
 for(const k of ["s24882-0","materials:984","bag:master","raidMaterials:1001253"]){
  assert.throws(()=>move(false,k,0));assert.throws(()=>move(false,k,1.5));assert.throws(()=>move(false,k,20));
  w=move(false,k,2);w=move(true,k,2);assert.throws(()=>move(true,k));
 }
 assert.equal(w.raidMaterials[24882],3);assert.equal(w.materials[984],5);assert.equal(w.capsuleState.bag.master,2);
});
test("an unenchanted shadow keeps its uid when referenced",()=>{
 const {w,c}=fixture();delete w.capsuleState.shadowItems.s.lines;svSaveSet(w,c,"one",0);
 shadowChange(w,c,shadowBook[24882].slot,null);assert.ok(w.capsuleState.shadowItems.s);
 assert.equal(svRefs(w,new Set(["s"])).length,1);
});

test("a set returns to a saved job and never creates a locked promotion",()=>{
 const {c,w}=fixture();Object.assign(c,{jobLevel:12,jobExp:10,roSkills:{},stats:{str:15},jobProgress:{}});
 svSaveSet(w,c,"one",0);
 const mage=switchJob(c,"mage");
 const {next}=svApplySet(w,mage,0);
 assert.equal(next.job,"swordsman");assert.equal(next.jobLevel,12);assert.equal(next.equipped.weapon,"a");
 w.capsuleState.gearSets.hero[0].job="knight";
 assert.throws(()=>svApplySet(w,mage,0),/職業/);
});

test("two sets transfer one physical card, respecting other characters",()=>{
 let {w,c}=fixture();svSaveSet(w,c,"A",0);
 w.inventory[0].cards[0]=null;
 w.inventory.push({...w.inventory[0],uid:"b",cards:[4001,null]});
 c.equipped.weapon="b";svSaveSet(w,c,"B",1);
 const alt=svApplySet(w,c,0,[{id:"alt",equipped:{weapon:"b"}}]);
 assert.equal(alt.missing.length,1);assert.equal(alt.w.inventory[1].cards[0],4001);
 for(const i of [0,1,0,1]){
  const result=svApplySet(w,c,i);
  w=result.w;c=result.next;
  assert.equal(result.missing.length,0);assert.equal(w.inventory[i].cards[0],4001);
  assert.equal(w.inventory[1-i].cards[0],null);assert.equal(w.cards[4001],0);
 }
});
