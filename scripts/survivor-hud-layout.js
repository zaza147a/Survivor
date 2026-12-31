// The HUD is a view of the active run. Neither edits nor warning display own
// timers, game state, targets or attack decisions.
const survivorHudNames={"basic-info":"角色與血量",buffs:"增益圖示",skillbar:"技能列",runitems:"寶箱物品", "boss-bar":"首領血量"};
let survivorHudView;

function survivorHudGame(){
 return (typeof coffeeTraining!=="undefined"&&coffeeTraining?.game)||(typeof W!=="undefined"&&W)||null;
}
function survivorHudApply(view,layout){
 // CSS positions and transform origins share the same fraction. 100% means
 // "right edge against the viewport", even after rotation or a zoom change.
 for(const key of Object.keys(survivorHudNames)){
  const el=document.getElementById(key);
  if(!el)continue;
  const row=layout?.[key],placed=Number.isFinite(row?.x)&&Number.isFinite(row?.y);
  el.toggleAttribute("data-sv-hidden",!!row?.hidden);
  el.toggleAttribute("data-sv-position",placed);
  el.toggleAttribute("data-sv-zoom",!!row?.size||placed);
  for(const [name,value] of [["--sv-x",placed?row.x+"%":null],["--sv-y",placed?row.y+"%":null],
      ["--sv-size",row?.size?row.size/100:null],["--sv-alpha",row?.opacity?row.opacity/100:null]]){
   if(value===null)el.style.removeProperty(name);else el.style.setProperty(name,String(value));
  }
  el.toggleAttribute("data-sv-alpha",!!row?.opacity);
 }
 view.contrast=!!layout?.contrast;
 view.alerts.toggleAttribute("data-contrast",view.contrast);
}
function survivorHudMount(){
 const host=document.getElementById("hud"),panel=document.getElementById("solo-battle-options");
 if(!host||!panel||survivorHudView||!document.head)return;
 const css=document.createElement("style");
 css.textContent=`
 #sv-hud-dock{display:grid;grid-template-columns:1.4fr 1fr;gap:3px;position:sticky;top:-5px;background:#edf3ff;z-index:2}
 #hud #solo-battle-options:is(.tower-controls,.party-cards) > #sv-hud-dock{display:grid!important}
 #sv-hud-dock button{min-height:32px;border-radius:6px;font:700 12px system-ui;padding:2px;border:1px solid #98afd0;color:#134887;background:linear-gradient(#fff,#dbeaff);cursor:pointer;touch-action:manipulation}
 #sv-hud-dock button:active{background:#c8dcff}
 #sv-hud-dock button:first-child{background:#255499;color:white;border-color:#224683}
 #hud>[data-sv-hidden]{display:none!important}
 #hud>[data-sv-alpha]{opacity:var(--sv-alpha)}
 #hud>[data-sv-zoom]{zoom:calc(var(--ui,1)*var(--sv-size,1));box-sizing:border-box;max-width:calc((100dvw - 8px) / var(--ui,1) / var(--sv-size,1))!important}
 #hud>[data-sv-position]{left:var(--sv-x)!important;top:var(--sv-y)!important;right:auto!important;bottom:auto!important;transform:translate(calc(-1 * var(--sv-x)),calc(-1 * var(--sv-y)))!important}
 #hud>:is(#skillbar,#runitems,#buffs)[data-sv-zoom]{width:max-content;overflow-x:auto}
 #hud>#boss-bar:not([data-sv-zoom]){max-width:calc((100dvw - 10px) / var(--ui,1))}
 #hud>#minimap:has(#solo-battle-options:not([hidden])),#hud>#timer-box{z-index:3}
 #sv-hud-edges,#sv-hud-alerts{position:absolute;zoom:1!important;pointer-events:none;user-select:none}
 #sv-hud-edges{inset:0;width:100%;height:100%}
 #sv-hud-alerts{z-index:4;top:clamp(145px,23%,220px);left:50%;transform:translateX(-50%);display:grid;gap:4px;width:min(306px,55%);font:700 14px/1.3 system-ui;font-variant-numeric:tabular-nums}
 #sv-hud-alerts div{--tone:#a7ebff;display:flex;gap:8px;align-items:center;padding:6px 9px;background:#10243bf2;color:white;border-radius:8px;border:1px solid var(--tone);border-left-width:5px;box-shadow:0 2px 6px #050d1a66}
 #sv-hud-alerts div[data-level="1"]{--tone:#ffda71}
 #sv-hud-alerts div[data-level="2"]{--tone:#ffac71}
 #sv-hud-alerts div[data-level="3"]{--tone:#ffc1cd;background:#731536f7}
 #sv-hud-alerts[data-contrast] div{background:#000;border-width:2px;color:#fff}
 #sv-hud-alerts[data-contrast] div:is([data-level="2"],[data-level="3"]){background:#fff346;--tone:#101526;color:#000;border-color:#000;outline:2px solid #fff}
 #sv-hud-alerts b,#sv-hud-alerts strong{color:var(--tone);white-space:nowrap}
 #sv-hud-alerts span{flex:1;overflow-wrap:anywhere}
 #sv-hud-editor{position:fixed;inset:auto 0 max(9px,env(safe-area-inset-bottom));margin:auto;width:min(530px,96vw);max-width:none;max-height:calc(100dvh - 22px);box-sizing:border-box;overflow:auto;overscroll-behavior:contain;padding:12px;color:#193e71;background:#f2f7ff;border:1px solid #89abde;border-radius:14px;font:600 14px/1.45 system-ui;box-shadow:0 4px 24px #14284f59}
 #sv-hud-editor[data-top]{inset:max(9px,env(safe-area-inset-top)) 0 auto}
 #sv-hud-editor::backdrop{background:#07173519}
 #sv-hud-editor header,#sv-hud-editor nav,#sv-hud-editor footer,#sv-hud-editor label{display:flex;gap:7px;align-items:center}
 #sv-hud-editor :is(select,button){border:1px solid #96b2d9;border-radius:7px;background:#fff;color:#204881;min-height:36px;padding:4px 9px;font:inherit;cursor:pointer;touch-action:manipulation}
 #sv-hud-editor header b{font-size:17px;flex:1}
 #sv-hud-editor :is(nav,footer){margin-top:9px;flex-wrap:wrap}
 #sv-hud-editor select{flex:1;font-size:16px;max-width:100%}
 #sv-hud-editor input{margin:0;accent-color:#245aaf}
 #sv-hud-editor input[type=checkbox]{width:20px;height:20px}
 #sv-hud-editor input[type=range]{min-width:45px;flex:1;width:100%;height:34px}
 #sv-hud-editor section{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));column-gap:14px;margin:7px 0}
 #sv-hud-editor output{text-align:right;min-width:42px;font:600 13px system-ui;font-variant-numeric:tabular-nums;color:#1c5799}
 #sv-hud-editor footer button:last-child{color:white;background:#285da7;min-width:70px}
 #sv-hud-editor footer label{margin-right:auto}
 #sv-hud-editor small{display:block;font-size:12px;color:#546783;font-weight:500}
 #sv-hud-editor [role=status]:not(:empty){margin-top:8px;color:#a32634}
 #sv-hud-editor [data-dock]{margin-left:auto}
 @media(max-width:720px),(max-height:500px){
  #sv-hud-dock{grid-template-columns:repeat(2,minmax(37px,1fr))}
  #sv-hud-dock span{display:none}
  #hud #solo-battle-options.tower-controls{width:auto;left:-1px}
  #hud>#boss-bar:not([data-sv-position]){left:8px;transform:none;width:min(440px,calc(100vw / var(--ui,1) - 142px));top:117px}
  #hud #solo-battle-options.tower-controls :is(#solo-crow-controls,select){min-width:0}
  #hud #solo-crow-controls>div{flex-direction:column}
  #hud #solo-crow-controls button{white-space:normal;min-width:0;min-height:32px;line-height:1.35;padding:3px}
  #sv-hud-alerts{top:clamp(154px,25%,185px);width:min(278px,calc(100% - 136px));left:8px;transform:none;font-size:13px}
  #sv-hud-alerts div{gap:5px;padding:5px 6px}
  #hud:has(#solo-battle-options:not([hidden])) #timer-box{top:auto;bottom:max(104px,env(safe-area-inset-bottom))}
  #hud #solo-battle-options{max-height:max(78px,calc(100dvh / var(--ui,1) - 100% - 273px))}
 }
 @media(max-width:480px){
  #sv-hud-editor section{grid-template-columns:1fr}
  #sv-hud-editor :is(select,button){padding:4px 7px}
  #sv-hud-editor{font-size:13px;padding:10px}
  #sv-hud-editor footer{gap:5px}
  #sv-hud-editor header b{font-size:16px}
 }
 @media(max-height:530px){
  #hud:has(#solo-battle-options:not([hidden])) #timer-box{top:6px;bottom:auto;left:54%;transform:translateX(-50%);right:auto}
  #hud #solo-battle-options{max-height:max(62px,calc(100dvh / var(--ui,1) - 100% - 26px))}
  #sv-hud-alerts{top:auto;bottom:76px}
  #sv-hud-editor{padding:8px}
  #sv-hud-editor section{margin:4px 0}
 }
 `;
 document.head.append(css);
 const dock=document.createElement("div");
 dock.id="sv-hud-dock";
 dock.innerHTML='<button type="button" aria-label="戰鬥資訊"><span>戰鬥</span>資訊</button><button type="button" aria-label="調整戰鬥介面">介面</button>';
 panel.prepend(dock);
 const alerts=document.createElement("div");
 alerts.id="sv-hud-alerts";
 const edges=document.createElement("canvas");
 edges.id="sv-hud-edges";edges.hidden=true;edges.setAttribute("aria-hidden","true");
 host.prepend(edges);host.append(alerts);
 const view=survivorHudView={alerts,edges,layout:survivorUi.preferences.hudLayout};
 dock.firstElementChild.onclick=()=>{
  const g=survivorHudGame();
  if(g&&typeof survivorInspectBattle==="function")survivorInspectBattle(g);
 };
 dock.lastElementChild.onclick=()=>survivorHudEditor(view);
 survivorHudApply(view,view.layout);
}

