const sessionLifetime=30*86400;
const effectCache="public, max-age=31536000, immutable";
const cookieName="__Host-survivor";
const cookie=(id,seconds)=>cookieName+"="+id+"; Path=/; Secure; HttpOnly; SameSite=Strict; Max-Age="+seconds;
const error=status=>new Response(null,{status});
const json=(body,headers={})=>Response.json(body,{headers});
const hex=bytes=>Array.from(bytes,x=>x.toString(16).padStart(2,"0")).join("");

// One opaque capability per browser login. Deletion revokes copied cookies too.
export class GateSession {
  constructor(ctx){this.store=ctx.storage;this.ctx=ctx}
  async fetch(request){
    if(["PUT","PATCH"].includes(request.method)){
      const {expires,user,admin}=await request.json();
      return this.ctx.blockConcurrencyWhile(async()=>{
        if(request.method==="PATCH"&&!await this.store.get("expires"))return error(401);
        await this.store.put("identity",{user,admin});
        await this.store.put("expires",expires);
        await this.store.setAlarm(expires);
        return error(204);
      });
    }else if(request.method==="DELETE"){
      await this.store.deleteAll();
    }else{
      const expires=await this.store.get("expires");
      if(!(expires>Date.now()))return error(401);
      if(new URL(request.url).pathname==="/status"){
        const identity=await this.store.get("identity");
        return identity?json({...identity,expires}):error(401);
      }
    }
    return error(204);
  }
  async alarm(){await this.store.deleteAll()}
}

async function register(req,env,send){
  if(!(await env.REGISTRATION_LIMIT.limit({key:req.headers.get("CF-Connecting-IP")||"unknown"})).success)return error(429);
  const size=Number(req.headers.get("Content-Length"));
  if(!size||size>2048)return error(413);
  const body=await req.json().catch(()=>null);
  const {username,password,code}=body||{};
  if(typeof username!=="string"||!/^\w{4,24}$/.test(username)||typeof password!=="string"||
     password.length<8||new TextEncoder().encode(password).length>72||
     typeof code!=="string"||!/^[A-F0-9]{20}$/.test(code))return error(400);
  const proof=hex(new Uint8Array(await crypto.subtle.digest("SHA-256",new TextEncoder().encode(code))));
  const response=await send(env.URL+"/functions/v1/survivor-register",{
    method:"POST",headers:{apikey:env.KEY,"Content-Type":"application/json"},
    body:JSON.stringify({email:username.toLowerCase()+"@players.survivor.invalid",password,
      proof}),redirect:"error",signal:AbortSignal.timeout(15000)
  });
  return error(response.ok?204:response.status===429?429:400);
}

