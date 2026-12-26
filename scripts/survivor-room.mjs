// City rosters, account inboxes and combat use separate private channels.
// 10 idle clients * 10 sent/received events * 12 broadcasts per hour.
export const townRefreshMs=5*60*1000;
export const PLAZA="00000000000000000000000000000001";
export function connectRoom(config,token,code,onData,onState,mailbox){
  const inbox=/^inbox:[a-f0-9-]{36}$/.test(code);
  if(!inbox&&!/^[a-f0-9]{32}$/.test(code))throw Error("無效的連線識別碼");
  const topic=inbox?"realtime:survivor-"+code:"realtime:survivor:"+code;
  // One transport per town visit. Join and authorize each topic separately.
  const routes=new Map([[topic,onData]]);
  if(mailbox){
    if(code!==PLAZA||!/^[a-f0-9-]{36}$/.test(mailbox.user))throw Error("無效的連線識別碼");
    routes.set("realtime:survivor-inbox:"+mailbox.user,mailbox.receive);
  }
  let ws,seq=0,failures=0,closed=false,online=false,heartbeat,retry,watchdog,lastPacket;
  const push=(event,payload,target=topic)=>{
    if(ws?.readyState!==1)return false;
    ws.send(JSON.stringify({topic:target,event,payload,ref:String(++seq)}));
    return true;
  };
  function reconnect(){
    if(closed)return;
    online=false;
    onState(false);
    if(!closed)retry=setTimeout(join,Math.min(60000,1500*2**Math.min(failures++,6))+Math.floor(Math.random()*500));
  }
  async function join(){
    if(closed)return;
    try{
      const access_token=await token();
      if(closed)return;
      ws=new WebSocket(config.url.replace("https:","wss:")+"/realtime/v1/websocket?apikey="+config.key+"&vsn=1.0.0");
      watchdog=setTimeout(()=>ws.close(),12000);
      const joined=new Set();
      let joinedAt,probeAt=null;
      ws.onopen=()=>{
        if(closed)return;
        for(const target of routes.keys())push("phx_join",{access_token,config:{private:true,broadcast:{ack:false,self:false},presence:{enabled:false},postgres_changes:[]}},target);
      };
      ws.onmessage=e=>{
        if(closed)return;
        let msg;
        try{msg=JSON.parse(e.data)}catch{return}
        lastPacket=Date.now();probeAt=null;
        if(!routes.has(msg.topic))return;
        if(msg.event==="phx_error"||msg.event==="phx_close"||msg.payload?.status==="error"){ws.close();return}
        if(msg.event==="phx_reply"&&!online&&msg.payload.status==="ok"){
          joined.add(msg.topic);
          if(joined.size!==routes.size)return;
          clearTimeout(watchdog);
          joinedAt=lastPacket;
          online=true;
          // A throttled tab can wake up before queued WebSocket replies.
          // Give a stale connection one fresh probe, not unlimited grace.
          heartbeat=setInterval(()=>{
            const now=Date.now();
            if(now-lastPacket<=35000){
              probeAt=null;
              if(lastPacket>joinedAt)failures=0;
            }else if(probeAt===null)probeAt=now;
            else if(now-probeAt>=10000){ws.close();return}
            push("heartbeat",{},"phoenix");
          },10000);
          onState(true);
        }
        if(online&&msg.event==="broadcast"&&msg.payload?.event==="play")routes.get(msg.topic)(msg.payload.payload);
      };
      ws.onclose=()=>{
        online=false;
        clearInterval(heartbeat);
        clearTimeout(watchdog);
        reconnect();
      };
    }catch{reconnect()}
  }
  join();
  const refresh=setInterval(async()=>{
    if(!online)return;
    const current=ws;
    try{
      const access_token=await token();
      if(online&&ws===current)for(const target of routes.keys())push("access_token",{access_token},target);
    }catch{current.close()}
  },240000);
  return {
    send(payload){return online&&push("broadcast",{type:"broadcast",event:"play",payload})},
    close(){clearTimeout(watchdog);clearInterval(heartbeat);closed=true;online=false;clearInterval(refresh);clearTimeout(retry);ws?.close()}
  };
}

export const sameTown=(peers,peer)=>!!peer?.user&&peers.get(peer.mid)?.user===peer.user;
export const accountKey="survivor-solo.account.v1";
export function tradable(payload){
  const data=payload.data;
  const a=JSON.parse(data[accountKey]);
  const equipped=new Set(JSON.parse(data["survivor-solo.characters.v1"]).flatMap(c=>Object.values(c.equipped)));
  const frontier=new Set([401195,520055,510205,400977,400982,400986,400988,620058,540110,570087,580087,810049,400975,400976,400978,400979,400980,400981,400983,550176,400984,400985,400989,600071,530072,590107,610085,510192,640064,560081,700119,540111,500120,530074,540115,400990,400992,640065,550178,400987,400991,650058,550177,540114,840039,540119,570090,580090,590111,590112,550195,550196,650061,630060,640067,700121,610089,560088,700127]);
  return a.inventory.filter(i=>!frontier.has(i.itemId)&&!i.owner&&!i.safe&&!i.bound&&!equipped.has(i.uid));
}
export function dealTerms(a,b){
  if(!a||!b||a.user===b.user||![a,b].every(o=>Number.isInteger(o.zeny)&&o.zeny>=0&&o.zeny<=1e9&&Number.isSafeInteger(o.rev)))
    throw Error("交易內容無效");
  if(!a.item&&!b.item&&!a.zeny&&!b.zeny)throw Error("請放入物品或 Zeny");
  return [a,b].sort((x,y)=>x.user<y.user?-1:1);
}

