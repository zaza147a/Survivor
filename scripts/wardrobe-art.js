
// Keep the wardrobe out of startup. Coalesce concurrent loads for nearby icons.
const costumeChunks=new Map(),costumeSheets=new Map();
function costumeCached(cache,key,limit,load){
 if(cache.has(key))return cache.get(key);
 const task=load().catch(err=>{cache.delete(key);throw err});
 if(cache.size>=limit)cache.delete(cache.keys().next().value);
 cache.set(key,task);
 return task;
}
export function costumeCatalog(){
 return costumeCached(costumeChunks,"index",24,async()=>{
   const response=await fetch("assets/wardrobe/index.json");
   if(!response.ok)throw Error("時裝目錄載入失敗");
   return response.json();
 });
}
export async function costumeBytes([id,start,size]){
 const pack=await costumeCached(costumeChunks,id,24,async()=>{
   const response=await fetch("assets/wardrobe/"+id+".bin");
   if(!response.ok)throw Error("時裝素材載入失敗");
   return response.arrayBuffer();
 });
 return new Uint8Array(pack,start,size);
}
async function costumeFigure(ptr){
 const [meta,png]=await Promise.all(ptr.map(costumeBytes));
 const stream=new Blob([meta]).stream().pipeThrough(new DecompressionStream("gzip"));
 const [frames,poses]=await new Response(stream).json();
 const image=await createImageBitmap(new Blob([png],{type:"image/png"}));
 const atlas=[],tiles=[],seen=new Map(),actions={};
 let x=0,y=0,height=0,width=0;
 const pages=[];
 function finish(){
   if(!tiles.length)return;
   pages.push({start:atlas.length-tiles.length,width,height,tiles:tiles.splice(0)});
   x=y=width=height=0;
 }
 function frame([ax,ay,layers]){
   if(!layers.length)return [-1,ax,ay];
   const key=JSON.stringify(layers);
   if(!seen.has(key)){
     let left=Infinity,top=Infinity,right=-Infinity,bottom=-Infinity;
     const parts=layers.map(([cx,cy,index,mirror])=>{
       const [sx,sy,w,h]=frames[index],dx=Math.round(cx-w/2),dy=Math.round(cy-h/2);
       left=Math.min(left,dx);top=Math.min(top,dy);right=Math.max(right,dx+w);bottom=Math.max(bottom,dy+h);
       return {sx,sy,w,h,dx,dy,mirror};
     });
     const w=right-left,h=bottom-top;
     if(x+w>1024){y=height+1;x=0}
     if(y+h>2048)finish();
     width=Math.max(width,x+w);
     seen.set(key,atlas.length);
     atlas.push([x,y,w,h,-left,-top]);
     tiles.push([x-left,y-top,parts]);
     height=Math.max(height,y+h);x+=w+1;
   }
   return [seen.get(key),ax,ay];
 }
 "idle walk sit pickup ready attack hurt freeze dead freeze2 attack2 attack3 cast".split(" ").forEach((name,i)=>{
   actions[name]={delay:100,dirs:poses.slice(i*8,i*8+8).map(dir=>dir.map(frame))};
 });
 finish();
 const model=Object.create(tV.prototype);
 model.actions=actions;model.frames=[];model.textures=[];
 for(const {start,width,height,tiles} of pages){
 const canvas=document.createElement("canvas");canvas.width=width;canvas.height=height;
 const ctx=canvas.getContext("2d");
 for(const [ox,oy,parts] of tiles)for(const {sx,sy,w,h,dx,dy,mirror} of parts){
   ctx.setTransform(mirror?-1:1,0,0,1,ox+dx+(mirror?w:0),oy+dy);
   ctx.drawImage(image,sx,sy,w,h,0,0,w,h);
 }
 const page=new tV(canvas,{frames:atlas.slice(start,start+tiles.length),actions:{}});
 for(const frame of page.frames)frame.canvas=canvas;
 model.canvas??=canvas;
 model.frames.push(...page.frames);model.textures.push(...page.textures);
 }
 image.close();
 return model;
}
async function costumeLayers(outfit,gender,hats){
 if(!outfit||!Object.keys(outfit).length)return;
 const rows=await costumeCatalog();
 const layers=await Promise.all(["head_low","head_mid","head_top","garment"].map((slot,i)=>{
   const row=rows[outfit[slot]];
   if(!Array.isArray(row)||!(row[1]===slot||i<3&&row[1]==="hat"))return;
   const ptr=gender==="f"&&row[4]||row[3];
   return costumeCached(costumeSheets,ptr.join(),16,()=>costumeFigure(ptr)).catch(console.warn);
 }));
 for(let i=0;i<3;i++)if(layers[i])hats[i]=layers[i];
 return layers[3];
}
