import {PLAZA,townRefreshMs,matchesRoster,connectRoom,sameTown,transferStock,pickTransfer,dealTerms,accountKey} from "./survivor-room.mjs";

// Keep co-op dormant until both the client and inbox policy are enabled.
const allowParties=false;

export function mountParty(config,cloud,game){
  const {client,sync}=cloud;
  const el=id=>document.getElementById("sr-"+id);
  const dialog=document.getElementById("sv-room"),open=document.getElementById("sv-room-open");
  const note=text=>el("note").textContent=text;
  const peers=new Map(), me=crypto.getRandomValues(new Uint32Array(1))[0]||1;
  let room,user,host,online=false,ready=false,city,hero,swap,link,trip,stage="prontera",lastHello=0;
  let lastLook;
  let pending,launching=false,outbox=Promise.resolve();
  const roster=new Set(),invites=new Map();
  const self=()=>city&&hero?{mid:me,id:me,name:hero.name,user,look:game.look(hero),
    ready,captain:host,stage,free:!swap&&!launching}:null;
  function send(type,body={}){
    const message={...body,type,from:me};
    if(["hello","leave"].includes(type))return room?.send(message);
    const recipient=peers.get(body.to)?.user;
    if(!recipient)return false;
    const sender=user;
    return outbox=outbox.then(async()=>{
      if(client.account?.id!==sender)return false;
      await client.direct(recipient,message);
      return true;
    }).catch(()=>{note("訊息未送達，請稍後重試。");return false});
  }
  // A single public presence update reaches every newcomer. Coalesce
  // bursts of replies and costume edits, never trade or leave messages.
  let helloTimer;
  function cancelHello(){
    clearTimeout(helloTimer);helloTimer=undefined;
  }
  function queueHello(){
    if(helloTimer!==undefined||!online||!city)return;
    helloTimer=setTimeout(()=>hello(true),140);
  }
  function hello(reply=false){
    cancelHello();
    if(!online||!city)return;
    lastHello=Date.now();
    const player=self();
    lastLook=JSON.stringify(player?.look);
    send("hello",{player,reply});
  }
  function resetTeam(){
    host=pending=null;ready=false;roster.clear();invites.clear();
  }
  function updateTeam(){
    ready=false;
    if(roster.size<2)resetTeam();
    else for(const to of roster)if(to!==me)send("team",{to,ids:[...roster],stage});
    hello();render();
  }
  function forget(id){
    if(city){city.others.get(id)?.destroy();city.others.delete(id)}
    peers.delete(id);invites.delete(id);
    if(swap?.peer.mid===id)cancel("對方已離開");
    if(host===id){resetTeam();note("隊長已離開。");hello()}
    else if(host===me&&roster.delete(id))updateTeam();
    render();
  }
  const team=()=>[...roster].map(id=>id===me?self():peers.get(id));
  const canStart=()=>online&&host===me&&roster.size>1&&team().every(p=>p?.captain===me&&p.free&&p.ready&&p.stage===stage);
  function render(){
    const leader=me===host;
    open.textContent=room?(online?"主城 · "+(peers.size+1)+" 人":"主城連線中"):"主城玩家";
    el("cloud").hidden=!!swap;
    el("invite").hidden=!allowParties;
    el("members").hidden=!allowParties||!host||!!swap;
    el("contact").hidden=!online||!!swap;
    if(!online||swap||!city)return;
    el("list").textContent=team().map(p=>p?(host===p.mid?"隊長 ":"")+p.name+(p.mid===me?"（你）":"")+(p.ready?" ✓":""):"連線中").join("\n");
    el("map").disabled=!leader||launching;
    el("map").value=stage;
    el("ready").textContent=ready?"取消準備":"準備";
    el("leave").disabled=el("ready").disabled=!host||launching;
    el("start").hidden=!leader;
    el("start").disabled=!canStart();
    const target=el("target"),previous=target.value;
    const options=[...peers.values()];
    const signature=JSON.stringify(options.map(p=>[p.name,p.mid]));
    if(target.dataset.list!==signature){
      target.dataset.list=signature;
      target.replaceChildren(...options.map(p=>new Option(p.name,String(p.mid))));
      if(options.some(p=>String(p.mid)===previous))target.value=previous;
    }
    const p=peers.get(Number(target.value));
    el("request").disabled=ready||!p?.free||p.ready||!!request;
    el("invite").disabled=!allowParties||ready||!!pending||!!host&&!leader||!p?.free||!!p.captain||invites.has(p.mid);
  }
  // Keep only an already joined, same-account transport for quick returns.
  // Depart immediately in the roster. No messages or retries while away.
  let idleTimer,idleUntil=0,suspended=false;
  function disconnect(){
    cancelHello();
    clearTimeout(idleTimer);
    idleUntil=0;
    room?.close();
    room=user=null;
    online=false;
  }
  function leave(quick=false){
    cancelHello();
    const reuse=quick===true&&online&&!swap&&!trip&&user===client.account?.id;
    if(swap)cancel("交易已取消");
    if(city)send("leave",{depart:!!trip});
    if(reuse){
      clearTimeout(idleTimer);
      idleUntil=Date.now()+60000;
      idleTimer=setTimeout(disconnect,60000);
    }else disconnect();
    request=null;
    launching=false;resetTeam();city?.clearOthers();peers.clear();render();
  }
  function enter(){
    if(room&&user!==client.account?.id)disconnect();
    if(suspended||room||!city||!client.account)return;
    user=client.account.id;
    function state(connected){
      if(!city){disconnect();return}
      online=connected;
      if(!online){
        resetTeam();city?.clearOthers();peers.clear();
        if(swap)cancel("已斷線，請重新確認");
      }
      note(online?"點選角色或從名單邀請交易。角色位置僅供展示。":"主城連線中…");
      hello();render();
    }
    room=connectRoom(config,client.token,PLAZA,receive,state,{user,receive:data=>{
      const m=data?.message;
      if(online&&city&&m?.to===me&&data.sender&&peers.get(m.from)?.user===data.sender)receivePrivate(m);
    }});
    render();
  }
  open.onclick=()=>{
    if(!city)return;
    enter();
    if(!room)note("請登入雲端帳號，即可加入共用主城。");
    if(allowParties&&!el("map").options.length)for(const [id,name] of game.stages())el("map").add(new Option(name,id));
    render();dialog.showModal();
  };
  el("target").onchange=render;
  el("cloud").onclick=()=>{if(!swap){dialog.close();cloud.open()}};
  if(allowParties){
    el("invite").onclick=()=>{
      const to=Number(el("target").value),ticket=crypto.randomUUID();
      invites.set(to,{ticket,until:Date.now()+30000});
      send("invite",{to,ticket});note("已送出組隊邀請。");render();
    };
    el("leave").onclick=()=>{
      if(host===me){for(const to of roster)if(to!==me)send("disband",{to})}
      else send("drop",{to:host});
      resetTeam();hello();render();note("已離開隊伍。");
    };
  }
  el("close").onclick=()=>swap?cancel("已取消交易"):dialog.close();
  dialog.oncancel=e=>{if(swap){e.preventDefault();cancel("已取消交易")}};
  if(allowParties){
    el("map").onchange=()=>{
      stage=el("map").value;
      updateTeam();
    };
    el("ready").onclick=()=>{
      if(!ready&&(!cloud.ready()||!game.allowed(hero,stage)))return note("請先完成同步、結束續戰並確認關卡條件。");
      ready=!ready;hello();render();
    };
    el("start").onclick=async()=>{
      if(!cloud.ready())return note("請先確認雲端同步狀態。");
      if(!canStart())return;
      const members=team().map(({mid,name,look})=>({mid,name,look}));
      const id=crypto.randomUUID();
      launching=true;render();
      const sent=await Promise.all(members.slice(1).map(p=>send("start",{to:p.mid,id,stage,members})));
      launching=false;
      if(sent.every(Boolean)&&host===me)start(id,members);
      else note("副本通知失敗，請重新組隊。");
      render();
    };
  }
  function start(id,members){
    if(!allowParties)return;
    if(!ready||!city||swap||!sync.linked||!game.allowed(hero,stage)||!matchesRoster(roster,members))return;
    trip={id,members,host};
    ready=false;dialog.close();
    game.start(hero,stage,members);
  }
  function receive(m){
    if(!online||!city||!Number.isSafeInteger(m?.from)||m.from===me)return;
    const id=m.from,p=peers.get(id);
    if(m.type==="hello"){
      const q=m.player;
      if(q?.mid!==id||q.id!==id||!q.look||typeof q.user!=="string"||q.user===user||p&&p.user!==q.user||typeof q.name!=="string")return;
      q.name=q.name.replace(/[<>&"']/g,"").slice(0,24);
      // Each client arranges its own plaza. Never consume coordinates from a peer.
      let seat=p?.seat;
      if(!p){
        const occupied=new Set([...peers.values()].map(peer=>peer.seat));
        seat=0;
        while(occupied.has(seat))seat++;
        const [x,y]=city.spot((seat%2?1:-1)*(110+Math.floor(seat%6/2)*125),320-Math.floor(seat/6)*100);
        city.addOther({id,name:q.name,look:q.look,x,y,f:0});
      }else if(JSON.stringify(q.look)!==JSON.stringify(p.look))city.others.get(id)?.setLook(q.look);
      peers.set(id,{...q,seat,last:Date.now()});
      if(!p&&!m.reply)queueHello();
      if(p&&p.name===q.name&&p.captain===q.captain&&p.stage===q.stage&&p.ready===q.ready&&p.free===q.free)return;
      render();return;
    }
    if(!p)return;
    if(m.type==="leave"){
      if(m.depart)setTimeout(()=>{if(peers.get(id)===p)forget(id)},2500);
      else forget(id);
    }
  }
  function receivePrivate(m){
    if(!allowParties&&!["ask","accept","cancel","decline","offer","poll"].includes(m.type))return;
    const id=m.from,p=peers.get(id);
    if(m.type==="invite"){
      const ok=!host&&!pending&&!swap&&!ready&&confirm(p.name+" 邀請你組隊，是否接受？");
      if(ok){pending={id,until:Date.now()+30000};invites.clear();open.click()}
      send("reply",{to:id,ticket:m.ticket,ok});render();
    }
    if(m.type==="reply"){
      const offer=invites.get(id);
      if(!offer||offer.ticket!==m.ticket||Date.now()>offer.until)return;
      invites.delete(id);
      if(!m.ok||host&&host!==me||pending||launching||swap||ready){note("組隊邀請未成立。");render();return}
      host=me;roster.add(me);roster.add(id);updateTeam();note(p.name+" 已加入隊伍。");
    }
    if(m.type==="team"&&(host===id||pending?.id===id)&&Array.isArray(m.ids)&&m.ids.includes(me)&&m.ids[0]===id){
      pending=null;host=id;ready=false;stage=m.stage;
      roster.clear();for(const mid of m.ids)roster.add(mid);
      hello();render();note("請確認關卡並按準備。");
    }
    if(m.type==="drop"&&host===me&&roster.delete(id))updateTeam();
    if(m.type==="disband"&&host===id){resetTeam();hello();render();note("隊伍已解散。")}
    if(m.type==="start"&&host===id&&stage===m.stage&&/^[a-f0-9-]{36}$/.test(m.id))start(m.id,m.members);
    if(m.type==="ask"){
      if(swap||ready||!cloud.ready())return send("decline",{to:id});
      if(!confirm(p.name+" 想和你交易，是否接受？"))return send("decline",{to:id});
      begin(p,m.ticket);
    }
    if(request?.id===id&&(m.type==="decline"||m.type==="cancel"&&m.ticket===request.ticket)){
      request=null;render();note("對方未接受交易，請確認對方在線且已完成同步。");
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
    if(!cloud.ready())return note("請先完成雲端同步。");
    if(ready)return note("請先取消副本準備。");
    if(!p?.free||p.ready)return;
    request={id,ticket:crypto.randomUUID(),until:Date.now()+30000};
    render();send("ask",{to:id,ticket:request.ticket});note("等待 "+p.name+" 接受邀請…");
  };
  function describe(item){
    if(!item)return "未放入物品";
    try{
      if(item.tradeKind)return game.transfer.label(item);
      const {type,stats,bonuses,slots}=game.details(item);
      return [game.item(item),[...type,...stats].filter(Boolean).join(" · "),
        ...bonuses.map(text=>"✧ "+text),
        slots.length?"卡槽 "+slots.filter(name=>name!=="空槽").length+"/"+slots.length+" · "+slots.join("、"):"無卡槽"
      ].filter(Boolean).join("\n");
    }catch{return "無法讀取裝備，請取消交易。"}
  }
  async function begin(peer,ticket,initiator=false){
    if(!cloud.ready()||!sameTown(peers,peer)||(!peer.free&&!initiator)||ready){
      send("cancel",{ticket,to:peer.mid});return note("請確認雙方在主城並完成雲端同步。");
    }
    request=null;
    const s=swap={peer,ticket,started:Date.now(),version:-1,localVersion:0,until:Date.now()+120000};
    if(!dialog.open)dialog.showModal();
    render();note("正在同步背包…");
    try{
      await sync.upload(true);
      if(swap!==s)return;
      s.base=sync.local();
      if(s.base.identity!==sync.remote.identity)throw Error("本機進度變更，請再試一次。");
      s.items=transferStock(s.base.payload,game.transfer);
      s.cash=JSON.parse(s.base.payload.data[accountKey]).zeny??0;
      s.rev=sync.remote.revision;
      s.chosen=null;
      el("zeny").value="0";
      el("title").textContent="與 "+peer.name+" 交易 · 持有 "+s.cash+" Zeny";
      el("swap").hidden=false;
      note("各自放入物品或 Zeny，確認內容後再交易。");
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
      s.mine={user:client.account.id,item:s.chosen,character:hero.id,zeny:Number(el("zeny").value),rev:s.rev};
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
  el("gear").onclick=()=>{
    const s=swap;
    if(s?.items)pickTransfer(s.items,item=>{
      if(swap===s&&!s.locked&&!s.busy){s.chosen=item;offer()}
    });
  };
  el("zeny").oninput=()=>offer();
  el("cancel").onclick=()=>cancel("交易已取消");
  el("lock").onclick=()=>check("lock");
  el("confirm").onclick=()=>check("confirm");
  function valid(s){
    return online&&city&&sameTown(peers,s.peer)&&sync.linked&&
      sync.remote.revision===s.rev&&sync.local().identity===s.base.identity;
  }
  async function check(action){
    const s=swap;
    if(!s||s.busy||s.cancelling||!s.theirs||!s.mine||action==="view"&&!s.deal)return;
    if(!valid(s))return cancel("對方已離城或存檔已變更，交易中止。");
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
    if(room&&user!==client.account?.id)leave();
    if(!room)return enter();
    if(!sync.linked&&ready){ready=false;hello();render()}
    if(!online||!city)return;
    const now=Date.now();
    for(const [id,v] of invites)if(now>v.until){invites.delete(id);note("組隊邀請已逾時。");render()}
    if(pending&&now>pending.until){pending=null;note("組隊邀請已逾時。");render()}
    if(request&&now>=request.until){request=null;render();note("交易邀請已逾時。")}
    if(now-lastHello>=(swap?8000:townRefreshMs))hello();
    for(const [id,p] of peers)if(now-p.last>townRefreshMs+30000)forget(id);
    if(swap){
      if(now>swap.until||!sameTown(peers,swap.peer)||now-Math.max(swap.started,peers.get(swap.peer.mid)?.last??0)>26000)cancel("對方已離城或交易逾時。");
      else if(swap.locked&&!swap.cancelling&&now>(swap.next??0)){swap.next=now+2500;check("view")}
    }
  },1000);
  window.addEventListener("pagehide",()=>{suspended=true;leave()});
  window.addEventListener("pageshow",()=>{suspended=false;enter()});
  return {
    select(id){
      const p=peers.get(id);
      if(!city||!p)return false;
      open.click();el("target").value=String(id);render();
      note("已選取 "+p.name+"，可邀請交易。");
      return true;
    },
    active:()=>allowParties&&!!trip,
    refreshLook(h){
      if(!city||!hero||hero.id!==h.id)return;
      hero=h;
      const look=JSON.stringify(game.look(hero));
      if(look!==lastLook)queueHello();
    },
    town(c,h){
      clearTimeout(idleTimer);
      if(idleUntil&&Date.now()>=idleUntil)disconnect();
      idleUntil=0;
      city=c;hero=h;ready=false;peers.clear();enter();hello();render();
    },
    exit(){leave(true);city=hero=null;dialog.close()},
    battle(on){
      if(!allowParties||!trip)throw Error("隊伍已解散");
      const members=trip.members.filter(m=>m.mid!==me);
      const seen=new Map(),queue=[];
      let connected=false,lastSend=0;
      const socket=connectRoom(config,client.token,trip.id.replaceAll("-",""),m=>{
        if(m?.trip===trip?.id&&(!m.to||m.to===me)&&members.some(p=>p.mid===m.from))link?.receive(m);
      },ok=>{
        connected=ok;
        on.status(ok?"online":"offline");
        if(ok){
          for(const id of seen.keys())seen.set(id,Date.now());
          transmit("battleJoin");
        }
      });
      const transmit=(type,data={})=>{
        lastSend=Date.now();
        return socket.send({type,from:me,trip:trip.id,...data});
      };
      function flush(){
        while(connected&&queue.length){
          if(!transmit("frames",{frames:queue.slice(0,16)}))break;
          queue.splice(0,16);
        }
      }
      const timer=setInterval(()=>{
        if(!connected)return;
        flush();
        if(Date.now()-lastSend>3000)transmit("pulse");
        for(const [id,last] of seen)if(Date.now()-last>45000){
          seen.delete(id);on.leave(id);
        }
      },100);
      link={
        send(d){if(queue.length>=200)queue.shift();queue.push(d);return true},
        say(text){return transmit("chat",{text})},
        receive(m){
          if(m.type==="battleExit"){seen.delete(m.from);on.leave(m.from);return}
          if(!seen.has(m.from)||m.type==="battleJoin"){
            on.join(members.find(p=>p.mid===m.from));
          }
          seen.set(m.from,Date.now());
          if(m.type==="battleJoin")transmit("battleAck",{to:m.from});
          if(m.type==="frames"&&Array.isArray(m.frames))for(const d of m.frames)on.data(m.from,d);
          if(m.type==="chat")on.chat({name:members.find(p=>p.mid===m.from).name,text:String(m.text).slice(0,200)});
        },
        close(){
          if(link!==this)return;
          clearInterval(timer);flush();transmit("battleExit");socket.close();link=trip=null;
        }
      };
      on.welcome(me,trip.host,[]);
      return link;
    }
  };
}
