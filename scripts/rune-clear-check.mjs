// IDS=1 node scripts/test-survivor-runes-built.mjs <site> --clear --wall-clock
// IDS=3 node scripts/test-survivor-runes-built.mjs <site> --clear --vault --wall-clock
// Without IDS, run every synthetic character. Without --wall-clock, deliver the
// same hidden-worker deadlines virtually. Always play both full rounds at 3x.
// --check-builds only checks legality. No remote saves or live account required.
import {soloSettings,exportSoloSave,restoreSoloSave} from "./survivor-solo-controls.mjs";
import {learnJobSkill} from './survivor-ro-job-progress.mjs';
import fs from 'node:fs';
import {gunzipSync} from 'node:zlib';
import {runInNewContext} from 'node:vm';
import assert from 'node:assert/strict';
import {runtime,WakeWorker} from './rune-background-check.mjs';
import builds from './test-fixtures/rune-clear.json' with {type:'json'};

// Use exactly the same legal level-285 builds for the benchmark and clear tests.
export function* combatFixtures(q,vault=true,jobs=builds.keys()){
 for(const idx of jobs){
  const b=builds[idx];
  assert.ok(b,'Unknown build '+idx);
  const c={...q.survivorPreviewCharacter(b.job),...structuredClone(b),level:285,levelRules:6,starterGiven:true,newPayonEnabled:true};
  c.name='本機驗收';c.slot=0;
  // The mine needs sustained survivability. Swapping whole stat values
  // preserves the exact point cost of each level-285 build.
  if(!vault&&idx!==1){
   const key=c.magic?'luk':idx===0?'str':'agi';
   [c.stats.vit,c.stats[key]]=[c.stats[key],c.stats.vit];
  }
  // Alice protects against bosses but increases damage taken from normal mobs.
  // Trade the boss-only armour card for max HP during the mine's mob waves.
  if(!vault&&idx===15)c.inventory.find(x=>x.uid==='armor').cards[0]=4302;
  if(!vault&&idx===20)c.inventory.find(x=>x.uid==='shield').cards[0]=300379;
  c.look={...c.look,gender:b.route==='ninja_f'||b.route==='dancer'?'f':'m'};
  const route=q.shadowRoute(c);
  const capsuleState={wardrobe:{[c.id]:{[route]:{stones:c.stones}}},shadowWorn:{[c.id]:{[route]:c.shadows}},shadowItems:Object.fromEntries(Object.values(c.shadows).map(id=>[id,{id:+id,r:10,uid:id,owner:c.id}]))};
  const wallet={inventory:c.inventory,capsuleState,customPerks:{[c.id]:{level:95,autoElement:true}},cards:{},zeny:0};
  // Pairs are in fixture order, with the mob skill followed by the boss skill.
  const choices=[[171,89],[252,255],[156,129],[30,29],[319,45],[292,39],[232,4],[222,216],[201,51],[182,187],[192,122],[165,170],[237,11],[226,227],[163,162],[154,111],[179,177],[208,54],[370,61],[148,149],[262,106]];
  const [a,boss]=choices[idx];
  const idOf=n=>Object.keys(q.survivorRenewal).find(k=>q.runeCatalog[n-1].keys.includes(q.survivorRenewal[k].key)&&c.roSkills[k]);
  const learn=(key,rank)=>{
   const next=learnJobSkill(q.survivorHighTree(c),c,key,rank,true);
   assert.ok(next,key);Object.assign(c,next);
  };
  if(idx===0)learn('NW_BASIC_GRENADE',5);
  if(idx===20)for(const key of ['SKE_TWINKLING_GALAXY','SKE_STAR_BURST','SKE_STAR_CANNON','SKE_STAR_LIGHT_KICK'])learn(key,5);
  let spent=0;
  for(const value of Object.values(c.stats)){
   assert.ok(Number.isInteger(value)&&value>=1&&value<=130);
   for(let n=1;n<value;n++)spent+=n<100?Math.floor((n-1)/10)+2:16+4*Math.floor((n-100)/5);
  }
  assert.ok(spent<=4099);
  const t=q.traitAllocation(c);
  assert.equal(t.free,0);assert.equal(t.budget,330);assert.ok(!q.survivorCleanEquipment(c,new Set()),b.upperJob);
  for(const x of c.inventory){
   assert.ok(q.enchantCompatible(x,x.itemId)&&q.capsuleSlotAllowed(q.Ae[x.itemId],x.uid),b.upperJob+' item '+x.itemId);
   assert.ok(x.cards?.length<=q.Ae[x.itemId].cardSlots&&x.cards.every(k=>!k||q.Zt[k].compound===q.LE(q.Ae[x.itemId].slot)&&q.capsuleCardFits(c,x,k)),b.upperJob+' card '+x.itemId);
   if(x.equipmentGrade)assert.equal(q.capsulePlan({...x,equipmentGrade:''},undefined,true)?.grade,'D');
  }
  for(const [k,v] of Object.entries(c.stones))assert.equal(q.costumeStones.get(v)?.slot,k);
  for(const [k,v] of Object.entries(c.shadows))assert.ok(q.shadowAllowed(c,v)&&q.shadowBook[v].slot===k);
  const skill=[idOf(a),idx===20?idOf(boss):b.mainId];
  assert.ok(skill.every((id,i)=>c.roSkills[id]>0&&q.runeCatalog[[a,boss][i]-1].keys.includes(q.survivorRenewal[id].key)),b.upperJob);
  const focus=!vault&&[4,8,11,12,15,17,18,19,20].includes(idx);
  const useBattle=vault?[7,8,9,10,12,17,20].includes(idx):idx===4||idx>=7;
  const select=(n,area)=>{
   const row=q.runeCatalog[n-1];
   let pair="";
   const clear="擴殺廣毀暴武響近火詠雙";
   const main="毀暴聚武近殊擊詠雙響術慢";
   const single="毀暴聚擊詠雙近術武盛殊慢響";
   const adjusted=idx===7||idx===9||idx===10;
   const order=area?clear:adjusted?'廣毀暴擊詠雙近術武盛殊慢響':
    focus?'擴毀暴擊詠聚武殊近雙響術慢':vault?single:main;
   for(const k of order+"暗火印連取"+row.allow){
    if(pair.length===6)break;
    if(k!=='觸'&&q.runePair(row,pair+k))pair+=k;
   }
   assert.equal(pair.length,6);
   return {core:n,pair};
  };
  const plan={one:select(a,true),two:select(boss,false),defense:{core:'盾',pair:'靈固息守堅危'},aura:{core:useBattle?'迅活戰':'迅活風',pair:'啟賦'},threshold:focus?99:5,holes:{one:6,two:6,defense:6,aura:2}};
  wallet.customRunes={[c.id]:plan};
  yield {idx,c,wallet,plan,b,skill};
 }
}

