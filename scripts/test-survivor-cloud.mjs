import test from "node:test";
import assert from "node:assert/strict";
import * as saves from "./survivor-solo-controls.mjs";
import {sessionHeartbeat,backupSchedule,cloudClient,cloudSync,CloudConflict} from "./survivor-cloud.mjs";
import {connectRoom,PLAZA,townRefreshMs,matchesRoster,dealTerms,sameTown,tradable} from "./survivor-room.mjs";

test("ten idle town clients stay under one million periodic broadcast events in 31 days",()=>{
  const events=10*10*31*24*3600000/townRefreshMs;
  assert.equal(events,892800);
});

test("town trade requires the same online player, independent of coordinates",()=>{
  const peer={mid:5,user:"other"};
  const peers=new Map([[5,{...peer}]]);
  assert.ok(sameTown(peers,peer));
  assert.ok(!sameTown(peers,{...peer,user:"different"}));
  peers.delete(5);
  assert.ok(!sameTown(peers,peer));
});

test("trade excludes gear worn by any character, bound and protected items",()=>{
  const payload=JSON.parse(saves.exportSoloSave(storage("A")));
  payload.data[characters]=JSON.stringify([{equipped:{}},{equipped:{weapon:"worn"}}]);
  payload.data[account]=JSON.stringify({inventory:[{uid:"worn"},{uid:"safe",safe:true},
    {uid:"owner",owner:"A"},{uid:"bound",bound:true},{uid:"free"}]});
  assert.deepEqual(tradable(payload),[{uid:"free"}]);
});
test("both sides sign the same ordered deal with the same revisions and amounts",()=>{
  const a={user:"a",zeny:1,item:null,rev:1},b={user:"b",zeny:0,item:{uid:"sword"},rev:4};
  assert.deepEqual(dealTerms(a,b),dealTerms(b,a));
  assert.notDeepEqual(dealTerms(a,b),dealTerms({...a,zeny:10},b));
  for(const zeny of [-1,0.1,NaN,1e10])assert.throws(()=>dealTerms({...a,zeny},b));
  assert.throws(()=>dealTerms(a,a));
  assert.throws(()=>dealTerms({...a,zeny:0},{...b,item:null}));
});

test("battle saves stay local even at the minute check and settlement flushes once",()=>{
  const timers=new Set();
  let uploads=0,latest=0,saved=0,inBattle=true;
  const key="survivor-solo.run.v1.hero";
  const schedule=backupSchedule(()=>{uploads++;saved=latest},()=>false,{
    clearTimeout:fn=>timers.delete(fn),setTimeout(fn){timers.add(fn);return fn}
  },()=>inBattle);
  function checkpoint(){
    latest++;
    schedule.changed(key);
    for(const fn of timers){timers.delete(fn);fn()}
  }
  for(let i=0;i<120;i++)checkpoint();
  assert.equal(uploads,0);
  schedule.check();
  schedule.changed(account);
  checkpoint();
  assert.equal(uploads,0);
  schedule.now(); // forced settlement
  assert.equal(uploads,1);
  assert.equal(saved,121);
  inBattle=false;
  schedule.changed(account);
  checkpoint();
  assert.equal(uploads,2);
  assert.equal(saved,122);
  checkpoint();
  assert.equal(uploads,2);
});

test("save bursts flush after a quiet period, immediate and queued triggers coalesce",()=>{
  let time=0,calls=0,busy=false;
  const timers=new Map();
  const schedule=backupSchedule(()=>calls++,()=>busy,{
    clearTimeout:id=>timers.delete(id),
    setTimeout(fn,delay){timers.set(fn,time+delay);return fn}
  });
  function tick(ms){
    time+=ms;
    for(const [fn,at] of timers)if(at<=time){timers.delete(fn);fn()}
  }
  schedule.changed();
  schedule.changed();
  assert.equal(calls,0);
  tick(2500);
  schedule.changed();
  tick(2999);
  assert.equal(calls,0);
  tick(1);
  assert.equal(calls,1);
  schedule.changed();
  schedule.now();
  tick(5000);
  assert.equal(calls,2);
  busy=true;
  schedule.changed();
  tick(5000);
  schedule.now();
  assert.equal(calls,2);
  busy=false;
  schedule.resume();
  schedule.resume();
  assert.equal(calls,3);
  schedule.changed();
  schedule.cancel();
  tick(60000);
  assert.equal(calls,3);
});

