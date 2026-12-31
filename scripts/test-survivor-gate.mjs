import {test} from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {handle,GateSession} from "../gate/access.mjs";
const origin="https://game.example";
const login=readFileSync(new URL("../gate/login.html",import.meta.url),"utf8");
function fixture(){
  const objects=new Map();
  let counter=0;
  const env={
    URL:"https://qa.supabase.co",KEY:"sb_publishable_qa",
    ASSETS:{fetch:()=>new Response("protected")},
    REGISTRATION_LIMIT:{limit:async()=>({success:true})},
    SESSIONS:{
      newUniqueId:()=>String(++counter).padStart(64,"0"),idFromString:id=>id,
      get(id){
        if(!objects.has(id)){
          const storage=new Map();
          storage.put=storage.set;
          storage.setAlarm=()=>{};
          storage.deleteAll=storage.clear;
          const session=new GateSession({storage,blockConcurrencyWhile:fn=>fn()});
          objects.set(id,{fetch:(url,options)=>session.fetch(new Request(url,options))});
        }
        return objects.get(id);
      }
    }
  };
  const send=async(url,init)=>{
    if(!url.endsWith("/rpc/survivor_gate")||init.headers.authorization!=="Bearer valid")return new Response(null,{status:403});
    return Response.json({user:"qa",admin:false,expires:Date.now()/1000+900});
  };
  const call=(path,headers={},method="GET",body,upstream=send)=>handle(
    new Request(origin+path,{method,headers,body}),env,login,upstream);
  return {env,call};
}
const post={Origin:origin,"X-Survivor":"1",Authorization:"Bearer valid"};
test("自創入口接受一般玩家的有效本人登入，新斐楊地圖仍受保護",async()=>{
  const {call}=fixture(),map="/assets/maps/custom_payon/map.json";
  const identity=(user,admin=true,exp=900)=>async()=>Response.json({user,admin,expires:Date.now()/1000+exp});
  async function session(user,admin){
    const login=await call("/gate/session",post,"POST",null,identity(user,admin));
    return {...post,Cookie:login.headers.get("set-cookie").split(";")[0]};
  }
  const check=(headers,send)=>call("/gate/custom",headers,"POST",null,send);
  assert.equal((await check(post,identity("owner"))).status,401);
  const player=await session("player",false);
  assert.deepEqual(await (await check(player,identity("player",false))).json(),{user:"player"});
  assert.equal((await check(player,identity("player",false,-1))).status,401);
  assert.equal((await check(player,identity("owner"))).status,403);
  assert.equal((await call(map,player)).status,403);
  const owner=await session("owner",true);
  assert.equal((await check(owner,identity("owner",false))).status,200);
  assert.equal((await check(owner,identity("other"))).status,403);
  assert.equal((await check(owner,identity("owner",true,-1))).status,401);
  const allowed=await check(owner,identity("owner"));
  assert.deepEqual(await allowed.json(),{user:"owner"});
  assert.equal(allowed.headers.get("Cache-Control"),"private, no-store");
  assert.equal((await call(map,owner)).status,200);
  await call("/gate/logout",owner,"POST");
  assert.equal((await check(owner,identity("owner"))).status,401);
  assert.equal((await call(map,owner)).status,403);
});
test("Login page and protected RPC endpoints never serve unauthenticated player data",async()=>{
  const {call}=fixture();
  for(const path of ["/gate/status","/gate/session","/gate/renew","/gate/logout","/admin","/api/save","/_fx/aa.json"]){
    for(const method of ["GET","HEAD"])assert.equal((await call(path,{},method)).status,404);
  }
  for(const path of ["/gate/status","/gate/renew"])
    assert.equal((await call(path,post,"POST")).status,401);
  const html=await (await call("/")).text();
  assert.match(html,/申請帳號/);
  assert.doesNotMatch(html,/sb_secret|cloud-guest|__PUBLIC_CONFIG__/);
  assert.equal((await call("/gate/session",{...post,Origin:"https://evil.example"},"POST")).status,403);
  assert.equal((await call("/gate/session",{...post,Authorization:"Bearer bad"},"POST")).status,401);
});
test("Server session controls game entry, survives renewal and rejects replay after logout",async()=>{
  const {call}=fixture();
  const response=await call("/gate/session",post,"POST");
  assert.equal((await response.json()).admin,false);
  const cookie=response.headers.get("set-cookie");
  assert.match(cookie,/Secure; HttpOnly; SameSite=Strict; Max-Age=2592000/);
  const headers={...post,Cookie:cookie.split(";")[0]};
  const status=await call("/gate/status",headers,"POST",null,()=>assert.fail("status contacted Supabase"));
  const info=await status.json();
  assert.equal(info.user,"qa");
  assert.ok(info.expires>Date.now()+29*86400000);
  const asset=await call("/",headers);
  assert.equal(await asset.text(),"protected");
  assert.equal(asset.headers.get("Cache-Control"),"private, no-store");
  assert.equal((await call("/gate/renew",headers,"POST")).status,200);
  assert.equal((await call("/gate/logout",headers,"POST")).status,200);
  assert.match(await (await call("/",headers)).text(),/申請帳號/);
  assert.equal((await call("/gate/renew",headers,"POST")).ok,false);
  assert.equal((await call("/gate/status",headers,"POST")).status,401);
});
test("Registration requires a code and the Worker supplies only fixed Auth fields",async()=>{
  const {env,call}=fixture();
  let requests=0;
  const register=code=>{
    const body=JSON.stringify({username:"TEST",password:"testonly",code,app_metadata:{admin:true}});
    return call("/gate/register",{...post,"Content-Length":String(body.length)},"POST",body,async(url,init)=>{
      requests++;
      assert.equal(url,env.URL+"/functions/v1/survivor-register");
      const data=JSON.parse(init.body);
      assert.equal(data.email,"test@players.survivor.invalid");
      assert.equal(data.app_metadata,undefined);
      assert.match(data.proof,/^[a-f0-9]{64}$/);
      assert.equal(init.headers.apikey,env.KEY);
      return Response.json({id:"qa"});
    });
  };
  assert.equal((await register("")).status,400);
  assert.equal((await register("A".repeat(20))).status,204);
  env.REGISTRATION_LIMIT.limit=()=>({success:false});
  assert.equal((await register("A".repeat(20))).status,429);

  assert.equal(requests,1);
});
test("Cloudflare serves public static content without running the session Worker",()=>{
  const config=JSON.parse(readFileSync(new URL("../wrangler.json",import.meta.url)));
  const rules=config.assets.run_worker_first;
  assert.deepEqual(rules,["/", "/login", "/gate/*", "/_fx/*", "/assets/advanced/effects/*.webp", "/assets/maps/custom_payon/*"]);
  const first=path=>rules.some(rule=>rule.includes("*")?path.startsWith(rule.split("*")[0])&&path.endsWith(rule.split("*")[1]):path===rule);
  for(const path of ["/assets/cards/123.png","/assets/start-abc.pack","/assets/maps/a.bin.pack",
      "/assets/bgm/endless.mp3","/assets/manifest.json","/build-abc/main.js","/build/auth.mjs","/wiki.html","/sw.js"])
    assert.equal(first(path),false,path);
  for(const path of ["/","/login","/gate/session","/gate/status","/gate/register","/gate/custom","/assets/maps/custom_payon/map.json","/_fx/ab.json","/assets/advanced/effects/a.webp"])
    assert.equal(first(path),true,path);
  assert.equal(config.assets.not_found_handling,undefined);
  assert.equal(config.observability.logs.enabled,true);
  assert.equal(config.observability.logs.head_sampling_rate,0.05);
  assert.equal(config.observability.traces.head_sampling_rate,0.01);
  assert.equal(config.assets.directory,"./dist");
  assert.ok(!config.vars.REGISTRATION_KEY);
});

