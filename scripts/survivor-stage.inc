// Asset retries never repeat the run transaction. Late loads can only warm caches.
async function survivorStageAssets(id,name,map,load,timeout=45000){
  const overlay=document.getElementById("loading");
  const ring=overlay.querySelector(".loading-ring"),label=overlay.querySelector(".loading-text");
  let attempt=0;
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
    const retry=await survivorWaitForAssets(label,label.textContent,attempt++);
    ring.hidden=false;
    if(!retry){ve("loading");void os(id);return null}
  }
}

async function survivorLoadBattleSheets(manager,sceneSheets,ids=sceneSheets){
  // Start alongside terrain and character downloads. Never delay a ready scene
  // more than 350ms for optional audio, even if a request stalls.
  const priority=sceneSheets.length?sceneSheets:ids;
  const audio=typeof H!=="undefined"&&H.warmScene?.(priority,true);

  const pending=[...new Set(ids)].filter(id=>manager.sheetInfo(id)?.loaded===false);
  await manager.loadSheets(pending);
  // A lazy texture may resolve without an image after a failed download.
  const missing=pending.filter(id=>!manager.sheetInfo(id)?.loaded);
  if(missing.length)throw Error("Missing textures: "+missing.join(","));
  await survivorPrimeBattleTextures(manager,priority);
  if(audio){
    let timer;
    try{await Promise.race([audio,new Promise(resolve=>{timer=setTimeout(resolve,350)})])}
    catch(error){console.warn("Scene audio",error)}
    finally{clearTimeout(timer)}
  }
}

function survivorWaitForAssets(label,message,attempt){
  const seconds=Math.min(30,2**Math.min(attempt,5));
  label.textContent=message+"，"+seconds+" 秒後自動重試（第 "+(attempt+1)+" 次）";
  const actions=document.createElement("div");
  actions.className="town-recovery";
  actions.style.cssText="display:flex;gap:12px;margin-top:14px;pointer-events:auto";
  label.after(actions);
  return new Promise(resolve=>{
    const done=next=>{
      clearTimeout(timer);
      window.removeEventListener("online",online);
      actions.remove();
      if(next)label.textContent="正在重新載入…";
      resolve(next);
    };
    const online=()=>done(true);
    const timer=setTimeout(online,seconds*1000);
    window.addEventListener("online",online);
    for(const [text,value] of [["重新載入",true],["返回主城",false]]){
      const button=document.createElement("button");
      button.type="button";
      button.textContent=text;
      button.className="ro-btn";
      button.onclick=()=>done(value);
      actions.append(button);
    }
  });
}

// The map UI never needs a full animation sheet for a small portrait.
function survivorMapFace(id,size=60){
  const atlas=re.manifest.mapFaces;
  const index=atlas?.ids[Xe[id]?.sprite??id];
  if(!Number.isInteger(index)){
    const src=Tt(id);
    return src?`<img alt="" src="${src}">`:"?";
  }
  const x=index%atlas.cols,y=Math.floor(index/atlas.cols);
  return `<span aria-hidden="true" style="display:block;width:${size}px;height:${size}px;image-rendering:pixelated;background:url('assets/${atlas.file}') -${x*size}px -${y*size}px / ${atlas.cols*size}px ${atlas.rows*size}px no-repeat"></span>`;
}

// Prime only the first few battle sheets, while the loading screen is still visible.
// The normal renderer handles unsupported backends, background tabs and slow uploads.
async function survivorPrimeBattleTextures(manager,ids){
  const textures=typeof Es!=="undefined"&&Es.renderer?.texture;
  if(!textures?.initSource||document.hidden||typeof requestAnimationFrame!=="function")return;
  const started=performance.now(),seen=new Set();
  let slice=started;
  for(const id of ids){
    if(document.hidden||seen.size>=8||performance.now()-started>120)return;
    const source=manager.sheetInfo(id)?.frames?.[0]?.source;
    if(!source||seen.has(source))continue;
    seen.add(source);
    try{textures.initSource(source)}catch{return}
    if(performance.now()-slice>=4){
      await new Promise(resolve=>setTimeout(resolve,0));
      slice=performance.now();
    }
  }
}
