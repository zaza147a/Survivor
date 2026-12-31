// Run from the repo root against an already built site, in the native test host.
// node scripts/test-survivor-runes-built.mjs dist --benchmark [--quick | --seconds=60]
//   [--field] [--seed=19000] [--out=artifacts/survivor-combat] [--save=local.json --slot=0]
// --field adds a separate rune mine run. --save uses one locally exported character
// instead of the 21 reference builds. No save is uploaded or written back.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {dirname,resolve} from 'node:path';
import {parseArgs} from 'node:util';
import {gunzipSync} from 'node:zlib';
import {restoreSoloSave} from './survivor-solo-controls.mjs';

const target={customDummy:1,dummyReduction:99.99,Class:'Boss',Race:'Formless',Size:'Large',
 Element:'Neutral',ElementLevel:2,Res:0,Mres:0,Defense:0,MagicDefense:0};
const format='survivor-combat-v1';

export function combatOptions(args){
 const {values:v}=parseArgs({args,options:{
  benchmark:{type:'boolean'},quick:{type:'boolean'},field:{type:'boolean'},
  seconds:{type:'string'},seed:{type:'string'},save:{type:'string'},slot:{type:'string'},
  out:{type:'string',default:'artifacts/survivor-combat'}
 }});
 const int=(value,min,max,name)=>{
  assert.ok(/^\d+$/.test(value)&&Number(value)>=min&&Number(value)<=max,name+' must be '+min+'…'+max);
  return Number(value);
 };
 assert.ok(!v.quick||v.seconds===undefined,'Choose --quick or --seconds');
 assert.ok(v.slot===undefined||v.save,'--slot requires --save');
 assert.ok(v.out.trim()&&(v.save===undefined||v.save.trim()),'Missing file name');
 return {seconds:v.quick?10:int(v.seconds??'60',1,3600,'--seconds'),field:!!v.field,
  seed:int(v.seed??'19000',0,0xffffffff,'--seed'),slot:int(v.slot??'0',0,14,'--slot'),
  out:resolve(v.out),save:v.save&&resolve(v.save)};
}

export function prepareCombat(source){
 // Keep the entry, skill selection, combat, post-mitigation damage and DPS meter
 // intact. As in --dummy, only supply the native scene and skip the post sprite.
 for(const [from,to] of [
  ['new Is(Es,Oc(c),room.sheets','(svCoreTraining=room)&&new Is(room.app,Oc(c),room.sheets'],
  ['survivorAttachPost(e);',''],
  ['export const qrune={',`export const qrune={
    survivorTrackSecond,survivorSupportPreferenceKey,survivorBindRunCards,survivorCanTrainCustom,
    survivorExpeditionSettings,survivorRestoreAttackElements,
    bindBenchmark(){
      return survivorUi=bindSoloControls({storage:localStorage,skillKey:survivorSupportPreferenceKey,upperRoutes});
    },
    closeBenchmark(){svCoreTraining=null},
  `]
 ]){
  assert.ok(source.includes(from),'Built client is missing '+from);
  source=source.replace(from,to);
 }
 return source;
}

function loadTerrain(q,stage){
 const name='terrain/'+stage,dir='client/assets/'+name+'/';
 const scene=JSON.parse(fs.readFileSync(dir+'scene.json')),w=scene.width*2,h=scene.height*2;
 const mask=new Uint8Array(gunzipSync(fs.readFileSync(dir+'mesh.bin')).subarray(-w*h));
 assert.equal(mask.length,w*h);
 const map={...scene,name,ambient:null,warps:[],lights:[],fires:[],walk:{w,h,mask}};
 q.re.maps.set(name,map);
 if(q.pt[stage])q.re.maps.set(q.pt[stage].map,map);
}

