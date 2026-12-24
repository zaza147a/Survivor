// Injected as the asset manager's load method. Only startup assets are packed.
// Maps, music and deferred sprite sheets retain their original URLs.
async load(progress){
  const packs=__SURVIVOR_PACKS__;
  const files=new Map();
  let received=0;
  const report=()=>progress?.(.65*received/packs.length);
  const queue=async (items,limit,task)=>{
    let cursor=0,failed=false;
    const worker=async()=>{
      while(!failed&&cursor<items.length){
        try{await task(items[cursor++])}catch(err){failed=true;throw err}
      }
    };
    await Promise.all(Array.from({length:Math.min(limit,items.length)},worker));
  };
  await queue(packs,6,async path=>{
    for(let attempt=0;attempt<3;attempt++){
      const controller=new AbortController();
      const timer=setTimeout(()=>controller.abort(),15000);
      try{
        const response=await fetch(Ys+path,{signal:controller.signal,cache:attempt?"reload":"default"});
        if(!response.ok)throw Object.assign(new Error("HTTP "+response.status),{status:response.status});
        const entries=await new Response(response.body.pipeThrough(new DecompressionStream("gzip"))).json();
        if(!Array.isArray(entries)||!entries.length)throw new Error("Invalid asset pack");
        for(const [file,data] of entries)files.set(Ys+file,data);
        received++;report();return;
      }catch(error){
        if(attempt===2){
          throw Object.assign(new Error(path+" "+error.message),{startupStatus:error.status??0});
        }
        report();
        await new Promise(resolve=>setTimeout(resolve,400*(attempt+1)));
      }finally{clearTimeout(timer)}
    }
  });
  const get=path=>{
    if(!files.has(path))throw new Error("Missing startup asset "+path);
    return files.get(path);
  };
  const texture=async path=>{
    try{return await Qs.load(get(path))}
    catch(error){
      console.warn("Retry texture",path,error);
      return Qs.load(path);
    }
  };
  const catalog=this.manifest=get(Ys+"manifest.json");
  for(const key of ["icons","sounds","bgm"]){
    for(const [id,path] of Object.entries(catalog[key]))this[key].set(id,Ys+path);
  }
  const tasks=[];
  for(const id of __COMBAT_ICONS__)tasks.push(async()=>{
    const path=this.icons.get(id);
    const tex=await texture(path);tex.source.scaleMode="nearest";this.iconTextures.set(id,tex);
  });
  for(const [id,item] of Object.entries(catalog.items??{}))tasks.push(async()=>{
    const tex=await texture(Ys+item.icon);tex.source.scaleMode="nearest";this.itemTextures.set(Number(id),tex);
  });
  for(const [id,file] of Object.entries(catalog.str??{})){
    const path=Ys+file,dir=path.slice(0,path.lastIndexOf("/")+1),info=get(path);
    const layers=info.layers.map(layer=>({keys:layer.keys,frames:layer.tex.length,tex:[]}));
    this.strs.set(id,{data:{fps:info.fps,layers,ready:false},urls:info.layers.map(layer=>layer.tex.map(name=>dir+name)),loading:null});
  }
  for(const [id,path] of Object.entries(catalog.fxTextures??{}))tasks.push(async()=>{
    this.fxTextures.set(id,await texture(Ys+path));
  });
  for(const [id,file] of Object.entries(catalog.sprites))tasks.push(async()=>{
    const path=Ys+file,meta=get(path),image=path.slice(0,path.lastIndexOf("/")+1)+meta.image;
    this.sheets.set(id,new fx(id,nD.test(id)?await texture(image):image,meta));
  });
  // Keep stable short URLs in DOM and virtual lists. Never persist private art.
  // Leave texture loaders, audio, and unpacked custom art on their original paths.
  const thumbs=new Map();
  const thumb=path=>{
    if(thumbs.has(path))return thumbs.get(path);
    const data=files.get(path);
    if(typeof data!=="string"||!data.startsWith("data:image/png;base64,"))return path;
    const bytes=Uint8Array.from(atob(data.slice(22)),c=>c.charCodeAt(0));
    const url=URL.createObjectURL(new Blob([bytes],{type:"image/png"}));
    thumbs.set(path,url);
    return url;
  };
  let done=0;
  await queue(tasks,12,async task=>{await task();if(++done===tasks.length||done%32===0)progress?.(.65+.35*(done/tasks.length))});
  for(const [id,path] of this.icons)this.icons.set(id,thumb(path));
  for(const item of Object.values(catalog.items??{}))thumb(Ys+item.icon);
  this.itemThumbs=thumbs;
}
