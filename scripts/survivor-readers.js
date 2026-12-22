// Independent, non-modal readers. Minimize retains the Wiki route and scroll position.
const survivorReaders=new Map();
let survivorReaderLayer=100000;
function survivorOpenReader(kind){
 const existing=survivorReaders.get(kind);
 if(existing){existing.restore();return}
 const name=kind==="updates"?"更新消息":"Wiki";
 const box=document.createElement("section"),frame=document.createElement("iframe");
 box.className="survivor-reader";box.setAttribute("role","dialog");box.setAttribute("aria-label",name);
 box.innerHTML='<div class="reader-bar"><strong>'+name+'</strong><button type="button" aria-label="收合">—</button><button type="button" aria-label="放大">□</button><button type="button" aria-label="關閉">×</button></div><div class="reader-grip"></div>';
 const bar=box.firstChild,grip=box.lastChild,[fold,max,close]=bar.querySelectorAll("button");
 const opener=document.activeElement;
 frame.title=name;frame.src="./wiki.html"+(kind==="updates"?"#updates":"");
 box.append(frame);
 let full=false;
 const pos={w:Math.min(1100,innerWidth*.91),h:Math.min(820,innerHeight*.86)};
 pos.x=(innerWidth-pos.w)/2;pos.y=(innerHeight-pos.h)/2;
 function place(){
  const w=Math.min(innerWidth,full?innerWidth:Math.max(310,pos.w));
  const h=Math.min(innerHeight,full?innerHeight:Math.max(230,pos.h));
  pos.x=Math.max(0,Math.min(innerWidth-Math.min(innerWidth,pos.w),pos.x));
  pos.y=Math.max(0,Math.min(innerHeight-Math.min(innerHeight,pos.h),pos.y));
  Object.assign(box.style,{left:(full?0:Math.min(innerWidth-w,pos.x))+"px",top:(full?0:Math.min(innerHeight-h,pos.y))+"px",width:w+"px",height:h+"px"});
 }
 function front(){box.style.zIndex=++survivorReaderLayer}
 function restore(){box.classList.remove("folded");fold.setAttribute("aria-label","收合");place();front();close.focus({preventScroll:true})}
 function minimize(){
  if(box.classList.contains("folded")){restore();return}
  box.classList.add("folded");
  fold.setAttribute("aria-label","還原");
  opener?.focus?.({preventScroll:true});
 }
 function finish(){
  window.removeEventListener("resize",place);
  window.removeEventListener("keydown",escape,true);
  survivorReaders.delete(kind);box.remove();opener?.focus?.({preventScroll:true});
 }
 function escape(e){
  if(e.key!=="Escape"||box.classList.contains("folded"))return;
  if(e.currentTarget===window&&Number(box.style.zIndex)!==Math.max(...[...survivorReaders.values()].map(r=>r.layer())))return;
  e.preventDefault();e.stopImmediatePropagation();finish();
 }
 box.dataset.kind=kind;
 box.addEventListener("pointerdown",front);
 box.addEventListener("pointerdown",event=>event.stopPropagation());
 close.onclick=finish;fold.onclick=minimize;
 max.onclick=()=>{
  full=!full;box.classList.toggle("full",full);
  max.setAttribute("aria-label",full?"還原大小":"放大");place();
 };
 for(const handle of [bar,grip]){
  handle.onpointerdown=e=>{
   if(e.target.closest("button")||e.button!==0||full||box.classList.contains("folded"))return;
   e.preventDefault();handle.setPointerCapture(e.pointerId);
   const start={...pos},x=e.clientX,y=e.clientY;
   box.classList.add("moving");
   handle.onpointermove=m=>{
    if(m.pointerId!==e.pointerId)return;
    if(handle===bar){
     pos.x=start.x+m.clientX-x;pos.y=start.y+m.clientY-y;
    }else{
     pos.w=Math.min(innerWidth-pos.x,Math.max(310,start.w+m.clientX-x));
     pos.h=Math.min(innerHeight-pos.y,Math.max(230,start.h+m.clientY-y));
    }
    place();
   };
   handle.onlostpointercapture=()=>{handle.onpointermove=null;box.classList.remove("moving")};
  };
 }
 bar.querySelector("strong").onclick=()=>{if(box.classList.contains("folded"))restore()};
 frame.onload=()=>{
  const doc=frame.contentDocument;
  if(!doc)return;
  doc.addEventListener("keydown",escape,true);
  doc.addEventListener("pointerdown",front,true);
  doc.querySelectorAll('a[href="./"],a[href="index.html"]').forEach(link=>{
   link.onclick=e=>{e.preventDefault();finish()};
  });
 };
 survivorReaders.set(kind,{restore,layer:()=>box.classList.contains("folded")?0:Number(box.style.zIndex)});
 window.addEventListener("resize",place);
 window.addEventListener("keydown",escape,true);
 document.body.append(box);restore();
}
function survivorBindReaders(){
 for(const link of document.querySelectorAll('a[href="./wiki.html"],a[href="./wiki.html#updates"]')){
  link.onclick=e=>{
   e.preventDefault();
   if(link.hash==="#updates")document.getElementById("news-btn").click();
   else survivorOpenReader("wiki");
  };
 }
}
