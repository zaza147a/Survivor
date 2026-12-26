// Only the current attempt may install a city or dismiss its loading overlay.
let survivorTownAttempt=null;
async function os(id,destination){
  if(destination===customCity.id&&!customCity.enabled)return;
  if(survivorResumeOffline())return;
  if(survivorTownAttempt)return;
  const attempt=survivorTownAttempt={phase:"主城資料",custom:destination===customCity.id&&st(id)?.newPayonEnabled===true};
  const overlay=document.getElementById("loading"),label=overlay.querySelector(".loading-text");
  const ring=overlay.querySelector(".loading-ring");
  overlay.querySelector(".town-recovery")?.remove();
  ring.hidden=false;
  let timer;
  try{
    if(attempt.custom){
      const current=ce;
      attempt.owner=await customAuthorize(id);
      if(current!==ce||ce&&pc!==id)return;
      if(!attempt.owner){
        if(ce)return customDenied();
        attempt.custom=false;
      }
    }
    const deadline=new Promise((_,reject)=>{
      timer=setTimeout(()=>reject(new Error("Town entry timed out")),55000);
    });
    await Promise.race([survivorEnterTown(id,attempt),deadline]);
    if(attempt.city&&ce===attempt.city)window.dispatchEvent(new Event("survivor-town-ready"));
  }catch(error){
    console.error("Prontera",attempt.phase,error);
    if(attempt.city&&ce===attempt.city)Ws();
    ring.hidden=true;
    label.textContent=attempt.phase+"載入失敗，請重試或返回選角。";
    const actions=document.createElement("div");
    actions.className="town-recovery";
    actions.style.cssText="display:flex;gap:12px;margin-top:14px;pointer-events:auto";
    for(const [text,run] of [["重新進入",()=>os(id,destination)],["返回選角",()=>{Ws();ve("loading");jc()}]]){
      const button=document.createElement("button");
      button.type="button";
      button.textContent=text;
      button.style.cssText="background:white;color:#284486;padding:10px 16px;border:1px solid #5b79bf;border-radius:10px;cursor:pointer";
      button.onclick=()=>{actions.remove();ring.hidden=false;run()};
      actions.append(button);
    }
    overlay.append(actions);
    gt("loading");
  }finally{
    clearTimeout(timer);
    if(survivorTownAttempt===attempt)survivorTownAttempt=null;
  }
}