test("Public effects bypass sessions and support HEAD and cached responses",async()=>{
  const {env,call}=fixture();
  const file="a".repeat(24)+"-"+"b".repeat(16)+".webp";
  const path="/assets/advanced/effects/"+file;
  env.ASSETS.fetch=async req=>{
    assert.equal(new URL(req.url).pathname,"/_fx/aa.json");
    return Response.json({[file]:"AAH+/w=="});
  };
  env.SESSIONS.get=()=>assert.fail("looked up session for public file");
  const headers={Cookie:"__Host-survivor="+"a".repeat(64)};
  const response=await call(path);
  assert.equal(response.headers.get("Cache-Control"),"public, max-age=31536000, immutable");
  const head=await call(path,headers,"HEAD");
  assert.equal(head.headers.get("Content-Length"),"4");
  assert.equal(await head.text(),"");
  assert.equal((await call(path,{"If-None-Match":response.headers.get("ETag")})).status,304);
  assert.equal((await call(path.replace("bbbb","cccc"))).status,404);
  assert.equal(response.headers.get("Content-Type"),"image/webp");
  assert.deepEqual([...new Uint8Array(await response.arrayBuffer())],[0,1,254,255]);
  assert.equal((await call("/_fx/aa.json",headers)).status,404);
});

test("lost cookies, transient upstream errors and revoked accounts have distinct responses",async()=>{
  const {call}=fixture();
  const renew=await call("/gate/renew",post,"POST");
  assert.equal(renew.status,401);
  assert.equal((await renew.json()).reason,"cookie");
  for(const status of [408,429,500,503]){
    const reply=await call("/gate/session",post,"POST",null,async()=>new Response(null,{status}));
    assert.equal(reply.status,status===429?429:503);
    assert.equal(reply.headers.has("set-cookie"),false);
  }
  const revoked=await call("/gate/session",post,"POST",null,async()=>Response.json({code:"42501",message:"insufficient_privilege"},{status:403}));
  assert.equal(revoked.status,401);
  assert.equal((await revoked.json()).reason,"revoked");
  const bad=await call("/gate/session",post,"POST",null,async()=>Response.json({}));
  assert.equal(bad.status,503);
});

