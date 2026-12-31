import {transferStock,pickTransfer,accountKey} from "./survivor-room.mjs";
// The account session is separate from the game's portable save.
export class CloudConflict extends Error {
  constructor(){super("雲端已有較新版本。自動同步已暫停，請重新比對兩份存檔。");}
}

export function cloudClient({url,key},storage,request=fetch,{legacy,locks=globalThis.navigator?.locks,onInvalidated=()=>{}}={}){
  const base=new URL(url);
  if(!/^https:\/\/[a-z0-9]+\.supabase\.co$/.test(base.origin)||!/^sb_publishable_[\w-]+$/.test(key))
    throw Error("雲端服務設定不正確");
  const sessionKey="survivor-cloud.session."+base.host;
  // A login is shared by tabs on this origin. Never adopt a different login
  // inside a running game, even when it belongs to the same username.
  function readSession(raw){
    try{
      const s=JSON.parse(raw);
      if(s?.id&&typeof s.email==="string"&&s.access&&s.refresh)return s;
    }catch{}
    return null;
  }
  function saved(){return readSession(storage.getItem(sessionKey))}
  let session=saved();
  if(legacy){
    const prior=readSession(legacy.getItem(sessionKey));
    if(prior&&storage.getItem(sessionKey)===null){
      session={...prior,login:crypto.randomUUID()};
      storage.setItem(sessionKey,JSON.stringify(session));
    }
    legacy.removeItem(sessionKey);
  }
  function remember(next){
    // Retain a null marker so an older open tab cannot resurrect a logout.
    storage.setItem(sessionKey,JSON.stringify(next));
    session=next;
  }
  function updateSession(){
    if(!session)return;
    const current=saved();
    if(current?.id===session.id&&current.login===session.login){session=current;return}
    session=null;
    onInvalidated();
  }
  const locked=fn=>locks?locks.request(sessionKey,fn):fn();
  async function call(path,{method="GET",body,token,returnRow=false}={}){
    const headers={apikey:key};
    if(body)headers["Content-Type"]="application/json";
    if(token)headers.Authorization="Bearer "+token;
    if(returnRow)headers.Prefer="return=representation";
    const response=await request(base.origin+path,{method,headers,body:typeof body==="string"?body:JSON.stringify(body),
      cache:"no-store",credentials:"omit",redirect:"error",signal:AbortSignal.timeout(15000)});
    const data=response.status===204?null:await response.json().catch(()=>null);
    if(!response.ok){
      if(path.endsWith("grant_type=refresh_token")&&[400,401,403].includes(response.status)&&
        ["refresh_token_not_found","refresh_token_already_used","session_not_found","session_expired","user_banned","user_not_found"].includes(data?.error_code??data?.code))
        throw Object.assign(Error("登入已失效，請重新登入。"),{expired:true});
      if(path.endsWith("/survivor_gm")&&data?.code==="P0001")throw Error(data.message);
      if(response.status===409||data?.code==="40001")throw new CloudConflict();
      if(response.status===429)throw Error("請求過於頻繁，請稍後再試。");
      if(["user_already_exists","email_exists"].includes(data?.error_code))throw Error("帳號已被使用，請更換帳號或直接登入。");
      if(data?.error_code==="weak_password")throw Error("請使用更長且不易猜到的密碼。");
      if(data?.error_code==="invalid_credentials")throw Error("帳號或密碼不正確。");
      if(response.status===401||response.status===403)throw Error("無法驗證登入狀態，請重新登入。");
      throw Error("雲端請求失敗（"+response.status+"），本機進度未變更。");
    }
    return data;
  }
  function accept(data,login=crypto.randomUUID()){
    if(!data?.access_token||!data.refresh_token||!data.user?.id||!data.user.email||!(data.expires_in>0))throw Error("請重新登入。");
    remember({login,id:data.user.id,email:data.user.email,access:data.access_token,
      refresh:data.refresh_token,expires:Date.now()+data.expires_in*1000});
  }
  async function access(rejected){
    updateSession();
    if(!session)throw Error("請先登入。");
    if(session.access!==rejected&&session.expires>Date.now()+60000)return session.access;
    return locked(async()=>{
      updateSession();
      if(!session)throw Error("請重新登入。");
      if(session.access!==rejected&&session.expires>Date.now()+60000)return session.access;
      const {id,login,refresh}=session;
      let data;
      try{
        data=await call("/auth/v1/token?grant_type=refresh_token",{method:"POST",body:{refresh_token:refresh}});
      }catch(error){
        updateSession();
        if(error.expired&&session?.login===login&&session?.refresh===refresh){
          remember(null);
          onInvalidated();
        }
        throw error;
      }
      updateSession();
      if(!session||session.login!==login||session.refresh!==refresh||data?.user?.id!==id)
        throw Error("登入狀態已變更。");
      accept(data,login);
      return session.access;
    });
  }
  let refreshing;
  function token(rejected){
    return refreshing??=access(rejected).finally(()=>{refreshing=null});
  }
  // Share only concurrent read-only lookups in this login. Do not retain
  // their results or coalesce save, trade, submit, delivery or claim calls.
  const lookups=new Map();
  async function lookup(key,read){
    const jwt=await token();
    if(!session||session.access!==jwt)throw Error("登入狀態已變更。");
    const {id,login}=session;
    const label=JSON.stringify([id,login,key]);
    const prior=lookups.get(label);
    const pending=prior??read(jwt);
    if(!prior)lookups.set(label,pending);
    try{
      const result=await pending;
      if(session?.id!==id||session.login!==login)throw Error("登入狀態已變更。");
      return prior?structuredClone(result):result;
    }finally{
      if(lookups.get(label)===pending)lookups.delete(label);
    }
  }
  async function invalidateLookups(change){
    lookups.clear();
    try{return await change()}finally{lookups.clear()}
  }
  function revoke(accessToken){
    updateSession();
    if(!session||session.access!==accessToken)return false;
    remember(null);
    onInvalidated();
    return true;
  }
  return {
    token,sessionKey,updateSession,revoke,
    async gm(op,p={}){
      return call("/rest/v1/rpc/survivor_gm",{method:"POST",token:await token(),body:{op,p}});
    },
    async invites(op,ticket){
      return call("/rest/v1/rpc/survivor_gate",{method:"POST",token:await token(),body:{op,ticket}});
    },
    async towerBoard(arena="tower"){
      return lookup(["board",arena],jwt=>arena==="worldB"?
        call("/rest/v1/rpc/survivor_world_b_board",{method:"POST",token:jwt,body:{}}):
        call("/rest/v1/rpc/survivor_week_board",{method:"POST",token:jwt,body:{arena}}));
    },
    async towerSubmit(hero_name,floors,hero_job,hero_id,arena,week_key){
      return invalidateLookups(async()=>{
        if(arena==="worldB")return call("/rest/v1/rpc/survivor_world_b_score",{method:"POST",token:await token(),
          body:{week_key,hero_id:String(hero_id),hero_name,hero_job,points:floors}});
        return call("/rest/v1/rpc/survivor_week_score",{method:"POST",token:await token(),
          body:{arena,week_key,hero_id:String(hero_id),hero_name,hero_job,points:floors}});
      });
    },
    async mail(character){
      return lookup(["mail",character],jwt=>call("/rest/v1/survivor_mail?select=id,character_name,subject,summary&claimed_at=is.null&order=sent_at.desc,id.desc&character_id=eq."+encodeURIComponent(character),{token:jwt}));
    },
    async sendParcel(parcel,expected){
      return invalidateLookups(async()=>call("/rest/v1/rpc/survivor_send_parcel",{method:"POST",token:await token(),body:{...parcel,expected}}));
    },
    async claim(letter,expected){
      return invalidateLookups(async()=>call("/rest/v1/rpc/survivor_claim_mail",{method:"POST",token:await token(),body:{letter,expected}}));
    },
    async direct(recipient,message){
      return call("/rest/v1/rpc/survivor_direct",{method:"POST",token:await token(),body:{recipient,message}});
    },
    async trade(action,ticket,deal){
      return call("/rest/v1/rpc/survivor_trade",{method:"POST",token:await token(),body:{action,ticket,deal}});
    },
    get account(){return session?{id:session.id,username:session.email.split("@")[0]}:null},
    async authenticate(username,password,register){
      if(!/^[A-Za-z0-9_]{4,24}$/.test(username))throw Error("帳號限 4～24 碼英數字或底線。");
      if(password.length<8||new TextEncoder().encode(password).length>72)throw Error("密碼至少 8 個字元，最多 72 位元組。");
      // The reserved .invalid domain is never used for mail delivery.
      const email=username.toLowerCase()+"@players.survivor.invalid";
      if(register)throw Error("請從登入頁使用邀請碼申請。");
      const result=await call("/auth/v1/token?grant_type=password",{method:"POST",body:{email,password}});
      await locked(()=>accept(result));
      return true;
    },
    async logout(){
      const token=await locked(()=>{
        updateSession();
        const access=session?.access;
        if(session)remember(null);
        return access;
      });
      if(token)await call("/auth/v1/logout?scope=local",{method:"POST",token});
    },
    async read(metadataOnly=false){
      const jwt=await token();
      const rows=await call("/rest/v1/survivor_saves?select=revision,updated_at"+(metadataOnly?"":",payload")+"&user_id=eq."+encodeURIComponent(session.id),{token:jwt});
      if(!Array.isArray(rows)||rows.length>1)throw Error("雲端回應異常。");
      return rows[0]??null;
    },
    async write(payload,revision,source="save"){
      const jwt=await token();
      // Last boundary, including offline settlements and future direct callers.
      if(Object.keys(payload.data).some(localRunKey))
        payload={...payload,data:Object.fromEntries(Object.entries(payload.data).filter(([k])=>!localRunKey(k)))};
      const body=revision?{revision:revision+1,payload}:{payload};
      // Keep only byte counts on this device. No account, character or item data.
      const json=JSON.stringify(body);
      if(json.length>=85000){
        try{
          const size=value=>new Blob([value]).size;
          const field=name=>payload.data["survivor-solo."+name+".v1"]??"";
          const wallet=field("account");
          const inventory=JSON.parse(wallet||"{}").inventory??[];
          const stats={bytes:size(json),offline:source==="offline",wallet:size(JSON.stringify(wallet)),
            inventory:size(JSON.stringify(JSON.stringify(inventory))),characters:size(JSON.stringify(field("characters"))),
            automation:size(JSON.stringify(field("automation")))};
          const key="survivor-cloud.peak-bytes.v1";
          if(stats.bytes>(Number(JSON.parse(storage.getItem(key))?.bytes)||0))storage.setItem(key,JSON.stringify(stats));
        }catch{/* diagnostic storage must never block a save */}
      }
      const filter=revision?"&user_id=eq."+encodeURIComponent(session.id)+"&revision=eq."+revision:"";
      const rows=await call("/rest/v1/survivor_saves?select=revision,updated_at"+filter,
        {method:revision?"PATCH":"POST",token:jwt,returnRow:true,body:json});
      if(!Array.isArray(rows)||rows.length!==1||rows[0].revision!==revision+1)throw new CloudConflict();
      return rows[0];
    }
  };
}

