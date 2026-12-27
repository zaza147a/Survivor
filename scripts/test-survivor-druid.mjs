import assert from "node:assert/strict";
import {createHash} from "node:crypto";
import {readFileSync} from "node:fs";
import {runInNewContext} from "node:vm";
import {switchJob, upperPromotion, promoteUpper, upperSkillTree, learnJobSkill, remainingJobPoints, saveCurrentJob, resetJobSkills, renewalJobGrowth} from "./survivor-ro-job-progress.mjs";
import {jobCap, baseCap} from "./survivor-renewal-experience.mjs";
import {renewalJobBaseHp} from "./survivor-renewal-stats.mjs";
const read=name=>readFileSync(new URL("./survivor-"+name,import.meta.url),"utf8");
const json=name=>JSON.parse(read(name+".json"));
const rows=json("druid"), tree=json("ro-skill-tree"), hp=json("renewal-hp").jobs, aspd=json("renewal-aspd").jobs;
const api={upperLevel:g=>g.level,upperBuff:{},upperAttack:{},upperPrerequisites:{}};
runInNewContext(read("druid.js"),api);
api.drSetup(rows);
assert.equal(Object.keys(rows).length,76);
for(const [key,row] of Object.entries(rows)){
 assert.equal(key,row.key);
 for(const [req,n] of Object.entries(row.requires))assert.ok(rows[req]?.max>=n,key+" needs "+req);
 for(let i=1;i<=row.max;i++)assert.doesNotMatch(api.drDescription(row,i),/undefined|NaN/,key);
}
let c=switchJob({job:"mage",level:98,jobLevel:50,roSkills:{firebolt:2},look:{gender:"f"}},"druid");
const current=()=>upperSkillTree(tree,c,rows);
assert.equal(jobCap(c),70);assert.equal(baseCap(c),99);
assert.equal(upperPromotion({...c,jobLevel:70}).ready,false);
c={...c,level:99,jobLevel:69};
assert.equal(promoteUpper(c,"karnos"),null);
c.jobLevel=70;
assert.equal(current().jobs.druid.skills.length,25);
assert.equal(learnJobSkill(current(),c,"DR_NOMERCY_CLAW",1),null);
c=learnJobSkill(current(),c,"DR_NOMERCY_CLAW",10,true);
c.druidForm="wolf";
assert.equal(api.drAppearance(c),"druid_werewolf");
assert.equal(api.drFits(c,rows.DR_ICE_TOTEM),false);
assert.equal(api.drFits(c,rows.DR_NOMERCY_CLAW),true);
assert.equal(api.drForm(resetJobSkills(current(),c,"druid")),"human");
c=promoteUpper(c,"karnos");
assert.equal(jobCap(c),70);assert.equal(baseCap(c),200);
assert.equal(upperPromotion({...c,level:199,jobLevel:70}).ready,false);
assert.equal(upperPromotion({...c,level:200,jobLevel:69}).ready,false);
c=promoteUpper({...c,level:200,jobLevel:70},"alitea");
assert.equal(jobCap(c),65);assert.equal(baseCap(c),285);
assert.equal(current().jobs.druid.skills.length,74);
c={...c,level:285,jobLevel:65};
c=learnJobSkill(current(),c,"AT_FRENZY_FANG",5,true);
assert.equal(c.roSkills.ro_at_frenzy_fang,5);
assert.equal(remainingJobPoints(current(),"druid",saveCurrentJob(c)).druid,58);
const mage=switchJob(c,"mage");
assert.equal(mage.roSkills.firebolt,2);assert.equal(api.drForm(mage),"human");
c=switchJob(mage,"druid");assert.equal(c.upperJob,"alitea");assert.equal(api.drAppearance(c),"alitea_werewolf");
for(const [id,lv,start,end,max,expected]of [["druid",70,1,99,40,4250],["karnos",70,99,200,4300,25812],["alitea",65,200,250,26116,37950]]){
 const row=hp[id];
 assert.equal(renewalJobBaseHp(start,row),max);
 assert.equal(renewalJobBaseHp(end,row),expected);
 assert.equal(aspd[id].Fist,156);assert.equal(aspd[id].Shield,-5);
 assert.equal(renewalJobGrowth({...c,upperJob:id==="druid"?null:id,jobLevel:lv},hp).job,id);
}
for(let level=200;level<=250;level++)assert.equal(renewalJobBaseHp(level,{factor:85,increase:4496}),hp.alitea.hp[level-200]);
assert.equal(renewalJobBaseHp(285,hp.alitea),47496);
const dr={},g={level:285,stats:{int:100,ext:{renewalLoadout:{traitValues:{POW:100,SPL:100,CON:100}},upper:{druid:dr}}}};
const profile=(key,lv)=>api.drProfile(g,rows[key],lv);
assert.equal(profile("AT_QUILL_SPEAR",10).ratio,612.75);
dr[6585]=5;
assert.equal(profile("AT_QUILL_SPEAR",10).ratio,796.575);
assert.equal(profile("AT_TEMPEST_FLAP",10).hits,3);
assert.equal(profile("AT_FRENZY_FANG",5).ratio,71.25);
dr[6577]=1;assert.equal(profile("AT_FRENZY_FANG",5).hits,7);
assert.equal(profile("AT_FRENZY_FANG",5).ratio,92.625);
assert.equal(profile("DR_ICE_TOTEM",10).ratio,10);dr[6538]=1;
assert.equal(profile("DR_ICE_TOTEM",10).ratio,42.75);
for(const row of Object.values(rows).filter(s=>s.base))for(let r=1;r<=row.max;r++){
 const p=api.drProfile(g,row,r);
 assert.ok(p.ratio>0&&Number.isInteger(p.hits)&&p.hits>0&&[row.cast,row.fixed,row.delay,row.cd].every(Number.isFinite),row.key);
}
console.log("Druid progression, forms, points, HP, skill requirements and damage profiles passed");

