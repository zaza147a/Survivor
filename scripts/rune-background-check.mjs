// node scripts/test-survivor-runes-built.mjs <site> --jobs --natural --background
// Add --wall-clock for elapsed time and actual worker messages. IDS selects core IDs.
// The default drives the same hidden pump with deterministic virtual worker deadlines.
// Only renderer, UI, timer delivery and local storage are fixtures. No live wallet.
import {resolveObjectURL} from 'node:buffer';
import {Worker} from 'node:worker_threads';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
export const alternate={4:232,11:12,17:18,23:25,29:32,39:40,45:46,51:201,59:60,62:374,69:72,76:79,85:86,91:92,95:96,106:107,112:113,115:116,125:126,130:133,136:137};
const src=readFileSync(new URL('./survivor-solo-runtime.js',import.meta.url),'utf8');
const slice=(a,b)=>src.slice(src.indexOf(a),src.indexOf(b,src.indexOf(a)));
const runtime=slice('function survivorNormalRun','function survivorOpenCardSettings')+slice('const survivorRetrySeconds=','// Captain, map picker');
// The runtime creates its worker from a Blob. Run that same script on a Node
// thread in wall-clock mode, with a hidden document and no animation frames.
class WakeWorker {
 constructor(url){
  this.ready=resolveObjectURL(url).text().then(code=>{
   if(this.closed)return;
   this.thread=new Worker("const {parentPort}=require('node:worker_threads');const postMessage=x=>parentPort.postMessage(x);let onmessage;"+code+";parentPort.on('message',data=>onmessage({data}));",{eval:true});
   this.thread.on('message',()=>this.onmessage());
   this.thread.on('error',err=>{throw err});
  });
 }
 postMessage(ms){this.ready.then(()=>this.thread?.postMessage(ms))}
 terminate(){this.closed=true;this.thread?.terminate()}
}
export async function backgroundRun(q,app,c,skills,plan,r,zone,mado){
 // Alternate skills with shared action time need room to enter the queue.
 const interval=[95,125,136,115,106].includes(plan.one.core)?2:[85,91].includes(plan.one.core)?1:0;
 const live=process.argv.includes('--wall-clock');
 let now=0,next,result,baseline,current;
 const noop=()=>{},runs=[],stage=r.sourceId;
 plan.holes.aura=2;plan.aura={core:"定活風",pair:"啟賦"};
 const cape=c.inventory.find(x=>x.uid===c.equipped.garment);cape.cards[0]=4174;
 const wear=(id,r,slot,card)=>{
  const x=q.Ae[id];
  if(!q.Ao(c,x))return;
  const item=q.Lh(id,x.cardSlots);
  if(r)Object.assign(item,{refine:r,equipmentGrade:"A"});
  if(card)item.cards[0]=card;
  c.inventory.push(item);
  q.X5(c,item.uid,slot??x.slot);
  assert.ok(Object.values(c.equipped).includes(item.uid),id);
 };
 const main=c.inventory.find(x=>x.uid===c.equipped.weapon);
 if([51,62].includes(plan.one.core))wear(470199,15,null,4097);
 if([51,62].includes(plan.one.core)&&!q.Vo(q.Ae[main.itemId]))wear(460066,15);
 else if([51,62].includes(plan.one.core)){wear(490189,0,"acc1",27323);wear(490103,0,"acc2",27322)}
 if(interval===2)plan.threshold=0;
 const save=JSON.stringify({c,plan,wallet:q.gearAudit.wallet});
 const env={document:{hidden:true,getElementById:()=>({}),querySelector:()=>null},performance:{now:()=>now},Worker:class{
  postMessage(delay){next=()=>{now+=delay;this.onmessage()}}
  terminate(){}
 },Blob,URL,setTimeout:()=>1,clearTimeout:noop,Be:{autoPause:false},survivorUi:{preferences:{retry:true,autoCards:true}},
 W:null,er:false,Is:q.Is,qc:3,NV:noop,st:()=>JSON.parse(save).c,gi:()=>true,ve:noop,cl:()=>{env.survivorReleaseRun();env.W.destroy()},survivorRetryTotals:new WeakMap(),survivorRetryTarget:null,survivorRetryTimer:0,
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
 runInNewContext(runtime+';globalThis.credit=options=>survivorRetrySeconds.get(options)',env);
 env.Zi=(hero,_,options)=>{
  const data=JSON.parse(save);
  q.gearAudit.wallet=data.wallet;
  assert.equal(options.survivorExpedition.runeZone,zone);
  assert.equal(options.survivorExpedition.runeMods,'111');
  const load=Object.assign(q.yg(hero),{survivorAttackRanks:Object.fromEntries(Object.entries(hero.roSkills).filter(([id])=>q.survivorAttackCard(id))),learned:skills,survivorCastRules:Object.fromEntries(skills.map((k,i)=>[k,{priority:plan.threshold?i+1:skills.length-i,...(interval?{interval}:{})}]))});
  const g=env.W=new q.Is(app,q.Oc(hero),{},{...load,survivorExpeditionVersion:1,survivorExpedition:options.survivorExpedition},new Proxy({},{get:(_,k)=>k==='onGameOver'?(win)=>{result={win}}:noop}),stage);
  g.charExp=new q.Iw(hero);
  if(mado)q.survivorSelectAttackElement(g,'mado','on');
  q.runeEquip(g,hero,data.plan);
  g.autoPick=true;
  g.world3d.loading=g.world3d.survivorOpening=false;
  assert.ok(!g.god&&g.runes?.second&&g.runeDefense&&g.runeAura);
  const states=[g.runes,g.runes.second];
  const {skillWeapons,traits,damageRates,affinityRates}=g.stats.ext.renewalLoadout;
  const snap=JSON.stringify([skillWeapons,traits,damageRates,affinityRates,g.stats.atk,g.stats.matk,
   g.runeAura,g.runeDefense.shield,g.runeDefense.triggers,states.map(s=>[s.id,s.p,s.count,s.stack])]);
  baseline??=snap;assert.equal(snap,baseline);
  current={start:now,checked:[0,0],dmg:0};
  for(const [i,s] of states.entries()){
   assert.equal(s.p,[plan.one,plan.two][i].pair);
   assert.equal(s.p.length,6);assert.ok(!s.count);
  }
  g.linkAudit=(h,e,input,direct,out)=>{
   if(h.survivorSecondary||h.final||h.runeEcho)return;
   const i=states.findIndex(s=>s.ids.has(h.src));
   if(i<0)return;
   const {p,id}=states[i];
   const star=[31,59,70,91,102,115,116,137].includes(id)&&(h.runeIndex??0)===(h.runeCast?.total??1)-1;
   const rate=(e.runeRank||e.def.boss?1.25:1)*(p.includes('武')?1.3:p.includes('慢')?1.35:1);
   assert.equal(out,Math.max(1,Math.round(direct*(star?.75:1)*rate)),[id,h.src,input,direct,out,rate].join(' '));
   current.checked[i]++;current.dmg+=out;
  };
  env.survivorClockStart(g,env.credit(options));
 };
 env.Zi(c,null,{survivorExpedition:{sourceId:stage,raid:true,customRaid:true,runeZone:zone,runeMods:'111',finalId:r.bosses.at(-1)}});
 for(let j=0;runs.length<2;j++){
  const g=env.W;
  if(live)await new Promise(resolve=>{resume=resolve});
  if(!next||g.time>900||j>20000)throw Error(JSON.stringify([g.state,g.time,g.kills,g.mvpsKilled,g.world3d.loading,now,j]));
  if(j%1000===0)console.log("at",c.upperJob,Math.round(g.time),g.kills,Math.round(g.hp),g.state,current.checked);
  const wake=next;next=null;wake();
  if(g.state==="levelup"){if(g.hand?.chest)g.chooseChest(q.survivorChooseChestCard(g,g.hand.chest));else g.choose(g.hand?.level?.length?q.survivorChooseLevelCard(g,g.hand.level):null);}
  if(result){
   runs.push({...current,...result,time:g.time,kills:g.kills,mvps:g.mvpsKilled,elapsed:(now-current.start)/1000});
   env.survivorSettle(g,c.id,false,result.win);
   result=null;
  }
 }
 assert.ok(runs.every(x=>x.checked.every(Boolean)),JSON.stringify(runs));
 const gap=runs[1].start-runs[0].elapsed*1000;
 assert.ok(gap>=2800&&gap<4500,'retry delay '+gap);
 for(const {time,elapsed} of runs)assert.ok(Math.abs(time-3*elapsed)<3,'background pace '+time+'/'+elapsed);
 console.log("BG",JSON.stringify({job:c.upperJob,plan,interval,live,runs}));
 env.cl();
}