const characters="survivor-solo.characters.v1";
const account="survivor-solo.account.v1";
test("cross-tab protection matches portable save keys and ignores browser UI state",()=>{
  const local=storage("甲");
  for(const key of [characters,account,"survivor-solo.automation.v1","survivor-solo.run.v1.hero",
    "ro-survivors.stages-seen.v1.hero","survivor-solo.pets.v1","survivor-solo.achievements.v1"])
    assert.equal(saves.isSoloSaveKey(local,key),true,key);
  for(const key of ["survivor-solo.visit","survivor-solo.news-seen","survivor-solo.dps-open",
    "survivor-solo.blackbox","ro-survivors.stages-seen.v1.unrelated","survivor-cloud.session.other"])
    assert.equal(saves.isSoloSaveKey(local,key),false,key);
});
function storage(name){
  const map=new Map();
  if(name){
    map.set(characters,JSON.stringify([{id:"hero",name,slot:0,job:"hunter",look:{},equipped:{}}]));
    map.set(account,JSON.stringify({inventory:[],cards:{},zeny:12}));
    map.set("survivor-solo.run.v1.hero",'{"time":8}');
    map.set("survivor-solo.automation.v1",'{"retry":true}');
  }
  return {get length(){return map.size},key:i=>[...map.keys()][i],
    getItem:k=>map.get(k)??null,setItem:(k,v)=>map.set(k,v),removeItem:k=>map.delete(k)};
}
function server(){
  return {row:null,async read(){return this.row},async write(payload,revision){
    if((this.row?.revision??0)!==revision)throw new CloudConflict();
    const data=Object.fromEntries(Object.entries(payload.data).reverse());
    return this.row={payload:{...payload,data},revision:revision+1,updated_at:new Date().toISOString()};
  }};
}
test("local-only checkpoints never reach another device or replace a local run",async()=>{
  const db=server(),one=storage("甲"),two=storage(),key="survivor-solo.run.v1.hero";
  db.account={id:"owner"};
  const a=cloudSync(db,one,saves),b=cloudSync(db,two,saves);
  await a.compare(true);
  await a.upload();
  assert.ok(!(key in db.row.payload.data));
  for(let i=1;i<=5;i++){
    one.setItem(key,JSON.stringify({time:i}));
    assert.equal(await a.upload(true),false);
  }
  assert.equal(db.row.revision,1);
  db.row.payload.data[key]='{"time":999}'; // legacy save
  assert.ok((await b.compare(true)).restored);
  assert.equal(two.getItem(key),null);
  two.setItem(account,JSON.stringify({inventory:[],cards:{},zeny:1234}));
  assert.ok(await b.upload(true));
  assert.ok((await a.compare(true)).restored);
  assert.equal(one.getItem(key),'{"time":5}');
  assert.equal(JSON.parse(one.getItem(account)).zeny,1234);
  assert.equal(await a.upload(true),false);
  assert.equal(db.row.revision,2);
});
test("legacy checkpoint anchor migrates when a different device advanced the cloud save",async()=>{
  const db=server(),local=storage("甲"),key="survivor-solo.run.v1.hero";
  db.account={id:"owner"};
  const old=JSON.parse(saves.exportSoloSave(local));
  const identity=JSON.stringify(Object.entries(old.data).sort(([a],[b])=>a<b?-1:a>b?1:0));
  const hash=Buffer.from(await crypto.subtle.digest("SHA-256",new TextEncoder().encode(identity))).toString("hex");
  await db.write(old,0);
  local.setItem("survivor-cloud.anchor.v1",JSON.stringify({hash,owner:"owner",revision:1,date:db.row.updated_at}));
  old.data[account]=JSON.stringify({inventory:[],cards:{},zeny:777});
  old.data[key]='{"time":55}';
  await db.write(old,1);
  const sync=cloudSync(db,local,saves);
  assert.ok((await sync.compare(true)).restored);
  assert.equal(local.getItem(key),'{"time":8}');
  assert.equal(JSON.parse(local.getItem(account)).zeny,777);
  assert.equal(await sync.upload(true),false);
});
test("login checks metadata on an unchanged device and restores a newer revision only once",async()=>{
  const db=server(),first=storage("甲"),second=storage(),reads=[];
  db.account={id:"owner"};
  db.read=async(metadata=false)=>{
    reads.push(metadata);
    return metadata&&db.row?{...db.row,payload:undefined}:db.row;
  };
  const a=cloudSync(db,first,saves);
  await a.compare(true);
  assert.equal(a.linked,false);
  await a.upload();
  const b=cloudSync(db,second,saves);
  assert.equal((await b.compare(true)).restored,true);
  assert.equal((await b.compare(true)).restored,undefined);
  assert.equal(reads.at(-1),true);
  assert.equal(db.row.revision,1);
  first.setItem(account,JSON.stringify({inventory:[],cards:{},zeny:99}));
  await a.upload(true);
  assert.equal((await b.compare(true)).restored,true);
  assert.equal(second.getItem(account),first.getItem(account));
  assert.deepEqual(reads.slice(-2),[true,false]);
  assert.equal(db.row.revision,2);
});
test("pending equipment and card edits resume only for the same user and same revision",async()=>{
  const db=server(),local=storage("甲");
  db.account={id:"owner"};
  const a=cloudSync(db,local,saves);
  await a.compare(true);await a.upload();
  function equip(id){
    const chars=JSON.parse(local.getItem(characters));
    chars[0].equipped={weapon:id};
    local.setItem(characters,JSON.stringify(chars));
    a.changed();
  }
  equip("sword");
  const b=cloudSync(db,local,saves);
  db.account={id:"someoneelse"};
  await b.compare(true);assert.equal(b.linked,false);
  db.account={id:"owner"};
  await b.compare(true);assert.ok(b.linked);
  await b.upload(true);
  assert.match(db.row.payload.data[characters],/sword/);
  local.setItem(account,JSON.stringify({inventory:[],cards:{poring:1},zeny:12}));
  b.changed();
  await db.write(db.row.payload,2);
  await b.compare(true);
  assert.equal(b.linked,false);
  assert.match(local.getItem(account),/poring/);
  assert.equal(await b.upload(true),false);
});
test("deleting the last character does not authorize overwriting a shared inventory",async()=>{
  const db=server(),local=storage("甲");
  db.account={id:"owner"};
  await db.write(JSON.parse(saves.exportSoloSave(storage("乙"))),0);
  local.setItem(characters,"[]");
  local.removeItem("survivor-solo.run.v1.hero");
  const before=saves.exportSoloSave(local),s=cloudSync(db,local,saves);
  await s.compare(true);
  assert.equal(s.linked,false);
  assert.equal(saves.exportSoloSave(local),before);
});
test("empty account links before character creation and uploads the first character",async()=>{
  const db=server(),local=storage(),s=cloudSync(db,local,saves);
  db.account={id:"owner"};
  local.setItem(account,JSON.stringify({inventory:[],cards:{},zeny:0,materials:{},unlocks:[]}));
  local.setItem("survivor-solo.achievements.v1",JSON.stringify({kills:{},runs:0,stages:[]}));
  await s.compare(true);assert.ok(s.linked);
  assert.equal(await s.upload(true),false);
  local.setItem(characters,storage("甲").getItem(characters));
  s.changed();
  await s.upload(true);
  assert.equal(db.row.revision,1);
});
for(const mode of ["race","offline","lost-response"]){
  test("offline receipt protects against "+mode,async()=>{
    const db=server(),a=storage("甲"),b=storage();
    db.account={id:"player"};
    const start={inventory:[],cards:{},zeny:1,offline:{start:12345,token:"once"}};
    a.setItem(account,JSON.stringify(start));
    const x=cloudSync(db,a,saves),y=cloudSync(db,b,saves);
    await x.compare();await x.upload();await y.compare(true);
    const claim=(sync,zeny)=>sync.settleOffline("once",{...start,zeny,offline:{token:"once",pending:{level:3}}},
      JSON.parse(a.getItem(characters)).map(c=>({...c,level:3,offlineReceipt:"once"})));
    const balance=s=>JSON.parse(s.getItem(account)).zeny;
    if(mode==="race"){
      const result=await Promise.allSettled([claim(x,5),claim(y,7)]);
      assert.equal(result.filter(r=>r.status==="fulfilled").length,1);
      assert.equal(result.find(r=>r.status==="rejected").reason instanceof CloudConflict,true);
      assert.equal([balance(a),balance(b)].filter(n=>n===1).length,1);
    }else{
      const write=db.write.bind(db);
      db.write=async(...args)=>{
        if(mode==="lost-response")await write(...args);
        throw new TypeError("network interrupted");
      };
      await assert.rejects(claim(x,5));
      assert.equal(balance(a),1);
      db.write=write;
      await x.compare(true);
      if(mode==="offline"){
        assert.equal(balance(a),1);
        await claim(x,5);
      }
      assert.equal(balance(a),5);
    }
    await x.compare(true);await y.compare(true);
    assert.equal(balance(a),balance(b));
    assert.equal(db.row.revision,2);
    await assert.rejects(claim(y,8),CloudConflict);
    assert.equal(db.row.revision,2);
  });
}
test("manual restore records the new baseline before another device saves",async()=>{
  const db=server(),one=storage("甲"),two=storage();
  db.account={id:"owner"};
  const a=cloudSync(db,one,saves),b=cloudSync(db,two,saves);
  await a.compare(true);await a.upload();await b.compare(true);
  one.setItem(account,JSON.stringify({inventory:[],cards:{4001:1},zeny:13}));
  await a.upload(true);
  two.setItem(account,JSON.stringify({inventory:[],cards:{},zeny:99}));
  await assert.rejects(b.upload(true),CloudConflict);
  await b.compare();b.restore();
  one.setItem(account,JSON.stringify({inventory:[],cards:{4001:1},zeny:14}));
  await a.upload(true);
  const c=cloudSync(db,two,saves);
  assert.equal((await c.compare(true)).restored,true);
  assert.equal(two.getItem(account),one.getItem(account));
  assert.equal(db.row.revision,3);
});
test("legacy saves retain inventory, equipment, cards, preferences and pending runs",async()=>{
  const db=server(),one=storage("舊角色");
  db.account={id:"owner"};
  const roster=JSON.parse(one.getItem(characters));roster[0].equipped.weapon="old";
  one.setItem(characters,JSON.stringify(roster));
  one.setItem(account,JSON.stringify({inventory:[{uid:"old",itemId:112,cards:[4001]}],cards:{4002:2},zeny:123,mvpPity:{1115:499}}));
  const before=saves.exportSoloSave(one);
  await db.write(JSON.parse(before),0);
  const a=cloudSync(db,one,saves);
  await a.compare(true);assert.ok(a.linked);assert.equal(await a.upload(true),false);
  assert.equal(saves.exportSoloSave(one),before);
  const different=storage("本機舊檔"),b=cloudSync(db,different,saves);
  const preserved=saves.exportSoloSave(different);
  await b.compare(true);assert.ok(!b.linked);
  assert.equal(saves.exportSoloSave(different),preserved);
  assert.equal(await b.upload(true),false);assert.equal(db.row.revision,1);
});
test("24 hours of auto-retry with expiring sessions coalesces concurrent refresh requests",async t=>{
  t.mock.timers.enable({apis:["Date"],now:1700000000000});
  const local=storage("甲"),sessions=storage(),db=server();
  let refreshes=0,requests=0;
  const client=cloudClient({url:"https://testproject.supabase.co",key:"sb_publishable_test"},sessions,async(url,opt)=>{
    const body=opt.body&&JSON.parse(opt.body);
    if(url.includes("/token?")){
      if(url.includes("refresh_token")){
        assert.equal(body.refresh_token,"r"+refreshes);refreshes++;
      }
      return Response.json({access_token:"a"+refreshes,refresh_token:"r"+refreshes,expires_in:3600,user:{id:"1",email:"qa@players.survivor.invalid"}});
    }
    assert.equal(opt.headers.Authorization,"Bearer a"+refreshes);
    if(opt.method==="GET")return Response.json(db.row?[db.row]:[]);
    requests++;
    const revision=Number(new URL(url).searchParams.get("revision")?.split(".")[1]??0);
    assert.ok(!Object.keys(body.payload.data).some(k=>k.startsWith("survivor-solo.run.")));
    const row=await db.write(body.payload,revision);
    return Response.json([{revision:row.revision,updated_at:row.updated_at}]);
  });
  await client.authenticate("tester","dummy-password",false);
  const sync=cloudSync(client,local,saves);
  await sync.compare(true);await sync.upload();
  for(let run=1;run<=432;run++){
    for(let time=10;time<=600;time+=10){
      local.setItem("survivor-solo.run.v1.hero",JSON.stringify({run,time}));
      if(time%180===0)assert.equal(await sync.upload(true),false);
    }
    local.removeItem("survivor-solo.run.v1.hero");
    t.mock.timers.tick(200000);
    local.setItem(account,JSON.stringify({inventory:[],cards:{},zeny:run}));
    sync.changed();
    const [written]=await Promise.all([sync.upload(true),client.token(),client.token()]);
    assert.ok(written);assert.equal(await sync.upload(true),false);
  }
  assert.equal(refreshes,24);assert.equal(requests,433);assert.equal(db.row.revision,433);
  assert.equal(JSON.parse(db.row.payload.data[account]).zeny,432);
});
test("first link requires a choice, restore all characters and settings, skip unchanged JSONB",async()=>{
  const db=server(),one=storage("甲"),two=storage("乙");
  const a=cloudSync(db,one,saves),b=cloudSync(db,two,saves);
  await a.compare();
  assert.equal(await a.upload(true),false);
  await a.upload();
  await b.compare();
  assert.equal(await b.upload(true),false);
  assert.match(two.getItem(characters),/乙/);
  b.restore();
  assert.equal(a.local().identity,b.local().identity);
  await b.compare();
  assert.ok(b.linked);
  assert.equal(await b.upload(true),false);
  assert.equal(db.row.revision,1);
});
test("concurrent creation and updates preserve the newest revision",async()=>{
  const db=server(),one=storage("甲"),two=storage("乙");
  const a=cloudSync(db,one,saves),b=cloudSync(db,two,saves);
  await Promise.all([a.compare(),b.compare()]);
  await a.upload();
  await assert.rejects(b.upload(),CloudConflict);
  await b.compare();
  b.restore();
  one.setItem(characters,storage("丙").getItem(characters));
  two.setItem(characters,storage("丁").getItem(characters));
  await a.upload(true);
  await assert.rejects(b.upload(true),CloudConflict);
  assert.ok(!b.linked);
  assert.equal(b.remote,undefined);
  assert.match(db.row.payload.data[characters],/丙/);
  assert.match(two.getItem(characters),/丁/);
});
test("bad data, offline writes and empty characters never replace progress",async()=>{
  const db=server(),one=storage("甲"),a=cloudSync(db,one,saves);
  await a.compare();
  await a.upload();
  one.removeItem(characters);
  await assert.rejects(a.upload(true),/沒有角色/);
  one.setItem(characters,storage("乙").getItem(characters));
  db.write=async()=>{throw TypeError("offline")};
  await assert.rejects(a.upload(true),/offline/);
  assert.match(db.row.payload.data[characters],/甲/);
  db.row.payload.data[characters]="[]";
  await assert.rejects(a.compare(),/沒有角色/);
  db.row.payload.data[characters]="[{}]";
  await assert.rejects(a.compare(),/角色資料/);
  assert.throws(()=>a.restore());
  assert.match(one.getItem(characters),/乙/);
});
test("another window invalidates pending cloud reads and writes even if they finish later",async()=>{
  const db=server(),local=storage("甲"),sync=cloudSync(db,local,saves);
  await sync.compare();
  await sync.upload();
  const read=sync.compare();
  sync.pause();
  await assert.rejects(read,CloudConflict);
  assert.equal(sync.remote,undefined);
  await sync.compare();
  local.setItem(characters,storage("乙").getItem(characters));
  const write=sync.upload(true);
  sync.pause();
  local.setItem(characters,storage("丙").getItem(characters));
  await assert.rejects(write,CloudConflict);
  assert.equal(sync.remote,undefined);
  assert.equal(sync.linked,false);
  await sync.compare();
  assert.equal(await sync.upload(true),false);
  assert.match(db.row.payload.data[characters],/乙/);
  assert.match(local.getItem(characters),/丙/);
});
test("quota error rolls back the original save",async()=>{
  const db=server(),one=storage("甲"),two=storage("乙");
  const a=cloudSync(db,one,saves),b=cloudSync(db,two,saves);
  await a.compare();
  await a.upload();
  await b.compare();
  const put=two.setItem,before=b.local().identity;
  two.setItem=(k,v)=>{if(k===account){two.setItem=put;throw Error("quota")}put(k,v)};
  assert.throws(()=>b.restore(),/quota/);
  assert.equal(b.local().identity,before);
  assert.ok(!b.linked);
});
test("invite-only registration, session refresh, stale PATCH, credential exclusion and logout",async()=>{
  const store=storage("甲"),config={url:"https://testproject.supabase.co",key:"sb_publishable_TEST"};
  const auth={user:{id:"id",email:"test@players.survivor.invalid"},access_token:"tokenA",refresh_token:"tokenB",expires_in:1};
  const calls=[],responses=[auth,{...auth,access_token:"tokenC",expires_in:3600},[],[],null];
  const client=cloudClient(config,store,async(url,opts)=>{
    calls.push({url,...opts});
    return Response.json(responses.shift());
  });
  for(const name of ["a","name@email.com","abc def","a".repeat(25)])
    await assert.rejects(client.authenticate(name,"dummy-password",true),/帳號/);
  await assert.rejects(client.authenticate("Test","short",true),/密碼/);
  assert.equal(calls.length,0);
  await assert.rejects(client.authenticate("TeSt","dummy-password",true),/邀請碼/);
  await client.authenticate("TeSt","dummy-password",false);
  assert.equal(client.account.username,"test");
  assert.equal(JSON.parse(calls[0].body).email,auth.user.email);
  assert.equal(await client.read(),null);
  assert.match(calls[1].url,/grant_type=refresh_token/);
  assert.equal(calls[2].headers.Authorization,"Bearer tokenC");
  const text=saves.exportSoloSave(store);
  assert.doesNotMatch(text,/dummy-password|tokenB|tokenC|survivor.invalid/);
  const slot=JSON.parse(text);
  slot.data["survivor-solo.run.v1.local"]="private-run";
  slot.data[account]=JSON.stringify({inventory:[{name:"測".repeat(90000)}]});
  await assert.rejects(client.write(slot,4),CloudConflict);
  assert.doesNotMatch(calls[3].body,/private-run|survivor-solo.run/);
  assert.equal(JSON.parse(calls[3].body).payload.data[account],slot.data[account]);
  const peak=JSON.parse(store.getItem("survivor-cloud.peak-bytes.v1"));
  assert.equal(peak.bytes,Buffer.byteLength(calls[3].body));
  assert.ok(peak.inventory>=270000);
  assert.doesNotMatch(JSON.stringify(peak),/測|token|private-run/);
  assert.equal(calls[3].method,"PATCH");
  assert.match(calls[3].url,/user_id=eq.id&revision=eq.4/);
  await client.logout();
  assert.equal(cloudClient(config,store).account,null);
  assert.throws(()=>cloudClient({...config,key:"sb_secret_example"},store));
});

