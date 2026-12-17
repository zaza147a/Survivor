// The account session is separate from the game's portable save.
export class CloudConflict extends Error {
  constructor(){super("雲端已有較新版本。自動同步已暫停，請重新比對兩份存檔。");}
}

export function cloudClient({url,key},sessionStorage,request=fetch){
  const base=new URL(url);
  if(!/^https:\/\/[a-z0-9]+\.supabase\.co$/.test(base.origin)||!/^sb_publishable_[\w-]+$/.test(key))
    throw Error("雲端服務設定不正確");
  const sessionKey="survivor-cloud.session."+base.host;
  let session=null;
  try{session=JSON.parse(sessionStorage.getItem(sessionKey))}catch{}
  function remember(next){
    session=next;
    if(!next)sessionStorage.removeItem(sessionKey);
    else sessionStorage.setItem(sessionKey,JSON.stringify(next));
  }
  async function call(path,{method="GET",body,token,returnRow=false}={}){
    const headers={apikey:key};
    if(body)headers["Content-Type"]="application/json";
    if(token)headers.Authorization="Bearer "+token;
    if(returnRow)headers.Prefer="return=representation";
    const response=await request(base.origin+path,{method,headers,body:JSON.stringify(body),
      cache:"no-store",credentials:"omit",redirect:"error",signal:AbortSignal.timeout(15000)});
    const data=response.status===204?null:await response.json().catch(()=>null);
    if(!response.ok){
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
  function accept(data){
    if(!data?.access_token||!data.refresh_token||!data.user?.id)throw Error("請重新登入。");
    remember({id:data.user.id,email:data.user.email,access:data.access_token,
      refresh:data.refresh_token,expires:Date.now()+data.expires_in*1000});
  }
  async function access(){
    if(!session)throw Error("請先登入。");
    if(!(session.expires>Date.now()+60000)){
      const previous=session;
      const data=await call("/auth/v1/token?grant_type=refresh_token",{method:"POST",body:{refresh_token:previous.refresh}});
      if(previous!==session||data?.user?.id!==previous.id)throw Error("登入狀態已變更。");
      accept(data);
    }
    return session.access;
  }
  let refreshing;
  function token(){
    return refreshing??=access().finally(()=>{refreshing=null});
  }
  return {
    token,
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
      const result=await call(register?"/auth/v1/signup":"/auth/v1/token?grant_type=password",
        {method:"POST",body:{email,password}});
      if(register&&!result?.access_token)throw Error("註冊未完成，請確認帳號或稍後再試。");
      accept(result);
      return true;
    },
    async logout(){
      const token=session?.access;
      remember(null);
      if(token)await call("/auth/v1/logout?scope=local",{method:"POST",token});
    },
    async read(){
      const jwt=await token();
      const rows=await call("/rest/v1/survivor_saves?select=revision,updated_at,payload&user_id=eq."+encodeURIComponent(session.id),{token:jwt});
      if(!Array.isArray(rows)||rows.length>1)throw Error("雲端回應異常。");
      return rows[0]??null;
    },
    async write(payload,revision){
      const jwt=await token();
      const filter=revision?"&user_id=eq."+encodeURIComponent(session.id)+"&revision=eq."+revision:"";
      const rows=await call("/rest/v1/survivor_saves?select=revision,updated_at"+filter,
        {method:revision?"PATCH":"POST",token:jwt,returnRow:true,body:revision?{revision:revision+1,payload}:{payload}});
      if(!Array.isArray(rows)||rows.length!==1||rows[0].revision!==revision+1)throw new CloudConflict();
      return rows[0];
    }
  };
}

// Compare the actual exported values, independent of JSONB object key order.
export function saveIdentity(payload){
  return JSON.stringify(Object.entries(payload.data).sort(([a],[b])=>a<b?-1:a>b?1:0));
}

export function cloudSync(client,storage,{exportSoloSave,parseSoloSave,restoreSoloSave}){
  let remote,linked=false,busy=false,generation=0;
  const snapshot=text=>{
    const parsed=parseSoloSave(text);
    const payload=JSON.parse(text);
    return {text,payload,count:parsed.characterCount,identity:saveIdentity(payload)};
  };
  const local=()=>snapshot(exportSoloSave(storage));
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
    compare(){
      return exclusive(async()=>{
        linked=false;
        remote=undefined;
        const started=generation;
        const row=await client.read();
        if(started!==generation)throw new CloudConflict();
        if(row&&(!Number.isSafeInteger(row.revision)||row.revision<1))throw new CloudConflict();
        const saved=row?snapshot(JSON.stringify(row.payload)):null;
        if(saved&&!saved.count)throw Error("雲端存檔沒有角色，已停止同步。");
        remote=row?{...saved,revision:row.revision,date:row.updated_at}:null;
        linked=!!remote&&local().identity===remote.identity;
        return remote;
      });
    },
    upload(automatic=false){
      return exclusive(async()=>{
        if(remote===undefined||(automatic&&!linked))return false;
        const next=local();
        if(!next.count)throw Error("本機沒有角色，已停止上傳以保留雲端進度。");
        if(next.identity===remote?.identity){linked=true;return false}
        try{
          const started=generation;
          const row=await client.write(next.payload,remote?.revision??0);
          if(started!==generation)throw new CloudConflict();
          remote={...next,revision:row.revision,date:row.updated_at};
          linked=true;
          return true;
        }catch(error){
          if(error instanceof CloudConflict){linked=false;remote=undefined}
          throw error;
        }
      });
    },
    restore(){
      if(busy||!remote)throw Error("請先比對雲端存檔。");
      linked=false;
      restoreSoloSave(storage,remote.text);
      linked=true;
    }
  };
}

