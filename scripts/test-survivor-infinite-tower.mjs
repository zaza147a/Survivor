import assert from "node:assert/strict";
import {readFileSync,readdirSync,mkdtempSync,rmSync,existsSync} from "node:fs";
import {tmpdir} from "node:os";
import {join} from "node:path";
import {execFileSync} from "node:child_process";
import vm from "node:vm";
import test from "node:test";
import "./test-survivor-weekly-training.mjs";
import {renewalAttributeRate} from "./survivor-renewal-stats.mjs";
const {table}=JSON.parse(readFileSync(new URL("survivor-renewal-attributes.json",import.meta.url)));
const ctx=vm.createContext({renewalAttributeRate,survivorAttributeTable:table,survivorMonsterCatalog:{1:{}},survivorMonsterMapping:{a:1},survivorOriginalDropItems:{},Zt:{7:{}},mvpCardId:m=>m?7:null});
vm.runInContext(readFileSync(new URL("survivor-infinite-tower.js",import.meta.url),"utf8"),ctx);
test("tower uses the highest outgoing matchup at all 40 defense combinations",()=>{
 for(const [level,rows] of Object.entries(table)){
  for(const defense of Object.keys(rows.Neutral)){
   const max=Math.max(...Object.values(rows).map(row=>row[defense]));
   assert.equal(ctx.towerMaxRate(defense,Number(level)),max);
  }
 }
 assert.equal(ctx.towerMaxRate("Fire",0),null);
 assert.equal(ctx.towerMaxRate("unknown",1),null);
});
test("tower supplies only consume the chosen meal and one combat drug",()=>{
 const env=vm.createContext({spendZeny});
 for(const file of ["survivor-consumables.js","survivor-infinite-tower.js"])vm.runInContext(readFileSync(new URL(file,import.meta.url),"utf8"),env);
 const wallet={zeny:5000000,capsuleState:{bag:{power:1,gum:1,exp:1,life:1},ready:{power:true,gum:true}}};
 assert.equal(env.towerSupplies(wallet,35,false).meal,undefined);
 assert.equal(wallet.zeny,5000000);
 const {meal,used}=env.towerSupplies(wallet,30,true);
 assert.equal(meal.value,30);assert.ok(used);
 assert.equal(wallet.zeny,0);
 assert.deepEqual(wallet.capsuleState,{bag:{power:0,gum:1,exp:1,life:1},ready:{power:false,gum:true}});
 assert.equal(env.towerSupplies(wallet,10,true).used,false);
});
test("world supplies consume life once, independently of power and regular ready toggles",()=>{
 const env=vm.createContext({spendZeny});
 for(const file of ["survivor-consumables.js","survivor-infinite-tower.js"])vm.runInContext(readFileSync(new URL(file,import.meta.url),"utf8"),env);
 const wallet={capsuleState:{bag:{power:1,life:2},ready:{life:true}}};
 assert.equal(env.towerSupplies(wallet,0,false).usedLife,false);
 const both=env.towerSupplies(wallet,0,true,true);
 assert.ok(both.used&&both.usedLife);
 assert.equal(wallet.capsuleState.bag.life,1);
 assert.equal(wallet.capsuleState.ready.life,true);
 assert.ok(env.towerSupplies(wallet,0,false,true).usedLife);
 assert.equal(wallet.capsuleState.ready.life,false);
 assert.equal(env.towerSupplies(wallet,0,false,true).usedLife,false);
 assert.equal(wallet.capsuleState.bag.life,0);
});
test("tower precision, cycles and independent rewards",()=>{
  for(const [floor,expected] of [[1,100000],[10,100000],[11,90000],[81,20000],[90,20000],[91,10000],[101,9000],[181,1000],[191,900],[271,100],[361,10],[451,1],[1000,1]]){
    assert.equal(ctx.towerDamage(floor,1000000),expected);
    assert.equal(ctx.towerDamage(floor,0),0);
  }
  const pool=Array.from({length:187},(_,i)=>i+1);
  const boss=floor=>ctx.towerDraw({pool,cleared:floor-1});
  for(let i=1;i<=187;i++)assert.equal(boss(i),i);
  for(const [start,count] of [[100,88],[200,40],[300,20],[400,10],[500,5],[600,3],[700,2],[800,2],[10000,2]]){
    const ids=Array.from({length:100},(_,i)=>boss(start+i));
    assert.deepEqual([...new Set(ids)],pool.slice(-count));
    for(let i=0;i<100;i++)assert.equal(boss(start+i),ids[i]);
  }
  let w={cards:{7:1},mvpCapsules:2};
  for(let i=1;i<=1000;i++)w=ctx.towerCredit(w,ctx.towerReward("a",i,()=>i===1?.000999:.001));
  assert.equal(w.cards[7],2);
  assert.equal(w.mvpCapsules,102);
  assert.equal(ctx.towerReward("no_card",10,()=>0).card,null);
});
test("tower shares a download without unloading the next boss texture",async()=>{
 const sheets=new Map(["a","b"].map(id=>[id,{url:"shared.webp",unload(){this.released=true}}]));
 let requests=0;
 const revoked=[],env=vm.createContext({re:{sheets},Xe:{a:{},b:{}},AbortSignal,
   fetch:async()=>{requests++;return new Response("atlas")},
   URL:{createObjectURL:file=>URL.createObjectURL(file),revokeObjectURL:url=>{revoked.push(url);URL.revokeObjectURL(url)}}
 });
 vm.runInContext(readFileSync(new URL("survivor-infinite-tower.js",import.meta.url),"utf8"),env);
 const cache=[];
 await env.towerPreload(["a","b"],cache,(n,total)=>assert.ok(n<=total));
 try{
   assert.equal(requests,1);
   assert.notEqual(sheets.get("a").url,sheets.get("b").url);
 }finally{env.towerRelease(cache)}
 assert.equal(revoked.length,2);
 for(const sheet of sheets.values())assert.ok(sheet.released&&sheet.url==="shared.webp");
});
test("weekly report carries the character and the week the challenge began",async()=>{
  const client={account:{id:1},towerSubmit:async(...args)=>{
   assert.deepEqual(args,["hero",10,"天帝","id","tower","2026-12-21"]);
   return {best:10,mailed:true};
  }};
  assert.match(await ctx.towerReport(client,1,"hero",10,"天帝","id",{arena:"tower",week:"2026-12-21"}),/參加獎/);
  assert.match(await ctx.towerReport(client,2,"hero",11),/未登入/);
});
test("world boss keeps the best rolling second through 60 seconds and cannot be killed",()=>{
 const timer={};ctx.va=()=>timer;ctx.survivorFinalSpot=()=>({});
 let done=0;
 const game={time:0,player:{},bosses:[],dmgLog:new Map(),events:{onGameOver(){done++}},
  logDamage(src,part,n){this.dmgLog.set(src,new Map([[part,n]]))},
  spawnEnemy:()=>({maxHp:5000,hp:5000}),rebuildGrid(){},tick(dt){this.time+=dt}};
 const run=ctx.towerInit(game,["a"],()=>assert.fail());
 run.world=true;ctx.towerSpawn(game,"a");
 assert.equal(run.deadline,60);
 game.time=.5;game.logDamage("a","one",500);
 game.time=2;game.logDamage("b","two",700);
 assert.equal(run.peak,700);
 game.time=57.9;game.logDamage("a","one",600);
 game.time=58.1;game.logDamage("a","one",700);
 game.logDamage("b","two",500);
 assert.equal(run.peak,1800);
 game.time=58.9;game.logDamage("c","three",200);
 assert.equal(run.recentDamage,1400);
 game.time=59;game.logDamage("c","three",1000);
 assert.equal(run.peak,2400);
 run.boss.hp-=100000;game.killEnemy(run.boss);assert.equal(run.boss.hp,5000);
 game.tick(1);game.tick(1);game.logDamage("d","late",999999);
 assert.equal(run.peak,2400);assert.equal(timer.textContent,"00:00");assert.equal(done,1);
});
const pg="/usr/lib/postgresql";
test("isolated PostgreSQL tower ranking and permissions",{skip:!existsSync(pg)||process.getuid()===0},()=>{
  const bin=join(pg,readdirSync(pg).sort((a,b)=>b-a)[0],"bin");
  const dir=mkdtempSync(join(tmpdir(),"tower-db-")),db=join(dir,"db");
  const run=(name,args,input)=>execFileSync(join(bin,name),args,{input,encoding:"utf8",stdio:["pipe","pipe","pipe"]});
  const sql=body=>run("psql",["-h",dir,"-U","postgres","-v","ON_ERROR_STOP=1","-XAtq"],body).trim();
  run("initdb",["-D",db,"-U","postgres","-A","trust"]);
  run("pg_ctl",["-D",db,"-l",join(dir,"log"),"-o","-k "+dir+" -c listen_addresses=''","-w","start"]);
  try{
    sql("create role anon;create role authenticated;create schema auth;create table auth.users(id uuid primary key);create function auth.uid() returns uuid language sql as $$select current_setting('test.uid')::uuid$$;insert into auth.users values (md5('1')::uuid),(md5('2')::uuid);");
    sql(readFileSync(new URL("survivor-infinite-tower.sql",import.meta.url),"utf8"));
    const as=n=>"set role authenticated;select set_config('test.uid',md5('"+n+"'),false);";
    sql(as(1)+"select survivor_tower_submit('one',10,'天帝');select survivor_tower_submit('old',2,'夜行使');select survivor_tower_submit('tie',10,'夜行使');");
    sql(as(2)+"select survivor_tower_submit('two',20);");
    const board=JSON.parse(sql(as(1)+"select survivor_tower_board();").split("\n").at(-1));
    assert.equal(board.job,"天帝");assert.deepEqual(board.leaders.map(x=>x.job),[null,"天帝"]);
    assert.equal(board.best,10);assert.equal(board.position,2);
    assert.deepEqual(board.leaders.map(x=>x.hero),["two","one"]);
    assert.throws(()=>sql("set role anon;select survivor_tower_submit('x',20);"),/permission denied/);
    assert.throws(()=>sql(as(1)+"select * from survivor_private.tower_best;"),/permission denied/);
    console.log("TOWER_POSTGRES_OK");
  }finally{
    run("pg_ctl",["-D",db,"-m","fast","stop"]);rmSync(dir,{recursive:true,force:true});
  }
});