// A high-level save can switch to an unpromoted route. Keep its own capped HP row.
assert.equal(renewalJobBaseHp(285,hp.druid),4250);
assert.equal(renewalJobBaseHp(285,hp.karnos),25812);
assert.equal(renewalJobBaseHp(251,hp.alitea),renewalJobBaseHp(251,{factor:85,increase:4496}));
assert.equal(current().jobs.druid.skills.some(s=>s.triggerOnly),false);
const byId=id=>Object.values(rows).find(s=>s.druid===id);
const casts=[];
api.survivorRenewal=Object.fromEntries(Object.values(rows).map(row=>[row.id,row]));
api.upperStrike=(game,weapon,row,r,targets)=>casts.push({id:row.druid,r,targets:targets.length,profile:api.drProfile(game,row,r)});
const player={x:0,y:0};
Object.assign(g,{time:0,player,healPlayer:n=>{g.hp+=n},hp:0,enemiesInRadius:()=>[{x:128,y:128},{x:161,y:0}]});
g.stats.maxHp=10000;
const after=(id,r=1)=>api.drAfterCast(g,{},byId(id),r,{e:{x:0,y:0}});
for(let i=0;i<6;i++){after(6563);g.time+=9}
assert.equal(api.drStacks(g,"drCharge"),6);
for(const [id,hits] of [[6563,3],[6565,4],[6567,3],[6597,3],[6599,3]]){
 const p=api.drProfile(g,byId(id),1);
 assert.equal(p.hits,hits);
 assert.equal(p.ratio,byId(id).boost.reduce((a,b)=>a+b)/100);
}
after(6565);assert.equal(api.drStacks(g,"drCharge"),0);
after(6563);g.time+=10;assert.equal(api.drStacks(g,"drCharge"),0);
dr[6571]=5;dr[6544]=1;
after(6569);after(6570);after(6602);after(6603);after(6604,5);after(6603);
assert.equal(api.drStacks(g,"drGrowth"),12);
assert.equal(g.hp,500);
after(6604,1);assert.equal(casts.length,0);
after(6569);
assert.equal(g.hp,2100);
assert.equal(api.drStacks(g,"drGrowth"),0);
assert.deepEqual(casts.map(x=>[x.id,x.r,x.targets,x.profile.hits,x.profile.ratio]),[[6574,5,1,3,413.25]]);
after(6592);after(6594);assert.equal(casts.at(-1).id,6593);assert.equal(casts.at(-1).targets,1);
g.time+=10;after(6594);assert.equal(casts.length,2);
after(6592,10);g.time+=14.9;assert.ok(api.drAtMonolith(g));
player.y=225;assert.equal(api.drAtMonolith(g),false);
const load={traits:{patk:0,smatk:0},affinityRates:{magicAttackElement:{water:3}}};
api.drDerived({ext:{}},{hit:0,flee:0,hardDef:0,hardMdef:0,criticalTenths:0},load,{6538:1,6607:1});
assert.deepEqual({...load.affinityRates.magicAttackElement},{water:43,earth:30,wind:30});
// Pin the live size curves independently of the tooltip helper, including the medium cap.
const mediumBonus=[1,1,3,3,5,5,7,7,8,8],weakBonus=[1,1,2,2,3,3,4,4,5,5];
for(const id of [6554,6560])for(let r=1;r<=10;r++){
 const small=id===6554?r:weakBonus[r-1],medium=mediumBonus[r-1],large=id===6560?r:weakBonus[r-1];
 const build={traits:{patk:0,smatk:0},affinityRates:{damageSize:{small:4,medium:7,large:11}}};
 api.drDerived({ext:{}},{hit:0,flee:0,hardDef:0,hardMdef:0,criticalTenths:0},build,{[id]:r});
 assert.deepEqual({...build.affinityRates.damageSize},{small:4+small,medium:7+medium,large:11+large});
 const form=id===6554?"狼形":"鷹形";
 assert.equal(api.drDescription(byId(id),r),form+" · 被動 · 對小型敵人的物理傷害 +"+small+"%，中型 +"+medium+"%，大型 +"+large+"%。");
}
console.log("Druid stack thresholds, triggered spells, area boundaries, healing and elemental bonuses passed");