export function matchesRoster(roster,members){
  return Array.isArray(members)&&members.length===roster.size&&
    new Set(members.map(p=>p?.mid)).size===roster.size&&members.every(p=>roster.has(p?.mid));
}

export function transferStock(payload,game){
  const w=JSON.parse(payload.data[accountKey]),state=w.capsuleState??{},entries=[];
  const worn=new Set(Object.values(state.shadowWorn??{}).flatMap(routes=>Object.values(routes).flatMap(Object.values)));
  const put=(item,available=1)=>{
    if(Number.isSafeInteger(available)&&available>0){
      const uid=item.uid??item.instance?.uid;
      const row={item,available,label:game.label(item)};
      if(uid&&game.protectedSet?.(w,uid)){
        row.label+=" · 套組保護";
        row.release=()=>game.releaseSet(uid);
      }
      entries.push(row);
    }
  };
  for(const item of tradable(payload))put(item);
  for(const id of Object.keys(game.shadows)){
    for(let r=0;r<=10;r++){
      const n=r?state.shadowStock?.[id+"-"+r]:w.raidMaterials?.[id];
      if(n)put({tradeKind:"shadow",id:+id,r},n);
    }
  }
  for(const instance of Object.values(state.shadowItems??{})){
    const {uid,id,r}=instance;
    if(game.shadows[id]&&!worn.has(uid)&&!instance.safe&&!instance.bound)put({tradeKind:"shadow",id,r,instance});
  }
  for(const [source,bag] of Object.entries({materials:w.materials,raidMaterials:w.raidMaterials,bag:state.bag})){
    for(const [key,count] of Object.entries(bag??{})){
      if(game.material(source,key))put({tradeKind:"material",source,key,count:1},count);
    }
  }
  return entries;
}
export function filterStock(entries,type,query){
  const terms=query.toLowerCase().trim().split(/\s+/);
  return entries.filter(({item,label})=>(!type||(item.tradeKind||"gear")===type)&&
    terms.every(t=>(label+" "+(item.itemId??item.id??item.key)).toLowerCase().includes(t)));
}
export function pickTransfer(entries,choose){
  const d=document.createElement("dialog");
  d.className="sv-transfer";
  d.innerHTML='<strong>選擇物品</strong><button class="ro-btn" style="float:right">取消</button><div class="filters"><select aria-label="物品類別"><option value="">全部</option><option value="gear">一般裝備</option><option value="shadow">影子裝備</option><option value="material">材料</option></select><input type="search" placeholder="名稱、精煉值、附魔或 ID" aria-label="搜尋物品"></div><div class="results"></div><label hidden>數量 <input type="number" min="1" value="1" step="1"></label><footer><button class="ro-btn">不放物品</button><button class="ro-btn primary" disabled>放入</button></footer>';
  const [cancel,clear,ok]=d.querySelectorAll("button"),[search,qty]=d.querySelectorAll("input"),type=d.querySelector("select"),list=d.querySelector(".results");
  let selected;
  function draw(){
    list.replaceChildren();list.scrollTop=0;selected=null;ok.disabled=true;qty.parentElement.hidden=true;
    for(const row of filterStock(entries,type.value,search.value)){
      const btn=document.createElement("button");
      btn.textContent=row.label+(row.available>1?"　× "+row.available.toLocaleString():"");
      btn.onclick=()=>{
        list.querySelector(".chosen")?.classList.remove("chosen");btn.classList.add("chosen");
        selected=row;ok.disabled=false;qty.parentElement.hidden=row.item.tradeKind!=="material";
        qty.value=1;qty.max=row.available;
      };
      list.append(btn);
    }
    if(!list.childElementCount)list.textContent="沒有符合的可轉移物品";
  }
  search.oninput=type.onchange=draw;
  cancel.onclick=()=>d.close();clear.onclick=()=>{d.close();choose(null)};
  ok.onclick=()=>{
    if(!selected)return;
    if(selected.release){if(selected.release()){d.close();alert("套組已解除，請重新開啟交易或寄件以同步庫存。")}return}
    const {item}=selected;
    if(item.tradeKind==="material"&&(!qty.value||!qty.reportValidity()))return;
    d.close();choose(item.tradeKind==="material"?{...item,count:qty.valueAsNumber}:item);
  };
  d.onclose=()=>d.remove();document.body.append(d);draw();d.showModal();search.focus();
}
