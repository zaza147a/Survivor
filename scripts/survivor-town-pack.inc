// The plaza has over a hundred small textures. Fetch one immutable binary,
// decode locally, and retain the original loader for all other maps.
async survivorPlaza(){
  const path=Ys+"__PLAZA_FILE__";
  for(let attempt=0;attempt<3;attempt++){
    const controller=new AbortController();
    const timer=setTimeout(()=>controller.abort(),15000);
    try{
      const response=await fetch(path,{signal:controller.signal,cache:attempt?"reload":"force-cache"});
      if(!response.ok)throw new Error("Plaza HTTP "+response.status);
      const bytes=await response.arrayBuffer();
      if(bytes.byteLength!==__PLAZA_SIZE__)throw new Error("Incomplete plaza");
      const index=__PLAZA_INDEX__;
      const part=url=>{
        const range=index[url.slice((Ys+"maps/prontera_plaza/").length)];
        if(!range)throw new Error("Unknown plaza asset "+url);
        return bytes.slice(range[0],range[1]);
      };
      return {
        read:async url=>new Response(part(url)),
        texture:async url=>{
          const type=url.endsWith(".jpg")?"image/jpeg":"image/png";
          const src=await new Promise((resolve,reject)=>{
            const reader=new FileReader();
            reader.onload=()=>resolve(reader.result);
            reader.onerror=()=>reject(reader.error);
            reader.readAsDataURL(new Blob([part(url)],{type}));
          });
          return si(src,true);
        }
      };
    }catch(error){
      if(attempt===2)throw error;
      await new Promise(resolve=>setTimeout(resolve,400*(attempt+1)));
    }finally{clearTimeout(timer)}
  }
}
