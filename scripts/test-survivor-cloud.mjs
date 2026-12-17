import test from "node:test";
import assert from "node:assert/strict";
import * as saves from "./survivor-solo-controls.mjs";
import {backupSchedule,cloudClient,cloudSync,CloudConflict} from "./survivor-cloud.mjs";
import {townRefreshMs,matchesRoster,dealTerms,sameTown,tradable} from "./survivor-room.mjs";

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

test("save bursts wait five seconds from the last edit, immediate and queued triggers coalesce",()=>{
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
  tick(4000);
  schedule.changed();
  tick(4999);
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
test("username signup, session refresh, stale PATCH, credential exclusion and logout",async()=>{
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
  await client.authenticate("TeSt","dummy-password",true);
  assert.equal(client.account.username,"test");
  assert.equal(JSON.parse(calls[0].body).email,auth.user.email);
  assert.equal(await client.read(),null);
  assert.match(calls[1].url,/grant_type=refresh_token/);
  assert.equal(calls[2].headers.Authorization,"Bearer tokenC");
  const text=saves.exportSoloSave(store);
  assert.doesNotMatch(text,/dummy-password|tokenB|tokenC|survivor.invalid/);
  await assert.rejects(client.write(JSON.parse(text),4),CloudConflict);
  assert.equal(calls[3].method,"PATCH");
  assert.match(calls[3].url,/user_id=eq.id&revision=eq.4/);
  await client.logout();
  assert.equal(cloudClient(config,store).account,null);
  assert.throws(()=>cloudClient({...config,key:"sb_secret_example"},store));
});

test("party launch requires exactly the accepted players",()=>{
  const roster=new Set([1,2]);
  const list=(...ids)=>ids.map(mid=>({mid}));
  assert.ok(matchesRoster(roster,list(1,2)));
  for(const party of [list(1),list(1,1),list(1,3),list(1,2,3),null])assert.ok(!matchesRoster(roster,party));
});