function survivorHudEditor(view){
 if(view.editor)return;
 const panel=document.createElement("dialog");
 panel.id="sv-hud-editor";panel.setAttribute("aria-label","調整戰鬥介面");
 panel.innerHTML=`<header><b>戰鬥介面</b><button type="button" data-dock>移至上方</button><button type="button" data-reset>全部重設</button></header>
 <nav><select aria-label="調整面板"></select><label><input type="checkbox" data-visible>顯示</label><button type="button" data-default>原始配置</button></nav>
 <section></section><small>位置依可用空間調整。戰鬥會繼續，首領預警會保留。</small>
 <footer><label><input type="checkbox" data-contrast>高對比預警</label><button type="button" data-cancel>取消</button><button type="button" data-save>儲存</button></footer>
 <div role="status"></div>`;
 const at=q=>panel.querySelector(q),select=at("select"),visible=at("[data-visible]"),contrast=at("[data-contrast]");
 for(const [key,title] of Object.entries(survivorHudNames))select.add(new Option(title,key));
 let changes=structuredClone(survivorUi.preferences.hudLayout??{});
 const sliders={};
 const position=()=>{
  const b=document.getElementById(select.value)?.getBoundingClientRect();
  const percent=(start,total,used)=>Math.min(100,Math.max(0,Math.round(100*start/Math.max(1,total-used))));
  if(!b?.width||!b.height)return {x:50,y:50};
  return {x:percent(b.left,innerWidth,b.width),y:percent(b.top,innerHeight,b.height)};
 };
 const edit=()=>changes[select.value]??={};
 const preview=()=>{
  survivorHudApply(view,changes);
  at('[role="status"]').textContent="";
 };
 function refresh(){
  preview();
  const row=changes[select.value],pos=position();
  contrast.checked=!!changes.contrast;
  visible.checked=!row?.hidden;
  for(const [key,input] of Object.entries(sliders)){
   input.disabled=!visible.checked;
   input.value=row?.[key]??pos[key]??100;
   input.nextElementSibling.textContent=row?.[key]==null&&key in pos?"自動":input.value+"%";
  }
 }
 for(const [key,label,min,max,step] of [["x","水平",0,100,1],["y","垂直",0,100,1],["size","大小",70,135,5],["opacity","透明度",35,100,5]]){
  const el=document.createElement("label");
  el.innerHTML=label+'<input type="range" min="'+min+'" max="'+max+'" step="'+step+'" aria-label="'+label+'"><output></output>';
  at("section").append(el);
  const input=sliders[key]=el.querySelector("input");
  input.oninput=()=>{
   const row=edit();
   if((key==="x"||key==="y")&&row.x==null)Object.assign(row,position());
   row[key]=Number(input.value);
   for(const prop of Object.keys(sliders))if(row[prop]!=null){
    sliders[prop].value=row[prop];sliders[prop].nextElementSibling.textContent=row[prop]+"%";
   }
   preview();
  };
 }
 select.onchange=refresh;
 visible.onchange=()=>{edit().hidden=!visible.checked;refresh()};
 contrast.onchange=()=>{changes.contrast=contrast.checked;preview()};
 at("[data-dock]").onclick=e=>{e.currentTarget.textContent=panel.toggleAttribute("data-top")?"移至下方":"移至上方"};
 at("[data-reset]").onclick=()=>{changes={};refresh()};
 at("[data-default]").onclick=()=>{delete changes[select.value];refresh()};
 at("[data-cancel]").onclick=()=>panel.close();
 at("[data-save]").onclick=()=>{
  if(!survivorUi.update({hudLayout:changes})){
   at('[role="status"]').textContent="設定未儲存，請檢查儲存空間後再試。";return;
  }
  panel.close();
 };
 panel.addEventListener("keydown",e=>e.stopPropagation());
 panel.onclose=()=>{
  panel.remove();view.editor=null;
  view.layout=survivorUi.preferences.hudLayout;
  survivorHudApply(view,view.layout);
 };
 document.body.append(panel);
 view.editor=panel;refresh();panel.showModal();
}