// Snapshot independently checked against the per-rank guide and ROCalc skill version 10.
// A trigger has no manual cooldown. Other passive rows have no attack profile to compare.
const audit=json("druid-audit");
const rankRows=Object.fromEntries(Object.values(rows).map(v=>[v.druid,v]));
const differences=new Set();
let ranks=0,activeRanks=0,attackRanks=0;
const close=(v,expected,label)=>assert.ok(Math.abs(v-expected)<1e-7,label+" "+v+" vs "+expected);
assert.deepEqual(Object.keys(audit),Object.keys(rankRows));
for(const row of Object.values(rows)){
 const n=row.druid,ev=audit[n],rc=ev.rocalc;
 assert.ok(Number(ev.page)>10100,row.key);
 for(let rank=1;rank<=row.max;rank++){
  ranks++;
  const label=row.key+" Lv."+rank;
  if(ev.kroDuration){
   assert.equal(row.cd,ev.kroCd,label);
   assert.equal(row.duration[rank-1],ev.kroDuration[rank-1],label);
   close(api.drDefend({[n]:rank},100,"neutral"),100-ev.kroReduction[rank-1],label);
   if(n===6559){
    const stats={ext:{},speedMult:1};api.drApply(stats,row,rank);assert.equal(stats.speedMult,1.5);
   }
  }
  if(!rc){assert.ok(!row.base&&!row.triggerOnly,label);continue}
  attackRanks++;
  if(row.base){
   activeRanks++;
   for(const k of ["fixed","cast","delay","cd"])assert.equal(row[k],rc[k],label+" "+k);
  }else assert.equal(rc.cd,0,label);
  const [rate,enhanced]=ev.kro[rank-1];
  const calc=pair=>pair[0]+pair[1]*rank;
  if(rate!==calc(rc.base)||rc.boost&&enhanced!==calc(rc.boost))differences.add(n);
  const attack=row.triggerOnly?{...row,base:rc.base,hits:rc.hits,magic:true,element:n===6574?"Earth":"Water"}:row;
  for(const mode of [0,1,2,3]){
   const truth=({Water:6538,Earth:6544,Wind:6541})[attack.element];
   const state=mode?{6525:1,6532:1,6585:1,[truth]:1}:{};
   const game={time:2,level:231,stats:{int:77,ext:{upper:{druid:state},renewalLoadout:{traitValues:{POW:88,CON:66,SPL:55}}}},drMadness:mode,drCharge:{count:mode?6:0,until:10}};
   const got=api.drProfile(game,attack,rank);
   let expected=mode&&rc.boost?enhanced:rate,hits=ev.kroHits??rc.hits;
   if(attack.magic){
    if(mode||[6596,6601,6604,6605].includes(n))expected=(expected+(n>=6592?55:77)*(n===6540?3:5))*2.31;
    if(mode&&[6542,6543].includes(n))hits+=2;
    if(mode&&[6563,6565,6597,6599].includes(n))hits++;
   }else if(n>=6578){
    expected=(expected+(attack.ranged?66:88)*(n===6581?10:5))*2.31;
    if(n===6582)hits=[2,3,5,7][mode];
    if(attack.ranged&&mode){expected*=1.3;if(n===6590)hits=3}
   }
   close(got.ratio*100,expected,label);assert.equal(got.hits,hits,label);
  }
 }
}
assert.deepEqual([...differences],[6578,6579,6580,6603,6605]);
console.log("Druid ranks",ranks,"attack/trigger ranks",attackRanks,"manual damage and timing ranks",activeRanks);