test("persistent sessions rotate once across tabs and logout survives an old tab",async()=>{
  const device=storage("甲"),legacy=storage(),oldTab=storage();
  const config={url:"https://qa.supabase.co",key:"sb_publishable_qa"};
  const key="survivor-cloud.session.qa.supabase.co";
  const original=JSON.stringify({id:"qa",email:"qa@players.survivor.invalid",access:"old",refresh:"rotate",expires:1});
  legacy.setItem(key,original);oldTab.setItem(key,original);
  let refresh=0,queue=Promise.resolve(),invalidated=0;
  const locks={request:(key,fn)=>queue=queue.then(fn)};
  const request=async(url,opts)=>{
    if(url.includes("/logout"))return new Response(null,{status:204});
    refresh++;
    assert.equal(JSON.parse(opts.body).refresh_token,"rotate");
    return Response.json({user:{id:"qa",email:"qa@players.survivor.invalid"},access_token:"next-access",refresh_token:"next-refresh",expires_in:3600});
  };
  const first=cloudClient(config,device,request,{legacy,locks});
  assert.equal(legacy.getItem(key),null);
  const second=cloudClient(config,device,request,{locks,onInvalidated:()=>invalidated++});
  assert.deepEqual(await Promise.all([first.token(),second.token()]),["next-access","next-access"]);
  assert.equal(refresh,1);
  assert.doesNotMatch(saves.exportSoloSave(device),/next-access|next-refresh/);
  await first.logout();
  await assert.rejects(second.token(),/登入/);
  assert.equal(invalidated,1);
  assert.equal(cloudClient(config,device,request,{legacy:oldTab}).account,null);
  assert.equal(oldTab.getItem(key),null);
});
test("transient network errors retain the login, revoked refresh tokens remove it",async()=>{
  const device=storage(),config={url:"https://qa.supabase.co",key:"sb_publishable_qa"};
  let status=503,error_code;
  const request=async url=>url.includes("password")?Response.json({user:{id:"qa",email:"qa@players.survivor.invalid"},access_token:"one",refresh_token:"two",expires_in:1}):Response.json({error_code},{status});
  const client=cloudClient(config,device,request);
  await client.authenticate("tester","test-password",false);
  await assert.rejects(client.token());
  const restart=cloudClient(config,device,request);
  assert.equal(restart.account.id,"qa");
  for(status of [400,401,403,429,502]){
    await assert.rejects(restart.token());
    assert.equal(restart.account.id,"qa");
  }
  status=400;error_code="refresh_token_not_found";
  await assert.rejects(restart.token(),/失效/);
  assert.equal(cloudClient(config,device,request).account,null);
});
test("a different account in another tab cannot receive the original player's upload",async()=>{
  const device=storage(),config={url:"https://qa.supabase.co",key:"sb_publishable_qa"};
  const request=async(url,opts)=>{
    assert.ok(url.includes("password"));
    const {email}=JSON.parse(opts.body);
    return Response.json({user:{id:email,email},access_token:"one",refresh_token:"two",expires_in:3600});
  };
  const first=cloudClient(config,device,request);
  await first.authenticate("test1","test-password",false);
  const second=cloudClient(config,device,request);
  await second.authenticate("test2","test-password",false);
  await assert.rejects(first.write({},1),/登入/);
  assert.equal(first.account,null);
  assert.equal(cloudClient(config,device,request).account.username,"test2");
});
test("party launch requires exactly the accepted players",()=>{
  const roster=new Set([1,2]);
  const list=(...ids)=>ids.map(mid=>({mid}));
  assert.ok(matchesRoster(roster,list(1,2)));
  for(const party of [list(1),list(1,1),list(1,3),list(1,2,3),null])assert.ok(!matchesRoster(roster,party));
});