test("floor timer restarts on spawn and stops exactly at two minutes",()=>{
  const events=[];
  const game={time:42,script:{},player:{},bosses:[],spawnEnemy:id=>({id}),rebuildGrid(){},tick(dt){this.time+=dt},events:{onGameOver:win=>events.push(win)}};
  ctx.survivorFinalSpot=()=>({});
  const run=ctx.towerInit(game,["a"],()=>{});
  ctx.towerSpawn(game,"a");
  assert.equal(ctx.towerClock(game),"2:00");
  game.tick(9);
  run.boss=null;run.cleared=1;
  ctx.towerSpawn(game,"a");
  assert.equal(ctx.towerClock(game),"2:00");
  game.tick(119.999);
  assert.equal(ctx.towerClock(game),"0:01");
  assert.deepEqual(events,[]);
  game.tick(.001);game.tick(1);
  assert.deepEqual(events,[false]);
  assert.equal(run.cleared,1);
});

test("tower wait uses game seconds and follows live speed changes",()=>{
  for(const speed of [1,2,3]){
    const run={intermission:vm.runInContext("towerBreakSeconds",ctx)};
    assert.equal(run.intermission,5);
    assert.equal(ctx.towerBreakClock(run.intermission),"00:05");
    assert.equal(ctx.towerBreakClock(4),"00:04");
    for(let i=0;i<300/speed-1;i++)assert.ok(ctx.towerBreakTick(run,1000/60,speed)>0);
    assert.equal(ctx.towerBreakTick(run,1000/60,speed),0);
  }
  const run={intermission:5};
  assert.equal(ctx.towerBreakTick(run,1000,1),4);
  assert.equal(ctx.towerBreakTick(run,1000,3),1);
  assert.equal(ctx.towerBreakTick(run,500,2),0);
});