// Battle checkpoints belong to this browser. Older cloud revisions may contain them.
const localRunKey=key=>typeof key==="string"&&key.startsWith("survivor-solo.run.v1.");
// Compare the actual exported values, independent of JSONB object key order.
export function saveIdentity(payload){
  return JSON.stringify(Object.entries(payload.data).sort(([a],[b])=>a<b?-1:a>b?1:0));
}

// Only a verified common ancestor permits an automatic replacement.
const anchorKey="survivor-cloud.anchor.v1";
async function fingerprint(identity){
  const bytes=await crypto.subtle.digest("SHA-256",new TextEncoder().encode(identity));
  return Array.from(new Uint8Array(bytes),b=>b.toString(16).padStart(2,"0")).join("");
}

export function cloudSync(client,storage,{exportSoloSave,parseSoloSave,restoreSoloSave,repairSave}){
  let remote,linked=false,busy=false,generation=0,migration;
  // Replay an allowlist of deterministic migrations, never an arbitrary
  // difference after reload. Compare the entire portable save, including options.
  function exactMigration(saved,current){
    if(!repairSave||!current.count)return false;
    const data={...saved.payload.data},key="survivor-solo.account.v1",chars="survivor-solo.characters.v1";
    try{
      const roster=JSON.parse(data[chars]),beforeRoster=JSON.stringify(roster);
      if(!data[key]&&roster.some(c=>c.inventory||c.cards))return false;
      const wallet=data[key]?JSON.parse(data[key]):{inventory:[],cards:{},zeny:0,materials:{},unlocks:[]};
      const beforeWallet=JSON.stringify(wallet);
      const totals=()=>{
        const counts=new Map();
        const add=(id,n)=>{
          const count=(counts.get(id)??0)+n;
          if(!Number.isSafeInteger(count)||count<0)throw Error("卡片數量異常");
          if(count)counts.set(id,count);
        };
        for(const [id,n] of Object.entries(wallet.cards))add(id,n);
        for(const [id,n] of Object.entries(wallet.capsuleState?.sealedCollection??{}))add(id,n);
        for(const item of wallet.inventory)for(const id of item.cards??[])if(id)add(String(id),1);
        const value=["zeny","kafra","zenyTokens"].map(k=>BigInt(wallet[k]??0));
        return JSON.stringify([String(value[0]+value[1]+100000000n*value[2]),[...counts].sort(),
          wallet.inventory.map(i=>[i.uid,i.itemId]),roster.map(c=>c.id)]);
      };
      const before=totals();
      if(!repairSave(wallet,roster)&&data[key])return false;
      if(before!==totals())return false;
      if(!data[key]||JSON.stringify(wallet)!==beforeWallet)data[key]=JSON.stringify(wallet);
      if(JSON.stringify(roster)!==beforeRoster)data[chars]=JSON.stringify(roster);
      return saveIdentity({data})===current.identity;
    }catch{return false}
  }
  const snapshot=text=>{
    const payload=JSON.parse(text);
    const legacyRuns=Object.keys(payload.data??{}).filter(localRunKey);
    for(const key of legacyRuns)delete payload.data[key];
    if(legacyRuns.length)text=JSON.stringify(payload);
    const parsed=parseSoloSave(text);
    return {text,payload,count:parsed.characterCount,identity:saveIdentity(payload)};
  };
  const local=()=>snapshot(exportSoloSave(storage,key=>!localRunKey(key)));
  function restoreSlot(slot){
    // Keep only local checkpoints for characters retained by this account.
    const ids=new Set(JSON.parse(slot.payload.data["survivor-solo.characters.v1"]).map(c=>c.id));
    const sameOwner=!!anchor();
    restoreSoloSave(storage,slot.text,key=>sameOwner&&localRunKey(key)&&ids.has(key.split(".").at(-1)));
  }
  function freshDevice(slot){
    // A shared inventory, run or pet save can survive deletion of the last character.
    // First launch creates a zero balance wallet and empty achievement counters.
    const empty=value=>value===0||value!==null&&typeof value==="object"&&!Object.keys(value).length;
    return !slot.count&&Object.entries(slot.payload.data).every(([key,value])=>
      key==="survivor-solo.characters.v1"||key==="survivor-solo.automation.v1"||
      (["survivor-solo.account.v1","survivor-solo.achievements.v1"].includes(key)&&
        Object.values(JSON.parse(value)).every(empty)));
  }
  function anchor(){
    try{
      const a=JSON.parse(storage.getItem(anchorKey));
      if(client.account?.id&&a?.owner===client.account.id)return a;
    }catch{}
  }
  let base;
  function remember(slot,hash){
    if(!client.account?.id)return;
    base={owner:client.account.id,revision:slot?.revision??0,date:slot?.date??null,hash};
    try{storage.setItem(anchorKey,JSON.stringify(base))}catch{}
  }
  function markPending(){
    const a=anchor();
    if(!migration&&linked&&a&&a.hash===base?.hash&&!a.pending){
      try{storage.setItem(anchorKey,JSON.stringify({...a,pending:true}))}catch{}
    }
  }
  async function exclusive(fn){
    if(busy)throw Error("正在同步，請稍候。");
    busy=true;
    try{return await fn()}finally{busy=false}
  }
  return {
    get linked(){return linked},
    get busy(){return busy},
    get remote(){return remote},
    local,
    pause(){generation++;linked=false;remote=undefined},
    changed:markPending,
    compare(automatic=false,canRestore=()=>true,passive=false){
      return exclusive(async()=>{
        linked=false;
        migration=undefined;
        remote=undefined;
        const started=generation;
        // A different tab may have just finished saving the very same bytes.
        // Check the server revision before reusing them. Passive comparisons
        // never restore or upload. Explicit reads still fetch the full slot.
        const a=(automatic||passive)&&anchor(),before=(automatic||a)&&local();
        const hash=before&&await fingerprint(before.identity);
        // Migrate pre-update anchors only if the entire old snapshot still matches.
        const clean=a&&(a.hash===hash||a.hash===await fingerprint(saveIdentity(JSON.parse(exportSoloSave(storage)))));
        let row=await client.read(!!clean);
        const same=()=>a&&a.revision===(row?.revision??0)&&a.date===(row?.updated_at??null);
        if(clean&&row){
          if(same())row={...row,payload:before.payload};
          else row=await client.read();
        }
        const saved=row?snapshot(JSON.stringify(row.payload)):null;
        const digest=saved&&client.account?.id?
          (before&&before.identity===saved.identity?hash:await fingerprint(saved.identity)):null;
        if(started!==generation)throw new CloudConflict();
        if(row&&(!Number.isSafeInteger(row.revision)||row.revision<1))throw new CloudConflict();
        if(saved&&!saved.count)throw Error("雲端存檔沒有角色，已停止同步。");
        remote=row?{...saved,revision:row.revision,date:row.updated_at,digest}:null;
        const current=local();
        linked=!!remote&&current.identity===remote.identity;
        if(linked)remember(remote,digest);
        else if(automatic&&canRestore()&&remote&&same()&&!a.pending&&a.hash===digest&&
                (before.identity===current.identity||before.identity===remote.identity)&&exactMigration(remote,current)){
          migration={identity:current.identity,owner:a.owner,revision:a.revision,hash:digest};
          base=a;
          linked=true;
        }
        else if(automatic&&canRestore()&&(before.identity===current.identity||freshDevice(before)&&freshDevice(current))){
          if(!remote&&freshDevice(current)&&!a?.revision){
            linked=true;
            remember(null,before.identity===current.identity?hash:null);
          }else if(remote&&((!a&&freshDevice(current))||(clean&&remote.revision>a.revision&&Date.parse(remote.date)>=(a.date?Date.parse(a.date):0)))){
            restoreSlot(remote);
            linked=true;
            remember(remote,digest);
            return {...remote,restored:true};
          }else if(same()&&a.pending&&current.count){
            base=a;
            linked=true;
          }
        }
        return remote;
      });
    },
    upload(automatic=false){
      return exclusive(async()=>{
        if(remote===undefined||(automatic&&!linked))return false;
        const next=local();
        if(!next.count&&automatic&&!remote)return false;
        if(!next.count)throw Error("本機沒有角色，已停止上傳以保留雲端進度。");
        if(next.identity===remote?.identity){linked=true;return false}
        try{
          const started=generation;
          const digest=client.account?.id?await fingerprint(next.identity):null;
          if(started!==generation)throw new CloudConflict();
          if(migration&&(anchor()?.hash!==migration.hash||migration.owner!==client.account?.id||migration.revision!==remote?.revision||
             migration.identity!==next.identity||local().identity!==migration.identity))throw new CloudConflict();
          const row=await client.write(next.payload,remote?.revision??0);
          migration=undefined;
          if(started!==generation)throw new CloudConflict();
          remote={...next,revision:row.revision,date:row.updated_at,digest};
          linked=true;
          remember(remote,digest);
          if(local().identity!==next.identity)markPending();
          return true;
        }catch(error){
          if(error instanceof CloudConflict){linked=false;remote=undefined}
          throw error;
        }
      });
    },
    // Publish the complete reward and the consumed token in one revision.
    // A losing device must never credit its independently rolled drops.
    settleOffline(token,wallet,roster){
      return exclusive(async()=>{
        const previous=remote,started=generation;
        const account="survivor-solo.account.v1",characters="survivor-solo.characters.v1";
        const active=previous&&JSON.parse(previous.payload.data[account]??"{}").offline;
        if(!linked||!active?.start||active.token!==token||wallet.offline?.token!==token||
           wallet.offline.start||local().identity!==previous.identity)throw new CloudConflict();
        const payload={...previous.payload,data:{...previous.payload.data,
          [account]:JSON.stringify(wallet),[characters]:JSON.stringify(roster)}};
        const next=snapshot(JSON.stringify(payload)),hash=await fingerprint(next.identity);
        if(started!==generation||local().identity!==previous.identity)throw new CloudConflict();
        try{
          const row=await client.write(next.payload,previous.revision,"offline");
          if(started!==generation||local().identity!==previous.identity)throw new CloudConflict();
          restoreSlot(next);
          remote={...next,revision:row.revision,date:row.updated_at,digest:hash};
          remember(remote,hash);
        }catch(error){
          linked=false;
          remote=undefined;
          throw error;
        }
      });
    },
    claimMail(letter,ready=()=>true,parcel=null){
      return exclusive(async()=>{
        const previous=remote,started=generation,owner=client.account?.id;
        const valid=()=>owner&&owner===client.account?.id&&linked&&previous&&started===generation&&
          ready()&&local().identity===previous.identity;
        if(!valid())throw Error("請先結束戰鬥並完成存檔同步。");
        try{
          const row=parcel?await client.sendParcel(parcel,previous.revision):await client.claim(letter,previous.revision);
          if(row.rejected)return row.rejected;
          const next=snapshot(JSON.stringify(row.payload)),hash=await fingerprint(next.identity);
          if(!valid()||row.revision!==previous.revision+1)throw new CloudConflict();
          restoreSlot(next);
          remote={...next,revision:row.revision,date:row.updated_at,digest:hash};
          remember(remote,hash);
        }catch(error){
          linked=false;
          remote=undefined;
          throw error;
        }
      });
    },
    restore(){
      if(busy||!remote)throw Error("請先比對雲端存檔。");
      linked=false;
      restoreSlot(remote);
      // A second device may advance the slot before the reload finishes.
      remember(remote,remote.digest);
      linked=true;
    }
  };
}