test("mail uses the synchronized revision, rejects races and only installs the server result",async()=>{
  for(const mode of ["ok","blocked","changed","stale"]){
    const db=server(),local=storage("甲"),sync=cloudSync(db,local,saves);
    db.account={id:"owner"};
    await sync.compare();await sync.upload();
    let called=0;
    db.claim=async(id,rev)=>{
      called++;assert.equal(id,"pending");assert.equal(rev,1);
      if(mode==="stale")throw new CloudConflict();
      if(mode==="changed")local.setItem(account,JSON.stringify({inventory:[],cards:{},zeny:40}));
      const payload=structuredClone(db.row.payload);
      payload.data[account]=JSON.stringify({inventory:[{itemId:400980,uid:"a",equipmentGrade:"A",refine:0}],cards:{},zeny:12});
      return db.write(payload,rev);
    };
    const result=sync.claimMail("pending",()=>mode!=="blocked");
    if(mode==="ok"){
      await result;
      assert.equal(sync.remote.revision,2);
      assert.equal(JSON.parse(local.getItem(account)).inventory[0].equipmentGrade,"A");
    }else{
      await assert.rejects(result);
      assert.equal(JSON.parse(local.getItem(account)).inventory.length,0);
      if(mode==="changed")assert.equal(JSON.parse(local.getItem(account)).zeny,40);
    }
    assert.equal(called,mode==="blocked"?0:1);
  }
});

test("manual restore and accessory refunds admit only an exact replay against the same account and revision",async t=>{
  const api={...saves,repairSave(w){
    const item=w.inventory.find(i=>i.itemId===490097&&i.cards[0]===300223);
    if(!item)return false;
    item.cards[0]=null;
    w.cards[300223]=(w.cards[300223]??0)+1;
    return true;
  }};
  for(const mode of ["exact","newer","other account","more zeny","another hero","missing item","wrong count","late edit","lost race","first login","changed server data","quota"])await t.test(mode,async()=>{
    const db=server(),src=storage("甲"),dst=storage("乙");
    db.account={id:"qa"};
    const wallet={inventory:[{uid:"a",itemId:490097,cards:[300223],refine:12}],cards:{300223:2},zeny:321};
    src.setItem(account,JSON.stringify(wallet));
    const a=cloudSync(db,src,api);
    await a.compare();await a.upload();
    const b=cloudSync(db,dst,api);
    await b.compare();b.restore();
    const fixed=JSON.parse(dst.getItem(account));
    api.repairSave(fixed);
    if(mode==="more zeny")fixed.zeny++;
    if(mode==="missing item")fixed.inventory=[];
    if(mode==="wrong count")fixed.cards[300223]++;
    if(mode==="another hero")dst.setItem(characters,dst.getItem(characters).replace("甲","乙"));
    dst.setItem(account,JSON.stringify(fixed));
    if(mode==="other account")db.account={id:"other"};
    if(mode==="first login")dst.removeItem("survivor-cloud.anchor.v1");
    if(mode==="newer")db.row.revision++;
    if(mode==="changed server data")db.row.payload.data[account]=JSON.stringify({...wallet,zeny:999});
    if(mode==="quota")dst.setItem=()=>{throw Error("quota")};
    const next=cloudSync(db,dst,api);
    await next.compare(true);
    if(mode==="lost race")db.row.revision++;
    if(mode==="late edit")dst.setItem(account,JSON.stringify({...fixed,zeny:700}));
    const before=structuredClone(db.row),local=saves.exportSoloSave(dst);
    if(mode==="exact"||mode==="quota"){
      assert.equal(next.linked,true);
      assert.equal(await next.upload(true),true);
      assert.deepEqual(JSON.parse(db.row.payload.data[account]),fixed);
      assert.equal(await next.upload(true),false);
      assert.equal(db.row.revision,2);
    }else{
      if(["late edit","lost race"].includes(mode))await assert.rejects(next.upload(true),CloudConflict);
      else assert.equal(await next.upload(true),false);
      assert.equal(next.linked,false);
      assert.deepEqual(db.row,before);
    }
    assert.equal(saves.exportSoloSave(dst),local);
  });
});

