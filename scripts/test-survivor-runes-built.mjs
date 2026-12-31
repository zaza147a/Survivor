import assert from 'node:assert/strict';import {gunzipSync} from 'node:zlib';
import './native-host.mjs';
import fs from 'node:fs';
import {pathToFileURL} from 'node:url';
const root=process.argv[2];
if(!root)throw Error("Pass a built solo site directory");
const benchmark=process.argv.includes("--benchmark") ? await import("./benchmark-survivor-combat.mjs") : null;
const benchmarkOptions=benchmark?.combatOptions(process.argv.slice(3));
const path=root+'/build/';
const target=path+'rune-probe-'+process.pid+'.mjs';
let source=fs.readFileSync(path+'main-B5fPZH1M.js','utf8');
const b=source.lastIndexOf('LV().catch('),end=source.indexOf(';export{',b);
if(b<0||end<0)throw Error('missing entry')
source=source.slice(0,b)+'Promise.resolve()'+source.slice(end)+'\n'+fs.readFileSync('scripts/test-fixtures/actors.js','utf8')+'\nexport const qrune={runeCoreRates,runeCoreDamage,runeRepeat,survivorUpperAim,survivorUpperCast,survivorDummyStart,survivorRaidDamage,gauntletActive,runeMissile,survivorCriticalChance,survivorIndependentCooldown,Sk,hm,Iw,survivorSelectAttackElement,survivorAttackCard,pt,Oc,yg,Is,Mn,be,survivorEquipPreviewWeapons,survivorRegisterSourceSkills,survivorPreviewCharacter,survivorHighTree,survivorRenewal,survivorRenewalAllowed,we,runeCatalog,runePresets,runePair,runeRow,upperNames,upperRoutes,secondParents,gauntletRaid,runeRoute,survivorSourceRegion,survivorRaidFor,survivorReadyMaps,Xe,runeHit,upperStrike,gauntletMode,survivorAdaptExpedition,We,re,runeReward,svCoreReadJob,survivorKnownRanks,runeEquip,runeAvoid,runeMitigate,runeDefenseTick,survivorSpreadKind};';
for (const [original, substitute] of [
  ['this.world3d=new UE(this.map,document.getElementById("stage"))', 'this.world3d=new NativeWorld(this.map)'],
  ['this.ambient=new _T(this.map),this.mapEffects=new yN(this.map)', 'this.ambient=new NativeWorld(this.map),this.mapEffects=new NativeWorld(this.map)'],
  ['this.player=new fc(t,s)', 'this.player=new NativeAvatar(t,s)'],
]) {
  assert.ok(source.includes(original), original);
  source = source.replace(original, substitute);
}
source+='\n'+fs.readFileSync('scripts/native-simulation-api.js','utf8').replaceAll('coffeeUseJob','svCoreUseJob');
// Fix only the custom spell roll and collect settlement values before the
// route divisor. All weapon aim, cast, damage and buff code runs normally.
if(!benchmark&&!process.argv.includes("--clear"))source=source.replace("const direct=runeDirect(this,e,s,runeValue,f);",
 'const direct=runeDirect(this,e,s,runeValue,f,this.auditRoll);if(this.auditRoll&&s.survivorAttackKind==="magic")this.auditResults.push([runeValue,direct.value,direct.critical,s.src,["Fire","Water","Wind"].map(el=>Math.max(0,survivorOutgoingRate(this,el,survivorOriginalMonster(e),e)??100)/100),this.time,this.runes.charges]);');