// Coalesce inventory writes. An immediate trigger during a request runs once it finishes.
export function backupSchedule(run,busy,clock=globalThis,inRun=()=>false,large=()=>false){
  let timer,deadline,queued=false,last=-Infinity;
  const time=()=>clock.Date?.now()??Date.now();
  function cancel(){
    clock.clearTimeout(timer);
    clock.clearTimeout(deadline);
    timer=deadline=undefined;
    queued=false;
  }
  function now(){
    cancel();
    if(busy())queued=true;
    else {last=time();run()}
  }
  function flushBatch(){
    cancel();
    if(!inRun())now();
  }
  return {
    now,cancel,
    // Passive town/online events must not drain a pending batch. A true
    // exit, settlement, or explicit snapshot still goes through now().
    check(){
      if(inRun()||deadline!==undefined)return;
      const wait=last+(large()?20000:10000)-time();
      if(wait>0)deadline=clock.setTimeout(flushBatch,wait);
      else now();
    },
    exit(){if(!inRun())now()},
    changed(key){
      if(localRunKey(key)||inRun())return;
      clock.clearTimeout(timer);
      // Local saves and the pending marker are immediate. Bound cloud latency
      // even when edits never pause. Explicit settlement/exit bypasses both.
      const big=large(),gap=big?20000:10000;
      const wait=Math.max(big?6000:3000,last+gap-time());
      if(deadline===undefined)deadline=clock.setTimeout(flushBatch,big?24000:12000);
      timer=clock.setTimeout(flushBatch,wait);
    },
    resume(){if(queued)now()}
  };
}

