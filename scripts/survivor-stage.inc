// Asset retries never repeat the run transaction. Late loads can only warm caches.
async function survivorStageAssets(id,name,map,load,timeout=45000){
  const overlay=document.getElementById("loading");
  const ring=overlay.querySelector(".loading-ring"),label=overlay.querySelector(".loading-text");
  for(;;){
    const pending=new Set(["角色","地圖","怪物","特效"]);
    let timer,slow,effectTimer,failed,active=true;
    const cancel=document.createElement("button");
    cancel.type="button";
    cancel.textContent="返回主城";
    cancel.style.cssText="background:white;color:#284486;margin-top:14px;padding:10px 16px;border:1px solid #5b79bf;border-radius:10px;cursor:pointer;pointer-events:auto";
    const leave=new Promise(resolve=>{cancel.onclick=()=>resolve(null)});
    const progress=()=>{
      if(active&&cancel.isConnected)label.textContent=name+" · 正在載入"+[...pending].join("、");
    };
    slow=setTimeout(()=>{overlay.append(cancel);progress()},6000);
    label.textContent="正在進入"+name+"…";
    try{
      const deadline=new Promise((_,reject)=>{
        timer=setTimeout(()=>reject(Error("Stage assets timeout")),timeout);
      });
      const assets=[...pending].map((key,index)=>Promise.resolve().then(load[index]).then(value=>{
        pending.delete(key);progress();
        return value;
      },error=>{if(key!=="特效")failed=key;throw error}));
      // Effects are optional. Keep warming their existing cache in the background.
      assets[3]=Promise.race([assets[3].catch(error=>console.warn("Effect preload",error)),
        new Promise(resolve=>{effectTimer=setTimeout(()=>{pending.delete("特效");resolve()},2000)})]);
      const result=await Promise.race([Promise.all(assets),deadline,leave]);
      if(!result){ve("loading");void os(id)}
      return result;
    }catch(error){
      const phase=failed||[...pending].join("、");
      console.warn("Stage assets",name,phase,error);
      if(pending.has("地圖")&&!re.maps.has(map))re.mapLoads.delete(map);
      ring.hidden=true;
      label.textContent=name+" · "+phase+(failed?"載入失敗":"載入逾時");
    }finally{
      active=false;
      cancel.remove();
      clearTimeout(slow);
      clearTimeout(effectTimer);
      clearTimeout(timer);
    }
    const actions=document.createElement("div");
    actions.className="town-recovery";
    actions.style.cssText="display:flex;gap:12px;margin-top:14px;pointer-events:auto";
    const retry=await new Promise(resolve=>{
      for(const [text,value] of [["重新載入",true],["返回主城",false]]){
        const button=document.createElement("button");
        button.type="button";
        button.textContent=text;
        button.style.cssText="background:white;color:#284486;padding:10px 16px;border:1px solid #5b79bf;border-radius:10px;cursor:pointer";
        button.onclick=()=>resolve(value);
        actions.append(button);
      }
      overlay.append(actions);
    });
    actions.remove();
    ring.hidden=false;
    if(!retry){ve("loading");void os(id);return null}
  }
}