Object.assign(api,{
 survivorSkillLandingSafe:()=>true,survivorSageOrdinaryTarget:(_,e)=>!e.dead&&!e.removed&&!e.def?.boss,
 survivorEnemyStatusImmune:e=>!!e.immune
});
const functions=read("renewal-skills.js");
runInNewContext(functions.slice(functions.indexOf("function survivorDashLanding("),functions.indexOf("function survivorInvestigate(")),api);
const field={player:{x:0,y:0},bounds:{x0:-500,x1:500,y0:-500,y1:500},time:12,level:285,stats:g.stats};
for(const id of [6527,6535,6578,6581]){
 const s=rankRows[id],e={x:s.range*32,y:0};
 field.player.x=0;field.walk={lineClear:()=>false};
 assert.equal(api.drApproach(field,s,e),false);assert.equal(field.player.x,0);
 field.walk=null;
 assert.equal(api.drApproach(field,s,{...e,x:e.x+1}),false);
 assert.equal(api.drApproach(field,s,e),true);assert.equal(field.player.x,e.x-32);
}
for(let r=1;r<=10;r++){
 field.player.x=0;const target={x:64,y:0};
 api.drOnHit(field,rankRows[6557],r,target);
 assert.equal(target.x,64+32*(r<5?2:r<8?3:4));
 api.drAfterCast(field,null,rankRows[6534],r,{e:target});
 assert.equal(field.player.x,r<6?-96:-160);
}
field.player.x=0;
const pack=Array.from({length:15},(_,i)=>({x:190-i*10,y:0}));pack[12].hiddenUntil=13;pack[13].dead=true;
field.enemiesInRadius=()=>pack;
for(let r=1;r<=5;r++){
 const chosen=api.drTargets(field,rankRows[6605],field.player,192,r);
 assert.equal(chosen.length,5+r);assert.equal(chosen[0].x,50);assert.equal(chosen[1].x,80);
}
for(const e of [{x:180,y:0,immune:true},{x:180,y:0,def:{boss:true}},{x:180,y:0,survivorDummyRecord:{}}]){
 api.drOnHit(field,rankRows[6605],1,e);assert.equal(e.x,180);assert.equal(e.survivorAnkleUntil,undefined);
}
const caught={x:180,y:0};
api.drOnHit(field,rankRows[6605],1,caught);
assert.equal(caught.x,32);assert.equal(caught.survivorAnkleUntil,13);assert.equal(caught.stunUntil,undefined);
for(let rank=1;rank<=10;rank++){
 const ticks=[],seen=[];
 field.schedule=(at,fn)=>ticks.push({at,fn});
 field.enemiesInRadius=()=>[{x:64,y:0},{x:128,y:0}];
 api.upperStrike=(game,w,spell,r,list,center)=>{
  seen.push(list.length);assert.equal(center.x,0);
  assert.equal(api.drIceSkillBonus(game,"KR_ICE_PILLAR"),15);
  const mist=api.drProfile(game,spell,r);
  assert.equal(mist.hits,1);close(mist.ratio*100,(audit[6561].kro[r-1][1]+300)*2.85,"mist");
 };
 const origin={x:0,y:0};
 api.drIceMist(field,{},rankRows[6561],rank,origin);
 const radius=rank<5?96:128;
 field.player.x=radius;field.player.y=-radius;
 for(const n of [6539,6540,6561,6562,6592,6596,6602])
  assert.equal(api.drIceSkillBonus(field,byId(n).key),n<=6562?15:0);
 field.player.x++;assert.equal(api.drIceSkillBonus(field,"DR_ICE_CLOUD"),0);
 field.player.x=field.player.y=0;
 origin.x=300;
 assert.deepEqual(ticks.map(t=>t.at),[1,2,3,4,5,6,7]);
 for(const t of ticks)t.fn();
 assert.equal(api.drIceSkillBonus(field,"KR_ICE_PILLAR"),0);
 assert.deepEqual(seen,Array(7).fill(rank<5?1:2));
}
console.log("Druid movement, control, immunity and all levels of Ice Pillar passed");