// Gate cookies expire sooner than account sessions. Revalidate in place without
// touching the simulation, offline token, save slot or pending settlement.
export function sessionHeartbeat(client,{request=fetch,clock=globalThis,connected,waiting}){
  let timer,pending,failures=0,stopped=false,due=0;
  function stop(){
    stopped=true;
    clock.clearTimeout(timer);
  }
  async function verify(){
    const owner=client.account?.id;
    if(!owner)return;
    let access,path=due&&Date.now()>=due?"/gate/renew":"/gate/status",refreshed=false;
    while(!stopped&&owner===client.account?.id){
      const headers={"X-Survivor":"1"};
      if(path!=="/gate/status"){
        access??=await client.token();
        if(stopped||owner!==client.account?.id)return;
        headers.Authorization="Bearer "+access;
      }
      const response=await request(path,{method:"POST",headers,
        signal:AbortSignal.timeout(15000),cache:"no-store",redirect:"error"});
      const data=await response.json().catch(()=>null);
      if(stopped||owner!==client.account?.id)return;
      if(response.status===401){
        if(data?.reason==="revoked"&&client.revoke(access)){stop();return}
        if(data?.reason==="cookie"&&path!=="/gate/session"){path="/gate/session";continue}
        if(data?.reason==="access"&&!refreshed){
          refreshed=true;
          access=await client.token(access);
          continue;
        }
      }
      if(!response.ok||data?.user!==owner)throw Error("續驗尚未完成");
      if(!Number.isFinite(data.expires)||data.expires<=Date.now())throw Error("素材授權尚未確認");
      due=data.expires-86400000;
      if(path==="/gate/status"&&Date.now()>=due){path="/gate/renew";continue}
      if(due<=Date.now())throw Error("素材授權即將到期");
      const recovered=failures>0;
      failures=0;
      connected(data.admin===true,recovered);
      return;
    }
  }
  // Long timers must stay below the browser's signed 32-bit timeout limit.
  function scheduleExpiry(){
    clock.clearTimeout(timer);
    timer=clock.setTimeout(wake,Math.min(2_000_000_000,Math.max(0,due-Date.now())));
  }
  function wake(){
    if(stopped||!client.account)return;
    if(failures||Date.now()>=due)return renew();
    scheduleExpiry();
  }
  function renew(){
    if(stopped||!client.account)return;
    if(pending)return pending;
    clock.clearTimeout(timer);
    pending=verify().catch(()=>{
      if(!stopped&&client.account){
        failures=Math.min(failures+1,5);
        waiting();
      }
    }).finally(()=>{
      pending=null;
      if(!stopped&&client.account){
        if(failures)timer=clock.setTimeout(renew,Math.min(30,2**failures)*1000);
        else if(due)scheduleExpiry();
      }
    });
    return pending;
  }
  return {renew,wake,stop};
}