// Classify urgency by position in the actual telegraph and game milliseconds
// still left on the native decal. This is not a damage or lethality estimate.
function survivorHudHazards(g){
 const areas=[],rows=[];
 if(!g.survivorBossWarnings?.size||g.player?.dead||g.state==="over")return {areas,rows};
 for(const z of g.survivorBossWarnings){
  if(!z.bossSkill||z.cancelled||z.enemy?.dead||z.enemy?.removed||!z.bossName)continue;
  const ms=z.leftMs??(z.until-g.time)*1000;
  if(!(ms>0&&Number.isFinite(ms)))continue;
  const p=g.player,b=z.box;
  // Rectangular server bands use half-open right/bottom edges; physical
  // circles use radius, without the native sprite's collision padding.
  const margin=bossWarningMargin(z,p.x,p.y);
  const inside=b?p.x>=b.x0&&p.x<b.x1&&p.y>=b.y0&&p.y<b.y1:margin<=0;
  const level=inside?(ms<=800?3:2):margin<16?1:0;
  areas.push({z,level});
  // One spell can cover multiple strips. Show only the highest risk for
  // that cast, but draw all strips and keep staggered pulses independent.
  const prev=rows.find(r=>r.owner===z.enemy&&r.name===z.bossName&&r.until===z.until);
  if(prev)prev.level=Math.max(prev.level,level);
  else rows.push({owner:z.enemy,name:z.bossName,until:z.until,ms,level});
 }
 rows.sort((a,b)=>b.level-a.level||a.ms-b.ms);
 return {areas,rows};
}