// kRO area thresholds and rank-specific charge gains. Test under- and over-cap casts.
for(let r=1;r<=10;r++){
 const width=r<=3?1:r<=6?2:3, edge=width*32, center={x:80,y:0};
 const inside={x:80+edge,y:edge}, outside={x:80-edge,y:edge+1};
 const storm=byId(6590);
 assert.equal(storm.area[r-1],width);
 assert.deepEqual(api.drTargets({player,enemiesInRadius:()=>[inside,outside]},storm,center,edge,r),[inside]);
 assert.ok(api.drDescription(storm,r).includes((2*width+1)+"×"+(2*width+1)));
}
for(let r=1;r<=5;r++){
 g.drCharge=null;
 after(6599,r);assert.equal(api.drStacks(g,"drCharge"),r+1);
 g.time+=9;
 after(6597);assert.equal(api.drStacks(g,"drCharge"),r===5?0:r+2);
 g.drCharge={count:5,until:g.time+1};
 after(6599,r);assert.equal(api.drStacks(g,"drCharge"),6);
 assert.equal(profile("AT_ROARING_CHARGE",r).hits,3);
 after(6599,r);assert.equal(api.drStacks(g,"drCharge"),0);
 assert.equal(profile("AT_ROARING_CHARGE",r).hits,2);
}
{
 const source=read("renewal-skills.js"), callbacks=[];
 runInNewContext(source.slice(source.indexOf("function survivorSetRenewalBuff("),source.indexOf("function survivorCelestialFamily(")),api);
 const shot=byId(6586);
 const actor={time:0,stats:{ext:{}},addBuff(){},schedule:(delay,cb)=>{assert.equal(delay,5);callbacks.push(cb)},
  recomputeStats(){
   this.stats={ext:{}};
   for(const buff of this.survivorRenewalBuffs.values())if(buff.until>this.time)buff.apply(this.stats);
   const rates={traits:{},damageRates:{meleeDamage:2,rangedDamage:4},affinityRates:{magicAttackElement:{all:3}}};
   api.drDerived(this.stats,{},rates,this.stats.ext.upper?.druid??{});
   this.bonus=[rates.damageRates.meleeDamage,rates.damageRates.rangedDamage,rates.affinityRates.magicAttackElement.all];
  }};
 const fire=()=>api.drAfterCast(actor,{},shot,10);
 fire();actor.time=10;fire();assert.equal(api.drStacks(actor,"drGaleCharge"),1);
 for(let i=2;i<=5;i++){actor.time+=9;fire();assert.equal(api.drStacks(actor,"drGaleCharge"),i)}
 assert.equal(callbacks.length,0);
 fire();assert.equal(api.drStacks(actor,"drGaleCharge"),0);
 assert.deepEqual(actor.bonus,[17,19,18]);
 actor.time++;
 for(let i=0;i<6;i++)fire();
 actor.time+=4;callbacks[0]();actor.recomputeStats();
 assert.deepEqual(actor.bonus,[17,19,18]);
 actor.time++;callbacks[1]();assert.deepEqual(actor.bonus,[2,4,3]);
 assert.equal(actor.survivorRenewalBuffs.size,0);
}
{
 const o={x:64,y:32},b={x0:0,y0:0,x1:384,y1:320};
 const arena={player:{x:0,y:32},bounds:b,walk:{walkable:()=>true}};
 assert.ok(api.drTerraClear(arena,o));
 assert.ok(!api.drTerraClear(arena,{x:0,y:0}));
 for(const [tx,ty] of [[64,32],[96,32],[32,0]]){
  arena.walk.walkable=(x,y)=>x!==tx||y!==ty;
  assert.equal(api.drApproach(arena,byId(6602),o),false);
 }
 arena.enemiesInRadius=()=>[{x:385,y:32},{x:384,y:32},{x:64,y:81},{x:128,y:32},{x:32,y:32},{x:-1,y:32}];
 assert.deepEqual(api.drTargets(arena,byId(6602),o,384).map(t=>t.x),[32,128,384]);
}
console.log("Gale refresh and expiry, Tempest area, Roaring Charge and Terra Wave terrain passed");