export function mountCloud(config,saveApi,inBattle,onIdentity=()=>{},inRun=inBattle){
  const el=id=>document.getElementById("cloud-"+id);
  const dialog=document.getElementById("save-cloud"),status=el("status");
  const client=cloudClient(config,localStorage,fetch,{legacy:sessionStorage,onInvalidated(){
    sessionAccess();
    schedule.cancel();
    clearTimeout(recheckTimer);
    otherTab=false;
    sync.pause();
    if(localStorage.getItem(client.sessionKey)==="null")void fetch("/gate/logout",{method:"POST",headers:{"X-Survivor":"1"},keepalive:true}).catch(()=>{});
    location.replace("/login");
    render();
  }});
  let verifiedId=null;
  const showGM=mountGM(client,el("gm"));
  const sessionAccess=(id=null,admin=false)=>{
    verifiedId=id;
    showGM(admin===true);
    window.dispatchEvent(new Event("survivor-session-ready"));
  };
  const sync=cloudSync(client,localStorage,saveApi);
  let loading=false,otherTab=false,recheckTimer;
  const tabWarning="另一個分頁或遊戲視窗已修改存檔。請只保留要繼續玩的視窗，再按「重新比對」。";
  const summary=slot=>{
    const characters=JSON.parse(slot.payload.data["survivor-solo.characters.v1"]);
    const names=characters.slice(0,3).map(c=>c.name+" Lv."+(c.level??1)).join("、");
    return slot.count+" 位角色"+(names?"\n"+names:"");
  };
  function labelButtons(label){
    for(const button of [el("open"),el("settings")])button.textContent="雲端存檔 · "+label;
  }
  const play=document.getElementById("sp-play");
  let entering=false;
  function enter(){
    const resume=entering;
    entering=false;
    if(dialog.open)dialog.close();
    if(resume)play.click();
  }
  play.addEventListener("click",event=>{
    if(!play.classList.contains("ready")||client.account&&sync.linked&&!otherTab)return;
    event.preventDefault();
    event.stopImmediatePropagation();
    entering=true;
    open();
  },true);
  let signedIn;
  function render(){
    const user=client.account;
    if(signedIn!==!!user){
      signedIn=!!user;
      onIdentity(signedIn);
    }

    el("account").hidden=!user;
    el("who").textContent=user?"帳號 · "+user.username:"";
    if(!user)labelButtons("請重新登入");
    for(const button of dialog.querySelectorAll("button:not(#cloud-close)"))button.disabled=loading;
    if(!user)return;
    // Do not serialize and parse an entire inventory to label closed buttons.
    if(!dialog.open&&(loading||!sync.linked)){
      labelButtons(loading?"處理中…":status.dataset.error==="true"?"請檢查同步":"待比對");
      return;
    }
    let local;
    try{local=sync.local()}catch{}
    const pending=sync.linked&&!!local?.count&&local.identity!==sync.remote?.identity;
    labelButtons(loading?"處理中…":status.dataset.error==="true"?"請檢查同步":
      !sync.linked?"待比對":pending?"待備份":"已同步");
    if(pending&&!loading&&status.dataset.error!=="true")tell("本機有新進度，等待備份。");
    el("local").textContent="本機 · "+(local?summary(local):"格式異常，請勿覆寫，先確認角色資料");
    el("remote").textContent=sync.remote===undefined?"雲端 · 尚未比對":!sync.remote?"雲端 · 尚無存檔":
      "雲端 · "+summary(sync.remote)+"\n最後備份時間："+new Date(sync.remote.date).toLocaleString("zh-TW");
    el("upload").disabled=loading||!local?.count||sync.remote===undefined||inBattle();
    el("restore").disabled=loading||!sync.remote||inBattle();
  }
  function tell(message,error=false){
    status.textContent=message;
    status.dataset.error=String(error);
  }
  async function task(fn){
    if(loading)return;
    loading=true;
    render();
    try{await fn()}catch(err){
      tell(err instanceof TypeError||err.name==="TimeoutError"?"無法連線，已保留本機進度。請稍後重試。":err.message,true);
    }finally{
      if(otherTab){sync.pause();tell(tabWarning,true)}
      loading=false;
      render();
      schedule.resume();
    }
  }
  function applied(){
    window.dispatchEvent(new Event("survivor-cloud-restored"));
    tell("已讀取雲端進度。");
    enter();
  }
  async function compare(automatic=true,passive=false){
    clearTimeout(recheckTimer);
    otherTab=false;
    tell("正在讀取雲端存檔…");
    const row=await sync.compare(automatic,()=>!otherTab&&!inBattle(),passive);
    if(row?.restored){applied();return}
    if(sync.linked&&automatic){
      const local=sync.local();
      if(local.count&&local.identity!==row?.identity)await sync.upload(true);
      tell(row?"進度已同步。":"建立角色後會自動上傳。");
      if(entering||dialog.open)enter();
      return;
    }
    tell(sync.linked?"進度一致，已開啟自動備份。":row?"請選擇要保留的進度，兩份存檔不會合併。":"上傳本機存檔即可開始同步。");
  }
  function open(){
    dialog.showModal();
    render();
    if(client.account&&!loading&&!sync.linked&&!inBattle())task(compare);
    if(inBattle())tell("請先回到城鎮再上傳或讀取。");
  }
  el("open").onclick=el("settings").onclick=open;
  el("close").onclick=()=>dialog.close();
  dialog.onclose=()=>{entering=false;el("admin").open=false;clearCode()};
  function clearCode(){
    el("code").textContent="";
    el("copy").hidden=true;
  }
  let countdown;
  function manage(op,ticket){
    return task(async()=>{
      const data=await client.invites(op,ticket);
      const start=performance.now();
      const records=el("records");
      records.replaceChildren();
      if(data.code){
        el("code").textContent=data.code.match(/.{4}/g).join("-");
        el("copy").hidden=false;
      }
      const ticks=data.items.map(item=>{
        const line=document.createElement("div"),label=document.createElement("span");
        line.className="cloud-row";
        const button=document.createElement("button");
        button.className="ro-btn small";
        button.textContent="作廢";
        button.onclick=()=>manage("revoke",item.id);
        line.append(label,button);
        records.append(line);
        return ()=>{
          const seconds=Math.max(0,Math.ceil((Date.parse(item.expires_at)-Date.parse(data.now)-performance.now()+start)/1000));
          button.hidden=!!(item.used_at||item.revoked_at||!seconds);
          const state=item.used_at?"已使用 · "+item.account+" · "+new Date(item.used_at).toLocaleString():
            item.revoked_at?"已作廢":seconds?"剩餘 "+Math.floor(seconds/60)+":"+String(seconds%60).padStart(2,"0"):"已過期";
          label.textContent="…"+item.suffix+" ｜ "+state;
          if(button.hidden&&el("code").textContent.endsWith(item.suffix))clearCode();
        };
      });
      clearInterval(countdown);
      const tick=()=>ticks.forEach(fn=>fn());
      tick();
      if(el("admin").open)countdown=setInterval(tick,1000);
      tell(data.items.length?"顯示最近 50 筆以內的紀錄。":"尚無邀請碼。");
    });
  }
  el("admin").ontoggle=()=>{
    if(el("admin").open)manage("list");
    else{clearInterval(countdown);clearCode()}
  };
  el("create").onclick=()=>manage("create");
  el("list").onclick=()=>manage("list");
  el("copy").onclick=()=>task(async()=>{
    await navigator.clipboard.writeText(el("code").textContent);
    tell("邀請碼已複製。");
  });
  el("refresh").onclick=()=>task(compare);
  el("logout").onclick=()=>task(async()=>{
    if(sync.linked&&!otherTab){
      tell("正在確認登出前的備份…");
      try{
        await sync.upload(true);
        const local=sync.local();
        if(otherTab||(sync.remote?local.identity!==sync.remote.identity:local.count>0))
          throw Error("進度已變更，請重新確認。");
      }catch(err){
        if(!confirm("登出前備份未完成。取消可保留登入狀態並重試。仍要只保留本機進度並登出嗎？"))throw err;
      }
    }else if(!confirm("尚未完成同步，登出後只會保留本機進度。確定登出嗎？"))return;
    sessionAccess();
    schedule.cancel();
    clearTimeout(recheckTimer);
    otherTab=false;
    sync.pause();
    heartbeat.stop();
    const revoke=fetch("/gate/logout",{method:"POST",headers:{"X-Survivor":"1"},keepalive:true,signal:AbortSignal.timeout(10000)});
    const results=await Promise.allSettled([revoke,client.logout()]);
    if(!results[0].value?.ok||results[1].status==="rejected")alert("伺服器未確認登出，請關閉共用裝置上的所有遊戲分頁。");
    location.replace("/login");
  });
  el("upload").onclick=()=>task(async()=>{
    if(inBattle())return;
    if(!confirm(sync.remote?"確定以本機進度取代這個帳號的雲端存檔？原本的雲端進度將無法復原。":"將這台裝置的全部角色與進度上傳到此帳號？"))return;
    tell("正在上傳…");
    await sync.upload();
    tell("已同步，開啟自動備份。");
    if(entering)enter();
  });
  el("restore").onclick=()=>task(async()=>{
    if(inBattle()||!sync.remote)return;
    const selected=sync.remote;
    if(!confirm("確定以雲端存檔取代本機所有角色與設定？尚未同步的本機進度將無法復原。"))return;
    const before=saveApi.exportSoloSave(localStorage);
    const current=await sync.compare();
    if(current?.revision!==selected.revision||before!==saveApi.exportSoloSave(localStorage)||otherTab||inBattle())
      throw Error("進度已變更，請再次確認後讀取。");
    sync.restore();
    applied();
  });
  const schedule=backupSchedule(()=>{
    if(sync.linked&&!otherTab)task(async()=>{
      tell("正在檢查備份…");
      const written=await sync.upload(true);
      tell(written?"自動備份完成。":"進度一致，無需重複上傳。");
    });
  },()=>loading,globalThis,inRun,()=>sync.remote?.text.length>=250000);
  window.addEventListener("survivor-save-changed",event=>{
    if(event.detail&&(localRunKey(event.detail)||!saveApi.isSoloSaveKey(localStorage,event.detail)))return;
    if(!client.account)return;
    if(!sync.linked||otherTab)return;
    sync.changed();
    if(!loading&&status.dataset.error!=="true")labelButtons("待備份");
    if(dialog.open&&!loading)render();
    schedule.changed(event.detail);
  });
  // Let the writing window finish its upload. This only
  // reads the cloud slot. A difference must never start an upload or restore.
  function recheck(){
    if(!otherTab||!client.account||inBattle()||document.hidden)return;
    clearTimeout(recheckTimer);
    if(loading||sync.busy){recheckTimer=setTimeout(recheck,500);return}
    task(()=>compare(false,true));
  }
  window.addEventListener("storage",event=>{
    if(event.storageArea===localStorage&&(event.key===null||event.key===client.sessionKey)){
      client.updateSession();
      return;
    }
    if(!client.account||event.storageArea!==localStorage||
       (event.key!==null&&(localRunKey(event.key)||!saveApi.isSoloSaveKey(localStorage,event.key))))return;
    // A restore removes and rewrites multiple keys before events are delivered.
    if(sync.linked&&!sync.busy){
      try{if(sync.local().identity===sync.remote.identity)return}catch{}
    }
    otherTab=true;
    schedule.cancel();
    sync.pause();
    tell(tabWarning,true);
    render();
    clearTimeout(recheckTimer);
    recheckTimer=setTimeout(recheck,6500);
  });
  window.addEventListener("survivor-town-ready",recheck);
  window.addEventListener("online",()=>{
    if(client.account&&!loading&&!sync.busy&&!sync.linked&&!otherTab&&!inBattle()&&!inRun()&&!document.getElementById("solo-offline"))task(()=>compare(false));
  });
  window.addEventListener("survivor-settled",schedule.now);
  for(const event of ["online","survivor-town-ready"])
    window.addEventListener(event,schedule.check);
  window.addEventListener("pagehide",schedule.exit);
  document.addEventListener("visibilitychange",()=>{if(document.hidden)schedule.exit();else recheck()});
  setInterval(schedule.check,60000);
  render();
  const heartbeat=sessionHeartbeat(client,{
    waiting(){
      el("admin").hidden=true;
      sessionAccess();
      labelButtons("重新連線中");
      tell("連線暫時中斷，正在自動重試。遊戲與掛機繼續進行。",true);
    },
    connected(admin,recovered){
      el("admin").hidden=!admin;
      sessionAccess(client.account.id,admin);
      if(!recovered)return;
      if(!otherTab&&sync.linked){
        tell("已重新連線，將在安全時機同步進度。");
        schedule.check();
      }
      render();
    }
  });
  window.addEventListener("online",heartbeat.wake);
  window.addEventListener("pageshow",event=>{if(event.persisted)heartbeat.renew()});
  document.addEventListener("visibilitychange",()=>{if(!document.hidden)heartbeat.wake()});
  if(client.account){heartbeat.renew();task(compare)}
  else location.replace("/login");
  async function flushOffline(){
    const owner=client.account?.id;
    schedule.now();
    const deadline=Date.now()+35000;
    while((loading||sync.busy)&&Date.now()<deadline)await new Promise(resolve=>setTimeout(resolve,50));
    if(!owner||owner!==client.account?.id||loading||sync.busy||otherTab||!sync.linked||
       !sync.remote||sync.local().identity!==sync.remote.identity)
      throw Error("雲端尚未同步，請確認連線或重新登入。");
  }
  async function collect(letter,valid,parcel=null){
    if(!valid()||otherTab||inBattle()||!sync.linked)throw Error("請先回到城鎮並完成帳號同步。");
    if(loading||sync.busy||!sync.remote||sync.local().identity!==sync.remote.identity)await flushOffline();
    if(!valid()||otherTab||inBattle()||loading||sync.busy)throw Error("進度已變更，請重新開啟郵箱。");
    loading=true;
    try{
      return await sync.claimMail(letter,()=>valid()&&!otherTab&&!inBattle(),parcel);
    }finally{loading=false;render();schedule.resume()}
  }
  return {client,sync,render,open,flushOffline,collect,verifiedPlayer:()=>verifiedId&&client.account?.id===verifiedId?verifiedId:null,checking:()=>otherTab||loading||sync.busy,
    ready:()=>!!client.account&&sync.linked&&!loading&&!otherTab&&!sync.busy};
}

