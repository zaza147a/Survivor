// --jobs --gear checks the equipped skill rate at impact at both speeds.
// --routes compares a saved rune plan with an empty one on a normal map.
import {checkRuneRoutes} from './rune-route-check.mjs';
import {naturalGear} from "./natural-gear.mjs";
import {equipCrossGear,crossGearRows} from './cross-gear-check.mjs';
// Run with node scripts/test-survivor-runes-built.mjs <built-site> --jobs.
// --core-only removes supports, --six covers all attack-slot supports,
// --compare-core also runs the same seed without the core, comparing real events and status changes.
// --links checks each eligible core against the actual damage pipeline and a cooling-down weapon.
// --dual tests the enemy threshold with two six-socket skills.
// Set IDS=13,26 to reproduce individual cases. No combat callbacks are
// manually fired. The fixture supplies gear, positioning and resource states.
import fs from 'node:fs';
import {gunzipSync} from 'node:zlib';
import assert from 'node:assert/strict';
import {backgroundRun,alternate,reworked} from "./rune-background-check.mjs";
import {balanceConfigs,measureBalance} from "./rune-balance-check.mjs";
export async function checkJobs(q,app,events,zone){
 const naturalGearRun=process.argv.includes("--natural");
 const background=process.argv.includes("--background");
 const haste=process.argv.includes("--haste");
 if(haste)assert.ok(background,"--haste requires --background");
 if(background){
  assert.ok(naturalGearRun,"--background requires --natural");
  zone=process.argv.includes("--vault")?"runeVault":"runeField";
 }
 // Holy attacks cannot damage the vault's last boss. Use the mine boss for these two pairs.
 if(naturalGearRun&&!zone){
  await checkJobs(q,app,events,'runeField');
  await checkJobs(q,app,events,'runeVault');
  return;
 }
 zone??='runeVault';
 const originalRandom=Math.random, originalContext=q.Sk();
 const r=q.runeRoute(zone),stage=r.sourceId,name='terrain/'+stage,base='client/assets/'+name+'/';
 const scene=JSON.parse(fs.readFileSync(base+'scene.json')),w=scene.width*2,h=scene.height*2;
 const map={...scene,name,ambient:null,warps:[],lights:[],fires:[],walk:{w,h,mask:new Uint8Array(gunzipSync(fs.readFileSync(base+'mesh.bin')).subarray(-w*h))}};
 q.re.maps.set(name,map);q.re.maps.set(q.pt[stage].map,map);
 const results=[];
 // Two six-slot builds with a known multiplier on either, neither or both sides.
 const isolation=naturalGearRun||process.argv.includes("--isolation");
 const dual=isolation||process.argv.includes("--dual");
 // One compatible attack pair per upper job. Add a second enemy midway.
 const pairs=haste?reworked:background?alternate:{2:1,10:14,15:16,22:24,30:31,37:38,43:44,49:50,55:56,61:64,70:71,
  77:78,82:84,89:90,99:100,103:104,110:111,120:121,127:128,129:132,134:135};
 // Triggered attacks are learned but not placed in the ordinary attack queue.
 const audit=process.argv.includes("--links");
 const links={29:30,135:134,136:137,137:136};
 const targets={5:7,8:7,26:24,28:24,35:31,52:49,63:68,67:68,73:72,3:7,4:7,6:7,7:4,29:30,30:29,31:29,32:29,55:56,56:55,61:64,64:61,66:64,71:70,77:78,81:77,85:84,89:90,90:89,93:90,96:99,103:104,117:119,119:117,129:130,134:135,135:134,136:137,137:136,
  141:134,142:134,143:134,144:137,156:129,159:129,166:77,174:171,180:99,197:124,200:124,201:204,204:201,207:56,214:56,227:84,
  229:7,230:7,231:7,232:7,235:11,238:11,241:30,245:30,249:64,250:64,256:70,263:104,266:104,267:104,350:7,354:11,356:11,370:64};
 if(audit)assert.deepEqual(q.runeCatalog.filter(x=>x.allow.includes("觸")).map(x=>x.id),Object.keys(targets).map(Number));
 const fill=row=>{
  let p=row.suggest[0];
  for(const k of row.allow)if(k!=="觸"&&p.length<6&&q.runePair(row,p+k))p+=k;
  assert.equal(p.length,6);return p;
 };
 const stack=row=>(haste?"殺決撲盲殊":"殺取撲盲殊")+(row.allow.includes("武")?"武":row.allow.includes("慢")?"慢":"暈");
 const compare=process.argv.includes("--compare-core");
 const gear=process.argv.includes("--gear");
 const routes=process.argv.includes("--routes");
 const eachKey=process.argv.includes("--each-key");
 if(eachKey)assert.ok(routes||compare,"--each-key requires --routes or --compare-core");
 let expectedKeys=0;
 const isolated=routes||gear||compare||process.argv.includes("--core-only");
 const presets=process.argv.includes("--presets");
 const six=process.argv.includes("--six");
 assert.ok([isolated,dual,six,audit].filter(Boolean).length<=1);
 const layouts=new Map();
 if(six){
  // Prioritize gems with the fewest legal hosts. Validate every slot with
  // the same dependency/compatibility rules used by the game.
  const rows=q.runeCatalog,keys=[...new Set(rows.flatMap(r=>[...r.allow]))];
  const freq=k=>rows.filter(r=>r.allow.includes(k)).length;
  const usage=new Map(keys.map(k=>[k,0]));
  for(const row of rows){
   let p=links[row.id]?"觸率":"";
   for(const k of [...row.allow].sort((a,b)=>usage.get(a)-usage.get(b)||freq(a)-freq(b))){
    if(k==="觸")continue;
    const next=row.tags.includes("法術")&&"暴率球載".includes(k)&&!p.includes("咒")?p+"咒"+k:p+k;
    if(q.runePair(row,next))p=next;
    if(p.length===6)break;
   }
   assert.equal(p.length,6,row.name);
   layouts.set(row.id,p);
   for(const k of p)usage.set(k,usage.get(k)+1);
  }
  assert.equal(usage.size,109);
  assert.deepEqual(keys.filter(k=>!usage.get(k)),[]);
 }
 let reference;
 const registry=Object.entries(q.survivorRenewal);
 const balance=process.argv.includes("--balance")?balanceConfigs(q):null;
 if(balance)assert.ok(!isolated&&!dual&&!six&&!audit&&!presets,"Run --balance separately");
 const selected=gear?crossGearRows(q):q.runeCatalog;
 for(const row of selected){
  if(process.env.IDS&&!process.env.IDS.split(',').includes(String(row.id)))continue;
  if(!background&&naturalGearRun&&[10,49].includes(row.id)!==(zone==="runeField"))continue;
  if(audit&&!targets[row.id])continue;
  let baselineHits,control;
  const partner=dual&&q.runeCatalog[pairs[row.id]-1];
  if(dual&&!partner)continue;
  const otherIds=partner?partner.keys.map(key=>registry.find(([,v])=>v.key===key)[0]):[];
  const upperJob=Object.keys(q.upperNames).find(k=>q.upperNames[k]===row.job);
  const job=Object.keys(q.upperRoutes).find(k=>q.upperRoutes[k][1]===upperJob).replace("ninja_f","ninja");
  if(eachKey&&row.keys.length===1)continue;
  const originalIds=row.keys.map(key=>registry.find(([,v])=>v.key===key)[0]);
  expectedKeys+=originalIds.length;
  for(const lead of eachKey?originalIds:[originalIds[0]]){
  const ids=[lead,...originalIds.filter(key=>key!==lead)];
  for(const variant of background?[5]:naturalGearRun?[0,1,2,3,4,5,6]:isolation?[0,1,2,3,4]:[0])
  for(const baseSeed of balance?(process.env.BALANCE_SEED??"19000").split(",").map(Number):[19000])
  for(const pair of balance?balance(row):variant>=5?[stack(row)]:isolation?["殺取撲凍盲"+(variant&1?"殊":"暈")]:audit?(row.tags.includes("普攻")?["觸","觸殊"]:["觸率","觸率殊"]):dual?[fill(row)]:isolated?['']:six?[layouts.get(row.id)]:presets&&row.pattern?q.runePresets(row).slice(2).map(x=>x[1]):row.suggest)for(const run of routes?[0,3]:balance||background?[3]:compare?[0,1,3]:[1,3]){
   const speed=run||1;
   // Reproducible loadout and RNG for the two frame rates.
   assert.ok(Number.isSafeInteger(baseSeed));
   let seed=baseSeed+row.id;
   Math.random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
   // The engine has a separate combat generator, independent of Math.random.
   q.hm({rng:[2654435769,608135816,3084996962,seed],locals:new Map()});
   const id=row.id, mado=((audit||balance&&pair.includes("觸"))&&[81,166].includes(id))||q.survivorRenewal[ids[0]].mado;
   const extras={...(audit||balance?{30:"ro_wh_calamitygale",103:"ro_ske_enchanting_sky"}:{}),
    6:'ro_dk_servantweapon',
    9:'ro_ig_attack_stance',
    11:'ro_ig_attack_stance',
    13:'ro_ig_guard_stance ro_lg_banishingpoint',
    26:'firebolt',
    27:'ro_em_summon_elemental_ardor',
    34:'ro_wh_primed_trap',
    54:'ro_iq_first_faith_power',
    57:'fury',
    66:'ro_gc_darkcrow',
    65:'ro_gc_createnewpoison ro_gc_researchnewpoison ro_gc_poisoningweapon',
    73:'ro_rg_plagiarism ro_sc_reproduce',
    80:'ro_ws_cartboost',
    81:'ro_mt_summon_abr_infinity',
    106:'ro_ske_enchanting_sky',
    107:'ro_ske_enchanting_sky',
    109:'ro_sp_soulcollect',
    112:'ro_soa_talisman_of_black_tortoise',
    134:'ro_dr_werewolf ro_at_alpha_phase',
    135:'ro_dr_werewolf ro_at_alpha_phase',
    136:'ro_dr_wereraptor ro_at_apex_phase',
    137:'ro_dr_wereraptor ro_at_apex_phase'
   };
   const native=q.survivorRenewal[ids[0]];
   if(row.pattern){
    if(native.form==="wolf")extras[id]="ro_dr_werewolf ro_at_alpha_phase";
    if(native.form==="raptor")extras[id]="ro_dr_wereraptor ro_at_apex_phase";
    if(native.druid===6595)extras[id]="ro_at_glacier_monolith";
    if([153,285].includes(id))extras[id]="ro_sp_soulcollect";
    if(id===155)extras[id]="ro_soa_talisman_of_black_tortoise";
    if([209,212].includes(id))extras[id]="ro_iq_third_exor_flame";
    if([211,213].includes(id))extras[id]="ro_iq_judge";
    if([210,214].includes(id))extras[id]="ro_iq_first_faith_power";
    if([230,231].includes(id))extras[id]="ro_dk_servantweapon ro_dk_servant_w_sign";
    if([235,237,238].includes(id)||(audit||balance&&pair.includes("觸"))&&[354,356].includes(id))extras[id]="ro_ig_attack_stance";
    if([246,247,248].includes(id))extras[id]="ro_wh_primed_trap";
    if([267,268].includes(id)||(audit||balance)&&id===263)extras[id]="ro_ske_enchanting_sky";
    if([324,327].includes(id))extras[id]="ro_ko_kahu_enten";
    if(id===334)extras[id]="fury";
   }
   const skills=[...ids,...otherIds,...(extras[id]?.split(" ")??[]),...(mado?["ro_nc_madolicence"]:[])];
   const linked=pair.includes("觸")?q.runeCatalog[(audit||balance?targets:links)[id]-1]:null;
   const triggerId=linked?registry.find(([,v])=>v.key===linked.keys[0])[0]:undefined;
   const rotation=audit&&id===29&&process.env.ROTATION==="1";
   const triggerIds=rotation?[30,31,32].map(n=>registry.find(([,v])=>v.key===q.runeCatalog[n-1].keys[0])[0]):[triggerId];
   const cycle=[],timers=[];
   const c=q.survivorPreviewCharacter(job,skills);
   const ranks=Object.fromEntries(skills.map(k=>[k,q.survivorRenewal[k]?.max??5]));
   Object.assign(c,{look:{...c.look,gender:upperJob==="shiranui"?"f":"m"},...(row.id<89||["knight","crusader","wizard","sage","hunter","bard","dancer","priest","monk","assassin","rogue","blacksmith","alchemist"].includes(job)?{advanced:true,rebirths:1,rebirthJob:job}:{}),emperor:job==="star_gladiator",jobLevel:60,priorJobLevel:70,stats:{...c.stats,dex:130,str:110,agi:110,int:100,luk:70,vit:70},upperJob,level:285,newPayonEnabled:true,roSkills:ranks});
   if(linked)c.roSkills={...ranks,...Object.fromEntries(triggerIds.map(k=>[k,q.survivorRenewal[k].rank]))};
   if(job==="druid")c.druidForm=q.survivorRenewal[ids[0]].form;
   if(id===65)c.newPoisonId=12717;
   if(id===73)Object.assign(c,{plagiarismSkill:"firebolt",reproduceSkill:"coldbolt"});
   const equip=q.survivorEquipPreviewWeapons(c,audit||balance&&linked?[...skills,...triggerIds]:skills);
   const checkGear=naturalGearRun?naturalGear(q,c,row,partner,skills,variant===6):gear&&equipCrossGear(q,c,row,skills,speed);
   if(background){
    const plan={holes:{one:6,two:6,defense:6},threshold:2,one:{core:id,pair},two:{core:partner.id,pair:haste?stack(partner).replace("殊","凍"):stack(partner)},defense:{core:'盾',pair:'靈固息守堅危'},aura:{core:'活',pair:''}};
    if(haste){
     assert.ok(q.runePair(row,pair)&&q.runePair(partner,plan.two.pair),String(id));
     q.setMovement("still");
    }
    await backgroundRun(q,app,c,skills,plan,r,zone,mado,haste);
    results.push(id);
    continue;
   }
   const load=q.yg(c);

   Object.assign(load,{survivorAttackRanks:Object.fromEntries(Object.entries(ranks).filter(([id])=>q.survivorAttackCard(id))),learned:skills,survivorCastRules:Object.fromEntries(skills.map((k,i)=>[k,{priority:i+1}]))});
   if(id===26)load.survivorCastRules={basic:{priority:1},firebolt:{priority:2,interval:30}};
   const game=new q.Is(app,q.Oc(c),{},{...load,survivorExpeditionVersion:1,survivorExpedition:routes?{sourceId:stage}:{sourceId:stage,raid:true,customRaid:true,runeZone:zone,runeMods:"123",finalId:r.bosses.at(-1)}},events,stage);

   game.charExp=new q.Iw(c);
   if(mado)q.survivorSelectAttackElement(game,'mado','on');
   if(id===27)q.survivorSelectAttackElement(game,'spirit','high_fire');
   const otherPair=dual&&(variant>=5?stack(partner):isolation?"殺取撲凍盲"+(variant&2||variant===4?"殊":"暈"):fill(partner));
   const swap=variant===4;
   const one={core:row.id,pair:routes?fill(row):pair,...(rotation?{triggerIds}:{triggerId})},two=dual&&{core:partner.id,pair:otherPair};
   if(run)q.runeEquip(game,c,{...(routes?{defense:{core:"盾",pair:""},aura:{core:"活",pair:""}}:{}),holes:{one:6,two:6,defense:6},one:swap?two:one,
    ...(dual?{threshold:2,two:swap?one:two,defense:{core:'盾',pair:'靈固息守堅危'},aura:{core:'活',pair:''}}:{})});
   if(routes){
    assert.equal(q.gauntletMode(game),null);
    assert.ok(!game.runes&&!game.runeDefense&&!game.runeAura);
    if(run)checkRuneRoutes(q,game,c,one,ids);
   }
   const checked=[0,0];
   if(isolation){
    assert.equal(game.runes.id,swap?partner.id:id);
    assert.equal(game.runes.second.id,swap?id:partner.id);
    game.linkAudit=(h,e,input,direct,output)=>{
     if(h.survivorSecondary||h.final||h.runeEcho||!e.def.boss)return;
     const index=ids.includes(h.src)?0:otherIds.includes(h.src)?1:-1;
     if(index<0)return;
     if(naturalGearRun)assert.equal(direct,Math.round(input),h.src+" pre-support damage");
     const key=index?partner.id:id;
     const star=[31,59,70,91,102,115,116,137].includes(key)&&(h.runeIndex??0)===(h.runeCast?.total??1)-1;
     const support=index?otherPair:pair;
     const rate=(support.includes("殊")?1.25:1)*(support.includes("武")?1.3:support.includes("慢")?1.35:1);
     assert.equal(output,Math.max(1,Math.round(direct*(star?.75:1)*rate)),[key,variant,h.src,direct,output,rate,h.runeIndex].join(" "));
     checked[index]++;
    };
   }
   if(!naturalGearRun){game.god=!audit;game.expNext=1e12;}
   game.spawnHold=true;
   if(!audit&&!naturalGearRun){game.stats.ext.renewalLoadout.otherMatk=5000;game.stats.ext.renewalLoadout.equipAtk=5000;game.stats.ext.renewalDerived.hit=2000;game.stats.matk=5000;game.stats.atk=5000;}
   if(balance){
    try{measureBalance(q,game,row,ids,pair,zone,r,baseSeed)}
    finally{game.destroy()}
    continue;
   }
   // Fatal Shadow Crow has a 60 s cooldown. Allow several natural crit rolls.
   const ticks=naturalGearRun?600:rotation?5400:audit&&id===66?27000:linked?1800:dual?900:id===73||native.key==="TR_SOUNDBLEND"?1500:600;
   const auditHits=[];
   let natural,baseCD;
   if(audit){
    natural=q.we[triggerId].create();
    natural.survivorBaseRank=c.roSkills[triggerId];
    natural.timer=ticks/30+2;
    // Compare a linked physical crit roll with an ordinary cast of the same
    // skill. The other slot must neither supply nor suppress the linked bonus.
    if(id===30){
     const hit={src:triggerId};
     const crit=link=>q.survivorCriticalChance(game,null,{...hit,runeLink:link});
     const baseline=crit();
     assert.ok(baseline<.85);
     assert.ok(Math.abs(crit(game.runes.link)-baseline-.15)<1e-8);
     game.runes.second={ids:new Set([triggerId]),p:"率"};
     assert.ok(Math.abs(crit()-baseline-.15)<1e-8);
     assert.equal(crit({...game.runes.link,p:""}),baseline);
     delete game.runes.second;
    }
    baseCD=q.survivorIndependentCooldown(game,natural);
    game.weapons.push(natural);
    for(const key of triggerIds.slice(1)){
     const w=q.we[key].create();
     w.survivorBaseRank=c.roSkills[key];
     w.timer=natural.timer;
     timers.push([w,q.survivorIndependentCooldown(game,w)]);
     game.weapons.push(w);
    }
    game.linkAudit=(h,e,input,direct,output,critical)=>{
     if(!h.runeLink||h.survivorSecondary||h.final||h.runeEcho)return;
     assert.ok(triggerIds.includes(h.src));assert.equal(h.src,h.runeLink.skill);
     assert.equal(direct,Math.round(input*.7),id+" linked multiplier");
     assert.equal(output,Math.max(1,Math.round(direct*(pair.includes("殊")?1.25:1))),id+" rare hunter");
     auditHits.push([input,direct,output]);
    };
   }
   // Dual Light needs a target that accepts both the basic hit and the linked holy spell.
   const boss=game.spawnBoss(audit&&id===52?q.runeRoute("runeField").bosses.at(-1):r.bosses[naturalGearRun?r.bosses.length-1:[10,14,49,202,203,205,328,329].includes(id)?0:2],game.player.x+1,game.player.y);
   if(audit){boss.damage=0;boss.busyUntil=Infinity;boss.update=()=>{}} // stationary training target
   if(id===310)game.quickDraw={e:boss,until:game.time+1.5};
   if([109,153,285].includes(id))game.spiritEnergy={count:5,at:0};
   const trace=[];
   const commit=game.survivorCommitAttack.bind(game);
   game.survivorCommitAttack=weapon=>{trace.push([steps,"cast",weapon.id]);return commit(weapon)};
   let extra,firstReady=false,secondReady=false,secondHits=0;
   let linkedHits=0;
   let lightPhysical=0,lightMagic=0,direct=0,echo=0,basic=0,copy=0,second=0,heals=0,shield=0;
   const heal=game.healPlayer.bind(game);
   game.healPlayer=n=>{const before=game.hp;const result=heal(n);if(game.hp>before){heals++;trace.push([steps,'heal',game.hp-before])}return result};
   const deal=game.damageEnemy.bind(game);
   game.damageEnemy=(e,n,h)=>{
    const d=deal(e,n,h);
    if(d>0){
     if(h.runeLink&&h.src===triggerId)linkedHits++;
     trace.push([steps,h.src,!!h.runeEcho,d]);
     // Duple Light uses native follow-ups. Distinguish the two 60% rolls
     // by attack kind and their pre-mitigation amount, not by runeEcho.
     if(id===52&&ids.includes(h.src)&&h.survivorSecondary){
      const rank=game.stats.ext.upper.duple;
      if(h.survivorAttackKind==="weapon"&&n===Math.round(game.stats.atk*.6*(150+15*rank)/100))lightPhysical++;
      if(h.survivorAttackKind==="magic"&&n===Math.round(game.stats.matk*.6*(400+40*rank)/100))lightMagic++;
     }
     if(h.runeEcho)echo++;
     else if(ids.includes(h.src))direct++;
     else if(otherIds.includes(h.src))secondHits++;
     else if(h.src===game.basicAttack)basic++;
     else if(id===73){if(h.src==='firebolt')copy++;if(h.src==='coldbolt')second++}
    }
    if(d>0&&h.runeCast&&ids.includes(h.src)&&!h.runeEcho){
     activeCast=h.runeCast;
     if([25,94,123].includes(id)&&Math.abs(e.x-game.player.x)>activeCast.radius+10)transfers++;
    }
    return d;
   };
   // Apply fixture motion on simulation ticks, independent of frame speed.
   const tick=game.tick.bind(game);
   let steps=0,wound=0,transfers=0,activeCast,successor;
   game.tick=dt=>{
    if([53,114,131].includes(id))game.hp=Math.min(game.hp,Math.floor(game.stats.maxHp*.4));
    if(id===13&&steps%15===0&&game.upperBarrier>0){
     game.god=false;
     game.hurtPlayer(game.stats.maxHp*.45,boss,false,undefined,true,false);
     game.god=true;
     shield=(game.runes?.shield??0)-game.upperBarrier;
    }
    if(id===114&&game.spiritTotem&&!transfers){game.spiritTotem.x=game.player.x+300;transfers++}
    if(!audit&&id===66&&wound&&!successor){
     successor=game.spawnBoss(r.bosses[1],game.player.x+16,game.player.y);
     boss.hp=1;
    }
    if(dual){
     if(steps===ticks)extra=game.spawnBoss(boss.def.id,game.player.x+20,game.player.y);
     if(extra&&!naturalGearRun){extra.x=game.player.x+20;extra.y=game.player.y;extra.hp=extra.maxHp}
     if(steps===(naturalGearRun?300:600))secondReady=game.runes.prefer===game.runes.second;
     if(steps===ticks+(naturalGearRun?300:600))firstReady=game.runes.prefer===game.runes;
    }
    const away=[25,94,123].includes(id)&&activeCast?.started&&steps%120>=30&&steps%120<80;
    if(!naturalGearRun){boss.x=game.player.x+(away?Math.max(225,activeCast.radius+40):id===7&&!audit&&!routes?175:1);boss.y=game.player.y;if(!successor)boss.hp=boss.maxHp;}
    steps++;tick(dt);
    if(rotation){
     for(const [w] of timers)assert.ok(Math.abs(w.timer-natural.timer)<1e-6,w.id+" timer drift");
     const links=game.runes.links;
     for(const l of links){
      if((l.casts??0)===(l.checked??0))continue;
      assert.equal(l.casts,(l.checked??0)+1);
      assert.equal(l.skill,triggerIds[cycle.length%3]);
      assert.ok(!cycle.length||steps-cycle.at(-1)>=18);
      cycle.push(steps);
      l.checked=l.casts;
     }
    }
    if(audit)assert.ok(Math.abs(natural.timer-(ticks/30+2-game.time))<1e-6,id+" timer drift at "+steps);
    if(id===114&&transfers===1&&game.spiritTotem?.x===game.player.x)transfers++;if(boss.upperCrow?.until>game.time)wound++;
   };
   for(let i=0;i<ticks;i+=speed)game.advance(speed/30);
   if(checkGear)checkGear(game,checked,variant,speed,pair,otherPair);
   if(rotation){
    for(const [w,cd] of timers)assert.equal(q.survivorIndependentCooldown(game,w),cd);
    assert.ok(cycle.length>=6,JSON.stringify(cycle));
    console.log("rotation",pair,speed,triggerIds,cycle.length);
   }
   if(eachKey&&run){
    const casts=trace.filter(t=>t[1]==="cast"&&t[2]===lead).length;
    const landed=trace.filter(t=>t[1]===lead&&!t[2]).length;
    assert.ok(casts>0&&landed>0,"lead skill not exercised "+lead);
    console.log("KEY",JSON.stringify({id,lead,casts,landed,speed}));
   }
   const observed={trace,transfers,shield,wound,totem:game.spiritTotem?.x,crow:!!successor?.upperCrow?.moved};
   if(!run){
    assert.ok(!game.runes&&steps===ticks*2&&game.state==='playing');
    control={observed,direct,echo,heals,lightPhysical,lightMagic,second,events:trace.length};
    game.destroy();
    continue;
   }
   if(routes){
    assert.deepEqual(observed,control.observed,"ordinary map "+id);
    assert.equal(echo,0);
    assert.ok(game.state==="playing"&&steps===ticks*2);
    console.log('ROUTE',JSON.stringify({id,ids,direct,echo,basic,heals,events:trace.length,
     casts:ids.map(key=>trace.filter(t=>t[1]==="cast"&&t[2]===key).length)}));
    results.push(id);
    game.destroy();
    continue;
   }
   const changed=compare&&JSON.stringify(observed)!==JSON.stringify(control.observed);
   // These effects run in native combat handlers outside runeHit().
   if(compare)switch(id){
    case 7:assert.ok(!control.direct&&direct>0);break;
    case 13:assert.ok(!control.echo&&shield>0&&echo===4);break;
    case 35:assert.ok(!control.echo&&echo>=3&&echo%3===0);break;
    case 52:assert.ok(!control.lightPhysical&&!control.lightMagic&&lightPhysical&&lightMagic);break;
    case 66:assert.ok(!control.observed.crow&&observed.crow);break;
    case 73:assert.ok(!control.second&&copy&&second);break;
    case 114:assert.ok(control.observed.transfers<2&&transfers===2&&heals>control.heals);break;
   }
   const state=game.runes;
   if(isolation){
    assert.equal((swap?state.second:state).p,pair);
    assert.equal((swap?state:state.second).p,otherPair);
    assert.ok(checked.every(Boolean),[id,variant,...checked].join(" "));
   }
   const effect=isolation?firstReady&&secondReady&&checked.every(Boolean):dual?!!(firstReady&&secondReady&&direct&&secondHits&&state.second?.id===partner.id&&
    state.second?.p===fill(partner)&&state.count&&state.second.count&&game.runeDefense&&game.runeAura):({5:state?.bloodIndex,7:state?.count,13:shield&&echo>=4,26:state?.basics&&echo,
    28:state?.units.length,52:lightPhysical&&lightMagic,53:heals,66:successor?.upperCrow?.moved?1:0,25:transfers,94:transfers,123:transfers,67:state?.basics&&echo,
    73:copy&&second,114:transfers===2&&heals,131:heals})[id]??(direct&&echo);
   if(audit){
    assert.equal(q.survivorIndependentCooldown(game,natural),baseCD);
    const rawHits=auditHits.map(([input,direct])=>[input,direct]);
    if(!baselineHits)baselineHits=rawHits;
    else assert.deepEqual(rawHits,baselineHits,id+" linked hits before support");
    assert.ok(Math.abs(natural.timer-2)<1e-6,[id,game.state,game.hp,game.time,natural.timer].join(" ")+" original weapon timer");
    assert.equal(state.link?.p.includes("殊"),pair.includes("殊"));
    assert.ok(!state.link.p.includes("觸"));
   }
   const ok=!!((!compare||changed)&&(!linked||linkedHits>0&&state?.link?.skill===triggerId)&&equip&&state?.id===(swap?partner.id:id)&&state.p===(swap?otherPair:pair)&&game.state==='playing'&&steps===ticks*2&&
    Math.abs(game.time-ticks/30)<.1&&(audit?auditHits.length:effect));
   if(speed===1)reference=trace;
   else assert.deepEqual(trace,reference,'battle event sequence '+id+' '+pair);
   const casts=trace.filter(x=>x[1]==="cast").length;
   const record={id,...(compare?{changed,without:[control.direct,control.echo,control.heals,control.events]}:{}),...(audit?{cd:baseCD,remaining:natural.timer,verified:auditHits.length,sample:auditHits[0],supports:state.link.p}:{}),...(linked?{triggerId,linkedHits,linkedCasts:state?.link?.casts}:{}),...(dual?{secondHits,partner:partner.id,otherPair,...(isolation?{variant,checked}:{}),firstReady,secondReady}:{}),lightPhysical,lightMagic,casts,events:trace.length,job,row:row.name,pair,speed,direct,echo,basic,copy,second,heals,shield,steps,transfers,wound,time:game.time,effect,ok};
   console.log(JSON.stringify(record));results.push(record);
   game.destroy();
  }
  }
 }
 Math.random=originalRandom;
 q.hm(originalContext);
 if(eachKey)assert.equal(results.length,expectedKeys*(routes?1:2));
 if(routes&&eachKey)return;
 if(routes||background){assert.equal(results.length,process.env.IDS?.split(",").length??(routes?selected.length:21));return}
 for(let i=0;i<results.length;i+=2){
  const a=results[i],b=results[i+1];
  if(!['direct','echo','basic','copy','second','steps','heals','effect','shield','transfers','wound'].every(k=>a[k]===b[k])){
   console.log('Mismatch',a.id,a.pair);a.ok=b.ok=false;
  }
 }
 if(balance)return;
 if(!eachKey&&!process.env.IDS)assert.equal(results.length,audit?Object.keys(targets).length*4:naturalGearRun?(zone==="runeField"?2:19)*14:isolation?210:dual?42:selected.length*(isolated||six?2:4));
 const failed=results.filter(x=>!x.ok);
 console.log(results.length,'runs',failed.length,'failed');
 assert.equal(failed.length,0,failed.map(x=>x.id+':'+x.pair+'@'+x.speed).join(', '));
}