function setupHost(){
 // The host has no browser profile. Session keys stay separate from character saves.
 const memory=()=>{
  const values=new Map();
  return {get length(){return values.size},key:i=>[...values.keys()][i]??null,
   getItem:k=>values.get(k)??null,setItem:(k,v)=>values.set(k,String(v)),
   removeItem:k=>values.delete(k),clear:()=>values.clear()};
 };
 globalThis.localStorage=memory();
 globalThis.sessionStorage=memory();
 const element=document.getElementById.bind(document);
 document.getElementById=id=>Object.assign(element(id),{options:[],replaceChildren(){}});
}

export function loadCharacter(q,fixture,save,slot){
 localStorage.clear();sessionStorage.clear();
 let id;
 if(save){
  restoreSoloSave(localStorage,save);
  const roster=JSON.parse(localStorage.getItem('survivor-solo.characters.v1'));
  id=roster.find(c=>c.slot===slot)?.id;
  assert.ok(id,'No character in slot '+slot);
 }else{
  q.Yo(fixture.wallet);
  q.sd([fixture.c]);
  id=fixture.c.id;
 }
 const hero=q.st(id);
 assert.ok(q.survivorCanTrainCustom(hero),'Requires level 285 and custom area access');
 const ui=q.bindBenchmark();
 const job=ui.setJob(hero,q.Oc(hero).id,true);
 if(!save){
  const [area,boss]=fixture.skill;
  const key=q.survivorSupportPreferenceKey(hero,true);
  ui.update({mode:'hunt',autoCards:true,priorities:{[job]:fixture.skill},
   castRules:{[key]:{[area]:{priority:2},[boss]:{priority:1},basic:{priority:9}}}});
 }
 return hero;
}

export function applySavedElements(q,g,hero){
 // The endow is a fresh choice. Checkpoints would already have applied it.
 const saved=q.survivorExpeditionSettings(hero.id);
 q.survivorRestoreAttackElements(g,saved);
 if(saved.endow)q.survivorSelectAttackElement(g,'endow',saved.endow);
}

function startCombat(q,app,events,hero,field,seconds){
 if(!field){
  const room={app,events,rewardSettings:{},original:hero,sheets:{},info:{},peak:{}};
  q.survivorDummyStart(room,{...target,testSeconds:seconds});
  assert.equal(room.game.trainingDamage.custom,true);
  return {g:room.game,meter:room.game.trainingDamage};
 }
 const route=q.runeRoute('runeField'),stage=route.sourceId;
 const trip={sourceId:stage,raid:true,customRaid:true,runeZone:'runeField',runeMods:'111',finalId:route.bosses.at(-1)};
 const load={...q.yg(hero,undefined,true),survivorExpeditionVersion:1,survivorExpedition:trip};
 const g=new q.Is(app,q.Oc(hero),{},load,events,stage);
 g.charExp=new q.Iw(hero);
 q.gauntletApply(g,hero.id);
 q.survivorBindRunCards(g,hero);
 g.recomputeStats();
 assert.ok(!g.god&&g.script.survivorRaid?.custom&&g.script.survivorExpedition.runeZone==='runeField');
 const meter={peak:0,recentDamage:0,recentHits:[]};
 q.survivorTrackSecond(g,meter,()=>true);
 return {g,meter};
}

function loadout(g,fixture){
 const equipmentIds=g.stats.ext?.renewalLoadout?.equipmentIds??[];
 const runes=[g.runes,g.runes?.second].filter(Boolean).map(r=>({core:r.id,pair:r.p}));
 const aura=g.runeAura?{core:g.runeAura.ids,pair:g.runeAura.mods}:null;
 const defense=g.runeDefense?{core:g.runeDefense.core,pair:g.runeDefense.p}:null;
 const supportRanks=g.loadout.survivorSupportRanks??{};
 const permanent=[...g.survivorPermanentSkills??[]];
 const perks=g.survivorCustomPerks;
 assert.ok(g.loadout.survivorCustomSkills,'Ordinary skill profile in a custom run');
 if(fixture){
  const {plan,c}=fixture;
  assert.deepEqual(runes,[plan.one,plan.two],c.upperJob);
  assert.deepEqual(aura,plan.aura,c.upperJob);
  assert.deepEqual(defense,plan.defense,c.upperJob);
  assert.ok(perks?.autoElement&&perks.level===95,c.upperJob);
  assert.ok(equipmentIds.includes(c.inventory.find(i=>i.uid===c.equipped.weapon).itemId),c.upperJob+' weapon missing');
  assert.equal(g.loadout.survivorCastRules?.[fixture.skill[1]]?.priority,1,c.upperJob+' priority');
 }
 return {equipmentIds,runes,aura,defense,supportRanks,permanent,
  autoElement:!!perks?.autoElement,cooldownReduction:perks?.level??0};
}

