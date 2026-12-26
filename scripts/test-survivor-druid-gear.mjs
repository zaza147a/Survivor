import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import {capsuleGearEffects,capsuleUpgrade} from './survivor-capsule.mjs';
import {enchantApply,enchantOptions} from './survivor-enchant.mjs';
import {shadowApply,shadowOptions,shadowAllowed,shadowPool} from './survivor-shadow.mjs';
import {rollRenewalDrops} from './survivor-renewal-drops.mjs';
const file=s=>readFileSync(new URL('./survivor-'+s,import.meta.url),'utf8');
const data=s=>JSON.parse(file(s+'.json'));
const skills=data('druid'),ranks=Object.fromEntries(Object.values(skills).map(s=>[s.id,s.max]));
const items=[...data('depth-gear'),...data('frontier')].filter(i=>i.upper==='alitea');
function gear(id,hat,rank=12,grade='A',learned=ranks){
 const traits={};
 const pieces=[{slot:'weapon',inst:{itemId:id,refine:12,equipmentGrade:'A',cards:[]}}];
 if(hat)pieces.push({slot:'head_top',inst:{itemId:hat,refine:rank,equipmentGrade:grade,cards:[]}});
 return {...capsuleGearEffects({capsuleRanks:learned},pieces,traits),traits};
}
test('Alitea gear, solo eligibility and rank gates',()=>{
 assert.equal(items.length,14);
 for(const t of items){
  assert.deepEqual(t.jobs,['druid']);
  for(const [path] of t.effects)if(path.startsWith('extra.skills.'))assert.ok(skills[path.slice(13)],path);
 }
 const solid=gear(510189);
 assert.equal(solid.traits.CON,2);
 assert.equal(solid.extra.skills.AT_PINION_SHOT,48);
 assert.equal(solid.extra.skills.AT_QUILL_SPEAR,46);
 assert.equal(solid.rates.rangedDamage,24);
 assert.equal(solid.special.patk,2);
 const axe=gear(620059,400999),dagger=gear(510193,400999);
 assert.equal(axe.extra.skills.AT_SAVAGE_LUNGE,84);
 assert.equal(axe.extra.cooldowns.AT_FRENZY_FANG,-200);
 assert.equal(gear(620059,400999,12,'B').extra.skills.AT_SAVAGE_LUNGE,60);
 assert.equal(dagger.extra.skills.AT_QUILL_SPEAR,104);
 assert.equal(dagger.extra.skills.AT_TEMPEST_FLAP,45);
 assert.equal(dagger.extra.cooldowns.AT_QUILL_SPEAR,-200);
 assert.equal(gear(510193,401195).extra.skills.AT_TEMPEST_FLAP,undefined);
 const sky=gear(590116,401175);
 assert.equal(sky.extra.skills.AT_GLACIER_NOVA,70);
 assert.equal(sky.extra.cooldowns.AT_GLACIER_MONOLITH,-1000);
 assert.equal(sky.extra.procs.sky,590116);
 assert.equal(sky.affinity.magicAttackElement.water,66);
 for(const [rank,grade,learned] of [[11,'A',ranks],[12,'B',ranks],[12,'A',{ro_at_glacier_stomp:4}]]){
  assert.equal(gear(590116,401175,rank,grade,learned).extra.procs?.sky,undefined);
 }
 const glow=gear(520060,401340);
 assert.equal(glow.flat.critical,32);
 assert.equal(glow.rates.meleeDamage,25);
 assert.equal(glow.affinity.damageRace.all,30);
 assert.equal(glow.flat.aspdRate,10);
 assert.equal(gear(520060,401340,12,'A',{...ranks,ro_at_savage_lunge:9}).affinity.damageRace,undefined);
});
test('Bloody Slasher and Kopis refinement, grades and activation gates',()=>{
 const get=(itemId,refine,equipmentGrade)=>capsuleGearEffects({},[{slot:'weapon',inst:{itemId,refine,equipmentGrade,cards:[]}}],{});
 for(const [id,from,subtype,atk,weight]of [[520072,620038,'1hAxe',300,2800],[510205,510140,'Dagger',260,2000]]){
  const gear=items.find(t=>t.id===id);
  assert.deepEqual([gear.fromId,gear.subtype,gear.atk,gear.weight,gear.level,gear.sockets],[from,subtype,atk,weight,265,2]);
  const character={cards:{},inventory:[{itemId:from,refine:9,uid:'test',cards:[]}]};
  assert.throws(()=>capsuleUpgrade(character,'test',new Set(),id));
  character.inventory[0].refine=10;
  assert.equal(capsuleUpgrade(character,'test',new Set(),id).inventory[0].itemId,id);
 }
 for(const [gradeIndex,grade]of ['', 'D','C','B','A'].entries())for(let r=0;r<=15;r++){
  const d=gradeIndex>=1,c=gradeIndex>=2,b=gradeIndex>=3,a=gradeIndex===4,active=a&&r>=12;
  const axe=get(520072,r,grade),third=Math.floor(r/3);
  const claws=(r>=7?15:0)+(r>=9?20:0)+(r>=12?25:0)+(b?10:0);
  assert.equal(axe.flat.critical,5+third*2+(r>=7?7:0)+(d?7:0));
  assert.equal(axe.extra.atk??0,third*25);
  assert.equal(axe.extra.skills.AT_ALPHA_CLAW,15+third*5+(r>=12?25:0)+(c?15:0));
  assert.equal(axe.extra.skills.AT_PRIMAL_CLAW??0,claws);
  assert.equal(axe.extra.skills.AT_FERAL_CLAW??0,claws);
  assert.equal(axe.rates.meleeDamage??0,r>=9?10:0);
  assert.equal(axe.extra.delay??0,d?10:0);
  assert.equal(axe.extra.hpRate??0,(c?5:0)+(active?10:0));
  assert.equal(axe.special.patk??0,a?10:0);
  assert.equal(axe.affinity.damageElement?.all??0,a?10:0);
  assert.equal(axe.extra.procs?.bio?.id,active?520072:undefined);
  const knife=get(510205,r,grade),half=Math.floor(r/2);
  assert.equal(knife.flat.critical,5+(r>=9?10:0)+(d?5:0));
  assert.equal(knife.extra.atk??0,half*20);
  assert.equal(knife.rates.atkRate??0,half);
  assert.equal(knife.rates.criticalDamage??0,(r>=7?15:0)+(d?15:0));
  assert.equal(knife.extra.skills.AT_PINION_SHOT,15+(r>=9?15:0)+(r>=12?15:0));
  assert.equal(knife.extra.skills.AT_QUILL_SPEAR??0,half*4+(r>=7?15:0)+(r>=12?15:0)+(c?15:0));
  assert.equal(knife.special.crate??0,b?5:0);
  assert.equal(knife.extra.delay??0,b?10:0);
  assert.equal(knife.special.patk??0,a?15:0);
  assert.equal(knife.extra.cast??0,active?15:0);
  assert.equal(knife.extra.procs?.dimension?.id,active?510205:undefined);
 }
});
test('Only a third card from a narrowing conversion goes back into the book',()=>{
 const c={cards:{4001:1},inventory:[{uid:'a',itemId:620038,cards:[4001,4002,4001],refine:10,safe:true}]};
 for(const id of [520055,520072,620058]){
  const next=capsuleUpgrade(c,'a',new Set(),id);
  assert.deepEqual(next.inventory[0].cards,id===620058?[4001,4002,4001]:[4001,4002]);
  assert.equal(next.cards[4001],id===620058?1:2);
  assert.equal(c.cards[4001],1);
  assert.equal(next.inventory[0].safe,true);
 }
 assert.throws(()=>capsuleUpgrade({...c,inventory:[{...c.inventory[0],enchantments:[123456]}]},'a',new Set(),520055),/附魔/);
 assert.equal(c.cards[4001],1);
});
test('Glacier spells, tuning devices, M. Alitea souls and all costume routes',()=>{
 const get=(itemId,enchantments)=>enchantApply({},[{slot:'weapon',inst:{itemId,refine:12,equipmentGrade:'A',enchantments}}],{});
 for(let i=314277;i<=314295;i++){
  const fx=get(510191,[i]);
  assert.equal(Object.keys(fx.extra.skills).length,i===314295?3:1);
  for(const [k,n] of Object.entries(fx.extra.skills)){assert.ok(skills[k]);assert.equal(n,i<314287?100:35)}
  const second=enchantOptions({itemId:620057},1);
  assert.equal(second.some(e=>e.id===i),i>=314287);
 }
 const wingKeys=["AT_ALPHA_CLAW","AT_FRENZY_FANG","AT_PINION_SHOT","AT_QUILL_SPEAR","AT_GLACIER_SHARD","AT_ROARING_PIERCER","AT_TERRA_HARVEST"];
 for(const [i,key] of wingKeys.entries()){
  const soul=314804+i;
  for(const slot of [1,2])assert.ok(enchantOptions({itemId:480471},slot).some(x=>x.id===soul));
  assert.deepEqual(get(480471,[null,soul,soul]).extra.skills,{[key]:16});
 }
 assert.equal(get(510189,[null,314269]).extra.skills.AT_PINION_SHOT,18);
 assert.equal(get(510189,[null,314270]).extra.skills.AT_QUILL_SPEAR,18);
 for(let id=1270175;id<=1270186;id++){
  assert.ok(shadowPool.includes(id));
  assert.ok(shadowAllowed({upperJob:'alitea',level:200},id));
  assert.ok(!shadowAllowed({upperJob:'karnos',level:200},id));
  if(id<1270183)continue;
  const options=[0,1].flatMap(i=>shadowOptions({id,r:10},i)).filter(e=>e.paths[0].startsWith('extra.skills.'));
  assert.equal(options.length,7);
  for(const line of options){assert.equal(line.n,7);assert.ok(skills[line.paths[0].slice(13)])}
 }
 const costumeJobs=data('costume-stones'),apply=runInNewContext(file('wardrobe.mjs').split('for(const row of costumeJobs)')[0]+'for(const row of costumeJobs)costumeStone(...row);costumeApply',{costumeJobs});
 const fx={};
 apply({head_top:'Karnos石(頭上)',head_mid:'Karnos石(頭中)',head_low:'Karnos石(頭下)',garment:'Alitea石(披肩)'},fx,ranks);
 assert.equal(fx.extra.skills.AT_GLACIER_SHARD,15);
 assert.equal(fx.extra.skills.AT_ALPHA_CLAW,15);
 assert.equal(fx.extra.skills.AT_QUILL_SPEAR,15);
 assert.equal(fx.flat.critical,10);
 assert.equal(fx.affinity.damageElement.all,ranks.ro_at_sixth_sense);
 const low={};
 apply({head_top:'德魯伊石(頭上)',head_mid:'德魯伊石(頭中)',head_low:'德魯伊石(頭下)',garment:'Karnos石(披肩)'},low,ranks);
 assert.equal(low.extra.skills.KR_NASTY_SLASH,10);
 assert.equal(low.extra.skills.KR_ICE_SPLASH,10);
 assert.equal(low.extra.skills.KR_EARTH_STAMP,10);
});
test('Alitea shadow sets check the matching master, +15, +18 and +27 separately',()=>{
 const c={upperJob:'alitea',level:200};
 const apply=(...items)=>{
  const fx=capsuleGearEffects(c,[],{});
  shadowApply(c,items.map(([id,r])=>({id,r})),fx);
  return fx;
 };
 for(const [id,k1,k2,master,magic] of [
  [1270175,'AT_ALPHA_CLAW','AT_FRENZY_FANG',24793,false],
  [1270177,'AT_PINION_SHOT','AT_QUILL_SPEAR',24792,false],
  [1270179,'AT_GLACIER_SHARD','AT_GLACIER_NOVA',24793,true],
  [1270181,'AT_TERRA_HARVEST','AT_ROARING_PIERCER',24792,true]
 ]){
  const a=magic?'magicDamageSize':'damageSize',p=magic?'mdefRace':'defRace',res=magic?'shadowMresPierce':'shadowResPierce';
  const pair=(r1,r2,...more)=>apply([id,r1],[id+1,r2],...more);
  assert.equal(pair(7,7).affinity[a]?.all??0,0);
  assert.equal(pair(7,8).affinity[a].all,7);
  assert.equal(pair(8,9).extra.pen?.[p]?.all??0,0);
  assert.equal(pair(9,9).extra.pen[p].all,50);
  assert.equal(pair(9,9,[master,8]).extra[res]??0,0);
  assert.equal(pair(9,9,[master===24792?24793:24792,9]).extra[res]??0,0);
  const fx=pair(9,9,[master,9]);
  assert.equal(fx.extra[res],10);
  assert.equal(fx.extra.skills[k1],14);
  assert.equal(fx.extra.skills[k2],14);
  const rate=magic?'matkRate':'atkRate';
  assert.equal(pair(9,9).rates[rate],2);
  assert.equal(apply([master,9]).rates[rate],2);
  assert.equal(fx.rates[rate],4);
  if(magic)assert.equal(fx.affinity.magicDamageElement.all,3);
  else assert.equal(fx.special.crate,1);
 }
 const full=apply(...[1270183,1270184,1270185,1270186,24792,24793].map(id=>[id,9]));
 assert.equal(full.extra.shadowResPierce,20);
 assert.equal(full.extra.shadowMresPierce,20);
 assert.equal(full.extra.pen.defRace.all,100);
 assert.equal(full.extra.pen.mdefRace.all,100);
});
test('Solid weapon pool makes one rate check and exactly one selection',()=>{
 const goblin=data('renewal-monsters').monsters[20118],drop=goblin.Drops.find(d=>d.Item==='Solid_Dagger');
 const items=data('renewal-drop-items').items;
 for(const [choice,id]of [[0,510050],[0.9999,510189]]){
  const rolls=[0,choice];
  assert.deepEqual(rollRenewalDrops({Drops:[drop]},items,{rng:()=>rolls.shift()}).equipment,[id]);
  assert.equal(rolls.length,0);
 }
 assert.deepEqual(rollRenewalDrops({Drops:[drop]},items,{rng:()=>.99999}).equipment,[]);
});