// Capture the amounts on both sides of the actual hit pipeline, before raid reduction.
if(process.argv.includes("--natural")||process.argv.includes("--links")||process.argv.includes("--isolation")){
 const start="const direct=runeDirect(this,e,s,runeValue,f,this.auditRoll);";
 const end=":direct.value;";
 assert.ok(source.includes(start)&&source.indexOf(end)>source.indexOf(start));
 source=source.replace(start,"const linkInput=runeValue;"+start)
  .replace(end,end+"if(this.linkAudit)this.linkAudit(s,e,linkInput,direct.value,runeValue,f);");
}
if(benchmark||process.argv.includes("--clear")){
 source=source.replace("export const qrune={","export const qrune={Ae,Pt,Yo,sd,st,Rw,survivorCleanEquipment,LE,Zt,capsuleCardFits,shadowAllowed,shadowBook,enchantCompatible,capsuleSlotAllowed,capsulePlan,costumeStones,runeActionSpeed,runeBonus,gauntletApply,runZenyIncome,shadowRoute,survivorChooseLevelCard,survivorChooseChestCard,traitAllocation,initBattle(preferences){survivorUi={preferences}},");
}
if(benchmark)source=benchmark.prepareCombat(source);
if(process.argv.includes("--haste")){
 const line="if(this.runes)runeValue=runeCoreDamage(this,s,runeValue);";
 assert.ok(source.includes(line));
 source=source.replace(line,"if(this.runes){const beforeCore=runeValue;runeValue=runeCoreDamage(this,s,runeValue);this.coreAudit?.(s,beforeCore,runeValue);}")
  .replace("export const qrune={","export const qrune={setMovement(mode){survivorUi={preferences:{mode,autoCards:true,retry:true}}},survivorActionInterval,survivorSkillSharedDelay,runeActionSpeed,survivorAttachRecovery,gauntletApply,gauntletSettle,runZenyIncome,")
  .replace("runeEquip(g,st(id),Pt().customRunes?.[id]);","runeEquip(g,gearAudit.hero,gearAudit.wallet.customRunes?.[id]);")
  .replace("...gauntletPerks(Pt(),id),mode","...gauntletPerks(gearAudit.wallet,id),mode")
  .replace("const w=Pt(),amount=result.zeny","const w=gearAudit.wallet,amount=result.zeny")
  .replace("if(next){Yo(next);runeSettlements.add(result)}","if(next){gearAudit.save(next);runeSettlements.add(result)}");
}
if(process.argv.includes("--spread")){
 const marker="let y=survivorRaidDamage(e,e.runeGuard?";
 assert.ok(source.includes(marker));
 source=source.replace(marker,"this.spreadAudit?.(e,s,survivorBeforeReduction,runeValue);"+marker);
}
if(process.argv.includes("--dummy")){
 // Supply a test player and wallet, leaving the training and hit pipelines intact.
 source=source.replace("new Is(Es,Oc(c),room.sheets","(svCoreTraining=room)&&new Is(room.app,Oc(c),room.sheets")
  .replace("survivorAttachPost(e);","")
  .replace("runeEquip(g,st(id),Pt().customRunes?.[id])","runeEquip(g,fixture.hero,fixture.wallet.customRunes[id])")
  .replace("...gauntletPerks(Pt(),id),mode","...gauntletPerks(fixture.wallet,id),mode")
  .replace("export const qrune={","const fixture={}; export const qrune={fixture,");
}
if(process.argv.includes("--gear")||process.argv.includes("--natural")){
 const marker="const basicDamage=survivorTaiwanBasicDamage(game,enemy,hit,accuracy);";
 assert.ok(source.includes(marker));
 source=source.replace("export const qrune={","const gearAudit={}; export const qrune={gearAudit,survivorChooseLevelCard,survivorChooseChestCard,runeBonus,Ao,X5,survivorWeaponRecords,traitAllocation,shadowRoute,Ae,K5,Lh,Vo,survivorJobCanEquip,survivorSkillGearFits,costumeStones,")
  .replace("shadowGear(Pt(),character)","shadowGear(gearAudit.wallet??Pt(),character)")
  .replace("costumeState(Pt(),character)","costumeState(gearAudit.wallet??Pt(),character)")
  .replace(marker,"gearAudit.onRate?.(damageSkillKey,skillRate,ctx);"+marker);
}
if(process.argv.includes("--balance")){
 assert.ok(process.argv.includes("--jobs"),"--balance requires --jobs");
 source=(await import("./rune-balance-check.mjs")).instrumentBalance(source);
}
fs.writeFileSync(target,source,{flag:'wx'});
process.on('exit',()=>fs.unlinkSync(target));
const {qrune:q}=await import(pathToFileURL(target));
q.survivorRegisterSourceSkills()
console.log('registry',Object.keys(q.survivorRenewal).length)
for(const row of q.runeCatalog){
 for(const key of row.keys){
  const native=Object.values(q.survivorRenewal).find(s=>s.key===key);
  assert.ok(native,key);
  if(native.area)assert.ok(row.tags.includes("範圍"),key);
  if(native.cast)assert.ok(row.tags.includes("變動詠唱"),key);
  if(row.tags.includes("魔法"))assert.ok(native.magic||key==="ABC_FROM_THE_ABYSS"&&native.kind==="highSupport",key);
 }
}
// Check the built skill trees and the playable attack registry independently of the rune list.
{
 const db=JSON.parse(fs.readFileSync(root+'/wiki.html','utf8').split('id="data">')[1].split('</script>')[0]);
 let count=0,jobs=0;
 for(const job of Object.values(db.classes).filter(x=>x.stage==="四轉")){
  const keys=new Set(q.runeCatalog.filter(r=>r.job===job.name).flatMap(r=>r.keys));
  let attacks=0;
  for(const id of job.skills){
   const key=db.skills[id].key;
   const s=Object.values(q.survivorRenewal).find(s=>s.key===key);
   assert.ok(s,key);
   if(!q.survivorAttackCard(s.id)&&s.kind!=="attack"&&key!=="ABC_FROM_THE_ABYSS")continue;
   assert.ok(keys.has(key),job.name+" missing "+key);
   attacks++;
  }
  assert.ok(attacks>0,job.name);
  jobs++;count+=attacks;
 }
 assert.equal(jobs,21);
 console.log('RUNE_JOB_COVERAGE',jobs,count);
}
// Core-specific range and movement must not change the other attack slot.
for(const swap of [false,true]){
 const skill=id=>Object.values(q.survivorRenewal).find(s=>s.key===q.runeCatalog[id-1].keys[0]);
 const state=id=>({id,mode:'customDummy',ids:new Set([skill(id).id]),p:'殺取撲凍盲殊'});
 const slots=(a,b)=>swap?{...state(b),second:state(a)}:{...state(a),second:state(b)};
 const weapon=s=>({id:s.id,rank:s.rank,reach:()=>64,mod:()=>({})});
 const g={time:1,trainingDamage:{custom:true},player:{x:0,y:0},loadout:{},weapons:[],
  stats:{ext:{upper:{druid:{6524:1}},renewalLoadout:{weaponType:'Dagger',level:285}}},
  survivorRenewalBuffs:new Map(),walk:{lineClear:()=>true,walkable:()=>false}};
 let reach;
 g.priorityEnemies=(_,range)=>{reach=range;return []};
 g.runes=slots(7,4);
 for(const id of [4,7]){
  const s=skill(id);
  q.survivorUpperAim(g,weapon(s),s);
  assert.equal(reach,id===7?192:64,s.key+' reach');
 }
 g.runes=slots(135,141);
 const claw=skill(141),e={x:48,y:0,hp:1000,def:{}};
 assert.equal(q.survivorUpperCast(g,weapon(claw),claw,{e}),false,'Primal Claw still needs a legal landing');
}
console.log('RUNE_MOVEMENT_ISOLATION_OK');
const empty=q.Mn.EMPTY,dirs=Array.from({length:8},()=>Array(128).fill(empty));
q.re.sheet=()=>({loaded:true,textures:[empty],frames:[],action:()=>({delay:100,dirs,sounds:{}})});
q.re.sheetInfo=q.re.sheet;q.re.loadSheets=async()=>{};q.re.manifest=JSON.parse(fs.readFileSync(root+'/assets/manifest.json'));
q.Is.prototype.setStageMood=()=>{};
{
 const player={x:0,y:0},e={x:160,y:0,hp:1,def:{}};
 const fx=[],queue=[],r={mode:'runeField',id:31,p:'返'};
 const g={player,runes:r,script:{survivorRaid:q.runeRoute('runeField'),survivorExpedition:{customRaid:true,runeZone:'runeField'}},
  fxRoom:()=>true,addFx:f=>fx.push(f),world3d:{project:(x,y)=>({x,y})},
  schedule:(delay,fn)=>queue.push([delay,fn]),enemiesInRadius:()=>[],survivorCanHit:()=>true};
 const point=f=>[Math.round(f.anchor.x),Math.round(f.anchor.y)];
 q.runeMissile(g,r,e,'a',100,true);
 assert.equal(fx.length,8);
 for(const f of fx){assert.deepEqual(point(f),[0,0]);assert.equal(f.update(40),false);assert.equal(f.update(300),true)}
 const ends=fx.splice(0).map(point);
 assert.equal(new Set(ends.map(String)).size,8);
 player.y=90;
 queue.find(([d])=>d===.35)[1]();
 assert.deepEqual(fx.map(point),ends);
 for(const f of fx){assert.equal(f.update(300),true);assert.deepEqual(point(f),[0,90])}
 fx.length=0;
 q.runeMissile(g,r,e,'a',100,false);
 e.x=320;
 queue.find(([d])=>d===.3)[1]();
 assert.equal(fx.length,1);assert.deepEqual(point(fx[0]),[160,0]);
 fx[0].update(300);assert.deepEqual(point(fx[0]),[0,90]);
 g.fxRoom=()=>false;
 q.runeMissile(g,r,e,'a',100,true);
 assert.equal(fx.length,1);
 console.log('RUNE_NOVA_RETURN_FX_OK');
}
const app={renderer:new Proxy({},{get:()=>()=>{}}),stage:new q.be,canvas:document.createElement('canvas'),ticker:{add(){},remove(){}},screen:{width:1280,height:720}},events=new Proxy({},{get:()=>()=>{}});
if(benchmark){
 await benchmark.benchmarkCombat(q,app,events,benchmarkOptions);
 await new Promise(resolve=>process.stdout.write("",resolve));
 process.exit(0);
}
if(process.argv.includes("--clear")){
 await (await import("./rune-clear-check.mjs")).checkClears(q,app);
 process.exit(0);
}
// Learn the field without putting it in the attack queue. Only a normal hit
// can create its cast, and the active weapon's timer must keep ticking.
if(process.argv.includes("--abyss")){
 const zone="runeVault",r=q.runeRoute(zone),stage=r.sourceId,name="terrain/"+stage,base="client/assets/"+name+"/";
 const scene=JSON.parse(fs.readFileSync(base+"scene.json")),w=scene.width*2,h=scene.height*2;
 const map={...scene,name,ambient:null,warps:[],lights:[],fires:[],walk:{w,h,mask:new Uint8Array(gunzipSync(fs.readFileSync(base+"mesh.bin")).subarray(-w*h))}};
 q.re.maps.set(name,map);q.re.maps.set(q.pt[stage].map,map);
 const orb="ro_abc_from_the_abyss",field="ro_abc_abyss_square";
 let baseline;
 for(const speed of [1,3]){
  let seed=2831;
  Math.random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  q.hm({rng:[2654435769,608135816,3084996962,seed],locals:new Map()});
  const c=q.survivorPreviewCharacter("rogue",[orb]);
  Object.assign(c,{advanced:true,rebirths:1,rebirthJob:"rogue",upperJob:"abyss_chaser",level:285,jobLevel:60,priorJobLevel:70,newPayonEnabled:true,
   stats:{...c.stats,agi:110,int:110,dex:130},roSkills:{[orb]:5,[field]:5}});
  q.survivorEquipPreviewWeapons(c,[orb]);
  const load={...q.yg(c),survivorAttackRanks:{},learned:[orb],survivorCastRules:{basic:{priority:1}}};
  const g=new q.Is(app,q.Oc(c),{},{...load,survivorExpeditionVersion:1,survivorExpedition:{sourceId:stage,raid:true,customRaid:true,runeZone:zone,runeMods:"123",finalId:r.bosses.at(-1)}},events,stage);
  try{
   g.charExp=new q.Iw(c);
   g.spawnHold=true;g.stats.ext.renewalDerived.hit=2000;g.stats.ext.renewalLoadout.equipAtk=5000;g.stats.ext.renewalLoadout.otherMatk=5000;g.stats.atk=g.stats.matk=5000;
   q.runeEquip(g,c,{one:{core:252,pair:"毀"},two:{core:255,pair:"移"},threshold:0});
   assert.equal(g.runes?.id,252);
   assert.equal(g.runes.second?.id,255);
   assert.ok(!g.weapons.some(w=>w.id===field));
   const cooling=q.we[field].create();
   cooling.survivorBaseRank=5;cooling.timer=40;g.weapons.push(cooling);
   const boss=g.spawnBoss(r.bosses.at(-1),g.player.x+5,g.player.y);
   boss.damage=0;boss.busyUntil=Infinity;boss.update=()=>{};
   const log=[],damage=g.damageEnemy.bind(g);
   g.damageEnemy=(enemy,n,hit)=>{
    const d=damage(enemy,n,hit);
    if(d>0&&[orb,field].includes(hit.src))log.push([hit.src,!!hit.runeEcho,d]);
    return d;
   };
   for(let i=0;i<900;i+=speed){
    boss.x=g.player.x+5;boss.y=g.player.y;boss.hp=boss.maxHp;
    g.advance(speed/30);
   }
   assert.ok(Math.abs(cooling.timer-10)<1e-5);
   for(const src of [orb,field])for(const echo of [false,true])assert.ok(log.some(h=>h[0]===src&&h[1]===echo),src+" echo "+echo);
   if(baseline)assert.deepEqual(log,baseline);
   baseline=log;
   console.log("ABYSS_AUTO_OK",speed,log.length,cooling.timer);
  }finally{g.destroy()}
 }
 process.exit(0);
}
if(process.argv.includes("--dummy")){
 const name='terrain/ecl_tdun03',base='client/assets/'+name+'/';
 const scene=JSON.parse(fs.readFileSync(base+'scene.json')),w=scene.width*2,h=scene.height*2;
 q.re.maps.set(name,{...scene,name,ambient:null,warps:[],lights:[],fires:[],walk:{w,h,mask:new Uint8Array(gunzipSync(fs.readFileSync(base+'mesh.bin')).subarray(-w*h))}});
 const key='ro_wh_fragment_bolt',c=q.survivorPreviewCharacter('hunter',[key]);
 Object.assign(c,{advanced:true,rebirths:1,rebirthJob:'hunter',upperJob:'windhawk',level:285,newPayonEnabled:true,roSkills:{[key]:5}});
 q.survivorEquipPreviewWeapons(c,[key]);
 q.fixture.hero=c;
 const wallet=q.fixture.wallet={customRunes:{[c.id]:{one:{core:31,pair:'返'},aura:{core:'赤',pair:''}}},customPerks:{[c.id]:{level:20,autoElement:true}}};
 const before=JSON.stringify(wallet);
 const room={app,events,rewardSettings:{},original:c,sheets:{},info:{},peak:{}};
 for(const [level,enabled,toggle,dummyReduction,expected] of [
  [285,true,0,99,100000000],[285,true,1,undefined,5000],[285,true,1,99.99,10000],
  [285,true,1,99.999999,1],[285,true,1,0,100000000],[285,true,1,100,0],
  [285,true,1,62.5,37500000],[285,true,0,62.5,100000000],[284,true,1,100,100000000],[285,false,1,100,100000000]
 ]){
  c.level=level;c.newPayonEnabled=enabled;
  const custom=level===285&&enabled&&toggle===1;
  q.survivorDummyStart(room,{dummyReduction,customDummy:toggle,Class:"Boss",Race:"Formless",Size:"Large",Element:"Neutral",ElementLevel:2,Res:0,Mres:0,Defense:0,MagicDefense:0});
  const g=room.game,e=g.enemies.find(x=>x.survivorDummyRecord);
  assert.equal(g.trainingDamage.peak,0);
  assert.ok(!g.towerRun&&!g.script.survivorRaid);
  assert.equal(g.trainingDamage.custom,custom);
  assert.equal(q.survivorSpreadKind(g,{src:g.basicAttack}),custom?undefined:"ranged");
  assert.equal(!!g.survivorCustomPerks?.autoElement,custom);
  assert.equal(q.survivorRaidDamage(e,100000000,g),expected);
  assert.equal(q.gauntletActive(g)?.level,custom?20:undefined);
  assert.equal(g.runes?.id,custom?31:undefined);
  assert.equal(g.runeAura?.ids,custom?'赤':undefined);
  assert.equal(g.hp,custom?Math.floor(g.stats.maxHp/2):g.stats.maxHp);
  for(let j=0;j<300;j++)g.advance(1/30);
  assert.equal(g.trainingDamage.peak>0,expected>0);
  if(custom)assert.ok(g.runes.count>0);
  assert.equal(e.hp,e.maxHp);
  assert.equal(JSON.stringify(wallet),before);
  console.log("DUMMY_OK",level,enabled,toggle,room.info.textContent,g.trainingDamage.peak);
 }
 room.game.destroy();process.exit(0);
}
function run(zone,speed,dual=false,spell=null){
 const r=q.runeRoute(zone),stage=r.sourceId,name='terrain/'+stage,base='client/assets/'+name+'/';
 const scene=JSON.parse(fs.readFileSync(base+'scene.json')),w=scene.width*2,h=scene.height*2;
 const map={...scene,name,ambient:null,warps:[],lights:[],fires:[],walk:{w,h,mask:new Uint8Array(gunzipSync(fs.readFileSync(base+'mesh.bin')).subarray(-w*h))}};
 q.re.maps.set(name,map);q.re.maps.set(q.pt[stage].map,map);
 const job=spell?'wizard':'hunter';
 const skills=spell?['ro_ag_crimson_arrow']:dual?['ro_wh_fragment_bolt','ro_wh_galestorm']:['ro_wh_fragment_bolt'],c=q.survivorPreviewCharacter(job,skills);
 Object.assign(c,{advanced:true,rebirths:1,rebirthJob:job,upperJob:spell?'arch_mage':'windhawk',level:285,newPayonEnabled:true,roSkills:Object.fromEntries(skills.map(k=>[k,5]))});
 q.survivorEquipPreviewWeapons(c,skills);
 let load=q.yg(c);load.survivorAttackRanks={...c.roSkills};load.learned=skills;
 assert.equal(q.survivorKnownRanks(c,()=>true)[skills[0]],5);
 let game=new q.Is(app,q.Oc(c),{},{...load,survivorExpeditionVersion:1,survivorExpedition:{sourceId:stage,raid:true,customRaid:true,runeZone:zone,runeMods:"123",finalId:r.bosses.at(-1)}},events,stage);
 assert.equal(game.script.survivorRaid.mods.code,"123");
 assert.equal(game.script.survivorExpedition.runeMods,"123");
 const choice=spell?{holes:{one:6},one:{core:15,pair:spell.p},aura:{core:spell.aura??"狂準",pair:""}}:{holes:{one:3,two:3,defense:3},threshold:0,one:{core:31,pair:'短返盛'},two:dual?{core:30,pair:'爆廣聚'}:null,defense:{core:'盾',pair:'固靈息'}};
 q.runeEquip(game,{...c,level:284},choice);assert.equal(game.runes,undefined);
 q.runeEquip(game,c,choice);assert.equal(game.runes?.id,spell?15:31);
 if(spell){
  game.auditRoll=()=>spell.roll;
  game.auditResults=[];
  const ctx=game.stats.ext.renewalLoadout;
  ctx.otherMatk=5000;game.stats.matk=5000;
  ctx.traits={...ctx.traits,crate:999};
  ctx.damageRates={...ctx.damageRates,criticalDamage:900};
  game.stats.critMult=10;
 }
 if(spell)game.loadout.survivorCastRules={[skills[0]]:{priority:1}};
 game.god=true;game.expNext=1e12;
 const log=[],deal=game.damageEnemy.bind(game);
 game.damageEnemy=(e,n,h)=>{const d=deal(e,n,h);if(d>0&&e===boss)log.push([game.time,h.src,h.part,d]);return d};
 const boss=game.spawnBoss(r.bosses[dual?2:0],game.player.x+1,game.player.y);
 for(let j=0;j<(spell?.ticks??(200*speed))/speed;j++)for(let tick=0;tick<speed;tick++){boss.x=game.player.x+1;boss.y=game.player.y;boss.hp=boss.maxHp;game.tick(1/30)}
 if(spell){
  assert.ok(game.auditResults.some(x=>x[3]===skills[0]), "no spell landed");
  for(const [before,after,crit,src,rates] of game.auditResults){ if(src!==skills[0]){assert.equal(crit,false);continue}
   assert.equal(crit,spell.factor>1);
   const [fire,water,wind]=rates;
   if(spell.aura==="雷"){
    assert.ok(after>=Math.round(before*(1+.05*wind))&&after<=Math.round(before*(1+.5*wind)));
   }else{
    const affinity=spell.aura==="怒恨"?1+.3*fire+.25*water:1;
    assert.equal(after,Math.round(before*affinity*spell.factor));
   }
  }
  console.log("arch_mage",spell.aura??"狂準",spell.p,game.auditResults.filter(x=>x[3]===skills[0]).length,"hits x",spell.factor);
  const hits=game.auditResults.filter(x=>x[3]===skills[0]).length;
  if(spell.p.includes("蓄")){
   assert.ok(game.runes.rechargeBySkill.has(skills[0]));
   // A long cast gap can expire the previous eight-second stack.
   let count=0,until=-1;
   for(const [,,,,,time,charges] of game.auditResults.filter(x=>x[3]===skills[0])){
    count=until>time?Math.min(3,count+1):1;
    assert.equal(charges,count);
    until=time+8;
   }
   assert.equal(count,3);
   console.log("charge timings",speed,game.auditResults.filter(x=>x[3]===skills[0]).map(x=>[Number(x[5].toFixed(2)),x[6]]));
  }
  game.destroy();return hits;
 }
 const hits=log.filter(v=>v[2]==='符文'&&v[1]===skills[0]).length;
 if(dual){
  assert.equal(game.runes.second.id,30);
  console.log('dual casts',game.runes.count,game.runes.second.count);
  assert.ok(game.runes.count>0&&game.runes.second.count>0);
  assert.equal(game.runeDefense.core,'盾');
 }else{
 assert.ok(hits>=2*speed-1);
 assert.equal(hits,game.runes.count);
 }
 assert.equal(boss.def.name,r.titles[dual?2:0]);
 console.log(zone,speed,'casts',game.runes.count,'nova',hits);
 assert.equal(q.survivorSpreadKind(game,{src:skills[0],part:"技能"}),undefined);
 assert.equal(q.survivorSpreadKind(game,{src:"atk_bow"}),undefined);
 assert.ok(q.runeAvoid(game,"roll",()=>0));
 assert.ok(game.runeDefense.shield>0);
 q.runeEquip(game,c,{defense:{core:"壁",pair:"緩"}});
 game.hp=1;game.runeDefense.debt.set(0,2);
 game.stats.revives=0;game.revivesUsed=99;
 q.runeDefenseTick(game);assert.equal(game.player.dead,true);
 delete game.script.survivorExpedition.customRaid;
 q.runeEquip(game,c,choice);assert.equal(game.runes,undefined);
 game.destroy();
}
if(process.argv.includes("--spread")){
 for(const zone of ['runeVault','runeField']){
  const r=q.runeRoute(zone),stage=r.sourceId,name='terrain/'+stage,base='client/assets/'+name+'/';
  const scene=JSON.parse(fs.readFileSync(base+'scene.json')),w=scene.width*2,h=scene.height*2;
  const map={...scene,name,ambient:null,warps:[],lights:[],fires:[],walk:{w,h,mask:new Uint8Array(gunzipSync(fs.readFileSync(base+'mesh.bin')).subarray(-w*h))}};
  q.re.maps.set(name,map);q.re.maps.set(q.pt[stage].map,map);
  for(const [id,job,upperJob,rad] of [[8,'knight','dragon_knight'],[35,'hunter','windhawk'],[117,'ninja','shinkiro',96],[30,'hunter','windhawk',128],[15,'wizard','arch_mage',32]]){
  const row=q.runeCatalog[id-1],key=Object.keys(q.survivorRenewal).find(k=>q.survivorRenewal[k].key===row.keys[0]);
  const baseline=new Map();
  for(const pair of rad?['']:['','擴'])for(const speed of [1,3]){
  let seed=19000+id;
  Math.random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  q.hm({rng:[2654435769,608135816,3084996962,seed],locals:new Map()});
  const skills=[key],c=q.survivorPreviewCharacter(job,skills);
  Object.assign(c,{look:{...c.look,gender:'m'},stats:{...c.stats,str:110,dex:130,luk:70,agi:110},advanced:job!=='ninja',rebirths:job==='ninja'?0:1,rebirthJob:job,upperJob,level:285,newPayonEnabled:true,roSkills:{[key]:q.survivorRenewal[key].max}});
  q.survivorEquipPreviewWeapons(c,skills);
  const load=q.yg(c);
  Object.assign(load,{survivorAttackRanks:rad?{...c.roSkills}:{},learned:skills,survivorCastRules:rad?{[key]:{priority:1}}:{basic:{priority:1}}});
  const game=new q.Is(app,q.Oc(c),{},{...load,survivorExpeditionVersion:1,survivorExpedition:{sourceId:stage,raid:true,customRaid:true,runeZone:zone,runeMods:"123",finalId:r.bosses.at(-1)}},events,stage);
  game.charExp=new q.Iw(c);
  q.runeEquip(game,c,{one:{core:id,pair}});
  game.expNext=1e12;game.spawnHold=true;
  assert.equal(game.runes?.id,id);
  // Keep targets stationary. The engine still runs aiming, damage and attack timing.
  const offsets=[0,rad?rad-1:48,(rad||64)+100],reach=id===35?150:15;
  const targets=offsets.map(offset=>{
   const e=game.spawnBoss(r.bosses.at(-1),game.player.x+reach+offset,game.player.y);
   e.busyUntil=Infinity;e.damage=0;e.update=()=>{};return e;
  });
  const tickFn=game.tick.bind(game);
  game.tick=dt=>{
   targets.forEach((t,i)=>{t.x=game.player.x+reach+offsets[i];t.y=game.player.y});
   tickFn(dt);
  };
  const source=rad?key:game.basicAttack,log=[];
  game.spreadAudit=(e,h,before,after)=>{
   if(h.src===source&&before>0)log.push({index:targets.indexOf(e),part:h.part,before,after,radius:h.runeCast?.radius});
  };
  for(let tick=0;tick<360&&!log.length;tick+=speed)game.advance(speed/30);
  for(let tick=0;tick<6;tick+=speed)game.advance(speed/30);
  const label=[zone,id,source,pair||'-',speed].join(' ');
  assert.deepEqual(log.map(h=>h.index),rad?(id===15?[0,0,1]:[0,1]):pair?[0,1]:[0],label);
  if(rad){
   for(const h of log){
    assert.equal(h.radius,rad,label);
    assert.equal(h.before,h.after,label);
   }
  }else{
   assert.equal(source,id===35?'atk_bow':'atk_sword');
   if(!pair){
    assert.equal(log[0].before,log[0].after);
    baseline.set(speed,log[0].before);
   }else{
    assert.equal(log[0].before,baseline.get(speed));
    assert.equal(log[0].after,Math.round(log[0].before*.85));
    assert.equal(log[1].part,'符文');
    assert.equal(log[1].after,Math.round(log[0].before*.85*.5));
   }
  }
  console.log(label,log.map(h=>h.after));
  game.destroy();
  }
  }
 }
 process.exit(0);
}
if(process.argv.includes("--jobs")){await (await import("./rune-job-check.mjs")).checkJobs(q,app,events);process.exit(0)}
for(const zone of ['runeField','runeVault'])for(const speed of [1,3])run(zone,speed);
run('runeVault',3,true);
for(const [p,roll,factor] of [["",0,1],["咒",.6,1.4],["咒暴",.6,1.9],["咒暴",.9,1]])
 run("runeVault",3,false,{p,roll,factor});
for(const aura of ["怒恨","雷"])run("runeVault",3,false,{aura,p:"",roll:0,factor:1});
run("runeVault",3,false,{aura:"怒恨",p:"咒暴率球詠快",roll:.31,factor:1.9});
const compare=speed=>run("runeVault",speed,false,{aura:"怒恨",p:"咒暴率球蓄快",roll:.31,factor:1.9,ticks:600});
assert.equal(compare(1),compare(3));
process.exit(0);
