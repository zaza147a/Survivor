// Cross-build regression. Run against two local, trusted prepare-solo-site outputs.
// The isolated native host and in-memory storage never touch a player's save.
import './native-host.mjs';
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync,unlinkSync} from 'node:fs';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {exportSoloSave,restoreSoloSave} from './survivor-solo-controls.mjs';
import {switchJob} from './survivor-ro-job-progress.mjs';

async function load(dir){
  const html=readFileSync(resolve(dir,"index.html"),"utf8");
  const entry=html.match(/src="\.\/(build(?:-[0-9a-f]{16})?\/main-B5fPZH1M\.js)"/);
  assert.ok(entry,"Missing browser entry");
  if(dir===process.argv[3]){
    assert.match(entry[1],/^build-/);
    assert.ok(!html.includes("./build/"),"Mixed module preload paths");
  }
  const file=resolve(dir,entry[1]);
  const src=readFileSync(file,"utf8"),boot=src.lastIndexOf("LV().catch("),end=src.indexOf(";export{",boot);
  assert.ok(boot>0&&end>boot,"Unexpected client bootstrap");
  const probe=file+"."+process.pid+".mjs";
  writeFileSync(probe,src.slice(0,boot)+"Promise.resolve()"+src.slice(end)+
    "\nexport const upgrade={clean:typeof survivorCleanEquipment==='function'?survivorCleanEquipment:null,ds,OI,II,js,st,io,Yo,Pt,X5,hI,Lh,vb,Xu,ig,Ae,Ao,LE,Zt,Cw,Ir};",{flag:"wx"});
  try{return (await import(pathToFileURL(probe))).upgrade}finally{unlinkSync(probe)}
}
assert.equal(process.argv.length,4,"Usage: node scripts/test-survivor-upgrade.mjs old-site new-site");
const entries=new Map();
Object.assign(localStorage,{getItem:key=>entries.get(key)??null,setItem:(k,v)=>entries.set(k,v),
  removeItem:k=>entries.delete(k),key:i=>[...entries.keys()][i]});
Object.defineProperty(localStorage,"length",{get:()=>entries.size});
const old=await load(process.argv[2]),next=await load(process.argv[3]);
Object.assign(old.ds,localStorage);
Object.assign(next.ds,localStorage);
const oldRules=old.OI("swordsman",false).levelRules;
assert.ok([5,6].includes(oldRules),"Unknown save version");
const startingExp=oldRules===5?8378220:51861;
const roster=[["swordsman","劍士測試","bash"],["mage","法師測試","firebolt"]];
for(const [slot,[job,name,skill]] of roster.entries()){
  const c={...old.OI(job,false),id:"upgrade-"+slot,slot,job,name,level:70,exp:startingExp,jobLevel:50,jobExp:0,
    look:{gender:"m",hair:1,hairColor:0,cloth:0},record:old.II(),roSkills:{[skill]:5}};
  old.io(c);
}
const a=old.js()[0];
const weapon=Object.values(old.Ae).find(d=>d.slot==="weapon"&&!d.starter&&old.ig(d.id,2)>0&&old.Ao(a,d)&&next.Ae[d.id]&&next.Ao(a,next.Ae[d.id]));
assert.ok(weapon);
const card=Number(Object.keys(old.Zt).find(k=>old.Zt[k].compound===old.LE("weapon")&&next.Zt[k]));
assert.ok(card);
const item={...old.Lh(weapon.id,old.ig(weapon.id,2)),quality:2};
a.inventory.push(item);
a.cards[card]=3;
const starter=a.inventory.find(i=>i.itemId===1101&&i.owner===a.id);
assert.equal(old.vb(a,starter.uid,0,card),null);
assert.equal(old.vb(a,item.uid,0,card),null);
// Seed a refined save without calling the retired smith implementation.
item.refine=14;
item.affixes=[{stat:"int",value:3}];
old.X5(a,item.uid,"weapon");
assert.equal(a.equipped.weapon,item.uid);
old.io(a);
const wallet=old.Pt();
wallet.zeny=12345;
old.Yo(wallet);
const state=client=>{
  const characters=client.js().map(({name,level,exp,job,jobLevel,jobExp,roSkills,equipped})=>
    ({name,level,exp,job,jobLevel,jobExp,roSkills,equipped}));
  const {zeny,cards,inventory}=client.Pt();
  return structuredClone({characters,zeny,cards,inventory:inventory.map(({uid,itemId,refine,quality,cards,owner})=>({uid,itemId,refine,quality,cards,owner}))});
};
const expected=state(old);
assert.equal(expected.characters.length,2);
assert.equal(expected.cards[card],1);
assert.equal(expected.inventory.find(i=>i.uid===item.uid).cards[0],card);
// About half of level 70 in v5 becomes half of 103722 in Renewal.
for(const c of expected.characters){
  assert.equal(c.exp,startingExp);
  c.exp=51861;
}
const backup=exportSoloSave(localStorage);
assert.deepEqual(state(next),expected);
entries.clear();
assert.equal(restoreSoloSave(localStorage,backup),2);
assert.deepEqual(state(next),expected);
for(let n=0;n<5;n++)assert.deepEqual(state(next),expected);
const first=next.st("upgrade-0"),second=next.st("upgrade-1");
const upgraded=next.Pt().inventory.find(i=>i.uid===item.uid);
assert.equal(upgraded.refine,14);
assert.deepEqual(upgraded.affixes,item.affixes);
const original=second.equipped.weapon;
next.X5(second,item.uid,"weapon");
assert.equal(second.equipped.weapon,original);
const knight=switchJob(first,"knight");
assert.ok(knight);
assert.equal(knight.jobLevel,1);
const restored=switchJob(knight,"swordsman");
assert.deepEqual(restored.roSkills,first.roSkills);
assert.deepEqual(restored.equipped,first.equipped);
next.Xu(first,item.uid,0);
next.io(first);
assert.equal(next.Pt().cards[card],2);
assert.equal(next.Pt().inventory.find(i=>i.uid===item.uid).cards[0],null);
// A saved class loadout may refer to a shared weapon now worn by another hero.
const other=switchJob(second,"swordsman");
other.level=70;
next.X5(other,item.uid,"weapon");
assert.notEqual(other.equipped.weapon,item.uid,"A weapon in use cannot be borrowed");
const switched=switchJob(first,"mage");
next.io(switched);
next.X5(other,item.uid,"weapon");
assert.equal(other.equipped.weapon,item.uid);
next.io(other);
const returning=switchJob(switched,"swordsman");
next.clean(returning);
assert.notEqual(returning.equipped.weapon,item.uid,"Class switch duplicated another character's weapon");
// A previously persisted conflict keeps the first eligible wearer in save order.
returning.equipped.weapon=item.uid;
next.io(returning);
for(let i=0;i<2;i++){
  const roster=next.js();
  assert.deepEqual(roster.filter(c=>c.equipped.weapon===item.uid).map(c=>c.id),[other.id]);
  assert.equal(next.Pt().inventory.filter(i=>i.uid===item.uid).length,1);
}
console.log("UPGRADE_OK",roster.length,expected.inventory.length,weapon.id,card);
process.exit(0);