export function measureCombat(q,g,meter,seconds,field){
 const parts=new Map(),log=g.logDamage;
 let total=0,hits=0,lowest=1;
 g.logDamage=function(id,part,amount,...rest){
  const result=log.call(this,id,part,amount,...rest);
  assert.ok(Number.isFinite(amount),'Non-finite hit settlement');
  if(amount>0){
   const key=id??'other';
   parts.set(key,(parts.get(key)??0)+amount);
   total+=amount;hits++;
  }
  return result;
 };
 const start=g.time;
 for(let step=0;g.time-start<seconds-1e-7;step++){
  if(g.player.dead||g.state==='over')break;
  assert.ok(step<seconds*60+300,'Battle stopped advancing in '+g.state);
  if(g.state==='levelup'){
   if(g.hand?.chest)g.chooseChest(q.survivorChooseChestCard(g,g.hand.chest));
   else g.choose(g.hand?.level?.length?q.survivorChooseLevelCard(g,g.hand.level):null);
  }
  g.advance(1/30);
  if(field)lowest=Math.min(lowest,Math.max(0,g.hp)/g.stats.maxHp);
 }
 const elapsed=g.time-start;
 assert.ok(elapsed>0&&Number.isFinite(total)&&Number.isFinite(meter.peak));
 if(!field)assert.ok(Math.abs(elapsed-seconds)<.05,'Dummy ended too early');
 return {elapsedSeconds:+elapsed.toFixed(4),totalDamage:total,averageDps:Math.round(total/elapsed),
  peakDps:meter.peak,hits,damageBySource:Object.fromEntries([...parts].sort((a,b)=>b[1]-a[1])),
  ...(field?{kills:g.kills,killsPerMinute:+(g.kills*60/elapsed).toFixed(2),
   survived:!g.player.dead&&g.hp>0,minHpPercent:+(lowest*100).toFixed(2)}:{})};
}

const columns=[
 ['職業','name'],['路線','job'],['場景','mode'],['種子','seed'],['實測秒數','elapsedSeconds'],
 ['總傷害','totalDamage'],['平均 DPS','averageDps'],['最高 DPS（滑動 1 秒）','peakDps'],['傷害筆數','hits'],
 ['擊殺','kills'],['每分鐘擊殺','killsPerMinute'],['存活','survived'],['最低 HP %','minHpPercent'],
 ['攻擊符文',r=>r.runes.map(v=>v.core+' '+v.pair).join(' / ')],['光環',r=>r.aura?.core],
 ['防禦',r=>r.defense?.core],['已選輔助',r=>Object.keys(r.supportRanks).join(' ')],
 ['常駐',r=>r.permanent.join(' ')],['裝備 ID',r=>r.equipmentIds.join(' ')]
];
export function combatCsv(rows){
 const quote=v=>'"'+String(v??'').replaceAll('"','""')+'"';
 const line=cells=>cells.map(quote).join(',')+'\r\n';
 return '\uFEFF'+line(columns.map(([name])=>name))+
  rows.map(r=>line(columns.map(([,key])=>typeof key==='function'?key(r):r[key]))).join('');
}