// Sending and collecting both commit the resulting account snapshot.
export function registerPostman(town,hero,cloud,active,show,hide,refresh){
  const account=cloud.client.account?.id;
  const valid=()=>active()&&!!account&&account===cloud.client.account?.id;
  let request=0,claiming=false;
  const alert=rows=>{if(valid())town.setNpcAlert("postman",rows.length>0)};
  town.addNpc("postman","npc_postman","郵差","查看郵箱",211,910,0,async()=>{
    if(claiming)return;
    const byId=id=>document.getElementById("mb-"+id);
    const list=byId("list"),read=byId("read"),note=byId("note"),claim=byId("claim"),close=byId("close");
    const seq=++request;
    let selected;
    const dismiss=()=>{
      if(claiming)return;
      request++;window.removeEventListener("keydown",escape);hide();
    };
    const escape=ev=>{if(ev.key==="Escape")dismiss()};
    window.addEventListener("keydown",escape);
    close.onclick=dismiss;close.disabled=false;
    claim.hidden=true;claim.disabled=false;
    list.replaceChildren();read.replaceChildren();
    note.textContent="正在讀取郵件…";
    show();
    if(!valid()){note.textContent="請先登入雲端帳號，再回城找郵差。";return}
    const paint=rows=>{
      alert(rows);
      list.replaceChildren();read.replaceChildren();claim.hidden=true;
      note.textContent=rows.length?"領取後立即存入雲端。":"目前沒有新郵件。";
      for(const row of rows){
        const b=document.createElement("button");
        b.type="button";b.className="ro-btn";b.textContent=row.subject;
        b.onclick=()=>{
          if(claiming)return;
          selected=row;
          for(const item of list.children)item.classList.toggle("primary",item===b);
          const title=document.createElement("strong"),to=document.createElement("p"),rewards=document.createElement("div");
          title.textContent=row.subject;to.textContent="收件人　"+row.character_name;
          rewards.textContent=row.summary||"角色專屬附件";
          read.replaceChildren(title,to,rewards);claim.hidden=false;
        };
        list.append(b);
      }
      list.firstElementChild?.click();
      const compose=document.createElement("button");
      compose.type="button";compose.className="ro-btn";compose.textContent="＋ 寄給玩家";
      list.prepend(compose);
      compose.onclick=()=>{
        if(claiming||!valid())return;
        selected=null;claim.hidden=true;
        for(const b of list.children)b.classList.toggle("primary",b===compose);
        note.textContent="免手續費，無領取期限。寄出後立即扣除，無法撤回。";
        read.innerHTML='<div style="display:grid;gap:8px;overflow:auto;max-height:45dvh"><label>收件人 <input placeholder="完整角色名稱" autocomplete="off"></label><button class="ro-btn">搜尋並選擇物品</button><div style="white-space:pre-line">未放入物品</div><label>Zeny <input type="number" min="0" max="1000000000" value="0"></label><button class="ro-btn primary">確認寄件</button></div>';
        const [name,cash]=read.querySelectorAll("input"),[choose,send]=read.querySelectorAll("button"),desc=read.querySelector(":scope > div > div");
        let asset=null;
        choose.onclick=()=>pickTransfer(transferStock(cloud.sync.local().payload,cloud.transfer),item=>{
          asset=item;desc.textContent=asset?cloud.transfer.label(asset):"未放入物品";
        });
        send.onclick=async()=>{
          if(claiming||!valid()||seq!==request)return;
          const destination=name.value.trim(),coins=cash.valueAsNumber;
          const w=JSON.parse(cloud.sync.local().payload.data[accountKey]);
          if(!destination||!Number.isSafeInteger(coins)||coins<0||coins>1e9||coins>(w.zeny??0)||(!asset&&!coins)){
            note.textContent="請填寫完整角色名，選擇物品或輸入可支付的 Zeny。";return;
          }
          if(!confirm(["寄給「"+destination+"」",desc.textContent,coins.toLocaleString()+" Zeny","寄出即扣除，無法撤回。確定寄出？"].join("\n")))return;
          claiming=close.disabled=send.disabled=choose.disabled=name.disabled=cash.disabled=true;
          note.textContent="正在寄送並同步雲端…";
          try{
            const error=await cloud.collect(null,valid,{sender:hero.id,destination,asset,coins});
            if(!valid())return;
            if(error){note.textContent=error;return}
            paint(rows);refresh();note.textContent="已寄給「"+destination+"」，雲端已同步。";
          }catch{
            read.replaceChildren();note.textContent="寄件結果未確認，請先比對雲端存檔，避免重寄。";
          }finally{claiming=close.disabled=send.disabled=choose.disabled=name.disabled=cash.disabled=false}
        };
      };
    };
    try{
      const rows=await cloud.client.mail(hero.id);
      if(!valid()||seq!==request)return;
      paint(rows);
      claim.onclick=async()=>{
        if(claiming||!valid()||seq!==request||!selected||claim.hidden)return;
        const row=selected;
        claiming=claim.disabled=close.disabled=true;
        note.textContent="正在領取並同步雲端…";
        try{
          await cloud.collect(row.id,valid);
          if(!valid())return;
          claiming=false;
          paint(rows.filter(r=>r.id!==row.id));
          note.textContent="已領取「"+row.subject+"」，雲端已同步。";
          refresh();
        }catch{
          claim.hidden=true;
          note.textContent="領取未確認，請先比對雲端進度，確認角色及離線掛機狀態後再開啟郵箱。";
        }finally{claiming=claim.disabled=close.disabled=false}
      };
    }catch{if(seq===request)note.textContent="郵箱讀取失敗，請確認登入狀態與網路後重試。"}
  });
  if(valid())cloud.client.mail(hero.id).then(rows=>{if(!request)alert(rows)}).catch(()=>{});
}