function survivorHudBoundary(ctx,g,z){
 // Project world-space edges through the same camera as the native decal,
 // also when the camera tilts or the user changes the rendering resolution.
 let first=true;
 const point=(x,y)=>{
  const p=g.screenPos(x,y);
  if(first){ctx.moveTo(p.x,p.y);first=false}else ctx.lineTo(p.x,p.y);
 };
 const b=z.box;
 if(b){
  point(b.x0,b.y0);point(b.x1,b.y0);point(b.x1,b.y1);point(b.x0,b.y1);
 }else{
  for(let i=0;i<32;i++){
   const angle=i*Math.PI/16;
   point(z.x+Math.cos(angle)*z.r,z.y+Math.sin(angle)*z.r);
  }
 }
 ctx.closePath();
}

function survivorHudPaint(view,g,areas){
 const canvas=view.edges;
 if(!areas.length){
  if(!canvas.hidden)canvas.hidden=true;
  return;
 }
 const sw=g.app?.screen?.width,sh=g.app?.screen?.height;
 if(!g.screenPos||!(sw>0&&sh>0))return;
 const w=Math.min(innerWidth,1920),h=Math.min(innerHeight,1440);
 if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h}
 const ctx=view.ctx??=canvas.getContext("2d");
 if(!ctx)return;
 canvas.hidden=false;
 ctx.setTransform(w/sw,0,0,h/sh,0,0);
 ctx.clearRect(0,0,sw,sh);
 ctx.lineJoin="round";
 // The player's current risk wins at shared edges. Keep original decals,
 // cast cancelling, hit tests, and the AI's movement margins untouched.
 for(let level=0;level<=3;level++){
  let count=0;
  for(const row of areas)if(row.level===level){
   if(!count++)ctx.beginPath();
   survivorHudBoundary(ctx,g,row.z);
  }
  if(!count)continue;
  ctx.strokeStyle=view.contrast?"#060913":"#060913b3";
  ctx.lineWidth=view.contrast?6:3;ctx.stroke();
  ctx.strokeStyle=view.contrast?(level>=2?"#fffa00":"#f5fcff"):["#90ddff","#ffda6c","#ff9c48","#ff5068"][level];
  ctx.lineWidth=view.contrast?3:1.5;ctx.stroke();
 }
}