// Coalesce inventory writes. An immediate trigger during a request runs once it finishes.
export function backupSchedule(run,busy,clock=globalThis){
  let timer,queued=false;
  function cancel(){
    clock.clearTimeout(timer);
    timer=undefined;
    queued=false;
  }
  function now(){
    cancel();
    if(busy())queued=true;
    else run();
  }
  return {
    now,cancel,
    changed(){
      clock.clearTimeout(timer);
      timer=clock.setTimeout(now,5000);
    },
    resume(){if(queued)now()}
  };
}

export function mountCloud(config,saveApi,inBattle,onIdentity=()=>{}){
  const el=id=>document.getElementById("cloud-"+id);
  const dialog=document.getElementById("save-cloud"),form=el("auth"),status=el("status");
  const client=cloudClient(config,sessionStorage);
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
  let signedIn;
  function render(){
    const user=client.account;
    if(signedIn!==!!user){
      signedIn=!!user;
      onIdentity(signedIn);
    }
    form.hidden=!!user;
    el("account").hidden=!user;
    el("who").textContent=user?"帳號 · "+user.username:"";
    if(!user)labelButtons("登入／註冊");
    for(const button of dialog.querySelectorAll("button:not(#cloud-close)"))button.disabled=loading;
    if(!user)return;
    let local;
    try{local=sync.local()}catch{}
    const pending=sync.linked&&local?.identity!==sync.remote?.identity;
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
  async function compare(){
    clearTimeout(recheckTimer);
    otherTab=false;
    tell("正在讀取雲端存檔…");
    const row=await sync.compare();
    tell(sync.linked?"進度一致，已開啟自動備份。":row?"請選擇要保留的進度，兩份存檔不會合併。":"上傳本機存檔即可開始同步。");
  }
  function open(){
    render();
    dialog.showModal();
    if(client.account&&!loading&&!sync.linked&&!inBattle())task(compare);
    if(inBattle())tell("請先回到城鎮再上傳或讀取。");
  }
  el("open").onclick=el("settings").onclick=open;
  el("close").onclick=()=>dialog.close();
  let register=false;
  function setRegister(enabled){
    register=enabled;
    el("repeat").hidden=!enabled;
    form.elements.repeat.disabled=!enabled;
    form.elements.repeat.required=enabled;
    form.elements.repeat.value=form.elements.password.value="";
    form.elements.password.autocomplete=enabled?"new-password":"current-password";
    el("login").textContent=enabled?"確認註冊":"登入";
    el("register").textContent=enabled?"返回登入":"註冊帳號";
    tell(enabled?"請確認帳號並輸入兩次密碼。":"");
  }
  el("register").onclick=()=>setRegister(!register);
  dialog.onclose=()=>{form.reset();if(register)setRegister(false)};
  form.onsubmit=event=>{
    event.preventDefault();
    const {username,password,repeat}=form.elements;
    if(register&&password.value!==repeat.value){tell("兩次輸入的密碼不同。",true);return}
    task(async()=>{
      tell(register?"註冊中…":"登入中…");
      const login=client.authenticate(username.value,password.value,register);
      password.value=repeat.value="";
      await login;
      setRegister(false);
      await compare();
    });
  };
  el("refresh").onclick=()=>task(compare);
  el("logout").onclick=()=>task(async()=>{
    if(sync.linked&&!otherTab){
      tell("正在確認登出前的備份…");
      try{
        await sync.upload(true);
        if(otherTab||sync.local().identity!==sync.remote?.identity)
          throw Error("進度已變更，請重新確認。");
      }catch(err){
        if(!confirm("登出前備份未完成。取消可保留登入狀態並重試。仍要只保留本機進度並登出嗎？"))throw err;
      }
    }else if(!confirm("尚未完成同步，登出後只會保留本機進度。確定登出嗎？"))return;
    schedule.cancel();
    clearTimeout(recheckTimer);
    otherTab=false;
    sync.pause();
    form.reset();
    try{await client.logout();tell("已登出，本機存檔保留。")}
    catch{tell("本機已登出，伺服器未確認登出。",true)}
  });
  el("upload").onclick=()=>task(async()=>{
    if(inBattle())return;
    if(!confirm(sync.remote?"確定以本機進度取代這個帳號的雲端存檔？原本的雲端進度將無法復原。":"將這台裝置的全部角色與進度上傳到此帳號？"))return;
    tell("正在上傳…");
    await sync.upload();
    tell("已同步，開啟自動備份。");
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
    location.reload();
  });
  const schedule=backupSchedule(()=>{
    if(sync.linked&&!otherTab)task(async()=>{
      tell("正在檢查備份…");
      const written=await sync.upload(true);
      tell(written?"自動備份完成。":"進度一致，無需重複上傳。");
    });
  },()=>loading);
  window.addEventListener("survivor-save-changed",()=>{
    if(!sync.linked||otherTab)return;
    if(!loading&&status.dataset.error!=="true")labelButtons("待備份");
    if(dialog.open&&!loading)render();
    schedule.changed();
  });
  // Give the other window's five-second backup time to finish. This only
  // reads the cloud slot. A difference must never start an upload or restore.
  function recheck(){
    if(!otherTab||!client.account||inBattle())return;
    if(loading||sync.busy){recheckTimer=setTimeout(recheck,500);return}
    task(compare);
  }
  window.addEventListener("storage",event=>{
    if(!client.account||event.storageArea!==localStorage||
       (event.key!==null&&!saveApi.isSoloSaveKey(localStorage,event.key)))return;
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
    if(client.account&&!loading&&!sync.busy&&!sync.linked&&!inBattle())task(compare);
  });
  for(const event of ["online","survivor-town-ready","survivor-settled"])
    window.addEventListener(event,schedule.now);
  document.addEventListener("visibilitychange",()=>{if(document.hidden)schedule.now()});
  setInterval(schedule.now,60000);
  render();
  if(client.account)task(compare);
  return {client,sync,render,open,checking:()=>otherTab||loading||sync.busy,
    ready:()=>!!client.account&&sync.linked&&!loading&&!otherTab&&!sync.busy};
}