// This panel never handles a service key. Each request checks game_owner in Postgres.
export function mountGM(client,entry){
  const el=id=>document.getElementById("gm-"+id);
  const panel=el("panel"),item=el("item"),qty=el("qty"),base=el("base");
  const type={wallet:"貨幣",gear:"裝備",shadow:"影子裝",materials:"材料",raidMaterials:"副本",cards:"卡片",bag:"轉蛋材料"};
  const date=iso=>new Date(iso).toLocaleString("zh-TW",{timeZone:"Asia/Taipei",hour12:false});
  const node=(tag,value)=>Object.assign(document.createElement(tag),{textContent:value});
  const tell=value=>el("status").textContent=value;
  let epoch=0,hero=null,catalog=[],offset=0,ticket=null,busy=false;
  const label=h=>h.name+" · Base "+h.base+" / Job "+(h.jobLevel??"—")+" · "+h.job+" · "+h.id;
  function reset(){
    epoch++;
    hero=null;
    ticket=null;
    busy=false;
    panel.close();
    el("query").value="";
    for(const id of ["results","history","hero","preview"])el(id).replaceChildren();
    el("detail").hidden=true;
    el("compose").reset();
    tell("");
  }
  function lock(value){
    busy=value;
    for(const input of panel.querySelectorAll("button,input,select"))input.disabled=value;
    qty.disabled=value||!item.value;
  }
  async function task(work){
    if(busy||entry.hidden||!panel.open)return;
    const start=epoch;
    lock(true);tell("處理中…");
    const current=()=>epoch===start&&panel.open&&!entry.hidden;
    try{await work(current)}
    catch(e){if(current())tell(e.message||"操作未完成")}
    finally{if(current()){lock(false);preview()}}
  }
  function options(){
    const q=el("filter").value.trim().toLowerCase();
    item.replaceChildren(node("option","無附件"));
    item.options[0].value="";
    catalog.forEach(([kind,code,name],i)=>{
      if(![type[kind],code,name].join(" ").toLowerCase().includes(q))return;
      const option=node("option",type[kind]+" · "+name+"  #"+code);
      option.value=String(i);
      item.append(option);
    });
    if(q)item.options[0].textContent=item.options.length>1?"請選擇附件":"找不到道具";
    item.value="";
  }
  function preview(){
    if(!hero)return;
    const row=item.value?catalog[Number(item.value)]:null;
    qty.disabled=busy||!row;
    qty.max=row?.[0]==="gear"?20:999999999;
    const lines=[];
    if(base.value)lines.push("Base "+hero.base+" → "+base.value);
    if(row)lines.push(row[2]+" #"+row[1]+" × "+qty.value);
    el("preview").textContent=lines.join("　｜　")||"請選擇附件或填寫 Base 目標等級";
    el("send").disabled=busy||!lines.length||(!row&&!!el("filter").value.trim());
  }
  function history(page,message=""){
    return task(async current=>{
      const rows=await client.gm("history",{...hero,offset:page});
      if(!current())return;
      offset=page;
      const list=el("history");
      list.replaceChildren();
      if(!rows.length)list.textContent="尚無郵件";
      for(const row of rows.slice(0,50)){
        const card=node("article","");
        const state=node("strong",row.claimed_at?"已領取 · "+date(row.claimed_at):"待領取");
        state.style.color=row.claimed_at?"#116842":"#984100";
        card.append(state,node("div",row.subject),node("small","寄出 "+date(row.sent_at)),
          node("div",row.summary||(row.base?"Base "+row.base:"")));
        list.append(card);
      }
      el("prev").hidden=!page;
      el("next").hidden=rows.length<=50;
      el("page").textContent="第 "+(page/50+1)+" 頁";
      tell(message);
    });
  }
  function choose(h){
    if(busy)return;
    hero=h;ticket=null;
    el("hero").textContent=label(h);
    el("detail").hidden=false;
    el("history").replaceChildren();
    el("compose").reset();
    base.min=Number(h.base)+1;
    options();preview();history(0);
  }
  entry.onclick=()=>{
    if(entry.hidden)return;
    panel.showModal();
    lock(false);
    el("query").focus();
  };
  panel.oncancel=e=>{if(busy)e.preventDefault();else reset()};
  el("close").onclick=reset;
  el("search").onsubmit=e=>{
    e.preventDefault();
    task(async current=>{
      hero=null;
      el("detail").hidden=true;
      el("results").replaceChildren();
      const rows=await client.gm("search",{q:el("query").value.trim()});
      if(!current())return;
      if(!catalog.length&&rows.length){
        const data=await client.gm("catalog");
        if(!current())return;
        catalog=[["wallet","mvpCapsules","MVP 轉蛋"],["wallet","zeny","Zeny"],...(data||[])];
      }
      for(const h of rows){
        const button=node("button",label(h));
        button.onclick=()=>choose(h);
        el("results").append(button);
      }
      tell(rows.length?"請選擇收件角色（最多顯示 50 筆）":"找不到符合的角色");
    });
  };
  el("compose").oninput=e=>{
    if(e.target===el("filter"))options();
    ticket=null;preview();
  };
  item.onchange=()=>{ticket=null;preview()};
  el("compose").onsubmit=async e=>{
    e.preventDefault();
    if(!hero||busy||el("send").disabled)return;
    const title=el("title").value.trim();
    if(!title)return tell("請填寫主旨");
    if(!confirm("確認寄送給 "+label(hero)+"？\n"+title+"\n"+el("preview").textContent))return;
    const [kind,code]=item.value?catalog[Number(item.value)]:[];
    ticket??=crypto.randomUUID();
    let sent=false;
    await task(async current=>{
      try{
        await client.gm("send",{...hero,title,kind,code,quantity:Number(qty.value),target:Number(base.value)||null,ticket});
      }catch(e){throw Error(e.message+"。請先重新整理紀錄確認是否寄出。")}
      if(!current())return;
      sent=true;
      ticket=null;
      el("compose").reset();options();
      tell("郵件已寄出");
    });
    if(sent&&hero)await history(0,"郵件已寄出，玩家領取後才會生效。");
  };
  el("refresh").onclick=()=>history(0);
  el("prev").onclick=()=>history(Math.max(0,offset-50));
  el("next").onclick=()=>history(offset+50);
  return allowed=>{
    entry.hidden=!allowed;
    if(!allowed)reset();
  };
}