function survivorHudClear(view){
 if(!view.active)return;
 view.active=false;
 view.edges.hidden=true;
 view.alerts.replaceChildren();
}
function survivorHudRelease(game){
 const view=survivorHudView;
 if(!view||view.game!==game)return;
 survivorHudClear(view);
 view.editor?.close();
 view.edges.width=view.edges.height=1;
 view.game=null;
}
function survivorHudFrame(g){
 const view=survivorHudView;
 if(!view||document.hidden||g!==survivorHudGame())return;
 if(g!==view.game){
  survivorHudClear(view);
  view.game=g;
 }
 const layout=survivorUi.preferences.hudLayout;
 if(view.layout!==layout&&!view.editor){
  view.layout=layout;
  survivorHudApply(view,layout);
 }
 if(!g.survivorBossWarnings?.size||g.world3d?.loading)return survivorHudClear(view);
 const {areas,rows}=survivorHudHazards(g);
 if(!rows.length)return survivorHudClear(view);
 view.active=true;
 const max=innerWidth<=480||innerHeight<480?1:2;
 const n=Math.min(max,rows.length),alerts=view.alerts;
 while(alerts.children.length>n)alerts.lastElementChild.remove();
 for(let i=0;i<n;i++){
  const row=rows[i];
  let el=alerts.children[i];
  if(!el){
   el=document.createElement("div");el.innerHTML="<b></b><span></span><strong></strong>";
   alerts.append(el);
  }
  const [tag,name,time]=el.children;
  if(el.dataset.level!==String(row.level)){
   el.dataset.level=String(row.level);tag.textContent=["預警","邊緣","危險","速離"][row.level];
  }
  const label=row.name+(i===n-1&&rows.length>n?" +"+(rows.length-n):"");
  if(name.textContent!==label)name.textContent=label;
  const countdown=(Math.ceil(row.ms/100)/10).toFixed(1)+" 秒";
  if(time.textContent!==countdown)time.textContent=countdown;
 }
 survivorHudPaint(view,g,areas);
}