test("a matching replay still cannot lose value, cards, an item or a character",async t=>{
  for(const mode of ["cash","card","item","hero","settings","other device","valid"])await t.test(mode,async()=>{
    const db=server(),src=storage("甲"),dst=storage("乙");
    db.account={id:"qa"};
    const api={...saves,repairSave(w,r){
      w.zeny+=w.kafra-100000000;
      delete w.kafra;
      w.zenyTokens=1;
      w.cards[4001]=1;
      w.inventory[0].cards=[];
      delete r[0].equipped.acc1;
      if(mode==="cash")w.zeny--;
      if(mode==="card")w.cards[4001]++;
      if(mode==="item")w.inventory.pop();
      if(mode==="hero")r[0].id="other";
      return true;
    }};
    src.setItem(account,JSON.stringify({inventory:[{uid:"a",itemId:490097,cards:[4001]}],cards:{},zeny:1000000000,kafra:1}));
    const roster=JSON.parse(src.getItem(characters));
    roster[0].equipped.acc1="lost";
    src.setItem(characters,JSON.stringify(roster));
    const a=cloudSync(db,src,api),b=cloudSync(db,dst,api);
    await a.compare();await a.upload();await b.compare();b.restore();
    const w=JSON.parse(dst.getItem(account)),r=JSON.parse(dst.getItem(characters));
    api.repairSave(w,r);
    dst.setItem(account,JSON.stringify(w));dst.setItem(characters,JSON.stringify(r));
    if(mode==="settings")dst.setItem("survivor-solo.automation.v1",'{"retry":false}');
    if(mode==="other device"){
      src.setItem(account,JSON.stringify({...w,zeny:99}));
      await a.upload(true);
    }
    const remote=structuredClone(db.row),local=saves.exportSoloSave(dst),next=cloudSync(db,dst,api);
    await next.compare(true);
    assert.equal(next.linked,mode==="valid");
    assert.equal(await next.upload(true),mode==="valid");
    if(mode!=="valid")assert.deepEqual(db.row,remote);
    else assert.equal(db.row.revision,2);
    assert.equal(saves.exportSoloSave(dst),local);
  });
});

import {capsuleReturnWrongCards} from "./survivor-capsule.mjs";
test("legacy universal accessories refund once without repeated automatic cloud restore",async()=>{
 const db=server(),src=storage("甲"),dst=storage();
 db.account={id:"qa"};
 const api={...saves,repairSave:capsuleReturnWrongCards};
 const original={inventory:[{uid:"a",itemId:490704,refine:12,cards:[300467]},{uid:"b",itemId:491101,cards:[300467]}],cards:{300467:2},zeny:42};
 src.setItem(account,JSON.stringify(original));
 const first=cloudSync(db,src,api);
 await first.compare(true);await first.upload();
 assert.ok((await cloudSync(db,dst,api).compare(true)).restored);
 for(let login=0;login<10;login++){
   const w=JSON.parse(dst.getItem(account)),roster=JSON.parse(dst.getItem(characters));
   assert.equal(api.repairSave(w,roster),login===0);
   assert.equal(w.cards[300467],3);assert.equal(w.inventory[0].cards[0],null);
   assert.equal(w.inventory[1].cards[0],300467);
   dst.setItem(account,JSON.stringify(w));
   const next=cloudSync(db,dst,api);
   assert.ok(!(await next.compare(true)).restored);
   assert.ok(next.linked);
   if(login>=2)await next.upload(true);
 }
 assert.equal(db.row.revision,2);
 assert.equal(JSON.parse(db.row.payload.data[account]).cards[300467],3);
});

test("choose local progress with an older incompatible card, then reconnect without restoring stale cloud data",async()=>{
 const db=server(),source=storage("雲端"),local=storage("本機");
 db.account={id:"qa"};
 const api={...saves,repairSave:capsuleReturnWrongCards};
 const previous=cloudSync(db,source,api);
 await previous.compare();await previous.upload();
 const w={inventory:[{uid:"one",itemId:490704,cards:[300467],refine:10}],cards:{300467:1},zeny:100};
 local.setItem(account,JSON.stringify(w));
 const choice=cloudSync(db,local,api);
 await choice.compare();
 assert.equal(choice.linked,false);
 assert.equal(db.row.revision,1);
 assert.ok(await choice.upload());
 for(let i=0;i<10;i++){
   const wallet=JSON.parse(local.getItem(account));
   if(api.repairSave(wallet,JSON.parse(local.getItem(characters))))local.setItem(account,JSON.stringify(wallet));
   const session=cloudSync(db,local,api),row=await session.compare(true);
   assert.ok(!row.restored);assert.ok(session.linked);
   if(session.local().identity!==row.identity)await session.upload(true);
   assert.equal(db.row.revision,3);
   assert.equal(JSON.parse(local.getItem(characters))[0].name,"本機");
   assert.equal(JSON.parse(db.row.payload.data[account]).cards[300467],2);
 }
});
test("continuous town edits save the latest revision at bounded intervals",t=>{
  t.mock.timers.enable({apis:["setTimeout"]});
  const saved=[];
  let revision=0,battle=false;
  const schedule=backupSchedule(()=>saved.push(revision),()=>false,globalThis,()=>battle);
  for(let i=0;i<60;i++){
    revision++;
    schedule.changed(account);
    t.mock.timers.tick(1000);
  }
  assert.deepEqual(saved,[12,24,36,48,60]);
  schedule.changed(account);
  battle=true;
  t.mock.timers.tick(15000);
  assert.equal(saved.length,5);
  revision++;
  schedule.now();
  assert.equal(saved.at(-1),61);
});

