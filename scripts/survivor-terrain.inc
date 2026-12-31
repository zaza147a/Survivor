const directory=Ys+e+"/";
const urls=["atlas.webp","shadow.webp","light.webp"].map(file=>directory+file);
async function terrainFile(file){
  // Only cache immutable packed geometry. scene.json and legacy mesh.bin
  // retain their original revalidation and retry behaviour.
  const options=typeof AbortSignal.timeout==="function"?{signal:AbortSignal.timeout(40000)}:{};
  if(/^mesh-[a-f0-9]{16}\.bin$/.test(file))options.cache="force-cache";
  const response=await fetch(directory+file,options);
  if(!response.ok)throw Error("Missing terrain "+directory+file);
  return response;
}
const packed=this.manifest.packedMeshes?.[e.slice(8)];
const [scene,atlas,shadow,light,rawMesh]=await Promise.all([
  terrainFile("scene.json").then(r=>r.json()),...urls.map(url=>si(url,true)),
  terrainFile(packed??"mesh.bin").then(r=>new Response(r.body.pipeThrough(new DecompressionStream("gzip"))).arrayBuffer())
]);
const {width,height}=scene, count=width*height, w=width*2,h=height*2;
const buffer=packed?unpackTerrain(rawMesh,width,height):rawMesh;
let offset=0;
function take(size){
  const result=new Float32Array(buffer,offset,size);
  offset+=size*4;
  return result;
}
const cells=take(count*8),heights=take(count*4),altitude=take(count*16);
const walls=take((buffer.byteLength-offset-w*h)/4);
const map={...scene,name:e,themes:[],ambient:null,minimap:Ys+(this.manifest.mapPreviews?.[e.slice(8)]??"atlas/"+e.slice(8)+".png"),
  walk:{w,h,mask:new Uint8Array(buffer,offset)},altitude:{w,h,heights:altitude},
  warps:[],fires:[],lights:[],models:null,lightmapCell:6,atlas,shadow,light,cells,heights,walls,effects:[]};
this.maps.set(e,map);
this.mapUrls.set(e,urls);
return map;