test("tower reduction continues through each decimal boundary",()=>{
  for(const [first,label,damage] of [
    [181,"99.9%",100000],[191,"99.91%",90000],[261,"99.98%",20000],
    [271,"99.99%",10000],[281,"99.991%",9000],[361,"99.999%",1000],
    [371,"99.9991%",900],[451,"99.9999%",100],[461,"99.99991%",90]
  ])for(const floor of [first,first+9]){
    assert.equal(ctx.towerReduction(floor),label);
    assert.equal(ctx.towerDamage(floor,1e8),damage);
  }
});

test("tower retries only missing MVP files after repeated timeouts",async()=>{
  const sheets=new Map(["a","b"].map(id=>[id,{url:id,unload(){}}]));
  const calls={a:0,b:0},attempts=[],cache=[];
  const env=vm.createContext({re:{sheets},Xe:{a:{},b:{}},AbortSignal,URL,
    fetch:async id=>{
      if(++calls[id]<5&&id==="b")throw new DOMException("offline","TimeoutError");
      return new Response("atlas");
    }});
  vm.runInContext(readFileSync(new URL("survivor-infinite-tower.js",import.meta.url),"utf8"),env);
  try{
    await env.towerPreload(["a","b"],cache,()=>{},n=>{attempts.push(n);return true});
    assert.deepEqual(calls,{a:1,b:5});
    assert.deepEqual(attempts,[0,1,2,3]);
    assert.equal(cache.length,2);
  }finally{env.towerRelease(cache)}
});

