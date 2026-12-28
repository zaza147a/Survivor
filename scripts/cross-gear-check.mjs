import assert from 'node:assert/strict';
import book from './survivor-shadow.json' with {type:'json'};
import depth from './survivor-depth-gear.json' with {type:'json'};
import {shadowAllowed} from './survivor-shadow.mjs';

const crowns=Object.values(depth).flat().filter(x=>x.cardSkills);
const jobGear=Object.keys(book).filter(id=>book[id].group==='job4');
export function crossGearRows(q){
 const keys=new Set([...jobGear.flatMap(id=>book[id].skills),...crowns.flatMap(x=>Object.values(x.cardSkills).flat())]);
 for(const s of q.costumeStones.values())for(const [path,,,rank] of s.effects)
  if(!rank&&path.startsWith('extra.skills.'))keys.add(path.slice('extra.skills.'.length));
 // Rotate priority for multi-skill cores so a hit on a sibling cannot satisfy this test.
 const rows=q.runeCatalog.flatMap(row=>row.keys.filter(k=>keys.has(k)).map(key=>({
  ...row,keys:[key,...row.keys.filter(k=>k!==key)]
 })));
 assert.equal(new Set(rows.map(row=>row.job)).size,21);
 return rows;
}

export function equipCrossGear(q,c,row,skills,speed){
 const key=row.keys[0],g=q.gearAudit,route=q.shadowRoute(c);
 const allowed=jobGear.filter(id=>shadowAllowed(c,id));
 const group=allowed.find(id=>book[id].skills.includes(key))??allowed[0];
 assert.ok(group,key);
 const pair=Object.keys(book).filter(id=>book[id].base===book[group].base&&book[id].slot.startsWith('acc')===book[group].slot.startsWith('acc'));
 assert.equal(pair.length,2);
 const crown=crowns.find(x=>Object.values(x.cardSkills).flat().includes(key));
 const card=Number(Object.keys(crown?.cardSkills??{}).find(id=>crown.cardSkills[id].includes(key)));
 const weapon=Object.values(q.Ae).find(x=>x.slot==='weapon'&&x.cardSlots>=1&&q.survivorJobCanEquip(c,x)&&skills.every(id=>q.survivorSkillGearFits(q.we[id],x.wtype,!!c.equipped.shield,x.id))&&(!c.equipped.shield||!q.Vo(x)));
 const put=x=>{
  const inst=q.Lh(x.id,x.cardSlots);
  c.inventory.push(inst);
  c.equipped[x.slot]=inst.uid;
  return inst;
 };
 const w=weapon&&card?put(weapon):null;
 if(w)w.refine=13;
 const hat=put(q.Ae[crown?.id??400723]);
 Object.assign(hat,{refine:12,equipmentGrade:'A',enchantments:[4700,313406,null]});
 const state={shadowItems:{},shadowWorn:{[c.id]:{[route]:{}}},wardrobe:{[c.id]:{[route]:{stones:{}}}}};
 g.wallet={capsuleState:state};
 const value=()=>q.K5(c).ext.renewalLoadout.skillWeapons.skills[key]??0;
 const serpent=[450270,480283,470197].map(id=>put(q.Ae[id]));
 const context=()=>q.K5(c).ext.renewalLoadout;
 const original=context();
 for(const [i,inst] of serpent.entries())inst.enchantments=[312105+31*i,null,312126+31*i];
 const complete=context();
 for(const stat of ['patk','smatk']){
  assert.equal(complete.traits[stat]-original.traits[stat],10,key+' serpent '+stat);
 }
 for(const group of ['damageSize','magicDamageSize','damageRace','magicDamageRace','damageElement','magicDamageElement'])
  assert.equal(complete.affinityRates[group].all-(original.affinityRates[group]?.all??0),20,key+' serpent '+group);
 const base=value();
 let bonus=0;
 if(w){
   w.cards[0]=card;
   bonus=37;
   assert.equal(value(),base+bonus,key+' crown');
   if(weapon.cardSlots>=2){
    w.cards[1]=card;
    bonus+=13;
    assert.equal(value(),base+bonus,key+' second card');
   }
   hat.equipmentGrade='B';
   assert.equal(value(),base+bonus-24,key+' demotion');
   hat.equipmentGrade='A';
 }
 const stone=[...q.costumeStones.values()].find(s=>s.effects.some(([p,,,rank])=>p==='extra.skills.'+key&&!rank));
 const stones=state.wardrobe[c.id][route].stones;
 if(stone){
  stones[stone.slot]=stone.name;
  const [,n,required=[]]=stone.effects.find(([p,,,rank])=>p==='extra.skills.'+key&&!rank);
  if(required.length)assert.equal(value(),base+bonus,key+' unpaired');
  for(const name of required)stones[q.costumeStones.get(name).slot]=name;
  bonus+=n;
 }else for(const [slot,label] of Object.entries({head_top:'頭上',head_mid:'頭中',head_low:'頭下'}))stones[slot]='改良石('+label+')';
 assert.equal(value(),base+bonus,key+' costume');
 const worn=state.shadowWorn[c.id][route];
 for(const id of pair){
   state.shadowItems[id]={uid:id,owner:c.id,id:+id,r:9};
   worn[book[id].slot]=id;
   if(book[id].skills.includes(key))bonus+=book[id].boost+3*book[id].step;
   assert.equal(value(),base+bonus,key+' '+id);
 }
 delete worn[book[group].slot];
 assert.equal(value(),base+bonus-(book[group].skills.includes(key)?book[group].boost+3*book[group].step:0),key+' removed');
 worn[book[group].slot]=group;
 for(const item of serpent){
  const third=item.enchantments[2];
  item.enchantments[2]=null;
  const partial=context();
  item.enchantments[2]=third;
  const full=context();
  for(const stat of ['patk','smatk'])assert.equal(full.traits[stat]-partial.traits[stat],10,key+' remove '+item.itemId);
 }
 let hits=0;
 g.onRate=(k,rate,ctx)=>{
  if(k!==key)return;
  hits++;
  assert.equal(ctx.skillWeapons.skills[key],base+bonus,key+' in battle');
  assert.ok(Math.abs(rate-1-(base+bonus)/100)<1e-7,key+' '+rate+' expected '+(1+(base+bonus)/100));
 };
 return ()=>{
  console.log('GEAR', [row.job,row.id,row.skill,key,speed,hat.itemId,w?.itemId??'',w?card:'',w?.cards.filter(Boolean).length??0,Object.values(stones).join('+'),pair.join('+'),base,bonus,hits].join(','));
  assert.ok(hits,key+' no hits');
 };
}