test("town and inbox share one transport, require both joins and retry together",async t=>{
  t.mock.timers.enable({apis:["setTimeout","setInterval","Date"],now:1700000000000});
  const sockets=[],states=[],publicData=[],privateData=[],user="a".repeat(36);
  const original=globalThis.WebSocket;
  t.after(()=>{globalThis.WebSocket=original});
  globalThis.WebSocket=class {
    constructor(){this.readyState=1;this.sent=[];sockets.push(this)}
    send(json){this.sent.push(JSON.parse(json))}
    reply(topic,event,payload){this.onmessage({data:JSON.stringify({topic,event,payload})})}
    close(){this.readyState=3;this.onclose()}
  };
  const room=connectRoom({url:"https://example.invalid",key:"test"},async()=>"token",
    PLAZA,m=>publicData.push(m),state=>states.push(state),{user,receive:m=>privateData.push(m)});
  await Promise.resolve();
  assert.equal(sockets.length,1);
  const ws=sockets[0];
  ws.onopen();
  const topics=["realtime:survivor:"+PLAZA,"realtime:survivor-inbox:"+user];
  assert.deepEqual(ws.sent.map(m=>m.topic),topics);
  assert.ok(ws.sent.every(m=>m.event==="phx_join"&&m.payload.config.private));
  for(let i=0;i<2;i++)ws.reply(topics[0],"phx_reply",{status:"ok"});
  assert.equal(room.send("early"),false);
  ws.reply(topics[1],"phx_reply",{status:"ok"});
  assert.deepEqual(states,[true]);
  for(const topic of [...topics,"unknown"])ws.reply(topic,"broadcast",{event:"play",payload:topic});
  assert.deepEqual(publicData,[topics[0]]);
  assert.deepEqual(privateData,[topics[1]]);
  for(let i=0;i<24;i++){
    ws.reply("phoenix","phx_reply",{status:"ok"});
    t.mock.timers.tick(10000);
  }
  await Promise.resolve();
  assert.deepEqual(ws.sent.filter(m=>m.event==="access_token").map(m=>m.topic),topics);
  // Background timers can resume a minute late before a queued reply arrives.
  for(let i=0;i<3;i++){
    t.mock.timers.setTime(Date.now()+60000);
    t.mock.timers.tick(0);
    assert.equal(ws.readyState,1);
    assert.equal(ws.sent.at(-1).event,"heartbeat");
    ws.reply("phoenix","phx_reply",{status:"ok"});
  }
  assert.equal(sockets.length,1);
  ws.reply(topics[1],"phx_error",{});
  assert.deepEqual(states,[true,false]);
  t.mock.timers.tick(2000);
  await Promise.resolve();
  assert.equal(sockets.length,2);
  sockets[1].close();
  t.mock.timers.tick(2500);
  await Promise.resolve();
  assert.equal(sockets.length,2);
  room.close();
  t.mock.timers.tick(60000);
  await Promise.resolve();
  assert.equal(sockets.length,2);
});

test("renewal keeps a running session through an outage and restores its cookie in place",async()=>{
  const device=storage(),config={url:"https://qa.supabase.co",key:"sb_publishable_qa"};
  let invalid=0,refresh=0;
  const client=cloudClient(config,device,async url=>{
    if(url.includes("refresh_token"))refresh++;
    return Response.json({user:{id:"qa",email:"qa@players.survivor.invalid"},access_token:"jwt"+refresh,refresh_token:"r"+refresh,expires_in:3600});
  },{onInvalidated:()=>invalid++});
  await client.authenticate("tester","test-password",false);
  const values=new Map([["run","round-582"],["offline",{start:123,token:"once"}]]);
  for(const [key,n] of values)device.setItem(key,JSON.stringify(n));
  const paths=[],events=[];
  let timer,ms;
  const clock={clearTimeout(){timer=null},setTimeout(fn,time){timer=fn;ms=time;return 1}};
  const queue=[new TypeError("offline"),new DOMException("timeout","TimeoutError"),
    new Response("",{status:503}),new Response("",{status:429}),new Response("not json"),
    new Response(null,{status:401}),Response.json({reason:"cookie"},{status:401}),
    Response.json({reason:"access"},{status:401}),Response.json({user:"qa",admin:true,expires:Date.now()+30*86400000}),
    Response.json({reason:"cookie"},{status:401}),Response.json({reason:"revoked"},{status:401})];
  const h=sessionHeartbeat(client,{clock,waiting:()=>events.push("wait"),connected:(a,r)=>events.push([a,r]),
    request:async(path,opts)=>{
      paths.push(path);
      assert.equal(opts.headers.Authorization,path==="/gate/status"?undefined:"Bearer jwt"+refresh);
      const response=queue.shift();
      if(response instanceof Error)throw response;
      return response;
    }});
  for(const delay of [2,4,8,16,30,30]){
    const go=timer??h.renew;
    await Promise.all([go(),h.renew()]);
    assert.equal(ms,delay*1000);assert.equal(client.account.id,"qa");assert.equal(invalid,0);
  }
  assert.equal(paths.length,6);
  await timer();
  assert.deepEqual(paths.slice(-3),["/gate/status","/gate/session","/gate/session"]);
  assert.equal(ms,2_000_000_000);assert.equal(refresh,1);assert.deepEqual(events.at(-1),[true,true]);
  for(const [key,n] of values)assert.equal(device.getItem(key),JSON.stringify(n));
  await timer();
  for(let i=0;i<720;i++)await h.wake();
  assert.equal(paths.length,9,"idle session must not poll");
  await h.renew();assert.equal(invalid,1);assert.equal(client.account,null);assert.equal(timer,null);
});
test("stopping renewal ignores late responses and schedules no more requests",async()=>{
  let finish;
  const client={account:{id:"a"},token:async()=>"access",revoke:()=>assert.fail()};
  const h=sessionHeartbeat(client,{clock:{clearTimeout(){},setTimeout:()=>assert.fail()},
    connected:()=>assert.fail(),waiting:()=>assert.fail(),
    request:()=>new Promise(resolve=>finish=resolve)});
  const done=h.renew();await Promise.resolve();h.stop();
  finish(Response.json({reason:"revoked"},{status:401}));await done;
});

test("Cloudflare status skips Auth until the last day and renews once without navigation",async()=>{
  const calls=[];
  let remaining=30*86400000,tokenCalls=0,timer;
  const client={account:{id:"qa"},token:async()=>{tokenCalls++;return "jwt"}};
  const h=sessionHeartbeat(client,{
    clock:{clearTimeout(){timer=null},setTimeout(fn,delay){timer={fn,delay};return 1}},
    waiting:()=>assert.fail(),connected:()=>{},
    request:async (path,{headers})=>{
      calls.push(path);
      if(path==="/gate/status")assert.equal(headers.Authorization,undefined);
      else{
        assert.equal(headers.Authorization,"Bearer jwt");
        remaining=30*86400000;
      }
      return Response.json({user:"qa",expires:Date.now()+remaining});
    }
  });
  await h.renew();
  assert.equal(tokenCalls,0);
  assert.ok(timer.delay>0&&timer.delay<2147483647);
  remaining=3600000;
  await h.renew();
  assert.equal(tokenCalls,1);
  assert.deepEqual(calls,["/gate/status","/gate/status","/gate/renew"]);
  h.stop();
  assert.equal(timer,null);
});

test("replay a 16-write minute with passive town checks and a final change",t=>{
  t.mock.timers.enable({apis:["setTimeout","Date"],now:1700000000000});
  const times=[1,15,16,16,16,17,17,17,17,18,18,18,19,20,20,22];
  for(const big of [false,true]){
    let value=0,prev=0;
    const saved=[];
    const s=backupSchedule(()=>saved.push(value),()=>false,globalThis,()=>false,()=>big);
    for(const sec of times){
      t.mock.timers.tick((sec-prev)*1000);
      prev=sec;
      value++;
      s.changed(account);
      s.check();
    }
    t.mock.timers.tick(24000);
    assert.deepEqual(saved,[1,16]);
    s.changed(account);
    value++;
    s.exit();
    t.mock.timers.tick(24000);
    assert.deepEqual(saved,[1,16,17]);
  }
});

