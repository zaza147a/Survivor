// User-supplied ACT layers: build the indexed and RGBA sheets once per rV cache entry.
async function drLoad(path){
 const response=await fetch(aV+path);
 if(!response.ok)throw Error("德魯伊外觀載入失敗 "+path);
 return drBuild(await response.json());
}
function drBuild(source){
 const decode=x=>Uint8ClampedArray.from(atob(x),c=>c.charCodeAt(0));
 const cv=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c};
 const images=source.images.map(([w,h,trueColor,raw])=>{
   const c=cv(w,h),px=decode(raw),dest=new ImageData(w,h);
   if(trueColor)dest.data.set(px);
   else for(let j=0;j<px.length;j++){dest.data[j*4]=px[j];dest.data[j*4+3]=px[j]?255:0}
   c.getContext('2d').putImageData(dest,0,0);
   return {c,trueColor}
 });
 const arr=[[],[]],byKey=[new Map(),new Map()],coords=[],actions={};
 function put(layer,slot){
   const [k,x,y,flip,angle]=layer, {c,trueColor}=images[k],key=layer.toString();
   if(trueColor!==slot)throw Error('Incorrect layer pool');
   if(byKey[slot].has(key))return byKey[slot].get(key);
   const a=angle*Math.PI/180,C=Math.abs(Math.cos(a)),S=Math.abs(Math.sin(a));
   let w=Math.ceil(C*c.width+S*c.height),h=Math.ceil(C*c.height+S*c.width);
   w+=(w-c.width)&1;h+=(h-c.height)&1;
   const index=arr[slot].push({k,x,y,flip,a,w,h})-1;
   byKey[slot].set(key,index);
   return index;
 }
 // Only the last frame of a human cast is the tree. Never flash it on a normal spell.
 if(source.actions.cast.dirs.every(dir=>dir.at(-1)[0]===null&&dir.at(-2)[0])){
   source.actions.tree={delay:source.actions.cast.delay,dirs:source.actions.cast.dirs.map(dir=>[dir.pop()])};
 }
 for(const [action,ac] of Object.entries(source.actions)){
   actions[action]={delay:ac.delay,dirs:ac.dirs.map(dir=>dir.map(([anchor,layers])=>{
    if(!layers.length){if(action!=='dead')throw Error('missing '+action);return [-1,0,0]}
    const body=put(layers[0],0),overlay=layers[1]?put(layers[1],1):-1;
    const meta=[overlay,!!anchor];
    if(coords[body]&&String(coords[body])!==String(meta)){
     const dup=arr[0].push(arr[0][body])-1;coords[dup]=meta;return [dup,...(anchor||[0,0])];
    }
    coords[body]=meta;
    return [body,...(anchor||[0,0])];
   }))};
 }
 const sheet=entries=>{
  let x=1,y=1,mh=0;
  const frames=entries.map(({x:ox,y:oy,w,h})=>{
   if(x+w+1>2048){x=1;y+=mh+2;mh=0}
   const rect=[x,y,w,h,Math.floor(w/2)-ox,Math.floor(h/2)-oy];
   mh=Math.max(mh,h);x+=w+2;return rect;
  });
  const out=cv(2048,y+mh+1),ctx=out.getContext('2d',{willReadFrequently:true});ctx.imageSmoothingEnabled=false;
  entries.forEach(({k,flip,a,w,h},i)=>{
   const {c}=images[k], [x,y]=frames[i];ctx.save();ctx.translate(x+w/2,y+h/2);
   ctx.rotate(a);ctx.scale(flip?-1:1,1);ctx.drawImage(c,-c.width/2,-c.height/2);ctx.restore();
  });
  return {out,frames}
 };
 const body=sheet(arr[0]),fx=arr[1].length?sheet(arr[1]):null;
 const dr={coords,overlay:fx?new tV(fx.out,{frames:fx.frames,actions:{}}):null};
 const pal=decode(source.palette),jobDyes=Object.fromEntries(Object.entries(source.dyes).map(([k,row])=>[+k+100,row]));
 return {json:{dr,actions,frames:body.frames,jobDyes},indices:body.out.getContext('2d').getImageData(0,0,body.out.width,body.out.height),palettes:new ImageData(pal,256,1)};
}
function drOrder(p,t,c,f){
 const dr=t.body.dr;
 if(c<0)return;
 const [frame,hasHead]=dr.coords[c];
 if(hasHead)f('head',t.head,true);
 if(frame>=0)p.push({role:'drFx',sheet:dr.overlay,frame,x:0,y:0});
}

// The supplied effects use packed WebP sheets, one per STR, with a one-pixel gutter.
// Keep the same state object throughout preload and render. No separate copy per frame.
function drFxData(entry){
 if(!entry.loading&&!entry.data.ready){
  const url=Ys+(entry.stepAtlas?"cosmetics/"+entry.stepAtlas:"druid/effects/"+entry.drAtlas);
  // releaseScene walks every loaded STR and evicts these texture URLs.
  entry.urls=[[url+".webp"]];
  entry.loading=Promise.all([fetch(url+".json").then(res=>{
   if(!res.ok)throw Error(url+" "+res.status);
   return res.json();
  }),si(url+".webp")]).then(([meta,sheet])=>{
   const frames=meta.textures.map(rect=>new Ra({source:sheet.source,frame:new co(...rect)}));
   const layers=meta.layers.filter(l=>l.tex.length&&l.keys.length).map(l=>({
    frames:l.tex.length,tex:l.tex.map(i=>frames[i]),
    keys:l.keys.map(k=>({f:k[0],t:k[1],pos:k.slice(2,4),xy:k.slice(4,12),
     af:k[12],ani:k[13]===6?2:k[13],d:k[14],a:k[15],c:k.slice(16,20),add:k[20]===2}))
   }));
   Object.assign(entry.data,{fps:meta.fps,maxKey:meta.max_key,layers,ready:true});
  }).catch(error=>{entry.loading=null;console.warn("特效載入失敗",url,error)});
 }
 return entry.data;
}