import {spendZeny} from "./survivor-solo-controls.mjs";

test("leaderboard renders the recorded job even when viewing as a different job",async()=>{
 const node=(tag,textContent="")=>({tag,textContent,style:{},children:[],append(...nodes){this.children.push(...nodes)},showModal(){}});
 const body=node("body");
 const board={best:15,position:1,job:"天帝",leaders:[{hero:"甲",position:1,job:"天帝",cleared:15},{hero:"乙",position:2,cleared:9}]};
 const env=vm.createContext({coffeeTraining:null,ce:null,coffeeElement:node,coffeeButton:node,
   document:{body,createElement:node,querySelector:()=>null},survivorCloud:{client:{account:{id:1},towerBoard:async()=>board}}});
 vm.runInContext(readFileSync(new URL("survivor-infinite-tower.js",import.meta.url),"utf8"),env);
 env.towerLobby({upperJob:"night_watch"});
 await new Promise(resolve=>setImmediate(resolve));
 const rank=body.children[0].children.at(-1);
 assert.match(rank.textContent,/天帝/);
 const [first,old]=rank.children[0].children;
 assert.match(first.children[0].textContent,/甲 · 天帝/);
 assert.match(old.children[0].textContent,/職業未記錄/);
});

test("weekly leaderboards skip ties and lower scores, truncate world scores before comparison",async()=>{
  const submissions=[];
  const client={account:{id:400},towerSubmit:async(...args)=>{
    submissions.push([args[4],args[1]]);
    return {best:args[1],mailed:false};
  }};
  const report=(value,session)=>ctx.towerReport(client,400,"hero",value,"天帝","id",session);
  const world={week:"2026-12-21",arena:"world",best:51918452.3466};
  assert.match(await report(51918452.99999,world),/51,918,452 DPS · 未刷新紀錄/);
  await report(100,world);
  assert.match(await report(51918453.99999,world),/51,918,453 DPS/);
  await report(51918453.9,world);
  const tower={week:world.week,arena:"tower",best:11};
  await report(11,tower);await report(8,tower);await report(12,tower);
  const next={week:"2026-12-28",arena:"tower",best:0};
  await report(0,next);await report(0,{...next});await report(1,next);
  assert.deepEqual(submissions,[["world",51918453],["tower",12],["tower",0],["tower",1]]);
});
