// Run with node scripts/test-survivor-runes-built.mjs <built-site> --jobs.
// Set IDS=13,26 to reproduce individual cases. No combat callbacks are
// manually fired. The fixture supplies gear, positioning and resource states.
import fs from 'node:fs';
import {gunzipSync} from 'node:zlib';
import assert from 'node:assert/strict';
export function checkJobs(q,app,events){
 const zone='runeVault';
 const originalRandom=Math.random, originalContext=q.Sk();
 const r=q.runeRoute(zone),stage=r.sourceId,name='terrain/'+stage,base='client/assets/'+name+'/';
 const scene=JSON.parse(fs.readFileSync(base+'scene.json')),w=scene.width*2,h=scene.height*2;
 const map={...scene,name,ambient:null,warps:[],lights:[],fires:[],walk:{w,h,mask:new Uint8Array(gunzipSync(fs.readFileSync(base+'mesh.bin')).subarray(-w*h))}};
 q.re.maps.set(name,map);q.re.maps.set(q.pt[stage].map,map);
 const results=[];
 let reference;
 const registry=Object.entries(q.survivorRenewal);
 for(const row of q.runeCatalog){
  if(process.env.IDS&&!process.env.IDS.split(',').includes(String(row.id)))continue;
  const upperJob=Object.keys(q.upperNames).find(k=>q.upperNames[k]===row.job);
  const job=Object.keys(q.upperRoutes).find(k=>q.upperRoutes[k][1]===upperJob).replace("ninja_f","ninja");
  const ids=row.keys.map(key=>registry.find(([,v])=>v.key===key)[0]);
  for(const pair of row.suggest)for(const speed of [1,3]){
   // Reproducible loadout and RNG for the two frame rates.
   let seed=19000+row.id;
   Math.random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
   // The engine has a separate combat generator, independent of Math.random.
   q.hm({rng:[2654435769,608135816,3084996962,seed],locals:new Map()});
   const id=row.id, mado=q.survivorRenewal[ids[0]].mado;
   const extras={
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
    134:'ro_dr_werewolf',
    135:'ro_dr_werewolf',
    136:'ro_dr_wereraptor',
    137:'ro_dr_wereraptor'
   };
   const skills=[...ids,...(extras[id]?.split(" ")??[]),...(mado?["ro_nc_madolicence"]:[])];
   const c=q.survivorPreviewCharacter(job,skills);
   const ranks=Object.fromEntries(skills.map(k=>[k,q.survivorRenewal[k]?.max??5]));
   Object.assign(c,{look:{...c.look,gender:upperJob==="shiranui"?"f":"m"},...(row.id<89?{advanced:true,rebirths:1,rebirthJob:job}:{}),emperor:job==="star_gladiator",jobLevel:60,priorJobLevel:70,stats:{...c.stats,dex:130,str:110,agi:110,int:100,luk:70,vit:70},upperJob,level:285,newPayonEnabled:true,roSkills:ranks});
   if(job==="druid")c.druidForm=q.survivorRenewal[ids[0]].form;
   if(id===65)c.newPoisonId=12717;
   if(id===73)Object.assign(c,{plagiarismSkill:"firebolt",reproduceSkill:"coldbolt"});
   const equip=q.survivorEquipPreviewWeapons(c,skills);
   const load=q.yg(c);

   Object.assign(load,{survivorAttackRanks:Object.fromEntries(Object.entries(ranks).filter(([id])=>q.survivorAttackCard(id))),learned:skills,survivorCastRules:Object.fromEntries(skills.map((k,i)=>[k,{priority:i+1}]))});
   if(id===26)load.survivorCastRules={basic:{priority:1},firebolt:{priority:2,interval:30}};
   const game=new q.Is(app,q.Oc(c),{},{...load,survivorExpeditionVersion:1,survivorExpedition:{sourceId:stage,raid:true,customRaid:true,runeZone:zone,runeMods:"123",finalId:r.bosses.at(-1)}},events,stage);

   game.charExp=new q.Iw(c);
   if(mado)q.survivorSelectAttackElement(game,'mado','on');
   if(id===27)q.survivorSelectAttackElement(game,'spirit','high_fire');
   q.runeEquip(game,c,{holes:{one:6},one:{core:row.id,pair}});
   game.god=true;game.expNext=1e12;
   game.spawnHold=true;game.stats.ext.renewalLoadout.otherMatk=5000;game.stats.ext.renewalLoadout.equipAtk=5000;game.stats.ext.renewalDerived.hit=2000;game.stats.matk=5000;game.stats.atk=5000;
   const boss=game.spawnBoss(r.bosses[[10,14,49].includes(id)?0:2],game.player.x+1,game.player.y);
   if(id===109)game.spiritEnergy={count:5,at:0};
   const ticks=id===73?1500:600;
   const trace=[];
   const commit=game.survivorCommitAttack.bind(game);
   game.survivorCommitAttack=weapon=>{trace.push([steps,"cast",weapon.id]);return commit(weapon)};
   let direct=0,echo=0,basic=0,copy=0,second=0,heals=0,shield=0;
   const heal=game.healPlayer.bind(game);
   game.healPlayer=n=>{const before=game.hp;const result=heal(n);if(game.hp>before){heals++;trace.push([steps,'heal',game.hp-before])}return result};
   const deal=game.damageEnemy.bind(game);
   game.damageEnemy=(e,n,h)=>{
    const d=deal(e,n,h);
    if(d>0){
     trace.push([steps,h.src,!!h.runeEcho,d]);
     if(h.runeEcho)echo++;
     else if(ids.includes(h.src))direct++;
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
     shield=game.runes.shield-game.upperBarrier;
    }
    if(id===114&&game.spiritTotem&&!transfers){game.spiritTotem.x=game.player.x+300;transfers++}
    if(id===66&&wound&&!successor){
     successor=game.spawnBoss(r.bosses[1],game.player.x+16,game.player.y);
     boss.hp=1;
    }
    const away=[25,94,123].includes(id)&&activeCast?.started&&steps%120>=30&&steps%120<80;
    boss.x=game.player.x+(away?Math.max(225,activeCast.radius+40):id===7?175:1);boss.y=game.player.y;if(!successor)boss.hp=boss.maxHp;
    steps++;tick(dt);if(id===114&&transfers===1&&game.spiritTotem?.x===game.player.x)transfers++;if(boss.upperCrow?.until>game.time)wound++;
   };
   for(let i=0;i<ticks;i+=speed)game.advance(speed/30);
   const state=game.runes;
   const effect=({5:state?.bloodIndex,7:state?.count,13:shield&&echo,26:state?.basics&&echo,
    28:state?.units.length,53:heals,66:successor?.upperCrow?.moved?1:0,25:transfers,94:transfers,123:transfers,67:state?.basics&&echo,
    73:copy&&second,114:transfers===2&&heals,131:heals})[id]??(direct&&echo);
   const ok=!!(equip&&state?.id===id&&state.p===pair&&game.state==='playing'&&steps===ticks*2&&
    Math.abs(game.time-ticks/30)<.1&&effect);
   if(speed===1)reference=trace;
   else assert.deepEqual(trace,reference,'battle event sequence '+id+' '+pair);
   const casts=trace.filter(x=>x[1]==="cast").length;
   const record={id,casts,events:trace.length,job,row:row.name,pair,speed,direct,echo,basic,copy,second,heals,shield,steps,transfers,wound,time:game.time,effect,ok};
   console.log(JSON.stringify(record));results.push(record);
   game.destroy();
  }
 }
 Math.random=originalRandom;
 q.hm(originalContext);
 for(let i=0;i<results.length;i+=2){
  const a=results[i],b=results[i+1];
  if(!['direct','echo','basic','copy','second','steps','heals','effect','shield','transfers','wound'].every(k=>a[k]===b[k])){
   console.log('Mismatch',a.id,a.pair);a.ok=b.ok=false;
  }
 }
 if(!process.env.IDS)assert.equal(results.length,560);
 const failed=results.filter(x=>!x.ok);
 console.log(results.length,'runs',failed.length,'failed');
 assert.equal(failed.length,0,failed.map(x=>x.id+':'+x.pair+'@'+x.speed).join(', '));
}
