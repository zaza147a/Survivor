// Runtime-only presentation data. None of these clocks consume game time or combat RNG.
const survivorPresentation=new WeakMap();
const survivorAudioBuffers=new WeakMap();
const survivorBossSounds=new WeakSet();
const survivorStances=new WeakMap();

function survivorTickNumbers(numbers,dt){
  // Preserve original update order and draw order, even when many expire together.
  const count=numbers.length;
  let removed=0;
  for(let i=count-1;i>=0;i--){
    const n=numbers[i];
    n.update(dt);
    if(n.dead){n.view.destroy({children:true});removed++}
  }
  if(!removed)return;
  let end=0;
  for(let i=0;i<numbers.length;i++){
    const n=numbers[i];
    if(i>=count||!n.dead)numbers[end++]=n;
  }
  numbers.length=end;
}

function survivorVisualQuality(g){
  const base=Be.fxQuality;
  const drop=survivorPresentation.get(g)?.drop??0;
  if(!drop||base==="low")return base;
  return drop>1||base==="mid"?"low":"mid";
}
function survivorPresentationFrame(g){
  if(typeof document==="undefined"||typeof performance==="undefined")return;
  if(typeof survivorHudFrame==="function")survivorHudFrame(g);
  let p=survivorPresentation.get(g);
  if(!p){
    p={last:null,next:0,frames:0,ms:0,drop:0,slow:0,fast:0};
    survivorPresentation.set(g,p);
  }
  if(document.hidden||g.state!=="playing"||g.world3d?.loading){
    p.last=null;
    return;
  }
  const now=performance.now();
  if(now>=p.next){
    p.next=now+200;
    for(const e of g.bosses??[]){
      if(!e.dead&&!e.removed&&e.def?.boss==="mvp"&&!survivorBossSounds.has(e)){
        survivorBossSounds.add(e);
        survivorSoundCue("boss");
      }
    }
  }
  const elapsed=p.last===null?0:now-p.last;
  p.last=now;
  if(!elapsed||elapsed<0||elapsed>=1000){
    p.frames=p.ms=p.slow=p.fast=0;
    return;
  }
  p.ms+=elapsed;p.frames++;
  if(p.ms<1000)return;
  p.fps=1000*p.frames/p.ms;p.ms=p.frames=0;
  const configured=Be.fpsCap&&Be.fpsLimit>0?Math.min(Be.fpsLimit,60):60,limit=typeof survivorFrameLimit==="function"?survivorFrameLimit(configured,true):configured;
  if(survivorUi?.preferences?.adaptiveFx===false||Be.fxQuality==="low"){
    p.drop=p.slow=p.fast=0;
    return;
  }
  p.slow=p.fps<limit*.72?p.slow+1:0;
  p.fast=p.fps>=limit*.9?p.fast+1:0;
  if(p.slow>=2){p.drop=Math.min(Be.fxQuality==="high"?2:1,p.drop+1);p.slow=0}
  if(p.fast>=6){p.drop=Math.max(0,p.drop-1);p.fast=0}
}
function survivorEndPresentation(g){
  if(typeof survivorHudRelease==="function")survivorHudRelease(g);
  survivorPresentation.delete(g);
  survivorStances.delete(g);
  // The parent layer owns the views and destroys them immediately afterwards.
  if(g.fxLayer&&typeof survivorCueLists!=="undefined")survivorCueLists.delete(g.fxLayer);
}

// Short non-musical impact samples. Connect to the existing effects bus, so
// mute, effects volume, focus and the first user gesture remain authoritative.
const survivorAudioTypes={
  hit:[.068,280,65,.10,.63,.115],
  critical:[.135,590,86,.155,.48,.155],
  boss:[.59,134,38,.24,.17,2.5],
  drop:[.37,780,1920,.12,.06,.65]
};
function survivorImpactAudio(g,id,critical){
  if(critical)survivorSoundCue("critical");
  else if(id&&id!==g.basicAttack&&g.loadout?.survivorAttackRanks?.[id])survivorSoundCue("hit");
}
function survivorSoundCue(kind){
  if(typeof H==="undefined"||!H?.ctx||H.silent?.()||typeof document!=="undefined"&&document.hidden||
     typeof survivorUi==="undefined"||survivorUi?.preferences?.impactSounds===false)return;
  const ctx=H.ctx,bus=H.channels?.get("sfx");
  if(!bus||ctx.state!=="running"||bus.gain?.value===0)return;
  const [seconds,high,low,volume,grain,gap]=survivorAudioTypes[kind];
  let s=survivorAudioBuffers.get(ctx);
  if(!s){s={audio:{},next:{},active:0};survivorAudioBuffers.set(ctx,s)}
  if(ctx.currentTime<(s.next[kind]??0)||s.active>=6)return;
  s.next[kind]=ctx.currentTime+gap;
  if(kind==="critical")s.next.hit=ctx.currentTime+.1;
  try{
    if(!s.audio[kind]){
      const b=ctx.createBuffer(1,Math.ceil(seconds*ctx.sampleRate),ctx.sampleRate);
      const samples=b.getChannelData(0);
      let phase=0,seed=31;
      for(let i=0;i<samples.length;i++){
        const t=i/samples.length;
        phase+=Math.PI*2*(low+(high-low)*(1-t)**3)/ctx.sampleRate;
        seed=(Math.imul(seed,1664525)+1013904223)>>>0;
        const pulse=Math.sin(phase)+.25*Math.sin(phase*2.53)+(seed/2147483648-1)*grain;
        samples[i]=volume*pulse*Math.min(1,i/(ctx.sampleRate*.002))*(1-t)**3;
      }
      s.audio[kind]=b;
    }
    const src=ctx.createBufferSource();
    src.buffer=s.audio[kind];src.connect(bus);
    src.onended=()=>{src.disconnect();s.active--;src.onended=null};
    src.start();s.active++;
  }catch{/* A closing audio device cannot interrupt combat. */}
}