// Optional packaged-site check. Trigger-only children are described by the parent, never learnable rows.
if(process.argv[2]){
 const {join}=await import("node:path");
 const root=process.argv[2];
 const html=readFileSync(join(root,"wiki.html"),"utf8");
 const data=JSON.parse(html.match(/<script type="application\/json" id="data">([\s\S]*?)<\/script>/)[1]);
 assert.deepEqual(data.updates,json("updates"));
 let count=0;
 for(const {key,id,max,triggerOnly} of Object.values(rows)){
  const item=data.skills[id];
  if(triggerOnly){assert.equal(item,undefined,id);continue}
  assert.equal(item.key,key);
  assert.ok(item.image.startsWith("assets/druid/icons/"+key.toLowerCase()+"."),key);
  assert.equal(item.descriptions.length,max,key);
  count+=max;
 }
 assert.equal(count,550);
 const descriptions=id=>data.skills[byId(id).id].descriptions;
 for(const id of [6554,6560])for(const [index,text]of descriptions(id).entries())
   assert.equal(text,api.drDescription(byId(id),index+1)+"是否暴擊由該次攻擊判定。");
 for(const {druid:id,crit,form,boost,magic}of Object.values(rows)){
   if(crit)assert.ok(descriptions(id).every(text=>text.includes(form==="wolf"?"僅狂亂達 3 層時可暴擊":"僅蒼穹霸主生效時可暴擊")),String(id));
   if(boost&&!magic&&id<6578)assert.ok(descriptions(id).every(text=>text.includes(form==="wolf"?"狼之狂怒時每段":"鷹之狂怒時每段")),String(id));
 }
 for(const [id,hits]of [[6542,4],[6543,6]])
   assert.ok(descriptions(id).every(text=>text.includes("風之真理時增至 "+hits+" 段")));
 assert.ok(descriptions(6585).every(text=>text.includes("+30%")&&text.includes("5×7")&&text.includes("增至 3 段")));
 assert.ok(descriptions(6571).every(x=>x.includes("綻放")));
 assert.ok(descriptions(6592).every(x=>x.includes("新星")));
 for(const [id,token] of [[6561,"+15%"],[6586,"5 秒疾風加速"],[6599,"充電 +"],[6602,"暫未開放消除"]])
  assert.ok(descriptions(id).every(x=>x.includes(token)),String(id));
 for(const [i,line] of descriptions(6590).entries()){
  const cells=i<3?3:i<6?5:7;
  assert.ok(line.includes(cells+"×"+cells));
 }
 const prizes=[400999,401175,590116,401340,520060,401195];
 const upgrades={520055:620038,520072:620038,510205:510140};
 const loot=[510189,510191,620057,510193,620059];
 const defs=[...json("depth-gear"),...json("frontier")].filter(x=>x.upper==="alitea");
 assert.equal(defs.length,14);
 const art=JSON.parse(readFileSync(join(root,"assets/capsule/catalog.json"),"utf8"));
 const manifest=JSON.parse(readFileSync(join(root,"assets/manifest.json"),"utf8"));
 for(const {id,name} of defs){
  const d=data.gear[id];
  assert.equal(d.name,name);
  assert.ok(d.desc.includes("限 Alitea 裝備。"),name);
  assert.equal(d.image,"assets/"+manifest.items[id].art);
  assert.doesNotMatch(d.desc.join(""),/圖片待補|暫代圖示|共用圖示/);
  for(const [key,kind] of [["art","collection"],["icon","item"]]){
   const png=readFileSync(join(root,"assets",manifest.items[id][key]));
   assert.equal(createHash("sha256").update(png).digest("hex"),art[id][kind],name);
   if(key==="art")assert.deepEqual([png.readUInt32BE(16),png.readUInt32BE(20)],[75,100]);
  }
  assert.equal(d.capsule,prizes.includes(id),name);
  assert.equal(d.frontierFrom,upgrades[id],name);
  const drops=Object.values(data.mobs).flatMap(m=>m.drops.filter(x=>x.type==="gear"&&x.key===id));
  assert.equal(drops.length>0,loot.includes(id),name);
  if(id===510189)assert.deepEqual(drops.map(x=>x.rate),[150]);
  assert.equal(!!data.enchants[id],![590116,520060].includes(id),name);
 }
 for(let i=1270175;i<=1270186;i++){
  assert.ok(data.shadow[i].sources.includes("地圖掉落"));
  assert.ok(readFileSync(join(root,data.shadow[i].image)).length>0);
 }
 for(let i=314804;i<=314810;i++){
  assert.equal(data.stones[i].active,true);
  for(const slot of [1,2])assert.ok(data.recipes[data.enchants[480471].recipe][slot].some(([,first])=>first[0]===i));
 }
 for(let i=314269;i<=314295;i++)if(i<=314270||i>=314277)assert.equal(data.stones[i].active,true);
 console.log("Druid Wiki verified 14 pieces, 12 shadow items, 28 enchantments and acquisition");
 console.log("Druid Wiki verified 550 learnable skill levels, two triggered skills and current news");
}
