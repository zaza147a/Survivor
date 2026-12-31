import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import {bindSoloControls,exportSoloSave} from './survivor-solo-controls.mjs';
import {combatOptions,combatCsv,measureCombat,prepareCombat,loadCharacter,applySavedElements} from './benchmark-survivor-combat.mjs';

// Exercise the production rolling meter across a second boundary. The benchmark
// should see exactly the same settled events, including simultaneous hits.
const tower=readFileSync(new URL('./survivor-infinite-tower.js',import.meta.url),'utf8');
const track=runInNewContext('('+tower.match(/function survivorTrackSecond\([\s\S]*?\n\}/)[0]+')');
function battle(tick){
 const meter={peak:0,recentHits:[],recentDamage:0};
 const g={time:0,hp:100,stats:{maxHp:100},player:{dead:false},state:'playing',kills:0,
  logDamage(){this.logged=(this.logged??0)+1},
  advance(dt){this.time+=dt;tick(this,Math.round(this.time*30))}};
 track(g,meter,()=>true);
 return {meter,g};
}

test('includes idle time in the mean and uses a sliding one-second peak',()=>{
 const {g,meter}=battle((g,n)=>{
  if(n===27){g.logDamage('a','one',8);g.logDamage('a','two',12)}
  if(n===33)g.logDamage('b','hit',15);
  if(n===57)g.logDamage('b','hit',7);
  if(n===60)g.logDamage('c','miss',0);
 });
 assert.deepEqual(measureCombat(null,g,meter,2,false),{elapsedSeconds:2,totalDamage:42,averageDps:21,
  peakDps:35,hits:4,damageBySource:{b:22,a:20}});
 assert.equal(g.logged,5);
});

test('a death shortens a mine sample, including its kill-rate denominator',()=>{
 const {g,meter}=battle((g,n)=>{
  if(n===15){g.hp=30;g.logDamage('a','hit',120);g.kills++}
  if(n===45){g.hp=0;g.player.dead=true}
 });
 assert.deepEqual(measureCombat(null,g,meter,60,true),{elapsedSeconds:1.5,totalDamage:120,averageDps:80,
  peakDps:120,hits:1,damageBySource:{a:120},kills:1,killsPerMinute:40,survived:false,minHpPercent:0});
});

test('an invalid settlement or a stalled battle fails instead of producing a ranking',()=>{
 for(const tick of [g=>g.logDamage('a','bad',NaN),g=>{g.time=0}]){
  const {g,meter}=battle(tick);
  assert.throws(()=>measureCombat(null,g,meter,1,false),/Non-finite|stopped advancing/);
 }
});

test('benchmark options are strict and do not enable other instrumentation',()=>{
 assert.equal(combatOptions(['--benchmark']).seconds,60);
 assert.equal(combatOptions(['--benchmark','--quick']).seconds,10);
 const args=combatOptions(['--benchmark','--seed=0','--seconds=90','--field','--save=local.json','--slot=14']);
 assert.equal(args.field,true);assert.equal(args.seconds,90);assert.equal(args.seed,0);assert.equal(args.slot,14);
 for(const flags of [['--balance'],['--gear'],['--natural'],['--quick','--seconds=6'],['--seconds=0'],
  ['--seconds=2.1'],['--seed=-1'],['--slot=1'],['--save=x','--slot=15']]){
  assert.throws(()=>combatOptions(['--benchmark',...flags]));
 }
 const marker='const direct=runeDirect(this,e,s,runeValue,f);';
 const src=prepareCombat('new Is(Es,Oc(c),room.sheets);survivorAttachPost(e);'+marker+'export const qrune={};');
 assert.ok(src.includes(marker));
 assert.doesNotMatch(src,/rateProbe|auditRoll|fixture\.hero/);
});