export async function checkClears(q,app){
 const vault=process.argv.includes('--vault'),zone=vault?'runeVault':'runeField';
 const routeDef=q.runeRoute(zone),stage=routeDef.sourceId,name='terrain/'+stage,base='client/assets/'+name+'/';
 const scene=JSON.parse(fs.readFileSync(base+'scene.json')),w=scene.width*2,h=scene.height*2;
 const map={...scene,name,ambient:null,warps:[],lights:[],fires:[],walk:{w,h,mask:new Uint8Array(gunzipSync(fs.readFileSync(base+'mesh.bin')).subarray(-w*h))}};
 q.re.maps.set(name,map);q.re.maps.set(q.pt[stage].map,map);
 const store=new Map();
 Object.assign(localStorage,{getItem:k=>store.get(k)??null,setItem:(k,v)=>store.set(k,v),removeItem:k=>store.delete(k)});
 Object.defineProperties(localStorage,{length:{get:()=>store.size},key:{value:i=>[...store.keys()][i]}});
 const checkOnly=process.argv.includes('--check-builds');
 const jobs=process.env.IDS?.split(',').map(Number)??builds.map((_,i)=>i);
 for(const {idx,c,wallet,plan,b,skill} of combatFixtures(q,vault,jobs)){
  const a=plan.one.core,boss=plan.two.core;
  if(checkOnly){console.log('BUILD_OK',idx,b.upperJob,skill,plan.one,plan.two);continue}
  const reload=()=>{
   const saved=exportSoloSave(localStorage);
   store.clear();
   restoreSoloSave(localStorage,saved);
   const hero=q.st(c.id),w=q.Pt();
   assert.equal(hero.upperJob,b.upperJob);assert.equal(hero.level,285);
   assert.deepEqual(w.customRunes[c.id],plan);
   assert.deepEqual(w.customPerks[c.id],wallet.customPerks[c.id]);
   assert.deepEqual(hero.equipped,c.equipped);
   return w;
  };
  store.clear();
  q.Yo(wallet);q.sd([c]);reload();
  let seed=19000+idx;
  Math.random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  q.hm({rng:[2654435769,608135816,3084996962,seed],locals:new Map()});
  q.initBattle(soloSettings({mode:"hunt",autoCards:true,retry:true,speed:3,priorities:{[b.upperJob]:skill}}));
  let now=0,next,result,current;
  const noop=()=>{},runs=[];
  const speed=3,live=process.argv.includes('--wall-clock');
  const env={document:{hidden:true,getElementById:()=>({}),querySelector:()=>null},performance:{now:()=>now},Worker:class{
   postMessage(delay){next=()=>{now+=delay;this.onmessage()}}
   terminate(){}
  },Blob,URL,setTimeout:()=>1,clearTimeout:noop,Be:{autoPause:false},survivorUi:{preferences:{retry:true,autoCards:true}},
  W:null,er:false,Is:q.Is,qc:speed,NV:noop,st:()=>q.st(c.id),gi:()=>true,ve:noop,cl:()=>{env.survivorReleaseRun();env.W.destroy()},survivorRetryTotals:new WeakMap(),survivorRetryTarget:null,survivorRetryTimer:0,
  pt:q.pt,coffeeTrainingId:'none',survivorOfferOffline:noop,survivorCloseMonsterInfo:noop,va:()=>({}),runeBonus:q.runeBonus,os:noop,console};
  let resume;
  if(live){
   const clock=performance.now();
   const signal=()=>{now=performance.now()-clock;resume()};
   env.performance={now:()=>performance.now()-clock};
   env.Worker=class extends WakeWorker{
    set onmessage(fn){this.callback=fn}
    get onmessage(){return ()=>{next=this.callback;signal()}}
   };
   env.setTimeout=(fn,ms)=>setTimeout(()=>{next=fn;signal()},ms);
   env.clearTimeout=clearTimeout;
  }
  runInNewContext(runtime+';globalThis.credit=options=>survivorRetrySeconds.get(options);globalThis.remaining=()=>survivorClock?.seconds??0',env);
  env.Zi=(hero,_,options)=>{
   const before=q.Pt();
   if(runs.length){
    assert.equal(before.zeny,runs[0].saved);
    assert.deepEqual(before.raidMaterials,runs[0].materials);
   }
   const load=q.yg(hero);
   load.survivorCastRules={[skill[0]]:{priority:2},[skill[1]]:{priority:1},basic:{priority:9}};
   const g=env.W=new q.Is(app,q.Oc(hero),{},{...load,survivorExpeditionVersion:1,survivorExpedition:options.survivorExpedition},new Proxy({},{get:(_,k)=>k==='onGameOver'?(win)=>{result={win}}:noop}),stage);
   // The renderless sprite returns a no-op function for any unknown property.
   // Tree recovery inspects the action atlas even when no animation is drawn.
   g.player.sprite.sheets={body:{actions:{}}};
   g.charExp=new q.Iw(hero);
   q.gauntletApply(g,hero.id);
   g.autoPick=true;g.world3d.loading=g.world3d.survivorOpening=false;
   g.recomputeStats();
   assert.ok(!g.god&&g.runeAura&&g.runeDefense&&q.runeActionSpeed(g)===1.1875);
   const states=[g.runes,g.runes?.second];
   assert.deepEqual(states.map(x=>x?.id),[a,boss]);
   assert.deepEqual(states.map(x=>x.p),[plan.one.pair,plan.two.pair]);
   assert.ok(states.every(x=>!x.count));
   assert.equal(g.survivorCustomPerks.level,95);
   assert.equal(g.survivorCustomPerks.autoElement,true);
   assert.equal(options.survivorExpedition.runeZone,zone);
   assert.equal(options.survivorExpedition.runeMods,'111');
   console.log('IN',idx,hero.upperJob,skill,runs.length+1);
   current={start:now,credit:env.credit(options)??0,casts:[0,0],parts:{},dmg:0};
   const commit=g.survivorCommitAttack.bind(g),log=g.logDamage.bind(g);
   g.survivorCommitAttack=w=>{
    const i=skill.indexOf(w.id);if(i>=0)current.casts[i]++;
    return commit(w);
   };
   g.logDamage=(id,part,n,...other)=>{
    if(n>0){current.parts[id]=(current.parts[id]??0)+n;current.dmg+=n}
    return log(id,part,n,...other);
   };
   env.survivorClockStart(g,env.credit(options));
  };
  env.Zi(q.st(c.id),null,{survivorExpedition:{sourceId:stage,raid:true,customRaid:true,runeZone:zone,runeMods:'111',finalId:routeDef.bosses.at(-1)}});
  for(let j=0;runs.length<2;j++){
   const g=env.W;
   if(live)await new Promise(resolve=>{resume=resolve});
   if(!next||g.time>14400||j>600000)throw Error(JSON.stringify([g.state,g.time,g.kills,g.mvpsKilled,now,j]));
   const wake=next;next=null;wake();
   if(g.state==="levelup"){
    if(g.hand?.chest)g.chooseChest(q.survivorChooseChestCard(g,g.hand.chest));
    else g.choose(g.hand?.level?.length?q.survivorChooseLevelCard(g,g.hand.level):null);
   }
   if(j%1800===0)console.log('at',idx,g.time,g.kills,current.dmg,g.hp);
   if(result){
    const {survivorRaid:raid,survivorExpedition:trip}=g.script;
    const data={win:result.win,kills:g.kills,mvps:g.mvpsKilled,raidFinal:raid.bosses.at(-1),
     customRaid:!!raid.custom,runeZone:trip.runeZone,runeMods:raid.mods.code,
     runeBonus:q.runeBonus(g),zeny:q.runZenyIncome(g)};
    assert.equal(data.customRaid,true);
    assert.equal(data.runeZone,zone);
    assert.equal(data.raidFinal,routeDef.bosses.at(-1));
    assert.equal(data.runeMods,'111');
    assert.equal(data.runeBonus,q.runeBonus(g));
    const before=q.Pt();
    const materials={...before.raidMaterials};
    if(data.win){
     assert.deepEqual(data.mvps,routeDef.bosses);
     const add=(id,n)=>materials[id]=(materials[id]??0)+n;
     if(vault){
      add(980200,1);add(980202,1+data.runeBonus);add(980203,1);
      assert.equal(data.zeny,1500000);
     }else{
      add(980201,5+Math.floor((data.kills-1)/20)+data.runeBonus);
      assert.ok(data.zeny>=1500000);
     }
    }
    const actor=q.st(c.id);
    q.Rw(actor,data);
    assert.equal(q.Pt().zeny,before.zeny+data.zeny);
    assert.deepEqual(q.Pt().raidMaterials??{},materials);
    // Re-delivery of this very same result must not grant its rewards twice.
    q.Rw(actor,data);
    const after=reload();
    assert.equal(after.zeny,before.zeny+data.zeny);
    assert.deepEqual(after.raidMaterials??{},materials);
    const elapsed=(now-current.start)/1000;
    const remaining=env.remaining();
    assert.ok(Math.abs(g.time-3*(elapsed+current.credit-remaining))<3,'pace '+g.time+' '+elapsed);
    if(runs.length){
     const gap=(current.start-runs[0].end)/1000+runs[0].remaining-current.credit;
     assert.ok(gap>2.8&&gap<4.5,String(gap));
    }
    Object.assign(current,{remaining,end:now,saved:after.zeny,materials,time:g.time,elapsed});
    console.log('RESULT',idx,JSON.stringify({...data,...current}));
    runs.push({...data,...current});
    if(!result.win)break;
    env.survivorSettle(g,c.id,false,result.win);result=null;
   }
  }
  env.cl();
  assert.ok(runs.length===2&&runs.every(x=>x.win),b.upperJob+' '+zone+' did not clear twice');
  console.log("CLEARED",JSON.stringify({idx,zone,plan,runs,live}));
 }
}
