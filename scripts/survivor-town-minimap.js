// Use the live town's map and NPCs. No extra town assets are requested until entry succeeds.
window.addEventListener("survivor-town-ready",()=>{
  const town=ce;
  if(!town?.map.minimap||town.updateMinimap)return;
  const widget=document.createElement("section");
  widget.id="town-minimap";
  widget.setAttribute("aria-label","城鎮小地圖");
  widget.innerHTML=`
    <div class="tm-tools">
      <button type="button" data-view="near" aria-pressed="true">附近</button>
      <button type="button" data-view="all" aria-pressed="false">全城</button>
      <button type="button" class="tm-fold" aria-expanded="true" aria-label="收起小地圖">−</button>
    </div>
    <div class="tm-view">
      <div class="tm-plane">
        <img alt="" draggable="false">
        <span class="tm-self" role="img" aria-label="自己"></span>
      </div>
    </div>
    <div class="tm-legend"><span>自己</span><span>NPC</span></div>
    <div class="tm-name" hidden></div>`;
  const plane=widget.querySelector(".tm-plane"),image=widget.querySelector("img");
  const self=widget.querySelector(".tm-self"),fold=widget.querySelector(".tm-fold");
  const legend=widget.querySelector(".tm-legend"),name=widget.querySelector(".tm-name");
  const modes=widget.querySelectorAll("[data-view]");
  // Each map image fits the terrain inside a square, with centred padding on the short axis.
  const width=town.map.width*dt,height=town.map.height*dt,side=Math.max(width,height);
  const padX=(side-width)/2,padY=(side-height)/2;
  const percent=v=>100*v/side+"%";
  const locate=(el,p)=>{
    el.style.left=percent(p.x+padX);
    el.style.top=percent(p.y+padY);
  };
  image.style.clipPath="inset("+percent(padY)+" "+percent(padX)+")";
  image.onerror=()=>{widget.hidden=true};
  image.src=town.map.minimap;
  const pins=new Map();
  let selected=null,span,prevX,prevY,left,top;
  function highlight(npc){
    if(selected)pins.get(selected)?.classList.remove("selected");
    selected=npc;
    if(npc)pins.get(npc).classList.add("selected");
    name.textContent=npc?.name??"";
    name.hidden=!npc;
    legend.hidden=!!npc;
  }
  function addPin(npc){
    const pin=document.createElement("button");
    pin.type="button";
    pin.dataset.npc=npc.id;
    pin.setAttribute("aria-label",npc.name);
    pin.onpointerenter=pin.onfocus=pin.onclick=()=>highlight(npc);
    pin.onpointerleave=pin.onblur=()=>{if(selected===npc)highlight(null)};
    locate(pin,npc);
    pins.set(npc,pin);
    plane.append(pin);
  }
  function origin(pos,size){
    return span>=size?(size-span)/2:Math.max(0,Math.min(size-span,pos-span/2));
  }
  function refresh(){
    if(widget.classList.contains("folded"))return;
    const {x,y}=town.player;
    // The camera may turn independently. The map always points north.
    const moved=prevX!==x||prevY!==y;
    if(moved){
      prevX=x;prevY=y;
      left=origin(x,width);top=origin(y,height);
      plane.style.transform="translate("+percent(-left-padX)+", "+percent(-top-padY)+")";
      locate(self,town.player);
    }
    // The owner setting can add or remove a gate while this town stays open.
    if(pins.size!==town.npcs.length||town.npcs.some(n=>!pins.has(n))){
      for(const [npc,pin] of pins){
        if(town.npcs.includes(npc))continue;
        if(selected===npc)highlight(null);
        pin.remove();pins.delete(npc);
      }
      for(const npc of town.npcs)if(!pins.has(npc))addPin(npc);
    }else if(!moved)return;
    for(const [npc,pin] of pins){
      const visible=npc.x>=left&&npc.x<=left+span&&npc.y>=top&&npc.y<=top+span;
      if(!visible&&selected===npc)highlight(null);
      if(pin.hidden===visible)pin.hidden=!visible;
    }
  }
  function setView(view){
    highlight(null);
    widget.dataset.mode=view;
    for(const b of modes)b.setAttribute("aria-pressed",String(b.dataset.view===view));
    span=view==="all"?side:Math.min(side,19*dt);
    plane.style.width=100*side/span+"%";
    prevX=undefined;
    refresh();
  }
  for(const b of modes)b.onclick=()=>setView(b.dataset.view);
  plane.onclick=e=>{if(e.target===plane)highlight(null)};
  fold.onclick=()=>{
    const closed=widget.classList.toggle("folded");
    fold.textContent=closed?"小地圖":"−";
    fold.setAttribute("aria-expanded",String(!closed));
    fold.setAttribute("aria-label",closed?"展開小地圖":"收起小地圖");
    highlight(null);
    refresh();
  };
  for(const type of ["pointerdown","mousedown","touchstart","click"]){
    widget.addEventListener(type,e=>e.stopPropagation());
  }
  setView("near");
  town.ui.append(widget);
  town.updateMinimap=refresh;
  town.cleanup.push(()=>{widget.remove();delete town.updateMinimap});
});