test('CSV has UTF-8 BOM, escaped labels and no personal identifiers',()=>{
 const text=combatCsv([{name:'例,"外"',job:'external',id:'private-value',runes:[{core:5,pair:'風'}],
  supportRanks:{shot:1},permanent:['shot'],equipmentIds:[12,13]}]);
 assert.ok(text.startsWith('\uFEFF"職業"'));
 assert.ok(text.includes('"例,""外"""')&&text.includes('"5 風"')&&text.includes('"12 13"'));
 assert.ok(!text.includes('private-value'));
});

test('local profile imports its own slot, custom supports and element choices without editing the source',t=>{
 const memory=()=>{
  const map=new Map();
  return {get length(){return map.size},key:i=>[...map.keys()][i],getItem:k=>map.get(k)??null,
   setItem:(k,v)=>map.set(k,v),removeItem:k=>map.delete(k),clear:()=>map.clear()};
 };
 const source=memory();
 const hero={id:'mage1',slot:1,name:'TEST',job:'sage',upperJob:'elemental_master',look:{},equipped:{weapon:'x'},
  level:285,newPayonEnabled:true};
 source.setItem('survivor-solo.characters.v1',JSON.stringify([{...hero,id:'other',slot:0},hero]));
 source.setItem('survivor-solo.account.v1',JSON.stringify({inventory:[{uid:'x',itemId:10}],cards:{},
  customRunes:{mage1:{aura:{core:'迅',pair:''}}}}));
 const profile={areaSkills:true,supportDisabled:{'mage1-sage':['fist'],'custom_mage1-sage':['coat']},
  expeditions:{mage1:{fist:'coldbolt',spirit:'water',endow:'off'}}};
 source.setItem('survivor-solo.automation.v1',JSON.stringify(profile));
 const text=exportSoloSave(source);
 const globals={document:{getElementById:()=>({options:[],replaceChildren(){},setAttribute(){}})},
  localStorage:memory(),sessionStorage:memory()};
 for(const [key,value] of Object.entries(globals)){
  const prior=Object.getOwnPropertyDescriptor(globalThis,key);
  Object.defineProperty(globalThis,key,{value,configurable:true});
  t.after(()=>prior?Object.defineProperty(globalThis,key,prior):delete globalThis[key]);
 }
 const skills=readFileSync(new URL('./survivor-renewal-skills.js',import.meta.url),'utf8');
 const actual=name=>skills.match(new RegExp('function '+name+'\\([\\s\\S]*?\\n\\}'))[0];
 const ctx={survivorResolveSongs:ranks=>({active:ranks}),survivorSelectAttackElement:(g,k,v)=>g[k]=v};
 const q=runInNewContext(['survivorSupportPreferenceKey','survivorDisabledSupports','survivorSupportSelection',
  'survivorRestoreAttackElements'].map(actual).join('\n')+
  '\n;({survivorSupportPreferenceKey,survivorSupportSelection,survivorRestoreAttackElements,survivorSelectAttackElement})',ctx);
 Object.assign(q,{
  st:id=>JSON.parse(localStorage.getItem('survivor-solo.characters.v1')).find(c=>c.id===id),
  survivorCanTrainCustom:c=>c.newPayonEnabled&&c.level===285,Oc:c=>({id:c.job}),
  bindBenchmark:()=>ctx.survivorUi=bindSoloControls({storage:localStorage,skillKey:q.survivorSupportPreferenceKey}),
  survivorExpeditionSettings:id=>ctx.survivorUi.preferences.expeditions[id]
 });
 const c=loadCharacter(q,null,text,1);
 assert.deepEqual(c,hero);
 assert.deepEqual({...q.survivorSupportSelection(c,{fist:5,coat:2},true)},{fist:5});
 assert.deepEqual({...q.survivorSupportSelection(c,{fist:5,coat:2},false)},{coat:2});
 const g={};
 applySavedElements(q,g,c);
 assert.equal(g.fist,'coldbolt');assert.equal(g.spirit,'water');assert.equal(g.endow,'off');
 assert.equal(JSON.parse(localStorage.getItem('survivor-solo.account.v1')).customRunes.mage1.aura.core,'迅');
 assert.equal(exportSoloSave(source),text);
 assert.throws(()=>loadCharacter(q,null,text,2),/No character/);
});