async function route(req,env,login,send){
  const {pathname,origin}=new URL(req.url);
  const village=pathname.startsWith("/assets/maps/custom_payon/");
  // Static files are served by the Assets router. Packed WebP URLs have
  // no uploaded file, so they fall through to this public decoder.
  if(req.method==="GET"||req.method==="HEAD"){
    const effect=pathname.match(/^\/assets\/advanced\/effects\/([a-f0-9]{24}-[a-f0-9]{16}\.webp)$/);
    if(effect)return effectImage(req,env,origin,effect[1]);
    if(!village&&pathname!=="/"&&pathname!=="/login")return error(404);
  }else if(req.method!=="POST")return error(405);
  const id=req.headers.get("Cookie")?.match(/(?:^|;\s*)__Host-survivor=([a-f0-9]{64})(?:;|$)/)?.[1];
  let current;
  if(id&&pathname!=="/login")try{current=env.SESSIONS.get(env.SESSIONS.idFromString(id))}catch{}
  if(village){
    if(!current||!["GET","HEAD"].includes(req.method))return error(403);
    const status=await current.fetch("https://session/status");
    if(!status.ok||(await status.json()).admin!==true)return error(403);
    return env.ASSETS.fetch(req);
  }
  if(req.method==="POST"){
    if(req.headers.get("Origin")!==origin||req.headers.get("X-Survivor")!=="1")return error(403);
    if(pathname==="/gate/logout"){
      if(current)await current.fetch("https://session/",{method:"DELETE"});
      return json({},{"Set-Cookie":cookie("",0)});
    }
    if(pathname==="/gate/register")return register(req,env,send);
    // This is only a UI hint. Privileged actions always check the live account.
    if(pathname==="/gate/status"){
      const status=current&&await current.fetch("https://session/status");
      if(!status||status.status===401)return Response.json({reason:"cookie"},{status:401});
      return status;
    }
    const renew=pathname==="/gate/renew",custom=pathname==="/gate/custom";
    if(!renew&&!custom&&pathname!=="/gate/session")return error(404);
    if(custom&&!current)return error(401);
    if(renew&&!current)return Response.json({reason:"cookie"},{status:401});
    const authorization=req.headers.get("Authorization");
    if(!authorization?.startsWith("Bearer "))return error(401);
    const check=await send(env.URL+"/rest/v1/rpc/survivor_gate",{
      method:"POST",headers:{apikey:env.KEY,authorization,"Content-Type":"application/json"},
      body:"{}",redirect:"error",signal:AbortSignal.timeout(10000)
    });
    if(!check.ok){
      if(check.status!==401&&check.status!==403)return error(check.status===429?429:503);
      const detail=await check.json().catch(()=>null);
      // survivor_gate raises insufficient_privilege for a revoked/disabled session.
      const revoked=check.status===403&&detail?.code==="42501"&&detail?.message==="insufficient_privilege";
      return Response.json({reason:revoked?"revoked":"access"},{status:401});
    }
    const session=await check.json();
    const seconds=Math.floor(session?.expires-Date.now()/1000);
    if(!session?.user||!Number.isFinite(seconds))return error(503);
    if(seconds<=0)return Response.json({reason:"access"},{status:401});
    // A live, single-owner RPC result must also belong to this browser session.
    if(custom){
      const status=await current.fetch("https://session/status");
      if(!status.ok)return error(401);
      const identity=await status.json();
      if(identity.user!==session.user||identity.admin!==true||session.admin!==true)return error(403);
      return json({user:session.user});
    }
    const expires=Date.now()+sessionLifetime*1000;
    const next=renew?env.SESSIONS.idFromString(id):env.SESSIONS.newUniqueId();
    const saved=await env.SESSIONS.get(next).fetch("https://session/",{method:renew?"PATCH":"PUT",body:JSON.stringify({expires,user:session.user,admin:session.admin===true})});
    if(renew&&saved.status===401)return Response.json({reason:"cookie"},{status:401});
    if(!saved.ok)return error(503);
    if(!renew&&current)await current.fetch("https://session/",{method:"DELETE"});
    return json({user:session.user,admin:session.admin===true,expires},{"Set-Cookie":cookie(next.toString(),sessionLifetime)});
  }
  if(pathname==="/login"||!current||!(await current.fetch("https://session/")).ok){
    return new Response(login.replace("__PUBLIC_CONFIG__",JSON.stringify({url:env.URL,key:env.KEY})),
      {headers:{"Content-Type":"text/html; charset=utf-8","Content-Security-Policy":
      "default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; connect-src 'self' "+env.URL+"; frame-ancestors 'none'; base-uri 'none'; form-action 'none'"}});
  }
  return env.ASSETS.fetch(req);
}

async function effectImage(req,env,origin,file){
  const tag='W/"sv-assets/advanced/effects/'+file+'"';
  const headers={"Cache-Control":effectCache,ETag:tag,"Content-Type":"image/webp"};
  if(req.headers.get("If-None-Match")===tag)return new Response(null,{status:304,headers});
  const pack=await env.ASSETS.fetch(new Request(origin+"/_fx/"+file.slice(0,2)+".json"));
  if(!pack.ok)return error(404);
  const data=(await pack.json())[file];
  if(!data)return error(404);
  const bytes=Uint8Array.from(atob(data),c=>c.charCodeAt(0));
  return new Response(req.method==="HEAD"?null:bytes,{headers:{...headers,"Content-Length":String(bytes.length)}});
}

export async function handle(req,env,login,send=fetch){
  let result;
  try{result=await route(req,env,login,send)}catch{result=error(503)}
  const response=new Response(result.body,result);
  if(response.headers.get("Cache-Control")!==effectCache||response.headers.get("Content-Type")!=="image/webp")response.headers.set("Cache-Control","private, no-store");
  response.headers.set("Cross-Origin-Resource-Policy","same-origin");
  response.headers.set("X-Content-Type-Options","nosniff");
  response.headers.set("X-Frame-Options","DENY");
  return response;
}
