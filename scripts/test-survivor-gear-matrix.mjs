import test from 'node:test';
import assert from 'node:assert/strict';
import frontier from './survivor-frontier.json' with {type:'json'};
import depth from './survivor-depth-gear.json' with {type:'json'};
import shadow from './survivor-shadow.json' with {type:'json'};
import {shadowApply,shadowAllowed} from './survivor-shadow.mjs';
import {capsuleGearEffects} from './survivor-capsule.mjs';

// Compare the contribution of each declared path against the native pipeline
// with its data-driven rows disabled. Keep handwritten and set bonuses intact.
const field=(fx,path)=>path.split('.').reduce((o,k)=>o?.[k],fx)??0;
const slots={頭上:'headgear',鎧甲:'armor',靴子:'shoes',披肩:'garment',飾品:'acc1','飾品(右)':'acc2','飾品(左)':'acc1'};
for(const gear of [...frontier,...depth].filter(x=>x.effects?.length)){
 test('裝備效果 '+gear.id+' '+gear.name,()=>{
  const rules=gear.effects;
  const c={level:285,upperJob:gear.upper,traits:{POW:100,SPL:100}};
  const wantCrown=rules.some(x=>x[3]==='crown');
  if(wantCrown)assert.ok(gear.crown);
  for(const paired of wantCrown?[false,true]:[false])for(const [grade,equipmentGrade] of ['','D','C','B','A'].entries())for(let refine=0;refine<=20;refine++){
   const worn=[{slot:slots[gear.slot]??'weapon',inst:{itemId:gear.id,equipmentGrade,refine}}];
   if(paired)worn.push({slot:'headgear',inst:{itemId:gear.crown,refine:12,equipmentGrade:'A'}});
   const run=()=>{
    const traits={};
    return {...capsuleGearEffects(c,worn,traits),traits};
   };
   const actual=run();
   let base;
   try{gear.effects=[];base=run()}finally{gear.effects=rules}
   const sums=new Map();
   for(const [key,value,min,condition,step] of rules){
    let times=0;
    if(grade>=min){
     if(!condition)times=1;
     else if(condition==='min')times=Number(refine>=step);
     else if(condition==='crown')times=Number(paired);
     else{
      const limit=condition==='refine'?refine:c.traits[condition];
      assert.ok(Number.isFinite(limit)&&step>0);
      for(let i=step;i<=limit;i+=step)times++;
     }
    }
    sums.set(key,(sums.get(key)??0)+times*value);
   }
   for(const [key,value] of sums){
    const delta=field(actual,key)-field(base,key);
    assert.ok(Math.abs(delta-value)<1e-7,gear.id+' +'+refine+' '+equipmentGrade+' '+key+' expected '+value+' received '+delta);
   }
  }
 });
}
test('所有影子裝備逐級結算、同欄不疊加及等級限制',()=>{
 for(const [id,item] of Object.entries(shadow)){
  const c={upperJob:item.job||'abyss_chaser',level:285};
  assert.ok(shadowAllowed(c,id),id);
  assert.ok(!shadowAllowed({...c,level:item.level-1},id),id);
  const run=items=>{
   const fx=capsuleGearEffects(c,[],{});
   shadowApply(c,items,fx);
   return fx;
  };
  for(let r=0;r<=10;r++){
   const inst={id:Number(id),r},single=run([inst]);
   assert.deepEqual(run([inst,inst]),single,id+' +'+r);
   JSON.stringify(single,(k,v)=>{
    if(typeof v==='number')assert.ok(Number.isFinite(v),id+' '+k);
    return v;
   });
  }
 }
});

import {readFileSync} from 'node:fs';
import {renewalWeaponCatalog,renewalEquippedWeaponStats} from './survivor-renewal-stats.mjs';
if(process.env.SURVIVOR_CATALOG_SITE)test('逐件驗算正式客戶端武器 ATK、MATK、P.ATK 與 S.MATK',()=>{
 const root=process.env.SURVIVOR_CATALOG_SITE;
 const wiki=JSON.parse(readFileSync(root+'/wiki.html','utf8').split('id="data">')[1].split('</script>')[0]);
 const main=readFileSync(root+'/build/main-B5fPZH1M.js','utf8');
 const db=JSON.parse(main.split('const survivorOriginalEquipment=')[1].split(';\nconst survivorWeaponRecords=')[0]);
 const catalog=renewalWeaponCatalog(db);
 let weapons=0,cases=0;
 for(const [id,entry] of Object.entries(wiki.gear)){
  if(entry.slot!=='武器')continue;
  const w=catalog.get(+id);
  assert.ok(w,id);
  weapons++;
  const lv=w.WeaponLevel;
  for(const [grade,equipmentGrade] of (entry.gradable?['','D','C','B','A']:['']).entries())
   for(const [quality,pct] of (entry.gearLevel==='特殊'?[100]:[100,102,105,110,115]).entries())
    for(let refine=0;refine<=20;refine++){
     const actual=renewalEquippedWeaponStats(w,{quality,refine,equipmentGrade});
     const perLevel=(refine>=16?[0,3,5,7,10]:[0,2,3,5,7])[lv];
     const bonus=lv===5?Math.floor(8*refine*[100,110,130,150,200][grade]/100):perLevel*refine;
     const noMagic=lv<5&&['Bow','Revolver','Rifle','Gatling','Shotgun'].includes(w.SubType);
     const trait=lv===5?2*refine:0;
     assert.deepEqual([actual.itemAtk,actual.itemMatk,actual.refineAtk,actual.refineMatk,actual.patk,actual.smatk],
      [Math.floor(w.Attack*pct/100),Math.floor((w.MagicAttack??0)*pct/100),bonus,noMagic?0:bonus,trait,trait],id+' +'+refine+' '+equipmentGrade);
     cases++;
    }
 }
 assert.ok(weapons>500);
 console.log('WEAPON_CATALOG',weapons,cases);
});