// Read only the carried attack weapons. Never call aim(), which may spend a
// proc or change combat state. Prefer explicit order, then the active rune.
function survivorPreferredDistance(g){
  const mode=g.towerRun?.mode??survivorUi?.preferences?.mode;
  if((mode!=="smart"&&mode!=="hunt")||survivorUi?.preferences?.adaptiveRange===false)return;
  const prev=survivorStances.get(g);
  if(prev&&prev.at<=g.time&&g.time-prev.at<.35&&prev.count===g.weapons.length)return prev.band;
  const rules=g.loadout?.survivorCastRules;
  let chosen,rank=Infinity;
  for(const w of g.weapons){
    const basic=w.id===g.basicAttack;
    if(!basic&&!g.loadout?.survivorAttackRanks?.[w.id])continue;
    const priority=rules?.[basic?"basic":w.id]?.priority;
    const order=priority>0?priority:basic?Infinity:g.runes?.ids?.has(w.id)?Number.MAX_SAFE_INTEGER-1:Number.MAX_SAFE_INTEGER;
    if(!chosen||order<rank){chosen=w;rank=order}
  }
  if(!chosen)return;
  const magic=survivorRenewal[chosen.id]?.magic===true;
  const reach=typeof chosen.reach==="function"?chosen.reach(g):g.stats?.atkRange;
  if(!(reach>0)||!Number.isFinite(reach))return;
  const distance=Math.max(8,Math.min(reach-6,reach<=116?55:Math.min(magic?260:310,reach*(magic ? .77 : .84))));
  const band={max:distance,min:distance>100?distance*(magic ? .62 : .48):0};
  survivorStances.set(g,{at:g.time,count:g.weapons.length,band});
  return band;
}

function survivorOptionsError(){
  if(typeof document==="undefined")return;
  let box=document.getElementById("solo-write-error");
  if(!box){
    box=document.createElement("button");box.id="solo-write-error";box.type="button";
    box.className="ro-btn";box.setAttribute("role","alert");
    box.style.cssText="position:fixed;z-index:2147483600;bottom:8%;left:50%;transform:translateX(-50%);max-width:88vw;white-space:normal;padding:12px 18px;background:#7d2332;color:#fff;line-height:1.6";
    box.onclick=()=>box.remove();
  }
  box.textContent="設定未儲存，請檢查瀏覽器的可用空間或儲存權限，再重新操作。點此關閉";
  const dialog=document.getElementById("solo-card-dialog");
  (document.querySelector("dialog[open]:last-of-type")??(dialog?.open?dialog:document.body)).append(box);
  if(dialog?.open)queueMicrotask(()=>{if(dialog.open)survivorRenderSkillOptions()});
}

function survivorMountPlayOptions(){
  if(typeof survivorHudMount==="function")survivorHudMount();
  const pane=document.getElementById("solo-play-options");
  if(!pane)return;
  const caption=pane.querySelector("summary"),note=pane.querySelector("output"),undo=pane.querySelector("button");
  const subject=()=>{
    const c=survivorSkillOptionsContext().character;
    return c?[c,Oc(c).id]:[];
  };
  const refresh=()=>{
    const [c,id]=subject(),info=c&&survivorUi.undoInfo(c,id);
    const frame=typeof W!=="undefined"&&W?survivorPresentation.get(W):null;
    caption.textContent="戰鬥偏好與設定復原"+(frame?.fps?"　"+Math.round(frame.fps)+" FPS · "+({low:"低",mid:"中",high:"高"}[survivorVisualQuality(W)]??""):"");
    for(const el of pane.querySelectorAll("[data-play]"))el.checked=survivorUi.preferences[el.dataset.play]!==false;
    undo.disabled=!info;
    note.textContent=info?"可復原 "+new Date(info.time).toLocaleTimeString("zh-TW",{hour12:false})+" · "+info.areas.join("、")+" · "+
      [info.skills?"技能":"",info.shared?"選卡與寶箱（同職業共用）":""].filter(Boolean).join("、"):"此職業目前沒有可復原的變更。";
  };
  pane.ontoggle=()=>{if(pane.open)refresh()};
  document.getElementById("solo-card-dialog").addEventListener("close",()=>{pane.open=false});
  window.addEventListener("survivor-save-changed",e=>{if(pane.open&&e.detail==="survivor-solo.automation.v1")refresh()});
  for(const el of pane.querySelectorAll("[data-play]"))el.onchange=()=>{
    if(survivorUi.update({[el.dataset.play]:el.checked})&&el.dataset.play==="impactSounds"&&el.checked)survivorSoundCue("critical");
    refresh();
  };
  undo.onclick=()=>{
    const [c,id]=subject();
    if(!c||!survivorUi.undoInfo(c,id))return refresh();
    if(!confirm(note.textContent+"\n只復原這次設定變更。裝備、物品與角色進度會保持原狀。"))return;
    if(survivorUi.undo(c,id))survivorRenderSkillOptions();
    refresh();
  };
}
