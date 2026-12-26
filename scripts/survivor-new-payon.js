// Town-only extension. Character settings control visibility, never authorization.
// Keep the village data independent of the character's custom-stage setting.
const customCity=Object.freeze({id:"custom_payon",name:"新斐楊",map:"custom_payon",enabled:false});
function customAccount(){
  return typeof survivorCloud==="undefined"?null:survivorCloud;
}
function customPlayer(){
  return customAccount()?.verifiedPlayer?.()||null;
}
async function customAuthorize(id){
  const cloud=customAccount(),user=customPlayer();
  if(!user||st(id)?.newPayonEnabled!==true)return null;
  try{
    const token=await cloud.client.token();
    if(user!==customPlayer())return null;
    const res=await fetch("/gate/custom",{method:"POST",cache:"no-store",redirect:"error",
      headers:{"X-Survivor":"1",Authorization:"Bearer "+token},signal:AbortSignal.timeout(12000)});
    if(!res.ok||(await res.json()).user!==user)return null;
    return user===customPlayer()&&st(id)?.newPayonEnabled===true?user:null;
  }catch{return null}
}
function customDenied(){
  qe("渡橋使者","請確認帳號登入及連線狀態，並為此角色開啟自創模式。",[{label:"確定"}]);
}
window.addEventListener("survivor-session-ready",()=>{
  if(!customPlayer())document.getElementById("custom-setting")?.remove();
  if(!ce||!pc)return;
  if(!ce.customCity)customTownRegister(pc);
  else if(ce.customPlayer!==customPlayer()&&!survivorTownAttempt)os(pc);
});
function customPlace(name,street){
  document.querySelector("#lobby-place b").textContent=name;
  document.querySelector("#lobby-place small").textContent=street;
}
function customRemoveGate(town,key){
  const i=town.npcs.findIndex(n=>n.id===key);
  if(i<0)return;
  const [npc]=town.npcs.splice(i,1);
  if(town.near===npc){town.near=null;town.prompt.classList.add("hidden")}
  if(town.talkTo===npc){town.talkTo=null;town.movePath=null}
  npc.label.remove();npc.view.parent?.removeChild(npc.view);
  npc.view.destroy({children:true});
}
function customOpenOptions(){
  document.getElementById("custom-setting")?.remove();
  const id=pc,town=ce,owner=customPlayer();
  if(!owner||!town||!id||!st(id))return;
  const setting=document.createElement("label");
  setting.id="custom-setting";setting.className="opt-row opt-check";
  setting.innerHTML='<span><b>自創模式</b><small>在天津顯示渡橋使者、世界首領 B 使者與勳章強化師，僅套用於此角色。</small></span><input type="checkbox" id="custom-enabled"><i class="opt-switch"></i>';
  const input=setting.querySelector("input");
  input.checked=st(id).newPayonEnabled===true;
  input.onchange=()=>{
    const c=st(id);
    if(ce!==town||pc!==id||owner!==customPlayer()||!c||survivorTownAttempt||X0){
      input.checked=c?.newPayonEnabled===true;return;
    }
    c.newPayonEnabled=input.checked;
    io(c);
    if(!town.customCity)customTownRegister(id);
    else if(!input.checked){mh();os(id)}
  };
  document.getElementById("opt-body").before(setting);
}
function customTownRegister(id){
  customPlace("天津","城門大街");
  const town=ce,owner=customPlayer();
  const valid=()=>town===ce&&pc===id&&owner===customPlayer()&&st(id)?.newPayonEnabled===true;
  const portals=[
    ["customGate","npc_princess","渡橋使者","極限連戰",c=>survivorOpenRaidPicker(c,(hero,stage)=>{
      if(valid())Hg(hero,stage);
    },gauntletRaid())],
    ["customWorld","npc_knight","世界首領 B 使者","挑戰世界首領 B",c=>worldLobby(c,true)],
    ["customMedals","npc_bishop","勳章強化師","勳章強化",()=>gauntletUpgrades(id,valid)]
  ];
  for(const [key,sprite,name,action,open] of portals){
    if(!owner||!valid()||town.customPlayerId!==owner)customRemoveGate(town,key);
    if(!owner||!valid()||town.npcs.some(n=>n.id===key))continue;
    town.addNpc(key,sprite,name,action,0,0,7,async()=>{
      if(!valid()||coffeeTraining||town.customBusy||document.querySelector("#gauntlet-upgrades,dialog.infinite-tower[open]"))return;
      if(ce.inParty()||(typeof survivorParty!=="undefined"&&survivorParty?.active()))
        return qe(name,"請先離開隊伍。",[{label:"確定"}]);
      town.customBusy=true;
      try{
        const user=await customAuthorize(id);
        if(!valid())return;
        if(!user)return customDenied();
        open(st(id));
      }finally{town.customBusy=false}
    });
  }
  town.customPlayerId=owner;
}
function customInstallCity(town,id,owner){
  if(!owner||owner!==customPlayer()||st(id)?.newPayonEnabled!==true)throw Error("新斐楊入城權限已失效");
  town.customCity=customCity.id;
  town.customPlayer=owner;
  pc=id;Fv=false;
  document.body.classList.add("in-lobby");
  customPlace(customCity.name,"宮前廣場");
  const {zoom,targetZoom}=ut;
  ut.zoom=ut.targetZoom=0;
  town.cleanup.push(()=>{ut.zoom=zoom;ut.targetZoom=targetZoom});
  town.addNpc("customReturn","npc_kafra","渡橋使者","返回天津",-178,48,7,()=>{
    qe("渡橋使者","要回天津嗎？",[{label:"離開"},{label:"返回天津",primary:true,run:()=>{
      if(ce===town&&pc===id)os(id);
    }}]);
  });
  town.addNpc("payonGuide","npc_knight","關卡引導員","詢問關卡",178,48,1,()=>{
    if(ce===town&&pc===id)qe("關卡引導員","歡迎來到新斐楊。目前尚無開放的關卡。",[{label:"離開"}]);
  });
  document.getElementById("lobby-char").onclick=()=>A3(id);
  document.getElementById("lobby-switch").onclick=()=>{Ws();jc()};
  ve("loading");
}
