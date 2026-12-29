// --jobs --natural uses normal combat stats, HP, enemy AI and attack rolls.
import assert from 'node:assert/strict';
import book from './survivor-shadow.json' with {type:'json'};
import depth from './survivor-depth-gear.json' with {type:'json'};
import {shadowAllowed} from './survivor-shadow.mjs';

export function naturalGear(q,c,row,partner,skills,disassemble){
 const keys=[...row.keys,...partner.keys],magic=row.pattern?row.tags.includes("法術"):[10,15,22,49,99,110,17,23,39,45,83,112,118,125,130].includes(row.id);
 const budget=q.traitAllocation(c).budget;
 c.stats={...c.stats,vit:120,agi:90,int:magic?130:70,str:magic?30:120,dex:125,luk:50};
 const primary=magic?'SPL':'POW';
 c.traits={STA:90,[primary]:Math.min(120,budget),CON:Math.min(120,Math.max(0,budget-120))};
 const route=q.shadowRoute(c),worn={},stones={},shadowItems={};
 q.gearAudit.wallet={capsuleState:{shadowItems,shadowWorn:{[c.id]:{[route]:worn}},wardrobe:{[c.id]:{[route]:{stones}}}}};
 const put=(id,r=12)=>{
  const x=q.Ae[id];
  assert.ok(x&&q.Ao(c,x),c.upperJob+' '+id);
  const item=q.Lh(x.id,x.cardSlots);
  Object.assign(item,{refine:r});
  c.inventory.push(item);
  q.X5(c,item.uid,x.slot);
  assert.ok(Object.values(c.equipped).includes(item.uid),c.upperJob+' cannot equip '+id);
  return item;
 };
 const need=skills.some(id=>q.we[id]?.needsShield);
 const score=x=>{
  const rec=q.survivorWeaponRecords.get(x.id);
  return (rec?.WeaponLevel??0)*200+(magic?(rec?.MagicAttack??0):(rec?.Attack??0));
 };
 const choices=Object.values(q.Ae).filter(x=>x.slot==='weapon'&&x.cardSlots&&q.Ao(c,x)&&(!need||!q.Vo(x))&&skills.every(id=>q.survivorSkillGearFits(q.we[id],x.wtype,need,x.id)));
 const weapon=choices.sort((a,b)=>score(b)-score(a))[0];
 if(q.Vo(weapon))delete c.equipped.shield;
 const w=put(weapon.id,13);
 const crowns=Object.values(depth).flat().filter(x=>x.cardSkills);
 const crown=crowns.filter(x=>q.Ao(c,q.Ae[x.id])).find(x=>Object.values(x.cardSkills).flat().some(k=>keys.includes(k)))??crowns.find(x=>x.id===(magic?400724:400723));
 const card=Number(Object.keys(crown.cardSkills).find(id=>crown.cardSkills[id].some(k=>keys.includes(k))));
 const hat=put(crown.id);
 Object.assign(hat,{equipmentGrade:'A',enchantments:[magic?4740:4700,313406,null]});
 for(const [i,base] of [450270,480283,470197].entries()){
  const id=[base+Number(magic),base+Number(!magic)].find(k=>q.Ao(c,q.Ae[k]));
  if(!id){
   const alt=Object.values(q.Ae).filter(x=>x.slot===q.Ae[base].slot&&x.cardSlots&&q.Ao(c,x)).sort((a,b)=>b.id-a.id)[0];
   const item=put(alt.id);
   if(i!==1)item.cards[0]=i===0?4302:4097;
   continue;
  }
  const inst=put(id);
  inst.enchantments=[312105+31*i,null,312126+31*i];
  if(i!==1)inst.cards[0]=i===0?4302:4097;
 }
 const load=()=>q.K5(c).ext.renewalLoadout;
 const expected={...load().skillWeapons.skills};
 const initial={...expected};
 const add=(k,n)=>expected[k]=(expected[k]??0)+n;
 if(card){
  w.cards.fill(card);
  for(const k of crown.cardSkills[card])add(k,13*w.cards.length+24);
 }
 for(const key of keys){
  const options=[...q.costumeStones.values()].flatMap(x=>x.effects.filter(([p,,,rank])=>!rank&&p==='extra.skills.'+key).map(([,n,req=[]])=>[x.name,...req]));
  for(const list of options){
   const set=Object.fromEntries(list.map(k=>[q.costumeStones.get(k).slot,k]));
   if(Object.keys(set).some(k=>stones[k]&&stones[k]!==set[k]))continue;
   Object.assign(stones,set);break;
  }
 }
 for(const name of Object.values(stones))for(const [p,n,req=[],rank,step=1] of q.costumeStones.get(name).effects)
  if(p.startsWith('extra.skills.')&&req.every(k=>Object.values(stones).includes(k)))add(p.slice(13),n*(rank?Math.floor((c.roSkills[rank]??0)/step):1));
 const allowed=Object.keys(book).filter(id=>book[id].group==='job4'&&shadowAllowed(c,id));
 for(const acc of [false,true]){
  const pool=allowed.filter(id=>book[id].slot.startsWith('acc')===acc);
  const best=pool.find(id=>book[id].skills.some(k=>keys.includes(k)))??pool[0];
  if(!best)continue;
  for(const id of pool.filter(id=>book[id].base===book[best].base)){
   shadowItems[id]={uid:id,owner:c.id,id:+id,r:9};
   worn[book[id].slot]=id;
   for(const k of book[id].skills)add(k,book[id].boost+3*book[id].step);
  }
 }
 let full=load();
 const pieces=Object.fromEntries(Object.entries(c.equipped).map(([slot,uid])=>[slot,c.inventory.find(x=>x.uid===uid)?.itemId]));
 const serpent=c.inventory.filter(x=>Object.values(c.equipped).includes(x.uid)&&x.enchantments?.[2]);
 if(serpent.length===3)for(const inst of serpent){
  const last=inst.enchantments[2];
  inst.enchantments[2]=null;
  const partial=load();
  for(const stat of ['patk','smatk'])assert.equal(full.traits[stat]-partial.traits[stat],10);
  inst.enchantments[2]=last;
 }
 // Hold the two six-socket links constant while removing conditional sources.
 if(disassemble){
  w.cards.fill(null);
  for(const k of Object.keys(stones))delete stones[k];
  for(const k of Object.keys(worn))delete worn[k];
  if(serpent.length===3)serpent[0].enchantments[2]=null;
  for(const k of keys)expected[k]=initial[k]??0;
  full=load();
 }
 for(const k of keys)assert.equal(full.skillWeapons.skills[k]??0,expected[k]??0,k+' gear');
 const hits={};
 q.gearAudit.onRate=(k,rate,ctx)=>{
  if(!keys.includes(k))return;
  hits[k]=(hits[k]??0)+1;
  assert.equal(ctx.skillWeapons.skills[k]??0,expected[k]??0,k);
  assert.ok(Math.abs(rate-1-(expected[k]??0)/100)<1e-7,k+' '+rate+' '+expected[k]);
 };
 return (game,checked,variant,speed,pair,otherPair)=>{
  console.log('NAT',JSON.stringify({id:row.id,job:row.job,pieces,serpent:serpent.filter(x=>x.enchantments[2]).length,variant,speed,checked,hits,hp:game.hp,state:game.state,weapon:w.itemId,budget,card:disassemble?null:card,stones,worn,keys,bonus:keys.map(k=>expected[k]??0),pair,otherPair}));
  assert.ok(!game.god);
 };
}