function writeReports(options,report){
 const outputs=[[options.out+'.json',JSON.stringify(report,null,2)+'\n'],[options.out+'.csv',combatCsv(report.rows)]];
 for(const [file] of outputs){
  if(fs.existsSync(file)){
   const stat=fs.lstatSync(file);
   assert.ok(stat.isFile()&&stat.nlink===1,'Refusing to replace links');
   if(options.save)assert.notEqual(fs.realpathSync(file),fs.realpathSync(options.save),'Output would overwrite input');
   const old=fs.readFileSync(file,'utf8');
   assert.ok(file.endsWith('.json')?JSON.parse(old).format===format:old.startsWith(combatCsv([])),
    'Refusing to overwrite unrelated file '+file);
  }
 }
 fs.mkdirSync(dirname(options.out),{recursive:true});
 for(const [file,data] of outputs)fs.writeFileSync(file,data,{mode:0o600});
}

export async function benchmarkCombat(q,app,events,options){
 const start=performance.now(),random=Math.random,context=q.Sk();
 const {seconds,seed,field,save,slot}=options;
 const input=save?fs.readFileSync(save,'utf8'):null;
 if(save)assert.ok(input.length,'Empty save');
 const cases=save?[null]:[...(await import('./rune-clear-check.mjs')).combatFixtures(q)];
 const routes=new Set(Object.values(q.upperRoutes).map(([,fourth])=>fourth));
 if(!save){
  assert.equal(cases.length,21);
  assert.deepEqual(new Set(cases.map(f=>f.c.upperJob)),routes);
 }
 const rows=[];
 const report={format,source:save?'local':'rune-clear',seconds,seed,target,
  field:field?{zone:'runeField',mods:'111'}:null,rows};
 console.log('SURVIVOR_BENCH_START',JSON.stringify({...report,rows:undefined}),
  '實戰測速用，平均採整場結算傷害除以遊戲秒數，峰值採任意連續 1 秒。木樁不計生存。');
 setupHost();
 loadTerrain(q,'ecl_tdun03');
 if(field)loadTerrain(q,q.runeRoute('runeField').sourceId);
 try{
  for(const fixture of cases)for(const mine of field?[false,true]:[false]){
   const initial=(seed+(fixture?.idx??0))>>>0;
   let state=initial;
   Math.random=()=>((state=Math.imul(state,1664525)+1013904223>>>0)/4294967296);
   q.hm({rng:[2654435769,608135816,3084996962,initial],locals:new Map()});
   const hero=loadCharacter(q,fixture,input,slot);
   const job=hero.upperJob;
   assert.ok(routes.has(job),'Requires a fourth job');
   const {g,meter}=startCombat(q,app,events,hero,mine,seconds);
   try{
    g.player.sprite.sheets={body:{actions:{}}};
    g.world3d.loading=g.world3d.survivorOpening=false;
    if(save)applySavedElements(q,g,hero);
    const row={job,name:q.upperNames[job],mode:mine?'runeField':'customDummy',seed:initial,
     ...loadout(g,fixture),...measureCombat(q,g,meter,seconds,mine)};
    if(!mine&&[10,30,60].includes(seconds)){
     // The last tick is excluded just as in the live timed training room.
     assert.ok(meter.finished,job+' missed the timed dummy deadline');
     assert.equal(g.survivorCombatReport?.total??0,row.totalDamage,job+' report damage');
     assert.equal(g.survivorCombatReport?.peak??0,row.peakDps,job+' report peak');
    }
    rows.push(row);
    console.log('SURVIVOR_BENCH_RESULT',JSON.stringify(row));
   }finally{g.destroy();q.closeBenchmark()}
  }
 }finally{Math.random=random;q.hm(context)}
 report.wallSeconds=+((performance.now()-start)/1000).toFixed(2);
 writeReports(options,report);
 console.log('SURVIVOR_BENCH_DONE',rows.length,'場，執行耗時',report.wallSeconds,'秒',options.out+'.{json,csv}');
 if(!save&&seconds>=10)for(const r of rows.filter(r=>r.mode==='customDummy')){
  assert.ok(r.hits>0&&r.totalDamage>0&&r.peakDps>0,r.job+' did not land any hits');
 }
}
