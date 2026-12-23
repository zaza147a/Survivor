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
test("Only login is public, including direct requests, HEAD, alternate paths and arbitrary cookies",async()=>{
  const {call}=fixture();
  for(const path of ["/index.html","/build/main.js","/assets/start-1","/assets/a.png?x","/wiki.html","/admin","/login/../index.html","/sw.js"]){
    for(const method of ["GET","HEAD"])assert.equal((await call(path,{Cookie:"__Host-survivor="+"a".repeat(64)},method)).status,401);
  }
  const html=await (await call("/")).text();
  assert.match(html,/申請帳號/);
  assert.doesNotMatch(html,/sb_secret|cloud-guest|__PUBLIC_CONFIG__/);
  assert.equal((await call("/gate/session",{...post,Origin:"https://evil.example"},"POST")).status,403);
  assert.equal((await call("/gate/session",{...post,Authorization:"Bearer bad"},"POST")).status,401);
});
test("Server session protects assets, survives renewal and rejects replay after logout",async()=>{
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
  const asset=await call("/build/main.js",headers);
  assert.equal(await asset.text(),"protected");
  assert.equal(asset.headers.get("Cache-Control"),"private, no-store");
  assert.equal((await call("/gate/renew",headers,"POST")).status,200);
  assert.equal((await call("/gate/logout",headers,"POST")).status,200);
  assert.equal((await call("/build/main.js",headers)).status,401);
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
test("Worker runs before every static asset",()=>{
  const config=JSON.parse(readFileSync(new URL("../wrangler.json",import.meta.url)));
  assert.equal(config.assets.run_worker_first,true);
  assert.equal(config.observability.logs.enabled,true);
  assert.equal(config.observability.logs.head_sampling_rate,0.05);
  assert.equal(config.observability.traces.head_sampling_rate,0.01);
  assert.equal(config.assets.directory,"./dist");
  assert.ok(!config.vars.REGISTRATION_KEY);
});

test("Effect packs return original image bytes only to a live session",async()=>{
  const {env,call}=fixture();
  const file="a".repeat(24)+"-"+"b".repeat(16)+".webp";
  const path="/assets/advanced/effects/"+file;
  env.ASSETS.fetch=async req=>{
    assert.equal(new URL(req.url).pathname,"/_fx/aa.json");
    return Response.json({[file]:"AAH+/w=="});
  };
  assert.equal((await call(path)).status,401);
  const session=await call("/gate/session",post,"POST");
  const headers={Cookie:session.headers.get("set-cookie").split(";")[0]};
  const response=await call(path,headers);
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

test("only authenticated versioned assets can revalidate without another body",async()=>{
  const {call}=fixture();
  const login=await call("/gate/session",post,"POST");
  const headers={Cookie:login.headers.get("set-cookie").split(";")[0]};
  for(const path of ["/build-0123456789abcdef/main-B5fPZH1M.js","/build-0123456789abcdef/survivor-cloud.mjs","/assets/start-0123456789abcdef0123.pack"]){
    const first=await call(path,headers);
    assert.equal(first.status,200);
    assert.equal(first.headers.get("cache-control"),"private, no-cache, must-revalidate");
    const tag=first.headers.get("etag");
    assert.ok(tag);
    const conditional={"If-None-Match":tag};
    assert.equal((await call(path,conditional)).status,401);
    const cached=await call(path,{...headers,...conditional});
    assert.equal(cached.status,304);
    assert.equal(await cached.text(),"");
    assert.equal((await call(path.replace("0123","4321"),{...headers,...conditional})).status,200);
    await call("/gate/logout",{...headers,...post},"POST");
    assert.equal((await call(path,{...headers,...conditional})).status,401);
    headers.Cookie=(await call("/gate/session",post,"POST")).headers.get("set-cookie").split(";")[0];
  }
  for(const path of ["/","/login","/assets/manifest.json","/build/main.js"]){
    assert.equal((await call(path,headers)).headers.get("cache-control"),"private, no-store");
  }
});

test("music revalidates through the asset server only after the gate",async()=>{
  const {call,env}=fixture();
  const session=await call("/gate/session",post,"POST");
  const Cookie=session.headers.get("set-cookie").split(";")[0];
  const music="/assets/bgm/endless.mp3";
  let calls=0;
  env.ASSETS.fetch=req=>{
    calls++;
    return new Response(null,{status:req.headers.get("If-None-Match")==='"track"'?304:200,headers:{ETag:'"track"'}});
  };
  const song=await call(music,{Cookie});
  assert.equal(song.headers.get("Cache-Control"),"private, no-cache, must-revalidate");
  const validator={"If-None-Match":song.headers.get("ETag")};
  assert.equal((await call(music,{Cookie,...validator})).status,304);
  assert.equal((await call(music,validator)).status,401);
  assert.equal(calls,2);
});