test("only hashed paths get immutable caching, entry and gate responses remain private",async()=>{
  const {call}=fixture();
  const login=await call("/gate/session",post,"POST");
  const headers={...post,Cookie:login.headers.get("set-cookie").split(";")[0]};
  for(const response of [login,await call("/"),await call("/",headers),await call("/login"),
      await call("/gate/status",headers,"POST"),await call("/gate/logout",headers,"POST")]){
    assert.equal(response.headers.get("cache-control"),"private, no-store");
    assert.equal(response.headers.get("X-Frame-Options"),"DENY");
  }
  const {mkdtempSync,mkdirSync,writeFileSync,rmSync}=await import("node:fs");
  const {tmpdir}=await import("node:os");
  const {join}=await import("node:path");
  const {execFileSync}=await import("node:child_process");
  const {fileURLToPath}=await import("node:url");
  const root=mkdtempSync(join(tmpdir(),"survivor-assets-"));
  try{
    const dir=join(root,"assets/advanced/effects");
    mkdirSync(dir,{recursive:true});
    const file="a".repeat(24)+"-"+"b".repeat(16)+".webp";
    writeFileSync(join(dir,file),Buffer.from([0,1,254,255]));
    execFileSync(process.execPath,[fileURLToPath(new URL("./pack-worker-assets.mjs",import.meta.url)),root]);
    assert.equal(JSON.parse(readFileSync(join(root,"_fx/aa.json")))[file],"AAH+/w==");
    const policy=readFileSync(join(root,"_headers"),"utf8");
    assert.deepEqual(policy.trim().split("\n\n").map(rule=>rule.split("\n")[0]),["/*","/build-*","/assets/start-*.pack","/assets/plaza-*.bin","/assets/terrain/:stage/mesh-*.bin"]);
    assert.equal(policy.match(/immutable/g)?.length,4);
    const stage=join(root,"assets/terrain/test");
    mkdirSync(stage,{recursive:true});
    writeFileSync(join(stage,"mesh.bin"),"mutable");
    writeFileSync(join(stage,"mesh-ba7816bf8f01cfea.bin"),"abc");
    const run=()=>execFileSync(process.execPath,[fileURLToPath(new URL("./pack-worker-assets.mjs",import.meta.url)),root],{stdio:"pipe"});
    run();
    writeFileSync(join(stage,"mesh-ba7816bf8f01cfea.bin"),"changed");
    assert.throws(run,/Unversioned asset/);
    assert.ok(policy.includes("X-Content-Type-Options: nosniff"));
  }finally{rmSync(root,{recursive:true,force:true})}
});