test("large saves have a bounded deadline and the latest state survives cooldown",t=>{
  t.mock.timers.enable({apis:["setTimeout","Date"],now:1700000000000});
  let value=0;
  const saved=[];
  const s=backupSchedule(()=>saved.push(value),()=>false,globalThis,()=>false,()=>true);
  for(let i=0;i<60;i++){
    value++;
    s.changed(account);
    t.mock.timers.tick(1000);
  }
  assert.deepEqual(saved,[24,48]);
  t.mock.timers.tick(8000);
  assert.deepEqual(saved,[24,48,60]);
  value++;
  s.changed(account);
  s.now();
  assert.equal(saved.at(-1),61);
});

import {mountParty} from "./survivor-party.mjs";
test("quick returns reuse a joined socket only for the same account, with no stale retry",async t=>{
  t.mock.timers.enable({apis:["setTimeout","setInterval","Date"],now:1700000000000});
  const sockets=[],events={},elements=new Map();
  function replace(key,value){
    const old=Object.getOwnPropertyDescriptor(globalThis,key);
    globalThis[key]=value;
    t.after(()=>{if(old)Object.defineProperty(globalThis,key,old);else delete globalThis[key]});
  }
  replace("window",{addEventListener:(key,fn)=>events[key]=fn});
  replace("document",{getElementById(id){
    if(!elements.has(id))elements.set(id,{dataset:{},close(){},replaceChildren(){}});
    return elements.get(id);
  }});
  replace("WebSocket",class {
    constructor(){this.readyState=1;this.sent=[];sockets.push(this)}
    send(json){this.sent.push(JSON.parse(json))}
    close(){if(this.readyState!==3){this.readyState=3;this.onclose()}}
    join(){
      this.onopen();
      for(const {topic} of [...this.sent])
        this.onmessage({data:JSON.stringify({topic,event:"phx_reply",payload:{status:"ok"}})});
    }
  });
  const client={account:{id:"a".repeat(36)},token:async()=>"token"};
  const party=mountParty({url:"https://example.invalid",key:"test"},{client,sync:{linked:true}},{look:()=>({})});
  const enter=()=>party.town({clearOthers(){}},{id:1,name:"test"});
  enter();
  await Promise.resolve();
  const first=sockets[0];
  first.join();
  for(let i=0;i<3;i++){
    party.exit();
    assert.equal(first.sent.at(-1).payload.payload.type,"leave");
    t.mock.timers.tick(2000);
    enter();
    assert.equal(first.sent.at(-1).payload.payload.type,"hello");
  }
  assert.equal(sockets.length,1);
  party.exit();
  first.close();
  t.mock.timers.tick(65000);
  await Promise.resolve();
  assert.equal(sockets.length,1);
  enter();
  await Promise.resolve();
  sockets[1].join();
  party.exit();
  client.account={id:"b".repeat(36)};
  enter();
  await Promise.resolve();
  assert.equal(sockets[1].readyState,3);
  sockets[2].join();
  party.exit();
  for(let i=0;i<6;i++){
    sockets[2].onmessage({data:JSON.stringify({topic:"phoenix"})});
    t.mock.timers.tick(10000);
  }
  assert.equal(sockets[2].readyState,3);
  enter();
  await Promise.resolve();
  sockets[3].join();
  events.pagehide({});
  assert.equal(sockets[3].readyState,3);
  t.mock.timers.tick(5000);
  await Promise.resolve();
  assert.equal(sockets.length,4);
  events.pageshow();
  await Promise.resolve();
  assert.equal(sockets.length,5);
  events.pagehide();
});

test("silent socket reconnects after the grace probe",async t=>{
  t.mock.timers.enable({apis:["setTimeout","setInterval","Date"],now:1700000000000});
  const sockets=[],states=[],original=globalThis.WebSocket;
  t.after(()=>{globalThis.WebSocket=original});
  globalThis.WebSocket=class{
    constructor(){this.readyState=1;sockets.push(this)}
    send(){}
    close(){this.readyState=3;this.onclose()}
  };
  const room=connectRoom({url:"https://example.invalid",key:"test"},async()=>"token",
    PLAZA,()=>{},v=>states.push(v));
  await Promise.resolve();
  sockets[0].onopen();
  sockets[0].onmessage({data:JSON.stringify({topic:"realtime:survivor:"+PLAZA,event:"phx_reply",payload:{status:"ok"}})});
  for(let i=0;i<5;i++)t.mock.timers.tick(10000);
  assert.deepEqual(states,[true,false]);
  t.mock.timers.tick(2000);
  await Promise.resolve();
  assert.equal(sockets.length,2);
  room.close();
});

test("offline pet gain survives interrupted character save, partial claims and retries",async()=>{
  const {readFileSync}=await import("node:fs");
  const {runInNewContext}=await import("node:vm");
  const {petOfflineCredit,petRoster}=await import("./survivor-pets.mjs");
  const code=readFileSync(new URL("./survivor-offline.js",import.meta.url),"utf8");
  const source=code.slice(code.indexOf("function survivorOfflineRoster("),code.indexOf("function survivorResumeOffline("));
  let wallet=JSON.stringify({inventory:[],offline:{start:1,token:"first",template:{id:1,job:"a",battlePet:"poring",time:14.9,speed:3}}});
  let roster=JSON.stringify([{id:1,job:"a",pet:"other"}]);
  const owned={poring:{intimacy:250},other:{intimacy:800}};
  const Pt=()=>JSON.parse(wallet),Ln=()=>({pets:petRoster(owned,Pt())});
  const env={performance:{now:()=>0},localStorage:{length:0},xa:k=>k,Ir:1,Cw:2,Pt,Ln,petOfflineCredit,O_:5,fb:1000,
    ds:{getItem:k=>k===1?wallet:roster},BI:x=>x,Tn:()=>JSON.parse(roster),sd:()=>{throw Error("interrupted")},
    survivorOfflineSave:w=>{wallet=JSON.stringify(w)},survivorOfflineCloud:()=>null,survivorTakeMeal:()=>false,
    capsuleConsume:wallet=>({used:{},wallet}),survivorOfflineRun:()=>({}),Rw:c=>c.inventory.push({id:1}),
    survivorOfflineLock:fn=>fn(),survivorOfflineCount:s=>({count:s.remaining||3})};
  runInNewContext(source,env);
  const draft=env.survivorOfflineDraft("first");
  draft.free=1;
  await assert.rejects(env.survivorClaimOffline("first",()=>{},10,draft),/interrupted/);
  assert.equal(Pt().offline.remaining,2);
  assert.equal(Ln().pets.poring.intimacy,252);
  env.sd=r=>{roster=JSON.stringify(r)};
  env.survivorOfflineProgress(Pt().offline);
  env.survivorOfflineProgress(Pt().offline);
  await assert.rejects(env.survivorClaimOffline("first",()=>{}));
  assert.equal(Ln().pets.poring.intimacy,252);
  const next=Pt();
  Object.assign(next.offline,{start:2,token:"next"});
  wallet=JSON.stringify(next);
  const result=await env.survivorClaimOffline("next",()=>{});
  assert.equal(result.bond.gain,4);
  assert.equal(Ln().pets.poring.intimacy,256);
  assert.equal(Ln().pets.other.intimacy,800);
});

