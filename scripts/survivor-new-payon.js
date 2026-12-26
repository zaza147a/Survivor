// Town-only extension. Character settings control visibility, never authorization.
// Keep the village data independent of the character's custom-stage setting.
const customCity=Object.freeze({id:"custom_payon",name:"新斐楊",map:"custom_payon",enabled:false});
function customAccount(){
  return typeof survivorCloud==="undefined"?null:survivorCloud;
}
function customOwner(){
  return customAccount()?.owner?.()||null;
}
async function customAuthorize(id){
  const cloud=customAccount(),user=customOwner();
  if(!user||st(id)?.newPayonEnabled!==true)return null;
  try{
    const token=await cloud.client.token();
    if(user!==customOwner())return null;
    const res=await fetch("/gate/custom",{method:"POST",cache:"no-store",redirect:"error",
      headers:{"X-Survivor":"1",Authorization:"Bearer "+token},signal:AbortSignal.timeout(12000)});
    if(!res.ok||(await res.json()).user!==user)return null;
    return user===customOwner()&&st(id)?.newPayonEnabled===true?user:null;
  }catch{return null}
}
function customDenied(){
  qe("渡橋使者","目前僅開放遊戲擁有者進入新斐楊，請確認登入及連線狀態。",[{label:"確定"}]);
}
window.addEventListener("survivor-owner-ready",()=>{
  if(!customOwner())document.getElementById("custom-setting")?.remove();
  if(!ce||!pc)return;
  if(!ce.customCity)customTownRegister(pc);
  else if(ce.customOwner!==customOwner()&&!survivorTownAttempt)os(pc);
});
function customPlace(name,street){
  document.querySelector("#lobby-place b").textContent=name;
  document.querySelector("#lobby-place small").textContent=street;
}
function customRemoveGate(town){
  const i=town.npcs.findIndex(n=>n.id==="customGate");
  if(i<0)return;
  const [npc]=town.npcs.splice(i,1);
  if(town.near===npc){town.near=null;town.prompt.classList.add("hidden")}
  if(town.talkTo===npc){town.talkTo=null;town.movePath=null}
  npc.label.remove();npc.view.parent?.removeChild(npc.view);
  npc.view.destroy({children:true});
}
function customOpenOptions(){
  document.getElementById("custom-setting")?.remove();
  const id=pc,town=ce,owner=customOwner();
  if(!owner||!town||!id||!st(id))return;
  const setting=document.createElement("label");
  setting.id="custom-setting";setting.className="opt-row opt-check";
  setting.innerHTML='<span><b>自創模式</b><small>在天津顯示新關卡的入場 NPC「渡橋使者」，僅套用於此角色。</small></span><input type="checkbox" id="custom-enabled"><i class="opt-switch"></i>';
  const input=setting.querySelector("input");
  input.checked=st(id).newPayonEnabled===true;
  input.onchange=()=>{
    const c=st(id);
    if(ce!==town||pc!==id||owner!==customOwner()||!c||survivorTownAttempt||X0){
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
  const town=ce,owner=customOwner();
  if(!owner||pc!==id||st(id)?.newPayonEnabled!==true){customRemoveGate(town);return}
  if(town.npcs.some(n=>n.id==="customGate"))return;
  const valid=()=>town===ce&&pc===id&&owner===customOwner()&&st(id)?.newPayonEnabled===true;
  town.addNpc("customGate","npc_princess","渡橋使者","新關卡入場",-372,279,7,()=>{
    if(!valid())return;
    qe("渡橋使者","這裡是新關卡的入口。關卡尚未開放，請稍後再來。",[{label:"離開"}]);
  });
}
function customInstallCity(town,id,owner){
  if(!owner||owner!==customOwner()||st(id)?.newPayonEnabled!==true)throw Error("新斐楊入城權限已失效");
  town.customCity=customCity.id;
  town.customOwner=owner;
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
