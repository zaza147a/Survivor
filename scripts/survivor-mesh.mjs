// The transmitter stores terrain corners as 32-bit words. Avoid floating
// point arithmetic so that rounding cannot alter heights or texture seams.
export function unpackTerrain(buffer,width,height){
  const count=width*height, src=new Uint32Array(buffer), tiles=src[0];
  const cells=tiles?tiles*8+Math.ceil(count/2):count*8;
  if(!Number.isSafeInteger(count)||count<=0||tiles>65535||src.length<1+cells+21*count)
    throw Error("Invalid packed terrain");
  const dst=new Uint32Array(src.length-1-cells+count*8);
  if(tiles){
    const ids=new Uint16Array(buffer,4+tiles*32,count);
    for(let i=0;i<count;i++){
      if(ids[i]>=tiles)throw Error("Invalid terrain tile");
      const base=1+ids[i]*8;
      for(let k=0;k<8;k++)dst[8*i+k]=src[base+k];
    }
  }else dst.set(src.subarray(1,1+cells));
  let pos=1+cells,out=8*count;
  function corners(n,w){
    const first=src.subarray(pos,pos+n);
    for(let i=0;i<n;i++){
      dst[out++]=first[i];
      dst[out++]=src[pos+n+i]^(first[i+1]??0);
      dst[out++]=src[pos+2*n+i]^(first[i+w]??0);
      dst[out++]=src[pos+3*n+i]^(first[i+w+1]??0);
    }
    pos+=4*n;
  }
  corners(count,width);
  corners(4*count,width*2);
  dst.set(src.subarray(pos),out);
  return dst.buffer;
}
