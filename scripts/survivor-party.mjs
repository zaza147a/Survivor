import {connectRoom,near,tradable,dealTerms,accountKey} from "./survivor-room.mjs";

export function mountParty(config,cloud,game){
  const {client,sync}=cloud;
  const el=id=>document.getElementById("sr-"+id);
  const dialog=document.getElementById("sv-room"),open=document.getElementById("sv-room-open");
  const note=text=>el("note").textContent=text;
  const peers=new Map(), me=crypto.getRandomValues(new Uint32Array(1))[0]||1;
  let room,code,host,online=false,ready=false,city,hero,swap,link,trip,stage="prontera",lastMove="",lastHello=0;
  const self=()=>city&&hero?{mid:me,id:me,name:hero.name,user:client.account?.id,look:game.look(hero),
    ...position(),ready,leader:host===me,stage,free:!swap}:null;
  function position(){
    const p=city.player;
    return {x:Math.round(p.x),y:Math.round(p.y),f:game.facing(p)};
  }
  const send=(type,body={})=>room?.send({...body,type,from:me});
  function hello(reply=false){
    if(!online||!city)return;
    lastHello=Date.now();
    send("hello",{player:self(),reply});
  }
  function forget(id){
    peers.delete(id);
    if(city){city.others.get(id)?.destroy();city.others.delete(id)}
    if(swap?.peer.mid===id)cancel("隊友已離開");
    if(host===id){host=null;ready=false;note("隊長已離開，請重新建立房間。")}
    render();
  }
  function render(){
    const active=!!room,leader=me===host;
    open.textContent=active?(online?"好友 · "+(peers.size+1)+" 人":"重新連線中"):"好友連線";
    el("connect").hidden=active||!!swap;
    el("members").hidden=el("contact").hidden=!active||!!swap;
    if(!active||swap||!city)return;
    const all=[self(),...peers.values()];
    el("list").textContent=all.map(p=>(host===p.mid?"隊長 ":"")+p.name+(p.mid===me?"（你）":"")+(p.ready?" ✓":"")).join("\n");
    el("map").disabled=!leader;
    el("map").value=stage;
    el("ready").textContent=ready?"取消準備":"準備";
    el("ready").disabled=!online||!host;
    el("start").hidden=!leader;
    el("start").disabled=!online||all.length<2||!all.every(p=>p.ready&&p.free&&p.stage===stage);
    const target=el("target"),previous=target.value;
    const options=[...peers.values()].filter(p=>near(position(),p)&&p.free);
    const signature=JSON.stringify(options.map(p=>[p.name,p.mid]));
    if(target.dataset.list!==signature){
      target.dataset.list=signature;
      target.replaceChildren(...options.map(p=>new Option(p.name,String(p.mid))));
      if(options.some(p=>String(p.mid)===previous))target.value=previous;
    }
    el("request").disabled=!options.length||!online;
  }
  function leave(){
    if(swap)cancel("交易已取消");
    send("leave");room?.close();room=null;online=ready=false;
    host=null;city?.clearOthers();peers.clear();render();
  }
  function enter(leader){
    if(!cloud.ready())return note("請先登入並同步雲端存檔，再回主城連線。");
    code=leader?crypto.randomUUID().replaceAll("-",""):el("code").value.trim().toLowerCase();
    if(!/^[a-f0-9]{32}$/.test(code))return note("請輸入完整的 32 碼房間碼。");
    host=leader?me:null;
    note("正在連接私人房間…");
    room=connectRoom(config,client.token,code,receive,connected=>{
      online=connected;
      if(!online){
        ready=false;city?.clearOthers();peers.clear();
        if(swap)cancel("已斷線，請重新確認");
      }
      note(connected?"已連線，請只分享給信任的朋友。":"連線中斷，正在重試…");
      hello();if(link&&connected)send("battleJoin",{trip:trip.id});
      render();
    });
    render();
  }
  open.onclick=()=>{
    if(!city)return;
    if(!room)note("建立房間或輸入朋友的房間碼。");
    if(!el("map").options.length)for(const [id,name] of game.stages())el("map").add(new Option(name,id));
    render();dialog.showModal();
  };
  el("create").onclick=()=>enter(true);
  el("join").onclick=()=>enter(false);
  el("copy").onclick=async()=>{
    try{await navigator.clipboard.writeText(code);note("房間碼已複製。")}catch{note(code)}
  };
  el("leave").onclick=()=>{leave();note("已離開房間。")};
  el("close").onclick=()=>swap?cancel("已取消交易"):dialog.close();
  dialog.oncancel=e=>{if(swap){e.preventDefault();cancel("已取消交易")}};
  el("map").onchange=()=>{
    stage=el("map").value;ready=false;
    for(const p of peers.values())p.ready=false;
    hello();render();
  };
  el("ready").onclick=()=>{
    if(!ready&&(!cloud.ready()||!game.allowed(hero,stage)))return note("請先完成同步、結束續戰並確認關卡條件。");
    ready=!ready;hello();render();
  };
  el("start").onclick=()=>{
    if(host!==me||!ready||swap||!peers.size||![...peers.values()].every(p=>p.free&&p.ready&&p.stage===stage))return;
    const members=[self(),...peers.values()].map(({mid,name,look})=>({mid,name,look}));
    const id=crypto.randomUUID();
    if(send("start",{id,stage,members}))start(id,members);
  };
  function start(id,members){
    if(!ready||!city||swap||!members.some(m=>m.mid===me)||!game.allowed(hero,stage))return;
    trip={id,members,host};
    ready=false;dialog.close();
    game.start(hero,stage,members);
  }
  function receive(m){
    if(!m||!Number.isSafeInteger(m.from)||m.from===me||m.to&&m.to!==me)return;
    const id=m.from;
    if(m.trip&&m.trip===trip?.id&&link&&trip.members.some(p=>p.mid===id)){
      link.receive(m);return;
    }
    if(!city)return;
    const p=peers.get(id);
    if(m.type==="hello"){
      const q=m.player;
      if(q?.mid!==id||q.id!==id||!q.look||!q.user||q.user===client.account?.id||typeof q.name!=="string"||!Number.isFinite(q.x)||!Number.isFinite(q.y))return;
      q.name=q.name.replace(/[<>&"']/g,"").slice(0,24);
      if(q.leader&&(!host||host===id)){
        host=id;
        if(stage!==q.stage){ready=false;stage=q.stage}
      }
      peers.set(id,{...q,last:Date.now()});
      if(!p)city.addOther(q);
      else if(JSON.stringify(q.look)!==JSON.stringify(p.look))city.others.get(id)?.setLook(q.look);
      city.others.get(id)?.push(q.x,q.y,q.f);
      if(!m.reply)hello(true);
      render();return;
    }
    if(!p)return;
    if(m.type==="leave")return forget(id);
    if(m.type==="move"&&Number.isFinite(m.x)&&Number.isFinite(m.y)){
      Object.assign(p,{x:m.x,y:m.y,last:Date.now()});
      city.others.get(id)?.push(m.x,m.y,m.f);
      render();
    }
    if(m.type==="start"&&host===id&&stage===m.stage&&Array.isArray(m.members))start(m.id,m.members);
    if(m.type==="ask"&&!swap&&!ready&&near(position(),p)){
      if(!confirm(p.name+" 想和你交易，是否接受？"))return send("decline",{to:id});
      begin(p,m.ticket);
    }
    if(request?.id===id&&(m.type==="decline"||m.type==="cancel"&&m.ticket===request.ticket)){
      request=null;note("對方未接受交易，請確認距離與同步狀態。");
    }
    if(m.type==="accept"&&!swap&&request?.ticket===m.ticket&&request.id===id&&Date.now()<request.until)begin(p,m.ticket,true);
    if(!swap||swap.peer.mid!==id||m.ticket!==swap.ticket)return;
    if(m.type==="cancel")cancel("對方已取消交易",false);
    if(m.type==="offer"){
      if(m.offer?.user!==p.user||m.version<=swap.version)return;
      swap.version=m.version;swap.theirs=m.offer;
      unlock();showTrade();
      if(!m.reply)offer(true);
    }
    if(m.type==="poll")check("view");
  }
  let request;
  el("request").onclick=()=>{
    const id=Number(el("target").value),p=peers.get(id);
    if(ready)return note("請先取消副本準備。");
    if(!near(position(),p)||!p.free)return;
    request={id,ticket:crypto.randomUUID(),until:Date.now()+30000};
    send("ask",{to:id,ticket:request.ticket});note("等待 "+p.name+" 接受邀請…");
  };
  const describe=i=>i?game.item(i)+" · 精煉 +"+(i.refine??0)+" · 品質 "+(i.quality??0)+
    "\n卡槽 "+(i.cards?.join(" / ")||"無")+" · 詞條 "+JSON.stringify(i.affixes??[]):"無裝備";
  async function begin(peer,ticket,initiator=false){
    if(!cloud.ready()||!near(position(),peer)||(!peer.free&&!initiator)||ready){
      send("cancel",{ticket,to:peer.mid});return note("請靠近並先完成雲端同步。");
    }
    request=null;
    const s=swap={peer,ticket,version:-1,localVersion:0,until:Date.now()+120000};
    if(!dialog.open)dialog.showModal();
    render();note("正在同步背包…");
    try{
      await sync.upload(true);
      if(swap!==s)return;
      s.base=sync.local();
      if(s.base.identity!==sync.remote.identity)throw Error("本機進度變更，請再試一次。");
      s.items=tradable(s.base.payload);
      s.cash=JSON.parse(s.base.payload.data[accountKey]).zeny??0;
      s.rev=sync.remote.revision;
      el("gear").replaceChildren(new Option("不放裝備",""),...s.items.map(i=>new Option(game.item(i)+" +"+(i.refine??0),i.uid)));
      el("zeny").value="0";
      el("title").textContent="與 "+peer.name+" 交易 · 持有 "+s.cash+" Zeny";
      el("swap").hidden=false;
      note("各自放入裝備或 Zeny，確認內容後再交易。");
      if(!initiator)send("accept",{ticket,to:peer.mid});
      offer();hello();
    }catch(e){cancel(e.message)}
  }
  function unlock(){
    if(!swap)return;
    if(swap.deal)client.trade("cancel",swap.key,swap.deal).catch(()=>{});
    Object.assign(swap,{deal:null,locked:false,confirmed:false,locks:0,approvals:0});
  }
  function offer(reply=false){
    const s=swap;if(!s?.items)return;
    if(!reply){
      unlock();s.localVersion++;
      s.mine={user:client.account.id,item:s.items.find(i=>i.uid===el("gear").value)??null,zeny:Number(el("zeny").value),rev:s.rev};
    }
    send("offer",{to:s.peer.mid,ticket:s.ticket,offer:s.mine,version:s.localVersion,reply});
    showTrade();
  }
  function showTrade(){
    const s=swap;if(!s?.mine)return;
    el("detail").textContent=describe(s.mine.item);
    el("peer-offer").textContent=s.theirs?"對方提供 "+s.theirs.zeny+" Zeny\n"+describe(s.theirs.item):"等待對方載入背包…";
    el("progress").textContent="確認內容 "+s.locks+"/2　交易確認 "+s.approvals+"/2";
    el("gear").disabled=el("zeny").disabled=!!(s.busy||s.locked);
    el("lock").disabled=!!(s.busy||!s.theirs||s.locked);
    el("confirm").disabled=!!(s.busy||!s.locked||s.locks!==2||s.confirmed);
    el("cancel").disabled=!!s.busy;
  }
  el("gear").onchange=el("zeny").oninput=()=>offer();
  el("cancel").onclick=()=>cancel("交易已取消");
  el("lock").onclick=()=>check("lock");
  el("confirm").onclick=()=>check("confirm");
  function valid(s){
    return online&&city&&near(position(),peers.get(s.peer.mid))&&sync.linked&&
      sync.remote.revision===s.rev&&sync.local().identity===s.base.identity;
  }
  async function check(action){
    const s=swap;
    if(!s||s.busy||s.cancelling||!s.theirs||!s.mine||action==="view"&&!s.deal)return;
    if(!valid(s))return cancel("距離或存檔已變更，交易中止。");
    s.busy=true;showTrade();
    try{
      if(action==="lock"){
        if(s.mine.zeny>s.cash)throw Error("Zeny 不足");
        s.deal=dealTerms(s.mine,s.theirs);
        const versions=s.deal.map(o=>o===s.mine?s.localVersion:s.version);
        const bytes=new Uint8Array(await crypto.subtle.digest("SHA-256",new TextEncoder().encode([s.ticket,...versions].join(":"))));
        s.key=Array.from(bytes.slice(0,16),x=>x.toString(16).padStart(2,"0")).join("");
      }
      if(!s.deal||s!==swap||s.cancelling)return;
      const deal=s.deal;
      const result=await client.trade(action,s.key,deal);
      if(s!==swap||deal!==s.deal)return;
      if(result.state==="done")return await complete(s);
      if(result.state!=="open")return cancel("交易已失效。");
      s.locks=result.locked;s.approvals=result.confirmed;
      if(action==="lock")s.locked=true;
      if(action==="confirm")s.confirmed=true;
      if(action!=="view")send("poll",{to:s.peer.mid,ticket:s.ticket});
      note(s.confirmed?"等待對方完成交易確認。":s.locks===2?"雙方已鎖定，請最後核對並按交易確認。":"請核對交易內容。");
    }catch(e){
      if(s.deal)await cancel("交易未完成，請檢查雲端存檔。");
      else note(e.message);
    }finally{s.busy=false;showTrade()}
  }
  async function complete(s){
    if(s!==swap)return;
    send("poll",{to:s.peer.mid,ticket:s.ticket});
    swap=null;sync.pause();el("swap").hidden=true;
    leave();note("交易已成交，正在讀取雲端存檔…");
    try{
      const row=await sync.compare();
      if(!row||row.revision!==s.rev+1||sync.local().identity!==s.base.identity)throw Error();
      sync.restore();location.reload();
    }catch{sync.pause();cloud.render();note("交易已成交，請讀取雲端存檔，勿上傳舊進度。")}
  }
  async function cancel(reason,notify=true){
    const s=swap;if(!s||s.cancelling)return;
    s.cancelling=true;
    if(s.deal&&s.key){
      try{
        const result=await client.trade("cancel",s.key,s.deal);
        if(result.state==="done")return complete(s);
      }catch{sync.pause();cloud.render();reason="無法確認成交狀態，請重新比對雲端進度。"}
    }
    if(notify)send("cancel",{ticket:s.ticket,to:s.peer.mid});
    swap=null;el("swap").hidden=true;note(reason);render();hello();
  }
  setInterval(()=>{
    if(!room)return;
    if(!client.account||!sync.linked&&!swap&&!link&&!sync.busy)return leave();
    if(!online||!city)return;
    const now=Date.now(),pos=position(),key=JSON.stringify(pos);
    if(request&&now>=request.until){request=null;note("交易邀請已逾時。")}
    if(key!==lastMove){lastMove=key;send("move",pos);render()}
    if(now-lastHello>10000)hello();
    for(const [id,p] of peers)if(now-p.last>26000)forget(id);
    if(swap){
      if(now>swap.until||!near(pos,peers.get(swap.peer.mid))||now-(peers.get(swap.peer.mid)?.last??0)>12000)cancel("離開交易距離或等待逾時。");
      else if(swap.locked&&!swap.cancelling&&now>(swap.next??0)){swap.next=now+2500;check("view")}
    }
  },150);
  window.addEventListener("pagehide",leave);
  return {
    select(id){
      const p=peers.get(id);
      if(!city||!p)return false;
      open.click();
      if(!near(position(),p))note("請先走近 "+p.name+" 再邀請交易。");
      else if(!p.free)note("對方正在交易中。");
      else{el("target").value=String(id);note("已選取 "+p.name+"，按「邀請交易」開始。")}
      return true;
    },
    active:()=>!!trip,
    town(c,h){city=c;hero=h;ready=false;peers.clear();lastMove="";hello();render()},
    exit(){if(swap)cancel("離開主城");if(!trip)send("leave");city=hero=null;peers.clear();dialog.close()},
    battle(on){
      if(!trip)throw Error("隊伍已解散");
      const members=trip.members.filter(m=>m.mid!==me);
      const seen=new Map(),queue=[];
      const transmit=(type,data={})=>send(type,{trip:trip.id,...data});
      const flush=()=>{if(queue.length)transmit("frames",{frames:queue.splice(0)})};
      const timer=setInterval(()=>{
        flush();
        for(const [id,last] of seen)if(Date.now()-last>12000){
          seen.delete(id);on.leave(id);
        }
      },100);
      link={
        send(d){queue.push(d);return true},
        say(text){return transmit("chat",{text})},
        receive(m){
          if(m.type==="battleExit"){seen.delete(m.from);on.leave(m.from);return}
          if(!seen.has(m.from)){
            on.join(members.find(p=>p.mid===m.from));
          }
          seen.set(m.from,Date.now());
          if(m.type==="battleJoin")transmit("battleAck",{to:m.from});
          if(m.type==="frames"&&Array.isArray(m.frames))for(const d of m.frames)on.data(m.from,d);
          if(m.type==="chat")on.chat({name:members.find(p=>p.mid===m.from).name,text:String(m.text).slice(0,200)});
        },
        close(){
          if(link!==this)return;
          clearInterval(timer);flush();transmit("battleExit");link=trip=null;
        }
      };
      on.welcome(me,trip.host,[]);on.status("online");transmit("battleJoin");
      return link;
    }
  };
}