test("large offline loot is settled in one cloud write when local capacity permits",async()=>{
  const {readFileSync}=await import("node:fs");
  const {runInNewContext}=await import("node:vm");
  const code=readFileSync(new URL("./survivor-offline.js",import.meta.url),"utf8");
  const item={name:"影子".repeat(50),id:1,desc:'"甲"'};
  const source=code.slice(code.indexOf("function survivorOfflineDraft("),code.indexOf("function survivorDeferOffline("));
  const wallet=JSON.stringify({inventory:[],offline:{start:1,token:"a",template:{id:1,job:"a",battlePet:"poring",time:60,speed:3}}});
  const rolls=[];
  const env={Blob,performance:{now:()=>0},localStorage:{length:0},xa:k=>k,Ir:1,Cw:2,
    ds:{getItem:k=>k===1?wallet:JSON.stringify([{id:1,job:"a"}])},BI:x=>x,
    survivorOfflineCloud:()=>true,survivorTakeMeal:()=>false,capsuleConsume:()=>({used:{}}),
    survivorOfflineRandom:(s,i)=>rolls.push(i),survivorOfflineRun:()=>({}),
    Rw:(c,result)=>{assert.equal(result.completedAt,1+(rolls.at(-1)+1)*20000);for(let i=0;i<50;i++)c.inventory.push(item)}};
  runInNewContext(source,env);
  let writes=0;
  const cloud={flushOffline:async()=>{},render(){},sync:{async settleOffline(token,account){
    writes++;
    assert.equal(token,"a");
    assert.equal(account.inventory.length,312*50);
    assert.ok(Buffer.byteLength(JSON.stringify(JSON.stringify(account)))>5000000);
    assert.equal(account.offline.remaining,0);
  }}};
  Object.assign(env,{survivorOfflineCloud:()=>cloud,survivorOfflineLock:fn=>fn(),
    survivorOfflineCount:()=>({count:312}),survivorOfflineRoster:()=>[{}],bankSurplusZeny:()=>{}});
  const {petOfflineCredit}=await import("./survivor-pets.mjs");
  Object.assign(env,{petOfflineCredit,Ln:()=>({pets:{poring:{intimacy:250}}}),O_:5,fb:1000});
  const preview=env.survivorOfflineDraft("a");
  await env.survivorAdvanceOffline(preview,200,()=>{});
  assert.equal(writes,0);
  assert.equal(preview.wallet.capsuleState?.pet?.offlineIntimacy,undefined);
  const result=await env.survivorClaimOffline("a",()=>{},10,preview);
  assert.equal(result.bond.gain,750);
  assert.equal(preview.wallet.capsuleState.pet.offlineIntimacy.poring,1000);
  assert.equal(result.count,312);
  assert.equal(writes,1);
  assert.deepEqual(rolls,Array.from({length:312},(_,i)=>i));
  const limited=env.survivorOfflineDraft("a");
  limited.free=1;
  await env.survivorAdvanceOffline(limited,312,()=>{});
  assert.equal(limited.total.count,1);
});

test("passive tab recheck reads only revision metadata after a confirmed save and never restores a mismatch",async()=>{
  const db=server(),one=storage("甲"),reads=[];
  db.account={id:"A"};
  db.read=async(light=false)=>{
    reads.push(light);
    return light&&db.row?{revision:db.row.revision,updated_at:db.row.updated_at}:db.row;
  };
  const writer=cloudSync(db,one,saves),other=cloudSync(db,one,saves);
  await writer.compare(true);
  await writer.upload();
  const row=await other.compare(false,()=>false,true);
  assert.equal(row.revision,1);
  assert.equal(other.linked,true);
  assert.equal(reads.at(-1),true);
  const before=one.getItem(account);
  const updated=structuredClone(db.row.payload);
  updated.data[account]=JSON.stringify({inventory:[],cards:{},zeny:333});
  await db.write(updated,1);
  const newer=await other.compare(false,()=>false,true);
  assert.deepEqual(reads.slice(-2),[true,false]);
  assert.equal(newer.revision,2);
  assert.equal(other.linked,false);
  assert.equal(one.getItem(account),before);
  await other.compare();
  assert.equal(reads.at(-1),false);
  db.account={id:"B"};
  await other.compare(false,()=>false,true);
  assert.equal(reads.at(-1),false);
  assert.equal(db.row.revision,2);
});

test("identical pending lookups share a read, never a mutation or a stale result",async()=>{
  const one=storage("甲"),seen=[];
  one.setItem("survivor-cloud.session.qa.supabase.co",JSON.stringify({
    id:"A",login:"session",access:"a",refresh:"r",email:"a@example.invalid",expires:Date.now()+200000
  }));
  let blocked;
  const client=cloudClient({url:"https://qa.supabase.co",key:"sb_publishable_test"},one,async(url,init)=>{
    seen.push(new URL(url).pathname);
    const index=seen.length;
    if(blocked&&url.includes("survivor_mail?"))await blocked;
    return Response.json([{index}]);
  });
  const rows=await Promise.all([...Array.from({length:8},()=>client.mail("hero")),client.mail("alt"),
                               client.towerBoard("tower"),client.towerBoard("tower")]);
  assert.equal(seen.length,3);
  rows[0][0].index=42;
  assert.equal(rows[1][0].index,1);
  await client.mail("hero");
  assert.equal(seen.length,4);
  let release;
  blocked=new Promise(r=>{release=r});
  const old=client.mail("hero");
  await new Promise(r=>setImmediate(r));
  await Promise.all([client.claim("letter-a",2),client.claim("letter-b",2)]);
  assert.equal(seen.filter(x=>x.endsWith("claim_mail")).length,2);
  const fresh=client.mail("hero");
  release();
  assert.notEqual((await old)[0].index,(await fresh)[0].index);
});

test("a burst of town joins shares one reply, outfit changes coalesce and departure cancels stale broadcasts",async t=>{
  t.mock.timers.enable({apis:["setTimeout","setInterval","Date"],now:1700000000000});
  const elements=new Map(),sockets=[];
  for(const [key,value] of Object.entries({
    window:{addEventListener(){}},Option:class {constructor(name,id){this.value=id}},
    document:{getElementById(id){
      if(!elements.has(id))elements.set(id,{dataset:{},close(){},replaceChildren(){}});
      return elements.get(id);
    }},
    WebSocket:class {
      constructor(){this.readyState=1;this.sent=[];sockets.push(this)}
      send(s){this.sent.push(JSON.parse(s))}
      close(){this.readyState=3}
    }
  })){
    const prev=Object.getOwnPropertyDescriptor(globalThis,key);
    Object.defineProperty(globalThis,key,{value,configurable:true});
    t.after(()=>prev?Object.defineProperty(globalThis,key,prev):delete globalThis[key]);
  }
  const client={account:{id:"a".repeat(36)},token:async()=>"token"};
  const party=mountParty({url:"https://example.invalid",key:"test"},{client,sync:{linked:true}},{look:h=>({hat:h.hat})});
  party.town({clearOthers(){},addOther(){},others:new Map(),spot:()=>[1,1]},{id:1,name:"甲",hat:0});
  await Promise.resolve();
  const ws=sockets[0];
  const receive=(topic,event,payload)=>ws.onmessage({data:JSON.stringify({topic,event,payload})});
  ws.onopen();
  for(const {topic} of [...ws.sent])receive(topic,"phx_reply",{status:"ok"});
  const sent=()=>ws.sent.filter(v=>v.event==="broadcast").map(v=>v.payload.payload);
  const own=sent()[0].from;
  for(let i=1;i<=6;i++){
    const id=own+i;
    receive("realtime:survivor:"+PLAZA,"broadcast",{event:"play",payload:{from:id,type:"hello",
      player:{mid:id,id,name:"n"+i,look:{},user:"user"+i}}});
  }
  t.mock.timers.tick(200);
  assert.equal(sent().length,2);
  assert.equal(sent()[1].reply,true);
  for(let i=1;i<=8;i++)party.refreshLook({id:1,name:"甲",hat:i});
  t.mock.timers.tick(200);
  assert.equal(sent().length,3);assert.equal(sent().at(-1).player.look.hat,8);
  party.refreshLook({id:1,name:"甲",hat:123});party.exit();t.mock.timers.tick(500);
  assert.equal(sent().length,4);assert.equal(sent().at(-1).type,"leave");
});
