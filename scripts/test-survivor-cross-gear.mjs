import assert from 'node:assert/strict';
import {test} from 'node:test';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import shadow from './survivor-shadow.json' with {type:'json'};
import jobs from './survivor-costume-stones.json' with {type:'json'};
import db from './survivor-enchants.json' with {type:'json'};
import {shadowApply} from './survivor-shadow.mjs';
import {capsuleGearEffects} from './survivor-capsule.mjs';

const read=(obj,path)=>path.split('.').reduce((o,k)=>o?.[k],obj)??0;
const c={level:285};
const item=(slot,itemId,enchantments,cards=[])=>({slot,inst:{itemId,enchantments,cards,refine:13,equipmentGrade:'A'}});
const foundation=[item('weapon',1102,undefined,[300585,300585]),item('head_top',400723,[4700,313406],[null]),
 item('armor',450270,[312105,null,312126]),item('garment',480283,[312136,null,312157]),item('shoes',470197,[312167,null,312188])];
const base=capsuleGearEffects(c,foundation,{});
test('職業石逐條驗算同欄加總、門檻、拆下任一搭配石與穿戴順序',()=>{
 const src=readFileSync(new URL('./survivor-wardrobe.mjs',import.meta.url),'utf8');
 const {costumeStones:catalog,costumeApply:apply}=runInNewContext(src.split('function materialCost')[0]+';({costumeStones,costumeApply})',{costumeJobs:jobs});
 const all=new Map(jobs.map(([slot,name,,effects])=>[name+'('+({head_top:'頭上',head_mid:'頭中',head_low:'頭下',garment:'披肩',double:'雙重'})[slot]+')',{slot,effects}]));
 assert.equal(all.size,jobs.length);
 for(const [name,{slot,effects}] of all){
  assert.equal(catalog.get(name).slot,slot);
  for(const [path,,required=[],rank,step=1] of effects){
   const set=[name,...required];
   for(const omit of [null,...set])for(const lv of rank?[step-1,step,2*step]:[0]){
    const names=set.filter(k=>k!==omit);
    const equipped=Object.fromEntries(names.map(k=>[all.get(k).slot,k]));
    assert.equal(Object.keys(equipped).length,names.length);
    let expected=read(base,path);
    for(const k of names)for(const [p,n,needs=[],skill,unit=1] of all.get(k).effects){
     if(p===path&&needs.every(x=>names.includes(x)))expected+=n*(!skill?1:skill===rank?Math.floor(lv/unit):0);
    }
    for(const entries of [Object.entries(equipped),Object.entries(equipped).reverse()]){
     const fx=structuredClone(base);
     apply(Object.fromEntries(entries),fx,rank?{[rank]:lv}:{});
     assert.equal(read(fx,path),expected,[name,path,omit,lv].join(' '));
    }
   }
  }
 }
});

for(const [id,a] of Object.entries(shadow)){
 if(a.group!=='job4'||!['armor','acc1'].includes(a.slot))continue;
 test(a.name+' ＋15、18、27 套裝跨欄與大師裝',()=>{
  const armor=a.slot==='armor';
  const other=Object.keys(shadow).find(k=>shadow[k].base===a.base&&shadow[k].slot===(armor?'shoes':'acc2'));
  assert.ok(other);
  const magic=a.magic;
  const size=magic?'affinity.magicDamageSize.all':'affinity.damageSize.all';
  const pierce=magic?'extra.pen.mdefRace.all':'extra.pen.defRace.all';
  const res=magic?'extra.shadowMresPierce':'extra.shadowResPierce';
  const run=items=>{
   const fx=structuredClone(base);
   shadowApply({...c,upperJob:a.job},items,fx);
   return fx;
  };
  for(const [l,r,m] of [[7,7,10],[7,8,10],[8,9,10],[9,9,8],[9,9,9],[10,10,10]]){
   const items=[{id:+id,r:l},{id:+other,r},{id:armor?24793:24792,r:m}];
   const fx=run(items),total=l+r;
   assert.deepEqual(run([...items].reverse()),fx);
   assert.deepEqual(run([...items,...items]),fx);
   for(const [path,n] of [[size,total>=15?7:0],[pierce,(total>=18?50:0)+(a.defOnly&&total+m>=27?10:0)],[res,!a.defOnly&&total+m>=27?10:0]]){
    const singles=items.reduce((s,i)=>s+read(run([i]),path)-read(base,path),0);
    assert.equal(read(fx,path)-read(base,path)-singles,n,path+' '+[l,r,m]);
   }
  }
 });
}
test('五款珠寶逐一配對同系與異系鎧甲附魔，交換先後順序',()=>{
 for(const gem of [982104,982114,982124,982134,982144]){
  const [path,n,,,mate]=db.items[gem].effects.find(e=>e[3]==='brooch');
  const accessory=item('acc1',980106,[null,gem]);
  for(const id of [982004,982014,982024,982034,982044]){
   const armor=item('armor',980100,[null,null,id]);
   const calc=items=>read(capsuleGearEffects(c,items,{}),path);
   const pair=calc([armor,accessory]);
   assert.equal(pair,calc([accessory,armor]));
   assert.equal(pair-calc([armor])-calc([accessory]),id===mate?n:0,gem+' '+id);
  }
 }
});
